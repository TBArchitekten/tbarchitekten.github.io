/* TBA Office · Skizzenbuch, bauen mit Worten (23.12.2026, Claude; Edgar Martínez: «que le podamos decir lo que dibuje también, escribiendo o con
   voz»): übersetzt zwischen der Zeichnung und der Sprache. beschreibe() sagt der KI, was da steht, in kurzen Worten und Metern: im Grundriss am
   Haus ausgerichtet (Süd ist seine untere Seite), im Lageplan nach der Himmelsrichtung. fuehreAus() macht aus ihren wenigen, festen Anweisungen
   wieder Wände, Fenster, Türen und Baukörper, mit denselben Regeln wie die Hand. Die KI rechnet keine Geometrie und schreibt nichts: Was nicht aufgeht, steht als Satz in `nicht`, und alles zusammen ist ein
   Schritt, der sich zurücknehmen lässt. Wo eine Treppe steht, sucht das Programm. Alles in Metern, x nach Osten, y nach Norden. Ohne DOM und ohne Netz.
   Gerechnet wird in skizzen-grundriss.js, skizzen-treppen.js und skizzen-dach.js. window.TBA_SKIZZE_WORTE, in Node module.exports (Tests). */
(function(root){
'use strict';
const holeG=()=>root.TBA_SKIZZE_GRUNDRISS||(typeof require!=='undefined'?require('./skizzen-grundriss.js'):null),holeT=()=>root.TBA_SKIZZE_TREPPEN||(typeof require!=='undefined'?require('./skizzen-treppen.js'):null),holeD=()=>root.TBA_SKIZZE_DACH||(typeof require!=='undefined'?require('./skizzen-dach.js'):null),s=v=>v===undefined||v===null?'':String(v),r2=n=>Math.round(n*100)/100,r3=n=>Math.round(n*1000)/1000;
// Alle Anweisungen, die es gibt; dieselben stehen im Vertrag mit dem Modell (office-skizzen-ai/core.mjs), ein Test hält beide gleich.
const TUN=['haus','teile','wand','fenster','tuer','schiebe','aendere','loesche','alles_loeschen','nenne','aufbau','decke','treppe','dach','masse','geschoss','koerper','koerper_aendere','koerper_schiebe','koerper_drehe','grundriss'];
const SEITEN={Süd:[0,-1],Nord:[0,1],West:[-1,0],Ost:[1,0]},klein=t=>s(t).trim().toLocaleLowerCase('de');

// ---------- Die Achsen des Hauses ----------
/* Die Richtung der längsten Wand, auf ±45° gebracht: So liegt auch ein gedrehtes Haus gerade vor uns. Ursprung ist seine Ecke unten links. */
function achsen(waende){
  const G=holeG();if(!waende.length)return {w:0,o:[0,0],b:0,t:0,hin:p=>[...p],her:p=>[...p]};const lang=[...waende].sort((a,b)=>G.abst(b.a,b.b)-G.abst(a.a,a.b))[0];let w=Math.atan2(lang.b[1]-lang.a[1],lang.b[0]-lang.a[0]);w-=Math.round(w/(Math.PI/2))*Math.PI/2;
  const c=Math.cos(w),e=Math.sin(w),dreh=([x,y])=>[x*c+y*e,-x*e+y*c],zurueck=([x,y])=>[x*c-y*e,x*e+y*c],l=G.umrisse(waende).flatMap(u=>[u.r0,u.r1,u.l0,u.l1]).map(dreh),x0=Math.min(...l.map(p=>p[0])),y0=Math.min(...l.map(p=>p[1])),x1=Math.max(...l.map(p=>p[0])),y1=Math.max(...l.map(p=>p[1]));
  return {w,o:[x0,y0],b:x1-x0,t:y1-y0,hin:p=>{const q=dreh(p);return [q[0]-x0,q[1]-y0]},her:p=>zurueck([p[0]+x0,p[1]+y0])};
}
/* Die Kanten eines Raums: an welcher Wand, was dahinter liegt, nach welcher Seite sie schaut und von wo bis wo sie an der Wand reicht. Liegen
   hinter einer Wand mehrere Räume, ist es je Raum eine Kante. → [{wand, von, bis (Meter entlang der Wand), lang, seite, hinter: Raum oder null}] */
function kanten(m,raum,A){
  // Auch um einen Kern, der frei in ihm steht, hat der Raum Kanten.
  const G=holeG(),o=[];for(const ring of [raum.p,...(raum.loecher||[])])ring.forEach((a,i)=>{
    const b=ring[(i+1)%ring.length],l=G.abst(a,b);if(l<.05)return;const u=G.richt(a,b),mitte=[(a[0]+b[0])/2,(a[1]+b[1])/2];let best=null;for(const w of m.waende){const v=G.richt(w.a,w.b);if(Math.abs(u[0]*v[1]-u[1]*v[0])>.05)continue;const f=G.fuss(mitte,w.a,w.b);if(f.n<=w.s/2+.03&&(!best||f.n<best.f.n))best={w,f}}if(!best)return;
    const w=best.w,n=G.links(u),la=G.abst(w.a,w.b),v=G.richt(w.a,w.b),t=p=>Math.max(0,Math.min(la,(p[0]-w.a[0])*v[0]+(p[1]-w.a[1])*v[1])),p0=A.hin(mitte),p1=A.hin(G.plus(mitte,n,-1)),d=[p1[0]-p0[0],p1[1]-p0[1]],seite=Object.entries(SEITEN).sort((x,y)=>(y[1][0]*d[0]+y[1][1]*d[1])-(x[1][0]*d[0]+x[1][1]*d[1]))[0][0];
    // Der Raum liegt links seiner Kanten, dahinter ist rechts. Alle zehn Zentimeter wird nachgesehen; Zwischenwände gehören zu keinem der beiden.
    const zahl=Math.max(1,Math.ceil(l/.1));let lauf=null;const fertig=()=>{if(lauf&&lauf.bis-lauf.von>.05){const x=t(G.plus(a,u,lauf.von)),y=t(G.plus(a,u,lauf.bis));o.push({wand:w,von:Math.min(x,y),bis:Math.max(x,y),lang:Math.abs(y-x),seite,hinter:lauf.h})}lauf=null};
    for(let j=0;j<zahl;j++){const c=G.plus(G.plus(a,u,l*(j+.5)/zahl),n,-(w.s+.12)),r=m.raeume.find(q=>q!==raum&&G.imRaum(c,q)),h=r||(m.aussen.some(q=>G.innen(c,q.p))?undefined:null);if(h===undefined){fertig();continue}if(!lauf||lauf.h!==h){fertig();lauf={h,von:l*j/zahl}}lauf.bis=l*(j+1)/zahl}fertig();
  });return o;
}
// Der Stand als eigenes Modell: Räume mit Namen, Wände, Öffnungen
function modell(g){const G=holeG(),m={waende:g.waende.map(w=>({...w,a:[...w.a],b:[...w.b]})),oeffnungen:(g.oeffnungen||[]).map(o=>({...o})),decken:(g.decken||[]).map(d=>({...d})),namen:(g.namen||[]).map(n=>({...n})),treppen:(g.treppen||[]).map(q=>({i:q.i,m:[...q.m],w:q.w,e:{...q.e}})),daecher:(g.daecher||[]).map(q=>({i:q.i,p:q.p,e:{...q.e}})),mk:Number(g.mk)||0,raeume:[],aussen:[]};return raeumeNeu(m)}
function raeumeNeu(m){const G=holeG(),r=m.waende.length>2?G.raeume(m.waende):{raeume:[],aussen:[]};m.raeume=r.raeume;m.aussen=r.aussen;for(const x of m.raeume){x.n=m.namen.find(n=>G.imRaum(n.ort,x))||null;x.name=s(x.n?.t)}return m}

// ---------- Wo eine Treppe steht ----------
const TREPPEN={gerade:'g',L:'l',U:'u',Spindel:'s'},TREPPE=Object.fromEntries(Object.entries(TREPPEN).map(([n,k])=>[k,n]));
/* In einem Raum an seinen Wänden: frei von Türen und anderen Treppen, mit Platz vor der ersten Stufe, und die letzte kommt oben im Haus an. Alles in den
   Achsen des Hauses. e: {form,lb,ws}, seite: an welcher Seite des Raums, sonst wo es am besten passt. → {m,w,e,wert} oder null; je kleiner wert, desto besser */
function treppenplatz(m,A,r,e,hoehe,seite=''){
  const G=holeG(),T=holeT(),ringe=[r.p,...(r.loecher||[])].map(p=>p.map(A.hin)),kanten=ringe.flatMap(p=>p.map((a,i)=>[a,p[(i+1)%p.length]])),raum={p:ringe[0],loecher:ringe.slice(1)},um=m.aussen.map(u=>u.p.map(A.hin)),kasten=l=>[Math.min(...l.map(p=>p[0])),Math.min(...l.map(p=>p[1])),Math.max(...l.map(p=>p[0])),Math.max(...l.map(p=>p[1]))];
  const quert=(a,b,k)=>{let t0=0,t1=1;const d=[b[0]-a[0],b[1]-a[1]];for(const [p,q] of [[-d[0],a[0]-k[0]],[d[0],k[2]-a[0]],[-d[1],a[1]-k[1]],[d[1],k[3]-a[1]]]){if(Math.abs(p)<1e-9){if(q<0)return false;continue}const x=q/p;if(p<0)t0=Math.max(t0,x);else t1=Math.min(t1,x);if(t0>t1)return false}return true},trifft=(p,q)=>p[0]<q[2]-.01&&q[0]<p[2]-.01&&p[1]<q[3]-.01&&q[1]<p[3]-.01;
  const drin=k=>{const q=[k[0]+.02,k[1]+.02,k[2]-.02,k[3]-.02];return G.imRaum([(q[0]+q[2])/2,(q[1]+q[3])/2],raum)&&!kanten.some(([a,b])=>quert(a,b,q))};
  const zonen=m.oeffnungen.flatMap(o=>{const w=m.waende.find(x=>x.i===o.an);if(!w)return [];const a=A.hin(w.a),u=G.richt(a,A.hin(w.b)),n=G.links(u),c=G.plus(a,u,o.m),tief=w.s/2+(o.art==='tuer'?Math.max(.9,o.w):.25);return [{tuer:o.art==='tuer',k:kasten([[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>G.plus(G.plus(c,u,i*o.w/2),n,j*tief)))}]}),andere=m.treppen.map(q=>{const t=T.rechne(q.e,hoehe);return kasten(t.umriss.map(T.imPlan(t,q.m,q.w)).map(A.hin))});
  const k0=kasten(ringe[0]),fest=i=>[...new Set([k0[i],k0[i+2],...kanten.filter(([a,b])=>Math.abs(a[i]-b[i])<.02).map(([a])=>a[i])].map(r3))],xs=fest(0),ys=fest(1),mitte=A.hin(r.mitte),gross=G.flaeche(ringe[0]),s0={Süd:1,Nord:3,West:0,Ost:2}[seite];let best=null;
  // Wie viele Seiten des Kastens an einer Wand liegen
  const anWand=k=>[0,1,2,3].filter(i=>{const q=1-i%2,x=k[i],a=k[q],b=k[q+2];return kanten.some(([p,s1])=>Math.abs(p[i%2]-x)<.03&&Math.abs(s1[i%2]-x)<.03&&Math.min(b,Math.max(p[q],s1[q]))-Math.max(a,Math.min(p[q],s1[q]))>(b-a)*.5)}).length;
  for(const sp of e.form==='g'?[false]:[false,true]){const t=T.rechne({...e,sp},hoehe);for(let d=0;d<4;d++){
    const ab=T.imPlan(t,[0,0],d*Math.PI/2),[b,h]=d%2?[t.tief,t.breit]:[t.breit,t.tief],lauf=t.lauf.map(ab),an=G.richt(lauf[0],lauf[1]),aus=G.richt(lauf.at(-2),lauf.at(-1)),zone=(p,u,l)=>{const n=G.links(u);return kasten([G.plus(p,n,t.b/2-.02),G.plus(p,n,.02-t.b/2),G.plus(G.plus(p,u,l),n,t.b/2-.02),G.plus(G.plus(p,u,l),n,.02-t.b/2)])},vorn=zone(lauf[0],[-an[0],-an[1]],.9),oben=t.form==='s'?null:zone(lauf.at(-1),aus,.9);
    const an_=(l,x)=>l.flatMap(v=>[v+x/2,v-x/2]),reihe=(u,v)=>{const o=[];for(let x=u;x<=v+1e-6;x+=.25)o.push(x);return o},fx=an_(xs,b),fy=an_(ys,h),lx=reihe(k0[0]+b/2,k0[2]-b/2),ly=reihe(k0[1]+h/2,k0[3]-h/2);
    for(const [x,y] of [...fx.flatMap(x=>[...fy,...ly].map(y=>[x,y])),...lx.flatMap(x=>fy.map(y=>[x,y]))]){
      const mit=k=>[k[0]+x,k[1]+y,k[2]+x,k[3]+y],k=[x-b/2,y-h/2,x+b/2,y+h/2];if(s0!==undefined&&Math.abs(k[s0]-k0[s0])>.03||!drin(k)||zonen.some(z=>z.tuer&&trifft(z.k,k))||andere.some(q=>trifft(q,k)))continue;
      const v=mit(vorn);if(!drin(v)||andere.some(q=>trifft(q,v)))continue;if(oben){const o=mit(oben),q=[[o[0]-.1,o[1]-.1],[o[2]+.1,o[1]-.1],[o[2]+.1,o[3]+.1],[o[0]-.1,o[3]+.1]];if(!um.some(p=>q.every(a=>G.innen(a,p))))continue}
      const wert=zonen.filter(z=>!z.tuer&&trifft(z.k,k)).length*1.2-Math.min(2,anWand(k))+b*h/gross*1.5-Math.hypot(x-mitte[0],y-mitte[1])*.08;if(!best||wert<best.wert-1e-6)best={wert,m:A.her([x,y]),w:A.w+d*Math.PI/2,e:{...e,sp}}}
  }}
  return best;
}

// ---------- Baukörper im Lageplan ----------
/* Ein Baukörper: {i, name, x, y (Mitte), l (Länge in Richtung w), b (quer dazu), w, g, dach, n, gr (Teile eines Hauses)}; ein Feld, also Baufenster
   oder Grundstück: {name, art, p}. Himmelsrichtungen gelten im Plan; nord ist, wie weit Norden gegen «oben» gedreht ist, in Grad. */
const RICHTUNG={Nord:0,Ost:90,Süd:180,West:270},nach=(seite,nord=0)=>{const w=(RICHTUNG[seite]+nord)*Math.PI/180;return [Math.sin(w),Math.cos(w)]};
const ecken=t=>{const c=Math.cos(t.w),e=Math.sin(t.w);return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{const u=i*t.l/2,v=j*t.b/2;return [t.x+u*c-v*e,t.y+u*e+v*c]})};
// Welche Achse eines gedrehten Rechtecks am ehesten in diese Richtung zeigt
const achse=(w,d)=>{const u=[Math.cos(w),Math.sin(w)],v=[-u[1],u[0]],a=d[0]*u[0]+d[1]*u[1],b=d[0]*v[0]+d[1]*v[1];return Math.abs(a)>=Math.abs(b)?{laengs:true,v:a<0?[-u[0],-u[1]]:u}:{laengs:false,v:b<0?[-v[0],-v[1]]:v}};
const trifft=(a,b,luft=0)=>{const A=ecken({...a,l:a.l+2*luft,b:a.b+2*luft}),B=ecken(b);return ![a.w,a.w+Math.PI/2,b.w,b.w+Math.PI/2].some(w=>{const c=Math.cos(w),e=Math.sin(w),von=l=>{const v=l.map(q=>q[0]*c+q[1]*e);return [Math.min(...v),Math.max(...v)]},p=von(A),q=von(B);return p[1]<=q[0]+1e-6||q[1]<=p[0]+1e-6})};
const drin=(t,p)=>{const G=holeG(),k={...t,l:t.l-.02,b:t.b-.02},c=Math.cos(t.w),e=Math.sin(t.w);return ecken(k).every(q=>G.innen(q,p))&&!p.some(([x,y])=>{const u=x-t.x,v=y-t.y;return Math.abs(u*c+v*e)<k.l/2-.02&&Math.abs(-u*e+v*c)<k.b/2-.02})};
const schwer=p=>{let f=0,x=0,y=0;p.forEach((a,i)=>{const b=p[(i+1)%p.length],k=a[0]*b[1]-b[0]*a[1];f+=k;x+=(a[0]+b[0])*k;y+=(a[1]+b[1])*k});return Math.abs(f)<1e-6?[...p[0]]:[x/(3*f),y/(3*f)]},gross=p=>holeG().flaeche(p);
const langeSeite=p=>{let best=0,w=0;p.forEach((a,i)=>{const b=p[(i+1)%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>best+.01){best=l;w=Math.atan2(b[1]-a[1],b[0]-a[0])}});while(w>Math.PI/2+1e-9)w-=Math.PI;while(w<=-Math.PI/2+1e-9)w+=Math.PI;return w};
const maszFeld=(p,w=langeSeite(p))=>{const c=Math.cos(w),e=Math.sin(w),q=p.map(([x,y])=>[x*c+y*e,-x*e+y*c]),x=q.map(a=>a[0]),y=q.map(a=>a[1]);return {x0:Math.min(...x),x1:Math.max(...x),y0:Math.min(...y),y1:Math.max(...y)}};
/* Wo ein Baukörper in einem Feld steht: nahe der Mitte und frei von den anderen; an einer Seite so weit außen, wie er hineinpasst. → [x,y] oder null */
function platz(t,p,seite,nord,andere){
  const c=Math.cos(t.w),e=Math.sin(t.w),her=([x,y])=>[x*c-y*e,x*e+y*c],hin=([x,y])=>[x*c+y*e,-x*e+y*c],k=maszFeld(p,t.w),m=hin(schwer(p)),a=[k.x0+t.l/2,k.x1-t.l/2],b=[k.y0+t.b/2,k.y1-t.b/2];if(a[1]<a[0]-.02||b[1]<b[0]-.02)return null;
  const N=24,reihe=([u,v],mitte)=>[...Array(N+1)].map((_,i)=>u+(v-u)*i/N).concat(mitte>u&&mitte<v?[mitte]:[]),d=seite?achse(t.w,nach(seite,nord)):null,zu=d?hin(d.v):null,wert=([x,y])=>zu?-(x*zu[0]+y*zu[1])*1000+Math.abs(d.laengs?y-m[1]:x-m[0]):Math.hypot(x-m[0],y-m[1]);
  const orte=reihe(a,m[0]).flatMap(x=>reihe(b,m[1]).map(y=>[x,y])).sort((q,r)=>wert(q)-wert(r));for(const luft of [6,.01])for(const q of orte){const [x,y]=her(q),h={...t,x,y};if(drin(h,p)&&!andere.some(o=>trifft(o,h,luft)))return [x,y]}return null;
}
/* Der Lageplan für die KI: Felder und Baukörper mit Maßen, Mitte von der Ecke unten links des Ganzen gezählt */
function beschreibeLage({felder=[],koerper=[],nord=0}={},wahl=''){
  const alle=[...felder.flatMap(f=>f.p),...koerper.flatMap(ecken)],x0=Math.min(...alle.map(p=>p[0])),y0=Math.min(...alle.map(p=>p[1])),mitte=(x,y)=>[r2(x-x0),r2(y-y0)],laengs=w=>Math.abs(achse(w,nach('Ost',nord)).laengs?1:0)?'Ost-West':'Nord-Süd',karte=new Map();
  const stand={felder:felder.map(f=>{const w=langeSeite(f.p),k=maszFeld(f.p,w);return {name:f.name,art:f.art,laenge:r2(k.x1-k.x0),breite:r2(k.y1-k.y0),laengs:laengs(w),flaeche:r2(gross(f.p)),mitte:mitte(...schwer(f.p))}}),
    koerper:koerper.map((h,i)=>{const id='K'+(i+1);karte.set(id,h.i);return {id,name:h.name,laenge:r2(h.l),breite:r2(h.b),laengs:laengs(h.w),geschosse:h.g||1,dach:h.dach||'flach',neigung:h.dach&&h.dach!=='flach'?h.n||30:null,mitte:mitte(h.x,h.y)}})};
  return {stand,karte,gewaehlt:[...karte].find(([,i])=>i===wahl)?.[0]||''};
}

// ---------- Vom Grundriss zu Worten ----------
/* g: {waende,oeffnungen,decken,namen} (wie aus gebaut() in skizzen-raum.js), name des Geschosses; wahl: Kennung des Gewählten; typen: Titel der Aufbauten;
   dicke: neue Wände in Metern;
   lage: {felder,koerper,nord} dieses Blatts; blatt: «Lageplan», «Baukörper», «Grundriss» oder «leer»; vorher: die letzten Aufträge
   → {stand (für die KI), karte (ihre Kürzel → unsere Kennungen)} */
function beschreibe(g,{wahl='',geschoss='EG',aussen=[],innen=[],decken=[],dicke=null,lage=null,blatt='',vorher=[]}={}){
  const G=holeG(),m=modell(g||{waende:[]}),A=achsen(m.waende),karte={waende:new Map(),raeume:new Map(),oeffnungen:new Map(),treppen:new Map(m.treppen.map((q,i)=>['T'+(i+1),q.i])),daecher:new Map(m.daecher.map((q,i)=>['D'+(i+1),q.i]))},p2=p=>A.hin(p).map(r2),W=new Map(),R=new Map();
  m.waende.forEach((w,i)=>{W.set(w.i,'W'+(i+1));karte.waende.set('W'+(i+1),w.i)});m.raeume.forEach((r,i)=>{R.set(r,'R'+(i+1));karte.raeume.set('R'+(i+1),r.mitte)});m.oeffnungen.forEach((o,i)=>karte.oeffnungen.set('O'+(i+1),o.i));
  const drin=new Set(m.raeume.flatMap(r=>kanten(m,r,A).filter(k=>!k.hinter).map(k=>k.wand.i)));
  const L=lage&&(lage.felder?.length||lage.koerper?.length)?beschreibeLage(lage,wahl):null;karte.koerper=L?.karte||new Map();const art=blatt||(m.waende.length?'Grundriss':L?'Lageplan':'leer');
  if(art==='Lageplan'||art==='Baukörper')return {stand:{blatt:art,...(L?.stand||{felder:[],koerper:[]}),gewaehlt:L?.gewaehlt||'',vorher},karte};
  const stand={blatt:art,geschoss,...(dicke?{neue_waende:{aussen:r3(dicke.aussen),innen:r3(dicke.innen)}}:{}),haus:m.waende.length?{breite:r2(A.b),tiefe:r2(A.t)}:null,waende:m.waende.map(w=>({id:W.get(w.i),von:p2(w.a),bis:p2(w.b),dicke:r3(w.s),art:drin.has(w.i)?'außen':'innen'})),
    raeume:m.raeume.map(r=>{const l=r.p.map(A.hin),x=l.map(p=>p[0]),y=l.map(p=>p[1]),se={};for(const k of kanten(m,r,A))(se[k.seite]=se[k.seite]||[]).push({wand:W.get(k.wand.i),dahinter:k.hinter?R.get(k.hinter):'außen',laenge:r2(k.lang)});return {id:R.get(r),name:r.name,flaeche:r2(r.flaeche),lichte:{breite:r2(Math.max(...x)-Math.min(...x)),tiefe:r2(Math.max(...y)-Math.min(...y))},ab:[r2(Math.min(...x)),r2(Math.min(...y))],seiten:se}}),
    oeffnungen:m.oeffnungen.map((o,i)=>({id:'O'+(i+1),art:o.art==='tuer'?'Tür':'Fenster',wand:W.get(o.an)||'',mitte:r2(o.m),breite:r2(o.w),hoehe:r2(o.hh),bruestung:r2(o.bh)})),decke:m.decken.length>0,
    treppen:m.treppen.map((q,i)=>{const t=holeT().rechne(q.e,g.hoehe||3),x=m.raeume.find(r=>G.imRaum(q.m,r));return {id:'T'+(i+1),form:TREPPE[t.form],gewendelt:!!q.e.ws,raum:x?R.get(x):'',breite:r2(t.b),steigungen:t.n,steigung_cm:r2(t.s*100),auftritt_cm:r2(t.a*100)}}),treppe_darunter:(g.unten||[]).length>0,
    dach:m.daecher.map((q,i)=>({id:'D'+(i+1),form:q.e.form,neigung:q.e.form==='flach'?0:q.e.n||35,ueberstand:r2(q.e.ue||0)})),masse:{aussen:!!(m.mk&1),innen:!!(m.mk&2)},
    gewaehlt:W.get(wahl)||[karte.oeffnungen,karte.treppen,karte.daecher].flatMap(k=>[...k]).find(([,i])=>i===wahl)?.[0]||'',aufbauten:{aussen,innen,decken},vorher};
  return {stand,karte};
}

// ---------- Von den Anweisungen zum Grundriss ----------
/* ops: was die KI schickt (Schema in supabase/functions/office-skizzen-ai/core.mjs). o: {karte, kennung(), dicke:{aussen,innen,decke} in Metern,
   typ:{aussen,innen,decke}, finde(name,art) → {id,dicke} eines Aufbaus, mitte: wo ein neues Haus steht, richtung: seine Drehung,
   lage: {felder,koerper,nord}, blatt wie in beschreibe()}
   → {m (Modell danach), koerper: {neu,anders,weg}, geschoss: {n,mit} oder null, grundriss: Kennung oder '', getan: Zahl, nicht: [Sätze]} */
function fuehreAus(g,ops,o){
  const G=holeG(),m=modell(g),nicht=[],nord=o.lage?.nord||0,felder=o.lage?.felder||[],nurKoerper=o.blatt==='Lageplan'||o.blatt==='Baukörper';let A=achsen(m.waende),getan=0,geschoss=null,grundriss='',H=(o.lage?.koerper||[]).map(h=>({...h}));if(!m.waende.length&&o.mitte){const w=o.richtung||0,c=Math.cos(w),e=Math.sin(w);A={w,b:0,t:0,o:[0,0],hin:([x,y])=>{const u=x-o.mitte[0],v=y-o.mitte[1];return [u*c+v*e,-u*e+v*c]},her:([x,y])=>[o.mitte[0]+x*c-y*e,o.mitte[1]+x*e+y*c]}}
  // Die Achsen gelten für den ganzen Auftrag: Zahlen beziehen sich auf den Stand, den die KI gesehen hat.
  const neu=()=>raeumeNeu(m),wand=id=>{const k=o.karte?.waende.get(s(id).toUpperCase())||id;return m.waende.find(w=>w.i===k)||null},oeffnung=id=>{const k=o.karte?.oeffnungen.get(s(id).toUpperCase())||id;return m.oeffnungen.find(x=>x.i===k)||null};
  const raum=ref=>{if(!s(ref).trim())return m.raeume.length===1?m.raeume[0]:null;const c=o.karte?.raeume.get(s(ref).toUpperCase());if(c){const r=m.raeume.find(x=>G.imRaum(c,x));if(r)return r}const n=klein(ref);return m.raeume.find(r=>klein(r.name)===n)||m.raeume.find(r=>klein(r.name).startsWith(n)&&n.length>2)||null};
  const andere=(w,aus=null)=>m.oeffnungen.filter(x=>x.an===w.i&&x!==aus).map(x=>({m:x.m,w:x.w})),oeffne=(w,mitte,art,b,h,bh,mehr={})=>{const q=G.sitz(w,mitte,b,andere(w));if(q===null)return null;const x={i:o.kennung(),an:w.i,art,m:q,w:b,hh:h,bh,...mehr};m.oeffnungen.push(x);return x};
  // Eine Öffnung endet spätestens unter der Decke des Geschosses. → {bh,h,satz}
  const lichte=g?.hoehe>0?r2(Math.max(1,g.hoehe-(g.decke||0))):0,de=n=>n.toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2}),drunter=(bh,h,was)=>{if(!lichte||bh+h<=lichte+.005)return {bh,h,satz:''};const u=Math.max(0,Math.min(bh,lichte-.3)),n=r2(lichte-u);return {bh:u,h:n,satz:'Bis zur Decke sind es '+de(lichte)+' m; '+was+' ist '+de(n)+' m hoch.'}};
  const nenne=(r,t)=>{t=s(t).trim().slice(0,40);if(!r||!t)return;if(r.n)r.n.t=t;else m.namen.push({i:o.kennung(),ort:[...r.mitte],t,neu:true});neu()};
  const setzWand=(a,b,art,mehr={})=>{const st=o.dicke[art],w={i:o.kennung(),a,b,s:st,typ:o.typ?.[art]||'',...mehr};m.waende.push(w);return w};
  // Ein Punkt an einer Wandkante rückt auf deren Achse, damit sich die Wände schließen.
  const aufAchse=(p,ohne=null)=>{let best=null;for(const w of m.waende){if(w===ohne)continue;const f=G.fuss(p,w.a,w.b);if(f.n<=w.s/2+.12&&(!best||f.n<best.n))best={n:f.n,q:f.q}}return best?best.q:p};
  // Wände bewegen: Öffnungen bleiben, wo sie stehen. Was keinen Platz mehr hat, geht mit. → ein Satz dazu oder ''
  const uebernimm=l=>{
    const weg=[];for(const x of l){const w=m.waende.find(q=>q.i===x.i),alt={...w};w.a=x.a;w.b=x.b;for(const f of G.mitWand(alt,w,m.oeffnungen.filter(q=>q.an===w.i))){const da=m.oeffnungen.find(q=>q.i===f.i);if(f.weg)weg.push(da);else da.m=f.m}}
    m.oeffnungen=m.oeffnungen.filter(f=>!weg.includes(f));
    for(const n of m.namen){const r=m.raeume.find(x=>x.n===n);if(r)n.ort=[...r.mitte]}neu();
    const n=weg.length,nur=a=>weg.every(f=>f.art===a);return n?(nur('fenster')?n===1?'Ein Fenster hat':n+' Fenster haben':nur('tuer')?n===1?'Eine Tür hat':n+' Türen haben':n+' Öffnungen haben')+' in der kürzeren Wand keinen Platz mehr.':''};
  // In einem Satz steht nur, was jemand selbst benannt hat, nie ein Kürzel wie R1.
  const kuerzel=t=>/^[RWOKTD]\d+$/i.test(s(t).trim()),name=(r,t)=>s(r?.name).trim()||(kuerzel(t)?'':s(t).trim()),NACH={Süd:'Süden',Nord:'Norden',West:'Westen',Ost:'Osten'};
  const welcher=t=>!s(t).trim()?'Welcher Raum gemeint ist, ist nicht klar.':kuerzel(t)?'Diesen Raum gibt es nicht mehr.':'Den Raum «'+s(t).trim()+'» gibt es nicht.';
  // ---------- Baukörper ----------
  const hausName=t=>klein(t).replace(/^(haus|baukörper)\s+/,''),koerper=ref=>{const t=s(ref).trim();if(!t)return H.length===1?H[0]:null;const i=o.karte?.koerper?.get(t.toUpperCase());return H.find(h=>h.i===i)||H.find(h=>hausName(h.name)===hausName(t))||null},teileVon=h=>h.gr?H.filter(q=>q.gr===h.gr):[h];
  const feld=ref=>{const t=klein(ref);return t?felder.find(f=>klein(f.name)===t)||felder.find(f=>t.length>1&&klein(f.name).includes(t))||null:null},ohneKoerper=t=>!s(t).trim()?'Welcher Baukörper gemeint ist, ist nicht klar.':kuerzel(t)?'Diesen Baukörper gibt es nicht mehr.':'Den Baukörper «'+s(t).trim()+'» gibt es nicht.';
  const freierName=()=>{for(let i=0;i<200;i++){const n=String.fromCharCode(65+i%26)+(i>25?Math.floor(i/26):'');if(!H.some(h=>h.name===n))return n}return ''},halb=(t,v)=>{const c=Math.abs(Math.cos(t.w)*v[0]+Math.sin(t.w)*v[1]);return c*t.l/2+Math.sqrt(Math.max(0,1-c*c))*t.b/2};
  const T={
    koerper(x){
      if(!nurKoerper&&m.waende.length)return 'Auf diesem Blatt steht ein Grundriss. Baukörper bitte im Lageplan.';if(!(x.laenge>=2&&x.breite>=2&&x.laenge<=300&&x.breite<=300))return 'Ein Baukörper braucht Länge und Breite.';
      const nb=s(x.neben).trim()?koerper(x.neben):null;if(s(x.neben).trim()&&!nb)return ohneKoerper(x.neben);let f=feld(x.in);if(s(x.in).trim()&&!f)return '«'+s(x.in).trim()+'» gibt es im Lageplan nicht.';
      const t={i:o.kennung(),name:s(x.name).trim().slice(0,24)||freierName(),x:0,y:0,l:x.laenge,b:x.breite,w:o.richtung||0,g:x.geschosse>0?Math.round(x.geschosse):0,dach:x.dach||'',n:x.neigung||0},quer=w=>x.laengs&&!achse(w,nach(x.laengs==='Nord-Süd'?'Nord':'Ost',nord)).laengs?w+Math.PI/2:w;let doch='';
      if(nb){t.w=quer(nb.w);const a=achse(nb.w,nach(x.seite||'Ost',nord)),d=halb(nb,a.v)+(x.abstand??6)+halb(t,a.v);t.x=nb.x+a.v[0]*d;t.y=nb.y+a.v[1]*d}
      else{
        // Ohne Angabe: das größte Baufenster, in dem noch Platz ist, sonst das größte Grundstück.
        const wahl=f?[f]:['Baufenster','Grundstück'].flatMap(a=>felder.filter(q=>q.art===a).sort((p,q)=>gross(q.p)-gross(p.p)));let q=null;for(const y of wahl){t.w=quer(langeSeite(y.p));q=platz(t,y.p,x.seite,nord,H);if(!q&&!x.laengs){t.w+=Math.PI/2;q=platz(t,y.p,x.seite,nord,H)}if(q){f=y;break}}
        if(q)[t.x,t.y]=q;else if(wahl.length){f=wahl[0];t.w=quer(langeSeite(f.p));[t.x,t.y]=schwer(f.p);doch='In «'+f.name+'» passt er so nicht; er steht jetzt in der Mitte.'}
        else{t.w=quer(o.richtung||0);[t.x,t.y]=o.mitte||[0,0];for(let i=0;i<60&&H.some(h=>trifft(h,t,3));i++)t.x+=1}
      }
      H.push(t);return doch?{doch}:''},
    koerper_aendere(x){const h=koerper(x.koerper);if(!h)return ohneKoerper(x.koerper);if(x.laenge)h.l=x.laenge;if(x.breite)h.b=x.breite;if(x.geschosse!==null&&x.geschosse!==undefined)h.g=Math.max(0,Math.round(x.geschosse));if(x.dach&&!h.um)for(const q of teileVon(h)){if(q.dach!==x.dach)q.n=0;q.dach=x.dach}if(x.neigung&&!h.um)for(const q of teileVon(h))q.n=x.neigung;if(s(x.name).trim())h.name=s(x.name).trim().slice(0,24);return h.um&&x.dach&&x.dach!=='flach'?'«'+(h.name||'Der Baukörper')+'» hat schräge Seiten und damit ein Flachdach.':''},
    koerper_schiebe(x){const h=koerper(x.koerper);if(!h)return ohneKoerper(x.koerper);if(!RICHTUNG.hasOwnProperty(x.nach)||!(x.um>0))return 'Wohin er soll, ist nicht klar.';const a=achse(h.w,nach(x.nach,nord));for(const q of teileVon(h)){q.x+=a.v[0]*x.um;q.y+=a.v[1]*x.um}return ''},
    koerper_drehe(x){const h=koerper(x.koerper);if(!h)return ohneKoerper(x.koerper);const w=x.grad*Math.PI/180,c=Math.cos(w),e=Math.sin(w);for(const q of teileVon(h)){const u=q.x-h.x,v=q.y-h.y;q.x=h.x+u*c-v*e;q.y=h.y+u*e+v*c;q.w+=w}return ''},
    grundriss(x){const h=koerper(x.koerper);if(!h)return ohneKoerper(x.koerper);grundriss=h.i;return ''},
    haus(x){
      if(nurKoerper)return 'Hier stehen Baukörper. Der Grundriss kommt auf ein eigenes Blatt.';const b=x.breite,t=x.tiefe;if(!(b>=2&&t>=2&&b<=200&&t<=200))return 'Ein Haus braucht Länge und Breite.';if(m.waende.length)return 'Hier steht schon ein Haus. Für ein zweites bitte ein neues Blatt oder erst löschen.';
      const st=o.dicke.aussen,w=x.winkel_breite>0&&x.winkel_tiefe>0?[[-b/2,-t/2],[b/2,-t/2],[b/2,-t/2+Math.min(t-1,x.winkel_tiefe)],[-b/2+Math.min(b-1,x.winkel_breite),-t/2+Math.min(t-1,x.winkel_tiefe)],[-b/2+Math.min(b-1,x.winkel_breite),t/2],[-b/2,t/2]]:[[-b/2,-t/2],[b/2,-t/2],[b/2,t/2],[-b/2,t/2]];
      for(const q of G.ausUmriss(w.map(A.her),st))setzWand(q.a,q.b,'aussen');neu();A=achsen(m.waende);if(s(x.name).trim()&&m.raeume.length)nenne(m.raeume[0],x.name);return ''},
    wand(x){if(nurKoerper)return 'Hier stehen Baukörper. Der Grundriss kommt auf ein eigenes Blatt.';const a=A.her(x.von),b=A.her(x.bis);if(G.abst(a,b)<.3)return 'Diese Wand wäre kürzer als 30 cm.';setzWand(aufAchse(a),aufAchse(b),x.art==='außen'?'aussen':'innen');neu();return ''},
    teile(x){
      const r=raum(x.raum);if(!r)return welcher(x.raum);const l=r.p.map(A.hin),quer=x.ab==='West'||x.ab==='Ost',i=quer?0:1,v=l.map(p=>p[i]),lo=Math.min(...v),hi=Math.max(...v),st=o.dicke.innen,ab=x.ab==='West'||x.ab==='Süd',c=ab?lo+x.bei+st/2:hi-x.bei-st/2;
      if(!(x.bei>=.5)||c<lo+.5||c>hi-.5)return (name(r,x.raum)?'In «'+name(r,x.raum)+'»':'In diesem Raum')+' ist dafür kein Platz.';
      // Die Gerade schneidet den Raum; genommen wird ihr längstes Stück darin.
      const j=1-i,z=[];l.forEach((p,k)=>{const q=l[(k+1)%l.length];if((p[i]-c)*(q[i]-c)<0)z.push(p[j]+(q[j]-p[j])*(c-p[i])/(q[i]-p[i]))});z.sort((p,q)=>p-q);let best=null;for(let k=0;k+1<z.length;k+=2)if(!best||z[k+1]-z[k]>best[1]-best[0])best=[z[k],z[k+1]];if(!best)return (name(r,x.raum)?'In «'+name(r,x.raum)+'»':'In diesem Raum')+' ließ sich keine Wand stellen.';
      const alt=r.name,P=w=>A.her(quer?[c,w]:[w,c]);setzWand(aufAchse(P(best[0])),aufAchse(P(best[1])),'innen');const seite=(d)=>A.her(quer?[c+d,(best[0]+best[1])/2]:[(best[0]+best[1])/2,c+d]),vorn=seite((ab?-1:1)*(st/2+.2)),hinten=seite((ab?1:-1)*(st/2+.2));
      // Der alte Name bleibt beim Rest, die neuen kommen dazu.
      if(r.n)m.namen=m.namen.filter(n=>n!==r.n);neu();const R1=m.raeume.find(q=>G.imRaum(vorn,q)),R2=m.raeume.find(q=>G.imRaum(hinten,q));nenne(R1,x.name);const R3=m.raeume.find(q=>G.imRaum(hinten,q));if(R2)nenne(R3,s(x.rest).trim()||alt);return ''},
    fenster(x){
      const b=x.breite||1.26,{h,bh,satz}=drunter(x.bruestung??.9,x.hoehe||1.38,x.anzahl>1?'jedes Fenster':'das Fenster'),n=Math.max(1,Math.min(12,Math.round(x.anzahl||1)));let w=x.wand?wand(x.wand):null,von=0,bis=0;
      if(w)bis=G.abst(w.a,w.b);else{const r=raum(x.raum);if(!r&&s(x.raum).trim())return welcher(x.raum);const l=(r?[r]:m.raeume).flatMap(q=>kanten(m,q,A)).filter(k=>!k.hinter&&(!x.seite||k.seite===x.seite)).sort((p,q)=>q.lang-p.lang);if(!l.length)return (r?name(r,x.raum)?'«'+name(r,x.raum)+'»':'Dieser Raum':'Das Haus')+' hat '+(x.seite?'nach '+(NACH[x.seite]||x.seite)+' ':'')+'keine Außenwand.';({wand:w,von,bis}=l[0])}
      let da=0;for(let i=0;i<n;i++)if(oeffne(w,von+(bis-von)*(i+.5)/n,'fenster',b,h,bh))da++;const l=[da<n&&'Von '+n+' Fenstern '+(da===1?'hat eines':'haben '+da)+' Platz.',satz].filter(Boolean).join(' ');return !da?'Für dieses Fenster ist die Wand zu kurz.':l?{doch:l}:''},
    tuer(x){
      const b=x.breite||(klein(x.zu)==='außen'?1.135:.885),{h,satz}=drunter(0,x.hoehe||2.13,'die Tür');let w=x.wand?wand(x.wand):null,von=0,bis=0,r=null;if(w)bis=G.abst(w.a,w.b);
      else{r=raum(x.raum);if(!r)return welcher(x.raum);const nachAussen=klein(x.zu)==='außen'||klein(x.zu)==='draußen',z=nachAussen?null:raum(x.zu);if(!nachAussen&&!z)return welcher(x.zu);const l=kanten(m,r,A).filter(k=>(nachAussen?!k.hinter:k.hinter===z)&&(!x.seite||k.seite===x.seite)).sort((p,q)=>q.lang-p.lang);if(!l.length){const a=name(r,x.raum),b=nachAussen?'':name(z,x.zu);return nachAussen?(a?'«'+a+'»':'Dieser Raum')+' hat keine Außenwand.':a&&b?'«'+a+'» und «'+b+'» haben keine gemeinsame Wand.':'Diese beiden Räume haben keine gemeinsame Wand.'}({wand:w,von,bis}=l[0])}
      // Kurze Wand: in die Mitte; lange: ein Stück neben die Ecke, wie man es meist zeichnet. Aufgeschlagen wird in den Raum.
      const L=bis-von,mitte=L<2.4?(von+bis)/2:von+.2+b/2,q=oeffne(w,mitte,'tuer',b,h,0);if(!q)return 'Für diese Tür ist die Wand zu kurz.';if(r){const n=G.links(G.richt(w.a,w.b)),c=G.plus(G.plus(w.a,G.richt(w.a,w.b),q.m),n,w.s/2+.2);q.au=G.imRaum(c,r)?1:-1}else q.au=1;return satz?{doch:satz}:''},
    schiebe(x){const w=wand(x.wand),d=SEITEN[x.nach];if(!w)return 'Diese Wand gibt es nicht mehr.';if(!d||!(x.um>0))return 'Wohin die Wand soll, ist nicht klar.';const p0=A.hin(w.a),u=G.richt(p0,A.hin(w.b)),n=G.links(u),q=(d[0]*n[0]+d[1]*n[1]);if(Math.abs(q)<.7)return 'Diese Wand lässt sich nicht nach '+(NACH[x.nach]||x.nach)+' schieben.';const l=G.bewege(m.waende,{i:w.i,quer:x.um*Math.sign(q)});if(!l.length)return 'Die Wand ließ sich nicht schieben.';const e=uebernimm(l);return e?{doch:e}:''},
    loesche(x){let n=0;for(const id of x.ids||[]){const k=H.length&&(o.karte?.koerper?.has(s(id).toUpperCase())||nurKoerper)?koerper(id):null;if(k){const l=teileVon(k);H=H.filter(q=>!l.includes(q));n++;continue}const w=wand(id),f=w?null:oeffnung(id);if(w){m.waende=m.waende.filter(q=>q!==w);m.oeffnungen=m.oeffnungen.filter(q=>q.an!==w.i);n++}else if(f){m.oeffnungen=m.oeffnungen.filter(q=>q!==f);n++}else for(const art of ['treppen','daecher']){const i=o.karte?.[art]?.get(s(id).toUpperCase())||id;if(m[art].some(q=>q.i===i)){m[art]=m[art].filter(q=>q.i!==i);n++}}}neu();return n?'':'Davon war nichts zu finden.'},
    alles_loeschen(){if(nurKoerper&&H.length){H=[];return ''}if(!m.waende.length)return 'Auf diesem Blatt steht noch nichts.';m.waende=[];m.oeffnungen=[];m.decken=[];m.namen=[];m.treppen=[];m.daecher=[];m.mk=0;neu();return ''},
    nenne(x){const r=raum(x.raum);if(!r)return welcher(x.raum);nenne(r,x.name);return ''},
    aendere(x){const f=oeffnung(x.oeffnung);if(!f)return 'Diese Öffnung gibt es nicht mehr.';const w=m.waende.find(q=>q.i===f.an),b=x.breite||f.w,t=x.mitte??f.m,q=G.sitz(w,t,b,andere(w,f));if(q===null)return 'So breit passt sie nicht in diese Wand.';f.w=b;f.m=q;if(x.hoehe)f.hh=x.hoehe;if(x.bruestung!==null&&x.bruestung!==undefined)f.bh=x.bruestung;const d=drunter(f.bh,f.hh,f.art==='tuer'?'die Tür':'das Fenster');f.bh=d.bh;f.hh=d.h;return d.satz?{doch:d.satz}:''},
    aufbau(x){const art=x.ziel==='Decke'?'decke':null,t=o.finde?.(x.name,art||(x.ziel==='innen'?'innen':x.ziel==='außen'?'aussen':''));if(!t)return s(x.name).trim()?'Den Aufbau «'+s(x.name).trim()+'» gibt es nicht.':'Welcher Aufbau gemeint ist, ist nicht klar.';if(art){for(const d of m.decken){d.typ=t.id;d.d=t.dicke}return m.decken.length?'':'Auf diesem Blatt liegt noch keine Decke.'}
      const drin=new Set(m.raeume.flatMap(r=>kanten(m,r,A).filter(k=>!k.hinter).map(k=>k.wand.i))),l=x.ziel==='außen'?m.waende.filter(w=>drin.has(w.i)):x.ziel==='innen'?m.waende.filter(w=>!drin.has(w.i)):[wand(x.ziel)].filter(Boolean);for(const w of l){w.typ=t.id;w.s=t.dicke}neu();return l.length?'':'Dafür gibt es noch keine Wand.'},
    treppe(x){
      if(nurKoerper)return 'Hier stehen Baukörper. Der Grundriss kommt auf ein eigenes Blatt.';if(!m.raeume.length)return 'Eine Treppe braucht einen Raum, dessen Wände sich schließen.';const T0=holeT(),hoch=g?.hoehe>0?g.hoehe:3,lb=x.breite||1,ws=x.gewendelt,will=TREPPEN[x.form]||'';
      // Ohne weitere Angaben steht sie über der Treppe, die von unten kommt.
      if(!s(x.raum).trim()&&!x.seite&&!will){const q=(g?.unten||[]).find(u=>m.raeume.some(r=>G.imRaum(u.m,r))&&!m.treppen.some(v=>G.abst(v.m,u.m)<.5));if(q){const vor=T0.rechne(q.e,g.untenHoehe||hoch),e={...q.e,...(x.breite?{lb}:{}),...(typeof ws==='boolean'?{ws}:{}),n:0},t=T0.rechne(e,hoch);m.treppen.push({i:o.kennung(),w:q.w,e,m:T0.mitteVon(t,q.w,T0.imPlan(vor,q.m,q.w)(vor.lauf[0]))});return ''}}
      const r0=s(x.raum).trim()?raum(x.raum):null;if(s(x.raum).trim()&&!r0)return welcher(x.raum);const l=r0?[r0]:[...m.raeume].sort((p,q)=>{const f=r=>/flur|diele|trepp|eingang|foyer|halle/i.test(r.name)?0:1;return f(p)-f(q)||q.flaeche-p.flaeche});
      const formen=(will?[will]:['g','u','l','s']).flatMap(f=>f==='l'||f==='u'?(typeof ws==='boolean'?[ws]:[false,true]).map(w=>({form:f,lb,ws:w})):[{form:f,lb,ws:false}]),malus=e=>({g:0,u:.15,l:.35,s:2})[e.form]+(e.ws?.2:0);
      for(const r of l){const p=formen.map(e=>{const q=treppenplatz(m,A,r,e,hoch,x.seite||'');return q&&{...q,wert:q.wert+malus(e)}}).filter(Boolean).sort((a,b)=>a.wert-b.wert)[0];if(p){m.treppen.push({i:o.kennung(),m:p.m,w:p.w,e:p.e});return ''}}
      const n=r0?name(r0,x.raum):'';return (n?'In «'+n+'»':r0?'In diesem Raum':'In diesem Grundriss')+' ist '+(x.seite?'an dieser Seite ':'')+'für diese Treppe kein Platz.'},
    dach(x){
      const D=holeD();if(nurKoerper){if(!H.length)return 'Hier steht noch kein Haus.';const f=x.form==='pult'?'':x.form;if(!f)return 'Ein Baukörper bekommt ein Flach-, Sattel- oder Walmdach.';for(const q of H){if(q.dach!==f)q.n=0;q.dach=f;if(x.neigung)q.n=x.neigung}return ''}
      const um=g?.dachueber||m.aussen.map(u=>[...u.p].reverse());if(!m.daecher.length&&!um.length)return 'Ein Dach braucht Außenwände, die sich schließen.';const A2=A.b?A:achsen(m.waende),hin=v=>{const c=Math.cos(A2.w),q=Math.sin(A2.w);return [v[0]*c+v[1]*q,-v[0]*q+v[1]*c]};
      const eins=(alt,p)=>{
        const form=x.form||alt?.form||'sattel',gleich=alt?.form===form,e={form,n:form==='flach'?0:x.neigung||(gleich?alt.n:0)||(form==='pult'?10:35),ue:x.ueberstand??(form==='flach'?0:alt?.ue||.5),...(gleich&&alt.first!==undefined&&alt.first!==null?{first:alt.first}:{})};
        if(form==='sattel'&&x.first)for(const f of [undefined,'b']){const r=D.rechne({...e,first:f},p),l=r?.linien.filter(q=>q.art==='first').sort((a,b)=>G.abst(b.a,b.b)-G.abst(a.a,a.b))[0],v=l&&hin([l.b[0]-l.a[0],l.b[1]-l.a[1]]);if(v&&(Math.abs(v[0])>=Math.abs(v[1]))===(x.first==='Ost-West')){e.first=f;break}}
        if(form==='pult'&&x.hoch)e.first=[0,1,2,3].map(k=>{const v=hin(D.rechne({...e,first:k},p)?.flaechen[0].e.slice(0,2)||[0,0]),z=SEITEN[x.hoch];return {k,n:v[0]*z[0]+v[1]*z[1]}}).sort((a,b)=>b.n-a.n)[0].k;
        return D.rechne(e,p)?e:null},KEINS='Über diesem Umriss geht nur ein Flach- oder ein Pultdach.';
      if(m.daecher.length){const l=m.daecher.map(q=>eins(q.e,q.p));if(l.includes(null))return KEINS;m.daecher.forEach((q,i)=>{q.e=l[i]});return ''}
      const l=um.map(p=>({p,e:eins(null,p)}));if(l.some(q=>!q.e))return KEINS;for(const q of l)m.daecher.push({i:o.kennung(),p:q.p,e:q.e});return ''},
    masse(x){if(nurKoerper||!m.waende.length)return 'Maßketten brauchen Wände.';m.mk=(x.aussen?1:0)|(x.innen?2:0);return ''},
    decke(){if(!m.aussen.length)return 'Eine Decke braucht Außenwände, die sich schließen.';if(m.decken.length)return '';for(const u of m.aussen)m.decken.push({i:o.kennung(),p:[...u.p].reverse(),d:o.dicke.decke,typ:o.typ?.decke||''});return ''},
    geschoss(x){geschoss={n:Math.max(-3,Math.min(12,Math.round(x.n||0))),mit:x.mit!==false};return ''}
  };
  for(const x of (ops||[]).slice(0,120)){const f=T[x?.tun];if(!f)continue;let e='';try{e=f(x)||''}catch(y){e='Das ging nicht: '+s(y?.message).slice(0,80)}const satz=e?.doch||e;if(satz&&!nicht.includes(satz))nicht.push(satz);if(!e||e.doch)getan++;if(geschoss||grundriss)break}
  return {m,koerper:koerperNeu(o.lage?.koerper||[],H),geschoss,grundriss,getan,nicht};
}
// Was sich an den Baukörpern geändert hat: {neu:[…], anders:[…], weg:[Kennungen]}
function koerperNeu(vor,H){const alt=new Map(vor.map(h=>[h.i,h])),da=new Set(H.map(h=>h.i));return {neu:H.filter(h=>!alt.has(h.i)),anders:H.filter(h=>alt.has(h.i)&&['name','x','y','l','b','w','g','dach','n'].some(k=>(alt.get(h.i)[k]??'')!==(h[k]??''))),weg:vor.filter(h=>!da.has(h.i)).map(h=>h.i)}}
/* Was sich gegenüber vorher geändert hat, in Metern: {neu:{waende,oeffnungen,decken,namen,treppen,daecher}, anders:{…}, weg:[Kennungen], mk: die
   Maßketten, wenn sie anders sind} */
