/* TBA Office · Machbarkeit (22.12.2026, Claude; Edgar Martínez: «que todo lo hagamos nosotros … con el estilo y diseño que ya
   tenemos en Office»). Rechnen ohne DOM und ohne Netz: Grundstück und Baufenster in Metern, Häuser als einfache Baukörper mit
   Dach, Flächen je Ebene, GRZ und GFZ, Abstandsflächen nach Landesrecht, Sonne, Blick, Verbauung, und die Suche nach Varianten,
   geordnet nach dem, was der Architektur wichtig ist. Es rechnet nur mit Werten, die jemand bestätigt hat.
   Maße in Metern, Höhen in m ü. NN, x nach rechts, y nach oben, Winkel in Grad; Himmelsrichtungen von Norden im Uhrzeigersinn.
   Im Browser window.TBA_MACHBARKEIT, in Node module.exports (Tests). */
(function(root){
'use strict';
const s=v=>v===null||v===undefined?'':String(v),RAD=Math.PI/180,EPS=1e-6,z=v=>{const n=typeof v==='number'?v:parseFloat(s(v).replace(/\s|m²|m$/g,'').replace(/\.(?=\d{3}(\D|$))/g,'').replace(',','.'));return Number.isFinite(n)?n:null};
const rund=(n,s=1)=>Math.round(n/s)*s,klemme=(n,a,b)=>Math.max(a,Math.min(b,n));

// ---------- Geometrie ----------
const vz=p=>{let a=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];a+=p[i][0]*q[1]-q[0]*p[i][1]}return a/2};
const flaeche=p=>Math.abs(vz(p));
const linksherum=p=>vz(p)<0?[...p].reverse():p;
function mitte(p){const a=vz(p);if(Math.abs(a)<EPS)return p.reduce((m,q)=>[m[0]+q[0]/p.length,m[1]+q[1]/p.length],[0,0]);let x=0,y=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length],k=p[i][0]*q[1]-q[0]*p[i][1];x+=(p[i][0]+q[0])*k;y+=(p[i][1]+q[1])*k}return [x/(6*a),y/(6*a)]}
function abstand(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,t=l?klemme(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l,0,1):0;return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)}
const amRand=(p,poly)=>Math.min(...poly.map((a,i)=>abstand(p,a,poly[(i+1)%poly.length])));
function innen(p,poly,tol=.02){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [x1,y1]=poly[i],[x2,y2]=poly[j];if((y1>p[1])!==(y2>p[1])&&p[0]<(x2-x1)*(p[1]-y1)/(y2-y1)+x1)c=!c}return c||amRand(p,poly)<=tol}
function kreuzt(a,b,c,d){const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]),e=1e-4;const u=o(a,b,c),v=o(a,b,d),w=o(c,d,a),x=o(c,d,b);return (u>e&&v<-e||u<-e&&v>e)&&(w>e&&x<-e||w<-e&&x>e)}
// Liegt das eine Vieleck ganz im anderen? Ecken und Seitenmitten innen, keine Seite kreuzt.
function liegtIn(p,aussen,tol=.05){for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];if(!innen(p[i],aussen,tol)||!innen([(p[i][0]+q[0])/2,(p[i][1]+q[1])/2],aussen,tol))return false}return !p.some((a,i)=>aussen.some((c,j)=>{const b=p[(i+1)%p.length],d=aussen[(j+1)%aussen.length];return kreuzt(a,b,c,d)&&Math.min(amRand(a,aussen),amRand(b,aussen))>tol}))}
// Schnitt mit einem konvexen Vieleck (Sutherland–Hodgman).
function schneide(p,konvex){let aus=p;const k=linksherum(konvex);for(let i=0;i<k.length&&aus.length;i++){const a=k[i],b=k[(i+1)%k.length],seite=q=>(b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]),ein=aus;aus=[];for(let j=0;j<ein.length;j++){const c=ein[j],d=ein[(j+1)%ein.length],u=seite(c),v=seite(d);if(u>=0)aus.push(c);if(u>=0!==v>=0){const t=u/(u-v);aus.push([c[0]+t*(d[0]-c[0]),c[1]+t*(d[1]-c[1])])}}}return aus.length>2?aus:[]}
// Eine Fläche entlang der Linie a–b in zwei Teile schneiden; null, wenn die Linie sie nicht trifft.
function teile(p,a,b){
  const s=q=>(b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]),seite=v=>{const o=[];for(let i=0;i<p.length;i++){const u=p[i],w=p[(i+1)%p.length],su=s(u)*v,sw=s(w)*v;if(su>=0)o.push(u);if(su>0&&sw<0||su<0&&sw>0){const t=su/(su-sw);o.push([u[0]+(w[0]-u[0])*t,u[1]+(w[1]-u[1])*t])}}return o.filter((q,i)=>{const r=o[(i+1)%o.length];return Math.hypot(q[0]-r[0],q[1]-r[1])>.005})};
  const x=seite(1),y=seite(-1);return x.length>2&&y.length>2&&flaeche(x)>.5&&flaeche(y)>.5?[x,y]:null;
}
const gemeinsam=(p,konvex)=>{const q=schneide(p,konvex);return q.length?flaeche(q):0};
// Ein Vieleck in Dreiecke, Ohr für Ohr; auch mit einspringenden Ecken, wie echte Flurstücke sie haben.
function dreiecke(p){
  const q=linksherum(p).filter((a,i,l)=>{const b=l[(i+1)%l.length];return Math.hypot(a[0]-b[0],a[1]-b[1])>1e-6}),out=[],kreuz=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  while(q.length>3){let ok=false;for(let i=0;i<q.length&&!ok;i++){const a=q[(i+q.length-1)%q.length],b=q[i],c=q[(i+1)%q.length],f=kreuz(a,b,c);if(f<-1e-9)continue;if(f>1e-9){if(q.some(d=>d!==a&&d!==b&&d!==c&&kreuz(a,b,d)>1e-9&&kreuz(b,c,d)>1e-9&&kreuz(c,a,d)>1e-9))continue;out.push([a,b,c])}q.splice(i,1);ok=true}if(!ok)break}
  if(q.length===3)out.push(q);return out;
}
// Die gemeinsame Fläche zweier Vielecke, wie krumm sie auch sind.
const ueberlapp=(p,q)=>dreiecke(q).reduce((a,t)=>{const x=schneide(p,t);return a+(x.length?flaeche(x):0)},0);
const drehe=(p,w,m=[0,0])=>{const c=Math.cos(w*RAD),si=Math.sin(w*RAD);return p.map(([x,y])=>[m[0]+(x-m[0])*c-(y-m[1])*si,m[1]+(x-m[0])*si+(y-m[1])*c])};
// Rechteck um einen Mittelpunkt: l entlang der eigenen x-Achse, b quer dazu. Ecken gegen den Uhrzeigersinn, Seite 0 unten (−b), 1 rechts (+l), 2 oben, 3 links.
const rechteck=({x,y,l,b,dreh=0})=>drehe([[x-l/2,y-b/2],[x+l/2,y-b/2],[x+l/2,y+b/2],[x-l/2,y+b/2]],dreh,[x,y]);
const wandAus=(e,i)=>{const a=e[i],b=e[(i+1)%e.length],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return {a,b,l,n:[(b[1]-a[1])/l,-(b[0]-a[0])/l]}};   // Normale nach außen
// Das Rechteck, das ein Vieleck nahezu ausfüllt (Baufenster sind meist Rechtecke): über die Richtung der längsten Seite.
function alsRechteck(p){
  let i=0,m=0;p.forEach((a,j)=>{const b=p[(j+1)%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>m){m=l;i=j}});
  const a=p[i],b=p[(i+1)%p.length],w=Math.atan2(b[1]-a[1],b[0]-a[0])/RAD,q=drehe(p,-w),xs=q.map(c=>c[0]),ys=q.map(c=>c[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),c=drehe([[(x0+x1)/2,(y0+y1)/2]],w)[0];
  return {x:c[0],y:c[1],l:x1-x0,b:y1-y0,dreh:((w%180)+180)%180>90?(((w%180)+180)%180)-180:((w%180)+180)%180,voll:flaeche(p)/((x1-x0)*(y1-y0))};
}

/* Das Gelände aus Höhenpunkten: eine Ebene, die am besten passt (ein Punkt: eben; zwei: Gefälle zwischen ihnen). Für die
   Wandhöhe zählt das Mittel an den Ecken des Hauses, bei einer Ebene also die Höhe in seiner Mitte. */
function gelaendeAus(punkte,ersatz=0){
  const l=(punkte||[]).filter(p=>[p.x,p.y,p.z].every(Number.isFinite));if(!l.length)return {a:ersatz,b:0,c:0,n:0};
  const n=l.length,mx=l.reduce((s0,p)=>s0+p.x,0)/n,my=l.reduce((s0,p)=>s0+p.y,0)/n,mz=l.reduce((s0,p)=>s0+p.z,0)/n;let xx=0,xy=0,yy=0,xz=0,yz=0;
  for(const p of l){const x=p.x-mx,y=p.y-my,h=p.z-mz;xx+=x*x;xy+=x*y;yy+=y*y;xz+=x*h;yz+=y*h}
  const det=xx*yy-xy*xy;let b=0,c=0;if(n>2&&det>1e-3*(xx+yy)*(xx+yy)/100){b=(xz*yy-yz*xy)/det;c=(yz*xx-xz*xy)/det}else if(n>1&&xx+yy>EPS){b=xz/(xx+yy);c=yz/(xx+yy)}
  return {a:mz-b*mx-c*my,b,c,n};
}
// Das Gelände: das amtliche Raster, wo es eins gibt (r: {x0,y0,s,nx,ny,h0,z in cm}), sonst die Ebene durch die Höhenpunkte.
const gelaendeAn=(g,x,y)=>g.r?rasterAn(g.r,x,y):g.a+g.b*x+g.c*y;
function rasterAn(r,x,y){const u=klemme((x-r.x0)/r.s,0,r.nx-1.001),v=klemme((y-r.y0)/r.s,0,r.ny-1.001),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,z=(p,q)=>r.z[q*r.nx+p];return r.h0+((z(i,j)*(1-a)+z(i+1,j)*a)*(1-b)+(z(i,j+1)*(1-a)+z(i+1,j+1)*a)*b)/100}
// Eine Fläche nach innen versetzt: das Baufenster, wenn kein Bebauungsplan eines nennt. Nur für einfache, nach außen gewölbte Grundstücke.
function einruecken(p,d){
  const k=linksherum(p),n=k.length;for(let i=0;i<n;i++){const a=k[i],b=k[(i+1)%n],c=k[(i+2)%n];if((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0])<-.5)return null}
  let q=k;for(let i=0;i<n&&q.length;i++){const w=wandAus(k,i),t=i=>[w.a[0]-w.n[0]*d+(w.b[0]-w.a[0])/w.l*i,w.a[1]-w.n[1]*d+(w.b[1]-w.a[1])/w.l*i],r=[(w.b[0]-w.a[0])/w.l,(w.b[1]-w.a[1])/w.l],u=t(-999),v=t(999);q=schneide(q,[u,v,[v[0]-w.n[0]*2000,v[1]-w.n[1]*2000],[u[0]-w.n[0]*2000,u[1]-w.n[1]*2000]])}
  return q.length>2&&flaeche(q)>4?q:null;
}

// ---------- Landesrecht (gelesen am 22.12.2026) ----------
const LAND=Object.freeze({
  BW:{name:'Baden-Württemberg',quelle:'§ 5 LBO Baden-Württemberg, Fassung 16.03.2026',faktor:.4,faktorNutzung:{MK:.2,MD:.2,MDW:.2,MU:.2,WB:.2,GE:.125,GI:.125,SO:.125},min:2.5,schmal:{breite:5,min:2},dach:w=>w>70?1:w>45?.25:0,giebel:()=>.25,voll:{anteil:.75,keller:1.4}},
  BY:{name:'Bayern',quelle:'Art. 6 BayBO, geltend ab 01.05.2026',faktor:.4,faktorNutzung:{GE:.2,GI:.2},min:3,dach:w=>w>70?1:1/3,giebel:w=>w>70?1:1/3,voll:{anteil:2/3,keller:1.2},grossstadt:{faktor:1,min:3,hinweis:'In Gemeinden über 250.000 Einwohnern gilt 1 H, wo Gebäude der Klassen 1 bis 3 die Umgebung prägen (Art. 6 Abs. 5a).'}},
  andere:{name:'anderes Bundesland',quelle:'Musterbauordnung; die Bauordnung des Landes prüfen',faktor:.4,faktorNutzung:{GE:.2,GI:.2},min:3,dach:w=>w>70?1:w>45?1/3:0,giebel:()=>1/3,voll:{anteil:2/3,keller:1.4}}
});
const WINKEL=75;   // Wände, die steiler zueinander stehen, dürfen sich überdecken

