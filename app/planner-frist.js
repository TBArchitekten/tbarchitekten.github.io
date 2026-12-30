/* Office → Work → Planner: Karte und Terminplan sagen verschiedene Fristen (29.12.2026, Claude; Gari: «no debería esto de tener por ejemplo algún tipo de
   notificación en las tarjetas de Planner … cuando no concuerde con el Terminplan?»). Der Unterschied steht an der Karte, in einer Zeile über dem Board und in der
   offenen Karte. Entschieden wird mit einem Klick: den Termin des Terminplans übernehmen, die Frist der Karte bewusst so lassen, oder den Terminplan nachziehen,
   wenn sein Tag schon vorbei ist. «So lassen» gilt, bis der Terminplan etwas anderes sagt.
   Seit 30.12.2026 folgen Karten, die seine Frist tragen, dem Terminplan von selbst (Datenbank, private.office_karten_folgen). Hier bleiben die mit einer eigenen;
   dass sich andere verschoben haben, steht einmal über dem Board und vierzehn Tage in der offenen Karte.
   Gerechnet wird in planner-terminplan-sync.js; geschrieben werden Beginn, Frist und die Verknüpfung der Karte, immer auf ihren frisch gelesenen Stand.
   window.TBA_PLANNER_FRIST = {zeige, dialog, anKarte}; o: {tasks, projekt:{id}, body, status(text), fertig(), oeffnePlan(id)} */
(()=>{
'use strict';
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)],S=()=>window.TBAPlannerTerminplanSync,sb=()=>window.MINDS_SUPABASE,PLAENE='office_terminplan_instances',KARTEN='isabella_tasks';
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),zahl=(n,e,p)=>n+' '+(n===1?e:p);
const modal=(titel,html)=>window.ISABELLA_APP?.openModal?.(titel,html),zu=()=>window.ISABELLA_APP?.closeModal?.();
const heute=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const kurz=v=>v?v.slice(8,10)+'.'+v.slice(5,7)+'.'+v.slice(2,4):'–',spanne=(a,b)=>(a&&a!==b?kurz(a)+' – ':'')+kurz(b);
// Wie die Frist an der Karte: «4. Dez.»; mit Jahr, wenn es ein anderes ist als an der Karte
const wieKarte=(v,neben)=>new Date(v+'T12:00:00').toLocaleDateString('de-DE',{day:'numeric',month:'short',...(neben&&neben.slice(0,4)===v.slice(0,4)?{}:{year:'numeric'})});
const lang=v=>new Date(v+'T12:00:00').toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric'});

/* ---------- Lesen ---------- */
// Die Pläne bleiben, bis jemand sie ändert; gefragt wird nur nach ihrem Stand.
const lager=new Map();
async function lies(ids){
  if(!ids.length)return [];const a=await sb().from(PLAENE).select('id,updated_at').in('id',ids).eq('is_archived',false);if(a.error)throw Error(a.error.message);
  const neu=(a.data||[]).filter(p=>!lager.has(p.id)||lager.get(p.id).updated_at!==p.updated_at).map(p=>p.id);
  if(neu.length){const r=await sb().from(PLAENE).select('id,phase,state,updated_at').in('id',neu);if(r.error)throw Error(r.error.message);for(const p of r.data||[])lager.set(p.id,p)}
  return (a.data||[]).map(p=>lager.get(p.id)).filter(Boolean);
}
async function stand(tasks){
  const verknuepft=tasks.filter(t=>S().linkOf(t)),plaene=await lies([...new Set(verknuepft.map(t=>S().linkOf(t).instance_id).filter(Boolean))]),r=plaene.map(p=>({p,x:S().plan(tasks,p,{heute:heute()})})),summe=k=>r.reduce((n,{x})=>n+x[k],0);
  return {verknuepft:verknuepft.length,stimmt:summe('unchanged'),erledigt:summe('done'),fehlt:r.flatMap(({x})=>x.missing),anders:r.flatMap(({p,x})=>x.changes.map(c=>({...c,plan:p.id})))};
}

