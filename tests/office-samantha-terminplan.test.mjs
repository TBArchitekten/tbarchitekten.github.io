// Samantha im Terminplan, erster Teil (Gari, 28.11.2026: «si sin decir nada entro al Terminplan y le pido a la IA de
// ahí que haga algún cambio, esta IA también se lo debería comentar a Samantha … que es la que debería estar como
// manager de todo»). The Terminplan's AI works as the member's own assistant (name, «du», confirmed way of working);
// what it changes after approval is stored as AI with the request, and the chat knows the last day's changes.
// The database behaviour is proven in tests/sql/office-terminplan-ki-acceptance.sql.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const migration=()=>{
  const f=readdirSync(new URL('../supabase/migrations/',import.meta.url)).filter(x=>x.endsWith('_office_terminplan_ki.sql'));
  assert.equal(f.length,1);return read('supabase/migrations/'+f[0]);
};

test('database: an approved AI change is saved with the same revision check and marked as AI only for that save',()=>{
  const m=migration();
  assert.match(m,/create or replace function public\.office_terminplan_ki_speichern\(p_plan uuid, p_state jsonb, p_revision bigint, p_anfrage text default null\)\nreturns table \(id uuid, server_revision bigint\)\nlanguage plpgsql\nsecurity invoker\nset search_path = ''/);
  assert.match(m,/where t\.id = p_plan and t\.server_revision = p_revision/);
  assert.match(m,/perform set_config\('office\.quelle', 'ki', true\);/);
  assert.match(m,/perform set_config\('office\.quelle', '', true\);\n\s+perform set_config\('office\.anfrage', '', true\);/,'reset after the save');
  assert.match(m,/v_ki boolean := coalesce\(current_setting\('office\.quelle', true\), ''\) = 'ki';/);
  assert.match(m,/if v_ki and v_anfrage <> '' then d := d \|\| jsonb_build_object\('_anfrage', v_anfrage\); end if;/);
  assert.match(m,/case when v_ki then 'ki' else 'person' end, new\.id::text\);/);
  assert.match(m,/revoke all on function public\.office_terminplan_ki_speichern\(uuid, jsonb, bigint, text\) from public, anon;/);
  const ci=read('.github/workflows/verify.yml');
  assert.ok(ci.indexOf('tests/sql/office-terminplan-ki-acceptance.sql')>ci.indexOf('tests/sql/office-assistent-arbeitsweise-acceptance.sql'));
  assert.match(read('tests/sql/office-terminplan-ki-acceptance.sql'),/'falsche_revision=0; B=0; danach=1\|1\|09\.12\.\|-; '/);
});

test('Terminplan page: the request travels with the approved change; anything else is saved as before',()=>{
  const tp=read('terminplan.html');
  assert.match(tp,/if\(result\.kind==='proposal'\)\{dialogueProposal=result\.proposal;dialoguePrompts\.set\(requestId,prompt\)\}/);
  assert.match(tp,/anfrage:String\(dialoguePrompts\.get\(proposal\.request_id\)\|\|''\)\.slice\(0,300\)/);
  assert.match(tp,/const viaKi=!!dialogueApproved&&batch\.signature===dialogueApproved\.signature;/);
  assert.match(tp,/\?await sb\.rpc\('office_terminplan_ki_speichern',\{p_plan:PLAN_ID,p_state:batch\.state,p_revision:serverRevision,p_anfrage:dialogueApproved\.anfrage\|\|null\}\)\n\s+:await plainUpdate\(\);/);
  assert.match(tp,/if\(viaKi&&error&&\['PGRST202','42883'\]\.includes\(String\(error\.code\|\|''\)\)\)\(\{data:updated,error\}=await plainUpdate\(\)\);/);
  assert.match(tp,/\.eq\('id',PLAN_ID\)\.eq\('server_revision',serverRevision\)\n\s+\.select\('id,server_revision'\);/,'manual saves unchanged');
});

test('Terminplan page and AI speak as the member\'s own assistant, with «du» and the confirmed way of working',()=>{
  const tp=read('terminplan.html');
  assert.match(tp,/<strong id="dialogueAssistantName">KI-Assistent<\/strong>/);
  assert.match(tp,/try\{const v=JSON\.parse\(localStorage\.getItem\('minds-assistant-name'\)\|\|'null'\)/);
  assert.match(tp,/const assistantDative=assistantName==='KI-Assistent'\?'den KI-Assistenten':assistantName;/);
  assert.match(tp,/setAttribute\('aria-label','Nachricht an '\+assistantDative\)/);
  const ai=read('supabase/functions/office-terminplan-ai/index.ts');
  assert.match(ai,/import \{cleanRules\} from "\.\.\/_shared\/arbeitsweise\.mjs";/);
  assert.match(ai,/"\\n\\nASSISTANT IDENTITY: You are "\+assistantName\+", the member's own office assistant, working here as the specialist for this Terminplan\."/);
  assert.match(ai,/" In German, address the person informally with «du»\."/);
  assert.match(ai,/:discussionInstructions\(\)\+identityBlock\)\+/,'only in the conversation, not in plan rebuilds or intent parsing');
});

test('the chat knows the last day\'s changes in every turn (engine from Window)',()=>{
  const chat=read('supabase/functions/isabella-chat/index.ts');
  assert.match(chat,/\?recentProjectChanges\(supabaseClient\(req\),assistantUserId\)\.catch\(\(\)=>\[\]\):Promise\.resolve\(\[\]\);/);
  assert.match(chat,/\.\.\.\(officeChanges\.length\?\{cambios_en_proyectos:officeChanges\}:\{\}\),/);
  assert.match(read('supabase/functions/_shared/office-tools.mjs'),/const asked = typeof d\._anfrage === "string" && d\._anfrage\.trim\(\) \? " \(Anfrage: " \+ quoted\(d\._anfrage\) \+ "\)" : "";/);
});
