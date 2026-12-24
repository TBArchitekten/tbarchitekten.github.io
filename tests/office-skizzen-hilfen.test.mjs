// Skizzenbuch: Spiegeln an einer Achse und Füllen bis an die Linien (24.12.2026). Alles erfunden, gerechnet ohne DOM.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),K=require('../skizzen-kern.js'),R=require('../skizzen-raum.js'),G=require('../skizzen-grundriss.js'),T=require('../skizzen-treppen.js'),D=require('../skizzen-dach.js'),S=require('../skizzen-spiegel.js'),F=require('../skizzen-fuellen.js');
const nah=(a,b,d=.01,was='')=>assert.ok(Math.abs(a-b)<=d,was+' '+a+' statt '+b),nahP=(p,q,d=.02,was='')=>assert.ok(Math.hypot(p[0]-q[0],p[1]-q[1])<=d,was+' '+p+' statt '+q);
const X={art:'frei',x:0,y:0,w:1000,v:1000,d:0,geo:[0,100,100,100,0],massstab:100},dok=l=>{const d=K.dokument();for(const o of [['s',{massstab:100}],...l])K.schritt(d,o,1);return d},tu=(d,l,nr=2)=>l.forEach(o=>K.schritt(d,o,nr));
const e=(i,a,b,s=.24)=>['+',{i,a:'e',e:'wand',b:'b0',...R.wandDing(X,{a,b,s})}],oeffne=(i,an,a,b,m,w,art,mehr={})=>['+',{i,a:'e',e:'oeffnung',art,an,b:'b0',...R.oeffDing(X,{a,b,s:.24},m,w),bh:0,hh:2.13,...mehr}];
const dinge=d=>K.reihe(d,'b0');

// Eine halbe Wohnung links der Achse x = 10 m, mit allem, was eine Hand hat
const HALB=[e('s',[2,2],[10,2]),e('w',[2,10],[2,2]),e('n',[10,10],[2,10]),e('i',[6,2],[6,10],.115),e('m',[10,2],[10,10]),oeffne('t1','i',[6,2],[6,10],1.5,.885,'tuer',{au:1}),oeffne('t2','s',[2,2],[10,2],2,1.01,'tuer',{au:-1,sp:1}),oeffne('f','n',[10,10],[2,10],3,1.26,'fenster'),
  ['+',{i:'tr',a:'e',e:'treppe',b:'b0',...R.treppeDing(X,{m:[4,6],w:Math.PI/2,t:T.rechne({form:'l',lb:1},3)}),tf:'l',lb:1}],['+',{i:'da',a:'e',e:'dach',b:'b0',...R.deckeDing(X,[[2,2],[10,2],[10,10],[2,10]]),df:'pult',dn:10,ue:.5,dr:1}],['+',{i:'r',a:'e',e:'raum',b:'b0',x:300,y:9600,w:0,v:0,t:'Bad'}],['+',{i:'kt',a:'e',e:'kette',b:'b0',ax:[...R.zuPapier(X,[2.5,4]),...R.zuPapier(X,[9.5,4])]}]];
const ACHSE={p:R.zuPapier(X,[10,0]),w:Math.PI/2},drueben=p=>[20-p[0],p[1]];
// Wo eine Tür angeschlagen ist und wohin ihr Blatt steht, wie skizzen-bauteile.js es malt
const blatt=(d,i)=>{const w=new Map(R.waende(d,X,'b0').map(q=>[q.i,q])),o=R.oeffnungen(d,X,'b0').find(q=>q.i===i),v=w.get(o.an),u=G.richt(v.a,v.b),n=G.links(u),s0=o.au<0?-1:1,band=o.sp?o.m+o.w/2:o.m-o.w/2,P=(t,q)=>G.plus(G.plus(v.a,u,t),n,q);return [P(band,s0*v.s/2),P(band,s0*(v.s/2+o.w))]};

