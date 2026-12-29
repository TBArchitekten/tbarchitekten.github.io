/* TBA Office · Austausch, die Dateien (22.12.2026, Claude, Auftrag Edgar Martínez): Plan-PDF öffnen, ihren Text mit seiner Stelle
   auf dem Blatt lesen, Vorschaubilder malen, zwei Fassungen vergleichen, im Desktop des Projekts ablegen und als Paket (ZIP)
   herausgeben. Gelesen und verglichen wird auf dem eigenen Rechner. Kennt keine Ansicht; die Seite ist austausch.js. */
(()=>{
'use strict';
const PDFJS_ORDNER='https://cdn.jsdelivr.net/npm/pdfjs-dist@6.2.108/',BAU=PDFJS_ORDNER+'legacy/build/',PDF_DAZU={wasmUrl:PDFJS_ORDNER+'wasm/',cMapUrl:PDFJS_ORDNER+'cmaps/',cMapPacked:true,standardFontDataUrl:PDFJS_ORDNER+'standard_fonts/',iccUrl:PDFJS_ORDNER+'iccs/'};
const BUCKET='minds-work',K=window.TBA_PLANKOPF,V=window.TBA_PLANVERGLEICH,X=window.TBA_PROJEKTDOKUMENTE_EXPORT;
let lib=null;
async function pdfLib(){if(!lib){lib=import(BAU+'pdf.min.mjs').then(m=>{m.GlobalWorkerOptions.workerSrc=BAU+'pdf.worker.min.mjs';return m});lib.catch(()=>{lib=null})}return lib}
const s=v=>v===undefined||v===null?'':String(v),muss=r=>{if(r?.error)throw Error(r.error.message||s(r.error));return r?.data};
const leinwand=(b,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(b));c.height=Math.max(1,Math.round(h));return c};
const jpeg=(c,q)=>new Promise(r=>c.toBlob(r,'image/jpeg',q));
function kleiner(c,lang){const f=Math.min(1,lang/Math.max(c.width,c.height)),k=leinwand(c.width*f,c.height*f),g=k.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,k.width,k.height);return k}

/* Ein PDF: seiten, texte(k) mit Lage (Ursprung oben links, in Punkten), bild(k,lang) als Canvas, ausschnitt(k,{x,y,b,h},f) scharf in f Bildpunkten
   je Punkt (für die Skizze: malt nebenher und lässt sich abbrechen), schliesse(). */
