// Höhen, Geschosse und Flächen eines Hauses, gerechnet aus dem, was das Modell in den Plänen abliest (27.12.2026): _office/haus-geometrie.mjs. Erfundene Häuser;
// was herauskommen muss, stand vorher fest. Nichts ruft Produktion auf.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {geometrie,koteIm,raeumeIm} from '../supabase/functions/_office/haus-geometrie.mjs';
import * as H from '../supabase/functions/_office/haus-lesen.mjs';
const require=createRequire(import.meta.url);require('../vorschriften-kern.js');require('../vorschriften-werte.js');const P=require('../vorschriften-pruefen.js');

const W=(zahl,zitat,stelle=1)=>({zahl,stelle,zitat}),NIX={zahl:null,stelle:0,zitat:''},wort=n=>(n<0?'-':n>0?'+':'±')+Math.abs(n).toFixed(2).replace('.',',');
const G=(name,ebene,boden,x={})=>({name,ebene,boden:boden===null?NIX:W(boden,wort(boden)),licht:NIX,flaeche:NIX,aufenthalt:'ja',grundriss:0,...x}),K=(hoehe,x={})=>({hoehe,bezug:'null',art:'offen',wo:'Hausecke',stelle:2,zitat:wort(hoehe),...x});
const beleg=w=>w?.stelle?{s:w.stelle,z:w.zitat}:null,rechne=(h,o={})=>geometrie({hoehen_bezug:'null',null_meer:NIX,gelaende:[],...h},{beleg,...o});

