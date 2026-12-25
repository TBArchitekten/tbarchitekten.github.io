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
import { LESUNG, volltext } from '../../supabase/functions/office-vorschriften/lesen.mjs';
const require = createRequire(import.meta.url), env = umgebung(), dienst = sitzung(env, 'dienst'), A = 'a1000000-0000-4000-8000-0000000000a1', FREMD = 'f9000000-0000-4000-8000-0000000000f9';
const K = require('../../supabase/functions/_office/vorschriften-kern.js'), C = require('../../projekt-check-kern.js'), An = require('../../projektangaben-kern.js'), planung = require('../../terminplan-planning.js');
const muss = r => { assert.equal(r.error, null, JSON.stringify(r.error)); return r.data; };
let zahl = 0; const pruefe = async (name, f) => { try { await f(); zahl++; console.log('ok · ' + name); } catch (e) { console.error('FEHLER · ' + name + '\n' + String(e?.stack || e).slice(0, 1800)); process.exitCode = 1; } };
const AUSZUG = JSON.parse(fs.readFileSync(new URL('../browser/fixtures/vorschriften.json', import.meta.url), 'utf8')), lbo = VORSCHRIFTEN.find(v => v.id === 'bw-lbo');
// Dazu erfundene Absätze der BauNVO: An ihnen erkennt das Office, dass die beschlossene Änderung angekommen ist.
const probe = (s, text) => ({ schluessel: s, nr: '§ ' + s, titel: 'Probe', gliederung: [], inhalt: [['a', '', [['p', text]]]] }), WEITERE = ['1', '3', '11', '13', '14', '17'];
const GESETZE = [...AUSZUG.vorschriften.map(v => v.id === 'bund-baunvo' ? { ...v, teile: [...v.teile, ...WEITERE.map(s => probe(s, 'Bisheriger Wortlaut zu § ' + s + '.'))] } : v), { ...lbo, gilt_ab: lbo.giltAb, teile: JSON.parse(fs.readFileSync(new URL('../../supabase/functions/office-vorschriften/bw-lbo.json', import.meta.url), 'utf8')) }];
const ablegen = (id, giltAb, stand, teile) => dienst.rpc('office_vorschrift_speichern', { p: { id, gilt_ab: giltAb || '', stand: stand || '', angekuendigt: [], lesung: LESUNG, teile: teile.map(t => ({ ...t, volltext: volltext(t.inhalt, { saetze: false }) })) } });
const frag = async (sub, a, heute = '2026-12-28') => { const sb = sitzung(env, sub), p = a.project ? await projektFuer(sb, a.project) : null; assert.ok(!p?.fehler, JSON.stringify(p)); return vorschriftenLesen(sb, a, { K, heute, projekt: p }); };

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
await pruefe('Wer kein Mitglied ist, bekommt keinen Wortlaut und erst recht keine erfundene Regel', async () => {
  const r = await frag(FREMD, { frage: 'Treppe', land: 'BY' });assert.equal(r.status, 'nicht_verfuegbar');assert.equal(r.themen, undefined);
});
await pruefe('«Braucht Sie»: Der Lauf der Nacht legt die Karte nur beim Projekt ab, das noch geplant wird; ein zweiter Lauf keine zweite', async () => {
  const p = async nr => muss(await dienst.from('office_projects').select('id').eq('number', nr))[0].id, fragen = async nr => muss(await dienst.from('office_projekt_fragen').select('schluessel,titel,status,bezug').eq('project_id', await p(nr))).filter(x => x.schluessel.startsWith('recht:'));
  const lauf = async () => { const r = await checkLauf({ sb: dienst, C, A: An, planung, V: K, rufe: async () => ({ antworten: [], funde: [] }), heute: '2027-01-20', jetzt: '2027-01-20T04:10:00Z' }, {});assert.deepEqual(r.fehler, []); };
  await lauf();const zwei = await fragen('9911'), x = zwei.find(f => /^Seit 01\.01\.2027 gelten? .*in neuer Fassung$/.test(f.titel)), y = zwei.find(f => f.titel === 'Das BauGB und die BauNVO ändern sich demnächst');assert.equal(zwei.length, 2, zwei.map(f => f.titel).join(' | '));assert.ok(x && y, zwei.map(f => f.titel).join(' | '));assert.equal(x.status, 'offen');assert.deepEqual(x.bezug.antworten.map(a => a[0]), ['recht', 'gesehen']);assert.equal(y.bezug.recht, 'alle:staedtebau-2026');assert.equal((await fragen('9913')).length, 0, 'die Ausführung läuft');
  await lauf();assert.equal((await fragen('9911')).length, 2);
});
await pruefe('Beschlossen ohne Tag: Kommt die neue Fassung in der Nacht, gilt der neue Satz, und in «Braucht Sie» bleibt es dieselbe Karte', async () => {
  const regeln = async () => (await frag(A, { frage: 'Vollgeschoss', land: 'BY' }, '2027-01-20')).themen[0].regeln.filter(x => x.stelle === '§ 20 Abs. 1 BauNVO'), id = 'bund-baunvo', p9911 = muss(await dienst.from('office_projects').select('id').eq('number', '9911'))[0].id;
  const karten = async () => muss(await dienst.from('office_projekt_fragen').select('id,schluessel,titel,status').eq('project_id', p9911)).filter(x => x.schluessel.startsWith('recht:staedtebau-2026:'));
  let l = await regeln();assert.deepEqual(l.map(x => x.ab || x.bis), ['die beschlossene neue Fassung verkündet ist', 'beschlossen, noch nicht verkündet', 'beschlossen, noch nicht verkündet']);const [vorher] = await karten();
  const alt = GESETZE.find(v => v.id === id).teile.filter(t => t.schluessel !== '20'), r = muss(await ablegen(id, '', 'zuletzt geändert durch das neue Gesetz', [...alt.map(t => probe(t.schluessel, 'Neuer Wortlaut zu § ' + t.schluessel + '.')), ...AUSZUG.staedtebau.teile]));assert.equal(r.geaendert.length, 7);
  // Die Datenbank nimmt den Tag, an dem sie liest; der Test braucht einen festen.
  const [k] = muss(await dienst.from('office_vorschriften').select('fassungen').eq('id', id));muss(await dienst.from('office_vorschriften').update({ fassungen: k.fassungen.map(f => ({ ...f, ab: '2027-01-12', am: '2027-01-12' })) }).eq('id', id));
  l = await regeln();assert.equal(l.length, 2);assert.ok(l.every(x => !x.ab && !x.bis), JSON.stringify(l));assert.match(l[0].satz, /in allen Ländern dasselbe/);
  const lauf = await checkLauf({ sb: dienst, C, A: An, planung, V: K, rufe: async () => ({ antworten: [], funde: [] }), heute: '2027-01-20', jetzt: '2027-01-20T04:20:00Z' }, {});assert.deepEqual(lauf.fehler, []);const nachher = await karten();assert.equal(nachher.length, 1);assert.equal(nachher[0].id, vorher.id);assert.equal(nachher[0].titel, 'Seit 12.01.2027 gelten das BauGB und die BauNVO in neuer Fassung');
});
await pruefe('Eine neue Fassung: der neue Text gilt, der alte bleibt lesbar', async () => {
  const by = AUSZUG.vorschriften.find(v => v.id === 'by-baybo'), neu = AUSZUG.januar.teile.find(t => t.schluessel === '34'), gestern = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  const r = muss(await ablegen('by-baybo', gestern, 'Test', by.teile.map(t => t.schluessel === '34' ? { ...t, titel: neu.titel, inhalt: neu.inhalt } : t)));assert.deepEqual(r.geaendert.map(x => x.s), ['34']);
  const w = (await frag(A, { frage: 'Art. 34 Abs. 5 BayBO' }, '2027-01-10')).wortlaut[0];assert.match(w.wortlaut, /mindestens 1,50 m breit/);assert.match(w.vorher, /^\(5\) Für Wände und Brüstungen/);
});
console.log(zahl + ' Szenarien');