// ---------- Baukörper ----------
/* haus: {id,name,bf,x,y,l,b,dreh,eg,gelaende,hoehe,gg:true|false,dach:{form:'sattel'|'walm'|'flach',neigung,first:'l'|'b'},traufe,
   anbau:{seite,l,t,geschosse}|null}. first 'l' heißt: der First läuft in Richtung l. */
const spanne=h=>h.dach.form==='flach'?0:h.dach.first==='l'?h.b:h.l;
const steigung=h=>h.dach.form==='flach'?0:spanne(h)/2*Math.tan(h.dach.neigung*RAD);
const first=h=>h.traufe+steigung(h);
const istGiebel=(h,i)=>h.dach.form==='sattel'&&(h.dach.first==='l'?i%2===1:i%2===0);
const ecken=h=>rechteck(h);
const unten=h=>h.gg?h.eg-h.hoehe:h.eg;
const ebenenName=['Gartengeschoss','EG','1. OG','2. OG','3. OG','4. OG','5. OG'];
// Breite im Dachraum, in der über dem Boden noch die lichte Höhe steht.
const dachBreite=(h,ueber,licht)=>{const w=spanne(h),fehlt=licht-ueber;return fehlt<=0?w:klemme(w-2*fehlt/Math.tan(h.dach.neigung*RAD),0,w)};
/* Flächen je Ebene (BGF, wo die lichte Höhe steht) und welche Ebenen Vollgeschosse sind. */
function ebenen(h,{licht=2.3,land='BW'}={}){
  const out=[],grund=h.l*h.b,V=LAND[land]?.voll||LAND.andere.voll,oben=first(h);
  for(let i=h.gg?-1:0;i<20;i++){
    const boden=h.eg+i*h.hoehe,ueber=h.traufe-boden;if(oben-boden<licht-EPS&&i>=0)break;if(h.dach.form==='flach'&&ueber<licht-EPS)break;
    let f=grund;
    if(ueber<licht-EPS){const w=dachBreite(h,ueber,licht),q=h.dach.first==='l'?h.l:h.b;f=h.dach.form==='walm'?w*Math.max(0,q-(spanne(h)-w)):w*q}
    if(f<grund*.03)break;
    const an=h.anbau&&i-(h.gg?-1:0)<h.anbau.geschosse?h.anbau.l*h.anbau.t:0,decke=Math.min(boden+h.hoehe,oben),darunter=out.length?out.at(-1).haupt:grund;
    // Vollgeschoss: genug Höhe über genug Fläche; ein Geschoss am Hang nur, wenn seine Decke weit genug über dem Gelände liegt.
    out.push({ebene:i,name:ebenenName[i+1]||i+'. OG',boden,flaeche:f+an,haupt:f,voll:(f>=darunter*V.anteil-EPS||f>=grund*V.anteil-EPS)&&(boden>=h.gelaende-.5||decke-h.gelaende>V.keller)});
  }
  if(h.dach.form!=='flach'&&out.length>1&&out.at(-1).haupt<grund*.999&&out.at(-1).boden>=h.traufe-.6*h.hoehe)out.at(-1).name='Dachgeschoss';
  return out;
}
const bgf=(h,o)=>ebenen(h,o).reduce((a,e)=>a+e.flaeche,0);
const grundflaeche=h=>h.l*h.b+(h.anbau?h.anbau.l*h.anbau.t:0);
function rauminhalt(h){const g=h.l*h.b,k=g*(h.traufe-unten(h)),d=steigung(h),sp=spanne(h),q=h.dach.first==='l'?h.l:h.b,dach=h.dach.form==='sattel'?sp*q*d/2:h.dach.form==='walm'?d*(sp*(q-sp)/2+sp*sp/3):0;return k+dach+(h.anbau?h.anbau.l*h.anbau.t*h.anbau.geschosse*h.hoehe:0)}
function huelle(h){const g=h.l*h.b,w=2*(h.l+h.b)*(h.traufe-unten(h)),sp=spanne(h),d=steigung(h),dach=h.dach.form==='flach'?g:g/Math.cos(h.dach.neigung*RAD)+(h.dach.form==='sattel'?sp*d:0);return g+w+dach+(h.anbau?(h.anbau.l+2*h.anbau.t)*h.anbau.geschosse*h.hoehe+h.anbau.l*h.anbau.t:0)}
// Der Anbau als eigenes Rechteck, mittig vor einer Wand (Seite 0 bis 3).
function anbauEcken(h){
  if(!h.anbau)return null;const e=ecken(h),w=wandAus(e,h.anbau.seite),m=[(w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2],r=[(w.b[0]-w.a[0])/w.l,(w.b[1]-w.a[1])/w.l],k=h.anbau.l/2,t=h.anbau.t;
  return [[m[0]-r[0]*k,m[1]-r[1]*k],[m[0]+r[0]*k,m[1]+r[1]*k],[m[0]+r[0]*k+w.n[0]*t,m[1]+r[1]*k+w.n[1]*t],[m[0]-r[0]*k+w.n[0]*t,m[1]-r[1]*k+w.n[1]*t]];
}

// ---------- Abstandsflächen ----------
const faktor=(land,nutzung,gross)=>{const L=LAND[land]||LAND.andere;return gross&&L.grossstadt&&!['GE','GI','MK','MU'].includes(nutzung)?L.grossstadt.faktor:L.faktorNutzung[nutzung]??L.faktor};
// Wandhöhe H einer Seite: bis zur Dachhaut, dazu der Anteil von Dach oder Giebel nach Landesrecht.
function wandhoehe(h,i,{land='BW'}={}){const L=LAND[land]||LAND.andere,d=steigung(h),w=h.dach.neigung;return Math.max(0,h.traufe-h.gelaende)+(h.dach.form==='flach'?0:d*(istGiebel(h,i)?L.giebel(w):L.dach(w)))}
function tiefe(H,breite,{land='BW',nutzung='',gross=false}={}){const L=LAND[land]||LAND.andere;return Math.max(L.schmal&&breite<=L.schmal.breite?L.schmal.min:L.min,faktor(land,nutzung,gross)*H)}
/* Alle Abstandsflächen eines Hauses als Rechtecke vor seinen Wänden; der Anbau hat eigene. */
function abstandsflaechen(h,r={}){
  const e=ecken(h),out=[],streifen=(w,H,seite,teil)=>{const t=tiefe(H,w.l,r);out.push({seite,teil,H,tiefe:t,n:w.n,wand:[w.a,w.b],p:[w.a,w.b,[w.b[0]+w.n[0]*t,w.b[1]+w.n[1]*t],[w.a[0]+w.n[0]*t,w.a[1]+w.n[1]*t]]})};
  for(let i=0;i<4;i++)streifen(wandAus(e,i),wandhoehe(h,i,r),i,'haus');
  const an=anbauEcken(h);if(an){const H=Math.max(0,unten(h)+h.anbau.geschosse*h.hoehe-h.gelaende);for(let i=1;i<4;i++)streifen(wandAus(an,i),H,i,'anbau')}
  return out;
}
// Überdecken sich die Abstandsflächen zweier Häuser? Wände, die mehr als 75° zueinander stehen, zählen nicht.
function ueberdeckung(a,b){let f=0;for(const p of a)for(const q of b){const w=Math.acos(klemme(Math.abs(p.n[0]*q.n[0]+p.n[1]*q.n[1]),0,1))/RAD;if(w<=WINKEL)f+=gemeinsam(p.p,q.p)}return f}
/* Liegt eine Abstandsfläche auf dem eigenen Grundstück? Auf öffentlichen Flächen reicht sie bis zu deren Mitte. */
function aufGrundstueck(p,grund,oeffentlich=[],tol=.05){
  const punkte=[];for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];for(const t of [0,.25,.5,.75])punkte.push([p[i][0]+t*(q[0]-p[i][0]),p[i][1]+t*(q[1]-p[i][1])])}
  let fehlt=0;
  for(const c of punkte){
    if(grund.some(g=>innen(c,g,tol)))continue;const hier=Math.min(...grund.map(g=>amRand(c,g))),o=oeffentlich.find(o=>innen(c,o,tol));
    if(!o){fehlt=Math.max(fehlt,hier);continue}
    const drueben=Math.min(...o.map((a,i)=>{const b=o[(i+1)%o.length],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];return grund.some(g=>amRand(m,g)<.5)?Infinity:abstand(c,a,b)}));
    if(hier>drueben+tol)fehlt=Math.max(fehlt,(hier-drueben)/2);
  }
  return fehlt;
}

// Jedes Flurstück steht für sich, solange es keine Baulast zusammenfasst: Abstandsflächen, GRZ und GFZ gelten je Grundstück.
function grundVon(h,feld){const g=feld.grundstuecke||[];if(feld.zusammen||g.length<2)return g;const eigen=g.filter(p=>innen([h.x,h.y],p));return eigen.length?eigen:g}

// ---------- Sonne ----------
// Sonnenstand nach der Näherung der NOAA; Zeit als Ortssonnenzeit, damit niemand Zeitzonen eintragen muss.
function sonne(tagImJahr,stunde,breite){const g=2*Math.PI/365*(tagImJahr-1+(stunde-12)/24),d=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g),t=(stunde-12)*15*RAD,b=breite*RAD,h=Math.asin(Math.sin(b)*Math.sin(d)+Math.cos(b)*Math.cos(d)*Math.cos(t));let a=Math.atan2(Math.sin(t),Math.cos(t)*Math.sin(b)-Math.tan(d)*Math.cos(b))/RAD+180;return {hoehe:h/RAD,richtung:((a%360)+360)%360}}
const TAGE=Object.freeze({maerz:80,juni:172,dezember:355});
// Himmelsrichtung ↔ Vektor im Plan. nord: so viele Grad ist Norden gegen «oben» im Uhrzeigersinn gedreht.
const richtung=(azimut,nord=0)=>{const w=(azimut+nord)*RAD;return [Math.sin(w),Math.cos(w)]};
const azimut=(v,nord=0)=>(((Math.atan2(v[0],v[1])/RAD-nord)%360)+360)%360;
const RICHTUNG=['Norden','Nordosten','Osten','Südosten','Süden','Südwesten','Westen','Nordwesten'];
const richtungsName=a=>RICHTUNG[Math.round((((a%360)+360)%360)/45)%8];
/* Was einem Strahl im Weg steht: Baukörper als Prismen bis zur Dachhaut. Rückgabe: wahr, wenn frei. */
function koerper(h){const e=ecken(h),an=anbauEcken(h);return [{p:e,h},...(an?[{p:an,oben:unten(h)+h.anbau.geschosse*h.hoehe}]:[])]}
function hoeheAn(k,x,y){
  if(!k.h)return k.oben;const h=k.h;if(h.dach.form==='flach')return h.traufe;
  const q=drehe([[x,y]],-h.dreh,[h.x,h.y])[0],u=h.dach.first==='l'?Math.abs(q[1]-h.y):Math.abs(q[0]-h.x),half=spanne(h)/2;let a=(half-u)*Math.tan(h.dach.neigung*RAD);
  if(h.dach.form==='walm'){const v=h.dach.first==='l'?h.l/2-Math.abs(q[0]-h.x):h.b/2-Math.abs(q[1]-h.y);a=Math.min(a,v*Math.tan(h.dach.neigung*RAD))}
  return h.traufe+Math.max(0,a);
}
function frei(punkt,hoehe,dir,steig,koerperListe,weit=90,schritt=1){
  const m=koerperListe.filter(k=>{const c=mitte(k.p),r=Math.max(...k.p.map(q=>Math.hypot(q[0]-c[0],q[1]-c[1]))),dx=c[0]-punkt[0],dy=c[1]-punkt[1],t=dx*dir[0]+dy*dir[1];return t>-r&&t<weit+r&&Math.abs(dx*dir[1]-dy*dir[0])<=r});
  if(!m.length)return true;
  for(let t=.4;t<=weit;t+=schritt){const x=punkt[0]+dir[0]*t,y=punkt[1]+dir[1]*t,zz=hoehe+t*steig;for(const k of m)if(innen([x,y],k.p,0)&&zz<hoeheAn(k,x,y)-.05)return false;if(steig>0&&zz>hoehe+45)break}
  return true;
}
/* Sonnenstunden an einem Punkt vor einer Wand (Normale n) an einem Tag, alle 20 Minuten. Sonne unter 7° Höhe und Sonne, die
   flacher als 10° an der Wand entlangstreift, zählt nicht; an einer eigenen Studie des Büros abgeglichen, auf rund eine halbe Stunde genau. */
