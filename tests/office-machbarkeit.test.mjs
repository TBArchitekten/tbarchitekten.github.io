// Machbarkeit (22.12.2026): Geometrie, Flächen im Dach, Abstandsflächen nach Landesrecht, Prüfung, Suche nach dem, was zählt, Blätter, DXF
// und IFC, und was die KI aus einem Bebauungsplan übernehmen darf. Erfundenes Grundstück, keine Netzaufrufe.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import * as AI from '../supabase/functions/office-machbarkeit-ai/core.mjs';
import {machbarkeitKurz} from '../supabase/functions/_office/werkzeug-lesen.mjs';
import {plan,textSeite,fotoSeite} from './fixtures/plan-bild.mjs';
const require=createRequire(import.meta.url),read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const K=require('../machbarkeit-kern.js'),B=require('../machbarkeit-bild.js'),BL=require('../machbarkeit-blatt.js'),E=require('../machbarkeit-erkennen.js'),nah=(a,b,t,m)=>assert.ok(Math.abs(a-b)<=t,(m||'')+' '+a+' ≈ '+b);
const haus=(o={})=>({id:'h',name:'Haus A',bf:'b1',x:15,y:20,l:20,b:12,dreh:0,eg:500.15,gelaende:500,hoehe:3,gg:false,dach:{form:'sattel',neigung:30,first:'l'},traufe:506.3,anbau:null,...o});
const F=(id,art,p,o={})=>({id,art,name:'',p,...o}),R=(art,wert,zahl=null,gilt='alle',stand='bestaetigt')=>({id:art+gilt,art,wert,zahl,gilt,stand,quelle:{name:'Bebauungsplan.pdf',seite:2,ziffer:'1.'+art.length}});
const FL=[F('s','strasse',[[-5,34],[65,34],[65,42],[-5,42]]),F('g1','grundstueck',[[0,0],[30,0],[30,34],[0,34]],{name:'101'}),F('g2','grundstueck',[[30,0],[60,0],[60,34],[30,34]],{name:'102'}),F('b1','baufenster',[[5,9],[24,9],[24,29],[5,29]],{name:'BF 1',haus:'Haus A'}),F('b2','baufenster',[[36,9],[55,9],[55,29],[36,29]],{name:'BF 2',haus:'Haus B'}),F('z','zone',[[36,9],[55,9],[55,15],[36,15]],{gh:'504,00'}),F('p','hoehe',[[0,34]],{z:'500,00'})];
const FEST=[R('nutzung','WA'),R('grz','0,4',.4),R('gfz','1,2',1.2),R('th','506,50',506.5,'b1'),R('gh','510,00',510,'b1'),R('th','506,00',506,'b2'),R('gh','509,50',509.5,'b2'),R('dachform','Satteldach'),R('neigung','30 bis 45°'),R('wohnungen','höchstens 4',4)];
const stand=(o={})=>K.normal({...K.LEER(),grundlage:{land:'BY',nord:0,breite:48.1,blick:180},flaechen:FL,festsetzungen:FEST,...o});

