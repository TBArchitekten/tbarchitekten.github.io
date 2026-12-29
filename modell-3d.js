/* TBA Office · Modell: das Bild (26.12.2026, Claude). Das Haus in Weiß mit feinen Kanten, wie ein Arbeitsmodell: drehen, verschieben, heranholen mit Maus, Finger oder
   Stift; ein Klick nennt das Bauteil. Was gemeint ist, steht in Farbe da, der Rest tritt zurück. Ein Schnitt in jeder Höhe zeigt das Geschoss wie im Grundriss, mit
   dunklen Schnittflächen. Gezeichnet wird nur, wenn sich etwas ändert. three.js (MIT) kommt von jsDelivr. Koordinaten: Meter wie in der Datei, z nach oben.
   window.TBA_MODELL_3D.einrichten(element, {gewaehlt(id | null), verloren, grund: Name der Hintergrundfarbe}) → Bild. Auch Pages zeigt damit das Haus (pages/haus.js). */
(function(root){
'use strict';
const RAD=Math.PI/180,DREI='https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js';let lib=null;
const drei=()=>{if(!lib){lib=import(root.TBA_DREI||DREI);lib.catch(()=>{lib=null})}return lib},ton=(n,e)=>getComputedStyle(document.documentElement).getPropertyValue(n).trim()||e;
const STOFF={Wand:'#ffffff',Decke:'#ece9e3',Bodenplatte:'#dedbd4',Fundament:'#d5d2cb',Dach:'#c3c6cb',Bekleidung:'#f1eee8','Tür':'#dccfb9',Fenster:'#8b9098',Treppe:'#e2ddd2',Treppenlauf:'#e2ddd2','Geländer':'#8b9098',Fassade:'#8b9098','Stütze':'#d9dbde','Träger':'#d9dbde',Stab:'#cfc6b6','Möbel':'#f1f1ef',Technik:'#d5dde4',Gelaende:'#e9ebe4',andere:'#ececea'};

async function einrichten(el,o={}){
  const T=await drei(),leinwand=document.createElement('canvas'),schilder=document.createElement('div');leinwand.className='mo-3d';leinwand.tabIndex=0;leinwand.setAttribute('role','img');leinwand.setAttribute('aria-label','Das Modell');schilder.className='mo-schilder';schilder.setAttribute('aria-hidden','true');
  let R;try{R=new T.WebGLRenderer({canvas:leinwand,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'})}catch{throw Error('Dieses Gerät zeigt kein 3D.')}
  el.append(leinwand,schilder);R.outputColorSpace=T.SRGBColorSpace;
  const szene=new T.Scene(),kam=new T.PerspectiveCamera(20,1,.1,9000),haus=new T.Group(),farbig=new T.Group(),flaechen=new T.Group(),sonne=new T.DirectionalLight(0xffffff,1.25);kam.up.set(0,0,1);
  szene.background=new T.Color(ton(o.grund||'--m-surface','#f7f7f6'));szene.add(new T.HemisphereLight(0xffffff,0xe4e4de,2.35),sonne,sonne.target,haus,farbig,flaechen);
  const blick={ziel:new T.Vector3(),weit:40,dreh:-150,steil:32},messer=new T.Plane(new T.Vector3(0,0,-1),1e9);let D=null,o0=[0,0,0],schnitt=null,offen=false,tot=false,etiketten=[],geister=false,flug=0,sucht=false;

  const male=()=>{if(offen||tot)return;offen=true;requestAnimationFrame(()=>{offen=false;if(!tot&&el.isConnected)bild1()})};
  function bild1(){
    const b=el.clientWidth,h=el.clientHeight;if(b<20||h<20)return;const pr=Math.min(2,devicePixelRatio||1);if(leinwand.width!==Math.round(b*pr)||leinwand.height!==Math.round(h*pr)){R.setPixelRatio(pr);R.setSize(b,h,false)}
    const s=blick.steil*RAD,d=blick.dreh*RAD,w=blick.weit;kam.position.set(blick.ziel.x+Math.sin(d)*Math.cos(s)*w,blick.ziel.y+Math.cos(d)*Math.cos(s)*w,blick.ziel.z+Math.sin(s)*w);kam.lookAt(blick.ziel);kam.aspect=b/h;kam.near=Math.max(.05,w/200);kam.far=w*6+400;kam.updateProjectionMatrix();
    // Das Licht steht links über der Schulter und wandert mit: So ist keine Seite, die man ansieht, im Schatten.
    const rechts=new T.Vector3(),auf=new T.Vector3();kam.updateMatrixWorld();kam.matrixWorld.extractBasis(rechts,auf,new T.Vector3());sonne.position.copy(kam.position).addScaledVector(rechts,-w*.55).add(new T.Vector3(0,0,w*.35));sonne.target.position.copy(blick.ziel);R.clippingPlanes=schnitt===null?[]:[messer];R.render(szene,kam);
    const v=new T.Vector3(),belegt=[];for(const e of etiketten){v.set(...e.p).project(kam);const x=(v.x+1)/2*b,y=(1-v.y)/2*h,eng=v.z>1||x<0||y<0||x>b||y>h||e.breit/w*h*1.7<54||belegt.some(q=>Math.abs(q[0]-x)<78&&Math.abs(q[1]-y)<32);e.el.hidden=eng;if(!eng){e.el.style.transform='translate(-50%,-50%) translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)';belegt.push([x,y])}}
  }
  const beob=new ResizeObserver(male);beob.observe(el);

  // ---------- Netze ----------
  const leere=g=>{g.traverse(x=>{x.geometry?.dispose?.();if(x.userData.eigen)x.material?.dispose?.()});g.clear()},lack=(f,x={})=>new T.MeshLambertMaterial({color:f,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1,...x});
  const stoffe=new Map(Object.entries(STOFF).map(([k,f])=>[k,lack(f,{side:T.FrontSide})]));stoffe.set('glas',lack('#a9c3d6',{transparent:true,opacity:.4,depthWrite:false}));
  const dunkel=new T.MeshBasicMaterial({color:ton('--m-stift-graphit','#43464b'),side:T.BackSide}),linien=new T.LineBasicMaterial({color:ton('--m-stift-grau4','#5a5f67'),transparent:true,opacity:.55}),zart=new T.LineBasicMaterial({color:ton('--m-stift-grau2','#b9bdc3'),transparent:true,opacity:.4});
  let wann=null,sonst=1e9;const uhr={value:1e9},uhren=new Map();
  const geist=new T.MeshLambertMaterial({color:'#ffffff',transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide});
  // Mehrere Stücke [Zahlen, von, bis] zu einem Netz, um den Bezugspunkt verschoben, mit flachen Flächen
  function netz(stuecke){
    let n=0;for(const [,a,b] of stuecke)n+=b-a;const p=new Float32Array(n),N=new Int8Array(n);let k=0;
    for(const [d,a,b] of stuecke)for(let i=a;i<b;i+=9){
      for(let j=0;j<9;j++)p[k+j]=d[i+j]-o0[j%3];const ux=p[k+3]-p[k],uy=p[k+4]-p[k+1],uz=p[k+5]-p[k+2],vx=p[k+6]-p[k],vy=p[k+7]-p[k+1],vz=p[k+8]-p[k+2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=Math.hypot(x,y,z)||1;x=Math.round(x/l*127);y=Math.round(y/l*127);z=Math.round(z/l*127);for(let j=0;j<9;j+=3){N[k+j]=x;N[k+j+1]=y;N[k+j+2]=z}k+=9}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(N,3,true));return g;
  }
  const striche=l=>{let n=0;for(const x of l)n+=x.length;const p=new Float32Array(n);let k=0;for(const x of l)for(let i=0;i<x.length;i++)p[k++]=x[i]-o0[i%3];const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));return g};
  /* d: {netze: Map(id → {d, glas, kanten}), koerper: Map(id → Hülle), art(id) → Klasse oder null (nicht zeigen), box} */
  function zeige(d,{bleib=false}={}){
    D=d;leere(haus);leere(farbig);leere(flaechen);etiketten=[];schilder.replaceChildren();geister=false;const b=d.box;o0=[(b[0]+b[3])/2,(b[1]+b[4])/2,b[2]];const je=new Map(),k=[],wer=[],dazu=(s,x)=>{const l=je.get(s);if(l)l.push(x);else je.set(s,[x])};
    for(const [id,x] of d.netze){const a=d.art(id);if(!a)continue;const g=x.glas>=0?x.glas:x.d.length;if(g)dazu(stoffe.has(a)?a:'andere',[x.d,0,g,id]);if(g<x.d.length)dazu('glas',[x.d,g,x.d.length,id]);if(x.kanten&&a!=='Gelaende'){k.push(x.kanten);wer.push([id,x.kanten.length/3])}}
    for(const [s,l] of je){const g=netz(l),m=new T.Mesh(g,stoffe.get(s));m.userData.stoff=s;m.userData.wer=l.map(([,a,b,id])=>[id,(b-a)/3]);m.renderOrder=s==='glas'?3:0;haus.add(m);if(s!=='glas'&&s!=='Gelaende'){const r=new T.Mesh(g,dunkel);r.userData.innen=true;r.visible=schnitt!==null;haus.add(r)}}
    if(k.length){const l=new T.LineSegments(striche(k),linien);l.userData.kanten=true;l.userData.wer=wer;l.renderOrder=1;haus.add(l)}if(wann)bauzeit(wann,sonst);if(!bleib)zuhause(true);male();
  }
  const zurueck=an=>{if(geister===an)return;geister=an;for(const x of haus.children){if(x.userData.kanten)x.material=an?zart:mitUhr(linien,true);else if(x.userData.innen)x.visible=!an&&schnitt!==null;else x.material=an?(x.userData.stoff==='Gelaende'?stoffe.get('Gelaende'):geist):mitUhr(stoffe.get(x.userData.stoff))}};
  /* Der Bauablauf: Jedes Bauteil trägt den Tag, an dem es entsteht; die Grafikkarte lässt weg, was noch kommt, und zeigt davon nur die feinen Kanten. So ist jeder Tag
     sofort da, auch bei einem großen Haus. w: Map(id → Tag) oder null; ersatz: der Tag für alles, was keinen hat. Dann setzt tag(n), wie weit gebaut ist. */
  function mitUhr(m,kante=false){
    if(!wann)return m;let c=uhren.get(m);if(c)return c;c=m.clone();
    c.onBeforeCompile=p=>{p.uniforms.uTag=uhr;p.vertexShader='attribute float zeit;varying float vZeit;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvZeit=zeit;');p.fragmentShader='uniform float uTag;varying float vZeit;\n'+p.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n'+(kante?'if(vZeit>uTag+.5)diffuseColor.a*=.28;':'if(vZeit>uTag+.5)discard;'))};
    c.customProgramCacheKey=()=>'uhr-'+(kante?'kante':'flaeche');uhren.set(m,c);return c;
  }
  function bauzeit(w,ersatz=1e9){
    wann=w;sonst=ersatz;if(w)for(const x of haus.children){const l=x.userData.wer;if(!l)continue;let n=0;for(const [,q] of l)n+=q;const z=new Float32Array(n);let i=0;for(const [id,q] of l){z.fill(x.userData.stoff==='Gelaende'?-1e9:w.get(id)??ersatz,i,i+q);i+=q}x.geometry.setAttribute('zeit',new T.BufferAttribute(z,1))}
    for(const x of haus.children)if(x.userData.kanten)x.material=mitUhr(linien,true);else x.material=x.userData.innen?mitUhr(dunkel):mitUhr(stoffe.get(x.userData.stoff));geister=false;male();
  }
  const tag=n=>{uhr.value=n;male()};
  /* gruppen: [{ids oder netze, farbe}]; leer: Das Haus steht wieder ganz da */
  function hervor(gruppen,{geister:g=true}={}){
    leere(farbig);const l=gruppen.map(x=>({farbe:x.farbe,n:(x.netze||x.ids.map(id=>D?.netze.get(id))).filter(Boolean)})).filter(x=>x.n.length);zurueck(g&&l.length>0);
    for(const x of l){
      // Glas bleibt Glas: Die Scheiben bekommen einen Hauch der Farbe, der Rahmen die ganze.
      const fest=[],glas=[];for(const q of x.n){const g=q.glas>=0?q.glas:q.d.length;if(g)fest.push([q.d,0,g]);if(g<q.d.length)glas.push([q.d,g,q.d.length])}
      for(const [teil,dazu,rang] of [[fest,{transparent:true},5],[glas,{transparent:true,opacity:.4,depthWrite:false},7]]){if(!teil.length)continue;const m=new T.Mesh(netz(teil),lack(x.farbe,dazu));m.userData.eigen=true;m.renderOrder=rang;farbig.add(m)}
      const k=x.n.map(q=>q.kanten).filter(Boolean);if(k.length){const s=new T.LineSegments(striche(k),new T.LineBasicMaterial({color:new T.Color(x.farbe).multiplyScalar(.55)}));s.userData.eigen=true;s.renderOrder=6;farbig.add(s)}}male();
  }
  /* Räume als Flächen auf dem Boden, mit Namen: [{id, farbe, name, mass}] */
  function raeume(l){
    leere(flaechen);etiketten=[];schilder.replaceChildren();
    for(const r of l||[]){
      const x=D?.netze.get(r.id),b=D?.koerper.get(r.id);if(!x||!b)continue;const p=[],d=x.d;for(let i=0;i<d.length;i+=9){const nz=(d[i+3]-d[i])*(d[i+7]-d[i+1])-(d[i+4]-d[i+1])*(d[i+6]-d[i]),h=Math.max(d[i+2],d[i+5],d[i+8]);if(Math.abs(nz)>1e-7&&h<b[2]+.03)for(const j of nz>0?[0,3,6]:[0,6,3])p.push(d[i+j]-o0[0],d[i+j+1]-o0[1],b[2]-o0[2]+.012)}
      if(!p.length)continue;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));const m=new T.Mesh(g,new T.MeshBasicMaterial({color:r.farbe,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.userData.eigen=true;flaechen.add(m);
      if(schnitt===null||b[2]<schnitt&&b[2]>schnitt-3.2){const s=document.createElement('span'),n=document.createElement('b'),q=document.createElement('small');n.textContent=r.name;q.textContent=r.mass;s.append(n,q);s.hidden=true;schilder.append(s);etiketten.push({el:s,p:[(b[0]+b[3])/2-o0[0],(b[1]+b[4])/2-o0[1],b[2]-o0[2]+.1],breit:Math.min(b[3]-b[0],b[4]-b[1])})}
    }male();
  }
  function schneide(z){schnitt=z;messer.constant=z===null?1e9:z-o0[2];for(const x of haus.children)if(x.userData.innen)x.visible=z!==null&&!geister;male()}

  // ---------- Kamera ----------
  function fliege(z,jetzt=false){
    cancelAnimationFrame(flug);const a={x:blick.ziel.x,y:blick.ziel.y,z:blick.ziel.z,weit:blick.weit,dreh:blick.dreh,steil:blick.steil};let dd=((z.dreh??a.dreh)-a.dreh)%360;if(dd>180)dd-=360;if(dd<-180)dd+=360;const e={x:a.x,y:a.y,z:a.z,weit:a.weit,steil:a.steil,...z,dreh:a.dreh+dd},setze=t=>{const f=k=>a[k]+(e[k]-a[k])*t;blick.ziel.set(f('x'),f('y'),f('z'));blick.weit=f('weit');blick.dreh=f('dreh');blick.steil=f('steil');male()};
    if(jetzt||matchMedia('(prefers-reduced-motion: reduce)').matches){setze(1);return}const t0=performance.now(),geh=t=>{const q=Math.min(1,(t-t0)/320);setze(q<.5?2*q*q:1-2*(1-q)*(1-q));if(q<1&&!tot)flug=requestAnimationFrame(geh)};flug=requestAnimationFrame(geh);
  }
  const passe=(b,luft=1.15)=>{const r=Math.max(.8,Math.hypot(b[3]-b[0],b[4]-b[1],b[5]-b[2])/2),w=el.clientWidth/Math.max(1,el.clientHeight),f=kam.fov*RAD/2,q=Math.min(f,Math.atan(Math.tan(f)*w));return {x:(b[0]+b[3])/2-o0[0],y:(b[1]+b[4])/2-o0[1],z:(b[2]+b[5])/2-o0[2],weit:r/Math.sin(q)*luft}};
  const zuhause=(jetzt=false)=>{if(D)fliege({...passe(D.box,1.02),dreh:-150,steil:28},jetzt)};
  function hin(ids,jetzt=false){const l=ids.map(id=>D?.koerper.get(id)).filter(Boolean);if(!l.length)return;const b=l.reduce((a,x)=>[Math.min(a[0],x[0]),Math.min(a[1],x[1]),Math.min(a[2],x[2]),Math.max(a[3],x[3]),Math.max(a[4],x[4]),Math.max(a[5],x[5])]),z=passe(b,1.35);z.weit=Math.max(z.weit,6);fliege(z,jetzt)}
  const vonOben=()=>fliege({...(D?passe(D.box,.92):{}),dreh:180,steil:89.5});
  // Ein Geschoss: der Schnitt liegt fest, der Blick kommt schräg von oben
  const geschoss=(unten,oben)=>{if(!D)return;const b=[...D.box];b[2]=unten;b[5]=oben;fliege({...passe(b,1.04),steil:Math.max(blick.steil,58)})};

  // ---------- Was unter dem Zeiger liegt ----------
  function treffer(x,y){
    if(!D)return null;const q=leinwand.getBoundingClientRect(),p=new T.Vector3((x-q.left)/q.width*2-1,1-(y-q.top)/q.height*2,.5).unproject(kam),a=kam.position,r=p.sub(a).normalize(),A=[a.x+o0[0],a.y+o0[1],a.z+o0[2]],V=[r.x,r.y,r.z];let nah=Infinity,wer=null;
    for(const [id,x] of D.netze){
      if(!D.art(id)||D.art(id)==='Gelaende'||wann&&(wann.get(id)??sonst)>uhr.value)continue;const b=D.koerper.get(id);if(!b)continue;let t0=0,t1=nah;for(let i=0;i<3&&t0<=t1;i++){if(Math.abs(V[i])<1e-9){if(A[i]<b[i]||A[i]>b[i+3])t1=-1;continue}let u=(b[i]-.01-A[i])/V[i],v=(b[i+3]+.01-A[i])/V[i];if(u>v)[u,v]=[v,u];t0=Math.max(t0,u);t1=Math.min(t1,v)}if(t0>t1)continue;
      const d=x.d;for(let i=0;i<d.length;i+=9){const e1=[d[i+3]-d[i],d[i+4]-d[i+1],d[i+5]-d[i+2]],e2=[d[i+6]-d[i],d[i+7]-d[i+1],d[i+8]-d[i+2]],h=[V[1]*e2[2]-V[2]*e2[1],V[2]*e2[0]-V[0]*e2[2],V[0]*e2[1]-V[1]*e2[0]],det=e1[0]*h[0]+e1[1]*h[1]+e1[2]*h[2];if(Math.abs(det)<1e-12)continue;const f=1/det,s=[A[0]-d[i],A[1]-d[i+1],A[2]-d[i+2]],u=f*(s[0]*h[0]+s[1]*h[1]+s[2]*h[2]);if(u<0||u>1)continue;const g=[s[1]*e1[2]-s[2]*e1[1],s[2]*e1[0]-s[0]*e1[2],s[0]*e1[1]-s[1]*e1[0]],v=f*(V[0]*g[0]+V[1]*g[1]+V[2]*g[2]);if(v<0||u+v>1)continue;
        const t=f*(e2[0]*g[0]+e2[1]*g[1]+e2[2]*g[2]);if(t<=1e-4||t>=nah||schnitt!==null&&A[2]+V[2]*t>schnitt)continue;nah=t;wer=id}
    }
    return wer;
  }
  // ---------- Hand ----------
  const finger=new Map();let art='',weg=0,abstand=0,mitte=[0,0];
  const naeher=(f)=>{blick.weit=Math.max(1.2,Math.min(4000,blick.weit*f))},schiebe=(dx,dy)=>{const m=blick.weit*2*Math.tan(kam.fov/2*RAD)/el.clientHeight,r=new T.Vector3(),u=new T.Vector3();kam.matrix.extractBasis(r,u,new T.Vector3());blick.ziel.addScaledVector(r,-dx*m).addScaledVector(u,dy*m)};
  leinwand.addEventListener('pointerdown',e=>{cancelAnimationFrame(flug);leinwand.setPointerCapture(e.pointerId);finger.set(e.pointerId,[e.clientX,e.clientY]);if(finger.size===1){weg=0;art=e.button||e.shiftKey||e.ctrlKey?'schieben':'drehen'}else{art='zwei';weg=99;const [p,q]=[...finger.values()];abstand=Math.hypot(p[0]-q[0],p[1]-q[1]);mitte=[(p[0]+q[0])/2,(p[1]+q[1])/2]}});
  leinwand.addEventListener('pointermove',e=>{const v=finger.get(e.pointerId);if(!v)return;const dx=e.clientX-v[0],dy=e.clientY-v[1];finger.set(e.pointerId,[e.clientX,e.clientY]);weg+=Math.abs(dx)+Math.abs(dy);if(weg<4)return;
    if(art==='zwei'&&finger.size>1){const [p,q]=[...finger.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]),m=[(p[0]+q[0])/2,(p[1]+q[1])/2];if(d>10&&abstand>10)naeher(abstand/d);schiebe(m[0]-mitte[0],m[1]-mitte[1]);abstand=d;mitte=m}else if(art==='schieben')schiebe(dx,dy);else if(art==='drehen'){blick.dreh+=dx*.35;blick.steil=Math.max(-20,Math.min(89.5,blick.steil+dy*.3))}male()});
  const auf=e=>{const da=finger.delete(e.pointerId);if(!da||finger.size)return;if(weg<4&&e.type==='pointerup'&&!e.button){const id=treffer(e.clientX,e.clientY);o.gewaehlt?.(id)}art=''};leinwand.addEventListener('pointerup',auf);leinwand.addEventListener('pointercancel',auf);leinwand.addEventListener('contextmenu',e=>e.preventDefault());
  leinwand.addEventListener('wheel',e=>{e.preventDefault();cancelAnimationFrame(flug);naeher(Math.exp(Math.max(-60,Math.min(60,e.deltaY))*.004));male()},{passive:false});
  leinwand.addEventListener('dblclick',e=>{const id=treffer(e.clientX,e.clientY);if(id)hin([id])});
  leinwand.addEventListener('pointerover',()=>{if(!sucht){sucht=true;leinwand.classList.add('greifbar')}});
  leinwand.addEventListener('keydown',e=>{const k={ArrowLeft:()=>{blick.dreh-=8},ArrowRight:()=>{blick.dreh+=8},ArrowUp:()=>{blick.steil=Math.min(89.5,blick.steil+5)},ArrowDown:()=>{blick.steil=Math.max(-20,blick.steil-5)},'+':()=>naeher(.85),'-':()=>naeher(1.18),'0':()=>zuhause()}[e.key];if(k){e.preventDefault();k();male()}});
  leinwand.addEventListener('webglcontextlost',e=>{e.preventDefault();o.verloren?.()});
  // Der Blick als Kamera einer BCF-Datei
  const kamera=()=>{bild1();const r=new T.Vector3().subVectors(blick.ziel,kam.position).normalize(),u=new T.Vector3();kam.matrix.extractBasis(new T.Vector3(),u,new T.Vector3());return {punkt:[kam.position.x+o0[0],kam.position.y+o0[1],kam.position.z+o0[2]],richtung:[r.x,r.y,r.z],hoch:[u.x,u.y,u.z],winkel:kam.fov,weit:blick.weit}};
  // Ein Bild in fester Größe, gleich, wie groß die Seite gerade ist
  async function bild(b=960,h=640){
    const alt=R.getPixelRatio();R.setPixelRatio(1);R.setSize(b,h,false);kam.aspect=b/h;kam.updateProjectionMatrix();R.render(szene,kam);const p=await new Promise(ja=>leinwand.toBlob(ja,'image/png'));
    R.setPixelRatio(alt);leinwand.width=0;male();return p;
  }
  return Object.freeze({zeige,hervor,raeume,bauzeit,tag,schneide,hin,zuhause,vonOben,geschoss,kamera,bild,male,treffer,zustand:()=>({weit:blick.weit,dreh:blick.dreh,steil:blick.steil,schnitt,geister,farbig:farbig.children.length,flaechen:flaechen.children.length,haus:haus.children.length}),ende(){tot=true;cancelAnimationFrame(flug);beob.disconnect();leere(haus);leere(farbig);leere(flaechen);for(const m of uhren.values())m.dispose();R.dispose();leinwand.remove();schilder.remove()}});
}
root.TBA_MODELL_3D=Object.freeze({einrichten});
})(window);
