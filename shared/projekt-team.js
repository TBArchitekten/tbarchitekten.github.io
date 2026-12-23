/* TBA Office · Im Team des Projekts (23.12.2026, Claude; Durchsicht vom 22.12.2026). Die Dateien eines Projekts sieht und schreibt nur sein
   Team, auch die Büroleitung (Regel in der Datenbank). Wer ein Projekt führt und nicht dabei ist, nimmt sich hier mit einem Klick auf:
   Gefragt wird erst, wenn es darauf ankommt, und danach geht es weiter. Eigener Dialog, damit ihn jede Werkzeugseite nutzen kann. */
(function(){
'use strict';
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),dabei=new Set();let fragt=null;
function frage(name){
  return new Promise(ok=>{
    const d=document.createElement('dialog');let ja=false;d.dataset.projektteam='';d.setAttribute('aria-labelledby','pt-titel');
    d.style.cssText='border:1px solid var(--m-border);border-radius:18px;padding:22px 24px;max-width:min(520px,calc(100vw - 32px));color:var(--m-ink);background:var(--m-paper)';
    d.innerHTML='<h2 id="pt-titel" style="margin:0 0 10px;font-size:19px;letter-spacing:-.015em">Ins Projektteam?</h2><p style="margin:0 0 18px;font-size:14.5px;line-height:1.5">Dateien ansehen und ablegen kann nur das Team von «'+esc(name)+'», und Sie sind noch nicht dabei. Dann sehen Sie auch die Fristen und Mitteilungen des Projekts.</p>'+
      '<div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:flex-end"><button type="button" class="btn" data-nein>Abbrechen</button><button type="button" class="btn btn-primary" data-ja autofocus>Ins Team aufnehmen</button></div>';
    d.querySelector('[data-ja]').onclick=()=>{ja=true;d.close()};d.querySelector('[data-nein]').onclick=()=>d.close();d.onclose=()=>{d.remove();ok(ja)};document.body.append(d);d.showModal();
  });
}
/* true: im Team, oder gerade aufgenommen; false: nicht gewollt. Lässt sich nicht nachsehen, geht es weiter: Dann entscheidet die Datenbank. */
function sicher({sb,projekt,ich}){
  if(dabei.has(projekt.id))return Promise.resolve(true);
  return fragt=fragt||(async()=>{
    const {data,error}=await sb.from('office_project_members').select('user_id').eq('project_id',projekt.id).eq('user_id',ich).limit(1);
    if(!error&&!data?.length){
      if(!await frage(projekt.name))return false;
      const r=await sb.from('office_project_members').insert({project_id:projekt.id,user_id:ich,added_by:ich});if(r.error&&String(r.error.code)!=='23505')throw Error('Das Aufnehmen ging nicht: '+r.error.message);
    }
    if(!error)dabei.add(projekt.id);return true;
  })().finally(()=>{fragt=null});
}
window.TBA_PROJEKTTEAM=Object.freeze({sicher});
})();
