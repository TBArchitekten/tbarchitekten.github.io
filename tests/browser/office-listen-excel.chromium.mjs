// Listen wie Excel (Gari, 07.12.2026): Rückgängig und Wiederholen (Knöpfe und Strg+Z), Zeilen löschen und zurückholen
// (mit Nummer), Spalten umbenennen, ausblenden und breiter ziehen, PDF mit Briefkopf und festgehaltenem Stand, Excel mit
// Kopfzeile des Büros. Synthetisches Supabase im sessionStorage, kein Netz.
import test from 'node:test';
import assert from 'node:assert/strict';
import {fensterJa} from './fixtures/fenster.mjs';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../../',import.meta.url));
const fake=fs.readFileSync(new URL('./fixtures/fake-supabase-dokumente.js',import.meta.url),'utf8');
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
const FOTOS=process.env.LISTEN_FOTOS||'';
const adresse=p=>`http://localhost:${server.address().port}/${p}`;
function entpacke(buf){
  const out={};let i=0;
  while(i<buf.length-4&&buf.readUInt32LE(i)===0x04034b50){
    const methode=buf.readUInt16LE(i+8),groesse=buf.readUInt32LE(i+18),nl=buf.readUInt16LE(i+26),el=buf.readUInt16LE(i+28);
    const name=buf.subarray(i+30,i+30+nl).toString('utf8'),start=i+30+nl+el;
    out[name]=methode===0?buf.subarray(start,start+groesse).toString('utf8'):null;i=start+groesse;
  }
  return out;
}
const zeilenVon=async(page,art)=>{
  const d=await page.evaluate(()=>window.__fake.db);
  const dok=d.office_projektdokumente.find(x=>x.art===art);
  return dok?d.office_projektdokument_zeilen.filter(z=>z.dokument_id===dok.id).sort((a,b)=>a.nr-b.nr):[];
};
const metaVon=async(page,art)=>(await page.evaluate(()=>window.__fake.db.office_projektdokumente)).find(x=>x.art===art)?.meta||{};
const gespeichert=page=>page.waitForFunction(()=>document.querySelector('[data-speicher]')?.textContent==='gespeichert');

