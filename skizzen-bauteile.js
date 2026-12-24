/* TBA Office · Skizzenbuch, Bauteile malen (23.12.2026, Claude): der Lageplan aus der Machbarkeit als ruhige Zeichnung unter der Skizze, und der
   Baukörper, wie er in einem Lageplan steht: weiß mit kräftigem Umriss, First und Graten, den Geschossen in römischen Ziffern und seinem Schatten.
   Alles ist gezeichnet, nichts ein Bild: Es bleibt scharf, wie weit man auch hineingeht, und druckt als Linie. Gerechnet wird in skizzen-raum.js,
   gemalt wird von skizzen-malen.js aus. window.TBA_SKIZZE_BAUTEILE. */
(()=>{
'use strict';
const M=()=>window.TBA_SKIZZE_MALEN,s=v=>v===undefined||v===null?'':String(v),farbe=n=>M().farbe(n);
const ROEMISCH=['','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX'],geschosse=e=>(ROEMISCH[e.g]||s(e.g))+(!e.um&&e.dach&&e.dach!=='flach'?'+D':'');
const weg=(ctx,p,zu=true)=>{p.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));if(zu)ctx.closePath()};
// Strichlinien selbst gezogen: So sehen sie am Bildschirm und im PDF gleich aus. muster: [Strich, Lücke, Strich, Lücke, …] in mm
function gestrichelt(ctx,p,muster){
  let i=0,rest=muster[0];for(let k=0;k<p.length;k++){const a=p[k],b=p[(k+1)%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1e-6)continue;let t=0;while(t<l-1e-6){const n=Math.min(rest,l-t),q=u=>[a[0]+(b[0]-a[0])*u/l,a[1]+(b[1]-a[1])*u/l];if(i%2===0){const u=q(t),w=q(t+n);ctx.moveTo(u[0],u[1]);ctx.lineTo(w[0],w[1])}t+=n;rest-=n;if(rest<1e-6){i=(i+1)%muster.length;rest=muster[i]}}}
}
const mitte=p=>{let f=0,x=0,y=0;p.forEach((a,i)=>{const b=p[(i+1)%p.length],k=a[0]*b[1]-b[0]*a[1];f+=k;x+=(a[0]+b[0])*k;y+=(a[1]+b[1])*k});return Math.abs(f)<1e-9?p[0]:[x/(3*f),y/(3*f)]},flaeche=p=>Math.abs(p.reduce((q,a,i)=>{const b=p[(i+1)%p.length];return q+a[0]*b[1]-b[0]*a[1]},0))/2;
const innen=(q,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [x1,y1]=p[i],[x2,y2]=p[j];if((y1>q[1])!==(y2>q[1])&&q[0]<(x2-x1)*(q[1]-y1)/(y2-y1)+x1)c=!c}return c};
function schreib(ctx,v,t,x,y,h,c,fett=500,hof=true){ctx.font=fett+' '+h+'px '+M().SCHRIFT();ctx.textAlign='center';ctx.textBaseline='middle';if(hof){ctx.lineWidth=h*.32;ctx.lineJoin='round';ctx.strokeStyle=v.papier;ctx.strokeText(t,x,y)}ctx.fillStyle=c;ctx.fillText(t,x,y)}

// Schrift ist von unten oder von rechts zu lesen, wie auf jedem Plan.
const aufrecht=d=>{let w=d%Math.PI;if(w>Math.PI*.49)w-=Math.PI;if(w<=-Math.PI*.51)w+=Math.PI;return w};

