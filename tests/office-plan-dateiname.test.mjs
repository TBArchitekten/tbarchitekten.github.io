// Plan aus dem Dateinamen (22.12.2026, Claude; Edgar Martínez: neue Projekte tragen den Planschlüssel des Office, die
// Nummer kommt immer aus der Projektnummer). Erfundene Projektnummern; die ältere Schreibweise wie in den Planköpfen.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const require=createRequire(import.meta.url),P=require('../plan-dateiname.js'),K=require('../projektdokumente-kern.js');
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const kurz=(n,o)=>{const x=P.lesen(n,o);return [x.nummer,x.index,x.titel,x.massstab,x.gruppe]};

test('Planschlüssel des Office: Nummer, Index, Titel und Maßstab; die Projektnummer wird nie zum Maßstab',()=>{
  // Der gefundene Fehler: «2701-2-…» wurde als Titel «270 -GR-EG-01» im Maßstab 1:2 gelesen.
  assert.deepEqual(kurz('2701-2-GR-EG-01_VA01.pdf'),['2701-2-GR-EG-01','VA01','','','grundrisse']);
  for(const nr of ['2701','2711','2821','2991'])for(const lph of '12358')
    assert.deepEqual(kurz(nr+'-'+lph+'-SC-AA-01.pdf'),[nr+'-'+lph+'-SC-AA-01','','','','schnitte'],nr+' LPH '+lph);
  assert.deepEqual(kurz('2701-5-DT-FAS-12_b.pdf'),['2701-5-DT-FAS-12','b','','','details']);
  assert.deepEqual(kurz('2701-2-LP-01_VA2 Lageplan 1-500.pdf'),['2701-2-LP-01','VA02','Lageplan','1:500','lage']);
  assert.deepEqual(kurz('2701_2_AN_S_01 - Ansicht Süd (1-100).pdf'),['2701-2-AN-S-01','','Ansicht Süd','1:100','ansichten']);
  assert.deepEqual(kurz('2701-LPH5-GR-1OG-01 Index c.pdf'),['2701-5-GR-1OG-01','c','','','grundrisse']);
  assert.deepEqual(kurz('ABC-3-SC-AA-01_VA01.pdf',{kennungen:['ABC']}),['ABC-3-SC-AA-01','VA01','','','schnitte'],'eigenes Kürzel der Planliste');
  assert.equal(P.lesen('ABC-3-SC-AA-01_VA01.pdf').nummer,'','ein fremdes Kürzel ist keine Plannummer');
  assert.deepEqual([P.lesen('2701-2-GR-EG-01.pdf').projekt,P.lesen('2701-2-GR-EG-01.pdf').lph],['2701','2']);
});

test('Ältere Schreibweise der Planköpfe und freie Namen',()=>{
  assert.deepEqual(kurz('GR_EG_001-Grundriss-EG_VA01.pdf'),['GR_EG_001','VA01','Grundriss EG','','grundrisse']);
  assert.deepEqual(kurz('AN_SO_001-Ansicht-SO_-Schnitt-F_VA02.pdf'),['AN_SO_001','VA02','Ansicht SO - Schnitt F','','ansichten']);
  assert.deepEqual(kurz('SN_CC_001-Schnitt-C_-D_VA01.pdf'),['SN_CC_001','VA01','Schnitt C - D','','schnitte']);
  assert.deepEqual(kurz('GR_xx_001-Nachweis-Nettofläche_VA01.pdf'),['GR_xx_001','VA01','Nachweis Nettofläche','','nachweise']);
  assert.deepEqual(kurz('ARC_2701_3_GR_EG_001_VA02.pdf'),['GR_EG_001','VA02','','','grundrisse']);
  // Freie Namen wie in Präsentationen: «OG 1 1-100» ist Titel und Maßstab, «TG-1.UG» kein Maßstab.
  assert.deepEqual(kurz('Grundriss OG 1 1-100.pdf'),['','','Grundriss OG 1','1:100','grundrisse']);
  assert.deepEqual(kurz('Variante A - Schemagrundriss TG-1.UG 1-200.pdf'),['','','Variante A - Schemagrundriss TG-1.UG','1:200','grundrisse']);
  assert.deepEqual(kurz('Lageplan mit Abstandsflächen 1-500.pdf'),['','','Lageplan mit Abstandsflächen','1:500','lage']);
  assert.deepEqual(kurz('Schwarzplan.pdf'),['','','Schwarzplan','','lage']);
  assert.equal(P.lesen('Schnitt 1-7.pdf').massstab,'','nur übliche Maßstäbe');
});

