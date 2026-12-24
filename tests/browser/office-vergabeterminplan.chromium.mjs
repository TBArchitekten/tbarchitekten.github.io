// Chromium: Muster-Vergabeterminplan (LPH 6 und 7, 19.12.2026) im Terminplan, mit einer Attrappe von Supabase (kein
// Netz, keine Produktion). Das Muster kommt aus scripts/vergabe/muster.mjs, wie die Migration. Bildschirmfotos nur, wenn
// VERGABE_FOTOS gesetzt ist.
import test from 'node:test';
import assert from 'node:assert/strict';
import {fensterJa} from './fixtures/fenster.mjs';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';

const require=createRequire(import.meta.url);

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
  await fensterJa(page);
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

// Der Bauzeitenplan ändert sich, nachdem der Vergabeterminplan daraus entstand (23.12.2026): Die Leiste sagt, welche Vergaben es betrifft, der
// Dialog zeigt bisher und neu, und erst ein Mensch übernimmt es. Erfundenes Projekt, die Datenbank im Speicher.
test('Nachziehen: Die Leiste nennt die betroffenen Vergaben, der Dialog zeigt sie, übernommen wird mit einem Klick',async()=>{
  const V=require('../../vergabe.js'),B=require('../../bauzeit.js'),C=require('../../office-core.js'),{MUSTER:BZP}=await import('../../scripts/bauzeitenplan/muster.mjs'),kopie=x=>JSON.parse(JSON.stringify(x));
  const ICH='11111111-1111-4111-8111-111111111111',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',PLAN='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',BZ='cccccccc-cccc-4ccc-8ccc-cccccccccccc',frei=C.parseNonWorkingDates(B.weihnachtspause(2027,2030)).dates;
  const bz=bb=>B.erzeugen({muster:BZP,merkmale:B.standardMerkmale(BZP),baubeginn:bb,frei,core:C,projekt:{number:'2702',name:'Atelierhaus Moos'},heute:'2027-01-04'}).state,alt=bz('2028-03-06'),neu=bz('2028-04-18');
  const plan=V.fuerProjekt({muster:MUSTER,bauzeitenplan:{id:BZ,updated_at:'2027-01-04T09:00:00Z',state:alt},core:C,frei,projekt:{number:'2702',name:'Atelierhaus Moos'},heute:'2027-01-04'}).state;
  // Freigegeben; eine Vergabe ist erteilt, eine ist bei den Bietern.
  Object.assign(plan.project,{entwurf:false,freigegeben:{am:'2027-01-05'},standLabel:'Freigegeben',standDate:'2027-01-05'});for(const t of plan.tasks)if(t.ve==='02'||t.ve==='05'&&['entscheidung','lv','kosten','freigabe','versand'].includes(t.schritt))Object.assign(t,{status:'Abgeschlossen',progress:100});
  const oeffne=async({bauzeit,zeit,mitglied=true,viewport={width:1440,height:900}})=>{
    const zeile=(id,phase,state,updated_at)=>({id,project_id:P,owner_id:mitglied?ICH:'22222222-2222-4222-8222-222222222222',project_number:'2702',project_name:'Atelierhaus Moos',phase,template_version:'0.1',is_archived:false,server_revision:1,updated_at,state:kopie(state)});
    const db={office_members:[{user_id:ICH,email:'p@fixture.invalid',display_name:'Anna Beispiel',role:mitglied?'projektleiter':'mitarbeiter',is_active:true,must_change_password:false}],office_projects:[{id:P,number:'2702',name:'Atelierhaus Moos',status:'aktiv',projektleiter_id:mitglied?ICH:null}],
      office_project_members:mitglied?[{project_id:P,user_id:ICH}]:[],office_terminplan_instances:[zeile(PLAN,'LPH6',plan,'2027-01-05T09:00:00Z'),zeile(BZ,'LPH8',bauzeit,zeit)],office_projekt_angaben:[],office_gewerke:[]};
    const ctx=await browser.newContext({viewport,locale:'de-DE',timezoneId:'Europe/Berlin'}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));await page.clock.setFixedTime(new Date('2027-01-12T09:00:00+01:00'));
    await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8')}));await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
    await page.addInitScript(db=>{window.__db0=db},db);await page.goto(`http://localhost:${server.address().port}/terminplan.html?id=${PLAN}`);await page.locator('#vgLeiste').waitFor();return {ctx,page,fehler,stand:()=>page.evaluate(()=>window.__db.office_terminplan_instances[0].state)};
  };
  const a=await oeffne({bauzeit:neu,zeit:'2027-01-11T10:00:00Z'});
  try{
    const {page}=a,leiste=page.locator('#vgLeiste');await leiste.locator('[data-vg="nachziehen"]').waitFor();assert.match(await leiste.innerText(),/Aus dem Bauzeitenplan vom 04\.01\.2027 · seitdem geändert \(11\.01\.2027\): betrifft 17 Vergaben/);
    await leiste.locator('[data-vg="nachziehen"]').click();const dlg=page.locator('dialog.vg-nachzug[open]');await dlg.waitFor();if(process.env.FOTOS)await page.screenshot({path:process.env.FOTOS+'/vg-nachziehen.png'});
    const zeilen=(await dlg.locator('tbody tr').allInnerTexts()).map(x=>x.replace(/\s+/g,' ')),von=ve=>zeilen.find(z=>z.startsWith(ve+' '));assert.equal(zeilen.length,17);assert.match(await dlg.innerText(),/Baubeginn 06\.03\.28 → 18\.04\.28/);
    assert.match(von('02'),/ Auftrag erteilt, bleibt /);assert.match(von('05'),/ LV ist bei den Bietern, die Termine bleiben /);assert.match(von('06'),/^06 Sonnenschutz \d+ Arbeitstage später · noch 5 Arbeitstage Puffer \d\d\.\d\d\.\d\d → \d\d\.\d\d\.\d\d /);assert.match(await dlg.innerText(),/Der Plan ist freigegeben: Die Fristen des Teams folgen sofort/);
    // Abbrechen ändert nichts; Übernehmen schreibt genau, was da stand, und hält den bisherigen Stand als Basisplan fest.
    await dlg.locator('[data-zu]').click();assert.equal((await a.stand()).project.ausBauzeitenplan.zeit,'2027-01-04T09:00:00Z');await leiste.locator('[data-vg="nachziehen"]').click();await dlg.locator('button[type="submit"]').click();
    await page.waitForFunction(()=>window.__db.office_terminplan_instances[0].state.project.ausBauzeitenplan.zeit==='2027-01-11T10:00:00Z');const s=await a.stand(),soll=V.nachziehen(plan,{bauzeitenplan:{id:BZ,updated_at:'2027-01-11T10:00:00Z',state:neu},heute:'2027-01-12'});
    assert.deepEqual(s.tasks.map(t=>[t.id,t.start,t.end,t.deadline||'']),soll.state.tasks.map(t=>[t.id,t.start,t.end,t.deadline||'']));assert.deepEqual([s.project.baselines.length,s.project.baselines[0].label],[1,'Vor dem Nachziehen am 12.01.2027']);assert.deepEqual(s.project.nachgezogen,[{am:'2027-01-12',stand:'2027-01-11',einheiten:15}]);
    await leiste.locator('[data-vg="nachziehen"]').waitFor({state:'detached'});assert.match(await leiste.innerText(),/Aus dem Bauzeitenplan vom 11\.01\.2027(?! ·)/);if(process.env.FOTOS)await page.screenshot({path:process.env.FOTOS+'/vg-nachgezogen.png'});assert.deepEqual(a.fehler,[]);
  }finally{await a.ctx.close()}
  // Ändert sich im Bauzeitenplan nur ein Text, sagt die Leiste das und fragt nichts.
  const text=kopie(alt);text.tasks[5].name+=' (geprüft)';const b=await oeffne({bauzeit:text,zeit:'2027-01-11T10:00:00Z'});
  try{await b.page.locator('#vgLeiste',{hasText:'seitdem geändert (11.01.2027), ohne Folgen für die Vergaben'}).waitFor();assert.equal(await b.page.locator('[data-vg="nachziehen"]').count(),0);assert.deepEqual(b.fehler,[])}finally{await b.ctx.close()}
  // Wer den Plan nicht bearbeiten darf, sieht, was sich ändert, übernimmt aber nichts. Am Telefon scrollt die Tabelle, nicht die Seite.
  const c=await oeffne({bauzeit:neu,zeit:'2027-01-11T10:00:00Z',mitglied:false,viewport:{width:390,height:844}});
  try{await c.page.locator('[data-vg="nachziehen"]').click();const dlg=c.page.locator('dialog.vg-nachzug[open]');await dlg.waitFor();assert.equal(await dlg.locator('button[type="submit"]').count(),0);assert.match(await dlg.innerText(),/Übernehmen kann es, wer den Plan bearbeiten darf/);const k=await dlg.boundingBox();assert.ok(k.x>=0&&k.x+k.width<=390);if(process.env.FOTOS)await c.page.screenshot({path:process.env.FOTOS+'/vg-nachziehen-telefon.png'});assert.deepEqual(c.fehler,[])}finally{await c.ctx.close()}
});

