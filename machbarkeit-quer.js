/* TBA Office · Querhäuser für die Machbarkeit (24.12.2026, Claude): ein Baukörper mit eigenem Giebel quer zum First, vor der Fassade (Querhaus) oder
   bündig mit ihr (Zwerchhaus). Nur Geometrie, ohne DOM: machbarkeit-kern.js rechnet damit Flächen, Abstandsflächen und Höhen, machbarkeit-bild.js
   zeichnet daraus Plan, Ansicht, DXF und IFC.
   q: {seite (Traufseite wie bei den Gauben), x (Mitte entlang der Wand, 0 in der Hausmitte), b (Breite), t (Meter vor der Fassade, 0 bündig),
   s (wie viel höher seine Traufe liegt als die des Hauses)}. Sein Dach hat die Neigung des Hauptdachs und läuft, bis es darauf trifft.
   window.TBA_MB_QUER, in Node module.exports (Tests). */
(function(root){
'use strict';
const RAD=Math.PI/180,EPS=1e-6,klemme=(n,a,b)=>Math.max(a,Math.min(b,n));
const traufseiten=h=>h.um||h.dach.form==='flach'||!(h.dach.neigung>5)?[]:h.dach.first==='l'?[0,2]:[1,3],lang=(h,i)=>i%2?h.b:h.l,halb=h=>(h.dach.first==='l'?h.b:h.l)/2;
const dreh=(h,x,y)=>{const c=Math.cos(h.dreh*RAD),s=Math.sin(h.dreh*RAD);return [h.x+x*c-y*s,h.y+x*s+y*c]};
// Ein Punkt am Haus: x entlang der Seite, u von der Wand nach innen, davor negativ; und zurück.
const punkt=(h,i,x,u)=>dreh(h,...(i===0?[x,-h.b/2+u]:i===2?[x,h.b/2-u]:i===1?[h.l/2-u,x]:[-h.l/2+u,x]));
const amHaus=(h,i,lx,ly)=>i===0?[lx,ly+h.b/2]:i===2?[lx,h.b/2-ly]:i===1?[ly,h.l/2-lx]:[ly,lx+h.l/2];
/* Seine Höhen: zv Traufe, zf First; ue und u1: wie weit hinter der Fassade Traufe und First auf das Hauptdach treffen. null, wenn es an dieses Haus
   nicht passt: keine Traufseite, höher als der First, über der Hausecke. */
function mass(h,q){
  if(!q||!traufseiten(h).includes(q.seite)||!(q.b>0))return null;
  const tan=Math.tan(h.dach.neigung*RAD),s=Math.max(0,q.s||0),t=Math.max(0,q.t||0),zv=h.traufe+s,ue=s/tan,u1=ue+q.b/2,ecke=lang(h,q.seite)/2;if(u1>halb(h)+EPS)return null;
  const walm=h.dach.form==='walm';if(Math.abs(q.x||0)+q.b/2>ecke-(walm?ue:0)+EPS||walm&&Math.abs(q.x||0)>ecke-u1+EPS)return null;
  return {tan,s,t,zv,zf:zv+q.b/2*tan,ue,u1};
}
/* So breit und so hoch, wie es unter den First passt, und nicht über die Ecke hinaus. Geht beides zusammen nicht, gibt nach, was nicht zuerst steht:
   zuerst 's' die Traufe, 'b' die Breite. null, wenn nichts übrig bleibt. */
function passend(h,q,zuerst='s'){
  if(!traufseiten(h).includes(q.seite))return null;const tan=Math.tan(h.dach.neigung*RAD),L=lang(h,q.seite),b0=Math.min(q.b,2*halb(h),L-.6),s=klemme(q.s||0,0,Math.max(0,(halb(h)-(zuerst==='b'?b0/2:.75))*tan)),b=Math.min(b0,2*(halb(h)-s/tan)),rand=b/2+(h.dach.form==='walm'?s/tan:.3),x=klemme(q.x||0,-Math.max(0,L/2-rand),Math.max(0,L/2-rand));
  const k={seite:q.seite,x:Math.round(x*100)/100,b:Math.floor(b*100+EPS)/100,t:Math.round(Math.max(0,q.t||0)*100)/100,s:Math.floor(s*100+EPS)/100};return k.b>=1.5&&mass(h,k)?k:null;
}
// Der Teil vor der Fassade im Plan, gegen den Uhrzeigersinn; null beim Zwerchhaus.
function grund(h,q){const m=mass(h,q);if(!m||m.t<.01)return null;const a=q.x-q.b/2,b=q.x+q.b/2,p=[[a,-m.t],[b,-m.t],[b,0],[a,0]].map(([x,u])=>punkt(h,q.seite,x,u));return q.seite<2?p:p.reverse()}
const grundflaeche=h=>(h.quer||[]).reduce((a,q)=>a+(mass(h,q)?q.b*Math.max(0,q.t||0):0),0);
/* Was alle Querhäuser in einer Ebene an Fläche mit voller Höhe dazugeben: der Teil vor der Fassade und, im Dach, bis dorthin, wo man ohnehin steht. */
function flaeche(h,boden,licht){
  let f=0;for(const q of h.quer||[]){const m=mass(h,q);if(!m)continue;const breit=m.zv-boden>=licht-EPS?q.b:klemme(2*(m.zf-boden-licht)/m.tan,0,q.b),ab=(licht-(h.traufe-boden))/m.tan;f+=breit*(m.t+klemme(ab,0,Math.min(m.u1,halb(h))))}
  return f;
}
// Rauminhalt und zusätzliche Hülle aller Querhäuser; unten: Fuß des Hauses.
function masse(h,unten){
  let raum=0,huelle=0;for(const q of h.quer||[]){const m=mass(h,q);if(!m)continue;const b=q.b,hg=m.zf-m.zv,hoch=h.traufe-unten+m.s;
    raum+=m.t*b*(hoch+hg/2)+b*m.s*m.ue/2+b/m.tan*(m.s*hg/2+hg*hg/6);huelle+=b*(m.s+hg/2)+2*m.t*hoch+m.s*m.ue+m.t*b*(Math.sqrt(1+m.tan*m.tan)+1)}
  return {raum,huelle};
}
// Oberkante an einem Punkt des Grundrisses (lx, ly im Haus), auch vor der Fassade; sonst -Infinity
function hoehe(h,lx,ly){
  let z=-Infinity;for(const q of h.quer||[]){const m=mass(h,q);if(!m)continue;const [x,u]=amHaus(h,q.seite,lx,ly),d=Math.abs(x-q.x);if(d<=q.b/2+EPS&&u>=-m.t-EPS&&u<=m.u1+EPS)z=Math.max(z,m.zf-d*m.tan)}
  return z;
}
/* Seine Wände für die Abstandsflächen: vorn der Giebel, an den Flanken die Traufen, so lang, wie sie über dem Hauptdach stehen. n zeigt nach außen. */
function waende(h,q){
  const m=mass(h,q);if(!m)return [];const a=q.x-q.b/2,b=q.x+q.b/2,P=(x,u)=>punkt(h,q.seite,x,u),um=q.seite>1,wand=(p,r,o)=>{const [c,d]=um?[r,p]:[p,r],l=Math.hypot(d[0]-c[0],d[1]-c[1]);return {a:c,b:d,l,n:[(d[1]-c[1])/l,-(d[0]-c[0])/l],...o}};
  const flanke=m.t+m.ue;return [wand(P(a,-m.t),P(b,-m.t),{giebel:true}),...(flanke>.05?[wand(P(b,-m.t),P(b,m.ue),{}),wand(P(a,m.ue),P(a,-m.t),{})]:[])].map(w=>({...w,zv:m.zv,zf:m.zf}));
}
/* Seine Flächen, nach außen gerichtet: [{p:[[x,y,z]…],n,art}]. Mit denen der Art «unten» (Boden, Rückseite, Auflage auf dem Hauptdach) ist es ein
   geschlossener Körper. fuss(x,y): bis wohin die Wände reichen. */
function flaechen(h,q,fuss){
  const m=mass(h,q);if(!m)return [];const a=q.x-q.b/2,b=q.x+q.b/2,T=h.traufe,vor=m.t>.01,P=(x,u,z)=>[...punkt(h,q.seite,x,u),z],F=(x,u)=>{const c=punkt(h,q.seite,x,u);return [...c,Math.min(fuss(...c),T)]},spiegel=q.seite>1,out=[];
  const fl=(art,roh)=>{const p=roh.filter((c,i)=>{const d=roh[(i+roh.length-1)%roh.length];return Math.hypot(c[0]-d[0],c[1]-d[1],c[2]-d[2])>EPS}),l=spiegel?[p[0],...p.slice(1).reverse()]:p,n=[0,0,0];if(p.length<3)return;l.forEach((c,i)=>{const d=l[(i+1)%l.length];n[0]+=(c[1]-d[1])*(c[2]+d[2]);n[1]+=(c[2]-d[2])*(c[0]+d[0]);n[2]+=(c[0]-d[0])*(c[1]+d[1])});const le=Math.hypot(...n)||1;out.push({art,p:l,n:n.map(v=>v/le)})};
  const unten=(x,u)=>vor?F(x,u):P(x,0,T),knick=m.s>.001;
  fl('wand',[unten(a,-m.t),unten(b,-m.t),P(b,-m.t,m.zv),P(q.x,-m.t,m.zf),P(a,-m.t,m.zv)]);
  if(vor||knick){
    // Die Flanke beginnt an ihrer einspringenden Ecke: So stimmt sie auch als Fächer aus Dreiecken.
    fl('wand',[P(b,0,T),...(knick?[P(b,m.ue,m.zv)]:[]),P(b,-m.t,m.zv),...(vor?[F(b,-m.t),F(b,0)]:[])]);
    fl('wand',[P(a,0,T),...(vor?[F(a,0),F(a,-m.t)]:[]),P(a,-m.t,m.zv),...(knick?[P(a,m.ue,m.zv)]:[])]);
  }
  fl('dach',[P(b,-m.t,m.zv),P(b,m.ue,m.zv),P(q.x,m.u1,m.zf),P(q.x,-m.t,m.zf)]);fl('dach',[P(a,-m.t,m.zv),P(q.x,-m.t,m.zf),P(q.x,m.u1,m.zf),P(a,m.ue,m.zv)]);
  fl('unten',[P(a,0,T),...(knick?[P(a,m.ue,m.zv)]:[]),P(q.x,m.u1,m.zf),...(knick?[P(b,m.ue,m.zv)]:[]),P(b,0,T)]);
  if(vor){fl('unten',[F(b,0),F(a,0),P(a,0,T),P(b,0,T)]);fl('unten',[F(a,-m.t),F(a,0),F(b,0),F(b,-m.t)])}
  return out;
}
// Von oben: p der Umriss auf Haus und Dach, wand seine Außenwand, kehle die Linie, an der sein Dach auf das Hauptdach trifft, und sein First.
function imPlan(h,q){
  const m=mass(h,q);if(!m)return null;const a=q.x-q.b/2,b=q.x+q.b/2,P=(x,u)=>punkt(h,q.seite,x,u);return {p:[P(a,-m.t),P(b,-m.t),P(b,m.ue),P(q.x,m.u1),P(a,m.ue)],wand:m.t>.01?[P(a,0),P(a,-m.t),P(b,-m.t),P(b,0)]:[P(a,0),P(b,0)],kehle:[P(a,0),...(m.ue>.01?[P(a,m.ue)]:[]),P(q.x,m.u1),...(m.ue>.01?[P(b,m.ue)]:[]),P(b,0)],first:[P(q.x,-m.t),P(q.x,m.u1)]};
}
// Stehen zwei Teile an derselben Wand einander im Weg?
const stoert=(q,k,luft=.3)=>q.seite===k.seite&&Math.abs(q.x-k.x)<(q.b+k.b)/2+luft-EPS;
/* Was an einer Seite neben den Querhäusern frei bleibt: [{mitte,L,teil}], teil ist sein Anteil am Freien. Ohne Querhaus die ganze Seite.
   rand: so viel fehlt an den Ecken, etwa am Grat eines Walmdachs. */
function frei(h,seite,luft=.3,rand=0){
  const L=lang(h,seite),l=(h.quer||[]).filter(q=>q.seite===seite).map(q=>[q.x-q.b/2-luft,q.x+q.b/2+luft]).sort((a,b)=>a[0]-b[0]);if(!l.length)return [{mitte:0,L,teil:1}];
  const out=[];let x=rand-L/2;for(const [a,b] of [...l,[L/2-rand,L/2]]){if(a-x>.5)out.push({mitte:(a+x)/2,L:a-x});x=Math.max(x,b)}const ganz=out.reduce((a,q)=>a+q.L,0)||1;return out.map(q=>({...q,teil:q.L/ganz}));
}
/* n Teile auf die freien Stücke: jedes dorthin, wo am meisten Platz bleibt, solange passt(L,zahl) es zulässt. Gibt je Stück die Zahl. */
function verteile(n,stuecke,passt){
  const je=stuecke.map(()=>0);if(stuecke.length===1&&stuecke[0].teil===1&&stuecke[0].mitte===0)return [n];
  for(let i=0;i<n;i++){let best=-1;stuecke.forEach((q,j)=>{if(passt(q.L,je[j]+1)&&(best<0||q.L/(je[j]+1)>stuecke[best].L/(je[best]+1)+EPS))best=j});if(best<0)break;je[best]++}return je;
}
/* Je Seite eine gleichmäßige Reihe, wie sie im Bedienfeld steht. */
function reihe(h,seite,{n=0,b=4,t=1.5,s=0}={},zuerst='s'){
  const L=lang(h,seite),z=klemme(Math.round(n),0,4);if(!z||!(b>0))return [];const breit=Math.min(b,(L-.6-(z-1)*.6)/z),l=Array.from({length:z},(_,i)=>passend(h,{seite,x:z===1?0:-L/2+(L-z*breit)/(z+1)*(i+1)+breit*(i+.5),b:breit,t,s},zuerst));return l.every(Boolean)?l:[];
}
const zahl=n=>(Math.round(n*100)/100).toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:2});
const text=l=>{if(!l?.length)return '';const vor=l.some(q=>q.t>=.01),b=[...new Set(l.map(q=>q.b))];return (l.length===1?'ein '+(vor?'Querhaus':'Zwerchhaus'):l.length+' '+(vor?'Querhäuser':'Zwerchhäuser'))+(b.length===1?', '+zahl(b[0])+' m breit':'')};

const api={traufseiten,mass,passend,grund,grundflaeche,flaeche,masse,hoehe,waende,flaechen,imPlan,stoert,frei,verteile,reihe,text,punkt};
root.TBA_MB_QUER=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