// ---------- Der Lageplan ----------
const punkteVon=new WeakMap();
function teile(x){const k=x.w/x.geo[2]/100;let l=punkteVon.get(x.f);if(!l||l.k!==k){l={k,t:x.f.map(([art,name,aus,p])=>{const q=[];for(let i=0;i<p.length;i+=2)q.push([p[i]*k-x.w/2,p[i+1]*k-x.v/2]);return {art,name,aus,p:q}})};punkteVon.set(x.f,l)}return l.t}
function lageplan(ctx,x,v,deck){
  const t=teile(x),dicht=(x.o??1)*deck,fuell=(art,c,a)=>{const l=t.filter(q=>q.art===art);if(!l.length)return;ctx.globalAlpha=a*dicht;ctx.fillStyle=farbe(c);for(const q of l){ctx.beginPath();weg(ctx,q.p);ctx.fill()}},linie=(l,c,b,a=1,muster=null)=>{if(!l.length)return;ctx.globalAlpha=a*dicht;ctx.strokeStyle=farbe(c);ctx.lineWidth=b;ctx.lineCap='butt';ctx.lineJoin='miter';ctx.beginPath();for(const q of l)muster?gestrichelt(ctx,q.p,muster):weg(ctx,q.p);ctx.stroke()};
  const l=art=>t.filter(q=>q.art===art);ctx.save();ctx.beginPath();ctx.rect(-x.w/2,-x.v/2,x.w,x.v);ctx.clip();
  fuell('gruen','oliv',.13);fuell('gewaesser','himmel',.34);fuell('strasse','grau1',.8);fuell('weg','grau1',.45);linie(l('strasse'),'grau2',.13);
  fuell('nachbar','grau2',.8);linie(l('nachbar'),'grau3',.18);
  linie(l('grundstueck'),'tinte',.42);linie(l('zone'),'blau',.15,.8,[1.2,1]);linie(l('baufenster').filter(q=>!q.aus),'blau',.38,1,[5,1,.8,1,.8,1]);linie(l('baufenster').filter(q=>q.aus),'grau3',.25,1,[5,1,.8,1,.8,1]);
  // Namen stehen klein, wo sie nicht stören: Flurstücke oben links in ihrer Fläche, Straßen in der Mitte ihrer Länge.
  ctx.globalAlpha=dicht;const h=v.schrift?Math.min(v.schrift*.86,x.w*.012):2.6;
  for(const q of t){if(!q.name||!['grundstueck','strasse','baufenster'].includes(q.art))continue;const f=flaeche(q.p),xs=q.p.map(a=>a[0]),ys=q.p.map(a=>a[1]),b=q.name.length*h*.56;if(f<b*h*2.4)continue;
    if(q.art==='strasse'){let best=null;q.p.forEach((a,i)=>{const e=q.p[(i+1)%q.p.length],n=Math.hypot(e[0]-a[0],e[1]-a[1]);if(!best||n>best.n)best={n,w:Math.atan2(e[1]-a[1],e[0]-a[0])}});const m=mitte(q.p);if(!innen(m,q.p))continue;ctx.save();ctx.translate(m[0],m[1]);ctx.rotate(aufrecht(best.w));schreib(ctx,v,q.name,0,0,h,farbe('grau4'),400,false);ctx.restore();continue}
    const ecken=[[1,1],[1,-1],[-1,1],[-1,-1]].map(([i,j])=>[(i>0?Math.min(...xs):Math.max(...xs))+i*(b/2+h*.7),(j>0?Math.min(...ys):Math.max(...ys))+j*h*1.2]),p=ecken.find(e=>[-1,1].every(i=>[-1,1].every(j=>innen([e[0]+i*b/2,e[1]+j*h*.6],q.p))))||mitte(q.p);
    schreib(ctx,v,q.name,p[0],p[1],h,farbe(q.art==='baufenster'?'blau':'grau4'),q.art==='grundstueck'?600:400,false)}
  ctx.restore();
  // Rand, Norden und Maßstab, auch verkleinert noch zu lesen
  const q=Math.max(1,Math.min(x.w*.0045,(v.schrift||2.6)/2.6));ctx.globalAlpha=dicht;ctx.strokeStyle=farbe('linie');ctx.lineWidth=.13;ctx.strokeRect(-x.w/2,-x.v/2,x.w,x.v);
  ctx.save();ctx.translate(x.w/2-8*q,-x.v/2+8*q);ctx.rotate(-(x.geo[4]||0)*Math.PI/180);ctx.fillStyle=ctx.strokeStyle=farbe('tinte');ctx.lineWidth=.18*q;ctx.beginPath();ctx.arc(0,0,4.2*q,0,2*Math.PI);ctx.stroke();ctx.beginPath();weg(ctx,[[0,-4.2],[1.5,2.6],[0,1.5],[-1.5,2.6]].map(p=>[p[0]*q,p[1]*q]));ctx.fill();ctx.restore();
  const mm=x.w/x.geo[2],m=[1,2,5,10,20,50].find(n=>n*mm>=18*q)||100,bx=-x.w/2+6*q,by=x.v/2-6*q;ctx.fillStyle=ctx.strokeStyle=farbe('tinte');ctx.fillRect(bx,by,m*mm/2,.9*q);ctx.lineWidth=.13*q;ctx.strokeRect(bx,by,m*mm,.9*q);ctx.font='400 '+2.4*q+'px '+M().SCHRIFT();ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillText(m+' m',bx,by-1.3*q);ctx.globalAlpha=1;
}

