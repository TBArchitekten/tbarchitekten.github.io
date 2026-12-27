// Vorschriften im erfundenen Office (25.12.2026): abgelegt wie in der Nacht, gelesen wie vom Assistenten und vom Connector, mit dem echten Schema, der echten
// Suche und den echten Rechten; dazu der Hinweis in «Braucht Sie». Läuft nur im CI nach office-projektbeginn.local.mjs (Projekte 9911 LPH 1 und 2, 9913 LPH 5).
// Der Wortlaut ist ein Auszug des amtlichen (tests/browser/fixtures/vorschriften.json).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { umgebung, sitzung } from './rest-client.mjs';
import { projektFuer } from '../../supabase/functions/_office/werkzeug-lesen.mjs';
import { vorschriftenLesen } from '../../supabase/functions/_office/vorschriften-lesen.mjs';
import { checkLauf } from '../../supabase/functions/_office/projekt-check.mjs';
import { VORSCHRIFTEN } from '../../supabase/functions/office-vorschriften/quellen.mjs';
import { LESUNG, ausAblage, volltext } from '../../supabase/functions/office-vorschriften/lesen.mjs';
import { angekuendigtVon, seiteVon } from '../../supabase/functions/office-vorschriften/gesetzblatt.mjs';
const require = createRequire(import.meta.url), env = umgebung(), dienst = sitzung(env, 'dienst'), A = 'a1000000-0000-4000-8000-0000000000a1', FREMD = 'f9000000-0000-4000-8000-0000000000f9';
const K = require('../../supabase/functions/_office/vorschriften-kern.js'), L = require('../../supabase/functions/_office/vorschriften-laender.js'), P = require('../../supabase/functions/_office/vorschriften-pruefen.js'), C = require('../../projekt-check-kern.js'), An = require('../../projektangaben-kern.js'), planung = require('../../terminplan-planning.js');
const muss = r => { assert.equal(r.error, null, JSON.stringify(r.error)); return r.data; };
let zahl = 0; const pruefe = async (name, f) => { try { await f(); zahl++; console.log('ok · ' + name); } catch (e) { console.error('FEHLER · ' + name + '\n' + String(e?.stack || e).slice(0, 1800)); process.exitCode = 1; } };
const AUSZUG = JSON.parse(fs.readFileSync(new URL('../browser/fixtures/vorschriften.json', import.meta.url), 'utf8')), lbo = VORSCHRIFTEN.find(v => v.id === 'bw-lbo');
// Dazu erfundene Absätze der BauNVO: An ihnen erkennt das Office, dass die beschlossene Änderung angekommen ist.
const probe = (s, text) => ({ schluessel: s, nr: '§ ' + s, titel: 'Probe', gliederung: [], inhalt: [['a', '', [['p', text]]]] }), WEITERE = ['1', '3', '11', '13', '14', '17'];
const GESETZE = [...AUSZUG.vorschriften.map(v => v.id === 'bund-baunvo' ? { ...v, teile: [...v.teile, ...WEITERE.map(s => probe(s, 'Bisheriger Wortlaut zu § ' + s + '.'))] } : v), { ...lbo, gilt_ab: lbo.giltAb, teile: JSON.parse(fs.readFileSync(new URL('../../supabase/functions/office-vorschriften/bw-lbo.json', import.meta.url), 'utf8')) }];
const ablegen = (id, giltAb, stand, teile, angekuendigt = []) => dienst.rpc('office_vorschrift_speichern', { p: { id, gilt_ab: giltAb || '', stand: stand || '', angekuendigt, lesung: LESUNG, teile: teile.map(t => ({ ...t, volltext: volltext(t.inhalt, { saetze: false }) })) } });
const frag = async (sub, a, heute = '2026-12-28') => { const sb = sitzung(env, sub), p = a.project ? await projektFuer(sb, a.project) : null; assert.ok(!p?.fehler, JSON.stringify(p)); return vorschriftenLesen(sb, a, { K, L, P, heute, projekt: p }); };

