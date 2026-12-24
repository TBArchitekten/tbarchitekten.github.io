/* TBA Office · Skizzenbuch, der Raum (23.12.2026, Claude; Edgar Martínez: erst wählen, dann zeichnen, «como en Archicad»): Was mit dem Werkzeug
   «Baukörper» gezeichnet wird, ist ein Haus. Vier Seiten von Hand, drei oder zwei, auch nur die Diagonale: Es entsteht das Rechteck, das gemeint
   ist, ausgerichtet an Grenzen und Baugrenzen; ein Winkel wird aus zweien. Geschosse und Dach kommen aus dem, was an dieser Stelle zulässig ist.
   Aus Strichen, die schon da sind, liest es auf Wunsch dasselbe, samt First, Graten und römischen Ziffern.
   Hier wird nur gerechnet, ohne DOM und ohne Netz. Das Baurecht kommt aus machbarkeit-kern.js, das Zeichnen aus skizzen-bauteile.js, die Hand
   ist skizzen-bauen.js, das Modell daneben skizzen-raumfeld.js. window.TBA_SKIZZE_RAUM, in Node module.exports (Tests). */
(function(root){
'use strict';
const K=root.TBA_SKIZZE_KERN||(typeof require!=='undefined'?require('./skizzen-kern.js'):null),RAD=Math.PI/180;
const s=v=>v===undefined||v===null?'':String(v),klemme=(n,a,b)=>Math.max(a,Math.min(b,n)),abst=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),laenge=p=>p.reduce((q,a,i)=>i?q+abst(p[i-1],a):0,0),flaeche=p=>Math.abs(p.reduce((q,a,i)=>{const b=p[(i+1)%p.length];return q+a[0]*b[1]-b[0]*a[1]},0))/2;
const cm=v=>Math.round(v*100)/100;
const innen=(q,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [x1,y1]=p[i],[x2,y2]=p[j];if((y1>q[1])!==(y2>q[1])&&q[0]<(x2-x1)*(q[1]-y1)/(y2-y1)+x1)c=!c}return c};
const dreh=(p,w,m=[0,0])=>{const c=Math.cos(w),e=Math.sin(w);return p.map(([x,y])=>[m[0]+(x-m[0])*c-(y-m[1])*e,m[1]+(x-m[0])*e+(y-m[1])*c])};
// Weniger Punkte, dieselbe Linie (Douglas und Peucker)
function duenn(p,eps){if(p.length<3)return p;const a=p[0],b=p.at(-1),l=abst(a,b);let m=0,k=0;for(let i=1;i<p.length-1;i++){const d=l<1e-6?abst(p[i],a):Math.abs((b[0]-a[0])*(a[1]-p[i][1])-(a[0]-p[i][0])*(b[1]-a[1]))/l;if(d>m){m=d;k=i}}return m<=eps?[a,b]:[...duenn(p.slice(0,k+1),eps).slice(0,-1),...duenn(p.slice(k),eps)]}

// ---------- Der Lageplan als Unterlage ----------
/* Aus der Studie: Grundstück, Nachbarn, Straßen und Baugrenzen, im Maßstab und in ihren Koordinaten. geo: [x links, y oben, Breite, Höhe] in Metern
   (x nach Osten, y nach Norden) und Norden; f: [Art, Name, bleibt frei, Punkte in cm von oben links]. Die Zeichnung ist die vom Tag, an dem sie
   auf das Blatt kam; gerechnet wird mit der Studie, wie sie jetzt ist. */
const LAGE=['gruen','gewaesser','strasse','weg','nachbar','grundstueck','baufenster','zone'];
function beschneide(p,[x0,y0,x1,y1]){let q=p;for(const [i,g,z] of [[0,x0,1],[0,x1,-1],[1,y0,1],[1,y1,-1]]){const a=q;q=[];for(let j=0;j<a.length;j++){const u=a[j],w=a[(j+1)%a.length],iu=(u[i]-g)*z>=0,iw=(w[i]-g)*z>=0;if(iu)q.push(u);if(iu!==iw){const t=(g-u[i])/(w[i]-u[i]);q.push([u[0]+(w[0]-u[0])*t,u[1]+(w[1]-u[1])*t])}}if(!q.length)return []}return q}
function lageAus({id,titel='',state}){
  const fl=(state?.flaechen||[]).filter(f=>LAGE.includes(f?.art)&&Array.isArray(f.p)&&f.p.length>2),eigen=fl.filter(f=>f.art==='grundstueck'),basis=eigen.length?eigen:fl.filter(f=>f.art==='baufenster');if(!basis.length)return null;
  const P=basis.flatMap(f=>f.p),xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),[a,b,c,e]=[Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)],gross=Math.max(b-a,e-c),rand=klemme(gross*.4,14,32),N=gross+2*rand<=150?200:gross+2*rand<=380?500:1000,x0=Math.floor(a-rand),x1=Math.ceil(b+rand),y0=Math.floor(c-rand),y1=Math.ceil(e+rand),f=[];
  for(const q of [...fl].sort((u,w)=>LAGE.indexOf(u.art)-LAGE.indexOf(w.art))){const p=beschneide(q.p,[x0,y0,x1,y1]);if(p.length>2)f.push([q.art,s(q.name).slice(0,40),q.aus?1:0,p.flatMap(([x,y])=>[Math.round((x-x0)*100),Math.round((y1-y)*100)])])}
  return {a:'u',art:'lage',fest:1,name:'Lageplan'+(titel?' · '+s(titel).slice(0,80):''),studie:id,massstab:N,geo:[x0,y1,x1-x0,y1-y0,Number(state.grundlage?.nord)||0],w:K.rund((x1-x0)*1000/N),v:K.rund((y1-y0)*1000/N),f};
}
const zuPlan=(x,[px,py])=>{const c=Math.cos(x.d||0),e=-Math.sin(x.d||0),u=px-x.x-x.w/2,v=py-x.y-x.v/2;return [x.geo[0]+((u*c-v*e)/x.w+.5)*x.geo[2],x.geo[1]-((u*e+v*c)/x.v+.5)*x.geo[3]]};
const zuPapier=(x,[X,Y])=>{const u=((X-x.geo[0])/x.geo[2]-.5)*x.w,v=((x.geo[1]-Y)/x.geo[3]-.5)*x.v,c=Math.cos(x.d||0),e=Math.sin(x.d||0);return [x.x+x.w/2+u*c-v*e,x.y+x.v/2+u*e+v*c]};
const mmJeMeter=x=>x.w/x.geo[2];
/* Worauf gebaut wird: der Lageplan der Skizze, sonst ihr Maßstab (dann ohne Baurecht); ohne beides null. */
function grund(d){
  const l=K.reihe(d).filter(x=>x.a==='u'&&x.art==='lage'&&K.blattVon(d,x.b)?.da!==0);if(l.length)return l.at(-1);
  const m=Number(d.seite.massstab)||0;return m?{art:'frei',x:0,y:0,w:1000,v:1000,d:0,geo:[0,m,m,m,0],massstab:m}:null;
}

// ---------- Umrisse ----------
const gerade=(a,b,c,d)=>{const n=(b[0]-a[0])*(d[1]-c[1])-(b[1]-a[1])*(d[0]-c[0]);if(Math.abs(n)<1e-9)return null;const t=((c[0]-a[0])*(d[1]-c[1])-(c[1]-a[1])*(d[0]-c[0]))/n,u=((c[0]-a[0])*(b[1]-a[1])-(c[1]-a[1])*(b[0]-a[0]))/n;return {q:[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],t,u}};
/* Eine Linie, die sich schließt. Was am Ende über den Anfang hinausgeht, fällt weg; eine kleine Lücke zählt als geschlossen, und wer zweimal
   herumfährt, meint ein Haus. */