async function oeffne(blob){
  const auf=(await pdfLib()).getDocument({data:new Uint8Array(await blob.arrayBuffer()),...PDF_DAZU});let doc;try{doc=await auf.promise}catch(e){void auf.destroy();throw e}
  const blatt=async k=>{const p=await doc.getPage(k),v=p.getViewport({scale:1});return {p,v}};
  return {seiten:doc.numPages,
    async texte(k=1){const {p,v}=await blatt(k),t=(await p.getTextContent()).items.filter(i=>'str' in i&&i.str.trim()).slice(0,40000).map(i=>{const [x,y]=v.convertToViewportPoint(i.transform[4],i.transform[5]);return {s:i.str.trim(),x,y,w:i.width||0,h:i.height||Math.hypot(i.transform[2],i.transform[3])||0}});return {texte:t,breite:v.width,hoehe:v.height}},
    async bild(k=1,lang=2000){const {p,v}=await blatt(k),f=Math.min(8,lang/Math.max(v.width,v.height)),vp=p.getViewport({scale:f}),c=leinwand(vp.width,vp.height),g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
      // Mit «print» malt pdf.js weiter, auch wenn jemand den Tab wechselt.
      await p.render({canvasContext:g,viewport:vp,intent:'print',background:'rgb(255,255,255)'}).promise;return c},
    async groesse(k=1){const {v}=await blatt(k);return {breite:v.width,hoehe:v.height}},
    // Dateien im PDF: Eine E-Rechnung steckt als XML darin.
    async anhaenge(){
      const x=await doc.getAttachments().catch(()=>null),l=[];for(const [k,d] of x?(x instanceof Map?[...x]:Object.entries(x)).slice(0,20):[]){const bytes=d?.content??await doc.getAttachmentContent?.(k).catch(()=>null);if(bytes?.length)l.push({name:String(d?.filename||d?.rawFilename||k),bytes})}return l;
    },
    ausschnitt(k,{x,y,b,h},f){const c=leinwand(b*f,h*f);let r=null,aus=false;return {bild:c,abbrechen(){aus=true;r?.cancel()},ende:(async()=>{const {p}=await blatt(k);if(aus)return null;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);r=p.render({canvasContext:g,viewport:p.getViewport({scale:f,offsetX:-x*f,offsetY:-y*f}),background:'rgb(255,255,255)'});try{await r.promise;return c}catch(e){if(aus||e?.name==='RenderingCancelledException')return null;throw e}})()}},
    // Über den Auftrag: Er beendet auch den Arbeiter; doc.destroy gibt es in dieser Fassung von pdf.js nicht mehr.
    schliesse(){void auf.destroy()}};
}
// Plankopf, Räume und Vorschaubilder einer Plandatei; seite: welches Blatt
async function lies(datei,{kennungen=[],nurText=false,seite=1}={}){
  const pdf=await oeffne(datei);
  try{
    const t=await pdf.texte(seite),kopf=K.lesen({...t,datei:datei.name,kennungen}),raeume=K.raeume(t.texte).slice(0,80);
    return {kopf,raeume,seiten:pdf.seiten,breite:t.breite,hoehe:t.hoehe,bild:nurText?null:await pdf.bild(seite,2800)};
  }finally{pdf.schliesse()}
}
/* Ein PDF eines anderen Büros, Blatt für Blatt (oft stecken alle Pläne in einer Datei): jeBlatt bekommt {seite,seiten,kopf,texte,raeume,
   breite,hoehe,bild()} und sagt mit false, dass die übrigen Blätter niemand braucht. */
