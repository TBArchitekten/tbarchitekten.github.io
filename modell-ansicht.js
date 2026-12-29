/* TBA Office · Modell: die leichte Fassung zum Ansehen (29.12.2026, Claude, Auftrag Gari). Aus den Körpern eines Modells wird eine GLB-Datei (glTF 2.0), wie sie jeder Betrachter
   öffnet: was zusammengehört (Kostengruppe, Bauteiltyp und Art) als ein Netz, Punkte auf Millimeter genau statt mit sieben Stellen, dazu seine Kanten. Von den Eigenschaften
   der IFC-Datei kommt nichts mit, nur Namen und Flächen der Räume. Pages zeigt damit das Haus im Browser, auch am Telefon.
     packe({titel, stand, geschosse, gruppen, raeume}) → {bytes, dreiecke, weg: [Arten, die nicht mehr hineinpassten]}
       geschosse [{name, hoehe, bis}], gruppen [{k: Kennung, art, d: Float32Array der Dreiecke, glas: Stelle, ab der Glas kommt, oder −1, kanten: Float32Array}],
       raeume [{k, name, q, geschoss: Nummer, aussen, d}]
     lies(bytes) → {titel, stand, geschosse, gruppen, raeume, netze: Map(k → {d, glas, kanten}), koerper: Map(k → Hülle), box}, wie modell-3d.js es braucht
   Meter, z nach oben; für andere Betrachter dreht der oberste Knoten das Haus auf y nach oben. Rein, ohne DOM und Netz (Browser und Worker: TBA_MODELL_ANSICHT, Node: module.exports). */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TBA_MODELL_ANSICHT=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const VERSION='ansicht-1',HOECHSTENS=450000,ENTBEHRLICH=['Möbel','Technik','Leuchte','Sanitärobjekt','Geländer','Stab','Kamin','Sonstiges'];
const FARBE={Wand:'#f7f7f5',Decke:'#ece9e3',Bodenplatte:'#dedbd4',Fundament:'#d5d2cb',Dach:'#c3c6cb',Bekleidung:'#f1eee8','Tür':'#dccfb9',Fenster:'#8b9098',Treppe:'#e2ddd2',Treppenlauf:'#e2ddd2','Geländer':'#8b9098',Fassade:'#8b9098','Stütze':'#d9dbde','Träger':'#d9dbde',Stab:'#cfc6b6',Gelaende:'#e9ebe4',Raum:'#ffffff',andere:'#ececea'},GLAS='#a9c3d6',KANTE='#8c9097';
// Farben in glTF sind linear
const linear=h=>[1,3,5].map(i=>{const c=parseInt(h.slice(i,i+2),16)/255;return Math.round((c<=.04045?c/12.92:((c+.055)/1.055)**2.4)*1e4)/1e4});
const leer=()=>[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity],huelle=(d,b=leer())=>{for(let i=0;i<d.length;i+=3)for(let k=0;k<3;k++){const v=d[i+k];if(v<b[k])b[k]=v;if(v>b[k+3])b[k+3]=v}return b};

