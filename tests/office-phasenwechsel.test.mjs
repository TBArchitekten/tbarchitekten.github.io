// Ablauf «Phasenwechsel» (29.11.2026): sieben Schritte, deren Stand aus den Werkzeugen kommt. Erfundene Daten.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const PW=require('../phasenwechsel-kern.js');
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const zeile=(nr,daten)=>({id:'z'+nr,nr,daten});

test('Phasen, Namen und die Phase, in der das Projekt steht',()=>{
  assert.equal(PW.PHASEN.length,9);
  assert.equal(PW.kurz('LPH3'),'LPH 3');
  assert.equal(PW.phaseName('LPH4'),'LPH 4 Genehmigungsplanung');
  assert.equal(PW.naechste('LPH3'),'LPH4');assert.equal(PW.naechste('LPH9'),'');
  assert.equal(PW.codeVorsatz('LPH3'),'L3.');assert.equal(PW.codeVorsatz('LPH5'),'L5.');
  // Aufgabenbibliotheken (20.12.2026): LPH 3, LPH 5 und das gemeinsame Muster LPH 6 und 7 (in Work «LPH6»); seit
  // 22.12.2026 LPH 1 und 2 als ein Paket («LPH2»).
  assert.deepEqual(PW.MIT_BIBLIOTHEK,['LPH1','LPH2','LPH3','LPH5','LPH6','LPH7']);
  assert.deepEqual(['LPH1','LPH2'].map(PW.musterVon),['LPH2','LPH2']);
  assert.deepEqual(['LPH3','LPH4','LPH5','LPH6','LPH7','LPH8'].map(PW.musterVon),['LPH3','','LPH5','LPH6','LPH6','']);
  assert.equal(PW.aktuellePhase([{phase:'LPH2',updated_at:'2026-10-01'},{phase:'LPH3',updated_at:'2026-11-20'},{phase:'LPH5',updated_at:'2026-12-01',is_archived:true},{phase:'Muster',updated_at:'2027-01-01'}]),'LPH3');
  assert.equal(PW.aktuellePhase([]),'');
  assert.equal(PW.herkunft('LPH3','LPH4'),'Phasenwechsel LPH 3 → LPH 4');
  assert.deepEqual(PW.SCHRITTE.map(s=>s[1]),['Freigabe und Beauftragung','Offene Punkte','Kosten festhalten','Honorar im Controlling',
    'Terminplan der nächsten Phase','Aufgaben der nächsten Phase','«Phasenabschluss» im Projektwissen']);
});

test('Freigabe und Beauftragung sind zwei Entscheidungen; laufende Wechsel kommen aus der Entscheidungsliste',()=>{
  const [f,b]=PW.entscheidungen('LPH3','LPH4');
  assert.equal(f.thema,'Freigabe der LPH 3 Entwurfsplanung');
  assert.equal(b.thema,'Beauftragung der LPH 4 Genehmigungsplanung');
  assert.deepEqual([f.phasenwechsel,b.phasenwechsel],[{von:'LPH3',nach:'LPH4',art:'freigabe'},{von:'LPH3',nach:'LPH4',art:'beauftragung'}]);
  for(const d of [f,b]){assert.equal(d.status,'vorbereitet');assert.equal(d.herkunft,'Phasenwechsel LPH 3 → LPH 4');assert.equal(d.optionen.length,3);
    for(const k of ['entschieden_am','entscheidung','entscheider','bestaetigt_am'])assert.ok(!(k in d),'nie eine Entscheidung: '+k)}
  assert.deepEqual(PW.laufende([zeile(1,{thema:'x'}),zeile(4,f),zeile(5,b),zeile(9,{...f,phasenwechsel:{von:'LPH4',nach:'LPH5',art:'freigabe'}})]),
    [{von:'LPH4',nach:'LPH5'},{von:'LPH3',nach:'LPH4'}]);
});

