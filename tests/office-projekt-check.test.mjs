// Projekt-Check (22.12.2026): die Regeln für «Braucht Sie», das Zusammenführen mit Antworten, der Server (Antworten nur mit
// wörtlichem Zitat, Angaben, Dauern als Erkenntnis und Hinweis) und das Festlegen des Terminplans. Erfundene Projekte; die
// Datenbank ist der Nachbau im Speicher aus tests/browser/fixtures; das Modell ist eine Funktion. Kein Netz.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import * as S from '../supabase/functions/_office/projekt-check.mjs';
import {webZiel} from '../supabase/functions/office-push/core.mjs';
const require=createRequire(import.meta.url),read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const C=require('../projekt-check-kern.js'),A=require('../projektangaben-kern.js'),F=require('../terminplan-festlegen.js'),core=require('../office-core.js'),planung=require('../terminplan-planning.js');
const {MUSTER:BAU}=await import('../scripts/bauzeitenplan/muster.mjs');
const vorlagen=[...JSON.parse(read('supabase/seed/terminplan-templates.json')),{phase:'LPH8',version:'0.1',title:'Muster-Bauzeitenplan',state:BAU}],muster=p=>vorlagen.filter(t=>t.phase===p).at(-1);
const plan=(phase,o={},id='plan-'+phase)=>({id,phase,created_at:'2027-01-08T09:00:00Z',updated_at:'2027-01-08T09:00:00Z',is_archived:false,state:core.cloneStateForProject(muster(phase).state,{start:'2027-01-11',number:'2701',name:'Haus am Hang',phase,version:'x',today:'2027-01-08',...o})});
const pruefe=(d)=>C.pruefe(d,{planung});
const karte=(id,titel,bis,planId,o={})=>({id,title:titel,due_date:bis,completed_at:null,archived_at:null,metadata:{office_planner:{task_code:id,terminplan:{instance_id:planId,executes:[],anchor:{id:'m03',field:'end'}}}},...o});