test('Kopie an der Achse: Aus der halben Wohnung wird eine ganze; Wände an der Achse werden länger, die mittlere gibt es einmal',()=>{
  const d=dok(HALB),vor=d.dinge.size,tuer1=blatt(d,'t1'),tuer2=blatt(d,'t2');let nr=0;const r=S.schritte(dinge(d),ACHSE,{kopie:true,kennung:()=>'neu'+(++nr),alle:dinge(d),nah:.6});tu(d,r.ops);assert.equal(r.ohne,0);
  const w=R.waende(d,X,'b0');assert.equal(w.length,7,'Süd und Nord länger, Ost und die zweite Innenwand neu, die mittlere bleibt eine');const lang=w.find(q=>q.i==='s');nahP(lang.a,[2,2]);nahP(lang.b,[18,2]);assert.equal(w.filter(q=>Math.abs(q.a[0]-10)<.01&&Math.abs(q.b[0]-10)<.01).length,1);
  const raeume=G.raeume(w).raeume;assert.equal(raeume.length,4);const fl=raeume.map(q=>q.flaeche).sort((a,b)=>a-b);nah(fl[0],fl[1],.02);nah(fl[2],fl[3],.02);
  // Jede Tür schlägt drüben spiegelbildlich auf, an der neuen Wand und an der verlängerten.
  const o=R.oeffnungen(d,X,'b0'),neu=o.filter(q=>q.i.startsWith('neu'));assert.equal(neu.length,3);for(const [alt] of [[tuer1],[tuer2]]){const soll=alt.map(drueben);assert.ok(neu.some(q=>q.art==='tuer'&&(b=>Math.hypot(b[0][0]-soll[0][0],b[0][1]-soll[0][1])<.02&&Math.hypot(b[1][0]-soll[1][0],b[1][1]-soll[1][1])<.02)(blatt(d,q.i))),JSON.stringify(neu.filter(q=>q.art==='tuer').map(q=>blatt(d,q.i)))+' statt '+JSON.stringify(soll))}
  // Treppe: derselbe Lauf, gespiegelt
  const tr=R.treppen(d,X,'b0');assert.equal(tr.length,2);const lauf=q=>{const t=T.rechne(q.e,3);return t.lauf.map(T.imPlan(t,q.m,q.w))},a=lauf(tr.find(q=>q.i==='tr')),b=lauf(tr.find(q=>q.i!=='tr'));a.forEach((p,i)=>nahP(b[i],drueben(p),.02,'Lauf'));
  // Dach: Das zweite steigt in dieselbe Richtung, nur gespiegelt.
  const da=R.daecher(d,X,'b0'),steigt=q=>D.rechne(q.e,q.p).flaechen[0].e,g0=steigt(da.find(q=>q.i==='da')),g1=steigt(da.find(q=>q.i!=='da'));nah(g1[0],-g0[0]);nah(g1[1],g0[1]);
  assert.equal([...d.dinge.values()].filter(x=>x.e==='raum').length,2);assert.equal(d.dinge.size,vor+r.neu.length);
  // Noch einmal gespiegelt, kommt nichts doppelt.
  const s=S.schritte(dinge(d).filter(x=>x.e==='wand'||x.e==='oeffnung'),ACHSE,{kopie:true,kennung:()=>'x'+(++nr),alle:dinge(d),nah:.6});assert.deepEqual(s.neu,[]);
});

test('An Ort und Stelle: zweimal gespiegelt ist wie vorher, an jeder Achse; alles bleibt verbunden',()=>{
  for(const w of [Math.PI/2,0,.3,-1.1]){const A={p:[430,-9000+4000],w},d=dok(HALB),vor=new Map([...d.dinge.values()].map(x=>[x.i,{...x}])),laeufe=()=>R.treppen(d,X,'b0').map(q=>{const t=T.rechne(q.e,3);return t.lauf.map(T.imPlan(t,q.m,q.w))})[0],l0=laeufe(),t0=blatt(d,'t1'),r=S.schritte(dinge(d),A);assert.equal(r.ohne,0);tu(d,r.ops);
    const raum=G.raeume(R.waende(d,X,'b0')).raeume;assert.equal(raum.length,2,'Achse '+w);const m=S.matrix(A),um=p=>R.zuPlan(X,S.an(m,R.zuPapier(X,p)));l0.forEach((p,i)=>nahP(laeufe()[i],um(p),.02,'Treppe'));t0.forEach((p,i)=>nahP(blatt(d,'t1')[i],um(p),.02,'Tür'));
    tu(d,S.schritte(dinge(d),A).ops,3);for(const [i,x] of vor){const y=d.dinge.get(i);for(const k of ['x','y','w','v'])if(typeof x[k]==='number')nah(y[k],x[k],.02,i+'.'+k);if(x.ax)x.ax.forEach((n,j)=>nah(y.ax[j],n,.02));if('d' in x)nah(Math.cos(y.d),Math.cos(x.d),1e-3);assert.equal(!!y.sp,!!x.sp);assert.equal(y.au,x.au)}}
  // Eine Öffnung ohne ihre Wand und eine Unterlage lassen sich nicht spiegeln; der Rest schon.
  const d=dok([...HALB,['+',{i:'u',a:'u',b:'b0',x:0,y:0,w:10,v:10}]]),r=S.schritte(['t1','u','r'].map(i=>d.dinge.get(i)),ACHSE);assert.equal(r.ohne,2);assert.equal(r.ops.length,1);
});

