// Skizzenbuch, der Grundriss: Wände aus der Hand, Anschlüsse, Räume, Öffnungen, Decken, Geschosse, Mengen und die Körper für das Modell.
// Rechnet ohne DOM; das Zeichnen prüft tests/browser/office-skizzen-grundriss.chromium.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),K=require('../skizzen-kern.js'),R=require('../skizzen-raum.js'),G=require('../skizzen-grundriss.js'),A=require('../aufbauten-kern.js');
const W=(i,a,b,s=.4)=>({i,a,b,s}),nah=(a,b,d=1e-6,m='')=>assert.ok(Math.abs(a-b)<=d,(m?m+': ':'')+a+' statt '+b);
// Ein Haus 10 × 8 m in den Achsen, Außenwände 40 cm, innen eine Wand quer und eine halbe
const HAUS=[W('a',[0,0],[10,0]),W('b',[10,0],[10,8]),W('c',[10,8],[0,8]),W('d',[0,8],[0,0]),W('e',[4,0],[4,8],.115),W('f',[4,4],[10,4],.115)];
// Eine Hand mit Zittern und Bogen, immer gleich
let saat=7;const zuf=()=>{saat=(saat*1103515245+12345)%2147483648;return saat/2147483648},streu=()=>zuf()+zuf()+zuf()-1.5;
function hand(ecken,{welle=.06,zu=false}={}){const l=(zu?[...ecken,ecken[0]]:ecken).map(p=>[p[0]+streu()*welle*1.3,p[1]+streu()*welle*1.3]),o=[],ph=zuf()*9;for(let i=0;i+1<l.length;i++){const a=l[i],b=l[i+1],d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(2,Math.round(d/.12)),x=[-(b[1]-a[1])/d,(b[0]-a[0])/d];for(let k=i?1:0;k<=n;k++){const t=k/n,w=Math.sin(ph+t*d*2.4)*welle*Math.sin(Math.PI*t);o.push([a[0]+(b[0]-a[0])*t+x[0]*w,a[1]+(b[1]-a[1])*t+x[1]*w])}}return o}
const dr=(p,w)=>p.map(([x,y])=>[x*Math.cos(w)-y*Math.sin(w),x*Math.sin(w)+y*Math.cos(w)]),lang=w=>G.abst(w.a,w.b);

test('Räume: lichte Flächen zwischen den Wänden, BGF bis zur Außenkante, Sackgassen zählen nicht',()=>{
  const r=G.raeume(HAUS);assert.equal(r.raeume.length,3);nah(r.raeume[0].flaeche,(4-.2-.0575)*7.6);nah(r.raeume[1].flaeche,(6-.2-.0575)*(4-.2-.0575));assert.equal(r.aussen.length,1);nah(r.aussen[0].flaeche,10.4*8.4);
  for(const x of r.raeume)assert.ok(G.innen(x.mitte,x.p),'der Name steht im Raum');
  // Eine Wand, die im Raum endet, teilt ihn nicht; zwei Häuser haben zwei Umrisse.
  assert.equal(G.raeume([...HAUS,W('s',[7,0],[7,2],.115)]).raeume.length,3);assert.equal(G.raeume([...HAUS,...HAUS.slice(0,4).map(w=>W(w.i+'2',[w.a[0]+20,w.a[1]],[w.b[0]+20,w.b[1]]))]).aussen.length,2);
  // Kreuzen sich zwei Wände, sind es vier Räume.
  assert.equal(G.raeume([...HAUS.slice(0,4),W('q',[5,0],[5,8],.2),W('l',[0,4],[10,4],.2)]).raeume.length,4);
});

test('Anschlüsse: Ecken auf Gehrung, Stöße bis an die Wand, freie Enden gerade',()=>{
  const u=G.umrisse(HAUS),e=i=>u.find(x=>x.i===i),p=q=>q.map(n=>Math.round(n*1e4)/1e4);
  assert.deepEqual(p(e('a').r0),[-.2,-.2]);assert.deepEqual(p(e('a').l1),[9.8,.2]);assert.deepEqual(p(e('e').r0),[4.0575,.2]);assert.deepEqual(p(e('f').l0),[4.0575,4.0575]);assert.deepEqual(e('a').frei,[false,false]);
  const f=G.umrisse([W('x',[0,0],[3,0]),W('y',[3,0],[6,0])]);assert.deepEqual(f[0].frei,[true,false]);assert.deepEqual([f[0].glatt[1],f[1].glatt[0]],[true,true],'in einer Flucht bleibt keine Fuge');
  // Drei Wände an einem Punkt
  const t=G.umrisse([W('x',[0,0],[4,0],.2),W('y',[4,0],[8,0],.2),W('z',[4,0],[4,4],.2)]);assert.deepEqual(p(t[2].r0),[4.1,.1]);assert.deepEqual(p(t[0].l1),[3.9,.1]);
});

