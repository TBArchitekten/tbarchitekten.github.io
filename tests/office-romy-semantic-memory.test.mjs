import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
// Die Suche im Gedächtnis lief im alten Assistenten (office-assistant, entfernt am 08.12.2026); das Schema bleibt geprüft.

test('Schema prevents cross-employee writes, removes retracted sources and preserves RLS',()=>{
 const sql=read('supabase/migrations/20261105121124_office_romy_semantic_recall_v1.sql');
 assert.match(sql,/embedding extensions\.vector\(1536\)/);
 assert.match(sql,/references public\.office_assistant_messages\(id\) on delete cascade/);
 assert.match(sql,/references public\.office_romy_memories\(id\) on delete cascade/);
 assert.match(sql,/enable row level security/);
 assert.match(sql,/grant select on public\.office_romy_embeddings to authenticated/);
 assert.doesNotMatch(sql,/grant (insert|update|delete) on public\.office_romy_embeddings to authenticated/);
 assert.match(sql,/e\.user_id=\(select auth\.uid\(\)\)/);
 assert.match(sql,/r\.status='accepted'/);
 assert.match(sql,/office_romy_retraction_vector_cleanup/);
});
