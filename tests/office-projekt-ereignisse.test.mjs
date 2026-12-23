// What changes in a project reaches the assistant, whoever made it (Gari, 28.11.2026: «la asistente del chat también
// sepa de los cambios que hacen las IAs herramientas … que es la que debería estar como manager de todo»).
// The database writes the events (triggers); the engine (pinned from Window) reads them with the member's session and
// gives the morning message what others changed. The behaviour is proven in tests/sql/office-projekt-ereignisse-acceptance.sql.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const files=readdirSync(new URL('../supabase/migrations/',import.meta.url)).filter(f=>f.endsWith('_office_projekt_ereignisse.sql'));

test('one migration under its registered version: the team reads, only the triggers write, nothing deletes by itself',()=>{
  assert.deepEqual(files,['20261128231728_office_projekt_ereignisse.sql']);
  const m=read('supabase/migrations/'+files[0]);
  assert.match(m,/create policy office_projekt_ereignisse_lesen on public\.office_projekt_ereignisse\n  for select to authenticated using \(\(select private\.office_project_team_has_access\(project_id\)\)\);/);
  assert.match(m,/revoke insert, update, delete, truncate on public\.office_projekt_ereignisse from authenticated;/);
  assert.match(m,/revoke all on public\.office_projekt_ereignisse from anon;/);
  assert.match(m,/revoke all on function private\.office_ereignis\(uuid, text, text, text, jsonb, text, text, text, text\) from public, anon, authenticated;/);
  for(const [name,table] of [['planner','isabella_tasks'],['liste','office_projektdokument_aenderungen'],['desktop','minds_work_files']])
    assert.match(m,new RegExp('create trigger office_ereignis_'+name+' after insert or update or delete on public\\.'+table));
  assert.match(m,/create trigger office_ereignis_terminplan after update of state on public\.office_terminplan_instances/);
  assert.equal((m.match(/security definer\nset search_path = ''/g)||[]).length,5,'every function: definer rights, empty search path');
  assert.equal((m.match(/exception when others then\n\s+raise warning/g)||[]).length,5,'a failing event never stops the real change');
  assert.doesNotMatch(m,/\bdelete from\b/i,'the events themselves never delete; retention is its own migration');
});

test('after 180 days the change stays and the person goes (Gari, 23.12.2026: «hazlo así»); nothing is deleted any more',()=>{
  const sql=read('supabase/migrations/20261223080000_office_rechte_und_aufbewahrung.sql');
  assert.match(sql,/create or replace function private\.office_projekt_ereignisse_aufraeumen\(\)\s*returns integer\s*language plpgsql\s*security definer\s*set search_path = ''/);
  assert.doesNotMatch(sql,/\bdelete from\b/i);
  assert.match(sql,/set wer = null, details = case when e\.bereich = 'liste' then \(e\.details - v_personen\) - 'name' else e\.details - v_personen end/);
  assert.match(sql,/where e\.updated_at < now\(\) - interval '180 days'/);
  assert.match(sql,/revoke all on function private\.office_projekt_ereignisse_aufraeumen\(\) from public, anon, authenticated, service_role;/);
  // Die Rechte aus der ersten Zeit: für nicht Angemeldete keins mehr.
  assert.match(sql,/office_task_assignees, public\.office_terminplan_sources from anon;/);assert.match(sql,/revoke truncate, trigger, references on table/);
});

