import {
 WebGLRenderer, Scene, Group, OrthographicCamera, Vector3, Matrix3, Box3, PMREMGenerator, Color,
 DirectionalLight, HemisphereLight, MeshStandardMaterial, MeshPhysicalMaterial, Mesh, BufferGeometry,
 Float32BufferAttribute, DoubleSide, PCFSoftShadowMap, NeutralToneMapping, SRGBColorSpace
} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const forms=['tetrahedron','cube','octahedron','dodecahedron','icosahedron'];
const finish=['chalk','ceramic','stone','felt','enamel'];
const optics=['none','frame','round','opal','mono'], hats=['','beret','phones'];
const sizes=[1.43,1.19,1.34,1.38,1.31];
const heights=[.32,.11,.08,.08,.12];
const yaws=[0,0,0,0,0];
const standard={form:'cube',oberflaeche:'ceramic',brille:'frame',kopf:'',ring:false,clip:false};
function normal(s={}){return {form:forms.includes(s.form)?s.form:standard.form,oberflaeche:finish.includes(s.oberflaeche)?s.oberflaeche:standard.oberflaeche,brille:optics.includes(s.brille)?s.brille:standard.brille,kopf:hats.includes(s.kopf)?s.kopf:'',ring:s.ring===true,clip:s.clip===true};}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const loader=new GLTFLoader(), sources=new Map(), buckets=new Map();
const all=new Set();
let engine, unavailable=false, raf=0, last=0;
const obs=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(es=>{
 for(const e of es){const i=e.target.__tba3d;if(i){i.visible=e.isIntersecting;i.dirty=true;}}
 wake();
},{rootMargin:'12px'}):null;
function light(scene,x,y,z,intensity,shade=false){
 const l=new DirectionalLight(0xfffdfa,intensity);l.position.set(x,y,z);
 if(shade){l.castShadow=true;l.shadow.mapSize.set(1024,1024);l.shadow.camera.left=-1.52;l.shadow.camera.right=1.52;l.shadow.camera.top=1.62;l.shadow.camera.bottom=-1.52;l.shadow.camera.near=.3;l.shadow.camera.far=11;l.shadow.bias=-.00015;l.shadow.normalBias=.015;l.shadow.radius=2;}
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
const mats={
 chalk:grain(material(0xf8f8f4,.84),[42,42,42],.005,.047),
 ceramic:grain(material(0xfffefa,.39,{clearcoat:.13,clearcoatRoughness:.35}),[66,66,66],.0018,.018),
 stone:grain(material(0xf9faf9,.68),[25,26,25],.021,.18),
 felt:grain(material(0xfdfcf7,.91,{sheen:.45,sheenColor:new Color(0xfffefa),sheenRoughness:.84}),[59,29,75],.007,.064),
 enamel:grain(material(0xfafcff,.21,{clearcoat:.57,clearcoatRoughness:.24}),[50,50,50],.0014,.020),
 black:material(0x171719,.49,{clearcoat:.08,specularIntensity:.27}),
 // Zubehör schwarz, Ring und Clip in Gold (Gari, 05.12.2026: «los accesorios ... quizá deberían ser negros. Y el arete Gold»;
 // der Clip ist Schmuck wie der Ring: schwarz läse er sich als Braue).
 frame:material(0x161618,.3,{clearcoat:.5,clearcoatRoughness:.16,specularIntensity:.6}),
 ring:material(0xe3c06a,.24,{metalness:1}),
 clip:material(0xe3c06a,.22,{metalness:1}),
 hat:grain(material(0x1d1d20,.9,{sheen:.7,sheenColor:new Color(0x6a6a70),sheenRoughness:.62}),[70,35,85],.0035,.05),
 lens:material(0xfafcfd,.25,{transparent:true,opacity:.145,depthWrite:false,side:DoubleSide}),
 fur:new MeshStandardMaterial({color:0xfdfcf8,roughness:.96,vertexColors:true,side:DoubleSide}),
};
function category(o,part){
 if(part.startsWith('eye'))return 'black';
 const n=o.material?.name||'';
 if(n.includes('Opalglas'))return 'lens';
 if(n.includes('Filz'))return 'hat';
 if(n.includes('Ring'))return 'ring';
 if(n.includes('Emaille'))return 'clip';
 return 'frame';
}
function fibers(body){
 const positions=[],colors=[];
 const v=body.geometry.getAttribute('position'),n=body.geometry.getAttribute('normal'),ix=body.geometry.index;
 if(!v||!n)return null;
 const a=new Vector3(),b=new Vector3(),c=new Vector3(),q=new Vector3(),r=new Vector3(),face=new Vector3();
 const tri=[],cum=[];let total=0;
 for(let j=0;j<(ix?.count??v.count);j+=3){
  const ia=ix?ix.getX(j):j,ib=ix?ix.getX(j+1):j+1,ic=ix?ix.getX(j+2):j+2;
  a.fromBufferAttribute(v,ia);b.fromBufferAttribute(v,ib);c.fromBufferAttribute(v,ic);
  const area=q.subVectors(b,a).cross(r.subVectors(c,a)).length();
  if(area>1e-10){total+=area;tri.push([ia,ib,ic]);cum.push(total);}
 }
 if(!total)return null;
 let seed=180773;const rng=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296;};
 const root=new Vector3(),nn=new Vector3(),t=new Vector3(),u=new Vector3(),lean=new Vector3();
 const one=new Vector3(),two=new Vector3(),tip=new Vector3(),side=new Vector3(),h0=new Vector3(),h1=new Vector3(),h2=new Vector3(),axis=new Vector3(.11,.82,.39);
 function add(p,k){positions.push(p.x,p.y,p.z);colors.push(k,k,k);}
 for(let j=0;j<8300;j++){
  const p=rng()*total;let lo=0,hi=cum.length-1;while(lo<hi){const md=(lo+hi)>>1;if(cum[md]<p)lo=md+1;else hi=md;}
  const [ia,ib,ic]=tri[lo];
  let x=rng(),y=rng();if(x+y>1){x=1-x;y=1-y;}
  const z=1-x-y;
  root.fromBufferAttribute(v,ia).multiplyScalar(z).addScaledVector(a.fromBufferAttribute(v,ib),x).addScaledVector(b.fromBufferAttribute(v,ic),y);
  nn.fromBufferAttribute(n,ia).multiplyScalar(z).addScaledVector(a.fromBufferAttribute(n,ib),x).addScaledVector(b.fromBufferAttribute(n,ic),y).normalize();
  t.crossVectors(nn,axis);if(t.lengthSq()<.01)t.crossVectors(nn,new Vector3(1,0,0));t.normalize();u.crossVectors(nn,t).normalize();
  const angle=rng()*Math.PI*2;lean.copy(t).multiplyScalar(Math.cos(angle)).addScaledVector(u,Math.sin(angle));
  const len=(.019+(j%8===0?.077:.056)*rng()**1.55)*(1+.12*Math.sin(29*root.x+19*root.y));
  const w=.00135+.0013*rng(), bend=.25+.7*rng(), bright=.86+.14*rng();
  h0.copy(root).addScaledVector(nn,-.003);
  h1.copy(root).addScaledVector(nn,len*.52).addScaledVector(lean,len*.28*bend);
  h2.copy(root).addScaledVector(nn,len).addScaledVector(lean,len*bend);
  for(const s of [t,u]){
   one.copy(h0).addScaledVector(s,w);two.copy(h0).addScaledVector(s,-w);
   q.copy(h1).addScaledVector(s,w*.62);r.copy(h1).addScaledVector(s,-w*.62);
   add(one,bright*.92);add(two,bright*.92);add(q,bright);add(two,bright*.92);add(r,bright);add(q,bright);
   add(q,bright);add(r,bright);add(h2,1);
  }
 }
 const geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute(positions,3));geo.setAttribute('color',new Float32BufferAttribute(colors,3));geo.computeVertexNormals();geo.computeBoundingSphere();return geo;
}
// Fell (Gari, 05.12.2026: «el Filz creo que podemos hacerlo más peludo»): Schalen um den Körper. Jede Schale ist der Körper,
// entlang der Normalen hinausgeschoben; ein Rauschen im Raum entscheidet, ob an einer Stelle ein Haar bis in diese Höhe
// reicht (Büschel und einzelne Haare). Innen dunkler, außen heller; die Spitzen hängen leicht nach unten. Die Schalen
// werfen keine Schatten, und die Haare stehen fest im Körper: beim Wiegen bewegen sie sich mit.
const SCHALEN=32,FELL=.18,schalen=[];
function fellSchalen(){
 if(schalen.length)return schalen;
 for(let i=0;i<SCHALEN;i++){
  // Ohne Tiefe zu schreiben und vor Augen und Zubehör gezeichnet: das Fell liegt um die Augen, nie über ihnen.
  const h=(i+1)/SCHALEN, m=new MeshStandardMaterial({color:0xfdfcf8,roughness:.94,side:DoubleSide,depthWrite:false});
  m.customProgramCacheKey=()=> 'tba-fell-v1';
  m.onBeforeCompile=sh=>{
   sh.uniforms.tbaH={value:h};sh.uniforms.tbaLen={value:FELL};
   sh.vertexShader='uniform float tbaH;\nuniform float tbaLen;\nvarying vec3 tbaP;\n'+sh.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\ntbaP=position;\ntransformed+=normalize(objectNormal)*tbaH*tbaLen;\ntransformed.y-=tbaH*tbaH*tbaLen*.18;');
   sh.fragmentShader='uniform float tbaH;\nvarying vec3 tbaP;\n'+rauschen+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float tbaHaar=tbaHash(floor(tbaP*170.));
    float tbaBusch=tbaNoise(tbaP*6.)*.5+tbaNoise(tbaP*17.)*.5;
    float tbaLaenge=tbaHaar*.55+tbaBusch*.62;
    if(tbaLaenge<tbaH) discard;
    diffuseColor.rgb*=mix(.6,1.04,pow(tbaH,.65));`);
  };
  schalen.push(m);
 }
 return schalen;
}
function load(form,source){
 const u=source(form),key=form+'|'+u.length+'|'+u.slice(-32);
 if(!sources.has(key)){
  const promise=loader.loadAsync(u).then(g=>{
   const parts={};
   g.scene.traverse(o=>{if(o.name.startsWith('part_'))parts[o.name.slice(5)]=o;});
   for(const k of ['body','eye0','eye1','eye2','eye3','frame','round','opal','mono','beret','phones','ring','clip'])
    if(!parts[k])throw Error('Missing 3D module: '+form+' '+k);
   for(const [k,node] of Object.entries(parts))node.traverse(o=>{if(o.isMesh){o.userData.key=k==='body'?'body':category(o,k);o.material=mats[o.userData.key]||mats.ceramic;}});
   return {g:g.scene,fur:null};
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
 if(state.oberflaeche==='felt'){
  proto.fur??=fibers(body);
  if(proto.fur){const fur=new Mesh(proto.fur,mats.fur);fur.frustumCulled=false;body.add(fur);}
  fellSchalen().forEach((m,k)=>{const sh=new Mesh(body.geometry,m);sh.frustumCulled=false;sh.userData.fell=true;sh.renderOrder=1+k/1000;body.add(sh);});
 }
 model.traverse(o=>{if(o.isMesh){const weich=o.material===mats.lens||o.material===mats.fur||o.userData.fell===true;o.castShadow=!weich;o.receiveShadow=o.material!==mats.lens&&o.material!==mats.fur;if(o.material===mats.lens)o.renderOrder=3;else if(o.userData.key&&o.userData.key!=='body')o.renderOrder=2;}});
 return {model,parts};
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
  if(i.dirty||(motion&&ms-last>=33))i.draw(ms);
 }
 if(ms-last>=33)last=ms;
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
   i.state=state;i.current=null;i.dirty=true;i.fallback(true);root.dataset.avatar3d='loading';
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
   if(e.pixels!==px){e.renderer.setSize(px,px,false);e.pixels=px;}
   const {model,parts}=i.current,f=forms.indexOf(i.state.form);
   const p=i.pose,active=[i.state.brille,i.state.kopf,i.state.ring?'ring':'',i.state.clip?'clip':'','eye'+p,'body'];
   for(const [k,node] of Object.entries(parts))node.visible=active.includes(k);
   const animate=i.animated&&!reduced.matches&&!i.manual, t=(i.t0=T(i.t0,ms), (ms-i.t0)*.001);
   const orbitY=yaws[f]+i.yaw+(animate?.05*Math.sin(t*.79):0);
   model.rotation.set(i.pitch,orbitY,animate?.019*Math.sin(t*.73):0,'YXZ');
   model.position.set(0,animate?.036*Math.sin(t*.89):0,0);
   const scale=sizes[f];
   e.camera.left=-scale;e.camera.right=scale;e.camera.top=scale;e.camera.bottom=-scale;
   e.camera.position.set(0,heights[f],5.8);e.camera.lookAt(0,heights[f],0);e.camera.updateProjectionMatrix();
   e.holder.clear();e.holder.add(model);
   try{e.renderer.render(e.scene,e.camera);ctx.clearRect(0,0,px,px);ctx.drawImage(e.renderer.domElement,0,0,px,px);i.fallback(false);i.dirty=false;}
   catch(err){i.contextFailure=true;i.dirty=false;i.fallback(true);console.warn('TBA Avatar frame unavailable',err);}
   e.holder.clear();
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
globalThis.TBA_AVATAR_3D=Object.freeze({create,normal,standard,forms});
