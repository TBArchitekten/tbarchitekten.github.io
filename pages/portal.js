/* Pages · die Projektseite für Bauherrschaft und Fachplanung, aufgebaut wie die erste Seite von Bernried (16.12.2026,
   Claude; Gari: «quiero que hagamos como lo habíamos hecho en el proyecto de Bernried … yo subía los documentos directos
   a página»). Eine Adresse für alle Projekte: jede Person meldet sich mit ihrem eigenen Zugang an (beim ersten Mal ein
   eigenes Passwort) und sieht die Projekte, für die sie einen Zugang hat. Zugänge mit der Rolle «Büro» (editor)
   bearbeiten direkt auf der Seite: Planstände, Pläne, Dokumente, Images, Timeline, Terminplan, Titelbild, 3D-Link,
   Kontakt. Die Datenbank entscheidet, wer was sieht und schreibt (Regeln im Projekt von Pages). Angelegt werden die
   Zugänge im TBA Office (Work → Pages). Die Vorschau mit der Anmeldung des Office liegt in vorschau.html. */
(() => {
'use strict';

const SUPABASE_URL='https://mmrteayudgywutghpdev.supabase.co';
const SUPABASE_KEY='sb_publishable_P4lOIuijwNF7oleGDoeAuQ_7OLJOaGV';
const BUCKET='project-hub';
const H=window.TBA_HUB;
const CATEGORY_UI={plaene:'Pläne',dokumente:'Dokumente'};
const DOCUMENT_KIND_LABELS={praesentation:'Präsentation',protokoll:'Protokoll',sonstiges:'Sonstiges'};
const TIMELINE_LABELS={planstand:'Planstand',versand:'Versand',besprechung:'Besprechung',eingang:'Eingang',entscheidung:'Entscheidung',other:'Sonstiges'};

const sb=supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{
  auth:{storageKey:'tba-hub-auth-v1',persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}
});
const $=id=>document.getElementById(id);

let session=null, membership=null, project=null;
let stands=[], documents=[], images=[], timelineEvents=[], timelineLinks=[], timelineFiles=[];
let projekte=[], mitgliedschaften=[], termine=[];
const selectedStand={plaene:null};
const signedCache=new Map();
let thumbnailPdfJsPromise=null;
const thumbnailJobs=new Map();
let thumbnailWorkers=0;
const thumbnailQueue=[];
const MAX_THUMBNAIL_WORKERS=2;

async function thumbnailPdfJs(){
  if(!thumbnailPdfJsPromise){
    thumbnailPdfJsPromise=Promise.race([
      import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs').then(mod=>{
        mod.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';
        return mod;
      }),
      new Promise((_,reject)=>setTimeout(()=>reject(new Error('PDF preview engine timeout')),12000))
    ]);
  }
  return thumbnailPdfJsPromise;
}

function canvasBlob(canvas,type='image/jpeg',quality=.82){
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Thumbnail conversion failed')),type,quality));
}

async function thumbnailFromPdfBytes(bytes){
  const pdfjs=await thumbnailPdfJs();
  const pdf=await pdfjs.getDocument({data:new Uint8Array(bytes),disableAutoFetch:true,disableStream:true}).promise;
  const page=await pdf.getPage(1);
  const base=page.getViewport({scale:1});
  const targetWidth=1200;
  const viewport=page.getViewport({scale:targetWidth/base.width});
  const canvas=document.createElement('canvas');
  canvas.width=Math.ceil(viewport.width);
  canvas.height=Math.ceil(viewport.height);
  const ctx=canvas.getContext('2d',{alpha:false});
  await page.render({canvasContext:ctx,viewport}).promise;
  const blob=await canvasBlob(canvas);
  await pdf.destroy();
  return blob;
}

async function persistPlanThumbnail(doc,blob){
  const path=`${project.slug}/documents/plaene/previews/${doc.id}.jpg`;
  const uploadResult=await sb.storage.from(BUCKET).upload(path,blob,{contentType:'image/jpeg',upsert:true});
  if(uploadResult.error)throw uploadResult.error;
  const updateResult=await sb.from('documents').update({thumbnail_path:path}).eq('id',doc.id);
  if(updateResult.error)throw updateResult.error;
  doc.thumbnail_path=path;
  signedCache.delete(path+'|');
  return path;
}

function enqueueThumbnail(doc,host,bytes=null){
  if(!isEditor()||doc.thumbnail_path)return;
  if(thumbnailJobs.has(doc.id)){
    thumbnailJobs.get(doc.id).hosts.add(host);
    return;
  }
  const job={doc,hosts:new Set([host]),bytes};
  thumbnailJobs.set(doc.id,job);
  thumbnailQueue.push(job);
  runThumbnailQueue();
}

function runThumbnailQueue(){
  while(thumbnailWorkers<MAX_THUMBNAIL_WORKERS&&thumbnailQueue.length){
    const job=thumbnailQueue.shift();
    thumbnailWorkers++;
    generateAndPersistThumbnail(job).finally(()=>{
      thumbnailWorkers--;
      thumbnailJobs.delete(job.doc.id);
      runThumbnailQueue();
    });
  }
}

