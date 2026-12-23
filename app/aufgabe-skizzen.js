/* TBA Office · Woher eine Aufgabe kommt (23.12.2026, Claude): Ist sie aus einer Marke im Skizzenbuch entstanden, steht in ihrer Karte der Ausschnitt
   und führt an die Stelle zurück. Das Skizzenbuch ist zum Denken und Sprechen da, kein Werkzeug der Karten (Edgar Martínez, 23.12.2026): Es
   ersetzt keinen Plan. Gelesen wird nur. window.TBA_AUFGABE_SKIZZEN. */
(()=>{
'use strict';
const s=v=>v===undefined||v===null?'':String(v),esc=t=>s(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),BUCKET='minds-work';
// Personen ohne Zugang zum Projekt bekommen keine Zeile; dann steht hier nichts.
async function lade(sb,task){
  const k=task?.metadata?.skizze;if(!task?.project_id||!k?.id)return null;const still=async f=>{try{const r=await f;return r.error?null:r.data}catch{return null}};
  const stelle=await still(sb.from('office_skizzen').select('id,titel,vorschau,archiviert').eq('id',k.id).maybeSingle());if(!stelle)return null;
  // Der Ausschnitt liegt als Anhang bei der Aufgabe; fehlt er, zeigt die Karte die Vorschau der ganzen Skizze.
  const bild=(task.attachments||[]).find(a=>/^image\//.test(s(a?.mime))&&/marke-/.test(s(a?.path))),adresse=bild?await still(sb.storage.from(BUCKET).createSignedUrl(bild.path,3600)):null;
  return {...k,titel:s(stelle.titel),da:!stelle.archiviert,bild:adresse?.signedUrl||s(stelle.vorschau)};
}
function markup(k){
  if(!k)return '';const bild=k.bild?'<span class="ks-bild"><img alt="" src="'+esc(k.bild)+'"></span>':'';
  return '<div class="ks">'+(k.da?'<button type="button" class="ks-skizze" data-ks-skizze="'+esc(k.id)+'" data-ks-marke="'+esc(k.marke||'')+'">'+bild+'<strong>Marke '+esc(k.nr)+'</strong><small>'+esc(k.titel||'Zur Stelle in der Skizze')+'</small></button>'
    :'<figure class="ks-skizze">'+bild+'<strong>Marke '+esc(k.nr)+'</strong><small>Die Skizze liegt im Papierkorb.</small></figure>')+'</div>';
}
/* ort: die Karte; o:{sb,task,oeffne(ziel)} */
async function zeige(ort,{sb,task,oeffne}){
  const platz=ort?.querySelector('[data-ks]');if(!platz||!task?.id)return;let k=null;try{k=await lade(sb,task)}catch(e){console.warn('Marke der Aufgabe',e)}
  if(!platz.isConnected)return;platz.innerHTML=markup(k);platz.onclick=e=>{const b=e.target.closest('[data-ks-skizze]');if(b)oeffne({skizze:b.dataset.ksSkizze,marke:b.dataset.ksMarke||''})};
}
window.TBA_AUFGABE_SKIZZEN=Object.freeze({lade,markup,zeige});
})();
