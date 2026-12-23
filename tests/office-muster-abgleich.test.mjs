// Musterabgleich (05.12.2026): neue Fassungen aus der Aufgabenbibliothek LPH 3 für die Karten laufender Projekte.
// Geprüft wird der Vergleich ohne KI (nur derselbe Punkt in neuer Fassung, nie ein anders belegter Code), die Funktion,
// die Datenbank und der Vorschlag im Chat. Erfundene Karten und Projekte; die Prüfpunkttexte stammen aus der Bibliothek.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import * as ma from '../supabase/functions/_office/muster-abgleich.mjs';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const BIB = JSON.parse(read('app/data/muster-planner-lph3-v0.3.json'));

const MINI = {phase: 'LPH3', version: '0.3.9-draft', updated: '2026-12-05', buckets: [
  {id: 'A1', tasks: [{id: 'L3.TST.1', title: 'Prüfkarte', checkCodes: ['L3.TST.1-01', 'L3.TST.1-02', 'L3.TST.1-03'],
    checks: [
      'Planungsgrundlagen geprüft: Vermessung/Lageplan, Baugrund, Bestandsunterlagen, Bebauungsplan/Satzungen, Raumprogramm; Fehlendes beim Auftraggeber mit Termin angefordert',
      'Tragprinzip mit der Tragwerksplanung abgestimmt; Anforderungen an notwendige Treppen geklärt',
      'Unverändert gebliebener Punkt der Bibliothek mit genügend Wörtern']}]}
]};
const karte = (checklist, extra = {}) => ({id: '0b6f8a2e-1c3d-4e5f-8a9b-0c1d2e3f4a5b', project_id: 'p1', title: 'Prüfkarte', checklist,
  metadata: {source: 'lph3-aufgabenbibliothek', office_planner: {task_code: 'L3.TST.1', template_version: '0.3.3-draft'}}, ...extra});

test('Derselbe Punkt in neuer Fassung ja, ein an einen anderen Punkt weitergegebener Code nie', () => {
  // Fassungen aus der Geschichte der Bibliothek (v0.3.3 → heute).
  const gleich = [
    ['Planungsgrundlagen vollständig: Vermessung/Lageplan, Baugrund, Bestandsunterlagen, Bebauungsplan/Satzungen, Raumprogramm',
     'Planungsgrundlagen geprüft: Vermessung/Lageplan, Baugrund, Bestandsunterlagen, Bebauungsplan/Satzungen, Raumprogramm; Fehlendes beim Auftraggeber mit Termin angefordert'],
    ['Entscheidungshilfe an den Auftraggeber übergeben; Entscheidung bis zum Kick-off angefordert',
     'Entscheidungshilfe an den Auftraggeber übergeben; Beauftragung vor dem Kick-off Fachplaner (M02) angefordert'],
    ['Bemusterungstermin(e) durchgeführt; je Thema und Entscheidungsfeld Ergebnis festgehalten: gewählte Option (mit Referenzcode) oder offen (mit Frist)',
     'Bemusterungstermin(e) durchgeführt; je Paket und Entscheidungsfeld Ergebnis festgehalten: gewählte Option (mit Referenzcode) oder offen (mit Frist)'],
    ['Leistungsabgrenzung zwischen den Disziplinen auf Lücken und Doppelungen geprüft',
     'Angebote nebeneinander auf Lücken und Doppelungen an den Schnittstellen geprüft (z. B. GEG-Nachweis, Schlitz- und Durchbruchsplanung, Fundamenterder)']
  ];
  const anders = [
    ['Ausführungsdetails ausdrücklich der LPH 5 vorbehalten', 'Tragprinzip mit der Tragwerksplanung abgestimmt; Anforderungen an notwendige Treppen geklärt'],
    ['Je Bauteil die Anforderungen benannt (Feuerwiderstand, Wärme-, Schall-, Feuchteschutz) und deren Quelle vermerkt',
     'Materialien und Oberflächenqualitäten je Bauteil als gestalterische Vorgabe benannt; noch nicht entschiedene als „offen – Bemusterung“ mit Varianten'],
    ['Bemusterungstermine mit dem Auftraggeber abgestimmt',
     'Gemeinsame Regeln für alle Pakete festgelegt: Referenzcodes und Musterliste, Vergleichskriterien, Preis mit Quelle und Datum, Form der Entscheidungsvorlage'],
    ['Material- und Ausstattungscodes aus der Qualitäts- und Ausstattungsliste eingetragen',
     'Varianten verglichen (Gestaltung, Funktion, Unterhalt, Kosten) und Empfehlung formuliert; Preis mit Quelle und Datum, ungeprüfte Herstellerangaben gekennzeichnet']
  ];
  for (const [a, n] of gleich) assert.equal(ma.gleicherPunkt(a, n), true, a);
  for (const [a, n] of anders) assert.equal(ma.gleicherPunkt(a, n), false, a);
  // Kurze Texte brauchen drei Viertel gemeinsame Wörter; leere nie.
  assert.equal(ma.gleicherPunkt('Pläne geprüft', 'Pläne freigegeben'), false);
  assert.equal(ma.gleicherPunkt('', 'Pläne geprüft'), false);
  assert.equal(ma.GLEICHER_PUNKT, 0.5);
});

