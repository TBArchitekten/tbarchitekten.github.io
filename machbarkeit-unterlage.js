/* TBA Office · Machbarkeit, die Unterlagen (22.12.2026, Claude, Auftrag Edgar Martínez): PDF und Bilder öffnen, unter vielen Seiten die
   Planzeichnung finden, Seiten als Text oder Bild herausgeben, Ausschnitte und Übersichtsbögen. Kennt keinen Stand und keine Datenbank;
   gerechnet wird im Hintergrund (machbarkeit-erkennen.js als Arbeiter), damit die Seite nicht stehen bleibt. */
(()=>{
'use strict';
const PDFJS_ORDNER='https://cdn.jsdelivr.net/npm/pdfjs-dist@6.2.108/',PDFJS=PDFJS_ORDNER+'legacy/build/',E=window.TBA_MB_ERKENNEN;
// Gescannte Seiten legen ihre Schrift als Fax- oder JBIG2-Bild ab; ohne diese Entschlüsseler bleibt das Blatt leer (22.12.2026, gefunden an
// einem echten Bebauungsplan: Die Seiten kamen weiß beim Lesen an).
const PDF_DAZU={wasmUrl:PDFJS_ORDNER+'wasm/',cMapUrl:PDFJS_ORDNER+'cmaps/',cMapPacked:true,standardFontDataUrl:PDFJS_ORDNER+'standard_fonts/',iccUrl:PDFJS_ORDNER+'iccs/'};
let lib=null;
async function pdfLib(){if(!lib){lib=import(PDFJS+'pdf.min.mjs').then(m=>{m.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.mjs';return m});lib.catch(()=>{lib=null})}return lib}
const flaeche=(b,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(b));c.height=Math.max(1,Math.round(h));return c};
const punkte=c=>{const d=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height);return {data:d.data,width:c.width,height:c.height}};
// Als JPEG, notfalls gröber, bis es in eine Anfrage passt.
function jpeg(c,max=2900000){for(const g of [.84,.72,.6,.48]){const u=c.toDataURL('image/jpeg',g);if(u.length<=max)return u}const k=flaeche(c.width*.7,c.height*.7);k.getContext('2d').drawImage(c,0,0,k.width,k.height);const u=k.toDataURL('image/jpeg',.6);return u.length<=max?u:''}

// Ein Scan als TIFF: kein Browser zeigt es, deshalb wird im Hintergrund eine PDF daraus (machbarkeit-tiff.js).
const istTiff=async blob=>{const k=new Uint8Array(await blob.slice(0,4).arrayBuffer());return k[0]===73&&k[1]===73&&k[2]===42||k[0]===77&&k[1]===77&&k[3]===42};
async function ausTiff(blob){
  if(!window.Worker)throw Error('Der Browser kann das TIFF nicht umwandeln.');const puffer=await blob.arrayBuffer(),w=new Worker('./machbarkeit-tiff.js?v=1');
  try{return await new Promise((ok,nein)=>{w.onmessage=e=>e.data?.pdf?ok(new Blob([e.data.pdf],{type:'application/pdf'})):nein(Error(e.data?.fehler||'Das TIFF ließ sich nicht umwandeln.'));w.onerror=()=>nein(Error('Das TIFF ließ sich nicht umwandeln.'));w.postMessage({puffer},[puffer])})}finally{w.terminate()}
}
/* Eine Datei mit ihren Seiten: bild(k,lang) malt die Seite mit der langen Seite «lang», ausschnitt(k,{x,y,b,h},lang) einen Teil davon (Anteile
   der Seite), text(k) gibt den Text, blatt(k) die Papiergröße in Punkt (bei Bildern unbekannt). */
async function oeffne(blob,istPdf){
  if(!istPdf&&await istTiff(blob)){blob=await ausTiff(blob);istPdf=true}
  if(!istPdf){
    const u=URL.createObjectURL(blob),i=new Image();i.src=u;try{await i.decode()}finally{URL.revokeObjectURL(u)}const w=i.naturalWidth,h=i.naturalHeight,male=(x,y,b,q,lang)=>{const k=Math.min(4,lang/Math.max(b,q)),c=flaeche(b*k,q*k),g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(i,x,y,b,q,0,0,c.width,c.height);return c};
    return {pdf:false,seiten:1,blatt:async()=>null,bild:async(k,lang)=>male(0,0,w,h,Math.min(lang,Math.max(w,h))),ausschnitt:async(k,r,lang)=>male(r.x*w,r.y*h,r.b*w,r.h*h,lang),text:async()=>'',schliesse:()=>{}};
  }
  const auf=async()=>{const a=(await pdfLib()).getDocument({data:new Uint8Array(await blob.arrayBuffer()),...PDF_DAZU});try{return await a.promise}catch(e){void a.destroy();throw e}},doc=await auf(),seite=(k,d=doc)=>d.getPage(Math.max(1,Math.min(d.numPages,k)));let mehr=null;
  // Viele gescannte Seiten ansehen: Jede geöffnete Kopie hat ihren eigenen Arbeiter, so entpacken mehrere zugleich.
  const kopien=n=>mehr||(mehr=Promise.all(Array.from({length:blob.size>6e7?0:Math.max(0,Math.min(n,(navigator.hardwareConcurrency||2)-1)-1)},()=>auf().catch(()=>null))).then(l=>[doc,...l.filter(Boolean)]));
  const male=async(k,r,lang,d)=>{const p=await seite(k,d),v=p.getViewport({scale:1}),s=Math.min(8,lang/Math.max(v.width*r.b,v.height*r.h)),vp=p.getViewport({scale:s,offsetX:-r.x*v.width*s,offsetY:-r.y*v.height*s}),c=flaeche(v.width*r.b*s,v.height*r.h*s),g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);await p.render({canvasContext:g,viewport:vp,intent:'print'}).promise;return c};
  // Geschlossen wird über den Auftrag (loadingTask): Er beendet auch den Arbeiter; doc.destroy gibt es in dieser Fassung nicht mehr.
  // Mit «print» wartet pdf.js nicht auf das nächste Bild des Fensters: Es malt weiter, wenn jemand den Tab wechselt.
  return {pdf:true,seiten:doc.numPages,kopien,blatt:async k=>{const v=(await seite(k)).getViewport({scale:1});return [v.width,v.height]},bild:(k,lang)=>male(k,{x:0,y:0,b:1,h:1},lang),ausschnitt:male,schliesse:()=>{void doc.loadingTask.destroy();void mehr?.then(l=>l.slice(1).forEach(d=>void d.loadingTask.destroy()))},
    // Höchstens 20.000 Zeichen je Seite: Pläne aus CAD tragen manchmal Millionen davon.
    text:async k=>{const l=(await seite(k)).streamTextContent().getReader();let y=null,t='';for(;;){const {value,done}=await l.read();if(done)break;for(const x of value.items){if(!('str' in x))continue;if(y!==null&&Math.abs(x.transform[5]-y)>2)t+='\n';else if(t&&!t.endsWith(' '))t+=' ';t+=x.str;y=x.transform[5]}if(t.length>2e4){void l.cancel(new Error('genug')).catch(()=>{});break}}return t.replace(/[ \t]+/g,' ').trim()}};
}

/* Die Planzeichnung unter vielen Seiten: weißes Blatt mit farbigem Baugebiet und blauen Baugrenzen. Große Blätter zuerst; ist eine Seite
   eindeutig, sucht das Office nicht weiter. 0: keine gefunden. */
async function planSeite(doc,{fortschritt=()=>{},halt=()=>false}={}){
  const l=[];for(let k=1;k<=Math.min(120,doc.seiten);k++){const b=await doc.blatt(k);l.push({k,a:b?b[0]*b[1]:0})}l.sort((a,b)=>b.a-a.a||a.k-b.k);let best={k:0,wert:0};
  for(const [i,{k}] of l.entries()){if(halt())break;fortschritt(i+1,l.length);const w=E.planWert(punkte(await doc.bild(k,440)));if(w>best.wert)best={k,wert:w};if(best.wert>3&&(l[i+1]?.a||0)<l[0].a*.9)break;if(i%6===5)await new Promise(r=>setTimeout(r))}
  return best.k;
}
// Der Maßstab, wenn er auf dem Blatt als Text steht («M 1:500», «1 / 1000»); mehrere verschiedene sagen nichts.
function massstabAus(t){const l=[...String(t||'').matchAll(/(?:^|[^\d.,])1\s*[:/]\s*(100|200|250|500|1000|1500|2000|2500|5000)(?![\d.,]*\d)/g)].map(m=>Number(m[1]));return new Set(l).size===1?l[0]:0}

/* Übersichtsbögen gescannter Seiten: je Bogen sieben Seitenköpfe untereinander, mit ihrer Nummer. Damit ordnet das Office die Seiten ein, bevor
   es liest. Schmal und einspaltig, weil das Modell große Bilder verkleinert: So bleibt eine Kopfzeile von acht Punkt lesbar. */
async function boegen(doc,seiten,{fortschritt=()=>{},halt=()=>false,fertig=()=>{}}={}){
  const out=[],teile=[],B=768,H=246,R=26,N=7;for(let a=0;a<seiten.length;a+=N)teile.push(seiten.slice(a,a+N));let n=0,naechster=0;
  // Mehrere Kopien des Dokuments arbeiten zugleich; jeder Bogen geht mit «fertig» sofort weiter, das Einordnen wartet nicht auf die letzten Seiten.
  await Promise.all((doc.kopien&&teile.length>1?await doc.kopien(4):[undefined]).map(async d=>{while(naechster<teile.length&&!halt()){
    const teil=teile[naechster++],c=flaeche(B,teil.length*(H+R)),g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.font='600 18px sans-serif';
    for(const [i,k] of teil.entries()){if(halt())return;const y=i*(H+R)+R,b=await doc.blatt(k),v=b?b[1]/b[0]:1.414,s=await doc.ausschnitt(k,{x:0,y:0,b:1,h:Math.min(1,H/(B*v))},Math.max(B,H),d);g.fillStyle='#e8e8e8';g.fillRect(0,y-R,B,R);g.fillStyle='#000';g.fillText('Seite '+k,8,y-7);g.drawImage(s,0,y,B,Math.min(H,B*s.height/s.width));fortschritt(++n,seiten.length)}
    const bogen={bild:jpeg(c),seiten:teil};out.push(bogen);fertig(bogen);
  }}));
  return out;
}

// ---------- Rechnen im Hintergrund ----------
let arbeiter=null,nr=0;const wartet=new Map();
function rechne(was,daten){
  const hier=()=>new Promise((ok,nein)=>setTimeout(()=>{try{ok(was==='fuelle'?E.fuelle(daten.bild,daten.x,daten.y,daten.opt):E.erkenne(daten.bild,daten.opt))}catch(e){nein(e)}},30));
  if(!window.Worker)return hier();
  try{if(!arbeiter){arbeiter=new Worker('./machbarkeit-erkennen.js?v=2');arbeiter.onmessage=e=>{const w=wartet.get(e.data?.nr);if(!w)return;wartet.delete(e.data.nr);if(e.data.fehler)w.nein(Error(e.data.fehler));else w.ok(e.data.ergebnis)};arbeiter.onerror=()=>{arbeiter=null;const l=[...wartet.values()];wartet.clear();for(const w of l)w.hier().then(w.ok,w.nein)}}
    return new Promise((ok,nein)=>{const n=++nr;wartet.set(n,{ok,nein,hier});arbeiter.postMessage({nr:n,was,...daten})})}catch{return hier()}
}
window.TBA_MB_UNTERLAGE={oeffne,istTiff,ausTiff,planSeite,massstabAus,boegen,jpeg,punkte,rechne};
})();
