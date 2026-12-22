/* TBA Office · Der Plan des Fachplaners auf unserem (22.12.2026, Claude; Edgar Martínez: «como Planfred, pero 10 veces mejor»). Wer Leitungen
   zeichnet, legt unseren Grundriss darunter. Hier findet das Office, wo er liegt, und daran, auf welchem Stand gezeichnet wurde: Sind zwei
   Fassungen von uns verschieden, zeigt sein Plan die Wände der einen oder der anderen. Das sagt die Zeichnung, auch wenn im Plankopf nichts
   dazu steht. Gerechnet wird auf dem eigenen Rechner, ohne KI; was nicht eindeutig ist, bleibt «unklar».
   Bilder: Graustufen (Uint8Array, 0 schwarz), alle im selben wirklichen Maßstab. Ohne DOM: window.TBA_PLANLAGE, module.exports. */
(function(root){
'use strict';
// Ab wie viel Unterschied zur Umgebung ein Punkt gezeichnet ist: alles, was man sieht; bei unseren Plänen zuerst nur die kräftigen Linien, die Wände.
const ZART=14,KRAEFTIG=[120,60,ZART];
// Schnelle Fourier-Transformation, zwei Dimensionen, n eine Zweierpotenz
function fft1(re,im,n,ab,schritt,um){
  for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){const p=ab+i*schritt,q=ab+j*schritt;let t=re[p];re[p]=re[q];re[q]=t;t=im[p];im[p]=im[q];im[q]=t}}
  for(let l=2;l<=n;l<<=1){const a=(um?2:-2)*Math.PI/l,wr=Math.cos(a),wi=Math.sin(a),h=l>>1;for(let i=0;i<n;i+=l){let cr=1,ci=0;for(let k=0;k<h;k++){const p=ab+(i+k)*schritt,q=p+h*schritt,x=re[q]*cr-im[q]*ci,y=re[q]*ci+im[q]*cr;re[q]=re[p]-x;im[q]=im[p]-y;re[p]+=x;im[p]+=y;const t=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=t}}}
}
function fft2(re,im,n,um=false){for(let y=0;y<n;y++)fft1(re,im,n,y*n,1,um);for(let x=0;x<n;x++)fft1(re,im,n,x,n,um)}

/* Was gezeichnet ist: 1 je Punkt, der dunkler ist als seine Umgebung. So zählt auch der blasse Architekturplan, den Fachplaner unter ihre
   Leitungen legen, und eine getönte Fläche zählt nicht. Blattrahmen, Falzmarken und Plankopf fallen weg, sonst legt sich Rahmen auf Rahmen. */