test('Stand der sieben Schritte aus den Werkzeugen',()=>{
  const [f,b]=PW.entscheidungen('LPH3','LPH4');
  const leer={von:'LPH3',nach:'LPH4',heute:'2026-11-29',entscheidungsliste:[],klaerungen:[],fragen:[],kosten:[],versionen:[],pakete:null,terminplaene:[],aufgaben:[],beitraege:[]};
  let l=PW.schritte(leer);
  assert.deepEqual(l.map(x=>x.status),['offen','erledigt','offen','offen','offen','offen','offen']);
  assert.equal(l[1].text,'Keine offenen Klärungen, Entscheidungen oder Fragen.');
  assert.equal(l[2].text,'Im Office gibt es für dieses Projekt noch keine Kostenberechnung.');
  assert.match(l[5].text,/Aufgabenbibliothek/);
  // Der Text zur Bibliothek der nächsten Phase: Abgaben in LPH 3 und 5, Schritte der Vergabe in LPH 6 und 7, sonst keine.
  const text=nach=>PW.schritte({...leer,von:'X',nach}).find(x=>x.key==='aufgaben');
  assert.equal(text('LPH4').text,'Für die LPH 4 gibt es noch keine Aufgabenbibliothek; die Abgaben des Terminplans geben die Buckets vor.');
  assert.equal(text('LPH5').text,'Die Aufgabenbibliothek der LPH 5 gibt Karten, Prüfpunkte und Abgaben vor.');assert.equal(text('LPH5').bibliothek,true);
  assert.equal(text('LPH6').text,'Die Aufgabenbibliothek der LPH 6 und 7 gibt Karten und Prüfpunkte je Schritt der Vergabe vor.');
  assert.equal(text('LPH7').text,text('LPH6').text);assert.equal(text('LPH8').bibliothek,false);
  const ctx={...leer,
    entscheidungsliste:[zeile(1,{...f,status:'entschieden',entschieden_am:'2026-11-25',entscheider:'AG',entscheidung:'A: Freigabe ohne Auflagen',bestaetigt_am:'2026-11-26'}),
      zeile(2,{...b,status:'vorgelegt'}),zeile(3,{thema:'Fenster',status:'vorgelegt'}),zeile(4,{thema:'Dach',status:'entschieden'})],
    klaerungen:[zeile(1,{sachverhalt:'Schacht',verantwortlich:'TWP',frist:'2026-12-06',status:'offen'}),zeile(2,{sachverhalt:'Sockel',status:'in Klärung'}),zeile(3,{sachverhalt:'alt',status:'gelöst'})],
    fragen:[zeile(1,{code:'TWP-01',frage:'Gründung?',status:'offen'}),zeile(2,{code:'HLS-01',status:'beantwortet'})],
    kosten:[{id:'k1',phase:'LPH3',summe:'1.234.000 €'}],versionen:[{instance_id:'k1',label:'Kostenbesprechung',created_at:'2026-11-20T10:00:00Z'}],
    pakete:[{bezeichnung:'LPH 3',status:'beauftragt'}],terminplaene:[{phase:'LPH3'},{phase:'LPH4',is_archived:true}],
    aufgaben:[{title:'Honorar',completed_at:null,metadata:{phasenwechsel:{von:'LPH3',nach:'LPH4',schritt:'honorar'}}},{title:'x',metadata:{office_planner:{task_code:'L3.PSV.1'}}}]};
  l=PW.schritte(ctx);
  assert.deepEqual(l.map(x=>[x.key,x.status]),[['freigabe','teilweise'],['offene','offen'],['kosten','offen'],['honorar','teilweise'],['terminplan','offen'],['aufgaben','offen'],['abschluss','offen']]);
  assert.equal(l[0].text,'Freigabe der LPH 3: entschieden am 25.11.2026 («A: Freigabe ohne Auflagen»), in Textform bestätigt am 26.11.2026. Beauftragung der LPH 4: vorgelegt.');
  assert.equal(l[1].text,'2 Klärungen, 1 Entscheidung, 1 Frage offen; 1 Klärung ohne Verantwortlichen oder Frist.');
  assert.equal(l[1].offene.entscheidungen.length,1,'die Entscheidungen des Phasenwechsels zählen nicht als offene Punkte');
  assert.match(l[2].text,/1 Kostenberechnung im Office \(LPH 3: 1\.234\.000 €\); noch kein Stand zum Phasenabschluss\./);
  assert.equal(l[3].text,'Im Controlling: LPH 3 (beauftragt). Als Aufgabe im Planner, noch offen.');
  // Alles erledigt.
  ctx.entscheidungsliste[1].daten={...b,status:'entschieden',entschieden_am:'2026-11-27',entscheider:'AG',entscheidung:'A'};
  ctx.versionen.push({instance_id:'k1',label:PW.labelKosten('LPH3','2026-11-29'),created_at:'2026-11-29T09:00:00Z'});
  ctx.aufgaben[0].completed_at='2026-11-29T10:00:00Z';
  ctx.terminplaene.push({phase:'LPH4'});
  ctx.aufgaben.push({title:'Bauantrag',metadata:{office_planner:{task_code:'L4.BA.1'}}});
  ctx.beitraege=[{titel:PW.titelOffene('LPH3'),created_at:'2026-11-29T11:00:00Z'},{titel:'Phasenabschluss LPH 3',created_at:'2026-11-29T12:00:00Z'}];
  l=PW.schritte(ctx);
  assert.deepEqual(l.map(x=>x.status),Array(7).fill('erledigt'));
  assert.equal(PW.erledigt(l),7);
  assert.equal(l[2].text,'Stand «Phasenabschluss LPH 3 · 29.11.2026» festgehalten.');
  // Ohne Bestätigung in Textform ist die Freigabe nicht erledigt.
  ctx.entscheidungsliste[0].daten={...ctx.entscheidungsliste[0].daten,bestaetigt_am:''};
  assert.equal(PW.schritte(ctx)[0].status,'teilweise');
});