function unterschied(g,m){
  const nah=(a,b)=>Math.abs(a-b)<1e-4,gleichP=(p,q)=>nah(p[0],q[0])&&nah(p[1],q[1]),anders={waende:(a,b)=>!gleichP(a.a,b.a)||!gleichP(a.b,b.b)||!nah(a.s,b.s)||s(a.typ)!==s(b.typ),oeffnungen:(a,b)=>!nah(a.m,b.m)||!nah(a.w,b.w)||!nah(a.hh,b.hh)||!nah(a.bh,b.bh)||a.an!==b.an,decken:(a,b)=>a.d!==b.d||s(a.typ)!==s(b.typ),namen:(a,b)=>a.t!==b.t||!gleichP(a.ort,b.ort),treppen:(a,b)=>!gleichP(a.m,b.m)||!nah(a.w,b.w)||JSON.stringify(a.e)!==JSON.stringify(b.e),daecher:(a,b)=>JSON.stringify(a.e)!==JSON.stringify(b.e)},r={neu:{},anders:{},weg:[]};
  for(const k of Object.keys(anders)){const alt=new Map((g[k]||[]).map(x=>[x.i,x])),jetzt=m[k]||[];r.neu[k]=jetzt.filter(x=>!alt.has(x.i));r.anders[k]=jetzt.filter(x=>alt.has(x.i)&&anders[k](alt.get(x.i),x));const da=new Set(jetzt.map(x=>x.i));for(const i of alt.keys())if(!da.has(i))r.weg.push(i)}
  // Wandert eine Wand, wandern ihre Öffnungen mit, auch wenn ihr Maß an der Wand gleich bleibt.
  const bewegt=new Set(r.anders.waende.map(w=>w.i));for(const f of m.oeffnungen||[])if(bewegt.has(f.an)&&!r.anders.oeffnungen.includes(f)&&!r.neu.oeffnungen.includes(f))r.anders.oeffnungen.push(f);if((Number(g.mk)||0)!==(m.mk||0))r.mk=m.mk||0;return r;
}

const api={TUN,TREPPEN,treppenplatz,SEITEN,achsen,kanten,modell,ecken,trifft,drin,platz,nach,beschreibe,fuehreAus,unterschied};
root.TBA_SKIZZE_WORTE=Object.freeze(api);if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