async function generateAndPersistThumbnail(job){
  const {doc,hosts}=job;
  try{
    let bytes=job.bytes;
    if(!bytes){
      const url=await signedUrl(doc.file_path);
      const response=await fetch(url,{cache:'no-store'});
      if(!response.ok)throw new Error('PDF konnte nicht für Vorschau geladen werden.');
      bytes=await response.arrayBuffer();
    }
    const blob=await thumbnailFromPdfBytes(bytes);
    await persistPlanThumbnail(doc,blob);
    const objectUrl=URL.createObjectURL(blob);
    for(const host of hosts){
      if(!host.isConnected)continue;
      const img=document.createElement('img');
      img.alt=doc.title;
      img.src=objectUrl;
      host.replaceChildren(img);
      host.classList.add('preview-ready');
    }
    setTimeout(()=>URL.revokeObjectURL(objectUrl),60000);
  }catch(error){
    console.error('Thumbnail generation failed',doc.title,error);
    for(const host of hosts){
      if(host.isConnected)renderNativePdfPreview(host,doc);
    }
  }
}
function safe(value){return String(value??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}
function cleanName(name){return String(name||'file').normalize('NFKD').replace(/[^a-zA-Z0-9._-]+/g,'-').slice(0,180)}
function isEditor(){return membership?.role==='editor'}
function sleep(ms){return new Promise(resolve=>setTimeout(resolve,ms))}
function isJwtFutureError(error){
  return /jwt issued at future/i.test(String(error?.message||error||''));
}
async function withJwtFutureRetry(task,{attempts=5,delay=900}={}){
  let lastError;
  for(let i=0;i<attempts;i++){
    try{return await task()}
    catch(error){
      lastError=error;
      if(!isJwtFutureError(error)||i===attempts-1)throw error;
      await sleep(delay*(i+1));
    }
  }
  throw lastError;
}
function toast(message,error=false){
  const host=$('toast');host.textContent=message;host.classList.toggle('error',error);host.classList.remove('hidden');
  clearTimeout(toast.timer);toast.timer=setTimeout(()=>host.classList.add('hidden'),4200);
}
function formatDate(value){
  if(!value)return '';
  return new Date(value+'T12:00:00').toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'});
}
function formatStand(stand){
  return [stand.label,stand.stand_date?formatDate(stand.stand_date):''].filter(Boolean).join(' · ');
}
async function signedUrl(path,downloadName=''){
  if(!path)return '';
  if(/^https?:\/\//.test(path))return path;
  const key=path+'|'+downloadName;
  const hit=signedCache.get(key);
  if(hit&&hit.expires>Date.now())return hit.url;
  const options=downloadName?{download:downloadName}:undefined;
  const {data,error}=await sb.storage.from(BUCKET).createSignedUrl(path,3600,options);
  if(error)throw error;
  signedCache.set(key,{url:data.signedUrl,expires:Date.now()+50*60*1000});
  return data.signedUrl;
}
async function upload(file,folder){
  const path=`${project.slug}/${folder}/${crypto.randomUUID()}-${cleanName(file.name)}`;
  const {error}=await sb.storage.from(BUCKET).upload(path,file,{contentType:file.type||'application/octet-stream',upsert:false});
  if(error)throw error;
  return path;
}
async function removePath(path){
  if(!path)return;
  const {error}=await sb.storage.from(BUCKET).remove([path]);
  if(error)throw error;
}
function roleLabel(audience){
  return audience==='tba'?'Titus Bernhard Architekten':audience==='fachplaner'?'Fachplanung':'Bauherrschaft';
}

function showAuth(mode='login',text=''){
  $('authGate').classList.remove('hidden');
  $('appShell').classList.add('hidden');
  $('loginBox').classList.toggle('hidden',mode!=='login');
  $('passwordBox').classList.toggle('hidden',mode!=='passwort');
  $('authMessage').textContent=mode==='login'?text:'';
  $('passwordMessage').textContent='';
  document.title='Pages · Titus Bernhard Architekten';
}
function showApp(){
  $('authGate').classList.add('hidden');
  $('appShell').classList.remove('hidden');
  document.body.classList.toggle('editor-mode',isEditor());
  $('roleBadge').textContent=membership?.name||membership?.display_name||roleLabel(membership?.audience);
  $('roleMode').textContent=isEditor()?'Bearbeiten':'Lesen / Download';
  const wahl=$('projectSelect');
  wahl.replaceChildren(...projekte.map(p=>new Option(p.project_name||p.slug,p.id)));
  wahl.value=project.id;
  wahl.classList.toggle('hidden',projekte.length<2);
}
// Bereiche, die die Projektleitung im Office ausgeschaltet hat, fehlen für Bauherrschaft und Fachplanung auch in der
// Navigation (die Datenbank liefert sie ohnehin nicht). Das Büro sieht alles.
const BEREICH_DER_ANSICHT={plaene:'plaene',dokumente:'dokumente',terminplan:'termine',timeline:'verlauf'};
function ansichtSichtbar(view){
  if(isEditor())return true;
  const b=project?.bereiche||{},bereich=BEREICH_DER_ANSICHT[view];
  if(bereich&&b[bereich]===false)return false;
  if(view==='modell')return Boolean(H.sichererLink(project?.d5_url));
  return true;
}
function navigationAnpassen(){
  document.querySelectorAll('.site-nav button').forEach(b=>b.classList.toggle('hidden',!ansichtSichtbar(b.dataset.view)));
}
async function ownMemberships(userId){
  return withJwtFutureRetry(async()=>{
    const {data,error}=await sb.from('project_members').select('*').eq('user_id',userId).is('entfernt_am',null);
    if(error)throw error;
    return data||[];
  });
}
async function projektWaehlen(id){
  project=projekte.find(p=>p.id===id)||projekte[0];
  membership=mitgliedschaften.find(m=>m.project_id===project.id)||null;
  try{localStorage.setItem('tba-hub-projekt',project.id)}catch{}
  document.title=(project.project_name||'Projekt')+' · Pages';
  showApp();
  await loadAll();
}
async function routeSession(nextSession){
  session=nextSession;
  membership=null;project=null;projekte=[];mitgliedschaften=[];
  if(!session){showAuth('login');return}
  if(session.user?.user_metadata?.must_change_password){showAuth('passwort');return}
  mitgliedschaften=await ownMemberships(session.user.id);
  const ids=[...new Set(mitgliedschaften.map(m=>m.project_id))];
  const p=ids.length?await withJwtFutureRetry(async()=>{
    const {data,error}=await sb.from('projects').select('*').in('id',ids);
    if(error)throw error;
    return data||[];
  }):[];
  projekte=p.filter(x=>x.status!=='archiviert').sort((a,b)=>String(a.project_name||'').localeCompare(String(b.project_name||''),'de'));
  if(!projekte.length){
    await sb.auth.signOut();session=null;
    showAuth('login','Für diesen Zugang ist gerade kein Projekt freigegeben. Bitte wenden Sie sich an Ihre Projektleitung.');
    return;
  }
  const wunsch=new URLSearchParams(location.search).get('projekt');
  const gemerkt=(()=>{try{return localStorage.getItem('tba-hub-projekt')}catch{return null}})();
  const start=projekte.find(x=>x.slug===wunsch)||projekte.find(x=>x.id===gemerkt)||projekte[0];
  await projektWaehlen(start.id);
  let hash=location.hash.replace('#','');if(hash==='grundrisse'||hash==='schnitte')hash='plaene';
  showView(hash&&$('view-'+hash)&&ansichtSichtbar(hash)?hash:'landing');
}

async function loadAll(){
  signedCache.clear();
  const pid=project.id;
  const [standsRes,docsRes,imagesRes,eventsRes,linksRes,filesRes,termineRes]=await Promise.all([
    sb.from('document_stands').select('*').eq('project_id',pid).order('sort_order').order('stand_date',{ascending:false}),
    sb.from('documents').select('*').eq('project_id',pid).eq('is_published',true).order('sort_order'),
    sb.from('images').select('*').eq('project_id',pid).eq('is_published',true).order('sort_order'),
    sb.from('timeline_events').select('*').eq('project_id',pid).order('event_date',{ascending:false}).order('sort_order'),
    sb.from('timeline_event_documents').select('*'),
    sb.from('timeline_files').select('*').eq('project_id',pid).order('sort_order'),
    sb.from('hub_termine').select('titel,datum,hinweis').eq('project_id',pid)
  ]);
  for(const res of [standsRes,docsRes,imagesRes,eventsRes,linksRes,filesRes])if(res.error)throw res.error;
  termine=termineRes.error?[]:(termineRes.data||[]);
  stands=standsRes.data||[];documents=docsRes.data||[];images=imagesRes.data||[];timelineEvents=eventsRes.data||[];timelineLinks=linksRes.data||[];timelineFiles=filesRes.data||[];

  $('projectName').textContent=project.project_name;
  navigationAnpassen();
  await renderLanding();
  renderStandSection('plaene');
  renderGeneralDocuments();
  await renderImages();
  await renderSchedule();
  renderContact();
  renderTimeline();
  $('modelFrame').src=H.sichererLink(project.d5_url)||'about:blank';
  $('modelUrlInput').value=project.d5_url||'';
  $('projectNameInput').value=project.project_name||'';
}

async function renderLanding(){
  const img=$('landingImage');
  if(project.landing_path){
    try{img.src=await signedUrl(project.landing_path)}catch{img.removeAttribute('src')}
  }else img.removeAttribute('src');
}
function standList(category='plaene'){return stands.filter(s=>s.category===category)}
function currentStand(category='plaene'){
  const list=standList(category);
  const selected=selectedStand[category];
  if(selected&&list.some(s=>s.id===selected))return list.find(s=>s.id===selected);
  const current=list.find(s=>s.is_current)||list[0]||null;
  selectedStand[category]=current?.id||null;
  return current;
}
function renderStandSection(category='plaene'){
  const select=$('standSelect-plaene'),note=$('standNote-plaene'),grid=$('grid-plaene');
  const list=standList(category);
  select.replaceChildren();
  for(const stand of list)select.add(new Option(formatStand(stand),stand.id));
  const active=currentStand(category);
  if(active)select.value=active.id;
  note.textContent=active?.note||'';
  grid.replaceChildren();

  const rows=active?documents.filter(d=>d.category==='plaene'&&d.stand_id===active.id):[];
  if(!rows.length){grid.innerHTML='<div class="empty">Für diesen Stand sind noch keine Pläne hinterlegt.</div>';return}
  rows.sort((a,b)=>a.sort_order-b.sort_order||a.title.localeCompare(b.title));
  for(const doc of rows)grid.appendChild(documentCard(doc));
}
function documentCard(doc){
  const card=document.createElement('article');card.className='doc-card';
  const thumb=document.createElement('div');thumb.className='thumb-wrap';
  if(doc.thumbnail_path){
    const img=document.createElement('img');img.alt=doc.title;thumb.append(img);
    signedUrl(doc.thumbnail_path).then(url=>img.src=url).catch(()=>renderNativePdfPreview(thumb,doc));
  }else if(isEditor()){
    thumb.innerHTML='<span class="thumb-placeholder thumb-loading">Vorschau wird einmalig erstellt …</span>';
    enqueueThumbnail(doc,thumb);
  }else{
    renderNativePdfPreview(thumb,doc);
  }
  const info=document.createElement('div');info.className='doc-info';
  const left=document.createElement('div');left.innerHTML=`<h2>${safe(doc.title)}</h2><div class="doc-meta">${safe(doc.meta||'')}</div>`;
  const actions=document.createElement('div');actions.className='doc-actions';
  const open=document.createElement('button');open.textContent='Öffnen';open.onclick=()=>openDocument(doc);
  const dl=document.createElement('button');dl.textContent='Download';dl.onclick=()=>downloadStorage(doc.file_path,(doc.title||'Plan')+'.pdf');
  actions.append(open,dl);
  if(isEditor()){
    const edit=document.createElement('button');edit.textContent='Bearbeiten';edit.onclick=()=>openDocumentDialog(doc);
    const del=document.createElement('button');del.textContent='Löschen';del.onclick=()=>deleteDocument(doc);
    actions.append(edit,del);
  }
  info.append(left,actions);card.append(thumb,info);thumb.onclick=()=>openDocument(doc);return card;
}
async function renderNativePdfPreview(host,doc){
  host.innerHTML='<span class="thumb-placeholder thumb-loading">Vorschau wird geladen …</span>';
  try{
    const url=await signedUrl(doc.file_path);
    const frame=document.createElement('iframe');
    frame.className='pdf-native-preview';
    frame.title='Vorschau '+doc.title;
    frame.loading='lazy';
    frame.tabIndex=-1;
    frame.setAttribute('aria-hidden','true');
    frame.src=url+'#page=1&view=FitH&toolbar=0&navpanes=0&scrollbar=0';
    frame.addEventListener('load',()=>host.classList.add('preview-ready'),{once:true});
    host.replaceChildren(frame);
  }catch(error){
    console.error('PDF preview failed',doc.title,error);
    host.innerHTML='<span class="thumb-placeholder">PDF</span>';
  }
}

async function openDocument(doc){
  const url=await signedUrl(doc.file_path);
  openViewer(doc.title,`<iframe src="${safe(url)}#view=FitH" title="${safe(doc.title)}"></iframe>`,url);
}
async function downloadStorage(path,filename){
  const url=await signedUrl(path,filename);window.open(url,'_blank','noopener');
}
function openViewer(title,content,url){
  $('viewerTitle').textContent=title;$('viewerBody').innerHTML=content;$('viewerModal').classList.add('open');$('viewerNewWindow').onclick=()=>window.open(url,'_blank','noopener');
}
function planTitleFromFilename(name){
  return name.replace(/\.pdf$/i,'').replace(/_VA\d+$/i,'').replace(/^[^\s]+\s*/,'').replace(/\s*_\s*/g,' / ').trim()||name.replace(/\.pdf$/i,'');
}
function planNumberFromFilename(name){
  return (name.match(/^(AN_[A-Z]{2}_\d+|GR_[A-Za-z]{2}_\d+|SN_[A-Z]{2}_\d+)/i)||[])[1]||'';
}
async function uploadPlanFiles(files){
  const active=currentStand('plaene');
  if(!active)throw new Error('Bitte zuerst einen Planstand anlegen.');
  const pdfs=[...files].filter(f=>/\.pdf$/i.test(f.name));
  if(!pdfs.length)return;
  let order=documents.filter(d=>d.category==='plaene'&&d.stand_id===active.id).length;
  for(const file of pdfs){
    const path=await upload(file,`documents/plaene/${cleanName(active.label+'-'+(active.stand_date||''))}`);
    const number=planNumberFromFilename(file.name);
    const index=active.label||'';
    const meta=[number,index?`Index ${index}`:'',active.stand_date?`Stand ${formatDate(active.stand_date)}`:''].filter(Boolean).join(' · ');
    const payload={project_id:project.id,category:'plaene',title:planTitleFromFilename(file.name),meta,file_path:path,thumbnail_path:null,stand_id:active.id,sort_order:order++,is_published:true,document_kind:'plan',document_date:active.stand_date||null};
    const result=await sb.from('documents').insert(payload).select('*').single();
    if(result.error){await removePath(path);throw result.error}
    try{
      const bytes=await file.arrayBuffer();
      const blob=await thumbnailFromPdfBytes(bytes);
      await persistPlanThumbnail(result.data,blob);
    }catch(error){
      console.warn('Thumbnail wird später erzeugt.',file.name,error);
    }
  }
  await loadAll();toast(`${pdfs.length} Pläne hochgeladen.`);
}
function renderGeneralDocuments(){
  const host=$('generalDocuments');host.replaceChildren();
  const rows=documents.filter(d=>d.category==='dokumente').sort((a,b)=>(b.document_date||'').localeCompare(a.document_date||'')||a.title.localeCompare(b.title));
  if(!rows.length){host.innerHTML='<div class="empty">Noch keine Dokumente hinterlegt.</div>';return}
  for(const doc of rows){
    const row=document.createElement('article');row.className='general-document';
    const kind=DOCUMENT_KIND_LABELS[doc.document_kind]||'Dokument';
    const meta=[doc.document_date?formatDate(doc.document_date):'',kind].filter(Boolean).join(' · ');
    const main=document.createElement('div');main.innerHTML=`<h2>${safe(doc.title)}</h2><div class="doc-meta">${safe(meta)}</div>`;
    const actions=document.createElement('div');actions.className='doc-actions';
    const open=document.createElement('button');open.textContent='Öffnen';open.onclick=async()=>window.open(await signedUrl(doc.file_path),'_blank','noopener');
    const dl=document.createElement('button');dl.textContent='Download';dl.onclick=()=>downloadStorage(doc.file_path,doc.title);
    actions.append(open,dl);
    if(isEditor()){
      const del=document.createElement('button');del.textContent='Löschen';del.onclick=()=>deleteDocument(doc);actions.append(del);
    }
    row.append(main,actions);host.append(row);
  }
}
async function saveGeneralDocuments(event){
  event.preventDefault();
  const files=[...$('generalDocumentFiles').files];
  if(!files.length)return;
  $('generalDocumentError').textContent='';
  try{
    let order=documents.filter(d=>d.category==='dokumente').length;
    for(const file of files){
      const path=await upload(file,'documents/dokumente');
      const payload={project_id:project.id,category:'dokumente',title:file.name,meta:'',file_path:path,thumbnail_path:null,stand_id:null,sort_order:order++,is_published:true,document_kind:$('generalDocumentKind').value,document_date:$('generalDocumentDate').value||null};
      const {error}=await sb.from('documents').insert(payload);
      if(error){await removePath(path);throw error}
    }
    $('generalDocumentDialog').close();$('generalDocumentFiles').value='';await loadAll();toast(`${files.length} Dokumente hochgeladen.`);
  }catch(error){$('generalDocumentError').textContent=error.message}
}

async function renderImages(){
  const host=$('imagesGrid');host.replaceChildren();
  if(!images.length){host.innerHTML='<div class="empty">Keine Images hinterlegt.</div>';return}
  for(const item of images){
    const card=document.createElement('article');card.className='image-card';
    const img=document.createElement('img');img.alt=item.title||'Image';
    const url=await signedUrl(item.file_path);img.src=url;img.onclick=()=>openViewer(item.title||'Image',`<img src="${safe(url)}" alt="">`,url);
    const caption=document.createElement('div');caption.className='caption';caption.textContent=item.title||'';
    card.append(img,caption);
    if(isEditor()){
      const row=document.createElement('div');row.className='timeline-admin';
      const del=document.createElement('button');del.textContent='Löschen';del.onclick=()=>deleteImage(item);row.append(del);card.append(row);
    }
    host.append(card);
  }
}
function renderTermine(){
  const host=$('scheduleTermine'),{kommend,vorbei}=H.termineOrdnen(termine);
  // Ein Terminplan als PDF (aus dem Office veröffentlicht) steht als Datei unter den Terminen.
  const pdfs=documents.filter(d=>d.category==='terminplan'&&!/\.html?$/i.test(d.file_path||''));
  host.replaceChildren();
  if(!kommend.length&&!vorbei.length&&!pdfs.length){host.classList.add('hidden');return}
  host.classList.remove('hidden');
  if(pdfs.length){
    const leiste=document.createElement('div');leiste.className='termine-dateien';
    for(const doc of pdfs){const b=document.createElement('button');b.type='button';b.textContent=doc.title||'Terminplan';b.onclick=()=>openDocument(doc);leiste.append(b)}
    queueMicrotask(()=>host.append(leiste));
  }
  const liste=document.createElement('ul');liste.className='termine-liste';
  for(const [x,alt] of [...kommend.map(x=>[x,false]),...vorbei.map(x=>[x,true])]){
    const li=document.createElement('li');if(alt)li.className='termin-vorbei';
    const d=document.createElement('span');d.className='termin-datum';d.textContent=H.datumLang(x.datum);
    const t=document.createElement('span');t.textContent=x.titel||'';
    if(x.hinweis){const s=document.createElement('small');s.textContent=x.hinweis;t.append(s)}
    li.append(d,t);liste.append(li);
  }
  const h=document.createElement('h1');h.textContent='Termine';
  host.append(h,liste);
}
async function renderSchedule(){
  renderTermine();
  const schedule=documents.find(d=>d.category==='terminplan'&&/\.html?$/i.test(d.file_path||''));
  const nurTermine=!schedule&&!$('scheduleTermine').classList.contains('hidden');
  document.querySelector('#view-terminplan .schedule-view').classList.toggle('hidden',nurTermine);
  $('scheduleEmpty').classList.toggle('hidden',Boolean(schedule)||nurTermine);
  $('scheduleFrame').classList.toggle('hidden',!schedule);
  if(!schedule){
    $('scheduleFrame').removeAttribute('src');
    $('scheduleFrame').srcdoc='';
    return;
  }
  try{
    const url=await signedUrl(schedule.file_path);
    const response=await fetch(url,{cache:'no-store'});
    if(!response.ok)throw new Error('Terminplan konnte nicht geladen werden.');
    let html=await response.text();
    const {data:sessionData,error:sessionError}=await sb.auth.getSession();
    if(sessionError||!sessionData.session)throw sessionError||new Error('Keine gültige Projektsitzung.');
    html=html.replace(
      'const EMBED_SESSION=null;',
      'const EMBED_SESSION='+JSON.stringify({
        access_token:sessionData.session.access_token,
        refresh_token:sessionData.session.refresh_token
      })+';'
    );

    // Keep the original interactive Terminplan, but make viewer accounts read-only.
    if(!isEditor()){
      const readonlyStyle=`<style>
        #addTaskBtn,#addMilestoneBtn,#addGroupBtn,#importJsonBtn,#resetBtn,
        #taskDialog,#groupDialog,#contextMenu{display:none!important}
        .bar,.milestone,.duration-edit{pointer-events:none!important}
      </style>`;
      html=html.replace('</head>',readonlyStyle+'</head>');
    }

    const frame=$('scheduleFrame');
    frame.removeAttribute('src');
    frame.srcdoc=html;
  }catch(error){
    console.error(error);
    $('scheduleFrame').classList.add('hidden');
    $('scheduleEmpty').classList.remove('hidden');
    $('scheduleEmpty').textContent='Terminplan konnte nicht geladen werden.';
  }
}

function renderContact(){
  const c=project.contact||{},website=c.website||'',href=/^https?:/.test(website)?website:'https://'+website;
  $('contactData').innerHTML=`<div class="contact-block">${safe(c.office||'')}</div><div class="contact-block">${safe(c.street||'')}<br>${safe(c.building||'')}<br>${safe(c.postal||'')}</div><div class="contact-block">Fon ${safe(c.phone||'')}<br>Fax ${safe(c.fax||'')}</div><div class="contact-block"><a href="mailto:${safe(c.email||'')}">${safe(c.email||'')}</a><br><a href="${safe(href)}" target="_blank" rel="noopener">${safe(website)}</a></div>`;
}

function timelineDocs(eventId){
  const ids=new Set(timelineLinks.filter(x=>x.event_id===eventId).map(x=>x.document_id));
  return documents.filter(d=>ids.has(d.id));
}
function eventFiles(eventId){return timelineFiles.filter(f=>f.event_id===eventId)}
function renderTimeline(){
  const host=$('timelineList');host.replaceChildren();
  if(!timelineEvents.length){host.innerHTML='<div class="empty">Die Timeline ist bereit. Noch wurden keine Ereignisse eingetragen.</div>';return}
  for(const event of timelineEvents){
    const item=document.createElement('article');item.className='timeline-item';
    const date=document.createElement('div');date.className='timeline-date';date.textContent=formatDate(event.event_date);
    const dot=document.createElement('div');dot.className='timeline-dot';
    const card=document.createElement('div');card.className='timeline-card';
    card.innerHTML=`<div class="timeline-category">${safe(TIMELINE_LABELS[event.category]||event.category)}</div><h2>${safe(event.title)}</h2>${event.description?`<p>${safe(event.description)}</p>`:''}`;
    const files=document.createElement('div');files.className='timeline-files';
    for(const doc of timelineDocs(event.id)){
      const b=document.createElement('button');b.textContent=doc.title;b.onclick=()=>openDocument(doc);files.append(b);
    }
    for(const file of eventFiles(event.id)){
      const b=document.createElement('button');b.textContent=file.title||file.filename;b.onclick=()=>openTimelineFile(file);files.append(b);
    }
    if(files.children.length)card.append(files);
    if(isEditor()){
      const admin=document.createElement('div');admin.className='timeline-admin';
      const edit=document.createElement('button');edit.textContent='Bearbeiten';edit.onclick=()=>openTimelineDialog(event);
      const del=document.createElement('button');del.textContent='Löschen';del.onclick=()=>deleteTimelineEvent(event);
      admin.append(edit,del);card.append(admin);
    }
    item.append(date,dot,card);host.append(item);
  }
}
async function openTimelineFile(file){
  const url=await signedUrl(file.storage_path);
  if((file.mime_type||'').startsWith('image/'))openViewer(file.title||file.filename,`<img src="${safe(url)}" alt="">`,url);
  else openViewer(file.title||file.filename,`<iframe src="${safe(url)}" title="${safe(file.title||file.filename)}"></iframe>`,url);
}

function showView(name){
  document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id==='view-'+name));
  document.querySelectorAll('.site-nav button').forEach(b=>b.classList.toggle('active',b.dataset.view===name));
  history.replaceState(null,'','#'+(name==='landing'?'':name));window.scrollTo(0,0);
}
async function refresh(){await loadAll();toast('Aktualisiert.')}
async function run(task,message){
  try{await task();if(project)await loadAll();if(message)toast(message)}catch(error){console.error(error);toast(error.message||'Aktion fehlgeschlagen.',true)}
}