/* ---------- Schreiben ---------- */
let zuletzt=null;   // was der letzte Klick geändert hat, für «Rückgängig»
/* Frisch gelesen und nur, wenn die Karte noch die Tage trägt, die dastanden: Was jemand inzwischen geändert hat, bleibt. → {gut, anders, fehler} */
async function schreibe(l,o,{lassen=false}={}){
  const r=await sb().from(KARTEN).select('id,start_date,due_date,completed_at,metadata').in('id',l.map(c=>c.id));if(r.error)throw Error(r.error.message);
  const da=new Map((r.data||[]).map(t=>[t.id,t])),jetzt=new Date().toISOString(),alt=[];let anders=0,fehler=0;
  await Promise.all(l.map(async c=>{
    const t=da.get(c.id);if(!t||t.completed_at||(t.start_date||null)!==c.before.start_date||(t.due_date||null)!==c.before.due_date){anders++;return}
    const neu=lassen?{metadata:S().metadataEigen(t,c.soll),updated_at:jetzt}:{start_date:c.after.start_date,due_date:c.after.due_date,metadata:S().metadataWith(t,c.after.terminplan_psp),updated_at:jetzt};
    const w=await sb().from(KARTEN).update(neu).eq('id',c.id);if(w.error)fehler++;else alt.push({id:c.id,vor:t,nach:{start_date:lassen?t.start_date||null:c.after.start_date,due_date:lassen?t.due_date||null:c.after.due_date}});
  }));
  if(alt.length)zuletzt={projekt:o.projekt?.id,alt,lassen};return {gut:alt.length,anders,fehler};
}
async function zurueck(o){
  const l=zuletzt?.alt||[];zuletzt=null;const r=await sb().from(KARTEN).select('id,start_date,due_date,metadata').in('id',l.map(x=>x.id));let gut=0;
  for(const x of l){
    const t=(r.data||[]).find(y=>y.id===x.id);if(!t||(t.start_date||null)!==x.nach.start_date||(t.due_date||null)!==x.nach.due_date)continue;const alt=x.vor.metadata?.office_planner||{};
    const w=await sb().from(KARTEN).update({start_date:x.vor.start_date||null,due_date:x.vor.due_date||null,metadata:{...(t.metadata||{}),office_planner:{...(t.metadata?.office_planner||{}),terminplan:alt.terminplan,terminplan_psp:alt.terminplan_psp}},updated_at:new Date().toISOString()}).eq('id',x.id);if(!w.error)gut++;
  }
  await o.fertig();o.status(gut===l.length?'Die Karten tragen wieder ihre vorige Frist.':zahl(gut,'Karte trägt','Karten tragen')+' wieder die vorige Frist, '+(l.length-gut)+' hat inzwischen jemand geändert.');
}
const satz=({gut,anders,fehler},lassen)=>[gut?(lassen?zahl(gut,'Karte behält ihre Frist.','Karten behalten ihre Frist.'):zahl(gut,'Karte hat','Karten haben')+' jetzt den Termin des Terminplans.'):'',anders?zahl(anders,'Karte hat','Karten haben')+' inzwischen andere Tage und '+(anders===1?'bleibt':'bleiben')+', wie '+(anders===1?'sie ist.':'sie sind.'):'',fehler?zahl(fehler,'Karte ließ','Karten ließen')+' sich nicht speichern, bitte noch einmal versuchen.':''].filter(Boolean).join(' ');
// Im Board sagt es die Zeile darüber, mit «Rückgängig»; sonst die Statuszeile.
async function tue(l,o,mehr){try{const e=await schreibe(l,o,mehr);zu();await o.fertig();o.status(e.anders||e.fehler||!$('.work-board')?satz(e,mehr?.lassen):'')}catch(e){console.warn('Frist',e?.message);zu();o.status('Nicht gespeichert, bitte noch einmal versuchen.')}}

