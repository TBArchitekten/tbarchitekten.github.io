// Chromium: Leitidee und Notizbuch (22.12.2026). Erfundene Projekte, gezeichnete Bilder, Supabase im Speicher nachgebaut.
// Kein Netz, keine Produktion. FOTOS=<Ordner> für Bilder.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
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
const ICH='11111111-1111-4111-8111-111111111111',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',P2='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',id=n=>'cccccccc-cccc-4ccc-8ccc-'+String(n).padStart(12,'0');
const svg=(w,h,t)=>'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${t}</svg>`);
const HAUS=svg(800,520,'<rect width="800" height="520" fill="#dfe6ea"/><path d="M0 380 L800 300 V520 H0 Z" fill="#8f9b86"/><path d="M150 330 H560 V210 H150 Z" fill="#f3efe7"/><path d="M190 240 H520 V322 H190 Z" fill="#4b5a63"/><path d="M560 210 H640 V318 L560 330 Z" fill="#cfc8ba"/>'),
  TREPPE=svg(560,760,'<rect width="560" height="760" fill="#ece7dd"/><path d="M60 700 h70 v-70 h70 v-70 h70 v-70 h70 v-70 h70 v-70 h70" fill="none" stroke="#6b5d4c" stroke-width="16"/><rect x="330" y="60" width="150" height="190" fill="#bcd0dc"/>'),
  SCHNITT=svg(900,420,'<rect width="900" height="420" fill="#fff"/><path d="M40 330 H300 V150 H620 V330 H860" fill="none" stroke="#222" stroke-width="9"/><path d="M300 240 H620 M460 150 V330" stroke="#222" stroke-width="4"/><path d="M620 330 q120 -30 240 0" fill="none" stroke="#4b86b4" stroke-width="5"/>');
const vorlage=JSON.parse(fs.readFileSync(path.join(root,'supabase/seed/terminplan-templates.json'),'utf8')).find(t=>t.phase==='LPH2');
const plan={id:'dddddddd-dddd-4ddd-8ddd-dddddddddddd',project_id:P,phase:'LPH2',is_archived:false,state:vorlage.state,updated_at:'2027-01-08T08:00:00Z'};
const grund={office_members:[{user_id:ICH,display_name:'Anna Beispiel',role:'member',is_active:true}],office_projects:[{id:P,number:'2701',name:'Haus am Hang',status:'aktiv',projektleiter_id:null},{id:P2,number:'2603',name:'Hof am See',status:'aktiv',projektleiter_id:null}],
  office_project_members:[{project_id:P,user_id:ICH},{project_id:P2,user_id:ICH}],office_terminplan_instances:[plan],office_leitideen:[],office_leitidee_eintraege:[],office_leitidee_pruefungen:[],minds_work_folders:[],minds_work_files:[]};
