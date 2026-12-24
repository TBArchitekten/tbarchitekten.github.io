/* TBA Office · Skizzenbuch, das Malen (23.12.2026, Claude). Malt eine Skizze auf ein Canvas: Papier, Unterlagen, Blätter mit ihrem Schleier,
   Striche, Formen, Flächen, Texte und Marken. Dieselbe Hand für die Tafel, die Vorschau und das Bild zum Mitnehmen; das Rechnen steht in
   skizzen-kern.js, die Umrisse der Schablonen in skizzen-schablonen.js. window.TBA_SKIZZE_MALEN. */
(()=>{
'use strict';
const K=window.TBA_SKIZZE_KERN,S=()=>window.TBA_SKIZZE_SCHABLONEN;
const wurzel=()=>getComputedStyle(document.documentElement),token=new Map();
// Farben kommen aus shared/minds-design-tokens.css; gespeichert wird der Farbwert, damit eine Skizze überall gleich aussieht.
function farbe(name){if(/^#/.test(name||''))return name;if(!token.has(name)){const v=wurzel().getPropertyValue('--m-stift-'+name).trim()||wurzel().getPropertyValue('--m-papier-'+name).trim();if(!v)return '';token.set(name,v)}return token.get(name)}
// a und b als #rrggbb, t: Anteil von b. So passt der helle Hof einer Maßzahl auch auf Transparentpapier.
const gemischt=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(K.misch(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),t)).toString(16).padStart(2,'0')).join('');
const papierton=seite=>farbe(seite.ton||'weiss')||farbe('weiss'),dunkel=seite=>seite.ton==='schwarz';
const leinwand=(b,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(b));c.height=Math.max(1,Math.round(h));return c};
const SCHRIFT=()=>wurzel().getPropertyValue('--m-type-system').trim()||'system-ui,sans-serif';

// ---------- Korn des Bleistifts ----------
/* Graphit bleibt auf den Höhen des Papiers liegen. Ein Raster aus Zufall sagt je Punkt, ab welchem Druck er dunkel wird; höhere Stufen enthalten
   die niedrigeren, deshalb gibt es zwischen zwei Läufen keine Naht. Einmal gerechnet, je Farbe und Stufe eingefärbt. */
const STUFEN=8,KORN=256;let hoehe=null;const muster=new Map();
function korn(){
  if(hoehe)return hoehe;let z=20261223;const zufall=()=>{z=z+0x6D2B79F5|0;let t=Math.imul(z^z>>>15,1|z);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
  const n=KORN,lage=(m)=>{const g=Float32Array.from({length:m*m},zufall),o=new Float32Array(n*n),f=n/m,w=t=>t*t*(3-2*t);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const a=x/f,b=y/f,i=Math.floor(a),j=Math.floor(b),u=w(a-i),v=w(b-j),q=(p,r)=>g[(r%m)*m+p%m];o[y*n+x]=K.misch(K.misch(q(i,j),q(i+1,j),u),K.misch(q(i,j+1),q(i+1,j+1),u),v)}return o};
  const a=lage(128),b=lage(64),c=lage(32),h=new Float32Array(n*n);for(let i=0;i<h.length;i++)h[i]=.56*a[i]+.2*b[i]+.05*c[i]+.36*zufall();
  const s=Float32Array.from(h).sort(),rang=v=>{let l=0,r=s.length;while(l<r){const m=l+r>>1;if(s[m]<v)l=m+1;else r=m}return l/s.length};hoehe=h.map(rang);return hoehe;
}
function kornMuster(ctx,c,stufe){
  const k=c+stufe;if(ctx.kornMuster)return ctx.kornMuster(k,()=>kornBild(c,stufe));if(muster.has(k))return muster.get(k);if(muster.size>96)muster.clear();
  const m=ctx.createPattern(kornBild(c,stufe),'repeat');muster.set(k,m);return m;
}
function kornBild(c,stufe){
  const h=korn(),f=leinwand(KORN,KORN),g=f.getContext('2d'),d=g.createImageData(KORN,KORN),r=parseInt(c.slice(1,3),16),gr=parseInt(c.slice(3,5),16),b=parseInt(c.slice(5,7),16),t=.16+.86*stufe/STUFEN,grund=.05+.3*(stufe/STUFEN)**1.4;
  for(let i=0;i<h.length;i++){const a=grund+(1-grund)*K.klemme((t-h[i])*4.2+.1,0,1);d.data[i*4]=r;d.data[i*4+1]=gr;d.data[i*4+2]=b;d.data[i*4+3]=Math.round(255*a*(.5+.46*stufe/STUFEN))}
  g.putImageData(d,0,0);return f;
}
// Das Korn liegt fest auf dem Papier und bleibt am Bildschirm etwa gleich fein.
function kornLage(m,v){if(!m.setTransform)return m;const f=v.z*v.dpr,s=f/2**Math.round(Math.log2(f/6))/6;m.setTransform(new DOMMatrix([s/f,0,0,s/f,0,0]));return m}

// ---------- Pfade ----------
const ziel=p=>({m:(x,y)=>p.moveTo(x,y),l:(x,y)=>p.lineTo(x,y),q:(a,b,x,y)=>p.quadraticCurveTo(a,b,x,y),c:(a,b,c,d,x,y)=>p.bezierCurveTo(a,b,c,d,x,y),z:()=>p.closePath()});
const pfade=new WeakMap();
// Pfad: womit der Pfad gemerkt wird; die PDF-Ausgabe bringt ihren eigenen mit (ctx.Pfad).
function pfadAus(l,x,Pfad=Path2D){
  const W=K.werkzeug(x.w),o={art:W.gleich?'linie':W.korn?'korn':'flaeche'};
  if(W.gleich){o.pfad=new Pfad();K.linie(ziel(o.pfad),l)}
  else{const r=K.radien(l,x.w,x.g,{echt:!!x.e});if(W.korn)o.laeufe=K.laeufe(r,STUFEN).map(q=>{const p=new Pfad();K.umriss(ziel(p),q.punkte);return {stufe:q.stufe,pfad:p}});else{o.pfad=new Pfad();K.umriss(ziel(o.pfad),r)}}
  return o;
}
function pfadVon(x){const da=pfade.get(x);if(da&&da.p===x.p&&da.g===x.g&&da.m===x.m)return da;const o={...pfadAus(K.punkteVon(x),x),p:x.p,g:x.g,m:x.m};pfade.set(x,o);return o}
function eckPfad(x,Pfad=null){const da=Pfad?null:pfade.get(x);if(da&&da.p===x.p&&da.m===x.m)return da;const o={p:x.p,m:x.m,pfad:new (Pfad||Path2D)()},l=K.punkteVon(x);l.forEach((p,i)=>i?o.pfad.lineTo(p[0],p[1]):o.pfad.moveTo(p[0],p[1]));if(x.a==='f'||l.length>2&&K.abstand(l[0],l.at(-1))<1e-6)o.pfad.closePath();if(x.a==='f'){for(const q of K.loecherVon(x)){q.forEach((p,i)=>i?o.pfad.lineTo(p[0],p[1]):o.pfad.moveTo(p[0],p[1]));o.pfad.closePath()}if(x.q||x.t)o.mitte=K.mitteIn(l,K.loecherVon(x))}if(!Pfad)pfade.set(x,o);return o}

// ---------- Ein Strich ----------
function strich(ctx,x,v,deck=1,pfad=null){
  const W=K.werkzeug(x.w),p=pfad||(ctx.Pfad?pfadAus(K.punkteVon(x),x,ctx.Pfad):pfadVon(x)),c=farbe(x.c);ctx.globalAlpha=(x.o??W.deck??1)*deck;if(W.mal&&!v.dunkel)ctx.globalCompositeOperation='multiply';
  if(p.art==='linie'){ctx.strokeStyle=c;ctx.lineWidth=x.g;ctx.lineCap=ctx.lineJoin='round';ctx.stroke(p.pfad)}
  else if(p.art==='korn')for(const q of p.laeufe){ctx.fillStyle=kornLage(kornMuster(ctx,c,q.stufe),v);ctx.fill(q.pfad)}
  else{ctx.fillStyle=c;ctx.fill(p.pfad)}
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
}
const pfeilspitze=(ctx,a,b,g)=>{const w=Math.atan2(b[1]-a[1],b[0]-a[0]),l=Math.max(g*6,2.4);ctx.beginPath();ctx.moveTo(b[0],b[1]);ctx.lineTo(b[0]-l*Math.cos(w-.36),b[1]-l*Math.sin(w-.36));ctx.moveTo(b[0],b[1]);ctx.lineTo(b[0]-l*Math.cos(w+.36),b[1]-l*Math.sin(w+.36));ctx.stroke()};
function form(ctx,x,v,deck){
  const l=K.punkteVon(x),c=farbe(x.c);if(!l.length)return;ctx.globalAlpha=(x.o??1)*deck;ctx.strokeStyle=ctx.fillStyle=c;ctx.lineWidth=x.g;ctx.lineCap=ctx.lineJoin='round';
  if(x.form==='mass'){mass(ctx,l[0],l.at(-1),x.g,c,v);ctx.globalAlpha=1;return}
  ctx.stroke(eckPfad(x,ctx.Pfad).pfad);if(x.form==='pfeil')pfeilspitze(ctx,l.at(-2),l.at(-1),x.g);ctx.globalAlpha=1;
}
// Eine Maßlinie: Hilfslinien, Schrägstriche wie auf dem Plan, die Zahl über der Linie und nie auf dem Kopf
function mass(ctx,a,b,g,c,v){
  const w=Math.atan2(b[1]-a[1],b[0]-a[0]),n=[-Math.sin(w),Math.cos(w)],t=[Math.cos(w),Math.sin(w)],h=v.schrift||2.6;ctx.lineWidth=Math.min(g,.35);ctx.beginPath();ctx.moveTo(a[0]-t[0]*h*.5,a[1]-t[1]*h*.5);ctx.lineTo(b[0]+t[0]*h*.5,b[1]+t[1]*h*.5);
  for(const p of [a,b]){ctx.moveTo(p[0]+n[0]*h*.7,p[1]+n[1]*h*.7);ctx.lineTo(p[0]-n[0]*h*.7,p[1]-n[1]*h*.7)}ctx.stroke();
  ctx.lineWidth=Math.min(g,.35)*2.4;ctx.beginPath();for(const p of [a,b]){const x=(t[0]-n[0])*h*.32,y=(t[1]-n[1])*h*.32;ctx.moveTo(p[0]-x,p[1]-y);ctx.lineTo(p[0]+x,p[1]+y)}ctx.stroke();
  const text=v.massstab?K.meter(K.abstand(a,b),v.massstab):K.rund(K.abstand(a,b),0)+' mm auf dem Blatt';let r=w;if(r>Math.PI/2-.2)r-=Math.PI;else if(r<-Math.PI/2-.2)r+=Math.PI;
  ctx.save();ctx.translate((a[0]+b[0])/2,(a[1]+b[1])/2);ctx.rotate(r);ctx.font='500 '+h+'px '+SCHRIFT();ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.lineWidth=h*.34;ctx.lineJoin='round';ctx.strokeStyle=v.papier;ctx.strokeText(text,0,-h*.42);ctx.fillStyle=c;ctx.fillText(text,0,-h*.42);ctx.restore();
}
/* Schraffur einer Fläche: mu 's' eine Schar, 'x' zwei; ab: Abstand in mm, mw: Winkel in Grad. Die Linien laufen durch das ganze Blatt, deshalb stoßen
   Flächen nebeneinander ohne Versatz an. Wo sie am Bildschirm ineinanderliefen, steht der Ton, den sie ergeben. */
function schraffur(ctx,x,l,v,deck){
  const c=farbe(x.c),k=K.kasten(l,0),mx=(k[0]+k[2])/2,my=(k[1]+k[3])/2,r=Math.hypot(k[2]-k[0],k[3]-k[1])/2;let ab=Math.max(.05,x.ab||1.5);const g=x.g||.18;ctx.save();ctx.beginPath();for(const q of [l,...K.loecherVon(x)]){q.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath()}ctx.clip();
  if((ab*v.z<2.6||v.nurLinien)&&!ctx.Pfad){ctx.globalAlpha=Math.min(1,(x.mu==='x'?2:1)*g/ab)*(x.o??1)*deck;ctx.fillStyle=c;ctx.fillRect(k[0],k[1],k[2]-k[0],k[3]-k[1]);ctx.restore();return}
  while(2*r/ab>6000)ab*=2;ctx.globalAlpha=(x.o??1)*deck;ctx.strokeStyle=c;ctx.lineWidth=g;ctx.lineCap='butt';ctx.beginPath();
  for(const dazu of x.mu==='x'?[0,90]:[0]){const w=((x.mw??45)+dazu)*Math.PI/180,u=[Math.cos(w),-Math.sin(w)],n=[Math.sin(w),Math.cos(w)],m=mx*n[0]+my*n[1];for(let q=Math.ceil((m-r)/ab);q*ab<=m+r;q++){const h=q*ab-m,a=[mx+n[0]*h,my+n[1]*h];ctx.moveTo(a[0]-u[0]*r,a[1]-u[1]*r);ctx.lineTo(a[0]+u[0]*r,a[1]+u[1]*r)}}ctx.stroke();ctx.restore();
}
function gefuellt(ctx,x,v,deck){
  const e=eckPfad(x,ctx.Pfad),p=e.pfad,c=farbe(x.c),l=K.punkteVon(x);if(l.length<3)return;if(x.mu)schraffur(ctx,x,l,v,deck);else{ctx.globalAlpha=(x.o??.28)*deck;if(!v.dunkel)ctx.globalCompositeOperation='multiply';ctx.fillStyle=c;ctx.fill(p);ctx.globalCompositeOperation='source-over'}
  if(x.g&&!x.mu){ctx.globalAlpha=.9*deck;ctx.strokeStyle=c;ctx.lineWidth=x.g;ctx.lineJoin='round';ctx.stroke(p)}
  if((x.q&&v.massstab)||x.t){const h=v.schrift||2.6,s=e.mitte||K.schwerpunkt(l),t=[x.t,x.q&&v.massstab?K.quadrat(x.fl||K.flaeche(l),v.massstab):''].filter(Boolean);ctx.globalAlpha=deck;ctx.textAlign='center';ctx.textBaseline='middle';t.forEach((z,i)=>{ctx.font=(i===0&&t.length>1?'600 ':'500 ')+h+'px '+SCHRIFT();const y=s[1]+(i-(t.length-1)/2)*h*1.35;ctx.lineWidth=h*.34;ctx.strokeStyle=v.papier;ctx.lineJoin='round';ctx.strokeText(z,s[0],y);ctx.fillStyle=farbe(v.dunkel?'weiss':'tinte');ctx.fillText(z,s[0],y)})}
  ctx.globalAlpha=1;
}
function text(ctx,x,v,deck){ctx.globalAlpha=(x.o??1)*deck;ctx.fillStyle=farbe(x.c);ctx.font=(x.fett?'600 ':'400 ')+x.g+'px '+SCHRIFT();ctx.textAlign='left';ctx.textBaseline='alphabetic';K.textZeilen(x).forEach((z,i)=>ctx.fillText(z,x.x,x.y+x.g*(1.0+i*1.32)));ctx.globalAlpha=1}
function marke(ctx,x,v,deck){
  // Am Bildschirm immer gleich groß: Eine Marke zeigt auf eine Stelle, sie gehört nicht zur Zeichnung.
  const f=1/(v.markenZoom||v.z)*4.6,r=2.9*f;ctx.globalAlpha=deck;ctx.fillStyle=farbe(x.erledigt?'gruen':'rot');ctx.strokeStyle=farbe('weiss');ctx.lineWidth=.42*f;ctx.beginPath();ctx.moveTo(x.x,x.y);ctx.bezierCurveTo(x.x-.8*f,x.y-2*f,x.x-r,x.y-3.3*f,x.x-r,x.y-5.4*f);ctx.arc(x.x,x.y-5.4*f,r,Math.PI,0);ctx.bezierCurveTo(x.x+r,x.y-3.3*f,x.x+.8*f,x.y-2*f,x.x,x.y);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle=farbe('weiss');ctx.font='600 '+3.2*f+'px '+SCHRIFT();ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(K.s(x.nr||''),x.x,x.y-5.3*f);ctx.globalAlpha=1;
}
function schablone(ctx,x,v,deck){
  const f=S()?.form?.(x.k);if(!f)return;ctx.save();ctx.globalAlpha=(x.o??1)*deck;ctx.translate(x.x+x.w/2,x.y+x.v/2);ctx.rotate(x.d||0);ctx.scale(x.s?-1:1,1);ctx.translate(-x.w/2,-x.v/2);ctx.scale(x.w/f.w,x.v/f.h);
  ctx.strokeStyle=ctx.fillStyle=farbe(x.c);ctx.lineCap=ctx.lineJoin='round';const dick=(x.g||.25)*f.w/x.w;for(const t of f.teile){const p=ctx.Pfad?new ctx.Pfad(t.d):t.pfad||(t.pfad=new Path2D(t.d));if(t.deckt){ctx.save();ctx.fillStyle=v.papier;ctx.fill(p);ctx.restore()}if(t.voll)ctx.fill(p);else{ctx.lineWidth=dick*(t.fein?.6:1);ctx.stroke(p)}}ctx.restore();
}
// Eine Unterlage: das geladene Bild, sonst ein leerer Rahmen, bis es da ist
function unterlage(ctx,x,v,deck){
  const b=x.art==='lage'?null:v.bilder?.(x);ctx.save();ctx.translate(x.x+x.w/2,x.y+x.v/2);if(x.d)ctx.rotate(x.d);ctx.globalAlpha=(x.o??1)*deck;
  if(x.art==='lage'&&x.geo){ctx.globalAlpha=1;window.TBA_SKIZZE_BAUTEILE?.lageplan(ctx,x,v,deck)}
  else if(ctx.unterlage)ctx.unterlage(x);
  else if(b?.bild){ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality=v.schnell?'low':'high';if(x.plan&&!v.dunkel)ctx.globalCompositeOperation='multiply';ctx.drawImage(b.bild,-x.w/2,-x.v/2,x.w,x.v)
    // die scharfe Lupe über dem sichtbaren Teil eines Plans
    if(b.lupe){const l=b.lupe;if(ctx.globalCompositeOperation==='multiply'){ctx.save();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.fillStyle=v.papier;ctx.fillRect(l.x-x.w/2,l.y-x.v/2,l.w,l.h);ctx.restore()}ctx.drawImage(l.bild,l.x-x.w/2,l.y-x.v/2,l.w,l.h)}
    // Am Bildschirm sieht man, wo das Planblatt aufhört.
    if(x.plan&&v.blattrand){ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.strokeStyle=farbe('linie');ctx.lineWidth=1/v.z;ctx.strokeRect(-x.w/2,-x.v/2,x.w,x.v)}
  }else{ctx.globalAlpha=1;ctx.fillStyle=farbe('leer');ctx.fillRect(-x.w/2,-x.v/2,x.w,x.v);ctx.strokeStyle=farbe('linie');ctx.lineWidth=1/v.z;ctx.strokeRect(-x.w/2,-x.v/2,x.w,x.v);const h=13/v.z;ctx.fillStyle=farbe('graphit');ctx.font='500 '+h+'px '+SCHRIFT();ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(b?.fehler||'Wird geladen …',0,0,x.w*.92)}
  ctx.restore();
}

// ---------- Papier ----------
const WEITEN={punkte:5,karo:5,linien:8,milli:1,iso:5,flucht:0};
function papier(ctx,seite,v,feld){
  ctx.save();ctx.fillStyle=papierton(seite);ctx.fillRect(feld[0],feld[1],feld[2]-feld[0],feld[3]-feld[1]);
  const art=seite.papier||'blanko';if(art==='blanko'||v.ohneRaster){ctx.restore();return}
  const c=farbe(dunkel(seite)?'rasterhell':(seite.ton||'weiss')==='weiss'?'raster':'linie'),px=1/v.z;ctx.strokeStyle=ctx.fillStyle=c;ctx.lineWidth=px;
  if(art==='flucht'){flucht(ctx,seite,v,feld);ctx.restore();return}
  let w=seite.weite||WEITEN[art]||5;const eng=art==='milli'?5:art==='punkte'?9:7;let grob=w;while(grob*v.z<eng)grob*=art==='milli'?5:2;
  const x0=Math.floor(feld[0]/grob)*grob,y0=Math.floor(feld[1]/grob)*grob;
  if(art==='punkte'){const r=K.klemme(.28,1.0*px,1.7*px);ctx.beginPath();for(let y=y0;y<=feld[3];y+=grob)for(let x=x0;x<=feld[2];x+=grob){ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,7)}ctx.fill()}
  else if(art==='linien'){ctx.beginPath();for(let y=y0;y<=feld[3];y+=grob){ctx.moveTo(feld[0],y);ctx.lineTo(feld[2],y)}ctx.stroke()}
  else if(art==='iso'){ // Senkrechte und zwei Scharen unter 30°, die sich in denselben Punkten treffen
    const h=grob*Math.sqrt(3)/2,t=1/Math.sqrt(3);ctx.globalAlpha=.85;ctx.beginPath();for(let x=Math.floor(feld[0]/h)*h;x<=feld[2];x+=h){ctx.moveTo(x,feld[1]);ctx.lineTo(x,feld[3])}
    for(const s of [t,-t]){const a=Math.min(-s*feld[0],-s*feld[2]),b=Math.max(-s*feld[0],-s*feld[2]);for(let n=Math.floor((feld[1]+a)/grob);n<=Math.ceil((feld[3]+b)/grob);n++){ctx.moveTo(feld[0],s*feld[0]+n*grob);ctx.lineTo(feld[2],s*feld[2]+n*grob)}}ctx.stroke()}
  else{for(const [stufe,deck] of art==='milli'?[[grob,.55],[grob*5,.8],[grob*10,1]]:[[grob,1]]){if(stufe*v.z<eng)continue;ctx.globalAlpha=deck;ctx.beginPath();for(let x=Math.floor(feld[0]/stufe)*stufe;x<=feld[2];x+=stufe){ctx.moveTo(x,feld[1]);ctx.lineTo(x,feld[3])}for(let y=Math.floor(feld[1]/stufe)*stufe;y<=feld[3];y+=stufe){ctx.moveTo(feld[0],y);ctx.lineTo(feld[2],y)}ctx.stroke()}}
  ctx.restore();
}
// Fluchtpunkte: Horizont und Strahlen, für das Zeichnen in Perspektive (seite.flucht: [[x,y],…], einer oder zwei)
function flucht(ctx,seite,v,feld){
  const f=seite.flucht||[],px=1/v.z;if(!f.length)return;const lang=2*Math.hypot(feld[2]-feld[0],feld[3]-feld[1])+Math.max(...f.map(p=>Math.max(Math.abs(p[0]-feld[0]),Math.abs(p[0]-feld[2]),Math.abs(p[1]-feld[1]),Math.abs(p[1]-feld[3]))));
  ctx.globalAlpha=.75;ctx.beginPath();f.forEach((p,k)=>{const n=f.length>1?36:48;for(let i=0;i<n;i++){const w=i/n*2*Math.PI;ctx.moveTo(p[0],p[1]);ctx.lineTo(p[0]+Math.cos(w)*lang,p[1]+Math.sin(w)*lang)}});ctx.stroke();
  ctx.globalAlpha=1;ctx.lineWidth=1.6*px;ctx.strokeStyle=farbe('blau');ctx.beginPath();const a=f[0],b=f[1]||[a[0]+1,a[1]],m=(b[1]-a[1])/((b[0]-a[0])||1e-9);ctx.moveTo(feld[0],a[1]+(feld[0]-a[0])*m);ctx.lineTo(feld[2],a[1]+(feld[2]-a[0])*m);ctx.stroke();
}

