/* TBA Office · Skizzenbuch, das Dach über einem Grundriss (24.12.2026, Claude): aus dem Umriss der Außenwände, der Form und der Neigung die Flächen,
   First, Grate und Kehlen, die Giebel darunter und die wahre Dachfläche. Flachdach und Pultdach gehen über jedem Umriss, Sattel- und Walmdach über
   rechtwinkligen Häusern, auch im Winkel, und über jedem Umriss ohne einspringende Ecke; sonst gibt es keines (null).
   Ein Haus im Winkel ist mehr als ein Rechteck; das Dach ist, was von den Dächern der Rechtecke oben liegt. Alles in Metern wie skizzen-grundriss.js,
   Höhen ab Oberkante der Wände. Ohne DOM: window.TBA_SKIZZE_DACH, in Node module.exports (Tests). */
(function(root){
'use strict';
const G=()=>root.TBA_SKIZZE_GRUNDRISS||(typeof require!=='undefined'?require('./skizzen-grundriss.js'):null),RAD=Math.PI/180,EPS=1e-6;
const FORMEN=[['flach','Flachdach'],['sattel','Satteldach'],['walm','Walmdach'],['pult','Pultdach']],DICK=.24,FLACH=.38;
const punkt=(a,b)=>a[0]*b[0]+a[1]*b[1],inh=p=>p.reduce((q,a,i)=>{const b=p[(i+1)%p.length];return q+a[0]*b[1]-b[0]*a[1]},0)/2;
// Vieleck ohne einspringende Ecken an einer Halbebene schneiden: übrig bleibt, wo f(x,y) >= 0
function halb(p,f){const o=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],u=f(a),v=f(b);if(u>=-EPS)o.push(a);if(u>EPS&&v<-EPS||u<-EPS&&v>EPS){const t=u/(u-v);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}return o.length>2&&Math.abs(inh(o))>1e-5?o:[]}
const seiten=p=>p.map((a,i)=>{const b=p[(i+1)%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,n=[-(b[1]-a[1])/l,(b[0]-a[0])/l];return {a,b,l,n,c:-punkt(a,n)}}); // Umriss linksherum: n zeigt nach innen, Abstand = punkt(q,n)+c
const ab=(s,q)=>punkt(q,s.n)+s.c,schneide=(p,k)=>{let q=p;for(const s of seiten(k)){q=halb(q,x=>ab(s,x));if(!q.length)break}return q};
// p ohne das Vieleck k (beide ohne einspringende Ecken) → Stücke
function ohne(p,k){const o=[];let rest=p;for(const s of seiten(k)){const weg=halb(rest,x=>-ab(s,x));if(weg.length)o.push(weg);rest=halb(rest,x=>ab(s,x));if(!rest.length)break}return o}

// ---------- Umriss ----------
const weiter=(p,d)=>d?G().ausUmriss(p,-2*d).map(w=>w.a):p;
// Zwei gleich lange Seiten sind auf ein paar Zentimeter gleich lang: Dann zählt die erste, sonst spränge bei einem quadratischen Haus die Richtung.
const cm=n=>Math.round(n*20);
function eigenschaften(p){const s=seiten(p),laengst=Math.max(...s.map(x=>x.l)),lang=s.find(x=>x.l>=laengst*.995),u=[lang.n[1],-lang.n[0]];return {s,u,recht:s.every(x=>Math.min(Math.abs(punkt(x.n,u)),Math.abs(punkt(x.n,[-u[1],u[0]])))<.02),konvex:s.every((x,i)=>{const y=s[(i+1)%s.length];return x.n[0]*y.n[1]-x.n[1]*y.n[0]>-1e-4})}}
// Alle Rechtecke, die in einem rechtwinkligen Umriss Platz haben und in keinem größeren liegen; in der Richtung u
function rechtecke(p,u){
  const n=[-u[1],u[0]],l=p.map(a=>[punkt(a,u),punkt(a,n)]),eins=v=>[...v].sort((a,b)=>a-b).reduce((o,x)=>{if(!o.length||x-o.at(-1)>.02)o.push(x);return o},[]),X=eins(l.map(a=>a[0])),Y=eins(l.map(a=>a[1])),g=G(),voll=X.slice(1).map((x,i)=>Y.slice(1).map((y,j)=>g.innen([(x+X[i])/2,(y+Y[j])/2],l))),o=[];
  const ganz=(i,j,k,m)=>{for(let a=i;a<k;a++)for(let b=j;b<m;b++)if(!voll[a][b])return false;return true};
  for(let i=0;i<X.length-1;i++)for(let k=i+1;k<X.length;k++)for(let j=0;j<Y.length-1;j++)for(let m=j+1;m<Y.length;m++)if(ganz(i,j,k,m)&&!(i&&ganz(i-1,j,k,m))&&!(j&&ganz(i,j-1,k,m))&&!(k<X.length-1&&ganz(i,j,k+1,m))&&!(m<Y.length-1&&ganz(i,j,k,m+1)))o.push([X[i],Y[j],X[k],Y[m]]);
  return o.map(([x0,y0,x1,y1])=>({x0,y0,x1,y1,p:[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(([x,y])=>[u[0]*x+n[0]*y,u[1]*x+n[1]*y])}));
}

// ---------- Flächen ----------
/* Ein Stück Dach ohne einspringende Ecken: Jede Traufe trägt eine Ebene; über jeder Stelle gilt die niedrigste. traufen: Nummern der Seiten */
function stueck(p,traufen,t){const s=seiten(p),l=traufen.map(i=>s[i]);return l.map(x=>({e:[x.n[0]*t,x.n[1]*t,x.c*t],p:l.reduce((q,y)=>y===x||!q.length?q:halb(q,z=>ab(y,z)-ab(x,z)),p)})).filter(f=>f.p.length)}
// Haarfeine Reste vom Schneiden sind keine Dachfläche: unter einem Zentimeter breit
const breit=p=>Math.abs(inh(p))/Math.max(...seiten(p).map(s=>s.l))>.01;
const hoch=(e,q)=>e[0]*q[0]+e[1]*q[1]+e[2],gleich=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<(i===2?.004:.0008));
// Von mehreren Stücken bleibt, was oben liegt.
function oben(stuecke,umrisse){
  return stuecke.flatMap((s,i)=>s.flatMap(f=>{let teile=[f.p];stuecke.forEach((r,j)=>{if(j===i)return;teile=teile.flatMap(p=>[...ohne(p,umrisse[j]),...r.flatMap(g=>{const q=schneide(p,g.p);if(!q.length)return [];const o=halb(q,x=>hoch(f.e,x)-hoch(g.e,x)-(j<i?2e-4:-1e-5));return o.length?[o]:[]})])});return teile.filter(breit).map(p=>({e:f.e,p}))}));
}
/* Wo zwei verschiedene Ebenen aneinanderstoßen: First, Grat oder Kehle; wo keine mehr kommt, der Rand */
function linien(flaechen){
  const o=[],bei=(q,ausser)=>flaechen.findIndex((f,i)=>i!==ausser&&G().innen(q,f.p));
  flaechen.forEach((f,i)=>{const s=seiten(inh(f.p)<0?[...f.p].reverse():f.p);for(const x of s){
    // Eine Kante kann an mehrere Nachbarn grenzen: an ihren Ecken teilen
    const r=[(x.b[0]-x.a[0])/x.l,(x.b[1]-x.a[1])/x.l],t=[0,x.l];for(const g of flaechen)if(g!==f)for(const q of g.p){const v=[q[0]-x.a[0],q[1]-x.a[1]],k=punkt(v,r);if(k>.01&&k<x.l-.01&&Math.abs(punkt(v,x.n))<.004)t.push(k)}t.sort((a,b)=>a-b);
    for(let k=0;k+1<t.length;k++){if(t[k+1]-t[k]<.01)continue;const an=d=>[x.a[0]+r[0]*d,x.a[1]+r[1]*d],a=an(t[k]),b=an(t[k+1]),m=an((t[k]+t[k+1])/2),aus=[m[0]-x.n[0]*.006,m[1]-x.n[1]*.006],j=bei(aus,i);
      if(j<0){o.push({a,b,za:hoch(f.e,a),zb:hoch(f.e,b),art:'rand'});continue}if(j<i||gleich(flaechen[j].e,f.e))continue;const drin=[m[0]+x.n[0]*.2,m[1]+x.n[1]*.2],grat=hoch(f.e,drin)<hoch(flaechen[j].e,drin);o.push({a,b,za:hoch(f.e,a),zb:hoch(f.e,b),art:grat?Math.abs(hoch(f.e,a)-hoch(f.e,b))<.01*(t[k+1]-t[k])?'first':'grat':'kehle'})}
  }});
  // Stücke einer Linie zusammenlegen, auch im Raum gerade: Über die Spitze eines Zeltdachs läuft kein Grat hinweg.
  for(let i=0;i<o.length;i++)for(let j=i+1;j<o.length;j++){const x=o[i],y=o[j];if(x.art!==y.art)continue;const v=[x.b[0]-x.a[0],x.b[1]-x.a[1]],l=Math.hypot(...v),w=[y.b[0]-y.a[0],y.b[1]-y.a[1]];if(Math.abs(v[0]*w[1]-v[1]*w[0])>.002*l*Math.hypot(...w))continue;const nah=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<.02,e=nah(x.b,y.a)?[x.a,x.za,x.b,x.zb,y.b,y.zb]:nah(x.b,y.b)?[x.a,x.za,x.b,x.zb,y.a,y.za]:nah(x.a,y.a)?[x.b,x.zb,x.a,x.za,y.b,y.zb]:nah(x.a,y.b)?[x.b,x.zb,x.a,x.za,y.a,y.za]:null;if(!e)continue;const steil=(p,z,q,w)=>(w-z)/Math.hypot(p[0]-q[0],p[1]-q[1]);if(Math.abs(steil(e[0],e[1],e[2],e[3])-steil(e[2],e[3],e[4],e[5]))>.02)continue;o[i]={a:e[0],b:e[4],za:e[1],zb:e[5],art:x.art};o.splice(j,1);j=i}
  return o.map(({a,b,art})=>({a,b,art}));
}

/* e: {form, n Neigung in Grad, first (beim Satteldach 'l' oder 'b', beim Pultdach 0 bis 3: wohin es steigt), ue Überstand}; p: Umriss der Außenwände.
   → {form,n,flaechen:[{p,z}],linien,rand,flaeche,first,giebel,unten} oder null */
function rechne(e,p0){
  if(!p0||p0.length<3)return null;const p=inh(p0)<0?[...p0].reverse():p0,form=FORMEN.some(f=>f[0]===e.form)?e.form:'flach',ue=Math.max(0,Math.min(3,e.ue??(form==='flach'?0:.5)));
  if(form==='flach'){const r=weiter(p,ue);return {form,n:0,flaechen:[{p:r,z:r.map(()=>FLACH)}],linien:[],rand:r,flaeche:inh(r),first:FLACH,giebel:[],unten:0}}
  const n=Math.max(3,Math.min(70,Number(e.n)||(form==='pult'?10:35))),t=Math.tan(n*RAD),r=weiter(p,ue),x=eigenschaften(r);let st,um;
  if(form==='pult'){const k=((Number(e.first)||0)%4+4)%4,u=[x.u,[-x.u[1],x.u[0]],[-x.u[0],-x.u[1]],[x.u[1],-x.u[0]]][k],c=-Math.min(...r.map(q=>punkt(q,u)));st=[[{e:[u[0]*t,u[1]*t,c*t],p:r}]];um=null}
  else if(x.konvex&&(!x.recht||r.length===4)){
    // Beim Satteldach tragen zwei Seiten, die sich gegenüberliegen; beim Walmdach alle
    const s=x.s,paar=()=>{const l=s.flatMap((a,i)=>s.map((b,j)=>({i,j,g:-punkt(a.n,b.n),l:a.l+b.l}))).filter(q=>q.i<q.j&&q.g>.8).sort((a,b)=>cm(b.l)-cm(a.l));return l.length?(e.first==='b'?l.at(-1):l[0]):null},q=form==='sattel'?paar():null;if(form==='sattel'&&!q)return null;st=[stueck(r,q?[q.i,q.j]:s.map((_,i)=>i),t)];um=[r];
  }else if(x.recht){
    let l=rechtecke(r,x.u);if(form==='walm'){st=l.map(q=>stueck(q.p,[0,1,2,3],t));um=l.map(q=>q.p)}
    else{
      // Das breiteste Rechteck trägt das Hauptdach; die anderen laufen mit ihrem First hinein.
      const breit=q=>Math.min(q.x1-q.x0,q.y1-q.y0),laengs=q=>q.x1-q.x0>=q.y1-q.y0;l=l.sort((a,b)=>cm(breit(b))-cm(breit(a))||cm((b.x1-b.x0)*(b.y1-b.y0))-cm((a.x1-a.x0)*(a.y1-a.y0)));if(e.first==='b'&&l.length>1)l=[l[1],l[0],...l.slice(2)];const h=l[0],liegt=laengs(h),u=x.u,v=[-u[1],u[0]];
      l=l.map((q,i)=>{if(!i||laengs(q)===liegt)return q;const w={...q},[k0,k1]=liegt?['y0','y1']:['x0','x1'],m=(h[k0]+h[k1])/2;if(w[k0]>=h[k0]-.02&&w[k0]<m)w[k0]=m;else if(w[k1]<=h[k1]+.02&&w[k1]>m)w[k1]=m;w.p=[[w.x0,w.y0],[w.x1,w.y0],[w.x1,w.y1],[w.x0,w.y1]].map(([a,b])=>[u[0]*a+v[0]*b,u[1]*a+v[1]*b]);w.liegt=!liegt;return w}).filter(q=>q.x1-q.x0>.3&&q.y1-q.y0>.3);
      st=l.map(q=>stueck(q.p,(q.liegt??laengs(q))?[0,2]:[1,3],t));um=l.map(q=>q.p);
    }
  }else return null;
  const fl=um&&um.length>1?oben(st,um):st.flat(),tief=t*ue,z=(f,q)=>hoch(f.e,q)-tief,flaechen=fl.map(f=>({e:f.e,p:f.p,z:f.p.map(q=>z(f,q))}));
  const hoehe=q=>{let m=null;for(const f of flaechen)if(G().innen(q,f.p)){const w=z(f,q);if(m===null||w>m)m=w}return m},li=form==='pult'?r.map((a,i)=>({a,b:r[(i+1)%r.length],art:'rand'})):linien(flaechen);
  // Giebel: wo das Dach über einer Außenwand höher liegt als die Wand
  const giebel=[];for(const s of seiten(p)){const u=[(s.b[0]-s.a[0])/s.l,(s.b[1]-s.a[1])/s.l],k=[0,s.l];for(const q of li){if(q.art==='rand')continue;const a=ab(s,q.a),b=ab(s,q.b);if(Math.abs(a-b)<1e-6||a>0===b>0)continue;const m=a/(a-b),w=[q.a[0]+(q.b[0]-q.a[0])*m,q.a[1]+(q.b[1]-q.a[1])*m],d=punkt([w[0]-s.a[0],w[1]-s.a[1]],u);if(d>.02&&d<s.l-.02)k.push(d)}k.sort((a,b)=>a-b);
    const an=(d,ein)=>{const q=[s.a[0]+u[0]*d,s.a[1]+u[1]*d],w=hoehe([q[0]+u[0]*ein*.01+s.n[0]*.004,q[1]+u[1]*ein*.01+s.n[1]*.004]);return [...q,Math.max(0,w??0)]};for(let i=0;i+1<k.length;i++){const a=an(k[i],1),b=an(k[i+1],-1);if(a[2]>.03||b[2]>.03)giebel.push([a,b])}}
  return {form,n,flaechen,linien:li,rand:r,flaeche:fl.reduce((q,f)=>q+Math.abs(inh(f.p)),0)/Math.cos(n*RAD),first:Math.max(...flaechen.flatMap(f=>f.z))+DICK,giebel,unten:-tief};
}
/* Fürs Modell: Dreiecke und Kanten ab der Höhe z0. → {dach:{tri,kanten}, wand:{tri,kanten}} */
function koerper(d,z0){
  const g=G(),dach={tri:[],kanten:[]},wand={tri:[],kanten:[]},hebe=(p,z,q)=>{const m=new Map(p.map((a,i)=>[a.join(),z[i]]));return a=>[...a,z0+m.get(a.join())+q]};
  for(const f of d.flaechen){const p=inh(f.p)<0?[...f.p].reverse():f.p,z=p===f.p?f.z:[...f.z].reverse(),o=hebe(p,z,d.form==='flach'?0:DICK),u=hebe(p,z,d.form==='flach'?-FLACH:0);for(const t of g.dreiecke(p)){dach.tri.push(...t.map(o));dach.tri.push(...[...t].reverse().map(u))}}
  // Der Rand: Ortgang, Traufe und Attika haben eine Stirn.
  const rand=d.form==='flach'||d.form==='pult'?d.rand.map((a,i)=>({a,b:d.rand[(i+1)%d.rand.length]})):d.linien.filter(l=>l.art==='rand'),hoeheAn=q=>{let m=null;for(const f of d.flaechen){if(d.form==='flach')return 0;const v=f.e[0]*q[0]+f.e[1]*q[1]+f.e[2]+d.unten;if(f.p.some((a,i)=>g.fuss(q,a,f.p[(i+1)%f.p.length]).n<.01)&&(m===null||v>m))m=v}return m??0},dick=d.form==='flach'?FLACH:DICK;
  for(const {a,b} of rand){const za=z0+hoeheAn(a),zb=z0+hoeheAn(b);dach.tri.push([...a,za],[...b,zb],[...b,zb+dick],[...a,za],[...b,zb+dick],[...a,za+dick]);dach.kanten.push([...a,za+dick],[...b,zb+dick],[...a,za],[...b,zb])}
  for(const l of d.linien)if(l.art!=='rand'){const za=z0+hoeheAn(l.a)+dick,zb=z0+hoeheAn(l.b)+dick;dach.kanten.push([...l.a,za],[...l.b,zb])}
  for(const [a,b] of d.giebel){wand.tri.push([a[0],a[1],z0],[b[0],b[1],z0],[b[0],b[1],z0+b[2]],[a[0],a[1],z0],[b[0],b[1],z0+b[2]],[a[0],a[1],z0+a[2]])}
  return {dach,wand};
}

const api=Object.freeze({FORMEN,rechne,koerper,rechtecke,eigenschaften});root.TBA_SKIZZE_DACH=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
