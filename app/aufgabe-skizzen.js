/* TBA Office · Die Skizzen einer Aufgabe, in ihrer Karte (23.12.2026, Claude). Kommt die Aufgabe aus einer Marke im Skizzenbuch, steht der Ausschnitt
   da und führt an die Stelle zurück; was man aus der Karte heraus skizziert, gehört zu ihr (office_skizzen, merkmale.aufgabe) und erscheint hier.
   Gelesen wird nur; gezeichnet wird im Skizzenbuch. window.TBA_AUFGABE_SKIZZEN. */
(()=>{
'use strict';
const s=v=>v===undefined||v===null?'':String(v),esc=t=>s(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),BUCKET='minds-work',FELDER='id,titel,vorschau,archiviert,updated_at,merkmale';
const tag=t=>/^\d{4}-/.test(s(t))?new Date(t).toLocaleDateString('de-DE',{timeZone:'Europe/Berlin',day:'2-digit',month:'2-digit'}):'';
// Personen ohne Zugang zum Projekt bekommen keine Zeilen; dann steht hier nichts.
async function lade(sb,task){
  const pid=task?.project_id,id=task?.id,k=task?.metadata?.skizze;if(!pid||!id)return null;const still=async f=>{try{const r=await f;return r.error?null:r.data}catch{return null}};
  const [eigene,stelle]=await Promise.all([still(sb.from('office_skizzen').select(FELDER).eq('project_id',pid).eq('archiviert',false).contains('merkmale',{aufgabe:id}).order('updated_at',{ascending:false}).limit(24)),k?.id?still(sb.from('office_skizzen').select(FELDER).eq('id',k.id).maybeSingle()):null]);
  // Der Ausschnitt liegt als Anhang bei der Aufgabe; fehlt er, zeigt die Karte die Vorschau der ganzen Skizze.
  const bild=stelle&&(task.attachments||[]).find(a=>/^image\//.test(s(a?.mime))&&/marke-/.test(s(a?.path))),adresse=bild?await still(sb.storage.from(BUCKET).createSignedUrl(bild.path,3600)):null;
  return {eigene:(eigene||[]).filter(x=>x.id!==k?.id),stelle:stelle?{...k,titel:s(stelle.titel),da:!stelle.archiviert,bild:adresse?.signedUrl||s(stelle.vorschau)}:null};
}
const karte=(ziel,bild,name,unter,klasse='')=>'<button type="button" class="ks-skizze '+klasse+'" '+ziel+'><span class="ks-bild">'+(bild?'<img alt="" src="'+esc(bild)+'">':'')+'</span><strong>'+esc(name)+'</strong>'+(unter?'<small>'+esc(unter)+'</small>':'')+'</button>';
function markup(d){
  if(!d||!d.stelle&&!d.eigene.length)return '';const k=d.stelle;
  return '<div class="ks">'+(k?k.da?karte('data-ks-skizze="'+esc(k.id)+'" data-ks-marke="'+esc(k.marke||'')+'"',k.bild,'Marke '+s(k.nr),k.titel||'Zur Stelle in der Skizze','ist-stelle'):'<figure class="ks-skizze ist-stelle">'+(k.bild?'<span class="ks-bild"><img alt="" src="'+esc(k.bild)+'"></span>':'')+'<strong>Marke '+esc(k.nr)+'</strong><small>Die Skizze liegt im Papierkorb.</small></figure>':'')+
    d.eigene.map(x=>karte('data-ks-skizze="'+esc(x.id)+'"',x.vorschau,s(x.titel).trim()||'Ohne Titel',tag(x.updated_at))).join('')+'</div>';
}
/* ort: die Karte; o:{sb,task,oeffne(ziel)}. Die Skizzen stehen gleich unter den Feldern. */
async function zeige(ort,{sb,task,oeffne}){
  const platz=ort?.querySelector('[data-ks]');if(!platz||!task?.id)return;let d=null;try{d=await lade(sb,task)}catch(e){console.warn('Skizzen der Aufgabe',e)}
  if(!platz.isConnected)return;platz.innerHTML=markup(d);platz.onclick=e=>{const b=e.target.closest('[data-ks-skizze]');if(b)oeffne({skizze:b.dataset.ksSkizze,marke:b.dataset.ksMarke||'',aufgabe:task.id})};
}
window.TBA_AUFGABE_SKIZZEN=Object.freeze({lade,markup,zeige});
})();
