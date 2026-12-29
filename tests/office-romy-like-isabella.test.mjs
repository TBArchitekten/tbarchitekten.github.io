// Romy like Isabella (08.11.2026, Gari): app notices as system lines, in the chat and in the Work Threads.
// Die übrigen Prüfungen galten dem alten Assistenten (office-assistant), der am 08.12.2026 entfernt wurde; Chat und
// Threads laufen seit dem 28.11.2026 über den gemeinsamen Motor. Neutral fixtures (public repository).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('2 · App notices render as system lines, not as Romy',()=>{
  const app=read('app/app.js');
  assert.match(app,/function isEventMessage\(m\)\{\n  return m\?\.role==='assistant'&&\(m\.metadata\?\.author==='system'\|\|/);
  assert.match(app,/<div class="message \$\{m\.role\}\$\{event\?' is-event':''\}"/);
  assert.match(app,/isEventMessage\(reply\)\?'Hinweis'/);
  assert.match(read('app/app.css'),/\.message\.assistant\.is-event\{/);
  assert.match(read('app/index.html'),/app\.js\?v=office100/);
});

test('Work Threads show the same system lines; a proposal opens the shared review',()=>{
  const work=read('app/work.js');
  assert.match(work,/if\(role==='assistant'&&m\.metadata\?\.author==='system'\)return `<article class="work-thread-message assistant is-event">/);
  // Since 28.11.2026 the thread runs on the shared engine: its proposals open the same review as the chat.
  assert.match(work,/if\(activeThreadId===thread\.id&&view==='threads'\)await renderThreads\(\);\n    if\(proposal&&!result\?\.incomplete\)window\.MINDS_PROPOSALS\?\.edit\?\.\(proposal\);/);
  assert.match(read('app/app.css'),/\.work-thread-message\.assistant\.is-event\{/);
});