function sonnenstunden(punkt,hoehe,n,tag,koerperListe,{breite=48,nord=0,unter=7}={}){
  let k=0;for(let st=4;st<=20;st+=1/3){const o=sonne(tag,st,breite);if(o.hoehe<unter)continue;const d=richtung(o.richtung,nord);if(d[0]*n[0]+d[1]*n[1]<=.174)continue;if(frei(punkt,hoehe,d,Math.tan(o.hoehe*RAD),koerperListe))k++}
  return k/3;
}

// ---------- Prüfen ----------
/* regeln: nur Bestätigtes. {land,nutzung,gross,grz,gfz,vollgeschosse,dachform:[…],neigung:{min,max},breite,nord,blick (Azimut) oder null,
   licht,wohnung (m² Wohnfläche im Mittel)}; feld: {grundstuecke:[poly],oeffentlich:[poly],nachbarn:[{p,h}],baufenster:[{id,name,p,th,gh,we,zonen:[{p,gh,name}]}]} */
const m2=n=>Math.round(n).toLocaleString('de-DE'),m=n=>(Math.round(n*100)/100).toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2}),nz=n=>(Math.round(n*100)/100).toLocaleString('de-DE',{minimumFractionDigits:2});
function pruefe(haeuser,feld,r){
  const out=[],p=(art,gut,text,o={})=>out.push({art,gut,text,...o}),af=haeuser.map(h=>abstandsflaechen(h,r)),grund=feld.grundstuecke||[];
  haeuser.forEach((h,i)=>{
    const bf=(feld.baufenster||[]).find(b=>b.id===h.bf),e=ecken(h),an=anbauEcken(h),wer=h.name||'Haus '+(i+1);
    if(bf){
      const drin=liegtIn(e,bf.p,.1)&&(!an||liegtIn(an,bf.p,.1));p('baufenster',drin,drin?wer+' liegt in '+bf.name:wer+' ragt über '+bf.name+' hinaus',{haus:h.id});
      if(bf.gh)p('gh',first(h)<=bf.gh+.005,'First '+m(first(h))+' von höchstens '+m(bf.gh),{haus:h.id,wer});
      if(bf.th&&h.dach.form!=='flach')p('th',h.traufe<=bf.th+.005,'Traufe '+m(h.traufe)+' von höchstens '+m(bf.th),{haus:h.id,wer});
      for(const zo of bf.zonen||[]){const teil=schneide(e,zo.p),f=teil.length?flaeche(teil):0,hoch=teil.length?Math.max(...teil.map(q=>hoeheAn({p:e,h},q[0]*.999+h.x*.001,q[1]*.999+h.y*.001)),hoeheAn({p:e,h},...mitte(teil))):0;if(f>1&&hoch>zo.gh+.01)p('zone',false,'Über der Zone GH '+m(zo.gh)+' stehen ca. '+m2(rund(f,5))+' m²',{haus:h.id,wer,befreiung:true,flaeche:f})}
      if(bf.we){const n=wohnungen(h,r,bf);p('we',n<=bf.we,n+' Wohnungen von höchstens '+bf.we,{haus:h.id,wer})}
    }
    if(r.dachform?.length)p('dachform',r.dachform.includes(h.dach.form),DACH[h.dach.form]+(r.dachform.includes(h.dach.form)?' ist zulässig':' ist nicht zulässig'),{haus:h.id,wer});
    if(r.neigung&&h.dach.form!=='flach')p('neigung',h.dach.neigung>=(r.neigung.min??0)-.01&&h.dach.neigung<=(r.neigung.max??90)+.01,'Dachneigung '+zahl(h.dach.neigung)+'° von '+(r.neigung.min??0)+' bis '+(r.neigung.max??90)+'°',{haus:h.id,wer});
    if(r.vollgeschosse){const n=ebenen(h,r).filter(x=>x.voll).length;p('vollgeschosse',n<=r.vollgeschosse,n+' Vollgeschosse von höchstens '+r.vollgeschosse,{haus:h.id,wer})}
    if(h.anbau&&r.anbau){const w=wandAus(e,h.anbau.seite).l;p('anbau',h.anbau.t<=(r.anbau.tiefe??99)+.005&&h.anbau.l<=(r.anbau.anteil??1)*w+.005,'Vorbau '+m(h.anbau.t)+' m tief, '+Math.round(h.anbau.l/w*100)+' % der Wand',{haus:h.id,wer})}
    if(grund.length){const eigen=grundVon(h,feld),f=Math.max(0,...af[i].map(a=>aufGrundstueck(a.p,eigen,feld.oeffentlich||[])));p('grenze',f<=.05,f<=.05?'Abstandsflächen liegen auf dem Grundstück':'Abstandsfläche ragt '+m(f)+' m über die Grenze',{haus:h.id,wer,fehlt:f})}
  });
  for(let i=0;i<haeuser.length;i++)for(let j=i+1;j<haeuser.length;j++){const f=ueberdeckung(af[i],af[j]);p('abstand',f<=.1,f<=.1?'Abstandsflächen zwischen '+(haeuser[i].name||'Haus '+(i+1))+' und '+(haeuser[j].name||'Haus '+(j+1))+' frei':'Abstandsflächen von '+(haeuser[i].name||'Haus '+(i+1))+' und '+(haeuser[j].name||'Haus '+(j+1))+' überdecken sich auf '+zahl(rund(f,.1))+' m²')}
  for(const u of ausnutzung(haeuser,feld,r)){
    const wer=u.haeuser.length<haeuser.length?u.haeuser.map(h=>h.name||'Haus').join(' und '):'';
    p('grz',!r.grz||u.grz<=r.grz+.0005,'GRZ '+nz(u.grz)+(r.grz?' von höchstens '+nz(r.grz):''),{wert:u.grz,offen:!r.grz,wer});
    p('gfz',!r.gfz||u.gfz<=r.gfz+.0005,'GFZ '+nz(u.gfz)+(r.gfz?' von höchstens '+nz(r.gfz):''),{wert:u.gfz,offen:!r.gfz,wer});
  }
  return out;
}
// GRZ und GFZ je Grundstück: welche Häuser darauf stehen und wie viel sie ausnutzen.
function ausnutzung(haeuser,feld,r){
  const je=new Map();for(const h of haeuser){const g=grundVon(h,feld);if(!g.length)return [];const k=feld.zusammen?'alle':(feld.grundstuecke||[]).indexOf(g[0])+':'+g.length;if(!je.has(k))je.set(k,{f:g.reduce((a,p)=>a+flaeche(p),0),haeuser:[]});je.get(k).haeuser.push(h)}
  return [...je.values()].map(u=>({flaeche:u.f,haeuser:u.haeuser,grz:u.haeuser.reduce((a,h)=>a+grundflaeche(h),0)/u.f,gfz:u.haeuser.reduce((a,h)=>a+ebenen(h,r).filter(e=>e.voll).reduce((x,e)=>x+e.flaeche,0),0)/u.f}));
}
const DACH=Object.freeze({sattel:'Satteldach',walm:'Walmdach',flach:'Flachdach'}),zahl=n=>(Math.round(n*10)/10).toLocaleString('de-DE');
// Wohnungen aus der Fläche: Wohnfläche rund 74 % der BGF über dem Boden, geteilt durch die mittlere Wohnung.
const wohnflaeche=(h,r)=>bgf(h,r)*(r?.anteilWohnen||.74);
// Setzt der Bebauungsplan eine Höchstzahl, werden die Wohnungen größer, nicht mehr.
const wohnungen=(h,r,bf)=>h.wohnungen>0?h.wohnungen:Math.max(1,Math.min(bf?.we||Infinity,Math.round(wohnflaeche(h,r)/(r?.wohnung||95))));

