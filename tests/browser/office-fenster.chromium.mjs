// Chromium: Umbenennen, Verschieben und Löschen im Desktop und die Fragen des Terminplans mit eigenen Fenstern statt der Kästen des Browsers
// (24.12.2026). Erfundene Projekte, Supabase im Speicher nachgebaut. Kein Netz. FOTOS=<Ordner> für Bilder.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const core=createRequire(import.meta.url)('../../office-core.js');
const root=fileURLToPath(new URL('../../',import.meta.url)),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{
  let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const file=path.join(root,p);if(!file.startsWith(root)){res.writeHead(403);res.end();return}
  fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)});
}).listen(0);
const browser=await chromium.launch({headless:true}),basis=()=>`http://localhost:${server.address().port}/`;
test.after(async()=>{await browser.close();server.close()});
const FOTOS=process.env.FOTOS,ICH='11111111-1111-4111-8111-111111111111',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const ordner=(id,name,parent_id=null,project_id=P)=>({id,project_id,parent_id,name,sort_order:0,user_id:ICH});
const datei=(id,name,folder_id=null,project_id=P)=>({id,project_id,user_id:ICH,folder_id,name,size_bytes:4000,mime_type:'application/pdf',source_kind:'document',index_status:'stored',storage_path:ICH+'/'+id+'.pdf',created_at:'2026-12-01T08:00:00Z',metadata:{}});
const db0=(extra={})=>({office_members:[{user_id:ICH,email:'p@fixture.invalid',display_name:'Anna Beispiel',role:'member',is_active:true,must_change_password:false}],isabella_people:[{id:ICH,name:'Anna Beispiel'}],
  office_projects:[{id:P,number:'2701',name:'Haus am Hang',status:'aktiv',projektleiter_id:ICH}],isabella_projects:[{id:P,client_key:P,name:'Haus am Hang',number:'2701',archived:false}],office_project_members:[{project_id:P,user_id:ICH}],
  isabella_tasks:[],minds_work_buckets:[],office_datei_lesungen:[],minds_work_folders:[ordner('p','Pläne'),ordner('g','Grundrisse','p'),ordner('s','Schnitte','p'),ordner('gd','Dach','g'),ordner('f','Fotos')],minds_work_files:[datei('d1','Grundriss EG.pdf'),datei('d2','Ansicht Süd.pdf')],...extra});
async function desktop(db,{viewport={width:1360,height:950}}={}){
  const ctx=await browser.newContext({viewport,locale:'de-DE',timezoneId:'Europe/Berlin'}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));page.on('dialog',d=>{fehler.push('Kasten des Browsers: '+d.message());void d.dismiss()});
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8')}));await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.addInitScript(({db,p})=>{window.__db0=db;localStorage.setItem('minds-work-project',p);localStorage.setItem('minds-work-view','desktop')},{db,p:P});
  await page.goto(basis()+'app/#section=work&project='+P);await page.locator('[data-work-file]').first().waitFor({timeout:15000});
  const f=page.locator('.tf-fenster');
  return {ctx,page,fehler,f,foto:n=>FOTOS?page.screenshot({path:path.join(FOTOS,n+'.png')}):null,zu:()=>f.waitFor({state:'detached'}),satz:t=>page.locator('#workStatus',{hasText:t}).waitFor(),
    eine:(t,id)=>page.evaluate(([t,id])=>window.__db[t].find(x=>x.id===id),[t,id]),knopf:async(id,name)=>{await page.locator('.office-desktop-item',{has:page.locator('[data-work-file="'+id+'"],[data-work-folder="'+id+'"]')}).locator('button',{hasText:name}).click();await f.waitFor()}};
}

