// Kontaktzeiten (Gari, 06.12.2026): in «Mein Assistent» «Wann» (Tage, von–bis) und «Wie oft», sofort gespeichert
// über office_assistent_kontaktzeiten_setzen; im Chat als Karte («ab jetzt nur vormittags»), erst nach Bestätigung
// gespeichert. Synthetisches Supabase, die Datenbankfunktion antwortet wie die echte (zusammenführen, ganzes Ergebnis).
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
const SCREENSHOTS=process.env.KONTAKT_FOTOS||'';
const UID='11111111-1111-4111-8111-111111111111';

async function oeffnen(value){
  const page=await browser.newPage({viewport:{width:1300,height:1000}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>{errors.push('dialog '+d.message());void d.dismiss()});
  await page.addInitScript(([UID,value])=>{
    window.__fakeRows={isabella_preferences:[{user_id:UID,preference_key:'assistant',value,status:'confirmed'}]};
    // Wie die Datenbank: was fehlt, kommt aus dem Bisherigen oder dem Standard; null stellt den Standard her.
    const standard={tage:[1,2,3,4,5],von:'07:30',bis:'19:00',wie_oft:'normal'};
    window.__fakeRpc={office_assistent_kontaktzeiten_setzen:a=>{
      const p=a&&a.p_kontaktzeiten;
      if(p==null){window.__kz=null;return {data:{status:'standard',kontaktzeiten:standard},error:null}}
      window.__kz={...standard,...(window.__kz||{}),...p};
      return {data:{status:'ok',kontaktzeiten:window.__kz},error:null};
    }};
  },[UID,value]);
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)|open-meteo/,r=>r.abort());
  await page.goto(`http://localhost:${server.address().port}/app/#section=assistant`);
  await page.waitForTimeout(1500);
  return {page,errors};
}
const rpc=page=>page.evaluate(()=>window.__rpcArgs.filter(r=>r.name==='office_assistent_kontaktzeiten_setzen').map(r=>r.args.p_kontaktzeiten));
// Andere RPCs (Arbeitsweise, Chat) laufen nebenher; gezählt wird nur die eigene.
const gespeichert=(page,n)=>page.waitForFunction(n=>window.__rpcArgs.filter(r=>r.name==='office_assistent_kontaktzeiten_setzen').length===n,n);