// ---------- Bewerten ----------
/* Fenster in eine Richtung: je Ebene die Breite, in der ein stehendes Fenster passt, soweit nichts davor steht. */
function fensterNach(h,az,feldKoerper,r){
  if(az===null||az===undefined)return 0;const d=richtung(az,r.nord||0),e=ecken(h);let sum=0;
  for(let i=0;i<4;i++){const w=wandAus(e,i),c=w.n[0]*d[0]+w.n[1]*d[1];if(c<.5)continue;
    for(const x of ebenen(h,r)){const ueber=h.traufe-x.boden,b=istGiebel(h,i)?Math.min(w.l,x.haupt/(h.l*h.b)*w.l):ueber>=1.8?w.l:0;if(!b)continue;
      let gut=0;for(const t of [.2,.5,.8]){const p=[w.a[0]+(w.b[0]-w.a[0])*t+w.n[0]*.3,w.a[1]+(w.b[1]-w.a[1])*t+w.n[1]*.3];if(frei(p,x.boden+1.5,d,0,feldKoerper,120,2))gut++}sum+=b*gut/3}
  }
  return sum;
}
/* Verbauung: Winkel vom EG-Fenster (1,15 m über dem Boden) zur Oberkante der Wand gegenüber; am Giebel zählt der First. */
function verbauung(a,b){
  const ea=ecken(a),eb=ecken(b);let max=0;
  for(let i=0;i<4;i++){const w=wandAus(ea,i),m0=[(w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2];
    for(let j=0;j<4;j++){const v=wandAus(eb,j);if(w.n[0]*v.n[0]+w.n[1]*v.n[1]>-.5)continue;const c=[(v.a[0]+v.b[0])/2,(v.a[1]+v.b[1])/2],ab=(c[0]-m0[0])*w.n[0]+(c[1]-m0[1])*w.n[1];if(ab<=.5)continue;
      const r=[-w.n[1],w.n[0]],pos=q=>(q[0]-m0[0])*r[0]+(q[1]-m0[1])*r[1],lo=Math.min(pos(v.a),pos(v.b)),hi=Math.max(pos(v.a),pos(v.b));if(hi<-w.l/2+.5||lo>w.l/2-.5)continue;   // steht nicht gegenüber
      const oben=istGiebel(b,j)?first(b):b.traufe;max=Math.max(max,Math.atan2(Math.max(0,oben-(a.eg+1.15)),ab)/RAD)}}
  return max;
}
/* Kennzahlen einer Variante. genau: auch Sonne (langsamer); beim Suchen zuerst ohne. */
function kennzahlen(haeuser,feld,r,{genau=true}={}){
  const nachbarn=(feld.nachbarn||[]).map(n=>({p:n.p,oben:n.h})),alle=haeuser.map(koerper),gf=(feld.grundstuecke||[]).reduce((a,g)=>a+flaeche(g),0);
  const k={bgf:0,grund:0,bri:0,wohnen:0,wohnungen:0,blick:0,verbauung:0,sonne:null,sonnig:null,av:0,frei:null,haeuser:[]};let huell=0;
  haeuser.forEach((h,i)=>{
    const andere=[...nachbarn,...alle.filter((_,j)=>j!==i).flat()],b=bgf(h,r),f=fensterNach(h,r.blick,andere,r);let vb=0;haeuser.forEach((q,j)=>{if(j!==i)vb=Math.max(vb,verbauung(h,q))});
    const x={id:h.id,name:h.name||'Haus '+(i+1),bgf:b,grund:grundflaeche(h),bri:rauminhalt(h),wohnen:wohnflaeche(h,r),wohnungen:wohnungen(h,r,(feld.baufenster||[]).find(q=>q.id===h.bf)),blick:f,verbauung:vb,traufe:h.traufe,first:first(h),ebenen:ebenen(h,r)};
    if(genau){const e=ecken(h);let l=0,gut=0;x.seiten=[0,1,2,3].map(s0=>{const w=wandAus(e,s0),p=[(w.a[0]+w.b[0])/2+w.n[0]*.2,(w.a[1]+w.b[1])/2+w.n[1]*.2],std=sonnenstunden(p,h.eg+1.5,w.n,TAGE.maerz,andere,{breite:r.breite,nord:r.nord});l+=w.l;if(std>=4)gut+=w.l;return {richtung:azimut(w.n,r.nord||0),stunden:std,l:w.l}});x.sonne=Math.max(...x.seiten.map(y=>y.stunden));x.sonnig=l?gut/l:0}
    k.haeuser.push(x);k.bgf+=b;k.grund+=x.grund;k.bri+=x.bri;k.wohnen+=x.wohnen;k.wohnungen+=x.wohnungen;k.blick+=f;k.verbauung=Math.max(k.verbauung,vb);huell+=huelle(h);
  });
  k.av=k.bri?huell/k.bri:0;if(gf)k.frei=gf-k.grund;if(genau&&haeuser.length){k.sonne=Math.min(...k.haeuser.map(x=>x.sonne));k.sonnig=k.haeuser.reduce((a,x)=>a+x.sonnig,0)/k.haeuser.length}
  return k;
}
// Was zählen kann. mehr: ein größerer Wert ist besser.
const KRITERIEN=Object.freeze([
  {key:'bgf',name:'Fläche',mehr:true,einheit:'m² BGF',satz:'So viel wie möglich bauen.'},
  {key:'blick',name:'Blick',mehr:true,einheit:'m Fenster',satz:'Fenster in die Richtung, die zählt.'},
  {key:'verbauung',name:'Licht zwischen den Häusern',mehr:false,einheit:'° Verbauung',satz:'Je flacher der Winkel zum Haus gegenüber, desto mehr Himmel.'},
  {key:'sonnig',name:'Sonne',mehr:true,einheit:'% der Wände',satz:'Wände mit mindestens vier Stunden Sonne am 21. März.'},
  {key:'frei',name:'Freiraum',mehr:true,einheit:'m² frei',satz:'So viel Garten wie möglich.'},
  {key:'av',name:'Kompaktheit',mehr:false,einheit:'A/V',satz:'Wenig Hülle für viel Raum.'}
]);

// ---------- Suche ----------
/* Traufe so hoch, wie Baufenster, Dach und die Abstandsfläche zur Grenze es zulassen. */
function hoechsteTraufe(h,bf,feld,r){
  const rise=steigung(h);let t=Math.min(bf.th&&h.dach.form!=='flach'?bf.th:Infinity,bf.gh?bf.gh-rise:Infinity);
  if(!Number.isFinite(t))t=h.eg+(r.geschosse||2)*h.hoehe+(h.dach.form==='flach'?.4:.3);
  if(!(feld.grundstuecke||[]).length)return t;
  const eigen=grundVon(h,feld),passt=x=>abstandsflaechen({...h,traufe:x},r).every(a=>aufGrundstueck(a.p,eigen,feld.oeffentlich||[])<=.05);
  if(passt(t))return t;let lo=h.eg+2.2,hi=t;if(lo>=hi||!passt(lo))return null;for(let i=0;i<12;i++){const mi=(lo+hi)/2;passt(mi)?lo=mi:hi=mi}return Math.floor(lo*100)/100;
}
const reihe=(a,b,st)=>{const o=[];for(let x=a;x<=b+EPS;x+=st)o.push(Math.round(x*100)/100);return o};
/* Alle Häuser, die in ein Baufenster passen. vorgabe: {hoehe,gg,eg,gelaende,schritt,form:[…],neigung:[…],first:['l','b'],min:{l,b},tief (Haustiefe höchstens),anbau:{tiefe,anteil,geschosse}|null,befreiung (m² über einer niedrigeren Zone, 0 = keine)} */
function haeuserIn(bf,feld,r,v={}){const g=haeuserSchritte(bf,feld,r,v);let x=g.next();while(!x.done)x=g.next();return x.value}
function* haeuserSchritte(bf,feld,r,v={}){
  const q=alsRechteck(bf.p),st=v.schritt||1,out=[];let zahlen=0;
  const formen=(r.dachform?.length?r.dachform:['sattel']).filter(f=>!v.form?.length||v.form.includes(f)),nmin=r.neigung?.min??20,nmax=!r.neigung?45:r.neigung.max>=90?Math.max(nmin,50):r.neigung.max;
  const neigungen=v.neigung||[...new Set([nmin,...reihe(Math.ceil(nmin/2.5)*2.5,nmax,2.5),nmax])].sort((a,b)=>a-b);
  let lmin=v.min?.l||Math.min(q.l,Math.max(8,q.l*.55)),bmin=v.min?.b||Math.min(q.b,Math.max(8,q.b*.45));
  // Die GRZ setzt der Grundfläche eine Grenze: Was darüber liegt, muss niemand prüfen, und die Suche reicht bis zu den kleinen Häusern hinunter.
  const eigen=grundVon({x:q.x,y:q.y},feld),platz=r.grz>0&&eigen.length?r.grz*eigen.reduce((a,g)=>a+flaeche(g),0):Infinity,mit=Math.max(1,(feld.baufenster||[]).filter(x=>{const c0=mitte(x.p);return eigen.some(g=>innen(c0,g))}).length),teil=platz*.7/mit;if(!v.min&&lmin*bmin>teil){const k=Math.sqrt(teil/(lmin*bmin));lmin=Math.min(q.l,Math.max(7,lmin*k));bmin=Math.min(q.b,Math.max(6,bmin*k))}
  const ls=[...new Set([...reihe(Math.ceil(lmin/st)*st,q.l,st),Math.round(q.l*100)/100])],bs=[...new Set([...reihe(Math.ceil(bmin/st)*st,q.b,st),Math.round(q.b*100)/100])];
  // Lage: an den Rändern des Baufensters, in der Mitte und an den Rändern der Zonen, wo es niedriger werden muss.
  const c=Math.cos(q.dreh*RAD),si=Math.sin(q.dreh*RAD),lokal=p=>[(p[0]-q.x)*c+(p[1]-q.y)*si,-(p[0]-q.x)*si+(p[1]-q.y)*c],zone=(bf.zonen||[]).map(zo=>{const e=zo.p.map(lokal);return {gh:zo.gh,x0:Math.min(...e.map(p=>p[0])),x1:Math.max(...e.map(p=>p[0])),y0:Math.min(...e.map(p=>p[1])),y1:Math.max(...e.map(p=>p[1]))}});
  const kx=[-q.l/2,q.l/2,...zone.flatMap(o=>[o.x0,o.x1])].filter(x=>x>=-q.l/2-EPS&&x<=q.l/2+EPS),ky=[-q.b/2,q.b/2,...zone.flatMap(o=>[o.y0,o.y1])].filter(y=>y>=-q.b/2-EPS&&y<=q.b/2+EPS);
  const lagen=(d,kanten,halb)=>{const o=new Set([0]);for(const k of kanten){o.add(k+d/2);o.add(k-d/2)}return [...o].map(x=>Math.round(x*100)/100).filter((x,i,a)=>x-d/2>=-halb-.01&&x+d/2<=halb+.01&&a.indexOf(x)===i)};
  let k=0;const ganz=ls.length*bs.length;
  for(const l of ls)for(const b of bs){
    if(++k%3===0)yield k/ganz;
    if(l<5||b<5||l*b>platz+.5||v.tief&&Math.min(l,b)>v.tief+EPS)continue;const xs=lagen(l,kx,q.l/2),ys=lagen(b,ky,q.b/2);
    for(const u of xs)for(const w of ys){
      const x=q.x+u*c-w*si,y=q.y+u*si+w*c,gel=feld.gelaende?gelaendeAn(feld.gelaende,x,y):v.gelaende,grund=[u-l/2,w-b/2,u+l/2,w+b/2],ueber=zone.filter(o=>Math.min(grund[2],o.x1)-Math.max(grund[0],o.x0)>.3&&Math.min(grund[3],o.y1)-Math.max(grund[1],o.y0)>.3),darueber=ueber.reduce((s0,o)=>s0+(Math.min(grund[2],o.x1)-Math.max(grund[0],o.x0))*(Math.min(grund[3],o.y1)-Math.max(grund[1],o.y0)),0);
      if(q.voll<.98&&!liegtIn(rechteck({x,y,l,b,dreh:q.dreh}),bf.p))continue;
      for(const form of formen)for(const first0 of form==='flach'?['l']:v.first||['l','b'])for(const neigung of form==='flach'?[0]:neigungen){
        zahlen++;const h={id:bf.id,name:bf.haus||bf.name,bf:bf.id,x,y,l,b,dreh:q.dreh,eg:v.eg,gelaende:gel,hoehe:v.hoehe||3,gg:!!v.gg,dach:{form,neigung,first:first0},traufe:0,anbau:null};
        // Ohne Befreiung gilt über der Zone deren Höhe; mit einer steht im Ergebnis, wie viel darüber steht.
        const eng=ueber.length&&darueber>(v.befreiung||0)+.5?{...bf,gh:Math.min(bf.gh||Infinity,...ueber.map(o=>o.gh)),th:Math.min(bf.th||Infinity,...ueber.map(o=>o.gh))}:bf;
        const t=hoechsteTraufe(h,eng,feld,r);if(t===null||t<h.eg+2.2)continue;h.traufe=t;out.push(h);
        if(v.anbau)for(const seite of [0,1,2,3]){
          const lang=seite%2===0?l:b,platz=seite===0?w-b/2+q.b/2:seite===2?q.b/2-w-b/2:seite===1?q.l/2-u-l/2:u-l/2+q.l/2,tief=Math.min(v.anbau.tiefe,platz);if(tief<1.5)continue;
          const g=Math.min(v.anbau.geschosse||2,Math.floor((h.traufe-unten(h)-(istGiebel(h,seite)?0:h.hoehe))/h.hoehe+.08));if(g<1)continue;const an={seite,l:Math.round(lang*v.anbau.anteil*100)/100,t:Math.round(tief*100)/100,geschosse:g};
          const oben=unten(h)+g*h.hoehe;if(zone.some(o=>oben>o.gh+.2))continue;
          const mit={...h,anbau:an};if(!liegtIn(anbauEcken(mit),bf.p))continue;zahlen++;const tt=hoechsteTraufe(mit,eng,feld,r);if(tt!==null&&tt>=h.eg+2.2)out.push({...mit,traufe:tt});
        }
      }
    }
  }
  return {haeuser:out,geprueft:zahlen};
}
// Zwei Häuser, deren Abstandsflächen sich überdecken: beide Traufen sinken gemeinsam, bis es passt.
function einpassen(haeuser,r){
  const frei0=hs=>{const a=hs.map(h=>abstandsflaechen(h,r));for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)if(ueberdeckung(a[i],a[j])>.1)return false;return true};
  if(frei0(haeuser))return haeuser;const tief=haeuser.map(h=>h.eg+2.2),mit=d=>haeuser.map((h,i)=>({...h,traufe:Math.max(tief[i],h.traufe-d)}));let hi=Math.max(...haeuser.map((h,i)=>h.traufe-tief[i])),lo=0;
  if(!frei0(mit(hi)))return null;for(let i=0;i<9;i++){const mi=(lo+hi)/2;frei0(mit(mi))?hi=mi:lo=mi}return mit(Math.ceil(hi*100)/100);
}
const besser=(a,b,liste)=>{let echt=false;for(const k of liste){const d=(k.mehr?1:-1)*(a[k.key]-b[k.key]);if(d<-EPS)return false;if(d>EPS)echt=true}return echt};
/* Eine Auswahl, die Vielfalt behält: zuerst die Besten je Merkmal, dann gleichmäßig über die Fläche. */
function auswahl(liste,n){
  if(liste.length<=n)return liste;const nach=f=>[...liste].sort((a,b)=>f(b)-f(a)),out=new Set();
  for(const f of [x=>x.k.bgf,x=>x.k.blick,x=>-x.h.traufe,x=>x.k.bgf-8*(x.h.traufe-x.h.gelaende),x=>x.k.bgf+2*x.k.blick,x=>-x.k.grund])for(const x of nach(f).slice(0,Math.ceil(n/9)))out.add(x);
  const g=nach(x=>x.k.bgf);for(let i=0;out.size<n&&i<n;i++)out.add(g[Math.floor(i*(g.length-1)/(n-1))]);return [...out].slice(0,n);
}
/* Die Suche. fenster: Kennungen der Baufenster, auf denen gebaut wird. wichtig: {bgf:2,blick:3,…} (0 egal, 1 etwas, 2 wichtig, 3 sehr wichtig).
   fortschritt(0…1) und halt() für lange Läufe. Gibt die Zahlen des Vorgehens, die Linie der besten Kombinationen und die Vorschläge. */