test('Die Höhe zählt ab dem Gelände im Mittel, nicht ab dem Erdgeschoss: Am Hang ist dasselbe Haus höher',()=>{
  const geschosse=[G('UG',-1,-2.9,{aufenthalt:'nein'}),G('EG',0,0),G('1. OG',1,3.2),G('2. OG',2,6.4)];
  const eben=rechne({geschosse,gelaende:[K(-.1),K(-.2),K(-.1),K(-.2)]});assert.equal(eben.hoehe.n,6.55);assert.equal(eben.geschosse.n,3);assert.equal(eben.hoehe.b.r,'2. OG +6,40 m, Gelände im Mittel −0,15 m');assert.equal(eben.hoehe.b.h,'Gelände aus vier Höhen am Haus');
  const hang=rechne({geschosse,gelaende:[K(-.3),K(-.4),K(-2),K(-2.3)]});assert.equal(hang.hoehe.n,7.65);assert.deepEqual(hang.hoehen.gelaende.k.map(x=>x[0]),[-.3,-.4,-2,-2.3]);
  // Drei Ecken oder weniger: Es rechnet, sagt aber, dass es genauer ginge.
  assert.match(rechne({geschosse,gelaende:[K(-.1)]}).hoehe.b.h,/^Gelände aus einer Höhe; genauer mit allen Ecken des Hauses$/);
});
test('Das geplante Gelände geht vor, wenn es an genug Ecken steht; sonst das vorhandene',()=>{
  const geschosse=[G('EG',0,0),G('OG',1,3)],vor=[K(-1,{art:'bestehend'}),K(-1.2,{art:'bestehend'}),K(-1.1,{art:'bestehend'})];
  assert.equal(rechne({geschosse,gelaende:[...vor,K(-.2,{art:'geplant'}),K(-.2,{art:'geplant'}),K(-.2,{art:'geplant'})]}).hoehe.n,3.2);
  const wenig=rechne({geschosse,gelaende:[...vor,K(-.2,{art:'geplant'})]});assert.equal(wenig.hoehe.n,4.1);assert.match(wenig.hoehe.b.h,/vorhandenen Geländes/);assert.equal(wenig.hoehen.gelaende.art,'bestehend');
});
test('Höhen über dem Meer: ±0,00 bindet sie an das Haus; passt das Gelände dann nicht, rechnet niemand damit und das Office sagt es',()=>{
  const geschosse=[G('EG',0,0),G('1. OG',1,3.3),G('2. OG',2,6.6)],m=(n,z)=>({hoehe:n,bezug:'meer',art:'bestehend',wo:'',stelle:3,zitat:z});
  const gut=rechne({geschosse,null_meer:W(518.65,'±0,00 = 518,65 m ü. NHN'),gelaende:[m(518.4,'518,40'),m(518.55,'518,55'),m(518.45,'518,45'),m(518.5,'518,50')]});
  assert.equal(gut.hoehe.n,6.77);assert.equal(gut.hoehen.meer,518.65);assert.deepEqual(gut.hoehen.gelaende.k.map(x=>x[0]),[-.25,-.1,-.2,-.15]);
  // Die Vermessung liegt 1,20 m über dem Erdgeschoss: ±0,00 ist noch nicht festgelegt.
  const schief=rechne({geschosse,null_meer:W(500,'+500,00'),gelaende:[m(501.1,'501,10'),m(501.3,'501,30'),m(501.2,'501,20')]});
  assert.deepEqual([schief.hoehe.n,schief.hoehe.b.u],[6.6,1]);assert.deepEqual([schief.hoehen.wider.null,schief.hoehen.wider.gelaende],[500,501.2]);assert.match(schief.hoehe.b.h,/Der Höhenbezug passt noch nicht$/);assert.equal(schief.hoehen.gelaende,undefined);
  // Ohne ±0,00 sagt eine Höhe über dem Meer nichts über das Haus.
  assert.equal(rechne({geschosse,gelaende:[m(518.4,'518,40')]}).hoehe.b.u,1);
  // Alle Fußböden über dem Meer
  const see=rechne({hoehen_bezug:'meer',geschosse:[G('EG',0,null,{boden:W(410.2,'410,20')}),G('OG',1,null,{boden:W(413.4,'413,40')})],gelaende:[m(410,'410,00'),m(410,'410,00'),m(410.1,'410,10')]});assert.equal(see.hoehe.n,3.37,'413,40 − 410,03');
});
test('Ein Keller, der mehr als 1,40 m aus dem Gelände ragt, ist ein Geschoss; knapp darunter steht es dabei',()=>{
  const haus=(n,ug)=>rechne({geschosse:[G('UG 1',-1,ug??-2.9),G('EG',0,0),G('OG',1,3)],gelaende:[K(n),K(n),K(n),K(n)]});
  const drin=haus(-1.3);assert.equal(drin.geschosse.n,2);assert.deepEqual(drin.hoehen.grenze,{n:'UG 1',u:1.3});assert.equal(drin.hoehen.keller,1);
  assert.equal(haus(-1.4).geschosse.n,2,'genau 1,40 m ist noch Keller');const raus=haus(-1.5);assert.equal(raus.geschosse.n,3);assert.equal(raus.hoehen.keller,undefined);assert.equal(haus(-.4).hoehen.grenze,undefined);
});
test('Ein Geschoss nur mit Technik oder Dachterrasse zählt für die Höhe nicht; ein Dach ohne Räume ist keines',()=>{
  const g=[G('EG',0,0),G('OG',1,3),G('Technik',2,6,{aufenthalt:'nein'})];assert.equal(rechne({geschosse:g,gelaende:[K(0),K(0),K(0)]}).hoehe.n,3);
  assert.equal(rechne({geschosse:[G('EG',0,0),G('OG',1,3),G('Dach',2,6)],gelaende:[K(0),K(0),K(0)]}).hoehe.n,3);assert.equal(rechne({geschosse:[G('EG',0,0),G('OG',1,3),G('Dachgeschoss',2,6)],gelaende:[K(0),K(0),K(0)]}).hoehe.n,6);
});
test('Was nicht zusammenpasst, zählt nicht: eine Traufe als Fußboden, eine Zahl, die nicht im Zitat steht',()=>{
  const plan={text:()=>'Grundriss'},falsch=rechne({geschosse:[G('EG',0,0,{grundriss:1}),G('OG',1,9.4)],gelaende:[K(0),K(0),K(0)]},plan);assert.equal(falsch.hoehen.schief,1);assert.equal(falsch.hoehe.b.x,1,'es bleibt die Obergrenze aus zwei Geschossen');assert.equal(falsch.hoehe.n,4);
  assert.equal(rechne({geschosse:[G('EG',0,0,{grundriss:1}),G('OG',1,null,{boden:W(3.2,'+2,95')})]},plan).hoehe.b.x,1);assert.equal(rechne({geschosse:[G('EG',0,0),G('OG',1,null)]}).hoehe,null,'ohne eine Stelle, die es zeigt, auch keine Obergrenze');
  assert.equal(koteIm('−3,10',3.1),-3.1,'das Vorzeichen steht im Plan');assert.equal(koteIm('+3,16',-3.16),3.16);assert.equal(koteIm('±0,00',0),0);assert.equal(koteIm('OK -0,54',.54),-.54);assert.equal(koteIm('Maßstab 1:100',1.5),null);assert.equal(koteIm('1.012,40 m',1012.4),1012.4);
});
test('Am Hang: Ein Gartengeschoss sagt, wie tief das Gelände auf seiner Seite liegt; steht nur die Straßenseite da, ist die Mitte dazwischen',()=>{
  const haus=[G('GG',-1,-3.1),G('EG',0,0),G('OG',1,3),G('DG',2,5.9)],seite=(n,wo)=>K(n,{art:'bestehend',wo});
  // Ohne jede Höhe des Geländes: ab dem Erdgeschoss, und dazu, wie viel tiefer es auf einer Seite reicht. Ob das Gartengeschoss zählt, bleibt offen.
  const ohne=rechne({geschosse:haus});assert.deepEqual([ohne.hoehe.n,ohne.hoehe.b.u,ohne.hoehe.b.t],[5.9,1,3.1]);assert.match(ohne.hoehe.b.h,/GG liegt 3,10 m tiefer: Auf seiner Seite reicht das Gelände bis dorthin$/);assert.deepEqual([ohne.geschosse.n,ohne.geschosse.b.m],[3,1]);assert.deepEqual(ohne.hoehen.geschosse[0],{n:'GG',e:-1,b:-3.1,h:1});assert.equal(ohne.hoehen.keller,undefined);
  const strasse=rechne({geschosse:haus,gelaende:[seite(-.4,'Straßenseite')]});assert.deepEqual([strasse.hoehe.n,strasse.hoehe.b.u,strasse.geschosse.n,strasse.hoehen.gelaende.m],[7.65,undefined,4,-1.75]);assert.match(strasse.hoehe.b.h,/und dem Fußboden im GG, das sich auf seiner Seite zum Gelände öffnet/);assert.deepEqual(strasse.hoehen.gelaende.k,[[-.4,'Straßenseite'],[-3.1,'GG']]);
  // Stehen beide Seiten da oder alle Ecken, zählen sie allein.
  assert.equal(rechne({geschosse:haus,gelaende:[seite(-.4,'Straßenseite'),seite(-3,'Gartenseite')]}).hoehe.n,7.6);assert.equal(rechne({geschosse:haus,gelaende:[seite(-.4),seite(-.5),seite(-.6),seite(-.5)]}).hoehe.n,6.4);
  // Ein Keller ist kein Gartengeschoss, und eines ohne Aufenthaltsräume auch nicht.
  assert.equal(rechne({geschosse:[G('UG',-1,-3.1),...haus.slice(1)]}).hoehe.b.t,undefined);assert.equal(rechne({geschosse:[G('Gartengeschoss',-1,-3.1,{aufenthalt:'nein'}),...haus.slice(1)]}).hoehe.b.t,undefined);assert.equal(rechne({geschosse:[G('Hanggeschoss',-1,-2.9),...haus.slice(1)]}).hoehe.b.t,2.9);
});
test('Ohne Fußbodenhöhen folgt nur eine Obergrenze, und nur solange sie unter 7 m bleibt; sonst fragt das Office',()=>{
  const licht=n=>({licht:W(n,'LRH '+String(n).replace('.',','))}),zwei=rechne({geschosse:[G('UG',-1,null,licht(3.3)),G('EG',0,null,licht(2.9)),G('OG',1,null,licht(2.7))]},{nutzung:'ausstellung'});
  assert.deepEqual([zwei.hoehe.n,zwei.hoehe.b.x],[4.7,1]);assert.match(zwei.hoehe.b.h,/mehr als 4,70 m sind es bei zwei Geschossen mit diesen lichten Höhen nicht/);assert.equal(zwei.geschosse.n,2);
  assert.equal(rechne({geschosse:[G('EG',0,null,licht(2.6)),G('OG',1,null,licht(2.6)),G('DG',2,null,licht(2.6))]}).hoehe,null,'drei Geschosse: Sie könnten über 7 m liegen');
  assert.equal(rechne({geschosse:[G('EG',0,null),G('DG',2,null)]}).hoehe,null,'ein Geschoss fehlt');
  // Nur nach den Grundrissen gezählt, ist die Zahl der Geschosse eine Untergrenze.
  const nur=rechne({geschosse:[G('EG',0,null,{grundriss:4}),G('OG',1,null,{grundriss:5})]},{text:()=>'SAAL 80,00 m2\nBAR 20,00 m2'}).geschosse;assert.deepEqual([nur.n,nur.b.m,nur.b.s],[2,1,5]);
});
test('Flächen: aus der Berechnung, wenn sie jedes Geschoss nennt; sonst die Räume des Grundrisses, ohne Terrassen, Garage, Garten und Summen',()=>{
  const f=(n)=>({flaeche:W(n,'BGF '+String(n).replace('.',',')+' m2')}),voll=rechne({geschosse:[G('KG',-1,-2.7,f(118)),G('EG',0,0,f(118)),G('OG',1,2.95,f(104.5))],gelaende:[K(0),K(0),K(0)]});assert.equal(voll.summe.n,222.5);assert.equal(voll.summe.b.r,'EG 118,00 + OG 104,50 m²');assert.equal(voll.groesstes.n,118);
  assert.equal(rechne({geschosse:[G('EG',0,0,f(118)),G('OG',1,2.95)]}).summe,null,'ein Geschoss fehlt');
  const plan=['Grundriss EG | 1:100','WOHNEN 48,30 m2','KÜCHE 38,20 m2','GARAGE 36,50 m2','TERRASSE SÜD 42,10 m2','Rasen 310,00 m2','4,63 m2','NUF 210,00 m2','Summe 86,50 m2','Pool 40,00 m2','Dachterrasse 52,00 m2','Studio 1.012,50 m²'].join('\n');
  assert.deepEqual(raeumeIm(plan),[{n:'WOHNEN',q:48.3},{n:'KÜCHE',q:38.2},{n:'Studio',q:1012.5}]);
  assert.deepEqual(rechne({geschosse:[G('EG',0,0,{grundriss:7})]},{text:nr=>nr===7?plan:''}).hoehen.netto,[{g:'EG',q:1099,n:3,s:7}]);
});

