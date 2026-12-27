// Chromium · Werkzeuge mit Seitenleiste (01.12.2026, Gari: «cuando entro a los tools (a la que sea) desaparece la barra
// lateral, estaría bien que siempre esté»). Eine Werkzeugseite öffnet in der App im Rahmen «tba-werkzeug»: die Seitenleiste
// bleibt, «Tools» ist markiert, die Seite zeigt sich wie allein (kein Reiter von Work). «‹ Werkzeuge», Zurück, Neuladen und
// die Seitenleiste führen, wohin sie sollen; die App und die Anmeldung laden nie im Rahmen. Am Handy bleibt die untere Leiste.
// Supabase ist die Attrappe der Tests – kein Netz, keine Produktion.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../../',import.meta.url));
const fake=fs.readFileSync(new URL('./fixtures/fake-supabase.js',import.meta.url),'utf8');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
  let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';
  const file=path.join(root,p);
  if(!file.startsWith(root)){res.writeHead(403);res.end();return}
  fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}
    res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)});
}).listen(0);
const browser=await chromium.launch({headless:true});
test.after(async()=>{await browser.close();server.close()});

const P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
async function oeffne(hash,{width=1440,height=900,touch=false}={}){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  // Jede Seite, die geladen wird, auch im Rahmen: zählt mit, ob die App irgendwo im Rahmen startet.
  const geladen=[];page.on('framenavigated',f=>{if(f!==page.mainFrame())geladen.push(f.url())});
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  // Fremde Seiten (neuer Tab) bekommen eine leere Antwort, nie das Netz.
  await page.context().route(/example\.org/,r=>r.fulfill({contentType:'text/html',body:'<p>extern</p>'}));
  await page.addInitScript(P=>{
    window.__fakeRows={office_projects:[{id:P,number:'101',name:'Beispielhaus',status:'aktiv'}],
      isabella_projects:[{id:P,client_key:P,name:'Beispielhaus',number:'101',archived:false}]};
  },P);
  await page.goto(`http://localhost:${server.address().port}/app/${hash}`);
  await page.waitForFunction(()=>document.readyState==='complete'&&!!window.TBA_OFFICE_WERKZEUG);
  return {page,errors,geladen};
}
const rahmen=page=>page.frame({name:'tba-werkzeug'});
const sichtbar=(page,sel)=>page.$eval(sel,e=>!!(e.offsetWidth||e.offsetHeight||e.getClientRects().length)).catch(()=>false);
const zustand=page=>page.evaluate(()=>({section:document.body.dataset.section,hash:location.hash,
  aktiv:document.querySelector('#werkzeugScreen')?.classList.contains('active'),
  rahmen:(()=>{try{return document.getElementById('officeWerkzeugRahmen').contentWindow.location.href}catch{return 'fremd'}})(),
  tools:document.querySelector('.lens-nav-item[data-nav="tools"]')?.classList.contains('active')}));
async function warteAufSeite(page,datei){
  await page.waitForFunction(d=>{try{const w=document.getElementById('officeWerkzeugRahmen').contentWindow;
    return w.location.pathname.endsWith('/'+d)&&w.document.readyState==='complete'}catch{return false}},datei,{timeout:30000});
}