test('retention: 180 days (Gari\'s OK of 29.11.2026), every night, only the database itself',()=>{
  const f=readdirSync(new URL('../supabase/migrations/',import.meta.url)).filter(x=>x.endsWith('_office_projekt_ereignisse_aufbewahrung.sql'));
  assert.equal(f.length,1);
  const sql=read('supabase/migrations/'+f[0]);
  assert.match(sql,/create or replace function private\.office_projekt_ereignisse_aufraeumen\(\)\s*returns integer\s*language plpgsql\s*security definer\s*set search_path = ''/);
  assert.match(sql,/delete from public\.office_projekt_ereignisse where updated_at < now\(\) - interval '180 days';/);
  assert.equal((sql.match(/delete from/g)||[]).length,1,'nothing else is deleted');
  assert.match(sql,/revoke all on function private\.office_projekt_ereignisse_aufraeumen\(\) from public, anon, authenticated, service_role;/);
  assert.match(sql,/if not exists \(select 1 from cron\.job where jobname = 'office_projekt_ereignisse_aufraeumen_v1'\) then\s*perform cron\.schedule\('office_projekt_ereignisse_aufraeumen_v1', '29 3 \* \* \*',/);
  assert.match(read('tests/sql/office-projekt-ereignisse-acceptance.sql'),/zweiter_lauf=0; app=verweigert; cron=1; anon=0; /);
});

test('no noise: the same thing within 10 minutes is one event, many things at once are one event with a count',()=>{
  const m=read('supabase/migrations/'+files[0]);
  assert.match(m,/e\.ref_id = p_ref and e\.art = 'geaendert'\n\s+and e\.wer is not distinct from v_uid and e\.quelle = v_quelle and e\.updated_at > now\(\) - interval '10 minutes'/);
  assert.match(m,/then t\.v \|\| jsonb_build_object\('alt', e\.details -> t\.k -> 'alt'\)/,'the first «alt» stays');
  assert.match(m,/elsif p_art in \('neu', 'erledigt', 'geloescht'\) and p_gruppe is not null then/);
  assert.match(m,/set anzahl = e\.anzahl \+ 1,/);
  assert.match(m,/if tg_op = 'UPDATE' and old\.neu is not distinct from new\.neu then return null; end if;/,'emptied references are no change');
  assert.match(m,/'desktop:' \|\| coalesce\(new\.folder_id::text, 'oben'\)/);
  assert.match(m,/'liste:' \|\| r\.dokument_id::text/);
  assert.match(m,/case when new\.metadata ->> 'source' = 'assistant' then 'ki' else 'person' end/,'what the assistant wrote after a confirmation counts as KI');
  assert.match(m,/v_quelle := case when r\.quelle = 'romy' then 'ki' else 'person' end;/);
});

test('the SQL acceptance runs in CI after the push name step',()=>{
  const ci=read('.github/workflows/verify.yml');
  const a=ci.indexOf('tests/sql/office-push-eigener-name-acceptance.sql'),b=ci.indexOf('tests/sql/office-projekt-ereignisse-acceptance.sql');
  assert.ok(a>0&&b>a);
  const sql=read('tests/sql/office-projekt-ereignisse-acceptance.sql');
  assert.match(sql,/^begin;/m);assert.match(sql,/^rollback;/m);
  assert.match(sql,/A_liest=11; B_liest=0; schreiben=verweigert; /);
});

test('the engine reads them with the member\'s session and the morning message gets what others changed',()=>{
  const tools=read('supabase/functions/_shared/office-tools.mjs');
  assert.match(tools,/name: "read_project_changes"/);
  assert.match(tools,/const list = \(rows\.data \|\| \[\]\)\.filter\(e => e\.wer !== userId\);/);
  assert.match(tools,/from\("office_projects"\)\.select\("id,number,name"\)\.in\("id", teamIds\)\.eq\("status", "aktiv"\)/,'only active projects of the member\'s teams');
  const chat=read('supabase/functions/isabella-chat/index.ts');
  assert.match(chat,/read_project_changes:"allow"/);
  assert.match(chat,/const result=await readProjectChanges\(supabaseClient\(req\),args,\{me:assistantUserId\}\);/);
  const presence=read('supabase/functions/_shared/isabella-presence.mjs');
  assert.match(presence,/const cambios=p\.id==='office'\?await changesForPresence\(sb,userId,new Date\(sinceMs\)\.toISOString\(\),8\)\.catch\(\(\)=>\[\]\):\[\];/);
  assert.match(presence,/\.\.\.\(cambios\.length\?\{cambios_en_proyectos:cambios\}:\{\}\),/);
});
