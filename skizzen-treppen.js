/* TBA Office · Skizzenbuch, die Treppe (24.12.2026, Claude): rechnet aus Form, Laufbreite und Geschosshöhe die Stufen. Die Zahl der Steigungen kommt aus
   der Höhe, der Auftritt aus dem Schrittmaß (zwei Steigungen und ein Auftritt sind 63 cm); beides lässt sich festlegen. Vier Formen: gerade, L, U und
   Spindel; L und U mit Podest oder gewendelt. Ein gerader Lauf bekommt nach 18 Steigungen ein Podest.
   Örtlich in Metern: x nach rechts, y in Laufrichtung, der Antritt unten bei y = 0; imPlan() stellt sie in den Grundriss (x nach Osten, y nach
   Norden). Ohne DOM: window.TBA_SKIZZE_TREPPEN, in Node module.exports (Tests). */
(function(root){
'use strict';
const klemme=(n,a,b)=>Math.max(a,Math.min(b,n)),FORMEN=[['g','Gerade'],['l','L-Form'],['u','U-Form'],['s','Spindel']],AUGE=.1,SPINDEL=.1,HOECHSTENS=18;
const kasten=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
// Steigungen und Auftritt, wie sie sich aus der Höhe ergeben, wenn niemand sie festlegt
function mass(hoehe,{n=0,a=0}={}){const H=klemme(hoehe||3,.4,12),k=n>1?klemme(Math.round(n),2,60):Math.max(2,Math.round(H/.175)),s=H/k,t=a>0?klemme(a,.1,.6):klemme(Math.round((.63-2*s)*200)/200,.21,.34);return {n:k,s,a:t,schritt:2*s+t}}
// Ein Viertel im Eck in drei Stufen, vom Winkel w0 an um den inneren Punkt; das Eck ist ein Quadrat der Seite b
function wendel(m,b,w0,vz){
  const strahl=w=>{const c=Math.cos(w),q=Math.sin(w),k=b/Math.max(Math.abs(c),Math.abs(q));return [m[0]+c*k,m[1]+q*k]},o=[];
  for(let i=0;i<3;i++){const u=w0+vz*i*Math.PI/6,v=w0+vz*(i+1)*Math.PI/6,p=[m,strahl(u)];if(i===1)p.push([m[0]+Math.sign(Math.cos((u+v)/2))*b,m[1]+Math.sign(Math.sin((u+v)/2))*b]);p.push(strahl(v));o.push(p)}return o;
}
/* e: {form 'g'|'l'|'u'|'s', lb Laufbreite, n, a, sp gespiegelt, ws gewendelt}; hoehe: von Boden zu Boden.
   → {n,s,a,schritt,breit,tief,stufen:[{p,z,podest?}],lauf,umriss} */
function rechne(e,hoehe){
  const q=mass(hoehe,e),{n,s,a}=q,b=klemme(e.lb||1,.5,4),form=FORMEN.some(f=>f[0]===e.form)?e.form:'g',st=[],lauf=[];let breit=b,tief,um=null;const stufe=(p,i,mehr={})=>st.push({p,z:i*s,...mehr});
  if(form==='g'){
    const teile=[];let rest=n;const l=Math.ceil(n/HOECHSTENS);for(let i=0;i<l;i++){const k=Math.ceil(rest/(l-i));teile.push(k);rest-=k}
    let y=0,i=0;teile.forEach((k,j)=>{for(let m=1;m<k;m++){stufe(kasten(0,y,b,y+a),++i);y+=a}i++;if(j<teile.length-1){stufe(kasten(0,y,b,y+b),i,{podest:true});y+=b}});tief=y;lauf.push([b/2,0],[b/2,tief]);
  }else if(form==='l'){
    const w=e.ws&&n>6?3:0,frei=n-1-(w||1),t1=Math.ceil(frei/2),t2=frei-t1,L=t1*a;for(let i=1;i<=t1;i++)stufe(kasten(0,(i-1)*a,b,i*a),i);
    if(w)wendel([b,L],b,Math.PI,-1).forEach((p,i)=>stufe(p,t1+1+i));else stufe(kasten(0,L,b,L+b),t1+1,{podest:true});const k=t1+(w||1);for(let i=1;i<=t2;i++)stufe(kasten(b+(i-1)*a,L,b+i*a,L+b),k+i);
    breit=b+t2*a;tief=L+b;lauf.push([b/2,0],[b/2,L+b/2],[breit,L+b/2]);um=[[0,0],[b,0],[b,L],[breit,L],[breit,tief],[0,tief]];
  }else if(form==='u'){
    const w=e.ws&&n>9?6:0,frei=n-1-(w||1),t1=Math.ceil(frei/2),t2=frei-t1,L=t1*a,r=b+AUGE;for(let i=1;i<=t1;i++)stufe(kasten(0,(i-1)*a,b,i*a),i);
    if(w){wendel([b,L],b,Math.PI,-1).forEach((p,i)=>{if(i===2)p.push([b+AUGE,L+b],[b+AUGE,L]);stufe(p,t1+1+i)});wendel([r,L],b,Math.PI/2,-1).forEach((p,i)=>stufe(p,t1+4+i))}else stufe(kasten(0,L,r+b,L+b),t1+1,{podest:true});
    const k=t1+(w||1);for(let i=1;i<=t2;i++)stufe(kasten(r,L-i*a,r+b,L-(i-1)*a),k+i);breit=r+b;tief=L+b;lauf.push([b/2,0],[b/2,L+b/2],[r+b/2,L+b/2],[r+b/2,L-t2*a]);
  }else{
    const R=b+SPINDEL,je=klemme(a/(SPINDEL+b*.6),Math.PI/9,Math.PI/6),w0=-Math.PI/2,strahl=(w,r)=>[R+Math.cos(w)*r,R+Math.sin(w)*r];const fein=Math.ceil(je/(Math.PI/24));for(let i=1;i<n;i++){const u=w0-(i-1)*je;stufe([strahl(u,SPINDEL),...Array.from({length:fein+1},(_,k)=>strahl(u-je*k/fein,R)),strahl(u-je,SPINDEL)],i)}
    breit=tief=2*R;for(let i=0;i<=n-1;i++)lauf.push(strahl(w0-i*je,SPINDEL+b*.5));um=Array.from({length:32},(_,i)=>strahl(i/32*2*Math.PI,R));
  }
  const d=e.sp?p=>[breit-p[0],p[1]]:p=>p,dreh=l=>e.sp?l.map(d).reverse():l.map(d);
  return {...q,form,b,breit,tief,stufen:st.map(x=>({...x,p:dreh(x.p)})),lauf:lauf.map(d),umriss:dreh(um||kasten(0,0,breit,tief)),rund:form==='s'?{m:[breit/2,tief/2],r:SPINDEL}:null};
}
// Aus dem Örtlichen in den Grundriss: m die Mitte des Kastens, w die Drehung im Bogenmaß
const imPlan=(t,m,w)=>{const c=Math.cos(w),q=Math.sin(w);return p=>{const x=p[0]-t.breit/2,y=p[1]-t.tief/2;return [m[0]+x*c-y*q,m[1]+x*q+y*c]}};
// Die Mitte des Kastens, wenn der Antritt (die Mitte der ersten Stufenkante) bei a liegt
const mitteVon=(t,w,a)=>{const x=t.lauf[0][0]-t.breit/2,y=t.lauf[0][1]-t.tief/2,c=Math.cos(w),q=Math.sin(w);return [a[0]-x*c+y*q,a[1]-x*q-y*c]};
/* Die Hand: von a (Antritt, Mitte des ersten Laufs) in Richtung b. Beim geraden Lauf sagt die Länge des Zugs den Auftritt, solange er begehbar bleibt.
   → {e, m (Mitte), w, t} */
function vonHand(e,hoehe,a,b,{richtungen=[],fein=false}={}){
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]);let w=l>.3?Math.atan2(b[1]-a[1],b[0]-a[0])-Math.PI/2:0;
  if(!fein){const v=[...richtungen,0].flatMap(r=>[0,1,2,3].map(i=>r+i*Math.PI/2)).map(r=>[Math.abs(Math.atan2(Math.sin(w-r),Math.cos(w-r))),r]).sort((x,y)=>x[0]-y[0])[0];if(v&&(v[0]<.35||l<=.3))w=v[1]}
  let neu={...e};if((e.form||'g')==='g'&&l>1.5){const q=mass(hoehe,e);if(q.n<=HOECHSTENS){const t=l/(q.n-1);if(t>=.205&&t<=.345)neu.a=Math.round(t*200)/200}}
  const t=rechne(neu,hoehe);return {e:neu,t,w,m:mitteVon(t,w,a)};
}
/* Nahe an einer Wand legt sie sich an: seitlich, und mit dem Ende. waende: [{a,b,s}] → die neue Mitte */
function angelegt(t,m,w,waende,weit=.35){
  const u=[Math.cos(w),Math.sin(w)],n=[-u[1],u[0]],o=[...m];
  for(const [r,h] of [[u,t.breit/2],[n,t.tief/2]]){let best=null;for(const x of waende){const l=Math.hypot(x.b[0]-x.a[0],x.b[1]-x.a[1])||1,v=[(x.b[0]-x.a[0])/l,(x.b[1]-x.a[1])/l];if(Math.abs(v[0]*r[0]+v[1]*r[1])>.02)continue;
      // Liegt die Wand überhaupt neben ihr?
      const q=[r[1],-r[0]],a0=(x.a[0]-o[0])*q[0]+(x.a[1]-o[1])*q[1],a1=(x.b[0]-o[0])*q[0]+(x.b[1]-o[1])*q[1],h2=r===u?t.tief/2:t.breit/2;if(Math.min(a0,a1)>h2-.1||Math.max(a0,a1)<-h2+.1)continue;
      const d=(x.a[0]-o[0])*r[0]+(x.a[1]-o[1])*r[1];for(const z of [1,-1]){const um=d-z*(x.s/2)-z*h;if(Math.abs(um)<weit&&(best===null||Math.abs(um)<Math.abs(best)))best=um}}
    if(best!==null){o[0]+=r[0]*best;o[1]+=r[1]*best}}
  return o;
}
/* Fürs Modell: je Stufe ein Block, Podeste als Platte. ziel(i, tri, kanten) nimmt Dreiecke und Kanten; plan: aus imPlan */
const zahl=(n,k=1)=>n.toLocaleString('de-DE',{minimumFractionDigits:k,maximumFractionDigits:k}).replace(/,0$/,'');
const beschrieben=t=>t.n+' Stg. '+zahl(t.s*100)+'/'+zahl(t.a*100);
// Bequem geht, wer zwischen 59 und 65 cm Schrittmaß hat und keine Stufe über 20 cm steigt.
const bequem=t=>t.schritt>=.59&&t.schritt<=.651&&t.s<=.2;

const api=Object.freeze({FORMEN,mass,rechne,imPlan,mitteVon,vonHand,angelegt,beschrieben,bequem});root.TBA_SKIZZE_TREPPEN=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