// ---------- Vom Plan bis zur Gebäudeklasse ----------
const STELLEN=[['Schnitt.pdf','+9,75\n+6,60\n+3,30\n±0,00\n-3,20'],['Lageplan.pdf','±0,00 = 518,65 m ü. NHN\n518,40\n518,55\n518,45\n518,50'],['Grundriss EG.pdf','KÜCHE 96,00 m2\nWOHNEN 69,00 m2\nGARAGE 36,50 m2'],['Grundriss 1. OG.pdf','SCHLAFEN 90,00 m2\nBAD 41,00 m2'],['Grundriss 2. OG.pdf','BIBLIOTHEK 80,00 m2\nGAST 34,00 m2'],['Projektwissen','Villa für ein Paar mit zwei Kindern. Es gibt keinen Bebauungsplan, § 34 BauGB.']].map(([name,text],i)=>({nr:i+1,art:i===5?'wissen':'dokument',id:'d'+(i+1),name,stelle:'Seite 1',am:'2026-12-10',text}));
const m=(n,z)=>({hoehe:n,bezug:'meer',art:'offen',wo:'Hausecke',stelle:2,zitat:z}),F=(feld,x)=>({feld,zahl:null,text:null,art:'steht_da',rechnung:'',hinweis:'',stelle:6,zitat:'Villa für ein Paar mit zwei Kindern',...x});
const ANTWORT={ort:{adresse:null,land:null,stelle:0,zitat:''},phase:{lph:null,stelle:0,zitat:''},projekt:[],haeuser:[{name:'Villa am Park',kurz:'Villa für eine Familie',massnahme:'neubau',nutzungen:[{art:'wohnen',name:'Villa',haupt:true,menge:null,nur_erdgeschoss:null,stelle:6,zitat:'Villa für ein Paar'}],
  geschosse:[G('UG',-1,-3.2,{aufenthalt:'nein'}),G('EG',0,0,{grundriss:3}),G('1. OG',1,3.3,{grundriss:4}),G('2. OG',2,6.6,{grundriss:5})],hoehen_bezug:'null',null_meer:W(518.65,'±0,00 = 518,65 m ü. NHN',2),gelaende:[m(518.4,'518,40'),m(518.55,'518,55'),m(518.45,'518,45'),m(518.5,'518,50')],
  felder:[F('wohnungen',{zahl:1,hinweis:'Folgt aus dem Raumprogramm.'}),F('plan',{text:'34',zitat:'Es gibt keinen Bebauungsplan, § 34 BauGB.'})],raeume:[]}]};
