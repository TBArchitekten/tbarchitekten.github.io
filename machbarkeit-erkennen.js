/* TBA Office · Machbarkeit: einen farbigen Bebauungsplan erkennen (22.12.2026, Claude, Auftrag Edgar Martínez: selbst gebaut).
   Liest aus den Bildpunkten einer Planseite, ohne KI und ohne Netz, was die Planzeichenverordnung in Farbe zeigt: Baugrenzen (blau),
   Punktlinien, die ein Baufenster in Teile mit eigener Höhe teilen, das Baugebiet, Grün- und Verkehrsflächen, und graue Häuser der
   Umgebung. Dazu «Antippen»: eine Fläche, die von Linien umschlossen ist. Alles sind Vorschläge; geprüft wird im Plan.
   Koordinaten in Bildpunkten, y nach unten. Ohne DOM: im Browser window.TBA_MB_ERKENNEN, in Node module.exports (Tests). */
(function(root){
'use strict';
const BLAU=1,WARM=2,GELB=3,GRUEN=4,GRAU=5,BAUM=6;
// Farbe eines Bildpunkts: Farbton in Grad, Sättigung und Helligkeit 0 bis 1.
function ton(r,g,b){const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;if(!d)return [0,0,mx/255];const h=mx===r?((g-b)/d+6)%6:mx===g?(b-r)/d+2:(r-g)/d+4;return [h*60,d/mx,mx/255]}
function farbe(r,g,b){
  const [h,s,v]=ton(r,g,b);
  if(s<.1)return v>.56&&v<.87?GRAU:0;
  if(h>=188&&h<=238&&s>.35&&v>.27&&v<.86)return BLAU;
  if((h<=27||h>=348)&&s>.24&&v>.5)return WARM;
  if(h>35&&h<=54&&s>.4&&v>.72)return GELB;
  if(h>54&&h<=100&&s>.24&&v>.55)return GRUEN;
  if(h>100&&h<=170&&s>.35&&v>.24&&v<.8)return BAUM;
  return 0;
}
function klassen({data,width:w,height:h}){const k=new Uint8Array(w*h),hell=new Uint8Array(w*h);for(let i=0,j=0;i<k.length;i++,j+=4){const r=data[j],g=data[j+1],b=data[j+2];k[i]=farbe(r,g,b);hell[i]=Math.max(r,g,b)}return {k,hell,w,h}}
const maske=(k,f)=>{const m=new Uint8Array(k.length);for(let i=0;i<k.length;i++)m[i]=f(k[i])?1:0;return m};

// Größer und kleiner machen mit einem Quadrat der Halbweite r, zeilen- und spaltenweise mit einem laufenden Zähler.
function dehne(m,w,h,r){
  if(r<1)return m.slice();const a=new Uint8Array(m.length),b=new Uint8Array(m.length);
  for(let y=0;y<h;y++){let n=0;const o=y*w;for(let x=0;x<Math.min(r,w);x++)n+=m[o+x];for(let x=0;x<w;x++){if(x+r<w)n+=m[o+x+r];if(x-r-1>=0)n-=m[o+x-r-1];a[o+x]=n>0?1:0}}
  for(let x=0;x<w;x++){let n=0;for(let y=0;y<Math.min(r,h);y++)n+=a[y*w+x];for(let y=0;y<h;y++){if(y+r<h)n+=a[(y+r)*w+x];if(y-r-1>=0)n-=a[(y-r-1)*w+x];b[y*w+x]=n>0?1:0}}
  return b;
}
const kehre=m=>{const o=new Uint8Array(m.length);for(let i=0;i<m.length;i++)o[i]=m[i]?0:1;return o};
const schrumpfe=(m,w,h,r)=>kehre(dehne(kehre(m),w,h,r)),schliesse=(m,w,h,r)=>schrumpfe(dehne(m,w,h,r),w,h,r),oeffne=(m,w,h,r)=>dehne(schrumpfe(m,w,h,r),w,h,r);

// Zusammenhängende Flächen (4er-Nachbarschaft) mit Kasten und Größe.
function teile(m,w,h,min=1){
  const nr=new Int32Array(m.length),out=[],stapel=new Int32Array(m.length);let n=0;
  for(let i=0;i<m.length;i++){
    if(!m[i]||nr[i])continue;n++;let sp=0,a=0,x0=w,x1=0,y0=h,y1=0,sx=0,sy=0;stapel[sp++]=i;nr[i]=n;
    while(sp){const p=stapel[--sp],x=p%w,y=(p-x)/w;a++;sx+=x;sy+=y;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
      if(x>0&&m[p-1]&&!nr[p-1]){nr[p-1]=n;stapel[sp++]=p-1}if(x<w-1&&m[p+1]&&!nr[p+1]){nr[p+1]=n;stapel[sp++]=p+1}if(y>0&&m[p-w]&&!nr[p-w]){nr[p-w]=n;stapel[sp++]=p-w}if(y<h-1&&m[p+w]&&!nr[p+w]){nr[p+w]=n;stapel[sp++]=p+w}}
    if(a>=min)out.push({nr:n,a,x0,x1,y0,y1,x:sx/a,y:sy/a});
  }
  return {nr,liste:out};
}
// Äußerer Umriss einer Fläche entlang der Kanten der Bildpunkte, im Uhrzeigersinn auf dem Bild.
function umriss(da,w,h,t){
  let s=-1;for(let x=t.x0;x<=t.x1;x++)if(da(x,t.y0)){s=x;break}if(s<0)return [];
  const p=[],start=[s,t.y0];let x=s,y=t.y0,r=0;// r: 0 rechts, 1 unten, 2 links, 3 oben; die Fläche liegt rechts der Laufrichtung
  const DX=[1,0,-1,0],DY=[0,1,0,-1],voll=(cx,cy)=>cx>=0&&cy>=0&&cx<w&&cy<h&&da(cx,cy);
  for(let n=0;n<4*(w+h)*40;n++){
    p.push([x,y]);x+=DX[r];y+=DY[r];if(x===start[0]&&y===start[1])break;
    // Zellen links vorn und rechts vorn an der neuen Ecke
    const lv=r===0?voll(x,y-1):r===1?voll(x,y):r===2?voll(x-1,y):voll(x-1,y-1),rv=r===0?voll(x,y):r===1?voll(x-1,y):r===2?voll(x-1,y-1):voll(x,y-1);
    if(lv)r=(r+3)%4;else if(!rv)r=(r+1)%4;
  }
  return p;
}
const flaeche=p=>{let a=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];a+=p[i][0]*q[1]-q[0]*p[i][1]}return Math.abs(a/2)};
function huelle(p){
  const q=[...p].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(q.length<3)return q;const k=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lauf=l=>{const o=[];for(const c of l){while(o.length>1&&k(o.at(-2),o.at(-1),c)<=0)o.pop();o.push(c)}o.pop();return o};
  return [...lauf(q),...lauf(q.reverse())];
}
// Kleinstes Rechteck um eine Punktwolke: eine Seite liegt immer auf der Hülle.
function rechteck(p){
  const q=huelle(p);let best=null;for(let i=0;i<q.length;i++){
    const a=q[i],b=q[(i+1)%q.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1)continue;const u=[(b[0]-a[0])/l,(b[1]-a[1])/l],v=[-u[1],u[0]];let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
    for(const c of q){const s=c[0]*u[0]+c[1]*u[1],t=c[0]*v[0]+c[1]*v[1];if(s<u0)u0=s;if(s>u1)u1=s;if(t<v0)v0=t;if(t>v1)v1=t}
    const f=(u1-u0)*(v1-v0);if(!best||f<best.f)best={f,u,v,u0,u1,v0,v1};
  }
  return best&&{u:best.u,v:best.v,u0:best.u0,u1:best.u1,v0:best.v0,v1:best.v1,l:best.u1-best.u0,b:best.v1-best.v0,f:best.f,huelle:flaeche(q)};
}
const punkt=(r,s,t)=>[r.u[0]*s+r.v[0]*t,r.u[1]*s+r.v[1]*t],ecken=(r,u0=r.u0,u1=r.u1,v0=r.v0,v1=r.v1)=>[punkt(r,u0,v0),punkt(r,u1,v0),punkt(r,u1,v1),punkt(r,u0,v1)];
// Umriss auf seine Ecken bringen (Douglas-Peucker, geschlossen).
function vereinfache(p,tol){
  if(p.length<4)return p;let i0=0,i1=0,d=-1;for(let i=1;i<p.length;i++){const e=(p[i][0]-p[0][0])**2+(p[i][1]-p[0][1])**2;if(e>d){d=e;i1=i}}d=-1;for(let i=0;i<p.length;i++){const e=(p[i][0]-p[i1][0])**2+(p[i][1]-p[i1][1])**2;if(e>d){d=e;i0=i}}
  const zug=(a,b)=>{const l=[];for(let i=a;;i=(i+1)%p.length){l.push(p[i]);if(i===b)break}return l};
  const dp=l=>{const an=new Uint8Array(l.length);an[0]=an[l.length-1]=1;const st=[[0,l.length-1]];while(st.length){const [a,b]=st.pop();if(b-a<2)continue;const A=l[a],B=l[b],dx=B[0]-A[0],dy=B[1]-A[1],n=Math.hypot(dx,dy)||1;let m=0,k=-1;for(let i=a+1;i<b;i++){const e=n>1?Math.abs((l[i][0]-A[0])*dy-(l[i][1]-A[1])*dx)/n:Math.hypot(l[i][0]-A[0],l[i][1]-A[1]);if(e>m){m=e;k=i}}if(m>tol){an[k]=1;st.push([a,k],[k,b])}}return l.filter((_,i)=>an[i])};
  if(i0===i1)return p;return [...dp(zug(i0,i1)).slice(0,-1),...dp(zug(i1,i0)).slice(0,-1)];
}

