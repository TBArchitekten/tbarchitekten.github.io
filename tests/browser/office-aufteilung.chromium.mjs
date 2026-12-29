// Auf mehrere Kostengruppen aufteilen im echten Browser (29.12.2026), synthetischer Supabase, kein Netz, erfundene Zahlen.
// Kostenberechnung: eine Pauschale auf alle Unter-Kostengruppen, Anteile in Prozent, als Betrag und als Rest; Tabelle, Bericht, zu viel verteilt, einen Teil herausnehmen,
// aufheben; Anteile aus eigenen Projekten; Menge × EP mit einer Menge aus dem Modell und dem nächsten Import. Telefon. Bildschirmfotos nur mit FOTOS=<Ordner>.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../../',import.meta.url)),KB=fs.readFileSync(new URL('./fixtures/fake-supabase-kosten.js',import.meta.url),'utf8'),exportDatei=fileURLToPath(new URL('../fixtures/kosten-archicad-beispiel.xlsx',import.meta.url));
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{const file=path.join(root,decodeURIComponent(req.url.split('?')[0]));if(!file.startsWith(root)){res.writeHead(403);res.end();return}
  fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)})}).listen(0);
const browser=await chromium.launch({headless:true});
test.after(async()=>{await browser.close();server.close()});
const foto=async(page,name)=>{if(process.env.FOTOS)await page.screenshot({path:path.join(process.env.FOTOS,name+'.png')})};

async function kosten(kontext={viewport:{width:1500,height:1000}}){
  const ctx=await browser.newContext(kontext),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:KB}));await page.route(/supabase\.co/,r=>r.abort());
  await page.goto(`http://localhost:${server.address().port}/kostenberechnung.html`);await page.click('[data-act="neu"]');await page.locator('#kbNeu button[type="submit"]').click();
  await page.waitForURL(/kostenberechnung\.html\?id=/);await page.locator('h1',{hasText:'Testhaus'}).waitFor();return {ctx,page,fehler};
}
// Eine Pauschale von 60.000 € für die ganze KG 420, als Rechnung eingetragen
async function pauschale(page){
  await page.click('[data-act="tab"][data-tab="positionen"]');await page.click('[data-act="filter"][data-kg="400"]');await page.locator('.bez-link[data-kg="420"]').click();await page.click('.inspektor [data-act="pos-neu"]');
  await page.locator('.inspektor [data-key$=":titel"]').fill('Heizung laut Fachplanung');await page.keyboard.press('Tab');
  await page.locator('.inspektor [data-key$=":betrag"]').fill('35.000 + 25.000');await page.keyboard.press('Tab');await page.locator('.inspektor .rw-formel',{hasText:'35.000 + 25.000'}).waitFor();
  await page.locator('.inspektor [data-key$=":kennwert.fundstelle"]').fill('Kostenbeitrag');await page.keyboard.press('Tab');
}
const zeilen=page=>page.locator('.auf-zeile').evaluateAll(l=>l.map(z=>[z.querySelector('.auf-kg').value,z.querySelector('.auf-anteil input').value,z.querySelector('.auf-anteil select').value,z.querySelector('.auf-betrag').firstChild.textContent.replace(/\s/g,' ')].join('|')));
const warte=(page,soll)=>page.waitForFunction(soll=>JSON.stringify([...document.querySelectorAll('.auf-zeile')].map(z=>[z.querySelector('.auf-kg').value,z.querySelector('.auf-anteil input').value,z.querySelector('.auf-anteil select').value,z.querySelector('.auf-betrag').firstChild.textContent.replace(/\s/g,' ')].join('|')))===JSON.stringify(soll),soll,{timeout:8000}).catch(async()=>assert.deepEqual(await zeilen(page),soll));
const stand=page=>page.evaluate(()=>window.__fake.db.office_kosten_instances.find(x=>!x.is_archived&&x.project_number==='T-01').state);
const gespeichert=(page,f)=>page.waitForFunction(f=>{const st=window.__fake.db.office_kosten_instances.find(x=>!x.is_archived&&x.project_number==='T-01')?.state;return st&&new Function('st','return '+f)(st)},f);
const anteil=(page,kg)=>page.locator('.auf-zeile',{has:page.locator('.auf-kg')}).filter({has:page.locator('[aria-label="Anteil der KG '+kg+'"]')}).locator('.auf-anteil input');
async function tippe(page,ziel,text){await ziel.focus();await page.keyboard.press('ControlOrMeta+A');await page.keyboard.insertText(text);await page.keyboard.press('Tab')}

