// Chromium: Leistungsverzeichnis (19.12.2026): Muster-LVs ansehen, Langtext, ohne Preise, GAEB X83 herunterladen und
// wieder lesen, ein Angebot (X84) öffnen mit rechnerischer Prüfung; Preisspiegel je Position mit den Muster-Angeboten,
// Excel, eigenes Angebot dazu, fremdes abgelehnt. Attrappe von Supabase (nur die Sitzung, kein Mitglied), kein Netz.
// Vergaben im Projekt (gespeichert, bearbeiten): tests/browser/office-lv-projekt.chromium.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';

const require=createRequire(import.meta.url);
const L=require('../../lv-kern.js'),I=require('../../kosten-import.js');
const root=fileURLToPath(new URL('../../',import.meta.url));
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
const attrappe=`(function(){
  const session={access_token:'fake',user:{id:'11111111-1111-4111-8111-111111111111',email:'t@fixture.invalid'},expires_at:Math.floor(Date.now()/1000)+3600};
  window.__abfragen=[];
  const q={};['select','eq','order','limit','maybeSingle','single'].forEach(k=>q[k]=()=>q);q.then=(ok)=>Promise.resolve({data:null,error:null}).then(ok);
  const client={auth:{getSession:async()=>({data:{session},error:null}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},
    from:t=>{window.__abfragen.push(t);return q},rpc:async()=>({data:null,error:null})};
  window.supabase={createClient:()=>client};
})();`;

