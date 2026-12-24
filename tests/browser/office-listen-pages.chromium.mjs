// Chromium: Die Entscheidungsliste hängt am Terminplan, die Klärungsliste spricht mit Pages (23.12.2026). Erfundenes Projekt, Supabase im
// Speicher nachgebaut; was die Funktionen der Datenbank tun, prüft tests/sql/office-pages-fragen-acceptance.sql. Kein Netz, keine Produktion.
// FOTOS=<Ordner> für Bilder.
import test from 'node:test';
import assert from 'node:assert/strict';
import {fensterJa} from './fixtures/fenster.mjs';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url)),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const file=path.join(root,p);if(!file.startsWith(root)){res.writeHead(403);res.end();return}fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)})}).listen(0);
const browser=await chromium.launch({headless:true});test.after(async()=>{await browser.close();server.close()});
const FOTOS=process.env.FOTOS,ICH='11111111-1111-4111-8111-111111111111',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',PLAN='dddddddd-dddd-4ddd-8ddd-dddddddddddd',ab=(pred,lagDays=0)=>[{pred,rel:'EA',lagDays}],ms=(id,name,tag,dependencies=[])=>({id,name,type:'milestone',start:tag,end:tag,dependencies});
const plan=(entwurf=false)=>({id:PLAN,project_id:P,phase:'LPH8',is_archived:false,updated_at:'2027-01-04T08:00:00Z',state:{project:{start:'2027-01-04',end:'2027-02-12',calendar:{nonWorkingDates:[]},...(entwurf?{entwurf:true}:{})},tasks:[
  ms('e1','Entscheidung Bauherrschaft: Fenster (Profil, Farbe, Glas)','2027-01-15'),{id:'v1',name:'Fenster vergeben',type:'task',start:'2027-01-20',end:'2027-02-02',dependencies:ab('e1')},ms('e2','Entscheidung Bauherrschaft: Sanitärobjekte (vor der Detailplanung der Bäder)','2027-01-22'),ms('b','Bezug · Übergabe','2027-02-12',ab('v1',8))]}});
const Z=(dok,i,daten)=>({id:'z-'+dok+'-'+i,dokument_id:'d-'+dok,nr:i+1,daten,created_at:'2027-01-04T08:00:00Z',updated_at:'2027-01-04T08:00:00Z'});
const DB=(x={})=>({office_members:[{user_id:ICH,display_name:'Anna Beispiel',role:'member',is_active:true}],office_projects:[{id:P,number:'2701',name:'Haus am Hang',status:'aktiv',projektleiter_id:ICH}],office_project_members:[{project_id:P,user_id:ICH}],
  office_terminplan_instances:[plan()],office_projektdokumente:[{id:'d-e',project_id:P,art:'entscheidungsliste',meta:{}},{id:'d-k',project_id:P,art:'klaerungsliste',meta:{runde:'01'}}],office_projektdokument_zeilen:[],office_pages_wahlen:[],office_pages_fragen:[],office_pages_seiten:[{project_id:P,bereiche:{fragen:true}}],...x});
