/* TBA Office · Machbarkeit, gescannte Pläne im Format TIFF (22.12.2026, Claude, Auftrag Edgar Martínez): Viele ältere Bebauungspläne liegen
   nur so vor, und kein Browser zeigt sie. Hier werden sie zu einer PDF im richtigen Papiermaß: Seite für Seite entpackt (UTIF, MIT),
   streifenweise verkleinert, damit auch ein großes Blatt in den Speicher passt, und als Bild eingebettet. Läuft als Arbeiter im Hintergrund;
   in Node module.exports (Tests). */
(root=>{
'use strict';
const CDN='https://cdn.jsdelivr.net/npm/',LANG=8000,PUNKTE=2.4e8,BLATT=841;
const ist=k=>!!k&&(k[0]===73&&k[1]===73&&k[2]===42&&k[3]===0||k[0]===77&&k[1]===77&&k[2]===0&&k[3]===42);
const zahl=x=>{const y=Array.isArray(x)?x[0]:x;return Array.isArray(y)?y[0]/(y[1]||1):Number(y)||0};
// Das Papiermaß in Millimetern aus der Auflösung des Scans; steht dort Unsinn, gilt ein Blatt mit 841 mm langer Seite.
function papier(i){
  const mm=zahl(i.t296)===3?10:25.4,px=zahl(i.t282),py=zahl(i.t283)||px,b=px>0?i.width/px*mm:0,h=py>0?i.height/py*mm:0,l=Math.max(b,h);
  if(l>=200&&l<=2600)return [b,h];const k=BLATT/Math.max(i.width,i.height);return [i.width*k,i.height*k];
}
/* Auf höchstens «lang» Punkte verkleinert, als RGBA. Je Streifen von 128 Zeilen wird umgerechnet und gleich gemittelt; nichts liegt doppelt da. */
function verkleinere(UTIF,i,lang=LANG){
  const w=i.width,h=i.height,k=Math.min(1,lang/Math.max(w,h)),W=Math.max(1,Math.round(w*k)),H=Math.max(1,Math.round(h*k)),aus=new Uint8ClampedArray(W*H*4),bit=(i.t258||[1])[0],proben=zahl(i.t277)||(i.t258||[1]).length,zeile=Math.ceil(w*bit*proben/8),ganz=i.data.length<zeile*h||zahl(i.t284)===2;
  const wohin=new Uint32Array(w),je=new Uint32Array(W),summe=new Uint32Array(W*3);for(let x=0;x<w;x++){const t=Math.min(W-1,Math.floor(x*W/w));wohin[x]=t*3;je[t]++}
  let ziel=0,reihen=0;const leere=()=>{for(let x=0,a=ziel*W*4,s=0;x<W;x++,a+=4,s+=3){const n=je[x]*reihen||1;aus[a]=summe[s]/n;aus[a+1]=summe[s+1]/n;aus[a+2]=summe[s+2]/n;aus[a+3]=255}summe.fill(0);reihen=0};
  const R=ganz?h:128;for(let y0=0;y0<h;y0+=R){
    const r=Math.min(R,h-y0),q=UTIF.toRGBA8({...i,height:r,data:ganz?i.data.slice():i.data.slice(y0*zeile,(y0+r)*zeile)});   // als eigene Kopie, UTIF sieht sonst den ganzen Speicher
    for(let y=0;y<r;y++){const t=Math.min(H-1,Math.floor((y0+y)*H/h));if(t!==ziel){leere();ziel=t}reihen++;for(let x=0,a=y*w*4;x<w;x++,a+=4){const s=wohin[x];summe[s]+=q[a];summe[s+1]+=q[a+1];summe[s+2]+=q[a+2]}}
  }
  leere();return {data:aus,width:W,height:H};
}
/* Eine PDF aus JPEG-Seiten: [{jpeg (Uint8Array), b, h (Bildpunkte), mm:[Breite,Höhe]}]. */
function pdf(seiten){
  const e=new TextEncoder(),teile=[],orte=[];let n=0;const schreib=x=>{const b=typeof x==='string'?e.encode(x):x;teile.push(b);n+=b.length},ding=(nr,kopf,strom)=>{orte[nr]=n;schreib(nr+' 0 obj\n'+kopf+'\n');if(strom){schreib('stream\n');schreib(strom);schreib('\nendstream\n')}schreib('endobj\n')};
  schreib('%PDF-1.4\n');ding(1,'<< /Type /Catalog /Pages 2 0 R >>');ding(2,'<< /Type /Pages /Count '+seiten.length+' /Kids ['+seiten.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>');
  seiten.forEach((s,i)=>{const a=3+i*3,[B,H]=s.mm.map(v=>(v/25.4*72).toFixed(2)),mal=e.encode('q '+B+' 0 0 '+H+' 0 0 cm /B Do Q');
    ding(a,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+B+' '+H+'] /Resources << /XObject << /B '+(a+2)+' 0 R >> >> /Contents '+(a+1)+' 0 R >>');ding(a+1,'<< /Length '+mal.length+' >>',mal);
    ding(a+2,'<< /Type /XObject /Subtype /Image /Width '+s.b+' /Height '+s.h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+s.jpeg.length+' >>',s.jpeg)});
  const ab=n;schreib('xref\n0 '+orte.length+'\n0000000000 65535 f \n'+orte.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+orte.length+' /Root 1 0 R >>\nstartxref\n'+ab+'\n%%EOF\n');
  const aus=new Uint8Array(n);let o=0;for(const t of teile){aus.set(t,o);o+=t.length}return aus;
}
// Die Seiten eines TIFF ohne Vorschaubilder und Masken, höchstens zwölf.
const blaetter=l=>{const g=l.filter(i=>i.width>300&&i.height>300),voll=g.filter(i=>!(zahl(i.t254)&5));return (voll.length?voll:g).slice(0,12)};
async function wandle(UTIF,puffer,jpeg){
  // Maße stehen in den Kopfdaten; UTIF trägt width und height erst beim Entpacken ein.
  const l=UTIF.decode(puffer);for(const i of l){i.width=zahl(i.t256);i.height=zahl(i.t257)}const seiten=[];
  for(const i of blaetter(l)){if(i.width*i.height>PUNKTE)throw Error('Das TIFF ist mit '+i.width+' × '+i.height+' Punkten zu groß.');const mm=papier(i);UTIF.decodeImage(puffer,i,l);if(!i.data?.length||!i.width)throw Error('Diese Art TIFF lässt sich nicht lesen.');const q=verkleinere(UTIF,i);i.data=null;seiten.push({...await jpeg(q),mm})}
  if(!seiten.length)throw Error('Im TIFF ist kein Blatt.');return pdf(seiten);
}
// Als JPEG; wo der Browser nur kleinere Flächen zulässt, etwa am Telefon, noch einmal halb so groß.
async function alsJpeg(q){
  for(const k of [1,.5]){try{const c=new OffscreenCanvas(q.width,q.height);c.getContext('2d').putImageData(new ImageData(q.data,q.width,q.height),0,0);let z=c;if(k<1){z=new OffscreenCanvas(Math.round(q.width*k),Math.round(q.height*k));z.getContext('2d').drawImage(c,0,0,z.width,z.height)}const b=await z.convertToBlob({type:'image/jpeg',quality:.86});if(b.size>2000)return {jpeg:new Uint8Array(await b.arrayBuffer()),b:z.width,h:z.height}}catch(e){if(k<1)throw Error('Der Browser kann das TIFF nicht umwandeln.')}}
  throw Error('Der Browser kann das TIFF nicht umwandeln.');
}
const api={ist,papier,verkleinere,pdf,blaetter,wandle};
if(typeof WorkerGlobalScope!=='undefined'&&root instanceof WorkerGlobalScope)root.onmessage=async e=>{try{if(!root.UTIF)root.importScripts(CDN+'pako@1.0.11/dist/pako.min.js',CDN+'utif2@4.1.0/UTIF.js');const p=await wandle(root.UTIF,e.data.puffer,alsJpeg);root.postMessage({pdf:p},[p.buffer])}catch(x){root.postMessage({fehler:String(x?.message||x)})}};
else if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TBA_MB_TIFF=api;
})(typeof globalThis!=='undefined'?globalThis:this);