function geschlossen(p){
  if(p.length<4)return null;
  {const m=[(Math.min(...p.map(a=>a[0]))+Math.max(...p.map(a=>a[0])))/2,(Math.min(...p.map(a=>a[1]))+Math.max(...p.map(a=>a[1])))/2];let w=0;for(let i=1;i<p.length;i++){const a=Math.atan2(p[i-1][1]-m[1],p[i-1][0]-m[0]),b=Math.atan2(p[i][1]-m[1],p[i][0]-m[0]);w+=((b-a+3*Math.PI)%(2*Math.PI))-Math.PI;if(Math.abs(w)>2*Math.PI-.04&&laenge(p.slice(i))>laenge(p.slice(0,i+1))*.45){p=p.slice(0,i+1);break}}}
  const l=laenge(p),n=p.length;if(l<11||n<4)return null;const v=Math.max(2,Math.ceil(n*.34));
  for(let i=0;i<v-1;i++)for(let j=n-2;j>=n-v&&j>i+2;j--){const k=gerade(p[i],p[i+1],p[j],p[j+1]);if(k&&k.t>0&&k.t<1&&k.u>0&&k.u<1&&laenge(p.slice(i,j+1))>l*.72)return [k.q,...p.slice(i+1,j+1)]}
  return abst(p[0],p.at(-1))<=Math.max(1.6,l*.1)?p:null;
}
/* Mehrere Striche, deren Enden sich treffen: Wände, einzeln gezogen. Im Büro laufen die Linien an den Ecken über; die Ecke ist, wo sie sich kreuzen. */
function ketten(l){
  const out=[],frei=new Set(l.filter(q=>laenge(q.p)>=2.5));
  // Das letzte Stück eines Strichs als Gerade: vom Ende zurück, bis er abbiegt
  const ende=p=>{const q=duenn(p,.4),b=q.at(-1);let a=q.at(-2);for(let i=q.length-3;i>=0&&abst(a,b)<2;i--)a=q[i];return [a,b]};
  // Zwei Enden: wo ihre Geraden sich kreuzen, nahe an beiden Enden; oder ein und dieselbe Wand, in zwei Zügen
  const treffer=(p,q)=>{const [a,b]=ende(p),[d,c]=ende(q),la=abst(a,b),lc=abst(c,d),k=gerade(a,b,c,d),w=k?Math.abs(((b[0]-a[0])*(d[1]-c[1])-(b[1]-a[1])*(d[0]-c[0]))/(la*lc||1)):0;
    if(k&&w>.45){const x=abst(k.q,b),y=abst(k.q,c);return x<=Math.min(3,la*.45)&&y<=Math.min(3,lc*.45)?{q:k.q,d:x+y}:null}const x=abst(b,c);return x<=1.5?{q:null,d:x}:null};
  const kuerze=(p,q)=>{if(!q)return p;const o=[...p];while(o.length>2&&(o.at(-1)[0]-q[0])*(o.at(-1)[0]-o.at(-2)[0])+(o.at(-1)[1]-q[1])*(o.at(-1)[1]-o.at(-2)[1])>0&&abst(o.at(-1),q)<3.4)o.pop();return [...o,q]},um=p=>[...p].reverse();
  for(const start of [...frei]){if(!frei.has(start))continue;let p=[...start.p],teile=[start];
    for(let r=0;r<9;r++){
      if(teile.length>1){const zu=treffer(p,um(p));if(zu&&laenge(p)>=11){let o=kuerze(p,zu.q);o=um(kuerze(um(o),zu.q));out.push({p:o,teile});teile.forEach(q=>frei.delete(q));break}}
      let best=null;for(const q of frei){if(teile.includes(q))continue;for(const y of [q.p,um(q.p)]){const x=treffer(p,um(y));if(x&&(!best||x.d<best.x.d))best={q,y,x}}}
      if(!best)break;const vor=kuerze(p,best.x.q),nach=um(kuerze(um(best.y),best.x.q));p=[...vor,...nach.slice(best.x.q?1:0)];teile=[...teile,best.q];
    }
  }
  return out;
}
/* Wohin ein Umriss läuft, und wie sehr: Vier Seiten im rechten Winkel zeigen auf dieselbe Richtung, ein Kreis oder eine Baumkrone auf keine.
   → {w (Bogenmaß, 0 bis 90 Grad), klar 0..1} */
function richtung(p){const q=duenn(p,.45);let a=0,b=0,l=0;for(let i=0;i<q.length;i++){const u=q[i],v=q[(i+1)%q.length],d=abst(u,v);if(d<.4)continue;const w=Math.atan2(v[1]-u[1],v[0]-u[0])*4,g=d*Math.min(1,d/2.5);a+=g*Math.cos(w);b+=g*Math.sin(w);l+=g}const w=Math.atan2(b,a)/4;return {w:(w+Math.PI/2)%(Math.PI/2),klar:l?Math.hypot(a,b)/l:0}}
// Fast waagerecht heißt waagerecht: Was kaum fünf Grad schief liegt, richtet sich am Blatt aus.
const amPapier=w=>neben(0,w)<5*RAD?0:w;
const neben=(a,b)=>{const d=Math.abs(((a-b)%(Math.PI/2)+Math.PI/2)%(Math.PI/2));return Math.min(d,Math.PI/2-d)};
/* Aus dem Umriss die Rechtecke, die er meint. Jede Wand der Hand wird eine gerade Linie; wo zwei fast auf einer Höhe liegen, ist es eine. Danach
   füllt sich das Netz dieser Linien: ein Feld, meist; zwei oder drei bei einem Winkel. richtungen: an diese (Bogenmaß) legt sich der Umriss an,
   linien(w): dort liegen die Baugrenzen, je [x-Werte], [y-Werte] im gedrehten Netz. → {w, teile:[{x,y,l,b}], p} oder null */
function rechtecke(p,{richtungen=[],linien=()=>[[],[]]}={}){
  const F=flaeche(p);if(F<14)return null;const r=richtung(p);if(r.klar<.5)return null;let w=r.w;const an=richtungen.map(x=>((x%(Math.PI/2))+Math.PI/2)%(Math.PI/2)).sort((a,b)=>neben(a,w)-neben(b,w))[0];w=an!==undefined&&neben(an,w)<9*RAD?an:amPapier(w);
  const q=dreh(duenn(p,.55),-w),X=[],Y=[];for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length],dx=Math.abs(b[0]-a[0]),dy=Math.abs(b[1]-a[1]);if(dy>dx*1.7&&dy>1)X.push([(a[0]+b[0])/2,dy]);else if(dx>dy*1.7&&dx>1)Y.push([(a[1]+b[1])/2,dx])}
  const [BX,BY]=linien(w),legt=(l,fest)=>{const o=[];for(const [v,g] of l.sort((a,b)=>a[0]-b[0])){const t=o.at(-1);if(t&&v-t.v<1.7){t.v=(t.v*t.g+v*g)/(t.g+g);t.g+=g}else o.push({v,g})}const u=o.filter(t=>t.g>=1.8);if(u.length<2)return [];const f=u.map(t=>{const n=fest.map(x=>[Math.abs(x-t.v),x]).sort((a,b)=>a[0]-b[0])[0];return n&&n[0]<=.9?n[1]:null}),bei=f.find(x=>x!==null)??u[0].v;return u.map((t,i)=>f[i]??bei+Math.round((t.v-bei)*2)/2)};
  const x=legt(X,BX),y=legt(Y,BY);if(x.length<2||y.length<2||x.length>7||y.length>7)return null;
  const voll=[];for(let i=0;i+1<x.length;i++){voll.push([]);for(let j=0;j+1<y.length;j++){let n=0;for(let a=0;a<5;a++)for(let b=0;b<5;b++)if(innen([x[i]+(x[i+1]-x[i])*(a+.5)/5,y[j]+(y[j+1]-y[j])*(b+.5)/5],q))n++;voll[i].push(n>=14)}}
  const teile=[];for(let r1=0;r1<4;r1++){let best=null;for(let i=0;i<voll.length;i++)for(let j=0;j<voll[0].length;j++)for(let k=i;k<voll.length;k++)for(let m=j;m<voll[0].length;m++){let ja=true;for(let a=i;a<=k&&ja;a++)for(let b=j;b<=m&&ja;b++)ja=voll[a][b];const f=(x[k+1]-x[i])*(y[m+1]-y[j]);if(ja&&(!best||f>best.f))best={f,i,j,k,m}}
    if(!best||best.f<8)break;for(let a=best.i;a<=best.k;a++)for(let b=best.j;b<=best.m;b++)voll[a][b]=false;const l=cm(x[best.k+1]-x[best.i]),b=cm(y[best.m+1]-y[best.j]);if(Math.min(l,b)<2)continue;const m=dreh([[(x[best.i]+x[best.k+1])/2,(y[best.j]+y[best.m+1])/2]],w)[0];teile.push({x:m[0],y:m[1],l,b})}
  const sum=teile.reduce((a,t)=>a+t.l*t.b,0);return teile.length&&sum>F*.78&&sum<F*1.28?{w,teile,p}:null;
}

