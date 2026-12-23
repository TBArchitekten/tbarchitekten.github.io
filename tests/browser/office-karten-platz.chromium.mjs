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
const TAG='2027-01-28',HEUTE=TAG+'T09:00:00+01:00';
const vorgang=code=>bib.buckets.flatMap(b=>b.tasks).find(t=>t.id===code).schedule.executes[0];
function db0({team=true}={}){
  const state=structuredClone(muster.state);state.project={...state.project,entwurf:false};
  const buckets=bib.buckets.map((b,i)=>({id:'b-'+b.id,project_id:P,name:b.id+' · '+b.title,description:'',terminplan_ref:b.gate,sort_order:i*10,archived:false}));
  const tasks=bib.buckets.flatMap(b=>b.tasks.map((t,i)=>{const s=t.schedule;return {id:t.id,client_key:t.id,title:t.title,project_id:P,work_bucket_id:'b-'+b.id,start_date:s.templateStart,due_date:s.templateEnd,completed_at:null,work_status:'not_started',priority:'normal',labels:[],
    checklist:t.checks.map((text,j)=>({id:t.checkCodes[j],text,done:false})),attachments:[],links:[],sort_order:i*10,work_sort_order:i*10,user_id:BEN,archived_at:null,notes:'',updated_at:'2027-01-04T08:00:00Z',
    metadata:{office_planner:{task_code:t.id,work_result:t.result,terminplan:{instance_id:T,executes:s.executes,waits_for:s.waitsFor,anchor:s.anchor?{id:s.anchor.taskId,field:'end'}:null},library:{step:t.step}}}}})).filter(t=>t.id!=='L3.WEI.1');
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
    office_leitideen:[{project_id:P,satz:'Ein Dach, darunter ein Garten',saetze:[]}],office_skizzen:[],office_machbarkeiten:[],office_kosten_instances:[],office_kosten_versions:[],office_produkt_verwendungen:[],minds_work_folders:[],minds_work_files:[]};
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
    const a=page.locator('.kl-leistung[data-kl=a]');assert.equal(await a.evaluate(d=>d.open),true,'die erste Leistung mit offener Arbeit ist aufgeklappt');assert.match(await a.locator('summary').innerText(),/Entwurfsplanung\s+Als Nächstes: Aufbauvorgaben für die Bauphysik festlegen, Mi 13\.01\. · noch niemand eingeteilt\s+0 von 27/);
    assert.match(await a.locator('.kl-text').innerText(),/^Erarbeiten der Entwurfsplanung[\s\S]*HOAI Anlage 10, LPH 3$/);assert.match(await a.locator('.kl-karte',{hasText:'weitere Entscheidungsfelder'}).innerText(),/nicht im Planner/);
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
    assert.ok(await page.locator('.kp-werkzeug').first().isDisabled());assert.equal(await page.locator('.kp-marke').count(),9);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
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

