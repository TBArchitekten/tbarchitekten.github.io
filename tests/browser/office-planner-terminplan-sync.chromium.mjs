// Chromium acceptance: in a real project Planner, «Termine aus Terminplan» shows the date changes of
// linked tasks and writes them only after «Übernehmen». Supabase is a local fake – no network, no production.
// Seit 29.12.2026 (planner-frist.js): Trägt eine Karte eine andere Frist als der Terminplan, steht es an ihr, über dem Board und in der offenen Karte.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(fileURLToPath(new URL('../../',import.meta.url)));
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const pageCss=[...fs.readFileSync(path.join(root,'app/index.html'),'utf8').matchAll(/<link rel="stylesheet" href="([^"]+)">/g)]
  .map(m=>'<link rel="stylesheet" href="'+m[1]+'">').join('');
const fixtures={
  isabella_projects:[{id:'p1',client_key:'p1',name:'Testprojekt',number:'0001',archived:false}],
  minds_work_buckets:[{id:'b1',name:'A5 · Bemusterung',description:'',terminplan_ref:'PSP 04.05 / 04.06',sort_order:0,archived:false}],
  isabella_tasks:[
    {id:'t1',client_key:'t1',title:'Qualitäten vorbereiten',work_bucket_id:'b1',work_status:'not_started',priority:'normal',start_date:'2026-11-16',due_date:'2026-12-04',labels:[],checklist:[],attachments:[],links:[],
     metadata:{office_planner:{task_code:'L3.QUA.1',terminplan_psp:'04.05',terminplan:{instance_id:'plan-1',executes:['prep'],waits_for:[],anchor:null}}}},
    {id:'t2',client_key:'t2',title:'Ohne Verknüpfung',work_bucket_id:'b1',work_status:'not_started',priority:'normal',start_date:null,due_date:null,labels:[],checklist:[],attachments:[],links:[],metadata:{}}
  ],
  office_terminplan_instances:[{id:'plan-1',phase:'LPH3',updated_at:'2026-11-14',state:{groups:[{id:'g5',wbs:'04'}],tasks:[
    {id:'x1',group:'g5',start:'2026-11-03',end:'2026-11-09'},{id:'x2',group:'g5',start:'2026-11-09',end:'2026-11-09'},
    {id:'x3',group:'g5',start:'2026-11-10',end:'2026-11-20'},{id:'x4',group:'g5',start:'2026-11-20',end:'2026-11-20'},
    {id:'prep',group:'g5',start:'2026-11-16',end:'2026-12-11'}]}}]
};
const harness=`<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${pageCss}</head>
<body data-section="work" class="office-app"><div class="app" id="app"><main id="swipeArea" class="swipe-area"><section id="workScreen" class="screen work-screen active" data-screen="work"><div class="work-shell">
<div class="work-head"><div><h1 id="workProjectTitle">Work</h1></div><div class="work-project-switch"></div></div>
<div class="work-tabs"><button data-work-view="overview">Panorama</button><button data-work-view="planner">Planner</button></div>
<div id="workStatus" class="work-status"></div><div id="workBody" class="work-body"></div></div></section></main>
<div id="modalBackdrop" class="backdrop hidden"></div><div id="modal" class="modal hidden"><div class="modal-head"><div id="modalTitle" class="modal-title"></div><button id="closeModal" class="round">×</button></div><div id="modalBody"></div></div></div>
<script>
localStorage.setItem('minds-work-project','p1');localStorage.setItem('minds-work-view','planner');
window.TBA_OFFICE_CONFIG={};window.__writes=[];
const FIX=window.__FIX=window.__eigene||${JSON.stringify(fixtures)};
function q(table){const st={table,op:'select',filters:[],single:false};
  const b=new Proxy({}, {get(_,k){
    if(k==='then')return (res,rej)=>Promise.resolve(run()).then(res,rej);
    if(k==='update'||k==='insert'||k==='upsert'||k==='delete')return v=>{st.op=k;st.value=v;return b};
    if(k==='eq'||k==='in'||k==='is')return (c,v)=>{st.filters.push([k,c,v]);return b};
    if(k==='maybeSingle'||k==='single')return ()=>{st.single=true;return b};
    return ()=>b;}});
  function run(){
    if(st.op!=='select'){window.__writes.push({table,op:st.op,value:st.value,filters:st.filters});
      // Was geschrieben ist, steht danach da.
      if(st.op==='update'){const l=(FIX[table]||[]).filter(r=>st.filters.every(([k,c,v])=>k!=='eq'||r[c]===v));for(const r of l)Object.assign(r,JSON.parse(JSON.stringify(st.value)));return {data:st.single?l[0]||null:l,error:null}}
      return {data:st.single?{id:'new'}:[],error:null}}
    if(window.__weg?.has(table))return {data:null,error:{message:'nicht erreichbar'}};let rows=JSON.parse(JSON.stringify(FIX[table]||[]));window.__gelesen=(window.__gelesen||0)+(table==='office_terminplan_instances'?1:0);
    for(const [k,c,v] of st.filters){if(k==='eq'&&rows.length&&c in rows[0])rows=rows.filter(r=>r[c]===v);if(k==='in')rows=rows.filter(r=>v.includes(r[c]))}
    return {data:st.single?(rows[0]||null):rows,error:null,count:rows.length};}
  return b;}
window.MINDS_SUPABASE={auth:{getSession:async()=>({data:{session:{user:{id:'u1'}}}})},from:q,rpc:async()=>({data:[],error:null}),
  storage:{from:()=>({createSignedUrl:async()=>({data:null,error:null})})}};
window.MINDS_WORK_TEAM={members:async()=>[],open:async()=>{}};
const el=i=>document.getElementById(i);
window.ISABELLA_APP={getState:()=>({}),refresh(){},openModal:(t,h)=>{el('modalTitle').textContent=t;el('modalBody').innerHTML=h;el('modal').classList.remove('hidden');el('modalBackdrop').classList.remove('hidden')},closeModal:()=>{el('modal').classList.add('hidden');el('modalBackdrop').classList.add('hidden')}};
</script>
<script src="./task-team.js"></script><script src="./task-detail.js"></script><script src="./planner-terminplan-sync.js"></script><script src="./planner-frist.js"></script><script src="./work.js"></script></body></html>`;
const server=http.createServer((req,res)=>{
 const pathname=decodeURIComponent((req.url||'').split('?')[0]);
 if(pathname==='/app/__planner_sync__.html'){res.writeHead(200,{'content-type':'text/html'});res.end(harness);return;}
 const file=path.resolve(root,'.'+pathname);
 if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
 fs.readFile(file,(error,buf)=>{if(error){res.writeHead(404);res.end();return;}
   res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(buf);});
}).listen(0);
const browser=await chromium.launch({headless:true});
test.after(async()=>{await browser.close();server.close()});