function fillStandDialog(stand=null,category='plaene'){
  $('standDialogTitle').textContent=stand?'Stand bearbeiten':'Stand hinzufügen';
  $('standId').value=stand?.id||'';$('standCategory').value=stand?.category||category;
  $('standLabel').value=stand?.label||'';$('standDate').value=stand?.stand_date||'';
  $('standNote').value=stand?.note||'';$('standCurrent').checked=Boolean(stand?.is_current);
  $('standError').textContent='';$('standDialog').showModal();
}
async function saveStand(event){
  event.preventDefault();
  const id=$('standId').value||crypto.randomUUID(),category=$('standCategory').value,current=$('standCurrent').checked;
  try{
    if(current)await sb.from('document_stands').update({is_current:false}).eq('project_id',project.id).eq('category',category);
    const payload={id,project_id:project.id,category,label:$('standLabel').value.trim(),stand_date:$('standDate').value||null,note:$('standNote').value.trim(),is_current:current,sort_order:stands.filter(s=>s.category===category).length,updated_at:new Date().toISOString()};
    const {error}=await sb.from('document_stands').upsert(payload);if(error)throw error;
    $('standDialog').close();selectedStand[category]=id;await loadAll();toast('Stand gespeichert.');
  }catch(error){$('standError').textContent=error.message}
}