/* Ein Umriss, der schräge Seiten hat und haben soll. Als gerade gilt, was weniger als 11 Grad vom Netz des Hauses abweicht (kurze Seiten auch etwas
   mehr): So genau zieht keine Hand. Was deutlicher abweicht, bleibt schräg und legt sich an, was es in der Nähe gibt: eine Baugrenze, 30, 45 oder 60
   Grad, eine zweite Seite, die fast gleich läuft; sonst liegen seine Ecken im halben Meter. → {w, teile:[{x,y,l,b,um}], p} oder null, wenn alles im
   rechten Winkel gemeint ist oder sich kein Haus ergibt */
const U=()=>root.TBA_UMRISS||(typeof require!=='undefined'?require('./umriss.js'):null),knick=(a,b,c)=>{const w=Math.atan2(c[1]-b[1],c[0]-b[0])-Math.atan2(b[1]-a[1],b[0]-a[0]);return Math.abs(Math.atan2(Math.sin(w),Math.cos(w)))};
function eckenAus(p,um){
  const m=[p.reduce((a,q)=>a+q[0],0)/p.length,p.reduce((a,q)=>a+q[1],0)/p.length];let k=0;p.forEach((q,i)=>{if(abst(q,m)>abst(p[k],m))k=i});const ring=[...p.slice(k),...p.slice(0,k)];let q=duenn([...ring,ring[0]],klemme(um*.014,.45,1.1)).slice(0,-1);
  for(let r=0;r<60&&q.length>3;r++){
    const n=q.length,kn=q.map((b,i)=>knick(q[(i+n-1)%n],b,q[(i+1)%n])),i=kn.indexOf(Math.min(...kn));if(kn[i]<15*RAD){q.splice(i,1);continue}
    const L=q.map((a,i)=>abst(a,q[(i+1)%n])),j=L.indexOf(Math.min(...L));if(L[j]>=Math.max(.9,um*.035))break;
    // Ein kurzes Stück ist eine runde Ecke: Sie liegt, wo sich die Nachbarn treffen.
    const [a,b,c,d]=[(j+n-1)%n,j,(j+1)%n,(j+2)%n].map(i=>q[i]),x=gerade(a,b,c,d);if(x&&x.t>.95&&x.u<.05&&abst(x.q,b)<L[j]*2.5+.8)q[j]=x.q;else q[j]=[(b[0]+c[0])/2,(b[1]+c[1])/2];q.splice((j+1)%n,1);
  }
  return {q,ring};
}
// Die Gerade, die eine Seite der Hand am besten trifft: Mitte und Richtung aus dem mittleren Stück des Strichs
function ausgleich(ring,a,b){
  const l=abst(a,b),nah=c=>{let k=0;ring.forEach((q,i)=>{if(abst(q,c)<abst(ring[k],c))k=i});return k},i=nah(a),j=nah(b),teil=j>i?ring.slice(i,j+1):[...ring.slice(i),...ring.slice(0,j+1)],w0=Math.atan2(b[1]-a[1],b[0]-a[0]),q=teil.filter(p=>{const t=((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/(l*l);return t>.12&&t<.88});
  if(q.length<4)return {m:[(a[0]+b[0])/2,(a[1]+b[1])/2],r:w0,l,bauch:0};const bauch=Math.max(...q.map(p=>Math.abs((b[0]-a[0])*(a[1]-p[1])-(a[0]-p[0])*(b[1]-a[1]))/l)),m=[q.reduce((s,p)=>s+p[0],0)/q.length,q.reduce((s,p)=>s+p[1],0)/q.length];let xx=0,xy=0,yy=0;for(const p of q){const u=p[0]-m[0],v=p[1]-m[1];xx+=u*u;xy+=u*v;yy+=v*v}let r=Math.atan2(2*xy,xx-yy)/2;if(Math.cos(r-w0)<0)r+=Math.PI;return {m,r:Math.abs(Math.sin(r-w0))>.35?w0:r,l,bauch};
}
function vieleck(p,netz=LEER){
  const F=flaeche(p),um=laenge([...p,p[0]]);if(F<14)return null;const {q,ring}=eckenAus(p,um),n=q.length;if(n<3||n>14)return null;
  // Sieben Ecken und mehr, und alle nach außen: Das ist rund gemeint, ein Baum oder ein Kreis.
  if(n>6){const z=q.map((b,i)=>{const a=q[(i+n-1)%n],c=q[(i+1)%n];return Math.sign((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]))});if(Math.abs(z.reduce((a,b)=>a+b,0))===n)return null}
  const k=q.map((a,i)=>ausgleich(ring,a,q[(i+1)%n]));if(k.reduce((s,e)=>s+e.bauch,0)>um*.05)return null; // lauter Bögen: ein Oval, eine Wolke; auch eine unruhige Hand bleibt darunter
  const wert=c=>k.reduce((s,e)=>{const d=neben(e.r,c.w)/(9*RAD);return d<1?s+e.l*(1-d*d*.4):s},0)*(c.fest?1.15:1),c0=[...netz.richtungen.map(r=>({w:viertel(r),fest:true})),...k.map(e=>({w:viertel(e.r)}))].sort((a,b)=>wert(b)-wert(a))[0];
  let w=c0.w;if(!c0.fest){let a=0,b=0;for(const e of k)if(neben(e.r,w)<9*RAD){a+=e.l*Math.cos(e.r*4);b+=e.l*Math.sin(e.r*4)}w=amPapier(viertel(Math.atan2(b,a)/4))}
  for(const e of k)e.schraeg=neben(e.r,w)>Math.max(11*RAD,Math.atan(.6/e.l));if(!k.some(e=>e.schraeg))return null;
  // Ab hier im Netz des Hauses: Gerade Seiten liegen auf einer Zahl, waagerecht oder senkrecht.
  const N=x=>dreh([x],-w)[0],[BX,BY]=netz.linien(w),linien=[[],[]];let bei=[null,null];
  for(const e of k){e.m=N(e.m);e.r-=w;if(!e.schraeg){e.a=Math.abs(Math.cos(e.r))<.7071?0:1;linien[e.a].push(e)}}
  for(const a of [0,1]){
    const gr=[];for(const e of linien[a].sort((x,y)=>x.m[a]-y.m[a])){const t=gr.at(-1);if(t&&e.m[a]-t.v<.6){t.v=(t.v*t.g+e.m[a]*e.l)/(t.g+e.l);t.g+=e.l;t.e.push(e)}else gr.push({v:e.m[a],g:e.l,e:[e]})}
    for(const g of gr){const f=(a?BY:BX).map(x=>[Math.abs(x-g.v),x]).sort((x,y)=>x[0]-y[0])[0];if(f&&f[0]<=.9)g.fest=f[1]}const b0=gr.find(g=>g.fest!==undefined)?.fest??gr[0]?.v??null;bei[a]=b0;for(const g of gr){const v=g.fest??b0+Math.round((g.v-b0)*2)/2;for(const e of g.e)e.v=v}
  }
  // Trifft eine Seite auf eine feste schräge Linie, bekommt die Wand am anderen Ende so viel, dass die Länge dazwischen rund ist.
  const glatt=o=>{for(const a of [0,1]){const v=[...new Set(linien[a].map(e=>e.v))];if(v.length!==1||(a?BY:BX).includes(v[0]))continue;const l=o.map((p,i)=>[p,o[(i+1)%o.length]]).filter(([p,q])=>Math.abs(p[1-a]-q[1-a])<1e-6&&(Math.abs(p[a]-v[0])<1e-6)!==(Math.abs(q[a]-v[0])<1e-6)).map(([p,q])=>{const [da,dort]=Math.abs(p[a]-v[0])<1e-6?[p,q]:[q,p];return da[a]-dort[a]}).sort((x,y)=>Math.abs(y)-Math.abs(x))[0];if(!l)continue;const um=Math.round(l*2)/2-l;if(Math.abs(um)>1e-6)for(const p of o)if(Math.abs(p[a]-v[0])<1e-6)p[a]+=um}return o};
  const rund2=(v,a)=>{const b=bei[a]??(bei[a]=v),nah=linien[a].map(e=>e.v).filter(x=>Math.abs(x-v)<.45).sort((x,y)=>Math.abs(x-v)-Math.abs(y-v))[0];return nah??b+Math.round((v-b)*2)/2};
  const kanten=(netz.kanten||[]).map(([a,b])=>{const u=N(a),v=N(b);return {p:u,r:Math.atan2(v[1]-u[1],v[0]-u[0])}}),quer=(r,s)=>{const d=((r-s)%Math.PI+Math.PI)%Math.PI;return Math.min(d,Math.PI-d)},richte=(r,ziel)=>Math.cos(ziel-r)<0?ziel+Math.PI:ziel;
  for(const e of k.filter(e=>e.schraeg).sort((a,b)=>b.l-a.l)){
    const weg=c=>Math.abs((e.m[0]-c.p[0])*Math.sin(c.r)-(e.m[1]-c.p[1])*Math.cos(c.r)),g=kanten.filter(c=>quer(e.r,c.r)<8*RAD).sort((a,b)=>weg(a)-weg(b))[0];
    if(g){e.r=richte(e.r,g.r);e.fest=true;if(weg(g)<1.2)e.m=[g.p[0]+Math.cos(g.r)*((e.m[0]-g.p[0])*Math.cos(g.r)+(e.m[1]-g.p[1])*Math.sin(g.r)),g.p[1]+Math.sin(g.r)*((e.m[0]-g.p[0])*Math.cos(g.r)+(e.m[1]-g.p[1])*Math.sin(g.r))];continue}
    const da=k.filter(x=>x.schraeg&&x.fertig&&x!==e&&neben(x.r,e.r)<7*RAD)[0],stufe=[45,30,60,120,135,150].map(x=>x*RAD).find(x=>quer(e.r,x)<(x===45*RAD||x===135*RAD?4.5:3)*RAD);
    if(da){const z=[0,1,2,3].map(i=>da.r+i*Math.PI/2).sort((a,b)=>Math.abs(Math.sin((a-e.r)/2))-Math.abs(Math.sin((b-e.r)/2)))[0];e.r=z;e.fest=true;da.fest=da.fest||false}else if(stufe!==undefined){e.r=richte(e.r,stufe);e.fest=true}e.fertig=true;
  }
  // Viele Ecken und kaum eine Seite, die sich nach etwas richtet: eine Krone, kein Haus.
  if(n>6&&k.reduce((s,e)=>s+(!e.schraeg||e.fest?e.l:0),0)<um*.5)return null;
  const gl=e=>e.schraeg?{p:e.m,u:[Math.cos(e.r),Math.sin(e.r)]}:e.a?{p:[0,e.v],u:[1,0]}:{p:[e.v,0],u:[0,1]},poly=[];
  for(let i=0;i<n;i++){
    const a=k[(i+n-1)%n],b=k[i],A=gl(a),B=gl(b),x=U().treffen(A.p,A.u,B.p,B.u)||N(q[i]),fa=!a.schraeg||a.fest,fb=!b.schraeg||b.fest;
    if(fa&&fb){poly.push(x);continue}
    if(fa||fb){const e=fa?a:b;if(!e.schraeg){const c=[...x];c[e.a]=e.v;c[1-e.a]=rund2(x[1-e.a],1-e.a);poly.push(c)}else poly.push(x);continue}
    poly.push([rund2(x[0],0),rund2(x[1],1)]);
  }
  let o=glatt(poly).filter((a,i)=>{const v=poly[(i+n-1)%n],z=poly[(i+1)%n];return abst(a,z)>.05&&knick(v,a,z)>2*RAD});if(U().vz(o)<0)o.reverse();if(!U().geht(o)||U().rechteckig(o))return null;
  const f=U().flaeche(o);if(!(f>F*.78&&f<F*1.28))return null;const t=U().kasten(o),m=dreh([t.m],w)[0];return {w,teile:[{x:m[0],y:m[1],l:t.l,b:t.b,um:t.um}],p};
}
// Schräg, wo es so gemeint ist, sonst rechtwinklig; gerade: dasselbe ganz im rechten Winkel, falls sich das jemand anders wünscht
function formAus(p,netz=LEER){const v=vieleck(p,netz),r=rechtecke(p,netz);return v?{...v,gerade:r}:r}
const inhaltVon=t=>t.um?U().flaeche(t.um):t.l*t.b;
// Der Umriss eines Baukörpers {x,y,l,b,um?,w} im Plan, gegen den Uhrzeiger
const umrissVon=t=>dreh((t.um||U().rechteck(t.l,t.b)).map(q=>[t.x+q[0],t.y+q[1]]),t.w,[t.x,t.y]);

// ---------- Was darin steht ----------
const ROEMISCH=t=>{const m=/^(I{1,4}|IV|VI{0,3}|IX|V)\b/.exec(t);return m?{I:1,II:2,III:3,IIII:4,IV:4,V:5,VI:6,VII:7,VIII:8,IX:9}[m[1]]:0};
/* Geschrieben (Tastatur oder die Handschrift des iPad): «III», «3 Geschosse», «II + D», «SD 35°», «WD», «FD» */
function ausText(t){const x=s(t).trim().toUpperCase(),o={},n=ROEMISCH(x)||Number((/^(\d)\s*(?:G|VG|$|\+)/.exec(x)||[])[1])||0;if(n)o.g=n;const f=/\b(FD|SD|WD)\b|FLACH|SATTEL|WALM/.exec(x)?.[0];if(f)o.dach=/^F/.test(f)?'flach':/^S/.test(f)?'sattel':'walm';const w=/(\d{1,2})\s*°/.exec(x);if(w&&+w[1]>4&&+w[1]<71)o.n=+w[1];return o}
/* zeichen: [{p in Metern im Netz des Hauses, papier in mm}]. Der First läuft in der Mitte und fast über die ganze Länge; die Ziffern stehen aufrecht
   auf dem Papier und sind klein. → {first:'l'|'b'|'', walm, g, benutzt} */
function lies(teil,zeichen){
  let first='',best=0;const klein=[],ecken=new Set(),steigt=new Set(),benutzt=[],grate=[],kurz=[];
  for(const z of zeichen){
    const q=duenn(z.p,.35),a=q[0],b=q.at(-1),c=abst(a,b),l=laenge(z.p);if(!(l>.3))continue;const gerade=c/l>.9,w=Math.atan2(Math.abs(b[1]-a[1]),Math.abs(b[0]-a[0]))/RAD;
    if(gerade&&w<14&&c>=teil.l*.5&&Math.abs((a[1]+b[1])/2)<teil.b*.2){if(c/teil.l>best){best=c/teil.l;first='l'}benutzt.push(z);continue}
    if(gerade&&w>76&&c>=teil.b*.5&&Math.abs((a[0]+b[0])/2)<teil.l*.2){if(c/teil.b>best){best=c/teil.b;first='b'}benutzt.push(z);continue}
    const amEck=u=>Math.abs(Math.abs(u[0])-teil.l/2)<Math.max(1.6,teil.l*.13)&&Math.abs(Math.abs(u[1])-teil.b/2)<Math.max(1.6,teil.b*.13)?(u[0]>0?1:0)+(u[1]>0?2:0):-1;
    if(gerade&&w>12&&w<78&&c>1.8)grate.push({z,a,b});else if(gerade&&c>1)kurz.push({z,a,b,c,art:w<45?'l':'b'});
    if(gerade&&w>18&&w<72&&c>1.8&&(amEck(a)>=0||amEck(b)>=0)){for(const e of [amEck(a),amEck(b)])if(e>=0)ecken.add(e);steigt.add((b[1]-a[1])*(b[0]-a[0])>0);continue}
    const u=duenn(z.papier,.7);if(u.length<2)continue;const hoch=Math.max(...u.map(t=>t[1]))-Math.min(...u.map(t=>t[1])),breit=Math.max(...u.map(t=>t[0]))-Math.min(...u.map(t=>t[0]));if(hoch<2.2||hoch>30||c>Math.min(teil.l,teil.b)*.6)continue;
    // Ein V: hinunter und wieder hinauf in einem Zug
    if(u.length===3&&u[1][1]-u[0][1]>hoch*.6&&u[1][1]-u[2][1]>hoch*.6&&breit>hoch*.25)klein.push({z,x:(u[0][0]+u[2][0])/2,h:hoch,v:5});else if(breit<hoch*.62&&gerade)klein.push({z,x:(u[0][0]+u.at(-1)[0])/2,h:hoch,v:1,schraeg:Math.sign((u.at(-1)[0]-u[0][0])*(u.at(-1)[1]-u[0][1]))*(breit/hoch>.2?1:0),unten:u[0][1]>u.at(-1)[1]?u[0]:u.at(-1)});
  }
  klein.sort((a,b)=>a.x-b.x);const H=klein.length?klein.map(k=>k.h).sort((a,b)=>a-b)[klein.length>>1]:0,l=klein.filter(k=>k.h>H*.55&&k.h<H*1.8);benutzt.push(...l.map(k=>k.z));
  // Zwei schräge Striche, die sich unten treffen, sind ein V
  for(let i=0;i+1<l.length;i++)if(l[i].v===1&&l[i+1].v===1&&l[i].schraeg>0&&l[i+1].schraeg<0&&abst(l[i].unten,l[i+1].unten)<H*.45)l.splice(i,2,{x:l[i].x,h:l[i].h,v:5});
  const v=l.findIndex(k=>k.v===5),g=!l.length?0:v<0?Math.min(l.length,6):Math.max(1,5-v+(l.length-1-v));
  // Eine Schraffur läuft in eine Richtung; Grate kommen aus mehreren Ecken und laufen gegeneinander.
  const walm=steigt.size>1&&ecken.size>=(first?2:4);if(!walm)return {first,walm,g,benutzt};
  // Beim Walm ist der First kürzer: Er läuft dort, wo die Grate sich treffen.
  const nah=p=>grate.some(q=>abst(q.a,p)<1.6||abst(q.b,p)<1.6),f=kurz.filter(k=>!benutzt.includes(k.z)&&nah(k.a)&&nah(k.b)).sort((a,b)=>b.c-a.c)[0];return {first:first||f?.art||'',walm,g,benutzt:[...benutzt,...grate.map(q=>q.z),...(f?[f.z]:[])]};
}

// ---------- Woran sich ein Baukörper ausrichtet ----------
/* Aus Grundstück und Baufenstern: die Richtungen ihrer langen Seiten, und im gedrehten Netz die Lage der Baugrenzen. */
function netzAus(feld){
  const kante=p=>p.map((a,i)=>{const b=p[(i+1)%p.length];return [Math.atan2(b[1]-a[1],b[0]-a[0]),abst(a,b)]}),lang=ps=>ps.flatMap(kante).sort((a,b)=>b[1]-a[1]).slice(0,12).map(e=>e[0]),bfs=feld?.baufenster||[];
  return {richtungen:[...lang(bfs.map(b=>b.p)),...lang(feld?.grundstuecke||[])],linien:w=>{const X=[],Y=[];for(const b of bfs){const q=dreh(b.p,-w);q.forEach((a,i)=>{const e=q[(i+1)%q.length];if(Math.abs(e[0]-a[0])<.12)X.push((a[0]+e[0])/2);if(Math.abs(e[1]-a[1])<.12)Y.push((a[1]+e[1])/2)})}return [X,Y]},kanten:bfs.flatMap(b=>b.p.map((a,i)=>[a,b.p[(i+1)%b.p.length]]))};
}
const LEER={richtungen:[],linien:()=>[[],[]],kanten:[]},viertel=w=>((w%(Math.PI/2))+Math.PI/2)%(Math.PI/2);
// Ein Rechteck aus zwei gegenüberliegenden Ecken, in einer Richtung w
function ausEcken(a,b,w,netz){
  const [p,q]=dreh([a,b],-w),[X,Y]=netz.linien(w),fest=(v,l)=>{const n=l.map(x=>[Math.abs(x-v),x]).sort((c,d)=>c[0]-d[0])[0];return n&&n[0]<=.9?n[1]:null},seite=(u,v,l)=>{let c=fest(u,l),d=fest(v,l);if(c===null&&d===null){c=u;d=u+Math.round((v-u)*2)/2}else if(c===null)c=d+Math.round((u-d)*2)/2;else if(d===null)d=c+Math.round((v-c)*2)/2;return [Math.min(c,d),Math.max(c,d)]};
  const [x0,x1]=seite(p[0],q[0],X),[y0,y1]=seite(p[1],q[1],Y),l=cm(x1-x0),t=cm(y1-y0);if(l<2.5||t<2.5)return null;const m=dreh([[(x0+x1)/2,(y0+y1)/2]],w)[0];return {w,teile:[{x:m[0],y:m[1],l,b:t}]};
}
/* Was die Hand mit dem Werkzeug meint, auch wenn der Umriss noch nicht geschlossen ist: Diagonale, zwei Seiten, drei Seiten, ganz herum.
   p in Metern → {w,teile} oder null */
function gemeint(p,netz=LEER){
  if(p.length<2)return null;const l=laenge(p),a=p[0],b=p.at(-1),s0=abst(a,b);if(l<3)return null;
  const haupt=w=>{const n=netz.richtungen.map(viertel).sort((u,v)=>neben(u,w)-neben(v,w))[0];return n!==undefined&&neben(n,w)<9*RAD?n:amPapier(w)};
  if(s0/l>.93){const w=netz.richtungen.length?viertel(netz.richtungen[0]):0,q=dreh([[b[0]-a[0],b[1]-a[1]]],-w)[0];return Math.min(Math.abs(q[0]),Math.abs(q[1]))<2.4?null:ausEcken(a,b,w,netz)}
  const zu=geschlossen(p);if(zu)return formAus(zu,netz);
  const q=duenn(p,Math.max(.6,l*.03)),r=rechtecke([...p,p[0]],netz);if(r&&s0<l*.5)return r;
  // Zwei Seiten: die Ecke dazwischen
  if(q.length===3){const u=Math.atan2(q[1][1]-q[0][1],q[1][0]-q[0][0]),v=Math.atan2(q[2][1]-q[1][1],q[2][0]-q[1][0]);if(neben(u,v)<22*RAD&&Math.abs(Math.sin(u-v))>.8)return ausEcken(a,b,haupt(viertel(abst(q[0],q[1])>=abst(q[1],q[2])?u:v)),netz)}
  return r;
}
/* Beim Verschieben: Liegt eine Seite nahe an einer Baugrenze, legt sie sich an. t: {x,y,l,b,w} in Metern → {x,y} */
function angelegt(t,netz,weit=.7){
  const [X,Y]=netz.linien(t.w),[c]=dreh([[t.x,t.y]],-t.w),rand=t.um?[0,1].map(k=>t.um.flatMap((a,i)=>Math.abs(a[k]-t.um[(i+1)%t.um.length][k])<.02?[a[k]]:[])):[[-t.l/2,t.l/2],[-t.b/2,t.b/2]];
  const zug=(m,r,l)=>{let best=0,d=weit;for(const v of l)for(const h of r){const q=v-(m+h);if(Math.abs(q)<d){d=Math.abs(q);best=q}}return best},dx=zug(c[0],rand[0],X),dy=zug(c[1],rand[1],Y);
  // Liegt keine gerade Seite an, vielleicht eine schräge
  if(t.um&&!dx&&!dy){let best=null;const e=dreh(t.um.map(q=>[t.x+q[0],t.y+q[1]]),t.w,[t.x,t.y]);for(let i=0;i<e.length;i++){const s0=U().seite(e,i);for(const [a,b] of netz.kanten||[]){const l=abst(a,b)||1,u=[(b[0]-a[0])/l,(b[1]-a[1])/l];if(Math.abs(u[0]*s0.u[1]-u[1]*s0.u[0])>.012)continue;const d=(a[0]-s0.a[0])*s0.n[0]+(a[1]-s0.a[1])*s0.n[1];if(Math.abs(d)<weit&&(!best||Math.abs(d)<Math.abs(best.d)))best={d,n:s0.n}}}if(best)return {x:t.x+best.n[0]*best.d,y:t.y+best.n[1]*best.d}}
  const [m]=dreh([[c[0]+dx,c[1]+dy]],t.w);return {x:m[0],y:m[1]};
}

// ---------- Vom Papier zum Haus und zurück ----------
/* Ein Baukörper in der Skizze: {a:'e',e:'haus',x,y,w,v (Millimeter, ungedreht), d (Bogenmaß), g Geschosse, dach, n Neigung, first 'l'|'b', t Name,
   hg Geschosshöhe, wenn jemand sie festlegt}. first 'l': Der First läuft in Richtung w. Mit schrägen Seiten dazu um: [u,v,…], seine Ecken als
   Anteile des Kastens (0 bis 1, wie x und y auf dem Papier); beim Größerziehen und Drehen ändert sich daran nichts. */
const alsAnteil=t=>t.um.flatMap(([a,b])=>[K.rund(a/t.l+.5,5),K.rund(.5-b/t.b,5)]);
function ding(x,t,w,mehr={}){const k=mmJeMeter(x),m=zuPapier(x,[t.x,t.y]),l=t.l*k,b=t.b*k;return {a:'e',e:'haus',x:K.rund(m[0]-l/2,3),y:K.rund(m[1]-b/2,3),w:K.rund(l,3),v:K.rund(b,3),d:K.rund(-w+(x.d||0),5),...(t.um?{um:alsAnteil(t)}:{}),...mehr}}
function mass(x,e){const k=mmJeMeter(x),m=zuPlan(x,[e.x+e.w/2,e.y+e.v/2]),l=cm(e.w/k),b=cm(e.v/k),um=[];if(e.um)for(let i=0;i<e.um.length;i+=2)um.push([K.rund((e.um[i]-.5)*l,3),K.rund((.5-e.um[i+1])*b,3)]);return {x:m[0],y:m[1],l,b,w:-(e.d||0)+(x.d||0),...(e.um?{um}:{})}}
const grad=w=>{const g=((w/RAD)%180+180)%180;return Math.round((g>90?g-180:g)*1000)/1000};
// Ein Rechteck sieht nach einer halben Drehung gleich aus, ein schräger Umriss nicht.
const gradVon=t=>t.um?Math.round(Math.atan2(Math.sin(t.w),Math.cos(t.w))/RAD*1000)/1000:grad(t.w);
const bfVon=(t,r)=>{const bfs=r?.feld?.baufenster||[];if(!bfs.length)return null;const e=r.M.ecken(t),teil=b=>r.M.ueberlapp(e,b.p),l=bfs.map(b=>[b,teil(b)]).sort((a,b)=>b[1]-a[1]);return l[0][1]>.5?l[0][0]:null};
/* Ein Haus in der Schreibweise von machbarkeit-kern.js. r: {M,feld,regeln,vorgaben}. Liegt die zulässige Traufe knapp unter den gewünschten
   Geschossen, werden die Geschosse etwas niedriger (nie unter 2,75 m), nicht das Haus unzulässig. */
function haus(t,e,r){
  const {M,feld,regeln,vorgaben}=r,g=klemme(Math.round(e.g)||1,1,20),form=!t.um&&['flach','sattel','walm'].includes(e.dach)?e.dach:'flach',h={id:e.i||'neu',name:e.t?'Haus '+e.t:'Haus',x:t.x,y:t.y,l:t.l,b:t.b,...(t.um?{um:t.um}:{}),dreh:gradVon(t)},bf=bfVon(h,r);
  const gelaende=M.gelaendeAn(feld.gelaende,t.x,t.y),eg=bf&&vorgaben?.je?.[bf.id]?.eg||Math.round((gelaende+.15)*100)/100,zu=form==='flach'?.4:.3,H=Number(e.hg)||vorgaben?.hoehe||3;
  Object.assign(h,{bf:bf?.id||'',eg,gelaende,hoehe:H,gg:!!(bf&&vorgaben?.gg),dach:{form,neigung:form==='flach'?0:klemme(Number(e.n)||30,3,75),first:e.first==='b'?'b':'l'},anbau:null,gauben:[],balkone:[],traufe:Math.round((eg+g*H+zu)*100)/100});
  if(!e.hg&&bf){const max=M.hoechsteTraufe(h,bf,feld,regeln),je=max===null?0:(max-eg-zu)/g;if(max!==null&&max<h.traufe&&je>=2.75){h.traufe=Math.floor(max*100+1e-6)/100;h.hoehe=Math.floor(je*1000)/1000}}
  return h;
}
/* Womit ein neues Haus beginnt: das Dach, das der Bebauungsplan verlangt, und so viele Geschosse, wie an dieser Stelle zulässig sind. */
function vorschlag(t,r,will={}){
  const erlaubt=r?.regeln?.dachform||[],N=r?.regeln?.neigung,dach=t.um?'flach':will.dach||(erlaubt.length&&!erlaubt.includes('flach')?erlaubt[0]:'flach'),o={dach,n:will.n||klemme(dach==='walm'?28:32,N?.min??5,N?.max??60),first:will.first||(t.l>=t.b?'l':'b')};
  if(will.g)return {...o,g:will.g};if(inhaltVon(t)<45)return {...o,g:1};if(!r)return {...o,g:2};
  const h=haus(t,{...o,g:1},r),bf=(r.feld.baufenster||[]).find(b=>b.id===h.bf);if(!bf||!(bf.gh||bf.th||r.regeln.vollgeschosse))return {...o,g:r.regeln?.vollgeschosse||2};
  const max=r.M.hoechsteTraufe(h,bf,r.feld,r.regeln),n=max===null?1:Math.floor((max-h.eg-(dach==='flach'?.4:.3))/2.75+1e-6);return {...o,g:klemme(Math.min(n,r.regeln.vollgeschosse||20),1,20)};
}
const bauten=(d,blatt=null)=>K.reihe(d).filter(e=>e.a==='e'&&e.e==='haus'&&(blatt?e.b===blatt:K.blattVon(d,e.b)?.da!==0));
/* Alle Häuser eines Blatts. Was sich berührt, ist ein Gebäude: Zwischen seinen Teilen gibt es keine Abstandsflächen. */
function haeuser(d,x,r,blatt=null){
  const l=bauten(d,blatt).map(e=>haus(mass(x,e),e,r)),e=l.map(h=>r.M.ecken(h.um?{...h,um:U().wachse(h.um,.15)}:{...h,l:h.l+.3,b:h.b+.3})),g=l.map((_,i)=>i),wurzel=i=>g[i]===i?i:(g[i]=wurzel(g[i]));
  for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++)if(r.M.ueberlapp(e[i],e[j])>.05)g[wurzel(j)]=wurzel(i);
  l.forEach((h,i)=>{const w=wurzel(i);if(g.some((_,j)=>j!==i&&wurzel(j)===w))h.gruppe='g'+w});return l;
}
// Der nächste freie Buchstabe
function freierName(d,blatt){const da=new Set(bauten(d,blatt).map(e=>e.t));for(let i=0;i<200;i++){const n=String.fromCharCode(65+i%26)+(i>25?Math.floor(i/26):'');if(!da.has(n))return n}return ''}
/* Prüfen und messen wie in der Studie. → {p, schlecht, k} */
function rechne(hs,{M,feld,regeln},genau=false){const p=M.pruefe(hs,feld,regeln);return {p,schlecht:p.filter(q=>!q.gut&&!q.offen),k:M.kennzahlen(hs,feld,regeln,{genau})}}