/* ---------- Über dem Board und an den Karten ---------- */
let lauf=0;
const zeile=(body,ton,text,knoepfe)=>{const e=document.createElement('div');e.className='work-abschluss work-frist'+(ton?' '+ton:'');e.innerHTML='<span>'+text+'</span>'+knoepfe;(body.querySelector('.work-abschluss')||body.querySelector('.work-planner-toolbar'))?.after(e);return e};
async function zeige(o){
  const n=++lauf,{body,tasks,projekt}=o;body.querySelectorAll('.work-frist').forEach(e=>e.remove());if(!S())return;if(zuletzt&&zuletzt.projekt!==projekt.id)zuletzt=null;
  if(zuletzt){
    const e=zeile(body,'',esc(satz({gut:zuletzt.alt.length,anders:0,fehler:0},zuletzt.lassen)),'<button type="button" data-frist-zurueck>Rückgängig</button><button type="button" data-frist-gut>Schließen</button>');
    e.querySelector('[data-frist-zurueck]').onclick=()=>void zurueck(o).catch(()=>o.status('Nicht gespeichert, bitte noch einmal versuchen.'));e.querySelector('[data-frist-gut]').onclick=()=>{zuletzt=null;e.remove();void zeige(o)};
  }
  if(!tasks.some(t=>!t.completed_at&&S().linkOf(t)))return;let s;try{s=await stand(tasks)}catch(e){console.warn('Frist',e?.message);return}if(n!==lauf||!body.isConnected)return;
  const l=s.anders.filter(c=>c.frist&&!c.eigen);
  for(const c of l)for(const k of body.querySelectorAll('.work-board [data-work-task="'+CSS.escape(c.id)+'"] .work-task-chips')){
    if(k.querySelector('[data-work-frist]'))continue;const b=document.createElement('button');b.type='button';b.className='work-frist-chip';b.dataset.workFrist=c.id;b.textContent='Plan: '+wieKarte(c.after.due_date,c.before.due_date);b.title='Im Terminplan: '+spanne(c.after.start_date,c.after.due_date);
    b.setAttribute('aria-label',c.title+': im Terminplan bis '+lang(c.after.due_date)+'. Entscheiden');b.onclick=e=>{e.stopPropagation();eine(c,o)};b.onkeydown=e=>e.stopPropagation();const f=k.querySelector('.work-due');if(f)f.after(b);else k.prepend(b);
  }
  if(body.querySelector('.work-frist'))return;
  const merk='tba-frist-spaeter:'+projekt.id,zeichen=l.map(c=>c.id+c.after.due_date).sort().join(',');let spaeter='';try{spaeter=sessionStorage.getItem(merk)||''}catch{}if(!l.length||spaeter===zeichen){bewegt(o);return}
  const e=zeile(body,'ist-anders',l.length===1?'«'+esc(l[0].title)+'» hat eine andere Frist als im Terminplan.':l.length+' Karten haben eine andere Frist als im Terminplan.','<button type="button" data-frist-ansehen>Ansehen …</button><button type="button" data-frist-spaeter>Später</button>');
  e.querySelector('[data-frist-ansehen]').onclick=()=>l.length===1?eine(l[0],o):void dialog(o);e.querySelector('[data-frist-spaeter]').onclick=()=>{try{sessionStorage.setItem(merk,zeichen)}catch{}e.remove();bewegt(o)};
}

/* ---------- Von selbst gefolgt ---------- */
// terminplan.gefolgt = {um, fassung, start_date, due_date}: wann die Karte dem Terminplan gefolgt ist und welche Tage sie vorher trug.
const FRISCH=14*864e5,gefolgt=t=>{const g=S()?.linkOf(t)?.gefolgt,um=Date.parse(g?.um||'');return um>Date.now()-FRISCH?{...g,um}:null};
// Einmal je Person und Gerät: Wer die Zeile gesehen hat, liest sie erst wieder, wenn sich noch etwas verschiebt.
function bewegt(o){
  const {body,tasks,projekt}=o,merk='tba-plan-gefolgt:'+projekt.id;let seit=0;try{seit=Number(localStorage.getItem(merk))||0}catch{}
  const l=tasks.filter(t=>!t.completed_at&&gefolgt(t)?.um>seit).sort((a,b)=>String(a.due_date||'').localeCompare(String(b.due_date||'')));if(!l.length)return;
  const e=zeile(body,'','Der Terminplan hat sich geändert: '+(l.length===1?'«'+esc(l[0].title)+'» hat jetzt seinen neuen Termin.':l.length+' Karten haben jetzt ihren neuen Termin.'),'<button type="button" data-plan-gefolgt>Ansehen …</button><button type="button" data-plan-gut>Schließen</button>');
  const gut=()=>{try{localStorage.setItem(merk,String(Math.max(...l.map(t=>gefolgt(t).um))))}catch{}e.remove()};e.querySelector('[data-plan-gut]').onclick=gut;
  e.querySelector('[data-plan-gefolgt]').onclick=()=>{
    modal('Neue Termine aus dem Terminplan','<div class="form pb pf"><p class="small">Diese Karten trugen die Frist des Terminplans und haben seinen neuen Termin bekommen.</p><ul class="pb-liste">'+l.map(t=>{const g=gefolgt(t);return '<li class="pb-zeile"><span><strong>'+esc(t.title)+'</strong><span class="pb-meta">'+esc(spanne(g.start_date,g.due_date))+' → <b>'+esc(spanne(t.start_date,t.due_date))+'</b></span></span></li>'}).join('')+'</ul>'+
      '<div class="confirm-actions">'+(o.oeffnePlan?'<button type="button" class="secondary" id="pfPlan">Terminplan öffnen</button>':'')+'<button type="button" class="primary" id="pfGut">Gut</button></div></div>');
    const plan=$('#pfPlan');if(plan)plan.onclick=()=>{gut();zu();o.oeffnePlan(S().linkOf(l[0]).instance_id)};$('#pfGut').onclick=()=>{gut();zu()};
  };
}