function fillDocumentStandOptions(category,selected=''){
  const select=$('docStand');select.replaceChildren();
  for(const stand of standList(category))select.add(new Option(formatStand(stand),stand.id));
  select.value=selected||currentStand(category)?.id||'';
}
function openDocumentDialog(doc=null,category='plaene'){
  $('docDialogTitle').textContent=doc?'Dokument bearbeiten':'Dokument hinzufügen';
  $('docId').value=doc?.id||'';$('docCategory').value=doc?.category||category;
  $('docTitle').value=doc?.title||'';$('docMeta').value=doc?.meta||'';
  $('docPdf').value='';$('docThumb').value='';fillDocumentStandOptions(doc?.category||category,doc?.stand_id||'');
  $('docError').textContent='';$('documentDialog').showModal();
}
async function saveDocument(event){
  event.preventDefault();
  const existing=documents.find(d=>d.id===$('docId').value),pdf=$('docPdf').files[0],thumb=$('docThumb').files[0];
  try{
    let filePath=existing?.file_path||'',thumbPath=existing?.thumbnail_path||'';
    if(!existing&&!pdf)throw new Error('Bitte PDF auswählen.');
    if(pdf)filePath=await upload(pdf,'documents/'+$('docCategory').value);
    if(thumb)thumbPath=await upload(thumb,'documents/'+$('docCategory').value+'/thumbs');
    const active=stands.find(s=>s.id===$('docStand').value);const payload={project_id:project.id,category:'plaene',title:$('docTitle').value.trim()||pdf?.name.replace(/\.pdf$/i,'')||existing?.title,meta:$('docMeta').value.trim(),file_path:filePath,thumbnail_path:thumbPath||null,stand_id:$('docStand').value||null,sort_order:existing?.sort_order??documents.filter(d=>d.category==='plaene'&&d.stand_id===$('docStand').value).length,is_published:true,document_kind:'plan',document_date:active?.stand_date||null};
    let result;
    if(existing)result=await sb.from('documents').update(payload).eq('id',existing.id);else result=await sb.from('documents').insert(payload);
    if(result.error)throw result.error;
    if(existing&&pdf&&existing.file_path!==filePath)await removePath(existing.file_path);
    if(existing&&thumb&&existing.thumbnail_path&&existing.thumbnail_path!==thumbPath)await removePath(existing.thumbnail_path);
    $('documentDialog').close();await loadAll();toast('Dokument gespeichert.');
  }catch(error){$('docError').textContent=error.message}
}
async function deleteDocument(doc){
  if(!confirm(`„${doc.title}“ wirklich löschen?`))return;
  await run(async()=>{
    const {error}=await sb.from('documents').delete().eq('id',doc.id);if(error)throw error;
    await Promise.all([removePath(doc.file_path),removePath(doc.thumbnail_path)]);
  },'Dokument gelöscht.');
}