test('Die nächste Abgabe: Arbeitstage, was offen ist, was Standard ist; ohne Personen',()=>{
  const p=plan('LPH2',{zieltermin:'2027-03-12'}),r=pruefe({heute:'2027-02-05',plaene:[p],karten:[karte('a','A2 · Varianten','2027-02-09',p.id,{assignee:'Anna Beispiel'}),karte('b','A2 · Kostenrahmen','2027-02-09',p.id,{completed_at:'2027-02-01'})],angaben:{}});
  const x=r.find(x=>x.schluessel.startsWith('abgabe:'));assert.match(x.titel,/^Zwischenpräsentation beim Auftraggeber in 4 Arbeitstagen, am Donnerstag, 11\.02\.2027$/);
  assert.equal(x.text,'Dafür noch offen: «Varianten». Erledigt: «Kostenrahmen».');assert.match(x.warum,/^So ist es Standard im Büro\./);assert.equal(x.gewicht,92);
  assert.ok(!JSON.stringify(r).includes('Anna'),'nie eine Aussage über eine Person');assert.deepEqual(r.map(x=>x.gewicht),[...r.map(x=>x.gewicht)].sort((a,b)=>b-a));
});
test('«morgen» ist der nächste Kalendertag: Freitags steht vor dem Montag kein «morgen»',()=>{
  const p=plan('LPH2',{zieltermin:'2027-03-12'}),m=p.state.tasks.find(t=>t.id==='m03');m.start=m.end='2027-02-08';const titel=heute=>pruefe({heute,plaene:[p],karten:[],angaben:{}}).find(x=>x.schluessel.includes(':m03:'))?.titel;
  assert.equal(titel('2027-02-05'),'Zwischenpräsentation beim Auftraggeber am Montag, 08.02.2027');assert.equal(titel('2027-02-07'),'Zwischenpräsentation beim Auftraggeber morgen, am Montag, 08.02.2027');
  assert.equal(titel('2027-02-08'),'Zwischenpräsentation beim Auftraggeber heute, am Montag, 08.02.2027');assert.equal(titel('2027-02-04'),'Zwischenpräsentation beim Auftraggeber in 2 Arbeitstagen, am Montag, 08.02.2027');
});
test('Hängt im Terminplan nichts an einer Entscheidung, nennt das Panorama keine Zahl',()=>{
  const p=plan('LPH2',{zieltermin:'2027-03-12'}),m=p.state.tasks.find(t=>t.id==='m04'),frage=()=>pruefe({heute:m.start,plaene:[p],karten:[],angaben:{}}).find(x=>x.schluessel.includes(':m04:'));
  assert.match(frage().text,/^(Kann \d+ Arbeitstage? warten|Kein Puffer)/);for(const t of p.state.tasks)t.dependencies=t.dependencies.filter(d=>d.pred!=='m04');const f=frage();assert.equal(f.text,'');assert.equal(f.bezug.puffer,null);assert.equal(f.gewicht,64);
});
test('Kein Titel trägt zwei Doppelpunkte, auch wenn der Vorgang selbst einen hat',()=>{
  const l=['LPH2','LPH3','LPH5'].flatMap(ph=>['2027-01-04','2027-01-08','2027-02-05','2027-03-01'].flatMap(heute=>pruefe({heute,plaene:[plan(ph)],karten:[],angaben:{}}))).filter(x=>x.schluessel.startsWith('entscheidet:')).map(x=>x.titel);
  assert.ok(l.some(t=>/^Projektstart: Auftrag bestätigt, bis Montag, 11\.01\.2027$/.test(t)),l.join(' | '));assert.ok(l.some(t=>/[^:]: bis /.test(t)));assert.deepEqual(l.filter(t=>(t.match(/:/g)||[]).length>1),[]);
});
test('Ohne Projektleitung: eine Frage, bis jemand eingetragen ist; ist nichts bekannt, keine',()=>{
  const an=leitung=>C.pruefe({heute:'2027-02-05',plaene:[],karten:[],listen:[],angaben:[],...(leitung===undefined?{}:{leitung})}).filter(x=>x.schluessel==='beginn:leitung');
  assert.equal(an('').length,1);assert.deepEqual(an('')[0].antworten,[['leitung','Projektleitung eintragen …']]);assert.equal(an('u1').length,0);assert.equal(an(undefined).length,0,'nicht gelesen ist nicht dasselbe wie leer');
  assert.ok(C.REGEL.test('beginn:leitung'),'die Regel räumt ihre Frage selbst auf');
});
test('Vergangenes ohne Stand: viele werden eine Frage, wenige je eine; erledigte Karten zählen als Stand',()=>{
  const p=plan('LPH5'),r=pruefe({heute:'2027-03-15',plaene:[p],karten:[],angaben:{}});assert.equal(r.filter(x=>/^(stand|geschehen):/.test(x.schluessel)).length,1);
  const vorbei=p.state.tasks.filter(t=>t.end<'2027-03-15');assert.equal(r.find(x=>x.schluessel.startsWith('stand:')).bezug.vorgaenge.length,vorbei.length);
  const karten=vorbei.map(t=>({id:'k'+t.id,title:t.name,due_date:t.end,completed_at:'2027-03-01',metadata:{office_planner:{terminplan:{instance_id:p.id,executes:[t.id]}}}}));
  assert.ok(!pruefe({heute:'2027-03-15',plaene:[p],karten,angaben:{}}).some(x=>/^(stand|geschehen):/.test(x.schluessel)),'alle Karten eines Vorgangs erledigt: danach fragt niemand');
});
test('Ein Entwurf und ein leerer Plan fragen nichts; der Bauzeitenplan fragt nur nach seinem Stand',()=>{
  const e=plan('LPH2');e.state.project.entwurf=true;assert.deepEqual(pruefe({heute:'2027-02-05',plaene:[e,{id:'x',phase:'LPH3',state:{tasks:[]}}],karten:[],angaben:{}}),[]);
  const b={...plan('LPH5','','b'),phase:'LPH8'};assert.ok(pruefe({heute:'2027-03-15',plaene:[b],karten:[],angaben:{}}).every(x=>/^(stand|geschehen):/.test(x.schluessel)));
});
test('Zusage und Plan widersprechen sich; Kosten über der Vorgabe nur bei bekannter Basis',()=>{
  const p=plan('LPH2',{zieltermin:'2027-03-19'}),r=pruefe({heute:'2027-01-20',plaene:[p],karten:[],angaben:{termine:{wert:{zugesagt:'2027-03-12'}},kostenvorgabe:{wert:{betrag:1190000,basis:'brutto'}}},kosten:{summe:1100000,basis:'netto'}});
  assert.match(r.find(x=>x.schluessel.startsWith('zusage:')).titel,/Zugesagt ist der 12\.03\.2027, im Terminplan steht der 19\.03\.2027/);assert.match(r.find(x=>x.schluessel.startsWith('kosten:')).titel,/10 % über der Vorgabe/);
  assert.ok(!pruefe({heute:'2027-01-20',plaene:[],karten:[],angaben:{kostenvorgabe:{wert:{betrag:1000000}}},kosten:{summe:2000000,basis:'netto'}}).length,'netto oder brutto offen: kein Vergleich');
});
test('Listen: Entscheidungen mit Frist, Beiträge der Fachplaner je Termin eine Frage, auch mit Meilensteincode',()=>{
  const p=plan('LPH3'),m3=p.state.tasks.find(t=>/^M03 ·/.test(t.name)).start,heute=new Date(Date.parse(m3+'T12:00:00Z')+5*864e5).toISOString().slice(0,10);
  const r=pruefe({heute,plaene:[p],karten:[],angaben:{},listen:{entscheidungsliste:[{id:'e1',nr:3,daten:{thema:'Fassade',frage:'Holz oder Putz?',bis:'2027-01-20',status:'vorgelegt'}},{id:'e2',nr:4,daten:{thema:'Dach',bis:'2027-01-20',status:'entschieden'}}],
    eingang:[{id:'g1',daten:{disziplin:'Tragwerk',erwartet01:'M03'}},{id:'g2',daten:{disziplin:'HLS',erwartet01:'M03'}},{id:'g3',daten:{disziplin:'Elektro',erwartet01:'M03',eingang01:'2027-02-20'}}]}});
  const e=r.filter(x=>x.schluessel.startsWith('entscheidung:'));assert.equal(e.length,1);assert.match(e[0].titel,/Fassade: seit \d+ Tagen offen/);
  const g=r.filter(x=>x.schluessel.startsWith('eingang:'));assert.equal(g.length,1);assert.match(g[0].text,/Tragwerk und HLS stehen/);
  // Der zweite, abgestimmte Beitrag zählt genauso; sind zwei Tage offen, stehen beide in einer Frage. Ein unvollständiger erster wartet noch auf den Rest.
  const m7=p.state.tasks.find(t=>/^M07 ·/.test(t.name)).start,nach=new Date(Date.parse(m7+'T12:00:00Z')+2*864e5).toISOString().slice(0,10),x=pruefe({heute:nach,plaene:[p],karten:[],angaben:{},listen:{eingang:[{id:'g1',daten:{disziplin:'HLS',erwartet01:'M03',eingang01:m3,erwartet_end:'M07'}},{id:'g2',daten:{disziplin:'TWP',erwartet01:'M03',erwartet_end:'M07'}},{id:'g3',daten:{disziplin:'ELT',erwartet01:'M03',eingang01:m3,vollstaendig:'nein',erwartet_end:'M07'}}]}}).filter(x=>x.schluessel.startsWith('eingang:')),de=i=>i.split('-').reverse().join('.');
  assert.equal(x.length,1);assert.equal(x[0].titel,'Sind die Beiträge der Fachplaner da?');assert.ok(x[0].text.startsWith('TWP (zum '+de(m3)+') und HLS (zum '+de(m7)+') stehen in der Liste «Eingang» noch ohne Datum.'),x[0].text);
});
// Tag für Tag durch ganze Projekte (23.12.2026): So fiel auf, was einzeln richtig aussah und nacheinander gelesen keinen Sinn ergab.
test('Tag für Tag: keine Frage nach etwas, das der Plan schon weiß; die Leitidee nur vor dem Entwurf; gewartet wird auf andere, nicht auf uns',()=>{
  for(const [phase,opt] of [['LPH2',{}],['LPH3',{}],['LPH3',{fachplanerAlreadyCommissioned:true}],['LPH5',{}]])for(const fleissig of [true,false]){
    const p=plan(phase,opt),pruefungen=[],gesehen=new Map(),ende=p.state.tasks.map(t=>t.end).sort().at(-1);
    for(const d=new Date('2027-01-11T12:00:00Z');d.toISOString().slice(0,10)<=ende;d.setUTCDate(d.getUTCDate()+1)){
      const heute=d.toISOString().slice(0,10);if([0,6].includes(d.getUTCDay()))continue;
      const heutig={...p,state:{...p.state,tasks:p.state.tasks.map(t=>fleissig&&t.end<heute?{...t,status:'Abgeschlossen',actualEnd:t.end}:t)}},l=pruefe({heute,plaene:[heutig],karten:[],listen:{},angaben:{},leitidee:{satz:'Ein Haus am Hang.',saetze:[],pruefungen}});
      assert.ok(l.filter(x=>x.schluessel.startsWith('wartet:')).length<=2,phase+' '+heute+': eine für die Fachplaner, eine für alle anderen');
      for(const x of l){if(gesehen.has(x.schluessel))continue;gesehen.set(x.schluessel,{...x,heute});if(x.schluessel.startsWith('leitidee:'))pruefungen.unshift({bezug:x.bezug,created_at:heute+'T08:00:00Z'})}
    }
    const alle=[...gesehen.values()],texte=alle.map(x=>[x.titel,x.text,x.warum].join(' | '));
    for(const t of texte){assert.doesNotMatch(t,/undefined|NaN|null|\.\.|\bAlle 1 /);assert.doesNotMatch(t,/bereits erfolgt/)}
    const idee=alle.filter(x=>x.schluessel.startsWith('leitidee:'));assert.ok(idee.length>=2&&idee.length<=4,phase+': '+idee.length);for(const x of idee){assert.doesNotMatch(x.warum,/Projektauftakt|Kick-off|Fachplaner|Planungsgrundlagen|[Ii]ntern/);assert.match(x.warum,/^Einmal hinsehen vor «.+» am \d\d\.\d\d\.\d{4}\.$/)}
    const wartet=alle.filter(x=>x.schluessel.startsWith('wartet:'));assert.ok(wartet.length,phase);
    for(const x of wartet){assert.doesNotMatch(x.titel,/ARC|Projektteam|Reserve/);if(!x.bezug.vorgang)continue;const t=p.state.tasks.find(t=>t.id===x.bezug.vorgang),dauer=C.arbeitstage(t.start,t.end)+1;assert.ok(dauer<3||C.arbeitstage(t.start,x.heute)>=dauer/2-1,'nicht schon am ersten Tag: '+x.titel+' am '+x.heute)}
  }
});
test('Kennt das Office die Fachplaner eines laufenden Projekts nicht, fragt es einmal danach; in LPH 1 und 2 und wenn eine Liste sie nennt, nicht',()=>{
  const frage=(phase,o={})=>pruefe({heute:'2027-01-20',plaene:[plan(phase)],karten:[],listen:{},angaben:{},...o}).filter(x=>x.schluessel==='angabe:fachplaner');
  assert.equal(frage('LPH5').length,1);assert.deepEqual([frage('LPH3')[0].titel,frage('LPH3')[0].antworten],['Welche Fachplaner gibt es schon?',[['angabe','Eintragen']]]);assert.equal(frage('LPH2').length,0);assert.equal(A.FRAGE.get('fachplaner').titel,frage('LPH3')[0].titel,'dieselbe Frage wie beim Projektbeginn');
  for(const o of [{angaben:{fachplaner:{wert:{VER:'beauftragt'}}}},{listen:{fachplanerbedarf:[{id:'f1',daten:{kuerzel:'TWP',beauftragt:'ja'}}]}},{listen:{eingang:[{id:'g1',daten:{disziplin:'TWP',buero:'JB'}}]}},{plaene:[]}])assert.equal(frage('LPH5',o).length,0,JSON.stringify(o));
  assert.equal(frage('LPH5',{listen:{fachplanerbedarf:[{id:'f1',daten:{kuerzel:'TWP',beauftragt:''}}]}}).length,1,'die leere Vorlage nennt niemanden');
});
test('Warten: Was mehrere Fachplaner schulden, steht in einer Karte, auch mit verschiedenen Tagen; «sofern beauftragt» zählt nur, wer dabei ist',()=>{
  const p=plan('LPH3'),brs=p.state.tasks.find(t=>/^BRS · Fachplanungsbeitrag/.test(t.name)),bph=p.state.tasks.find(t=>/^BPH · Fachplanungsbeitrag/.test(t.name)),warte=(o={},heute=brs.end)=>pruefe({heute,plaene:[p],karten:[],listen:{},angaben:{},...o}).filter(x=>x.schluessel.startsWith('wartet:'));
  assert.equal(bph.end,brs.end);assert.match(warte()[0].titel,/^Wartet auf die Beiträge von TWP, HLS, ELT, BPH und BRS bis \d\d\.\d\d\.\d{4}$/,'ohne Angaben alle');assert.equal(warte()[0].text,'Der Tag ist heute.');assert.deepEqual(warte()[0].antworten,[['austausch','Zum Austausch']]);
  assert.match(warte({angaben:{fachplaner:{wert:{TWP:'beauftragt',HLS:'beauftragt',ELT:'beauftragt',BPH:'spaeter',BRS:'nicht'}}}})[0].titel,/von TWP, HLS, ELT und BPH bis /);
  assert.match(warte({listen:{eingang:['TWP','HLS'].map((disziplin,i)=>({id:'g'+i,daten:{disziplin}}))}})[0].titel,/von TWP und HLS bis /,'die Liste sagt, wer dabei ist');
  const spaeter=pruefe({heute:brs.end,plaene:[{...p,state:{...p.state,tasks:p.state.tasks.map(t=>/^(HLS|ELT) · Fachplanungsbeitrag/.test(t.name)?{...t,end:p.state.tasks.find(x=>x.start>brs.end&&x.type!=='milestone').start}:t)}}],karten:[],listen:{},angaben:{}}).find(x=>/:fachplaner:/.test(x.schluessel));assert.match(spaeter.titel,/^Wartet auf die Beiträge von TWP, BPH und BRS bis [\d.]+; HLS und ELT bis [\d.]+$/);assert.equal(spaeter.text,'Der erste Tag ist heute.');
  // Allein: mit der Sache, ohne das Kürzel doppelt und ohne «sofern beauftragt», wenn es feststeht.
  const nur=n=>({...p,state:{...p.state,tasks:p.state.tasks.map(t=>t.end<=brs.end&&t.id!==n?{...t,status:'Abgeschlossen'}:t)}}),eine=(n,o={})=>pruefe({heute:brs.end,plaene:[nur(n)],karten:[],listen:{},angaben:{},...o}).find(x=>x.schluessel.startsWith('wartet:'));
  assert.match(eine(brs.id,{angaben:{fachplaner:{wert:{BRS:'beauftragt'}}}}).titel,/^Wartet auf BRS: «Fachplanungsbeitrag Arbeitsstand 01» bis /);assert.match(eine(brs.id).titel,/\(sofern beauftragt\)/);assert.equal(eine(brs.id,{angaben:{fachplaner:{wert:{BRS:'nicht'}}}}),undefined);
});
test('Leitidee: in den fünf Arbeitstagen vor einer Abgabe einmal fragen, nie urteilen; ohne Leitidee einmal nach ihr',()=>{
  const p=plan('LPH2'),ziel=p.state.tasks.find(t=>t.id==='m06').start,vor=n=>{const d=new Date(ziel+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-n);return d.toISOString().slice(0,10)},l={satz:'Zur Straße verschlossen, zum See ganz offen.',saetze:[{id:'s1',text:'Kein Zimmer liegt ohne Blick auf den See.'}],pruefungen:[]};
  const frage=(heute,leitidee)=>C.pruefe({heute,plaene:[p],karten:[],listen:{},angaben:{},leitidee},{planung}).filter(x=>x.schluessel.startsWith('leitidee:'));
  assert.equal(frage(vor(14),l).length,0,'zu früh');const f=frage(vor(2),l);assert.equal(f.length,1);assert.equal(f[0].text,'«Zur Straße verschlossen, zum See ganz offen.»');assert.equal(f[0].bezug.vorgang,'m06');assert.ok(!/schlecht|verloren|falsch|fehl/i.test(JSON.stringify(f)));
  assert.equal(frage(vor(2),{...l,pruefungen:[{bezug:{terminplan:p.id,vorgang:'m06'}}]}).length,0,'für diese Abgabe schon beantwortet');assert.equal(frage(vor(2),{...l,pruefungen:[{bezug:{terminplan:p.id,vorgang:'m03'}}]}).length,1);assert.equal(frage(vor(2),{...l,pruefungen:[{bezug:{terminplan:p.id,vorgang:'m03'},created_at:vor(9)+'T09:00:00Z'}]}).length,0,'vor einer Woche erst hingesehen');assert.equal(frage(vor(2),{...l,pruefungen:[{bezug:{terminplan:p.id,vorgang:'m03'},created_at:vor(24)+'T09:00:00Z'}]}).length,1);
  assert.equal(frage(vor(2),{satz:'',saetze:[],pruefungen:[]})[0].schluessel,'leitidee:fehlt');assert.equal(frage(p.state.project.start,{satz:'',saetze:[],pruefungen:[]}).length,0,'am ersten Tag noch nicht');assert.equal(frage(vor(2),undefined).length,0,'nicht geladen: nichts sagen');
  assert.ok(C.REGEL.test('leitidee:fehlt'));
});
test('Früh zu klären: nach Phase und Projekt; beauftragte Fachplaner beantworten sie',()=>{
  const v=(phase,angaben={})=>C.voraus({plaene:[plan(phase)],angaben,heute:'2027-01-20'}).map(x=>x.bezug.voraus);
  assert.ok(v('LPH2').includes('vermessung')&&!v('LPH2').includes('netzanschluss'));assert.ok(v('LPH5').includes('netzanschluss'));assert.ok(!v('LPH2',{fachplaner:{wert:{VER:'beauftragt'}}}).includes('vermessung'));
  assert.ok(!v('LPH2').includes('schadstoffe'));assert.ok(v('LPH2',{aufgabe:{wert:{massnahme:'umbau'}}}).includes('schadstoffe'));
});
test('Zusammenführen: Beantwortetes kommt nicht wieder, Aufgeschobenes am Tag, gespeicherte Regeln ohne Anlass nicht',()=>{
  const live=[{schluessel:'abgabe:1',gewicht:90,titel:'a'},{schluessel:'stand:1',gewicht:80,titel:'b'}],g=[{id:'1',schluessel:'abgabe:1',status:'beantwortet',antwort_quelle:'person'},{id:'2',schluessel:'stand:1',status:'spaeter',spaeter_bis:'2027-02-10'},{id:'3',schluessel:'angabe:ort',status:'offen',gewicht:70,bezug:{}},{id:'4',schluessel:'wartet:9',status:'offen',gewicht:99,bezug:{}}];
  assert.deepEqual(C.zusammen(live,g,'2027-02-05').map(x=>x.schluessel),['angabe:ort']);assert.deepEqual(C.zusammen(live,g,'2027-02-10').map(x=>x.schluessel),['stand:1','angabe:ort']);
});