// ---------- Wände und Öffnungen, vom Papier zum Plan ----------
/* {a:'e',e:'wand',ax:[x0,y0,x1,y1] (Achse, mm), s (Dicke, mm), typ} und {a:'e',e:'oeffnung',an (Wand),art:'fenster'|'tuer',x,y,w,v,d (wie beim Haus; v
   ist die Dicke der Wand), bh Brüstung und hh Höhe in m, sp gespiegelt, au Seite des Aufschlags}. Gerechnet wird in skizzen-grundriss.js. */
const vomBlatt=(d,art,blatt)=>K.reihe(d,blatt).filter(e=>e.a==='e'&&e.e===art);
const waende=(d,x,blatt)=>{const k=mmJeMeter(x);return vomBlatt(d,'wand',blatt).map(e=>({i:e.i,a:zuPlan(x,[e.ax[0],e.ax[1]]),b:zuPlan(x,[e.ax[2],e.ax[3]]),s:e.s/k,typ:e.typ||''}))};
const wandDing=(x,w)=>{const a=zuPapier(x,w.a),b=zuPapier(x,w.b);return {ax:[...a,...b].map(n=>K.rund(n,3)),...(w.s?{s:K.rund(w.s*mmJeMeter(x),3)}:{})}};
// Eine Öffnung als Meter von a bis zu ihrer Mitte
const oeffnungen=(d,x,blatt,l=waende(d,x,blatt))=>{const k=mmJeMeter(x),je=new Map(l.map(w=>[w.i,w]));return vomBlatt(d,'oeffnung',blatt).filter(e=>je.has(e.an)).map(e=>{const w=je.get(e.an),c=zuPlan(x,[e.x+e.w/2,e.y+e.v/2]),n=abst(w.a,w.b)||1;return {i:e.i,an:e.an,art:e.art,w:e.w/k,bh:e.bh||0,hh:e.hh||2.135,...(e.pr?{pr:e.pr,pn:e.pn}:{}),sp:!!e.sp,au:e.au<0?-1:1,m:((c[0]-w.a[0])*(w.b[0]-w.a[0])+(c[1]-w.a[1])*(w.b[1]-w.a[1]))/n}})};
const oeffDing=(x,w,m,breit)=>{const k=mmJeMeter(x),n=abst(w.a,w.b)||1,t=m/n,c=zuPapier(x,[w.a[0]+(w.b[0]-w.a[0])*t,w.a[1]+(w.b[1]-w.a[1])*t]),a=zuPapier(x,w.a),b=zuPapier(x,w.b),l=breit*k,s0=w.s*k;return {x:K.rund(c[0]-l/2,3),y:K.rund(c[1]-s0/2,3),w:K.rund(l,3),v:K.rund(s0,3),d:K.rund(Math.atan2(b[1]-a[1],b[0]-a[0]),5)}};
const hatWaende=(d,blatt)=>vomBlatt(d,'wand',blatt).length>0;
// Eine Decke ist ihr Umriss mit einem Aufbau: {a:'e',e:'decke',pl:[x,y,…] (mm),s (Dicke, mm),typ}
const decken=(d,x,blatt)=>{const k=mmJeMeter(x);return vomBlatt(d,'decke',blatt).map(e=>{const p=[];for(let i=0;i<e.pl.length;i+=2)p.push(zuPlan(x,[e.pl[i],e.pl[i+1]]));return {i:e.i,p,d:e.s/k,typ:e.typ||''}})};
const deckeDing=(x,p,dick)=>({pl:p.flatMap(q=>zuPapier(x,q)).map(n=>K.rund(n,3)),...(dick?{s:K.rund(dick*mmJeMeter(x),3)}:{})});
/* Treppe: {a:'e',e:'treppe',x,y,w,v,d (Kasten wie beim Haus, Antritt unten),tf Form,lb Laufbreite in m,tn Steigungen,ta Auftritt in m,sp,ws gewendelt};
   Dach: {a:'e',e:'dach',pl (Umriss der Außenwände, mm),df Form,dn Neigung,dr First,ue Überstand in m}; Maßkette: {a:'e',e:'kette',ax}. Gerechnet wird in
   skizzen-treppen.js, skizzen-dach.js und skizzen-masse.js. */