// ---------- Alles ----------
/* v: {z,x,y (Blatt → Bild), dpr, breite, hoehe, bilder(x), nurBlatt, ohneRaster, ohnePapier, schnell}; feld: Ausschnitt auf dem Blatt */
function ding(ctx,x,v,deck){const a=x.a;if(a==='s')strich(ctx,x,v,deck);else if(a==='g')form(ctx,x,v,deck);else if(a==='f')gefuellt(ctx,x,v,deck);else if(a==='t')text(ctx,x,v,deck);else if(a==='u')unterlage(ctx,x,v,deck);else if(a==='k')schablone(ctx,x,v,deck);else if(a==='e')window.TBA_SKIZZE_BAUTEILE?.male(ctx,x,v,deck);else if(a==='m'&&!v.ohneMarken)marke(ctx,x,v,deck)}
const lage=(ctx,v)=>ctx.setTransform(v.z*v.dpr,0,0,v.z*v.dpr,v.x*v.dpr,v.y*v.dpr);
const ansicht=(d,v)=>({...v,massstab:d.seite.massstab||0,papier:papierton(d.seite),dunkel:dunkel(d.seite)});
/* Was von einem Blatt zu sehen ist. Geschosse über dem, an dem gezeichnet wird (v.geschoss), liegen beiseite; für die Ausgabe zählt nur eines
   (v.nurGeschoss). Blätter ohne Geschoss, wie der Lageplan, sind immer dabei. */
