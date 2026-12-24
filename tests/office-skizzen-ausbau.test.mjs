// Skizzenbuch: Maßketten, Treppen und Dächer rechnen aus dem Grundriss (24.12.2026). Alle Häuser sind erfunden, Maße in Metern.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),G=require('../skizzen-grundriss.js'),M=require('../skizzen-masse.js'),T=require('../skizzen-treppen.js'),D=require('../skizzen-dach.js'),R=require('../skizzen-raum.js'),K=require('../skizzen-kern.js');
const nah=(a,b,d=.005,was='')=>assert.ok(Math.abs(a-b)<=d,was+' '+a+' statt '+b);
const haus=(p,d=.365,vor='w')=>G.ausUmriss(p,d).map((x,i)=>({...x,i:vor+i,s:d})),RECHTECK=[[0,0],[12,0],[12,8],[0,8]],WINKEL=[[0,0],[14,0],[14,5],[6,5],[6,10],[0,10]];
const EG=()=>({waende:[...haus(RECHTECK),{i:'i1',a:[6.9225,.1825],b:[6.9225,7.8175],s:.115},{i:'i2',a:[6.9225,4],b:[11.8175,4],s:.115}],oeffnungen:[{i:'f1',an:'w0',art:'fenster',w:2.01,bh:0,hh:2.26,m:2.5},{i:'f2',an:'w0',art:'fenster',w:1.26,bh:.9,hh:1.38,m:8.5},{i:'t1',an:'w1',art:'tuer',w:1.01,bh:0,hh:2.13,m:2.2}]});
const sagt=k=>k.teile.map(t=>M.text(t.m)+(t.hh?'/'+M.text(t.hh):'')),ganz=k=>k.teile.reduce((n,t)=>n+t.m,0);

test('Ein Maß steht wie auf dem Plan: unter einem Meter in Zentimetern, Millimeter hochgestellt',()=>{
  assert.deepEqual([.365,.115,.24,.05,.995,1.01,6.505,12,4.655].map(M.text),['365','115','24','5','995','1,01','6,505','12,00','4,655']);assert.deepEqual(M.wert(.365),{t:'36',hoch:'5'});assert.deepEqual(M.wert(.24),{t:'24',hoch:''});assert.deepEqual(M.wert(1.999),{t:'2,00',hoch:''});
});

test('Außen: Öffnungen und Pfeiler, Vor- und Rücksprünge, Gesamtmaß; die Teile ergeben immer das Ganze',()=>{
  const g=EG(),l=M.aussen(g);assert.equal(l.length,6,'Süd und Ost mit Öffnungen, Nord und West nur das Gesamtmaß');const sued=l.filter(k=>Math.abs(k.u[0])>.9&&k.q<0);assert.deepEqual(sued.map(sagt),[['1,68','2,01/2,26','4,36','1,26/1,38','2,69'],['12,00']]);
  assert.ok(l.every(k=>[8,12].some(n=>Math.abs(ganz(k)-n)<1e-9)),'jede Kette geht auf');assert.ok(sued[0].q>sued[1].q,'das Gesamtmaß liegt außen');
  const w=M.aussen({waende:haus(WINKEL)}),je=(u,seite)=>w.filter(k=>Math.abs(k.u[0]-u)<.01&&k.seite===seite).map(sagt);assert.deepEqual(je(1,-1),[['6,00','8,00'],['14,00']],'im Norden springt das Haus zurück');assert.deepEqual(je(1,1),[['14,00']]);assert.equal(w.length,6);
  // Krumme Maße: Runden darf die Summe nie verändern, und eine Öffnung behält ihre Breite.
  for(let i=0;i<40;i++){const b=9+i*.0137,p=[[0,0],[b,0],[b,7.003],[0,7.003]],h={waende:haus(p),oeffnungen:[{i:'o',an:'w0',art:'fenster',w:1.26,bh:.9,hh:1.38,m:3.0011+i*.007},{i:'p',an:'w0',art:'fenster',w:.885,bh:.9,hh:1.38,m:6.2037}]},k=M.aussen(h).find(x=>x.teile.length>1);nah(ganz(k),b,.0051,'Summe');assert.deepEqual(k.teile.filter(t=>t.art).map(t=>t.m),[1.26,.885]);assert.ok(k.teile.every(t=>Math.abs(t.m*200-Math.round(t.m*200))<1e-6))}
  assert.deepEqual(M.aussen({waende:[]}),[]);
});

