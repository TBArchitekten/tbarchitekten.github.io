// Fixes from Claude's review of PR #16–#39 (07.11.2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

// Zwei Prüfungen am alten Assistenten (office-assistant, entfernt am 08.12.2026) entfallen.
test('Assignments must belong to the same project as their task',()=>{
  const sql=read('supabase/migrations/20261107062242_office_task_assignees_project_check.sql');
  assert.equal((sql.match(/t\.project_id=office_task_assignees\.project_id/g)||[]).length,2);
  assert.doesNotMatch(sql,/t\.project_id=project_id/);
});

test('Migration files carry the versions recorded in Supabase, without duplicates',()=>{
  const files=readdirSync(new URL('../supabase/migrations/',import.meta.url)).filter(f=>f.endsWith('.sql'));
  const versions=files.map(f=>f.split('_')[0]);
  assert.equal(new Set(versions).size,versions.length,'no duplicate versions');
  for(const v of versions)assert.match(v,/^\d{14}$/);
  assert.ok(files.includes('20261103222203_office_base_v1.sql'));
  assert.ok(files.includes('20261105155214_office_work_multi_assignees_v1.sql'));
  assert.ok(!files.some(f=>f.startsWith('20261028_')),'old-project migrations live in supabase/legacy-migrations');
});

test('One data model: Window tables, team from office_project_members, old Office tables only copied',()=>{
  const sql=read('supabase/migrations/20261107064831_office_unify_window_model_v1.sql');
  assert.match(sql,/add constraint isabella_tasks_project_assignee_team_fkey\s+foreign key \(project_id, assignee_person_id\) references public\.office_project_members\(project_id, user_id\)\s+on delete set null \(assignee_person_id\)/);
  assert.match(sql,/add constraint minds_work_task_assignees_team_fkey[\s\S]{0,160}references public\.office_project_members\(project_id, user_id\)\s+on delete cascade/);
  assert.match(sql,/create function private\.office_in_project_team\(p_project uuid\)/);
  assert.match(sql,/revoke all on function private\.office_in_project_team\(uuid\) from public, anon;/);
  for(const p of ['isabella_tasks_delete','minds_work_buckets_update','minds_work_buckets_delete'])
    assert.match(sql,new RegExp(`alter policy ${p} `));
  for(const t of ['office_tasks','office_task_buckets','office_task_assignees','office_project_folders','office_project_files'])
    assert.match(sql,new RegExp(`from public\\.${t} `),t+' is copied');
  assert.doesNotMatch(sql,/drop table|truncate|delete from/i,'nothing is deleted without Gari');
});

test('Functions deploy manually from the repo, like Window',()=>{
  const wf=read('.github/workflows/deploy-functions.yml');
  assert.match(wf,/workflow_dispatch:/);
  assert.match(wf,/environment: supabase/);
  assert.match(wf,/PROJECT_REF: ynzsbemisjvfgbqcqliq/);
  assert.match(wf,/node --test tests\/\*\.test\.cjs tests\/\*\.test\.mjs/);
  assert.match(wf,/supabase functions deploy "\$f" --project-ref "\$PROJECT_REF" --use-api --yes/);
  const cfg=read('supabase/config.toml');
  for(const f of ['office-admin','office-terminplan-ai'])
    assert.match(cfg,new RegExp(`\\[functions\\.${f}\\]\\nverify_jwt = true`));
  // Entfernt am 08.12.2026: kein Eintrag mehr; aus Supabase nimmt sie der Workflow «Retire Supabase Edge Functions».
  for(const f of ['office-assistant','office-romy-mission-runner'])assert.ok(!cfg.includes(`[functions.${f}]`),f);
});

test('Romy chat in German: no Isabella or Spanish in the send and voice flow',()=>{
  const app=read('app/app.js');
  // Since the shared Window chat (08.11.2026) the German texts come from assistant-i18n (de).
  // Wartezeit sichtbar (08.12.2026): «📨 Wird an … gesendet» bis der Server die Nachricht hat, dann die Schritte aus ai.js.
  assert.match(app,/setChatActivity\(KI\('📨 Wird an \{wen\} gesendet …'\)\);orb\('thinking',KI\('\{Wer\} denkt nach…'\)\)/);
  assert.match(app,/setChatActivity\(KI\('✍️ \{Wer\} antwortet …'\),\{done:'Antwort geschrieben'\}\)/);
  for(const es of ["'Enviando a Isabella…'","'Escuchando…'","primary.textContent='Enviar'","Respuesta interrumpida"])
    assert.ok(!app.includes(es),es);
  assert.doesNotMatch(read('app/dashboard.js'),/ eventos</);
});

// «today» mit überfälligen und mehrtägigen Aufgaben prüfte das Werkzeug des alten Assistenten (entfernt am 08.12.2026).
