// Chromium: Planner → «Aus der Bibliothek …» (22.12.2026). Ein erfundenes Projekt mit einem gewachsenen Terminplan LPH 5;
// die echten Muster des Büros. Supabase ist ein lokaler Nachbau, der Zeilen behält; kein Netz, keine Produktion.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(fileURLToPath(new URL('../../',import.meta.url)));
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const pageCss=[...fs.readFileSync(path.join(root,'app/index.html'),'utf8').matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map(m=>'<link rel="stylesheet" href="'+m[1]+'">').join('');
const templates=JSON.parse(fs.readFileSync(path.join(root,'supabase/seed/terminplan-templates.json'),'utf8'));
const muster=templates.filter(t=>t.phase==='LPH5').at(-1);
// Der Plan des Projekts: zwei Vorgänge umbenannt, einer entfernt, alles beginnt 2020 (also vorbei) bis auf die letzten.
const state=JSON.parse(JSON.stringify(muster.state));state.project={...state.project,name:'Testhaus',number:'0001'};
const um=(id,name)=>{const t=state.tasks.find(t=>t.id===id);if(t)t.name=name;return !!t};
assert.ok(um('t040','Finalisierung der Pläne 1:50 nach Rücklauf'));
state.tasks=state.tasks.filter(t=>t.id!=='m55');
const vorbei=state.tasks.find(t=>t.id==='t010')||state.tasks.find(t=>t.type!=='milestone');vorbei.start='2020-01-07';vorbei.end='2020-01-10';
const fixtures={
  isabella_projects:[{id:'p1',client_key:'p1',name:'Testhaus',number:'0001',archived:false}],
  office_projects:[{id:'p1',number:'0001',name:'Testhaus',projektleiter_id:'u1'}],office_project_members:[{project_id:'p1',user_id:'u1'}],isabella_people:[{id:'u1',name:'Alex Beispiel'}],
  minds_work_buckets:[{id:'b0',project_id:'p1',name:'Projektorganisation',description:'',terminplan_ref:'',sort_order:0,archived:false}],
  isabella_tasks:[],office_terminplan_templates:templates.map(t=>({...t,is_active:true,updated_at:'2026-12-01'})),
  office_terminplan_instances:[{id:'plan-1',project_id:'p1',phase:'LPH5',is_archived:false,server_revision:3,updated_at:'2026-12-18T10:00:00Z',state}]
};
const harness=`<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${pageCss}</head>
<body data-section="work" class="office-app"><div class="app" id="app"><main id="swipeArea" class="swipe-area"><section id="workScreen" class="screen work-screen active" data-screen="work"><div class="work-shell">
<div class="work-head"><div><h1 id="workProjectTitle">Work</h1></div><div class="work-project-switch"></div></div>
<div class="work-tabs"><button data-work-view="overview">Panorama</button><button data-work-view="planner">Planner</button></div>
<div id="workStatus" class="work-status"></div><div id="workBody" class="work-body"></div></div></section></main>
<div id="modalBackdrop" class="backdrop hidden"></div><div id="modal" class="modal hidden"><div class="modal-head"><div id="modalTitle" class="modal-title"></div><button id="closeModal" class="round">×</button></div><div id="modalBody"></div></div></div>
<script>
localStorage.setItem('minds-work-project','p1');localStorage.setItem('minds-work-view','planner');
window.TBA_OFFICE_CONFIG={};window.__rpc=[];const DB=window.__db=${JSON.stringify(fixtures)};let zahl=0;
function q(table){const st={op:'select',filters:[],single:false,liefern:false};const b={};
  const run=()=>{const rows=DB[table]||(DB[table]=[]);
    const passt=r=>st.filters.every(([k,c,v])=>k==='eq'?r[c]===v:k==='in'?v.includes(r[c]):k==='is'?(r[c]??null)===v:true);
    if(st.op==='insert'){const neu=[].concat(st.value).map(v=>{const r={id:table.slice(0,3)+(++zahl),updated_at:'2026-12-22T10:00:0'+(zahl%10)+'Z',archived:false,...JSON.parse(JSON.stringify(v))};
        if(r.client_key&&rows.some(x=>x.client_key===r.client_key))return null;rows.push(r);return r});
      if(neu.includes(null))return {data:null,error:{code:'23505',message:'duplicate key'}};return {data:st.single?neu[0]:neu,error:null}}
    if(st.op==='update'){const t=rows.filter(passt);t.forEach(r=>Object.assign(r,JSON.parse(JSON.stringify(st.value)),table==='office_terminplan_instances'?{server_revision:r.server_revision+1}:{}));return {data:st.single?t[0]||null:t,error:null}}
    if(st.op==='delete'){DB[table]=rows.filter(r=>!passt(r));return {data:[],error:null}}
    const t=rows.filter(passt);return {data:st.single?t[0]||null:JSON.parse(JSON.stringify(t)),error:null,count:t.length}};
  for(const k of ['insert','update','upsert'])b[k]=v=>{st.op=k==='upsert'?'insert':k;st.value=v;return b};b.delete=()=>{st.op='delete';return b};
  for(const k of ['eq','in','is'])b[k]=(c,v)=>{st.filters.push([k,c,v]);return b};
  for(const k of ['select','order','limit','not','or','neq','gt','gte','lt','lte','ilike','contains','range'])b[k]=()=>b;
  b.maybeSingle=b.single=()=>{st.single=true;return b};b.then=(a,c)=>Promise.resolve(run()).then(a,c);return b}
window.MINDS_SUPABASE={auth:{getSession:async()=>({data:{session:{user:{id:'u1'}}}})},from:q,rpc:async(n,a)=>{window.__rpc.push([n,a]);return {data:[],error:null}},storage:{from:()=>({createSignedUrl:async()=>({data:null,error:null})})}};
window.MINDS_WORK_TEAM={members:async()=>[{id:'u1',name:'Alex Beispiel'}],open:async()=>{}};
const el=i=>document.getElementById(i);
window.ISABELLA_APP={getState:()=>({}),refresh(){},openModal:(t,h)=>{el('modalTitle').textContent=t;el('modalBody').innerHTML=h;el('modal').classList.remove('hidden');el('modalBackdrop').classList.remove('hidden')},closeModal:()=>{el('modal').classList.add('hidden');el('modalBackdrop').classList.add('hidden')}};
</script>
<script src="./task-team.js"></script><script src="./task-detail.js"></script><script src="./planner-terminplan-sync.js"></script><script src="./planner-bibliothek.js"></script><script src="./planner-bibliothek-dialog.js"></script><script src="./work.js"></script></body></html>`;
const server=http.createServer((req,res)=>{
 const pathname=decodeURIComponent((req.url||'').split('?')[0]);
 if(pathname==='/app/__bibliothek__.html'){res.writeHead(200,{'content-type':'text/html'});res.end(harness);return}
 const file=path.resolve(root,'.'+pathname);
 if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return}
 fs.readFile(file,(error,buf)=>{if(error){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(buf)});
}).listen(0);
const browser=await chromium.launch({headless:true});
test.after(async()=>{await browser.close();server.close()});
const FOTOS=process.env.FOTOS;
async function seite(groesse={width:1280,height:900}){
  const page=await browser.newPage({viewport:groesse}),fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  await page.goto(`http://localhost:${server.address().port}/app/__bibliothek__.html#section=work`);
  await page.locator('[data-work-bibliothek]').waitFor();
  return {page,fehler,foto:n=>FOTOS?page.screenshot({path:path.join(FOTOS,n+'.png')}):null};
}
const db=(page,t)=>page.evaluate(t=>window.__db[t],t);

test('Aus der Bibliothek: Ergebnis vorher, Zweifelhaftes oben, ein Klick legt Buckets, Karten und Verbindung an',async()=>{
  const {page,fehler,foto}=await seite();
  try{
    await page.click('[data-work-bibliothek]');
    await page.locator('#pbErgebnis h4').first().waitFor();
    assert.equal(await page.locator('[data-pb-phase="LPH5"]').getAttribute('aria-pressed'),'true','die Phase des Terminplans ist schon gewählt');
    const text=await page.locator('#pbErgebnis').innerText();
    assert.match(text,/Karten mit Termin aus dem Terminplan vom 18\.12\.2026/);assert.match(text,/Bitte prüfen/);assert.match(text,/Termin schon vorbei/);assert.match(text,/Nur, wenn es zutrifft/);
    assert.equal((await db(page,'isabella_tasks')).length,0,'vor dem Klick ist nichts geschrieben');
    await foto('bibliothek-1');
    // Ein umbenannter Vorgang steht als Vorschlag da und lässt sich ändern.
    const wahl=page.locator('[data-pb-vorgang="L5.GRU.2"]');assert.equal(await wahl.count(),1);
    await wahl.selectOption('t040');
    const vorbeiHaken=page.locator('[data-pb-fertig]').first();await vorbeiHaken.check();const code=await vorbeiHaken.getAttribute('data-pb-fertig');
    assert.equal(await page.locator('#pbAnlegen').innerText(),'40 Karten anlegen','ohne die fünf bedingten');
    await page.locator('[data-pb-dazu]').first().check();
    assert.equal(await page.locator('#pbAnlegen').innerText(),'41 Karten anlegen');
    await page.check('#pbLeitung');
    await page.click('#pbAnlegen');await page.locator('#pbFertig').waitFor();
    assert.match(await page.locator('#modalBody').innerText(),/41 Karten angelegt in \d Buckets/);await foto('bibliothek-2');
    const karten=await db(page,'isabella_tasks'),buckets=await db(page,'minds_work_buckets');
    assert.equal(karten.length,41);assert.ok(karten.every(k=>buckets.some(b=>b.id===k.work_bucket_id)));
    assert.equal(karten.find(k=>k.metadata.office_planner.task_code===code).work_status,'completed');
    assert.deepEqual(karten.find(k=>k.metadata.office_planner.task_code==='L5.GRU.2').metadata.office_planner.terminplan.executes,['t040']);
    const rpc=await page.evaluate(()=>window.__rpc.filter(r=>r[0]==='minds_work_set_task_assignees'));
    assert.ok(rpc.length>5&&rpc.every(r=>r[1].p_person_ids[0]==='u1'),'die Karten der Projektleitung');
    // Rückgängig räumt alles wieder weg.
    await page.click('#pbZurueck');await page.waitForFunction(()=>window.__db.isabella_tasks.length===0);
    assert.equal((await db(page,'minds_work_buckets')).length,1);
    assert.deepEqual(fehler,[]);
  }finally{await page.close()}
});

test('Schließen mit offenen Prüfpunkten: das Offene steht als «nicht gemacht»; danach der Rückweg zum Terminplan',async()=>{
  const z=await seite();
  try{
    const p=z.page;
    await p.click('[data-work-bibliothek]');await p.locator('#pbErgebnis h4').first().waitFor();await p.click('#pbAnlegen');await p.locator('#pbFertig').waitFor();
    const ziel=await p.evaluate(()=>{const k=window.__db.isabella_tasks,je={};for(const t of k)for(const id of t.metadata.office_planner.terminplan?.executes||[])(je[id]=je[id]||[]).push(t);
      const id=Object.keys(je).find(i=>je[i].length>=2);je[id].slice(1).forEach(t=>{t.completed_at='2026-12-20T09:00:00Z';t.work_status='completed'});return {vorgang:id,karte:je[id][0].id,punkte:je[id][0].checklist.length}});
    await p.click('#pbFertig');
    await p.locator('[data-work-toggle="'+ziel.karte+'"]').first().click();
    await p.locator('#pbSchliessen').waitFor();assert.equal(await p.locator('[data-pb-punkt]').count(),ziel.punkte);
    await p.locator('[data-pb-punkt]').first().check();await z.foto('bibliothek-3');
    await p.click('#pbSchliessen');await p.waitForFunction(id=>!!window.__db.isabella_tasks.find(t=>t.id===id).completed_at,ziel.karte);
    const k=(await db(p,'isabella_tasks')).find(t=>t.id===ziel.karte);
    assert.equal(k.checklist.filter(c=>c.done).length,1);assert.equal(k.checklist.filter(c=>c.nicht_gemacht).length,ziel.punkte-1);
    await p.locator('.work-abschluss').waitFor();await z.foto('bibliothek-4');
    assert.match(await p.locator('.work-abschluss').innerText(),/erledigt/);
    await p.click('[data-abschluss-ja]');await p.locator('#abJa').waitFor();await z.foto('bibliothek-5');
    await p.click('#abJa');await p.waitForFunction(()=>window.__db.office_terminplan_instances[0].server_revision>3);
    const t=(await db(p,'office_terminplan_instances'))[0].state.tasks.find(t=>t.id===ziel.vorgang);
    assert.equal(t.status,'Abgeschlossen');assert.match(t.actualEnd,/^\d{4}-\d{2}-\d{2}$/);
    assert.equal(await p.locator('.work-abschluss').count(),0);
    // In der Karte: der Punkt trägt «nicht gemacht».
    await p.evaluate(id=>window.MINDS_TASK_DETAIL.open({taskId:id,projectId:'p1'}),ziel.karte);
    await p.locator('.minds-task-check-offen').first().waitFor();assert.equal(await p.locator('.minds-task-check-offen').count(),ziel.punkte-1);await z.foto('bibliothek-6');
    // Belegt ein Werkzeug des Office einen Punkt, steht sein Satz darunter und bleibt beim Abhaken stehen.
    await p.evaluate(id=>{const t=window.__db.isabella_tasks.find(t=>t.id===id);t.completed_at=null;t.work_status='not_started';t.checklist[1]={id:t.checklist[1].id,text:t.checklist[1].text,done:false,beleg:'Machbarkeit, 22.12.2026: Bebauungsplan, § 30 BauGB.'};return window.MINDS_TASK_DETAIL.open({taskId:id,projectId:'p1'})},ziel.karte);
    const satz=p.locator('.minds-task-check-beleg');await satz.waitFor();assert.equal(await satz.innerText(),'Machbarkeit, 22.12.2026: Bebauungsplan, § 30 BauGB.');await satz.scrollIntoViewIfNeeded();await z.foto('bibliothek-8');
    await p.locator('.minds-task-check-row:has(.minds-task-check-beleg) [data-task-check-done]').check();await p.waitForFunction(id=>window.__db.isabella_tasks.find(t=>t.id===id).checklist[1].done===true,ziel.karte);
    assert.match((await db(p,'isabella_tasks')).find(t=>t.id===ziel.karte).checklist[1].beleg,/^Machbarkeit/);
    assert.deepEqual(z.fehler,[]);
  }finally{await z.page.close()}
});

test('iPhone: der Dialog passt in die Breite, die Zeilen stehen untereinander',async()=>{
  const {page,foto}=await seite({width:390,height:844});
  try{
    await page.locator('[data-work-bibliothek]').click();await page.locator('#pbErgebnis h4').first().waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    const m=await page.locator('#modal').boundingBox();assert.ok(m.x>=0&&m.x+m.width<=391);await foto('bibliothek-7');
  }finally{await page.close()}
});
