/* TBA Office · Skizzenbuch, der Grundriss (23.12.2026, Claude; Edgar Martínez: «que puedo dibujar paredes, decken, Fenster, Türen … y se ve
   inmediatamente en 3D»): rechnet mit gezeichneten Wänden. Aus einem Zug von Hand werden gerade Wände im rechten Winkel, die an den vorhandenen
   anschließen; an Ecken und Stößen gehen sie ineinander über; geschlossene Züge sind Räume mit ihrer Fläche; Fenster und Türen sitzen in ihrer Wand
   und wandern mit ihr. Daraus entstehen Umriss, Mengen und die Körper für das Modell.
   Alles in Metern, x nach Osten, y nach Norden. Ohne DOM und ohne Netz; Papier und Meter übersetzt skizzen-raum.js, gezeichnet wird in
   skizzen-bauteile.js, die Hand ist skizzen-bauen.js. window.TBA_SKIZZE_GRUNDRISS, in Node module.exports (Tests). */
(function(root){
'use strict';
const RAUM=()=>root.TBA_SKIZZE_RAUM||(typeof require!=='undefined'?require('./skizzen-raum.js'):null),TREPPE=()=>root.TBA_SKIZZE_TREPPEN||(typeof require!=='undefined'?require('./skizzen-treppen.js'):null),DACH=()=>root.TBA_SKIZZE_DACH||(typeof require!=='undefined'?require('./skizzen-dach.js'):null),RAD=Math.PI/180,NAH=.06;
const klemme=(n,a,b)=>Math.max(a,Math.min(b,n)),abst=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),cm=n=>Math.round(n*100)/100,flaeche=p=>p.reduce((q,a,i)=>{const b=p[(i+1)%p.length];return q+a[0]*b[1]-b[0]*a[1]},0)/2;
const richt=(a,b)=>{const l=abst(a,b)||1;return [(b[0]-a[0])/l,(b[1]-a[1])/l]},links=u=>[-u[1],u[0]],plus=(a,u,t)=>[a[0]+u[0]*t,a[1]+u[1]*t],punkt=(a,b)=>a[0]*b[0]+a[1]*b[1],kreuz=(a,b)=>a[0]*b[1]-a[1]*b[0];
// Zwei Geraden (Punkt, Richtung); null, wenn sie nebeneinander laufen
const schnitt=(p,u,q,v)=>{const n=kreuz(u,v);if(Math.abs(n)<1e-6)return null;const t=kreuz([q[0]-p[0],q[1]-p[1]],v)/n;return plus(p,u,t)};
// Wo p auf der Strecke a–b liegt: {t (0..1), n (Abstand), q (Fußpunkt)}
const fuss=(p,a,b)=>{const l=abst(a,b),u=richt(a,b),t=l?punkt([p[0]-a[0],p[1]-a[1]],u)/l:0,k=klemme(t,0,1),q=plus(a,u,k*l);return {t,n:abst(p,q),q}};

// ---------- Anschlüsse ----------
/* waende: [{i,a:[x,y],b:[x,y],s (Dicke)}]. Je Wandende: frei, eine Ecke mit anderen Enden oder ein Stoß auf eine durchlaufende Wand. */
function anschluesse(waende){
  const k=[],ort=(p)=>{for(const q of k)if(abst(q.p,p)<=NAH)return q;const q={p:[...p],enden:[]};k.push(q);return q};
  waende.forEach((w,i)=>{ort(w.a).enden.push({i,ende:0});ort(w.b).enden.push({i,ende:1})});
  for(const q of k)if(q.enden.length===1){const {i}=q.enden[0];let best=null;waende.forEach((w,j)=>{if(j===i)return;const f=fuss(q.p,w.a,w.b),l=abst(w.a,w.b);if(f.n<=w.s/2+NAH&&f.t*l>NAH&&(1-f.t)*l>NAH&&(!best||f.n<best.n))best={j,n:f.n}});if(best)q.stoss=best.j}
  return k;
}
/* Der Grundriss jeder Wand: an Ecken auf Gehrung, am Stoß bis an die Kante der anderen Wand. → [{i,p:[Punkte, linksherum], links0…}] mit je vier Eckpunkten
   (r0,l0 am Anfang, r1,l1 am Ende; rechts und links von a nach b) */
function umrisse(waende){
  const k=anschluesse(waende),e=waende.map(()=>[null,null]);
  for(const q of k){
    const arme=q.enden.map(({i,ende})=>{const w=waende[i],u=ende?richt(w.b,w.a):richt(w.a,w.b);return {i,ende,u,s:w.s,w:Math.atan2(u[1],u[0])}}).sort((a,b)=>a.w-b.w);
    if(arme.length===1){
      const a=arme[0],n=links(a.u),L=plus(q.p,n,a.s/2),R=plus(q.p,n,-a.s/2);let l=L,r=R;const frei=q.stoss===undefined;
      if(!frei){const w=waende[q.stoss],v=richt(w.a,w.b),m=links(v),seite=Math.sign(punkt(m,a.u))||1,kante=plus(w.a,m,seite*w.s/2);l=schnitt(L,a.u,kante,v)||L;r=schnitt(R,a.u,kante,v)||R}
      e[a.i][a.ende]={l,r,frei};continue;
    }
    // Zwischen zwei Armen, im Winkel nebeneinander: Die linke Kante des einen trifft die rechte des nächsten.
    arme.forEach((a,j)=>{const b=arme[(j+1)%arme.length],na=links(a.u),nb=links(b.u),A=plus(q.p,na,a.s/2),B=plus(q.p,nb,-b.s/2);let x=schnitt(A,a.u,B,b.u);const weit=Math.max(a.s,b.s)*2.2;if(!x||abst(x,q.p)>weit||Math.abs(kreuz(a.u,b.u))<.05){a.lp=A;b.rp=B}else{a.lp=x;b.rp=x}});
    const glatt=arme.length===2&&punkt(arme[0].u,arme[1].u)<-.9995&&Math.abs(arme[0].s-arme[1].s)<.002;
    for(const a of arme)e[a.i][a.ende]={l:a.lp,r:a.rp,m:arme.length>2?q.p:null,glatt};
  }
  return waende.map((w,i)=>{const A=e[i][0],B=e[i][1];return {i:w.i,l0:A.l,r0:A.r,l1:B.r,r1:B.l,frei:[!!A.frei,!!B.frei],glatt:[!!A.glatt,!!B.glatt],p:[A.r,B.l,...(B.m?[B.m]:[]),B.r,A.l,...(A.m?[A.m]:[])]}});
}

// ---------- Räume ----------
/* Geschlossene Flächen zwischen den Achsen, nach innen bis an die Wandkanten. → {raeume:[{p,flaeche,mitte,waende,loecher?}], aussen:[{p,flaeche}]}
   Steht etwas frei in einem Raum (ein Kern, ein Bad im Loft), ist sein Umriss ein Loch in diesem Raum (loecher) und kein zweites Haus: Es zählt weder
   bei der BGF noch bei der Fläche des Raums mit. Ob ein Punkt in einem Raum liegt, sagt imRaum. */
function raeume(waende){
  const orte=[],ort=p=>{for(let i=0;i<orte.length;i++)if(abst(orte[i],p)<=NAH)return i;orte.push([...p]);return orte.length-1},teil=[];
  // Jede Achse an Ecken, Stößen und Kreuzungen teilen
  const schnitte=waende.map(w=>[[0,w.a],[1,w.b]]);
  waende.forEach((w,i)=>waende.forEach((v,j)=>{if(i===j)return;for(const p of [v.a,v.b]){const f=fuss(p,w.a,w.b);if(f.n<=w.s/2+NAH&&f.t>0&&f.t<1)schnitte[i].push([f.t,f.q])}if(j>i){const u=richt(w.a,w.b),x=richt(v.a,v.b),q=schnitt(w.a,u,v.a,x);if(q){const f=fuss(q,w.a,w.b),g=fuss(q,v.a,v.b);if(f.n<1e-6&&g.n<1e-6&&f.t>0&&f.t<1&&g.t>0&&g.t<1){schnitte[i].push([f.t,q]);schnitte[j].push([g.t,q])}}}}));
  // Endet eine Wand an der Kante einer anderen, gehört ihr Ende auf deren Achse.
  const aufAchse=p=>{for(const w of waende){const f=fuss(p,w.a,w.b),l=abst(w.a,w.b);if(f.n>NAH&&f.n<=w.s/2+NAH&&f.t*l>NAH&&(1-f.t)*l>NAH)return f.q}return p};
  const paar=new Set();schnitte.forEach((l,i)=>{const o=l.sort((a,b)=>a[0]-b[0]).map(x=>ort(aufAchse(x[1])));for(let j=0;j+1<o.length;j++){const a=o[j],b=o[j+1];if(a===b)continue;const k=a<b?a+'-'+b:b+'-'+a;if(paar.has(k))continue;paar.add(k);teil.push({a,b,w:i})}});
  // Sackgassen gehören zu keinem Raum.
  let l=teil;for(;;){const n=new Map();for(const t of l){n.set(t.a,(n.get(t.a)||0)+1);n.set(t.b,(n.get(t.b)||0)+1)}const r=l.filter(t=>n.get(t.a)>1&&n.get(t.b)>1);if(r.length===l.length)break;l=r}
  const halb=l.flatMap((t,i)=>[{von:t.a,zu:t.b,w:t.w,i,um:0},{von:t.b,zu:t.a,w:t.w,i,um:1}]),ab=new Map();for(const h of halb){const p=orte[h.von],q=orte[h.zu];h.winkel=Math.atan2(q[1]-p[1],q[0]-p[0]);if(!ab.has(h.von))ab.set(h.von,[]);ab.get(h.von).push(h)}for(const x of ab.values())x.sort((a,b)=>a.winkel-b.winkel);
  const gegen=h=>halb[h.i*2+(h.um?0:1)],weiter=h=>{const x=ab.get(h.zu),j=x.indexOf(gegen(h));return x[(j-1+x.length)%x.length]},gesehen=new Set(),innenL=[],aussenL=[];
  for(const h of halb){if(gesehen.has(h))continue;const ring=[];let x=h;while(!gesehen.has(x)&&ring.length<4000){gesehen.add(x);ring.push(x);x=weiter(x)}
    // Die Kante läuft neben der Achse ihrer Wand, nicht von Knoten zu Knoten: Zwei Stöße, die um ein paar Zentimeter versetzt sind, teilen sich einen Knoten.
    const achse=ring.map(r=>orte[r.von]),F=flaeche(achse),u=ring.map(r=>{const w=waende[r.w],v=richt(w.a,w.b);return punkt(v,[orte[r.zu][0]-orte[r.von][0],orte[r.zu][1]-orte[r.von][1]])<0?[-v[0],-v[1]]:v}),n=ring.length;if(Math.abs(F)<.05)continue;
    // Linksherum liegt der Raum links; außen herum die Außenkante, auch sie links der Laufrichtung.
    const an=(i,o)=>{const w=waende[ring[i].w];return plus(plus(w.a,u[i],punkt([o[0]-w.a[0],o[1]-w.a[1]],u[i])),links(u[i]),w.s/2)},kante=ring.map((r,i)=>an(i,orte[r.von])),p=[];
    ring.forEach((r,i)=>{const j=(i+n-1)%n,x=schnitt(kante[j],u[j],kante[i],u[i]);if(x&&Math.abs(kreuz(u[j],u[i]))>.02)p.push(x);else{const vor=an(j,orte[r.von]);if(abst(vor,kante[i])>.001||punkt(u[j],u[i])<0)p.push(vor,kante[i])}});
    if(p.length<3)continue;const f=Math.abs(flaeche(p)),eintrag={p,flaeche:f,achse,waende:[...new Set(ring.map(r=>waende[r.w].i))]};if(F>0){if(flaeche(p)>.2)innenL.push(eintrag)}else aussenL.push(eintrag)}
  const frei=aussenL.filter(a=>{const um=innenL.filter(r=>!r.waende.some(w=>a.waende.includes(w))&&innen(a.achse[0],r.p)).sort((x,y)=>Math.abs(flaeche(x.p))-Math.abs(flaeche(y.p)))[0];if(!um)return true;(um.loecher||=[]).push(a.p);um.flaeche-=a.flaeche;return false});
  return {raeume:innenL.map(r=>({...r,mitte:innenpunkt(r.p,r.loecher)})).sort((a,b)=>b.flaeche-a.flaeche),aussen:frei};
}
const innen=(q,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [x1,y1]=p[i],[x2,y2]=p[j];if((y1>q[1])!==(y2>q[1])&&q[0]<(x2-x1)*(q[1]-y1)/(y2-y1)+x1)c=!c}return c};
const imRaum=(q,r)=>innen(q,r.p)&&!(r.loecher||[]).some(l=>innen(q,l));
// Eine Stelle weit weg von allen Wänden: dort steht der Name des Raums.
function innenpunkt(p,loecher=[]){
  const xs=p.map(a=>a[0]),ys=p.map(a=>a[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);let best=null;const weit=q=>Math.min(...[p,...loecher].flatMap(r=>r.map((a,i)=>fuss(q,a,r[(i+1)%r.length]).n))),m=[(x0+x1)/2,(y0+y1)/2];
  for(let i=1;i<16;i++)for(let j=1;j<16;j++){const q=[x0+(x1-x0)*i/16,y0+(y1-y0)*j/16];if(!imRaum(q,{p,loecher}))continue;const w=weit(q)-abst(q,m)*.12;if(!best||w>best.w)best={w,q}}return best?best.q:m;
}

// ---------- Vom Zug zur Wand ----------
/* Ein Zug von Hand, in Metern. waende: was schon da ist; o: {richtungen (Bogenmaß), raster (m), nah (m, wie weit das Ende greift)}.
   → {waende:[{a,b}], zu} oder null. Gerade, in den Richtungen des Hauses, an vorhandene Wände angeschlossen. */
function ausZug(p,waende=[],{richtungen=[],raster=.125,nah=.5,fein=false}={}){
  const R=RAUM();if(p.length<2)return null;const l=R.laenge(p);if(l<.3)return null;const zu=abst(p[0],p.at(-1))<Math.max(nah*1.4,l*.09)&&l>nah*6;
  let q=R.duenn(zu?[...p,p[0]]:p,klemme(l*.022,.16,.55));
  // Haken am Anfang und Ende, die nur die Hand gemacht hat
  const kurz=Math.max(nah*.7,l*.03);while(q.length>2&&abst(q[0],q[1])<kurz)q=[q[0],...q.slice(2)];while(q.length>2&&abst(q.at(-1),q.at(-2))<kurz)q=[...q.slice(0,-2),q.at(-1)];for(let i=1;i+2<q.length;)if(abst(q[i],q[i+1])<kurz){q.splice(i,2,[(q[i][0]+q[i+1][0])/2,(q[i][1]+q[i+1][1])/2])}else i++;
  let ecken=zu?q.slice(0,-1):q;if(ecken.length<2)return null;
  // Die Hauptrichtung: die der vorhandenen Wände, sonst die längste Seite, wenn sie nicht ohnehin fast waagrecht oder senkrecht ist
  const n=ecken.length,seiten=[];for(let i=0;i<(zu?n:n-1);i++)seiten.push([ecken[i],ecken[(i+1)%n]]);const viertel=w=>((w%(Math.PI/2))+Math.PI/2)%(Math.PI/2),neben=(a,b)=>{const d=Math.abs(viertel(a-b));return Math.min(d,Math.PI/2-d)},winkel=([a,b])=>Math.atan2(b[1]-a[1],b[0]-a[0]);
  const lang=[...seiten].sort((a,b)=>abst(...b)-abst(...a))[0],wl=winkel(lang),wahl=[...waende.map(w=>winkel([w.a,w.b])),...richtungen,0].map(viertel).sort((a,b)=>neben(a,wl)-neben(b,wl)),haupt=neben(wahl[0],wl)<11*RAD?wahl[0]:viertel(wl);
  const gerade=seiten.map(s=>{const w=winkel(s),k=Math.round((w-haupt)/(Math.PI/2))*Math.PI/2+haupt,d=Math.abs(Math.atan2(Math.sin(w-k),Math.cos(w-k))),h=Math.round((w-haupt)/(Math.PI/4))*Math.PI/4+haupt,dh=Math.abs(Math.atan2(Math.sin(w-h),Math.cos(w-h))),z=fein?w:d<17*RAD?k:dh<6*RAD?h:w;return {m:[(s[0][0]+s[1][0])/2,(s[0][1]+s[1][1])/2],u:[Math.cos(z),Math.sin(z)],s}});
  // Zwei Stücke in einer Richtung sind eine Wand.
  for(let i=0;i<gerade.length&&gerade.length>1;){const a=gerade[i],b=gerade[(i+1)%gerade.length];if((i+1<gerade.length||zu)&&a!==b&&Math.abs(kreuz(a.u,b.u))<.02&&punkt(a.u,b.u)>0){const la=abst(...a.s),lb=abst(...b.s),t=lb/(la+lb||1);a.m=[a.m[0]+(b.m[0]-a.m[0])*t,a.m[1]+(b.m[1]-a.m[1])*t];a.s=[a.s[0],b.s[1]];gerade.splice((i+1)%gerade.length,1);if(i>=gerade.length)break}else i++}
  const g=gerade.length;
  // Läuft eine Seite fast in der Achse einer vorhandenen Wand, liegt sie darin.
  if(!fein)for(const s of gerade)for(const w of waende){const v=richt(w.a,w.b);if(Math.abs(kreuz(v,s.u))>.02)continue;const d=kreuz(v,[s.m[0]-w.a[0],s.m[1]-w.a[1]]);if(Math.abs(d)<nah*.6){s.m=plus(s.m,links(v),-d);break}}
  const fang=(e,u)=>{let best=null;for(const w of waende)for(const q1 of [w.a,w.b]){const d=abst(q1,e);if(d<nah&&(!best||d<best.d))best={d,p:q1,ecke:true}}if(!best)for(const w of waende){const f=fuss(e,w.a,w.b);if(f.n<Math.max(nah,w.s/2+.1)&&(!best||f.n<best.d)){const x=u?schnitt(e,u,w.a,richt(w.a,w.b)):null;best={d:f.n,p:x&&fuss(x,w.a,w.b).n<.01?x:f.q}}}return best};
  let ck=[];
  if(zu&&g>=3)for(let i=0;i<g;i++){const a=gerade[(i+g-1)%g],b=gerade[i];ck.push(schnitt(a.m,a.u,b.m,b.u)||b.s[0])}
  else{for(let i=0;i<=g;i++)if(i===0||i===g){const s=gerade[i?g-1:0],e=i?s.s[1]:s.s[0];ck.push(plus(s.m,s.u,punkt([e[0]-s.m[0],e[1]-s.m[1]],s.u)))}else ck.push(schnitt(gerade[i-1].m,gerade[i-1].u,gerade[i].m,gerade[i].u)||gerade[i].s[0])}
  const rund=(t)=>fein?Math.round(t*100)/100:Math.round(t/raster)*raster;
  if(zu&&g>=3){
    // Ein Ring: Die erste Ecke liegt fest (an einer vorhandenen, wenn eine nahe ist), die Maße laufen im Raster.
    const f=ck.map((c,i)=>({i,f:fang(c)})).filter(x=>x.f?.ecke).sort((a,b)=>a.f.d-b.f.d)[0],von=f?.i||0,o=[...ck.slice(von),...ck.slice(0,von)],start=f?f.f.p:o[0],rechtwinklig=gerade.every(s=>neben(winkel([[0,0],s.u]),haupt)<.01),neu=[start];
    if(rechtwinklig){const e=[Math.cos(haupt),Math.sin(haupt)],h=links(e),netz=c=>[rund(punkt([c[0]-o[0][0],c[1]-o[0][1]],e)),rund(punkt([c[0]-o[0][0],c[1]-o[0][1]],h))];for(const c of o.slice(1)){const [x,y]=netz(c);neu.push(plus(plus(start,e,x),h,y))}}else for(const c of o.slice(1))neu.push([start[0]+c[0]-o[0][0],start[1]+c[1]-o[0][1]]);
    const w=neu.map((a,i)=>({a,b:neu[(i+1)%neu.length]})).filter(x=>abst(x.a,x.b)>.2);return w.length>=3?{waende:w,zu:true}:null;
  }
  // Ein offener Zug: Anfang und Ende greifen nach dem, was da ist; dazwischen laufen die Längen im Raster.
  const u0=gerade[0].u,u1=gerade.at(-1).u,A=fein?null:fang(ck[0],u0),E=fein?null:fang(ck.at(-1),u1),neu=[A?A.p:ck[0]];
  for(let i=0;i<g;i++){const u=gerade[i].u,t=rund(punkt([ck[i+1][0]-ck[i][0],ck[i+1][1]-ck[i][1]],u)+(i===0&&A?punkt([ck[0][0]-A.p[0],ck[0][1]-A.p[1]],u):0));neu.push(plus(neu[i],u,t))}
  if(E&&abst(E.p,neu.at(-1))<nah*2.2){
    const e=neu.length-1;if(g===1){const q1=schnitt(neu[0],u0,E.p,links(u0));neu[1]=Math.abs(kreuz(u0,[E.p[0]-neu[0][0],E.p[1]-neu[0][1]]))<.02||!q1?E.p:plus(neu[0],u0,punkt([E.p[0]-neu[0][0],E.p[1]-neu[0][1]],u0))}
    else{neu[e]=E.p;const x=schnitt(neu[e-2]||neu[0],gerade[g-2].u,E.p,u1);if(x&&abst(x,neu[e-1])<nah*3)neu[e-1]=x}
  }
  const w=[];for(let i=0;i+1<neu.length;i++)if(abst(neu[i],neu[i+1])>.15)w.push({a:neu[i],b:neu[i+1]});return w.length?{waende:w,zu:false}:null;
}

// ---------- Ändern: Was verbunden ist, bleibt verbunden ----------
/* Eine Wand quer verschieben, eine Ecke ziehen oder eine Wand auf eine Länge bringen. was: {i,quer:Meter} (nach links von a nach b), {p:Punkt, zu:Punkt,
   i? (die Wand, deren Ende man hält)} oder {i,laenge:Meter}. → [{i,a,b}] nur, was sich ändert */
function bewege(waende,was){
  const neu=waende.map(w=>({...w,a:[...w.a],b:[...w.b]})),ist=(p,q)=>abst(p,q)<=NAH,schraeg=(v,w)=>Math.abs(kreuz(richt(v.a,v.b),richt(w.a,w.b)))>.1,
    stoesst=(p,v)=>{const f=fuss(p,v.a,v.b);return f.n<=v.s/2+NAH&&f.t>0&&f.t<1&&!ist(p,v.a)&&!ist(p,v.b)?f:null},anDurchlaufender=(p,ausser)=>waende.some(v=>!ausser.includes(v)&&stoesst(p,v));
  if(was.laenge>0){
    // Fest bleibt das linke, bei einer senkrechten Wand das untere Ende; hängt nur eines der beiden frei, bewegt sich das freie.
    const w=waende.find(w=>w.i===was.i);if(!w)return [];const l=abst(w.a,w.b),v=richt(w.a,w.b),haengt=e=>{const da=waende.filter(x=>x!==w&&schraeg(x,w)),ecke=da.filter(x=>ist(x.a,w[e])||ist(x.b,w[e]));return (ecke.length?ecke:da.filter(x=>stoesst(w[e],x))).map(x=>({x,weit:Math.round(Math.min(abst(x.a,w[e]),abst(x.b,w[e]))*100)}))},A=haengt('a'),B=haengt('b'),b=A.length&&B.length||!A.length&&!B.length?Math.abs(v[0])>=Math.abs(v[1])?v[0]>0:v[1]>0:!B.length;
    const ende=b?'b':'a',u=b?v:[-v[0],-v[1]],um=was.laenge-l,winkel=x=>Math.abs(kreuz(richt(x.a,x.b),v));if(Math.abs(um)<.0005)return [];
    // Treffen sich dort mehrere, geht die mit, die genau an der Ecke endet; bei einer Außenwand die Außenwand.
    const l2=b?B:A,umrisse=l2.length>1?raeume(waende).aussen:[],frei=x=>freieSeite(x,umrisse)?0:1,quer=l2.length?l2.map(q=>({...q,frei:l2.length>1?frei(q.x):0})).sort((x,y)=>x.weit-y.weit||x.frei-y.frei||winkel(y.x)-winkel(x.x))[0].x:null;
    // Steht dort eine Wand quer, geht sie im Ganzen mit: Das Haus wird länger, nicht schief.
    if(quer)return bewege(waende,{i:quer.i,quer:um*punkt(u,links(richt(quer.a,quer.b)))});return bewege(waende,{i:w.i,p:w[ende],zu:plus(w[ende],u,um)});
  }
  if(was.p){
    // Läuft unter der Ecke eine Wand durch, treffen sich dort nur zwei Stöße: Dann bewegt sich allein die Wand, die man hält.
    const hier=waende.filter(w=>ist(w.a,was.p)||ist(w.b,was.p)),allein=was.i&&anDurchlaufender(was.p,hier);
    for(const [j,w] of neu.entries())for(const e of ['a','b'])if(ist(waende[j][e],was.p)&&(!allein||w.i===was.i))w[e]=[...was.zu];
    // Was an einer Wand anstößt, die sich dabei dreht, bleibt an ihr: Es wird in seiner Richtung länger oder kürzer.
    waende.forEach((w,k)=>{const n=neu[k];if(!(abst(n.a,w.a)>1e-9||abst(n.b,w.b)>1e-9)||abst(n.a,n.b)<.1)return;const u=richt(n.a,n.b),L=abst(n.a,n.b);
      waende.forEach((v,j)=>{if(j===k)return;for(const e of ['a','b']){if(ist(v[e],was.p))continue;const f=stoesst(v[e],w);if(!f)continue;const x=schnitt(v.a,richt(v.a,v.b),n.a,u),t=x&&punkt([x[0]-n.a[0],x[1]-n.a[1]],u)/L;neu[j][e]=x&&Math.abs(kreuz(richt(v.a,v.b),u))>.1&&t>=0&&t<=1&&abst(x,v[e])<=abst(was.p,was.zu)*4+.01?x:plus(n.a,u,f.t*L)}})});
  }
  else{
    const k=waende.findIndex(w=>w.i===was.i);if(k<0)return [];
    // Eine Wand aus mehreren Stücken in einer Flucht, ohne dass am Übergang etwas abzweigt, geht im Ganzen mit.
    const reihe=[k],rand=[{p:waende[k].a},{p:waende[k].b}];for(const r of rand)for(let m=0;m<waende.length;m++){const da=waende.map((v,j)=>({v,j})).filter(({v,j})=>!reihe.includes(j)&&(ist(v.a,r.p)||ist(v.b,r.p)));if(da.length!==1||schraeg(da[0].v,waende[k])||anDurchlaufender(r.p,[...reihe.map(j=>waende[j]),da[0].v]))break;reihe.push(da[0].j);r.p=ist(da[0].v.a,r.p)?da[0].v.b:da[0].v.a}
    const w=reihe.length>1?{...waende[k],a:rand[0].p,b:rand[1].p}:waende[k],u=richt(w.a,w.b),n=links(richt(waende[k].a,waende[k].b)),dabei=j=>reihe.includes(j),a=plus(w.a,n,was.quer),b=plus(w.b,n,was.quer);
    // Anschließende Wände werden länger oder kürzer und behalten ihre Richtung.
    const ecke=(alt,neuP)=>{const andere=waende.map((v,j)=>({v,j})).filter(({v,j})=>!dabei(j)&&(ist(v.a,alt)||ist(v.b,alt)));if(!andere.length)for(const [j,v] of waende.entries()){const f=dabei(j)?null:stoesst(alt,v);if(f&&fuss(neuP,v.a,v.b).n>v.s/2+NAH&&schraeg(v,w))andere.push({v,j})}
      let best=null;for(const {v} of andere){const x=schnitt(v.a,richt(v.a,v.b),a,u);if(x&&schraeg(v,w)&&abst(x,alt)<Math.abs(was.quer)*4+.01&&(!best||abst(x,alt)<abst(best,alt)-1e-9))best=x}return best||neuP},A=ecke(w.a,a),B=ecke(w.b,b);
    const spaeter=[],enden=[[w.a,A],[w.b,B]],bleibt=p=>waende.some((v,j)=>!dabei(j)&&(ist(v.a,p)||ist(v.b,p))&&!schraeg(v,w));
    waende.forEach((v,j)=>{
      if(dabei(j)){for(const e of ['a','b'])neu[j][e]=[...(ist(v[e],w.a)?A:ist(v[e],w.b)?B:plus(v[e],n,was.quer))];return}
      for(const e of ['a','b']){
        const z=enden.find(([p])=>ist(v[e],p));
        if(z){
          // Was in derselben Flucht jenseits anschließt, bleibt stehen, ebenso, was dort nur an einer durchlaufenden Wand anstößt. Was quer dazu steht,
          // reicht dann bis zu beiden.
          if(!schraeg(v,w))continue;const [p,q]=z,o=v[e==='a'?'b':'a'];if(anDurchlaufender(p,[...reihe.map(m=>waende[m]),v]))continue;if(Math.abs(kreuz([q[0]-v.a[0],q[1]-v.a[1]],richt(v.a,v.b)))>.02+abst(v[e],p)){spaeter.push([j,e,p,q]);continue}neu[j][e]=bleibt(p)&&abst(o,p)>abst(o,q)?[...v[e]]:[...q];
        }else if(stoesst(v[e],w)){const x=schnitt(v.a,richt(v.a,v.b),A,richt(A,B));if(x&&schraeg(v,w))neu[j][e]=x}
      }});
    // Eine dritte Wand an der Ecke, die nicht zur neuen Ecke zeigt, wird nicht schief: Sie bleibt, wenn dort noch eine Wand steht, sonst reicht sie bis zur bewegten.
    for(const [j,e,p,q] of spaeter){const v=waende[j];if(neu.some((x,k)=>{if(k===j)return false;const f=fuss(v[e],x.a,x.b);return f.n<=x.s/2+NAH&&f.t>=0&&f.t<=1}))continue;const x=schnitt(v.a,richt(v.a,v.b),A,richt(A,B));neu[j][e]=x&&abst(x,p)<Math.abs(was.quer)*4+.01?x:[...q]}
  }
  return neu.filter((w,j)=>abst(w.a,waende[j].a)>1e-6||abst(w.b,waende[j].b)>1e-6).filter(w=>abst(w.a,w.b)>.1).map(({i,a,b})=>({i,a,b}));
}

// ---------- Öffnungen ----------
/* Eine Öffnung sitzt in ihrer Wand: {i,an (Wand), m (Meter von a bis zu ihrer Mitte), w (Breite), bh (Brüstung), hh (Höhe), art}. Sie bleibt mit etwas
   Abstand in der Wand und stößt an keine andere. ecke: wo das Haus beginnt, von a aus gemessen (hausecke); von dort läuft das Raster, damit der Pfeiler
   ein rundes Maß bekommt. → m oder null, wenn kein Platz ist */
const hausecke=(waende,w)=>{const i=waende.findIndex(x=>x.i===w.i);if(i<0)return 0;const q=umrisse(waende)[i],u=richt(w.a,w.b),t=p=>punkt([p[0]-w.a[0],p[1]-w.a[1]],u);return Math.min(t(q.l0),t(q.r0))};
function sitz(w,m,breit,andere=[],raster=.05,ecke=0){
  const l=abst(w.a,w.b),rand=.12;if(l<breit+2*rand)return null;const passt=x=>x-breit/2>=rand-1e-6&&x+breit/2<=l-rand+1e-6&&andere.every(o=>Math.abs(o.m-x)>=(o.w+breit)/2+.1-1e-6),ab=breit/2+ecke,r=x=>Math.round((x-ab)/raster)*raster+ab,s=klemme(r(m),breit/2+rand,l-breit/2-rand);
  const fein=x=>Math.round(x*1e4)/1e4;if(passt(s))return fein(s);let best=null;for(let d=raster;d<l;d+=raster)for(const x of [m-d,m+d]){const q=r(x);if(passt(q)&&(best===null||Math.abs(q-m)<Math.abs(best-m)))best=q;if(best!==null)return fein(best)}return null;
}
/* Was aus den Öffnungen einer Wand wird, wenn sie sich ändert (alt, neu: die Wand vorher und nachher; l: ihre Öffnungen {i,m,w}). Sie bleiben, wo sie im
   Haus sind. Wer dort nicht mehr passt, rückt höchstens um seine Breite; wer auch dann keinen Platz hat, geht mit der Wand (weg). → [{...o,m}|{...o,weg:true}] */
function mitWand(alt,neu,l){
  const u=richt(neu.a,neu.b),v=richt(alt.a,alt.b),L=abst(neu.a,neu.b),da=[],o=l.map(x=>{const p=plus(alt.a,v,x.m);return {...x,z:punkt([p[0]-neu.a[0],p[1]-neu.a[1]],u)}}),ragt=x=>Math.max(0,.12-(x.z-x.w/2),x.z+x.w/2-(L-.12));
  const frei=x=>da.every(y=>Math.abs(y.m-x.z)>=Math.min((y.w+x.w)/2+.1,Math.abs(y.z-x.z))-1e-6);
  for(const x of [...o].sort((a,b)=>ragt(a)-ragt(b))){if(ragt(x)<1e-6&&frei(x))x.m=cm(x.z);else{const m=sitz(neu,x.z,x.w,da);if(m===null||Math.abs(m-x.z)>Math.max(x.w,.6)){x.weg=true;continue}x.m=m}da.push(x)}
  return o.map(({z,...x})=>x);
}
/* Auf welcher Seite einer Wand es ins Freie geht: 1 links (von a nach b), -1 rechts, 0 nirgends. aussen: die Umrisse aus raeume(). Nachgesehen wird die
   ganze Wand entlang: In ihrer Mitte kann eine Innenwand anstoßen, und eine lange Wand kann im Haus weiterlaufen. */
function freieSeite(w,aussen){
  if(!aussen.length)return 0;const u=richt(w.a,w.b),n=links(u),l=abst(w.a,w.b),z=Math.max(5,Math.min(60,Math.ceil(l/.2))),draussen=q=>!aussen.some(r=>innen(q,r.p));let L=0,R=0;
  for(let i=0;i<z;i++){const c=plus(w.a,u,l*(i+.5)/z),a=draussen(plus(c,n,w.s/2+.04)),b=draussen(plus(c,n,-w.s/2-.04));if(a!==b)a?L++:R++}
  const m=Math.max(L,R);return m*l/z<Math.min(.5,l*.3)?0:L>R?1:-1;
}
/* Eine Decke, die genau über dem Haus liegt, geht mit, wenn sich seine Wände ändern. vor, nach: die Umrisse aus raeume(); decken: [{i,p}] → nur, was mitgeht */
function mitHaus(vor,nach,decken){
  const am=(p,q)=>p.every(c=>q.some((b,i)=>fuss(c,b,q[(i+1)%q.length]).n<.03)),mitte=p=>{const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]);return [(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2]};
  return decken.flatMap(d=>{const a=vor.find(u=>am(d.p,u.p)&&am(u.p,d.p));if(!a||!nach.length||am(d.p,nach[0].p)&&am(nach[0].p,d.p))return [];const m=mitte(a.p),b=[...nach].sort((u,w)=>abst(mitte(u.p),m)-abst(mitte(w.p),m))[0];return [{...d,p:[...b.p].reverse()}]});
}
/* Dasselbe für Schritte an der Zeichnung d, für Decken wie für Dächer, ob von Hand, mit Worten oder weil ein Aufbau dicker wird: ops → ops, dahinter die der Decken */
function mitDecken(d,ops){
  const R=RAUM(),x=R.grund(d),blaetter=new Set();if(!x)return ops;
  for(const [a,i,w] of ops){const e=a==='+'?i:a==='-'||a==='~'?d.dinge.get(i):null;if(e?.a==='e'&&e.e==='wand'&&(a!=='~'||'ax' in w||'s' in w))blaetter.add(e.b)}
  const dazu=[];let nach=null;
  for(const b of blaetter){
    const decken=[...R.decken(d,x,b),...R.daecher(d,x,b)].filter(f=>!ops.some(o=>o[1]===f.i&&(o[0]==='-'||o[2]?.pl)));if(!decken.length)continue;
    if(!nach){nach={...d,dinge:new Map(d.dinge)};for(const [a,i,w] of ops){if(a==='+')nach.dinge.set(i.i,{...i});else if(a==='-')nach.dinge.delete(i);else if(a==='~'&&nach.dinge.has(i))nach.dinge.set(i,{...nach.dinge.get(i),...w})}}
    for(const f of mitHaus(raeume(R.waende(d,x,b)).aussen,raeume(R.waende(nach,x,b)).aussen,decken))dazu.push(['~',f.i,R.deckeDing(x,f.p)]);
  }
  return dazu.length?[...ops,...dazu]:ops;
}
const FENSTER={w:1.26,bh:.9,hh:1.38},TUER={w:1.01,bh:0,hh:2.135};

