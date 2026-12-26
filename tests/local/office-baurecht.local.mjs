// «Baurecht» liest das Haus im erfundenen Office (26.12.2026): mit dem echten Schema und den echten Rechten, das Modell als Funktion. Läuft nur im CI nach
// office-vorschriften.local.mjs (dort liegt der Wortlaut; Projekt 9913 LPH 5).
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { umgebung, sitzung } from './rest-client.mjs';
import { projektFuer, projektStand } from '../../supabase/functions/_office/werkzeug-lesen.mjs';
import { vorschriftenLesen } from '../../supabase/functions/_office/vorschriften-lesen.mjs';
import { SCHLUESSEL, hausLesen, speichern, stellen } from '../../supabase/functions/_office/haus-lesen.mjs';
import { baurechtMelden, checkLauf } from '../../supabase/functions/_office/projekt-check.mjs';
import * as BP from '../../supabase/functions/_office/baurecht-pruefen.mjs';
const require = createRequire(import.meta.url), env = umgebung(), dienst = sitzung(env, 'dienst'), A = 'a1000000-0000-4000-8000-0000000000a1', FREMD = 'f9000000-0000-4000-8000-0000000000f9';
const K = require('../../supabase/functions/_office/vorschriften-kern.js'), L = require('../../supabase/functions/_office/vorschriften-laender.js');require('../../supabase/functions/_office/vorschriften-werte.js');const P = require('../../supabase/functions/_office/vorschriften-pruefen.js');
const C = require('../../projekt-check-kern.js'), An = require('../../projektangaben-kern.js'), planung = require('../../terminplan-planning.js');
const muss = r => { assert.equal(r.error, null, JSON.stringify(r.error)); return r.data; };
let zahl = 0; const pruefe = async (name, f) => { try { await f(); zahl++; console.log('ok · ' + name); } catch (e) { console.error('FEHLER · ' + name + '\n' + String(e?.stack || e).slice(0, 1800)); process.exitCode = 1; } };
const p = muss(await dienst.from('office_projects').select('id,number,name').eq('number', '9913'))[0], mitglied = sitzung(env, A), fremd = sitzung(env, FREMD);
const ablegen = async (name, text, page = 1) => {
  const f = muss(await dienst.from('minds_work_files').insert({ user_id: A, project_id: p.id, name, size_bytes: 10, storage_path: A + '/' + crypto.randomUUID() + '.pdf' }).select('id'))[0], v = 'c'.repeat(64);
  muss(await dienst.from('minds_work_source_segments').insert({ user_id: A, project_id: p.id, file_id: f.id, source_version: v, segment_no: 0, segment_kind: 'page_text', locator: { page }, content: text, extractor: 'test' }).select('id'));
  muss(await dienst.from('minds_work_source_text_receipts').insert({ user_id: A, project_id: p.id, file_id: f.id, source_version: v, extractor: 'test', coverage: 'complete_text', segment_count: 1, content_chars: text.length, locator_class: 'pdf_page' }).select('id'));return f.id;
};
/* Was das Modell läse: nur aus den Stellen, die es bekommt */
const modell = async a => {
  const st = [...a.eingabe.matchAll(/<stelle nr="(\d+)" quelle="([^"]*)"[^>]*>\n([^]*?)\n<\/stelle>/g)].map(m => ({ nr: Number(m[1]), quelle: m[2], text: m[3] })), x = st.find(y => /OK FFB 3\. OG/.test(y.text));if (!x) return { ort: null, phase: null, haeuser: [], projekt: [] };
  const f = (feld, zahl, zitat, mehr = {}) => ({ feld, zahl, text: null, art: 'steht_da', rechnung: '', stelle: x.nr, zitat, ...mehr });
  return { ort: { adresse: 'Hangweg 4, 86150 Augsburg', land: null, stelle: x.nr, zitat: '86150 Augsburg' }, phase: { lph: null, stelle: 0, zitat: '' }, haeuser: [{ name: 'Haus Probe', kurz: 'Wohnhaus mit acht Wohnungen', massnahme: 'neubau', nutzungen: [{ art: 'wohnen', name: 'Wohnen', haupt: true, menge: null, nur_erdgeschoss: null, stelle: x.nr, zitat: '8 Wohnungen' }],
    felder: [f('hoehe', 9.3, 'OK FFB 3. OG +499,30', { art: 'gerechnet', rechnung: '499,30 − 490,00 = 9,30' }), f('geschosse', 4, '4 Geschosse'), f('wohnungen', 8, '8 Wohnungen'), f('groesste', 145, 'größte Wohnung 145 m²'), f('hoehe', 12, 'erfunden')] }], projekt: [{ thema: 'brandschutz', satz: 'Der Brandschutz ist noch nicht beauftragt.', stand: 'offen', stelle: x.nr, zitat: 'Brandschutz: noch nicht beauftragt' }] };
};
const wert = async sb => muss(await sb.from('office_projekt_angaben').select('wert,stand,quelle,verlauf').eq('project_id', p.id).eq('schluessel', SCHLUESSEL))[0];

