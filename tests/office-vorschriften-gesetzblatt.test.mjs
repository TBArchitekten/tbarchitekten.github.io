// Das Bundesgesetzblatt mitlesen (25.12.2026): erfundene Nummern in der Form der amtlichen Seite, kein Netz. Was die Datenbank daraus macht, prüfen
// tests/sql/office-vorschriften-acceptance.sql und tests/local/office-vorschriften.local.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import * as G from '../supabase/functions/office-vorschriften/gesetzblatt.mjs';
import {VORSCHRIFTEN} from '../supabase/functions/office-vorschriften/quellen.mjs';
const require=createRequire(import.meta.url),T=require('../vorschriften-themen.js'),v=id=>VORSCHRIFTEN.find(x=>x.id===id);
const feld=(n,w)=>`<div role="listitem">\n  <strong>${n}:</strong>\n  <span>\n ${w}</span>\n</div>`;
const seite=({titel='Gesetz über Muster',am='05.01.2027',vom='02.01.2027',fna=''}={})=>`<!DOCTYPE html><html><head><title>Bundesgesetzblatt Teil I  -  ${titel} - Bundesgesetzblatt</title></head><body><h1 class="aural">Navigation und Service</h1><h1><span>${titel} (Kurz&shy;name)</span></h1>${feld('Typ','Gesetz')}${feld('Veröffentlichungsdatum',am)}${feld('Ausfertigungsdatum',vom)}${fna?feld('FNA',fna):''}${feld('Sachgebiet','Bauwesen')}</body></html>`;
const FEHLT='<html><head><title>Homepage - HTTP Status 404  -  Bundesgesetzblatt</title></head><body><h1>Seite nicht gefunden</h1></body></html>';

test('Eine Seite: Titel, Tag der Verkündung und die Gesetze, die sie ändert; alles andere ist keine Nummer',()=>{
  assert.deepEqual(G.ausSeite(seite({titel:'Gesetz zur &Auml;nderung des Baugesetzbuchs &#8211; Teil&nbsp;2',fna:'neu: 2121-6-29; neu: 2121-6-30;\n 213-1, 213-1-2, 213-1, 402-24-8-2-3'})),{titel:'Gesetz zur Änderung des Baugesetzbuchs – Teil 2',am:'2027-01-05',ausgefertigt:'2027-01-02',fna:['2121-6-29','2121-6-30','213-1','213-1-2','402-24-8-2-3']});
  assert.deepEqual(G.ausSeite(seite()).fna,[]);assert.equal(G.ausSeite(FEHLT),null);assert.equal(G.ausSeite(''),null);assert.equal(G.ausSeite(seite({am:'demnächst'})),null);assert.equal(G.seiteVon(2027,4),'https://www.recht.bund.de/bgbl/1/2027/4/VO.html');
});

test('Betroffen ist, wessen Nummer genau dasteht: die BauNVO nicht schon mit dem BauGB; ohne bekannte Nummer zählt der Name',()=>{
  const b=(fna,titel='Gesetz über Muster')=>G.betroffen({titel,fna});assert.deepEqual(b(['213-1']),['bund-baugb']);assert.deepEqual(b(['213-1-2','213-1-6']),['bund-baunvo','bund-planzv']);assert.deepEqual(b(['213-1-20','1213-1','754-3']),[]);
  assert.deepEqual(b([],'Erste Verordnung zur Änderung der Wohnflächenverordnung'),['bund-woflv']);assert.deepEqual(b([],'Gesetz zur Änderung des Baugesetzbuchs'),[],'wo die Nummer bekannt ist, zählt nur sie');
  const l=VORSCHRIFTEN.filter(x=>x.land==='BUND');assert.deepEqual(l.filter(x=>!x.fna).map(x=>x.id),['bund-woflv']);assert.equal(new Set(l.map(x=>x.fna)).size,l.length);for(const x of l)if(x.fna)assert.match(x.fna,/^\d{3,4}(-\d+)+$/,x.id);
});