// ---------- Mengen und Körper ----------
// Eine Öffnung endet spätestens unter der Decke; so hoch ist sie wirklich.
const lichte=(o,h)=>Math.max(0,Math.min(o.hh,h-(o.bh||0)));
/* geschoss: {waende,oeffnungen,decken,hoehe (Geschosshöhe), decke (Dicke der Decke über dem Geschoss)}. → Flächen je Typ ohne Öffnungen, Räume, Umriss */
function mengen({waende,oeffnungen=[],decken=[],treppen=[],daecher=[],hoehe=3,decke=.3}){
  const h=Math.max(1,hoehe-decke),r=raeume(waende),u=umrisse(waende),je=new Map(),loch=w=>oeffnungen.filter(o=>o.an===w.i).reduce((a,o)=>a+o.w*lichte(o,h),0);
  waende.forEach((w,j)=>{const q=u[j],l=(abst(q.l0,q.l1)+abst(q.r0,q.r1))/2,k=w.typ||'',x=je.get(k)||{typ:k,laenge:0,flaeche:0};x.laenge+=l;x.flaeche+=Math.max(0,l*h-loch(w));je.set(k,x)});
  const nrf=r.raeume.reduce((a,x)=>a+x.flaeche,0),bgf=r.aussen.reduce((a,x)=>a+x.flaeche,0);return {nrf,bgf,raeume:r.raeume,aussen:r.aussen,typen:[...je.values()],decken:decken.map(q=>({typ:q.typ||'',flaeche:Math.abs(flaeche(q.p))})),fensterzahl:oeffnungen.filter(o=>o.art==='fenster').length,fenster:oeffnungen.filter(o=>o.art==='fenster').reduce((a,o)=>a+o.w*lichte(o,h),0),tueren:oeffnungen.filter(o=>o.art==='tuer').length,
    treppen:treppen.length?treppen.map(x=>TREPPE().rechne(x.e,hoehe)):[],daecher:daecher.length?daecher.flatMap(x=>{const r=DACH().rechne(x.e,x.p);return r?[r]:[]}):[]};
}
// Der Umriss einer Treppe im Grundriss; darüber ist die Decke offen.
const treppenloch=(x,hoehe)=>{const T=TREPPE(),t=T.rechne(x.e,hoehe);return t.umriss.map(T.imPlan(t,x.m,x.w))};
// Die Wandfläche eines Raums ringsum, ohne Fenster und Türen. raum: aus raeume(); hoch: lichte Höhe
function wandflaeche(raum,{waende,oeffnungen=[]},hoch){const um=[raum.p,...(raum.loecher||[])].reduce((a,r)=>a+r.reduce((q,p,i)=>q+abst(p,r[(i+1)%r.length]),0),0);let loch=0;for(const o of oeffnungen){const w=waende.find(x=>x.i===o.an);if(!w)continue;const u=richt(w.a,w.b),n=links(u),c=plus(w.a,u,o.m);if([1,-1].some(v=>imRaum(plus(c,n,v*(w.s/2+.1)),raum)))loch+=o.w*lichte(o,hoch)}return Math.max(0,um*hoch-loch)}
// Ein Vieleck als Dreiecke (Ohren abschneiden); reicht für Grundrisse. Mit Löchern: Streifen von Ecke zu Ecke, darin die Stücke zwischen den Kanten
function dreiecke(p,loecher=[]){
  if(loecher.length){
    const r=[p,...loecher].flatMap(q=>q.map((a,i)=>[a,q[(i+1)%q.length]])).filter(([a,b])=>Math.abs(a[1]-b[1])>1e-9),y=[...new Set([p,...loecher].flat().map(a=>a[1]))].sort((a,b)=>a-b),o=[];
    for(let i=0;i+1<y.length;i++){const u=y[i],v=y[i+1];if(v-u<1e-9)continue;const bei=([a,b],t)=>a[0]+(b[0]-a[0])*(t-a[1])/(b[1]-a[1]),l=r.filter(([a,b])=>Math.min(a[1],b[1])<=u+1e-9&&Math.max(a[1],b[1])>=v-1e-9).map(k=>[bei(k,u),bei(k,v)]).sort((a,b)=>a[0]+a[1]-b[0]-b[1]);
      for(let j=0;j+1<l.length;j+=2){const [a,d]=l[j],[b,c]=l[j+1];if(b-a>1e-9)o.push([[a,u],[b,u],[c,v]]);if(c-d>1e-9)o.push([[a,u],[c,v],[d,v]])}}
    return o;
  }
  let l=(flaeche(p)<0?[...p].reverse():[...p]).map(a=>[...a]);const o=[];for(let runde=0;l.length>3&&runde<2000;runde++){let ok=false;for(let i=0;i<l.length;i++){const a=l[(i+l.length-1)%l.length],b=l[i],c=l[(i+1)%l.length];if(kreuz([b[0]-a[0],b[1]-a[1]],[c[0]-b[0],c[1]-b[1]])<=1e-9)continue;if(l.some(q=>q!==a&&q!==b&&q!==c&&innen(q,[a,b,c])))continue;o.push([a,b,c]);l.splice(i,1);ok=true;break}if(!ok)break}if(l.length===3)o.push(l);return o;
}
const prisma=(p,z0,z1,ziel)=>{const l=flaeche(p)<0?[...p].reverse():p;l.forEach((a,i)=>{const b=l[(i+1)%l.length];ziel.push([...a,z0],[...b,z0],[...b,z1],[...a,z0],[...b,z1],[...a,z1])});for(const t of dreiecke(l)){ziel.push(...t.map(a=>[...a,z1]));ziel.push(...[...t].reverse().map(a=>[...a,z0]))}};
/* Die Körper eines Geschosses für das Modell: [{i (Bauteil), stoff: wand|glas|rahmen|blatt|decke, tri (Punkte zu dritt), kanten (Punkte zu zweit)}].
   z0: Oberkante des Fußbodens. Ohne gezeichnete Decke steht das Geschoss auf einer Platte ohne Kennung. darueber: Es steht noch eines darauf; dann
   bleibt je Geschoss eine Linie an der Fassade. loecher: Umrisse der Treppen, die von unten ankommen; dort ist die Decke offen. mitDach: Das Dach
   gehört dazu; sonst schaut man von oben hinein. */
