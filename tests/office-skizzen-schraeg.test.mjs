// Baukörper mit schrägen Seiten im Skizzenbuch: erkennen, was die Hand meint, und vom Papier zum Haus (24.12.2026, Claude)
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),K=require('../skizzen-kern.js'),M=require('../machbarkeit-kern.js'),R=require('../skizzen-raum.js'),U=require('../umriss.js'),SP=require('../skizzen-spiegel.js');
const nah=(a,b,t,was)=>assert.ok(Math.abs(a-b)<=t,(was||'')+' '+a+' statt '+b);
// Ein keilförmiges Grundstück: Die Baugrenze im Osten läuft schräg.
const F=(id,art,p,o={})=>({id,art,name:'',von:'gezeichnet',p,...o}),kasten=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],GRENZE=[[28.7,5],[23,29]];
const st=M.normal({...M.LEER(),grundlage:{land:'BW',nord:0,breite:48.1,blick:180,gelaende:0},flaechen:[F('g1','grundstueck',[[0,0],[34,0],[26,34],[0,34]],{name:'101'}),F('b1','baufenster',[[5,5],...GRENZE,[5,29]],{name:'BF 1'})]});
const {feld,regeln}=M.feldAus(st),r={M,feld,regeln,vorgaben:M.vorgabenAus(st,feld,regeln)},netz=R.netzAus(feld),lage={...R.lageAus({id:'x',titel:'Haus am Hang',state:st}),i:'lage',b:'b0',x:20,y:20,d:0},mm=p=>R.zuPapier(lage,p),plan=l=>l.map(q=>R.zuPlan(lage,q));
let saat=1;const zuf=()=>{saat=(saat*1103515245+12345)%2147483648;return saat/2147483648},streu=()=>zuf()+zuf()+zuf()-1.5;
function hand(ecken,{welle=.6,ueber=0,luecke=0}={}){
  const l=[...ecken,ecken[0]].map(p=>[p[0]+streu()*welle*1.2,p[1]+streu()*welle*1.2]);{const a=l.at(-2),b=l.at(-1),d=Math.hypot(b[0]-a[0],b[1]-a[1]),t=(d+ueber-luecke)/d;l[l.length-1]=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
  const o=[],ph=zuf()*9;for(let i=0;i+1<l.length;i++){const a=l[i],b=l[i+1],d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(2,Math.round(d/1.2)),nx=-(b[1]-a[1])/d,ny=(b[0]-a[0])/d,am=welle*(.4+zuf()),f=.03+zuf()*.05;for(let k=i?1:0;k<=n;k++){const t=k/n,w=Math.sin(ph+t*d*f*6.28)*am*Math.sin(Math.PI*t);o.push([a[0]+(b[0]-a[0])*t+nx*w,a[1]+(b[1]-a[1])*t+ny*w,.5,0])}}
  for(let q=0;q<2;q++)for(let i=1;i+1<o.length;i++){o[i][0]=(o[i-1][0]+2*o[i][0]+o[i+1][0])/4;o[i][1]=(o[i-1][1]+2*o[i][1]+o[i+1][1])/4}return o;
}
const male=(p,i,n=R.LEER)=>{const k=i%p.length;let e=[...p.slice(k),...p.slice(0,k)];if(i%2)e.reverse();return R.gemeint(plan(hand(e.map(mm),{ueber:zuf()*4,luecke:i%3?0:zuf()*5})),n)};
const FORMEN={Trapez:[[7,8],[20,8],[17,20],[7,20]],Parallelogramm:[[7,8],[19,8],[22,18],[10,18]],Keil:[[6,6],[21,6],[21,14],[6,20]],'Winkel mit schräger Stirn':[[6,6],[22,6],[22,12],[14,12],[11,20],[6,20]],'gekappte Ecke':[[6,6],[20,6],[20,14],[15,19],[6,19]],Fünfeck:[[8,7],[18,7],[21,15],[13,21],[5,15]],Dreieck:[[6,6],[22,6],[6,22]]};

test('Die Hand zeichnet schräg: Jede Form behält ihre Ecken und ihre Fläche, gleich wo der Strich beginnt und in welche Richtung er läuft',()=>{
  for(const [name,p] of Object.entries(FORMEN))for(let i=0;i<40;i++){
    saat=1+i*97;const g=male(p,i),t=g?.teile[0];assert.ok(t?.um,name+' '+i+': kein schräger Umriss');assert.equal(g.teile.length,1);assert.equal(t.um.length,p.length,name+' '+i+': Ecken');nah(U.flaeche(t.um)/U.flaeche(p),1,.11,name+' '+i);assert.ok(U.vz(t.um)>0,'gegen den Uhrzeiger');
    const w=R.umrissVon({...t,w:g.w});for(const q of p)assert.ok(Math.min(...w.map(a=>Math.hypot(a[0]-q[0],a[1]-q[1])))<1.1,name+' '+i+': Ecke '+q);
  }
});

test('Was ungefähr gerade ist, bleibt rechtwinklig: 400 Rechtecke und Winkel, keiner wird schräg; zehn Grad daneben zählt noch als gerade',()=>{
  for(const w of [0,.2,.5,.9])for(let i=0;i<80;i++){saat=5000+i*31;const l=6+zuf()*18,b=6+zuf()*10,g=male(R.dreh(kasten(15-l/2,15-b/2,15+l/2,15+b/2),w,[15,15]),i);assert.ok(g&&!g.teile[0].um,'Rechteck '+i)}
  for(let i=0;i<80;i++){saat=9000+i*31;const g=male([[6,6],[22,6],[22,14],[13,14],[13,22],[6,22]],i);assert.ok(g&&g.teile.every(t=>!t.um),'Winkel '+i)}
  saat=3;assert.equal(male([[7,8],[20,8],[18.2,19],[7,19]],0)?.teile[0].um,undefined);
});

test('Rundes ist kein Haus: Kreis und Oval nie, eine gewellte Baumkrone fast nie',()=>{
  const form=(i,k)=>{saat=40+i*7;const rr=3+zuf()*6,aus=[1,1.6,2.2][i%3],m=6+Math.floor(zuf()*6),ph=zuf()*6,w=zuf()*3;return Array.from({length:90},(_,j)=>{const a=j/89*6.4,q=rr*(1+k*Math.sin(a*m+ph)),x=q*aus*Math.cos(a),y=q*Math.sin(a);return [16+x*Math.cos(w)-y*Math.sin(w),16+x*Math.sin(w)+y*Math.cos(w)]})};
  for(let i=0;i<300;i++)assert.equal(R.vieleck(form(i,0),R.LEER),null,'rund '+i);let n=0;for(let i=0;i<300;i++)if(R.vieleck(form(i,.09),R.LEER))n++;assert.ok(n<=9,'Kronen, die ein Haus wurden: '+n);
});

test('Entlang einer schrägen Baugrenze liegt die Wand genau auf ihr; die übrigen Seiten bleiben an ihren Baugrenzen',()=>{
  const d=[GRENZE[1][0]-GRENZE[0][0],GRENZE[1][1]-GRENZE[0][1]],l=Math.hypot(...d),weg=q=>Math.abs((q[0]-GRENZE[0][0])*d[1]-(q[1]-GRENZE[0][1])*d[0])/l;
  for(let i=0;i<30;i++){saat=700+i*13;const g=male([[12,5.3],[28.2,5.2],[25.4,17],[12,17]],i,netz),t=g.teile[0];assert.ok(t.um,'schräg '+i);assert.equal(g.w%(Math.PI/2),0);const w=R.umrissVon({...t,w:g.w});assert.equal(w.length,4);const auf=w.filter(q=>weg(q)<.01);assert.equal(auf.length,2,'zwei Ecken auf der Baugrenze: '+w.map(q=>weg(q).toFixed(2)));nah(Math.min(...w.map(q=>q[1])),5,.01,'die untere Baugrenze');
    const h=R.haus({...t,w:g.w},{i:'h1',dach:'sattel',g:2},r);assert.equal(h.dach.form,'flach');assert.equal(M.pruefe([h],feld,regeln).find(q=>q.art==='baufenster').gut,true)}
});

test('Vom Papier zum Haus und zurück: Umriss, Kasten und Drehung bleiben, auch auf einem gedrehten Lageplan; größer ziehen streckt ihn mit',()=>{
  const um=[[-7,-5],[7,-5],[3,5],[-7,5]];
  for(const d of [0,.4])for(const w of [0,.7,-2.5]){const x={...lage,d},t={x:14,y:15,l:14,b:10,um},e=R.ding(x,t,w,{t:'A',g:2}),z=R.mass(x,e);nah(z.x,14,.01);nah(z.y,15,.01);nah(Math.cos(z.w),Math.cos(w),1e-3);nah(Math.sin(z.w),Math.sin(w),1e-3);z.um.forEach((q,i)=>{nah(q[0],um[i][0],.002);nah(q[1],um[i][1],.002)});
    // Die Ecken auf dem Papier sind die Ecken im Plan
    const p=K.eckenVon(e).map(q=>R.zuPlan(x,q)),soll=R.umrissVon({...t,w});p.forEach((q,i)=>{nah(q[0],soll[i][0],.01);nah(q[1],soll[i][1],.01)});
    const h=R.haus(z,{i:'h',g:2},r);M.ecken(h).forEach((q,i)=>{nah(q[0],soll[i][0],.03,'Haus in der Studie');nah(q[1],soll[i][1],.03)})}
  const e=R.ding(lage,{x:14,y:15,l:14,b:10,um},0),z=R.mass(lage,{...e,w:e.w*2});nah(z.um[1][0],14,.01);nah(z.um[1][1],-5,.01);
  assert.equal(R.inhaltVon({l:14,b:10,um}),120);assert.equal(R.vorschlag({x:14,y:15,l:14,b:10,w:0,um},r,{dach:'sattel'}).dach,'flach');
});

test('Antippen, spiegeln, berühren, anlegen',()=>{
  const um=[[-7,-5],[7,-5],[3,5],[-7,5]],e={i:'h1',b:'b0',...R.ding(lage,{x:14,y:15,l:14,b:10,um},0,{t:'A',g:2})};
  assert.equal(K.getroffen(e,mm([12,15]),0),true);assert.equal(K.getroffen(e,mm([20.5,19.5]),0),false,'im Kasten, aber neben dem Haus');assert.equal(K.getroffen(e,mm([18.3,17.5]),2),true,'dicht daneben, mit dem Finger');
  // Zweimal gespiegelt ist es wieder da, wo es war; einmal gespiegelt liegt jede Ecke gegenüber.
  const achse={p:mm([24,0]),w:Math.PI/2},s={...e,...SP.gespiegelt(e,achse)},a=K.eckenVon(e).map(q=>R.zuPlan(lage,q)),b=K.eckenVon(s).map(q=>R.zuPlan(lage,q));
  for(const q of a)assert.ok(b.some(z=>Math.hypot(z[0]-(48-q[0]),z[1]-q[1])<.01),'Ecke '+q);assert.ok(U.vz(R.mass(lage,s).um)>0);const z={...s,...SP.gespiegelt(s,achse)};K.eckenVon(z).forEach(q=>assert.ok(K.eckenVon(e).some(p=>Math.hypot(p[0]-q[0],p[1]-q[1])<.02)));
  // Zwei Häuser, die sich an der schrägen Wand berühren, sind ein Gebäude; mit einem Meter Abstand sind es zwei.
  const d=K.dokument({blaetter:[{id:'b0',name:'V'}]}),zwei=weg=>{const n=R.dreh([[1,0]],Math.atan2(4,10))[0],h2=R.ding(lage,{x:14+10+n[0]*weg,y:15+n[1]*weg,l:14,b:10,um:[[-3,-5],[7,-5],[7,5],[-7,5]]},0,{t:'B',g:2});const q={...d,dinge:new Map([[lage.i,lage],['h1',e],['h2',{i:'h2',b:'b0',...h2}]])};return R.haeuser(q,lage,r,'b0').map(h=>!!h.gruppe)};
  assert.deepEqual(zwei(0),[true,true]);assert.deepEqual(zwei(1),[false,false]);
  // Eine schräge Wand legt sich beim Verschieben an die Baugrenze, die so läuft wie sie.
  const l=Math.hypot(5.7,24),u=[-5.7/l,24/l],rand=[[0,0],[10,0],[10+u[0]*10/u[1],10],[0,10]],k=U.kasten(rand),t={x:20,y:16,l:k.l,b:k.b,um:k.um,w:0},w0=R.umrissVon(t),n=[u[1],-u[0]],fehlt=(GRENZE[0][0]-w0[1][0])*n[0]+(GRENZE[0][1]-w0[1][1])*n[1],q={...t,x:t.x+n[0]*(fehlt-.4),y:t.y+n[1]*(fehlt-.4)},neu=R.angelegt(q,netz);
  nah(Math.hypot(neu.x-q.x,neu.y-q.y),.4,.01);assert.deepEqual(R.angelegt({...t,x:14.2,y:17},netz),{x:14.2,y:17},'weit weg bleibt, wo es ist');
});

test('«Als Baukörper» aus Strichen im eigenen Stil: ein Trapez aus einem Zug und aus vier Linien; ein Dreieck bleibt ein Zeichen',()=>{
  let nr=0;const strich=p=>({i:'s'+(++nr),a:'s',b:'b0',w:'feder',c:'#1b1c1e',g:.7,p:K.packe(p)}),T=FORMEN.Trapez;
  for(let i=0;i<20;i++){saat=300+i*13;const v=R.ausStrichen(lage,[strich(hand(T.map(mm)))],R.LEER);assert.equal(v.length,1);assert.equal(v[0].t.um?.length,4);
    const vier=T.map((p,k)=>{const q=T[(k+1)%4],n=Math.hypot(q[0]-p[0],q[1]-p[1]),u=[(q[0]-p[0])/n,(q[1]-p[1])/n],e=[[p[0]-u[0]*.8,p[1]-u[1]*.8],[q[0]+u[0]*.8,q[1]+u[1]*.8]].map(mm),o=[];for(let j=0;j<=24;j++)o.push([e[0][0]+(e[1][0]-e[0][0])*j/24+streu()*.12,e[0][1]+(e[1][1]-e[0][1])*j/24+streu()*.12,.5,0]);return strich(o)}),w=R.ausStrichen(lage,vier,R.LEER);assert.equal(w.length,1,'vier Linien '+i);assert.equal(w[0].t.um?.length,4);assert.equal(w[0].quelle.length,4)}
  assert.deepEqual(R.ausStrichen(lage,[strich(hand(FORMEN.Dreieck.map(mm)))],R.LEER),[]);
});
