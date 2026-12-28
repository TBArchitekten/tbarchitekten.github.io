// Chromium: Eine Fundstelle in einem Text des Office öffnet ihren Paragrafen als Blatt (vorschriften-verweis.js, vorschriften-blatt.js, 25.12.2026).
// Eine leere Seite mit erfundenem Text; der Wortlaut ist ein Auszug des amtlichen (tests/browser/fixtures/vorschriften.json). Kein Netz, keine Produktion.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {VORSCHRIFTEN} from '../../supabase/functions/office-vorschriften/quellen.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png'},geholt=[];
const HTML='<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/shared/minds-design-tokens.css"><body style="font:16px sans-serif;min-height:1800px"><h1>Studie</h1><div id="t"></div><script src="/__sb.js"></script><script>window.MINDS_SUPABASE=window.supabase.createClient()</script><script src="/vorschriften-verweis.js?v=19"></script><script src="/vorschriften-blatt.js?v=43"></script></body></html>';
const server=http.createServer((req,res)=>{
  const p=decodeURIComponent(req.url.split('?')[0]);geholt.push(p);if(p==='/ordner/studie.html'){res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(HTML);return}
  const file=p==='/__sb.js'?path.join(root,'tests/browser/fixtures/fake-supabase-db.js'):path.join(root,p);if(!file.startsWith(root)){res.writeHead(403);res.end();return}
  fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)});
}).listen(0);
const browser=await chromium.launch({headless:true});
test.after(async()=>{await browser.close();server.close()});
const FOTOS=process.env.FOTOS,AUSZUG=JSON.parse(fs.readFileSync(new URL('./fixtures/vorschriften.json',import.meta.url),'utf8'));
// Dazu zwei Richtlinien und die BayTB, wie sie in vorschriften-texte/ liegen
for(const id of ['bund-mrflfw','bund-mlar','by-baytb']){const q=VORSCHRIFTEN.find(v=>v.id===id),d=JSON.parse(fs.readFileSync(path.join(root,'vorschriften-texte',q.quelle),'utf8'));AUSZUG.vorschriften.push({...q,gilt_ab:d.giltAb||null,stand:d.stand,teile:d.teile})}
const DB={office_vorschriften:AUSZUG.vorschriften.map(({teile,...v})=>({...v,fassungen:[],teile_anzahl:teile.length,geprueft_am:'2026-12-28T04:10:00Z'})),office_vorschrift_teile:AUSZUG.vorschriften.flatMap(v=>v.teile.map((t,i)=>({...t,vorschrift_id:v.id,reihenfolge:i,gilt_ab:null,gilt_bis:null})))};
async function seite(text,{viewport={width:1100,height:760},fehlt=[],land=''}={}){
  const ctx=await browser.newContext({viewport,timezoneId:'Europe/Berlin'}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));await page.clock.setFixedTime(new Date('2026-12-28T09:00:00+01:00'));
  await page.addInitScript(([d,f])=>{window.__db0=d;window.__fehlt0=f;window.__tasten=[];document.addEventListener('keydown',e=>window.__tasten.push(e.key))},[DB,fehlt]);await page.goto(`http://localhost:${server.address().port}/ordner/studie.html`);
  await page.evaluate(([t,land])=>{document.getElementById('t').innerHTML=window.TBA_VORSCHRIFTEN_VERWEIS.verlinke(t,{land,wo:'/vorschriften.html?projekt=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'})},[text,land]);
  return {ctx,page,fehler,blatt:page.locator('dialog.vs-blatt'),foto:n=>FOTOS?page.screenshot({path:path.join(FOTOS,n+'.png')}):null};
}
const TEXT='<p>Der Laubengang nach Art. 34 Abs. 5 BayBO; ohne Bebauungsplan gilt § 34 BauGB. In Sachsen-Anhalt § 6 DenkmSchG LSA.</p>';

