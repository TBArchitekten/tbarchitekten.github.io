// Vorabzüge im Chat (05.12.2026, Gari: «Construye la bandeja así»). Bootet das ganze Office mit einem synthetischen
// Supabase, legt die Nachricht mit einem Vorabzug (wie office_muster_vorschlaege_einreichen sie schreibt) in den Chat und
// prüft: vorher und nachher je Vorschlag, Merkmale, erledigte Angaben, Listenpreis, neue Firma, Begründung und Quellen (nur
// https-Links, Text bleibt Text), Auswahl unter «Anpassen», Übernehmen und Ablehnen nur über die Datenbank, «Abbrechen»
// lehnt alle ab. Erfundene Firmen, Produkte und Texte.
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

const IDS=['5b2c3d40-0000-4000-8000-000000000001','5b2c3d40-0000-4000-8000-000000000002','5b2c3d40-0000-4000-8000-000000000003'];
const NACHRICHT={id:'m-vorabzug',role:'assistant',created_at:new Date().toISOString(),
  content:'Ein Vorabzug für die Produktbibliothek und den Herstellerkatalog ist da: 3 Änderungen, vorgeschlagen über den Muster-Connector. Unter «Vorschlag prüfen» siehst du vorher und nachher, die Begründung und die Quellen. Übernommen wird erst, wenn du bestätigst; was sich inzwischen geändert hat, bleibt, wie es ist.',
  metadata:{source:'muster_vorschlag',review_proposals:[{kind:'muster_vorschlag',action:'update',request_id:'8a0e1d2c-0000-4000-8000-0000000000cc',absender:'Dot',ids:IDS,punkte:[
    {id:IDS[0],art:'produkt_aendern',titel:'Testparkett Eiche',anzeige:{felder:[{feld:'beschreibung',alt:'Alte Beschreibung',neu:'Massivparkett, geölt'}],
      merkmale:[{feld:'Stärke',alt:'14 mm',neu:'15 mm',seite:2},{feld:'Brandverhalten',neu:'Cfl-s1',seite:3}],fehlend_erledigt:['Brandverhalten']},
      begruendung:'Das Datenblatt 2026 nennt Stärke und Brandverhalten.',quellen:[{titel:'Datenblatt 2026',url:'https://example.invalid/datenblatt.pdf',seite:3},
        {titel:'<b>fett</b>',url:'javascript:alert(1)'}]},
    {id:IDS[1],art:'listenpreis',titel:'Testparkett Eiche',anzeige:{felder:[],preis:{betrag:89.5,einheit:'m²',stand:'2026-11-01',quelle:'Preisliste 2026, S. 4'},
      preis_vorher:{betrag:80,einheit:'m²',stand:'2025-01-01',quelle:'Preisliste 2025'}},begruendung:'Neue Preisliste.',quellen:[{titel:'Preisliste 2026',seite:4}]},
    {id:IDS[2],art:'hersteller_neu',titel:'Neue Testfirma AG',anzeige:{felder:[{feld:'firma',neu:'Neue Testfirma AG'},{feld:'typ',neu:'ausfuehrender'},{feld:'kategorien',neu:['bodenbelag','wandbelag']}]},
      begruendung:'Fliesen in der Region.',quellen:[{url:'https://example.invalid'}]}]}]}};

async function oeffnen(){
  const page=await browser.newPage({viewport:{width:1300,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>{errors.push('dialog '+d.message());void d.dismiss()});
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)|open-meteo/,r=>r.abort());
  await page.goto(`http://localhost:${server.address().port}/app/#section=assistant`);
  await page.waitForTimeout(1500);
  await page.evaluate(n=>{
    window.__rpc=[];
    window.MINDS_SUPABASE.rpc=async(name,args)=>{window.__rpc.push([name,args]);
      return {data:name==='office_muster_vorschlaege_uebernehmen'?{uebernommen:args.p_ids.length-1,ueberholt:1,gibt_es_schon:0,ziel_fehlt:0,ergebnisse:[]}:args.p_ids.length,error:null}};
    window.ISABELLA_APP.setOfficeMessages([n]);
  },NACHRICHT);
  return {page,errors};
}

