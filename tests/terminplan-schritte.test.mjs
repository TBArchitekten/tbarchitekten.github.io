// Terminplan-Schritte (07.12.2026). Gari: «quiero que el asistente pueda también» – was der Chef im Terminplan wollte:
// Weihnachtspause 23.12.–10.01. berücksichtigen und die Fertigstellung LPH 5 halten; die Fachplaner gestaffelt starten.
// Der Plan hier ist das öffentliche Muster LPH 5 v0.3, angelegt für ein Testhaus mit Start 02.11.2026 und
// Betriebsferien 24.12.–06.01. (genau die Ausgangslage vom 07.12.); keine Projektdaten.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const C=require('../office-core.js');
const S=require('../terminplan-schritte.js');
const P=require('../terminplan-planning.js');

function testhaus(){
  const tpl=JSON.parse(read('supabase/seed/terminplan-templates.json')).find(x=>x.phase==='LPH5');
  return C.cloneStateForProject(tpl.state,{start:'2026-11-02',number:'T-05',name:'Testhaus',phase:'LPH5',version:tpl.version,
    today:'2026-11-30',extraNonWorkingDates:['2026-12-24','2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-04','2027-01-05']});
}
const PAUSE={typ:'arbeitsfrei',vorgaenge:[],von:'2026-12-23',bis:'2027-01-10',at:null,vorgaenger:null,art:null,abstand_at:null,
  name:null,gruppe:null,verantwortlich:null,neue_id:null,vorgangsart:null};
const leer=x=>({vorgaenge:[],von:null,bis:null,at:null,vorgaenger:null,art:null,abstand_at:null,name:null,gruppe:null,
  verantwortlich:null,neue_id:null,vorgangsart:null,...x});
const by=st=>new Map(st.tasks.map(t=>[t.id,t]));

test('Ausgangslage: der Plan ist gültig und endet mit M07 am 30.03.2027',()=>{
  const st=testhaus();
  assert.equal(st.tasks.length,41); // seit Muster v0.4 mit M06A (20.12.2026)
  assert.equal(P.analyze(st).valid,true);
  assert.equal(by(st).get('m60').end,'2027-03-30');
  assert.equal(st.project.releaseMilestoneId,'m60');
});

test('Weihnachtspause 23.12.–10.01.: nur drei Arbeitstage kommen dazu, alles danach rückt 3 AT, M07 am 02.04.',()=>{
  const st=testhaus();
  const r=S.anwenden(st,[PAUSE]);
  assert.equal(r.ok,true,JSON.stringify(r.fehler));
  assert.deepEqual(r.bericht.kalender.hinzu,['2026-12-23','2027-01-07','2027-01-08']);
  assert.deepEqual(r.bericht.freigabe,{id:'m60',name:by(st).get('m60').name,vorher:'2027-03-30',nachher:'2027-04-02'});
  assert.equal(r.bericht.geaendert.length,30);
  const t=by(r.state);
  assert.deepEqual([t.get('t021').start,t.get('t021').end],['2026-12-17','2027-01-25'],'TWP ruht in der Pause, 15 AT bleiben');
  assert.equal(t.get('t021').durationAT,15);
  assert.equal(t.get('t030').start,'2027-01-12','Planlauf 01 beginnt nach der Pause');
  assert.equal(P.analyze(r.state).valid,true);
  assert.ok(r.state.project.calendar.nonWorkingDates.includes('2027-01-08'));
  assert.equal(r.state.project.end,'2027-04-02');
  assert.equal(st.project.end,'2027-03-30','die Vorlage bleibt unverändert');
  assert.match(S.kurzfassung(r.bericht),/^Vorschau: 30 Termine ändern sich · 3 arbeitsfreie Tage neu \(23\.12\.2026, 07\.01\.2027, 08\.01\.2027\) · Freigabe-Meilenstein 30\.03\.2027 → 02\.04\.2027 · keine Termingrenze neu überschritten\. Gespeichert wird erst mit «Übernehmen»\.$/);
});