const treppeAus=e=>({form:e.tf||'g',lb:e.lb||1,n:e.tn||0,a:e.ta||0,sp:!!e.sp,ws:!!e.ws}),treppeAls=e=>({tf:e.form||'g',lb:K.rund(e.lb||1,3),tn:e.n||null,ta:e.a?K.rund(e.a,3):null,sp:e.sp?1:null,ws:e.ws?1:null});
const treppen=(d,x,blatt)=>vomBlatt(d,'treppe',blatt).map(e=>({i:e.i,m:zuPlan(x,[e.x+e.w/2,e.y+e.v/2]),w:-(e.d||0)+(x.d||0),e:treppeAus(e)}));
const treppeDing=(x,{m,w,t})=>{const k=mmJeMeter(x),c=zuPapier(x,m),b=t.breit*k,h=t.tief*k;return {x:K.rund(c[0]-b/2,3),y:K.rund(c[1]-h/2,3),w:K.rund(b,3),v:K.rund(h,3),d:K.rund(-w+(x.d||0),5)}};
// Eine neue Geschosshöhe ändert die Stufen: Der Antritt bleibt, wo er ist. → Schritte
function treppenNach(d,blatt,gh){const x=grund(d),T=root.TBA_SKIZZE_TREPPEN||(typeof require!=='undefined'?require('./skizzen-treppen.js'):null),alt=K.blattVon(d,blatt)?.gh>0?K.blattVon(d,blatt).gh:GH;if(!x)return [];return treppen(d,x,blatt).map(q=>{const t0=T.rechne(q.e,alt),t=T.rechne(q.e,gh),m=T.mitteVon(t,q.w,T.imPlan(t0,q.m,q.w)(t0.lauf[0]));return ['~',q.i,treppeDing(x,{m,w:q.w,t})]})}
const daecher=(d,x,blatt)=>vomBlatt(d,'dach',blatt).map(e=>{const p=[];for(let i=0;i<e.pl.length;i+=2)p.push(zuPlan(x,[e.pl[i],e.pl[i+1]]));return {i:e.i,p,e:{form:e.df||'flach',n:e.dn,first:e.dr,ue:e.ue}}});
const massketten=(d,x,blatt)=>vomBlatt(d,'kette',blatt).map(e=>({i:e.i,a:zuPlan(x,[e.ax[0],e.ax[1]]),b:zuPlan(x,[e.ax[2],e.ax[3]])}));

