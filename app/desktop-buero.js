/* Office → Work → Desktop: Ordner für alle Projekte (23.12.2026, Claude; Gari: «en los Desktop debe de haber Ordner que todos los equipos y
   proyectos vean, por ejemplo un Ordner para Anleitungen que sale en todos los Desktops … así es fácil de encontrarlas todas en un mismo lugar»).
   Ein Ordner für alle ist ein Ordner ohne Projekt (minds_work_folders.project_id leer): Jedes Mitglied sieht ihn, jeder Desktop zeigt ihn vor den
   Ordnern des Projekts, und was darin liegt, liegt nur einmal da. «Anleitungen» gibt es immer, auch wenn noch niemand etwas hineingelegt hat: Darin
   stehen die Anleitungen des Office (anleitungen.json, dieselbe Liste, die der Assistent liest), jeweils die heutige Fassung, und darunter, was das
   Büro selbst dazulegt. */
(()=>{
'use strict';
const NAME='Anleitungen',OHNE='anleitungen',K=()=>window.TBA_ANLEITUNG;
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function ordner(sb){
  try{const {data,error}=await sb.from('minds_work_folders').select('id,name,sort_order,project_id,parent_id').is('project_id',null).is('parent_id',null).order('sort_order').order('name').limit(200);return error?[]:(data||[]).filter(f=>!f.project_id&&!f.parent_id)}catch{return []}
}
/* Die Kacheln für alle Projekte, «Anleitungen» zuerst. */
function kacheln(liste,icon){
  const a=liste.find(f=>f.name===NAME)||{id:OHNE,name:NAME};
  return [a,...liste.filter(f=>f!==a)].map(f=>'<button class="work-file work-folder work-buero" data-work-buero="'+esc(f.id)+'"><span class="work-file-icon">'+icon+'</span><strong>'+esc(f.name)+'</strong><small>für alle Projekte</small></button>').join('');
}
// Ist dies der Ordner «Anleitungen» (echt oder noch ohne eigene Dateien)?
const istAnleitungen=(id,folders)=>id===OHNE||!!folders.find(f=>f.id===id&&!f.parent_id&&f.name===NAME);
let geladen=null;
async function anleitungen(){
  if(!geladen)geladen=fetch('../anleitungen.json',{cache:'no-cache'}).then(r=>r.ok?r.json():Promise.reject(new Error(String(r.status)))).then(j=>j.anleitungen||[]).catch(e=>{geladen=null;throw e});
  return geladen;
}
const zeile=x=>'<li><a href="'+esc('.'+K().adresse(x))+'" target="_blank" rel="noopener"><strong>'+esc(K().name(x))+'</strong><small>'+esc(x.kurz||'')+'</small></a></li>';
/* Die Anleitungen im Ordner: Suche und Gruppen. host bleibt leer stehen, wenn die Liste nicht zu laden ist, mit einem Satz dazu. */
async function zeigeAnleitungen(host){
  if(!host)return;host.innerHTML='<p class="small">Die Anleitungen werden geladen …</p>';
  let l;try{l=await anleitungen()}catch{if(host.isConnected)host.innerHTML='<p class="small">Die Anleitungen lassen sich gerade nicht laden. Bitte noch einmal öffnen.</p>';return}
  if(!host.isConnected)return;
  host.innerHTML='<label class="wb-suche"><span class="wb-vh">Anleitungen durchsuchen</span><input type="search" placeholder="Suchen, zum Beispiel «Planliste» oder «Rechnung»" autocomplete="off"></label><p class="wb-buch"><a href="../anleitung.html" target="_blank" rel="noopener">Als Handbuch lesen oder drucken</a></p><div class="wb-gruppen" aria-live="polite"></div>';
  const feld=host.querySelector('input'),ziel=host.querySelector('.wb-gruppen'),male=()=>{
    const text=feld.value.trim(),g=K().kapitel(l,K().suche(l,text)),weiter='<p class="small"><a href="../anleitung.html?suche='+encodeURIComponent(text)+'" target="_blank" rel="noopener">Im Text aller Anleitungen nach «'+esc(text)+'» suchen</a></p>';
    ziel.innerHTML=(g.length?g.map(x=>'<section><h3>'+esc(x.titel)+'</h3><ul>'+x.eintraege.map(zeile).join('')+'</ul></section>').join(''):'<p class="small">In den Überschriften steht dazu nichts.</p>')+(text?weiter:'')};
  feld.addEventListener('input',male);male();
}
/* Ein neuer Ordner: der Name und, im Desktop eines Projekts ganz oben, ob ihn alle Projekte sehen. → {name,alle} oder null */
function neuerOrdner({fragtAlle=false,projekt=''}={}){
  return new Promise(ok=>{
    const d=document.createElement('dialog');d.className='wb-dialog';d.setAttribute('aria-label','Neuer Ordner');
    d.innerHTML='<form method="dialog"><h2>Neuer Ordner</h2><label>Name<input name="name" required maxlength="180" autocomplete="off"></label>'+
      (fragtAlle?'<fieldset><legend>Wer sieht ihn?</legend><label class="wb-wahl"><input type="radio" name="fuer" value="projekt" checked><span>Nur das Projektteam<small>'+esc(projekt)+'</small></span></label><label class="wb-wahl"><input type="radio" name="fuer" value="alle"><span>Alle Projekte<small>Das ganze Büro sieht ihn, in jedem Desktop. Nichts hineinlegen, was nur ein Projekt angeht.</small></span></label></fieldset>':'')+
      '<div class="wb-knoepfe"><button type="button" class="secondary" data-zu>Abbrechen</button><button type="submit" class="primary">Anlegen</button></div></form>';
    let r=null;d.querySelector('[data-zu]').onclick=()=>d.close();
    d.querySelector('form').addEventListener('submit',e=>{const f=e.target,n=f.elements.name.value.trim();if(!n){e.preventDefault();return}r={name:n,alle:f.elements.fuer?.value==='alle'}});
    d.addEventListener('close',()=>{d.remove();ok(r)});document.body.append(d);d.showModal();d.querySelector('input').focus();
  });
}
window.TBA_DESKTOP_BUERO=Object.freeze({NAME,OHNE,ordner,kacheln,istAnleitungen,anleitungen,zeigeAnleitungen,neuerOrdner});
})();