test('… und die Fertigstellung bleibt am 30.03.: Finalisieren 7 statt 10 AT, die Prüfungen 2 statt 5 AT nach dessen Start',()=>{
  const st=testhaus();
  const r=S.anwenden(st,[PAUSE,leer({typ:'dauer',vorgaenge:['t062'],at:7}),
    leer({typ:'beziehung',vorgaenge:['t063','t064'],vorgaenger:'t062',art:'AA',abstand_at:2})]);
  assert.equal(r.ok,true,JSON.stringify(r.fehler));
  assert.equal(r.bericht.freigabe.nachher,'2027-03-30');
  assert.equal(r.bericht.geaendert.length,27);
  const t=by(r.state);
  for(const [id,a,e] of [['m20','2027-01-26','2027-01-26'],['m30','2027-02-05','2027-02-05'],['m50','2027-03-03','2027-03-03'],
    ['t060','2027-03-04','2027-03-10'],['t062','2027-03-18','2027-03-30'],['t063','2027-03-22','2027-03-30']])
    assert.deepEqual([t.get(id).start,t.get(id).end],[a,e],id);
  assert.equal(t.get('t062').durationAT,7);
  assert.deepEqual(t.get('t063').dependencies.find(d=>d.rel==='AA'),{rel:'AA',pred:'t062',lagDays:2});
  assert.deepEqual(r.bericht.beziehungen.map(x=>[x.id,x.vorgaenger,x.art,x.vorher_abstand,x.nachher_abstand]),[['t063','t062','AA',5,2],['t064','t062','AA',5,2]]);
  const g=r.bericht.geaendert.find(x=>x.id==='t062');
  assert.deepEqual([g.dauer_vorher_at,g.dauer_at],[10,7]);
  const liste=S.liste(r.bericht);
  assert.deepEqual(liste.slice(0,3),['Neu arbeitsfrei: 23.12.2026, 07.01.2027, 08.01.2027',
    'Ausführungsplanung finalisieren und Prüfhinweise einarbeiten: 10 → 7 AT, neu 18.03.2027–30.03.2027',
    'Interne Vollständigkeits- und Schnittstellenprüfung: AA zu «Ausführungsplanung finalisieren und Prüfhinweise einarbeiten», Abstand 5 → 2 AT']);
  assert.equal(liste[liste.length-1],'Freigabe-Meilenstein: 30.03.2027 (bleibt)');
  assert.equal(P.analyze(r.state).valid,true);
});

test('Gestaffelt starten: HLS und ELT nach der Pause, die Folgen rechnet der Netzplan',()=>{
  const st=testhaus();
  const r=S.anwenden(st,[PAUSE,leer({typ:'verschieben',vorgaenge:['t022'],von:'2027-01-11'}),
    leer({typ:'verschieben',vorgaenge:['t023'],von:'2027-01-13'})]);
  assert.equal(r.ok,true,JSON.stringify(r.fehler));
  const t=by(r.state);
  assert.equal(t.get('t021').start,'2026-12-17','TWP bleibt');
  assert.deepEqual([t.get('t022').start,t.get('t022').durationAT],['2027-01-11',15]);
  assert.equal(t.get('t023').start,'2027-01-13');
  assert.ok(t.get('t030').start>=t.get('t023').start,'Planlauf 01 wartet auf ELT (AA+5)');
  assert.ok(r.bericht.freigabe.nachher>'2027-04-02','später als nur mit der Pause');
  assert.equal(P.analyze(r.state).valid,true);
});

test('Vorgänger gehen vor: ein zu früher Anfang wird nachgeschoben und als Hinweis gemeldet',()=>{
  const st=testhaus();
  const r=S.anwenden(st,[leer({typ:'verschieben',vorgaenge:['t030'],von:'2026-12-01'})]);
  assert.equal(r.ok,true);
  assert.equal(by(r.state).get('t030').start,by(st).get('t030').start);
  assert.match(r.bericht.hinweise.join(' '),/Planlauf 01 · Koordination und Kollisionsklärung kann wegen seiner Vorgänger erst am \d\d\.\d\d\.\d{4} beginnen\./);
});

test('nachziehen holt Nachfolger nach vorn, verschieben um AT, Ende setzen',()=>{
  const st=testhaus();
  // Bauherrenprüfung 5 → 3 AT: ohne nachziehen bleiben die Nachfolger stehen, mit nachziehen rücken sie vor.
  const ohne=S.anwenden(st,[leer({typ:'dauer',vorgaenge:['t060'],at:3})]);
  assert.equal(by(ohne.state).get('t061').start,by(st).get('t061').start);
  const mit=S.anwenden(st,[leer({typ:'dauer',vorgaenge:['t060'],at:3}),leer({typ:'nachziehen',vorgaenge:['t061','t062','t063','t064','m60']})]);
  assert.equal(mit.ok,true,JSON.stringify(mit.fehler));
  assert.ok(by(mit.state).get('m60').end<'2027-03-30');
  const um=S.anwenden(st,[leer({typ:'verschieben',vorgaenge:['t064'],at:-1})]);
  assert.equal(um.ok,true);
  assert.equal(by(um.state).get('t064').start,'2027-03-22','AA+5 von t062 lässt nichts Früheres zu');
  const ende=S.anwenden(st,[leer({typ:'ende',vorgaenge:['t010'],bis:'2026-12-04'})]);
  assert.equal(ende.ok,true,JSON.stringify(ende.fehler));
  assert.deepEqual([by(ende.state).get('t010').end,by(ende.state).get('t010').durationAT],['2026-12-04',17]);
});

