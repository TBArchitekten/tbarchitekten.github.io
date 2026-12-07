import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const sql=read('supabase/migrations/20261104205847_office_assistant_personal_v1.sql');
const edge=read('supabase/functions/office-assistant/index.ts');

test('Assistant reuses Window chat rather than building another UI',()=>{
  const shell=read('app/shell.js'),html=read('app/index.html');
  const frontend=read('app/office-assistant.js');
  const app=read('app/app.js'),css=read('app/office-assistant.css');
  for(const needle of ["data-nav=\"assistant\" aria-label=\"${shellKI('{name}')}\"",'id="assistantScreen"','id="messages"','id="chatInput"','id="sendButton"','id="micButton"','id="attachButton"']){
    assert.ok(shell.includes(needle),'Window shell missing '+needle);
  }
  assert.ok(!shell.includes('data-nav="assistant" aria-label="Assistent" hidden'));
  for(const needle of ['office-assistant.js?v=office37','office-assistant.css?v=office12','app.js?v=office87']){
    assert.ok(html.includes(needle),'asset cache not bumped '+needle);
  }
  for(const needle of ['office_assistant_conversations','office_assistant_messages','app()?.setOfficeMessages','window.TBA_OFFICE_ASSISTANT']){
    if(needle==='window.TBA_OFFICE_ASSISTANT')assert.ok(app.includes(needle));
    else assert.ok(frontend.includes(needle),'backend adapter missing '+needle);
  }
  for(const removed of ['workspace.innerHTML','office-chat-layout','office-chat-sidebar','officeChatInput','officeChatForm','isabella-chat','WINDOW_NATIVE','window.MINDS_WORK']){
    assert.ok(!frontend.includes(removed),'Office cannot replace Window UI: '+removed);
  }
  assert.ok(!css.includes('#assistantScreen>.assistant-scroll'));
  assert.ok(!css.includes('#assistantScreen>.composer-wrap'));
  assert.ok(app.includes('OFFICE?{...state,messages:[]}:state'),'Office messages must not be cached in localStorage');
  assert.ok(app.includes('OFFICE?officeChatMessages:normalizeMessages'),'Synced state must not overwrite Office chat');
  assert.ok(frontend.includes('textContent'));
  new Function(frontend);
});