/* Kurze Stücke zwischen zwei langen Kanten sind meist ein Grenzpunkt, ein Baum oder ein Buchstabe auf der Ecke: Die langen Kanten laufen
   weiter, bis sie sich treffen. Fluchten sie, werden sie eine. Was dabei zu weit weg läge, bleibt, wie es ist. */
function kantenEcken(p,kurz,weit,unsicher=()=>false){
  const len=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]),n=p.length;if(n<5)return p;const lang=p.map((a,i)=>len(a,p[(i+1)%n])>=kurz&&!unsicher(a,p[(i+1)%n])),erste=lang.indexOf(true);if(erste<0||lang.filter(Boolean).length<3)return p;
  const k=[];for(let j=0;j<n;j++){const i=(erste+j)%n;if(lang[i])k.push({a:p[i],b:p[(i+1)%n],lauf:[]});else k.at(-1).lauf.push(p[(i+1)%n])}
  const out=[];for(let i=0;i<k.length;i++){
    const A=k[i],B=k[(i+1)%k.length];if(!A.lauf.length){out.push(A.b);continue}
    const d1=[A.b[0]-A.a[0],A.b[1]-A.a[1]],d2=[B.b[0]-B.a[0],B.b[1]-B.a[1]],q=d1[0]*d2[1]-d1[1]*d2[0],si=q/(Math.hypot(...d1)*Math.hypot(...d2)),mitte=[(A.b[0]+B.a[0])/2,(A.b[1]+B.a[1])/2];
    if(Math.abs(si)<.12){const ab=Math.abs((B.a[0]-A.a[0])*d1[1]-(B.a[1]-A.a[1])*d1[0])/Math.hypot(...d1);if(ab>kurz*.6)out.push(A.b,B.a);else if(ab>kurz*.15)out.push(mitte);continue}
    const t=((B.a[0]-A.a[0])*d2[1]-(B.a[1]-A.a[1])*d2[0])/q,x=[A.a[0]+d1[0]*t,A.a[1]+d1[1]*t];if(len(x,mitte)<=weit&&t>.5)out.push(x);else out.push(A.b,...A.lauf.slice(0,-1),B.a);
  }
  return out.length>=3?out:p;
}