// ---------- Der Baukörper ----------
const huelle=p=>{const l=[...p].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),k=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),h=q=>{const o=[];for(const a of q){while(o.length>1&&k(o.at(-2),o.at(-1),a)<=0)o.pop();o.push(a)}o.pop();return o};return [...h(l),...h(l.reverse())]};
/* Häuser, in denen ein Grundriss gezeichnet ist: Von ihnen bleibt der Umriss, damit er lesbar ist. */
function huellen(d,sichtbar=b=>b.da!==0){
  const w=[],o=new Set(),da=new Map(d.blaetter.map(b=>[b.id,sichtbar(b)])),hs=[];for(const x of d.dinge.values())if(x.a==='e'){if(x.ax&&da.get(x.b))w.push([(x.ax[0]+x.ax[2])/2,(x.ax[1]+x.ax[3])/2]);else if(x.e==='haus')hs.push(x)}
  if(w.length)for(const h of hs)if(w.some(p=>window.TBA_SKIZZE_KERN.getroffen(h,p,-.01)))o.add(h.i);return o;
}
// Der Schatten eines Umrisses, der auch einspringt: jede Seite für sich, alle gleich herum, damit sich nichts doppelt oder aufhebt
function wurf(ctx,p,l){const v=[l,-l],fl=q=>q.reduce((s,a,i)=>{const b=q[(i+1)%q.length];return s+a[0]*b[1]-b[0]*a[1]},0),lege=q=>weg(ctx,fl(q)<0?[...q].reverse():q);lege(p);p.forEach((a,i)=>{const b=p[(i+1)%p.length];lege([a,b,[b[0]+v[0],b[1]+v[1]],[a[0]+v[0],a[1]+v[1]]])});lege(p.map(a=>[a[0]+v[0],a[1]+v[1]]))}
const innenlinie=(p,r)=>{const U=window.TBA_UMRISS,l=U.vz(p)<0?[...p].reverse():p;return U.wachse(l,-r)};
function haus(ctx,e,v,deck){
  const b=e.w/2,h=e.v/2,d=e.d||0,c=Math.cos(d),q=Math.sin(d),X=e.x+b,Y=e.y+h,um=([x,y])=>[X+x*c-y*q,Y+x*q+y*c],K=window.TBA_SKIZZE_KERN,ecken=K.eckenVon(e),dicht=(e.o??1)*deck,tinte=farbe(v.dunkel?'weiss':'tinte'),flach=!!e.um||!e.dach||e.dach==='flach';
  if(v.huellen?.has(e.i)){ctx.globalAlpha=dicht;ctx.strokeStyle=farbe('grau3');ctx.lineWidth=.18;ctx.beginPath();gestrichelt(ctx,ecken,[1.6,1]);ctx.stroke();ctx.globalAlpha=1;return}
  // Schatten nach Nordosten, so lang, wie das Haus hoch ist
  const lang=Math.min(((e.g||1)*3+(flach?0:2))*.5*(v.massstab?1000/v.massstab:4),Math.min(e.w,e.v)*1.4);ctx.globalAlpha=.22*dicht;ctx.fillStyle=farbe(v.dunkel?'grau3':'tinte');ctx.beginPath();if(e.um)wurf(ctx,ecken,lang*.7);else weg(ctx,huelle([...ecken,...ecken.map(p=>[p[0]+lang*.7,p[1]-lang*.7])]));ctx.fill();
  ctx.globalAlpha=dicht;ctx.fillStyle=v.papier;ctx.beginPath();weg(ctx,ecken);ctx.fill();
  const strich=(l,g)=>{ctx.lineWidth=g;ctx.beginPath();for(const [p,r] of l){const a=um(p),z=um(r);ctx.moveTo(a[0],a[1]);ctx.lineTo(z[0],z[1])}ctx.stroke()},klein=Math.min(e.w,e.v),umriss=Math.max(.3,Math.min(.55,klein*.02));
  ctx.strokeStyle=tinte;ctx.lineCap='butt';ctx.lineJoin='miter';
  if(flach){const r=Math.min(1,klein*.05);ctx.lineWidth=.13;ctx.beginPath();weg(ctx,e.um?innenlinie(ecken,r):[[-b+r,-h+r],[b-r,-h+r],[b-r,h-r],[-b+r,h-r]].map(um));ctx.stroke()}
  else{const l=e.first!=='b',halb=e.dach==='walm'?Math.max(0,l?b-h:h-b):l?b:h,f=l?[[-halb,0],[halb,0]]:[[0,-halb],[0,halb]];if(halb>0)strich([f],.2);if(e.dach==='walm')strich([[[-b,-h],f[0]],[l?[-b,h]:[b,-h],f[0]],[l?[b,-h]:[-b,h],f[1]],[[b,h],f[1]]],.2)}
  ctx.lineWidth=umriss;ctx.beginPath();weg(ctx,ecken);ctx.stroke();
  // Geschosse: beim geneigten Dach neben dem First, sonst in der Mitte
  if(e.um){const m=K.mitteIn(ecken),t=geschosse(e),frei=Math.min(...ecken.map((a,i)=>K.zumSegment(m,a,ecken[(i+1)%ecken.length]))),g=Math.max(1.6,Math.min(14,frei*.6,frei*2/Math.max(1,t.length*.62)));ctx.save();ctx.translate(m[0],m[1]);ctx.rotate(aufrecht(d));schreib(ctx,{...v},t,0,0,g,tinte,500,false);ctx.restore();ctx.globalAlpha=1;return}
  const t=geschosse(e),quer=e.v>e.w*1.5,w=aufrecht(d+(quer?Math.PI/2:0)),B=quer?e.v:e.w,H=quer?e.w:e.v,g=Math.max(1.6,Math.min(14,H*(flach?.3:.24),B*.8/Math.max(1,t.length*.62))),laengs=flach?false:(e.first!=='b')!==quer;ctx.save();ctx.translate(X,Y);ctx.rotate(w);schreib(ctx,{...v},t,0,laengs?-H*.25:0,g,tinte,500,!flach&&!laengs);ctx.restore();ctx.globalAlpha=1;
}

// ---------- Der Grundriss: Wände, Öffnungen, Decken und Räume eines Blatts ----------
/* Wände gehen an Ecken und Stößen ineinander über; deshalb malt sie das Blatt auf einmal: erst die Umrisse als kräftige Linie, dann die Füllung
   darüber, dann verschwinden die Fugen. Aus der Nähe und in großem Maßstab zeigt jede Wand ihre Schichten. Räume rechnet skizzen-grundriss.js;
   gemerkt, solange sich keine Wand ändert. */
