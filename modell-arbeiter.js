/* TBA Office · Modell: im Hintergrund lesen (26.12.2026, Claude). Der Worker nimmt eine IFC-Datei (auch .ifczip), liest sie, rechnet die Körper, prüft und misst; die
   Seite bleibt derweil bedienbar. web-ifc kommt von jsDelivr, wie three.js und pdf.js. Die Datei verlässt den Rechner nicht.
   Nachrichten: {nr, art, …} hinein, {nr, stufe, anteil} unterwegs, {nr, ergebnis} oder {nr, fehler} am Ende. */
'use strict';
importScripts('./ifc-lesen.js?v=1','./modell-masse.js?v=1','./modell-gestalt.js?v=1','./modell-kern.js?v=2','./modell-plan.js?v=1');
const WEBIFC=new URLSearchParams(self.location.search).get('webifc')||'https://cdn.jsdelivr.net/npm/web-ifc@0.0.81/';
let bereit=null;const staende=new Map();
const rechner=()=>{if(!bereit){bereit=(async()=>{importScripts(WEBIFC+'web-ifc-api-iife.js');const a=new self.WebIFC.IfcAPI();a.SetWasmPath(WEBIFC,true);await a.Init(undefined,true);a.SetLogLevel(self.WebIFC.LogLevel.LOG_LEVEL_OFF);return a})().catch(f=>{bereit=null;console.warn('web-ifc',f?.message);throw new Error('kein_programm')})}return bereit};
// .ifczip: die erste .ifc darin
async function auspacken(b){
  if(b[0]!==80||b[1]!==75)return b;const v=new DataView(b.buffer,b.byteOffset,b.byteLength);let e=b.length-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error('kein_ifc');
  let p=v.getUint32(e+16,true);for(let n=v.getUint16(e+10,true);n>0;n--){
    const art=v.getUint16(p+10,true),groesse=v.getUint32(p+20,true),l=v.getUint16(p+28,true),name=new TextDecoder().decode(b.subarray(p+46,p+46+l)),lokal=v.getUint32(p+42,true);p+=46+l+v.getUint16(p+30,true)+v.getUint16(p+32,true);if(!/\.ifc$/i.test(name))continue;
    const s=lokal+30+v.getUint16(lokal+26,true)+v.getUint16(lokal+28,true),roh=b.subarray(s,s+groesse);if(!art)return roh.slice();return new Uint8Array(await new Response(new Blob([roh]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  }
  throw new Error('kein_ifc');
}
// Zum Ablegen als .ifczip: ein Achtel der Größe, und Archicad liest es wie die Datei selbst
const CRC=new Uint32Array(256).map((_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;return c>>>0});
async function packe(b,name){
  let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);c=(c^0xFFFFFFFF)>>>0;const klein=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()),n=new TextEncoder().encode(name),kopf=(zentral,v)=>{
    let p=0;const u32=x=>{v.setUint32(p,x,true);p+=4},u16=x=>{v.setUint16(p,x,true);p+=2};u32(zentral?0x02014b50:0x04034b50);if(zentral)u16(20);u16(20);u16(0x0800);u16(8);u16(0);u16(0x5C21);u32(c);u32(klein.length);u32(b.length);u16(n.length);u16(0);if(zentral){u16(0);u16(0);u16(0);u32(0);u32(0)}};
  const a=new Uint8Array(30+n.length),z=new Uint8Array(46+n.length),e=new Uint8Array(22);kopf(false,new DataView(a.buffer));a.set(n,30);kopf(true,new DataView(z.buffer));z.set(n,46);const v=new DataView(e.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,1,true);v.setUint16(10,1,true);v.setUint32(12,z.length,true);v.setUint32(16,a.length+klein.length,true);
  return new Uint8Array(await new Blob([a,klein,z,e]).arrayBuffer());
}
async function lies({bytes,schluessel,bild},melde){
  const I=self.TBA_IFC,G=self.TBA_MODELL_GESTALT,K=self.TBA_MODELL;melde('lesen',0);const b=await auspacken(new Uint8Array(bytes)),d=I.lies(b,{fortschritt:x=>melde('lesen',x)}),modell=I.modell(d);if(!modell.teile.length&&!modell.raeume.length)throw new Error('leeres_ifc');
  melde('koerper',0);const api=await rechner(),{netze,glas}=G.hole(self.WebIFC,api,b,modell,{fortschritt:x=>melde('koerper',x)});melde('pruefen',0);
  const c=K.umfeld(modell,netze),befunde=K.pruefe(c),haus=K.haus(c),mengen=K.auswertung(c);staende.set(schluessel,c);
  const {eigenschaften,...rest}=modell,ergebnis={modell:{...rest,geschosse:c.geschosse.map(({teile,raeume,umriss,...g})=>g)},befunde,haus,mengen,box:c.box,gelaende:c.gelaende,koerper:new Map([...c.masse].map(([id,k])=>[id,k.box]))},weg=[];
  if(bild){
    let n=0;for(const x of netze.values())n+=x.length/9;ergebnis.dreiecke=n;ergebnis.netze=[];
    for(const [id,x] of netze){const k=n<9e5||x.length<9*2500?G.kanten(x):null,y=x.slice();ergebnis.netze.push([id,y,glas.get(id)??-1,k]);weg.push(y.buffer);if(k)weg.push(k.buffer)}
  }
  return [ergebnis,weg];
}
self.onmessage=async e=>{
  const {nr,art,...x}=e.data,melde=(stufe,anteil)=>self.postMessage({nr,stufe,anteil});
  try{
    if(art==='lies'){const [ergebnis,weg]=await lies(x,melde);self.postMessage({nr,ergebnis},weg)}
    else if(art==='eigenschaften')self.postMessage({nr,ergebnis:staende.get(x.schluessel)?.modell.eigenschaften(x.id)||{}});
    else if(art==='packe'){const b=await packe(new Uint8Array(x.bytes),x.name);self.postMessage({nr,ergebnis:b},[b.buffer])}
    else if(art==='grundrisse'){const c=staende.get(x.schluessel),K=self.TBA_MODELL;if(!c)throw new Error('stand_fehlt');self.postMessage({nr,ergebnis:self.TBA_MODELL_PLAN.grundrisse(c,{kanten:self.TBA_MODELL_GESTALT.kanten,raeume:K.raumbuch(c),kurz:K.kurz})})}
    else if(art==='vergiss'){staende.delete(x.schluessel);self.postMessage({nr,ergebnis:true})}
    else if(art==='vergleiche'){const a=staende.get(x.a),b=staende.get(x.b);if(!a||!b)throw new Error('stand_fehlt');self.postMessage({nr,ergebnis:self.TBA_MODELL.vergleiche(a,b)})}
  }catch(f){self.postMessage({nr,fehler:String(f?.message||f).slice(0,200)})}
};
