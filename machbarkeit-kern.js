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
// Diese drei laufen in jeder Suche millionenfach: ohne Zerlegen, ohne Zwischenlisten.
function abstand(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,t=l?klemme(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l,0,1):0,u=p[0]-a[0]-t*dx,v=p[1]-a[1]-t*dy;return Math.sqrt(u*u+v*v)}
function amRand(p,poly){let m=Infinity;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const d=abstand(p,poly[j],poly[i]);if(d<m)m=d}return m}
function innen(p,poly,tol=.02){const x=p[0],y=p[1];let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c||amRand(p,poly)<=tol}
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

// ---------- Landesrecht (gelesen am 22. und 24.12.2026) ----------
/* Abstandsflächen und Vollgeschosse nach der Bauordnung jedes Landes. Was hier nicht steht, ist wie im Muster (Musterbauordnung § 6, Fassung 27.09.2024).
   faktor, faktorNutzung (je Baugebiet), min   Tiefe = Faktor · H, mindestens min; schmal: vor schmalen Wänden weniger
   fest        Tiefe je Gebäudeklasse statt eines Faktors
   klein       vor Häusern der Klassen 1 und 2 mit höchstens drei oberirdischen Geschossen genügt min; wohnen: nur vor Wohngebäuden
   dach        (Neigung, Faktor) → Anteil der Dachhöhe, der über einer Traufwand zählt
   giebel      (Neigung, Breite, Höhe, Haus) → Anteil der Giebelhöhe; null: Der Giebel zählt in seiner Form, giebelFrei: ohne die Spitze, die schmaler ist
   gauben      (Haus, Seite) → welche Gaube eine eigene Wand ist und wie viel Höhe alle zusammen bringen; ohne: jede ist eine Wand hinter der Fassade
   rund, winkel, runde   gemessen wird von jedem Punkt, auch um die Ecke; bis zu welchem Winkel zwei Häuser Abstand halten; auf dieses Maß abgerundet
   vorbau      was ein Balkon darf, ohne zu zählen; rest: so viel Abstand muss einer behalten, der zu nah kommt
   voll        Vollgeschoss: Anteil der Fläche mit licht (2,30 m), keller: so weit muss die Decke über dem Gelände liegen */
const drittel=w=>w>=70?1:1/3,steil=anteil=>w=>w>70?1:w>45?anteil:0;
// Jeder Punkt der Dachhaut zählt für sich: Erst ein sehr steiles Dach (bei 0,4 H über 68°) braucht mehr als die Wand darunter.
const punktweise=(w,fk)=>Math.max(0,1-1/(fk*Math.tan(w*RAD)));
const gaubenBreite=(h,i)=>(h.gauben||[]).reduce((a,g)=>a+(g.seite===i?g.b:0),0);
// Gauben zählen erst, wenn sie zusammen breiter sind als die halbe Wand, dann das ganze Dach zu einem Anteil. Bündig mit der Fassade sind sie Wand.
const halbeWand=anteil=>(h,i)=>({wand:g=>(g.u||0)<.05,plus:gaubenBreite(h,i)>seitenLaenge(h,i)/2+EPS?steigung(h)*anteil:0});
// Hessen: Wand ist eine Gaube bis 0,50 m hinter der Fassade oder wenn alle zusammen mehr als die halbe Wand einnehmen; ab einem Fünftel zählt ihre Höhe zu einem Drittel.
const gaubenHE=(h,i)=>{const b=gaubenBreite(h,i),l=seitenLaenge(h,i),hoch=Math.max(0,...(h.gauben||[]).map(g=>{const m=g.seite===i?gaubeMass(h,g):null;return m?m.zf-m.z0:0}));return {wand:g=>(g.u||0)<=.5+EPS||b>l/2+EPS,plus:h.dach.neigung<=45&&b>l/5+EPS&&b<=l/2+EPS?hoch/3:0}};
// Rheinland-Pfalz: Ein Giebel, der in ein Dreieck von 8 m Breite und 4 m Höhe passt, zählt nicht, solange keine Gaube näher als 1,50 m daran steht.
const giebelRP=(w,b,d,h)=>w>70?1:b<=8+EPS&&d<=4+EPS&&!(h.gauben||[]).some(g=>seitenLaenge(h,g.seite)/2-Math.abs(g.x)-g.b/2<1.5-EPS)?0:1/3;
const MUSTER={faktor:.4,faktorNutzung:{GE:.2,GI:.2},min:3,klein:{wohnen:true},dach:drittel,giebel:null,vorbau:{je:null,anteil:1/3,tief:1.5,grenze:2},voll:{anteil:2/3,keller:1.4}},land=(name,quelle,satz,mehr={})=>({...MUSTER,name,quelle,satz,...mehr});
const KLEIN='Vor Häusern mit höchstens zwei Wohnungen, 400 m² und drei Geschossen genügen 3 m.',PUNKT='Jeder Punkt der Dachhaut zählt für sich: Ein Dach bis 68° braucht nicht mehr Abstand als die Wand darunter, der Giebel zählt in seiner Form.',DRITTEL='Das Dach zählt zu einem Drittel, der Giebel in seiner Form.';
const LAND=Object.freeze({
  BW:{name:'Baden-Württemberg',quelle:'§ 5 LBO Baden-Württemberg, Fassung 16.03.2026',satz:'0,4 H, mindestens 2,50 m. Giebel und Dächer über 45° zählen zu einem Viertel.',faktor:.4,faktorNutzung:{MK:.2,MD:.2,MDW:.2,MU:.2,WB:.2,GE:.125,GI:.125,SO:.125},min:2.5,schmal:{breite:5,min:2},dach:w=>w>70?1:w>45?.25:0,giebel:()=>.25,gaubeAnWand:true,vorbau:{je:5,anteil:null,tief:1.5,grenze:2},voll:{anteil:.75,keller:1.4}},
  // Bayern seit 01.02.2021 (Vollzugshinweise des Ministeriums): Die Giebelwand ist eine Wand wie jede andere, ihre Abstandsfläche hat die Form des Giebels; Gauben zählen.
  BY:{name:'Bayern',quelle:'Art. 6 BayBO, Abs. 1 bis 7 in der Fassung ab 01.05.2026',satz:'0,4 H, mindestens 3 m. Dächer bis 70° zählen zu einem Drittel, der Giebel in seiner Form.',faktor:.4,faktorNutzung:{GE:.2,GI:.2},min:3,dach:w=>w>70?1:1/3,giebel:null,vorbau:{je:5,anteil:1/3,tief:1.5,grenze:2},voll:{anteil:2/3,keller:1.2},
    grossstadt:{faktor:1,min:3,halb:16,dach:w=>w>70?1:w>45?1/3:0,giebel:w=>w>70?1:1/3,gaubeFrei:(h,g)=>g.b<=5&&g.b*g.s<=4&&g.s<=2.5&&(h.gauben||[]).filter(x=>x.seite===g.seite).reduce((a,x)=>a+x.b,0)<=seitenLaenge(h,g.seite)/3+EPS,satz:'In Gemeinden über 250.000 Einwohnern gilt 1 H, wo Gebäude der Klassen 1 bis 3 die Umgebung prägen; vor bis zu zwei Wänden bis 16 m Länge genügt die Hälfte (Art. 6 Abs. 5a BayBO).'}},
  BE:land('Berlin','§ 6 BauO Bln, geltend ab 23.07.2026','0,4 H, mindestens 3 m. '+PUNKT+' '+KLEIN,{dach:punktweise,klein:{},paragraf34:'kleiner'}),
  // Vollgeschoss nach § 2 Abs. 4 BbgBO in der Fassung von 2008, die dafür weiter gilt: jedes oberirdische Geschoss, in dem ein Aufenthaltsraum möglich ist.
  BB:land('Brandenburg','§ 6 BbgBO, geändert am 29.06.2026','0,4 H, mindestens 3 m. '+PUNKT+' '+KLEIN+' Als Vollgeschoss zählt jedes nutzbare Geschoss, auch unter dem Dach.',{dach:punktweise,klein:{},vorbau:{je:5,anteil:null,tief:2,grenze:2},voll:{anteil:0,keller:1.4}}),
  HB:land('Bremen','§ 6 BremLBO vom 29.05.2024','0,4 H, mindestens 3 m. '+DRITTEL+' '+KLEIN+' Den Nachbarn schützen nur drei Viertel der Tiefe, mindestens 2,50 m.',{klein:{},vorbau:{je:null,anteil:1/3,tief:1.6,grenze:2},paragraf34:'keine'}),
  HH:land('Hamburg','§ 6 HBauO, geltend ab 01.01.2026','0,4 H, mindestens 2,50 m. '+DRITTEL,{min:2.5,klein:null,vorbau:{je:null,anteil:1/3,tief:1.5,grenze:2.5}}),
  HE:land('Hessen','§ 6 HBO, geltend ab 14.10.2025','0,4 H, mindestens 2,50 m, auf 0,10 m abgerundet. Dächer über 45° zählen zu einem Drittel, vor dem Giebel die mittlere Wandhöhe.',{min:2.5,klein:null,runde:.1,dach:steil(1/3),giebel:()=>.5,gauben:gaubenHE,voll:{anteil:.75,keller:1.4}}),
  // Feste Tiefen seit 12.06.2026. Für Gewerbe- und Industriegebiete nennt das Gesetz daneben 0,2 H, ohne zu sagen, was vorgeht: gerechnet wird mit der festen Tiefe.
  MV:land('Mecklenburg-Vorpommern','§ 6 LBauO M-V, geltend ab 12.06.2026','Feste Tiefen: 3 m bis Gebäudeklasse 3, 4 m in Klasse 4, 5 m in Klasse 5.',{fest:{1:3,2:3,3:3,4:4,5:5},klein:null,paragraf34:'kleiner'}),
  NI:land('Niedersachsen','§§ 5 und 7 NBauO, 0,4 H seit 01.07.2024','0,4 H, mindestens 3 m, auf 0,10 m abgerundet. Gemessen wird von jedem Punkt des Hauses, auch um die Ecke; Giebelspitzen bis 6 m Breite zählen nicht.',{klein:null,runde:.1,dach:punktweise,giebelFrei:6,rund:true,winkel:90,vorbau:{je:null,anteil:1/3,tief:1.5,grenze:2,rest:t=>Math.max(t*2/3,t-1.5)},voll:{anteil:2/3,keller:1.4,licht:2.2}}),
  NW:land('Nordrhein-Westfalen','§ 6 BauO NRW 2018, geltend ab 01.09.2026','0,4 H, mindestens 3 m. Giebel und Dächer über 45° zählen zu einem Drittel. '+KLEIN,{faktorNutzung:{GE:.2,GI:.2,MK:.25},dach:steil(1/3),giebel:w=>w>70?1:1/3,gauben:halbeWand(1/3),vorbau:{je:null,anteil:1/3,tief:1.6,grenze:2},voll:{anteil:.75,keller:1.6}}),
  RP:land('Rheinland-Pfalz','§ 8 LBauO, geändert am 19.11.2025','0,4 H, mindestens 3 m. Dächer über 45° zählen zu einem Drittel, Giebel auch, kleine bis 8 m Breite und 4 m Höhe nicht.',{faktorNutzung:{GE:.25,GI:.25},klein:null,dach:steil(1/3),giebel:giebelRP,gauben:halbeWand(1/3),voll:{anteil:.75,keller:1.4}}),
  SL:land('Saarland','§ 7 LBO, geändert am 27.08.2025','0,4 H, mindestens 3 m. Giebel und Dächer über 45° zählen zu einem Drittel. '+KLEIN,{dach:steil(1/3),giebel:w=>w>=70?1:1/3,gauben:halbeWand(1/3),voll:{anteil:.75,keller:1.4}}),
  SN:land('Sachsen','§ 6 SächsBO, geltend ab 19.03.2024','0,4 H, mindestens 3 m. '+DRITTEL+' '+KLEIN),
  ST:land('Sachsen-Anhalt','§ 6 BauO LSA, geltend ab 24.01.2026','0,4 H, mindestens 3 m. '+DRITTEL+' '+KLEIN,{voll:{anteil:2/3,keller:1.6}}),
  SH:land('Schleswig-Holstein','§ 6 LBO Schleswig-Holstein, Fassung 05.07.2024','0,4 H, mindestens 3 m. Dächer über 45° zählen zu einem Viertel, der Giebel in seiner Form. '+KLEIN,{dach:steil(.25),gauben:halbeWand(.25),voll:{anteil:.75,keller:1.4},paragraf34:'kleiner'}),
  TH:land('Thüringen','§ 6 ThürBO vom 02.07.2024','0,4 H, mindestens 3 m. '+PUNKT+' '+KLEIN,{dach:punktweise,klein:{},vorbau:{je:null,anteil:1/3,tief:1.6,grenze:2},paragraf34:'keine'}),
  andere:land('Bundesland nicht gewählt','Musterbauordnung, § 6','0,4 H, mindestens 3 m. '+DRITTEL+' '+KLEIN,{muster:true})
});
const WINKEL=75;   // Wände, die steiler zueinander stehen, dürfen sich überdecken; in Niedersachsen gilt das zwischen zwei Häusern nicht
// Das Abstandsflächenrecht, das für diese Regeln gilt; in großen Städten mit eigener Vorschrift deren Werte.
const recht=r=>{const L=LAND[r?.land??'BW']||LAND.andere;return r?.gross&&L.grossstadt&&!['GE','GI','MK','MU'].includes(r.nutzung)?{...L,...L.grossstadt}:L};

// ---------- Baukörper ----------
/* haus: {id,name,bf,x,y,l,b,dreh,eg,gelaende,hoehe,gg:true|false,dach:{form:'sattel'|'walm'|'flach',neigung,first:'l'|'b'},traufe,
   anbau:{seite,l,t,geschosse}|null,gauben:[{seite,x,b,s,u,art}],balkone:[{seite,ebene,x,b,t}],quer:[{seite,x,b,t,s}]}. first 'l' heißt: der First läuft in Richtung l. */
const spanne=h=>h.dach.form==='flach'?0:h.dach.first==='l'?h.b:h.l;
const steigung=h=>h.dach.form==='flach'?0:spanne(h)/2*Math.tan(h.dach.neigung*RAD);
const first=h=>h.traufe+steigung(h);
const istGiebel=(h,i)=>h.dach.form==='sattel'&&(h.dach.first==='l'?i%2===1:i%2===0);
/* Mit schrägem Umriss (h.um, umriss.js; aus dem Skizzenbuch): Er zählt statt des Rechtecks, l und b sind dann sein Kasten. Immer mit Flachdach, ohne
   Gauben, Balkone und Vorbau. */
const U=root.TBA_UMRISS||(typeof require!=='undefined'?require('./umriss.js'):null);
// Querhäuser (h.quer, machbarkeit-quer.js): ein Baukörper mit eigenem Giebel quer zum First, vor der Fassade oder bündig mit ihr
const Q=root.TBA_MB_QUER||(typeof require!=='undefined'?require('./machbarkeit-quer.js'):null);
const ecken=h=>h.um?drehe(h.um.map(([x,y])=>[h.x+x,h.y+y]),h.dreh,[h.x,h.y]):rechteck(h);
// Wo Name und Fläche eines Hauses stehen
const mitteVon=h=>h.um?U.innerst(ecken(h)):[h.x,h.y];
const standflaeche=h=>h.um?U.flaeche(h.um):h.l*h.b,umfang=h=>h.um?U.umfang(h.um):2*(h.l+h.b);
const unten=h=>h.gg?h.eg-h.hoehe:h.eg;
const ebenenName=['Gartengeschoss','EG','1. OG','2. OG','3. OG','4. OG','5. OG'];
// Breite im Dachraum, in der über dem Boden noch die lichte Höhe steht.
const dachBreite=(h,ueber,licht)=>{const w=spanne(h),fehlt=licht-ueber;return fehlt<=0?w:klemme(w-2*fehlt/Math.tan(h.dach.neigung*RAD),0,w)};
/* Flächen je Ebene (BGF, wo die lichte Höhe steht) und welche Ebenen Vollgeschosse sind. raum: Dort ist ein Aufenthaltsraum möglich, unter der Schräge also
   die lichte Höhe über mindestens der Hälfte dessen, was höher als 1,50 m ist, beides mit 0,30 m für das Dach; ein Spitzboden ist damit kein Geschoss. */
