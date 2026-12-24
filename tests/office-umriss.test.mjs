// Umrisse mit schrägen Seiten: Skizzenbuch und Machbarkeit rechnen mit demselben Körper (24.12.2026, Claude)
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),U=require('../umriss.js'),M=require('../machbarkeit-kern.js'),B=require('../machbarkeit-bild.js'),C=require('../machbarkeit-kosten.js');
const nah=(a,b,t,was)=>assert.ok(Math.abs(a-b)<=t,(was||'')+' '+a+' statt '+b);
const kasten=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],F=(id,art,p,o={})=>({id,art,name:'',von:'gezeichnet',p,...o}),Z=(id,art,wert,zahl)=>({id,art,wert,zahl,gilt:'alle',stand:'bestaetigt',von:'ki',quelle:{name:'B.pdf'}});
const stand=(o={})=>M.normal({...M.LEER(),grundlage:{land:'BW',nord:0,breite:48.1,blick:180,gelaende:0},flaechen:[F('g1','grundstueck',kasten(0,0,40,34),{name:'101'}),F('b1','baufenster',kasten(4,4,36,30),{name:'BF 1'}),F('n','nachbar',kasten(48,4,60,16),{h:9})],festsetzungen:[Z('r2','grz','0,4',.4),Z('r3','gfz','1,2',1.2),Z('r5','gh','11,00 m',11)],...o});
const rund=x=>JSON.parse(JSON.stringify(x,(k,v)=>typeof v==='number'?Math.round(v*1e4)/1e4:v));
const haus=(o={})=>({id:'h1',name:'Haus A',bf:'b1',x:15,y:14,l:14,b:9,dreh:0,eg:.15,gelaende:0,hoehe:3,gg:false,traufe:9.55,dach:{form:'flach',neigung:0,first:'l'},anbau:null,gauben:[],balkone:[],...o});

test('Ein Rechteck als Umriss ist dasselbe Haus: Flächen, Raum, Hülle, Abstandsflächen, Prüfung und Kennzahlen stimmen auf die vierte Stelle',()=>{
  const st=stand(),{feld,regeln}=M.feldAus(st);
  for(const dreh of [0,17])for(const land of ['BW','BY','andere']){
    const r={...regeln,land},a=haus({dreh}),b=haus({dreh,um:U.rechteck(14,9)}),q=haus({id:'h2',name:'Haus B',x:28,y:14,l:6,b:9});
    for(const f of ['bgf','rauminhalt','huelle','grundflaeche','standflaeche','umfang'].filter(f=>M[f]))assert.deepEqual(rund(M[f](a,r)),rund(M[f](b,r)),f);
    assert.deepEqual(rund(M.ecken(a)),rund(M.ecken(b)));assert.deepEqual(rund(M.ebenen(a,r)),rund(M.ebenen(b,r)));assert.deepEqual(rund(M.abstandsflaechen(a,r,feld)),rund(M.abstandsflaechen(b,r,feld)));
    const ohne=l=>rund(l);assert.deepEqual(ohne(M.pruefe([a,q],feld,r)),ohne(M.pruefe([b,q],feld,r)));assert.deepEqual(rund(M.kennzahlen([a,q],feld,r)),rund(M.kennzahlen([b,q],feld,r)));assert.equal(M.hoechsteTraufe(a,feld.baufenster[0],feld,r),M.hoechsteTraufe(b,feld.baufenster[0],feld,r));
    assert.deepEqual(rund(C.flaechen([a],r)),rund(C.flaechen([b],r)));
    const o={flaechen:st.flaechen,haeuser:[a],feld,regeln:r},p={...o,haeuser:[b]};assert.equal(B.schnitt(o),B.schnitt(p).replace(/<path class="mb-shinten"[^>]*>/g,''),'Schnitt; beim Umriss steht dazu, was von ihm hinter dem Schnitt liegt');assert.equal(B.lageplan(o),B.lageplan(p),'Lageplan');
  }
});

