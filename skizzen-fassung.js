/* TBA Office · Skizzenbuch, neue Fassungen (23.12.2026, Claude). Liegt unter einer Skizze ein Plan und gibt es inzwischen einen neueren Index, sagt es
   das Buch beim Öffnen. Tauschen lässt die Zeichnung, wo sie ist; auf Wunsch legt sich ein Blatt darüber, auf dem steht, was sich geändert hat.
   Was als neuer gilt, entscheidet dieselbe Rechnung wie im Austausch (plankopf-kern.js, plan-vergleich.js). window.TBA_SKIZZE_FASSUNG. */
(()=>{
'use strict';
const K=window.TBA_SKIZZE_KERN,s=v=>v===undefined||v===null?'':String(v),glatt=t=>s(t).toLowerCase().replace(/[\s_-]+/g,''),rang=i=>window.TBA_PLANKOPF?.indexRang?window.TBA_PLANKOPF.indexRang(s(i)):-1;
/* plaene: die letzten Stände (TBA_SKIZZE_AUSWAHL.lade). → [{nummer,titel,alt,neu:{datei_id,index,datum,name},dinge:[id]}], je Plan einmal */
function neuere(d,plaene=[]){
  const je=new Map();for(const p of plaene)if(p.datei_id&&p.nummer)je.set(glatt(p.nummer),p);const aus=new Map();
  for(const x of d.dinge.values()){if(x.a!=='u'||x.art!=='pdf'||!x.datei||!x.nummer||x.seite>1)continue;const p=je.get(glatt(x.nummer));if(!p||p.datei_id===x.datei)continue;const a=rang(x.index),b=rang(p.index);if(a<0||b<=a)continue;
    const k=glatt(x.nummer);if(!aus.has(k))aus.set(k,{nummer:s(x.nummer),titel:s(p.titel)||s(x.name),alt:s(x.index),neu:p,dinge:[]});aus.get(k).dinge.push(x.i)}
  return [...aus.values()];
}
/* Schritte, die den Plan tauschen. breite, hoehe: das neue Blatt in mm; alt: das alte Blatt {breite,hoehe}, soweit es sich noch lesen lässt. Ist das
   Blatt gleich groß, bleibt alles, wie es liegt, auch von Hand Eingepasstes; sonst bleibt die Ecke oben links, und die Zeichnung behält ihre Größe. */
function tausch(d,f,{breite,hoehe,massstab=0,alt=null}){
  const ops=[];let anders=false;
  for(const i of f.dinge){
    const x=d.dinge.get(i);if(!x)continue;const da=d.seite.massstab,je=alt?.breite?x.w/alt.breite:x.mass&&da?x.mass/da:x.mass?1:x.w/breite,g=x.mass&&massstab?massstab/x.mass:1,w=breite*je*g,v=hoehe*je*g,gleich=Math.abs(w-x.w)<1&&Math.abs(v-x.v)<1,neu={};
    if(!gleich){
      anders=true;const c=Math.cos(x.d||0),q=Math.sin(x.d||0),ecke=(b,h)=>[b/2*(1-c)+h/2*q,h/2*(1-c)-b/2*q],[ax,ay]=ecke(x.w,x.v),[bx,by]=ecke(w,v);
      Object.assign(neu,{w:K.rund(w),v:K.rund(v)},x.d?{x:K.rund(x.x+ax-bx),y:K.rund(x.y+ay-by)}:{});
    }
    ops.push(['~',i,{datei:f.neu.datei_id,index:s(f.neu.index).slice(0,12),...neu,...(massstab&&massstab!==x.mass?{mass:massstab}:{})}]);
  }
  return {ops,anders};
}
// Ein Blatt mit den Stellen, die sich geändert haben: gelbe Felder über dem neuen Plan, mit einem Wort dazu
function blattMit(d,f,boxen,{farbe}){
  const x=d.dinge.get(f.dinge[0]);if(!x||!boxen.length)return null;const id=K.kennung(8),h0=Math.max(0,...d.blaetter.map((b,i)=>b.h??i)),ops=[['b',{id,name:'Geändert von '+(f.alt||'alt')+' nach '+(f.neu.index||'neu'),da:1,h:h0+1,schleier:0}]];
  for(const b of boxen.slice(0,40)){const r=1.2,x0=x.x+b.x*x.w-r,y0=x.y+b.y*x.v-r,x1=x.x+(b.x+b.w)*x.w+r,y1=x.y+(b.y+b.h)*x.v+r;ops.push(['+',{i:K.kennung(),a:'f',b:id,c:farbe,o:.3,g:.5,p:K.packe([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],4)}])}
  return {id,ops};
}
window.TBA_SKIZZE_FASSUNG=Object.freeze({neuere,tausch,blattMit});
})();