test('Termine aus Terminplan: preview of changes, writes only after Übernehmen, keeps the link',async()=>{
 const page=await browser.newPage({viewport:{width:1280,height:900}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
   await page.goto(`http://localhost:${server.address().port}/app/__planner_sync__.html#section=work`);
   await page.locator('[data-work-task="t1"]').waitFor({state:'attached'});
   const button=page.locator('[data-work-terminplan-sync]');
   assert.equal(await button.count(),1,'button shown because a task is linked');
   await button.click();
   await page.locator('#workSyncApply').waitFor();
   const text=await page.locator('#modal').innerText();
   assert.match(text,/Qualitäten vorbereiten/);
   assert.match(text,/16\.11\.26 – 04\.12\.26 → 16\.11\.26 – 11\.12\.26/);
   assert.doesNotMatch(text,/Ohne Verknüpfung/);
   assert.deepEqual(await page.evaluate(()=>window.__writes),[],'nothing written before confirmation');
   await page.locator('#workSyncApply').click();
   await page.waitForFunction(()=>window.__writes.length>0);
   const writes=await page.evaluate(()=>window.__writes);
   assert.equal(writes.length,1);
   assert.equal(writes[0].table,'isabella_tasks');
   assert.deepEqual(writes[0].filters,[['eq','id','t1']]);
   assert.equal(writes[0].value.start_date,'2026-11-16');
   assert.equal(writes[0].value.due_date,'2026-12-11');
   assert.equal(writes[0].value.metadata.office_planner.task_code,'L3.QUA.1');
   assert.deepEqual(writes[0].value.metadata.office_planner.terminplan.executes,['prep']);
   assert.deepEqual(errors,[]);
 }finally{await page.close()}
});

/* ---------- Andere Frist als im Terminplan (29.12.2026) ---------- */
const PLAN={id:'plan-1',phase:'LPH3',updated_at:'2026-12-19T08:00:00Z',is_archived:false,state:{groups:[{id:'g5',wbs:'04'}],tasks:[
  {id:'stand',group:'g5',name:'Arbeitsstand 01 erarbeiten',start:'2026-07-27',end:'2026-08-13'},{id:'prep',group:'g5',name:'Bemusterung vorbereiten',start:'2099-11-02',end:'2099-12-04'},{id:'bem',group:'g5',name:'Bemusterung abstimmen',start:'2099-12-08',end:'2099-12-18'}]}};
const karte=(id,title,start,due,executes,mehr={})=>({id,client_key:id,title,project_id:'p1',work_bucket_id:'b1',work_status:'not_started',priority:'normal',start_date:start,due_date:due,completed_at:null,archived_at:null,labels:[],checklist:[],attachments:[],links:[],user_id:'u1',updated_at:'2026-12-20T08:00:00Z',
  metadata:{office_planner:{task_code:'',terminplan_psp:'04.0'+(1+['stand','prep','bem'].indexOf(executes)),work_result:'Ergebnis',terminplan:{instance_id:'plan-1',executes:[executes],waits_for:[],anchor:null}}},...mehr});
const eigene=()=>({...fixtures,isabella_tasks:[karte('k1','Themenpaket Fassade','2099-11-02','2099-12-16','prep'),karte('k2','Schnitte erarbeiten',null,'2099-01-20','stand'),karte('k3','Bemusterung durchführen','2099-12-08','2099-12-18','bem'),karte('k4','Ohne Frist',null,null,'bem'),
  karte('k5','Schon erledigt',null,'2026-08-20','stand',{completed_at:'2026-08-20T10:00:00Z',work_status:'completed'})],office_terminplan_instances:[PLAN]});
async function board(daten=eigene(),kontext={viewport:{width:1280,height:900}}){
  const ctx=await browser.newContext({...kontext,timezoneId:'Europe/Berlin'}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  // Die Daten bleiben beim Neuladen, was sie sind; jede Seite dieses Tests beginnt mit ihnen.
  await page.addInitScript(d=>{window.__eigene=d},daten);await page.goto(`http://localhost:${server.address().port}/app/__planner_sync__.html#section=work`);await page.locator('[data-work-task="k1"]').first().waitFor({state:'attached'});return {ctx,page,fehler};
}
const glatt=t=>t.replace(/\s+/g,' ').trim(),frist=(page,id)=>page.locator('[data-work-task="'+id+'"] .work-frist-chip'),da=(page,id)=>page.evaluate(id=>window.__FIX.isabella_tasks.find(t=>t.id===id),id);

test('An der Karte und über dem Board steht, wo ihre Frist eine andere ist; mit einem Klick gilt der Termin des Terminplans, und «Rückgängig» nimmt ihn zurück',async()=>{
  const {ctx,page,fehler}=await board();
  try{
    await frist(page,'k1').waitFor();assert.equal(glatt(await frist(page,'k1').innerText()),'Plan: 4. Dez.');assert.equal(glatt(await frist(page,'k2').innerText()),'Plan: 13. Aug. 2026','ein anderes Jahr steht dabei');assert.equal(glatt(await frist(page,'k4').innerText()),'Plan: 18. Dez. 2099');
    assert.equal(await frist(page,'k3').count(),0,'gleiche Frist, nichts zu sagen');assert.equal(await frist(page,'k5').count(),0,'erledigt ist erledigt');const zeile=page.locator('.work-frist');assert.match(glatt(await zeile.innerText()),/^3 Karten haben eine andere Frist als im Terminplan\. Ansehen … Später$/);
    if(process.env.FOTOS)await page.screenshot({path:path.join(process.env.FOTOS,'frist-1-board.png')});
    // Der Klick auf den Termin öffnet nicht die Karte, sondern die Frage.
    await frist(page,'k1').click();const m=page.locator('#modal');await m.locator('.pf-paar').waitFor();assert.match(glatt(await m.innerText()),/^Andere Frist als im Terminplan × Themenpaket Fassade Karte bis 16\. Dezember 2099 Terminplan bis 4\. Dezember 2099 «Bemusterung vorbereiten» Terminplan öffnen So lassen Termin übernehmen$/);assert.equal(await page.locator('[data-task-detail]').count(),0);
    if(process.env.FOTOS)await page.screenshot({path:path.join(process.env.FOTOS,'frist-2-frage.png')});
    await m.getByRole('button',{name:'Termin übernehmen'}).click();await page.locator('.work-frist',{hasText:'1 Karte hat jetzt den Termin des Terminplans.'}).waitFor();assert.equal((await da(page,'k1')).due_date,'2099-12-04');assert.equal((await da(page,'k1')).metadata.office_planner.work_result,'Ergebnis');assert.equal(await frist(page,'k1').count(),0);
    await page.getByRole('button',{name:'Rückgängig'}).click();await frist(page,'k1').waitFor();const k=await da(page,'k1');assert.deepEqual([k.start_date,k.due_date,k.metadata.office_planner.terminplan.executes],['2099-11-02','2099-12-16',['prep']]);await page.locator('#workStatus',{hasText:'wieder ihre vorige Frist'}).waitFor();
    // «Später» blendet die Zeile aus, die Karten behalten ihren Hinweis.
    await page.locator('.work-frist').getByRole('button',{name:'Später'}).click();assert.equal(await page.locator('.work-frist').count(),0);assert.equal(await page.locator('.work-frist-chip').count(),3);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('«So lassen»: Die Karte behält ihre Frist ohne Hinweis, bis der Terminplan etwas anderes sagt',async()=>{
  const {ctx,page,fehler}=await board();
  try{
    await frist(page,'k2').click();const m=page.locator('#modal');await m.locator('.pf-paar').waitFor();assert.match(glatt(await m.innerText()),/Dieser Tag ist schon vorbei\. Vielleicht ist der Terminplan nachzuziehen, nicht die Karte\./);await m.getByRole('button',{name:'So lassen'}).click();
    await page.locator('.work-frist',{hasText:'1 Karte behält ihre Frist.'}).waitFor();const k=await da(page,'k2');assert.equal(k.due_date,'2099-01-20');assert.deepEqual(k.metadata.office_planner.terminplan.eigen,{start_date:'2026-07-27',due_date:'2026-08-13'});assert.equal(await frist(page,'k2').count(),0);
    await page.locator('.work-frist').getByRole('button',{name:'Schließen'}).click();await page.locator('.work-frist',{hasText:'2 Karten haben eine andere Frist'}).waitFor();
    // Jemand verschiebt den Vorgang: Beim nächsten Zeichnen steht es wieder da.
    await page.evaluate(()=>{const p=window.__FIX.office_terminplan_instances[0];p.state.tasks[0].end='2099-01-08';p.updated_at='2026-12-30T08:00:00Z'});await page.locator('[data-work-task="k3"] [data-work-toggle]').click();await frist(page,'k2').waitFor();assert.equal(glatt(await frist(page,'k2').innerText()),'Plan: 8. Jan.');assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('«Termine aus Terminplan»: Was im Plan schon vorbei ist, ist nicht angekreuzt; einzelne Karten lassen sich so lassen, und was inzwischen jemand geändert hat, bleibt',async()=>{
  const {ctx,page,fehler}=await board();
  try{
    await page.locator('[data-work-terminplan-sync]').click();const m=page.locator('#modal');await m.locator('#workSyncApply').waitFor();assert.match(glatt(await m.innerText()),/^Termine aus Terminplan × 5 verknüpfte Karten · 1 stimmt schon · 1 erledigt \(unverändert\)/);
    assert.deepEqual(await m.locator('[data-pf]').evaluateAll(l=>l.map(x=>[x.dataset.pf,x.checked])),[['k1',true],['k4',true],['k2',false]]);assert.match(glatt(await m.innerText()),/Im Terminplan schon vorbei Diese Tage liegen zurück\. Meist ist dann der Terminplan nachzuziehen, nicht die Karte\. Terminplan öffnen Schnitte erarbeiten 20\.01\.99 → 27\.07\.26 – 13\.08\.26/);
    assert.equal(await m.locator('#workSyncApply').innerText(),'2 Karten übernehmen');if(process.env.FOTOS)await page.screenshot({path:path.join(process.env.FOTOS,'frist-3-alle.png')});
    await m.locator('[data-pf-lassen="k2"]').click();await m.getByText('Schnitte erarbeiten behält den 20.01.99.').waitFor();
    // Eine Kollegin setzt inzwischen einen anderen Tag an k4.
    await page.evaluate(()=>{window.__FIX.isabella_tasks.find(t=>t.id==='k4').due_date='2099-02-02'});await m.locator('#workSyncApply').click();await page.locator('#workStatus',{hasText:'1 Karte hat jetzt den Termin des Terminplans. 1 Karte hat inzwischen andere Tage und bleibt, wie sie ist.'}).waitFor();
    assert.deepEqual([(await da(page,'k1')).due_date,(await da(page,'k4')).due_date,(await da(page,'k2')).due_date],['2099-12-04','2099-02-02','2099-01-20']);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('In der offenen Karte: Wer die Frist ändert, sieht sofort, was der Terminplan sagt, und kann sie übernehmen oder so lassen',async()=>{
  const {ctx,page,fehler}=await board();
  try{
    await page.locator('[data-work-task="k3"] strong').click();const z=page.locator('[data-task-frist]');await page.locator('#taskDetailDue').waitFor();await page.waitForTimeout(150);assert.equal(glatt(await z.innerText()),'');
    await page.locator('#taskDetailDue').fill('2100-01-11');await page.locator('#taskDetailDue').dispatchEvent('change');await z.locator('.pf-zeile').waitFor();assert.equal(glatt(await z.innerText()),'Im Terminplan bis 18. Dezember 2099. Übernehmen So lassen');if(process.env.FOTOS)await page.screenshot({path:path.join(process.env.FOTOS,'frist-4-karte.png')});
    await z.getByRole('button',{name:'So lassen'}).click();await z.locator('.ruhig').waitFor();assert.equal(glatt(await z.innerText()),'Im Terminplan bis 18. Dezember 2099, hier bewusst anders. Übernehmen');await page.waitForFunction(()=>window.__FIX.isabella_tasks.find(t=>t.id==='k3').metadata.office_planner.terminplan.eigen?.due_date==='2099-12-18');
    await z.getByRole('button',{name:'Übernehmen'}).click();await page.waitForFunction(()=>window.__FIX.isabella_tasks.find(t=>t.id==='k3').due_date==='2099-12-18');assert.equal(await page.locator('#taskDetailDue').inputValue(),'2099-12-18');assert.equal(glatt(await z.innerText()),'');assert.equal((await da(page,'k3')).metadata.office_planner.terminplan.eigen,undefined);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Karten, die dem Terminplan gefolgt sind: einmal eine Zeile mit den Tagen von vorher, vierzehn Tage ein Satz in der Karte',async()=>{
  // Die Datenbank hat k3 eben, k1 gestern und k5 vor drei Wochen verschoben (private.office_karten_folgen).
  const vor=h=>new Date(Date.now()-h*36e5),mit=(t,um,start,due)=>{t.metadata.office_planner.terminplan.gefolgt={um:um.toISOString(),fassung:7,start_date:start,due_date:due};return t},daten=eigene(),je=id=>daten.isabella_tasks.find(t=>t.id===id);
  Object.assign(je('k1'),{due_date:'2099-12-04'});mit(je('k1'),vor(30),'2099-10-19','2099-11-20');mit(je('k3'),vor(1),'2099-12-01','2099-12-11');Object.assign(je('k2'),{start_date:'2026-07-27',due_date:'2026-08-13'});mit(je('k2'),vor(21*24),null,'2026-08-01');Object.assign(je('k4'),{start_date:'2099-12-08',due_date:'2099-12-18'});
  const {ctx,page,fehler}=await board(daten),zeile=page.locator('.work-frist'),tag=d=>d.toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Berlin'});
  try{
    await zeile.waitFor();assert.equal(glatt(await zeile.innerText()),'Der Terminplan hat sich geändert: 2 Karten haben jetzt ihren neuen Termin. Ansehen … Schließen');assert.equal(await page.locator('.work-frist-chip').count(),0);if(process.env.FOTOS)await page.screenshot({path:path.join(process.env.FOTOS,'frist-6-gefolgt.png')});
    await zeile.getByRole('button',{name:'Ansehen …'}).click();const m=page.locator('#modal');await m.locator('#pfGut').waitFor();
    assert.equal(glatt(await m.innerText()),'Neue Termine aus dem Terminplan × Diese Karten trugen die Frist des Terminplans und haben seinen neuen Termin bekommen. Themenpaket Fassade 19.10.99 – 20.11.99 → 02.11.99 – 04.12.99 Bemusterung durchführen 01.12.99 – 11.12.99 → 08.12.99 – 18.12.99 Terminplan öffnen Gut');if(process.env.FOTOS)await page.screenshot({path:path.join(process.env.FOTOS,'frist-7-gefolgt-liste.png')});
    await m.locator('#pfGut').click();assert.equal(await zeile.count(),0);
    // Gelesen ist gelesen, auch nach dem Neuzeichnen; verschiebt sich noch etwas, steht es wieder da.
    await page.locator('[data-work-task="k4"] [data-work-toggle]').click();await page.waitForFunction(()=>window.__FIX.isabella_tasks.find(t=>t.id==='k4').completed_at);await page.waitForTimeout(250);assert.equal(await zeile.count(),0);
    await page.evaluate(()=>{const t=window.__FIX.isabella_tasks.find(t=>t.id==='k1');t.metadata.office_planner.terminplan.gefolgt.um=new Date().toISOString()});await page.locator('[data-work-task="k2"] [data-work-toggle]').click();await zeile.waitFor();
    assert.equal(glatt(await zeile.innerText()),'Der Terminplan hat sich geändert: «Themenpaket Fassade» hat jetzt seinen neuen Termin. Ansehen … Schließen');await zeile.getByRole('button',{name:'Schließen'}).click();assert.equal(await zeile.count(),0);
    // In der Karte: wann, und welche Frist vorher galt. Setzt jemand eine eigene, zählt der Unterschied.
    await page.locator('[data-work-task="k3"] strong').click();const z=page.locator('[data-task-frist]');await z.locator('.pf-zeile').waitFor();assert.equal(glatt(await z.innerText()),'Am '+tag(vor(1))+' mit dem Terminplan verschoben, vorher bis 11. Dezember 2099.');if(process.env.FOTOS)await page.screenshot({path:path.join(process.env.FOTOS,'frist-8-gefolgt-karte.png')});
    await page.locator('#taskDetailDue').fill('2100-01-11');await page.locator('#taskDetailDue').dispatchEvent('change');await z.getByRole('button',{name:'So lassen'}).waitFor();assert.equal(glatt(await z.innerText()),'Im Terminplan bis 18. Dezember 2099. Übernehmen So lassen');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Ist der Terminplan nicht zu lesen, bleibt das Board, wie es ist; am Telefon passt alles hinein',async()=>{
  const {ctx,page,fehler}=await board(eigene(),{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
  try{
    await frist(page,'k1').waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));if(process.env.FOTOS)await page.screenshot({path:path.join(process.env.FOTOS,'frist-5-telefon.png')});
    await page.evaluate(()=>{window.__weg=new Set(['office_terminplan_instances'])});await page.locator('[data-work-task="k3"] [data-work-toggle]').click();await page.waitForFunction(()=>!document.querySelector('.work-frist-chip'));assert.equal(await page.locator('.work-task-card').count(),5);
    await page.evaluate(()=>window.__weg.clear());assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