test('LV: Muster öffnen, Langtext, ohne Preise, X83 herunterladen und lesen, Angebot X84 mit rechnerischer Prüfung',async()=>{
  const ctx=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
  const page=await ctx.newPage();const fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:attrappe}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  try{
    await page.goto(`http://localhost:${server.address().port}/lv.html`);
    await page.locator('.liste .card').first().waitFor();
    assert.equal(await page.locator('.liste .card').count(),2);
    assert.match(await page.locator('.liste').innerText(),/Fenster und Außentüren[\s\S]*22 Positionen · bepreist 236\.488,00 € netto/);
    await page.locator('[data-muster="05"]').click();
    await page.locator('h1',{hasText:'Fenster und Außentüren'}).waitFor();
    assert.equal(await page.locator('tr.lv-pos').count(),22);
    assert.match(await page.locator('tfoot').innerText(),/Summe netto\s+236\.488,00 €/);
    assert.match(await page.locator('.lv-karten').innerText(),/Kostenkontrolle[\s\S]*334[\s\S]*−27\.012,00 € \(−10,39 %\)/);
    // Ein Titel nur mit Bedarfspositionen zeigt deren Summe in Klammern.
    assert.match(await page.locator('tr.lv-titel',{hasText:'Bedarfs- und Zulagepositionen'}).innerText(),/\(6\.040,00 €\)/);
    // Langtext auf- und zuklappen.
    await page.locator('tr.lv-pos').nth(4).locator('.lv-kurz').click();
    assert.match(await page.locator('tr.lv-lang').innerText(),/Dreifach-Wärmedämmglas/);
    // Ohne Preise: EP und GP verschwinden.
    await page.locator('[data-act="preise"]').click();
    assert.equal(await page.locator('th.c-ep').isVisible(),false);
    await page.locator('[data-act="preise"]').click();
    assert.equal(await page.locator('th.c-ep').isVisible(),true);
    // GAEB X83 herunterladen und mit dem Kern wieder lesen.
    const [dl]=await Promise.all([page.waitForEvent('download'),page.locator('[data-act="x83"]').click()]);
    assert.equal(dl.suggestedFilename(),'Muster_VE05_Fenster-und-Aussentueren.X83');
    const x83=fs.readFileSync(await dl.path(),'utf8');
    const g=L.gaebLesen(x83);
    assert.equal(g.phase,'X83');assert.equal([...L.allePositionen(g.lv)].length,22);
    assert.doesNotMatch(x83,/<UP>/);
    // Ein Angebot (X84) mit einem falschen Gesamtbetrag öffnen.
    const muster=JSON.parse(fs.readFileSync(path.join(root,'app/data/lv-muster-v0.1.json'),'utf8')).lvs[0];
    let x84=L.gaebSchreiben(muster,{phase:'X84',datum:'2026-12-19',bieter:{name:'Bieter A',strasse:'Weg 1',plz:'86150',ort:'Augsburg'}});
    x84=x84.replace(/<IT>25280\.00<\/IT>/,'<IT>25380.00</IT>');
    const datei=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'lv-')),'Angebot_A.X84');fs.writeFileSync(datei,x84);
    await page.locator('#lvDatei').setInputFiles(datei);
    await page.locator('.kicker',{hasText:'Datei · X84'}).waitFor();
    assert.match(await page.locator('.kb-intro').innerText(),/Angebot_A\.X84 · Muster-Villa · Bieter: Bieter A/);
    assert.match(await page.locator('.lv-karten').innerText(),/Position 02\.0010: Gesamtbetrag im Angebot 25\.380,00 €, gerechnet 25\.280,00 €/);
    assert.equal(await page.locator('tr.lv-pos').count(),22);
    assert.match(await page.locator('tr.lv-pos').first().innerText(),/im Angebot ohne Text/);
    // Seit v0.4 fragt die Seite, ob jemand Mitglied ist (Vergaben im Projekt); ohne Mitgliedschaft sonst nichts.
    assert.deepEqual(await page.evaluate(()=>window.__abfragen),['office_members'],'nur die Mitgliedschaft, sonst keine Abfrage der Datenbank');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Preisspiegel: Muster-Angebote, Rang und Prüfhinweise, Gesamtbeträge, Excel, eigenes Angebot dazu, fremdes abgelehnt',async()=>{
  const ctx=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
  const page=await ctx.newPage();const fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:attrappe}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  const bieterKoepfe=async()=>(await page.locator('.ps-tab thead th.ps-b').allInnerTexts()).map(t=>t.replace(/\s+/g,' ').trim());
  try{
    const port=server.address().port;
    await page.goto(`http://localhost:${port}/lv.html?muster=05`);
    await page.locator('h1',{hasText:'Fenster und Außentüren'}).waitFor();
    await page.locator('[data-act="preisspiegel"]').click();
    await page.locator('.ps-leer').waitFor();
    assert.match(page.url(),/lv\.html\?muster=05&preisspiegel$/);
    await page.locator('[data-act="musterangebote"]').click();
    await page.locator('.ps-tab').waitFor();
    assert.match(await page.locator('.ps-meldung').innerText(),/^4 Muster-Angebote geladen\./);
    // Spalten nach Rang: C ist am günstigsten (mit Mischkalkulation), D ist unvollständig.
    assert.deepEqual(await bieterKoepfe(),['Muster-Bieter C Rang 1','Muster-Bieter A Rang 2','Muster-Bieter B Rang 3','Muster-Bieter D unvollständig']);
    const karte=await page.locator('.ps-bieter').innerText();
    for(const h of [/Hinweis auf Mischkalkulation/,/13,2 % unter dem nächsten Angebot/,/1 Rechenfehler \(es gilt der Einheitspreis\)/,/Nachlass laut Datei 2 %/,/unvollständig: 1 Position ohne Preis/])
      assert.match(karte,h);
    assert.equal(await page.locator('td.ps-auff').count(),9);
    const zeile=page.locator('tr.lv-pos',{hasText:'Fenster Holz-Aluminium, zweiflügelig'});
    assert.match(await zeile.locator('td.ps-auff').getAttribute('title'),/Rechenfehler: Gesamtbetrag im Angebot 30\.008,00 €, gerechnet 32\.736,00 €/);
    assert.match(await page.locator('.ps-tab tfoot').innerText(),/236\.488,00 €\s+200\.444,60 €\s+231\.022,40 €\s+247\.148,40 €\s+260\.584,00 €/);
    assert.match(await page.locator('.ps-karte',{hasText:'Prüfhinweise je Position'}).innerText(),/05\.0030 Vorwandmontage mit Montagezarge · Muster-Bieter D: Menge im Angebot 200 m/);
    // Gesamtbeträge statt Einheitspreise: ohne Median.
    await page.locator('[data-act="pssicht"]').click();
    assert.equal(await page.locator('.ps-tab thead th',{hasText:'Median'}).count(),0);
    assert.match(await page.locator('tr.lv-pos',{hasText:'Stundenlohn Helfer'}).innerText(),/\(832,00 €\)/);
    // Excel: das Blatt rechnet mit Formeln, die Werte stehen schon drin.
    const [dl]=await Promise.all([page.waitForEvent('download'),page.locator('[data-act="psexcel"]').click()]);
    assert.match(dl.suggestedFilename(),/^Preisspiegel_VE05_Fenster_und_Aussentueren_\d{4}-\d{2}-\d{2}\.xlsx$/);
    const b=fs.readFileSync(await dl.path());
    const zeilen=(await I.leseXlsxBlaetter(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)))[0].zeilen;
    assert.deepEqual(zeilen.find(r=>/^Geprüfte Summe/.test(r[1])).filter(Boolean).slice(1),['236488','200444.6','231022.4','247148.4','260584']);
    // Ein Angebot entfernen, ein eigenes dazu öffnen, ein fremdes (anderes LV) wird abgelehnt.
    await page.locator('[data-entfernen="3"]').click();
    assert.match(await page.locator('.ps-meldung').innerText(),/Angebot «Muster-Bieter D» entfernt/);
    const muster=JSON.parse(fs.readFileSync(path.join(root,'app/data/lv-muster-v0.1.json'),'utf8')).lvs[0];
    const ordner=fs.mkdtempSync(path.join(os.tmpdir(),'ps-'));
    const eigenes=path.join(ordner,'Angebot_Test.X84');
    fs.writeFileSync(eigenes,L.gaebSchreiben(muster,{phase:'X84',datum:'2027-08-27',bieter:{name:'Test-Bieter',strasse:'Weg 1',plz:'00000',ort:'Musterstadt'}}));
    const fremd=path.join(ordner,'VE16.X84');
    fs.copyFileSync(path.join(root,'app/data/lv-muster-angebote/VE16_Muster-Bieter-E.x84'),fremd);
    await page.locator('#lvAngebote').setInputFiles([eigenes,fremd]);
    await page.locator('.ps-tab thead th.ps-b',{hasText:'Test-Bieter'}).waitFor();
    assert.match(await page.locator('.ps-meldung').innerText(),/^1 Angebot übernommen\. Nicht übernommen: VE16\.X84: Das Angebot passt nicht zu diesem LV: 9 von 22 Positionen gefunden\./);
    assert.deepEqual(await bieterKoepfe(),['Muster-Bieter C Rang 1','Muster-Bieter A Rang 2','Test-Bieter Rang 3','Muster-Bieter B Rang 4']);
    await page.locator('[data-act="zumlv"]').click();
    assert.match(await page.locator('[data-act="preisspiegel"]').innerText(),/^Preisspiegel \(4\)$/);
    assert.match(page.url(),/lv\.html\?muster=05$/);
    // Direkt mit den Muster-Angeboten: VE 16, F mehr als 10 % unter dem nächsten.
    await page.goto(`http://localhost:${port}/lv.html?muster=16&preisspiegel=muster`);
    await page.locator('.ps-tab').waitFor();
    assert.deepEqual(await bieterKoepfe(),['Muster-Bieter F Rang 1','Muster-Bieter E Rang 2','Muster-Bieter G Rang 3']);
    assert.match(await page.locator('.ps-bieter').innerText(),/15,9 % unter dem nächsten Angebot: Angemessenheit der Preise prüfen \(VOB\/A § 16d Abs\. 1\)/);
    // Seit v0.4 fragt die Seite, ob jemand Mitglied ist (Vergaben im Projekt); ohne Mitgliedschaft sonst nichts.
    assert.deepEqual(await page.evaluate(()=>window.__abfragen),['office_members'],'nur die Mitgliedschaft, sonst keine Abfrage der Datenbank');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Vergabe: Vergabeübersicht, Angaben aus dem Muster, Word-Vorlagen erst vollständig, Auftrags-LV X86 und Auftragspreise',async()=>{
  const ctx=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
  const page=await ctx.newPage();const fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:attrappe}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  const laden=async sel=>{const [dl]=await Promise.all([page.waitForEvent('download'),page.locator(sel).click()]);return {name:dl.suggestedFilename(),bytes:fs.readFileSync(await dl.path())}};
  const wort=async b=>{const zip=await I.zipDateien(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));return (await zip.text('word/document.xml')).replace(/<\/w:p>/g,'\n').replace(/<[^>]+>/g,'')};
  try{
    const port=server.address().port;
    // Startseite: Vergabeübersicht mit allen Vergabeeinheiten des Muster-Vergabeterminplans.
    await page.goto(`http://localhost:${port}/lv.html`);
    await page.locator('.vg-uebersicht').waitFor();
    assert.equal(await page.locator('.vg-uebersicht tbody tr').count(),24);
    assert.match(await page.locator('.vg-uebersicht tbody tr',{hasText:'Fenster und Außentüren'}).innerText(),/05\s+Fenster und Außentüren\s+09\.08\.2027\s+30\.08\.2027\s+09\.09\.2027\s+16\.09\.2027\s+264\.000,00 €\s+236\.488,00 €/);
    await page.locator('.vg-uebersicht a',{hasText:'Vergabe'}).first().click();
    await page.locator('#vgForm').waitFor();
    assert.match(page.url(),/lv\.html\?muster=05&vergabe=muster$/);
    await page.locator('select[name="vorschlag"] option',{hasText:'Muster-Bieter A'}).waitFor({state:'attached'});
    assert.equal(await page.inputValue('input[name="bh_name"]'),'Bauherrschaft Muster-Villa');
    assert.equal(await page.inputValue('input[name="t_angebotsfrist"]'),'2027-08-30');
    assert.equal(await page.inputValue('input[name="t_bindefrist"]'),'2027-09-23');
    // Aufforderung: vollständig aus dem Muster.
    const auf=await laden('[data-dok="aufforderung"]');
    assert.equal(auf.name,'Aufforderung_Angebotsabgabe_VE05.docx');
    assert.match(await wort(auf.bytes),/30\.08\.2027, 12:00 Uhr/);
    // Ohne Vorschlag kein Vergabevorschlag; mit A (Rang 2) erst mit Begründung.
    await page.locator('[data-dok="vorschlag"]').click();
    assert.match(await page.locator('.ps-meldung').innerText(),/Für «Vergabevorschlag» fehlt: Vorschlag\./);
    await page.selectOption('select[name="vorschlag"]','VE05_Muster-Bieter-A.x84');
    await page.locator('.vg-raster table',{hasText:'227.661,40 €'}).waitFor();
    await page.locator('[data-dok="vorschlag"]').click();
    assert.match(await page.locator('.ps-meldung').innerText(),/fehlt: Begründung\./);
    await page.fill('textarea[name="begruendung"]','Nach dem Bietergespräch: Muster-Bieter A ist das wirtschaftlichste Angebot ohne Auffälligkeiten.');
    const vs=await laden('[data-dok="vorschlag"]');
    assert.equal(vs.name,'Vergabevorschlag_VE05.docx');
    const vsText=await wort(vs.bytes);
    assert.match(vsText,/Wir schlagen vor, den Auftrag an Muster-Bieter A, Musterstadt, zu erteilen/);
    assert.match(vsText,/Nach dem Bietergespräch: Muster-Bieter A ist das wirtschaftlichste Angebot/);
    // Eine geänderte Angabe gilt sofort (ohne neu zu zeichnen).
    await page.fill('input[name="t_auftrag"]','2027-09-17');
    const au=await laden('[data-dok="auftrag"]');
    assert.match(await wort(au.bytes),/Musterstadt, 17\.09\.2027/);
    const ges=await laden('[data-gespraech="2"]');
    assert.match(ges.name,/^Bietergespraech_VE05_Muster-Bieter_[A-D]\.docx$/);
    // Auftrags-LV als GAEB X86 und die Auftragspreise.
    const x86=await laden('[data-act="x86"]');
    assert.equal(x86.name,'Auftrag_VE05_Muster-Bieter_A.X86');
    const g=L.gaebLesen(x86.bytes.toString('utf8'));
    assert.equal(g.phase,'X86');assert.equal(g.summe,'231022.4');assert.equal(g.auftragsdatum,'2027-09-17');assert.equal(g.auftraggeber.name,'Bauherrschaft Muster-Villa');
    const ap=await laden('[data-act="auftragspreise"]');
    assert.equal(ap.name,'Auftragspreise_VE05_Muster-Bieter_A.xlsx');
    // Zurück und wieder in die Vergabe: die Angaben bleiben.
    await page.locator('[data-act="preisspiegel"]').click();
    await page.locator('.ps-tab').waitFor();
    await page.locator('[data-act="vergabe"]').click();
    await page.locator('#vgForm').waitFor();
    assert.equal(await page.inputValue('input[name="t_auftrag"]'),'2027-09-17');
    assert.equal(await page.inputValue('select[name="vorschlag"]'),'VE05_Muster-Bieter-A.x84');
    // Seit v0.4 fragt die Seite, ob jemand Mitglied ist (Vergaben im Projekt); ohne Mitgliedschaft sonst nichts.
    assert.deepEqual(await page.evaluate(()=>window.__abfragen),['office_members'],'nur die Mitgliedschaft, sonst keine Abfrage der Datenbank');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
