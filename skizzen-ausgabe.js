/* TBA Office · Skizzenbuch, was die Skizze verlässt (23.12.2026, Claude): Bild, PDF, Teilen, in den Desktop, und die Entstehung Strich für
   Strich. Im PDF bleibt alles Linie: Die Striche sind Flächen, der Plan darunter ist die Seite des Originals; beides druckt scharf, auch in A0.
   Gemalt wird mit derselben Hand wie am Bildschirm (skizzen-malen.js); hier steht nur die Übersetzung in PDF. window.TBA_SKIZZE_AUSGABE. */
(()=>{
'use strict';
const K=window.TBA_SKIZZE_KERN,M=window.TBA_SKIZZE_MALEN,V=window.TBA_SKIZZE_SPEICHER,R=()=>window.TBA_SKIZZE_RAUM,D=()=>window.TBA_AUSTAUSCH_DATEIEN,s=v=>v===undefined||v===null?'':String(v),esc=t=>s(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PDFLIB='https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js',SUMME='sha384-weMABwrltA6jWR8DDe9Jp5blk+tZQh7ugpCsF3JwSA53WZM9/14PjS5LAJNHNjAI';
let lib=null;const pdfLib=()=>lib||(lib=window.PDFLib?Promise.resolve(window.PDFLib):new Promise((ok,nein)=>{const q=document.createElement('script');q.src=PDFLIB;q.integrity=SUMME;q.crossOrigin='anonymous';q.onload=()=>ok(window.PDFLib);q.onerror=()=>{lib=null;nein(Error('Die PDF-Ausgabe lässt sich gerade nicht laden. Bitte mit Netz noch einmal.'))};document.head.append(q)}));
const n=v=>{const r=Math.round(v*1e4)/1e4;return Object.is(r,-0)?'0':Math.abs(r)<1e-4?'0':String(r)};

// ---------- Pfade aus Schablonen (SVG-Schreibweise) und aus der Hand ----------
function bogen(z,x,y,r,a0,a1){ // Kreisbogen in Stücken von höchstens 90 Grad; Drehsinn wie im Canvas
  const st=Math.max(1,Math.ceil(Math.abs(a1-a0)/(Math.PI/2)-1e-9)),d=(a1-a0)/st,k=4/3*Math.tan(d/4)*r;for(let i=0;i<st;i++){const a=a0+i*d,b=a+d;z.bezierCurveTo(x+r*Math.cos(a)-k*Math.sin(a),y+r*Math.sin(a)+k*Math.cos(a),x+r*Math.cos(b)+k*Math.sin(b),y+r*Math.sin(b)-k*Math.cos(b),x+r*Math.cos(b),y+r*Math.sin(b))}
}
function svgBogen(z,x0,y0,rx,ry,phi,gross,links,x,y){ // elliptischer Bogen nach der SVG-Regel, als Bezierkurven
  if(!rx||!ry)return z.lineTo(x,y);const c=Math.cos(phi*Math.PI/180),q=Math.sin(phi*Math.PI/180),dx=(x0-x)/2,dy=(y0-y)/2,u=c*dx+q*dy,v=-q*dx+c*dy;rx=Math.abs(rx);ry=Math.abs(ry);const l=u*u/(rx*rx)+v*v/(ry*ry);if(l>1){rx*=Math.sqrt(l);ry*=Math.sqrt(l)}
  const w=(gross===links?-1:1)*Math.sqrt(Math.max(0,(rx*rx*ry*ry-rx*rx*v*v-ry*ry*u*u)/(rx*rx*v*v+ry*ry*u*u||1))),mx=w*rx*v/ry,my=-w*ry*u/rx,cx=c*mx-q*my+(x0+x)/2,cy=q*mx+c*my+(y0+y)/2,a0=Math.atan2((v-my)/ry,(u-mx)/rx);let a1=Math.atan2((-v-my)/ry,(-u-mx)/rx);if(links&&a1<a0)a1+=2*Math.PI;if(!links&&a1>a0)a1-=2*Math.PI;
  const P=(p,r)=>[cx+c*p-q*r,cy+q*p+c*r];bogen({bezierCurveTo:(a,b,d,e,f,g)=>z.bezierCurveTo(...P(a*rx,b*ry),...P(d*rx,e*ry),...P(f*rx,g*ry))},0,0,1,a0,a1);
}
class Pfad{
  constructor(d=''){this.o=[];this.x=this.y=0;if(d)this.lies(d)}
  moveTo(x,y){this.o.push(n(x)+' '+n(y)+' m');this.x=x;this.y=y}lineTo(x,y){this.o.push(n(x)+' '+n(y)+' l');this.x=x;this.y=y}
  bezierCurveTo(a,b,c,d,x,y){this.o.push([a,b,c,d,x,y].map(n).join(' ')+' c');this.x=x;this.y=y}
  quadraticCurveTo(a,b,x,y){const p=this.x,q=this.y;this.bezierCurveTo(p+(a-p)*2/3,q+(b-q)*2/3,x+(a-x)*2/3,y+(b-y)*2/3,x,y)}
  arc(x,y,r,a0,a1){const voll=Math.abs(a1-a0)>=2*Math.PI-1e-6;let e=voll?a0+2*Math.PI:a1;if(!voll)while(e<a0)e+=2*Math.PI;const px=x+r*Math.cos(a0),py=y+r*Math.sin(a0);if(!this.o.length)this.moveTo(px,py);else if(Math.hypot(px-this.x,py-this.y)>1e-6)this.lineTo(px,py);bogen(this,x,y,r,a0,e)}
  rect(x,y,b,h){this.o.push([x,y,b,h].map(n).join(' ')+' re')}closePath(){this.o.push('h')}
  lies(d){const t=d.match(/[a-zA-Z]|-?(?:\d*\.\d+|\d+)(?:e-?\d+)?/g)||[];let i=0,b='',x=0,y=0,sx=0,sy=0;const z=()=>Number(t[i++]);
    while(i<t.length){if(/[a-zA-Z]/.test(t[i]))b=t[i++];const r=b===b.toLowerCase(),B=b.toUpperCase(),X=()=>z()+(r?x:0),Y=()=>z()+(r?y:0);
      if(B==='M'){x=X();y=Y();sx=x;sy=y;this.moveTo(x,y);b=r?'l':'L'}else if(B==='L'){const p=X();y=Y();x=p;this.lineTo(x,y)}else if(B==='H'){x=X();this.lineTo(x,y)}else if(B==='V'){y=Y();this.lineTo(x,y)}
      else if(B==='C'){const q=[X(),Y(),X(),Y(),X(),Y()];this.bezierCurveTo(...q);x=q[4];y=q[5]}else if(B==='Q'){const q=[X(),Y(),X(),Y()];this.quadraticCurveTo(...q);x=q[2];y=q[3]}
      else if(B==='A'){const rx=z(),ry=z(),p=z(),g=z(),l=z(),u=X(),w=Y();svgBogen(this,x,y,rx,ry,p,!!g,!!l,u,w);x=u;y=w}else if(B==='Z'){this.closePath();x=sx;y=sy}else break}}
}

/* Eine Zeichenfläche, die PDF schreibt: genau die Befehle, die skizzen-malen.js benutzt. grund: Bildpunkte der Ansicht → Punkte der Seite */
function pdfFlaeche({grund,schrift,schriftFett,unterlagen}){
  const out=['q',grund.map(n).join(' ')+' cm'],deck=new Map(),muster=new Map(),stapel=[];let c={a:1,m:'',f:'#000000',l:'#000000',w:1,cap:0,join:0,font:'',ta:'left',tb:'alphabetic',lage:null},p=new Pfad(),lage=[1,0,0,1,0,0];
  const rgb=f=>[1,3,5].map(i=>n(parseInt(f.slice(i,i+2),16)/255)).join(' '),gs=()=>{if(c.a>=.999&&!c.m)return '';const k=Math.round(c.a*1000)+(c.m?'m':'');if(!deck.has(k))deck.set(k,{name:'D'+deck.size,a:Math.round(c.a*1000)/1000,m:c.m});return '/'+deck.get(k).name+' gs '};
  const farbe=(f,gross)=>typeof f==='string'?rgb(f)+(gross?' RG ':' rg '):'/Pattern '+(gross?'CS':'cs')+' /'+f.name+(gross?' SCN ':' scn ');
  const zeile=(q,art)=>{if(!q.o.length)return;out.push('q '+gs()+(art!=='f'?farbe(c.l,true)+n(c.w)+' w '+c.cap+' J '+c.join+' j ':'')+(art!=='S'?farbe(c.f,false):'')+q.o.join(' ')+' '+art+' Q')};
  // Ein Zeichen, das die Schrift nicht kennt, wird «?»; Quadratmeter bekommen eine kleine hochgestellte Zwei, denn nicht jede Ersatzschrift hat das Zeichen.
  const kann=(z,F)=>{try{F.encodeText(z);return z}catch{return '?'}},teile=(t,F)=>s(t).normalize('NFC').split(/([²³])/).filter(Boolean).map(q=>/^[²³]$/.test(q)?{t:q==='²'?'2':'3',hoch:true}:{t:[...q].map(z=>kann(z,F)).join('')});
  const schreib=(t,x,y,modus)=>{const m=/(\d{3}) ([\d.]+)px/.exec(c.font)||[0,'400','4'],F=+m[1]>=600?schriftFett:schrift,g=+m[2],l=teile(t,F.font),b=l.reduce((a,q)=>a+F.font.widthOfTextAtSize(q.t,q.hoch?g*.6:g),0),dx=c.ta==='center'?-b/2:c.ta==='right'?-b:0,dy=c.tb==='middle'?g*.355:0;
    // Die Seite steht in der Ansicht auf dem Kopf; der Text wird dafür gespiegelt.
    out.push('q '+gs()+(modus?farbe(c.l,true)+n(c.w)+' w 1 J 1 j ':farbe(c.f,false))+'BT '+modus+' Tr 1 0 0 -1 '+n(x+dx)+' '+n(y+dy)+' Tm '+l.map(q=>'/'+F.name+' '+n(q.hoch?g*.6:g)+' Tf '+(q.hoch?n(g*.36)+' Ts ':'0 Ts ')+F.font.encodeText(q.t)+' Tj').join(' ')+' ET Q')};
  const x={Pfad,out,deck,muster,
    get globalAlpha(){return c.a},set globalAlpha(v){c.a=v},get globalCompositeOperation(){return c.m||'source-over'},set globalCompositeOperation(v){c.m=v==='multiply'?'multiply':''},
    set fillStyle(v){c.f=v},get fillStyle(){return c.f},set strokeStyle(v){c.l=v},get strokeStyle(){return c.l},set lineWidth(v){c.w=v},get lineWidth(){return c.w},set lineCap(v){c.cap=v==='round'?1:v==='square'?2:0},set lineJoin(v){c.join=v==='round'?1:v==='bevel'?2:0},set font(v){c.font=v},set textAlign(v){c.ta=v},set textBaseline(v){c.tb=v},
    save(){stapel.push({...c,lage:[...lage]});out.push('q')},restore(){const v=stapel.pop();if(v){lage=v.lage;c=v}out.push('Q')},
    setTransform(...m){lage=m;out.push(m.map(n).join(' ')+' cm')},transform(...m){lage=K.mal(lage,m);out.push(m.map(v=>String(Math.round(v*1e6)/1e6)).join(' ')+' cm')},translate(a,b){x.transform(1,0,0,1,a,b)},rotate(w){const a=Math.cos(w),b=Math.sin(w);x.transform(a,b,-b,a,0,0)},scale(a,b){x.transform(a,0,0,b,0,0)},
    beginPath(){p=new Pfad()},moveTo:(a,b)=>p.moveTo(a,b),lineTo:(a,b)=>p.lineTo(a,b),bezierCurveTo:(...a)=>p.bezierCurveTo(...a),quadraticCurveTo:(...a)=>p.quadraticCurveTo(...a),arc:(...a)=>p.arc(...a),rect:(...a)=>p.rect(...a),closePath:()=>p.closePath(),clip(){out.push(p.o.join(' ')+' W n')},
    fill(q){zeile(q||p,'f')},stroke(q){zeile(q||p,'S')},fillRect(a,b,w,h){const q=new Pfad();q.rect(a,b,w,h);zeile(q,'f')},strokeRect(a,b,w,h){const q=new Pfad();q.rect(a,b,w,h);zeile(q,'S')},
    measureText(t){const m=/(\d{3}) ([\d.]+)px/.exec(c.font)||[0,'400','4'],F=+m[1]>=600?schriftFett:schrift;return {width:teile(t,F.font).reduce((a,q)=>a+F.font.widthOfTextAtSize(q.t,q.hoch?+m[2]*.6:+m[2]),0)}},fillText(t,a,b){schreib(t,a,b,0)},strokeText(t,a,b){schreib(t,a,b,1)},drawImage(){},createPattern(){return '#000000'},setLineDash(){},
    kornMuster(k,bild){if(!muster.has(k))muster.set(k,{name:'M'+muster.size,bild:bild()});return muster.get(k)},
    unterlage(u){const e=unterlagen.get(u.i);if(!e)return;c.m=u.plan?'multiply':'';out.push('q '+gs()+e.lage(u.w,u.v).map(v=>String(Math.round(v*1e6)/1e6)).join(' ')+' cm /'+e.name+' Do Q');c.m=''}};
  return x;
}
// Der Ausschnitt: bei einem Plan darunter das ganze Planblatt, sonst alles Gezeichnete mit etwas Rand
function ausschnitt(d){
  let plan=K.leer(),k=K.inhalt(d);if(K.istLeer(k))return [0,0,210,148];for(const x of d.dinge.values())if(x.a==='u'&&x.plan&&K.blattVon(d,x.b)?.da!==0)plan=K.vereint(plan,K.ausmass(x));
  if(!K.istLeer(plan)){const p=K.weiter(plan,6);if(k[0]>=p[0]&&k[1]>=p[1]&&k[2]<=p[2]&&k[3]<=p[3])return plan;return K.weiter(K.vereint(plan,k),4)}return K.weiter(k,6);
}
const FORMAT={A4:[210,297],A3:[297,420]},BLATT=[...Object.values(FORMAT),[420,594],[594,841],[841,1189]];
/* Der Grundriss ohne den Lageplan: alles, was gebaut ist, mit etwas Rand. Was gezeichnet oder geschrieben ist und bis dorthin reicht, kommt ganz
   mit; auf einem Lageplan gilt das für die Blätter des Hauses und für jeden Text, sonst liefe eine Straße das Blatt voll. */
function hausfeld(d){
  let k=K.leer();const bau=new Set(),da=x=>K.blattVon(d,x.b)?.da!==0;for(const x of d.dinge.values())if((x.ax||x.pl||x.e==='treppe')&&da(x)){k=K.vereint(k,K.ausmass(x));bau.add(x.b)}if(K.istLeer(k))return null;{const u=window.TBA_SKIZZE_BAUTEILE.ueberstand(d);if(!K.istLeer(u))k=K.vereint(k,u)}
  const g=R().grund(d),rest=[...d.dinge.values()].filter(x=>!x.ax&&!x.pl&&!['u','m','e'].includes(x.a)&&da(x)&&(g?.art!=='lage'||bau.has(x.b)||x.a==='t')).map(x=>{const a=K.ausmass(x);return K.weiter(x.a==='t'?[a[0],a[1],a[2]+(a[2]-a[0])*.12,a[3]]:a,1.5)});
  k=K.weiter(k,R().mmJeMeter(g));for(let neu=true;neu;){neu=false;for(let i=rest.length;i--;)if(K.schneidet(rest[i],k)){const q=K.vereint(k,rest.splice(i,1)[0]);neu=neu||q.some((v,j)=>v!==k[j]);k=q}}
  return k;
}
async function pdf(d,{format='passend',sb,lager,titel='',fuss='',raster=false,feld=null,marken=null}){
  const L=await pdfLib(),PT=72/25.4,plan=/^1:(\d+)$/.exec(format),k=plan&&hausfeld(d)||feld||ausschnitt(d),w=k[2]-k[0],h=k[3]-k[1],doc=await L.PDFDocument.create();doc.setTitle(titel||'Skizze');doc.setProducer('TBA Office');doc.setCreator('TBA Office · Skizzenbuch');
  let pb=w,ph=h,f=1,ox=0,oy=0;if(FORMAT[format]){[pb,ph]=w>h?[...FORMAT[format]].reverse():FORMAT[format];const r=10,u=fuss?8:0;f=Math.min((pb-2*r)/w,(ph-2*r-u)/h);const m=d.seite.massstab;if(m&&f<1&&f>.995)f=1;ox=(pb-w*f)/2;oy=r+(ph-2*r-u-h*f)/2}
  // «1:100»: der Grundriss in diesem Maßstab, auf dem kleinsten Blatt, das reicht
  if(plan){f=d.seite.massstab/+plan[1];const b=w*f+20,a=h*f+20+(fuss?8:0),q=BLATT.find(([x,y])=>Math.min(a,b)<=x&&Math.max(a,b)<=y);[pb,ph]=q?b>a?[...q].reverse():q:[b,a];ox=(pb-w*f)/2;oy=10+(ph-20-(fuss?8:0)-h*f)/2}
  // Größer als 5 Meter kann eine PDF-Seite nicht sein.
  const g=Math.min(1,14300/(Math.max(pb,ph)*PT)),z=12,PN=L.PDFName;
  // Jedes Geschoss bekommt seine Seite; alles ohne Geschoss, wie der Lageplan, liegt auf jeder darunter.
  const stockwerke=[...new Set(d.blaetter.filter(b=>b.da!==0&&Number.isInteger(b.ge)&&K.reihe(d,b.id).length).map(b=>b.ge))].sort((a,b)=>a-b),seiten=stockwerke.length>1?stockwerke.map(n=>({nurGeschoss:n,zusatz:R().geschossName(n)})):[{}];
  for(const {zusatz='',...sicht} of seiten){
  const seite=doc.addPage([pb*PT*g,ph*PT*g]);
  const F=async(name,art)=>{const font=await doc.embedFont(art);return {name:seite.node.newFontDictionary(name,font.ref).asString().slice(1),font}},schrift=await F('F',L.StandardFonts.Helvetica),schriftFett=await F('F',L.StandardFonts.HelveticaBold);
  const unterlagen=new Map(),quellen=new Map();
  for(const x of d.dinge.values()){
    if(x.a!=='u'||x.art==='lage'||M.verdeckt(K.blattVon(d,x.b)||{},sicht)||!K.schneidet(K.ausmass(x),k))continue;
    if(x.art==='pdf')try{
      const q=x.datei||x.pfad;if(q){if(!quellen.has(q))quellen.set(q,L.PDFDocument.load(await(await V.holDatei(sb,x)).arrayBuffer(),{ignoreEncryption:true,updateMetadata:false}));const src=await quellen.get(q),s0=src.getPage((x.seite||1)-1),r=((s0.getRotation().angle%360)+360)%360,b=s0.getCropBox(),e=await doc.embedPage(s0,{left:b.x,bottom:b.y,right:b.x+b.width,top:b.y+b.height}),W=b.width,H=b.height;
        // X,Y der Originalseite (Ursprung unten links) → Lage in der Unterlage (Ursprung oben links), auch bei gedrehten Seiten
        const lage=(w,v)=>K.mal([1,0,0,1,-w/2,-v/2],r===90?[0,v/W,w/H,0,0,0]:r===180?[-w/W,0,0,v/H,w,0]:r===270?[0,-v/W,-w/H,0,w,v]:[w/W,0,0,-v/H,0,v]);
        await e.embed();unterlagen.set(x.i,{name:seite.node.newXObject('U',e.ref).asString().slice(1),lage});continue}
    }catch(e){console.warn('Plan im PDF',e)}
    // Fotos, und Pläne, die sich nicht einbetten lassen: als Bild
    for(let i=0;i<60&&!lager.bilder(x).bild&&!lager.bilder(x).fehler;i++)await new Promise(ok=>setTimeout(ok,250));const b=lager.bilder(x).bild;if(!b)continue;
    const c=M.leinwand(b.width,b.height),q=c.getContext('2d');q.fillStyle=M.papierton(d.seite);q.fillRect(0,0,c.width,c.height);q.drawImage(b,0,0);const j=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.9)),im=await doc.embedJpg(await j.arrayBuffer());await im.embed();
    unterlagen.set(x.i,{name:seite.node.newXObject('U',im.ref).asString().slice(1),lage:(w,v)=>[w,0,0,-v,-w/2,v/2]});
  }
  const e=f*PT*g/z,grund=[e,0,0,-e,ox*PT*g,(ph-oy)*PT*g],ctx=pdfFlaeche({grund,schrift,schriftFett,unterlagen}),ton=(d.seite.ton||'weiss')!=='weiss';
  if(ton&&(FORMAT[format]||plan)){ctx.fillStyle=M.papierton(d.seite);ctx.fillRect(0,0,w*z,h*z)}
  M.alles(ctx,d,{...sicht,druck:f,...(plan?{ohneSchleier:true,ohneUnterlagen:true,ohneHaeuser:true}:{}),z,x:-k[0]*z,y:-k[1]*z,dpr:1,markenZoom:5,schrift:2.6/Math.min(1,f),ohneMarken:!marken,ohneRaster:!raster,bilder:()=>null},k);
  if((FORMAT[format]||plan)&&fuss){ctx.save();ctx.setTransform(1/e*PT*g,0,0,1/e*PT*g,-ox*PT*g/e,-oy*PT*g/e);ctx.fillStyle=M.farbe('grau4');ctx.font='400 2.8px x';ctx.textBaseline='alphabetic';ctx.fillText([fuss,zusatz].filter(Boolean).join(' · '),10,ph-7);const m=d.seite.massstab;if(m){ctx.textAlign='right';ctx.fillText(plan?format:Math.abs(f-1)<.004?'1:'+K.massstabText(m):(f<1?'verkleinert':'vergrößert')+', nicht im Maßstab',pb-10,ph-7)}ctx.restore()}
  ctx.out.push('Q');
  for(const {name,a,m} of ctx.deck.values())gsSetzen(L,doc,seite,name,{Type:'ExtGState',ca:a,CA:a,...(m?{BM:'Multiply'}:{})});
  if(ctx.muster.size){
    // Das Korn des Bleistifts: eine Kachel, die sich auf dem ganzen Blatt wiederholt (12 Körner je Millimeter)
    const P=doc.context.obj({}),t=K.mal(grund,[z,0,0,z,-k[0]*z,-k[1]*z]),st=1/12;
    for(const {name,bild} of ctx.muster.values()){const b=await new Promise(ok=>bild.toBlob(ok,'image/png')),im=await doc.embedPng(await b.arrayBuffer());await im.embed();const n0=bild.width,q=doc.context.stream(n0+' 0 0 -'+n0+' 0 '+n0+' cm /B Do',{Type:'Pattern',PatternType:1,PaintType:1,TilingType:1,BBox:[0,0,n0,n0],XStep:n0,YStep:n0,Matrix:K.mal(t,[st,0,0,st,0,0]).map(v=>Math.round(v*1e6)/1e6),Resources:{XObject:{B:im.ref}}});P.set(PN.of(name),doc.context.register(q))}
    seite.node.normalizedEntries().Resources.set(PN.of('Pattern'),P);
  }
  seite.node.addContentStream(doc.context.register(doc.context.flateStream(ctx.out.join('\n'))));
  }
  if(marken?.length)markenSeite(L,doc,marken,{titel,fuss,schrift:await doc.embedFont(L.StandardFonts.Helvetica),fett:await doc.embedFont(L.StandardFonts.HelveticaBold)});
  return new Blob([await doc.save()],{type:'application/pdf'});
}
// Was an den Marken steht, auf einem Blatt A4 dahinter: Nummer, Text und was daraus geworden ist
function markenSeite(L,doc,l,{titel,fuss,schrift,fett}){
  const PT=72/25.4,B=210*PT,H=297*PT,R=20*PT,rgb=h=>L.rgb(...[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255)),tinte=rgb(M.farbe('tinte')),grau=rgb(M.farbe('grau3')),sicher=t=>[...s(t).normalize('NFC')].map(z=>{try{schrift.encodeText(z);return z}catch{return z==='\n'?'\n':'?'}}).join('');
  const zeilen=(t,F,g,breite)=>sicher(t).split('\n').flatMap(a=>{const aus=[];let z='';for(const w of a.split(/\s+/)){const n=z?z+' '+w:w;if(z&&F.widthOfTextAtSize(n,g)>breite){aus.push(z);z=w}else z=n}return [...aus,z]});
  let p=null,y=0;const blatt=()=>{p=doc.addPage([B,H]);y=H-R;p.drawText('Marken',{x:R,y:y-14,size:18,font:fett,color:tinte});y-=30;if(titel&&titel!=='Ohne Titel'){for(const z of zeilen(titel,schrift,11,B-2*R).slice(0,2)){p.drawText(z,{x:R,y:y-9,size:11,font:schrift,color:grau});y-=15}}y-=14;if(fuss)p.drawText(sicher(fuss),{x:R,y:11*PT,size:8,font:schrift,color:grau})};blatt();
  for(const m of l){
    const text=zeilen(m.text,schrift,11,B-2*R-30),hoch=text.length*15.5+(m.dazu?15:0)+14;if(y-hoch<24*PT&&y<H-R-60)blatt();const f=rgb(M.farbe(m.erledigt?'gruen':'rot')),w=fett.widthOfTextAtSize(m.nr,9.5);p.drawCircle({x:R+9,y:y-6,size:9,color:f});p.drawText(m.nr,{x:R+9-w/2,y:y-9.4,size:9.5,font:fett,color:L.rgb(1,1,1)});
    for(const z of text){if(y<24*PT)blatt();p.drawText(z,{x:R+30,y:y-9.5,size:11,font:schrift,color:tinte});y-=15.5}if(m.dazu){p.drawText(sicher(m.dazu),{x:R+30,y:y-8.5,size:9,font:schrift,color:grau});y-=15}y-=14;
  }
}
function gsSetzen(L,doc,seite,name,werte){const {Resources}=seite.node.normalizedEntries(),G=L.PDFName.of('ExtGState');let q=Resources.lookupMaybe(G,L.PDFDict);if(!q){q=doc.context.obj({});Resources.set(G,q)}q.set(L.PDFName.of(name),doc.context.obj(werte))}

// ---------- Bild ----------
async function png(d,{lager,geschoss,lang=3600,durchsichtig=false,raster=true,feld=null,marken=true}={}){
  const k=feld||ausschnitt(d),b=M.bild(d,{lang:Math.min(lang,Math.max(k[2]-k[0],k[3]-k[1])*12),feld:k,geschoss,bilder:x=>lager.bilder(x),ohneRaster:!raster||durchsichtig,ohneMarken:!marken||durchsichtig,ohnePapier:durchsichtig,...(durchsichtig?{ohneUnterlagen:true}:{})}).bild;return new Promise(ok=>b.toBlob(ok,'image/png'));
}

// ---------- Dialog ----------
const blattgroesse=k=>{const w=Math.round(k[2]-k[0]),h=Math.round(k[3]-k[1]),a=[['A0',841,1189],['A1',594,841],['A2',420,594],['A3',297,420],['A4',210,297]].find(([,x,y])=>Math.abs(Math.min(w,h)-x)<6&&Math.abs(Math.max(w,h)-y)<6);return a?a[0]:w+' × '+h+' mm'};
async function oeffne(art,o){
  const {d,melde,dateiName,projekt,skizze,sb,ich,lager}=o,fuss=[projekt&&[projekt.number,projekt.name].filter(Boolean).join(' '),o.titel!=='Ohne Titel'&&o.titel,new Date().toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'})].filter(Boolean).join(' · ');
  if(!d.dinge.size)return melde('Auf der Skizze ist noch nichts gezeichnet.');
  if(art==='ablage'){try{await navigator.clipboard.write([new ClipboardItem({'image/png':png(d,{lager,geschoss:o.geschoss,lang:2400,raster:false})})]);melde('Das Bild liegt in der Zwischenablage.')}catch(e){console.warn('Zwischenablage',e);melde('Dieser Browser lässt das Kopieren nicht zu. «Teilen oder herunterladen» geht immer.')}return}
  const inDesktop=async(blob,name)=>{const A=D();if(window.TBA_PROJEKTTEAM&&!await window.TBA_PROJEKTTEAM.sicher({sb,projekt,ich}))return null;const ordnerId=await A.ordner(sb,projekt.id,['Skizzen']);return A.ablegen({sb,ich,projekt:projekt.id,ordnerId,blob,name,meta:{skizze_ausgabe:skizze.id}})};
  const mitMarken=[...d.dinge.values()].some(x=>x.a==='m'&&K.blattVon(d,x.b)?.da!==0),marken=mitMarken?o.marken?.()||[]:[],raus=art==='verschicken';
  if(art==='desktop'){melde('Das PDF wird gemacht …',{ms:60000});try{if(await inDesktop(await pdf(d,{sb,lager,titel:o.titel,fuss,marken}),dateiName+'.pdf'))melde('Liegt im Desktop, Ordner «Skizzen».');else melde('')}catch(e){console.warn('PDF',e);melde(e?.message||'Das PDF ließ sich nicht machen.',{ms:7000})}return}
  const k=ausschnitt(d),plan=[...d.dinge.values()].some(x=>x.a==='u'&&x.plan),q=o.dialog(`<h2>${raus?'Verschicken':'Teilen oder herunterladen'}</h2><fieldset class="sz-aus"><legend class="sr">Format</legend>${[['passend','PDF, '+blattgroesse(k),plan?'Der Plan bleibt scharf, die Striche liegen darüber':d.seite.massstab?'In 1:'+K.massstabText(d.seite.massstab):'So groß wie gezeichnet'],...(d.seite.massstab&&hausfeld(d)?[['1:100','PDF, Grundriss 1:100','Jedes Geschoss auf seinem Blatt, ohne den Lageplan ringsum'],['1:50','PDF, Grundriss 1:50','Mit den Schichten der Wände']]:[]),['A3','PDF, A3','Eingepasst, mit Fußzeile'],['A4','PDF, A4','Eingepasst, mit Fußzeile'],...(raus?[]:[['png','Bild','PNG, für Nachrichten und Präsentationen'],['frei','Nur die Striche','PNG ohne Papier und Unterlage, zum Weiterverwenden']])].map(([w,t,h],i)=>`<label><input type="radio" name="f" value="${w}" ${i?'':'checked'}><span><strong>${t}</strong><small>${h}</small></span></label>`).join('')}</fieldset>${mitMarken?`<label class="sz-schalter"><input type="checkbox" name="marken" checked><span>Marken mitgeben<small>${marken.length?'Die Nummern auf der Skizze, im PDF ihre Texte auf einer Seite dahinter':'Die Nummern auf der Skizze'}</small></span></label>`:''}<label class="sz-schalter"><input type="checkbox" name="raster"><span>Raster des Papiers mit ausgeben</span></label><p class="sz-ausstand" role="status"></p><div class="sz-knopfreihe"><button type="button" class="btn" data-nein>Abbrechen</button>${raus?'<button type="button" class="btn btn-primary" data-w="austausch">Weiter im Austausch</button>':(projekt?'<button type="button" class="btn" data-w="desktop">In den Desktop</button>':'')+'<button type="button" class="btn" data-w="laden">Herunterladen</button><button type="button" class="btn btn-primary" data-w="teilen" hidden>Teilen</button>'}</div>`);
  const teilbar=()=>{try{return !!navigator.canShare?.({files:[new File(['x'],'x.pdf',{type:'application/pdf'})]})}catch{return false}};if(!raus){if(teilbar())q.querySelector('[data-w=teilen]').hidden=false;else q.querySelector('[data-w=laden]').classList.add('btn-primary')}
  // Die Datei entsteht schon beim Wählen: Teilen verlangt sie im selben Augenblick wie den Klick.
  const an=n=>q.querySelector('[name='+n+']')?.checked?'1':'',da=new Map(),wahl=()=>[q.querySelector('[name=f]:checked').value,an('raster'),an('marken')].join('|'),mach=w=>{if(!da.has(w)){const [f,raster,mk]=w.split('|'),p=(f==='png'||f==='frei'?png(d,{lager,geschoss:o.geschoss,durchsichtig:f==='frei',raster:!!raster,marken:!!mk}):pdf(d,{format:f,sb,lager,titel:o.titel,fuss,raster:!!raster,marken:mk?marken:null})).then(b=>new File([b],dateiName+(f==='png'||f==='frei'?'.png':'.pdf'),{type:b.type}));p.catch(()=>da.delete(w));da.set(w,p)}return da.get(w)};
  const stand=t=>{const e=q.querySelector('.sz-ausstand');if(e)e.textContent=t},bereite=()=>{const w=wahl();stand('Wird vorbereitet …');mach(w).then(f=>{if(wahl()===w)stand('Fertig, '+(f.size>1e6?(f.size/1e6).toLocaleString('de-DE',{maximumFractionDigits:1})+' MB':Math.max(1,Math.round(f.size/1e3))+' KB'))}).catch(e=>{console.warn('Ausgabe',e);stand(e?.message||'Das ging nicht. Bitte noch einmal.')})};
  q.querySelectorAll('input').forEach(i=>i.onchange=bereite);bereite();
  q.addEventListener('click',async e=>{const w=e.target.closest('[data-w]')?.dataset.w;if(!w)return;try{const f=await mach(wahl());if(w==='laden'){D().herunter(f,f.name);q.close()}if(w==='desktop'){if(await inDesktop(f,f.name)){q.close();melde('Liegt im Desktop, Ordner «Skizzen».')}}if(w==='austausch'){e.target.disabled=true;stand('Wird in den Desktop gelegt …');const x=await inDesktop(f,f.name);if(x){q.close();const t='Skizze'+(o.titel==='Ohne Titel'?'':' '+o.titel);await o.fort({kind:'austausch',dateien:[x.id],titel:t},'./austausch.html?'+new URLSearchParams({projekt:projekt.id,dateien:x.id,titel:t}))}else e.target.disabled=false}if(w==='teilen'){await navigator.share({files:[f],title:o.titel});q.close()}}catch(x){if(x?.name!=='AbortError'){console.warn('Ausgabe',x);e.target.disabled=false;stand('Das ging nicht. Bitte noch einmal.')}}});
}

// ---------- Varianten zeigen: jedes Transparentpapier allein über demselben Grund, bildschirmfüllend ----------
// Was ein eigenes Blatt hat, sichtbar ist und gezeichnet; das unterste Blatt mit dem Plan liegt immer darunter. feld: der Ausschnitt, den man gerade sieht
const varianten=d=>d.blaetter.slice(1).filter(b=>b.da!==0&&[...d.dinge.values()].some(x=>x.b===b.id&&x.a!=='m'));
function zeige({d,h,lager,el,esc,name,feld=null}){
  const l=varianten(d);if(l.length<2)return null;const r=h.getBoundingClientRect(),dpr=Math.min(2.5,devicePixelRatio||1),k=feld||K.weiter(K.inhalt(d),4),bilder=new Map();let i=0,x0=null;
  const b=el('<div class="sz-schau" role="dialog" aria-label="Varianten" tabindex="-1"><div class="sz-schaubild"></div><div class="sz-filmleiste"><button type="button" data-vor="-1" aria-label="Vorige Variante">‹</button><p aria-live="polite"></p><button type="button" data-vor="1" aria-label="Nächste Variante">›</button><button type="button" data-zu aria-label="Schließen">×</button></div></div>');h.append(b);const platz=b.querySelector('.sz-schaubild');
  const bild=v=>{if(!bilder.has(v.id)){const q={...d,blaetter:d.blaetter.map((x,n)=>({...x,da:!n||x===v?1:0}))},c=M.bild(q,{lang:Math.max(r.width,r.height)*dpr,feld:k,mindest:[r.width,r.height],bilder:x=>lager.bilder(x),ohneSchleier:true,ohneMarken:true,ohneRaster:d.seite.papier!=='linien'}).bild;c.setAttribute('role','img');c.setAttribute('aria-label',name(v));bilder.set(v.id,c);platz.append(c)}return bilder.get(v.id)};
  const setze=n=>{i=(n+l.length)%l.length;const c=bild(l[i]);void c.offsetWidth;for(const q of bilder.values())q.classList.toggle('an',q===c);b.querySelector('p').innerHTML='<strong>'+esc(name(l[i]))+'</strong><small>'+(i+1)+' von '+l.length+'</small>';setTimeout(()=>{if(b.isConnected)bild(l[(i+1)%l.length])},320)};
  const schluss=()=>{b.remove();removeEventListener('keydown',taste,true)},taste=e=>{const w={ArrowRight:1,ArrowDown:1,' ':1,PageDown:1,ArrowLeft:-1,ArrowUp:-1,PageUp:-1}[e.key];if(e.key==='Escape')schluss();else if(w)setze(i+w);else return;e.preventDefault();e.stopPropagation()};addEventListener('keydown',taste,true);
  // Wischen, oder an den rechten oder linken Rand tippen
  platz.onpointerdown=e=>{x0=e.clientX};platz.onpointerup=e=>{if(x0===null)return;const w=e.clientX-x0;x0=null;if(Math.abs(w)>36)setze(i+(w<0?1:-1));else if(Math.abs(w)<8)setze(i+(e.clientX-r.left<r.width*.3?-1:1))};platz.onpointercancel=()=>{x0=null};
  b.querySelectorAll('[data-vor]').forEach(q=>q.onclick=()=>setze(i+Number(q.dataset.vor)));b.querySelector('[data-zu]').onclick=schluss;setze(0);b.focus({preventScroll:true});return {schluss};
}

// ---------- Entstehung: die Skizze wächst noch einmal ----------
async function entstehung({sb,skizze,h,lager,el,I}){
  const zeilen=await V.schritte(sb,skizze.id),ops=zeilen.flatMap(z=>(z.was||[]).map((o,k)=>[o,K.nummer(z.nr,k)]));if(ops.length<2)return;
  const ende=K.ausSchritten(zeilen),b=el(`<div class="sz-film" role="dialog" aria-label="Entstehung"><canvas></canvas><div class="sz-filmleiste"><button type="button" data-spiel aria-label="Anhalten"></button><input type="range" min="0" max="1000" value="0" aria-label="Stelle"><button type="button" data-tempo aria-label="Tempo">1×</button><button type="button" data-zu aria-label="Schließen">×</button></div></div>`);h.append(b);
  const c=b.querySelector('canvas'),g=c.getContext('2d'),r=h.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1),k=K.weiter(K.inhalt(ende),6);c.width=r.width*dpr;c.height=r.height*dpr;const z=Math.min((r.width-40)/(k[2]-k[0]),(r.height-150)/(k[3]-k[1]),14),v={z,x:(r.width-(k[0]+k[2])*z)/2,y:(r.height-90-(k[1]+k[3])*z)/2,dpr,breite:r.width,hoehe:r.height,bilder:x=>lager.bilder(x)},feld=[-v.x/z,-v.y/z,(r.width-v.x)/z,(r.height-v.y)/z],fest=M.leinwand(c.width,c.height),q=fest.getContext('2d');
  // Jeder Strich dauert nach seiner Länge, alles zusammen zwischen 6 und 40 Sekunden.
  const dauer=ops.map(([o])=>o[0]==='+'&&o[1].a==='s'?K.klemme(K.laenge(K.punkteVon(o[1]))/160,.05,.9):.12),roh=dauer.reduce((a,x)=>a+x,0),f=K.klemme(roh,6,40)/roh,bis=[];let summe=0;for(const x of dauer){summe+=x*f;bis.push(summe)}
  let d=null,i=0,t=0,lauf=true,tempo=1,vor=0,weg=false;const neu=()=>{d=K.dokument();i=0;d.seite={...ende.seite};q.setTransform(1,0,0,1,0,0);M.alles(q,d,v,feld)};
  const bis_=ziel=>{let ganz=false,oben=[];while(i<ops.length&&bis[i]<=ziel){const [o,nr]=ops[i++],x=K.schritt(d,o,nr);if(o[0]==='+'&&x&&!['u','f','e'].includes(x.a)&&K.reihe(d).at(-1)===x)oben.push(x);else ganz=true}if(ganz){q.setTransform(1,0,0,1,0,0);M.alles(q,d,v,feld)}else if(oben.length){const w=M.ansicht(d,v);q.save();M.lage(q,w);for(const x of oben)M.ding(q,x,w,1);q.restore()}};
  const zeig=()=>{g.setTransform(1,0,0,1,0,0);g.drawImage(fest,0,0);const o=ops[i]?.[0];if(o?.[0]==='+'&&o[1].a==='s'){const a=i?bis[i-1]:0,p=K.punkteVon(o[1]),m=Math.max(2,Math.ceil(p.length*K.klemme((t-a)/(bis[i]-a||1),0,1))),w=M.ansicht(d,v);g.save();M.lage(g,w);M.strich(g,o[1],w,1,M.pfadAus(p.slice(0,m),o[1]));g.restore()}b.querySelector('input').value=Math.round(t/summe*1000)};
  const knopf=()=>{const e=b.querySelector('[data-spiel]');e.innerHTML=lauf?'<svg viewBox="0 0 24 24" class="sz-i"><path class="voll" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>':'<svg viewBox="0 0 24 24" class="sz-i"><path class="voll" d="M8 5l11 7-11 7z"/></svg>';e.setAttribute('aria-label',lauf?'Anhalten':'Abspielen')};
  const tick=u=>{if(weg)return;const dt=vor?Math.min(.1,(u-vor)/1000):0;vor=u;if(lauf&&dt){t=Math.min(summe,t+dt*tempo);bis_(t);zeig();if(t>=summe){lauf=false;knopf()}}requestAnimationFrame(tick)};neu();knopf();requestAnimationFrame(tick);
  b.querySelector('input').oninput=e=>{const ziel=e.target.value/1000*summe;if(ziel<t)neu();t=ziel;bis_(t);zeig()};b.querySelector('[data-spiel]').onclick=()=>{if(!lauf&&t>=summe){neu();t=0}lauf=!lauf;knopf()};b.querySelector('[data-tempo]').onclick=e=>{tempo=tempo===1?2:tempo===2?4:1;e.target.textContent=tempo+'×'};
  const schluss=()=>{weg=true;b.remove();removeEventListener('keydown',esc_,true)},esc_=e=>{if(e.key==='Escape'){e.stopPropagation();schluss()}};b.querySelector('[data-zu]').onclick=schluss;addEventListener('keydown',esc_,true);
}
window.TBA_SKIZZE_AUSGABE=Object.freeze({varianten,zeige,oeffne,pdf,png,ausschnitt,hausfeld,entstehung,Pfad});
})();