function kontrast(g,w,h,r=3){
  const a=new Uint8Array(w*h),o=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0,z=y*w;x<w;x++){let m=0;for(let k=Math.max(0,x-r),e=Math.min(w-1,x+r);k<=e;k++)if(g[z+k]>m)m=g[z+k];a[z+x]=m}
  for(let y=0;y<h;y++){const v=Math.max(0,y-r),e=Math.min(h-1,y+r);for(let x=0;x<w;x++){let m=0;for(let k=v;k<=e;k++){const q=a[k*w+x];if(q>m)m=q}o[y*w+x]=m-g[y*w+x]}}return o;
}
function tinte(g,w,h,{kopf=true,ab=ZART,k=null}={}){
  const t=new Uint8Array(w*h),rx=Math.round(w*.035),ry=Math.round(h*.045),d=k||kontrast(g,w,h);
  for(let y=ry;y<h-ry;y++)for(let x=rx;x<w-rx;x++){if(kopf&&x>w*.78&&y>h*.55)continue;if(d[y*w+x]>=ab)t[y*w+x]=1}
  for(let y=0;y<h;y++){if(y>h*.14&&y<h*.86)continue;let n=0;for(let x=0;x<w;x++)n+=t[y*w+x];if(n>w*.4)for(let k=-2;k<=2;k++)if(y+k>=0&&y+k<h)t.fill(0,(y+k)*w,(y+k+1)*w)}
  for(let x=0;x<w;x++){if(x>w*.14&&x<w*.86)continue;let n=0;for(let y=0;y<h;y++)n+=t[y*w+x];if(n>h*.4)for(let k=-2;k<=2;k++)if(x+k>=0&&x+k<w)for(let y=0;y<h;y++)t[y*w+x+k]=0}
  return {t,w,h};
}
// Unsere Linien: nur die kräftigen, wenn es genug davon gibt
function waende(g,w,h,o={}){const k=kontrast(g,w,h);let b;for(const ab of KRAEFTIG){b=tinte(g,w,h,{...o,ab,k});let n=0;for(const v of b.t)n+=v;if(n>=2500)break}return b}
// Gröber: Anteil dunkler Punkte je Feld von f × f
function grob({t,w,h},f){const W=Math.ceil(w/f),H=Math.ceil(h/f),o=new Float32Array(W*H);for(let y=0;y<h;y++)for(let x=0,z=Math.floor(y/f)*W;x<w;x++)if(t[y*w+x])o[z+Math.floor(x/f)]++;for(let i=0;i<o.length;i++)o[i]=Math.min(1,o[i]/f);return {d:o,w:W,h:H}}
function weit({t,w,h},r=1){const a=new Uint8Array(w*h),b=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(t[y*w+x])for(let k=Math.max(0,x-r);k<=Math.min(w-1,x+r);k++)a[y*w+k]=1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(a[y*w+x])for(let k=Math.max(0,y-r);k<=Math.min(h-1,y+r);k++)b[k*w+x]=1;return b}
const drehe=({t,w,h},q)=>{if(!q)return {t,w,h};const o=new Uint8Array(w*h),W=q===2?w:h,H=q===2?h:w;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(t[y*w+x]){const [X,Y]=q===1?[h-1-y,x]:q===2?[w-1-x,h-1-y]:[y,w-1-x];o[Y*W+X]=1}return {t:o,w:W,h:H}};
// Wohin unser Plan im anderen verschoben ist: die Orte, an denen sich beide Muster am deutlichsten decken (Phasenkorrelation).
function orte(a,b,f){
  const A=grob(a,f),B=grob(b,f);let n=64;while(n<Math.max(A.w+B.w,A.h+B.h)&&n<2048)n<<=1;
  const re=new Float64Array(n*n),im=new Float64Array(n*n);   // beide Bilder in einer Transformation: eines reell, eines imaginär
  const setze=(z,q)=>{let m=0;for(const v of q.d)m+=v;m/=q.d.length;for(let y=0;y<Math.min(n,q.h);y++)for(let x=0;x<Math.min(n,q.w);x++)z[y*n+x]=q.d[y*q.w+x]-m};setze(re,A);setze(im,B);fft2(re,im,n);
  const kr=new Float64Array(n*n),ki=new Float64Array(n*n);let top=0;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,j=((n-y)&(n-1))*n+((n-x)&(n-1)),ar=(re[i]+re[j])/2,ai=(im[i]-im[j])/2,br=(im[i]+im[j])/2,bi=(re[j]-re[i])/2;kr[i]=ar*br+ai*bi;ki[i]=ar*bi-ai*br;top=Math.max(top,Math.hypot(kr[i],ki[i]))}
  for(let i=0;i<kr.length;i++){const m=Math.sqrt(Math.hypot(kr[i],ki[i])*top)+top*1e-4;kr[i]/=m;ki[i]/=m}fft2(kr,ki,n,true);
  const l=[];for(let k=0;k<8;k++){let b0=-Infinity,w=0;for(let i=0;i<kr.length;i++)if(kr[i]>b0){b0=kr[i];w=i}const x=w%n,y=(w-x)/n;l.push({dx:(x>n/2?x-n:x)*f,dy:(y>n/2?y-n:y)*f,wert:b0});for(let v=-3;v<=3;v++)for(let u=-3;u<=3;u++)kr[((y+v+n)&(n-1))*n+((x+u+n)&(n-1))]=-Infinity}
  return l;
}
// Stichprobe unserer Punkte, gleichmäßig über das Blatt
function probe({t,w,h},hoechstens=16000){let n=0;for(const v of t)n+=v;const je=Math.max(1,n/hoechstens),p=[];let k=0;for(let i=0;i<t.length;i++)if(t[i]&&(k+=1)>=je){k-=je;p.push(i%w,Math.floor(i/w))}return p}
const deckung=(p,b,w,h,dx,dy)=>{let n=0;const z=p.length/2;for(let i=0;i<p.length;i+=2){const x=p[i]+dx,y=p[i+1]+dy;if(x>=0&&y>=0&&x<w&&y<h&&b[y*w+x])n++}return z?n/z:0};
/* unser, ihr: {g,w,h} im selben Maßstab. → {dx,dy,dreh (Vierteldrehungen),deckung,zufall,sicher} oder null: Punkt x,y bei uns liegt im (gedrehten)
   anderen Plan bei x+dx, y+dy. deckung: Anteil unserer Linien, die dort auch stehen; zufall: was ein beliebiger Ort hätte. */