/* ---------- Eine Karte ---------- */
const woher=c=>c.vorgaenge.length?'«'+esc(c.vorgaenge.slice(0,2).join('» und «'))+'»'+(c.vorgaenge.length>2?' und '+(c.vorgaenge.length-2)+' weitere':''):'';
const VORBEI='Dieser Tag ist schon vorbei. Vielleicht ist der Terminplan nachzuziehen, nicht die Karte.';
function eine(c,o){
  modal('Andere Frist als im Terminplan','<div class="form pb pf"><p><b>'+esc(c.title)+'</b></p><dl class="pf-paar"><div><dt>Karte</dt><dd>'+(c.before.due_date?'bis '+esc(lang(c.before.due_date)):'ohne Frist')+'</dd></div><div><dt>Terminplan</dt><dd>bis '+esc(lang(c.after.due_date))+(woher(c)||o.oeffnePlan?'<small>'+woher(c)+(o.oeffnePlan?' <button type="button" class="pb-link" id="pfPlan">Terminplan öffnen</button>':'')+'</small>':'')+'</dd></div></dl>'+(c.vorbei?'<p class="small">'+VORBEI+'</p>':'')+
    '<div class="confirm-actions"><button type="button" class="secondary" id="pfLassen">So lassen</button><button type="button" class="primary" id="pfNehmen">Termin übernehmen</button></div></div>');
  const an=(q,f)=>{const b=$(q);if(b)b.onclick=()=>{$$('.pf button').forEach(x=>{x.disabled=true});f()}};
  an('#pfPlan',()=>{zu();o.oeffnePlan(c.plan)});an('#pfLassen',()=>void tue([c],o,{lassen:true}));an('#pfNehmen',()=>void tue([c],o));
}

/* ---------- Alle: «Termine aus Terminplan» ---------- */
const reihe=(c,an)=>'<li class="pb-zeile"><label class="pb-haken"><input type="checkbox" data-pf="'+esc(c.id)+'"'+(an?' checked':'')+'> <span><strong>'+esc(c.title)+'</strong><span class="pb-meta">'+esc(spanne(c.before.start_date,c.before.due_date))+' → <b>'+esc(spanne(c.after.start_date,c.after.due_date))+'</b>'+(c.before.terminplan_psp!==c.after.terminplan_psp?' · PSP '+esc(c.after.terminplan_psp):'')+(woher(c)?'<br>'+woher(c):'')+'</span></span></label>'+
  (c.frist&&!c.eigen?'<button type="button" class="pb-link" data-pf-lassen="'+esc(c.id)+'">So lassen</button>':'')+'</li>';
