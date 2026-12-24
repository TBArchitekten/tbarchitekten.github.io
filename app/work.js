(()=>{'use strict';
// TBA Office: Window's Work (gari01234/minds apps/isabella/work.js) for shared office projects.
// Projects are the office's (all of them, not "mine"); Panorama shows the next 14 days and the project's
// Terminpläne; «Wissen» is the Projektwissen of the team (office-wissen.js, 26.11.2026); Threads are private
// conversations with the member's own assistant; the Akte parts stay off until the office has them.
const OFFICE=true;
const OFFICE_ROOT='__office__';
// Gari, 07.11.2026: the shared Büro Desktop stays hidden for now; Work shows the project Desktops.
const SHOW_BURO=false;
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sb=window.MINDS_SUPABASE;
const DEFAULT_BUCKETS=['Projektorganisation','Entwurf','Genehmigung','Ausführungsplanung','Ausschreibung/Vergabe','Baustelle','Dokumentation'];
// Nennt die Adresse ein Projekt («‹ Zum Projekt» in den Werkzeugen, «Zum Projekt» nach dem Projektbeginn, ein geschickter Link), gilt es
// vor dem zuletzt geöffneten (22.12.2026: Work überlas es und öffnete das vorige). Wer dann wechselt, nimmt die Adresse mit.
const ausAdresse=()=>{const q=new URLSearchParams(String(location.hash||'').replace(/^#/,'')),id=q.get('section')==='work'?String(q.get('project')||''):'';return OFFICE&&/^[0-9a-f-]{36}$/i.test(id)?id:''};
const adresseNach=()=>{const id=ausAdresse();if(id&&id!==projectKey)history.replaceState(null,'','#section=work'+(projectKey===OFFICE_ROOT?'':'&project='+encodeURIComponent(projectKey)))};
const genannt=ausAdresse(),anderes=!!genannt&&genannt!==localStorage.getItem('minds-work-project');if(anderes)localStorage.setItem('minds-work-project',genannt);
let projectKey=genannt||localStorage.getItem('minds-work-project')||OFFICE_ROOT,view=!anderes&&localStorage.getItem('minds-work-view')||'overview',folderId=null,project=null,folders=[],files=[],buckets=[],tasks=[],threads=[],activeThreadId=null,bound=false,pendingTaskFiles=[],editingAttachments=[],draggedWorkTaskId=null,draggedWorkBucketId=null;
const workSignedCache=new Map();
let team=[],reviewSettings=null,reviewReportLimit=20,workRenderVersion=0;
/* Purely visual preferences and labels; no task statuses are rewritten. */
const WORK_MOBILE_LAYOUT_KEY='minds-work-mobile-planner-layout-v1';
// Das Board behält seine Stelle (Gari, 23.11.2026): nach einer Änderung in einem Bucket ganz rechts sprang es an den
// Anfang zurück, weil jedes Neuzeichnen das Board ersetzt. Gemerkt werden je Projekt die seitliche Position, die
// Position in jedem Bucket und welche «Erledigte Aufgaben» offen sind. Das Board trägt sein Projekt; ein anderes
// Projekt (oder das Muster) beginnt links.
let boardMemory=null;
const boardKey=()=>project?(project.id??project.client_key):null;
function rememberBoard(body){
  const board=body?.querySelector('.work-board');
  if(!board)return;
  const buckets={};
  board.querySelectorAll('.work-bucket').forEach(b=>{
    buckets[b.dataset.workBucketDrop||'__none']={top:b.querySelector('.work-bucket-scroll')?.scrollTop||0,
      done:!!b.querySelector('details.work-completed')?.open,info:b.classList.contains('is-info-open')};
  });
  boardMemory={project:board.dataset.workBoardProject||'',left:board.scrollLeft,top:board.scrollTop,page:body.scrollTop,buckets};
}
function restoreBoard(body){
  const board=body?.querySelector('.work-board'),m=boardMemory;
  if(!board||!m||!m.project||m.project!==board.dataset.workBoardProject)return;
  board.querySelectorAll('.work-bucket').forEach(b=>{
    const s=m.buckets[b.dataset.workBucketDrop||'__none'];if(!s)return;
    const done=b.querySelector('details.work-completed');if(done&&s.done)done.open=true;
    const info=b.querySelector('[data-work-bucket-info]');
    if(info&&s.info){b.classList.add('is-info-open');info.setAttribute('aria-expanded','true');const l=info.querySelector('span');if(l)l.textContent='Info ausblenden'}
    const scroll=b.querySelector('.work-bucket-scroll');if(scroll)scroll.scrollTop=s.top;
  });
  board.scrollLeft=m.left;board.scrollTop=m.top;body.scrollTop=m.page;
}
// Muster-Planner (06.12.2026; LPH 6 und 7 seit 19.12.2026, LPH 5 seit 20.12.2026, LPH 1 und 2 seit 22.12.2026):
// #section=work&muster=LPH2, &muster=LPH3, &muster=LPH5
// oder &muster=LPH6, nur Ansicht. hilfe: die Anleitung mit jeder Karte und jedem Prüfpunkt (die LPH 6 und 7 hat keine).
const MUSTER_PLANNER={
  LPH2:{titel:'Muster-Planner · LPH 1 und 2',kurz:'Muster LPH 1 und 2',key:'__muster_lph2__',daten:'./data/muster-planner-lph2-v0.1.json?v=lph2-01',art:'Abgabe',hilfe:'planner-lph2-hilfe.html',codes:'L1 und L2'},
  LPH3:{titel:'Muster-Planner · LPH 3',kurz:'Muster LPH 3',key:'__muster_lph3__',daten:'./data/muster-planner-lph3-v0.3.json?v=lph3-038',art:'Abgabe',hilfe:'planner-lph3-hilfe.html',codes:'L3'},
  LPH5:{titel:'Muster-Planner · LPH 5',kurz:'Muster LPH 5',key:'__muster_lph5__',daten:'./data/muster-planner-lph5-v0.1.json?v=lph5-02',art:'Abgabe',hilfe:'planner-lph5-hilfe.html',codes:'L5'},
  LPH6:{titel:'Muster-Planner · LPH 6 und 7',kurz:'Muster LPH 6 und 7',key:'__muster_lph67__',daten:'./data/muster-planner-lph67-v0.1.json?v=lph67-01',art:'Schritt'}
};
function musterPhase(){if(!OFFICE)return null;const m=new URLSearchParams(String(location.hash||'').replace(/^#/,'')).get('muster');return Object.hasOwn(MUSTER_PLANNER,m||'')?m:null}
function isMusterPlanner(){return !!musterPhase()}
// In der Leiste des Musters: Anleitung und Codes der Phase, wenn es sie gibt.
function musterHilfe(phase){
  const M=MUSTER_PLANNER[phase||'LPH3'];if(!M?.hilfe)return '';
  return '<a href="../'+M.hilfe+'" class="work-muster-return" title="Jede Karte und jeder Prüfpunkt erklärt">Anleitung</a>'+
    '<a href="../'+M.hilfe+'#alle-codes" class="work-muster-return" title="Alle Codes ('+M.codes+'.…) mit Bedeutung und Karte">Codes</a>';
}
// Each member names the assistant (Gari, 28.11.2026); «KI-Assistent» until they do (assistant-i18n.js). A member's
// own threads use that name; what the whole project team reads (Akte-Pflege, Lesart) says «KI».
const KI=t=>{try{if(typeof window.MINDS_ASSISTANT_TEXT==='function')return String(window.MINDS_ASSISTANT_TEXT(t))}catch{}
  return String(t).replace(/\{(name|Wer|wer|wem|wen)\}/g,(_,k)=>({name:'KI-Assistent',Wer:'Der KI-Assistent',wer:'der KI-Assistent',wem:'dem KI-Assistenten',wen:'den KI-Assistenten'})[k])};

function setStatus(t=''){const el=$('#workStatus');if(el)el.textContent=t}
function safeName(name){return String(name||'file').replace(/[^a-zA-Z0-9._-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,150)||'file'}
function sourceKind(file){const n=String(file?.name||'').toLowerCase(),m=String(file?.type||'');if(n.endsWith('.eml')||n.endsWith('.msg')||m==='message/rfc822')return'email';if(m.startsWith('image/'))return'image';if(/\.(pdf|doc|docx|xls|xlsx|ppt|pptx|txt|rtf)$/i.test(n))return'document';return'file'}
// streng: Ließ sich die Anmeldung nur gerade nicht erneuern (kein Netz), ist das ein Fehler der Verbindung und keine fehlende Anmeldung.
async function getSession(streng=false){if(!sb)return null;const {data,error}=await sb.auth.getSession();if(streng&&error&&!data?.session)throw error;return data?.session||null}
async function loadProject(knownSession=null){const session=knownSession||await getSession();if(!session)return null;const {data,error}=await sb.from('isabella_projects').select('id,client_key,name,number').eq('client_key',projectKey).maybeSingle();if(error)throw error;return data||null}
function bindStatic(){
  if(bound)return;bound=true;
  $('.work-project-switch')?.addEventListener('click',e=>{const b=e.target.closest('[data-work-project]');if(!b)return;
    if(isMusterPlanner())history.replaceState(null,'','#section=work');
    if(b.dataset.workProject!==projectKey){retireToolPanes();abschnitte.clear();schliesseAbschnittMenu()}
    projectKey=b.dataset.workProject;localStorage.setItem('minds-work-project',projectKey);adresseNach();if(projectKey===OFFICE_ROOT)view='desktop';folderId=null;activeThreadId=null;reviewReportLimit=20;void render()});
  $$('[data-work-view]').forEach(b=>b.onclick=()=>{view=b.dataset.workView;localStorage.setItem('minds-work-view',view);paintChrome();void render()});
  $('[data-work-abschnitte]')?.addEventListener('click',e=>oeffneAbschnittMenu(e.currentTarget));
  const host=$('#workToolHost');
  host?.addEventListener('click',e=>{
    if(e.target.closest('[data-work-retry]')){void render();return}
    const pick=e.target.closest('[data-work-tool-pick]');
    if(pick){void switchToolInstance(pick.closest('[data-work-tool-pane]'),pick.dataset.workToolPick);return}
    if(e.target.closest('[data-work-tool-create]'))void createToolInstance(e.target.closest('[data-work-tool-pane]'));
  });
  window.addEventListener('message',onToolMessage);
  window.addEventListener('online',workWiederDa);document.addEventListener('visibilitychange',workWiederDa);
  window.addEventListener('message',onToolOeffnen);
  const input=$('#workFileInput');if(input)input.onchange=()=>{const fs=[...(input.files||[])];input.value='';if(fs.length)void uploadFiles(fs)};
  const body=$('#workBody');
  body?.addEventListener('click',e=>{
    if(e.target.closest('[data-work-retry]')){void render();return}
    // «Besprechung nachbereiten» (22.12.2026): ein neues Gespräch im Austausch.
    const rede=e.target.closest('[data-work-gespraech]');
    if(rede&&e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){e.preventDefault();oeffneAustausch({gespraech:rede.dataset.workGespraech});return}
    // Terminplan-Links im Panorama öffnen den Reiter; mit gedrückter Taste bleibt es ein normaler Link.
    const link=e.target.closest('[data-work-open-tool]');
    if(link&&e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){
      e.preventDefault();
      // Ein Ablauf (Panorama): die Seite im Reiter lädt mit ihm neu, auch wenn sie schon offen ist; was dort noch
      // aussteht, wird vorher gespeichert.
      // Eine Zeile einer Liste (29.11.2026, aus «Wissen → Entscheidungen»): wie ein Ablauf, die Seite lädt mit ihr neu.
      if(link.dataset.workToolAblauf||link.dataset.workToolZeile){
        if(link.dataset.workToolAblauf)listenAblauf=link.dataset.workToolAblauf;
        else listenZiel={liste:link.dataset.workToolListe||'',zeile:link.dataset.workToolZeile};
        const offen=$$('#workToolHost [data-work-tool-pane="'+link.dataset.workOpenTool+'"] iframe');
        void Promise.all(offen.map(f=>flushToolFrame(f).then(()=>f.remove()))).then(()=>openToolTab(link.dataset.workOpenTool,link.dataset.workToolId));
        return;
      }
      openToolTab(link.dataset.workOpenTool,link.dataset.workToolId);
    }
  });
  body?.addEventListener('dragover',e=>{if(view!=='desktop')return;e.preventDefault();body.classList.add('is-dragging')});
  body?.addEventListener('dragleave',()=>body.classList.remove('is-dragging'));
  body?.addEventListener('drop',e=>{if(view!=='desktop')return;e.preventDefault();body.classList.remove('is-dragging');const ziel=hier();void window.TBA_OFFICE_DESKTOP.ausDrop(e.dataTransfer).then(l=>{if(l.length)return uploadFiles(l,ziel)})});
}
function paintChrome(){
  $('#workProjectTitle').textContent=isMusterPlanner()?MUSTER_PLANNER[musterPhase()].titel:projectKey===OFFICE_ROOT?'Büro':project?.name||projectKey;
  $$('[data-work-project]').forEach(b=>b.classList.toggle('active',b.dataset.workProject===projectKey));
  $$('[data-work-view]').forEach(b=>b.classList.toggle('active',b.dataset.workView===view));
  paintSurface();
}
async function waitForWork(promise,stage,ms=14000){
  let timeoutId;
  try{
    return await Promise.race([
      Promise.resolve(promise),
      new Promise((_,reject)=>{timeoutId=setTimeout(()=>reject(new Error('Work '+stage+' timeout')),ms)})
    ]);
  }finally{clearTimeout(timeoutId)}
}
function workBootFailure(message,switchLabel='',{selbst=false}={}){
  const body=$('#workBody'),host=$('#workToolHost');
  if(body)body.hidden=false;if(host)host.hidden=true;
  if(body)body.innerHTML='<div class="work-empty" role="status"'+(selbst?' data-work-warte':'')+'><p>'+esc(message)+'</p><button type="button" data-work-retry class="secondary">Erneut versuchen</button></div>';
  const switcher=$('.work-project-switch');
  if(switcher&&switchLabel)switcher.textContent=switchLabel;
}
/* Nach dem Aufwachen des Rechners ist das Netz oft erst nach einigen Sekunden wieder da. Dann versucht Work es selbst noch einmal: viermal mit
   wachsendem Abstand und sofort, wenn die Seite wieder zu sehen oder die Verbindung zurück ist. Danach wartet es auf die Person. */
const NOCHMAL=[2500,8000,20000,60000];let nochmal=0,nochmalUhr=0;
const wartetWork=()=>!!$('#workBody [data-work-warte]')?.getClientRects().length;
function workVersucheSelbst(){
  clearTimeout(nochmalUhr);const ms=NOCHMAL[nochmal];if(ms===undefined)return false;
  nochmalUhr=setTimeout(()=>{if(!wartetWork()||document.hidden||navigator.onLine===false)return;nochmal++;void render()},ms);return true;
}
function workWiederDa(){if(document.hidden||navigator.onLine===false||!wartetWork())return;clearTimeout(nochmalUhr);nochmal=0;void render()}
async function render(){
  const current=++workRenderVersion;
  if(isMusterPlanner())view='planner';
  bindStatic();setStatus('');
  paintChrome();
  $('#workBody')?.classList.toggle('work-overview-host',view==='overview');
  // Only the planner board manages its own scrolling; every other Work view scrolls the body.
  $('#workBody')?.classList.toggle('work-scroll-host',view!=='planner');
  const latest=()=>current===workRenderVersion;
  try{
    const session=await waitForWork(getSession(true),'session');
    if(!latest())return;
    if(!session){
      project=null;
      workBootFailure('Keine aktive Anmeldung. Bitte anmelden und erneut versuchen.','Nicht angemeldet');
      return;
    }
    if(isMusterPlanner()){
      const M=MUSTER_PLANNER[musterPhase()];
      project={id:null,client_key:M.key,name:M.titel};
      $$('[data-work-view]').forEach(b=>{if(isToolView(b.dataset.workView))b.hidden=true});
      zeigeAbschnitte();
      paintChrome();
      await waitForWork(renderPlanner(true),'Muster-Planner');
      return;
    }
    const catalog=await waitForWork(
      sb.from('isabella_projects').select('id,client_key,name,number').eq('archived',false).order('number'),
      'project catalog'
    );
    if(!latest())return;
    if(catalog.error)throw catalog.error;
    const switcher=$('.work-project-switch');
    if(switcher)switcher.innerHTML=(SHOW_BURO?'<button data-work-project="'+OFFICE_ROOT+'">Büro</button>':'')+
      (catalog.data||[]).map(p=>'<button data-work-project="'+esc(p.client_key)+'" title="'+esc((p.number?p.number+' · ':'')+p.name)+'">'+esc(p.name)+'</button>').join('');
    if((projectKey!==OFFICE_ROOT||!SHOW_BURO)&&!(catalog.data||[]).some(p=>p.client_key===projectKey))
      {projectKey=(catalog.data||[])[0]?.client_key||OFFICE_ROOT;adresseNach()}
    if(projectKey===OFFICE_ROOT&&!SHOW_BURO){
      project=null;
      const body=$('#workBody'),host=$('#workToolHost');
      if(host)host.hidden=true;
      if(body){body.hidden=false;body.innerHTML='<div class="work-empty" role="status"><p>Noch keine Projekte.</p><p class="small">Neue Projekte entstehen unter Tools → Projekte.</p><a class="secondary" href="#section=projects">Projekte öffnen</a></div>'}
      $$('[data-work-view]').forEach(b=>{b.hidden=b.dataset.workView!=='overview'});
      zeigeAbschnitte();
      return;
    }
    if(projectKey===OFFICE_ROOT)view='desktop';
    const loadedProject=projectKey===OFFICE_ROOT?null:await waitForWork(loadProject(session),'project');
    if(!latest())return;
    project=loadedProject;
    if(project?.id&&!abschnitte.has(String(project.id)))await waitForWork(ladeAbschnitte(project.id),'sections');
    if(!latest())return;
    if(!abschnittAn(view)){view='overview';localStorage.setItem('minds-work-view',view)}
    $$('[data-work-view]').forEach(b=>{if(b.dataset.workView==='desktop')b.hidden=false;else if(['overview','planner','knowledge'].includes(b.dataset.workView)||isToolView(b.dataset.workView))b.hidden=projectKey===OFFICE_ROOT||!abschnittAn(b.dataset.workView)});
    zeigeAbschnitte();
    paintChrome();
    const settings=project&&!OFFICE?await waitForWork(
      sb.from('minds_self_review_settings').select('enabled,timezone,local_hour,code_preparation_enabled')
        .eq('project_id',project.id).eq('user_id',session.user.id).maybeSingle(),
      'project settings'
    ):null;
    if(!latest())return;
    reviewSettings=settings?.data||null;
    if(!project&&projectKey!==OFFICE_ROOT){
      workBootFailure('Dieses Projekt wurde nicht gefunden.');
      return;
    }
    const scene=projectKey===OFFICE_ROOT?renderDesktop()
      :view==='overview'&&reviewSettings?renderSelfReview()
      :view==='overview'?renderOverview()
      :view==='threads'?renderThreads()
      :view==='knowledge'?(OFFICE?renderWissen():renderKnowledge())
      :view==='planner'?renderPlanner()
      :isToolView(view)?renderTool(view):renderDesktop();
    await waitForWork(scene,'view');
    if(latest()){nochmal=0;clearTimeout(nochmalUhr)}
  }catch(e){
    if(!latest())return;
    console.error('Work initialization failed:',e);
    const selbst=workVersucheSelbst();
    workBootFailure(selbst?'Work ist gerade nicht erreichbar. Das Office versucht es gleich noch einmal.':'Work konnte nicht geöffnet werden. Bitte Verbindung oder Anmeldung prüfen und erneut versuchen.','Projekte konnten nicht geladen werden',{selbst:true});
  }
}
async function renderSelfReview(){
  const body=$('#workBody');
  const [reportsQ,proposalsQ,codeQ]=await Promise.all([
    sb.from('minds_self_review_reports').select('id,review_key,window_start,window_end,status,report,evidence,coverage,error,created_at,completed_at',{count:'exact'}).eq('project_id',project.id).order('created_at',{ascending:false}).limit(reviewReportLimit),
    sb.from('minds_self_review_proposals').select('id,report_id,title,details,status,owner_note,created_at,reviewed_at').eq('project_id',project.id).order('created_at',{ascending:false}).limit(200),
    sb.from('minds_window_code_jobs').select('id,proposal_id,status,base_sha,branch,pr_url,result,attempts,retry_requested,history,created_at,completed_at').order('created_at',{ascending:false}).limit(100)
  ]);
  if(reportsQ.error||proposalsQ.error)throw reportsQ.error||proposalsQ.error;
  const reports=reportsQ.data||[],proposals=proposalsQ.data||[];
  const codeJobs=codeQ?.data||[];
  const codeState={preparing:'Preparando código',review_ready:'Borrador listo para revisar',no_change:'No se propone cambiar el código actual',failed:'La preparación no se completó',blocked:'Preparación bloqueada'};
  const codeView=p=>{const j=codeJobs.find(j=>j.proposal_id===p.id);if(!j)return '';const url=String(j.pr_url||'');const safe=/^https:\/\/github\.com\/gari01234\/minds\/pull\/[0-9]+$/.test(url);return `<div class="work-empty"><strong>${esc(codeState[j.status]||j.status)}</strong><p>${esc(j.result?.reason||'')}</p>${safe?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">Revisar cambios en GitHub</a>`:''}<p class="small">Pruebas: ${j.result?.test_exit_code===0?'suite de regresión y construcción correctas':typeof j.result?.test_exit_code==='number'?'fallaron o no se completaron':'no ejecutadas'}. Base: ${esc(j.base_sha?.slice(0,12)||'')}</p><p class="small">${esc((j.result?.limitations||[]).join(' · '))}</p><p class="small">${esc(j.branch||'')} · No publicado en producción.</p>${j.result?.diagnostics?`<details><summary>Diagnóstico de pruebas</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(j.result.diagnostics)}</pre></details>`:''}${j.status==='failed'&&!j.branch&&(j.attempts||1)<3?`<button data-code-retry="${esc(j.id)}" ${j.retry_requested?'disabled':''}>${j.retry_requested?'Reintento solicitado':'Solicitar otro intento'}</button>`:''}</div>`};
  const labels={proposed:'Pendiente',accepted:'Aceptada para trabajar',rejected:'Descartada',testing:'En prueba',implemented:'Implementada',verified:'Verificada'};
  const prose=t=>`<p style="white-space:pre-wrap">${esc(t||'')}</p>`;
  const field=(label,text)=>text?`<strong>${label}</strong>${prose(text)}`:'';
  body.innerHTML=`<div class="work-threads">
    <div class="work-desktop-toolbar"><div><strong>Revisión de Isabella</strong><p class="small">Esta es la revisión de Window como aplicación: cómo te está funcionando y qué mejorar. La Akte de cada proyecto (Projektsteckbrief, Entscheidungen & Fristen) está en el Panorama de ese proyecto.</p><p class="small">${reviewSettings.enabled?'Revisión cada 3 días':'Revisión pausada'} · ${String(reviewSettings.local_hour).padStart(2,'0')}:15 · ${esc(reviewSettings.timezone)}. Cubre todo lo ocurrido desde la anterior. Los informes se guardan aquí, sin avisos.</p><p class="small">Aceptar una propuesta permite planificarla; no cambia el código, los permisos ni el comportamiento de Isabella.</p></div></div>
    ${codeQ?.error?'<p>No pude consultar el estado de preparación de código.</p>':''}
    <p class="small">Preparación de código: ${reviewSettings.code_preparation_enabled?'activada, solo a mano. Una propuesta aceptada espera hasta que se lanza en GitHub → Actions → «Window code preparation»':'pausada'}. Los resultados y los bloqueos quedan registrados aquí.</p><button data-code-toggle>${reviewSettings.code_preparation_enabled?'Pausar preparación de código':'Activar preparación de código'}</button>
    <h3>Propuestas · ${proposals.filter(p=>p.status==='proposed').length} pendientes</h3>
    ${proposals.length?proposals.map(p=>`<details class="work-thread-row" style="display:block;padding:14px"><summary><strong>${esc(p.title)}</strong> · ${esc(labels[p.status]||p.status)}</summary>
      ${codeView(p)}${field('Observación',p.details.observation)}${field('Causa probable, pendiente de comprobar',p.details.suspected_cause)}${field('Cambio propuesto',p.details.change)}${field('Prueba de aceptación',p.details.acceptance_test)}${field('Qué hace falta',p.details.owner_action)}
      <p class="small">Propuesta ${esc(p.id)} · Informe ${esc(p.report_id)} · Confianza declarada: ${esc(p.details.confidence)}</p>
      <details><summary>Referencias de evidencia</summary>${prose((p.details.evidence_refs||[]).join('\n'))}<p class="small">Puedes consultar estos registros en el informe de origen.</p></details>
      ${['proposed','accepted','rejected'].includes(p.status)?`<label>Tu comentario<textarea data-review-note="${p.id}" rows="3">${esc(p.owner_note)}</textarea></label><div class="work-thread-toolbar-actions"><button data-review-decision="accepted" data-id="${p.id}">Aceptar propuesta</button><button data-review-decision="rejected" data-id="${p.id}">Descartar</button><button data-review-decision="proposed" data-id="${p.id}">Dejar pendiente</button></div>`:prose(p.owner_note)}
    </details>`).join(''):'<p>Todavía no hay propuestas. Una revisión puede concluir sin proponer cambios.</p>'}
    <h3>Informes · ${reportsQ.count||0}</h3>
    ${reports.length?reports.map(r=>`<details class="work-thread-row" style="display:block;padding:14px"><summary><strong>${r.review_key==='baseline'?'Revisión inicial':esc(r.review_key)}</strong> · ${esc({completed:'Guardado',running:'En revisión',pending:'Pendiente',failed:'No se pudo completar'}[r.status])}</summary>
      <p class="small">${esc(new Date(r.window_start).toLocaleString('de-DE'))} — ${esc(new Date(r.window_end).toLocaleString('de-DE'))} · ${esc(r.id)}</p>
      ${r.status==='completed'?`${field('Evaluación',r.report.summary)}${field('Qué funcionó',r.report.what_worked)}${field('Límites de la revisión',r.report.limitations)}<p class="small">Esta evaluación es una propuesta del modelo, no una verificación independiente.</p>`:prose(r.error||'El informe aparecerá cuando termine la revisión.')}
      <details><summary>Cobertura y evidencia consultada</summary>${prose(JSON.stringify(r.coverage,null,2))}${(r.evidence||[]).map(e=>`<details><summary>${esc(e.ref)}</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(JSON.stringify(e,null,2))}</pre></details>`).join('')}</details>
    </details>`).join(''):'<p>La primera revisión está pendiente. Se conservará aquí al terminar.</p>'}
    ${(reportsQ.count||0)>reports.length?'<button data-more-reviews>Mostrar informes anteriores</button>':''}
  </div>`;
  $$('[data-code-retry]').forEach(b=>b.onclick=async()=>{b.disabled=true;const r=await sb.rpc('minds_retry_window_code_v1',{p_id:b.dataset.codeRetry});if(r.error){b.disabled=false;setStatus('No pude solicitar el reintento.');return}await render()});
  $('[data-code-toggle]')?.addEventListener('click',async()=>{const r=await sb.rpc('minds_set_window_code_v1',{p_enabled:!reviewSettings.code_preparation_enabled});if(r.error){setStatus('No pude cambiar la preparación de código.');return}await render()});
  $('[data-more-reviews]')?.addEventListener('click',()=>{reviewReportLimit+=20;void renderSelfReview()});
  $$('[data-review-decision]').forEach(b=>b.onclick=async()=>{
    b.disabled=true;
    try{const note=$(`[data-review-note="${b.dataset.id}"]`)?.value||'';const result=await sb.rpc('minds_review_improvement_v1',{p_id:b.dataset.id,p_status:b.dataset.reviewDecision,p_note:note});if(result.error)throw result.error;await renderSelfReview();setStatus('Revisión guardada. No se ha aplicado ningún cambio al sistema.');}
    catch(e){b.disabled=false;setStatus('Deine Prüfung konnte nicht gespeichert werden: '+(e.message||String(e)))}
  });
}
let knowledgeRows=[],knowledgeFilter='review',knowledgeQuery='',projectModelSnapshot=null;

/* Build 90.3 — Project as a usable, source-bound understanding lens.
   Read-only projection: no bucket creation, canonical mutation or secondary model. */
// Proposed register entries wait for Gari: one tap confirms or discards them.
// Shared with the Bandeja (every project at once), so the entry's own project counts, not the open one.
async function saveAkteDecision(id,decision){
  if(!id||!['confirmed','rejected','resolved'].includes(decision))return {ok:false,message:'Ungültige Entscheidung.'};
  const patch={status:decision,updated_at:new Date().toISOString(),...(decision==='confirmed'?{confirmed_at:new Date().toISOString()}:{})};
  const {data,error}=await sb.from('minds_work_memory').update(patch).eq('id',id).eq('status','proposed').select('id,status');
  if(error)return {ok:false,message:'Die Entscheidung konnte nicht gespeichert werden. Bitte erneut versuchen.'};
  if(!Array.isArray(data)||data.length!==1||data[0].status!==decision)return {ok:false,message:'Dieser Vorschlag ist nicht mehr offen.'};
  window.MINDS_BANDEJA?.changed?.();
  return {ok:true};
}
// A task proposed by the nightly Akte-Pflege becomes a real task in the planner of its project.
async function saveAkteTask(id){
  const {data:entry,error}=await sb.from('minds_work_memory').select('id,project_id,title,occurred_at,metadata,status').eq('id',id).maybeSingle();
  if(error||!entry||entry.status!=='proposed')return {ok:false,message:'Dieser Vorschlag ist nicht mehr offen.'};
  if(!entry.project_id)return {ok:false,message:'Dieser Vorschlag hat kein Projekt.'};
  const due=entry.metadata?.faellig||String(entry.occurred_at||'').slice(0,10)||null;
  const res=await sb.from('isabella_tasks').insert({title:entry.title,project_id:entry.project_id,due_date:due,work_status:'not_started',
    notes:entry.metadata?.quelle?'Quelle: '+entry.metadata.quelle:'',metadata:{source:'akte_pflege',memory_id:entry.id}}).select('id').single();
  if(res.error)return {ok:false,message:'Die Aufgabe konnte nicht angelegt werden.'};
  await sb.from('minds_work_memory').update({status:'confirmed',confirmed_at:new Date().toISOString(),updated_at:new Date().toISOString(),metadata:{...(entry.metadata||{}),task_id:res.data.id}}).eq('id',entry.id);
  window.MINDS_BANDEJA?.changed?.();
  void window.ISABELLA_SYNC_PULL_NOW?.();
  return {ok:true,message:'Aufgabe angelegt: '+entry.title};
}
async function decideAkteEntry(id,decision){
  const result=await saveAkteDecision(id,decision);
  if(!result.ok)setStatus(result.message);
  await renderOverview();
}
async function akteEntryToTask(id){
  const result=await saveAkteTask(id);
  setStatus(result.message||'');
  await renderOverview();
}
// Descriptive updates are applied directly but versioned; this restores the previous Steckbrief.
async function undoSteckbrief(id){
  const {data:row,error}=await sb.from('minds_work_memory').select('id,body,metadata').eq('id',id).maybeSingle();
  const prev=row?.metadata?.versionen?.[0];
  if(error||!prev){setStatus('Es gibt keine frühere Fassung des Steckbriefs.');return}
  const {error:saveError}=await sb.from('minds_work_memory').update({body:prev.body,updated_at:new Date().toISOString(),
    metadata:{...row.metadata,felder:prev.felder||{},versionen:row.metadata.versionen.slice(1),aktualisiert_von:'Gari (rückgängig)'}}).eq('id',row.id);
  if(saveError){setStatus('Die Änderung konnte nicht rückgängig gemacht werden.');return}
  setStatus('Projektsteckbrief: vorherige Version wiederhergestellt.');
  await renderOverview();
}
async function completeTaskFromPanorama(id){
  const {error}=await sb.from('isabella_tasks').update({completed_at:new Date().toISOString(),work_status:'completed',updated_at:new Date().toISOString()}).eq('id',id);
  if(error){setStatus('Die Aufgabe konnte nicht als erledigt markiert werden.');return}
  await renderOverview();
}
// Panorama cockpit (pure markup): what needs Gari, the next 14 days, the Steckbrief, topics, register and new documents.
let paraTiExpanded=false;
const WORK_STATUS_LABELS=Object.freeze({not_started:'Nicht begonnen',in_progress:'In Bearbeitung',waiting:'Warten',completed:'Erledigt'});
function workStatusText(value){if(!value)return '';return Object.prototype.hasOwnProperty.call(WORK_STATUS_LABELS,value)?WORK_STATUS_LABELS[value]:'Unbekannter Status ('+String(value)+')'}
const COCKPIT_DAY=864e5;
function cockpitDayDiff(from,to){return Math.round((Date.parse(to+'T12:00:00Z')-Date.parse(from+'T12:00:00Z'))/COCKPIT_DAY)}
function cockpitAddDays(day,n){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
function cockpitWeekday(day){try{return new Date(day+'T12:00:00Z').toLocaleDateString('de-DE',{weekday:'short',timeZone:'UTC'}).replace('.','')}catch{return ''}}
function cockpitShort(day){const m=String(day||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+'.'+m[2]+'.':''}
function cockpitAgo(iso,today){
  const day=String(iso||'').slice(0,10);if(!day)return '';
  const n=cockpitDayDiff(day,today);
  return n<=0?'heute':n===1?'gestern':n<14?'vor '+n+' Tagen':n<60?'vor '+Math.round(n/7)+' Wochen':'vor '+Math.round(n/30)+' Monaten';
}
function cockpitIn(n){return n===0?'heute':n===1?'morgen':n===-1?'gestern':n>1?'in '+n+' Tagen':'vor '+(-n)+' Tagen'}
function cockpitPflegeLine(state){
  const run=state?.projects?.[project?.id]?.letzter_lauf;if(!run)return '';
  const when=run.am?akteDate(run.am):'';
  if(run.status==='fehler')return '<p class="cockpit-pflege"><b>KI:</b> konnte die Akte letzte Nacht nicht prüfen ('+esc(when)+'). Heute Nacht versucht sie es erneut.</p>';
  if(run.status==='nichts_neu')return '<p class="cockpit-pflege"><b>KI, '+esc(when)+':</b> nichts Neues seit der letzten Prüfung.</p>';
  const parts=[run.steckbrief?'Steckbrief actualizado':'',run.fristen?run.fristen+' Frist(en)':'',run.entscheidungen?run.entscheidungen+' Entscheidung(en)':'',run.aufgaben?run.aufgaben+' Aufgabe(n)':'',run.widersprueche?run.widersprueche+' Widerspruch/-sprüche':''].filter(Boolean);
  return '<p class="cockpit-pflege"><b>KI, '+esc(when)+':</b> '+esc(run.zusammenfassung||(parts.length?'hat '+parts.join(', ')+' vorgeschlagen.':'nichts Relevantes im Neuen.'))+'</p>';
}
function cockpitSource(r){
  const bits=[r.metadata?.thema,r.metadata?.quelle,r.metadata?.source==='isabella_akte_pflege'?'Vorschlag der KI':r.metadata?.source==='claude_connector'?'Claude':''].filter(Boolean);
  return bits.length?'<small>'+esc(bits.join(' · '))+'</small>':'';
}
// Why Isabella proposes it: her one-line reason and the exact passage of the source.
function cockpitWhy(r){
  const why=String(r.body||'').trim(),quote=String(r.metadata?.zitat||'').trim();
  if(!why&&!quote)return '';
  return '<details class="cockpit-why"><summary>Warum</summary>'+(why?'<p>'+esc(why)+'</p>':'')+(quote?'<blockquote>'+esc(quote)+'</blockquote>':'')+'</details>';
}
// One proposed Akte entry as a card: the same markup in Panorama «Para ti» and in the Bandeja.
function akteCard(r){
  if(r.memory_type==='open_question')return '<article class="cockpit-card is-conflict"><span class="cockpit-kind">Widerspruch</span><p>'+esc(r.title)+'</p>'+(r.body?'<small class="cockpit-detail">'+esc(r.body)+'</small>':'')+
    '<div class="cockpit-actions"><button type="button" data-akte-id="'+esc(r.id)+'" data-akte-decide="resolved">Geklärt</button><button type="button" class="secondary" data-akte-id="'+esc(r.id)+'" data-akte-decide="rejected">Kein Widerspruch</button></div></article>';
  if(r.memory_type==='commitment')return '<article class="cockpit-card"><span class="cockpit-kind">Aufgabe'+(r.metadata?.faellig?' · bis '+esc(cockpitShort(r.metadata.faellig)):'')+'</span><p>'+esc(r.title)+'</p>'+cockpitSource(r)+cockpitWhy(r)+
    '<div class="cockpit-actions"><button type="button" data-akte-task="'+esc(r.id)+'">Als Aufgabe anlegen</button><button type="button" class="secondary" data-akte-id="'+esc(r.id)+'" data-akte-decide="rejected">Verwerfen</button></div></article>';
  return '<article class="cockpit-card"><span class="cockpit-kind">'+(r.memory_type==='deadline'?'Frist':'Entscheidung')+(r.occurred_at?' · '+esc(cockpitShort(r.occurred_at)):'')+'</span><p>'+esc(r.title)+'</p>'+cockpitSource(r)+cockpitWhy(r)+
    '<div class="cockpit-actions"><button type="button" data-akte-id="'+esc(r.id)+'" data-akte-decide="confirmed">Bestätigen</button><button type="button" class="secondary" data-akte-id="'+esc(r.id)+'" data-akte-decide="rejected">Verwerfen</button></div></article>';
}
// What waits for Gari, sorted like «Para ti»: contradictions, then Fristen and decisions, then proposed tasks.
function akteToConfirm(rows){
  const list=Array.isArray(rows)?rows:[];
  return [...list.filter(r=>r.memory_type==='open_question'&&r.status==='proposed'&&r.metadata?.kind==='widerspruch'),
    ...list.filter(r=>(r.memory_type==='decision'||r.memory_type==='deadline')&&r.status==='proposed'),
    ...list.filter(r=>r.memory_type==='commitment'&&r.status==='proposed'&&r.metadata?.kind==='aufgabe')];
}
function cockpitParaTi(m){
  const cards=[...m.conflicts,...m.pending,...m.proposedTasks].map(akteCard);
  for(const t of m.overdue)cards.push('<article class="cockpit-card is-overdue"><span class="cockpit-kind">Überfällig · '+esc(cockpitIn(cockpitDayDiff(m.today,t.due_date)))+'</span><p>'+esc(t.title||'Ohne Titel')+'</p>'+(t.assignee?'<small>'+esc(t.assignee)+'</small>':'')+
    '<div class="cockpit-actions"><button type="button" class="secondary" data-work-edit-task="'+esc(t.id)+'">Aufgabe öffnen</button><button type="button" class="secondary" data-cockpit-done="'+esc(t.id)+'">Erledigt</button></div></article>');
  const toConfirm=m.conflicts.length+m.pending.length+m.proposedTasks.length;
  const head=[toConfirm?toConfirm+' zu bestätigen':'',m.overdue.length?m.overdue.length+(m.overdue.length===1?' überfällig':' überfällig'):''].filter(Boolean).join(' · ');
  const limit=8,shown=paraTiExpanded?cards:cards.slice(0,limit);
  return '<section class="cockpit-section" aria-labelledby="cockpitParaTi"><div class="cockpit-head"><h2 id="cockpitParaTi">Für dich</h2><span>'+esc(head||'Nichts offen')+'</span></div>'+
    (cards.length?'<div class="cockpit-cards">'+shown.join('')+'</div>'+(cards.length>limit?'<button type="button" class="cockpit-more" data-cockpit-more>'+(paraTiExpanded?'Weniger anzeigen':(cards.length-limit)+' weitere anzeigen')+'</button>':'')
      :'<p class="cockpit-empty">Alles bestätigt und nichts überfällig. Neues von Claude oder der KI erscheint hier.</p>')+'</section>';
}
function cockpitTimeline(m){
  const end=cockpitAddDays(m.today,14),byDay=new Map(),add=(day,item)=>{if(!day||day<m.today||day>end)return;if(!byDay.has(day))byDay.set(day,[]);byDay.get(day).push(item)};
  for(const x of m.tasks){const status=x.work_status&&x.work_status!=='not_started'?workStatusText(x.work_status):'';
    add(String(x.due_date||'').slice(0,10),{order:2,html:'<button type="button" class="cockpit-line" data-work-edit-task="'+esc(x.id)+'"><span class="cockpit-chip">Aufgabe</span><span class="cockpit-line-title">'+esc(x.title||'Ohne Titel')+'</span>'+((x.assignee||status)?'<small>'+esc([x.assignee,status].filter(Boolean).join(' · '))+'</small>':'')+'</button>'})}
  for(const r of m.proposedTasks)add(String(r.metadata?.faellig||r.occurred_at||'').slice(0,10),{order:3,html:'<div class="cockpit-line"><span class="cockpit-chip is-proposed">Propuesta</span><span class="cockpit-line-title">'+esc(r.title)+'</span></div>'});
  for(const r of m.deadlines)add(String(r.occurred_at||'').slice(0,10),{order:0,html:'<div class="cockpit-line"><span class="cockpit-chip is-frist">Frist</span><span class="cockpit-line-title"><b>'+esc(r.title)+'</b></span>'+(r.status==='proposed'?'<small>unbestätigt</small>':(r.metadata?.quelle?'<small>'+esc(r.metadata.quelle)+'</small>':''))+'</div>'});
  for(const e of m.events)add(String(e.starts_at||'').slice(0,10),{order:1,html:'<div class="cockpit-line"><span class="cockpit-chip is-event">Termin</span><span class="cockpit-line-title">'+esc(e.title||'Termin')+'</span>'+(e.all_day?'':'<small>'+esc(new Date(e.starts_at).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}))+'</small>')+'</div>'});
  const days=[...byDay.keys()].sort();
  const rows=days.map(day=>{const n=cockpitDayDiff(m.today,day);return '<div class="cockpit-day"><strong>'+esc(cockpitWeekday(day)+' '+cockpitShort(day))+'</strong>'+(n<=1||n%7===0||day===days[days.length-1]?'<span>'+esc(cockpitIn(n))+'</span>':'')+'</div><div class="cockpit-day-items">'+byDay.get(day).sort((a,b)=>a.order-b.order).map(x=>x.html).join('')+'</div>'}).join('');
  return '<section class="cockpit-panel cockpit-wide" aria-labelledby="cockpitNext"><div class="cockpit-head"><h2 id="cockpitNext">Nächste 14 Tage</h2><button type="button" class="cockpit-link" data-work-go="planner">Planner öffnen</button></div>'+
    (m.tasksError?'<p class="cockpit-empty">Die Aufgaben dieses Projekts konnten nicht geladen werden.</p>':rows?'<div class="cockpit-timeline">'+rows+'</div>':'<p class="cockpit-empty">In den nächsten 14 Tagen ist nichts terminiert.</p>')+'</section>';
}
function cockpitSteckbrief(m){
  const b=m.brief;
  if(!b)return '<section class="cockpit-panel cockpit-side" aria-labelledby="cockpitBrief"><div class="cockpit-head"><h2 id="cockpitBrief">Projektsteckbrief</h2></div><p class="cockpit-empty">Noch kein Steckbrief. Bitte Claude oder '+esc(KI('{wen}'))+', ihn anzulegen: Phase, Meilensteine und Beteiligte.</p></section>';
  const f=b.metadata?.felder||{},list=v=>Array.isArray(v)?v:[];
  const block=(label,lines)=>lines.length?'<div class="cockpit-brief-block"><span>'+esc(label)+'</span><p>'+lines.join('<br>')+'</p></div>':'';
  const structured=f&&(f.phase||list(f.beteiligte).length||list(f.meilensteine).length||list(f.prioritaeten).length);
  const content=structured?
    block('Beteiligte',list(f.beteiligte).map(x=>typeof x==='string'?esc(x):(x.rolle?'<em>'+esc(x.rolle)+'</em> ':'')+esc(x.name||'')))+
    block('Meilensteine',list(f.meilensteine).map(x=>typeof x==='string'?esc(x):(x.datum?esc(cockpitShort(x.datum))+' ':'')+esc(x.was||x.text||'')))+
    block('Prioritäten',list(f.prioritaeten).map(x=>esc(x)))+(f.notizen?block('Notizen',[esc(f.notizen)]):'')
    :'<div class="cockpit-brief-text">'+esc(b.body||'')+'</div>';
  const canUndo=Array.isArray(b.metadata?.versionen)&&b.metadata.versionen.length;
  return '<section class="cockpit-panel cockpit-side" aria-labelledby="cockpitBrief"><div class="cockpit-head"><h2 id="cockpitBrief">Projektsteckbrief</h2>'+(canUndo?'<button type="button" class="cockpit-link" data-akte-undo="'+esc(b.id)+'">Rückgängig</button>':'')+'</div>'+content+
    '<p class="cockpit-foot">Actualizado '+esc(akteDate(b.updated_at))+(b.metadata?.aktualisiert_von?' · '+esc(b.metadata.aktualisiert_von):'')+'</p></section>';
}
function cockpitTopics(m){
  const fristen=new Map();for(const r of m.deadlines)if(r.metadata?.thema_id)fristen.set(r.metadata.thema_id,(fristen.get(r.metadata.thema_id)||0)+1);
  const cards=m.threads.map(t=>{
    const tb=t.metadata?.themenblatt,stand=tb?.stand||t.summary||'';
    const q=Array.isArray(tb?.offene_fragen)?tb.offene_fragen.length:0,f=fristen.get(t.id)||0;
    const meta=[q?q+(q===1?' offene Frage':' offene Fragen'):'',f?f+(f===1?' Frist':' Fristen'):''].filter(Boolean).join(' · ');
    return '<article class="cockpit-topic'+(stand?'':' is-empty')+'"><div class="cockpit-topic-head"><button type="button" data-cockpit-thread="'+esc(t.id)+'">'+esc(t.title)+'</button><span>'+esc(cockpitAgo(tb?.aktualisiert_am||t.last_activity_at||t.updated_at,m.today))+'</span></div>'+
      '<p>'+esc(stand||'Noch kein Themenblatt. Es entsteht nach der ersten abgeschlossenen Sitzung.')+'</p>'+(meta?'<small>'+esc(meta)+'</small>':'')+
      '<a class="cockpit-claude" href="'+esc(claudeContinueUrl(t))+'" target="_blank" rel="noopener noreferrer">'+(stand?'In Claude fortsetzen':'Empezar en Claude')+'</a></article>';
  });
  return '<section class="cockpit-section" aria-labelledby="cockpitTopics"><div class="cockpit-head"><h2 id="cockpitTopics">Themen</h2><button type="button" class="cockpit-link" data-work-go="threads">Alle Threads</button></div>'+
    (cards.length?'<div class="cockpit-topics">'+cards.join('')+'</div>':'<p class="cockpit-empty">Noch keine Themen. Lege eines unter Threads an.</p>')+'</section>';
}
function cockpitRegister(m){
  const rows=m.confirmed.slice(0,8).map(r=>'<div class="cockpit-register-row"><span class="cockpit-chip'+(r.memory_type==='deadline'?' is-frist':'')+'">'+(r.memory_type==='deadline'?'Frist':'Entscheidung')+'</span><div><p>'+esc(r.title)+'</p>'+cockpitSource(r)+'</div><span class="cockpit-date">'+esc(cockpitShort(r.occurred_at||r.confirmed_at||r.created_at))+'</span></div>').join('');
  return '<section class="cockpit-panel cockpit-wide" aria-labelledby="cockpitRegister"><div class="cockpit-head"><h2 id="cockpitRegister">Entscheidungen &amp; Fristen</h2><span>'+(m.confirmed.length?m.confirmed.length+' bestätigt':'')+'</span></div>'+
    (rows||'<p class="cockpit-empty">Noch keine bestätigten Einträge. Was du unter «Für dich» bestätigst, steht hier mit Datum und Quelle.</p>')+'</section>';
}
function cockpitDocs(m){
  const files=m.files.map(f=>'<button type="button" class="cockpit-file" data-cockpit-file="'+esc(f.id)+'"><span>'+esc(f.name)+'</span><small>'+esc([f.metadata?.art==='email'?'E-Mail':String(f.name||'').split('.').pop().toUpperCase().slice(0,5),f.metadata?.von,cockpitShort(f.created_at)].filter(Boolean).join(' · '))+'</small></button>').join('');
  return '<div class="cockpit-side cockpit-stack"><section class="cockpit-panel" aria-labelledby="cockpitNew"><div class="cockpit-head"><h2 id="cockpitNew">Neu im Desktop</h2><button type="button" class="cockpit-link" data-work-go="desktop">Desktop öffnen</button></div>'+
    (files||'<p class="cockpit-empty">Der Desktop ist leer.</p>')+(m.fileCount!=null?'<p class="cockpit-foot">'+esc(m.fileCount+' documentos en total')+'</p>':'')+'</section>'+
    '<section class="cockpit-panel" aria-labelledby="cockpitDocs"><h2 id="cockpitDocs">Aus den Dokumenten</h2><p class="cockpit-text">'+(m.claimsError?'Das Projektwissen konnte nicht geprüft werden.':m.claimsToReview?esc(m.claimsToReview+(m.claimsToReview===1?' Aussage wartet':' Aussagen warten')+' auf Prüfung'+(m.claimDeadlines?'; '+m.claimDeadlines+(m.claimDeadlines===1?' sieht nach einer Frist aus.':' sehen nach Fristen aus.'):'.')):'Nichts offen de revisar en los documentos.')+'</p>'+
    '<button type="button" class="cockpit-wide-button" data-work-go="knowledge">Im Wissen prüfen</button></section></div>';
}
function cockpitHeader(m){
  const f=m.brief?.metadata?.felder||{};
  const phase=f.phase||'';
  const milestones=[...(Array.isArray(f.meilensteine)?f.meilensteine:[]).filter(x=>x&&x.datum).map(x=>({day:String(x.datum).slice(0,10),title:x.was||x.text||'',label:'Nächster Meilenstein'})),
    ...m.deadlines.filter(r=>r.status==='confirmed'&&r.occurred_at).map(r=>({day:String(r.occurred_at).slice(0,10),title:r.title,label:'Nächste Frist'})),
    ...(m.plans||[]).flatMap(p=>(Array.isArray(p.state?.tasks)?p.state.tasks:[]).filter(t=>t&&t.type==='milestone'&&t.start).map(t=>({day:String(t.start).slice(0,10),title:t.name||'',label:'Nächster Meilenstein'})))]
    .filter(x=>x.day>=m.today&&x.title).sort((a,b)=>a.day.localeCompare(b.day));
  const next=milestones[0];
  const n=next?cockpitDayDiff(m.today,next.day):0;
  // Im Office steht die Leitidee unter dem Namen (22.12.2026): das Erste, was man vom Projekt liest.
  const idee=OFFICE?String(m.brauchtSie?.leitidee?.satz||'').trim():'';
  return '<header class="cockpit-header"><div><span class="cockpit-eyebrow">Projekt</span><h1>'+esc(project.name)+'</h1>'+(phase?'<p>'+esc(phase)+'</p>':'')+(idee?'<button type="button" class="cockpit-leitidee" data-work-go="leitidee" title="Leitidee und Notizbuch öffnen">'+esc(idee)+'</button>':'')+'</div>'+
    (next?'<div class="cockpit-milestone"><div class="cockpit-countdown"><b>'+esc(String(n))+'</b><span>'+(n===1?'Tag':'Tage')+'</span></div><div><span class="cockpit-eyebrow">'+esc(next.label)+'</span><strong>'+esc(next.title)+'</strong><small>'+esc(cockpitWeekday(next.day)+' '+akteDate(next.day))+'</small></div></div>':'')+'</header>';
}
function officeTerminplaene(m){
  const rows=(m.plans||[]).map(p=>{
    const next=officeNextMilestone(p.state,m.today);
    const sub=[p.phase==='LPH2'?'LPH 1 und 2':String(p.phase||'').replace('LPH','LPH '),p.state?.project?.standDate?'Stand '+cockpitShort(p.state.project.standDate):'',next?'Nächster Meilenstein '+cockpitShort(next.start):''].filter(Boolean).join(' · ');
    return '<a class="cockpit-file" href="../terminplan.html?id='+encodeURIComponent(p.id)+'" data-work-open-tool="terminplan" data-work-tool-id="'+esc(p.id)+'"><span>'+esc(next?next.name:(p.state?.project?.name||'Terminplan'))+'</span><small>'+esc(sub)+'</small></a>';
  }).join('');
  return '<div class="cockpit-side cockpit-stack">'+(m.brauchtSie?window.TBA_BRAUCHT_SIE.angabenPanel(m.brauchtSie,project.id):'')+'<section class="cockpit-panel" aria-labelledby="cockpitPlans"><div class="cockpit-head"><h2 id="cockpitPlans">Terminpläne</h2><button type="button" class="cockpit-link" data-office-new-plan="'+esc(project.id)+'">+ Terminplan</button></div>'+
    (rows||'<p class="cockpit-empty">Noch kein Terminplan für dieses Projekt.</p>')+'</section>'+
    // «Neu im Projektwissen» (26.11.2026): nur für das Projektteam; ohne Team oder ohne Antwort keine Karte.
    (window.TBA_OFFICE_WISSEN?.panoramaHtml?.(m.wissen)||'')+
    // Abläufe (27.11.2026): wiederkehrende Arbeit Schritt für Schritt; die Besprechung im Austausch, der Phasenwechsel in den Listen.
    '<section class="cockpit-panel" aria-labelledby="cockpitAblaeufe"><div class="cockpit-head"><h2 id="cockpitAblaeufe">Abläufe</h2></div>'+
      '<a class="cockpit-file cockpit-ablauf" href="../austausch.html?'+esc(new URLSearchParams({projekt:project.id,gespraech:'neu'}).toString())+'" data-work-gespraech="neu">'+
      '<span>Besprechung nachbereiten</span><small>Erzählen oder ein Protokoll hineinlegen: Listen, Aufgaben und Nachricht entstehen daraus</small></a>'+
      // Phasenwechsel (29.11.2026): eine Leistungsphase abschließen, die nächste vorbereiten.
      '<a class="cockpit-file cockpit-ablauf" href="../projektdokumente.html?'+esc(new URLSearchParams({projekt:project.id,ablauf:'phasenwechsel'}).toString())+'" data-work-open-tool="listen" data-work-tool-ablauf="phasenwechsel">'+
      '<span>Phasenwechsel</span><small>Freigabe, offene Punkte, Kosten, Honorar, nächste Phase</small></a></section></div>';
}
function officeNextMilestone(state,today){
  const list=Array.isArray(state?.tasks)?state.tasks:[];
  return list.filter(t=>t&&t.type==='milestone'&&typeof t.start==='string'&&t.start>=today).sort((a,b)=>a.start.localeCompare(b.start))[0]||null;
}
// Panorama im Office (B2, 27.11.2026): wie in Window «Für dich», Themen, Register und «Neu im Desktop», mit den Daten
// des Office und in «Sie». Bestätigen dürfen nur Projektleitung und Admins, über die Funktion des Wissens.
// Rückmeldung zu einer vorgeschlagenen Entscheidung (Gari, 27.11.2026): «Stimmt etwas nicht?» schickt einen Hinweis an
// ihre Seite im Wissen, die Entscheidung bleibt offen; «Verwerfen …» fragt nach dem Grund (freiwillig), der im Wissen
// bleibt. Verworfene Entscheidungen stehen im Wissen unter «Ersetzt oder verworfen»; gelöscht wird nichts.
const cockpitHinweise=new Set();
function cockpitRueckForm(r,art){
  const id='rueck-'+art+'-'+r.id,verwerfen=art==='verwerfen';
  return '<form class="cockpit-rueck" data-cockpit-rueck-form="'+esc(r.id)+'" data-art="'+art+'" hidden><label for="'+esc(id)+'">'+
    (verwerfen?'Warum verwerfen? (freiwillig, bleibt im Projektwissen)':'Was stimmt nicht? Was ist richtig?')+'</label>'+
    '<textarea id="'+esc(id)+'" rows="3"'+(verwerfen?'':' required')+'></textarea><div class="cockpit-actions"><button type="submit">'+(verwerfen?'Verwerfen':'Hinweis senden')+'</button>'+
    '<button type="button" class="secondary" data-cockpit-rueck-zu>Abbrechen</button></div></form>';
}
// Eine vorgeschlagene Entscheidung als Karte. Dieselbe Karte steht in Heute unter «Braucht Sie», dort mit dem Projekt
// (Gari, 27.11.2026: «una sola bandeja para lo que necesita a una persona»).
function fuerDichKarte(r,{projekt=''}={}){
  return '<article class="cockpit-card" data-cockpit-entscheidung="'+esc(r.id)+'"><span class="cockpit-kind">Entscheidung'+(r.occurred_at?' · '+esc(cockpitShort(r.occurred_at)):'')+(projekt?' · '+esc(projekt):'')+'</span><p>'+esc(r.title)+'</p>'+cockpitSource(r)+cockpitWhy(r)+
    (cockpitHinweise.has(r.id)?'<small class="cockpit-hinweis-gesendet">Hinweis gesendet · wird eingearbeitet</small>':'<button type="button" class="cockpit-link cockpit-stimmt" data-cockpit-rueck="korrektur" data-id="'+esc(r.id)+'">Stimmt etwas nicht?</button>')+
    cockpitRueckForm(r,'korrektur')+cockpitRueckForm(r,'verwerfen')+
    '<div class="cockpit-actions" data-cockpit-knoepfe><button type="button" data-wissen-pruefen="'+esc(r.id)+'" data-ja="1">Bestätigen</button><button type="button" class="secondary" data-cockpit-rueck="verwerfen" data-id="'+esc(r.id)+'">Verwerfen …</button></div></article>';
}
// Die Knöpfe dieser Karten, gebunden an ihren Bereich (Panorama oder Heute). eintraege: die gezeigten Vorschläge;
// projektVon(r): das Projekt eines Vorschlags; meldung(text): die Statuszeile; nachher(): neu zeichnen.
// Kurze Meldung über dem Panorama, auf Wunsch mit «Rückgängig».
function brauchtMeldung(text,{rueck=null}={}){
  setStatus(text);const el=$('#workStatus');if(!el||!rueck)return;
  const b=document.createElement('button');b.type='button';b.className='bs-rueck';b.textContent='Rückgängig';b.onclick=()=>{b.disabled=true;setStatus('');void rueck()};el.append(' ',b);
}
function fuerDichBinden(root,{eintraege,projektVon,meldung,nachher}){
  if(!root)return;
  const alle=s=>[...root.querySelectorAll(s)];
  alle('[data-cockpit-rueck]').forEach(button=>button.onclick=()=>{
    const karte=button.closest('.cockpit-card');if(!karte)return;
    karte.querySelectorAll('[data-cockpit-rueck-form]').forEach(f=>{f.hidden=f.dataset.art!==button.dataset.cockpitRueck});
    karte.querySelector('[data-cockpit-knoepfe]').hidden=true;karte.querySelector('.cockpit-stimmt')?.setAttribute('hidden','');
    karte.querySelector('[data-cockpit-rueck-form]:not([hidden]) textarea')?.focus();
  });
  alle('[data-cockpit-rueck-zu]').forEach(button=>button.onclick=()=>{
    const karte=button.closest('.cockpit-card');if(!karte)return;
    karte.querySelectorAll('[data-cockpit-rueck-form]').forEach(f=>{f.hidden=true});
    karte.querySelector('[data-cockpit-knoepfe]').hidden=false;karte.querySelector('.cockpit-stimmt')?.removeAttribute('hidden');
  });
  alle('[data-cockpit-rueck-form]').forEach(form=>form.onsubmit=async e=>{
    e.preventDefault();
    const modul=window.TBA_OFFICE_WISSEN,r=(eintraege||[]).find(x=>x.id===form.dataset.cockpitRueckForm);if(!modul?.rueckmeldung||!r)return;
    const verwerfen=form.dataset.art==='verwerfen',text=form.querySelector('textarea').value.trim();
    if(!verwerfen&&!text){form.querySelector('textarea').focus();return}
    form.querySelectorAll('button').forEach(b=>b.disabled=true);
    const {error}=await modul.rueckmeldung(sb,{projekt:projektVon(r),text,verwerfen,
      entscheidung:{id:r.id,title:r.title,seite:r.metadata?.seite||null,quelle:r.metadata?.quelle||''}});
    if(error){meldung(error.message||'Das ging nicht.');form.querySelectorAll('button').forEach(b=>b.disabled=false);return}
    if(!verwerfen)cockpitHinweise.add(r.id);
    meldung(verwerfen?(text?'Entscheidung verworfen; der Grund steht im Projektwissen.':'Entscheidung verworfen.'):'Danke, Ihr Hinweis ist gespeichert. Die KI arbeitet ihn beim nächsten Mal ein.');
    window.MINDS_BANDEJA?.changed?.();
    await nachher();
  });
  alle('[data-wissen-pruefen]').forEach(button=>button.onclick=async()=>{
    const modul=window.TBA_OFFICE_WISSEN;if(!modul?.entscheiden)return;
    button.closest('.cockpit-actions')?.querySelectorAll('button').forEach(b=>b.disabled=true);
    const {data,error}=await modul.entscheiden(sb,button.dataset.wissenPruefen,button.dataset.ja==='1');
    if(error){meldung(error.message||'Das ging nicht.');button.closest('.cockpit-actions')?.querySelectorAll('button').forEach(b=>b.disabled=false);return}
    meldung(data==='confirmed'?'Entscheidung bestätigt.':data==='rejected'?'Entscheidung verworfen.':'');
    window.MINDS_BANDEJA?.changed?.();
    await nachher();
  });
}
// «Braucht Sie» (22.12.2026, vorher «Für dich»): zuerst die drei Fragen, die am meisten wiegen (app/braucht-sie.js), dann die
// Entscheidungen zur Bestätigung; überfällige Aufgaben in einer Zeile, auf Klick ausgeklappt.
function officeBrauchtSie(m){
  const leitung=!!m.wissen?.leitung,ents=leitung?m.pending.filter(r=>r.memory_type==='decision'):[];
  const cards=ents.map(r=>fuerDichKarte(r)),fragen=window.TBA_BRAUCHT_SIE?.markup(m.brauchtSie,project.id)||'';
  const zeilen=m.overdue.map(t=>'<li><span><b>'+esc(t.title||'Ohne Titel')+'</b><small>'+esc(['Überfällig '+cockpitIn(cockpitDayDiff(m.today,t.due_date)),t.assignee].filter(Boolean).join(' · '))+'</small></span><span class="bs-fuss"><button type="button" data-work-edit-task="'+esc(t.id)+'">Öffnen</button><button type="button" data-cockpit-done="'+esc(t.id)+'">Erledigt</button></span></li>').join('');
  const zahlFragen=m.brauchtSie?.fragen.length||0;
  const head=[zahlFragen?zahlFragen+(zahlFragen===1?' Frage':' Fragen'):'',ents.length?ents.length+' zur Bestätigung':'',m.overdue.length?m.overdue.length+' überfällig':''].filter(Boolean).join(' · ');
  return '<section class="cockpit-section" id="brauchtSie" aria-labelledby="cockpitParaTi"><div class="cockpit-head"><h2 id="cockpitParaTi">Braucht Sie</h2><span>'+esc(head||'Nichts offen')+'</span></div>'+fragen+
    (cards.length?'<div class="cockpit-cards">'+cards.join('')+'</div>':'')+
    (zeilen?'<details class="bs-ueberfaellig"'+(paraTiExpanded?' open':'')+'><summary>'+(m.overdue.length===1?'Eine Aufgabe ist überfällig':m.overdue.length+' Aufgaben sind überfällig')+'</summary><ul>'+zeilen+'</ul></details>':'')+
    (!fragen&&!cards.length&&!zeilen?'<p class="cockpit-empty">Im Moment braucht das Projekt nichts von Ihnen.</p>':'')+'</section>';
}
function officeThemen(m){
  const cards=m.threads.map(t=>{
    const tb=t.metadata?.themenblatt,stand=tb?.stand||t.summary||'',q=Array.isArray(tb?.offene_fragen)?tb.offene_fragen.length:0;
    return '<article class="cockpit-topic'+(stand?'':' is-empty')+'"><div class="cockpit-topic-head"><button type="button" data-cockpit-thread="'+esc(t.id)+'">'+esc(t.title)+'</button><span>'+esc(cockpitAgo(tb?.aktualisiert_am||t.last_activity_at||t.updated_at,m.today))+'</span></div>'+
      '<p>'+esc(stand||'Noch kein Themenblatt. Es entsteht nach der ersten abgeschlossenen Sitzung.')+'</p>'+(q?'<small>'+esc(q+(q===1?' offene Frage':' offene Fragen'))+'</small>':'')+
      '<a class="cockpit-claude" href="'+esc(claudeContinueUrl(t))+'" target="_blank" rel="noopener noreferrer">In Claude fortsetzen</a></article>';
  });
  return '<section class="cockpit-section" aria-labelledby="cockpitTopics"><div class="cockpit-head"><h2 id="cockpitTopics">Themen</h2><button type="button" class="cockpit-link" data-work-go="threads">Alle Threads</button></div>'+
    (cards.length?'<div class="cockpit-topics">'+cards.join('')+'</div>':'<p class="cockpit-empty">Noch keine Themen. Legen Sie eines unter Threads an.</p>')+'</section>';
}
function officeRegister(m){
  const rows=m.confirmed.slice(0,8).map(r=>'<div class="cockpit-register-row"><span class="cockpit-chip'+(r.memory_type==='deadline'?' is-frist':'')+'">'+(r.memory_type==='deadline'?'Frist':'Entscheidung')+'</span><div><p>'+esc(r.title)+'</p>'+cockpitSource(r)+'</div>'+
    '<span class="cockpit-date">'+esc(cockpitShort(r.occurred_at||r.confirmed_at||r.created_at))+'</span></div>').join('');
  return '<section class="cockpit-panel cockpit-wide" aria-labelledby="cockpitRegister"><div class="cockpit-head"><h2 id="cockpitRegister">Entscheidungen</h2><button type="button" class="cockpit-link" data-work-wissen="entscheidungen">Alle im Wissen</button></div>'+
    (rows||'<p class="cockpit-empty">Noch keine beschlossenen Entscheidungen. Was die Projektleitung bestätigt, steht hier mit Datum und Herkunft.</p>')+'</section>';
}
function officeDesktop(m){
  const files=m.files.map(f=>'<button type="button" class="cockpit-file" data-cockpit-file="'+esc(f.id)+'"><span>'+esc(f.name)+'</span><small>'+esc([f.metadata?.art==='email'?'E-Mail':String(f.name||'').split('.').pop().toUpperCase().slice(0,5),cockpitShort(f.created_at)].filter(Boolean).join(' · '))+'</small></button>').join('');
  return '<div class="cockpit-side cockpit-stack"><section class="cockpit-panel" aria-labelledby="cockpitNew"><div class="cockpit-head"><h2 id="cockpitNew">Neu im Desktop</h2><button type="button" class="cockpit-link" data-work-go="desktop">Desktop öffnen</button></div>'+
    (files||'<p class="cockpit-empty">Der Desktop ist leer.</p>')+(m.fileCount?'<p class="cockpit-foot">'+esc(m.fileCount+(m.fileCount===1?' Dokument insgesamt':' Dokumente insgesamt'))+'</p>':'')+'</section></div>';
}
function cockpitMarkup(m){
  if(OFFICE)return '<div class="work-overview work-cockpit" aria-label="Panorama '+esc(project.name)+'">'+cockpitHeader(m)+officeBrauchtSie(m)+
    '<div class="cockpit-row">'+cockpitTimeline(m)+officeTerminplaene(m)+'</div>'+officeThemen(m)+
    '<div class="cockpit-row is-top">'+officeRegister(m)+officeDesktop(m)+'</div>'+
    (m.partial?'<p class="cockpit-foot">Teilweise geladen: eine Quelle hat nicht geantwortet. Bitte das Panorama gleich noch einmal öffnen.</p>':'')+'</div>';
  return '<div class="work-overview work-cockpit" aria-label="Panorama de '+esc(project.name)+'">'+cockpitHeader(m)+cockpitPflegeLine(m.pflege)+cockpitParaTi(m)+
    '<div class="cockpit-row">'+cockpitTimeline(m)+cockpitSteckbrief(m)+'</div>'+cockpitTopics(m)+
    '<div class="cockpit-row is-top">'+cockpitRegister(m)+cockpitDocs(m)+'</div>'+
    (m.partial?'<p class="cockpit-foot">Unvollständig: Eine Quelle hat nicht geantwortet. Bitte die Übersicht gleich noch einmal öffnen.</p>':'')+'</div>';
}
async function renderOverview(){
  const body=$('#workBody'),projectId=project.id;
  body.classList.add('work-overview-host');
  body.innerHTML='<div class="work-empty">Lade den Projektstand …</div>';
  const today=localIso(),horizon=cockpitAddDays(today,15);
  const none=Promise.resolve({data:[],error:null,count:0});
  const wissen=OFFICE?window.TBA_OFFICE_WISSEN:null;
  const [t,c,f,a,pf,th,ev,pl,wi]=await Promise.allSettled([
    sb.from('isabella_tasks').select(OFFICE?'id,title,due_date,start_date,assignee,work_status,completed_at,archived_at,metadata':'id,title,due_date,start_date,assignee,work_status').eq('project_id',projectId).is('completed_at',null).is('archived_at',null).order('due_date',{ascending:true,nullsFirst:false}).limit(150),
    OFFICE?none:sb.from('minds_work_claims').select('id,claim_type,status').eq('project_id',projectId).in('status',['proposed','disputed']).limit(1000),
    sb.from('minds_work_files').select('id,name,source_kind,created_at,storage_path,metadata',{count:'exact'}).eq('project_id',projectId).order('created_at',{ascending:false}).limit(5),
    // Im Office nur Entscheidungen und Fristen (die Seiten des Wissens liest das Wissen selbst).
    sb.from('minds_work_memory').select('id,memory_type,title,body,status,occurred_at,confirmed_at,metadata,updated_at,created_at').eq('project_id',projectId).in('memory_type',OFFICE?['decision','deadline']:['document_state','decision','deadline','commitment','open_question']).in('status',['proposed','confirmed']).order('created_at',{ascending:false}).limit(150),
    OFFICE?none:sb.from('isabella_preferences').select('value').eq('preference_key','akte_pflege').limit(1),
    sb.from('minds_work_threads').select('id,title,summary,metadata,last_activity_at,updated_at,conversation_id').eq('project_id',projectId).eq('status','active').order('updated_at',{ascending:false}).limit(12),
    sb.from('isabella_events').select('id,title,starts_at,all_day').eq('project_id',projectId).gte('starts_at',today).lte('starts_at',horizon).order('starts_at',{ascending:true}).limit(40),
    OFFICE?sb.from('office_terminplan_instances').select('id,phase,state,created_at,updated_at').eq('project_id',projectId).eq('is_archived',false).order('updated_at',{ascending:false}):none,
    wissen?.panorama?wissen.panorama({sb,project:{id:projectId}}):none
  ]);
  if(view!=='overview'||project?.id!==projectId)return;
  const ok=r=>r.status==='fulfilled'&&!r.value?.error?r.value:null;
  const taskQ=ok(t),claimQ=ok(c),fileQ=ok(f),memQ=ok(a),pflegeQ=ok(pf),threadQ=ok(th),eventQ=ok(ev),planQ=ok(pl),wissenQ=ok(wi);
  const mem=memQ?.data||[],tasks=taskQ?.data||[],claims=claimQ?.data||[];
  const m={today,tasks,tasksError:!taskQ,claimsError:!claimQ,
    overdue:tasks.filter(x=>x.due_date&&String(x.due_date).slice(0,10)<today),
    brief:mem.find(r=>r.memory_type==='document_state'&&r.metadata?.kind==='projektsteckbrief')||null,
    conflicts:mem.filter(r=>r.memory_type==='open_question'&&r.status==='proposed'&&r.metadata?.kind==='widerspruch'),
    pending:mem.filter(r=>(r.memory_type==='decision'||r.memory_type==='deadline')&&r.status==='proposed'),
    proposedTasks:mem.filter(r=>r.memory_type==='commitment'&&r.status==='proposed'&&r.metadata?.kind==='aufgabe'),
    deadlines:mem.filter(r=>r.memory_type==='deadline'),
    confirmed:mem.filter(r=>(r.memory_type==='decision'||r.memory_type==='deadline')&&r.status==='confirmed'),
    threads:threadQ?.data||[],events:eventQ?.data||[],files:fileQ?.data||[],fileCount:fileQ?fileQ.count??null:null,
    claimsToReview:claims.length,claimDeadlines:claims.filter(x=>x.claim_type==='deadline').length,
    pflege:pflegeQ?.data?.[0]?.value||null,plans:planQ?.data||[],wissen:wissenQ?.data||null,partial:(OFFICE?[taskQ,eventQ,planQ,fileQ,memQ,threadQ]:[taskQ,claimQ,fileQ,memQ,threadQ]).some(x=>!x)};
  if(OFFICE&&window.TBA_BRAUCHT_SIE){
    // Für die nächste Abgabe zählen auch die erledigten Karten: der Standard einer Abgabe sind alle.
    const fertig=await sb.from('isabella_tasks').select('id,title,due_date,completed_at,archived_at,metadata').eq('project_id',projectId).not('completed_at','is',null).is('archived_at',null).limit(400).then(r=>r.data||[],()=>[]);
    m.brauchtSie=await window.TBA_BRAUCHT_SIE.laden(sb,projectId,{plaene:m.plans,karten:[...tasks,...fertig],heute:today}).catch(()=>null);
    if(view!=='overview'||project?.id!==projectId)return;
  }
  body.innerHTML=cockpitMarkup(m);
  $$('[data-work-go]').forEach(button=>button.onclick=()=>document.querySelector('[data-work-view="'+button.dataset.workGo+'"]')?.click());
  $$('[data-office-new-plan]').forEach(button=>button.onclick=()=>void window.TBA_OFFICE_PROJECTS?.openNewPlan?.(button.dataset.officeNewPlan,{onCreated:id=>openToolTab('terminplan',id)}));
  $$('[data-work-edit-task]').forEach(button=>button.onclick=()=>void window.ISABELLA_APP?.openCanonicalTaskById?.(button.dataset.workEditTask));
  $$('[data-akte-decide]').forEach(button=>button.onclick=()=>{button.disabled=true;void decideAkteEntry(button.dataset.akteId,button.dataset.akteDecide)});
  $$('[data-akte-task]').forEach(button=>button.onclick=()=>{button.disabled=true;void akteEntryToTask(button.dataset.akteTask)});
  $$('[data-akte-undo]').forEach(button=>button.onclick=()=>{button.disabled=true;void undoSteckbrief(button.dataset.akteUndo)});
  $$('[data-cockpit-done]').forEach(button=>button.onclick=()=>{button.disabled=true;void completeTaskFromPanorama(button.dataset.cockpitDone)});
  $$('[data-cockpit-more]').forEach(button=>button.onclick=()=>{paraTiExpanded=!paraTiExpanded;void renderOverview()});
  fuerDichBinden(body,{eintraege:m.pending,projektVon:()=>projectId,meldung:setStatus,nachher:renderOverview});
  if(m.brauchtSie)void getSession().then(session=>window.TBA_BRAUCHT_SIE.binden(body.querySelector('#brauchtSie'),{sb,ich:session?.user?.id||null,projekt:{id:projectId,name:project?.name||''},heute:today,m:m.brauchtSie,plaene:m.plans,
    meldung:brauchtMeldung,nachher:renderOverview,oeffnePlan:id=>openToolTab('terminplan',id),oeffneListe:(art,zeile)=>openListe?.(projectId,art,zeile),oeffneLeitidee,oeffneAustausch,oeffnePages,oeffneKosten:(id,seit)=>{if(id&&/^[0-9a-f-]{36}$/i.test(seit||'')){kostenZiel=seit;reiterNeu('kosten')}void openToolTab('kosten',id)},oeffneTeam:()=>void window.TBA_OFFICE_PROJECTS?.openTeam?.(projectId,renderOverview)}));
  body.querySelector('.bs-ueberfaellig')?.addEventListener('toggle',e=>{paraTiExpanded=e.target.open});
  $$('[data-work-wissen]').forEach(button=>button.onclick=()=>{window.TBA_OFFICE_WISSEN?.vormerken?.(projectId,{ansicht:button.dataset.workWissen,seite:button.dataset.wissenTitel});document.querySelector('[data-work-view="knowledge"]')?.click()});
  $$('[data-cockpit-thread]').forEach(button=>button.onclick=()=>{activeThreadId=button.dataset.cockpitThread;document.querySelector('[data-work-view="threads"]')?.click()});
  $$('[data-cockpit-file]').forEach(button=>button.onclick=async()=>{const file=m.files.find(x=>x.id===button.dataset.cockpitFile);if(!file)return;const r=await sb.storage.from('minds-work').createSignedUrl(file.storage_path,900);if(r.error||!r.data?.signedUrl){setStatus('Die Datei konnte nicht geöffnet werden.');return}window.open(r.data.signedUrl,'_blank','noopener')});
}
const knowledgeStates={proposed:'Propuesto',confirmed:'Confirmado',disputed:'En disputa',superseded:'Sustituido',resolved:'Resuelto',rejected:'Descartado'};
const provenanceNames={user:'Angabe der Person',project_source:'Projektquelle',external:'Fuente externa',inferred:'Inferencia',system:'Sistema'};
function knowledgeFlags(c){
  const evidence=c.minds_work_evidence||[];
  return {contradiction:c.status==='disputed'||evidence.some(e=>e.stance==='contradicts'),expired:!!c.valid_to&&new Date(c.valid_to)<new Date(),unreviewed:c.status==='proposed',noEvidence:!evidence.length};
}
// Projektwissen (Gari, 26.11.2026): «Wissen» zeigt im Office den gemeinsamen Wissenspool des Projektteams
// (app/office-wissen.js). Window's Ansicht der Aussagen aus Dokumenten (renderKnowledge) bleibt hier ungenutzt.
function renderWissen(){
  const body=$('#workBody'),current=workRenderVersion,id=project?.id;
  const modul=window.TBA_OFFICE_WISSEN;
  if(!modul){body.innerHTML='<div class="work-empty" role="status"><p>Das Projektwissen ist gerade nicht verfügbar.</p><button type="button" data-work-retry class="secondary">Erneut versuchen</button></div>';return}
  return modul.render({sb,project,body,setStatus,openModal:(titel,html)=>window.ISABELLA_APP?.openModal?.(titel,html),
    isCurrent:()=>current===workRenderVersion&&view==='knowledge'&&project?.id===id});
}
async function renderKnowledge(){
  const [q,fq,mq]=await Promise.all([
    sb.from('minds_work_claims').select('*,minds_work_evidence(*)').eq('project_id',project.id).order('updated_at',{ascending:false}),
    sb.from('minds_work_files').select('id,name,storage_path,index_status').eq('project_id',project.id),
    sb.rpc('minds_project_model_snapshot',{p_project_id:project.id})
  ]);
  if(q.error)throw q.error;knowledgeRows=q.data||[];
  if(fq.error)throw fq.error;files=fq.data||[];
  projectModelSnapshot=mq.error?null:(mq.data||null);
  paintKnowledge();
}
function projectModelPanel(){
  const m=projectModelSnapshot;if(!m)return '<section class="project-model-panel"><div><b>Lesart der KI</b><p class="small">Das Projektmodell ist gerade nicht verfügbar. Das bestätigte Wissen steht darunter.</p></div></section>';
  const revision=m.current_revision||null,claims=Array.isArray(m.claims)?m.claims:[],variants=Array.isArray(m.variants)?m.variants:[],elements=Array.isArray(m.revision_elements)?m.revision_elements:[],perimeter=Array.isArray(m.perimeter)?m.perimeter:[];
  const claimById=new Map(claims.map(x=>[String(x.id),x]));
  const inferred=claims.filter(x=>x.status==='proposed'||x.status==='disputed'||x.author_kind==='isabella'||x.model_kind).slice(0,6);
  const gaps=elements.filter(x=>x.element_kind==='gap').slice(0,6);
  const weakPerimeter=perimeter.filter(x=>x.observation_mode==='unobserved'||['missing','unknown'].includes(x.coverage)||['unreadable','unknown'].includes(x.readability)).slice(0,6);
  const revWhen=revision?.published_at||revision?.created_at;
  return `<section class="project-model-panel">
    <div class="project-model-head"><div><b>Lesart der KI</b><p class="small">Versionierte Lesart des Projekts; sie ersetzt weder Entscheidungen noch bestätigte Tatsachen.</p></div><div class="project-model-revision">${revision?`Rev. ${esc(String(revision.id||'').slice(0,8))}${revWhen?' · '+esc(new Date(revWhen).toLocaleString('de-DE')):''}`:'Keine veröffentlichte Fassung'}</div></div>
    <div class="project-model-grid">
      <article><strong>Was sie gerade annimmt</strong>${inferred.map(x=>`<p><span class="model-badge">${esc(x.status==='disputed'?'Strittig':'Annahme')}</span> ${esc(x.statement)}</p>`).join('')||'<p class="small">Noch keine geordneten Annahmen.</p>'}</article>
      <article><strong>Spannungen / Varianten</strong>${variants.filter(x=>x.status==='open').slice(0,6).map(v=>{const a=claimById.get(String(v.source_claim_id)),b=claimById.get(String(v.target_claim_id));return `<p><span class="model-badge attention">${esc(v.variant_kind)}</span> ${esc(a?.statement||'Neue Formulierung')}${b?.statement?' ↔ '+esc(b.statement):''}</p>`}).join('')||'<p class="small">In der aktuellen Fassung gibt es keine offenen Varianten.</p>'}</article>
      <article><strong>Was sie nicht weiß</strong>${gaps.map(g=>`<p>${esc(g.metadata?.source_class||g.metadata?.verdict||g.element_ref)}</p>`).join('')||weakPerimeter.map(p=>`<p>${esc(p.source_class)} · ${esc(p.coverage)} · ${esc(p.observation_mode)}</p>`).join('')||'<p class="small">Keine erkennbaren Lücken.</p>'}</article>
    </div>
    <details class="project-model-inspect"><summary>Grundlage und Abdeckung ansehen</summary>
      <div class="small">Trigger: ${esc(revision?.trigger_kind||'—')}${revision?.parent_revision_id?' · abgeleitet von '+esc(String(revision.parent_revision_id).slice(0,8)):''}</div>
      <div class="project-model-perimeter">${perimeter.map(p=>`<p><b>${esc(p.source_class)}</b> · ${esc(p.observation_mode)} · ${esc(p.coverage)} · ${esc(p.readability)}${p.last_checked_at?' · geprüft '+esc(new Date(p.last_checked_at).toLocaleString('de-DE')):''}</p>`).join('')||'<p class="small">Der Umfang ist noch nicht festgelegt.</p>'}</div>
    </details>
  </section>`;
}
// Conocimiento: triage by document. Quick ✓ / ✗, bulk confirm per document, and "A la Akte" for decisions and deadlines.
const KN_TYPES={decision:['Entscheidung','Entscheidungen'],deadline:['Frist','Fristen'],requirement:['Anforderung','Anforderungen'],dependency:['Abhängigkeit','Abhängigkeiten'],open_question:['Offene Frage','Offene Fragen'],constraint:['Randbedingung','Randbedingungen'],assumption:['Annahme','Annahmen'],fact:['Fakt','Fakten'],other:['Sonstiges','Sonstiges']};
const KN_STATES={review:['proposed','disputed'],confirmed:['confirmed'],history:['superseded','rejected','resolved']};
let knowledgeType='all',knowledgeGroup='document',knowledgeGroupsShown=10,knowledgeOpenGroups=new Set(),knowledgeBusy=new Set();
function knowledgeOrigin(x){return provenanceNames[x.provenance_class]||x.provenance_class||'Herkunft nicht eingeordnet'}
function knowledgeFileOf(c){const e=(c.minds_work_evidence||[]).find(x=>x.source_file_id);return e?e.source_file_id:null}
function knowledgeDateIn(text){
  const t=String(text||'');let m=t.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);if(m)return m[1]+'-'+m[2]+'-'+m[3];
  m=t.match(/\b(\d{1,2})\.(\d{1,2})\.(\d{4})\b/);if(m)return m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');
  return null;
}
function knowledgeVisible(){
  const q=knowledgeQuery.toLocaleLowerCase().trim(),states=KN_STATES[knowledgeFilter]||KN_STATES.review;
  const fileName=id=>files.find(x=>x.id===id)?.name||'';
  return knowledgeRows.filter(c=>states.includes(c.status)&&(!q||[c.statement,c.subject,c.topic,c.discipline,fileName(knowledgeFileOf(c))].join(' ').toLocaleLowerCase().includes(q)));
}
function knowledgeSummary(){
  const m=projectModelSnapshot;if(!m)return '';
  const claims=Array.isArray(m.claims)?m.claims:[],elements=Array.isArray(m.revision_elements)?m.revision_elements:[],perimeter=Array.isArray(m.perimeter)?m.perimeter:[];
  const understood=claims.filter(x=>x.status==='confirmed'||x.author_kind==='isabella'||x.model_kind).slice(0,3).map(x=>x.statement).filter(Boolean);
  const gaps=[...elements.filter(x=>x.element_kind==='gap').map(g=>g.metadata?.source_class||g.metadata?.verdict||''),...perimeter.filter(x=>['missing','unknown'].includes(x.coverage)).map(p=>p.source_class)].filter(Boolean).slice(0,3);
  if(!understood.length&&!gaps.length)return '';
  return '<section class="kn-summary"><div><h2>Was die KI vom Projekt versteht</h2>'+(understood.length?'<ul>'+understood.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'<p>Noch keine Lesart des Projekts.</p>')+'</div>'+
    '<div><h2>Was sie nicht weiß</h2><p>'+esc(gaps.length?gaps.join(' · '):'Keine Lücken erfasst.')+'</p><details class="kn-tech"><summary>Technisches Detail</summary>'+projectModelPanel()+'</details></div></section>';
}
function knowledgeRow(c,canAct){
  const f=knowledgeFlags(c),type=KN_TYPES[c.claim_type]||KN_TYPES.other,busy=knowledgeBusy.has(c.id);
  const evidence=c.minds_work_evidence||[];
  const toAkte=c.claim_type==='deadline'?'Als Frist eintragen':c.claim_type==='decision'?'Als Entscheidung eintragen':'';
  const actions=canAct?'<div class="kn-actions">'+(c.status==='proposed'?'<button type="button" class="kn-icon" aria-label="Bestätigen" data-kn-review="confirmed" data-kn-id="'+esc(c.id)+'"'+(busy?' disabled':'')+'><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>':'')+
    '<button type="button" class="kn-icon is-reject" aria-label="Verwerfen" data-kn-review="rejected" data-kn-id="'+esc(c.id)+'"'+(busy?' disabled':'')+'><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button>'+
    (toAkte?'<button type="button" class="kn-akte" data-kn-akte="'+esc(c.id)+'"'+(busy?' disabled':'')+'>'+toAkte+'</button>':'')+'</div>':'';
  return '<div class="kn-row'+(c.claim_type==='deadline'&&canAct?' is-frist':'')+'"><span class="kn-type'+(c.claim_type==='deadline'?' is-frist':'')+'">'+esc(type[0])+'</span>'+
    '<details class="kn-claim"><summary>'+esc(c.statement)+(f.contradiction?'<em class="kn-flag">Widerspruch zu prüfen</em>':'')+(f.expired?'<em class="kn-flag">Vigencia vencida</em>':'')+'</summary>'+
    (evidence.length?evidence.slice(0,4).map(e=>'<blockquote><span>'+esc(e.stance==='contradicts'?'Contradice':e.stance==='context'?'Contexto':'Apoya')+'</span> '+esc(e.excerpt||'Ohne Auszug')+(e.locator?.page?' <small>· S. '+esc(e.locator.page)+'</small>':'')+'</blockquote>').join(''):'<p class="small">Kein Beleg gespeichert.</p>')+
    '<p class="kn-origin">'+esc('Origen: '+knowledgeOrigin(c)+(c.confirmed_at?' · revisada '+akteDate(c.confirmed_at):''))+'</p><div class="kn-more"><button type="button" data-knowledge-edit="'+esc(c.id)+'">Editar</button><button type="button" data-knowledge-replace="'+esc(c.id)+'">Proponer sustitución</button></div></details>'+actions+'</div>';
}
function paintKnowledge(){
  const visible=knowledgeVisible();
  const typeCounts=new Map();for(const c of visible)typeCounts.set(c.claim_type,(typeCounts.get(c.claim_type)||0)+1);
  const rows=knowledgeType==='all'?visible:visible.filter(c=>c.claim_type===knowledgeType);
  const stateCount=k=>knowledgeRows.filter(c=>KN_STATES[k].includes(c.status)).length;
  const groups=new Map();
  for(const c of rows){const key=knowledgeGroup==='topic'?'t:'+(c.topic||c.discipline||''):'f:'+(knowledgeFileOf(c)||'');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(c)}
  const ordered=[...groups.entries()].sort((a,b)=>b[1].length-a[1].length||String(b[1][0].updated_at||'').localeCompare(String(a[1][0].updated_at||'')));
  const canAct=knowledgeFilter==='review';
  const groupHtml=ordered.slice(0,knowledgeGroupsShown).map(([key,list])=>{
    const fileId=key.startsWith('f:')?key.slice(2):'',file=files.find(x=>x.id===fileId);
    const title=key.startsWith('t:')?(key.slice(2)||'Sin tema'):(file?.name||'Sin documento');
    const confirmable=list.filter(c=>c.status==='proposed');
    const open=knowledgeOpenGroups.has(key)||ordered.indexOf(ordered.find(x=>x[0]===key))<3;
    return '<section class="kn-group"><div class="kn-group-head"><div><strong>'+esc(title)+'</strong><span>'+esc(list.length+(canAct?' por revisar':knowledgeFilter==='confirmed'?' confirmadas':' en el historial'))+'</span></div><div class="kn-group-actions">'+
      (file?'<button type="button" class="kn-link" data-evidence-file="'+esc(file.id)+'">Dokument öffnen</button>':'')+
      (canAct&&confirmable.length>1?'<button type="button" class="kn-primary" data-kn-bulk="'+esc(key)+'">'+(confirmable.length===list.length?'Alle ':'')+confirmable.length+' bestätigen</button>':'')+
      (open?'':'<button type="button" class="kn-link" data-kn-open="'+esc(key)+'">Mostrar</button>')+'</div></div>'+
      (open?list.slice(0,40).map(c=>knowledgeRow(c,canAct)).join('')+(list.length>40?'<p class="kn-note">'+esc((list.length-40)+' más en este grupo. Usa la búsqueda o el filtro por tipo.')+'</p>':''):'')+'</section>';
  }).join('');
  const empty=knowledgeRows.length?(canAct?'Nichts zu prüfen. Alle Aussagen aus den Dokumenten sind bestätigt oder verworfen.':'Keine passenden Aussagen.'):'Für dieses Projekt gibt es noch keine Aussagen. Der Desktop enthält '+files.length+' Datei(en); '+files.filter(f=>f.index_status==='indexed').length+' davon sind indexiert. Eine abgelegte Datei ist nicht automatisch geprüftes Wissen.';
  const typeButtons=Object.keys(KN_TYPES).filter(k=>typeCounts.get(k)).map(k=>'<button type="button" class="kn-filter'+(knowledgeType===k?' is-active':'')+'" data-kn-type="'+k+'">'+esc(KN_TYPES[k][1])+'<span>'+typeCounts.get(k)+'</span></button>').join('');
  $('#workBody').innerHTML='<div class="kn-view"><div class="kn-header"><div><h1>Conocimiento de '+esc(project.name)+'</h1><p>Was die Dokumente sagen. Prüfe es je Dokument und übernimm das Wichtige in die Akte.</p></div><button type="button" data-knowledge-new>＋ Hinzufügen</button></div>'+
    '<label class="kn-search"><span class="kn-sr">Buscar en los documentos</span><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-3.5-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input id="knowledgeSearch" type="search" placeholder="Busca en las afirmaciones y en los nombres de documento…" value="'+esc(knowledgeQuery)+'"></label>'+
    knowledgeSummary()+
    '<div class="kn-layout"><aside class="kn-aside" aria-label="Filtros"><span class="kn-label">Estado</span>'+
      [['review','Zu prüfen'],['confirmed','Bestätigt'],['history','Verlauf']].map(([k,l])=>'<button type="button" class="kn-filter'+(knowledgeFilter===k?' is-active':'')+'" data-kn-state="'+k+'">'+l+'<span>'+stateCount(k)+'</span></button>').join('')+
      (typeButtons?'<span class="kn-label">Tipo</span><button type="button" class="kn-filter'+(knowledgeType==='all'?' is-active':'')+'" data-kn-type="all">Todos<span>'+visible.length+'</span></button>'+typeButtons:'')+
      '<span class="kn-label">Agrupar por</span><div class="kn-segment"><button type="button" class="'+(knowledgeGroup==='document'?'is-active':'')+'" data-kn-group="document">Documento</button><button type="button" class="'+(knowledgeGroup==='topic'?'is-active':'')+'" data-kn-group="topic">Tema</button></div></aside>'+
    '<div class="kn-main">'+(groupHtml||'<div class="work-empty">'+esc(empty)+'</div>')+(ordered.length>knowledgeGroupsShown?'<button type="button" class="kn-more-groups" data-kn-more>'+Math.min(10,ordered.length-knowledgeGroupsShown)+' weitere Gruppen (noch '+(ordered.length-knowledgeGroupsShown)+')</button>':'')+'</div></div></div>';
  const search=$('#knowledgeSearch');if(search)search.oninput=e=>{knowledgeQuery=e.target.value;clearTimeout(paintKnowledge.t);paintKnowledge.t=setTimeout(()=>{paintKnowledge();const el=$('#knowledgeSearch');if(el){el.focus();el.setSelectionRange(el.value.length,el.value.length)}},250)};
  $$('[data-kn-state]').forEach(b=>b.onclick=()=>{knowledgeFilter=b.dataset.knState;knowledgeType='all';knowledgeGroupsShown=10;paintKnowledge()});
  $$('[data-kn-type]').forEach(b=>b.onclick=()=>{knowledgeType=b.dataset.knType;paintKnowledge()});
  $$('[data-kn-group]').forEach(b=>b.onclick=()=>{knowledgeGroup=b.dataset.knGroup;knowledgeOpenGroups=new Set();paintKnowledge()});
  $$('[data-kn-open]').forEach(b=>b.onclick=()=>{knowledgeOpenGroups.add(b.dataset.knOpen);paintKnowledge()});
  $$('[data-kn-more]').forEach(b=>b.onclick=()=>{knowledgeGroupsShown+=10;paintKnowledge()});
  $$('[data-kn-review]').forEach(b=>b.onclick=()=>void reviewKnowledge([b.dataset.knId],b.dataset.knReview));
  $$('[data-kn-bulk]').forEach(b=>b.onclick=()=>{const list=groups.get(b.dataset.knBulk)||[];void reviewKnowledge(list.filter(c=>c.status==='proposed').map(c=>c.id),'confirmed')});
  $$('[data-kn-akte]').forEach(b=>b.onclick=()=>void knowledgeToAkte(b.dataset.knAkte));
  $('[data-knowledge-new]').onclick=()=>window.MINDS_PROPOSALS?.edit({kind:'work_claim',project:project.name,status:'proposed',claim_type:'fact',provenance_class:'user'});
  $$('[data-knowledge-edit]').forEach(b=>b.onclick=()=>{const c=knowledgeRows.find(x=>x.id===b.dataset.knowledgeEdit);window.MINDS_PROPOSALS?.edit({...c,kind:'work_claim',project:project.name,evidence_excerpt:null})});
  $$('[data-knowledge-replace]').forEach(b=>b.onclick=()=>{const c=knowledgeRows.find(x=>x.id===b.dataset.knowledgeReplace);window.MINDS_PROPOSALS?.edit({kind:'work_claim',project:project.name,statement:c.statement,claim_type:c.claim_type,topic:c.topic,discipline:c.discipline,provenance_class:c.provenance_class,status:'confirmed',supersedes_id:c.id})});
  $$('[data-evidence-file]').forEach(b=>b.onclick=()=>void openFile(b.dataset.evidenceFile));
}
// Reviews go through minds_save_work_claim, so every change keeps its previous version and a receipt.
async function saveClaimReview(c,status){
  if(c.provenance_class==='system'){
    const {error}=await sb.from('minds_work_claims').update({status,updated_at:new Date().toISOString(),...(status==='confirmed'?{confirmed_at:new Date().toISOString()}:{})}).eq('id',c.id);
    return error;
  }
  const {error}=await sb.rpc('minds_save_work_claim',{p_claim:{id:c.id,project_id:project.id,statement:c.statement,claim_type:c.claim_type,subject:c.subject||'',topic:c.topic||'',discipline:c.discipline||'',
    status,provenance_class:c.provenance_class,confidence:c.confidence,valid_from:c.valid_from||'',valid_to:c.valid_to||''},p_evidence:[],p_request_id:crypto.randomUUID(),p_confirmed:true});
  return error;
}
async function reviewKnowledge(ids,status){
  const list=ids.map(id=>knowledgeRows.find(x=>x.id===id)).filter(Boolean);if(!list.length)return;
  list.forEach(c=>knowledgeBusy.add(c.id));paintKnowledge();
  let failed=0;
  for(const c of list){const error=await saveClaimReview(c,status);if(error)failed++;else c.status=status;knowledgeBusy.delete(c.id)}
  paintKnowledge();
  setStatus(failed?failed+' von '+list.length+' konnten nicht gespeichert werden. Bitte erneut versuchen.':(list.length===1?(status==='confirmed'?'Bestätigt.':'Verworfen.'):list.length+' bestätigt.'));
}
// A decision or deadline from a document goes straight into the project register (confirmed: Gari chose it).
async function knowledgeToAkte(id){
  const c=knowledgeRows.find(x=>x.id===id);if(!c)return;
  knowledgeBusy.add(c.id);paintKnowledge();
  const fileId=knowledgeFileOf(c),file=files.find(x=>x.id===fileId),type=c.claim_type==='deadline'?'deadline':'decision';
  const title=String(c.statement||'').trim().slice(0,240);
  const existing=await sb.from('minds_work_memory').select('id,title').eq('project_id',project.id).eq('memory_type',type).limit(500);
  const norm=s=>String(s||'').toLocaleLowerCase().replace(/\s+/g,' ').trim();
  let error=existing.error;
  if(!error&&!(existing.data||[]).some(r=>norm(r.title)===norm(title))){
    const day=knowledgeDateIn(c.statement)||knowledgeDateIn((c.minds_work_evidence||[]).map(e=>e.excerpt).join(' '));
    const res=await sb.from('minds_work_memory').insert({project_id:project.id,memory_type:type,title,body:((c.minds_work_evidence||[])[0]?.excerpt||'').slice(0,4000),
      status:'confirmed',confirmed_at:new Date().toISOString(),occurred_at:day?day+'T12:00:00Z':null,source_file_ids:fileId?[fileId]:[],
      metadata:{source:'conocimiento',claim_id:c.id,quelle:file?.name||undefined,thema:c.topic||undefined},provenance:[{kind:'work_claim',claim_id:c.id,at:new Date().toISOString()}]});
    error=res.error;
  }
  if(!error&&c.status!=='confirmed'){error=await saveClaimReview(c,'confirmed');if(!error)c.status='confirmed'}
  knowledgeBusy.delete(c.id);paintKnowledge();
  setStatus(error?'Es konnte nicht in die Akte übernommen werden.':(type==='deadline'?'Frist':'Entscheidung')+' eingetragen: '+title.slice(0,80));
}
// Ordner für alle Projekte (23.12.2026, desktop-buero.js): Der Desktop bleibt der des Projekts, gelesen und geschrieben wird dort ohne Projekt.
const BUERO=()=>window.TBA_DESKTOP_BUERO;let fuerAlle=false;const imBuero=()=>fuerAlle&&!!folderId,desktopId=()=>imBuero()?null:project?.id||null;
function documentScope(q){const id=desktopId();return id?q.eq('project_id',id):q.is('project_id',null)}
// Eine späte Antwort gehört vielleicht zu einem Projekt oder Reiter, die nicht mehr offen sind: Dann wird nichts gemerkt und nichts gemalt
// (Durchsicht, 23.12.2026: Der Desktop eines Projekts zeigte bei langsamem Netz die Ordner des vorigen). Je Ansicht gilt nur der letzte Lauf.
const laeufe={};function laufFuer(was){const nr=laeufe[was]=(laeufe[was]||0)+1,key=project?.client_key||'',v=view;return ()=>laeufe[was]===nr&&(project?.client_key||'')===key&&view===v}
async function loadFolders(gilt=()=>true){const {data,error}=await documentScope(sb.from('minds_work_folders').select('id,user_id,parent_id,name,sort_order,created_at')).order('sort_order').order('name');if(!gilt())return;if(error)throw error;folders=data||[]}
const echterOrdner=()=>folderId===BUERO()?.OHNE?null:folderId; // «Anleitungen», solange noch niemand etwas hineingelegt hat
function folderTrail(){if(folderId&&!echterOrdner())return [{id:folderId,name:BUERO().NAME}];const out=[];let id=folderId,guard=0;while(id&&guard++<30){const f=folders.find(x=>x.id===id);if(!f)break;out.unshift(f);id=f.parent_id}return out}
// Wie weit eine Datei gelesen ist (datei-lesen-kern.js). Liest dieser Browser sie gerade, sagt er es selbst, auf der Kachel.
const workKnowledgeStatus=(file,lesung=null)=>window.TBA_DATEI_LESEN_KERN?.stand(file,lesung)||'';
window.addEventListener('office:datei-lesen',e=>{const x=document.querySelector('[data-work-file="'+CSS.escape(String(e.detail?.id||''))+'"] [data-gelesen]');if(x)x.textContent=e.detail.text});
// Desktop tiles: Finder-like vector icons and a readable file type instead of a raw MIME string.
const WORK_TILE_COLORS={pdf:'#e5484d',doc:'#2f6fdb',docx:'#2f6fdb',rtf:'#2f6fdb',txt:'#6b7280',md:'#6b7280',xls:'#1f9d55',xlsx:'#1f9d55',csv:'#1f9d55',numbers:'#1f9d55',ppt:'#e8762c',pptx:'#e8762c',key:'#e8762c',dwg:'#8a5cf6',dxf:'#8a5cf6',ifc:'#8a5cf6',rvt:'#8a5cf6',pln:'#8a5cf6',skp:'#8a5cf6',zip:'#6b7280',rar:'#6b7280'};
function workFileExt(f){const m=String(f?.name||'').toLowerCase().match(/\.([a-z0-9]{1,8})$/);return m?m[1]:''}
function workFileTypeLabel(f){
  const ext=workFileExt(f);if(ext)return ext.toUpperCase();
  const sub=String(f?.mime_type||'').split('/').pop()||'';
  return (sub.length<=6?sub:'Datei').toUpperCase();
}
function workTileIcon(kind,f=null){
  const svg=(w,h,body)=>'<svg class="work-tile-svg" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" aria-hidden="true" focusable="false">'+body+'</svg>';
  if(kind==='folder')return svg(48,40,'<path d="M3 8a4 4 0 0 1 4-4h10.2a4 4 0 0 1 3 1.35L23 8h18a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z" fill="#5ea4f0"/><path d="M3 15a4 4 0 0 1 4-4h34a4 4 0 0 1 4 4v19a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z" fill="#8cc3fb"/><path d="M7 11h34a4 4 0 0 1 4 4v1.2H3V15a4 4 0 0 1 4-4z" fill="#b3d8fe"/>');
  if(kind==='folder-alle')return svg(48,40,'<path d="M3 8a4 4 0 0 1 4-4h10.2a4 4 0 0 1 3 1.35L23 8h18a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z" fill="#8b94a3"/><path d="M3 15a4 4 0 0 1 4-4h34a4 4 0 0 1 4 4v19a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z" fill="#b9c0cb"/><path d="M7 11h34a4 4 0 0 1 4 4v1.2H3V15a4 4 0 0 1 4-4z" fill="#d5dae1"/>');
  if(kind==='back')return svg(48,40,'<rect x="6" y="4" width="36" height="32" rx="10" fill="#f1f3f6"/><path d="M27 14h-9.5l3.5-3.5M17.5 14l3.5 3.5M17.5 14h9a5.5 5.5 0 0 1 0 11H20" fill="none" stroke="#5d626a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>');
  if(kind==='image')return svg(48,40,'<rect x="7" y="3" width="34" height="34" rx="7" fill="#eaf4ff" stroke="#cfe0f5" stroke-width="1.4"/><circle cx="17" cy="13.5" r="3.4" fill="#ffb020"/><path d="M8.5 31.5l9.5-10.5 6.5 6.5 4.5-4.5 10.5 10.5v.5a2.6 2.6 0 0 1-2.6 2.6H11.1a2.6 2.6 0 0 1-2.6-2.6z" fill="#34c759"/>');
  if(kind==='email')return svg(48,40,'<rect x="5" y="7" width="38" height="27" rx="6" fill="#eaf3ff" stroke="#b9d4f6" stroke-width="1.4"/><path d="M8 11l16 11.5L40 11" fill="none" stroke="#2f80ed" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>');
  const ext=workFileExt(f),label=(ext||'doc').slice(0,4).toUpperCase(),color=WORK_TILE_COLORS[ext]||'#7b8494';
  return svg(48,40,'<path d="M13 2h14.5L36 10.5V35a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3z" fill="#fff" stroke="#d3d8df" stroke-width="1.4"/><path d="M27.5 2v6a2.5 2.5 0 0 0 2.5 2.5h6" fill="#eef1f5" stroke="#d3d8df" stroke-width="1.4" stroke-linejoin="round"/><rect x="5" y="22" width="'+(label.length>3?28:24)+'" height="11" rx="3" fill="'+color+'"/><text x="'+(label.length>3?19:17)+'" y="29.9" text-anchor="middle" font-size="6.8" font-weight="700" letter-spacing=".2" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Arial,sans-serif">'+label+'</text>');
}
// Thread previews show prose, not Markdown markers.
function workPlainPreview(text){
  return String(text||'').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/(\*\*|__|`+)/g,'').replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm,'').replace(/\s+/g,' ').trim();
}
// Duplicates: same content hash (filed by Claude), or the same name (ignoring " (1)", "Kopie", "copy") and exactly the same size.
function duplicateKey(f){
  if(f?.metadata?.content_sha256)return 'sha:'+f.metadata.content_sha256;
  const name=String(f?.name||'').toLowerCase().normalize('NFC').replace(/\s*\(\d+\)(?=\.[^.]+$|$)/,'').replace(/\s*[-_]?\s*(kopie|copy|copia)(\s*\d+)?(?=\.[^.]+$|$)/,'').replace(/\s+/g,' ').trim();
  return 'name:'+name+'|'+Number(f?.size_bytes||0);
}
function duplicateGroups(rows){
  const map=new Map();
  for(const f of rows||[]){const k=duplicateKey(f);if(!map.has(k))map.set(k,[]);map.get(k).push(f)}
  return [...map.values()].filter(g=>g.length>1).map(g=>[...g].sort((a,b)=>String(a.created_at||'').localeCompare(String(b.created_at||''))));
}
async function loadDuplicateGroups(){
  const session=await getSession();if(!session)return [];
  const {data,error}=await documentScope(sb.from('minds_work_files').select('id,user_id,folder_id,name,size_bytes,metadata,storage_path,created_at')).eq('user_id',session.user.id).order('created_at',{ascending:true}).limit(3000);
  // Was an seinem Ort gebraucht wird, ist kein Duplikat: im Austausch (Ausgabe, Eingang, Gespräch), in Pages, in Leitidee, Machbarkeit und Skizzenbuch.
  if(error)throw error;return duplicateGroups((data||[]).filter(f=>!['ausgabe','ausgegeben','eingang','eingegangen','besprechung','pages','leitidee','machbarkeit','skizzen'].some(k=>f.metadata?.[k])));
}
async function duplicatesPanel(){
  let groups=[];try{groups=await loadDuplicateGroups()}catch{setStatus('Duplikate konnten nicht gesucht werden.');return}
  const folderName=id=>folders.find(f=>f.id===id)?.name||(project?.name||'Büro');
  const copies=groups.flatMap(g=>g.slice(1));
  if(!copies.length){setStatus('Keine Duplikate in diesem Projekt.');return}
  const html=`<div class="work-dupes"><p class="small">Die älteste Datei jeder Gruppe bleibt; die markierten Kopien werden endgültig gelöscht (Datei und extrahierter Text). Kopien, die bleiben sollen, abwählen.</p>
    ${groups.map(g=>`<div class="work-dupe-group"><div class="work-dupe-keep"><span>Bleibt</span><strong>${esc(g[0].name)}</strong><small>${esc(folderName(g[0].folder_id))} · ${esc(akteDate(g[0].created_at))} · ${Math.max(1,Math.round(Number(g[0].size_bytes||0)/1024))} KB</small></div>
      ${g.slice(1).map(f=>`<label class="work-dupe-copy"><input type="checkbox" data-dupe="${esc(f.id)}" checked><span><strong>${esc(f.name)}</strong><small>${esc(folderName(f.folder_id))} · ${esc(akteDate(f.created_at))}</small></span></label>`).join('')}</div>`).join('')}
    <div class="work-dupe-actions"><button type="button" class="danger" data-dupes-delete>${copies.length} Kopie${copies.length===1?'':'n'} löschen</button></div></div>`;
  window.ISABELLA_APP?.openModal?.('Duplikate in '+project.name,html);
  const modalRoot=document.getElementById('modalBody')||document;
  const button=modalRoot.querySelector('[data-dupes-delete]');if(!button)return;
  const update=()=>{const n=[...modalRoot.querySelectorAll('[data-dupe]:checked')].length;button.textContent=n?n+' Kopie'+(n===1?'':'n')+' löschen':'Nichts ausgewählt';button.disabled=!n;delete button.dataset.confirm};
  modalRoot.querySelectorAll('[data-dupe]').forEach(x=>x.onchange=update);
  button.onclick=async()=>{
    const ids=[...modalRoot.querySelectorAll('[data-dupe]:checked')].map(x=>x.dataset.dupe);if(!ids.length)return;
    // Two taps: the first only asks for confirmation.
    if(!button.dataset.confirm){button.dataset.confirm='1';button.textContent='Sicher? '+ids.length+' endgültig löschen';return}
    button.disabled=true;button.textContent='Lösche …';
    const uid=(await getSession())?.user?.id;
    const gewaehlt=copies.filter(f=>ids.includes(f.id)),rows=gewaehlt.filter(f=>String(f.storage_path||'').split('/')[0]===uid);
    if(rows.length<gewaehlt.length)setStatus('Löschen kann eine Datei nur, wer sie hochgeladen hat: '+(gewaehlt.length-rows.length)+' Kopie(n) bleiben.');
    if(!rows.length){button.disabled=false;button.textContent='Nichts gelöscht';return}
    // Zuerst der Eintrag, dann die Datei; was anderswo gebraucht wird, bleibt (office-desktop-ops.js).
    const {weg,bleibt}=await window.TBA_OFFICE_DESKTOP.loesche(sb,rows);
    window.ISABELLA_APP?.closeModal?.();await renderDesktop();
    setStatus(weg.length+' Duplikat'+(weg.length===1?'':'e')+' gelöscht.'+(bleibt.length?' Es '+(bleibt.length===1?'bleibt':'bleiben')+': '+bleibt.map(x=>'«'+x.datei.name+'»').join(', ')+'. '+bleibt[0].grund:''));
  };
}
// Der Desktop eines Projekts ist der des ganzen Projektteams (Gari, 25.11.2026: alle im Projekt sollen ihn sehen): die
// Datenbank zeigt jedem im Team alle Ordner und Dateien des Projekts, gleich wer sie abgelegt hat. Damit das sichtbar
// ist, nennt die Leiste das Team und jede Datei, wer sie abgelegt hat. Löschen kann eine Datei nur, wer sie hochgeladen
// hat (Storage); umbenennen und verschieben alle im Team.
let desktopTeam={id:undefined,namen:[],person:new Map(),dabei:null};
async function loadDesktopTeam(){
  const id=project?.id||null;
  if(desktopTeam.id===id)return desktopTeam;
  let neu={id,namen:[],person:new Map(),dabei:null};
  try{
    const [m,p,ses]=await Promise.all([id?sb.from('office_project_members').select('user_id').eq('project_id',id).limit(500):Promise.resolve({data:[]}),
      sb.from('office_members').select('user_id,display_name,role').limit(500),getSession()]);
    const ich=ses?.user?.id||'',person=new Map((p.data||[]).map(x=>[x.user_id,x.display_name||'']));
    // Wer nicht im Team ist, bekommt von der Datenbank keine Dateien: Das heißt nicht, dass es keine gibt (23.12.2026).
    neu={id,person,ich,dabei:!id||!ich||m.error?null:(m.data||[]).some(x=>x.user_id===ich),admin:(p.data||[]).find(x=>x.user_id===ich)?.role==='admin',namen:(m.data||[]).map(x=>person.get(x.user_id)).filter(Boolean).sort((a,b)=>a.localeCompare(b,'de'))};
    if((project?.id||null)===id)desktopTeam=neu;
  }catch{}
  return neu;
}
async function renderDesktop(){
  const gilt=laufFuer('desktop'),alle=BUERO()?BUERO().ordner(sb):[];
  await loadFolders(gilt);if(!gilt())return;
  // Aus dem Ordner «Anleitungen» ohne eigene Dateien wird der echte, sobald ihn jemand angelegt hat.
  if(imBuero()&&!echterOrdner()){const da=folders.find(f=>!f.parent_id&&f.name===BUERO().NAME);if(da)folderId=da.id}
  const team=await loadDesktopTeam();if(!gilt())return;
  const buero=folderId?[]:await alle;if(!gilt())return;
  const bueroKacheln=()=>BUERO()&&!folderId?BUERO().kacheln(buero,workTileIcon('folder-alle')):'',bueroBinden=()=>$$('[data-work-buero]').forEach(b=>b.onclick=()=>{fuerAlle=true;folderId=b.dataset.workBuero;void renderDesktop()});
  if(team.dabei===false&&!imBuero()){
    $('#workBody').innerHTML='<div class="work-empty work-empty-wide" role="status"><p>Die Dateien von «'+esc(project?.name||'')+'» sieht nur das Projektteam'+(team.namen.length?' ('+esc(team.namen.join(', '))+')':'')+', und Sie sind nicht dabei.</p>'+
      (team.admin?'<button type="button" class="secondary" data-work-insteam>Ins Team aufnehmen</button><p class="small">Dann sehen Sie auch die Fristen und Mitteilungen des Projekts.</p>':'<p>Die Projektleitung kann Sie unter Projekte ins Team aufnehmen.</p>')+'</div>'+(BUERO()?'<div class="work-files">'+bueroKacheln()+'</div>':'');
    bueroBinden();
    const b=$('[data-work-insteam]');if(b)b.onclick=async()=>{b.disabled=true;try{await window.TBA_PROJEKTTEAM.aufnehmen({sb,projekt:{id:project.id},ich:team.ich});desktopTeam.id=undefined;await renderDesktop()}catch(e){b.disabled=false;setStatus(e.message||String(e))}};
    return;
  }
  if(echterOrdner()&&!folders.some(f=>f.id===folderId)){folderId=null;return renderDesktop()}
  const leerer=!!folderId&&!echterOrdner(),anleitungen=imBuero()&&BUERO().istAnleitungen(folderId,folders);
  let fq=documentScope(sb.from('minds_work_files').select('id,user_id,project_id,folder_id,name,mime_type,size_bytes,source_kind,index_status,metadata,storage_path,created_at')).order('created_at',{ascending:false});
  fq=folderId?fq.eq('folder_id',folderId):fq.is('folder_id',null);
  const {data:fileRows,error:fe}=leerer?{data:[],error:null}:await fq;if(!gilt())return;if(fe)throw fe;files=fileRows||[];
  const offen=files.filter(f=>f.project_id&&f.index_status!=='indexed').map(f=>f.id),lesungen=new Map(offen.length?((await sb.from('office_datei_lesungen').select('file_id,versuche,fehler').in('file_id',offen.slice(0,100))).data||[]).map(x=>[x.file_id,x]):[]);if(!gilt())return;
  const childFolders=leerer?[]:folders.filter(x=>(x.parent_id||null)===(folderId||null)),trail=folderTrail(),body=$('#workBody');
  body.innerHTML=`<div class="work-desktop-toolbar"><div class="work-breadcrumb"><button data-work-project-root>${esc(project?.name||'Büro')}</button>${trail.map(f=>`<span>›</span><button data-work-crumb="${f.id}">${esc(f.name)}</button>`).join('')}</div><div class="work-toolbar-actions"><button data-work-dupes hidden>Duplikate</button><button data-work-new-folder>＋ Ordner</button><button data-work-upload>↑ Dateien</button></div></div>
    ${imBuero()?'<p class="small work-desktop-team" data-work-team>Für alle Projekte: Was hier liegt, sieht das ganze Büro.</p>':project?.id&&team.namen.length?`<p class="small work-desktop-team" data-work-team>Gemeinsamer Desktop des Projektteams: ${esc(team.namen.join(', '))}. Alle im Team sehen dieselben Ordner und Dateien.</p>`:''}
    ${window.TBA_OFFICE_LEITFADEN?.verfuegbar?.()?'<p class="work-desktop-leitfaden"><button type="button" data-work-leitfaden>Was darf ins TBA Office?</button></p>':''}
    <div class="work-drop-hint">Dateien, E-Mails oder ganze Ordner hierher ziehen</div>
    ${anleitungen?'<div class="wb-anleitungen" data-wb-anleitungen></div><h3 class="wb-eigene">Vom Büro dazugelegt</h3>':''}
    <div class="work-files">
      ${bueroKacheln()}
      ${folderId?`<button class="work-file work-folder work-up" data-work-up><span class="work-file-icon">${workTileIcon('back')}</span><strong>Zurück</strong><small>Ordner</small></button>`:''}
      ${childFolders.map(f=>`<button class="work-file work-folder" data-work-folder="${f.id}"><span class="work-file-icon">${workTileIcon('folder')}</span><strong>${esc(f.name)}</strong><small>Ordner</small></button>`).join('')}
      ${files.map(f=>`<button class="work-file" data-work-file="${f.id}"><span class="work-file-icon">${workTileIcon(f.source_kind==='email'?'email':f.source_kind==='image'?'image':'file',f)}</span><strong>${esc(f.name)}</strong><small>${esc(workFileTypeLabel(f))} · ${Math.max(1,Math.round(Number(f.size_bytes||0)/1024))} KB${f.project_id?` · <span data-gelesen>${esc(workKnowledgeStatus(f,lesungen.get(f.id)))}</span>`:''}</small>${team.namen.length>1&&team.person.get(f.user_id)?`<small class="work-file-von">von ${esc(team.person.get(f.user_id))}</small>`:''}</button>`).join('')}
      ${!childFolders.length&&!files.length&&(!folderId||anleitungen)?'<div class="work-empty work-empty-wide">'+(anleitungen?'Noch nichts. Eigene Anleitungen des Büros (PDF, Word) hierher ziehen.':'Dieser Desktop ist leer. Einen Ordner anlegen oder die ersten Unterlagen hierher ziehen.')+'</div>':''}
    </div>`;
  $('[data-work-upload]')?.addEventListener('click',()=>$('#workFileInput')?.click());
  $('[data-work-leitfaden]')?.addEventListener('click',()=>window.TBA_OFFICE_LEITFADEN?.oeffnen());
  $('[data-work-new-folder]')?.addEventListener('click',()=>void newFolder());
  $('[data-work-project-root]')?.addEventListener('click',()=>{folderId=null;void renderDesktop()});
  $$('[data-work-crumb]').forEach(b=>b.onclick=()=>{folderId=b.dataset.workCrumb;void renderDesktop()});
  $$('[data-work-folder]').forEach(b=>b.onclick=()=>{fuerAlle=imBuero();folderId=b.dataset.workFolder;void renderDesktop()});
  bueroBinden();if(anleitungen)void BUERO().zeigeAnleitungen($('[data-wb-anleitungen]'));
  $('[data-work-up]')?.addEventListener('click',()=>{folderId=folders.find(x=>x.id===folderId)?.parent_id||null;void renderDesktop()});
  $$('[data-work-file]').forEach(b=>b.onclick=()=>void openFile(b.dataset.workFile));
  await window.TBA_OFFICE_DESKTOP?.enhance({sb,folders,files,refresh:renderDesktop,projectName:imBuero()?'Für alle Projekte':project?.name||'Büro',buero,fuerAlle:imBuero(),skizziere:!imBuero()&&project?.id?id=>oeffneSkizzen({datei:id}):null});
  const dupesButton=$('[data-work-dupes]');
  if(dupesButton){dupesButton.onclick=()=>void duplicatesPanel();
    loadDuplicateGroups().then(groups=>{const n=groups.reduce((a,g)=>a+g.length-1,0);if(n&&document.body.contains(dupesButton)){dupesButton.hidden=false;dupesButton.textContent='Duplikate · '+n}}).catch(()=>{})}
}
async function newFolder(){
  const r=await BUERO().neuerOrdner({fragtAlle:!!project?.id&&!folderId,projekt:project?.name||''});if(!r)return;
  const id=r.alle?null:desktopId(),oben=r.alle||!folderId;if(!id&&oben&&r.name===BUERO().NAME){setStatus('Den Ordner «'+r.name+'» gibt es schon.');return}
  setStatus('Lege Ordner an …');
  try{const parent_id=oben?null:await zielOrdner(folderId);const {error}=await sb.from('minds_work_folders').insert({project_id:id,parent_id,name:r.name});if(error)throw error;setStatus('');await renderDesktop()}
  catch(e){setStatus(e?.code==='23505'?'Den Ordner «'+r.name+'» gibt es hier schon.':'Der Ordner konnte nicht angelegt werden.')}
}
// Der erste, der in «Anleitungen» etwas ablegt, legt den Ordner an.
const zielOrdner=async id=>id&&id===BUERO()?.OHNE?window.TBA_OFFICE_DESKTOP.ordnerFuer(sb,null,null,[BUERO().NAME]):id;
// Solange etwas hochlädt, fragt der Browser vor dem Schließen.
let laedtHoch=0;window.addEventListener('beforeunload',e=>{if(laedtHoch)e.preventDefault()});
const GROESSTE=50*1024*1024,hier=()=>imBuero()?{id:null,key:'office',name:'Für alle Projekte',ordner:folderId}:{id:project?.id||null,key:project?.client_key||'office',name:project?.name||'Büro',ordner:folderId};
/* list: Dateien oder {file,pfad:[Ordner,…]} (ein hineingezogener Ordner bringt seine Unterordner mit). Ziel ist, wo sie abgelegt wurden, auch
   wenn jemand derweil in einen anderen Ordner oder ein anderes Projekt geht (Durchsicht, 23.12.2026: Der Rest lag sonst im falschen). */
async function uploadFiles(list,ziel=hier()){
  if(projectKey!==OFFICE_ROOT&&!project&&!ziel.id)return;
  if(desktopTeam.id===ziel.id&&desktopTeam.dabei===false){setStatus('Nicht hochgeladen: Dateien ablegen kann nur das Projektteam.');return}
  if(ziel.ordner===BUERO()?.OHNE)try{ziel={...ziel,ordner:await zielOrdner(ziel.ordner)}}catch{setStatus('Nicht hochgeladen. Bitte noch einmal versuchen.');return}
  laedtHoch++;try{await uploadDorthin([...(list||[])].map(x=>x&&'file' in x?x:{file:x,pfad:[]}),ziel)}finally{laedtHoch--}
}
async function uploadDorthin(was,ziel){
  const session=await getSession();if(!session)return;const alle=was.filter(x=>x.file),unlesbar=was.filter(x=>!x.file).map(x=>x.name);
  const dort=()=>desktopId()===ziel.id,dateien=n=>n+' Datei'+(n===1?'':'en'),nenne=l=>l.slice(0,6).join(', ')+(l.length>6?' und '+(l.length-6)+' weitere':''),failed=[],zuGross=[],hinweise=new Set(),ordner=new Map(),da=new Map();let succeeded=0,schon=0,i=0;
  setStatus('Lade '+dateien(alle.length)+' hoch …');
  // Wer dasselbe noch einmal hineinzieht, ergänzt nur, was fehlt: gleicher Name, gleiche Größe, gleicher Stand im selben Ordner.
  const kennung=(name,groesse,stand)=>name+'|'+groesse+'|'+(stand||''),liegtIn=o=>{if(!da.has(o))da.set(o,(async()=>{let q=sb.from('minds_work_files').select('name,size_bytes,metadata');q=ziel.id?q.eq('project_id',ziel.id):q.is('project_id',null);const {data}=await (o?q.eq('folder_id',o):q.is('folder_id',null));return new Set((data||[]).map(f=>kennung(f.name,f.size_bytes,f.metadata?.last_modified)))})());return da.get(o)};
  const eine=async({file:original,pfad})=>{
    // HEIC → JPEG, IFC → Modellauszug, Hinweis bei DWG/PLN (datei-vorbereitung.js aus Window, 05.12.2026).
    const prep=await Promise.resolve(globalThis.MINDS_DATEI_VORBEREITUNG?.vorbereiten(original,{status:setStatus})).catch(()=>null)||{file:original,metadata:{}};
    const file=prep.file||original;if(file.size>GROESSTE){zuGross.push(file.name);return}
    let path='',stored=false;
    try{
      const o=pfad.length?await window.TBA_OFFICE_DESKTOP.ordnerFuer(sb,ziel.id,ziel.ordner,pfad,ordner):ziel.ordner;
      if((await liegtIn(o)).has(kennung(file.name,file.size,file.lastModified))){schon++;return}
      path=`${session.user.id}/${ziel.key}/${o||'root'}/${Date.now()}-${Math.random().toString(36).slice(2,8)}-${safeName(file.name)}`;
      const {error:ue}=await sb.storage.from('minds-work').upload(path,file,{contentType:file.type||'application/octet-stream',upsert:false});
      if(ue)throw ue;
      stored=true;
      const {error:ie}=await sb.from('minds_work_files').insert({project_id:ziel.id,folder_id:o,name:file.name,mime_type:file.type||'application/octet-stream',size_bytes:file.size,storage_path:path,source_kind:sourceKind(file),metadata:{last_modified:file.lastModified||null,...(prep.metadata||{})}});
      if(ie)throw ie;
      if(prep.hinweis)hinweise.add(prep.hinweis);succeeded++;
    }catch(e){
      console.warn('Upload',file.name,e);failed.push(file.name);
      if(stored)try{await sb.storage.from('minds-work').remove([path])}catch{}
    }
  };
  // Drei auf einmal: ein ganzer Ordner dauert sonst sehr lange. Die Ordner entstehen vorher, einer nach dem anderen.
  for(const w of new Map(alle.filter(x=>x.pfad.length).map(x=>[x.pfad.join('/'),x.pfad])).values())await window.TBA_OFFICE_DESKTOP.ordnerFuer(sb,ziel.id,ziel.ordner,w,ordner).catch(()=>{});
  const reihe=async()=>{while(i<alle.length){const x=alle[i++];if(alle.length>1)setStatus('Lade '+i+' von '+alle.length+' hoch: '+x.file.name);await eine(x)}};
  await Promise.all([reihe(),reihe(),reihe()]);
  if(succeeded)window.TBA_DATEI_LESEN?.gleich();
  if(dort()&&view==='desktop')try{await renderDesktop()}catch(e){setStatus('Der Upload ist fertig, aber der Desktop konnte nicht aktualisiert werden. Bitte neu laden.');return}
  setStatus([succeeded||!schon&&!zuGross.length&&!unlesbar.length||failed.length?dateien(succeeded)+' auf dem Desktop gespeichert'+(dort()?'':': '+ziel.name)+'.':'',schon?dateien(schon)+(schon===1?' war':' waren')+' schon da.':'',
    failed.length?'Nicht gespeichert: '+nenne(failed)+'. Bitte noch einmal hochladen.':'',zuGross.length?'Größer als 50 MB, das geht noch nicht: '+nenne(zuGross)+'.':'',unlesbar.length?'Nicht zu lesen: '+nenne(unlesbar)+'.':'',...hinweise].filter(Boolean).join(' '));
}
async function openFile(id){const f=files.find(x=>x.id===id);if(!f)return;const {data,error}=await sb.storage.from('minds-work').createSignedUrl(f.storage_path,900);if(error||!data?.signedUrl){setStatus('Die Datei konnte nicht geöffnet werden.');return}window.open(data.signedUrl,'_blank','noopener')}
async function loadPlanner(gilt=()=>true){
  const pid=project.id;
  let {data:b,error:be}=await sb.from('minds_work_buckets').select('id,name,description,terminplan_ref,sort_order,archived').eq('project_id',pid).eq('archived',false).order('sort_order').order('id');if(be)throw be;
  if(!b?.length){
    // Defaults are only seeded for brand-new projects. Archiving the last Bucket must not recreate them.
    const existing=await sb.from('minds_work_buckets').select('id').eq('project_id',pid).limit(1);
    if(existing.error)throw existing.error;
    if(!existing.data?.length){
      const rows=DEFAULT_BUCKETS.map((name,i)=>({project_id:pid,name,sort_order:i*10}));
      const ins=await sb.from('minds_work_buckets').insert(rows).select('id,name,description,terminplan_ref,sort_order,archived');
      if(ins.error)throw ins.error;
      b=ins.data||[];
    }
  }
  const {data:t,error:te}=await sb.from('isabella_tasks').select('id,client_key,title,due_date,completed_at,notes,work_bucket_id,work_status,priority,start_date,assignee,labels,checklist,attachments,links,sort_order,work_sort_order,assignee_person_id,user_id,metadata').eq('project_id',pid).is('archived_at',null).order('work_sort_order',{ascending:true,nullsFirst:false}).order('sort_order').order('id');if(te)throw te;const karten=t||[];
  if(karten.length){
  const teamIdsFor=(links,primary)=>{
    const ids=[...new Set([...links].filter(x=>x.person_id)
      .sort((a,b)=>String(a.created_at||'').localeCompare(String(b.created_at||''))||
        String(a.person_id).localeCompare(String(b.person_id)))
      .map(x=>x.person_id))];
    if(primary&&ids.includes(primary)){
      ids.splice(ids.indexOf(primary),1);ids.unshift(primary);
    }
    return ids;
  };
    const {data:links,error:ae}=await sb.from('minds_work_task_assignees')
      .select('task_id,person_id,created_at').in('task_id',karten.map(t=>t.id));
    if(ae)throw ae;
    for(const task of karten){
      const ids=teamIdsFor((links||[]).filter(l=>l.task_id===task.id),task.assignee_person_id);
      task.assignee_person_ids=ids.length?ids:(task.assignee_person_id?[task.assignee_person_id]:[]);
    }
  }
  if(gilt()){buckets=b||[];tasks=karten}
}
function localIso(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function taskMeta(t){
  const parts=[];if(t.priority&&t.priority!=='normal')parts.push(t.priority==='urgent'?'Dringend':t.priority==='important'?'Wichtig':'Niedrig');
  const ids=t.assignee_person_ids||[],name=ids.length?ids.map(id=>team.find(p=>p.id===id)?.name||'Verantwortlich').join(', '):t.assignee;
  if(name)parts.push(name);
  return parts.join(' · ')
}
function taskChecklist(t){return Array.isArray(t.checklist)?t.checklist:[]}
function taskAttachments(t){return Array.isArray(t.attachments)?t.attachments:[]}

const WORK_ICON={
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/>',
 checklist:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m7 9 2 2 3-3M14 10h3M7 16h10"/>',
 attachment:'<path d="m20.8 11.6-8.9 8.8a5.2 5.2 0 0 1-7.4-7.4l9.3-9.2a3.5 3.5 0 0 1 5 5L9.5 18a1.8 1.8 0 0 1-2.6-2.6l8.2-8.2"/>',
 pencil:'<path d="m16 5 3 3M4 20l4.3-1 11-11a2.1 2.1 0 0 0-3-3l-11 11L4 20Z"/>',
 trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V4h6v3"/>',
 left:'<path d="M20 12H4m7-7-7 7 7 7"/>',
 right:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.5"/>'
};
function workIcon(name){
 return '<svg class="work-ui-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(WORK_ICON[name]||'')+'</svg>'
}
function workAvatarInitials(name){
 return String(name||'').split(/[\s,]+/).filter(Boolean).slice(0,2).map(s=>s[0]?.toLocaleUpperCase('de-DE')).join('')||'–'
}
// Terminplan und Kostenberechnung als Reiter (Gari, 24.11.2026): Die Werkzeugseite läuft in einem Rahmen neben dem
// Board und bleibt beim Wechsel der Reiter offen; Work schaltet nur um, was sichtbar ist. Je Projekt und Werkzeug merkt
// sich Work die zuletzt gewählte Fassung (z. B. LPH 3 oder LPH 5). Bevor ein Rahmen schließt oder eine andere Fassung
// lädt, speichert die Seite, was noch aussteht (TBA_OFFICE_TOOL in terminplan.html und kostenberechnung.js).
// Mustermappe, Produkte und Hersteller (Gari, 25.11.2026): die Mappen des Projekts wie die Fassungen eines Terminplans
// (eine je Themenpaket, eine weitere über «Neue Mustermappe» neben der Wahl); Produkte und Hersteller sind je Projekt
// eine Seite, gefiltert auf das Projekt (?projekt=): was dafür ausgewählt ist und die Firmen dazu.
// Controlling (Gari, 25.11.2026): das Projektblatt (Honorar, Stände, Zahlungen) als eine Seite je Projekt.
const WORK_TOOLS={
 terminplan:{table:'office_terminplan_instances',page:'../terminplan.html',name:'Terminplan',
  none:'Für dieses Projekt gibt es noch keinen Terminplan.',create:'Terminplan anlegen'},
 // «Braucht Sie» öffnet sie gleich beim Vergleich mit dem abgegebenen Stand (kostenZiel, einmal).
 kosten:{table:'office_kosten_instances',page:'../kostenberechnung.html',name:'Kostenberechnung',
  src:(pid,target,neu)=>{const z=neu?'':kostenZiel;kostenZiel='';return '../kostenberechnung.html'+(neu?'?neu=':'?id=')+encodeURIComponent(target)+(z?'#tab=vergleich&seit='+z:'')},
  none:'Für dieses Projekt gibt es noch keine Kostenberechnung.',create:'Kostenberechnung anlegen'},
 // Kostenvergleich (Gari, 30.11.2026): je Vergabeeinheit einer (etwa Holzbau, Fenster), gewählt über ihren Titel.
 kostenvergleich:{table:'office_kostenvergleiche',page:'../kostenvergleich.html',name:'Kostenvergleich',load:loadKostenvergleiche,
  none:'Für dieses Projekt gibt es noch keinen Kostenvergleich.',create:'Kostenvergleich anlegen',add:'Neuer Kostenvergleich'},
 // Vergabe (Gari, 20.12.2026: «hazlo como propones»): je Vergabeeinheit eine Vergabe mit LV, Angeboten, Preisspiegel und
 // Abschluss (lv.html, im Rahmen wie der Kostenvergleich), gewählt über ihren Titel; «Neue Vergabe» legt sie leer, aus
 // einem Muster-LV oder aus einer GAEB-Datei an.
 vergabe:{table:'office_vergaben',page:'../lv.html',name:'Vergabe',load:loadVergaben,
  none:'Für dieses Projekt gibt es noch keine Vergabe.',create:'Vergabe anlegen',add:'Neue Vergabe'},
 controlling:{page:'../controlling.html',name:'Controlling',single:true,
  src:pid=>'../controlling.html?projekt='+encodeURIComponent(pid)},
 // Pages (Gari, 17.12.2026: «Pensé que podía entrar directo desde office … sin salir de office»): der Reiter zeigt die
 // Seite des Projekts selbst (pages/?im=office), mit der Anmeldung des Office: Ansicht, Bearbeiten und Zugänge dort.
 // Ändern darf die Projektleitung oder ein Admin, das Team sieht die Seite. Das frühere Werkzeug projekt-hub.html
 // (Inhalte im Projekt von Pages) bleibt nur noch für Bernried-alt erreichbar.
 hub:{page:'../pages/',name:'Pages',single:true,
  // Aus «Braucht Sie» und der Klärungsliste gleich bei den Fragen der Bauherrschaft (pagesZiel, einmal).
  src:pid=>{const z=pagesZiel;pagesZiel=null;return '../pages/?projekt='+encodeURIComponent(pid)+'&im=office'+(/^[a-z]{3,20}$/.test(z||'')?'#'+z:'')}},
 // Leitidee und Notizbuch (Edgar Martínez, 22.12.2026): eine Seite je Projekt, gleich nach dem Panorama. Aus «Braucht Sie»
 // öffnet sie mit dem Blatt «Ist sie noch da?» (leitideeZiel, einmal).
 leitidee:{page:'../leitidee.html',name:'Leitidee',single:true,
  src:pid=>{const p={projekt:pid};if(leitideeZiel){p.pruefen='1';for(const k of ['plan','vorgang'])if(/^[\w-]{1,60}$/.test(leitideeZiel[k]||''))p[k]=leitideeZiel[k];leitideeZiel=null}return '../leitidee.html?'+new URLSearchParams(p)}},
 // Skizzenbuch (Edgar Martínez, 23.12.2026): alle Skizzen des Projekts, eine Seite je Projekt. Aus dem Desktop öffnet es gleich mit einer
 // Datei als Unterlage, aus der Leitidee mit einer Skizze (skizzenZiel, einmal). Zum Zeichnen nimmt die Seite sich das ganze Fenster.
 skizzen:{page:'../skizzenbuch.html',name:'Skizzenbuch',single:true,
  src:pid=>{const p={projekt:pid};for(const k of ['datei','skizze','lageplan'])if(/^[0-9a-f-]{36}$/i.test(skizzenZiel?.[k]||''))p[k]=skizzenZiel[k];if(/^[a-z0-9]{4,40}$/i.test(skizzenZiel?.marke||''))p.marke=skizzenZiel.marke;if(/^[\w .·\/-]{2,80}$/.test(skizzenZiel?.plan||''))p.plan=skizzenZiel.plan;skizzenZiel=null;return '../skizzenbuch.html?'+new URLSearchParams(p)}},
 // Machbarkeit (Edgar Martínez, 22.12.2026: «que todo lo hagamos nosotros»): eine Seite je Projekt mit ihren Studien.
 machbarkeit:{page:'../machbarkeit.html',name:'Machbarkeit',single:true,
  src:pid=>'../machbarkeit.html?projekt='+encodeURIComponent(pid)},
 // Listen (Gari, 27.11.2026: «listen»): Klärungsliste, Entscheidungsliste, Vorlagen und Abläufe des Projekts, eine Seite
 // je Projekt wie das Controlling; das Muster bleibt unter Werkzeuge. Ein Ablauf aus dem Panorama öffnet hier mit seinem
 // Dialog (listenAblauf, einmal).
 listen:{page:'../projektdokumente.html',name:'Listen',single:true,
  src:pid=>{const p={projekt:pid};if(listenAblauf){p.ablauf=listenAblauf;listenAblauf=null}
   else if(listenZiel&&/^[a-z]{3,30}$/.test(listenZiel.liste)){p.liste=listenZiel.liste;if(/^[0-9a-f-]{36}$/i.test(listenZiel.zeile||''))p.zeile=listenZiel.zeile}
   listenZiel=null;return '../projektdokumente.html?'+new URLSearchParams(p)}},
 // Austausch (Edgar Martínez, 22.12.2026: «Entregar, recibir, reunirse»): was das Büro verlässt und was ankommt, eine Seite je Projekt. Aus
 // «Braucht Sie», den Listen und Pages öffnet sie gleich bei der gemeinten Ausgabe (austauschZiel, einmal).
 austausch:{page:'../austausch.html',name:'Austausch',single:true,
  src:pid=>{const p={projekt:pid};for(const k of ['ausgabe','eingang','gespraech','zeile','vorgang','dateien'])if(/^[\w-]{1,60}$/.test(austauschZiel?.[k]||''))p[k]=austauschZiel[k];if(p.dateien&&austauschZiel.titel)p.titel=String(austauschZiel.titel).slice(0,200);austauschZiel=null;return '../austausch.html?'+new URLSearchParams(p)}},
 mustermappe:{page:'../projektdokumente.html',name:'Mustermappe',idParam:'vorlage',load:loadMustermappen,
  none:'Für dieses Projekt gibt es noch keine Mustermappe.',create:'Mustermappe anlegen',add:'Neue Mustermappe',
  src:(pid,id,neu)=>'../projektdokumente.html?'+new URLSearchParams(neu?{projekt:pid,werkzeug:'mustermappe',neu:'1'}:{projekt:pid,vorlage:id})},
 produkte:{page:'../produktbibliothek.html',name:'Produkte',single:true,
  src:pid=>'../produktbibliothek.html?projekt='+encodeURIComponent(pid)},
 hersteller:{page:'../herstellerkatalog.html',name:'Hersteller',single:true,
  src:pid=>'../herstellerkatalog.html?projekt='+encodeURIComponent(pid)}
};
// Die Mappen eines Projekts: Zeilen der Entscheidungsvorlagen mit form «mustermappe», in der Reihenfolge des Anlegens.
async function loadMustermappen(pid){
 const docs=await sb.from('office_projektdokumente').select('id').eq('project_id',pid).eq('art','entscheidungsvorlagen');
 if(docs.error)return {data:null,error:docs.error};
 const ids=(docs.data||[]).map(d=>d.id);
 if(!ids.length)return {data:[],error:null};
 const {data,error}=await sb.from('office_projektdokument_zeilen')
  .select('id,nr,updated_at,server_revision,themenpaket:daten->>themenpaket,titel:daten->>titel')
  .in('dokument_id',ids).eq('daten->>form','mustermappe').order('nr');
 if(error)return {data:null,error};
 return {data:(data||[]).map(r=>({id:r.id,phase:r.themenpaket||r.titel||'Mustermappe',updated_at:r.updated_at,server_revision:r.server_revision})),error:null};
}
// Die Kostenvergleiche eines Projekts, benannt nach ihrem Titel (die Wahl zeigt ihn wie die Phase eines Terminplans).
async function loadKostenvergleiche(pid){
 const {data,error}=await sb.from('office_kostenvergleiche').select('id,titel,updated_at,server_revision')
  .eq('project_id',pid).eq('is_archived',false).order('updated_at',{ascending:false});
 if(error)return {data:null,error};
 return {data:(data||[]).map(r=>({id:r.id,phase:r.titel||'Kostenvergleich',updated_at:r.updated_at,server_revision:r.server_revision})),error:null};
}
// Die Vergaben eines Projekts, mit der Vergabeeinheit vor dem Titel (VE 05 · Fenster).
async function loadVergaben(pid){
 const {data,error}=await sb.from('office_vergaben').select('id,titel,ve,updated_at,server_revision')
  .eq('project_id',pid).eq('is_archived',false).order('updated_at',{ascending:false});
 if(error)return {data:null,error};
 return {data:(data||[]).map(r=>({id:r.id,phase:(r.ve?'VE '+r.ve+' · ':'')+(r.titel||'Vergabe'),updated_at:r.updated_at,server_revision:r.server_revision})),error:null};
}
let listenAblauf=null,listenZiel=null,leitideeZiel=null,austauschZiel=null,pagesZiel=null,skizzenZiel=null,kostenZiel='';
const WORK_TOOL_PICK_KEY='tba-office-work-tool-v1';
// Abschnitte je Projekt (Gari, 25.11.2026): Terminplan, Kostenberechnung, Mustermappe, Produkte und Hersteller braucht
// nicht jedes Projekt (eine Machbarkeitsstudie etwa keinen davon). Das Projekt nimmt sie über «+» am Ende der Reiter
// auf, wie Reiter in Teams oder Werkzeuge je Projekt in Basecamp; die Wahl gilt für das ganze Team
// (office_project_abschnitte). Ausblenden löscht nichts: die Daten bleiben, «+» holt den Abschnitt zurück. Immer da:
// Panorama, Desktop, Planner, Controlling, Threads. Fehlt die Tabelle (oder antwortet sie nicht), steht alles da wie bisher.
const OPTIONALE_ABSCHNITTE=[
 ['machbarkeit','Machbarkeit','Was auf das Grundstück passt: Baurecht, Varianten, Blätter.'],
 ['terminplan','Terminplan','Termine und Phasen des Projekts als Gantt.'],
 ['kosten','Kostenberechnung','Kosten nach DIN 276 mit Mengen und Kennwerten.'],
 ['kostenvergleich','Kostenvergleich','Angebote der Bieter je Teilleistung, mit der Kostenberechnung live.'],
 ['vergabe','Vergabe','LV, Angebote und Preisspiegel je Vergabeeinheit, bis zum Auftrag.'],
 ['mustermappe','Mustermappe','Bemusterung je Themenpaket, für den Bemusterungstermin.'],
 ['produkte','Produkte','Was aus der Produktbibliothek für das Projekt ausgewählt ist.'],
 ['hersteller','Hersteller','Firmen mit Kontakt im Projekt.']
];
const OPTIONAL=new Set(OPTIONALE_ABSCHNITTE.map(a=>a[0]));
const abschnitte=new Map();
async function ladeAbschnitte(pid){
 if(!pid)return;
 let an=new Set(OPTIONAL);
 try{const {data,error}=await sb.from('office_project_abschnitte').select('abschnitt').eq('project_id',pid);
  if(!error)an=new Set((data||[]).map(r=>r.abschnitt))}catch{}
 abschnitte.set(String(pid),an);
}
function abschnittAn(v){
 if(!OPTIONAL.has(v))return true;
 const an=abschnitte.get(String(project?.id));
 return !an||an.has(v);
}
async function abschnittAendern(kind,an){
 const pid=project?.id;if(!pid||!OPTIONAL.has(kind))return false;
 const session=await getSession();
 const {error}=an?await sb.from('office_project_abschnitte').insert({project_id:pid,abschnitt:kind,created_by:session?.user?.id})
  :await sb.from('office_project_abschnitte').delete().eq('project_id',pid).eq('abschnitt',kind);
 // Schon da (gleichzeitig von jemand anderem hinzugefügt) zählt als Erfolg.
 if(error&&!(an&&error.code==='23505')){
  setStatus(error.code==='42501'||/row-level security/i.test(error.message||'')?'Abschnitte ändert das Projektteam.':'Abschnitt nicht geändert: '+(error.message||error));
  return false;
 }
 const set=abschnitte.get(String(pid))||new Set();if(an)set.add(kind);else set.delete(kind);abschnitte.set(String(pid),set);
 return true;
}
function zeigeAbschnitte(){
 const plus=$('[data-work-abschnitte]');
 $$('[data-work-view]').forEach(b=>{if(OPTIONAL.has(b.dataset.workView)&&!abschnittAn(b.dataset.workView))b.hidden=true});
 if(plus)plus.hidden=projectKey===OFFICE_ROOT||!project?.id||isMusterPlanner();
}
function schliesseAbschnittMenu(){
 const m=$('#workAbschnitteMenu');if(m)m.remove();
 $('[data-work-abschnitte]')?.setAttribute('aria-expanded','false');
 document.removeEventListener('pointerdown',menuAussen,true);document.removeEventListener('keydown',menuTaste,true);
 window.removeEventListener('resize',schliesseAbschnittMenu);
}
function menuAussen(e){if(!e.target.closest?.('#workAbschnitteMenu,[data-work-abschnitte],[data-lens-plus]'))schliesseAbschnittMenu()}
function menuTaste(e){if(e.key==='Escape'){schliesseAbschnittMenu();$('[data-work-abschnitte]')?.focus()}}
function oeffneAbschnittMenu(knopf){
 if($('#workAbschnitteMenu')){schliesseAbschnittMenu();return}
 const menu=document.createElement('div');
 menu.id='workAbschnitteMenu';menu.className='work-abschnitte-menu';menu.setAttribute('role','dialog');menu.setAttribute('aria-label','Abschnitte des Projekts');
 menu.innerHTML='<p class="work-abschnitte-kopf">Abschnitte für <strong>'+esc(project?.name||'das Projekt')+'</strong></p>'+
  OPTIONALE_ABSCHNITTE.map(([k,name,text])=>{const an=abschnittAn(k);
   return '<div class="work-abschnitt'+(an?' is-an':'')+'"><div><strong>'+esc(name)+'</strong><small>'+esc(text)+'</small></div>'+
    (an?'<button type="button" class="work-abschnitt-aus" data-abschnitt-aus="'+k+'">Ausblenden</button>'
      :'<button type="button" class="work-abschnitt-an" data-abschnitt-an="'+k+'">Hinzufügen</button>')+'</div>'}).join('')+
  '<p class="work-abschnitte-fuss">Gilt für das ganze Projektteam. Ausblenden löscht nichts.</p>';
 document.body.append(menu);
 const r=knopf.getBoundingClientRect(),breite=Math.min(340,window.innerWidth-16);
 menu.style.width=breite+'px';
 // Aus der Seitenleiste (B2) öffnet das Menü rechts neben dem Knopf, sonst unter dem «+» der Reiter.
 if(knopf.closest('#desktopLenses')){
  menu.style.left=Math.min(r.right+8,window.innerWidth-breite-8)+'px';
  menu.style.top=Math.max(8,Math.min(r.top,window.innerHeight-menu.offsetHeight-8))+'px';
 }else{
  menu.style.left=Math.max(8,Math.min(r.right-breite,window.innerWidth-breite-8))+'px';
  menu.style.top=(r.bottom+6)+'px';
 }
 knopf.setAttribute('aria-expanded','true');
 menu.addEventListener('click',async e=>{
  const an=e.target.closest('[data-abschnitt-an]'),aus=e.target.closest('[data-abschnitt-aus]');
  if(!an&&!aus)return;
  const kind=(an||aus).dataset.abschnittAn||(an||aus).dataset.abschnittAus;
  (an||aus).disabled=true;
  const ok=await abschnittAendern(kind,!!an);
  schliesseAbschnittMenu();
  if(!ok)return;
  if(an){view=kind;localStorage.setItem('minds-work-view',view)}
  else if(view===kind){view='overview';localStorage.setItem('minds-work-view',view)}
  void render();
 });
 // Gleich anmelden: der Klick, der das Menü öffnet, hat sein pointerdown schon hinter sich.
 document.addEventListener('pointerdown',menuAussen,true);document.addEventListener('keydown',menuTaste,true);window.addEventListener('resize',schliesseAbschnittMenu);
 menu.querySelector('button')?.focus();
}
// Die Seitenleiste (work-lens.js) öffnet dasselbe Menü an ihrem eigenen «+».
window.TBA_WORK_ABSCHNITTE={oeffnen:knopf=>oeffneAbschnittMenu(knopf)};
// Musterabgleich (05.12.2026): übernimmt die Projektleitung im Chat neue Fassungen aus der Aufgabenbibliothek, lädt das
// offene Board dieses Projekts neu. Sonst zeigte eine danach geöffnete Karte noch die alten Texte und schriebe sie beim
// Speichern zurück.
window.addEventListener('office:karten-geaendert',e=>{
  if(view==='planner'&&project?.id&&!isMusterPlanner()&&String(e?.detail?.project_id||'')===String(project.id))void render();
});
function isToolView(v){return Object.prototype.hasOwnProperty.call(WORK_TOOLS,v)}
function toolPick(projectId,kind){
 try{return JSON.parse(localStorage.getItem(WORK_TOOL_PICK_KEY)||'{}')[projectId]?.[kind]||null}catch{return null}
}
function rememberToolPick(projectId,kind,id){
 try{const all=JSON.parse(localStorage.getItem(WORK_TOOL_PICK_KEY)||'{}');all[projectId]={...(all[projectId]||{}),[kind]:id};
  localStorage.setItem(WORK_TOOL_PICK_KEY,JSON.stringify(all))}catch{}
}
function paintSurface(){
 const tool=isToolView(view)&&!!project?.id&&projectKey!==OFFICE_ROOT&&!isMusterPlanner();
 const body=$('#workBody'),host=$('#workToolHost');
 if(body)body.hidden=tool;
 if(!host)return;
 host.hidden=!tool;
 host.querySelectorAll('[data-work-tool-pane]').forEach(p=>{
  p.hidden=!tool||p.dataset.workToolPane!==view||p.dataset.workToolProject!==String(project?.id)||!!p.dataset.retiring});
}
function toolFrameApi(frame){try{return frame?.contentWindow?.TBA_OFFICE_TOOL||null}catch{return null}}
async function flushToolFrame(frame){
 const api=toolFrameApi(frame);
 try{if(api?.pending?.())await Promise.race([api.flush(),new Promise(r=>setTimeout(r,6000))])}catch{}
}
// Liest die Seite gerade Dateien, oder geht etwas hinaus (arbeitet, austausch.js), bringt sie das verborgen zu Ende: höchstens fünf Minuten.
const toolFrameArbeitet=frame=>{try{return !!toolFrameApi(frame)?.arbeitet?.()}catch{return false}};
async function toolFrameZuEnde(frame){
 await flushToolFrame(frame);if(!toolFrameArbeitet(frame))return;
 try{await Promise.race([toolFrameApi(frame).zuEnde(),new Promise(r=>setTimeout(r,300000))])}catch{}
 await flushToolFrame(frame);
}
// Ein anderes Projekt: Die Rahmen des alten speichern zuerst, dann schließen sie. Wer zurückkommt, solange einer noch arbeitet, bekommt ihn wieder.
function retireToolPanes(keepProjectId=null){
 $$('#workToolHost [data-work-tool-pane]').forEach(pane=>{
  if(pane.dataset.retiring||(keepProjectId!==null&&pane.dataset.workToolProject===String(keepProjectId)))return;
  pane.dataset.retiring='1';pane.hidden=true;
  void toolFrameZuEnde(pane.querySelector('iframe')).finally(()=>{if(pane.dataset.retiring)pane.remove()});
 });
}
// Leitidee und Austausch bleiben im Reiter, wo man in ihnen war; mit einem Ziel öffnen sie neu. Wo noch etwas läuft, geht die Seite selbst dorthin.
function reiterNeu(kind){
 $$('#workToolHost [data-work-tool-pane="'+kind+'"]').forEach(p=>{if(p.dataset.workToolProject===String(project?.id)){const f=p.querySelector('iframe');if(kind==='austausch'&&toolFrameArbeitet(f)&&toolFrameApi(f).ziel){void toolFrameApi(f).ziel(austauschZiel);austauschZiel=null;return}void flushToolFrame(f).finally(()=>{f?.remove();if(view===kind)void renderTool(kind)})}});
}
function oeffneLeitidee(ziel=null){if(ziel){leitideeZiel=ziel;reiterNeu('leitidee')}void openToolTab('leitidee')}
function oeffneAustausch(ziel=null){if(ziel){austauschZiel=ziel;reiterNeu('austausch')}void openToolTab('austausch')}
function oeffneSkizzen(ziel=null){if(ziel){skizzenZiel=ziel;reiterNeu('skizzen')}void openToolTab('skizzen')}
function oeffnePages(ziel=null){if(ziel){pagesZiel=ziel;reiterNeu('hub')}void openToolTab('hub')}
async function openToolTab(kind,id=null){
 if(!isToolView(kind)||!project?.id)return;
 // Ein Link (Panorama, «Neuer Terminplan») auf einen ausgeblendeten Abschnitt nimmt ihn für das Projekt auf.
 if(!abschnittAn(kind)&&!await abschnittAendern(kind,true))return;
 if(id)rememberToolPick(String(project.id),kind,id);
 view=kind;localStorage.setItem('minds-work-view',view);paintChrome();void render();
}
function toolChip(kind,r,rows,pick){
 // Der Plan der Phase LPH 8 heißt «Bauzeitenplan», im Entwurf mit Hinweis (08.12.2026).
 const phase=kind==='terminplan'&&(r.phase==='LPH8'||r.phase==='LPH6')?(r.phase==='LPH8'?'Bauzeitenplan':'Vergabeterminplan')+(r.state?.project?.entwurf?' · Entwurf':''):kind==='terminplan'&&r.phase==='LPH2'?'LPH 1 und 2':String(r.phase||'').replace(/^LPH\s*/,'LPH ')||WORK_TOOLS[kind].name;
 const twin=rows.filter(x=>x.phase===r.phase).length>1;
 const stand=String(r.updated_at||'').slice(0,10).split('-').reverse().join('.');
 return '<button type="button" role="tab" data-work-tool-pick="'+esc(r.id)+'" aria-selected="'+(r.id===pick)+'">'+esc(phase)+
  (twin?' <small>Stand '+esc(stand)+'</small>':'')+'</button>';
}
function showToolFrame(pane,kind,target,neu=false){
 const tool=WORK_TOOLS[kind],stage=pane.querySelector('.work-tool-stage');
 let frame=stage.querySelector('iframe');
 if(!frame){
  stage.innerHTML='';
  frame=document.createElement('iframe');
  frame.className='work-tool-frame';
  frame.title=tool.name+(project?.name?' · '+project.name:'');
  // Präsentieren (Mustermappe) darf den ganzen Bildschirm nehmen.
  frame.allow='fullscreen';
  frame.addEventListener('load',()=>toolFrameLoaded(pane,kind,frame));
  stage.append(frame);
 }
 pane.dataset.creating=neu?'1':'';
 frame.dataset.toolId=neu||tool.single?'':target;
 frame.src=tool.src?tool.src(pane.dataset.workToolProject,target,neu):tool.page+(neu?'?neu=':'?id=')+encodeURIComponent(target);
}
// Die Seite hat selbst eine Fassung geöffnet (nach dem Anlegen): Work übernimmt sie als gewählte. Produkte und
// Hersteller haben keine Fassungen; dort bleibt jeder Klick in der Seite.
function toolFrameLoaded(pane,kind,frame){
 const tool=WORK_TOOLS[kind];
 if(tool.single)return;
 let id=null;
 try{id=new URL(frame.contentWindow.location.href).searchParams.get(tool.idParam||'id')}catch{}
 if(!id||id===frame.dataset.toolId)return;
 frame.dataset.toolId=id;pane.dataset.creating='';
 rememberToolPick(pane.dataset.workToolProject,kind,id);
 if(view===kind&&String(project?.id)===pane.dataset.workToolProject)void renderTool(kind);
}
// Anlegen abgebrochen (Kostenberechnung): zurück zum leeren Reiter.
function onToolMessage(e){
 if(e.origin!==location.origin||e.data?.tbaOfficeTool!=='abgebrochen')return;
 const pane=$$('#workToolHost [data-work-tool-pane]').find(p=>p.querySelector('iframe')?.contentWindow===e.source);
 if(!pane||pane.dataset.creating!=='1')return;
 pane.dataset.creating='';
 pane.querySelector('iframe')?.remove();
 if(view===pane.dataset.workToolPane)void renderTool(view);
}
// Ein Werkzeug öffnet ein anderes als Reiter (29.11.2026, Ablauf «Phasenwechsel» → Kostenberechnung, Controlling,
// Terminplan). Nur aus einem eigenen Rahmen und nur für bekannte Werkzeuge.
function onToolOeffnen(e){
 if(e.origin!==location.origin||e.data?.tbaOfficeTool!=='oeffnen'||!(isToolView(e.data.kind)||e.data.kind==='aufgabe'))return;
 if(!$$('#workToolHost [data-work-tool-pane] iframe').some(f=>f.contentWindow===e.source))return;
 // Ein Werkzeug nennt die Aufgaben, für die man es braucht (karten-verweis.js): die Karte öffnet sich darüber.
 if(e.data.kind==='aufgabe'){if(/^[\w:.-]{1,80}$/.test(String(e.data.id||'')))void window.MINDS_TASK_DETAIL?.open?.({taskId:String(e.data.id)});return}
 const id=typeof e.data.id==='string'&&/^[0-9a-f-]{36}$/i.test(e.data.id)?e.data.id:null;
 // Der Austausch öffnet bei der Ausgabe, die in der Liste «Ausgaben» diese Zeile hat, oder mit einem neuen Gespräch.
 if(e.data.kind==='listen'){if(project?.id)openListe(String(project.id),e.data.liste,id||'');return}
 if(e.data.kind==='pages'){oeffnePages(e.data.ansicht);return}
 if(e.data.kind==='skizzen'){oeffneSkizzen({skizze:e.data.skizze,marke:e.data.marke,datei:e.data.datei,plan:e.data.plan,lageplan:e.data.lageplan});return}
 if(e.data.kind==='austausch'){oeffneAustausch(e.data.dateien?.length?{dateien:String(e.data.dateien[0]),titel:String(e.data.titel||'')}:e.data.gespraech==='neu'?{gespraech:'neu'}:id?{zeile:id}:null);return}
 void openToolTab(e.data.kind,id);
}
async function createToolInstance(pane){
 if(!pane||!project?.id)return;
 const kind=pane.dataset.workToolPane,pid=pane.dataset.workToolProject;
 if(kind==='kosten'){showToolFrame(pane,kind,pid,true);return}
 // Ein weiterer Kostenvergleich oder eine weitere Vergabe: was im offenen noch aussteht, wird vorher gespeichert.
 if(kind==='kostenvergleich'||kind==='vergabe'){const frame=pane.querySelector('iframe');if(frame)await flushToolFrame(frame);showToolFrame(pane,kind,pid,true);return}
 // Eine weitere Mappe: was in der offenen noch aussteht, wird vorher gespeichert; Abbrechen führt zu ihr zurück.
 if(kind==='mustermappe'){const frame=pane.querySelector('iframe');if(frame)await flushToolFrame(frame);showToolFrame(pane,kind,pid,true);return}
 if(!window.TBA_OFFICE_PROJECTS?.openNewPlan){setStatus('Terminplan anlegen ist gerade nicht verfügbar.');return}
 void window.TBA_OFFICE_PROJECTS.openNewPlan(pid,{onCreated:id=>{
  rememberToolPick(pid,'terminplan',id);
  if(view==='terminplan'&&String(project?.id)===pid)void renderTool('terminplan');
 }});
}
async function switchToolInstance(pane,id){
 if(!pane||!id)return;
 const kind=pane.dataset.workToolPane,frame=pane.querySelector('iframe');
 rememberToolPick(pane.dataset.workToolProject,kind,id);
 pane.querySelectorAll('[data-work-tool-pick]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.workToolPick===id)));
 if(frame?.dataset.toolId===id)return;
 if(frame)await flushToolFrame(frame);
 showToolFrame(pane,kind,id);
}
async function renderTool(kind){
 const host=$('#workToolHost'),tool=WORK_TOOLS[kind];
 if(!host||!tool||!project?.id)return;
 const pid=String(project.id);
 retireToolPanes(pid);
 let pane=$$('#workToolHost [data-work-tool-pane]').find(p=>p.dataset.workToolPane===kind&&p.dataset.workToolProject===pid&&(!p.dataset.retiring||toolFrameArbeitet(p.querySelector('iframe'))));
 if(pane)delete pane.dataset.retiring;
 if(!pane){
  pane=document.createElement('section');
  pane.className='work-tool-pane';pane.dataset.workToolPane=kind;pane.dataset.workToolProject=pid;
  pane.setAttribute('aria-label',tool.name);
  pane.innerHTML='<div class="work-tool-bar" hidden></div><div class="work-tool-stage"><div class="surface-loading">Öffne '+esc(tool.name)+' …</div></div>';
  host.append(pane);
 }
 paintSurface();
 // Eine Seite je Projekt (Produkte, Hersteller): einmal öffnen, dann bleibt sie, wo man in ihr war.
 if(tool.single){if(!pane.querySelector('.work-tool-stage iframe'))showToolFrame(pane,kind,pid);return}
 const {data,error}=tool.load?await tool.load(project.id):await sb.from(tool.table).select('id,phase,updated_at,server_revision')
  .eq('project_id',project.id).eq('is_archived',false).order('updated_at',{ascending:false});
 if(!pane.isConnected||pane.dataset.retiring)return;
 const stage=pane.querySelector('.work-tool-stage'),bar=pane.querySelector('.work-tool-bar');
 const frame=stage.querySelector('iframe');
 if(error){
  if(!frame)stage.innerHTML='<div class="work-empty" role="status"><p>'+esc(tool.name)+' ist gerade nicht erreichbar.</p><button type="button" class="secondary" data-work-retry>Erneut versuchen</button></div>';
  setStatus(tool.name+' nicht erreichbar: '+(error.message||error));
  return;
 }
 const rows=data||[];
 const pick=[toolPick(pid,kind),frame?.dataset.toolId].find(id=>id&&rows.some(r=>r.id===id))||rows[0]?.id||null;
 // Mappen: die Wahl steht schon bei einer, damit «Neue Mustermappe» daneben Platz hat.
 bar.hidden=rows.length<(tool.add?1:2);
 bar.innerHTML=bar.hidden?'':'<div class="work-tool-versions" role="tablist" aria-label="'+esc(tool.name)+' wählen">'+
  rows.map(r=>toolChip(kind,r,rows,pick)).join('')+'</div>'+
  (tool.add?'<button type="button" class="work-tool-add" data-work-tool-create>'+esc(tool.add)+'</button>':'');
 if(!rows.length){
  if(frame&&pane.dataset.creating==='1')return;
  if(frame){await flushToolFrame(frame);frame.remove()}
  stage.innerHTML='<div class="work-empty work-tool-empty" role="status"><p>'+esc(tool.none)+'</p>'+
   '<button type="button" class="work-tool-create" data-work-tool-create>'+esc(tool.create)+'</button></div>';
  return;
 }
 // Eine weitere Mappe wird gerade angelegt: der Dialog in der Seite bleibt offen.
 if(frame&&pane.dataset.creating==='1')return;
 rememberToolPick(pid,kind,pick);
 if(frame&&frame.dataset.toolId===pick){
  // Schon offen: neu laden nur, wenn inzwischen jemand anderes gespeichert hat, hier nichts aussteht und niemand
  // gerade in der Seite arbeitet.
  const api=toolFrameApi(frame),row=rows.find(r=>r.id===pick);
  try{if(api&&!api.pending()&&!frame.contentDocument?.hasFocus()&&Number(row?.server_revision)>Number(api.revision()))
   frame.contentWindow.location.reload()}catch{}
  return;
 }
 if(frame)await flushToolFrame(frame);
 showToolFrame(pane,kind,pick);
}
// Planner filter (Gari, 24.11.2026): personal, per project and device; it only changes what you see. Cards that do
// not match stay in the page, hidden, so dragging keeps the order of the whole bucket.
const PLANNER_FILTER_KEY='tba-office-planner-filter-v1';
const PLANNER_FILTER_NONE={person:'all',status:'all',due:'all'};
let plannerMe=null;
function plannerFilter(){
 try{const all=JSON.parse(localStorage.getItem(PLANNER_FILTER_KEY)||'{}');return {...PLANNER_FILTER_NONE,...(all[boardKey()]||{})}}
 catch{return {...PLANNER_FILTER_NONE}}
}
function savePlannerFilter(f){
 try{const all=JSON.parse(localStorage.getItem(PLANNER_FILTER_KEY)||'{}');all[boardKey()]=f;localStorage.setItem(PLANNER_FILTER_KEY,JSON.stringify(all))}catch{}
}
function plannerFilterActive(f){return f.person!=='all'||f.status!=='all'||f.due!=='all'}
function plannerWeekEnd(today){
 const d=new Date(today+'T12:00:00');d.setDate(d.getDate()+(7-d.getDay())%7);
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
// "Nur meine" follows the rule of Heute (Gari, 23.11.2026): responsible, or no responsibles and created by you.
function plannerMatches(t,f,today){
 const ids=t.assignee_person_ids||[];
 if(f.person==='mine'&&!(ids.includes(plannerMe)||(!ids.length&&!!plannerMe&&t.user_id===plannerMe)))return false;
 if(f.person==='none'&&ids.length)return false;
 if(!['all','mine','none'].includes(f.person)&&!ids.includes(f.person))return false;
 const status=t.completed_at?'completed':(t.work_status||'not_started');
 if(f.status!=='all'&&status!==f.status)return false;
 if(f.due==='overdue'&&!(t.due_date&&t.due_date<today&&!t.completed_at))return false;
 if(f.due==='week'&&!(t.due_date&&t.due_date>=today&&t.due_date<=plannerWeekEnd(today)))return false;
 if(f.due==='none'&&t.due_date)return false;
 return true
}
// Ob am Telefon Filter und Knöpfe aufgeklappt sind; gilt, solange die Seite offen ist.
let leisteOffen=false;
function klappeLeiste(knopf){
 leisteOffen=!leisteOffen;const l=knopf.closest('.work-planner-toolbar');l.classList.toggle('ist-offen',leisteOffen);knopf.setAttribute('aria-expanded',String(leisteOffen));
}
function plannerFilterBar(f){
 const opt=(v,label,cur)=>`<option value="${esc(v)}" ${v===cur?'selected':''}>${esc(label)}</option>`;
 const person=['all','mine'].includes(f.person)?'':f.person;
 return `<div class="work-planner-filter" role="group" aria-label="Aufgaben filtern">
  <div class="work-filter-seg">${[['all','Alle'],['mine','Nur meine']].map(([v,l])=>`<button type="button" data-work-filter-person="${v}" aria-pressed="${f.person===v}">${l}</button>`).join('')}</div>
  <label class="work-filter-field"><span>Person</span><select data-work-filter="person"><option value="">–</option>${team.map(p=>opt(p.id,p.name,person)).join('')}${opt('none','Ohne Verantwortliche',person)}</select></label>
  <label class="work-filter-field"><span>Status</span><select data-work-filter="status">${opt('all','Alle',f.status)}${opt('not_started','Nicht begonnen',f.status)}${opt('in_progress','In Bearbeitung',f.status)}${opt('waiting','Warten',f.status)}</select></label>
  <label class="work-filter-field"><span>Fällig</span><select data-work-filter="due">${opt('all','Alle',f.due)}${opt('overdue','Überfällig',f.due)}${opt('week','Diese Woche',f.due)}${opt('none','Ohne Datum',f.due)}</select></label>
  <span class="work-filter-result" data-work-filter-result aria-live="polite"></span>
  <button type="button" class="work-filter-reset" data-work-filter-reset hidden>Filter zurücksetzen</button>
 </div>`
}
function applyPlannerFilter(body){
 const bar=body.querySelector('.work-planner-filter');if(!bar)return;
 const f=plannerFilter(),active=plannerFilterActive(f),today=localIso(),byId=new Map(tasks.map(t=>[t.id,t]));
 bar.querySelectorAll('[data-work-filter-person]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.workFilterPerson===f.person)));
 bar.querySelector('[data-work-filter="person"]').value=['all','mine'].includes(f.person)?'':f.person;
 bar.querySelector('[data-work-filter="status"]').value=f.status;
 bar.querySelector('[data-work-filter="due"]').value=f.due;
 let shown=0,total=0,leer=0;
 if(body.querySelector('.kl')){const passt=id=>{const t=byId.get(id);return !active||!!t&&plannerMatches(t,f,today)};passt.filtert=active;const z=window.TBA_KARTEN_PLATZ.filtern(body,passt);shown=z.gezeigt;total=z.alle}
 else if(body.querySelector('.ww')){const z=window.TBA_PLANNER_WOCHEN.filtern(body,id=>{const t=byId.get(id);return !active||!!t&&plannerMatches(t,f,today)});shown=z.gezeigt;total=z.alle}
 else body.querySelectorAll('.work-bucket').forEach(section=>{
  let open=0,openAll=0,done=0,doneAll=0;
  section.querySelectorAll('[data-work-task]').forEach(card=>{
   const t=byId.get(card.dataset.workTask);if(!t)return;
   const ok=!active||plannerMatches(t,f,today);card.hidden=!ok;total++;if(ok)shown++;
   if(t.completed_at){doneAll++;if(ok)done++}else{openAll++;if(ok)open++}
  });
  const count=section.querySelector('.work-bucket-count');
  if(count){count.textContent=active?open+' / '+openAll:String(openAll);
   count.setAttribute('aria-label',active?open+' von '+openAll+' offenen Aufgaben':openAll+' offene Aufgaben')}
  const details=section.querySelector('details.work-completed');
  if(details){details.hidden=active&&!done;const n=details.querySelector('summary span');if(n)n.textContent=String(active?done:doneAll)}
  // Gefiltert treten Buckets ohne passende Aufgabe zurück (Gari, 06.12.2026: «si le pico a mi nombre me aparecen todos
  // los Buckets, la mayoría vacíos»): es bleiben die Karten, jede in ihrem Bucket.
  const ohne=active&&!(open||done);section.hidden=ohne;if(ohne)leer++;
 });
 const board=body.querySelector('.work-board');
 let hinweis=board?.querySelector(':scope > .work-filter-leer');
 if(board&&!hinweis){hinweis=document.createElement('p');hinweis.className='work-filter-leer';hinweis.setAttribute('role','status');hinweis.textContent='Keine Aufgabe passt zu diesem Filter.';board.prepend(hinweis)}
 if(hinweis)hinweis.hidden=!(active&&!shown);
 body.querySelector('.work-board')?.classList.toggle('is-filtered',active);
 bar.classList.toggle('is-active',active);
 bar.querySelector('[data-work-filter-result]').textContent=active?shown+' von '+total+' Aufgaben'+(leer?' · '+leer+(leer===1?' leerer Bucket':' leere Buckets')+' ausgeblendet':''):'';
 bar.querySelector('[data-work-filter-reset]').hidden=!active;
}
function bindPlannerFilter(body){
 const bar=body.querySelector('.work-planner-filter');if(!bar)return;
 const set=patch=>{savePlannerFilter({...plannerFilter(),...patch});applyPlannerFilter(body)};
 bar.addEventListener('click',e=>{
  const b=e.target.closest('[data-work-filter-person]');if(b){set({person:b.dataset.workFilterPerson});return}
  if(e.target.closest('[data-work-filter-reset]'))set({...PLANNER_FILTER_NONE});
 });
 bar.addEventListener('change',e=>{
  const s=e.target.closest('[data-work-filter]');if(!s)return;
  const key=s.dataset.workFilter;set({[key]:s.value||'all'});
 });
 applyPlannerFilter(body);
}
// Every responsible person gets an avatar (Gari, 24.11.2026), stacked like an avatar group; from five on: three and "+N".
function workAssigneePeople(t){
 const ids=t.assignee_person_ids||[];
 if(ids.length)return ids.map(id=>({id,name:team.find(p=>p.id===id)?.name||'Unbekannt'}));
 const legacy=String(t.assignee||'').trim();
 return legacy?[{id:'',name:legacy}]:[];
}
function workAvatarTone(key){
 let h=0;for(const c of String(key||''))h=(h*31+c.charCodeAt(0))>>>0;return h%6
}
function workAvatars(people){
 const shown=people.length>4?people.slice(0,3):people;
 return '<span class="work-assignee-avatars" aria-hidden="true">'+
  shown.map(p=>`<span class="work-assignee-avatar" data-tone="${workAvatarTone(p.id||p.name)}">${esc(workAvatarInitials(p.name))}</span>`).join('')+
  (people.length>shown.length?`<span class="work-assignee-avatar is-more">+${people.length-shown.length}</span>`:'')+'</span>'
}
// Status on the card (Gari, 24.11.2026): half-filled circle = in progress (as in Microsoft Planner), pause = waiting.
function workTaskState(t){
 if(t.completed_at)return {key:'done',label:''};
 if(t.work_status==='in_progress')return {key:'progress',label:'In Bearbeitung'};
 if(t.work_status==='waiting')return {key:'waiting',label:'Wartet'};
 return {key:'open',label:''}
}
function taskCard(t,preview=false){
  const checks=taskChecklist(t),done=checks.filter(x=>x?.done).length,attachments=taskAttachments(t);
  const firstImage=attachments.find(a=>a?.path&&String(a?.mime||a?.type||'').startsWith('image/')),cached=firstImage?cachedWorkUrl(firstImage.path):'';
  const due=t.due_date?new Date(t.due_date+'T12:00:00').toLocaleDateString('de-DE',{day:'numeric',month:'short'}):'';
  const overdue=!!(t.due_date&&t.due_date<localIso()&&!t.completed_at);
  const people=workAssigneePeople(t),name=people.map(p=>p.name).join(', '),state=workTaskState(t);
  const priority=t.priority&&t.priority!=='normal'
    ?t.priority==='urgent'?'Dringend':t.priority==='important'?'Wichtig':'Niedrig':'';
  return `<article class="work-task-card ${t.completed_at?'is-done':''}" draggable="${!preview}" data-work-task="${t.id}" data-work-state="${state.key}" tabindex="0">
    <div class="work-task-title-row"><button type="button" class="work-task-toggle ${t.completed_at?'is-checked':''}" ${preview?'disabled title="Muster · nur Ansicht"':''} data-work-toggle="${t.id}" aria-label="${t.completed_at?'Wieder öffnen':'Erledigen'}: ${esc(t.title)}" aria-pressed="${!!t.completed_at}">${t.completed_at?'✓':''}</button><strong>${esc(t.title)}</strong></div>
    ${firstImage?`<img class="work-task-cover" loading="lazy" ${cached?`src="${esc(cached)}" data-loaded="1"`:''} data-work-task-image="${esc(firstImage.path)}" alt="${esc(firstImage.name||t.title)}">`:''}
    ${checks.length?`<div class="work-card-checks">${checks.slice(0,5).map(x=>`<div class="${x.done?'done':x.nicht_gemacht?'nicht':''}"><span class="work-subcheck" aria-hidden="true">${x.done?'✓':x.nicht_gemacht?'–':''}</span><span>${esc(x.text||'')}${x.nicht_gemacht&&!x.done?' <em>nicht gemacht</em>':''}</span></div>`).join('')}${checks.length>5?`<div class="work-check-more">+${checks.length-5} weitere</div>`:''}</div>`:''}
    <footer>
      <div class="work-task-chips">
        ${due?`<span class="work-due ${overdue?'is-overdue':''}" title="Fällig am ${esc(t.due_date)}">${workIcon('calendar')}<time datetime="${esc(t.due_date)}">${esc(due)}</time></span>`:''}
        ${state.label?`<span class="work-task-state is-${state.key}">${esc(state.label)}</span>`:''}
        ${checks.length?`<span class="work-meta-chip" title="Checkliste">${workIcon('checklist')}${done}/${checks.length}</span>`:''}
        ${attachments.length?`<span class="work-meta-chip" title="${attachments.length} Anlagen">${workIcon('attachment')}${attachments.length}</span>`:''}
        ${priority?`<span class="work-meta-priority">${priority}</span>`:''}
      </div>
      ${name?`<div class="work-card-assignee" aria-label="Verantwortlich: ${esc(name)}" title="Verantwortlich: ${esc(name)}">${workAvatars(people)}<span class="work-assignee-name">${esc(name)}</span></div>`:''}
    </footer>
  </article>`
}

/* Bilder an Karten: Das Board zeichnet sofort, die Bilder kommen nach. Eine Adresse gilt eine Stunde und wird so lange wiederverwendet, damit ein
   neu gezeichnetes Board nicht flackert. Ist das Bild nicht (mehr) da, bleibt die Karte ohne. */
const BILD_GILT=3600;
function cachedWorkUrl(path){const m=workSignedCache.get(path);if(!m)return '';if(m.bis>Date.now())return m.url;workSignedCache.delete(path);return ''}
async function workSignedUrl(path){
  const da=cachedWorkUrl(path);if(da)return da;
  try{
    const {data,error}=await sb.storage.from('minds-work').createSignedUrl(path,BILD_GILT);if(error||!data?.signedUrl)return '';
    workSignedCache.set(path,{url:data.signedUrl,bis:Date.now()+(BILD_GILT-300)*1000});return data.signedUrl;
  }catch(e){console.warn('Bild an der Karte',e?.message||e);return ''}
}
async function hydratePlannerImages(root=document){
  const imgs=[...root.querySelectorAll?.('[data-work-task-image],[data-work-edit-image]')||[]].filter(x=>!x.dataset.loaded);
  await Promise.all(imgs.map(async img=>{const path=img.dataset.workTaskImage||img.dataset.workEditImage;if(!path)return;const url=await workSignedUrl(path);if(!img.isConnected)return;if(url){img.src=url;img.dataset.loaded='1'}else img.hidden=true}));
}
// Karten aus der Aufgabenbibliothek mit einem Klick (Edgar Martínez, 22.12.2026): Phase wählen, Ergebnis ansehen, anlegen.
async function ausBibliothek(phase=null){
  const p=project;
  await window.TBA_PLANNER_BIBLIOTHEK?.oeffnen?.({projekt:{id:p.id,name:p.name,number:p.number},phase,status:setStatus,
    fertig:async()=>{if(project?.id===p.id&&!isMusterPlanner())await renderPlanner()}});
}
// Planner ↔ Terminplan: dates of linked tasks follow the project Terminplan, only after confirmation.
async function syncFromTerminplan(){
  const S=window.TBAPlannerTerminplanSync;
  if(!S){setStatus('Terminplan-Abgleich ist nicht geladen. Bitte die Seite neu laden.');return}
  const linked=tasks.filter(t=>S.linkOf(t));
  if(!linked.length){setStatus('Keine Aufgabe ist mit dem Terminplan verknüpft.');return}
  setStatus('Lese Terminplan …');
  const ids=[...new Set(linked.map(t=>S.linkOf(t).instance_id).filter(Boolean))];
  const {data,error}=await sb.from('office_terminplan_instances').select('id,state,updated_at').in('id',ids);
  if(error){setStatus('Terminplan konnte nicht gelesen werden: '+error.message);return}
  const results=(data||[]).map(inst=>S.plan(tasks,inst));
  const changes=results.flatMap(r=>r.changes),missing=results.flatMap(r=>r.missing);
  const unchanged=results.reduce((n,r)=>n+r.unchanged,0),done=results.reduce((n,r)=>n+r.done,0);
  setStatus('');
  const d=v=>v?v.slice(8,10)+'.'+v.slice(5,7)+'.'+v.slice(2,4):'–';
  const span=(a,b)=>(a&&a!==b?d(a)+' – ':'')+d(b);
  const rows=changes.map(c=>'<li class="work-sync-row"><strong>'+esc(c.title)+'</strong><span>'+esc(span(c.before.start_date,c.before.due_date))+' → <b>'+esc(span(c.after.start_date,c.after.due_date))+'</b>'+
    (c.before.terminplan_psp!==c.after.terminplan_psp?' · PSP '+esc(c.after.terminplan_psp):'')+'</span></li>').join('');
  const lost=missing.length?'<p class="small">Nicht mehr im Terminplan (bleiben unverändert): '+missing.map(m=>esc(m.title)).join(', ')+'</p>':'';
  const info='<p class="small">'+linked.length+' verknüpfte Aufgaben · '+unchanged+' stimmen schon'+(done?' · '+done+' erledigt (bleiben unverändert)':'')+'</p>';
  window.ISABELLA_APP?.openModal?.('Termine aus Terminplan',`<div class="form work-bucket-editor work-sync">${info}
    ${changes.length?'<p>'+changes.length+' Aufgabe'+(changes.length===1?'':'n')+' bekommen neue Termine:</p><ul class="work-sync-list">'+rows+'</ul>':'<p>Alle verknüpften Aufgaben stimmen mit dem Terminplan überein.</p>'}${lost}
    <div class="confirm-actions"><button id="workSyncCancel" class="secondary">${changes.length?'Abbrechen':'Schließen'}</button>${changes.length?'<button id="workSyncApply" class="primary">Übernehmen</button>':''}</div></div>`);
  $('#workSyncCancel').onclick=()=>window.ISABELLA_APP?.closeModal?.();
  if(!changes.length)return;
  $('#workSyncApply').onclick=async()=>{
    $('#workSyncApply').disabled=true;
    const byId=new Map(tasks.map(t=>[t.id,t])),now=new Date().toISOString();
    const writes=changes.map(c=>sb.from('isabella_tasks').update({start_date:c.after.start_date,due_date:c.after.due_date,
      metadata:S.metadataWith(byId.get(c.id),c.after.terminplan_psp),updated_at:now}).eq('id',c.id));
    const failed=(await Promise.all(writes)).filter(r=>r.error).length;
    window.ISABELLA_APP?.closeModal?.();
    await renderPlanner();
    setStatus(failed?(changes.length-failed)+' Aufgaben aktualisiert, '+failed+' nicht gespeichert – bitte erneut versuchen.':changes.length+' Aufgabe'+(changes.length===1?'':'n')+' aus dem Terminplan aktualisiert.');
  };
}
async function renderPlanner(preview=false){
  if(view!=='planner')return;const gilt=laufFuer('planner');   // die Karte kann von woanders gemeldet haben
  rememberBoard($('#workBody'));
  // «Wochen» (23.12.2026, planner-wochen.js): dieselben Karten, auf Wochen verteilt. Das Muster der Vergabe hat keine Tage und bleibt ein Board.
  // «Leistungen» (karten-platz.js): je Grundleistung der HOAI, was getan ist, was fehlt und wer dran ist.
  const WW=window.TBA_PLANNER_WOCHEN,KP=window.TBA_KARTEN_PLATZ,wochenDa=!!WW&&(!preview||musterPhase()!=='LPH6'),ansicht=wochenDa?WW.ansicht():'board',wochen=ansicht==='wochen';let muster=null,terminplan=null,bibliothek=null;
  if(preview){
    const phase=musterPhase()||'LPH3',M=MUSTER_PLANNER[phase];
    const result=await fetch(M.daten,{cache:'no-store'});
    if(!result.ok)throw new Error('Das '+M.kurz+' konnte nicht geladen werden.');
    const source=await result.json();if(!gilt())return;muster=source;
    if(source.phase!==phase||source.draft!==true||!Array.isArray(source.buckets)||
       source.buckets.some(b=>b.kind!==M.art||!b.gate))throw new Error('Das Muster ist nicht freigegeben oder fehlerhaft.');
    buckets=source.buckets.map((b,i)=>({id:b.id,name:b.title,description:b.plannerDescription||b.summary,terminplan_ref:b.gate,
      sort_order:i*10,archived:false}));
    tasks=source.buckets.flatMap(b=>b.tasks.map((t,i)=>({
      id:t.id,title:t.title,project_id:null,work_bucket_id:b.id,sort_order:i*10,work_sort_order:i*10,
      work_status:'not_started',completed_at:null,priority:'normal',notes:'',labels:Array.isArray(t.labels)?t.labels:[],
      attachments:[],links:[],start_date:null,due_date:null,assignee:null,
      checklist:(t.checks||[]).map((text,j)=>({id:(t.checkCodes||[])[j]||t.id+'-check-'+j,text,done:false})),
      metadata:{office_planner:{task_code:t.id,terminplan_psp:(t.psp||[]).join(', '),
        work_result:t.result||'',professional_context:t.basis||'',applicability:t.scope||'',
        template_version:source.version||''}}
    })));
    team=[];
  }else{
    await loadPlanner(gilt);if(!gilt())return;const leute=await window.MINDS_WORK_TEAM.members(project.id),me=(await getSession())?.user?.id||null;if(!gilt())return;
    team=leute;plannerMe=me;
    const f=plannerFilter();
    if(!['all','mine','none'].includes(f.person)&&!team.some(p=>p.id===f.person))savePlannerFilter({...f,person:'all'});
    if(wochen){terminplan=await WW.termine(sb,project.id,tasks);if(!gilt())return}
  }
  const leistungenDa=wochenDa&&!!KP?.da(tasks,preview),leistungen=ansicht==='leistungen'&&leistungenDa;
  if(leistungen){const phase=preview?'':KP.phase(tasks,project.id);try{bibliothek=muster||await KP.bibliothek(phase,MUSTER_PLANNER[phase].daten)}catch(e){setStatus(e.message)}if(!gilt())return}
  const personen=t=>{const p=workAssigneePeople(t),n=p.map(x=>x.name).join(', ');return n?`<div class="work-card-assignee" aria-label="Verantwortlich: ${esc(n)}" title="Verantwortlich: ${esc(n)}">${workAvatars(p)}</div>`:''};
  const body=$('#workBody'),unbucketed=tasks.some(t=>!t.work_bucket_id),columns=[...(unbucketed?[{id:'__none',name:'Ohne Bucket',virtual:true}]:[]),...buckets];
  rememberBoard(body);
  // Buckets side by side by default (scroll sideways on the phone); the list is opt-in.
  const mobileList=localStorage.getItem(WORK_MOBILE_LAYOUT_KEY)==='list';
  // Eine Leiste (B2, 27.11.2026): Titel, Filter und Knöpfe in einer Zeile; wird es zu eng, bricht sie um.
  // Am Telefon stehen Filter und Knöpfe hinter «Mehr»; ein gesetzter Filter bleibt zu sehen.
  const nurBoard=!wochen&&!bibliothek;
  body.innerHTML=`<div class="work-planner-toolbar${preview?'':' hat-mehr'}${leisteOffen?' ist-offen':''}"><div>${wochenDa?WW.wahl(wochen?'wochen':bibliothek?'leistungen':'board',leistungenDa):'<strong>Board</strong>'}<span>${preview?'Muster · nur Ansicht · ':''}${tasks.filter(t=>!t.completed_at).length} ${preview?'Vorlagen-Aufgaben · '+buckets.length+' Buckets':'offen'}</span>${preview?'':'<button type="button" class="work-planner-mehr" data-work-mehr aria-expanded="'+leisteOffen+'">Mehr</button>'}</div>${preview?'':plannerFilterBar(plannerFilter())}<span class="work-planner-actions">${!nurBoard?'':`<button type="button" class="work-mobile-layout" data-work-layout-toggle aria-pressed="${mobileList}" aria-label="Listenansicht auf dem iPhone">Listenansicht</button>`}${preview?'<a href="#section=planners" class="work-muster-return">‹ Muster-Planner</a>'+(musterHilfe(musterPhase())):(!wochen&&tasks.some(t=>window.TBAPlannerTerminplanSync?.linkOf(t))?'<button type="button" data-work-terminplan-sync title="Termine der verknüpften Aufgaben aus dem Projekt-Terminplan übernehmen">Termine aus Terminplan</button>':'')+(OFFICE&&window.TBA_PLANNER_BIBLIOTHEK?'<button type="button" data-work-bibliothek title="Karten und Prüfpunkte des Büros für eine Leistungsphase anlegen, mit den Terminen des Terminplans">Aus der Bibliothek …</button>':'')+'<button type="button" data-work-team>Team · '+team.length+'</button>'+(!nurBoard?'':'<button data-work-add-bucket>＋ Bucket</button><button type="button" data-work-show-bucket-archive title="Archivierte Buckets und erledigte Aufgaben ansehen">Archiv</button>')}</span></div>
    ${wochen?WW.html(muster?{muster}:{projekt:project.id,tasks,buckets,plan:terminplan,heute:localIso(),personen}):bibliothek?KP.leistungen({bib:bibliothek,muster:!!preview,projekt:preview?'muster':project.id,tasks,heute:localIso(),personen,phasen:preview?[]:KP.phasen(tasks)}):`<div class="work-board ${mobileList?'mobile-stack':''}" data-work-board-project="${esc(String(preview?'muster':boardKey()||''))}">${columns.map(b=>{const all=tasks.filter(t=>b.virtual?!t.work_bucket_id:t.work_bucket_id===b.id),open=all.filter(t=>!t.completed_at),done=all.filter(t=>t.completed_at),info=!!(b.description||b.terminplan_ref);return `<section class="work-bucket" data-work-bucket-drop="${b.virtual?'':b.id}">
      ${b.terminplan_ref?`<div class="work-bucket-pretitle">${musterPhase()==='LPH6'?'Schritt der Vergabe':'Abgabe / Planungspaket'}${preview?' · '+esc(b.id):''}</div>`:''}
      <header class="work-bucket-header">${b.virtual
        ?`<strong>${esc(b.name)}</strong>`
        :`<span class="work-bucket-grab" draggable="${!preview}" data-work-bucket-handle="${b.id}" ${preview?'title="Muster · nur Ansicht"':info?`aria-describedby="work-bucket-info-${esc(b.id)}"`:'title="Bucket ziehen, um die Reihenfolge zu ändern"'}>${preview?'':'<span class="work-bucket-grip" aria-hidden="true">⠿</span>'}<strong>${esc(b.name)}</strong><span class="work-bucket-count" aria-label="${open.length} offene Aufgaben">${preview?open.length+' / '+all.length:open.length}</span></span>
          ${preview?'':`<div class="work-bucket-actions">
            <button type="button" class="work-bucket-more" data-work-edit-bucket="${b.id}" aria-label="Aktionen für ${esc(b.name)}" aria-haspopup="menu" aria-expanded="false">•••</button>
            <div class="work-bucket-menu" data-work-bucket-menu="${b.id}" role="menu" hidden>
              ${info?`<button type="button" role="menuitem" data-work-bucket-info="${b.id}" aria-controls="work-bucket-info-${esc(b.id)}" aria-expanded="false">${workIcon('info')}<span>Info</span></button>`:''}
              <button type="button" role="menuitem" data-work-rename-bucket="${b.id}">${workIcon('pencil')}Bearbeiten</button>
              <button type="button" role="menuitem" data-work-shift-bucket="${b.id}" data-work-shift-direction="left" ${buckets[0]?.id===b.id?'disabled':''}>${workIcon('left')}Nach links</button>
              <button type="button" role="menuitem" data-work-shift-bucket="${b.id}" data-work-shift-direction="right" ${buckets.at(-1)?.id===b.id?'disabled':''}>${workIcon('right')}Nach rechts</button>
              <button type="button" role="menuitem" class="work-bucket-danger" data-work-archive-bucket="${b.id}">${workIcon('trash')}Entfernen</button>
            </div>
          </div>`}`}
      </header>
      ${info?`<div class="work-bucket-explanation${preview?'':' is-tip'}" ${preview?'':`id="work-bucket-info-${esc(b.id)}" role="tooltip"`}><div class="work-bucket-explanation-body">${b.description?`<p>${esc(b.description)}</p>`:''}${b.terminplan_ref?`<span class="work-bucket-plan-ref">${esc(b.terminplan_ref)}</span>`:''}</div></div>`:''}
      ${b.virtual||preview?'':`<button type="button" class="work-add-task" data-work-add-task="${b.id}">${workIcon('plus')}Aufgabe hinzufügen</button>`}
      <div class="work-bucket-scroll"><div class="work-task-list" data-work-task-list="open" data-work-list-bucket="${b.virtual?'':b.id}">${open.map(t=>taskCard(t,preview)).join('')}</div>
      ${done.length?`<details class="work-completed"><summary>Erledigte Aufgaben <span>${done.length}</span></summary><div class="work-task-list" data-work-task-list="done" data-work-list-bucket="${b.virtual?'':b.id}">${done.map(t=>taskCard(t,preview)).join('')}</div></details>`:''}</div>
    </section>`}).join('')}</div>`}`;
  restoreBoard(body);WW?.binden(body,{neu:()=>renderPlanner(preview)});if(bibliothek)KP.binden(body,{neu:()=>renderPlanner(preview)});
  if(preview){
    body.classList.add('work-muster-preview');
    body.querySelectorAll('[data-work-task]').forEach(card=>{
      card.addEventListener('click',()=>{
        const task=tasks.find(t=>t.id===card.dataset.workTask);
        if(task)window.MINDS_TASK_DETAIL?.preview?.({
          task,buckets,projectName:MUSTER_PLANNER[musterPhase()||'LPH3'].kurz
        });
      });
      card.addEventListener('keydown',e=>{
        if(e.key==='Enter'||e.key===' '){e.preventDefault();card.click()}
      });
    });
  }else body.classList.remove('work-muster-preview');
  $('[data-work-mehr]')?.addEventListener('click',e=>klappeLeiste(e.currentTarget));
  $('[data-work-layout-toggle]')?.addEventListener('click',e=>{
    const board=body.querySelector('.work-board');if(!board)return;
    const listMode=!board.classList.contains('mobile-stack');
    board.classList.toggle('mobile-stack',listMode);
    e.currentTarget.setAttribute('aria-pressed',String(listMode));
    localStorage.setItem(WORK_MOBILE_LAYOUT_KEY,listMode?'list':'columns');
  });
  if(preview)return; // The Muster shares the real Planner renderer, but NEVER its write handlers.
  bindPlannerFilter(body);
  $$('[data-work-terminplan-sync]').forEach(b=>b.addEventListener('click',()=>void syncFromTerminplan()));
  $('[data-work-bibliothek]')?.addEventListener('click',()=>void ausBibliothek());
  $('[data-work-team]')?.addEventListener('click',()=>void window.MINDS_WORK_TEAM.open(project,()=>renderPlanner()).catch(e=>setStatus('Team: '+(e?.message||e))));
  $('[data-work-add-bucket]')?.addEventListener('click',()=>void addBucket());
  $('[data-work-show-bucket-archive]')?.addEventListener('click',()=>void openArchivedBuckets());
  $$('[data-work-edit-bucket]').forEach(button=>button.onclick=e=>{
    e.stopPropagation();
    const menu=body.querySelector('[data-work-bucket-menu="'+button.dataset.workEditBucket+'"]');
    const opening=!!menu?.hidden;
    body.querySelectorAll('[data-work-bucket-menu]').forEach(x=>x.hidden=true);
    body.querySelectorAll('[data-work-edit-bucket]').forEach(x=>x.setAttribute('aria-expanded','false'));
    if(menu&&opening){menu.hidden=false;button.setAttribute('aria-expanded','true');menu.querySelector('button:not(:disabled)')?.focus()}
  });
  // Beschreibung eines Buckets (Gari, 24.11.2026): auf dem Board nur beim Zeigen auf den Titel oder über «Info» im
  // Menü; «Info» lässt sie offen, bis man sie wieder schließt (auch auf dem Telefon, ohne Zeiger).
  $$('[data-work-bucket-info]').forEach(button=>button.onclick=()=>{
    const bucket=button.closest('.work-bucket'),open=!bucket?.classList.contains('is-info-open');
    bucket?.classList.toggle('is-info-open',open);
    button.setAttribute('aria-expanded',String(open));
    const label=button.querySelector('span');if(label)label.textContent=open?'Info ausblenden':'Info';
    closeBucketMenus(body);
  });
  $$('[data-work-rename-bucket]').forEach(button=>button.onclick=()=>editBucket(button.dataset.workRenameBucket));
  $$('[data-work-shift-bucket]').forEach(button=>button.onclick=()=>void shiftBucket(button.dataset.workShiftBucket,button.dataset.workShiftDirection));
  $$('[data-work-archive-bucket]').forEach(button=>button.onclick=()=>archiveBucketDialog(button.dataset.workArchiveBucket));
  $$('[data-work-bucket-handle]').forEach(handle=>{
    handle.ondragstart=e=>{
      draggedWorkBucketId=handle.dataset.workBucketHandle;
      draggedWorkTaskId=null;
      handle.closest('.work-bucket')?.classList.add('is-bucket-dragging');
      if(e.dataTransfer){e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('application/x-minds-bucket',draggedWorkBucketId)}
    };
    handle.ondragend=()=>{
      draggedWorkBucketId=null;
      $$('.work-bucket').forEach(el=>el.classList.remove('is-bucket-dragging','is-bucket-drop-before','is-bucket-drop-after'));
    };
  });
  // Menus close when focus moves elsewhere; keyboard and touch users can use left/right menu actions.
  body.onclick=e=>{
    if(e.target.closest('[data-work-edit-bucket],[data-work-bucket-menu]'))return;
    closeBucketMenus(body);
  };
  body.onkeydown=e=>{if(e.key==='Escape')closeBucketMenus(body)};
  $$('[data-work-add-task]').forEach(b=>b.onclick=()=>editTask(null,b.dataset.workAddTask));
  $$('[data-work-task]').forEach(card=>{
    card.onclick=e=>{if(card.dataset.justDragged==='1'){card.dataset.justDragged='0';return}if(e.target.closest('[data-work-toggle]'))return;editTask(tasks.find(t=>t.id===card.dataset.workTask)||null,null)};
    card.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&!e.target.closest('[data-work-toggle]')){e.preventDefault();editTask(tasks.find(t=>t.id===card.dataset.workTask)||null,null)}};
    card.ondragstart=e=>{draggedWorkBucketId=null;draggedWorkTaskId=card.dataset.workTask;card.dataset.justDragged='1';card.classList.add('is-dragging');if(e.dataTransfer){e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',draggedWorkTaskId||'')}};
    card.ondragend=()=>{draggedWorkTaskId=null;card.classList.remove('is-dragging');$$('.work-bucket.is-drop-target').forEach(x=>x.classList.remove('is-drop-target'));setTimeout(()=>{card.dataset.justDragged='0'},120)};
  });
  $$('[data-work-bucket-drop]').forEach(bucket=>{
    bucket.ondragover=e=>{
      if(draggedWorkBucketId){
        if(!bucket.dataset.workBucketDrop||draggedWorkBucketId===bucket.dataset.workBucketDrop)return;
        e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect='move';
        const before=e.clientX<bucket.getBoundingClientRect().left+bucket.getBoundingClientRect().width/2;
        bucket.classList.toggle('is-bucket-drop-before',before);
        bucket.classList.toggle('is-bucket-drop-after',!before);
        return;
      }
      if(!draggedWorkTaskId)return;
      const task=tasks.find(x=>x.id===draggedWorkTaskId);if(!task)return;
      const kind=task.completed_at?'done':'open';
      const targetList=[...bucket.querySelectorAll('[data-work-task-list]')].find(x=>x.dataset.workTaskList===kind);
      if(!targetList)return;
      e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect='move';bucket.classList.add('is-drop-target');
      const dragged=$$('[data-work-task]').find(x=>x.dataset.workTask===draggedWorkTaskId);if(!dragged)return;
      const over=e.target.closest?.('[data-work-task]');
      if(over&&over!==dragged&&over.parentNode===targetList){
        const r=over.getBoundingClientRect();
        targetList.insertBefore(dragged,e.clientY<r.top+r.height/2?over:over.nextSibling);
      }else if(dragged.parentNode!==targetList)targetList.appendChild(dragged);
    };
    bucket.ondragleave=e=>{if(!bucket.contains(e.relatedTarget))bucket.classList.remove('is-drop-target','is-bucket-drop-before','is-bucket-drop-after')};
    bucket.ondrop=e=>{
      if(draggedWorkBucketId){
        if(!bucket.dataset.workBucketDrop)return;
        e.preventDefault();
        const dragged=draggedWorkBucketId;draggedWorkBucketId=null;
        const before=e.clientX<bucket.getBoundingClientRect().left+bucket.getBoundingClientRect().width/2;
        $$('.work-bucket').forEach(x=>x.classList.remove('is-bucket-dragging','is-bucket-drop-before','is-bucket-drop-after'));
        void moveBucket(dragged,bucket.dataset.workBucketDrop,before);
        return;
      }
      e.preventDefault();bucket.classList.remove('is-drop-target');
      const id=draggedWorkTaskId||e.dataTransfer?.getData('text/plain'),task=tasks.find(x=>x.id===id);if(!task)return;
      const kind=task.completed_at?'done':'open';
      const targetList=[...bucket.querySelectorAll('[data-work-task-list]')].find(x=>x.dataset.workTaskList===kind);
      if(targetList)void persistWorkTaskOrder(id,bucket.dataset.workBucketDrop||null,targetList);
    };
  });
  $$('[data-work-toggle]').forEach(b=>b.onclick=e=>{e.stopPropagation();void toggleTask(b.dataset.workToggle)});
  void hydratePlannerImages(body);
  if(OFFICE&&project)void window.TBA_PLANNER_BIBLIOTHEK?.hinweis?.({body,tasks,projekt:{id:project.id},status:setStatus,fertig:renderPlanner}).catch?.(()=>{});
}
async function toggleTask(id){
  const t=tasks.find(x=>x.id===id);if(!t)return;const done=!t.completed_at;
  // Offene Prüfpunkte einer Bibliothekskarte: vorher zeigen; was offen bleibt, steht danach als «nicht gemacht».
  const liste=done&&OFFICE?await window.TBA_PLANNER_BIBLIOTHEK?.frageOffene?.(t):undefined;if(liste===null)return;
  const {error}=await sb.from('isabella_tasks').update({completed_at:done?new Date().toISOString():null,work_status:done?'completed':'not_started',...(liste?{checklist:liste}:{}),updated_at:new Date().toISOString()}).eq('id',id);
  if(!error){await renderPlanner();setTimeout(()=>window.ISABELLA_SYNC_PULL_NOW?.(),0)}
}
async function persistWorkTaskOrder(id,bucketId,list){
  const dragged=tasks.find(x=>x.id===id);if(!dragged||!list)return;
  const target=bucketId||null,ids=[...list.querySelectorAll('[data-work-task]')].map(x=>x.dataset.workTask).filter(Boolean);
  if(!ids.includes(id))ids.push(id);
  const now=new Date().toISOString();
  const writes=ids.map((taskId,i)=>sb.from('isabella_tasks').update({
    ...(taskId===id?{work_bucket_id:target}:{}),
    work_sort_order:(i+1)*10,
    updated_at:now
  }).eq('id',taskId));
  const results=await Promise.all(writes),failed=results.find(x=>x.error);
  if(failed){setStatus('Die neue Reihenfolge der Aufgaben konnte nicht gespeichert werden.');await renderPlanner();return}
  setStatus('');await renderPlanner();setTimeout(()=>window.ISABELLA_SYNC_PULL_NOW?.(),0);
}
function closeBucketMenus(root=document){
  root.querySelectorAll('[data-work-bucket-menu]').forEach(menu=>menu.hidden=true);
  root.querySelectorAll('[data-work-edit-bucket]').forEach(button=>button.setAttribute('aria-expanded','false'));
}
async function persistBucketOrder(ids){
  if(!project||ids.length!==buckets.length||new Set(ids).size!==ids.length||
     ids.some(id=>!buckets.some(b=>b.id===id)))return;
  const {data,error}=await sb.rpc('minds_work_bucket_reorder',{p_project_id:project.id,p_bucket_ids:ids});
  if(error||Number(data)!==ids.length){
    setStatus('Bucket-Reihenfolge konnte nicht gespeichert werden. Bitte erneut versuchen.');
    await renderPlanner();return;
  }
  await renderPlanner();
  setStatus('');
}
async function moveBucket(id,targetId,before=true){
  if(!id||id===targetId)return;
  const ids=buckets.map(b=>b.id),from=ids.indexOf(id);
  if(from<0)return;
  ids.splice(from,1);
  const at=ids.indexOf(targetId);
  if(at<0)return;
  ids.splice(at+(before?0:1),0,id);
  if(ids.every((x,i)=>x===buckets[i].id))return;
  await persistBucketOrder(ids);
}
async function shiftBucket(id,direction){
  const ids=buckets.map(b=>b.id),index=ids.indexOf(id);
  const next=index+(direction==='left'?-1:1);
  if(index<0||next<0||next>=ids.length)return;
  [ids[index],ids[next]]=[ids[next],ids[index]];
  await persistBucketOrder(ids);
}
function bucketNameDialog(bucket){
  closeBucketMenus($('#workBody'));
  window.ISABELLA_APP?.openModal?.(bucket?'Bucket bearbeiten':'Neuer Bucket',`<div class="form work-bucket-editor">
    <label>Bucket-Name<input id="workBucketName" maxlength="120" value="${esc(bucket?.name||'')}" placeholder="Name"></label>
    <label>Beschreibung<textarea id="workBucketDescription" maxlength="2000" rows="3" placeholder="Welches Ergebnis / Planungspaket gehört in diesen Bucket?">${esc(bucket?.description||'')}</textarea></label>
    <label>Abgabe / Terminplan PSP<input id="workBucketPlanRef" maxlength="200" value="${esc(bucket?.terminplan_ref||'')}" placeholder="z. B. 01.03 · Planpaket Arbeitsstand 01"></label>
    <div class="work-bucket-dialog-actions"><button id="workBucketSave" type="button" class="primary">Speichern</button><button id="workBucketCancel" type="button" class="secondary">Abbrechen</button></div>
  </div>`);
  $('#workBucketCancel').onclick=()=>window.ISABELLA_APP?.closeModal?.();
  $('#workBucketSave').onclick=()=>void saveBucketName(bucket);
  $('#workBucketName').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();void saveBucketName(bucket)}};
  $('#workBucketName').focus();
}
async function saveBucketName(bucket){
  const field=$('#workBucketName'),name=field?.value.trim();
  const description=$('#workBucketDescription')?.value.trim()||'';
  const terminplan_ref=$('#workBucketPlanRef')?.value.trim()||'';
  if(description.length>2000||terminplan_ref.length>200){setStatus('Die Beschreibung oder PSP-Referenz ist zu lang.');return}
  if(!name||name.length>120){setStatus('Der Bucket-Name muss zwischen 1 und 120 Zeichen enthalten.');field?.focus();return}
  if(buckets.some(b=>b.id!==bucket?.id&&b.name.toLocaleLowerCase()===name.toLocaleLowerCase())){
    setStatus('Ein Bucket mit diesem Namen ist bereits vorhanden.');field?.focus();return;
  }
  if(bucket?.name===name&&(bucket.description||'')===description&&(bucket.terminplan_ref||'')===terminplan_ref){window.ISABELLA_APP?.closeModal?.();return}
  const button=$('#workBucketSave');if(button)button.disabled=true;
  const {data,error}=bucket
    ?await sb.from('minds_work_buckets').update({name,description,terminplan_ref,updated_at:new Date().toISOString()})
        .eq('id',bucket.id).eq('project_id',project.id).eq('archived',false).select('id')
    :await sb.from('minds_work_buckets').insert({project_id:project.id,name,description,terminplan_ref,
        sort_order:Math.max(0,...buckets.map(b=>Number(b.sort_order)||0))+10}).select('id');
  if(error||data?.length!==1){
    if(button)button.disabled=false;
    setStatus('Bucket konnte nicht gespeichert werden.');return;
  }
  window.ISABELLA_APP?.closeModal?.();
  await renderPlanner();setStatus('');
}
function addBucket(){bucketNameDialog(null)}
function editBucket(id){const bucket=buckets.find(x=>x.id===id);if(bucket)bucketNameDialog(bucket)}
function archiveBucketDialog(id){
  const bucket=buckets.find(x=>x.id===id);if(!bucket)return;
  closeBucketMenus($('#workBody'));
  const matching=tasks.filter(t=>t.work_bucket_id===id);
  const unfinished=matching.filter(t=>!t.completed_at).length;
  const completed=matching.filter(t=>!!t.completed_at).length;
  const pendingText=unfinished
    ?`${unfinished} offene Aufgabe${unfinished===1?'':'n'} ${unfinished===1?'wird':'werden'} nach <strong>Ohne Bucket</strong> verschoben.`
    :'Keine offenen Aufgaben müssen verschoben werden.';
  const completedText=completed
    ?`${completed} erledigte Aufgabe${completed===1?' bleibt':'n bleiben'} im Archiv.`
    :'';
  window.ISABELLA_APP?.openModal?.('Bucket entfernen?',`<div class="form work-bucket-editor">
    <p class="work-bucket-confirm-subject"><strong>${esc(bucket.name)}</strong></p>
    ${completedText?`<p>${completedText}</p>`:''}
    <p>${pendingText}</p>
    <p class="work-bucket-recoverable">Später wiederherstellbar.</p>
    <div class="work-bucket-dialog-actions"><button id="workBucketArchiveCancel" type="button" class="secondary">Abbrechen</button><button id="workBucketArchive" type="button" class="work-bucket-confirm-danger">Entfernen</button></div>
  </div>`);
  $('#workBucketArchiveCancel').onclick=()=>window.ISABELLA_APP?.closeModal?.();
  $('#workBucketArchive').onclick=()=>void archiveBucket(id);
}
async function archiveBucket(id){
  const button=$('#workBucketArchive');if(button)button.disabled=true;
  const {data,error}=await sb.rpc('minds_work_bucket_archive',{p_project_id:project.id,p_bucket_id:id});
  if(error||!Number.isInteger(Number(data))){
    if(button)button.disabled=false;
    setStatus('Bucket konnte nicht entfernt werden. Aufgaben wurden nicht gelöscht.');return;
  }
  window.ISABELLA_APP?.closeModal?.();
  await renderPlanner();setStatus('');
  setTimeout(()=>window.ISABELLA_SYNC_PULL_NOW?.(),0);
}

async function openArchivedBuckets(){
  if(!project)return;
  const {data:archived,error}=await sb.from('minds_work_buckets')
    .select('id,name,updated_at').eq('project_id',project.id).eq('archived',true)
    .order('updated_at',{ascending:false}).limit(100);
  if(error){setStatus('Archivierte Buckets konnten nicht geladen werden.');return}
  const ids=(archived||[]).map(b=>b.id);
  let history=[];
  if(ids.length){
    const {data,error:taskError}=await sb.from('isabella_tasks')
      .select('id,title,completed_at,work_bucket_id')
      .eq('project_id',project.id).in('work_bucket_id',ids).limit(1000);
    if(taskError){setStatus('Aufgabenverlauf konnte nicht geladen werden.');return}
    history=data||[];
  }
  const markup=archived?.length
    ?archived.map(bucket=>{
      const associated=history.filter(task=>task.work_bucket_id===bucket.id);
      const finished=associated.filter(task=>!!task.completed_at);
      const unfinished=associated.length-finished.length;
      const taskPreview=associated.slice(0,40).map(task=>
        `<li>${esc(task.title)} <small>${task.completed_at?'Erledigt':'Offen'}</small></li>`).join('');
      return `<section class="work-bucket-archive-item">
        <details><summary><strong>${esc(bucket.name)}</strong><small>${finished.length} erledigt${unfinished?', '+unfinished+' offen':''}</small></summary>
          ${associated.length?`<ul>${taskPreview}</ul>`:'<p>Keine zugeordneten Aufgaben.</p>'}
          ${associated.length>40?'<p>Weitere Aufgaben bleiben im Archiv erhalten.</p>':''}
        </details>
        <button type="button" data-work-restore-bucket="${bucket.id}">Wiederherstellen</button>
      </section>`;
    }).join('')
    :'<p>Keine archivierten Buckets vorhanden.</p>';
  window.ISABELLA_APP?.openModal?.('Archivierte Buckets',
    `<div class="work-bucket-archive">${markup}</div>`);
  $$('[data-work-restore-bucket]').forEach(button=>
    button.onclick=()=>void restoreArchivedBucket(button.dataset.workRestoreBucket,button));
}
async function restoreArchivedBucket(id,button){
  if(!project||!id)return;
  if(button)button.disabled=true;
  const {data,error}=await sb.rpc('minds_work_bucket_restore',
    {p_project_id:project.id,p_bucket_id:id});
  if(error||data!==true){
    if(button)button.disabled=false;
    setStatus('Bucket konnte nicht wiederhergestellt werden.');return;
  }
  window.ISABELLA_APP?.closeModal?.();
  await renderPlanner();setStatus('');
}

function checklistRows(items=[]){return (items||[]).map(x=>`<div class="work-check-row" data-check-id="${esc(x?.id||'')}"><input type="checkbox" data-work-check-done ${x?.done?'checked':''}><input data-work-check-text value="${esc(x?.text||'')}" placeholder="Checklistenpunkt"><button type="button" data-work-check-remove>×</button></div>`).join('')}
function bindChecklist(){$$('[data-work-check-remove]').forEach(b=>b.onclick=()=>b.closest('.work-check-row')?.remove())}
function attachmentEditorMarkup(){
  const existing=editingAttachments.map((a,i)=>`<div class="work-attachment-row">${a?.path&&String(a?.mime||'').startsWith('image/')?`<img ${cachedWorkUrl(a.path)?`src="${esc(cachedWorkUrl(a.path))}" data-loaded="1"`:''} data-work-edit-image="${esc(a.path)}" alt="">`:'<span>⌕</span>'}<div><strong>${esc(a?.name||'Anlage')}</strong><small>${a?.path?'gespeichert':'Teams-Referenz · Original noch nicht importiert'}</small></div></div>`).join('');
  const pending=pendingTaskFiles.map((f,i)=>`<div class="work-attachment-row is-pending"><span>＋</span><div><strong>${esc(f.name)}</strong><small>wird mit der Aufgabe gespeichert</small></div><button type="button" data-remove-pending="${i}">×</button></div>`).join('');
  return existing+pending||'<div class="work-attachment-empty">Noch keine Anlagen</div>';
}
function renderAttachmentEditor(){
  const box=$('#workTaskAttachments');if(!box)return;box.innerHTML=attachmentEditorMarkup();
  $$('[data-remove-pending]').forEach(b=>b.onclick=()=>{pendingTaskFiles.splice(Number(b.dataset.removePending),1);renderAttachmentEditor()});
  void hydratePlannerImages(box);
}
function editTask(task,bucketId){
  if(window.MINDS_TASK_DETAIL?.open){
    void window.MINDS_TASK_DETAIL.open({taskId:task?.id||null,projectId:project.id,
      bucketId:task?.work_bucket_id||bucketId||null,onUpdated:()=>renderPlanner()});return;
  }
  const assigneeOptions='<option value="">Nicht zugewiesen</option>'+team.map(p=>`<option value="${esc(p.id)}" ${p.id===task?.assignee_person_id?'selected':''}>${esc(p.name)}</option>`).join('')+
    (task?.assignee&&!task.assignee_person_id?`<option value="__legacy__" selected>Aus Bestand: ${esc(task.assignee)}</option>`:'');
  pendingTaskFiles=[];editingAttachments=[...taskAttachments(task||{})];
  const t=task||{title:'',due_date:'',start_date:'',priority:'normal',work_status:'not_started',assignee:'',notes:'',labels:[],checklist:[]},bucket=t.work_bucket_id||bucketId||'';
  window.ISABELLA_APP?.openModal?.(task?'Aufgabe':'Neue Aufgabe',`<div class="form work-task-form">
    <label class="work-task-title-field">Titel<input id="workTaskTitle" value="${esc(t.title||'')}"></label>
    <div class="work-task-grid"><label>Bucket<select id="workTaskBucket"><option value="">Ohne Bucket</option>${buckets.map(b=>`<option value="${b.id}" ${b.id===bucket?'selected':''}>${esc(b.name)}</option>`).join('')}</select></label><label>Status<select id="workTaskStatus"><option value="not_started" ${t.work_status==='not_started'?'selected':''}>Nicht begonnen</option><option value="in_progress" ${t.work_status==='in_progress'?'selected':''}>In Bearbeitung</option><option value="waiting" ${t.work_status==='waiting'?'selected':''}>Warten</option><option value="completed" ${t.work_status==='completed'?'selected':''}>Erledigt</option></select></label></div>
    <div class="work-task-grid"><label>Start<input id="workTaskStart" type="date" value="${esc(t.start_date||'')}"></label><label>Fällig<input id="workTaskDue" type="date" value="${esc(t.due_date||'')}"></label></div>
    <div class="work-task-grid"><label>Priorität<select id="workTaskPriority"><option value="low" ${t.priority==='low'?'selected':''}>Niedrig</option><option value="normal" ${t.priority==='normal'?'selected':''}>Normal</option><option value="important" ${t.priority==='important'?'selected':''}>Wichtig</option><option value="urgent" ${t.priority==='urgent'?'selected':''}>Dringend</option></select></label><label>Zuständig<select id="workTaskAssignee">${assigneeOptions}</select></label></div>
    <label>Labels<input id="workTaskLabels" value="${esc((Array.isArray(t.labels)?t.labels:[]).join(', '))}" placeholder="TGA, Bauherr, Freigabe"></label>
    <label>Notizen<textarea id="workTaskNotes" rows="4">${esc(t.notes||'')}</textarea></label>
    <div class="work-task-detail-section"><div class="work-check-head"><span>Checklist</span><button id="workAddCheck" type="button">＋ Punkt</button></div><div id="workChecklist">${checklistRows(t.checklist)}</div></div>
    <div class="work-task-detail-section"><div class="work-check-head"><span>Anlagen</span><button id="workAddAttachment" type="button">＋ Bild / Datei</button></div><input id="workTaskAttachmentInput" class="hidden" type="file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"><div id="workTaskAttachments"></div></div>
    <button id="workSaveTask" class="primary">Speichern</button>
    ${task?'<button id="workDeleteTask" class="secondary danger-text">Aufgabe löschen</button>':''}
  </div>`);
  bindChecklist();renderAttachmentEditor();
  $('#workAddCheck').onclick=()=>{const row=document.createElement('div');row.className='work-check-row';row.dataset.checkId=Math.random().toString(36).slice(2);row.innerHTML='<input type="checkbox" data-work-check-done><input data-work-check-text placeholder="Checklistenpunkt"><button type="button" data-work-check-remove>×</button>';$('#workChecklist').appendChild(row);bindChecklist()};
  const attachmentInput=$('#workTaskAttachmentInput');$('#workAddAttachment').onclick=()=>attachmentInput.click();attachmentInput.onchange=()=>{pendingTaskFiles.push(...[...(attachmentInput.files||[])]);attachmentInput.value='';renderAttachmentEditor()};
  $('#workSaveTask').onclick=()=>void saveTask(task);
  if(task)$('#workDeleteTask').onclick=()=>void deleteWorkTask(task);
}
async function deleteWorkTask(task){
  if(!task||!await window.TBA_FENSTER.ja('«'+task.title+'» löschen?',{text:'Zurückholen lässt sich die Aufgabe nicht.',knopf:'Löschen',gefahr:true}))return;
  const paths=taskAttachments(task).map(a=>a?.path).filter(Boolean);
  const {error}=await sb.from('isabella_tasks').delete().eq('id',task.id);
  if(error){setStatus('Die Aufgabe konnte nicht gelöscht werden.');return}
  if(paths.length)try{await sb.storage.from('minds-work').remove(paths)}catch{}
  window.ISABELLA_APP?.closeModal?.();await renderPlanner();setTimeout(()=>window.ISABELLA_SYNC_PULL_NOW?.(),0);
}
async function saveTask(existing){
  const title=$('#workTaskTitle').value.trim();if(!title)return;const status=$('#workTaskStatus').value,targetBucket=$('#workTaskBucket').value||null;
  const checklist=$$('.work-check-row').map(r=>({id:r.dataset.checkId||Math.random().toString(36).slice(2),text:r.querySelector('[data-work-check-text]').value.trim(),done:r.querySelector('[data-work-check-done]').checked})).filter(x=>x.text);
  const sameBucket=!!existing&&(existing.work_bucket_id||null)===targetBucket;
  const workOrder=sameBucket&&Number(existing.work_sort_order||0)>0
    ?Number(existing.work_sort_order)
    :Math.max(0,...tasks.filter(x=>x.id!==existing?.id&&(x.work_bucket_id||null)===targetBucket).map(x=>Number(x.work_sort_order||0)))+10;
  const selectedPerson=$('#workTaskAssignee').value;
  const chosen=team.find(p=>p.id===selectedPerson)||null;
  const oldAssignee=selectedPerson==='__legacy__'?existing?.assignee||null:null;
  const row={title,project_id:project.id,work_bucket_id:targetBucket,work_sort_order:workOrder,work_status:status,priority:$('#workTaskPriority').value,start_date:$('#workTaskStart').value||null,due_date:$('#workTaskDue').value||null,assignee:chosen?.name||oldAssignee,assignee_person_id:chosen?.id||null,labels:$('#workTaskLabels').value.split(',').map(x=>x.trim()).filter(Boolean),notes:$('#workTaskNotes').value,checklist,completed_at:status==='completed'?(existing?.completed_at||new Date().toISOString()):null,updated_at:new Date().toISOString()};
  let savedId=existing?.id||null,error=null;
  if(existing)({error}=await sb.from('isabella_tasks').update(row).eq('id',existing.id));
  else{const res=await sb.from('isabella_tasks').insert({...row,sort_order:tasks.length*10}).select('id').single();error=res.error;savedId=res.data?.id||null}
  if(error||!savedId){setStatus('Die Aufgabe konnte nicht gespeichert werden.');return}
  if(pendingTaskFiles.length){
    const session=await getSession(),next=[...editingAttachments];
    if(session){
      for(const file of pendingTaskFiles){
        const path=`${session.user.id}/${project.client_key}/tasks/${savedId}/${Date.now()}-${Math.random().toString(36).slice(2,7)}-${safeName(file.name)}`;
        const {error:ue}=await sb.storage.from('minds-work').upload(path,file,{contentType:file.type||'application/octet-stream',upsert:false});
        if(!ue)next.push({id:Math.random().toString(36).slice(2),name:file.name,path,mime:file.type||'application/octet-stream',size:file.size,created_at:new Date().toISOString()});
      }
      await sb.from('isabella_tasks').update({attachments:next,updated_at:new Date().toISOString()}).eq('id',savedId);
    }
  }
  pendingTaskFiles=[];editingAttachments=[];window.ISABELLA_APP?.closeModal?.();await renderPlanner();setTimeout(()=>window.ISABELLA_SYNC_PULL_NOW?.(),0);
}

async function loadThreads(gilt=()=>true){
  const {data,error}=await sb.from('minds_work_threads')
    .select('id,project_id,conversation_id,title,summary,status,capability_profile,sort_order,last_activity_at,updated_at,metadata')
    .eq('project_id',project.id).in('status',['active','archived'])
    .order('sort_order',{ascending:true}).order('updated_at',{ascending:false});
  if(!gilt())return;if(error)throw error;let liste=data||[];
  const ids=liste.map(x=>x.conversation_id).filter(Boolean);
  if(ids.length){
    const {data:msgs}=await sb.from('conversation_messages')
      .select('conversation_id,role,content,created_at')
      .in('conversation_id',ids).in('role',['user','assistant'])
      .order('created_at',{ascending:false}).limit(240);
    const latest=new Map();
    for(const m of msgs||[])if(!latest.has(m.conversation_id))latest.set(m.conversation_id,m);
    liste=liste.map(t=>({...t,preview:latest.get(t.conversation_id)||null}));
  }
  if(gilt())threads=liste;
}
function threadDate(value){
  if(!value)return '';
  try{return new Date(value).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:new Date(value).getFullYear()!==new Date().getFullYear()?'2-digit':undefined})}catch{return''}
}
function threadError(message){
  const el=$('#workThreadEditorError');if(el)el.textContent=message||'';
  else if(message)setStatus(message);
}
async function renderThreads(){
  const gilt=laufFuer('threads');await loadThreads(gilt);if(!gilt())return;
  const active=threads.filter(x=>x.status==='active'),archived=threads.filter(x=>x.status==='archived');
  if(activeThreadId&&active.some(x=>x.id===activeThreadId)){await renderThreadConversation(activeThreadId);return}
  activeThreadId=null;
  const body=$('#workBody');
  body.innerHTML=`<div class="work-threads">
    <div class="work-desktop-toolbar"><div><strong>Threads</strong><p class="small">${esc(KI('Private Gespräche mit {wem} zu einem Thema. Nur du siehst sie; {wer} kennt dabei das Projekt '))}${esc(project.name)}.</p></div><div class="work-thread-toolbar-actions">${archived.length?`<button data-work-archived>Archiviert · ${archived.length}</button>`:''}<button data-work-new-thread>＋ Thread</button></div></div>
    <div class="work-thread-list">${active.map(t=>{
      const preview=String(t.preview?.content||t.summary||'').trim();
      const at=t.last_activity_at||t.preview?.created_at||t.updated_at;
      return `<div class="work-thread-row">
        <button class="work-thread-card" data-work-thread="${t.id}">
          <span class="work-thread-card-main"><strong>${esc(t.title)}</strong><span>${esc(preview?workPlainPreview(preview).slice(0,150):'Noch kein Gespräch')}</span></span>
          <span class="work-thread-card-meta">${esc(threadDate(at))}<b>›</b></span>
        </button>
        <button class="work-thread-more" data-work-thread-actions="${t.id}" aria-label="Optionen für ${esc(t.title)}">•••</button>
      </div>`;
    }).join('')||'<div class="work-empty work-empty-wide">Noch keine Threads in diesem Projekt.</div>'}</div>
  </div>`;
  $('[data-work-new-thread]')?.addEventListener('click',createThread);
  $('[data-work-archived]')?.addEventListener('click',openArchivedThreads);
  $$('[data-work-thread]').forEach(b=>b.onclick=()=>{activeThreadId=b.dataset.workThread;void renderThreads()});
  $$('[data-work-thread-actions]').forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();openThreadActions(threads.find(x=>x.id===b.dataset.workThreadActions))});
}
function openThreadEditor(thread=null){
  const isRename=!!thread;
  window.ISABELLA_APP?.openModal?.(isRename?'Thread umbenennen':'Neuer Thread',`<div class="form work-thread-editor">
    <label>Name<input id="workThreadName" maxlength="160" value="${esc(thread?.title||'')}" placeholder="z. B. Lichtplanung"></label>
    <div id="workThreadEditorError" class="human-inline-error"></div>
    <button id="workThreadSave" class="primary">${isRename?'Namen speichern':'Thread anlegen'}</button>
  </div>`);
  const input=$('#workThreadName');input?.focus();input?.select();
  $('#workThreadSave').onclick=()=>void saveThreadName(thread);
  input?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();void saveThreadName(thread)}});
}
async function saveThreadName(thread){
  const title=String($('#workThreadName')?.value||'').trim();
  if(!title){threadError('Geben Sie dem Thread einen Namen.');return}
  threadError('');
  if(thread){
    const {error}=await sb.rpc('minds_rename_work_thread',{p_thread_id:thread.id,p_title:title});
    if(error){threadError(error.code==='23505'?'Es gibt schon einen Thread mit diesem Namen.':'Der Name konnte nicht geändert werden.');return}
  }else{
    const order=(threads.reduce((m,x)=>Math.max(m,Number(x.sort_order||0)),0)||0)+10;
    const {data,error}=await sb.from('minds_work_threads').insert({project_id:project.id,title,sort_order:order,metadata:{source:'work_ui'}}).select('id').single();
    if(error){threadError(error.code==='23505'?'Es gibt schon einen Thread mit diesem Namen.':'Der Thread konnte nicht angelegt werden.');return}
    activeThreadId=data.id;
  }
  window.ISABELLA_APP?.closeModal?.();setStatus('');await renderThreads();
}
function createThread(){openThreadEditor(null)}
function openThreadActions(thread){
  if(!thread)return;
  window.ISABELLA_APP?.openModal?.(thread.title,`<div class="work-thread-action-sheet">
    <button id="workThreadRename" class="secondary">Umbenennen</button>
    <button id="workThreadArchive" class="secondary danger-text">Archivieren</button>
    <p class="small">Archivieren nimmt ihn aus der Liste; das Gespräch bleibt erhalten und lässt sich wiederherstellen.</p>
  </div>`);
  $('#workThreadRename').onclick=()=>openThreadEditor(thread);
  $('#workThreadArchive').onclick=()=>confirmArchiveThread(thread);
}
function confirmArchiveThread(thread){
  window.ISABELLA_APP?.openModal?.('Thread archivieren',`<div class="confirm-copy">„${esc(thread.title)}“ archivieren? Das Gespräch bleibt erhalten.</div><div class="confirm-actions"><button id="workThreadArchiveCancel" class="secondary">Abbrechen</button><button id="workThreadArchiveConfirm" class="primary">Archivieren</button></div>`);
  $('#workThreadArchiveCancel').onclick=()=>window.ISABELLA_APP?.closeModal?.();
  $('#workThreadArchiveConfirm').onclick=()=>void setThreadStatus(thread,'archived');
}
async function setThreadStatus(thread,status){
  const {error}=await sb.rpc('minds_set_work_thread_status',{p_thread_id:thread.id,p_status:status});
  if(error){
    setStatus(error.code==='23505'?'Wiederherstellen geht nicht: Es gibt schon einen Thread mit diesem Namen.':'Der Thread konnte nicht aktualisiert werden.');
    return;
  }
  if(status==='archived'&&activeThreadId===thread.id)activeThreadId=null;
  window.ISABELLA_APP?.closeModal?.();setStatus('');await renderThreads();
}
function openArchivedThreads(){
  const archived=threads.filter(x=>x.status==='archived');
  window.ISABELLA_APP?.openModal?.('Archivierte Threads',`<div class="work-thread-archive-list">${archived.map(t=>`<div class="work-thread-archive-row"><div><strong>${esc(t.title)}</strong><span>${esc(threadDate(t.last_activity_at||t.updated_at))}</span></div><div><button class="secondary" data-thread-archive-rename="${t.id}">Umbenennen</button><button class="secondary" data-thread-restore="${t.id}">Wiederherstellen</button></div></div>`).join('')||'<div class="small">Keine archivierten Threads.</div>'}</div>`);
  $$('[data-thread-archive-rename]').forEach(b=>b.onclick=()=>openThreadEditor(threads.find(x=>x.id===b.dataset.threadArchiveRename)));
  $$('[data-thread-restore]').forEach(b=>b.onclick=()=>void setThreadStatus(threads.find(x=>x.id===b.dataset.threadRestore),'active'));
}
async function ensureThreadConversation(thread){
  if(thread.conversation_id)return thread.conversation_id;
  const {data,error}=await sb.rpc('minds_ensure_work_thread_conversation',{p_thread_id:thread.id});
  if(error||!data)throw error||new Error('Das Gespräch konnte nicht geöffnet werden.');
  thread.conversation_id=String(data);return thread.conversation_id;
}
async function loadThreadMessages(thread){
  const cid=await ensureThreadConversation(thread);
  const {data,error}=await sb.from('conversation_messages')
    .select('client_key,role,content,created_at,metadata')
    .eq('conversation_id',cid).in('role',['user','assistant'])
    .order('created_at',{ascending:true}).limit(400);
  if(error)throw error;return data||[];
}
function threadArtifactLabel(kind){return ({docx:'WORD',pdf:'PDF',xlsx:'EXCEL',pptx:'POWERPOINT',csv:'CSV',zip:'ZIP',html:'HTML',txt:'TXT',json:'JSON',image:'IMAGEN'}[String(kind||'')]||String(kind||'ARCHIVO').toUpperCase())}
function cleanThreadDeliverableText(text,artifacts=[]){
  let out=String(text||'');
  if(!Array.isArray(artifacts)||!artifacts.length)return out;
  out=out.replace(/^\s*[-*]\s*\[[^\]\n]+\]\(sandbox:\/mnt\/data\/[^)]+\)\s*$/gmi,'');
  out=out.replace(/\[[^\]\n]+\]\(sandbox:\/mnt\/data\/[^)]+\)/gi,'');
  out=out.replace(/\(?sandbox:\/mnt\/data\/[^\s)]+\)?/gi,'');
  out=out.replace(/^\s*[-*]\s*$/gm,'');
  return out.replace(/\n{3,}/g,'\n\n').trim();
}
function threadArtifactGroups(artifacts=[]){
  const items=(Array.isArray(artifacts)?artifacts:[]).filter(x=>x?.storage_path);
  const hasMaterial=items.some(x=>String(x?.kind||'')!=='image');
  return {previews:hasMaterial?items.filter(x=>String(x?.kind||'')==='image'):[],deliverables:hasMaterial?items.filter(x=>String(x?.kind||'')!=='image'):items};
}
function threadMessageMarkup(m){
  const role=m.role==='user'?'user':'assistant';
  const sources=Array.isArray(m.metadata?.sources)?m.metadata.sources:[];
  const artifacts=Array.isArray(m.metadata?.artifacts)?m.metadata.artifacts:[];
  const groups=threadArtifactGroups(artifacts),copy=cleanThreadDeliverableText(m.content,artifacts);
  const previews=groups.previews.length?`<div class="work-thread-previews">${groups.previews.slice(0,2).map(a=>`<button type="button" data-thread-artifact-preview="${esc(a.storage_path)}" aria-label="Vorschau öffnen"><img data-thread-artifact-image="${esc(a.storage_path)}" alt="Vorschau des Dokuments"></button>`).join('')}</div>`:'';
  const deliverables=groups.deliverables.length?`<div class="work-thread-artifacts">${groups.deliverables.slice(0,8).map(a=>a?.storage_path?`<a href="#" data-thread-artifact="${esc(a.storage_path)}"><span>${esc(threadArtifactLabel(a.kind))}</span>${esc(a.title||'Datei')}</a>`:'').join('')}</div>`:'';
  // Messages Claude saved through the Window connector carry their author.
  const author=m.metadata?.source==='claude_connector'&&role==='assistant'?'<div class="work-thread-author">Claude</div>':'';
  const anhaenge=role==='user'&&Array.isArray(m.metadata?.attachments)&&m.metadata.attachments.length?`<div class="work-thread-anhaenge-verlauf">${m.metadata.attachments.slice(0,3).map(a=>{
    const pfad=String(a?.path||''),name=String(a?.name||'Datei');if(!pfad)return '';
    if(String(a?.mime||'').startsWith('image/'))return `<button type="button" class="work-thread-anhang-bild" data-thread-upload-open="${esc(pfad)}" aria-label="${esc(name)} öffnen"><img data-thread-upload="${esc(pfad)}" alt="${esc(name)}"></button>`;
    return `<a href="#" class="work-thread-anhang-datei" data-thread-upload-file="${esc(pfad)}">${esc(name)}</a>`;
  }).join('')}</div>`:'';
  // App notices (Bestätigt, Verworfen, Keine Antwort möglich) are system lines, not Romy (08.11.2026).
  if(role==='assistant'&&m.metadata?.author==='system')return `<article class="work-thread-message assistant is-event"><div class="work-thread-message-copy">${esc(m.content||'')}</div></article>`;
  // Entwurfskarte (01.12.2026): eine Nachricht, die die Person selbst verschickt, über der Erklärung.
  const entwurf=role==='assistant'?(window.TBA_ENTWURF?.html?.(m.metadata?.message_draft,{am:m.created_at})||''):'';
  return `<article class="work-thread-message ${role}${author?' from-claude':''}">${author}${anhaenge}${entwurf}${copy?`<div class="work-thread-message-copy">${window.ISABELLA_APP?.formatMessageText?.(copy)||esc(copy).replace(/\n/g,'<br>')}</div>`:''}${previews}${deliverables}${sources.length?`<details><summary>Quellen</summary>${sources.slice(0,6).map(s=>`<div class="small">${esc(s.title||s.url||'Fuente')}</div>`).join('')}</details>`:''}${!OFFICE&&role==='assistant'&&!sources.length&&!author?'<div class="work-thread-source-boundary">Esta respuesta no incluye fuentes citadas verificables.</div>':''}${role==='assistant'&&m.metadata?.incomplete_response?`<div class="message-incomplete">Antwort unterbrochen. Der Text ist unvollständig.<button type="button" data-thread-continue="${esc(m.client_key||m.id||'')}">Antwort fortsetzen</button></div>`:''}</article>`;
}
async function hydrateThreadUploads(root){
  const bucket=window.ISABELLA_APP?.chatUploads?.bucket?.()||'isabella-uploads';
  const nodes=[...root.querySelectorAll?.('[data-thread-upload],[data-thread-upload-file]')||[]].filter(n=>!n.dataset.geladen);
  await Promise.all(nodes.map(async node=>{
    try{
      const pfad=String(node.dataset.threadUpload||node.dataset.threadUploadFile||'');if(!pfad)return;
      const {data}=await sb.storage.from(bucket).createSignedUrl(pfad,3600);if(!data?.signedUrl)return;
      node.dataset.geladen='1';
      if(node.matches('img')){node.src=data.signedUrl;const b=node.closest('[data-thread-upload-open]');if(b)b.onclick=()=>window.open(data.signedUrl,'_blank','noopener')}
      else{node.href=data.signedUrl;node.target='_blank';node.rel='noopener'}
    }catch{}
  }));
}
async function hydrateThreadArtifacts(root=document){
  void hydrateThreadUploads(root);
  const files=[...root.querySelectorAll?.('[data-thread-artifact]')||[]],images=[...root.querySelectorAll?.('[data-thread-artifact-image]')||[]];
  await Promise.all([...files,...images].map(async node=>{
    try{
      const path=String(node.dataset.threadArtifact||node.dataset.threadArtifactImage||'');if(!path)return;
      const {data}=await sb.storage.from('minds-artifacts').createSignedUrl(path,3600);if(!data?.signedUrl)return;
      if(node.matches('img')){
        node.src=data.signedUrl;
        const button=node.closest('[data-thread-artifact-preview]');
        if(button)button.onclick=()=>window.open(data.signedUrl,'_blank','noopener');
      }else{node.href=data.signedUrl;node.target='_blank';node.rel='noopener'}
    }catch{}
  }));
}
// Ephemeral transport/presentation state, never a persisted epistemic fact.
const threadInFlight=new Set();
// Anhänge, die im Thread auf das Senden warten (01.12.2026): höchstens drei wie im Chat, nur im Speicher der Seite.
const threadAnhaenge=new Map(),threadAnhangUrls=new Map();
function threadFeldHoehe(feld){
  if(!feld)return;
  const max=Math.max(120,Math.min(Math.round((window.innerHeight||800)*.4),320));
  feld.style.height='auto';feld.style.height=Math.min(feld.scrollHeight+2,max)+'px';
  feld.style.overflowY=feld.scrollHeight+2>max?'auto':'hidden';
}
function threadAnhaengeDazu(id,dateien){
  const erlaubt=window.ISABELLA_APP?.chatUploads?.supported||(()=>true);
  const neu=(dateien||[]).filter(f=>erlaubt(f));
  if((dateien||[]).length&&!neu.length){setThreadProgress(id,'error','Dieses Format wird noch nicht unterstützt. Möglich sind PDF, Office-Dokumente, Text, CSV, JSON oder Bilder.');return}
  const vorher=threadAnhaenge.get(id)||[],alle=[...vorher,...neu];
  if(alle.length>3)setThreadProgress(id,'error','Höchstens drei Anhänge pro Nachricht.');
  threadAnhaenge.set(id,alle.slice(0,3));
  threadAnhaengeZeichnen(id);
}
function threadAnhaengeLeeren(id){
  for(const f of threadAnhaenge.get(id)||[]){const u=threadAnhangUrls.get(f);if(u)URL.revokeObjectURL(u);threadAnhangUrls.delete(f)}
  threadAnhaenge.delete(id);threadAnhaengeZeichnen(id);
}
function threadAnhaengeZeichnen(id){
  const box=$('#workThreadAttachments');if(!box||activeThreadId!==id)return;
  const liste=threadAnhaenge.get(id)||[];
  box.hidden=!liste.length;
  box.innerHTML=liste.map((f,i)=>{
    const name=esc(f.name||'Datei'),weg=`<button type="button" data-thread-anhang-weg="${i}" aria-label="${name} entfernen">×</button>`;
    if(window.TBA_ZWISCHENABLAGE?.istBild?.(f)){
      let u=threadAnhangUrls.get(f);if(!u){u=URL.createObjectURL(f);threadAnhangUrls.set(f,u)}
      return `<div class="work-thread-anhang-wartet is-bild"><img src="${esc(u)}" alt="${name}">${weg}</div>`;
    }
    return `<div class="work-thread-anhang-wartet"><span>${name}</span>${weg}</div>`;
  }).join('');
  box.querySelectorAll('[data-thread-anhang-weg]').forEach(b=>b.onclick=()=>{
    const liste2=[...(threadAnhaenge.get(id)||[])],[f]=liste2.splice(Number(b.dataset.threadAnhangWeg),1);
    const u=f&&threadAnhangUrls.get(f);if(u)URL.revokeObjectURL(u);if(f)threadAnhangUrls.delete(f);
    threadAnhaenge.set(id,liste2);threadAnhaengeZeichnen(id);
  });
}
// Wartezeit sichtbar (08.12.2026, Gari: «que en el tiempo de espera uno va viendo lo que la IA hace»): unter dem Schritt
// von jetzt eine Zeile mit den erledigten Schritten dieses Zugs (höchstens vier). Die Texte kommen aus ai.js (label: jetzt,
// done: erledigt), nie vom Modell; «Gelesen» unter der Frage, sobald der Server sie hat.
let threadProgress={id:null,phase:'',label:'',schritte:[],jetzt:null};
const threadSchritteText=p=>(p.schritte||[]).map(t=>'✓ '+t).join(' · ');
function setThreadProgress(id,phase,label,done=''){
  const vorher=threadProgress.id===id?threadProgress:{schritte:[],jetzt:null};
  let schritte=phase==='thinking'?(vorher.schritte||[]).slice():[];
  const j=vorher.jetzt;
  if(phase==='thinking'&&j&&j.label!==label&&j.done&&schritte[schritte.length-1]!==j.done)schritte=[...schritte,j.done].slice(-4);
  threadProgress={id,phase,label,schritte,jetzt:phase==='thinking'?{label,done:String(done||'')}:null};
  const node=$('#workThreadProgress');
  if(node&&activeThreadId===id){
    node.textContent=label;
    node.hidden=!label;
    node.dataset.phase=phase;
  }
  const liste=$('#workThreadSchritte');
  if(liste&&activeThreadId===id){const t=threadSchritteText(threadProgress);liste.textContent=t;liste.hidden=!t}
  const form=$('#workThreadForm');
  if(form&&activeThreadId===id)form.classList.toggle('is-busy',threadInFlight.has(id));
}
function threadGelesen(id){
  if(activeThreadId!==id)return;
  const fragen=document.querySelectorAll('#workThreadLog .work-thread-message.user'),frage=fragen[fragen.length-1];if(!frage)return;
  document.getElementById('workThreadGelesen')?.remove();
  const g=document.createElement('div');g.id='workThreadGelesen';g.className='chat-gelesen';g.textContent='Gelesen';
  frage.after(g);setTimeout(()=>{g.classList.add('is-weg');setTimeout(()=>g.remove(),400)},4000);
}
// Projektakte (German): the topic's Themenblatt as written by Claude through the Window connector.
function akteDate(iso){const m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+'.'+m[2]+'.'+m[1]:''}
function themenblattMarkup(thread){
  const t=thread?.metadata?.themenblatt;if(!t||!t.stand)return '';
  const items=(arr,fn)=>Array.isArray(arr)&&arr.length?'<ul>'+arr.map(x=>'<li>'+fn(x)+'</li>').join('')+'</ul>':'';
  const decisions=items(t.entscheidungen,e=>esc((e.datum?akteDate(e.datum)+' · ':'')+e.text)+(e.quelle?' <small>'+esc(e.quelle)+'</small>':'')+(e.bestaetigt?'':' <em>vorgeschlagen</em>'));
  let open=true;try{open=localStorage.getItem('minds-themenblatt-open')!=='0'}catch{}
  return `<details class="work-themenblatt"${open?' open':''}><summary><span>Themenblatt</span><small>${esc(['aktualisiert '+akteDate(t.aktualisiert_am),t.aktualisiert_von].filter(Boolean).join(' · '))}</small></summary>
    <div class="work-themenblatt-body"><p class="work-themenblatt-stand">${esc(t.stand)}</p>
    ${decisions?'<h4>Entscheidungen</h4>'+decisions:''}
    ${items(t.offene_fragen,x=>esc(x))?'<h4>Offene Fragen</h4>'+items(t.offene_fragen,x=>esc(x)):''}
    ${items(t.naechste_schritte,x=>esc(x))?'<h4>Nächste Schritte</h4>'+items(t.naechste_schritte,x=>esc(x)):''}
    ${Array.isArray(t.dokumente)&&t.dokumente.length?'<p class="work-themenblatt-docs"><small>Dokumente: '+esc(t.dokumente.map(d=>d?.name||d).join(', '))+'</small></p>':''}</div></details>`;
}
// Remember whether Gari keeps the Themenblatt open or folded (toggle does not bubble, so capture it).
document.addEventListener?.('toggle',event=>{const el=event.target;if(el?.classList?.contains('work-themenblatt'))try{localStorage.setItem('minds-themenblatt-open',el.open?'1':'0')}catch{}},true);
function claudeContinueUrl(thread){
  return 'https://claude.ai/new?q='+encodeURIComponent('Setze im TBA Office das Projekt '+project.name+', Thema «'+thread.title+'» fort: Öffne das Thema und sag mir, wo wir stehen.');
}
async function renderThreadConversation(id){
  const thread=threads.find(x=>x.id===id);if(!thread){activeThreadId=null;await renderThreads();return}
  const body=$('#workBody');body.innerHTML='<div class="surface-loading">Thread wird geöffnet …</div>';
  try{
    const messages=await loadThreadMessages(thread);if(view!=='threads'||activeThreadId!==id)return;
    body.innerHTML=`<section class="work-thread-conversation">
      <header class="work-thread-head"><button data-thread-back class="text-btn">‹ Threads</button><div><strong>${esc(thread.title)}</strong><span>${esc(project.name)}</span></div>${OFFICE?'':`<a class="work-thread-claude" href="${esc(claudeContinueUrl(thread))}" target="_blank" rel="noopener" title="Abrir este tema en Claude con el conector Window">In Claude fortsetzen</a>`}<button data-thread-actions class="work-thread-head-more" aria-label="Thread-Optionen">•••</button></header>
      ${themenblattMarkup(thread)}<div class="work-thread-log" id="workThreadLog">${messages.map(threadMessageMarkup).join('')||'<div class="work-thread-empty">Dieser Thread ist noch leer. Stellen Sie die erste Frage.</div>'}</div>
      <div class="work-thread-compose-region"><div id="workThreadProgress" class="chat-activity work-thread-progress" role="status" aria-live="polite" data-phase="${esc(threadProgress.phase)}" ${threadProgress.id===thread.id&&threadProgress.label?'':'hidden'}>${threadProgress.id===thread.id?esc(threadProgress.label):''}</div><div id="workThreadSchritte" class="work-thread-schritte" aria-label="Erledigte Schritte" ${threadProgress.id===thread.id&&threadSchritteText(threadProgress)?'':'hidden'}>${threadProgress.id===thread.id?esc(threadSchritteText(threadProgress)):''}</div><div class="work-thread-anhaenge" id="workThreadAttachments" hidden></div><form class="work-thread-composer ${threadInFlight.has(thread.id)?'is-busy':''}" id="workThreadForm"><textarea id="workThreadInput" rows="1" placeholder="${esc(KI('{name} fragen: '))}${esc(thread.title)} …"></textarea><button type="button" class="work-thread-anhang" id="workThreadAttach" aria-label="Bild oder Datei anhängen" title="Bild oder Datei anhängen (auch mit Strg+V)"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m21.4 11.6-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/></svg></button><input type="file" id="workThreadFile" multiple hidden accept="image/*,.pdf,.txt,.md,.csv,.json,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.eml"><button class="send" aria-label="Senden"><svg class="chat-ui-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 19V5m-6 6 6-6 6 6"/></svg></button></form></div>
    </section>`;
    $('[data-thread-back]').onclick=()=>{activeThreadId=null;void renderThreads()};
    $('[data-thread-actions]').onclick=()=>openThreadActions(thread);
    $('#workThreadForm').onsubmit=e=>{e.preventDefault();void sendThreadMessage(thread)};
    $$('[data-thread-continue]').forEach(button=>button.onclick=()=>{
      const i=messages.findIndex(m=>(m.client_key||m.id)===button.dataset.threadContinue);
      if(i<0)return;
      const preceding=messages.slice(0,i).reverse().find(m=>m.role==='user');
      const original=String(preceding?.content||'').slice(0,900);
      void sendThreadMessage(thread,OFFICE?'Setze deine letzte Antwort dort fort, wo sie unterbrochen wurde, ohne den schon geschriebenen Teil zu wiederholen. Ursprüngliche Frage: '+original:'Setze deine vorherige Antwort dort fort, wo sie unterbrochen wurde, ohne Bereits-Geschriebenes zu wiederholen. Ursprüngliche Frage: '+original);
    });
    $('#workThreadInput')?.addEventListener('keydown',e=>{
      if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('#workThreadForm')?.requestSubmit()}
    });
    // Gari (01.12.2026): das Feld wächst mit dem Text wie im Chat; Strg+V legt einen Bildschirmausschnitt bereit.
    $('#workThreadInput')?.addEventListener('input',e=>threadFeldHoehe(e.target));
    $('#workThreadInput')?.addEventListener('paste',e=>{
      const bilder=window.TBA_ZWISCHENABLAGE?.bilder?.(e)||[];
      if(!bilder.length)return;
      e.preventDefault();threadAnhaengeDazu(thread.id,bilder);
    });
    $('#workThreadAttach')?.addEventListener('click',()=>$('#workThreadFile')?.click());
    $('#workThreadFile')?.addEventListener('change',e=>{const f=[...(e.target.files||[])];e.target.value='';threadAnhaengeDazu(thread.id,f)});
    threadAnhaengeZeichnen(thread.id);
    void hydrateThreadArtifacts(body);
    requestAnimationFrame(()=>{const log=$('#workThreadLog');if(log)log.scrollTop=log.scrollHeight});
  }catch(e){console.error(e);if(view==='threads'&&activeThreadId===id)body.innerHTML='<div class="work-empty">Dieser Thread konnte nicht geöffnet werden.</div>'}
}
async function sendThreadMessage(thread,overrideMessage=null){
  if(threadInFlight.has(thread.id))return;
  const input=$('#workThreadInput'),typed=String(overrideMessage??input?.value??'').trim();
  const files=overrideMessage===null?[...(threadAnhaenge.get(thread.id)||[])]:[];
  if(!typed&&!files.length)return;
  const message=typed||(files.every(f=>window.TBA_ZWISCHENABLAGE?.istBild?.(f))?'Ich sende dir dieses Bild.':'Ich sende dir diese Datei.');
  threadInFlight.add(thread.id);
  if(input){input.disabled=true;if(overrideMessage===null){input.value='';threadFeldHoehe(input)}}
  let attachments=[];
  if(files.length){
    setThreadProgress(thread.id,'sending',files.length===1?'Anhang wird hochgeladen …':'Anhänge werden hochgeladen …');
    try{attachments=await window.ISABELLA_APP.chatUploads.upload(files)}
    catch(e){
      setThreadProgress(thread.id,'error',e?.message||'Der Anhang konnte nicht hochgeladen werden.');
      threadInFlight.delete(thread.id);
      if(input){input.disabled=false;if(!input.value){input.value=typed;threadFeldHoehe(input)}}
      return;
    }
    threadAnhaengeLeeren(thread.id);
  }
  const requestId=crypto.randomUUID();
  // Un solo motor (Gari, 28.11.2026): der Thread läuft auf demselben Motor wie der Chat mit Romy (isabella-chat).
  // Frage und Antwort schreibt der Server in das Gespräch des Threads (der Browser darf im Office nur eigene Züge
  // schreiben); die Seite schickt die Frage mit einer Anfrage-ID und lädt danach das Gespräch neu.
  setThreadProgress(thread.id,'sending','📨 Nachricht wird gesendet …');
  try{
    await ensureThreadConversation(thread);
    if(activeThreadId===thread.id&&view==='threads'){
      const log=$('#workThreadLog');
      if(log){log.querySelector('.work-thread-empty')?.remove();log.insertAdjacentHTML('beforeend',threadMessageMarkup({role:'user',content:message,metadata:{attachments}}));void hydrateThreadArtifacts(log);log.scrollTop=log.scrollHeight}
    }
    const state=window.ISABELLA_APP?.getState?.()||{};
    const result=await window.ISABELLA_AI.ask(message,state,{
      workThread:{id:thread.id,project:project.name},
      durableRequestId:requestId,attachments,
      onProgress:event=>{if(event?.phase==='reading')threadGelesen(thread.id);if(event?.label)setThreadProgress(thread.id,'thinking',String(event.label),event.done)},
      onTextDelta:()=>setThreadProgress(thread.id,'thinking',KI('✍️ {Wer} schreibt …'),'Antwort geschrieben')
    });
    const reply=String(result?.reply||result?.streamed_text||'').trim();
    const proposal=result?.proposal||(Array.isArray(result?.proposals)?result.proposals[0]:null);
    if(attachments.length)await window.ISABELLA_APP.chatUploads.remember?.(requestId,attachments);
    await sb.from('minds_work_threads').update({last_activity_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq('id',thread.id);
    setThreadProgress(thread.id,'received',result?.incomplete?'Teilantwort erhalten. Sie können sie fortsetzen.':reply?'Antwort erhalten.':'Anfrage bearbeitet; es kam keine Textantwort.');
    setStatus('');
    if(activeThreadId===thread.id&&view==='threads')await renderThreads();
    if(proposal&&!result?.incomplete)window.MINDS_PROPOSALS?.edit?.(proposal);
  }catch(e){
    console.error(e);
    if(attachments.length)await window.ISABELLA_APP.chatUploads.remember?.(requestId,attachments);
    setThreadProgress(thread.id,'error','Die Antwort wurde nicht abgeschlossen. Bitte vor dem erneuten Senden den Verlauf prüfen: Die Nachricht könnte gespeichert sein.');
    if(activeThreadId===thread.id&&view==='threads')await renderThreads();
  }finally{
    threadInFlight.delete(thread.id);
    $('#workThreadForm')?.classList.remove('is-busy');
    const field=$('#workThreadInput');if(field)field.disabled=false;
  }
}

// Eine Liste eines Projekts öffnen, von außerhalb von Work (07.12.2026, «Braucht Sie»: «In der Liste ansehen»). Eine schon
// offene Seite der Listen wird vorher gespeichert und lädt mit der Liste neu.
function openListe(key,liste,zeile=''){
 if(!key||!/^[a-z]{3,30}$/.test(String(liste||'')))return;
 listenZiel={liste:String(liste),zeile:String(zeile||'')};
 const offen=$$('#workToolHost [data-work-tool-pane="listen"] iframe');
 if(!offen.length){window.MINDS_WORK.open(key,'listen');return}
 void Promise.all(offen.map(f=>flushToolFrame(f).then(()=>f.remove()))).then(()=>window.MINDS_WORK.open(key,'listen'));
}
/* Ein Werkzeug eines Projekts mit einem Ziel öffnen, von außerhalb von Work (23.12.2026, karten-platz.js: aus der Karte einer Aufgabe). Ziele wie bei
   den Reitern: Ausgabe, Eingang, Gespräch oder Vorgang im Austausch, eine Mappe, der Ablauf der Listen. Ein ausgeblendeter Abschnitt kommt dazu. */
function oeffneWerkzeug(key,kind,ziel=null){
 if(!key||!(isToolView(kind)||['desktop','knowledge','planner','overview'].includes(kind)))return;
 if(ziel){if(kind==='austausch')austauschZiel=ziel;else if(kind==='skizzen')skizzenZiel=ziel;else if(kind==='listen'&&ziel.ablauf)listenAblauf=ziel.ablauf;else if(ziel.id)rememberToolPick(String(key),kind,ziel.id)}
 const offen=ziel?$$('#workToolHost [data-work-tool-pane="'+kind+'"] iframe'):[],los=async()=>{
  // Ein Abschnitt, den das Projekt noch nicht hat, kommt dazu; auch in das, was hier schon gelesen ist, sonst öffnete statt des Werkzeugs das Panorama.
  if(OPTIONAL.has(kind)){try{const {data,error}=await sb.from('office_project_abschnitte').select('abschnitt').eq('project_id',key).eq('abschnitt',kind).limit(1);let da=!error&&!!data?.length;if(!error&&!da){const session=await getSession(),r=await sb.from('office_project_abschnitte').insert({project_id:key,abschnitt:kind,created_by:session?.user?.id});da=!r.error||r.error.code==='23505'}if(da)abschnitte.get(String(key))?.add(kind)}catch{}}
  window.MINDS_WORK.open(key,kind);
 };
 if(!offen.length||!WORK_TOOLS[kind]?.single){void los();return}
 void Promise.all(offen.map(f=>flushToolFrame(f).then(()=>f.remove()))).then(los);
}
window.MINDS_WORK={akte:{card:akteCard,toConfirm:akteToConfirm,decide:saveAkteDecision,toTask:saveAkteTask},openListe,oeffneWerkzeug,
  fuerDich:{karte:fuerDichKarte,binden:fuerDichBinden},render,open:(key,nextView='overview')=>{if(key){if(key!==projectKey)retireToolPanes();if(isMusterPlanner())history.replaceState(null,'','#section=work');projectKey=key;localStorage.setItem('minds-work-project',key);adresseNach()}view=nextView;localStorage.setItem('minds-work-view',view);folderId=null;activeThreadId=null;if(document.body.dataset.section==='work')void render()},refresh:()=>document.body.dataset.section==='work'?render():null,context:()=>project?{name:project.name,key:project.client_key,active:document.body.dataset.section==='work',view,thread_id:activeThreadId||null}:null};
if(typeof window.addEventListener==='function')window.addEventListener('hashchange',()=>{const id=ausAdresse();if(id&&id!==projectKey)window.MINDS_WORK.open(id)});
if(document.body.dataset.section==='work'&&typeof setTimeout==='function')setTimeout(()=>{if(!bound)void render()},0);
})();