async function blaetter(datei,jeBlatt,{kennungen=[],hoechstens=60}={}){
  const pdf=await oeffne(datei);
  try{for(let k=1;k<=Math.min(pdf.seiten,hoechstens);k++){const t=await pdf.texte(k);if(await jeBlatt({seite:k,seiten:pdf.seiten,...t,kopf:K.lesen({...t,datei:datei.name,kennungen,fremd:true}),raeume:K.raeume(t.texte).slice(0,80),bild:()=>pdf.bild(k,2800)})===false)break}return pdf.seiten}finally{pdf.schliesse()}
}
/* Der Text eines Schriftstücks: PDF, Word, E-Mail (.msg, .eml) oder Text; '' bei einem Scan. Alles auf dem eigenen Rechner. */
async function text(datei,{hoechstens=60000}={}){
  const P=window.TBA_POST,B=window.TBA_BESPRECHUNG,n=s(datei.name).toLowerCase(),b=new Uint8Array(await datei.arrayBuffer()),als=x=>new TextDecoder().decode(x);
  if(/\.pdf$/.test(n)){const pdf=await oeffne(datei),l=[];try{for(let k=1,z=0;k<=pdf.seiten&&z<hoechstens;k++){const t=B.zeilenAus((await pdf.texte(k)).texte);l.push(...t);z+=t.join(' ').length}}finally{pdf.schliesse()}return l.join('\n').slice(0,hoechstens)}
  if(/\.docx$/.test(n)){const x=(await P.zip(b)).find(q=>q.name==='word/document.xml');if(!x)throw Error('kein Word-Dokument');return B.wordText(als(x.bytes)).slice(0,hoechstens)}
  const a=P.art(datei.name,b);if(a==='msg'||a==='eml'){const m=a==='msg'?P.msg(b):P.eml(b);return [m.betreff,[m.von?.name||m.von?.email,m.datum&&m.datum.split('-').reverse().join('.')].filter(Boolean).join(', '),'',m.text].join('\n').trim().slice(0,hoechstens)}
  if(/\.(txt|md)$/.test(n))return als(b).slice(0,hoechstens);throw Error('Format unbekannt');
}
// Das Blatt in Graustufen, breite Punkte breit: für plan-lage.js
function inGrau(bild,breite){const c=leinwand(breite,bild.height*breite/bild.width),g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(bild,0,0,c.width,c.height);return {g:alsGrau(c),w:c.width,h:c.height}}
async function vorschau(c){return [await jpeg(c,.84),await jpeg(kleiner(c,720),.78)]}
const alsGrau=c=>V.grau(c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height).data);
// Zwei Bilder auf dieselbe Größe bringen; ein anderes Blattformat lässt sich nicht vergleichen.
function gleichGross(a,b,lang){const n=kleiner(b,lang);if(Math.abs(a.width/a.height-b.width/b.height)>.02)return null;const o=leinwand(n.width,n.height),g=o.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.fillStyle='#fff';g.fillRect(0,0,o.width,o.height);g.drawImage(a,0,0,o.width,o.height);return [o,n]}
/* alt, neu: {bild (Canvas), raeume, breite}. → {anders,anteil,boxen,raeume,vermerk} ohne Bilder; die Stellen in Anteilen des Blatts. */
function vergleiche(alt,neu){
  const p=gleichGross(alt.bild,neu.bild,1600);if(!p)return {anders:true,anteil:1,boxen:[],raeume:V.raumVergleich(alt.raeume,neu.raeume),vermerk:'Blattformat geändert'};
  const [a,b]=p,w=b.width,h=b.height,r=V.stellen(alsGrau(a),alsGrau(b),w,h),rv=alt.raeume.length&&neu.raeume.length?V.raumVergleich(alt.raeume,neu.raeume):null,f=w/neu.breite,namen=V.orte(r.boxen,neu.raeume.map(x=>({...x,x:x.x*f,y:x.y*f})));
  const raumAnders=!!rv&&(rv.geaendert.length+rv.neu.length+rv.weg.length+rv.umbenannt.length)>0,anders=r.boxen.length>0||raumAnders;
  return {anders,anteil:Math.round(r.anteil*1000)/1000,boxen:r.boxen.slice(0,60).map(x=>({x:x.x/w,y:x.y/h,w:x.w/w,h:x.h/h,art:x.art})),raeume:rv,vermerk:anders?V.vermerk({raeume:rv,boxen:r.boxen,namen,anteil:r.anteil}):''};
}
// Das Überlagern für die große Ansicht
function ueberlagert(altBild,neuBild,lang=2600){
  const p=gleichGross(altBild,neuBild,lang);if(!p)return null;const [a,b]=p,w=b.width,h=b.height,ga=alsGrau(a),gb=alsGrau(b),v=V.versatz(ga,gb,w,h),c=leinwand(w,h);
  c.getContext('2d').putImageData(new ImageData(V.ueberlagern(ga,gb,w,h,v),w,h),0,0);return c;
}

