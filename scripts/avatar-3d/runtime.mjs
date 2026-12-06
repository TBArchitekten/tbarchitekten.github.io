import {
 WebGLRenderer, Scene, Group, OrthographicCamera, PerspectiveCamera, Vector3, PMREMGenerator, Color,
 DirectionalLight, HemisphereLight, MeshPhysicalMaterial, Mesh, DoubleSide, PCFSoftShadowMap, NeutralToneMapping, SRGBColorSpace,
 BufferGeometry, Float32BufferAttribute, SphereGeometry, ShaderMaterial, BackSide,
 Shape, Path, ExtrudeGeometry, ShapeGeometry, CircleGeometry, BoxGeometry, CylinderGeometry, MeshBasicMaterial, Box3,
 Sprite, SpriteMaterial, TextureLoader, DataTexture, RepeatWrapping, LinearFilter, LinearMipmapLinearFilter,
 CustomBlending, SrcAlphaFactor, OneMinusSrcAlphaFactor, OneFactor
} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

// Die Kugel (Gari, 05.12.2026: «me gustaría que hicieras la esfera») ist aus dem Ikosaeder abgeleitet: scripts/avatar-3d/kugel.py.
const forms=['tetrahedron','cube','octahedron','dodecahedron','icosahedron','sphere'];
// Filz und Pompón nur in 3D (Gari, 05.12.2026: «sí prueba el pompón. Prueba el Filz también, si no funciona lo quitamos»).
const finish=['chalk','ceramic','stone','felt','enamel','filz','pompon'];
// «Lennon» heißt seit 06.12.2026 «rundsonne» (Gari: «cambia el nombre de Lennon por otro»); dazu die Architektenbrille
// (runde, dicke schwarze Fassung wie die von Le Corbusier, Gari: «podemos agregar si quieres»).
const optics=['none','frame','round','opal','mono','sonne','pilot','rundsonne','retro','architekt'], hats=['','beret','phones'];
// Augenformen nur in 3D (Gari, 05.12.2026: «¿te animas a probar distintos tipos de ojos?»), nach den dots: Punkte (wie
// bisher), groß mit zwei Glanzpunkten, hoch, klein, müde (halb geschlossen).
// Seit 06.12.2026 dazu «wimpern» und «laessig» (Gari: «sí agrega los ojos que propones … y unos ojos como los que te
// pongo marcados», die «T T» der dots: gerades Lid, darunter die halbe Pupille).
const augenformen=['punkt','gross','hoch','klein','muede','wimpern','laessig'];
const AUGEN_MASS={gross:[1.3,1.3],hoch:[.86,1.42],klein:[.62,.62]};
// Hinter dunklen Gläsern keine Augen (am Würfel und Oktaeder ragten die hohen Augen oben und unten heraus).
const dunkel=new Set(['sonne','pilot','rundsonne']);
const sizes=[1.43,1.19,1.34,1.38,1.31,1.31];
const heights=[.32,.11,.08,.08,.12,.12];
const yaws=[0,0,0,0,0,0];
// Farben wie bei den dots (Gari, 05.12.2026: «Agrega los colores de Dots y después vemos si los ajustamos»): Weiß bleibt
// der Standard, dazu die neun Töne aus der Auswahl der dots (aus seinen Bildschirmfotos abgelesen). Unser Licht ist auf
// Weiß eingestellt und hellt Farben auf; die Grundfarbe ist darum so abgeglichen, dass die Vorderseite eines Würfels in
// Porzellan im Bild den Ton des Musters zeigt (scripts/avatar-3d/README.md). Kristall nimmt den Ton als Tönung des Glases.
const palette={weiss:null,rosa:'#e977a8',orchidee:'#cf70d6',violett:'#995ef6',blau:'#5177f6',himmel:'#4eaef8',tuerkis:'#54b8a0',limette:'#bbd746',gelb:'#f6cd57',koralle:'#ef876e'};
const grundfarbe={rosa:'#a74f76',orchidee:'#904996',violett:'#7923dd',blau:'#074ddd',himmel:'#0293e6',tuerkis:'#337f6e',limette:'#819628',gelb:'#ddb311',koralle:'#b8604a'};
// Standard für alle (Gari, 06.12.2026): «la esfera con Filz de color naranja», runde Brille und große Augen («Quería los
// ojos grandes como estándar»).
const standard={form:'sphere',oberflaeche:'filz',farbe:'koralle',brille:'round',kopf:'',ring:false,clip:false,augen:'gross'};
function normal(s={}){return {form:forms.includes(s.form)?s.form:standard.form,oberflaeche:finish.includes(s.oberflaeche)?s.oberflaeche:standard.oberflaeche,farbe:Object.hasOwn(palette,s.farbe)?s.farbe:'weiss',brille:optics.includes(s.brille)?s.brille:standard.brille,kopf:hats.includes(s.kopf)?s.kopf:'',ring:s.ring===true,clip:s.clip===true,augen:augenformen.includes(s.augen)?s.augen:'punkt'};}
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
// Stärke der Seitenlichter (siehe makeEngine).
const AUFHELLUNG=1.15;
// Perspektive statt Parallelprojektion, und ein kleiner Grundwinkel, damit Körper Tiefe zeigen (Ruhe: leicht gedreht).
// Kein fester Grundwinkel mehr (Gari, 05.12.2026: «siempre en un ángulo, como viendo siempre hacia el mismo lado»);
// die Ruhebewegung wandert zwischen links, vorn und rechts.
const PERSPEKTIVE=true,GRUNDWINKEL=0;
// Wie weit die Augen beim Blicken wandern (Modelleinheiten).
const BLICK_X=.034,BLICK_Y=.026;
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
  // Seitenlichter und ein Licht von unten (Gari, 05.12.2026: «detrás de los avatares aún se ve una sombra oscura,
  // quítala»): dreht sich der Körper, zeigten Seiten und Unterseite sich als dunkler Streifen hinter der Vorderseite.
  // Streiflicht trifft fast nur diese Flächen; die Vorderseite bleibt, wie sie war.
  light(scene,-6,.6,.9,AUFHELLUNG);light(scene,6,.6,.9,AUFHELLUNG);light(scene,0,-6,1.4,AUFHELLUNG*.8);
  // Leichte Perspektive (Brennweite wie ein langes Tele, 18°): Körper lesen sich als Volumen, ohne zu verzerren.
  const camera=PERSPEKTIVE?new PerspectiveCamera(18,1,.5,60):new OrthographicCamera(-1,1,1,-1,.1,40);
  // Kulisse nur für den Blick durch Glas: ein Studiohintergrund (oben hell, unten grau, zwei Lichtstreifen), den man im
  // Bild selbst nie sieht. Ohne ihn bricht der Kristall nur leeres Weiß und wirkt flach. three.js zeichnet das Glas mit
  // einem eigenen Zwischenbild (Render-Target); nur dort schreibt die Kulisse Farbe.
  const kulisse=new Mesh(new SphereGeometry(30,48,24),new ShaderMaterial({side:BackSide,depthWrite:false,
   vertexShader:'varying vec3 tbaR;void main(){tbaR=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec3 tbaR;void main(){float y=tbaR.y;vec3 c=mix(vec3(.5,.52,.56),vec3(.99,.99,1.),smoothstep(-.6,.3,y));'+
    'c+=vec3(.6)*exp(-pow((abs(tbaR.x)-.62)*7.,2.))*smoothstep(-.25,.5,y);gl_FragColor=vec4(c,1.);}'}));
  kulisse.frustumCulled=false;kulisse.renderOrder=-1;
  kulisse.onBeforeRender=r=>{kulisse.material.colorWrite=r.getRenderTarget()!==null;};
  scene.add(kulisse);
  c.addEventListener('webglcontextlost',e=>{e.preventDefault();engine.lost=true;for(const i of all)i.fallback(true);});
  c.addEventListener('webglcontextrestored',()=>{engine.lost=false;for(const i of all)i.dirty=true;wake();});
  return engine={renderer,scene,holder,camera,lost:false,pixels:0};
 }catch(e){unavailable=true;console.warn('TBA Avatar 3D unavailable',e);return null;}
}
const rauschen=`
// Verlauf wie unter einer großen Softbox oben links vorn: über jede Fläche ein paar Prozent, fest am Körper.
float tbaVerlauf(vec3 p){ return mix(.9,1.03,smoothstep(-.85,.85,dot(normalize(p+vec3(1e-4)),vec3(-.42,.62,.66)))); }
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
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat tbaH=tbaHeight(tbaLocal); diffuseColor.rgb *= (1.0-tbaGrain*(1.0-tbaH))*tbaVerlauf(tbaLocal);');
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
// Zwei schräge, weiche Glanzstreifen oben links auf Retro- und Klarglas (uv: -1…1 vom Glasmittelpunkt aus). Die
// Sonnengläser tragen keine mehr (Gari, 06.12.2026: «quita también las líneas de reflejo que pones en los Sonnenbrille»).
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
   diffuseColor.rgb=mix(diffuseColor.rgb*(1.-tbaNoise(tbaQ*1.3)*.06),vec3(.3,.32,.35),tbaAder*.85)*tbaVerlauf(tbaLocal);`);
 };
 return m;
}
// Filz: eine kachelbare Textur aus kurzen, gebogenen Fasern, mit Mipmaps. Die früheren Versuche (Fell, Plüsch) rechneten
// das Rauschen je Bildpunkt und flimmerten am iPhone; eine Textur mittelt sich bei kleinen Größen von selbst zu einem
// weichen Ton. Dreifach projiziert (ohne UV-Koordinaten in den Modellen), am Körper fest.
let faserTextur=null;
function fasern(){
 if(faserTextur)return faserTextur;
 const N=256,h=new Float32Array(N*N);let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
 for(let f=0;f<2600;f++){
  let x=rnd()*N,y=rnd()*N,a=rnd()*Math.PI*2;const len=5+rnd()*14,bieg=(rnd()-.5)*.25,st=.55+rnd()*.45;
  for(let t=0;t<len;t+=.7){
   const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi;
   for(const [dx,dy,w] of [[0,0,(1-fx)*(1-fy)],[1,0,fx*(1-fy)],[0,1,(1-fx)*fy],[1,1,fx*fy]]){
    const i=(((yi+dy)%N)+N)%N*N+(((xi+dx)%N)+N)%N;h[i]=Math.max(h[i],w*st*(1-t/len*.35));
   }
   x+=Math.cos(a)*.7;y+=Math.sin(a)*.7;a+=bieg;
  }
 }
 const d=new Uint8Array(N*N*4);
 for(let i=0;i<N*N;i++){d[i*4]=d[i*4+1]=d[i*4+2]=255;d[i*4+3]=Math.min(255,Math.round(h[i]*255));}
 faserTextur=new DataTexture(d,N,N);faserTextur.wrapS=faserTextur.wrapT=RepeatWrapping;faserTextur.anisotropy=4;
 faserTextur.magFilter=LinearFilter;faserTextur.minFilter=LinearMipmapLinearFilter;faserTextur.generateMipmaps=true;faserTextur.needsUpdate=true;
 return faserTextur;
}
const faserGlsl=`
uniform sampler2D tbaFaser;uniform float tbaFaserSkala;varying vec3 tbaLocal;varying vec3 tbaNormalLocal;
float tbaFaserH(){
 vec3 w=pow(abs(normalize(tbaNormalLocal)),vec3(4.));w/=(w.x+w.y+w.z);vec3 p=tbaLocal*tbaFaserSkala;
 return texture2D(tbaFaser,p.yz).a*w.x+texture2D(tbaFaser,p.xz+.37).a*w.y+texture2D(tbaFaser,p.xy+.71).a*w.z;
}`;
// Körper in Filz: ganz matt, Fasern als Helligkeit und Relief, ein weicher heller Rand (Sheen) wie bei Wollfilz.
// flor=true: die Schalen darüber (kurzer Flor), am Rand dichter als in der Mitte, damit die Kante weich wird.
function filz(flor){
 const m=material(0xffffff,.96,{sheen:flor?.35:.75,sheenRoughness:.5,sheenColor:new Color(0xf2f2f2),specularIntensity:.25,...(flor?{transparent:true,depthWrite:false}:{})});
 m.customProgramCacheKey=()=>flor?'tba-filz-flor-v1':'tba-filz-v1';
 m.onBeforeCompile=s=>{
  s.uniforms.tbaFaser={value:fasern()};s.uniforms.tbaFaserSkala={value:3.1};s.uniforms.tbaFlorLaenge={value:.034};
  s.vertexShader='varying vec3 tbaLocal;varying vec3 tbaNormalLocal;'+(flor?'attribute float tbaLevel;varying float tbaL;uniform float tbaFlorLaenge;':'')+'\n'+
   s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntbaLocal=position;tbaNormalLocal=normal;'+(flor?'tbaL=tbaLevel;transformed+=normal*tbaLevel*tbaFlorLaenge;':''));
  s.fragmentShader=s.fragmentShader.replace('#include <color_pars_fragment>','#include <color_pars_fragment>\n'+rauschen+faserGlsl+(flor?'varying float tbaL;':''));
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat tbaH=tbaFaserH();'+
   (flor?'float tbaA=smoothstep(tbaL-.1,tbaL+.06,tbaH);float tbaNdv=abs(dot(normalize(vNormal),normalize(vViewPosition)));'+
     'tbaA*=mix(.12,1.,smoothstep(.62,.96,1.-tbaNdv))*(1.-.5*tbaL);diffuseColor.a*=tbaA;diffuseColor.rgb*=mix(.8,1.02,tbaL)*tbaVerlauf(tbaLocal);'
    :'diffuseColor.rgb*=mix(.8,1.04,tbaH)*tbaVerlauf(tbaLocal);'));
  if(!flor)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   vec3 tbaD0=dFdx(-vViewPosition),tbaD1=dFdy(-vViewPosition);vec3 tbaR1=cross(tbaD1,normal),tbaR2=cross(normal,tbaD0);
   float tbaDet=dot(tbaD0,tbaR1);if(abs(tbaDet)>1.e-9)normal=normalize(abs(tbaDet)*normal-sign(tbaDet)*(dFdx(tbaH)*tbaR1+dFdy(tbaH)*tbaR2)*.006);`);
 };
 return m;
}
// Flor: die Fläche des Körpers sechsmal, jeweils ein Stück weiter außen (tbaLevel 1/6 … 1), in einem Zug gezeichnet.
const florGeos=new WeakMap();
function florGeometrie(g,n=6){
 if(florGeos.has(g))return florGeos.get(g);
 const pos=g.attributes.position,nor=g.attributes.normal,cnt=pos.count,P=new Float32Array(cnt*3*n),Q=new Float32Array(cnt*3*n),L=new Float32Array(cnt*n),I=[];
 // Gleiche Lage, gleiche Richtung: an harten Kanten rissen die Schalen sonst auf und zeichneten Linien.
 const summe=new Map(),schluessel=j=>[pos.getX(j),pos.getY(j),pos.getZ(j)].map(v=>Math.round(v*1e4)).join(',');
 for(let j=0;j<cnt;j++){const k=schluessel(j),v=summe.get(k)||[0,0,0];v[0]+=nor.getX(j);v[1]+=nor.getY(j);v[2]+=nor.getZ(j);summe.set(k,v);}
 const glatt=new Float32Array(cnt*3);
 for(let j=0;j<cnt;j++){const v=summe.get(schluessel(j)),l=Math.hypot(...v)||1;glatt[j*3]=v[0]/l;glatt[j*3+1]=v[1]/l;glatt[j*3+2]=v[2]/l;}
 for(let k=0;k<n;k++){
  for(let j=0;j<cnt;j++){const o=(k*cnt+j)*3;P[o]=pos.getX(j);P[o+1]=pos.getY(j);P[o+2]=pos.getZ(j);Q[o]=glatt[j*3];Q[o+1]=glatt[j*3+1];Q[o+2]=glatt[j*3+2];L[k*cnt+j]=(k+1)/n;}
  if(g.index)for(let j=0;j<g.index.count;j++)I.push(g.index.getX(j)+k*cnt);else for(let j=0;j<cnt;j++)I.push(j+k*cnt);
 }
 const geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute(P,3));geo.setAttribute('normal',new Float32BufferAttribute(Q,3));
 geo.setAttribute('tbaLevel',new Float32BufferAttribute(L,1));geo.setIndex(I);florGeos.set(g,geo);return geo;
}
// Pompón (nur die Kugel): das Fell aus Blender (Dots Rezept, 24 000 Fasern) als Bild, das immer zur Kamera schaut. Eine
// Kugel sieht von jeder Seite gleich aus, und das Licht steht zur Kamera fest; so gibt es Fell ohne Flimmern. Der Körper
// zeichnet nur Tiefe, damit Augen und Zubehör richtig davor oder dahinter liegen.
const POMPON_HALB=1.0666;
let pomponTex=null,pomponWarten=null;
function pomponLaden(url){
 if(!pomponWarten)pomponWarten=new Promise(fertig=>{
  pomponTex=new TextureLoader().load(url,t=>{for(const i of all)i.dirty=true;wake();fertig(t);},undefined,()=>fertig(null));
  pomponTex.colorSpace=SRGBColorSpace;
 });
 return pomponWarten;
}
const mats={
 chalk:grain(material(0xf8f8f4,.84),[42,42,42],.005,.047),
 ceramic:grain(material(0xfffefa,.39,{clearcoat:.13,clearcoatRoughness:.35}),[66,66,66],.0018,.018),
 stone:marmor(material(0xf7f7f5,.18,{clearcoat:.75,clearcoatRoughness:.07})),
 // Kristall (Gari, 05.12.2026, nach Filz, Fell und Plüsch: «cambiemos de material, ¿se puede un cristal?»): klares
 // Glas mit Brechung, Dispersion (Regenbogen an den Kanten) und einem Hauch Eisblau in der Tiefe; innen sieht man die
 // Rückseiten der Flächen. Auf durchsichtigem Grund nimmt three.js für das Durchscheinende ein halbtransparentes Weiß.
 felt:material(0xffffff,.03,{transmission:1,thickness:1.1,ior:1.52,dispersion:3.5,attenuationColor:new Color(0xe9f1fb),attenuationDistance:2.2,specularIntensity:1,clearcoat:1,clearcoatRoughness:.02,side:DoubleSide}),
 enamel:grain(material(0xfafcff,.21,{clearcoat:.57,clearcoatRoughness:.24}),[50,50,50],.0014,.020),
 filz:filz(false),filzFlor:filz(true),
 // Pompón: der Körper schreibt nur Tiefe; das Fell ist ein Bild (siehe oben).
 pompon:new MeshBasicMaterial({colorWrite:false}),
 black:material(0x171719,.49,{clearcoat:.08,specularIntensity:.27}),
 // Zubehör schwarz, Ring und Clip in Gold (Gari, 05.12.2026: «los accesorios ... quizá deberían ser negros. Y el arete Gold»;
 // der Clip ist Schmuck wie der Ring: schwarz läse er sich als Braue).
 frame:material(0x161618,.3,{clearcoat:.5,clearcoatRoughness:.16,specularIntensity:.6}),
 ring:material(0xe3c06a,.24,{metalness:1}),
 // Clip satiniert: eine flache Spange spiegelt sonst nur das Dunkle hinter der Kamera und wirkt oliv.
 clip:material(0xecc96f,.34,{metalness:.82}),
 // Glanzpunkt in den offenen Augen: unbeleuchtetes Weiß.
 glanzpunkt:new MeshBasicMaterial({color:0xffffff,toneMapped:false}),
 hat:grain(material(0x1d1d20,.9,{sheen:.7,sheenColor:new Color(0x6a6a70),sheenRoughness:.62}),[70,35,85],.0035,.05),
 lens:material(0xfafcfd,.25,{transparent:true,opacity:.145,depthWrite:false,side:DoubleSide}),
 // Sonnengläser: fast schwarz, spiegelnd wie lackiertes Glas.
 // Sonnengläser dunkelgrau wie bei der Wayfarer (Gari, 05.12.2026, mit Foto), spiegelnd wie Glas.
 sonnenglas:material(0x1a1c20,.05,{clearcoat:1,clearcoatRoughness:.02,specularIntensity:1}),
 niete:material(0xb9bcc2,.25,{metalness:1}),
 // Retro: Fassung aus bernsteinbraunem Acetat, Gläser bernsteinfarben getönt (die Augen bleiben sichtbar); Lennon: dünnes Metall.
 retro:material(0x7a4218,.3,{clearcoat:.6,clearcoatRoughness:.14}),
 retroglas:glanzstreifen(material(0xb4652a,.06,{transparent:true,opacity:.5,depthWrite:false,clearcoat:1,clearcoatRoughness:.03,side:DoubleSide})),
 draht:material(0x1c1c1f,.22,{metalness:.85}),
 klarglas:glanzstreifen(material(0xffffff,.05,{transparent:true,opacity:.16,depthWrite:false,clearcoat:1,clearcoatRoughness:.03,side:DoubleSide})),
 // Kopfhörer ganz schwarz, mit Stil (Gari: «les falta estilo y además lo pondría todo negro»): Bügel Klavierlack, Muscheln
 // seidenmatt, Deckel glänzend, Gelenke dunkles Metall, Polster aus weichem Leder.
 phonesBand:material(0x0b0b0d,.14,{clearcoat:1,clearcoatRoughness:.05}),
 phonesSchale:material(0x111113,.42,{clearcoat:.3,clearcoatRoughness:.3}),
 phonesPlatte:material(0x0a0a0c,.18,{metalness:.5,clearcoat:1,clearcoatRoughness:.04}),
 phonesMetall:material(0x2a2a2f,.26,{metalness:1}),
 phonesPolster:material(0x161618,.6,{sheen:.55,sheenColor:new Color(0x3a3a3e),sheenRoughness:.5}),
};
// Augen und Zubehör im Durchsichtig-Durchgang (Deckkraft bleibt 1). three.js bricht im Glas das Bild der deckenden
// Teile; Augen und Brille vor dem Kristall erschienen darin vielfach gespiegelt. Durchsichtiges kommt nicht in dieses Bild.
for(const k of ['black','frame','ring','clip','hat','sonnenglas','niete','glanzpunkt','retro','draht','phonesBand','phonesSchale','phonesPlatte','phonesMetall','phonesPolster'])mats[k].transparent=true;
// Weiß jeder Oberfläche, wie oben festgelegt: ein weißer Avatar setzt es zurück, bevor er gezeichnet wird.
const weiss=Object.fromEntries(finish.map(k=>[k,{farbe:mats[k].color.clone(),glas:mats[k].attenuationColor?.clone(),weite:mats[k].attenuationDistance}]));
// Farbe je Avatar. Die Materialien teilen sich alle Avatare (eine Zeichnung zeigt immer nur einen); darum setzt jeder Körper
// seine Farbe unmittelbar vor dem Zeichnen. Kristall: der Ton färbt das Glas in der Tiefe.
function faerben(body,state){
 const m=body.material,w=weiss[state.oberflaeche],hex=grundfarbe[state.farbe];
 const farbe=hex?new Color(hex):w.farbe,glas=hex?new Color(palette[state.farbe]):w.glas,weite=hex?1.25:w.weite;
 body.onBeforeRender=()=>{if(m.attenuationColor&&m.transmission>0){m.attenuationColor.copy(glas);m.attenuationDistance=weite;}else m.color.copy(farbe);};
}
function category(o,part){
 if(part.startsWith('eye'))return 'black';
 const n=o.material?.name||'';
 if(n.includes('Opalglas'))return 'lens';
 if(n.includes('Filz'))return 'hat';
 if(n.includes('Ring'))return 'ring';
 if(n.includes('Emaille'))return 'clip';
 return 'frame';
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
// Punkte eines Teils im Raum des Teils (die Augen haben eigene Knotenlagen, darum mit den Matrizen der Netze).
function punkteVon(teil){
 const pts=[],v=new Vector3();teil.updateMatrixWorld(true);const inv=teil.matrixWorld.clone().invert();
 teil.traverse(o=>{if(o.isMesh){const m=inv.clone().multiply(o.matrixWorld),p=o.geometry.attributes.position;
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m);pts.push([v.x,v.y,v.z]);}}});
 return pts;
}
// Sonnenbrille als Wayfarer (Gari, 05.12.2026: «lentes oscuros como los de Dot», dann «tipo wayfarer de verdad … hazlo
// tú»): je Glas eine Fassung mit kräftigem Oberrand, Gläser oben breiter und außen hochgezogen, ein Steg oben, kurze
// Bügel. Maße aus den beiden Ringen der rechteckigen Fassung jeder Form; Gläser fast schwarz mit Glanzstreifen.
// Sonnenbrille im Stil der klassischen Wayfarer (Gari, 05.12.2026, mit Foto: «hazlos de nuevo pero al estilo Ray-Ban»):
// trapezförmige Gläser (oben breit und fast gerade, außen schräg nach innen, unten rund), eine kräftige Fassung aus
// mattschwarzem Acetat, oben am dicksten, die äußeren oberen Ecken als Flügel mit je zwei kleinen Nieten, oben ein
// durchgehender Steg, kurze Bügel; Gläser dunkelgrau. Maße aus der rechteckigen Fassung jeder Form; keine Marke.
function wayfarer(ringe,gross){
 const g=new Group();g.name='part_sonne';
 const [l,r]=ringe.map(o=>{o.geometry.computeBoundingBox();return o.geometry.boundingBox.clone();}).sort((u,v)=>u.min.x-v.min.x);
 const cy=(l.min.y+l.max.y+r.min.y+r.max.y)/4,zv=Math.max(l.max.z,r.max.z)-.012,mx=(l.max.x+r.min.x)/2;
 const lc=(l.min.x+l.max.x)/2,rc=(r.min.x+r.max.x)/2;
 // Glasbreite W, Höhe H; zwischen den Fassungen bleibt unter dem Steg ein schmaler Nasenausschnitt.
 const W=Math.min((r.max.x-r.min.x)*1.12,(rc-lc)/1.24),H=W*.74;
 const L=(x,y)=>[lc-x*W,cy+y*H],R=(x,y)=>[rc+x*W,cy+y*H];
 // Eine Fassung für beide Gläser (oben durchgehend, ohne Naht am Steg): Flügel links, Oberkante, Flügel rechts, außen schräg
 // hinunter, unten rund, innen hinauf bis unter den Steg, der Nasenausschnitt, und auf der linken Seite zurück.
 const aussen=[L(.66,.8),L(0,.74),[mx,cy+.73*H],R(0,.74),R(.66,.8),R(.68,.52),R(.58,.1),R(.44,-.48),R(.02,-.64),R(-.42,-.54),R(-.58,-.06),R(-.58,.26),
  [mx,cy+.36*H],L(-.58,.26),L(-.58,-.06),L(-.42,-.54),L(.02,-.64),L(.44,-.48),L(.58,.1),L(.68,.52)];
 // Glas etwas größer als die Kontrollpunkte (die Rundung zieht es nach innen), damit die Fassung unten nicht zu breit wirkt.
 const glas=[[-.52,.52],[0,.54],[.55,.58],[.52,.08],[.39,-.44],[.02,-.57],[-.37,-.46],[-.5,-.02]];
 const rund=(p,Klasse=Shape)=>{
  const mitte=(u,v)=>[(u[0]+v[0])/2,(u[1]+v[1])/2],sh=new Klasse();sh.moveTo(...mitte(p[p.length-1],p[0]));
  for(let i=0;i<p.length;i++){const n=mitte(p[i],p[(i+1)%p.length]);sh.quadraticCurveTo(p[i][0],p[i][1],n[0],n[1]);}
  return sh;
 };
 const glasPunkte=(k,cx)=>glas.map(([x,y])=>[cx+k*x*W,cy+y*H]);
 const front=rund(aussen);
 for(const [k,cx] of [[-1,lc],[1,rc]])front.holes.push(rund(glasPunkte(k,cx),Path));
 const tiefe={depth:.05,bevelEnabled:true,bevelThickness:.014,bevelSize:.01,bevelSegments:3,curveSegments:12};
 const f=new Mesh(new ExtrudeGeometry(front,tiefe),mats.frame);f.position.z=zv;f.userData.key='frame';g.add(f);
 for(const [k,cx] of [[-1,lc],[1,rc]]){
  // Glas in eigenen Koordinaten (uv -1…1 vom Glasmittelpunkt) für die Glanzstreifen.
  const gl=new ShapeGeometry(rund(glas.map(([x,y])=>[k*x*W,y*H])),24),pos=gl.attributes.position,uv=[];
  for(let i=0;i<pos.count;i++)uv.push(pos.getX(i)/(W*.5)*k,pos.getY(i)/(H*.5));
  gl.setAttribute('uv',new Float32BufferAttribute(uv,2));
  const scheibe=new Mesh(gl,mats.sonnenglas);scheibe.position.set(cx,cy,zv+.03);scheibe.userData.key='sonnenglas';g.add(scheibe);
  // Zwei Nieten auf jedem Flügel.
  for(const dx of [.5,.59]){
   const n=new Mesh(new CylinderGeometry(.011,.011,.008,14),mats.niete);n.rotation.x=Math.PI/2;
   n.position.set(cx+k*dx*W,cy+.64*H,zv+.05+.014+.003);n.userData.key='frame';g.add(n);
  }
  const buegel=new Mesh(new BoxGeometry(.03,.06,.32),mats.frame);buegel.position.set(cx+k*.62*W,cy+.62*H,zv-.15);buegel.userData.key='frame';g.add(buegel);
 }
 g.scale.setScalar(gross);g.position.set(mx*(1-gross),cy*(1-gross),zv*(1-gross));
 return g;
}
// Weitere Brillen nur in 3D (Gari, 05.12.2026: «¿te animas a probar distintos tipos … de lentes?»), nach den dots: Pilot
// (ein Steg oben über beide Gläser, Gläser oben gerade und unten rund, dunkel), Lennon (runde dunkle Gläser in dünnem
// Metall), Retro (runde Fassung aus Acetat, Gläser bernsteinfarben, Augen sichtbar). Maße wie bei der Wayfarer.
function brille3d(art,ringe,gross){
 const g=new Group();g.name='part_'+art;
 const [l,r]=ringe.map(o=>{o.geometry.computeBoundingBox();return o.geometry.boundingBox.clone();}).sort((u,v)=>u.min.x-v.min.x);
 const cy=(l.min.y+l.max.y+r.min.y+r.max.y)/4,zv=Math.max(l.max.z,r.max.z)-.012,mx=(l.max.x+r.min.x)/2;
 const lc=(l.min.x+l.max.x)/2,rc=(r.min.x+r.max.x)/2,W=Math.min((r.max.x-r.min.x)*1.12,(rc-lc)/1.24),H=W*.74;
 const rund=(p,Klasse=Shape)=>{const mitte=(u,v)=>[(u[0]+v[0])/2,(u[1]+v[1])/2],sh=new Klasse();sh.moveTo(...mitte(p[p.length-1],p[0]));
  for(let i=0;i<p.length;i++){const n=mitte(p[i],p[(i+1)%p.length]);sh.quadraticCurveTo(p[i][0],p[i][1],n[0],n[1]);}return sh;};
 const scheibe=(shape,mat,cx,breite,hoehe,k,z)=>{const gl=new ShapeGeometry(shape,32),pos=gl.attributes.position,uv=[],klar=mat===mats.retroglas||mat===mats.klarglas;
  for(let i=0;i<pos.count;i++)uv.push(pos.getX(i)/(breite*.5)*k,pos.getY(i)/(hoehe*.5));gl.setAttribute('uv',new Float32BufferAttribute(uv,2));
  const m=new Mesh(gl,mat);m.position.set(cx,cy,z);m.userData.key=klar?'lens':'sonnenglas';if(klar)m.renderOrder=3;g.add(m);};
 const extrudiert=(shape,mat,z,tiefe=.04)=>{const m=new Mesh(new ExtrudeGeometry(shape,{depth:tiefe,bevelEnabled:true,bevelThickness:.01,bevelSize:.007,bevelSegments:3,curveSegments:24}),mat);
  m.position.z=z;m.userData.key='frame';g.add(m);return m;};
 const buegel=(cx,k,y,mat,dicke)=>{const b=new Mesh(new BoxGeometry(dicke,dicke*1.6,.3),mat);b.position.set(cx+k*.58*W,y,zv-.15);b.userData.key='frame';g.add(b);};
 if(art==='pilot'){
  const glas=[[-.56,.4],[0,.42],[.62,.4],[.62,0],[.44,-.42],[0,-.54],[-.42,-.42],[-.56,-.02]];
  for(const [k,cx] of [[-1,lc],[1,rc]])scheibe(rund(glas.map(([x,y])=>[k*x*W,y*H])),mats.sonnenglas,cx,W,H,k,zv+.02);
  // Steg: ein Balken mit runden Enden über beiden Gläsern, dazu die Bügel.
  const x0=lc-.66*W,x1=rc+.66*W,y0=cy+.3*H,y1=cy+.5*H,rr=(y1-y0)/2,steg=new Shape();
  steg.moveTo(x0+rr,y0);steg.lineTo(x1-rr,y0);steg.absarc(x1-rr,y0+rr,rr,-Math.PI/2,Math.PI/2,false);steg.lineTo(x0+rr,y1);steg.absarc(x0+rr,y0+rr,rr,Math.PI/2,Math.PI*1.5,false);
  extrudiert(steg,mats.frame,zv+.01,.035);
  for(const [k,cx] of [[-1,lc],[1,rc]])buegel(cx,k,cy+.4*H,mats.frame,.03);
 }else{
  // Runde Gläser: so groß, dass die Augen darin Platz haben, mit einem Steg zwischen den Fassungen.
  const dick=art==='retro'||art==='architekt',rr=Math.min(W*.5,(rc-lc)*.43),rand=art==='architekt'?rr*.26:art==='retro'?rr*.2:rr*.07,
   mat=art==='retro'?mats.retro:art==='architekt'?mats.frame:mats.draht,glas=art==='retro'?mats.retroglas:art==='architekt'?mats.klarglas:mats.sonnenglas;
  for(const [k,cx] of [[-1,lc],[1,rc]]){
   const ring=new Shape();ring.absarc(cx,cy,rr+rand,0,Math.PI*2,false);const loch=new Path();loch.absarc(cx,cy,rr,0,Math.PI*2,true);ring.holes.push(loch);
   extrudiert(ring,mat,zv,dick?.05:.02);
   const kreis=new Shape();kreis.absarc(0,0,rr+rand*.3,0,Math.PI*2,false);
   scheibe(kreis,glas,cx,2*rr,2*rr,k,zv+(dick?.025:.012));
   buegel(cx,k,cy+.25*rr,mat,dick?.03:.016);
  }
  const brueckeY=cy+rr*.35,spalt=(rc-rr-rand)-(lc+rr+rand)+.02,bruecke=new Mesh(new BoxGeometry(Math.max(spalt,.02),dick?.04:.016,dick?.04:.016),mat);
  bruecke.position.set(mx,brueckeY,zv+.02);bruecke.userData.key='frame';g.add(bruecke);
 }
 g.scale.setScalar(gross);g.position.set(mx*(1-gross),cy*(1-gross),zv*(1-gross));
 return g;
}
// Bügel: lang in der Tiefe, schmal in der Breite (an den GLB-Brillen wie an den eigenen).
const buegelTeil=o=>{let p=o.parent;while(p&&!/^part_(frame|round|opal|mono|sonne|pilot|rundsonne|retro|architekt)$/.test(p.name||''))p=p.parent;
 if(!p)return false;if(o.userData.buegel===undefined){const b=new Box3().setFromObject(o);o.userData.buegel=b.max.z-b.min.z>.15&&b.max.x-b.min.x<.1;}return o.userData.buegel;};
// Augenformen: jede Seite um ihre eigene Mitte gestreckt (Augen, Glanzpunkte), «groß» bekommt einen zweiten, kleinen
// Glanzpunkt. Die Augen sind Kugeln mit eigener Lage und Größe; so bleiben Blinzeln und Blick, wie sie sind.
function augenForm(parts,art){
 if(art==='wimpern'||art==='laessig'){augenZeichen(parts,art);return;}
 const mass=AUGEN_MASS[art];if(!mass)return;
 // Mitte jedes Teils im Raum des Augen-Teils (die Kugel hat ihre Lage in der Geometrie, die anderen Formen im Knoten).
 const zentrum=o=>{if(!o.geometry)return null;o.updateMatrix();o.geometry.computeBoundingBox();const b=o.geometry.boundingBox.clone().applyMatrix4(o.matrix);
  return {x:(b.min.x+b.max.x)/2,y:(b.min.y+b.max.y)/2,w:b.max.x-b.min.x,h:b.max.y-b.min.y};};
 const mitten={};
 for(const o of parts.eye0.children){if(o.userData.key==='glanzpunkt')continue;const c=zentrum(o);if(c)mitten[c.x<0?-1:1]=c;}
 for(const k of ['eye0','eye1','eye2']){
  for(const o of [...parts[k].children]){
   const z=zentrum(o),c=z&&mitten[z.x<0?-1:1];if(!c)continue;
   o.position.x=c.x+(o.position.x-c.x)*mass[0];o.position.y=c.y+(o.position.y-c.y)*mass[1];o.scale.x*=mass[0];o.scale.y*=mass[1];
   if(art==='gross'&&k==='eye0'&&o.userData.key==='glanzpunkt'){
    const zweiter=o.clone();zweiter.scale.multiplyScalar(.5);zweiter.position.x=c.x+c.w*mass[0]*.2;zweiter.position.y=c.y-c.h*mass[1]*.2;parts.eye0.add(zweiter);
   }
  }
 }
}
// Wimpern: drei kurze Striche oben außen an jedem offenen Auge. Lässig («T T» der dots): ein gerades Lid und darunter die
// halbe Pupille; Blinzeln und Freude bleiben die gewohnten.
function augenZeichen(parts,art){
 for(const o of [...parts.eye0.children]){
  if(o.userData.key==='glanzpunkt'||!o.geometry)continue;
  o.updateMatrix();o.geometry.computeBoundingBox();const b=o.geometry.boundingBox.clone().applyMatrix4(o.matrix);
  const cx=(b.min.x+b.max.x)/2,cy=(b.min.y+b.max.y)/2,w=b.max.x-b.min.x,h=b.max.y-b.min.y,z=b.max.z+.004,aussen=cx<0?-1:1,mat=o.material;
  if(art==='wimpern'){
   for(const [i,winkel] of [[0,.35],[1,.75],[2,1.15]]){
    const strich=new Mesh(new BoxGeometry(w*.11,h*.36,.012),mat);
    const a=Math.PI/2-winkel*aussen*.62-(aussen<0?0:0);strich.rotation.z=aussen*(-.35-i*.32);
    strich.position.set(cx+aussen*(w*.32+i*w*.12),cy+h*(.44-i*.09),z);strich.userData.key='eye';parts.eye0.add(strich);
   }
  }else{
   o.visible=false;
   const lid=new Shape(),bw=w*.88,bh=h*.17,y0=cy+h*.12;
   lid.moveTo(cx-bw+bh,y0);lid.lineTo(cx+bw-bh,y0);lid.absarc(cx+bw-bh,y0+bh,bh,-Math.PI/2,Math.PI/2,false);lid.lineTo(cx-bw+bh,y0+2*bh);lid.absarc(cx-bw+bh,y0+bh,bh,Math.PI/2,Math.PI*1.5,false);
   const halb=new Shape();halb.absellipse(cx,y0,w*.5,h*.5,Math.PI,Math.PI*2,false);
   for(const sh of [lid,halb]){const m=new Mesh(new ShapeGeometry(sh,24),mat);m.position.z=z;m.userData.key='eye';parts.eye0.add(m);}
  }
 }
 if(art==='laessig')for(const o of parts.eye0.children)if(o.userData.key==='glanzpunkt')o.visible=false;
}
// Clip neu (Gari: «otro clip, en dorado parece una aureola»): statt des offenen Rings eine Klick-Spange aus Gold,
// verjüngt und mit Ausschnitt (so liest sie sich als Spange und nicht als Braue), in Lage und Richtung von Dots Clip,
// etwas steiler gestellt.
function kapsel(L,r1,r2,Art=Shape){
 const k=new Art();k.moveTo(-L/2+r1,-r1);k.lineTo(L/2-r2,-r2);k.absarc(L/2-r2,0,r2,-Math.PI/2,Math.PI/2,false);
 k.lineTo(-L/2+r1,r1);k.absarc(-L/2+r1,0,r1,Math.PI/2,Math.PI*1.5,false);return k;
}
function spange(teil){
 const pts=punkteVon(teil);let mx=0,my=0,zmax=-Infinity;
 for(const [x,y,z] of pts){mx+=x;my+=y;zmax=Math.max(zmax,z);}mx/=pts.length;my/=pts.length;
 let sxx=0,syy=0,sxy=0;for(const [x,y] of pts){sxx+=(x-mx)**2;syy+=(y-my)**2;sxy+=(x-mx)*(y-my);}
 const w=.5*Math.atan2(2*sxy,sxx-syy),c=Math.cos(w),s=Math.sin(w);
 let lo=Infinity,hi=-Infinity,qlo=Infinity,qhi=-Infinity;
 for(const [x,y] of pts){const u=(x-mx)*c+(y-my)*s,v=-(x-mx)*s+(y-my)*c;lo=Math.min(lo,u);hi=Math.max(hi,u);qlo=Math.min(qlo,v);qhi=Math.max(qhi,v);}
 const L=(hi-lo)*.94,B=Math.min(.11,(qhi-qlo)*.8),r1=B*.5,r2=B*.3,t=B*.2,sh=kapsel(L,r1,r2);
 sh.holes.push(kapsel(L-2*t-B*.35,r1-t,Math.max(.006,r2-t),Path));
 const geo=new ExtrudeGeometry(sh,{depth:.022,bevelEnabled:true,bevelThickness:.012,bevelSize:.009,bevelSegments:4,curveSegments:18});
 const m=new Mesh(geo,mats.clip),mitte=(lo+hi)/2;
 m.position.set(mx+mitte*c,my+mitte*s,zmax-.024);m.rotation.z=w+.28*Math.sign(w||1);m.userData.key='clip';
 return m;
}
// Glanzpunkte in den offenen Augen (wie bei den dots): je Auge ein kleiner heller Punkt oben links; er wandert mit dem
// Blick und verschwindet beim Blinzeln (er hängt nur an der offenen Augenstellung).
function glanzpunkte(teil){
 const pts=punkteVon(teil);
 for(const seite of [-1,1]){
  const q=pts.filter(([x])=>x*seite>0);if(q.length<3)continue;
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,z1=-Infinity;
  for(const [x,y,z] of q){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);z1=Math.max(z1,z);}
  const w=x1-x0,h=y1-y0,m=new Mesh(new CircleGeometry(Math.min(w,h)*.17,20),mats.glanzpunkt);
  m.position.set((x0+x1)/2-w*.2,(y0+y1)/2+h*.22,z1+.003);m.userData.key='glanzpunkt';teil.add(m);
 }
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
   const ringe=[];parts.frame.traverse(o=>{if(o.isMesh&&o.geometry.attributes.position.count>300)ringe.push(o);});
   parts.frame.parent.add(wayfarer(ringe,form==='tetrahedron'?1.1:1.24));
   for(const art of ['pilot','rundsonne','retro','architekt'])parts.frame.parent.add(brille3d(art,ringe,form==='tetrahedron'?1.1:1.24));
   const neu=spange(parts.clip);parts.clip.clear();parts.clip.add(neu);
   glanzpunkte(parts.eye0);
   // Boden des Körpers: darüber wird bei Reaktionen gestaucht.
   return {g:g.scene,boden:new Box3().setFromObject(parts.body).min.y,quelle:u};
  });
  sources.set(key,promise);
  promise.catch(()=>sources.delete(key));
 }
 return sources.get(key);
}
function instance(proto,state){
 const model=proto.g.clone(true), parts={};
 model.traverse(o=>{if(o.name.startsWith('part_'))parts[o.name.slice(5)]=o;});
 let body;parts.body.traverse(o=>{if(o.isMesh)body=o;});
 // Pompón gibt es nur an der Kugel; an anderen Formen (Vorschaubilder) Filz.
 const ob=state.oberflaeche==='pompon'&&state.form!=='sphere'?'filz':state.oberflaeche;
 body.material=mats[ob];faerben(body,{...state,oberflaeche:ob});
 let pompon=null;
 if(ob==='filz'){
  const flor=new Mesh(florGeometrie(body.geometry),mats.filzFlor);flor.renderOrder=1;flor.castShadow=false;flor.receiveShadow=true;
  flor.onBeforeRender=()=>{mats.filzFlor.color.copy(mats.filz.color);};
  body.add(flor);
 }else if(ob==='pompon'){
  body.renderOrder=-.5;pomponLaden(proto.quelle.replace(/[^/]*\.glb(\?.*)?$/,'pompon.webp'));
  const ton=palette[state.farbe]?new Color(palette[state.farbe]).multiplyScalar(1.28):new Color(0xffffff);ton.r=Math.min(1,ton.r);ton.g=Math.min(1,ton.g);ton.b=Math.min(1,ton.b);
  pompon=new Sprite(new SpriteMaterial({map:pomponTex,color:ton,toneMapped:false,transparent:false,
   depthTest:false,depthWrite:false,blending:CustomBlending,blendSrc:SrcAlphaFactor,blendDst:OneMinusSrcAlphaFactor,blendSrcAlpha:OneFactor,blendDstAlpha:OneMinusSrcAlphaFactor}));
  const d=2*POMPON_HALB*1.006;pompon.scale.set(d,d,1);pompon.renderOrder=-1;
  pompon.position.copy(new Box3().setFromObject(body).getCenter(new Vector3()));model.add(pompon);
 }
 // Glas wirft und empfängt keine Schatten (graue Flecken auf klarem Glas sähen aus wie Schmutz).
 const glasKoerper=state.oberflaeche==='felt';
 // Bügel werfen keinen Schatten (Gari, Bildschirmfoto 06.12.2026): auf der Kugel lag ihr Schatten als dunkler Streifen.
 // Der Flor wirft keinen Schatten: sonst zeichnete der Schattenpass die sechs Schalen als volle Kugeln (doppelte Arbeit,
 // ohne sichtbaren Unterschied; im Software-Zeichnen der Browser fiel die Bildrate dadurch auf wenige Bilder je Sekunde).
 model.traverse(o=>{if(o.isMesh){const ohne=o.material===mats.lens||o.material===mats.glanzpunkt||o.material===mats.klarglas||o.material===mats.filzFlor||(glasKoerper&&o===body)||buegelTeil(o);o.castShadow=!ohne;o.receiveShadow=o.material!==mats.lens&&!(glasKoerper&&o===body);if(o.material===mats.lens)o.renderOrder=3;else if(o.userData.key&&o.userData.key!=='body')o.renderOrder=2;}});
 augenForm(parts,state.augen);
 return {model,parts,state,boden:proto.boden,pompon};
}
// Ein Bild eines Modells in der Größe px (Gerätepixel). o: pose, yaw, pitch, neigung, hoehe; nurKoerper für Vorschaubilder.
function abbilden(e,cur,o){
 const {model,parts,state}=cur,f=forms.indexOf(state.form),scale=sizes[f];
 // Hinter Sonnengläsern keine Augen: am Würfel und Oktaeder ragten die hohen Augen oben und unten heraus.
 const pose=state.augen==='muede'?[1,2,2,3][o.pose||0]:(o.pose||0);
 const active=o.nurKoerper?['body']:[state.brille,state.kopf,state.ring?'ring':'',state.clip?'clip':'',dunkel.has(state.brille)?'':'eye'+pose,'body'];
 for(const [k,node] of Object.entries(parts))node.visible=active.includes(k);
 if(cur.pompon)cur.pompon.visible=!!cur.pompon.material.map?.image;
 // Blick: die Augen rücken ein wenig in Blickrichtung (x nach rechts, y nach oben); die Brille bleibt.
 const bx=(o.blick?.x||0)*BLICK_X,by=(o.blick?.y||0)*BLICK_Y;
 for(const k of ['eye0','eye1','eye2','eye3'])parts[k]?.position.set(bx,by,0);
 model.rotation.set(o.pitch||0,yaws[f]+(o.nurKoerper?0:GRUNDWINKEL)+(o.yaw||0),o.neigung||0,'YXZ');
 model.position.set(0,(o.hoehe||0)+(cur.boden||0)*(1-(o.sy||1)),0);model.scale.set(o.sx||1,o.sy||1,o.sx||1);
 if(e.pixels!==o.px){e.renderer.setSize(o.px,o.px,false);e.pixels=o.px;}
 if(e.camera.isPerspectiveCamera){
  const abstand=scale*1.04/Math.tan(e.camera.fov*Math.PI/360);
  e.camera.aspect=1;e.camera.near=Math.max(.1,abstand-4);e.camera.far=abstand+40;
  e.camera.position.set(0,heights[f],abstand);
 }else{e.camera.left=-scale;e.camera.right=scale;e.camera.top=scale;e.camera.bottom=-scale;e.camera.position.set(0,heights[f],5.8);}
 e.camera.lookAt(0,heights[f],0);e.camera.updateProjectionMatrix();
 e.holder.clear();e.holder.add(model);
 try{e.renderer.render(e.scene,e.camera);}finally{e.holder.clear();}
}
// Vorschaubild ohne eigene Ansicht (Editor: jede Form, jede Oberfläche), als Bildadresse.
async function bild(next,px=96,opts={}){
 const e=makeEngine();if(!e||e.lost)return null;
 const state=normal(next);
 const p=await load(state.form,opts.source||((f)=>'./avatar/blanca-live/'+f+'.glb'));
 if(e.lost)return null;
 if(state.oberflaeche==='pompon'&&state.form==='sphere'){await pomponLaden(p.quelle.replace(/[^/]*\.glb(\?.*)?$/,'pompon.webp'));if(e.lost)return null;}
 const cur=instance(p,state),c=document.createElement('canvas');c.width=c.height=px;
 abbilden(e,cur,{px,nurKoerper:opts.nurKoerper===true});
 c.getContext('2d').drawImage(e.renderer.domElement,0,0,px,px);
 return c.toDataURL('image/png');
}
function wake(){if(!raf&&!document.hidden)raf=requestAnimationFrame(frame);}
// Reaktionen: Sprunghöhe, Nicken, Neigung und Stauchen (sy; sx gleicht das Volumen aus). Gestaucht wird über dem
// Boden des Körpers (abbilden), er bleibt stehen. Alle Kurven laufen stetig ineinander, ohne Ruck.
const sanft=a=>a*a*(3-2*a);
const REAKTIONEN={
 // Freude (wie «Excite» bei den dots, 2,3 s): ducken, abspringen, in der Luft leicht kippen, landen, nachfedern.
 freude(s){
  if(s>2.3)return null;let h=0,sy=1,neigung=0,pitch=0;
  if(s<.2){const a=Math.sin(s/.2*Math.PI/2);sy=1-.1*a;neigung=-.03*a;pitch=.04*a;}
  else if(s<.28){const a=sanft((s-.2)/.08);sy=.9+.18*a;neigung=-.03*(1-a);pitch=.04-.08*a;}
  else if(s<.8){const u=(s-.28)/.52;h=.2*4*u*(1-u);sy=1+.08*(1-u)**2;neigung=.07*Math.sin(u*Math.PI);pitch=-.04*(1-u);}
  else if(s<1){sy=1-.12*Math.sin((s-.8)/.2*Math.PI);}
  else{const a=(s-1)/1.3,d=Math.exp(-a*4.5);sy=1+.035*Math.sin(a*14)*d;neigung=-.025*Math.sin(a*9)*d;}
  return {hoehe:h,sy,sx:1/Math.sqrt(sy),neigung,pitch};
 },
 // Nicken (0,9 s): zweimal kurz «ja», wenn die Antwort da ist.
 nicken(s){
  if(s>.9)return null;const d=Math.exp(-s*3),w=Math.sin(s*Math.PI*2/.45);
  return {pitch:.15*w*d,hoehe:-.012*Math.abs(w)*d,sy:1,sx:1,neigung:0};
 }
};
function reaktion(i,ms){
 const r=i.reaktion;if(!r)return null;if(r.t0==null)r.t0=ms;
 const w=REAKTIONEN[r.art]?.((ms-r.t0)/1000);if(!w)i.reaktion=null;
 return w||null;
}
// Kleine Blicksprünge in Ruhe: alle paar Sekunden kurz zur Seite oder nach oben, dann wieder zu dir.
function sakkade(i,ms){
 const s=i.sakkade??={x:0,y:0,bis:0,naechste:ms+1800+Math.random()*2600};
 if(ms>=s.naechste){s.x=(Math.random()*2-1)*.6;s.y=(Math.random()*2-1)*.4;s.bis=ms+500+Math.random()*1200;s.naechste=s.bis+2600+Math.random()*3800;}
 return ms<s.bis?{x:s.x,y:s.y}:{x:0,y:0};
}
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
  interactive:opts.interactive===true,pose:0,t0:null,yaw:0,pitch:0,manual:false,blick:{x:0,y:0},blickZiel:null,tBlick:null,reaktion:null,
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
  // Blickrichtung (x, y je -1…1; 0,0 = zu dir). Ohne Werte schaut der Avatar wieder selbst umher.
  look(x,y){const z=v=>Math.max(-1,Math.min(1,+v||0));i.blickZiel=x==null?null:{x:z(x),y:z(y)};i.dirty=true;wake();},
  // Reaktionen wie bei den dots: «freude» (Anlauf, Sprung, Landen, Ausschwingen; 2,3 s) und «nicken» (zweimal, 0,9 s).
  // Bei reduzierter Bewegung oder ruhenden Ansichten nicht.
  react(art){if(reduced.matches||!i.animated||!REAKTIONEN[art])return false;i.reaktion={art,t0:null};i.dirty=true;wake();return true;},
  reset(){i.yaw=0;i.pitch=0;i.manual=false;i.dirty=true;wake();},
  turn(dy,dp=0){i.manual=true;i.yaw+=dy;i.pitch=Math.max(-.95,Math.min(.95,i.pitch+dp));i.dirty=true;wake();},
  draw(ms){
   const e=engine;if(!e||e.lost||!i.current||destroyed)return;
   const size=Math.round(Math.min(root.clientWidth,root.clientHeight));if(size<8)return;
   const px=Math.min(672,Math.max(32,Math.round(size*Math.min(3,window.devicePixelRatio||1))));
   if(canvas.width!==px||canvas.height!==px){canvas.width=canvas.height=px;}
   const animate=i.animated&&!reduced.matches&&!i.manual, t=(i.t0=T(i.t0,ms), (ms-i.t0)*.001);
   // Ruhe wie bei den dots: ein Kreis von 6 s (Höhe, Drehung, Neigung, ein Hauch Nicken). Darüber wandert die Drehung
   // langsam und ohne festen Takt (17 s und 29 s überlagert): mal frontal, mal zur einen, mal zur anderen Seite (Gari:
   // «siempre en un ángulo … a veces más de frente, a veces más hacia el otro lado»). Die Augen gleichen die Drehung
   // aus: sie suchen dich.
   const kreis=t*2*Math.PI/6;
   const ruhe=animate?{yaw:.13*Math.sin(t*2*Math.PI/17)+.08*Math.sin(t*2*Math.PI/29)+.05*Math.sin(kreis),hoehe:.032*Math.sin(kreis),
    neigung:.022*Math.sin(kreis+1.7),pitch:.016*Math.sin(kreis+.4)}:{yaw:0,hoehe:0,neigung:0,pitch:0};
   const re=reduced.matches?null:reaktion(i,ms);
   // Bei reduzierter Bewegung schauen die Augen ruhig geradeaus.
   const roh=reduced.matches?{x:0,y:0}:i.blickZiel||(animate?sakkade(i,ms):{x:0,y:0});
   const ziel=reduced.matches?roh:{x:Math.max(-1,Math.min(1,roh.x-ruhe.yaw*2.2)),y:roh.y},dt=i.tBlick==null?1:Math.max(0,ms-i.tBlick)/1000,k=!reduced.matches&&(animate||i.blickZiel)?Math.min(1,dt*14):1;
   i.tBlick=ms;i.blick.x+=(ziel.x-i.blick.x)*k;i.blick.y+=(ziel.y-i.blick.y)*k;
   const unruhig=Math.abs(ziel.x-i.blick.x)+Math.abs(ziel.y-i.blick.y)>.004;
   try{
    abbilden(e,i.current,{px,pose:i.pose,blick:i.blick,pitch:i.pitch+ruhe.pitch+(re?.pitch||0),yaw:i.yaw+ruhe.yaw,
     neigung:ruhe.neigung+(re?.neigung||0),hoehe:ruhe.hoehe+(re?.hoehe||0),sx:re?.sx||1,sy:re?.sy||1});
    ctx.clearRect(0,0,px,px);ctx.drawImage(e.renderer.domElement,0,0,px,px);i.gezeigt=true;i.fallback(false);
    // Reaktionen mit voller Bildrate; ruhende Ansichten, bis die Augen stehen; die ruhige Bewegung bleibt beim Takt.
    if(i.reaktion||(unruhig&&!animate)){i.dirty=true;wake();}else i.dirty=false;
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
globalThis.TBA_AVATAR_3D=Object.freeze({create,bild,normal,standard,forms,palette});
