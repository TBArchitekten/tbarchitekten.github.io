/* TBA Office · Umrisse mit schrägen Seiten (24.12.2026, Claude): Ein Baukörper, der kein Rechteck ist, trägt seinen Umriss selbst: um [[x,y],…] in
   Metern um die Mitte seines Kastens, ungedreht, gegen den Uhrzeiger; l und b sind der Kasten. Er hat ein Flachdach. Gebraucht vom Skizzenbuch
   (skizzen-raum.js, skizzen-bauen.js) und von der Machbarkeit (machbarkeit-kern.js). Nur Rechnen: window.TBA_UMRISS, in Node module.exports. */
(function(root){
'use strict';
const abst=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]),r3=n=>Math.round(n*1000)/1000;
const vz=p=>{let a=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];a+=p[i][0]*q[1]-q[0]*p[i][1]}return a/2},flaeche=p=>Math.abs(vz(p)),umfang=p=>p.reduce((s,a,i)=>s+abst(a,p[(i+1)%p.length]),0);
// Wo die Gerade durch a in Richtung u die durch b in Richtung v trifft; laufen sie fast gleich (unter 3 Grad), null
function treffen(a,u,b,v){const k=u[0]*v[1]-u[1]*v[0];if(Math.abs(k)<.052*Math.hypot(...u)*Math.hypot(...v))return null;const t=((b[0]-a[0])*v[1]-(b[1]-a[1])*v[0])/k;return [a[0]+u[0]*t,a[1]+u[1]*t]}
const kreuzt=(a,b,c,d)=>{const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0};
/* Ein Umriss, mit dem sich rechnen lässt: drei bis 24 Ecken, keine Seite unter 30 cm, nichts überschlägt sich. */
function geht(p){
  const n=p?.length;if(!(n>2&&n<=24)||!p.every(q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite))||flaeche(p)<4)return false;
  for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%n];if(abst(a,b)<.3)return false;for(let j=i+2;j<n;j++)if(!(i===0&&j===n-1)&&kreuzt(a,b,p[j],p[(j+1)%n]))return false}return true;
}
// Eine Seite: Anfang, Ende, Länge, Richtung und die Normale nach außen
const seite=(p,i)=>{const a=p[i],b=p[(i+1)%p.length],l=abst(a,b)||1;return {a,b,l,u:[(b[0]-a[0])/l,(b[1]-a[1])/l],n:[(b[1]-a[1])/l,-(b[0]-a[0])/l]}};
/* Eine Seite nach außen (d > 0) oder innen setzen: Die Nachbarn behalten ihre Richtung und werden länger oder kürzer. null, wenn es nicht geht. */
function versetze(p,i,d){
  const n=p.length,w=seite(p,i),A=[w.a[0]+w.n[0]*d,w.a[1]+w.n[1]*d],B=[w.b[0]+w.n[0]*d,w.b[1]+w.n[1]*d],vor=seite(p,(i+n-1)%n),nach=seite(p,(i+1)%n),neu=p.map(q=>[...q]);
  neu[i]=treffen(vor.a,vor.u,A,w.u)||A;neu[(i+1)%n]=treffen(nach.a,nach.u,A,w.u)||B;const s=[(i+n-1)%n,i,(i+1)%n].every(k=>{const x=seite(p,k),y=seite(neu,k);return x.u[0]*y.u[0]+x.u[1]*y.u[1]>.9});return s&&geht(neu)&&vz(neu)>0?neu:null;
}
// Eine Ecke woandershin
function ecke(p,i,q){const neu=p.map((a,k)=>k===i?[q[0],q[1]]:[...a]);return geht(neu)&&vz(neu)>0?neu:null}
// Alle Seiten um d nach außen
function wachse(p,d){const n=p.length;return p.map((a,i)=>{const v=seite(p,(i+n-1)%n),w=seite(p,i),P=[a[0]+v.n[0]*d,a[1]+v.n[1]*d],Q=[a[0]+w.n[0]*d,a[1]+w.n[1]*d];return treffen(P,v.u,Q,w.u)||Q})}
/* Der Kasten um einen Umriss: → {m Mitte, l, b, um um diese Mitte} */
function kasten(p){const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),m=[(x0+x1)/2,(y0+y1)/2];return {m,l:r3(x1-x0),b:r3(y1-y0),um:p.map(q=>[r3(q[0]-m[0]),r3(q[1]-m[1])])}}
// Vier Ecken im rechten Winkel zum Netz: Dann ist es wieder ein Rechteck.
const rechteckig=p=>p.length===4&&p.every((a,i)=>{const b=p[(i+1)%4];return Math.abs(a[0]-b[0])<.011||Math.abs(a[1]-b[1])<.011});
// Wo sein Name steht: weit weg von jeder Seite, bei einem Hof also im Flügel und nicht im Leeren
const zurSeite=(q,a,b)=>{const l=(b[0]-a[0])**2+(b[1]-a[1])**2,t=l?Math.max(0,Math.min(1,((q[0]-a[0])*(b[0]-a[0])+(q[1]-a[1])*(b[1]-a[1]))/l)):0;return Math.hypot(q[0]-a[0]-t*(b[0]-a[0]),q[1]-a[1]-t*(b[1]-a[1]))},drin=(q,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [x1,y1]=p[i],[x2,y2]=p[j];if((y1>q[1])!==(y2>q[1])&&q[0]<(x2-x1)*(q[1]-y1)/(y2-y1)+x1)c=!c}return c};
function innerst(p){const k=kasten(p);let m=k.m,b=k.l,h=k.b,best=null;for(let r=0;r<3;r++){for(let i=0;i<=16;i++)for(let j=0;j<=16;j++){const q=[m[0]+(i/16-.5)*b,m[1]+(j/16-.5)*h];if(!drin(q,p))continue;const w=Math.min(...p.map((a,n)=>zurSeite(q,a,p[(n+1)%p.length])))-abst(q,k.m)*.01;if(!best||w>best.w+1e-9)best={w,q}}if(!best)return k.m;m=best.q;b/=5;h/=5}return best.q}
const rechteck=(l,b)=>[[-l/2,-b/2],[l/2,-b/2],[l/2,b/2],[-l/2,b/2]];
/* Ein Körper {x,y,l,b,um,…} mit neuem Umriss (um die alte Mitte): Kasten und Mitte ziehen nach. w: seine Drehung im Bogenmaß */
function mit(h,p,w=0){const k=kasten(p),c=Math.cos(w),e=Math.sin(w);return {...h,x:h.x+k.m[0]*c-k.m[1]*e,y:h.y+k.m[0]*e+k.m[1]*c,l:k.l,b:k.b,um:k.um}}
const api={abst,vz,flaeche,umfang,treffen,kreuzt,geht,seite,versetze,ecke,wachse,kasten,innerst,rechteckig,rechteck,mit};
root.TBA_UMRISS=Object.freeze(api);if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
