// Chromium: Ordner für alle Projekte im Desktop, «Anleitungen» immer dabei, und die Seite der Anleitungen (23.12.2026; Gari: «en los Desktop
// debe de haber Ordner que todos los equipos y proyectos vean»). Erfundene Projekte, Supabase im Speicher nachgebaut. Kein Netz.
// FOTOS=<Ordner> für Bilder.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url)),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.md':'text/markdown'};
const server=http.createServer((req,res)=>{
  let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const file=path.join(root,p);if(!file.startsWith(root)){res.writeHead(403);res.end();return}
  fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)});
}).listen(0);
const browser=await chromium.launch({headless:true}),basis=()=>`http://localhost:${server.address().port}/`;
test.after(async()=>{await browser.close();server.close()});
const FOTOS=process.env.FOTOS,ICH='11111111-1111-4111-8111-111111111111',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',Q='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',R='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const projekte=[[P,'2701','Haus am Hang'],[Q,'2702','Haus am Bach'],[R,'2703','Haus am See']];
const db0=(extra={})=>({office_members:[{user_id:ICH,email:'p@fixture.invalid',display_name:'Anna Beispiel',role:'member',is_active:true,must_change_password:false}],isabella_people:[{id:ICH,name:'Anna Beispiel'}],
  office_projects:projekte.map(([id,number,name])=>({id,number,name,status:'aktiv',projektleiter_id:ICH})),isabella_projects:projekte.map(([id,number,name])=>({id,client_key:id,name,number,archived:false})),office_project_members:[P,Q].map(project_id=>({project_id,user_id:ICH})),
  isabella_tasks:[],minds_work_buckets:[],minds_work_folders:[{id:'f-plan',project_id:P,parent_id:null,name:'Pläne',sort_order:0,user_id:ICH}],minds_work_files:[],office_datei_lesungen:[],...extra});