test('Aus der Hand: eine Wand, ein Winkel, ein Raum; gerade, im rechten Winkel, an Vorhandenem angeschlossen',()=>{
  for(const w of [0,.35])for(let i=0;i<60;i++){
    saat=100+i*57;const l=2+zuf()*8,eine=G.ausZug(hand(dr([[0,0],[l,0]],w)),w?[W('x',[50,50],dr([[5,0]],w).map(p=>[p[0]+50,p[1]+50])[0],.3)]:[]);assert.equal(eine.waende.length,1);nah(lang(eine.waende[0]),l,.35);nah(Math.atan2(eine.waende[0].b[1]-eine.waende[0].a[1],eine.waende[0].b[0]-eine.waende[0].a[0]),w,.02,'liegt in der Richtung des Hauses');
    const a=4+zuf()*8,b=4+zuf()*6,ring=G.ausZug(hand(dr([[0,0],[a,0],[a,b],[0,b]],w),{zu:true}));assert.equal(ring.zu,true);assert.equal(ring.waende.length,4);const r=G.raeume(ring.waende.map((q,j)=>({...q,i:'w'+j,s:.4})));assert.equal(r.raeume.length,1);nah(r.raeume[0].flaeche/((a-.4)*(b-.4)),1,.13);
    const H=dr([[0,0],[10,0],[10,8],[0,8]],w).map((p,j,q)=>W('w'+j,p,q[(j+1)%4])),x=2.5+zuf()*5,innen=G.ausZug(hand(dr([[x,.2],[x,7.8]],w)),H);assert.equal(innen.waende.length,1);assert.equal(G.raeume([...H,{i:'n',...innen.waende[0],s:.115}]).raeume.length,2,'von Wand zu Wand schließt sie an');
  }
  assert.equal(G.ausZug([[0,0],[.1,.05]]),null);const winkel=G.ausZug(hand([[0,0],[6,0],[6,4]]));assert.equal(winkel.waende.length,2);assert.equal(winkel.zu,false);
});

test('Verbunden bleibt verbunden: eine Wand schieben, eine Ecke ziehen',()=>{
  const nach=l=>HAUS.map(w=>({...w,...l.find(x=>x.i===w.i)})),q=G.bewege(HAUS,{i:'b',quer:-2}),h=nach(q);assert.deepEqual(q.map(x=>x.i).sort(),['a','b','c','f'],'Nachbarn und die Wand, die daran stößt');
  assert.deepEqual(h.find(w=>w.i==='b').a.map(n=>Math.round(n*100)/100),[12,0]);assert.equal(G.raeume(h).raeume.length,3);nah(G.raeume(h).aussen[0].flaeche,12.4*8.4);
  const e=nach(G.bewege(HAUS,{p:[10,8],zu:[11,9]}));assert.deepEqual(e.find(w=>w.i==='c').a,[11,9]);assert.deepEqual(e.find(w=>w.i==='b').b,[11,9]);assert.deepEqual(G.bewege(HAUS,{i:'gibtsnicht',quer:1}),[]);
});

test('Öffnungen bleiben in ihrer Wand, mit Abstand zu Ecke und Nachbarn',()=>{
  const w=HAUS[0];nah(G.sitz(w,5,1.26)-.63,4.35,1e-9);// Der Pfeiler neben der Öffnung bekommt ein rundes Maß, gemessen von der Ecke des Hauses.
  const ecke=G.hausecke(HAUS,w);nah(ecke,-HAUS.find(x=>x!==w&&(x.b[0]===w.a[0]&&x.b[1]===w.a[1]||x.a[0]===w.a[0]&&x.a[1]===w.a[1])).s/2,1e-6);const m0=G.sitz(w,3.1,1.26,[],.05,ecke),pf=m0-.63-ecke;nah(pf/.05,Math.round(pf/.05),1e-6);nah(G.sitz(w,.2,1.26),.75,.03);nah(G.sitz(w,9.9,1.26),9.25,.03);assert.equal(G.sitz(W('k',[0,0],[1,0]),.5,1.26),null,'zu kurz');
  const m=G.sitz(w,5.2,1.26,[{m:5,w:1.26}]);assert.ok(Math.abs(m-5)>=1.36-1e-6,'neben dem Fenster, das schon da ist: '+m);
});