function* sucheSchritte(feld,r,vorgaben,{fenster,wichtig={bgf:2},jeHaus=130}={}){
  const bfs=(feld.baufenster||[]).filter(b=>!fenster||fenster.includes(b.id)),listen=[];let geprueft=0,einzeln=0;
  for(const bf of bfs){const v={...vorgaben,first:vorgaben.first||undefined,...(vorgaben.je?.[bf.id]||{})},g=haeuserSchritte(bf,feld,r,v);let q=g.next();while(!q.done){yield {teil:'haeuser',anteil:(listen.length+q.value)/bfs.length*.35};q=g.next()}const e=q.value;geprueft+=e.geprueft;einzeln+=e.haeuser.length;listen.push(auswahl(e.haeuser.map(h=>({h,k:kennzahlen([h],feld,r,{genau:false})})),bfs.length>2?Math.min(jeHaus,Math.max(5,Math.floor(40000**(1/bfs.length)))):jeHaus).map(x=>x.h));yield {teil:'haeuser',anteil:listen.length/bfs.length*.35}}
  if(!listen.length||listen.some(l=>!l.length))return {geprueft,zulaessig:0,linie:[],alle:[],vorschlaege:[]};
  const kombis=listen.reduce((a,l)=>a.flatMap(x=>l.map(h=>[...x,h])),[[]]),alle=[];let n=0;
  for(const c of kombis){n++;const hs=c.length>1?einpassen(c,r):c;if(hs){const k=kennzahlen(hs,feld,r,{genau:false});if(haltGrz(hs,feld,r))alle.push({haeuser:hs,k})}if(n%400===0)yield {teil:'paare',anteil:.35+.5*n/kombis.length}}
  if(listen.length>1)geprueft+=kombis.length;
  const an=KRITERIEN.filter(x=>(wichtig[x.key]||0)>0&&(x.key!=='verbauung'||bfs.length>1)&&(x.key!=='blick'||r.blick!==null&&r.blick!==undefined));
  // Sonne ist langsam: nur für die, die sonst gut sind.
  const vor=an.filter(x=>x.key!=='sonnig');let engere=alle;
  if(wichtig.sonnig){engere=auswahl2(alle,vor,260);let i=0;for(const x of engere){x.k=kennzahlen(x.haeuser,feld,r);if(++i%20===0)yield {teil:'sonne',anteil:.85+.12*i/engere.length}}}
  const mass=werten(engere,an,wichtig);for(const x of engere)x.punkte=mass(x.k);
  const linie=paretolinie(engere,an).sort((a,b)=>b.k.bgf-a.k.bgf);
  return {geprueft,zulaessig:alle.length,einzeln,linie,alle:engere,kriterien:an.map(x=>x.key),vorschlaege:vorschlaege(engere,an,wichtig)};
}
const haltGrz=(hs,feld,r)=>!r.grz&&!r.gfz||ausnutzung(hs,feld,r).every(u=>(!r.grz||u.grz<=r.grz+.0005)&&(!r.gfz||u.gfz<=r.gfz+.0005));
function auswahl2(alle,an,n){if(alle.length<=n)return alle;const w=werten(alle,an,Object.fromEntries(an.map(x=>[x.key,1]))),a=[...alle].sort((x,y)=>w(y.k)-w(x.k)).slice(0,Math.floor(n*.6)),b=[...alle].sort((x,y)=>y.k.bgf-x.k.bgf),o=new Set(a);for(let i=0;o.size<n&&i<n;i++)o.add(b[Math.floor(i*(b.length-1)/(n-1))]);return [...o]}
// Jedes Kriterium zwischen dem schlechtesten und dem besten Wert der zulässigen Varianten, dann nach Gewicht.
function werten(liste,an,wichtig){
  const s0=an.map(x=>{const w=liste.map(y=>y.k[x.key]).filter(Number.isFinite),lo=Math.min(...w),hi=Math.max(...w);return {...x,lo,hi,g:wichtig[x.key]||0}}).filter(x=>x.hi-x.lo>EPS),sum=s0.reduce((a,x)=>a+x.g,0)||1;
  return k=>s0.reduce((a,x)=>a+x.g*(x.mehr?(k[x.key]-x.lo):(x.hi-k[x.key]))/(x.hi-x.lo),0)/sum;
}
function paretolinie(liste,an){if(an.length<2)return [...liste].sort((a,b)=>(an[0]?.mehr===false?1:-1)*((a.k[an[0]?.key]||0)-(b.k[an[0]?.key]||0))).slice(0,1);const s1=[...liste].sort((a,b)=>(an[0].mehr?1:-1)*(b.k[an[0].key]-a.k[an[0].key])),out=[];for(const x of s1){if(out.some(y=>besser(y.k,x.k,an)))continue;out.push(x)}return out}
// Sieht man den Unterschied? Zwei Varianten, die sich nur um Zentimeter unterscheiden, sind für die Entscheidung eine.
const aehnlich=(a,b)=>a.haeuser.every((h0,i)=>{const h=laengs(h0),q=laengs(b.haeuser[i]),n=x=>Math.round((x.traufe-x.eg)/x.hoehe),w=Math.abs(((h.dreh-q.dreh)%180+180)%180);return Math.abs(h.l-q.l)<1.6&&Math.abs(h.b-q.b)<1.6&&(w<10||w>170)&&h.dach.form===q.dach.form&&(h.dach.form==='flach'||h.dach.first===q.dach.first&&Math.abs(h.dach.neigung-q.dach.neigung)<9)&&n(h)===n(q)&&!!h.anbau===!!q.anbau&&Math.hypot(h.x-q.x,h.y-q.y)<2.6});
/* Fünf Vorschläge: die beste mit mindestens 100, 95, 90, 85 und 80 % der größten Fläche, nach dem, was sonst noch zählt, und jede sichtbar
   anders als die vorigen. Bleiben so weniger als drei, füllen ähnliche auf. */
const gleich=(a,b)=>a.haeuser.every((h,i)=>{const q=b.haeuser[i];return Math.abs(h.l-q.l)<.3&&Math.abs(h.b-q.b)<.3&&h.dach.first===q.dach.first&&h.dach.form===q.dach.form&&Math.abs(h.dach.neigung-q.dach.neigung)<.1&&Math.abs(h.x-q.x)+Math.abs(h.y-q.y)<1&&!!h.anbau===!!q.anbau});
function vorschlaege(liste,an,wichtig,stufen=[1,.95,.9,.85,.8]){
  if(!liste.length)return [];const max=Math.max(...liste.map(x=>x.k.bgf)),rest=an.filter(x=>x.key!=='bgf'),out=[];
  if(!rest.length)return [liste.reduce((a,b)=>b.k.bgf>a.k.bgf?b:a)].map(x=>({...x,anteil:1}));
  const mass=werten(liste,rest,wichtig);
  const nimm=(st,wie)=>{const l=liste.filter(x=>x.k.bgf>=max*st-.5&&!out.some(y=>wie(y,x)));if(!l.length)return;const b=l.reduce((a,x)=>{const d=mass(x.k)-mass(a.k);return d>1e-9||Math.abs(d)<=1e-9&&x.k.bgf>a.k.bgf?x:a});out.push({...b,anteil:b.k.bgf/max})};
  for(const st of stufen)nimm(st,aehnlich);for(const st of stufen)if(out.length<3)nimm(st,gleich);
  return out.sort((a,b)=>b.k.bgf-a.k.bgf);
}
function suche(feld,r,v,o={}){const g=sucheSchritte(feld,r,v,o);let x=g.next();while(!x.done){o.fortschritt?.(x.value.anteil);x=g.next()}return x.value}
/* Was der Schritt von einer Variante zur nächsten kostet und bringt, in einem Satz mit Zahlen. */
function schritt(a,b,an){
  const f=a.k.bgf-b.k.bgf,teile=an.filter(x=>x.key!=='bgf').map(x=>{const d=b.k[x.key]-a.k[x.key],gut=x.mehr?d>0:d<0,w=x.key==='sonnig'?Math.round(Math.abs(d)*100)+' Prozentpunkte Sonne':x.key==='av'?nz(Math.abs(d)):Math.round(Math.abs(d))+' '+x.einheit;return Math.abs(d)<(x.key==='sonnig'?.02:x.key==='av'?.01:1)?null:{key:x.key,gut,text:(gut?x.key==='verbauung'?w.replace(' ° Verbauung','°')+' flacher':'+'+w:x.key==='verbauung'?w.replace(' ° Verbauung','°')+' steiler':'−'+w)}}).filter(Boolean);
  return {flaeche:-rund(f,5),teile};
}

/* Nichts ist zulässig: was ein kleines Haus in der Mitte jedes Baufensters hindert, in einem Satz. */
function warumNicht(feld,r,v){
  const gruende=new Map();for(const b of feld.baufenster||[]){
    const q=alsRechteck(b.p),je=v.je?.[b.id]||{},eg=je.eg??v.eg??0,h={id:b.id,name:b.haus||b.name,bf:b.id,x:q.x,y:q.y,l:Math.min(q.l,9),b:Math.min(q.b,8),dreh:q.dreh,eg,gelaende:gelaendeAn(feld.gelaende||{a:0,b:0,c:0},q.x,q.y),hoehe:v.hoehe||3,gg:false,dach:{form:r.dachform?.[0]||'sattel',neigung:r.neigung?.min??30,first:'l'},anbau:null};h.traufe=h.eg+h.hoehe+.3;
    for(const x of pruefe([h],feld,r))if(!x.gut&&!x.offen)gruende.set(x.key||x.text,x.text)}
  return gruende.size?'Selbst ein Haus mit 9 × 8 m passt nicht: '+[...gruende.values()].slice(0,2).join('; '):'';
}
// Dasselbe Haus, die lange Seite zuerst: so liest man Maße.
function laengs(h){if(h.l>=h.b-EPS)return h;return {...h,l:h.b,b:h.l,dreh:h.dreh>0?h.dreh-90:h.dreh+90,dach:{...h.dach,first:h.dach.first==='l'?'b':'l'},anbau:h.anbau?{...h.anbau,seite:(h.anbau.seite+(h.dreh>0?1:3))%4}:null}}

// ---------- Festsetzungen ----------
const ARTEN=Object.freeze([
  ['nutzung','Art der Nutzung'],['grz','GRZ'],['gfz','GFZ'],['vollgeschosse','Vollgeschosse'],['th','Traufhöhe'],['gh','Gebäudehöhe'],['bauweise','Bauweise'],['haustyp','Hausform'],['wohnungen','Wohnungen je Haus'],['dachform','Dachform'],['neigung','Dachneigung'],['anbau','Vorbauten'],['abstand','Abstandsflächen'],
  ['firstrichtung','Firstrichtung'],['grundstueck','Größe des Grundstücks'],['stellplaetze','Stellplätze'],['tiefgarage','Tiefgarage'],['nebenanlagen','Nebenanlagen'],['gruen','Grün und Bäume'],['gestaltung','Gestaltung'],['wasser','Regenwasser'],['laerm','Lärm'],['rechte','Geh-, Fahr- und Leitungsrechte'],['sonstiges','Sonstiges']
]);
const ART=new Map(ARTEN),RECHNET=Object.freeze(['nutzung','grz','gfz','vollgeschosse','th','gh','wohnungen','dachform','neigung','anbau']);
const nutzungAus=t=>(/\b(WA|WR|WB|WS|MI|MD|MDW|MU|MK|GE|GI|SO)\b/.exec(s(t))||[])[1]||(/allgemeines wohngebiet/i.test(t)?'WA':/reines wohngebiet/i.test(t)?'WR':/mischgebiet/i.test(t)?'MI':/urbanes gebiet/i.test(t)?'MU':/kerngebiet/i.test(t)?'MK':/gewerbegebiet/i.test(t)?'GE':'');
const dachAus=t=>[/sattel/i.test(t)&&'sattel',/walm/i.test(t)&&'walm',/flach/i.test(t)&&'flach'].filter(Boolean);
/* Aus bestätigten Festsetzungen die Regeln; was für ein Baufenster gilt, steht dort. Offene Zeilen rechnen nie mit. */
const istHoehe=f=>!['th','gh'].includes(f.art)||f.stand==='bestaetigt'||!['hinweis','erlaubt'].includes(f.wirkung)&&!(z(f.zahl??f.wert)<2);
// Örtliche Bauvorschriften regeln auch Gauben, Querhäuser, Garagen und Zäune: Deren Höhe, Dach und Neigung sind nicht die des Hauses.
const NEBENTEIL=/gau[bp]|querh(a|ä|ae)us|quergiebel|wiederkehr|zwerch|garage|carport|nebengeb|nebenanlage|einfried|z(a|ä|ae)un|mauer|vorbau|balkon|terrasse|abfall|fahrrad|werbe/i,HAUPT=/haupt(dach|d(ä|ae)cher|haus|h(ä|ae)user|geb(ä|ae)ude)|wohngeb(ä|ae)ude/i;
const zaehlt=f=>{if(!istHoehe(f))return false;if(!['th','gh','dachform','neigung','vollgeschosse'].includes(f.art)||f.stand==='bestaetigt')return true;const t=s(f.wert)+' '+s(f.kurz);return !NEBENTEIL.test(t)||HAUPT.test(t)};
/* Was eine Unterlage ihrem Namen nach ist. Verbindlich sind Bebauungsplan und Satzungen; Konzepte und Übersichten geben nur einen Überblick,
   Voranfragen und Entwürfe sind Planung. Aus beiden liest das Office keine Festsetzungen, solange etwas Verbindliches dabei ist. */
