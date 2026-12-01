// Threads in Work (01.12.2026): im Office nimmt ein Thread die begrenzte Geschichte des Hauptchats. Die eigene Unterhaltung
// beim Anbieter bräuchte eine Reservierung der Unterhaltung, die das Office seinen Mitgliedern nicht erlaubt (nur Titel und
// updated_at); jeder Thread-Turn endete mit «conversation_lock: permission denied». Die Rechte bleiben, wie sie sind.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');

test('Thread im Office: begrenzte Geschichte, keine Reservierung, Rechte unverändert',()=>{
  const chat=read('supabase/functions/isabella-chat/index.ts');
  assert.match(chat,/if\(assistantProfile\.multi_user&&turnContract\.provider_history==="scoped_work_thread"\)boundedGlobalChat=true;/);
  assert.match(chat,/if\(!background&&!boundedGlobalChat\)\{\n    try\{\n      conversationInfo=activeConversation=await getOrCreateOpenAIConversation\(/);
  const rls=read('supabase/migrations/20261108203000_office_window_engine_rls_v1.sql');
  assert.match(rls,/grant update \(title,updated_at\) on public\.conversations to authenticated;/,'die Mitglieder ändern weiterhin nur den Titel');
  const manifest=JSON.parse(read('docs/sync-window-engine-manifest.json'));
  assert.equal(manifest.source_sha,'fb635ae1a3a0a0c701068345bf4f19c2399b0a8f');
});
