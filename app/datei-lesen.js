/* TBA Office · Dateien lesen, im Browser (23.12.2026, Claude; Edgar Martínez: «podías cambiarlo para que siempre funcione y pueda leer
   todo»). Wer das Office am Rechner offen hat, liest nebenbei, was in den eigenen Projekten noch niemand gelesen hat: PDF, Word,
   PowerPoint, E-Mails und Bilder, gleich wie groß. Der Text kommt aus der Datei selbst, Seite für Seite, vollständig und ohne Kosten; nur
   Scans, Fotos und Zeichnungen sieht dazu ein Modell (office-datei-lesen). Kommt nach zehn Minuten kein Browser dazu, liest der Server.
   Danach kommen die PDFs, die bisher nur ein Modell gelesen hat: Auf Plänen fehlen dort die Maße, bei langen Scans die letzten Seiten.
   Rechnen: datei-lesen-kern.js. Speichern: office_datei_lesen_ablegen, einmal je Fassung der Datei. */
(()=>{
'use strict';
const K=window.TBA_DATEI_LESEN_KERN;if(!K)return;
const PDFJS_ORDNER='https://cdn.jsdelivr.net/npm/pdfjs-dist@6.2.108/',BAU=PDFJS_ORDNER+'legacy/build/',PDF_DAZU={wasmUrl:PDFJS_ORDNER+'wasm/',cMapUrl:PDFJS_ORDNER+'cmaps/',cMapPacked:true,standardFontDataUrl:PDFJS_ORDNER+'standard_fonts/',iccUrl:PDFJS_ORDNER+'iccs/'};
const BUCKET='minds-work',LESER='browser-datei-1',sb=()=>window.MINDS_SUPABASE,pause=ms=>new Promise(r=>setTimeout(r,ms));
let lib=null;
async function pdfLib(){if(!lib){lib=import(BAU+'pdf.min.mjs').then(m=>{m.GlobalWorkerOptions.workerSrc=BAU+'pdf.worker.min.mjs';return m});lib.catch(()=>{lib=null})}return lib}
// Endgültig: Ein zweiter Versuch hilft nicht.
const nie=t=>Object.assign(Error(t),{endgueltig:true});
// Solange jemand tippt oder klickt, wartet das Lesen, höchstens eine Minute je Seite.
let bewegt=0;for(const e of ['pointerdown','keydown','wheel'])window.addEventListener(e,()=>{bewegt=Date.now()},{capture:true,passive:true});
async function ruhig(){for(let i=0;i<40&&!document.hidden&&Date.now()-bewegt<2500;i++)await pause(1500)}
const leinwand=(b,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(b));c.height=Math.max(1,Math.round(h));return c};
const alsAdresse=(c,q=.82)=>new Promise((gut,schlecht)=>c.toBlob(b=>{if(!b)return schlecht(Error('Bild'));const r=new FileReader();r.onload=()=>gut(r.result);r.onerror=()=>schlecht(Error('Bild'));r.readAsDataURL(b)},'image/jpeg',q));
// Eine leere Seite hat keine Tinte: höchstens ein paar Staubkörner.
function leer(c){const d=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]+d[i+1]+d[i+2]<705)n++;return n<c.width*c.height*.0004}

/* ansehen(seiten) → [{seite,text,dargestellt}]; was das Modell zu einer Gruppe nicht sagen kann, fehlt. Zweimal hintereinander nichts:
   dann ist es gerade nicht zu erreichen, und niemand fragt weiter. */