function unterlageArt(name){
  const t=s(name).toLowerCase();if(/vorbescheid/.test(t))return 'recht';if(/(ü|ue)bersicht|ueberischt|gesamtplan|rahmenplan|leitbild|konzept/.test(t))return 'ueberblick';if(/voranfrage|bauantrag|planunterlagen|variante|machbarkeit/.test(t))return 'entwurf';
  if(/b-?plan\b|bebauungsplan|festsetzung|satzung|bauvorschrift|(^|[^a-zäöü])(ö|oe)bv/.test(t))return 'recht';return /gutachten|begr(ü|ue)ndung|umweltbericht|stellungnahme|abw(ä|ae)gung/.test(t)?'ueberblick':'';
}
/* Welche Nummern des Textteils noch keine Zeile haben: Es zählt genau diese Nummer oder eine darunter. */
const ziff=t=>s(t).toLowerCase().replace(/^(ziffer|nr\.?|§)\s*/,'').replace(/[.)\s]+$/,'');
function fehlendeZiffern(ziffern,zeilen){const da=(zeilen||[]).map(x=>ziff(x.ziffer));return [...new Set((ziffern||[]).map(ziff))].filter(n=>/^\d/.test(n)&&n.length<=20&&!da.some(d=>d===n||d.startsWith(n+'.')))}
// Unterlagen, auf die ein Bebauungsplan verweist: woran man sie erkennt und wie sie heißen.
const VERWEISE=Object.freeze([['oebv',/bauvorschrift|gestaltungssatzung|gestaltungsvorschrift|(^|[^a-zäöü])(ö|oe)bv/i,'Örtliche Bauvorschriften'],['stellplatz',/stellplatz/i,'Stellplatzsatzung'],['baumschutz',/baumschutz/i,'Baumschutzsatzung'],['vep',/erschlie(ß|ss)ungsplan/i,'Vorhaben- und Erschließungsplan']]);
const verweisArt=t=>VERWEISE.find(v=>v[1].test(s(t)))||null;
/* Was noch fehlt: worauf die gelesenen Seiten verweisen und was weder dem Namen nach dabei ist noch beim Lesen aufgetaucht ist. */
function fehlendeUnterlagen(state){
  const da=new Set([...(state.gesehen||[]),...(state.unterlagen||[]).filter(u=>unterlageArt(u.name)==='recht').map(u=>verweisArt(u.name)?.[0]).filter(Boolean)]),out=new Map();
  for(const v of state.verweise||[]){const a=verweisArt(v.unterlage);if(!a||da.has(a[0])||out.has(a[0]))continue;out.set(a[0],{art:a[0],name:a[2],quelle:s(v.quelle),seite:v.seite,muster:a[1]})}return [...out.values()];
}
function regelnAus(state){
  // Gelesenes zählt sofort (Edgar Martínez, 22.12.2026: jede Zeile einzeln bestätigen spart keine Zeit); offen heißt: das Office weiß nicht, wofür es gilt.
  const g=state.grundlage||{},streng=(o,k,n,f)=>{if(o[k]===undefined||f.stand==='bestaetigt'&&!o['_'+k]||!o['_'+k]&&n<o[k])o[k]=n;if(f.stand==='bestaetigt')o['_'+k]=true},r={land:g.land||'BW',nutzung:'',gross:!!g.gross,nord:Number(g.nord)||0,breite:Number(g.breite)||48,blick:g.blick===null||g.blick===undefined||g.blick===''?null:Number(g.blick),licht:Number(g.licht)||2.3,wohnung:Number(g.wohnung)||95,dachform:[],neigung:null,anbau:null},je={},offen=[],nein=[];let vorbau=-1;
  for(const f of state.festsetzungen||[]){
    if(f.stand==='verworfen')continue;if(f.gilt==='?'){if(RECHNET.includes(f.art))offen.push(f);continue}
    // Höhen über einem Bezugspunkt («6,50 m über Straße») zählen ab dessen Höhe; absolute stehen in m ü. NN.
    // Wo gemessen wird und was die Höhe überschreiten darf (Solaranlagen um 0,50 m), ist keine Höhe.
    if(!zaehlt(f))continue;let n=z(f.zahl??f.wert);if(n!==null&&['th','gh'].includes(f.art)&&n<100&&(z(g.bezug)??0)>=100)n+=z(g.bezug);const ziel=f.gilt&&f.gilt!=='alle'?(je[f.gilt]=je[f.gilt]||{}):null;
    if(f.art==='nutzung')r.nutzung=nutzungAus(f.wert)||r.nutzung;else if(['grz','gfz'].includes(f.art)&&n>0)streng(r,f.art,n,f);else if(f.art==='vollgeschosse'&&n>0)streng(r,'vollgeschosse',n,f);
    else if(['th','gh','wohnungen'].includes(f.art)&&n>0)streng(ziel||(je['*']=je['*']||{}),f.art==='wohnungen'?'we':f.art,n,f);
    else if(f.art==='dachform'){if(wirkungVon(f)==='verboten')nein.push(...dachAus(f.wert));else r.dachform=[...new Set([...r.dachform,...dachAus(f.wert)])]}
    else if(f.art==='neigung'){const w=(s(f.wert).match(/\d+(?:[.,]\d+)?/g)||[]).map(z);if(!w.length)continue;const nur=w.length===1,neu={min:nur&&/h(ö|oe)chstens|bis zu|max|≤/i.test(f.wert)?0:w[0],max:nur?/mind|ab\b|≥/i.test(f.wert)?90:w[0]:w[1]};if(!r.neigung||f.stand==='bestaetigt'){r.neigung=neu;continue}const eng={min:Math.max(r.neigung.min,neu.min),max:Math.min(r.neigung.max,neu.max)};if(eng.min<=eng.max)r.neigung=eng}
    else if(f.art==='anbau'){
      // Die Grenze geht der Ausnahme vor: «eingeschossig über die ganze Giebelbreite» gilt nur für diesen einen Fall.
      const t=/(\d+(?:[.,]\d+)?)\s*m\b/.exec(s(f.wert)),a=/(\d+(?:[.,]\d+)?)\s*%/.exec(s(f.wert)),rang=f.stand==='bestaetigt'?4:(wirkungVon(f)==='erlaubt'?0:2)+(t&&a?1:0);if(wirkungVon(f)==='verboten'||rang<vorbau)continue;vorbau=rang;r.anbau={tiefe:t?z(t[1]):3,anteil:a?z(a[1])/100:.5}}
  }
  // Ein ausdrücklich verbotenes Dach fällt heraus; ist sonst nichts genannt, bleiben die übrigen.
  if(nein.length)r.dachform=(r.dachform.length?r.dachform:['sattel','walm','flach']).filter(d=>!nein.includes(d));
  return {regeln:r,je,offen};
}
/* Was eine Person ansehen sollte, sonst nichts: wofür ein Wert gilt, zwei verschiedene Angaben, eine Höhe, die zum Gelände nicht passt, eine
   zweite Lesung mit anderem Ergebnis. Map: Kennung der Zeile -> Satz. */
// Gilt für ein Baufenster, das in dieser Studie frei bleibt, oder für eine Zone darin.
function fremd(state,f){
  if(!f.gilt||['alle','?'].includes(f.gilt))return false;const fl=state.flaechen||[],q=fl.find(x=>x.id===f.gilt);if(!q)return false;if(q.art==='baufenster')return !!q.aus;
  const b=fl.filter(x=>x.art==='baufenster'&&gemeinsam(q.p,x.p)>1);return b.length>0&&b.every(x=>x.aus);
}
function zweifel(state){
  const out=new Map(),l=(state.festsetzungen||[]).filter(f=>f.stand!=='verworfen'&&!fremd(state,f)),zahl=f=>z(f.zahl??f.wert),je=new Map(),{feld}=feldAus(state),bez=z(state.grundlage?.bezug)??0;
  for(const f of l){
    if(f.stand==='bestaetigt')continue;if(f.gilt==='?'&&RECHNET.includes(f.art)){out.set(f.id,'Für welches Baufenster gilt das? '+(f.giltText?'Im Plan steht: '+f.giltText+'.':''));continue}
    if(f.unbelegt&&(RECHNET.includes(f.art)||f.art==='stellplaetze'))out.set(f.id,'Der Wortlaut steht so nicht auf der Seite; bitte vergleichen.');if(f.hinweis)out.set(f.id,s(f.hinweis));if(f.andere)out.set(f.id,'Zweimal gelesen, zwei Ergebnisse: '+s(f.wert)+' und '+f.andere+'.');
    if(['grz','gfz','vollgeschosse','th','gh','wohnungen'].includes(f.art)&&zaehlt(f)){const n=zahl(f);if(n===null)continue;const k=f.art+'|'+f.gilt;(je.get(k)||je.set(k,[]).get(k)).push(f);
      if(f.art==='grz'&&n>1||f.art==='gfz'&&n>6)out.set(f.id,'Der Wert ist ungewöhnlich hoch.');
      if(['th','gh'].includes(f.art)){const w=n<100&&bez>=100?n+bez:n,b=feld.baufenster.filter(b=>f.gilt==='alle'||b.id===f.gilt||b.zonen.some(q=>q.id===f.gilt));if(n>=100||bez>=100)for(const x of b){const c=mitte(x.p),u=w-gelaendeAn(feld.gelaende,c[0],c[1]);if(gelaendeAn(feld.gelaende,c[0],c[1])>1&&(u<2.2||u>30)){out.set(f.id,'Passt nicht zum Gelände: '+m(u)+' m über dem Boden in '+x.name+'.');break}}else if(n>1&&n<100)out.set(f.id,'Höhe über welchem Punkt? Die Bezugshöhe des Bebauungsplans fehlt.')}
    }
  }
  for(const l2 of je.values()){const w=[...new Set(l2.map(zahl))];if(w.length>1&&!l2.some(f=>f.stand==='bestaetigt'))for(const f of l2)if(!out.has(f.id))out.set(f.id,'Zwei Angaben: '+w.map(x=>nz(x)).join(' und ')+'. Gerechnet wird mit der strengeren.')}
  return out;
}
/* Wie viele Stellplätze die gelesenen Vorschriften je Wohnung verlangen, nach Wohnfläche gestaffelt: [{je,ueber,bis,quelle}]. */
function stellplatzRegeln(state){
  const out=[];for(const f of state.festsetzungen||[]){
    if(f.art!=='stellplaetze'||f.stand==='verworfen'||fremd(state,f)||['verboten','hinweis'].includes(wirkungVon(f)))continue;const t=s(f.wert)+' · '+s(f.kurz)+' · '+s(f.quelle?.zitat);if(!/(je|pro|\/)\s*(wohnung|wohneinheit|we\b)/i.test(t)||/fahrr(a|ä)d|besucher/i.test(s(f.wert)+s(f.kurz)))continue;
    const n=z(f.zahl)??z((/(\d+(?:[.,]\d+)?)\s*(?:kfz-?\s*)?(?:stellpl\S*\s*)?(?:je|pro|\/)/i.exec(t)||[])[1]);if(!(n>0&&n<=4))continue;const w=s(f.wert)+' '+s(f.kurz)+' '+s(f.quelle?.zitat),spanne2=/(\d+)\s*(?:m²|qm|m2)?\s*(?:bis(?: zu)?|–|-)\s*(\d+)\s*(?:m²|qm|m2)/i.exec(w),q=x=>{const m=x.exec(w);return m?z(m[1]):null};
    const ueber=q(/(?:über|ab|mehr als|größer als|>)\s*(\d+(?:[.,]\d+)?)\s*(?:m²|qm|m2)/i)??(spanne2?z(spanne2[1]):null),bis=spanne2?z(spanne2[2]):q(/bis\s*(?:zu\s*)?(\d+(?:[.,]\d+)?)\s*(?:m²|qm|m2)/i);if(!out.some(o=>o.je===n&&o.ueber===ueber&&o.bis===bis))out.push({je:n,ueber,bis,quelle:f.quelle||null});
  }
  return out.sort((a,b)=>(b.ueber||0)-(a.ueber||0));
}
/* Was ein Entwurf danach braucht: je Haus die Wohnungen mal der Zahl für ihre Größe, auf ganze Stellplätze aufgerundet. null: keine Vorschrift gelesen. */
function stellplaetze(haeuser,r,rst,bfs=[]){
  if(!rst?.length||!haeuser?.length)return null;let zahl0=0;const teile0=[];for(const h of haeuser){const we=wohnungen(h,r,bfs.find(b=>b.id===h.bf)),gr=wohnflaeche(h,r)/we,x=rst.find(q=>(q.ueber===null||gr>q.ueber)&&(q.bis===null||gr<=q.bis))||(rst.length===1?rst[0]:null);if(!x)return null;zahl0+=Math.ceil(we*x.je-1e-9);teile0.push({name:h.name,we,groesse:gr,je:x.je})}
  return {zahl:zahl0,teile:teile0,je:[...new Set(teile0.map(t=>t.je))],quelle:rst[0].quelle};
}
// Was zuerst zählt: womit gerechnet wird, dann Grenzen und Verbote, zuletzt Hinweise.
// Zeilen, die nur sagen, wie gemessen wird, stehen hinten und nicht im Bericht.
const erklaert=f=>f.art==='sonstiges'&&/nutzungsschablone|schnittpunkt|bezugspunkt|gemessen|bestimmen die|dachbegrenzungskante|gilt nur bei/i.test(s(f.kurz)+' '+s(f.wert));
const rangVon=f=>(erklaert(f)?5:0)+(RECHNET.includes(f.art)&&zaehlt(f)?0:f.art==='stellplaetze'&&/(je|pro|\/)\s*wohnung/i.test(s(f.wert)+s(f.kurz))?1:2)*10+['grenze','verboten','pflicht','erlaubt','hinweis'].indexOf(wirkungVon(f));
// Auflagen nach Thema, und was sie bewirken: aus dem Wortlaut, wenn die Lesung es nicht sagt.
const THEMEN=Object.freeze([['Nutzung',['nutzung']],['Größe und Höhe',['grz','gfz','vollgeschosse','th','gh','wohnungen','grundstueck']],['Bauweise',['bauweise','haustyp','abstand','anbau']],['Dach und Gestaltung',['dachform','neigung','firstrichtung','gestaltung']],['Stellplätze und Nebenanlagen',['stellplaetze','tiefgarage','nebenanlagen']],['Grün und Wasser',['gruen','wasser']],['Weiteres',['laerm','rechte','sonstiges']]]);
/* Wovon eine Auflage handelt. Örtliche Bauvorschriften haben schnell hundert Zeilen; nach Gegenstand geordnet findet man die eine, die man sucht.
   Es zählt das erste genaue Wort («Traufhöhe des Querhauses»: Querhaus); erst ohne eines davon die weiten: Fassade, Dach, Gelände. */