async function dialog(o){
  if(!S()){o.status('Terminplan-Abgleich ist nicht geladen. Bitte die Seite neu laden.');return}
  if(!o.tasks.some(t=>S().linkOf(t))){o.status('Keine Aufgabe ist mit dem Terminplan verknüpft.');return}
  o.status('Lese Terminplan …');let s;try{s=await stand(o.tasks)}catch(e){o.status('Terminplan konnte nicht gelesen werden: '+(e?.message||e));return}o.status('');
  const vorbei=s.anders.filter(c=>c.vorbei&&!c.eigen),eigen=s.anders.filter(c=>c.eigen),neu=s.anders.filter(c=>!c.vorbei&&!c.eigen),liste=(l,an)=>'<ul class="pb-liste">'+l.map(c=>reihe(c,an)).join('')+'</ul>';
  modal('Termine aus Terminplan','<div class="form pb pf"><p class="small">'+zahl(s.verknuepft,'verknüpfte Karte','verknüpfte Karten')+' · '+zahl(s.stimmt,'stimmt','stimmen')+' schon'+(s.erledigt?' · '+s.erledigt+' erledigt (unverändert)':'')+'</p>'+(s.anders.length?'<p class="small">Karten mit der Frist des Terminplans folgen ihm von selbst. Hier stehen die mit einer eigenen.</p>':'<p>Alle verknüpften Karten stimmen mit dem Terminplan überein und folgen ihm von selbst.</p>')+(neu.length?liste(neu,true):'')+
    (vorbei.length?'<h4>Im Terminplan schon vorbei</h4><p class="small">Diese Tage liegen zurück. Meist ist dann der Terminplan nachzuziehen, nicht die Karte.'+(o.oeffnePlan?' <button type="button" class="pb-link" id="pfPlan">Terminplan öffnen</button>':'')+'</p>'+liste(vorbei,false):'')+
    (eigen.length?'<details><summary>Bewusst anders ('+eigen.length+')</summary>'+liste(eigen,false)+'</details>':'')+(s.fehlt.length?'<p class="small">Nicht mehr im Terminplan (bleiben unverändert): '+s.fehlt.map(m=>esc(m.title)).join(', ')+'</p>':'')+
    '<div class="confirm-actions"><button type="button" id="workSyncCancel" class="secondary">'+(s.anders.length?'Abbrechen':'Schließen')+'</button>'+(s.anders.length?'<button type="button" id="workSyncApply" class="primary"></button>':'')+'</div></div>');
  $('#workSyncCancel').onclick=zu;const plan=$('#pfPlan');if(plan)plan.onclick=()=>{zu();o.oeffnePlan(vorbei[0].plan)};if(!s.anders.length)return;
  const wahl=()=>{const an=new Set($$('[data-pf]').filter(x=>x.checked).map(x=>x.dataset.pf));return s.anders.filter(c=>an.has(c.id))},zaehle=()=>{const n=wahl().length,b=$('#workSyncApply');b.disabled=!n;b.textContent=n?zahl(n,'Karte','Karten')+' übernehmen':'Übernehmen'};
  $$('[data-pf]').forEach(x=>{x.onchange=zaehle});zaehle();const sperre=()=>$$('.pf button').forEach(b=>{b.disabled=true});
  $('#workSyncApply').onclick=()=>{const l=wahl();sperre();void tue(l,o)};
  // «So lassen» gilt sofort und nur für diese Karte; der Dialog bleibt für die übrigen offen.
  $$('[data-pf-lassen]').forEach(b=>{b.onclick=async()=>{const c=s.anders.find(x=>x.id===b.dataset.pfLassen);b.disabled=true;try{const e=await schreibe([c],o,{lassen:true});if(!e.gut)throw Error('geändert');const li=b.closest('li');s.anders=s.anders.filter(x=>x!==c);li.innerHTML='<span class="pb-meta">'+esc(c.title)+' behält '+(c.before.due_date?'den '+kurz(c.before.due_date):'keine Frist')+'.</span>';zaehle();void o.fertig()}catch{b.disabled=false;b.textContent='Noch einmal'}}});
}

/* ---------- In der offenen Karte ---------- */
/* host: leeres Element unter den Tagen; task: die Karte; werte() → {start, due} aus ihren Feldern; setze(start, due, psp), lassen(soll): speichern wie jede andere Änderung der Karte.
   → Funktion, die nach einer Änderung neu nachsieht, oder null */
async function anKarte({host,task,werte,setze,lassen}){
  const l=S()?.linkOf(task());if(!host||!l?.instance_id||task().completed_at)return null;let p;try{[p]=await lies([l.instance_id])}catch{return null}if(!p||!host.isConnected)return null;
  const zeig=()=>{
    const w=werte(),c=S().plan([{...task(),completed_at:null,start_date:w.start||null,due_date:w.due||null}],p,{heute:heute()}).changes[0];
    if(!c||!c.frist){
      const g=gefolgt(task()),am=g&&lang(new Date(g.um-new Date(g.um).getTimezoneOffset()*6e4).toISOString().slice(0,10));
      if(!g||(task().due_date||'')!==(w.due||''))host.replaceChildren();
      else host.innerHTML='<p class="pf-zeile ruhig"><span>'+(g.due_date&&g.due_date!==w.due?'Am '+esc(am)+' mit dem Terminplan verschoben, vorher bis '+esc(lang(g.due_date)):'Beginn am '+esc(am)+' mit dem Terminplan verschoben'+(g.start_date?', vorher '+esc(lang(g.start_date)):''))+'.</span></p>';
      return;
    }
    host.innerHTML='<p class="pf-zeile'+(c.eigen?' ruhig':'')+'"><span>Im Terminplan bis <b>'+esc(lang(c.after.due_date))+'</b>'+(c.eigen?', hier bewusst anders':c.vorbei?'. Der Tag ist schon vorbei':'')+'.</span><button type="button" data-pf-nimm>Übernehmen</button>'+(c.eigen?'':'<button type="button" data-pf-lass>So lassen</button>')+'</p>';
    host.querySelector('[data-pf-nimm]').onclick=()=>{setze(c.after.start_date,c.after.due_date,c.after.terminplan_psp);zeig()};const b=host.querySelector('[data-pf-lass]');if(b)b.onclick=async()=>{b.disabled=true;await lassen(c.soll);zeig()};
  };zeig();return zeig;
}
window.TBA_PLANNER_FRIST=Object.freeze({zeige,dialog,anKarte});
})();