const lies=(f=x=>x)=>H.pruefe(f(structuredClone(ANTWORT)),STELLEN),haus=g=>P.vomProjekt({haus:{},modell:null,gelesen:g,studie:null,aufgabe:null,baurecht:null},null);
test('Eine Villa mit drei Geschossen, 0,23 m unter der Grenze: Höhe, Geschosse und Fläche stehen fest, jede mit ihrer Stelle, und gerechnet wird mit den Räumen plus Wänden',()=>{
  const g=lies(),h=g.haeuser[0];assert.deepEqual([h.werte.hoehe,h.werte.geschosse,h.werte.wohnungen,h.werte.plan],[6.77,3,1,'34']);assert.equal(h.belege.hoehe.s,1);assert.ok(g.stellen[1]&&g.stellen[2]);assert.equal(h.hoehen.keller,1);
  const q=haus(g);assert.equal(q.werte.summe,451,'netto 410 m² und ein Zehntel für die Wände');assert.deepEqual(q.werte.mindestens,['summe']);assert.match(q.belege.summe.hinweis,/Wände/);assert.match(P.inWorten(q.werte),/Einfamilienhaus mit einer Wohnung/);
});
test('Was ein Nachweis selbst nennt, geht vor; weicht es von den Koten ab, steht das dabei. Eine Höhe aus einem Text ersetzt nur, was im Plan fehlt',()=>{
  const mit=(name,text,zahl)=>H.pruefe({...structuredClone(ANTWORT),haeuser:[{...structuredClone(ANTWORT.haeuser[0]),felder:[F('hoehe',{zahl,stelle:7,zitat:text})]}]},[...STELLEN,{nr:7,art:'dokument',id:'d7',name,stelle:'',am:'2026-12-11',text}]).haeuser[0];
  const n=mit('Brandschutznachweis.pdf','Höhe nach § 2 Abs. 3: 6,95 m',6.95);assert.equal(n.werte.hoehe,6.95);assert.equal(n.belege.hoehe.h,undefined,'18 cm Unterschied sind keiner');
  const weit=mit('Brandschutznachweis.pdf','Höhe nach § 2 Abs. 3: 7,60 m',7.6);assert.equal(weit.werte.hoehe,7.6);assert.match(weit.belege.hoehe.h,/Aus den Koten der Pläne folgen 6,77 m/);
  const text=mit('Notiz.pdf','der oberste Fußboden liegt 7,60 m hoch',7.6);assert.equal(text.werte.hoehe,6.77);assert.match(text.belege.hoehe.h,/genannt sind an anderer Stelle 7,60 m/);
});
test('Der Wert passt immer in die Datenbank: Bei sechs Häusern mit allem fallen zuerst Notizen, dann Varianten weg',()=>{
  const h=structuredClone(ANTWORT.haeuser[0]),lang='Hausecke Nordwest an der Garage';h.geschosse=Array.from({length:12},(_,i)=>G('Geschoss '+(i+1),i,i*3.3));h.gelaende=Array.from({length:12},()=>({...m(518.4,'518,40'),wo:lang}));
  const l=[...STELLEN];l[0]={...l[0],text:h.geschosse.map(x=>x.boden.zitat).join('\n')};const g=H.pruefe({...structuredClone(ANTWORT),haeuser:Array.from({length:6},(_,i)=>({...structuredClone(h),name:'Variante '+(i+1)}))},l);assert.ok(g.haeuser.length>=1);assert.ok(new TextEncoder().encode(JSON.stringify(g)).length<12000);
});