async function desktop(db,{projekt=P,viewport={width:1360,height:950}}={}){
  const ctx=await browser.newContext({viewport,locale:'de-DE',timezoneId:'Europe/Berlin'}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8')}));await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.addInitScript(({db,p})=>{window.__db0=db;localStorage.setItem('minds-work-project',p);localStorage.setItem('minds-work-view','desktop')},{db,p:projekt});
  await page.goto(basis()+'app/#section=work&project='+projekt);await page.locator('[data-work-buero]').first().waitFor({timeout:15000});
  return {ctx,page,fehler,foto:n=>FOTOS?page.screenshot({path:path.join(FOTOS,n+'.png')}):null,db:t=>page.evaluate(t=>window.__db[t]||[],t),kacheln:()=>page.locator('.work-files button.work-folder:not(.work-up) strong').allInnerTexts()};
}

test('Jeder Desktop zeigt die Ordner für alle Projekte; «Anleitungen» gibt es immer, durchsuchbar, jede öffnet sich für sich',async()=>{
  const {ctx,page,fehler,foto,kacheln}=await desktop(db0({minds_work_folders:[{id:'f-plan',project_id:P,parent_id:null,name:'Pläne',sort_order:0,user_id:ICH},{id:'f-vor',project_id:null,parent_id:null,name:'Vorlagen',sort_order:0,user_id:ICH},{id:'f-sub',project_id:null,parent_id:'f-vor',name:'Plankopf',sort_order:0,user_id:ICH}]}));
  try{
    assert.deepEqual(await kacheln(),['Anleitungen','Vorlagen','Pläne'],'zuerst, was alle sehen');assert.equal(await page.locator('[data-work-buero] small').first().innerText(),'für alle Projekte');await foto('desktop-ordner');
    await page.click('[data-work-buero="anleitungen"]');const l=page.locator('.wb-gruppen a');await l.first().waitFor();
    const liste=JSON.parse(fs.readFileSync(path.join(root,'anleitungen.json'),'utf8')).anleitungen;assert.equal(await l.count(),liste.length,'alle, die der Assistent kennt');
    assert.match(await page.locator('.work-breadcrumb').innerText(),/Haus am Hang\s*›\s*Anleitungen/);assert.match(await page.locator('[data-work-team]').innerText(),/^Für alle Projekte: Was hier liegt, sieht das ganze Büro\.$/);await foto('desktop-anleitungen');
    await page.fill('.wb-suche input','planliste');await page.waitForFunction(n=>document.querySelectorAll('.wb-gruppen a').length<n,liste.length);assert.ok(await l.count()>=1);await page.fill('.wb-suche input','gibtesnicht');assert.match(await page.locator('.wb-gruppen').innerText(),/In den Überschriften steht dazu nichts/);assert.equal(await page.locator('.wb-gruppen .small a').getAttribute('href'),'../anleitung.html?suche=gibtesnicht','dann hilft die Suche im Text');assert.equal(await page.locator('.wb-buch a').getAttribute('href'),'../anleitung.html');await page.fill('.wb-suche input','');
    const a=page.locator('.wb-gruppen a',{hasText:'Leitidee'});assert.equal(await a.getAttribute('target'),'_blank');assert.equal(await a.getAttribute('href'),'../anleitung.html?id=leitidee');
    // Zurück ins Projekt, in einen anderen Ordner für alle und seinen Unterordner.
    await page.click('[data-work-up]');await page.locator('[data-work-buero="f-vor"]').click();await page.locator('[data-work-folder="f-sub"]').waitFor();await page.click('[data-work-folder="f-sub"]');await page.locator('.work-breadcrumb',{hasText:'Plankopf'}).waitFor();assert.match(await page.locator('.work-breadcrumb').innerText(),/Haus am Hang\s*›\s*Vorlagen\s*›\s*Plankopf/);
    await page.click('[data-work-project-root]');await page.locator('[data-work-folder="f-plan"]').waitFor();assert.deepEqual(await kacheln(),['Anleitungen','Vorlagen','Pläne']);
    // Ein anderes Projekt: dieselben Ordner, andere eigene.
    await page.evaluate(q=>document.querySelector('.work-project-switch [data-work-project="'+q+'"]').click(),Q);await page.waitForFunction(()=>document.querySelector('#workProjectTitle')?.textContent==='Haus am Bach'&&document.querySelectorAll('[data-work-buero]').length===2&&!document.querySelector('[data-work-folder="f-plan"]'));
    // Wer nicht im Projektteam ist, sieht die Dateien des Projekts nicht, die Ordner für alle schon.
    await page.evaluate(r=>document.querySelector('.work-project-switch [data-work-project="'+r+'"]').click(),R);await page.waitForFunction(()=>/sieht nur das Projektteam/.test(document.querySelector('#workBody')?.innerText||''));assert.deepEqual(await kacheln(),['Anleitungen','Vorlagen']);
    await page.click('[data-work-buero="anleitungen"]');await l.first().waitFor();assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Ablegen: ein Ordner für alle oder nur fürs Projekt; was in «Anleitungen» gezogen wird, liegt einmal für alle da',async()=>{
  const {ctx,page,fehler,foto,db,kacheln}=await desktop(db0());
  try{
    await page.click('[data-work-new-folder]');const d=page.locator('.wb-dialog');await d.waitFor();assert.match(await d.innerText(),/Nur das Projektteam[\s\S]*Haus am Hang[\s\S]*Alle Projekte/);await foto('desktop-neuer-ordner');
    await d.locator('[name=name]').fill('Vorlagen');await d.locator('[value=alle]').check();await d.locator('[type=submit]').click();await page.locator('[data-work-buero]',{hasText:'Vorlagen'}).waitFor();
    let o=(await db('minds_work_folders')).find(f=>f.name==='Vorlagen');assert.equal(o.project_id,null);assert.equal(o.parent_id,null);
    await page.click('[data-work-new-folder]');await d.locator('[name=name]').fill('Bestand');await d.locator('[type=submit]').click();await page.locator('[data-work-folder]',{hasText:'Bestand'}).waitFor();o=(await db('minds_work_folders')).find(f=>f.name==='Bestand');assert.equal(o.project_id,P);
    await page.click('[data-work-new-folder]');await d.locator('[name=name]').fill('Anleitungen');await d.locator('[value=alle]').check();await d.locator('[type=submit]').click();await page.locator('#workStatus',{hasText:'Den Ordner «Anleitungen» gibt es schon.'}).waitFor();
    // Eine eigene Anleitung des Büros: Der Ordner entsteht mit der ersten Datei.
    await page.click('[data-work-buero="anleitungen"]');await page.locator('.wb-gruppen a').first().waitFor();assert.match(await page.locator('#workBody').innerText(),/Vom Büro dazugelegt[\s\S]*Eigene Anleitungen des Büros \(PDF, Word\) hierher ziehen/);
    await page.setInputFiles('#workFileInput',[{name:'Archicad im Büro.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4 erfunden')}]);await page.locator('[data-work-file]',{hasText:'Archicad im Büro.pdf'}).waitFor();
    const a=(await db('minds_work_folders')).filter(f=>f.name==='Anleitungen');assert.equal(a.length,1);assert.equal(a[0].project_id??null,null);const f=(await db('minds_work_files'))[0];assert.equal(f.project_id??null,null);assert.equal(f.folder_id,a[0].id);assert.match(f.storage_path,new RegExp('^'+ICH+'/office/'));
    assert.ok(await page.locator('.wb-gruppen a').count()>30,'die Anleitungen des Office stehen weiter darüber');assert.doesNotMatch(await page.locator('[data-work-file]').innerText(),/gelesen/i,'gelesen wird nur, was zu einem Projekt gehört');
    // Drinnen fragt «＋ Ordner» nicht, für wen: Er liegt schon bei allen.
    await page.click('[data-work-new-folder]');await d.waitFor();assert.equal(await d.locator('[name=fuer]').count(),0);await d.locator('[name=name]').fill('Archicad');await d.locator('[type=submit]').click();await page.locator('[data-work-folder]',{hasText:'Archicad'}).waitFor();assert.equal((await db('minds_work_folders')).find(x=>x.name==='Archicad').parent_id,a[0].id);
    await page.click('[data-work-project-root]');await page.locator('[data-work-folder]',{hasText:'Pläne'}).waitFor();assert.deepEqual(await kacheln(),['Anleitungen','Vorlagen','Bestand','Pläne']);
    await page.evaluate(q=>document.querySelector('.work-project-switch [data-work-project="'+q+'"]').click(),Q);await page.waitForFunction(()=>document.querySelector('#workProjectTitle')?.textContent==='Haus am Bach'&&document.querySelectorAll('[data-work-buero]').length===2);
    await page.locator('[data-work-buero]',{hasText:'Anleitungen'}).click();await page.locator('[data-work-file]',{hasText:'Archicad im Büro.pdf'}).waitFor();assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Einen Ordner für alle umbenennen und löschen; «Anleitungen» bleibt, wie er ist',async()=>{
  const {ctx,page,fehler,db}=await desktop(db0({minds_work_folders:[{id:'f-vor',project_id:null,parent_id:null,name:'Vorlagen',sort_order:0,user_id:ICH},{id:'f-anl',project_id:null,parent_id:null,name:'Anleitungen',sort_order:0,user_id:ICH},{id:'f-voll',project_id:null,parent_id:null,name:'Details',sort_order:1,user_id:ICH},{id:'f-in',project_id:null,parent_id:'f-voll',name:'Dach',sort_order:0,user_id:ICH}]}));
  try{
    // Ein voller Ordner: Das Office sagt gleich, was darin liegt, und fragt nicht erst.
    page.on('dialog',d=>{fehler.push('Kasten des Browsers: '+d.message());void d.dismiss()});const f=page.locator('.tf-fenster'),voll=page.locator('.office-desktop-item',{has:page.locator('[data-work-buero="f-voll"]')});await voll.waitFor();await voll.locator('button',{hasText:'Löschen'}).click();
    await page.locator('#workStatus',{hasText:'„Details“ ist nicht leer: 1 Ordner. Löschen lassen sich nur leere Ordner.'}).waitFor();assert.equal(await f.count(),0);
    const k=page.locator('.office-desktop-item',{has:page.locator('[data-work-buero="f-vor"]')});await k.waitFor();assert.deepEqual(await k.locator('.office-desktop-actions button').allInnerTexts(),['Umbenennen','Löschen'],'verschieben lässt er sich nicht: Er gehört keinem Projekt');
    assert.equal(await page.locator('.office-desktop-item [data-work-buero="f-anl"]').count(),0,'«Anleitungen» hat keine Knöpfe');
    await k.locator('button',{hasText:'Umbenennen'}).click();await f.waitFor();assert.match(await f.innerText(),/^Ordner umbenennen/);await f.locator('input').fill('Bürovorlagen');await page.keyboard.press('Enter');await page.locator('[data-work-buero="f-vor"]',{hasText:'Bürovorlagen'}).waitFor();await page.locator('.office-desktop-item',{has:page.locator('[data-work-buero="f-vor"]')}).locator('button',{hasText:'Umbenennen'}).click();
    // Was nicht geht, steht gleich im Fenster; es bleibt offen, und der Name bleibt stehen, bis er passt oder jemand abbricht.
    await f.waitFor();await f.locator('input').fill('Anleitungen');await f.locator('[data-ja]').click();await f.locator('.tf-fehler',{hasText:'Den Ordner «Anleitungen» gibt es schon.'}).waitFor();await f.locator('input').fill('details');await f.locator('[data-ja]').click();await f.locator('.tf-fehler',{hasText:'«details» gibt es hier schon.'}).waitFor();
    await f.locator('[data-nein]').click();await f.waitFor({state:'detached'});assert.equal((await db('minds_work_folders')).find(f=>f.id==='f-vor').name,'Bürovorlagen');
    await page.locator('.office-desktop-item',{has:page.locator('[data-work-buero="f-vor"]')}).locator('button',{hasText:'Löschen'}).click();await f.waitFor();assert.match(await f.innerText(),/^Den leeren Ordner «Bürovorlagen» löschen\?/);await f.locator('[data-ja]').click();await page.waitForFunction(()=>!document.querySelector('[data-work-buero="f-vor"]'));assert.deepEqual((await db('minds_work_folders')).map(f=>f.id),['f-anl','f-voll','f-in']);
    await page.click('[data-work-buero="f-anl"]');await page.locator('.wb-gruppen a').first().waitFor();assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Am iPhone: Ordner und Anleitungen ohne Querscrollen',async()=>{
  const {ctx,page,fehler,foto}=await desktop(db0(),{viewport:{width:390,height:844}});
  try{
    const breit=()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert.ok(await breit()<=1);await page.click('[data-work-buero="anleitungen"]');await page.locator('.wb-gruppen a').first().waitFor();assert.ok(await breit()<=1);await foto('desktop-anleitungen-iphone');assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
