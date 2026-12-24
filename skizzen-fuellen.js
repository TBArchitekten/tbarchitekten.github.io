/* TBA Office · Skizzenbuch, Füllen (24.12.2026, Claude): aus dem Bild, das man sieht, die Fläche rings um einen Punkt, bis an die Linien, auch wenn die mit
   der Hand gezogen sind und sich nicht ganz schließen. Zurück kommt ein Umriss mit seinen Löchern, der bis unter die Linien reicht; ist die Fläche
   offen, die Stelle, an der sie ausläuft. Rechnet auf Bildpunkten, ohne DOM: window.TBA_SKIZZE_FUELLEN, in Node module.exports (Tests). */
(function(root){
'use strict';
const inh=l=>{let a=0;for(let i=0;i<l.length;i++){const p=l[i],q=l[(i+1)%l.length];a+=p[0]*q[1]-q[0]*p[1]}return a/2};
// Der Grundton an der Stelle: der häufigste Ton im kleinen Umkreis, damit ein Tippen dicht neben die Linie nicht die Linie nimmt
function grundton(d,w,h,x,y,r=5){const zahl=new Map();let best=null;for(let j=Math.max(0,y-r);j<=Math.min(h-1,y+r);j++)for(let i=Math.max(0,x-r);i<=Math.min(w-1,x+r);i++){const p=(j*w+i)*4,k=(d[p]>>4)<<8|(d[p+1]>>4)<<4|d[p+2]>>4,q=zahl.get(k)||{n:0,c:[d[p],d[p+1],d[p+2]]};q.n+=1+(i===x&&j===y?6:0);zahl.set(k,q);if(!best||q.n>best.n)best=q}return best.c}
// Wie weit es von jedem Punkt bis zur nächsten Linie ist, in Dritteln eines Bildpunkts (3-4-Abstand), höchstens MAX
const MAX=60000;
function abstaende(tinte,w,h){
  const d=new Uint16Array(w*h);for(let i=0;i<d.length;i++)d[i]=tinte[i]?0:MAX;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;let v=d[i];if(!v)continue;if(x&&d[i-1]+3<v)v=d[i-1]+3;if(y){if(d[i-w]+3<v)v=d[i-w]+3;if(x&&d[i-w-1]+4<v)v=d[i-w-1]+4;if(x<w-1&&d[i-w+1]+4<v)v=d[i-w+1]+4}d[i]=v}
  for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;let v=d[i];if(!v)continue;if(x<w-1&&d[i+1]+3<v)v=d[i+1]+3;if(y<h-1){if(d[i+w]+3<v)v=d[i+w]+3;if(x<w-1&&d[i+w+1]+4<v)v=d[i+w+1]+4;if(x&&d[i+w-1]+4<v)v=d[i+w-1]+4}d[i]=v}
  return d;
}
/* Von start aus alles, was weiter als r von jeder Linie liegt. → {da: Uint8Array, offen: bis an den Bildrand gelaufen, n} */
function flute(d,w,h,start,r){
  const da=new Uint8Array(w*h),st=new Int32Array(w*h);let n=0,s=0,offen=false;st[s++]=start;da[start]=1;
  while(s){const i=st[--s],x=i%w,y=(i-x)/w;n++;if(!x||!y||x===w-1||y===h-1)offen=true;if(x&&!da[i-1]&&d[i-1]>r){da[i-1]=1;st[s++]=i-1}if(x<w-1&&!da[i+1]&&d[i+1]>r){da[i+1]=1;st[s++]=i+1}if(y&&!da[i-w]&&d[i-w]>r){da[i-w]=1;st[s++]=i-w}if(y<h-1&&!da[i+w]&&d[i+w]>r){da[i+w]=1;st[s++]=i+w}}
  return {da,offen,n};
}
/* So viele Schritte nach außen. tinte: nur über Punkte ohne Linie; gegner: was sonst noch frei liegt, wächst mit, und in einer Lücke treffen sich beide in
   der Mitte: So läuft nichts durch eine offene Stelle hinaus. */
