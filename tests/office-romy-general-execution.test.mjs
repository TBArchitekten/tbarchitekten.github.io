import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
// Die allgemeine Ausführung lief im alten Assistenten (office-assistant, entfernt am 08.12.2026). Geblieben sind die
// Tabelle der Läufe (Geschichte der Datenbank) und die Karten erzeugter Dateien im Chat.
test('Office runtime isolates sources, metadata and generated files by employee',()=>{
 const sql=read('supabase/migrations/20261105054909_office_romy_capability_runtime_v1.sql');
 for(const needle of [
  'office_romy_capability_runs_owner_select',
  "revoke all on public.office_romy_capability_runs from public,anon,authenticated",
  'grant select on public.office_romy_capability_runs to authenticated',
  'user_id=(select auth.uid())',
  '(select private.office_is_member())',
  'unique(request_id,tool_call_id)',
  'foreign key(conversation_id,user_id)',
  "capability='general_execution'",
  "'xlsx','pptx'",
  'capability_run_id uuid references'
 ])assert.ok(sql.includes(needle),'security invariant missing '+needle);
 for(const removed of ['grant insert on public.office_romy_capability_runs to authenticated',
   'grant update on public.office_romy_capability_runs to authenticated','for insert to authenticated'])
    assert.ok(!sql.includes(removed),'browser cannot forge run state');
});

test('Erzeugte Dateien bleiben Karten im Chat (Bucket des Office)',()=>{
 const app=read('app/app.js');
 assert.ok(app.includes('generated-artifact generated-file'));
 assert.ok(app.includes("OFFICE?'office-romy-artifacts':'minds-artifacts'"));
 assert.ok(!read('app/index.html').includes('office-assistant.js'));
});
