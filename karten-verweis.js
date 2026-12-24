/* TBA Office · Wofür: Jede Liste und jedes Werkzeug nennt die Aufgaben der Phase, für die man es braucht, mit ihrem Stand im Projekt (23.12.2026,
   Claude). Der Weg zurück von karten-platz.js: dort bringt die Karte ihr Werkzeug mit, hier sagt das Werkzeug, welche Karten auf es warten.
   Einbinden nach karten-werkzeuge.js: <script src="./karten-verweis.js" data-werkzeug="skizzen">; ohne Angabe gilt die offene Liste (?liste=).
   Die Zeile steht unter der Überschrift der Seite (data-ort: an ihrem Ende) und bleibt, auch wenn die Seite neu zeichnet. Nur lesen.
   data-nicht: Ist dieses Element da, steht sie nicht da (eine einzelne Ausgabe wird nicht für alle Aufgaben gebraucht, der Austausch schon). */
(()=>{
'use strict';
const ICH=document.currentScript,FEST=(ICH?.dataset.werkzeug||'').split(' ').filter(Boolean),TABELLE=ICH?.dataset.tabelle||'',ORT=ICH?.dataset.ort||'',NICHT=ICH?.dataset.nicht||'';
const W=()=>window.TBA_KARTEN_WERKZEUGE,sb=()=>window.MINDS_SUPABASE,UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const s=v=>v===null||v===undefined?'':String(v),esc=t=>s(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),wahr=(n,e,m)=>n+' '+(n===1?e:m);
const tag=i=>/^\d{4}-/.test(s(i))?s(i).slice(8,10)+'.'+s(i).slice(5,7)+'.':'',IM_REITER=window.self!==window.top&&window.name!=='tba-werkzeug';
let projekt='',ve='',tasks=null,geholt=0,offen=false,laeuft=null;
const param=k=>new URLSearchParams(location.search).get(k)||'';
// Welche Werkzeuge gerade offen sind: fest je Seite, oder die Liste aus der Adresse; eine Mustermappe ist eine Vorlage mit eigener Ansicht.
const schluessel=()=>FEST.length?FEST:param('liste')?[W().werkzeugDerListe(param('liste'))].filter(Boolean):param('werkzeug')==='mustermappe'||param('vorlage')&&document.querySelector('.mm,[data-mm],.mm-seite')?['mappe']:[];
async function hole(){
  if(laeuft)return laeuft;if(Date.now()-geholt<15000)return;
  return laeuft=(async()=>{
    const {data}=await sb().auth.getSession();if(!data?.session)return;
    if(!projekt){if(UUID.test(param('projekt')))projekt=param('projekt');else if(TABELLE&&UUID.test(param('id'))){const r=await sb().from(TABELLE).select(TABELLE==='office_vergaben'?'project_id,ve':'project_id').eq('id',param('id')).maybeSingle();projekt=s(r.data?.project_id);const n=s(r.data?.ve).replace(/\D/g,'');if(n)ve=n.padStart(2,'0')}}
    if(!UUID.test(projekt))return;
    const r=await sb().from('isabella_tasks').select('id,title,due_date,completed_at,code:metadata->office_planner->>task_code').eq('project_id',projekt).is('archived_at',null).limit(1000);
    if(!r.error){tasks=(r.data||[]).filter(t=>t.code);geholt=Date.now()}
  })().catch(e=>console.warn('Aufgaben zum Werkzeug',e)).finally(()=>{laeuft=null});
}
function meine(){
  // Die Karte sagt selbst, womit sie erledigt wird; das gilt auch für die Karten einer Vergabe, die mehrere der Bibliothek bündeln.
  const S=schluessel(),tun=code=>W().karte(code)?.w.find(x=>S.includes(x[0]))?.[1]||'',heute=new Date().toLocaleDateString('sv-SE');
  return (tasks||[]).filter(t=>tun(t.code)&&(!ve||t.code.startsWith('VE00.')||t.code.startsWith('VE'+ve+'.'))).map(t=>({...t,tun:tun(t.code),spaet:!t.completed_at&&!!t.due_date&&t.due_date<heute})).sort((a,b)=>!!a.completed_at-!!b.completed_at||s(a.due_date||'9').localeCompare(s(b.due_date||'9'))||a.code.localeCompare(b.code));
}
const STIL='.kv{margin:8px 0 0;font-size:13.5px;line-height:1.45;color:var(--m-ink-soft)}.kv>button{font:inherit;padding:0;border:0;background:none;color:inherit;text-align:left;cursor:pointer}.kv>button b{font-weight:600;color:var(--m-link)}.kv>button:hover b{text-decoration:underline;text-underline-offset:3px}.kv button:focus-visible{outline:2px solid var(--m-blue);outline-offset:2px;border-radius:4px}'+
  '.kv ul{list-style:none;margin:8px 0 4px;padding:4px 0;max-width:640px;border:1px solid var(--m-border);border-radius:14px;background:var(--m-paper)}.kv li+li{border-top:1px solid var(--m-border)}.kv li button{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:1px 14px;width:100%;padding:9px 14px;border:0;background:none;font:inherit;text-align:left;cursor:pointer;color:var(--m-ink-soft)}.kv li button:hover{background:var(--m-surface)}'+
  '.kv li b{font-weight:600;color:var(--m-ink)}.kv li small{grid-column:1;font-size:12.5px}.kv li em{grid-row:1;grid-column:2;font-style:normal;font-size:12.5px;white-space:nowrap}.kv li em.spaet{color:var(--m-attention)}.kv li.fertig b{font-weight:500;color:var(--m-ink-soft)}@media print{.kv{display:none}}';
function zeichne(){
  const h=ORT?document.querySelector(ORT):[...document.querySelectorAll('header h1')].find(x=>!x.closest('dialog,[hidden]')),eltern=ORT?h:h?.parentElement;if(!eltern||!W()||!tasks)return;
  if(NICHT&&document.querySelector(NICHT)){eltern.querySelector(':scope>.kv')?.remove();return}
  const l=meine(),da=eltern.querySelector(':scope>.kv'),marke=JSON.stringify([offen,l.map(t=>[t.id,t.completed_at,t.due_date,t.title])]);
  if(!l.length){da?.remove();return}if(da?.dataset.marke===marke&&eltern.lastElementChild===da)return;
  if(!document.getElementById('kv-stil')){const st=document.createElement('style');st.id='kv-stil';st.textContent=STIL;document.head.append(st)}
  const auf=l.filter(t=>!t.completed_at),n=auf[0],kv=da||document.createElement('div');kv.className='kv';kv.dataset.marke=marke;
  kv.innerHTML='<button type="button" data-kv-auf aria-expanded="'+offen+'">Gebraucht für <b>'+wahr(l.length,'Aufgabe','Aufgaben')+'</b>'+(n?', als Nächstes: '+esc(n.title)+(n.due_date?' ('+(n.spaet?'fällig war ':'bis ')+tag(n.due_date)+')':''):'; alle sind erledigt')+'</button>'+
    (offen?'<ul>'+l.map(t=>'<li'+(t.completed_at?' class="fertig"':'')+'><button type="button" data-kv-aufgabe="'+esc(t.id)+'"><b>'+esc(t.title)+'</b><em'+(t.spaet?' class="spaet"':'')+'>'+(t.completed_at?'erledigt':t.due_date?(t.spaet?'fällig war ':'bis ')+tag(t.due_date):'ohne Termin')+'</em><small>'+esc(t.tun)+'</small></button></li>').join('')+'</ul>':'');
  kv.onclick=e=>{if(e.target.closest('[data-kv-auf]')){offen=!offen;zeichne();return}const b=e.target.closest('[data-kv-aufgabe]');if(!b)return;
    if(IM_REITER)window.parent.postMessage({tbaOfficeTool:'oeffnen',kind:'aufgabe',id:b.dataset.kvAufgabe},location.origin);else location.href='./app/#section=work&project='+encodeURIComponent(projekt)+'&task='+encodeURIComponent(b.dataset.kvAufgabe)};
  if(eltern.lastElementChild!==kv)eltern.append(kv);
}
let bild=0;const bald=()=>{if(!bild)bild=requestAnimationFrame(()=>{bild=0;if(W()&&schluessel().length)void hole().then(zeichne)})};
new MutationObserver(bald).observe(document.body,{childList:true,subtree:true});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){geholt=0;bald()}});
window.TBA_KARTEN_VERWEIS=Object.freeze({neu:()=>{geholt=0;bald()}});bald();
})();