test('Vergabeterminplan: gilt für LPH 6 und 7, ein Entwurf ist noch freizugeben und zeigt keine Phase',()=>{
  const leer={heute:'2026-12-20',entscheidungsliste:[],klaerungen:[],fragen:[],kosten:[],versionen:[],pakete:null,aufgaben:[],beitraege:[]};
  const tp=(nach,terminplaene)=>{const x=PW.schritte({...leer,von:PW.PHASEN[PW.PHASEN.findIndex(p=>p[0]===nach)-1][0],nach,terminplaene}).find(y=>y.key==='terminplan');
    return {key:x.key,status:x.status,text:x.text}};
  assert.deepEqual(tp('LPH6',[{phase:'LPH6',entwurf:true}]),{key:'terminplan',status:'offen',text:'Der Vergabeterminplan ist ein Entwurf: im Terminplan prüfen und freigeben.'});
  assert.deepEqual(tp('LPH6',[{phase:'LPH6'}]),{key:'terminplan',status:'erledigt',text:'Der Vergabeterminplan (LPH 6 und 7) ist angelegt.'});
  assert.deepEqual(tp('LPH7',[{phase:'LPH6'}]),{key:'terminplan',status:'erledigt',text:'Der Vergabeterminplan (LPH 6 und 7) ist angelegt.'});
  assert.equal(tp('LPH7',[{phase:'LPH6',is_archived:true}]).status,'offen');
  assert.deepEqual(tp('LPH5',[{phase:'LPH5'}]),{key:'terminplan',status:'erledigt',text:'Terminplan der LPH 5 ist angelegt.'});
  assert.equal(tp('LPH8',[{phase:'LPH6'}]).text,'Noch kein Terminplan der LPH 8.');
  assert.equal(PW.aktuellePhase([{phase:'LPH5',updated_at:'2026-12-01'},{phase:'LPH6',updated_at:'2026-12-20',entwurf:true}]),'LPH5');
  assert.equal(PW.aktuellePhase([{phase:'LPH5',updated_at:'2026-12-01'},{phase:'LPH6',updated_at:'2026-12-20'}]),'LPH6');
});

