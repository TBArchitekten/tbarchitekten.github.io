// Der Assistent in den Listen (07.12.2026, Gari: «Sí, hazlo», ein Assistent statt «KI fragen»). Geprüft ohne Netz:
// die reinen Teile (Löschen nie für eine entschiedene Entscheidung, Zusammenfassung, langer Text als Material), die
// Verdrahtung in der Seite (Vorschläge für das Team, Löschen nur für die fragende Person, «Alle übernehmen» als ein
// Schritt mit Rückgängig), die neue Tabelle mit RLS (nur das eigene Gespräch) und ihre Abnahme in CI.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const A=require('../listen-assistent.js');
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('rein: eine entschiedene Entscheidung ist nie löschbar; Zusammenfassung; langer eingefügter Text ist Material',()=>{
  assert.equal(A.loeschbar('entscheidungsliste',{daten:{status:'entschieden'}}),false);
  assert.equal(A.loeschbar('entscheidungsliste',{daten:{status:'vorbereitet'}}),true);
  assert.equal(A.loeschbar('klaerungsliste',{daten:{status:'entschieden'}}),true,'nur die Entscheidungsliste kennt «entschieden»');
  assert.equal(A.loeschbar('klaerungsliste',null),false,'eine Zeile, die es nicht mehr gibt');
  const n=A.zaehle([{art:'neu'},{art:'neu'},{art:'aenderung'},{art:'loeschen'},{art:'anders'}]);
  assert.deepEqual(n,{neu:2,aenderung:1,loeschen:1});
  assert.equal(A.zusammenfassung(n),'2 neue Zeilen, 1 Änderung, 1 Zeile löschen');
  assert.equal(A.zusammenfassung({neu:0,aenderung:0,loeschen:2},{erledigt:true}),'2 Zeilen gelöscht');
  assert.deepEqual(A.material('Was ist offen?'),{nachricht:'Was ist offen?',text:''});
  const lang='TOP 1 … '.repeat(300);
  const m=A.material(lang);
  assert.equal(m.text,lang.trim());assert.match(m.nachricht,/^Werte den eingefügten Text aus/);
  assert.equal(A.AB_VERSION,4);
});