// ---------- Geschosse ----------
/* Jedes Blatt mit Wänden ist ein Geschoss: b.ge (0 = EG, 1 = 1. OG, -1 = UG), b.gh seine Höhe von Boden zu Boden in Metern. Mehrere Blätter für dasselbe
   Geschoss sind Varianten; es gilt das Blatt, auf dem gezeichnet wird, sonst das oberste sichtbare. */
const GH=3,geschossVon=b=>Number.isInteger(b?.ge)?b.ge:0,geschossName=n=>n===0?'EG':n>0?n+'. OG':n===-1?'UG':-n+'. UG';
function geschosse(d,aktiv){
  const je=new Map();for(const b of mitWaenden(d)){const n=geschossVon(b);if(b.id===aktiv)je.set(n,b);else if(b.da!==0&&je.get(n)?.id!==aktiv)je.set(n,b)}
  const hoch=n=>je.get(n)?.gh>0?je.get(n).gh:GH,z=n=>{let s=0;for(let i=0;i<n;i++)s+=hoch(i);for(let i=n;i<0;i++)s-=hoch(i);return s};return [...je].sort((a,b)=>a[0]-b[0]).map(([n,b])=>({n,b,hoehe:hoch(n),z0:z(n)}));
}
// Alle Geschosse der Skizze, und das Blatt eines Geschosses, auch wenn es gerade ausgeblendet ist
const mitWaenden=d=>d.blaetter.filter(b=>['wand','decke','treppe'].some(e=>vomBlatt(d,e,b.id).length)),blattFuer=(d,n)=>{const l=mitWaenden(d).filter(b=>geschossVon(b)===n).reverse();return l.find(b=>b.da!==0)||l[0]||null};
/* Was gebaut ist, Geschoss für Geschoss, bis zu dem, an dem gezeichnet wird (bis): fürs Modell und für die Mengen */
function gebaut(d,aktiv,{bis=Infinity}={}){
  const x=grund(d)||null;if(!x)return [];const l=geschosse(d,aktiv),dick=g=>{const q=l.find(y=>y.n===g.n+1);return Math.max(0,...(q?decken(d,x,q.b.id):[]).map(y=>y.d))||.3};
  return l.filter(g=>g.n<=bis).map(g=>{const w=waende(d,x,g.b.id);return {...g,name:geschossName(g.n),waende:w,oeffnungen:oeffnungen(d,x,g.b.id,w),decken:decken(d,x,g.b.id),treppen:treppen(d,x,g.b.id),daecher:daecher(d,x,g.b.id),decke:dick(g),namen:vomBlatt(d,'raum',g.b.id).map(e=>({i:e.i,ort:zuPlan(x,[e.x,e.y]),t:e.t||'',bb:e.bb||null,wb:e.wb||null}))}});
}