function ebenen(h,{licht=2.3,land='BW'}={}){
  const out=[],quer=!!h.quer?.length,grund=standflaeche(h)+(quer?Q.grundflaeche(h):0),V=LAND[land]?.voll||LAND.andere.voll,oben=first(h);
  for(let i=h.gg?-1:0;i<20;i++){
    const boden=h.eg+i*h.hoehe,ueber=h.traufe-boden;if(oben-boden<licht-EPS&&i>=0)break;if(h.dach.form==='flach'&&ueber<licht-EPS)break;
    const mit=hoch=>{if(ueber>=hoch-EPS)return grund;const w=dachBreite(h,ueber,hoch),q=h.dach.first==='l'?h.l:h.b;return (h.dach.form==='walm'?w*Math.max(0,q-(spanne(h)-w)):w*q)+gaubenFlaeche(h,boden,hoch)+(quer?Q.flaeche(h,boden,hoch):0)},f=mit(licht),fv=V.licht&&V.licht!==licht?mit(V.licht):f;
    if(f<grund*.03)break;
    const an=h.anbau&&i-(h.gg?-1:0)<h.anbau.geschosse?h.anbau.l*h.anbau.t:0,decke=Math.min(boden+h.hoehe,oben),darunter=out.length?out.at(-1).haupt:grund,oberirdisch=boden>=h.gelaende-.5||decke-h.gelaende>V.keller,raum=ueber>=licht-EPS||mit(licht+.3)>=mit(1.8)/2-EPS;
    // Vollgeschoss: genug Höhe über genug Fläche; ein Geschoss am Hang nur, wenn seine Decke weit genug über dem Gelände liegt.
    out.push({ebene:i,name:ebenenName[i+1]||i+'. OG',boden,flaeche:f+an,haupt:f,oberirdisch,raum,voll:(fv>=darunter*V.anteil-EPS||fv>=grund*V.anteil-EPS)&&oberirdisch&&(V.anteil>0||raum)});
  }
  if(h.dach.form!=='flach'&&out.length>1&&out.at(-1).haupt<grund*.999&&out.at(-1).boden>=h.traufe-.6*h.hoehe)out.at(-1).name='Dachgeschoss';
  return out;
}
const bgf=(h,o)=>ebenen(h,o).reduce((a,e)=>a+e.flaeche,0);
const grundflaeche=h=>standflaeche(h)+(h.quer?.length?Q.grundflaeche(h):0)+(h.anbau?h.anbau.l*h.anbau.t:0)+(h.balkone||[]).reduce((a,k)=>a+k.b*k.t,0);
function rauminhalt(h){const g=standflaeche(h),k=g*(h.traufe-unten(h)),d=steigung(h),sp=spanne(h),q=h.dach.first==='l'?h.l:h.b,dach=h.dach.form==='sattel'?sp*q*d/2:h.dach.form==='walm'?d*(sp*(q-sp)/2+sp*sp/3):0;return k+dach+gaubenMasse(h).raum+(h.quer?.length?Q.masse(h,unten(h)).raum:0)+(h.anbau?h.anbau.l*h.anbau.t*h.anbau.geschosse*h.hoehe:0)}
function huelle(h){const g=standflaeche(h),w=umfang(h)*(h.traufe-unten(h)),sp=spanne(h),d=steigung(h),dach=h.dach.form==='flach'?g:g/Math.cos(h.dach.neigung*RAD)+(h.dach.form==='sattel'?sp*d:0);return g+w+dach+gaubenMasse(h).huelle+(h.quer?.length?Q.masse(h,unten(h)).huelle:0)+(h.anbau?(h.anbau.l+2*h.anbau.t)*h.anbau.geschosse*h.hoehe+h.anbau.l*h.anbau.t:0)}
// Der Anbau als eigenes Rechteck, mittig vor einer Wand (Seite 0 bis 3).
function anbauEcken(h){
  if(!h.anbau)return null;const e=ecken(h),w=wandAus(e,h.anbau.seite),m=[(w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2],r=[(w.b[0]-w.a[0])/w.l,(w.b[1]-w.a[1])/w.l],k=h.anbau.l/2,t=h.anbau.t;
  return [[m[0]-r[0]*k,m[1]-r[1]*k],[m[0]+r[0]*k,m[1]+r[1]*k],[m[0]+r[0]*k+w.n[0]*t,m[1]+r[1]*k+w.n[1]*t],[m[0]-r[0]*k+w.n[0]*t,m[1]-r[1]*k+w.n[1]*t]];
}

// ---------- Gauben (22.12.2026) ----------
/* Eine Gaube steht auf einer Traufseite: x ist ihre Mitte entlang der Wand (0 in der Hausmitte), b die Breite, s die Höhe ihrer Stirn über der
   Dachhaut, u wie weit sie hinter der Außenwand steht. Ihr Dach läuft, bis es das Hauptdach trifft. */
const GAUBE=Object.freeze({flach:'Flachdachgaube',schlepp:'Schleppgaube',giebel:'Giebelgaube'}),SCHLEPPNEIGUNG=12;
const traufseiten=h=>h.dach.form==='flach'?[]:h.dach.first==='l'?[0,2]:[1,3],seitenLaenge=(h,i)=>h.um?U.seite(h.um,i).l:i%2?h.b:h.l;
// Ein Punkt am Haus: x entlang der Seite, u von der Wand nach innen (nach außen negativ).
function anSeite(h,i,x,u){const q=i===0?[x,-h.b/2+u]:i===2?[x,h.b/2-u]:i===1?[h.l/2-u,x]:[-h.l/2+u,x];return drehe([[h.x+q[0],h.y+q[1]]],h.dreh,[h.x,h.y])[0]}
/* Höhen und Tiefe einer Gaube: z0 Dachhaut unter der Stirn, zv Oberkante der Stirn, zf höchster Punkt, ue wo die Traufe, u1 wo der oberste Punkt
   ihres Dachs das Hauptdach trifft. null, wenn sie an dieses Dach nicht passt. */
function gaubeMass(h,g){
  if(!traufseiten(h).includes(g.seite)||!(h.dach.neigung>5)||!(g.b>0)||!(g.s>0))return null;
  const t=Math.tan(h.dach.neigung*RAD),u=Math.max(0,g.u||0),z0=h.traufe+u*t,zv=z0+g.s,ue=(zv-h.traufe)/t;
  if(g.art==='giebel'){const zf=zv+g.b/2*t;return {t,u,z0,zv,zf,ue,u1:(zf-h.traufe)/t,tg:t}}
  const tb=g.art==='flach'?0:Math.min(Math.tan(SCHLEPPNEIGUNG*RAD),t*.45),u1=u+g.s/(t-tb);return {t,tb,u,z0,zv,zf:h.traufe+u1*t,ue:u1,u1};
}
// Was die Gauben in einer Ebene an Fläche mit voller Höhe dazugeben: zwischen ihrer Stirn und der Linie, ab der man ohnehin steht.
function gaubenFlaeche(h,boden,licht){
  let f=0;for(const g of h.gauben||[]){const m=gaubeMass(h,g);if(!m)continue;const ab=(licht-(h.traufe-boden))/m.t;if(ab<=m.u)continue;
    const hoch=m.zv-boden;let b=g.b,von=m.u;if(g.art==='giebel')b=klemme(2*(m.zf-boden-licht)/m.tg,0,g.b);else if(hoch<licht-EPS){if(!m.tb)continue;von+=(licht-hoch)/m.tb}
    f+=b*Math.max(0,Math.min(ab,spanne(h)/2,m.u1)-von)}
  return f;
}
// Rauminhalt über dem Hauptdach und die zusätzliche Hülle aller Gauben
function gaubenMasse(h){
  let raum=0,hu=0;for(const g of h.gauben||[]){const m=gaubeMass(h,g);if(!m)continue;const tief=m.ue-m.u,wange=g.s*tief/2,c=Math.sqrt(1+m.t*m.t);
    raum+=wange*g.b;hu+=g.b*g.s+2*wange;
    if(g.art==='giebel'){const hg=m.zf-m.zv;raum+=g.b/m.t*(g.s*hg/2+hg*hg/6);hu+=g.b*hg/2+(tief+(m.u1-m.ue)/2)*g.b*c-(tief*g.b+(m.u1-m.ue)*g.b/2)*c}
    else hu+=tief*g.b*(Math.sqrt(1+m.tb*m.tb)-c)}
  return {raum,huelle:hu};
}
/* Die Flächen einer Gaube, nach außen gerichtet: [{p:[[x,y,z]…],art}]. Mit der Unterseite auf dem Hauptdach (art 'unten') ist sie ein
   geschlossener Körper. */
function gaubeFlaechen(h,g){
  const m=gaubeMass(h,g);if(!m)return [];const a=g.x-g.b/2,b=g.x+g.b/2,q=(x,u,z)=>[...anSeite(h,g.seite,x,u),z],gi=g.art==='giebel';
  const l=[{art:'wand',p:[q(a,m.u,m.z0),q(b,m.u,m.z0),q(b,m.u,m.zv),...(gi?[q(g.x,m.u,m.zf)]:[]),q(a,m.u,m.zv)]},{art:'wand',p:[q(a,m.u,m.z0),q(a,m.u,m.zv),q(a,m.ue,gi?m.zv:m.zf)]},{art:'wand',p:[q(b,m.u,m.z0),q(b,m.ue,gi?m.zv:m.zf),q(b,m.u,m.zv)]},
    ...(gi?[{art:'dach',p:[q(a,m.u,m.zv),q(g.x,m.u,m.zf),q(g.x,m.u1,m.zf),q(a,m.ue,m.zv)]},{art:'dach',p:[q(b,m.u,m.zv),q(b,m.ue,m.zv),q(g.x,m.u1,m.zf),q(g.x,m.u,m.zf)]},{art:'unten',p:[q(a,m.u,m.z0),q(a,m.ue,m.zv),q(g.x,m.u1,m.zf),q(b,m.ue,m.zv),q(b,m.u,m.z0)]}]
      :[{art:'dach',p:[q(a,m.u,m.zv),q(b,m.u,m.zv),q(b,m.u1,m.zf),q(a,m.u1,m.zf)]},{art:'unten',p:[q(a,m.u,m.z0),q(a,m.u1,m.zf),q(b,m.u1,m.zf),q(b,m.u,m.z0)]}])];
  const alle=l.flatMap(f=>f.p),k=[0,1,2].map(i=>alle.reduce((s0,p)=>s0+p[i],0)/alle.length);
  return l.map(f=>{const n=[0,0,0];f.p.forEach((c,i)=>{const d=f.p[(i+1)%f.p.length];n[0]+=(c[1]-d[1])*(c[2]+d[2]);n[1]+=(c[2]-d[2])*(c[0]+d[0]);n[2]+=(c[0]-d[0])*(c[1]+d[1])});const le=Math.hypot(...n)||1,aus=n.reduce((s0,v,i)=>s0+v*(f.p[0][i]-k[i]),0)<0?-1:1;return {art:f.art,p:aus<0?[...f.p].reverse():f.p,n:n.map(v=>v/le*aus)}});
}
// Oberkante der Gauben an einem Punkt des Grundrisses (lx, ly im Haus), sonst -Infinity
function gaubenHoehe(h,lx,ly){
  let z0=-Infinity;for(const g of h.gauben||[]){const m=gaubeMass(h,g);if(!m)continue;const [x,u]=g.seite===0?[lx,ly+h.b/2]:g.seite===2?[lx,h.b/2-ly]:g.seite===1?[ly,h.l/2-lx]:[ly,lx+h.l/2],d=Math.abs(x-g.x);if(d>g.b/2+EPS||u<m.u-EPS||u>m.u1+EPS)continue;
    z0=Math.max(z0,g.art==='giebel'?m.zf-d*m.tg:m.zv+(u-m.u)*m.tb)}
  return z0;
}
const QUER_WORT=/zwerch|querh(?:a|ä|ae)us|quer(?:giebel|bau|dach)|wie?derkehr(?!end)/,NEBEN_WORT=/balkon|loggi|gau[bp]|dachaufbau|dach(?:flächen)?fenster|vorbau|erker|terrass|carport|garage/,DORT='(?:vor|an|am|auf|über|neben|bei|in|oberhalb|unterhalb)';
// Wovon eine Zeile handelt: «Balkone vor einem Querhaus höchstens 1,50 m tief» vom Balkon, «Querhauslänge einschließlich Balkonen» vom Querhaus.
const DORT_VOR=new RegExp('\\s'+DORT+'\\s[^(]*$'),DORT_AN=new RegExp('(?:^|\\s)'+DORT+'\\s(?:\\S+\\s){0,2}$'),MIT_VOR=/(?:einschl\S*|inkl\S*|samt|mit|und|sowie|oder),?\s(?:\S+\s){0,1}$/;
const querIstOrt=t=>{const l=t.split(' · ').filter(x=>QUER_WORT.test(x));return l.length>0&&l.every(x=>{const i=x.search(QUER_WORT),vor=x.slice(0,i),nach=x.slice(i),a=vor.search(NEBEN_WORT),b=nach.search(NEBEN_WORT);return a>=0?DORT_VOR.test(vor.slice(a)):b>=0&&DORT_AN.test(vor)&&!MIT_VOR.test(nach.slice(0,b))})};
// «Gauben auf Querhäusern» gilt für die übrigen Gauben nicht; «Balkone vor Giebel oder Querhaus» schon.
const NUR_DORT=new RegExp('(^|\\S+\\s)'+DORT+'\\s(?:\\S+\\s)?$');
const nurAmQuer=t=>querIstOrt(t)&&t.split(' · ').filter(x=>QUER_WORT.test(x)).every(x=>{const m=NUR_DORT.exec(x.slice(0,x.search(QUER_WORT)));return !!m&&!/^(?:oder|und|sowie|bzw\.?)\s$|,\s$/.test(m[1])});
/* Was über Gauben gelesen ist. Fehlt eine Angabe, gilt ein üblicher Wert, und er steht als Annahme da. */
// Zeilen über Gauben und Balkone stehen unter «Gestaltung»; sie zählen trotzdem in der Rechnung.
const betrifftDran=f=>/gau[bp]|dachaufbau|balkon/i.test(s(f.wert)+' '+s(f.kurz))||[QUER_WORT,TRAUFE_WORT].some(w=>w.test((s(f.wert)+' '+s(f.kurz)).toLowerCase()));
const GAUBEN_WORT=/gau[bp]|dachaufbau/i,BRUCH={'ein drittel':1/3,'zwei drittel':2/3,'die hälfte':.5,'der hälfte':.5,'ein viertel':.25,'drei viertel':.75,'zwei fünftel':.4};
function gaubenRegeln(zeilen=[]){
  const r={gelesen:0,erlaubt:null,arten:null,min:0,anteil:.5,giebel:1.25,first:.5,breite:0,luecke:1,stirn:{schlepp:1.5,giebel:1.5,flach:1.5},rueck:.5,eineArt:false,einschnitte:null,angenommen:new Set(['anteil','giebel','first','stirn'])},fest=(k,v,wie=Math.min)=>{r[k]=r.angenommen.delete(k)?v:wie(r[k],v)};let stirnGelesen=false;
  for(const f of zeilen){
    if(f.stand==='verworfen')continue;const k=s(f.kurz),t=(s(f.wert)+' · '+k).toLowerCase(),alles=t+' · '+s(f.quelle?.zitat).toLowerCase(),verb=wirkungVon(f)==='verboten';
    if(/dacheinschnitt|negativgau[bp]e/.test(t)){r.einschnitte=!verb;if(!GAUBEN_WORT.test(t.replace(/negativgau[bp]e\w*/g,'')))continue}
    if(!GAUBEN_WORT.test(t)||nurAmQuer(ohneBezug(t)))continue;r.gelesen++;
    if(/material|farb|deckung|decken|putz|holz|ziegelfarb|kupfer|metall|solar|modul/.test(t)&&!/%|\d\s*m\b/.test(t))continue;
    if(verb){if(/^(keine?\s+)?(dach)?(gau[bp]en|aufbauten)( sind)?( unzulässig| nicht zulässig| nicht erlaubt)?\.?$/.test((k||s(f.wert)).toLowerCase().trim()))r.erlaubt=false;continue}
    if(r.erlaubt===null)r.erlaubt=true;
    const m=/(\d+(?:[.,]\d+)?)\s*(?:m|meter)(?![²2\w])/.exec(t),n=m?z(m[1]):null,cm=/(\d+)\s*cm\b/.exec(t),laenge=n??(cm?z(cm[1])/100:null),grad=/(\d{2}(?:[.,]\d+)?)\s*(?:°|grad)/.exec(t),spanneT=/\d+\s*°?\s*(?:bis|–|-)\s*\d+\s*°/.test(t);
    if(grad&&!spanneT&&/(mind|ab|erst|nur|über|größer|≥)/.test(t)){r.min=Math.max(r.min,z(grad[1]));continue}
    const p=/(\d{1,3}(?:[.,]\d+)?)\s*(?:%|prozent)/.exec(t),b=/(\d)\s*\/\s*(\d)/.exec(t),w=Object.keys(BRUCH).find(x=>t.includes(x));
    if((p||b||w)&&/läng|breit|summe|gesamt|dach|haus/.test(t)){fest('anteil',klemme(p?z(p[1])/100:b?z(b[1])/z(b[2]):BRUCH[w],.05,1));if(QUER_WORT.test(ohneBezug(t)))r.mitQuer=true;continue}
    if(laenge===null||laenge>12)  {const arten=Object.keys(GAUBE).filter(a=>({schlepp:/schlepp/,flach:/flach/,giebel:/giebelgau|stehend|satteldachgau|sattelgau/})[a].test(t));if(arten.length&&/nur|zulässig|erlaubt/.test(t)&&/gau[bp]/.test(t))r.arten=[...new Set([...(r.arten||[]),...arten])];if(/eine gau[bp]enart|einheitlich|gleiche[rn]? (art|form)/.test(t))r.eineArt=true;const q=/(\d|zwei|drei|eine?)\s*(?:dach)?ziegelreihe/.exec(t);if(q)r.rueck=Math.max(r.rueck,.25*(({zwei:2,drei:3,ein:1,eine:1})[q[1]]||z(q[1])));continue}
    if(/untereinander|zwischen (den )?(einzelnen )?(dach)?gau|voneinander/.test(t))r.luecke=laenge;
    else if(/first/.test(t)&&!/stirn/.test(t))fest('first',laenge,Math.max);
    else if(/ortgang|giebelwand|giebelseite|giebelkante|außenwand|gebäudeabschluss|hausgrund|giebel(?!gau|dach)/.test(t))fest('giebel',laenge,Math.max);
    else if(/stirn|ansichtshöhe|vorderfront|vorderseite|wandhöhe|(gau[bp]en|aufbauten).{0,24}höhe|höhe.{0,24}(gau[bp]|aufbau)/.test(alles.slice(0,t.length+160))&&!/traufhöhe|hochgezogen/.test(t)){
      const arten=Object.keys(GAUBE).filter(a=>({schlepp:/schlepp/,flach:/flach/,giebel:/giebelgau|stehend|satteldachgau/})[a].test(t));if(!stirnGelesen){stirnGelesen=true;r.angenommen.delete('stirn');if(arten.length)for(const a of Object.keys(GAUBE))r.stirn[a]=laenge}for(const a of arten.length?arten:Object.keys(GAUBE))r.stirn[a]=laenge}
    else if(/breit|länge|einzeln|je gau/.test(t))r.breite=r.breite?Math.min(r.breite,laenge):laenge;
  }
  return {...r,angenommen:[...r.angenommen]};
}
/* Die Gauben, die an dieses Haus passen: auf jeder Traufseite gleich, so niedrig, dass man darunter steht, so breit, wie es erlaubt ist, und nie so
   groß, dass das Dachgeschoss zum Vollgeschoss wird, wo das nicht mehr geht. art: eine bestimmte Form; sonst die, die am meisten bringt.
   halt(haus): trägt das Grundstück dieses Haus noch (GFZ)? Ohne die Frage bleibt das Dachgeschoss vorsichtshalber, was es ist. [] heißt: keine. */
function gaubenVorschlag(h0,r={},{art='',seiten=null,anteil=null,halt=null}={}){
  const R=r.gauben||gaubenRegeln([]),h={...h0,gauben:[]},t=Math.tan(h.dach.neigung*RAD),licht=r.licht||2.3;if(R.erlaubt===false||h.dach.form==='flach'||h.dach.neigung<Math.max(R.min,20)-.01)return [];
  const e=ebenen(h,r).find(x=>h.traufe-x.boden<licht-EPS&&x.ebene>=0);if(!e)return [];const ueber=h.traufe-e.boden,oben=first(h)-Math.max(R.first,.1),schonVoll=e.voll,seitenL=seiten||traufseiten(h);let best=[],gewinn=0;
  const ab=(licht-ueber)/t;   // so weit innen steht man ohne Gaube
  for(const a of Object.keys(GAUBE).filter(x=>(!R.arten||R.arten.includes(x))&&(!art||x===art))){
    const u=Math.max(R.rueck,0),stirn=R.stirn[a],z0=ueber+u*t;
    for(const teil of [1,.85,.7,.55,.4]){
      const l=[];for(const seite of seitenL)for(const {mitte:x0,L,teil:quote} of Q.frei(h,seite,.3,h.dach.form==='walm'?u+stirn/t:0)){
        const hoechst=Math.min((anteil??R.anteil)*seitenLaenge(h,seite)*quote*teil,L-2*Math.max(R.giebel,.3)-(h.dach.form==='walm'&&quote===1&&!x0?2*(u+stirn/t):0));if(hoechst<1.2)continue;
        let n=Math.max(1,Math.ceil(hoechst/Math.min(R.breite||3.6,3.6)-.02)),frei0=L-2*R.giebel;while(n>1&&hoechst+(n-1)*R.luecke>frei0)n--;const summe=Math.min(hoechst,frei0-(n-1)*R.luecke),b=Math.floor(Math.min(summe/n,R.breite||summe/n)*20)/20;if(b<1.2)continue;
        // So niedrig, dass man an der Stirn steht (mit einer Handbreit für Sturz und Dach), höchstens so hoch wie erlaubt.
        const sG=a==='giebel'?Math.max(.9,licht-z0-b/2*t*.35):Math.max(.9,licht+.1-z0),sH=Math.min(sG,stirn),luft=(L-n*b)/(n+1),rand=Math.max(R.giebel,luft),lk=n>1?(L-2*rand-n*b)/(n-1):0;
        for(let i=0;i<n;i++){const g={seite,x:Math.round((x0+(n===1?0:-L/2+rand+b/2+i*(b+lk)))*100)/100,b,s:Math.round(sH*100)/100,u,art:a},m=gaubeMass(h,g);if(m&&m.zf<=oben+.005&&m.u1<=spanne(h)/2+EPS)l.push(g)}
      }
      if(!l.length)continue;const mit={...h,gauben:l},e1=ebenen(mit,r),d=e1.find(x=>x.ebene===e.ebene),plus=d?d.haupt-e.haupt:0;if(plus<1)break;
      if(!schonVoll&&d.voll&&(r.vollgeschosse&&e1.filter(x=>x.voll).length>r.vollgeschosse||r.gfz&&!halt?.(mit)))continue;
      if(plus>gewinn+.5){gewinn=plus;best=l;if(teil===1&&plus>=l.reduce((q,g)=>q+g.b*(ab-g.u),0)-.5)return best}break;
    }
  }
  return best;
}
/* Passen die Gauben zu dem, was gelesen ist? Je Punkt ein Satz; was passt, steht einmal zusammengefasst da. */
function gaubenPruefen(h,r){
  const R=r.gauben||gaubenRegeln([]),out=[],l=h.gauben||[],nein=t=>out.push({gut:false,text:t}),art=[...new Set(l.map(g=>g.art))],oben=first(h);
  if(R.erlaubt===false)return [{gut:false,text:'Gauben sind nicht zulässig'}];if(h.dach.neigung<R.min-.01)nein('Gauben erst ab '+zahl(R.min)+'° Dachneigung, das Dach hat '+zahl(h.dach.neigung)+'°');
  if(R.arten&&art.some(a=>!R.arten.includes(a)))nein(art.filter(a=>!R.arten.includes(a)).map(a=>GAUBE[a]+'n').join(' und ')+' sind nicht zulässig');
  for(const seite of traufseiten(h)){const hier=l.filter(g=>g.seite===seite).sort((a,b)=>a.x-b.x);if(!hier.length)continue;const L=seitenLaenge(h,seite),sum=hier.reduce((a,g)=>a+g.b,0);
    // Zählt die Vorschrift Gauben und Zwerchgiebel zusammen, steht die Summe beim Querhaus.
    if(sum>R.anteil*L+.03&&!(R.mitQuer&&h.quer?.some(q=>q.seite===seite)))nein('Gauben '+m(sum)+' m lang, zulässig sind '+m(R.anteil*L)+' m ('+zahl(R.anteil*100)+' % der Länge)');
    if(R.eineArt&&new Set(hier.map(g=>g.art)).size>1)nein('Auf einer Seite stehen verschiedene Gauben');
    const rand=Math.min(...hier.map(g=>L/2-Math.abs(g.x)-g.b/2));if(rand<R.giebel-.02)nein('Gaube '+m(Math.max(0,rand))+' m vor dem Giebel, verlangt sind '+m(R.giebel)+' m');
    for(let i=1;i<hier.length;i++)if(hier[i].x-hier[i].b/2<hier[i-1].x+hier[i-1].b/2-.01){nein('Zwei Gauben überschneiden sich');break}}
  for(const g of l){const q=gaubeMass(h,g);if(!q){nein('Eine Gaube passt nicht zu diesem Dach');break}if(q.zf>oben-R.first+.01){nein('Gaube '+m(Math.max(0,oben-q.zf))+' m unter dem First, verlangt sind '+m(R.first)+' m');break}}
  const hoch=l.find(g=>g.s>R.stirn[g.art]+.01);if(hoch)nein(GAUBE[hoch.art]+' mit '+m(hoch.s)+' m Stirnhöhe, zulässig sind '+m(R.stirn[hoch.art])+' m');if(R.breite&&l.some(g=>g.b>R.breite+.01))nein('Eine Gaube ist breiter als '+m(R.breite)+' m');
  return out.length?out:[{gut:true,text:gaubenText(l)+(R.gelesen?' passen zu den Vorschriften':', ohne gelesene Vorschrift')}];
}
const gaubenText=l=>{if(!l?.length)return '';const n=l.length,b=[...new Set(l.map(g=>g.b))],a=[...new Set(l.map(g=>g.art))];return n+' '+(a.length===1?GAUBE[a[0]]+(n===1?'':'n'):n===1?'Gaube':'Gauben')+(b.length===1?', je '+zahl(b[0])+' m':'')};

// ---------- Balkone (22.12.2026) ----------
/* Balkone stehen übereinander vor einer Wand: x ihre Mitte entlang der Wand, b die Breite, t wie weit sie vortreten, ebenen die Geschosse
   (0 das EG). Ein Balkon zählt zur Grundfläche, wo er das Grundstück überdeckt, nicht zur Geschossfläche (§§ 19, 20 BauNVO). */
const BRUESTUNG=.9;
const balkonEcken=(h,k)=>[[-1,0],[1,0],[1,1],[-1,1]].map(([a,o])=>anSeite(h,k.seite,k.x+a*k.b/2,-o*k.t));
const balkonOben=(h,k)=>h.eg+Math.max(0,...k.ebenen)*h.hoehe+BRUESTUNG;
const balkonFlaeche=h=>(h.balkone||[]).reduce((a,k)=>a+k.b*k.t*k.ebenen.length,0);
/* Kleine Vorbauten bleiben bei den Abstandsflächen außer Betracht: eine Breite je Balkon, ein Anteil an der Wand, 1,50 m Tiefe, 2 m zum Nachbarn. */
function balkonFrei(h,seite,r,feld){
  const V=recht(r).vorbau,l=(h.balkone||[]).filter(k=>k.seite===seite&&k.ebenen?.length);if(!l.length)return true;if(V.rest)return false;
  if(l.some(k=>k.t>V.tief+.005||V.je&&k.b>V.je+.005)||V.anteil&&l.reduce((a,k)=>a+k.b,0)>V.anteil*seitenLaenge(h,seite)+.005)return false;
  if(!feld?.grundstuecke?.length)return true;const eigen=grundVon(h,feld);
  return l.every(k=>aufGrundstueck([[-1,0],[1,0],[1,1],[-1,1]].map(([a,o])=>anSeite(h,seite,k.x+a*(k.b/2+(o?V.grenze:0)),-o*(k.t+V.grenze))),eigen,feld.oeffentlich||[])<=.05);
}
function balkonRegeln(zeilen=[]){
  const r={gelesen:0,erlaubt:null,tief:0,breite:0,anteil:0,dachTief:0,dach:true,ueber:0};
  for(const f of zeilen){
    if(f.stand==='verworfen')continue;const k=s(f.kurz),t=(s(f.wert)+' · '+k).toLowerCase(),alles=t+' · '+s(f.quelle?.zitat).toLowerCase(),wort=/balkon/.test(t),grenze=/baugrenz|baufenster/.test(alles)&&/(über|ueber)schreit|vortret|vorspring|hinaus/.test(alles);
    if(!wort&&!(grenze&&/balkon|gebäudeteil|bauteil|vorbau/.test(alles)))continue;if(/geländer|brüstung|modul|vor vorbauten|material|farb|sichtschutz/.test(t)&&!/auskrag|tief/.test(t))continue;
    // Das Maß eines Querhauses ist keines für Balkone, auch wenn es sie mitzählt.
    if(wort&&QUER_WORT.test(t)&&(querIstOrt(t)?nurAmQuer(t):t.search(QUER_WORT)<t.search(/balkon/)||/(?:einschl\S*|inkl\S*|samt|mit) (?:\S+ )?balkon/.test(t)))continue;
    r.gelesen++;const verb=wirkungVon(f)==='verboten',q=/(\d+(?:[.,]\d+)?)\s*(?:m|meter)(?![²2\w])/.exec(t)||/(\d+(?:[.,]\d+)?)\s*(?:m|meter)(?![²2\w])/.exec(alles),n=q?z(q[1]):null,p=/(\d{1,3})\s*(?:%|prozent)/.exec(t);
    if(verb){if(/^(keine?\s+)?balkone?( sind)?( unzulässig| nicht zulässig| nicht erlaubt)?\.?$/.test((k||s(f.wert)).toLowerCase().trim()))r.erlaubt=false;continue}
    if(r.erlaubt===null)r.erlaubt=true;const enger=(x,v)=>{r[x]=r[x]?Math.min(r[x],v):v};
    if(p&&/läng|breit|fassad|wand/.test(t)){enger('anteil',z(p[1])/100);continue}if(n===null||n>8)continue;
    if(grenze)r.ueber=Math.max(r.ueber,n);else if(/dachgeschoss|dachebene/.test(t))enger('dachTief',n);else if(/auskrag|tief|vortret|vor (die|der)|ausladung|vorspring/.test(alles))enger('tief',n);else if(/breit|länge/.test(t))enger('breite',n);
  }
  return r;
}
// Wie breit ein Balkon vor dem Giebel sein kann, damit er mit seiner Brüstung unter der Dachhaut bleibt.
const giebelBreite=(h,boden)=>klemme(spanne(h)-2*Math.max(0,boden+BRUESTUNG-h.traufe)/Math.max(EPS,Math.tan(h.dach.neigung*RAD)),0,spanne(h));
/* Balkone zum Beginnen: je Wohnung und Geschoss einer, zuerst zum Blick oder zur Sonne, so tief, wie es Vorschrift, Baugrenze und Grenze
   erlauben. bf: das Baufenster. seiten: nur diese. */
function balkonVorschlag(h0,r={},feld=null,bf=null,{seiten=null,tief=null}={}){
  const R=r.balkone||balkonRegeln([]),h={...h0,balkone:[]},V=recht(r).vorbau;if(R.erlaubt===false||h.um)return [];
  const eb=ebenen(h,r),we=wohnungen(h,r,bf),sum=eb.reduce((a,e)=>a+e.flaeche,0)||1,hoch=e=>e.boden-h.gelaende>1.1,voll=eb.filter(e=>hoch(e)&&h.traufe-e.boden>=2.2),dach=eb.filter(e=>hoch(e)&&h.traufe-e.boden<2.2),je=l=>Math.max(...l.map(e=>Math.max(1,Math.round(we*e.flaeche/sum))),1);
  const ecke=ecken(h),wert=i=>{const a=azimut(wandAus(ecke,i).n,r.nord||0),ziel=r.blick??200;return Math.cos((a-ziel)*RAD)-(h.anbau?.seite===i?2:0)},reihenfolge=[0,1,2,3].filter(i=>!seiten||seiten.includes(i)).sort((a,b)=>wert(b)-wert(a)).filter(i=>seiten||wert(i)>-.75&&h.anbau?.seite!==i),out=[];
  // Wie tief: von 2 m abwärts die erste Tiefe, bei der die Abstandsflächen passen und die Baugrenze höchstens geringfügig überschritten ist.
  const eigen=feld?.grundstuecke?.length?grundVon(h,feld):null,passt=(k,liste=[...out,k])=>{const x={...h,balkone:liste};if((h.quer||[]).some(q=>Q.stoert(q,k,.1)))return false;if(bf&&vorDerGrenze(balkonEcken(h,k),bf.p)>Math.max(R.ueber,1.5)+.005)return false;return !eigen||balkonFrei(x,k.seite,r,feld)||streifenAlle(x,r,feld,null).filter(a=>a.teil==='balkon'&&a.seite===k.seite).every(a=>aufGrundstueck(a.p,eigen,feld.oeffentlich||[])<=.05)};
  // Neben einem Querhaus: auf die Stücke links und rechts davon verteilt
  const neben=(seite,n,b,t,ebenen0)=>{const l=Q.frei(h,seite,.1),je=Q.verteile(n,l,(L,k)=>L-1.2>=k*2+(k-1)*.4),breit=Math.floor(Math.min(b,...l.map(({L},j)=>je[j]?(L-1.2)/je[j]-(je[j]>1?.4:0):Infinity))*10)/10;return l.flatMap(({mitte:x0,L},j)=>Array.from({length:je[j]},(_,i)=>({seite,x:Math.round((x0+(je[j]===1?0:-(L-1.2)/2+(L-1.2)*(i+.5)/je[j]))*100)/100,b:breit,t,ebenen:ebenen0})))};
  const setze=(seite,n,ebenen0,breit,maxT)=>{
    const L=seitenLaenge(h,seite),platz=Math.min(L-1.2,breit),anteil=Math.min(V.anteil?V.anteil*L:Infinity,R.anteil?R.anteil*L:Infinity);let da=0;
    for(const t of tief?[tief]:[...new Set([2,1.8,V.tief,1.5,1.2])].sort((a,b)=>b-a))if(t<=maxT+.005){
      // Bis zu dieser Tiefe zählen Balkone bei den Abstandsflächen nicht, solange sie schmal genug bleiben.
      const summe=Math.min(platz,t<=V.tief?anteil:R.anteil?R.anteil*L:Infinity);let m=n;while(m>1&&(summe-(platz<L-1.3?0:(m-1)*.6))/m<2.4)m--;const b=Math.floor(Math.min(summe/m,V.je||5,R.breite||5,3.8)*10)/10;if(b<1.8)continue;
      const l=(h.quer||[]).some(q=>q.seite===seite)?neben(seite,m,b,t,ebenen0):Array.from({length:m},(_,i)=>({seite,x:Math.round((m===1?0:-platz/2+platz*(i+.5)/m)*100)/100,b,t,ebenen:ebenen0}));if(!l.length||!l.every(k=>passt(k)))continue;out.push(...l);da=l.length;break}
    return da;
  };
  const maxT=R.tief||2;if(voll.length){let n=je(voll);for(const s0 of reihenfolge){if(n<1)break;n-=setze(s0,Math.min(n,Math.max(1,Math.floor(seitenLaenge(h,s0)/4.4))),voll.map(e=>e.ebene),seitenLaenge(h,s0)-1.2,maxT)}}
  // Im Dachgeschoss nur vor dem Giebel, unter der Dachhaut; über einem Balkon des Geschosses darunter nur, wenn er dort schon steht oder die Wand frei ist.
  for(const e of dach)if(h.dach.form==='sattel'){let n=je([e]);for(const s0 of reihenfolge.filter(i=>istGiebel(h,i))){if(n<1)break;const w=giebelBreite(h,e.boden)-.4;if(w<2)continue;const unter=out.find(k=>k.seite===s0&&Math.abs(k.x)+k.b/2<=w/2+.01);if(unter){const vorher=unter.ebenen;unter.ebenen=[...vorher,e.ebene];if(passt(unter,out))n--;else unter.ebenen=vorher;continue}if(setze(s0,1,[e.ebene],Math.min(w,3.8),R.dachTief||Math.min(maxT,1.5)))n--}}
  return out.filter(k=>k.ebenen.length);
}
// ---------- Querhäuser (24.12.2026) ----------
/* Was über Zwerchgiebel, Quergiebel und Querhäuser (auch «Wiederkehr») gelesen ist. Fehlt eine Angabe, rechnet der Vorschlag mit einem üblichen Wert;
   geprüft wird nur Gelesenes. anteil: an der Fassade · breite · tief und tiefAnteil: wie weit höchstens vor der Fassade, in Metern und als Teil der
   Giebelbreite · tiefMin: wie weit mindestens · first: so weit unter dem Hauptfirst · ecke: so weit von der Hausecke · seine Traufe: hoeher über der
   des Hauses, dach über dem Boden des Dachgeschosses · stellen: wie oft die Traufe eines Hauses unterbrochen sein darf. */
const TRAUFE_WORT=/trauf.{0,80}(?:unter|durch)br[eo]ch|(?:unter|durch)br[eo]ch.{0,80}trauf/,ZAHLWORT={ein:1,zwei:2,drei:3,vier:4};
// «60 % der Haupt- oder Querhauslänge» ist ein Maß für etwas anderes, keine Vorschrift über das Querhaus. Getrennte Wörter («Giebel- breite») gehören zusammen.
const ohneBezug=t=>t.replace(/([a-zäöüß])- (?!(?:oder|und|bzw|sowie|noch|bis)\b)(?=[a-zäöüß])/g,'$1').replace(/haupt-?\s*(?:oder|und|bzw\.?|\/)\s*querh(?:a|ä|ae)us\w*/g,'');
function querRegeln(zeilen=[]){
  const r={gelesen:0,erlaubt:null,anteil:1/3,breite:0,tief:0,tiefAnteil:0,tiefMin:0,first:.5,ecke:0,hoeher:null,dach:null,stellen:null,angenommen:new Set(['anteil','first'])},fest=(k,v,wie=Math.min)=>{r[k]=r.angenommen.delete(k)||r[k]===null||!r[k]?v:wie(r[k],v)};
  for(const f of zeilen){
    if(f.stand==='verworfen')continue;const t=ohneBezug((s(f.wert)+' · '+s(f.kurz)).toLowerCase());
    // Wie oft die Traufe unterbrochen sein darf. «Gauben dürfen die Traufe nicht unterbrechen» sagt nichts über ein Querhaus.
    if(TRAUFE_WORT.test(t)){const a=/(?<![a-zäöüß\d.,])(\d|ein|zwei|drei|vier)(?:er|en)?[\s-]*(?:stelle|mal)/.exec(t),nie=/(?:nicht|keiner stelle|keinesfalls) (?:unter|durch)br[eo]ch/.test(t)&&!GAUBEN_WORT.test(t),n=a?ZAHLWORT[a[1]]||z(a[1]):nie?0:null;if(n!==null)r.stellen=Math.min(r.stellen??n,n)}
    if(!QUER_WORT.test(t)||querIstOrt(t))continue;r.gelesen++;
    if(wirkungVon(f)==='verboten'){if(!/\d/.test(t))r.erlaubt=false;continue}if(r.erlaubt===null)r.erlaubt=true;
    const w=Object.keys(BRUCH).find(x=>t.includes(x)),p=/(\d{1,3}(?:[.,]\d+)?)\s*(?:%|prozent)/.exec(t),b=/(\d)\s*\/\s*(\d)/.exec(t),teil=p?z(p[1])/100:b?z(b[1])/z(b[2]):w?BRUCH[w]:null,m0=/(\d+(?:[.,]\d+)?)\s*(?:m|meter)(?![²2\w])/.exec(t),cm=/(\d+)\s*cm\b/.exec(t),n=m0?z(m0[1]):cm?z(cm[1])/100:null;
    if(/trauf(?!läng|seit|breit)|wandhöhe/.test(t)&&n!==null){if(/fu(?:ß|ss)boden|dachgeschoss|ffb/.test(t))fest('dach',n);else if(n<=4&&/über|oberhalb|höher/.test(t)&&!/gelände|straße/.test(t))fest('hoeher',n);continue}
    if(/first/.test(t)&&n!==null){fest('first',n,Math.max);continue}
    if(/vor(?:tret|spring|sprung|steh|zieh)|auskrag|\btief|vor (?:(?:die|der) )?(?:haupt)?(?:fassade|außenwand|gebäudeflucht)|ab (?:(?:der|die) )?(?:haupt)?(?:fassade|außenwand)|giebelbreite/.test(t)&&(n!==null||teil)){if(/mindest|wenigstens|min\./.test(t)){if(n!==null)fest('tiefMin',n,Math.max)}else{if(n!==null)fest('tief',n);if(teil)fest('tiefAnteil',klemme(teil,.05,1))}continue}
    if(/ortgang|giebelwand|giebelseite|haus(?:ecke|kante)|gebäudeecke/.test(t)&&/abstand|entfernt|mindest/.test(t)&&n!==null){fest('ecke',n,Math.max);continue}
    if(teil&&/läng|breit|summe|gesamt|dach|haus|fassad|wand/.test(t)){fest('anteil',klemme(teil,.05,1));if(GAUBEN_WORT.test(t))r.mitGauben=true}
    if(n!==null&&/breit|läng/.test(t))fest('breite',n);
  }
  return {...r,angenommen:[...r.angenommen]};
}
// Wie weit ein Querhaus an diesem Haus höchstens vortreten darf (Infinity: nichts gelesen), und wie hoch seine Traufe höchstens liegt (null: nichts gelesen).
const querTief=(h,R)=>Math.min(R.tief||Infinity,R.tiefAnteil?R.tiefAnteil*spanne(h):Infinity),imDach=(h,r)=>ebenen(h,r).find(e=>e.ebene>=0&&h.traufe-e.boden<(r.licht||2.3)-EPS&&e.boden<first(h)-1);
const querTraufe=(h,r,R)=>{const e=R.dach!==null?imDach(h,r):null,l=[...(R.hoeher!==null?[h.traufe+R.hoeher]:[]),...(e?[e.boden+R.dach]:[])];return l.length?Math.min(...l):null};
// Gauben und Balkone, die einem Querhaus im Weg stehen, weichen.
const raeumeQuer=h=>h.quer?.length?{...h,gauben:(h.gauben||[]).filter(g=>!h.quer.some(q=>Q.stoert(q,g))),balkone:(h.balkone||[]).filter(k=>!h.quer.some(q=>Q.stoert(q,k,.1)))}:h;
// Warum an diesem Haus kein Querhaus stehen kann, in einem Satz; leer heißt: es kann.
const querGrund=(h,r={})=>(r.quer||querRegeln([])).erlaubt===false?'Querhäuser und Zwerchgiebel sind hier nicht zulässig.':h.dach.form==='flach'?'An ein Flachdach passt kein Querhaus.':Q.traufseiten(h).length?'':'Das Dach ist zu flach für ein Querhaus.';
function querPruefen(h,r,bf){
  const R=r.quer||querRegeln([]),l=h.quer||[],out=[],nein=(t,o={})=>out.push({gut:false,text:t,...o}),gelesen=k=>R.gelesen&&!R.angenommen.includes(k),wort=l.every(q=>!(q.t>=.01))?'Zwerchhaus':'Querhaus';if(R.erlaubt===false)return [{gut:false,text:'Querhäuser und Zwerchgiebel sind nicht zulässig'}];
  if(l.some(q=>!Q.mass(h,q)))nein('Ein '+wort+' passt nicht an dieses Haus: Es ist höher als der First oder steht über die Ecke hinaus');
  for(const i of new Set(l.map(q=>q.seite))){const L=seitenLaenge(h,i),summe=x=>(x||[]).reduce((a,q)=>a+(q.seite===i?q.b:0),0),b=summe(l)+(R.mitGauben?summe(h.gauben):0);if(gelesen('anteil')&&b>R.anteil*L+.005){nein((R.mitGauben&&summe(h.gauben)?wort+' und Gauben zusammen ':wort+' ')+m(b)+' m breit, zulässig sind '+Math.round(R.anteil*100)+' % der Wand, also '+m(R.anteil*L)+' m');break}}
  if(R.stellen===0)nein('Die Traufe darf nicht unterbrochen werden');else if(R.stellen&&l.length>R.stellen)nein('Die Traufe ist an '+l.length+' Stellen unterbrochen, zulässig '+(R.stellen===1?'ist eine':'sind '+R.stellen));
  if(R.breite&&l.some(q=>q.b>R.breite+.005))nein(wort+' breiter als '+m(R.breite)+' m');const tief=querTief(h,R),weit=Math.max(...l.map(q=>q.t)),kurz=Math.min(...l.map(q=>q.t));if(weit>tief+.005)nein('Querhaus tritt '+m(weit)+' m vor, zulässig sind '+m(tief)+' m');if(kurz<R.tiefMin-.005)nein('Querhaus tritt '+m(kurz)+' m vor, verlangt sind mindestens '+m(R.tiefMin)+' m');
  if(R.ecke){const e=Math.min(...l.map(q=>seitenLaenge(h,q.seite)/2-Math.abs(q.x)-q.b/2));if(e<R.ecke-.005)nein(wort+' '+m(Math.max(0,e))+' m neben der Hausecke, verlangt sind '+m(R.ecke)+' m')}
  if(gelesen('first')){const zf=Math.max(...l.map(q=>Q.mass(h,q)?.zf??-Infinity));if(zf>first(h)-R.first+.005)nein('First des Querhauses '+m(first(h)-zf)+' m unter dem Hauptfirst, verlangt sind '+m(R.first)+' m')}
  // Seine Traufe: was für Querhäuser gelesen ist, sonst die zulässige Traufhöhe. Sagen die Vorschriften über Querhäuser dazu nichts, ist es ein Hinweis.
  const zv=Math.max(...l.map(q=>Q.mass(h,q)?.zv??-Infinity)),hoch=querTraufe(h,r,R),genitiv='Traufe des '+(wort==='Querhaus'?'Querhauses ':'Zwerchhauses ');
  if(hoch!==null){if(zv>hoch+.005)nein(genitiv+m(zv)+' von höchstens '+m(hoch))}else if(bf?.th&&zv>bf.th+.005){if(!R.gelesen)nein(genitiv+m(zv)+' von höchstens '+m(bf.th),{befreiung:true});else out.push({gut:true,hinweis:true,text:genitiv+m(zv)+'. Ob die Traufhöhe '+m(bf.th)+' auch für das Querhaus gilt, steht in keiner gelesenen Vorschrift'})}
  if(l.some((q,i)=>l.some((k,j)=>j>i&&Q.stoert(q,k,0))||(h.gauben||[]).some(g=>Q.stoert(q,g,0))||(h.balkone||[]).some(k=>Q.stoert(q,k,0))))nein(wort+', Gauben und Balkone stehen einander im Weg');
  if(bf){const g=l.map(q=>[q,Q.grund(h,q)]).filter(x=>x[1]),v=Math.max(0,...g.map(([,p])=>vorDerGrenze(p,bf.p)));if(v>.1)nein('Querhaus tritt '+m(v)+' m über die Baugrenze',{befreiung:true});
    for(const zo of bf.zonen||[])if(g.some(([q,p])=>gemeinsam(p,zo.p)>.5&&Q.mass(h,q).zf>zo.gh+.01)){nein('Querhaus höher als GH '+m(zo.gh)+' der Zone',{befreiung:true});break}}
  if(!out.some(x=>!x.gut))out.unshift({gut:true,text:Q.text(l).replace(/^e/,'E')+(R.gelesen?': passt zu den Vorschriften':'')});return out;
}
/* Ein Querhaus je Traufseite, in der Mitte, so breit wie zulässig und so tief, wie Baufenster, Grenze, GRZ und GFZ es tragen; seine Traufe so hoch wie
   die des Hauses oder so, dass man im Dachgeschoss an ihr steht. Die Seite, die mehr bringt, zuerst. andere: die übrigen Häuser der Variante. Was
   schon ohne nicht eingehalten ist, darf nicht schlechter werden. [] heißt: keines. */
function querVorschlag(h0,r={},feld=null,bf=null,{seiten=null,andere=[]}={}){
  const R=r.quer||querRegeln([]),alle=Q.traufseiten(h0),basis={...h0,quer:[]};if(R.erlaubt===false||!alle.length)return [];
  const tan=Math.tan(h0.dach.neigung*RAD),licht=r.licht||2.3,verstoss=h=>(feld?pruefe([h,...andere],feld,r):querPruefen(h,r,bf).map(x=>({...x,art:'quer'}))).filter(x=>!x.gut&&!x.offen).map(x=>[x.wer,x.art,x.text].join('|')),schon=new Set(verstoss(basis)),mit=l=>raeumeQuer({...basis,quer:l}),frei0=q=>{const g=Q.grund(h0,q);return !g||andere.every(a=>grundrisse(a).every(p=>gemeinsam(g,p)<.05))},passt=l=>l.every(frei0)&&verstoss(mit(l)).every(a=>schon.has(a)),plus=l=>bgf(mit(l),r);
  const dach=ebenen(h0,r).find(e=>e.boden<h0.traufe-.05&&h0.traufe-e.boden<licht-EPS),voll=dach?Math.ceil((licht-(h0.traufe-dach.boden))*20-EPS)/20:0,grenze=querTraufe(h0,r,R)??(bf?.th&&!R.gelesen?bf.th:null),hoehen=[...new Set([0,grenze!==null?klemme(Math.floor((grenze-h0.traufe)*20+EPS)/20,0,voll):0,voll])];
  // Wie weit vor: was zulässig ist, ohne Vorschrift höchstens 4 m, in halben Metern zurück bis zum verlangten Maß.
  const weit=Math.floor(Math.min(querTief(h0,R),R.tief||R.tiefAnteil?Infinity:4)*20+EPS)/20,tiefen=[...new Set([weit,...reihe(0,Math.floor(weit*2+EPS)/2,.5).reverse(),R.tiefMin])].filter(x=>x>=R.tiefMin-.005&&x<=weit+.005);
  const je=(seiten||alle).filter(i=>alle.includes(i)).map(seite=>{
    const L=seitenLaenge(h0,seite);let best=null;
    for(const s0 of hoehen){const breit=Math.min(R.anteil*L,R.breite||Infinity,L-2*R.ecke,2*(spanne(h0)/2-(R.first+s0)/tan));if(breit<1.5)continue;
      for(const teil of [1,.8,.6]){let gut=false;for(const t of tiefen){const q=Q.passend(h0,{seite,x:0,b:Math.floor(breit*teil*10)/10,t,s:s0});if(!q)continue;const f=plus([q]);if(best&&f<=best.f+.5)break;if(passt([q])){best={q,f};gut=true;break}}if(gut)break}}
    return best;
  }).filter(x=>x&&x.f>bgf(basis,r)+1).sort((a,b)=>b.f-a.f);
  const out=[];for(const x of je)if(!out.length||passt([...out,x.q])&&plus([...out,x.q])>plus(out)+1)out.push(x.q);return out;
}
// ---------- Von Hand ----------
/* Je Seite eine gleichmäßige Reihe: n Gauben oder Balkone mit diesen Maßen. So stehen sie im Bedienfeld; im Modell lässt sich jede einzeln schieben. */
function gaubenReihe(h,seite,{n=0,art='flach',b=2.4,s:st=1.4,u=null}={},r={}){
  const R=r.gauben||gaubenRegeln([]),rand0=Math.max(R.giebel,.3),zahl0=Math.max(0,Math.min(20,Math.round(n)));if(!zahl0||!traufseiten(h).includes(seite)||!(b>0))return [];
  // Steht dort ein Querhaus, verteilen sie sich auf die Stücke daneben.
  const stuecke=Q.frei(h,seite,.3,h.dach.form==='walm'?gaubeMass(h,{seite,x:0,b,s:st,u:u??R.rueck,art})?.u1||0:0),je=Q.verteile(zahl0,stuecke,(L,k)=>L-2*rand0>=k*Math.min(b,1.2)+(k-1)*.3),breit=Math.max(.6,Math.min(b,...stuecke.map(({L},j)=>je[j]?(L-2*rand0-(je[j]-1)*.3)/je[j]:Infinity)));
  return stuecke.flatMap(({mitte:x0,L},j)=>{const k=je[j],luft=(L-k*breit)/(k+1),rand=Math.max(R.giebel,luft),lk=k>1?(L-2*rand-k*breit)/(k-1):0;return Array.from({length:k},(_,i)=>({seite,x:Math.round((x0+(k===1?0:-L/2+rand+breit/2+i*(breit+lk)))*100)/100,b:Math.round(breit*100)/100,s:st,u:u??R.rueck,art}))});
}
// Vor welchen Geschossen an dieser Stelle ein Balkon stehen kann: ab 1,10 m über dem Gelände, im Dach nur vor dem Giebel unter der Dachhaut.
const balkonGeschosse=(h,r,{seite,x=0,b=3})=>ebenen(h,r).filter(e=>e.boden-h.gelaende>1.1&&(h.traufe-e.boden>=2.1||istGiebel(h,seite)&&2*Math.abs(x)+b<=giebelBreite(h,e.boden)+.01)).map(e=>e.ebene);
function balkonReihe(h,seite,{n=0,b=3.6,t=1.5}={},r={}){
  const zahl0=Math.max(0,Math.min(12,Math.round(n)));if(!zahl0||!(b>0)||!(t>0))return [];
  const stuecke=Q.frei(h,seite,.1),je=Q.verteile(zahl0,stuecke,(L,k)=>L-1.2>=k*Math.min(b,1.8)+(k-1)*.4),breit=Math.max(1,Math.min(b,...stuecke.map(({L},j)=>je[j]?(L-1.2)/je[j]-(je[j]>1?.4:0):Infinity)));
  return stuecke.flatMap(({mitte:x0,L},j)=>{const n0=je[j],platz=L-1.2;return Array.from({length:n0},(_,i)=>{const k={seite,x:Math.round((x0+(n0===1?0:-platz/2+platz*(i+.5)/n0))*100)/100,b:Math.round(breit*100)/100,t};return {...k,ebenen:balkonGeschosse(h,r,k)}})}).filter(k=>k.ebenen.length);
}
const jeSeite=(l,seite)=>{const q=(l||[]).filter(x=>x.seite===seite);return q.length?{...q[0],n:q.length}:null};
// Einer rückt an seiner Wand entlang, höchstens bis zur Ecke oder zum Abstand vom Giebel; ein Querhaus auch um vor Meter aus der Fassade heraus.
function schiebe(h,teil,i,d,r={},vor=0){
  if(teil==='quer'){const q=h.quer?.[i],k=q&&Q.passend(h,{...q,x:q.x+d,t:klemme(q.t+vor,0,20)});if(k){h.quer[i]=k;Object.assign(h,raeumeQuer(h))}return}
  const l=teil==='gaube'?h.gauben:h.balkone,q=l?.[i];if(!q)return;const rand=teil==='gaube'?(r.gauben||gaubenRegeln([])).giebel:0,w=Math.max(0,seitenLaenge(h,q.seite)/2-rand-q.b/2);q.x=Math.round(klemme(q.x+d,-w,w)*100)/100;if(teil==='balkon')q.ebenen=balkonGeschosse(h,r,q);
}
/* Nach einer Änderung am Haus rücken Gauben und Balkone mit: Was nicht mehr passt, wird neu gesetzt oder fällt weg. */
function nachziehen(h,r={}){
  if(h.quer?.length)h.quer=h.quer.map(q=>Q.passend(h,q)).filter(Boolean);
  if(h.gauben?.length){const gut=g=>{const m=gaubeMass(h,g);return m&&Math.abs(g.x)+g.b/2<=seitenLaenge(h,g.seite)/2-.2&&m.zf<=first(h)-.05};if(!h.gauben.every(gut)){const art=h.gauben[0].art,neu=[...new Set(h.gauben.map(g=>g.seite))].filter(x=>traufseiten(h).includes(x)).flatMap(x=>gaubenReihe(h,x,jeSeite(h.gauben,x),r));h.gauben=neu.length&&neu.every(gut)?neu:gaubenVorschlag(h,r,{art})}}
  if(h.balkone?.length)h.balkone=h.balkone.map(k=>{const w=seitenLaenge(h,k.seite)/2,b=Math.min(k.b,2*w-.4),q={...k,b,x:klemme(k.x,b/2-w,w-b/2)};return {...q,ebenen:balkonGeschosse(h,r,q)}}).filter(k=>k.b>1&&k.ebenen.length);
  return h;
}
// Warum an diesem Haus keine Gauben stehen, in einem Satz; leer heißt: sie passen.
function gaubenGrund(h,r={},o={}){
  const R=r.gauben||gaubenRegeln([]);if(h.dach.form==='flach')return 'Auf einem Flachdach stehen keine Gauben.';if(R.erlaubt===false)return 'Gauben sind hier nicht zulässig.';
  if(h.dach.neigung<R.min-.01)return 'Gauben sind erst ab '+zahl(R.min)+'° zulässig, das Dach hat '+zahl(h.dach.neigung)+'°.';if(h.dach.neigung<20)return 'Unter 20° Neigung bringen Gauben keine Fläche.';
  if(gaubenVorschlag(h,r,o).length)return '';const frei=gaubenVorschlag(h,{...r,vollgeschosse:0,gfz:0},o).length;return frei?'Mit Gauben würde das Dachgeschoss zum Vollgeschoss, und '+(r.vollgeschosse&&ebenen(h,r).filter(x=>x.voll).length>=r.vollgeschosse?'mehr als '+r.vollgeschosse+' sind nicht zulässig.':'die GFZ ist ausgeschöpft.'):'An diesem Dach bringen Gauben keine Fläche.';
}

// Wie weit ein Vieleck über die Baugrenze tritt
const vorDerGrenze=(p,bf)=>Math.max(0,...p.map(q=>innen(q,bf,.01)?0:amRand(q,bf)));
const balkonText=h=>{const l=h.balkone||[],n=l.reduce((a,k)=>a+k.ebenen.length,0);if(!n)return '';const t=[...new Set(l.map(k=>k.t))];return n+' '+(n===1?'Balkon':'Balkone')+(t.length===1?', '+zahl(t[0])+' m tief':'')};
function balkonePruefen(h,r,bf){
  const R=r.balkone||balkonRegeln([]),l=h.balkone||[],out=[],nein=(t,o={})=>out.push({gut:false,text:t,...o});if(R.erlaubt===false)return [{gut:false,text:'Balkone sind nicht zulässig'}];
  const tief=Math.max(...l.map(k=>k.t)),eb=new Map(ebenen(h,r).map(e=>[e.ebene,e]));if(R.tief&&tief>R.tief+.005)nein('Balkone treten '+m(tief)+' m vor, zulässig sind '+m(R.tief)+' m');if(R.breite&&l.some(k=>k.b>R.breite+.005))nein('Ein Balkon ist breiter als '+m(R.breite)+' m');
  for(const k of l){const L=seitenLaenge(h,k.seite);if(Math.abs(k.x)+k.b/2>L/2+.02){nein('Ein Balkon steht über die Hausecke hinaus');break}}
  for(const k of l){const e=k.ebenen.map(n=>eb.get(n)).find(e=>e&&h.traufe-e.boden<2.1);if(!e)continue;if(!istGiebel(h,k.seite)){nein('Vor der Dachschräge steht kein Balkon');break}if(2*Math.abs(k.x)+k.b>giebelBreite(h,e.boden)+.02){nein('Ein Balkon im Dachgeschoss steht über die Dachhaut hinaus');break}if(R.dachTief&&k.t>R.dachTief+.005){nein('Balkon im Dachgeschoss '+m(k.t)+' m tief, zulässig sind '+m(R.dachTief)+' m');break}}
  if(bf){const v=Math.max(0,...l.map(k=>vorDerGrenze(balkonEcken(h,k),bf.p)));if(v>.02){const frei=Math.max(R.ueber,1.5);if(v>frei+.02)nein('Balkone treten '+m(v)+' m über die Baugrenze',{befreiung:true});else out.push({gut:true,hinweis:true,text:'Balkone treten '+m(v)+' m über die Baugrenze; '+(R.ueber>=v-.02?'das lässt der Bebauungsplan zu':'das kann als geringfügiges Vortreten zugelassen werden (§ 23 Abs. 3 BauNVO)')})}}
  if(!out.some(x=>!x.gut))out.unshift({gut:true,text:balkonText(h)+(R.gelesen?' passen zu den Vorschriften':'')});return out;
}

// ---------- Abstandsflächen ----------
const faktorVon=(L,r)=>L.faktorNutzung[r?.nutzung||'']??L.faktor,faktor=(land,nutzung,gross)=>faktorVon(recht({land,nutzung,gross}),{nutzung});
/* Die Klasse eines Hauses nach der Musterbauordnung § 2, in allen Ländern gleich: Es zählt der Fußboden des obersten Geschosses, in dem ein Aufenthalts-
   raum möglich ist, über dem Gelände (boden); dazu Zahl und Größe der Wohnungen, ohne Keller. frei: steht für sich. */
function hausklasse(h,r={},{bf=null,boden=h.gelaende,frei=true}={}){
  const e=ebenen(h,r),oben=e.findLast(x=>x.raum)||e.at(-1);if(!oben)return null;const hoehe=oben.boden-boden,we=wohnungen(h,r,bf),flaeche=e.filter(x=>x.ebene>=0).reduce((a,x)=>a+x.flaeche,0);
  return {klasse:hoehe<=7?we<=2&&flaeche<=400?frei?1:2:3:hoehe<=13&&flaeche/we<=400?4:5,hoehe,we,flaeche,frei,geschosse:e.filter(x=>x.oberirdisch&&x.raum).length};
}
/* Eine Tiefe, die nicht aus der Wandhöhe folgt: nach der Gebäudeklasse, oder das Mindestmaß vor kleinen Häusern. null: Es gilt der Faktor.
   Mehrere Baukörper, die zusammen ein Haus sind, gelten nicht als klein. */
function festeTiefe(h,r,L,feld){
  if(!L.fest&&(!L.klein||h.gruppe||L.klein.wohnen&&['GE','GI'].includes(r.nutzung)||faktorVon(L,r)*(first(h)+1.5-h.gelaende)<=L.min))return null;
  const k=hausklasse(h,r,{bf:feld?.baufenster?.find(b=>b.id===h.bf)||null});if(!k)return null;return L.fest?L.fest[k.klasse]:k.klasse<=2&&k.geschosse<=3?L.min:null;
}
// Wandhöhe H einer Seite: bis zur Dachhaut, dazu der Anteil von Dach oder Giebel nach Landesrecht; ohne Abzug zählt der Giebel bis zum First.
function wandhoehe(h,i,r={},k=1){
  const L=recht(r),T=Math.max(0,h.traufe-h.gelaende),d=steigung(h),w=h.dach.neigung;if(h.dach.form==='flach')return T;
  if(istGiebel(h,i))return T+d*(L.giebel?L.giebel(w,seitenLaenge(h,i),d,h):1);
  return T+Math.max(d*L.dach(w,faktorVon(L,r)*k),L.gauben&&h.gauben?.length?L.gauben(h,i).plus:0);
}
function tiefe(H,breite,r={},k=1,fest=null){
  if(fest!==null)return fest;const L=recht(r),t=Math.max(L.schmal&&breite<=L.schmal.breite?L.schmal.min:L.min,faktorVon(L,r)*k*H);return L.runde?Math.floor(t/L.runde+1e-6)*L.runde:t;
}
/* Alle Abstandsflächen eines Hauses vor seinen Wänden, jede konvex: Rechtecke, vor einem Giebel ohne Abzug dazu das Dreieck darüber (still:
   «umriss» am Rechteck zeigt beides). Vorbau, Gauben und Balkone, die zählen, haben eigene. halb: Seiten, vor denen die Hälfte genügt. */
function streifenAlle(h,r,feld,halb){
  const L=recht(r),e=ecken(h),out=[],k=i=>halb?.has(i)?.5:1,fest=festeTiefe(h,r,L,feld),T=Math.max(0,h.traufe-h.gelaende);
  const streifen=(w,H,seite,teil,rest=null)=>{const t0=tiefe(H,w.l,r,k(seite),fest),t=rest?rest(t0):t0,a={seite,teil,H,tiefe:t,n:w.n,wand:[w.a,w.b],p:[w.a,w.b,[w.b[0]+w.n[0]*t,w.b[1]+w.n[1]*t],[w.a[0]+w.n[0]*t,w.a[1]+w.n[1]*t]],...(L.winkel?{winkel:L.winkel}:{})};out.push(a);return a};
  /* Vor einem Giebel: mit einem Anteil seiner Höhe als Rechteck, sonst in seiner Form. T Traufe und G Spitze über dem Gelände;
     kappe: der Teil der Breite, in dem die Spitze nicht zählt (Niedersachsen). */
  const giebel=(w,T,G,i,teil)=>{
    if(L.giebel)return streifen(w,T+(G-T)*L.giebel(h.dach.neigung,w.l,G-T,h),i,teil);
    const kappe=Math.min(1,(L.giebelFrei||0)/w.l),F=T+(G-T)*(1-kappe),a=streifen(w,T,i,teil),t0=a.tiefe,t1=tiefe(F,w.l,r,k(i),fest);a.H=F;if(t1<=t0+.01)return;
    const fk=faktorVon(L,r)*k(i),v=klemme((t0/fk-T)/Math.max(EPS,G-T),0,1)/2,o=kappe/2,q=(u,t)=>[w.a[0]+(w.b[0]-w.a[0])*u+w.n[0]*t,w.a[1]+(w.b[1]-w.a[1])*u+w.n[1]*t],spitze=o>.001?[q(.5+o,t1),q(.5-o,t1)]:[q(.5,t1)];
    a.tiefe=t1;a.umriss=[w.a,w.b,q(1,t0),...(v>.001?[q(1-v,t0)]:[]),...spitze,...(v>.001?[q(v,t0)]:[]),q(0,t0)];out.push({seite:i,teil:'giebel',still:true,H:F,tiefe:t1,n:w.n,wand:[w.a,w.b],p:[q(v,t0),q(1-v,t0),...spitze],...(L.winkel?{winkel:L.winkel}:{})});
  };
  // Wird von jedem Punkt aus gemessen, reicht die Fläche an einer Ecke c im Bogen von einer Wand (Richtung a) zur nächsten (b).
  const bogen=(c,a,b,H,i)=>{
    const w=Math.atan2(a[0]*b[1]-a[1]*b[0],a[0]*b[0]+a[1]*b[1]);if(w<.02)return;const t=tiefe(H,99,r,1,fest),n=Math.max(2,Math.ceil(w/(18*RAD))),p=[c];
    for(let j=0;j<=n;j++){const s0=w*j/n,co=Math.cos(s0),si=Math.sin(s0);p.push([c[0]+(a[0]*co-a[1]*si)*t,c[1]+(a[0]*si+a[1]*co)*t])}
    const m0=Math.hypot(a[0]+b[0],a[1]+b[1])||1;out.push({seite:i,teil:'ecke',H,tiefe:t,n:[(a[0]+b[0])/m0,(a[1]+b[1])/m0],wand:[c,c],p,winkel:L.winkel});
  };
  for(let i=0;i<e.length;i++){const w=wandAus(e,i);if(istGiebel(h,i))giebel(w,T,Math.max(0,first(h)-h.gelaende),i,'haus');else streifen(w,wandhoehe(h,i,r,k(i)),i,'haus')}
  if(L.rund)for(let i=0;i<e.length;i++)bogen(e[i],wandAus(e,(i+e.length-1)%e.length).n,wandAus(e,i).n,T,i);
  // Ein Querhaus: vorn sein Giebel, an den Flanken seine Traufen mit dem Anteil seines Dachs
  for(const q of h.quer||[]){
    const l=Q.waende(h,q);if(!l.length)continue;const zv=Math.max(0,l[0].zv-h.gelaende),zf=Math.max(0,l[0].zf-h.gelaende);for(const w of l)w.giebel?giebel(w,zv,zf,q.seite,'quer'):streifen(w,zv+(zf-zv)*L.dach(h.dach.neigung,faktorVon(L,r)*k(q.seite)),q.seite,'quer');
    if(L.rund&&l.length>1){const [vorn,a,b]=l;for(const [x,y] of [[vorn,a],[b,vorn],[a,vorn],[vorn,b]])if(Math.hypot(x.b[0]-y.a[0],x.b[1]-y.a[1])<.01)bogen(x.b,x.n,y.n,zv,q.seite)}
  }
  // Ein Vorbau: Front und beide Flanken, nach außen (die Kante am Haus zählt nicht).
  const vor=(p,H,teil,seite,rest=null)=>{const q=linksherum(p);for(let i=0;i<4;i++){const w=wandAus(q,i),mi=[(w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2];if(e.some((_,j)=>j===seite&&abstand(mi,e[j],e[(j+1)%4])<.02))continue;streifen(w,H,seite,teil,rest)}};
  const an=anbauEcken(h);if(an)vor(an,Math.max(0,unten(h)+h.anbau.geschosse*h.hoehe-h.gelaende),'anbau',h.anbau.seite);
  // Gauben: in Baden-Württemberg zählt ihre Stirn zur Wandhöhe, sonst sind sie eine eigene Wand hinter der Fassade, in manchen Ländern erst ab einer Breite.
  for(const g of h.gauben||[]){const m=gaubeMass(h,g);if(!m||L.gaubeFrei?.(h,g)||L.gauben&&!L.gauben(h,g.seite).wand(g))continue;
    const hg=g.art==='giebel'?(m.zf-m.zv)*(L.giebel?L.giebel(h.dach.neigung,g.b,m.zf-m.zv,h):1):0,wand=L.gaubeAnWand,x0=g.x-g.b/2,x1=g.x+g.b/2,um=g.seite===0||g.seite===1,[a,b]=[anSeite(h,g.seite,um?x0:x1,wand?0:m.u),anSeite(h,g.seite,um?x1:x0,wand?0:m.u)];
    streifen({a,b,l:g.b,n:wandAus(e,g.seite).n},Math.max(0,(wand?h.traufe+g.s:m.zv)-h.gelaende)+hg,g.seite,'gaube')}
  if(h.balkone?.length)for(const seite of [0,1,2,3])if(!balkonFrei(h,seite,r,feld)){const l=h.balkone.filter(b=>b.seite===seite),rest=L.vorbau.rest&&l.reduce((a,b)=>a+b.b,0)<=L.vorbau.anteil*seitenLaenge(h,seite)+.005?L.vorbau.rest:null;for(const b of l)vor(balkonEcken(h,b),Math.max(0,balkonOben(h,b)-h.gelaende),'balkon',seite,rest)}
  return out;
}
function abstandsflaechen(h,r={},feld=null){
  const alle=streifenAlle(h,r,feld,null),L=recht(r);if(!L.halb||!feld?.grundstuecke?.length)return alle;
  // Zwei kurze Wände dürfen näher heran, wenn die beiden anderen den vollen Abstand halten: die, denen am meisten fehlt.
  const eigen=grundVon(h,feld),seiten=ecken(h).map((_,i)=>i),f=seiten.map(i=>Math.max(0,...alle.filter(a=>a.seite===i).map(a=>aufGrundstueck(a.p,eigen,feld.oeffentlich||[])))),kurz=seiten.filter(i=>f[i]>.05&&seitenLaenge(h,i)<=L.halb+.005).sort((a,b)=>f[b]-f[a]).slice(0,2);
  return kurz.length?streifenAlle(h,r,feld,new Set(kurz)):alle;
}
// Zum Zeichnen: je Wand eine Fläche, der Giebel in seiner Form.
const abstandsUmrisse=(h,r,feld)=>abstandsflaechen(h,r,feld).filter(a=>!a.still).map(a=>a.umriss?{...a,p:a.umriss}:a);
// Überdecken sich die Abstandsflächen zweier Häuser? Wände, die mehr als 75° zueinander stehen, zählen nicht.
function ueberdeckung(a,b){let f=0;for(const p of a)for(const q of b){const w=Math.acos(klemme(Math.abs(p.n[0]*q.n[0]+p.n[1]*q.n[1]),0,1))/RAD;if(w<=Math.max(p.winkel||WINKEL,q.winkel||WINKEL))f+=gemeinsam(p.p,q.p)}return f}
/* Liegt eine Abstandsfläche auf dem eigenen Grundstück? Auf öffentlichen Flächen reicht sie bis zu deren Mitte. */
function fehltHier(c,grund,oeffentlich,tol){
  for(let i=0;i<grund.length;i++)if(innen(c,grund[i],tol))return 0;
  const hier=Math.min(...grund.map(g=>amRand(c,g))),o=oeffentlich.find(o=>innen(c,o,tol));if(!o)return hier;
  const drueben=Math.min(...o.map((a,i)=>{const b=o[(i+1)%o.length],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];return grund.some(g=>amRand(m,g)<.5)?Infinity:abstand(c,a,b)}));
  return hier>drueben+tol?(hier-drueben)/2:0;
}
// bis: Ab diesem Maß genügt es zu wissen, dass etwas fehlt; dann ist beim ersten Punkt Schluss.
function aufGrundstueck(p,grund,oeffentlich=[],tol=.05,bis=Infinity){
  let fehlt=0;
  for(let s0=0;s0<4;s0++)for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],t=s0/4,f=fehltHier([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])],grund,oeffentlich,tol);if(f>fehlt){fehlt=f;if(fehlt>bis)return fehlt}}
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
// Alles, was ein Haus am Boden bedeckt: der Baukörper, sein Vorbau und seine Querhäuser vor der Fassade
const grundrisse=h=>koerper(h).map(k=>k.p);
const imHaus=(h,x,y)=>{const q=drehe([[x,y]],-h.dreh,[h.x,h.y])[0];return [q[0]-h.x,q[1]-h.y]};
function koerper(h){const e=ecken(h),an=anbauEcken(h);return [{p:e,h},...(an?[{p:an,oben:unten(h)+h.anbau.geschosse*h.hoehe}]:[]),...(h.quer||[]).map(q=>({p:Q.grund(h,q),quer:h})).filter(k=>k.p)]}
function hoeheAn(k,x,y){
  if(k.quer){const z0=Q.hoehe(k.quer,...imHaus(k.quer,x,y));return z0>-1e9?z0:k.quer.traufe}
  if(!k.h)return k.oben;const h=k.h;if(h.dach.form==='flach')return h.traufe;
  const q=drehe([[x,y]],-h.dreh,[h.x,h.y])[0],u=h.dach.first==='l'?Math.abs(q[1]-h.y):Math.abs(q[0]-h.x),half=spanne(h)/2;let a=(half-u)*Math.tan(h.dach.neigung*RAD);
  if(h.dach.form==='walm'){const v=h.dach.first==='l'?h.l/2-Math.abs(q[0]-h.x):h.b/2-Math.abs(q[1]-h.y);a=Math.min(a,v*Math.tan(h.dach.neigung*RAD))}
  let oben=h.traufe+Math.max(0,a);if(h.gauben?.length)oben=Math.max(oben,gaubenHoehe(h,q[0]-h.x,q[1]-h.y));if(h.quer?.length)oben=Math.max(oben,Q.hoehe(h,q[0]-h.x,q[1]-h.y));return oben;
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
  const out=[],p=(art,gut,text,o={})=>out.push({art,gut,text,...o}),af=haeuser.map(h=>abstandsflaechen(h,r,feld)),grund=feld.grundstuecke||[];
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
    if(h.quer?.length)for(const x of querPruefen(h,r,bf))p('quer',x.gut,x.text,{haus:h.id,wer,...(x.hinweis?{hinweis:true}:{}),...(x.befreiung?{befreiung:true}:{})});
    if(h.gauben?.length)for(const x of gaubenPruefen(h,r))p('gauben',x.gut,x.text,{haus:h.id,wer});
    if(h.balkone?.length)for(const x of balkonePruefen(h,r,bf))p('balkon',x.gut,x.text,{haus:h.id,wer,...(x.hinweis?{hinweis:true}:{}),...(x.befreiung?{befreiung:true}:{})});
    if(h.anbau&&r.anbau){const w=wandAus(e,h.anbau.seite).l;p('anbau',h.anbau.t<=(r.anbau.tiefe??99)+.005&&h.anbau.l<=(r.anbau.anteil??1)*w+.005,'Vorbau '+m(h.anbau.t)+' m tief, '+Math.round(h.anbau.l/w*100)+' % der Wand',{haus:h.id,wer})}
    // Ein Umriss mit Hof steht sich selbst gegenüber: Auch dort dürfen sich die Abstandsflächen nicht überdecken (Musterbauordnung § 6 Abs. 3).
    if(h.um){let f=0;const l=af[i];for(let a=0;a<l.length;a++)for(let b=a+1;b<l.length;b++){const c=l[a].n[0]*l[b].n[0]+l[a].n[1]*l[b].n[1];if(c<0&&Math.acos(klemme(-c,0,1))/RAD<=WINKEL)f+=gemeinsam(l[a].p,l[b].p)}if(f>.1)p('hof',false,'Im Hof überdecken sich die Abstandsflächen auf '+zahl(rund(f,.1))+' m²; zulässig ist das nur bei einem vor fremder Sicht geschützten Gartenhof von Wohngebäuden der Klassen 1 und 2',{haus:h.id,wer})}
    if(grund.length){const eigen=grundVon(h,feld),f=Math.max(0,...af[i].map(a=>aufGrundstueck(a.p,eigen,feld.oeffentlich||[])));p('grenze',f<=.05,f<=.05?'Abstandsflächen liegen auf dem Grundstück':'Abstandsfläche ragt '+m(f)+' m über die Grenze',{haus:h.id,wer,fehlt:f})}
  });
  // Was zu einem Gebäude gehört (gruppe, aus dem Skizzenbuch), hält zu sich selbst keinen Abstand.
  for(let i=0;i<haeuser.length;i++)for(let j=i+1;j<haeuser.length;j++){if(haeuser[i].gruppe&&haeuser[i].gruppe===haeuser[j].gruppe)continue;const f=ueberdeckung(af[i],af[j]);p('abstand',f<=.1,f<=.1?'Abstandsflächen zwischen '+(haeuser[i].name||'Haus '+(i+1))+' und '+(haeuser[j].name||'Haus '+(j+1))+' frei':'Abstandsflächen von '+(haeuser[i].name||'Haus '+(i+1))+' und '+(haeuser[j].name||'Haus '+(j+1))+' überdecken sich auf '+zahl(rund(f,.1))+' m²')}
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
  for(let i=0;i<e.length;i++){const w=wandAus(e,i),c=w.n[0]*d[0]+w.n[1]*d[1];if(c<.5)continue;
    for(const x of ebenen(h,r)){const ueber=h.traufe-x.boden,am=q=>{const m0=q.seite===i?Q.mass(h,q):null;return !m0?0:m0.zv-x.boden>=1.9?q.b:klemme(2*(m0.zf-x.boden-1.9)/m0.tan,0,q.b)},b=istGiebel(h,i)?Math.min(w.l,(x.haupt-(h.quer?.length?Q.flaeche(h,x.boden,r.licht||2.3):0))/(h.l*h.b)*w.l):ueber>=1.8?w.l:(h.quer||[]).reduce((q,k)=>q+am(k),0)+(h.gauben||[]).reduce((q,g)=>{const m0=g.seite===i?gaubeMass(h,g):null;return m0&&m0.zv-x.boden>=1.9&&m0.z0-x.boden<1.6?q+g.b:q},0);if(!b)continue;
      let gut=0;for(const t of [.2,.5,.8]){const p=[w.a[0]+(w.b[0]-w.a[0])*t+w.n[0]*.3,w.a[1]+(w.b[1]-w.a[1])*t+w.n[1]*.3];if(frei(p,x.boden+1.5,d,0,feldKoerper,120,2))gut++}sum+=b*gut/3}
  }
  return sum;
}
// Die Wände, die einander gegenüberstehen können: oben ist die Traufe, am Giebel der First; ein Querhaus mit dem, was vor der Fassade steht.
function waendeVon(h){
  const e=ecken(h),l=e.map((_,i)=>({...wandAus(e,i),oben:istGiebel(h,i)?first(h):h.traufe}));
  for(const q of h.quer||[]){const g=Q.grund(h,q),m0=Q.mass(h,q);if(g)for(const i of [0,1,2,3])if(i!==(q.seite<2?2:0))l.push({...wandAus(g,i),oben:i%2?m0.zv:m0.zf})}
  return l;
}
/* Verbauung: Winkel vom EG-Fenster (1,15 m über dem Boden) zur Oberkante der Wand gegenüber; am Giebel zählt der First. */
function verbauung(a,b){
  const wb=waendeVon(b);let max=0;
  for(const w of waendeVon(a)){const m0=[(w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2];
    for(const v of wb){if(w.n[0]*v.n[0]+w.n[1]*v.n[1]>-.5)continue;const c=[(v.a[0]+v.b[0])/2,(v.a[1]+v.b[1])/2],ab=(c[0]-m0[0])*w.n[0]+(c[1]-m0[1])*w.n[1];if(ab<=.5)continue;
      const r=[-w.n[1],w.n[0]],pos=q=>(q[0]-m0[0])*r[0]+(q[1]-m0[1])*r[1],lo=Math.min(pos(v.a),pos(v.b)),hi=Math.max(pos(v.a),pos(v.b));if(hi<-w.l/2+.5||lo>w.l/2-.5)continue;   // steht nicht gegenüber
      max=Math.max(max,Math.atan2(Math.max(0,v.oben-(a.eg+1.15)),ab)/RAD)}}
  return max;
}
/* Kennzahlen einer Variante. genau: auch Sonne (langsamer); beim Suchen zuerst ohne. */
function kennzahlen(haeuser,feld,r,{genau=true}={}){
  const nachbarn=(feld.nachbarn||[]).map(n=>({p:n.p,oben:n.h})),alle=haeuser.map(koerper),gf=(feld.grundstuecke||[]).reduce((a,g)=>a+flaeche(g),0);
  const k={bgf:0,grund:0,balkon:0,bri:0,wohnen:0,wohnungen:0,blick:0,verbauung:0,sonne:null,sonnig:null,av:0,frei:null,haeuser:[]};let huell=0;
  haeuser.forEach((h,i)=>{
    // Ein Umriss mit Hof verschattet und verstellt sich auch selbst; beim Rechteck kann das nicht sein.
    const andere=[...nachbarn,...alle.filter((_,j)=>j!==i||h.um).flat()],b=bgf(h,r),f=fensterNach(h,r.blick,andere,r);let vb=0;haeuser.forEach((q,j)=>{if(j!==i||h.um)vb=Math.max(vb,verbauung(h,q))});
    const x={id:h.id,name:h.name||'Haus '+(i+1),bgf:b,grund:grundflaeche(h),balkon:balkonFlaeche(h),bri:rauminhalt(h),wohnen:wohnflaeche(h,r),wohnungen:wohnungen(h,r,(feld.baufenster||[]).find(q=>q.id===h.bf)),blick:f,verbauung:vb,traufe:h.traufe,first:first(h),ebenen:ebenen(h,r)};
    if(genau){const e=ecken(h);let l=0,gut=0;x.seiten=e.map((_,s0)=>{const w=wandAus(e,s0),p=[(w.a[0]+w.b[0])/2+w.n[0]*.2,(w.a[1]+w.b[1])/2+w.n[1]*.2],std=sonnenstunden(p,h.eg+1.5,w.n,TAGE.maerz,andere,{breite:r.breite,nord:r.nord});l+=w.l;if(std>=4)gut+=w.l;return {richtung:azimut(w.n,r.nord||0),stunden:std,l:w.l}});x.sonne=Math.max(...x.seiten.map(y=>y.stunden));x.sonnig=l?gut/l:0}
    k.haeuser.push(x);k.bgf+=b;k.grund+=x.grund;k.balkon+=x.balkon;k.bri+=x.bri;k.wohnen+=x.wohnen;k.wohnungen+=x.wohnungen;k.blick+=f;k.verbauung=Math.max(k.verbauung,vb);huell+=huelle(h);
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
  const eigen=grundVon(h,feld),passt=x=>abstandsflaechen({...h,traufe:x},r,feld).every(a=>aufGrundstueck(a.p,eigen,feld.oeffentlich||[],.05,.05)<=.05);
  if(passt(t))return t;let lo=h.eg+2.2,hi=t;if(lo>=hi||!passt(lo))return null;for(let i=0;i<12;i++){const mi=(lo+hi)/2;passt(mi)?lo=mi:hi=mi}return Math.floor(lo*100)/100;
}
/* Dasselbe Haus mit den Gauben, die passen. Zählen sie bei den Abstandsflächen, sinkt die Traufe, bis es wieder stimmt. null: sie bringen nichts. */
function mitGauben(h,bf,feld,r,o={}){
  o={halt:x=>haltGrz([x],feld,r),...o};
  let g=gaubenVorschlag(h,r,o);if(!g.length)return null;let x={...h,gauben:g};const t=hoechsteTraufe(x,bf,feld,r);if(t===null)return null;
  if(t<h.traufe-.01){x={...h,traufe:t};g=gaubenVorschlag(x,r,o);if(!g.length)return null;x.gauben=g;const t2=hoechsteTraufe(x,bf,feld,r);if(t2===null||t2<t-.01)return null}
  return bgf(x,r)>bgf(h,r)+1?x:null;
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
        const t=hoechsteTraufe(h,eng,feld,r);if(t===null||t<h.eg+2.2)continue;h.traufe=t;out.push(v.gauben&&mitGauben(h,eng,feld,r)||h);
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
function einpassen(haeuser,r,feld){
  const frei0=hs=>{const a=hs.map(h=>abstandsflaechen(h,r,feld));for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)if(ueberdeckung(a[i],a[j])>.1)return false;return true};
  if(frei0(haeuser))return haeuser;const tief=haeuser.map(h=>h.eg+2.2),mit=d=>haeuser.map((h,i)=>({...h,traufe:Math.max(tief[i],h.traufe-d)}));let hi=Math.max(...haeuser.map((h,i)=>h.traufe-tief[i])),lo=0;
  if(!frei0(mit(hi)))return null;for(let i=0;i<9;i++){const mi=(lo+hi)/2;frei0(mit(mi))?hi=mi:lo=mi}
  // Sinkt die Traufe, passen auch die Gauben neu; stoßen sie dann an, bleibt das Haus ohne.
  const aus=mit(Math.ceil(hi*100)/100);if(!aus.some(h=>h.gauben?.length))return aus;const neu=aus.map(h=>h.gauben?.length?{...h,gauben:gaubenVorschlag(h,r,{halt:x=>haltGrz([x],feld,r)})}:h);return frei0(neu)?neu:aus.map(h=>({...h,gauben:[]}));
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
  const bfs=(feld.baufenster||[]).filter(b=>!fenster||fenster.includes(b.id)),listen=[],gauben=[];let geprueft=0,einzeln=0;
  for(const bf of bfs){const v={...vorgaben,first:vorgaben.first||undefined,...(vorgaben.je?.[bf.id]||{})},g=haeuserSchritte(bf,feld,r,v);let q=g.next();while(!q.done){yield {teil:'haeuser',anteil:(listen.length+q.value)/bfs.length*.35};q=g.next()}const e=q.value;geprueft+=e.geprueft;einzeln+=e.haeuser.length;if(vorgaben.gauben){const b=mit=>e.haeuser.reduce((a,h)=>!!h.gauben?.length===mit&&(!a||bgf(h,r)>a.f)?{f:bgf(h,r),h}:a,null),ja=b(true),ohne=b(false);gauben.push({bf:bf.id,mit:ja&&Math.round(ja.f),ohne:ohne&&Math.round(ohne.f),neigung:ja?.h.dach.neigung??null,tief:ja?spanne(ja.h):null,plus:ja?Math.round(ja.f-bgf({...ja.h,gauben:[]},r)):0})}listen.push(auswahl(e.haeuser.map(h=>({h,k:kennzahlen([h],feld,r,{genau:false})})),bfs.length>2?Math.min(jeHaus,Math.max(5,Math.floor(40000**(1/bfs.length)))):jeHaus).map(x=>x.h));yield {teil:'haeuser',anteil:listen.length/bfs.length*.35}}
  if(!listen.length||listen.some(l=>!l.length))return {geprueft,zulaessig:0,linie:[],alle:[],vorschlaege:[]};
  const kombis=listen.reduce((a,l)=>a.flatMap(x=>l.map(h=>[...x,h])),[[]]),alle=[];let n=0;
  for(const c of kombis){n++;const hs=c.length>1?einpassen(c,r,feld):c;if(hs){
    // Reißen erst die Gauben die GFZ, steht dieselbe Kombination ohne sie zur Wahl.
    const x=haltGrz(hs,feld,r)?hs:hs.some(h=>h.gauben?.length)?(o=>haltGrz(o,feld,r)?o:null)(hs.map(h=>({...h,gauben:[]}))):null;if(x)alle.push({haeuser:x,k:kennzahlen(x,feld,r,{genau:false})})}if(n%400===0)yield {teil:'paare',anteil:.35+.5*n/kombis.length}}
  if(listen.length>1)geprueft+=kombis.length;
  const an=KRITERIEN.filter(x=>(wichtig[x.key]||0)>0&&(x.key!=='verbauung'||bfs.length>1)&&(x.key!=='blick'||r.blick!==null&&r.blick!==undefined));
  // Sonne ist langsam: nur für die, die sonst gut sind.
  const vor=an.filter(x=>x.key!=='sonnig');let engere=alle;
  if(wichtig.sonnig){engere=auswahl2(alle,vor,260);let i=0;for(const x of engere){x.k=kennzahlen(x.haeuser,feld,r);if(++i%20===0)yield {teil:'sonne',anteil:.85+.12*i/engere.length}}}
  const mass=werten(engere,an,wichtig);for(const x of engere)x.punkte=mass(x.k);
  const linie=paretolinie(engere,an).sort((a,b)=>b.k.bgf-a.k.bgf);
  return {geprueft,zulaessig:alle.length,einzeln,linie,alle:engere,kriterien:an.map(x=>x.key),gauben,vorschlaege:vorschlaege(engere,an,wichtig).map(x=>vorgaben.quer?mitQuer(x,feld,r,{genau:!!wichtig.sonnig}):x).map(x=>vorgaben.balkone?mitBalkonen(x,feld,r,{genau:!!wichtig.sonnig}):x)};
}
// Querhäuser an eine fertige Variante: Haus für Haus, jedes zusammen mit den anderen geprüft; Gauben rücken daneben, wenn sie dort noch passen.
function mitQuer(x,feld,r,{genau=true}={}){
  let hs=x.haeuser;
  hs.forEach((h,i)=>{
    const andere=hs.filter((_,j)=>j!==i),quer=querVorschlag(h,r,feld,(feld.baufenster||[]).find(b=>b.id===h.bf),{andere});if(!quer.length)return;let neu=raeumeQuer({...h,quer});
    if(h.gauben?.length){const g={...neu,gauben:gaubenVorschlag(neu,r,{halt:q=>haltGrz([q,...andere],feld,r)})},zahlN=q=>pruefe([q,...andere],feld,r).filter(y=>!y.gut&&!y.offen).length;if(bgf(g,r)>bgf(neu,r)+1&&zahlN(g)<=zahlN(neu))neu=g}
    hs=hs.map((k,j)=>j===i?neu:k);
  });
  return hs===x.haeuser?x:{...x,haeuser:hs,k:kennzahlen(hs,feld,r,{genau})};
}
/* Balkone an eine fertige Variante: nur so viele, wie GRZ, Abstandsflächen und die Häuser untereinander noch tragen. */
function mitBalkonen(x,feld,r,{genau=true}={}){
  const eigen=(hs,feld0)=>{const a=hs.map(h=>abstandsflaechen(h,r,feld0));for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)if(ueberdeckung(a[i],a[j])>.1)return false;return true};
  for(const tief of [null,1.5,1.2]){const hs=x.haeuser.map(h=>({...h,balkone:balkonVorschlag(h,r,feld,(feld.baufenster||[]).find(b=>b.id===h.bf),{tief})}));if(!hs.some(h=>h.balkone.length))continue;if(haltGrz(hs,feld,r)&&eigen(hs,feld)){const p=pruefe(hs,feld,r);if(p.some(q=>q.art==='balkon'&&!q.gut))continue;return {...x,haeuser:hs,k:kennzahlen(hs,feld,r,{genau})}}}
  return x;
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
const aehnlich=(a,b)=>a.haeuser.every((h0,i)=>{const h=laengs(h0),q=laengs(b.haeuser[i]),n=x=>Math.round((x.traufe-x.eg)/x.hoehe),w=Math.abs(((h.dreh-q.dreh)%180+180)%180);return Math.abs(h.l-q.l)<1.6&&Math.abs(h.b-q.b)<1.6&&(w<10||w>170)&&h.dach.form===q.dach.form&&(h.dach.form==='flach'||h.dach.first===q.dach.first&&Math.abs(h.dach.neigung-q.dach.neigung)<9)&&n(h)===n(q)&&!!h.anbau===!!q.anbau&&!!h.gauben?.length===!!q.gauben?.length&&Math.hypot(h.x-q.x,h.y-q.y)<2.6});
/* Fünf Vorschläge: die beste mit mindestens 100, 95, 90, 85 und 80 % der größten Fläche, nach dem, was sonst noch zählt, und jede sichtbar
   anders als die vorigen. Bleiben so weniger als drei, füllen ähnliche auf. */
const gleich=(a,b)=>a.haeuser.every((h,i)=>{const q=b.haeuser[i];return Math.abs(h.l-q.l)<.3&&Math.abs(h.b-q.b)<.3&&h.dach.first===q.dach.first&&h.dach.form===q.dach.form&&Math.abs(h.dach.neigung-q.dach.neigung)<.1&&Math.abs(h.x-q.x)+Math.abs(h.y-q.y)<1&&!!h.anbau===!!q.anbau&&!!h.gauben?.length===!!q.gauben?.length});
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
function laengs(h){if(h.l>=h.b-EPS)return h;return {...h,l:h.b,b:h.l,dreh:h.dreh>0?h.dreh-90:h.dreh+90,dach:{...h.dach,first:h.dach.first==='l'?'b':'l'},anbau:h.anbau?{...h.anbau,seite:(h.anbau.seite+(h.dreh>0?1:3))%4}:null,...Object.fromEntries(['gauben','balkone','quer'].filter(k=>h[k]).map(k=>[k,h[k].map(g=>({...g,seite:(g.seite+(h.dreh>0?1:3))%4,x:(h.dreh>0?g.seite%2===1:g.seite%2===0)?-g.x:g.x}))]))}}

// ---------- Festsetzungen ----------
const ARTEN=Object.freeze([
  ['nutzung','Art der Nutzung'],['grz','GRZ'],['gfz','GFZ'],['vollgeschosse','Vollgeschosse'],['th','Traufhöhe'],['gh','Gebäudehöhe'],['bauweise','Bauweise'],['haustyp','Hausform'],['wohnungen','Wohnungen je Haus'],['dachform','Dachform'],['neigung','Dachneigung'],['anbau','Vorbauten'],['abstand','Abstandsflächen'],
  ['firstrichtung','Firstrichtung'],['grundstueck','Größe des Grundstücks'],['stellplaetze','Stellplätze'],['tiefgarage','Tiefgarage'],['nebenanlagen','Nebenanlagen'],['gruen','Grün und Bäume'],['gestaltung','Gestaltung'],['wasser','Regenwasser'],['laerm','Lärm'],['rechte','Geh-, Fahr- und Leitungsrechte'],['sonstiges','Sonstiges']
]);
const ART=new Map(ARTEN),RECHNET=Object.freeze(['nutzung','grz','gfz','vollgeschosse','th','gh','wohnungen','dachform','neigung','anbau']);
/* Die wievielte Fassung der Rechnung. Wer ändert, was zählt oder geprüft wird (RECHNET, KRITERIEN, die Vorgaben in LEER(), die Regeln der Suche), zählt hier eins weiter.
   Ein Ergebnis von vorher heißt dann «mit einer früheren Fassung gerechnet»; sonst behauptete die Seite, in der Studie habe sich etwas geändert. */
const RECHNUNG=2;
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
  const t=s(name).normalize('NFC').toLowerCase();if(/vorbescheid/.test(t))return 'recht';if(/(ü|ue)bersicht|ueberischt|gesamtplan|rahmenplan|leitbild|konzept/.test(t))return 'ueberblick';if(/voranfrage|bauantrag|planunterlagen|variante|machbarkeit/.test(t))return 'entwurf';
  if(/b-?plan\b|bebauungsplan|festsetzung|satzung|bauvorschrift|(^|[^a-zäöü])(ö|oe)bv/.test(t))return 'recht';return /gutachten|begr(ü|ue)ndung|umweltbericht|stellungnahme|abw(ä|ae)gung/.test(t)?'ueberblick':'';
}
/* Die wievielte Fassung des Lesens. Seit der zweiten (24.12.2026) bleiben zwei Vorschriften mit derselben Zahl zwei Zeilen, und Sätze ohne Zeile werden
   nachgelesen. Eine Unterlage aus einer früheren Fassung bietet die Seite zum Nachlesen an. */
const LESUNG=2;
/* Sagen zwei gelesene Zeilen dasselbe? Womit gerechnet wird, das gibt es je Geltungsbereich einmal: Da genügt der Wert. Sonst entscheidet der Wortlaut:
   «mindestens 0,40 m unter dem First» steht in einer Satzung bei den Gauben und noch einmal beim Querhaus. x, y: Zeilen der KI oder der Studie. */
const WORTE=t=>new Set(s(t).toLowerCase().match(/\d+(?:[.,]\d+)*|\p{L}{3,}/gu)||[]);
const deckt=(a,b)=>{const x=WORTE(a),y=WORTE(b);if(!x.size||!y.size)return 0;let n=0;for(const w of x)if(y.has(w))n++;return n/Math.min(x.size,y.size)};
function dieselbe(x,y){
  if(x.art!==y.art)return false;const klein=t=>s(t).toLowerCase().trim(),wort=klein(x.wert)===klein(y.wert),zahlen=[x,y].every(f=>f.zahl!==null&&f.zahl!==undefined);if(zahlen?x.zahl!==y.zahl:!wort)return false;if(RECHNET.includes(x.art))return true;
  if(deckt(x.kurz||x.wert,y.kurz||y.wert)<(wort?.5:.8))return false;
  const von=f=>f.quelle&&typeof f.quelle==='object'?f.quelle:f,a=von(x),b=von(y),p=ziff(a.ziffer),q=ziff(b.ziffer),m=[a,b].map(f=>WORTE(f.zitat).size),z0=s(a.zitat)&&s(b.zitat)?deckt(a.zitat,b.zitat):null;
  // Wörtlich dasselbe ist dasselbe, auch wenn zwei Unterlagen es verschieden nummerieren.
  if(z0>=.95&&Math.min(...m)>=.8*Math.max(...m))return true;
  // Sonst sind zwei Nummern, die nichts miteinander zu tun haben, zwei Vorschriften; «1.2» und «1.2.2» können dieselbe meinen.
  if(/^\d/.test(p)&&/^\d/.test(q)&&p!==q&&!p.startsWith(q+'.')&&!q.startsWith(p+'.'))return false;
  // Aus der Zeichnung ist das Zitat oft nur ein Zeichen («E» für Einzelhäuser): Dann genügen Wert und Kurzfassung.
  return z0===null||!!a.bild||!!b.bild||z0>=.8;
}
/* Sätze einer Seite, die etwas verlangen und zu denen noch keine Zeile steht, gemessen an den Wörtern der Zitate. zeilen: [{zitat}] dieser Seite. */
const GEBOT=/(?:^|[^\p{L}])(?:muss|müssen|darf|dürfen|unzulässig|zulässig|mindestens|höchstens|maximal|(?:mind|max)\.|(?:ist|sind)\s[^.]{0,120}\s(?:zu\s\p{L}+n|\p{L}{2,}zu\p{L}{3,}n))(?!\p{L})/iu;
// Ein Satz endet nicht hinter «max.», «Nr.» oder einem einzelnen Buchstaben («z. B.»).
const SATZ=/(?<!(?:^|[^\p{L}])(?:\p{L}|[Mm]ax|[Mm]ind|[Cc]a|[Bb]zw|[Nn]r|[Aa]bs|[Aa]rt|[Vv]gl|[Gg]gf|[Ii]nkl|[Ee]inschl|[Gg]em|[Ss]t)\.)(?<=[.;])\s+(?=[\p{Lu}„(]|\d+(?:\.\d+)*\.?\s+\p{Lu})/u;
function ohneZeile(text,zeilen){
  const satz=s(text).replace(/(\p{L})-\s*\n\s*(\p{Ll})/gu,'$1$2').replace(/\s+/g,' ').split(SATZ);
  return satz.map(x=>x.trim()).filter(x=>x.length>=30&&x.length<=400&&WORTE(x).size>4&&GEBOT.test(x)&&!(zeilen||[]).some(z=>WORTE(z.zitat).size>2&&deckt(z.zitat,x)>=.7));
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
  r.gauben=gaubenRegeln(state.festsetzungen||[]);r.balkone=balkonRegeln(state.festsetzungen||[]);r.quer=querRegeln(state.festsetzungen||[]);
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
const befreiungen=p=>p.filter(x=>!x.gut&&['zone','gh','th','neigung','dachform','vollgeschosse','grz','gfz','baufenster','we','anbau','gauben','balkon','quer'].includes(x.art)).map(x=>(x.wer?x.wer+': ':'')+x.text);


// ---------- Der Stand einer Studie ----------
const LEER=()=>({version:1,grundlage:{land:'BY',gross:false,nord:0,breite:48.4,blick:null,gelaende:0,bezug:null,zusammen:false},bild:null,flaechen:[],festsetzungen:[],vorgaben:{eg:null,hoehe:3,gg:false,tief:15,wohnung:95,anbau:false,gauben:null,balkone:null,schritt:1,befreiung:{}},wichtig:{bgf:2,blick:0,verbauung:2,sonnig:1,frei:0,av:1},ergebnis:null,varianten:[],blatt:{zeigen:[],empfehlung:null,text:'',kosten:null,zeit:true},versatz:[0,0]});
const obj=o=>o&&typeof o==='object'&&!Array.isArray(o)?o:{};
/* Was gespeichert ist, in eine vollständige Form gebracht; Unbekanntes bleibt draußen, damit alte und kaputte Stände öffnen. */
function normal(st){
  const l=LEER(),q=obj(st),dinge=x=>(Array.isArray(x)?x:[]).filter(u=>u&&typeof u==='object').slice(0,80),pt=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite),id=x=>/^[\w-]{1,40}$/.test(s(x)),g={...l.grundlage,...obj(q.grundlage)};
  const flaechen=(Array.isArray(q.flaechen)?q.flaechen:[]).filter(f=>f&&id(f.id)&&s(f.art)&&Array.isArray(f.p)&&f.p.every(pt)&&(f.art==='hoehe'?f.p.length===1:f.p.length>2)).slice(0,400).map(f=>({...f,name:s(f.name).slice(0,60)}));
  const festsetzungen=(Array.isArray(q.festsetzungen)?q.festsetzungen:[]).filter(f=>f&&id(f.id)&&ART.has(f.art)).slice(0,400).map(f=>({...f,wert:s(f.wert).slice(0,400),gilt:s(f.gilt)||'alle',stand:['gelesen','bestaetigt','verworfen'].includes(f.stand)?f.stand:'gelesen'}));
  const zahlen=(o,...k)=>o&&typeof o==='object'&&k.every(x=>Number.isFinite(o[x])),anbauten=h0=>{const {um,...h}=h0,schraeg=um&&U.geht(um)&&U.vz(um)>0;return {...h,...(schraeg?{um,dach:{...h.dach,form:'flach'},anbau:null}:{}),...(h.gauben?{gauben:(Array.isArray(h.gauben)?h.gauben:[]).filter(g=>zahlen(g,'seite','x','b','s','u')&&GAUBE[g.art]&&g.b>0&&g.s>0).slice(0,60)}:{}),...(h.balkone?{balkone:(Array.isArray(h.balkone)?h.balkone:[]).filter(k=>zahlen(k,'seite','x','b','t')&&[0,1,2,3].includes(k.seite)&&k.b>0&&k.t>0&&Array.isArray(k.ebenen)).slice(0,60).map(k=>({...k,ebenen:k.ebenen.filter(Number.isInteger).slice(0,12)})).filter(k=>k.ebenen.length)}:{}),...(h.quer?{quer:(Array.isArray(h.quer)?h.quer:[]).filter(k=>zahlen(k,'seite','x','b','t','s')&&[0,1,2,3].includes(k.seite)&&k.b>0&&k.t>=0&&k.s>=0).slice(0,8)}:{}),...(schraeg?{gauben:[],balkone:[],quer:[]}:{})}};
  const haus=h=>h&&id(h.id)&&[h.x,h.y,h.l,h.b,h.traufe,h.eg].every(Number.isFinite)&&h.l>1&&h.b>1&&DACH[h.dach?.form],varianten=(Array.isArray(q.varianten)?q.varianten:[]).filter(v=>v&&id(v.id)&&Array.isArray(v.haeuser)&&v.haeuser.length&&v.haeuser.every(haus)).slice(0,40).map(v=>({...v,name:s(v.name).slice(0,80),haeuser:v.haeuser.map(anbauten)}));
  return {...l,...q,version:1,grundlage:g,bild:q.bild&&id(q.bild.file_id)&&q.bild.m>0?q.bild:null,flaechen,festsetzungen,varianten,vorgaben:{...l.vorgaben,...obj(q.vorgaben),befreiung:obj(obj(q.vorgaben).befreiung)},wichtig:{...l.wichtig,...obj(q.wichtig)},ergebnis:q.ergebnis&&Array.isArray(q.ergebnis.vorschlaege)?q.ergebnis:null,blatt:{...l.blatt,...obj(q.blatt),zeigen:(Array.isArray(obj(q.blatt).zeigen)?q.blatt.zeigen:[]).filter(id)},versatz:pt(q.versatz)?q.versatz:[0,0],ort:ortAus(q.ort),planfund:planfundAus(q.planfund),unterlagen:dinge(q.unterlagen),verweise:dinge(q.verweise),gesehen:(Array.isArray(q.gesehen)?q.gesehen:[]).map(s).slice(0,20)};
}
/* Woran eine Suche hängt, als kurze Spur: Flächen, Festsetzungen, Grundlage, Vorgaben und was zählt. Vor dem Sichern und nach dem Laden gleich,
   auch wenn die Datenbank die Felder in anderer Reihenfolge zurückgibt oder normal() einen leeren Wert ergänzt. */
function spur(st){
  const q=normal({flaechen:st.flaechen,festsetzungen:st.festsetzungen,grundlage:st.grundlage,vorgaben:st.vorgaben,wichtig:st.wichtig}),
    geordnet=x=>Array.isArray(x)?x.map(geordnet):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,geordnet(x[k])])):x,
    t=JSON.stringify(geordnet([q.flaechen.filter(f=>f.von!=='amtlich'||f.art==='grundstueck').map(f=>[f.art,f.p,f.gh,f.h,f.z,!!f.aus]),q.festsetzungen.filter(f=>f.stand!=='verworfen'&&(RECHNET.includes(f.art)||betrifftDran(f))).map(f=>[f.art,f.wert,f.zahl,f.gilt]),q.grundlage,q.vorgaben,q.wichtig]));
  let h=7;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return h;
}
// Was das Office über Bebauungspläne an diesem Ort gefunden hat: bekannte Formen, und als Adresse nur Seiten im Netz.
function planfundAus(o){
  if(!o||typeof o!=='object'||!Array.isArray(o.plaene))return null;const adr=u=>/^https?:\/\//i.test(s(u))?s(u).slice(0,900):'',l=(x,n)=>(Array.isArray(x)?x:[]).filter(y=>y&&typeof y==='object').slice(0,n),datei=x=>/^[\w-]{1,40}$/.test(s(x))?s(x):'';
  return {am:/^\d{4}-\d{2}-\d{2}$/.test(s(o.am))?o.am:'',dienst:!!o.dienst,fehler:s(o.fehler).slice(0,200),quelle:s(o.quelle).slice(0,300),hinweis:s(o.hinweis).slice(0,300),vollstaendig:!!o.vollstaendig,
    plaene:l(o.plaene,12).map(p=>({name:s(p.name).slice(0,200)||'Bebauungsplan',nummer:s(p.nummer).slice(0,40),art:s(p.art).slice(0,60)||'Bebauungsplan',gemeinde:s(p.gemeinde).slice(0,120),inkraft:/^\d{4}-\d{2}-\d{2}$/.test(s(p.inkraft))?p.inkraft:'',stand:p.stand==='inkraft'?'inkraft':'verfahren',aenderung:!!p.aenderung,dokumente:l(p.dokumente,8).filter(d=>adr(d.url)).map(d=>({art:['plan','text','begruendung','legende'].includes(d.art)?d.art:'plan',url:adr(d.url),beleg:s(d.beleg).slice(0,80),datei:datei(d.datei),...(d.nur==='seite'?{nur:'seite'}:{})}))})),
    netz:o.netz&&typeof o.netz==='object'?{gefunden:l(o.netz.gefunden,8).filter(d=>adr(d.url)).map(d=>({titel:s(d.titel).slice(0,200)||'Unterlage',url:adr(d.url),art:s(d.art).slice(0,20),warum:s(d.warum).slice(0,300),datei:s(d.datei).slice(0,8),beleg:s(d.beleg).slice(0,80),stand:d.stand==='entwurf'?'entwurf':'',passt:d.passt===true?true:d.passt===false?false:null,abgelegt:datei(d.abgelegt)})),seite:adr(o.netz.seite),hinweis:s(o.netz.hinweis).slice(0,300)}:null};
}
/* Hier gilt laut Verzeichnis ein Bebauungsplan, und gelesen ist noch keiner: Dann ist alles, was nach der Umgebung gerechnet ist, vorläufig,
   denn § 34 BauGB gilt dort nicht. Gibt den Plan oder null. */