// Nur die Aufrufe des Dialogs: Dauert die Prüfung länger als eine Minute, fragt inzwischen auch der Leser der Dateien an.
const vorabzugRpc=page=>page.evaluate(()=>window.__rpc.filter(([n])=>n.startsWith('office_muster_')));

test('Vorabzug: vorher und nachher, Merkmale, Listenpreis, neue Firma, Begründung und Quellen; Bestätigen übernimmt über die Datenbank',async()=>{
  const {page,errors}=await oeffnen();
  try{
    await page.locator('[data-review-message="m-vorabzug"]').click();
    const dialog=page.locator('.modal');
    await dialog.locator('.muster-vorschlag').waitFor();
    const text=await dialog.innerText();
    assert.match(text,/Vorabzug übernehmen · von Dot · 3 Änderungen/);
    assert.match(text,/Erst mit deiner Bestätigung kommt es in die Produktbibliothek oder den Herstellerkatalog\. «Abbrechen» lehnt alles ab\./);
    assert.deepEqual(await dialog.locator('.muster-abgleich-karte > b').allInnerTexts(),['Produkt ändern · Testparkett Eiche','Neuer Listenpreis · Testparkett Eiche','Neue Firma · Neue Testfirma AG']);
    const eins=dialog.locator('.muster-abgleich-karte').nth(0);
    assert.match(await eins.locator('.muster-abgleich-punkt').nth(0).innerText(),/Beschreibung\s*Bisher\s*Alte Beschreibung\s*Neu\s*Massivparkett, geölt/);
    assert.match(await eins.locator('.muster-abgleich-punkt').nth(1).innerText(),/Merkmal · Stärke \(S\. 2\)\s*Bisher\s*14 mm\s*Neu\s*15 mm/);
    assert.equal(await eins.locator('.muster-abgleich-punkt').nth(2).locator('.muster-abgleich-alt').count(),0,'neues Merkmal ohne «Bisher»');
    assert.match(await eins.locator('.muster-abgleich-punkt').nth(3).innerText(),/Fehlende Angabe\s*Bisher\s*Brandverhalten\s*Neu\s*jetzt bekannt/);
    assert.match(await eins.locator('.muster-vorschlag-warum').innerText(),/Begründung: Das Datenblatt 2026 nennt Stärke und Brandverhalten\./);
    // Quellen: nur https wird ein Link (neuer Tab); alles andere bleibt Text, HTML bleibt Text.
    const links=eins.locator('.muster-vorschlag-quellen a');
    assert.equal(await links.count(),1);
    assert.equal(await links.getAttribute('href'),'https://example.invalid/datenblatt.pdf');
    assert.equal(await links.getAttribute('target'),'_blank');
    assert.equal(await links.getAttribute('rel'),'noopener noreferrer');
    assert.match(await eins.locator('.muster-vorschlag-quellen').innerText(),/Datenblatt 2026, S\. 3 · <b>fett<\/b>/);
    assert.equal(await eins.locator('.muster-vorschlag-quellen b').count(),0);
    assert.match(await dialog.locator('.muster-abgleich-karte').nth(1).innerText(),/Listenpreis\s*Bisher\s*80,00 € \/ m² · Stand 01\.01\.2025 · Preisliste 2025\s*Neu\s*89,50 € \/ m² · Stand 01\.11\.2026 · Preisliste 2026, S\. 4/);
    assert.match(await dialog.locator('.muster-abgleich-karte').nth(1).innerText(),/Quellen: Preisliste 2026, S\. 4/);
    const firma=await dialog.locator('.muster-abgleich-karte').nth(2).innerText();
    assert.match(firma,/Art\s*Neu\s*Ausführende Firma/);
    assert.match(firma,/Kategorien\s*Neu\s*Bodenbeläge, Wandbeläge/);
    assert.doesNotMatch(firma,/Bisher/,'neue Firma ohne «Bisher»');
    assert.match(text,/Neue Einträge kommen als Entwurf in die Bibliothek\. Was sich inzwischen im Office geändert hat, bleibt, wie es ist\./);
    if(SCREENSHOTS)await dialog.screenshot({path:SCREENSHOTS+'/vorabzug.png'});
    await page.locator('#proposalConfirm').click();
    await page.waitForFunction(()=>window.__rpc.filter(([n])=>n.startsWith('office_muster_')).length>0);
    await page.waitForTimeout(200);
    assert.deepEqual(await vorabzugRpc(page),[['office_muster_vorschlaege_uebernehmen',{p_ids:IDS}]]);
    const chat=await page.locator('#messages').innerText();
    assert.match(chat,/2 Änderungen sind jetzt in der Bibliothek; neue Einträge als Entwurf\. Ein Eintrag hatte sich inzwischen im Office geändert; dort bleibt es, wie es ist\./);
    assert.match(chat,/Vorabzug übernommen · von Dot\. Neue Einträge stehen als Entwurf in der Bibliothek\./);
    assert.equal(await page.locator('[data-review-message="m-vorabzug"]').count(),0,'kein zweites Mal');
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('«Anpassen»: abgewählte Vorschläge werden abgelehnt; «Abbrechen» lehnt alle ab; ohne Recht gilt nichts als erledigt',async()=>{
  const {page,errors}=await oeffnen();
  try{
    await page.locator('[data-review-message="m-vorabzug"]').click();
    await page.locator('#proposalEdit').click();
    const wahl=page.locator('[data-muster-vorschlag]');
    assert.equal(await wahl.count(),3);
    assert.match(await page.locator('.modal').innerText(),/Abgewählte Vorschläge lehnst du ab; Dot sieht das bei seinen Vorabzügen\./);
    await wahl.nth(1).uncheck();
    await page.locator('#proposalEditSave').click();
    const dialog=page.locator('.modal');
    await dialog.locator('.muster-vorschlag').waitFor();
    assert.match(await dialog.innerText(),/von Dot · 2 Änderungen/);
    assert.match(await dialog.innerText(),/Ein Vorschlag wird abgelehnt\./);
    await page.locator('#proposalConfirm').click();
    await page.waitForFunction(()=>window.__rpc.filter(([n])=>n.startsWith('office_muster_')).length>1);
    assert.deepEqual(await vorabzugRpc(page),[
      ['office_muster_vorschlaege_uebernehmen',{p_ids:[IDS[0],IDS[2]]}],['office_muster_vorschlaege_ablehnen',{p_ids:[IDS[1]]}]]);
    // Ein zweiter Vorabzug: «Abbrechen» lehnt alle auf dem Server ab und ändert nichts.
    await page.evaluate(n=>{window.__rpc=[];window.ISABELLA_APP.setOfficeMessages([{...n,id:'m-vorabzug-2'}])},NACHRICHT);
    await page.locator('[data-review-message="m-vorabzug-2"]').click();
    await page.locator('#proposalCancel').click();
    await page.waitForFunction(()=>window.__rpc.filter(([n])=>n.startsWith('office_muster_')).length>0);
    assert.deepEqual(await vorabzugRpc(page),[['office_muster_vorschlaege_ablehnen',{p_ids:IDS}]]);
    // Ohne Recht (der Vorabzug gehört jemand anderem): nichts gilt als erledigt.
    await page.evaluate(n=>{window.__rpc=[];window.MINDS_SUPABASE.rpc=async(name,args)=>{window.__rpc.push([name,args]);return {data:null,error:{message:'kein_zugriff'}}};
      window.ISABELLA_APP.setOfficeMessages([{...n,id:'m-vorabzug-3'}])},NACHRICHT);
    await page.locator('[data-review-message="m-vorabzug-3"]').click();
    await page.locator('#proposalConfirm').click();
    await page.waitForFunction(()=>window.__rpc.filter(([n])=>n.startsWith('office_muster_')).length>0);
    await page.waitForTimeout(200);
    assert.match(await page.locator('#messages').innerText(),/gilt nicht als erledigt: Über diesen Vorabzug entscheidet die Person, der er gehört\./);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});