const R=()=>window.TBA_SKIZZE_RAUM,G=()=>window.TBA_SKIZZE_GRUNDRISS,A=()=>window.TBA_AUFBAUTEN_KERN,TR=()=>window.TBA_SKIZZE_TREPPEN,DA=()=>window.TBA_SKIZZE_DACH,MA=()=>window.TBA_SKIZZE_MASSE,FREI={art:'frei',x:0,y:0,w:1000,v:1000,d:0,geo:[0,100,100,100,0],massstab:100},gemerkt=new Map();
let typen=[];
const imPlan=(q,hoehe)=>{const t=TR().rechne(q.e,hoehe);return t.umriss.map(TR().imPlan(t,q.m,q.w))}; // der Umriss einer Treppe im Plan
function gerechnet(d,blatt,aus=null){
  const x=R().grund(d)||FREI,w=R().waende(d,x,blatt).filter(q=>!aus?.has(q.i)),k=blatt+'|'+x.w+'|'+x.geo.join()+'|'+w.map(q=>[q.i,...q.a,...q.b,q.s].join()).join(';');let e=gemerkt.get(blatt);
  if(!e||e.k!==k){e={k,x,waende:w,umrisse:G().umrisse(w),raeume:w.length>2?G().raeume(w):{raeume:[],aussen:[]}};if(gemerkt.size>40)gemerkt.clear();gemerkt.set(blatt,e)}
  const da=l=>l.filter(o=>!aus?.has(o.i)),b=window.TBA_SKIZZE_KERN.blattVon(d,blatt),oeffnungen=da(R().oeffnungen(d,x,blatt,w)),q={...e,x,blatt:b,hoehe:b?.gh>0?b.gh:R().GH,oeffnungen,decken:da(R().decken(d,x,blatt)),treppen:da(R().treppen(d,x,blatt)),daecher:da(R().daecher(d,x,blatt)),massketten:da(R().massketten(d,x,blatt))};
  // Maßketten kommen aus den Wänden, die von Hand gezogenen wie die von selbst; gemerkt, solange sich daran nichts ändert.
  const m=Number(b?.mk)||0;if(m||q.massketten.length){const rand=Math.max(0,...q.daecher.map(o=>o.e.ue||0)),um=m&2?q.treppen.map(o=>imPlan(o,q.hoehe)):[],kk=k+'|'+m+'|'+oeffnungen.map(o=>[o.i,o.an,o.m,o.w,o.hh].join()).join(';')+'|'+q.massketten.map(o=>[...o.a,...o.b].join()).join(';')+'|'+rand+'|'+um.join(';');if(e.kk!==kk){const mm=R().mmJeMeter(x),g={waende:w,oeffnungen,treppen:um},ab=Math.max(0,rand+5/mm-10/mm);e.kk=kk;e.ketten=[...(m&1?MA().aussen(g,[10,17,24].map(n=>n/mm+ab)):[]),...(m&2?MA().innen(g):[]),...q.massketten.flatMap(o=>{const z=MA().laengs(g,o.a,o.b);return z?[{...z,i:o.i}]:[]})]}q.ketten=e.ketten}else q.ketten=[];
  return q;
}
// Was über die Wände hinausreicht: Maßketten und Dachränder der sichtbaren Blätter, auf dem Papier
function ueberstand(d){
  const N=window.TBA_SKIZZE_KERN;let k=N.leer();const mit=new Set();for(const x of d.dinge.values())if(x.a==='e'&&(x.e==='dach'||x.e==='kette'))mit.add(x.b);for(const b of d.blaetter)if(b.mk)mit.add(b.id);
  for(const i of mit){if(N.blattVon(d,i)?.da===0)continue;const g=gerechnet(d,i),P=p=>R().zuPapier(g.x,p);for(const q of g.ketten)k=N.vereint(k,N.kasten([P(MA().ort(q,q.teile[0].a)),P(MA().ort(q,q.teile.at(-1).b))],5));for(const q of g.daecher){const r=DA().rechne(q.e,q.p);if(r)k=N.vereint(k,N.kasten(r.rand.map(P),1))}}
  return k;
}
const flaecheText=n=>(n>=10?n.toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1}):n.toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2}))+' m²';
const TON={beton:'grau4',mauerwerk:'grau3',daemmung:'grau1',holz:'sand',luft:'',duenn:'grau2'};
// Welche Seite einer Wand außen liegt: 1 links, -1 rechts von a nach b; ohne Außenseite (innen, oder nichts schließt sich) die rechte
const aussen=(w,umrisse)=>G().freieSeite(w,umrisse)||-1;
function schichten(ctx,g,w,umriss,P,v,f){
  const t=A()?.finde(w.typ,typen);if(!t)return;const gg=G(),u=gg.richt(w.a,w.b),n=gg.links(u),au=aussen(w,g.raeume.aussen),l=gg.abst(w.a,w.b),summe=A().dicke(t)||1,von=gg.plus(w.a,u,-w.s*3),bis=gg.plus(w.a,u,l+w.s*3);let o=w.s/2;
  // Erst der Grundton, etwas über den Rand: So bleibt an der Gehrung keine Fuge.
  const ton=TON[A().material([...t.schichten].sort((a,b)=>b.d-a.d)[0].n)];ctx.fillStyle=ctx.strokeStyle=ton?farbe(ton):v.papier;ctx.lineWidth=.2*f;ctx.lineJoin='bevel';ctx.beginPath();weg(ctx,umriss);ctx.fill();ctx.stroke();ctx.lineJoin='miter';
  ctx.save();ctx.beginPath();weg(ctx,umriss);ctx.clip();const linien=[];for(const s0 of t.schichten){const d=s0.d/1000/summe*w.s,a=o,b=o-d,c=TON[A().material(s0.n)];ctx.fillStyle=c?farbe(c):v.papier;ctx.beginPath();weg(ctx,[P(gg.plus(von,n,au*a)),P(gg.plus(bis,n,au*a)),P(gg.plus(bis,n,au*b)),P(gg.plus(von,n,au*b))]);ctx.fill();o=b;linien.push(b)}
  linien.pop();ctx.strokeStyle=farbe(v.dunkel?'weiss':'tinte');ctx.lineWidth=.13*f;ctx.beginPath();for(const q of linien){const a=P(gg.plus(von,n,au*q)),b=P(gg.plus(bis,n,au*q));ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1])}ctx.stroke();ctx.restore();
}
function oeffnung(ctx,x,o,w,v,tinte,f){
  const k=R().mmJeMeter(x),r=[(w.b[0]-w.a[0]),(w.b[1]-w.a[1])],l=Math.hypot(...r)||1,u=[r[0]/l,r[1]/l],n=[-u[1],u[0]],P=(t,q)=>R().zuPapier(x,[w.a[0]+u[0]*t+n[0]*q,w.a[1]+u[1]*t+n[1]*q]),v0=o.m-o.w/2,v1=o.m+o.w/2,h=w.s/2,uz=.35*f/k,feld=l=>{ctx.beginPath();weg(ctx,l)},linie=(a,b,g)=>{ctx.lineWidth=g*f;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()};
  ctx.fillStyle=v.papier;feld([P(v0,-h-uz),P(v1,-h-uz),P(v1,h+uz),P(v0,h+uz)]);ctx.fill();ctx.strokeStyle=tinte;ctx.lineCap='butt';linie(P(v0,-h),P(v0,h),.35);linie(P(v1,-h),P(v1,h),.35);
  if(o.art==='fenster'){linie(P(v0,-h),P(v1,-h),.13);linie(P(v0,h),P(v1,h),.13);linie(P(v0,-.035),P(v1,-.035),.18);linie(P(v0,.035),P(v1,.035),.18);const felder=Math.max(1,Math.round(o.w/1.25));for(let i=1;i<felder;i++)linie(P(v0+o.w*i/felder,-.05),P(v0+o.w*i/felder,.05),.25)}
  else{const s0=o.au<0?-1:1,band=o.sp?v1:v0,zu=o.sp?v0:v1,b=P(band,s0*h),e=P(band,s0*(h+o.w)),z=P(zu,s0*h);linie(b,e,.35);const r0=Math.hypot(e[0]-b[0],e[1]-b[1]);let a0=Math.atan2(e[1]-b[1],e[0]-b[0]),a1=Math.atan2(z[1]-b[1],z[0]-b[0]);let dw=Math.atan2(Math.sin(a1-a0),Math.cos(a1-a0));if(dw<0){a0=a1;dw=-dw}ctx.lineWidth=.13*f;ctx.beginPath();ctx.arc(b[0],b[1],r0,a0,a0+dw);ctx.stroke()}
}
/* Eine Maßkette: die Linie, an jeder Stelle ein Schrägstrich, darüber das Maß, unter einer Öffnung ihre Höhe. Wo das Maß breiter ist als sein Stück,
   rückt es eine Zeile höher. P: Meter → Papier; h: Höhe der Schrift in mm */