const GEGENSTAND=Object.freeze([
  ['Werbung',/werb(e|ung)|plakat/i],['Einfriedungen und Stützmauern',/einfried|zaun|z(ä|ae)une|hecke|st(ü|ue)tzmauer|sockelmauer|blickdicht/i],['Tiefgarage',/tiefgarage/i],['Garagen und Carports',/garage|carport/i],['Abfall',/abfall|m(ü|ue)ll/i],['Stellplätze',/stellpl(a|ä)tz|zufahrt/i],
  ['Solaranlagen und Wärmepumpen',/solar(?!deck|zieg)|photovolt|energiemodul|thermiemodul|w(ä|ae)rmepump|generator/i],['Gaupen und Dachfenster',/gau[bp]|dach(fl(ä|ae)chen)?fenster|dach(öffnung|einschnitt)/i],['Balkone und Terrassen',/balkon|loggi|terrasse|br(ü|ue)stung/i],['Querhaus und Vorbauten',/querh|quergiebel|wiederkehr|zwerch|vorbau|erker/i],
  ['Regenwasser',/niederschlag|regenwasser|versicker|zistern|rigole/i],['Bäume und Pflanzen',/baum(?!at)|b(ä|ae)ume|str(ä|ae)uch|pflanz|begr(ü|ue)n|gr(ü|ue)nfl|wurzel|hausgarten/i],['Boden und Beläge',/versiegel|belag|bel(ä|ae)ge|wasserdurchl|schotter/i],['Außenbeleuchtung',/(?<!selbst)leucht|lichtfarbe|strahl/i],['Nebenanlagen',/nebenanlage|nebengeb|schuppen|gartenlaube/i]
]),WEIT=Object.freeze([['Fassade',/fassade|wandober|farbe|hellbezug|putz|holz|material/i],['Dach',/d(a|ä)ch|first|trauf|regenrinne|ziegel/i],['Gelände',/gel(ä|ae)nde|aufsch(ü|ue)tt|abgrab/i]]);
/* Der Wert, wie er dasteht; Höhen über dem Meer immer gleich: 414 wird 414,00 m ü. NN. */
const wertText=f=>{const n=z(f.zahl??f.wert);return ['th','gh'].includes(f.art)&&n>=100&&/^\s*[\d.,]+\s*(m\s*)?((ü|ue)\.?\s*NN|(ü|ue)\.?\s*NHN|NN|NHN)?\s*$/i.test(s(f.wert))?nz(n,2)+' m ü. NN':s(f.wert)};
function gegenstand(f){
  if(f.art==='tiefgarage')return 'Tiefgarage';for(const t of [s(f.kurz),s(f.wert)].filter(Boolean).map(x=>x.split(/[\s,;](?:außer|ausgenommen|mit ausnahme|ausnahme für|sofern|einschließlich)\s/i)[0])){
    const l=GEGENSTAND.map(([n,r])=>[n,t.search(r)]).filter(x=>x[1]>=0).sort((a,b)=>a[1]-b[1]);if(l.length)return l[0][0];const w=WEIT.find(g=>g[1].test(t));if(w)return w[0]}return 'Allgemein';
}
/* Ein langes Thema in Gruppen: vorn, womit das Office rechnet, dann je Gegenstand; Einzelne kommen unter «Allgemein». */
function gruppen(zeilen){
  const vorn=zeilen.filter(f=>rangVon(f)<20),je=new Map();for(const f of zeilen)if(!vorn.includes(f)){const g=gegenstand(f);(je.get(g)||je.set(g,[]).get(g)).push(f)}
  const allein=[...je].filter(([g,l])=>g!=='Allgemein'&&l.length<2);if(je.size>3)for(const [g,l] of allein){je.delete(g);(je.get('Allgemein')||je.set('Allgemein',[]).get('Allgemein')).push(...l)}
  const l=[...je].map(([name,z2])=>({name,zeilen:z2.sort((a,b)=>rangVon(a)-rangVon(b))})).sort((a,b)=>(a.name==='Allgemein')-(b.name==='Allgemein')||b.zeilen.length-a.zeilen.length);return {vorn,gruppen:l};
}
/* Für den Bericht: höchstens n Zeilen eines Themas, aus jeder Gruppe reihum das Wichtigste, damit kein Gegenstand fehlt. */
function wichtigste(zeilen,n){
  if(zeilen.length<=n)return zeilen;const g=gruppen(zeilen),out=g.vorn.slice(0,n);for(let i=0;out.length<n&&g.gruppen.some(q=>q.zeilen[i]);i++)for(const q of g.gruppen)if(q.zeilen[i]&&out.length<n)out.push(q.zeilen[i]);return out;
}
const WIRKUNG=Object.freeze({verboten:'Verbot',pflicht:'Pflicht',grenze:'Grenze',erlaubt:'erlaubt',hinweis:'Hinweis'});
const wirkungVon=f=>WIRKUNG[f.wirkung]&&!(f.wirkung==='hinweis'&&['nutzung','bauweise','haustyp','dachform','firstrichtung'].includes(f.art))?f.wirkung==='erlaubt'&&/\bnur\b|ausschlie(ß|ss)lich/i.test(s(f.kurz)||s(f.wert))?'pflicht':f.wirkung:(t=>/unzul(ä|ae)ssig|nicht (zul(ä|ae)ssig|gestattet|erlaubt)|ausgeschlossen|keine? .*zul|^keine?\b/i.test(t)?'verboten':/h(ö|oe)chstens|maximal|\bmax\b|mindestens|bis zu|≤|≥|nur innerhalb|nur in\b|\d+ ?bis ?\d+/i.test(t)||['grz','gfz','vollgeschosse','th','gh','wohnungen','neigung'].includes(f.art)?'grenze':/muss|m(ü|ue)ssen|verpflicht|(ist|sind) zu\b|herzustellen|zu pflanzen|anzulegen|g(ä|ae)rtnerisch/i.test(t)?'pflicht':/zul(ä|ae)ssig|erlaubt|d(ü|ue)rfen|gestattet/i.test(t)?'erlaubt':['dachform','haustyp','bauweise','nutzung','firstrichtung'].includes(f.art)?'pflicht':'hinweis')(s(f.wert)+' '+s(f.quelle?.zitat));
/* Das Feld für die Rechnung aus den gezeichneten Flächen und dem, was je Baufenster bestätigt ist. */
function feldAus(state){
  const {regeln,je,offen}=regelnAus(state),fl=state.flaechen||[],alle=je['*']||{},von=a=>fl.filter(f=>f.art===a&&f.p?.length>2);
  // Ein Baufenster, das in dieser Studie frei bleibt (etwa weil es jemand anderem gehört), rechnet nicht mit.
  const baufenster=von('baufenster').filter(f=>!f.aus).map((f,i)=>{const e={...alle,...(je[f.id]||{})};return {id:f.id,name:f.name||'BF '+(i+1),haus:f.haus||'',p:linksherum(f.p),th:e.th??null,gh:e.gh??null,we:e.we??null,zonen:von('zone').filter(q=>gemeinsam(q.p,f.p)>1).map(q=>({id:q.id,p:linksherum(q.p),gh:je[q.id]?.gh??z(q.gh),name:q.name})).filter(q=>q.gh!==null),ohneHoehe:von('zone').filter(q=>gemeinsam(q.p,f.p)>1&&(je[q.id]?.gh??z(q.gh))===null).length}});
  const hp=fl.filter(f=>f.art==='hoehe'&&f.p?.length===1&&z(f.z)!==null).map(f=>({x:f.p[0][0],y:f.p[0][1],z:z(f.z)}));
  return {feld:{zusammen:!!state.grundlage?.zusammen,gelaende:hp.length?gelaendeAus(hp):state.ort?.gelaende?{a:0,b:0,c:0,n:0,r:state.ort.gelaende}:gelaendeAus([],Number(state.grundlage?.gelaende)||0),grundstuecke:von('grundstueck').map(f=>linksherum(f.p)),oeffentlich:[...von('strasse'),...von('gewaesser')].map(f=>linksherum(f.p)),nachbarn:von('nachbar').map(f=>({p:linksherum(f.p),h:z(f.h)??(Number(state.grundlage?.gelaende)||0)+8})),baufenster},regeln,offen};
}
// Eine Befreiung steht beim Namen: was abweicht, und um wie viel.
const befreiungen=p=>p.filter(x=>!x.gut&&['zone','gh','th','neigung','dachform','vollgeschosse','grz','gfz','baufenster','we','anbau'].includes(x.art)).map(x=>(x.wer?x.wer+': ':'')+x.text);


