// Bis wann eine Entscheidung gebraucht wird (23.12.2026): der Vorgang des Terminplans, an dem sie hängt, wie lange sie warten kann, und der
// Satz, den die Bauherrschaft in Pages liest, wenn das Büro ihn einschaltet. Gerechnet mit dem echten Netzplan; erfundene Pläne.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const E=require('../entscheidung-termin-kern.js'),K=require('../projektdokumente-kern.js'),B=require('../besprechung-kern.js'),C=require('../projekt-check-kern.js');require('../terminplan-planning.js');const P=globalThis.TBATerminplanPlanning;
const ab=(pred,lagDays=0)=>[{pred,rel:'EA',lagDays}],ms=(id,name,tag,dependencies=[],x={})=>({id,name,type:'milestone',start:tag,end:tag,dependencies,...x});
// Ein Plan ohne Feiertage: entschieden wird am Fr 15.01., die Vergabe beginnt erst am 01.02. und braucht vier Wochen, der Bezug hängt genau an
// ihr. Der Netzplan lässt eine Entscheidung noch am selben Tag gelten, an dem beginnt, was auf sie wartet: Mo 01.02.
const wege=(a,b)=>{let n=0;for(const d=new Date(a+'T12:00:00Z');d.toISOString().slice(0,10)<b;){d.setUTCDate(d.getUTCDate()+1);if(d.getUTCDay()%6)n++}return n};
const plan=(x={},mehr=[])=>({id:'plan-0001',phase:'LPH8',state:{project:{start:'2027-01-04',end:'2027-03-26',calendar:{nonWorkingDates:[]},...x},tasks:[ms('e','Entscheidung Bauherrschaft: Fenster (Profil, Farbe, Glas)','2027-01-15'),{id:'v',name:'Fenster vergeben',type:'task',start:'2027-02-01',end:'2027-02-26',dependencies:ab('e')},ms('b','Bezug · Übergabe','2027-03-26',ab('v',wege('2027-02-26','2027-03-26'))),...mehr]}});
const D={termin:'plan-0001/e',bis:''};

