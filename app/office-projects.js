// Canonical Office project management inside the single authenticated Window shell.
(()=>{
'use strict';
const root=document.getElementById('projectsScreen');
if(!root)return;
const qs=s=>root.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sb=()=>window.MINDS_SUPABASE;
let busy=false,projects=[],plans=[],templates=[],members=[],team=[],userId=null,role='member';
const selectedProject=()=>new URLSearchParams(String(location.hash||'').replace(/^#/,'')).get('project');
const status=text=>{qs('#officeProjectsStatus').textContent=text||''};
// Ein Zeitpunkt der Datenbank als Tag im Büro («08.12.2026»).
const tagDe=z=>{const t=new Date(z||NaN);return Number.isNaN(+t)?'':t.toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Europe/Berlin'})};
function openProjects(){
  window.ISABELLA_APP?.show?.('projects');
  history.replaceState(null,'','#section=projects');
  void refresh();
}
function openPlans(){
  window.ISABELLA_APP?.show?.('plans');
  history.replaceState(null,'','#section=plans');
  void refresh();
}
function openPlanners(){
  window.ISABELLA_APP?.show?.('planners');
  history.replaceState(null,'','#section=planners');
}
function openWork(id){
  window.ISABELLA_APP?.show?.('work');
  history.replaceState(null,'','#section=work&project='+encodeURIComponent(id));
  setTimeout(()=>window.MINDS_WORK?.open?.(id,'overview'),0);
}
function showProjects(){
  const host=qs('#officeProjectsList');host.replaceChildren();
  const target=selectedProject();
  const visible=target?projects.filter(x=>x.id===target):projects;
  if(!visible.length){
    host.innerHTML='<p class="office-project-empty">'+(target?'Projekt nicht gefunden oder kein Zugriff.':'Noch keine Projekte vorhanden.')+'</p>';
    return;
  }
  // Archivierte Projekte (etwa alte Kostenberechnungen im Kostenarchiv) gesammelt unter den aktiven, zugeklappt.
  const aktive=target?visible:visible.filter(p=>p.status==='aktiv'),alte=target?[]:visible.filter(p=>p.status!=='aktiv');
  for(const project of aktive)host.append(projectCard(project,target));
  if(alte.length){
    const box=document.createElement('details');box.className='office-project-archive';
    const sum=document.createElement('summary');sum.textContent='Archiv · '+alte.length+(alte.length===1?' abgeschlossenes Projekt':' abgeschlossene Projekte');
    const grid=document.createElement('div');grid.className='office-projects-list office-project-archive-list';
    for(const project of alte)grid.append(projectCard(project,target));
    box.append(sum,grid);host.append(box);
  }
}
function projectCard(project,target){
    const related=plans.filter(x=>x.project_id===project.id);
    const assigned=team.filter(t=>t.project_id===project.id);
    const names=assigned.map(t=>members.find(m=>m.user_id===t.user_id)?.display_name).filter(Boolean);
    const card=document.createElement('article');card.className='office-project-card';
    const title=document.createElement('h2');title.textContent=project.name;
    const number=document.createElement('span');number.className='office-project-number';number.textContent=project.number;
    const meta=document.createElement('p');meta.className='office-project-meta';
    const leitung=members.find(m=>m.user_id===project.projektleiter_id)?.display_name||'';
    meta.textContent=(project.status==='aktiv'||leitung?'Projektleitung: '+(leitung||'noch offen')+' · ':'')+'Mitglieder: '+(names.join(', ')||'noch keine')+' · '+(project.status==='aktiv'?'Aktiv':'Archiviert')+' · '+(related.length===1?'ein Terminplan':related.length+' Terminpläne');
    meta.classList.add('office-project-team-list');
    card.append(number,title,meta);
    const actions=document.createElement('div');actions.className='office-project-actions';
    if(project.status==='aktiv'){const work=document.createElement('button');work.type='button';work.textContent='In Work öffnen';work.onclick=()=>openWork(project.id);actions.append(work)}
    else{const archiv=document.createElement('a');archiv.href='../kostenberechnung.html#kostenarchiv';archiv.textContent='Kostenarchiv';actions.append(archiv)}
    const people=document.createElement('button');people.type='button';people.textContent='Mitglieder';people.onclick=()=>manageMembers(project);actions.append(people);
    // Nummer und Name ändern (Gari, 25.11.2026): wie die Datenbank erlaubt, Admin oder Projektleitung des Projekts.
    if(project.status==='aktiv'){const an=document.createElement('a');an.href='../projektbeginn.html?projekt='+encodeURIComponent(project.id);an.textContent='Angaben';actions.append(an)}
    if(role==='admin'||project.projektleiter_id===userId){
      const edit=document.createElement('button');edit.type='button';edit.textContent='Bearbeiten';edit.onclick=()=>editProject(project);actions.append(edit);
    }
    if(!target){
      const details=document.createElement('button');details.type='button';details.textContent='Terminpläne ansehen';
      details.onclick=()=>{history.replaceState(null,'','#section=projects&project='+encodeURIComponent(project.id));showProjects()};
      actions.append(details);
    }
    if(target){
      const all=document.createElement('button');all.type='button';all.textContent='Alle Projekte';
      all.onclick=()=>{history.replaceState(null,'','#section=projects');showProjects()};
      actions.append(all);
    }
    if(project.status==='aktiv'){
      const template=document.createElement('button');template.type='button';template.textContent='+ Terminplan';
      template.onclick=()=>newPlan(project);actions.append(template);
    }
    card.append(actions);
    if(target){
      const box=document.createElement('div');box.className='office-project-plans';
      if(!related.length)box.textContent='Noch kein Terminplan vorhanden.';
      for(const plan of related){
        const a=document.createElement('a');a.href='../terminplan.html?id='+encodeURIComponent(plan.id);
        a.textContent=phasenText(plan.phase)+' · Stand '+tagDe(plan.updated_at);
        box.append(a);
      }
      card.append(box);
    }
    return card;
}
function showPlans(){
  const templateHost=document.getElementById('officePlansTemplates');
  const instanceHost=document.getElementById('officePlansInstances');
  if(!templateHost||!instanceHost)return;
  templateHost.replaceChildren();instanceHost.replaceChildren();
  const available=templates.filter(t=>t.is_active!==false).sort((a,b)=>a.phase.localeCompare(b.phase));
  for(const template of available){
    const card=document.createElement('article');card.className='office-project-card office-plan-library-card';
    const number=document.createElement('span');number.className='office-project-number';number.textContent=phasenText(template.phase)+' · MUSTER';
    const title=document.createElement('h2');title.textContent=template.title;
    const metadata=document.createElement('p');metadata.className='office-project-meta';
    metadata.textContent='Version '+template.version+' · Originalvorlage · schreibgeschützt';
    const actions=document.createElement('div');actions.className='office-project-actions';
    const open=document.createElement('a');open.href='../terminplan.html?template='+encodeURIComponent(template.id);
    open.textContent='Muster ansehen';open.className='office-plan-library-link';
    actions.append(open);
    const funde=window.TBA_MUSTER_ERKENNTNISSE?.offen?.('terminplan',template.phase)||[];
    if(funde.length){const f=document.createElement('button');f.type='button';f.textContent=funde.length===1?'1 Erkenntnis':funde.length+' Erkenntnisse';f.onclick=()=>document.getElementById('officeMusterErkenntnisse')?.scrollIntoView({behavior:'smooth',block:'start'});actions.append(f)}
    card.append(number,title,metadata,actions);templateHost.append(card);
  }
  // Die Muster-Planner sind seit 07.12.2026 ein eigenes Werkzeug (Karte «Muster-Planner» unter Werkzeuge, showPlanners).
  if(!available.length){const empty=document.createElement('p');empty.textContent='Keine aktiven Terminplan-Muster verfügbar.';templateHost.append(empty)}
  for(const plan of plans){
    const project=projects.find(p=>p.id===plan.project_id);
    const card=document.createElement('article');card.className='office-project-card office-plan-library-card';
    const number=document.createElement('span');number.className='office-project-number';
    number.textContent=project?project.number+' · '+phasenText(plan.phase):phasenText(plan.phase);
    const title=document.createElement('h2');title.textContent=project?.name||'Projektterminplan';
    const meta=document.createElement('p');meta.className='office-project-meta';
    meta.textContent='Projektterminplan · Zuletzt geändert: '+tagDe(plan.updated_at);
    const actions=document.createElement('div');actions.className='office-project-actions';
    const open=document.createElement('a');open.href='../terminplan.html?id='+encodeURIComponent(plan.id);
    open.textContent='Terminplan öffnen';open.className='office-plan-library-link';
    actions.append(open);card.append(number,title,meta,actions);instanceHost.append(card);
  }
  if(!plans.length){
    const empty=document.createElement('p');empty.textContent='Noch kein Projektterminplan angelegt.';instanceHost.append(empty);
  }
  const create=document.createElement('button');create.type='button';create.textContent='+ Projektterminplan erstellen';
  create.className='office-projects-new office-plan-create';
  create.onclick=()=>{
    const active=projects.filter(p=>p.status==='aktiv');
    if(!active.length){openProjects();return}
    if(active.length===1){newPlan(active[0]);return}
    const choices=active.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.number+' · '+p.name)+'</option>').join('');
    window.ISABELLA_APP?.openModal?.('Projekt wählen',
      '<form id="officeSelectPlanProject" class="form"><label>Projekt<select name="project">'+choices+
      '</select></label><button type="submit" class="primary">Weiter</button></form>');
    const form=document.getElementById('officeSelectPlanProject');
    if(form)form.onsubmit=e=>{e.preventDefault();const project=active.find(p=>p.id===form.elements.project.value);
      window.ISABELLA_APP?.closeModal?.();if(project)newPlan(project)};
  };
  instanceHost.append(create);
  const guide=document.createElement('a');
  guide.href='../terminplan-hilfe.html';
  guide.target='_blank';
  guide.rel='noopener noreferrer';
  guide.textContent='Anleitung zum Terminplan · Werkzeug, Assistent, LPH 3, LPH 5 und Bauzeitenplan';
  guide.className='office-plan-library-link';
  guide.style.display='inline-block';
  guide.style.margin='14px 0';
  instanceHost.append(guide);
}

async function refresh(){
  if(busy)return;
  if(!sb()){status('Office-Verbindung nicht verfügbar.');return}
  busy=true;status('Lade Projekte …');
  try{
    const {data:{session},error}=await sb().auth.getSession();
    if(error||!session)throw Error('Bitte im Office anmelden.');
    userId=session.user.id;
    const {data:current,error:memberError}=await sb().from('office_members')
      .select('role,is_active,must_change_password').eq('user_id',userId).maybeSingle();
    if(memberError||!current?.is_active||current.must_change_password)throw Error('Office-Berechtigung prüfen.');
    role=current.role;
    const [pr,pl,me,tp,pm]=await Promise.all([
      sb().from('office_projects').select('id,number,name,status,projektleiter_id').order('number').limit(250),
      sb().from('office_terminplan_instances').select('id,project_id,phase,updated_at').eq('is_archived',false).limit(500),
      sb().from('office_members').select('user_id,display_name,role,funktion,is_active,must_change_password').eq('is_active',true).eq('must_change_password',false).limit(250),
      sb().from('office_terminplan_templates').select('id,phase,version,state,title').eq('is_active',true).limit(50),
      sb().from('office_project_members').select('project_id,user_id').limit(1000)
    ]);
    if(pr.error||pl.error||me.error||tp.error||pm.error)throw (pr.error||pl.error||me.error||tp.error||pm.error);
    projects=pr.data||[];plans=pl.data||[];members=me.data||[];templates=tp.data||[];team=pm.data||[];
    qs('#officeProjectsNew').hidden=false;
    status('');showProjects();showPlans();
    const erk=window.TBA_MUSTER_ERKENNTNISSE;
    if(erk)void erk.laden({sb:sb(),ich:userId,admin:role==='admin',projekte:projects,geaendert:showPlans}).then(()=>{showPlans();erk.zeichnen(document.getElementById('officeMusterErkenntnisse'))}).catch(()=>{});
    const plansStatus=document.getElementById('officePlansStatus');if(plansStatus)plansStatus.textContent='';
  }catch(error){status(error?.message||'Projekte nicht erreichbar.');
    const plansStatus=document.getElementById('officePlansStatus');if(plansStatus)plansStatus.textContent=error?.message||'Terminpläne nicht erreichbar.'}
  finally{busy=false}
}
// Bauzeitenplan (LPH 8, 08.12.2026, Gari: «Integra el Bauzeitplan tal como lo propones»): aus der Kostenberechnung des
// Projekts zugeschnitten (bauzeit.js: Gewerke und Varianten, Größe, laufende Vergaben aus den Kostenvergleichen), der
// Baubeginn als Datum oder nach einem Meilenstein eines anderen Plans des Projekts. Er entsteht als Entwurf: erst nach
// «Freigeben» im Terminplan stehen seine Meilensteine in den Fristen des Teams und in Pages. Die Module lädt der Dialog
// erst, wenn das Muster gewählt ist.
const BZ_SKRIPTE=['../kosten-rechnen.js?v=office10','../gewerke.js?v=2','../bauzeit.js?v=4'];
let bzLaden=null;
function bzModule(){
  if(window.TBA_BAUZEIT&&window.TBA_GEWERKE&&window.TBA_KOSTEN_RECHNEN)return Promise.resolve();
  if(!bzLaden)bzLaden=BZ_SKRIPTE.reduce((kette,src)=>kette.then(()=>new Promise((ok,nein)=>{
    const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>nein(Error('Modul fehlt: '+src));document.head.append(s);
  })),Promise.resolve()).catch(e=>{bzLaden=null;throw e});
  return bzLaden;
}
const istBauzeit=t=>t?.phase==='LPH8'||t?.state?.project?.planArt==='bauzeitenplan';
// Der Plan der Phase LPH 8 heißt im Office «Bauzeitenplan», der der Phasen 6 und 7 «Vergabeterminplan» (19.12.2026).
function phasenText(phase){return phase==='LPH8'?'Bauzeitenplan':phase==='LPH6'?'Vergabeterminplan':window.TBA_OFFICE_CORE?.phasenName?.(phase)||String(phase||'')}
// Vergabeterminplan (19.12.2026 als Muster; seit 20.12.2026 auch für ein Projekt, Lücke 3 der Systemkarte): er entsteht
// aus dem Bauzeitenplan des Projekts (vergabe.js, fuerProjekt) als Entwurf; erst «Freigeben» im Terminplan nimmt seine
// Meilensteine in die Fristen des Teams auf. Ohne Bauzeitenplan kann er nicht angelegt werden.
const istVergabeMuster=t=>t?.phase==='LPH6'||t?.state?.project?.planArt==='vergabeterminplan';
const VG_SKRIPT='../vergabe.js?v=3';
let vgLaden=null;
function vgModul(){
  if(window.TBA_VERGABE)return bzModule();
  if(!vgLaden)vgLaden=bzModule().then(()=>new Promise((ok,nein)=>{
    const s=document.createElement('script');s.src=VG_SKRIPT;s.onload=ok;s.onerror=()=>nein(Error('Modul fehlt: '+VG_SKRIPT));document.head.append(s);
  })).catch(e=>{vgLaden=null;throw e});
  return vgLaden;
}
// Die Bauzeitenpläne des Projekts (neuester zuerst), aus denen ein Vergabeterminplan gerechnet werden kann.
async function vgGrundlagen(project){
  await vgModul();
  const {data,error}=await sb().from('office_terminplan_instances').select('id,phase,state,updated_at').eq('project_id',project.id).eq('is_archived',false)
    .order('updated_at',{ascending:false}).limit(20);
  if(error)throw Error('Die Terminpläne des Projekts sind nicht erreichbar.');
  return {plaene:(data||[]).filter(istBauzeit).filter(p=>Array.isArray(p.state?.tasks)&&p.state.tasks.length)};
}
async function bzGrundlagen(project){
  await bzModule();
  const B=window.TBA_BAUZEIT,G=window.TBA_GEWERKE;
  const [kb,gw,kv,pl]=await Promise.all([
    sb().from('office_kosten_instances').select('id,updated_at,state').eq('project_id',project.id).eq('is_archived',false)
      .order('updated_at',{ascending:false}).limit(1).maybeSingle(),
    sb().from('office_gewerke').select('code,name,stlb,block,reihenfolge,vorlauf_wochen,witterung,aliase,aktiv').order('reihenfolge'),
    sb().from('office_kostenvergleiche').select('titel,state').eq('project_id',project.id).limit(100),
    sb().from('office_terminplan_instances').select('id,phase,state').eq('project_id',project.id).eq('is_archived',false).limit(20)
  ]);
  const katalog=G.index(gw.data?.length?gw.data:null);
  let merkmale=null;
  if(kb.data?.state)try{merkmale=B.merkmale(kb.data.state,{R:window.TBA_KOSTEN_RECHNEN,G,katalog})}catch{merkmale=null}
  // Meilensteine der anderen Pläne des Projekts, an die der Baubeginn gehängt werden kann.
  const anker=[];
  for(const p of pl.data||[])if(!istBauzeit(p))for(const t of p.state?.tasks||[])
    if(t?.type==='milestone'&&/^\d{4}-\d{2}-\d{2}$/.test(String(t.start||'')))
      anker.push({planId:p.id,taskId:t.id,datum:t.start,label:String(p.phase||'').replace('LPH','LPH ')+' · '+String(t.name||t.id)});
  // Nennt ein Terminplan den Baubeginn selbst, steht er oben: Der Bauzeitenplan beginnt dann am selben Tag und bleibt daran hängen.
  for(const a of anker)a.baubeginn=/\b(baubeginn|baustellenbeginn|maßnahmenbeginn)\b/i.test(a.label)&&!/angezeigt|genehmigung/i.test(a.label);
  anker.sort((a,b)=>Number(b.baubeginn)-Number(a.baubeginn)||b.datum.localeCompare(a.datum));
  return {kb:kb.data||null,katalog,merkmale,vergaben:B.vergabeStand(kv.data||[],{G}),anker,
    kalender:new Map((pl.data||[]).map(p=>[p.id,p.state?.project?.calendar?.nonWorkingDates||[]]))};
}
function newPlan(project,onCreated=null){
  const core=window.TBA_OFFICE_CORE;
  if(!core||!userId||project.status!=='aktiv'){status('Terminplan-Muster nicht verfügbar.');return}
  const available=templates.filter(x=>x.phase&&x.state);
  if(!available.length){status('Kein aktives Terminplan-Muster vorhanden.');return}
  const options=available.map(x=>'<option value="'+esc(x.id)+'">'+esc((istBauzeit(x)?'Bauzeitenplan':istVergabeMuster(x)?'Vergabeterminplan LPH 6 und 7':core.phasenName(x.phase))+' · '+(x.title||x.version))+'</option>').join('');
  window.ISABELLA_APP?.openModal?.('Neuer Terminplan',
    '<form id="officeCreatePlanForm" class="form">'+
    '<p class="small">Projekt: '+esc(project.number)+' · '+esc(project.name)+'</p>'+
    '<label>Muster<select name="template" required>'+options+'</select></label>'+
    '<label id="officePlanAnkerOption" hidden>Baubeginn nach Meilenstein (optional)<select name="anker"><option value="">– Datum selbst wählen –</option></select></label>'+
    '<label id="officePlanAnkerLag" hidden>Arbeitstage danach (bei 40 beginnt der Bauzeitenplan mit dem Meilenstein: Vergabe Erd- und Rohbau, Vorbereitung)<input type="number" name="ankerAT" min="0" max="260" step="1" value="40"></label>'+
    '<label id="officePlanBzWahl" hidden>Aus dem Bauzeitenplan des Projekts<select name="bauzeitenplan"></select></label>'+
    '<label><span id="officePlanStartLabel">Projektstart</span><input type="date" name="start" required value="'+core.todayKey()+'"></label>'+
    // Betriebsferien gleich beim Anlegen (30.11.2026): sonst liefen Vorgänge über die Weihnachtspause, als würde gearbeitet.
    '<label>Weitere arbeitsfreie Tage (optional)<input name="extraDays" autocomplete="off" placeholder="z. B. 24.12.2026–06.01.2027, 07.05.2027"></label>'+
    '<label id="officePlanCommissioningOption"><input type="checkbox" name="fachplanerAlreadyCommissioned"> Erforderliche Fachplaner sind bereits beauftragt (Beauftragungsphase überspringen)</label>'+
    // LPH 1 und 2 (22.12.2026): das zugesagte Datum der Schlusspräsentation passt die Dauern an.
    '<label id="officePlanZielOption" hidden>Schlusspräsentation zugesagt am (optional)<input type="date" name="zieltermin"></label>'+
    '<label id="officePlanModellOption" hidden><input type="checkbox" name="arbeitsmodell"> Arbeitsmodell 1:100 vereinbart</label>'+
    '<label id="officePlanPostIssueOption"><input type="checkbox" name="includePostIssueLPH5"> Optionale Fortschreibung nach erster LPH-5-Ausgabe mitplanen (nur bei bekanntem Ausführungs-/Vergabeablauf)</label>'+
    '<label id="officePlanKostenOption" hidden><input type="checkbox" name="ausKosten" checked> Aus der Kostenberechnung des Projekts zuschneiden (nur Gewerke, die gebaut werden; Größe aus der BGF; laufende Vergaben aus den Kostenvergleichen)</label>'+
    '<p id="officeCreatePlanPreview" class="small" aria-live="polite"></p>'+
    '<p class="small" id="officeCreatePlanHinweis">Auch ein Startdatum in der Vergangenheit ist möglich. Die Mustertermine werden entsprechend verschoben; Fortschritte werden nicht automatisch als erledigt markiert. Bayernweite Feiertage werden berücksichtigt; Betriebsferien, Brückentage und örtliche Feiertage oben eintragen (einzelne Tage oder Zeiträume) oder später im Projektkalender ergänzen. Das Muster bleibt unverändert.</p>'+
    '<p id="officeCreatePlanError" class="small" role="alert"></p>'+
    '<button type="submit" class="primary">Terminplan anlegen</button></form>');
  const form=document.getElementById('officeCreatePlanForm');
  if(!form)return;
  const preview=document.getElementById('officeCreatePlanPreview');
  let bz=null,bzFehler='',vg=null,vgFehler='';
  const gewaehlt=()=>available.find(x=>x.id===form.elements.template.value);
  function updateCommissioningVisibility(){
    const chosen=gewaehlt();
    const enabled=chosen?.phase==='LPH3'&&chosen?.state?.project?.scheduleModel==='network-v1';
    document.getElementById('officePlanCommissioningOption').hidden=!enabled;
    if(!enabled)form.elements.fachplanerAlreadyCommissioned.checked=false;
    const postIssue=chosen?.phase==='LPH5'&&chosen?.state?.project?.scheduleModel==='network-v1'&&
      chosen.state.tasks.some(t=>t.planningCondition==='post_issue_optional');
    document.getElementById('officePlanPostIssueOption').hidden=!postIssue;
    if(!postIssue)form.elements.includePostIssueLPH5.checked=false;
    const lph2=chosen?.phase==='LPH2'&&!!chosen?.state?.project?.zielMeilensteinId;
    document.getElementById('officePlanZielOption').hidden=!lph2;document.getElementById('officePlanModellOption').hidden=!lph2;
    if(!lph2){form.elements.zieltermin.value='';form.elements.arbeitsmodell.checked=false}
    const bau=istBauzeit(chosen),vergabe=istVergabeMuster(chosen);
    document.getElementById('officePlanStartLabel').textContent=bau?'Baubeginn':vergabe?'Beginn (aus dem Bauzeitenplan gerechnet)':'Projektstart';
    document.getElementById('officePlanBzWahl').hidden=!vergabe||!(vg?.plaene?.length>1);
    document.getElementById('officePlanKostenOption').hidden=!bau||!bz?.merkmale;
    document.getElementById('officePlanAnkerOption').hidden=!bau||!bz?.anker?.length;
    document.getElementById('officePlanAnkerLag').hidden=!bau||!form.elements.anker.value;
    document.getElementById('officeCreatePlanHinweis').textContent=vergabe
      ?'Der Plan entsteht aus dem Bauzeitenplan: je Vergabeeinheit liegt der Auftrag so spät wie möglich, mit Puffer vor dem Tag, an dem die Baustelle sie braucht. '+
        'Vergabeeinheiten, deren Gewerk der Bauzeitenplan nicht hat, entfallen. Er beginnt als Entwurf: erst nach «Freigeben» im Terminplan stehen die Entscheidungen der Bauherrschaft, '+
        'Versand, Vergabevorschlag und Auftrag in den Fristen des Teams. Bayernweite Feiertage und die Weihnachtspause sind berücksichtigt; alle Termine bleiben bearbeitbar.'
      :bau
      ?'Der Plan beginnt acht Wochen vor dem Baubeginn mit der Vergabe von Erd- und Rohbau. Entscheidungen der Bauherrschaft, Vergaben und Lieferzeiten liegen so spät wie möglich: ihr Datum ist der späteste Tag. Bayernweite Feiertage und die Weihnachtspause sind berücksichtigt (oben änderbar). Der Plan entsteht als Entwurf: erst nach «Freigeben» stehen seine Meilensteine in den Fristen des Teams und in Pages.'
      :'Auch ein Startdatum in der Vergangenheit ist möglich. Die Mustertermine werden entsprechend verschoben; Fortschritte werden nicht automatisch als erledigt markiert. Bayernweite Feiertage werden berücksichtigt; Betriebsferien, Brückentage und örtliche Feiertage oben eintragen (einzelne Tage oder Zeiträume) oder später im Projektkalender ergänzen. Das Muster bleibt unverändert.';
  }
  const extraDays=()=>core.parseNonWorkingDates(form.elements.extraDays.value);
  // Baubeginn aus dem gewählten Meilenstein: sein Datum plus Arbeitstage (Feiertage und freie Tage zählen nicht).
  function ankerDatum(){
    const a=bz?.anker?.find(x=>x.planId+':'+x.taskId===form.elements.anker.value);if(!a)return null;
    const at=Math.max(0,Math.min(260,Number(form.elements.ankerAT.value)||0));
    const y=Number(a.datum.slice(0,4)),frei=new Set(core.projectHolidayDates(y,y+2,[...(bz.kalender.get(a.planId)||[]),...extraDays().dates]));
    const d=new Date(a.datum+'T00:00:00Z');let rest=at;
    const ok=x=>{const w=x.getUTCDay();return w>0&&w<6&&!frei.has(x.toISOString().slice(0,10))};
    while(rest>0){d.setUTCDate(d.getUTCDate()+1);if(ok(d))rest--}
    while(!ok(d))d.setUTCDate(d.getUTCDate()+1);
    return {datum:d.toISOString().slice(0,10),anker:{planId:a.planId,taskId:a.taskId,lagAT:at,label:a.label}};
  }
  // Stand eines Bauzeitenplans (bauzeit.js, erzeugen): zuschneiden (oder Standard-Villa), acht Wochen Vergabe vor dem
  // Baubeginn, rechnen, Pflanzung ins Pflanzfenster, Entwurf.
  function bauzeitStand(template,baubeginn,frei){
    const B=window.TBA_BAUZEIT,ausKb=form.elements.ausKosten.checked&&!!bz?.merkmale;
    const {state,bericht}=B.erzeugen({muster:template.state,merkmale:ausKb?bz.merkmale:B.standardMerkmale(template.state),
      vergaben:ausKb?bz.vergaben:new Map(),katalog:bz?.katalog,baubeginn,frei,core,projekt:project,version:template.version,heute:core.todayKey()});
    if(ausKb&&bz?.kb)state.project.ausKostenberechnung={...state.project.ausKostenberechnung,id:bz.kb.id,stand:String(bz.kb.updated_at||'').slice(0,10)};
    else delete state.project.ausKostenberechnung;
    return {state,bericht};
  }
  // Vergabeterminplan aus dem gewählten Bauzeitenplan des Projekts (vergabe.js, fuerProjekt), als Entwurf.
  const gewaehlterBz=()=>vg?.plaene?.find(p=>p.id===form.elements.bauzeitenplan.value)||vg?.plaene?.[0]||null;
  function vergabeStand(template){
    return window.TBA_VERGABE.fuerProjekt({muster:template.state,bauzeitenplan:gewaehlterBz(),core,frei:extraDays().dates,
      projekt:{number:project.number,name:project.name},version:template.version,heute:core.todayKey()});
  }
  function updatePlanPreview(){
    updateCommissioningVisibility();
    const chosen=gewaehlt();
    const bau=istBauzeit(chosen);
    const absenden=form.querySelector('[type="submit"]');
    if(istVergabeMuster(chosen)){
      form.elements.start.disabled=true;
      if(!window.TBA_VERGABE||!vg){preview.textContent=vgFehler||'Lade die Bauzeitenpläne des Projekts …';absenden.disabled=true;return}
      if(!vg.plaene.length){
        preview.textContent='Der Vergabeterminplan entsteht aus dem Bauzeitenplan des Projekts. Bitte zuerst einen Bauzeitenplan anlegen (Muster «Bauzeitenplan»).';
        absenden.disabled=true;return;
      }
      const frei=extraDays();
      if(frei.invalid.length){preview.textContent='Nicht erkannt: '+frei.invalid.join(', ')+'. Bitte als TT.MM.JJJJ oder Zeitraum TT.MM.JJJJ–TT.MM.JJJJ eintragen.';absenden.disabled=true;return}
      try{
        const V=window.TBA_VERGABE,{state,bericht}=vergabeStand(chosen);
        form.elements.start.value=bericht.start;
        const z=V.uebersicht(state),versand=z.map(x=>x.versand).filter(Boolean).sort(),auftrag=z.map(x=>x.auftrag).filter(Boolean).sort();
        const hinweise=V.pruefen(state,{heute:core.todayKey()});
        preview.textContent=bericht.einheiten+(bericht.einheiten===1?' Vergabeeinheit':' Vergabeeinheiten')+' aus dem Bauzeitenplan (Baubeginn '+core.formatDate(bericht.baubeginn)+')'+
          ' · Beginn '+core.formatDate(bericht.start)+(versand.length?' · erster Versand '+core.formatDate(versand[0]):'')+
          (auftrag.length?' · letzter Auftrag '+core.formatDate(auftrag[auftrag.length-1]):'')+
          (bericht.entfallen.length?' · entfallen, weil der Bauzeitenplan das Gewerk nicht hat: '+bericht.entfallen.map(e=>'VE '+e.ve+' '+e.name).join(', '):'')+
          (hinweise.length?' · '+hinweise.length+(hinweise.length===1?' Hinweis':' Hinweise')+' der Prüfung (im Terminplan unter «Vergabe»)':'')+
          '. Entsteht als Entwurf; alle Termine bleiben bearbeitbar.';
        absenden.disabled=false;
      }catch(e){preview.textContent=e?.message||'Der Vergabeterminplan kann aus diesem Bauzeitenplan nicht gerechnet werden.';absenden.disabled=true}
      return;
    }
    absenden.disabled=false;
    if(bau){const a=ankerDatum();if(a)form.elements.start.value=a.datum;form.elements.start.disabled=!!a}else form.elements.start.disabled=false;
    const start=form.elements.start.value;
    if(!chosen||!/^\d{4}-\d{2}-\d{2}$/.test(start)){
      preview.textContent='Bitte Muster und '+(bau?'Baubeginn':'Projektstart')+' wählen.';return;
    }
    const frei=extraDays();
    if(frei.invalid.length){preview.textContent='Nicht erkannt: '+frei.invalid.join(', ')+'. Bitte als TT.MM.JJJJ oder Zeitraum TT.MM.JJJJ–TT.MM.JJJJ eintragen.';return}
    const parsed=core.parseDate(start);
    if(!Number.isFinite(parsed.getTime())||core.isWeekend(parsed)){
      preview.textContent='Bitte einen gültigen Werktag wählen.';return;
    }
    if(bau){
      if(!window.TBA_BAUZEIT){preview.textContent=bzFehler||'Lade Kostenberechnung und Gewerke …';return}
      try{
        const {state,bericht}=bauzeitStand(chosen,start,frei.dates);
        const tag=id=>{const t=state.tasks.find(x=>x.id===id);return t?core.formatDate(t.start):'–'};
        const entsch=state.tasks.filter(t=>String(t.id).startsWith('e_')).sort((a,b)=>a.start.localeCompare(b.start));
        preview.textContent=state.tasks.length+' Vorgänge und Meilensteine · '+
          (form.elements.ausKosten.checked&&bz?.merkmale?bericht.gewerke.length+' Gewerke aus der Kostenberechnung'+
            (bericht.faktor!==1?' (Ausführung ×'+String(bericht.faktor).replace('.',',')+' für '+Math.round(bericht.bgf)+' m² BGF)':'')+
            (bericht.kurzVergabe.length?' · Vergabe läuft: '+bericht.kurzVergabe.map(v=>v.gewerk).join(', '):'')
            :'Standard: Villa mit Keller, massiv, ohne Kostenberechnung')+
          ' · Baubeginn '+tag('m101')+' · Fertigstellung '+tag('m601')+' · Übergabe '+tag('m602')+
          (bericht.aussenanlagen?' · Außenanlagen nach dem Winter ab '+core.formatDate(bericht.aussenanlagen):'')+
          (bericht.pflanzung?' · Pflanzung ins Pflanzfenster ab '+core.formatDate(bericht.pflanzung):'')+
          (entsch.length?' · erste Entscheidung der Bauherrschaft bis '+core.formatDate(entsch[0].start):'')+'. Alle Termine bleiben bearbeitbar.';
      }catch(e){preview.textContent=e?.message||'Der Bauzeitenplan kann mit diesem Datum nicht gerechnet werden.'}
      return;
    }
    try{
      const draft=core.cloneStateForProject(chosen.state,{
        start,number:project.number,name:project.name,phase:chosen.phase,
        version:chosen.version,today:core.todayKey(),
        fachplanerAlreadyCommissioned:form.elements.fachplanerAlreadyCommissioned.checked,
        includePostIssueLPH5:form.elements.includePostIssueLPH5.checked,
        zieltermin:form.elements.zieltermin.value||null,arbeitsmodell:form.elements.arbeitsmodell.checked,
        extraNonWorkingDates:frei.dates
      });
      if(chosen.phase==='LPH2'&&draft.project.zielMeilensteinId){
        const tag=id=>{const t=draft.tasks.find(x=>x.id===id);return t?core.formatDate(t.start):'–'},z=draft.project.zieltermin;
        preview.textContent=(z&&!z.erreichbar?'Zum '+core.formatDate(z.datum)+' reicht es nicht: Mit den kürzesten Dauern des Büros ist die Schlusspräsentation frühestens am '+core.formatDate(z.fruehestens)+' möglich. ':'')+
          'Zwischenpräsentation '+tag('m03')+' · Schlusspräsentation '+tag('m06')+(z?.erreichbar&&z.puffer?' (davor '+z.puffer+(z.puffer===1?' Arbeitstag':' Arbeitstage')+' Puffer)':'')+
          ' · Freigabe der Vorplanung '+tag('m07')+(frei.dates.length?' · '+frei.dates.length+' arbeitsfreie Tage berücksichtigt':'')+'. Alle Termine bleiben bearbeitbar.';
        return;
      }
      preview.textContent=(draft.tasks||[]).length+' Vorgänge und Meilensteine · Voraussichtliches Ende: '+
        core.formatDate(draft.project.end)+(frei.dates.length?' · '+frei.dates.length+(frei.dates.length===1?' weiterer arbeitsfreier Tag':' weitere arbeitsfreie Tage'):'')+
        '. Alle Termine bleiben nach dem Anlegen bearbeitbar.';
    }catch(e){preview.textContent=e?.message||'Die Vorlage kann mit diesem Datum nicht verschoben werden.';}
  }
  // Beim Bauzeitenplan: Kostenberechnung, Gewerke, Kostenvergleiche und Meilensteine laden; Weihnachtspause vorschlagen.
  async function vorbereiten(){
    updatePlanPreview();
    if(istVergabeMuster(gewaehlt())){
      if(vg||vgFehler)return;
      try{
        vg=await vgGrundlagen(project);
        if(!form.isConnected)return;
        const sel=form.elements.bauzeitenplan;
        for(const p of vg.plaene)sel.add(new Option('Baubeginn '+core.formatDate(String(p.state?.project?.baubeginn||p.state?.project?.start||'').slice(0,10))+
          ' · geändert am '+core.formatDate(String(p.updated_at||'').slice(0,10))+(p.state?.project?.entwurf?' · Entwurf':''),p.id));
        if(!form.elements.extraDays.value.trim()&&vg.plaene.length){
          const y=Number(String(vg.plaene[0].state?.project?.baubeginn||'').slice(0,4))||new Date().getFullYear();
          form.elements.extraDays.value=window.TBA_BAUZEIT.weihnachtspause(y-2,y+2);
        }
      }catch(e){vgFehler=e?.message||'Die Bauzeitenpläne des Projekts sind nicht erreichbar.'}
      updatePlanPreview();
      return;
    }
    if(!istBauzeit(gewaehlt())||bz)return;
    try{
      bz=await bzGrundlagen(project);
      if(!form.isConnected)return;
      const sel=form.elements.anker;
      for(const a of bz.anker)sel.add(new Option(core.formatDate(a.datum)+' · '+a.label,a.planId+':'+a.taskId));
      if(bz.anker[0]?.baubeginn&&!sel.value){sel.value=bz.anker[0].planId+':'+bz.anker[0].taskId;form.elements.ankerAT.value='0'}
      if(!form.elements.extraDays.value.trim()){
        const y=Number(form.elements.start.value.slice(0,4))||new Date().getFullYear();
        form.elements.extraDays.value=window.TBA_BAUZEIT.weihnachtspause(y-1,y+2);
      }
    }catch(e){bzFehler=e?.message||'Kostenberechnung und Gewerke nicht erreichbar.'}
    updatePlanPreview();
  }
  form.elements.template.addEventListener('change',()=>void vorbereiten());
  for(const n of ['start','extraDays','ankerAT'])form.elements[n].addEventListener('input',updatePlanPreview);
  for(const n of ['fachplanerAlreadyCommissioned','includePostIssueLPH5','ausKosten','anker','bauzeitenplan','zieltermin','arbeitsmodell'])form.elements[n].addEventListener('change',updatePlanPreview);
  form.elements.anker.addEventListener('change',()=>{const a=bz?.anker?.find(x=>x.planId+':'+x.taskId===form.elements.anker.value);if(a){form.elements.ankerAT.value=a.baubeginn?'0':'40';updatePlanPreview()}});
  void vorbereiten();
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    const template=gewaehlt();
    const bau=istBauzeit(template),vergabe=istVergabeMuster(template);
    const a=bau?ankerDatum():null;
    const start=a?.datum||form.elements.start.value;
    const error=document.getElementById('officeCreatePlanError');
    if(!template||(!vergabe&&(!/^\d{4}-\d{2}-\d{2}$/.test(start)||!Number.isFinite(core.parseDate(start).getTime())||core.isWeekend(core.parseDate(start))))){
      error.textContent='Bitte einen gültigen Werktag und ein Muster wählen.';return;
    }
    if(bau&&!window.TBA_BAUZEIT){error.textContent=bzFehler||'Kostenberechnung und Gewerke werden noch geladen.';return}
    if(vergabe&&(!window.TBA_VERGABE||!vg?.plaene?.length)){error.textContent=vgFehler||'Der Vergabeterminplan entsteht aus dem Bauzeitenplan: bitte zuerst einen Bauzeitenplan anlegen.';return}
    const frei=extraDays();
    if(frei.invalid.length){error.textContent='Weitere arbeitsfreie Tage nicht erkannt: '+frei.invalid.join(', ')+'.';return}
    const submit=form.querySelector('[type="submit"]');submit.disabled=true;
    try{
      let state;
      if(vergabe)state=vergabeStand(template).state;
      else if(bau){state=bauzeitStand(template,start,frei.dates).state;if(a)state.project.anker=a.anker}
      else state=core.cloneStateForProject(template.state,{
        start,number:project.number,name:project.name,phase:template.phase,
        version:template.version,today:core.todayKey(),
        fachplanerAlreadyCommissioned:form.elements.fachplanerAlreadyCommissioned.checked,
        includePostIssueLPH5:form.elements.includePostIssueLPH5.checked,
        zieltermin:form.elements.zieltermin.value||null,arbeitsmodell:form.elements.arbeitsmodell.checked,
        extraNonWorkingDates:frei.dates
      });
      const {data, error:saveError}=await sb().from('office_terminplan_instances').insert({
        project_id:project.id,template_id:template.id,template_version:template.version,
        project_number:project.number,project_name:project.name,
        phase:template.phase,owner_id:userId,state,source:vergabe?'bauzeitenplan':bau&&state.project.ausKostenberechnung?'kostenberechnung':'template'
      }).select('id').single();
      if(saveError||!data?.id)throw Error('Terminplan konnte nicht erstellt werden.');
      // Ein Projekt mit Terminplan zeigt ihn in Work (30.11.2026): neue Projekte haben keine Abschnitte, und wer den Plan
      // unter Werkzeuge anlegt, fand ihn in Work sonst erst über «+». Schon aufgenommen oder ohne Recht dazu (nicht im
      // Team) ändert nichts am Plan.
      try{await sb().from('office_project_abschnitte').insert({project_id:project.id,abschnitt:'terminplan',created_by:userId})}catch{}
      // Aus Work (Reiter Terminplan): der neue Plan öffnet im Reiter, ohne Work zu verlassen.
      if(typeof onCreated==='function'){window.ISABELLA_APP?.closeModal?.();onCreated(data.id);return}
      // Werkzeuge mit Seitenleiste (01.12.2026): der neue Plan öffnet in der App; der Dialog schließt vorher.
      window.ISABELLA_APP?.closeModal?.();werkzeugOeffnen('../terminplan.html?id='+encodeURIComponent(data.id));
    }catch(e){error.textContent=e?.message||'Terminplan konnte nicht erstellt werden.';submit.disabled=false}
  });
}
// Projektnummer und Name ändern. Work, Planner und die Werkzeuge lesen beides aus dem Projekt; der Terminplan zeigt sie
// seit dem 30.11.2026 ebenfalls aus dem Projekt (und speichert sie mit seiner nächsten Änderung). Kostenberechnungen
// tragen ihre Kopfzeile selbst.
function editProject(project){
  const plansOf=plans.filter(x=>x.project_id===project.id).length;
  window.ISABELLA_APP?.openModal?.('Projekt bearbeiten',
    '<form id="officeEditProjectForm" class="form">'+
    '<label>Projektnummer<input name="number" required maxlength="20" autocomplete="off" value="'+esc(project.number)+'"></label>'+
    '<label>Projektname<input name="name" required maxlength="120" autocomplete="off" value="'+esc(project.name)+'"></label>'+
    (plansOf?'<p class="small">Terminpläne zeigen die neue Nummer und den neuen Namen beim nächsten Öffnen.</p>':'')+
    '<p id="officeEditProjectError" class="small" role="alert"></p>'+
    '<button type="submit" class="primary">Speichern</button></form>');
  const form=document.getElementById('officeEditProjectForm');if(!form)return;
  form.onsubmit=async e=>{
    e.preventDefault();
    const number=form.elements.number.value.trim(),name=form.elements.name.value.trim();
    const error=document.getElementById('officeEditProjectError');
    if(!number||!name){error.textContent='Bitte Nummer und Name eintragen.';return}
    if(number===project.number&&name===project.name){window.ISABELLA_APP?.closeModal?.();return}
    const button=form.querySelector('[type="submit"]');button.disabled=true;
    const {data,error:saveError}=await sb().from('office_projects').update({number,name}).eq('id',project.id).select('id').maybeSingle();
    if(saveError||!data?.id){
      error.textContent=saveError?.code==='23505'?'Diese Projektnummer ist bereits vergeben.':'Nicht gespeichert'+(saveError?.message?': '+saveError.message:': keine Berechtigung.');
      button.disabled=false;return;
    }
    window.ISABELLA_APP?.closeModal?.();
    await refresh();
  };
}
function membersMarkup(selected=[]){
  const set=new Set(selected);
  return '<div class="office-project-team" role="group" aria-label="Projektmitglieder">'+
    members.map(m=>'<label><input type="checkbox" name="colleague" value="'+esc(m.user_id)+'" '+
      (set.has(m.user_id)?'checked':'')+'><span>'+esc(m.display_name)+(m.funktion?'<small>'+esc(m.funktion)+'</small>':'')+'</span></label>').join('')+
    (members.length?'':'<p>Weitere Mitarbeiter erscheinen hier, sobald sie im Office registriert sind.</p>')+'</div>';
}
async function saveTeam(projectId,oldIds,newIds){
  const old=new Set(oldIds),next=new Set(newIds),errors=[];
  const add=[...next].filter(id=>!old.has(id)),remove=[...old].filter(id=>!next.has(id));
  if(add.length){
    const {error}=await sb().from('office_project_members').insert(add.map(id=>({project_id:projectId,user_id:id,added_by:userId})));
    if(error)errors.push(error.message);
  }
  for(const id of remove){
    const {error}=await sb().from('office_project_members').delete().eq('project_id',projectId).eq('user_id',id);
    if(error)errors.push(error.message);
  }
  if(errors.length)throw Error('Mitglieder nicht vollständig gespeichert: '+errors.join('; '));
}
/* Mitglieder und Projektleitung in einem Dialog (Edgar Martínez, 22.12.2026: die Projektleitung ließ sich nur beim Anlegen wählen).
   Ändern darf beides, wie in der Datenbank, die Büroleitung oder wer das Projekt leitet; alle anderen sehen, wer dabei ist. Wer leitet,
   gehört immer zum Team. Wer gerade nicht zur Wahl steht (das Startpasswort ist noch nicht geändert), bleibt beim Speichern, was er ist. */
function manageMembers(project,onSaved=null){
  const existing=team.filter(x=>x.project_id===project.id).map(x=>x.user_id),leitung=project.projektleiter_id||'',darf=role==='admin'||!!leitung&&leitung===userId;
  const name=id=>members.find(m=>m.user_id===id)?.display_name||'',fehlt=id=>!!id&&!members.some(m=>m.user_id===id),spaeter='zurzeit nicht angemeldet';
  if(!darf){
    window.ISABELLA_APP?.openModal?.('Mitglieder · '+project.name,'<div class="form"><p>Projektleitung: '+esc(name(leitung)||(leitung?spaeter:'noch offen'))+'</p><p>Im Team: '+esc(existing.map(name).filter(Boolean).join(', ')||'noch niemand')+'</p><p class="small">Das Team ändert, wer das Projekt leitet, oder die Büroleitung.</p></div>');return;
  }
  window.ISABELLA_APP?.openModal?.('Mitglieder · '+project.name,
    '<form id="officeProjectMembersForm" class="form">'+
    '<label>Projektleitung<select name="leitung"><option value="">noch offen</option>'+(fehlt(leitung)?'<option value="'+esc(leitung)+'" selected>'+spaeter+'</option>':'')+members.map(m=>'<option value="'+esc(m.user_id)+'"'+(m.user_id===leitung?' selected':'')+'>'+esc(m.display_name)+'</option>').join('')+'</select></label>'+
    '<p class="small">Mehrere Mitarbeitende können zusammenarbeiten. Dies ist keine Rangliste.</p>'+
    membersMarkup(existing)+
    '<p id="officeProjectMembersError" class="small" role="alert"></p>'+
    '<button type="submit" class="primary">Mitglieder speichern</button></form>');
  const form=document.getElementById('officeProjectMembersForm');
  if(!form)return;
  const wahl=form.elements.leitung,haken=id=>[...form.querySelectorAll('input[name="colleague"]')].find(x=>x.value===id);
  if(wahl)wahl.onchange=()=>{const x=haken(wahl.value);if(x)x.checked=true};
  form.onsubmit=async e=>{
    e.preventDefault();const b=form.querySelector('[type="submit"]');b.disabled=true;
    try{
      const chosen=[...form.querySelectorAll('input[name="colleague"]:checked')].map(x=>x.value),neu=wahl?wahl.value:leitung;
      if(neu&&!fehlt(neu)&&!chosen.includes(neu))chosen.push(neu);
      chosen.push(...existing.filter(fehlt));
      await saveTeam(project.id,existing,chosen);
      if(neu!==leitung){
        const {data,error}=await sb().from('office_projects').update({projektleiter_id:neu||null}).eq('id',project.id).select('id').maybeSingle();
        if(error||!data?.id)throw Error('Die Projektleitung ist nicht gespeichert'+(error?.message?': '+error.message:': keine Berechtigung.'));
      }
      window.ISABELLA_APP?.closeModal?.();
      await refresh();
      onSaved?.();
    }catch(error){document.getElementById('officeProjectMembersError').textContent=error.message;b.disabled=false}
  };
}
// Ein neues Projekt beginnt mit den Angaben zum Projekt (22.12.2026): eine Seite mit allen Fragen; daraus entstehen Team,
// Ordner, Terminplan, Karten und Listen zusammen (projektbeginn.html).
function newProject(){werkzeugOeffnen('../projektbeginn.html')}

qs('#officeProjectsNew').addEventListener('click',newProject);
qs('#officeProjectsBack').addEventListener('click',()=>{
  window.ISABELLA_APP?.show?.('tools');
  history.replaceState(null,'','#section=tools');
});
document.getElementById('officeToolsManage')?.addEventListener('click',openProjects);
// Werkzeuge mit Seitenleiste (01.12.2026): die Werkzeugseiten öffnen in der App neben der Seitenleiste (office-werkzeug.js);
// ohne das Modul wie bisher als eigene Seite.
function werkzeugOeffnen(href){
  const werkzeug=window.TBA_OFFICE_WERKZEUG;
  if(werkzeug)void werkzeug.oeffnen(href);else window.location.href=href;
}
document.getElementById('officeToolsPlans')?.addEventListener('click',openPlans);
// Muster-Planner (Gari, 06.12.2026: eigenes Werkzeug; Edgar Martínez, 22.12.2026: eine Karte, dahinter die Muster aller Phasen wie
// bei den Terminplänen). Die Muster selbst öffnen im Planner von Work, nur Ansicht. Volle Seitennavigation über ihre Seite: in der
// iPhone-App fängt die Tab-Leiste einen reinen #-Wechsel ab und öffnet Work mit dem zuletzt gewählten Projekt statt des Musters.
// Fassung und Zahlen stehen auch in den Daten der Bibliothek; ein Test vergleicht sie.
const MUSTER_PLANER=[
  {phase:'LPH 1 und 2',seite:'muster-planner-lph2.html',hilfe:'planner-lph2-hilfe.html',fassung:'0.1',zahlen:'4 Abgaben · 31 Karten · 169 Prüfpunkte',text:'Vom Auftrag bis zur freigegebenen Vorplanung: Grundlagen, Zwischenpräsentation, Vorentwurf, Schlusspräsentation.'},
  {phase:'LPH 3',seite:'muster-planner.html',hilfe:'planner-lph3-hilfe.html',fassung:'0.3.6',zahlen:'7 Abgaben · 52 Karten · 365 Prüfpunkte',text:'Die Entwurfsplanung je Abgabe, vom Planungsgrundlagen-Paket bis zur freigegebenen Entwurfsplanung.'},
  {phase:'LPH 5',seite:'muster-planner-lph5.html',hilfe:'planner-lph5-hilfe.html',fassung:'0.1',zahlen:'7 Abgaben · 45 Karten · 242 Prüfpunkte',text:'Die Ausführungsplanung je Abgabe, mit den Planläufen.'},
  {phase:'LPH 6 und 7',seite:'muster-planner-lph67.html',hilfe:'',fassung:'0.1',zahlen:'6 Schritte · 24 Karten · 110 Prüfpunkte',text:'Die Vergabe je Schritt, für jede Vergabeeinheit des Vergabeterminplans.'}
];
function showPlanners(){
  const host=document.getElementById('officePlannersTemplates');if(!host)return;host.replaceChildren();
  for(const m of MUSTER_PLANER){
    const card=document.createElement('article');card.className='office-project-card office-plan-library-card';
    const number=document.createElement('span');number.className='office-project-number';number.textContent=m.phase+' · MUSTER';
    const title=document.createElement('h2');title.textContent='Muster-Planner '+m.phase;
    const text=document.createElement('p');text.className='office-project-meta';text.textContent=m.text;
    const meta=document.createElement('p');meta.className='office-project-meta';meta.textContent='Entwurf v'+m.fassung+' · '+m.zahlen;
    const actions=document.createElement('div');actions.className='office-project-actions';
    for(const [seite,name] of [[m.seite,'Muster ansehen'],[m.hilfe,'Anleitung']])if(seite){const a=document.createElement('a');a.href='../'+seite;a.textContent=name;a.className='office-plan-library-link';actions.append(a)}
    card.append(number,title,text,meta,actions);host.append(card);
  }
}
showPlanners();
document.getElementById('officeToolsMusterPlanner')?.addEventListener('click',openPlanners);
document.getElementById('officePlannersBack')?.addEventListener('click',()=>{window.ISABELLA_APP?.show?.('tools');history.replaceState(null,'','#section=tools')});
// Projektstart: eigene Seite (projektdokumente.html im Wurzelverzeichnis, seit 24.11.2026). Die Bürovorlagen LPH 3
// als Dokumente des Projekts: Klärungsliste, Entscheidungsliste, Entscheidungsvorlagen. Das Muster mit den fünf
// Vorlagen zum Herunterladen bleibt projektstart.html («Muster ansehen»).
document.getElementById('officeToolsStart')?.addEventListener('click',()=>werkzeugOeffnen('../projektdokumente.html'));
document.getElementById('officeToolsWochen')?.addEventListener('click',()=>werkzeugOeffnen('../wochen.html'));
document.getElementById('officeToolsMachbarkeit')?.addEventListener('click',()=>werkzeugOeffnen('../machbarkeit.html'));
document.getElementById('officeToolsSkizzen')?.addEventListener('click',()=>werkzeugOeffnen('../skizzenbuch.html'));
document.getElementById('officeToolsNotizbuch')?.addEventListener('click',()=>werkzeugOeffnen('../notizbuch.html'));
document.getElementById('officeToolsVorschriften')?.addEventListener('click',()=>werkzeugOeffnen('../vorschriften.html'));
// Kostenberechnung: eigene Seite wie der Projektstart (kostenberechnung.html im Wurzelverzeichnis):
// Muster und Projekt-Kostenberechnungen, Mengen aus Archicad, Vergleich und Bericht.
document.getElementById('officeToolsKosten')?.addEventListener('click',()=>werkzeugOeffnen('../kostenberechnung.html'));
// Kostenvergleich (Gari, 30.11.2026): eigene Seite (kostenvergleich.html im Wurzelverzeichnis): Angebote je Teilleistung
// mit der Kostenberechnung live, Vergabevorschlag und Preisspiegel. Im Projekt steht er als Reiter in Work.
document.getElementById('officeToolsKostenvergleich')?.addEventListener('click',()=>werkzeugOeffnen('../kostenvergleich.html'));
// Leistungsverzeichnis (19.12.2026): eigene Seite (lv.html), Muster-LVs und GAEB.
document.getElementById('officeToolsLV')?.addEventListener('click',()=>werkzeugOeffnen('../lv.html'));
// Controlling (Gari, 25.11.2026): eigene Seite (controlling.html im Wurzelverzeichnis): Honorar, Stunden, Zahlungen
// und Prognose je Projekt; Sätze und Gehälter nur für Admins. Im Projekt steht es als Reiter in Work.
document.getElementById('officeToolsControlling')?.addEventListener('click',()=>werkzeugOeffnen('../controlling.html'));
// Produktbibliothek: eigene Seite (produktbibliothek.html im Wurzelverzeichnis): Produkte und Leistungen mit
// Datenblatt, Preisen mit Herkunft und Verwendung in Projekten.
document.getElementById('officeToolsProdukte')?.addEventListener('click',()=>werkzeugOeffnen('../produktbibliothek.html'));
// Herstellerkatalog: eigene Seite (herstellerkatalog.html im Wurzelverzeichnis): Firmen, Kontakt und Kontakte in Projekten.
document.getElementById('officeToolsHersteller')?.addEventListener('click',()=>werkzeugOeffnen('../herstellerkatalog.html'));
// Mustermappe: eigenes Werkzeug (Gari, 25.11.2026), nicht mehr eine Karte im Projektstart. Die Seite bleibt
// projektdokumente.html, weil jede Position eine Entscheidung der Entscheidungsliste ist; ?werkzeug=mustermappe zeigt
// je Projekt die Mappen. Im Projekt steht die Mappe als Reiter in Work.
document.getElementById('officeToolsMappe')?.addEventListener('click',()=>werkzeugOeffnen('../projektdokumente.html?werkzeug=mustermappe'));
document.getElementById('officePlansBack')?.addEventListener('click',()=>{window.ISABELLA_APP?.show?.('tools');history.replaceState(null,'','#section=tools')});
document.getElementById('officePlansDrawer')?.addEventListener('click',()=>{
  document.getElementById('closeDrawer')?.click();openPlans();
});
document.getElementById('officeProjectsDrawer')?.addEventListener('click',event=>{
  event.preventDefault();
  document.getElementById('closeDrawer')?.click();
  openProjects();
});
// Work (Window's work.js) opens the same team editor and Terminplan creation, without leaving the app.
async function projectById(id){await refresh();return projects.find(x=>x.id===id)||null}
async function openTeam(id,onSaved=null){
  const project=await projectById(id);
  if(!project){status('Projekt nicht gefunden.');return}
  manageMembers(project,onSaved);
}
async function openNewPlan(id,options={}){
  const project=await projectById(id);
  if(project)newPlan(project,options?.onCreated||null);
}
window.TBA_OFFICE_PROJECTS={render:refresh,open:openProjects,openPlans,openTeam,openNewPlan};
})();