// ---------- Baufenster ----------
/* Baugrenzen sind schmal; breite blaue Flächen (Wasser) fallen vorher weg. Ein Umriss, der sein kleinstes Rechteck füllt, ist ein Rechteck,
   auch wenn ein Baum oder eine Schrift die Linie unterbricht. Sonst gilt die umschlossene Fläche. Maßgebend ist der äußere Rand der Linie. */
function baufenster(K,m,mm){
  const {k,w,h}=K,blau=maske(k,x=>x===BLAU),breit=Math.max(3,Math.round(1.6*mm)),dick=dehne(oeffne(blau,w,h,breit),w,h,3);for(let i=0;i<blau.length;i++)if(dick[i])blau[i]=0;
  const zu=schliesse(blau,w,h,Math.max(2,Math.round(1.25*mm))),T=teile(zu,w,h,Math.round(8*mm)),out=[];
  for(const t of T.liste){
    if(Math.max(t.x1-t.x0,t.y1-t.y0)*m<6)continue;const da=(x,y)=>T.nr[y*w+x]===t.nr,p=umriss(da,w,h,t);if(p.length<8)continue;const r=rechteck(p);
    if(!r||Math.min(r.l,r.b)*m<4)continue;
    // Wie viel vom Umfang ist wirklich gezeichnet: an jeder Seite in kurzen Abständen nach Blau suchen.
    const seiten=ecken(r),band=Math.max(3,Math.round(1.4*mm));let da0=0,alle=0;for(let i=0;i<4;i++){const a=seiten[i],b=seiten[(i+1)%4],n=Math.max(8,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/6));for(let j=0;j<=n;j++){const x=a[0]+(b[0]-a[0])*j/n,y=a[1]+(b[1]-a[1])*j/n;alle++;let treffer=false;for(let dy=-band;dy<=band&&!treffer;dy+=2)for(let dx=-band;dx<=band;dx+=2){const X=Math.round(x+dx),Y=Math.round(y+dy);if(X>=0&&Y>=0&&X<w&&Y<h&&zu[Y*w+X]){treffer=true;break}}if(treffer)da0++}}
    if(r.huelle/r.f>.94&&da0/alle>.78){out.push({p:ecken(r),r,rechteck:true});continue}
    const loch=innen(da,t,w,h);if(!loch)continue;const q=vereinfache(umriss(loch.da,w,h,loch.t),Math.max(1.5,.45*mm));if(q.length>=4&&flaeche(q)*m*m>=20)out.push({p:q,r:null,rechteck:false});
  }
  return out;
}
// Was eine geschlossene Linie umschließt: vom Rand des Kastens her auffüllen, übrig bleibt das Innere samt Linie.
function innen(da,t,w,h){
  const x0=t.x0-1,y0=t.y0-1,W=t.x1-t.x0+3,H=t.y1-t.y0+3,f=new Uint8Array(W*H),st=[0];f[0]=1;const zu=(x,y)=>{const X=x+x0,Y=y+y0;return X>=0&&Y>=0&&X<w&&Y<h&&da(X,Y)};
  while(st.length){const p=st.pop(),x=p%W,y=(p-x)/W;for(const [a,b] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]])if(a>=0&&b>=0&&a<W&&b<H&&!f[b*W+a]&&!zu(a,b)){f[b*W+a]=1;st.push(b*W+a)}}
  let n=0,linie=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(!f[y*W+x]){if(zu(x,y))linie++;else n++}if(n<linie*.6)return null;
  return {t,da:(X,Y)=>{const x=X-x0,y=Y-y0;return x>=0&&y>=0&&x<W&&y<H&&!f[y*W+x]}};
}
// ---------- Zonen: die Punktlinie (PlanZV 15.14) teilt ein Baufenster ----------
function punkte(K,mm){const {hell,w,h}=K,m=new Uint8Array(hell.length);for(let i=0;i<m.length;i++)m[i]=hell[i]<98?1:0;const o=oeffne(m,w,h,Math.max(1,Math.round(.42*mm))),d0=.8*mm,d1=3.4*mm;return teile(o,w,h,4).liste.filter(t=>{const a=t.x1-t.x0+1,b=t.y1-t.y0+1;return a>=d0&&a<=d1&&b>=d0&&b<=d1&&Math.abs(a-b)<=Math.max(3,.3*Math.max(a,b))&&t.a/(a*b)>.55})}
function zonen(f,pkt,m){
  const r=f.r;if(!r)return [];const tol=.45/m,rand=.9/m,drin=pkt.map(t=>[t.x*r.u[0]+t.y*r.u[1],t.x*r.v[0]+t.y*r.v[1]]).filter(([s,t])=>s>r.u0-rand&&s<r.u1+rand&&t>r.v0-rand&&t<r.v1+rand),out=[];
  for(const [i,a0,a1,q0,q1] of [[0,r.u0,r.u1,r.v0,r.v1],[1,r.v0,r.v1,r.u0,r.u1]]){
    const w=drin.map(p=>[p[i],p[1-i]]).filter(p=>p[0]>a0+1.2/m&&p[0]<a1-1.2/m).sort((a,b)=>a[0]-b[0]);let gruppe=[];const fertig=()=>{if(gruppe.length>=4){const q=gruppe.map(p=>p[1]),c=gruppe.map(p=>p[0]).sort((a,b)=>a-b)[gruppe.length>>1];if(Math.max(...q)-Math.min(...q)>.55*(q1-q0))out.push({i,c})}gruppe=[]};
    for(const p of w){if(gruppe.length&&p[0]-gruppe[0][0]>2*tol)fertig();gruppe.push(p)}fertig();
  }
  // Der kleinere Teil ist die Zone mit eigener Höhe; stimmt das nicht, wird sie im Plan gezogen.
  return out.slice(0,2).map(({i,c})=>{const a0=i?r.v0:r.u0,a1=i?r.v1:r.u1,unten=c-a0<a1-c,lo=unten?a0:c,hi=unten?c:a1;return {i,lo,hi,c,am:unten?'lo':'hi'}});
}
// ---------- Maße ----------
/* Ein Scan ist selten genau so groß wie das Blatt, und ein Strich hat eine Breite. Baufenster haben fast immer glatte Maße: Finden sich ein
   Faktor nahe eins und ein Zuschlag von höchstens zwei Bildpunkten, mit denen alle Seiten auf halbe Meter passen, war es das. */
