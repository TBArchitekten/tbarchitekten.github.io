// Musterabgleich im Chat (05.12.2026, Gari: «Sí construye este aviso de puntos desactualizados»). Bootet das ganze Office
// mit einem synthetischen Supabase, legt die Nachricht des nächtlichen Abgleichs in den Chat und prüft den Vorschlag:
// vorher und nachher je Karte, «abgehakt, bleibt abgehakt», Auswahl unter «Anpassen», Übernehmen und Ablehnen nur über die
// Datenbank (office_muster_uebernehmen / office_muster_ablehnen), «Abbrechen» lehnt ab. Erfundene Projekte und Texte.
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
const SCREENSHOTS=process.env.MUSTER_FOTOS||'';

const IDS=['3f1c2a10-0000-4000-8000-000000000001','3f1c2a10-0000-4000-8000-000000000002','3f1c2a10-0000-4000-8000-000000000003'];
const NACHRICHT={id:'m-muster',role:'assistant',created_at:new Date().toISOString(),
  content:'Die Aufgabenbibliothek LPH 3 hat neue Fassungen. In 9904 Testhaus Muster steht bei 3 Prüfpunkten in 2 Karten noch der alte Text. Unter «Vorschlag prüfen» siehst du vorher und nachher. Geändert wird erst, wenn du bestätigst; die Häkchen bleiben.',
  metadata:{source:'muster_abgleich',project_id:'p-muster',review_proposals:[{kind:'muster_abgleich',action:'update',
    request_id:'8a0e1d2c-0000-4000-8000-0000000000aa',project_id:'p-muster',project:'9904 Testhaus Muster',ids:IDS,punkte:[
      {id:IDS[0],karte:'Abstimmung',punkt_id:'L3.TST.2-01',alt:'Leistungsabgrenzung auf Lücken geprüft',neu:'Angebote nebeneinander auf Lücken und Doppelungen geprüft',abgehakt:false},
      {id:IDS[1],karte:'Grundlagen prüfen',punkt_id:'L3.TST.1-01',alt:'Planungsgrundlagen vollständig',neu:'Planungsgrundlagen geprüft; Fehlendes mit Termin angefordert',abgehakt:true},
      {id:IDS[2],karte:'Grundlagen prüfen',punkt_id:'L3.TST.1-02',alt:'Entscheidung bis zum Kick-off angefordert',neu:'Beauftragung vor dem Kick-off angefordert',abgehakt:false}]}]}};