// ---------- Festlegen ----------
test('Festlegen: Fassung mit Basisplan; eine Terminänderung ist gesperrt, Stand und Text nicht; neue Fassung und Verwerfen',()=>{
  const s0=plan('LPH2').state,s1=F.festlegen(s0,{heute:'2027-01-12',abgestimmt:['TWP']},planung);assert.equal(F.stand(s1),'festgelegt');assert.equal(s1.project.baselines.length,1);assert.equal(s1.project.freigabe.verlauf.length,1);
  const anders=structuredClone(s1);anders.tasks[3].end='2027-02-26';assert.ok(F.gesperrt(s1,anders));const stand=structuredClone(s1);Object.assign(stand.tasks[3],{status:'Abgeschlossen',actualEnd:'2027-01-20',name:'Neuer Text'});assert.ok(!F.gesperrt(s1,stand));
  assert.ok(!F.gesperrt(s0,{...structuredClone(s0),tasks:[]}),'ein Vorschlag ist frei');
  const s2=F.neueFassung(s1,{heute:'2027-02-01',grund:'Genehmigung später'});const s3=structuredClone(s2);const m=s3.tasks.find(t=>t.id==='m06');m.start=m.end='2027-03-30';assert.ok(!F.gesperrt(s2,s3));assert.deepEqual(F.abweichungen(s3).map(x=>[x.id,x.auf]),[['m06','2027-03-30']]);
  assert.equal(F.termine(F.verwerfen(s3,planung)),F.termine(s1));const s4=F.festlegen(s3,{heute:'2027-02-02'},planung);assert.equal(s4.project.freigabe.fassung,2);assert.equal(s4.project.freigabe.verlauf[1].grund,'Genehmigung später');
  assert.ok(!F.betrifft({project:{phase:'LPH8',planArt:'bauzeitenplan'}}));
});

// ---------- Server ----------
function datenbank(db){const window={__db0:db},c=vm.createContext({window,setTimeout,Date,JSON,Set,Math,String,Object,Promise,console});vm.runInContext(read('tests/browser/fixtures/fake-supabase-db.js'),c);return {sb:window.supabase.createClient(),db:window.__db}}
const P1={id:'p1',number:'2701',name:'Haus am Hang',status:'aktiv'},P2={id:'p2',number:'2702',name:'Hof am See',status:'aktiv'};
const grund=(o={})=>({office_projects:[P1,P2],office_terminplan_templates:vorlagen.map(t=>({...t,is_active:true})),office_terminplan_instances:[{...plan('LPH2'),project_id:'p1'}],isabella_tasks:[],office_projektdokumente:[],office_projektdokument_zeilen:[],office_projekt_angaben:[],office_projekt_fragen:[],office_abgleich_hinweise:[],office_leitideen:[],office_leitidee_pruefungen:[],office_besprechungen:[],
  office_muster_erkenntnisse:[],office_wissen_beitraege:[],minds_work_source_segments:[],minds_work_files:[{id:'f1',name:'Vertrag.pdf'},{id:'f2',name:'Angebot Elektro.pdf'}],minds_work_source_text_receipts:[],...o});
const lauf=(d,rufe,o={})=>S.checkLauf({sb:d.sb,C,A,planung,rufe,heute:'2027-01-20',jetzt:'2027-01-20T04:10:00Z',...o.c},o);