function ausgleich(laengen,strich=.1){
  const l=laengen.filter(x=>x>4&&x<80),nichts={f:1,d:0};if(l.length<2)return nichts;const fehler=(f,d)=>l.reduce((s,x)=>{const y=x*f+d;return s+Math.abs(y-Math.round(y*2)/2)},0)/l.length;let best={...nichts,e:Infinity};
  for(let i=-30;i<=30;i++)for(let j=-5;j<=5;j++){const f=1+i*.0005,d=j/5*strich,e=fehler(f,d)+Math.abs(i)*.0006+Math.abs(d)*.1;if(e<best.e)best={f,d,e}}
  return fehler(best.f,best.d)<.07?{f:best.f,d:best.d}:nichts;
}
const glatt=x=>{const r=Math.round(x*2)/2;return Math.abs(x-r)<=.13?r:Math.round(x*100)/100};

// ---------- Farbflächen und Häuser ----------
function flaechen(K,klasse,m,mm,{schluss=1,min=40,tol=.7,kurz=2.4,hof=false}={}){
  const {k,w,h}=K,o=oeffne(schliesse(maske(k,x=>x===klasse),w,h,Math.round(schluss*mm)),w,h,Math.max(1,Math.round(.35*mm))),T=teile(o,w,h,Math.round(min/m/m));
  return T.liste.filter(t=>t.x0>2&&t.y0>2&&t.x1<w-3&&t.y1<h-3).map(t=>{const u=umriss((x,y)=>T.nr[y*w+x]===t.nr,w,h,t),q=hof?huelle(u):null,z=q&&flaeche(u)/flaeche(q)>.88?q:u;return {t,p:kantenEcken(vereinfache(z,Math.max(1.5,tol*mm)),kurz/m,kurz*2.4/m)}}).filter(q=>q.p.length>=3);
}
function haeuser(K,m,mm){
  return flaechen(K,GRAU,m,mm,{schluss:.45,min:14,tol:.55,kurz:1.5}).filter(({t,p})=>{const a=flaeche(p)*m*m,r=rechteck(p);let grau=0;if(a>=18)for(let y=t.y0;y<=t.y1;y+=2)for(let x=t.x0;x<=t.x1;x+=2)if(K.k[y*K.w+x]===GRAU)grau+=4;return a>=18&&a<=6000&&grau/t.a>.72&&p.length<=24&&r&&flaeche(p)/r.f>.42&&Math.min(r.l,r.b)*m>=2.8&&t.a*m*m/a>.55}).sort((a,b)=>b.t.a-a.t.a).slice(0,60).map(({p})=>{const r=rechteck(p);return flaeche(p)/r.f>.86?ecken(r):p});
}
/* Das Baugebiet: warme Fläche samt den Baufenstern darin. Genommen wird die Hülle, wenn sie die Fläche gut füllt. Wo ein Baum auf der Grenze
   steht, ist die Kante nicht zu sehen; dort laufen die Nachbarkanten weiter, bis sie sich treffen. Genau wird es beim Nachziehen im Plan. */