test('Bibliothek: gültig nur als LPH 3 mit Aufgaben; jeder Code einmal und passend zur Aufgabe', () => {
  assert.equal(ma.bibliothekGueltig(BIB), true);
  assert.equal(ma.bibliothekGueltig(MINI), true);
  for (const kaputt of [null, {}, {phase: 'LPH4', buckets: MINI.buckets}, {phase: 'LPH3', buckets: []}, {phase: 'LPH3', buckets: [{tasks: []}]}])
    assert.equal(ma.bibliothekGueltig(kaputt), false);
  // Seit 21.12.2026 auch LPH 5 und LPH 6 und 7, seit 22.12.2026 LPH 1 und 2; mit Phase nur genau diese.
  for (const [datei, phase] of [['app/data/muster-planner-lph2-v0.1.json', 'LPH2'], ['app/data/muster-planner-lph5-v0.1.json', 'LPH5'], ['app/data/muster-planner-lph67-v0.1.json', 'LPH6']]) {
    const b = JSON.parse(read(datei));
    assert.equal(ma.bibliothekGueltig(b), true, datei);
    assert.equal(ma.bibliothekGueltig(b, phase), true);
    assert.equal(ma.bibliothekGueltig(b, 'LPH3'), false, 'eine falsche Datei unter der Adresse wird nicht genommen');
    assert.equal(ma.bibliothekPunkte(b).quelle, ma.QUELLEN[phase]);
    const g = new Set();
    for (const k of b.buckets) for (const x of k.tasks) {
      assert.equal((x.checkCodes || []).length, (x.checks || []).length, x.id);
      for (const c of x.checkCodes || []) { assert.ok(!g.has(c), 'doppelter Code ' + c); g.add(c); }
    }
  }
  assert.deepEqual(ma.QUELLEN, {LPH2: 'lph2-aufgabenbibliothek', LPH3: 'lph3-aufgabenbibliothek', LPH5: 'lph5-aufgabenbibliothek', LPH6: 'lph67-aufgabenbibliothek'});
  // Der Abgleich ordnet über den Code zu: doppelte Codes oder Codes ohne Text dürfen in der Bibliothek nicht vorkommen.
  const gesehen = new Set();
  for (const b of BIB.buckets) for (const t of b.tasks) {
    assert.equal((t.checkCodes || []).length, (t.checks || []).length, t.id);
    for (const c of t.checkCodes || []) {
      assert.ok(!gesehen.has(c), 'Code doppelt: ' + c);
      assert.ok(c.startsWith(t.id + '-'), c);
      gesehen.add(c);
    }
  }
  const p = ma.bibliothekPunkte(MINI);
  assert.equal(p.stand, '0.3.9-draft · 2026-12-05');
  assert.equal(p.fassung, '0.3.9-draft');
  assert.equal(p.karten.get('L3.TST.1').punkte.size, 3);
});

