/* Office → Work → Planner → «Wochen» (23.12.2026, Claude; Gari: «que un Mitarbeiter sepa, por ejemplo, en mi primera semana del LPH3 tengo que hacer
   estos Aufgaben, y así con las siguientes semanas, todo ligado al Terminplan»). Dieselben Karten wie im Board, auf Wochen verteilt: was fertig
   werden muss, was beginnt, was weiterläuft, und zu welcher Abgabe die Woche führt. Die Tage kommen aus dem Terminplan, auch wenn eine Karte noch
   einen alten Termin trägt; die Aufteilung rechnet planner-wochen-kern.js. Gezeigt wird mit denselben Merkmalen wie im Board (data-work-task,
   data-work-toggle), darum gelten Abhaken, Öffnen und Filter unverändert. */
(()=>{
'use strict';
const K=()=>window.TBA_PLANNER_WOCHEN_KERN,W=()=>window.TBA_WOCHEN,ANSICHT='tba-office-planner-ansicht-v1';
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Board, Wochen oder (karten-platz.js, für Projekte mit Karten der LPH 3) Leistungen
const ANSICHTEN=[['board','Board'],['wochen','Wochen'],['leistungen','Leistungen']];
const ansicht=()=>{try{const a=localStorage.getItem(ANSICHT);return ANSICHTEN.some(x=>x[0]===a)?a:'board'}catch{return 'board'}},setze=x=>{try{localStorage.setItem(ANSICHT,x)}catch{}};
const wahl=(x,leistungen=false)=>'<div class="work-filter-seg ww-wahl" role="group" aria-label="Ansicht des Planners">'+ANSICHTEN.filter(a=>a[0]!=='leistungen'||leistungen).map(([v,l])=>'<button type="button" data-ww-ansicht="'+v+'" aria-pressed="'+(x===v)+'">'+l+'</button>').join('')+'</div>';
const TAGE=['So','Mo','Di','Mi','Do','Fr','Sa'],tag=i=>TAGE[new Date(i+'T12:00:00Z').getUTCDay()]+' '+i.slice(8,10)+'.'+i.slice(5,7)+'.';
const MONATE=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const spanne=(a,b)=>{const [m,n]=[a,b].map(x=>MONATE[Number(x.slice(5,7))-1]);return Number(a.slice(8,10))+'.'+(m===n?'':' '+m)+' – '+Number(b.slice(8,10))+'. '+n};

/* Abgaben und Entscheidungen des Auftraggebers aus den Terminplänen des Projekts; dazu, welche Karten dort inzwischen andere Tage haben. */
async function termine(sb,projekt,tasks){
  const {data,error}=await sb.from('office_terminplan_instances').select('id,phase,state').eq('project_id',projekt).eq('is_archived',false);
  if(error)return {ereignisse:[],anders:new Map(),fehlt:true};
  const check=window.TBA_PROJEKT_CHECK,S=window.TBAPlannerTerminplanSync,ereignisse=[],anders=new Map();
  for(const p of data||[]){
    if(p.state?.project?.entwurf!==true)for(const t of p.state?.tasks||[]){if(t.type!=='milestone'||!/^\d{4}-/.test(t.start||'')||t.status==='Abgeschlossen'||t.actualEnd)continue;const art=W().artVon(t,check);if(art!=='stand')ereignisse.push({am:t.start.slice(0,10),art,name:check.ohneCode(t.name)})}
    for(const c of S?.plan(tasks,p).changes||[])if(!c.eigen&&(c.before.start_date!==c.after.start_date||c.before.due_date!==c.after.due_date))anders.set(c.id,c.after);
  }
  return {ereignisse:ereignisse.sort((a,b)=>a.am.localeCompare(b.am)),anders,fehlt:false};
}

// Welche Wochen jemand auf- oder zugeklappt hat, bleibt beim Neuzeichnen (nach dem Abhaken) so.
const gemerkt=new Map();
function karte(k,unter,{personen,muster}){
  const t=k.task||{},p=personen?.(t)||'';
  return '<article class="ww-karte'+(k.erledigt?' is-done':'')+'" data-work-task="'+esc(k.id)+'" tabindex="0">'+
    (muster?'':'<button type="button" class="work-task-toggle '+(k.erledigt?'is-checked':'')+'" data-work-toggle="'+esc(k.id)+'" aria-label="'+(k.erledigt?'Wieder öffnen':'Erledigen')+': '+esc(k.titel)+'" aria-pressed="'+!!k.erledigt+'">'+(k.erledigt?'✓':'')+'</button>')+
    '<div><strong>'+esc(k.titel)+'</strong><small>'+esc(unter)+'</small></div>'+p+'</article>';
}
const spalte=(titel,l,unter,o,art)=>l.length?'<section class="ww-spalte" data-ww-spalte="'+art+'"><h4>'+titel+'</h4>'+l.map(k=>karte(k,unter(k),o)).join('')+'</section>':'';
function klappe(schluessel,offen,klasse,kopf,inhalt,o){
  const m=gemerkt.get(o.projekt+':'+schluessel);
  return '<details class="ww-woche '+klasse+'" data-ww="'+esc(schluessel)+'"'+((m??offen)?' open':'')+'><summary>'+kopf+'</summary>'+inhalt+'</details>';
}
const kopf=(gross,klein,mitte,rechts)=>'<strong>'+gross+(klein?'<small>'+klein+'</small>':'')+'</strong><span>'+mitte+'</span><em data-ww-zahl>'+rechts+'</em>';
const ereignis=e=>(e.art==='entscheidung'?'Entscheidung des Auftraggebers: ':'')+esc(e.name)+', '+tag(e.am);
const mitte=w=>w.abgaben.length?w.abgaben.slice(0,3).map(e=>'<b>'+ereignis(e)+'</b>').join('')+(w.abgaben.length>3?'<i>und '+(w.abgaben.length-3)+' weitere</i>':''):w.fuehrtZu?'führt zu: '+esc(w.fuehrtZu.name)+', '+tag(w.fuehrtZu.am):'';
/* o: {projekt,tasks,buckets,plan,heute,personen(task)→HTML} oder {muster: Bibliothek}. */
function html(o){
  const eimer=new Map((o.buckets||[]).map(b=>[b.id,b.name])),name=k=>eimer.get(k.task?.work_bucket_id)||'';
  const drin=(w,fertig,beginnen)=>'<div class="ww-spalten">'+spalte('Fertig werden',w.fertig,fertig,o,'fertig')+spalte('Beginnen',w.beginnen,beginnen,o,'beginnen')+'</div>'+
    (w.laufen.length?'<p class="ww-weiter"><b>Läuft weiter:</b> '+w.laufen.map(k=>'<button type="button" data-work-task="'+esc(k.id)+'">'+esc(k.titel)+'</button>').join(' ')+'</p>':'');
  if(o.muster){
    const {karten,abgaben}=K().ausMuster(o.muster),alle=K().aufteilen(karten,{abgaben}),nr=t=>alle.find(w=>t>=w.montag&&t<=W().plus(w.montag,6))?.nr;
    return '<div class="ww ww-muster" data-ww-projekt="muster">'+K().zusammen(alle).map((w,i)=>klappe('w'+w.nr,i<2,'',kopf(K().wocheText(w),'',w.abgaben.length?w.abgaben.map(a=>'<b>Abgabe '+esc(a.id)+': '+esc(a.name)+'</b>').join(''):w.fuehrtZu?'führt zu '+esc(w.fuehrtZu.id)+' · '+esc(w.fuehrtZu.name):'',K().kurz(w)),
      drin(w,k=>K().ROLLEN[k.rolle],k=>K().ROLLEN[k.rolle]+' · bis Woche '+nr(k.ende)+(k.bedingt?' · nur, wenn es zutrifft':'')),{...o,muster:true,projekt:'muster'})).join('')+'</div>';
  }
  const anders=o.plan?.anders||new Map(),tasks=(o.tasks||[]).map(t=>anders.has(t.id)?{...t,start_date:anders.get(t.id).start_date,due_date:anders.get(t.id).due_date}:t);
  const r=K().ausPlanner(tasks,{heute:o.heute,abgaben:o.plan?.ereignisse||[]}),diese=W().montag(o.heute),naechste=W().plus(diese,7),mit=(...x)=>x.filter(Boolean).join(' · ');
  const wochen=r.wochen.map(w=>{
    const gross=w.montag===diese?'Diese Woche':w.montag===naechste?'Nächste Woche':K().kwText(w);
    return klappe(w.montag,w.montag<=naechste,w.montag===diese?'ww-diese':'',kopf(gross,(gross.startsWith('KW')?'':K().kwText(w)+' · ')+spanne(w.montag,w.freitag),mitte(w),K().kurz(w)),
      drin(w,k=>mit(k.erledigt?'erledigt':'bis '+tag(k.ende),name(k)),k=>mit('ab '+tag(k.start)+(k.ende?', bis '+tag(k.ende):''),name(k))),o);
  }).join('');
  const block=(schluessel,offen,klasse,titel,text,l,unter)=>l.length?klappe(schluessel,offen,klasse,kopf(titel,'',text,l.length+(l.length===1?' Karte':' Karten')),'<div class="ww-spalten">'+spalte('',l,unter,o,'liste')+'</div>',o):'';
  const hinweis=anders.size?'<p class="ww-hinweis">'+(anders.size===1?'Eine Karte trägt':anders.size+' Karten tragen')+' noch den Termin von vorher; hier stehen schon die Tage des Terminplans. <button type="button" data-work-terminplan-sync>Termine übernehmen …</button></p>':o.plan?.fehlt?'<p class="ww-hinweis">Der Terminplan ließ sich gerade nicht lesen. Es gelten die Termine der Karten.</p>':'';
  const leer=!r.wochen.length&&!r.ueberfaellig.length?'<div class="work-empty work-empty-wide">Noch hat keine offene Karte einen Termin. «Aus der Bibliothek …» legt die Karten einer Leistungsphase mit den Terminen des Terminplans an.</div>':'';
  return '<div class="ww" data-ww-projekt="'+esc(o.projekt)+'">'+hinweis+leer+
    block('ueberfaellig',r.ueberfaellig.length<=8,'ww-offen','Noch offen','aus früheren Wochen',r.ueberfaellig,k=>mit('fällig war '+tag(k.ende),name(k)))+wochen+
    block('ohne',false,'ww-ohne','Ohne Termin','',r.ohne,k=>name(k))+
    (r.fertigVorher?'<p class="ww-fuss">'+(r.fertigVorher===1?'Eine Karte':r.fertigVorher+' Karten')+' aus früheren Wochen '+(r.fertigVorher===1?'ist':'sind')+' erledigt; '+(r.fertigVorher===1?'sie steht':'sie stehen')+' im Board.</p>':'')+'</div>';
}
/* Der Filter des Planners: Karten, die nicht passen, treten zurück, Zahlen und Überschriften ziehen nach. → {gezeigt,alle} (jede Karte zählt einmal) */
function filtern(body,passt){
  const alle=new Set(),gezeigt=new Set();
  body.querySelectorAll('.ww-woche').forEach(w=>{
    const z={fertig:0,beginnen:0,liste:0,laufen:0};
    w.querySelectorAll('[data-work-task]').forEach(k=>{const id=k.dataset.workTask,ja=passt(id);alle.add(id);if(ja)gezeigt.add(id);k.hidden=!ja;if(ja)z[k.closest('[data-ww-spalte]')?.dataset.wwSpalte||'laufen']++});
    w.querySelectorAll('.ww-spalte').forEach(s=>{s.hidden=!s.querySelector('[data-work-task]:not([hidden])')});const l=w.querySelector('.ww-weiter');if(l)l.hidden=!z.laufen;
    const liste=!!w.querySelector('[data-ww-spalte="liste"]'),n=k=>Array(k).fill(0);
    w.querySelector('[data-ww-zahl]').textContent=liste?z.liste+(z.liste===1?' Karte':' Karten'):z.fertig+z.beginnen+z.laufen?K().kurz({fertig:n(z.fertig),beginnen:n(z.beginnen),laufen:n(z.laufen),ruhig:!z.fertig&&!z.beginnen}):w.querySelector('summary b')?'':'nichts';
    w.classList.toggle('ist-leer',!(z.fertig+z.beginnen+z.laufen+z.liste));if(liste)w.hidden=!z.liste;
  });
  return {gezeigt:gezeigt.size,alle:alle.size};
}
function binden(body,{neu}){
  body.querySelectorAll('[data-ww-ansicht]').forEach(b=>b.addEventListener('click',()=>{if(b.getAttribute('aria-pressed')==='true')return;setze(b.dataset.wwAnsicht);void neu()}));
  const p=body.querySelector('.ww')?.dataset.wwProjekt;
  body.querySelectorAll('.ww-woche').forEach(d=>d.addEventListener('toggle',()=>gemerkt.set(p+':'+d.dataset.ww,d.open)));
}
window.TBA_PLANNER_WOCHEN=Object.freeze({ansicht,wahl,termine,html,filtern,binden});
})();