test('Entscheidungen vom selben Tag stehen in einer Karte; ein genauer Hinweis ersetzt die allgemeine Frage',()=>{
  const z=(id,thema,bis,status='vorbereitet')=>({id,daten:{thema,frage:thema+'?',bis,status}}),r=C.pruefe({heute:'2027-01-20',plaene:[],karten:[],angaben:{},listen:{entscheidungsliste:[z('a','Terrazzo','2027-01-10'),z('b','Eiche','2027-01-10'),z('c','Linoleum','2027-01-10'),z('d','Feinsteinzeug','2027-01-10'),z('e','Estrich','2027-01-10'),z('f','Fassade','2027-01-25'),z('g','Dach','2027-01-10','entschieden')]}}).filter(x=>x.schluessel.startsWith('entscheidung:'));
  assert.deepEqual(r.map(x=>x.schluessel),['entscheidung:am:2027-01-10','entscheidung:f:2027-01-25']);assert.equal(r[0].titel,'5 Entscheidungen sind seit 10 Tagen offen');assert.equal(r[0].text,'Terrazzo, Eiche, Linoleum, Feinsteinzeug und 1 weitere.');assert.equal(r[1].titel,'Fassade: bis 25.01.2027');
  const v={id:'v',schluessel:'voraus:netzanschluss',status:'offen',gewicht:68,bezug:{voraus:'netzanschluss'}},l={id:'l',schluessel:'lang:LPH8:v_HA:189',status:'offen',gewicht:84,bezug:{vorgang:'v_HA',antworten:[]}};
  assert.deepEqual(C.zusammen([],[v],'2027-01-20').map(x=>x.id),['v']);assert.deepEqual(C.zusammen([],[v,l],'2027-01-20').map(x=>x.id),['l']);assert.deepEqual(C.zusammen([],[v,{...l,status:'beantwortet',antwort_quelle:'person'}],'2027-01-20').map(x=>x.id),[]);
});
test('Server: die Kopien der Kerne sind gleich; der Zeitplan und die Mitteilung stehen in der Migration',()=>{
  for(const f of ['projekt-check-kern.js','projektangaben-kern.js','terminplan-planning.js','vergabe.js','kosten-entscheidungen.js'])assert.equal(read('supabase/functions/office-projekt-check/'+f),read(f),f);
  const m=read('supabase/migrations/20261222160000_office_projekt_check_zeitplan.sql').replace(/--.*$/gm,'');assert.ok(!/\b(drop|truncate|delete\s+from)\b/i.test(m));assert.match(m,/office_projekt_check_eilig_v1', '\*\/10 5-18/);assert.match(read('supabase/config.toml'),/\[functions\.office-projekt-check\]\nverify_jwt = false/);
  assert.equal(webZiel({ziel:'work',quelle_id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'}),'./#section=work&projekt=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa&braucht=sie');
});
test('Server: eine offene Frage beantwortet sich aus dem Vertrag, mit Zitat und Seite; die Angabe ist belegt',async()=>{
  const d=datenbank(grund({office_projekt_fragen:[{id:'q1',project_id:'p1',schluessel:'angabe:kostenvorgabe',art:'frage',titel:'Welche Kostenvorgabe gibt es?',gewicht:85,bezug:{angabe:'kostenvorgabe'},status:'offen',geprueft_am:null}],
    minds_work_source_segments:[{id:'s1',project_id:'p1',file_id:'f1',locator:{page:2},content:'§ 4 Die Baukosten sollen 1,2 Mio. € brutto für das Bauwerk (KG 300 und 400) nicht überschreiten.',created_at:'2027-01-19T10:00:00Z'}]}));
  let eingabe='';const r=await lauf(d,async a=>{if(a.aufgabe!=='antworten')return {funde:[]};eingabe=a.eingabe;const nr=eingabe.split('\n').findIndex(z=>/Kostenvorgabe/.test(z))-eingabe.split('\n').findIndex(z=>/^Offene Fragen/.test(z));
    return {antworten:[{frage:nr,beantwortet:true,antwort:'1,2 Mio. € brutto',stelle:1,zitat:'Die Baukosten sollen 1,2 Mio. € brutto für das Bauwerk (KG 300 und 400) nicht überschreiten',werte:{betrag:1200000,basis:'brutto',umfang:'300_400',fachplaner:[],beauftragt:[]}}]}});
  assert.deepEqual(r.fehler,[]);assert.match(eingabe,/quelle="Vertrag\.pdf, Seite 2"/);
  const q=d.db.office_projekt_fragen.find(f=>f.schluessel==='angabe:kostenvorgabe');assert.deepEqual([q.status,q.antwort,q.antwort_quelle,q.belege[0].name,q.belege[0].stelle],['beantwortet','1.200.000 € brutto, nur Bauwerk (KG 300 und 400)','dokument','Vertrag.pdf','Seite 2']);
  const a=d.db.office_projekt_angaben.find(a=>a.schluessel==='kostenvorgabe');assert.deepEqual([a.wert.betrag,a.stand,a.fundstelle],[1200000,'belegt','Vertrag.pdf, Seite 2']);
});
test('Server: ohne wörtliches Zitat, mit falschem Wert oder schon abgelehnt zählt nichts; Privates liest er nicht',async()=>{
  const f=[{schluessel:'angabe:ort',bezug:{angabe:'ort'}},{schluessel:'angabe:kostenvorgabe',bezug:{angabe:'kostenvorgabe',abgelehnt:['900.000 € (netto oder brutto offen)']}},{schluessel:'voraus:vermessung',bezug:{}}],p=[{text:'Das Grundstück liegt in Musterstadt, Seestraße 1. Budget 900.000 Euro.',name:'x',art:'dokument'}];
  const w=o=>({fachplaner:[],beauftragt:[],...o}),j=(frage,zitat,werte,antwort='x')=>({antworten:[{frage,beantwortet:true,antwort,stelle:1,zitat,werte:w(werte)}]});
  assert.equal(S.pruefeAntworten(j(1,'Das Grundstück liegt in München',{adresse:'München'}),f,p,A).length,0);assert.equal(S.pruefeAntworten(j(1,'Das Grundstück liegt in Musterstadt, Seestraße 1',{adresse:'Seestraße 1, Musterstadt'}),f,p,A)[0].antwort,'Seestraße 1, Musterstadt');
  assert.equal(S.pruefeAntworten(j(2,'Budget 900.000 Euro',{betrag:900000}),f,p,A).length,0,'schon einmal «Stimmt nicht»');assert.equal(S.pruefeAntworten(j(1,'Das Grundstück liegt in Musterstadt',{land:'Bayern'}),f,p,A).length,0,'unbekannter Schlüssel');assert.equal(S.pruefeAntworten(j(9,'Das Grundstück liegt',{}),f,p,A).length,0);
  assert.deepEqual(S.wertAus('fachplaner',{fachplaner:[{kuerzel:'TWP',stand:'beauftragt'},{kuerzel:'XX',stand:'beauftragt'}]},A),{TWP:'beauftragt'});assert.equal(S.wertAus('kostenvorgabe',{betrag:5,basis:'netto'},A),null);
  // «netto oder brutto?» ist erst mit genau dieser Antwort beantwortet; ein Betrag allein genügt nicht.
  const b=[{schluessel:'angabe:kostenvorgabe:basis',bezug:{angabe:'kostenvorgabe'}},{schluessel:'angabe:kostenvorgabe:umfang',bezug:{angabe:'kostenvorgabe'}}];
  assert.equal(S.pruefeAntworten(j(1,'Budget 900.000 Euro',{betrag:900000}),b,p,A).length,0);assert.equal(S.pruefeAntworten(j(1,'Budget 900.000 Euro',{basis:'brutto'}),b,p,A)[0].antwort,'brutto');assert.equal(S.pruefeAntworten(j(2,'Budget 900.000 Euro',{basis:'brutto'}),b,p,A).length,0);
});
test('Server: neue Fragen «früh zu klären» erst nach dem Blick in die Unterlagen; ein zweiter Lauf ohne Neues ruft kein Modell',async()=>{
  const d=datenbank(grund());let rufe=0;const r=await lauf(d,async()=>{rufe++;return null});assert.deepEqual(r.fehler,[]);assert.equal(rufe,0,'ohne Textstellen kein Aufruf');
  const v=d.db.office_projekt_fragen.filter(f=>f.schluessel.startsWith('voraus:'));assert.ok(v.length>=3&&v.every(f=>f.status==='offen'&&f.geprueft_am&&f.project_id==='p1'));
  assert.ok(!d.db.office_projekt_fragen.some(f=>f.schluessel.startsWith('angabe:')),'laufende Projekte: das Office sucht still, es fragt nicht nach allem');
  const n=d.db.office_projekt_fragen.length;await lauf(d,async()=>{rufe++;return null});assert.equal(d.db.office_projekt_fragen.length,n);assert.equal(rufe,0);
});
test('Server: Regeln schreiben, was gilt, und räumen auf, was vorbei ist; eine Antwort bleibt',async()=>{
  const d=datenbank(grund({office_projekt_fragen:[{id:'q1',project_id:'p1',schluessel:'wartet:alt',art:'hinweis',titel:'alt',gewicht:60,bezug:{},status:'offen'},{id:'q2',project_id:'p1',schluessel:'beginn:terminplan:plan-LPH2',art:'frage',titel:'x',gewicht:96,bezug:{},status:'nicht_noetig',antwort_quelle:'person'}]}));
  await lauf(d,async()=>null);assert.equal(d.db.office_projekt_fragen.find(f=>f.id==='q1').status,'erledigt');assert.equal(d.db.office_projekt_fragen.find(f=>f.id==='q2').status,'nicht_noetig');assert.ok(d.db.office_projekt_fragen.some(f=>f.quelle==='system'&&f.status==='offen'));
});
test('Server: neun Monate beim Versorger werden Erkenntnis im Muster, Frage und Chat-Hinweis im anderen Projekt; das Muster bleibt',async()=>{
  const m=S.musterVorgaenge(vorlagen).find(x=>x.phase==='LPH8'&&/Hausanschl|Netzanschluss|Anschl/i.test(x.name))||S.musterVorgaenge(vorlagen).find(x=>x.phase==='LPH8');
  const st=structuredClone(muster('LPH8').state),v=st.tasks.find(t=>t.id===m.id);v.start='2027-06-01';v.end='2027-08-24';v.durationAT=60;
  const d=datenbank(grund({office_terminplan_instances:[{id:'bz2',project_id:'p2',phase:'LPH8',is_archived:false,created_at:'2027-01-01',updated_at:'2027-01-01',state:{...st,project:{...st.project,entwurf:true}}}],
    minds_work_source_segments:[{id:'s9',project_id:'p1',file_id:'f2',locator:{page:1},content:'Hinweis: Für einen neuen Stromanschluss nennt der Netzbetreiber derzeit rund neun Monate Wartezeit.',created_at:'2027-01-19T10:00:00Z'}]}));
  const vorher=JSON.stringify(d.db.office_terminplan_templates),rufe=async a=>a.aufgabe==='dauern'?{funde:[{vorgang:m.key,stelle:1,zitat:'nennt der Netzbetreiber derzeit rund neun Monate Wartezeit',nennt:'versorger',dauer_text:'neun Monate',arbeitstage:189,satz:'Der Netzbetreiber nennt für einen neuen Stromanschluss rund neun Monate.'}]}:{antworten:[]};
  const r=await lauf(d,rufe);assert.deepEqual(r.fehler,[]);
  const e=d.db.office_muster_erkenntnisse;assert.equal(e.length,1);assert.match(e[0].befund,/neun Monate/);assert.equal(e[0].status??'offen','offen');assert.equal(JSON.stringify(d.db.office_terminplan_templates),vorher,'das Muster ändert sich nie von selbst');
  const f=d.db.office_projekt_fragen.find(f=>f.schluessel.startsWith('dauer:'));assert.equal(f.project_id,'p2');assert.match(f.text,/In 2701 Haus am Hang: .*neun Monate.*Hier sind 60 Arbeitstage angenommen, ab 01\.06\.2027/);
  const h=d.db.office_abgleich_hinweise;assert.equal(h.length,1);assert.match(h[0].schluessel,/^[0-9a-f]{40}$/);assert.equal(h[0].project_id,'p2');
  // Das Projekt, in dem es steht, hat noch keinen Terminplan für den Bau: es fragt trotzdem, und aus der Antwort wird eine Aufgabe.
  const l=d.db.office_projekt_fragen.find(f=>f.schluessel.startsWith('lang:'));assert.equal(l.project_id,'p1');assert.match(l.text,/neun Monate\. Das Muster rechnet mit \d+ Arbeitstagen\. Im Terminplan dieses Projekts steht dafür noch nichts/);assert.match(l.bezug.aufgabe,/: früh anfragen$/);assert.equal(l.bezug.antworten[0][0],'niemand');
  await lauf(d,rufe);assert.equal(d.db.office_muster_erkenntnisse.length,1);assert.equal(d.db.office_abgleich_hinweise.length,1);assert.equal(l.status,'offen');
  d.db.office_terminplan_instances.push({id:'bz1',project_id:'p1',phase:'LPH8',is_archived:false,created_at:'2027-01-01',updated_at:'2027-01-01',state:structuredClone(st)});await lauf(d,rufe);assert.equal(l.status,'erledigt','sobald der Vorgang im Terminplan steht, übernimmt der Hinweis dort');
  // Beantwortet: der Hinweis im Chat endet.
  f.status='beantwortet';d.db.office_abgleich_hinweise[0].status='offen';await lauf(d,rufe);assert.equal(d.db.office_abgleich_hinweise[0].status,'erledigt');
});
test('Server: Probe schreibt nichts; eilig nur bei neuem Text; ohne KI laufen die Regeln',async()=>{
  const d=datenbank(grund()),vor=JSON.stringify(d.db);const r=await lauf(d,async()=>null,{c:{probe:true}});assert.equal(JSON.stringify(d.db),vor);assert.ok(r.projekte[0].neu>0);
  assert.equal((await lauf(d,async()=>null,{eilig:true})).projekte.length,0);d.db.minds_work_source_text_receipts.push({project_id:'p1',created_at:'2027-01-20T03:00:00Z'});assert.equal((await lauf(d,async()=>null,{eilig:true})).projekte.length,1);
});
test('Server: findet das Modell nichts, fragt es erst bei neuem Text wieder; dann liest es nur das Neue',async()=>{
  const d=datenbank(grund({office_terminplan_instances:[],minds_work_source_segments:[{id:'s1',project_id:'p1',file_id:'f1',locator:{page:1},content:'Das Bauvorhaben liegt am Hang. Die Lieferzeit der Fenster beträgt zwölf Wochen.',created_at:'2027-01-19T10:00:00Z'}],minds_work_source_text_receipts:[{project_id:'p1',created_at:'2027-01-19T10:00:00Z'}]}));
  const texte=[],rufe=async a=>{texte.push(a.eingabe);return a.aufgabe==='dauern'?{funde:[]}:{antworten:[]}},um=jetzt=>lauf(d,rufe,{eilig:true,c:{jetzt}});
  assert.deepEqual((await um('2027-01-20T08:00:00Z')).fehler,[]);assert.ok(texte.length>=1);const n=texte.length;
  const m=d.db.office_projekt_fragen.filter(f=>f.schluessel===S.MERKER);assert.equal(m.length,1);assert.equal(m[0].status,'erledigt','der Merker ist keine Frage');
  assert.equal(C.zusammen([],d.db.office_projekt_fragen.filter(f=>f.schluessel===S.MERKER),'2027-01-20').length,0);
  assert.equal((await um('2027-01-20T08:10:00Z')).projekte.length,0);assert.equal(texte.length,n);
  d.db.minds_work_source_segments.push({id:'s2',project_id:'p1',file_id:'f2',locator:{page:1},content:'Flurstück 12, Gemarkung Musterstadt. Wartezeit offen.',created_at:'2027-01-20T09:00:00Z'});d.db.minds_work_source_text_receipts.push({project_id:'p1',created_at:'2027-01-20T09:00:00Z'});
  await um('2027-01-20T09:10:00Z');assert.ok(texte.length>n);for(const t of texte.slice(n)){assert.match(t,/Gemarkung Musterstadt/);assert.ok(!/am Hang\. Die Lieferzeit/.test(t),'schon gelesen')}
});
test('Server: antwortet OpenAI nicht, laufen die Regeln, der Rest wartet eine Stunde; Admins erfahren es einmal am Tag; danach wird alles nachgeholt',async()=>{
  const d=datenbank(grund({office_members:[{user_id:'a1',role:'admin',is_active:true},{user_id:'m1',role:'member',is_active:true},{user_id:'a2',role:'admin',is_active:false}],office_push_nachrichten:[],
    minds_work_source_segments:[{id:'s1',project_id:'p1',file_id:'f1',locator:{page:1},content:'Das Bauvorhaben liegt am Hang. Die Lieferzeit der Fenster beträgt zwölf Wochen.',created_at:'2027-01-19T10:00:00Z'}],minds_work_source_text_receipts:[{project_id:'p1',created_at:'2027-01-19T10:00:00Z'}]}));
  let rufe=0;const aus=async()=>{rufe++;throw new Error('modell_429 insufficient_quota')},um=(jetzt,f=aus,o={eilig:true})=>lauf(d,f,{...o,c:{jetzt}});
  const nacht=await um('2027-01-20T04:10:00Z',aus,{});assert.equal(nacht.fehler[0].fehler,'modell_429 insufficient_quota');assert.equal(d.db.office_push_nachrichten.length,0,'nachts keine Mitteilung');
  assert.ok(d.db.office_projekt_fragen.some(f=>f.quelle==='system'&&f.status==='offen'),'die Regeln brauchen kein Modell');
  const n=rufe;assert.equal((await um('2027-01-20T04:40:00Z')).projekte.length,0);assert.equal(rufe,n,'eine Stunde Pause');
  await um('2027-01-20T05:10:00Z');assert.ok(rufe>n);await um('2027-01-20T06:20:00Z');
  assert.deepEqual(d.db.office_push_nachrichten.map(x=>x.user_id),['a1']);assert.match(d.db.office_push_nachrichten[0].text,/Guthaben oder das Monatslimit aufgebraucht/);
  const texte=[];const r=await um('2027-01-20T07:20:00Z',async a=>{texte.push(a.eingabe);return a.aufgabe==='dauern'?{funde:[]}:{antworten:[]}});assert.deepEqual(r.fehler,[]);assert.ok(texte.some(t=>/am Hang/.test(t)),'was liegen blieb, wird gelesen');
  assert.equal(d.db.office_projekt_fragen.find(f=>f.schluessel===S.MERKER).bezug.gescheitert,undefined);assert.equal((await um('2027-01-20T07:30:00Z')).projekte.length,0);
});
test('Server: viele Fragen gehen in Teilen ans Modell, die Stellen je Teil neu gezählt; scheitert es dreimal gleich, wartet es auf neuen Text',async()=>{
  const satz=w=>'Zu '+w+' steht hier etwas.',woerter=['Bauherr','Flurstück','BGF','Budget','Bebauungsplan','Statiker','Vermessung','Baugrund','Grundbuch','Förderung'];
  const d=datenbank(grund({minds_work_source_segments:woerter.map((w,i)=>({id:'s'+i,project_id:'p1',file_id:'f1',locator:{page:i+1},content:satz(w),created_at:'2027-01-19T10:0'+i+':00Z'})),minds_work_source_text_receipts:[{project_id:'p1',created_at:'2027-01-19T10:00:00Z'}]}));
  const eingaben=[];await lauf(d,async a=>{if(a.aufgabe==='antworten')eingaben.push(a.eingabe);return a.aufgabe==='dauern'?{funde:[]}:{antworten:[]}});
  assert.ok(eingaben.length>=2);for(const e of eingaben){const fragen=e.match(/^\d+\. .*mögliche Stellen: (.*)$/gm),n=(e.match(/<stelle nr=/g)||[]).length;assert.ok(fragen.length<=S.GRENZEN.jeAufruf);for(const f of fragen)for(const x of f.split('mögliche Stellen: ')[1].split(', '))assert.ok(Number(x)>=1&&Number(x)<=n,f)}
  const k=datenbank(grund({minds_work_source_segments:[{id:'s1',project_id:'p1',file_id:'f1',locator:{page:1},content:satz('Bauherr'),created_at:'2027-01-19T10:00:00Z'}],minds_work_source_text_receipts:[{project_id:'p1',created_at:'2027-01-19T10:00:00Z'}]}));let rufe=0;
  const kaputt=async()=>{rufe++;throw new Error('modell_unvollstaendig max_output_tokens')},um=h=>lauf(k,kaputt,{eilig:true,c:{jetzt:'2027-01-20T'+String(h).padStart(2,'0')+':00:00Z'}});
  for(const h of [6,7,8,9,10,11])await um(h);assert.equal(rufe,3,'nicht den ganzen Tag');k.db.minds_work_source_text_receipts.push({project_id:'p1',created_at:'2027-01-20T11:30:00Z'});await um(12);assert.equal(rufe,4);
});
test('Server: eine Erkenntnis ist nur, was von außen kommt und wirklich abweicht; der eigene Terminplan zählt nicht',()=>{
  const m=[{key:'LPH3:a',id:'a',phase:'LPH3',name:'Prüfung',at:5},{key:'LPH8:b',id:'b',phase:'LPH8',name:'Anschluss',at:60}],p=[{text:'Die Prüfung dauert zwei Arbeitstage. Der Versorger nennt neun Monate Vorlauf.'}],f=o=>S.pruefeDauern({funde:[{vorgang:'LPH8:b',stelle:1,zitat:'Der Versorger nennt neun Monate Vorlauf',nennt:'versorger',dauer_text:'neun Monate',arbeitstage:189,satz:'x',...o}]},m,p).length;
  assert.equal(f({}),1);for(const nennt of ['eigener_terminplan','vertrag_oder_angebot','unklar',undefined])assert.equal(f({nennt}),0,String(nennt));
  assert.equal(f({vorgang:'LPH3:a',zitat:'Die Prüfung dauert zwei Arbeitstage',arbeitstage:2,nennt:'tatsaechlich_gebraucht'}),0,'drei Tage Unterschied sind keine Nachricht');assert.equal(f({arbeitstage:70}),0);assert.equal(f({zitat:'Der Versorger nennt zehn Monate'}),0);
});
test('Server: was es nur zum Teil gefunden hat, ergänzt es aus späteren Unterlagen; was eine Person eingetragen hat, bleibt',async()=>{
  const seg=(id,text,am)=>({id,project_id:'p1',file_id:'f1',locator:{page:1},content:text,created_at:am}),leer=Object.fromEntries(Object.keys(S.SCHEMA_ANTWORTEN.properties.antworten.items.properties.werte.properties).map(k=>[k,['fachplaner','beauftragt'].includes(k)?[]:null]));
  const d=datenbank(grund({office_terminplan_instances:[],minds_work_source_segments:[seg('s1','Der Neubau braucht einen eigenen Anschluss.','2027-01-18T10:00:00Z')]}));
  const antwort=(satz,w)=>async a=>{if(a.aufgabe==='dauern')return {funde:[]};const n=Number((a.eingabe.match(/^(\d+)\. .*\[Angabe aufgabe\]/m)||[])[1]),st=[...a.eingabe.matchAll(/<stelle nr="(\d+)"[^>]*>\n([\s\S]*?)\n<\/stelle>/g)].find(x=>x[2].includes(satz));return {antworten:n&&st?[{frage:n,beantwortet:true,antwort:'x',stelle:Number(st[1]),zitat:satz,werte:{...leer,...w}}]:[]}};
  await lauf(d,antwort('Der Neubau braucht einen eigenen Anschluss',{massnahme:'neubau'}));const an=()=>d.db.office_projekt_angaben.find(a=>a.schluessel==='aufgabe'),q=()=>d.db.office_projekt_fragen.find(f=>f.schluessel==='angabe:aufgabe');assert.deepEqual(an().wert,{massnahme:'neubau'});assert.equal(q().status,'beantwortet');
  let rufe=0;await lauf(d,async()=>{rufe++;return {antworten:[],funde:[]}},{c:{jetzt:'2027-01-21T06:00:00Z'}});assert.equal(rufe,0,'ohne neuen Text kein Aufruf');
  d.db.minds_work_source_segments.push(seg('s2','Umbau und Neubau einer Villa mit 620 m² BGF.','2027-01-22T10:00:00Z'));await lauf(d,antwort('Neubau einer Villa mit 620 m² BGF',{massnahme:'umbau',nutzung:'villa',bgf:620}),{c:{jetzt:'2027-01-23T06:00:00Z'}});
  assert.deepEqual(an().wert,{massnahme:'neubau',nutzung:'villa',bgf:620},'ergänzt, nichts überschrieben');assert.match(q().antwort,/620/);assert.equal(q().belege.length,2);assert.equal(q().status,'beantwortet');
});
test('Server: beim ersten Mal zählt auch, was schon lange im Wissen steht, an jeder Stelle eines langen Beitrags',async()=>{
  const lang='Lieferzeit der Fenster 12 Wochen. '+'x '.repeat(900)+'Der Netzbetreiber nennt neun Monate Wartezeit für den Anschluss.';
  assert.equal(S.dauerStellen(lang).length,2);assert.match(S.dauerStellen(lang)[1],/neun Monate Wartezeit/);assert.deepEqual(S.dauerStellen('Die nächsten Wochen und 2027 sagen nichts.'),[]);
  // Hinter vielen Bindefristen steht die eine Stelle, auf die es ankommt.
  const viele=Array.from({length:14},(_,i)=>'Angebot '+i+': Bindefrist sechs Wochen. '+'y '.repeat(340)).join('')+'Der Versorger bearbeitet Neuanmeldungen derzeit mit rd. neun Monaten Vorlauf.';assert.equal(S.dauerStellen(viele).length,8);assert.match(S.dauerStellen(viele).at(-1),/rd\. neun Monaten Vorlauf/);
  for(const x of ['12 Wochen','zwei bis drei Monate','einer Woche','4-wöchig'.replace('-wöchig',' Wochen'),'20 Arbeitstagen','sechs–acht Wochen'])assert.equal(S.dauerStellen('Das dauert '+x+'.').length,1,x);
  const d=datenbank(grund({office_wissen_beitraege:[...Array.from({length:6},(_,i)=>({id:'w'+i,project_id:'p1',titel:'Neues '+i,inhalt:'Sechs Wochen.',created_at:'2027-01-1'+i+'T10:00:00Z'})),{id:'alt',project_id:'p1',titel:'Angebot',inhalt:lang,created_at:'2026-11-01T10:00:00Z'}]}));
  const texte=[];await lauf(d,async a=>{if(a.aufgabe==='dauern')texte.push(a.eingabe);return a.aufgabe==='dauern'?{funde:[]}:{antworten:[]}});assert.ok(texte.join('').includes('neun Monate Wartezeit'),'der alte Beitrag ist dabei');
});
test('Suchwörter passen in den Filter der Datenbank; ein Ausschnitt beginnt beim Fund und verliert keine IBAN',()=>{
  for(const l of [...Object.values(S.SUCHE),...C.VORAUS.map(v=>v.such)])for(const w of l)assert.ok(!/[,()%]/.test(w),w);
  for(const q of A.FRAGEN)if(q.key!=='leitidee')assert.ok(S.SUCHE[q.key]?.length,q.key);
  const t='x'.repeat(5000)+' Bebauungsplan Obere Straße '+'y'.repeat(5000)+' DE89 3704 0044 0532 0130 00';const a=S.ausschnitt(t,['bebauungsplan']);assert.ok(a.includes('Bebauungsplan Obere Straße')&&a.length<=1100);assert.ok(!S.ausschnitt('IBAN DE89 3704 0044 0532 0130 00',['iban']).includes('3704'));
});

test('zwei Terminpläne, zwei Tage: Übersicht der Bauzeit und Bauzeitenplan werden verglichen (23.12.2026)',()=>{
  const ms=(id,name,start)=>({id,name,type:'milestone',start,end:start,category:'bau'}),plan=(id,phase,tasks,am,project={})=>({id,phase,updated_at:am,state:{project,tasks}});
  const lph5=plan('a','LPH5',[ms('m60','M07 · Ausführungsplanung zur Ausgabe bereit','2027-03-30'),ms('m90','Maßnahmenbeginn · Baustellenbeginn','2027-04-01'),ms('m91','Gebäude dicht','2027-12-22'),ms('m92','Bezugsfertigkeit (Oktober/November 2028)','2028-11-30'),ms('m93','Fertigstellung Freianlagen und Gesamtmaßnahme','2028-12-22')],'2026-12-16T17:00:00Z');
  const bau=(b,d,u,f,o={})=>plan('b','LPH8',[ms('m100','Baugenehmigung liegt vor, Baubeginn angezeigt','2027-03-20'),ms('m101','Baubeginn',b),ms('m102','Richtfest','2027-10-06'),ms('m201','Gebäude dicht (Dach und Fenster geschlossen)',d),ms('m602','Übergabe an die Bauherrschaft',u),ms('m501','Außenanlagen fertig',f)],'2026-12-08T21:00:00Z',{planArt:'bauzeitenplan',entwurf:true,...o});
  const karten=l=>C.pruefe({heute:'2026-12-23',plaene:l,karten:[],listen:{},angaben:{}},{}).filter(x=>x.schluessel.startsWith('bauzeit:'));
  const [k,...mehr]=karten([lph5,bau('2027-05-28','2027-11-04','2028-06-26','2028-05-30')]);
  assert.equal(mehr.length,0,'eine Karte für alle Abweichungen');assert.equal(k.art,'abweichung');
  assert.equal(k.titel,'Zwei Terminpläne nennen verschiedene Tage: Baubeginn am 01.04.2027 oder am 28.05.2027');
  assert.match(k.text,/Auch «Gebäude dicht», «Bezugsfertigkeit» und «Freianlagen fertig» gehen auseinander\. Zuletzt geändert: der Terminplan LPH 5, am 16\.12\.2026\.$/);
  assert.deepEqual(k.bezug,{terminplan:'b',anderer:'a'});
  assert.deepEqual(karten([lph5,bau('2027-04-01','2027-12-22','2028-11-30','2028-12-22')]),[],'gleich: keine Karte');
  assert.deepEqual(karten([lph5,bau('2027-04-06','2027-12-22','2028-11-30','2028-12-22')]),[],'bis zu einer Woche gilt als gleich');
  assert.deepEqual(karten([bau('2027-05-28','2027-11-04','2028-06-26','2028-05-30')]),[],'nur ein Plan nennt die Bauzeit');
  assert.deepEqual(karten([{...lph5,state:{...lph5.state,project:{entwurf:true}}},bau('2027-05-28','2027-11-04','2028-06-26','2028-05-30')]),[],'gegen einen Entwurf der Planung wird nicht verglichen');
});
test('Der Schlüssel einer Karte passt immer in seine Spalte (160 Zeichen); ist der Unterschied behoben, verschwindet die Karte',()=>{
  // Bis 23.12.2026 trug der Vergleich zweier Bauzeiten jeden Tag im Schlüssel: Ab vier Unterschieden war er zu lang, und die Karte blieb nach der Korrektur stehen.
  const id=n=>String(n).repeat(8)+'-aaaa-4aaa-8aaa-aaaaaaaaaaaa',ms=(i,name,start)=>({id:i,name,type:'milestone',start,end:start}),p=(i,phase,tage,project={})=>({id:i,phase,updated_at:'2026-12-01T00:00:00Z',state:{project,tasks:[['m101','Baubeginn'],['m102','Richtfest'],['m201','Gebäude dicht'],['m602','Bezugsfertigkeit'],['m501','Außenanlagen fertig']].map(([k,n],j)=>ms(k,n,tage[j]))}});
  const a=p(id(1),'LPH5',['2027-04-01','2027-09-01','2027-12-22','2028-11-30','2028-12-22']),b=p(id(2),'LPH8',['2027-05-28','2027-10-20','2028-02-04','2028-09-26','2028-05-30'],{planArt:'bauzeitenplan'}),x=C.pruefe({heute:'2026-12-23',plaene:[a,b],karten:[],listen:{},angaben:{}},{}).find(k=>k.schluessel.startsWith('bauzeit:'));
  assert.match(x.text,/«Richtfest», «Gebäude dicht», «Bezugsfertigkeit» und «Freianlagen fertig»/);assert.ok(x.schluessel.length<=160,String(x.schluessel.length));assert.match(read('supabase/migrations/20261222140000_office_projekt_angaben_fragen_leitidee.sql'),/char_length\(schluessel\) between 3 and 160/);
  assert.deepEqual(C.zusammen([],[{id:'1',schluessel:x.schluessel,status:'offen',gewicht:87,bezug:{}}],'2026-12-23'),[],'behoben: weg');
  const viele=C.pruefe({heute:'2027-03-01',plaene:[],karten:[],angaben:{fachplaner:{wert:{TWP:'beauftragt'}}},listen:{eingang:['TWP','HLS','ELT','BPH','BRS','FRA'].map((d,i)=>({id:id(i+3),daten:{disziplin:d,erwartet01:'2027-02-01'}}))}},{});assert.ok(viele.length&&viele.every(k=>k.schluessel.length<=160));
});
test('Der Bauzeitenplan hat sich geändert: Die Projektleitung erfährt, welche Vergaben neue Termine brauchen, bis jemand sie übernimmt',async()=>{
  const V=require('../vergabe.js'),B=require('../bauzeit.js'),{MUSTER:VG}=await import('../scripts/vergabe/muster.mjs'),frei=core.parseNonWorkingDates(B.weihnachtspause(2027,2030)).dates,heute='2027-01-20',BZ='cccccccc-cccc-4ccc-8ccc-cccccccccccc',PL='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const bz=bb=>B.erzeugen({muster:BAU,merkmale:B.standardMerkmale(BAU),baubeginn:bb,frei,core,projekt:{number:'2701',name:'Haus am Hang'},heute}).state,hb=(state,am)=>({id:BZ,phase:'LPH8',is_archived:false,created_at:'2027-01-08T09:00:00Z',updated_at:am,state}),alt=hb(bz('2028-03-06'),'2027-01-10T09:00:00Z'),neu=hb(bz('2028-04-18'),'2027-01-19T09:00:00Z');
  const vg=state=>({id:PL,phase:'LPH6',is_archived:false,created_at:'2027-01-10T10:00:00Z',updated_at:'2027-01-10T10:00:00Z',state}),st=V.fuerProjekt({muster:VG,bauzeitenplan:alt,core,frei,projekt:{number:'2701',name:'Haus am Hang'},heute}).state;
  const karten=(plaene,m={vergabe:V})=>C.pruefe({heute,plaene,karten:[],listen:{},angaben:{}},m).filter(x=>x.schluessel.startsWith('vergabe:'));
  assert.deepEqual(karten([alt,vg(st)]),[],'aus diesem Stand gerechnet');assert.deepEqual(karten([neu,vg(st)],{}),[],'ohne Rechner keine Behauptung');assert.equal(C.vergabeQuellen([neu,vg(st)]).length,1);assert.equal(C.vergabeQuellen([alt,vg(st)]).length,0);
  assert.deepEqual(C.pruefe({heute,plaene:[neu,vg(st)],karten:[],listen:{},angaben:{}},{vergabe:V}).filter(x=>x.schluessel.startsWith('bauzeit:')),[],'eine Karte für eine Sache, nicht zwei');
  const [k,...mehr]=karten([neu,vg(st)]);assert.equal(mehr.length,0);assert.match(k.titel,/^Der Bauzeitenplan hat sich geändert: 17 Vergaben brauchen neue Termine$/);assert.match(k.text,/^«Erd-, Rohbau- und Abdichtungsarbeiten»: Auftrag am \d\d\.\d\d\.\d{4} statt am 07\.02\.2028\.$/);assert.ok(k.gewicht>=85,'die Projektleitung bekommt eine Mitteilung');assert.ok(k.schluessel.length<=160);
  assert.deepEqual([k.bezug,k.antworten],[{terminplan:PL},[['oeffnen','Vergabeterminplan öffnen']]]);const text=hb(structuredClone(alt.state),'2027-01-19T09:00:00Z');text.state.tasks[3].name+=' (geprüft)';assert.deepEqual(karten([text,vg(st)]),[],'ein neuer Text verlangt nichts');
  assert.deepEqual(karten([neu,vg(V.nachziehen(st,{bauzeitenplan:neu,heute}).state)]),[],'übernommen: nichts mehr offen');
  // Reicht es nicht mehr, steht das zuerst da und wiegt mehr.
  const eng=karten([hb(bz('2027-04-05'),'2027-01-19T09:00:00Z'),vg(st)])[0];assert.match(eng.text,/Nicht mehr rechtzeitig: «/);assert.equal(eng.gewicht,89);
  // Nachts im Server: Die Karte entsteht einmal, bleibt bei gleichem Stand dieselbe und ist erledigt, sobald jemand übernommen hat.
  const d=datenbank(grund({office_terminplan_instances:[{...neu,project_id:'p1'},{...vg(st),project_id:'p1'}]})),c={vergabe:V},ruhig=async a=>a.aufgabe==='dauern'?{funde:[]}:{antworten:[]},meine=()=>d.db.office_projekt_fragen.filter(f=>f.schluessel.startsWith('vergabe:')).map(f=>f.status);
  await lauf(d,ruhig,{c});assert.deepEqual(meine(),['offen']);await lauf(d,ruhig,{c});assert.deepEqual(meine(),['offen']);
  d.db.office_terminplan_instances.find(p=>p.id===PL).state=V.nachziehen(st,{bauzeitenplan:neu,heute}).state;await lauf(d,ruhig,{c});assert.deepEqual(meine(),['erledigt']);
});
test('Die nächste Vergabe beginnt: Wer mit Karten je Vergabe arbeitet, erfährt es drei Wochen vorher; sonst fragt niemand',async()=>{
  const {MUSTER:VG}=await import('../scripts/vergabe/muster.mjs'),p={id:'vp',phase:'LPH6',updated_at:'2027-05-31T10:00:00Z',state:structuredClone(VG)},k=(code,o={})=>({id:code,title:code,metadata:{office_planner:{task_code:code}},...o}),lauf=(heute,karten)=>C.pruefe({heute,plaene:[p],karten,listen:{},angaben:{}},{}).filter(x=>x.schluessel.startsWith('karten:'));
  assert.deepEqual(lauf('2027-06-14',[]),[]);assert.deepEqual(lauf('2027-06-14',[k('VE00.S1'),k('L3.BTK.1')]),[],'nur Grundlagen: noch keine Vergabe mit Karten');
  const da=['02','01','03'].map(n=>k('VE'+n+'.S2',{archived_at:'2027-06-01'})),[x,...mehr]=lauf('2027-06-14',da);assert.equal(mehr.length,0);assert.equal(x.titel,'Die Vergabe «Fenster und Außentüren» beginnt am 05.07.2027');assert.deepEqual([x.bezug,x.antworten,x.gewicht<85],[{karten:'LPH6'},[['karten','Karten anlegen …']],true]);
  assert.deepEqual(lauf('2027-06-13',da),[],'mehr als drei Wochen vorher nicht');assert.match(lauf('2027-07-01',da)[0].titel,/^2 Vergaben beginnen: «Fenster und Außentüren» und «Aufzug»$/);assert.deepEqual(lauf('2027-07-01',[...da,k('VE05.S2'),k('VE11.S2')]),[],'Karten da: weg');
  p.state.tasks.find(t=>t.id==='ve05_lv').status='Abgeschlossen';assert.match(lauf('2027-07-01',da)[0].titel,/«Aufzug»/,'was ohne Karten schon läuft, bleibt in Ruhe');
});
test('Server: lange Listen kommen in Scheiben, sonst fehlt der Rest ohne ein Wort (23.12.2026)',async()=>{
  const {alle}=await import('../supabase/functions/_office/alle.mjs');
  const quelle=n=>{const rufe=[];return {rufe,frage:()=>({range(a,b){rufe.push([a,b]);const l=Array.from({length:n},(_,i)=>({id:i}));return Promise.resolve({data:l.slice(a,Math.min(b+1,a+1000)),error:null})}})}};
  for(const [n,rufe] of [[0,1],[999,1],[1000,2],[2345,3]]){const q=quelle(n),r=await alle(q.frage);assert.equal(r.data.length,n);assert.equal(q.rufe.length,rufe,String(n));assert.equal(new Set(r.data.map(x=>x.id)).size,n)}
  const fehler=await alle(()=>({range:async()=>({data:null,error:{message:'weg'}})}));assert.equal(fehler.error.message,'weg');
  assert.equal((await alle(quelle(50000).frage,{hoechstens:3000})).data.length,3000);
  // Wer im Server mehr als 1.000 verlangt, bekommt sie nur so.
  const {readdirSync,readFileSync}=await import('node:fs');const ordner=['_office','office-muster-mcp','office-mcp','office-dokumente-ai','office-projekt-check','office-abgleich','office-muster-abgleich'];
  for(const o of ordner)for(const f of readdirSync(new URL('../supabase/functions/'+o+'/',import.meta.url)).filter(f=>/\.(mjs|ts)$/.test(f)))for(const m of readFileSync(new URL('../supabase/functions/'+o+'/'+f,import.meta.url),'utf8').matchAll(/\.limit\((\d+)\)/g))assert.ok(Number(m[1])<=1000,o+'/'+f+': limit('+m[1]+')');
});

test('Entschieden, aber noch nicht eingerechnet: ein Hinweis für alle zusammen, der nach der Kostenberechnung führt; ohne Offenes keiner',()=>{
  const frage=offen=>C.pruefe({heute:'2027-02-05',plaene:[],karten:[],listen:{},angaben:{},eingerechnet:{kosten:'kb1',offen}},{}).filter(x=>x.schluessel.startsWith('kosten:entscheidung:')),f={id:'z7',nr:'E-07',thema:'Fassade',euro:88800};
  assert.deepEqual(frage([]),[]);const [a]=frage([f]);assert.equal(a.titel,'E-07 «Fassade» ist entschieden, aber noch nicht eingerechnet');assert.equal(a.text,'88.800 € netto laut Entscheidungsliste.');assert.deepEqual(a.bezug,{kosten:'kb1'});assert.deepEqual(a.antworten,[['kosten','Kostenberechnung öffnen']]);assert.ok(C.REGEL_SERVER.test(a.schluessel),'der Server schließt ihn wieder');
  assert.match(frage([{...f,euro:0}])[0].text,/^Die Folgen für die Kosten stehen in der Entscheidungsliste\.$/);
  const [b]=frage([f,{id:'z9',nr:'E-09',thema:'Aufzug',euro:0}]);assert.equal(b.titel,'2 Entscheidungen mit Kosten sind noch nicht eingerechnet');assert.equal(b.text,'E-07 Fassade (88.800 € netto) und E-09 Aufzug.');
  // Dieselben Entscheidungen, derselbe Hinweis; kommt eine dazu, ist es ein neuer.
  assert.equal(frage([{id:'z9',nr:'E-09',thema:'Aufzug'},f])[0].schluessel,b.schluessel);assert.notEqual(a.schluessel,b.schluessel);
});
// ---------- Rechnungen, die warten (30.12.2026) ----------
const KV=require('../kostenverfolgung-kern.js'),FE={id:'a1',titel:'Fenster',bedingungen:{skonto:3,skonto_tage:14,einbehalt:5}},HO={id:'a2',titel:'Holzbau',bedingungen:{}};
const rechnung=(id,auftrag_id,nr,eingegangen_am,stand,cent,o={})=>({id,auftrag_id,art:'abschlag',nr,eingegangen_am,stand,gefordert_cent:cent,geprueft_cent:stand==='offen'?null:cent,skonto_cent:null,...o});
const wartet=(heute,rechnungen,o={})=>C.pruefe({heute,plaene:[],karten:[],listen:{},angaben:{},rechnungen:{auftraege:[FE,HO],rechnungen},...o},{verfolgung:KV}).filter(x=>x.schluessel.startsWith('rechnung:'));
test('Eine Rechnung ist zu prüfen: fünf Arbeitstage bevor das Skonto verfällt, danach vor dem Tag, an dem sie fällig ist; mit dem, was das Skonto bringt',()=>{
  // Eingegangen am Mittwoch, 20.01.2027: Skonto 14 Tage, fällig nach 21 (VOB/B § 16)
  const l=[rechnung('r1','a1',1,'2027-01-04','bezahlt',4000000),rechnung('r2','a1',2,'2027-01-20','offen',9000000)],am=h=>wartet(h,l);
  assert.deepEqual(am('2027-01-26'),[],'sechs Arbeitstage vorher noch nicht');const [x]=am('2027-01-27');assert.equal(x.titel,'2. Abschlag «Fenster» prüfen: Skonto bis Mittwoch, 03.02.2027');
  // 50.000 € neue Leistung, brutto 59.500 €, abzüglich 5 % Einbehalt: davon 3 %
  assert.equal(x.text,'Mit Skonto zahlt der Auftraggeber rund 1.696 € weniger; ohne ist sie am 10.02.2027 fällig.');assert.deepEqual([x.art,x.gewicht,x.faellig,x.bezug,x.schluessel],['termin',80,'2027-02-03',{rechnung:'r2'},'rechnung:r2:offen:2027-02-03']);assert.deepEqual(x.antworten,[['rechnung','Rechnung öffnen']]);
  assert.equal(am('2027-02-01')[0].gewicht,90,'zwei Arbeitstage vorher drängt es');const [y]=am('2027-02-04');assert.equal(y.titel,'2. Abschlag «Fenster» prüfen: fällig am Mittwoch, 10.02.2027','das Skonto ist vorbei');assert.equal(y.text,'');assert.notEqual(y.schluessel,x.schluessel);
  const [z]=am('2027-02-11');assert.deepEqual([z.titel,z.art,z.gewicht,z.warum],['2. Abschlag «Fenster» prüfen: war fällig am 10.02.2027','frage',93,'Ungeprüft kann der Auftraggeber sie nicht zahlen.']);assert.ok(C.REGEL.test(z.schluessel),'im Browser gerechnet; der Server räumt auf');
  // Freie Tage aus dem Kalender des Terminplans zählen nicht mit.
  assert.equal(wartet('2027-01-26',l,{plaene:[{id:'p',phase:'LPH8',state:{project:{calendar:{nonWorkingDates:['2027-01-28']}},tasks:[]}}]}).length,1);
});
test('Geprüft: Es zählen nur noch das Skonto und der Tag, an dem sie bezahlt sein sollte; bezahlt oder zurückgegeben ist nichts mehr zu sagen',()=>{
  const g=[rechnung('r2','a1',1,'2027-01-20','geprueft',5000000,{skonto_cent:169575})];assert.deepEqual(wartet('2027-01-28',g),[],'vier Arbeitstage vorher noch nicht');
  const [x]=wartet('2027-02-01',g);assert.equal(x.titel,'1. Abschlag «Fenster» ist geprüft: Skonto bis Mittwoch, 03.02.2027');assert.match(x.text,/^Mit Skonto zahlt der Auftraggeber rund 1\.696 € weniger;/);assert.equal(x.warum,'Weiß der Auftraggeber, bis wann er zahlen muss?');assert.deepEqual(x.antworten.at(-1),['gesagt','Der Auftraggeber weiß es']);
  assert.deepEqual(wartet('2027-02-04',g),[],'das Skonto ist vorbei, fällig ist sie noch nicht');const [y]=wartet('2027-02-15',g);assert.deepEqual([y.titel,y.warum,y.gewicht],['Schon bezahlt? 1. Abschlag «Fenster», fällig am 10.02.2027','Spätestens am 19.02.2027 gerät der Auftraggeber in Verzug.',85]);
  assert.equal(wartet('2027-02-22',g)[0].warum,'');for(const stand of ['bezahlt','zurueck'])assert.deepEqual(wartet('2027-02-15',g.map(r=>({...r,stand}))),[]);
  // Ohne vereinbartes Skonto meldet sich eine geprüfte Rechnung erst, wenn der Tag vorbei ist.
  const h=[rechnung('r9','a2',1,'2027-01-20','geprueft',5000000)];assert.deepEqual(wartet('2027-02-09',h),[]);assert.equal(wartet('2027-02-11',h).length,1);
});
test('Eine Schlussrechnung braucht mehr Zeit; viele Rechnungen auf einmal werden drei Karten, die dringendsten zuerst',()=>{
  assert.equal(wartet('2027-02-05',[rechnung('s','a2',1,'2027-01-20','offen',5000000,{art:'schluss'})])[0].titel,'Schlussrechnung «Holzbau» prüfen: fällig am Freitag, 19.02.2027');
  const l=['2027-01-13','2027-01-14','2027-01-15','2027-01-16','2027-01-17','2027-01-18'].map((t,i)=>rechnung('r'+i,'a2',i+1,t,i===1?'geprueft':'offen',(i+1)*1000000)),k=wartet('2027-02-05',l);
  assert.deepEqual(k.map(x=>[x.titel,x.gewicht]),[['1. Abschlag «Holzbau» prüfen: war fällig am 03.02.2027',93],['3. Abschlag «Holzbau» prüfen: fällig am Freitag, 05.02.2027',90],['4 weitere Rechnungen warten',76]]);
  assert.equal(k[2].text,'4. Abschlag «Holzbau»: zu prüfen, fällig am Samstag, 06.02.2027; 5. Abschlag «Holzbau»: zu prüfen, fällig am Sonntag, 07.02.2027; 6. Abschlag «Holzbau»: zu prüfen, fällig am Montag, 08.02.2027; und 1 weitere.');assert.deepEqual([k[2].bezug,k[2].antworten],[{},[['rechnung','Ansehen']]]);assert.ok(k.every(x=>x.schluessel.length<=160));
  const drei=wartet('2027-02-05',l.slice(2,5));assert.equal(drei[2].titel,'Noch eine Rechnung wartet: 5. Abschlag «Holzbau»');assert.equal(drei[2].text,'zu prüfen, fällig am Sonntag, 07.02.2027.');assert.deepEqual(drei[2].bezug,{rechnung:'r4'});
  // Ein abgelegter Auftrag, ein fehlender Rechenkern oder gar keine Rechnungen: Das Office schweigt.
  assert.deepEqual(wartet('2027-02-05',l.map(r=>({...r,auftrag_id:'weg'}))),[]);assert.deepEqual(C.pruefe({heute:'2027-02-05',plaene:[],karten:[],angaben:{},rechnungen:{auftraege:[HO],rechnungen:l}},{}).filter(x=>/^rechnung/.test(x.schluessel)),[]);assert.deepEqual(wartet('2027-02-05',[]),[]);
});
test('Server: Die Frage zur Rechnung entsteht nachts und schließt sich, sobald sie bezahlt ist; ohne wartende Rechnung liest er keine Aufträge',async()=>{
  const d=datenbank(grund({office_auftraege:[{...FE,project_id:'p1',is_archived:false}],office_rechnungen:[{...rechnung('r2','a1',1,'2027-01-20','offen',5000000),project_id:'p1'}]})),gelesen=[],sb={...d.sb,from:t=>{gelesen.push(t);return d.sb.from(t)}};
  const nachts=()=>lauf({sb},async()=>null,{c:{heute:'2027-02-01',jetzt:'2027-02-01T04:10:00Z',KV}}),frage=()=>d.db.office_projekt_fragen.filter(f=>f.schluessel.startsWith('rechnung:'));
  assert.deepEqual((await nachts()).fehler,[]);assert.deepEqual(frage().map(f=>[f.project_id,f.status,f.titel,f.bezug.rechnung]),[['p1','offen','1. Abschlag «Fenster» prüfen: Skonto bis Mittwoch, 03.02.2027','r2']]);
  d.db.office_rechnungen[0].stand='bezahlt';gelesen.length=0;await nachts();assert.deepEqual(frage().map(f=>[f.status,f.antwort_quelle]),[['erledigt','system']]);assert.ok(!gelesen.includes('office_auftraege'));
});

test('«Später»: in einer Woche wieder, aber nie erst nach dem Tag, um den es geht; nachts ist die Frage wieder offen, auch auf dem Schreibtisch',async()=>{
  const b=(faellig,heute='2027-02-01')=>C.spaeterBis({faellig},heute);assert.equal(b(null),'2027-02-08');assert.equal(b('2027-02-20'),'2027-02-08');assert.equal(b('2027-02-08'),'2027-02-07');assert.equal(b('2027-02-04'),'2027-02-03');assert.equal(b('2027-02-02'),'2027-02-02','morgen: am Tag selbst');assert.equal(b('2027-02-01'),'2027-02-08');assert.equal(b('2027-01-20'),'2027-02-08');assert.equal(C.spaeterBis(undefined,'2027-02-01'),'2027-02-08');
  const f=(id,spaeter_bis)=>({id,project_id:'p1',schluessel:'voraus:'+id,art:'frage',titel:id,gewicht:80,bezug:{},status:'spaeter',spaeter_bis}),d=datenbank(grund({office_projekt_fragen:[f('vermessung','2027-01-20'),f('baugrund','2027-01-21')]}));await lauf(d,async()=>null);
  const s=id=>d.db.office_projekt_fragen.find(q=>q.id===id);assert.deepEqual([s('vermessung').status,s('vermessung').spaeter_bis,s('baugrund').status,s('baugrund').spaeter_bis],['offen',null,'spaeter','2027-01-21']);
  // Wartet eine Regel nicht mehr, ist die Frage danach erledigt.
  const w=datenbank(grund({office_projekt_fragen:[{...f('x','2027-01-20'),schluessel:'wartet:alt'}]}));await lauf(w,async()=>null);assert.equal(w.db.office_projekt_fragen.find(q=>q.id==='x').status,'erledigt');
});

test('Neue Fassungen von Gesetzen: eine Karte je Tag, für das Land des Projekts, solange geplant wird und nichts genehmigt ist (25.12.2026)',async()=>{
  const V=require('../vorschriften-kern.js'),koepfe=[{id:'by-baybo',land:'BY',kuerzel:'BayBO',gilt_ab:'2026-05-01',fassungen:[]},{id:'bund-gmodg',land:'BUND',kuerzel:'GModG',gilt_ab:null,fassungen:[]},{id:'bund-geig',land:'BUND',kuerzel:'GEIG',gilt_ab:null,fassungen:[]}];
  const p=plan('LPH3',{},'p3'),r=(heute,plaene=[p],land='BY',k=koepfe)=>pruefe({heute,plaene,karten:[],angaben:{},recht:V.aenderungen(land,k,heute)}).filter(x=>x.schluessel.startsWith('recht:'));
  const [x,...rest]=r('2026-12-28');assert.equal(rest.length,0,'drei Gesetze, ein Tag, eine Karte');assert.equal(x.titel,'Ab 01.01.2027 gelten die BayBO, das GModG und das GEIG in neuer Fassung');assert.match(x.text,/^BayBO: Umbau zu Wohnraum.*GEIG: Ladepunkt und Vorverkabelung schon ab vier Stellplätzen\.$/);
  assert.equal(x.warum,'Bei GModG und GEIG zählt der Tag des Bauantrags.');assert.equal(x.faellig,'2027-01-01');assert.deepEqual(x.bezug,{recht:'alle:2027-01-01'});assert.deepEqual(x.antworten,[['recht','Was sich ändert'],['gesehen','Ist berücksichtigt']]);assert.ok(C.REGEL_SERVER.test(x.schluessel)&&!C.REGEL.test(x.schluessel));
  const y=r('2027-01-20')[0];assert.match(y.titel,/^Seit 01\.01\.2027 gelten/);assert.equal(y.schluessel,x.schluessel,'dieselbe Karte: Wer geantwortet hat, wird nicht noch einmal gefragt');assert.equal(y.faellig,null);
  assert.equal(r('2027-04-01').length,0,'nach zwei Monaten ist es keine Neuigkeit');assert.equal(r('2026-11-20').length,0);assert.match(r('2026-12-28',[p],'BW')[0].titel,/gelten das GModG und das GEIG/);
  // Wer schon ausführt oder die Genehmigung hat, plant nicht mehr um; ein Entwurf des Terminplans zählt nicht.
  const lph5=plan('LPH5',{start:'2026-12-01'},'p5');assert.equal(r('2027-01-20',[p,lph5]).length,0);assert.equal(r('2027-01-20',[lph5]).length,0);
  const g=structuredClone(p);g.state.tasks.push({id:'g1',type:'milestone',name:'Baugenehmigung liegt vor',start:'2027-01-04',end:'2027-01-04',status:'Abgeschlossen',dependencies:[]});assert.equal(r('2027-01-20',[g]).length,0);const e=structuredClone(p);e.state.project.entwurf=true;assert.equal(r('2027-01-20',[e]).length,0);
  // Ohne Ankündigung: nur, wenn sich ein Artikel ändert, nach dem entworfen wird.
  const f=(id,kuerzel,land,s)=>({id,land,kuerzel,gilt_ab:null,fassungen:[{ab:'2027-02-10',genau:false,geaendert:[{s,nr:'§ '+s}],neu:[],entfallen:[]}]}),z=r('2027-02-12',[p],'BY',[f('by-gastellv','GaStellV','BY','4'),f('bund-bgb','BGB','BUND','650b')]);
  assert.equal(z.length,1);assert.equal(z[0].titel,'Seit 10.02.2027 gilt GaStellV in neuer Fassung');assert.deepEqual(z[0].bezug,{recht:'by-gastellv:2027-02-10'});assert.match(z[0].text,/Garagen/);
  // Beschlossen, der Tag steht noch nicht fest: eine Karte ohne Datum; kommt die neue Fassung, bleibt es dieselbe.
  const bau=fassungen=>[{id:'bund-baugb',land:'BUND',kuerzel:'BauGB',gilt_ab:null,fassungen},{id:'bund-baunvo',land:'BUND',kuerzel:'BauNVO',gilt_ab:null,fassungen}],[o]=r('2026-12-28',[p],'HE',bau([]));assert.equal(o.titel,'Das BauGB und die BauNVO ändern sich demnächst');assert.match(o.text,/^BauGB: Bauturbo bis Ende 2033.*BauNVO: Vollgeschoss in allen Ländern gleich/);
  assert.equal(o.warum,'Beschlossen, noch nicht verkündet; es gilt ab dem Tag nach der Verkündung. Für Bebauungspläne, deren Entwurf schon veröffentlicht war, gilt weiter die bisherige BauNVO.');assert.equal(o.faellig,null);assert.deepEqual(o.bezug,{recht:'alle:staedtebau-2026'});assert.match(o.schluessel,/^recht:staedtebau-2026:/);
  const [q]=r('2027-01-10',[p],'HE',bau([{ab:'2027-01-06',genau:false,geaendert:['1','2','3','5','6','9','11'].map(s=>({s})),neu:[],entfallen:[]}]));assert.equal(q.schluessel,o.schluessel);assert.equal(q.titel,'Seit 06.01.2027 gelten das BauGB und die BauNVO in neuer Fassung');
  // Auf dem Server: Köpfe einmal gelesen, das Land aus den Angaben; ohne die Tabelle läuft alles andere.
  const d=datenbank(grund({office_vorschriften:koepfe,office_projekt_angaben:[{project_id:'p1',schluessel:'ort',wert:{land:'BY'},stand:'bestaetigt'}]})),b=await lauf(d,async()=>({antworten:[],funde:[]}),{c:{V}});assert.equal(b.fehler.length,0);const da=d.db.office_projekt_fragen.filter(x=>x.schluessel.startsWith('recht:'));assert.equal(da.length,1);assert.equal(da[0].project_id,'p1');assert.match(da[0].titel,/^Seit 01\.01\.2027 gelten die BayBO, das GModG und das GEIG in neuer Fassung$/);assert.deepEqual(da[0].bezug.antworten[0],['recht','Was sich ändert']);
});