test('Fassungen vergleichen: nur lesbare Fassungen, nie «neuer» im Zweifel', () => {
  assert.equal(ma.neuereFassung('0.3.7-draft', '0.3.6-draft'), true);
  assert.equal(ma.neuereFassung('0.3.6-draft', '0.3.6-draft'), false);
  assert.equal(ma.neuereFassung('0.3.10', '0.3.9'), true);
  assert.equal(ma.neuereFassung('1.0.0', '0.9.9'), true);
  assert.equal(ma.neuereFassung('0.3.3-draft', '0.3.6-draft'), false);
  assert.equal(ma.neuereFassung('', '0.3.6'), false);
  assert.equal(ma.neuereFassung('v1', '0.3.6'), false);
});

test('Eine Karte: neue Fassung vorgeschlagen, anders belegter Code nur gezählt, eigene Punkte und Leerzeichen unberührt', async () => {
  const bib = ma.bibliothekPunkte(MINI);
  const k = karte([
    {id: 'L3.TST.1-01', done: true, text: 'Planungsgrundlagen vollständig: Vermessung/Lageplan, Baugrund, Bestandsunterlagen, Bebauungsplan/Satzungen, Raumprogramm'},
    {id: 'L3.TST.1-02', done: true, text: 'Ausführungsdetails ausdrücklich der LPH 5 vorbehalten'},
    {id: 'L3.TST.1-03', done: false, text: '  Unverändert gebliebener   Punkt der Bibliothek\nmit genügend Wörtern '},
    {id: 'x7k2m9', done: false, text: 'Eigener Punkt des Teams'},
    {id: 'L3.TST.1-09', done: false, text: 'Entfallener Punkt'}
  ]);
  const u = ma.unterschiedeFuerKarte(k, bib);
  assert.deepEqual(u.map(x => [x.punkt_id, x.gleich, x.abgehakt]), [['L3.TST.1-01', true, true], ['L3.TST.1-02', false, true]]);
  assert.equal(u[0].alt, k.checklist[0].text, 'der alte Text genau wie in der Karte');
  const {vorschlaege, andere} = await ma.befunde([k], bib);
  assert.equal(vorschlaege.length, 1);
  assert.deepEqual(andere, [{task_id: k.id, punkt_id: 'L3.TST.1-02'}]);
  assert.match(vorschlaege[0].schluessel, /^[0-9a-f]{40}$/);
  assert.equal('gleich' in vorschlaege[0], false);
  // Nicht aus der Bibliothek, unbekannte Aufgabe, aus einer neueren Fassung als der ausgelieferten: nichts.
  assert.deepEqual(ma.unterschiedeFuerKarte({...k, metadata: {source: 'assistant', office_planner: {task_code: 'L3.TST.1'}}}, bib), []);
  assert.deepEqual(ma.unterschiedeFuerKarte({...k, metadata: {source: 'lph3-aufgabenbibliothek', office_planner: {task_code: 'L3.XXX.9'}}}, bib), []);
  assert.deepEqual(ma.unterschiedeFuerKarte({...k, metadata: {source: 'lph3-aufgabenbibliothek', office_planner: {task_code: 'L3.TST.1', template_version: '0.4.0-draft'}}}, bib), []);
  // Zu lange Texte bleiben, wie sie sind.
  assert.deepEqual(ma.unterschiedeFuerKarte(karte([{id: 'L3.TST.1-01', text: 'Planungsgrundlagen '.repeat(120)}]), bib), []);
});

test('Schlüssel: derselbe neue Text für denselben Punkt derselben Karte, Leerzeichen egal', async () => {
  const a = await ma.schluessel({task_id: 't1', punkt_id: 'L3.TST.1-01', neu: 'Neue Fassung des Punkts'});
  assert.equal(a, await ma.schluessel({task_id: 't1', punkt_id: 'L3.TST.1-01', neu: '  Neue  Fassung\ndes Punkts '}));
  assert.notEqual(a, await ma.schluessel({task_id: 't2', punkt_id: 'L3.TST.1-01', neu: 'Neue Fassung des Punkts'}));
  assert.notEqual(a, await ma.schluessel({task_id: 't1', punkt_id: 'L3.TST.1-02', neu: 'Neue Fassung des Punkts'}));
  assert.notEqual(a, await ma.schluessel({task_id: 't1', punkt_id: 'L3.TST.1-01', neu: 'Noch eine Fassung des Punkts'}));
});