function wachse(da,w,h,schritte,tinte,gegner=null){
  const n=da.length,frei=j=>j>=0&&j<n&&(!tinte||!tinte[j]),rand=m=>{const l=[];for(let i=0;i<n;i++)if(da[i]===m){const x=i%w;if(x&&!da[i-1]||x<w-1&&!da[i+1]||i>=w&&!da[i-w]||i<n-w&&!da[i+w])l.push(i)}return l};
  if(gegner)for(let i=0;i<n;i++)if(!da[i]&&gegner[i])da[i]=2;const front=[rand(1),gegner?rand(2):[]];
  for(let k=0;k<schritte&&front[0].length;k++)for(const m of [1,2]){const neu=[],nimm=j=>{if(!da[j]){da[j]=m;neu.push(j)}};
    // Auch schräg, sonst blieben die Ecken leer; aber nie schräg durch eine Linie hindurch.
    for(const i of front[m-1]){const x=i%w,l=x>0,r=x<w-1,a=l&&frei(i-1),b=r&&frei(i+1),o=frei(i-w),u=frei(i+w);if(a)nimm(i-1);if(b)nimm(i+1);if(o)nimm(i-w);if(u)nimm(i+w);if(l&&(a||o)&&frei(i-w-1))nimm(i-w-1);if(r&&(b||o)&&frei(i-w+1))nimm(i-w+1);if(l&&(a||u)&&frei(i+w-1))nimm(i+w-1);if(r&&(b||u)&&frei(i+w+1))nimm(i+w+1)}front[m-1]=neu}
  if(gegner)for(let i=0;i<n;i++)if(da[i]===2)da[i]=0;
}
/* Bis zur Mitte der Linien: Eine dünne Linie ist selbst die Grenze, also reicht die Fläche bis zu ihrer Mitte; nebenan beginnt dort die nächste. Dicke,
   voll gezeichnete Wände zählen nicht dazu, unter sie schiebt sich die Fläche nur zwei Punkte weit. weit: halbe Dicke, bis zu der eine Linie dünn ist */
function mitte(da,tinte,w,h,weit){
  const n=da.length,schritte=von=>{const s=new Uint8Array(n).fill(255);let l=[];for(let i=0;i<n;i++)if(!tinte[i]&&von(i)){const x=i%w;if(x&&tinte[i-1]||x<w-1&&tinte[i+1]||i>=w&&tinte[i-w]||i<n-w&&tinte[i+w]){s[i]=0;l.push(i)}}for(let k=1;k<=Math.min(250,2*weit+1)&&l.length;k++){const neu=[];for(const i of l){const x=i%w;for(const j of [x?i-1:-1,x<w-1?i+1:-1,i-w,i+w<n?i+w:-1,x&&i>=w?i-w-1:-1,x<w-1&&i>=w?i-w+1:-1,x&&i+w<n?i+w-1:-1,x<w-1&&i+w<n?i+w+1:-1])if(j>=0&&tinte[j]&&s[j]>k){s[j]=k;neu.push(j)}}l=neu}return s};
  const a=schritte(i=>da[i]),b=schritte(i=>!da[i]);let zahl=0;for(let i=0;i<n;i++){if(da[i]){zahl++;continue}if(!tinte[i]||a[i]===255)continue;if(b[i]!==255&&a[i]+b[i]<=2*weit+1){if(a[i]<=b[i]){da[i]=1;zahl++}}else if(a[i]<=2)da[i]=1}
  return zahl;
}
/* Die Ränder einer Fläche aus Bildpunkten, als Vielecke: außen im Uhrzeigersinn (y nach unten), Löcher andersherum */
function raender(da,w,h){
  const in_=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&da[y*w+x],war=new Uint8Array(w*h),o=[],D=[[1,0],[0,1],[-1,0],[0,-1]],R=[[0,0],[-1,0],[-1,-1],[0,-1]],L=[[0,-1],[0,0],[-1,0],[-1,-1]];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(!da[y*w+x]||war[y*w+x]||in_(x,y-1))continue;
    const l=[];let vx=x,vy=y,r=0;do{if(r===0)war[vy*w+vx]=1;l.push([vx+D[r][0]/2,vy+D[r][1]/2]);vx+=D[r][0];vy+=D[r][1];const a=in_(vx+R[r][0],vy+R[r][1]),b=in_(vx+L[r][0],vy+L[r][1]);r=!a?(r+1)%4:b?(r+3)%4:r}while(!(vx===x&&vy===y&&r===0)&&l.length<4e6);o.push(l)}
  return o;
}
// Weniger Punkte, kein sichtbar anderer Verlauf (Douglas-Peucker, geschlossen)
function duenn(l,t){
  if(l.length<8)return l;let a=0,b=0,best=-1;for(let i=1;i<l.length;i++){const n=(l[i][0]-l[0][0])**2+(l[i][1]-l[0][1])**2;if(n>best){best=n;b=i}}const halt=new Uint8Array(l.length+1),p=i=>l[i%l.length],st=[[a,b],[b,l.length]];halt[a]=halt[b]=1;
  while(st.length){const [i,j]=st.pop();if(j-i<2)continue;const u=p(i),v=p(j),dx=v[0]-u[0],dy=v[1]-u[1],n=Math.hypot(dx,dy)||1;let m=-1,k=-1;for(let q=i+1;q<j;q++){const z=p(q),d=n<=1?Math.hypot(z[0]-u[0],z[1]-u[1]):Math.abs((z[0]-u[0])*dy-(z[1]-u[1])*dx)/n;if(d>m){m=d;k=q}}if(m>t){halt[k]=1;st.push([i,k],[k,j])}}
  return l.filter((_,i)=>halt[i]);
}
/* Wo es ausläuft: Von allen Wegen bis zum Rand der, dessen engste Stelle am weitesten ist; diese Stelle ist die Lücke. → {p, weit in Bildpunkten} */
function luecke(d,w,h,start){
  const n=w*h,wert=new Uint16Array(n),von=new Int32Array(n).fill(-1),EIMER=2048,je=3,f=i=>Math.min(EIMER-1,Math.floor(d[i]/je)),eimer=Array.from({length:EIMER},()=>[]);let hoch=f(start);eimer[hoch].push(start);wert[start]=hoch+1;von[start]=start;
  for(let k=hoch;k>=0;k--){const q=eimer[k];while(q.length){const i=q.pop(),x=i%w,y=(i-x)/w;if(wert[i]!==k+1)continue;if(!x||!y||x===w-1||y===h-1){let e=i,eng=i;while(von[e]!==e){e=von[e];if(wert[e]===wert[i])eng=e}return {p:[eng%w,Math.floor(eng/w)],weit:d[eng]*2/3}}
    for(const j of [i-1,i+1,i-w,i+w]){if(!d[j])continue;const v=Math.min(k,f(j));if(v+1>wert[j]){wert[j]=v+1;von[j]=i;eimer[v].push(j)}}}}
  return null;
}
/* bild: {width,height,data} wie von getImageData, p: der Punkt darin. weit: so breite Lücken gelten als geschlossen (Bildpunkte), klein: Löcher unter dieser
   Fläche werden mitgefüllt, etwa das Innere eines Buchstabens, fein: Genauigkeit des Umrisses, linie: halbe Dicke, bis zu der eine Linie dünn ist.
   → {umriss, loecher, n: ihre Größe in Bildpunkten} oder {offen:{p,weit}} oder null, wenn dort keine Fläche ist */