async function addImageFromInput(file){
  if(!file)return;
  await run(async()=>{
    const path=await upload(file,'images');
    const {error}=await sb.from('images').insert({project_id:project.id,title:file.name,file_path:path,sort_order:images.length,is_published:true});
    if(error){await removePath(path);throw error}
  },'Image gespeichert.');
}
async function deleteImage(item){
  if(!confirm(`„${item.title}“ wirklich löschen?`))return;
  await run(async()=>{const {error}=await sb.from('images').delete().eq('id',item.id);if(error)throw error;await removePath(item.file_path)},'Image gelöscht.');
}

function fillTimelineDocs(selectedIds=new Set()){
  const host=$('timelineDocuments');host.replaceChildren();
  const rows=documents.filter(d=>d.category!=='terminplan').sort((a,b)=>a.title.localeCompare(b.title));
  for(const doc of rows){
    const label=document.createElement('label');label.className='check-row';
    const input=document.createElement('input');input.type='checkbox';input.value=doc.id;input.checked=selectedIds.has(doc.id);
    label.append(input,document.createTextNode(doc.title+' · '+(stands.find(s=>s.id===doc.stand_id)?.label||'')));host.append(label);
  }
}
function openTimelineDialog(event=null){
  $('timelineDialogTitle').textContent=event?'Ereignis bearbeiten':'Timeline-Ereignis hinzufügen';
  $('timelineId').value=event?.id||'';$('timelineDate').value=event?.event_date||new Date().toISOString().slice(0,10);
  $('timelineCategory').value=event?.category||'versand';$('timelineTitle').value=event?.title||'';$('timelineDescription').value=event?.description||'';
  $('timelineFilesInput').value='';
  fillTimelineDocs(new Set(event?timelineLinks.filter(x=>x.event_id===event.id).map(x=>x.document_id):[]));
  $('timelineError').textContent='';$('timelineDialog').showModal();
}
async function saveTimelineEvent(event){
  event.preventDefault();
  const existing=timelineEvents.find(e=>e.id===$('timelineId').value),id=existing?.id||crypto.randomUUID();
  try{
    const payload={id,project_id:project.id,event_date:$('timelineDate').value,category:$('timelineCategory').value,title:$('timelineTitle').value.trim(),description:$('timelineDescription').value.trim(),sort_order:existing?.sort_order||0,updated_at:new Date().toISOString()};
    const {error}=await sb.from('timeline_events').upsert(payload);if(error)throw error;
    await sb.from('timeline_event_documents').delete().eq('event_id',id);
    const selected=[...$('timelineDocuments').querySelectorAll('input:checked')].map(x=>({event_id:id,document_id:x.value,sort_order:0}));
    if(selected.length){const res=await sb.from('timeline_event_documents').insert(selected);if(res.error)throw res.error}
    let order=eventFiles(id).length;
    for(const file of [...$('timelineFilesInput').files]){
      const path=await upload(file,'timeline/'+id);
      const res=await sb.from('timeline_files').insert({project_id:project.id,event_id:id,title:file.name,filename:file.name,storage_path:path,mime_type:file.type||'',size_bytes:file.size||0,sort_order:order++});
      if(res.error){await removePath(path);throw res.error}
    }
    $('timelineDialog').close();await loadAll();toast('Timeline aktualisiert.');
  }catch(error){$('timelineError').textContent=error.message}
}
async function deleteTimelineEvent(event){
  if(!confirm(`„${event.title}“ wirklich löschen?`))return;
  await run(async()=>{
    const files=eventFiles(event.id);
    if(files.length)await sb.storage.from(BUCKET).remove(files.map(f=>f.storage_path));
    const {error}=await sb.from('timeline_events').delete().eq('id',event.id);if(error)throw error;
  },'Timeline-Ereignis gelöscht.');
}

