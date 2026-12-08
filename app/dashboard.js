/* Build 95 · Adaptive Isabella workspace.
 * Presentation only: reuses the existing chat DOM and task/calendar APIs.
 * Desktop/iPad landscape >=950px. On smaller screens restores original chat DOM. */
(() => {
  'use strict';
  const M = window.MINDS_DESK_MODEL;
  const app = () => window.ISABELLA_APP;
  const screen = document.getElementById('assistantScreen');
  const sidebar = document.getElementById('desktopLenses');
  const mq = window.matchMedia('(min-width: 950px)');
  if (!M || !screen || !sidebar) return;
  const KEY = 'isabella-adaptive-desk-v1';
  // Im Office bleibt der Schreibtisch: Romy mit Kalender, Heute und Arbeitsplan daneben (Gari, 28.11.2026: «se me hacía
  // mucho más práctica … como tipo Dashboard y así me ahorraba estar cambiando tanto de páginas»). Am 27.11. war er
  // für einen Abend auf das Gespräch allein reduziert, aus einem Missverständnis.
  // Das Gespräch trägt den Namen, den die Person ihrem Assistenten gibt (28.11.2026), bis dahin «KI-Assistent».
  const assistantLabel = () => { try { if (typeof window.MINDS_ASSISTANT_TEXT === 'function') return String(window.MINDS_ASSISTANT_TEXT('{name}')); } catch {} return 'KI-Assistent'; };
  // «Braucht Sie» (07.12.2026, Gari: «Has la C»): am Desktop ist Heute Teil des Schreibtischs. Das Panel zeigt dieselben
  // Karten wie Heute (Entscheidungen, Anfragen; MINDS_AHORA.inbox), die Seite Heute bleibt fürs Telefon.
  const LABELS = {get chat(){ return assistantLabel(); },braucht:'Braucht Sie',calendar:'Kalender',today:'Heute',plan:'Arbeitsplan'};
  const ICONS = {chat:'◇',braucht:'◉',calendar:'▦',today:'☷',plan:'▤'};

  const DESK_ICONS={
    expand:'<path d="M8 5h11v11M19 5 9 15"/><path d="M17 19H5V7"/>',
    minimize:'<path d="M5 12h14"/>',
    left:'<path d="m14.5 18-6-6 6-6"/>',
    right:'<path d="m9.5 18 6-6-6-6"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
    clock:'<circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.6 1.6"/>'
  };
  const deskIcon=name=>'<svg class="desk-ui-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+(DESK_ICONS[name]||'')+'</svg>';

  const E = M.escapeHtml;
  const q = (parent,selector) => parent.querySelector(selector);
  const load = () => {
    // At each new launch the views rail starts collapsed; it stays toggleable
    // across Chat, Time, Work, Lecturas, Situación and Thoughts in this session.
    // Der Kalender beginnt bei jedem Start mit heute (Gari, 27.11.2026); innerhalb der Sitzung bleibt der gewählte Tag.
    const start = {navCollapsed:true,selectedDate:M.dayKey(new Date())};
    try { return {...M.sanitizePreferences(JSON.parse(localStorage.getItem(KEY) || 'null')),...start}; }
    catch { return {...M.defaultPreferences(),...start}; }
  };
  let prefs = load(),shell = null, stage = null, rail = null, parking = null, dock = null;
  let parts = {}, originalScroll = null, originalComposer = null, navButton = null;
  let previousFocus = 'chat', dragged = null, frame = 0;
  let todayDragId = null, todayDragDate = null, touchSort = null;
  const scrollChatAfterGridChange = () => {
    // WebKit resets the scroll offset when an existing chat node is reparented.
    // Restore at both animation frames and after the flex grid has settled.
    requestAnimationFrame(()=>requestAnimationFrame(()=>app()?.scrollChatToLatest?.()));
    setTimeout(()=>{if(shell)app()?.scrollChatToLatest?.();},90);
  };
  const commitTodayOrder = list => {
    if (!list) return;
    const ids=[...list.querySelectorAll(':scope > .desk-task-row:not(.is-done):not(.is-span)')]
      .map(row=>row.dataset.deskRowId).filter(Boolean);
    app()?.reorderDeskTasks?.(prefs.selectedDate,ids);
  };
  const moveTodayRow = (row,target,y) => {
    if (!row || !target || row===target || row.classList.contains('is-done')
      || target.classList.contains('is-done') || row.parentNode!==target.parentNode) return;
    const rect=target.getBoundingClientRect();
    row.parentNode.insertBefore(row,y<rect.top+rect.height/2?target:target.nextSibling);
  };
  const nativeTimeScreen = document.getElementById('calendarScreen');
  const nativeTimeParts = nativeTimeScreen
    ? ['.cal-toolbar','.cal-nav','#calendarContent'].map(selector=>nativeTimeScreen.querySelector(selector))
    : [];
  let nativeTimeHost = null;
  const releaseTime = () => {
    if (!nativeTimeHost || !nativeTimeScreen) return;
    for (const node of nativeTimeParts) if (node) nativeTimeScreen.append(node);
    nativeTimeHost.remove();nativeTimeHost=null;
  };
  const mountTime = () => {
    if (nativeTimeHost || !parts.calendar || nativeTimeParts.some(node=>!node)) return;
    nativeTimeHost = elt('div','desk-time-native');
    for (const node of nativeTimeParts) nativeTimeHost.append(node);
    parts.calendar.append(nativeTimeHost);
    if (app()?.getState()?.date !== prefs.selectedDate) app()?.selectCalendarDate?.(prefs.selectedDate);
    else app()?.renderNativeCalendar?.();
  };
  const remember = () => {
    try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch {}
  };
  const elt = (tag,cls,html) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (html != null) node.innerHTML = html;
    return node;
  };
  const niceDate = key => {
    const d = M.dateFromKey(key);
    return d ? d.toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'}) : '';
  };
  const safeColor = color => /^#[0-9a-f]{3,8}$/i.test(String(color || '')) ? color : '#9297a0';
  const panel = key => {
    const node = elt('section','desk-panel desk-panel--' + key);
    node.dataset.deskPanel = key;
    node.setAttribute('aria-label',LABELS[key]);
    const head = elt('header','desk-panel-head',
      '<span class="desk-panel-grip" title="Zum Sortieren ziehen" aria-hidden="true">⠿</span>' +
      // Der Avatar steht seit 06.12.2026 nicht mehr hier im Kopf, sondern schwebt mittig über dem Chat (office-avatar.js,
      // Gari: «ni adentro de la pestaña del chat sino encima, tipo como Dot»). Seit 07.12.2026 hat das große Chat-Panel
      // keine Kopfzeile mehr: Griff und Knöpfe schweben in den Ecken, der Name steht unter dem Avatar; hier bleibt er für
      // Vorleser und für das Chat-Panel im schmalen Stapel (office-avatar.css).
      '<span class="desk-panel-title"' + (key === 'chat' ? ' data-assistant-name' : '') + '>' + LABELS[key] + '</span>' +
      '<span class="desk-panel-actions">' +
      '<button type="button" data-desk-focus="' + key + '" aria-label="Vergrößern ' + LABELS[key] + '" title="Vergrößern">'+deskIcon('expand')+'</button>' +
      '<button type="button" data-desk-minimize="' + key + '" aria-label="Minimieren ' + LABELS[key] + '" title="Minimieren">'+deskIcon('minimize')+'</button></span>');
    head.draggable = true;
    head.addEventListener('dragstart', event => {
      dragged = key;
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain','minds-panel:' + key);
    });
    head.addEventListener('dragend',() => {dragged = null;});
    node.addEventListener('dragover',event => {
      if (!dragged || dragged === key) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
    });
    node.addEventListener('drop',event => {
      if (!dragged || dragged === key) return;
      event.preventDefault();
      const from = dragged;
      dragged = null;
      // Dropping on the enlarged panel promotes the dragged panel.
      if (key === prefs.focus) prefs.focus = from;
      else if (from === prefs.focus) prefs.focus = key;
      else {
        const order = prefs.order.filter(x=>x !== from);
        order.splice(Math.max(0,order.indexOf(key)),0,from);
        prefs.order = order;
      }
      remember();layout();
    });
    node.append(head);
    if (key !== 'chat') node.append(elt('div','desk-panel-content'));
    return node;
  };
  const layout = () => {
    if (!shell) return;
    if (prefs.focus !== 'calendar' || prefs.minimized.includes('calendar')) releaseTime();
    let visible = M.PANELS.filter(k => !prefs.minimized.includes(k));
    if (!visible.length) {prefs.minimized=[];visible=[...M.PANELS];}
    if (!visible.includes(prefs.focus)) prefs.focus = visible.includes('chat') ? 'chat' : visible[0];
    const other = ['chat',...prefs.order].filter((key,i,arr) => key !== prefs.focus && visible.includes(key) && arr.indexOf(key) === i);
    const chatParentBefore = parts.chat.parentElement;
    for (const key of M.PANELS) {
      const holder = key === prefs.focus ? stage : prefs.minimized.includes(key) ? parking : rail;
      if (parts[key].parentElement !== holder) holder.append(parts[key]);
      parts[key].classList.toggle('desk-panel-primary',key===prefs.focus);
      q(parts[key],'[data-desk-focus]').disabled = key === prefs.focus;
      parts[key].setAttribute('data-desk-layout',key === prefs.focus ? 'large' : 'compact');
    }
    // Reorder only if needed: preserving chat node and input focus matters.
    other.forEach((key,i) => {
      const node = parts[key],at = rail.children[i];
      if (at !== node) rail.insertBefore(node,at || null);
    });
    const handles = q(shell,'.desk-splitter');
    if (handles) {
      handles.hidden = rail.children.length === 0;
      handles.setAttribute('aria-valuenow',String(prefs.width));
    }
    shell.style.setProperty('--desk-rail-width',prefs.width + 'px');
    dock.innerHTML = prefs.minimized.map(key =>
      '<button type="button" data-desk-restore="' + key + '" aria-label="Wiederherstellen ' + LABELS[key] + '">' +
      '<span aria-hidden="true">' + ICONS[key] + '</span>' + LABELS[key] + ' <span aria-hidden="true">＋</span></button>').join('');
    dock.hidden = prefs.minimized.length === 0;
    rail.hidden = rail.children.length === 0;
    if (prefs.focus === 'calendar' && app()?.getState()?.screen==='assistant') mountTime();
    document.body.classList.toggle('minds-nav-collapsed',prefs.navCollapsed);
    navButton.setAttribute('aria-expanded',String(!prefs.navCollapsed));
    navButton.title = prefs.navCollapsed ? 'Ansichten zeigen' : 'Ansichten minimieren';
    navButton.textContent = prefs.navCollapsed ? '›' : '‹';
    remember();
    if (chatParentBefore!==parts.chat.parentElement) scrollChatAfterGridChange();
  };
  const calendarHtml = state => {
    const date = M.dateFromKey(prefs.selectedDate) || new Date();
    const month = date.toLocaleDateString('de-DE',{month:'long',year:'numeric'}).replace(/^./,letter=>letter.toLocaleUpperCase('de-DE'));
    const grid = M.monthCells(prefs.selectedDate);
    const now = M.dayKey(new Date());
    const cells = grid.map(cell => {
      const dots = window.MINDS_CALENDAR_COLORS.colorsForDay(state,cell.key).map(color =>
        '<i style="background:' + safeColor(color) + '"></i>').join('');
      return '<button class="desk-month-day' + (cell.inMonth?'':' is-outside') +
        (cell.key===prefs.selectedDate?' is-selected':'') + (cell.key===now?' is-today':'') +
        '" type="button" data-desk-date="' + cell.key +
        '" aria-label="' + E(niceDate(cell.key)) + '" ' +
        (cell.key===now?'aria-current="date"':'') + '><span>' + cell.day +
        '</span><span class="desk-month-dots">' + dots + '</span></button>';
    }).join('');
    return '<div class="desk-month-bar"><button type="button" data-desk-month="-1" aria-label="Vorheriger Monat">'+deskIcon('left')+'</button>' +
      '<strong>' + E(month) + '</strong><button type="button" data-desk-month="1" aria-label="Nächster Monat">'+deskIcon('right')+'</button></div>' +
      '<div class="desk-month-weekdays" aria-hidden="true">' +
      ['Mo','Di','Mi','Do','Fr','Sa','So'].map(d=>'<span>'+d+'</span>').join('') +
      '</div><div class="desk-month-grid">' + cells + '</div>';
  };
  // Heute und Plan zeigen nur die eigenen Aufgaben (Gari, 23.11.2026): wo man verantwortlich ist, oder ohne
  // Verantwortliche selbst angelegt (sync.js setzt mine). Der Kalender bleibt der Kalender der Projekte.
  const ownTasks = state => (state.tasks || []).filter(t => t.mine !== false);
  // Nächste Frist (08.12.2026, Gari: «Hazlo como lo propones»): am Desktop steht Heute im Schreibtisch; die nächste Frist
  // der eigenen Projekte (Meilensteine der Terminpläne, office-fristen.js, wie in Heute am Telefon) steht im Panel «Heute».
  let naechsteFrist = {row:null,key:'',laedt:false,at:0};
  const fristLaden = () => {
    const F = window.TBA_OFFICE_FRISTEN;
    if (!F?.load || naechsteFrist.laedt || Date.now() - naechsteFrist.at < 5*60000) return;
    naechsteFrist.laedt = true;
    F.load().then(c => {
      const heute = M.dayKey(new Date());
      const row = c?.ok ? (c.rows||[]).find(r => r.date >= heute) || null : null;
      const key = row ? row.id + '|' + row.date : '';
      naechsteFrist.at = Date.now();
      if (key !== naechsteFrist.key) {naechsteFrist.row = row;naechsteFrist.key = key;scheduleRender();}
    }).catch(() => {naechsteFrist.at = Date.now();}).finally(() => {naechsteFrist.laedt = false;});
  };
  const fristWann = (tag,heute) => {
    const d = M.dateFromKey(tag),h = M.dateFromKey(heute),n = d && h ? Math.round((d-h)/864e5) : null;
    const datum = d ? d.toLocaleDateString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit'}) : tag;
    return datum + (n===0?' · heute':n===1?' · morgen':n>1?' · in '+n+' Tagen':'');
  };
  const fristHtml = heute => {
    const f = naechsteFrist.row;
    if (!f) return '';
    return '<button type="button" class="desk-naechste-frist" data-desk-frist="' + E(f.projectKey) + '">' +
      '<span class="desk-frist-art">Nächste Frist</span><strong>' + E(f.title) + '</strong><small>' +
      E([f.project, fristWann(f.date,heute)].filter(Boolean).join(' · ')) + '</small></button>';
  };
  const todayHtml = state => {
    const items = M.tasksForDay({...state,tasks:ownTasks(state)},prefs.selectedDate);
    const heute = M.dayKey(new Date());
    const ueberfaellig = prefs.selectedDate === heute ? ownTasks(state).filter(t => !t.done && !t.archivedAt && t.date
      && t.date < heute && !M.spansDay(t,heute)).length : 0;
    const meetings = M.eventsForDay(state,prefs.selectedDate);
    const dateName = prefs.selectedDate === M.dayKey(new Date()) ?
      'Heute · ' + niceDate(prefs.selectedDate) : niceDate(prefs.selectedDate);
    const formatMinutes = n => Math.floor(n/60)+' h'+(n%60?' '+(n%60)+' min':'');
    const rows = items.map(item => {
      const project = M.projectFor(state,item.projectId);
      const category = M.categoryFor(state,item.categoryId);
      const sessions = (state.events||[]).filter(e=>e.metadata?.kind==='task_work_session_v1'
        &&e.metadata?.task_client_key===item.id);
      const reserved = sessions.reduce((sum,e)=>sum+Math.max(0,Number(e.duration)||0),0);
      const estimate = M.estimatedMinutes(item);
      // Multi-day task in progress on this date: listed, editable, not re-ordered into this day.
      const span = item.date !== prefs.selectedDate;
      const until = span ? (M.dateFromKey(item.date)||new Date()).toLocaleDateString('de-DE',{day:'numeric',month:'short'}).replace('.','') : '';
      return '<div class="desk-task-row' + (item.done?' is-done':'') + (span?' is-span':'') +
        '" draggable="' + (!item.done&&!span) + '" data-desk-row-id="' + E(item.id) +
        '" data-desk-drag-task="' + E(item.id) + '">' +
        '<button class="desk-task-check" type="button" data-desk-complete="' + E(item.id) +
        '" aria-label="' + E(item.done?'Wieder öffnen':'Erledigen') + ' ' + E(item.title) +
        '">' + (item.done?'✓':'') + '</button>' +
        '<button class="desk-task-detail" type="button" data-desk-task="' + E(item.id) + '">' +
        '<strong>' + E(item.title) + '</strong><small>' +
        E(project?.name || category?.name || '') +
        (span?' · läuft bis '+E(until):'') +
        (estimate?' · geschätzt '+formatMinutes(estimate):'') +
        (reserved?' · reserviert '+formatMinutes(reserved):'') +
        '</small></button>' +
        (!item.done?'<button type="button" class="desk-task-estimate" data-desk-estimate="' + E(item.id) +
        '" title="Dauer schätzen" aria-label="Dauer schätzen: ' + E(item.title) + '">'+deskIcon('clock')+'</button>' +
        '<button type="button" class="desk-plan-task" data-desk-plan-task="' + E(item.id) +
        '" title="Zeit reservieren" aria-label="Zeit reservieren: ' + E(item.title) + '">'+deskIcon('plus')+'</button>' +
        (span?'':'<button type="button" class="desk-task-handle" data-desk-sort-handle="' + E(item.id) +
        '" title="Zum Sortieren ziehen" aria-label="Zum Sortieren ziehen ' + E(item.title) + '">⠿</button>'):'')+
        '</div>';
    }).join('');
    return '<div class="desk-today-toolbar"><span class="desk-subtitle">' + E(dateName) + '</span>' +
      '<button type="button" class="desk-add-task" data-desk-add-task>'+deskIcon('plus')+'Aufgabe hinzufügen</button></div>' +
      '<div class="desk-task-list" data-desk-task-list>' +
      (rows || '<p class="desk-empty">Keine Aufgaben an diesem Tag.</p>') + '</div>' +
      (prefs.selectedDate === heute ? (fristLaden(), fristHtml(heute)) : '') +
      '<div class="desk-panel-footer">' +
      '<span>' + items.filter(x=>!x.done).length + ' offen · ' + meetings.length + (meetings.length===1?' Termin':' Termine') +
      // Überfällig (07.12.2026): am Desktop gibt es die Seite Heute nicht mehr; der Hinweis führt zu Kalender «Aufgaben».
      (ueberfaellig ? ' · <button type="button" class="desk-ueberfaellig" data-desk-ueberfaellig>' + ueberfaellig + ' überfällig</button>' : '') + '</span>' +
      '<button type="button" data-desk-open-time>Im Kalender ansehen '+deskIcon('arrow')+'</button></div>';
  };
  // One read-only weekly view inside the existing Plan, never another calendar.
  const planToolbarHtml = () => '<div class="desk-plan-view-switch" role="group" aria-label="Planansicht">'+
    ['day','week'].map(mode=>'<button type="button" data-desk-plan-mode="'+mode+'" aria-pressed="'+(prefs.planMode===mode)+'"'+
    ' class="'+(prefs.planMode===mode?'is-selected':'')+'">'+(mode==='day'?'Tag':'Woche')+'</button>').join('')+'</div>';
  // Resolve current person names by stable ID; Work renames never break assignment.
  let knownPersonNames=new Map(),loadedPeopleKey='',loadingPeopleKey='';
  const refreshPersonNames = state => {
    const ids=[...new Set((state.tasks||[]).flatMap(t=>personIds(t)).filter(Boolean))].sort();
    const key=ids.join('|'),sb=window.MINDS_SUPABASE;
    if(!key||!sb||key===loadedPeopleKey||key===loadingPeopleKey)return;
    loadingPeopleKey=key;
    void sb.from('isabella_people').select('id,name').in('id',ids).then(({data,error})=>{
      if(!error){knownPersonNames=new Map((data||[]).map(person=>[person.id,person.name]));
        loadedPeopleKey=key;scheduleRender()}
    }).catch(()=>{}).finally(()=>{if(loadingPeopleKey===key)loadingPeopleKey=''});
  };
  let projectRoster={key:'',people:[]},loadingRosterKey='';
  const refreshProjectRoster = key => {
    const sb=window.MINDS_SUPABASE;
    if(!key||!sb||!window.MINDS_WORK_TEAM?.members||
      projectRoster.key===key||loadingRosterKey===key)return;
    loadingRosterKey=key;
    void (async()=>{
      const {data,error}=await sb.from('isabella_projects').select('id').eq('client_key',key).maybeSingle();
      if(error)throw error;
      const people=data?.id?await window.MINDS_WORK_TEAM.members(data.id):[];
      if(prefs.planProject!==key)return;
      projectRoster={key,people};
      for(const person of people)knownPersonNames.set(person.id,person.name);
      scheduleRender();
    })().catch(()=>{}).finally(()=>{if(loadingRosterKey===key)loadingRosterKey=''});
  };
  const personIds = task => {
    const ids=task.assigneePersonIds?.length?[...new Set(task.assigneePersonIds)]:
      (task.assigneePersonId?[task.assigneePersonId]:[]);
    const primary=task.assigneePersonId;
    return primary&&ids.includes(primary)?[primary,...ids.filter(id=>id!==primary)]:ids;
  };
  const personKey = task => personIds(task).length?'person:'+personIds(task)[0]:
    task.assignee?'legacy:'+task.assignee:'unassigned';
  const personName = task => personIds(task).length?
    personIds(task).map(id=>knownPersonNames.get(id)||'Verantwortlich').join(', '):
    task.assignee||'Ohne Verantwortliche';
  const planWeekHtml = state => {
    const projects=state.projects||[];
    const projectId=projects.some(p=>p.id===prefs.planProject)?prefs.planProject:'';
    const week=M.weeklyPlan(state,prefs.selectedDate,projectId);
    const all=[...week.rows,...week.overdue,...week.unscheduled];
    const roster=projectRoster.key===projectId?projectRoster.people:[];
    const people=new Map(roster.map(person=>['person:'+person.id,person.name]));
    for(const entry of all){
      const ids=personIds(entry.task);
      if(ids.length)for(const id of ids)people.set('person:'+id,knownPersonNames.get(id)||'Verantwortlich');
      else if(!people.has(personKey(entry.task)))people.set(personKey(entry.task),personName(entry.task));
    }
    const choosePerson='<option value="">Alle Personen</option>'+[...people]
      .sort((a,b)=>a[1].localeCompare(b[1],'de'))
      .map(([key,name])=>'<option value="'+E(key)+'" '+(prefs.planPerson===key?'selected':'')+'>'+E(name)+'</option>').join('');
    const byPerson=entry=>!prefs.planPerson||
      (prefs.planPerson.startsWith('person:')?personIds(entry.task).includes(prefs.planPerson.slice(7)):
        personKey(entry.task)===prefs.planPerson);
    const rows=week.rows.filter(byPerson),overdue=week.overdue.filter(byPerson),
      unscheduled=week.unscheduled.filter(byPerson);
    const gridHead='<div class="desk-week-head"><span>Aufgabe / Fälligkeit</span>'+week.days.map(date=>
      '<button type="button" data-desk-week-day="'+E(date)+'" aria-label="Öffnen: '+E(niceDate(date))+'">'+
      E((M.dateFromKey(date)||new Date()).toLocaleDateString('de-DE',{weekday:'short',day:'numeric'}))+'</button>').join('')+'</div>';
    const taskRow=entry=>{
      const t=entry.task;
      const project=M.projectFor(state,t.projectId)?.name||'';
      const details=[project,personName(t),entry.began?'Beginn '+entry.began:'',
        entry.due?'Entrega '+entry.due:'',entry.invalid?'Widersprüchliche Daten':''].filter(Boolean).join(' · ');
      const cells=entry.cells.map(cell=>'<div class="desk-week-cell'+
        (cell.inWindow?' is-window':'')+(cell.begins?' is-start':'')+(cell.due?' is-due':'')+'">'+
        (cell.begins?'<span class="desk-week-label">Beginn</span>':'')+
        (cell.due?'<span class="desk-week-label">Fällig</span>':'')+
        cell.sessions.map(e=>'<button type="button" class="desk-week-session" data-desk-event="'+E(e.id)+'"'+
          ' title="Reservierung bearbeiten · '+E(t.title)+'">'+E(e.start||'Arbeitszeit')+'</button>').join('')+
        (cell.inWindow?'<button type="button" class="desk-week-book" data-desk-week-book="'+E(t.id)+
          '" data-desk-week-date="'+E(cell.key)+'" aria-label="Zeit reservieren: '+E(t.title)+' am '+E(cell.key)+'">＋</button>':'')+
        '</div>').join('');
      return '<div class="desk-week-row"><div class="desk-week-task">'+
        '<button type="button" data-desk-task="'+E(t.id)+'">'+E(t.title)+'</button>'+ 
        '<small>'+E(details)+(entry.noDates?' · ohne Daten':'')+'</small></div>'+cells+'</div>';
    };
    const taskSet=entries=>entries.length?entries.map(entry=>'<div class="desk-week-backlog-item">'+
      '<button type="button" data-desk-task="'+E(entry.task.id)+'">'+E(entry.task.title)+'</button>'+ 
      '<small>'+E(personName(entry.task))+' · '+E(M.projectFor(state,entry.task.projectId)?.name||'')+
      (entry.due?' · fällig '+E(entry.due):' · ohne Fälligkeit')+
      (entry.invalid?' · Widersprüchliche Daten':'')+'</small></div>').join(''):
      '<p class="desk-empty">Keine.</p>';
    const workload=M.weeklyWorkload(state,week,roster,projectId);
    const fmtMinutes=value=>Math.floor(value/60)+' h'+(value%60?' '+Math.round(value%60)+' min':'');
    const workGroups=workload.groups.filter(group=>!prefs.planPerson||group.key===prefs.planPerson);
    const workloadHtml='<section class="desk-week-workload" aria-label="Erfasste Last pro Person">'+
      '<div class="desk-week-workload-intro"><strong>Erfasste Last · '+workload.tasks+' Aufgaben</strong>'+ 
      '<small>'+workload.bookings+' Arbeitszeiten · '+fmtMinutes(workload.reservedOwnMinutes)+
      ' in Ihrem Kalender reserviert (nicht dem Team zugeordnet)</small></div>'+ 
      '<div class="desk-week-workload-scroll"><table><thead><tr><th>Verantwortlich</th><th>Offen</th>'+ 
      '<th>Fällig (Woche)</th><th>Überfällig</th><th>Schätzung gesamt¹</th><th>Ohne Schätzung</th></tr></thead><tbody>'+ 
      (workGroups.length?workGroups.map(group=>'<tr><th>'+E(group.name)+'</th>'+ 
      '<td>'+group.tasks+'</td><td>'+group.dueThisWeek+'</td><td>'+group.overdue+'</td>'+ 
      '<td>'+(group.estimatedMinutes?fmtMinutes(group.estimatedMinutes):'—')+'</td>'+ 
      '<td>'+group.withoutEstimate+'</td></tr>').join(''):
      '<tr><td colspan="6">Keine Personen in diesem Filter.</td></tr>')+'</tbody></table></div>'+ 
      '<p>¹ Schätzung der ganzen Aufgaben, keine geplanten Wochenstunden. '+ 
      'Verfügbarkeit des Teams und geleistete Zeit: keine Daten. '+
      'Enthalten sind Aufgaben der Woche, überfällige und solche ohne Datum.</p></section>';
    const groupHtml=()=>{
      if(prefs.planGrouping!=='person')return rows.map(taskRow).join('');
      const groups=new Map();
      for(const entry of rows){const key=personKey(entry.task);
        if(!groups.has(key))groups.set(key,{name:personName(entry.task),items:[]});
        groups.get(key).items.push(entry);
      }
      return [...groups.values()].sort((a,b)=>a.name.localeCompare(b.name,'de')).map(group=>
        '<div class="desk-week-group"><strong>'+E(group.name)+' · '+group.items.length+'</strong></div>'+group.items.map(taskRow).join('')).join('');
    };
    const independentEvents=week.events.length?'<div class="desk-week-events-label">Termine und Arbeitszeiten ohne aktive Aufgabe</div>'+ 
      '<div class="desk-week-events">'+week.days.map(day=>'<div>'+week.events.filter(e=>e.date===day).map(e=>
        '<button type="button" data-desk-event="'+E(e.id)+'">'+E(e.start||'Termin')+' · '+E(e.title)+'</button>').join('')+'</div>').join('')+'</div>':'';
    return '<div class="desk-week-toolbar"><div class="desk-week-dates">'+
      '<button type="button" data-desk-week-nav="-1" aria-label="Vorherige Woche">‹</button>'+ 
      '<strong>'+E(week.start)+' – '+E(week.end)+'</strong>'+ 
      '<button type="button" data-desk-week-nav="1" aria-label="Nächste Woche">›</button></div>'+ 
      '<div class="desk-week-filters"><label>Projekt<select data-desk-week-project>'+ 
      '<option value="">Alle</option>'+projects.map(pr=>'<option value="'+E(pr.id)+'" '+
      (projectId===pr.id?'selected':'')+'>'+E(pr.name)+'</option>').join('')+'</select></label>'+ 
      '<label>Verantwortlich<select data-desk-week-person>'+choosePerson+'</select></label></div>'+ 
      '<div class="desk-week-grouping" role="group" aria-label="Wochenplanung">'+ 
      '<button type="button" data-desk-week-group="date" aria-pressed="'+(prefs.planGrouping==='date')+'">Nach Datum</button>'+ 
      '<button type="button" data-desk-week-group="person" aria-pressed="'+(prefs.planGrouping==='person')+'">Nach Person</button></div></div>'+ 
      '<p class="desk-week-explainer">Die Balken zeigen den geplanten Zeitraum, keine geleisteten Stunden. Arbeitszeiten sind Reservierungen in Ihrem Kalender.</p>'+ 
      workloadHtml+
      '<div class="desk-week-scroll"><div class="desk-week-table">'+gridHead+
      (rows.length?groupHtml():'<p class="desk-empty desk-week-empty">Keine Aufgaben in dieser Woche mit diesen Filtern.</p>')+
      independentEvents+'</div></div>'+ 
      '<div class="desk-week-backlogs"><details open><summary>Bereits überfällig · '+overdue.length+'</summary>'+taskSet(overdue)+'</details>'+ 
      '<details open><summary>Ohne vollständige Daten · '+unscheduled.length+'</summary>'+taskSet(unscheduled)+'</details></div>'+ 
      '<div class="desk-panel-footer"><span>Eine Aufgabe kann mehrere Arbeitszeiten haben, ohne sich zu verdoppeln.</span>'+ 
      '<button type="button" data-desk-open-time>Tiempo '+deskIcon('arrow')+'</button></div>';
  };
  const planHtml = state => {
    if(prefs.planMode==='week')return planToolbarHtml()+planWeekHtml(state);
    const date = prefs.selectedDate;
    const events = M.timedEvents(state,date,7,21);
    const sessions = M.eventsForDay(state,date).filter(e=>e.metadata?.kind==='task_work_session_v1');
    const scheduled = events.reduce((sum,e)=>sum+Number(e.duration||0),0);
    const hmins = min => Math.floor(min/60)+' h '+String(min%60).padStart(2,'0');
    const hours=[7,9,11,13,15,17,19,21];
    const bars=events.map(item=>{
      const isSession=item.metadata?.kind==='task_work_session_v1';
      const sourceTask=M.taskForSession(state,item);
      const eventTitle=isSession?'Arbeitszeit · '+(sourceTask?.title||item.title):item.title;
      const until=M.minutes(item.start)+Number(item.duration);
      const time=String(Math.floor(until/60)%24).padStart(2,'0')+':'+String(until%60).padStart(2,'0');
      return '<button type="button" class="desk-time-event' + (isSession?' is-work-session':'') + '" data-desk-event="' + E(item.id) +
        '" style="left:' + item.left.toFixed(3) + '%;width:' + Math.max(1.7,item.width).toFixed(3) +
        '%;--desk-accent:' + safeColor(M.colorFor(state,item)) + '" title="' + E(item.title) + '">' +
        '<strong>' + E(eventTitle) + '</strong><small>' + (isSession?'Reservierte Zeit · ':'') + E(item.start) + '–' + time + '</small></button>';
    }).join('');
    const effort=Math.round(sessions.reduce((sum,e)=>sum+Math.max(0,Number(e.duration)||0),0));
    const plannedTasks=M.tasksForDay({...state,tasks:ownTasks(state)},date).filter(t=>!t.done);
    const totalEstimate=plannedTasks.reduce((sum,t)=>sum+M.estimatedMinutes(t),0);
    const unknown=plannedTasks.filter(t=>!M.estimatedMinutes(t)).length;
    const rows=plannedTasks.slice(0,6).map(t=>'<div class="desk-plan-task-row"><span>'+E(t.title)+'</span>'+
      '<button type="button" data-desk-plan-task="'+E(t.id)+'" aria-label="Zeit reservieren: '+E(t.title)+'">Reservieren →</button></div>').join('');
    const line=hours.map(h=>'<span>'+String(h).padStart(2,'0')+':00</span>').join('');
    return planToolbarHtml()+'<div class="desk-plan-date">' + E(niceDate(date)) + '</div>' +
      '<div class="desk-plan-metrics"><span><strong>'+hmins(scheduled)+'</strong> · Termine</span>'+
      '<span>'+hmins(effort)+' · Arbeitszeiten</span>' +
      '<span>'+(totalEstimate?hmins(totalEstimate)+' · geschätzt':'Keine Schätzungen')+
      (unknown?' · '+unknown+' ohne Schätzung':'')+'</span></div>' +
      '<div class="desk-plan-hours">'+line+'</div><div class="desk-time-track">'+bars+'</div>' +
      (!events.length?'<p class="desk-empty desk-plan-note">Keine Termine mit Uhrzeit. Eine Aufgabe wählen, um Zeit zu reservieren.</p>':'') +
      '<div class="desk-plan-tasks-head">Bewusste Planung · offene Aufgaben</div>' +
      (rows||'<p class="desk-empty">Keine offenen Aufgaben an diesem Tag.</p>')+
      '<div class="desk-panel-footer"><span>Die Arbeitszeiten sind mit den Aufgaben verknüpft.</span>' +
      '<button type="button" data-desk-open-time>Tiempo '+deskIcon('arrow')+'</button></div>';
  };
  const render = () => {
    if (!shell || !app()) return;
    const state = app().getState();
    if(prefs.planMode==='week'){
      refreshPersonNames(state);
      if(prefs.planProject)refreshProjectRoster(prefs.planProject);
    }
    if (nativeTimeHost && state.date && state.date!==prefs.selectedDate) {
      prefs.selectedDate=state.date;remember();
    }
    const map = {calendar:nativeTimeHost?null:calendarHtml(state),today:todayHtml(state),plan:planHtml(state)};
    for (const key of Object.keys(map)) {
      const container = q(parts[key],'.desk-panel-content');
      if (container && map[key] !== null) container.innerHTML = map[key];
    }
    renderBraucht();
  };
  // Braucht Sie: Karten aus Heute; im Kopf die Zahl, leer nur ein Satz (das Panel wird dann niedrig).
  const renderBraucht = () => {
    const node = parts.braucht,box = node && q(node,'.desk-panel-content');
    if (!box || !window.MINDS_AHORA?.inbox) return;
    window.MINDS_AHORA.inbox.panel(box);
    const z = window.MINDS_AHORA.inbox.zaehler();
    const titel = q(node,'.desk-panel-title');
    if (titel) titel.textContent = LABELS.braucht + (z.anzahl ? ' · ' + z.anzahl : '');
    node.classList.toggle('is-leer',!z.anzahl);
  };
  const scheduleRender = () => {
    if (!shell || frame) return;
    frame = requestAnimationFrame(() => {frame=0;render();});
  };
  // Über Mitternacht offen: stand der Kalender auf «heute», rückt er beim nächsten Hinsehen auf den neuen Tag.
  let todayKey = M.dayKey(new Date());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    const now = M.dayKey(new Date());
    if (now === todayKey) return;
    const wasToday = prefs.selectedDate === todayKey;
    todayKey = now;
    if (!wasToday) return;
    prefs.selectedDate = now;remember();
    app()?.selectCalendarDate?.(now);scheduleRender();
  });
  const openTime = () => {
    app()?.selectCalendarDate?.(prefs.selectedDate);
    const button = document.querySelector('#desktopLenses [data-nav="calendar"]') ||
      document.querySelector('#mainNav [data-nav="calendar"]');
    button?.click();
  };
  const onClick = event => {
    const button = event.target.closest('button');
    if (!button || !shell) return;
    if (button.dataset.deskUeberfaellig !== undefined) {app()?.setCalendarView?.('aufgaben');openTime();return;}
    if (button.dataset.deskFrist !== undefined) {if (button.dataset.deskFrist) window.MINDS_WORK?.open?.(button.dataset.deskFrist,'overview');app()?.show?.('work');return;}
    const focus = button.dataset.deskFocus,mini = button.dataset.deskMinimize,restore = button.dataset.deskRestore;
    if (focus && parts[focus]) {
      previousFocus=prefs.focus;prefs.focus=focus;
      prefs.minimized=prefs.minimized.filter(k=>k!==focus);layout();
      if (focus==='chat') requestAnimationFrame(()=>requestAnimationFrame(()=>app()?.scrollChatToLatest?.()));
      return;
    }
    if (mini && parts[mini]) {
      if (M.PANELS.filter(k=>!prefs.minimized.includes(k)).length<=1) return;
      prefs.minimized=[...prefs.minimized,mini];
      if (mini===prefs.focus) prefs.focus = M.PANELS.find(k=>!prefs.minimized.includes(k)) || 'chat';
      layout();return;
    }
    if (restore && parts[restore]) {prefs.minimized=prefs.minimized.filter(k=>k!==restore);layout();return;}
    if (button.dataset.deskPlanMode) {
      prefs.planMode=button.dataset.deskPlanMode==='week'?'week':'day';remember();render();return;
    }
    if (button.dataset.deskWeekNav) {
      const next=M.addDays(prefs.selectedDate,7*Number(button.dataset.deskWeekNav));
      if(next){prefs.selectedDate=next;remember();app()?.selectCalendarDate?.(next);render()}
      return;
    }
    if (button.dataset.deskWeekGroup) {
      prefs.planGrouping=button.dataset.deskWeekGroup==='person'?'person':'date';remember();render();return;
    }
    if (button.dataset.deskWeekDay) {
      const day=button.dataset.deskWeekDay;
      if(M.dateFromKey(day)){prefs.selectedDate=day;prefs.planMode='day';remember();app()?.selectCalendarDate?.(day);render()}
      return;
    }
    if (button.dataset.deskWeekBook) {
      const date=button.dataset.deskWeekDate;
      if(M.dateFromKey(date))app()?.planTaskSession?.(button.dataset.deskWeekBook,date);
      return;
    }
    if (button.dataset.deskMonth) {
      const next = M.monthShift(prefs.selectedDate,Number(button.dataset.deskMonth));
      if (next) {prefs.selectedDate=next;remember();render();}
      return;
    }
    if (button.dataset.deskDate) {
      prefs.selectedDate=button.dataset.deskDate;
      remember();app()?.selectCalendarDate?.(prefs.selectedDate);render();return;
    }
    if (button.hasAttribute('data-desk-add-task')) {app()?.openNewItem?.(prefs.selectedDate);return;}
    if (button.dataset.deskEstimate) {app()?.setTaskEstimatedMinutes?.(button.dataset.deskEstimate);return;}
    if (button.dataset.deskTask) {app()?.editTaskById?.(button.dataset.deskTask);return;}
    if (button.dataset.deskPlanTask) {app()?.planTaskSession?.(button.dataset.deskPlanTask,prefs.selectedDate);return;}
    if (button.dataset.deskComplete) {app()?.toggleTaskById?.(button.dataset.deskComplete);return;}
    if (button.dataset.deskEvent) {app()?.editEventById?.(button.dataset.deskEvent);return;}
    if (button.hasAttribute('data-desk-open-time')) openTime();
  };
  const onSplitter = splitter => {
    let starting = 0,width = 0;
    splitter.addEventListener('pointerdown',event => {
      if (event.button !== 0) return;
      starting=event.clientX;width=prefs.width;
      splitter.setPointerCapture(event.pointerId);
    });
    splitter.addEventListener('pointermove',event => {
      if (!splitter.hasPointerCapture(event.pointerId)) return;
      prefs.width=Math.max(270,Math.min(460,width+starting-event.clientX));
      shell.style.setProperty('--desk-rail-width',prefs.width+'px');
      splitter.setAttribute('aria-valuenow',String(prefs.width));
    });
    splitter.addEventListener('pointerup',event => {
      if (!splitter.hasPointerCapture(event.pointerId)) return;
      splitter.releasePointerCapture(event.pointerId);
      remember();
    });
    splitter.addEventListener('keydown',event => {
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault();
      prefs.width=event.key==='Home'?270:event.key==='End'?460:
        Math.max(270,Math.min(460,prefs.width+(event.key==='ArrowLeft'?20:-20)));
      shell.style.setProperty('--desk-rail-width',prefs.width+'px');
      splitter.setAttribute('aria-valuenow',String(prefs.width));
      remember();
    });
  };
  const activate = () => {
    if (shell) return;
    originalScroll=q(screen,':scope > .assistant-scroll');
    originalComposer=q(screen,':scope > .composer-wrap');
    if (!originalScroll || !originalComposer || !app()) return;
    shell = elt('div','desk-shell');
    const layoutBox = elt('div','desk-layout');
    stage = elt('div','desk-stage');
    rail = elt('div','desk-rail');
    parking = elt('div','desk-parking');
    const splitter=elt('div','desk-splitter');
    splitter.setAttribute('role','separator');
    splitter.setAttribute('aria-label','Breite der Seitenleiste ändern');
    splitter.setAttribute('aria-orientation','vertical');
    splitter.setAttribute('aria-valuemin','270');
    splitter.setAttribute('aria-valuemax','460');
    splitter.setAttribute('tabindex','0');
    dock=elt('div','desk-dock');
    dock.setAttribute('aria-label','Minimierte Ansichten');
    layoutBox.append(stage,splitter,rail);
    shell.append(layoutBox,dock,parking);
    parts=Object.fromEntries(M.PANELS.map(k=>[k,panel(k)]));
    parts.chat.append(originalScroll,originalComposer);
    screen.append(shell);
    navButton = elt('button','desk-nav-collapse','‹');
    navButton.type='button';
    navButton.setAttribute('aria-label','Ansichten ein- oder ausblenden');
    navButton.addEventListener('click',()=>{prefs.navCollapsed=!prefs.navCollapsed;layout();});
    sidebar.prepend(navButton);
    shell.addEventListener('click',onClick);
    shell.addEventListener('change',event=>{
      const select=event.target;
      if(select.matches?.('[data-desk-week-project]')){
        prefs.planProject=select.value;prefs.planPerson='';remember();render();
      }else if(select.matches?.('[data-desk-week-person]')){
        prefs.planPerson=select.value;remember();render();
      }
    });
    shell.addEventListener('dragstart',event=>{
      const row=event.target.closest?.('[data-desk-drag-task]');
      if (!row) return;
      if(row.closest('[data-desk-task-list]')) {
        todayDragId=row.dataset.deskRowId;todayDragDate=prefs.selectedDate;
        row.classList.add('desk-is-dragging');
      }
      try {event.dataTransfer.setData('application/x-minds-task',row.dataset.deskDragTask);}
      catch {}
    });
    shell.addEventListener('dragover',event=>{
      const target=event.target.closest?.('[data-desk-task-list] .desk-task-row');
      if(todayDragId&&target&&todayDragDate===prefs.selectedDate){
        event.preventDefault();event.stopPropagation();event.dataTransfer.dropEffect='move';
        const source=q(shell,'[data-desk-row-id="'+todayDragId+'"]');
        moveTodayRow(source,target,event.clientY);
      }
      if (nativeTimeHost && event.target.closest?.('.hours')) event.preventDefault();
    });
    shell.addEventListener('drop',event=>{
      const target=event.target.closest?.('[data-desk-task-list]');
      if(target&&todayDragId){
        event.preventDefault();event.stopPropagation();
        const list=q(parts.today,'[data-desk-task-list]');
        commitTodayOrder(list);
        return;
      }
      if (!nativeTimeHost || !event.target.closest?.('.hours')) return;
      const id=event.dataTransfer?.getData('application/x-minds-task');
      if (!id) return;
      event.preventDefault();
      const bounds=event.target.closest('.hours').getBoundingClientRect();
      const y=Math.max(0,Math.min(945,event.clientY-bounds.top));
      const mins=Math.round((420+y)/15)*15;
      const time=String(Math.floor(mins/60)).padStart(2,'0')+':'+String(mins%60).padStart(2,'0');
      app()?.planTaskSession?.(id,prefs.selectedDate,time);
    });
    shell.addEventListener('dragend',()=> {
      q(shell,'.desk-is-dragging')?.classList.remove('desk-is-dragging');
      todayDragId=null;todayDragDate=null;
    });
    // iPad/touch: hold the familiar ⋮⋮ handle, move within the same canonical list,
    // persist the order through the same task mutation operation as Tiempo.
    shell.addEventListener('touchstart',event=>{
      const handle=event.target.closest?.('[data-desk-sort-handle]');
      if(!handle || event.touches.length!==1)return;
      const row=handle.closest('[data-desk-row-id]');
      if(!row || row.classList.contains('is-done'))return;
      touchSort={row,sourceY:event.touches[0].clientY,active:false,timer:null};
      touchSort.timer=setTimeout(()=>{
        if(touchSort?.row===row){
          touchSort.active=true;row.classList.add('desk-is-dragging');
        }
      },250);
    },{passive:true});
    shell.addEventListener('touchmove',event=>{
      if(!touchSort || event.touches.length!==1)return;
      const t=event.touches[0];
      if(!touchSort.active) {
        if(Math.abs(t.clientY-touchSort.sourceY)>9){
          clearTimeout(touchSort.timer);touchSort=null;
        }
        return;
      }
      event.preventDefault();event.stopPropagation();
      const target=document.elementFromPoint(t.clientX,t.clientY)
        ?.closest?.('[data-desk-task-list] .desk-task-row');
      if(target)moveTodayRow(touchSort.row,target,t.clientY);
    },{passive:false});
    const finishTouchSort=()=>{
      if(!touchSort)return;
      clearTimeout(touchSort.timer);
      const row=touchSort.row,active=touchSort.active;
      touchSort=null;row.classList.remove('desk-is-dragging');
      if(active)commitTodayOrder(q(parts.today,'[data-desk-task-list]'));
    };
    shell.addEventListener('touchend',finishTouchSort,{passive:true});
    shell.addEventListener('touchcancel',finishTouchSort,{passive:true});
    onSplitter(splitter);
    document.body.classList.add('desk-enabled');
    layout();
    render();
    void window.MINDS_BANDEJA?.load?.();
    // The scroller was laid out while detached during application bootstrap.
    // After docking it, restore the same bottom anchor as the original Chat.
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if (shell && prefs.focus==='chat') app()?.scrollChatToLatest?.();
    }));
    // Heute am Desktop ist der Schreibtisch (07.12.2026): wer mit offener Seite Heute breit wird, landet hier (Regel in app.js).
    if (document.body.dataset.section === 'feed') app()?.show?.('feed');
  };
  const deactivate = () => {
    if (!shell) return;
    if (frame) {cancelAnimationFrame(frame);frame=0;}
    releaseTime();
    screen.append(originalScroll,originalComposer);
    shell.remove();shell=null;
    navButton?.remove();navButton=null;
    document.body.classList.remove('desk-enabled','minds-nav-collapsed');
    parts={};
  };
  const reconcile = () => mq.matches ? activate() : deactivate();
  // Heute am Desktop (07.12.2026): «Braucht Sie» sichtbar machen (aus dem Dock holen, im Stapel zeigen).
  window.MINDS_DESK = {zeigeBraucht:() => {
    if (!shell || !parts.braucht) return;
    if (prefs.minimized.includes('braucht')) {prefs.minimized = prefs.minimized.filter(k=>k!=='braucht');remember();layout();}
    renderBraucht();
    parts.braucht.scrollIntoView?.({block:'nearest',behavior:'smooth'});
  }};
  window.addEventListener('isabella:before-screen-change',event=>{
    if (event.detail?.next!=='assistant') releaseTime();
    if (event.detail?.next==='assistant') requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if (shell) {layout();app()?.scrollChatToLatest?.();}
    }));
  });
  window.addEventListener('isabella:state',scheduleRender);
  for (const name of ['minds:bandeja-count','minds:bandeja-changed','minds:braucht-geaendert'])
    window.addEventListener(name,()=>{if (shell) renderBraucht();});
  window.addEventListener('isabella:synced',()=>{loadedPeopleKey='';projectRoster.key='';scheduleRender()});
  mq.addEventListener('change',reconcile);
  reconcile();
})();