const voll={office_leitideen:[{project_id:P,satz:'Zur Straße verschlossen, zum See ganz offen.',saetze:[{id:'s1',text:'Von der Haustür sieht man durch das ganze Haus bis zum Wasser.',wo:'Grundriss EG'},{id:'s2',text:'Die Straßenseite hat eine einzige Öffnung: die Tür.',wo:'Nordansicht'},{id:'s3',text:'Jedes Schlafzimmer hat Morgensonne.',wo:'Grundriss OG'}]}],
  office_leitidee_pruefungen:[{id:id(90),project_id:P,anlass:'Projektauftakt am 11.01.2027',bezug:{},created_at:'2027-01-11T10:00:00Z',antworten:[{satz:'s1',text:'x',ist:'ja'},{satz:'s2',text:'x',ist:'ja'},{satz:'s3',text:'x',ist:'ja'}]},
    {id:id(91),project_id:P,anlass:'Zwischenpräsentation am 08.02.2027',bezug:{},created_at:'2027-02-08T10:00:00Z',antworten:[{satz:'s1',text:'Von der Haustür sieht man durch das ganze Haus bis zum Wasser.',ist:'ja'},{satz:'s2',text:'Die Straßenseite hat eine einzige Öffnung: die Tür.',ist:'schwaecher',notiz:'Das Küchenfenster ist dazugekommen.'},{satz:'s3',text:'Jedes Schlafzimmer hat Morgensonne.',ist:'nein',notiz:'Das Gästezimmer liegt jetzt im Norden.'}]}],
  minds_work_files:[{id:id(1),name:'haus.png',storage_path:'p/haus'},{id:id(2),name:'treppe.png',storage_path:'p/treppe'},{id:id(3),name:'schnitt.png',storage_path:'p/schnitt'}],
  office_leitidee_eintraege:[
    {id:id(11),project_id:P,art:'bild',titel:'Der Hang am Nachmittag',text:'Das Licht kommt flach vom See herauf.',file_id:id(1),satz_ids:['s1'],sort_order:1,archiviert:false,created_at:'2027-01-12T10:00:00Z'},
    {id:id(12),project_id:P,art:'theorie',titel:'Eine Öffnung ist kein Loch in der Wand, sondern ein Platz zwischen zwei Räumen.',text:'Die Haustür bekommt Tiefe: Man steht erst im Haus, bevor man es betritt.',quelle:'Eigene Notiz nach einem Vortrag',satz_ids:['s2'],sort_order:2,archiviert:false,created_at:'2027-01-13T10:00:00Z'},
    {id:id(13),project_id:P,art:'referenz',titel:'Treppe als Fensterplatz',text:'Man sitzt auf der dritten Stufe und schaut hinaus.',url:'https://example.org/haus',file_id:id(2),satz_ids:[],sort_order:3,archiviert:false,created_at:'2027-01-14T10:00:00Z'},
    {id:id(14),project_id:P,art:'notiz',titel:'',text:'Die Bauherrin kocht mit Blick nach draußen. Sie will die Kinder am Steg sehen, ohne vom Herd wegzugehen.',satz_ids:['s1'],sort_order:4,archiviert:false,created_at:'2027-01-15T10:00:00Z'},
    {id:id(15),project_id:P,art:'skizze',titel:'Schnitt durch den Hang',text:'',file_id:id(3),satz_ids:['s1','s3'],sort_order:5,archiviert:false,created_at:'2027-01-16T10:00:00Z'},
    {id:id(21),project_id:P2,art:'referenz',titel:'Hof mit einem Baum',text:'Alles ordnet sich um ihn.',file_id:id(1),satz_ids:['s1'],sort_order:1,archiviert:false,created_at:'2026-11-01T10:00:00Z'}]};