await pruefe('Ablegen wie in der Nacht; ein zweites Mal ändert nichts', async () => {
  muss(await dienst.from('office_vorschriften').upsert(VORSCHRIFTEN.map(v => ({ id: v.id, land: v.land, kuerzel: v.kuerzel, titel: v.titel, einheit: v.einheit, gruppe: v.gruppe, url: v.url, muster: v.muster, sortierung: v.sortierung })), { onConflict: 'id' }));
  for (const v of GESETZE) assert.equal(muss(await ablegen(v.id, v.gilt_ab, v.stand, v.teile)).teile, v.teile.length, v.id);
  const r = muss(await ablegen(GESETZE[0].id, GESETZE[0].gilt_ab, GESETZE[0].stand, GESETZE[0].teile));assert.equal(r.gleich, GESETZE[0].teile.length);assert.deepEqual(r.geaendert, []);
});
await pruefe('Ein Mitglied fragt: Thema, Fundstelle, Suche im Wortlaut, zwei Länder', async () => {
  const t = await frag(A, { frage: 'Laubengang', project: '9911', land: 'BY' });assert.equal(t.status, 'ok');assert.match(t.projekt, /9911/);assert.ok(t.themen[0].regeln.some(x => x.stelle === 'Art. 34 Abs. 5 BayBO' && x.ab === '01.01.2027'));
  const w = (await frag(A, { frage: 'Art. 34 Abs. 5 BayBO' })).wortlaut[0];assert.match(w.wortlaut, /^\(5\) Für Wände und Brüstungen/);assert.match(w.aenderung, /^Ab 01\.01\.2027/);
  // «Lichtkuppel» ist kein Thema: Hier antwortet nur die Suche im Wortlaut, mit der gebeugten Form.
  const s = await frag(A, { frage: 'Lichtkuppel', land: 'BY' });assert.equal(s.themen, undefined);assert.ok(s.fundstellen.some(x => x.stelle === 'Art. 30 BayBO' && /Lichtkuppeln/.test(x.auszug)), JSON.stringify(s).slice(0, 400));
  const g = await frag(A, { frage: 'Blitzschutzanlagen', land: 'BW' });assert.ok([...(g.themen || []).flatMap(x => x.regeln || []), ...(g.fundstellen || [])].some(x => /^§ 15 /.test(x.stelle)), JSON.stringify(g).slice(0, 400));
  const v = await frag(A, { frage: 'Raumhöhe', vergleich: true });assert.ok(v.themen[0].bayern.length && v.themen[0].baden_wuerttemberg.length);
});
await pruefe('Am Haus: Aus der Machbarkeit oder aus den Angaben des Projekts folgt, was gilt; die Maße speichert das Projektteam, und ein Tag in der Frage gibt Termine', async () => {
  const sb = sitzung(env, A), p = muss(await dienst.from('office_projects').select('id').eq('number', '9911'))[0].id, haus = (name, klasse, hoehe, geschosse) => ({ name, klasse, hoehe, geschosse, wohnungen: 8, groesste: 140, summe: 1100, frei: true });
  assert.match((await frag(A, { frage: 'Aufzug', project: '9911', land: 'BW' })).am_haus_fehlt, /Maße des Hauses kennt das Office nicht/);
  muss(await sb.from('office_machbarkeiten').insert({ project_id: p, titel: 'Machbarkeit Probe', state: { ort: { land: 'BW' }, masse: { name: 'Machbarkeit Probe', land: 'BW', plan: 'ja', gebiet: 'WA', gross: false, haeuser: [haus('Haus 1', 3, 6, 3), haus('Haus 2', 4, 9.8, 4)] } } }).select('id'));
  const s = await frag(A, { frage: 'Haus prüfen', project: '9911', land: 'BW' });assert.match(s.am_haus.masse_aus, /^Machbarkeit Probe, Haus 2/);assert.ok(s.am_haus.ergebnisse.some(e => e.was === 'Verfahren' && e.ergebnis === 'Kenntnisgabeverfahren möglich' && /§ 51 Abs\. 1 LBO/.test(e.stelle)), JSON.stringify(s.am_haus).slice(0, 600));
  // So speichert die Seite; ein zweites Mal ersetzt den Wert, und der alte steht im Verlauf.
  const zeile = wert => [{ project_id: p, schluessel: 'haus', wert, stand: 'angegeben', quelle: 'person', fundstelle: null }], auf = { onConflict: 'project_id,schluessel' }, wert = { nutzung: 'wohnen', hoehe: 9.8, geschosse: 4, wohnungen: 8, groesste: 140, plan: 'ja' };
  assert.equal(muss(await sb.from('office_projekt_angaben').upsert(zeile(wert), auf).select('wert,fundstelle'))[0].wert.hoehe, 9.8);const z = muss(await sb.from('office_projekt_angaben').upsert(zeile({ ...wert, hoehe: 14, geschosse: 5 }), auf).select('wert,verlauf'))[0];assert.equal(z.verlauf.length, 1);assert.equal(z.verlauf[0].wert.hoehe, 9.8);
  const r = await frag(A, { frage: 'Aufzug', project: '9911', land: 'BW' }), x = r.am_haus.ergebnisse.find(e => e.was === 'Aufzug');assert.match(r.am_haus.masse_aus, /^im Büro eingetragen/);assert.equal(x.ergebnis, 'nötig');assert.match(x.stelle, /^§ 29 Abs\. 2 LBO/);
  const f = await sitzung(env, FREMD).from('office_projekt_angaben').upsert(zeile(wert), auf).select('wert');assert.ok(f.error || !f.data.length, 'wer nicht im Team ist, ändert nichts');assert.equal(muss(await dienst.from('office_projekt_angaben').select('wert').eq('project_id', p).eq('schluessel', 'haus'))[0].wert.hoehe, 14);
  const t = await frag(A, { frage: 'Fristen Bauantrag 11.01.2027', project: '9911', land: 'BW' });assert.deepEqual(t.termine.fristen[0].dann.map(y => y.am), ['11.02.2027', '11.03.2027', '11.05.2027']);
});
await pruefe('Nordrhein-Westfalen und Brandenburg: Paragrafen zum Thema, Suche nur im eigenen Land, und was die Seite des Landes ankündigt', async () => {
  const l = JSON.parse(fs.readFileSync(new URL('../browser/fixtures/vorschriften-laender.json', import.meta.url), 'utf8')).vorschriften.filter(v => v.land !== 'BUND');for (const v of l) assert.equal(muss(await ablegen(v.id, v.gilt_ab, v.stand, v.teile, v.angekuendigt || [])).teile, v.teile.length, v.id);
  const t = await frag(A, { frage: 'Geländer', land: 'NRW' });assert.deepEqual(t.themen[0].paragrafen.map(x => x.stelle), ['§ 38 BauO NRW']);assert.ok(t.themen[0].regeln.some(x => /^Umwehrung nötig: ab mehr als 1 m Absturzhöhe$/.test(x.satz) && x.stelle === '§ 38 Abs. 1 BauO NRW'), JSON.stringify(t.themen[0].regeln));assert.ok(!JSON.stringify(t).includes('BayBO'));
  const s = await frag(A, { frage: 'Fahrgassen', land: 'NW' });assert.ok(JSON.stringify(s).includes('§ 125 SBauVO'), JSON.stringify(s).slice(0, 400));
  assert.match((await frag(A, { frage: '§ 61 BbgBO' })).wortlaut[0].aenderung, /^Ab 01\.01\.2027 gilt eine neue Fassung \(GVBl\. I Nr\. 20 vom 29\.06\.2026\)/);
});
await pruefe('Richtlinien, BayTB, Muster, VOB und DSGVO: Alle Texte der Ablage passen in die Datenbank, auch die mit sechshundert Teilen; gelesen in Bayern mit dem Satz, was sie gelten', async () => {
  for (const v of VORSCHRIFTEN.filter(v => v.art === 'ablage')) {
    const g = ausAblage(JSON.parse(fs.readFileSync(new URL('../../vorschriften-texte/' + v.quelle, import.meta.url), 'utf8'))), p = { id: v.id, gilt_ab: g.giltAb, stand: g.stand, angekuendigt: [], lesung: LESUNG, teile: g.teile }, ab = Date.now();
    assert.equal(muss(await dienst.rpc('office_vorschrift_speichern', { p })).teile, g.teile.length, v.id);const ms = Date.now() - ab;assert.ok(ms < 6000, v.id + ': ' + ms + ' ms');
    if (v.id === 'by-baytb') { const r = muss(await dienst.rpc('office_vorschrift_speichern', { p }));assert.equal(r.gleich, g.teile.length);assert.deepEqual([r.geaendert, r.neu, r.entfallen], [[], [], []]);console.log('  BayTB: ' + ms + ' ms') }
  }
  const w = (await frag(A, { frage: 'Nr. 4.1.3 M-LAR', project: '9911', land: 'BY' })).wortlaut[0];assert.match(w.wortlaut, /mindestens 50 mm erforderlich/);assert.match(w.gilt, /^In Bayern eingeführt mit Nr\. A 2\.2\.1\.8 BayTB/);
  // Die Suche: «Hubrettungsfahrzeugen» steht in der Richtlinie; das Muster der Garagenverordnung nur, wo die des Landes fehlt.
  const s = await frag(A, { frage: 'Hubrettungsfahrzeuge', land: 'BY' });assert.ok(JSON.stringify(s).includes('Feuerwehrflächen-RL'), JSON.stringify(s).slice(0, 500));const stellen = async land => (await frag(A, { frage: 'Gemeinschaftsgaragen', land })).fundstellen || [];
  for (const [land, soll] of [['BY', false], ['HE', true]]) { const l = await stellen(land);assert.equal(l.some(x => / MGarVO$/.test(x.stelle)), soll && l.length > 0, land + ' ' + JSON.stringify(l).slice(0, 300)); }
  const z = await frag(A, { frage: 'Feuerwehrzufahrt', land: 'HE' });assert.ok(z.themen[0].paragrafen.some(x => x.stelle === 'Nr. 2 Feuerwehrflächen-RL' && /^In Hessen eingeführt mit Nr\. A 2\.2\.1\.1 H-VV TB, angepasst durch Anlage A 2\.2\.1\.1\/1; abgedruckt in Anhang HE 1\.$/.test(x.gilt)), JSON.stringify(z).slice(0, 500));
});
await pruefe('Wer kein Mitglied ist, bekommt keinen Wortlaut und erst recht keine erfundene Regel', async () => {
  const r = await frag(FREMD, { frage: 'Treppe', land: 'BY' });assert.equal(r.status, 'nicht_verfuegbar');assert.equal(r.themen, undefined);
});
await pruefe('«Braucht Sie»: Der Lauf der Nacht legt die Karte nur beim Projekt ab, das noch geplant wird; ein zweiter Lauf keine zweite', async () => {
  const p = async nr => muss(await dienst.from('office_projects').select('id').eq('number', nr))[0].id, fragen = async nr => muss(await dienst.from('office_projekt_fragen').select('schluessel,titel,status,bezug').eq('project_id', await p(nr))).filter(x => x.schluessel.startsWith('recht:'));
  const lauf = async () => { const r = await checkLauf({ sb: dienst, C, A: An, planung, V: K, rufe: async () => ({ antworten: [], funde: [] }), heute: '2027-01-20', jetzt: '2027-01-20T04:10:00Z' }, {});assert.deepEqual(r.fehler, []); };
  await lauf();const zwei = await fragen('9911'), x = zwei.find(f => /^Seit 01\.01\.2027 gelten? .*in neuer Fassung$/.test(f.titel)), y = zwei.find(f => f.titel === 'Das BauGB und die BauNVO ändern sich demnächst');assert.equal(zwei.length, 2, zwei.map(f => f.titel).join(' | '));assert.ok(x && y, zwei.map(f => f.titel).join(' | '));assert.equal(x.status, 'offen');assert.deepEqual(x.bezug.antworten.map(a => a[0]), ['recht', 'gesehen']);assert.equal(y.bezug.recht, 'alle:staedtebau-2026');assert.equal((await fragen('9913')).length, 0, 'die Ausführung läuft');
  await lauf();assert.equal((await fragen('9911')).length, 2);
});
const p9911 = muss(await dienst.from('office_projects').select('id').eq('number', '9911'))[0].id, REFORM = 'Gesetz zur Modernisierung des Städtebau- und Raumordnungsrechts';
const vollgeschoss = async heute => (await frag(A, { frage: 'Vollgeschoss', land: 'BY' }, heute)).themen[0].regeln.filter(x => x.stelle === '§ 20 Abs. 1 BauNVO').map(x => [x.ab || '', x.bis || '']);
const karten = async () => muss(await dienst.from('office_projekt_fragen').select('id,schluessel,titel,status,bezug').eq('project_id', p9911)).filter(x => x.schluessel.startsWith('recht:staedtebau-2026:'));
const nacht = async heute => assert.deepEqual((await checkLauf({ sb: dienst, C, A: An, planung, V: K, rufe: async () => ({ antworten: [], funde: [] }), heute, jetzt: heute + 'T04:20:00Z' }, {})).fehler, []);
const blaetter = async () => muss(await dienst.from('office_gesetzblatt').select('jahr,nr,titel,am,ausgefertigt_am,betrifft,url').neq('betrifft', '{}').gte('am', '2025-06-01').order('am', { ascending: false }).limit(400));
await pruefe('Beschlossen, dann verkündet: Der Tag aus dem Bundesgesetzblatt steht an jedem Satz, und die Karte in «Braucht Sie» bleibt dieselbe', async () => {
  const offen = 'beschlossen, noch nicht verkündet';assert.deepEqual(await vollgeschoss('2027-01-20'), [['', 'die beschlossene neue Fassung verkündet ist'], [offen, ''], [offen, '']]);const [vorher] = await karten();
  // Die Nummern von 2026, die eine der Vorschriften ändern, stehen seit der Migration da; alle sind älter als die erfundene.
  const davor = await blaetter();assert.ok(davor.length >= 8 && davor.every(x => x.jahr === 2026 && x.betrifft.every(id => VORSCHRIFTEN.some(v => v.id === id))));muss(await dienst.from('office_gesetzblatt').upsert([{ jahr: 2027, nr: 9, titel: REFORM, am: '2027-01-24', ausgefertigt_am: '2027-01-20', fna: ['213-1', '213-1-2'], betrifft: ['bund-baugb', 'bund-baunvo'], url: seiteVon(2027, 9) }], { onConflict: 'jahr,nr' }));
  const b = await blaetter();assert.equal(b.length, davor.length + 1);assert.equal(b[0].nr, 9);for (const id of ['bund-baugb', 'bund-baunvo']) muss(await dienst.from('office_vorschriften').update({ angekuendigt: angekuendigtVon(VORSCHRIFTEN.find(v => v.id === id), 'zuletzt geändert durch Art. 2 G v. 3.7.2023 I Nr. 176', b, '2027-01-24') }).eq('id', id));
  assert.deepEqual(await vollgeschoss('2027-01-24'), [['', '24.01.2027'], ['25.01.2027', ''], ['25.01.2027', '']]);assert.deepEqual(await vollgeschoss('2027-01-25'), [['25.01.2027', ''], ['25.01.2027', '']], 'der alte Satz endet, auch wenn der Wortlaut hier noch der alte ist');
  assert.match((await frag(A, { frage: '§ 20 BauNVO' }, '2027-01-25')).wortlaut[0].aenderung, /^Seit 25\.01\.2027 gilt eine neue Fassung \(Gesetz zur Modernisierung .*, BGBl\. 2027 I Nr\. 9\)\. Der Wortlaut hier ist noch der bisherige\./);
  await nacht('2027-01-24');const [k, ...rest] = await karten();assert.equal(rest.length, 0);assert.equal(k.id, vorher.id);assert.equal(k.titel, 'Ab 25.01.2027 gelten das BauGB und die BauNVO in neuer Fassung');
});
await pruefe('Kommt die neue Fassung einige Nächte später, entscheidet wieder der Text; der Tag bleibt der aus dem Gesetzblatt', async () => {
  const id = 'bund-baunvo', stand = 'zuletzt geändert durch Art. 3 G v. 20.1.2027 I Nr. 9', [vorher] = await karten(), alt = GESETZE.find(v => v.id === id).teile.filter(t => t.schluessel !== '20');
  const r = muss(await ablegen(id, '', stand, [...alt.map(t => probe(t.schluessel, 'Neuer Wortlaut zu § ' + t.schluessel + '.')), ...AUSZUG.staedtebau.teile], angekuendigtVon(VORSCHRIFTEN.find(v => v.id === id), stand, await blaetter(), '2027-01-28')));assert.equal(r.geaendert.length, 7);
  // Die Datenbank nimmt den Tag, an dem sie liest; der Test braucht einen festen.
  const [k] = muss(await dienst.from('office_vorschriften').select('fassungen,angekuendigt').eq('id', id));assert.equal(k.angekuendigt[0].da, true);muss(await dienst.from('office_vorschriften').update({ fassungen: k.fassungen.map(f => ({ ...f, ab: '2027-01-28', am: '2027-01-28' })) }).eq('id', id));
  assert.deepEqual(await vollgeschoss('2027-01-29'), [['', ''], ['', '']]);await nacht('2027-01-29');const l = await karten();assert.equal(l.length, 1);assert.equal(l[0].id, vorher.id);assert.equal(l[0].titel, 'Seit 25.01.2027 gelten das BauGB und die BauNVO in neuer Fassung');
});
await pruefe('Eine neue Fassung: der neue Text gilt, der alte bleibt lesbar', async () => {
  const by = AUSZUG.vorschriften.find(v => v.id === 'by-baybo'), neu = AUSZUG.januar.teile.find(t => t.schluessel === '34'), gestern = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  const r = muss(await ablegen('by-baybo', gestern, 'Test', by.teile.map(t => t.schluessel === '34' ? { ...t, titel: neu.titel, inhalt: neu.inhalt } : t)));assert.deepEqual(r.geaendert.map(x => x.s), ['34']);
  const w = (await frag(A, { frage: 'Art. 34 Abs. 5 BayBO' }, '2027-01-10')).wortlaut[0];assert.match(w.wortlaut, /mindestens 1,50 m breit/);assert.match(w.vorher, /^\(5\) Für Wände und Brüstungen/);
});
console.log(zahl + ' Szenarien');
