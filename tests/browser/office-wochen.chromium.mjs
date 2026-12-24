// Chromium: das Büro nach Wochen (22.12.2026) und die Vorschau «zur gleichen Zeit» im Projektbeginn. Erfundene Projekte aus den
// echten Mustern, Supabase im Speicher nachgebaut. Kein Netz, keine Produktion. FOTOS=<Ordner> für Bilder.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url)),core=createRequire(import.meta.url)('../../office-core.js');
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
const FOTOS=process.env.FOTOS,ICH='11111111-1111-4111-8111-111111111111',id=n=>'aaaaaaaa-aaaa-4aaa-8aaa-'+String(n).padStart(12,'0');
const vorlagen=JSON.parse(fs.readFileSync(path.join(root,'supabase/seed/terminplan-templates.json'),'utf8')).map((t,i)=>({id:'vorlage-'+i,...t,is_active:true}));
const FERIEN=['2026-12-24','2026-12-25','2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-04','2027-01-05','2027-01-06'];
const plan=(n,projekt,phase,start,o={})=>{const v=vorlagen.filter(t=>t.phase===phase).at(-1);return {id:id(100+n),project_id:id(projekt),phase,is_archived:false,updated_at:'2026-12-22T09:00:00Z',state:core.cloneStateForProject(v.state,{start,number:String(projekt),name:'x',phase,version:v.version,today:'2026-12-22',extraNonWorkingDates:FERIEN,...o})}};
const grund={office_members:[{user_id:ICH,display_name:'Anna Beispiel',role:'admin',is_active:true,must_change_password:false}],isabella_people:[{id:ICH,name:'Anna Beispiel'}],
  office_projects:[{id:id(1),number:'2601',name:'Hof am See',status:'aktiv',projektleiter_id:ICH},{id:id(2),number:'2602',name:'Schule Nord',status:'aktiv',projektleiter_id:null},{id:id(3),number:'2603',name:'Umbau Mühle',status:'aktiv',projektleiter_id:null},{id:id(4),number:'2604',name:'Studie Bahnhof',status:'aktiv',projektleiter_id:null}],
  office_project_members:[{project_id:id(1),user_id:ICH}],office_terminplan_templates:vorlagen,office_terminplan_instances:[plan(1,1,'LPH5','2026-11-02'),plan(2,2,'LPH3','2026-12-07'),plan(3,3,'LPH2','2027-01-11',{zieltermin:'2027-03-12'})],
  isabella_projects:[],isabella_tasks:[],minds_work_buckets:[],minds_work_folders:[],minds_work_files:[],office_projektdokumente:[],office_projektdokument_zeilen:[],office_projekt_angaben:[],office_projekt_fragen:[],office_leitideen:[],office_project_abschnitte:[]};