test('Mengen: Wandflächen ohne Öffnungen je Aufbau, Fenster, Türen und Decken',()=>{
  const l=HAUS.map(w=>({...w,typ:w.s>.2?'aw-ziegel':'iw-115'})),o=[{i:'o',an:'a',m:2,w:1.26,bh:.9,hh:1.38,art:'fenster'},{i:'t',an:'e',m:2,w:1.01,bh:0,hh:2.13,art:'tuer'}],m=G.mengen({waende:l,oeffnungen:o,decken:[{i:'d',p:[[-.2,-.2],[10.2,-.2],[10.2,8.2],[-.2,8.2]],d:.38,typ:'de-beton'}],hoehe:3,decke:.4});
  assert.deepEqual(m.typen.map(t=>t.typ),['aw-ziegel','iw-115']);nah(m.typen[0].flaeche,36*2.6-1.26*1.38,1e-6);nah(m.typen[1].flaeche,(7.6+5.7425)*2.6-1.01*2.13,1e-6);nah(m.fenster,1.26*1.38);assert.deepEqual([m.fensterzahl,m.tueren,m.raeume.length],[1,1,3]);nah(m.decken[0].flaeche,10.4*8.4);nah(m.nrf,28.443+2*21.4911,.01);
});

test('Körper: geschlossen, mit Loch für jede Öffnung, Rahmen, Glas und Türblatt; ohne Decke steht eine Platte da',()=>{
  const raum=t=>{let v=0;for(let i=0;i<t.length;i+=3){const [a,b,c]=t.slice(i,i+3);v+=(a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6}return v};
  const o=[{i:'o',an:'a',m:2,w:1.26,bh:.9,hh:1.38,art:'fenster'},{i:'t',an:'e',m:2,w:1.01,bh:0,hh:2.13,art:'tuer',au:1}],k=G.koerper({waende:HAUS,oeffnungen:o,hoehe:3,decke:.4,z0:1}),von=(i,s)=>k.find(x=>x.i===i&&x.stoff===s);
  nah(raum(von('a','wand').tri),10*.4*2.6-1.26*1.38*.4,1e-6,'Rauminhalt der Wand mit Fenster');nah(raum(von('e','wand').tri),7.6*.115*2.6-1.01*2.13*.115,1e-6);nah(raum(von('b','wand').tri),8*.4*2.6,1e-6);
  assert.ok(von('o','rahmen')&&von('o','glas')&&von('t','blatt'));assert.ok(von('','decke'),'die Platte');for(const x of k)for(const p of [...x.tri,...x.kanten])assert.ok(p.every(Number.isFinite));const z=von('a','wand').tri.map(p=>p[2]);nah(Math.min(...z),1);nah(Math.max(...z),3.6);
  const d=G.koerper({waende:HAUS,decken:[{i:'d',p:[[0,0],[10,0],[10,8],[0,8]],d:.38}],z0:3});assert.ok(d.some(x=>x.i==='d'&&x.stoff==='decke'));assert.ok(!d.some(x=>x.i===''),'mit Decke keine Platte');
});

test('Vom Baukörper zum Grundriss: der gemeinsame Umriss, daran innen die Wände',()=>{
  const u=G.vereint([{x:5,y:4,l:10,b:8,w:0},{x:13,y:3,l:6,b:6,w:0}]);assert.equal(u.length,6);nah(Math.abs(G.flaeche(u)),116);const w=.3,c=Math.cos(w),e=Math.sin(w),d=(x,y)=>({x:x*c-y*e,y:x*e+y*c}),g=G.vereint([{...d(5,4),l:10,b:8,w},{...d(13,3),l:6,b:6,w:w+Math.PI/2}]);nah(Math.abs(G.flaeche(g)),116,1e-3,'auch gedreht');
  const l=G.ausUmriss(u,.46).map((q,i)=>W('w'+i,q.a,q.b,.46)),r=G.raeume(l);assert.equal(l.length,6);nah(r.aussen[0].flaeche,116,1e-6,'die Außenkante ist der Umriss');assert.equal(r.raeume.length,1);
});

test('Geschosse: je Blatt eines, übereinander gestapelt; gilt das Blatt, an dem gezeichnet wird',()=>{
  const d=K.dokument(),S=o=>K.schritt(d,o);S(['s',{massstab:100}]);const x=R.grund(d);assert.equal(x.art,'frei');const lege=(blatt,l,v='')=>{for(const w of l)S(['+',{i:v+w.i+blatt,a:'e',e:'wand',b:blatt,...R.wandDing(x,w),typ:'aw-ziegel'}])};
  lege('b0',HAUS.slice(0,4));S(['b',{id:'og',name:'1. OG',h:1,da:1,ge:1}]);S(['b',{id:'og2',name:'Variante',h:2,da:1,ge:1}]);S(['b',{id:'ug',name:'UG',h:-1,da:1,ge:-1,gh:2.6}]);lege('og',HAUS);lege('ug',HAUS.slice(0,4));lege('og2',HAUS.slice(0,4),'v');
  const g=R.geschosse(d,'og');assert.deepEqual(g.map(q=>[q.n,q.b.id,q.z0]),[[-1,'ug',-2.6],[0,'b0',0],[1,'og',3]]);assert.equal(R.geschosse(d,'b0').at(-1).b.id,'og2','sonst das oberste sichtbare');
  const b=R.gebaut(d,'og');assert.deepEqual(b.map(q=>q.name),['UG','EG','1. OG']);assert.equal(b[2].waende.length,6);nah(b[2].waende[1].a[0]-b[2].waende[0].a[0],10,1e-3,'Meter bleiben Meter');nah(b[0].waende[0].s,.4,1e-6);assert.equal(R.gebaut(d,'b0',{bis:0}).length,2);
  S(['+',{i:'d1',a:'e',e:'decke',b:'og',...R.deckeDing(x,[[0,0],[10,0],[10,8],[0,8]],.38),typ:'de-beton'}]);nah(R.gebaut(d,'og')[1].decke,.38,1e-6,'die Decke darüber nimmt der Wand ihre Höhe');assert.deepEqual([-2,-1,0,1,2].map(R.geschossName),['2. UG','UG','EG','1. OG','2. OG']);
});

test('Öffnungen auf dem Papier: hin und zurück, und sie gehen mit ihrer Wand',()=>{
  const d=K.dokument(),S=o=>K.schritt(d,o);S(['s',{massstab:50}]);const x=R.grund(d),w={i:'w',a:[1,1],b:[7,3],s:.3};S(['+',{i:'w',a:'e',e:'wand',b:'b0',...R.wandDing(x,w)}]);S(['+',{i:'o',a:'e',e:'oeffnung',art:'tuer',an:'w',b:'b0',...R.oeffDing(x,w,2.5,1.01),bh:0,hh:2.13,au:-1,sp:1}]);
  const [o]=R.oeffnungen(d,x,'b0');nah(o.m,2.5,2e-3);nah(o.w,1.01,1e-3);assert.deepEqual([o.au,o.sp,o.hh],[-1,true,2.13]);
  // Wand und Decke verschieben und drehen wie jedes andere Ding; getroffen wird die Wand in ihrer Dicke.
  const m=K.um(50,50,1,Math.PI/2),v=K.versetzt(d.dinge.get('w'),m);assert.equal(v.ax.length,4);assert.equal(v.s,undefined,'die Dicke bleibt');const p=K.versetzt({a:'e',e:'decke',pl:[0,0,10,0,10,10]},[1,0,0,1,5,5]).pl;assert.deepEqual(p,[5,5,15,5,15,15]);
  const q=d.dinge.get('w'),c=[(q.ax[0]+q.ax[2])/2,(q.ax[1]+q.ax[3])/2];assert.equal(K.getroffen(q,c,0),true);assert.equal(K.getroffen(q,[c[0],c[1]+q.s],0),false);S(['-','w']);assert.deepEqual(R.oeffnungen(d,x,'b0'),[],'ohne Wand keine Öffnung');
});

test('Aufbauten: jede Vorlage mit Schichten und Dicke, Annahmen ohne Marken; der Grundriss bleibt schnell',()=>{
  for(const t of A.VORLAGEN){assert.ok(A.ARTEN[t.art],t.id);assert.ok(t.schichten.length&&t.schichten.every(x=>x.n&&x.d>0),t.id);assert.ok(A.dicke(t)>.09&&A.dicke(t)<.6,t.id+' '+A.dicke(t))}assert.equal(new Set(A.VORLAGEN.map(t=>t.id)).size,A.VORLAGEN.length);
  assert.equal(A.cm(A.finde('aw-ziegel')),'46 cm');assert.equal(A.material('Holzrahmen, gedämmt'),'daemmung');assert.equal(A.material('Hochlochziegel, wärmedämmend'),'mauerwerk');assert.equal(A.material('Stahlbeton'),'beton');assert.equal(A.finde('eigen',[{id:'eigen',art:'aussenwand',name:'AW 1',schichten:[]}]).name,'AW 1');
  const l=[];for(let i=0;i<6;i++)for(let j=0;j<6;j++)l.push(W('h'+i+j,[i*4,j*4],[i*4+4,j*4],.2),W('v'+i+j,[i*4,j*4],[i*4,j*4+4],.2));const t=performance.now();for(let i=0;i<10;i++)G.raeume(l);assert.equal(G.raeume(l).raeume.length,25);assert.ok((performance.now()-t)/10<150,'72 Wände je Lauf');
});

test('Aufbauten je Projekt: Kürzel zählen weiter, was fehlt, steht als Satz da, die Dicke kommt aus dem Produkt',()=>{
  const l=[{id:'1',art:'aussenwand',kuerzel:'AW 1',schichten:[]},{id:'2',art:'aussenwand',kuerzel:'AW2',schichten:[]},{id:'3',art:'decke',kuerzel:'DE 1',archiviert:true,schichten:[]}];assert.equal(A.naechstes('aussenwand',l),'AW 3');assert.equal(A.naechstes('decke',l),'DE 1','ein archivierter gibt sein Kürzel frei');
  const t=o=>({id:'x',art:'aussenwand',kuerzel:'AW 3',name:'Ziegel',schichten:[{n:'Putz',d:20}],...o});assert.equal(A.fehlt(t(),l),'');assert.match(A.fehlt(t({kuerzel:'aw 1'.toUpperCase()}),l),/AW 1 gibt es/);assert.match(A.fehlt(t({kuerzel:'Wand'}),l),/zum Beispiel AW 3/);assert.match(A.fehlt(t({name:' '}),l),/Namen/);assert.match(A.fehlt(t({schichten:[]}),l),/mindestens eine Schicht/);assert.match(A.fehlt(t({schichten:[{n:'Putz',d:20},{n:'',d:5}]}),l),/^Schicht 2 /);assert.match(A.fehlt(t({schichten:[{n:'Folie',d:0}]}),l),/null/);
  for(const [w,n] of [['14,5 mm',14.5],['2 cm',20],['nach Wahl',null],['1,8 cm / 24 mm',18]])assert.equal(A.produktDicke({merkmale:[{feld:'Format',wert:'600 x 600 mm'},{feld:'Gesamtdicke',wert:w}]}),n,w);assert.equal(A.produktDicke({}),null);
  assert.deepEqual(['Bodenbelag','Fliesen','Innenputz','Fassadenbekleidung','Stahlbeton'].map(n=>A.abteilung(n,'aussenwand')),['bodenbelag','wandbelag','wandbelag','fassade','']);assert.equal(A.abteilung('Fliesen','decke'),'bodenbelag');
  assert.equal(A.traegt(A.finde('de-beton')),4,'der Beton, nicht der Estrich');assert.equal(A.traegt(A.finde('aw-holz')),3);const w=A.ausZeile({id:'q',art:'decke',kuerzel:'DE 1',name:'Decke',schichten:null,stand:'annahme',server_revision:3});assert.deepEqual([w.eigen,w.rev,w.schichten],[true,3,[]]);
  // Der Schnitt: jede Schicht ein Feld, in ihrer Dicke; eine Decke liegt.
  const s=A.schnitt(A.finde('aw-ks'),{weit:400,lang:201});assert.equal((s.match(/<rect/g)||[]).length,4);const b=[...s.matchAll(/width="([\d.]+)" height="32"/g)].map(m=>+m[1]);assert.deepEqual(b,[5,100,87.5,7.5]);assert.match(A.schnitt(A.finde('de-beton')),/<g transform="matrix\(0 1 1 0 0 0\)">/);
});

test('Produkte: aus Schichten, Räumen und Öffnungen, mit Menge und Ort',()=>{
  const e=[{id:'aw',art:'aussenwand',kuerzel:'AW 1',name:'Wand',schichten:[{n:'Außenputz',d:20,produkt:'p1',pn:'Putz'},{n:'Ziegel',d:365},{n:'Innenputz',d:15}]},{id:'de',art:'decke',kuerzel:'DE 1',name:'Decke',schichten:[{n:'Parkett',d:14,produkt:'p2',pn:'Eiche'},{n:'Trittschalldämmung',d:30,produkt:'p3',pn:'Matte'},{n:'Stahlbeton',d:220},{n:'Deckenputz',d:10}]}];
  const l=A.produkte({typen:[{typ:'aw',flaeche:120},{typ:'iw-115',flaeche:40}],decken:[{typ:'de',flaeche:100}],raeume:[{name:'Wohnen',flaeche:40,wand:60},{name:'Bad',flaeche:10,wand:25,bb:{id:'p4',n:'Fliese'},wb:{id:'p4',n:'Fliese'}},{name:'',flaeche:30,wand:50}],oeffnungen:[{art:'tuer',pr:'p5',pn:'Türblatt'},{art:'tuer',pr:'p5',pn:'Türblatt'},{art:'fenster'}]},e);
  assert.deepEqual(l.map(p=>[p.id,p.menge,p.einheit,p.wo.join()]),[['p1',120,'m²','AW 1'],['p3',80,'m²','DE 1'],['p2',70,'m²','DE 1'],['p4',35,'m²','Bad'],['p5',2,'St','Türen']],'Parkett überall, wo kein eigener Boden liegt');
  assert.equal(A.produkte({decken:[{typ:'de',flaeche:20}],raeume:[]},e)[0].menge,20,'ohne Räume die ganze Decke');assert.deepEqual(A.produkte({}),[]);
  // Wandfläche eines Raums: ringsum in lichter Höhe, ohne seine Öffnungen
  const r=G.raeume(HAUS).raeume[0],o=[{i:'o',an:'d',m:4,w:1.26,bh:.9,hh:1.38,art:'fenster'},{i:'t',an:'e',m:2,w:1.01,bh:0,hh:2.13,art:'tuer'},{i:'x',an:'b',m:2,w:2,bh:0,hh:2,art:'fenster'}];nah(G.wandflaeche(r,{waende:HAUS,oeffnungen:o},2.6),2*(4-.2-.0575+7.6)*2.6-1.26*1.38-1.01*2.13,1e-6);
});

// Ein erfundenes Haus mit Innenwänden, die immer wieder teilen; jede Wand in zufälliger Richtung gezeichnet
function erfunden(n){
  let t=n*7919;const r=()=>{t=t+0x6d2b79f5|0;let x=Math.imul(t^t>>>15,1|t);x=x+Math.imul(x^x>>>7,61|x)^x;return((x^x>>>14)>>>0)/4294967296},w=[],B=8+r()*8,H=7+r()*6,wand=(a,b,s)=>w.push(r()<.5?W('w'+w.length,a,b,s):W('w'+w.length,b,a,s));
  wand([0,0],[B,0],.4);wand([B,0],[B,H],.4);wand([B,H],[0,H],.4);wand([0,H],[0,0],.4);
  const teile=(x0,y0,x1,y1,k)=>{const b=x1-x0,h=y1-y0;if(k<=0||Math.max(b,h)<4)return;if(b>h){const m=x0+b*(.35+r()*.3);wand([m,y0],[m,y1],.15);teile(x0,y0,m,y1,k-1);teile(m,y0,x1,y1,k-1)}else{const m=y0+h*(.35+r()*.3);wand([x0,m],[x1,m],.15);teile(x0,y0,x1,m,k-1);teile(x0,m,x1,y1,k-1)}};teile(0,0,B,H,3);return {w,B,H,r};
}
const danach=(w,l)=>w.map(x=>({...x,...l.find(q=>q.i===x.i)})),lose=w=>G.anschluesse(w).filter(q=>q.enden.length===1&&q.stoss===undefined).length;

test('Ein Kern, der frei im Raum steht, zählt einmal: im Umriss des Hauses, nicht im Raum; der Name steht daneben',()=>{
  const kern=[W('k1',[4,3],[6,3],.2),W('k2',[6,3],[6,5],.2),W('k3',[6,5],[4,5],.2),W('k4',[4,5],[4,3],.2)],r=G.raeume([...HAUS.slice(0,4),...kern]);assert.equal(r.raeume.length,2);assert.equal(r.aussen.length,1,'der Kern hat keinen eigenen Umriss');nah(r.aussen[0].flaeche,10.4*8.4);
  const gross=r.raeume.find(x=>x.loecher?.length),klein=r.raeume.find(x=>x!==gross);nah(gross.flaeche,9.6*7.6-2.2*2.2);nah(klein.flaeche,1.8*1.8);assert.ok(!G.imRaum([5,4],gross)&&G.imRaum([5,4],klein)&&G.imRaum(gross.mitte,gross),'der Name des Raums steht nicht im Kern');
  const m=G.mengen({waende:[...HAUS.slice(0,4),...kern]});nah(m.bgf,10.4*8.4);nah(m.nrf,9.6*7.6-2.2*2.2+1.8*1.8);nah(G.dreiecke(gross.p,gross.loecher).reduce((a,[p,q,s])=>a+Math.abs((q[0]-p[0])*(s[1]-p[1])-(s[0]-p[0])*(q[1]-p[1]))/2,0),gross.flaeche,1e-6,'der Boden im Modell');
});

test('Welche Seite einer Wand außen liegt, stimmt auch, wenn in ihrer Mitte eine Innenwand anschließt',()=>{
  const l=[...HAUS.slice(0,4),W('m',[5,0],[5,8],.115),W('q',[5,4],[10,4],.115)],a=G.raeume(l).aussen;assert.deepEqual(l.map(w=>G.freieSeite(w,a)),[-1,-1,-1,-1,0,0]);assert.equal(G.freieSeite({...l[0],a:[10,0],b:[0,0]},a),1,'andersherum gezeichnet');assert.equal(G.freieSeite(l[0],[]),0);
  for(let n=1;n<=60;n++){const {w}=erfunden(n),a2=G.raeume(w).aussen;assert.deepEqual(w.filter(x=>G.freieSeite(x,a2)).map(x=>x.i),['w0','w1','w2','w3'],'Haus '+n)}
});

test('Schieben, eine Ecke ziehen, eine Länge eintippen: Alle Räume bleiben, nichts hängt lose, und nichts wird schief',()=>{
  // Die Ecke zieht die Außenwand schräg; die Innenwand, die an sie anstößt, wächst mit.
  const l=[...HAUS.slice(0,4),W('m',[5,0],[5,8],.115)],e=danach(l,G.bewege(l,{p:[10,8],zu:[10,9]}));assert.equal(G.raeume(e).raeume.length,2);assert.equal(lose(e),0);nah(e[4].b[1],8.5,1e-6);
  // Die Länge der Außenwand: Das Haus wird länger, die Wand am Ende geht im Ganzen mit.
  const g=danach(l,G.bewege(l,{i:'a',laenge:12}));assert.deepEqual([g[0].b,g[1].a,g[1].b,g[2].a],[[12,0],[12,0],[12,8],[12,8]]);assert.equal(G.raeume(g).raeume.length,2);assert.deepEqual(G.bewege(l,{i:'a',laenge:10}),[]);
  // Ein freies Ende bewegt sich, das angeschlossene bleibt.
  const s=[...HAUS.slice(0,4),W('s',[3,2.5],[3,0],.115)];assert.deepEqual(danach(s,G.bewege(s,{i:'s',laenge:4}))[4].a,[3,4]);
  for(let n=1;n<=250;n++){const {w,B,H,r}=erfunden(n),vor=G.raeume(w).raeume.length,pruef=(q,was)=>{assert.equal(G.raeume(q).raeume.length,vor,was+' '+n);assert.equal(lose(q),0,was+' '+n)},x=w[Math.floor(r()*w.length)],lg=G.abst(x.a,x.b),neu=Math.round((lg+(r()-.4)*.8)*100)/100;
    pruef(danach(w,G.bewege(w,{i:x.i,quer:(r()-.5)*.9})),'quer');pruef(danach(w,G.bewege(w,{p:[B,H],zu:[B+(r()-.5)*2,H+(r()-.5)*2]})),'Ecke');
    const q=danach(w,G.bewege(w,{i:x.i,laenge:neu}));pruef(q,'Länge');nah(lang(q.find(y=>y.i===x.i)),neu,.011,'Haus '+n);assert.ok(q.every(y=>{const u=G.richt(y.a,y.b);return Math.min(Math.abs(u[0]),Math.abs(u[1]))<.001}),'gerade '+n)}
});

test('Wird eine Wand kürzer, bleiben ihre Fenster im Haus, wo sie sind; wer keinen Platz mehr hat, geht mit',()=>{
  const alt=W('a',[0,0],[10,0]),f=[{i:'f1',m:1.5,w:1.2},{i:'f2',m:5,w:1.2},{i:'f3',m:9,w:1.2}];
  assert.deepEqual(G.mitWand(alt,{...alt,a:[1,0]},f.slice(1)).map(x=>[x.i,x.m]),[['f2',4],['f3',8]],'von links kürzer: dieselbe Stelle im Haus');
  const k=G.mitWand(alt,{...alt,b:[6,0]},f);assert.deepEqual(k.map(x=>[x.i,!!x.weg]),[['f1',false],['f2',false],['f3',true]]);nah(k[1].m,5,.3);
  const eng=G.mitWand(alt,{...alt,b:[2,0]},f).filter(x=>!x.weg);assert.equal(eng.length,1,'nie zwei übereinander');assert.ok(eng[0].m-.6>=0&&eng[0].m+.6<=2);
  // Ein Fenster zählt nur, soweit es unter der Decke endet.
  nah(G.lichte({bh:.9,hh:3},2.7),1.8);nah(G.lichte({bh:0,hh:2.135},2.7),2.135);assert.equal(G.lichte({bh:3,hh:1},2.7),0);
});

test('Eine Decke über dem Haus geht mit, wenn sich seine Wände ändern; eine, die anders liegt, bleibt',()=>{
  // Papier in Millimetern bei 1:100: ein Haus 10 × 8 m in den Achsen, 40 cm dicke Wände
  const wand=(i,ax,s=4)=>['+',{i,a:'e',e:'wand',b:'b1',ax,s}],d=K.ausSchritten([{nr:1,was:[['s',{massstab:100}],['b',{id:'b1',name:'EG',da:1}],wand('a',[0,0,100,0]),wand('b',[100,0,100,80]),wand('c',[100,80,0,80]),wand('d',[0,80,0,0]),
    ['+',{i:'dg',a:'e',e:'decke',b:'b1',pl:[-2,-2,102,-2,102,82,-2,82],s:3}],['+',{i:'ds',a:'e',e:'decke',b:'b1',pl:[10,10,40,10,40,40,10,40],s:3}]]}]),x=R.grund(d);assert.ok(x);
  const kasten=pl=>[Math.min(...pl.filter((_,i)=>i%2===0)),Math.min(...pl.filter((_,i)=>i%2)),Math.max(...pl.filter((_,i)=>i%2===0)),Math.max(...pl.filter((_,i)=>i%2))];
  // Die rechte Wand rückt um zwei Meter, die beiden an ihr werden länger.
  const l=[['~','b',{ax:[120,0,120,80]}],['~','a',{ax:[0,0,120,0]}],['~','c',{ax:[120,80,0,80]}]],m=G.mitDecken(d,l);assert.deepEqual(m.slice(0,3),l);assert.equal(m.length,4,'nur die Decke über dem Haus');assert.equal(m[3][1],'dg');assert.deepEqual(kasten(m[3][2].pl),[-2,-2,122,82]);
  // Werden die Wände dicker, liegt sie wieder genau darüber; eine Tür oder ein Name ändern nichts; ist die Decke selbst im Schritt, bleibt es dabei.
  assert.deepEqual(kasten(G.mitDecken(d,['a','b','c','d'].map(i=>['~',i,{s:6}])).at(-1)[2].pl),[-3,-3,103,83]);const t=[['~','a',{typ:'x'}],['s',{ton:'warm'}]];assert.equal(G.mitDecken(d,t),t);assert.equal(G.mitDecken(d,[...l,['-','dg']]).length,4);
  // Fällt das Haus auseinander, bleibt sie liegen.
  assert.equal(G.mitDecken(d,[['-','b']]).length,1);
});