// ---------- Desktop des Projekts ----------
const sicher=n=>s(n||'datei').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9._-]+/g,'-').replace(/^[-.]+|[-.]+$/g,'').slice(0,120)||'datei',zufall=()=>Date.now()+'-'+Math.random().toString(36).slice(2,8);
// Ein Name, den es im Ordner schon gibt: der zweite heißt «… (2)», bei einem Entwurf vor dem Zusatz.
const vergeben=r=>r?.error?.code==='23505'||/duplicate key/i.test(s(r?.error?.message)),gezaehlt=(name,i)=>{const n=s(name).replace(/[/\\:]+/g,' ').slice(0,110);return i<2?n:n.replace(/( \((?:in Vorbereitung|noch nicht eingetragen)\))?$/,m=>' ('+i+')'+m)};
async function gleichnamiger(sb,projekt,eltern,name){const q=sb.from('minds_work_folders').select('id').eq('project_id',projekt).eq('name',name).limit(1);return (muss(await(eltern?q.eq('parent_id',eltern):q.is('parent_id',null)))||[])[0]?.id||null}
async function ordner(sb,projekt,pfad){
  let eltern=null;
  for(const name of pfad){
    let id=await gleichnamiger(sb,projekt,eltern,name);
    // Legt ihn gerade jemand anderes an, ist es derselbe.
    if(!id){const r=await sb.from('minds_work_folders').insert({project_id:projekt,parent_id:eltern,name,sort_order:0}).select('id').single();id=r.error?vergeben(r)?await gleichnamiger(sb,projekt,eltern,name):null:r.data.id;if(!id)throw Error(r.error?.message||'Der Ordner «'+name+'» lässt sich nicht anlegen')}
    eltern=id;
  }
  return eltern;
}
async function hatOrdner(sb,projekt,name){return ((muss(await sb.from('minds_work_folders').select('id').eq('project_id',projekt).is('parent_id',null).eq('name',name).limit(1))||[]).length>0)}
/* Jeder Entwurf hat seinen eigenen Ordner. Hieße er wie ein anderer (zwei Lieferungen an einem Tag), bekommt er eine Nummer; benutzt wird
   nur wieder, was ein abgebrochener Versuch leer liegen ließ. da: der bisherige, solange es ihn gibt; belegt(id): gehört er einem anderen? */
async function eigenerOrdner(sb,projekt,{da=null,pfad,name,belegt}){
  if(da&&muss(await sb.from('minds_work_folders').select('id').eq('id',da).maybeSingle()))return da;
  const eltern=await ordner(sb,projekt,pfad);
  for(let i=1;i<40;i++){
    const n=gezaehlt(name,i),id=await gleichnamiger(sb,projekt,eltern,n);
    if(id){if(!await belegt(id)&&!muss(await sb.from('minds_work_files').select('id').eq('folder_id',id).limit(1))?.length)return id;continue}
    const r=await sb.from('minds_work_folders').insert({project_id:projekt,parent_id:eltern,name:n,sort_order:0}).select('id').single();
    if(!r.error)return r.data.id;if(!vergeben(r))throw Error(r.error.message);
  }
  throw Error('Der Ordner «'+name+'» lässt sich nicht anlegen');
}
// Der Ordner heißt, was geschehen ist. Ist das Netz weg, geht es nicht weiter: Sonst stünde «in Vorbereitung» an einer Ausgabe, die schon draußen ist.
async function benennen(sb,id,name,eltern=null){
  for(let i=1;i<40;i++){
    const r=await sb.from('minds_work_folders').update({name:gezaehlt(name,i),...(eltern?{parent_id:eltern}:{})}).eq('id',id);
    if(!r.error)return;if(window.TBA_NETZ?.riss(r))throw Error(r.error.message);
    if(!vergeben(r))return console.warn('Ordner',r.error);
  }
}
async function ablegen({sb,ich,projekt,ordnerId,blob,name,meta={}}){
  const typ=blob.type||({pdf:'application/pdf',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})[s(name).split('.').pop().toLowerCase()]||'application/octet-stream',pfad=ich+'/'+projekt+'/'+(ordnerId||'root')+'/'+zufall()+'-'+sicher(name);
  muss(await sb.storage.from(BUCKET).upload(pfad,blob,{contentType:typ,upsert:false}));
  const r=await sb.from('minds_work_files').insert({project_id:projekt,folder_id:ordnerId||null,name,mime_type:typ,size_bytes:blob.size,storage_path:pfad,source_kind:typ.startsWith('image/')?'image':/pdf|word|sheet|excel|presentation|text/.test(typ)?'document':'file',metadata:{last_modified:blob.lastModified||null,...meta}}).select('id').single();
  if(r.error){await sb.storage.from(BUCKET).remove([pfad]).catch(()=>{});throw Error(r.error.message)}
  return {id:r.data.id,pfad};
}
// Was das Office selbst erzeugt (Planliste, Protokoll), gibt es je Ausgabe und Gespräch einmal: Was ein abgebrochener Versuch liegen ließ, kommt weg.
const mitMerkmal=(sb,projekt,meta)=>{let q=sb.from('minds_work_files').select('id,name,storage_path').eq('project_id',projekt);for(const [k,v] of Object.entries(meta))q=q.eq('metadata->>'+k,String(v));return q.limit(80)};
/* Was jemand inzwischen im Desktop gelöscht hat, führt der Entwurf noch. → null, wenn alles da ist oder es sich nicht nachsehen lässt; sonst
   {plaene,unterlagen} ohne das Gelöschte und die Namen (Durchsicht, 23.12.2026). Fragen darf nur, wer im Team ist: Andere sehen keine Datei. */
