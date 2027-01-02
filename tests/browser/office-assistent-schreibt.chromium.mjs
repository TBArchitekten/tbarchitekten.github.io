// The assistant writes in a project only after the member confirms the card (Gari, 28.11.2026: «siempre como
// propuesta»). Boots the whole Office app with a synthetic Supabase, puts a proposal into the chat and checks what
// is written: a Planner task at the end of its column, or a text in the project's Desktop. No live services.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../../',import.meta.url));
const fake=fs.readFileSync(new URL('./fixtures/fake-supabase.js',import.meta.url),'utf8');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{
  let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';
  const file=path.join(root,p);
  if(!file.startsWith(root)){res.writeHead(403);res.end();return}
  fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}
    res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)});
}).listen(0);
const browser=await chromium.launch({headless:true});
test.after(async()=>{await browser.close();server.close()});

const PROJECT='00000000-0000-4000-8000-0000000000a1',BUCKET='00000000-0000-4000-8000-0000000000b1';
async function boot(rows){
  const page=await browser.newPage({viewport:{width:1400,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)|open-meteo/,r=>r.abort());
  await page.addInitScript(r=>{window.__fakeRows=r},rows);
  await page.goto(`http://localhost:${server.address().port}/app/#section=assistant`);
  await page.waitForTimeout(1500);
  return {page,errors};
}
async function offer(page,proposal){
  await page.evaluate(p=>{
    // As the shared engine delivers it: the canonical rows of the chat, the proposal in the metadata.
    window.ISABELLA_APP.setOfficeMessages([{id:'m-vorschlag',role:'assistant',content:'Vorschlag: bitte prüfen.',created_at:new Date().toISOString(),
      metadata:{assistant_prose:'Hier ist mein Vorschlag.',review_proposals:[p]}}]);
  },proposal);
  await page.click('[data-review-message="m-vorschlag"]');
  await page.waitForSelector('#proposalConfirm');
  return page.evaluate(()=>document.getElementById('modalBody')?.innerText||document.querySelector('.modal')?.innerText||'');
}

test('Planner: the card names project, column and person; confirming writes one task at the end of the column',async()=>{
  const {page,errors}=await boot({minds_work_buckets:[{id:BUCKET}],isabella_tasks:[{id:'t-neu',work_sort_order:30}]});
  try{
    const text=await offer(page,{kind:'planner_task',action:'create',request_id:'r-planner',project_id:PROJECT,project:'2601 Haus am Hang',
      title:'Fliesenmuster anfragen',bucket_id:BUCKET,bucket:'Bemusterung',assignee_id:null,assignee:null,start_date:null,due_date:'2026-12-05',
      notes:'Drei Muster für das Bad im OG.',checklist:['Muster A','Muster B']});
    assert.match(text,/Planner-Aufgabe anlegen · 2601 Haus am Hang · Fliesenmuster anfragen/);
    assert.match(text,/Spalte: Bemusterung · Fällig: 05\.12\.2026/);
    assert.match(text,/Erst mit deiner Bestätigung steht die Aufgabe im Planner\./);
    assert.match(text,/Das Projektteam sieht die Aufgabe im Planner\./);
    await page.evaluate(()=>{window.__writes=[]});
    await page.click('#proposalConfirm');
    await page.waitForTimeout(400);
    const writes=await page.evaluate(()=>window.__writes.filter(w=>w.table==='isabella_tasks'&&w.op==='insert'));
    assert.equal(writes.length,1);
    const row=writes[0].value;
    assert.deepEqual({title:row.title,project_id:row.project_id,work_bucket_id:row.work_bucket_id,work_sort_order:row.work_sort_order,
      work_status:row.work_status,due_date:row.due_date,notes:row.notes,checks:row.checklist.map(x=>[x.text,x.done]),meta:row.metadata},
      {title:'Fliesenmuster anfragen',project_id:PROJECT,work_bucket_id:BUCKET,work_sort_order:40,work_status:'not_started',due_date:'2026-12-05',
       notes:'Drei Muster für das Bad im OG.',checks:[['Muster A',false],['Muster B',false]],meta:{source:'assistant',request_id:'r-planner'}});
    assert.match(await page.evaluate(()=>document.body.innerText),/«Fliesenmuster anfragen» steht im Planner von 2601 Haus am Hang\./);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Desktop: a text from the conversation is stored in the project with a readable name, only after confirming',async()=>{
  const {page,errors}=await boot({minds_work_folders:[{id:'f1'}],office_project_members:[{project_id:PROJECT,user_id:'11111111-1111-4111-8111-111111111111'}]});
  try{
    const text=await offer(page,{kind:'desktop_file',action:'create',request_id:'r-desk',project_id:PROJECT,project:'2601 Haus am Hang',
      folder_id:'f1',folder:'Protokolle',file_name:'Bemusterung Bäder.md',source:'text',mime_type:'text/markdown',text:'# Bäder\n- Fliesen'});
    assert.match(text,/Im Desktop speichern · 2601 Haus am Hang · Bemusterung Bäder\.md/);
    assert.match(text,/Ordner: Protokolle · Text aus dem Gespräch/);
    assert.match(text,/# Bäder/);
    await page.evaluate(()=>{window.__writes=[]});
    await page.click('#proposalConfirm');
    await page.waitForTimeout(400);
    const files=await page.evaluate(()=>window.__writes.filter(w=>w.table==='minds_work_files'&&w.op==='insert'));
    assert.equal(files.length,1);
    const f=files[0].value;
    assert.equal(f.name,'Bemusterung Bäder.md');assert.equal(f.project_id,PROJECT);assert.equal(f.folder_id,'f1');
    assert.equal(f.mime_type,'text/markdown');assert.equal(f.source_kind,'document');
    assert.match(f.storage_path,new RegExp('^[^/]+/'+PROJECT+'/f1/\\d+-[a-z0-9]+-Bemusterung-Bader\\.md$'));
    assert.deepEqual(f.metadata,{source:'assistant',request_id:'r-desk',artifact_id:null});
    assert.match(await page.evaluate(()=>document.body.innerText),/«Bemusterung Bäder\.md» liegt im Desktop von 2601 Haus am Hang im Ordner «Protokolle»\./);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

// Only the project team may store files (rule in the database, also for admins); whoever is not in it is asked once (23.12.2026).
test('Desktop: outside the project team the card asks first; «Abbrechen» writes nothing, joining stores the file',async()=>{
  const {page,errors}=await boot({office_project_members:[]});
  try{
    await offer(page,{kind:'desktop_file',action:'create',request_id:'r-team',project_id:PROJECT,project:'2601 Haus am Hang',folder_id:null,folder:null,file_name:'Notiz.md',source:'text',mime_type:'text/markdown',text:'Notiz'});
    await page.evaluate(()=>{window.__writes=[]});const frage=page.locator('dialog[data-projektteam]'),writes=()=>page.evaluate(()=>window.__writes.map(w=>w.table).filter(x=>['office_project_members','minds_work_files'].includes(x)));
    await page.click('#proposalConfirm');await frage.waitFor();await frage.locator('[data-nein]').click();await page.waitForFunction(()=>/Nicht abgelegt: Dateien ablegen kann nur das Projektteam/.test(document.body.innerText));assert.deepEqual(await writes(),[]);
    await page.click('#proposalConfirm');await frage.waitFor();await frage.locator('[data-ja]').click();await page.waitForFunction(()=>window.__writes.some(w=>w.table==='minds_work_files'));
    assert.deepEqual(await writes(),['office_project_members','minds_work_files']);assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Desktop: a file that is not the member\'s own is refused and nothing is written',async()=>{
  const {page,errors}=await boot({});
  try{
    await offer(page,{kind:'desktop_file',action:'create',request_id:'r-fremd',project_id:PROJECT,project:'2601 Haus am Hang',
      folder_id:null,folder:null,file_name:'Plan.pdf',source:'artifact',artifact_id:'a1',artifact_path:'jemand-anderes/x.pdf',mime_type:'application/pdf'});
    await page.evaluate(()=>{window.__writes=[]});
    await page.click('#proposalConfirm');
    await page.waitForTimeout(400);
    assert.deepEqual(await page.evaluate(()=>window.__writes.filter(w=>w.table==='minds_work_files')),[]);
    assert.match(await page.evaluate(()=>document.body.innerText),/Diese Datei gehört nicht zu deinem Gespräch\./);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Wish: the card says who sees it; confirming writes one wish with the member\'s session',async()=>{
  const {page,errors}=await boot({office_assistent_wuensche:[{id:'w-neu'}]});
  try{
    const text=await offer(page,{kind:'wunsch',action:'create',request_id:'r-wunsch',wunsch:'Der Planner soll Feiertage zeigen.',warum:'Damit keine Frist auf einen Feiertag fällt.'});
    assert.match(text,/Wunsch notieren · Der Planner soll Feiertage zeigen\./);
    assert.match(text,/Erst mit deiner Bestätigung steht der Wunsch auf der Liste\./);
    assert.match(text,/Sichtbar für dich und die Administration, in «Mein Assistent»\./);
    await page.evaluate(()=>{window.__writes=[]});
    await page.click('#proposalConfirm');
    await page.waitForTimeout(400);
    const writes=await page.evaluate(()=>window.__writes.filter(w=>w.table==='office_assistent_wuensche'&&w.op==='insert'));
    assert.equal(writes.length,1);
    assert.deepEqual(writes[0].value,{user_id:'11111111-1111-4111-8111-111111111111',wunsch:'Der Planner soll Feiertage zeigen.',
      warum:'Damit keine Frist auf einen Feiertag fällt.',quelle:'ki'});
    assert.match(await page.evaluate(()=>document.body.innerText),/Notiert\. Den Wunsch siehst du in «Mein Assistent»; die Administration auch\./);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Notizbuch: the card shows the thought and says it is private; it can be changed, and confirming writes it once',async()=>{
  const {page,errors}=await boot({});
  try{
    const text=await offer(page,{kind:'notizbuch_gedanke',action:'create',request_id:'77000000-0000-4000-8000-000000000001',gedanke:'Die Tür spricht.\nDie Wand schweigt.'});
    assert.match(text,/In dein Notizbuch/);assert.match(text,/Die Tür spricht\.\s+Die Wand schweigt\./);
    assert.match(text,/Erst mit deiner Bestätigung steht es dort\./);assert.match(text,/Nur für dich, in «Mein Notizbuch» unter «Buch»\./);
    await page.click('#proposalEdit');await page.fill('#gedankeText','Die Tür spricht, die Wand schweigt.');await page.click('#proposalEditSave');await page.waitForSelector('#proposalConfirm');
    await page.evaluate(()=>{window.__writes=[]});
    await page.click('#proposalConfirm');
    await page.waitForTimeout(400);
    const writes=await page.evaluate(()=>window.__writes.filter(w=>w.table==='office_notizbuch_eintraege'));
    assert.deepEqual(writes.map(w=>[w.op,w.value]),[['upsert',{id:'77000000-0000-4000-8000-000000000001',art:'text',inhalt:'Die Tür spricht, die Wand schweigt.'}]]);
    assert.match(await page.evaluate(()=>document.body.innerText),/Steht in deinem Notizbuch, unter «Buch»\./);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Way of working: a confirmed rule goes to the server, based on what the server has, and says where it counts',async()=>{
  const {page,errors}=await boot({isabella_preferences:[{value:{behaviorRules:['Kurz antworten.'],curiosityEnabled:true}}]});
  try{
    await page.evaluate(()=>{const c=window.MINDS_SUPABASE;c.rpc=async(name,args)=>{window.__calls.push('rpc:'+name);window.__rpc=[name,args];
      return {data:{status:'ok',regeln:args.p_regeln},error:null}}});
    const text=await offer(page,{kind:'assistant_preferences',action:'update',request_id:'r-regel',add_rules:['Morgens zuerst die Termine, dann die Fristen.'],remove_rules:[]});
    assert.match(text,/1 Regel übernehmen/);
    assert.match(text,/Gilt danach im Chat, in der Morgennachricht, in Live und in den Routinen; rückgängig in «Mein Assistent»\./);
    await page.click('#proposalConfirm');
    await page.waitForTimeout(400);
    assert.deepEqual(await page.evaluate(()=>window.__rpc),['office_assistent_regeln_setzen',
      {p_regeln:['Kurz antworten.','Morgens zuerst die Termine, dann die Fristen.'],p_quelle:'ki',p_basis:['Kurz antworten.']}]);
    assert.deepEqual(await page.evaluate(()=>window.ISABELLA_APP.getState().assistantPreferences.behaviorRules),['Kurz antworten.','Morgens zuerst die Termine, dann die Fristen.']);
    assert.match(await page.evaluate(()=>document.body.innerText),/Übernommen\. Das gilt jetzt im Chat, in der Morgennachricht, in Live und in den Routinen/);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Lists: the specialist\'s rows wait in the list as proposals for the team, only after confirming',async()=>{
  const DOK='00000000-0000-4000-8000-0000000000d1';
  const {page,errors}=await boot({office_projektdokument_vorschlaege:[{id:'v1'},{id:'v2'}]});
  try{
    const text=await offer(page,{kind:'list_rows',action:'create',request_id:'r-liste',project_id:PROJECT,project:'2601 Haus am Hang',
      dokument_id:DOK,art:'klaerungsliste',liste:'Klärungsliste',quelle:'Gespräch mit Samantha',hinweise:[],
      vorschlaege:[{art:'neu',zeile_id:null,nr:null,titel:'Rauchabzug Treppenhaus T2 klären',daten:{sachverhalt:'Rauchabzug Treppenhaus T2 klären',disziplin:'BRS'},fundstelle:'Mail Antonia, 27.11.',begruendung:'Frage des Brandschutzplaners'},
        {art:'aenderung',zeile_id:'z3',nr:3,titel:'in Klärung',daten:{status:'in Klärung'},fundstelle:'Mail Antonia, 27.11.',begruendung:''}]});
    assert.match(text,/2 Vorschläge für die Klärungsliste · 2601 Haus am Hang/);
    assert.match(text,/Neu · Rauchabzug Treppenhaus T2 klären \(Mail Antonia, 27\.11\.\)/);
    assert.match(text,/Ändern Nr 3 · status: in Klärung/);
    assert.match(text,/Erst mit deiner Bestätigung liegen die Vorschläge in der Liste\./);
    assert.match(text,/Entscheidungen trägt die KI nie ein\./);
    await page.evaluate(()=>{window.__writes=[]});
    await page.click('#proposalConfirm');
    await page.waitForTimeout(400);
    const writes=await page.evaluate(()=>window.__writes.filter(w=>w.table==='office_projektdokument_vorschlaege'&&w.op==='insert'));
    assert.equal(writes.length,1);
    assert.deepEqual(writes[0].value,[
      {dokument_id:DOK,zeile_id:null,art:'neu',daten:{sachverhalt:'Rauchabzug Treppenhaus T2 klären',disziplin:'BRS'},fundstelle:'Mail Antonia, 27.11.',begruendung:'Frage des Brandschutzplaners',quelle:'Gespräch mit Samantha'},
      {dokument_id:DOK,zeile_id:'z3',art:'aenderung',daten:{status:'in Klärung'},fundstelle:'Mail Antonia, 27.11.',begruendung:'',quelle:'Gespräch mit Samantha'}]);
    assert.match(await page.evaluate(()=>document.body.innerText),/In der Klärungsliste von 2601 Haus am Hang warten jetzt 2 Vorschläge; das Team übernimmt oder verwirft sie dort \(Work → Listen\)\./);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});
