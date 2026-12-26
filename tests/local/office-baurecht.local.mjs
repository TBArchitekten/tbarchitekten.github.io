// «Baurecht» liest das Haus im erfundenen Office (26.12.2026): mit dem echten Schema und den echten Rechten, das Modell als Funktion. Läuft nur im CI nach
// office-vorschriften.local.mjs (dort liegt der Wortlaut; Projekt 9913 LPH 5).
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { umgebung, sitzung } from './rest-client.mjs';
import { projektFuer, projektStand } from '../../supabase/functions/_office/werkzeug-lesen.mjs';
import { vorschriftenLesen } from '../../supabase/functions/_office/vorschriften-lesen.mjs';
import { SCHLUESSEL, hausLesen, speichern, stellen } from '../../supabase/functions/_office/haus-lesen.mjs';
import { checkLauf } from '../../supabase/functions/_office/projekt-check.mjs';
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
// Was hier steht, bleibt für die folgenden Prüfungen nicht liegen: Projekt 9913 hatte vorher kein Haus.
muss(await dienst.from('office_projekt_angaben').update({ wert: {} }).eq('project_id', p.id).in('schluessel', ['haus', 'haus_modell', SCHLUESSEL]).select('schluessel'));
console.log(process.exitCode ? 'FEHLER' : zahl + ' Prüfungen in Ordnung');
