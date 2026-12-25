// Boots the whole Office app in real Chromium with a synthetic Supabase (09.11.2026).
// A null element in bind() once aborted init(): the first screen stayed blank until the user
// navigated. This test fails on any page error during start and checks the first screen renders.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';import {fensterJa,fragen} from './fixtures/fenster.mjs';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../../',import.meta.url));
const fake=fs.readFileSync(new URL('./fixtures/fake-supabase.js',import.meta.url),'utf8');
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

async function boot(runtime){
  const page=await browser.newPage({viewport:{width:1600,height:1000}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  // Seeded once per tab (init scripts also run in frames and on later navigations).
  if(runtime)await page.addInitScript(v=>{try{if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');localStorage.setItem('tba_office_chat_backend',v)}}catch{}},runtime);
  await page.goto(`http://localhost:${server.address().port}/app/`);
  await page.waitForTimeout(1500);
  return {page,errors};
}

// A browser that still carries the former choice «legacy» starts the shared engine and forgets the choice
// (Gari, 23.11.2026: the former Romy version is no longer offered).
for(const runtime of ['', 'legacy']){
  test(`Office app starts without errors and shows the first screen (${runtime?'stale legacy choice':'shared engine'})`,async()=>{
    const {page,errors}=await boot(runtime);
    try{
      assert.deepEqual(errors,[],'no page error during start');
      assert.deepEqual(await page.evaluate(()=>[window.APP_CHAT_RUNTIME,localStorage.getItem('tba_office_chat_backend')]),['window',null]);
      await page.evaluate(()=>document.getElementById('drawer')?.classList.remove('hidden'));
      const menu=await page.evaluate(()=>[...document.querySelectorAll('#drawer button,#drawer a')].map(b=>b.textContent.trim()).filter(Boolean));
      for(const gone of ['Neues Gespräch','Meine Gespräche','Vorherige Romy-Version','Terminplan-Muster'])
        assert.ok(!menu.includes(gone),'menu still offers '+gone);
      const visible=await page.evaluate(()=>[...document.querySelectorAll('[id$="Screen"]')].some(e=>e.offsetParent&&e.textContent.trim().length>20));
      assert.ok(visible,'a screen with content is visible right after start');
    }finally{await page.close()}
  });
}

// A task deleted on the server leaves the local copy (Gari, 24.11.2026): from the Kalender of the team, and from
// the copy of its author, which would otherwise push it back. What was never on the server stays until pushed.
test('Sync drops what the server no longer returns and keeps what was never there',async()=>{
  const page=await browser.newPage({viewport:{width:1600,height:1000}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  const me='11111111-1111-4111-8111-111111111111',colleague='22222222-2222-4222-8222-222222222222';
  await page.addInitScript(([me,colleague])=>{try{if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');
    const task=(id,extra)=>({id,title:id,date:'2026-11-27',done:false,categoryId:'arbeit',projectId:null,...extra});
    localStorage.setItem('tba-office-window-v1',JSON.stringify({officeOwner:me,deletedTaskIds:[],deletedEventIds:[],
      tasks:[task('t1',{ownerId:me}),task('geloescht-eigen',{ownerId:me}),task('geloescht-kollegin',{ownerId:colleague}),task('neu-lokal',{})],
      events:[{id:'termin-geloescht',title:'Termin',date:'2026-11-27',start:'09:00',duration:60,ownerId:colleague}]}))}}catch{}},[me,colleague]);
  await page.goto(`http://localhost:${server.address().port}/app/`);
  try{
    await page.waitForFunction(()=>/Synchronisiert/.test(document.getElementById('syncStatus')?.textContent||''),null,{timeout:10000});
    const left=await page.evaluate(()=>{const s=window.ISABELLA_APP.getState();return {tasks:s.tasks.map(t=>t.id).sort(),events:s.events.map(e=>e.id)}});
    assert.deepEqual(left,{tasks:['neu-lokal','t1'],events:[]});
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

// Wie bei Claude (Gari, 28.11.2026): im Eingabefeld diktiert das Mikrofon, die Schallwelle daneben spricht. Seit dem
// 29.11.2026 im Chat selbst: das Eingabefeld wird zur Sprachleiste, «Beenden» bringt es zurück (kein Blatt).
test('Composer like Claude: microphone dictates, the sound wave turns the composer into the voice bar',{skip:process.env.SAFARI&&'WebKit hat hier kein erfundenes Mikrofon'},async()=>{
  const {page,errors}=await boot('');
  try{
    await page.click('[data-nav="assistant"]');
    const ui=await page.evaluate(()=>{
      const mic=document.getElementById('micButton'),live=document.getElementById('liveButton');
      return {nebeneinander:mic?.nextElementSibling===live,label:live?.getAttribute('aria-label'),
        focusLive:!!document.getElementById('focusLiveLink'),speak:!!document.getElementById('focusSpeakReply')};
    });
    assert.deepEqual(ui,{nebeneinander:true,label:'Live sprechen',focusLive:false,speak:true});
    // The microphone never answers here, so the bar stays at «Verbinde …» until «Beenden».
    await page.evaluate(()=>{navigator.mediaDevices.getUserMedia=()=>new Promise(()=>{})});
    await page.click('#liveButton');
    const an=await page.evaluate(()=>{
      const wrap=document.querySelector('#assistantScreen .composer-wrap'),bar=wrap.querySelector('.voice-bar');
      return {leiste:!!bar&&getComputedStyle(bar).display==='flex',eingabe:getComputedStyle(wrap.querySelector('.composer')).display,
        status:bar?.querySelector('.voice-bar-status')?.textContent,blatt:!!document.getElementById('liveSheet'),
        rahmen:document.querySelectorAll('iframe[src*="live"]').length,player:document.querySelectorAll('audio[controls]').length};
    });
    assert.deepEqual(an,{leiste:true,eingabe:'none',status:'Verbinde …',blatt:false,rahmen:0,player:0});
    await page.click('.voice-bar-end');
    const aus=await page.evaluate(()=>{
      const wrap=document.querySelector('#assistantScreen .composer-wrap');
      return {leiste:getComputedStyle(wrap.querySelector('.voice-bar')).display,eingabe:getComputedStyle(wrap.querySelector('.composer')).display,
        aktiv:window.ISABELLA_VOICE_CHAT.isActive()};
    });
    assert.deepEqual(aus,{leiste:'none',eingabe:'flex',aktiv:false});
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

// Termin doppelt (Gari, 25.11.2026): Romy legte den Termin selbst an (client_key «direct:<request_id>»), die Karte
// desselben Zugs bot trotzdem «Vorschlag prüfen» an; Bestätigen legte eine zweite Kopie unter «Persönlich» an.
// Eine solche Karte ist erledigt: kein Knopf, keine zweite Anlage, auch wenn der Dialog schon offen war; was in
// der Office von Hand bestätigt wird, steht unter «Arbeit», und die Quittung ist deutsch.
test('Romy legte den Termin schon an: keine zweite Kopie, kein «Vorschlag prüfen», Arbeit statt Persönlich',async()=>{
  const {page,errors}=await boot('');
  try{
    await page.waitForFunction(()=>/Synchronisiert/.test(document.getElementById('syncStatus')?.textContent||''),null,{timeout:10000});
    const R1='aaaaaaaa-0000-4000-8000-000000000001',R2='aaaaaaaa-0000-4000-8000-000000000002',R3='aaaaaaaa-0000-4000-8000-000000000003';
    const direkt=(req,title)=>({id:'direct:'+req,title,date:'2026-11-26',start:'11:00',duration:60,allDay:false,categoryId:'arbeit',projectId:null,
      metadata:{source:'isabella',direct_request_id:req}});
    await page.evaluate(([e])=>{const S=window.ISABELLA_APP,st=S.getState();st.events=[...st.events,e];S.replaceState(st)},[direkt(R1,'Termin Eins')]);
    await page.evaluate(([R1,R2,R3])=>{
      const karte=(id,req,title)=>({id,role:'assistant',content:'Anlage freigegeben, Bestätigung steht noch aus.',created_at:new Date().toISOString(),
        metadata:{review_proposals:[{kind:'event',action:'create',request_id:req,title,date:'2026-11-26',time:'11:00',duration_minutes:60}]}});
      window.ISABELLA_APP.setOfficeMessages([karte('m1',R1,'Termin Eins'),karte('m2',R2,'Termin Zwei'),karte('m3',R3,'Termin Drei')]);
    },[R1,R2,R3]);
    await page.evaluate(()=>window.ISABELLA_APP.show('assistant'));
    const knopf=id=>page.locator('.message[data-message-id="'+id+'"] [data-review-message]');
    assert.equal(await knopf('m1').count(),0,'schon angelegt: kein «Vorschlag prüfen»');
    assert.equal((await page.locator('.message[data-message-id="m1"] .message-text').textContent()).trim(),'Eingetragen.');
    assert.equal(await knopf('m2').count(),1);
    // Der Dialog ist schon offen, als Romys Anlage ankommt: Bestätigen schreibt nichts mehr.
    await knopf('m2').click();
    await page.locator('#proposalConfirm').waitFor();
    await page.evaluate(([e])=>{const S=window.ISABELLA_APP,st=S.getState();st.events=[...st.events,e];S.replaceState(st)},[direkt(R2,'Termin Zwei')]);
    await page.locator('#proposalConfirm').click();
    await page.locator('.message .message-text',{hasText:'Steht schon im Kalender.'}).waitFor();
    const zwei=await page.evaluate(()=>window.ISABELLA_APP.getState().events.filter(e=>e.title==='Termin Zwei').length);
    assert.equal(zwei,1,'keine zweite Kopie');
    assert.equal(await knopf('m2').count(),0);
    // Ohne Romys Anlage legt Bestätigen den Termin an: unter «Arbeit», Quittung auf Deutsch.
    await knopf('m3').click();
    await page.locator('#proposalConfirm').click();
    await page.locator('.message .message-text',{hasText:'Eingetragen.'}).nth(1).waitFor();
    const drei=await page.evaluate(()=>window.ISABELLA_APP.getState().events.filter(e=>e.title==='Termin Drei').map(e=>e.categoryId));
    assert.deepEqual(drei,['arbeit']);
    assert.equal(await page.locator('.message .message-text',{hasText:'Agregado.'}).count(),0);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

// Gari, 30.11.2026: «le di una explicación y solo me respondió con "Eingetragen"». Was der Assistent bei einer
// direkten Anlage antwortet, steht im Chat; nur die feste Zeile ohne eigene Worte wird zu «Eingetragen.». Ist der
// Eintrag nicht im Kalender, steht nie sein «ist eingetragen», sondern die offene Zeile mit «Vorschlag prüfen».
test('Direkte Anlage: die eigenen Worte des Assistenten statt «Eingetragen.»',async()=>{
  const {page,errors}=await boot('');
  try{
    await page.waitForFunction(()=>/Synchronisiert/.test(document.getElementById('syncStatus')?.textContent||''),null,{timeout:10000});
    const R4='aaaaaaaa-0000-4000-8000-000000000004',R5='aaaaaaaa-0000-4000-8000-000000000005';
    await page.evaluate(([R4])=>{const S=window.ISABELLA_APP,st=S.getState();st.events=[...st.events,{id:'direct:'+R4,title:'Termin Vier',
      date:'2026-11-26',start:'14:00',duration:120,allDay:false,categoryId:'arbeit',projectId:null,metadata:{source:'isabella',direct_request_id:R4}}];S.replaceState(st)},[R4]);
    const worte='Ist eingetragen, mit der Fahrt davor und danach. In den Notizen steht, dass dort die Leuchte entschieden wird.';
    await page.evaluate(([R4,R5,worte])=>{
      const p=(req,title)=>({kind:'event',action:'create',request_id:req,title,date:'2026-11-26',time:'14:00',duration_minutes:120});
      window.ISABELLA_APP.setOfficeMessages([
        {id:'m4',role:'assistant',content:worte,created_at:new Date().toISOString(),metadata:{direct_create:true,review_proposals:[p(R4,'Termin Vier')]}},
        {id:'m5',role:'assistant',content:'Ist eingetragen.',created_at:new Date().toISOString(),
          metadata:{direct_create:true,assistant_prose:'Die Fahrt rechne ich mit 1,5 Stunden.',review_proposals:[p(R5,'Termin Fünf')]}}]);
    },[R4,R5,worte]);
    await page.evaluate(()=>window.ISABELLA_APP.show('assistant'));
    const text=id=>page.locator('.message[data-message-id="'+id+'"] .message-text').textContent();
    assert.equal((await text('m4')).trim(),worte);
    assert.equal(await page.locator('.message[data-message-id="m4"] [data-review-message]').count(),0);
    const fuenf=(await page.locator('.message[data-message-id="m5"] .message-text').innerText()).replace(/\s+/g,' ').trim();
    assert.equal(fuenf,'Die Fahrt rechne ich mit 1,5 Stunden. Anlage freigegeben, Bestätigung steht noch aus.');
    assert.doesNotMatch(fuenf,/Ist eingetragen/);
    assert.equal(await page.locator('.message[data-message-id="m5"] [data-review-message]').count(),1);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

// Baurecht im Chat (25.12.2026): Die Antwort nennt Artikel und Absatz; ein Klick zeigt den amtlichen Wortlaut als Blatt, der Chat bleibt stehen.
for(const breit of [true,false])test('Chat: Eine Fundstelle in der Antwort öffnet den amtlichen Wortlaut als Blatt, '+(breit?'am Schreibtisch':'am Telefon'),async()=>{
  const A=JSON.parse(fs.readFileSync(new URL('./fixtures/vorschriften.json',import.meta.url),'utf8')),page=await browser.newPage({viewport:breit?{width:1600,height:1000}:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.addInitScript(l=>{window.__fakeGenau=['office_vorschrift_teile'];window.__fakeRows={office_vorschriften:l.map(({teile,...v})=>({...v,fassungen:[],teile_anzahl:teile.length})),office_vorschrift_teile:l.flatMap(v=>v.teile.map(t=>({...t,vorschrift_id:v.id,gilt_ab:null,gilt_bis:null})))}},A.vorschriften);
  await page.goto(`http://localhost:${server.address().port}/app/`);
  try{
    await page.waitForFunction(()=>window.ISABELLA_APP?.setOfficeMessages&&/Synchronisiert/.test(document.getElementById('syncStatus')?.textContent||''),null,{timeout:10000});
    await page.evaluate(()=>{window.ISABELLA_APP.setOfficeMessages([{id:'v1',role:'assistant',content:'Offene Gänge brauchen Brüstungen mit Feuerwiderstand (**Art. 34 Abs. 5 BayBO**), siehe auch § 34 BauGB und § 6 der Satzung.',created_at:new Date().toISOString(),metadata:{}}]);window.ISABELLA_APP.show('assistant')});
    const text=page.locator('.message[data-message-id="v1"] .message-text');assert.deepEqual(await text.locator('a').allInnerTexts(),['Art. 34 Abs. 5 BayBO','§ 34 BauGB'],'die Satzung hat das Office nicht');
    assert.ok(await text.locator('a').evaluateAll(l=>l.every(a=>a.getClientRects().length===1&&getComputedStyle(a).color===getComputedStyle(a.ownerDocument.body.appendChild(Object.assign(document.createElement('i'),{style:'color:var(--m-link)'}))).color)),'blau wie alles, was man anklicken kann, und nie zerteilt');
    if(process.env.FOTOS)await page.screenshot({path:path.join(process.env.FOTOS,'chat-vorschrift-'+(breit?'breit':'telefon')+'-1.png')});
    const wo=page.url();await text.locator('a').first().click();const blatt=page.locator('dialog.vs-blatt');await blatt.locator('h2',{hasText:'Art. 34'}).waitFor();assert.equal(page.url(),wo);assert.match(await blatt.innerText(),/Für Wände und Brüstungen notwendiger Flure/);
    assert.ok(await blatt.locator('[data-blatt-seite]').evaluate(a=>new URL(a.href).pathname==='/vorschriften.html'));
    if(process.env.FOTOS){await page.waitForTimeout(250);await page.screenshot({path:path.join(process.env.FOTOS,'chat-vorschrift-'+(breit?'breit':'telefon')+'-2.png')})}
    await blatt.locator('[data-blatt-zu]').click();await blatt.waitFor({state:'detached'});assert.ok(await text.isVisible());assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

// Projekte (Gari, 25.11.2026): Nummer und Name eines Projekts ändern, als Admin oder Projektleitung.
test('Projekte: Nummer und Name bearbeiten',async()=>{
  const {page,errors}=await boot('');
  try{
    await page.evaluate(()=>{window.ISABELLA_APP.show('projects');history.replaceState(null,'','#section=projects')});
    await page.evaluate(()=>document.getElementById('officeToolsManage')?.click());
    const karte=page.locator('#projectsScreen .office-project-card',{hasText:'Beispielhaus'});
    await karte.waitFor();
    await karte.locator('button',{hasText:'Bearbeiten'}).click();
    const form=page.locator('#officeEditProjectForm');
    await form.waitFor();
    assert.deepEqual([await form.locator('input[name="number"]').inputValue(),await form.locator('input[name="name"]').inputValue()],['101','Beispielhaus']);
    await form.locator('input[name="number"]').fill('2601');
    await form.locator('input[name="name"]').fill('Beispielhaus Nord');
    await form.locator('button[type="submit"]').click();
    await form.waitFor({state:'hidden'});
    const writes=await page.evaluate(()=>window.__writes.filter(w=>w.table==='office_projects'));
    assert.deepEqual(writes,[{table:'office_projects',op:'update',value:{number:'2601',name:'Beispielhaus Nord'}}]);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

// Mitglieder und Projektleitung in einem Dialog (Edgar Martínez, 22.12.2026); wer leitet, gehört zum Team.
test('Projekte: die Projektleitung im Dialog «Mitglieder» wählen',async()=>{
  const {page,errors}=await boot('');
  try{
    await page.evaluate(()=>{window.ISABELLA_APP.show('projects');history.replaceState(null,'','#section=projects')});
    await page.evaluate(()=>document.getElementById('officeToolsManage')?.click());
    const karte=page.locator('#projectsScreen .office-project-card',{hasText:'Beispielhaus'});
    await karte.waitFor();assert.match(await karte.locator('.office-project-meta').innerText(),/^Projektleitung: /);
    await karte.locator('button',{hasText:'Mitglieder'}).click();
    const form=page.locator('#officeProjectMembersForm');await form.waitFor();
    for(const x of await form.locator('input[name="colleague"]').all())await x.uncheck();
    const wahl=form.locator('select[name="leitung"]'),werte=await wahl.locator('option').evaluateAll(l=>l.map(o=>o.value)),jetzt=await wahl.inputValue(),neu=werte.find(w=>w&&w!==jetzt);assert.ok(neu,'jemand zur Wahl');
    await wahl.selectOption(neu);assert.equal(await form.locator('input[name="colleague"][value="'+neu+'"]').isChecked(),true,'wer leitet, ist im Team');
    await form.locator('button[type="submit"]').click();
    await page.waitForFunction(n=>window.__writes.some(w=>w.table==='office_projects'&&w.value?.projektleiter_id===n),neu);
    assert.ok(await page.evaluate(n=>JSON.stringify(window.__writes.filter(w=>w.table==='office_project_members')).includes(n),neu));
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

// Wer das Projekt nicht leitet, sieht im selben Dialog, wer dabei ist, und nichts zum Speichern: Die Datenbank wiese es ab. Wer sein
// Startpasswort noch nicht geändert hat, steht nicht zur Wahl und bleibt trotzdem im Team und in der Projektleitung (22.12.2026).
for(const leitet of [false,true]){
  test('Projekte: «Mitglieder» '+(leitet?'behält, wer gerade nicht zur Wahl steht':'zeigt nur, wer dabei ist, wenn man nicht leitet'),async()=>{
    const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
    const me='11111111-1111-4111-8111-111111111111',kollegin='22222222-2222-4222-8222-222222222222',spaeter='33333333-3333-4333-8333-333333333333',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    await page.addInitScript(([me,kollegin,spaeter,P,leitet])=>{window.__fakeRows={
      office_members:[{user_id:me,email:'gari@fixture.invalid',display_name:'Gari Beispiel',role:leitet?'admin':'member',is_active:true,must_change_password:false},{user_id:kollegin,email:'k@fixture.invalid',display_name:'Antonia Beispiel',role:'member',is_active:true,must_change_password:false}],
      office_projects:[{id:P,number:'101',name:'Beispielhaus',status:'aktiv',projektleiter_id:leitet?spaeter:kollegin}],office_project_members:[me,kollegin,spaeter].map(user_id=>({project_id:P,user_id}))}},[me,kollegin,spaeter,P,leitet]);
    try{
      await page.goto(`http://localhost:${server.address().port}/app/`);await page.waitForTimeout(1500);
      await page.evaluate(()=>{window.ISABELLA_APP.show('projects');history.replaceState(null,'','#section=projects')});await page.evaluate(()=>document.getElementById('officeToolsManage')?.click());
      const karte=page.locator('#projectsScreen .office-project-card',{hasText:'Beispielhaus'});await karte.waitFor();await karte.locator('button',{hasText:'Mitglieder'}).click();
      if(!leitet){
        const t=page.locator('p',{hasText:'Im Team: '});await t.waitFor();assert.match(await t.innerText(),/Gari Beispiel, Antonia Beispiel|Antonia Beispiel, Gari Beispiel/);await page.locator('p',{hasText:/^Projektleitung: Antonia Beispiel$/}).first().waitFor();
        assert.equal(await page.locator('#officeProjectMembersForm,input[name="colleague"]').count(),0,'nichts zum Ankreuzen');
      }else{
        const form=page.locator('#officeProjectMembersForm');await form.waitFor();assert.equal(await form.locator('select[name="leitung"]').inputValue(),spaeter);await form.locator('input[name="colleague"][value="'+kollegin+'"]').uncheck();
        await form.locator('button[type="submit"]').click();await form.waitFor({state:'hidden'});
        const w=await page.evaluate(()=>(window.__writes||[]).filter(w=>['office_projects','office_project_members'].includes(w.table)));assert.equal(w.filter(x=>x.table==='office_projects').length,0,'die Projektleitung bleibt');assert.deepEqual(w.map(x=>x.op),['delete'],'nur die abgewählte Person; niemand verschwindet ungefragt aus dem Team');
      }
      assert.deepEqual(errors,[]);
    }finally{await page.close()}
  });
}

// Der Desktop eines Projekts gehört dem Team, auch bei der Büroleitung (Regel in der Datenbank). Wer nicht dabei ist, sah einen leeren
// Desktop und beim Hochladen einen englischen Fehler; jetzt steht dort, warum, und die Büroleitung nimmt sich auf (23.12.2026).
for(const rolle of ['admin','member']){
  test('Work: Desktop, wenn man nicht im Projektteam ist ('+(rolle==='admin'?'Büroleitung: ein Klick, dann ist er da':'andere: die Projektleitung nimmt auf')+')',async()=>{
    const page=await browser.newPage({viewport:{width:1400,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
    const me='11111111-1111-4111-8111-111111111111',leitung='22222222-2222-4222-8222-222222222222',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    await page.addInitScript(([me,leitung,P,role])=>{window.__fakeLive=['office_project_members'];window.__fakeRows={
      office_members:[{user_id:me,email:'gari@fixture.invalid',display_name:'Gari Beispiel',role,is_active:true,must_change_password:false},{user_id:leitung,email:'k@fixture.invalid',display_name:'Antonia Beispiel',role:'member',is_active:true,must_change_password:false}],
      office_project_members:[{id:'m1',project_id:P,user_id:leitung}]}},[me,leitung,P,rolle]);
    try{
      await page.goto(`http://localhost:${server.address().port}/app/#section=work&project=${P}`);await page.waitForFunction(()=>window.MINDS_WORK?.open);await page.waitForTimeout(1200);
      await page.evaluate(()=>window.MINDS_WORK.open(null,'desktop'));const leer=page.locator('#workBody .work-empty',{hasText:'sieht nur das Projektteam (Antonia Beispiel)'});await leer.waitFor();
      assert.equal(await page.locator('[data-work-upload]').count(),0,'nichts zum Hochladen');
      if(rolle==='member'){assert.equal(await leer.locator('button').count(),0);assert.match(await leer.innerText(),/Die Projektleitung kann Sie unter Projekte ins Team aufnehmen/)}
      else{
        await leer.locator('button',{hasText:'Ins Team aufnehmen'}).click();await page.locator('[data-work-upload]').waitFor();assert.match(await page.locator('[data-work-team]').innerText(),/Antonia Beispiel, Gari Beispiel/);
        assert.deepEqual(await page.evaluate(()=>window.__writes.filter(w=>w.table==='office_project_members').map(w=>[w.op,w.value])),[['insert',{project_id:P,user_id:me,added_by:me}]]);
      }
      assert.deepEqual(errors,[]);
    }finally{await page.close()}
  });
}

// Langsames Netz und zwei Projekte (Durchsicht, 23.12.2026): Die späte Antwort des vorigen Projekts malte dessen Ordner in den Desktop des neuen,
// und wer beim Hochladen das Projekt wechselte, hatte den Rest der Dateien im falschen.
test('Work: Was spät antwortet, malt nichts ins andere Projekt; was hochlädt, bleibt bei seinem',async()=>{
  const page=await browser.newPage({viewport:{width:1400,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  const me='11111111-1111-4111-8111-111111111111',A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  await page.addInitScript(([me,A,B])=>{
    const je=f=>[A,B].map((id,i)=>f(id,'AB'[i],i));window.__fakeGenau=['isabella_projects','minds_work_folders','minds_work_files','minds_work_buckets','isabella_tasks','office_project_members'];
    window.__fakeRows={isabella_projects:je((id,n,i)=>({id,client_key:id,name:'Haus '+n,number:'10'+i,archived:false})),office_projects:je((id,n,i)=>({id,number:'10'+i,name:'Haus '+n,status:'aktiv',projektleiter_id:me})),
      office_project_members:je((id,n)=>({id:'m'+n,project_id:id,user_id:me})),minds_work_folders:je((id,n)=>({id:'f'+n,project_id:id,parent_id:null,name:'Ordner '+n,sort_order:1})),minds_work_files:[],
      minds_work_buckets:je((id,n)=>({id:'b'+n,project_id:id,name:'Bucket '+n,archived:false,sort_order:1})),isabella_tasks:[],minds_work_task_assignees:[]};
  },[me,A,B]);
  try{
    await page.goto(`http://localhost:${server.address().port}/app/#section=work&project=${B}`);await page.waitForFunction(()=>window.MINDS_WORK?.open);await page.waitForTimeout(1200);
    for(const [v,t,wort] of [['desktop','minds_work_folders','Ordner'],['planner','minds_work_buckets','Bucket']]){
      await page.evaluate(([t,A])=>{window.__fakeWarte=(x,eqs)=>x===t&&eqs.some(([c,w])=>c==='project_id'&&w===A)?1500:0},[t,A]);
      await page.evaluate(([A,v])=>window.MINDS_WORK.open(A,v),[A,v]);await page.waitForTimeout(600);await page.evaluate(([B,v])=>window.MINDS_WORK.open(B,v),[B,v]);await page.locator('#workBody',{hasText:wort+' B'}).waitFor();
      await page.waitForTimeout(1800);const text=await page.locator('#workBody').innerText();assert.ok(text.includes(wort+' B')&&!text.includes(wort+' A'),v+': '+text.replace(/\n+/g,' | ').slice(0,300));
    }
    await page.evaluate(()=>{window.__fakeWarte=x=>x==='storage'?1500:0});await page.evaluate(B=>window.MINDS_WORK.open(B,'desktop'),B);await page.locator('[data-work-folder="fB"]').waitFor();
    await page.locator('#workFileInput').setInputFiles(['1','2','3'].map(n=>({name:'Plan '+n+'.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4')})));await page.waitForTimeout(500);
    await page.evaluate(A=>window.MINDS_WORK.open(A,'desktop'),A);await page.locator('#workStatus',{hasText:'3 Dateien auf dem Desktop gespeichert: Haus B.'}).waitFor();
    assert.deepEqual(await page.evaluate(()=>window.__writes.filter(w=>w.table==='minds_work_files').map(w=>[w.value.name,w.value.project_id,w.value.folder_id])),['1','2','3'].map(n=>['Plan '+n+'.pdf',B,null]));
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

// Ein ganzer Ordner in den Desktop gezogen (23.12.2026): galt als eine Datei und scheiterte. Hier zieht der Browser wirklich.
test('Work: Ein Ordner in den Desktop gezogen bringt seine Unterordner mit; noch einmal gezogen kommt nur, was fehlt',{skip:process.env.SAFARI&&'braucht die Entwicklerwerkzeuge von Chromium'},async()=>{
  const os=await import('node:os'),W=fs.mkdtempSync(path.join(os.tmpdir(),'ablage-')),lege=(p,b)=>{fs.mkdirSync(path.dirname(path.join(W,p)),{recursive:true});fs.writeFileSync(path.join(W,p),b)};
  lege('Bestand/Fotos/a.txt','1');lege('Bestand/Fotos/b.txt','22');lege('Bestand/Bericht.txt','333');lege('Bestand/.DS_Store','x');lege('lose.txt','4444');
  const page=await browser.newPage({viewport:{width:1400,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  const me='11111111-1111-4111-8111-111111111111',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  await page.addInitScript(([me,P])=>{window.__fakeGenau=['minds_work_files','minds_work_folders'];window.__fakeLive=['minds_work_files','minds_work_folders'];window.__fakeRows={office_project_members:[{id:'m1',project_id:P,user_id:me}],minds_work_files:[],minds_work_folders:[{id:'bestand',project_id:P,parent_id:null,name:'Bestand',sort_order:0}]}},[me,P]);
  try{
    await page.goto(`http://localhost:${server.address().port}/app/#section=work&project=${P}`);await page.waitForFunction(()=>window.MINDS_WORK?.open);await page.waitForTimeout(1200);await page.evaluate(()=>window.MINDS_WORK.open(null,'desktop'));await page.locator('[data-work-folder="bestand"]').waitFor();
    const c=await page.context().newCDPSession(page),zieh=async text=>{const k=await page.locator('.work-drop-hint').boundingBox();for(const type of ['dragEnter','dragOver','drop'])await c.send('Input.dispatchDragEvent',{type,x:k.x+k.width/2,y:k.y+k.height/2,data:{items:[],files:[path.join(W,'Bestand'),path.join(W,'lose.txt')],dragOperationsMask:1}});await page.locator('#workStatus',{hasText:text}).waitFor()};
    await zieh('4 Dateien auf dem Desktop gespeichert.');const da=()=>page.evaluate(()=>{const o=window.__fakeDb.minds_work_folders,weg=id=>{const x=o.find(q=>q.id===id);return x?weg(x.parent_id)+x.name+'/':''};return window.__fakeDb.minds_work_files.map(f=>weg(f.folder_id)+f.name).sort()});
    assert.deepEqual(await da(),['Bestand/Bericht.txt','Bestand/Fotos/a.txt','Bestand/Fotos/b.txt','lose.txt']);assert.equal(await page.evaluate(()=>window.__fakeDb.minds_work_folders.length),2,'«Bestand» gab es schon');
    lege('Bestand/Fotos/c.txt','55555');await zieh('1 Datei auf dem Desktop gespeichert. 4 Dateien waren schon da.');assert.equal((await da()).length,5);assert.deepEqual(errors,[]);
  }finally{await page.close();fs.rmSync(W,{recursive:true,force:true})}
});

// Dateien lesen (23.12.2026): Auf jeder Datei steht, ob das Office ihren Text kennt; was es noch nicht kennt, liest ein Klick sofort.
test('Work: «Gelesen», «Wird noch gelesen» oder warum nicht; «Lesen» nur, wo es etwas zu lesen gibt',async()=>{
  const page=await browser.newPage({viewport:{width:1400,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  const me='11111111-1111-4111-8111-111111111111',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  await page.addInitScript(([me,P])=>{const datei=(id,name,index_status)=>({id,project_id:P,user_id:me,folder_id:null,name,size_bytes:4000,mime_type:'application/pdf',source_kind:'document',index_status,storage_path:me+'/'+P+'/root/'+id,created_at:'2026-12-22T08:00:00Z',metadata:{}});
    window.__fakeGenau=['minds_work_files'];window.__fakeRows={office_project_members:[{id:'m1',project_id:P,user_id:me}],minds_work_folders:[],office_datei_lesungen:[{file_id:'d3',versuche:99,fehler:'Mit Kennwort geschützt'},{file_id:'d2',versuche:1,fehler:null}],
      minds_work_files:[datei('d1','Grundriss.pdf','indexed'),datei('d2','Jour fixe.txt','stored'),datei('d3','Vertrag.pdf','waiting_parser'),datei('d4','Flug.mp4','waiting_parser')]};
    window.__fakeDatei=p=>p.endsWith('/d2')?new Blob(['Die Fassade wird aus Holz.']):null;window.__fakeRpc={office_datei_lesen_beginnen:async()=>({data:1,error:null}),office_datei_lesen_ablegen:async()=>({data:{status:'completed'},error:null})}},[me,P]);
  try{
    await page.goto(`http://localhost:${server.address().port}/app/#section=work&project=${P}`);await page.waitForFunction(()=>window.MINDS_WORK?.open);await page.waitForTimeout(1200);await page.evaluate(()=>window.MINDS_WORK.open(null,'desktop'));await page.locator('[data-work-file="d4"]').waitFor();
    const stand=()=>page.evaluate(()=>[...document.querySelectorAll('[data-work-file]')].map(b=>[b.dataset.workFile,b.querySelector('[data-gelesen]').textContent]));
    assert.deepEqual(await stand(),[['d1','Gelesen'],['d2','Wird noch gelesen'],['d3','Mit Kennwort geschützt'],['d4','Film, wird nicht gelesen']]);
    assert.deepEqual(await page.locator('.office-desktop-actions button',{hasText:/^Lesen$/}).evaluateAll(l=>l.map(b=>b.getAttribute('aria-label'))),['Lesen · Jour fixe.txt','Lesen · Vertrag.pdf']);
    if(process.env.FOTOS)await page.screenshot({path:path.join(process.env.FOTOS,'desktop-gelesen.png')});
    await page.locator('[aria-label="Lesen · Jour fixe.txt"]').click({force:true});await page.locator('#workStatus',{hasText:'Gelesen: Jour fixe.txt'}).waitFor();assert.deepEqual((await stand())[1],['d2','Gelesen']);
    const a=await page.evaluate(()=>window.__rpcArgs.filter(x=>/^office_datei_lesen/.test(x.name)));assert.deepEqual(a.map(x=>x.name),['office_datei_lesen_beginnen','office_datei_lesen_ablegen']);assert.equal(a[0].args.p_nochmal,true);assert.equal(a[1].args.p.segmente[0].content,'Die Fassade wird aus Holz.');
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

// Löschen im Desktop: zuerst der Eintrag, dann die Datei (Durchsicht, 23.12.2026). Vorher war die Datei schon weg, wenn die Datenbank Nein
// sagte, und Pages zeigte einen Plan, der sich nicht mehr öffnen ließ; bei «Duplikate» traf es alle auf einmal.
test('Work: Was Pages zeigt, bleibt beim Löschen ganz; Kopien an ihrem Ort sind keine Duplikate',async()=>{
  const page=await browser.newPage({viewport:{width:1400,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await fensterJa(page);
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  const me='11111111-1111-4111-8111-111111111111',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  await page.addInitScript(([me,P])=>{const datei=(id,name,metadata,tag)=>({id,project_id:P,user_id:me,folder_id:null,name,size_bytes:4000,mime_type:'application/pdf',source_kind:'document',index_status:'stored',storage_path:me+'/'+P+'/root/'+id+'.pdf',created_at:'2026-12-'+tag+'T08:00:00Z',metadata});
    window.__fakeGenau=['minds_work_files'];window.__fakeLive=['minds_work_files'];window.__fakeRows={office_project_members:[{id:'m1',project_id:P,user_id:me}],minds_work_folders:[],
      minds_work_files:[datei('d1','Grundriss EG.pdf',{},'01'),datei('d2','Grundriss EG.pdf',{},'02'),datei('d3','Grundriss EG.pdf',{pages:true},'03'),datei('d4','Grundriss EG.pdf',{eingang:'x'},'04'),datei('d5','Grundriss EG (1).pdf',{},'05'),datei('d6','Schnitt.pdf',{ausgabe:'y'},'06')]};
    // Pages zeigt auch d2, ohne dass die Datei es weiß
    window.__fakeFehler=(t,op,ids)=>t==='minds_work_files'&&op==='delete'&&ids.some(x=>['d2','d3'].includes(x))?{code:'23001',message:'update or delete on table "minds_work_files" violates RESTRICT setting of foreign key constraint "office_pages_medien_datei_id_fkey" on table "office_pages_medien"'}:null},[me,P]);
  const weg=()=>page.evaluate(()=>(window.__entfernt||[]).map(p=>p.split('/').pop())),status=()=>page.locator('#workStatus').innerText(),loesche=async id=>{await page.locator('.office-desktop-item',{has:page.locator('[data-work-file="'+id+'"]')}).locator('button.is-danger').click()};
  try{
    await page.goto(`http://localhost:${server.address().port}/app/#section=work&project=${P}`);await page.waitForFunction(()=>window.MINDS_WORK?.open);await page.waitForTimeout(1200);await page.evaluate(()=>window.MINDS_WORK.open(null,'desktop'));await page.locator('[data-work-file="d6"]').waitFor();
    await loesche('d3');await page.waitForFunction(()=>/Nicht gelöscht: Sie steht in Pages/.test(document.querySelector('#workStatus').textContent));assert.deepEqual(await weg(),[],'die Datei selbst ist unberührt');
    await loesche('d6');await page.waitForFunction(()=>/Datei gelöscht/.test(document.querySelector('#workStatus').textContent));assert.deepEqual(await weg(),['d6.pdf']);assert.match((await fragen(page)).at(-1),/^«Schnitt\.pdf» löschen\?\s+Die Datei gehört zu einer Ausgabe, die vorbereitet wird\. Dort fehlt sie dann\./);
    // Duplikate: d1 bleibt als älteste, d2 und d5 sind Kopien; Pages (d3) und der Eingang (d4) zählen nicht
    const k=page.locator('[data-work-dupes]');await page.waitForFunction(()=>/Duplikate · 2/.test(document.querySelector('[data-work-dupes]').textContent));await k.click();await page.locator('[data-dupe]').first().waitFor();assert.deepEqual(await page.locator('[data-dupe]').evaluateAll(l=>l.map(e=>e.dataset.dupe)),['d2','d5']);
    await page.locator('[data-dupes-delete]').click();await page.locator('[data-dupes-delete]').click();await page.waitForFunction(()=>/1 Duplikat gelöscht\. Es bleibt: «Grundriss EG\.pdf»\. Sie steht in Pages/.test(document.querySelector('#workStatus').textContent));
    assert.deepEqual(await weg(),['d6.pdf','d5.pdf'],'was die Datenbank hält, bleibt auch als Datei');assert.deepEqual(errors,[]);
  }catch(e){console.log('Status:',await status().catch(()=>''));throw e}finally{await page.close()}
});

// Anfragen (29.11.2026): was eine Kollegin über ihren Assistenten von dieser Person will, steht unter «Braucht Sie», mit
// Absender, Projekt und Text; beantwortet wird direkt auf der Karte, mit der Sitzung der Person. Seit 07.12.2026 (Gari:
// «Has la C») ist «Braucht Sie» am Desktop ein Panel im Schreibtisch, und Heute führt dorthin; am Telefon bleibt Heute.
for(const [art,viewport,kasten] of [['Schreibtisch am Desktop',{width:1400,height:1000},'.desk-panel--braucht'],
  ['Heute am Telefon',{width:390,height:844},'#ahoraInbox']]){
  test(`Braucht Sie (${art}): eine Anfrage einer Kollegin, direkt beantwortet`,async()=>{
    const page=await browser.newPage({viewport});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
    await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
    const me='11111111-1111-4111-8111-111111111111',kollegin='22222222-2222-4222-8222-222222222222';
    await page.addInitScript(([me,kollegin])=>{window.__fakeRows={
      office_members:[{user_id:me,email:'gari@fixture.invalid',display_name:'Gari Beispiel',role:'admin',is_active:true,must_change_password:false},
        {user_id:kollegin,email:'k@fixture.invalid',display_name:'Antonia Beispiel',role:'member',is_active:true,must_change_password:false}],
      office_anfragen:[{id:'33333333-3333-4333-8333-333333333333',von:kollegin,an:me,project_id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',titel:'Fensterliste prüfen',
        text:'Kannst du bis Freitag die Fensterliste gegen den Grundriss prüfen?',bis:'2026-12-04',status:'offen',gelesen_am:null,created_at:'2026-11-29T09:00:00Z'}]}},[me,kollegin]);
    await page.goto(`http://localhost:${server.address().port}/app/`);
    try{
      await page.evaluate(()=>window.ISABELLA_APP?.show?.('feed'));
      const karte=page.locator(kasten+' .ahora-anfrage');
      await karte.waitFor({timeout:10000});
      if(viewport.width>=950){
        assert.equal(await page.evaluate(()=>document.body.dataset.section),'assistant','Heute führt am Desktop in den Schreibtisch');
        await page.locator('.desk-panel--braucht .desk-panel-title',{hasText:'Braucht Sie · 1'}).waitFor();
        assert.equal(await page.locator('#desktopLenses [data-nav="feed"]').isVisible(),false,'kein eigener Eintrag Heute am Desktop');
      }else{
        assert.equal(await page.evaluate(()=>document.body.dataset.section),'feed');
        assert.match(await page.locator('#ahoraInbox .ahora-count').innerText(),/1 Anfrage/);
      }
      const text=await karte.innerText();
      assert.match(text,/Anfrage von Antonia Beispiel · bis/i);
      assert.match(text,/Fensterliste prüfen/);assert.match(text,/101 Beispielhaus/);assert.match(text,/gegen den Grundriss prüfen/);
      await karte.locator('textarea').fill('Ist geprüft, zwei Maße angepasst.');
      await karte.locator('[data-ahora-anfrage-status="beantwortet"]').click();
      await page.waitForFunction(()=>(window.__writes||[]).some(w=>w.table==='office_anfragen'&&w.op==='update'));
      const w=await page.evaluate(()=>window.__writes.filter(w=>w.table==='office_anfragen'));
      assert.deepEqual(w.map(x=>[x.op,x.value]),[['update',{status:'beantwortet',antwort:'Ist geprüft, zwei Maße angepasst.'}]]);
      await page.locator(kasten+' .ahora-meldung',{hasText:'Antwort gesendet an Antonia.'}).waitFor();
      assert.deepEqual(errors,[]);
    }finally{await page.close()}
  });
}


// Für die Entscheidungsliste (07.12.2026, Gari: «y en «Braucht Sie» de la Projektleitung»): was die KI aus dem
// Projektwissen in der Entscheidungsliste vorschlägt, steht unter «Braucht Sie», mit Frage und Fundstelle; «Verwerfen»
// schreibt nur den Status, «In der Liste ansehen» führt nach Work in die Listen des Projekts.
test('Braucht Sie: ein Vorschlag für die Entscheidungsliste aus dem Projektwissen',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.addInitScript(()=>{window.__fakeRows={
    office_projektdokument_vorschlaege:[{id:'44444444-4444-4444-8444-444444444444',created_at:'2026-12-07T21:00:00Z',
      daten:{herkunft:'Projektwissen',thema:'Bodenbelag Bad',frage:'Welcher Belag im Bad: Feinsteinzeug oder Terrazzo?',status:'vorbereitet'},
      fundstelle:'Projektwissen · Seite „Bäder“',begruendung:'Laut Protokoll ist Terrazzo gewünscht; bitte in der Liste eintragen.',
      office_projektdokumente:{project_id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',art:'entscheidungsliste'}}]}});
  await page.goto(`http://localhost:${server.address().port}/app/`);
  try{
    await page.evaluate(()=>window.ISABELLA_APP?.show?.('feed'));
    const karte=page.locator('#ahoraInbox .ahora-listenvorschlag');
    await karte.waitFor({timeout:10000});
    const text=await karte.innerText();
    assert.match(text,/Für die Entscheidungsliste · Mo 07\.12\. · Beispielhaus/i);
    assert.match(text,/Bodenbelag Bad/);assert.match(text,/Feinsteinzeug oder Terrazzo\?/);
    assert.match(text,/Fundstelle: Projektwissen · Seite „Bäder“/);assert.match(text,/Terrazzo gewünscht/);
    assert.match(await page.locator('#ahoraInbox .ahora-count').innerText(),/1 Entscheidung/);
    await karte.locator('[data-ahora-listenvorschlag-verwerfen]').click();
    await page.waitForFunction(()=>(window.__writes||[]).some(w=>w.table==='office_projektdokument_vorschlaege'));
    const w=await page.evaluate(()=>window.__writes.filter(w=>w.table==='office_projektdokument_vorschlaege'));
    assert.deepEqual(w.map(x=>[x.op,x.value]),[['update',{status:'verworfen'}]]);
    await page.locator('#ahoraInbox .ahora-meldung',{hasText:'Vorschlag verworfen.'}).waitFor();
    // Ansehen: Work mit den Listen des Projekts.
    await page.evaluate(()=>window.MINDS_AHORA.inbox&&window.ISABELLA_APP.show('feed'));
    const knopf=page.locator('#ahoraInbox [data-ahora-listenvorschlag-oeffnen]');
    await knopf.waitFor({timeout:10000});
    await knopf.click();
    await page.waitForFunction(()=>document.body.dataset.section==='work');
    assert.equal(await page.evaluate(()=>localStorage.getItem('minds-work-view')),'listen');
    assert.equal(await page.evaluate(()=>localStorage.getItem('minds-work-project')),'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});


// Kosten (07.12.2026, Gari: «Página «Kosten» en vez de «KI-Nutzung»»): feste Posten und OpenAI je Monat, Summe oben;
// «Ändern» und «Posten hinzufügen» schreiben mit der Sitzung (die Datenbank prüft die Administration).
test('Kosten: feste Posten, OpenAI und Summe; ändern und hinzufügen',async()=>{
  const page=await browser.newPage({viewport:{width:1400,height:1000}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.addInitScript(()=>{
    window.__fakeRows={office_kosten_posten:[
      {id:'55555555-5555-4555-8555-555555555551',anbieter:'Supabase',bezeichnung:'Plan Pro',betrag:25,waehrung:'USD',rhythmus:'monat',naechste_zahlung:null,notiz:'',reihenfolge:10,aktiv:true},
      {id:'55555555-5555-4555-8555-555555555552',anbieter:'Apple',bezeichnung:'Apple Developer Program',betrag:98.99,waehrung:'EUR',rhythmus:'jahr',naechste_zahlung:'2027-10-26',notiz:'Verlängerung jährlich.',reihenfolge:30,aktiv:true}]};
    window.__fakeRpc={office_ki_nutzung:()=>({data:{heute:'2026-12-07',stand:'2026-12-07T11:00:00Z',monat_beginn:'2026-12-01',zeilen:[],projekte:[]},error:null})};
  });
  await page.goto(`http://localhost:${server.address().port}/app/#section=kinutzung`);
  try{
    const host=page.locator('#officeKiNutzung');
    await host.locator('h1',{hasText:'Kosten'}).waitFor({timeout:10000});
    const text=await host.innerText();
    assert.match(text,/Diesen Monat · Hochrechnung/i);
    assert.match(text,/≈ 25,00\s\$ \+ 8,25\s€/);
    assert.match(text,/98,99\s€/);
    assert.match(text,/Apple · Apple Developer Program/);
    assert.match(text,/26\.10\.2027/);
    assert.match(text,/OpenAI im Detail/);
    assert.match(await page.locator('#drawer a[data-office-verwaltung="kinutzung"]').innerText().catch(()=>'Kosten'),/Kosten/);
    // Ändern: die Zeile öffnet ihr Formular, Speichern schreibt den Posten.
    await host.locator('[data-kosten-aendern="55555555-5555-4555-8555-555555555551"]').click();
    const form=host.locator('form[data-kosten-form="55555555-5555-4555-8555-555555555551"]');
    await form.waitFor({state:'visible'});
    await form.locator('input[name="betrag"]').fill('30');
    await form.locator('button[type="submit"]').click();
    await page.waitForFunction(()=>(window.__writes||[]).some(w=>w.table==='office_kosten_posten'&&w.op==='update'));
    const u=await page.evaluate(()=>window.__writes.filter(w=>w.table==='office_kosten_posten'));
    assert.deepEqual(u.map(x=>[x.op,x.value]),[['update',{anbieter:'Supabase',bezeichnung:'Plan Pro',betrag:30,waehrung:'USD',rhythmus:'monat',naechste_zahlung:null,notiz:''}]]);
    // Hinzufügen: ein jährlicher Posten.
    await host.locator('h1',{hasText:'Kosten'}).waitFor();
    await host.locator('.kosten-neu summary').click();
    const neu=host.locator('form[data-kosten-form="neu"]');
    await neu.locator('input[name="anbieter"]').fill('Domain');
    await neu.locator('input[name="betrag"]').fill('12.5');
    await neu.locator('select[name="rhythmus"]').selectOption('jahr');
    await neu.locator('select[name="waehrung"]').selectOption('EUR');
    await neu.locator('button[type="submit"]').click();
    await page.waitForFunction(()=>(window.__writes||[]).some(w=>w.table==='office_kosten_posten'&&w.op==='insert'));
    const i=await page.evaluate(()=>window.__writes.filter(w=>w.table==='office_kosten_posten'&&w.op==='insert'));
    assert.deepEqual(i.map(x=>x.value),[{anbieter:'Domain',bezeichnung:'',betrag:12.5,waehrung:'EUR',rhythmus:'jahr',naechste_zahlung:null,notiz:''}]);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});


// Schreibtisch statt Heute am Desktop (07.12.2026, Gari: «Has la C»): ohne offene Punkte ist «Braucht Sie» nur ein Satz;
// das Panel «Heute» nennt Überfälliges, und der Hinweis führt zu Kalender «Aufgaben».
// Nächste Frist im Panel «Heute» (08.12.2026, Gari: «Hazlo como lo propones»): die nächste Frist der eigenen Projekte
// (Meilensteine der Terminpläne), mit Projekt und «in N Tagen»; ein Klick öffnet das Projekt in Work.
test('Schreibtisch: «Nächste Frist» im Panel «Heute», ein Klick öffnet das Projekt',async()=>{
  const ctx=await browser.newContext({viewport:{width:1400,height:1000}});
  await ctx.clock.install({time:new Date('2026-12-09T09:00:00')});
  const page=await ctx.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  const me='11111111-1111-4111-8111-111111111111',P='77777777-7777-4777-8777-777777777777';
  await page.addInitScript(([me,P])=>{window.__fakeRows={
    office_members:[{user_id:me,email:'gari@fixture.invalid',display_name:'Gari Beispiel',role:'admin',is_active:true,must_change_password:false}],
    office_project_members:[{project_id:P,user_id:me}],
    office_terminplan_instances:[{id:'i1',project_id:P,project_name:'Testhaus',is_archived:false,office_projects:{name:'Testhaus',status:'aktiv'},
      state:{tasks:[{id:'m0',type:'milestone',name:'Vorbei',start:'2026-12-01'},{id:'m1',type:'milestone',name:'Freigabe Entwurf',start:'2026-12-15'},
        {id:'m2',type:'milestone',name:'Später',start:'2027-01-20'}]}}]}},[me,P]);
  await page.goto(`http://localhost:${server.address().port}/app/#section=feed`);
  try{
    const frist=page.locator('[data-desk-frist]');
    await frist.waitFor({timeout:15000});
    const text=await frist.innerText();
    assert.match(text,/Nächste Frist/i);assert.match(text,/Freigabe Entwurf/);assert.match(text,/Testhaus · .*15\.12\. · in 6 Tagen/);
    assert.doesNotMatch(text,/Vorbei|Später/);
    assert.equal(await frist.getAttribute('data-desk-frist'),P);
    await frist.click();
    await page.waitForFunction(()=>document.body.dataset.section==='work');
    assert.deepEqual(errors,[]);
  }finally{await ctx.close()}
});

test('Schreibtisch: «Braucht Sie» leer nur ein Satz, «überfällig» führt zu Kalender «Aufgaben»',async()=>{
  const ctx=await browser.newContext({viewport:{width:1400,height:1000}});
  await ctx.clock.install({time:new Date('2026-12-09T09:00:00')});
  const page=await ctx.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  const me='11111111-1111-4111-8111-111111111111',jetzt='2026-12-09T08:00:00Z';
  await page.addInitScript(([me,jetzt])=>{window.__fakeRows={
    office_members:[{user_id:me,email:'gari@fixture.invalid',display_name:'Gari Beispiel',role:'admin',is_active:true,must_change_password:false}],
    isabella_tasks:[{id:'id-alt',client_key:'k-alt',user_id:me,title:'Rückfrage Statik',due_date:'2026-12-04',start_date:null,completed_at:null,archived_at:null,
      project_id:null,metadata:{},updated_at:jetzt,created_at:jetzt}]}},[me,jetzt]);
  await page.goto(`http://localhost:${server.address().port}/app/#section=feed`);
  try{
    await page.waitForFunction(()=>window.ISABELLA_APP?.getState?.().tasks.some(t=>t.id==='k-alt'),null,{timeout:15000});
    await page.locator('.desk-panel--braucht.is-leer .ahora-leer',{hasText:'Nichts wartet auf Sie.'}).waitFor({timeout:10000});
    assert.equal(await page.evaluate(()=>document.body.dataset.section),'assistant','#section=feed öffnet am Desktop den Schreibtisch');
    assert.equal(await page.locator('.desk-panel--braucht .desk-panel-title').innerText(),'Braucht Sie');
    const hinweis=page.locator('[data-desk-ueberfaellig]');
    await hinweis.waitFor();
    assert.equal(await hinweis.innerText(),'1 überfällig');
    await hinweis.click();
    await page.waitForFunction(()=>document.body.dataset.section==='calendar');
    assert.equal(await page.evaluate(()=>window.ISABELLA_APP.getState().view),'aufgaben');
    assert.deepEqual(errors,[]);
  }finally{await ctx.close()}
});
