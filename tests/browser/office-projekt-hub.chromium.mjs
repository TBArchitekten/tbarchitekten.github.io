// Chromium · Pages, früher Projekt-Hub (08.12.2026, Gari, 07.12.2026: «Tienes mi OK hazlo como propones»). Die Seite für die
// Bauherrschaft: Anmeldung je Person, beim ersten Mal ein eigenes Passwort, dann nur Veröffentlichtes (Planstand,
// Termine, Dokumente, Verlauf, Kontakt), fremder Text maskiert, Dateien über kurze Links. Dazu das Werkzeug im Office
// mit nachgebauter Funktion des Hub: Zugang anlegen zeigt den Text für die Bauherrschaft. Kein Netz, keine Produktion.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../../',import.meta.url));
const fakeHub=fs.readFileSync(new URL('./fixtures/fake-supabase-hub.js',import.meta.url),'utf8');
const fakeOffice=fs.readFileSync(new URL('./fixtures/fake-supabase.js',import.meta.url),'utf8');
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
const adresse=p=>`http://localhost:${server.address().port}/${p}`;
const P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

test('Hub: anmelden, eigenes Passwort, dann der Planstand, Termine, Dokumente, Verlauf und Kontakt',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fakeHub}));
  await page.route(/supabase\.co|example\.org/,r=>r.abort());
  await page.addInitScript(()=>{
    window.__geoeffnet=[];window.open=()=>{const f={location:{},close(){}};Object.defineProperty(f.location,'href',{set:v=>window.__geoeffnet.push(v)});return f};
    window.__hubRows={
      project_members:[{project_id:'h1',user_id:'u1',entfernt_am:null}],
      projects:[{id:'h1',slug:'testhaus',project_name:'Testhaus <b>Nord</b>',landing_path:null,d5_url:'javascript:alert(1)',status:'aktiv',
        bereiche:{plaene:true,dokumente:true,termine:true,verlauf:true},contact:{office:'Büro Beispiel',phone:'+49 821 000',email:'info@example.org'}}],
      documents:[{id:'d1',project_id:'h1',category:'plaene',title:'Grundriss EG',file_path:'testhaus/plaene/s1/a-grundriss.pdf',stand_id:'s1',sort_order:0,is_published:true,document_kind:'plan',document_date:'2026-12-08'},
        {id:'d2',project_id:'h1',category:'plaene',title:'Alter Plan',file_path:'testhaus/plaene/s0/x.pdf',stand_id:'s0',sort_order:0,is_published:true,document_kind:'plan'},
        {id:'d3',project_id:'h1',category:'dokumente',title:'Protokoll <img src=x onerror=alert(1)>',file_path:'testhaus/documents/p.pdf',is_published:true,document_kind:'protokoll',document_date:'2026-11-20'},
        {id:'d4',project_id:'h1',category:'dokumente',title:'Intern',file_path:'testhaus/documents/i.pdf',is_published:false,document_kind:'sonstiges'}],
      document_stands:[{id:'s1',project_id:'h1',category:'plaene',label:'Planstand 08.12.2026',stand_date:'2026-12-08',is_current:true},{id:'s0',project_id:'h1',category:'plaene',label:'Alt',is_current:false}],
      hub_termine:[{project_id:'h1',titel:'Freigabe Entwurf',datum:'2099-03-30',hinweis:''},{project_id:'h1',titel:'Kick-off',datum:'2020-01-11',hinweis:''}],
      timeline_events:[{id:'e1',project_id:'h1',event_date:'2026-12-08',category:'planstand',title:'Planstand 08.12.2026',description:'1 Plan veröffentlicht'}]
    }});
  await page.goto(adresse('pages/alt.html'));
  try{
    // Aufgebaut wie die erste Seite von Bernried (16.12.2026): Anmeldung je Person, dann die Ansichten der Navigation.
    const form=page.locator('#loginForm');await form.waitFor();
    await page.locator('#loginEmail').fill('ana@example.org');await page.locator('#loginPassword').fill('falsch');
    await form.locator('button[type="submit"]').click();
    await page.locator('#authMessage',{hasText:'E-Mail oder Passwort stimmt nicht.'}).waitFor();
    await page.locator('#loginPassword').fill('start-passwort');await form.locator('button[type="submit"]').click();
    const pw=page.locator('#passwordForm');await pw.waitFor({state:'visible'});
    await page.locator('#newPassword').fill('mein-eigenes-pw');await page.locator('#newPassword2').fill('anderes-pw-123');await pw.locator('button[type="submit"]').click();
    await page.locator('#passwordMessage',{hasText:'nicht gleich'}).waitFor();
    await page.locator('#newPassword2').fill('mein-eigenes-pw');await pw.locator('button[type="submit"]').click();
    await page.locator('#appShell').waitFor({state:'visible'});
    assert.equal(await page.evaluate(()=>window.__hubNeuesPasswort),'mein-eigenes-pw');
    assert.equal(await page.locator('#projectName').innerText(),'Testhaus <b>Nord</b>','Name als Text, nicht als HTML');
    assert.equal(await page.locator('body.editor-mode').count(),0,'Bauherrschaft bearbeitet nicht');
    assert.equal(await page.locator('[data-view="modell"]').isVisible(),false,'ohne sicheren 3D-Link keine Ansicht');
    assert.equal(await page.locator('#modelFrame').getAttribute('src'),'about:blank','kein unsicherer Link');
    await page.locator('.site-nav [data-view="plaene"]').click();
    const plaene=await page.locator('#view-plaene').textContent();
    assert.match(plaene,/Planstand 08\.12\.2026/);assert.match(plaene,/Grundriss EG/);assert.doesNotMatch(plaene,/Alter Plan/);
    await page.locator('.site-nav [data-view="dokumente"]').click();
    const doks=await page.locator('#view-dokumente').innerText();
    assert.match(doks,/Protokoll <img src=x onerror=alert\(1\)>/);assert.doesNotMatch(doks,/Intern/,'nur Veröffentlichtes');
    await page.locator('.site-nav [data-view="terminplan"]').click();
    assert.match(await page.locator('#scheduleTermine').innerText(),/30\.03\.2099\s+Freigabe Entwurf[\s\S]*11\.01\.2020\s+Kick-off/,'Kommendes vor Vergangenem');
    await page.locator('.site-nav [data-view="timeline"]').click();
    assert.match(await page.locator('#view-timeline').innerText(),/1 Plan veröffentlicht/);
    await page.locator('.site-nav [data-view="kontakt"]').click();
    assert.match(await page.locator('#view-kontakt').innerText(),/Büro Beispiel/);
    assert.equal(await page.locator('img[src="x"]').count(),0);
    await page.locator('.site-nav [data-view="plaene"]').click();
    await page.locator('.doc-card',{hasText:'Grundriss EG'}).locator('button',{hasText:'Öffnen'}).click();
    await page.locator('#viewerModal.open').waitFor();
    assert.ok((await page.evaluate(()=>window.__hubCalls)).includes('sign:testhaus/plaene/s1/a-grundriss.pdf:3600'));
    await page.locator('#viewerClose').click();
    // Abmelden führt zurück zur Anmeldung.
    await page.locator('#logout').click();
    await page.locator('#loginForm').waitFor({state:'visible'});
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Pages: ein Zugang des Büros bearbeitet direkt auf der Seite (wie Bernried)',async()=>{
  const page=await browser.newPage({viewport:{width:1400,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fakeHub}));
  await page.route(/supabase\.co|example\.org/,r=>r.abort());
  await page.addInitScript(()=>{
    window.__hubPasswort='mein-eigenes-pw';
    window.__hubRows={
      project_members:[{project_id:'h1',user_id:'u1',role:'editor',audience:'tba',name:'Büro Beispiel',entfernt_am:null},{project_id:'h2',user_id:'u1',role:'viewer',audience:'bauherren',entfernt_am:null}],
      projects:[{id:'h1',slug:'testhaus',project_name:'Testhaus',status:'aktiv',bereiche:{plaene:true,dokumente:false,termine:true,verlauf:true},contact:{}},
        {id:'h2',slug:'zweites',project_name:'Zweites Haus',status:'aktiv',bereiche:{},contact:{}}],
      documents:[],document_stands:[],hub_termine:[],timeline_events:[]
    }});
  await page.goto(adresse('pages/alt.html?projekt=testhaus'));
  try{
    await page.locator('#loginEmail').fill('ana@example.org');await page.locator('#loginPassword').fill('mein-eigenes-pw');
    await page.locator('#loginForm button[type="submit"]').click();
    await page.locator('body.editor-mode').waitFor();
    assert.equal(await page.locator('#roleMode').innerText(),'Bearbeiten');
    assert.equal(await page.locator('[data-view="dokumente"]').isVisible(),true,'das Büro sieht alle Bereiche');
    await page.locator('.site-nav [data-view="plaene"]').click();
    assert.equal(await page.locator('#addStand-plaene').isVisible(),true);
    assert.equal(await page.locator('label.file-action',{hasText:'Pläne hochladen'}).isVisible(),true);
    // Zwei Projekte: Wahl unten rechts; im zweiten nur lesen.
    assert.equal(await page.locator('#projectSelect').isVisible(),true);
    await page.locator('#projectSelect').selectOption('h2');
    await page.waitForFunction(()=>!document.body.classList.contains('editor-mode'));
    assert.equal(await page.locator('#projectName').innerText(),'Zweites Haus');
    assert.equal(await page.locator('#roleMode').innerText(),'Lesen / Download');
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Werkzeug im Office: Status lesen, Zugang anlegen, Text für die Bauherrschaft; Termine aus dem Terminplan',async()=>{
  const page=await browser.newPage({viewport:{width:1280,height:1000}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fakeOffice}));
  const aufrufe=[];
  let status={hub:{slug:'101-beispielhaus',name:'Beispielhaus',bereiche:{plaene:true,dokumente:true,termine:true,verlauf:true},status:'aktiv'},
    zugaenge:[{user_id:'22222222-2222-4222-8222-222222222222',name:'Bea Muster',email:'bea@example.org',rolle:'bauherr',gruppe:false,entfernt_am:null,angemeldet_am:null,passwort_offen:true}],
    planstand:null,termine:[],darf_verwalten:true,seite:'https://tbarchitekten.github.io/pages/'};
  await page.route(/mmrteayudgywutghpdev\.supabase\.co\/functions\/v1\/hub-office/,async r=>{
    const body=JSON.parse(r.request().postData()||'{}');aufrufe.push({...body,auth:r.request().headers().authorization||''});
    let antwort=status;
    if(body.action==='zugang_anlegen')antwort={email:body.email,name:body.name,rolle:body.rolle,startpasswort:'abc-def-ghk-mnp',bestehendes_konto:false,seite:'https://tbarchitekten.github.io/pages/'};
    if(body.action==='termine')antwort={termine:body.termine.length};
    await r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(antwort)});
  });
  await page.route(/ynzsbemisjvfgbqcqliq|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.addInitScript(P=>{window.__fakeRows={office_projects:[{id:P,number:'101',name:'Beispielhaus',status:'aktiv'}],
    minds_work_files:[{id:'33333333-3333-4333-8333-333333333333',name:'Grundriss EG.pdf',mime_type:'application/pdf',size_bytes:2400000,created_at:'2026-12-07T10:00:00Z'},{id:'f2',name:'Modell.dwg',mime_type:'',size_bytes:1,created_at:'2026-12-07T10:00:00Z'}],
    office_terminplan_instances:[{id:'i1',phase:'LPH 3',is_archived:false,state:{tasks:[{id:'m1',type:'milestone',name:'Freigabe Entwurf',start:'2027-03-30'}]}}]}},P);
  await page.goto(adresse('projekt-hub.html?projekt='+P));
  try{
    await page.locator('h1',{hasText:'101 · Beispielhaus'}).waitFor();
    const text=await page.locator('#ph').innerText();
    assert.match(text,/Was die Bauherrschaft sieht/);assert.match(text,/Bea Muster[\s\S]*noch nicht angemeldet/);
    assert.match(text,/Grundriss EG\.pdf/);assert.doesNotMatch(text,/Modell\.dwg/,'nur PDF');
    assert.match(text,/30\.03\.2027 · LPH 3 · Freigabe Entwurf/);
    assert.equal(aufrufe[0].action,'status');assert.equal(aufrufe[0].projekt,P);assert.match(aufrufe[0].auth,/^Bearer /);
    const form=page.locator('form[data-form="zugang"]');
    await form.locator('input[name="name"]').fill('Ana Beispiel');await form.locator('input[name="email"]').fill('ana@example.org');
    await form.locator('button[type="submit"]').click();
    await page.locator('[data-zugang-text]').waitFor();
    const zugang=await page.locator('[data-zugang-text]').innerText();
    assert.match(zugang,/Guten Tag Ana Beispiel,[\s\S]*https:\/\/tbarchitekten\.github\.io\/pages\/[\s\S]*Startpasswort: abc-def-ghk-mnp/);
    assert.deepEqual(aufrufe.find(a=>a.action==='zugang_anlegen'),{action:'zugang_anlegen',projekt:P,name:'Ana Beispiel',email:'ana@example.org',rolle:'bauherr',auth:aufrufe[0].auth});
    await page.locator('form[data-form="termine"] input[name="termin"]').check();
    await page.locator('form[data-form="termine"] button[type="submit"]').click();
    await page.locator('[data-meldung]',{hasText:'1 Termin steht in Pages.'}).waitFor();
    assert.deepEqual(aufrufe.find(a=>a.action==='termine').termine,[{id:'i1:m1',titel:'LPH 3 · Freigabe Entwurf',datum:'2027-03-30'}]);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

// Vorschau (08.12.2026, Gari: «no pude entrar a ver una»): das Büro sieht die Seite mit seiner Anmeldung im Office so, wie
// die Bauherrschaft sie sieht; Daten und Dateien kommen über die Funktion, ein Hinweis oben sagt, dass es die Vorschau ist.
test('Vorschau: Seite mit der Anmeldung des Office, Hinweis oben, Terminplan unter Termine, Datei über die Funktion',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fakeOffice}));
  const aufrufe=[];
  await page.route(/mmrteayudgywutghpdev\.supabase\.co\/functions\/v1\/hub-office/,async r=>{
    const body=JSON.parse(r.request().postData()||'{}');aufrufe.push({...body,auth:r.request().headers().authorization||''});
    const antwort=body.action==='vorschau_datei'?{url:'https://files.example.org/vorschau.pdf'}:{
      projekt:{name:'Beispielhaus',d5_url:null,contact:{office:'Titus Bernhard Architekten'},bereiche:{plaene:true,dokumente:true,termine:true,verlauf:true}},bild:'',
      dokumente:[{id:'d1',category:'plaene',title:'Grundriss EG',file_path:'beispiel/plaene/s1/a-grundriss.pdf',stand_id:'s1',sort_order:0,is_published:true,document_kind:'plan',document_date:'2026-12-08'},
        {id:'d2',category:'terminplan',title:'Terminplan LPH 3',file_path:'beispiel/documents/terminplan.html',is_published:true,document_kind:'terminplan',document_date:'2026-12-01'}],
      staende:[{id:'s1',category:'plaene',label:'Planstand 08.12.2026',stand_date:'2026-12-08',is_current:true}],
      termine:[{titel:'LPH 3 · Freigabe Entwurf',datum:'2027-03-30',hinweis:''}],verlauf:[]};
    await r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(antwort)});
  });
  await page.route(/ynzsbemisjvfgbqcqliq|files\.example\.org|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.goto(adresse('pages/?vorschau='+P));
  try{
    await page.locator('.hub-vorschau').waitFor();
    const text=await page.locator('#hub').innerText();
    assert.match(text,/Vorschau · So sieht die Bauherrschaft dieses Projekt/);
    assert.match(text,/Beispielhaus[\s\S]*Pläne[\s\S]*Planstand 08\.12\.2026[\s\S]*Grundriss EG/);
    assert.match(text,/Termine[\s\S]*Freigabe Entwurf[\s\S]*Terminplan LPH 3/,'der Terminplan steht unter Termine');
    assert.doesNotMatch(text,/Dokumente/,'ohne weitere Dokumente kein Abschnitt');
    assert.equal(await page.locator('#hubKonto').isVisible(),false,'kein Abmelden in der Vorschau');
    assert.equal(aufrufe[0].action,'vorschau');assert.equal(aufrufe[0].projekt,P);assert.match(aufrufe[0].auth,/^Bearer fake$/);
    const [popup]=await Promise.all([page.waitForEvent('popup'),page.locator('[data-pfad="beispiel/plaene/s1/a-grundriss.pdf"]').click()]);
    await page.waitForFunction(()=>true);
    assert.deepEqual(aufrufe.find(a=>a.action==='vorschau_datei'),{action:'vorschau_datei',projekt:P,pfad:'beispiel/plaene/s1/a-grundriss.pdf',auth:'Bearer fake'});
    await popup.close().catch(()=>{});
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});