async function verschwunden(sb,{plaene=[],unterlagen=[]}){
  const ids=[...new Set([...plaene.filter(p=>!p.liest),...unterlagen].flatMap(p=>[p.datei_id,...(p.austausch||[]).map(d=>d.datei_id)]).filter(Boolean))],da=new Set();if(!ids.length)return null;
  for(let i=0;i<ids.length;i+=80){const r=await sb.from('minds_work_files').select('id').in('id',ids.slice(i,i+80));if(r.error||!r.data)return null;for(const f of r.data)da.add(f.id)}
  if(da.size===ids.length)return null;
  const namen=[],gibt=d=>{if(!d.datei_id||da.has(d.datei_id))return true;namen.push(s(d.name||d.titel));return false},bleibt=l=>l.filter(p=>p.liest||gibt(p)).map(p=>(p.austausch||[]).some(d=>d.datei_id&&!da.has(d.datei_id))?{...p,austausch:p.austausch.filter(gibt)}:p);
  return {plaene:bleibt(plaene),unterlagen:bleibt(unterlagen),namen};
}
// Nach einem Abriss kann eine Datei zweimal da sein. Es bleibt die, die der Entwurf kennt; eine andere gleichen Namens aus demselben Entwurf kommt weg.
async function reste(sb,projekt,meta,dateien){
  const kennt=new Set(dateien.map(d=>d.datei_id).filter(Boolean)),namen=new Set(dateien.map(d=>d.name));
  for(const f of (await mitMerkmal(sb,projekt,meta)).data||[])if(!kennt.has(f.id)&&namen.has(f.name))await entfernen(sb,{datei_id:f.id,pfad:f.storage_path}).catch(()=>{});
}
async function erzeugtes(x){
  const alt=(await mitMerkmal(x.sb,x.projekt,x.meta)).data||[],d=await ablegen(x);for(const f of alt)void entfernen(x.sb,{datei_id:f.id,pfad:f.storage_path}).catch(()=>{});return d;
}
// Ein Vorschaubild ist eine Hilfe: Fehlt es, ist der Plan trotzdem da.
async function vorschauAblegen({sb,ich,projekt,gross,klein,name}){
  if(!gross)return null;const pfad=ich+'/'+projekt+'/vorschau/'+zufall()+'-'+sicher(s(name).replace(/\.[^.]+$/,''))+'_v.jpg';
  try{for(const [p,b] of [[pfad,gross],[pfad.slice(0,-4)+'_k.jpg',klein]])if(b)muss(await sb.storage.from(BUCKET).upload(p,b,{contentType:'image/jpeg',upsert:false}))}catch(e){console.warn('Vorschau',e);return null}
  return pfad;
}
// Nimmt eine Datei des Entwurfs wieder heraus: Zeile, Datei und Vorschau.
async function entfernen(sb,{datei_id,pfad,vorschau_pfad}){
  if(datei_id)muss(await sb.from('minds_work_files').delete().eq('id',datei_id));
  const l=[pfad,vorschau_pfad,vorschau_pfad&&vorschau_pfad.slice(0,-4)+'_k.jpg'].filter(Boolean);if(l.length)await sb.storage.from(BUCKET).remove(l).catch(()=>{});
}
async function laden(sb,datei_id){const f=muss(await sb.from('minds_work_files').select('id,name,mime_type,size_bytes,storage_path').eq('id',datei_id).maybeSingle());if(!f)throw Error('Die Datei liegt nicht mehr im Desktop.');const {data,error}=await sb.storage.from(BUCKET).download(f.storage_path);if(error||!data)throw Error('«'+f.name+'» lässt sich nicht laden.');return {...f,blob:data}}
async function adressen(sb,pfade){const l=[...new Set(pfade.filter(Boolean))],m=new Map();if(!l.length)return m;const {data}=await sb.storage.from(BUCKET).createSignedUrls(l,3600);for(const x of data||[])if(x.signedUrl)m.set(x.path,x.signedUrl);return m}