test('Innen: jeder Raum mit Breite und Tiefe, und keine Kette läuft durch eine Tür oder über eine Treppe, wenn es anders geht',()=>{
  const g=EG(),l=M.innen(g),quer=l.filter(k=>Math.abs(k.u[0])>.9),hoch=l.filter(k=>Math.abs(k.u[1])>.9);assert.deepEqual(quer.map(sagt),[['365','6,50','115','4,655','365'],['115','4,655','365']],'die zweite zeigt nur, was die erste nicht hat');assert.deepEqual(hoch.map(sagt).sort((a,b)=>a.length-b.length),[['365','7,27','365'],['365','3,575','115','3,58','365']]);
  assert.ok(quer.every(k=>k.q<2.2-.505||k.q>2.2+.505),'neben der Haustür: '+quer[0].q);const mit=M.innen({...g,treppen:[[[.4,1],[4,1],[4,2.2],[.4,2.2]]]}).filter(k=>Math.abs(k.u[0])>.9);assert.ok(mit.every(k=>k.q<1||k.q>2.2),'nicht über die Treppe: '+mit.map(k=>k.q));
  // Ein Schacht bekommt keine Maße, und er verschiebt auch nicht, welche Räume welche bekommen.
  const sch={waende:[...haus(RECHTECK),{i:'s1',a:[1.3,.1825],b:[1.3,1.2],s:.115},{i:'s2',a:[.1825,1.2],b:[1.3,1.2],s:.115},{i:'i1',a:[6.9225,.1825],b:[6.9225,7.8175],s:.115}],oeffnungen:[]},k=M.innen(sch);assert.ok(k.some(x=>sagt(x).includes('4,655')),JSON.stringify(k.map(sagt)));assert.equal(k.filter(x=>Math.abs(x.u[1])>.9).length,2);
});

test('Eine Kette von Hand misst Räume und Wände, neben dem Haus Pfeiler und Öffnungen; eine geschobene Wand ändert sie',()=>{
  const g=EG();assert.deepEqual(sagt(M.laengs(g,[1,2],[11,2])),['6,50','115','4,655'],'sie reicht bis an die Wände der Räume, in denen sie endet');assert.deepEqual(sagt(M.laengs(g,[-.5,2],[12.5,2])),['365','6,50','115','4,655','365']);assert.deepEqual(sagt(M.laengs(g,[8,6],[11,6])),['4,655']);
  assert.deepEqual(sagt(M.laengs(g,[.1,-1.5],[7,-1.5])),['1,68','2,01/2,26','4,365']);assert.equal(M.laengs(g,[1,-30],[7,-30]),null,'weit weg ist nichts zu messen');assert.equal(M.laengs({waende:[]},[0,0],[5,0]),null);
  const h=EG();h.waende[4].a[0]=h.waende[4].b[0]=7.4225;assert.deepEqual(sagt(M.laengs(h,[1,2],[11,2])),['7,00','115','4,155']);
  // Auch schräg durch das Haus: das, was die Linie wirklich durchquert
  const s=M.laengs(g,[1,1],[6,3.5]);assert.ok(s&&s.teile.length===1&&s.teile[0].m>5);
});

test('Treppe: die Steigungen ergeben die Geschosshöhe, das Schrittmaß stimmt, jede Form liegt in ihrem Umriss',()=>{
  for(let h=2.4;h<4.6;h+=.1)for(const form of ['g','l','u','s'])for(const ws of [false,true]){
    const t=T.rechne({form,lb:1,ws},h);nah(t.n*t.s,h,1e-9);assert.ok(t.s>.15&&t.s<.2,'Steigung '+t.s);assert.ok(T.bequem(t),form+' '+h+': '+t.schritt);
    const st=t.stufen;assert.equal(new Set(st.map(x=>x.z.toFixed(4))).size,t.n-1,'eine Stufe weniger als Steigungen: '+form);assert.ok(st.every((x,i)=>!i||x.z>st[i-1].z-1e-9),'sie steigt');nah(st.at(-1).z,h-t.s,1e-9);
    assert.ok(st.every(x=>x.p.every(([a,b])=>a>-.01&&b>-.01&&a<t.breit+.01&&b<t.tief+.01)),'in ihrem Kasten: '+form);
  }
  // Aus der Höhe von drei Metern: 17 Steigungen, 17,6 auf 27,5
  const t=T.rechne({form:'g',lb:1},3);assert.equal(T.beschrieben(t),'17 Stg. 17,6/27,5');nah(t.tief,16*.275,1e-9);assert.equal(T.beschrieben(T.rechne({form:'g',lb:1,n:16,a:.29},3)),'16 Stg. 18,8/29');assert.equal(T.bequem(T.rechne({form:'g',lb:1,n:12},3)),false,'25 cm hoch steigt niemand bequem');
  const lang=T.rechne({form:'g',lb:1.2},3.9);assert.equal(lang.stufen.filter(x=>x.podest).length,1,'nach 18 Steigungen ein Podest');nah(lang.tief,20*lang.a+1.2,1e-9);
  // Gewendelt ist kürzer als mit Podest, gespiegelt gleich groß
  for(const f of ['l','u']){const p=T.rechne({form:f,lb:1},3),w=T.rechne({form:f,lb:1,ws:true},3),s=T.rechne({form:f,lb:1,ws:true,sp:true},3);assert.ok(w.breit*w.tief<p.breit*p.tief);nah(s.breit,w.breit);nah(s.tief,w.tief);assert.ok(w.stufen.length===p.stufen.length)}
});

