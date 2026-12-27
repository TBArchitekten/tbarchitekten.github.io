// Chromium: «Braucht Sie» im Panorama eines Projekts (22.12.2026): drei Fragen nach Gewicht, Antworten in Sekunden, Rückweg in
// den Terminplan, Aufgabe aus «Noch niemand», vom Office beantwortete Fragen. Erfundene Projekte, Supabase im Speicher
// nachgebaut, die ganze App. Kein Netz. FOTOS=<Ordner> für Bilder.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url),root=fileURLToPath(new URL('../../',import.meta.url));
const core=require('../../office-core.js');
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
const FOTOS=process.env.FOTOS,ICH='11111111-1111-4111-8111-111111111111',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',PLAN='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const vorlagen=JSON.parse(fs.readFileSync(path.join(root,'supabase/seed/terminplan-templates.json'),'utf8')).map((t,i)=>({id:'vorlage-'+i,...t,is_active:true}));
const plan=(phase,o={})=>{const v=vorlagen.filter(t=>t.phase===phase).at(-1);return {id:PLAN,project_id:P,phase,is_archived:false,server_revision:3,created_at:'2027-01-08T09:00:00Z',updated_at:'2027-01-08T09:00:00Z',state:core.cloneStateForProject(v.state,{start:'2027-01-11',number:'2701',name:'Haus am Hang',phase,version:v.version,today:'2027-01-08',...o})}};
function db0(extra={}){
  const pl=plan('LPH2',{zieltermin:'2027-03-12'});
  return {office_members:[{user_id:ICH,email:'p@fixture.invalid',display_name:'Anna Beispiel',role:'admin',is_active:true,must_change_password:false}],isabella_people:[{id:ICH,name:'Anna Beispiel'}],
    office_projects:[{id:P,number:'2701',name:'Haus am Hang',status:'aktiv',projektleiter_id:ICH}],isabella_projects:[{id:P,client_key:P,name:'Haus am Hang',number:'2701',archived:false}],office_project_members:[{project_id:P,user_id:ICH}],
    office_terminplan_templates:vorlagen,office_terminplan_instances:[pl],isabella_tasks:[],minds_work_buckets:[],office_projekt_fragen:[],office_projekt_angaben:[],office_projektdokumente:[],office_projektdokument_zeilen:[],...extra};
}
async function panorama(db,heute,viewport={width:1360,height:950}){
  const ctx=await browser.newContext({viewport,locale:'de-DE',timezoneId:'Europe/Berlin'}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  await page.clock.setFixedTime(new Date(heute+'T09:00:00+01:00'));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8')}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.addInitScript(({db,P})=>{window.__db0=db;localStorage.setItem('minds-work-project',P);localStorage.setItem('minds-work-view','overview')},{db,P});
  await page.goto(`http://localhost:${server.address().port}/app/#section=work&project=${P}`);await page.locator('#brauchtSie').waitFor({timeout:15000});
  return {ctx,page,fehler,foto:(n,o={})=>FOTOS?page.screenshot({path:path.join(FOTOS,n+'.png'),...o}):null,db:t=>page.evaluate(t=>window.__db[t]||[],t)};
}
const karten=(plan)=>[['a','A2 · Varianten im Vergleich','2027-02-09',null],['b','A2 · Kostenrahmen','2027-02-10','2027-02-03T10:00:00Z'],['c','A2 · Zwischenpräsentation vorbereiten (M03)','2027-02-10',null]].map(([id,title,due,fertig])=>({id:'k-'+id,client_key:'lph2-bibliothek:'+P+':'+id,project_id:P,title,due_date:due,start_date:null,completed_at:fertig,archived_at:null,work_status:fertig?'completed':'not_started',metadata:{office_planner:{task_code:'L2.X.'+id,terminplan:{instance_id:PLAN,executes:[],anchor:{id:'m03',field:'end'}}}}}));

test('Work öffnet das Projekt aus der Adresse, nicht das zuletzt geöffnete; wer wechselt, nimmt die Adresse mit',async()=>{
  const Q='cccccccc-cccc-4ccc-8ccc-cccccccccccc',d=db0();d.office_projects.push({id:Q,number:'2702',name:'Haus am Bach',status:'aktiv',projektleiter_id:ICH});d.isabella_projects.push({id:Q,client_key:Q,name:'Haus am Bach',number:'2702',archived:false});d.office_project_members.push({project_id:Q,user_id:ICH});
  const {ctx,page,fehler}=await panorama(d,'2027-02-05'),titel=n=>page.waitForFunction(n=>document.querySelector('#workProjectTitle')?.textContent===n,n,{timeout:15000}),adresse=()=>page.evaluate(()=>location.hash);
  try{
    await titel('Haus am Hang');
    // Ein Verweis in der App, dann neu geladen: Zuletzt offen war (im Speicher) das andere Projekt, die Adresse gilt.
    await page.evaluate(q=>{location.hash='#section=work&project='+q},Q);await titel('Haus am Bach');await page.reload();await titel('Haus am Bach');assert.equal(await page.evaluate(()=>localStorage.getItem('minds-work-project')),Q);
    await page.evaluate(p=>document.querySelector('.work-project-switch [data-work-project="'+p+'"]').click(),P);await titel('Haus am Hang');assert.equal(await adresse(),'#section=work&project='+P);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('«Haus» im Panorama öffnet den Abschnitt Baurecht: die Vorschriften des Projekts, gleich beim Prüfen; das Projekt steht dort fest',async()=>{
  const d=db0({office_projekt_angaben:[{project_id:P,schluessel:'ort',wert:{land:'BY'},stand:'angegeben',quelle:'person'},{project_id:P,schluessel:'haus',wert:{hoehe:9.8,geschosse:4,wohnungen:8},stand:'angegeben',quelle:'person'}],office_vorschriften:[],office_vorschrift_teile:[],office_machbarkeiten:[]});
  const {ctx,page,fehler,foto}=await panorama(d,'2027-02-05');
  try{
    const haus=page.locator('.bs-haus');assert.equal(await haus.innerText(),'4 Geschosse · 8 Wohnungen · oberster Fußboden 9,80 m');await haus.click();
    const rahmen=page.locator('[data-work-tool-pane=baurecht] iframe');await rahmen.waitFor({timeout:15000});assert.match(await rahmen.getAttribute('src'),new RegExp('vorschriften\\.html\\?projekt='+P+'&pruefen=1$'));
    const innen=page.frameLocator('[data-work-tool-pane=baurecht] iframe');await innen.locator('header h2').first().waitFor({timeout:15000});for(const w of ['.vs-kopf','.vs-wege'])assert.equal(await innen.locator(w).isVisible(),false,'im Reiter ohne die Navigation des Werkzeugs: '+w);assert.equal(await innen.locator('[data-projekt]').count(),0);assert.equal(await innen.locator('.pb-back').count(),0);await foto('baurecht-reiter');
    assert.equal(await page.locator('.work-tabs [data-work-view=baurecht]').evaluate(b=>b.classList.contains('active')),true);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Ohne Projektleitung fragt das Office, wer leitet; eingetragen im Dialog «Team», ist die Frage weg',async()=>{
  const d=db0();d.office_projects[0].projektleiter_id=null;const {ctx,page,fehler,foto,db}=await panorama(d,'2027-02-05');
  try{
    const k=page.locator('[data-bs="beginn:leitung"]');await k.waitFor();assert.match(await k.innerText(),/Wer leitet das Projekt\?[\s\S]*Eintragen kann es die Büroleitung\./);await foto('leitung');
    await k.locator('[data-bs-antwort="leitung"]').click();await page.locator('#officeProjectMembersForm').waitFor();await page.selectOption('#officeProjectMembersForm [name=leitung]',ICH);await page.click('#officeProjectMembersForm [type=submit]');
    await page.waitForFunction(()=>window.__db.office_projects[0].projektleiter_id);await k.waitFor({state:'detached'});assert.equal((await db('office_projects'))[0].projektleiter_id,ICH);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Die Woche vor der Zwischenpräsentation: Termin mit Offenem und Standard, eine Entscheidung mit Puffer, höchstens drei Karten',async()=>{
  const {ctx,page,fehler,foto,db}=await panorama(db0({isabella_tasks:karten(),office_projekt_fragen:[{id:'q1',project_id:P,schluessel:'angabe:baurecht',art:'frage',titel:'Was gilt am Grundstück?',text:'',warum:'Das Baurecht legt fest, was überhaupt möglich ist.',gewicht:78,bezug:{angabe:'baurecht'},status:'offen',belege:[]},
      {id:'q2',project_id:P,schluessel:'voraus:vermessung',art:'frage',titel:'Gibt es einen aktuellen Lage- und Höhenplan?',text:'',warum:'Die Vermessung braucht Wochen.',gewicht:66,bezug:{voraus:'vermessung'},status:'offen',belege:[]}],
    office_projekt_angaben:[{project_id:P,schluessel:'kostenvorgabe',wert:{betrag:1200000,basis:'brutto'},stand:'angenommen',quelle:'person'}]}),'2027-02-05');
  try{
    const s=page.locator('#brauchtSie');await foto('braucht-1',{fullPage:true});
    const text=await s.innerText();
    assert.match(text,/Zwischenpräsentation beim Auftraggeber in 4 Arbeitstagen, am Donnerstag, 11\.02\.2027/);assert.match(text,/Dafür noch offen: «Varianten im Vergleich» und «Zwischenpräsentation vorbereiten»/);assert.match(text,/Erledigt: «Kostenrahmen»\.\s*So ist es Standard im Büro\. Braucht dieses Projekt etwas anderes\?/);
    assert.equal(await s.locator('[data-bs]').count(),3,'drei, nicht alle');assert.match(await s.locator('[data-bs-alle]').innerText(),/\d weitere? ansehen/);
    // Etwas ist anders: die Antwort steht an der Frage und im Projektwissen.
    const abgabe=s.locator('[data-bs^="abgabe:"]');await abgabe.locator('[data-bs-antwort="anders"]').click();await abgabe.locator('textarea').fill('Drei Varianten statt zwei, dazu ein Arbeitsmodell.');await foto('braucht-2');await abgabe.locator('button[type="submit"]').click();
    await page.waitForFunction(()=>window.__db.office_projekt_fragen.some(f=>f.schluessel.startsWith('abgabe:')&&f.status==='beantwortet'));
    assert.deepEqual(await page.evaluate(()=>window.__rpc.filter(r=>r[0]==='office_wissen_beitrag_teilen').map(r=>r[1].p_inhalt)),['Drei Varianten statt zwei, dazu ein Arbeitsmodell.']);
    assert.equal(await page.locator('[data-bs^="abgabe:"]').count(),0,'beantwortet kommt sie nicht wieder');
    // Rückgängig holt sie zurück.
    await page.click('.bs-rueck');await page.locator('[data-bs^="abgabe:"]').waitFor();
    // Noch niemand: daraus wird eine Aufgabe.
    await page.click('[data-bs-alle]');await page.locator('[data-bs="voraus:vermessung"]').waitFor();await page.click('[data-bs="voraus:vermessung"] [data-bs-antwort="niemand"]');
    await page.waitForFunction(()=>window.__db.isabella_tasks.some(t=>t.client_key.startsWith('frage:')));
    const a=(await db('isabella_tasks')).find(t=>t.client_key.startsWith('frage:'));assert.match(a.title,/Lage- und Höhenplan.*klären/);assert.equal(a.due_date,'2027-02-19');
    // Später: in einer Woche wieder.
    await page.click('[data-bs="angabe:baurecht"] [data-bs-spaeter]');await page.waitForFunction(()=>window.__db.office_projekt_fragen.find(f=>f.schluessel==='angabe:baurecht').status==='spaeter');
    assert.equal(await page.locator('[data-bs="angabe:baurecht"]').count(),0);
    assert.match(await page.locator('.bs-angaben').innerText(),/Kostenvorgabe[\s\S]*1\.200\.000 € brutto[\s\S]*angenommen/i);assert.equal(await page.locator('.bs-haus').innerText(),'Prüfen, was für das Haus gilt');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Ein Termin ist vorbei: «Ja, am …» trägt den Ist-Termin in den Terminplan ein; der Terminplan ist noch ein Vorschlag',async()=>{
  const pl=plan('LPH2',{zieltermin:'2027-03-12'});for(const t of pl.state.tasks)if(t.end<'2027-02-11'&&t.id!=='m02')Object.assign(t,{status:'Abgeschlossen',progress:100});
  const {ctx,page,fehler,foto,db}=await panorama(db0({office_terminplan_instances:[pl]}),'2027-02-15');
  try{
    const k=page.locator('[data-bs$=":m03"]');await k.waitFor();assert.match(await k.innerText(),/«Zwischenpräsentation beim Auftraggeber»: am 11\.02\.2027 geschehen\?/);await foto('braucht-3');
    await k.locator('[data-bs-antwort="anders"]').click();await k.locator('input[type="date"]').fill('2027-02-12');await k.locator('button[type="submit"]').click();
    await page.waitForFunction(()=>window.__db.office_terminplan_instances[0].state.tasks.find(t=>t.id==='m03').status==='Abgeschlossen');
    const t=(await db('office_terminplan_instances'))[0].state.tasks.find(t=>t.id==='m03');assert.deepEqual([t.actualEnd,t.start],['2027-02-12','2027-02-11'],'der geplante Termin bleibt');
    // Die Richtung ist eine Entscheidung mit Puffer; wer sie einträgt, schließt sie auch im Terminplan.
    const e=page.locator('[data-bs*=":m04:"]');assert.match(await e.innerText(),/Richtung vom Auftraggeber gewählt: bis Freitag, 19\.02\.2027[\s\S]*(Kann \d+ Arbeitstage? warten|Kein Puffer)/);
    await e.locator('[data-bs-antwort="gefallen"]').click();await e.locator('textarea').fill('Variante 2 mit Hof.');await e.locator('button[type="submit"]').click();
    await page.waitForFunction(()=>window.__db.office_terminplan_instances[0].state.tasks.find(t=>t.id==='m04').actualEnd==='2027-02-15');
    if(await page.locator('[data-bs-alle]').count())await page.click('[data-bs-alle]');
    assert.match(await page.locator('#brauchtSie').innerText(),/Terminplan LPH 1 und 2 prüfen und festlegen/);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Nach der Präsentation: «Festhalten, was war» öffnet das Gespräch im Reiter Austausch, «Besprechung nachbereiten» ein neues',async()=>{
  const pl=plan('LPH2',{zieltermin:'2027-03-12'});for(const t of pl.state.tasks)if(t.end<'2027-02-11')Object.assign(t,{status:'Abgeschlossen',progress:100});
  const {ctx,page,fehler}=await panorama(db0({office_terminplan_instances:[pl]}),'2027-02-15'),adresse=()=>page.waitForFunction(()=>document.querySelector('#workToolHost [data-work-tool-pane="austausch"] iframe')?.getAttribute('src')||false,null,{polling:50}).then(h=>h.jsonValue());
  try{
    const k=page.locator('[data-bs$=":m03"]');await k.waitFor();assert.deepEqual(await k.locator('[data-bs-antwort]').allInnerTexts().then(l=>l.slice(0,4)),['Festhalten, was war','Ja, am 11.02.2027','An einem anderen Tag …','Noch nicht']);
    await k.locator('[data-bs-antwort="gespraech"]').click();assert.match(await adresse(),/austausch\.html\?projekt=[^&]+&gespraech=m03$/);const f=page.frameLocator('#workToolHost [data-work-tool-pane="austausch"] iframe');await f.locator('[data-b-notizen]').waitFor();assert.equal(await f.locator('[data-b-titel]').inputValue(),'Zwischenpräsentation');
    await page.evaluate(()=>document.querySelector('[data-work-view="overview"]').click());await page.locator('[data-work-gespraech]').click();await page.waitForFunction(()=>/gespraech=neu$/.test(document.querySelector('#workToolHost [data-work-tool-pane="austausch"] iframe')?.getAttribute('src')||''));await f.locator('[data-b-notizen]').waitFor();assert.equal(await f.locator('[data-b-titel]').inputValue(),'Gespräch');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
// Fragen in Pages (23.12.2026): Die Karten legt die Datenbank an, wenn die Bauherrschaft fragt oder antwortet.
test('Die Bauherrschaft fragt oder antwortet in Pages: «Antworten» öffnet dort die Fragen, ihre Antwort führt zur Klärung; «Gelesen» legt sie ab',async()=>{
  const Z7='eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',karte=(id,titel,text,bezug)=>({id,project_id:P,schluessel:'bauherr:'+id,art:'frage',titel,text,warum:'In Pages.',gewicht:88,status:'offen',quelle:'system',belege:[],bezug:{pages:'fragen',...bezug},faellig:null,created_at:'2027-02-04T09:00:00Z',updated_at:'2027-02-04T09:00:00Z'});
  const d=db0({office_projekt_fragen:[karte('q1','Frage der Bauherrschaft','Wann beginnt der Rohbau?',{antworten:[['pages','Antworten']]}),karte('q2','Antwort der Bauherrschaft','«Bleibt der Kamin?» Ja.',{liste:'klaerungsliste',zeile:Z7,antworten:[['oeffnen','In der Klärungsliste öffnen'],['gelesen','Gelesen']]})],office_projektdokumente:[{id:'d-k',project_id:P,art:'klaerungsliste',meta:{}}],office_projektdokument_zeilen:[{id:Z7,dokument_id:'d-k',nr:7,daten:{sachverhalt:'Kamin',status:'offen',verantwortlich:'AG'}}]});
  const {ctx,page,fehler,foto,db}=await panorama(d,'2027-02-05'),src=w=>page.waitForFunction(w=>document.querySelector('#workToolHost [data-work-tool-pane="'+w+'"] iframe')?.getAttribute('src')||false,w,{polling:50}).then(h=>h.jsonValue()),zurueck=()=>page.evaluate(()=>document.querySelector('[data-work-view="overview"]').click());
  try{
    const k=page.locator('[data-bs="bauherr:q1"]'),a=page.locator('[data-bs="bauherr:q2"]');await k.waitFor();await a.waitFor();assert.match(await k.innerText(),/Frage der Bauherrschaft\s+Wann beginnt der Rohbau\?/);// Nur ein Weg zu antworten: Was man hier hineinschriebe, läse die Bauherrschaft nie.
    assert.deepEqual(await k.locator('button:visible').allInnerTexts(),['Antworten','Später']);assert.deepEqual(await a.locator('button:visible').allInnerTexts(),['In der Klärungsliste öffnen','Gelesen','Später']);await foto('braucht-pages');
    await k.locator('[data-bs-antwort="pages"]').click();assert.match(await src('hub'),/\/pages\/\?projekt=[^&]+&im=office#fragen$/);assert.equal((await db('office_projekt_fragen')).find(x=>x.id==='q1').status,'offen','beantwortet ist sie erst in Pages');
    await zurueck();await a.locator('[data-bs-antwort="oeffnen"]').click();assert.match(await src('listen'),/projektdokumente\.html\?[^#]*liste=klaerungsliste&zeile=eeeeeeee-/);
    await zurueck();await a.locator('[data-bs-antwort="gelesen"]').click();await a.waitFor({state:'detached'});const f=(await db('office_projekt_fragen')).find(x=>x.id==='q2');assert.deepEqual([f.status,f.antwort],['beantwortet','Gelesen']);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
test('Ein laufender Terminplan ohne Stand: eine Frage, ein Dialog, alles in einem Zug',async()=>{
  const {ctx,page,fehler,foto,db}=await panorama(db0({office_terminplan_instances:[plan('LPH5')]}),'2027-03-15');
  try{
    const k=page.locator('[data-bs^="stand:"]');await k.waitFor();assert.equal(await page.locator('[data-bs^="geschehen:"]').count(),0,'nicht je Vorgang');
    await k.locator('[data-bs-antwort="stand"]').click();await page.locator('#stJa').waitFor();await foto('braucht-4');
    assert.equal(await page.locator('#stJa').isDisabled(),true,'nichts ist vorher angekreuzt');await page.click('#stAlle');await page.locator('[data-st]').last().uncheck();await page.click('#stJa');
    await page.waitForFunction(()=>window.__db.office_terminplan_instances[0].server_revision>3);
    const offen=(await db('office_terminplan_instances'))[0].state.tasks.filter(t=>t.end<'2027-03-15'&&t.status!=='Abgeschlossen');assert.equal(offen.length,1);
    await page.waitForFunction(()=>!document.querySelector('[data-bs^="stand:"]'));assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Vom Office beantwortet: mit Zitat und Fundstelle; «Stimmt nicht» öffnet die Frage wieder',async()=>{
  const f={id:'q9',project_id:P,schluessel:'angabe:kostenvorgabe',art:'frage',titel:'Welche Kostenvorgabe gibt es?',text:'',warum:'',gewicht:85,bezug:{angabe:'kostenvorgabe'},status:'beantwortet',antwort:'1.200.000 € brutto',antwort_quelle:'dokument',beantwortet_am:'2027-01-12T03:00:00Z',belege:[{name:'Vertrag.pdf',stelle:'Seite 2',zitat:'Baukosten von 1,2 Mio. € brutto'}]};
  const {ctx,page,fehler,foto,db}=await panorama(db0({office_projekt_fragen:[f],office_projekt_angaben:[{project_id:P,schluessel:'kostenvorgabe',wert:{betrag:1200000,basis:'brutto'},stand:'belegt',quelle:'dokument',fundstelle:'Vertrag.pdf, Seite 2'}]}),'2027-01-13');
  try{
    const z=page.locator('.bs-selbst-zeile');await z.waitFor();assert.match(await z.innerText(),/1\.200\.000 € brutto[\s\S]*«Baukosten von 1,2 Mio\. € brutto» · Vertrag\.pdf, Seite 2/);await foto('braucht-5');
    await z.locator('[data-bs-stimmt-nicht]').click();await page.waitForFunction(()=>window.__db.office_projekt_fragen[0].status==='offen');
    assert.equal((await db('office_projekt_angaben'))[0].stand,'offen');assert.deepEqual((await db('office_projekt_fragen'))[0].bezug.abgelehnt,['1.200.000 € brutto']);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Seit der Abgabe gestiegen: Der Klick öffnet die Kostenberechnung beim Vergleich mit dem abgegebenen Stand (23.12.2026)',async()=>{
  const K='dddddddd-dddd-4ddd-8ddd-dddddddddddd',V='eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',kat=['300','331','400','411'].map(kg=>({kg,titel:'KG '+kg})),pos=(kg,b,i,titel)=>({id:'p'+i,kg,titel,modus:'betrag',betrag:String(b),kennwert:{art:'angebot',fundstelle:'Angebot A'}});
  const st=(a,b)=>({schema:'tba.office.kostenberechnung.v1',ustProzent:'19',kostenstand:'2026-Q4',indizes:[],regionalfaktor:{wert:''},zuschlag:{wert:''},katalog:kat,elemente:[],gruppen:{},bezug:{},positionen:[pos('331',a,1,'Wände'),pos('411',b,2,'Sanitär')]});
  const frage={id:'q7',project_id:P,schluessel:'kosten:abgabe:'+V+':10',art:'abweichung',titel:'Seit der Abgabe sind die Kosten um 12 % gestiegen',text:'Am 12.01.2027 gingen 1.000.000 € netto an Bauherrschaft, heute sind es 1.120.000 €.',warum:'Wer die Zahl von damals kennt, plant mit ihr.',gewicht:96,bezug:{kosten:K,seit:V,antworten:[['kosten','Vergleich öffnen'],['gesagt','Der Auftraggeber weiß es']]},status:'offen',belege:[]};
  const {ctx,page,fehler,foto}=await panorama(db0({office_projekt_fragen:[frage],office_kosten_templates:[],office_leitideen:[],office_pages_kosten:[],
    office_kosten_instances:[{id:K,project_id:P,project_number:'2701',project_name:'Haus am Hang',phase:'LPH3',owner_id:ICH,template_id:null,template_version:'1',server_revision:4,created_at:'2027-01-08T10:00:00Z',updated_at:'2027-02-01T10:00:00Z',is_archived:false,state:st(800000,320000)}],
    office_kosten_versions:[{id:V,instance_id:K,label:'Kostenbesprechung 1',server_revision:2,created_by:ICH,created_at:'2027-01-12T10:00:00Z',abgegeben_am:'2027-01-12',abgegeben_an:'Bauherrschaft',abgegeben_von:ICH,abgabe_pruefung:null,state:st(700000,300000)}]}),'2027-02-05');
  try{
    const k=page.locator('[data-bs^="kosten:abgabe:"]');if(!await k.count())await page.click('[data-bs-alle]');assert.match(await k.innerText(),/um 12 % gestiegen[\s\S]*Vergleich öffnen[\s\S]*Der Auftraggeber weiß es/);await foto('kosten-seit-abgabe');
    await k.locator('[data-bs-antwort="kosten"]').click();
    const f=page.frameLocator('#workToolHost [data-work-tool-pane="kosten"] iframe'),seit=f.locator('#kbSeit');await seit.waitFor({timeout:15000});await f.locator('#kbSeit .kb-seit-kopf').waitFor();
    await page.waitForFunction(()=>/Unterschied/.test(document.querySelector('#workToolHost [data-work-tool-pane="kosten"] iframe')?.contentDocument?.querySelector('#kbSeit')?.textContent||''));
    assert.match((await seit.innerText()).replace(/\u202f/g,' '),/Seit der Abgabe am 12\.01\.2027 \+120\.000 € netto \(\+12 %\), von 1\.000\.000 € auf 1\.120\.000 €\.\s+Grund: Preise\./);assert.equal(await f.locator('[data-seit]').inputValue(),V);await foto('kosten-vergleich-aus-der-frage');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Ein Gesetz ändert sich, nach dem geplant wird: Die Karte nennt den Tag und führt in die Vorschriften, für das Land des Projekts (25.12.2026)',async()=>{
  const A=JSON.parse(fs.readFileSync(new URL('./fixtures/vorschriften.json',import.meta.url),'utf8')),K=require('../../vorschriften-kern.js'),C=require('../../projekt-check-kern.js'),koepfe=A.vorschriften.map(({teile,...v})=>({...v,fassungen:[],teile_anzahl:teile.length})),pl=plan('LPH2',{start:'2026-12-14',today:'2026-12-14'});
  // Genau die Karte, die der Lauf der Nacht ablegt.
  const x=C.pruefe({heute:'2026-12-28',plaene:[pl],karten:[],angaben:{},recht:K.aenderungen('BY',koepfe,'2026-12-28')},{planung:require('../../terminplan-planning.js')}).find(x=>x.schluessel.startsWith('recht:'));assert.ok(x);
  const {ctx,page,fehler,foto,db}=await panorama(db0({office_terminplan_instances:[pl],office_vorschriften:koepfe,office_vorschrift_teile:A.vorschriften.flatMap(v=>v.teile.map(t=>({...t,vorschrift_id:v.id,gilt_ab:null,gilt_bis:null}))),
    office_projekt_angaben:[{project_id:P,schluessel:'ort',wert:{land:'BY'},stand:'angegeben'}],office_projekt_fragen:[{id:'q9',project_id:P,schluessel:x.schluessel,art:x.art,titel:x.titel,text:x.text,warum:x.warum,gewicht:99,bezug:{...x.bezug,antworten:x.antworten},status:'offen',belege:[]}]}),'2026-12-28');
  try{
    const k=page.locator('[data-bs^="recht:"]');await k.waitFor();assert.match(await k.innerText(),/Ab 01\.01\.2027 gelten die BayBO, das GModG und das GEIG in neuer Fassung[\s\S]*Ladepunkt[\s\S]*Tag des Bauantrags[\s\S]*Was sich ändert[\s\S]*Ist berücksichtigt/);await foto('braucht-recht');
    // Zurück aus dem Werkzeug lädt das Panorama neu; geklickt wird erst auf die neue Karte.
    await k.evaluate(e=>{e.dataset.vorher='1'});await k.locator('[data-bs-antwort="recht"]').click();const f=page.frameLocator('#officeWerkzeugRahmen');await f.getByText('Was sich am 01.01.2027 ändert').waitFor({timeout:15000});assert.equal(await f.locator('.vs-tag').count(),3);await foto('braucht-recht-werkzeug');
    await page.goBack();await page.locator('[data-bs^="recht:"]:not([data-vorher])').waitFor();await k.locator('[data-bs-antwort="gesehen"]').click();await k.waitFor({state:'detached'});assert.equal((await db('office_projekt_fragen')).find(q=>q.id==='q9').status,'beantwortet');assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Das Office ist das Baurecht durchgegangen: Der Widerspruch steht als Karte da und führt in den Reiter (26.12.2026)',async()=>{
  const C=require('../../projekt-check-kern.js'),l=C.pruefe({heute:'2027-02-05',plaene:[],karten:[],angaben:{},baurecht:{klaeren:[{k:'rechnung/vstaettv',schluessel:'baurecht:w:rechnung-vstaettv',t:'Versammlungsstättenverordnung',h:'Festgelegt ist, dass sie nicht gilt; der Saal hat 240 m².',sch:'Die Bestuhlung klären',st:'widerspricht'},{k:'treppe/by-baybo:32/5',schluessel:'baurecht:w:x',t:'Breite der Treppe',h:'H',st:'offen'},{k:'flur/by-baybo:34/2',schluessel:'baurecht:w:y',t:'Flur im Obergeschoss',h:'H',st:'offen'}]}},{});
  assert.deepEqual(l.map(x=>[x.schluessel,x.titel,x.text]),[['baurecht:w:rechnung-vstaettv','Baurecht: Versammlungsstättenverordnung','Festgelegt ist, dass sie nicht gilt; der Saal hat 240 m².'],['baurecht:offen','Baurecht: 2 Punkte sind jetzt zu klären','Breite der Treppe und Flur im Obergeschoss.']]);
  const {ctx,page,fehler,foto}=await panorama(db0({office_vorschriften:[],office_vorschrift_teile:[],office_machbarkeiten:[],office_projekt_fragen:l.map((x,i)=>({id:'b'+i,project_id:P,schluessel:x.schluessel,art:x.art,titel:x.titel,text:x.text,warum:x.warum,gewicht:x.gewicht+10,bezug:{...x.bezug,antworten:x.antworten},status:'offen',belege:[]}))}),'2027-02-05');
  try{
    const k=page.locator('[data-bs="baurecht:w:rechnung-vstaettv"]');await k.waitFor();assert.match(await k.innerText(),/Baurecht: Versammlungsstättenverordnung[\s\S]*240 m²[\s\S]*Nächster Schritt: Die Bestuhlung klären[\s\S]*Im Baurecht öffnen/);await foto('braucht-baurecht');
    await k.locator('[data-bs-antwort="baurecht"]').click();const rahmen=page.locator('[data-work-tool-pane=baurecht] iframe');await rahmen.waitFor({timeout:15000});assert.match(await rahmen.getAttribute('src'),new RegExp('vorschriften\\.html\\?projekt='+P+'&pruefen=1$'));assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
test('Laden zwei Läufe zugleich, zeichnet nur der jüngste: Eine beantwortete Karte kommt nicht zurück (27.12.2026)',async()=>{
  const {ctx,page,fehler}=await panorama(db0({office_projekt_fragen:[{id:'q7',project_id:P,schluessel:'frage:hof',art:'frage',titel:'Bleibt der Hof offen?',text:'Zwei Pläne widersprechen sich.',warum:'',gewicht:80,bezug:{},status:'offen',belege:[]}]}),'2027-02-05');
  try{
    const k=page.locator('[data-bs="frage:hof"]');await k.waitFor();
    // Der erste Lauf liest die Frage noch offen, seine Antwort braucht lange; inzwischen ist sie beantwortet und der zweite Lauf fertig.
    await page.evaluate(()=>{window.__spaet={office_projekt_fragen:[900]};void window.MINDS_WORK.render()});await page.waitForFunction(()=>!window.__spaet.office_projekt_fragen.length);
    await page.evaluate(()=>{window.__db.office_projekt_fragen.find(q=>q.id==='q7').status='beantwortet';void window.MINDS_WORK.render()});await page.locator('#brauchtSie').waitFor();assert.equal(await k.count(),0);
    await page.waitForTimeout(1300);assert.equal(await k.count(),0,'der ältere Lauf hat nicht mehr gezeichnet');assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
test('Nichts offen, und ohne die Tabellen: das Panorama steht trotzdem; iPhone ohne Überlauf',async()=>{
  const pl=plan('LPH2',{zieltermin:'2027-03-12'});pl.state.project.freigabe={stand:'festgelegt',fassung:1,am:'2027-01-12'};
  const {ctx,page,fehler,foto}=await panorama(db0({office_terminplan_instances:[pl]}),'2027-01-12',{width:390,height:844});
  try{
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await foto('braucht-iphone');assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Schreibtisch: je geleitetem Projekt die Frage, die am meisten wiegt; «Im Projekt ansehen» führt ins Panorama',async()=>{
  const q=(id,gewicht,o={})=>({id,project_id:P,schluessel:'x:'+id,art:'frage',titel:'Frage '+id,text:'Text '+id,warum:'',gewicht,bezug:{},status:'offen',belege:[],...o});
  const {ctx,page,fehler,foto,db}=await panorama(db0({office_projekt_fragen:[q('a',80),q('b',90),q('c',60),q('d',95,{project_id:'cccccccc-cccc-4ccc-8ccc-cccccccccccc'})],
    office_projects:[{id:P,number:'2701',name:'Haus am Hang',status:'aktiv',projektleiter_id:ICH},{id:'cccccccc-cccc-4ccc-8ccc-cccccccccccc',number:'2702',name:'Fremdes Haus',status:'aktiv',projektleiter_id:'22222222-2222-4222-8222-222222222222'}]}),'2027-01-20');
  try{
    await page.evaluate(()=>window.MINDS_BANDEJA.load(true));const i=await page.evaluate(()=>window.MINDS_BANDEJA.items().map(x=>[x.art,x.titel]));assert.deepEqual(i,[['projektfrage','Frage b']],'eine je Projekt, nur geleitete');
    await page.evaluate(()=>window.ISABELLA_APP.show('feed',{inbox:true}));const k=page.locator('[data-ahora-projektfrage]').first();await k.waitFor();await foto('schreibtisch');
    await k.locator('[data-ahora-projektfrage-spaeter]').click();await page.waitForFunction(()=>window.__db.office_projekt_fragen.find(f=>f.id==='b').status==='spaeter');
    await page.waitForFunction(()=>/Frage a/.test(document.querySelector('[data-ahora-projektfrage]')?.textContent||''));await page.locator('[data-ahora-projektfrage-oeffnen]').first().click();await page.locator('#brauchtSie').waitFor();
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

// 24.12.2026: Die nächtliche Pflege der Projektakten schlug Aufgaben vor, die nirgends zu sehen waren, und entscheiden konnte nur das Konto,
// unter dem ein Vorschlag technisch gespeichert ist. Jetzt sieht ihn die Projektleitung mit Datei und Zitat und entscheidet.
test('Vorschläge der nächtlichen Pflege: mit Datei und Zitat; die Projektleitung entscheidet, gleich wem sie technisch gehören',async()=>{
  const v=(id,art,title,metadata,o={})=>({id,project_id:P,user_id:'22222222-2222-4222-8222-222222222222',memory_type:art,title,body:'Steht im Vertrag.',status:'proposed',occurred_at:null,created_at:'2027-01-19T03:00:00Z',updated_at:'2027-01-19T03:00:00Z',metadata:{author_kind:'system',proposal_origin:'romy_akte_pflege',...metadata},...o});
  const {ctx,page,fehler,foto}=await panorama(db0({minds_work_files:[{id:'f1',project_id:P,name:'Vertrag Tragwerk.pdf'}],minds_work_memory:[
    v('m1','deadline','Abnahme der Statik',{source_file_id:'f1',source_quote:'Abnahme am 20.02.2027'},{occurred_at:'2027-02-20'}),
    v('m2','commitment','Unterlagen nachreichen',{source_file_id:'f1',source_quote:'bis 12.02.2027 nachzureichen'}),
    v('m3','commitment','Angebot einholen',{kind:'aufgabe',faellig:'2027-02-01',quelle:'Protokoll 04.pdf'}),
    v('m4','commitment','Ohne Herkunft',{proposal_origin:undefined})]}),'2027-01-20');
  try{
    await page.evaluate(()=>{window.__fakeRpc={office_akte_vorschlag_entscheiden:({p_id,p_status})=>{const z=window.__db.minds_work_memory.find(x=>x.id===p_id);if(window.__schneller===p_id)z.status='confirmed';
      if(z.status!=='proposed')return {data:{status:z.status,offen:false},error:null};if(p_id==='m3')return {data:null,error:{code:'42501',message:'Entscheiden kann nur die Projektleitung.'}};
      z.status=p_status==='aufgabe'?'confirmed':p_status;return {data:{status:z.status,offen:true},error:null}}}});
    await page.evaluate(()=>window.MINDS_BANDEJA.load(true));await page.evaluate(()=>window.ISABELLA_APP.show('feed',{inbox:true}));
    const k=t=>page.locator('.cockpit-card').filter({hasText:t}).first();await k('Abnahme der Statik').waitFor();await foto('vorschlaege');
    assert.match(await k('Abnahme der Statik').innerText(),/FRIST · 20\.02\. · HAUS AM HANG[\s\S]*Vertrag Tragwerk\.pdf · Vorschlag der KI/i);
    await k('Abnahme der Statik').locator('summary').click();assert.match(await k('Abnahme der Statik').innerText(),/Steht im Vertrag\.[\s\S]*Abnahme am 20\.02\.2027/);
    assert.match(await k('Unterlagen nachreichen').innerText(),/Vertrag Tragwerk\.pdf/,'auch ein Vorschlag von früher, ohne Art und Dateiname, nennt seine Datei');
    assert.match(await k('Angebot einholen').innerText(),/bis 01\.02\.[\s\S]*Protokoll 04\.pdf/i);assert.equal(await page.getByText('Ohne Herkunft').count(),0);
    await k('Unterlagen nachreichen').getByRole('button',{name:'Als Aufgabe anlegen'}).click();await k('Unterlagen nachreichen').waitFor({state:'detached'});
    assert.match(await page.locator('.ahora-meldung').first().innerText(),/Als Aufgabe im Planner angelegt\./);
    // Was die Datenbank ablehnt, steht mit ihrem Satz da, und die Karte bleibt.
    await k('Angebot einholen').getByRole('button',{name:'Verwerfen'}).click();await page.waitForFunction(()=>/Entscheiden kann nur die Projektleitung\./.test(document.querySelector('.ahora-meldung')?.textContent||''));assert.equal(await k('Angebot einholen').count(),1);
    // Hat es inzwischen jemand entschieden, geht die Karte mit einem Satz. Die andere Entscheidung fällt mit dem Klick: Stünde sie früher in der Datenbank, wäre die Karte vielleicht schon weg.
    await page.evaluate(()=>{window.__schneller='m1'});await k('Abnahme der Statik').getByRole('button',{name:'Bestätigen'}).click();await k('Abnahme der Statik').waitFor({state:'detached'});
    assert.match(await page.locator('.ahora-meldung').first().innerText(),/war schon entschieden\./);
    assert.deepEqual(await page.evaluate(()=>window.__rpc.filter(r=>r[0]==='office_akte_vorschlag_entscheiden').map(r=>[r[1].p_id,r[1].p_status])),[['m2','aufgabe'],['m3','rejected'],['m1','confirmed']]);
    assert.equal(await page.evaluate(()=>window.__db.isabella_tasks.length),0,'die Karte entsteht in der Datenbank, nicht ein zweites Mal hier');assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Erkenntnisse bei den Mustern: einzeln entscheiden, notieren; das Muster nennt die Zahl',async()=>{
  const e=(id,o={})=>({id,schluessel:id,muster:'terminplan',phase:'LPH2',titel:'«Vermessung»: sechs Wochen statt 10 Arbeitstagen',befund:'Das Vermessungsbüro nennt sechs Wochen. «frühestens in sechs Wochen»',vorschlag:'Dauer im Muster prüfen.',project_id:P,quelle:'ki',fundstelle:'Angebot.pdf, Seite 1',status:'offen',created_at:'2027-01-15T04:10:00Z',...o});
  const {ctx,page,fehler,foto,db}=await panorama(db0({office_muster_erkenntnisse:[e('e1'),e('e2',{titel:'Zweite',phase:'LPH5'}),e('e3',{titel:'Alt',status:'verworfen',entschieden_am:'2027-01-10T10:00:00Z'})]}),'2027-01-20');
  try{
    await page.evaluate(()=>document.getElementById('officeToolsPlans').click());const h=page.locator('#officeMusterErkenntnisse');await h.locator('li').first().waitFor();await h.scrollIntoViewIfNeeded();await foto('erkenntnisse');
    assert.equal(await h.locator('.erk-liste li').count(),2);assert.match(await page.locator('#officePlansTemplates').innerText(),/1 Erkenntnis/);
    await h.locator('[data-erk="e1"] [data-erk-ja]').click();await page.waitForFunction(()=>window.__db.office_muster_erkenntnisse.find(x=>x.id==='e1').status==='uebernommen');await h.locator('[data-erk="e2"] [data-erk-nein]').click();await page.waitForFunction(()=>window.__db.office_muster_erkenntnisse.find(x=>x.id==='e2').status==='verworfen');
    assert.match(await h.innerText(),/Nichts offen[\s\S]*3 entschiedene ansehen/);
    await h.locator('[data-erk-neu]').click();await page.fill('#erkForm [name="titel"]','Prospekte kommen früher');await page.fill('#erkForm [name="befund"]','Der Auftraggeber wollte Bilder schon zur Zwischenpräsentation.');await page.click('#erkForm button[type="submit"]');
    await page.waitForFunction(()=>window.__db.office_muster_erkenntnisse.some(x=>x.quelle==='person'));assert.match(await h.innerText(),/Prospekte kommen früher/);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Der Bauzeitenplan hat sich geändert: Die Karte nennt die Vergaben und öffnet den Vergabeterminplan; der Rechner kommt nur, wenn er gebraucht wird',async()=>{
  const V=require('../../vergabe.js'),B=require('../../bauzeit.js'),{MUSTER:BAU}=await import('../../scripts/bauzeitenplan/muster.mjs'),{MUSTER:VG}=await import('../../scripts/vergabe/muster.mjs'),BZ='cccccccc-cccc-4ccc-8ccc-cccccccccccc',VP='dddddddd-dddd-4ddd-8ddd-dddddddddddd',frei=core.parseNonWorkingDates(B.weihnachtspause(2027,2030)).dates;
  const bz=(bb,am)=>({id:BZ,project_id:P,owner_id:ICH,project_number:'2701',project_name:'Haus am Hang',phase:'LPH8',is_archived:false,server_revision:1,created_at:'2027-01-08T09:00:00Z',updated_at:am,state:B.erzeugen({muster:BAU,merkmale:B.standardMerkmale(BAU),baubeginn:bb,frei,core,projekt:{number:'2701',name:'Haus am Hang'},heute:'2027-01-08'}).state});
  const alt=bz('2028-03-06','2027-01-10T09:00:00Z'),vp={...alt,id:VP,phase:'LPH6',updated_at:'2027-01-10T10:00:00Z',state:V.fuerProjekt({muster:VG,bauzeitenplan:alt,core,frei,projekt:{number:'2701',name:'Haus am Hang'},heute:'2027-01-10'}).state},mit=b=>db0({office_terminplan_instances:[b,vp]});
  const a=await panorama(mit(bz('2028-04-18','2027-01-19T09:00:00Z')),'2027-01-20');
  try{
    const k=a.page.locator('[data-bs^="vergabe:"]');await k.waitFor();assert.match(await k.innerText(),/Der Bauzeitenplan hat sich geändert: 17 Vergaben brauchen neue Termine[\s\S]*Auftrag am \d\d\.\d\d\.\d{4} statt am 07\.02\.2028/);await a.foto('bs-vergabe');
    await k.locator('[data-bs-antwort="oeffnen"]').click();const f=a.page.frameLocator('iframe[src*="terminplan.html"][src*="'+VP+'"]');await f.locator('#vgLeiste [data-vg="nachziehen"]').waitFor({timeout:15000});assert.match(await f.locator('#vgLeiste').innerText(),/seitdem geändert \(19\.01\.2027\): betrifft 17 Vergaben/);assert.deepEqual(a.fehler,[]);
  }finally{await a.ctx.close()}
  const b=await panorama(mit(alt),'2027-01-20');
  try{await b.page.waitForTimeout(400);assert.equal(await b.page.locator('[data-bs^="vergabe:"]').count(),0);assert.equal(await b.page.evaluate(()=>[...document.scripts].some(s=>/\/vergabe\.js/.test(s.src))),false,'nichts zu rechnen: nichts geladen');assert.deepEqual(b.fehler,[])}finally{await b.ctx.close()}
});

test('Die nächste Vergabe beginnt: Ein Klick öffnet die Bibliothek, diese Vergabe ist schon gewählt',async()=>{
  const {MUSTER:VG}=await import('../../scripts/vergabe/muster.mjs'),VP='dddddddd-dddd-4ddd-8ddd-dddddddddddd',k=n=>({id:'k-'+n,client_key:'lph67-bibliothek:'+P+':VE'+n+'.S2',project_id:P,title:'Leistungsverzeichnis',due_date:'2027-06-01',start_date:null,completed_at:'2027-06-01T10:00:00Z',archived_at:null,work_status:'completed',checklist:[],labels:[],attachments:[],links:[],metadata:{office_planner:{task_code:'VE'+n+'.S2'}},updated_at:'2027-06-01T10:00:00Z'});
  const {ctx,page,fehler,foto}=await panorama(db0({office_terminplan_instances:[{id:VP,project_id:P,phase:'LPH6',is_archived:false,server_revision:1,created_at:'2027-01-08T09:00:00Z',updated_at:'2027-05-31T10:00:00Z',state:VG}],isabella_tasks:['01','02','03'].map(k)}),'2027-06-14');
  try{
    const c=page.locator('[data-bs^="karten:"]');await c.waitFor();assert.match(await c.innerText(),/Die Vergabe «Fenster und Außentüren» beginnt am 05\.07\.2027[\s\S]*Im Planner gibt es dafür noch keine Karten\./);await foto('bs-karten');await c.locator('[data-bs-antwort="karten"]').click();
    await page.locator('[data-pb-phase="LPH6"][aria-pressed="true"]').waitFor();await page.locator('[data-pb-ve="VE 05"]').waitFor();assert.equal(await page.locator('[data-pb-ve="VE 05"]').isChecked(),true);assert.equal(await page.locator('[data-pb-ve="VE 02"]').isDisabled(),true);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
