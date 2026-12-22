// Projektbeginn (22.12.2026): die Fragen, was sich aus einer Antwort ergibt, was offen bleibt, wohin eine Unterlage gehört und
// was «Projekt einrichten» rechnet. Ohne Netz. Die Oberfläche prüft tests/browser/office-projektbeginn.chromium.mjs, das
// Schreiben gegen das echte Schema tests/local/office-projektbeginn.local.mjs (nur CI).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const A=require('../projektangaben-kern.js'),E=require('../projektbeginn-einrichten.js'),K=require('../projektdokumente-kern.js'),core=require('../office-core.js'),B=require('../app/planner-bibliothek.js'),V=require('../projektdokumente-vorlagen.js');
const vorlagen=JSON.parse(read('supabase/seed/terminplan-templates.json')).map((t,i)=>({id:'v'+i,...t})),m={core,A,K,B,V};
const w=(wert,stand='angegeben')=>({wert,stand,quelle:'person'});

test('Beträge: wie Menschen sie schreiben; Unklares ist keine Zahl',()=>{
  for(const [t,n] of [['1.200.000',1200000],['1,2 Mio.',1200000],['1.2 Mio',1200000],['850 T€',850000],['2 Millionen',2000000],['1.250.000,50 €',1250001],['950000',950000],['',''],['abc',null],['0',null]])assert.equal(A.leseBetrag(t),n,t);
  assert.equal(A.betrag(1200000),'1.200.000 €');
});
test('Privat heißt: der Auftraggeber entscheidet; eine eigene Antwort gilt vor; andere Arten leiten nichts ab',()=>{
  const a={auftraggeber:w({art:'privat',name:'Familie Muster'})};
  assert.equal(A.text('entscheidung',A.mitAbgeleitet(a).entscheidung.wert),'Familie Muster');assert.equal(A.mitAbgeleitet(a).entscheidung.stand,'angenommen');
  assert.ok(!A.offene(a).some(f=>f.key==='entscheidung'),'dann ist die Frage nicht offen');
  assert.equal(A.mitAbgeleitet({...a,entscheidung:w({wer:'Projektsteuerung'})}).entscheidung.wert.wer,'Projektsteuerung');
  assert.equal(A.mitAbgeleitet({auftraggeber:w({art:'oeffentlich'})}).entscheidung,undefined);
});
test('Kostenvorgabe ohne netto oder brutto: genau diese Frage bleibt, mit dem Unterschied in Euro',()=>{
  const f=A.fragenZeilen({kostenvorgabe:w({betrag:1200000})}),b=f.find(x=>x.schluessel==='angabe:kostenvorgabe:basis');
  assert.match(b.titel,/netto oder brutto/);assert.match(b.warum,/228\.000 €/);assert.ok(f.some(x=>x.schluessel==='angabe:kostenvorgabe:umfang'));
  assert.ok(!f.some(x=>x.schluessel==='angabe:kostenvorgabe'));
  assert.ok(!A.fragenZeilen({kostenvorgabe:w({betrag:1200000,basis:'netto',umfang:'300_400'})}).some(x=>x.schluessel.startsWith('angabe:kostenvorgabe')));
});
test('Offene Fragen: Schlüssel eindeutig und so, wie die Datenbank sie annimmt; jede mit Grund und Gewicht',()=>{
  const f=A.fragenZeilen({});assert.equal(new Set(f.map(x=>x.schluessel)).size,f.length);
  for(const x of f){assert.ok(x.schluessel.length>=3&&x.schluessel.length<=160);assert.ok(x.titel.length<=240&&x.warum.length>10&&x.warum.length<=800,x.titel);assert.ok(x.gewicht>0&&x.gewicht<=100)}
  assert.ok(!f.some(x=>x.schluessel==='angabe:leitidee'),'die Leitidee wird nicht angemahnt');
  for(const q of A.FRAGEN)assert.match(q.key,/^[a-z][a-z0-9_]{1,40}$/);
});
test('Unterlagen: wohin sie gehören; was sich nicht zuordnen lässt, bleibt auf dem Schreibtisch',()=>{
  for(const [n,o] of [['Bebauungsplan Obere Straße.pdf','grundstueck'],['Vertrag LPH 1-2.pdf','auftrag'],['IMG_1234.HEIC','bilder'],['2701-2-GR-EG-01_VA01.pdf','plaene'],['Angebot Elektro.pdf','fachplanung'],['Angebot Architekt Honorar.pdf','auftrag'],
    ['Protokoll 12.01.pdf','termine'],['Kostenschätzung.xlsx','kosten'],['Studie.pptx','praesentation'],['Nachricht.msg','schriftverkehr'],['Lage- und Höhenplan.dwg','grundstueck'],['Notiz.pdf','']])assert.equal(A.ordnerFuer(n),o,n);
  assert.equal(A.ORDNER.length,9);assert.ok(A.ORDNER.every(([,n],i)=>n.startsWith('0'+(i+1)+' ')));
});
test('Vorschau: LPH 1 und 2, 3 und 5 mit Terminen, Karten und Listen; ein freier Tag rückt den Beginn',()=>{
  for(const [phase,datei,karten,plaene] of [['LPH2','lph2-v0.1',30,14],['LPH3','lph3-v0.3',45,18],['LPH5','lph5-v0.1',40,21]]){
    const r=E.berechne({angaben:{phase:w({beginn:phase}),termine:w({start:'2027-01-01',zugesagt:phase==='LPH2'?'2027-03-12':''})},vorlagen,bib:JSON.parse(read('app/data/muster-planner-'+datei+'.json')),nummer:'2701',name:'Testhaus',heute:'2026-12-22'},m);
    assert.equal(r.terminplan.fehler,undefined,phase);assert.equal(r.terminplan.start,'2027-01-07',phase);assert.equal(r.terminplan.verschoben,'2027-01-01');
    assert.deepEqual([r.karten.zahl,r.karten.mitTermin,r.listen.planliste.length],[karten,karten,plaene],phase);
    assert.equal(r.listen.beispiel,'2701-'+phase.slice(3)+'-GR-EG-01');assert.ok(r.listen.ausgaben.some(a=>a.termin),phase);
    if(phase==='LPH2')assert.equal(r.terminplan.meilensteine.find(x=>x.ziel).datum,'2027-03-12');
  }
});
test('Ohne Phase kein Terminplan; LPH 8 sagt, woraus er entsteht; ohne Muster und bei einem falschen Tag klar',()=>{
  assert.equal(E.berechne({angaben:{},vorlagen,heute:'2026-12-22'},m).terminplan,null);
  assert.match(E.berechne({angaben:{phase:w({beginn:'LPH8'})},vorlagen,heute:'2026-12-22'},m).terminplan.grund,/Kostenberechnung/);
  assert.match(E.berechne({angaben:{phase:w({beginn:'LPH2'})},vorlagen:[],heute:'2026-12-22'},m).terminplan.grund,/noch nicht freigegeben/);
  assert.match(E.berechne({angaben:{phase:w({beginn:'LPH2'}),termine:w({ferien:'über Ostern'})},vorlagen,heute:'2026-12-22'},m).terminplan.fehler,/nicht erkannt/);
});
test('Ferien: die Weihnachtspausen, die der Plan berührt',()=>{
  assert.equal(E.ferienFuer('2027-02-01'),'24.12.2027–06.01.2028, 24.12.2028–06.01.2029');assert.match(E.ferienFuer('2027-01-04'),/^24\.12\.2026–06\.01\.2027/);
  assert.equal(E.ersterArbeitstag('2027-01-01',core,core.parseNonWorkingDates(E.ferienFuer('2027-01-01')).dates),'2027-01-07');
});
test('Neue Listen kennen die Angaben zum Projekt: Bedarf mit Stand, Eingang und Fragen nur für Büros, die dabei sind',()=>{
  const an={TWP:'beauftragt',HLS:'angefragt',BRS:'nicht',BGR:'beauftragt'},b=K.mitAngaben('fachplanerbedarf',V.fachplanerbedarf,an),zu=k=>b.find(d=>d.kuerzel===k);
  assert.equal(b.length,V.fachplanerbedarf.length);assert.deepEqual(['TWP','HLS'].map(k=>[zu(k).beauftragt,zu(k).status]),[['ja','beauftragt'],['angefragt','angefragt']]);assert.deepEqual(zu('BRS'),V.fachplanerbedarf.find(d=>d.kuerzel==='BRS'),'wer nicht dabei ist, bleibt wie in der Vorlage');if(zu('GEO'))assert.equal(zu('GEO').beauftragt,'ja','Baugrund heißt in den Angaben BGR, in der Liste GEO');
  assert.deepEqual(K.mitAngaben('eingang',V.eingang,an).map(d=>d.disziplin),['TWP','HLS']);const fr=K.mitAngaben('fragenliste',V.fragenliste,an);assert.ok(fr.length>20&&fr.length<V.fragenliste.length);assert.ok(fr.some(d=>d.disziplin==='TWP')&&!fr.some(d=>/^(ELT|BPH|BRS|FRA)$/.test(d.disziplin)));
  // Ohne Angaben, ohne Büros und in jeder anderen Liste bleibt die Vorlage, wie sie ist.
  for(const x of [undefined,null,{},{TWP:'nicht'}])assert.equal(K.mitAngaben('eingang',V.eingang,x),V.eingang);assert.equal(K.mitAngaben('schnittstellen',V.schnittstellen,an),V.schnittstellen);
  assert.deepEqual(b.filter((d,i)=>d!==V.fachplanerbedarf[i]).map(d=>d.erforderlich),b.filter((d,i)=>d!==V.fachplanerbedarf[i]).map(()=>'ja'));
});
test('Planliste der LPH 5: 1:50, Details und Türlisten; LPH 3 und 4 behalten die Bürovorlage',()=>{
  const l=K.vorlageFuer('planliste',V,'5');assert.equal(l.length,21);assert.ok(l.filter(p=>p.planart==='GR'&&p.geschoss!=='DA').every(p=>p.massstab==='1:50'));assert.ok(l.some(p=>/L5\.FEN\.1/.test(p.titel)));
  assert.equal(K.vorlageFuer('planliste',V,'3'),V.planliste);assert.equal(K.vorlageFuer('ausgaben',V,'5'),V.ausgaben);
  const nummern=(K.setzePlanschluessel({kuerzel:'2701',lph:'5'}),l.map(p=>K.plannummerAus(p)));assert.equal(new Set(nummern).size,21,'keine Plannummer doppelt');
});
test('Migration: nur Neues, jede Tabelle mit RLS, Erkenntnisse entscheidet nur ein Admin',()=>{
  const sql=read('supabase/migrations/20261222140000_office_projekt_angaben_fragen_leitidee.sql').replace(/--.*$/gm,'');
  assert.ok(!/\b(drop|truncate|delete\s+from)\b/i.test(sql));assert.ok(!/alter table (?!public\.(office_projekt_angaben|office_projekt_fragen|office_muster_erkenntnisse|%I))/i.test(sql));
  const tabellen=[...sql.matchAll(/create table public\.(\w+)/g)].map(x=>x[1]);assert.equal(tabellen.length,7);
  for(const t of tabellen)assert.ok(new RegExp("'"+t+"'").test(sql)||sql.includes('alter table public.'+t+' enable row level security'),t);
  assert.match(sql,/office_muster_erkenntnisse_entscheiden[\s\S]*office_is_admin/);
  assert.match(read('.github/workflows/verify.yml'),/< tests\/sql\/office-projektbeginn-acceptance\.sql/);assert.match(read('.github/workflows/verify.yml'),/office-projektbeginn\.local\.mjs/);
});
test('Seite und App: «Neues Projekt» öffnet die Angaben, im Rahmen der App; die Bibliothek lädt neben ihrem Skript',()=>{
  const html=read('projektbeginn.html'),app=read('app/index.html');
  for(const f of ['office-core.js','projektdokumente-kern.js'])assert.equal(new RegExp(f.replace('.','\\.')+'\\?v=(\\w+)').exec(html)[1],new RegExp(f.replace('.','\\.')+'\\?v=(\\w+)').exec(f==='office-core.js'?app:read('projektdokumente.html'))[1],f);
  for(const f of ['planner-bibliothek.js','planner-bibliothek-dialog.js','planner-terminplan-sync.js','datei-vorbereitung.js'])assert.equal(new RegExp(f.replace(/\./g,'\\.')+'\\?v=(\\w+)').exec(html)[1],new RegExp(f.replace(/\./g,'\\.')+'\\?v=(\\w+)').exec(app)[1],f);
  assert.match(read('app/office-projects.js'),/function newProject\(\)\{werkzeugOeffnen\('\.\.\/projektbeginn\.html'\)\}/);assert.match(read('app/office-werkzeug.js'),/'projektbeginn\.html'/);
  assert.match(read('app/planner-bibliothek-dialog.js'),/new URL\(B\(\)\.BIBLIOTHEKEN\[phase\]\.daten,BASIS\)/);
  assert.ok(!/#[0-9a-f]{3,6}\b/i.test(read('projektbeginn.css').replace(/\/\*[\s\S]*?\*\//g,'')),'Farben nur aus den Tokens');
});
