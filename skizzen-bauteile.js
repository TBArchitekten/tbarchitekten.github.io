/* TBA Office · Skizzenbuch, Bauteile malen (23.12.2026, Claude): der Lageplan aus der Machbarkeit als ruhige Zeichnung unter der Skizze, und der
   Baukörper, wie er in einem Lageplan steht: weiß mit kräftigem Umriss, First und Graten, den Geschossen in römischen Ziffern und seinem Schatten.
   Alles ist gezeichnet, nichts ein Bild: Es bleibt scharf, wie weit man auch hineingeht, und druckt als Linie. Gerechnet wird in skizzen-raum.js,
   gemalt wird von skizzen-malen.js aus. window.TBA_SKIZZE_BAUTEILE. */
(()=>{
'use strict';
const M=()=>window.TBA_SKIZZE_MALEN,s=v=>v===undefined||v===null?'':String(v),farbe=n=>M().farbe(n);
const ROEMISCH=['','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX'],geschosse=e=>(ROEMISCH[e.g]||s(e.g))+(e.dach&&e.dach!=='flach'?'+D':'');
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
function haus(ctx,e,v,deck){
  const b=e.w/2,h=e.v/2,d=e.d||0,c=Math.cos(d),q=Math.sin(d),X=e.x+b,Y=e.y+h,um=([x,y])=>[X+x*c-y*q,Y+x*q+y*c],ecken=[[-b,-h],[b,-h],[b,h],[-b,h]].map(um),dicht=(e.o??1)*deck,tinte=farbe(v.dunkel?'weiss':'tinte'),flach=!e.dach||e.dach==='flach';
  if(v.huellen?.has(e.i)){ctx.globalAlpha=dicht;ctx.strokeStyle=farbe('grau3');ctx.lineWidth=.18;ctx.beginPath();gestrichelt(ctx,ecken,[1.6,1]);ctx.stroke();ctx.globalAlpha=1;return}
  // Schatten nach Nordosten, so lang, wie das Haus hoch ist
  const lang=Math.min(((e.g||1)*3+(flach?0:2))*.5*(v.massstab?1000/v.massstab:4),Math.min(e.w,e.v)*1.4);ctx.globalAlpha=.22*dicht;ctx.fillStyle=farbe(v.dunkel?'grau3':'tinte');ctx.beginPath();weg(ctx,huelle([...ecken,...ecken.map(p=>[p[0]+lang*.7,p[1]-lang*.7])]));ctx.fill();
  ctx.globalAlpha=dicht;ctx.fillStyle=v.papier;ctx.beginPath();weg(ctx,ecken);ctx.fill();
  const strich=(l,g)=>{ctx.lineWidth=g;ctx.beginPath();for(const [p,r] of l){const a=um(p),z=um(r);ctx.moveTo(a[0],a[1]);ctx.lineTo(z[0],z[1])}ctx.stroke()},klein=Math.min(e.w,e.v),umriss=Math.max(.3,Math.min(.55,klein*.02));
  ctx.strokeStyle=tinte;ctx.lineCap='butt';ctx.lineJoin='miter';
  if(flach){const r=Math.min(1,klein*.05);ctx.lineWidth=.13;ctx.beginPath();weg(ctx,[[-b+r,-h+r],[b-r,-h+r],[b-r,h-r],[-b+r,h-r]].map(um));ctx.stroke()}
  else{const l=e.first!=='b',halb=e.dach==='walm'?Math.max(0,l?b-h:h-b):l?b:h,f=l?[[-halb,0],[halb,0]]:[[0,-halb],[0,halb]];if(halb>0)strich([f],.2);if(e.dach==='walm')strich([[[-b,-h],f[0]],[l?[-b,h]:[b,-h],f[0]],[l?[b,-h]:[-b,h],f[1]],[[b,h],f[1]]],.2)}
  ctx.lineWidth=umriss;ctx.beginPath();weg(ctx,ecken);ctx.stroke();
  // Geschosse: beim geneigten Dach neben dem First, sonst in der Mitte
  const t=geschosse(e),quer=e.v>e.w*1.5,w=aufrecht(d+(quer?Math.PI/2:0)),B=quer?e.v:e.w,H=quer?e.w:e.v,g=Math.max(1.6,Math.min(14,H*(flach?.3:.24),B*.8/Math.max(1,t.length*.62))),laengs=flach?false:(e.first!=='b')!==quer;ctx.save();ctx.translate(X,Y);ctx.rotate(w);schreib(ctx,{...v},t,0,laengs?-H*.25:0,g,tinte,500,!flach&&!laengs);ctx.restore();ctx.globalAlpha=1;
}

// ---------- Der Grundriss: Wände, Öffnungen, Decken und Räume eines Blatts ----------
/* Wände gehen an Ecken und Stößen ineinander über; deshalb malt sie das Blatt auf einmal: erst die Umrisse als kräftige Linie, dann die Füllung
   darüber, dann verschwinden die Fugen. Aus der Nähe und in großem Maßstab zeigt jede Wand ihre Schichten. Räume rechnet skizzen-grundriss.js;
   gemerkt, solange sich keine Wand ändert. */
const R=()=>window.TBA_SKIZZE_RAUM,G=()=>window.TBA_SKIZZE_GRUNDRISS,A=()=>window.TBA_AUFBAUTEN_KERN,FREI={art:'frei',x:0,y:0,w:1000,v:1000,d:0,geo:[0,100,100,100,0],massstab:100},gemerkt=new Map();
let typen=[];
function gerechnet(d,blatt,aus=null){
  const x=R().grund(d)||FREI,w=R().waende(d,x,blatt).filter(q=>!aus?.has(q.i)),k=blatt+'|'+x.w+'|'+x.geo.join()+'|'+w.map(q=>[q.i,...q.a,...q.b,q.s].join()).join(';');let e=gemerkt.get(blatt);
  if(!e||e.k!==k){e={k,x,waende:w,umrisse:G().umrisse(w),raeume:w.length>2?G().raeume(w):{raeume:[],aussen:[]}};if(gemerkt.size>40)gemerkt.clear();gemerkt.set(blatt,e)}
  return {...e,x,oeffnungen:R().oeffnungen(d,x,blatt,w).filter(o=>!aus?.has(o.i)),decken:R().decken(d,x,blatt).filter(o=>!aus?.has(o.i))};
}
const flaecheText=n=>(n>=10?n.toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1}):n.toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2}))+' m²';
const TON={beton:'grau4',mauerwerk:'grau3',daemmung:'grau1',holz:'sand',luft:'',duenn:'grau2'};
// Welche Seite einer Wand außen liegt: 1 links, -1 rechts von a nach b
function aussen(w,raeume){const g=G(),u=g.richt(w.a,w.b),n=g.links(u),m=g.plus(w.a,u,g.abst(w.a,w.b)/2),drin=v=>raeume.some(r=>g.innen(g.plus(m,n,v*(w.s/2+.15)),r.p)),l=drin(1),r=drin(-1);return l&&!r?-1:!l&&r?1:-1}
function schichten(ctx,g,w,umriss,P,v,f){
  const t=A()?.finde(w.typ,typen);if(!t)return;const gg=G(),u=gg.richt(w.a,w.b),n=gg.links(u),au=aussen(w,g.raeume.raeume),l=gg.abst(w.a,w.b),summe=A().dicke(t)||1,von=gg.plus(w.a,u,-w.s*3),bis=gg.plus(w.a,u,l+w.s*3);let o=w.s/2;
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
function grundriss(ctx,d,blatt,v,deck,aus=null){
  const g=gerechnet(d,blatt,aus),x=g.x,P=p=>R().zuPapier(x,p),tinte=farbe(v.dunkel?'weiss':'tinte'),k=R().mmJeMeter(x),f=Math.max(.18,Math.min(1,k/10));if(!g.waende.length&&!g.decken.length)return;ctx.globalAlpha=deck;ctx.lineJoin='miter';ctx.lineCap='butt';
  // Decken liegen unter den Wänden: ihre Fläche ganz leicht, ihr Rand gestrichelt
  for(const q of g.decken){const p=q.p.map(P);if(!v.druck){ctx.globalAlpha=.1*deck;ctx.fillStyle=farbe('grau3');ctx.beginPath();weg(ctx,p);ctx.fill()}ctx.globalAlpha=deck;ctx.strokeStyle=tinte;ctx.lineWidth=.18*f;ctx.beginPath();gestrichelt(ctx,p,[2*f,1.2*f]);ctx.stroke()}
  // Gezogen werden nur die langen Kanten und freie Enden, mit Überstand: An der Gehrung stehen keine Spitzen.
  const l=g.umrisse.map(u=>u.p.map(P));ctx.strokeStyle=tinte;ctx.lineWidth=.9*f;ctx.lineCap='square';ctx.beginPath();for(const u of g.umrisse)for(const [a,b] of [[u.r0,u.r1],[u.l0,u.l1],...(u.frei[0]?[[u.r0,u.l0]]:[]),...(u.frei[1]?[[u.r1,u.l1]]:[])]){const p=P(a),q=P(b);ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1])}ctx.stroke();ctx.lineCap='butt';ctx.fillStyle=farbe(v.dunkel?'grau2':'graphit');ctx.beginPath();for(const p of l)weg(ctx,p);ctx.fill();
  // Schichten ab 1:50: am Bildschirm, wenn man nah genug ist, auf dem Papier nach dem Maßstab (v.druck: Millimeter Papier je Millimeter Skizze)
  if(v.druck?k*v.druck>=16:k*(v.z||4)>=80)g.waende.map((w,i)=>[w,i]).filter(([w])=>w.typ).sort((a,b)=>a[0].s-b[0].s).forEach(([w,i])=>schichten(ctx,g,w,l[i],P,v,f));
  const je=new Map(g.waende.map(w=>[w.i,w]));for(const o of g.oeffnungen)oeffnung(ctx,x,o,je.get(o.an),v,tinte,f);
  // Räume: Name und Fläche, wo Platz ist
  const h=Math.min(v.schrift||2.8,k*.28),namen=window.TBA_SKIZZE_KERN.reihe(d,blatt).filter(e=>e.a==='e'&&e.e==='raum'&&!aus?.has(e.i));
  for(const r of g.raeume.raeume){const n=namen.find(e=>innen(R().zuPlan(x,[e.x,e.y]),r.p)),z=[s(n?.t),flaecheText(r.flaeche),s(n?.bb?.n)].filter(Boolean),xs=r.p.map(p=>p[0]),ys=r.p.map(p=>p[1]),bw=(Math.max(...xs)-Math.min(...xs))*k,bh=(Math.max(...ys)-Math.min(...ys))*k,hh=Math.min(h,bw/(Math.max(...z.map(t=>t.length))*.62),bh/(1.5*z.length+.3));if(hh<h*.42)continue;const m=P(r.mitte);z.forEach((t,i)=>schreib(ctx,v,t,m[0],m[1]+(i-(z.length-1)/2)*hh*1.35,hh,tinte,i===0&&z.length>1?600:400,false))}
  ctx.globalAlpha=1;
}
// Ein Teil für sich, während das Lasso ihn trägt
function einzeln(ctx,e,v,deck){ctx.globalAlpha=.8*deck;ctx.fillStyle=farbe('graphit');const p=[];if(e.pl){for(let i=0;i<e.pl.length;i+=2)p.push([e.pl[i],e.pl[i+1]]);ctx.globalAlpha=.2*deck}else if(e.ax){const [a,b,c,d]=e.ax,l=Math.hypot(c-a,d-b)||1,n=[-(d-b)/l*e.s/2,(c-a)/l*e.s/2];p.push([a+n[0],b+n[1]],[c+n[0],d+n[1]],[c-n[0],d-n[1]],[a-n[0],b-n[1]])}if(p.length){ctx.beginPath();weg(ctx,p);ctx.fill()}ctx.globalAlpha=1}
function male(ctx,e,v,deck){if(e.e==='haus')haus(ctx,e,v,deck);else if(e.ax||e.pl)einzeln(ctx,e,v,deck)}
window.TBA_SKIZZE_BAUTEILE=Object.freeze({lageplan,male,huellen,grundriss,gerechnet,flaecheText,aussen,setzeTypen(l){typen=l||[]},geschosse,ROEMISCH,gestrichelt,aufrecht});
})();