function massReihe(ctx,k,P,{farbe:c,h,papier='',f=1}){
  const o=t=>P(MA().ort(k,t)),l=k.teile,a=o(l[0].a),b=o(l.at(-1).b),w=Math.atan2(b[1]-a[1],b[0]-a[0]),wl=aufrecht(w),vz=Math.cos(wl-w)>0?1:-1,L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,je=L/(l.at(-1).b-l[0].a);
  ctx.save();ctx.translate(a[0],a[1]);ctx.rotate(wl);const x=t=>vz*(t-l[0].a)*je;ctx.strokeStyle=ctx.fillStyle=c;ctx.lineCap='butt';ctx.lineWidth=.13*f;ctx.beginPath();const ueber=1.2*f;ctx.moveTo(x(l[0].a)-vz*ueber,0);ctx.lineTo(x(l.at(-1).b)+vz*ueber,0);
  const stellen=[...l.map(t=>t.a),l.at(-1).b];for(const t of stellen){ctx.moveTo(x(t),-1.3*f);ctx.lineTo(x(t),1.3*f)}ctx.stroke();ctx.lineWidth=.32*f;ctx.beginPath();for(const t of stellen){ctx.moveTo(x(t)-.85*f,.85*f);ctx.lineTo(x(t)+.85*f,-.85*f)}ctx.stroke();
  const S=M().SCHRIFT(),schreibe=(m,mx,my,g)=>{const q=MA().wert(m);ctx.font='400 '+g+'px '+S;const w1=ctx.measureText(q.t).width,w2=q.hoch?g*.36:0,x0=mx-(w1+w2)/2;ctx.textAlign='left';ctx.textBaseline='alphabetic';const klein='400 '+g*.62+'px '+S,hx=x0+w1+g*.05,hy=my-g*.3;if(papier){ctx.save();ctx.strokeStyle=papier;ctx.lineWidth=g*.3;ctx.lineJoin='round';ctx.strokeText(q.t,x0,my);if(q.hoch){ctx.font=klein;ctx.strokeText(q.hoch,hx,hy)}ctx.restore()}ctx.fillStyle=c;ctx.fillText(q.t,x0,my);if(q.hoch){ctx.font=klein;ctx.fillText(q.hoch,hx,hy)}return w1+w2};
  ctx.font='400 '+h+'px '+S;let bis=[-Infinity,-Infinity];for(const t of [...l].sort((p,q)=>x(p.a)-x(q.a))){
    const q=MA().wert(t.m),b0=ctx.measureText(q.t).width+(q.hoch?h*.36:0),mx=(x(t.a)+x(t.b))/2,eng=Math.abs(x(t.b)-x(t.a))<b0+h*.35,z=eng||mx-b0/2<bis[0]+h*.15?mx-b0/2<bis[1]+h*.15&&!eng?0:1:0;schreibe(t.m,mx,-h*(z?1.5:.38),h);bis[z]=mx+b0/2;ctx.font='400 '+h+'px '+S;
    if(t.hh&&!eng)schreibe(t.hh,mx,h*1.12,h*.86);ctx.font='400 '+h+'px '+S}
  ctx.restore();
}
/* Eine Treppe, geschnitten einen guten Meter über dem Boden: darunter durchgezogen, darüber gestrichelt, dazwischen die Bruchlinie; die Lauflinie beginnt mit
   einem Kreis und endet mit der Spitze. von: Sie kommt aus dem Geschoss darunter an und ist ganz zu sehen. */
