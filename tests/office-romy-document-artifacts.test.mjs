import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=(p)=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
// Die Prüfungen am alten Assistenten (office-assistant, entfernt am 08.12.2026) entfallen; Tabelle und Karten bleiben.

test('Office artifacts are private in both PostgreSQL and Storage',()=>{
 const sql=read('supabase/migrations/20261104235735_office_romy_document_artifacts_v1.sql');
 for(const needle of [
   'alter table public.office_romy_artifacts enable row level security',
   'revoke all on public.office_romy_artifacts from public,anon,authenticated',
   'grant select on public.office_romy_artifacts to authenticated',
   'user_id=(select auth.uid())',
   '(select private.office_is_member())',
   "values ('office-romy-artifacts','office-romy-artifacts',false",
   "bucket_id='office-romy-artifacts'",
   '(storage.foldername(objects.name))[1]=(select auth.uid())::text',
   'foreign key(conversation_id,user_id)',
   "metadata jsonb not null default '{}'::jsonb"
 ])assert.ok(sql.includes(needle),'missing private artifact invariant: '+needle);
 assert.ok(!sql.includes('grant insert on public.office_romy_artifacts to authenticated'));
 assert.ok(!sql.includes('grant update on public.office_romy_artifacts to authenticated'));
 assert.ok(!sql.includes('for insert to authenticated'));
});

test('Generated files reuse existing Window artifact cards and survive chat reload',()=>{
 const app=read('app/app.js');
 const html=read('app/index.html');
 assert.ok(app.includes("OFFICE?'office-romy-artifacts':'minds-artifacts'"));
 assert.ok(app.includes('artifacts:Array.isArray(m.metadata?.artifacts)?m.metadata.artifacts:[]'));
 assert.ok(app.includes('data-artifact-file'));
 assert.ok(app.includes('hydrateArtifactFiles('));
 assert.ok(html.includes('app.js?v=office104'));
 assert.ok(!html.includes('office-assistant.js'),'der alte Assistent ist entfernt (08.12.2026)');
 new Function(app);
});