test('Funktion: eigenes Geheimnis vor allen Daten, Bibliothek wie ausgeliefert oder gar nicht, schreibt nur über die Datenbank', () => {
  const f = read('supabase/functions/office-muster-abgleich/index.ts');
  const conf = read('supabase/config.toml');
  assert.match(conf, /\[functions\.office-muster-abgleich\]\nverify_jwt = false\nentrypoint = "\.\/functions\/office-muster-abgleich\/index\.ts"/);
  assert.match(f, /key", "office_muster_abgleich"/);
  assert.ok(f.indexOf('geheimnisPasst(') < f.indexOf('office_projects'), 'erst das Geheimnis, dann die Daten');
  // Seit 21.12.2026 die drei Bibliotheken des Planners (dieselben Dateien wie in app/work.js).
  const work = read('app/work.js');
  for (const [phase, datei] of [['LPH2', 'muster-planner-lph2-v0.1.json'], ['LPH3', 'muster-planner-lph3-v0.3.json'], ['LPH5', 'muster-planner-lph5-v0.1.json'], ['LPH6', 'muster-planner-lph67-v0.1.json']]) {
    assert.match(f, new RegExp(phase + ': "https://tbarchitekten\\.github\\.io/app/data/' + datei.replace(/\./g, '\\.') + '"'), phase);
    assert.ok(work.includes("daten:'./data/" + datei), datei + ' ist die Datei des Planners');
  }
  assert.match(f, /if \(!bibs\.some\(Boolean\)\) return antwort\(503, \{error: "library_unavailable"\}\);/, 'ohne Bibliothek kein Lauf, keine ältere Fassung');
  assert.match(f, /return bibliothekGueltig\(bib, phase\) \? bib : null;/, 'jede Datei muss ihre Phase haben');
  assert.doesNotMatch(f, /import bibliothek/, 'keine mitgelieferte (womöglich ältere) Fassung');
  assert.ok(!/\.(update|insert|upsert|delete)\(/.test(f), 'schreibt nie direkt');
  assert.match(f, /sb\.rpc\("office_muster_abgleich_schreiben"/);
  const schreiben = f.indexOf('sb.rpc("office_muster_abgleich_schreiben"');
  assert.ok(f.indexOf('if (probe)') > 0 && f.indexOf('if (probe)') < schreiben, 'die Probe schreibt nichts');
  assert.match(f, /p_befunde: alleVorschlaege\.map/, 'nur neue Fassungen desselben Punkts');
  assert.equal((f.match(/sb\.rpc\(/g) || []).length, 1, 'ein Aufruf für alle Bibliotheken: je Projekt eine Nachricht');
  assert.doesNotMatch(f.slice(f.indexOf('if (probe)'), schreiben), /\balt\b|neu:/, 'die Probe meldet keine Texte');
});

test('Datenbank: Team liest, niemand schreibt direkt, nur die Projektleitung entscheidet, Häkchen bleiben', () => {
  const sql = read('supabase/migrations/20261205090000_office_muster_abgleich.sql');
  assert.match(sql, /create table public\.office_muster_abgleich/);
  assert.match(sql, /alter table public\.office_muster_abgleich enable row level security;/);
  assert.match(sql, /for select to authenticated using \(\(select private\.office_project_team_has_access\(project_id\)\)\)/);
  assert.match(sql, /revoke all on public\.office_muster_abgleich from anon, authenticated;\ngrant select on public\.office_muster_abgleich to authenticated;/);
  for (const fn of ['private.office_muster_darf', 'private.office_muster_nachricht_abschliessen', 'public.office_muster_uebernehmen',
    'public.office_muster_ablehnen', 'public.office_muster_abgleich_schreiben']) {
    const body = sql.slice(sql.indexOf('create or replace function ' + fn));
    assert.match(body.slice(0, 400), /security definer\nset search_path = ''/, fn);
  }
  assert.match(sql, /p\.projektleiter_id = \(select auth\.uid\(\)\)/);
  assert.match(sql, /grant execute on function public\.office_muster_uebernehmen\(uuid\[\]\) to authenticated;/);
  assert.match(sql, /grant execute on function public\.office_muster_ablehnen\(uuid\[\]\) to authenticated;/);
  assert.match(sql, /revoke all on function public\.office_muster_abgleich_schreiben\(jsonb, uuid\[\], text\) from public, anon, authenticated;\ngrant execute on function public\.office_muster_abgleich_schreiben\(jsonb, uuid\[\], text\) to service_role;/);
  // Ersetzt nur, wo noch genau der alte Text steht, und nur den Text: das Häkchen (done) bleibt.
  assert.match(sql, /when x\.e->>'id' = r\.punkt_id and x\.e->>'text' = r\.alt\n\s+then jsonb_set\(x\.e, '\{text\}', to_jsonb\(r\.neu\)\)/);
  assert.doesNotMatch(sql, /'\{done\}'/);
  assert.match(sql, /erledigt_grund = 'karte_geaendert'/);
  // Nachricht kanonisch im Chat der Projektleitung, mit Mitteilung zu ihren Zeiten; höchstens 30 Punkte je Nachricht.
  assert.match(sql, /1, 'project', r\.project_id::text, 'project:' \|\| r\.project_id::text, 'system'\)/);
  assert.match(sql, /'kind', 'muster_abgleich', 'action', 'update'/);
  assert.match(sql, /order by a\.task_titel, a\.punkt_id limit 30\) x;/);
  assert.match(sql, /private\.office_push_zeitpunkt\(r\.leitung, v_jetzt\)/);
  assert.match(sql, /'muster:' \|\| v_mid::text/);
  assert.match(sql, /p\.projektleiter_id is distinct from m\.user_id/, 'ein Wechsel der Projektleitung legt den Vorschlag der neuen vor');
  assert.match(sql, /values \('office_muster_abgleich', replace\(gen_random_uuid/);
  assert.match(sql, /cron\.schedule\('office_muster_abgleich_v1', '23 2 \* \* \*'/);
  assert.match(sql, /if not exists \(select 1 from cron\.job where jobname = 'office_muster_abgleich_v1'\)/);
  // Der Weg ins Office lässt auf oberster Ebene nur Einfügungen mit «on conflict do nothing» zu, und nichts wird gelöscht.
  const code = sql.replace(/--[^\n]*/g, '').replace(/\$\$[\s\S]*?\$\$/g, '').replace(/\$zeitplan\$[\s\S]*?\$zeitplan\$/g, '');
  for (const m of code.matchAll(/^(delete|update|insert)\b[^;]*;/gim)) assert.match(m[0], /on\s+conflict[^;]*do\s+nothing/i, m[0].slice(0, 60));
  assert.ok(!/\b(drop\s+(table|schema|policy|column|database|view|materialized|trigger|index|function|type|extension)|truncate\b)/i.test(code));
});

test('Chat: Vorschlag mit vorher und nachher, Auswahl, Übernehmen und Ablehnen nur über die Datenbank', () => {
  const app = read('app/app.js');
  assert.match(app, /if\(p\.kind==='muster_abgleich'\)\{const n=musterAuswahl\(p\)\.length;return \['Neue Fassungen übernehmen',p\.project/);
  assert.match(app, /p\.kind==='muster_abgleich'\?'Erst mit deiner Bestätigung bekommen die Karten die neuen Texte; die Häkchen bleiben\./);
  assert.match(app, /if\(p\.kind==='muster_abgleich'\)return applyMusterAbgleichProposal\(p\);/);
  assert.equal((app.match(/\(OFFICE&&p\.kind==='assistant_preferences'\)\|\|p\.kind==='muster_abgleich'\|\|/g) || []).length, 2, 'bestätigt erst nach der Antwort der Datenbank');
  const f = app.slice(app.indexOf('async function applyMusterAbgleichProposal'), app.indexOf('function setAssistantRules'));
  assert.match(f, /await sb\.rpc\('office_muster_uebernehmen',\{p_ids:nehmen\}\)/);
  assert.match(f, /sb\.rpc\('office_muster_ablehnen',\{p_ids:lassen\}\)/);
  assert.match(f, /sb\.rpc\('office_muster_ablehnen',\{p_ids:ids\}\)/);
  assert.doesNotMatch(f, /from\('(office_muster_abgleich|isabella_tasks)'\)/, 'nie direkt in Tabelle oder Karte');
  assert.match(f, /dispatchEvent\(new CustomEvent\('office:karten-geaendert'/);
  assert.match(app, /if\(p\.kind==='muster_abgleich'\)musterAblehnen\(p\);if\(p\.kind==='muster_vorschlag'\)musterVorschlagAblehnen\(p\);proposalFeedback\('rejected',p\);/, '«Abbrechen» lehnt ab');
  assert.match(app, /if\(state==='superseded'\)return 'Dieser Vorschlag ist überholt; es wurde nichts geändert\.';/);
  assert.match(read('app/work.js'), /window\.addEventListener\('office:karten-geaendert',e=>\{\n  if\(view==='planner'&&project\?\.id&&!isMusterPlanner\(\)&&String\(e\?\.detail\?\.project_id\|\|''\)===String\(project\.id\)\)void render\(\);/);
  const css = read('app/office-assistant.css');
  const muster = css.slice(css.indexOf('/* Musterabgleich'));
  assert.doesNotMatch(muster, /#[0-9a-f]{3,8}\b|rgba?\(/i, 'nur Farben aus den Tokens');
});

test('LPH 5 und LPH 6 und 7: jede Karte nur gegen ihre eigene Bibliothek; Datenbank nimmt die drei Herkünfte an', () => {
  const mini5 = {...MINI, phase: 'LPH5', buckets: [{id: 'B1', tasks: [{id: 'L5.TST.1', title: 'Prüfkarte 5', checkCodes: ['L5.TST.1-01'],
    checks: ['Ausführungsplanung mit der Fachplanung abgestimmt und Schnittstellen der Gewerke geklärt, Details freigegeben']}]}]};
  const bib5 = ma.bibliothekPunkte(mini5);
  const k5 = {id: '1b6f8a2e-1c3d-4e5f-8a9b-0c1d2e3f4a5b', project_id: 'p1', title: 'Prüfkarte 5',
    checklist: [{id: 'L5.TST.1-01', text: 'Ausführungsplanung mit der Fachplanung abgestimmt und Schnittstellen der Gewerke geklärt', done: true}],
    metadata: {source: 'lph5-aufgabenbibliothek', office_planner: {task_code: 'L5.TST.1', template_version: '0.1-draft'}}};
  const u = ma.unterschiedeFuerKarte(k5, bib5);
  assert.equal(u.length, 1);assert.equal(u[0].gleich, true);assert.equal(u[0].abgehakt, true);
  assert.deepEqual(ma.unterschiedeFuerKarte({...k5, metadata: {...k5.metadata, source: 'lph3-aufgabenbibliothek'}}, bib5), [], 'eine Karte der LPH 3 nie gegen die LPH 5');
  assert.deepEqual(ma.unterschiedeFuerKarte(k5, ma.bibliothekPunkte(MINI)), [], 'und umgekehrt');
  const sql = read('supabase/migrations/20261221030000_office_muster_abgleich_bibliotheken.sql');
  assert.match(sql, /and t\.metadata->>'source' in \('lph3-aufgabenbibliothek', 'lph5-aufgabenbibliothek', 'lph67-aufgabenbibliothek'\)/);
  assert.match(sql, /'Die Aufgabenbibliotheken ' \|\| v_bib \|\| ' haben neue Fassungen\. In '/);
  assert.match(sql, /'Die Aufgabenbibliothek ' \|\| coalesce\(v_bib, 'des Büros'\) \|\| ' hat neue Fassungen\. In '/);
  assert.match(sql, /grant execute on function public\.office_muster_abgleich_schreiben\(jsonb, uuid\[\], text\) to service_role;/);
  const ohneKommentare = sql.replace(/--.*$/gm, '');
  assert.doesNotMatch(ohneKommentare, /\b(drop|truncate|alter table|create table|create policy)\b/i, 'nur die Funktion, nichts Destruktives');
  assert.equal((ohneKommentare.match(/create or replace function/g) || []).length, 1);
  // Bis auf die beiden Änderungen derselbe Text wie die Fassung vom 05.12.2026.
  const alt = read('supabase/migrations/20261205090000_office_muster_abgleich.sql');
  const fnAlt = alt.slice(alt.indexOf('create or replace function public.office_muster_abgleich_schreiben'));
  const fnNeu = sql.slice(sql.indexOf('create or replace function public.office_muster_abgleich_schreiben'));
  const ohne = s => s.split('\n').filter(z => !/source' (=|in)|Aufgabenbibliothek|v_bib|v_bibs|Welche Bibliotheken|select distinct case|from public\.office_muster_abgleich a where a\.id = any\(v_ids\)\) x;|else 'Die Aufgabenbibliothek|when 'L7'/.test(z)).join('\n');
  assert.equal(ohne(fnNeu), ohne(fnAlt.slice(0, fnAlt.indexOf('to service_role;') + 'to service_role;'.length)) + '\n');
});

// 23.12.2026: Die Funktion der Datenbank kannte die Karten der LPH 1 und 2 nicht und ließ ihre Vorschläge still fallen; dazu kommen die Karten je Vergabe.
test('Jede Herkunft, die der Abgleich vergleicht, nimmt auch die Datenbank an; Karten je Vergabe finden ihre Prüfpunkte', () => {
  const dateien = readdirSync(new URL('../supabase/migrations/', import.meta.url)).filter(f => /office_muster_abgleich/.test(f)).sort(), sql = read('supabase/migrations/' + dateien.at(-1)), alt = read('supabase/migrations/20261221030000_office_muster_abgleich_bibliotheken.sql');
  const liste = /metadata->>'source' in \(([^)]*)\)/.exec(sql)[1];for (const q of Object.values(ma.QUELLEN)) assert.ok(liste.includes("'" + q + "'"), q);
  const fn = s => s.slice(s.indexOf('create or replace function public.office_muster_abgleich_schreiben')).split('\n').filter(z => !/metadata->>'source' in|Welche Bibliotheken|select distinct case|when 'L7'/.test(z)).join('\n');assert.equal(fn(sql), fn(alt), 'sonst ist nichts anders');
  assert.doesNotMatch(sql.replace(/--.*$/gm, ''), /\b(drop|truncate|alter table|create table|create policy)\b/i);
  const bib = JSON.parse(read('app/data/muster-planner-lph67-v0.1.json')), alt67 = structuredClone(bib);alt67.buckets[1].tasks[0].checks[1] = 'Mengen aus Modell oder Plan nachvollziehbar ermittelt (Auswertung)';
  const karte = {id: '2b6f8a2e-1c3d-4e5f-8a9b-0c1d2e3f4a5b', checklist: alt67.buckets[1].tasks[0].checkCodes.map((id, i) => ({id, text: alt67.buckets[1].tasks[0].checks[i], done: false})), metadata: {source: 'lph67-aufgabenbibliothek', office_planner: {task_code: 'VE05.S2', template_version: '0.1-draft'}}};
  assert.deepEqual(ma.unterschiedeFuerKarte(karte, ma.bibliothekPunkte(bib)).map(u => [u.punkt_id, u.gleich]), [['L6.MEN.1-02', true]]);assert.deepEqual(ma.unterschiedeFuerKarte({...karte, metadata: {...karte.metadata, office_planner: {task_code: 'X.1'}}}, ma.bibliothekPunkte(bib)), [], 'ein unbekannter Code bleibt unberührt');
});
