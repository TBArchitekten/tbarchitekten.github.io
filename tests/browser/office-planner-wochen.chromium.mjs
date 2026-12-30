// Chromium: der Planner nach Wochen (23.12.2026; Gari: «que un Mitarbeiter sepa … en mi primera semana del LPH3 tengo que hacer estos Aufgaben»).
// Erfundenes Projekt mit den Karten und dem Terminplan des Musters LPH 3, Supabase im Speicher nachgebaut. Kein Netz. FOTOS=<Ordner> für Bilder.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url),root=fileURLToPath(new URL('../../',import.meta.url)),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.md':'text/markdown'};
const server=http.createServer((req,res)=>{
  let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const file=path.join(root,p);if(!file.startsWith(root)){res.writeHead(403);res.end();return}
  fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)});
}).listen(0);
const browser=await chromium.launch({headless:true}),basis=()=>`http://localhost:${server.address().port}/`;
test.after(async()=>{await browser.close();server.close()});
const FOTOS=process.env.FOTOS,ICH='11111111-1111-4111-8111-111111111111',BEN='22222222-2222-4222-8222-222222222222',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',T='dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const B=require('../../app/planner-bibliothek.js'),bib=JSON.parse(fs.readFileSync(path.join(root,'app/data/muster-planner-lph3-v0.3.json'),'utf8')),muster=JSON.parse(fs.readFileSync(path.join(root,'supabase/seed/terminplan-templates.json'),'utf8')).find(t=>t.phase==='LPH3');
// Das Projekt beginnt wie das Muster am 04.01.2027; heute ist Mittwoch, der 13.01.
const HEUTE='2027-01-13T09:00:00+01:00';
function db0(){
  const state=structuredClone(muster.state);state.project={...state.project,entwurf:false};
  const buckets=bib.buckets.map((b,i)=>({id:'b-'+b.id,project_id:P,name:b.title,description:'',terminplan_ref:b.gate,sort_order:i*10,archived:false}));
  const tasks=bib.buckets.flatMap(b=>b.tasks.map((t,i)=>{const s=t.schedule;return {id:t.id,client_key:t.id,title:t.title,project_id:P,work_bucket_id:'b-'+b.id,start_date:s.templateStart,due_date:s.templateEnd,completed_at:null,work_status:'not_started',priority:'normal',labels:[],checklist:[],attachments:[],links:[],sort_order:i*10,work_sort_order:i*10,user_id:ICH,archived_at:null,notes:'',
    metadata:{office_planner:{task_code:t.id,terminplan:{instance_id:T,executes:s.executes,waits_for:s.waitsFor,anchor:s.anchor?{id:s.anchor.taskId,field:'end'}:null}}}}}));
  const je=id=>tasks.find(t=>t.id===id);je('L3.PSV.1').completed_at='2027-01-04T10:00:00Z';je('L3.PLI.1').completed_at='2027-01-08T10:00:00Z';je('L3.SSM.1').completed_at='2027-01-12T10:00:00Z';
  tasks.push({...structuredClone(je('L3.PLI.1')),id:'alt',client_key:'alt',title:'Bestandspläne einscannen',due_date:'2027-01-07',start_date:null,completed_at:null,metadata:{}},{...structuredClone(je('L3.PLI.1')),id:'ohne',client_key:'ohne',title:'Modellbauer anfragen',due_date:null,start_date:null,completed_at:null,metadata:{}});
  // Diese Frist hat jemand von Hand gesetzt: Der Terminplan sagt 26.01.
  je('L3.GRU.1').due_date='2027-01-15';
  return {office_members:[ICH,BEN].map((id,i)=>({user_id:id,email:'p'+i+'@fixture.invalid',display_name:['Anna Beispiel','Ben Muster'][i],role:'member',is_active:true,must_change_password:false})),isabella_people:[{id:ICH,name:'Anna Beispiel'},{id:BEN,name:'Ben Muster'}],
    office_projects:[{id:P,number:'2701',name:'Haus am Hang',status:'aktiv',projektleiter_id:ICH}],isabella_projects:[{id:P,client_key:P,name:'Haus am Hang',number:'2701',archived:false}],office_project_members:[ICH,BEN].map(user_id=>({project_id:P,user_id})),
    minds_work_buckets:buckets,isabella_tasks:tasks,minds_work_task_assignees:[['L3.GRU.1',BEN],['L3.SCH.1',BEN],['L3.PGF.1',BEN],['L3.A1.AUS',ICH],['alt',ICH]].map(([task_id,person_id],i)=>({task_id,person_id,created_at:'2027-01-04T0'+i+':00:00Z'})),
    office_terminplan_instances:[{id:T,project_id:P,phase:'LPH3',state,is_archived:false,updated_at:'2027-01-04T00:00:00Z',server_revision:1}]};
}
async function planner({viewport={width:1360,height:1000},ansicht='board',adresse='#section=work&project='+P}={}){
  const ctx=await browser.newContext({viewport,locale:'de-DE',timezoneId:'Europe/Berlin'}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));await page.clock.setFixedTime(new Date(HEUTE));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8')}));await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.addInitScript(({db,p,a})=>{window.__db0=db;localStorage.setItem('minds-work-project',p);localStorage.setItem('minds-work-view','planner');if(!localStorage.getItem('tba-office-planner-ansicht-v1'))localStorage.setItem('tba-office-planner-ansicht-v1',a)},{db:db0(),p:P,a:ansicht});
  await page.goto(basis()+'app/'+adresse);await page.locator(ansicht==='wochen'?'.ww-woche':'.work-bucket').first().waitFor({timeout:15000});
  return {ctx,page,fehler,foto:n=>FOTOS?page.screenshot({path:path.join(FOTOS,n+'.png')}):null,db:t=>page.evaluate(t=>window.__db[t]||[],t),woche:w=>page.locator('.ww-woche[data-ww="'+w+'"]'),titel:l=>l.locator('strong').allInnerTexts()};
}