function koerper({waende,oeffnungen=[],decken=[],treppen=[],daecher=[],loecher=[],hoehe=3,decke=.3,z0=0,platte=true,darueber=false,mitDach=false}){
  const o=[],h=z0+Math.max(1,hoehe-decke),u=umrisse(waende),neu=(i,stoff)=>{const q={i,stoff,tri:[],kanten:[]};o.push(q);return q};
  waende.forEach((w,j)=>{
    const q=u[j],k=neu(w.i,'wand'),r=richt(w.a,w.b),n=links(r),l1=oeffnungen.filter(x=>x.an===w.i).map(x=>({...x,v:x.m-x.w/2,b:x.m+x.w/2})).sort((a,b)=>a.v-b.v),quer=t=>[plus(plus(w.a,r,t),n,-w.s/2),plus(plus(w.a,r,t),n,w.s/2)],kante=(a,za,b,zb)=>k.kanten.push([...a,za],[...b,zb]);
    if(!darueber){kante(q.r0,h,q.r1,h);kante(q.l0,h,q.l1,h)}kante(q.r0,z0,q.r1,z0);kante(q.l0,z0,q.l1,z0);if(!q.glatt[0]){kante(q.r0,z0,q.r0,h);kante(q.l0,z0,q.l0,h)}if(!q.glatt[1]){kante(q.r1,z0,q.r1,h);kante(q.l1,z0,q.l1,h)}for(const [e,a,b] of [[0,q.r0,q.l0],[1,q.r1,q.l1]])if(q.frei[e]){if(!darueber)kante(a,h,b,h);kante(a,z0,b,z0)}
    if(!l1.length){prisma(q.p,z0,h,k.tri);return}
    let r0=q.r0,l0=q.l0;for(const x of l1){
      const [a,b]=quer(x.v),[c,d]=quer(x.b),u0=z0+x.bh,o0=Math.min(h,u0+x.hh),mitte=(t,s)=>plus(plus(w.a,r,t),n,s);prisma([r0,a,b,l0],z0,h,k.tri);if(x.bh>.01)prisma([a,c,d,b],z0,u0,k.tri);if(o0<h-.01)prisma([a,c,d,b],o0,h,k.tri);
      for(const [e,f] of [[a,c],[b,d]]){kante(e,u0,e,o0);kante(f,u0,f,o0);kante(e,o0,f,o0);if(x.bh>.01)kante(e,u0,f,u0)}for(const [e,f] of [[a,b],[c,d]]){kante(e,o0,f,o0);kante(e,u0,f,u0)}
      // Fenster: Rahmen und Glas in der Mitte der Laibung; Tür: ein Blatt, halb offen
      if(x.art==='fenster'){const ra=neu(x.i,'rahmen'),gl=neu(x.i,'glas'),g=.035,f=.07,st=(t0,t1,y0,y1)=>prisma([mitte(t0,-g),mitte(t1,-g),mitte(t1,g),mitte(t0,g)],y0,y1,ra.tri);st(x.v,x.v+f,u0,o0);st(x.b-f,x.b,u0,o0);st(x.v+f,x.b-f,u0,u0+f);st(x.v+f,x.b-f,o0-f,o0);const felder=Math.max(1,Math.round(x.w/1.25));for(let i=1;i<felder;i++){const t=x.v+x.w*i/felder;st(t-f/2,t+f/2,u0+f,o0-f)}prisma([mitte(x.v+f,-.012),mitte(x.b-f,-.012),mitte(x.b-f,.012),mitte(x.v+f,.012)],u0+f,o0-f,gl.tri)}
      else{const bl=neu(x.i,'blatt'),seite=x.au<0?-1:1,band=x.sp?x.b:x.v,vz=x.sp?-1:1,dreh=62*RAD,e=mitte(band,seite*w.s/2),t=[r[0]*vz*Math.cos(dreh)+n[0]*seite*Math.sin(dreh),r[1]*vz*Math.cos(dreh)+n[1]*seite*Math.sin(dreh)],s=links(t),b1=x.w-.04;prisma([e,plus(e,t,b1),plus(plus(e,t,b1),s,.045),plus(e,s,.045)],z0+.01,o0,bl.tri)}
      r0=c;l0=d}
    prisma([r0,q.r1,q.l1,l0],z0,h,k.tri);
  });
  // Oben der Boden, an den Rändern weiß wie die Wand darüber
  const lege=(i,p,z1,d)=>{const k=neu(i,'decke'),r=neu(i,'wand'),l=flaeche(p)<0?[...p].reverse():p,offen=loecher.filter(q=>innen(innenpunkt(q),l)).flatMap(q=>{const s=beschnitten(q,l);return s?[s]:[]});for(const t of dreiecke(l,offen)){const s=flaeche(t)<0?[...t].reverse():t;k.tri.push(...s.map(a=>[...a,z1]));k.tri.push(...[...s].reverse().map(a=>[...a,z1-d]))}
    for(const q of offen)q.forEach((a,j)=>{const b=q[(j+1)%q.length];r.tri.push([...a,z1-d],[...b,z1],[...b,z1-d],[...a,z1-d],[...a,z1],[...b,z1]);r.kanten.push([...a,z1],[...b,z1])});
    l.forEach((a,j)=>{const b=l[(j+1)%l.length];r.tri.push([...a,z1-d],[...b,z1-d],[...b,z1],[...a,z1-d],[...b,z1],[...a,z1]);r.kanten.push([...a,z1],[...b,z1]);if(i)r.kanten.push([...a,z1-d],[...b,z1-d],[...a,z1-d],[...a,z1])})};
  if(decken.length)for(const x of decken)lege(x.i,x.p,z0,x.d);else if(platte)for(const a of raeume(waende).aussen)lege('',a.p,z0,.3);
  // Treppen: je Stufe ein Block, der so weit nach unten reicht, dass der Lauf geschlossen ist; ein Podest ist eine Platte.
  const T=treppen.length&&TREPPE();for(const x of treppen){const t=T.rechne(x.e,hoehe),plan=T.imPlan(t,x.m,x.w),k=neu(x.i,'stufe');t.stufen.forEach(s=>{const p=s.p.map(plan),l=flaeche(p)<0?[...p].reverse():p,oben=z0+s.z,unten=Math.max(z0,oben-(s.podest?.2:t.s+.17));prisma(l,unten,oben,k.tri);l.forEach((a,j)=>{const b=l[(j+1)%l.length];k.kanten.push([...a,oben],[...b,oben])})});
    if(t.rund){const m=plan(t.rund.m);prisma(Array.from({length:12},(_,j)=>[m[0]+Math.cos(j*Math.PI/6)*t.rund.r,m[1]+Math.sin(j*Math.PI/6)*t.rund.r]),z0,z0+hoehe+.9,k.tri)}}
  if(mitDach&&daecher.length){const D=DACH();for(const x of daecher){const r=D.rechne(x.e,x.p);if(!r)continue;const k=D.koerper(r,h);Object.assign(neu(x.i,'dach'),k.dach);if(k.wand.tri.length)Object.assign(neu(x.i,'wand'),k.wand)}}
  return o;
}
/* Ein Loch, das über den Rand der Decke reicht (eine Treppe an der Außenwand), endet knapp davor: Dort bleibt ein Rand stehen. */
function beschnitten(q,l){
  if(q.every(a=>innen(a,l)&&l.every((b,i)=>fuss(a,b,l[(i+1)%l.length]).n>.02)))return flaeche(q)<0?[...q].reverse():q;
  let o=flaeche(q)<0?[...q].reverse():[...q];l.forEach((b,i)=>{const u=richt(b,l[(i+1)%l.length]),n=links(u),c=plus(b,n,.06);const f=a=>punkt([a[0]-c[0],a[1]-c[1]],n),nah=o.some(a=>fuss(a,b,l[(i+1)%l.length]).n<.8);if(!nah||!o.some(a=>f(a)<0)||!o.some(a=>f(a)>0))return;const s=[];o.forEach((a,j)=>{const e=o[(j+1)%o.length],x=f(a),y=f(e);if(x>=0)s.push(a);if(x>0!==y>0&&Math.abs(x-y)>1e-9)s.push(plus(a,[e[0]-a[0],e[1]-a[1]],x/(x-y)))});o=s});
  return o.length>2&&Math.abs(flaeche(o))>.2&&o.every(a=>innen(a,l))?o:null;
}