test('Datei umbenennen: Der Name ist gewählt, die Endung bleibt; was es schon gibt, geht nicht; Esc ändert nichts',async()=>{
  const {ctx,page,fehler,f,foto,zu,satz,eine,knopf}=await desktop(db0());
  try{
    await knopf('d1','Umbenennen');assert.equal(await f.locator('h2').innerText(),'Datei umbenennen');assert.equal(await f.locator('input').inputValue(),'Grundriss EG');assert.match(await f.innerText(),/Die Endung \.pdf bleibt\./);
    assert.deepEqual(await page.evaluate(()=>{const e=document.activeElement;return [e.name,e.selectionStart,e.selectionEnd]}),['wert',0,12],'gleich tippen ersetzt den Namen');await foto('fenster-umbenennen');
    await page.keyboard.type('Ansicht Süd');await page.keyboard.press('Enter');await f.locator('.tf-fehler',{hasText:'«Ansicht Süd.pdf» gibt es hier schon.'}).waitFor();
    await f.locator('input').fill('  ');await page.keyboard.press('Enter');await f.locator('.tf-fehler',{hasText:'Bitte einen Namen eingeben.'}).waitFor();
    await f.locator('input').fill('Grundriss Erdgeschoss');assert.equal(await f.locator('.tf-fehler').isVisible(),false,'beim Tippen geht der Hinweis weg');await page.keyboard.press('Enter');await zu();await satz('Umbenannt.');assert.equal((await eine('minds_work_files','d1')).name,'Grundriss Erdgeschoss.pdf');
    await knopf('d1','Umbenennen');await f.locator('input').fill('Etwas anderes');await page.keyboard.press('Escape');await zu();assert.equal((await eine('minds_work_files','d1')).name,'Grundriss Erdgeschoss.pdf');
    // Derselbe Name: nichts zu tun, und es ist kein Fehler.
    await knopf('d1','Umbenennen');await page.keyboard.press('Enter');await zu();assert.equal((await eine('minds_work_files','d1')).name,'Grundriss Erdgeschoss.pdf');
    await page.waitForFunction(()=>document.activeElement?.textContent==='Umbenennen');assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Verschieben: der Baum der Ordner; ein Ordner kommt nicht in sich selbst, und daneben tippen bricht ab',async()=>{
  const {ctx,page,fehler,f,foto,zu,satz,eine,knopf}=await desktop(db0({minds_work_folders:[ordner('p','Pläne'),ordner('g','Grundrisse','p'),ordner('s','Schnitte','p'),ordner('gd','Dach','g'),ordner('f','Fotos'),ordner('fp','Pläne','f')]}));
  try{
    const zeilen=()=>f.locator('.tf-zeile').evaluateAll(l=>l.map(z=>'  '.repeat(Number(z.style.getPropertyValue('--tiefe')))+z.innerText.replace(/\s*\n\s*/g,' · ')+(z.querySelector('input').disabled?' ✕':'')));
    await knopf('d1','Verschieben');assert.equal(await f.locator('h2').innerText(),'«Grundriss EG.pdf» verschieben');assert.deepEqual(await zeilen(),['Haus am Hang · liegt schon hier ✕','  Fotos','    Pläne','  Pläne','    Grundrisse','      Dach','    Schnitte']);assert.equal(await f.locator('[data-ja]').isDisabled(),true,'erst wählen');await foto('fenster-verschieben');
    await f.locator('.tf-zeile',{hasText:'Dach'}).click();await f.locator('[data-ja]').click();await zu();await satz('Verschoben.');assert.equal((await eine('minds_work_files','d1')).folder_id,'gd');await page.waitForFunction(()=>!document.querySelector('[data-work-file="d1"]'));
    // Ein Ordner: ohne sich selbst und was darin liegt; wo schon einer so heißt, geht es nicht.
    await knopf('p','Verschieben');assert.deepEqual(await zeilen(),['Haus am Hang · liegt schon hier ✕','  Fotos · Einen Ordner «Pläne» gibt es dort schon. ✕','    Pläne']);
    // Mit der Tastatur: auf dem ersten, was geht; Leertaste wählt, Enter verschiebt.
    await page.waitForFunction(()=>document.activeElement?.name==='wahl');await page.keyboard.press('Space');await page.keyboard.press('Enter');await zu();await satz('Verschoben.');assert.equal((await eine('minds_work_folders','p')).parent_id,'fp');
    await knopf('d2','Verschieben');await page.mouse.click(20,900);await zu();assert.equal((await eine('minds_work_files','d2')).folder_id,null);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Viele Ordner: suchen, mit Enter den ersten Treffer; Dateien der Ordner für alle Projekte bleiben in einem Ordner',async()=>{
  const viele=Array.from({length:30},(_,i)=>ordner('v'+i,'Ordner '+(i+1))),{ctx,page,fehler,f,foto,zu,satz,eine,knopf}=await desktop(db0({minds_work_folders:[...viele,ordner('t','Türen','v11'),ordner('b','Vorlagen',null,null),ordner('b2','Plankopf','b',null)],minds_work_files:[datei('d1','Grundriss EG.pdf'),datei('db','Plankopf A1.pdf','b',null)]}));
  try{
    await knopf('d1','Verschieben');const liste=f.locator('.tf-liste');assert.ok(await liste.evaluate(l=>l.scrollHeight>l.clientHeight),'die Liste rollt');const r=await f.locator('[data-ja]').boundingBox(),w=await f.boundingBox();assert.ok(r.y+r.height<=w.y+w.height,'die Knöpfe bleiben stehen');
    assert.deepEqual((await f.locator('.tf-zeile').evaluateAll(l=>l.map(z=>z.innerText.split('\n')[0]))).slice(1,4),['Ordner 1','Ordner 2','Ordner 3'],'2 vor 10');await f.locator('input[type=search]').fill('tür');assert.deepEqual(await f.locator('.tf-zeile:visible').allInnerTexts(),['Türen']);
    await f.locator('input[type=search]').fill('gibtesnicht');assert.equal(await f.locator('[data-nichts]').isVisible(),true);await f.locator('input[type=search]').fill('ordner 12');assert.deepEqual(await f.locator('.tf-zeile:visible').allInnerTexts(),['Ordner 12','Türen'],'auch, was darin liegt');await foto('fenster-suchen');
    await page.keyboard.press('Enter');assert.equal(await f.locator('[data-ja]').isEnabled(),true);await page.keyboard.press('Enter');await zu();await satz('Verschoben.');assert.equal((await eine('minds_work_files','d1')).folder_id,'v11');
    await page.click('[data-work-buero="b"]');await page.locator('[data-work-file="db"]').waitFor();await knopf('db','Verschieben');assert.deepEqual(await f.locator('.tf-zeile').evaluateAll(l=>l.map(z=>z.innerText.replace(/\s*\n\s*/g,' · ')+(z.querySelector('input').disabled?' ✕':''))),['Für alle Projekte · Hier liegen nur Ordner. ✕','Vorlagen · liegt schon hier ✕','Plankopf']);
    await f.locator('.tf-zeile',{hasText:'Plankopf'}).dblclick();await zu();await satz('Verschoben.');assert.equal((await eine('minds_work_files','db')).folder_id,'b2');assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Löschen am iPhone: «Abbrechen» ist zuerst gewählt, zwei Fragen stehen nie übereinander, ein langer Text rollt',async()=>{
  const {ctx,page,fehler,f,foto,zu,satz,eine,knopf}=await desktop(db0(),{viewport:{width:390,height:844}});
  try{
    await knopf('d2','Löschen');assert.match(await f.innerText(),/^«Ansicht Süd\.pdf» löschen\?\s+Zurückholen lässt sie sich nicht\./);assert.equal(await page.evaluate(()=>document.activeElement?.textContent),'Abbrechen','Enter allein löscht nichts');await foto('fenster-loeschen-iphone');
    const w=await f.boundingBox();assert.ok(w.x>=8&&w.x+w.width<=382,'mit Rand');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=1);await page.keyboard.press('Enter');await zu();assert.ok(await eine('minds_work_files','d2'));
    await knopf('d2','Löschen');await f.locator('[data-ja]').click();await zu();await satz('Datei gelöscht.');assert.equal(await eine('minds_work_files','d2'),undefined);
    const beide=page.evaluate(()=>Promise.all([TBA_FENSTER.ja('Erste Frage?',{text:Array.from({length:60},(_,i)=>'Zeile '+(i+1)).join('\n')}),TBA_FENSTER.ja('Zweite Frage?')]));
    await f.waitFor();assert.equal(await f.count(),1);assert.equal(await f.locator('h2').innerText(),'Erste Frage?');const k=await f.locator('[data-ja]').boundingBox();assert.ok(k.y+k.height<=844-20,'die Knöpfe sind zu sehen: '+JSON.stringify(k));assert.ok(await f.locator('.tf-text').evaluate(e=>e.scrollHeight>e.clientHeight));await foto('fenster-langer-text');
    await f.locator('[data-ja]').click();await page.locator('.tf-fenster h2',{hasText:'Zweite Frage?'}).waitFor();await f.locator('[data-nein]').last().click();assert.deepEqual(await beide,[true,false]);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Terminplan: Ein geschützter Abgabetermin fragt nach; bis zur Antwort gelten die alten Daten, und nichts davon wird gespeichert',async()=>{
  const v=JSON.parse(fs.readFileSync(path.join(root,'supabase/seed/terminplan-templates.json'),'utf8')).find(t=>t.phase==='LPH2'),PLAN='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const state=core.cloneStateForProject(v.state,{start:'2027-01-11',number:'2701',name:'Haus am Hang',phase:'LPH2',version:v.version,today:'2027-01-08'}),t0=state.tasks.find(t=>t.type==='task'&&!t.dependencies?.length&&t.end>t.start)||state.tasks.find(t=>t.type==='task');t0.protectedDate=t0.end;
  const db={office_members:[{user_id:ICH,email:'p@fixture.invalid',display_name:'Anna Beispiel',role:'projektleiter',is_active:true,must_change_password:false}],office_projects:[{id:P,number:'2701',name:'Haus am Hang',status:'aktiv',projektleiter_id:ICH}],office_project_members:[{project_id:P,user_id:ICH}],
    office_terminplan_instances:[{id:PLAN,project_id:P,owner_id:ICH,project_number:'2701',project_name:'Haus am Hang',phase:'LPH2',template_version:v.version,is_archived:false,server_revision:1,updated_at:'2027-01-08T09:00:00Z',state}]};
  const ctx=await browser.newContext({viewport:{width:1440,height:900},locale:'de-DE',timezoneId:'Europe/Berlin'}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));page.on('dialog',d=>{fehler.push('Kasten des Browsers: '+d.message());void d.dismiss()});await page.clock.setFixedTime(new Date('2027-01-11T09:00:00+01:00'));
  try{
    await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8')}));await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
    await page.addInitScript(db=>{window.__db0=db},db);await page.goto(basis()+'terminplan.html?id='+PLAN);await page.locator('[data-duration-id="'+t0.id+'"]').waitFor();
    const f=page.locator('.tf-fenster'),zu=()=>f.waitFor({state:'detached'}),plan=()=>page.evaluate(id=>{const i=window.__db.office_terminplan_instances[0],t=i.state.tasks.find(t=>t.id===id);return {start:t?.start,end:t?.end,rev:i.server_revision}},t0.id),alt=await plan();
    const dauer=async n=>{await page.click('[data-duration-id="'+t0.id+'"]');await page.locator('.duration-input').fill(String(n));await page.keyboard.press('Enter');await f.waitFor()};
    await dauer(40);assert.match(await f.innerText(),/^Der geschützte Abgabetermin \d\d\.\d\d\.\d{4} wird überschritten\./);if(FOTOS)await page.waitForTimeout(250).then(()=>page.screenshot({path:path.join(FOTOS,'fenster-terminplan.png')}));
    await f.locator('[data-nein]').click();await zu();await page.waitForTimeout(1500);assert.deepEqual(await plan(),alt,'abgelehnt: wie vorher');
    // Mit der Maus: Während die Frage offen ist, steht im Speicher noch der alte Stand.
    const ziehen=async()=>{const g=page.locator('.bar[data-id="'+t0.id+'"] .handle.right, .bar:has(.bar-label:text-is("'+t0.name+'")) .handle.right').first();await g.scrollIntoViewIfNeeded();const b=await g.boundingBox();await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(b.x+160,b.y+b.height/2,{steps:8});await page.mouse.up();await f.waitFor()};
    await ziehen();await page.waitForTimeout(1500);assert.deepEqual(await plan(),alt,'nichts gespeichert, solange niemand geantwortet hat');await page.keyboard.press('Escape');await zu();await page.waitForTimeout(1500);assert.deepEqual(await plan(),alt);
    await ziehen();await f.locator('[data-ja]').click();await zu();await page.waitForFunction(([id,e])=>window.__db.office_terminplan_instances[0].state.tasks.find(t=>t.id===id).end>e,[t0.id,alt.end]);const neu=await plan();assert.equal(neu.start,alt.start);
    // Über dem offenen Vorgang: Die Frage liegt darüber, und erst nach dem Ja geht beides zu.
    await page.evaluate(id=>document.querySelector('[data-duration-id="'+id+'"]').closest('.row,tr,[data-id]').dispatchEvent(new MouseEvent('dblclick',{bubbles:true})),t0.id);await page.locator('#taskDialog[open]').waitFor();await page.fill('#taskName','Ein anderer Name');await page.click('#saveTaskBtn');await f.waitFor();await f.locator('[data-ja]').click();await zu();await page.locator('#taskDialog[open]').waitFor({state:'detached'}).catch(()=>{});
    await page.waitForFunction(id=>window.__db.office_terminplan_instances[0].state.tasks.find(t=>t.id===id).name==='Ein anderer Name',t0.id);
    await page.evaluate(id=>document.querySelector('[data-duration-id="'+id+'"]').closest('.row,tr,[data-id]').dispatchEvent(new MouseEvent('dblclick',{bubbles:true})),t0.id);await page.click('#deleteTaskBtn');await f.waitFor();assert.match(await f.innerText(),/^«Ein anderer Name» löschen\?\s+Verknüpfungen zu diesem Vorgang fallen mit weg\./);await f.locator('[data-ja]').click();await zu();
    await page.waitForFunction(id=>!window.__db.office_terminplan_instances[0].state.tasks.some(t=>t.id===id),t0.id);assert.equal(await page.evaluate(id=>window.__db.office_terminplan_instances[0].state.tasks.some(t=>(t.dependencies||[]).some(d=>d.pred===id)),t0.id),false);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

// Beides fiel erst mit der Technik von Safari auf (24.12.2026): Ein Fenster, dessen einziger Knopf am Ende steht, ging unten auf, und ein langer
// Eintrag in einem Auswahlfeld machte am iPhone die ganze Seite seitlich verschiebbar.
test('Ein langes Fenster beginnt oben, und ein langer Eintrag in einem Auswahlfeld macht die Seite nicht breiter',async()=>{
  const ctx=await browser.newContext({viewport:{width:390,height:700},locale:'de-DE'}),page=await ctx.newPage();
  try{
    await page.route(/supabase|jsdelivr|fonts\.(googleapis|gstatic)/,r=>r.abort());await page.goto(basis()+'lv.html');await page.waitForFunction(()=>window.TBA_FENSTER);
    const oben=async html=>page.evaluate(async html=>{const q=document.createElement('dialog');q.innerHTML=html;q.style.maxHeight='400px';document.body.append(q);q.showModal();await new Promise(r=>setTimeout(r,300));const h=q.querySelector('h2').getBoundingClientRect(),r=q.getBoundingClientRect(),a=document.activeElement;const e=[h.top>=r.top-1&&h.bottom<=r.bottom+1,a.tagName+(a.name?' '+a.name:'')];q.close();q.remove();return e},html);
    const lang='<p>Text</p>'.repeat(80);
    assert.deepEqual(await oben('<h2>Anfang</h2>'+lang+'<button>Schließen</button>'),[true,'H2'],'der einzige Knopf steht unten');
    assert.deepEqual(await oben('<form style="max-height:380px;overflow:auto"><h2>Anfang</h2>'+lang+'<button>Schließen</button></form>'),[true,'H2'],'gerollt wird innen');
    assert.deepEqual(await oben('<h2>Anfang</h2><input name="erstes">'+lang+'<button>Schließen</button>'),[true,'INPUT erstes'],'was zu sehen ist, bleibt gewählt');
    assert.deepEqual(await oben('<h2>Kurz</h2><button>Schließen</button>'),[true,'BUTTON']);
    const breite=await page.evaluate(()=>{const d=document.createElement('div');d.innerHTML='<label style="display:flex;gap:8px">Stand <select style="max-width:60vw"><option>'+'Kostenbesprechung mit der Bauherrschaft vor dem Bauantrag '.repeat(4)+'</option></select></label><label style="display:block;position:relative">Datei<input type="file" style="position:absolute;right:0;width:1px;height:1px;opacity:0"></label>';document.body.append(d);const b=document.documentElement.scrollWidth-document.documentElement.clientWidth;d.remove();return b});
    assert.ok(breite<=0,'zu breit um '+breite+' px');
  }finally{await ctx.close()}
});