test('Von Hand: Die Treppe beginnt, wo der Stift aufsetzt, und legt sich an die Wand; auf dem Papier behält sie Lage und Form',()=>{
  const w=haus(RECHTECK),r=T.vonHand({form:'g',lb:1},3,[.95,1],[1,5.64],{richtungen:[0]});nah(r.w,0,1e-9);nah(r.e.a,.29);const m=T.angelegt(r.t,r.m,r.w,w),an=T.imPlan(r.t,m,r.w)(r.t.lauf[0]);nah(an[0],.365+.5);nah(an[1],1);
  assert.equal(T.vonHand({form:'g',lb:1},3,[1,1],[1,1.1]).e.a,undefined,'ein Tippen lässt den Auftritt, wie er ist');nah(Math.sin(T.vonHand({form:'u',lb:1},3,[5,5],[8,5],{richtungen:[0]}).w),-1,1e-9);
  const x={art:'frei',x:0,y:0,w:1000,v:1000,d:0,geo:[0,100,100,100,0],massstab:100},e={...R.treppeDing(x,{m,w:r.w,t:r.t}),...R.treppeAls(r.e)},d=K.dokument();K.schritt(d,['+',{i:'t',a:'e',e:'treppe',b:'b0',...e}],1);const z=R.treppen(d,x,'b0')[0];nah(z.m[0],m[0],.001);nah(z.m[1],m[1],.001);assert.equal(T.beschrieben(T.rechne(z.e,3)),T.beschrieben(r.t));
});

test('Das Loch in der Decke liegt über der Treppe, und die Decke ist um seine Fläche kleiner',()=>{
  const w=haus(RECHTECK),t=T.rechne({form:'u',lb:1},3),q={i:'t',m:[3,4],w:0,e:{form:'u',lb:1}},loch=G.treppenloch(q,3);nah(Math.abs(G.flaeche(loch)),t.breit*t.tief,.6);assert.ok(loch.every(p=>G.innen([p[0]+(3-p[0])*.01,p[1]+(4-p[1])*.01],RECHTECK)));
  const oben=l=>{const k=G.koerper({waende:w,oeffnungen:[],decken:[{i:'d',p:RECHTECK,d:.3}],treppen:[],daecher:[],hoehe:3,decke:.3,z0:3,darueber:false,loecher:l}).find(x=>x.stoff==='decke');let a=0;for(let i=0;i<k.tri.length;i+=3){const [p,q,r]=k.tri.slice(i,i+3);if(Math.abs(p[2]-3)<1e-6&&Math.abs(q[2]-3)<1e-6&&Math.abs(r[2]-3)<1e-6)a+=Math.abs((q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]))/2}return a};nah(oben([]),96,.01);nah(oben([loch]),96-Math.abs(G.flaeche(loch)),.05);
});

const zahl=d=>['first','grat','kehle'].map(a=>d.linien.filter(l=>l.art===a).length).join('/');
test('Dach: First, Grate und Kehlen, wie sie sein müssen; die Fläche ist die Grundfläche, geneigt',()=>{
  const faelle=[['Satteldach','sattel',RECHTECK,'1/0/0',2],['Walmdach','walm',RECHTECK,'1/4/0',4],['Zeltdach','walm',[[0,0],[9,0],[9,9],[0,9]],'0/4/0',4],['Satteldach im Winkel','sattel',WINKEL,'2/0/2',4],['Walmdach im Winkel','walm',WINKEL,'2/6/1',6],['Walmdach, beide Flügel gleich breit','walm',[[0,0],[14,0],[14,6],[6,6],[6,12],[0,12]],'2/5/1',6],['Walmdach über T','walm',[[0,0],[14,0],[14,6],[9,6],[9,11],[5,11],[5,6],[0,6]],null,8],['Walmdach über U','walm',[[0,0],[15,0],[15,9],[10,9],[10,5],[5,5],[5,9],[0,9]],null,8]];
  for(const [name,form,p,soll] of faelle)for(const n of [15,35,48]){const d=D.rechne({form,n,ue:.5},p);assert.ok(d,name);if(soll)assert.equal(zahl(d),soll,name+' '+n+'°: '+JSON.stringify(d.linien.filter(l=>l.art!=='rand')));nah(d.flaeche*Math.cos(n*Math.PI/180),Math.abs(G.flaeche(d.rand)),.02,name+' '+n+'°');assert.ok(d.flaechen.every(f=>f.p.length>2))}
  const s=D.rechne({form:'sattel',n:45,ue:0},RECHTECK);nah(s.first,4+.24,.001,'halbe Breite bei 45°');assert.equal(s.giebel.length,4,'zwei Giebel, je zwei Hälften');assert.equal(D.rechne({form:'walm',n:45,ue:0},RECHTECK).giebel.length,0);
  const quer=D.rechne({form:'sattel',n:45,ue:0,first:'b'},RECHTECK);nah(quer.first,6+.24,.001,'der First andersherum');nah(D.rechne({form:'sattel',n:45,ue:.5},RECHTECK).unten,-.5,.001,'die Traufe hängt um den Überstand tiefer');
});