test('Klärungsliste: Rückgängig, Löschen mit Nummer zurück, Spalten wie Excel, PDF mit Briefkopf und Stand, Excel mit Kopfzeile',async()=>{
  const ctx=await browser.newContext({viewport:{width:1440,height:1000},deviceScaleFactor:1,acceptDownloads:true});
  await ctx.clock.install({time:new Date('2026-12-07T09:00:00')});
  const page=await ctx.newPage();const fehler=[];
  page.on('pageerror',e=>fehler.push(e.message));await fensterJa(page);
  await page.addInitScript(()=>{window.__druck=[];window.print=()=>{const b=document.querySelector('.pd-druck-bereich');
    window.__druck.push({text:b?.innerText||'',html:document.documentElement.classList.contains('pd-drucken-liste')});window.dispatchEvent(new Event('afterprint'))}});
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co/,r=>r.abort());
  try{
    await page.goto(adresse('projektdokumente.html'));
    await page.locator('a.pd-wahl-projekt',{hasText:'Testhaus'}).click();
    await page.locator('h2',{hasText:'Listen'}).waitFor();
    // Codes der Karten als Link mit Bedeutung (07.12.2026).
    const code=page.locator('.pd-karte',{hasText:'Klärungsliste'}).locator('.pd-code a.lph3-code');
    assert.equal(await code.getAttribute('href'),'./planner-lph3-hilfe.html#code-KLA');
    assert.equal(await code.getAttribute('title'),'L3.KLA: Klärungsliste Koordination mit Protokollen');
    assert.equal(await code.getAttribute('target'),'_blank');
    await page.locator('.pd-karte',{hasText:'Klärungsliste'}).locator('a',{hasText:'Anlegen'}).click();
    await page.locator('h1',{hasText:'Klärungsliste Koordination'}).waitFor();
    assert.equal(await page.locator('[data-act="rueckgaengig"]').isDisabled(),true,'noch nichts zum Rückgängigmachen');
    for(const t of ['Unterzug kreuzt die Lüftungstrasse','Laibungsdämmung 60 statt 30 mm','Aussparung Steigschacht fehlt']){
      await page.locator('[data-neu]').fill(t);await page.locator('[data-neu]').press('Enter');
      await page.locator('[data-edit][data-k="verantwortlich"]').waitFor();await page.keyboard.press('Escape');
    }
    await gespeichert(page);
    assert.deepEqual((await zeilenVon(page,'klaerungsliste')).map(z=>z.nr),[1,2,3]);

    // 1 · Eine Eingabe rückgängig, wiederholen, und mit Strg+Z.
    await page.locator('tr[data-zeile] td[data-k="ort"]').first().click();
    await page.keyboard.type('1. OG, Achse C');await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');await gespeichert(page);
    assert.equal((await zeilenVon(page,'klaerungsliste'))[0].daten.ort,'1. OG, Achse C');
    await page.locator('[data-act="rueckgaengig"]').click();await gespeichert(page);
    assert.equal((await zeilenVon(page,'klaerungsliste'))[0].daten.ort??'','','Rückgängig');
    await page.locator('[data-act="wiederholen"]').click();await gespeichert(page);
    assert.equal((await zeilenVon(page,'klaerungsliste'))[0].daten.ort,'1. OG, Achse C','Wiederholen');
    await page.locator('h1').click();await page.keyboard.press('Control+z');await gespeichert(page);
    assert.equal((await zeilenVon(page,'klaerungsliste'))[0].daten.ort??'','','Strg+Z');
    await page.keyboard.press('Control+Shift+z');await gespeichert(page);
    assert.equal((await zeilenVon(page,'klaerungsliste'))[0].daten.ort,'1. OG, Achse C','Strg+Umschalt+Z');

    // 2 · Zeile 2 löschen (Auswahlleiste) und zurückholen: gleiche Nummer, gleiche Kennung.
    const zwei=(await zeilenVon(page,'klaerungsliste'))[1];
    await page.locator('input[data-act="waehle"]').nth(1).check();
    await page.locator('.pd-auswahl [data-act="auswahl-loeschen"]').click();
    await page.waitForFunction(()=>document.querySelectorAll('tr[data-zeile]').length===2);
    assert.deepEqual((await zeilenVon(page,'klaerungsliste')).map(z=>z.nr),[1,3]);
    await page.keyboard.press('Control+z');
    await page.waitForFunction(()=>document.querySelectorAll('tr[data-zeile]').length===3);
    const zurueck=(await zeilenVon(page,'klaerungsliste'))[1];
    assert.deepEqual([zurueck.nr,zurueck.id,zurueck.daten.sachverhalt],[2,zwei.id,zwei.daten.sachverhalt]);

    // 3 · Spalte «Ort» umbenennen, rückgängig, ausblenden, einblenden.
    const ort=page.locator('th[data-spalte="ort"]');
    await ort.hover();await ort.locator('[data-act="spalte-menue"]').click();
    await page.locator('#pdSpaltenMenue [data-sm="umbenennen"]').click();
    await page.locator('#pdDialog input[name="name"]').fill('Bauteil');
    await page.locator('#pdDialog button[type="submit"]').click();
    await page.locator('th[data-spalte="ort"] .pd-th-text',{hasText:'Bauteil'}).waitFor();
    assert.equal((await metaVon(page,'klaerungsliste')).spalten.ort.name,'Bauteil');
    if(FOTOS)await page.screenshot({path:FOTOS+'/listen-spalten.png'});
    await page.locator('[data-act="rueckgaengig"]').click();
    await page.waitForFunction(()=>!document.querySelector('th[data-spalte="ort"] .pd-th-text')?.textContent.includes('Bauteil'));
    assert.equal((await metaVon(page,'klaerungsliste')).spalten?.ort,undefined);
    await ort.hover();await ort.locator('[data-act="spalte-menue"]').click();
    await page.locator('#pdSpaltenMenue [data-sm="aus"]').click();
    await page.locator('th[data-spalte="ort"]').waitFor({state:'detached'});
    await page.locator('.pd-ausgeblendet [data-act="spalte-ein"][data-k="ort"]').click();
    await page.locator('th[data-spalte="ort"]').waitFor();
    // Wieder «Bauteil» für Excel und PDF.
    await page.locator('[data-act="wiederholen"]').isDisabled();
    await ort.hover();await ort.locator('[data-act="spalte-menue"]').click();
    await page.locator('#pdSpaltenMenue [data-sm="umbenennen"]').click();
    await page.locator('#pdDialog input[name="name"]').fill('Bauteil');
    await page.locator('#pdDialog button[type="submit"]').click();
    await page.locator('th[data-spalte="ort"] .pd-th-text',{hasText:'Bauteil'}).waitFor();

    // 4 · Breite ziehen am rechten Rand des Kopfs.
    const sach=page.locator('th[data-spalte="sachverhalt"]');
    const vorher=(await sach.boundingBox()).width;
    const g=await sach.locator('.pd-th-griff').boundingBox();
    await page.mouse.move(g.x+g.width/2,g.y+g.height/2);await page.mouse.down();
    await page.mouse.move(g.x+g.width/2+90,g.y+g.height/2,{steps:6});await page.mouse.up();
    await page.waitForFunction(()=>Number(window.__fake.db.office_projektdokumente.find(d=>d.art==='klaerungsliste')?.meta?.spalten?.sachverhalt?.breite)>0);
    const breite=(await metaVon(page,'klaerungsliste')).spalten.sachverhalt.breite;
    assert.ok(Math.abs(breite-(vorher+90))<=6,'neue Breite '+breite+' statt etwa '+(vorher+90));

    // 5 · PDF mit Briefkopf, als Stand festgehalten.
    await page.locator('[data-act="pdf-liste"]').click();
    await page.locator('#pdDialog input[name="bezeichnung"]').fill('Ausgabe 01');
    await page.locator('#pdDialog button[type="submit"]',{hasText:'PDF erstellen'}).click();
    await page.waitForFunction(()=>window.__druck.length===1);
    const druck=(await page.evaluate(()=>window.__druck))[0];
    assert.ok(druck.html,'nur die Liste wird gedruckt');
    assert.match(druck.text,/Titus Bernhard Architekten BDA/);
    assert.match(druck.text,/Stand 07\.12\.2026 · Ausgabe 01/);
    assert.match(druck.text,/Klärungsliste/);assert.match(druck.text,/Bauteil/);assert.match(druck.text,/1\. OG, Achse C/);
    const staende=await page.evaluate(()=>window.__fake.db.office_projektdokument_staende||[]);
    assert.equal(staende.length,1);
    assert.equal(staende[0].zeile_id,null);assert.equal(staende[0].inhalt.schema,'liste-v1');
    assert.match(staende[0].bezeichnung,/Stand 07\.12\.2026 · Ausgabe 01/);
    assert.equal(staende[0].inhalt.zeilen.length,3);
    assert.equal(await page.locator('.pd-druck-bereich').count(),0,'nach dem Drucken wieder weg');

    // 6 · Stände: der festgehaltene Stand, wieder als PDF.
    await page.locator('[data-act="staende-liste"]').click();
    await page.locator('#pdDialog [data-stand-liste]').click();
    await page.locator('#pdDialog .pd-stand-papier',{hasText:'Ausgabe 01'}).waitFor();
    if(FOTOS)await page.screenshot({path:FOTOS+'/listen-stand.png'});
    await page.locator('#pdDialog [data-dlg="pdf"]').click();
    await page.waitForFunction(()=>window.__druck.length===2);

    // 7 · Excel: Kopfzeile des Büros, umbenannte Spalte.
    const [download]=await Promise.all([page.waitForEvent('download'),page.locator('.pd-head [data-act="excel"]').click()]);
    const datei=entpacke(fs.readFileSync(await download.path()));
    const blatt=datei['xl/worksheets/sheet1.xml'];
    assert.match(blatt,/<headerFooter><oddHeader>&amp;L&amp;&quot;Arial,Fett&quot;Titus Bernhard Architekten BDA&amp;R/);
    assert.match(blatt,/Seite &amp;P von &amp;N/);
    const strings=datei['xl/sharedStrings.xml']||blatt;
    assert.match(strings,/Bauteil/);

    // 8 · Übersicht: die angelegte Liste als Zeile, ein Klick irgendwo auf die Zeile öffnet sie; der Rest bleibt Karte.
    await page.locator('a.pd-back').click();
    await page.locator('h2',{hasText:'Listen'}).waitFor();
    const zeile=page.locator('.pd-reihe',{hasText:'Klärungsliste'});
    assert.match(await zeile.innerText(),/Klärungsliste · Koordination[\s\S]*L3\.KLA[\s\S]*3 Punkte/);
    assert.equal(await page.locator('.pd-karte',{hasText:'Klärungsliste'}).count(),0,'keine Karte mehr für die angelegte Liste');
    assert.equal(await page.locator('.pd-karte',{has:page.locator('h3',{hasText:/^Entscheidungsliste$/})}).locator('a',{hasText:'Anlegen'}).count(),1);
    assert.match(await page.locator('h3.pd-gruppe-titel').first().innerText(),/^Im Projekt · 1$/);
    if(FOTOS)await page.screenshot({path:FOTOS+'/listen-uebersicht.png'});
    await zeile.locator('.pd-reihe-zahl').click();
    await page.locator('.pd-head h1',{hasText:'Klärungsliste Koordination'}).waitFor();
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