const verdeckt=(q,v={})=>q.da===0||Number.isInteger(q.ge)&&(v.nurGeschoss!==undefined?q.ge!==v.nurGeschoss:v.geschoss!==undefined&&q.ge>v.geschoss);
/* Ein Maler malt so lange, wie man ihn lässt: weiter(bis, menge) → true, wenn er fertig ist. So wartet der Stift auch bei tausend Strichen nicht. */
function maler(ctx,d,v0,feld,{reihe=K.reihe(d),kasten=K.ausmass,aus=null}={}){
  const v={...ansicht(d,v0),huellen:window.TBA_SKIZZE_BAUTEILE?.huellen(d,q=>!verdeckt(q,v0))},bl=new Map(d.blaetter.map(b=>[b.id,b])),lagen=[...d.blaetter],gebaut=new Set();let i=0,jetzt=-1,begonnen=false,fertig=false;
  const an=()=>{ctx.save();lage(ctx,v);ctx.beginPath();ctx.rect(feld[0],feld[1],feld[2]-feld[0],feld[3]-feld[1]);ctx.clip()};
  // Ein Transparentpapier legt seinen Schleier über alles, was darunter liegt.
  const dran=n=>{while(jetzt<n){const q=lagen[++jetzt];if(!verdeckt(q,v)&&q.schleier&&!v.ohnePapier&&!v.ohneSchleier){const ton=farbe(q.schleierton||'pauspapier');v.papier=gemischt(v.papier,ton,q.schleier);ctx.globalAlpha=q.schleier;ctx.fillStyle=ton;ctx.fillRect(feld[0],feld[1],feld[2]-feld[0],feld[3]-feld[1]);ctx.globalAlpha=1}}};
  return {weiter(bis=Infinity,menge=Infinity){
    if(fertig)return true;an();if(!begonnen){begonnen=true;if(!v.ohnePapier)papier(ctx,d.seite,v,feld)}
    let n=0;for(;i<reihe.length;){
      if(n>=menge||bis!==Infinity&&n%8===7&&performance.now()>bis){ctx.restore();return false}
      const x=reihe[i++],b=bl.get(x.b)||lagen[0],k=lagen.indexOf(b);if(k>jetzt)dran(k);
      // Wände, Fenster und Türen eines Blatts gehen ineinander über und kommen zusammen.
      if(x.a==='e'&&x.e!=='haus'){if(!verdeckt(b,v)&&!v.ohneBauteile&&!gebaut.has(b.id)){gebaut.add(b.id);window.TBA_SKIZZE_BAUTEILE?.grundriss(ctx,d,b.id,v,b.deck??1,aus);n+=8}continue}
      if(verdeckt(b,v)||aus?.has(x.i)||v.ohneUnterlagen&&x.a==='u'||v.ohneBauteile&&x.a==='e'||v.ohneHaeuser&&x.e==='haus'||!K.schneidet(kasten(x),feld))continue;ding(ctx,x,v,b.deck??1);n++;
    }
    dran(lagen.length-1);ctx.restore();fertig=true;return true;
  }};
}
const alles=(ctx,d,v,feld,o)=>{maler(ctx,d,v,feld,o).weiter()};
// Ein Bild der ganzen Skizze (oder eines Ausschnitts), höchstens lang Bildpunkte; rand in mm; nur: allein dieses Blatt
function bild(d,{lang=1600,rand=6,feld=null,bilder=null,mindest=null,nur=null,...mehr}={}){
  let k=feld||K.inhalt(d);if(K.istLeer(k))k=[0,0,200,150];else if(!feld)k=K.weiter(k,rand);
  if(mindest){const [b,h]=mindest,w=k[2]-k[0],l=k[3]-k[1],f=Math.max(w/b,l/h);k=[(k[0]+k[2])/2-b*f/2,(k[1]+k[3])/2-h*f/2,(k[0]+k[2])/2+b*f/2,(k[1]+k[3])/2+h*f/2]}
  const w=k[2]-k[0],h=k[3]-k[1],z=lang/Math.max(w,h),c=leinwand(w*z,h*z),ctx=c.getContext('2d');alles(ctx,d,{z,x:-k[0]*z,y:-k[1]*z,dpr:1,bilder,markenZoom:lang/420,...(nur?{ohneSchleier:true}:{}),...mehr},k,nur?{reihe:K.reihe(d,nur)}:{});return {bild:c,feld:k,z};
}
window.TBA_SKIZZE_MALEN=Object.freeze({verdeckt,pfadAus,farbe,papierton,dunkel,leinwand,strich,ding,maler,alles,bild,lage,ansicht,papier,kornLage,kornMuster,pfadVon,ziel,SCHRIFT,mass,STUFEN,neuFarben:()=>token.clear()});
})();
