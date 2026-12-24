// TBA Office app (./app/): Window's web app copied and connected to the office.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const appIndex=read('app/index.html');
const loaded=[...appIndex.matchAll(/<script src="\.\/([a-z0-9-]+\.js)\?v=[^"]+"><\/script>/g)].map(m=>m[1]);
const src=f=>read('app/'+f);

test('The app connects only to TBA Office, with the office sign-in',()=>{
  assert.match(appIndex,/<script src="\.\.\/office-config\.js\?v=1"><\/script>\s*<script>window\.APP_PROFILE="office";window\.APP_CHAT_RUNTIME="window";try\{localStorage\.removeItem\("tba_office_chat_backend"\)\}catch\(e\)\{\}<\/script>\s*<script src="\.\/assistant-i18n\.js\?v=office2"><\/script>\s*<script src="\.\.\/shared\/netz\.js\?v=1"><\/script>\s*<script src="\.\.\/shared\/fenster\.js\?v=\d+"><\/script>\s*<script src="\.\.\/shared\/supabase-client\.js\?v=office7"><\/script>/);
  const client=read('shared/supabase-client.js');
  assert.match(client,/const office = window\.TBA_OFFICE_CONFIG;/);
  assert.match(client,/storageKey: office\.storageKey,/,'one session with the start page');
  // No project address of Window (or any other) in the client: only the office config.
  assert.doesNotMatch(client,/supabase\.co|lodexwyyynlarkqgkyhy/);
  // Since 07.11.2026 the Window iPhone app can open the office (account "Office"): it lends the session.
  assert.match(client,/if \(!bridge\) bridge = window\.webkit\?\.messageHandlers\?\.windowNative;/);
  // In Work (Reiter, Rahmen derselben Herkunft) leiht die Seite die Brücke der App: die App nimmt nur den Hauptrahmen an.
  assert.match(client,/const parentNative = window\.parent !== window \? window\.parent\.WINDOW_NATIVE : null;/);
  assert.match(client,/bridge = \{ postMessage: message => parentNative\.call\(message\.type, message\) \};/);
  for(const f of [...readdirSync(new URL('../app/',import.meta.url)).filter(f=>f.endsWith('.js')),'../shared/supabase-client.js']){
    const s=src(f);
    assert.doesNotMatch(s,/[a-z]{20}\.supabase\.co|sb_publishable_|service_role|sb_secret_/,f+' carries no project address or key');
  }
  assert.doesNotMatch(appIndex,/serviceWorker|sw\.js|oauth-consent/);
});

test('Office browser profile selects German shared assistant labels, never Window session settings',()=>{
  const root={APP_PROFILE:'office'};
  runInNewContext(src('assistant-i18n.js'),{window:root,globalThis:root});
  assert.equal(root.ASSISTANT_I18N.locale,'de');
  assert.equal(root.ASSISTANT_I18N.t('undo'),'Rückgängig');
  assert.equal(root.ASSISTANT_I18N.t('review_confirm'),'Bestätigen');
  assert.equal(root.ASSISTANT_I18N.t('saved'),'Gespeichert.');
  // Each member names the assistant (28.11.2026); until then «KI-Assistent», with its article inside a sentence.
  assert.equal(root.ASSISTANT_I18N.t('memory_title'),'Was der KI-Assistent über mich weiß');
  assert.equal(root.ASSISTANT_I18N.t('assistant_label'),'KI-Assistent');
  assert.ok(loaded.includes('assistant-i18n.js'));
});

test('Office runs the shared Window chat under Office profile; the former assistant is retired',()=>{
  // D1/D2, chat continuity, and German copy are shared. Separate identity/
  // database and disabled personal navigation remain Office responsibilities.
  for(const f of ['ai.js','chat-stream-recovery.js','turn-integrity.js','final-round.js','voice-output.js','office-engine-chat.js'])
    assert.ok(loaded.includes(f),f+' is part of the canonical Office chat');
  for(const f of ['ambient.js','akte-skills.js','credit.js','situation.js'])
    assert.ok(!loaded.includes(f),f+' is excluded from Office');
  // bandeja.js was excluded until 15.11.2026, and that left a dead end: app.js and ahora.js call
  // window.MINDS_BANDEJA, so without the file the Eingang stayed on its loading line and the link
  // «N zu bestätigen» in Heute never appeared (lastCount() was undefined). Ported on Gari's
  // request, with only the «Zu bestätigen» tab — isabella-feed and isabella-ideas do not exist here.
  for(const f of ['shell.js','app.js','work.js','bandeja.js','ahora.js','sync.js','task-detail.js','office-fristen.js'])
    assert.ok(loaded.includes(f),f+' is loaded');
  // Seit dem 08.12.2026 (Gari: «si, retíralo») gibt es den alten Assistenten nicht mehr, auch nicht als Rückweg.
  for(const f of ['office-assistant.js','romy-transport.js'])assert.ok(!loaded.includes(f),f+' is retired');
  assert.ok(loaded.indexOf('bandeja.js')>loaded.indexOf('work.js'),'the Eingang needs MINDS_WORK.akte');
  assert.ok(loaded.indexOf('office-fristen.js')<loaded.indexOf('app.js'));
  assert.ok(loaded.indexOf('ai.js')<loaded.indexOf('app.js'),'common AI initializes before canonical app');
  assert.ok(loaded.indexOf('office-engine-chat.js')>loaded.indexOf('app.js'));
  // Since 09.11.2026 the shared engine (ASSISTANT_PROFILE=office) is the default. Since 23.11.2026 (Gari) the
  // former runtime can no longer be chosen: no «Vorherige Romy-Version», a stale choice in the browser is cleared.
  assert.match(src('office-engine-chat.js'),/if\(window\.APP_PROFILE!==['"]office['"]\|\|window\.APP_CHAT_RUNTIME===['"]legacy['"]\)return/);
  const shell=src('shell.js');
  // Menü «Mehr» (Gari, 23.11.2026): keine Gesprächsliste, kein «Neues Gespräch», keine frühere Romy-Version,
  // kein «Terminplan-Muster» (das steht in Werkzeuge). Romy ist ein Gespräch, Themen haben Threads in Work.
  const engine=src('office-engine-chat.js');
  for(const gone of ['Vorherige Romy-Version','toggleLegacy','addMenu(','tba_office_chat_backend'])
    assert.ok(!engine.includes(gone),'office-engine-chat.js still has '+gone);
  assert.doesNotMatch(shell,/officePlansDrawer|>Terminplan-Muster</);
  assert.match(shell,/id="officeProjectsDrawer" href="#section=projects">Projekte verwalten<\/a>/);
  // Window's personal screens are not in the Office copy any more (24.12.2026, #117); the Eingang is part of Heute.
  for(const nav of ['bandeja','readings','thoughts'])assert.ok(!shell.includes('data-nav="'+nav+'"')&&!shell.includes('data-shell-nav="'+nav+'"'),nav+' is gone');
  assert.match(shell,/data-nav="assistant" aria-label="\$\{shellKI\('\{name\}'\)\}" data-assistant-aria="\{name\}"/);
  assert.match(shell,/<button data-work-view="desktop">Desktop<\/button>/,'Desktop remains available');
  assert.match(src('office.css'),/\.office-app \[hidden\]\{display:none !important\}/);
  assert.match(src('app.js'),/^const OFFICE=true;$/m);
  assert.match(src('work.js'),/window\.MINDS_WORK=/);
  assert.match(appIndex,/src="\.\/work\.js\?v=office124"/);
});
test('Sync: members only, everyone sees the projects, own calendar, no realtime',()=>{
  const sync=src('sync.js');
  assert.match(sync,/if\(!user\)\{openLogin\(\);return\}/);
  assert.match(sync,/from\('office_members'\)[\s\S]{0,140}\.eq\('is_active',true\)/);
  assert.match(sync,/if\(memberError\|\|!member\|\|member\.must_change_password\)\{/);
  assert.match(sync,/openLogin\(\);return\}/);
  assert.match(sync,/app\.getState\(\)\.officeOwner!==user\.id/,'another person on this browser starts empty');
  assert.match(sync,/upsert\(categories,\{onConflict:'user_id,client_key'\}\)/);
  assert.match(sync,/from\('isabella_projects'\)\.select\([^)]*\)\.eq\('archived',false\)/);
  assert.doesNotMatch(sync,/\.channel\(|signInWithOtp/);
  assert.match(sync,/function openLogin\(\)\{\n  if\(window\.WINDOW_NATIVE\?\.available\)\{void window\.WINDOW_NATIVE\.call\('session\.signIn'\);return\}\n  location\.replace\('\.\.\/'\);\n\}/);
  const work=src('work.js');
  assert.match(work,/from\('isabella_projects'\)\.select\('id,client_key,name,number'\)\.eq\('archived',false\)/);
  assert.doesNotMatch(work.match(/async function loadProject[\s\S]*?\n/)?.[0]||'',/user_id/,'projects are shared');
});

test('German screens: date formats and the texts people see',()=>{
  for(const f of ['app.js','work.js','ahora.js','task-detail.js','dashboard.js','time-plan.js','task-team.js'])
    assert.doesNotMatch(src(f),/'es-ES'/,f+' formats dates in German');
  const app=src('app.js'),ahora=src('ahora.js'),work=src('work.js');
  assert.match(app,/wd=\['Mo','Di','Mi','Do','Fr','Sa','So'\]/);
  assert.match(app,/`KW \$\{weekNo\(d\)\}`/);
  assert.match(app,/modal\('Neu anlegen',/);
  assert.match(ahora,/>Demnächst<\/h2>/);
  assert.match(ahora,/<\/svg>Aufgabe hinzufügen<\/button>/);
  assert.match(work,/<h2 id="cockpitNext">Nächste 14 Tage<\/h2>/);
  assert.match(src('task-detail.js'),/>Aufgabe anlegen</);
});

test('Fristen are the milestones of the Terminpläne',()=>{
  const fr=src('office-fristen.js');
  assert.match(fr,/from\('office_terminplan_instances'\)[\s\S]{0,120}\.eq\('is_archived',false\)/);
  assert.match(fr,/t\.type!=='milestone'/);
  assert.match(src('ahora.js'),/if\(window\.TBA_OFFICE_FRISTEN\)\{/);
  assert.match(src('app.js'),/if\(window\.TBA_OFFICE_FRISTEN\)\{/);
  // The logic, run on a sample plan.
  const sandbox={};new Function('window',fr)(sandbox);
  const rows=sandbox.TBA_OFFICE_FRISTEN.rowsFrom([
    {id:'p1',project_id:'a',project_name:'Haus am Hang',state:{tasks:[{id:1,type:'milestone',name:'Abgabe Entwurf',start:'2026-11-13'},{id:2,type:'task',name:'Entwurf',start:'2026-11-01'}]},office_projects:{name:'Haus am Hang Neubau',status:'aktiv'}},
    {id:'p2',project_id:'b',state:{tasks:[{id:1,type:'milestone',name:'Alt',start:'2026-12-01'}]},office_projects:{name:'Archiv',status:'archiviert'}}]);
  assert.deepEqual(rows.map(r=>[r.title,r.date,r.project,r.projectKey]),[['Abgabe Entwurf','2026-11-13','Haus am Hang Neubau','a']]);
});

test('Project team: collaborative Office membership without mandatory lead',()=>{
  const team=src('office-projects.js');
  assert.match(team,/office_project_members/);
  assert.match(team,/membersMarkup/);
  // Seit 22.12.2026 legt der Projektbeginn das Projekt an; die Projektleitung bleibt freiwillig.
  assert.match(read('projektbeginn-einrichten.js'),/projektleiter_id:leitung\|\|null/);
  assert.doesNotMatch(team,/Nur die Projektleitung oder ein Admin/);
});

test('Schema fix: categories are unique per person',()=>{
  const sql=read('supabase/migrations/20261104121353_office_window_fixes.sql');
  assert.match(sql,/drop constraint isabella_categories_client_key_key;/);
  assert.match(sql,/add constraint isabella_categories_user_client_key unique \(user_id, client_key\);/);
  assert.match(sql,/create index isabella_tasks_project_assignee_idx/);
  assert.match(src('app.js'),/\{id:'arbeit',name:'Arbeit',color:'#6D7278'\},\s*\{id:'personal',name:'Persönlich',color:'#D08A6A'\}/);
});

test('Start page: an empty address opens the app, #password changes the own password',()=>{
  // Die Startseite ist nur noch die Anmeldung (27.11.2026): angemeldet geht es sofort in die App; alte Adressen
  // (#members, #kinutzung, #work …) führen ohne Anmeldung dazwischen auf die Seite der App.
  const root=read('app.js'),index=read('index.html');
  assert.match(root,/const zurApp=\(\)=>location\.hash&&location\.hash!=='#'&&location\.hash!=='#password';\n  if\(zurApp\(\)\)\{location\.replace\(appZiel\(location\.hash\)\);return\}/);
  assert.match(root,/if\(member\.must_change_password\)\{openPassword\(false\);return\}\n    if\(location\.hash==='#password'\)\{openPassword\(true\);return\}\n    location\.replace\('\.\/app\/'\);/);
  assert.match(root,/if\(r\.view==='members'\)return '\.\/app\/#section=mitglieder';/);
  // Nichts blitzt auf: die Anmeldung erscheint erst, wenn keine Sitzung da ist; die alte Oberfläche gibt es nicht mehr.
  assert.match(index,/<div id="authView" class="auth-shell" hidden>/);
  assert.match(index,/<div id="passwordView" class="auth-shell" hidden>/);
  assert.doesNotMatch(index,/id="appView"|id="membersView"|id="kinutzungView"|id="systemstatusView"|class="lens-nav-item"/);
  assert.doesNotMatch(root,/switchView|showOnly\('app'\)/);
  const shell=src('shell.js');
  for(const href of ['#section=projects','#section=mitglieder','../#password'])assert.ok(shell.includes(`href="${href}"`),href);
  assert.ok(shell.includes('href="../#password" data-office-verwaltung="passwort"'),'Passwort ändern als Dialog der App');
  assert.ok(shell.includes('id="officeToolsPlans"'));
  assert.ok(!shell.includes('href="../#plans"'));
});
