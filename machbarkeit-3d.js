/* TBA Office · Machbarkeit, das Modell (22.12.2026, Claude; Edgar Martínez: das Niveau der besten Werkzeuge, im Stil des Office).
   Der Ort als Modell auf einer runden Platte, wie es im Büro auf dem Tisch steht: Gelände, Straßen, Flurstücke, die Nachbarhäuser mit
   ihren Dächern, die Baufenster mit dem Raum, den der Bebauungsplan erlaubt, und die eigenen Häuser in Weiß. Drehen, verschieben,
   heranholen mit Maus, Finger oder Stift; Häuser lassen sich im Modell verschieben. Die Sonne steht nach Tag und Uhrzeit.
   Gezeichnet wird nur, wenn sich etwas ändert. three.js (MIT) kommt von jsDelivr wie pdf.js; ohne WebGL bleibt die gezeichnete Ansicht.
   Koordinaten: Meter wie im Plan (x nach Osten, y nach Norden), Höhen in m ü. NN. window.TBA_MB_3D. */
(function(root){
'use strict';
const K=root.TBA_MACHBARKEIT,B=root.TBA_MB_BILD,RAD=Math.PI/180,DREI='https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js';
let lib=null;const drei=()=>{if(!lib){lib=import(root.TBA_DREI||DREI);lib.catch(()=>{lib=null})}return lib};
const farbe=(n,e='#888')=>getComputedStyle(document.documentElement).getPropertyValue(n).trim()||e;

/* o: {haus(id) angeklickt, flaeche(p) Klick auf den Boden, ziehen(id,[dx,dy],vor), strecken(id,seite,d,vor), hoehe(id,d,vor), losgelassen(),
   darf() ob Häuser sich ändern lassen, verloren() wenn der Grafikspeicher weg ist} */
async function einrichten(el,o){
  const T=await drei(),leinwand=document.createElement('canvas'),schilder=document.createElement('div');leinwand.className='mb-3d';leinwand.tabIndex=0;leinwand.setAttribute('role','img');leinwand.setAttribute('aria-label','Modell des Ortes');schilder.className='mb-schilder';schilder.setAttribute('aria-hidden','true');
  const kompass=document.createElement('button');kompass.type='button';kompass.className='mb-kompass';kompass.title='Von oben, Norden oben';kompass.setAttribute('aria-label','Von oben ansehen, Norden oben');kompass.innerHTML='<svg viewBox="0 0 40 40" aria-hidden="true"><g><path d="M20 5l6 15H14z" class="n"/><path d="M20 35l6-15H14z"/><text x="20" y="19">N</text></g></svg>';
  let R;try{R=new T.WebGLRenderer({canvas:leinwand,antialias:true,preserveDrawingBuffer:false,powerPreference:'high-performance'})}catch(e){throw Error('Dieses Gerät zeigt kein 3D.')}
  el.append(leinwand,schilder,kompass);kompass.onclick=()=>{if(blick.steil>80){blick.steil=34;blick.dreh=-150}else{blick.steil=89;blick.dreh=180+zustand.nord}male()};R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.outputColorSpace=T.SRGBColorSpace;
  const szene=new T.Scene(),kam=new T.PerspectiveCamera(32,1,1,4000),himmel=new T.HemisphereLight(0xffffff,0xdedede,2),sonne=new T.DirectionalLight(0xffffff,2.2),fest=new T.Group(),lose=new T.Group();
  szene.background=new T.Color(farbe('--m-surface','#f7f7f6'));kam.up.set(0,0,1);sonne.castShadow=true;sonne.shadow.mapSize.set(2048,2048);sonne.shadow.bias=-.0006;sonne.shadow.normalBias=.06;szene.add(himmel,sonne,sonne.target,fest,lose);
  const blick={ziel:new T.Vector3(),weit:140,dreh:-150,steil:34},zustand={radius:100,boden:()=>0,h0:0,tag:80,stunde:14,breite:48,nord:0,daten:null};let offen=false,tot=false,fremd=[],eigene=[],griffe=[],bodenNetz=null,etiketten=[];

  // ---------- Zeichnen auf Anforderung ----------
  const male=()=>{if(offen||tot)return;offen=true;requestAnimationFrame(()=>{offen=false;if(!tot&&el.isConnected)bild1()})};
  function stelleKamera(){const s=blick.steil*RAD,d=blick.dreh*RAD,w=blick.weit;kam.position.set(blick.ziel.x+Math.sin(d)*Math.cos(s)*w,blick.ziel.y+Math.cos(d)*Math.cos(s)*w,blick.ziel.z+Math.sin(s)*w);kam.lookAt(blick.ziel);kam.near=Math.max(.5,w/60);kam.far=w*8+600;kam.updateProjectionMatrix()}
  function bild1(){
    const b=el.clientWidth,h=el.clientHeight;if(b<20||h<20)return;const pr=Math.min(2,devicePixelRatio||1);if(leinwand.width!==Math.round(b*pr)||leinwand.height!==Math.round(h*pr)){R.setPixelRatio(pr);R.setSize(b,h,false)}
    kam.aspect=b/h;stelleKamera();R.render(szene,kam);kompass.firstChild.firstChild.style.transform='rotate('+(zustand.nord-blick.dreh-180).toFixed(1)+'deg)';const v=new T.Vector3(),belegt=[];
    for(const e of etiketten){v.set(...e.p).project(kam);const x=(v.x+1)/2*b,y=(1-v.y)/2*h,weg=v.z>1||x<0||y<0||x>b||y>h;if(!weg&&!e.fest&&belegt.some(q=>Math.abs(q[0]-x)<e.b&&Math.abs(q[1]-y)<20)){e.el.hidden=true;continue}e.el.hidden=weg;if(!weg){let Y=y;if(e.fest)while(belegt.some(q=>q[2]&&Math.abs(q[0]-x)<e.b+26&&Math.abs(q[1]-Y)<29))Y-=30;belegt.push([x,Y,e.fest]);e.el.style.transform='translate('+x.toFixed(1)+'px,'+Y.toFixed(1)+'px) translate(-50%,-50%)'}}
  }
  const beob=new ResizeObserver(male);beob.observe(el);

  // ---------- Bausteine ----------
  const lack=(f,opt={})=>new T.MeshLambertMaterial({color:f,side:T.DoubleSide,...opt});
  const mat={fremd:lack('#dfe0e1'),fremdDach:lack('#cfd1d3'),wand:lack('#ffffff'),dach:lack('#8b8f96'),falsch:lack('#fbe3df'),griff:new T.MeshBasicMaterial({color:farbe('--m-blue','#0062cc')}),bruestung:lack('#ffffff',{transparent:true,opacity:.55,depthWrite:false}),platte:lack('#d9dbde'),kante:new T.LineBasicMaterial({color:farbe('--m-ink','#171717')}),kanteFremd:new T.LineBasicMaterial({color:'#9a9da3'}),kanteBlau:new T.LineBasicMaterial({color:farbe('--m-blue','#0062cc')}),kanteRot:new T.LineBasicMaterial({color:farbe('--m-error','#b3261e')})};
  // Bauteile aus dem Skizzenbuch: weiße Wände, helle Böden, Glas, Rahmen und Türblatt
  const stoff={wand:mat.wand,decke:lack('#ebe8e2'),rahmen:lack('#5c6066'),blatt:lack('#c9b591'),stufe:lack('#ddd7cb'),dach:lack('#b4aea4'),glas:lack('#a9c3d6',{transparent:true,opacity:.38,depthWrite:false}),aus:lack('#c5daf5')};
  let teile=[],gewaehlt='';
  const glas=(f,d)=>new T.MeshBasicMaterial({color:f,transparent:true,opacity:d,depthWrite:false,side:T.DoubleSide});
  const leere=g=>{g.traverse(x=>{x.geometry?.dispose?.();if(x.userData.eigen)x.material?.dispose?.()});g.clear()};
  // Ein ebenes Vieleck im Raum als Dreiecke; Wände gehen als Fächer, was waagerecht liegt und mehr als vier Ecken hat, über seinen Grundriss.
  function dreiecke(p,ziel){if(p.length<4||p.length<6&&(p.length===4&&!einwaerts(p)||p.some(q=>Math.abs(q[2]-p[0][2])>1e-6))){for(let i=1;i+1<p.length;i++)ziel.push(...p[0],...p[i],...p[i+1]);return}const f=T.ShapeUtils.triangulateShape(p.map(q=>new T.Vector2(q[0],q[1])),[]);for(const t of f)for(const i of t)ziel.push(...p[i])}
  // Ein Viereck, das nach innen knickt
  function einwaerts(p){if(p.some(q=>Math.abs(q[2]-p[0][2])>1e-6))return false;const z=p.map((a,i)=>{const b=p[(i+1)%4],c=p[(i+2)%4];return Math.sign((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]))});return Math.abs(z[0]+z[1]+z[2]+z[3])<3}
  const netz=(zahlen,m,schatten=true)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(zahlen,3));g.computeVertexNormals();const n=new T.Mesh(g,m);n.castShadow=n.receiveShadow=schatten;return n};
  const hoch=z=>z-zustand.h0,lage=(x,y,z)=>[x,y,hoch(z)];
  // Ein Band auf dem Gelände: Grenzen und Baugrenzen, mit Breite in Metern, damit sie aus jeder Entfernung lesbar sind.
  function band(p,breit,m,{zu=true,strich=0,luecke=0,ueber=.12}={}){
    const z=[],n=zu?p.length:p.length-1;let rest=0,an=true;
    for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1e-6)continue;const u=[(b[0]-a[0])/l,(b[1]-a[1])/l],q=[-u[1]*breit/2,u[0]*breit/2];let s=0;
      while(s<l-1e-6){const bis=strich?(an?strich:luecke)-rest:2,e=Math.min(l,s+Math.min(bis,2));if(an){const pt=(t,r)=>{const x=a[0]+u[0]*t+q[0]*r,y=a[1]+u[1]*t+q[1]*r;return [x,y,hoch(zustand.boden(x,y))+ueber]},c=[pt(s,-1),pt(e,-1),pt(e,1),pt(s,1)];z.push(...c[0],...c[1],...c[2],...c[0],...c[2],...c[3])}if(strich){rest+=e-s;if(rest>=(an?strich:luecke)-1e-6){rest=0;an=!an}}s=e}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(z,3));const x=new T.Mesh(g,m);x.renderOrder=3;return x;
  }
  // Eine Fläche auf dem Gelände: fein geteilt, damit sie dem Boden folgt.
  function tuch(p,m,ueber=.06,fein=4){
    const z=[],teil=(a,b,c,k)=>{const l=[Math.hypot(a[0]-b[0],a[1]-b[1]),Math.hypot(b[0]-c[0],b[1]-c[1]),Math.hypot(c[0]-a[0],c[1]-a[1])],i=l.indexOf(Math.max(...l));if(l[i]>fein&&k<9){const q=[a,b,c],s=q[i],t=q[(i+1)%3],r=q[(i+2)%3],h=[(s[0]+t[0])/2,(s[1]+t[1])/2];teil(s,h,r,k+1);teil(h,t,r,k+1)}else for(const q of [a,b,c])z.push(q[0],q[1],hoch(zustand.boden(q[0],q[1]))+ueber)};
    for(const t of T.ShapeUtils.triangulateShape(p.map(q=>new T.Vector2(q[0],q[1])),[]))teil(p[t[0]],p[t[1]],p[t[2]],0);
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(z,3));const x=new T.Mesh(g,m);x.renderOrder=2;return x;
  }
  function schild(text,p,klasse='',breit=60,fest1=false){const e=document.createElement('span');e.className='mb-schild '+klasse;e.textContent=text;schilder.append(e);etiketten.push({el:e,p,b:breit,fest:fest1})}

  // ---------- Der Ort: Platte, Karte darauf, Nachbarn ----------
  function karteMalen(d){
    const r=zustand.radius,px=Math.min(R.capabilities.maxTextureSize,d.fein||(matchMedia('(max-width:900px)').matches?2048:4096)),c=document.createElement('canvas');c.width=c.height=px;const g=c.getContext('2d'),k=px/(2*r),X=x=>(x-d.mitte[0]+r)*k,Y=y=>(r-(y-d.mitte[1]))*k,weg=p=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(X(q[0]),Y(q[1])):g.moveTo(X(q[0]),Y(q[1])));g.closePath()};
    const lege=(q,dicht=1)=>{g.save();g.globalAlpha=dicht;if(q.kasten)g.drawImage(q.bild,X(q.kasten[0]),Y(q.kasten[1]+q.kasten[2]),q.kasten[2]*k,q.kasten[2]*k);else{g.translate(X(q.x),Y(q.y));g.rotate(-(q.dreh||0)*RAD);g.drawImage(q.bild,0,0,q.bild.width*q.m*k,q.bild.height*q.m*k)}g.restore()};
    g.fillStyle='#eceded';g.fillRect(0,0,px,px);if(d.luft)lege(d.luft)
    else{
      if(d.karte)lege(d.karte,.9);
      for(const [art,f] of [['gruen','#e0e6db'],['gewaesser','#cfdde8'],['strasse','#fbfbfb'],['weg','#f5f5f4']]){g.fillStyle=f;for(const q of d.flaechen.filter(x=>x.art===art)){weg(q.p);g.fill()}}
      g.strokeStyle='#b9bcc0';g.lineWidth=Math.max(1,.1*k);for(const f of d.flurstuecke||[]){weg(f.p);g.stroke()}
    }
    if(d.ueber)lege(d.ueber,d.ueber.dicht||.8);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());t.generateMipmaps=true;return t;
  }
  function ort(d){
    leere(fest);fremd=[];const m=d.mitte,r=zustand.radius,z=[],uv=[],ix=[],ringe=Math.ceil(r/3),teile=96,rand=[];zustand.h0=Math.floor(d.boden(m[0],m[1]));zustand.boden=d.boden;
    // Das Gelände als Scheibe aus Ringen: innen fein, außen rund, dazu die Platte darunter.
    z.push(m[0],m[1],hoch(d.boden(m[0],m[1])));uv.push(.5,.5);for(let i=1;i<=ringe;i++)for(let j=0;j<teile;j++){const w=j/teile*2*Math.PI,q=i/ringe*r,x=m[0]+Math.cos(w)*q,y=m[1]+Math.sin(w)*q;z.push(x,y,hoch(d.boden(x,y)));uv.push((x-m[0]+r)/(2*r),(y-m[1]+r)/(2*r));if(i===ringe)rand.push([x,y,hoch(d.boden(x,y))])}
    const p=(i,j)=>i?1+(i-1)*teile+(j%teile):0;for(let j=0;j<teile;j++)ix.push(0,p(1,j),p(1,j+1));for(let i=1;i<ringe;i++)for(let j=0;j<teile;j++)ix.push(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j),p(i+1,j+1),p(i,j+1));
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(z,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();const bm=new T.MeshLambertMaterial({map:karteMalen(d)});bodenNetz=new T.Mesh(g,bm);bodenNetz.receiveShadow=true;bodenNetz.userData.eigen=true;fest.add(bodenNetz);
    const tief=Math.min(...rand.map(q=>q[2]))-Math.max(3,r*.03),w=[];for(let j=0;j<teile;j++){const a=rand[j],b=rand[(j+1)%teile];w.push(a[0],a[1],a[2],b[0],b[1],tief,b[0],b[1],b[2],a[0],a[1],a[2],a[0],a[1],tief,b[0],b[1],tief)}fest.add(netz(w,mat.platte,false));
    // Nachbarn: Wände und Dächer aus dem amtlichen 3D-Modell; wo es keins gibt, der Umriss mit seiner Höhe.
    const wand=[],dach=[],kanten=[];
    for(const h of d.gebaeude||[]){if(d.ohne?.has(h.kurz))continue;const zp=[];for(const t of h.wand)zp.push(...t.flatMap(q=>lage(...q)));for(const t of h.dach)dach.push(...t.flatMap(q=>lage(...q)));wand.push(...zp);kanten.push(...zp,...h.dach.flatMap(t=>t.flatMap(q=>lage(...q))));fremd.push(h)}
    for(const f of d.umrisse||[]){const q=K.linksherum(f.p),b=Math.min(...q.map(c=>d.boden(...c)))-1;for(let i=0;i<q.length;i++){const a=q[i],e=q[(i+1)%q.length];wand.push(...lage(...a,b),...lage(...e,b),...lage(...e,f.h),...lage(...a,b),...lage(...e,f.h),...lage(...a,f.h))}const o1=[];dreiecke(q.map(c=>lage(...c,f.h)),o1);dach.push(...o1);kanten.push(...o1)}
    if(wand.length)fest.add(netz(wand,mat.fremd));if(dach.length)fest.add(netz(dach,mat.fremdDach));if(kanten.length){const kg=new T.BufferGeometry();kg.setAttribute('position',new T.Float32BufferAttribute(kanten,3));fest.add(new T.LineSegments(new T.EdgesGeometry(kg,28),mat.kanteFremd));kg.dispose()}
    stelleSonne();
  }

  // ---------- Das Vorhaben: Grundstück, Baufenster, erlaubter Raum, eigene Häuser ----------
  // Wo die Nummer des Flurstücks steht: im Grundstück, weg von Häusern und Grenzen.
  function freierPunkt(p,haeuser){
    const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),m=K.mitte(p),e=haeuser.map(h=>K.ecken(h));let best=null;
    for(let i=1;i<12;i++)for(let j=1;j<12;j++){const q=[x0+(x1-x0)*i/12,y0+(y1-y0)*j/12];if(!K.innen(q,p)||e.some(h=>K.innen(q,h)))continue;const w=Math.min(9,K.amRand(q,p),...e.map(h=>K.amRand(q,h)-1.5))-Math.hypot(q[0]-m[0],q[1]-m[1])*.05;if(!best||w>best.w)best={w,q}}
    return best?best.q:m;
  }
  function vorhaben(d){gewaehlt=d.auswahl||'';
    leere(lose);schilder.replaceChildren();etiketten=[];eigene=[];griffe=[];teile=[];const blau=farbe('--m-blue','#0062cc'),gruen=farbe('--m-success-fill','#2f7d52'),gelb=farbe('--m-attention-fill','#d08a00'),neu=(m)=>{m.material.userData={};m.userData.eigen=true;return m};
    for(const f of d.flaechen.filter(x=>x.art==='grundstueck')){lose.add(neu(tuch(f.p,glas(gelb,.1),.05)));lose.add(neu(band(f.p,.22,new T.MeshBasicMaterial({color:farbe('--m-ink','#171717')}),{ueber:.14})));if(f.name&&d.namen!==false){const c=freierPunkt(f.p,d.haeuser||[]);schild(f.name,[c[0],c[1],hoch(zustand.boden(...c))+.3],'flst',70)}}
    for(const f of d.flaechen.filter(x=>x.art==='baufenster')){lose.add(neu(band(f.p,.26,new T.MeshBasicMaterial({color:f.aus?'#9aa0a8':blau}),{strich:1.6,luecke:.7,ueber:.2})))}
    if(d.raum)for(const b of d.feld.baufenster){
      const gh=b.gh??(b.th!==null?b.th+3:null);if(gh===null)continue;const zonen=b.zonen||[],koerper=[...zonen.map(q=>({p:K.schneide?K.schneide(q.p,b.p):q.p,h:q.gh})),{p:b.p,h:gh,ohne:zonen}];
      for(const q of koerper){if(!q.p||q.p.length<3)continue;const l=K.linksherum(q.p),w=[],dk=[];for(let i=0;i<l.length;i++){const a=l[i],e=l[(i+1)%l.length];w.push(...lage(...a,zustand.boden(...a)),...lage(...e,zustand.boden(...e)),...lage(...e,q.h),...lage(...a,zustand.boden(...a)),...lage(...e,q.h),...lage(...a,q.h))}dreiecke(l.map(c=>lage(...c,q.h)),dk);
        const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([...w,...dk],3));const n=new T.Mesh(g,glas(blau,.07));n.userData.eigen=true;n.renderOrder=5;lose.add(n);const e=new T.LineSegments(new T.EdgesGeometry(g,20),new T.LineBasicMaterial({color:blau,transparent:true,opacity:.35}));e.userData.eigen=true;lose.add(e)}
    }
    if(d.abstand!==false&&d.regeln)for(const h of d.haeuser||[])for(const a of K.abstandsUmrisse(h,d.regeln,d.feld))lose.add(neu(tuch(a.p,glas(gruen,.2),.09)));
    for(const h of d.haeuser||[]){
      const g=new T.Group(),w=[],dk=[],an=K.anbauEcken(h),boden=(x,y)=>zustand.boden(x,y)-.4,teile=[...B.seiten(h,boden),...(an?B.prisma(an,boden,K.unten(h)+h.anbau.geschosse*h.hoehe):[])],dran=B.anbauten(h,d.regeln,boden),glasig=[];for(const x of dran)if(x.teil!=='balkon')teile.push(...x.f.filter(q=>q.art!=='unten'));else for(const y of x.platten){teile.push(...y.f.map(q=>({...q,art:'wand'})));for(const q of y.bruestung)dreiecke(q.p.map(c=>lage(...c)),glasig)}for(const s of teile)dreiecke(s.p.map(q=>lage(...q)),s.art==='dach'?dk:w);
      if(d.durchsichtig?.has(h.id)){
        // Steht der Grundriss darin, ist das Haus nur noch seine Hülle.
        const n=netz([...w,...dk],stoff.glas);n.material=glas(blau,.05);n.userData.eigen=true;n.castShadow=n.receiveShadow=false;n.renderOrder=6;const kg=new T.BufferGeometry();kg.setAttribute('position',new T.Float32BufferAttribute([...w,...dk],3));g.add(n,new T.LineSegments(new T.EdgesGeometry(kg,12),d.auswahl===h.id?mat.kanteBlau:mat.kanteFremd));kg.dispose();lose.add(g);continue}
      const aus=d.auswahl===h.id,falsch=d.schlecht?.has(h.id),nw=netz(w,falsch?mat.falsch:mat.wand),nd=netz(dk,mat.dach);g.add(nw,nd);const kg=new T.BufferGeometry();kg.setAttribute('position',new T.Float32BufferAttribute([...w,...dk],3));g.add(new T.LineSegments(new T.EdgesGeometry(kg,12),falsch?mat.kanteRot:aus?mat.kanteBlau:mat.kante));kg.dispose();if(glasig.length){const n=netz(glasig,mat.bruestung);n.castShadow=false;g.add(n);const bg=new T.BufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute(glasig,3));g.add(new T.LineSegments(new T.EdgesGeometry(bg,12),mat.kanteFremd));bg.dispose()}g.userData.haus=h.id;nw.userData.haus=nd.userData.haus=h.id;lose.add(g);eigene.push(g);
      // Geschosse als feine Linien, damit die Höhe lesbar ist.
      const lin=[],ringe=[K.ecken(h),...(h.quer||[]).map(q=>K.quer.grund(h,q)).filter(Boolean)];for(const e of K.ebenen(h,d.regeln||{}).slice(1))for(const p of ringe)for(let i=0;i<p.length;i++)if(e.boden<h.traufe-.2)lin.push(...lage(...p[i],e.boden),...lage(...p[(i+1)%p.length],e.boden));if(lin.length){const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(lin,3));g.add(new T.LineSegments(lg,mat.kanteFremd))}
      // Am gewählten Haus ein Griff an jeder Wand und einer für die Höhe.
      if(aus&&o.darf?.()){const e=K.ecken(h),r=Math.max(.45,Math.min(1.1,Math.max(h.l,h.b)*.045));for(let i=0;i<e.length;i++){const wa=K.wandAus(e,i),vor=r*1.4+Math.max(0,...(h.quer||[]).filter(q=>q.seite===i&&Math.abs(q.x)<q.b/2+r).map(q=>q.t)),x=(wa.a[0]+wa.b[0])/2+wa.n[0]*vor,y=(wa.a[1]+wa.b[1])/2+wa.n[1]*vor,k=new T.Mesh(new T.SphereGeometry(r,16,12),mat.griff);k.position.set(x,y,hoch(zustand.boden(x,y))+r*1.2);k.userData.griff={haus:h.id,seite:i,n:wa.n};lose.add(k);griffe.push(k)}const k=new T.Mesh(new T.ConeGeometry(r*1.1,r*2.4,18),mat.griff);k.rotation.x=Math.PI/2;k.position.set(...K.mitteVon(h),hoch(K.first(h))+r*2);k.userData.griff={haus:h.id,hoch:true};lose.add(k);griffe.push(k);
        // Querhäuser, Gauben und Balkone: ein kleiner Griff, der sie an ihrer Wand entlang schiebt; ein Querhaus zieht er auch aus der Fassade heraus.
        for(const x of dran){const s0=x.teil==='quer'?h.quer[x.i]:x.teil==='gaube'?h.gauben[x.i]:h.balkone[x.i],wa=K.wandAus(e,x.seite),laengs=[(wa.b[0]-wa.a[0])/wa.l,(wa.b[1]-wa.a[1])/wa.l],um=x.seite===0||x.seite===1?1:-1,m0=x.teil==='gaube'?K.gaubeMass(h,s0):x.teil==='quer'?K.quer.mass(h,s0):null,p=x.teil==='quer'?[...K.anSeite(h,x.seite,s0.x,-s0.t-r*.7),(h.traufe+m0.zf)/2]:x.teil==='gaube'?[...K.anSeite(h,x.seite,s0.x,m0.u-r*.7),(m0.z0+m0.zv)/2]:[...K.anSeite(h,x.seite,s0.x,-s0.t-r*.7),x.platten[0].z+.45],k=new T.Mesh(new T.SphereGeometry(r*.62,14,10),mat.griff);k.position.set(p[0],p[1],hoch(p[2]));k.userData.griff={haus:h.id,teil:x.teil,i:x.i,n:laengs.map(v=>v*um),...(x.teil==='quer'?{vor:wa.n}:{})};lose.add(k);griffe.push(k)}}
      if(d.namen!==false)schild((h.name||'Haus')+' · '+Math.round(K.bgf(h,d.regeln||{})).toLocaleString('de-DE')+' m² BGF',[...K.mitteVon(h),hoch(K.first(h))+2.2],'haus',130,true);
    }
    if(d.bauteile)baue(d.bauteile,d.auswahl);
    male();
  }
  /* d: {teile:[{i,stoff,tri:[[x,y,z],…],kanten:[[x,y,z],…]}], raeume:[{text,p:[x,y,z]}], hoehe}: hoehe ist der Fußboden des Erdgeschosses in m ü. NN */
  function baue(d,auswahl){
    const linien=[],blaue=[];for(const q of d.teile){const l=[];for(const p of q.tri)l.push(...lage(p[0],p[1],p[2]+d.hoehe));const aus=auswahl&&q.i===auswahl,n=netz(l,aus&&q.stoff!=='glas'?stoff.aus:stoff[q.stoff]||stoff.wand);if(q.stoff==='glas'){n.castShadow=false;n.renderOrder=3}n.userData.haus=q.i;lose.add(n);if(q.i)teile.push(n);const z=aus?blaue:linien;for(const p of q.kanten)z.push(...lage(p[0],p[1],p[2]+d.hoehe))}
    // Böden in der Farbe ihres Belags
    for(const b of d.boeden||[]){const n=netz(b.tri.flatMap(p=>lage(p[0],p[1],p[2]+d.hoehe)),lack(b.f));n.userData.eigen=true;n.castShadow=false;lose.add(n)}
    for(const [l,m] of [[linien,mat.kante],[blaue,mat.kanteBlau]])if(l.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(l,3));lose.add(new T.LineSegments(g,m))}
    for(const x of d.raeume||[])schild(x.text,lage(x.p[0],x.p[1],x.p[2]+d.hoehe),'raum',64);
  }
  function stelleSonne(){
    const s=K.sonne(zustand.tag,zustand.stunde,zustand.breite),r=zustand.radius,m=zustand.daten?.mitte||[0,0];if(s.hoehe>1){const d=K.richtung(s.richtung,zustand.nord),c=Math.cos(s.hoehe*RAD);sonne.position.set(m[0]+d[0]*c*r*3,m[1]+d[1]*c*r*3,Math.sin(s.hoehe*RAD)*r*3);sonne.intensity=1.2+1.6*Math.min(1,s.hoehe/30);sonne.castShadow=true}else{sonne.intensity=0;sonne.castShadow=false}
    himmel.intensity=s.hoehe>1?2:1.4;sonne.target.position.set(m[0],m[1],0);sonne.target.updateMatrixWorld();const k=sonne.shadow.camera,w=Math.min(r,130);k.left=-w;k.right=w;k.top=w;k.bottom=-w;k.near=r;k.far=r*5;k.updateProjectionMatrix();return s;
  }

  // ---------- Hände ----------
  const finger=new Map();let zug=null,abstand0=0,mitte0=null,bewegt=0;const strahl=new T.Raycaster(),ebene=new T.Plane();
  const aufBild=e=>{const r=leinwand.getBoundingClientRect();return new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2)};
  const treffer=(e,l)=>{strahl.setFromCamera(aufBild(e),kam);return strahl.intersectObjects(l,true).find(x=>x.object.isMesh)};
  // Von oben ist eine Wand nur ein paar Pixel breit: Trifft der Strahl nichts, gilt, was dicht daneben liegt, beim Finger etwas weiter.
  const daneben=(e,l)=>{if(!l.length)return null;const r=e.pointerType==='touch'?14:e.pointerType==='pen'?8:5;for(const k of [.4,.7,1])for(let i=0;i<8;i++){const a=i*Math.PI/4,t=treffer({clientX:e.clientX+Math.cos(a)*r*k,clientY:e.clientY+Math.sin(a)*r*k},l);if(t)return t}return null};
  const aufHoehe=(e,h)=>{strahl.setFromCamera(aufBild(e),kam);ebene.set(new T.Vector3(0,0,1),-h);return strahl.ray.intersectPlane(ebene,new T.Vector3())};
  function schiebe(dx,dy){const k=blick.weit*2*Math.tan(kam.fov/2*RAD)/el.clientHeight,d=blick.dreh*RAD;blick.ziel.x+=(Math.cos(d)*dx+Math.sin(d)*dy/Math.sin(Math.max(.35,blick.steil*RAD))*-1)*k;blick.ziel.y+=(-Math.sin(d)*dx-Math.cos(d)*dy/Math.sin(Math.max(.35,blick.steil*RAD)))*k;const m=zustand.daten?.mitte;if(m){const l=Math.hypot(blick.ziel.x-m[0],blick.ziel.y-m[1]),r=zustand.radius;if(l>r){blick.ziel.x=m[0]+(blick.ziel.x-m[0])/l*r;blick.ziel.y=m[1]+(blick.ziel.y-m[1])/l*r}}}
  const naeher=f=>{blick.weit=Math.max(18,Math.min(zustand.radius*5,blick.weit*f))};
  leinwand.addEventListener('pointerdown',e=>{leinwand.setPointerCapture(e.pointerId);finger.set(e.pointerId,[e.clientX,e.clientY]);bewegt=0;if(finger.size===1){const gr=e.button===0&&!e.shiftKey&&griffe.length?treffer(e,griffe)||daneben(e,griffe):null,gd=gr?.object.userData.griff;if(gd){const h=gr.point.z;zug=gd.hoch?{griff:gd,vor:true,y:e.clientY,je:gr.distance*2*Math.tan(kam.fov/2*RAD)/el.clientHeight}:{griff:gd,vor:true,h,letzt:aufHoehe(e,h)};return}const t=e.button===0&&!e.shiftKey&&o.darf?.()?treffer(e,[...teile,...eigene])||daneben(e,gewaehlt?[...teile,...eigene].filter(n=>n.userData.haus===gewaehlt):[]):null,id=t?.object.userData.haus;zug=id?{haus:id,h:t.point.z,vor:true,letzt:aufHoehe(e,t.point.z)}:{art:e.button||e.shiftKey||e.ctrlKey?'schieben':'drehen'}}else{zug={art:'zwei'};const p=[...finger.values()];abstand0=Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]);mitte0=[(p[0][0]+p[1][0])/2,(p[0][1]+p[1][1])/2]}});
  leinwand.addEventListener('pointermove',e=>{const v=finger.get(e.pointerId);if(!v||!zug)return;const dx=e.clientX-v[0],dy=e.clientY-v[1];finger.set(e.pointerId,[e.clientX,e.clientY]);bewegt+=Math.abs(dx)+Math.abs(dy);if(bewegt<4)return;
    if(zug.griff){const q=zug.griff;if(q.hoch){const u=(zug.y-e.clientY)*zug.je;zug.y=e.clientY;o.hoehe?.(q.haus,u,zug.vor)}else{const n=aufHoehe(e,zug.h);if(n&&zug.letzt){let u=(n.x-zug.letzt.x)*q.n[0]+(n.y-zug.letzt.y)*q.n[1],heraus=0;if(q.vor){heraus=(n.x-zug.letzt.x)*q.vor[0]+(n.y-zug.letzt.y)*q.vor[1];zug.weg=zug.weg||(Math.abs(heraus)>Math.abs(u)?'heraus':'entlang');if(zug.weg==='heraus')u=0;else heraus=0}q.teil?o.schieben?.(q.haus,q.teil,q.i,u,zug.vor,heraus):o.strecken?.(q.haus,q.seite,u,zug.vor)}zug.letzt=n}zug.vor=false;return}
    if(zug.haus){const n=aufHoehe(e,zug.h);if(n&&zug.letzt){o.ziehen?.(zug.haus,[n.x-zug.letzt.x,n.y-zug.letzt.y],zug.vor);zug.vor=false;zug.letzt=n}return}
    if(zug.art==='zwei'&&finger.size>1){const p=[...finger.values()],a=Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]),m=[(p[0][0]+p[1][0])/2,(p[0][1]+p[1][1])/2];naeher(abstand0/(a||1));schiebe(-(m[0]-mitte0[0]),-(m[1]-mitte0[1])*-1);abstand0=a;mitte0=m}
    else if(zug.art==='schieben')schiebe(-dx,dy);else if(zug.art==='drehen'){blick.dreh=(blick.dreh+dx*.35)%360;blick.steil=Math.max(4,Math.min(89,blick.steil+dy*.25))}male()});
  const ende=e=>{const war=zug;finger.delete(e.pointerId);if(finger.size)return;zug=null;if((war?.haus||war?.griff)&&bewegt>=4)return o.losgelassen?.();if(war?.griff)return;if(bewegt>=4||e.type==='pointercancel')return;const alle=[...teile,...eigene],t=treffer(e,alle)||daneben(e,alle);if(t)return o.haus?.(t.object.userData.haus);const b=bodenNetz&&treffer(e,[fest]);if(b)o.flaeche?.([b.point.x,b.point.y])};
  leinwand.addEventListener('pointerup',ende);leinwand.addEventListener('pointercancel',ende);leinwand.addEventListener('contextmenu',e=>e.preventDefault());
  leinwand.addEventListener('wheel',e=>{e.preventDefault();naeher(Math.exp(Math.max(-60,Math.min(60,e.deltaY))*.004));male()},{passive:false});
  leinwand.addEventListener('keydown',e=>{const k={ArrowLeft:()=>{blick.dreh-=8},ArrowRight:()=>{blick.dreh+=8},ArrowUp:()=>{blick.steil=Math.min(89,blick.steil+5)},ArrowDown:()=>{blick.steil=Math.max(4,blick.steil-5)},'+':()=>naeher(.85),'-':()=>naeher(1.18)}[e.key];if(k){e.preventDefault();k();male()}});
  leinwand.addEventListener('webglcontextlost',e=>{e.preventDefault();o.verloren?.()});

  const api={
    /* d: {mitte,radius,boden(x,y),flaechen,flurstuecke,gebaeude,umrisse,ohne,karte,luft,breite,nord,fein} */
    ort(d){zustand.daten=d;zustand.radius=d.radius||100;zustand.breite=d.breite||48;zustand.nord=d.nord||0;const neu=!zustand.da;ort(d);if(neu){zustand.da=true;blick.ziel.set(d.mitte[0],d.mitte[1],2);blick.weit=zustand.radius*2.1}male()},
    vorhaben,
    // Nur die Karte auf dem Gelände neu malen: Das Skizzenbuch legt darauf, was gezeichnet ist.
    karte(d){zustand.daten=d;if(!bodenNetz)return;const m=bodenNetz.material;m.map?.dispose();m.map=karteMalen(d);m.needsUpdate=true;male()},
    zeigeAuf(p,weit){blick.ziel.set(p[0],p[1],hoch(zustand.boden(p[0],p[1]))+3);if(weit)blick.weit=weit;male()},
    blick(n){const l={sued:[180,28],suedwest:[215,32],oben:[180,89],strasse:[blick.dreh,9],nord:[0,30],ost:[90,28],west:[270,28]}[n];if(l){blick.dreh=l[0];blick.steil=l[1]}male()},
    sonne(tag,stunde){zustand.tag=tag;zustand.stunde=stunde;const s=stelleSonne();male();return s},
    bild(b=1600,h=1000){const ob=el.clientWidth,oh=el.clientHeight,pr=R.getPixelRatio();R.setPixelRatio(1);R.setSize(b,h,false);kam.aspect=b/h;stelleKamera();R.render(szene,kam);const u=leinwand.toDataURL('image/jpeg',.9);R.setPixelRatio(pr);R.setSize(ob,oh,false);male();return u},
    male,schliesse(){tot=true;beob.disconnect();leere(fest);leere(lose);R.dispose();leinwand.remove();schilder.remove();kompass.remove()},
    zustand:()=>({...blick,ziel:[blick.ziel.x,blick.ziel.y],nachbarn:fremd.length,eigene:eigene.length,teile:teile.map(n=>{n.geometry.computeBoundingBox();const v=n.geometry.boundingBox.getCenter(new T.Vector3());v.z=n.geometry.boundingBox.max.z;v.project(kam);return {i:n.userData.haus,bild:[(v.x+1)/2*el.clientWidth,(1-v.y)/2*el.clientHeight]}}),griffe:griffe.map(k=>{const v=k.position.clone().project(kam);return {haus:k.userData.griff.haus,teil:k.userData.griff.teil||(k.userData.griff.hoch?'hoch':'wand'),i:k.userData.griff.i??k.userData.griff.seite,bild:[(v.x+1)/2*el.clientWidth,(1-v.y)/2*el.clientHeight]}})})
  };
  return api;
}
root.TBA_MB_3D={einrichten,drei};
})(window);