test('Every conversation, message and request belongs to exactly one authenticated owner',()=>{
  for(const table of ['office_assistant_conversations','office_assistant_messages','office_assistant_requests']){
    assert.ok(sql.includes('alter table public.'+table+' enable row level security;'));
    assert.ok(sql.includes('on public.'+table));
  }
  assert.match(sql,/user_id=\(select auth\.uid\(\)\)/);
  assert.match(sql,/foreign key \(conversation_id,user_id\)/);
  assert.match(sql,/grant select on public\.office_assistant_messages,public\.office_assistant_requests to authenticated/);
  assert.doesNotMatch(sql,/grant insert on public\.office_assistant_messages to authenticated/);
  assert.doesNotMatch(sql,/for select to authenticated using\s*\(\(select private\.office_is_admin/);
  assert.doesNotMatch(sql,/to anon;/);
});

test('Personal assistant requests are authenticated and deduplicated without an unapproved quota',()=>{
  const migration=read('supabase/migrations/20261104213325_office_assistant_remove_unapproved_daily_cap.sql');
  const frontend=read('app/office-assistant.js');
  for(const expected of [
    'create or replace function public.office_assistant_reserve',
    'pg_catalog.pg_advisory_xact_lock',
    'office-personal-chat:',
    "return 'duplicate'",
    "return 'reserved'",
    'private.office_is_member',
    'insert into public.office_assistant_requests'
  ])assert.ok(migration.includes(expected),'missing '+expected);
  for(const removed of ['used>=','daily_limit','date_trunc']){
    assert.ok(!migration.includes(removed),'unapproved cap remains: '+removed);
  }
  assert.ok(!edge.includes('daily_limit'));
  assert.ok(!edge.includes('quota_unavailable'));
  assert.ok(edge.includes('request_registration_unavailable'));
  assert.ok(!frontend.includes('daily_limit'));
  assert.ok(!frontend.includes('15 Anfragen'));
  assert.ok(!frontend.includes('quota_unavailable'));
  assert.ok(frontend.includes('request_registration_unavailable'));
  for(const expected of ['office_assistant_reserve','response.ok','store:false','stream:true']){
    assert.ok(edge.includes(expected),'missing '+expected);
  }
});

test('Romy tools, model routing and streaming are connected on the server',()=>{
 const tools=read('supabase/functions/office-assistant/romy-tools.mjs');
 const routing=read('supabase/functions/office-assistant/chat-model-routing.mjs');
 const contract=read('supabase/functions/office-assistant/turn-capability-contract.mjs');
 for(const key of ['getUser(token)','member.must_change_password','SUPABASE_SERVICE_ROLE_KEY','TBA_OFFICE_OPENAI_API_KEY','conversation_not_found','ROMY_TOOLS','executeRomyTool','stream:true','interactiveTurnContract','chatTurnModel']){
   assert.ok(edge.includes(key),'missing '+key);
 }
 for(const key of ['list_projects','list_tasks','list_calendar','list_files','read_text_file','propose_create_task','propose_create_event','reviewRomyProposal']){
   assert.ok(tools.includes(key),'missing tool '+key);
 }
 assert.ok(routing.includes('FAST_MODEL="gpt-6.1-terra"'));
 assert.ok(routing.includes('DEEP_MODEL="gpt-6.2-sol"'));
 // Das Einordnen bleibt beim kleinen Modell, auch wenn das alltägliche Modell per Secret wechselt.
 assert.ok(edge.includes('Deno.env.get("TBA_OFFICE_ASSISTANT_UTILITY_MODEL")||"gpt-6-luna"'));
 assert.ok(contract.includes('tool_capable'));
 assert.ok(!edge.includes('max_output_tokens'));
 assert.ok(!edge.includes('.limit(16)'));
 assert.ok(!edge.includes('.slice(0, 3000)'));
 assert.ok(!edge.includes('message.length > 4000'));
});

// Termin doppelt (Gari, 25.11.2026): Romy legte den Termin direkt an, die Karte desselben Zugs bot trotzdem
// «Vorschlag prüfen»; Bestätigen legte eine zweite Kopie unter «Persönlich» an. Das Verhalten prüft der
// Chromium-Test office-app-boot («Romy legte den Termin schon an …»).
test('Direkte Anlage: die Karte ist erledigt, nie eine zweite Kopie, in der Office unter «Arbeit»',()=>{
  const app=read('app/app.js');
  assert.match(app,/function directlyApplied\(p\)\{[\s\S]{0,400}const key='direct:'\+id;\n  return \(p\.kind==='event'\?state\.events:state\.tasks\)\.some\(x=>x\?\.id===key\|\|x\?\.metadata\?\.direct_request_id===id\);/);
  assert.match(app,/function applyProposal\(p,opts=\{\}\)\{\n  if\(directlyApplied\(p\)\)\{\n    finalizeInlineReview\(p,'applied_direct'\);closeModal\(\);/);
  assert.match(app,/!m\.metadata\?\.review_state&&!allDirectlyApplied\(m\.metadata\.review_proposals\)\?`<div class="message-review-action">/);
  assert.match(app,/if\(committed\.length\)finalizeInlineReview\(directBatch\.filter\(p=>committed\.some\(c=>c\.request_id===p\.request_id\)\),'applied_direct'\);/);
  assert.match(app,/const createCategoryId=categoryId\|\|\(OFFICE\?'arbeit':'personal'\);/);
  assert.match(app,/sayEvent\(OFFICE\?'Eingetragen\.':'Agregado\.'\)/);
  assert.match(read('app/index.html'),/app\.js\?v=office87/);
});

// Gari, 30.11.2026: «le di una explicación y solo me respondió con "Eingetragen"». Bei einer direkten Anlage steht im
// Chat, was der Assistent geantwortet hat; die Zeile der App nennt die Uhrzeiten, mehrere Einträge eines Tages in ihrer
// Reihenfolge. Das Verhalten im Browser prüft office-app-boot («Direkte Anlage: die eigenen Worte …»).
test('Direkte Anlage: eigene Worte statt «Eingetragen.», die Quittung mit Uhrzeiten',async()=>{
  const app=read('app/app.js');
  assert.match(app,/return directWords\(m\)\|\|\(OFFICE\?'Eingetragen\.':'Guardado\.'\);/);
  assert.match(app,/if\(!state&&m\?\.metadata\?\.direct_create\)return \[String\(m\.metadata\.assistant_prose\|\|''\)\.trim\(\),OFFICE\?'Anlage freigegeben, Bestätigung steht noch aus\.'/);
  assert.match(app,/const words=!failed\.length&&committed\.length&&directProse\?directProse:isabellaProse;/);
  assert.ok(app.indexOf('const words=!failed.length')>app.indexOf('committed.push(await applyDirectCalendarCreate(p))'),'ihre Worte erst nach dem Speichern');
  assert.match(app,/\[\.\.\.new Set\(\[String\(m\.metadata\?\.assistant_prose\|\|''\)\.trim\(\),officeNotice\(m\.content\|\|m\.text\|\|''\)\]\)\]/);
  const vm=await import('node:vm');
  const a=app.indexOf('function naturalDayDe('),b=app.indexOf('function confirmationText(');
  const {confirmationTextDe}=vm.runInNewContext(app.slice(a,b)+';({confirmationTextDe})',{Date,Math,Number,String,Set,Array});
  const NOW=new Date(2026,10,30,9,0);
  const ev=(title,date,start,end,x={})=>({kind:'event',action:'create',title,date,start,end,...x});
  assert.equal(confirmationTextDe([ev('Besprechung','2026-12-07','14:00','16:00'),ev('Hinfahrt','2026-12-07','12:30','14:00'),ev('Rückfahrt','2026-12-07','16:00','17:30')],NOW),
    '3 Einträge für Montag, 7. Dezember angelegt: Hinfahrt (12:30–14:00), Besprechung (14:00–16:00) und Rückfahrt (16:00–17:30).');
  assert.equal(confirmationTextDe([ev('Jour fixe','2026-12-01','10:00','11:00')],NOW),'«Jour fixe» steht im Kalender (morgen, 10:00–11:00).');
  assert.equal(confirmationTextDe([ev('Jour fixe','2026-12-01','10:00','11:00',{duration_defaulted:true})],NOW),'«Jour fixe» steht im Kalender (morgen, 10:00) · 1 Std. · änderbar.');
  assert.equal(confirmationTextDe([{kind:'event',action:'create',title:'Jour fixe',date:'2026-12-01',time:'9:30',duration_minutes:45}],NOW),'«Jour fixe» steht im Kalender (morgen, 09:30–10:15).');
  assert.equal(confirmationTextDe([ev('A','2026-11-30','10:00','11:00'),{kind:'task',action:'create',title:'B',date:'2026-12-01'}],NOW),'2 Einträge angelegt: A (heute, 10:00–11:00) und B (morgen).');
  assert.equal(confirmationTextDe([{kind:'task',action:'create',title:'A'},{kind:'task',action:'create',title:'B'}],NOW),'2 Einträge angelegt: A und B.');
});