await ablegen('SN_AA_001 Schnitt A-A.pdf', 'Schnitt A-A\nHangweg 4, 86150 Augsburg\nGelände +490,00\nOK FFB 3. OG +499,30\n4 Geschosse, 8 Wohnungen\ngrößte Wohnung 145 m²\nBrandschutz: noch nicht beauftragt');
await pruefe('Das Team liest und speichert mit seiner Sitzung; wer nicht dazugehört, sieht nichts und schreibt nichts', async () => {
  const l = await stellen(mitglied, p.id, { P });assert.ok(l.some(x => x.art === 'dokument' && /Schnitt A-A/.test(x.name) && x.stelle === 'Seite 1'), JSON.stringify(l.map(x => x.name)));assert.deepEqual(await stellen(fremd, p.id, { P }), []);
  const r = await hausLesen(mitglied, p, { rufe: modell, heute: '2026-12-28', P, landAus: L.landAus });assert.equal(r.status, 'gelesen');await speichern(mitglied, p.id, r.gelesen);
  const z = await wert(mitglied);assert.deepEqual([z.stand, z.quelle, z.wert.haeuser[0].werte], ['belegt', 'dokument', { nutzung: 'wohnen', hoehe: 9.3, geschosse: 4, wohnungen: 8, groesste: 145 }]);assert.equal(z.wert.ort.land, 'BY');
  assert.equal(muss(await fremd.from('office_projekt_angaben').select('wert').eq('project_id', p.id)).length, 0);await assert.rejects(speichern(fremd, p.id, r.gelesen), /speichern/);
  assert.equal((await hausLesen(mitglied, p, { rufe: async () => assert.fail('unverändert'), alt: z.wert, heute: '2026-12-28', P })).status, 'aktuell');
});
await pruefe('Der Assistent antwortet für dieses Haus, ohne dass jemand etwas eingetragen hat, und nennt die Unterlage; was jemand berichtigt, geht vor', async () => {
  const frag = async (a, sb = mitglied) => vorschriftenLesen(sb, a, { K, L, P, heute: '2026-12-28', projekt: await projektFuer(sb, '9913') });
  const r = await frag({ frage: 'Was gilt für unser Haus?' });assert.equal(r.land, 'Bayern');assert.equal(r.land_annahme, undefined, 'das Land kommt aus der Adresse');assert.equal(r.am_haus.was, 'Wohnhaus mit acht Wohnungen');assert.match(r.am_haus.masse_aus, /^SN_AA_001 Schnitt A-A, Seite 1/);assert.deepEqual(r.am_haus.im_projekt_festgehalten.map(x => [x.zu, x.stand]), [['Brandschutz', 'offen']]);
  muss(await mitglied.from('office_projekt_angaben').upsert([{ project_id: p.id, schluessel: 'haus', wert: { hoehe: 14, plan: 'ja' }, stand: 'angegeben', quelle: 'person', fundstelle: null }], { onConflict: 'project_id,schluessel' }).select('wert'));
  const n = await frag({ frage: 'Was gilt für unser Haus?' });assert.match(n.am_haus.masse, /^Oberster Fußboden 14,00 m/);assert.match(n.am_haus.masse_aus, /im Büro eingetragen/);
  globalThis.TBA_VORSCHRIFTEN_PRUEFEN = P;const s = await projektStand(mitglied, p.id);assert.match(s.angaben.haus.masse, /oberster Fußboden 14,00 m/i);assert.equal(s.angaben.haus_gelesen, undefined);
});
await pruefe('Das Modell aus Archicad: Auch der Steckbrief eines großen Hauses passt in seine Zeile; der Assistent rechnet mit seinen Maßen und kennt Räume und Mengen', async () => {
  const M = require('../../modell-kern.js'), raeume = Array.from({ length: 400 }, (_, i) => ({ id: i, nr: '1.' + i, name: 'Wohnen und Essen ' + i, kategorie: '', geschoss: '1. Obergeschoss', flaeche: 60 - i / 10, aussen: false, hoehe: 2.6 }));
  const zeilen = [[...M.KOPF], ...Array.from({ length: 90 }, (_, i) => [i < 45 ? '331' : '341', 'AW-' + i, 'Ziegel', 'Wand', 'EG', 'W' + i, 'k' + i, '1', '20.5', '7.4', '7.5'])], ergebnis = { modell: { teile: zeilen.slice(1), raeume, datei: { erstellt: '2026-12-20T16:20:00' } }, befunde: [], mengen: { zeilen, teile: zeilen.slice(1).map((z, i) => i), geraten: [] },
    haus: { werte: { hoehe: 9.12, geschosse: 5, wohnungen: 8, einheiten: 8 }, belege: { geschosse: { satz: 'EG bis 4. OG.', hinweis: '' } }, offen: [], raeume } };
  const w = M.steckbrief({ id: crypto.randomUUID(), name: 'Haus am Hang.ifczip', ergebnis, heute: '2026-12-26' }), legen = (sb, x) => sb.from('office_projekt_angaben').upsert([{ project_id: p.id, schluessel: 'haus_modell', wert: x, stand: 'angegeben', quelle: 'dokument', fundstelle: 'Haus am Hang.ifc' }], { onConflict: 'project_id,schluessel' }).select('wert');
  assert.ok(M.platz(w) > 9000, String(M.platz(w)));assert.equal(muss(await legen(mitglied, w))[0].wert.werte.hoehe, 9.12);assert.ok((await legen(mitglied, { ...w, zuviel: 'x'.repeat(12100 - M.platz(w)) })).error, 'mehr nimmt die Datenbank nicht: gemessen wird wie dort');assert.ok((await legen(fremd, w)).error, 'nur das Team legt ab');
  const r = await vorschriftenLesen(mitglied, { frage: 'Was gilt für unser Haus?' }, { K, L, P, heute: '2026-12-28', projekt: await projektFuer(mitglied, '9913') });assert.match(r.am_haus.masse, /5 Geschosse/);assert.match(r.am_haus.masse_aus, /Modell «Haus am Hang»/);
  const s = await projektStand(mitglied, p.id);assert.equal(s.angaben.haus_modell, undefined);assert.equal(s.angaben.modell.stand, '2026-12-20');assert.match(s.angaben.modell.raeume[0], /^1\.0 Wohnen und Essen 0 \(1\. Obergeschoss\), 60,0 m², 2,60 m hoch$/);assert.match(s.angaben.modell.mengen[0], /^KG 331 Wand AW-\d+: 1 Stück, 20,5 m²/);
});
await pruefe('Alle zehn Minuten: Der Dienst liest nach, was neu ist, ein Projekt je Lauf, und lässt das Eingetragene stehen', async () => {
  await ablegen('GR_DG_001 Grundriss DG.pdf', 'Grundriss Dachgeschoss\nWohnung 8 145,00 m²\nBrandschutz offen');const spaeter = n => new Date(Date.now() + n * 60000).toISOString(), lauf = n => checkLauf({ sb: dienst, C, A: An, planung, rufe: async () => null, haus: { rufe: modell, P, landAus: L.landAus }, heute: '2026-12-28', jetzt: spaeter(n) }, { eilig: true, projekt: p.id });
  // Zuerst liest der Projekt-Check selbst den neuen Text; das Haus kommt im nächsten Lauf dran.
  const erst = await lauf(5);assert.deepEqual(erst.fehler, []);const b = erst.haus ? erst : await lauf(15);assert.deepEqual(b.fehler, []);assert.equal(b.haus?.status, 'gelesen', JSON.stringify([erst, b]));const z = await wert(dienst);assert.equal(z.verlauf.length, 1);assert.equal(z.wert.haeuser[0].werte.hoehe, 9.3);
  assert.equal(muss(await dienst.from('office_projekt_angaben').select('wert').eq('project_id', p.id).eq('schluessel', 'haus'))[0].wert.hoehe, 14);assert.equal((await lauf(25)).haus, undefined, 'nichts Neues');
});
await pruefe('Das Baurecht des Hauses: Das Team prüft ein Paket mit seiner Sitzung und hakt ab, der Dienst macht den Rest; wer nicht dazugehört, sieht und schreibt nichts', async () => {
  const module = { B: require('../../baurecht-kern.js'), K, L, P }, B = module.B; let zuletzt = null;
  const rufe = async a => { zuletzt = a; if (a.aufgabe === 'gesamt') return { satz: 'An den Wohnungen hängt alles.', klaeren: [{ punkte: [1, 2], titel: 'Acht Wohnungen', heisst: 'Beides hängt an ihnen.', schritt: '', wer: 'buero' }], einfach: [], fragen: [], nebenfaelle: [] }; const l = [...a.eingabe.matchAll(/<regel nr="(\d+)"/g)].map(m => Number(m[1])), x = [...a.eingabe.matchAll(/<stelle nr="(\d+)"[^>]*>\n([^]*?)\n<\/stelle>/g)].find(m => /8 Wohnungen/.test(m[2])); return { punkte: [{ regeln: l.slice(0, 1), titel: 'Wohnungen', heisst: 'Das Haus hat acht Wohnungen.', warum: '', stand: 'widerspricht', belege: [{ stelle: Number(x[1]), zitat: '8 Wohnungen' }], schritt: 'Im Grundriss klären', wer: 'buero', phase: 'LPH3', gewicht: 'hoch' }], gerechnet: [], fraglich: [], nicht: l.length > 1 ? [{ regeln: l.slice(1), grund: 'Betrifft das Haus nicht' }] : [] }; };
  const s1 = await BP.stand(mitglied, p, module, { heute: '2026-12-28', offen: true });assert.equal(s1.fehlt, '');assert.ok(s1.pakete.length >= 7 && s1.pakete.every(x => x.status === 'fehlt'), JSON.stringify(s1.pakete));assert.ok(s1.anzahl > 100, String(s1.anzahl));
  const paket = s1.pakete[0].id, r = await BP.paketPruefen(mitglied, p, module, { paket, rufe, heute: '2026-12-28' });assert.equal(r.status, 'geprueft');assert.match(zuletzt.eingabe, /<haus>\nWohnhaus mit acht Wohnungen/);
  const zeile = muss(await mitglied.from('office_baurecht').select('*').eq('project_id', p.id).eq('paket', paket))[0];assert.deepEqual([zeile.created_by, zeile.laeuft_seit, zeile.version, zeile.ergebnis.punkte[0].st], [A, null, B.VERSION, 'widerspricht']);assert.equal(Object.values(zeile.ergebnis.stellen)[0].art, 'dokument');
  assert.equal((await BP.paketPruefen(mitglied, p, module, { paket, rufe: async () => assert.fail('schon geprüft'), heute: '2026-12-28' })).status, 'aktuell');
  // Die Sperre: Ist sie jung, liest niemand dasselbe zugleich; ist sie alt, geht es weiter.
  muss(await dienst.from('office_baurecht').update({ laeuft_seit: new Date().toISOString() }).eq('project_id', p.id).eq('paket', paket).select('paket'));assert.equal((await BP.paketPruefen(mitglied, p, module, { paket, neu: true, rufe: async () => assert.fail('gesperrt'), heute: '2026-12-28' })).status, 'laeuft');
  muss(await dienst.from('office_baurecht').update({ laeuft_seit: new Date(Date.now() - 6e5).toISOString() }).eq('project_id', p.id).eq('paket', paket).select('paket'));assert.equal((await BP.paketPruefen(mitglied, p, module, { paket, neu: true, rufe, heute: '2026-12-28' })).status, 'geprueft');
  // Abhaken und wieder öffnen; niemand löscht
  const regel = zeile.ergebnis.punkte[0].r[0], haken = (sb, stand) => sb.from('office_baurecht_entscheide').upsert([{ project_id: p.id, haus: '', regel, stand, bei: 'widerspricht' }], { onConflict: 'project_id,haus,regel' }).select('stand');
  assert.equal(muss(await haken(mitglied, 'erledigt'))[0].stand, 'erledigt');assert.equal(muss(await haken(mitglied, 'offen'))[0].stand, 'offen');assert.ok((await mitglied.from('office_baurecht_entscheide').delete().eq('project_id', p.id)).error);
  assert.equal(muss(await fremd.from('office_baurecht').select('paket').eq('project_id', p.id)).length, 0);assert.ok((await haken(fremd, 'erledigt')).error);assert.equal((await BP.stand(fremd, p, module, { heute: '2026-12-28', ablegen: false })).fehlt, 'land');
  // Der Dienst liest die übrigen, vier je Lauf, bis nichts mehr offen ist.
  const jetzt = n => new Date(Date.now() + n * 60000).toISOString();let l, n = 0;let zusammen = 0;while ((l = await BP.nachpruefen(dienst, [p], module, { rufe, heute: '2026-12-28', jetzt: jetzt(n * 10) })) && n++ < 9) { assert.deepEqual(l.fehler, [], JSON.stringify(l));if (l.geprueft[0] === 'gesamt geprueft') zusammen++; }
  const alle = muss(await dienst.from('office_baurecht').select('paket,geprueft_am,created_by').eq('project_id', p.id));assert.equal(alle.filter(x => !['vorab', 'gesamt'].includes(x.paket) && x.geprueft_am).length, s1.pakete.length);
  // Zuletzt, einmal, der Blick über alles: Er steht dort, wo ihn das Team liest.
  assert.equal(zusammen, 1);const gesamt = muss(await mitglied.from('office_baurecht').select('ergebnis,fehler').eq('project_id', p.id).eq('paket', 'gesamt'))[0];assert.equal(gesamt.fehler, null);assert.equal(gesamt.ergebnis.satz, 'An den Wohnungen hängt alles.');assert.equal(gesamt.ergebnis.klaeren[0].p.length, 2);assert.ok(alle.some(x => x.created_by === null));
  // Der Assistent antwortet damit, und «Braucht Sie» bekommt seine Karte: beides mit den echten Rechten; wer nicht dazugehört, erfährt nichts.
  const frag = async sb => (await vorschriftenLesen(sb, { frage: 'Was gilt für unser Haus?' }, { K, L, P, B, heute: '2026-12-28', projekt: { id: p.id, name: '9913' } })).durchgegangen, a = await frag(mitglied);
  assert.equal(a.in_einem_satz, 'An den Wohnungen hängt alles.');assert.equal(a.jetzt_klaeren[0].punkt, 'Acht Wohnungen');assert.ok(a.jetzt_klaeren[0].stelle);assert.equal(await frag(fremd), undefined);
  await baurechtMelden(p, { sb: dienst, C, baurecht: { module } });const karten = async sb => muss(await sb.from('office_projekt_fragen').select('schluessel,titel,status,quelle').eq('project_id', p.id).like('schluessel', 'baurecht:%').order('schluessel')), k = (await karten(mitglied)).find(x => x.titel === 'Baurecht: Acht Wohnungen');
  assert.match(k?.schluessel, /^baurecht:w:/);assert.deepEqual([k.status, k.quelle], ['offen', 'system']);assert.equal(muss(await mitglied.from('office_projekt_fragen').update({ status: 'erledigt', antwort_quelle: 'system' }).eq('project_id', p.id).eq('schluessel', k.schluessel).eq('status', 'offen').select('id')).length, 1);
  await baurechtMelden(p, { sb: dienst, C, baurecht: { module } });assert.equal((await karten(dienst)).find(x => x.schluessel === k.schluessel).status, 'offen', 'solange der Widerspruch besteht, trägt ihn das Office wieder nach');muss(await dienst.from('office_projekt_fragen').delete().eq('project_id', p.id).like('schluessel', 'baurecht:%').select('id'));
  muss(await dienst.from('office_baurecht').delete().eq('project_id', p.id).select('paket'));muss(await dienst.from('office_baurecht_entscheide').delete().eq('project_id', p.id).select('regel'));
});
// Was hier steht, bleibt für die folgenden Prüfungen nicht liegen: Projekt 9913 hatte vorher kein Haus.
muss(await dienst.from('office_projekt_angaben').update({ wert: {} }).eq('project_id', p.id).in('schluessel', ['haus', 'haus_modell', SCHLUESSEL]).select('schluessel'));
console.log(process.exitCode ? 'FEHLER' : zahl + ' Prüfungen in Ordnung');