async function seite(adresse,warte,{db={},viewport={width:1440,height:1000}}={}){
  const ctx=await browser.newContext({viewport}),page=await ctx.newPage(),fehler=[];await page.addInitScript(()=>{navigator.clipboard.writeText=async t=>{window.__kopiert=t}});page.on('pageerror',e=>fehler.push(e.message));
  await page.clock.setFixedTime(new Date('2026-12-22T09:00:00+01:00'));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8')}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.addInitScript(db=>{window.__db0=db},{...grund,...db});
  await page.goto(`http://localhost:${server.address().port}/${adresse}`);await page.locator(warte).first().waitFor();
  return {ctx,page,fehler,foto:(n,o={})=>FOTOS?page.screenshot({path:path.join(FOTOS,n+'.png'),...o}):null};
}
test('Tafel: je Projekt eine Zeile, Abgaben und Entscheidungen als Rauten, die gewählte Woche im Einzelnen; nie Personen oder Stunden',async()=>{
  const {ctx,page,fehler,foto}=await seite('wochen.html','.wo-tafel');
  try{
    await foto('wochen',{fullPage:true});
    assert.equal(await page.locator('.wo-tafel tbody tr').count(),5);assert.equal(await page.locator('.wo-tafel tr.kw th').count(),26);assert.match(await page.locator('.wo-tafel tbody').innerText(),/LPH 5 bis \d\d\.\d\d\.2027/);
    assert.ok(await page.locator('.wo-raute.abgabe').count()>5);assert.ok(await page.locator('.wo-raute.entscheidung').count()>2);
    const frei=await page.locator('.wo-tafel tr.kw th.frei').allInnerTexts();assert.deepEqual(frei,['53'],'die Betriebsferien: nur die Woche ohne jeden Arbeitstag');
    // Woche mit der Schlusspräsentation.
    const zelle=page.locator(`[data-projekt="${id(3)}"][aria-label*="Schlusspräsentation"]`);assert.match(await zelle.getAttribute('aria-label'),/2603 Umbau Mühle, KW 10: .*Abgabe Schlusspräsentation und Übergabe der Planunterlagen am 12\.03\.2027/);await zelle.click();
    const d=await page.locator('[data-woche-detail]').innerText();assert.match(d,/KW 10\s*08\.03\. bis 12\.03\.2027/);assert.match(d,/Schlusspräsentation und Übergabe der Planunterlagen\s*Fr 12\.03\.2027 · Abgabe/);assert.match(d,/Im Büro/);await foto('wochen-kw10',{fullPage:true});
    await page.click('[data-schritt="1"]');assert.match(await page.locator('[data-woche-detail]').innerText(),/KW 11/);
    const alles=await page.locator('.wo').innerText();assert.ok(!/Stunden\b(?!\.)|überlastet|Warnung|Achtung/i.test(alles.replace('keine Stunden','')));assert.ok(!/Anna Beispiel/.test(alles));
    const e=await page.locator('[data-entscheidungen]').innerText();assert.match(e,/Umbau Mühle/);assert.match(e,/kann nicht warten|kann \d+ Arbeitstage? warten/);
    await page.locator(`[data-ag="${id(3)}"] [data-kopieren]`).click();const t=await page.evaluate(()=>window.__kopiert);assert.match(t,/^Entscheidungen im Projekt Umbau Mühle:\n- bis \d\d\.\d\d\.2027: /);assert.ok(!/warten/.test(t),'der Puffer bleibt im Büro');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
test('Meine Projekte und das Jahr; die Wahl bleibt gemerkt',async()=>{
  const {ctx,page,fehler}=await seite('wochen.html','.wo-tafel');
  try{
    await page.click('[data-nur="meine"]');assert.equal(await page.locator('.wo-tafel tbody tr').count(),2);await page.click('[data-n="52"]');assert.equal(await page.locator('.wo-tafel tr.kw th').count(),52);
    await page.reload();await page.locator('.wo-tafel').waitFor();assert.equal(await page.locator('.wo-tafel tr.kw th').count(),52);assert.equal(await page.locator('.wo-tafel tbody tr').count(),2);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
test('iPhone: die Seite steht, nur die Tafel scrollt seitlich',async()=>{
  const {ctx,page,fehler,foto}=await seite('wochen.html','.wo-tafel',{viewport:{width:390,height:844}});
  try{assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.ok(await page.locator('.wo-rahmen').evaluate(e=>e.scrollWidth>e.clientWidth));await foto('wochen-iphone',{fullPage:true});assert.deepEqual(fehler,[])}finally{await ctx.close()}
});
test('Projektbeginn: das neue Projekt steht zwischen den laufenden, mit den Abgaben derselben Woche; nichts wird geschrieben',async()=>{
  const {ctx,page,fehler,foto}=await seite('projektbeginn.html','[data-ergebnis]');
  try{
    await page.fill('[data-p="nummer"]','2701');await page.fill('[data-p="name"]','Haus am Hang');await page.click('[data-w="phase.beginn"][data-k="LPH2"]');
    await page.fill('[data-f="termine.start"]','2027-01-11');await page.fill('[data-f="termine.zugesagt"]','2027-03-12');
    const b=page.locator('.pa-buero');await b.locator('.wo-tafel').waitFor();await page.waitForFunction(()=>/Haus am Hang/.test(document.querySelector('.pa-buero')?.innerText||''));
    const t=await b.innerText();assert.match(t,/Zur gleichen Zeit im Büro/);assert.match(t,/Haus am Hang[\s\S]*Hof am See[\s\S]*Schule Nord[\s\S]*Umbau Mühle/);assert.ok(!/Studie Bahnhof/.test(t),'ohne Terminplan steht es nicht da');
    assert.match(t,/KW \d+\s*[^\n]+\. In derselben Woche: /);await b.scrollIntoViewIfNeeded();await foto('beginn-wochen');await foto('beginn-wochen-ganz',{fullPage:true});
    assert.equal(await page.evaluate(()=>(window.__db.office_projects||[]).length),4);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
test('Projektbeginn ohne andere Terminpläne: ein Satz statt einer leeren Tafel',async()=>{
  const {ctx,page,fehler}=await seite('projektbeginn.html','[data-ergebnis]',{db:{office_projects:[],office_terminplan_instances:[],office_project_members:[]}});
  try{
    await page.fill('[data-p="nummer"]','2701');await page.fill('[data-p="name"]','Haus am Hang');await page.click('[data-w="phase.beginn"][data-k="LPH2"]');await page.fill('[data-f="termine.start"]','2027-01-11');
    await page.waitForFunction(()=>/In diesen Wochen läuft kein anderer Terminplan/.test(document.querySelector('[data-ergebnis]')?.innerText||''));assert.equal(await page.locator('.wo-tafel').count(),0);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
