// Terminplan an einem Sonntag (Gari, 06.12.2026: «antes aparecía una línea roja … que me marcaba el día de hoy»): mit
// ausgeblendeten Wochenenden steht die rote Linie zwischen Freitag und Montag. Die gestrichelten Soll-Termine lassen sich
// im Menü «•••» abschalten, und die Wahl bleibt nach dem Neuladen. Supabase ist eine lokale Attrappe.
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
const SCREENSHOTS=process.env.TERMINPLAN_FOTOS||'';

const UID='11111111-1111-4111-8111-111111111111';
const plan={id:'tp-1',owner_id:UID,project_id:'p-1',project_number:'T-01',project_name:'Testhaus',phase:'LPH3',template_version:'1',
  updated_at:'2026-11-24T10:00:00Z',server_revision:3,
  state:{project:{name:'Testhaus',projectNumber:'T-01',projectName:'Testhaus',phase:'LPH3',start:'2026-11-30',end:'2026-12-18',standDate:'2026-11-30',
      baselines:[{id:'BL-001',label:'Vorentwurf',recordedAt:'2026-11-20T09:00:00Z',tasks:[{id:'t1',start:'2026-11-30',end:'2026-12-03'},{id:'t2',start:'2026-12-08',end:'2026-12-14'}]}],
      activeBaselineId:'BL-001'},
    groups:[{id:'g1',name:'Entwurf',wbs:'01'}],
    tasks:[{id:'t1',group:'g1',name:'Vorentwurf prüfen',start:'2026-12-01',end:'2026-12-04',type:'task'},
      {id:'t2',group:'g1',name:'Schnitte fortschreiben',start:'2026-12-07',end:'2026-12-11',type:'task'}]}};
const fake=`(function(){
  const rows={office_members:[{user_id:'${UID}',email:'test@fixture.invalid',display_name:'Test Leitung',role:'admin',is_active:true,must_change_password:false}],
    office_terminplan_instances:[${JSON.stringify(plan)}],office_projects:[{id:'p-1',projektleiter_id:'${UID}'}]};
  function builder(table){let single=false;const q={};
    ['select','eq','neq','in','is','lt','lte','gt','gte','order','limit','range','match','not','or','filter','contains','insert','update','upsert','delete']
      .forEach(k=>q[k]=()=>q);
    q.single=()=>{single=true;return q};q.maybeSingle=()=>{single=true;return q};
    q.then=(ok,bad)=>{const r=rows[table]||[];return Promise.resolve({data:single?(r[0]||null):r,error:null}).then(ok,bad)};
    return q}
  const client={auth:{getSession:async()=>({data:{session:null},error:null})},from:builder,rpc:async()=>({data:null,error:null}),
    functions:{invoke:async()=>({data:null,error:null})},
    storage:{from:()=>({upload:async()=>({error:null}),remove:async()=>({error:null}),createSignedUrl:async()=>({data:null,error:null})})},
    channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){}};
  window.supabase={createClient:()=>client};
})();`;
const rahmenSeite=src=>`<!doctype html><html lang="de"><body style="margin:0"><script>
window.WINDOW_NATIVE={available:true,version:1,call:async(type)=>{
  if(type==='session.get')return {v:1,ok:true,session:{access_token:'fake',expires_at:Math.floor(Date.now()/1000)+3600,
    user:{id:'${UID}',email:'test@fixture.invalid'}}};
  return {v:1,ok:true}}};
</script><iframe id="f" style="width:1300px;height:860px;border:0" src="${src}"></iframe></body></html>`;

test('Sonntag: die rote Linie steht zwischen Freitag und Montag; Soll-Termine aus, auch nach dem Neuladen',async()=>{
  const ctx=await browser.newContext({viewport:{width:1320,height:900},deviceScaleFactor:1});
  await ctx.clock.install({time:new Date('2026-12-06T10:00:00')});
  const page=await ctx.newPage();const fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.route(/\/__rahmen__\.html$/,r=>r.fulfill({contentType:'text/html',body:rahmenSeite('/terminplan.html?id=tp-1')}));
  try{
    await page.goto(`http://localhost:${server.address().port}/__rahmen__.html`);
    const f=page.frameLocator('#f');
    await f.locator('#timelineBody .bar[data-id="t2"]').waitFor({timeout:15000});
    const lage=await f.locator('#timelineBody').evaluate(body=>{
      const w=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cell-w'));
      const linie=body.querySelector('.today-line'),montag=body.querySelector('.bar[data-id="t2"]');
      return {w,links:linie?parseFloat(linie.style.left):null,label:body.querySelector('.today-label')?.textContent,
        montag:montag?parseFloat(montag.style.left):null};
    });
    assert.ok(lage.links!==null,'eine rote Linie');
    assert.equal(lage.label,'HEUTE');
    assert.equal(lage.links,5*lage.w,'nach Mo–Fr 30.11.–04.12., an der Kante zum Montag');
    assert.ok(Math.abs(lage.montag-lage.links)<=4,'der Balken ab Montag beginnt an der Linie');
    assert.equal(await f.locator('.tp-baseline-bar').count(),2,'Soll-Termine gestrichelt');
    if(SCREENSHOTS)await page.screenshot({path:SCREENSHOTS+'/terminplan-sonntag.png'});
    await f.locator('.wz-mehr').click();
    const schalter=f.locator('#tpSollToggle');
    assert.equal(await schalter.isChecked(),true);
    assert.match(await f.locator('label.tp-soll-schalter').innerText(),/Soll-Termine anzeigen \(gestrichelt\)/);
    await schalter.uncheck();
    assert.equal(await f.locator('.tp-baseline-bar').count(),0);
    await page.reload();
    await f.locator('#timelineBody .bar[data-id="t2"]').waitFor({timeout:15000});
    assert.equal(await f.locator('.tp-baseline-bar').count(),0,'bleibt aus');
    assert.equal(await f.locator('#tpSollToggle').isChecked(),false);
    await f.locator('#tpOpenAnalysis').evaluate(b=>b.click());
    assert.equal(await f.locator('#tpShowBaseline').isChecked(),false,'derselbe Schalter in der Auswertung');
    await f.locator('#tpShowBaseline').check();
    assert.equal(await f.locator('.tp-baseline-bar').count(),2);
    assert.equal(await f.locator('#tpSollToggle').isChecked(),true);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