test('Seite: der Assistent statt «KI fragen», in jeder Liste; die Brücke zur Liste',()=>{
  const html=read('projektdokumente.html'),js=read('projektdokumente.js'),as=read('listen-assistent.js');
  const fenster=html.indexOf('assistant-window.js?v='),assistent=html.indexOf('listen-assistent.js?v=office4'),seite=html.indexOf('projektdokumente.js?v=office56');
  assert.ok(fenster>0&&fenster<assistent&&assistent<seite,'Fenster, Assistent, dann die Seite');
  assert.match(html,/assistant-surface\.css\?v=office40/);
  assert.doesNotMatch(js,/data-act="romy">KI fragen</,'kein «KI fragen» mehr in der Liste');
  assert.doesNotMatch(js,/function romyDialog\(/,'der alte Dialog ist weg');
  // Zu einer Auswahl antwortet der Server nur in zwei Listen; nur dort steht der Knopf.
  assert.match(js,/mitRomy&&\['klaerungsliste','entscheidungsliste'\]\.includes\(art\)/);assert.match(read('supabase/functions/office-dokumente-ai/index.ts'),/LISTEN:\["klaerungsliste","entscheidungsliste"\]\)\.includes\(art\)/);
  assert.match(js,/assistentStarten\(\);/);assert.match(js,/assistent\?\.sync\(\);\n\}/);
  // Vorschläge für das Team (blau in der Liste), mit den gespeicherten Zeilen zurück; Löschen nur auf der Karte.
  assert.match(js,/vorschlaegeSpeichern:\(art,liste,quelle\)=>vorschlaegeSpeichern\(art,liste,quelle,\{alsZeilen:true\}\)/);
  assert.match(as,/b\.vorschlaegeSpeichern\(mitArt,liste\.filter\(v=>v\.art==='neu'\|\|v\.art==='aenderung'\)/);
  assert.match(as,/liste\.filter\(v=>v\.art==='loeschen'&&loeschbar\(mitArt,b\.zeile\(v\.zeile_id\)\)\)/);
  // «Alle übernehmen»: ein Schritt; eine übernommene neue Zeile und eine Änderung sind Schritte wie von Hand.
  assert.match(js,/await einSchritt\(async\(\)=>\{\n    for\(const v of \[\.\.\.vs\.filter\(x=>x\.art==='neu'\),\.\.\.vs\.filter\(x=>x\.art==='aenderung'\)\]\)\{await uebernehmen\(v\);r\[v\.art\]\+\+\}\n    if\(weg\.length\)\{await zeilenLoeschen\(weg,\{fragen:false\}\);r\.geloescht=weg\.length\}/);
  assert.match(js,/if\(neu\)merke\(\{typ:'neu',art,id:neu\.id,nr:neu\.nr,daten:kopie\(neu\.daten\)\}\);/);
  assert.match(js,/merkeFeld\(art,z,z\.daten,neu\);\n    z\.daten=neu;\n    await speichere\(z,\{vorschlagId:v\.id\}\);/);
  assert.match(js,/async function alleVorschlaege\(art,ja\)\{\n  const liste=offene\(art\);\n  let n=0;\n  await einSchritt\(/);
  assert.match(js,/filter\(z=>z&&window\.TBA_LISTEN_ASSISTENT\.loeschbar\(artVon\(z\.dokument_id\),z\)\)/,'die Seite prüft es noch einmal');
  // Der Assistent fragt die Funktion ab Fassung 4, mit Auswahl, Anhang und Material; das Gespräch gehört der Person.
  assert.match(as,/action:'gespraech',dokument_id:dok\.id,lph:root\.TBA_PROJEKTDOKUMENTE\?\.planschluessel\(\)\.lph\|\|undefined,message:nachricht\.slice\(0,MAX_NACHRICHT\),\n        text:m\.text\|\|undefined,auswahl:b\.auswahl\(\)/);
  assert.match(as,/from\('office_projektdokument_dialogue_messages'\)\.select\('role,body,event_kind,event_data,created_at'\)\n      \.eq\('dokument_id',dok\.id\)\.eq\('user_id',b\.nutzerId\(\)\)/);
  assert.match(as,/bereit=!error&&data\?\.ready===true&&v>=AB_VERSION/);
  // Text an die Person, nie im Namen anderer; keine Farben von Hand im neuen Teil des Stils.
  const css=read('projektdokumente.css'),teil=css.slice(css.indexOf('/* Der Assistent der Liste (07.12.2026'));
  assert.ok(teil.length>500);
  assert.doesNotMatch(teil,/#[0-9a-fA-F]{3,6}\b|rgba?\(/,'nur Tokens');
  assert.match(teil,/@media print\{\.la-assistent\{display:none!important\}\}/);
});

test('Datenbank: eigene Tabelle mit RLS, nur das eigene Gespräch, nichts gelöscht; Abnahme in CI',()=>{
  const sql=read('supabase/migrations/20261207100000_office_listen_assistent.sql');
  assert.match(sql,/create table public\.office_projektdokument_dialogue_messages \(/);
  assert.match(sql,/alter table public\.office_projektdokument_dialogue_messages enable row level security;/);
  assert.match(sql,/revoke all on public\.office_projektdokument_dialogue_messages from public, anon, authenticated;\ngrant select, insert on public\.office_projektdokument_dialogue_messages to authenticated;/);
  assert.match(sql,/using \(user_id = \(select auth\.uid\(\)\) and private\.office_projektdokument_zugang_id\(dokument_id\)\);/);
  assert.match(sql,/with check \(user_id = \(select auth\.uid\(\)\) and private\.office_projektdokument_zugang_id\(dokument_id\)\);/);
  const ohneKommentare=sql.replace(/--.*$/gm,'');
  assert.doesNotMatch(ohneKommentare,/^\s*(drop|delete|truncate)\b/im,'nichts Bestehendes wird gelöscht');
  assert.doesNotMatch(ohneKommentare,/alter table[^;]*\bdrop\b/i,'keine Spalte, keine Regel, keine Bedingung fällt weg');
  const abnahme=read('tests/sql/office-listen-assistent-acceptance.sql');
  assert.match(abnahme,/B_liest_A=0; C_schreibt=verweigert; C_liest=0; '\n    \|\| 'D_liest=0;/,'auch kein Admin liest das Gespräch anderer');
  assert.match(abnahme,/^rollback;$/m);
  assert.match(read('.github/workflows/verify.yml'),/< tests\/sql\/office-listen-assistent-acceptance\.sql/);
});
