// Chromium: das Handbuch (anleitung.html, 23.12.2026): Inhalt und Suche bis in den Text, lesen und weiterblättern, die großen Anleitungen im Buch,
// alles hintereinander zum Drucken. Kein Netz. FOTOS=<Ordner> für Bilder.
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
const browser=await chromium.launch({headless:true}),FOTOS=process.env.FOTOS;
test.after(async()=>{await browser.close();server.close()});
const LISTE=JSON.parse(fs.readFileSync(path.join(root,'anleitungen.json'),'utf8')).anleitungen;
async function auf(adresse,viewport={width:1280,height:900},{db=null}={}){
  const ctx=await browser.newContext({viewport,locale:'de-DE',timezoneId:'Europe/Berlin'}),page=await ctx.newPage(),fehler=[];
  if(db){await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8')}));await page.addInitScript(d=>{window.__db0=d},db)}page.on('pageerror',e=>fehler.push(e.message));page.on('response',r=>{if(r.status()>=400)fehler.push(r.status()+' '+r.url())});
  await page.goto('http://localhost:'+server.address().port+'/'+adresse);
  return {ctx,page,fehler,foto:(n,o={})=>FOTOS?page.screenshot({path:path.join(FOTOS,n+'.png'),...o}):null,breit:()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)};
}

test('Inhalt: acht Kapitel mit Nummern; die Suche findet Namen und Stellen im Text',async()=>{
  const {ctx,page,fehler,foto}=await auf('anleitung.html');
  try{
    await page.locator('#aListe li').first().waitFor();assert.equal(await page.locator('#aListe li').count(),LISTE.length);assert.equal(await page.locator('.a-kapitel').count(),8);
    assert.match(await page.locator('#aListe li').first().innerText(),/^1\.1\s+So arbeitet das Office/);await foto('handbuch-inhalt');
    await page.fill('#aSuche','preisspiegel');await page.locator('.a-stellen li').first().waitFor({timeout:15000});
    assert.ok((await page.locator('#aListe strong').allInnerTexts()).includes('Vergabe LPH 6 und 7'));const stellen=await page.locator('.a-stellen li a').evaluateAll(l=>l.map(a=>a.getAttribute('href')));assert.ok(stellen.length>=5);
    await foto('handbuch-suche');await page.locator('.a-stellen a',{hasText:'Preisspiegel'}).first().click();await page.locator('.a-weiter').waitFor();const marke=decodeURIComponent(new URL(page.url()).hash.slice(1));
    assert.ok(marke);const oben=await page.evaluate(m=>document.getElementById(m).getBoundingClientRect().top,marke);assert.ok(oben>=0&&oben<200,'die Seite steht gleich an der Stelle: '+oben);
    await page.goto('http://localhost:'+server.address().port+'/anleitung.html?suche=gibtesnicht');await page.locator('#aStellen',{hasText:'Im Text steht dazu nichts'}).waitFor({timeout:15000});assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Lesen: Kapitel darüber, «Weiter» zur nächsten Anleitung, auch zu den großen; Verweise bleiben im Buch',async()=>{
  const {ctx,page,fehler,foto}=await auf('anleitung.html?id=musterabgleich');
  try{
    await page.locator('.a-weiter').waitFor();assert.match(await page.locator('.kicker').first().innerText(),/KAPITEL 2 · TERMINE UND AUFGABEN/i);assert.equal(await page.locator('h1').innerText(),'Musterabgleich');await foto('handbuch-lesen',{fullPage:true});
    await page.click('.a-weiter [rel=next]');await page.waitForURL(/id=planner-lph2/);await page.locator('.a-weiter').waitFor();assert.match(await page.locator('.kicker').first().innerText(),/KAPITEL 3 · DIE LEISTUNGSPHASEN/i);assert.ok(await page.locator('.pl-karte').count()>25,'die Karten stehen da');
    assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('.pl-karte')).borderRadius),'17px','mit ihrem eigenen Aussehen');
    const nach=await page.locator('main a[href]').evaluateAll(l=>l.map(a=>a.getAttribute('href')));assert.ok(!nach.some(h=>/-hilfe\.html/.test(h)),'andere Anleitungen öffnen im Buch');assert.ok(nach.some(h=>/anleitung\.html\?id=/.test(h)));
    await page.goto('http://localhost:'+server.address().port+'/anleitung.html?id=planner-lph3#L3.GRU.1');await page.locator('.a-weiter').waitFor();const oben=await page.evaluate(()=>document.getElementById('L3.GRU.1').getBoundingClientRect().top);assert.ok(oben>=0&&oben<200,String(oben));await foto('handbuch-lph3');
    await page.click('.a-weiter [rel=prev]');await page.waitForURL(/id=planner-lph2/);await page.locator('#aZurueck',{hasText:'Inhalt'}).click();await page.locator('#aListe li').first().waitFor();
    // Was es nicht gibt, führt zum Inhalt.
    await page.goto('http://localhost:'+server.address().port+'/anleitung.html?id=gibtesnicht');await page.locator('#aListe li').first().waitFor();assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Drucken: Umschlag, Inhalt und alle Anleitungen in einem Dokument, Kapitel wählbar, kein Verweis ins Leere',{skip:process.env.SAFARI&&'ein PDF druckt nur Chromium ohne Fenster'},async()=>{
  const {ctx,page,fehler,foto}=await auf('anleitung.html?druck');
  try{
    await page.waitForFunction(()=>/etwa \d+ Seiten/.test(document.querySelector('#aDrucken')?.textContent||''),null,{timeout:30000});assert.equal(await page.locator('.a-teil').count(),LISTE.length);await foto('handbuch-druck');
    const p=await page.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return {doppelt:ids.filter((x,i)=>ids.indexOf(x)!==i).slice(0,5),tot:[...document.querySelectorAll('#aBuch a[href^="#"],#aInhalt a')].map(a=>decodeURIComponent(a.getAttribute('href').slice(1))).filter(x=>!document.getElementById(x)).slice(0,5),technik:document.querySelectorAll('#aBuch .a-technik').length}});
    assert.deepEqual(p,{doppelt:[],tot:[],technik:0});
    const zahl=async()=>Number(/etwa (\d+)/.exec(await page.locator('#aDrucken').innerText())[1]),alles=await zahl();assert.ok(alles>300);
    for(const i of await page.locator('.a-druckwahl input').all())if(await i.getAttribute('value')!=='bemusterung')await i.uncheck();
    assert.ok(await zahl()<30);assert.equal(await page.locator('.a-teil:visible').count(),LISTE.filter(x=>x.gruppe==='bemusterung').length);assert.equal(await page.locator('#aInhalt>div:visible').count(),1);
    await page.emulateMedia({media:'print'});assert.equal(await page.locator('.a-druckwahl').isVisible(),false);const pdf=await page.pdf({preferCSSPageSize:true});assert.ok(pdf.length>20000);await page.emulateMedia({media:'screen'});
    await page.locator('.a-druckwahl input[value=bemusterung]').uncheck();assert.equal(await page.locator('#aDrucken').isDisabled(),true);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Am iPhone: Inhalt, Lesen und Drucken ohne Querscrollen',async()=>{
  for(const [a,bis] of [['anleitung.html','#aListe li'],['anleitung.html?id=austausch','.a-weiter'],['anleitung.html?id=planner-lph5','.a-weiter'],['anleitung.html?druck','#aBuch .a-teil']]){
    const {ctx,page,fehler,foto,breit}=await auf(a,{width:390,height:844});
    try{await page.locator(bis).first().waitFor({timeout:30000});assert.ok(await breit()<=1,a+' '+await breit());await foto('handbuch-iphone-'+a.replace(/\W+/g,'-'));assert.deepEqual(fehler,[])}finally{await ctx.close()}
  }
});