// ---------- Der Stand einer Studie ----------
const LEER=()=>({version:1,grundlage:{land:'BY',gross:false,nord:0,breite:48.4,blick:null,gelaende:0,bezug:null,zusammen:false},bild:null,flaechen:[],festsetzungen:[],vorgaben:{eg:null,hoehe:3,gg:false,tief:15,wohnung:95,anbau:false,schritt:1,befreiung:{}},wichtig:{bgf:2,blick:0,verbauung:2,sonnig:1,frei:0,av:1},ergebnis:null,varianten:[],blatt:{zeigen:[],empfehlung:null,text:'',kosten:null,zeit:true},versatz:[0,0]});
const obj=o=>o&&typeof o==='object'&&!Array.isArray(o)?o:{};
/* Was gespeichert ist, in eine vollständige Form gebracht; Unbekanntes bleibt draußen, damit alte und kaputte Stände öffnen. */
function normal(st){
  const l=LEER(),q=obj(st),dinge=x=>(Array.isArray(x)?x:[]).filter(u=>u&&typeof u==='object').slice(0,80),pt=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite),id=x=>/^[\w-]{1,40}$/.test(s(x)),g={...l.grundlage,...obj(q.grundlage)};
  const flaechen=(Array.isArray(q.flaechen)?q.flaechen:[]).filter(f=>f&&id(f.id)&&s(f.art)&&Array.isArray(f.p)&&f.p.every(pt)&&(f.art==='hoehe'?f.p.length===1:f.p.length>2)).slice(0,400).map(f=>({...f,name:s(f.name).slice(0,60)}));
  const festsetzungen=(Array.isArray(q.festsetzungen)?q.festsetzungen:[]).filter(f=>f&&id(f.id)&&ART.has(f.art)).slice(0,400).map(f=>({...f,wert:s(f.wert).slice(0,400),gilt:s(f.gilt)||'alle',stand:['gelesen','bestaetigt','verworfen'].includes(f.stand)?f.stand:'gelesen'}));
  const haus=h=>h&&id(h.id)&&[h.x,h.y,h.l,h.b,h.traufe,h.eg].every(Number.isFinite)&&h.l>1&&h.b>1&&DACH[h.dach?.form],varianten=(Array.isArray(q.varianten)?q.varianten:[]).filter(v=>v&&id(v.id)&&Array.isArray(v.haeuser)&&v.haeuser.length&&v.haeuser.every(haus)).slice(0,40).map(v=>({...v,name:s(v.name).slice(0,80)}));
  return {...l,...q,version:1,grundlage:g,bild:q.bild&&id(q.bild.file_id)&&q.bild.m>0?q.bild:null,flaechen,festsetzungen,varianten,vorgaben:{...l.vorgaben,...obj(q.vorgaben),befreiung:obj(obj(q.vorgaben).befreiung)},wichtig:{...l.wichtig,...obj(q.wichtig)},ergebnis:q.ergebnis&&Array.isArray(q.ergebnis.vorschlaege)?q.ergebnis:null,blatt:{...l.blatt,...obj(q.blatt),zeigen:(Array.isArray(obj(q.blatt).zeigen)?q.blatt.zeigen:[]).filter(id)},versatz:pt(q.versatz)?q.versatz:[0,0],ort:ortAus(q.ort),unterlagen:dinge(q.unterlagen),verweise:dinge(q.verweise),gesehen:(Array.isArray(q.gesehen)?q.gesehen:[]).map(s).slice(0,20)};
}
// Der Ort mit seinem Gelände: nur, was sich rechnen lässt.
function ortAus(o){if(!o||typeof o!=='object'||!Array.isArray(o.punkt)||!o.punkt.every(Number.isFinite))return null;const r=o.gelaende,gut=r&&[r.x0,r.y0,r.s,r.h0].every(Number.isFinite)&&r.s>0&&r.nx>1&&r.ny>1&&Array.isArray(r.z)&&r.z.length===r.nx*r.ny&&r.z.every(Number.isFinite);return {...o,text:s(o.text).slice(0,160),flst:Array.isArray(o.flst)?o.flst.slice(0,40):[],gelaende:gut?r:null}}
/* Das größte Rechteck in einem Grundstück mit Abstand zu allen Grenzen: das Baufenster, wenn kein Bebauungsplan eines zeigt. Richtungen aus den
   Grenzen; je Richtung ein Raster, darin das größte freie Rechteck. vorn: die Straße als Vieleck; tiefer als «tief» wird es von dort aus nicht. */
function groesstesRechteck(p,rand=3,{tief=0,vorn=null}={}){
  const q=linksherum(p),n=q.length,winkel=[...new Set(q.map((a,i)=>{const b=q[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return l>4?Math.round((((Math.atan2(b[1]-a[1],b[0]-a[0])/RAD)%90)+90)%90*2)/2:null}).filter(x=>x!==null))].slice(0,12);let best=null;
  for(const w of winkel){
    const e=drehe(q,-w),xs=e.map(c=>c[0]),ys=e.map(c=>c[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),r=Math.max(.5,Math.sqrt((x1-x0)*(y1-y0)/5200)),nx=Math.floor((x1-x0)/r),ny=Math.floor((y1-y0)/r);if(nx<4||ny<4)continue;
    const frei=[];for(let j=0;j<=ny;j++){const z=new Uint8Array(nx+1);for(let i=0;i<=nx;i++){const c=[x0+i*r,y0+j*r];z[i]=innen(c,e)&&e.every((a,k)=>abstand(c,a,e[(k+1)%n])>=rand-1e-6)?1:0}frei.push(z)}
    const h=new Int32Array(nx+1);for(let j=0;j<=ny;j++){for(let i=0;i<=nx;i++)h[i]=frei[j][i]?h[i]+1:0;const st=[];for(let i=0;i<=nx+1;i++){const v=i<=nx?h[i]:0;let von=i;while(st.length&&st.at(-1)[1]>=v){const [a,hh]=st.pop();von=a;const l=(i-1-a)*r,b=(hh-1)*r;if(l>=6&&b>=6){let f=l*b;if(f>(best?.f||0)){const X=x0+a*r,Y=y0+(j-hh+1)*r;best={f,w,e,k:[X,Y,X+l,Y+b]}}}}st.push([von,v])}}
  }
  if(!best)return null;
  // Das Raster ist grob: jede Seite rückt noch nach außen, bis sie den Abstand wirklich berührt.
  const {w,e,k}=best,frei=([a,c,d,f])=>{for(const [u,v] of [[[a,c],[d,c]],[[d,c],[d,f]],[[d,f],[a,f]],[[a,f],[a,c]]]){const n0=Math.max(1,Math.ceil(Math.hypot(v[0]-u[0],v[1]-u[1])/1.5));for(let i=0;i<=n0;i++){const q0=[u[0]+(v[0]-u[0])*i/n0,u[1]+(v[1]-u[1])*i/n0];if(!innen(q0,e)||e.some((x,j)=>abstand(q0,x,e[(j+1)%n])<rand-1e-6))return false}}return true};
  if(frei(k))for(const st of [.4,.2,.1,.05,.02])for(let nochmal=true,z0=0;nochmal&&z0<8;z0++){nochmal=false;for(let i=0;i<4;i++){const t=[...k];t[i]+=i<2?-st:st;if(frei(t)){k.splice(0,4,...t);nochmal=true}}}
  let b=drehe([[k[0],k[1]],[k[2],k[1]],[k[2],k[3]],[k[0],k[3]]],w);
  // Tiefer als «tief» baut niemand: das Rechteck rückt an die Seite, die der Straße am nächsten liegt.
  if(tief>0&&vorn){const l=Math.hypot(b[1][0]-b[0][0],b[1][1]-b[0][1]),t=Math.hypot(b[3][0]-b[0][0],b[3][1]-b[0][1]),mitteVon=i=>{const a=b[i],c=b[(i+1)%4],m=[(a[0]+c[0])/2,(a[1]+c[1])/2];return vorn.length>2?amRand(m,vorn):Math.hypot(m[0]-vorn[0],m[1]-vorn[1])},i=[0,1,2,3].sort((x,y)=>mitteVon(x)-mitteVon(y))[0],hin=i%2?l:t;if(hin>tief){const a=b[i],c=b[(i+1)%4],d=b[(i+2)%4],e=b[(i+3)%4],k=tief/hin;b=[a,c,[c[0]+(d[0]-c[0])*k,c[1]+(d[1]-c[1])*k],[a[0]+(e[0]-a[0])*k,a[1]+(e[1]-a[1])*k]]}}
  return b.map(c=>[Math.round(c[0]*100)/100,Math.round(c[1]*100)/100]);
}
/* Ein großes Baufenster in mehrere: jedes so lang wie die längeren Häuser ringsum und eine Haustiefe tief, dazwischen Platz für zwei
   Abstandsflächen. So entstehen Häuser, wie sie hier stehen, und kein Riegel über das ganze Grundstück. */
function teileFenster(p,{lang=24,tief=15,luecke=7,hoechstens=6}={}){
  const q=alsRechteck(p);if(!q||q.voll<.98)return [p];const zahl=(l,m)=>{let n=Math.max(1,Math.round((l+luecke)/(m+luecke)));if((l-(n-1)*luecke)/n>m*1.5)n++;while(n>1&&(l-(n-1)*luecke)/n<9)n--;return n};let nl=zahl(q.l,Math.max(14,lang)),nb=q.b>2*10+luecke?zahl(q.b,tief):1;while(nl*nb>Math.max(1,hoechstens))nb>1&&nb>=nl?nb--:nl--;const l=(q.l-(nl-1)*luecke)/nl,b=(q.b-(nb-1)*luecke)/nb,c=Math.cos(q.dreh*RAD),s0=Math.sin(q.dreh*RAD),out=[];
  if(nl*nb<2)return [p];for(let j=0;j<nb;j++)for(let i=0;i<nl;i++){const u=-q.l/2+l/2+i*(l+luecke),v=-q.b/2+b/2+j*(b+luecke);out.push(rechteck({x:q.x+u*c-v*s0,y:q.y+u*s0+v*c,l,b,dreh:q.dreh}).map(a=>a.map(w=>Math.round(w*100)/100)))}return out;
}
/* Was für die Suche noch fehlt, in Sätzen; leer heißt: es kann losgehen. */
function fehlt(state,{feld,regeln,offen}=feldAus(state)){
  const out=[];if(!feld.grundstuecke.length)out.push('Das Grundstück ist noch nicht gezeichnet.');if(!feld.baufenster.length)out.push('Es gibt noch kein Baufenster.');
  const ohne=feld.baufenster.filter(b=>b.gh===null&&b.th===null);if(feld.baufenster.length&&ohne.length)out.push((ohne.length===feld.baufenster.length?'Die Gebäudehöhe':'Die Gebäudehöhe für '+ohne.map(b=>b.name).join(', '))+' fehlt; bis dahin zählt die Zahl der Geschosse.');
  const zone=feld.baufenster.filter(b=>b.ohneHoehe);if(zone.length)out.push('Die Zone in '+zone.map(b=>b.name).join(', ')+' hat noch keine Höhe und zählt darum nicht.');
  if(!regeln.dachform.length)out.push('Die Dachform ist nicht festgesetzt: gerechnet wird mit dem Satteldach.');
  if(offen.length)out.push(offen.length===1?'Bei einer Festsetzung ist unklar, für welches Baufenster sie gilt.':'Bei '+offen.length+' Festsetzungen ist unklar, für welches Baufenster sie gelten.');
  return out;
}
const bereit=f=>f.grundstuecke.length>0&&f.baufenster.length>0;
/* Die Vorgaben der Suche aus dem Stand: ohne Eintrag liegt das EG 15 cm über dem Gelände vor dem ersten Baufenster. */
function vorgabenAus(state,feld,regeln){
  const v=state.vorgaben||{},je={};
  for(const b of feld.baufenster){const c=mitte(b.p),hoch=gelaendeAn(feld.gelaende,c[0],c[1]);je[b.id]={eg:z(v.eg)??Math.round((hoch+.15)*100)/100,befreiung:z(v.befreiung?.[b.id])||0}}
  return {hoehe:z(v.hoehe)||3,gg:!!v.gg,gelaende:0,schritt:z(v.schritt)||1,tief:z(v.tief)||0,first:v.first==='l'||v.first==='b'?[v.first]:null,anbau:v.anbau&&regeln.anbau?regeln.anbau:null,je};
}
const api={erklaert,wertText,gegenstand,gruppen,wichtigste,stellplatzRegeln,stellplaetze,rangVon,unterlageArt,fehlendeZiffern,verweisArt,fehlendeUnterlagen,zaehlt,groesstesRechteck,teileFenster,zweifel,fremd,THEMEN,WIRKUNG,wirkungVon,rasterAn,LEER,normal,fehlt,bereit,vorgabenAus,gelaendeAus,gelaendeAn,einruecken,flaeche,mitte,innen,liegtIn,schneide,teile,gemeinsam,dreiecke,ueberlapp,drehe,rechteck,alsRechteck,wandAus,abstand,amRand,linksherum,LAND,faktor,spanne,steigung,first,istGiebel,ecken,anbauEcken,unten,ebenen,bgf,grundflaeche,rauminhalt,huelle,wandhoehe,tiefe,abstandsflaechen,ueberdeckung,aufGrundstueck,grundVon,ausnutzung,sonne,TAGE,richtung,azimut,richtungsName,koerper,hoeheAn,frei,sonnenstunden,pruefe,wohnungen,wohnflaeche,fensterNach,verbauung,kennzahlen,KRITERIEN,hoechsteTraufe,haeuserIn,einpassen,suche,sucheSchritte,vorschlaege,werten,schritt,warumNicht,laengs,ARTEN,ART,RECHNET,regelnAus,feldAus,befreiungen,DACH,nutzungAus,dachAus,zahlVon:z,rund};
root.TBA_MACHBARKEIT=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
