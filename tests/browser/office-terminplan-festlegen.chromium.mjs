// Chromium: Terminplan festlegen (22.12.2026): Vorschlag → Fassung 1 → eine Änderung kehrt zurück und fragt → neue Fassung mit
// Grund → Fassung 2; Stand bleibt frei. Erfundenes Projekt, Supabase im Speicher nachgebaut, kein Netz. FOTOS=<Ordner>.
import test from 'node:test';
import assert from 'node:assert/strict';
import {fensterJa} from './fixtures/fenster.mjs';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url),root=fileURLToPath(new URL('../../',import.meta.url)),core=require('../../office-core.js');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const file=path.join(root,p);if(!file.startsWith(root)){res.writeHead(403);res.end();return}
  fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)})}).listen(0);
const browser=await chromium.launch({headless:true});
test.after(async()=>{await browser.close();server.close()});
const FOTOS=process.env.FOTOS,ICH='11111111-1111-4111-8111-111111111111',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',PLAN='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const v=JSON.parse(fs.readFileSync(path.join(root,'supabase/seed/terminplan-templates.json'),'utf8')).find(t=>t.phase==='LPH2');
async function oeffne({rolle='projektleiter',leitung=ICH,aendern=()=>{},karten=[]}={}){
  const state=core.cloneStateForProject(v.state,{start:'2027-01-11',number:'2701',name:'Haus am Hang',phase:'LPH2',version:v.version,today:'2027-01-08',zieltermin:'2027-03-12'});aendern(state);
  const db={office_members:[{user_id:ICH,email:'p@fixture.invalid',display_name:'Anna Beispiel',role:rolle,is_active:true,must_change_password:false}],office_projects:[{id:P,number:'2701',name:'Haus am Hang',status:'aktiv',projektleiter_id:leitung}],office_project_members:[{project_id:P,user_id:ICH}],
    office_terminplan_instances:[{id:PLAN,project_id:P,owner_id:ICH,project_number:'2701',project_name:'Haus am Hang',phase:'LPH2',template_version:v.version,is_archived:false,server_revision:1,updated_at:'2027-01-08T09:00:00Z',state}],office_projekt_angaben:[{project_id:P,schluessel:'fachplaner',wert:{TWP:'beauftragt',HLS:'angefragt'}}],isabella_tasks:karten};
  const ctx=await browser.newContext({viewport:{width:1440,height:900},locale:'de-DE'}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));await fensterJa(page);
  await page.clock.setFixedTime(new Date('2027-01-12T09:00:00+01:00'));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8')}));await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.addInitScript(db=>{window.__db0=db},db);await page.goto(`http://localhost:${server.address().port}/terminplan.html?id=${PLAN}`);await page.locator('#fsLeiste').waitFor();
  return {ctx,page,fehler,foto:n=>FOTOS?page.screenshot({path:path.join(FOTOS,n+'.png')}):null,plan:()=>page.evaluate(()=>window.__db.office_terminplan_instances[0])};
}
const m06=p=>p.state.tasks.find(t=>t.id==='m06').start;
// Verschiebt einen Vorgang wie eine Person: Dauer im linken Bereich ändern.
async function dauer(page,name,at){const zeile=page.locator('.row.task',{hasText:name}).first();await zeile.scrollIntoViewIfNeeded();await zeile.locator('[data-duration-id]').first().click();const i=page.locator('input[type="number"]:focus');await i.fill(String(at));await i.press('Enter')}