// Der amtliche Wortlaut in Auszügen (gemeinfrei): BayBO, BauGB und die Leistungsbilder der HOAI
const RECHT=['vorschriften','vorschriften-hoai'].flatMap(n=>JSON.parse(fs.readFileSync(new URL('./fixtures/'+n+'.json',import.meta.url),'utf8')).vorschriften);
const RECHT_DB={office_vorschriften:RECHT.map(({teile,...v})=>({...v,fassungen:[],teile_anzahl:teile.length,geprueft_am:'2026-12-28T04:10:00Z'})),office_vorschrift_teile:RECHT.flatMap(v=>v.teile.map((t,i)=>({...t,vorschrift_id:v.id,reihenfolge:i,gilt_ab:null,gilt_bis:null})))};

test('Eine Fundstelle öffnet ihren Wortlaut als Blatt, bei der HOAI nur die Leistungsphase mit den gemeinten Grundleistungen; die Verbindung kommt erst mit dem Klick',async()=>{
  const {ctx,page,fehler,foto}=await auf('planner-lph3-hilfe.html',undefined,{db:RECHT_DB}),blatt=page.locator('dialog.vs-blatt');
  try{
    const l=page.locator('main a[data-vorschrift]');assert.ok(await l.count()>100,'die Karten nennen ihre Grundlage');assert.equal(await page.evaluate(()=>typeof window.MINDS_SUPABASE),'undefined');
    const k=page.locator('#L3\\.BTK\\.1 a[data-vorschrift]',{hasText:'HOAI Anlage 10 LPH 3 a) und b)'});await k.click();await blatt.locator('.vs-phase').waitFor();assert.deepEqual(await blatt.locator('.vs-phase').allInnerTexts(),['LPH 3 Entwurfsplanung (System- und Integrationsplanung)']);
    assert.deepEqual((await blatt.locator('mark').allInnerTexts()).map(x=>x.slice(0,2)),['a)','b)']);assert.match(await blatt.locator('h2').innerText(),/^Anlage 10 /);assert.match(await blatt.locator('[data-blatt-seite]').getAttribute('href'),/stelle=bund-hoai:anlage-10:lph3\.ab$/);await foto('handbuch-hoai');
    await blatt.locator('[data-blatt-ganz]').click();await page.waitForFunction(()=>document.querySelectorAll('dialog.vs-blatt .vs-phase').length===9);assert.ok(await blatt.locator('tr[data-abs=lph3].ist-gemeint').evaluate(e=>{const r=e.getBoundingClientRect();return r.top>0&&r.top<innerHeight-60}),'die Phase ist zu sehen');await page.keyboard.press('Escape');await blatt.waitFor({state:'detached'});
    // Die Bauphysik steht in einem Abschnitt der Anlage 1; ein Link auf die amtliche Seite behält seine Adresse und zeigt dasselbe Blatt.
    await page.locator('#L3\\.BTK\\.1 a[data-vorschrift]',{hasText:'Anlage 1 Nr. 1.2.2'}).first().click();await blatt.locator('h2',{hasText:'Anlage 1 '}).waitFor();assert.match(await blatt.innerText(),/Leistungsbild Bauphysik/);await blatt.locator('[data-blatt-zu]').click();await blatt.waitFor({state:'detached'});
    const amtlich=page.locator('main a[href="https://www.gesetze-im-internet.de/hoai_2013/anlage_14.html"]').first();assert.equal(await amtlich.getAttribute('data-vorschrift'),'bund-hoai:anlage-14');await amtlich.click();await blatt.locator('h2',{hasText:'Anlage 14'}).waitFor();assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
  // Im Buch dasselbe; am Telefon stehen Grundleistungen und Besondere Leistungen untereinander. Im Druck bleibt die Fundstelle Text.
  const b=await auf('anleitung.html?id=planner-lph3',{width:390,height:844},{db:RECHT_DB}),d=b.page.locator('dialog.vs-blatt');
  try{
    await b.page.locator('#aSeite a[data-vorschrift]').first().waitFor();assert.equal(await b.breit(),0);await b.page.locator('#aSeite a[data-vorschrift]',{hasText:/^HOAI Anlage 10 LPH 3 a\)$/}).first().click();await d.locator('.vs-phase').waitFor();
    const [x,y]=await d.locator('tr:not(.vs-phase) td').evaluateAll(l=>l.slice(0,2).map(e=>e.getBoundingClientRect().toJSON()));assert.ok(y.top>=x.bottom-1&&Math.abs(x.left-y.left)<1,'untereinander');assert.ok(await d.evaluate(e=>e.scrollWidth<=e.clientWidth));await b.foto('handbuch-hoai-telefon');
    await b.page.goto(b.page.url().replace(/\?.*/,'?druck'));await b.page.locator('#aDrucken:not([disabled])').waitFor({timeout:30000});assert.equal(await b.page.locator('#aBuch a[data-vorschrift]').count(),0);assert.deepEqual(b.fehler,[]);
  }finally{await b.ctx.close()}
});

test('Ohne Anmeldung zeigt das Blatt keinen Wortlaut, sondern den Weg ins Office und zur amtlichen Seite',async()=>{
  const {ctx,page,fehler}=await auf('planner-lph3-hilfe.html',undefined,{db:{office_vorschriften:[],office_vorschrift_teile:[]}}),blatt=page.locator('dialog.vs-blatt');
  try{
    await page.locator('main a[href="https://www.gesetze-bayern.de/Content/Document/BayBO-62a"]').first().click();await blatt.locator('h2',{hasText:'nach der Anmeldung'}).waitFor();assert.deepEqual(await blatt.locator('.vs-blatt-innen a').evaluateAll(l=>l.map(a=>a.getAttribute('href').replace(/^http:\/\/localhost:\d+/,''))),['/app/','https://www.gesetze-bayern.de/Content/Document/BayBO-62a']);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