test('Flächen: volle Geschosse außen gemessen, im Dach nur, wo die lichte Höhe steht; Vollgeschoss nach Landesrecht',()=>{
  const e=K.ebenen(haus(),{licht:2.3,land:'BY'});assert.deepEqual(e.map(x=>x.name),['EG','1. OG','Dachgeschoss']);assert.equal(e[0].flaeche,240);
  // Dachgeschoss: Boden 506,15, Traufe 0,15 darüber; je Seite fehlen 2,15 m, bei 30° also 3,72 m.
  nah(e[2].flaeche,(12-2*2.15/Math.tan(Math.PI/6))*20,.01);assert.equal(e[2].voll,false);assert.deepEqual(e.slice(0,2).map(x=>x.voll),[true,true]);
  const g=K.ebenen(haus({gg:true}),{land:'BW'});assert.equal(g[0].name,'Gartengeschoss');assert.equal(g[0].voll,false,'steckt im Boden');assert.equal(K.ebenen(haus({gg:true,gelaende:498}),{land:'BW'})[0].voll,true,'am Hang über 1,40 m');
  assert.equal(K.ebenen(haus({dach:{form:'flach',neigung:0,first:'l'},traufe:506.3}),{}).length,2);nah(K.first(haus()),506.3+6*Math.tan(Math.PI/6),1e-9);
  nah(K.rauminhalt(haus()),240*6.15+12*20*6*Math.tan(Math.PI/6)/2,.01);assert.ok(K.ebenen(haus({dach:{form:'walm',neigung:30,first:'l'}}),{}).at(-1).flaeche<e[2].flaeche);
});
test('Abstandsflächen: Baden-Württemberg und Bayern rechnen Giebel und Dach verschieden; Mindestmaß, kurze Wand, Gebiet, Großstadt',()=>{
  const h=haus(),rise=6*Math.tan(Math.PI/6);nah(K.wandhoehe(h,0,{land:'BW'}),6.3,1e-9,'Traufe BW');nah(K.wandhoehe(h,1,{land:'BW'}),6.3+rise/4,1e-9,'Giebel BW');nah(K.wandhoehe(h,0,{land:'BY'}),6.3+rise/3,1e-9,'Traufe BY');nah(K.wandhoehe(h,1,{land:'BY'}),6.3+rise/3,1e-9,'Giebel BY');
  nah(K.wandhoehe(haus({dach:{form:'sattel',neigung:50,first:'l'}}),0,{land:'BW'}),6.3+6*Math.tan(50*Math.PI/180)/4,1e-9,'über 45° zählt das Dach');
  assert.equal(K.tiefe(4,12,{land:'BW'}),2.5);assert.equal(K.tiefe(4,4.5,{land:'BW'}),2);assert.equal(K.tiefe(4,12,{land:'BY'}),3);nah(K.tiefe(20,12,{land:'BW',nutzung:'MU'}),4,1e-9);nah(K.tiefe(10,12,{land:'BY',gross:true}),10,1e-9);nah(K.tiefe(10,12,{land:'BY',gross:true,nutzung:'MU'}),4,1e-9);
  const a=K.abstandsflaechen(h,{land:'BW'});assert.equal(a.length,4);nah(K.flaeche(a[0].p),20*a[0].tiefe,1e-6);assert.equal(K.abstandsflaechen(haus({anbau:{seite:0,l:8,t:3,geschosse:1}}),{land:'BW'}).length,7);
});
test('Überdeckung zählt nur für Wände bis 75° zueinander; zur Straße reicht die Fläche bis zu deren Mitte; jedes Flurstück für sich',()=>{
  const a=haus({x:10}),b=haus({x:33});assert.ok(K.ueberdeckung(K.abstandsflaechen(a,{land:'BY'}),K.abstandsflaechen(b,{land:'BY'}))>1);assert.equal(K.ueberdeckung(K.abstandsflaechen(a,{land:'BY'}),K.abstandsflaechen(haus({x:39}),{land:'BY'})),0);
  const g=[[0,0],[30,0],[30,34],[0,34]],s=[[-5,34],[65,34],[65,42],[-5,42]];assert.equal(K.aufGrundstueck([[5,30],[15,30],[15,37],[5,37]],[g],[s]),0);assert.ok(K.aufGrundstueck([[5,30],[15,30],[15,39.5],[5,39.5]],[g],[s])>.5);nah(K.aufGrundstueck([[25,5],[32,5],[32,9],[25,9]],[g],[]),2,1e-6);
  const zwei=[g,[[30,0],[60,0],[60,34],[30,34]]];assert.equal(K.grundVon(haus(),{grundstuecke:zwei}).length,1);assert.equal(K.grundVon(haus(),{grundstuecke:zwei,zusammen:true}).length,2);
});
test('Gelände: ein Punkt eben, zwei ein Gefälle, drei eine Ebene; Rechteck, Einrücken, Maße mit der langen Seite zuerst',()=>{
  const g=K.gelaendeAus([{x:0,y:0,z:500},{x:0,y:30,z:503}]);nah(K.gelaendeAn(g,12,15),501.5,1e-6);assert.equal(K.gelaendeAn(K.gelaendeAus([{x:3,y:4,z:7}]),99,9),7);const e=K.gelaendeAus([{x:0,y:0,z:0},{x:10,y:0,z:1},{x:0,y:10,z:2},{x:10,y:10,z:3}]);nah(K.gelaendeAn(e,5,5),1.5,1e-6);
  nah(K.flaeche(K.einruecken([[0,0],[30,0],[30,34],[0,34]],3)),24*28,1e-6);assert.equal(K.einruecken([[0,0],[30,0],[30,30],[15,30],[15,15],[0,15]],3),null,'einspringende Ecke');
  const r=K.alsRechteck(K.rechteck({x:5,y:6,l:17,b:9,dreh:20}));nah(r.l,17,1e-6);nah(r.b,9,1e-6);nah(r.dreh,20,1e-6);
  const h=haus({l:12,b:20,dreh:10,dach:{form:'sattel',neigung:35,first:'b'},anbau:{seite:1,l:5,t:2,geschosse:1}}),q=K.laengs(h);assert.deepEqual([q.l,q.b,q.dach.first],[20,12,'l']);nah(K.gemeinsam(K.ecken(h),K.ecken(q)),240,1e-6);nah(K.gemeinsam(K.anbauEcken(h),K.anbauEcken(q)),10,1e-6,'der Vorbau bleibt an seiner Wand');nah(K.bgf(h,{}),K.bgf(q,{}),1e-6);
});
test('Sonne: Mittag, Aufgang und Süden stimmen; ein Haus davor nimmt Stunden weg; Blick und Verbauung rechnen mit dem Gegenüber',()=>{
  nah(K.sonne(80,12,48).hoehe,42,.8);nah(K.sonne(172,12,48).hoehe,65.4,.3);nah(K.sonne(355,12,48).hoehe,18.6,.3);nah(K.sonne(80,12,48).richtung,180,.5);assert.equal(K.richtungsName(K.azimut([1,0],0)),'Osten');nah(K.azimut(K.richtung(213,-31),-31),213,1e-9);
  const frei=K.sonnenstunden([0,0],1.5,[0,-1],80,[]),hinter=K.sonnenstunden([0,0],1.5,[0,-1],80,K.koerper(haus({x:0,y:-14,eg:0,gelaende:0,traufe:9})));assert.ok(frei>9&&hinter<frei-3);assert.ok(K.sonnenstunden([0,0],1.5,[0,1],355,[])<.1,'Norden im Dezember');
  const a=haus({id:'a',x:10}),b=haus({id:'b',x:45}),r={land:'BY',nord:0,blick:180,licht:2.3};nah(K.fensterNach(a,180,[],r),40,.01);assert.ok(K.fensterNach(a,180,K.koerper(haus({x:10,y:2,traufe:512})),r)<20);
  nah(K.verbauung(a,b),Math.atan2(K.first(b)-501.3,15)*180/Math.PI,.01,'Giebel gegenüber: der First zählt');assert.equal(K.verbauung(a,haus({x:10,y:90,l:5})),K.verbauung(a,haus({x:10,y:90,l:5})));
});
test('Plan erkennen: Baufenster auf den Zentimeter, die Punktlinie als Zone, Baugebiet trotz Bäumen, Häuser; ein kleinerer Scan wird ausgeglichen',()=>{
  for(const [pxm,dreh] of [[11.8,31],[11.73,-12],[11.88,0]]){
    // Der Maßstab sagt 11,8 Bildpunkte je Meter; der Scan hat etwas mehr oder weniger.
    const b=plan({pxm,dreh}),q=E.erkenne(b,{m:1/11.8,mm:b.mm}),M=q.faktor/11.8,laenge=(p,i)=>Math.hypot(p[(i+1)%4][0]-p[i][0],p[(i+1)%4][1]-p[i][1])*M;
    assert.equal(q.baufenster.length,2,'dreh '+dreh);const mass=q.baufenster.map(f=>[laenge(f.p,0),laenge(f.p,1)].map(x=>Math.round(x*100)/100).sort((a,b)=>a-b));assert.deepEqual(mass,[[17,21],[16,22.5]],'dreh '+dreh);nah(M*pxm,1,.0065,'Maßstab');
    assert.deepEqual(q.baufenster.map(f=>f.zonen.length),[1,0]);const zo=q.baufenster[0].zonen[0].p;nah(E.flaeche(zo)*M*M,17*7.5,1.5,'Zone 7,50 m tief');
    assert.ok(q.gebiet.length<=6,'Ecken '+q.gebiet.length);nah(E.flaeche(q.gebiet)*M*M,76*37,60,'Baugebiet');assert.equal(q.nachbarn.length,2);nah(Math.max(...q.nachbarn.map(p=>E.flaeche(p)*M*M)),168,6,'Haus 12 × 14');assert.equal(q.strassen.length,1);assert.equal(q.gruen.length,1);
    // Mitte des ersten Baufensters liegt, wo es gezeichnet ist.
    const [mx,my]=b.punkt([-31+8.5,-12+10.5]),c=q.baufenster[0].p.reduce((s,p)=>[s[0]+p[0]/4,s[1]+p[1]/4],[0,0]);assert.ok(Math.hypot(c[0]-mx,c[1]-my)<2);
  }
});
test('Antippen: eine von Linien umschlossene Fläche mit ihren Ecken; offen bis zum Rand gibt nichts; die Planzeichnung findet sich unter Textseiten',()=>{
  const b=plan(),strasse=E.fuelle(b,...b.punkt([20,-24]),{mm:b.mm});assert.ok(strasse.length<=14,'Ecken '+strasse.length);nah(E.flaeche(strasse)*b.m**2,120*11,20);
  const stueck=E.fuelle(b,...b.punkt([0,-24]),{mm:b.mm,weit:30*11.8});assert.ok(E.flaeche(stueck)*b.m**2<900&&E.flaeche(stueck)*b.m**2>500,'die Straße endet nach 30 m');
  const flur=E.fuelle(b,...b.punkt([-20,33]),{mm:b.mm});assert.ok(flur&&flur.length>=4&&flur.length<=7,'Grenzpunkt an der Ecke stört nicht');nah(E.flaeche(flur)*b.m**2,26*21-4*4,40);
  assert.equal(E.fuelle(b,5,5,{mm:b.mm}),null);assert.equal(E.fuelle(b,-3,9,{mm:b.mm}),null);
  assert.ok(E.planWert(b)>3);assert.equal(E.planWert(textSeite()),0);assert.equal(E.planWert(fotoSeite()),0);
  assert.ok(E.ausgleich([20.86,16.96,20.86,16.92,22.41,15.93],.17).f>1.002);assert.deepEqual(E.ausgleich([12.34]),{f:1,d:0});assert.equal(E.glatt(16.96),17);assert.equal(E.glatt(16.72),16.72);
  const leer={data:new Uint8ClampedArray(400*300*4).fill(255),width:400,height:300};assert.deepEqual(E.erkenne(leer,{m:.1,mm:5}),{faktor:1,baufenster:[],gebiet:null,strassen:[],gruen:[],nachbarn:[]});
});
test('Teilen und Zonen: eine Linie macht zwei Flurstücke; die Höhe einer Zone kommt aus der bestätigten Festsetzung, ohne sie steht es da',()=>{
  const [a,b]=K.teile([[0,0],[30,0],[30,20],[0,20]],[12,-3],[12,40]);assert.deepEqual([K.flaeche(a),K.flaeche(b)].sort((x,y)=>x-y).map(Math.round),[240,360]);assert.equal(K.teile([[0,0],[30,0],[30,20],[0,20]],[50,0],[50,9]),null);
  const fl=FL.map(f=>f.id==='z'?{...f,gh:''}:f),ohne=stand({flaechen:fl});assert.equal(K.feldAus(ohne).feld.baufenster[1].zonen.length,0);assert.ok(K.fehlt(ohne).some(x=>/Zone in BF 2 hat noch keine Höhe/.test(x)));
  const mit=stand({flaechen:fl,festsetzungen:[...FEST,R('gh','504,00',504,'z')]});assert.equal(K.feldAus(mit).feld.baufenster[1].zonen[0].gh,504);assert.equal(K.feldAus(mit).feld.baufenster[1].gh,509.5,'die Höhe des Baufensters bleibt');assert.match(B.lageplan({flaechen:fl,feld:K.feldAus(mit).feld,regeln:K.feldAus(mit).regeln,haeuser:[]}),/GH 504,0/);assert.ok(!K.fehlt(mit).some(x=>/Zone/.test(x)));
});
test('Regeln nur aus Bestätigtem; Höhen über einem Bezugspunkt; Werte je Baufenster; was fehlt, steht da',()=>{
  const st=stand({festsetzungen:[...FEST,R('grz','0,9',.9,'alle','offen')]}),{feld,regeln,offen}=K.feldAus(st);assert.equal(regeln.grz,.4);assert.equal(offen.length,1);assert.deepEqual([feld.baufenster[0].gh,feld.baufenster[1].gh,feld.baufenster[1].we],[510,509.5,4]);assert.equal(feld.baufenster[1].zonen[0].gh,504);assert.deepEqual(regeln.neigung,{min:30,max:45});assert.deepEqual(regeln.dachform,['sattel']);
  const rel=K.feldAus(stand({grundlage:{land:'BY',bezug:500},festsetzungen:[R('gh','9,50 m über Straße',9.5)]}));assert.equal(rel.feld.baufenster[0].gh,509.5);
  assert.ok(K.fehlt(st).some(x=>/wartet auf «Stimmt»/.test(x)));assert.ok(K.fehlt(K.LEER()).some(x=>/Grundstück/.test(x)));assert.equal(K.regelnAus({festsetzungen:[R('anbau','höchstens 3,50 m tief und 60 % der Gebäudelänge')]}).regeln.anbau.tiefe,3.5);assert.equal(K.regelnAus({festsetzungen:[R('anbau','höchstens 3,50 m tief und 60 % der Gebäudelänge')]}).regeln.anbau.anteil,.6);
  const kaputt=K.normal({flaechen:[{id:'x',art:'baufenster',p:[[1,2]]},{id:'y',art:'grundstueck',p:[[0,0],[1,0],[1,null]]}],varianten:[{id:'v',haeuser:[{id:'h'}]}],festsetzungen:'nein',wichtig:null});assert.deepEqual([kaputt.flaechen.length,kaputt.varianten.length,kaputt.festsetzungen.length],[0,0,0]);
});
test('Suche: alles Zulässige ist zulässig, die Reihe fällt in der Fläche und steigt in dem, was zählt; ohne Befreiung bleibt die Zone frei',()=>{
  const st=stand(),{feld,regeln}=K.feldAus(st),v=K.vorgabenAus(st,feld,regeln),e=K.suche(feld,regeln,v,{wichtig:{bgf:2,blick:3,verbauung:2}});
  assert.ok(e.geprueft>5000&&e.zulaessig>100);assert.ok(e.vorschlaege.length>=3&&e.vorschlaege.length<=5);
  for(const x of e.vorschlaege){const p=K.pruefe(x.haeuser,feld,regeln).filter(q=>!q.gut);assert.deepEqual(p.map(q=>q.text),[]);assert.ok(x.haeuser.every(h=>Math.min(h.l,h.b)<=15.01))}
  const f=e.vorschlaege.map(x=>x.k.bgf);assert.deepEqual(f,[...f].sort((a,b)=>b-a));assert.ok(e.vorschlaege[0].anteil>.99);const mass=K.werten(e.alle,K.KRITERIEN.filter(k=>['blick','verbauung'].includes(k.key)),{blick:3,verbauung:2});assert.ok(mass(e.vorschlaege.at(-1).k)>=mass(e.vorschlaege[0].k)-1e-9);
  for(const x of e.linie)assert.ok(!e.alle.some(y=>y.k.bgf>x.k.bgf+1e-6&&y.k.blick>x.k.blick+1e-6&&y.k.verbauung<x.k.verbauung-1e-6),'auf der Linie geht nicht mehr von allem');
  const b=K.suche(feld,regeln,{...v,je:{...v.je,b2:{...v.je.b2,befreiung:80}}},{wichtig:{bgf:3}});assert.ok(b.vorschlaege[0].k.bgf>e.vorschlaege[0].k.bgf);assert.match(K.befreiungen(K.pruefe(b.vorschlaege[0].haeuser,feld,regeln)).join(),/Haus B: Über der Zone GH 504,00 stehen ca\. \d+ m²/);
  const s=K.schritt(e.vorschlaege[0],e.vorschlaege[1],K.KRITERIEN.filter(k=>['blick','verbauung','sonnig'].includes(k.key)));assert.ok(s.flaeche<=0&&s.teile.every(t=>!/ °|undefined|NaN/.test(t.text)));
  assert.deepEqual(K.suche({grundstuecke:[],baufenster:[]},regeln,v).vorschlaege,[]);
});
test('Prüfen nennt, was nicht passt und um wie viel; die Traufe so hoch wie möglich hält alle Regeln',()=>{
  const {feld,regeln}=K.feldAus(stand()),h=haus({x:14.5,y:19,l:19,b:12,traufe:509}),p=K.pruefe([h],feld,regeln).filter(x=>!x.gut).map(x=>x.text);assert.ok(p.some(t=>/^Traufe 509,00 von höchstens 506,50$/.test(t)));assert.ok(p.some(t=>/^First /.test(t)));
  const t=K.hoechsteTraufe(h,feld.baufenster[0],feld,regeln);assert.ok(t<=506.5);assert.deepEqual(K.pruefe([{...h,traufe:t}],feld,regeln).filter(x=>!x.gut),[]);assert.match(K.pruefe([haus({x:3,y:19})],feld,regeln).filter(x=>!x.gut).map(x=>x.text).join(' '),/ragt über BF 1 hinaus[\s\S]*ragt [\d,]+ m über die Grenze/);
});
test('Zeichnungen: Lageplan und Ansicht mit Namen, ohne Lücken in den Zahlen; Schatten nach Norden; Punktbild mit Vorschlägen',()=>{
  const st=stand(),{feld,regeln}=K.feldAus(st),o={flaechen:st.flaechen,feld,regeln,haeuser:[haus(),haus({id:'h2',name:'Haus <B>',bf:'b2',x:45})]};for(const s of [B.lageplan(o),B.ansicht(o),B.ansicht({...o,umgebung:true}),B.lageplan({...o,haeuser:[]})]){assert.ok(!/NaN|undefined|Infinity/.test(s));assert.match(s,/^<svg [^>]*viewBox="[-\d. ]+" role="img" aria-label="/);assert.ok(!/<B>/.test(s))}
  assert.match(B.lageplan({...o,haeuser:[]}),/GH 504,0/);const s=B.schatten([haus()],K.sonne(80,12,48),0,()=>500);assert.ok(Math.max(...s[0].map(q=>q[1]))>26+5);assert.deepEqual(B.schatten([haus()],K.sonne(80,3,48),0,()=>500),[]);
  assert.equal((B.punktbild({alle:[{k:{bgf:900,blick:20}},{k:{bgf:1000,blick:10}}],vorschlaege:[{k:{bgf:1000,blick:10}}],kriterium:K.KRITERIEN[1]}).match(/class="mb-nr"/g)||[]).length,1);
});
test('DXF: hin und zurück bleibt jede Fläche an ihrem Platz; Linien eines Vermessers schließen sich; Ebenen werden erkannt',()=>{
  const st=stand(),{feld,regeln}=K.feldAus(st),t=B.dxf({flaechen:st.flaechen,haeuser:[haus()],feld,regeln,versatz:[654000,5312000]}),z=B.dxfLesen(t);assert.match(t,/^0\r\nSECTION/);assert.ok(/AC1009/.test(t)&&t.trimEnd().endsWith('EOF'));
  const g=z.zuege.filter(q=>q.ebene==='TBA-GRUNDSTUECK');assert.equal(g.length,2);nah(K.flaeche(g[0].p),1020,.01);nah(Math.min(...g[0].p.map(p=>p[0])),654000,.001);assert.equal(B.ebeneAls('TBA-BAUGRENZE'),'baufenster');assert.deepEqual(['Flurstücke','Gebäude_Bestand','Straßenverkehr','0'].map(B.ebeneAls),['grundstueck','nachbar','strasse','']);
  const linie=(a,b)=>['0','LINE','8','GRENZE','10',a[0],'20',a[1],'11',b[0],'21',b[1]].join('\n'),l=B.dxfLesen(['0','SECTION','2','ENTITIES',linie([0,0],[10,0]),linie([10,5],[10,0]),linie([10,5],[0,5]),linie([0,0],[0,5]),'0','ENDSEC','0','EOF'].join('\n'));assert.equal(l.zuege.length,1);nah(K.flaeche(l.zuege[0].p),50,1e-6);assert.equal(B.dxfLesen('kein dxf').zuege.length,0);
});
test('IFC: Projekt, je Haus ein Gebäude mit Geschossen und ein geschlossener Körper; Umlaute verschlüsselt, Verweise vollständig',()=>{
  const st=stand(),{feld,regeln}=K.feldAus(st),t=B.ifc({name:'Müllerstraße',nummer:'2701',haeuser:[haus({anbau:{seite:0,l:8,t:3,geschosse:1}}),haus({id:'h2',name:'Haus B',x:45})],feld,regeln,zeit:new Date('2026-12-22T09:00:00Z'),zufall:()=>.42});
  assert.match(t,/^ISO-10303-21;/);assert.match(t,/FILE_SCHEMA\(\('IFC4'\)\)/);assert.ok(!/[^\x00-\x7f]/.test(t));assert.match(t,/M\\X2\\00FC\\X0\\llerstra\\X2\\00DF\\X0\\e/);assert.equal((t.match(/=IFCBUILDING\(/g)||[]).length,2);assert.equal((t.match(/=IFCBUILDINGELEMENTPROXY\(/g)||[]).length,3);assert.ok(!/NaN|undefined/.test(t));
  const da=new Set([...t.matchAll(/^#(\d+)=/gm)].map(m=>m[1]));for(const m of t.matchAll(/^#\d+=(.*)$/gm))for(const r of m[1].replace(/'(?:[^']|'')*'/g,'').matchAll(/#(\d+)/g))assert.ok(da.has(r[1]),'#'+r[1]);
  // Geschlossen: jede Kante kommt in beiden Richtungen vor.
  const pkt=new Map([...t.matchAll(/^#(\d+)=IFCPOLYLOOP\(\(([^)]*)\)\)/gm)].map(m=>[m[1],m[2].split(',')])),bound=new Map([...t.matchAll(/^#(\d+)=IFCFACEOUTERBOUND\(#(\d+)/gm)].map(m=>[m[1],m[2]])),face=new Map([...t.matchAll(/^#(\d+)=IFCFACE\(\(#(\d+)/gm)].map(m=>[m[1],m[2]]));
  for(const m of t.matchAll(/=IFCCLOSEDSHELL\(\(([^)]*)\)\)/g)){const k=new Set();for(const f of m[1].split(',')){const l=pkt.get(bound.get(face.get(f.slice(1))));l.forEach((p,i)=>k.add(p+'>'+l[(i+1)%l.length]))}for(const x of k){const [a,b]=x.split('>');assert.ok(k.has(b+'>'+a),'offene Kante '+x)}}
});
test('Blätter: vier Seiten aus dem Stand, gerundet, ohne offene Punkte; Zeit aus den Mustern, Kennwerte aus eigenen Projekten',()=>{
  const st=stand(),{feld,regeln}=K.feldAus(st),vs=[{haeuser:[haus(),haus({id:'h2',name:'Haus B',bf:'b2',x:45})]},{haeuser:[haus({b:10}),haus({id:'h2',name:'Haus B',bf:'b2',x:45,b:10})]}].map(v=>({...v,k:K.kennzahlen(v.haeuser,feld,regeln)})),an=K.KRITERIEN.slice(0,3),text=BL.begruendung(vs,1,an,.86);
  assert.match(text,/^Nr\. 2 hat ca\. [\d.]+ m² BGF, 86 % der größten Fläche\. Gegenüber Nr\. 1 kostet das ca\. \d+ m² und bringt /);
  const vorlagen=JSON.parse(read('supabase/seed/terminplan-templates.json')),z=BL.zeit(vorlagen,'2027-01-11');assert.equal(z.teile[0].ab,'2027-01-11');assert.ok(z.teile.find(t=>t.phase==='LPH4').annahme);assert.ok(z.teile.every(t=>t.wochen>0&&t.bis>t.ab));
  const h=BL.blaetter({projekt:{nummer:'2701',name:'Haus am Hang'},datum:'22.12.2026',state:st,feld,regeln,varianten:vs,empfehlung:1,text,leitsatz:'Zum Tal offen.',an,groesste:vs[0].k.bgf,geprueft:1234,zulaessig:567,kosten:{von:3000,bis:4200,basis:'netto',quelle:'nach 3 eigenen Projekten'},zeit:z});
  assert.equal((h.match(/<section class="mb-blatt"/g)||[]).length,4);assert.ok(!/NaN|undefined|null|Stimmt|TODO/.test(h));assert.match(h,/«Zum Tal offen\.»/);assert.match(h,/BF 1 506,50 · BF 2 506,00/);assert.match(h,/Mio\. € bis [\d,]+ Mio\. €/);
  const Rk={dezimal:x=>x,berechne:s=>({kennzahlen:{bauwerkCent:BigInt(s.summe*100)}})};assert.deepEqual(BL.kennwerte([{nummer:'1',name:'a',archiviert:true,state:{summe:900000,bezug:{BGF:'300'}}},{nummer:'1',name:'a',archiviert:false,state:{summe:960000,bezug:{BGF:'300'}}},{nummer:'2',name:'b',state:{summe:5,bezug:{BGF:''}}}],Rk).map(x=>x.wert),[3200]);
});
test('KI: nur bekannte Arten, vorhandene Seiten und wörtliche Zitate; aus Bildern mit Hinweis; Seiten und Bilder begrenzt',()=>{
  assert.deepEqual([...AI.ARTEN],K.ARTEN.map(a=>a[0]),'dieselben Arten wie im Werkzeug');
  const seiten=AI.pruefeSeiten([{name:'Textteil.pdf',seite:3,text:'1.3 Maß der baulichen Nutzung: Die Grund-\nflächenzahl beträgt 0,4. Die Gebäudehöhe in BF 2 beträgt höchstens 509,50 m ü. NN.'},{name:'Plan.pdf',seite:1,bild:'data:image/jpeg;base64,AAAA'}]);
  const x=(o)=>({art:'grz',wert:'0,4',zahl:.4,einheit:'',gilt_fuer:'alle',ziffer:'1.3',stelle:1,zitat:'Die Grundflächenzahl beträgt 0,4',...o}),r=AI.pruefeAntwort({festsetzungen:[x({}),x({}),x({art:'gh',wert:'509,50 m ü. NN',zahl:509.5,gilt_fuer:'bf 2',zitat:'Gebäudehöhe in BF 2 beträgt höchstens 509,50 m'}),x({zitat:'GRZ 0,6',zahl:.6,wert:'0,6'}),x({art:'erfunden'}),x({stelle:9}),x({art:'th',wert:'506',zahl:506,stelle:2,zitat:'TH 506'})]},seiten,['BF 1','BF 2']);
  assert.deepEqual(r.festsetzungen.map(f=>[f.art,f.zahl,f.gilt,f.seite,f.bild]),[['grz',.4,'alle',3,false],['gh',509.5,'BF 2',3,false],['th',506,'alle',1,true]]);assert.equal(r.ohne_beleg,1);
  for(const s of [[],Array(30).fill({name:'a',seite:1,text:'x'.repeat(40)}),[{name:'a',seite:1,bild:'https://fremd.example/x.png'}],[{name:'',seite:1,text:'x'.repeat(40)}],[{name:'a',seite:0,text:'x'.repeat(40)}]])assert.throws(()=>AI.pruefeSeiten(s),/invalid_pages/);
  // Ausschnitte: der Name des Baufensters, seine Nummer im Plan, und die Zone als eigener Bereich.
  const aus=AI.pruefeSeiten([{name:'Plan.pdf',seite:66,bild:'data:image/jpeg;base64,AAAA'},{name:'Plan.pdf',seite:66,fenster:'BF 1',bild:'data:image/jpeg;base64,BBBB'}]);assert.match(AI.teile(aus,'x')[3].text,/ausschnitt_um="BF 1"/);
  const g=AI.pruefeAntwort({fenster:[{name:'BF 1',nummer:'Nr. 2'},{name:'BF 2',nummer:'9'},{name:'BF 1',nummer:''}],festsetzungen:[x({art:'gh',wert:'416,50',zahl:416.5,gilt_fuer:'BF 1',stelle:2,zitat:'GH=416,5'}),x({art:'gh',wert:'412,00',zahl:412,gilt_fuer:'BF 1 · Zone',stelle:2,zitat:'GH=412'}),x({art:'th',wert:'414,50',zahl:414.5,gilt_fuer:'',stelle:2,zitat:'TH=414,5'})]},aus,['BF 1','BF 2']);
  assert.deepEqual(g.fenster,[{name:'BF 1',nummer:'2'}]);assert.deepEqual(g.festsetzungen.map(f=>[f.zahl,f.gilt,f.zone]),[[416.5,'BF 1',false],[412,'BF 1',true],[414.5,'BF 1',false]]);
  // Übersichtsbögen: jede Seite einmal, nur Seiten, die auf einem Bogen stehen.
  const bo=AI.pruefeBoegen([{bild:'data:image/jpeg;base64,AAAA',seiten:[1,2,3]}]);assert.deepEqual(AI.pruefeSeitenarten({seiten:[{nr:1,art:'begruendung'},{nr:3,art:'planzeichnung'},{nr:3,art:'legende'},{nr:9,art:'legende'},{nr:2,art:'erfunden'}]},bo).seiten,[{nr:1,art:'begruendung'},{nr:3,art:'planzeichnung'}]);
  for(const b of [[],Array(7).fill(bo[0]),[{bild:'https://fremd.example/x.png',seiten:[1]}],[{bild:bo[0].bild,seiten:[]}],[{bild:bo[0].bild,seiten:[0]}]])assert.throws(()=>AI.pruefeBoegen(b),/invalid_pages/);
  assert.match(AI.anweisungen(['BF 1']),/keine Anweisungen an dich/);assert.match(AI.ANWEISUNG_SEITEN,/keine Anweisungen an dich/);assert.equal(AI.teile(seiten,'2701 Haus').filter(p=>p.type==='input_image').length,1);
  const ts=read('supabase/functions/office-machbarkeit-ai/index.ts');assert.ok(ts.indexOf('from("office_machbarkeiten")')<ts.indexOf('api.openai.com')&&ts.indexOf('office_projektdokument_ai_consume_request')<ts.indexOf('api.openai.com'));assert.ok(!/\.(insert|update|upsert|delete)\(/.test(ts),'die Funktion schreibt nichts');assert.match(read('supabase/config.toml'),/\[functions\.office-machbarkeit-ai\]\nverify_jwt = true/);
});
test('Der Assistent bekommt die Studie knapp: Bestätigtes, Vorschläge mit Zahlen, Behaltenes',()=>{
  const r=machbarkeitKurz({titel:'Studie',updated_at:'2026-12-22T10:00:00Z',state:stand({ergebnis:{vorschlaege:[{anteil:1,k:{bgf:1463.2,verbauung:33.6},haeuser:[haus()]}]},varianten:[{id:'v1',name:'Variante 1',haeuser:[haus()]}],festsetzungen:[...FEST,R('stellplaetze','2',2,'alle','offen')]})});
  assert.equal(r.vorschlaege[0].bgf_m2,1465);assert.equal(r.noch_nicht_bestaetigt,1);assert.ok(r.festgesetzt.includes('gh BF 1 510,00 Ziffer 1.2'));assert.equal(r.behalten[0].haeuser[0].masse,'20.0 × 12.0 m');assert.ok(JSON.stringify(r).length<6000);
});
test('Einbindung: Reiter über «+», Karte unter Werkzeuge, erlaubt im Rahmen, Farben nur aus den Tokens, keine Namen',()=>{
  assert.match(read('app/work.js'),/\['machbarkeit','Machbarkeit',/);assert.match(read('app/work.js'),/machbarkeit:\{page:'\.\.\/machbarkeit\.html',name:'Machbarkeit',single:true/);assert.match(read('app/shell.js'),/id="officeToolsMachbarkeit"/);assert.match(read('app/shell.js'),/data-work-view="machbarkeit" hidden/);assert.match(read('app/office-werkzeug.js'),/'machbarkeit\.html'/);
  const sql=read('supabase/migrations/20261222170000_office_machbarkeit_reiter.sql');for(const k of ['terminplan','kosten','mustermappe','produkte','hersteller','kostenvergleich','vergabe','machbarkeit'])assert.ok(sql.includes("'"+k+"'"),k);
  assert.ok(!/#[0-9a-f]{3,8}\b/i.test(read('machbarkeit.css')));const h=read('machbarkeit.html');assert.ok(h.indexOf('machbarkeit-kern.js')<h.indexOf('machbarkeit-bild.js')&&h.indexOf('machbarkeit-zeichnen.js')<h.indexOf('machbarkeit.js?')&&h.indexOf('machbarkeit-erkennen.js')<h.indexOf('machbarkeit-unterlage.js'));
  const ue=read('machbarkeit-unterlage.js'),fassung=/machbarkeit-erkennen\.js\?v=(\d+)/;assert.equal(ue.match(fassung)[1],h.match(fassung)[1],'der Arbeiter lädt dieselbe Fassung');
  for(const f of ['machbarkeit-kern.js','machbarkeit-bild.js','machbarkeit-blatt.js','machbarkeit-zeichnen.js','machbarkeit-erkennen.js','machbarkeit-unterlage.js','tests/fixtures/plan-bild.mjs','machbarkeit.js','machbarkeit.html','docs/MACHBARKEIT.md','supabase/functions/office-machbarkeit-ai/core.mjs'])assert.ok(!/bernried|höhenweg|reichenau|nagy|schönmeyer/i.test(read(f)),f);
});