async function saveLanding(file){
  if(!file)return;
  await run(async()=>{
    const path=await upload(file,'landing'),old=project.landing_path;
    const {error}=await sb.from('projects').update({landing_path:path}).eq('id',project.id);if(error){await removePath(path);throw error}
    if(old)await removePath(old);
  },'Landing-Bild gespeichert.');
}
async function saveSchedule(file){
  if(!file)return;
  if(!/\.(html?|HTML?)$/.test(file.name)){toast('Bitte den interaktiven Terminplan als HTML-Datei hochladen.',true);return}
  await run(async()=>{
    const current=documents.find(d=>d.category==='terminplan'),path=await upload(file,'documents/terminplan');
    const payload={
      project_id:project.id,
      category:'terminplan',
      title:'Planungsterminplan LPH 3',
      meta:'Interaktiver Terminplan',
      file_path:path,
      thumbnail_path:null,
      stand_id:null,
      sort_order:0,
      is_published:true,
      document_kind:'terminplan',
      document_date:null
    };
    const res=current?await sb.from('documents').update(payload).eq('id',current.id):await sb.from('documents').insert(payload);
    if(res.error){await removePath(path);throw res.error}
    if(current&&current.file_path!==path)await removePath(current.file_path);
  },'Terminplan gespeichert.');
}