// ---------- Vom Umriss zu Wänden ----------
/* Rechtecke {x,y,l,b,w} mit gleicher Drehung, die sich berühren oder überlappen → ihr gemeinsamer Umriss, linksherum (der größte, ohne Höfe) */
function vereint(l){
  if(!l.length)return null;const w=(l[0].w||0),c=Math.cos(-w),e=Math.sin(-w),dreh=(p,v=1)=>[p[0]*c-p[1]*e*v,p[0]*e*v+p[1]*c],k=l.map(t=>{const [x,y]=dreh([t.x,t.y]),q=Math.abs(Math.round(((t.w||0)-w)/(Math.PI/2)))%2,a=q?t.b:t.l,b=q?t.l:t.b;return [x-a/2,y-b/2,x+a/2,y+b/2].map(n=>Math.round(n*1000)/1000)});
  const eins=v=>[...new Set(v)].sort((a,b)=>a-b).reduce((o,n)=>{if(!o.length||n-o.at(-1)>.05)o.push(n);return o},[]),X=eins(k.flatMap(q=>[q[0],q[2]])),Y=eins(k.flatMap(q=>[q[1],q[3]])),voll=(i,j)=>{if(i<0||j<0||i+1>=X.length||j+1>=Y.length)return false;const x=(X[i]+X[i+1])/2,y=(Y[j]+Y[j+1])/2;return k.some(q=>x>q[0]&&x<q[2]&&y>q[1]&&y<q[3])};
  // Außenkanten der Zellen, die Fläche links, dann aneinandergehängt
  const ab=new Map(),kante=(a,b)=>{const s=a.join();if(!ab.has(s))ab.set(s,[]);ab.get(s).push(b)};for(let i=0;i+1<X.length;i++)for(let j=0;j+1<Y.length;j++)if(voll(i,j)){if(!voll(i,j-1))kante([i,j],[i+1,j]);if(!voll(i+1,j))kante([i+1,j],[i+1,j+1]);if(!voll(i,j+1))kante([i+1,j+1],[i,j+1]);if(!voll(i-1,j))kante([i,j+1],[i,j])}
  const ringe=[];while(ab.size){const s=ab.keys().next().value,r=[];let p=s.split(',').map(Number);for(let n=0;n<5000;n++){const v=ab.get(p.join());if(!v?.length)break;r.push(p);const q=v.shift();if(!v.length)ab.delete(p.join());p=q}if(r.length>3)ringe.push(r.map(([i,j])=>[X[i],Y[j]]));else break}
  const o=ringe.sort((a,b)=>Math.abs(flaeche(b))-Math.abs(flaeche(a)))[0];if(!o)return null;return o.filter((p,i)=>{const a=o[(i+o.length-1)%o.length],b=o[(i+1)%o.length];return Math.abs(kreuz([p[0]-a[0],p[1]-a[1]],[b[0]-p[0],b[1]-p[1]]))>1e-6}).map(p=>dreh(p,-1));
}
// Ein Umriss (Außenkante, linksherum) → die Achsen seiner Wände mit der Dicke s, innen daran
function ausUmriss(p,s0){const l=flaeche(p)<0?[...p].reverse():p,n=l.length,g=l.map((a,i)=>{const u=richt(a,l[(i+1)%n]);return {q:plus(a,links(u),s0/2),u}}),k=g.map((b,i)=>{const a=g[(i+n-1)%n];return schnitt(a.q,a.u,b.q,b.u)||b.q});return k.map((a,i)=>({a,b:k[(i+1)%n]}))}

const api={NAH,FENSTER,TUER,anschluesse,umrisse,raeume,innenpunkt,ausZug,bewege,sitz,mitWand,mitHaus,mitDecken,freieSeite,hausecke,lichte,mengen,wandflaeche,dreiecke,koerper,vereint,ausUmriss,treppenloch,fuss,schnitt,richt,links,plus,abst,flaeche,innen,imRaum};
root.TBA_SKIZZE_GRUNDRISS=Object.freeze(api);if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
