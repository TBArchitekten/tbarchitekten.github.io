// Chromium: Terminplan «LPH 1 und 2» für ein Projekt anlegen (22.12.2026): zugesagtes Datum, Arbeitsmodell, Vorschau; dazu
// der Muster-Planner und die Anleitung. Erfundenes Projekt, Attrappe von Supabase, kein Netz. FOTOS=<Ordner> für Bilder.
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
const FOTOS=process.env.FOTOS;
const foto=(page,n,o={})=>FOTOS?page.screenshot({path:path.join(FOTOS,n+'.png'),...o}):null;
const templates=JSON.parse(fs.readFileSync(path.join(root,'supabase/seed/terminplan-templates.json'),'utf8')).filter(t=>t.phase==='LPH2').map((t,i)=>({id:'vorlage-'+i,...t,is_active:true}));
const P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
async function dialog(viewport={width:1280,height:900}){
  const ctx=await browser.newContext({viewport}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(new URL('./fixtures/fake-supabase.js',import.meta.url),'utf8')}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.addInitScript(({P,templates})=>{
    window.__fakeLive=['office_terminplan_instances'];
    window.__fakeRows={office_projects:[{id:P,number:'9101',name:'Testhaus am Hang',status:'aktiv',projektleiter_id:null}],isabella_projects:[{id:P,client_key:P,name:'Testhaus am Hang',number:'9101',archived:false}],
      office_project_members:[{project_id:P,user_id:'11111111-1111-4111-8111-111111111111'}],office_terminplan_templates:templates,office_terminplan_instances:[],office_gewerke:[],office_kosten_instances:[],office_kostenvergleiche:[]};
  },{P,templates});
  await page.goto(`http://localhost:${server.address().port}/app/#section=tools`);
  await page.waitForFunction(()=>!!window.TBA_OFFICE_PROJECTS?.openNewPlan);
  await page.evaluate(P=>window.TBA_OFFICE_PROJECTS.openNewPlan(P,{onCreated:id=>{window.__neu=id}}),P);
  const form=page.locator('#officeCreatePlanForm');await form.waitFor();
  return {ctx,page,form,fehler};
}

test('Zugesagtes Datum: die Schlusspräsentation liegt auf dem Tag; zu früh nennt das Office den frühesten',async()=>{
  const {ctx,page,form,fehler}=await dialog();
  try{
    await form.locator('[name="start"]').fill('2027-01-11');
    const vorschau=()=>page.locator('#officeCreatePlanPreview').innerText();
    await page.waitForFunction(()=>/Schlusspräsentation 04\.03\.2027/.test(document.querySelector('#officeCreatePlanPreview').textContent));
    await foto(page,'lph2-anlegen-1');
    await form.locator('[name="zieltermin"]').fill('2027-03-12');
    await page.waitForFunction(()=>/Schlusspräsentation 12\.03\.2027/.test(document.querySelector('#officeCreatePlanPreview').textContent));
    await form.locator('[name="zieltermin"]').fill('2027-02-10');
    await page.waitForFunction(()=>/reicht es nicht/.test(document.querySelector('#officeCreatePlanPreview').textContent));
    assert.match(await vorschau(),/Zum 10\.02\.2027 reicht es nicht: .*frühestens am 22\.02\.2027/);
    await foto(page,'lph2-anlegen-2');
    await form.locator('[name="zieltermin"]').fill('2027-03-12');await form.locator('[name="arbeitsmodell"]').check();
    await page.waitForFunction(()=>/Schlusspräsentation 12\.03\.2027/.test(document.querySelector('#officeCreatePlanPreview').textContent));
    await form.locator('button[type="submit"]').click();await page.waitForFunction(()=>!!window.__neu);
    const neu=await page.evaluate(()=>window.__writes.find(w=>w.table==='office_terminplan_instances'&&w.op==='insert').value);
    assert.equal(neu.phase,'LPH2');assert.equal(neu.state.project.name,'9101 Testhaus am Hang · LPH 1 und 2');
    assert.equal(neu.state.tasks.find(t=>t.id==='m06').start,'2027-03-12');
    assert.ok(neu.state.tasks.some(t=>t.planningCondition==='arbeitsmodell'),'das Arbeitsmodell ist vereinbart');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Anleitung LPH 1 und 2: jede Karte, Suche, Breite auf dem iPhone',async()=>{
  for(const [n,viewport] of [['pc',{width:1280,height:900}],['iphone',{width:390,height:844}]]){
    const ctx=await browser.newContext({viewport}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));
    try{
      await page.goto(`http://localhost:${server.address().port}/planner-lph2-hilfe.html`);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'passt in die Breite: '+n);
      await foto(page,'lph2-anleitung-'+n);
      await page.goto(`http://localhost:${server.address().port}/planner-lph2-hilfe.html#L2.BAU.1`);await page.waitForTimeout(150);await foto(page,'lph2-anleitung-karte-'+n);
      assert.deepEqual(fehler,[]);
    }finally{await ctx.close()}
  }
});