function treppe(ctx,x0,hoehe,P,{farbe:c,f=1,papier='',h=0,von=false}){
  const T=TR(),t=T.rechne(x0.e,hoehe),plan=T.imPlan(t,x0.m,x0.w),Q=p=>P(plan(p)),schnitt=von?Infinity:Math.min(1.15,hoehe*.45);ctx.save();ctx.strokeStyle=ctx.fillStyle=c;ctx.lineCap='butt';ctx.lineJoin='miter';ctx.lineWidth=.18*f;
  if(papier){ctx.save();ctx.fillStyle=papier;ctx.beginPath();weg(ctx,t.umriss.map(Q));ctx.fill();ctx.restore()}const unten=t.stufen.filter(s=>s.z<=schnitt),oben=t.stufen.filter(s=>s.z>schnitt);ctx.beginPath();for(const s of unten)weg(ctx,s.p.map(Q));ctx.stroke();ctx.beginPath();for(const s of oben)gestrichelt(ctx,s.p.map(Q),[1.1*f,.8*f]);ctx.stroke();
  if(t.rund){const m=Q(t.rund.m),r=Q([t.rund.m[0]+t.rund.r,t.rund.m[1]]);ctx.beginPath();ctx.arc(m[0],m[1],Math.hypot(r[0]-m[0],r[1]-m[1]),0,2*Math.PI);ctx.fill()}
  // Bruchlinie: schräg über die erste Stufe, die nicht mehr zu sehen ist
  if(oben.length&&unten.length){const p=oben[0].p.map(Q),a=p[0],b=p[2]||p[1],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,u=[(b[0]-a[0])/l,(b[1]-a[1])/l],n=[-u[1]*.55*f,u[0]*.55*f],e=1.6*f;ctx.lineWidth=.18*f;ctx.beginPath();for(const s of [1,-1]){ctx.moveTo(a[0]-u[0]*e+n[0]*s,a[1]-u[1]*e+n[1]*s);ctx.lineTo(b[0]+u[0]*e+n[0]*s,b[1]+u[1]*e+n[1]*s)}ctx.stroke()}
  const l=t.lauf.map(Q),a=l.at(-2),b=l.at(-1),w=Math.atan2(b[1]-a[1],b[0]-a[0]);ctx.lineWidth=.18*f;ctx.beginPath();ctx.arc(l[0][0],l[0][1],.7*f,0,2*Math.PI);ctx.stroke();ctx.beginPath();l.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();ctx.lineWidth=.28*f;ctx.beginPath();for(const s of [1,-1]){ctx.moveTo(b[0],b[1]);ctx.lineTo(b[0]-Math.cos(w+s*.45)*2.2*f,b[1]-Math.sin(w+s*.45)*2.2*f)}ctx.stroke();
  // Steigungen und Auftritt stehen neben der Lauflinie des ersten Laufs, wenn dort Platz ist.
  if(h&&t.form!=='s'){const s=T.beschrieben(t),p=l[0],q=l[1],lang=Math.hypot(q[0]-p[0],q[1]-p[1]),wt=Math.atan2(q[1]-p[1],q[0]-p[0]),wl=aufrecht(wt),g=Math.min(h,lang*.92/(s.length*.52));if(g>h*.6){const n=[Math.sin(wl),-Math.cos(wl)],m=[(p[0]+q[0])/2+n[0]*g*.95,(p[1]+q[1])/2+n[1]*g*.95];ctx.translate(m[0],m[1]);ctx.rotate(wl);schreib(ctx,{papier:papier||'#ffffff'},s,0,0,g,c,400,!!papier)}}
  ctx.restore();
}
// Das Dach liegt über dem Schnitt: gestrichelt sein Rand, dünn First, Grate und Kehlen, daneben Neigung und Höhe des Firsts
function dachlinien(ctx,q,P,{farbe:c,f=1}){
  const r=DA().rechne(q.e,q.p);if(!r)return null;ctx.save();ctx.strokeStyle=ctx.fillStyle=c;ctx.lineWidth=.25*f;ctx.beginPath();gestrichelt(ctx,r.rand.map(P),[3*f,1.2*f]);ctx.stroke();for(const [arten,b,m] of [[['first'],.3,[5,1.1,.9,1.1]],[['grat','kehle'],.18,[2.4,1.2]]]){ctx.lineWidth=b*f;ctx.beginPath();for(const l of r.linien)if(arten.includes(l.art)){const a=P(l.a),e=P(l.b),n=Math.hypot(e[0]-a[0],e[1]-a[1]);let t=0,i=0;while(t<n-1e-6){const s=Math.min(m[i%m.length]*f,n-t);if(i%2===0){ctx.moveTo(a[0]+(e[0]-a[0])*t/n,a[1]+(e[1]-a[1])*t/n);ctx.lineTo(a[0]+(e[0]-a[0])*(t+s)/n,a[1]+(e[1]-a[1])*(t+s)/n)}t+=s;i++}}ctx.stroke()}
  ctx.restore();return r;
}
// Neigung und Höhe des Firsts, an der Linie, wo Platz ist
function dachangabe(ctx,r,P,{farbe:c,h,ok,papier,frei:geht}){
  if(r.form==='flach')return;const first=r.linien.filter(l=>l.art==='first').sort((a,b)=>Math.hypot(b.b[0]-b.a[0],b.b[1]-b.a[1])-Math.hypot(a.b[0]-a.a[0],a.b[1]-a.a[1]))[0]||{a:r.rand[0],b:r.rand[1]},a=P(first.a),b=P(first.b),w=aufrecht(Math.atan2(b[1]-a[1],b[0]-a[0])),t='DN '+Math.round(r.n)+'° · First +'+(ok+r.first).toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2}),g=h*.9,bt=t.length*.52*g,n=[Math.sin(w),-Math.cos(w)],u=[Math.cos(w),Math.sin(w)];
  const an=(q,s)=>{const m=[a[0]+(b[0]-a[0])*q+n[0]*h*.8*s,a[1]+(b[1]-a[1])*q+n[1]*h*.8*s],e=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[m[0]+u[0]*i*bt/2-n[0]*j*g*.6,m[1]+u[1]*i*bt/2-n[1]*j*g*.6]);return {m,k:[Math.min(...e.map(p=>p[0])),Math.min(...e.map(p=>p[1])),Math.max(...e.map(p=>p[0])),Math.max(...e.map(p=>p[1]))]}},l=[.22,.78,.5,.34,.66,.12,.88].flatMap(q=>[an(q,1),an(q,-1)]),o=l.find(q=>!geht||geht(q.k))||l[0];
  ctx.save();ctx.translate(...o.m);ctx.rotate(w);schreib(ctx,{papier:papier||'#ffffff'},t,0,0,g,c,400,!!papier);ctx.restore();
}
/* Wo Schrift steht: Der Stempel eines Raums und die Angabe am First weichen dem aus, was dort schon gezeichnet ist. Auf dem Papier, in Millimetern.
   da: {linien:[[a,b]], flaechen:[Vieleck], kasten:[[x0,y0,x1,y1]]} */