async function oeffnen(){
  const page=await browser.newPage({viewport:{width:1300,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)|open-meteo/,r=>r.abort());
  await page.goto(`http://localhost:${server.address().port}/app/#section=assistant`);
  await page.waitForTimeout(1500);
  await page.evaluate(n=>{
    window.__rpc=[];window.__karten=[];
    window.addEventListener('office:karten-geaendert',e=>window.__karten.push(e.detail));
    window.MINDS_SUPABASE.rpc=async(name,args)=>{window.__rpc.push([name,args]);
      return {data:name==='office_muster_uebernehmen'?{uebernommen:args.p_ids.length,nicht_mehr_aktuell:0}:args.p_ids.length,error:null}};
    window.ISABELLA_APP.setOfficeMessages([n]);
  },NACHRICHT);
  return {page,errors};
}

test('Vorschlag: vorher und nachher je Karte, abgehakte Punkte bleiben abgehakt, Bestätigen übernimmt alle über die Datenbank',async()=>{
  const {page,errors}=await oeffnen();
  try{
    await page.locator('[data-review-message="m-muster"]').click();
    const dialog=page.locator('.modal');
    await dialog.locator('.muster-abgleich').waitFor();
    assert.match(await dialog.innerText(),/Neue Fassungen übernehmen · 9904 Testhaus Muster · 3 Prüfpunkte/);
    assert.match(await dialog.innerText(),/Erst mit deiner Bestätigung bekommen die Karten die neuen Texte; die Häkchen bleiben\./);
    assert.deepEqual(await dialog.locator('.muster-abgleich-karte > b').allInnerTexts(),['Abstimmung','Grundlagen prüfen']);
    assert.equal(await dialog.locator('.muster-abgleich-punkt').count(),3);
    const zwei=dialog.locator('.muster-abgleich-punkt').nth(1);
    assert.match(await zwei.innerText(),/L3\.TST\.1-01 · abgehakt, bleibt abgehakt/);
    assert.match(await zwei.locator('.muster-abgleich-alt').innerText(),/Bisher\s*Planungsgrundlagen vollständig/);
    assert.match(await zwei.locator('.muster-abgleich-neu').innerText(),/Neu\s*Planungsgrundlagen geprüft; Fehlendes mit Termin angefordert/);
    if(SCREENSHOTS)await dialog.screenshot({path:SCREENSHOTS+'/muster-vorschlag.png'});
    await page.locator('#proposalConfirm').click();
    await page.waitForFunction(()=>window.__rpc.length>0);
    await page.waitForTimeout(200);
    assert.deepEqual(await page.evaluate(()=>window.__rpc),[['office_muster_uebernehmen',{p_ids:IDS}]]);
    assert.deepEqual(await page.evaluate(()=>window.__karten),[{project_id:'p-muster'}]);
    const chat=await page.locator('#messages').innerText();
    assert.match(chat,/3 Prüfpunkte haben jetzt die neue Fassung; die Häkchen sind geblieben\./);
    assert.match(chat,/Neue Fassungen übernommen · 9904 Testhaus Muster\. Die Häkchen sind geblieben\./);
    assert.equal(await page.locator('[data-review-message="m-muster"]').count(),0,'kein zweites Mal');
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('«Anpassen»: abgewählte Punkte behalten den alten Text und werden abgelehnt; «Abbrechen» lehnt alle ab',async()=>{
  const {page,errors}=await oeffnen();
  try{
    await page.locator('[data-review-message="m-muster"]').click();
    await page.locator('#proposalEdit').click();
    const wahl=page.locator('[data-muster-punkt]');
    assert.equal(await wahl.count(),3);
    assert.equal(await page.locator('.muster-abgleich-wahl').nth(1).innerText().then(t=>/abgehakt/.test(t)),true);
    await wahl.nth(2).uncheck();
    if(SCREENSHOTS)await page.locator('.modal').screenshot({path:SCREENSHOTS+'/muster-auswahl.png'});
    await page.locator('#proposalEditSave').click();
    const dialog=page.locator('.modal');
    await dialog.locator('.muster-abgleich').waitFor();
    assert.match(await dialog.innerText(),/· 2 Prüfpunkte/);
    assert.equal(await dialog.locator('.muster-abgleich-punkt').count(),2);
    assert.match(await dialog.innerText(),/Ein Punkt behält den alten Text\./);
    await page.locator('#proposalConfirm').click();
    await page.waitForFunction(()=>window.__rpc.length>1);
    assert.deepEqual(await page.evaluate(()=>window.__rpc),[
      ['office_muster_uebernehmen',{p_ids:[IDS[0],IDS[1]]}],['office_muster_ablehnen',{p_ids:[IDS[2]]}]]);
    // Eine neue Nachricht desselben Abgleichs: «Abbrechen» lehnt alle Punkte auf dem Server ab und ändert nichts.
    await page.evaluate(n=>{window.__rpc=[];window.ISABELLA_APP.setOfficeMessages([{...n,id:'m-muster-2'}])},NACHRICHT);
    await page.locator('[data-review-message="m-muster-2"]').click();
    await page.locator('#proposalCancel').click();
    await page.waitForFunction(()=>window.__rpc.length>0);
    assert.deepEqual(await page.evaluate(()=>window.__rpc),[['office_muster_ablehnen',{p_ids:IDS}]]);
    assert.match(await page.locator('#messages').innerText(),/Vorschlag verworfen\. Keine Änderung ausgeführt\./);
    // Nach dem Neuladen: was die Datenbank als überholt markiert hat, zeigt keinen Knopf mehr.
    await page.evaluate(n=>window.ISABELLA_APP.setOfficeMessages([{...n,id:'m-muster-3',metadata:{...n.metadata,review_state:'superseded'}}]),NACHRICHT);
    assert.match(await page.locator('#messages').innerText(),/Dieser Vorschlag ist überholt; es wurde nichts geändert\./);
    assert.equal(await page.locator('[data-review-message="m-muster-3"]').count(),0);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Ohne Projektleitung: die Datenbank lehnt ab, nichts gilt als erledigt',async()=>{
  const {page,errors}=await oeffnen();
  try{
    await page.evaluate(()=>{window.MINDS_SUPABASE.rpc=async(name,args)=>{window.__rpc.push([name,args]);return {data:null,error:{message:'kein_zugriff'}}}});
    await page.locator('[data-review-message="m-muster"]').click();
    await page.locator('#proposalConfirm').click();
    await page.waitForFunction(()=>window.__rpc.length>0);
    await page.waitForTimeout(200);
    assert.match(await page.locator('#messages').innerText(),/gilt nicht als erledigt: Über neue Fassungen entscheidet die Projektleitung\./);
    assert.deepEqual(await page.evaluate(()=>window.__karten),[]);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Ein Vorschlag, den diese Fassung nicht kennt: Hinweis zum Neuladen, nichts angelegt, nichts als erledigt',async()=>{
  const {page,errors}=await oeffnen();
  try{
    await page.evaluate(n=>window.ISABELLA_APP.setOfficeMessages([{...n,id:'m-neu',metadata:{source:'zukunft',review_proposals:[
      {kind:'etwas_neues_v9',action:'update',request_id:'8a0e1d2c-0000-4000-8000-0000000000bb',title:'Etwas Neues'}]}}]),NACHRICHT);
    const vorher=await page.evaluate(()=>{const s=window.ISABELLA_APP.getState();return s.tasks.length+'|'+s.events.length});
    await page.locator('[data-review-message="m-neu"]').click();
    await page.locator('#proposalConfirm').click();
    await page.waitForTimeout(300);
    assert.match(await page.locator('#messages').innerText(),/gilt nicht als erledigt: Diesen Vorschlag kennt diese Fassung der App noch nicht\. Lade die App neu/);
    assert.equal(await page.evaluate(()=>{const s=window.ISABELLA_APP.getState();return s.tasks.length+'|'+s.events.length}),vorher);
    assert.doesNotMatch(await page.locator('#messages').innerText(),/nicht klar, welcher Eintrag/);
    assert.deepEqual(await page.evaluate(()=>window.__rpc),[]);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});