// ---------- Vermessung ----------
const AUFMASS=['Entwurfsvermessung','Höhensystem: NHN - Höhenstatus 170 (DHHN2016)','SD=410.86','Traufe=418.99','First=424.29','EG=411.26',...Array.from({length:40},(_,i)=>(411+(i%9)*.05).toFixed(2)),'12,40 | 8,15','M 1 : 200','Zaun befestigt'].join('\n');
test('Eine Vermessung sagt, auf welcher Höhe das Grundstück liegt: ohne Schachtdeckel, Traufe und First; Maße und kurze Listen sind keine',async()=>{
  const {vermessungIm}=await import('../supabase/functions/_office/haus-geometrie.mjs'),v=vermessungIm(AUFMASS);assert.equal(v.n,40);assert.deepEqual([v.von,v.mitte,v.bis],[411,411.2,411.35]);
  assert.equal(vermessungIm(AUFMASS.replace(/Entwurfsvermessung|Höhensystem.*/g,'')),null,'kein Vermessungsplan');assert.equal(vermessungIm('Vermessung\n411,20\n411,30'),null,'zu wenige');assert.equal(vermessungIm('Vermessung\n'+Array.from({length:30},(_,i)=>(3+i*.37).toFixed(2)).join('\n')),null,'Maße, keine Höhen');
});
test('Mit der Vermessung: ±0,00 unter dem Gelände fällt auf; auf ebenem Grund reicht sie zum Rechnen, am Hang nicht; Höhen am Haus gehen vor',()=>{
  const geschosse=[G('EG',0,0),G('OG',1,3)],v=(von,bis)=>({von,bis,mitte:(von+bis)/2,s:9}),mit=(null_meer,vermessung,x={})=>rechne({geschosse,null_meer:W(null_meer,'±0,00 = '+String(null_meer).replace('.',',')),...x},{vermessung});
  const falsch=mit(410,v(411,411.4));assert.deepEqual([falsch.hoehe.n,falsch.hoehe.b.u,falsch.hoehen.wider.null,falsch.hoehen.wider.gelaende,falsch.hoehen.wider.s],[3,1,410,411.2,9]);assert.match(falsch.hoehe.b.h,/das Gelände laut Vermessung auf 411,20 m/);
  const eben=mit(411.5,v(411,411.4));assert.equal(eben.hoehe.n,3.3);assert.equal(eben.hoehe.b.u,undefined);assert.match(eben.hoehe.b.h,/Vermessung des ganzen Grundstücks, in der Mitte 411,20 m; es zählen die Ecken des Hauses/);assert.equal(eben.hoehen.gelaende.v,1);
  const hang=mit(411.5,v(408,411.4));assert.equal(hang.hoehe.b.u,1);assert.equal(hang.hoehen.wider,undefined);
  assert.equal(mit(411.5,v(411,411.4),{gelaende:[K(-.5),K(-.6),K(-.4),K(-.5)]}).hoehe.n,3.5);assert.equal(rechne({geschosse},{vermessung:v(411,411.4)}).hoehe.b.u,1,'ohne ±0,00 über dem Meer hilft sie nicht');
});
test('Vom Vermessungsplan bekommt das Modell eine Zeile, nicht Hunderte Höhen; eine Kostenaufstellung in der Mappe fehlt; eine ältere Zwischenpräsentation auch',async()=>{
  const datei=(id,name,x={})=>({id,name,folder_id:null,created_at:'2026-12-0'+id,project_id:'p',...x}),seite=(file_id,segment_no,content)=>({id:file_id+'-'+segment_no,file_id,segment_no,locator:{page:segment_no+1},content,created_at:'2026-12-01',project_id:'p'});
  const T={minds_work_files:[datei('1','4711 B01.pdf'),datei('2','Präsentation 20.11.2026.pdf'),datei('3','Zwischenpräsentation 01.10.2026.pdf')],minds_work_source_segments:[seite('1',0,AUFMASS),...['Grundriss UG | 1:100\nLAGER 20,00 m2','Grundriss EG | 1:100\nWOHNEN 40,00 m2','Grundriss 1. OG | 1:100\nKIND 20,00 m2','Grundriss 2. OG | 1:100\nBAD 12,00 m2','Schnitt | 1:100\n+6,40\n+3,20\n±0,00','Ansicht Nord | 1:100\n+9,60','Perspektive\nBlick in den Garten','Kostenschätzung\n'+Array.from({length:14},(_,i)=>(300+i*10)+' Kostengruppe | 1.000,00 €').join('\n')].map((x,i)=>seite('2',i,x)),seite('3',0,'Grundriss EG | 1:100\nWOHNEN 99,00 m2')]};
  const sb={from:t=>{let l=T[t]||[];const q={select:()=>q,eq:()=>q,in:(k,v)=>{l=l.filter(x=>v.includes(x[k]));return q},not:()=>q,or:f=>{const w=[...f.matchAll(/ilike\.%([^%]+)%/g)].map(m=>m[1].toLowerCase());if(w.length)l=l.filter(x=>w.some(y=>x.content.toLowerCase().includes(y)));return q},order:()=>q,limit:()=>q,then:(f,g)=>Promise.resolve({data:l,error:null}).then(f,g)};return q}};
  const l=await H.stellen(sb,'p',{P}),plan=l.find(x=>x.vermessung);assert.ok(plan);assert.match(plan.text,/^Vermessung des Grundstücks: 40 Geländehöhen, die meisten zwischen 411,00 und 411,35 m, in der Mitte 411,20 m\nEntwurfsvermessung/);assert.doesNotMatch(plan.text,/411\.05/);
  const mappe=l.filter(x=>x.name.startsWith('Präsentation'));assert.equal(mappe.length,6,'alle sechs Pläne, ohne Perspektive und Kosten');assert.ok(!l.some(x=>/99,00/.test(x.text)));assert.equal(H.GRENZEN.jeDatei,4);
});
test('Eine Machbarkeitsstudie ist eine Mappe: Ihre Empfehlung und ihre Flächen zählen, Moodboards nicht; derselbe Plan zählt einmal; die ältere Planung anderer steht hinten und ist gekennzeichnet',async()=>{
  const kopf='TITUS BERNHARD ARCHITEKTEN BDA\nHaus am Hang\n',plan=(titel,rest)=>kopf+titel+'\n'+rest+'\nDargestellt (von der KI beschrieben): ',datei=(id,name)=>({id,name,folder_id:null,created_at:'2026-12-0'+id,project_id:'p'}),seite=(file_id,n,content)=>({id:file_id+'-'+n,file_id,segment_no:n,locator:{page:n+1},content,created_at:'2026-12-01',project_id:'p'});
  const fuell=' Räume und Maße des Entwurfs mit allen Flächen, Bauvoranfrage und Wohnungen',eg=plan('Schemagrundriss EG 1:200','WOHNEN 40,00 m2\nKOCHEN 12,00 m2\nDIELE 9,00 m2\nWC 3,00 m2');
  const T={minds_work_files:[datei('1','Machbarkeitsstudie Hang 18.12.2026.pdf'),datei('2','Schemagrundriss EG 1-200.pdf'),datei('3','Bauvoranfrage drei Häuser.pdf')],minds_work_source_segments:[
    ...[plan('Moodboard','Referenzbilder'),plan('5 Varianten','Nr. 2: BGF 610 m2, 3 Wohnungen'),plan('Empfehlung','Wir empfehlen Nr. 2: Haus 1 mit 3 Wohnungen, BGF 610 m2'),plan('Flächen','EG 220 m2, OG 220 m2, DG 155 m2'),eg+'eine Zeichnung mit heller Fläche',plan('Schnitte','+407,85\n+410,85')].map((x,i)=>seite('1',i,x)),seite('2',0,eg+'ein Grundriss, anders beschrieben'),
    ...['Lageplan','Ansichten','Grundriss Erdgeschoss','Grundriss Obergeschoss','Schnitte'].map((x,i)=>seite('3',i,x+', M 1:500\n'+fuell.repeat(2)+' '+i))]};
  const sb={from:t=>{let l=T[t]||[];const q={select:()=>q,eq:()=>q,in:(k,v)=>{l=l.filter(x=>v.includes(x[k]));return q},not:()=>q,or:f=>{const w=[...f.matchAll(/ilike\.%([^%]+)%/g)].map(m=>m[1].toLowerCase());if(w.length)l=l.filter(x=>w.some(y=>x.content.toLowerCase().includes(y)));return q},order:()=>q,limit:()=>q,then:(f,g)=>Promise.resolve({data:l,error:null}).then(f,g)};return q}};
  const l=await H.stellen(sb,'p',{P}),aus=n=>l.filter(x=>x.name.startsWith(n));assert.deepEqual(aus('Machbarkeitsstudie').map(x=>x.stelle),['Seite 2','Seite 3','Seite 4','Seite 6'],'ohne Moodboard, und der Grundriss steht schon als eigener Plan da');assert.equal(aus('Schemagrundriss').length,1);
  assert.equal(aus('Bauvoranfrage').length,H.GRENZEN.jeFremde);assert.ok(aus('Bauvoranfrage').every(x=>x.fremd));assert.ok(l.indexOf(aus('Bauvoranfrage')[0])>l.indexOf(aus('Machbarkeitsstudie')[0]));
  const e=H.eingabe(l);assert.equal(e.split(' fremd="ja"').length-1,2);assert.match(H.ANWEISUNG,/Eine Stelle mit fremd="ja" ist ein Plan ohne das Schriftfeld des Büros/);assert.match(H.ANWEISUNG,/gilt die empfohlene/);
  // Was Fachplaner beitragen, ist keine ältere Planung: Es zählt ganz.
  const vorher=T.minds_work_files[2].name;T.minds_work_files[2].name='Brandschutzkonzept drei Häuser.pdf';const fach=(await H.stellen(sb,'p',{P})).filter(x=>x.name.startsWith('Brandschutz'));assert.equal(fach.length,5);assert.ok(fach.every(x=>!x.fremd));T.minds_work_files[2].name=vorher;
  // Gibt es keine eigenen Pläne, zählen die anderen ganz.
  T.minds_work_files=T.minds_work_files.slice(2);T.minds_work_source_segments=T.minds_work_source_segments.filter(x=>x.file_id==='3');const allein=await H.stellen(sb,'p',{P});assert.equal(allein.length,5);assert.ok(allein.every(x=>!x.fremd));
});
test('Der Auftrag und das Schema: jede Liste hat ein Ende, und kein Beispiel nennt ein wirkliches Haus',()=>{
  const ohne=[];(function geh(x,wo){if(!x||typeof x!=='object')return;if(x.type==='array'&&!(x.maxItems>0))ohne.push(wo);for(const [k,y] of Object.entries(x))geh(y,wo+'.'+k)})(H.SCHEMA,'');assert.deepEqual(ohne,[]);
  assert.match(H.ANWEISUNG,/Zwei Stände desselben Entwurfs/);assert.match(H.ANWEISUNG,/34 = es gibt keinen/);
});
