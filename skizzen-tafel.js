/* TBA Office · Skizzenbuch, die Tafel (23.12.2026, Claude): eine Fläche ohne Rand, auf der man mit Stift, Finger oder Maus zeichnet.
   Stift: zeichnet, sobald er da ist; danach blättern die Finger. Ohne Stift zeichnet ein Finger, zwei schieben und zoomen. Zwei Finger tippen:
   zurück, drei: wieder vor. Still halten macht aus dem Zug eine Form. Kennt keine Datenbank und keine Knöpfe: Was entsteht, sagt sie mit
   melde('schritte',…); die Seite ist skizzenbuch.js. Rechnen: skizzen-kern.js, Malen: skizzen-malen.js. window.TBA_SKIZZE_TAFEL. */
(()=>{
'use strict';
const K=window.TBA_SKIZZE_KERN,M=window.TBA_SKIZZE_MALEN,SP=window.TBA_SKIZZE_SPIEGEL;
const el=(t,c,o={})=>{const e=document.createElement(t);if(c)e.className=c;Object.assign(e,o);return e},SVG='http://www.w3.org/2000/svg';
const jetzt=()=>performance.now();

function neu(ort,{melde=()=>{},bilder=null,grundzoom=5}={}){
  ort.classList.add('sz-tafel');
  const bild=el('canvas','sz-bild'),nass=el('canvas','sz-nass'),decke=el('div','sz-decke'),ring=el('div','sz-ring');nass.tabIndex=0;nass.setAttribute('role','img');nass.setAttribute('aria-label','Zeichenfläche');ring.hidden=true;ort.append(bild,nass,decke,ring);
  const b=bild.getContext('2d'),n=nass.getContext('2d');
  let d=K.dokument(),v={z:grundzoom,x:0,y:0},breite=1,hoehe=1,dpr=1,gemalt=null,dauer=6;
  let blattId=K.BLATT0,gerat={art:'s',w:'feder',c:'#1b1c1e',g:.7},nurStift=false,hatStift=false,fest=false;
  // Symmetrie: Was entsteht, entsteht auf beiden Seiten der Achse ({p,w} auf dem Papier); spiegel ist ihre Matrix.
  let achse=null,spiegel=null;

  // ---------- Reihenfolge und Ausmaße, gemerkt ----------
  let ordnung=null;const kaesten=new WeakMap();
  const reihe=()=>ordnung||(ordnung=K.reihe(d));
  function kasten(x){const k=kaesten.get(x);if(k&&k.p===x.p&&k.m===x.m&&k.g===x.g&&k.x===x.x&&k.y===x.y&&k.w===x.w&&k.v===x.v&&k.d===x.d&&k.t===x.t&&k.h===x.dach&&k.ax===x.ax&&k.pl===x.pl&&k.s===x.s&&(x.a!=='m'||k.z===v.z))return k.k;
    let q=K.ausmass(x);if(x.a==='m'){const f=1/v.z*4.6;q=[x.x-3.4*f,x.y-9*f,x.x+3.4*f,x.y+f]}else if(x.a==='e'&&x.e==='haus'){const f=Math.min(x.w,x.v);q=[q[0]-1,q[1]-f-1,q[2]+f+1,q[3]+1]}kaesten.set(x,{ax:x.ax,pl:x.pl,s:x.s,h:x.dach,p:x.p,m:x.m,g:x.g,x:x.x,y:x.y,w:x.w,v:x.v,d:x.d,t:x.t,z:v.z,k:q});return q}
  const sichtbar=()=>[-v.x/v.z,-v.y/v.z,(breite-v.x)/v.z,(hoehe-v.y)/v.z];
  const welt=(px,py)=>[(px-v.x)/v.z,(py-v.y)/v.z],schirm=p=>[p[0]*v.z+v.x,p[1]*v.z+v.y];
  // Das Geschoss, an dem gezeichnet wird: Was darüber liegt, ist beiseitegelegt.
  const geschoss=()=>{const b=d.blaetter.find(q=>q.id===blattId);return Number.isInteger(b?.ge)?b.ge:undefined},zu=b=>M.verdeckt(b,{geschoss:geschoss()});
  const ansicht=extra=>({...v,geschoss:geschoss(),dpr,blattrand:true,breite,hoehe,bilder,schrift:K.klemme(12.5/v.z,1.6,12),...extra});

  // ---------- Malen ----------
  /* Eine leichte Skizze wird in jedem Bild ganz gemalt. Eine schwere malt in Scheiben auf ein zweites Canvas; bis sie fertig ist, wandert das
     letzte Bild mit. Ein neuer Strich obenauf kommt immer sofort dazu, ohne dass sonst etwas neu gemalt wird. */
  let auftrag=0,ganz=false,teile=[],obenauf=[],aus=null,arbeit=null,hinten=null;const SCHWER=12;
  function plane(k){if(k)teile.push(k);else ganz=true;if(!auftrag)auftrag=requestAnimationFrame(male)}
  const gleich=(a,c)=>a&&c&&a.z===c.z&&a.x===c.x&&a.y===c.y;
  function versetze(){if(!gemalt)return;if(gleich(gemalt,v)){bild.style.transform='';return}const f=v.z/gemalt.z;bild.style.transform='translate('+(v.x-gemalt.x*f)+'px,'+(v.y-gemalt.y*f)+'px) scale('+f+')'}
  function male(){
    auftrag=0;
    if(ganz||!gemalt||teile.length>12){
      if(!gemalt&&d.dinge.size>500){const f=sichtbar();b.setTransform(1,0,0,1,0,0);M.alles(b,d,ansicht(),f,{reihe:[],kasten});gemalt={...v};dauer=99}
      if(dauer>SCHWER&&gemalt){ganz=false;teile=[];obenauf=[];beginneArbeit();versetze();zeigeWahl();return}
      const t=jetzt(),f=sichtbar();arbeit=null;b.setTransform(1,0,0,1,0,0);M.alles(b,d,ansicht({schnell:bewegt}),f,{reihe:reihe(),kasten,aus});gemalt={...v};versetze();dauer=dauer*.5+(jetzt()-t)*.5;melde('gemalt',{sicht:v,feld:f,bewegt});
    }else if(teile.length||obenauf.length){
      const g=ansicht(gemalt),s=[-g.x/g.z,-g.y/g.z,(breite-g.x)/g.z,(hoehe-g.y)/g.z],r=2/g.z,px=1/(g.z*dpr);
      if(teile.length){for(const x of obenauf)teile.push(kasten(x));for(let k of teile){k=K.weiter(k,r);if(!K.schneidet(k,s))continue;k=[Math.floor(k[0]/px)*px,Math.floor(k[1]/px)*px,Math.ceil(k[2]/px)*px,Math.ceil(k[3]/px)*px];M.alles(b,d,g,k,{reihe:reihe(),kasten,aus})}if(arbeit)beginneArbeit()}
      else{const w=M.ansicht(d,g);b.save();M.lage(b,w);for(const x of obenauf)M.ding(b,x,w,K.blattVon(d,x.b)?.deck??1);b.restore()}
    }
    ganz=false;teile=[];obenauf=[];zeigeWahl();
  }
  function beginneArbeit(){
    if(!hinten){hinten=el('canvas');}if(hinten.width!==bild.width||hinten.height!==bild.height){hinten.width=bild.width;hinten.height=bild.height}
    const h=hinten.getContext('2d');h.setTransform(1,0,0,1,0,0);const lief=!!arbeit;
    arbeit={v:{...v},t:0,maler:M.maler(h,d,ansicht({schnell:bewegt}),sichtbar(),{reihe:reihe(),kasten,aus}),bewegt};if(!lief)requestAnimationFrame(scheibe);
  }
  // Der Browser malt oft erst nach dem Skript. Wie viel in ein Bild passt, zeigt deshalb der Abstand der Bilder, nicht die eigene Uhr.
  let menge=120,letzteScheibe=0;
  function scheibe(uhr){
    const a=arbeit;if(!a){letzteScheibe=0;return}const dt=letzteScheibe?uhr-letzteScheibe:17;letzteScheibe=uhr;menge=K.klemme(menge*(dt>26?.6:dt<19?1.35:1),16,4000);
    const t=jetzt(),fertig=a.maler.weiter(t+(zug?4:10),zug?menge/2:menge);a.t+=Math.max(jetzt()-t,Math.min(dt,120)-8);if(a!==arbeit)return requestAnimationFrame(scheibe);if(!fertig)return requestAnimationFrame(scheibe);
    b.setTransform(1,0,0,1,0,0);b.globalCompositeOperation='copy';b.drawImage(hinten,0,0);b.globalCompositeOperation='source-over';gemalt=a.v;dauer=dauer*.5+a.t*.5;arbeit=null;versetze();
    if(!gleich(a.v,v)||a.bewegt&&!bewegt){beginneArbeit();return}melde('gemalt',{sicht:v,feld:sichtbar(),bewegt});
  }
  let bewegt=false,ruheUhr=0;
  function bewege(z,x,y,{ruhig=false}={}){
    z=K.klemme(z,.02,400);v={z,x,y};bewegt=!ruhig;clearTimeout(ruheUhr);
    if(dauer>SCHWER&&gemalt){versetze();if(!arbeit)beginneArbeit();zeigeWahl()}else plane();
    if(!ruhig)ruheUhr=setTimeout(()=>{bewegt=false;plane();melde('ruht',{sicht:v})},110);
    maleNass();melde('sicht',{sicht:v});
  }
  const zoomeUm=(px,py,f,o)=>{const z=K.klemme(v.z*f,.02,400);f=z/v.z;bewege(z,px-(px-v.x)*f,py-(py-v.y)*f,o)};
  function gleite(ziel,ms=260){const a={...v},t0=jetzt(),lauf=++gleite.nr;const tick=()=>{if(lauf!==gleite.nr)return;const t=K.klemme((jetzt()-t0)/ms,0,1),e=1-Math.pow(1-t,3),z=Math.exp(K.misch(Math.log(a.z),Math.log(ziel.z),e)),f=ziel.z===a.z?e:(z-a.z)/(ziel.z-a.z);bewege(z,K.misch(a.x,ziel.x,f),K.misch(a.y,ziel.y,f),{ruhig:t>=1});if(t<1)requestAnimationFrame(tick)};tick()}gleite.nr=0;
  function passe(k,{rand=40,oben=0,unten=0,sanft=false,hoechstens=40}={}){if(!k||K.istLeer(k))return;const w=Math.max(k[2]-k[0],2),h=Math.max(k[3]-k[1],2),z=K.klemme(Math.min((breite-2*rand)/w,(hoehe-2*rand-oben-unten)/h),.02,hoechstens),ziel={z,x:(breite-(k[0]+k[2])*z)/2,y:oben+(hoehe-oben-unten-(k[1]+k[3])*z)/2};if(sanft)gleite(ziel);else bewege(ziel.z,ziel.x,ziel.y,{ruhig:true})}

  // ---------- Was gerade entsteht ----------
  let zug=null,nassKasten=null;
  const strichdicke=()=>gerat.papier?gerat.g:gerat.g*grundzoom/v.z; // am Bildschirm gleich stark, wie weit man auch hineingeht
  function maleNass(){
    if(nassKasten){n.setTransform(1,0,0,1,0,0);n.clearRect(0,0,nass.width,nass.height);nassKasten=null}
    if(!zug&&!schwebt&&gerat.art!=='e'&&!achse)return;const a=ansicht();const w=M.ansicht(d,a);n.save();M.lage(n,w);
    if(achse)maleAchse();const beide=f=>{f();if(spiegel){n.save();n.transform(...spiegel);f();n.restore()}};
    if(schwebt){nassKasten=true;n.save();const m=schwebt.m;n.transform(...m);const bl=new Map(d.blaetter.map(q=>[q.id,q]));for(const x of schwebt.dinge)M.ding(n,x,{...w,z:w.z*Math.hypot(m[0],m[1])},bl.get(x.b)?.deck??1);n.restore()}
    if(zug?.punkte&&zug.art==='s'){nassKasten=true;const x=zug.x,pfad=M.pfadAus(zug.form?formPunkte():zug.glatt.jetzt(zug.voraus),x);beide(()=>M.strich(n,x,w,1,pfad))}
    else if(zug?.art==='f'){nassKasten=true;const l=zug.form?zug.form.punkte:zug.glatt.jetzt();if(l.length>1){beide(()=>{n.beginPath();l.forEach((p,i)=>i?n.lineTo(p[0],p[1]):n.moveTo(p[0],p[1]));n.closePath();n.globalAlpha=gerat.o??.28;n.fillStyle=gerat.c;n.fill();n.globalAlpha=.8;n.strokeStyle=gerat.c;n.lineWidth=1.2/v.z;n.lineJoin='round';n.stroke();n.globalAlpha=1});if(d.seite.massstab&&l.length>2)hinweis(K.quadrat(K.flaeche(l),d.seite.massstab),schirm(l.at(-1)))}}
    else if(zug?.art==='g'){nassKasten=true;const x={a:'g',form:zug.formart==='strecke'?'mass':zug.formart,c:zug.formart==='strecke'?M.farbe('blau'):gerat.c,g:zug.g,o:gerat.o,p:K.packe(formZug(zug.formart,zug.a,zug.b),12)};M.ding(n,x,w,1);if(spiegel&&zug.formart!=='strecke')M.ding(n,{...x,m:spiegel},w,1);if(['rechteck','kreis'].includes(zug.formart))zeigeGroesse(zug.a,zug.b);else if(!['mass','strecke'].includes(zug.formart))zeigeLaenge(zug.a,zug.b)}
    else if(gerat.art==='e'){nassKasten=true;gerat.hand.male(n,w)}
    else if(zug?.art==='l'){nassKasten=true;const l=zug.spur;n.beginPath();l.forEach((p,i)=>i?n.lineTo(p[0],p[1]):n.moveTo(p[0],p[1]));n.setLineDash([5/v.z,4/v.z]);n.lineWidth=1.4/v.z;n.strokeStyle=M.farbe('blau');n.stroke();n.setLineDash([]);n.globalAlpha=.07;n.fillStyle=M.farbe('blau');n.fill();n.globalAlpha=1}
    n.restore();
  }
  function maleAchse(){
    const m=welt(breite/2,hoehe/2),u=[Math.cos(achse.w),Math.sin(achse.w)],t=(m[0]-achse.p[0])*u[0]+(m[1]-achse.p[1])*u[1],l=(breite+hoehe)/v.z;nassKasten=true;
    n.save();n.strokeStyle=M.farbe('blau');n.globalAlpha=.75;n.lineWidth=1.1/v.z;n.setLineDash([14,4,2,4].map(q=>q/v.z));n.beginPath();n.moveTo(achse.p[0]+u[0]*(t-l),achse.p[1]+u[1]*(t-l));n.lineTo(achse.p[0]+u[0]*(t+l),achse.p[1]+u[1]*(t+l));n.stroke();n.restore();
  }
  // Der Zwilling auf der anderen Seite; was auf der Achse selbst liegt, gibt es nur einmal.
  const mitZwilling=x=>{if(!spiegel||x.form==='strecke')return [['+',x]];const auf=K.punkteVon(x).every(p=>SP.abstand(p,achse)*v.z<1.5);return auf?[['+',x]]:[['+',x],['+',{...x,i:K.kennung(),m:spiegel.map((q,i)=>K.rund(q,i<4?6:4))}]]};
  // Am Lineal: Ein Strich, der dicht an seiner Kante beginnt, läuft an ihr entlang. kante: [Punkt, Richtung] auf dem Papier
  const anKante=(z,p)=>{if(!z?.kante)return p;const [a,u]=z.kante,t=(p[0]-a[0])*u[0]+(p[1]-a[1])*u[1];return [a[0]+u[0]*t,a[1]+u[1]*t,p[2],p[3]]};
  const kanteBei=(e,g)=>{const l=tafel.kante?.(ortVon(e),g*v.z);if(!l)return null;const a=welt(...l[0]),b=welt(...l[1]),n0=K.abstand(a,b)||1;return [a,[(b[0]-a[0])/n0,(b[1]-a[1])/n0]]};
  // Länge an der Spitze des Stifts, wenn die Skizze ihren Maßstab kennt
  const schild=el('div','sz-schild');schild.hidden=true;decke.append(schild);let schildUhr=0;
  function hinweis(t,p,ms=0){schild.textContent=t;schild.hidden=!t;if(p){schild.style.left=K.klemme(p[0]+16,8,breite-120)+'px';schild.style.top=K.klemme(p[1]-40,8,hoehe-40)+'px'}clearTimeout(schildUhr);if(ms)schildUhr=setTimeout(()=>{schild.hidden=true},ms)}
  function zeigeLaenge(a,c){const l=K.abstand(a,c),w=Math.round(((-K.winkel(a,c))%180+180)%180);if(l*v.z<8)return;hinweis((d.seite.massstab?K.meter(l,d.seite.massstab)+' · ':'')+w+'°',schirm(c))}
  function zeigeGroesse(a,c){const b=Math.abs(c[0]-a[0]),h=Math.abs(c[1]-a[1]);if(Math.max(b,h)*v.z<8||!d.seite.massstab)return;hinweis(K.meter(b,d.seite.massstab)+' × '+K.meter(h,d.seite.massstab),schirm(c))}
  // Eine gezogene Form: Linie, Pfeil und Maß haben zwei Punkte, Rechteck und Kreis ihren Umriss
  function formZug(form,a,c){
    const p=q=>[q[0],q[1],.5,0];if(form==='rechteck')return [a,[c[0],a[1]],c,[a[0],c[1]],a].map(p);
    if(form==='kreis'){const mx=(a[0]+c[0])/2,my=(a[1]+c[1])/2,rx=Math.abs(c[0]-a[0])/2,ry=Math.abs(c[1]-a[1])/2;return Array.from({length:97},(_,i)=>p(i===96?[mx+rx,my]:[mx+rx*Math.cos(i/48*Math.PI),my+ry*Math.sin(i/48*Math.PI)]))}
    return [a,c].map(p);
  }
  const formPunkte=()=>K.dicht(zug.form.punkte,2.2/v.z,zug.druck);

  // ---------- Schritte ----------
  function tu(ops,{still=false}={}){ // sofort hier, dann sagt es die Tafel weiter
    if(!ops.length)return;if(d.probe.size)K.ohneVorschau(d);const zurueck=[],k=[];
    for(const o of ops){if(o[0]==='+')K.obenauf(d,o[1]);const u=K.umkehr(d,o);if(u)zurueck.unshift(u);const vor=o[0]==='-'||o[0]==='~'?d.dinge.get(o[1]):null;if(vor)k.push(kasten(vor));const oben=o[0]==='+'&&reihe()&&zuoberst(o[1]);const x=K.schritt(d,o);if(oben){ordnung.push(x);obenauf.push(x)}else ordnung=null;if(o[0]==='+'&&x&&!oben)k.push(kasten(x));if(o[0]==='~'&&x)k.push(kasten(x));const teil=o[0]==='+'?o[1]:x||vor;if('bxs'.includes(o[0])||teil?.a==='e'&&teil.e!=='haus')ganz=true}
    if(ganz||k.length>60)plane();else for(const q of k)plane(q);if(obenauf.length&&!auftrag)auftrag=requestAnimationFrame(male);
    if(!still)melde('schritte',{ops,zurueck});
  }
  /* Während man zieht: nur das Bild, kein Schritt. ops: der ganze jetzige Stand der Vorschau ([['~',id,{…}]]); leer heißt, es gilt wieder, was gilt. */
  function vorschau(ops){
    const i=new Set([...d.probe.keys(),...ops.map(o=>o[1])]),k=[];if(!i.size)return;let voll=false;const dazu=()=>{for(const q of i){const x=d.dinge.get(q);if(!x)continue;k.push(kasten(x));if(x.a==='e'&&x.e!=='haus')voll=true}};
    dazu();K.ohneVorschau(d);for(const o of ops)K.vorschau(d,o);dazu();if(voll||k.length>60)plane();else for(const q of k)plane(q);
  }
  const zuoberst=x=>{const l=ordnung.at(-1);if(!l)return true;const i=id=>d.blaetter.findIndex(q=>q.id===id);return !d.dinge.has(x.i)&&!['u','f','e'].includes(x.a)&&i(x.b)>=i(l.b)&&(i(x.b)>i(l.b)||(x.z??0)>=(l.z??0))&&!d.blaetter.slice(i(x.b)+1).some(q=>!zu(q)&&q.schleier)};
  const blatt=()=>d.blaetter.find(q=>q.id===tafel.blatt&&q.da!==0)||[...d.blaetter].reverse().find(q=>!zu(q))||d.blaetter.at(-1);

  // ---------- Zeiger ----------
  const zeiger=new Map();let geste=null,raum=false,schluck=false;
  // Beim Öffnen wächst die Seite einen Augenblick lang auf ihre Größe: Wer da schon zeichnet, trifft trotzdem, wo der Stift ist.
  const lageVon=()=>{const r=ort.getBoundingClientRect();return {left:r.left,top:r.top,f:r.width/ort.offsetWidth||1}},stelle=(e,r)=>[(e.clientX-r.left)/r.f,(e.clientY-r.top)/r.f];
  const ortVon=e=>stelle(e,lageVon());
  const probe=(e,r)=>{const p=welt(...stelle(e,r)),stift=e.pointerType==='pen';let flach=0;if(stift){const a=e.altitudeAngle??(e.tiltX||e.tiltY?Math.PI/2-Math.atan(Math.hypot(Math.tan((e.tiltX||0)*Math.PI/180),Math.tan((e.tiltY||0)*Math.PI/180))):Math.PI/2);flach=K.klemme((.98-a)/.62,0,1)}return [p[0],p[1],stift&&e.pressure>0?e.pressure:.5,flach]};

  function beginne(e){
    // Ein Tippen, das nur ein Fenster schließt, hinterlässt keinen Punkt; ein richtiger Strich dagegen zählt.
    const nurZu=schluck;schluck=false;
    const r=lageVon(),art=e.buttons===32||e.button===5?'r':gerat.art;let p=probe(e,r);
    if(art==='p'||e.altKey&&e.pointerType==='mouse'){geste={art:'pipette',id:e.pointerId};pipetteBei(ortVon(e));return}
    if(art==='h'){geste={art:'schieben',id:e.pointerId,von:ortVon(e),v:{...v}};return}
    if(blatt()?.fest&&art!=='l'){hinweis('Dieses Blatt ist gesperrt',ortVon(e),1600);return}
    if(art==='t'||art==='k'||art==='m'||art==='a'){zug={art,id:e.pointerId,p,schirm:ortVon(e),weit:nurZu};return}
    if(art!=='l')waehle([]);
    if(art==='e'){zug={art,id:e.pointerId,weg:0,l:p};gerat.hand.beginne(p.slice(0,2),{z:v.z,schirm:ortVon(e),finger:e.pointerType==='touch',nurZu});maleNass();return}
    if(art==='s'||art==='f'){const g=strichdicke(),kante=art==='s'?kanteBei(e,g):null;if(kante)p=anKante({kante},p);zug={art,kante,id:e.pointerId,nurZu,glatt:K.glaetter(1/v.z,{ruhe:gerat.ruhe??(e.pointerType==='pen'?.22:.45)}),punkte:[],voraus:[],weg:0,p0:p,druck:.5,echt:e.pointerType==='pen',x:{a:'s',w:gerat.w,c:gerat.c,g,...(gerat.o!=null?{o:gerat.o}:{}),...(e.pointerType==='pen'?{e:1}:{})}};zug.glatt.dazu(p);zug.punkte.push(p);still(ortVon(e));maleNass()}
    else if(art==='g'){const g=strichdicke(),kante=['rechteck','kreis'].includes(gerat.form)?null:kanteBei(e,g);if(kante)p=anKante({kante},p);zug={art,id:e.pointerId,kante,formart:gerat.form||'linie',a:p,b:p,g}}
    else if(art==='l'){const t=wahlTreffer(ortVon(e));if(t){beginneSchweben(e,t);return}waehle([]);zug={art,id:e.pointerId,spur:[p]}}
    else if(art==='r'){zug={art,id:e.pointerId,spur:[p],weg:new Set(),neu:new Map(),r:(gerat.art==='r'?gerat.g:9)*.5*grundzoom/v.z};radiere([p,p]);if(spiegel){const q=[...K.wendeAn(spiegel,p),p[2],p[3]];radiere([q,q])}}
  }
  // Pipette: Die Farbe eines Punkts, wie er auf dem Schirm steht. Ein Finger, der still liegen bleibt, nimmt sie auf; der Handballen ist dafür zu breit.
  const farbeBei=p=>{const q=b.getImageData(K.klemme(Math.round(p[0]*dpr),0,bild.width-1),K.klemme(Math.round(p[1]*dpr),0,bild.height-1),1,1).data;return '#'+[q[0],q[1],q[2]].map(n=>n.toString(16).padStart(2,'0')).join('')};
  function pipetteBei(p){geste.p=p;geste.c=farbeBei(p);ring.hidden=true;melde('pipette',{schirm:p,farbe:geste.c})}
  /* Kommen die Bilder spät (das Gerät lädt gerade), liegt noch bereit, was der Stift inzwischen getan hat. Wer wissen will, ob jemand still
     hält, fragt deshalb erst zwei Bilder später: Bis dahin hat sich jede Bewegung gemeldet. */
  const nachBildern=f=>requestAnimationFrame(()=>requestAnimationFrame(f));
  let halteUhr=0;
  function halte(e){clearTimeout(halteUhr);const id=e.pointerId;if(Math.max(e.width||0,e.height||0)>44)return;halteUhr=setTimeout(()=>nachBildern(()=>{
    const q=zeiger.get(id);if(!q||zeiger.size!==1||q.weg>6||schwebt)return;if(zug){if(zug.id!==id||!zug.finger||!['s','f'].includes(zug.art)||zug.form)return;brichAb()}else if(geste?.art!=='finger'||geste.n!==1||geste.zoomt)return;
    geste={art:'pipette',id};pipetteBei(q.p)}),540)}
  // Eine halbe Sekunde still: Der Zug wird zur Form. Danach zieht der Stift sie noch zurecht.
  let stillUhr=0,stillNr=0,stillBei=null;
  function still(p){stillBei=p;clearTimeout(stillUhr);const nr=++stillNr;if(zug&&(zug.art==='s'||zug.art==='f')&&!fest&&!zug.kante)stillUhr=setTimeout(()=>nachBildern(()=>{
    if(nr!==stillNr||!zug||zug.form||zug.weg*v.z<26)return;const l=zug.glatt.jetzt(),f=K.erkenne(l,{klein:14/v.z,fang:fangRichtungen()});if(!f||zug.art==='f'&&['linie','bogen','zug'].includes(f.form))return;
    zug.form=f;zug.ende=l.at(-1);zug.mitte=K.schwerpunkt(f.punkte.length>2?f.punkte:[...f.punkte,f.punkte[0]]);zug.urform=f.punkte;zug.druck=l.reduce((s,q)=>s+q[2],0)/l.length;melde('form',{form:f.form});maleNass();if(f.form==='linie')zeigeLaenge(...f.punkte)
  }),420)}
  const fangRichtungen=()=>{const f=d.seite.papier;return f==='iso'?[30,90,150]:[0,45,90,135]};
  // In der Perspektive rasten Linien auf die Fluchtpunkte ein.
  function rasteLinie(a,c){const f=d.seite.papier==='flucht'?d.seite.flucht||[]:[];for(const q of f){const w=K.winkel(a,q),u=K.winkel(a,c),x=Math.abs(((u-w)%180+270)%180-90);if(x<4){const l=K.abstand(a,c),t=w*Math.PI/180,s=Math.cos(t)*(c[0]-a[0])+Math.sin(t)*(c[1]-a[1])<0?-1:1;return [a,[a[0]+s*Math.cos(t)*l,a[1]+s*Math.sin(t)*l]]}}return K.rasten(a,c,fangRichtungen())}
  function ziehe(e){
    const r=lageVon(),z=zug;
    if(z.art==='s'||z.art==='f'){
      if(e.shiftKey&&!z.form&&!z.kante&&z.art==='s'){z.form={form:'linie',punkte:[z.p0,z.p0]};z.urform=z.form.punkte;clearTimeout(stillUhr)}
      if(z.form){const p=probe(e,r);if(z.form.form==='linie'){const [a,c]=rasteLinie(z.urform[0],p);z.form={form:'linie',punkte:[a,c]};zeigeLaenge(a,c)}else if(K.abstand(p,z.ende)>4/v.z||z.zieht){z.zieht=true;const a=Math.max(K.abstand(z.ende,z.mitte),1/v.z),k=K.abstand(p,z.mitte)/a;z.form={...z.form,punkte:z.urform.map(q=>[z.mitte[0]+(q[0]-z.mitte[0])*k,z.mitte[1]+(q[1]-z.mitte[1])*k])}}maleNass();return}
      const l=e.getCoalescedEvents?.()||[],roh=l.length?l:[e];for(const q of roh){const p=anKante(z,probe(q,r)),a=z.punkte.at(-1);z.weg+=K.abstand(p,a);z.punkte.push(p);z.glatt.dazu(p)}
      z.voraus=(e.getPredictedEvents?.()||[]).slice(0,2).map(q=>anKante(z,probe(q,r)));const s=ortVon(e);if(!stillBei||K.abstand(s,stillBei)>3)still(s);if(z.kante)zeigeLaenge(z.p0,z.punkte.at(-1));maleNass();
    }
    else if(z.art==='g'){
      const p=probe(e,r);if(z.kante)z.b=anKante(z,p);else if(!['rechteck','kreis'].includes(z.formart))[,z.b]=rasteLinie(z.a,p);
      else{let x=p[0]-z.a[0],y=p[1]-z.a[1];const m=Math.max(Math.abs(x),Math.abs(y));if(e.shiftKey||Math.abs(Math.abs(x)-Math.abs(y))*v.z<7){x=(x<0?-1:1)*m;y=(y<0?-1:1)*m}z.b=[z.a[0]+x,z.a[1]+y]}maleNass()}
    else if(z.art==='l'){const p=probe(e,r);if(K.abstand(p,z.spur.at(-1))>1.5/v.z){z.spur.push(p);maleNass()}}
    else if(z.art==='r'){const l=e.getCoalescedEvents?.()||[];const pp=(l.length?l:[e]).map(q=>probe(q,r)),a=z.spur.at(-1);z.spur.push(...pp);radiere([a,...pp]);if(spiegel)radiere([a,...pp].map(q=>[...K.wendeAn(spiegel,q),q[2],q[3]]))}
    else if(z.art==='e'){const l=e.getCoalescedEvents?.()||[],pp=(l.length?l:[e]).map(q=>probe(q,r));for(const p of pp){z.weg+=K.abstand(p,z.l);z.l=p}gerat.hand.ziehe(pp.map(p=>p.slice(0,2)),{z:v.z,schirm:ortVon(e),fein:e.shiftKey});maleNass()}
    else if(z.schirm&&K.abstand(ortVon(e),z.schirm)>10)z.weit=true;
  }
  function radiere(spur){
    const z=zug,k=K.kasten(spur,z.r),treffer=[];
    // Das Dach liegt genau über den Außenwänden: Wer eine Wand wegnimmt, meint nicht das Dach.
    for(const x of reihe()){if(!['s','g','f','k','t','e'].includes(x.a)||x.e==='dach'||!K.schneidet(kasten(x),k))continue;const bl=K.blattVon(d,x.b)||d.blaetter[0];if(bl.da===0||bl.fest||bl.id!==blatt().id)continue;
      if(x.a!=='s'||gerat.ganz){if(spur.some(p=>K.getroffen(x,p,z.r))||x.a==='s'&&K.radiere(K.punkteVon(x),spur,z.r,x.g*.5))treffer.push([x,[]]);continue}
      const rest=K.radiere(K.punkteVon(x),spur,z.r,x.g*.5);if(rest)treffer.push([x,rest]);
    }
    if(!treffer.length)return;
    // Mit einer Wand gehen ihre Fenster und Türen; Wände malt das Blatt im Ganzen neu.
    const weg=new Set(treffer.map(([x])=>x.i)),bau=treffer.some(([x])=>x.a==='e');if(bau)for(const x of reihe())if(x.an&&weg.has(x.an)&&!weg.has(x.i)){weg.add(x.i);treffer.push([x,[]])}
    // Bis der Stift abhebt, ist nichts davon ein Schritt: Das Getroffene liegt beiseite, die Reste stehen nur am Bildschirm.
    for(const [x,rest] of treffer){
      const q=kasten(x),von=z.neu.get(x.i)?.von||x.i;if(z.neu.has(x.i)){z.neu.delete(x.i);d.dinge.delete(x.i)}else{z.weg.add(x.i);K.beiseite(d,x.i)}plane(q);
      for(const l of rest){const {_z,_l,m,form,...grund}=x,neu={...grund,i:K.kennung(),p:K.packe(l,K.feinheitFuer(v.z))};d.dinge.set(neu.i,{...neu,_z,_l});z.neu.set(neu.i,{x:neu,von})}
    }
    ordnung=null;if(bau)plane();
  }
  function beende(e){
    clearTimeout(stillUhr);const z=zug;zug=null;schild.hidden=true;if(!z)return;
    if(z.art==='s'){
      if(z.nurZu&&z.weg*v.z<6)return maleNass();
      let l=z.form?K.dicht(z.form.punkte,2.2/v.z,z.druck):z.glatt.fertig();if(!l.length)return maleNass();if(!z.form&&z.weg*v.z<1.5)l=[l[0]];
      const x={i:K.kennung(),a:'s',b:blatt().id,...Object.fromEntries(Object.entries(z.x).filter(([k])=>k!=='a')),g:K.rund(z.x.g,4),p:K.packe(l,K.feinheitFuer(v.z)),...(z.form?{form:z.form.form}:{})};
      tu(mitZwilling(x));requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!zug)maleNass()}));return;
    }
    if(z.art==='f'){const l=z.form?z.form.punkte.slice(0,-1).map(p=>[p[0],p[1],.5,0]):z.glatt.fertig();maleNass();if(l.length<3||K.flaeche(l)*v.z*v.z<60)return;tu(mitZwilling({i:K.kennung(),a:'f',b:blatt().id,c:gerat.c,...(gerat.fuell?.(v.z)||{o:gerat.o??.28,q:1}),...(gerat.fuell?.(v.z).mu?{}:{g:K.rund(1.1/v.z,4)}),p:K.packe(l,K.feinheitFuer(v.z))}));return}
    if(z.art==='g'){maleNass();if(K.abstand(z.a,z.b)*v.z<5)return;if(z.formart==='strecke'){melde('strecke',{a:z.a.slice(0,2),b:z.b.slice(0,2)});return}tu(mitZwilling({i:K.kennung(),a:'g',form:z.formart,b:blatt().id,c:gerat.c,...(gerat.o!=null?{o:gerat.o}:{}),g:K.rund(z.g,4),p:K.packe(formZug(z.formart,z.a,z.b),K.feinheitFuer(v.z*4))}));return}
    // Hat jemand das Getroffene in der Zeit gelöscht, bleibt auch kein Rest davon.
    if(z.art==='r'){for(const i of z.neu.keys())d.dinge.delete(i);const da=new Set([...z.weg].filter(i=>K.legeZurueck(d,i)));ordnung=null;tu([...[...da].map(i=>['-',i]),...[...z.neu.values()].filter(n=>da.has(n.von)).map(n=>['+',n.x])]);plane();return}
    if(z.art==='l'){maleNass();const l=z.spur;if(l.length<4||K.flaeche(l)*v.z*v.z<40){const p=l[0],t=[...reihe()].reverse().find(x=>waehlbar(x)&&K.getroffen(x,p,8/v.z));waehle(t?[t.i]:[]);if(!t)melde('leer',{p,schirm:schirm(p)});return}const drin=reihe().filter(x=>waehlbar(x)&&K.schneidet(kasten(x),K.kasten(l))&&K.imLasso(x,l)),hier=drin.filter(x=>x.b===blatt().id),l1=hier.length?hier:drin,da=new Set(l1.map(x=>x.i));waehle([...l1,...reihe().filter(x=>x.an&&da.has(x.an)&&!da.has(x.i))].map(x=>x.i));return}
    if(z.art==='e'){gerat.hand.ende(z.l.slice(0,2),{z:v.z,weg:z.weg*v.z});maleNass();return}
    if(!z.weit)melde('tippen',{art:z.art,p:z.p,schirm:z.schirm});
  }
  const waehlbar=x=>{const q=K.blattVon(d,x.b)||d.blaetter[0];return !zu(q)&&!q.fest&&!(x.a==='u'&&x.fest)};
  function brichAb(){
    clearTimeout(stillUhr);schild.hidden=true;const z=zug;zug=null;if(!z)return;
    if(z.art==='e')gerat.hand.abbruch();
    if(z.art==='r'){for(const i of z.neu.keys())d.dinge.delete(i);for(const i of z.weg)K.legeZurueck(d,i);ordnung=null;plane()}maleNass();
  }

  nass.addEventListener('pointerdown',e=>{
    if(e.target!==nass)return;if(e.pointerType==='mouse'&&e.button===2)return;e.preventDefault();nass.focus({preventScroll:true});gleite.nr++;melde('beruehrt');
    if(e.pointerType==='pen'&&!hatStift){hatStift=true;melde('stift')}
    try{nass.setPointerCapture(e.pointerId)}catch{}
    const p=ortVon(e);zeiger.set(e.pointerId,{p,start:p,art:e.pointerType,t:jetzt(),weg:0});ring.hidden=true;
    if(e.pointerType==='pen'||e.pointerType==='mouse'){
      if(e.pointerType==='pen'){for(const [i,q] of zeiger)if(q.art==='touch')zeiger.delete(i);if(geste?.art==='finger'){if(geste.weit<14)bewege(geste.v0.z,geste.v0.x,geste.v0.y,{ruhig:true});geste=null}else if(geste?.art==='pipette'){geste=null;melde('pipette',{ende:true})}if(zug&&zug.finger)brichAb()}
      if(e.pointerType==='mouse'&&(e.button===1||raum)){geste={art:'schieben',id:e.pointerId,von:p,v:{...v}};ort.classList.add('greift');return}
      if(!zug&&!schwebt)beginne(e);return;
    }
    const finger=[...zeiger.values()].filter(q=>q.art==='touch');if(zug&&!zug.finger)return; // der Handballen, während der Stift schreibt
    if(finger.length===1){
      const t=gerat.art==='l'||wahl.size?wahlTreffer(p):null;if(t&&gerat.art==='l'){beginneSchweben(e,t);return}
      if((nurStift||hatStift)&&!tafel.fingerZeichnet||gerat.art==='h'){geste={...fingerGeste(),nurZu:schluck};schluck=false;halte(e);return}
      beginne(e);if(zug){zug.finger=true;halte(e)}return;
    }
    // Der zweite Finger kommt dazu: Es war kein Strich, sondern der Anfang einer Geste.
    if(zug?.finger){if(zug.weg*v.z<34||finger.length>2||!['s','f'].includes(zug.art))brichAb();else return}
    if(geste?.art==='pipette')melde('pipette',{ende:true});const vor=geste?.art==='finger'?geste:null;geste=fingerGeste();if(vor){geste.t0=vor.t0;geste.weit=vor.weit;geste.v0=vor.v0;geste.meist=Math.max(vor.meist,finger.length)}
  });
  const fingerListe=()=>[...zeiger.entries()].filter(([,q])=>q.art==='touch').slice(0,2);
  function fingerGeste(){const l=fingerListe(),m=mitteVon(l);return {art:'finger',n:l.length,m,weite:weiteVon(l),v:{...v},v0:{...v},t0:jetzt(),weit:0,meist:[...zeiger.values()].filter(q=>q.art==='touch').length,tempo:[0,0],letzte:[m,jetzt()]}}
  const mitteVon=l=>[l.reduce((s,[,q])=>s+q.p[0],0)/(l.length||1),l.reduce((s,[,q])=>s+q.p[1],0)/(l.length||1)],weiteVon=l=>l.length>1?Math.max(K.abstand(l[0][1].p,l[1][1].p),1):0;
  nass.addEventListener('pointermove',e=>{
    const z=zeiger.get(e.pointerId),p=ortVon(e);if(!z){if(e.pointerType!=='touch')zeigeRing(p);return}
    e.preventDefault();z.weg+=K.abstand(p,z.p);z.p=p;
    if(schwebt?.id===e.pointerId)return ziehSchweben(p);
    if(zug?.id===e.pointerId)return ziehe(e);
    if(geste?.art==='pipette'){if(geste.id===e.pointerId)pipetteBei(p);return}
    if(geste?.art==='schieben'&&geste.id===e.pointerId)return bewege(geste.v.z,geste.v.x+p[0]-geste.von[0],geste.v.y+p[1]-geste.von[1]);
    if(geste?.art==='finger'){
      const l=fingerListe();if(l.length!==geste.n){const g=fingerGeste();geste={...g,t0:geste.t0,weit:geste.weit,meist:geste.meist,v0:geste.v0};return}
      const m=mitteVon(l),w=weiteVon(l);let f=geste.n>1?w/geste.weite:1;if(!geste.zoomt&&Math.abs(f-1)<.045)f=1;else if(geste.n>1&&!geste.zoomt){geste.zoomt=true;geste.weite=w;f=1}
      geste.weit=Math.max(geste.weit,K.abstand(m,geste.m)+Math.abs(w-(geste.n>1?geste.weite:0)));if(geste.weit<3&&!geste.zoomt)return;const g=geste.v,t=jetzt(),dt=t-geste.letzte[1];if(dt>4){geste.tempo=[K.misch(geste.tempo[0],(m[0]-geste.letzte[0][0])/dt,.45),K.misch(geste.tempo[1],(m[1]-geste.letzte[0][1])/dt,.45)];geste.letzte=[m,t]}
      const nz=K.klemme(g.z*f,.02,400);f=nz/g.z;bewege(nz,m[0]-(geste.m[0]-g.x)*f,m[1]-(geste.m[1]-g.y)*f);if(geste.n>1&&geste.zoomt)hinweis(prozent(),[breite/2-40,64],700);
    }
  });
  const prozent=()=>Math.round(v.z/grundzoom*100)+' %';
  function auf(e,abbruch){
    const z=zeiger.get(e.pointerId);zeiger.delete(e.pointerId);try{nass.releasePointerCapture(e.pointerId)}catch{}
    if(schwebt?.id===e.pointerId){beendeSchweben(abbruch);return}
    if(zug?.id===e.pointerId){if(abbruch)brichAb();else beende(e);return}
    if(geste?.art==='pipette'){if(geste.id!==e.pointerId)return;const g=geste;geste=null;melde('pipette',{schirm:g.p,farbe:abbruch?'':g.c,ende:true});return}
    if(geste?.art==='schieben'&&geste.id===e.pointerId){geste=null;ort.classList.remove('greift');return}
    if(geste?.art==='finger'){
      const rest=fingerListe();if(rest.length){if(geste.n>rest.length){const g=fingerGeste();geste={...g,t0:geste.t0,weit:geste.weit,meist:geste.meist,v0:geste.v0,tempo:[0,0],zoomt:geste.zoomt}}return}
      const g=geste;geste=null;if(abbruch)return;
      if(jetzt()-g.t0<330&&g.weit<14&&g.meist>=2){bewege(g.v0.z,g.v0.x,g.v0.y,{ruhig:true});melde(g.meist>=4?'kahl':g.meist===3?'wieder':'zurueck');return}
      const s=Math.hypot(...g.tempo);if(s>.28&&jetzt()-g.letzte[1]<60&&!g.zoomt)rolle(g.tempo);
      else if(g.weit<8&&jetzt()-g.t0<330&&z&&(hatStift||nurStift))melde('fingertipp',{p:welt(...z.p),schirm:z.p,nurZu:!!g.nurZu});
    }
  }
  function rolle(t){let [x,y]=t.map(q=>K.klemme(q,-4,4)),a=jetzt();const nr=++gleite.nr;const tick=()=>{if(nr!==gleite.nr||zeiger.size)return;const q=jetzt(),dt=Math.min(q-a,40);a=q;const f=Math.exp(-dt/260);bewege(v.z,v.x+x*dt,v.y+y*dt);x*=f;y*=f;if(Math.hypot(x,y)>.02)requestAnimationFrame(tick)};requestAnimationFrame(tick)}
  nass.addEventListener('pointerup',e=>auf(e,false));nass.addEventListener('pointercancel',e=>auf(e,true));nass.addEventListener('lostpointercapture',e=>{if(zeiger.has(e.pointerId))auf(e,true)});
  nass.addEventListener('contextmenu',e=>e.preventDefault());for(const t of ['touchstart','touchmove','touchend'])nass.addEventListener(t,e=>e.preventDefault(),{passive:false});for(const t of ['gesturestart','gesturechange'])ort.addEventListener(t,e=>e.preventDefault(),{passive:false});
  nass.addEventListener('pointerleave',()=>{ring.hidden=true});
  ort.addEventListener('wheel',e=>{
    if(e.target.closest?.('[data-rollt]'))return;e.preventDefault();gleite.nr++;const p=ortVon(e);
    if(e.ctrlKey||e.metaKey)return zoomeUm(p[0],p[1],Math.exp(-e.deltaY*(e.deltaMode?.05:.01)));
    // Ein Mausrad zoomt (wie im CAD), ein Trackpad schiebt.
    const rad=e.deltaMode===1||(!e.deltaX&&Math.abs(e.deltaY)>=60&&Number.isInteger(e.deltaY));if(rad)return zoomeUm(p[0],p[1],Math.exp(-Math.sign(e.deltaY)*.18));
    bewege(v.z,v.x-e.deltaX,v.y-e.deltaY);
  },{passive:false});

  // ---------- Der Ring zeigt am Rechner und beim schwebenden Stift, wie breit das Werkzeug ist ----------
  function zeigeRing(p){
    const g=gerat.art==='r'?gerat.g*grundzoom:gerat.art==='s'?strichdicke()*v.z:0,an=g>0&&!wahlTreffer(p);ring.hidden=!an;nass.style.cursor=an?'none':gerat.art==='h'||raum?'grab':gerat.art==='l'?wahlTreffer(p)?'move':'crosshair':gerat.art==='e'?gerat.hand.zeiger(welt(...p),v.z):gerat.art==='t'?'text':'crosshair';if(!an)return;
    const s=Math.max(g,5);ring.style.width=ring.style.height=s+'px';ring.style.transform='translate('+(p[0]-s/2)+'px,'+(p[1]-s/2)+'px)';ring.classList.toggle('radierer',gerat.art==='r');
  }

  // ---------- Auswahl ----------
  let wahl=new Set(),schwebt=null;const rahmen=el('div','sz-wahl');rahmen.hidden=true;rahmen.innerHTML='<i data-ecke="nw"></i><i data-ecke="no"></i><i data-ecke="so"></i><i data-ecke="sw"></i><i data-ecke="dreh"></i>';decke.append(rahmen);
  const gewaehlt=()=>[...wahl].map(i=>d.dinge.get(i)).filter(Boolean);
  function wahlKasten(){let k=K.leer();for(const x of gewaehlt())k=K.vereint(k,K.ausmass(x));return k}
  function waehle(ids){const vorher=wahl.size;wahl=new Set(ids.filter(i=>d.dinge.has(i)));if(wahl.size||vorher){melde('wahl',{ids:[...wahl]});zeigeWahl()}}
  function zeigeWahl(){
    const l=gewaehlt();if(!l.length){if(!rahmen.hidden){rahmen.hidden=true;if(wahl.size){wahl.clear();melde('wahl',{ids:[]})}}return}
    const m=schwebt?.m,k=schwebt?schwebt.k:wahlKasten(),a=schirm([k[0],k[1]]),c=schirm([k[2],k[3]]),r=7;rahmen.hidden=false;rahmen.style.width=c[0]-a[0]+2*r+'px';rahmen.style.height=c[1]-a[1]+2*r+'px';
    if(m){const t=schirm(K.wendeAn(m,[(k[0]+k[2])/2,(k[1]+k[3])/2]));rahmen.style.transform='translate('+(t[0]-(c[0]-a[0])/2-r)+'px,'+(t[1]-(c[1]-a[1])/2-r)+'px) rotate('+Math.atan2(m[1],m[0])+'rad) scale('+Math.hypot(m[0],m[1])+')'}else rahmen.style.transform='translate('+(a[0]-r)+'px,'+(a[1]-r)+'px)';
    rahmen.classList.toggle('schwebt',!!schwebt);melde('rahmen',{a,c,schwebt:!!schwebt});
  }
  function wahlTreffer(p){
    if(!wahl.size||rahmen.hidden)return null;const k=wahlKasten(),a=schirm([k[0],k[1]]),c=schirm([k[2],k[3]]),r=7,g=18,e={nw:[a[0]-r,a[1]-r],no:[c[0]+r,a[1]-r],so:[c[0]+r,c[1]+r],sw:[a[0]-r,c[1]+r],dreh:[(a[0]+c[0])/2,a[1]-r-30]};
    for(const [n,q] of Object.entries(e))if(K.abstand(p,q)<=g)return n;return p[0]>=a[0]-r&&p[0]<=c[0]+r&&p[1]>=a[1]-r&&p[1]<=c[1]+r?'innen':null;
  }
  function beginneSchweben(e,griff){const k=wahlKasten(),p=welt(...ortVon(e));schwebt={id:e.pointerId,griff,k,p0:p,m:[1,0,0,1,0,0],dinge:gewaehlt().sort((a,c)=>reihe().indexOf(a)-reihe().indexOf(c)),mitte:[(k[0]+k[2])/2,(k[1]+k[3])/2]};aus=new Set(wahl);plane(K.weiter(k,2/v.z));maleNass();zeigeWahl()}
  function ziehSchweben(q){
    const s=schwebt,p=welt(...q),[mx,my]=s.mitte;if(!s.bewegt&&K.abstand(p,s.p0)*v.z<3)return;s.bewegt=true;
    if(s.griff==='innen')s.m=[1,0,0,1,p[0]-s.p0[0],p[1]-s.p0[1]];
    else if(s.griff==='dreh'){let w=Math.atan2(p[1]-my,p[0]-mx)-Math.atan2(s.p0[1]-my,s.p0[0]-mx),g=w*180/Math.PI,r=Math.round(g/15)*15;if(Math.abs(g-r)<2.5)w=r*Math.PI/180;s.m=K.um(mx,my,1,w);hinweis(Math.round(-w*180/Math.PI)+'°',q)}
    else{const g={nw:[s.k[2],s.k[3]],no:[s.k[0],s.k[3]],so:[s.k[0],s.k[1]],sw:[s.k[2],s.k[1]]}[s.griff],k=Math.max(.05,((p[0]-g[0])*(s.p0[0]-g[0])+(p[1]-g[1])*(s.p0[1]-g[1]))/((s.p0[0]-g[0])**2+(s.p0[1]-g[1])**2||1));s.m=K.um(g[0],g[1],k,0);hinweis(Math.round(k*100)+' %',q)}
    maleNass();zeigeWahl();
  }
  function beendeSchweben(abbruch){const s=schwebt;schwebt=null;aus=null;schild.hidden=true;if(!abbruch&&s.bewegt)tu(s.dinge.map(x=>['~',x.i,K.versetzt(x,s.m)]));else{plane(K.weiter(s.k,3/v.z));if(!s.bewegt&&!abbruch)melde('wahltipp',{})}ganz=ganz||s.bewegt;plane();maleNass();zeigeWahl()}

  // ---------- Größe ----------
  function groesse(){
    // Die Größe im Layout, nicht auf dem Bildschirm: Beim Öffnen ist die Seite für einen Augenblick kleiner gezeichnet.
    const w=Math.max(10,ort.clientWidth),h=Math.max(10,ort.clientHeight);if(w===breite&&h===hoehe&&gemalt)return;const erst=breite===1;if(!erst){v.x+=(w-breite)/2;v.y+=(h-hoehe)/2}
    breite=w;hoehe=h;dpr=Math.min(window.devicePixelRatio||1,Math.sqrt(9.5e6/(w*h)),3);for(const c of [bild,nass]){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);c.style.width=w+'px';c.style.height=h+'px'}gemalt=null;arbeit=null;plane();maleNass();if(!erst)melde('groesse');
  }
  const beob=new ResizeObserver(groesse);beob.observe(ort);groesse();
  const taste=e=>{if(e.code==='Space'&&!e.target.closest?.('input,textarea,select,button,[contenteditable]')){raum=e.type==='keydown';if(raum)e.preventDefault();nass.style.cursor=raum?'grab':''}};
  document.addEventListener('keydown',taste);document.addEventListener('keyup',taste);

  const tafel={ort,get sicht(){return {...v}},get breite(){return breite},get hoehe(){return hoehe},get dok(){return d},get geraet(){return gerat},get wahl(){return [...wahl]},get hatStift(){return hatStift},get zeichnet(){return !!(zug||schwebt)},get dpr(){return dpr},
    get blatt(){return blattId},set blatt(x){const neu=x!==blattId,vor=geschoss();blattId=x;if(neu){if(geschoss()!==vor)tafel.neu();melde('blatt',{id:x})}},fingerZeichnet:false,kante:null,get achse(){return achse},set achse(a){achse=a;spiegel=a?SP.matrix(a):null;maleNass()},mitZwilling,
    // Was auf einem Werkzeug über der Tafel beginnt (der Kante des Lineals), zeichnet hier weiter.
    uebernimm(e){nass.dispatchEvent(new PointerEvent(e.type,{bubbles:true,cancelable:true,pointerId:e.pointerId,pointerType:e.pointerType,clientX:e.clientX,clientY:e.clientY,pressure:e.pressure,tiltX:e.tiltX,tiltY:e.tiltY,button:e.button,buttons:e.buttons,width:e.width,height:e.height,isPrimary:e.isPrimary}))},
    get nurStift(){return nurStift},set nurStift(x){nurStift=!!x},schlucke(){schluck=true},
    setzeDok(neu){d=neu;ordnung=null;wahl.clear();gemalt=null;arbeit=null;dauer=6;ort.style.background=M.papierton(d.seite);nass.classList.toggle('mal',false);plane()},
    setzeGeraet(g){gerat=g;ring.hidden=true;nass.classList.toggle('mal',g.art==='s'&&!!K.werkzeug(g.w).mal&&!M.dunkel(d.seite)||g.art==='f'&&!M.dunkel(d.seite));if(g.art!=='l')waehle([]);nass.style.cursor=''},
    // Schritte von hier (tu) und von anderen (fremd)
    tu,vorschau,fremd(zeilen){K.ausSchritten(zeilen,d);ordnung=null;ort.style.background=M.papierton(d.seite);plane();zeigeWahl()},
    neu(k){ordnung=null;ort.style.background=M.papierton(d.seite);plane(k)},plane,welt,schirm,sichtbar,passe,gleite,zoomeUm,bewege,waehle,wahlKasten,gewaehlt,hinweis,prozent,brichAb,nass:maleNass,
    alles(){passe(K.inhalt(d),{sanft:true})},hundert(){const p=welt(breite/2,hoehe/2);gleite({z:grundzoom,x:breite/2-p[0]*grundzoom,y:hoehe/2-p[1]*grundzoom})},
    getroffen:(p,arten=null)=>[...reihe()].reverse().find(x=>(!arten||arten.includes(x.a))&&!zu(K.blattVon(d,x.b)||d.blaetter[0])&&(x.a==='m'?Math.abs(p[0]-x.x)*v.z<=22&&(p[1]-x.y)*v.z<=9&&(x.y-p[1])*v.z<=46:K.getroffen(x,p,8/v.z)))||null,
    zerstoere(){beob.disconnect();document.removeEventListener('keydown',taste);document.removeEventListener('keyup',taste);cancelAnimationFrame(auftrag);clearTimeout(ruheUhr);clearTimeout(halteUhr);gleite.nr++;ort.replaceChildren()}};
  return tafel;
}
window.TBA_SKIZZE_TAFEL=Object.freeze({neu});
})();