test('Striche, Schablonen und Text: Striche liegen gespiegelt, eine Schablone zeigt die andere Hand, Text bleibt lesbar',()=>{
  const p=[[0,0,.5,0],[10,0,.5,0],[10,5,.5,0]],s0={i:'s',a:'s',b:'b0',w:'feder',c:'#000000',g:.5,p:K.packe(p,8)},A={p:[20,0],w:Math.PI/2},g=S.gespiegelt(s0,A);K.punkteVon({...s0,...g}).forEach((q,i)=>nahP(q,[40-p[i][0],p[i][1]]));nahP(K.punkteVon({...s0,...g,...S.gespiegelt({...s0,...g},A)})[2],[10,5]);
  const k=S.gespiegelt({a:'k',x:2,y:3,w:8,v:4,d:0,k:'x'},A);assert.equal(k.s,1);nah(k.x+4,40-6);nah(k.y,3);nah(Math.cos(k.d),1,1e-6);const q=S.gespiegelt({a:'k',x:2,y:3,w:8,v:4,d:0,k:'x'},{p:[0,20],w:0});assert.equal(q.s,1);nah(Math.cos(q.d),-1,1e-6,'an der Waagrechten: andere Hand und auf dem Kopf');
  const t={a:'t',x:2,y:3,g:4,t:'Bad'},b=K.ausmass(t),z=S.gespiegelt(t,A),c=K.ausmass({...t,...z});nah((b[0]+b[2])/2+(c[0]+c[2])/2,40);nah(c[2]-c[0],b[2]-b[0]);
  // Ein quadratisches Haus: Der First bleibt, wo er gespiegelt hingehört, an jeder Achse.
  for(const dr of [null,'b'])for(const w of [Math.PI/2,0]){const x={a:'e',e:'dach',pl:[0,0,90,0,90,90,0,90],df:'sattel',dn:35,ue:0,dr},A2={p:[45,45],w},y={...x,...S.gespiegelt(x,A2)},first=q=>{const l=[];for(let i=0;i<8;i+=2)l.push([q.pl[i],-q.pl[i+1]]);const f=D.rechne({form:'sattel',n:35,ue:0,first:q.dr},l).linien.find(e=>e.art==='first');return Math.abs(f.b[0]-f.a[0])>1};assert.equal(first(y),first(x),dr+' '+w)}
});

// ---------- Füllen ----------
function bild(w,h){const data=new Uint8ClampedArray(w*h*4).fill(255),o={width:w,height:h,data,linie(a,b,d=3){const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*2);for(let i=0;i<=n;i++)for(let u=-d/2;u<=d/2;u+=.5)for(let v=-d/2;v<=d/2;v+=.5){const x=Math.round(a[0]+(b[0]-a[0])*i/n+u),y=Math.round(a[1]+(b[1]-a[1])*i/n+v);if(x>=0&&y>=0&&x<w&&y<h){const p=(y*w+x)*4;data[p]=data[p+1]=data[p+2]=27}}return o},zug(l,d){for(let i=0;i+1<l.length;i++)o.linie(l[i],l[i+1],d);return o}};return o}
const inh=l=>Math.abs(l.reduce((s,p,i)=>{const q=l[(i+1)%l.length];return s+p[0]*q[1]-q[0]*p[1]},0)/2);

test('Füllen reicht bis an die Linien, auch in die Ecken, mit wenigen Punkten; ein Ring behält sein Loch, ein Buchstabe bekommt keines',()=>{
  const r=F.fuelle(bild(800,600).zug([[100,100],[600,103],[596,400],[102,398],[100,100]]),[300,250]);nah(inh(r.umriss),inh([[100,100],[600,103],[596,400],[102,398]]),1100);assert.ok(r.umriss.length<14,'wenige Punkte: '+r.umriss.length);assert.equal(r.loecher.length,0);for(const e of [[100,100],[600,103],[596,400],[102,398]])assert.ok(r.umriss.some(p=>Math.hypot(p[0]-e[0],p[1]-e[1])<3),'bis in die Ecke '+e);nah(r.n,inh([[100,100],[600,103],[596,400],[102,398]]),700,'gemessen bis zur Mitte der Linien');const dick=F.fuelle(bild(800,600).zug([[100,100],[600,100],[600,400],[100,400],[100,100]],31),[300,250]);nah(dick.n,469*269,900,'eine voll gezeichnete Wand gehört nicht dazu');
  const wand=bild(800,600).zug([[100,100],[600,100],[600,400],[100,400],[100,100]]).zug([[118,118],[582,118],[582,382],[118,382],[118,118]]),q=F.fuelle(wand,[109,250]);assert.equal(q.loecher.length,1);nah(inh(q.umriss)-inh(q.loecher[0]),500*300-464*264,1600);assert.ok(Math.sign(q.umriss.reduce((s,p,i,l)=>{const z=l[(i+1)%l.length];return s+p[0]*z[1]-z[0]*p[1]},0))!==Math.sign(q.loecher[0].reduce((s,p,i,l)=>{const z=l[(i+1)%l.length];return s+p[0]*z[1]-z[0]*p[1]},0)),'das Loch läuft andersherum, sonst füllt es sich mit');
  const o=bild(800,600).zug([[100,100],[600,100],[600,400],[100,400],[100,100]]);for(let w=0;w<6.3;w+=.05)o.linie([300+9*Math.cos(w),250+12*Math.sin(w)],[300+9*Math.cos(w+.05),250+12*Math.sin(w+.05)]);assert.equal(F.fuelle(o,[200,200]).loecher.length,0);
  assert.ok(F.fuelle(bild(800,600).zug([[100,100],[600,100]]).zug([[100,112],[600,112]]).zug([[100,100],[100,112]]).zug([[600,100],[600,112]]),[300,106]).umriss,'auch eine schmale Wand');
});