async function seite(db,{liste='entscheidungsliste',zeit='2027-01-05T10:00:00+01:00',viewport={width:1440,height:1000}}={}){
  const ctx=await browser.newContext({viewport}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));await fensterJa(page);await page.clock.install({time:new Date(zeit)});
  await page.route(/cdn\.jsdelivr\.net/,r=>r.request().url().includes('@supabase')?r.fulfill({contentType:'text/javascript',body:fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8')}):r.fulfill({status:404}));await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.addInitScript(db=>{window.__db0=db;window.__fakeRpc={office_pages_frage_stellen:a=>{for(const x of a.p)window.__db.office_pages_fragen.push({id:'f'+window.__db.office_pages_fragen.length,project_id:a.p_projekt,an:'bauherr',frage:x.frage,von:'Anna Beispiel',am:new Date().toISOString(),bis:x.bis,zeile_id:x.zeile,antwort:null,antwort_von:null,antwort_am:null,zurueck_am:null});return {data:a.p.length,error:null}}}},db);
  await page.goto('http://localhost:'+server.address().port+'/projektdokumente.html?projekt='+P+'&liste='+liste);await page.locator('h1',{hasText:{klaerungsliste:'Klärungsliste',planliste:'Planliste'}[liste]||'Entscheidungsliste'}).waitFor();
  return {ctx,page,fehler,db:n=>page.evaluate(n=>window.__db[n]||[],n),rpc:n=>page.evaluate(n=>window.__rpc.filter(r=>r[0]===n).map(r=>r[1]),n),foto:n=>FOTOS?page.screenshot({path:path.join(FOTOS,n+'.png'),fullPage:true}):null,gespeichert:()=>page.waitForFunction(()=>document.querySelector('[data-speicher]')?.textContent==='gespeichert'),
    zelle:(i,k)=>page.locator('tr[data-zeile] td[data-k="'+k+'"], td[data-k="'+k+'"]').nth(i)};
}

test('Entscheidungen aus dem Terminplan: ein Klick, eine Zeile je Entscheidung; ihr Tag folgt dem Plan, und die Zeile sagt, wie lange sie warten kann',async()=>{
  const t=await seite(DB()),{page}=t,banner=page.locator('.pd-banner',{has:page.locator('[data-act="et-uebernehmen"]')});await banner.waitFor();await t.foto('listen-pages-1-banner');
  assert.match(await banner.innerText(),/stehen 2 Entscheidungen der Bauherrschaft, die hier noch fehlen: Fenster, Sanitärobjekte\./);await banner.locator('[data-act="et-uebernehmen"]').click();const dlg=page.locator('dialog[open]');assert.deepEqual((await dlg.locator('label span:not(.pd-unter)').allInnerTexts()).map(x=>x.replace(/\s+/g,' ').trim()),['Fenster bis 15.01.2027 · Zu entscheiden: Profil, Farbe, Glas.','Sanitärobjekte bis 22.01.2027 · Vor der Detailplanung der Bäder.']);await t.foto('listen-pages-2-dialog');
  await dlg.locator('[type="submit"]').click();await page.waitForFunction(()=>window.__db.office_projektdokument_zeilen.length===2);await t.gespeichert();
  assert.deepEqual((await t.db('office_projektdokument_zeilen')).map(z=>[z.nr,z.daten.thema,z.daten.termin,z.daten.bis,z.daten.status]),[[1,'Fenster',PLAN+'/e1','','vorbereitet'],[2,'Sanitärobjekte',PLAN+'/e2','','vorbereitet']]);assert.equal(await banner.count(),0,'nichts mehr zu übernehmen');
  // Der Tag steht da, ohne eingetragen zu sein. Im Detail: woran sie hängt und wie lange sie warten kann.
  assert.match(await page.locator('td[data-k="bis"]').first().innerText(),/^15\.01\./);await page.locator('td[data-k="nr"]').first().click();const detail=page.locator('.pd-detail');await detail.waitFor();await t.foto('listen-pages-3-detail');
  assert.match(await detail.innerText(),/Im Terminplan: «Entscheidung Bauherrschaft: Fenster \(Profil, Farbe, Glas\)», 15\.01\.2027\. Kann 3 Arbeitstage warten, bis 20\.01\.2027; danach verschiebt sich «Bezug» \(12\.02\.2027\)\./);
  // Woran sie hängt, lässt sich wählen; ein eingetragener Tag geht vor.
  const wahl=detail.locator('select[data-feld="termin"]');assert.equal(await wahl.inputValue(),PLAN+'/e1');await wahl.selectOption(PLAN+'/e2');await t.gespeichert();assert.equal((await t.db('office_projektdokument_zeilen'))[0].daten.termin,PLAN+'/e2');assert.match(await page.locator('td[data-k="bis"]').first().innerText(),/^22\.01\./);assert.match(await detail.innerText(),/Dort hängt nichts an ihr/);
  assert.deepEqual(t.fehler,[]);await t.ctx.close();
});
test('Terminplan im Entwurf: Die Entscheidungen lassen sich übernehmen, überfällig macht er nichts, und wie lange sie warten kann, steht nach «Freigeben» da',async()=>{
  const t=await seite(DB({office_terminplan_instances:[plan(true)],office_projektdokument_zeilen:[Z('e',0,{thema:'Fenster',status:'vorgelegt',bis:'',termin:PLAN+'/e1',optionen:[]})]}),{zeit:'2027-01-18T10:00:00+01:00'}),{page}=t;
  await page.locator('td[data-k="nr"]').first().click();const detail=page.locator('.pd-detail');await detail.waitFor();assert.match(await detail.innerText(),/Im Terminplan \(Entwurf\): [^\n]*Wie lange sie warten kann, steht nach «Freigeben» da\./);assert.equal(await page.locator('td[data-k="bis"] .pd-ueber, td[data-k="bis"].pd-ueber, tr.ueberfaellig').count(),0);
  assert.match(await page.locator('.pd-banner',{has:page.locator('[data-act="et-uebernehmen"]')}).innerText(),/steht eine Entscheidung der Bauherrschaft, die hier noch fehlt: Sanitärobjekte\./);await page.locator('[data-act="et-spaeter"]').click();assert.equal(await page.locator('[data-act="et-uebernehmen"]').count(),0);assert.deepEqual(t.fehler,[]);await t.ctx.close();
});
test('Klärung an die Bauherrschaft: erst mit «Stellen» steht sie in Pages; ihre Antwort wird mit einem Klick die Lösung',async()=>{
  const db=DB({office_projektdokument_zeilen:[Z('k',0,{runde:'01',sachverhalt:'Kamin: Nachbar fragen, ob er stört (intern)',verantwortlich:'AG',status:'offen',frist:'2027-01-20',loesung:''}),Z('k',1,{runde:'01',sachverhalt:'Schachtgröße im Bad',verantwortlich:'HLS',status:'offen'}),Z('k',2,{runde:'01',sachverhalt:'Wann beginnt der Rohbau?',verantwortlich:'ARCH',status:'offen'})],
    office_pages_fragen:[{id:'q1',project_id:P,an:'buero',frage:'Wann beginnt der Rohbau?',von:'Familie Muster',am:'2027-01-05T08:00:00Z',zeile_id:'z-k-2',antwort:null,zurueck_am:null}]});
  const t=await seite(db,{liste:'klaerungsliste'}),{page}=t,detail=page.locator('.pd-detail'),auf=async i=>{await page.locator('td[data-k="nr"]').nth(i).click();await detail.waitFor()},marken=()=>page.locator('.pd-bauherrwahl').allInnerTexts();
  assert.deepEqual(await marken(),['Bauherrschaft fragt']);await auf(0);assert.match(await detail.innerText(),/Bauherrschaft in Pages[\s\S]*Sie sieht die Frage erst, wenn sie gestellt ist\./);await t.foto('listen-pages-4-klaerung');
  // Der Text der Klärung ist ein Vorschlag; was die Bauherrschaft liest, schreibt die Projektleitung.
  await detail.locator('[data-act="frage-stellen"]').click();const dlg=page.locator('dialog[open]');assert.equal(await dlg.locator('#fs-frage').inputValue(),'Kamin: Nachbar fragen, ob er stört (intern)');assert.equal(await dlg.locator('#fs-bis').inputValue(),'2027-01-20');assert.doesNotMatch(await dlg.innerText(),/ausgeschaltet/);await dlg.locator('#fs-frage').fill('Soll der Kamin bleiben?');await t.foto('listen-pages-5-stellen');await dlg.locator('[type="submit"]').click();await page.waitForFunction(()=>!document.querySelector('dialog[open]'));
  assert.deepEqual(await t.rpc('office_pages_frage_stellen'),[{p_projekt:P,p:[{zeile:'z-k-0',frage:'Soll der Kamin bleiben?',bis:'2027-01-20'}]}]);await page.locator('.pd-bauherrwahl',{hasText:'in Pages gefragt'}).waitFor();assert.match(await detail.innerText(),/Soll der Kamin bleiben\? \(in Pages gefragt am 05\.01\.2027, Antwort bis 20\.01\.2027\)[\s\S]*Noch keine Antwort\./);
  // Sie antwortet; die Seite wird neu geladen. Übernehmen: Lösung und «gelöst» in einem Zug, rückgängig wie jede Änderung.
  await page.evaluate(()=>{const f=window.__db.office_pages_fragen.find(x=>x.an==='bauherr');Object.assign(f,{antwort:'Ja, er bleibt.',antwort_von:'Familie Muster',antwort_am:'2027-01-05T09:30:00Z'});sessionStorage.setItem('db',JSON.stringify(window.__db))});await page.addInitScript(()=>{const d=sessionStorage.getItem('db');if(d)window.__db0=JSON.parse(d)});await page.reload();await page.locator('h1',{hasText:'Klärungsliste'}).waitFor();
  assert.deepEqual(await marken(),['Bauherrschaft hat geantwortet','Bauherrschaft fragt']);await auf(0);assert.match(await detail.innerText(),/Ja, er bleibt\. \(Antwort der Bauherrschaft am 05\.01\.2027, Familie Muster\)/);await t.foto('listen-pages-6-antwort');await detail.locator('[data-act="frage-uebernehmen"]').click();await t.gespeichert();
  const z=(await t.db('office_projektdokument_zeilen')).find(x=>x.id==='z-k-0').daten;assert.deepEqual([z.status,z.loesung],['gelöst','Bauherrschaft am 05.01.2027: Ja, er bleibt.']);assert.deepEqual(await marken(),['Bauherrschaft fragt'],'eine gelöste Klärung trägt keine Marke');
  // Die Frage der Bauherrschaft beantwortet man in Pages; von hier geht es dorthin. Eine Klärung mit den Fachplanern hat keinen Teil dafür.
  await auf(2);assert.match(await detail.innerText(),/Wann beginnt der Rohbau\? \(Frage der Bauherrschaft, Familie Muster, 05\.01\.2027\)/);assert.equal(await detail.locator('[data-act="frage-pages"]').count(),1);await auf(1);assert.equal(await detail.locator('.pd-feld-titel',{hasText:'Bauherrschaft in Pages'}).count(),0);assert.deepEqual(t.fehler,[]);await t.ctx.close();
});

// Die Stände heißen in jeder Phase anders (24.12.2026). Was aus der LPH 3 kommt, geht nicht verloren, nur weil es nicht mehr zur Wahl steht.
test('Planliste in der LPH 5: Vorabzug, zur Abstimmung, zur Ausführung; der Stand aus der LPH 3 bleibt stehen, bis der Plan weitergeht',async()=>{
  const p=(i,titel,status,x={})=>Z('p',i,{planart:'GR',geschoss:titel.split(' ')[1],lfd:'1',titel,massstab:'1:50',format:'A1',zustaendig:'',status,index:'',aenderung:'',bemerkung:'',...x});
  const t=await seite(DB({office_projektdokumente:[{id:'d-p',project_id:P,art:'planliste',meta:{lph:'5'}}],office_projektdokument_zeilen:[p(0,'Grundriss EG','Endstand LPH 3',{index:'b',a1:'b'}),p(1,'Grundriss OG','Vorabzug',{index:'VA01'}),p(2,'Grundriss UG','zur Ausführung',{index:'a',a1:'a'})]}),{liste:'planliste'}),{page}=t;
  const chips=async()=>(await page.locator('.pd-filter .chip[data-act="filter"]').allInnerTexts()).map(x=>x.replace(/\s+/g,' ').trim());assert.deepEqual(await chips(),['Alle 3','In Bearbeitung 0','Vorabzug 1','Zur Abstimmung 0','Zur Ausführung 1','Stand einer anderen Phase 1','Noch nie ausgegeben 1','Ersetzt oder entfällt 0']);await t.foto('planliste-lph5');
  assert.match(await page.locator('body').innerText(),/3 Pläne · 1 Vorabzug · 1 zur Ausführung · 1 auf dem Stand einer anderen Phase/);
  await page.click('.chip[data-f="frueher"]');await page.locator('td[data-k="titel"]',{hasText:'Grundriss EG'}).waitFor();assert.equal(await page.locator('td[data-k="titel"]').count(),1);
  // In der Zelle steht der alte Stand gewählt, dazu nur die der Phase; wer weitergeht, wählt einen davon.
  await page.locator('td[data-k="status"]').first().click();const wahl=page.locator('select[data-edit][data-k="status"]');await wahl.waitFor();
  assert.equal(await wahl.inputValue(),'Endstand LPH 3');assert.deepEqual((await wahl.locator('option').allInnerTexts()).filter(Boolean),['in Bearbeitung','Vorabzug','zur Abstimmung','zur Ausführung','ersetzt','entfällt','Endstand LPH 3']);
  await wahl.selectOption('in Bearbeitung');await t.gespeichert();assert.equal((await t.db('office_projektdokument_zeilen'))[0].daten.status,'in Bearbeitung');await page.click('.chip[data-f="alle"]');assert.ok(!(await chips()).some(x=>x.startsWith('Stand einer anderen')),'den Filter gibt es nur, solange er etwas findet');
  assert.deepEqual(t.fehler,[]);await t.ctx.close();
});
