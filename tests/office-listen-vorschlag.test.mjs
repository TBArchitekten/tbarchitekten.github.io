// Lists through the Projektdokumente specialist (Gari, 28.11.2026, paso 3): Samantha passes the material to
// office-dokumente-ai as the member; the card shows the rows; confirmed, they wait in the list as proposals for the team
// (office_projektdokument_vorschlaege). The engine comes pinned from Window; the browser flow is in
// tests/browser/office-assistent-schreibt.chromium.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('engine: the list tool asks the specialist as the member, for every list of the project (since 29.11.2026)',()=>{
  const tools=read('supabase/functions/_shared/office-tools.mjs'),chat=read('supabase/functions/isabella-chat/index.ts');
  assert.match(tools,/name: "propose_list_rows"/);
  assert.match(tools,/liste: \{ type: "string", enum: \["Klärungsliste", "Entscheidungsliste", "Fachplanerbedarf", "Schnittstellen", "Fragenliste", "Eingang", "Planliste", "Dokumente", "Ausgaben", "Verteiler", "Austausch", "Ablage"\] \}/);
  assert.match(tools,/const answer = await delegate\(\{ action: "vorschlaege", dokument_id: dok\.data\.id, text: p\.material, quelle: clip\(quelle, 200\), hinweis: p\.hinweis \|\| "" \}\);/);
  assert.match(chat,/note_wish:"confirm",propose_list_rows:"confirm"/);
  assert.match(chat,/"office-dokumente-ai",body\),/);
  // The specialist keeps its own checks: team access through RLS, the request limit and no decisions.
  const ai=read('supabase/functions/office-dokumente-ai/index.ts');
  // Seit 07.12.2026 auch «gespraech» (der Assistent in den Listen).
  assert.match(ai,/if\(!\["status","vorschlaege","auswahl","text","zahlen","kuerzen","gespraech"\]\.includes\(action\)\)/);
  assert.match(read('supabase/functions/office-dokumente-ai/core.mjs'),/const felder=ohneEntscheidung\(/);
});

test('app: the card shows the rows, may drop some, and writes them as proposals with the member\'s session',()=>{
  const app=read('app/app.js');
  // Seit dem 29.11.2026 jede Liste: «für die Klärungsliste», «für den Fachplanerbedarf» (listeAkkusativ).
  assert.match(app,/if\(p\.kind==='list_rows'\)\{const n=\(p\.vorschlaege\|\|\[\]\)\.length;return \[n\+\(n===1\?' Vorschlag':' Vorschläge'\)\+' für '\+listeAkkusativ\(p\)/);
  assert.match(app,/data-list-row="\$\{i\}" checked/);
  assert.match(app,/const \{data,error\}=await sb\.from\('office_projektdokument_vorschlaege'\)\.insert\(rows\)\.select\('id'\);/);
  assert.match(app,/if\(error\|\|!Array\.isArray\(data\)\|\|data\.length!==rows\.length\)throw new Error\('Die Vorschläge wurden nicht gespeichert\.'\);/);
  assert.match(app,/p\.kind==='wunsch'\|\|p\.kind==='anfrage'\|\|p\.kind==='anfrage_antwort'\|\|p\.kind==='wissen_beitrag'\|\|p\.kind==='frist_passt'\|\|p\.kind==='list_rows'\|\|\(OFFICE&&p\.kind==='assistant_preferences'\)/);
  assert.match(app,/Entscheidungen trägt die KI nie ein\./);
  assert.doesNotMatch(app.slice(app.indexOf('async function applyListRowsProposal'),app.indexOf('async function applyWishProposal')),/office_projektdokument_zeilen/,'never rows directly');
  assert.match(read('app/turn-integrity.js'),/if\(p\.kind==='list_rows'\)/);
  assert.match(read('app/index.html'),/\.\/app\.js\?v=office103/);
});