/* ---------- Schreiben ---------- */
function packe({titel='Modell',stand='',geschosse=[],gruppen=[],raeume=[]}){
  let l=gruppen.filter(g=>g.d?.length),alle=l.reduce((n,g)=>n+g.d.length/9,0);const weg=[];
  for(const art of ENTBEHRLICH){if(alle<=HOECHSTENS)break;const n=l.filter(g=>g.art===art).reduce((a,g)=>a+g.d.length/9,0);if(!n)continue;l=l.filter(g=>g.art!==art);alle-=n;weg.push(art)}
  if(alle>HOECHSTENS*2)throw new Error('zu_gross');const r=raeume.filter(x=>x.d?.length),b=leer();for(const x of [...l,...r])huelle(x.d,b);if(!(b[3]>=b[0]))throw new Error('leer');
  // Ein Schritt für alle drei Richtungen, damit gemeinsame Kanten gemeinsam bleiben
  const s=Math.max(b[3]-b[0],b[4]-b[1],b[5]-b[2],.001)/65000,teile=[],sichten=[],zugriffe=[],netze=[],knoten=[];let laenge=0;
  const lege=(a,ziel)=>{const roh=new Uint8Array(a.buffer,a.byteOffset,a.byteLength),n=sichten.push({buffer:0,byteOffset:laenge,byteLength:roh.length,...(ziel===34962?{byteStride:8}:{}),target:ziel})-1;teile.push(roh);laenge+=roh.length;const f=(4-laenge%4)%4;if(f){teile.push(new Uint8Array(f));laenge+=f}return n};
  const stoffe=[],stoff=(name,mehr)=>{let i=stoffe.findIndex(x=>x.name===name);if(i<0)i=stoffe.push({name,doubleSided:true,...mehr()})-1;return i},matt=(f,a=1)=>({pbrMetallicRoughness:{baseColorFactor:[...linear(f),a],metallicFactor:0,roughnessFactor:1}});
  const vonArt=art=>{const k=FARBE[art]?art:'andere';return stoff(k,()=>matt(FARBE[k]))},glas=()=>stoff('Glas',()=>({alphaMode:'BLEND',...matt(GLAS,.4)})),kante=()=>stoff('Kante',()=>matt(KANTE));
  /* Ein Netz: gleiche Punkte einmal, dazu die Ecken der festen Flächen, des Glases und der Kanten. Was auf einen Strich oder Punkt zusammenfällt, entfällt. */
  function netz({d,glas:g=-1,kanten=null},art){
    const nr=new Map(),p=[],punkt=(a,i)=>{const x=Math.round((a[i]-b[0])/s)-32500,y=Math.round((a[i+1]-b[1])/s)-32500,z=Math.round((a[i+2]-b[2])/s)-32500,k=((x+32768)*65536+y+32768)*65536+z+32768;let n=nr.get(k);if(n===undefined){n=p.length/4;nr.set(k,n);p.push(x,y,z,0)}return n},fest=[],klar=[],linien=[],bis=g>=0?g:d.length;
    for(let i=0;i<d.length;i+=9){const q=[punkt(d,i),punkt(d,i+3),punkt(d,i+6)];if(q[0]!==q[1]&&q[1]!==q[2]&&q[0]!==q[2])(i<bis?fest:klar).push(...q)}
    for(let i=0;i<(kanten?.length||0);i+=6){const a=punkt(kanten,i),e=punkt(kanten,i+3);if(a!==e)linien.push(a,e)}
    if(!fest.length&&!klar.length)return null;const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<p.length;i+=4)for(let k=0;k<3;k++){min[k]=Math.min(min[k],p[i+k]);max[k]=Math.max(max[k],p[i+k])}
    const gross=p.length/4>65535,P=zugriffe.push({bufferView:lege(Int16Array.from(p),34962),componentType:5122,count:p.length/4,type:'VEC3',min,max})-1,ecken=e=>zugriffe.push({bufferView:lege(gross?Uint32Array.from(e):Uint16Array.from(e),34963),componentType:gross?5125:5123,count:e.length,type:'SCALAR'})-1;
    return netze.push({primitives:[fest.length&&{attributes:{POSITION:P},indices:ecken(fest),material:vonArt(art)},klar.length&&{attributes:{POSITION:P},indices:ecken(klar),material:glas()},linien.length&&{attributes:{POSITION:P},indices:ecken(linien),material:kante(),mode:1}].filter(Boolean)})-1;
  }
  for(const g of l){const mesh=netz(g,g.art);if(mesh!==null)knoten.push({name:g.art,mesh,extras:{k:String(g.k||''),art:g.art}})}
  for(const x of r){const mesh=netz(x,'Raum');if(mesh!==null)knoten.push({name:x.name||'Raum',mesh,extras:{raum:1,k:String(x.k||''),name:x.name||'',q:x.q||0,g:x.geschoss??-1,...(x.aussen?{a:1}:{})}})}
  // Die Wurzel dreht auf y nach oben; darunter der Maßstab der ganzen Zahlen.
  const haus=knoten.push({name:'Haus',scale:[s,s,s],translation:[b[0]+32500*s,b[1]+32500*s,b[2]+32500*s],children:knoten.map((_,i)=>i)})-1,wurzel=knoten.push({name:titel,rotation:[-Math.SQRT1_2,0,0,Math.SQRT1_2],children:[haus]})-1;
  const json=new TextEncoder().encode(JSON.stringify({asset:{version:'2.0',generator:'TBA Office',extras:{v:VERSION,titel,stand,geschosse:geschosse.map(g=>({name:g.name,hoehe:g.hoehe,bis:g.bis??null}))}},extensionsUsed:['KHR_mesh_quantization'],extensionsRequired:['KHR_mesh_quantization'],scene:0,scenes:[{nodes:[wurzel]}],nodes:knoten,meshes:netze,materials:stoffe,accessors:zugriffe,bufferViews:sichten,buffers:[{byteLength:laenge}]})),voll=Math.ceil(json.length/4)*4;
  const out=new Uint8Array(28+voll+laenge),v=new DataView(out.buffer);v.setUint32(0,0x46546C67,true);v.setUint32(4,2,true);v.setUint32(8,out.length,true);v.setUint32(12,voll,true);v.setUint32(16,0x4E4F534A,true);out.set(json,20);out.fill(32,20+json.length,20+voll);v.setUint32(20+voll,laenge,true);v.setUint32(24+voll,0x004E4942,true);let o=28+voll;for(const t of teile){out.set(t,o);o+=t.length}
  return {bytes:out,dreiecke:Math.round(alle),weg};
}