test('Was der Wortlaut schon enthält, sagt sein Änderungsvermerk',()=>{
  assert.deepEqual(G.enthalten('zuletzt geändert durch Art. 8 Abs. 2 G v. 23.7.2026 I Nr. 226'),[2026,226]);assert.deepEqual(G.enthalten('Neugefasst durch Bek. v. 3.11.2017 I 3634; zuletzt geändert durch Art. 1 V v. 19.12.2022; 2023 I Nr. 1'),[2023,1]);
  assert.deepEqual(G.enthalten('geändert durch Art. 3 G v. 22.3.2023 I Nr. 88 und durch Art. 2 G v. 3.7.2023 I Nr. 176'),[2023,176]);assert.deepEqual(G.enthalten('zuletzt geändert durch Art. 1 V v. 13.10.2021 I 4676'),[0,0]);assert.deepEqual(G.enthalten(undefined),[0,0]);
  const blatt=(jahr,nr,am,betrifft=['bund-baugb'])=>({jahr,nr,titel:'Gesetz '+nr,am,ausgefertigt_am:null,betrifft,url:G.seiteVon(jahr,nr)}),l=[blatt(2027,4,'2027-01-05'),blatt(2026,226,'2026-07-28'),blatt(2026,410,'2026-12-22'),blatt(2027,9,'2027-01-20',['bund-hoai'])];
  const a=G.angekuendigtVon(v('bund-baugb'),'… G v. 21.12.2026 I Nr. 410',l,'2027-01-10');assert.deepEqual(a.map(x=>[x.fundstelle,x.da]),[['BGBl. 2027 I Nr. 4',false],['BGBl. 2026 I Nr. 410',true]],'was lange drin ist, fällt weg');assert.deepEqual(a[0],{titel:'Gesetz 4',vom:'',am:'2027-01-05',fundstelle:'BGBl. 2027 I Nr. 4',url:'https://www.recht.bund.de/bgbl/1/2027/4/VO.html',da:false});
  assert.deepEqual(G.angekuendigtVon(v('bund-baugb'),'… G v. 2.1.2027 I Nr. 4',l,'2027-01-10').map(x=>x.da),[true,true]);assert.equal(G.angekuendigtVon(v('bund-baugb'),'',l,'2028-06-01').length,3,'was aussteht, bleibt stehen, bis es da ist');
  assert.deepEqual(G.angekuendigtVon(v('bund-bgb'),'',[blatt(2027,5,'2027-01-06',['bund-bgb'])],'2027-01-10'),[],'vom BGB steht nur ein Teil hier');assert.deepEqual(G.angekuendigtVon(v('by-baybo'),'',l,'2027-01-10'),[]);
});

test('Weiterlesen: Nummer für Nummer mit Pause, über eine Lücke und den Jahreswechsel, höchstens drei Seiten je Aufruf',async()=>{
  const lauf=async(da,letzte,heute)=>{const geholt=[],pausen=[];const r=await G.weiterlesen(letzte,heute,async url=>{const k=url.split('/').slice(5,7).join('/');geholt.push(k);return da[k]??null},async ms=>{pausen.push(ms)});return {...r,geholt,pausen}};
  let r=await lauf({},{jahr:2026,nr:426},'2026-12-26');assert.deepEqual([r.neu,r.fertig,r.geholt],[[],true,['2026/427','2026/428']]);assert.deepEqual(r.pausen,[31000],'zwischen zwei Seiten, nicht davor');
  r=await lauf({'2026/427':seite({fna:'213-1'}),'2026/428':seite(),'2026/429':seite(),'2026/430':seite()},{jahr:2026,nr:426},'2026-12-30');assert.deepEqual(r.neu.map(b=>[b.nr,b.betrifft.join()]),[[427,'bund-baugb'],[428,''],[429,'']]);assert.equal(r.fertig,false,'den Rest liest der nächste Aufruf');assert.equal(r.geholt.length,G.ABRUFE);assert.equal(r.neu[0].url,G.seiteVon(2026,427));
  r=await lauf({'2026/428':seite()},{jahr:2026,nr:426},'2026-12-30');assert.deepEqual(r.neu.map(b=>b.nr),[428],'eine ausgelassene Nummer hält nichts auf');
  r=await lauf({'2027/1':seite()},{jahr:2026,nr:431},'2027-01-07');assert.deepEqual(r.geholt,['2026/432','2026/433','2027/1']);assert.deepEqual(r.neu.map(b=>[b.jahr,b.nr]),[[2027,1]]);
  assert.deepEqual(G.kandidaten({jahr:2027,nr:1},'2027-01-07'),[[2027,2],[2027,3]]);
  // Was gelesen ist, geht nicht verloren, wenn die nächste Seite stört.
  r=await lauf({'2026/427':seite(),'2026/428':'<html>gestört</html>'},{jahr:2026,nr:426},'2026-12-26');assert.deepEqual([r.neu.map(b=>b.nr),r.fertig,r.fehler],[[427],false,'gesetzblatt_unlesbar: 2026/428']);r=await G.weiterlesen({jahr:2026,nr:426},'2026-12-26',async()=>{throw Error('gesetzblatt_503')},async()=>{});assert.deepEqual(r,{neu:[],fertig:false,fehler:'gesetzblatt_503'});
});

test('Eine Änderung ohne Tag trägt den amtlichen Titel; an ihm erkennt das Office ihre Verkündung',()=>{
  const K=require('../vorschriften-kern.js');for(const w of T.WECHSEL.filter(w=>w.ab===K.OFFEN)){
    assert.ok(w.nach>=1&&/^(Gesetz|Verordnung|Erste|Zweite|Dritte|Viertes?|Fünftes?)/.test(w.titel),w.v);
    const b=G.ausSeite(seite({titel:w.titel,fna:v(w.v).fna})),l=[{jahr:2027,nr:4,titel:b.titel,am:b.am,ausgefertigt_am:b.ausgefertigt,betrifft:G.betroffen(b),url:G.seiteVon(2027,4)}],kopf={id:w.v,land:'BUND',fassungen:[],angekuendigt:G.angekuendigtVon(v(w.v),'',l,'2027-01-06')};
    assert.equal(K.abWann(w,kopf),'2027-01-06');assert.deepEqual(K.quelle(w,kopf),{titel:w.titel,fundstelle:'BGBl. 2027 I Nr. 4',url:G.seiteVon(2027,4)});assert.equal(K.abWann(w,{...kopf,angekuendigt:[]}),K.OFFEN);
  }
});
