import {
 WebGLRenderer, Scene, Group, OrthographicCamera, Vector3, PMREMGenerator, Color,
 DirectionalLight, HemisphereLight, MeshPhysicalMaterial, Mesh, DoubleSide, PCFSoftShadowMap, NeutralToneMapping, SRGBColorSpace,
 BufferGeometry, Float32BufferAttribute
} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';

const forms=['tetrahedron','cube','octahedron','dodecahedron','icosahedron'];
const finish=['chalk','ceramic','stone','felt','enamel'];
const optics=['none','frame','round','opal','mono','sonne'], hats=['','beret','phones'];
const sizes=[1.43,1.19,1.34,1.38,1.31];
const heights=[.32,.11,.08,.08,.12];
const yaws=[0,0,0,0,0];
const standard={form:'cube',oberflaeche:'ceramic',brille:'frame',kopf:'',ring:false,clip:false};
function normal(s={}){return {form:forms.includes(s.form)?s.form:standard.form,oberflaeche:finish.includes(s.oberflaeche)?s.oberflaeche:standard.oberflaeche,brille:optics.includes(s.brille)?s.brille:standard.brille,kopf:hats.includes(s.kopf)?s.kopf:'',ring:s.ring===true,clip:s.clip===true};}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const loader=new GLTFLoader(), sources=new Map(), buckets=new Map();
const all=new Set();
let engine, unavailable=false, raf=0, last=0;
// Die ruhige Bewegung braucht keine 30 Bilder je Sekunde: sie verschiebt weniger als einen halben Bildpunkt je Bild.
const TAKT=50;
const obs=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(es=>{
 for(const e of es){const i=e.target.__tba3d;if(i){i.visible=e.isIntersecting;i.dirty=true;}}
 wake();
},{rootMargin:'12px'}):null;
// Wie dunkel geworfene Schatten sind (1 = ganz). Gari, 05.12.2026: der Schatten hinter Brille und Zubehör sei «muy
// fuerte/oscura», sichtbar, sobald sich der Avatar bewegt. Halb so dunkel; die Form bleibt lesbar.
const SCHATTEN=.45;
function light(scene,x,y,z,intensity,shade=false){
 const l=new DirectionalLight(0xfffdfa,intensity);l.position.set(x,y,z);
 if(shade){l.castShadow=true;l.shadow.mapSize.set(1024,1024);l.shadow.camera.left=-1.52;l.shadow.camera.right=1.52;l.shadow.camera.top=1.62;l.shadow.camera.bottom=-1.52;l.shadow.camera.near=.3;l.shadow.camera.far=11;l.shadow.bias=-.00015;l.shadow.normalBias=.015;l.shadow.radius=2;l.shadow.intensity=SCHATTEN;}
 scene.add(l);return l;
}
function makeEngine(){
 if(engine)return engine;if(unavailable)return null;
 try{
  const c=document.createElement('canvas'), gl=c.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'default',preserveDrawingBuffer:true});
  if(!gl){unavailable=true;return null;}
  const renderer=new WebGLRenderer({canvas:c,context:gl,alpha:true,antialias:true});
  renderer.setClearColor(0,0);renderer.outputColorSpace=SRGBColorSpace;renderer.toneMapping=NeutralToneMapping;renderer.toneMappingExposure=1;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=PCFSoftShadowMap;
  const scene=new Scene(), holder=new Group();scene.add(holder);
  scene.add(new HemisphereLight(0xfffefa,0xf5f6fa,1.12));
  const pmrem=new PMREMGenerator(renderer), env=new RoomEnvironment();
  const envrt=pmrem.fromScene(env,.12);scene.environment=envrt.texture;scene.environmentIntensity=.58;env.dispose();pmrem.dispose();
  light(scene,-3.6,4.1,4.75,2.7,true);light(scene,4,1.5,3.8,.89);light(scene,1,3.8,-3.7,1.7);
  const camera=new OrthographicCamera(-1,1,1,-1,.1,40);
  c.addEventListener('webglcontextlost',e=>{e.preventDefault();engine.lost=true;for(const i of all)i.fallback(true);});
  c.addEventListener('webglcontextrestored',()=>{engine.lost=false;for(const i of all)i.dirty=true;wake();});
  return engine={renderer,scene,holder,camera,lost:false,pixels:0};
 }catch(e){unavailable=true;console.warn('TBA Avatar 3D unavailable',e);return null;}
}
const rauschen=`
float tbaHash(vec3 v){ v=fract(v*.3183099+vec3(.11,.31,.74));v*=17.;return fract(v.x*v.y*v.z*(v.x+v.y+v.z));}
float tbaNoise(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
 return mix(mix(mix(tbaHash(i),tbaHash(i+vec3(1,0,0)),f.x),mix(tbaHash(i+vec3(0,1,0)),tbaHash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(tbaHash(i+vec3(0,0,1)),tbaHash(i+vec3(1,0,1)),f.x),mix(tbaHash(i+vec3(0,1,1)),tbaHash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
`;
const fragment=`
varying vec3 tbaLocal;
${rauschen}
uniform vec3 tbaFreq;
uniform float tbaRelief;
uniform float tbaGrain;
float tbaHeight(vec3 p){ return (tbaNoise(p*tbaFreq)+.34*tbaNoise(p*tbaFreq*2.08))/1.34; }
`;
function grain(m,freq,amount,grain){
 m.customProgramCacheKey=()=> 'tba-material-v1';
 m.onBeforeCompile=s=>{
  s.uniforms.tbaFreq={value:new Vector3(...freq)};s.uniforms.tbaRelief={value:amount};s.uniforms.tbaGrain={value:grain};
  s.vertexShader='varying vec3 tbaLocal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntbaLocal=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <color_pars_fragment>','#include <color_pars_fragment>\n'+fragment);
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat tbaH=tbaHeight(tbaLocal); diffuseColor.rgb *= 1.0-tbaGrain*(1.0-tbaH);');
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   vec3 tbaD0=dFdx(-vViewPosition),tbaD1=dFdy(-vViewPosition);
   vec3 tbaR1=cross(tbaD1,normal),tbaR2=cross(normal,tbaD0);
   float tbaDet=dot(tbaD0,tbaR1);
   if(abs(tbaDet)>1.e-9) normal=normalize(abs(tbaDet)*normal-sign(tbaDet)*(dFdx(tbaH)*tbaR1+dFdy(tbaH)*tbaR2)*tbaRelief);
  `);
 };
 return m;
}
const material=(color,roughness,props={})=>new MeshPhysicalMaterial({color:new Color(color),roughness,metalness:0,...props});
// Zwei schräge, weiche Glanzstreifen oben links auf jedem Sonnenglas (uv: -1…1 vom Glasmittelpunkt aus).
function glanzstreifen(m){
 m.customProgramCacheKey=()=> 'tba-sonnenglas-v1';
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 tbaUv;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntbaUv=uv;');
  s.fragmentShader='varying vec2 tbaUv;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   float tbaQ=(tbaUv.x-tbaUv.y)*.7071;
   float tbaS=(1.-smoothstep(.05,.11,abs(tbaQ+.62)))*.6+(1.-smoothstep(.02,.05,abs(tbaQ+.36)))*.4;
   totalEmissiveRadiance+=vec3(tbaS*smoothstep(.98,.7,length(tbaUv))*.5);`);
 };
 return m;
}
// Marmor (Gari, 05.12.2026: statt «Mineral porös» «un tipo de Mármol, blanco también»): weißer Stein, poliert, mit grauen
// Adern aus verwirbeltem Rauschen (eine breite, eine feine Schar) und leichten Wolken.
function marmor(m){
 m.customProgramCacheKey=()=> 'tba-marmor-v1';
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 tbaLocal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntbaLocal=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <color_pars_fragment>','#include <color_pars_fragment>\nvarying vec3 tbaLocal;\n'+rauschen);
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 tbaQ=tbaLocal*1.6;
   float tbaT=tbaNoise(tbaQ*2.)*.55+tbaNoise(tbaQ*4.3)*.27+tbaNoise(tbaQ*9.1)*.12+tbaNoise(tbaQ*19.)*.06;
   float tbaA=abs(sin((tbaQ.x*1.3+tbaQ.y*.9-tbaQ.z*.6)*2.6+tbaT*7.5));
   float tbaB=abs(sin((tbaQ.y*1.7-tbaQ.x*.45+tbaQ.z*1.1)*4.7+tbaT*11.));
   float tbaAder=clamp((1.-smoothstep(0.,.1,tbaA))*.85+(1.-smoothstep(0.,.045,tbaB))*.45,0.,1.);
   diffuseColor.rgb=mix(diffuseColor.rgb*(1.-tbaNoise(tbaQ*1.3)*.06),vec3(.3,.32,.35),tbaAder*.85);`);
 };
 return m;
}
const mats={
 chalk:grain(material(0xf8f8f4,.84),[42,42,42],.005,.047),
 ceramic:grain(material(0xfffefa,.39,{clearcoat:.13,clearcoatRoughness:.35}),[66,66,66],.0018,.018),
 stone:marmor(material(0xf7f7f5,.18,{clearcoat:.75,clearcoatRoughness:.07})),
 // Plüsch: samtig, fast weiß, Glanz an den Kanten; feines Gewebe statt groben Filzes.
 felt:grain(material(0xf4f2ec,1,{sheen:1,sheenColor:new Color(0xffffff),sheenRoughness:.5}),[90,90,90],.0025,.03),
 enamel:grain(material(0xfafcff,.21,{clearcoat:.57,clearcoatRoughness:.24}),[50,50,50],.0014,.020),
 black:material(0x171719,.49,{clearcoat:.08,specularIntensity:.27}),
 // Zubehör schwarz, Ring und Clip in Gold (Gari, 05.12.2026: «los accesorios ... quizá deberían ser negros. Y el arete Gold»;
 // der Clip ist Schmuck wie der Ring: schwarz läse er sich als Braue).
 frame:material(0x161618,.3,{clearcoat:.5,clearcoatRoughness:.16,specularIntensity:.6}),
 ring:material(0xe3c06a,.24,{metalness:1}),
 clip:material(0xe3c06a,.22,{metalness:1}),
 hat:grain(material(0x1d1d20,.9,{sheen:.7,sheenColor:new Color(0x6a6a70),sheenRoughness:.62}),[70,35,85],.0035,.05),
 lens:material(0xfafcfd,.25,{transparent:true,opacity:.145,depthWrite:false,side:DoubleSide}),
 // Sonnengläser: fast schwarz, spiegelnd wie lackiertes Glas.
 sonnenglas:glanzstreifen(material(0x060608,.05,{clearcoat:1,clearcoatRoughness:.02,specularIntensity:1})),
 // Kopfhörer ganz schwarz, mit Stil (Gari: «les falta estilo y además lo pondría todo negro»): Bügel Klavierlack, Muscheln
 // seidenmatt, Deckel glänzend, Gelenke dunkles Metall, Polster aus weichem Leder.
 phonesBand:material(0x0b0b0d,.14,{clearcoat:1,clearcoatRoughness:.05}),
 phonesSchale:material(0x111113,.42,{clearcoat:.3,clearcoatRoughness:.3}),
 phonesPlatte:material(0x0a0a0c,.18,{metalness:.5,clearcoat:1,clearcoatRoughness:.04}),
 phonesMetall:material(0x2a2a2f,.26,{metalness:1}),
 phonesPolster:material(0x161618,.6,{sheen:.55,sheenColor:new Color(0x3a3a3e),sheenRoughness:.5}),
};
// Augen und Zubehör im Durchsichtig-Durchgang (Deckkraft bleibt 1): so kommen sie nach den Plüschschalen, die sonst an
// schrägen Flächen über den Augen lägen (three.js zeichnet Durchsichtiges immer nach allem Deckenden).
for(const k of ['black','frame','ring','clip','hat','sonnenglas','phonesBand','phonesSchale','phonesPlatte','phonesMetall','phonesPolster'])mats[k].transparent=true;
function category(o,part){
 if(part.startsWith('eye'))return 'black';
 const n=o.material?.name||'';
 if(n.includes('Opalglas'))return 'lens';
 if(n.includes('Filz'))return 'hat';
 if(n.includes('Ring'))return 'ring';
 if(n.includes('Emaille'))return 'clip';
 return 'frame';
}
// Plüsch (Gari, 05.12.2026, dritter Anlauf: «El Filz lamentablemente no funciona … otro truco para que parezca
// peluche»). Am iPhone wurde das Fell der zweiten Fassung zu Rauschen: Haare von ein, zwei Bildpunkten flimmern, und die
// Form verschwand. Plüsch liest sich anders: ein samtig weicher Körper (geglättete Normalen, Glanz an den Kanten) und ein
// kurzer, weicher Flor, den man nur an der Silhouette sieht. Darum 16 kurze Schalen, deren Deckung mit dem Blickwinkel
// wächst: von vorn unsichtbar (dort bleibt die Form), am Rand dicht. Ohne Alpha zu Abdeckung (das zitterte am iPhone).
// Die Schalen werfen keine Schatten und werden vor Augen und Zubehör gezeichnet.
const SCHALEN=16,FLOR=.075,schalen=[];
function plueschSchalen(){
 if(schalen.length)return schalen;
 for(let i=0;i<SCHALEN;i++){
  const h=(i+1)/SCHALEN, m=new MeshPhysicalMaterial({color:0xfdfcf8,roughness:1,sheen:1,sheenColor:new Color(0xffffff),sheenRoughness:.55,transparent:true,depthWrite:false});
  m.customProgramCacheKey=()=> 'tba-pluesch-v1';
  m.onBeforeCompile=sh=>{
   sh.uniforms.tbaH={value:h};sh.uniforms.tbaLen={value:FLOR};
   sh.vertexShader='uniform float tbaH;\nuniform float tbaLen;\nvarying vec3 tbaP;\n'+sh.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\ntbaP=position;\ntransformed+=normalize(objectNormal)*tbaH*tbaLen;');
   sh.fragmentShader='uniform float tbaH;\nvarying vec3 tbaP;\n'+rauschen+sh.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
    float tbaF=tbaNoise(tbaP*150.)*.55+tbaNoise(tbaP*62.)*.3+tbaNoise(tbaP*23.)*.15;
    float tbaFaser=smoothstep(tbaH*.9-.08,tbaH*.9+.12,tbaF);
    diffuseColor.rgb*=mix(.82,1.02,tbaH);`)
    .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
    vec3 tbaV=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
    float tbaRand=1.-abs(dot(normal,tbaV));
    diffuseColor.a=tbaFaser*smoothstep(.05,.75,tbaRand)*(1.-tbaH*.55);
    if(diffuseColor.a<.01) discard;`);
  };
  schalen.push(m);
 }
 return schalen;
}
// Für Plüsch ein weicher Körper: gleiche Punkte zusammengelegt, Normalen gemittelt (Kanten wie gepolstert).
function glatt(geo){
 const g=geo.clone();for(const k of Object.keys(g.attributes))if(k!=='position')g.deleteAttribute(k);
 const m=mergeVertices(g,1e-4);m.computeVertexNormals();return m;
}
// Runde Brille (Gari, 05.12.2026: «para algunas formas aparecen circulares y para otras ovalados»). In Dots Modellen ist
// die Fassung nur am Ikosaeder kreisrund, an den anderen eine Ellipse (Breite zu Höhe bis 1,27). Jeder Punkt rückt auf den
// Kreis gleicher Fläche; sein Abstand zur Mittellinie (die Strichstärke) bleibt, die Normalen drehen mit.
function kreisrund(geo){
 const p=geo.attributes.position,n=geo.attributes.normal;geo.computeBoundingBox();
 const b=geo.boundingBox,cx=(b.min.x+b.max.x)/2,cy=(b.min.y+b.max.y)/2,a=(b.max.x-b.min.x)/2,c=(b.max.y-b.min.y)/2;
 let lo=Infinity,hi=-Infinity;
 for(let i=0;i<p.count;i++){const x=p.getX(i)-cx,y=p.getY(i)-cy;if(x>0&&Math.abs(y)<c*.08){lo=Math.min(lo,x);hi=Math.max(hi,x);}}
 const t=hi>lo?hi-lo:.04,A=a-t/2,B=c-t/2,R=Math.sqrt(a*c)-t/2;
 if(Math.abs(A-B)<1e-4)return;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)-cx,y=p.getY(i)-cy,w=Math.atan2(y,x),r=Math.hypot(x,y);
  const mitte=A*B/Math.hypot(B*Math.cos(w),A*Math.sin(w)),neu=R+(r-mitte);
  p.setXY(i,cx+neu*Math.cos(w),cy+neu*Math.sin(w));
  if(n){const d=w-Math.atan2(Math.sin(w)/(B*B),Math.cos(w)/(A*A)),cs=Math.cos(d),sn=Math.sin(d),nx=n.getX(i),ny=n.getY(i);n.setXY(i,nx*cs-ny*sn,nx*sn+ny*cs);}
 }
 p.needsUpdate=true;if(n)n.needsUpdate=true;geo.computeBoundingBox();geo.computeBoundingSphere();
}
// Sonnenbrille (Gari, 05.12.2026: «lentes oscuros como los de Dot»): die rechteckige Fassung mit dunklen, spiegelnden
// Gläsern. Jedes Glas folgt der Innenkante seiner Fassung (72 Winkelschritte), liegt in ihrer Ebene und reicht ein Stück
// unter den Rand, damit keine Fuge bleibt.
function glas(geo){
 const p=geo.attributes.position;geo.computeBoundingBox();
 const b=geo.boundingBox,cx=(b.min.x+b.max.x)/2,cy=(b.min.y+b.max.y)/2,N=72,innen=new Array(N).fill(Infinity),aussen=new Array(N).fill(0);
 let mx=0,my=0,mz=0,xx=0,yy=0,xy=0,xz=0,yz=0;const k=p.count;
 for(let i=0;i<k;i++){
  const x=p.getX(i)-cx,y=p.getY(i)-cy,z=p.getZ(i),r=Math.hypot(x,y),j=((Math.round(Math.atan2(y,x)/(2*Math.PI)*N)%N)+N)%N;
  mx+=x;my+=y;mz+=z;xx+=x*x;yy+=y*y;xy+=x*y;xz+=x*z;yz+=y*z;innen[j]=Math.min(innen[j],r);aussen[j]=Math.max(aussen[j],r);
 }
 mx/=k;my/=k;mz/=k;const Sxx=xx/k-mx*mx,Syy=yy/k-my*my,Sxy=xy/k-mx*my,Sxz=xz/k-mx*mz,Syz=yz/k-my*mz,det=Sxx*Syy-Sxy*Sxy||1e-9;
 const ga=(Sxz*Syy-Syz*Sxy)/det,gb=(Syz*Sxx-Sxz*Sxy)/det,gc=mz-ga*mx-gb*my,z=(x,y)=>ga*x+gb*y+gc;
 for(let j=0;j<N;j++)if(!isFinite(innen[j])){let v=1;while(!isFinite(innen[(j+v)%N])&&v<N)v++;innen[j]=innen[(j+v)%N];aussen[j]=aussen[(j+v)%N];}
 const staerke=[...aussen.map((v,j)=>v-innen[j])].sort((u,v)=>u-v)[N>>1];
 const pos=[0,0,z(0,0)].map((v,i)=>i===0?cx:i===1?cy:v),nn=new Array(3*(N+1)),idx=[];
 const len=Math.hypot(ga,gb,1),nx=-ga/len,ny=-gb/len,nz=1/len;
 for(let j=0;j<N;j++){
  const r=(innen[(j+N-1)%N]+innen[j]*2+innen[(j+1)%N])/4+staerke*.45,w=j/N*2*Math.PI,x=r*Math.cos(w),y=r*Math.sin(w);
  pos.push(cx+x,cy+y,z(x,y));idx.push(0,j+1,(j+1)%N+1);
 }
 for(let j=0;j<=N;j++){nn[3*j]=nx;nn[3*j+1]=ny;nn[3*j+2]=nz;}
 const rx=(b.max.x-b.min.x)/2,ry=(b.max.y-b.min.y)/2,uv=[];
 for(let j=0;j<=N;j++)uv.push((pos[3*j]-cx)/rx,(pos[3*j+1]-cy)/ry);
 const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setAttribute('normal',new Float32BufferAttribute(nn,3));g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.setIndex(idx);
 return g;
}
// Teile der Kopfhörer nach ihrer Rolle (aus dem Material im Blender-Modell): Gelenke, Polster, Deckel, Muscheln, Bügel.
const kopfhoerer=(o,art)=>art==='ring'?'phonesMetall':art==='hat'?'phonesPolster':art==='clip'?'phonesPlatte':o.scale.x<.5?'phonesSchale':'phonesBand';
function load(form,source){
 const u=source(form),key=form+'|'+u.length+'|'+u.slice(-32);
 if(!sources.has(key)){
  const promise=loader.loadAsync(u).then(g=>{
   const parts={};
   g.scene.traverse(o=>{if(o.name.startsWith('part_'))parts[o.name.slice(5)]=o;});
   for(const k of ['body','eye0','eye1','eye2','eye3','frame','round','opal','mono','beret','phones','ring','clip'])
    if(!parts[k])throw Error('Missing 3D module: '+form+' '+k);
   for(const [k,node] of Object.entries(parts))node.traverse(o=>{if(o.isMesh){
    const art=k==='body'?'body':category(o,k);
    o.userData.key=k==='phones'?kopfhoerer(o,art):art;o.material=mats[o.userData.key]||mats.ceramic;
    if(k==='phones'&&o.userData.key!=='phonesBand'&&o.userData.key!=='phonesMetall')o.scale.multiplyScalar(1.16);
   }});
   parts.round.traverse(o=>{if(o.isMesh&&o.geometry.attributes.position.count>300)kreisrund(o.geometry);});
   const sonne=parts.frame.clone(true);sonne.name='part_sonne';
   const ringe=[];sonne.traverse(o=>{if(o.isMesh&&o.geometry.attributes.position.count>300)ringe.push(o);});
   for(const o of ringe){const g=new Mesh(glas(o.geometry),mats.sonnenglas);g.userData.key='sonnenglas';o.add(g);}
   const mitte=new Vector3();for(const o of ringe){o.geometry.computeBoundingBox();mitte.add(o.geometry.boundingBox.getCenter(new Vector3()));}
   mitte.multiplyScalar(1/Math.max(1,ringe.length));const gross=form==='tetrahedron'?1.08:1.2;
   sonne.scale.setScalar(gross);sonne.position.copy(mitte).multiplyScalar(1-gross);
   parts.frame.parent.add(sonne);
   return {g:g.scene};
  });
  sources.set(key,promise);
  promise.catch(()=>sources.delete(key));
 }
 return sources.get(key);
}
function instance(proto,state){
 const model=proto.g.clone(true), parts={};
 model.traverse(o=>{if(o.name.startsWith('part_'))parts[o.name.slice(5)]=o;});
 let body;parts.body.traverse(o=>{if(o.isMesh)body=o;});body.material=mats[state.oberflaeche];
 const schalen=[];
 if(state.oberflaeche==='felt'){
  body.geometry=proto.weich??=glatt(body.geometry);
  plueschSchalen().forEach((m,k)=>{const sh=new Mesh(body.geometry,m);sh.frustumCulled=false;sh.userData.fell=true;sh.renderOrder=1+k/1000;body.add(sh);schalen.push(sh);});
 }
 model.traverse(o=>{if(o.isMesh){const weich=o.material===mats.lens||o.userData.fell===true;o.castShadow=!weich;o.receiveShadow=o.material!==mats.lens;if(o.material===mats.lens)o.renderOrder=3;else if(o.userData.key&&o.userData.key!=='body')o.renderOrder=2;}});
 return {model,parts,state,schalen};
}
// Ein Bild eines Modells in der Größe px (Gerätepixel). o: pose, yaw, pitch, neigung, hoehe; nurKoerper für Vorschaubilder.
function abbilden(e,cur,o){
 const {model,parts,state,schalen}=cur,f=forms.indexOf(state.form),scale=sizes[f];
 // Hinter Sonnengläsern keine Augen: am Würfel und Oktaeder ragten die hohen Augen oben und unten heraus.
 const active=o.nurKoerper?['body']:[state.brille,state.kopf,state.ring?'ring':'',state.clip?'clip':'',state.brille==='sonne'?'':'eye'+(o.pose||0),'body'];
 for(const [k,node] of Object.entries(parts))node.visible=active.includes(k);
 // Plüsch: etwa eine Schale je Bildpunkt Florhöhe (klein 6, groß 16); mehr sieht man nicht, es kostet nur.
 if(schalen?.length){const n=Math.max(6,Math.min(SCHALEN,Math.round(FLOR*o.px/(2*scale))));
  schalen.forEach((sh,k)=>{sh.visible=Math.floor((k+1)*n/SCHALEN)>Math.floor(k*n/SCHALEN);});}
 model.rotation.set(o.pitch||0,yaws[f]+(o.yaw||0),o.neigung||0,'YXZ');
 model.position.set(0,o.hoehe||0,0);
 if(e.pixels!==o.px){e.renderer.setSize(o.px,o.px,false);e.pixels=o.px;}
 e.camera.left=-scale;e.camera.right=scale;e.camera.top=scale;e.camera.bottom=-scale;
 e.camera.position.set(0,heights[f],5.8);e.camera.lookAt(0,heights[f],0);e.camera.updateProjectionMatrix();
 e.holder.clear();e.holder.add(model);
 try{e.renderer.render(e.scene,e.camera);}finally{e.holder.clear();}
}
// Vorschaubild ohne eigene Ansicht (Editor: jede Form, jede Oberfläche), als Bildadresse.
async function bild(next,px=96,opts={}){
 const e=makeEngine();if(!e||e.lost)return null;
 const state=normal(next);
 const p=await load(state.form,opts.source||((f)=>'./avatar/blanca-live/'+f+'.glb'));
 if(e.lost)return null;
 const cur=instance(p,state),c=document.createElement('canvas');c.width=c.height=px;
 abbilden(e,cur,{px,nurKoerper:opts.nurKoerper===true});
 c.getContext('2d').drawImage(e.renderer.domElement,0,0,px,px);
 return c.toDataURL('image/png');
}
function wake(){if(!raf&&!document.hidden)raf=requestAnimationFrame(frame);}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){for(const i of all)i.dirty=true;wake();}});
reduced.addEventListener?.('change',()=>{for(const i of all){i.dirty=true;i.t0=null;}wake();});
function frame(ms){
 raf=0;let again=false;
 if(document.hidden)return;
 for(const i of all){
  if(!i.root.isConnected){if(i.seen)i.destroy();continue;}
  i.seen=true;if(!i.visible||!i.current)continue;
  const motion=i.animated&&!reduced.matches&&!i.contextFailure;
  if(motion)again=true;
  if(i.dirty||(motion&&ms-last>=TAKT))i.draw(ms);
 }
 if(ms-last>=TAKT)last=ms;
 if(again)wake();
}
function create(root,opts={}){
 if(!makeEngine())return null;
 const canvas=document.createElement('canvas');canvas.className='tba-avatar-3d-canvas';canvas.setAttribute('aria-hidden','true');
 canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block;visibility:hidden;pointer-events:none;';
 if(getComputedStyle(root).position==='static')root.style.position='relative';
 root.appendChild(canvas);
 const ctx=canvas.getContext('2d',{alpha:true});if(!ctx){canvas.remove();return null;}
 const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(()=>{i.dirty=true;wake();}):null;
 let destroyed=false,version=0,drag=null;
 const i={root,canvas,current:null,state:null,dirty:true,visible:!obs,seen:false,animated:opts.animated!==false,
  interactive:opts.interactive===true,pose:0,t0:null,yaw:0,pitch:0,manual:false,
  fallback(show){
   canvas.style.visibility=show?'hidden':'visible';root.dataset.avatar3d=show?'fallback':'ready';
   for(const img of root.querySelectorAll(':scope > img'))img.style.visibility=show?'':'hidden';
   if(!show)root.classList.remove('is-fehlt');
  },
  async set(next){
   if(destroyed)return false;
   const state=normal(next), v=++version;
   if(i.state&&i.state.form!==state.form)i.reset();
   i.state=state;i.dirty=true;
   // Steht schon ein 3D-Bild, bleibt es, bis das neue fertig ist: beim Wechseln blitzen die alten Bilder nicht auf.
   if(!i.gezeigt){i.current=null;i.fallback(true);root.dataset.avatar3d='loading';}
   try{
    const p=await load(state.form,opts.source||((f)=>'./avatar/blanca-live/'+f+'.glb'));
    if(v!==version||destroyed)return false;
    i.current=instance(p,state);i.dirty=true;
    if(root.isConnected){i.seen=true;i.draw(performance.now());}wake();return true;
   }catch(e){if(v===version&&!destroyed){i.fallback(true);root.dataset.avatar3d='error';console.warn('TBA Avatar model kept its fallback',e);}return false;}
  },
  setPose(p){i.pose=Number.isInteger(p)&&p>=0&&p<=3?p:0;i.dirty=true;wake();},
  reset(){i.yaw=0;i.pitch=0;i.manual=false;i.dirty=true;wake();},
  turn(dy,dp=0){i.manual=true;i.yaw+=dy;i.pitch=Math.max(-.95,Math.min(.95,i.pitch+dp));i.dirty=true;wake();},
  draw(ms){
   const e=engine;if(!e||e.lost||!i.current||destroyed)return;
   const size=Math.round(Math.min(root.clientWidth,root.clientHeight));if(size<8)return;
   const px=Math.min(672,Math.max(32,Math.round(size*Math.min(3,window.devicePixelRatio||1))));
   if(canvas.width!==px||canvas.height!==px){canvas.width=canvas.height=px;}
   const animate=i.animated&&!reduced.matches&&!i.manual, t=(i.t0=T(i.t0,ms), (ms-i.t0)*.001);
   try{
    abbilden(e,i.current,{px,pose:i.pose,pitch:i.pitch,yaw:i.yaw+(animate?.05*Math.sin(t*.79):0),
     neigung:animate?.019*Math.sin(t*.73):0,hoehe:animate?.036*Math.sin(t*.89):0});
    ctx.clearRect(0,0,px,px);ctx.drawImage(e.renderer.domElement,0,0,px,px);i.gezeigt=true;i.fallback(false);i.dirty=false;
   }catch(err){i.contextFailure=true;i.dirty=false;i.fallback(true);console.warn('TBA Avatar frame unavailable',err);}
  },
  destroy(){
   if(destroyed)return;destroyed=true;version++;all.delete(i);ro?.disconnect();obs?.unobserve(root);
   listeners.forEach(([event,handler])=>root.removeEventListener(event,handler));i.fallback(true);canvas.remove();if(root.__tba3d===i)delete root.__tba3d;
  }
 };
 function T(x,y){return x===null?y:x;}
 const listeners=[];
 function on(e,h){root.addEventListener(e,h);listeners.push([e,h]);}
 if(i.interactive){
  root.style.touchAction='pan-y';
  on('pointerdown',e=>{if(e.button!==0&&e.pointerType!=='touch')return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};root.setPointerCapture?.(e.pointerId);});
  on('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;i.turn((e.clientX-drag.x)*.012,(e.clientY-drag.y)*.009);drag.x=e.clientX;drag.y=e.clientY;});
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])on(ev,e=>{if(drag?.id===e.pointerId)drag=null;});
 }
 root.__tba3d=i;obs?.observe(root);ro?.observe(root);all.add(i);
 return i;
}
globalThis.TBA_AVATAR_3D=Object.freeze({create,bild,normal,standard,forms});