test('Zeile der Planliste und derselbe Plan: über Nummer, auch in anderer Phase oder Schreibweise; Titel vergleichbar',()=>{
  K.setzePlanschluessel({kuerzel:'2701',lph:'2'});
  const z=[{id:'a',daten:{planart:'GR',geschoss:'EG',lfd:'1',titel:'Grundriss Erdgeschoss'}},{id:'b',daten:{planart:'SC',geschoss:'CC',lfd:'1',titel:'Schnitt C-C'}},
    {id:'c',daten:{planart:'LP',geschoss:'–',lfd:'1',titel:'Lageplan'}},{id:'d',daten:{planart:'GR',geschoss:'DG',lfd:'1',titel:'Grundriss Dachgeschoss',plannummer:'A-7'}}];
  const id=n=>P.zeileZu(P.lesen(n),z,K.plannummer)?.id||null;
  assert.equal(id('2701-2-GR-EG-01_VA01.pdf'),'a');
  assert.equal(id('2701-3-GR-EG-01_VA01.pdf'),'a','dieselbe Zeichnung in der nächsten Phase');
  assert.equal(id('GR_EG_001-Grundriss-EG_VA01.pdf'),'a');
  assert.equal(id('SN_CC_001-Schnitt-C_-D_VA01.pdf'),'b','SN heißt im Office SC');
  assert.equal(id('2701-2-LP-01.pdf'),'c');
  assert.equal(id('Grundriss EG.pdf'),null,'ohne Nummer keine Zeile');
  // Ein Haus mit einem Obergeschoss: «OG» und «1OG» sind derselbe Plan. Gibt es ein zweites, wird nicht geraten.
  const haus=(...g)=>g.map((geschoss,i)=>({id:geschoss,daten:{planart:'GR',geschoss,lfd:'1',titel:'x'+i}})),og=(n,l)=>P.zeileZu(P.lesen(n),l,K.plannummer)?.id||null;
  assert.equal(og('2701-3-GR-OG-01_VA01.pdf',haus('EG','1OG')),'1OG');assert.equal(og('2701-3-GR-1OG-01_VA01.pdf',haus('EG','OG')),'OG');assert.equal(og('2701-3-GR-UG-01_VA01.pdf',haus('1UG','EG','OG')),'1UG');
  assert.equal(og('2701-3-GR-OG-01_VA01.pdf',haus('EG','1OG','2OG')),null);assert.equal(og('2701-3-GR-2OG-01_VA01.pdf',haus('EG','1OG','2OG')),'2OG');assert.equal(og('2701-3-SC-OG-01_VA01.pdf',haus('EG','1OG')),null,'nur dieselbe Planart');
  assert.equal(P.titelSchluessel('Ansicht SO / Schnitt F'),P.titelSchluessel('Ansicht SO - Schnitt F'));
  assert.equal(P.titelSchluessel('Grundriss EG · Variante II'),P.titelSchluessel('Grundriss EG VAR II'));
  assert.deepEqual([['GR','EG',1],['GR','1OG',1],['SC','AA',1],['AN','S',1],['LP','–',1],['DT','FAS',3]].map(([planart,geschoss,lfd])=>P.titelAus({planart,geschoss,lfd})),
    ['Grundriss EG','Grundriss 1. OG','Schnitt A-A','Ansicht Süd','Lageplan','Detail FAS 3']);
  K.setzePlanschluessel({});
});

test('Die Leistungsphase wird nicht geraten: ohne Terminplan und ohne Wahl steht «(LPH)» in der Nummer',()=>{
  const d={planart:'GR',geschoss:'EG',lfd:'1',titel:'Grundriss Erdgeschoss'};
  K.setzePlanschluessel({kuerzel:'2701',lph:''});
  assert.equal(K.plannummer(d),'2701-(LPH)-GR-EG-01');
  K.setzePlanschluessel({kuerzel:'2701',lph:'2'});
  assert.equal(K.plannummer(d),'2701-2-GR-EG-01');
  K.setzePlanschluessel({});
  const js=read('projektdokumente.js');
  assert.match(js,/lph:String\(m\.lph\|\|''\)\.trim\(\)\|\|planungsphase\(\)\}\)/);
  assert.match(js,/data-act="lph"/);
});

test('Pages liest mit dem gemeinsamen Modul und erfindet keinen Index',()=>{
  const js=read('pages/pages.js'),html=read('pages/index.html');
  assert.ok(html.indexOf('../projektdokumente-kern.js?v=')<html.indexOf('../plan-dateiname.js?v=')&&html.indexOf('../plan-dateiname.js?v=')<html.indexOf('"pages.js?v='));
  assert.doesNotMatch(js,/naechsterIndex|function ausDateiname/);
  assert.match(js,/Er gehört in den Plankopf/);
});
