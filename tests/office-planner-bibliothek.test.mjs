// Planner · Karten aus der Bibliothek (22.12.2026): der reine Teil. Die Zuordnung zum Terminplan gilt nur, wenn ID und Name
// passen; alles andere entscheidet eine Person. Erfundenes Projekt, die echten Muster des Büros.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),L=require('../app/planner-bibliothek.js'),S=require('../app/planner-terminplan-sync.js');
const lies=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const bib=lies('app/data/muster-planner-lph5-v0.1.json');
const muster=lies('supabase/seed/terminplan-templates.json').filter(t=>t.phase==='LPH5').at(-1).state;
const kopie=x=>JSON.parse(JSON.stringify(x));
const plan=(aendern=()=>{})=>{const s=kopie(muster);aendern(s);return {id:'plan-1',state:s}};

test('ein Plan aus dem Muster: jede Karte findet ihren Vorgang',()=>{
  const r=L.pruefen({bib,muster,plan:plan(),heute:'2026-01-01'});
  assert.equal(r.zahlen.karten,45);assert.equal(r.zahlen.pruefen,0);assert.equal(r.zahlen.ohne,0);assert.equal(r.zahlen.sicher,45);
  assert.ok(r.karten.every(k=>k.faellig),'mit Termin');
});

test('dieselbe ID mit anderem Namen gilt nicht: der Vorschlag kommt aus dem Namen, eine Person entscheidet',()=>{
  const p=plan(s=>{
    const ids=['t010','t011'].filter(i=>s.tasks.some(t=>t.id===i));
    const [a,b]=ids.map(i=>s.tasks.find(t=>t.id===i));
    // Vertauschte Namen, wie in einem gewachsenen Plan: die ID zeigt jetzt auf etwas anderes.
    [a.name,b.name]=[b.name,a.name];
  });
  const r=L.pruefen({bib,muster,plan:p});
  const betroffen=r.karten.filter(k=>(k.karte.schedule?.executes||[]).some(i=>i==='t010'||i==='t011'));
  assert.ok(betroffen.length);
  for(const k of betroffen)for(const x of k.refs.filter(x=>x.muster==='t010'||x.muster==='t011')){
    assert.equal(p.state.tasks.find(t=>t.id===x.id).name,x.name,'nach dem Namen zugeordnet, nicht nach der ID');
  }
});

test('ein Vorgang, den es im Projekt nicht gibt: Karte ohne Termin, nichts wird erfunden',()=>{
  const p=plan(s=>{s.tasks=s.tasks.filter(t=>t.id!=='m55')});
  const r=L.pruefen({bib,muster,plan:p}),k=r.karten.find(k=>k.refs.some(x=>x.muster==='m55'));
  assert.notEqual(k.gruppe,'sicher');
  assert.equal(L.pruefen({bib,muster,plan:null}).zahlen.ohne,45,'ohne Terminplan alle ohne Termin');
});

test('Zeilen: Buckets in der Reihenfolge der Bibliothek, Prüfpunkte mit Codes, die Verbindung zum Terminplan, nie doppelt',()=>{
  const p=plan(),r=L.pruefen({bib,muster,plan:p,heute:'2026-01-01'}),wahl=new Map([[r.karten[0].code,{fertig:true}],[r.karten[1].code,{weg:true}],[r.karten[2].code,{vorgang:''}]]);
  const z=L.zeilen({phase:'LPH5',bib,plan:p,projekt:'p1',ergebnis:r,wahl,vorhandeneBuckets:[{id:'b0',name:'Projektorganisation',sort_order:30}],psp:S.pspMap(p.state),jetzt:'2026-12-22T10:00:00.000Z'});
  assert.deepEqual(z.buckets.map(b=>b.schluessel),bib.buckets.map(b=>b.id));
  assert.ok(z.buckets.every((b,i)=>b.zeile.sort_order===40+10*i),'hinter den vorhandenen Buckets');
  assert.ok(z.buckets.every(b=>typeof b.zeile.description==='string'&&typeof b.zeile.terminplan_ref==='string'));
  assert.equal(z.karten.length,44);
  const [a,,]=z.karten,k0=r.karten[0];
  assert.equal(a.zeile.client_key,'lph5-bibliothek:p1:'+k0.code);assert.equal(a.zeile.work_status,'completed');assert.equal(a.zeile.completed_at,'2026-12-22T10:00:00.000Z');
  assert.deepEqual(a.zeile.checklist.map(c=>c.id),k0.karte.checkCodes);assert.ok(a.zeile.checklist.every(c=>c.done===false),'Prüfpunkte bleiben offen, auch bei einer erledigten Karte');
  const ohne=z.karten.find(k=>k.code===r.karten[2].code).zeile;
  assert.equal(ohne.due_date,null);assert.equal(ohne.metadata.office_planner.terminplan,undefined);
  const mit=z.karten.find(k=>k.zeile.metadata.office_planner.terminplan?.executes?.length).zeile,link=mit.metadata.office_planner.terminplan;
  assert.equal(link.instance_id,'plan-1');assert.match(mit.metadata.office_planner.terminplan_psp,/^\d{2}\.\d{2}/);
  // Dieselbe Regel wie «Termine aus Terminplan»: nach dem Anlegen gibt es dort nichts zu ändern.
  const danach=S.plan(z.karten.map((k,i)=>({id:'t'+i,...k.zeile})),p);
  assert.equal(danach.changes.length,0);assert.equal(danach.missing.length,0);
  // Ein zweiter Klick legt nichts doppelt an.
  const nochmal=L.pruefen({bib,muster,plan:p,vorhanden:z.karten.map(k=>k.zeile)});
  assert.equal(nochmal.zahlen.karten,1);assert.equal(nochmal.schon.length,44);
});