function gebiet(K,fenster,m,mm){
  const {k,w,h}=K,a=maske(k,x=>x===WARM||x===BLAU),z=oeffne(schliesse(a,w,h,Math.round(1*mm)),w,h,Math.max(2,Math.round(.6*mm))),T=teile(z,w,h,Math.round(150/m/m)),drin=t=>fenster.filter(f=>{const c=f.p.reduce((s,q)=>[s[0]+q[0]/f.p.length,s[1]+q[1]/f.p.length],[0,0]);return c[0]>t.x0&&c[0]<t.x1&&c[1]>t.y0&&c[1]<t.y1}).length;
  const t=T.liste.filter(t=>t.x0>2&&t.y0>2&&t.x1<w-3&&t.y1<h-3&&(!fenster.length||drin(t))).sort((a,b)=>b.a-a.a)[0];if(!t)return null;
  const p=umriss((x,y)=>T.nr[y*w+x]===t.nr,w,h,t),q=huelle(p),voll=flaeche(p)/flaeche(q),nah=Math.round(.9*mm);
  const baum=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l*m>16)return false;const n=Math.max(4,Math.round(l/4));let z=0;for(let i=0;i<=n;i++){const X=Math.round(a[0]+(b[0]-a[0])*i/n),Y=Math.round(a[1]+(b[1]-a[1])*i/n);let da=false;for(let dy=-nah;dy<=nah&&!da;dy+=2)for(let dx=-nah;dx<=nah;dx+=2){const x=X+dx,y=Y+dy;if(x>=0&&y>=0&&x<w&&y<h&&k[y*w+x]===BAUM){da=true;break}}if(da)z++}return z/(n+1)>.5};
  const e=kantenEcken(vereinfache(voll>.86?q:p,Math.max(2,.9*mm)),4.5/m,13/m,baum);return e.length>=3&&e.length<=40?e:null;
}

/* bild: {data,width,height} (RGBA). m: Meter je Bildpunkt. mm: Bildpunkte je Millimeter Papier (Strichstärken hängen am Papier, nicht am Maßstab). */
function erkenne(bild,{m,mm}){
  const K=klassen(bild),roh=baufenster(K,m,mm),pkt=punkte(K,mm),{f,d}=ausgleich(roh.filter(x=>x.rechteck).flatMap(x=>[x.r.l*m,x.r.b*m]),2*m),M=m*f;
  const fenster=roh.map(x=>{
    if(!x.rechteck)return {p:x.p,rechteck:false,zonen:[]};
    const r=x.r,l=r.l*M+d,b=r.b*M+d,L=glatt(l)/M,B=glatt(b)/M,cu=(r.u0+r.u1)/2,cv=(r.v0+r.v1)/2,neu={...r,u0:cu-L/2,u1:cu+L/2,v0:cv-B/2,v1:cv+B/2};
    return {p:ecken(neu),rechteck:true,l:Math.round(l*100)/100,b:Math.round(b*100)/100,zonen:zonen(x,pkt,m).map(z=>{const tiefe=glatt((z.hi-z.lo)*M+d/2)/M,u=z.i?[neu.u0,neu.u1]:z.am==='lo'?[neu.u0,neu.u0+tiefe]:[neu.u1-tiefe,neu.u1],v=z.i?(z.am==='lo'?[neu.v0,neu.v0+tiefe]:[neu.v1-tiefe,neu.v1]):[neu.v0,neu.v1];return {p:ecken(neu,u[0],u[1],v[0],v[1])}})};
  });
  // Von links nach rechts nummerieren, bei gleicher Lage von oben nach unten.
  fenster.sort((a,b)=>{const c=q=>q.p.reduce((s,x)=>[s[0]+x[0]/q.p.length,s[1]+x[1]/q.p.length],[0,0]),A=c(a),B=c(b);return A[0]-B[0]||A[1]-B[1]});
  return {faktor:f,baufenster:fenster,gebiet:gebiet(K,roh,m,mm),strassen:flaechen(K,GELB,m,mm,{schluss:1.2,min:40,tol:.8,hof:true}).map(q=>q.p),gruen:flaechen(K,GRUEN,m,mm,{schluss:1.4,min:80,tol:1,hof:true}).map(q=>q.p),nachbarn:haeuser(K,m,mm)};
}
/* Antippen: die Fläche um einen Punkt, bis dunkle Linien sie begrenzen. Kleine Lücken in den Linien schließt die Strichstärke; Schrift und
   Zeichen darin stören nicht, weil nur der äußere Umriss zählt. weit: so viele Bildpunkte um den Punkt; eine Straße endet dort. null: der
   Punkt liegt auf einer Linie, oder nichts umschließt ihn. */
