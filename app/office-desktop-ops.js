(()=>{
'use strict';
const $=s=>document.querySelector(s);
function setStatus(message){const el=$('#workStatus');if(el)el.textContent=message}
/* Wohin? Der Baum der Ordner für das Fenster «verschieben»: oben das Projekt, darunter jeder Ordner an seiner Stelle. Zieht ein Ordner um, fehlt
   er mit allem, was darin liegt: In sich selbst kann er nicht. Wo es nicht geht, steht der Grund dabei: Es liegt schon hier, ein Ordner mit
   diesem Namen liegt schon dort, oder ganz oben liegen nur Ordner (bei den Ordnern für alle Projekte zeigt keine Seite einzelne Dateien). */
const SORT=new Intl.Collator('de',{numeric:true,sensitivity:'base'}),klein=t=>String(t||'').toLocaleLowerCase('de');
function baum(folders,oben,{jetzt=null,ordner=null,obenNurOrdner=false}={}){
  const l=[{id:null,name:oben||'Ganz oben',tiefe:0,pfad:''}],geh=(eltern,tiefe,pfad)=>{
    for(const f of folders.filter(x=>(x.parent_id||null)===eltern&&x.id!==ordner?.id).sort((a,b)=>SORT.compare(a.name,b.name))){const p=pfad?pfad+' / '+f.name:f.name;l.push({id:f.id,name:f.name,tiefe,pfad:p});if(tiefe<40)geh(f.id,tiefe+1,p)}};
  geh(null,1,'');
  const grund=x=>x.id===jetzt?'liegt schon hier':!x.id&&obenNurOrdner&&!ordner?'Hier liegen nur Ordner.':ordner&&folders.some(f=>f.id!==ordner.id&&(f.parent_id||null)===x.id&&klein(f.name)===klein(ordner.name))?'Einen Ordner «'+ordner.name+'» gibt es dort schon.':'';
  return l.map(x=>grund(x)?{...x,aus:grund(x)}:x);
}
// Die Endung gehört zum Inhalt einer Datei: Sie steht neben dem Feld und bleibt, wie sie ist.
const endung=name=>/^.+(\.[a-z0-9]{1,8})$/i.exec(name||'')?.[1]||'';
/* Löscht Dateien endgültig: zuerst den Eintrag, dann die Datei selbst. Ob sie weg darf, sagt die Datenbank am Eintrag (was Pages zeigt, was
   ausgegeben oder eingegangen ist, bleibt). Andersherum war die Datei schon weg, wenn die Datenbank Nein sagte, und Pages zeigte einen Plan,
   der sich nicht mehr öffnen ließ (Durchsicht, 23.12.2026). → {weg:[Datei],bleibt:[{datei,grund}]} */
const grundVon=e=>/office_pages_/.test(String(e?.message))?'Sie steht in Pages. Zuerst dort von der Seite nehmen.':/^Diese Datei /.test(String(e?.message))?String(e.message):'Sie ließ sich nicht löschen.';
async function loesche(sb,dateien,{tabelle='minds_work_files',projekt=null}={}){
  const weg=[],bleibt=[],imProjekt=q=>projekt?q.eq('project_id',projekt):q;
  for(const datei of dateien){
    const {data,error}=await imProjekt(sb.from(tabelle).delete().eq('id',datei.id)).select('id');
    // Keine Antwort oder nichts gelöscht: Ist der Eintrag trotzdem weg, war es schon geschehen.
    if(error||!data?.length){const da=await sb.from(tabelle).select('id').eq('id',datei.id);if(da.error||da.data?.length){bleibt.push({datei,grund:grundVon(error)});continue}}
    weg.push(datei);if(datei.storage_path)try{await sb.storage.from('minds-work').remove([datei.storage_path])}catch{}
  }
  return {weg,bleibt};
}
/* Wer eine Datei noch braucht. Unterlagen einer Machbarkeit wählt man auch aus dem Desktop; ihr Eintrag sagt davon nichts. Lässt es sich nicht
   nachsehen, fragt das Fenster ohne diesen Satz (23.12.2026). */
async function gebrauchtIn(sb,item){
  const p=item?.project_id;if(!p)return '';
  try{
    const [m,l,k]=await Promise.all([sb.from('office_machbarkeiten').select('titel,bild:state->bild->>file_id,unterlagen:state->unterlagen').eq('project_id',p).eq('archiviert',false).limit(50),
      sb.from('office_leitidee_eintraege').select('id').eq('project_id',p).eq('file_id',item.id).eq('archiviert',false).limit(1),
      sb.from('office_skizzen').select('titel,merkmale').eq('project_id',p).eq('archiviert',false).contains('merkmale',{dateien:[item.id]}).limit(20)]);
    const s=(m.data||[]).find(x=>x.bild===item.id||(Array.isArray(x.unterlagen)&&x.unterlagen.some(u=>u?.id===item.id)));
    const z=(k.data||[]).find(x=>x.merkmale?.dateien?.includes(item.id));
    return s?'der Machbarkeit «'+(s.titel||'ohne Titel')+'»':l.data?.length?'der Leitidee':z?'der Skizze «'+(z.titel||'ohne Titel')+'»':'';
  }catch{return ''}
}
/* Was hineingezogen wurde: Dateien, und Ordner mit allem, was darin liegt (vorher galt ein Ordner als eine Datei und scheiterte; 23.12.2026).
   → [{file,name,pfad:[Ordner,…]}]; file ist null, wenn sich etwas nicht lesen lässt. Die Einträge gibt es nur, solange das Ereignis läuft:
   Gelesen werden sie gleich zu Beginn. */
const NICHTS=/^(\.|~\$|Thumbs\.db$|desktop\.ini$)/i;
async function ausDrop(dt,hoechstens=3000){
  const ein=[...(dt?.items||[])].map(i=>i.webkitGetAsEntry?.()).filter(Boolean),flach=[...(dt?.files||[])].map(file=>({file,pfad:[]}));
  if(!ein.some(x=>x.isDirectory))return flach;
  const l=[],geh=async(x,pfad)=>{
    if(l.length>=hoechstens||NICHTS.test(x.name))return;
    if(x.isFile){l.push({file:await new Promise((ok,nein)=>x.file(ok,nein)).catch(()=>null),name:x.name,pfad});return}
    const r=x.createReader(),weg=[...pfad,x.name.normalize('NFC').trim()];for(;;){const n=await new Promise((ok,nein)=>r.readEntries(ok,nein)).catch(()=>{l.push({file:null,name:x.name,pfad});return []});if(!n.length)break;for(const y of n)await geh(y,weg)}
  };
  for(const x of ein)await geh(x,[]);return l;
}
/* Der Ordner zu einem Weg unterhalb von eltern; was es noch nicht gibt, legt er an. gemerkt: Weg → Kennung, über einen ganzen Schwung. */
async function ordnerFuer(sb,projekt,eltern,pfad,gemerkt=new Map()){
  let id=eltern||null,weg='';
  for(const name of pfad){
    weg+='/'+name;if(gemerkt.has(weg)){id=gemerkt.get(weg);continue}
    const suche=async()=>{let q=sb.from('minds_work_folders').select('id').eq('name',name);q=projekt?q.eq('project_id',projekt):q.is('project_id',null);q=id?q.eq('parent_id',id):q.is('parent_id',null);const r=await q.limit(1);if(r.error)throw r.error;return r.data?.[0]?.id||null};
    let da=await suche();
    if(!da){const r=await sb.from('minds_work_folders').insert({project_id:projekt||null,parent_id:id,name}).select('id').single();if(r.error){da=await suche();if(!da)throw r.error}else da=r.data.id}
    gemerkt.set(weg,da);id=da;
  }
  return id;
}
// buero: die Ordner für alle Projekte, die der Desktop eines Projekts zeigt (desktop-buero.js); verschieben lassen sie sich nicht, sie gehören keinem Projekt.
async function enhance({sb,folders,files,refresh,projectName,office=false,projectId=null,buero=[],skizziere=null,fuerAlle=false}){
  const folderTable=office?'office_project_folders':'minds_work_folders';
  const fileTable=office?'office_project_files':'minds_work_files';
  const fileNameField=office?'file_name':'name';
  const label=item=>item?.[fileNameField]||item?.name||'Datei';
  if(!sb)return;
  const {data:sessionData}=await sb.auth.getSession();
  const userId=sessionData?.session?.user?.id;
  if(!userId)return;
  // All active Office employees can manage shared files and folders, as on
  // the existing shared Windows drive. The DB and Storage policies enforce it.
  // Exception (25.11.2026): the stored file itself can only be deleted by the
  // person who uploaded it (Storage policy office_romy_work_storage_delete_guard;
  // the first path segment is the uploader). Without this check, a teammate's
  // delete removed the entry but left the file in storage.
  const canManage=()=>true;
  const ownUpload=item=>String(item?.storage_path||'').split('/')[0]===userId;
  async function update(table,item,patch,errorMessage,successMessage){
    if(!item)return;
    let query=sb.from(table).update(patch).eq('id',item.id);
    if(office&&projectId)query=query.eq('project_id',projectId);
    const {data,error}=await query.select('id');
    if(error||!data?.length){setStatus(errorMessage);return}
    await refresh();setStatus(successMessage);
  }
  const ANLEITUNGEN=window.TBA_DESKTOP_BUERO?.NAME,fest=name=>!!ANLEITUNGEN&&name===ANLEITUNGEN; // der Ordner «Anleitungen» für alle
  const F=()=>window.TBA_FENSTER;
  async function rename(table,item){
    const datei=table===fileTable,original=datei?label(item):item.name,ende=datei?endung(original):'',ort=datei?'folder_id':'parent_id',feld=datei?fileNameField:'name';
    // Was daneben liegt: Die Ordner für alle Projekte stehen für sich, auch wenn der Desktop eines Projekts sie zeigt.
    const daneben=datei?files:!folders.includes(item)&&buero.includes(item)?buero:folders,nebenan=daneben.filter(x=>x.id!==item.id&&(x[ort]||null)===(item[ort]||null)).map(x=>klein(datei?label(x):x.name));
    const name=await F().eingabe(datei?'Datei umbenennen':'Ordner umbenennen',{wert:ende?original.slice(0,-ende.length):original,label:'Neuer Name',knopf:'Umbenennen',max:180,leer:'Bitte einen Namen eingeben.',hinweis:ende?'Die Endung '+ende+' bleibt.':'',
      pruefe:n=>n+ende===original?'':!office&&!datei&&!item.project_id&&!item.parent_id&&fest(n)?'Den Ordner «'+n+'» gibt es schon.':nebenan.includes(klein(n+ende))?'«'+n+ende+'» gibt es hier schon.':''});
    if(name===null||name+ende===original)return;
    await update(table,item,{[feld]:name+ende},'Umbenennen fehlgeschlagen.','Umbenannt.');
  }
  async function move(table,item){
    const folderMove=table===folderTable,jetzt=(folderMove?item.parent_id:item.folder_id)||null;
    const ziel=await F().waehle('«'+(folderMove?item.name:label(item))+'» verschieben',baum(folders,projectName,{jetzt,ordner:folderMove?item:null,obenNurOrdner:fuerAlle}),{knopf:'Verschieben',platz:'Ordner suchen'});
    if(!ziel)return;
    await update(table,item,{[folderMove?'parent_id':'folder_id']:ziel.id},
      'Verschieben fehlgeschlagen.','Verschoben.');
  }
  async function removeFolder(item){
    // Was darin liegt, weiß die Datenbank; hier ist nur geladen, was gerade zu sehen ist.
    const zahl=async(tabelle,feld)=>(await sb.from(tabelle).select('id').eq(feld,item.id).limit(500)).data?.length||0,[unter,drin]=await Promise.all([zahl(folderTable,'parent_id'),zahl(fileTable,'folder_id')]);
    if(unter||drin){setStatus('„'+item.name+'“ ist nicht leer: '+[unter&&unter+' Ordner',drin&&drin+(drin===1?' Datei':' Dateien')].filter(Boolean).join(' und ')+'. Löschen lassen sich nur leere Ordner.');return}
    if(!await F().ja('Den leeren Ordner «'+item.name+'» löschen?',{knopf:'Löschen',gefahr:true}))return;
    let request=sb.from(folderTable).delete().eq('id',item.id);
    if(office&&projectId)request=request.eq('project_id',projectId);
    const {data,error}=await request.select('id');
    if(error||!data?.length){setStatus('Ordner konnte nicht gelöscht werden. Er muss leer sein.');return}
    await refresh();setStatus('Ordner gelöscht.');
  }
  async function removeFile(item){
    const m=item.metadata||{};
    if(m.ausgegeben){setStatus('Diese Datei ist ausgegeben und bleibt im Desktop.');return}
    if(m.eingegangen){setStatus('Diese Datei gehört zu einem Eingang und bleibt im Desktop.');return}
    if(!office&&!ownUpload(item)){setStatus('Löschen kann diese Datei nur, wer sie hochgeladen hat.');return}
    // Wer sie im Austausch gerade braucht, soll es wissen: Dort fehlt sie sonst.
    const wo=m.ausgabe?'einer Ausgabe, die vorbereitet wird':m.eingang?'einem Eingang, der noch nicht eingetragen ist':m.besprechung?'einem Gespräch im Austausch':!office&&await gebrauchtIn(sb,item)||(m.leitidee?'der Leitidee':m.machbarkeit?'einer Machbarkeit':m.skizzen?'dem Skizzenbuch':'');
    if(!await F().ja('«'+label(item)+'» löschen?',{text:(wo?'Die Datei gehört zu '+wo+'. Dort fehlt sie dann.\n\n':'')+'Zurückholen lässt sie sich nicht.',knopf:'Löschen',gefahr:true}))return;
    const {bleibt}=await loesche(sb,[item],{tabelle:fileTable,projekt:office?projectId:null});
    if(bleibt.length){setStatus('Nicht gelöscht: '+bleibt[0].grund);return}
    await refresh();setStatus('Datei gelöscht.');
  }
  function addActions(tile,item,isFolder,ohneVerschieben=false){
    if(!tile)return;
    const wrapper=document.createElement('div');
    wrapper.className='office-desktop-item';
    tile.parentNode.insertBefore(wrapper,tile);wrapper.appendChild(tile);
    if(!canManage(item))return;
    const actions=document.createElement('div');
    actions.className='office-desktop-actions';
    const create=(name,callback,gefahr=false)=>{
      const button=document.createElement('button');
      button.type='button';button.textContent=name;
      if(gefahr)button.className='is-danger';
      button.setAttribute('aria-label',name+' · '+(isFolder?item.name:label(item)));
      button.addEventListener('click',()=>void callback());
      actions.appendChild(button);
    };
    const table=isFolder?folderTable:fileTable;
    create('Umbenennen',()=>rename(table,item));
    // Noch nicht gelesen, und dieser Browser kann es: auf Wunsch gleich, statt nebenbei (datei-lesen.js)
    const K=window.TBA_DATEI_LESEN_KERN,L=window.TBA_DATEI_LESEN;
    if(!isFolder&&!office&&item.project_id&&L?.amRechner()&&K?.art(item.name)&&K.stand(item)!=='Gelesen')create('Lesen',async()=>setStatus(await L.jetzt(item).catch(()=>false)?'Gelesen: '+label(item):'Gerade nicht gelesen: '+label(item)+'. Das Office versucht es später noch einmal.'));
    // Auf einem Plan oder Foto zeichnen: öffnet das Skizzenbuch des Projekts mit dieser Datei als Unterlage.
    if(!isFolder&&skizziere&&(/^image\/|pdf/i.test(item.mime_type||'')||/\.(pdf|jpe?g|png|webp|heic|heif)$/i.test(item.name||'')))create('Skizzieren',()=>skizziere(item.id));
    if(!ohneVerschieben)create('Verschieben',()=>move(table,item));
    if(isFolder||office||ownUpload(item))create('Löschen',()=>isFolder?removeFolder(item):removeFile(item),true);
    wrapper.appendChild(actions);
  }
  for(const tile of document.querySelectorAll(office?'#workBody [data-office-work^="folder:"]':'#workBody [data-work-folder]')){
    const id=office?tile.dataset.officeWork.slice('folder:'.length):tile.dataset.workFolder;
    const item=folders.find(f=>f.id===id);
    if(item)addActions(tile,item,true);
  }
  if(!office)for(const tile of document.querySelectorAll('#workBody [data-work-buero]')){const item=buero.find(f=>f.id===tile.dataset.workBuero);if(item&&!fest(item.name))addActions(tile,item,true,true)}
  for(const tile of document.querySelectorAll(office?'#workBody [data-office-work^="download:"]':'#workBody [data-work-file]')){
    const id=office?tile.dataset.officeWork.slice('download:'.length):tile.dataset.workFile;
    const item=files.find(f=>f.id===id);
    if(item)addActions(tile,item,false);
  }
}
window.TBA_OFFICE_DESKTOP={enhance,loesche,gebrauchtIn,ausDrop,ordnerFuer,baum};
})();