async function mitModell(seiten,liste,bilder,{ansehen,melde}){
  let aus=0,n=0;const je=new Map(seiten.map(x=>[x.seite,x]));
  for(const g of K.gruppen(liste.map(q=>({...q,bilder:K.teile(je.get(q.seite),q.aufgabe).length})))){
    if(aus<2){
      const frage=[];for(const q of g){const x=je.get(q.seite);frage.push({seite:q.seite,aufgabe:q.aufgabe,...(q.aufgabe==='zeigen'?{vorhanden:x.text.slice(0,1500)}:{}),bilder:await bilder(x,q.aufgabe)})}
      let r=null;for(const p of [3000,0]){try{r=await ansehen(frage);break}catch(e){if(e.endgueltig)throw e;if(!p)console.info('Seiten ansehen',e.message);else await pause(p)}}
      aus=r?0:aus+1;
      for(const q of r||[]){const x=je.get(q.seite);if(!x)continue;if(K.aufgabe(x)==='lesen'){x.text=q.text;x.vomModell=true}x.dargestellt=q.dargestellt;x.gesehen=true}
    }
    n+=g.length;melde?.('Seite '+n+' von '+liste.length+' ansehen');
  }
  // Was offen blieb: gefragt und keine Antwort («modell»), oder mehr Seiten, als das Modell ansieht («mehr»).
  const gefragt=new Set(liste.map(q=>q.seite));for(const x of seiten)if(!x.leer&&!x.gesehen&&K.aufgabe(x)==='lesen')x.fehlt=gefragt.has(x.seite)?'modell':'mehr';
  return seiten;
}
async function pdf(blob,hilfe){
  // Geschlossen wird über den Auftrag: Er beendet auch den Arbeiter. doc.destroy gibt es in dieser Fassung von pdf.js nicht mehr, und jede
  // gelesene Datei blieb ganz im Speicher, bis jemand den Tab schloss (24.12.2026).
  const auf=(await pdfLib()).getDocument({data:new Uint8Array(await blob.arrayBuffer()),...PDF_DAZU});let doc;try{doc=await auf.promise}
  catch(e){void auf.destroy();if(/password/i.test(e?.name+' '+e?.message))throw nie('Mit Kennwort geschützt');if(/invalid|corrupt|missing pdf/i.test(e?.name+' '+e?.message))throw nie('Die Datei ist beschädigt');throw e}
  try{
    const seiten=[];
    // aus: der Ausschnitt in Anteilen des Blatts. Mit «print» malt pdf.js weiter, auch wenn jemand den Tab wechselt.
    const male=async(n,lang,aus={x:0,y:0,w:1,h:1})=>{const p=await doc.getPage(n),v=p.getViewport({scale:1}),b=v.width*aus.w,h=v.height*aus.h,f=Math.min(6,lang/Math.max(b,h)),c=leinwand(b*f,h*f),g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
      await p.render({canvasContext:g,viewport:p.getViewport({scale:f,offsetX:-aus.x*v.width*f,offsetY:-aus.y*v.height*f}),intent:'print',background:'rgb(255,255,255)'}).promise;p.cleanup();return c};
    for(let n=1;n<=doc.numPages;n++){
      await ruhig();const p=await doc.getPage(n),v=p.getViewport({scale:1}),x={seite:n,text:K.seitenText((await p.getTextContent()).items),breite:v.width,hoehe:v.height};p.cleanup();
      if(K.aufgabe(x)==='lesen'&&leer(await male(n,300)))x.leer=true;
      seiten.push(x);hilfe.melde?.('Seite '+n+' von '+doc.numPages);if(n%4===0)await pause(0);
    }
    // Ein Scan, den ein Modell schon ganz gelesen hat, würde nur noch einmal dasselbe.
    if(hilfe.nurText&&!seiten.some(x=>!x.leer&&K.aufgabe(x)!=='lesen'))throw nie('Schon gelesen');
    await mitModell(seiten,K.fuerDasModell(seiten),async(x,auf)=>{const l=[];for(const t of K.teile(x,auf)){await ruhig();l.push(await alsAdresse(await male(x.seite,1800,t)))}return l},hilfe);
    return {seiten,gesamt:doc.numPages};
  }finally{void auf.destroy()}
}
async function bild(blob,hilfe){
  let b;try{b=await createImageBitmap(blob,{imageOrientation:'from-image'})}catch{throw nie('Dieses Bild kann der Browser nicht öffnen')}
  // Ein großer Scan wird wie ein großes Blatt in Teilen gelesen.
  const x={seite:1,text:'',breite:b.width>3000||b.height>3000?2000:1000,hoehe:1},stueck=t=>{const w=b.width*t.w,h=b.height*t.h,f=Math.min(1,1800/Math.max(w,h)),c=leinwand(w*f,h*f),g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.imageSmoothingQuality='high';g.drawImage(b,b.width*t.x,b.height*t.y,w,h,0,0,c.width,c.height);return alsAdresse(c)};
  await mitModell([x],[{seite:1,aufgabe:'lesen'}],async(y,auf)=>{const l=[];for(const t of K.teile(y,auf))l.push(await stueck(t));return l},hilfe);b.close?.();
  return {seiten:[{seite:0,text:x.text,dargestellt:x.dargestellt,vomModell:true,...(x.fehlt?{fehlt:x.fehlt}:{})}],gesamt:1};
}
// ZIP, E-Mail und Word liest das Office schon im Austausch; geladen wird es erst, wenn so eine Datei kommt.
const geladen=new Map(),skript=q=>{if(!geladen.has(q))geladen.set(q,new Promise((gut,schlecht)=>{const x=document.createElement('script');x.src=q;x.onload=gut;x.onerror=()=>{geladen.delete(q);schlecht(Error('Netz'))};document.head.append(x)}));return geladen.get(q)};
async function schrift(blob,name,art){
  const b=new Uint8Array(await blob.arrayBuffer()),als=x=>new TextDecoder().decode(x),eins=text=>({seiten:[{seite:0,text}],gesamt:1});
  if(art==='text')return eins(als(b));
  if(!window.TBA_POST)await skript('../post-kern.js?v=2');const P=window.TBA_POST;
  if(art==='mail'){const m=P.art(name,b)==='msg'?P.msg(b):P.eml(b);return eins([m.betreff,['Von: '+(m.von?.name||m.von?.email||''),m.datum].filter(Boolean).join(', '),m.text,m.anhaenge?.length&&'Anhänge: '+m.anhaenge.map(a=>a.name).join(', ')].filter(Boolean).join('\n\n'))}
  let z;try{z=await P.zip(b)}catch{throw nie('Die Datei ist beschädigt')}
  if(art==='folien'){const l=K.folien(z,als);return {seiten:l,gesamt:l.length}}
  if(!window.TBA_BESPRECHUNG)await skript('../besprechung-kern.js?v=5');const t=K.wort(z,als,window.TBA_BESPRECHUNG.wordText);if(t===null)throw nie('Die Datei ist beschädigt');return eins(t);
}
/* Eine Datei lesen. hilfe: {ansehen,melde,nurText} → {seiten,gesamt} */
async function lies(blob,name,hilfe={}){const a=K.art(name);if(a==='pdf')return pdf(blob,hilfe);if(a==='bild')return bild(blob,hilfe);if(a)return schrift(blob,name,a);throw nie('Kein Leser für dieses Format')}
const sha=async blob=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()))].map(x=>x.toString(16).padStart(2,'0')).join('');