test('Desktop: Werkzeug neben der Seitenleiste, «‹ Werkzeuge», Zurück, Neuladen, Seitenleiste',async()=>{
  const {page,errors,geladen}=await oeffne('#section=tools');
  try{
    await page.waitForSelector('#officeToolsProdukte');
    await page.click('#officeToolsProdukte');
    await warteAufSeite(page,'produktbibliothek.html');
    let z=await zustand(page);
    assert.equal(z.section,'werkzeug');
    assert.equal(z.aktiv,true);
    assert.equal(z.hash,'#section=werkzeug&seite=produktbibliothek.html');
    assert.equal(z.tools,true,'«Tools» bleibt in der Seitenleiste markiert');
    assert.equal(await sichtbar(page,'#desktopLenses'),true,'die Seitenleiste bleibt');
    // Die Seite füllt den Bereich neben der Seitenleiste.
    const mass=await page.evaluate(()=>{const f=document.getElementById('officeWerkzeugRahmen').getBoundingClientRect(),
      l=document.getElementById('desktopLenses').getBoundingClientRect();return {links:Math.round(f.left),leiste:Math.round(l.right),breite:Math.round(f.width),hoehe:Math.round(f.height)}});
    assert.ok(mass.links>=mass.leiste-1,'rechts der Seitenleiste '+JSON.stringify(mass));
    assert.ok(mass.breite>1000&&mass.hoehe>800,'füllt den Bereich '+JSON.stringify(mass));
    // Im Rahmen «tba-werkzeug» ist die Seite kein Reiter von Work: eigene Rückkehr, keine Reiter-Marke.
    const f=rahmen(page);
    assert.equal(await f.evaluate(()=>document.documentElement.classList.contains('im-reiter')),false);
    await f.waitForSelector('.pb-back');
    assert.equal(await f.$eval('.pb-back',a=>a.textContent.trim()),'‹ Werkzeuge');

    // «‹ Werkzeuge» zeigt die Liste der App, ohne die App im Rahmen zu laden.
    await f.click('.pb-back');
    await page.waitForFunction(()=>document.body.dataset.section==='tools');
    z=await zustand(page);
    assert.equal(z.hash,'#section=tools');
    assert.match(z.rahmen,/produktbibliothek\.html$/,'der Rahmen bleibt, wo er war');

    // Zurück: wieder das Werkzeug, ohne neu zu laden.
    const vorher=geladen.length;
    await page.goBack();
    await page.waitForFunction(()=>document.body.dataset.section==='werkzeug');
    assert.equal(geladen.length,vorher,'nichts neu geladen');

    // Ein anderes Werkzeug: derselbe Rahmen, ein Schritt im Verlauf.
    await page.evaluate(()=>window.ISABELLA_APP.show('tools'));
    await page.click('#officeToolsControlling');
    await warteAufSeite(page,'controlling.html');
    assert.equal((await zustand(page)).hash,'#section=werkzeug&seite=controlling.html');
    await page.goBack();
    await page.waitForFunction(()=>location.hash==='#section=tools'&&document.body.dataset.section==='tools');

    // Neuladen mit der Adresse eines Werkzeugs öffnet es wieder. Auf einer frischen Seite: Ein Zurück führt auch den Rahmen
    // zurück; folgen Adresse und Neuladen darauf in Millisekunden, lädt der Browser unter Last manchmal den Schritt davor.
    const app=page.url().replace(/#.*$/,'');await page.goto('about:blank');
    await page.goto(app+'#section=werkzeug&seite='+encodeURIComponent('controlling.html?projekt='+P));
    await warteAufSeite(page,'controlling.html');
    await page.reload();
    await page.waitForFunction(()=>!!window.TBA_OFFICE_WERKZEUG&&document.readyState==='complete');
    await warteAufSeite(page,'controlling.html');
    z=await zustand(page);
    assert.equal(z.section,'werkzeug');
    assert.match(z.rahmen,/controlling\.html\?projekt=aaaaaaaa/);

    // Über die Seitenleiste weg: die Adresse nennt den neuen Bereich (Neuladen öffnet, was man sieht).
    await page.click('.lens-nav-item[data-nav="calendar"]');
    await page.waitForFunction(()=>document.body.dataset.section==='calendar');
    assert.equal(await page.evaluate(()=>location.hash),'#section=calendar');

    // Eine fremde Adresse im Parameter öffnet nichts.
    await page.evaluate(()=>{location.hash='section=werkzeug&seite='+encodeURIComponent('//example.org/x.html')});
    await page.waitForFunction(()=>document.body.dataset.section==='tools');
    assert.equal(await page.evaluate(()=>location.hash),'#section=tools');
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Die App und die Anmeldung laden nie im Rahmen; Links aus der App öffnen im Rahmen',async()=>{
  const {page,errors,geladen}=await oeffne('#section=plans');
  try{
    // Ein Link der App auf eine Werkzeugseite (die Anleitung in der Leiste des Muster-Planners, seit 07.12.2026 ein eigenes
    // Werkzeug) öffnet im Rahmen; einer mit neuem Tab (die Anleitung zum Terminplan unter Terminpläne) bleibt ein neuer Tab.
    await page.waitForSelector('#plansScreen a[href$="terminplan-hilfe.html"]');
    assert.equal(await page.$eval('#plansScreen a[href$="terminplan-hilfe.html"]',a=>a.target),'_blank');
    assert.equal(await page.locator('#plansScreen a[href$="muster-planner.html"],#plansScreen a[href$="planner-lph3-hilfe.html"]').count(),0,
      'der Muster-Planner steht nicht mehr unter Terminpläne');
    await page.evaluate(()=>window.ISABELLA_APP.show('tools'));
    // Seit 22.12.2026: eine Karte, dahinter die Muster aller Phasen; «Muster ansehen» öffnet den Planner von Work.
    assert.equal(await page.locator('#toolsScreen .office-tools-card',{hasText:'Muster-Planner'}).count(),1);
    await page.click('#officeToolsMusterPlanner');
    await page.waitForFunction(()=>document.body.dataset.section==='planners'&&location.hash==='#section=planners');
    assert.deepEqual(await page.locator('#plannersScreen .office-project-number').allTextContents(),['LPH 1 und 2 · MUSTER','LPH 3 · MUSTER','LPH 5 · MUSTER','LPH 6 und 7 · MUSTER']);
    if(process.env.FOTOS)await page.screenshot({path:process.env.FOTOS+'/muster-planner.png'});
    await page.click('#plannersScreen a[href$="/muster-planner.html"]');
    await page.waitForFunction(()=>document.body?.dataset.section==='work'&&/Muster-Planner/.test(document.getElementById('workProjectTitle')?.textContent||''));
    await page.waitForSelector('a.work-muster-return[href$="planner-lph3-hilfe.html"]');
    assert.equal(await page.locator('a.work-muster-return',{hasText:'‹ Muster-Planner'}).count(),1);
    await page.click('a.work-muster-return[href$="planner-lph3-hilfe.html"]');
    await warteAufSeite(page,'planner-lph3-hilfe.html');
    assert.equal((await zustand(page)).hash,'#section=werkzeug&seite=planner-lph3-hilfe.html');
    // Ein Link im Rahmen auf eine andere Werkzeugseite bleibt im Rahmen; die Adresse der App folgt.
    await rahmen(page).click('a[href="./terminplan-hilfe.html"]');
    await warteAufSeite(page,'terminplan-hilfe.html');
    await page.waitForFunction(()=>location.hash==='#section=werkzeug&seite=terminplan-hilfe.html');
    // «‹ Zu den Terminplänen» führt in die App, die App lädt dafür nicht im Rahmen.
    await rahmen(page).click('a.a-back');
    await page.waitForFunction(()=>document.body.dataset.section==='plans');
    assert.equal(await page.evaluate(()=>location.hash),'#section=plans');
    assert.equal(geladen.some(u=>/\/app\/(index\.html)?(#|$)/.test(u)),false,'die App startet nie im Rahmen');

    // Springt die Seite selbst in die App (wie der Terminplan ohne Plan), übernimmt das Fenster.
    await page.evaluate(()=>window.TBA_OFFICE_WERKZEUG.oeffnen('../planner-lph3-hilfe.html'));
    await warteAufSeite(page,'planner-lph3-hilfe.html');
    await rahmen(page).evaluate(()=>{location.href='./app/#section=tools'}).catch(()=>{});
    await page.waitForFunction(()=>document.body.dataset.section==='tools');
    assert.equal(await page.evaluate(()=>location.hash),'#section=tools');
    await page.waitForFunction(()=>document.getElementById('officeWerkzeugRahmen').contentWindow.location.href==='about:blank');
    assert.equal(await page.evaluate(()=>!!document.getElementById('officeWerkzeugRahmen').contentDocument.querySelector('#desktopLenses')),false);

    // Die Anmeldung im Rahmen: das ganze Fenster geht dorthin (wie bisher ohne Sitzung).
    await page.click('#officeToolsKosten');
    await warteAufSeite(page,'kostenberechnung.html');
    const anmeldung=page.waitForRequest(r=>r.isNavigationRequest()&&r.frame()===page.mainFrame()&&new URL(r.url()).pathname==='/');
    await rahmen(page).evaluate(()=>{location.href='./'}).catch(()=>{});
    await anmeldung;
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Handy: die untere Leiste bleibt; neuer Tab und fremde Seiten bleiben, wie sie sind',async()=>{
  const {page,errors}=await oeffne('#section=tools',{width:390,height:844,touch:true});
  try{
    await page.waitForSelector('#officeToolsHersteller');
    await page.tap('#officeToolsHersteller');
    await warteAufSeite(page,'herstellerkatalog.html');
    assert.equal(await sichtbar(page,'#mainNav'),true,'die untere Leiste bleibt');
    assert.equal(await page.evaluate(()=>document.querySelector('.main-nav-item[data-nav="tools"]')?.classList.contains('active')),true);
    const mass=await page.evaluate(()=>{const f=document.getElementById('officeWerkzeugRahmen').getBoundingClientRect(),n=document.getElementById('mainNav').getBoundingClientRect();
      return {unten:Math.round(f.bottom),leiste:Math.round(n.top),breite:Math.round(f.width)}});
    assert.ok(mass.unten<=mass.leiste+1,'über der unteren Leiste '+JSON.stringify(mass));
    assert.equal(mass.breite,390);
    // Ein fremder Link ohne Ziel öffnet einen neuen Tab, nicht im Rahmen.
    const [neu]=await Promise.all([page.waitForEvent('popup'),rahmen(page).evaluate(()=>{
      const a=document.createElement('a');a.href='https://example.org/hersteller';a.textContent='x';document.body.append(a);a.click()})]);
    assert.match(neu.url(),/example\.org\/hersteller/);
    await neu.close();
    assert.match(await page.evaluate(()=>document.getElementById('officeWerkzeugRahmen').contentWindow.location.pathname),/herstellerkatalog\.html$/);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});