test('Eine Pauschale auf mehrere Kostengruppen: Prozent, Betrag, Rest; Tabelle, Bericht, herausnehmen und aufheben',async()=>{
  const {ctx,page,fehler}=await kosten();
  try{
    await pauschale(page);
    // Alle Unter-Kostengruppen auf einmal: Die erste trägt alles, bis die Anteile feststehen; der Cursor steht im ersten leeren Anteil.
    const wahl=page.locator('.inspektor .auf-dazu select');assert.equal((await wahl.locator('option').nth(1).innerText()).trim(),'Alle in KG 420: 421, 422, 423, 424, 429');await wahl.selectOption('alle');
    await warte(page,['421|100 %|rest|60.000,00 €','422||prozent|–','423||prozent|–','424||prozent|–','429||prozent|–']);await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='Anteil der KG 422');
    await page.keyboard.type('20');await page.keyboard.press('Tab');await warte(page,['421|80 %|rest|48.000,00 €','422|20|prozent|12.000,00 €','423||prozent|–','424||prozent|–','429||prozent|–']);
    // Über hundert ist es ein Betrag; die übrigen fallen weg, das Ganze bleibt.
    await tippe(page,anteil(page,'423'),'12.500 + 2.500');await page.waitForFunction(()=>document.querySelectorAll('.auf-anteil select')[2].value==='betrag');
    for(const kg of ['429','424'])await page.locator('.auf-zeile .rw-weg[aria-label="KG '+kg+' aus der Aufteilung nehmen"]').click();
    await warte(page,['421|55 %|rest|33.000,00 €','422|20|prozent|12.000,00 €','423|15.000|betrag|15.000,00 €']);assert.match((await page.locator('.auf-fuss .num').innerText()).replace(/\s/g,' '),/60\.000,00 €/);
    const z=page.locator('.ktab .pos.zeile');assert.deepEqual((await z.locator('.ep-kette small').allInnerTexts()).map(t=>t.replace(/\s/g,' ')),['Rest von 60.000,00 €','20 % von 60.000,00 €','Teil von 60.000,00 €']);assert.equal(await page.locator('.ktab .pos.verbunden').count(),2);await foto(page,'aufteilung-1');
    await gespeichert(page,'st.aufteilungen?.length===1&&st.positionen.length===3');const st=await stand(page);assert.deepEqual(st.positionen.map(p=>[p.kg,p.titel,p.betrag,p.kennwert.fundstelle]),[['421','Heizung laut Fachplanung','33000','Kostenbeitrag'],['422','Heizung laut Fachplanung','12000','Kostenbeitrag'],['423','Heizung laut Fachplanung','15000','Kostenbeitrag']]);
    // Das Ganze ändert sich, Prozent und Rest gehen mit; von Teil zu Teil mit einem Klick; die Fundstelle gilt für alle.
    await tippe(page,page.locator('.inspektor [data-key$=":betrag"]'),'80.000');await warte(page,['421|61,25 %|rest|49.000,00 €','422|20|prozent|16.000,00 €','423|15.000|betrag|15.000,00 €']);
    await page.locator('button.auf-titel',{hasText:'Gruppe 422'}).click();await page.locator('.inspektor h2',{hasText:'KG 422'}).waitFor();assert.equal(await page.locator('.auf-zeile[aria-current="true"] .auf-kg').inputValue(),'422');
    await tippe(page,page.locator('.inspektor [data-key$=":kennwert.fundstelle"]'),'Kostenbeitrag 2');await gespeichert(page,'st.positionen.every(p=>p.kennwert.fundstelle==="Kostenbeitrag 2")');
    // Zu viel verteilt: Es steht da, die Summe bleibt die des Ganzen; Unlesbares bleibt im Feld, bis es stimmt.
    await tippe(page,anteil(page,'422'),'90 %');await page.locator('.auf [role="alert"]',{hasText:'Die Anteile ergeben 7.000,00'}).waitFor();await tippe(page,anteil(page,'422'),'viel');
    await page.locator('.auf-zeile.falsch small',{hasText:'Bitte eine Zahl: 20 für 20 %, 12.000 für einen Betrag.'}).waitFor();await tippe(page,anteil(page,'422'),'25');await warte(page,['421|56,25 %|rest|45.000,00 €','422|25|prozent|20.000,00 €','423|15.000|betrag|15.000,00 €']);
    // Rest an einen anderen Teil; der bisherige behält seinen Betrag.
    await page.locator('.auf-anteil select').nth(2).selectOption('rest');await warte(page,['421|45.000|betrag|45.000,00 €','422|25|prozent|20.000,00 €','423|18,75 %|rest|15.000,00 €']);
    await page.click('[data-act="tab"][data-tab="bericht"]');const bericht=(await page.locator('.positionen-b').innerText()).replace(/\s+/g,' ');assert.match(bericht,/25 % von 80\.000,00 € \(mit KG 421, 423\) · Fachplanung · Kostenbeitrag 2/);
    // Aufheben: wieder eine Position in KG 420, mit dem ganzen Betrag
    await page.click('[data-act="tab"][data-tab="positionen"]');await page.click('.pos.zeile .mehr >> nth=0');await page.click('[data-act="auf-heben"]');await page.locator('[data-act="auf-heben"]',{hasText:'Wirklich?'}).click();
    await page.locator('.inspektor h2',{hasText:'KG 420'}).waitFor();await gespeichert(page,'st.positionen.length===1&&!st.aufteilungen.length&&st.positionen[0].kg==="420"&&st.positionen[0].betrag==="80000"');assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Anteile aus eigenen Projekten: ein Klick übernimmt sie, und es steht da, woher sie kommen',async()=>{
  const {ctx,page,fehler}=await kosten();
  try{
    await page.evaluate(()=>{const db=window.__fake.db,v=db.office_kosten_instances[0];const kb=(nr,werte)=>({...v,id:'9'.repeat(8)+'-0000-4000-8000-00000000'+nr,project_id:null,project_number:nr,project_name:'Haus '+nr,is_archived:true,
      state:{...v.state,archiv:{stand:'2022-05-01',dokumentKurz:'KB 05/2022'},positionen:Object.entries(werte).map(([kg,betrag],i)=>({id:'q'+i,kg,titel:'x',modus:'betrag',betrag,kennwert:{art:'annahme'}}))}});
      db.office_kosten_instances.push(kb('2701',{421:'40000',422:'35000',423:'25000'}),kb('2702',{421:'600',422:'400'}))});
    await pauschale(page);await page.click('[data-act="auf-eigene"]');const l=page.locator('.auf-eigene .kg-kind');await l.first().waitFor();
    assert.deepEqual((await l.allInnerTexts()).map(t=>t.replace(/\s+/g,' ')),['Mittel aus 2 Kostenberechnungen 421 50 % · 422 37,5 % · 423 12,5 %','2701 Haus 2701 KB 05/2022 421 40 % · 422 35 % · 423 25 %','2702 Haus 2702 KB 05/2022 421 60 % · 422 40 %']);await foto(page,'aufteilung-2-eigene');
    await l.nth(1).click();await warte(page,['421|40 %|rest|24.000,00 €','422|35|prozent|21.000,00 €','423|25|prozent|15.000,00 €']);await page.locator('.auf',{hasText:'Anteile: 2701 Haus 2701, KB 05/2022.'}).waitFor();
    // Ein Anteil von Hand: Dann stammen sie nicht mehr von dort.
    await tippe(page,anteil(page,'423'),'30');await warte(page,['421|35 %|rest|21.000,00 €','422|35|prozent|21.000,00 €','423|30|prozent|18.000,00 €']);assert.equal(await page.locator('.auf',{hasText:'Anteile: 2701'}).count(),0);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Menge × EP: Die Teile haben eine Menge; wer sie ändert, ändert sie überall, und der nächste Import legt nichts doppelt an',async()=>{
  const {ctx,page,fehler}=await kosten();
  try{
    const einlesen=async()=>{await page.click('.kb-actions [data-act="import"]');await page.setInputFiles('#kbDatei',exportDatei);await page.locator('#kbVorschau tbody tr').nth(4).waitFor();await page.click('#kbUebernehmen')};
    await einlesen();await page.locator('.kb-banner',{hasText:'5 neue'}).waitFor();const id='ac:AW-01:331',p='pos:'+id+':';await page.click('.pos[data-id="'+id+'"] .mehr');
    await tippe(page,page.locator('.inspektor [data-key="'+p+'kennwert.wert"]'),'300');await page.locator('.inspektor .auf-dazu select').selectOption('335');await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='Anteil der KG 335');
    await page.keyboard.type('40');await page.keyboard.press('Tab');await warte(page,['331|60 %|rest|42.975,00 €','335|40|prozent|28.650,00 €']); // 238,75 m² × 180 € und × 120 €
    // Die Menge in der Zeile des zweiten Teils
    const zweiter=await page.evaluate(()=>window.__fake.db&&document.querySelectorAll('.ktab .pos.verbunden')[0]?.dataset.id);await tippe(page,page.locator('.ktab [data-key="pos:'+zweiter+':menge"]'),'2 x 100');
    await warte(page,['331|60 %|rest|36.000,00 €','335|40|prozent|24.000,00 €']);await gespeichert(page,'st.positionen.filter(p=>p.aufteilung&&p.menge==="200"&&p.rechenweg.menge[0].formel==="2 × 100").length===2');
    assert.equal((await stand(page)).positionen.find(x=>x.id===id).modell.menge,'238.75');const vorher=(await stand(page)).positionen.length;await einlesen();await page.locator('.kb-banner',{hasText:'0 neue'}).waitFor();
    await gespeichert(page,'st.importe?.length===2');assert.equal((await stand(page)).positionen.length,vorher);assert.deepEqual((await stand(page)).positionen.filter(x=>x.aufteilung).map(x=>x.menge),['200','200']);
    // Eine Mengenermittlung aus Excel, beim ersten Teil eingefügt: Sie gilt für alle Teile.
    await page.click('.pos[data-id="'+id+'"] .mehr');await page.click('.inspektor [data-act="weg-neu"][data-feld="menge"]');const reihe=page.locator('.inspektor .rw-text').last();await reihe.waitFor();await reihe.focus();
    await reihe.evaluate(el=>{const d=new DataTransfer();d.setData('text/plain','Nordwand\t2\t10,00\t2,50\nSüdwand\t1\t20,00\t2,50');el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))});
    await warte(page,['331|60 %|rest|54.000,00 €','335|40|prozent|36.000,00 €']);await gespeichert(page,'st.positionen.filter(p=>p.aufteilung&&p.menge==="300"&&p.rechenweg.menge.length===3).length===2');assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Telefon: weitere Kostengruppe wählen, Anteil eintippen; nichts ragt über den Rand',async()=>{
  const {ctx,page,fehler}=await kosten({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
  try{
    await pauschale(page);await page.locator('.inspektor .auf-dazu select').selectOption('422');await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='Anteil der KG 422');
    await page.keyboard.type('12.000');await page.keyboard.press('Tab');await warte(page,['420|80 %|rest|48.000,00 €','422|12.000|betrag|12.000,00 €']);
    assert.equal(await page.locator('.inspektor').evaluate(e=>e.scrollWidth<=e.clientWidth),true);await page.locator('.auf').scrollIntoViewIfNeeded();await foto(page,'aufteilung-3-telefon');
    // Bei zwei Teilen ist der andere der Rest: 30 % hier heißen 70 % dort.
    await tippe(page,anteil(page,'420'),'30');await warte(page,['420|30|prozent|18.000,00 €','422|70 %|rest|42.000,00 €']);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
