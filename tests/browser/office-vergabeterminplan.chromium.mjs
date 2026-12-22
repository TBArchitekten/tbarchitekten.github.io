// Chromium: Muster-Vergabeterminplan (LPH 6 und 7, 19.12.2026) im Terminplan, mit einer Attrappe von Supabase (kein
// Netz, keine Produktion). Das Muster kommt aus scripts/vergabe/muster.mjs, wie die Migration. Bildschirmfotos nur, wenn
// VERGABE_FOTOS gesetzt ist.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const {MUSTER}=await import('../../scripts/vergabe/muster.mjs');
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
const FOTOS=process.env.VERGABE_FOTOS||'';
const foto=async(page,name)=>{if(FOTOS)await page.screenshot({path:path.join(FOTOS,name+'.png'),fullPage:false})};

const ICH='11111111-1111-4111-8111-111111111111';
const vorlage={id:'vt-1',phase:'LPH6',title:'Muster-Vergabeterminplan LPH 6 und 7',version:'0.1',is_active:true,state:MUSTER};
const attrappe=`(function(){
  const rows={office_members:[{user_id:'${ICH}',email:'t@fixture.invalid',display_name:'Test Leitung',role:'projektleiter',is_active:true,must_change_password:false}],
    office_terminplan_templates:${JSON.stringify([vorlage])},office_terminplan_instances:[],office_projects:[],office_project_members:[],office_gewerke:[]};
  window.__geschrieben=[];
  function builder(table){let single=false;const q={};
    ['select','eq','neq','in','is','lt','lte','gt','gte','order','limit','range','match','not','or','filter','contains'].forEach(k=>q[k]=()=>q);
    ['insert','upsert','delete','update'].forEach(k=>q[k]=()=>{window.__geschrieben.push(table+':'+k);return q});
    q.single=()=>{single=true;return q};q.maybeSingle=()=>{single=true;return q};
    q.then=(ok,bad)=>{const r=rows[table]||[];return Promise.resolve({data:single?(r[0]||null):r,error:null}).then(ok,bad)};
    return q}
  const session={access_token:'fake',user:{id:'${ICH}',email:'t@fixture.invalid'},expires_at:Math.floor(Date.now()/1000)+3600};
  const client={auth:{getSession:async()=>({data:{session},error:null}),getUser:async()=>({data:{user:session.user},error:null}),
      onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},
    from:builder,rpc:async()=>({data:null,error:null}),functions:{invoke:async()=>({data:null,error:null})},
    storage:{from:()=>({upload:async()=>({error:null}),remove:async()=>({error:null}),createSignedUrl:async()=>({data:null,error:null})})},
    channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){}};
  window.supabase={createClient:()=>client};
})();`;
async function oeffne(seite,viewport={width:1440,height:900}){
  const ctx=await browser.newContext({viewport});
  const page=await ctx.newPage();const fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  page.on('dialog',d=>d.accept());
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:attrappe}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.goto(`http://localhost:${server.address().port}/${seite}`);
  return {ctx,page,fehler};
}