test('Woran sie hängt: am gewählten Vorgang, sonst am Meilenstein aus «bis»; ein eigener Tag gilt vor',()=>{
  const p=plan(),lph3={id:'plan-0003',phase:'LPH3',state:{project:{},tasks:[ms('t9','M05 · Entscheidungsbesprechung','2027-03-09')]}},lph5={id:'plan-0005',phase:'LPH5',state:{project:{},tasks:[ms('t8','M05 · Anderes','2027-06-01')]}};
  assert.equal(E.vorgangZu(D,[p]).t.id,'e');assert.equal(E.bis(D,[p]),'2027-01-15');assert.equal(E.bis({...D,bis:'2027-01-20'},[p]),'2027-01-20');assert.equal(E.bis({bis:'M05'},[lph5,p,lph3]),'2027-03-09','der Plan der LPH 3 zuerst');
  assert.equal(E.bis({bis:'M05'},[{...lph3,state:{...lph3.state,project:{entwurf:true}}}]),'','ein Meilenstein aus einem Entwurf gilt nicht');assert.equal(E.vorgangZu({termin:'plan-0001/gibtsnicht'},[p]),null);assert.equal(E.bis({termin:'anderer/e'},[p]),'');assert.equal(E.bis({},[p]),'');
});
test('Wie lange sie warten kann: bis zum letzten Tag, der nichts verschiebt, und was dann rückt',()=>{
  const r=E.raum(D,[plan()],P);assert.deepEqual([r.grund,r.bis,r.spaetestens,r.ende],['','2027-01-15','2027-02-01',{name:'Bezug',datum:'2027-03-26'}]);
  // Gegenprobe mit dem Netzplan: Am letzten Tag hält das Ende, einen Arbeitstag später nicht mehr.
  assert.equal(P.simulateFinishDelay(plan().state,'e',r.puffer).projectFinishDeltaAT,0);assert.equal(P.simulateFinishDelay(plan().state,'e',r.puffer+1).projectFinishDeltaAT,1);
  assert.equal(E.raum({},[plan()],P).grund,'ohne');assert.equal(E.raum(D,[plan({entwurf:true})],P).grund,'entwurf');const fertig=plan();fertig.state.tasks[0].status='Abgeschlossen';assert.equal(E.raum(D,[fertig],P).grund,'erledigt');
  const lose=plan();lose.state.tasks[1].dependencies=[];assert.equal(E.raum(D,[lose],P).grund,'nichts','hängt nichts an ihr, wäre jeder Spielraum falsch');const krumm=plan();krumm.state.tasks[1].start='2027-01-11';assert.equal(E.raum(D,[krumm],P).grund,'netz');assert.equal(E.raum(D,[plan()],null).grund,'netz');
  // Hat der Bezug noch Luft, zählt der zugesagte Termin davor; Optionales ist nicht das Ende.
  const zugesagt=plan();zugesagt.state.tasks[1].protectedDate='2027-02-26';zugesagt.state.tasks[2].dependencies=ab('v',wege('2027-02-26','2027-03-26')-6);const z=E.raum(D,[zugesagt],P);assert.deepEqual([z.spaetestens,z.ende_fest,z.ende.name],['2027-02-01',true,'Fenster vergeben']);
  const wahl=plan({end:'2027-04-30'},[ms('o','Optionaler Folgeplanlauf','2027-04-30',ab('b',wege('2027-03-26','2027-04-30')))]);assert.equal(E.raum(D,[wahl],P).ende.name,'Bezug');
});
test('Mehr als ein halbes Jahr Luft: auch dann steht da, was sich verschiebt',()=>{
  const lang=plan({end:'2027-12-17'});lang.state.tasks[1]={...lang.state.tasks[1],start:'2027-10-04',end:'2027-10-29'};Object.assign(lang.state.tasks[2],{start:'2027-12-17',end:'2027-12-17',dependencies:ab('v',wege('2027-10-29','2027-12-17'))});const r=E.raum(D,[lang],P);assert.ok(r.puffer>130,String(r.puffer));assert.equal(r.ende.name,'Bezug');assert.match(E.satz(r),/nach dem \d\d\.\d\d\.2027 verschiebt sich auch «Bezug»/);
});
test('In Worten für die Bauherrschaft: zwei Tage, keine Zahl von Arbeitstagen; ohne Netzplan und im Entwurf nichts',()=>{
  const r=E.raum(D,[plan()],P),knapp=plan();knapp.state.tasks[1].start='2027-01-15';knapp.state.tasks[1].end='2027-02-11';knapp.state.tasks[2].dependencies=ab('v',wege('2027-02-11','2027-03-26'));const k=E.raum(D,[knapp],P);
  assert.equal(E.satz(r,'2026-12-23'),'Entscheiden Sie bis 15.01.2027, bleibt alles wie geplant. Kommt Ihre Entscheidung später, rücken die nächsten Schritte nach; nach dem 01.02.2027 verschiebt sich auch «Bezug» (geplant am 26.03.2027).');
  assert.equal(E.satz(k,'2026-12-23'),'Entscheiden Sie bis 15.01.2027, bleibt alles wie geplant. Jeder Tag danach verschiebt «Bezug» (geplant am 26.03.2027).');
  assert.equal(E.satz(r,'2027-01-20'),'Geplant war Ihre Entscheidung bis 15.01.2027. Kommt sie bis 01.02.2027, bleibt es bei «Bezug» am 26.03.2027.');assert.equal(E.satz(r,'2027-02-03'),'Geplant war Ihre Entscheidung bis 15.01.2027. Mit jedem weiteren Tag verschiebt sich jetzt «Bezug» (geplant am 26.03.2027).');
  for(const h of ['2026-12-23','2027-01-20','2027-02-03'])assert.doesNotMatch(E.satz(r,h),/Arbeitstag|Puffer/);assert.equal(E.satz(E.raum(D,[plan({entwurf:true})],P)),'');assert.equal(E.satz(E.raum({...D,bis:'2027-02-20'},[plan()],P)),'','hat das Büro einen späteren Tag genannt, widerspricht Pages ihm nicht');
  assert.equal(E.intern(r),'Im Terminplan: «Entscheidung Bauherrschaft: Fenster (Profil, Farbe, Glas)», 15.01.2027. Kann 11 Arbeitstage warten, bis 01.02.2027; danach verschiebt sich «Bezug» (26.03.2027).');assert.match(E.intern(k),/Kein Puffer: Jeder Tag später verschiebt «Bezug»/);assert.match(E.intern(E.raum({...D,bis:'2027-02-20'},[plan()],P)),/Eingetragen ist der 20\.02\.2027; gebraucht wird sie spätestens am 01\.02\.2027/);assert.match(E.intern(E.raum(D,[plan({entwurf:true})],P)),/nach «Freigeben»/);
});
test('Aus dem Terminplan in die Liste: je Entscheidung eine Zeile, keine zweimal; zur Wahl steht Passendes zuerst',()=>{
  const p=plan({},[ms('e2','Entscheidung Bauherrschaft: Sanitärobjekte (vor der Detailplanung der Bäder)','2027-01-12'),ms('m','M04 · Kostenbesprechung','2027-02-01'),ms('f','Entscheidung Bauherrschaft: Dach','2027-01-08',[],{status:'Abgeschlossen'}),ms('i','Entscheidung intern vorbereiten','2027-01-09')]),l=E.ausTerminplan([p]);
  assert.deepEqual(l.map(x=>[x.datum,x.daten.thema,x.daten.anlass,x.daten.termin,x.daten.status,x.daten.bis]),[['2027-01-12','Sanitärobjekte','Vor der Detailplanung der Bäder.','plan-0001/e2','vorbereitet',''],['2027-01-15','Fenster','Zu entscheiden: Profil, Farbe, Glas.','plan-0001/e','vorbereitet','']]);
  assert.deepEqual(E.ausTerminplan([p],[{daten:{termin:'plan-0001/e2'}},{daten:{thema:'fenster'}}]),[]);assert.deepEqual(E.kandidaten([p]).map(x=>x.ref.split('/')[1]),['i','e2','e','m','b']);
  const felder=Object.keys(K.leereZeile('entscheidungsliste'));for(const x of l)for(const f of felder)assert.ok(f in x.daten,f+' wie eine neue Zeile');
});
test('Listen, Gespräch und «Braucht Sie» folgen demselben Tag; ein Entwurf macht nichts überfällig',()=>{
  const p=plan(),t=p.state.tasks[0],setze=entwurf=>K.setzeTerminplan([{id:t.id,name:t.name,datum:t.start,phase:'LPH8',plan:p.id,entwurf}]);try{
    setze(false);assert.deepEqual(K.entscheidungTermin(D),{datum:'2027-01-15',quelle:'terminplan',name:t.name,entwurf:false});assert.equal(K.entscheidungTermin({...D,bis:'2027-01-20'}).datum,'2027-01-20');assert.equal(K.ueberfaellig('entscheidungsliste',{...D,status:'vorgelegt'},'2027-01-16'),true);assert.equal(K.zellText('entscheidungsliste','bis',D),'15.01.2027');
    setze(true);assert.equal(K.entscheidungTermin(D).datum,'2027-01-15');assert.equal(K.ueberfaellig('entscheidungsliste',{...D,status:'vorgelegt'},'2027-01-16'),false);
  }finally{K.setzeTerminplan([])}
  const ag={name:'Familie Muster',rolle:'auftraggeber'},zeile={id:'e1',nr:1,daten:{...D,thema:'Fenster',status:'vorgelegt',optionen:[]}},g=B.tagesordnung({heute:'2027-01-04',datum:'2027-01-08',mit:[ag,{name:'Anna',rolle:'team'}],plaene:[p],listen:{entscheidungsliste:[zeile]},termin:()=>''}),q=[...g.punkte,...g.weitere].find(x=>x.id==='e:e1');
  assert.deepEqual([q.bis,q.code],['2027-01-15','plan-0001/e']);assert.equal(B.spielraum({plaene:[p],code:q.code,planung:P}).puffer,11);assert.match(B.folge({plaene:[p],code:q.code,bis:'2027-02-05',planung:P}).text,/«Bezug · Übergabe»|«Bezug»/);assert.equal(B.spielraum({plaene:[plan({entwurf:true})],code:q.code,planung:P}),null);
  const f=C.pruefe({heute:'2027-01-12',plaene:[p],listen:{entscheidungsliste:[zeile]}},{}).find(x=>x.schluessel.startsWith('entscheidung:'));assert.match(f.titel,/^Fenster: bis 15\.01\.2027/);assert.ok(!C.pruefe({heute:'2027-01-12',plaene:[plan({entwurf:true})],listen:{entscheidungsliste:[zeile]}},{}).some(x=>x.schluessel.startsWith('entscheidung:')));
});
test('Eine Frage der Bauherrschaft aus Pages steht im nächsten Gespräch mit ihr auf der Tagesordnung, bis sie gelöst ist',()=>{
  const ag={name:'Familie Muster',rolle:'auftraggeber'},g=(status,mit=[ag])=>{const t=B.tagesordnung({heute:'2027-01-04',datum:'2027-01-08',mit:[...mit,{name:'Anna',rolle:'team'}],listen:{klaerungsliste:[{id:'k1',nr:4,daten:{sachverhalt:'Wann beginnt der Rohbau?',verantwortlich:'ARCH',disziplinen:['AG'],ag:'nein',status}}]}});return [...t.punkte,...t.weitere].map(p=>p.titel)};
  assert.deepEqual(g('offen'),['Wann beginnt der Rohbau?']);assert.deepEqual(g('gelöst'),[]);assert.deepEqual(g('offen',[{name:'Tragwerk',rolle:'fachplaner',disziplin:'TWP'}]),[],'nicht im Gespräch mit den Fachplanern');assert.match(read('supabase/migrations/20261223100000_office_pages_fragen.sql'),/'disziplinen', '\["AG"\]'::jsonb/);
});
test('Dieselben Dateien auf Seite und Server; geladen, wo gerechnet wird; keine Namen von Projekten',()=>{
  assert.equal(read('entscheidung-termin-kern.js'),read('supabase/functions/_office/entscheidung-termin-kern.js'));assert.equal(read('projektdokumente-kern.js'),read('supabase/functions/office-dokumente-ai/projektdokumente-kern.js'));
  for(const [html,seite] of [['projektdokumente.html','projektdokumente.js'],['austausch.html','besprechung-kern.js']]){const h=read(html),i=['terminplan-planning.js','entscheidung-termin-kern.js',seite].map(f=>h.indexOf('src="./'+f+'?v='));assert.ok(i.every(x=>x>0)&&i[1]<i[2],html)}
  const k=read('entscheidung-termin-kern.js');assert.doesNotMatch(k,/bernried|höhenweg|reichenau|nagy|schönmeyer|aßmann/i);assert.doesNotMatch(k,/document\.|fetch\(/);
});