test('anlegen, umbenennen, verantwortlich, festhalten, Beziehung löschen, löschen',()=>{
  const st=testhaus();
  const r=S.anwenden(st,[
    leer({typ:'anlegen',neue_id:'neu-1',name:'Planlauf 03 · Nachträge Fachplanung',vorgangsart:'task',vorgaenger:'t055',art:'EA',abstand_at:1,at:5,verantwortlich:'ARC + Fachplaner'}),
    leer({typ:'umbenennen',vorgaenge:['t053'],name:'BRS · Fachbeitrag abschließen'}),
    leer({typ:'verantwortlich',vorgaenge:['t060'],verantwortlich:'Bauherr'}),
    leer({typ:'festhalten',vorgaenge:['m50'],bis:'2027-02-24'}),
    leer({typ:'beziehung_loeschen',vorgaenge:['t032'],vorgaenger:'t031',art:'EA'}),
    leer({typ:'loeschen',vorgaenge:['t024']})]);
  assert.equal(r.ok,true,JSON.stringify(r.fehler));
  const t=by(r.state);
  const n=t.get('neu-1');
  assert.equal(n.group,t.get('t055').group);
  assert.deepEqual([n.start,n.durationAT,n.pred,n.status,n.note],['2027-03-01',5,'t055','Nicht begonnen','']);
  assert.ok(r.state.tasks.findIndex(x=>x.id==='neu-1')>r.state.tasks.findIndex(x=>x.id==='t055'),'hinter ihrer Gruppe');
  assert.equal(t.get('t053').name,'BRS · Fachbeitrag abschließen');
  assert.equal(t.get('t060').owner,'Bauherr');
  assert.equal(t.has('t024'),false);
  assert.ok(!t.get('t032').dependencies.some(d=>d.pred==='t031'));
  assert.deepEqual(r.bericht.verletzungen.map(v=>[v.id,v.art,v.grenze,v.neu]),[['m50','geschützter Termin','2027-02-24',true]]);
  assert.match(S.kurzfassung(r.bericht),/ACHTUNG: 1 Termingrenzen überschritten/);
  assert.equal(P.analyze(r.state).valid,true);
});

test('Fehler werden genau benannt, nichts wird halb angewendet',()=>{
  const st=testhaus();
  const f=schritte=>{const r=S.anwenden(st,schritte);assert.equal(r.ok,false);return r.fehler.map(x=>x.schritt+': '+x.grund).join(' | ')};
  assert.match(f([leer({typ:'zaubern'})]),/^1: Unbekannter Schritt: zaubern$/);
  assert.match(f([leer({typ:'verschieben',vorgaenge:['t999'],at:2})]),/Unbekannte Vorgänge: t999/);
  assert.match(f([leer({typ:'verschieben',vorgaenge:['t021'],at:2,von:'2027-01-11'})]),/genau eines/);
  assert.match(f([leer({typ:'dauer',vorgaenge:['m60'],at:3})]),/Meilenstein hat keine Dauer/);
  assert.match(f([leer({typ:'arbeitsfrei',von:'2027-13-01'})]),/Ungültiges Datum/);
  assert.match(f([leer({typ:'beziehung',vorgaenge:['t001'],vorgaenger:'m60',art:'EA',abstand_at:0})]),/Zyklische Abhängigkeit/);
  assert.match(f([leer({typ:'beziehung_loeschen',vorgaenge:['t001'],vorgaenger:'t002',art:null})]),/Keine solche Beziehung/);
  assert.match(f([leer({typ:'anlegen',neue_id:'t001',name:'Doppelt',at:3,von:'2027-01-11'})]),/schon vergeben/);
  assert.match(f(Array.from({length:41},()=>PAUSE)),/Höchstens 40 Schritte/);
  assert.equal(S.anwenden(st,[]).ok,false);
});

