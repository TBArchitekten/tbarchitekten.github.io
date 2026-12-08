import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
// Fähigkeiten, Gedächtnis und seine Ansicht gehörten zum alten Assistenten (office-assistant, entfernt am 08.12.2026).
// Die Tabelle office_romy_memories bleibt; ihr Schema bleibt geprüft.

test('Memory can only become accepted after its owner reviews a proposal',()=>{
 const sql=read('supabase/migrations/20261105001450_office_romy_skills_memory_v1.sql');
 for(const s of [
   'alter table public.office_romy_memories enable row level security',
   'revoke all on public.office_romy_memories from public,anon,authenticated',
   'grant select on public.office_romy_memories to authenticated',
   'grant update(status,retracted_at)',
   "status='retracted'",
   'owner_reviewed_proposal',
   'source_conversation_id',
   'source_request_id',
   'user_id=(select auth.uid())',
   "check(kind in ('create_task','create_event','remember'))",
   "add column skill_trace jsonb"
 ])assert.ok(sql.includes(s),'Memory/migration invariant missing '+s);
 assert.ok(!sql.includes('grant insert on public.office_romy_memories to authenticated'));
 assert.ok(!sql.includes('grant delete on public.office_romy_memories to authenticated'));
});