test('Beiträge fürs Projektwissen und Aufgaben für den Planner',()=>{
  const [f,b]=PW.entscheidungen('LPH3','LPH4');
  const ctx={von:'LPH3',nach:'LPH4',heute:'2026-11-29',entscheidungsliste:[zeile(1,f),zeile(2,b),zeile(3,{thema:'Fenster',bis:'2026-12-10',status:'vorgelegt'})],
    klaerungen:[zeile(7,{sachverhalt:'Schacht',verantwortlich:'TWP',frist:'2026-12-06',status:'offen'})],fragen:[],kosten:[],versionen:[],pakete:null,terminplaene:[],aufgaben:[],beitraege:[]};
  const t=PW.offeneText(ctx,(art,z)=>art==='entscheidungsliste'?'E-'+String(z.nr).padStart(2,'0'):String(z.nr));
  assert.match(t,/^Offene Punkte zum Abschluss der LPH 3 \(Übergabe in die LPH 4, 29\.11\.2026\)\./);
  assert.match(t,/Klärungen:\n- 7 · Schacht · TWP · bis 06\.12\.2026 · offen/);
  assert.match(t,/Entscheidungen des Auftraggebers:\n- E-03 · Fenster · bis 10\.12\.2026 · vorgelegt/);
  assert.doesNotMatch(t,/Freigabe der LPH 3/);
  const a=PW.abschlussText(ctx);
  assert.match(a,/^Phasenabschluss LPH 3 \(LPH 3 Entwurfsplanung\), festgehalten am 29\.11\.2026\. Nächste Phase: LPH 4 Genehmigungsplanung\./);
  for(const k of ['Freigabe und Beauftragung:','Kosten:','Offene Punkte:','Honorar:','Terminplan:','Aufgaben:'])assert.ok(a.includes(k),k);
  const h=PW.aufgabe('honorar',{von:'LPH3',nach:'LPH4',projektId:'p1'});
  assert.deepEqual([h.title,h.project_id,h.work_status,h.metadata],['Honorar: LPH 3 im Controlling abschließen, LPH 4 anlegen','p1','not_started',{source:'phasenwechsel',phasenwechsel:{von:'LPH3',nach:'LPH4',schritt:'honorar'}}]);
  assert.equal(PW.aufgabe('aufgaben',{von:'LPH3',nach:'LPH4',projektId:'p1'}).title,'Aufgaben der LPH 4 im Planner anlegen');
});

test('Seite und Panorama: Ablauf eingebunden, Werkzeuge öffnen als Reiter',()=>{
  const html=read('projektdokumente.html'),js=read('projektdokumente.js'),work=read('app/work.js');
  assert.ok(html.indexOf('phasenwechsel-kern.js?v=office4')>0&&html.indexOf('phasenwechsel-kern.js?v=')<html.indexOf('projektdokumente.js?v='));
  assert.match(js,/else if\(ui\.ansicht==='phasenwechsel'\)renderPhasenwechsel\(\);/);
  assert.match(js,/if\(p\.get\('ablauf'\)==='phasenwechsel'&&PW\)\{history\.replaceState\(null,'',url\(\{projekt:pid\}\)\);phasenwechselDialog\(\)\}/);
  assert.match(js,/window\.parent\.postMessage\(\{tbaOfficeTool:'oeffnen',kind:el\.dataset\.kind,id:el\.dataset\.id\|\|null\},location\.origin\)/);
  assert.match(work,/data-work-tool-ablauf="phasenwechsel"/);
  // «Bibliothek der LPH x ansehen» öffnet den Muster-Planner der Phase (LPH 7 im Muster LPH 6 und 7).
  assert.match(js,/muster='\+esc\(PW\.musterVon\(pw\.nach\)\|\|pw\.nach\)\+'"'/);
  for(const m of PW.MIT_BIBLIOTHEK.map(PW.musterVon))assert.match(work,new RegExp('\\n  '+m+':\\{titel:'),m+' in MUSTER_PLANNER');
  assert.match(work,/function onToolOeffnen\(e\)\{\n if\(e\.origin!==location\.origin\|\|e\.data\?\.tbaOfficeTool!=='oeffnen'\|\|!\(isToolView\(e\.data\.kind\)\|\|e\.data\.kind==='aufgabe'\)\)return;/);
  assert.match(work,/if\(!\$\$\('#workToolHost \[data-work-tool-pane\] iframe'\)\.some\(f=>f\.contentWindow===e\.source\)\)return;/);
  assert.match(read('app/index.html'),/\.\/work\.js\?v=office120/);
});
