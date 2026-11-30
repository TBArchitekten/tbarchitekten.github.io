// Chromium: Wer im Team eines Projekts ist, bearbeitet dessen Terminplan, auch wenn ihn jemand anderes angelegt hat
// (30.11.2026); Kopfzeile und PDF tragen Nummer und Namen aus dem Projekt. Die Datenbank erlaubt das seit dem 05.11.2026 (office_instances_team_update), die KI des Terminplans
// auch; die Seite zeigte den Plan solchen Kolleginnen und Kollegen bis dahin nur zur Ansicht. Supabase ist eine lokale
// Attrappe – kein Netz, keine Produktion.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../../',import.meta.url));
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

const ICH='11111111-1111-4111-8111-111111111111',ANDERE='22222222-2222-4222-8222-222222222222';
const plan={id:'tp-t',owner_id:ANDERE,project_id:'p-t',project_number:'T-02',project_name:'Teamhaus',phase:'LPH5',template_version:'0.3',
  updated_at:'2026-11-30T08:00:00Z',server_revision:1,
  state:{project:{name:'T-02 Teamhaus · LPH 5',phase:'LPH5',start:'2027-01-04',end:'2027-01-15',standDate:'2027-01-04'},
    groups:[{id:'g00',wbs:'00',name:'Projektorganisation',category:'qa'}],
    tasks:[{id:'m00',group:'g00',name:'M00 · Start',type:'milestone',start:'2027-01-04',end:'2027-01-04',category:'ag',dependencies:[]},
      {id:'t001',group:'g00',name:'Grundlagen prüfen',type:'task',start:'2027-01-05',end:'2027-01-11',category:'arch',
        dependencies:[{pred:'m00',rel:'EA',lagDays:1}],pred:'m00',rel:'EA'}]}};
const fake=(rolle,imTeam)=>`(function(){
  const rows={office_members:[{user_id:'${ICH}',email:'t@fixture.invalid',display_name:'Test Kollegin',role:'${rolle}',is_active:true,must_change_password:false}],
    office_terminplan_instances:[${JSON.stringify(plan)}],office_projects:[{id:'p-t',number:'T-03',name:'Teamhaus Süd',projektleiter_id:null}],
    office_project_members:${imTeam?`[{user_id:'${ICH}'}]`:'[]'}};
  window.__gelesen=[];window.__geschrieben=[];
  function builder(table){let single=false;const q={};
    ['select','eq','neq','in','is','lt','lte','gt','gte','order','limit','range','match','not','or','filter','contains']
      .forEach(k=>q[k]=()=>q);
    ['insert','update','upsert','delete'].forEach(k=>q[k]=()=>{window.__geschrieben.push(table+':'+k);return q});
    q.single=()=>{single=true;return q};q.maybeSingle=()=>{single=true;return q};
    q.then=(ok,bad)=>{window.__gelesen.push(table);const r=rows[table]||[];return Promise.resolve({data:single?(r[0]||null):r,error:null}).then(ok,bad)};
    return q}
  const session={access_token:'fake',user:{id:'${ICH}',email:'t@fixture.invalid'},expires_at:Math.floor(Date.now()/1000)+3600};
  const client={auth:{getSession:async()=>({data:{session},error:null}),getUser:async()=>({data:{user:session.user},error:null}),
      onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},
    from:builder,rpc:async()=>({data:null,error:null}),functions:{invoke:async()=>({data:null,error:null})},
    storage:{from:()=>({upload:async()=>({error:null}),remove:async()=>({error:null}),createSignedUrl:async()=>({data:null,error:null})})},
    channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){}};
  window.supabase={createClient:()=>client};
})();`;

async function oeffne(rolle,imTeam){
  const ctx=await browser.newContext({viewport:{width:1320,height:860}});
  const page=await ctx.newPage();const fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake(rolle,imTeam)}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.goto(`http://localhost:${server.address().port}/terminplan.html?id=tp-t`);
  await page.waitForFunction(()=>/Bearbeitung|nur Ansicht/.test(document.querySelector('#officeMode')?.textContent||''));
  return {ctx,page,fehler};
}

test('Teammitglied: der Plan einer Kollegin ist bearbeitbar',async()=>{
  const {ctx,page,fehler}=await oeffne('member',true);
  try{
    assert.equal(await page.textContent('#officeMode'),'Bearbeitung');
    assert.equal(await page.evaluate(()=>document.body.classList.contains('read-only')),false);
    assert.equal(await page.isVisible('#addTaskBtn'),true);
    assert.ok((await page.evaluate(()=>window.__gelesen)).includes('office_project_members'),'die Seite fragt das Team');
    // Nummer und Name kommen aus dem Projekt (umbenannt nach dem Anlegen), ohne dass beim Öffnen gespeichert wird.
    assert.equal(await page.textContent('#officePlanLabel'),'T-03 · Teamhaus Süd · LPH5');
    assert.match(await page.textContent('#printPlanTitle'),/^T-03 · Teamhaus Süd · Planungsterminplan · LPH5$/);
    await page.waitForTimeout(700);
    assert.deepEqual(await page.evaluate(()=>window.__geschrieben),[]);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Nicht im Team, nicht Leitung, nicht Admin: nur Ansicht',async()=>{
  const {ctx,page,fehler}=await oeffne('member',false);
  try{
    assert.equal(await page.textContent('#officeMode'),'nur Ansicht');
    assert.equal(await page.evaluate(()=>document.body.classList.contains('read-only')),true);
    assert.equal(await page.isVisible('#addTaskBtn'),false);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