test('Ein Trapez, von Hand nachgerechnet: Fläche, Umfang, Rauminhalt, vier Abstandsflächen senkrecht vor seinen Wänden',()=>{
  const st=stand(),{feld,regeln}=M.feldAus(st),um=[[-7,-5],[7,-5],[3,5],[-7,5]],h=haus({x:16,y:14,l:14,b:10,um});
  nah(M.standflaeche(h),120,1e-9);nah(M.umfang(h),14+Math.hypot(4,10)+10+10,1e-9);nah(M.bgf(h,regeln),360,1e-6);nah(M.rauminhalt(h),120*(9.55-.15),1e-6);
  const a=M.abstandsflaechen(h,regeln,feld);assert.equal(a.length,4);const schraeg=a[1],s=Math.hypot(4,10);nah(schraeg.n[0],10/s,1e-9);nah(schraeg.n[1],4/s,1e-9);nah(M.flaeche(schraeg.p),s*schraeg.tiefe,1e-6);nah(schraeg.tiefe,a[0].tiefe,1e-9,'überall gleich hoch, überall gleich tief');
  const p=M.pruefe([h],feld,regeln);assert.ok(p.every(q=>q.gut||q.offen),JSON.stringify(p.filter(q=>!q.gut)));assert.match(p.find(q=>q.art==='baufenster').text,/liegt in BF 1/);
  assert.equal(M.pruefe([{...h,x:9}],feld,regeln).find(q=>q.art==='baufenster').gut,false,'die lange Seite ragt links hinaus');
});