function fuelle(bild,x,y,{mm,grenze=.62,weit=Infinity}){
  const {width:w,height:h,data}=bild,wand=new Uint8Array(w*h);for(let i=0,j=0;i<wand.length;i++,j+=4)wand[i]=Math.max(data[j],data[j+1],data[j+2])<grenze*255?1:0;
  const r=Math.max(1,Math.round(.16*mm)),z=dehne(wand,w,h,r);let sx=Math.round(x),sy=Math.round(y);if(sx<0||sy<0||sx>=w||sy>=h)return null;
  if(z[sy*w+sx]){let gut=null;for(let d=1;d<=4*r+4&&!gut;d++)for(const [a,b] of [[d,0],[-d,0],[0,d],[0,-d],[d,d],[-d,-d],[d,-d],[-d,d]]){const X=sx+a,Y=sy+b;if(X>=0&&Y>=0&&X<w&&Y<h&&!z[Y*w+X]){gut=[X,Y];break}}if(!gut)return null;[sx,sy]=gut}
  const l0=Math.max(1,Math.round(sx-weit)),l1=Math.min(w-2,Math.round(sx+weit)),o0=Math.max(1,Math.round(sy-weit)),o1=Math.min(h-2,Math.round(sy+weit)),f=new Uint8Array(w*h),st=new Int32Array(w*h);let sp=0,a=0,x0=w,x1=0,y0=h,y1=0;st[sp++]=sy*w+sx;f[sy*w+sx]=1;while(sp){const p=st[--sp],X=p%w,Y=(p-X)/w;a++;if(X<x0)x0=X;if(X>x1)x1=X;if(Y<y0)y0=Y;if(Y>y1)y1=Y;if(X>l0)if(!f[p-1]&&!z[p-1]){f[p-1]=1;st[sp++]=p-1}if(X<l1)if(!f[p+1]&&!z[p+1]){f[p+1]=1;st[sp++]=p+1}if(Y>o0)if(!f[p-w]&&!z[p-w]){f[p-w]=1;st[sp++]=p-w}if(Y<o1)if(!f[p+w]&&!z[p+w]){f[p+w]=1;st[sp++]=p+w}}
  const am=(x0<=l0)+(x1>=l1)+(y0<=o0)+(y1>=o1);if(am>2||a>(l1-l0)*(o1-o0)*.62)return null;
  if(a<(2*mm)**2)return null;const g=dehne(f,w,h,r),t={x0:Math.max(0,x0-r),x1:Math.min(w-1,x1+r),y0:Math.max(0,y0-r),y1:Math.min(h-1,y1+r)},u=umriss((X,Y)=>g[Y*w+X],w,h,t),hu=huelle(u),p=kantenEcken(vereinfache(flaeche(u)/flaeche(hu)>.982?hu:u,Math.max(1.5,.45*mm)),2.6*mm,6*mm);return p.length>=3?p:null;
}

/* Stücke, die nur eine Linie oder eine Hauswand trennt, als eine Fläche: in ein Raster von m Metern gelegt, Spalten bis zu Metern geschlossen,
   der Umriss wieder zu geraden Kanten geglättet. Gibt die größte zusammenhängende Fläche. */
