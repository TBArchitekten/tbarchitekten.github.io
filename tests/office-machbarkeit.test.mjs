// Machbarkeit (22.12.2026): Geometrie, Flächen im Dach, Abstandsflächen nach Landesrecht, Prüfung, Suche nach dem, was zählt, Blätter, DXF
// und IFC, und was die KI aus einem Bebauungsplan übernehmen darf. Erfundenes Grundstück, keine Netzaufrufe.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import * as AI from '../supabase/functions/office-machbarkeit-ai/core.mjs';
import {machbarkeitKurz} from '../supabase/functions/_office/werkzeug-lesen.mjs';
import {plan,textSeite,fotoSeite} from './fixtures/plan-bild.mjs';
import * as D from './fixtures/ort-dienste.mjs';
const require=createRequire(import.meta.url),read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const K=require('../machbarkeit-kern.js'),B=require('../machbarkeit-bild.js'),BL=require('../machbarkeit-blatt.js'),E=require('../machbarkeit-erkennen.js'),O=require('../machbarkeit-ort.js'),U=require('../machbarkeit-umgebung.js'),C=require('../machbarkeit-kosten.js'),KR=require('../kosten-rechnen.js'),nah=(a,b,t,m)=>assert.ok(Math.abs(a-b)<=t,(m||'')+' '+a+' ≈ '+b);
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
  const b=plan(),strasse=E.fuelle(b,...b.punkt([20,-24]),{mm:b.mm});assert.ok(strasse.length<=14,'Ecken '+strasse.length);nah(E.flaeche(strasse)*b.m**2,120*11,40);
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
test('Regeln: Gelesenes zählt sofort, Entferntes nie, zwischen zwei Werten der strengere; Höhen über einem Bezugspunkt; Werte je Baufenster',()=>{
  const st=stand({festsetzungen:[...FEST,R('grz','0,9',.9,'alle','verworfen'),{...R('gfz','1,1',1.1,'alle','gelesen'),id:'gfz2'},{...R('th','505',505,'?','gelesen'),id:'x'}]}),{feld,regeln,offen}=K.feldAus(st);assert.equal(regeln.grz,.4);assert.equal(regeln.gfz,1.2,'was eine Person bestätigt hat, geht vor');assert.equal(offen.length,1,'ohne Baufenster rechnet eine Höhe nicht');assert.deepEqual([feld.baufenster[0].gh,feld.baufenster[1].gh,feld.baufenster[1].we],[510,509.5,4]);assert.equal(feld.baufenster[1].zonen[0].gh,504);assert.deepEqual(regeln.neigung,{min:30,max:45});assert.deepEqual(regeln.dachform,['sattel']);
  const zwei=o=>K.regelnAus({festsetzungen:[{...R('grz','0,4',.4,'alle','gelesen'),id:'a'},{...R('grz','0,3',.3,'alle','gelesen'),id:'b'}],...o}).regeln.grz;assert.equal(zwei(),.3);
  // Alte Studien kennen «offen»: das zählt jetzt als gelesen.
  assert.equal(K.normal({festsetzungen:[R('grz','0,4',.4,'alle','offen')]}).festsetzungen[0].stand,'gelesen');
  const rel=K.feldAus(stand({grundlage:{land:'BY',bezug:500},festsetzungen:[R('gh','9,50 m über Straße',9.5)]}));assert.equal(rel.feld.baufenster[0].gh,509.5);
  // Wo gemessen wird und was die Höhe überschreiten darf, ist keine Höhe.
  const mess=K.feldAus(stand({festsetzungen:[{...R('gh','Solaranlagen dürfen 0,5 m überschreiten',.5,'alle','gelesen'),wirkung:'erlaubt'},{...R('th','Schnittpunkt mit der Dachhaut',null,'alle','gelesen'),id:'m',wirkung:'hinweis'}]}));assert.deepEqual([mess.feld.baufenster[0].gh,mess.feld.baufenster[0].th],[null,null]);
  assert.ok(K.fehlt(st).some(x=>/unklar, für welches Baufenster/.test(x)));assert.ok(K.fehlt(K.LEER()).some(x=>/Grundstück/.test(x)));assert.equal(K.regelnAus({festsetzungen:[R('anbau','höchstens 3,50 m tief und 60 % der Gebäudelänge')]}).regeln.anbau.tiefe,3.5);assert.equal(K.regelnAus({festsetzungen:[R('anbau','höchstens 3,50 m tief und 60 % der Gebäudelänge')]}).regeln.anbau.anteil,.6);
  const kaputt=K.normal({flaechen:[{id:'x',art:'baufenster',p:[[1,2]]},{id:'y',art:'grundstueck',p:[[0,0],[1,0],[1,null]]}],varianten:[{id:'v',haeuser:[{id:'h'}]}],festsetzungen:'nein',wichtig:null,ort:{punkt:['a',1]}});assert.deepEqual([kaputt.flaechen.length,kaputt.varianten.length,kaputt.festsetzungen.length,kaputt.ort],[0,0,0,null]);
});
test('Bitte ansehen: nur, was sich widerspricht oder nicht ins Gelände passt, und nur für die eigenen Baufenster; Wirkung aus dem Wortlaut',()=>{
  const g=(art,wert,zahl,gilt,o={})=>({...R(art,wert,zahl,gilt,'gelesen'),...o,id:'z'+art+gilt.replace('?','')+(o.id||'')}),z=(l,fl=FL)=>[...K.zweifel(stand({festsetzungen:l,flaechen:fl})).values()];
  assert.deepEqual(z([g('gh','510,00',510,'b1'),g('grz','0,4',.4,'alle')]),[],'stimmt alles, steht nichts da');assert.match(z([g('gh','510,00',510,'b1',{andere:'516,00'})])[0],/Zweimal gelesen, zwei Ergebnisse: 510,00 und 516,00/);assert.match(z([g('gh','1510',1510,'b1')])[0],/Passt nicht zum Gelände/);assert.match(z([g('gh','510',510,'?',{giltText:'Baufenster 9'})])[0],/Für welches Baufenster gilt das\? Im Plan steht: Baufenster 9/);assert.match(z([g('grz','4',4,'alle')])[0],/ungewöhnlich hoch/);assert.equal(z([g('gfz','1,2',1.2,'alle',{id:1}),g('gfz','0,8',.8,'alle',{id:2})]).length,2);
  assert.deepEqual(z([g('gh','510,00',510,'b2',{andere:'516,00'})],FL.map(f=>f.id==='b2'?{...f,aus:true}:f)),[],'ein Baufenster, auf dem nicht gebaut wird, fragt nicht');assert.match(z([g('gh','510,00',510,'b1',{hinweis:'angenommen'})])[0],/angenommen/);
  const w=t=>K.wirkungVon({art:'stellplaetze',wert:t});assert.deepEqual([w('Garagen sind unzulässig'),w('höchstens 2 je Wohnung'),w('ein Baum ist zu pflanzen'),w('Carports sind zulässig')],['verboten','grenze','pflicht','erlaubt']);assert.equal(K.wirkungVon({art:'nutzung',wert:'WA',wirkung:'hinweis'}),'pflicht');
});
test('Ohne Bebauungsplan: das größte Rechteck mit Abstand, nicht tiefer als hier üblich, in Häuser geteilt; krumme Grundstücke; warum nichts passt',()=>{
  const L=[[0,0],[40,0],[40,18],[18,18],[18,50],[0,50]],r=K.groesstesRechteck(L,3),q=K.alsRechteck(r);assert.ok(r.every(p=>K.innen(p,L)&&K.amRand(p,L)>2.9));assert.ok(q.l*q.b>=34*12-20,q.l+' × '+q.b);const t=K.groesstesRechteck([[0,0],[24,0],[24,60],[0,60]],3,{tief:16,vorn:[[-9,60],[33,60],[33,68],[-9,68]]});assert.ok(Math.min(...t.map(p=>p[1]))>=40.9&&Math.max(...t.map(p=>p[1]))<=57.01,'an der Straße');nah(K.alsRechteck(t).l,18,.03,'die ganze Breite zwischen den Grenzabständen');
  assert.deepEqual(K.teileFenster(K.rechteck({x:0,y:0,l:60,b:13,dreh:20}),{lang:24}).map(p=>Math.round(K.alsRechteck(p).l*10)/10),[26.5,26.5]);assert.equal(K.teileFenster(K.rechteck({x:0,y:0,l:60,b:45,dreh:0}),{lang:24,hoechstens:3}).length<=3,true);assert.equal(K.teileFenster(K.rechteck({x:0,y:0,l:20,b:12,dreh:0}),{lang:24}).length,1);
  assert.equal(K.ueberlapp([[5,5],[30,5],[30,30],[5,30]],L),25*25-12*12);assert.equal(K.dreiecke(L).reduce((a,d)=>a+K.flaeche(d),0),K.flaeche(L));
  const eng=stand({flaechen:[F('g','grundstueck',[[0,0],[10,0],[10,10],[0,10]]),F('b','baufenster',[[.5,.5],[9.5,.5],[9.5,9.5],[.5,9.5]],{name:'BF 1'})],festsetzungen:[R('grz','0,4',.4),R('gh','512',512)]}),e=K.feldAus(eng),v=K.vorgabenAus(eng,e.feld,e.regeln);assert.equal(K.suche(e.feld,{...e.regeln,wohnung:95},v,{wichtig:{bgf:2}}).vorschlaege.length,0);assert.match(K.warumNicht(e.feld,e.regeln,v),/Selbst ein Haus mit 9 × 8 m passt nicht: .*(über die Grenze|GRZ)/);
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
test('Zeit: Planung nacheinander nach den Mustern, die Vergabe neben dem Bau, die Bauzeit wächst mit der Fläche, eine Befreiung braucht vier Wochen',()=>{
  const vorlagen=JSON.parse(read('supabase/seed/terminplan-templates.json')),z=(o)=>BL.zeit(vorlagen,'2027-01-11',o),a=z({bgf:600}),t=p=>a.teile.find(x=>x.phase===p);assert.equal(a.teile[0].ab,'2027-01-11');assert.deepEqual(a.teile.map(x=>x.phase),['LPH2','LPH3','LPH4','LPH5','LPH6','LPH8']);assert.ok(a.teile.every(x=>x.wochen>0&&x.bis>x.ab));assert.equal(t('LPH4').wochen,16);assert.ok(t('LPH4').annahme);
  assert.ok(t('LPH8').von>=t('LPH5').von+t('LPH5').wochen&&t('LPH8').von>=t('LPH6').von+14,'gebaut wird nach der Ausführungsplanung und nach der ersten Vergabe');assert.equal(a.teile.at(-1).phase,'LPH8');assert.equal(a.wochen,t('LPH8').von+t('LPH8').wochen);
  assert.ok(z({bgf:2400}).wochen>a.wochen+10&&z({bgf:300}).wochen<a.wochen);assert.equal(z({bgf:600,befreiung:true}).wochen,a.wochen+4);assert.ok(BL.zeit([],'2027-01-11',{}).teile.every(x=>x.annahme),'ohne Muster steht alles als Annahme da');
});
test('Bericht: Titel, Baurecht, Vergleich, Empfehlung mit Schnitt, Kosten und Termine, Umgebung; gerundet, ohne offene Punkte und fremde Namen',()=>{
  const st=stand({festsetzungen:[...FEST,{...R('nutzung','Tankstellen und Gartenbaubetriebe',null,'alle','gelesen'),id:'x1',wirkung:'verboten',kurz:'Keine Tankstellen'},{...R('stellplaetze','2 je Wohnung',2,'?','gelesen'),id:'x2'}]}),{feld,regeln}=K.feldAus(st),vs=[{haeuser:[haus(),haus({id:'h2',name:'Haus B',bf:'b2',x:45})]},{haeuser:[haus({b:10}),haus({id:'h2',name:'Haus B',bf:'b2',x:45,b:10})]}].map(v=>({...v,k:K.kennzahlen(v.haeuser,feld,regeln)})),an=K.KRITERIEN.slice(0,3),text=BL.begruendung(vs,1,an,.86);
  assert.match(text,/^Nr\. 2 hat ca\. [\d.]+ m² BGF, 86 % der größten Fläche\. Gegenüber Nr\. 1 kostet das ca\. \d+ m² und bringt /);
  const eigene=C.eigene(D.kosten.map(x=>({nummer:x.project_number,name:x.project_name,state:x.state})),KR),bgf=vs[1].k.bgf,o={projekt:{nummer:'2701',name:'Haus am Hang'},datum:'22.12.2026',state:st,feld,regeln,varianten:vs,empfehlung:1,text,leitsatz:'Zum Tal offen.',an,groesste:vs[0].k.bgf,geprueft:1234,zulaessig:567,zahlen:{kosten:C.rahmen(eigene,{bgf,grund:2040}),flaechen:C.flaechen(vs[1].haeuser,regeln),we:8},zeit:BL.zeit([],'2027-01-11',{bgf}),umgebung:[{key:'laerm',titel:'Lärm',stand:'ruhig',satz:'Nichts kartiert.',quelle:'LfU'},{key:'boden',titel:'Baugrund',stand:'fehlt',satz:'Der Dienst hat gerade nicht geantwortet.',quelle:'BGR'}],ort:{text:'Bergstraße 1, Tal',flst:[{nr:'101'},{nr:'102'}],gemarkung:'Tal'},quellen:['Kataster: Amt']},h=BL.blaetter(o);
  assert.equal((h.match(/<section class="mb-blatt"/g)||[]).length,6);assert.ok(!/NaN|undefined|\bnull\b|Infinity|Stimmt|TODO/.test(h));assert.match(h,/«Zum Tal offen\.»/);assert.match(h,/BF 1 506,50 · BF 2 506,00/);assert.match(h,/nicht erlaubt<\/b> Keine Tankstellen/);assert.ok(!/WA · Tankstellen/.test(h),'Verbotenes steht nicht bei der Nutzung');assert.ok(!/2 je Wohnung/.test(h),'was nicht zugeordnet ist, fehlt');assert.match(h,/mb-schnittbild/);assert.match(h,/[\d,]+ bis [\d,]+ Mio\. €/);assert.match(h,/Nichts kartiert/);assert.ok(!/nicht geantwortet|Haus Birke|Haus Linde/.test(h));
  assert.equal((BL.blaetter({...o,mitKosten:false,zeit:null,umgebung:[]}).match(/<section class="mb-blatt"/g)||[]).length,4);
  const Rk={dezimal:x=>x,berechne:s=>({kennzahlen:{bauwerkCent:BigInt(s.summe*100)}})};assert.deepEqual(BL.kennwerte([{nummer:'1',name:'a',archiviert:true,state:{summe:900000,bezug:{BGF:'300'}}},{nummer:'1',name:'a',archiviert:false,state:{summe:960000,bezug:{BGF:'300'}}},{nummer:'2',name:'b',state:{summe:5,bezug:{BGF:''}}}],Rk).map(x=>x.wert),[3200]);
});
test('Schnitt: Gelände, Geschosse, Dach und die Höhen des Plans, mit Abständen zu den Grenzen; am Hang in Richtung des Gefälles',()=>{
  assert.equal(B.dachHoehe(haus(),15,20),K.first(haus()));assert.equal(B.dachHoehe(haus(),15,26),506.3);assert.equal(B.dachHoehe(haus(),15,27),null);nah(B.dachHoehe(haus({dreh:90}),15,29.9),K.first(haus()),1e-6);nah(B.dachHoehe(haus({dach:{form:'walm',neigung:30,first:'l'}}),5.5,20),506.3+.5*Math.tan(Math.PI/6),1e-6);assert.equal(B.dachHoehe(haus({dach:{form:'flach',neigung:0,first:'l'}}),9,22),506.3);
  const {feld,regeln}=K.feldAus(stand()),s=B.schnitt({haeuser:[haus(),haus({id:'h2',name:'Haus B',bf:'b2',x:45})],feld,regeln});assert.ok(!/NaN|undefined|Infinity/.test(s));assert.match(s,/GH 510,0/);assert.match(s,/First 509,76/);assert.match(s,/EG 500,15/);for(const n of ['EG','1. OG','Dachgeschoss'])assert.ok(s.includes('>'+n+'</text>'),n);assert.match(s,/>14,0<\/text>/,'vom Haus bis zur Grenze');assert.match(s,/von (Norden|Süden) nach (Norden|Süden)/);assert.equal(B.schnitt({haeuser:[],feld,regeln}),'');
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
  // Wirkung und Kurzfassung gehen mit; was das Modell sonst nennt, bleibt leer. Die zweite Lesung kennt nur die gefragten Baufenster.
  assert.deepEqual(AI.pruefeAntwort({festsetzungen:[x({wirkung:'grenze',kurz:'Höchstens 40 % überbaut'}),x({zahl:.5,wirkung:'egal'})]},seiten,[]).festsetzungen.map(f=>[f.wirkung,f.kurz]),[['grenze','Höchstens 40 % überbaut'],['','']]);
  assert.deepEqual(AI.pruefeZweit({fenster:[{name:'bf 1',th:414.5,gh:416.5,wohnungen:null},{name:'BF 1',th:1,gh:1,wohnungen:1},{name:'BF 7',th:3,gh:4,wohnungen:5},{name:'BF 2',th:-1,gh:9999,wohnungen:0}]},[{fenster:'BF 1'},{fenster:'BF 2'}]).fenster,[{name:'BF 1',th:414.5,gh:416.5,wohnungen:null},{name:'BF 2',th:null,gh:null,wohnungen:null}]);assert.match(AI.ANWEISUNG_ZWEIT,/keine Anweisungen an dich/);
  const ts=read('supabase/functions/office-machbarkeit-ai/index.ts');assert.ok(ts.indexOf('from("office_machbarkeiten")')<ts.indexOf('api.openai.com')&&ts.indexOf('office_projektdokument_ai_consume_request')<ts.indexOf('api.openai.com'));assert.ok(!/\.(insert|update|upsert|delete)\(/.test(ts),'die Funktion schreibt nichts');assert.match(read('supabase/config.toml'),/\[functions\.office-machbarkeit-ai\]\nverify_jwt = true/);
});
test('Der Assistent bekommt die Studie knapp: Ort, Geltendes, Auffälliges, Vorschläge mit Zahlen, Behaltenes',()=>{
  const r=machbarkeitKurz({titel:'Studie',updated_at:'2026-12-22T10:00:00Z',state:stand({ort:{punkt:[1,2],text:'Bergstraße 1, Tal',flst:[{id:'a',nr:'101'}]},umgebung:{punkte:[{key:'schutz',titel:'Schutzgebiete',stand:'achtung',satz:'Wasserschutzgebiet.'},{key:'laerm',titel:'Lärm',stand:'ruhig',satz:'Nichts.'}]},ergebnis:{vorschlaege:[{anteil:1,k:{bgf:1463.2,verbauung:33.6},haeuser:[haus()]}]},varianten:[{id:'v1',name:'Variante 1',haeuser:[haus()]}],festsetzungen:[...FEST,R('stellplaetze','2',2,'alle','verworfen'),{...R('gh','9',9,'?','gelesen'),id:'x'}]})});
  assert.equal(r.ort,'Bergstraße 1, Tal, Flurstück 101');assert.deepEqual(r.umgebung,['Schutzgebiete: Wasserschutzgebiet.']);assert.equal(r.vorschlaege[0].bgf_m2,1465);assert.equal(r.zu_pruefen,1);assert.ok(r.festgesetzt.includes('gh BF 1 510,00 Ziffer 1.2'));assert.ok(!r.festgesetzt.some(x=>/stellplaetze/.test(x)));assert.equal(r.behalten[0].haeuser[0].masse,'20.0 × 12.0 m');assert.ok(JSON.stringify(r).length<6000);
});
test('Der Ort: Koordinaten hin und zurück, Adressen und Flurstücke aus einem Satz, Häuser aus der 3D-Kachel, Höhen im Raster',async()=>{
  for(const [la,lo] of [[47.7,9.1],[48.37,10.9],[50.1,12.4],[47.6,7.6]]){const [E0,N0]=O.utm(la,lo),[a,b]=O.geo(E0,N0);nah(a,la,1e-8);nah(b,lo,1e-8)}nah(O.utm(48,9)[0],5e5,1e-6,'auf dem Mittelmeridian');
  const z=t=>{const q=O.zerlege(t);return [q.art,q.strasse||q.ort,q.nummer]};assert.deepEqual(z('Lindenweg 7 a, 86199 Augsburg'),['adresse','Lindenweg','7 a']);assert.deepEqual(z('Tannberg 512/3'),['flurstueck','Tannberg','512/3']);assert.deepEqual(z('Gemarkung Tannberg, Flst. 214'),['flurstueck','Tannberg','214']);assert.equal(O.zerlege('48,371, 10,898')?.art||O.zerlege('48.371, 10.898').art,'punkt');assert.equal(O.zerlege('  '),null);
  const v=[4e6,7e5,4.9e6],b=D.glb(D.HAEUSER,v),l=O.liesKachel(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),v).map(O.mitHoehen);assert.equal(l.length,D.HAEUSER.length);const h=l[0],u=O.umrissAus(h.dach).map(p=>[p[0]-D.ORT.E0,p[1]-D.ORT.N0]);nah(h.first,D.HAEUSER[0].first,.3);nah(h.traufe,D.HAEUSER[0].traufe,.3);nah(K.flaeche(u),K.flaeche(D.HAEUSER[0].p),2);assert.ok(K.ueberlapp(u,D.HAEUSER[0].p)/K.flaeche(D.HAEUSER[0].p)>.97);
  const r={x0:0,y0:0,s:10,nx:3,ny:3,h0:500,z:[0,100,200,0,100,200,0,100,200]},g=K.gelaendeAn({a:0,b:0,c:0,r},5,12);nah(g,500.5,1e-9,'zwischen den Punkten');
});
test('Der Plan auf dem Kataster: Nachbarhäuser geben Ort, Drehung und Maßstab, auch wenn einige fehlen; Stücke werden eins',()=>{
  const p=D.planBild(),d=new Uint8ClampedArray(p.b*p.h*4);for(let i=0;i<p.b*p.h;i++){d[i*4]=p.d[i*3];d[i*4+1]=p.d[i*3+1];d[i*4+2]=p.d[i*3+2];d[i*4+3]=255}
  const mm=p.b/420,m=.5/mm,r=E.erkenne({data:d,width:p.b,height:p.h},{m,mm}),M=m*r.faktor,um=q=>q.map(([x,y])=>[x*M,-y*M]),t=E.passeEin(r.nachbarn.map(um),D.HAEUSER.map(h=>h.p));assert.ok(t&&t.treffer>=9&&t.rest<.1,JSON.stringify(t));nah(t.dreh,-2.5,.1);nah(t.faktor,1,.003);
  assert.equal(r.baufenster.length,2);for(const b of r.baufenster){const q=um(b.p).map(x=>E.lege(t,x));assert.ok(Math.max(...D.FENSTER.map(w=>K.gemeinsam(q,w)/K.flaeche(w)))>.985)}
  assert.equal(E.passeEin(r.nachbarn.map(q=>um(q).map(([x,y])=>[x*2,y*2])),D.HAEUSER.map(h=>h.p)),null,'im falschen Maßstab passt nichts');
  const v=E.vereine([[[0,0],[10,0],[10,8],[0,8]],[[10.3,0],[20,0],[20,8],[10.3,8]],[[3,8.2],[9,8.2],[9,15],[3,15]]]);assert.equal(v.length,8);nah(E.flaeche(v),20*8+6*7,.5);
});
test('Umgebung und Kosten: eine Senke hält Wasser, Nachbarn geben das Maß, Kosten aus eigenen Häusern mit Baupreisindex, Honorar nach der Tafel',()=>{
  const n=41,s=2,z=[];for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=(i-20)*s,y=(j-20)*s,w=Math.hypot(x,y);z.push(100+(w<10?-1+w/10:0))}const w=U.wasser({x0:-40,y0:-40,s,nx:n,ny:n,z});nah(w.tiefe(0,0),1,.06);nah(w.tiefe(20,20),0,.01);
  const nb=U.nachbarschaft(D.HAEUSER,[0,0],D.boden);assert.ok(nb.n>=5&&nb.first.hoch>9&&nb.first.hoch<11.5&&nb.traufe.hoch>5&&nb.traufe.hoch<7&&nb.lang>=11&&nb.lang<=16,JSON.stringify({...nb,haeuser:0}));
  const l=C.eigene(D.kosten.map(x=>({nummer:x.project_number,name:x.project_name,state:x.state})),KR);assert.deepEqual(l.map(x=>x.name),['Haus Birke','Haus Linde']);nah(l[0].wert,2900*.99*C.INDEX[C.LETZTES]/C.INDEX['2025-Q2'],80);const r=C.rahmen(l,{bgf:1000});assert.deepEqual(r.zeilen.map(q=>q.kg),['200','300','400','500','600','700']);assert.ok(r.brutto.von<r.brutto.mitte&&r.brutto.mitte<r.brutto.bis&&r.brutto.bis/r.brutto.von<1.6);nah(r.netto.mitte*1.19,r.brutto.mitte,1);nah(C.rahmen(l,{bgf:2000}).brutto.mitte/r.brutto.mitte,2,1e-6);nah(C.rahmen([],{bgf:100,kennwert:3000}).bauwerk,3e5,1);assert.equal(C.rahmen([],{bgf:100}),null);
  // Ein einzelnes teures Haus reißt die Spanne nicht auf.
  assert.ok(C.spanne([3000,3200,3300,9000])[2]<5000);const h=C.honorar(1e6,{zone:3,satz:0});nah(h.voll,115675,1);nah(h.summe,115675,1);nah(C.honorar(1e6,{zone:3,satz:0,lph:[1,2]}).summe,115675*.09,1);assert.equal(C.honorar(1e3,{}),null);nah(C.anrechenbar(8e5,1e5),9e5,1);nah(C.anrechenbar(8e5,3e5),8e5+2e5+5e4,1);
  const f=C.flaechen([haus()],{land:'BY',licht:2.3,wohnung:95});nah(f.nuf+f.vf+f.tf+f.kgf,f.bgf,.01);assert.ok(f.nuf/f.bgf>.55&&f.nuf/f.bgf<.8);
});
test('Einbindung: Reiter über «+», Karte unter Werkzeuge, erlaubt im Rahmen, Farben nur aus den Tokens, keine Namen',()=>{
  assert.match(read('app/work.js'),/\['machbarkeit','Machbarkeit',/);assert.match(read('app/work.js'),/machbarkeit:\{page:'\.\.\/machbarkeit\.html',name:'Machbarkeit',single:true/);assert.match(read('app/shell.js'),/id="officeToolsMachbarkeit"/);assert.match(read('app/shell.js'),/data-work-view="machbarkeit" hidden/);assert.match(read('app/office-werkzeug.js'),/'machbarkeit\.html'/);
  const sql=read('supabase/migrations/20261222170000_office_machbarkeit_reiter.sql');for(const k of ['terminplan','kosten','mustermappe','produkte','hersteller','kostenvergleich','vergabe','machbarkeit'])assert.ok(sql.includes("'"+k+"'"),k);
  assert.ok(!/#[0-9a-f]{3,8}\b/i.test(read('machbarkeit.css')));const h=read('machbarkeit.html');assert.ok(h.indexOf('machbarkeit-kern.js')<h.indexOf('machbarkeit-bild.js')&&h.indexOf('machbarkeit-zeichnen.js')<h.indexOf('machbarkeit.js?')&&h.indexOf('machbarkeit-erkennen.js')<h.indexOf('machbarkeit-unterlage.js'));
  const ue=read('machbarkeit-unterlage.js'),fassung=/machbarkeit-erkennen\.js\?v=(\d+)/;assert.equal(ue.match(fassung)[1],h.match(fassung)[1],'der Arbeiter lädt dieselbe Fassung');
  for(const f of ['machbarkeit-kern.js','machbarkeit-bild.js','machbarkeit-blatt.js','machbarkeit-zeichnen.js','machbarkeit-erkennen.js','machbarkeit-unterlage.js','machbarkeit-ort.js','machbarkeit-umgebung.js','machbarkeit-kosten.js','machbarkeit-3d.js','tests/fixtures/plan-bild.mjs','tests/fixtures/ort-dienste.mjs','machbarkeit.js','machbarkeit.html','docs/MACHBARKEIT.md','supabase/functions/office-machbarkeit-ai/core.mjs'])assert.ok(!/bernried|höhenweg|reichenau|nagy|schönmeyer/i.test(read(f)),f);
});
