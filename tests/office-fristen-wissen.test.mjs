// Abgleich Fristen ↔ Projektwissen (01.12.2026): Auswahl ohne KI, was vom Modell übernommen wird, wann ein Hinweis von
// selbst erledigt ist, die Mitteilung, die Ansicht im Wissen und die Datenbank. Erfundene Projekte und Seiten.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import * as fw from '../supabase/functions/_office/fristen-wissen.mjs';
import * as push from '../supabase/functions/office-push/core.mjs';

const require = createRequire(import.meta.url);
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

const PLAN = {tasks: [
  {id: 'm00a', type: 'milestone', name: 'M00A · Übrige Fachplaner beauftragt (HLS, ELT, BPH; BRS sofern erforderlich)', start: '2026-12-04', end: '2026-12-04'},
  {id: 'bem', type: 'milestone', name: 'Bemusterungsunterlagen an Bauherren übergeben', start: '07.12.2026'},
  {id: 'spaet', type: 'milestone', name: 'M04 · Entscheidungspunkte an Auftraggeber bereitstellen', start: '2027-01-30'},
  {id: 'alt', type: 'milestone', name: 'M01 · Planungsgrundlagen übermittelt', start: '2026-11-20'},
  {id: 'ohnejahr', type: 'milestone', name: 'Rohbau', start: '04.12.'},
  {id: 'v1', name: 'Vorgang, kein Meilenstein', start: '2026-12-02'}
]};
const SEITEN = [
  {id: 's1', title: 'Fachplanerbeauftragung Entwurfsplanung', body:
    '# Stand\n\nAngebote liegen vor von einem TGA-Büro, einem Elektroplaner und der Bauphysik; vorgestellt wird beim '
    + 'Bauherren-Jour-fixe am Mo 07.12.2026, 14:00 Uhr. Auswahl und Beauftragung obliegen der Gemeinde.\n\n'
    + '## Ablauf\nDie Tragwerksplanung ist beauftragt.'},
  {id: 's2', title: 'Lichtkonzept', body: 'Die Leuchten werden bei der Bemusterung am 07.12. gezeigt.\n\nKeine Fachplaner nötig.'},
  {id: 's3', title: 'Kosten', body: 'Die Kostenschätzung liegt bei 1,2 Mio.'}
];

test('Fristen: nur Meilensteine mit Datum in den nächsten drei Wochen, ISO und deutsch, ohne Jahr nie', () => {
  assert.equal(fw.tagAus('2026-12-04'), '2026-12-04');
  assert.equal(fw.tagAus('04.12.2026'), '2026-12-04');
  assert.equal(fw.tagAus('04.12.'), null);
  assert.equal(fw.tagAus('31.02.2026'), null);
  const f = fw.fristenAus(PLAN, '2026-12-01');
  assert.deepEqual(f.map(x => x.id), ['m00a', 'bem']);
  assert.equal(fw.meilensteine(PLAN).size, 4, 'alle Meilensteine mit Datum (für «erledigt»)');
  assert.equal(fw.heuteBerlin(new Date('2026-12-01T23:30:00Z')), '2026-12-02', 'der Tag in Augsburg');
});

test('Stichworte: Stämme auch in Komposita, Kürzel der Disziplinen, keine Codes und Füllwörter', () => {
  const w = fw.stichworte('M00A · Übrige Fachplaner beauftragt (HLS, ELT, BPH; BRS sofern erforderlich)');
  const werte = w.map(x => x.art + ':' + x.wert);
  for (const e of ['stamm:fachpla', 'stamm:beauftr', 'kurz:hls', 'kurz:elt', 'kurz:bph', 'kurz:brs']) assert.ok(werte.includes(e), e);
  assert.ok(!werte.some(x => /m00a|ubrige|sofern|erforde/.test(x)), werte.join(' '));
  assert.equal(fw.treffer('Die Fachplanerbeauftragung erfolgt später', w), 2);
  assert.equal(fw.treffer('Das Dach wird gedämmt', w), 0);
});

test('Daten im Absatz: mit Jahr, kurzem Jahr und ohne Jahr (Jahr der Frist)', () => {
  assert.deepEqual(fw.datenIn('am Mo 07.12.2026, 14:00 Uhr und 8.1.27', '2026-12-04'), ['2026-12-07', '2027-01-08']);
  assert.deepEqual(fw.datenIn('Bemusterung am 07.12.', '2026-12-04'), ['2026-12-07']);
  assert.deepEqual(fw.datenIn('Termin 15.01.', '2026-12-20'), ['2027-01-15'], 'ein halbes Jahr vorher: das Jahr danach');
  assert.deepEqual(fw.datenIn('1,2 Mio. und 3.5 m', '2026-12-04'), []);
});