const planFehlt=st=>{const p=(st?.planfund?.plaene||[]).find(x=>x.stand==='inkraft');return p&&!(st.festsetzungen||[]).some(f=>f.stand!=='verworfen'&&!['umgebung','person'].includes(f.von))&&!(st.flaechen||[]).some(f=>f.art==='baufenster'&&f.von!=='gerechnet')?p:null};
// Pläne, die hier auch gelten und von denen nichts gelesen ist, etwa eine spätere Änderung.
const plaeneDazu=st=>{if(planFehlt(st))return [];const da=new Set((st?.unterlagen||[]).filter(u=>u.gelesen).map(u=>u.id)),l=(st?.planfund?.plaene||[]).filter(x=>x.stand==='inkraft'),w=x=>s(x).toLowerCase().split(/[^a-zäöüß0-9]+/).filter(y=>y.length>3&&!/^(bebauungsplan|teil|plan|gebiet)$/.test(y)),namen=(st?.unterlagen||[]).filter(u=>u.gelesen).map(u=>w(u.name).join(' '));return l.length<2?[]:l.filter(p=>!p.dokumente.some(d=>da.has(d.datei))&&!namen.some(n=>w(p.name).length&&w(p.name).every(y=>n.includes(y))))};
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
  return {hoehe:z(v.hoehe)||3,gg:!!v.gg,gelaende:0,schritt:z(v.schritt)||1,tief:z(v.tief)||0,first:v.first==='l'||v.first==='b'?[v.first]:null,anbau:v.anbau&&regeln.anbau?regeln.anbau:null,gauben:v.gauben??!!(regeln.gauben?.gelesen&&regeln.gauben.erlaubt),balkone:(v.balkone??true)&&regeln.balkone?.erlaubt!==false,quer:!!v.quer&&regeln.quer?.erlaubt!==false,je};
}
const api={RECHNUNG,spur,mitteVon,standflaeche,umfang,GAUBE,traufseiten,seitenLaenge,anSeite,gaubeMass,gaubenFlaeche,gaubeFlaechen,gaubenHoehe,gaubenRegeln,gaubenVorschlag,gaubenPruefen,mitGauben,haltGrz,gaubenText,recht,hausklasse,quer:Q,querRegeln,querGrund,querPruefen,grundrisse,querVorschlag,raeumeQuer,mitQuer,abstandsUmrisse,balkonEcken,balkonOben,balkonFlaeche,balkonFrei,balkonRegeln,balkonVorschlag,balkonePruefen,balkonText,giebelBreite,mitBalkonen,gaubenReihe,balkonReihe,balkonGeschosse,jeSeite,schiebe,nachziehen,gaubenGrund,betrifftDran,BRUESTUNG,erklaert,wertText,gegenstand,gruppen,wichtigste,stellplatzRegeln,stellplaetze,rangVon,LESUNG,dieselbe,deckt,ohneZeile,unterlageArt,fehlendeZiffern,verweisArt,fehlendeUnterlagen,zaehlt,groesstesRechteck,teileFenster,zweifel,fremd,THEMEN,WIRKUNG,wirkungVon,rasterAn,LEER,normal,planFehlt,plaeneDazu,fehlt,bereit,vorgabenAus,gelaendeAus,gelaendeAn,einruecken,flaeche,mitte,innen,liegtIn,schneide,teile,gemeinsam,dreiecke,ueberlapp,drehe,rechteck,alsRechteck,wandAus,abstand,amRand,linksherum,LAND,faktor,spanne,steigung,first,istGiebel,ecken,anbauEcken,unten,ebenen,bgf,grundflaeche,rauminhalt,huelle,wandhoehe,tiefe,abstandsflaechen,ueberdeckung,aufGrundstueck,grundVon,ausnutzung,sonne,TAGE,richtung,azimut,richtungsName,koerper,hoeheAn,frei,sonnenstunden,pruefe,wohnungen,wohnflaeche,fensterNach,verbauung,kennzahlen,KRITERIEN,hoechsteTraufe,haeuserIn,einpassen,suche,sucheSchritte,vorschlaege,werten,schritt,warumNicht,laengs,ARTEN,ART,RECHNET,regelnAus,feldAus,befreiungen,DACH,nutzungAus,dachAus,zahlVon:z,rund};
root.TBA_MACHBARKEIT=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