test('Vom Board zu den Wochen: diese Woche mit Abgabe, fertig, beginnen und was weiterläuft; eine eigene Frist gilt, und die Zeile darüber sagt es',async()=>{
  const {ctx,page,fehler,foto,db,woche}=await planner();
  try{
    await page.click('[data-ww-ansicht="wochen"]');await page.locator('.ww-diese').waitFor();const w=woche('2027-01-11');
    assert.match(await w.locator('summary').innerText(),/Diese Woche\s+KW 2 · 11\. – 15\. Januar/);assert.match(await w.locator('summary').innerText(),/Vorläufige Planungsgrundlagen an die Fachplaner übermittelt.*, Mi 13\.01\./);assert.equal(await w.evaluate(d=>d.open),true);await foto('planner-wochen');
    const fertig=await w.locator('[data-ww-spalte="fertig"] .ww-karte strong').allInnerTexts();assert.ok(fertig.includes('Planungsgrundlagen für die Fachplaner zusammenstellen')&&fertig.includes('Schnittstellen- und Liefermatrix (v0) aufstellen'));assert.ok(fertig.includes('Grundrisse Arbeitsstand 01 erarbeiten'),'die eigene Frist, 15.01., gilt auch hier');
    assert.match(await w.locator('.ww-karte',{hasText:'Schnittstellen- und Liefermatrix'}).innerText(),/erledigt/);assert.ok((await w.locator('.ww-weiter button').allInnerTexts()).includes('Schnitte Arbeitsstand 01 erarbeiten'));
    const zeile=page.locator('.work-frist');await zeile.waitFor();assert.match(await zeile.innerText(),/^«Grundrisse Arbeitsstand 01 erarbeiten» hat eine andere Frist als im Terminplan\./);assert.equal(await page.locator('.ww-hinweis').count(),0);
    // Was liegen blieb, steht zuerst; was keinen Termin hat, zuletzt; Erledigtes von früher nur als Zahl.
    assert.deepEqual(await page.locator('.ww-woche').evaluateAll(l=>[l[0].dataset.ww,l.at(-1).dataset.ww]),['ueberfaellig','ohne']);assert.match(await woche('ueberfaellig').innerText(),/Bestandspläne einscannen\s+fällig war Do 07\.01\./);assert.match(await page.locator('.ww-fuss').innerText(),/^2 Karten aus früheren Wochen sind erledigt; sie stehen im Board\.$/);
    // Abhaken wie im Board, die Woche bleibt offen.
    await w.locator('.ww-karte',{hasText:'Planungsgrundlagen für die Fachplaner zusammenstellen'}).locator('.work-task-toggle').click();await page.locator('.ww-karte.is-done',{hasText:'Planungsgrundlagen für die Fachplaner zusammenstellen'}).waitFor();assert.ok((await db('isabella_tasks')).find(t=>t.id==='L3.PGF.1').completed_at);
    // Eine Woche zuklappen bleibt auch nach dem nächsten Abhaken so.
    await woche('2027-01-18').locator('summary').click();await w.locator('.ww-karte',{hasText:'Planungsgrundlagen für die Fachplaner zusammenstellen'}).locator('.work-task-toggle').click();await page.waitForFunction(()=>document.querySelector('.ww-woche[data-ww="2027-01-18"]')&&!document.querySelector('.ww-woche[data-ww="2027-01-18"]').open&&!/is-done/.test([...document.querySelectorAll('.ww-karte')].find(k=>/Planungsgrundlagen für die Fachplaner zusammenstellen/.test(k.innerText)).className));
    // Den Termin des Terminplans übernehmen: Die Karte läuft jetzt weiter bis zu seiner Woche.
    await page.locator('.work-frist').getByRole('button',{name:'Ansehen …'}).click();await page.locator('#pfNehmen').click();await page.locator('.work-frist',{hasText:'1 Karte hat jetzt den Termin des Terminplans.'}).waitFor();assert.equal((await db('isabella_tasks')).find(t=>t.id==='L3.GRU.1').due_date,'2027-01-26');
    assert.ok((await w.locator('.ww-weiter button').allInnerTexts()).includes('Grundrisse Arbeitsstand 01 erarbeiten'));
    await page.click('[data-ww-ansicht="board"]');await page.locator('.work-board').waitFor();assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('«Nur meine»: Jede Person sieht ihre Woche, Zahlen und leere Listen ziehen nach',async()=>{
  const {ctx,page,fehler,foto,woche}=await planner({ansicht:'wochen'});
  try{
    await page.selectOption('[data-work-filter="person"]',BEN);const w=woche('2027-01-11');await page.waitForFunction(()=>[...document.querySelectorAll('.ww-karte:not([hidden])')].length<8);
    assert.deepEqual((await w.locator('.ww-karte:visible strong').allInnerTexts()).sort(),['Grundrisse Arbeitsstand 01 erarbeiten','Planungsgrundlagen für die Fachplaner zusammenstellen']);assert.equal(await w.locator('[data-ww-zahl]').innerText(),'2 fertig');assert.equal(await w.locator('.ww-spalte[data-ww-spalte="beginnen"]').isVisible(),false);
    assert.deepEqual(await w.locator('.ww-weiter button:visible').allInnerTexts(),['Schnitte Arbeitsstand 01 erarbeiten']);await foto('planner-wochen-person');
    await page.locator('[data-work-filter-person="mine"]').click();await page.waitForFunction(()=>/Planungsgrundlagen prüfen/.test([...document.querySelectorAll('.ww-woche[data-ww="2027-01-11"] .ww-karte:not([hidden])')].map(k=>k.innerText).join()));assert.match(await page.locator('[data-work-filter-result]').innerText(),/von \d+ Aufgaben/);
    await page.click('[data-work-filter-reset]');assert.ok(await w.locator('.ww-karte:visible').count()>=4);
    // Aus der Woche in die Karte.
    await w.locator('.ww-karte',{hasText:'Planungsgrundlagen prüfen'}).locator('strong').click();await page.locator('.minds-task-detail,.minds-task-dialog,#taskDetail,[data-task-detail]').first().waitFor({timeout:5000}).catch(()=>{});assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Das Muster zeigt Woche 1, 2, 3 … ohne Tage; am iPhone ohne Querscrollen',async()=>{
  const {ctx,page,fehler,foto}=await planner({ansicht:'wochen',viewport:{width:390,height:844}});
  try{
    const breit=()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert.ok(await breit()<=1);await foto('planner-wochen-iphone');
    const neu=async h=>{await page.evaluate(h=>{location.hash=h},h);await page.reload()};await neu('#section=work&muster=LPH3');await page.locator('.ww-muster .ww-woche').first().waitFor({timeout:15000});const erste=page.locator('.ww-muster .ww-woche').first();
    assert.match(await erste.locator('summary').innerText(),/^Woche 1\s+2 fertig · 7 beginnen\s+führt zu A1 · Planungsgrundlagen für Fachplaner$|^Woche 1\s+führt zu A1 · Planungsgrundlagen für Fachplaner\s+2 fertig · 7 beginnen$/);assert.match(await erste.locator('.ww-karte',{hasText:'Grundrisse Arbeitsstand 01'}).innerText(),/Mitarbeiter\/in · bis Woche 4/);
    assert.equal(await page.locator('.ww-muster .work-task-toggle').count(),0,'im Muster hakt niemand etwas ab');assert.equal(await page.locator('.ww-muster .ww-woche').count(),21);assert.ok(await breit()<=1);await foto('planner-wochen-muster-iphone');
    // Das Muster der Vergabe hat keine Tage: Es bleibt ein Board, ohne Wahl.
    await neu('#section=work&muster=LPH6');await page.locator('.work-bucket').first().waitFor({timeout:15000});assert.equal(await page.locator('[data-ww-ansicht]').count(),0);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