test('Auswahl: je Frist die passenden Absätze, Datum nach der Frist vorn; Überschriften trennen Absätze', () => {
  const g = fw.auswahl(fw.fristenAus(PLAN, '2026-12-01'), SEITEN);
  assert.equal(g.fristen[0].id, 'm00a');
  const a = g.absaetze.get(g.fristen[0].absaetze[0]);
  assert.equal(a.seiteId, 's1');
  assert.match(a.text, /Jour-fixe am Mo 07\.12\.2026/);
  assert.deepEqual(a.daten, ['2026-12-07']);
  assert.ok(![...g.absaetze.values()].some(x => /^# |^## /.test(x.text)), 'keine Überschrift als Absatz');
  assert.ok(![...g.absaetze.values()].some(x => x.seiteId === 's3'), 'eine Seite ohne Bezug wird nicht gezeigt');
  const text = fw.eingabe({heute: '2026-12-01', projekt: '9901 Testhaus', gewaehlt: g});
  assert.match(text, /F1 · 04\.12\.2026 · M00A/);
  assert.match(text, /Daten im Absatz: 07\.12\.2026/);
  const lang = fw.absaetze('Satz eins. '.repeat(200));
  assert.ok(lang.length > 1 && lang.every(x => x.length <= fw.GRENZEN.absatzZeichen), 'lange Absätze an Satzenden geteilt');
});

test('Befunde: nur bekannte Frist und zugehöriger Absatz, Zitat wörtlich, sonst der passende Satz; höchstens drei', () => {
  const g = fw.auswahl(fw.fristenAus(PLAN, '2026-12-01'), SEITEN);
  const aid = g.fristen[0].absaetze[0];
  const out = fw.befundePruefen(JSON.stringify({befunde: [
    {frist: 'F1', absatz: aid, zitat: 'vorgestellt wird beim Bauherren-Jour-fixe am Mo 07.12.2026, 14:00 Uhr', befund: 'Frist 04.12.: Die Beauftragung wird erst am 07.12. vorgestellt.'},
    {frist: 'F1', absatz: aid, zitat: 'doppelt', befund: 'Derselbe Absatz zur selben Frist noch einmal.'},
    {frist: 'F9', absatz: aid, zitat: 'x', befund: 'Eine Frist, die es nicht gibt.'},
    {frist: 'F1', absatz: 'A99', zitat: 'x', befund: 'Ein Absatz, den es nicht gibt.'},
    {frist: 'F1', absatz: aid, zitat: 'x', befund: 'kurz'}
  ]}), g);
  assert.equal(out.length, 1);
  assert.equal(out[0].vorgangId, 'm00a');
  assert.equal(out[0].fristDatum, '2026-12-04');
  assert.equal(out[0].seiteTitel, 'Fachplanerbeauftragung Entwurfsplanung');
  assert.equal(out[0].zitat, 'vorgestellt wird beim Bauherren-Jour-fixe am Mo 07.12.2026, 14:00 Uhr');
  const erfunden = fw.befundePruefen({befunde: [{frist: 'F1', absatz: aid, zitat: 'Die Gemeinde hat abgesagt.', befund: 'Ein Zitat, das so nicht im Absatz steht.'}]}, g);
  assert.ok(g.absaetze.get(aid).text.includes(erfunden[0].zitat), 'ein erfundenes Zitat wird durch einen Satz des Absatzes ersetzt');
  assert.match(erfunden[0].zitat, /07\.12\.2026/);
  assert.deepEqual(fw.befundePruefen('kein json', g), []);
  assert.deepEqual(fw.befundePruefen({befunde: []}, g), []);
});

test('Schlüssel: gleich für denselben Absatz zur selben Frist; neues Datum, neuer Hinweis', async () => {
  const b = {projektId: 'p', instanzId: 'i', vorgangId: 'm00a', fristDatum: '2026-12-04', seiteId: 's1', absatz: 'Text  am 07.12.'};
  const k = await fw.schluessel(b);
  assert.match(k, /^[0-9a-f]{40}$/);
  assert.equal(await fw.schluessel({...b, absatz: 'Text am 07.12.'}), k, 'Leerraum zählt nicht');
  assert.notEqual(await fw.schluessel({...b, fristDatum: '2026-12-11'}), k);
});

test('Erledigt nur bei nachweisbarer Änderung: Frist entfernt, verschoben, vorbei oder Absatz weg', () => {
  const plaene = new Map([['i', fw.meilensteine(PLAN)]]);
  const seiten = new Map(SEITEN.map(s => [s.id, s.body]));
  const absatz = fw.auswahl(fw.fristenAus(PLAN, '2026-12-01'), SEITEN).absaetze.get('A1').text;
  const h = {instance_id: 'i', vorgang_id: 'm00a', frist_datum: '2026-12-04', seite_id: 's1', absatz};
  const heute = '2026-12-01';
  assert.equal(fw.erledigtGrund(h, {plaene, seiten, heute}), null);
  assert.equal(fw.erledigtGrund({...h, vorgang_id: 'weg'}, {plaene, seiten, heute}), 'frist_entfernt');
  assert.equal(fw.erledigtGrund({...h, instance_id: 'anderer'}, {plaene, seiten, heute}), 'frist_entfernt');
  assert.equal(fw.erledigtGrund({...h, frist_datum: '2026-12-03'}, {plaene, seiten, heute}), 'frist_verschoben');
  assert.equal(fw.erledigtGrund(h, {plaene, seiten, heute: '2026-12-05'}), 'frist_vorbei');
  assert.equal(fw.erledigtGrund(h, {plaene, seiten: new Map([['s1', 'Die Gemeinde hat beauftragt.']]), heute}), 'wissen_geaendert');
  assert.equal(fw.erledigtGrund({...h, seite_id: null}, {plaene, seiten, heute}), 'wissen_geaendert');
});

test('Mitteilung führt zu «Fristen prüfen» im Wissen des Projekts; die Adresse liest nur eine Projekt-ID', () => {
  const p = 'b2e0adb4-0000-4000-8000-000000000001';
  assert.equal(push.webZiel({ziel: 'wissen', quelle_id: p}), './#section=work&projekt=' + p + '&wissen=pruefen');
  assert.equal(push.webZiel({ziel: 'wissen', quelle_id: 'keine-uuid'}), './#section=assistant');
  const w = require('../app/office-wissen.js');
  assert.equal(w.zielAusAdresse('#section=work&projekt=' + p + '&wissen=pruefen'), p);
  assert.equal(w.zielAusAdresse('#section=work&projekt=x&wissen=pruefen'), null);
  assert.equal(w.zielAusAdresse('#section=work&project=' + p), null);
  // Der Weg von der Mitteilung in die offene Seite (office-mitteilungen.js) lässt diese Adresse zu.
  assert.match('#section=work&projekt=' + p + '&wissen=pruefen', /^#section=[a-z]+(&[a-z]+=[A-Za-z0-9-]+)*$/);
});

test('Ansicht «Fristen prüfen»: Frist, Befund, Zitat mit Seite, Terminplan öffnen, Passt so; alles escaped', () => {
  const w = require('../app/office-wissen.js');
  const html = w.pruefenHtml([{id: 'h1', instance_id: 'i<1>', frist_name: 'M00A <b>', frist_datum: '2026-12-04',
    seite_titel: 'Seite "A"', zitat: 'am 07.12. & später', befund: 'Erst <i>danach</i>.'}]);
  assert.match(html, /Frist 04\.12\.2026 · M00A &lt;b&gt;/);
  assert.match(html, /Erst &lt;i&gt;danach&lt;\/i&gt;\./);
  assert.match(html, /am 07\.12\. &amp; später/);
  assert.match(html, /data-wissen-seite="Seite &quot;A&quot;"/);
  assert.match(html, /href="\.\.\/terminplan\.html\?id=i%3C1%3E" data-work-open-tool="terminplan"/);
  assert.match(html, /data-wissen-passt="h1">Passt so</);
  assert.ok(!/<b>|<i>/.test(html));
  assert.match(w.pruefenHtml([]), /Nichts zu prüfen/);
  const karte = w.panoramaHtml({imTeam: true, seiten: 3, offen: 0, beitraege: 0, neu: [], fristen: 2});
  assert.match(karte, /data-work-wissen="pruefen"><span>2 Fristen passen nicht zum Projektwissen/);
  assert.ok(!/Fristen passen/.test(w.panoramaHtml({imTeam: true, seiten: 3, offen: 0, beitraege: 0, neu: [], fristen: 0})));
});

test('Funktion, Zeitplan und Tabelle: eigenes Geheimnis, nur lesen bis auf Hinweise, Team liest, Mitteilung an alle', () => {
  const f = read('supabase/functions/office-abgleich/index.ts');
  const conf = read('supabase/config.toml');
  const sql = read('supabase/migrations/20261201100000_office_abgleich_fristen_wissen.sql');
  assert.match(conf, /\[functions\.office-abgleich\]\nverify_jwt = false\nentrypoint = "\.\/functions\/office-abgleich\/index\.ts"/);
  assert.ok(f.indexOf('geheimnisPasst(') < f.indexOf('office_projects'), 'erst das Geheimnis, dann die Daten');
  assert.match(f, /key", "office_abgleich"/);
  assert.ok(!/\.(update|insert|upsert|delete)\(/.test(f.replace(/sb\.from\("office_abgleich_hinweise"\)\.(update|insert)\(/g, '')),
    'schreibt nur Hinweise (und den Verbrauch über ki-verbrauch.mjs)');
  assert.match(f, /probe = body\?\.probe === true/);
  assert.match(sql, /create table public\.office_abgleich_hinweise/);
  assert.match(sql, /enable row level security/);
  assert.match(sql, /for select to authenticated using \(\(select private\.office_project_team_has_access\(project_id\)\)\)/);
  assert.match(sql, /revoke all on public\.office_abgleich_hinweise from anon, authenticated;\ngrant select on public\.office_abgleich_hinweise to authenticated;/);
  assert.match(sql, /from public\.office_project_members m where m\.project_id = new\.project_id/, 'alle im Projektteam');
  assert.match(sql, /private\.office_push_zeitpunkt\(v_an, now\(\)\)/, 'zu den Zeiten der Person');
  assert.match(sql, /cron\.schedule\('office_abgleich_v1', '47 5 \* \* 1-5'/);
  assert.match(sql, /values \('office_abgleich', replace\(gen_random_uuid/);
  // Der Weg ins Office (apply-migration.yml) lässt nur Einfügungen mit «on conflict do nothing» auf oberster Ebene zu.
  const code = sql.replace(/--[^\n]*/g, '');
  for (const m of code.matchAll(/^(delete|update|insert)\b[^;]*;/gim)) assert.match(m[0], /on\s+conflict[^;]*do\s+nothing/i, m[0].slice(0, 60));
  assert.ok(!/\b(drop\s+(table|schema|policy|column|database|view|materialized|trigger|index|function|type|extension)|truncate\b)/i.test(code));
});

test('Chat: «Passt so» als Karte des Assistenten, geschrieben mit der Sitzung der Person über dieselbe Funktion', () => {
  const app = read('app/app.js');
  assert.match(app, /if\(p\.kind==='frist_passt'\)return \['Frist passt so',p\.project,p\.frist\]\.filter\(Boolean\)\.join\(' · '\);/);
  assert.match(app, /function proposalEditor\(p,onDone\)\{\n  if\(p\.kind==='frist_passt'\)\{onDone\?\.\(p\);return\}/, 'nichts anzupassen');
  assert.match(app, /Der Hinweis verschwindet für das ganze Projektteam; den Frist selbst verschiebt man im Terminplan\./);
  assert.match(app, /const reviewHint=p\.kind==='frist_passt'\?'Erst mit deiner Bestätigung gilt der Frist als geprüft\.'/);
  assert.match(app, /if\(p\.kind==='frist_passt'\)return applyFristPasstProposal\(p\)/);
  const f = app.slice(app.indexOf('async function applyFristPasstProposal'), app.indexOf('function setAssistantRules'));
  assert.match(f, /await sb\.rpc\('office_abgleich_hinweis_passt',\{p_id:p\.hinweis_id\}\)/);
  assert.match(f, /data==='erledigt'\?'Der Hinweis war schon erledigt/);
  assert.doesNotMatch(f, /from\('office_abgleich_hinweise'\)/, 'nie direkt in die Tabelle');
  assert.match(read('app/turn-integrity.js'), /if\(p\.kind==='frist_passt'\)return 'Vorschlag: Frist «'/);
  for (const f of ['supabase/functions/_shared/office-tools.mjs', 'supabase/functions/isabella-chat/index.ts', 'supabase/functions/_shared/isabella-presence.mjs'])
    assert.match(read(f), /fristenHinweiseFuerKontext/, f);
});
