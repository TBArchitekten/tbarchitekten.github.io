// Chromium: jede Karte ist der Arbeitsplatz ihrer Aufgabe (23.12.2026). In der Karte: womit, mit dem Stand im Projekt, und was das Office an den
// Prüfpunkten belegen kann; im Planner die Ansicht «Leistungen» je Grundleistung der HOAI; aus der Karte ins Werkzeug. Erfundenes Projekt mit den Karten
// des Musters LPH 3, Supabase im Speicher nachgebaut. Kein Netz. FOTOS=<Ordner> für Bilder.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url),root=fileURLToPath(new URL('../../',import.meta.url)),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.md':'text/markdown'};
const server=http.createServer((req,res)=>{
  let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const file=path.join(root,p);if(!file.startsWith(root)){res.writeHead(403);res.end();return}
  fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)});
}).listen(0);
const browser=await chromium.launch({headless:true}),basis=()=>`http://localhost:${server.address().port}/`;
test.after(async()=>{await browser.close();server.close()});
const FOTOS=process.env.FOTOS,ICH='11111111-1111-4111-8111-111111111111',BEN='22222222-2222-4222-8222-222222222222',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',T='dddddddd-dddd-4ddd-8ddd-dddddddddddd',id=n=>'cccccccc-cccc-4ccc-8ccc-'+String(n).padStart(12,'0');
const bib=JSON.parse(fs.readFileSync(path.join(root,'app/data/muster-planner-lph3-v0.3.json'),'utf8')),muster=JSON.parse(fs.readFileSync(path.join(root,'supabase/seed/terminplan-templates.json'),'utf8')).find(t=>t.phase==='LPH3');
// Der amtliche Wortlaut in Auszügen (gemeinfrei): BayBO, BauGB und die Leistungsbilder der HOAI
const GESETZE=['vorschriften','vorschriften-hoai'].flatMap(n=>JSON.parse(fs.readFileSync(new URL('./fixtures/'+n+'.json',import.meta.url),'utf8')).vorschriften);
const RECHT={office_vorschriften:GESETZE.map(({teile,...v})=>({...v,fassungen:[],teile_anzahl:teile.length,geprueft_am:'2027-01-28T04:10:00Z'})),office_vorschrift_teile:GESETZE.flatMap(v=>v.teile.map((t,i)=>({...t,vorschrift_id:v.id,reihenfolge:i,gilt_ab:null,gilt_bis:null})))};
const TAG='2027-01-28',HEUTE=TAG+'T09:00:00+01:00';
const vorgang=code=>bib.buckets.flatMap(b=>b.tasks).find(t=>t.id===code).schedule.executes[0];
function db0({team=true}={}){
  const state=structuredClone(muster.state);state.project={...state.project,entwurf:false};
  const buckets=bib.buckets.map((b,i)=>({id:'b-'+b.id,project_id:P,name:b.id+' · '+b.title,description:'',terminplan_ref:b.gate,sort_order:i*10,archived:false}));
  const tasks=bib.buckets.flatMap(b=>b.tasks.map((t,i)=>{const s=t.schedule;return {id:t.id,client_key:t.id,title:t.title,project_id:P,work_bucket_id:'b-'+b.id,start_date:s.templateStart,due_date:s.templateEnd,completed_at:null,work_status:'not_started',priority:'normal',labels:[],
    checklist:t.checks.map((text,j)=>({id:t.checkCodes[j],text,done:false})),attachments:[],links:[],sort_order:i*10,work_sort_order:i*10,user_id:BEN,archived_at:null,notes:'',updated_at:'2027-01-04T08:00:00Z',
    metadata:{office_planner:{task_code:t.id,work_result:t.result,professional_context:t.basis,terminplan:{instance_id:T,executes:s.executes,waits_for:s.waitsFor,anchor:s.anchor?{id:s.anchor.taskId,field:'end'}:null},library:{step:t.step}}}}})).filter(t=>t.id!=='L3.WEI.1');
  const je=c=>tasks.find(t=>t.id===c);for(const c of ['L3.PSV.1','L3.SSM.1','L3.PGF.1']){je(c).completed_at='2027-01-12T10:00:00Z';je(c).checklist.forEach(x=>{x.done=true})}
  je('L3.BTK.1').checklist.forEach(x=>{x.done=true}); // alles geprüft, nur noch nicht abgehakt
  const dok=(n,art)=>({id:id(n),project_id:P,art,meta:{},owner_id:ICH}),zeilen=(n,l)=>l.map((daten,i)=>({id:id(n*100+i),dokument_id:id(n),nr:i+1,daten}));
  const plan=(planart,titel,lfd,x={})=>({planart,titel,lfd,massstab:'1:100',status:'Arbeitsstand 01',index:'a',indexdatum:'2027-01-26',...x});
  return {office_members:[ICH,BEN].map((id,i)=>({user_id:id,email:'p'+i+'@fixture.invalid',display_name:['Anna Beispiel','Ben Muster'][i],role:'member',is_active:true,must_change_password:false})),isabella_people:[{id:ICH,name:'Anna Beispiel'},{id:BEN,name:'Ben Muster'}],
    office_projects:[{id:P,number:'2701',name:'Haus am Hang',status:'aktiv',projektleiter_id:team?ICH:BEN}],isabella_projects:[{id:P,client_key:P,name:'Haus am Hang',number:'2701',archived:false}],office_project_members:(team?[ICH,BEN]:[BEN]).map(user_id=>({project_id:P,user_id})),
    minds_work_buckets:buckets,isabella_tasks:tasks,minds_work_task_assignees:[['L3.A2.AUS',ICH],['L3.KLA.1',BEN],['L3.PLI.1',BEN]].map(([task_id,person_id],i)=>({task_id,person_id,created_at:'2027-01-04T0'+i+':00:00Z'})),
    office_terminplan_instances:[{id:T,project_id:P,phase:'LPH3',state,is_archived:false,updated_at:'2027-01-04T00:00:00Z',server_revision:1}],
    office_projektdokumente:[dok(1,'planliste'),dok(2,'klaerungsliste'),dok(3,'entscheidungsliste'),dok(4,'eingang'),dok(5,'fragenliste')],
    office_projektdokument_zeilen:[...zeilen(1,[plan('LP','Lageplan','01'),plan('GR','Grundriss Erdgeschoss','01'),plan('GR','Grundriss Obergeschoss','02'),plan('SC','Schnitt A-A','01'),plan('AN','Ansicht Süd','01'),plan('AN','Ansicht Nord','02',{index:'',indexdatum:''})]),
      ...zeilen(2,[{sachverhalt:'Unterzug im Wohnraum unter der Decke',ort:'EG, Achse B',verantwortlich:'TWP',frist:'2027-02-05',status:'offen',ag:'ja',disziplinen:['TWP']},{sachverhalt:'Schacht zu klein',ort:'OG',verantwortlich:'HLS',frist:'2027-01-20',status:'in Klärung',ag:'nein',disziplinen:['HLS']}]),
      ...zeilen(3,[{thema:'Unterzug oder Stütze',frage:'Darf im Wohnraum eine Stütze stehen?',status:'vorbereitet',bis:'2027-02-12',empfehlung:'Stütze in der Bücherwand',optionen:[{id:'A',text:'Unterzug',betrag:'12000'},{id:'B',text:'Stütze',betrag:'4000'}],herkunft_ref:{art:'klaerungsliste',zeile_id:id(200),nr:1}}]),
      ...zeilen(4,[{disziplin:'TWP',eingang01:'2027-01-27',vollstaendig:'ja'},{disziplin:'HLS',eingang01:'',vollstaendig:''}]),...zeilen(5,[{disziplin:'TWP',frage:'Spannweite über dem Wohnraum?',status:'beantwortet'}])],
    office_ausgaben:[{id:id(900),project_id:P,titel:'Planpaket Arbeitsstand 01 an den Auftraggeber',datum:'2027-01-26',status:'ausgegeben',empfaenger:[{name:'Auftraggeber',rolle:'auftraggeber'}],created_at:'2027-01-26T10:00:00Z',nachricht:{text:'Ihre Rückmeldung erbitten wir bis 09.02.2027. Neu gegenüber der Vorplanung: der Eingang.'},
      inhalt:{plaene:['Lageplan','Grundriss Erdgeschoss','Grundriss Obergeschoss'].map(titel=>({titel,index:'a',kopf:{woher:{index:'plankopf'}}})),unterlagen:[{titel:'Terminplan LPH 3'},{titel:'Entscheidungsliste'}],fehlt:[]}}],
    office_eingaenge:[{id:id(910),project_id:P,titel:'Tragwerk Arbeitsstand 01',datum:'2027-01-27',status:'eingegangen',disziplin:'TWP',stand:'arbeitsstand',inhalt:{plaene:[{titel:'Decke über EG',grund:{stand:'ueberholt'}},{titel:'Gründung'}]}}],
    office_besprechungen:[{id:id(920),project_id:P,titel:'Koordinationsrunde 01',datum:'2027-02-02',status:'geplant',vorgang:null,punkte:[{id:'p1'}],optionen:{}}],
    office_leitideen:[{project_id:P,satz:'Ein Dach, darunter ein Garten',saetze:[]}],office_skizzen:[],office_machbarkeiten:[],office_kosten_instances:[],office_kosten_versions:[],office_produkt_verwendungen:[],...RECHT,minds_work_folders:[],minds_work_files:[]};
}
async function auf({viewport={width:1360,height:1000},ansicht='board',team=true,dazu={},adresse='#section=work&project='+P,warte='.work-bucket, .kl-leistung'}={}){
  const ctx=await browser.newContext({viewport,deviceScaleFactor:viewport.width<600?2:1,locale:'de-DE',timezoneId:'Europe/Berlin'}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));await page.clock.setFixedTime(new Date(HEUTE));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8')}));await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.addInitScript(({db,p,a})=>{window.__db0=db;localStorage.setItem('minds-work-project',p);localStorage.setItem('minds-work-view','planner');if(!localStorage.getItem('tba-office-planner-ansicht-v1'))localStorage.setItem('tba-office-planner-ansicht-v1',a)},{db:{...db0({team}),...(typeof dazu==='function'?dazu(db0({team})):dazu)},p:P,a:ansicht});
  await page.goto(basis()+'app/'+adresse);await page.locator(warte).first().waitFor({timeout:15000});
  const karte=async code=>{await page.evaluate(id=>window.MINDS_TASK_DETAIL.open({taskId:id}),code);await page.locator('[data-task-detail] .kp').waitFor();await page.waitForFunction(()=>document.querySelector('.kp-werkzeug.ist-da,.kp-werkzeug.ist-fehlt,.kp-werkzeug.ist-achtung')||document.querySelector('[data-kp-hinweis]')?.textContent)};
  return {ctx,page,fehler,karte,foto:n=>FOTOS?page.screenshot({path:path.join(FOTOS,'karten-'+n+'.png')}):null,db:t=>page.evaluate(t=>window.__db[t]||[],t),
    werkzeug:k=>page.locator('.kp-werkzeug[data-kp-oeffne="'+k+'"]'),punkt:c=>page.locator('[data-task-check-id="'+c+'"]')};
}

