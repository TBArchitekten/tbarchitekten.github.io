// TBA Office · Paket LPH 1 und 2 (22.12.2026): Muster-Terminplan, Aufgabenbibliothek, Anleitung, Planliste und das
// zugesagte Datum der Schlusspräsentation. Nur erfundene Projekte.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {muster,VORGAENGE} from '../scripts/lph2/muster.mjs';
import {bibliothek,pruefen,vorgaenge,KARTEN,ZIEL,TERMINPLAN} from '../scripts/lph2/bibliothek.mjs';
import {seite,codes,daten,ZIEL as HILFE,CODES_ZIEL} from '../scripts/lph2/anleitung.mjs';
const require=createRequire(import.meta.url),core=require('../office-core.js'),K=require('../projektdokumente-kern.js'),L=require('../app/planner-bibliothek.js');
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const vorlage=JSON.parse(read('supabase/seed/terminplan-templates.json')).find(t=>t.phase==='LPH2');
const bib=JSON.parse(read(ZIEL)),karten=bib.buckets.flatMap(b=>b.tasks);
const plan=(o={})=>core.cloneStateForProject(vorlage.state,{start:'2027-01-11',number:'2701',name:'Musterhaus',phase:'LPH2',version:'0.1',today:'2027-01-04',...o});
const am=(s,id)=>s.tasks.find(t=>t.id===id)?.start;

test('Terminplan: Vorlage und Migration gleich dem Skript; Netz ohne Lücken; acht Wochen bis zur Schlusspräsentation',()=>{
  assert.deepEqual(vorlage,JSON.parse(JSON.stringify(muster(core))),'neu bauen: node scripts/lph2/muster.mjs');
  const sql=read('supabase/migrations/20261222121500_office_terminplan_muster_lph2_v01.sql');
  assert.ok(sql.includes('$muster$'+JSON.stringify(vorlage.state)+'$muster$'));
  assert.match(sql,/where not exists/);assert.doesNotMatch(sql,/\b(delete|update|drop|truncate)\b/i);
  const ids=new Set(VORGAENGE.map(t=>t.id));assert.equal(ids.size,VORGAENGE.length);
  for(const t of VORGAENGE){
    for(const d of t.dependencies)assert.ok(ids.has(d.pred),t.id+' → '+d.pred);
    if(t.type==='task')assert.ok(t.minAT<=t.durationAT&&t.durationAT<=t.maxAT,t.id);
  }
  assert.equal(TERMINPLAN,vorlage.version);
  const s=plan();
  assert.equal(am(s,'m03'),'2027-02-08');assert.equal(am(s,'m06'),'2027-03-04');assert.equal(am(s,'m07'),'2027-03-11');
  assert.ok(!s.tasks.some(t=>t.id==='t044'),'das Arbeitsmodell nur, wenn vereinbart');
  assert.ok(plan({arbeitsmodell:true}).tasks.some(t=>t.id==='t044'));
  assert.match(s.project.name,/^2701 Musterhaus · LPH 1 und 2$/);
  assert.doesNotMatch(JSON.stringify(vorlage),/öffentliche Vergabe|Teilnahmewettbewerb/i,'eine öffentliche Vergabe der Fachplanung gehört nicht ins Muster');
});