test('Vorschlag, Fassung 1, zurückgenommene Änderung, neue Fassung mit Grund, Fassung 2',async()=>{
  const {ctx,page,fehler,foto,plan}=await oeffne();
  try{
    assert.match(await page.locator('#fsLeiste').innerText(),/Vorschlag[\s\S]*Noch nicht festgelegt/);
    await page.click('[data-fs="festlegen"]');assert.equal(await page.locator('.fs-wahl input[value="TWP"]').isChecked(),true,'beauftragt: schon gewählt');assert.equal(await page.locator('.fs-wahl input[value="HLS"]').isChecked(),false);await foto('fest-1');
    await page.click('.fs-dialog button[type="submit"]');await page.waitForFunction(()=>window.__db.office_terminplan_instances[0].state.project.freigabe?.stand==='festgelegt');
    let p=await plan();assert.deepEqual([p.state.project.freigabe.fassung,p.state.project.freigabe.am,p.state.project.freigabe.abgestimmt.join()],[1,'2027-01-12','TWP']);assert.equal(p.state.project.baselines.length,1);
    assert.match(await page.locator('#fsLeiste').innerText(),/Festgelegt[\s\S]*Fassung 1 vom 12\.01\.2027 · abgestimmt mit Tragwerk/);await foto('fest-2');
    // Ein Termin ändert sich: er kehrt zurück, die Seite fragt.
    const vorher=JSON.stringify(p.state.tasks.map(t=>[t.id,t.start,t.end]));
    await page.evaluate(()=>{const x=document.querySelector('.row.task');x?.click()});
    await dauer(page,'Schnitte',25);await page.locator('.fs-dialog[open]').waitFor();assert.match(await page.locator('.fs-dialog').innerText(),/Der Terminplan ist festgelegt[\s\S]*nicht übernommen/);await foto('fest-3');
    await page.waitForTimeout(700);p=await plan();assert.equal(JSON.stringify(p.state.tasks.map(t=>[t.id,t.start,t.end])),vorher,'nichts gespeichert');
    // Ohne Grund geht es nicht; mit Grund ist die neue Fassung in Arbeit und die Termine sind frei.
    await page.fill('.fs-dialog textarea','Der Auftraggeber entscheidet eine Woche später');await page.click('.fs-dialog button[type="submit"]');await page.waitForFunction(()=>window.__db.office_terminplan_instances[0].state.project.freigabe.stand==='in_arbeit');
    await dauer(page,'Schnitte',25);await page.waitForFunction(a=>JSON.stringify(window.__db.office_terminplan_instances[0].state.tasks.map(t=>[t.id,t.start,t.end]))!==a,vorher);
    assert.match(await page.locator('#fsLeiste').innerText(),/Fassung 2 in Arbeit[\s\S]*Der Auftraggeber entscheidet eine Woche später/);await foto('fest-4');
    await page.click('[data-fs="festlegen"]');await page.fill('.fs-dialog [name="mitgeteilt"]','2027-01-12');await page.click('.fs-dialog button[type="submit"]');await page.waitForFunction(()=>window.__db.office_terminplan_instances[0].state.project.freigabe.fassung===2);
    p=await plan();assert.deepEqual(p.state.project.freigabe.verlauf.map(x=>x.grund||''),['','Der Auftraggeber entscheidet eine Woche später']);assert.equal(p.state.project.baselines.length,2);assert.match(await page.locator('#fsLeiste').innerText(),/dem Auftraggeber mitgeteilt am 12\.01\.2027/);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Verwerfen bringt die festgelegten Termine zurück; ein Mitglied ohne Leitung sieht die Fassung, legt aber nichts fest',async()=>{
  const {ctx,page,plan}=await oeffne();
  try{
    await page.click('[data-fs="festlegen"]');await page.click('.fs-dialog button[type="submit"]');await page.waitForFunction(()=>window.__db.office_terminplan_instances[0].state.project.freigabe?.stand==='festgelegt');const fest=JSON.stringify((await plan()).state.tasks.map(t=>[t.id,t.start,t.end]));
    await page.click('[data-fs="neu"]');await page.fill('.fs-dialog textarea','Versuch');await page.click('.fs-dialog button[type="submit"]');await dauer(page,'Schnitte',25);await page.waitForFunction(a=>JSON.stringify(window.__db.office_terminplan_instances[0].state.tasks.map(t=>[t.id,t.start,t.end]))!==a,fest);
    await page.click('[data-fs="verwerfen"]');await page.waitForFunction(a=>JSON.stringify(window.__db.office_terminplan_instances[0].state.tasks.map(t=>[t.id,t.start,t.end]))===a,fest);assert.equal((await plan()).state.project.freigabe.stand,'festgelegt');
  }finally{await ctx.close()}
  const z=await oeffne({rolle:'member',leitung:'22222222-2222-4222-8222-222222222222'});
  try{assert.equal(await z.page.locator('[data-fs="festlegen"]').count(),0);assert.match(await z.page.locator('#fsLeiste').innerText(),/Vorschlag/)}finally{await z.ctx.close()}
});

test('Karten des Planners folgen: Die Seite sagt nach dem Speichern, wie viele es waren',async()=>{
  // Die Datenbank verschiebt sie mit dem Plan und merkt sich die Fassung (tests/sql/office-karten-folgen-acceptance.sql); hier steht das schon in den Daten.
  const karte=(id,fassung,plan=PLAN)=>({id,title:id,project_id:P,due_date:'2027-02-05',metadata:{office_planner:{terminplan:{instance_id:plan,executes:['x'],...(fassung?{gefolgt:{um:'2027-01-12T08:00:00Z',fassung}}:{})}}}});
  const {ctx,page,fehler}=await oeffne({karten:[karte('k1',2),karte('k2',2),karte('k3',0),karte('k4',2,'cccccccc-cccc-4ccc-8ccc-cccccccccccc'),karte('k5',3)]});
  try{
    const stand=t=>page.locator('#saveState',{hasText:t}).waitFor();
    await dauer(page,'Schnitte',25);await stand('gespeichert · Revision 2 · 2 Karten im Planner verschoben');await dauer(page,'Schnitte',24);await stand('gespeichert · Revision 3 · eine Karte im Planner verschoben');await dauer(page,'Schnitte',23);await stand(/^gespeichert · Revision 4$/);
    await page.waitForTimeout(200);assert.equal(await page.locator('#saveState').innerText(),'gespeichert · Revision 4');assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