test('Ein Umriss mit Hof: Der Schnitt trifft zwei Flügel, im Hof ist kein Dach, der Schatten lässt ihn offen, das Dach hat seine Fläche',()=>{
  const st=stand(),{feld,regeln}=M.feldAus(st),um=[[-10,-7],[10,-7],[9,7],[5,7],[5,-1],[-5,-1],[-5,7],[-10,7]],h=haus({x:18,y:16,l:20,b:14,um}),mitte=[18,19];
  assert.ok(U.geht(um));nah(M.standflaeche(h),193,1e-9);assert.equal(B.dachHoehe(h,...mitte),null,'im Hof ist kein Dach');assert.equal(B.dachHoehe(h,10,19),9.55);
  // Quer durch beide Flügel zwei Stücke, längs durch den Hof nur der Riegel dahinter
  const teile=first=>(B.schnitt({flaechen:st.flaechen,haeuser:[{...h,dach:{...h.dach,first}}],feld,regeln,auswahl:'h1'}).match(/class="mb-shaus"/g)||[]).length;assert.deepEqual([teile('b'),teile('l')],[2,1]);
  const sonne=M.sonne(80,12,48.1),wurf=B.schatten([h],sonne,0,()=>0);assert.ok(wurf.length>=8);
  // Name und Zahl stehen im Haus, nicht im Hof; fünf Geschosse hoch stehen sich die Flügel zu nah gegenüber, dreigeschossig nicht.
  const c=M.mitteVon(h);assert.ok(M.innen(c,M.ecken(h),0)&&M.amRand(c,M.ecken(h))>1.5,'Name bei '+c);assert.deepEqual(M.mitteVon({...h,um:undefined}),[18,16]);
  assert.deepEqual(M.pruefe([h],feld,regeln).filter(q=>q.art==='hof'),[]);const hof=M.pruefe([{...h,traufe:15.6}],feld,regeln).filter(q=>q.art==='hof');assert.equal(hof.length,1);assert.match(hof[0].text,/^Im Hof überdecken sich die Abstandsflächen auf \d+(,\d)? m²; zulässig ist das nur bei einem vor fremder Sicht geschützten Gartenhof/);
  // Licht im Hof: Der Winkel zum Flügel gegenüber zählt, und die Hofwände bekommen weniger Sonne als dieselben Wände ohne ihn.
  const k=M.kennzahlen([h],{...feld,nachbarn:[]},regeln).haeuser[0],flach=M.kennzahlen([{...h,um:undefined}],{...feld,nachbarn:[]},regeln).haeuser[0];nah(k.verbauung,Math.atan2(9.55-.15-1.15,10)*180/Math.PI,.6);assert.equal(flach.verbauung,0);assert.equal(k.seiten.length,8);const west=k.seiten.filter(x=>Math.abs(x.richtung-270)<1);assert.equal(west.length,2);assert.ok(Math.min(...west.map(x=>x.stunden))<Math.max(...west.map(x=>x.stunden)),'die Hofwand nach Westen liegt im Schatten des Flügels');
  const dach=B.seiten(h,()=>0).filter(q=>q.art==='dach');assert.equal(dach.length,1);nah(M.flaeche(dach[0].p.map(q=>q.slice(0,2))),M.standflaeche(h),1e-9);assert.equal(B.seiten(h,()=>0).filter(q=>q.art==='wand').length,8);
  const dx=B.dxf({flaechen:[],haeuser:[h],regeln,feld}),drei=dx.split('3DFACE').length-1;assert.ok(drei>=8+6,'Wände und ein Dach aus Dreiecken: '+drei);
  const ifc=B.ifc({haeuser:[h],feld,regeln,zeit:new Date(0),zufall:()=>.5});assert.equal((ifc.match(/IFCFACE\(/g)||[]).length,10,'acht Wände, Dach und Boden');
});

test('Eine Wand versetzen, eine Ecke ziehen, der Kasten zieht nach; was sich überschlägt, geht nicht',()=>{
  const p=[[-7,-5],[7,-5],[3,5],[-7,5]],a=U.versetze(p,0,1);nah(a[0][1],-6,1e-9);nah(a[1][0],7.4,1e-9,'die schräge Nachbarwand läuft weiter');assert.deepEqual(a.slice(2),p.slice(2));
  const s=U.versetze(p,1,1),n=U.seite(p,1).n;for(const q of [s[1],s[2]])nah((q[0]-7)*n[0]+(q[1]+5)*n[1],1,1e-9);assert.equal(s[1][1],-5);assert.equal(s[2][1],5);
  assert.equal(U.versetze(p,2,-11),null,'über die gegenüberliegende hinaus');assert.equal(U.ecke(p,2,[-9,-9]),null);assert.ok(U.rechteckig(U.ecke(p,2,[7,5])));
  const k=U.kasten([[0,0],[14,0],[10,10],[0,10]]);assert.deepEqual([k.m,k.l,k.b],[[7,5],14,10]);assert.deepEqual(k.um,p);
  const w=Math.PI/2,h=U.mit({x:3,y:4},[[0,0],[14,0],[10,10],[0,10]],w);nah(h.x,3-5,1e-9);nah(h.y,4+7,1e-9);
  const g=U.wachse(p,.15);nah(U.flaeche(g),U.flaeche(p)+U.umfang(p)*.15,.6);assert.equal(U.geht([[0,0],[5,5],[5,0],[0,5]]),false,'überschlagen');assert.equal(U.geht([[0,0],[5,0],[5,.1],[0,5]]),false,'zu kurze Seite');
});

test('Beim Laden einer Studie: Ein schräger Umriss bleibt, mit Flachdach und ohne Gauben; ein kaputter fällt weg, das Haus bleibt als Rechteck',()=>{
  const v=o=>M.normal({...stand(),varianten:[{id:'v1',name:'V',haeuser:[haus(o)]}]}).varianten[0].haeuser[0],um=[[-7,-5],[7,-5],[3,5],[-7,5]];
  const a=v({um,l:14,b:10,dach:{form:'sattel',neigung:30,first:'l'},gauben:[{seite:0,x:0,b:2,s:1,u:.5,art:'flach'}]});assert.deepEqual(a.um,um);assert.equal(a.dach.form,'flach');assert.deepEqual(a.gauben,[]);
  for(const kaputt of ['x',[[0,0],[1,1]],[[0,0],[5,5],[5,0],[0,5]],[...um].reverse(),[[0,0],[NaN,3],[4,4]]]){const b=v({um:kaputt});assert.equal(b.um,undefined);assert.equal(b.l,14)}
  assert.equal(v({dach:{form:'sattel',neigung:30,first:'l'}}).dach.form,'sattel','ein gewöhnliches Haus bleibt, wie es ist');
});