function vereine(polys,{m=.1,zu=.6}={}){
  const l=polys.filter(p=>p?.length>2);if(l.length<2)return l[0]||null;const a=l.flat(),x0=Math.min(...a.map(q=>q[0]))-1,y0=Math.min(...a.map(q=>q[1]))-1,w=Math.ceil((Math.max(...a.map(q=>q[0]))+1-x0)/m),h=Math.ceil((Math.max(...a.map(q=>q[1]))+1-y0)/m);if(w*h>4e7)return l[0];const r=new Uint8Array(w*h);
  for(const p of l)for(let y=0;y<h;y++){const Y=y0+(y+.5)*m,x=[];for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>Y)!==(p[j][1]>Y))x.push((p[j][0]-p[i][0])*(Y-p[i][1])/(p[j][1]-p[i][1])+p[i][0]);x.sort((u,v)=>u-v);for(let i=0;i+1<x.length;i+=2)for(let X=Math.max(0,Math.round((x[i]-x0)/m));X<Math.min(w,Math.round((x[i+1]-x0)/m));X++)r[y*w+X]=1}
  const z=schliesse(r,w,h,Math.max(1,Math.round(zu/2/m))),t=teile(z,w,h,20),g=t.liste.sort((u,v)=>v.a-u.a)[0];if(!g)return l[0];
  const u=umriss((x,y)=>t.nr[y*w+x]===g.nr,w,h,g);return kantenEcken(vereinfache(u,.22/m),1.2/m,3/m).map(q=>[x0+q[0]*m,y0+q[1]*m]);
}

// Wie sehr ein Blatt nach Planzeichnung aussieht (kleines Bild genügt): weißes Papier, farbiges Baugebiet, blaue Baugrenzen. 0: gar nicht.
function planWert({data,width:w,height:h}){
  let warm=0,blau=0,weiss=0;const n=w*h;for(let i=0,j=0;i<n;i++,j+=4){const r=data[j],g=data[j+1],b=data[j+2],k=farbe(r,g,b);if(k===WARM)warm++;else if(k===BLAU)blau++;if(Math.min(r,g,b)>232)weiss++}
  return weiss/n<.45||blau/n<.0006||warm/n<.006?0:Math.min(12,warm/n*100)*Math.min(1,blau/n/.003);
}
// Im Arbeiter des Browsers: dieselbe Rechnung, ohne die Seite anzuhalten.
if(typeof WorkerGlobalScope!=='undefined'&&root instanceof WorkerGlobalScope)root.onmessage=e=>{const d=e.data||{};try{root.postMessage({nr:d.nr,ergebnis:d.was==='fuelle'?fuelle(d.bild,d.x,d.y,d.opt):erkenne(d.bild,d.opt)})}catch(x){root.postMessage({nr:d.nr,fehler:String(x?.message||x)})}};
// ---------- Den Plan auf das Kataster legen ----------
/* Der Bebauungsplan zeigt die Nachbarhäuser, das Kataster auch: Passen Abstände und Größen zusammen, ist klar, wo der Plan liegt. Erst je
   zwei Häuser als Anker, dann alle Umrisse Punkt für Punkt; was sich seither geändert hat, fällt dabei heraus.
   plan, kataster: Vielecke in Metern. Gibt {faktor, dreh (Grad), schieb:[x,y], treffer, von, rest (m, mittlere Abweichung)} oder null. */