test('bedingte Karten sind als solche erkennbar; der Regelfall nicht',()=>{
  const r=L.pruefen({bib,muster,plan:plan()});
  assert.equal(r.karten.filter(k=>k.bedingt).length,5);assert.ok(r.karten.filter(k=>k.bedingt).every(k=>/^Bedingt/.test(k.umfang)));
});

test('Karten von vor dem Terminplan bekommen ihren Termin nachträglich',()=>{
  const ohne=L.pruefen({bib,muster,plan:null}),z=L.zeilen({phase:'LPH5',bib,plan:null,projekt:'p1',ergebnis:ohne});
  const da=z.karten.map((k,i)=>({id:'t'+i,updated_at:'x',...k.zeile}));da[0].completed_at='2026-01-01';
  const r=L.pruefen({bib,muster,plan:plan(),vorhanden:da});
  assert.equal(r.zahlen.karten,0);assert.equal(r.verbinden.length,44,'die erledigte bleibt');
  assert.ok(r.verbinden.every(v=>v.link.instance_id==='plan-1'&&v.faellig));
});

test('Rückweg: sind alle Karten eines Vorgangs erledigt, lässt er sich abschließen; vorher nicht',()=>{
  const p=plan(),r=L.pruefen({bib,muster,plan:p}),z=L.zeilen({phase:'LPH5',bib,plan:p,projekt:'p1',ergebnis:r});
  const karten=z.karten.map((k,i)=>({id:'t'+i,...k.zeile}));
  assert.deepEqual(L.abschliessbar(karten,p),[]);
  const id=karten.find(k=>k.metadata.office_planner.terminplan?.executes?.length).metadata.office_planner.terminplan.executes[0];
  const seine=karten.filter(k=>k.metadata.office_planner.terminplan?.executes?.includes(id));
  seine.forEach((k,i)=>{k.completed_at='2027-02-0'+(i+1)+'T09:00:00Z'});
  const a=L.abschliessbar(karten,p);
  assert.ok(a.some(x=>x.id===id&&x.karten===seine.length&&x.ist==='2027-02-0'+seine.length));
  const neu=L.mitAbschluss(p.state,a.filter(x=>x.id===id)),t=neu.tasks.find(t=>t.id===id);
  assert.equal(t.status,'Abgeschlossen');assert.equal(t.progress,100);assert.equal(t.actualEnd,'2027-02-0'+seine.length);
  assert.equal(p.state.tasks.find(t=>t.id===id).status===t.status,false,'der Plan selbst bleibt unverändert, bis jemand zustimmt');
  assert.equal(L.abschliessbar(karten,{id:'plan-1',state:neu}).some(x=>x.id===id),false);
});