test('Die Karte bringt ihre Werkzeuge mit, zeigt den Stand und belegt, was schon geschehen ist; bestätigt wird von einer Person',async()=>{
  const t=await auf();const {page}=t;
  try{
    await t.karte('L3.A2.AUS');
    // Kein Prüfpunkt ist abgeschnitten, auch wenn die Belege dazukommen und die Karte rollt
    await page.waitForFunction(()=>[...document.querySelectorAll('[data-task-check-text]')].every(t=>t.scrollHeight<=t.clientHeight+2));await t.foto('ausgabe');
    assert.deepEqual(await page.locator('.kp-werkzeug b').allInnerTexts(),['Ausgabe zusammenstellen','Lieferumfang prüfen','Stand beilegen','Offene Entscheidungen']);
    assert.match(await t.werkzeug('ausgabe').innerText(),/Ausgabe · ausgegeben am 26\.01\.2027/);assert.match(await t.werkzeug('planliste').innerText(),/Planliste · 6 Pläne · 1 ohne Index/);assert.match(await t.werkzeug('entscheidungen').innerText(),/1 Entscheidung · 1 offen/);
    assert.match(await t.punkt('L3.A2.AUS-09').locator('.kp-beleg').innerText(),/Ausgegeben am 26\.01\.2027 an Auftraggeber, 3 Pläne mit Index\.\s*Bestätigen/);assert.match(await t.punkt('L3.A2.AUS-08').locator('.kp-beleg').innerText(),/^In der Nachricht genannt: 09\.02\.2027\.$/);
    assert.equal(await t.punkt('L3.A2.AUS-03').locator('.kp-beleg').count(),0,'was niemand belegen kann, sagt nichts');assert.match(await page.locator('.kp-legende').innerText(),/macht das Office[\s\S]*bereitet das Office vor[\s\S]*machen Sie/);
    assert.equal(await page.locator('[data-task-check-done]:checked').count(),0,'das Office hakt nichts selbst ab');
    assert.match(await page.locator('.kp-alle').innerText(),/^2 Punkte sind belegt\./);await page.click('[data-kp-alle]');await page.waitForFunction(()=>window.__db.isabella_tasks.find(t=>t.id==='L3.A2.AUS').checklist.filter(c=>c.done).length===2);
    const l=(await t.db('isabella_tasks')).find(x=>x.id==='L3.A2.AUS').checklist,c=n=>l.find(x=>x.id==='L3.A2.AUS-'+n);assert.equal(c('09').beleg,'Ausgegeben am 26.01.2027 an Auftraggeber, 3 Pläne mit Index.');assert.equal(c('06').done,true);assert.equal(c('08').done,false);
    await page.waitForFunction(()=>document.querySelector('[data-task-check-id="L3.A2.AUS-09"] .minds-task-check-beleg'));assert.equal(await page.locator('.kp-alle').count(),0);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Leistungen: dieselben Karten je Grundleistung der HOAI, mit dem, was fehlt und wer dran ist; Abhaken, Filtern und Öffnen wie im Board',async()=>{
  const t=await auf();const {page}=t;
  try{
    await page.click('[data-ww-ansicht="leistungen"]');await page.locator('.kl-leistung').first().waitFor();await t.foto('leistungen');
    assert.deepEqual(await page.locator('.kl-leistung').evaluateAll(l=>l.map(x=>x.dataset.kl)),['a','b','c','d','e','f','g','buero']);assert.match(await page.locator('.kl-kopf').innerText(),/3 von 51 Karten erledigt; eine weitere der Bibliothek steht nicht im Planner\. Von 365 Prüfpunkten macht das Office \d+, \d+ bereitet es vor, \d+ sind Ihre Arbeit\./);
    const a=page.locator('.kl-leistung[data-kl=a]');assert.equal(await a.evaluate(d=>d.open),true,'die erste Leistung mit offener Arbeit ist aufgeklappt');assert.match(await a.locator('summary').innerText(),/Entwurfsplanung\s+Als Nächstes: Aufbauvorgaben für die Bauphysik festlegen, fällig war Mi 13\.01\. · noch niemand eingeteilt\s+0 von 27/);
    assert.match(await a.locator('.kl-text').innerText(),/^Erarbeiten der Entwurfsplanung[\s\S]*HOAI Anlage 10, LPH 3 a\)$/);assert.equal(await a.locator('.kl-text a').getAttribute('data-vorschrift'),'bund-hoai:anlage-10:lph3.a');assert.match(await a.locator('.kl-karte',{hasText:'weitere Entscheidungsfelder'}).innerText(),/nicht im Planner/);
    // Abhaken wie im Board; die Leistung bleibt aufgeklappt, die Zahl zieht nach.
    await a.locator('.kl-karte',{hasText:'Aufbauvorgaben für die Bauphysik festlegen'}).locator('.work-task-toggle').click();await page.waitForFunction(()=>/1 von 27/.test(document.querySelector('.kl-leistung[data-kl=a] summary')?.innerText||''));assert.ok((await t.db('isabella_tasks')).find(x=>x.id==='L3.BTK.1').completed_at);
    await page.locator('.kl-leistung[data-kl=b] summary').click();await page.click('[data-work-filter-person="mine"]');await page.waitForFunction(()=>[...document.querySelectorAll('.kl-karte:not([hidden])')].length>0&&[...document.querySelectorAll('.kl-karte:not([hidden])')].every(k=>/Planpaket Arbeitsstand 01 prüfen/.test(k.textContent)));
    await page.click('[data-work-filter-person="all"]');await page.locator('.kl-karte',{hasText:'Grundrisse Arbeitsstand 01 erarbeiten'}).first().locator('strong').click();await page.locator('[data-task-detail] .kp').waitFor();assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Das Muster zeigt dieselbe Tabelle ohne Projekt; seine Karten nennen Werkzeuge und Grad, ohne etwas zu öffnen',async()=>{
  const t=await auf({adresse:'#section=work&muster=LPH3',ansicht:'leistungen',warte:'.kl-leistung, .work-bucket'});const {page}=t;
  try{
    if(!await page.locator('.kl-leistung').count()){const b=page.locator('[data-ww-ansicht="leistungen"]');if(await b.count())await b.click()}await page.locator('.kl-leistung').first().waitFor();await t.foto('muster');
    assert.match(await page.locator('.kl-kopf').innerText(),/52 Karten je Grundleistung der HOAI/);assert.equal(await page.locator('.kl .work-task-toggle').count(),0);
    await page.locator('.kl-leistung[data-kl=e] summary').click();await page.locator('.kl-karte',{hasText:'Kostenberechnung aufstellen'}).first().click();await page.locator('[data-task-detail] .kp').waitFor();
    assert.ok(await page.locator('.kp-werkzeug').first().isDisabled());assert.equal(await page.locator('.kp-marke').count(),9);assert.equal(await page.locator('.kp-recht').count(),0,'bei den Kosten entscheidet kein Gesetz');assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Worauf die Karte beruht, steht mit seinen Fundstellen da; ein Klick legt den Wortlaut über die Karte, bei der HOAI nur ihre Leistungsphase',async()=>{
  const t=await auf(),{page}=t,blatt=page.locator('dialog.vs-blatt');
  try{
    await t.karte('L3.BTK.1');const z=page.locator('.kp-grundlage');assert.match((await z.innerText()).replace(/\s+/g,' '),/^Grundlage HOAI Anlage 10 LPH 3 a\) und b\), Anlage 1 Nr\. 1\.2\.2$/);await t.foto('grundlage');
    await z.locator('a').first().click();await blatt.locator('.vs-phase').waitFor();assert.deepEqual((await blatt.locator('mark').allInnerTexts()).map(x=>x.slice(0,2)),['a)','b)']);assert.equal(await page.locator('[data-task-detail]').isVisible(),true,'die Karte bleibt offen');await t.foto('grundlage-blatt');
    await page.keyboard.press('Escape');await blatt.waitFor({state:'detached'});assert.equal(await page.locator('[data-task-detail]').isVisible(),true,'Escape schließt nur das Blatt');assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
  const h=await auf({viewport:{width:390,height:844}});
  try{await h.karte('L3.GEN.1');const b=await h.page.locator('.kp-grundlage').boundingBox();assert.ok(b.x>=0&&b.x+b.width<=390);assert.ok(await h.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await h.foto('grundlage-telefon');assert.deepEqual(h.fehler,[])}finally{await h.ctx.close()}
});

test('Wo ein Gesetz entscheidet, steht in der Karte eine Zeile und sonst nichts; sie öffnet nur diese Themen für das Projekt',async()=>{
  const t=await auf();const {page}=t;
  try{
    await t.karte('L3.PLI.1');assert.equal(await page.locator('.kp-recht').count(),0);
    await t.karte('L3.GRU.1');const z=page.locator('.kp-recht');assert.equal(await z.count(),1);assert.match(await z.innerText(),/^Vorschriften\s+Rettungswege, Treppen, Raumhöhen und Fenster, Barrierefreiheit$/);assert.ok((await z.boundingBox()).height<40,'eine Zeile');await t.foto('vorschriften');
    await z.click();const r=page.frameLocator('#officeWerkzeugRahmen');await r.locator('.vs,.pb-banner').first().waitFor();const src=await page.evaluate(()=>document.getElementById('officeWerkzeugRahmen').contentWindow.location.href);
    assert.ok(src.includes('/vorschriften.html?projekt='+P+'&themen=rettungsweg,treppe,aufenthalt,barrierefrei'),src);assert.equal(await page.locator('[data-task-detail]').isVisible(),false);assert.match(page.url(),/#section=werkzeug&seite=vorschriften\.html/);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
  const h=await auf({viewport:{width:390,height:844}});
  try{await h.karte('L3.GEN.1');const b=await h.page.locator('.kp-recht').boundingBox();assert.ok(b.height>=44&&b.height<56&&b.x+b.width<=390,'am Telefon eine Zeile, gut zu treffen');await h.foto('vorschriften-telefon');assert.deepEqual(h.fehler,[])}finally{await h.ctx.close()}
});

test('Aus der Karte ins Werkzeug, dorthin, wo sie es braucht; wer nicht im Team ist, liest nichts Falsches',async()=>{
  const t=await auf();const {page}=t;
  try{
    await t.karte('L3.KLA.1');assert.match(await t.werkzeug('gespraech').innerText(),/Gespräch · vorbereitet für 02\.02\.2027/);assert.match(await t.werkzeug('klaerung').innerText(),/2 Punkte · 2 offen · 1 überfällig/);
    assert.match(await t.punkt('L3.KLA.1-01').locator('.kp-beleg').innerText(),/^Arbeitsstand 01 eingegangen von TWP am 27\.01\.2027; es fehlt HLS\.$/);assert.match(await t.punkt('L3.KLA.1-02').locator('.kp-beleg').innerText(),/2 Pläne, 1 auf überholtem Stand gezeichnet/);assert.match(await t.punkt('L3.KLA.1-07').locator('.kp-beleg').innerText(),/Alle 2 Punkte haben Ort, Verantwortlichen und Frist\.\s*Bestätigen/);await t.foto('koordination');
    await t.werkzeug('gespraech').click();await page.waitForFunction(()=>/gespraech=cccccccc-cccc-4ccc-8ccc-000000000920/.test(document.querySelector('[data-work-tool-pane="austausch"] iframe')?.src||''));assert.equal(await page.locator('[data-task-detail]').isVisible(),false);
    await t.karte('L3.A3.ABS');await t.werkzeug('gespraech').click();const v=vorgang('L3.A3.ABS');await page.waitForFunction(v=>(document.querySelector('[data-work-tool-pane="austausch"] iframe')?.src||'').includes('gespraech='+v),v);
    await t.karte('L3.PLI.1');await t.werkzeug('verteiler').click();await page.waitForFunction(()=>/liste=verteiler/.test(document.querySelector('[data-work-tool-pane="listen"] iframe')?.src||''));assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
  const f=await auf({team:false});
  try{await f.karte('L3.PLI.1');assert.match(await f.page.locator('[data-kp-hinweis]').innerText(),/^Den Stand sieht das Projektteam\.$/);assert.equal(await f.werkzeug('planliste').innerText().then(x=>/noch nicht angelegt/.test(x)),false);assert.equal(await f.page.locator('.kp-beleg').count(),0);assert.deepEqual(f.fehler,[])}finally{await f.ctx.close()}
});

test('Auch aus «Heute» oder dem Kalender führt eine Karte in ihr Werkzeug: Der Weg geht zuerst nach Work',async()=>{
  const t=await auf();const {page}=t;
  try{
    for(const bereich of ['calendar','assistant']){
      await page.evaluate(b=>window.ISABELLA_APP.show(b),bereich);await page.waitForFunction(b=>document.body.dataset.section===b,bereich);
      await t.karte('L3.KLA.1');await t.werkzeug('klaerung').click();await page.waitForFunction(()=>document.body.dataset.section==='work'&&/liste=klaerungsliste/.test(document.querySelector('[data-work-tool-pane="listen"]:not([hidden]) iframe')?.src||''));
      assert.equal(await page.locator('[data-task-detail]').isVisible(),false);assert.equal(await page.locator('#workScreen').isVisible(),true,'nach '+bereich);
    }
    assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Und zurück: Listen und Werkzeuge nennen die Aufgaben, für die man sie braucht; ein Klick öffnet die Karte',async()=>{
  const t=await auf();const {page}=t,liste=page.frameLocator('[data-work-tool-pane="listen"] iframe'),idee=page.frameLocator('[data-work-tool-pane="leitidee"] iframe'),buch=page.frameLocator('[data-work-tool-pane="skizzen"] iframe');
  try{
    await t.karte('L3.PLI.1');await t.werkzeug('planliste').click();const kv=liste.locator('.kv');await kv.waitFor({timeout:20000});await t.foto('zurueck-liste');
    assert.match(await kv.innerText(),/^Gebraucht für \d+ Aufgaben, als Nächstes: Planliste und Dokumentenstruktur anlegen \(fällig war 08\.01\.\)$/);await kv.locator('[data-kv-auf]').click();
    const l=await kv.locator('li').allInnerTexts();assert.ok(l.length>=10);assert.match(l[0],/Planliste und Dokumentenstruktur anlegen\s+fällig war 08\.01\.\s+Planliste führen/);assert.match(l.at(-1),/erledigt/);await t.foto('zurueck-liste-auf');
    await kv.locator('li',{hasText:'Planpaket Arbeitsstand 01 prüfen'}).locator('button').click();await page.locator('[data-task-detail] .kp').waitFor();assert.match(await page.locator('#taskDetailTitle').inputValue(),/^Planpaket Arbeitsstand 01 prüfen/);
    await page.evaluate(p=>window.MINDS_WORK.oeffneWerkzeug(p,'leitidee'),P);await idee.locator('.kv').waitFor({timeout:20000});assert.match(await idee.locator('.kv').innerText(),/^Gebraucht für \d+ Aufgaben, als Nächstes: /);
    // Im Austausch steht die Zeile über der Übersicht, nicht über einer einzelnen Ausgabe: Die wird nicht für alle Aufgaben gebraucht.
    const aus=page.frameLocator('[data-work-tool-pane="austausch"] iframe');await page.evaluate(()=>window.ISABELLA_APP.closeModal());await page.evaluate(p=>window.MINDS_WORK.oeffneWerkzeug(p,'austausch'),P);await aus.locator('.kv').waitFor({timeout:20000});
    await page.evaluate(([p,ausgabe])=>window.MINDS_WORK.oeffneWerkzeug(p,'austausch',{ausgabe}),[P,id(900)]);await aus.locator('[data-uebersicht]').first().waitFor({timeout:20000});await page.waitForTimeout(600);assert.equal(await aus.locator('.kv').count(),0);
    await aus.locator('[data-uebersicht]').first().click();await aus.locator('.kv').waitFor({timeout:20000});
    // Das Skizzenbuch ist kein Werkzeug der Karten: Es nennt keine Aufgaben, und keine Karte nennt es.
    await page.evaluate(p=>window.MINDS_WORK.oeffneWerkzeug(p,'skizzen'),P);await buch.locator('[data-start=blatt]').waitFor({timeout:20000});assert.equal(await buch.locator('.kv').count(),0);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

// Dasselbe Haus ein paar Monate weiter: LPH 3 fertig, LPH 5 begonnen, eine Vergabe läuft
const B5=JSON.parse(fs.readFileSync(path.join(root,'app/data/muster-planner-lph5-v0.1.json'),'utf8')),B6=JSON.parse(fs.readFileSync(path.join(root,'app/data/muster-planner-lph67-v0.1.json'),'utf8')),T5='eeeeeeee-eeee-4eee-8eee-eeeeeeeeee05',T6='eeeeeeee-eeee-4eee-8eee-eeeeeeeeee06',V3='ffffffff-ffff-4fff-8fff-ffffffffff03';
const spaeter=d=>{
  const zeile=(code,title,checks,due,x={})=>({id:code,client_key:code,title,project_id:P,work_bucket_id:null,start_date:'2027-01-18',due_date:due,completed_at:null,work_status:'not_started',priority:'normal',labels:[],checklist:checks,attachments:[],links:[],sort_order:0,work_sort_order:0,user_id:BEN,archived_at:null,notes:'',updated_at:'2027-01-18T08:00:00Z',metadata:{office_planner:{task_code:code}},...x});
  const punkte=t=>t.checks.map((text,i)=>({id:t.checkCodes?.[i]||t.id+'-'+String(i+1).padStart(2,'0'),text,done:false})),k5=B5.buckets.flatMap(b=>b.tasks).map(t=>zeile(t.id,t.title,punkte(t),'2027-02-26')),schritt=(ve,s,titel,due)=>zeile('VE'+ve+'.'+s,B6.buckets.find(b=>b.id===s).title+' · '+titel,B6.buckets.find(b=>b.id===s).tasks.flatMap(punkte),due);
  const pos=(oz,kurztext,menge,ep)=>({id:'p'+oz,oz,kurztext,menge,einheit:'St',ep,kg:'334',art:'normal',herkunft:{art:'kosten',text:'Kostenberechnung'}}),angebot=(name,a,b,summe)=>({datei:name+'.x84',warnungen:[],gaeb:{phase:'84',bieter:{name},summe,lv:{bereiche:[{oz:'01',titel:'Fenster',positionen:[{oz:'0010',menge:'4',ep:a,gp:String(4*a)},{oz:'0020',menge:'2',ep:b,gp:String(2*b)}],bereiche:[]}]}}});
  const vorgang=(id,name,start,end,x={})=>({id,name,start,end,type:'task',group:'g3',...x});
  return {...d,isabella_tasks:[...d.isabella_tasks.map(t=>({...t,completed_at:t.completed_at||'2027-01-15T10:00:00Z',checklist:t.checklist.map(c=>({...c,done:true}))})),...k5,schritt('03','S2','Fenster','2027-02-05'),schritt('03','S5','Fenster','2027-03-12'),schritt('04','S2','Dach','2027-02-19')],
    office_terminplan_instances:[...d.office_terminplan_instances,{id:T5,project_id:P,phase:'LPH5',is_archived:false,updated_at:'2027-01-20T08:00:00Z',server_revision:1,state:{project:{standDate:'2027-01-18'},groups:[],tasks:[vorgang('a','Beginn','2027-01-18','2027-01-22')]}},
      {id:T6,project_id:P,phase:'LPH6',is_archived:false,updated_at:'2027-01-20T08:00:00Z',server_revision:1,state:{project:{standDate:'2027-01-18'},groups:[{id:'g3',name:'Fenster'}],tasks:[vorgang('lv','LV','2027-01-25','2027-02-05',{ve:'03',schritt:'lv',category:'arch'}),{...vorgang('vs','Versand: Fenster','2027-02-12','2027-02-12',{ve:'03',schritt:'versand'}),type:'milestone'},{...vorgang('ab','Angebotsabgabe: Fenster','2027-03-05','2027-03-05',{ve:'03',schritt:'angebotsabgabe'}),type:'milestone'},{...vorgang('au','Auftrag: Fenster','2027-03-29','2027-03-29',{ve:'03',schritt:'auftrag',deadline:'2027-04-07'}),type:'milestone'}]}}],
    office_vergaben:[{id:V3,project_id:P,titel:'Fenster',ve:'03',is_archived:false,updated_at:'2027-01-27T08:00:00Z',server_revision:1,state:{schema:'tba.office.vergabe.v1',lv:{schema:'tba.office.lv.v1',titel:'Fenster',ve:'03',vorbemerkungen:'Allgemeines',gliederung:{stufen:[2],position:4},kostenvorgaben:{334:'9000'},bereiche:[{id:'b1',oz:'01',titel:'Fenster',vorbemerkung:'',positionen:[pos('0010','Fenster aus Holz','4','1200'),pos('0020','Fenstertür','2','2400')],bereiche:[]}]},angebote:[angebot('Tischlerei Beispiel',1250,2350,'9700'),angebot('Fensterbau Muster',1300,2300,'9900')],vergabe:{angaben:{},termine:{versand:'2027-02-12',angebotsfrist:'2027-03-05',bindefrist:'2027-04-02',uhrzeit:'12:00'}}}}],
    office_project_abschnitte:[],office_kostenvergleiche:[],office_pages_seiten:[],office_pages_plaene:[],office_pages_staende:[],office_projekt_angaben:[],office_leitidee_eintraege:[],office_leitidee_pruefungen:[]};
};

test('Jede Phase hat ihre Karten: Leistungen je Phase, die Vergabe je Einheit; belegt wird nur, was in dieser Phase geschah',async()=>{
  const t=await auf({ansicht:'leistungen',dazu:spaeter,warte:'.kl-phasen'});const {page}=t,phase=()=>page.locator('.kl-phasen [aria-pressed=true]').innerText();
  try{
    assert.deepEqual(await page.locator('.kl-phasen button').allInnerTexts(),['LPH 3','LPH 5','LPH 6 und 7']);assert.equal(await phase(),'LPH 5','woran gerade gearbeitet wird: Drei Karten der Vergabe ändern daran nichts');await page.click('.kl-phasen [data-kl-phase=LPH6]');await page.waitForFunction(()=>/^LPH 6 und 7 · Vergabe$/.test(document.querySelector('.kl-kopf h3')?.innerText||''));await t.foto('vergabe');
    const b=page.locator('.kl-leistung[data-kl="6 b"]');if(!await b.evaluate(x=>x.open))await b.locator('summary').click();const l=(await b.locator('.kl-karte').allInnerTexts()).join('\n');assert.match(l,/Mengen/);assert.equal(await b.locator('.kl-karte').count(),4,'zwei Karten der Bibliothek, je Einheit');assert.deepEqual(await b.locator('.kl-karten h4').allInnerTexts(),['VE 03 · Fenster','VE 04 · Dach']);assert.match(await b.locator('summary').innerText(),/Als Nächstes: Mengen ermitteln \(VE 03 Fenster\)/);
    await page.click('.kl-phasen [data-kl-phase=LPH5]');await page.waitForFunction(()=>/LPH 5 · Ausführungsplanung/.test(document.querySelector('.kl-kopf h3')?.innerText||''));assert.match(await page.locator('.kl-kopf').innerText(),/^LPH 3[\s\S]*0 von \d+ Karten erledigt/);await t.foto('lph5');
    await page.click('.kl-phasen [data-kl-phase=LPH3]');await page.waitForFunction(()=>/LPH 3 · Entwurfsplanung/.test(document.querySelector('.kl-kopf h3')?.innerText||''));assert.equal(await phase(),'LPH 3');
    // Eine Karte der LPH 5: Die Pläne der LPH 3 belegen dort nichts.
    await t.karte('L5.GRU.1');assert.match(await t.werkzeug('planliste').innerText(),/Grundrisse der Phase\s+Planliste · 6 Pläne/);const g=t.punkt('L5.GRU.1-09').locator('.kp-beleg');assert.equal(await g.count(),1);assert.match(await g.innerText(),/^In der Planliste: Index und Datum aus dieser Phase bei 2 von 2 Grundrissen\./);
    // Eine Karte der Vergabe bündelt vier der Bibliothek und liest die eigene Vergabe.
    await t.karte('VE03.S5');const w=await page.locator('.kp-werkzeug b').allInnerTexts();assert.equal(new Set(w).size,w.length);assert.match(await t.werkzeug('vergabe').innerText(),/Vergabe · 2 Angebote · 10 T€ netto/);assert.match(await t.punkt('L7.REP.1-01').locator('.kp-beleg').innerText(),/Nachgerechnet: 2 Angebote; bei 1 weicht die Summe ab\.\s*Bestätigen/);assert.match(await t.punkt('L7.PRS.1-01').locator('.kp-beleg').innerText(),/2 Angebote nebeneinander, je Position, mit dem bepreisten LV als Bezug/);
    assert.doesNotMatch(await page.locator('[data-task-detail]').innerText(),/Tischlerei|Fensterbau/,'Namen von Firmen bleiben in der Vergabe');await t.foto('ve');
    await t.werkzeug('vergabe').click();await page.waitForFunction(id=>(document.querySelector('[data-work-tool-pane="vergabe"] iframe')?.src||'').includes(id),V3);
    await t.karte('VE04.S2');assert.match(await t.werkzeug('vergabe').innerText(),/noch nicht angelegt/);assert.equal(await page.locator('.kp-beleg').count(),0,'was der Einheit 03 gehört, belegt hier nichts');assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Das Muster der LPH 1 und 2 und der LPH 5 zeigt seine Leistungen ebenso; am Telefon bleibt die Wahl der Phase auf dem Bildschirm',async()=>{
  for(const [phase,titel] of [['LPH2','LPH 1 und 2 · Grundlagen und Vorplanung'],['LPH5','LPH 5 · Ausführungsplanung']]){const t=await auf({adresse:'#section=work&muster='+phase,ansicht:'leistungen',warte:'.kl-leistung'});try{assert.equal(await t.page.locator('.kl-kopf h3').innerText(),titel);assert.equal(await t.page.locator('.kl-phasen').count(),0);assert.deepEqual(t.fehler,[])}finally{await t.ctx.close()}}
  const t=await auf({ansicht:'leistungen',dazu:spaeter,warte:'.kl-phasen',viewport:{width:390,height:844}});try{const r=await t.page.locator('.kl-phasen').boundingBox();assert.ok(r.x>=0&&r.x+r.width<=390,JSON.stringify(r));assert.equal(await t.page.evaluate(()=>document.documentElement.scrollWidth),390);await t.foto('telefon-phasen');
    // Filter und Knöpfe stehen hinter «Mehr»: Der Inhalt beginnt weit oben. Was nur zum Board gehört, fehlt hier; ein gesetzter Filter bleibt zu sehen.
    const p=t.page,sieht=q=>p.locator(q).isVisible();assert.ok(r.y<330,'beginnt bei '+r.y);assert.deepEqual([await sieht('.work-planner-filter'),await sieht('.work-planner-actions')],[false,false]);
    await p.click('[data-work-mehr]');assert.equal(await p.getAttribute('[data-work-mehr]','aria-expanded'),'true');assert.deepEqual([await sieht('.work-planner-filter'),await sieht('[data-work-team]'),await p.locator('[data-work-add-bucket],[data-work-show-bucket-archive],[data-work-layout-toggle]').count()],[true,true,0]);await t.foto('telefon-mehr');
    await p.click('[data-work-filter-person="mine"]');await p.click('[data-work-mehr]');assert.deepEqual([await sieht('[data-work-filter-result]'),await sieht('[data-work-team]')],[true,false]);await p.click('[data-work-filter-reset]');assert.equal(await sieht('.work-planner-filter'),false);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);assert.deepEqual(t.fehler,[])}finally{await t.ctx.close()}
});

test('Eine Aufgabe aus einer Marke führt an ihre Stelle in der Skizze zurück; sonst kommt in keiner Karte das Skizzenbuch vor',async()=>{
  const BILD='data:image/svg+xml;utf8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240"><rect width="320" height="240" fill="#fff"/><path d="M40 190V60h180v130z" fill="none" stroke="#1a1a1a" stroke-width="8"/></svg>'),skizze=(n,titel,merkmale,x={})=>({id:id(n),project_id:P,eigen:null,titel,merkmale,vorschau:BILD,lesetext:'',angeheftet:false,archiviert:false,created_by:ICH,created_at:'2027-01-05T10:00:00Z',updated_at:'2027-01-0'+(n%10)+'T10:00:00Z',...x});
  const t=await auf({dazu:db=>({office_skizzen:[skizze(953,'Fassade',{}),skizze(954,'Erdgeschoss',{})],
    isabella_tasks:[...db.isabella_tasks.map(t=>t.id==='L3.GRU.1'?{...t,id:id(961)}:t),{id:id(960),user_id:ICH,project_id:P,title:'Stütze um 40 cm nach Norden',notes:'Aus: Skizze «Erdgeschoss», Marke 3.',checklist:[],attachments:[],links:[],work_status:'not_started',due_date:null,completed_at:null,archived_at:null,created_at:'2027-01-06T10:00:00Z',updated_at:'2027-01-06T10:00:00Z',metadata:{source:'skizze',skizze:{id:id(954),marke:'abcd1234',nr:3}}}]})});const {page}=t;
  try{
    await t.karte(id(961));await page.locator('.kp-werkzeug,[data-kp-werkzeug]').first().waitFor();assert.doesNotMatch(await page.locator('[data-task-detail]').innerText(),/skizz/i);assert.equal(await page.locator('[data-ks]').count(),0);
    const ziel=page.locator('#workToolHost [data-work-tool-pane="skizzen"] iframe'),u=async()=>new URL(await ziel.getAttribute('src'),'http://x/app/');
    // Eine Aufgabe aus einer Marke: der Ausschnitt steht oben und führt an die Stelle
    await page.evaluate(i=>window.MINDS_TASK_DETAIL.open({taskId:i}),id(960));const stelle=page.locator('.ks-skizze');await stelle.waitFor();assert.match(await stelle.innerText(),/Marke 3\s*Erdgeschoss/);assert.ok(await page.locator('#taskDetailTitle').evaluate(e=>{const r=e.getBoundingClientRect();return r.top>60&&r.bottom<innerHeight}),'eine andere Karte beginnt oben');await t.foto('skizzen-marke');await stelle.click();await page.waitForFunction(()=>/marke=abcd1234/.test(document.querySelector('#workToolHost [data-work-tool-pane="skizzen"] iframe')?.getAttribute('src')||''));
    assert.equal((await u()).searchParams.get('skizze'),id(954));
    // Ebenso aus dem Kalender
    await page.evaluate(()=>window.ISABELLA_APP.show('calendar'));await page.waitForFunction(()=>document.body.dataset.section==='calendar');await page.evaluate(i=>window.MINDS_TASK_DETAIL.open({taskId:i}),id(960));await stelle.click();await page.waitForFunction(()=>document.body.dataset.section==='work');await ziel.waitFor();assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});
