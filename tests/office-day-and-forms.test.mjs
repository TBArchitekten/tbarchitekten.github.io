// 07.11.2026, Gari: Romy said nothing was pending for tomorrow although "Test" (due 04.11) was still open;
// in Office the Kategorie is superfluous (everything is work); "Neu anlegen" in the calendar must show every field.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createOfficeTools} from '../supabase/functions/office-mcp/office-tools.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const me='11111111-1111-4111-8111-111111111111';
const rows=[
  {id:'a',title:'Test',due_date:'2026-11-04',start_date:'2026-11-04',completed_at:null,user_id:me},
  {id:'b',title:'Heute',due_date:'2026-11-07',completed_at:null,user_id:me},
  {id:'c',title:'Morgen',due_date:'2026-11-08',completed_at:null,user_id:me},
  {id:'d',title:'Mehrtägig',start_date:'2026-11-06',due_date:'2026-11-10',completed_at:null,user_id:me},
  {id:'e',title:'Übermorgen',due_date:'2026-11-09',completed_at:null,user_id:me}];

// Die beiden Prüfungen am alten Assistenten (office-assistant, entfernt am 08.12.2026) entfallen; der Connector bleibt.
test('Connector list_tasks with day behaves the same', async()=>{
  const sb={from:t=>{const c=new Proxy({},{get(_,n){if(n==='then')return ok=>ok({data:t==='isabella_tasks'?rows:[],error:null});return ()=>c}});return c}};
  const tools=createOfficeTools({sb,userId:me,now:()=>new Date('2026-11-07T18:00:00Z')});
  const r=await tools.listTasks({day:'2026-11-08'});
  assert.equal(r.range,'day');assert.equal(r.today,'2026-11-07');
  assert.deepEqual(r.tasks.map(t=>[t.id,!!t.overdue]),[['a',true],['b',false],['c',false],['d',false]]);
});

test('Office: no Kategorie in the task editor, the Termin forms, Heute or the menu; new items are "Arbeit"', ()=>{
  const detail=read('app/task-detail.js'),app=read('app/app.js'),shell=read('app/shell.js'),ahora=read('app/ahora.js'),sync=read('app/sync.js');
  assert.match(detail,/const HIDE_CATEGORY=!!window\.TBA_OFFICE_CONFIG;/);
  assert.match(detail,/kategorie:HIDE_CATEGORY\?'':'<label>Kategorie<select id="taskDetailCategory">'/);
  assert.match(detail,/const categoryKey=opts\.categoryKey\|\|\(HIDE_CATEGORY\?'arbeit':null\);/);
  assert.match(detail,/category_id:categoryField\?\(categoryField\.value\|\|null\):\(ctx\.categoryId\|\|null\)/);
  assert.match(app,/\$\{OFFICE\?'':`<label>Kategorie<select id="editCategory">/);
  assert.match(app,/\$\{OFFICE\?'':`<label>Kategorie<select id="newCat">/);
  assert.match(app,/categoryId:OFFICE\?'arbeit':/);
  assert.match(app,/const groups=OFFICE\n\s*\?\[\.\.\.state\.projects\.map/);
  assert.doesNotMatch(shell,/data-action="categories"/);
  assert.doesNotMatch(ahora,/nameOf\(state\.categories/);
  assert.equal((sync.match(/categoryId:catKey\.get\([te]\.category_id\)\|\|'arbeit'/g)||[]).length,2);
});

test('"Neu anlegen": a task opens the complete editor with the date; Termin has every field; the switch keeps what was typed', ()=>{
  const app=read('app/app.js'),detail=read('app/task-detail.js');
  assert.match(app,/function newPanel\(presetDate=null,kind='task',draft=\{\}\)\{/);
  assert.match(app,/void window\.MINDS_TASK_DETAIL\.open\(\{date,projectKey:draft\.projectKey\|\|null,/);
  assert.match(app,/onSwitchKind:d=>newPanel\(presetDate,'event',d\)/);
  for(const id of ['newTitle','newDate','newTime','newDuration','newProject','newNotes'])assert.ok(app.includes('id="'+id+'"'),id);
  assert.match(app,/duration:Math\.max\(5,Number\(\$\('#newDuration'\)\.value\)\|\|60\),notes:\$\('#newNotes'\)\.value\|\|''/);
  assert.doesNotMatch(app,/MINDS_TASK_DETAIL\.createQuick\(/,'no short form any more');
  assert.match(detail,/id="taskDetailToEvent"/);
  assert.match(detail,/const t=ctx\.task\|\|ctx\.draft\|\|\{\}/);
  assert.match(detail,/ctx\.draft=readDraft\(\);/,'choosing a project keeps the typed title and dates');
});