test('Eine kleine Lücke gilt als geschlossen; eine große nennt ihre Stelle, und auf Wunsch wird genau dort geteilt',()=>{
  assert.ok(F.fuelle(bild(800,600).zug([[100,107],[100,400],[600,400],[600,100],[100,100]]),[300,250],{weit:8}).umriss,'fünf Bildpunkte sind keine Lücke');const offen=bild(800,600).zug([[100,150],[100,400],[600,400],[600,100],[100,100]]),r=F.fuelle(offen,[300,250]);assert.ok(r.offen);nahP(r.offen.p,[100,125],14,'die Lücke');nah(r.offen.weit,47,6);const z=F.fuelle(offen,[300,250],{weit:r.offen.weit+4});nah(inh(z.umriss),500*300,1800);
  assert.ok(F.fuelle(offen,[720,500]).offen.weit>60,'draußen ist nirgends eine Lücke zu nennen');assert.equal(F.fuelle(offen,[-4,20]),null);
  // Zwei Räume und eine Türöffnung: ohne Weiteres beide, mit der Türbreite nur der eine
  const zwei=bild(1000,600).zug([[100,100],[900,100],[900,500],[100,500],[100,100]]).zug([[500,100],[500,250]]).zug([[500,320],[500,500]]);nah(inh(F.fuelle(zwei,[300,300]).umriss),800*400,2600);const e=F.fuelle(zwei,[300,300],{weit:76});nah(inh(e.umriss),400*400,1500);assert.ok(Math.max(...e.umriss.map(p=>p[0]))<512,'in der Öffnung ist Schluss');
  const dunkel=bild(800,600).zug([[100,100],[600,100],[600,400],[100,400],[100,100]]);for(let i=0;i<dunkel.data.length;i+=4)for(let k=0;k<3;k++)dunkel.data[i+k]=255-dunkel.data[i+k];nah(inh(F.fuelle(dunkel,[300,250]).umriss),500*300,1300,'auch auf schwarzem Papier');
});

test('Eine Fläche mit Loch: getroffen wird nur, was gefüllt ist; beim Verschieben und Vergrößern gehen Loch, Schraffur und Größe mit; die Zahl steht nie im Leeren',()=>{
  const ring=(a,b,c,d,um=false)=>{const l=[[a,b],[c,b],[c,d],[a,d]];return um?l.reverse():l},x={i:'f',a:'f',b:'b0',c:'#000000',o:1,mu:'s',ab:1.5,fl:4000,p:K.packe(ring(0,0,100,60),8),lo:[K.packe(ring(10,10,90,50,true),8)]};assert.equal(K.getroffen(x,[5,30],0),true);assert.equal(K.getroffen(x,[50,30],0),false);
  const y={...x,...K.versetzt(x,[2,0,0,2,10,0])};assert.equal(K.getroffen(y,[110,60],0),false);assert.equal(K.getroffen(y,[20,60],0),true);nah(y.ab,3);nah(y.fl,16000);
  const m=K.mitteIn(ring(0,0,100,60),[ring(10,10,90,50)]);assert.ok(!G.innen(m,ring(10,10,90,50))&&G.innen(m,ring(0,0,100,60)),'nicht im Hof: '+m);const l=[[0,0],[100,0],[100,20],[20,20],[20,100],[0,100]],q=K.mitteIn(l);assert.ok(G.innen(q,l));assert.deepEqual(K.mitteIn(ring(0,0,100,60)).map(Math.round),[50,30]);
});
