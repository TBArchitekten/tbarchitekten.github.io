/* TBA Office · Skizzenbuch, Spiegeln (24.12.2026, Claude): was mit einem Ding geschieht, wenn man es an einer Achse spiegelt. Striche, Formen und Flächen
   bekommen eine Matrix; Schablonen und Bauteile werden wirklich gespiegelt, damit Türen richtig aufschlagen und Treppen richtig herum laufen; Text und
   Marken bleiben lesbar und wechseln nur die Seite. Eine Achse: {p:[x,y], w} auf dem Papier, w ihre Richtung im Bogenmaß. Ohne DOM:
   window.TBA_SKIZZE_SPIEGEL, in Node module.exports (Tests). */
(function(root){
'use strict';
const K=()=>root.TBA_SKIZZE_KERN||(typeof require!=='undefined'?require('./skizzen-kern.js'):null),D=()=>root.TBA_SKIZZE_DACH||(typeof require!=='undefined'?require('./skizzen-dach.js'):null);
const matrix=({p:[x,y],w})=>{const c=Math.cos(2*w),q=Math.sin(2*w);return [c,q,q,-c,x-(c*x+q*y),y-(q*x-c*y)]},an=(m,p)=>[m[0]*p[0]+m[2]*p[1]+m[4],m[1]*p[0]+m[3]*p[1]+m[5]];
const winkel=w=>Math.atan2(Math.sin(w),Math.cos(w)),rund=(n,k=3)=>Math.round(n*10**k)/10**k;
/* Wohin ein Pultdach steigt und wo beim Satteldach der First liegt, zählt an den Seiten des Umrisses; nach dem Spiegeln heißt dieselbe Richtung vielleicht
   anders. Gesucht wird die, die gespiegelt aussieht wie vorher. Der Grundriss rechnet mit y nach oben, das Papier mit y nach unten. */
function dachrichtung(x,m,neu){
  const d=D();if(!d||!['pult','sattel'].includes(x.df))return {};const ecken=l=>l.flatMap((c,i)=>i%2?[]:[[c,-l[i+1]]]),form=x.df,wahl=form==='pult'?[0,1,2,3]:[null,'b'];
  const bild=(l,k)=>{const r=d.rechne({form,n:45,ue:0,first:k},ecken(l));if(!r)return null;if(form==='pult'){const e=r.flaechen[0].e;return {v:[e[0],-e[1]]}}const f=r.linien.filter(q=>q.art==='first').sort((a,b)=>Math.hypot(b.b[0]-b.a[0],b.b[1]-b.a[1])-Math.hypot(a.b[0]-a.a[0],a.b[1]-a.a[1]))[0];return f?{v:[f.b[0]-f.a[0],-(f.b[1]-f.a[1])]}:null};
  const vor=bild(x.pl,x.dr??(form==='pult'?0:null));if(!vor)return {};const z=[m[0]*vor.v[0]+m[2]*vor.v[1],m[1]*vor.v[0]+m[3]*vor.v[1]],l=wahl.map(k=>{const q=bild(neu,k);if(!q)return {k,n:-Infinity};const n=(q.v[0]*z[0]+q.v[1]*z[1])/(Math.hypot(...q.v)*Math.hypot(...z)||1);return {k,n:form==='pult'?n:Math.abs(n)}}).sort((a,b)=>b.n-a.n);
  return {dr:l[0].k};
}
/* Die Änderung für den Schritt '~'; null, wenn sich dieses Ding nicht spiegeln lässt (eine Unterlage) */
function gespiegelt(x,achse){
  const k=K(),m=matrix(achse);
  if(x.a==='s'||x.a==='f'||x.a==='g')return {m:(x.m?k.mal(m,x.m):m).map((v,i)=>rund(v,i<4?6:4))};
  if(x.ax)return {ax:[an(m,x.ax.slice(0,2)),an(m,x.ax.slice(2,4))].flat().map(n=>rund(n))};
  if(x.pl){const pl=[];for(let i=0;i<x.pl.length;i+=2)pl.push(...an(m,[x.pl[i],x.pl[i+1]]).map(n=>rund(n)));return {pl,...(x.e==='dach'?dachrichtung(x,m,pl):{})}}
  if(x.a==='t'){const q=k.ausmass(x),c=[(q[0]+q[2])/2,(q[1]+q[3])/2],z=an(m,c);return {x:rund(x.x+z[0]-c[0]),y:rund(x.y+z[1]-c[1])}}
  if(x.a==='m'||x.a==='e'&&x.e==='raum'){const z=an(m,[x.x,x.y]);return {x:rund(z[0]),y:rund(z[1])}}
  if(x.a==='k'||x.a==='e'){
    const z=an(m,[x.x+x.w/2,x.y+x.v/2]),ort={x:rund(z[0]-x.w/2),y:rund(z[1]-x.v/2)},w=2*achse.w-(x.d||0);
    // Ein Haus und eine Öffnung sind in sich gleich; Schablone und Treppe haben eine linke und eine rechte Hand.
    if(x.e==='haus')return {...ort,d:rund(winkel(w),5),...(x.um?{um:x.um.map((n,i)=>i%2?rund(1-n,5):n).reduce((l,n,i,q)=>i%2?[[q[i-1],n],...l]:l,[]).flat()}:{})};
    if(x.e==='oeffnung')return {...ort,d:rund(winkel(w),5),...(x.art==='tuer'?{au:-(x.au||1)}:{})};
    return {...ort,d:rund(winkel(w+Math.PI),5),...(x.a==='k'?{s:x.s?null:1}:{sp:x.sp?null:1})};
  }
  return null;
}
const abstand=(p,{p:[x,y],w})=>Math.abs((p[0]-x)*Math.sin(w)-(p[1]-y)*Math.cos(w)),nah=(a,b,t)=>Math.hypot(a[0]-b[0],a[1]-b[1])<=t,enden=x=>[x.ax.slice(0,2),x.ax.slice(2,4)];
/* Dinge spiegeln: an Ort und Stelle oder als Kopie. dinge: die ausgewählten, alle: alle Dinge des Blatts (um die Wand auf der anderen Seite zu finden),
   nah: wie nah an der Achse als «auf ihr» gilt, in mm. Eine Wand, die an der Achse endet und quer zu ihr steht, wird bei der Kopie einfach länger; was
   auf der Achse liegt oder in sich gleich ist, gibt es nicht zweimal. → {ops, neu:[Kennungen], ohne: Zahl dessen, was sich nicht spiegeln ließ} */
function schritte(dinge,achse,{kopie=false,kennung=null,alle=[],nah:t=.6,mehr={}}={}){
  const k=K(),m=matrix(achse),neue=kennung||k.kennung,ops=[],neu=[];let ohne=0;
  if(!kopie){const da=new Set(dinge.map(x=>x.i));for(const x of dinge){const c=x.an&&!da.has(x.an)?null:gespiegelt(x,achse);if(c)ops.push(['~',x.i,c]);else ohne++}return {ops,neu,ohne}}
  const je=new Map(),gr=new Map(),waende=alle.filter(x=>x.ax&&x.e==='wand'),lege=x=>{const {_z,_l,_war,z,...y}=x,c=gespiegelt(x,achse);if(!c){ohne++;return null}const i=neue(),o={...y,...c,i,...mehr};delete o.fest;if(o.gr){if(!gr.has(o.gr))gr.set(o.gr,neue());o.gr=gr.get(o.gr)}for(const q of Object.keys(o))if(o[q]===null||o[q]===undefined)delete o[q];ops.push(['+',o]);neu.push(i);return o};
  const reihe=[...dinge].sort((a,b)=>(a.an?1:0)-(b.an?1:0));
  for(const x of reihe){
    if(x.e==='wand'){
      const [a,b]=enden(x),[c,d]=[an(m,a),an(m,b)],auf=[a,b].map(p=>abstand(p,achse)<=Math.max(t,(x.s||0)*.55));
      if(auf[0]&&auf[1]||nah(a,d,t)&&nah(b,c,t)){je.set(x.i,x.i);continue}
      const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,quer=Math.abs((b[0]-a[0])/l*Math.cos(achse.w)+(b[1]-a[1])/l*Math.sin(achse.w))<.03;
      if(quer&&(auf[0]||auf[1])){const p=auf[1]?[a,c]:[d,b];ops.push(['~',x.i,{ax:p.flat().map(n=>rund(n))}]);je.set(x.i,x.i);continue}
      // Steht drüben schon dieselbe Wand, bleibt es bei ihr.
      const da=waende.find(w=>w.i!==x.i&&(q=>nah(q[0],c,t)&&nah(q[1],d,t)||nah(q[0],d,t)&&nah(q[1],c,t))(enden(w)));if(da){je.set(x.i,da.i);continue}const o=lege(x);if(o)je.set(x.i,o.i);continue;
    }
    if(x.an){
      let w=je.get(x.an);if(!w){const v=waende.find(q=>q.i===x.an);if(!v)continue;const [a,b]=enden(v).map(p=>an(m,p)),da=waende.find(q=>(e=>nah(e[0],a,t)&&nah(e[1],b,t)||nah(e[0],b,t)&&nah(e[1],a,t))(enden(q)));if(!da)continue;w=da.i}
      const c=gespiegelt(x,achse);if(nah([x.x,x.y],[c.x,c.y],t*2)||alle.some(q=>q.an===w&&q.i!==x.i&&nah([q.x,q.y],[c.x,c.y],t*2)))continue;const o=lege(x);if(!o)continue;o.an=w;
      // Aufschlag und Anschlag zählen an der Richtung ihrer Wand: Bleibt sie stehen oder läuft sie andersherum, dreht sich beides mit.
      if(x.art==='tuer'){const richt=q=>{const [a,b]=enden(q);return Math.atan2(b[1]-a[1],b[0]-a[0])},alt=waende.find(q=>q.i===x.an)||dinge.find(q=>q.i===x.an),ziel=ops.find(q=>q[0]==='+'&&q[1].i===w)?.[1]||waende.find(q=>q.i===w)||alt;if(alt&&ziel){const erwartet=2*achse.w-richt(alt),gedreht=Math.cos(richt(ziel)-erwartet)<0;if(gedreht){o.au=-o.au;if(o.sp)delete o.sp;else o.sp=1}}}
      continue;
    }
    if(x.pl){
      // Eine Decke oder ein Dach, das über die Achse reicht und drüben gleich ist, liegt schon richtig.
      const ecken=l=>l.flatMap((q,i)=>i%2?[]:[[q,l[i+1]]]),wo=l=>{const p=ecken(l);return {c:k.schwerpunkt(p),f:k.flaeche(p)}},z=wo(gespiegelt(x,achse).pl);if(alle.concat(x).some(q=>q.pl&&q.e===x.e&&(e=>nah(e.c,z.c,t*2)&&Math.abs(e.f-z.f)<z.f*.02)(wo(q.pl))))continue;
    }
    const c=gespiegelt(x,achse);if(c&&(x.e==='treppe'||x.a==='k')&&nah([x.x,x.y],[c.x,c.y],t*2))continue;if(c&&(x.e==='kette'||x.e==='haus')&&nah(x.ax?x.ax.slice(0,2):[x.x,x.y],c.ax?c.ax.slice(2,4):[c.x,c.y],t))continue;lege(x);
  }
  return {ops,neu,ohne};
}
const api=Object.freeze({matrix,an,abstand,gespiegelt,schritte});root.TBA_SKIZZE_SPIEGEL=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
