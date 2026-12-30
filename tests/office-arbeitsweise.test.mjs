// Paso 1 (Gari, 28./29.11.2026): what a member confirms about how the assistant works lives on the server, with history
// and undo, so the chat, the morning message, Live, routines and every device follow the same rules; wishes that need
// new code go to a list the member and the administration see. The database behaviour is proven in
// tests/sql/office-assistent-arbeitsweise-acceptance.sql; the engine and the panel come pinned from Window.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const migration=()=>{
  const f=readdirSync(new URL('../supabase/migrations/',import.meta.url)).filter(x=>x.endsWith('_office_assistent_arbeitsweise.sql'));
  assert.equal(f.length,1);return read('supabase/migrations/'+f[0]);
};

test('database: rules stay in the member\'s own preference; changes only through checked functions, with history',()=>{
  const m=migration();
  assert.match(m,/create or replace function public\.office_assistent_regeln_setzen\(p_regeln jsonb, p_quelle text default 'hand', p_basis jsonb default null\)\nreturns jsonb\nlanguage plpgsql\nsecurity invoker\nset search_path = ''/);
  assert.match(m,/create or replace function public\.office_assistent_regeln_rueckgaengig\(\)\nreturns jsonb\nlanguage plpgsql\nsecurity invoker\nset search_path = ''/);
  assert.doesNotMatch(m,/security definer/,'the member\'s own rights and RLS everywhere');
  assert.match(m,/raise exception 'arbeitsweise_veraltet' using errcode = '40001';/,'another device was faster: nothing changes');
  assert.match(m,/if p_quelle = 'uebernahme' then\n\s+if v_hat then return jsonb_build_object\('status', 'unveraendert', 'regeln', v_alt\); end if;/,'the browser\'s rules never overwrite the server\'s');
  assert.match(m,/set value = coalesce\(public\.isabella_preferences\.value, '\{\}'::jsonb\) \|\| jsonb_build_object\('behaviorRules', v_neu\)/,'other settings stay');
  assert.match(m,/if jsonb_array_length\(v_aus\) > 20 then raise exception 'arbeitsweise_zu_viele'/);
  assert.match(m,/if char_length\(v_text\) > 300 then raise exception 'arbeitsweise_zu_lang'/);
  assert.match(m,/create policy office_assistent_regeln_verlauf_lesen on public\.office_assistent_regeln_verlauf\n\s+for select to authenticated using \(\(select private\.office_is_member\(\)\) and user_id = \(select auth\.uid\(\)\)\);/);
  assert.match(m,/revoke update, delete, truncate on public\.office_assistent_regeln_verlauf from authenticated;/,'history is never rewritten');
  assert.match(m,/revoke all on function public\.office_assistent_regeln_setzen\(jsonb, text, jsonb\) from public, anon;/);
});

test('database: wishes are the member\'s own; the administration sees and answers all; nobody deletes',()=>{
  const m=migration();
  assert.match(m,/using \(\(select private\.office_is_member\(\)\) and \(user_id = \(select auth\.uid\(\)\) or \(select private\.office_is_admin\(\)\)\)\);/);
  assert.match(m,/with check \(\(select private\.office_is_member\(\)\) and user_id = \(select auth\.uid\(\)\) and status = 'offen' and antwort is null\);/);
  assert.match(m,/for update to authenticated using \(\(select private\.office_is_admin\(\)\)\) with check \(\(select private\.office_is_admin\(\)\)\);/);
  assert.match(m,/grant update \(status, antwort\) on public\.office_assistent_wuensche to authenticated;/);
  assert.match(m,/revoke update, delete, truncate on public\.office_assistent_wuensche from authenticated;/);
  assert.doesNotMatch(m,/\bdelete from\b/i);
  const ci=read('.github/workflows/verify.yml');
  assert.ok(ci.indexOf('tests/sql/office-assistent-arbeitsweise-acceptance.sql')>ci.indexOf('tests/sql/office-projekt-ereignisse-acceptance.sql'));
  assert.match(read('tests/sql/office-assistent-arbeitsweise-acceptance.sql'),/wunsch_A=1; wunsch_B=0; wunsch_C=1; antwort_C=geplant\|Kommt im Dezember\.; antwort_A=verweigert; wunsch_status_A=verweigert; /);
});

test('app: a confirmed change of her way of working goes to the server and is reported only once stored',()=>{
  const app=read('app/app.js');
  assert.match(app,/function applyAssistantPreferencesProposal\(p\)\{\n\s+if\(OFFICE\)return applyOfficeRuleProposal\(p\);/);
  assert.match(app,/const result=await personal\.applyRuleProposal\(p\);/);
  assert.match(app,/if\(p\.kind==='assistant_preferences'\)\{if\(OFFICE\)return applyAssistantPreferencesProposal\(p\);/);
  assert.equal((app.match(/p\.kind==='wunsch'\|\|p\.kind==='anfrage'\|\|p\.kind==='anfrage_antwort'\|\|p\.kind==='wissen_beitrag'\|\|p\.kind==='frist_passt'\|\|p\.kind==='list_rows'\|\|\(OFFICE&&p\.kind==='assistant_preferences'\)/g)||[]).length,2,'feedback only after the write, single and batch');
  assert.match(app,/'Übernommen\. Das gilt jetzt im Chat, in der Morgennachricht, in Live und in den Routinen; rückgängig machen kannst du es in «Mein Assistent → Arbeitsweise»\.'/);
  assert.match(app,/setAssistantRules,/);
});

test('app: a wish is a card, written with the member\'s session, and says who sees it',()=>{
  const app=read('app/app.js');
  assert.match(app,/if\(p\.kind==='wunsch'\)return 'Wunsch notieren · '/);
  assert.match(app,/Sichtbar für dich und die Administration, in «Mein Assistent»\./);
  assert.match(app,/if\(p\.kind==='wunsch'\)return applyWishProposal\(p\)/);
  assert.match(app,/await personal\.noteWish\(p\);/);
  assert.match(app,/'Erst mit deiner Bestätigung steht der Wunsch auf der Liste\.'/);
  const html=read('app/index.html');
  assert.match(html,/\.\/app\.js\?v=office103/);assert.match(html,/\.\/office-personal\.js\?v=romy11/);assert.match(html,/\.\/turn-integrity\.js\?v=romy11/);
});

test('engine and panel come from Window: server rules in the chat, morning message and Live; Arbeitsweise in Mein Assistent',()=>{
  assert.match(read('supabase/functions/isabella-chat/index.ts'),/const serverRules=await loadBehaviorRules\(supabaseClient\(req\),assistantUserId\);/);
  assert.match(read('supabase/functions/_shared/isabella-presence.mjs'),/const workRules=rulesInstruction\(ctx\.rules\);/);
  assert.match(read('supabase/functions/_shared/live-context.mjs'),/const work=rulesInstruction\(rules\);/);
  const personal=read('app/office-personal.js');
  assert.match(personal,/sb\.rpc\('office_assistent_regeln_setzen',/);
  assert.match(personal,/t\('h3','Arbeitsweise'\)/);
  assert.match(personal,/t\('h3','Wünsche an das Office'\)/);
});
