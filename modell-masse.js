/* TBA Office · Modell: messen (26.12.2026, Claude). Aus den Dreiecken eines Bauteils folgen Lage, Rauminhalt und Flächen; aus den Grundrissen der Bauteile, auf ein
   Raster gelegt, folgen der Umriss eines Geschosses, was sich überdeckt und was frei bleibt; aus dem Gelände seine Höhe am Haus. So stimmen die Mengen auch, wenn
   Archicad keine Mengen mitgibt, und die geschriebenen lassen sich daran prüfen.
   Dreiecke: Float32Array [x, y, z, …] je drei Punkte, in Metern, z nach oben. Rein, ohne DOM (Browser: window.TBA_MODELL_MASSE, Node: module.exports). */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TBA_MODELL_MASSE=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const r3=x=>Math.round(x*1e3)/1e3,r4=x=>Math.round(x*1e4)/1e4;
/* Ein Bauteil → {box:[x0,y0,z0,x1,y1,z1], volumen, oben, unten (im Grundriss gemessen), flaecheOben (in der Neigung), seite (eine Seite der Hauptrichtung, Öffnungen abgezogen),
   richtung (Winkel der Hauptrichtung), laenge, dicke, geschlossen} */
function koerper(d){
  let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity,v=0,oben=0,unten=0,schraeg=0,nx_=0,ny_=0,nz_=0;const seiten=new Map();
  for(let i=0;i<d.length;i+=9){
    const ax=d[i],ay=d[i+1],az=d[i+2],bx=d[i+3],by=d[i+4],bz=d[i+5],cx=d[i+6],cy=d[i+7],cz=d[i+8];
    x0=Math.min(x0,ax,bx,cx);y0=Math.min(y0,ay,by,cy);z0=Math.min(z0,az,bz,cz);x1=Math.max(x1,ax,bx,cx);y1=Math.max(y1,ay,by,cy);z1=Math.max(z1,az,bz,cz);
  }
  if(!(x1>=x0))return null;
  for(let i=0;i<d.length;i+=9){
    // Vom Eck der Hülle aus gerechnet: Weit weg vom Nullpunkt gingen sonst Stellen verloren.
    const ax=d[i]-x0,ay=d[i+1]-y0,az=d[i+2]-z0,bx=d[i+3]-x0,by=d[i+4]-y0,bz=d[i+5]-z0,cx=d[i+6]-x0,cy=d[i+7]-y0,cz=d[i+8]-z0;
    const nx=(by-ay)*(cz-az)-(bz-az)*(cy-ay),ny=(bz-az)*(cx-ax)-(bx-ax)*(cz-az),nz=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax),l=Math.hypot(nx,ny,nz);if(l<1e-12)continue;
    v+=(ax*(by*cz-bz*cy)-ay*(bx*cz-bz*cx)+az*(bx*cy-by*cx))/6;nx_+=nx/2;ny_+=ny/2;nz_+=nz/2;const f=l/2,c=nz/l;
    if(c>.3){oben+=nz/2;schraeg+=f}else if(c<-.3)unten-=nz/2;
    if(Math.abs(c)<.3){let w=Math.atan2(ny,nx)*180/Math.PI;if(w<0)w+=180;if(w>=179.5)w-=180;const k=Math.round(w);seiten.set(k,(seiten.get(k)||0)+f)}
  }
  let seite=0,richtung=0;for(const [k,f] of seiten){const n=f+(seiten.get((k+1)%180)||0)+(seiten.get((k+179)%180)||0);if(n>seite){seite=n;richtung=k}}
  // Länge und Dicke in der Hauptrichtung
  const a=richtung*Math.PI/180,ux=Math.cos(a),uy=Math.sin(a);let p0=Infinity,p1=-Infinity,q0=Infinity,q1=-Infinity;for(let i=0;i<d.length;i+=3){const p=d[i]*ux+d[i+1]*uy,q=-d[i]*uy+d[i+1]*ux;if(p<p0)p0=p;if(p>p1)p1=p;if(q<q0)q0=q;if(q>q1)q1=q}
  const schluss=Math.hypot(nx_,ny_,nz_);
  return {box:[x0,y0,z0,x1,y1,z1].map(r4),volumen:r4(Math.abs(v)),oben:r4(oben),unten:r4(unten),flaecheOben:r4(schraeg),seite:r4(seite/2),richtung,dicke:r4(p1-p0),laenge:r4(q1-q0),geschlossen:schluss<=Math.max(.01,(oben+unten+seite)*.002)};
}
const mitte=b=>[(b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2];

// ---------- Raster ----------
/* Ein Raster über einem Rechteck: Feld (i, j) ist belegt oder nicht. lege(d, filter) legt den Grundriss der Dreiecke darauf; gemessen wird in der Mitte der Felder. */
function raster(x0,y0,x1,y1,f=.1,rand=.5){
  // Um ein krummes Maß versetzt: Sonst lägen Feldmitten genau auf den Kanten, und zwei Decken, die sich nur berühren, überdeckten sich scheinbar.
  x0-=rand+.0137;y0-=rand+.0171;x1+=rand;y1+=rand;let b=Math.ceil((x1-x0)/f),h=Math.ceil((y1-y0)/f);while(b*h>4e6){f*=1.5;b=Math.ceil((x1-x0)/f);h=Math.ceil((y1-y0)/f)}
  return {x0,y0,f,b,h,a:new Uint8Array(b*h),flaeche(){let n=0;for(const x of this.a)if(x)n++;return n*f*f},feld(x,y){const i=Math.floor((x-x0)/f),j=Math.floor((y-y0)/f);return i<0||j<0||i>=b||j>=h?-1:j*b+i},punkt(k){return [x0+(k%b+.5)*f,y0+(Math.floor(k/b)+.5)*f]},leer(){return {...this,a:new Uint8Array(b*h)}}};
}
// Jedes Feld, dessen Mitte unter dem Dreieck liegt: rufe(k, z) mit der Höhe dort
function felder(R,d,i,rufe){
  const {x0,y0,f,b,h}=R,ax=d[i],ay=d[i+1],az=d[i+2],bx=d[i+3],by=d[i+4],bz=d[i+5],cx=d[i+6],cy=d[i+7],cz=d[i+8],n=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);if(Math.abs(n)<1e-10)return;
  const i0=Math.max(0,Math.floor((Math.min(ax,bx,cx)-x0)/f-.5)),i1=Math.min(b-1,Math.ceil((Math.max(ax,bx,cx)-x0)/f)),j0=Math.max(0,Math.floor((Math.min(ay,by,cy)-y0)/f-.5)),j1=Math.min(h-1,Math.ceil((Math.max(ay,by,cy)-y0)/f));
  for(let j=j0;j<=j1;j++){const py=y0+(j+.5)*f;for(let k=i0;k<=i1;k++){const px=x0+(k+.5)*f,u=((bx-px)*(cy-py)-(by-py)*(cx-px))/n,v=((cx-px)*(ay-py)-(cy-py)*(ax-px))/n,w=1-u-v;if(u>=-1e-6&&v>=-1e-6&&w>=-1e-6)rufe(j*b+k,u*az+v*bz+w*cz)}}
}
function lege(R,d,wert=1){for(let i=0;i<d.length;i+=9)felder(R,d,i,k=>{R.a[k]=wert});return R}
/* Der Umriss eines Geschosses: alles, was von außen nicht zu erreichen ist, wenn die aufgehenden Bauteile liegen. Fugen bis zu zwei Feldern gelten als zu. */
function umriss(R,fuge=2){
  const {b,h,a}=R,dicht=new Uint8Array(a);
  for(let n=0;n<fuge;n++){const q=dicht.slice();for(let j=1;j<h-1;j++)for(let i=1;i<b-1;i++){const k=j*b+i;if(!q[k]&&(q[k-1]||q[k+1]||q[k-b]||q[k+b]))dicht[k]=1}}
  const aussen=new Uint8Array(b*h),l=[];const geh=k=>{if(!dicht[k]&&!aussen[k]){aussen[k]=1;l.push(k)}};for(let i=0;i<b;i++){geh(i);geh((h-1)*b+i)}for(let j=0;j<h;j++){geh(j*b);geh(j*b+b-1)}
  while(l.length){const k=l.pop(),i=k%b;if(i>0)geh(k-1);if(i<b-1)geh(k+1);if(k>=b)geh(k-b);if(k<b*(h-1))geh(k+b)}
  // Die Fugen wieder abziehen: innen ist, was mehr als «fuge» Felder von außen entfernt liegt, dazu die Bauteile selbst.
  let nah=aussen;for(let n=0;n<fuge;n++){const q=nah.slice();for(let j=1;j<h-1;j++)for(let i=1;i<b-1;i++){const k=j*b+i;if(!nah[k]&&(nah[k-1]||nah[k+1]||nah[k-b]||nah[k+b]))q[k]=1}nah=q}
  const U={...R,a:new Uint8Array(b*h)};for(let k=0;k<b*h;k++)U.a[k]=a[k]||!nah[k]?1:0;return U;
}
// Die Felder gleich neben dem Umriss, draußen
function saum(U,weit=5){const {b,h,a}=U,l=[];for(let j=weit;j<h-weit;j++)for(let i=weit;i<b-weit;i++){const k=j*b+i;if(a[k])continue;if(a[k-weit]||a[k+weit]||a[k-weit*b]||a[k+weit*b]){let nah=false;for(let n=1;n<weit&&!nah;n++)nah=!!(a[k-n]||a[k+n]||a[k-n*b]||a[k+n*b]);if(!nah)l.push(k)}}return l}
/* Die Höhe des Geländes am Haus, im Mittel: rund um den Umriss gemessen, einen halben Meter vor der Wand. → {mittel, tief, hoch, punkte} oder null, wo keines modelliert ist */
function gelaendeAm(U,d){
  const s=saum(U,Math.max(1,Math.round(.5/U.f)));if(!s.length||!d?.length)return null;const z=new Map(s.map(k=>[k,null]));
  for(let i=0;i<d.length;i+=9){const nz=(d[i+3]-d[i])*(d[i+7]-d[i+1])-(d[i+4]-d[i+1])*(d[i+6]-d[i]);if(Math.abs(nz)<1e-10)continue;felder(U,d,i,(k,h)=>{const v=z.get(k);if(v===null||v!==undefined&&h>v)z.set(k,h)})}
  const l=[...z.values()].filter(x=>x!==null);if(l.length<s.length*.5)return null;return {mittel:r3(l.reduce((a,b)=>a+b,0)/l.length),tief:r3(l.reduce((a,b)=>Math.min(a,b),Infinity)),hoch:r3(l.reduce((a,b)=>Math.max(a,b),-Infinity)),punkte:l.length};
}
/* Was sich im Grundriss überdeckt: [{id, d}] → [{a, b, flaeche}], ab m² */
function ueberdeckt(liste,box,{f=.1,ab=.25}={}){
  if(liste.length<2)return [];const R=raster(box[0],box[1],box[3],box[4],f,.1),wer=new Int32Array(R.b*R.h).fill(-1),paare=new Map();
  liste.forEach((x,n)=>{const M={...R,a:new Uint8Array(R.b*R.h)};lege(M,x.d);for(let k=0;k<M.a.length;k++)if(M.a[k]){if(wer[k]>=0&&wer[k]!==n){const s=wer[k]+'|'+n;paare.set(s,(paare.get(s)||0)+1)}wer[k]=n}});
  return [...paare].map(([s,n])=>{const [a,b]=s.split('|').map(Number);return {a:liste[a].id,b:liste[b].id,flaeche:r3(n*R.f*R.f)}}).filter(x=>x.flaeche>=ab).sort((x,y)=>y.flaeche-x.flaeche);
}
// Der Grundriss eines Körpers: seine Flächen, die nach oben schauen (Räume, Decken)
function grundriss(d,nach=1){const l=[];for(let i=0;i<d.length;i+=9){const nx=(d[i+4]-d[i+1])*(d[i+8]-d[i+2])-(d[i+5]-d[i+2])*(d[i+7]-d[i+1]),ny=(d[i+5]-d[i+2])*(d[i+6]-d[i])-(d[i+3]-d[i])*(d[i+8]-d[i+2]),nz=(d[i+3]-d[i])*(d[i+7]-d[i+1])-(d[i+4]-d[i+1])*(d[i+6]-d[i]),n=Math.hypot(nx,ny,nz);if(n>1e-12&&nz*nach/n>.5)for(let k=0;k<9;k++)l.push(d[i+k])}return Float32Array.from(l)}
return Object.freeze({koerper,mitte,raster,lege,felder,umriss,saum,gelaendeAm,ueberdeckt,grundriss});
});