function passe(unser,ihr,{feld=0,kopf=true}={}){
  const a=waende(unser.g,unser.w,unser.h,{kopf}),b0=tinte(ihr.g,ihr.w,ihr.h,{kopf}),f=feld||Math.max(2,Math.round(Math.max(a.w,a.h)/420)),p=probe(a);if(p.length<800)return null;let best=null;
  for(const q of [0,1,3,2]){
    const b=drehe(b0,q),bw=weit(b,1);let hier=null;
    for(const o of orte(a,b,f)){let m={deckung:-1};for(let v=-f;v<=f;v+=2)for(let u=-f;u<=f;u+=2){const d=deckung(p,bw,b.w,b.h,o.dx+u,o.dy+v);if(d>m.deckung)m={dx:o.dx+u,dy:o.dy+v,deckung:d}}
      if(!hier||m.deckung>hier.deckung)hier=m}
    // Zuletzt auf den Punkt genau: Die Linien ohne Rand entscheiden, sonst läge der Plan am Rand der Toleranz.
    {const {dx,dy}=hier;let g=-1;for(let v=-3;v<=3;v++)for(let u=-3;u<=3;u++){const d=deckung(p,bw,b.w,b.h,dx+u,dy+v),e=d+deckung(p,b.t,b.w,b.h,dx+u,dy+v);if(e>g){g=e;hier={dx:dx+u,dy:dy+v,deckung:d}}}}
    const z=[];for(let i=0;i<24;i++){const r=f*(3+i%5),w=i*2.399;z.push(deckung(p,bw,b.w,b.h,Math.round(hier.dx+r*Math.cos(w)),Math.round(hier.dy+r*Math.sin(w))))}z.sort((x,y)=>x-y);hier={...hier,dreh:q,zufall:z[18],b};
    hier.sicher=hier.deckung>.3&&hier.deckung-hier.zufall>.16;if(!best||hier.deckung-hier.zufall>best.deckung-best.zufall)best=hier;if(hier.sicher)break;
  }
  return best;
}
// Buchstaben und Zahlen zählen beim Vergleich nicht: Sie wandern, ohne dass sich das Haus ändert, und der Fachplaner blendet sie oft aus.
function ohneSchrift({t,w,h},klein=15){
  const o=t.slice(),weg=new Uint8Array(w*h),st=new Int32Array(w*h);
  for(let s=0;s<o.length;s++)if(o[s]&&!weg[s]){let n=0,k=0,x0=w,x1=0,y0=h,y1=0;st[n++]=s;weg[s]=1;while(k<n){const i=st[k++],x=i%w,y=(i-x)/w;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){const X=x+u,Y=y+v,j=Y*w+X;if(X>=0&&Y>=0&&X<w&&Y<h&&o[j]&&!weg[j]){weg[j]=1;st[n++]=j}}}if(Math.max(x1-x0,y1-y0)<klein)for(let q=0;q<n;q++)o[st[q]]=0}
  return {t:o,w,h};
}
/* Auf welcher unserer Fassungen liegt sein Plan? fassungen: [{index,datum,g,w,h}], die gültige zuerst; lage: von passe(). Gemessen wird jede
   Fassung an dem, was sie anders zeigt als die übrigen. → {stand:'aktuell'|'ueberholt'|'gleich'|'unklar', auf (Nummer der Fassung), anders} */
