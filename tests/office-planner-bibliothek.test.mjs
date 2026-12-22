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