// Geladen, wie ein Leser es sieht. Nicht `decode()`: Das bricht der Browser unter Last auch bei einem heilen Bild ab («The source image cannot be decoded»).
const geladen=async i=>{i.loading='eager';for(let n=0;n<100&&!(i.complete&&i.naturalWidth);n++)await new Promise(r=>setTimeout(r,50));return i.naturalWidth};
test('Ein Klick zeigt den Absatz im Wortlaut, mit Fassung und Ankündigung; Verweise blättern im Blatt, zurück geht es auch; danach steht die Seite, wie sie war',async()=>{
  const {ctx,page,fehler,blatt,foto}=await seite(TEXT);
  try{
    assert.deepEqual(await page.locator('#t a').allInnerTexts(),['Art. 34 Abs. 5 BayBO','§ 34 BauGB']);assert.ok(!geholt.some(p=>/vorschriften-(kern|themen)\.js|vorschriften\.css/.test(p)),'Kern, Themen und Stil kommen erst mit dem Klick');
    await page.evaluate(()=>scrollTo(0,300));const wo=page.url();await page.locator('#t a').first().evaluate(a=>a.click());await blatt.locator('h2',{hasText:'Art. 34'}).waitFor();assert.equal(page.url(),wo,'die Seite bleibt stehen');
    const t=await blatt.innerText();assert.match(t,/Bayerische Bauordnung/);assert.match(t,/Fassung ab 01\.05\.2026/);assert.match(t,/Ab 01\.01\.2027 gilt dieser Artikel in neuer Fassung/);assert.deepEqual(await blatt.locator('.vs-abs').evaluateAll(l=>l.map(e=>e.dataset.abs)),['5'],'nur der gemeinte Absatz');await page.waitForTimeout(200);await foto('blatt');
    await blatt.locator('[data-blatt-ganz]').click();await blatt.locator('.vs-abs[data-abs="1"]').waitFor();assert.ok(await blatt.locator('.vs-abs.ist-gemeint[data-abs="5"]').isVisible());assert.equal(await blatt.locator('[data-blatt-ganz]').count(),0);
    assert.equal(await blatt.locator('[data-blatt-zurueck]').isVisible(),false);await blatt.locator('.vs-verweis',{hasText:'Art. 31 Abs. 1'}).first().click();await blatt.locator('h2',{hasText:'Art. 31'}).waitFor();await blatt.locator('[data-blatt-zurueck]').click();await blatt.locator('h2',{hasText:'Art. 34'}).waitFor();
    assert.match(await blatt.locator('[data-blatt-seite]').getAttribute('href'),/\/vorschriften\.html\?projekt=aaaaaaaa.*&stelle=by-baybo:34:5$/);assert.match(await blatt.locator('a',{hasText:'Amtliche Seite'}).getAttribute('href'),/gesetze-bayern\.de.*BayBO-34$/);
    await page.keyboard.press('Escape');await blatt.waitFor({state:'detached'});assert.equal(await page.evaluate(()=>scrollY),300);assert.equal(await page.evaluate(()=>window.__tasten.length),0,'was im Blatt getippt wird, gehört nicht der Seite');
    await page.locator('#t a').nth(1).click();await blatt.locator('h2',{hasText:'§ 34'}).waitFor();assert.match(await blatt.innerText(),/Baugesetzbuch/);await page.mouse.click(5,5);await blatt.waitFor({state:'detached'});assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Was das Office nicht im Wortlaut hat, sagt es mit dem amtlichen Link; ohne Verbindung lässt es sich noch einmal versuchen',async()=>{
  const a=await seite('<p>Siehe Art. 77 Abs. 2 BayBO.</p>');
  try{await a.page.locator('#t a').click();await a.blatt.locator('h2',{hasText:'Art. 77 BayBO'}).waitFor();assert.match(await a.blatt.innerText(),/hat das Office nicht im Wortlaut/);assert.match(await a.blatt.locator('.vs-blatt-innen a').getAttribute('href'),/BayBO-77$/);await a.blatt.locator('[data-blatt-zu]').click();await a.blatt.waitFor({state:'detached'});assert.deepEqual(a.fehler,[])}finally{await a.ctx.close()}
  // Eine Vorschrift, deren Kennung eine Zahl trägt, öffnet ihr Blatt wie jede andere.
  const z=await seite('<p>Für Holz gilt § 19 Abs. 1 der 1. BImSchV.</p>');
  try{await z.page.locator('#t a').click();await z.blatt.locator('h2').waitFor();assert.match(await z.blatt.innerText(),/hat das Office nicht im Wortlaut/);assert.deepEqual(z.fehler,[])}finally{await z.ctx.close()}
  const b=await seite(TEXT,{fehlt:['office_vorschrift_teile']});
  try{await b.page.locator('#t a').first().click();await b.blatt.locator('h2',{hasText:'gerade nicht erreichbar'}).waitFor();assert.ok(await b.blatt.locator('[data-blatt-nochmal]').isVisible());assert.deepEqual(b.fehler,[])}finally{await b.ctx.close()}
});

test('Am Telefon liegt das Blatt unten, füllt die Breite und rollt für sich',async()=>{
  const {ctx,page,fehler,blatt,foto}=await seite(TEXT,{viewport:{width:390,height:844}});
  try{
    await page.locator('#t a').first().click();await blatt.locator('h2',{hasText:'Art. 34'}).waitFor();await page.waitForTimeout(250);const b=await blatt.boundingBox();assert.ok(Math.abs(b.width-390)<1&&Math.abs(b.y+b.height-844)<1&&b.y>=39,JSON.stringify(b));
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await foto('blatt-telefon');await blatt.locator('[data-blatt-ganz]').click();await blatt.locator('.vs-abs[data-abs="1"]').waitFor();const i=blatt.locator('[data-blatt-innen]');assert.ok(await i.evaluate(e=>e.scrollHeight>e.clientHeight));assert.ok(await i.evaluate(e=>e.scrollTop)>0,'der gemeinte Absatz ist zu sehen');assert.ok(await blatt.locator('.vs-abs.ist-gemeint').evaluate(e=>{const r=e.getBoundingClientRect();return r.top>0&&r.top<innerHeight-80}));
    assert.ok((await blatt.locator('[data-blatt-zu]').boundingBox()).height>=44);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Eine Richtlinie im Blatt: ihre Nummer, was sie gilt, die Zeichnung; aus der Tabelle der BayTB geht es zu ihrem Anfang',async()=>{
  const {ctx,page,fehler,blatt,foto}=await seite('<p>Aufstellfläche nach Nr. 9 Feuerwehrflächen-RL, Abschottung nach Nr. 4.1.3 M-LAR; eingeführt mit Nr. A 2.2.1.8 BayTB.</p>');
  try{
    assert.deepEqual(await page.locator('#t a').allInnerTexts(),['Nr. 9 Feuerwehrflächen-RL','Nr. 4.1.3 M-LAR','Nr. A 2.2.1.8 BayTB']);await page.locator('#t a').first().click();await blatt.locator('h2',{hasText:'Aufstellflächen entlang'}).waitFor();assert.match(await blatt.locator('.vs-gilt').innerText(),/^In Bayern eingeführt mit Nr\. A 2\.2\.1\.1 BayTB/);
    assert.ok(await blatt.locator('.vs-figur img').evaluate(geladen)>300,'die Zeichnung liegt neben den Seiten des Office, nicht im Ordner der Studie');await foto('blatt-richtlinie');await blatt.locator('[data-blatt-zu]').click();await blatt.waitFor({state:'detached'});
    await page.locator('#t a').nth(1).click();await blatt.locator('h2',{hasText:'Grundlegende Anforderungen'}).waitFor();assert.deepEqual(await blatt.locator('.vs-abs').evaluateAll(l=>l.map(e=>e.dataset.abs)),['4.1.3']);assert.equal(await blatt.locator('[data-blatt-ganz]').innerText(),'Ganzer Abschnitt');await blatt.locator('[data-blatt-zu]').click();await blatt.waitFor({state:'detached'});
    // Die laufende Nummer steht in der Tabelle ihres Abschnitts; der Name der Richtlinie öffnet sie von vorn.
    await page.locator('#t a').nth(2).click();await blatt.locator('h2',{hasText:'A 2.2.1'}).waitFor();assert.match(await blatt.locator('[data-blatt-seite]').getAttribute('href'),/stelle=by-baytb:a-2-2-1$/);await blatt.locator('.vs-verweis[data-gesetz="bund-mlar"]').click();await blatt.locator('h2',{hasText:'Geltungsbereich'}).waitFor();await blatt.locator('[data-blatt-zurueck]').click();await blatt.locator('h2',{hasText:'A 2.2.1'}).waitFor();assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Was eine Seite später zeichnet, etwa die Antwort eines Assistenten, bekommt seine Links von selbst; Knöpfe, Felder und die Frage bleiben, wie sie sind',async()=>{
  const {ctx,page,fehler,blatt}=await seite('');
  try{
    await page.evaluate(()=>{const e=document.createElement('script');e.src='/vorschriften-blatt.js?zwei';e.dataset.verlinkeImmer='.antwort';document.body.append(e);return new Promise(ok=>{e.onload=()=>setTimeout(ok,0)})});
    await page.evaluate(()=>{const s=document.createElement('div');s.id='strom';s.innerHTML='<div class="frage"><p>Was sagt Art. 34 Abs. 5 BayBO?</p></div><div class="antwort"><p>Nach Art. 34 Abs. 5 BayBO und BayBO Art. 31, 34.</p><button>Art. 34 BayBO</button><textarea>Art. 34 BayBO</textarea></div>';document.body.append(s)});
    await page.locator('.antwort p a').first().waitFor();assert.deepEqual(await page.locator('#strom a').evaluateAll(l=>l.map(a=>a.textContent+' '+a.dataset.vorschrift)),['Art. 34 Abs. 5 BayBO by-baybo:34:5','BayBO Art. 31 by-baybo:31','34 by-baybo:34']);
    // Neu gezeichnet wird auch neu verlinkt, und nichts doppelt.
    await page.evaluate(()=>{document.querySelector('.antwort p').textContent='§ 34 BauGB'});await page.locator('.antwort p a',{hasText:'§ 34 BauGB'}).waitFor();assert.equal(await page.locator('.antwort p a').count(),1);
    await page.locator('.antwort p a').click();await blatt.locator('h2',{hasText:'§ 34'}).waitFor();assert.equal(await blatt.count(),1);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