test('Und zurück: Listen und Werkzeuge nennen die Aufgaben, für die man sie braucht; ein Klick öffnet die Karte',async()=>{
  const t=await auf();const {page}=t,liste=page.frameLocator('[data-work-tool-pane="listen"] iframe'),buch=page.frameLocator('[data-work-tool-pane="skizzen"] iframe');
  try{
    await t.karte('L3.PLI.1');await t.werkzeug('planliste').click();const kv=liste.locator('.kv');await kv.waitFor({timeout:20000});await t.foto('zurueck-liste');
    assert.match(await kv.innerText(),/^Gebraucht für \d+ Aufgaben, als Nächstes: Planliste und Dokumentenstruktur anlegen \(fällig war 08\.01\.\)$/);await kv.locator('[data-kv-auf]').click();
    const l=await kv.locator('li').allInnerTexts();assert.ok(l.length>=10);assert.match(l[0],/Planliste und Dokumentenstruktur anlegen\s+fällig war 08\.01\.\s+Planliste führen/);assert.match(l.at(-1),/erledigt/);await t.foto('zurueck-liste-auf');
    await kv.locator('li',{hasText:'Planpaket Arbeitsstand 01 prüfen'}).locator('button').click();await page.locator('[data-task-detail] .kp').waitFor();assert.match(await page.locator('#taskDetailTitle').inputValue(),/^Planpaket Arbeitsstand 01 prüfen/);
    await page.evaluate(p=>window.MINDS_WORK.oeffneWerkzeug(p,'skizzen'),P);await buch.locator('.kv').waitFor({timeout:20000});assert.match(await buch.locator('.kv').innerText(),/^Gebraucht für \d+ Aufgaben, als Nächstes: Aufbauvorgaben für die Bauphysik festlegen/);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Die Karte zeigt ihre Skizzen: den Ausschnitt der Marke, aus der sie kommt, und was man aus ihr heraus gezeichnet hat; beides öffnet das Skizzenbuch an der Stelle',async()=>{
  const BILD='data:image/svg+xml;utf8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240"><rect width="320" height="240" fill="#fff"/><path d="M40 190V60h180v130z" fill="none" stroke="#1a1a1a" stroke-width="8"/></svg>'),skizze=(n,titel,merkmale,x={})=>({id:id(n),project_id:P,eigen:null,titel,merkmale,vorschau:BILD,lesetext:'',angeheftet:false,archiviert:false,created_by:ICH,created_at:'2027-01-05T10:00:00Z',updated_at:'2027-01-0'+(n%10)+'T10:00:00Z',...x});
  const t=await auf({dazu:db=>({office_skizzen:[skizze(951,'Treppe, Variante 1',{aufgabe:id(961)}),skizze(952,'Treppe, Variante 2',{aufgabe:id(961)}),skizze(953,'Fassade',{}),skizze(954,'Erdgeschoss',{})],
    isabella_tasks:[...db.isabella_tasks.map(t=>t.id==='L3.GRU.1'?{...t,id:id(961)}:t),{id:id(960),user_id:ICH,project_id:P,title:'Stütze um 40 cm nach Norden',notes:'Aus: Skizze «Erdgeschoss», Marke 3.',checklist:[],attachments:[],links:[],work_status:'not_started',due_date:null,completed_at:null,archived_at:null,created_at:'2027-01-06T10:00:00Z',updated_at:'2027-01-06T10:00:00Z',metadata:{source:'skizze',skizze:{id:id(954),marke:'abcd1234',nr:3}}}]})});const {page}=t;
  try{
    await t.karte(id(961));const ks=page.locator('.ks-skizze');await ks.first().waitFor();assert.deepEqual(await ks.locator('strong').allInnerTexts(),['Treppe, Variante 2','Treppe, Variante 1']);assert.match(await t.werkzeug('skizzen').innerText(),/Skizzenbuch · 2 Skizzen zu dieser Aufgabe/);await t.foto('skizzen');
    // «Skizzieren» aus der Karte: das Buch weiß, wofür
    const ziel=page.locator('#workToolHost [data-work-tool-pane="skizzen"] iframe');await page.click('#taskDetailSketch');await ziel.waitFor();const u=async()=>new URL(await ziel.getAttribute('src'),'http://x/app/');assert.equal((await u()).searchParams.get('aufgabe'),id(961));
    // Eine Aufgabe aus einer Marke: der Ausschnitt steht oben und führt an die Stelle
    await page.evaluate(i=>window.MINDS_TASK_DETAIL.open({taskId:i}),id(960));const stelle=page.locator('.ks-skizze.ist-stelle');await stelle.waitFor();assert.match(await stelle.innerText(),/Marke 3\s*Erdgeschoss/);assert.ok(await page.locator('#taskDetailTitle').evaluate(e=>{const r=e.getBoundingClientRect();return r.top>60&&r.bottom<innerHeight}),'eine andere Karte beginnt oben');await t.foto('skizzen-marke');await stelle.click();await page.waitForFunction(()=>/marke=abcd1234/.test(document.querySelector('#workToolHost [data-work-tool-pane="skizzen"] iframe')?.getAttribute('src')||''));
    assert.equal((await u()).searchParams.get('skizze'),id(954));assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});