/* Was noch läuft (Dateien lesen und ablegen, auf die KI warten), gehört zu seinem Entwurf, nicht zur Ansicht: Wer inzwischen weitergeht, lässt
   es laufen, und es steht danach im Entwurf. von(id) ist der Entwurf, solange an ihm gearbeitet wird: Wer ihn wieder öffnet, bekommt ihn.
   sichere(z) schreibt einen Entwurf, den gerade niemand offen hat, und sagt, ob es ging; ohne Netz versucht er es weiter. */
function unterwegs(sichere){
  const lauf=new Map(),warten=[],pause=ms=>window.TBA_NETZ?window.TBA_NETZ.pause(ms):new Promise(ok=>setTimeout(ok,ms));
  const sichern=z=>z.sichert=(z.sichert||Promise.resolve()).then(async()=>{for(let i=0;i<60&&!z.weg;i++){if(await Promise.resolve(z).then(sichere).catch(x=>{console.warn('Sichern',x);return false}))return;await pause(5000)}});
  return {sichern,von:id=>lauf.get(id)?.z||null,arbeitet:()=>lauf.size>0,zuEnde:()=>lauf.size?new Promise(ok=>warten.push(ok)):Promise.resolve(),
    async tun(z,offen,fn){
      const l=lauf.get(z.id)||{z,n:0};l.n++;lauf.set(z.id,l);
      try{return await fn()}finally{if(!offen())await sichern(z);if(!--l.n){lauf.delete(z.id);if(!lauf.size)for(const ok of warten.splice(0))ok()}}
    }};
}

// ---------- Paket ----------
// dateien: [{name,blob,ordner}] → ZIP als Blob; gleiche Namen bekommen eine Nummer.
async function paket(dateien){
  const da=new Set(),l=[];for(const d of dateien){let n=(d.ordner?d.ordner+'/':'')+d.name,i=2;while(da.has(n))n=(d.ordner?d.ordner+'/':'')+d.name.replace(/(\.[^.]+)?$/,m=>' ('+(i++)+')'+m);da.add(n);l.push({name:n,daten:new Uint8Array(await d.blob.arrayBuffer())})}
  return new Blob([X.zip(l)],{type:'application/zip'});
}
function herunter(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}
window.TBA_AUSTAUSCH_DATEIEN={oeffne,lies,blaetter,text,inGrau,leinwand,vorschau,vergleiche,ueberlagert,ordner,hatOrdner,eigenerOrdner,benennen,ablegen,erzeugtes,reste,verschwunden,vorschauAblegen,entfernen,laden,adressen,unterwegs,paket,herunter,sicher,kleiner};
})();
