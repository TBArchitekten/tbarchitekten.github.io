/* TBA Office · Skizzenbuch, die Maßketten (24.12.2026, Claude): rechnet aus Wänden und Öffnungen, was an einer Maßkette steht. Eine Kette merkt sich
   keine Zahl, nur wo sie liegt; ihre Maße kommen jedes Mal aus dem Grundriss. Wer eine Wand schiebt, sieht es sofort in der Kette.
   aussen(): rings um das Haus, wie im Entwurf üblich, innen Öffnungen und Pfeiler, dann Vor- und Rücksprünge, ganz außen das Gesamtmaß.
   innen(): die lichten Räume und die Wände dazwischen, je Richtung so wenige Ketten wie möglich. laengs(): eine von Hand gezogene Kette.
   Alles in Metern wie skizzen-grundriss.js. Ohne DOM: window.TBA_SKIZZE_MASSE, in Node module.exports (Tests). */
(function(root){
'use strict';
const G=()=>root.TBA_SKIZZE_GRUNDRISS||(typeof require!=='undefined'?require('./skizzen-grundriss.js'):null);
const punkt=(a,b)=>a[0]*b[0]+a[1]*b[1],eng=(l,e=.004)=>{const o=[];for(const t of [...l].sort((a,b)=>a-b))if(!o.length||t-o.at(-1)>e)o.push(t);return o};

// ---------- Wie ein Maß geschrieben wird ----------
/* Unter einem Meter in Zentimetern, darüber in Metern mit zwei Stellen; Millimeter stehen hochgestellt. → {t,hoch} */
function wert(n){const mm=Math.round(Math.abs(n)*200)*5,cm=Math.floor(mm/10),rest=mm%10;return {t:cm<100?String(cm):Math.floor(cm/100)+','+String(cm%100).padStart(2,'0'),hoch:rest?String(rest):''}}
const text=n=>{const w=wert(n);return w.t+w.hoch};

// ---------- Das Haus in der Richtung einer Kette ----------
/* u: Richtung der Kette. Alles in t (längs) und q (quer, links davon). Wände, die längs laufen, mit ihren beiden Kanten; Öffnungen in ihnen. */
function feld({waende,oeffnungen=[]},u){
  const g=G(),n=g.links(u),um=g.umrisse(waende),l=[];
  waende.forEach((w,i)=>{const v=g.richt(w.a,w.b),c=punkt(v,u);if(Math.abs(c)<.999)return;const e=um[i],a=punkt(w.a,u),r=[e.r0,e.r1].map(p=>punkt(p,u)),k=[e.l0,e.l1].map(p=>punkt(p,u)),q=punkt(w.a,n);
    l.push({w,q,s:w.s,links:c>0?k:r,rechts:c>0?r:k,oeff:oeffnungen.filter(o=>o.an===w.i).map(o=>{const m=a+c*o.m;return {t0:m-o.w/2,t1:m+o.w/2,o}})})});
  return {u,n,l,um};
}
/* Was man von der Linie q0 aus sieht, wenn man nach links (seite 1) oder rechts (-1) schaut: die Wandkanten, vorn verdeckt hinten.
   → [{t0,t1,q,stueck}] der Reihe nach */
function sicht(f,q0,seite,t0=-Infinity,t1=Infinity){
  const l=f.l.map(x=>{const q=x.q-seite*x.s/2,k=seite>0?x.rechts:x.links;return {q,weit:(q-q0)*seite,a:Math.min(...k),b:Math.max(...k),x}}).filter(e=>e.weit>=-.005&&e.b-e.a>.02),g=eng(l.flatMap(e=>[e.a,e.b]).filter(t=>t>t0-.4&&t<t1+.4)),o=[];
  for(let i=0;i+1<g.length;i++){const m=(g[i]+g[i+1])/2,e=l.filter(e=>e.a<m&&e.b>m).sort((p,q)=>p.weit-q.weit)[0];if(!e)continue;const v=o.at(-1);if(v&&Math.abs(v.q-e.q)<.012&&v.t1===g[i]){v.t1=g[i+1];if(!v.stuecke.includes(e.x))v.stuecke.push(e.x)}else o.push({t0:g[i],t1:g[i+1],q:e.q,stuecke:[e.x]})}
  return o;
}
/* Aus Stellen der Reihe nach die Teile der Kette: a, b (Stellen), m (das Maß auf halbe Zentimeter). Was beim Runden übrig bleibt, trägt das längste
   Stück, nie eine Öffnung: So ergeben die Teile zusammen immer das Ganze. oeff: Öffnungen, die darunter ihre Höhe zeigen */
const halb=n=>Math.floor(n*200+.53)/200; // etwas über der Hälfte: Die Zeichnung ist auf ein Zehntel Millimeter genau, das Maß darf nicht hin und her springen
function teile(stellen,oeff=[]){
  const l=eng(stellen),o=[];for(let i=0;i+1<l.length;i++){const a=l[i],b=l[i+1],x=oeff.find(e=>Math.abs(e.t0-a)<.006&&Math.abs(e.t1-b)<.006);o.push({a,b,m:halb(b-a),...(x?{hh:x.o.hh,bh:x.o.bh||0,art:x.o.art}:{})})}
  const rest=o.length>1?halb(l.at(-1)-l[0])-o.reduce((s,t)=>s+t.m,0):0;if(Math.abs(rest)>.001){const t=[...o].sort((p,q)=>!!p.art-!!q.art||q.m-p.m)[0];t.m=Math.round((t.m+rest)*1000)/1000}return o;
}
const kette=(f,q,t,mehr={})=>t.length?{u:f.u,n:f.n,q,teile:t,...mehr}:null;
// Punkt auf einer Kette, in Metern des Plans
const ort=(k,t,q=k.q)=>[k.u[0]*t+k.n[0]*q,k.u[1]*t+k.n[1]*q];

// ---------- Ketten rings um das Haus ----------
/* Die Richtung des Hauses: die seiner längsten Außenwand, liegend zuerst */
function haupt(waende){const g=G(),l=[...waende].sort((a,b)=>g.abst(b.a,b.b)-g.abst(a.a,a.b))[0];if(!l)return null;let u=g.richt(l.a,l.b);if(Math.abs(u[0])<Math.abs(u[1])-1e-6)u=g.links(u);if(u[0]<0)u=[-u[0],-u[1]];return u}
/* stufen: Abstand der drei Ketten vom Haus in Metern. → [{u,n,q,teile,seite}] */
function aussen(geschoss,stufen=[1,1.7,2.4]){
  const u=haupt(geschoss.waende);if(!u)return [];const g=G(),o=[],quer=g.links(u);
  for(const r of [u,quer]){
    const f=feld(geschoss,r),alle=f.um.flatMap(e=>e.p.map(p=>punkt(p,f.n))),lo=Math.min(...alle),hi=Math.max(...alle);
    for(const seite of [1,-1]){
      const q0=seite>0?lo-1:hi+1,s=sicht(f,q0,seite);if(!s.length)continue;const vor=seite>0?lo:hi,oeff=s.flatMap(e=>e.stuecke.flatMap(x=>x.oeff)).filter(x=>s.some(e=>x.t0>e.t0-.01&&x.t1<e.t1+.01)),rand=eng(s.flatMap(e=>[e.t0,e.t1])),ganz=[rand[0],rand.at(-1)],l=[];
      if(oeff.length)l.push(teile([...rand,...oeff.flatMap(x=>[x.t0,x.t1])],oeff));if(rand.length>2)l.push(teile(rand));l.push(teile(ganz));
      // Die Ketten rücken auf, wenn eine fehlt: Zwischen Haus und Gesamtmaß bleibt keine Lücke.
      l.forEach((t,i)=>o.push(kette(f,vor-seite*stufen[i],t,{seite,stufe:i})));
    }
  }
  return o;
}

// ---------- Ketten im Haus ----------
/* Wo eine Linie durch das Haus läuft: jede Wand, die sie schneidet, mit ihren beiden Kanten. a, b: Anfang und Ende der Linie. → [[t0,t1]] in Metern ab a */
function schnitte({waende},a,b){
  const g=G(),u=g.richt(a,b),um=g.umrisse(waende),o=[];
  for(const e of um){const t=[];e.p.forEach((p,i)=>{const q=e.p[(i+1)%e.p.length],n=(p[0]-a[0])*u[1]-(p[1]-a[1])*u[0],m=(q[0]-a[0])*u[1]-(q[1]-a[1])*u[0];if(n>0===m>0)return;const k=n/(n-m),x=[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k];t.push(punkt([x[0]-a[0],x[1]-a[1]],u))});if(t.length>1)o.push([Math.min(...t),Math.max(...t)])}
  // Wände, die ineinander übergehen, sind an dieser Stelle eine.
  o.sort((p,q)=>p[0]-q[0]);const v=[];for(const x of o){const w=v.at(-1);if(w&&x[0]<=w[1]+.004)w[1]=Math.max(w[1],x[1]);else v.push([...x])}return v;
}
/* Eine von Hand gezogene Kette. Läuft sie durch das Haus, misst sie Räume und Wanddicken; endet sie in einem Raum, reicht sie bis zu seiner Wand. Liegt
   sie neben dem Haus, misst sie, was dort zu sehen ist: Ecken, Pfeiler, Öffnungen. → {u,n,q,teile} oder null */
function laengs(geschoss,a,b){
  const g=G(),L=g.abst(a,b);if(L<.2||!geschoss.waende.length)return null;const u=g.richt(a,b),n=g.links(u),q=punkt(a,n),t0=punkt(a,u),v=schnitte(geschoss,a,b).filter(([x,y])=>y-x<1.2),{aussen:um}=g.raeume(geschoss.waende),drin=p=>um.some(r=>g.innen(p,r.p));
  const mit=v.filter(([x,y])=>y>.02&&x<L-.02),l=mit.flat();if(drin(a)&&!mit.some(([x])=>x<=.02)){const w=v.filter(([,y])=>y<=.02).at(-1);if(w)l.push(w[1])}if(drin(b)&&!mit.some(([,y])=>y>=L-.02)){const w=v.find(([x])=>x>=L-.02);if(w)l.push(w[0])}
  if(l.length>1)return kette({u,n},q,teile(l.map(x=>x+t0)));
  const f=feld(geschoss,u),wahl=[1,-1].map(s=>{const w=sicht(f,q,s).filter(e=>e.t1>t0&&e.t0<t0+L);return {s,w,weit:w.length?Math.min(...w.map(e=>(e.q-q)*s)):Infinity}}).sort((x,y)=>x.weit-y.weit)[0];if(!wahl.w.length||wahl.weit>8)return null;
  const oeff=wahl.w.flatMap(e=>e.stuecke.flatMap(x=>x.oeff)),alle=eng([...wahl.w.flatMap(e=>[e.t0,e.t1]),...oeff.flatMap(x=>[x.t0,x.t1])]),nah=t=>alle.reduce((p,x)=>Math.abs(x-t)<Math.abs(p-t)?x:p,alle[0]),von=nah(t0),bis=nah(t0+L);return bis-von>.05?kette(f,q,teile(alle.filter(t=>t>=von-1e-6&&t<=bis+1e-6),oeff)):null;
}
/* Von selbst: Jeder Raum bekommt seine Breite und seine Tiefe, mit so wenigen Ketten wie möglich; was eine schon zeigt,
   wiederholt die nächste nicht. Sie laufen neben der Mitte, dort steht der Name, und
   wo es geht, weder durch eine Öffnung noch über eine Treppe. geschoss.treppen: ihre Umrisse */
function innen(geschoss){
  const g=G(),u=haupt(geschoss.waende);if(!u||geschoss.waende.length<3)return [];const {raeume}=g.raeume(geschoss.waende);if(!raeume.length)return [];const o=[];
  for(const r of [u,g.links(u)]){
    const n=g.links(r),offen=new Set(raeume.flatMap((x,i)=>x.flaeche>1.2?[i]:[])),grenzen=p=>{const q=p.map(a=>punkt(a,n)),t=p.map(a=>punkt(a,r));return {q0:Math.min(...q),q1:Math.max(...q),t0:Math.min(...t),t1:Math.max(...t)}},alle=raeume.map(x=>grenzen(x.p)),t0=Math.min(...alle.map(x=>x.t0))-3,t1=Math.max(...alle.map(x=>x.t1))+3;
    const lagen=alle.flatMap(x=>[.24,.76,.32,.68,.17,.83].map(k=>x.q0+(x.q1-x.q0)*k)),wege=[...(geschoss.oeffnungen||[]).flatMap(o=>{const w=geschoss.waende.find(x=>x.i===o.an);if(!w)return [];const l=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1])||1,e=[-1,1].map(s=>{const m=(o.m+s*o.w/2)/l;return punkt([w.a[0]+(w.b[0]-w.a[0])*m,w.a[1]+(w.b[1]-w.a[1])*m],n)});return Math.abs(e[1]-e[0])>.3?[e]:[]}),...(geschoss.treppen||[]).map(p=>p.map(a=>punkt(a,n)))].map(e=>[Math.min(...e)-.15,Math.max(...e)+.15]),stoert=q=>wege.filter(([a,b])=>q>a&&q<b).length,in_=q=>[...offen].filter(i=>{const x=alle[i],m=[r[0]*(x.t0+x.t1)/2+n[0]*q,r[1]*(x.t0+x.t1)/2+n[1]*q];return q>x.q0+.25&&q<x.q1-.25&&g.imRaum(m,raeume[i])});
    for(let k=0;k<5&&offen.size;k++){const best=lagen.map((q,i)=>({q,l:in_(q),s:stoert(q),r:i%6>>1})).sort((p,q)=>q.l.length-p.l.length||p.s-q.s||p.r-q.r||q.l.reduce((a,i)=>a+raeume[i].flaeche,0)-p.l.reduce((a,i)=>a+raeume[i].flaeche,0))[0];if(!best?.l.length)break;best.l.forEach(i=>offen.delete(i));const von=Math.min(...best.l.map(i=>alle[i].t0))+.05,bis=Math.max(...best.l.map(i=>alle[i].t1))-.05;
      const a=[r[0]*t0+n[0]*best.q,r[1]*t0+n[1]*best.q],v=schnitte(geschoss,a,[r[0]*t1+n[0]*best.q,r[1]*t1+n[1]*best.q]).filter(([x,y])=>y-x<1.2).map(([x,y])=>[x+t0,y+t0]),i0=v.findLastIndex(([,y])=>y<=von),i1=v.findIndex(([x])=>x>=bis),l=v.slice(Math.max(0,i0),i1<0?v.length:i1+1);if(l.length>1)o.push(kette({u:r,n},best.q,teile(l.flat()),{innen:true}))}
  }
  return o;
}

const api=Object.freeze({wert,text,feld,sicht,schnitte,aussen,innen,laengs,ort,haupt});root.TBA_SKIZZE_MASSE=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
