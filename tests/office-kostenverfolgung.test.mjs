// Kostenverfolgung (29.12.2026, kostenverfolgung-kern.js): Budget, Vergabe, Auftrag, Nachträge und Rechnungen eines erfundenen Hauses ergeben eine Prognose, und jeder
// Cent des Unterschieds steht unter genau einer Ursache. Ohne Netz.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import * as F from './fixtures/kostenverfolgung.mjs';
const require=createRequire(import.meta.url),KV=require('../kostenverfolgung-kern.js'),R=require('../kosten-rechnen.js'),L=require('../lv-kern.js'),P=require('../preisspiegel-kern.js'),D=require('../vergabe-dokumente.js'),E=require('../kosten-entscheidungen.js'),K=require('../kostenvergleich-kern.js');
const summe=l=>l.reduce((a,b)=>a+b,0n),vergaben=(l=F.VERGABEN)=>l.map(v=>KV.ausVergabe(v,{L,P,D}));
const bild=(mehr={})=>KV.bilde({budget:F.budget(),heute:F.heute(),auftraege:F.AUFTRAEGE,nachtraege:F.NACHTRAEGE,rechnungen:F.RECHNUNGEN,vergaben:vergaben(),entscheidungen:E.faelle({zeilen:F.ENTSCHEIDUNGEN,stand:F.heute(),id:F.KB,R}),tag:'2027-05-04',R,...mehr});
const zeile=(x,titel)=>x.einheiten.find(e=>e.titel===titel);
/* Was immer gelten muss, gleich mit welchen Daten */
function stimmt(x,gesamt){
  assert.equal(summe(x.einheiten.map(e=>e.budget)),gesamt,'jede Position des Budgets genau einmal');
  assert.equal(x.summe.prognose-x.summe.budget,x.summe.delta);assert.equal(summe(x.ursachen.map(u=>u.cent)),x.summe.delta,'die Ursachen ergeben den ganzen Unterschied');
  for(const e of x.einheiten)assert.equal(summe(Object.values(e.ursachen)),e.delta,e.titel+': die Ursachen ergeben ihren Unterschied');
  assert.equal(x.summe.abgerechnet+x.summe.beauftragt+x.summe.offen,x.summe.prognose);
  for(const feld of ['budget','prognose','abgerechnet'])assert.equal(summe([...x.gruppen.values()].filter(g=>!g.kg||g.kg.endsWith('00')).map(g=>g[feld])),x.summe[feld],'nach Kostengruppe dieselbe Summe: '+feld);
}

test('Ein Haus auf der Baustelle: Prognose, Unterschied und woher er kommt', ()=>{
  const x=bild();stimmt(x,155000000n);
  assert.deepEqual([x.summe.budget,x.summe.prognose,x.summe.delta],[155000000n,160650000n,5650000n]);
  assert.deepEqual([x.summe.abgerechnet,x.summe.beauftragt,x.summe.offen],[33290000n,49990000n,77370000n]);
  assert.deepEqual(x.ursachen.map(u=>[u.titel,u.cent,u.text]),[['Entscheidungen der Bauherrschaft',2390000n,'Terrazzo statt Parkett, Raffstores'],['Nachträge',1920000n,'Fels in der Baugrube, Stützwand 40 cm höher'],['Preise der Firmen',1340000n,'vier Aufträge, ein Angebot, ein LV']]);
  assert.deepEqual(x.einheiten.map(e=>[e.nr,e.titel,Number(e.budget/100n),Number(e.prognose/100n),Number(e.delta/100n),KV.satz(e)]),[
    ['01','Rohbau',412000,438500,26500,'beauftragt, 2 Nachträge'],['02','Holzbau',186000,178900,-7100,'beauftragt'],['03','Fenster und Außentüren',148000,160500,12500,'beauftragt, 1 Nachtrag'],['04','Dachabdichtung, Spengler',64000,61700,-2300,'beauftragt'],
    ['05','Heizung, Lüftung, Sanitär',236000,239800,3800,'3 Angebote da, das günstigste zählt'],['06','Elektro',128000,131500,3500,'LV bepreist, es zählt das LV'],['07','Estrich und Bodenbeläge',88000,107600,19600,'entschieden: Terrazzo statt Parkett'],
    ['','Putz und Stuck, Wärmedämmsysteme',96000,96000,0,'noch offen, es zählt das Budget'],['','Schreiner (Einbaumöbel, Küche)',118000,118000,0,'noch offen, es zählt das Budget'],['','Außenanlagen (Garten- und Landschaftsbau)',74000,74000,0,'noch offen, es zählt das Budget']]);
  assert.deepEqual(x.zuTun.map(t=>[t.art,t.einheit.titel,t.cent,t.bis,t.skonto,t.spaet]),[['pruefen','Rohbau',7400000n,'2027-05-12','2027-05-12',false],['nachtrag','Rohbau',680000n,'','',undefined].slice(0,4).concat(undefined,false)]);
});
