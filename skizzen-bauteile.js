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
function haus(ctx,e,v,deck){
  const b=e.w/2,h=e.v/2,d=e.d||0,c=Math.cos(d),q=Math.sin(d),X=e.x+b,Y=e.y+h,um=([x,y])=>[X+x*c-y*q,Y+x*q+y*c],ecken=[[-b,-h],[b,-h],[b,h],[-b,h]].map(um),dicht=(e.o??1)*deck,tinte=farbe(v.dunkel?'weiss':'tinte'),flach=!e.dach||e.dach==='flach';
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
function male(ctx,e,v,deck){if(e.e==='haus')haus(ctx,e,v,deck)}
window.TBA_SKIZZE_BAUTEILE=Object.freeze({lageplan,male,geschosse,ROEMISCH,gestrichelt,aufrecht});
})();