test('Zugesagtes Datum: die Schlusspräsentation liegt genau dort, nie unter den Mindestdauern; reicht es nicht, steht der früheste Tag da',()=>{
  for(const z of ['2027-02-22','2027-02-26','2027-03-05','2027-03-12','2027-04-16']){
    const s=plan({zieltermin:z});
    assert.equal(am(s,'m06'),z);assert.equal(s.project.zieltermin.erreichbar,true);
    for(const t of s.tasks)if(t.type==='task')assert.ok(t.durationAT>=t.minAT&&t.durationAT<=t.maxAT,z+' '+t.id);
    // Die Folge bleibt: Wahl nach der Zwischenpräsentation, Planstand vor Kosten, Prüfung vor der Übergabe.
    assert.ok(am(s,'m03')<am(s,'m04')&&am(s,'m04')<am(s,'m05')&&am(s,'m05')<am(s,'m06')&&am(s,'m06')<am(s,'m07'),z);
  }
  const knapp=plan({zieltermin:'2027-02-12'});
  assert.deepEqual(knapp.project.zieltermin,{datum:'2027-02-12',erreichbar:false,fruehestens:'2027-02-22'},'sechs Wochen sind das Kürzeste');
  assert.equal(am(knapp,'m06'),'2027-02-22');
  assert.equal(plan({zieltermin:'2027-04-16'}).project.zieltermin.puffer>0,true,'übrige Zeit liegt als Puffer davor');
  // Andere Muster kennen das Feld nicht und bleiben, wie sie sind.
  const l5=JSON.parse(read('supabase/seed/terminplan-templates.json')).find(t=>t.phase==='LPH5');
  const o={start:'2027-01-11',number:'1',name:'X',phase:'LPH5',version:'0.4',today:'2027-01-04'};
  assert.deepEqual(core.cloneStateForProject(l5.state,{...o,zieltermin:'2027-03-01'}),core.cloneStateForProject(l5.state,o));
});

test('Bibliothek: Daten gleich dem Skript, alle Prüfungen bestanden, 31 Karten, jede Grundleistung der LPH 1 und 2',()=>{
  assert.equal(read(ZIEL),JSON.stringify(bibliothek({vorlage}),null,1)+'\n','neu bauen: node scripts/lph2/bibliothek.mjs');
  for(const v of bib.validation)assert.equal(v.result,'OK',v.check+': '+v.detail);
  assert.equal(karten.length,31);assert.equal(karten.reduce((n,k)=>n+k.checks.length,0),169);
  assert.deepEqual([...new Set(karten.flatMap(k=>k.hoai))].sort(),['1a','1b','1c','1d','1e','2a','2b','2c','2d','2e','2f','2g','2h','2i']);
  assert.ok(KARTEN.every(k=>k.wozu&&k.wozu.length>60),'jede Karte erklärt, wozu sie da ist');
  const VO=vorgaenge(vorlage),k=KARTEN.map(x=>({...x,vorgang:[...x.vorgang]}));k.find(x=>x.id==='L2.LAG.1').vorgang.push('t006');
  assert.ok(pruefen(k,VO).P.some(p=>p.result==='FEHLER'&&/Dritter/.test(p.check)),'die Vermessung ist Wartezeit');
  // Was der Vertrag des Büros für die LPH 1 und 2 zusagt, hat eine Karte.
  const text=JSON.stringify(karten);
  for(const w of ['Bebauungsplan','Lageplan 1:200','Grundrisse 1:100','Kostenschätzung nach DIN 276','Nutzungsfläche','Baubeschreibung','Flächenbilanz','Freiflächen','Haustechnische Grundberatung','3D-Grundmodell','Renderings','Arbeitsmodell 1:100','Zwischenpräsentation','Schlusspräsentation'])assert.ok(text.includes(w),w);
});

test('Im Projekt: jede Karte findet ihren Vorgang, auch bei einem angepassten Plan; ohne Arbeitsmodell bleibt dessen Karte abgewählt',()=>{
  for(const o of [{},{zieltermin:'2027-02-26'},{arbeitsmodell:true,zieltermin:'2027-03-19'}]){
    const r=L.pruefen({bib,muster:vorlage.state,plan:{id:'p',state:plan(o)}});
    assert.equal(r.zahlen.karten,31);
    const nicht=r.karten.filter(k=>k.gruppe!=='sicher').map(k=>k.code);
    assert.deepEqual(nicht,o.arbeitsmodell?[]:['L2.ARM.1']);
    assert.ok(r.karten.find(k=>k.code==='L2.ARM.1').bedingt);
  }
});