test('Wer die App wechselt, verliert nichts: Eine eben gemachte Änderung ist gespeichert, bevor die Seite im Hintergrund ist',async()=>{
  const P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',PLAN='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',state=JSON.parse(JSON.stringify(MUSTER));Object.assign(state.project,{entwurf:true,standLabel:'Entwurf'});
  const db={office_members:[{user_id:ICH,email:'p@fixture.invalid',display_name:'Anna Beispiel',role:'projektleiter',is_active:true,must_change_password:false}],office_projects:[{id:P,number:'2702',name:'Atelierhaus Moos',status:'aktiv',projektleiter_id:ICH}],office_project_members:[{project_id:P,user_id:ICH}],office_terminplan_instances:[{id:PLAN,project_id:P,owner_id:ICH,phase:'LPH6',is_archived:false,server_revision:1,updated_at:'2027-01-05T09:00:00Z',state}],office_projekt_angaben:[],office_gewerke:[]};
  const ctx=await browser.newContext({viewport:{width:1180,height:820},locale:'de-DE'}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));await fensterJa(page);await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8')}));await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.addInitScript(db=>{window.__db0=db},db);await page.goto(`http://localhost:${server.address().port}/terminplan.html?id=${PLAN}`);
  try{
    await page.locator('[data-vg="freigeben"]').waitFor();
    const stand=await page.evaluate(async()=>{document.querySelector('[data-vg="freigeben"]').click();for(let i=0;i<400&&document.querySelector('[data-vg="freigeben"]');i++)await new Promise(r=>setTimeout(r,1));const vorher=window.__db.office_terminplan_instances[0].state.project.entwurf;Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));for(let i=0;i<10;i++)await Promise.resolve();await new Promise(r=>setTimeout(r,120));return [vorher,window.__db.office_terminplan_instances[0].state.project.entwurf]});
    assert.deepEqual(stand,[true,false],'nach 120 ms, die gewöhnliche Pause ist 450 ms');assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