async function seite(db={},{adresse='leitidee.html?projekt='+P,viewport={width:1280,height:900},fehlt=[],warte='.li-satz',zeit='2027-02-22T09:00:00+01:00'}={}){
  const ctx=await browser.newContext({viewport,hasTouch:viewport.width<500}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  await page.clock.setFixedTime(new Date(zeit));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8')}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.addInitScript(({db,fehlt,bilder})=>{window.__db0=db;window.__fehlt0=fehlt;window.__bilder=bilder},{db:{...grund,...db},fehlt,bilder:{'p/haus':HAUS,'p/treppe':TREPPE,'p/schnitt':SCHNITT}});
  await page.goto(`http://localhost:${server.address().port}/${adresse}`);await page.locator(warte).first().waitFor();
  return {ctx,page,fehler,foto:(n,o={})=>FOTOS?page.screenshot({path:path.join(FOTOS,n+'.png'),...o}):null,db:t=>page.evaluate(t=>window.__db[t]||[],t),warteDb:(t,f)=>page.waitForFunction(([t,f])=>new Function('l','return '+f)(window.__db[t]||[]),[t,f])};
}

test('Leeres Blatt: Leitsatz und Sätze schreiben sich von selbst fort',async()=>{
  const {ctx,page,fehler,foto,db,warteDb}=await seite({},{zeit:'2027-01-20T09:00:00+01:00'});
  try{
    assert.match(await page.locator('.li-beispiel').innerText(),/Zum Beispiel/);assert.ok(await page.locator('[data-pruefen]').isDisabled());await foto('leitidee-leer',{fullPage:true});
    await page.fill('.li-satz','Ein Hof in der Mitte, und jeder Raum hat an ihm teil.');assert.ok(await page.locator('.li-beispiel').isHidden());
    await page.click('[data-saetze] textarea');await page.keyboard.type('Aus jedem Raum sieht man den Hof.');await page.keyboard.press('Enter');await page.keyboard.type('Grundriss EG');await page.keyboard.press('Enter');await page.keyboard.type('Der Hof ist größer als das Wohnzimmer.');
    await page.clock.runFor(1200).catch(()=>{});await page.locator('h2').first().click();
    await warteDb('office_leitideen','l.length===1&&l[0].saetze.length===2');const l=(await db('office_leitideen'))[0];
    assert.equal(l.satz,'Ein Hof in der Mitte, und jeder Raum hat an ihm teil.');assert.deepEqual(l.saetze,[{id:'s1',text:'Aus jedem Raum sieht man den Hof.',wo:'Grundriss EG'},{id:'s2',text:'Der Hof ist größer als das Wohnzimmer.'}]);
    // Entfernen und zurückholen.
    await page.hover('[data-saetze] li:nth-child(1)');await page.click('[data-saetze] li:nth-child(1) [data-satz-weg]');await page.click('[data-melde] button');await warteDb('office_leitideen','l[0].saetze.length===2&&l[0].saetze[0].id==="s1"');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
test('Zwei Personen schreiben an der Leitidee: Niemand überschreibt den anderen, und wer gerade schreibt, wird nicht unterbrochen',async()=>{
  const {ctx,page,fehler,db,warteDb}=await seite({office_leitideen:[{project_id:P,satz:'Ein Hof in der Mitte.',saetze:[{id:'s1',text:'Aus jedem Raum sieht man den Hof.'},{id:'s2',text:'Der Hof ist größer als das Wohnzimmer.'}],updated_at:'2027-01-20T07:00:00.000Z'}]},{zeit:'2027-01-20T09:00:00+01:00'});
  try{
    await page.evaluate(()=>{const l=window.__db.office_leitideen[0];l.satz='Ein Hof in der Mitte, und jeder Raum hat an ihm teil.';l.saetze=[...l.saetze,{id:'s3',text:'Die Mauer ist auch Bank.'}];l.updated_at='2027-01-20T07:30:00.000Z'});
    const zwei=page.locator('[data-saetze] li:nth-child(2) textarea');await zwei.click();await zwei.fill('Der Hof ist der größte Raum.');await warteDb('office_leitideen','l[0].saetze.length===3&&/größte Raum/.test(l[0].saetze[1].text)');const [l]=await db('office_leitideen');
    assert.equal(l.satz,'Ein Hof in der Mitte, und jeder Raum hat an ihm teil.');assert.deepEqual(l.saetze.map(s=>s.text),['Aus jedem Raum sieht man den Hof.','Der Hof ist der größte Raum.','Die Mauer ist auch Bank.']);assert.equal(await page.inputValue('.li-satz'),l.satz);
    assert.equal(await page.evaluate(()=>document.activeElement.value),'Der Hof ist der größte Raum.','der Cursor bleibt');await page.locator('h2').first().click();await page.waitForFunction(()=>document.querySelectorAll('[data-saetze] li').length===3);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
test('Ist sie noch da? Anlass aus dem Terminplan, drei Antworten, Notiz ins Projektwissen, Verlauf als Punkte',async()=>{
  const {ctx,page,fehler,foto,db,warteDb}=await seite(voll);
  try{
    await foto('leitidee-voll',{fullPage:true});
    assert.equal(await page.locator('[data-saetze] li:nth-child(2) .li-punkt').count(),2);assert.match(await page.locator('.li-geprueft summary').innerText(),/Zuletzt geprüft: Zwischenpräsentation am 08\.02\.2027: 1 da, 1 schwächer, 1 nicht mehr da/);
    await page.click('[data-pruefen]');await page.locator('.li-pruefen').waitFor();const anlass=await page.locator('.li-anlass option').first().innerText();assert.match(anlass,/Schlusspräsentation|Übergabe|Präsentation/);
    const wahl=(n,k)=>page.click(`.li-pruefen li:nth-child(${n}) [data-ist="${k}"]`);assert.ok(await page.locator('.li-pruefen [type=submit]').isDisabled());
    await wahl(1,'ja');await wahl(2,'ja');await wahl(3,'schwaecher');await page.fill('.li-pruefen li:nth-child(3) .li-notiz','Nur das Kinderzimmer.');await foto('leitidee-pruefen');await page.click('.li-pruefen [type=submit]');
    await warteDb('office_leitidee_pruefungen','l.length===3');const z=(await db('office_leitidee_pruefungen')).at(-1);assert.equal(z.anlass,anlass);assert.equal(z.bezug.terminplan,plan.id);assert.deepEqual(z.antworten[2],{satz:'s3',text:'Jedes Schlafzimmer hat Morgensonne.',ist:'schwaecher',notiz:'Nur das Kinderzimmer.'});
    assert.equal(await page.locator('.li-pruefen').count(),0);assert.equal(await page.locator('[data-saetze] li:nth-child(3) .li-punkt').count(),3);
    const rpc=await page.evaluate(()=>window.__rpc.filter(r=>r[0]==='office_wissen_beitrag_teilen'));assert.equal(rpc.length,1);assert.match(rpc[0][1].p_inhalt,/schwächer\. Nur das Kinderzimmer/);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
test('Notizbuch: Notiz, Theorie, Referenz mit Link, Bild; filtern, ändern, entfernen und zurückholen',async()=>{
  const {ctx,page,fehler,foto,db,warteDb}=await seite(voll);
  try{
    assert.equal(await page.locator('.li-karte').count(),5);await page.waitForFunction(()=>[...document.querySelectorAll('.li-karte img')].length===3&&[...document.querySelectorAll('.li-karte img')].every(i=>i.complete&&i.naturalWidth));
    await page.click('[data-neu="theorie"]');await page.fill('.li-dialog [name=titel]','Der Weg ist länger als nötig, damit man ankommt.');await page.fill('.li-dialog [name=quelle]','Notiz, 2026');await page.check('.li-dialog [name=satz][value=s2]');await foto('leitidee-dialog');await page.click('.li-dialog [type=submit]');
    await warteDb('office_leitidee_eintraege','l.length===7');assert.deepEqual((await db('office_leitidee_eintraege')).at(-1).satz_ids,['s2']);assert.equal(await page.locator('.li-karte').first().locator('b').innerText(),'Der Weg ist länger als nötig, damit man ankommt.','das Neue steht vorn');
    await page.click('[data-neu="referenz"]');await page.fill('.li-dialog [name=titel]','Haus mit Laube');await page.fill('.li-dialog [name=url]','https://example.org/laube');await page.click('.li-dialog [type=submit]');await warteDb('office_leitidee_eintraege','l.length===8');
    await page.click('[data-neu="notiz"]');await page.click('.li-dialog [type=submit]');assert.match(await page.locator('.li-dialog .li-melde').innerText(),/Noch steht nichts darin/);await page.keyboard.press('Escape');
    const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
    await page.setInputFiles('[data-datei]',[{name:'Ufer.png',mimeType:'image/png',buffer:png},{name:'Steg.png',mimeType:'image/png',buffer:png}]);await warteDb('office_leitidee_eintraege','l.length===10');
    assert.deepEqual((await db('minds_work_folders')).map(f=>[f.name,f.parent_id]),[['Leitidee',null]]);const f=(await db('minds_work_files')).at(-1);assert.equal(f.source_kind,'image');assert.ok(f.storage_path.length>38&&f.storage_path.startsWith(ICH+'/'+P+'/'));
    await page.click('[data-f-art="theorie"]');assert.equal(await page.locator('.li-karte').count(),2);await page.click('[data-f-alle]');await page.click('[data-f-satz="s1"]');assert.equal(await page.locator('.li-karte').count(),3);await page.click('[data-f-alle]');
    await page.click('[data-eintrag="'+id(13)+'"]');await page.locator('.li-dialog.mit-bild').waitFor();await foto('leitidee-eintrag');await page.fill('.li-dialog [name=text]','Die Stufe ist tief genug zum Sitzen.');await page.click('.li-dialog [type=submit]');await warteDb('office_leitidee_eintraege',`l.find(x=>x.id==="${id(13)}").text==="Die Stufe ist tief genug zum Sitzen."`);
    await page.click('[data-eintrag="'+id(14)+'"]');await page.click('.li-dialog [data-entfernen]');await warteDb('office_leitidee_eintraege',`l.find(x=>x.id==="${id(14)}").archiviert===true`);assert.equal(await page.locator('[data-eintrag="'+id(14)+'"]').count(),0);
    await page.click('[data-melde] button');await page.locator('[data-eintrag="'+id(14)+'"]').waitFor();assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
test('Skizze: gezeichnet wird im Skizzenbuch des Projekts, das Bild kommt ins Notizbuch und erneuert sich beim Weiterzeichnen',async()=>{
  const {ctx,page,fehler,foto,db,warteDb}=await seite(voll);
  try{
    const zug=async(...p)=>{await page.mouse.move(...p[0]);await page.mouse.down();for(const q of p.slice(1))await page.mouse.move(...q,{steps:9});await page.mouse.up()},auf=()=>page.locator('.sz-tisch.da').waitFor(),zu=async()=>{await page.click('[data-zurueck]');await page.locator('.sz-tisch').waitFor({state:'detached'})};
    // Wer nichts zeichnet, hinterlässt nichts.
    await page.click('[data-neu="skizze"]');await auf();await zu();await warteDb('office_skizzen','l.length===0');assert.equal((await db('office_leitidee_eintraege')).length,6);
    await page.click('[data-neu="skizze"]');await auf();await zug([260,560],[260,380],[640,300],[820,380],[820,560]);await zug([180,560],[960,560]);await foto('leitidee-skizze');await zu();
    await warteDb('office_leitidee_eintraege','l.length===7');const e=(await db('office_leitidee_eintraege')).at(-1),z=(await db('office_skizzen'))[0];assert.equal(e.art,'skizze');assert.equal(z.project_id,P);const f=(await db('minds_work_files')).find(x=>x.id===e.file_id);assert.equal(f.mime_type,'image/png');assert.equal(f.metadata.skizze,z.id);assert.ok(f.metadata.leitidee);
    const g=await page.locator('.li-karte').first().locator('img').evaluate(async i=>{await i.decode();return [i.naturalWidth,i.naturalHeight]});assert.ok(g[0]>400&&g[0]<=2400,'beschnitten auf den Inhalt: '+g);
    // Weiterzeichnen öffnet dieselbe Skizze; der Eintrag zeigt danach das neue Bild.
    await page.locator('.li-karte').first().click();assert.equal(await page.locator('.li-dialog [data-zeichnen]').innerText(),'Weiterzeichnen');await page.click('.li-dialog [data-zeichnen]');await auf();await zug([400,480],[700,470]);await zu();await warteDb('office_leitidee_eintraege',`l.find(x=>x.id==="${e.id}").file_id!=="${e.file_id}"`);assert.equal((await db('office_leitidee_eintraege')).length,7);assert.equal((await db('office_skizzen')).length,1);
    // Auf einem Bild des Notizbuchs: Es liegt als Unterlage in einer neuen Skizze, das Original bleibt.
    await page.click('[data-eintrag="'+id(15)+'"]');await page.click('.li-dialog [data-zeichnen]');await auf();await page.waitForFunction(()=>window.__db.office_skizze_schritte.flatMap(z=>z.was).some(o=>o[0]==='+'&&o[1].a==='u'));await page.click('.sz-farben [data-farbe=rot]');await zug([500,300],[760,300],[760,420]);await foto('leitidee-darauf');await zu();await warteDb('office_leitidee_eintraege','l.length===8');
    const y=(await db('office_leitidee_eintraege')).at(-1);assert.equal(y.titel,'Skizze zu «Schnitt durch den Hang»');assert.deepEqual(y.satz_ids,['s1','s3']);const u=(await db('office_skizze_schritte')).flatMap(q=>q.was).find(o=>o[0]==='+'&&o[1].a==='u')[1];assert.equal(u.datei,id(3));assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
test('Aus anderen Projekten: eine Referenz wird kopiert, das Original bleibt',async()=>{
  const {ctx,page,fehler,foto,db,warteDb}=await seite(voll);
  try{
    await page.click('[data-andere]');await page.locator('.li-andere-dialog .li-karte').waitFor();await foto('leitidee-andere');assert.match(await page.locator('.li-andere-dialog').innerText(),/2603 Hof am See/);
    await page.click('.li-andere-dialog [data-eintrag]');await warteDb('office_leitidee_eintraege','l.length===7');const e=(await db('office_leitidee_eintraege')).at(-1);assert.deepEqual([e.project_id,e.titel,e.quelle,e.satz_ids.length],[P,'Hof mit einem Baum','2603 Hof am See',0]);assert.notEqual(e.file_id,id(1));
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
test('iPhone: nichts ragt hinaus; aus «Braucht Sie» öffnet gleich das Blatt; fremde Projekte bleiben zu',async()=>{
  const {ctx,page,fehler,foto}=await seite(voll,{viewport:{width:390,height:844},adresse:'leitidee.html?projekt='+P+'&pruefen=1&plan='+plan.id+'&vorgang=m06',warte:'.li-pruefen'});
  try{const breit=await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).map(e=>e.tagName+'.'+e.className+' '+Math.round(e.getBoundingClientRect().right)).slice(0,8));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),breit.join(' | '));assert.match(await page.locator('.li-anlass option').first().innerText(),/Schlusspräsentation/);await foto('leitidee-iphone',{fullPage:true});assert.deepEqual(fehler,[])}finally{await ctx.close()}
  const z=await seite({...voll,office_project_members:[]},{warte:'.pb-banner'});try{assert.match(await z.page.locator('.pb-banner').innerText(),/sieht das Projektteam/)}finally{await z.ctx.close()}
});

// ---------- In der App und neben der Arbeit ----------
const core=createRequire(import.meta.url)('../../office-core.js'),R=createRequire(import.meta.url)('../../kosten-rechnen.js');
const eigen=o=>({email:'p@fixture.invalid',must_change_password:false,...o});
const alsAdmin={office_members:[eigen({user_id:ICH,display_name:'Anna Beispiel',role:'admin',is_active:true})],isabella_people:[{id:ICH,name:'Anna Beispiel'}],isabella_projects:[{id:P,client_key:P,name:'Haus am Hang',number:'2701',archived:false}],office_projects:[{id:P,number:'2701',name:'Haus am Hang',status:'aktiv',projektleiter_id:ICH}],office_project_members:[{project_id:P,user_id:ICH}]};
test('Work: der Leitsatz steht unter dem Projektnamen; vor der Abgabe fragt «Braucht Sie», ein Klick öffnet das Blatt im Reiter',async()=>{
  const pl={...plan,server_revision:3,created_at:'2027-01-08T09:00:00Z',state:core.cloneStateForProject(vorlage.state,{start:'2027-01-11',number:'2701',name:'Haus am Hang',phase:'LPH2',version:vorlage.version,today:'2027-01-08',zieltermin:'2027-03-12'})};pl.state.tasks.forEach(t=>{if(t.end<'2027-03-09'){t.status='Abgeschlossen';t.actualEnd=t.end}});
  const ctx=await browser.newContext({viewport:{width:1360,height:950},locale:'de-DE',timezoneId:'Europe/Berlin'}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  try{
    await page.clock.setFixedTime(new Date('2027-03-09T09:00:00+01:00'));
    await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8')}));await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
    await page.addInitScript(({db,P,bilder})=>{window.__db0=db;window.__bilder=bilder;localStorage.setItem('minds-work-project',P);localStorage.setItem('minds-work-view','overview')},{db:{...grund,...voll,...alsAdmin,office_leitidee_pruefungen:[],office_terminplan_instances:[pl],isabella_tasks:[],minds_work_buckets:[],office_projekt_fragen:[],office_projekt_angaben:[],office_projektdokumente:[],office_projektdokument_zeilen:[]},P,bilder:{}});
    await page.goto(`http://localhost:${server.address().port}/app/#section=work&project=${P}`);await page.locator('#brauchtSie').waitFor({timeout:15000});
    assert.equal(await page.locator('.cockpit-leitidee').innerText(),'Zur Straße verschlossen, zum See ganz offen.');if(FOTOS)await page.screenshot({path:path.join(FOTOS,'leitidee-panorama.png')});
    const k=page.locator('[data-bs^="leitidee:"]');if(!await k.count())await page.click('[data-bs-alle]');assert.match(await k.innerText(),/Ist die Leitidee noch da\?/);await k.locator('[data-bs-antwort="leitidee"]').click();
    const f=page.frameLocator('#workToolHost [data-work-tool-pane="leitidee"] iframe');await f.locator('.li-pruefen').waitFor({timeout:15000});assert.match(await f.locator('.li-anlass option').first().innerText(),/Schlusspräsentation.*12\.03\.2027/);assert.ok(await page.locator('[data-work-view="leitidee"]').evaluate(b=>b.classList.contains('active')));
    if(FOTOS)await page.screenshot({path:path.join(FOTOS,'leitidee-reiter.png')});assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
test('Neben einer Entscheidung: der Streifen in der Vorlage, mit der Entscheidung als Anlass',async()=>{
  const DL=id(50),DV=id(51),Z=id(52),V=id(53);
  const db={...voll,...alsAdmin,office_leitidee_pruefungen:[],office_projektdokumente:[{id:DL,project_id:P,art:'entscheidungsliste',titel:'Entscheidungsliste',rev:1,updated_at:'2027-02-01T10:00:00Z'},{id:DV,project_id:P,art:'entscheidungsvorlagen',titel:'Vorlagen',rev:1,updated_at:'2027-02-01T10:00:00Z'}],
    office_projektdokument_zeilen:[{id:Z,dokument_id:DL,nr:1,sortierung:1,rev:1,daten:{thema:'Küchenfenster zur Straße',frage:'Bekommt die Küche ein Fenster zur Straße?',status:'offen',optionen:[{id:'A',text:'Ohne Fenster'},{id:'B',text:'Mit Fenster'}],vorlage_id:V}},{id:V,dokument_id:DV,nr:1,sortierung:1,rev:1,daten:{titel:'Küche',punkte:[Z],status:'entwurf'}}],office_projektdokument_staende:[],office_projektdokument_vorschlaege:[]};
  const {ctx,page,fehler,foto,warteDb,db:lies}=await seite(db,{adresse:'projektdokumente.html?projekt='+P+'&vorlage='+V,warte:'.li-streifen'});
  try{
    assert.ok(!await page.locator('.li-streifen').evaluate(d=>d.open),'zu, damit die Entscheidung vorn bleibt');await page.click('.li-streifen summary');await foto('leitidee-entscheidung');await page.click('[data-li-pruefen]');for(const [n,k] of [[1,'ja'],[2,'nein'],[3,'ja']])await page.click(`.li-pruefen li:nth-child(${n}) [data-ist="${k}"]`);await page.fill('.li-pruefen li:nth-child(2) .li-notiz','Das Küchenfenster öffnet die Straßenseite.');await page.click('.li-pruefen [type=submit]');
    await warteDb('office_leitidee_pruefungen','l.length===1');const z=(await lies('office_leitidee_pruefungen'))[0];assert.match(z.anlass,/^Entscheidung .*1 · Küchenfenster zur Straße$/);assert.equal(z.bezug.zeile,Z);assert.match(await page.locator('.li-streifen .li-melde').innerText(),/Festgehalten: 2 da, 1 nicht mehr da/);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
test('Vor dem Sparen: Vorgabe aus den Angaben übernehmen; darüber steht der Streifen offen da',async()=>{
  const K=id(60),kat=['300','331','400','411'].map(kg=>({kg,titel:'KG '+kg})),pos=(kg,b,i)=>({id:'p'+i,kg,titel:'Pauschal',modus:'betrag',betrag:String(b),einheit:'psch',element:'',gewerk:'',kennwert:{art:'angebot',fundstelle:'Angebot A'}});
  const db={...voll,...alsAdmin,office_projekt_angaben:[{project_id:P,schluessel:'kostenvorgabe',wert:{betrag:1190000,basis:'brutto',umfang:'300_400'},stand:'angegeben'}],office_kosten_templates:[],
    office_kosten_instances:[{id:K,project_id:P,project_number:'2701',project_name:'Haus am Hang',phase:'LPH2',owner_id:ICH,template_id:null,template_version:'1',server_revision:2,updated_at:'2027-02-01T10:00:00Z',is_archived:false,state:{schema:R.SCHEMA,ustProzent:'19',kostenstand:'2026-Q4',indizes:[],regionalfaktor:{wert:''},zuschlag:{wert:''},katalog:kat,elemente:[],gruppen:{},bezug:{},positionen:[pos('331',900000,1),pos('411',300000,2)]}}]};
  const {ctx,page,fehler,foto}=await seite(db,{adresse:'kostenberechnung.html?id='+K,warte:'.li-streifen'});
  try{
    assert.ok(!await page.locator('.li-streifen').evaluate(d=>d.open));assert.match(await page.locator('.sum').innerText(),/In den Angaben zum Projekt: 1\.190\.000\s€ brutto, nur Bauwerk/);await page.click('[data-act="vorgabe-angabe"]');
    await page.waitForFunction(()=>document.querySelector('.li-streifen')?.open);assert.match(await page.locator('.sum').innerText(),/überschritten um 200\.000\s€/);await foto('leitidee-kosten');await page.click('[data-li-pruefen]');assert.equal(await page.locator('.li-pruefen .li-anlass').innerText(),'Sparrunde');assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