function grundlage(fassungen,ihr,lage,{genug=60}={}){
  if(!lage?.sicher||!fassungen.length)return {stand:'unklar',auf:-1,anders:0};if(fassungen.some(x=>x.w!==fassungen[0].w||x.h!==fassungen[0].h))return {stand:'unklar',auf:-1,anders:0};
  const bild=fassungen.map(x=>ohneSchrift(waende(x.g,x.w,x.h))),breit=fassungen.map(x=>weit(tinte(x.g,x.w,x.h),2)),bw=weit(lage.b,1),{w,h}=bild[0],nur=(i,k)=>{const l=[],t=bild[i].t;for(let j=0;j<t.length;j++)if(t[j]&&!breit[k][j])l.push(j%w,(j-j%w)/w);return l};
  // Fassungen ohne Unterschied sind dieselbe Grundlage; die jüngste steht für alle.
  const kopf=[];fassungen.forEach((_,i)=>{if(!kopf.some(k=>nur(i,k).length/2+nur(k,i).length/2<genug))kopf.push(i)});if(kopf.length<2)return {stand:'gleich',auf:0,anders:0};
  const wert=kopf.map(i=>{const l=[];for(let j=0,t=bild[i].t;j<t.length;j++)if(t[j]&&kopf.some(k=>k!==i&&!breit[k][j]))l.push(j%w,(j-j%w)/w);return {i,n:l.length/2,d:l.length>=60?deckung(l,bw,lage.b.w,lage.b.h,lage.dx,lage.dy):null}}),anders=Math.max(...wert.map(x=>x.n));
  const mit=wert.filter(x=>x.d!==null).sort((a,b)=>b.d-a.d),[a,b]=mit;let auf=-1;
  if(a&&b){if(a.d>.4&&a.d-b.d>.3)auf=a.i}
  else if(a)auf=a.d>.6?a.i:a.d<.25?wert.find(x=>x.i!==a.i).i:-1;   // nur eine zeigt etwas Eigenes: Steht es auch bei ihm, ist es diese, fehlt es, die andere
  return auf<0?{stand:'unklar',auf,anders}:{stand:auf===0?'aktuell':'ueberholt',auf,anders};
}
/* Beide übereinander als RGBA, in der Größe unseres Plans: grau steht in beiden, rot nur bei uns, blau nur bei ihm. */
function ueberlagern(unser,ihr,lage){
  const {g,w,h}=unser,sichtbar=(x,W,H)=>({t:kontrast(x,W,H).map((v,i)=>v>=ZART||x[i]<200?1:0),w:W,h:H}),b=drehe(sichtbar(ihr.g,ihr.w,ihr.h),lage.dreh),bw=weit(b,1),a=sichtbar(g,w,h),aw=weit(a,1),o=new Uint8ClampedArray(w*h*4);
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){const X=x+lage.dx,Y=y+lage.dy,drin=X>=0&&Y>=0&&X<b.w&&Y<b.h,k=drin?Y*b.w+X:-1,un=a.t[i]===1,ih=drin&&b.t[k]===1,j=i*4;let r=255,gr=255,bl=255;
    if(un&&(!drin||!bw[k])){r=205;gr=40+g[i]*.6;bl=40+g[i]*.6}else if(ih&&!aw[i]){r=0;gr=96;bl=205}else if(un||ih){r=gr=bl=150}o[j]=r;o[j+1]=gr;o[j+2]=bl;o[j+3]=255}
  return o;
}
// Unsere Fassungen liegen selten auf den Punkt gleich auf dem Blatt: jede ältere an die gültige schieben. Was nicht passt, fällt heraus.
function ausgerichtet(fassungen){
  const [n,...alt]=fassungen,out=[{...n,nr:0}];alt.forEach((f,i)=>{const l=passe(n,f);if(!l?.sicher||l.dreh)return;const g=new Uint8Array(n.w*n.h).fill(255);for(let y=0;y<n.h;y++){const Y=y+l.dy;if(Y<0||Y>=f.h)continue;for(let x=0;x<n.w;x++){const X=x+l.dx;if(X>=0&&X<f.w)g[y*n.w+x]=f.g[Y*f.w+X]}}out.push({...f,g,w:n.w,h:n.h,nr:i+1})});return out;
}
/* Der ganze Weg: unsere = [{fassungen:[{g,w,h}]}] (je Grundriss die Fassungen, die gültige zuerst), ihr = {g,w,h}. → {plan (Nummer in
   unsere), dx, dy, dreh, deckung, stand, auf} oder null, wenn unser Grundriss in seinem Plan nicht zu finden ist. */
function finde(unsere,ihr){
  let best=null;unsere.forEach((u,i)=>{if(best?.klar)return;const l=u.fassungen[0]?passe(u.fassungen[0],ihr):null;if(l?.sicher&&(!best||l.deckung-l.zufall>best.l.deckung-best.l.zufall))best={i,l,klar:l.deckung>.7&&l.deckung-l.zufall>.35}});if(!best)return null;
  const f=ausgerichtet(unsere[best.i].fassungen),g=f.length>1?grundlage(f,ihr,best.l):{stand:'gleich',auf:0,anders:0},{l}=best;return {plan:best.i,dx:l.dx,dy:l.dy,dreh:l.dreh,deckung:Math.round(l.deckung*100)/100,stand:unsere[best.i].fassungen.length>1&&f.length<2?'unklar':g.stand,auf:g.auf<0?-1:f[g.auf].nr};
}
const api={passe,grundlage,ausgerichtet,finde,ueberlagern,tinte,waende,fft2};
// Als Worker geladen (austausch-eingang.js) rechnet dieselbe Datei neben der Seite her.
if(typeof importScripts==='function'&&typeof document==='undefined')root.onmessage=e=>{const {nr,was,unsere,unser,ihr,lage}=e.data;try{root.postMessage({nr,wert:was==='ueberlagern'?ueberlagern(unser,ihr,lage):finde(unsere,ihr)})}catch(x){root.postMessage({nr,fehler:String(x?.message||x)})}};
root.TBA_PLANLAGE=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