test('Muster-Vergabeterminplan: nur Ansicht, Leiste mit Vergabeübersicht und Hinweisen, Vergabeeinheiten zugeklappt',async()=>{
  const {ctx,page,fehler}=await oeffne('terminplan.html?template=vt-1');
  try{
    await page.waitForFunction(()=>/Muster · nur Ansicht/.test(document.querySelector('#officeMode')?.textContent||''));
    assert.match(await page.locator('#officePlanLabel').textContent(),/Vergabeterminplan/);
    assert.equal(await page.locator('#bzLeiste').isVisible(),false,'keine Leiste des Bauzeitenplans');
    const leiste=page.locator('#vgLeiste');
    await leiste.waitFor();
    const text=await leiste.textContent();
    assert.match(text,/Vergabeterminplan/);assert.match(text,/Baubeginn laut Bauzeitenplan 07\.06\.2027/);
    assert.match(text,/24 Vergabeeinheiten/);assert.match(text,/Vergabe: 2 Hinweise/);
    // Grundlagen, Rohbau und die Termine aus dem Bauzeitenplan offen, die übrigen Vergabeeinheiten zugeklappt.
    assert.equal(await page.locator('.row.group').count(),26);
    assert.ok(await page.locator('.row.task',{hasText:'Bauzeitenplan: Gebäude dicht'}).count()===1);
    assert.ok(await page.locator('.row.task',{hasText:'Vergabeterminplan aufstellen'}).count()===1);
    assert.ok(await page.locator('.row.task',{hasText:'Auftrag: Erd-, Rohbau- und Abdichtungsarbeiten'}).count()===1);
    assert.equal(await page.locator('.row.task',{hasText:'Auftrag: Fenster und Außentüren'}).count(),0);
    await foto(page,'vergabeterminplan-muster');
    // Vergabeübersicht: eine Zeile je Vergabeeinheit; «Zeigen» öffnet sie im Gantt.
    await leiste.locator('[data-vg="uebersicht"]').click();
    await leiste.locator('.vg-tabelle').waitFor();
    assert.equal(await leiste.locator('.vg-tabelle tbody tr').count(),24);
    assert.match(await leiste.locator('.vg-tabelle tbody tr').nth(4).textContent(),/05Fenster und Außentüren09\.08\.2730\.08\.2721 KT/);
    await foto(page,'vergabeterminplan-uebersicht');
    await leiste.locator('.vg-tabelle tbody tr').nth(4).locator('[data-vg="zeigen"]').click();
    await page.locator('.row.selected',{hasText:'Versand: Fenster und Außentüren'}).waitFor();
    // Hinweise: August bei Fenster und Aufzug.
    await leiste.locator('[data-vg="hinweise"]').click();
    await leiste.locator('.bz-liste li').first().waitFor();
    assert.equal(await leiste.locator('.bz-liste li').count(),2);
    assert.match(await leiste.locator('.bz-liste').textContent(),/VE 05 Fenster und Außentüren: Die Angebotsfrist liegt 21 Kalendertage im August/);
    await foto(page,'vergabeterminplan-hinweise');
    assert.deepEqual(await page.evaluate(()=>window.__geschrieben),[],'ein Muster wird nie geschrieben');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

// Lücke 3 der Systemkarte (20.12.2026): der Vergabeterminplan für ein Projekt, aus dessen Bauzeitenplan, als Entwurf.
const {BAUZEITENPLAN:BZ_VILLA}=await import('../../scripts/vergabe/muster.mjs');
async function neuerPlan(instanzen){
  const P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const ctx=await browser.newContext({viewport:{width:1440,height:900}});
  const page=await ctx.newPage();const fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',
    body:fs.readFileSync(new URL('./fixtures/fake-supabase.js',import.meta.url),'utf8')}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.addInitScript(({P,MUSTER,instanzen})=>{
    window.__fakeLive=['office_terminplan_instances'];
    window.__fakeRows={office_projects:[{id:P,number:'T-06',name:'Testvilla',status:'aktiv',projektleiter_id:null}],
      isabella_projects:[{id:P,client_key:P,name:'Testvilla',number:'T-06',archived:false}],
      office_project_members:[{project_id:P,user_id:'11111111-1111-4111-8111-111111111111'}],
      office_terminplan_templates:[{id:'vt-1',phase:'LPH6',version:'0.1',title:'Muster-Vergabeterminplan LPH 6 und 7',is_active:true,state:MUSTER}],
      office_terminplan_instances:instanzen,office_gewerke:[],office_kosten_instances:[],office_kostenvergleiche:[]};
  },{P,MUSTER,instanzen});
  await page.goto(`http://localhost:${server.address().port}/app/#section=tools`);
  await page.waitForFunction(()=>!!window.TBA_OFFICE_PROJECTS?.openNewPlan);
  await page.evaluate(P=>window.TBA_OFFICE_PROJECTS.openNewPlan(P,{onCreated:id=>{window.__neu=id}}),P);
  const form=page.locator('#officeCreatePlanForm');
  await form.waitFor();
  await form.locator('select[name="template"]').selectOption('vt-1');
  return {ctx,page,form,fehler};
}

test('Anlegen im Projekt: aus dem Bauzeitenplan gerechnet, als Entwurf, mit Herkunft; dieselben Termine wie das Muster beim selben Bauzeitenplan',async()=>{
  const bz={id:'bz-1',project_id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',phase:'LPH8',is_archived:false,updated_at:'2026-12-18T09:30:00Z',state:BZ_VILLA};
  const {ctx,page,form,fehler}=await neuerPlan([bz]);
  try{
    await page.waitForFunction(()=>/Vergabeeinheiten aus dem Bauzeitenplan/.test(document.querySelector('#officeCreatePlanPreview')?.textContent||''));
    assert.equal(await page.locator('#officePlanStartLabel').textContent(),'Beginn (aus dem Bauzeitenplan gerechnet)');
    assert.equal(await form.locator('input[name="start"]').isDisabled(),true);
    assert.equal(await page.locator('#officePlanBzWahl').isHidden(),true,'ein Bauzeitenplan: keine Wahl');
    assert.match(await form.locator('[name="extraDays"]').inputValue(),/24\.12\.2026–06\.01\.2027/);
    const vorschau=await page.locator('#officeCreatePlanPreview').textContent();
    assert.match(vorschau,/^24 Vergabeeinheiten aus dem Bauzeitenplan \(Baubeginn 07\.06\.2027\) · Beginn 07\.01\.2027 · erster Versand \d\d\.\d\d\.2027 · letzter Auftrag \d\d\.\d\d\.2028/);
    assert.match(vorschau,/Entsteht als Entwurf; alle Termine bleiben bearbeitbar\.$/);
    assert.match(await page.locator('#officeCreatePlanHinweis').textContent(),/erst nach «Freigeben» im Terminplan stehen die Entscheidungen der Bauherrschaft, Versand, Vergabevorschlag und Auftrag in den Fristen des Teams/);
    await form.locator('button[type="submit"]').click();
    await page.waitForFunction(()=>!!window.__neu);
    const neu=await page.evaluate(()=>window.__writes.find(w=>w.table==='office_terminplan_instances'&&w.op==='insert').value);
    assert.equal(neu.phase,'LPH6');assert.equal(neu.source,'bauzeitenplan');assert.equal(neu.template_id,'vt-1');assert.equal(neu.project_number,'T-06');
    const pr=neu.state.project;
    assert.deepEqual([pr.entwurf,pr.planArt,pr.standLabel,pr.baubeginn,pr.name],[true,'vergabeterminplan','Entwurf','2027-06-07','T-06 Testvilla · Vergabeterminplan']);
    assert.deepEqual(pr.ausBauzeitenplan,{id:'bz-1',stand:'2026-12-18',zeit:'2026-12-18T09:30:00Z'});
    assert.equal(pr.referenzBGF,undefined,'keine Bezugsgröße der Muster-Villa');
    const muster=new Map(MUSTER.tasks.map(t=>[t.id,t]));
    assert.equal(neu.state.tasks.length,MUSTER.tasks.length);
    for(const t of neu.state.tasks)assert.deepEqual([t.start,t.end],[muster.get(t.id).start,muster.get(t.id).end],t.id);
    assert.ok(await page.evaluate(()=>window.__writes.some(w=>w.table==='office_project_abschnitte'&&w.op==='insert'&&w.value.abschnitt==='terminplan')));
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Anlegen im Projekt ohne Bauzeitenplan: erklärt, was fehlt, und legt nichts an',async()=>{
  const lph5={id:'tp-5',project_id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',phase:'LPH5',is_archived:false,updated_at:'2026-12-01T08:00:00Z',
    state:{project:{phase:'LPH5'},groups:[],tasks:[{id:'m07',type:'milestone',name:'M07',start:'2027-03-30',end:'2027-03-30'}]}};
  const {ctx,page,form,fehler}=await neuerPlan([lph5]);
  try{
    await page.waitForFunction(()=>/Bitte zuerst einen Bauzeitenplan anlegen/.test(document.querySelector('#officeCreatePlanPreview')?.textContent||''));
    assert.equal(await form.locator('button[type="submit"]').isDisabled(),true);
    // Zurück zu einem anderen Muster gibt den Knopf wieder frei (hier gibt es nur dieses: der Knopf bleibt gesperrt).
    assert.equal(await page.evaluate(()=>window.__writes.filter(w=>w.table==='office_terminplan_instances').length),0);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
