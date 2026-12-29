// Kalender-Knopf unter der Entwurfskarte (05.12.2026, Gari: «Botón sí»). Bootet das ganze Office mit einem
// synthetischen Supabase, legt einen Entwurf in den Chat, tippt «In den Kalender» und «Rückgängig» und prüft, was im
// Kalender steht. Erfundene Namen, keine echten Dienste.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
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

const SCREENSHOTS=process.env.ENTWURF_FOTOS||'';
// Eine Frist in zwölf Tagen, vom heutigen Tag aus: Ein festes Datum ist irgendwann vorbei, und Ende Dezember liegt sie im neuen Jahr.
const in12=new Date();in12.setHours(12,0,0,0);in12.setDate(in12.getDate()+12);
const FRIST={iso:in12.toLocaleDateString('sv-SE'),wort:in12.getDate()+'. '+in12.toLocaleDateString('de-DE',{month:'long'}),kurz:in12.toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'})};

test('Entwurf mit Termin: ein Tippen trägt ihn ein, «Rückgängig» nimmt ihn zurück; eine Frist wird Aufgabe',async()=>{
  const page=await browser.newPage({viewport:{width:1300,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)|open-meteo/,r=>r.abort());
  await page.goto(`http://localhost:${server.address().port}/app/#section=assistant`);
  await page.waitForTimeout(1500);
  try{
    await page.evaluate(frist=>{
      const am=new Date();am.setHours(9,0,0,0);
      window.ISABELLA_APP.setOfficeMessages([{id:'m-entwurf',role:'assistant',content:'Kurz und verbindlich, mit Uhrzeit.',created_at:am.toISOString(),
        metadata:{message_draft:{version:1,art:'email',an:null,varianten:[
          {titel:'Zusagen',betreff:'AW: BV Lindenhof – Abstimmung',text:'Hallo Tobias,\n\nFreitag um 10 Uhr passt mir gut. Den Link schicke ich dir separat.\n\nViele Grüße\nMara'},
          {titel:'Unterlagen',betreff:'AW: BV Lindenhof – Abstimmung',text:'Hallo Tobias,\n\ndie Pläne schicke ich dir bis zum '+frist+'.\n\nViele Grüße\nMara'}]}}}]);
    },FRIST.wort);
    const knopf=page.locator('[data-entwurf-termin]').first();
    await knopf.waitFor();
    assert.match(await knopf.innerText(),/^In den Kalender: Fr \d{2}\.\d{2}\., 10:00$/);
    if(SCREENSHOTS)await page.locator('.entwurf-karte').screenshot({path:SCREENSHOTS+'/entwurf-knopf.png'});
    await knopf.click();
    const termin=await page.evaluate(()=>window.ISABELLA_APP.getState().events.filter(e=>e.metadata?.source==='entwurf'));
    assert.equal(termin.length,1);
    assert.deepEqual([termin[0].title,termin[0].start,termin[0].duration,termin[0].allDay,new Date(termin[0].date+'T12:00:00').getDay()],
      ['BV Lindenhof – Abstimmung','10:00',60,false,5]);
    assert.match(termin[0].notes,/Aus dem Entwurf «Zusagen»: Freitag um 10 Uhr/);
    await page.locator('.entwurf-termin.is-eingetragen').first().waitFor();
    assert.match(await page.locator('.entwurf-termin.is-eingetragen').first().innerText(),/Im Kalender: Fr \d{2}\.\d{2}\., 10:00\s*Rückgängig/);
    if(SCREENSHOTS)await page.locator('.entwurf-karte').screenshot({path:SCREENSHOTS+'/entwurf-eingetragen.png'});
    // Neu gezeichnet (wie nach jeder neuen Nachricht) bleibt es eingetragen.
    await page.evaluate(()=>window.ISABELLA_APP.refresh());
    await page.locator('.entwurf-termin.is-eingetragen').first().waitFor();
    // Rückgängig: der Termin ist weg (mit Grabstein, damit die Synchronisierung ihn nicht zurückholt).
    await page.locator('[data-entwurf-zurueck]').first().click();
    const danach=await page.evaluate(()=>{const s=window.ISABELLA_APP.getState();return {n:s.events.filter(e=>e.metadata?.source==='entwurf').length,grab:(s.deletedEventIds||[]).length}});
    assert.deepEqual(danach,{n:0,grab:1});
    await page.locator('[data-entwurf-termin]').first().waitFor();
    // Zweite Fassung: «bis zum …» wird eine Aufgabe mit Fälligkeit.
    await page.locator('[data-entwurf-reiter="1"]').click();
    const frist=page.locator('[data-entwurf-fassung="1"] [data-entwurf-termin]');
    assert.match(await frist.innerText(),new RegExp('^Als Aufgabe: bis \\S\\S '+FRIST.kurz.replace(/\./g,'\\.')+'$'));
    await frist.click();
    const aufgabe=await page.evaluate(()=>window.ISABELLA_APP.getState().tasks.filter(t=>t.metadata?.source==='entwurf').map(t=>[t.title,t.date]));
    assert.deepEqual(aufgabe,[['Frist: BV Lindenhof – Abstimmung',FRIST.iso]]);
    // Mit der Tastatur erreichbar: Fokus liegt danach auf «Rückgängig».
    assert.equal(await page.evaluate(()=>document.activeElement?.hasAttribute('data-entwurf-zurueck')),true);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});