test('Vorschlag und Freigabe: nur auf demselben Stand, dasselbe Ergebnis',()=>{
  const st=testhaus();
  const p=S.preview({state:st,schritte:[PAUSE],revision:3,requestId:'r1',text:'Ich trage die Pause ein.'});
  assert.equal(p.kind,'proposal');
  assert.match(p.text,/^Ich trage die Pause ein\.\n\nVorschau: 30 Termine/);
  assert.deepEqual([p.proposal.kind,p.proposal.status,p.proposal.base_revision,p.proposal.requires_confirmation],['schritte','proposed',3,true]);
  const ok=S.review(p.proposal,st,3);
  assert.equal(ok.ok,true);
  assert.equal(S.stable(ok.state),p.proposal.candidate_fingerprint);
  assert.deepEqual(S.review(p.proposal,st,4),{ok:false,reason:'stale_plan'});
  const anders=JSON.parse(JSON.stringify(st));anders.tasks[3].name='geändert';
  assert.deepEqual(S.review(p.proposal,anders,3),{ok:false,reason:'stale_plan'});
  assert.throws(()=>S.preview({state:st,schritte:[leer({typ:'dauer',vorgaenge:['m60'],at:3})],revision:3,requestId:'r2'}),/Schritt 1: Ein Meilenstein hat keine Dauer: m60/);
  assert.ok(S.liste(p.proposal.bericht).includes('Neu arbeitsfrei: 23.12.2026, 07.01.2027, 08.01.2027'));
});

test('Kontext für die KI: Dauer, Vorgänger, Puffer, Kalender und Freigabe-Meilenstein; Rechnen ohne Plan-Kopie',()=>{
  const st=testhaus();
  const k=S.kontext(st,{heute:'2026-12-07',ausgewaehlt:'t021'});
  assert.deepEqual(k.projekt.freigabe_meilenstein,{id:'m60',name:by(st).get('m60').name,datum:'2027-03-30'});
  assert.ok(k.kalender.arbeitsfrei.includes('2026-12-24')&&!k.kalender.arbeitsfrei.includes('2026-12-23'));
  const t021=k.vorgaenge.find(v=>v.id==='t021');
  assert.deepEqual([t021.dauer_at,t021.vorgaenger,t021.art],[15,[{id:'t020',art:'EA',abstand_at:1}],'Vorgang']);
  assert.equal(typeof t021.puffer_at,'number');
  const r=S.rechnen(st,[PAUSE]);
  assert.equal(r.ok,true);
  assert.equal(r.freigabe.nachher,'2027-04-02');
  assert.equal(r.geaendert.find(g=>g.id==='t021').nachher,'2026-12-17..2027-01-25');
  assert.ok(!('state' in r));
  assert.deepEqual(S.rechnen(st,[leer({typ:'dauer',vorgaenge:['m60'],at:3})]),{ok:false,fehler:[{schritt:1,grund:'Ein Meilenstein hat keine Dauer: m60'}]});
});

test('Vorgänge vor den Projektbeginn: der Projektbeginn zieht mit, sonst fielen sie aus Ansicht und Druck',()=>{
  // 16.12.2026: «Start LPH 5 September 2026» verschob die Vorgänge richtig, der Projektbeginn blieb aber am 02.11.
  const st=testhaus();
  const r=S.anwenden(st,[leer({typ:'verschieben',vorgaenge:['m00'],von:'2026-09-01'}),
    leer({typ:'nachziehen',vorgaenge:['t001','t002','t003','m01','t010','t011','t012','t013','m10']})]);
  assert.equal(r.ok,true,JSON.stringify(r.fehler));
  const t=by(r.state);
  assert.equal(t.get('m00').start,'2026-09-01');
  assert.equal(t.get('m10').end,'2026-10-08');
  assert.equal(r.state.project.start,'2026-09-01','Projektbeginn folgt dem frühesten Vorgang');
  assert.equal(st.project.start,'2026-11-02','die Vorlage bleibt unverändert');
  assert.deepEqual(r.bericht.beginn,{vorher:'2026-11-02',nachher:'2026-09-01'});
  assert.match(S.kurzfassung(r.bericht),/Projektbeginn 02\.11\.2026 → 01\.09\.2026/);
  assert.ok(S.liste(r.bericht).includes('Projektbeginn: 02.11.2026 → 01.09.2026'));
  // Später beginnen verschiebt den Projektbeginn nicht nach hinten.
  const spaeter=S.anwenden(st,[leer({typ:'verschieben',vorgaenge:['m00'],von:'2026-11-09'})]);
  assert.equal(spaeter.ok,true,JSON.stringify(spaeter.fehler));
  assert.equal(spaeter.state.project.start,'2026-11-02');
  assert.deepEqual(spaeter.bericht.beginn,{vorher:'2026-11-02',nachher:'2026-11-02'});
  assert.doesNotMatch(S.kurzfassung(spaeter.bericht),/Projektbeginn/);
});

test('Editor und KI rechnen mit denselben Dateien (Kopien im Edge Function gleich)',()=>{
  assert.equal(read('supabase/functions/_shared/terminplan-schritte.js'),read('terminplan-schritte.js'));
  assert.equal(read('supabase/functions/_shared/terminplan-planning.js'),read('terminplan-planning.js'));
});