test('Flachdach und Pultdach gehen über jedem Haus, Sattel und Walm nur, wo sie aufgehen',()=>{
  const schief=[[0,0],[12,0],[14,6],[7,4],[2,9]],trapez=[[0,0],[12,1.5],[11,9],[1,8]];for(const f of ['flach','pult'])for(const p of [RECHTECK,WINKEL,schief,trapez]){const d=D.rechne({form:f,n:10,ue:.3},p);assert.ok(d,f);const cos=f==='flach'?1:Math.cos(10*Math.PI/180);nah(d.flaeche*cos,Math.abs(G.flaeche(d.rand)),.02,f)}
  assert.equal(D.rechne({form:'sattel',n:35},schief),null);assert.equal(D.rechne({form:'walm',n:35},schief),null);assert.ok(D.rechne({form:'walm',n:35},trapez));assert.equal(D.rechne({form:'walm'},[[0,0],[1,0]]),null);
  const p=[0,1,2,3].map(first=>D.rechne({form:'pult',n:10,ue:0,first},RECHTECK).flaechen[0].e.slice(0,2).map(v=>Math.sign(Math.round(v*1e6))).join());assert.equal(new Set(p).size,4,'in jede der vier Richtungen: '+p);
  // Fürs Modell: nur echte Zahlen, und der Giebel reicht bis unter das Dach
  for(const [f,q] of [['sattel',WINKEL],['walm',WINKEL],['pult',schief],['flach',RECHTECK]]){const k=D.koerper(D.rechne({form:f,n:30,ue:.5},q),3);assert.ok(k.dach.tri.length%3===0&&k.dach.tri.length>5);assert.ok([...k.dach.tri,...k.dach.kanten,...k.wand.tri].flat().every(Number.isFinite),f)}
});

test('Dach und Treppe gehen mit den Wänden, unter denen und an denen sie liegen, und stehen in den Mengen',()=>{
  const x={art:'frei',x:0,y:0,w:1000,v:1000,d:0,geo:[0,100,100,100,0],massstab:100},d=K.dokument();const tu=(l,nr)=>l.forEach(o=>K.schritt(d,o,nr));tu([['s',{massstab:100}],...haus(RECHTECK).map(q=>['+',{i:q.i,a:'e',e:'wand',b:'b0',...R.wandDing(x,q)}]),['+',{i:'da',a:'e',e:'dach',b:'b0',...R.deckeDing(x,RECHTECK),df:'sattel',dn:35,ue:.5}]],1);
  const w=R.waende(d,x,'b0').find(q=>q.i==='w1'),ops=G.mitDecken(d,[['~','w1',R.wandDing(x,{...w,a:[w.a[0]+2,w.a[1]],b:[w.b[0]+2,w.b[1]]})],...['w0','w2'].map(i=>{const q=R.waende(d,x,'b0').find(y=>y.i===i),weit=p=>p[0]>6?[p[0]+2,p[1]]:p;return ['~',i,R.wandDing(x,{...q,a:weit(q.a),b:weit(q.b)})]})]);tu(ops,2);const q=R.daecher(d,x,'b0')[0];nah(Math.max(...q.p.map(p=>p[0])),14,.01,'das Dach geht mit');
  const m=G.mengen({waende:R.waende(d,x,'b0').map(y=>({...y,typ:''})),oeffnungen:[],decken:[],treppen:[{i:'t',m:[3,4],w:0,e:{form:'u',lb:1}}],daecher:R.daecher(d,x,'b0'),hoehe:3,decke:.3});assert.equal(m.treppen.length,1);nah(m.daecher[0].flaeche,15*9/Math.cos(35*Math.PI/180),.05);
});