function bind(){
  $('loginForm').onsubmit=async e=>{
    e.preventDefault();$('authMessage').textContent='';
    const knopf=e.target.querySelector('button[type="submit"]');knopf.disabled=true;
    const {data,error}=await sb.auth.signInWithPassword({email:$('loginEmail').value.trim(),password:$('loginPassword').value});
    knopf.disabled=false;
    if(error||!data?.session){$('authMessage').textContent='E-Mail oder Passwort stimmt nicht.';return}
    $('loginPassword').value='';
    try{
      await routeSession(data.session);
    }catch(routeError){
      console.error(routeError);
      $('authMessage').textContent=isJwtFutureError(routeError)
        ?'Anmeldung wird vorbereitet. Bitte in wenigen Sekunden erneut versuchen.'
        :'Anmeldung konnte nicht abgeschlossen werden.';
    }
  };
  $('passwordForm').onsubmit=async e=>{
    e.preventDefault();
    const a=$('newPassword').value,b=$('newPassword2').value,fehler=H.passwortFehler(a,b);
    if(fehler){$('passwordMessage').textContent=fehler;return}
    const knopf=e.target.querySelector('button[type="submit"]');knopf.disabled=true;
    const {data,error}=await sb.auth.updateUser({password:a,data:{must_change_password:false}});
    knopf.disabled=false;
    if(error){$('passwordMessage').textContent=H.speicherFehler(error);return}
    $('newPassword').value='';$('newPassword2').value='';
    await routeSession({...session,user:data?.user||session.user});
  };
  $('projectSelect').onchange=e=>run(async()=>{await projektWaehlen(e.target.value);showView('landing')});
  $('logout').onclick=async()=>{await sb.auth.signOut();session=null;membership=null;project=null;document.body.classList.remove('editor-mode');showAuth('login')};

  document.querySelectorAll('.site-nav button').forEach(b=>b.onclick=()=>showView(b.dataset.view));
  $('projectName').onclick=()=>showView('landing');
  $('viewerClose').onclick=()=>{$('viewerModal').classList.remove('open');$('viewerBody').replaceChildren()};
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('viewerModal').classList.contains('open'))$('viewerClose').click()});

  $('standSelect-plaene').onchange=e=>{selectedStand.plaene=e.target.value;renderStandSection('plaene')};
  $('addStand-plaene').onclick=()=>fillStandDialog(null,'plaene');
  $('editStand-plaene').onclick=()=>{const s=currentStand('plaene');if(s)fillStandDialog(s)};
  $('planFiles').onchange=async e=>{try{await uploadPlanFiles(e.target.files)}catch(error){toast(error.message||'Upload fehlgeschlagen.',true)}finally{e.target.value=''}};
  $('standForm').onsubmit=saveStand;$('closeStandDialog').onclick=()=>$('standDialog').close();

  $('documentForm').onsubmit=saveDocument;$('closeDocumentDialog').onclick=()=>$('documentDialog').close();
  $('addGeneralDocument').onclick=()=>{$('generalDocumentError').textContent='';$('generalDocumentDate').value=new Date().toISOString().slice(0,10);$('generalDocumentFiles').value='';$('generalDocumentDialog').showModal()};
  $('generalDocumentForm').onsubmit=saveGeneralDocuments;$('closeGeneralDocumentDialog').onclick=()=>$('generalDocumentDialog').close();

  $('addTimeline').onclick=()=>openTimelineDialog();$('timelineForm').onsubmit=saveTimelineEvent;$('closeTimelineDialog').onclick=()=>$('timelineDialog').close();

  $('landingFile').onchange=e=>{saveLanding(e.target.files[0]);e.target.value=''};
  $('imageFile').onchange=e=>{addImageFromInput(e.target.files[0]);e.target.value=''};
  $('scheduleFile').onchange=e=>{saveSchedule(e.target.files[0]);e.target.value=''};
  $('saveProjectName').onclick=()=>run(async()=>{const value=$('projectNameInput').value.trim();const {error}=await sb.from('projects').update({project_name:value}).eq('id',project.id);if(error)throw error},'Projektname gespeichert.');
  $('saveModelUrl').onclick=()=>run(async()=>{const d5_url=$('modelUrlInput').value.trim();const {error}=await sb.from('projects').update({d5_url}).eq('id',project.id);if(error)throw error},'3D-Link gespeichert.');
  $('editContact').onclick=()=>$('contactData').contentEditable='true';
  $('saveContact').onclick=()=>run(async()=>{
    $('contactData').contentEditable='false';
    const blocks=$('contactData').querySelectorAll('.contact-block'),address=(blocks[1]?.innerText||'').split('\n'),phones=(blocks[2]?.innerText||'').split('\n'),links=blocks[3]?.querySelectorAll('a')||[];
    const contact={office:(blocks[0]?.innerText||'').trim(),street:(address[0]||'').trim(),building:(address[1]||'').trim(),postal:(address[2]||'').trim(),phone:(phones[0]||'').replace(/^Fon\s*/,'').trim(),fax:(phones[1]||'').replace(/^Fax\s*/,'').trim(),email:(links[0]?.textContent||'').trim(),website:(links[1]?.textContent||'').trim()};
    const {error}=await sb.from('projects').update({contact}).eq('id',project.id);if(error)throw error;
  },'Kontaktdaten gespeichert.');
}

async function boot(){
  bind();
  const {data,error}=await sb.auth.getSession();
  if(error){showAuth('login');return}
  try{
    await routeSession(data.session);
  }catch(error){
    console.error(error);
    showAuth('login',isJwtFutureError(error)
      ?'Anmeldung wird vorbereitet. Bitte in wenigen Sekunden erneut versuchen.'
      :'Pages ist gerade nicht erreichbar. Bitte später noch einmal versuchen.');
  }
  // Nur das Abmelden (auch in einem anderen Fenster) führt zurück zur Anmeldung; das Anmelden läuft über das Formular.
  sb.auth.onAuthStateChange?.((event)=>{
    if(event==='SIGNED_OUT'&&!$('appShell').classList.contains('hidden')){
      session=null;membership=null;project=null;document.body.classList.remove('editor-mode');showAuth('login');
    }
  });
}

boot().catch(error=>{console.error(error);showAuth('login','Start fehlgeschlagen.')});
})();