test('Listen: Planliste der LPH 1 und 2, Abgaben aus der Bibliothek, Nummern mit der Phase 2',()=>{
  K.setzePlanschluessel({kuerzel:'2701',lph:'2'});
  const v=K.vorlageFuer('planliste',{planliste:[{titel:'andere'}]});
  assert.equal(v,K.PLANLISTE_LPH2);assert.equal(v.length,14);
  assert.deepEqual(v.slice(0,4).map(d=>K.plannummer(d)),['2701-2-LP-01','2701-2-LP-02','2701-2-GR-UG-01','2701-2-GR-EG-01']);
  assert.equal(new Set(v.map(d=>K.plannummer(d))).size,14,'jede Nummer einmal');
  K.setzePlanschluessel({kuerzel:'2701',lph:'3'});assert.deepEqual(K.vorlageFuer('planliste',{planliste:[{titel:'andere'}]}),[{titel:'andere'}]);
  assert.equal(K.phaseVon('1'),'LPH2');
  const s=plan();K.setzeTerminplan(s.tasks.filter(t=>t.type==='milestone').map(t=>({id:t.id,name:t.name,datum:t.start,phase:'LPH2'})));
  const a=K.ausgabenAusTerminplan('LPH2');
  assert.deepEqual(a.map(x=>[x.anlass,x.termin]),[['Aufgabenstellung und Grundlagen mit dem Auftraggeber bestätigt','m01'],['Zwischenpräsentation beim Auftraggeber','m03'],['Planstand Vorentwurf geschlossen','m05'],['Schlusspräsentation und Übergabe der Planunterlagen','m06']]);
  K.setzeTerminplan([]);K.setzePlanschluessel({});
});

test('Anleitung und Codes: gleich dem Skript; jede Karte und jeder Prüfpunkt mit eigenem Anker; im Office eingebunden',()=>{
  const d=daten();
  assert.equal(read(HILFE),seite(d),'neu bauen: node scripts/lph2/anleitung.mjs');assert.equal(read(CODES_ZIEL),codes(d));
  const html=read(HILFE);
  for(const k of karten){assert.ok(html.includes('id="'+k.id+'"'),k.id);for(const c of k.checkCodes)assert.ok(html.includes('id="'+c+'"'),c)}
  const C=require('../shared/codes-lph2.js');
  assert.match(C.bedeutung('L1.BAU.1-04'),/^Prüfpunkt 04 der Karte/);assert.equal(C.bedeutung('L5.GRU.1'),'');assert.equal(C.anker('L2.A3'),'A3');
  const index=read('app/index.html'),work=read('app/work.js'),shell=read('app/shell.js');
  assert.ok(index.indexOf('../shared/codes-lph2.js?v=1')>0&&index.indexOf('../shared/codes-lph2.js?v=1')<index.indexOf('./task-detail.js?v='),'vor der Karte');
  assert.match(work,/LPH2:\{titel:'Muster-Planner · LPH 1 und 2'/);assert.match(shell,/id="officeToolsMusterPlanner"/);
  assert.match(read('app/office-projects.js'),new RegExp("seite:'muster-planner-lph2\\.html'[^\\n]*4 Abgaben · "+karten.length+' Karten'));
  assert.match(read('muster-planner-lph2.html'),/location\.replace\('\.\/app\/#section=work&muster=LPH2'\)/);
});

test('Öffentliches Repository: keine Projekt-, Kunden- oder Personennamen im Paket',()=>{
  const texte=read(ZIEL)+read('scripts/lph2/muster.mjs').replace(/Edgar Martínez/g,'')+read('scripts/lph2/bibliothek.mjs').replace(/Edgar Martínez/g,'')+read(HILFE)+read('docs/LPH2-AUFGABENBIBLIOTHEK.md')+read('docs/LPH2-MUSTER-TERMINPLAN-HINWEISE.md');
  for(const n of ['Bernried','Nagy','Schönmeyer','Höhenweg','Reichenau','Schwarz','Nataliia','Yvonne','Antonia','Regina','Titus','Samuel'])assert.ok(!texte.includes(n),n);
});
