// The assistant writes in a project only as a card the member confirms (Gari, 28.11.2026: «Que pueda escribir:
// guardar en el Desktop, añadir filas a las listas y crear tareas del Planner, siempre como propuesta»).
// The engine part (office-tools.mjs) is pinned from Window; here: the Office app shows and writes it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const app=read('app/app.js');

test('the cards name what is written where, and nothing is written before «Bestätigen»',()=>{
  assert.match(app,/if\(p\.kind==='planner_task'\)return \['Planner-Aufgabe anlegen',p\.project,p\.title\]/);
  assert.match(app,/if\(p\.kind==='desktop_file'\)return \['Im Desktop speichern',p\.project,p\.file_name\]/);
  assert.match(app,/Das Projektteam sieht die Aufgabe im Planner\./);
  assert.match(app,/Das Projektteam sieht die Datei im Desktop\./);
  assert.match(app,/Erst mit deiner Bestätigung steht die Aufgabe im Planner\./);
  assert.match(app,/if\(p\.kind==='planner_task'\)return applyPlannerTaskProposal\(p\)\n  if\(p\.kind==='desktop_file'\)return applyDesktopFileProposal\(p\)/);
  // Feedback «accepted» only after the write succeeded, as for verified tasks.
  assert.equal((app.match(/const verified=p\.kind==='routine'\|\|p\.kind==='planner_task'\|\|p\.kind==='desktop_file'\|\|/g)||[]).length,2);
  assert.doesNotMatch(app,/textContent='Confirmar'/,'the Office button speaks German');
});

test('the writes check again what may have changed and only take the member\'s own files',()=>{
  assert.match(app,/from\('minds_work_buckets'\)\.select\('id'\)\.eq\('id',p\.bucket_id\)\.eq\('project_id',p\.project_id\)\.eq\('archived',false\)/);
  assert.match(app,/from\('minds_work_folders'\)\.select\('id'\)\.eq\('id',p\.folder_id\)\.eq\('project_id',p\.project_id\)/);
  assert.match(app,/if\(!String\(p\.artifact_path\|\|''\)\.startsWith\(session\.user\.id\+'\/'\)\)throw new Error\('Diese Datei gehört nicht zu deinem Gespräch\.'\);/);
  assert.match(app,/const path=session\.user\.id\+'\/'\+p\.project_id\+'\/'\+\(p\.folder_id\|\|'root'\)\+'\/'/,'the Desktop path the storage rules expect');
  assert.match(app,/if\(error\)\{try\{await sb\.storage\.from\('minds-work'\)\.remove\(\[path\]\)\}catch\{\}throw/,'no orphan file when the record fails');
  assert.match(app,/metadata:\{source:'assistant',request_id:p\.request_id\|\|null\}/);
});

test('the engine module is the pinned copy from Window',()=>{
  const tools=read('supabase/functions/_shared/office-tools.mjs');
  assert.match(tools,/export const OFFICE_TOOL_NAMES = Object\.freeze\(new Set\(\["create_planner_task", "save_to_desktop", "read_project_changes", "note_wish", "propose_list_rows",\n  "send_anfrage", "answer_anfrage", "share_to_wissen", "read_project_list", "frist_passt_so", "entwurf_zeigen", "propose_contact_schedule",\n  "office_anleitung", "read_project_werkzeug", "read_vorschriften", "read_notizbuch", "note_to_notizbuch"\]\)\);/);
  const chat=read('supabase/functions/isabella-chat/index.ts');
  assert.match(chat,/if\(assistantProfile\.id==="office"&&!background\)tools\.push\(\.\.\.\(OFFICE_TOOLS as any\[\]\)\);/);
});