function fuelle(bild,p,{weit=8,ton=30,klein=900,fein=.9,linie=5}={}){
  const {width:w,height:h,data}=bild,x0=Math.round(p[0]),y0=Math.round(p[1]);if(!(x0>=0&&y0>=0&&x0<w&&y0<h))return null;const c=grundton(data,w,h,x0,y0),tinte=new Uint8Array(w*h);
  for(let i=0,q=0;i<tinte.length;i++,q+=4)if(Math.abs(data[q]-c[0])>ton||Math.abs(data[q+1]-c[1])>ton||Math.abs(data[q+2]-c[2])>ton)tinte[i]=1;
  const d=abstaende(tinte,w,h),bei=r=>{let best=null;const um=Math.ceil(r/3)+6;for(let y=Math.max(0,y0-um);y<=Math.min(h-1,y0+um);y++)for(let x=Math.max(0,x0-um);x<=Math.min(w-1,x0+um);x++){const i=y*w+x;if(d[i]<=r)continue;const n=(x-x0)**2+(y-y0)**2;if(!best||n<best.n)best={n,i}}return best?.i??-1};
  let erste=null;for(const r of [...new Set([weit*1.5,weit*.75,3,0].map(Math.round))]){
    const s=bei(r);if(s<0)continue;const f=flute(d,w,h,s,r);if(f.offen){erste=erste||s;if(r===0)break;continue}if(f.n<12)continue;
    const andere=new Uint8Array(w*h);for(let i=0;i<andere.length;i++)andere[i]=d[i]>r&&!f.da[i]?1:0;wachse(f.da,w,h,Math.ceil(r/3*2.5)+2,tinte,andere);const n=mitte(f.da,tinte,w,h,Math.round(linie));const l=raender(f.da,w,h).map(q=>({q,a:inh(q)})).sort((a,b)=>Math.abs(b.a)-Math.abs(a.a)),aussen=l[0],rund=q=>duenn(q,fein).map(z=>[Math.round(z[0]*100)/100,Math.round(z[1]*100)/100]);
    return {umriss:rund(aussen.q),loecher:l.slice(1).filter(z=>Math.sign(z.a)!==Math.sign(aussen.a)&&Math.abs(z.a)>=klein).map(z=>rund(z.q)),n};
  }
  if(erste===null)return null;const e=luecke(d,w,h,erste);return {offen:e||{p:[x0,y0],weit:Infinity}};
}
const api=Object.freeze({fuelle,raender,duenn,abstaende});root.TBA_SKIZZE_FUELLEN=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
