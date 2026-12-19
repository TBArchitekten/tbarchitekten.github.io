// Schnittstellen der LVs eines Projekts (19.12.2026, lv-schnittstellen.js; HOAI LPH 6 c): gleiche Positionen in zwei LVs
// («doppelt?»), gemeinsame Bauteile («wer liefert was?»), allgemeine Positionen zählen nicht, Vergabeeinheiten des
// Vergabeterminplans ohne LV; LVs der Fachplanung mit ihrer Herkunft. Ohne Netz; erfundene Texte.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {MUSTER as VERGABETERMINPLAN} from '../scripts/vergabe/muster.mjs';
const require=createRequire(import.meta.url);
const L=require('../lv-kern.js'),S=require('../lv-schnittstellen.js'),V=require('../vergabe-stand.js'),VG=require('../vergabe.js');
const MUSTER=JSON.parse(fs.readFileSync(new URL('../app/data/lv-muster-v0.1.json',import.meta.url),'utf8'));
const lv=ve=>JSON.parse(JSON.stringify(MUSTER.lvs.find(x=>x.ve===ve)));
// Ein LV der Fachplanung Elektro (VE 10) mit einer Fensterbank (gehört ins LV Fenster) und dem Antrieb der Hebe-Schiebe-Tür.
function elektro(){
  const x=L.leer({titel:'Elektro und Medientechnik',ve:'10'});
  x.herkunft={art:'fachplanung',disziplin:'Elektro',buero:'Muster-Ingenieure'};
  x.bereiche=[{id:'e1',oz:'',titel:'Allgemeines',positionen:[
    {id:'e11',oz:'',kurztext:'Baustelleneinrichtung',menge:'1',einheit:'psch',art:'pauschal'},
    {id:'e12',oz:'',kurztext:'Stundenlohn Facharbeiter',menge:'10',einheit:'h',art:'bedarf'}]},
   {id:'e2',oz:'',titel:'Fenster und Türen',positionen:[
    {id:'e21',oz:'',kurztext:'Fensterbank außen, Aluminium',menge:'48',einheit:'m',art:'normal'},
    {id:'e22',oz:'',kurztext:'Elektrischer Antrieb Hebe-Schiebe-Tür',menge:'4',einheit:'St',art:'normal'},
    {id:'e23',oz:'',kurztext:'Leerrohr für Rollladenmotor',menge:'30',einheit:'m',art:'normal'}]}];
  return L.nummerieren(x);
}
const v=(id,x)=>({id,titel:x.titel,ve:x.ve,lv:x});

test('die Muster-LVs untereinander: keine Treffer, allgemeine Positionen zählen nicht', ()=>{
  const r=S.pruefe([v('a',lv('05')),v('b',lv('16'))]);
  assert.deepEqual(r.doppelt,[]);
  assert.deepEqual(r.schnittstellen,[]);
  assert.deepEqual(r.lvs.map(x=>[x.ve,x.herkunft,x.positionen]),[['05','Büro',22],['16','Büro',9]]);
  for(const t of ['Baustelleneinrichtung','Stundenlohn Facharbeiter','Aufmaß am Bau und Werkplanung','Bemusterung','Schutz bis zur Abnahme und Endreinigung'])
    assert.ok(S.ALLGEMEIN.test(t),t);
  assert.deepEqual(S.woerter('Fenster Holz-Aluminium, einflügelig, mit Dreh-Kipp'),['fenster','holz','aluminium','einflügelig','dreh','kipp']);
});

test('LV der Fachplanung: doppelt ausgeschrieben und gemeinsames Bauteil', ()=>{
  const r=S.pruefe([v('a',lv('05')),v('b',lv('16')),v('c',elektro())]);
  assert.equal(r.doppelt.length,1);
  const d=r.doppelt[0];
  assert.deepEqual([d.a.ve,d.a.oz,d.a.text,d.a.herkunft],['05','05.0040','Fensterbank außen, Aluminium','Büro']);
  assert.deepEqual([d.b.ve,d.b.oz,d.b.herkunft],['10','02.0010','Fachplanung Elektro']);
  assert.equal(d.aehnlich,1);
  assert.equal(r.schnittstellen.length,1);
  const s=r.schnittstellen[0];
  assert.equal(s.a.oz,'03.0020');assert.equal(s.b.oz,'02.0020');
  assert.deepEqual(s.gemeinsam.sort(),['hebe','schiebe','tür']);
  assert.equal(r.lvs.find(x=>x.id==='c').herkunft,'Fachplanung Elektro');
  // Das Leerrohr für den Rollladenmotor hat kein Gegenstück; innerhalb eines LV wird nicht verglichen.
  assert.ok(![...r.doppelt,...r.schnittstellen].some(t=>t.a.vergabe===t.b.vergabe));
});

test('mit dem Vergabeterminplan: Vergabeeinheiten ohne LV, LVs ohne Einheit im Plan', ()=>{
  const plan=VG.uebersicht(VERGABETERMINPLAN);
  assert.equal(plan.length,24);
  const r=S.pruefe([v('a',lv('05')),v('b',lv('16')),v('c',elektro()),v('d',{...L.leer({titel:'Sonderleistung',ve:'31'})})],{plan});
  assert.equal(r.ohneLv.length,21);
  assert.ok(!r.ohneLv.some(e=>['05','16','10'].includes(e.ve)));
  // Nach dem Versand laut Plan: zuerst Erd- und Rohbau (vor Abbruch, wie im Muster gerechnet).
  assert.equal(r.ohneLv[0].ve,'02');assert.match(r.ohneLv[0].titel,/^Erd-, Rohbau/);
  assert.ok(r.ohneLv.every((e,i,a)=>!i||a[i-1].versand<=e.versand),'aufsteigend nach Versand');
  assert.ok(r.ohneLv.every(e=>/^\d{4}-\d{2}-\d{2}$/.test(e.versand)));
  assert.deepEqual(r.ohnePlan.map(x=>x.ve),['31']);
  // «5» und «05» sind dieselbe Einheit.
  const r2=S.pruefe([v('a',{...lv('05'),ve:'5'})],{plan});
  assert.ok(!r2.ohneLv.some(e=>e.ve==='05'));
  assert.deepEqual(r2.ohnePlan,[]);
});

test('die Herkunft bleibt im Stand der Vergabe; ohne Angabe ist es das Büro', ()=>{
  const st=V.normalisiere({lv:elektro()});
  assert.deepEqual(st.lv.herkunft,{art:'fachplanung',disziplin:'Elektro',buero:'Muster-Ingenieure'});
  assert.equal(V.normalisiere({lv:{...lv('05'),herkunft:{art:'buero'}}}).lv.herkunft,undefined);
  assert.equal(V.normalisiere({lv:{...lv('05'),herkunft:{art:'fremd',disziplin:'x'}}}).lv.herkunft,undefined);
  assert.equal(V.normalisiere({lv:{...elektro(),herkunft:{art:'fachplanung',disziplin:'D'.repeat(200)}}}).lv.herkunft.disziplin.length,60);
  assert.equal(S.herkunftText(undefined),'Büro');
});