/* ---------- Lesen ---------- */
function lies(bytes){
  const u=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes),v=new DataView(u.buffer,u.byteOffset,u.byteLength),nein=()=>{throw new Error('keine_ansicht')};if(u.length<28||v.getUint32(0,true)!==0x46546C67)nein();
  const n=v.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(u.subarray(20,20+n))),x=j.asset?.extras;if(x?.v!==VERSION)nein();const bin=28+n,basis=j.nodes.find(k=>k.children&&k.scale),s=basis.scale[0],t=basis.translation;
  const roh=a=>{const w=j.bufferViews[a.bufferView];return u.slice(bin+w.byteOffset,bin+w.byteOffset+w.byteLength).buffer},stelle=(E,P,d,o)=>{for(let i=0;i<E.length;i++){const q=E[i]*4;d[o+i*3]=P[q]*s+t[0];d[o+i*3+1]=P[q+1]*s+t[1];d[o+i*3+2]=P[q+2]*s+t[2]}};
  const netze=new Map(),koerper=new Map(),gruppen=[],raeume=[],box=leer();
  for(const i of basis.children){
    const k=j.nodes[i],e=k.extras||{},p=j.meshes[k.mesh].primitives,P=new Int16Array(roh(j.accessors[p[0].attributes.POSITION])),ecken=y=>{const a=j.accessors[y.indices];return a.componentType===5125?new Uint32Array(roh(a)):new Uint16Array(roh(a))};
    const istGlas=y=>j.materials[y.material]?.name==='Glas',fest=p.find(y=>y.mode!==1&&!istGlas(y)),klar=p.find(y=>y.mode!==1&&istGlas(y)),linien=p.find(y=>y.mode===1),a=fest?ecken(fest):[],g=klar?ecken(klar):[],d=new Float32Array((a.length+g.length)*3);stelle(a,P,d,0);stelle(g,P,d,a.length*3);
    let kanten=null;if(linien){const E=ecken(linien);kanten=new Float32Array(E.length*3);stelle(E,P,kanten,0)}const h=huelle(d);netze.set(e.k,{d,glas:g.length?a.length*3:-1,kanten});koerper.set(e.k,h);
    if(e.raum)raeume.push({k:e.k,name:e.name||'',q:e.q||0,geschoss:e.g,aussen:!!e.a});else{gruppen.push({k:e.k,art:e.art});if(e.art!=='Gelaende')huelle(h,box)}
  }
  return {titel:x.titel||'',stand:x.stand||'',geschosse:x.geschosse||[],gruppen,raeume,netze,koerper,box:box[3]>=box[0]?box:[0,0,0,1,1,1]};
}

/* ---------- Aus einem Modell ---------- */
/* Körper, die zusammen ein Netz werden: erst alles Feste, dann das Glas, dazu alle Kanten */
function vereine(l){
  const g=x=>x.glas>=0?x.glas:x.d.length,fest=l.reduce((n,x)=>n+g(x),0),alles=l.reduce((n,x)=>n+x.d.length,0),d=new Float32Array(alles);let i=0,k=fest;for(const x of l){d.set(x.d.subarray(0,g(x)),i);i+=g(x);d.set(x.d.subarray(g(x)),k);k+=x.d.length-g(x)}
  const K=l.map(x=>x.kanten).filter(x=>x?.length),kanten=new Float32Array(K.reduce((n,x)=>n+x.length,0));let o=0;for(const x of K){kanten.set(x,o);o+=x.length}return {d,glas:fest<alles?fest:-1,kanten};
}
return Object.freeze({VERSION,HOECHSTENS,packe,lies,vereine});
});