// ---------- Aus Strichen, die schon da sind ----------
/* Auf Wunsch («Als Baukörper»): aus gewählten Strichen, Formen und Texten die Häuser, die sie zeigen. → [{t:{x,y,l,b,w}, will:{g,dach,first,n},
   quelle:[Kennungen]}] */
function ausStrichen(x,dinge,netz=LEER){
  const l=[],texte=[];for(const q of dinge){if(q.a==='t'){texte.push(q);continue}if(!['s','g','f'].includes(q.a)||q.a==='g'&&!['linie','rechteck'].includes(q.form))continue;const papier=K.punkteVon(q);if(papier.length>1)l.push({q,papier,p:papier.map(r=>zuPlan(x,r))})}
  const um=[],offen=[];for(const z of l){const p=z.q.a==='f'?z.p:geschlossen(z.p);if(p&&flaeche(p)>=8)um.push({p,teile:[z]});else offen.push(z)}
  const inUm=z=>um.some(u=>z.p.filter(a=>innen(a,u.p)).length>z.p.length*.7);for(const k of ketten(offen.filter(z=>!inUm(z))))um.push(k);
  const benutzt=new Set(um.flatMap(u=>u.teile)),out=[];
  for(const u of um.sort((a,b)=>flaeche(b.p)-flaeche(a.p))){
    const r=formAus(u.p,netz);if(!r||r.teile[0].um?.length<4)continue;const drin=l.filter(z=>!benutzt.has(z)&&z.p.filter(a=>innen(a,u.p)).length>z.p.length*.7),t=texte.filter(q=>innen(zuPlan(x,[q.x+q.g,q.y+q.g*.7]),u.p));
    if(out.some(h=>innen([r.teile[0].x,r.teile[0].y],h.p)))continue;const alle=t.map(q=>ausText(q.t)).reduce((a,b)=>({...a,...b}),{});
    r.teile.forEach((e,k)=>{
      const netz1=z=>z.p.map(a=>{const c=dreh([a],-r.w,[e.x,e.y])[0];return [c[0]-e.x,c[1]-e.y]}),hier=drin.map(z=>({z,p:netz1(z),papier:z.papier})).filter(z=>{const c=z.p[z.p.length>>1];return Math.abs(c[0])<=e.l/2+.6&&Math.abs(c[1])<=e.b/2+.6}),q=lies(e,hier);
      out.push({p:u.p,t:{...e,w:r.w},will:{...alle,...(q.g?{g:q.g}:{}),...(q.first?{first:q.first,dach:q.walm?'walm':'sattel'}:q.walm?{dach:'walm'}:{})},quelle:k?[]:[...u.teile.map(y=>y.q.i),...(q.g||q.first||q.walm?q.benutzt.map(y=>y.z.q.i):[]),...t.map(y=>y.i)]});
    });
  }
  return out.map(({p,...q})=>q);
}

const api={U,vieleck,formAus,inhaltVon,umrissVon,alsAnteil,LAGE,lageAus,grund,zuPlan,zuPapier,mmJeMeter,beschneide,duenn,geschlossen,ketten,richtung,rechtecke,lies,ausText,netzAus,LEER,gemeint,angelegt,ding,mass,grad,haus,vorschlag,bauten,haeuser,freierName,rechne,waende,wandDing,oeffnungen,oeffDing,hatWaende,decken,deckeDing,treppen,treppeAus,treppeAls,treppeDing,treppenNach,daecher,massketten,GH,geschossVon,geschossName,geschosse,mitWaenden,blattFuer,gebaut,ausStrichen,flaeche,innen,laenge,dreh};
root.TBA_SKIZZE_RAUM=Object.freeze(api);if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