/* ---------- Nebenbei ---------- */
const sag=(f,text,fertig=false)=>{try{window.dispatchEvent(new CustomEvent('office:datei-lesen',{detail:{id:f.id,name:f.name,text,fertig}}))}catch{}};
async function eine(f,nochmal=false){
  const S=sb(),n=await S.rpc('office_datei_lesen_beginnen',{p_file:f.id,p_nochmal:nochmal});if(n.error)throw n.error;if(!n.data)return false;
  try{
    sag(f,'Wird gelesen …');const d=await S.storage.from(BUCKET).download(f.storage_path);if(d.error||!d.data)throw Error('Die Datei lässt sich nicht laden');
    const hilfe={nurText:f.vorher==='ganz',melde:t=>sag(f,'Wird gelesen: '+t),async ansehen(seiten){const r=await S.functions.invoke('office-datei-lesen',{body:{action:'seiten',file_id:f.id,seiten}});if(r.error||!r.data?.seiten)throw Error('Das Modell antwortet nicht');return r.data.seiten}};
    const r=await lies(d.data,f.name,hilfe),fehlt=r.seiten.filter(x=>x.fehlt==='modell').length;
    // Konnte das Modell gerade nicht hinsehen, ist es später noch einmal dran; beim dritten Mal gilt, was da ist.
    if(fehlt&&(n.data<3||fehlt===r.seiten.length))throw Error('Scans und Bilder ließen sich gerade nicht ansehen');
    const g=K.segmente(r.seiten,{gesamt:r.gesamt});if(!g.segmente.length)throw nie('Kein Text und nichts zu erkennen');
    const a=await S.rpc('office_datei_lesen_ablegen',{p_file:f.id,p:{fassung:await sha(d.data),leser:LESER,umfang:g.umfang,seitenangabe:g.seitenangabe,segmente:g.segmente,angaben:g.angaben}});if(a.error)throw a.error;
    sag(f,'Gelesen',true);return true;
  }catch(e){
    const t=String(e?.message||e).slice(0,160);console.info('Datei lesen',f.id,t);sag(f,f.vorher?'Gelesen':e?.endgueltig?t:'Wird noch gelesen',true);
    try{await S.rpc('office_datei_lesen_gescheitert',{p_file:f.id,p_grund:t,p_endgueltig:!!e?.endgueltig,p_pause:/ansehen|Modell/.test(t)?180:60})}catch{}return false;
  }
}
// Nur am Rechner: Ein Telefon soll dafür weder Speicher noch Datenvolumen hergeben. Von mehreren Fenstern liest eines.
const amRechner=()=>navigator.onLine!==false&&matchMedia('(min-width:1000px) and (pointer:fine)').matches&&!(navigator.deviceMemory&&navigator.deviceMemory<4)&&!navigator.connection?.saveData;
let laeuft=false,uhr=0;
async function runde(){
  clearTimeout(uhr);if(laeuft)return;let naechste=5*60000;
  if(amRechner()&&sb()){
    laeuft=true;
    const lesen=async frei=>{
      if(frei===null)return;
      for(let i=0;i<40;i++){
        const r=await sb().rpc('office_dateien_zu_lesen',{p_limit:1});if(r.error){naechste=30*60000;return}
        const f=r.data?.[0];if(!f)return;await eine(f);await pause(1500);
      }
    };
    try{await(navigator.locks?.request?navigator.locks.request('tba-datei-lesen',{ifAvailable:true},lesen):lesen())}catch(e){console.info('Dateien lesen',e?.message||e)}finally{laeuft=false}
  }
  uhr=setTimeout(()=>void runde(),naechste);
}
const gleich=(ms=12000)=>{clearTimeout(uhr);uhr=setTimeout(()=>void runde(),ms)};
let an=false;window.addEventListener('office:member',()=>{if(!an){an=true;gleich(45000)}});
window.TBA_DATEI_LESEN={lies,gleich,runde,sha,amRechner,jetzt:f=>eine(f,true)};
})();