test('Mein Assistent: Wann und Wie oft, sofort gespeichert; Standard stellt zurück',async()=>{
  const {page,errors}=await oeffnen({curiosityEnabled:true});
  try{
    await page.evaluate(()=>window.TBA_OFFICE_PERSONAL.openPanel());
    const box=page.locator('fieldset.office-personal-kontakt');
    await box.waitFor();
    assert.equal(await box.locator('legend').innerText(),'Wann');
    const tage=box.locator('.office-personal-kontakt-tage button');
    assert.deepEqual(await tage.allInnerTexts(),['Mo','Di','Mi','Do','Fr','Sa','So']);
    assert.deepEqual(await tage.evaluateAll(b=>b.map(x=>x.getAttribute('aria-pressed'))),['true','true','true','true','true','false','false']);
    assert.deepEqual([await box.locator('input[aria-label="Von"]').inputValue(),await box.locator('input[aria-label="Bis"]').inputValue()],['07:30','19:00']);
    assert.equal(await box.locator('input[value="normal"]').isChecked(),true);
    assert.match(await box.locator('.office-personal-kontakt-oft').innerText(),/Selten\s*höchstens eine Nachricht am Tag, am Morgen\s*Normal\s*bis zu drei am Tag\s*Öfter\s*bis zu fünf am Tag/);
    assert.equal(await box.getByRole('button',{name:'Standard'}).isHidden(),true);
    assert.equal(await box.evaluate(f=>f.disabled),false);
    if(SCREENSHOTS)await box.screenshot({path:SCREENSHOTS+'/kontaktzeiten.png'});
    // Freitag weg: gespeichert, ohne eigenen Knopf.
    await tage.nth(4).click();
    await gespeichert(page,1);
    assert.deepEqual(await rpc(page),[{tage:[1,2,3,4],von:'07:30',bis:'19:00',wie_oft:'normal'}]);
    await box.locator('.office-personal-kontakt-status',{hasText:'Gespeichert: Mo–Do, 7:30–19:00, normal.'}).waitFor();
    // Selten, dann nur vormittags.
    await box.locator('label',{hasText:'Selten'}).click();
    await gespeichert(page,2);
    await box.locator('input[aria-label="Bis"]').fill('12:00');
    await box.locator('input[aria-label="Bis"]').dispatchEvent('change');
    await gespeichert(page,3);
    assert.deepEqual((await rpc(page)).slice(1),[{tage:[1,2,3,4],von:'07:30',bis:'19:00',wie_oft:'selten'},{tage:[1,2,3,4],von:'07:30',bis:'12:00',wie_oft:'selten'}]);
    await box.locator('.office-personal-kontakt-status',{hasText:'Gespeichert: Mo–Do, 7:30–12:00, selten.'}).waitFor();
    // Weniger als eine Stunde: nicht gespeichert, mit Hinweis.
    await box.locator('input[aria-label="Bis"]').fill('08:00');
    await box.locator('input[aria-label="Bis"]').dispatchEvent('change');
    await page.waitForTimeout(700);
    assert.equal((await rpc(page)).length,3);
    assert.equal(await box.locator('.office-personal-kontakt-status').innerText(),'«Bis» mindestens eine Stunde nach «von», zwischen 5 und 22 Uhr.');
    // Standard: null an die Datenbank, alles wie vorher.
    await box.getByRole('button',{name:'Standard'}).click();
    await gespeichert(page,4);
    assert.equal((await rpc(page))[3],null);
    await box.locator('.office-personal-kontakt-status',{hasText:'Gespeichert: Mo–Fr, 7:30–19:00, normal.'}).waitFor();
    assert.equal(await box.getByRole('button',{name:'Standard'}).isHidden(),true);
    assert.equal(await box.locator('input[aria-label="Bis"]').inputValue(),'19:00');
    if(SCREENSHOTS)await page.locator('#modal .modal, #modal').first().screenshot({path:SCREENSHOTS+'/kontaktzeiten-panel.png'});
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Ohne Erlaubnis, von sich aus zu schreiben, sind die Kontaktzeiten gesperrt',async()=>{
  const {page,errors}=await oeffnen({curiosityEnabled:false,kontaktzeiten:{tage:[1,3],von:'08:00',bis:'12:00',wie_oft:'oefter'}});
  try{
    await page.evaluate(()=>window.TBA_OFFICE_PERSONAL.openPanel());
    const box=page.locator('fieldset.office-personal-kontakt');
    await box.waitFor();
    assert.equal(await box.evaluate(f=>f.disabled),true);
    assert.deepEqual(await box.locator('.office-personal-kontakt-tage button').evaluateAll(b=>b.map(x=>x.getAttribute('aria-pressed'))),
      ['true','false','true','false','false','false','false']);
    assert.equal(await box.locator('input[value="oefter"]').isChecked(),true);
    assert.equal(await box.getByRole('button',{name:'Standard'}).isHidden(),false);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Persönliches: aus, bis die Person es selbst einschaltet; gespeichert mit dem Augenblick',async()=>{
  const {page,errors}=await oeffnen({curiosityEnabled:true,behaviorRules:['Kurz antworten.']});
  try{
    await page.evaluate(()=>window.TBA_OFFICE_PERSONAL.openPanel());const an=page.getByRole('checkbox',{name:/darf sich Persönliches merken$/});await an.waitFor();
    assert.equal(await an.isChecked(),false);assert.match(await page.locator('.office-personal-hinweis').innerText(),/nachts eure Gespräche des Tages noch einmal.*Es zählt nur, was ihr ab jetzt besprecht\./s);if(SCREENSHOTS)await page.locator('.office-personal-hinweis').screenshot({path:SCREENSHOTS+'/persoenliches.png'});
    // Das nachgebaute Supabase behält Geschriebenes nicht: Die gespeicherte Zeile wird hier wie in der Datenbank nachgeführt.
    await page.evaluate(()=>{const w=window.__writes,push=w.push.bind(w);w.push=x=>{if(x.table==='isabella_preferences'&&x.op==='upsert'){const l=window.__fakeDb.isabella_preferences,i=l.findIndex(r=>r.preference_key===x.value.preference_key);if(i<0)l.push(x.value);else l[i]=x.value}return push(x)}});
    await an.check();await page.locator('p[role="status"]',{hasText:'Eingeschaltet.'}).waitFor();
    const zeile=()=>page.evaluate(()=>window.__fakeDb.isabella_preferences.find(r=>r.preference_key==='assistant').value);let v=await zeile();
    assert.deepEqual([v.personalEnabled,v.curiosityEnabled,v.behaviorRules,Number.isFinite(Date.parse(v.personalSince))],[true,true,['Kurz antworten.'],true]);
    await an.uncheck();await page.locator('p[role="status"]',{hasText:'Ausgeschaltet. Was schon gemerkt ist, steht unten.'}).waitFor();v=await zeile();assert.deepEqual([v.personalEnabled,'personalSince' in v],[false,false]);assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Chat: «ab jetzt nur vormittags» ist eine Karte; erst «Bestätigen» speichert, die Antwort nennt das Ergebnis',async()=>{
  const {page,errors}=await oeffnen({curiosityEnabled:true});
  try{
    await page.evaluate(()=>window.ISABELLA_APP.setOfficeMessages([{id:'m-kontakt',role:'assistant',created_at:new Date().toISOString(),
      content:'Ich schreibe dir dann nur noch vormittags.',metadata:{review_proposals:[{kind:'kontaktzeiten',action:'update',von:'07:30',bis:'12:00'}]}}]));
    await page.locator('[data-review-message="m-kontakt"]').click();
    const dialog=page.locator('.modal');
    await dialog.locator('#proposalConfirm').waitFor();
    const text=await dialog.innerText();
    assert.match(text,/Kontaktzeiten ändern · 7:30–12:00/);
    assert.match(text,/Was nicht genannt ist, bleibt wie bisher\. Ändern kannst du es jederzeit in «Mein Assistent»\./);
    assert.equal((await rpc(page)).length,0,'nichts gespeichert vor der Bestätigung');
    if(SCREENSHOTS)await dialog.screenshot({path:SCREENSHOTS+'/kontaktzeiten-karte.png'});
    await page.locator('#proposalConfirm').click();
    await gespeichert(page,1);
    assert.deepEqual(await rpc(page),[{von:'07:30',bis:'12:00'}]);
    await page.locator('#messages',{hasText:'Übernommen: Mo–Fr, 7:30–12:00, normal. Ändern kannst du es auch in «Mein Assistent».'}).waitFor();
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});