const kreuzt=(a,b,k)=>{let t0=0,t1=1;const d=[b[0]-a[0],b[1]-a[1]];for(const [p,q] of [[-d[0],a[0]-k[0]],[d[0],k[2]-a[0]],[-d[1],a[1]-k[1]],[d[1],k[3]-a[1]]]){if(Math.abs(p)<1e-9){if(q<0)return false;continue}const r=q/p;if(p<0)t0=Math.max(t0,r);else t1=Math.min(t1,r);if(t0>t1)return false}return true};
const beruehrt=(p,k)=>G().innen([(k[0]+k[2])/2,(k[1]+k[3])/2],p)||p.some((a,i)=>kreuzt(a,p[(i+1)%p.length],k)),frei=(k,da)=>!da.linien.some(([a,b])=>kreuzt(a,b,k))&&!da.flaechen.some(p=>beruehrt(p,k))&&!da.kasten.some(q=>q[0]<k[2]&&q[2]>k[0]&&q[1]<k[3]&&q[3]>k[1]);
function stempelort(r,P,b,h,da){
  const m0=P(r.mitte),um=[r.p,...(r.loecher||[])].map(p=>p.map(P)),kasten=m=>[m[0]-b/2-.6,m[1]-h/2-.3,m[0]+b/2+.6,m[1]+h/2+.3],geht=m=>{const k=kasten(m);return G().imRaum(m,{p:um[0],loecher:um.slice(1)})&&!um.some(p=>p.some((a,i)=>kreuzt(a,p[(i+1)%p.length],k)))&&frei(k,da)};if(!da.linien.length&&!da.flaechen.length||geht(m0))return m0;
  const xs=um[0].map(p=>p[0]),ys=um[0].map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),s=Math.max(h/2,Math.max(x1-x0,y1-y0)/40);let best=null;for(let x=m0[0]-Math.floor((m0[0]-x0)/s)*s;x<x1;x+=s)for(let y=m0[1]-Math.floor((m0[1]-y0)/s)*s;y<y1;y+=s){const n=Math.hypot(x-m0[0],(y-m0[1])*1.02);if((!best||n<best.n)&&geht([x,y]))best={n,p:[x,y]}}return best?.p||m0;
}
function grundriss(ctx,d,blatt,v,deck,aus=null){
  const g=gerechnet(d,blatt,aus),x=g.x,P=p=>R().zuPapier(x,p),tinte=farbe(v.dunkel?'weiss':'tinte'),k=R().mmJeMeter(x),f=Math.max(.18,Math.min(1,k/10));if(!g.waende.length&&!g.decken.length&&!g.treppen.length&&!g.daecher.length)return;ctx.globalAlpha=deck;const hh=Math.min(v.schrift||2.5,k*.28,v.druck?2.5/v.druck:Infinity);ctx.lineJoin='miter';ctx.lineCap='butt';
  // Decken liegen unter den Wänden: ihre Fläche ganz leicht, ihr Rand gestrichelt
  for(const q of g.decken){const p=q.p.map(P);if(!v.druck){ctx.globalAlpha=.1*deck;ctx.fillStyle=farbe('grau3');ctx.beginPath();weg(ctx,p);ctx.fill()}ctx.globalAlpha=deck;ctx.strokeStyle=tinte;ctx.lineWidth=.18*f;ctx.beginPath();gestrichelt(ctx,p,[2*f,1.2*f]);ctx.stroke()}
  // Treppen: die von unten ankommen, ganz zu sehen durch das Loch in der Decke, und darüber die dieses Geschosses
  {const l=R().geschosse(d,blatt),n=l.findIndex(q=>q.b.id===blatt),u=l[n-1];if(n>0&&u.n===l[n].n-1)for(const q of R().treppen(d,x,u.b.id))treppe(ctx,q,u.hoehe,P,{farbe:tinte,f,von:true,papier:v.papier})}
  for(const q of g.treppen)treppe(ctx,q,g.hoehe,P,{farbe:tinte,f,h:hh>.7&&!v.nurLinien?hh:0,papier:v.papier});
  // Gezogen werden nur die langen Kanten und freie Enden, mit Überstand: An der Gehrung stehen keine Spitzen.
  const l=g.umrisse.map(u=>u.p.map(P));ctx.strokeStyle=tinte;ctx.lineWidth=.9*f;ctx.lineCap='square';ctx.beginPath();for(const u of g.umrisse)for(const [a,b] of [[u.r0,u.r1],[u.l0,u.l1],...(u.frei[0]?[[u.r0,u.l0]]:[]),...(u.frei[1]?[[u.r1,u.l1]]:[])]){const p=P(a),q=P(b);ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1])}ctx.stroke();ctx.lineCap='butt';ctx.fillStyle=farbe(v.dunkel?'grau2':'graphit');ctx.beginPath();for(const p of l)weg(ctx,p);ctx.fill();
  // Schichten ab 1:50: am Bildschirm, wenn man nah genug ist, auf dem Papier nach dem Maßstab (v.druck: Millimeter Papier je Millimeter Skizze)
  if(v.druck?k*v.druck>=16:k*(v.z||4)>=80)g.waende.map((w,i)=>[w,i]).filter(([w])=>w.typ).sort((a,b)=>a[0].s-b[0].s).forEach(([w,i])=>schichten(ctx,g,w,l[i],P,v,f));
  const je=new Map(g.waende.map(w=>[w.i,w]));for(const o of g.oeffnungen)oeffnung(ctx,x,o,je.get(o.an),v,tinte,f);
  const z0=g.daecher.length?R().geschosse(d,blatt).find(q=>q.b.id===blatt)?.z0||0:0,dach=v.nurLinien?[]:g.daecher.map(q=>dachlinien(ctx,q,P,{farbe:tinte,f})).filter(Boolean),da={linien:[...dach.flatMap(r=>r.linien.filter(l=>l.art!=='rand').map(l=>[P(l.a),P(l.b)])),...g.ketten.map(q=>[P(MA().ort(q,q.teile[0].a)),P(MA().ort(q,q.teile.at(-1).b))])],flaechen:g.treppen.map(q=>imPlan(q,g.hoehe).map(P)),kasten:[]};
  // Räume: Name und Fläche, wo Platz ist, und nicht auf einer Treppe
  const h=Math.min(v.schrift||2.8,k*.28),namen=window.TBA_SKIZZE_KERN.reihe(d,blatt).filter(e=>e.a==='e'&&e.e==='raum'&&!aus?.has(e.i));
  const hof=!!(g.daecher.length||g.ketten.length||window.TBA_SKIZZE_KERN.reihe(d,blatt).some(e=>e.a==='f'&&e.mu));for(const r of v.nurLinien?[]:g.raeume.raeume){const n=namen.find(e=>G().imRaum(R().zuPlan(x,[e.x,e.y]),r)),z=[s(n?.t),flaecheText(r.flaeche),s(n?.bb?.n)].filter(Boolean),xs=r.p.map(p=>p[0]),ys=r.p.map(p=>p[1]),bw=(Math.max(...xs)-Math.min(...xs))*k,bh=(Math.max(...ys)-Math.min(...ys))*k,hh=Math.min(h,bw/(Math.max(...z.map(t=>t.length))*.62),bh/(1.5*z.length+.3));if(hh<h*.42)continue;const b1=Math.max(...z.map(t=>t.length))*.56*hh,h1=z.length*1.35*hh,m=stempelort(r,P,b1,h1,da);da.kasten.push([m[0]-b1/2,m[1]-h1/2,m[0]+b1/2,m[1]+h1/2]);z.forEach((t,i)=>schreib(ctx,v,t,m[0],m[1]+(i-(z.length-1)/2)*hh*1.35,hh,tinte,i===0&&z.length>1?600:400,hof))}
  if(dach.length&&hh>.7){const eng={linien:da.linien.filter((_,i,l)=>i>=l.length-g.ketten.length),flaechen:[...da.flaechen,...l],kasten:da.kasten};for(const r of dach)dachangabe(ctx,r,P,{farbe:tinte,h:hh,ok:z0+g.hoehe,papier:v.papier,frei:q=>frei(q,eng)})}
  if(!v.nurLinien)for(const q of g.ketten)massReihe(ctx,q,P,{farbe:tinte,h:hh,f:Math.max(.35,Math.min(1,hh/2.2)),papier:v.papier});
  ctx.globalAlpha=1;
}
// Ein Teil für sich, während das Lasso ihn trägt
function einzeln(ctx,e,v,deck){ctx.globalAlpha=.8*deck;ctx.fillStyle=farbe('graphit');const p=[];if(e.pl){for(let i=0;i<e.pl.length;i+=2)p.push([e.pl[i],e.pl[i+1]]);ctx.globalAlpha=.2*deck}else if(e.ax){const [a,b,c,d]=e.ax,l=Math.hypot(c-a,d-b)||1,n=[-(d-b)/l*e.s/2,(c-a)/l*e.s/2];p.push([a+n[0],b+n[1]],[c+n[0],d+n[1]],[c-n[0],d-n[1]],[a-n[0],b-n[1]])}if(p.length){ctx.beginPath();weg(ctx,p);ctx.fill()}ctx.globalAlpha=1}
function male(ctx,e,v,deck){if(e.e==='haus')haus(ctx,e,v,deck);else if(e.ax||e.pl)einzeln(ctx,e,v,deck)}
window.TBA_SKIZZE_BAUTEILE=Object.freeze({lageplan,male,huellen,grundriss,gerechnet,ueberstand,massReihe,treppe,dachlinien,flaecheText,aussen,setzeTypen(l){typen=l||[]},geschosse,ROEMISCH,gestrichelt,aufrecht});
})();