function passeEin(plan,kataster,{dreh=null}={}){
  const F=p=>{let f=0,x=0,y=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],k=a[0]*b[1]-b[0]*a[1];f+=k;x+=(a[0]+b[0])*k;y+=(a[1]+b[1])*k}return Math.abs(f)<1e-9?null:{p,f:Math.abs(f)/2,c:[x/(3*f),y/(3*f)]}},A=plan.map(F).filter(x=>x&&x.f>25).sort((a,b)=>b.f-a.f).slice(0,14),B=kataster.map(F).filter(x=>x&&x.f>20);if(A.length<3||B.length<3)return null;
  const passt=(a,b)=>b.f/a.f>.55&&b.f/a.f<1.8,D=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]),W=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]),lege=(t,q)=>{const c=Math.cos(t.w)*t.k,s=Math.sin(t.w)*t.k;return [c*q[0]-s*q[1]+t.x,s*q[0]+c*q[1]+t.y]};
  let best=null;const werte=t=>{let n=0,r=0;for(const a of A){const c=lege(t,a.c);let d=9;for(const b of B)if(passt(a,b)){const x=D(c,b.c);if(x<d)d=x}if(d<2.2){n++;r+=d}}return {n,r:n?r/n:9}};
  for(let i=0;i<Math.min(9,A.length);i++)for(let k=i+1;k<Math.min(9,A.length);k++){const d=D(A[i].c,A[k].c);if(d<14)continue;const wa=W(A[i].c,A[k].c);
    for(const b of B)if(passt(A[i],b))for(const e of B){if(e===b||!passt(A[k],e))continue;const q=D(b.c,e.c);if(Math.abs(q-d)>1.2+.015*d)continue;const w=W(b.c,e.c)-wa;if(dreh!==null){const u=Math.abs(((w-dreh*Math.PI/180)%(2*Math.PI)+3*Math.PI)%(2*Math.PI)-Math.PI);if(u>.12)continue}
      const t={w,k:1,x:0,y:0},m=[(A[i].c[0]+A[k].c[0])/2,(A[i].c[1]+A[k].c[1])/2],l=lege(t,m);t.x=(b.c[0]+e.c[0])/2-l[0];t.y=(b.c[1]+e.c[1])/2-l[1];const g=werte(t);if(!best||g.n>best.g.n||g.n===best.g.n&&g.r<best.g.r)best={t,g}}}
  if(!best||best.g.n<3||best.g.n<A.length*.4)return null;
  // Fein: Punkte auf den Umrissen des Plans zum nächsten Punkt des zugehörigen Hauses, die schlechtesten dreißig Prozent zählen nicht.
  let t=best.t,rest=9;const nah=(q,p)=>{let d=1e9,n=null;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],x=b[0]-a[0],y=b[1]-a[1],l=x*x+y*y||1,u=Math.max(0,Math.min(1,((q[0]-a[0])*x+(q[1]-a[1])*y)/l)),c=[a[0]+u*x,a[1]+u*y],e=D(q,c);if(e<d){d=e;n=c}}return {d,n}};
  const pkt=A.map(a=>{const o=[];for(let i=0;i<a.p.length;i++){const p=a.p[i],q=a.p[(i+1)%a.p.length],l=D(p,q),n=Math.max(1,Math.round(l/1.5));for(let j=0;j<n;j++)o.push([p[0]+(q[0]-p[0])*(j+.5)/n,p[1]+(q[1]-p[1])*(j+.5)/n])}return o});
  for(let r=0;r<18;r++){const paare=[];A.forEach((a,i)=>{const c=lege(t,a.c);let z=null,d=2.6;for(const b of B)if(passt(a,b)){const x=D(c,b.c);if(x<d){d=x;z=b}}if(z)for(const q of pkt[i]){const l=lege(t,q),n=nah(l,z.p);paare.push({q,n:n.n,d:n.d})}});if(paare.length<20)return null;paare.sort((a,b)=>a.d-b.d);const g=paare.slice(0,Math.ceil(paare.length*.7));rest=g[Math.floor(g.length/2)].d;
    const n=g.length,mq=[0,0],mn=[0,0];for(const p of g){mq[0]+=p.q[0]/n;mq[1]+=p.q[1]/n;mn[0]+=p.n[0]/n;mn[1]+=p.n[1]/n}let a=0,b=0,v=0;for(const p of g){const x=p.q[0]-mq[0],y=p.q[1]-mq[1],u=p.n[0]-mn[0],w=p.n[1]-mn[1];a+=x*u+y*w;b+=x*w-y*u;v+=x*x+y*y}const k=Math.max(.97,Math.min(1.03,Math.hypot(a,b)/v)),w=Math.atan2(b,a),c=Math.cos(w)*k,s=Math.sin(w)*k;t={w,k,x:mn[0]-(c*mq[0]-s*mq[1]),y:mn[1]-(s*mq[0]+c*mq[1])}}
  const g=werte(t);return {faktor:t.k,dreh:t.w*180/Math.PI,schieb:[t.x,t.y],treffer:g.n,von:A.length,rest};
}
/* Liegt der Plan wirklich hier? Irgendwo passen ein paar Häuser immer. Gegenprobe: Derselbe Plan gespiegelt kann nirgends richtig liegen;
   was er trotzdem trifft, ist Zufall. 2: sicher, auch für einen Fund aus dem Netz. 1: gut genug für einen Plan, den jemand für diesen Ort
   hingelegt hat. 0: nicht sicher. Ein Plan, der nach Norden liegt, braucht weniger Häuser: Der Zufall dreht ihn irgendwohin. */
function sicherheit(plan,kataster,t){
  if(!t)return 0;const g=passeEin(plan.map(p=>p.map(([x,y])=>[-x,y])),kataster),zufall=g?g.treffer:0,nord=Math.abs(((t.dreh+180)%360+360)%360-180)<3,vor=t.treffer-zufall;
  return t.rest<.5&&(t.treffer>=5&&vor>=2||nord&&t.treffer>=4&&vor>=1)?2:t.rest<1&&(t.treffer>=4&&vor>=1||nord&&t.treffer>=3&&vor>=0)?1:0;
}
const lege=(t,q)=>{const w=t.dreh*Math.PI/180,c=Math.cos(w)*t.faktor,s=Math.sin(w)*t.faktor;return [c*q[0]-s*q[1]+t.schieb[0],s*q[0]+c*q[1]+t.schieb[1]]};

// Umgekehrt: von den Metern des Ortes auf den Plan.
const zurueck=(t,q)=>{const w=t.dreh*Math.PI/180,c=Math.cos(w),s=Math.sin(w),x=q[0]-t.schieb[0],y=q[1]-t.schieb[1];return [(c*x+s*y)/t.faktor,(c*y-s*x)/t.faktor]};

const api={passeEin,sicherheit,lege,zurueck,farbe,klassen,teile,umriss,huelle,rechteck,vereinfache,kantenEcken,flaeche,ausgleich,glatt,erkenne,fuelle,vereine,planWert,dehne,schliesse,oeffne,KLASSEN:{BLAU,WARM,GELB,GRUEN,GRAU,BAUM}};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TBA_MB_ERKENNEN=api;
})(typeof window!=='undefined'?window:globalThis);