// ---------- LPH 6 und 7 je Vergabeeinheit (23.12.2026) ----------
const {MUSTER:VG}=await import('../scripts/vergabe/muster.mjs'),bib67=JSON.parse(fs.readFileSync(new URL('../app/data/muster-planner-lph67-v0.1.json',import.meta.url),'utf8')),vplan=()=>({id:'plan-6',state:JSON.parse(JSON.stringify(VG))});
test('Vergabeeinheiten: in der Reihenfolge ihres Beginns; was fertig ist, was da ist, was bald beginnt',()=>{
  const p=vplan(),alle=L.einheiten(p,{heute:'2027-06-01'}),e=id=>alle.find(x=>x.id===id);assert.equal(alle.length,25,'24 Einheiten und die Grundlagen');assert.deepEqual(alle.map(x=>x.beginn),[...alle.map(x=>x.beginn)].sort());
  assert.deepEqual([e('VE 05').titel,e('VE 05').beginn,e('VE 05').fach,e('VE 05').bald,e('VE 09').fach,e('VE 09').bald],['Fenster und Außentüren','2027-07-05',false,true,true,false]);assert.ok(!alle.some(x=>/Bauzeitenplan/.test(x.titel)),'die Termine zur Orientierung sind keine Vergabe');
  for(const t of p.state.tasks.filter(t=>t.ve==='02'))Object.assign(t,{status:'Abgeschlossen'});const x=L.einheiten(p,{heute:'2027-06-01',vorhanden:[{metadata:{office_planner:{task_code:'VE05.S3'}}},{metadata:{office_planner:{task_code:'L3.BTK.1'}}}]});
  assert.equal(x.find(y=>y.id==='VE 02').fertig,true);assert.deepEqual(x.filter(y=>y.da).map(y=>y.id),['VE 05']);
});
test('Je Vergabe fünf Karten, zusammen alle Prüfpunkte der Bibliothek; stellt die Fachplanung das LV auf, wird es geprüft statt geschrieben',()=>{
  const p=vplan(),alle=L.einheiten(p),b=L.jeVergabe(bib67,alle.filter(e=>['VE 00','VE 05','VE 09'].includes(e.id))),punkte=(...ids)=>bib67.buckets.flatMap(x=>x.tasks).filter(t=>ids.includes(t.id)).flatMap(t=>t.checkCodes),[grund,fe,hls]=b.buckets;
  assert.deepEqual([grund.tasks.length,fe.tasks.length,hls.tasks.length],[3,5,5]);assert.deepEqual(fe.tasks.map(t=>t.id),['VE05.S2','VE05.S3','VE05.S4','VE05.S5','VE05.S6']);
  const jeEinheit=bib67.buckets.filter(x=>x.id!=='S1').flatMap(x=>x.tasks.map(t=>t.id));assert.deepEqual(fe.tasks.flatMap(t=>t.checkCodes),punkte(...jeEinheit.filter(id=>id!=='L6.FPL.1')),'kein Prüfpunkt fehlt');assert.deepEqual(hls.tasks[0].checkCodes,punkte('L6.SST.1','L6.FPL.1'));
  // Zusammen tragen die Karten jeden Vorgang des Büros; die Entscheidung der Bauherrschaft hat ihre eigene Liste.
  assert.deepEqual([...new Set(fe.tasks.flatMap(t=>t.schedule.executes))].sort(),p.state.tasks.filter(t=>t.ve==='05'&&t.schritt!=='entscheidung').map(t=>t.id).sort());
  const r=L.pruefen({bib:b,muster:p.state,plan:p,heute:'2027-06-01'}),z=L.zeilen({phase:'LPH6',bib:b,plan:p,projekt:'p1',ergebnis:r});assert.equal(r.zahlen.sicher,13);assert.equal(new Set(z.karten.map(k=>k.zeile.client_key)).size,13);assert.ok(z.karten.every(k=>k.zeile.due_date&&/^lph67-bibliothek:p1:VE\d\d\.S\d$/.test(k.zeile.client_key)));
  assert.deepEqual(z.buckets.map(x=>x.zeile.name),['VE 00 · Grundlagen der Vergabe','VE 05 · Fenster und Außentüren','VE 09 · Heizung, Lüftung, Sanitär']);
  // Eine eigene Vergabe des Projekts, die das Muster nicht kennt, geht genauso.
  p.state.groups.push({id:'g31',name:'Kunst am Bau'});p.state.tasks.push({id:'ve31_lv',ve:'31',schritt:'lv',group:'g31',name:'LV Kunst',start:'2027-07-01',end:'2027-07-09'});const e=L.einheiten(p).find(x=>x.id==='VE 31'),k=L.pruefen({bib:L.jeVergabe(bib67,[e]),muster:p.state,plan:p}).karten;assert.deepEqual(k.map(x=>[x.code,x.gruppe,x.faellig]),[['VE31.S2','sicher','2027-07-09']]);
});
