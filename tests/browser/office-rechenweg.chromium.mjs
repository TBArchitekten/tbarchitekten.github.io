// Rechnen im Feld im echten Browser (29.12.2026), synthetischer Supabase, kein Netz, erfundene Zahlen.
// Kostenberechnung: eine Rechnung statt der Zahl eintragen, im Feld steht das Ergebnis und mit dem Cursor darin die Rechnung; eine unfertige bleibt stehen, es gilt
// weiter die alte Zahl; die Mengenermittlung Zeile für Zeile, auch aus Excel eingefügt; Bericht; der nächste Import lässt die eigene Menge stehen. Telefon: Rechenzeichen
// unter dem Feld. Leistungsverzeichnis: dasselbe in der Zeile und darunter. Bildschirmfotos nur mit FOTOS=<Ordner>.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';

const require=createRequire(import.meta.url),L=require('../../lv-kern.js');
const root=fileURLToPath(new URL('../../',import.meta.url)),lies=f=>fs.readFileSync(new URL('./fixtures/'+f,import.meta.url),'utf8');
const KB=lies('fake-supabase-kosten.js'),LV=lies('fake-supabase-vergaben.js'),exportDatei=fileURLToPath(new URL('../fixtures/kosten-archicad-beispiel.xlsx',import.meta.url));
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{const file=path.join(root,decodeURIComponent(req.url.split('?')[0]));if(!file.startsWith(root)){res.writeHead(403);res.end();return}
  fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)})}).listen(0);
const browser=await chromium.launch({headless:true});
test.after(async()=>{await browser.close();server.close()});
const foto=async(page,name)=>{if(process.env.FOTOS)await page.screenshot({path:path.join(process.env.FOTOS,name+'.png')})};

async function seite(datei,fake,{kontext={viewport:{width:1500,height:1000}},vorgaben={}}={}){
  const ctx=await browser.newContext(kontext);await ctx.addInitScript(v=>{for(const [k,w] of Object.entries(v))window[k]=w},vorgaben);
  const page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));await page.route(/supabase\.co/,r=>r.abort());
  await page.goto(`http://localhost:${server.address().port}/${datei}`);return {ctx,page,fehler};
}
async function kosten(opt){
  const s=await seite('kostenberechnung.html',KB,opt);await s.page.click('[data-act="neu"]');await s.page.locator('#kbNeu button[type="submit"]').click();
  await s.page.waitForURL(/kostenberechnung\.html\?id=/);await s.page.locator('h1',{hasText:'Testhaus'}).waitFor();return s;
}
const einlesen=async page=>{await page.click('.kb-actions [data-act="import"]');await page.setInputFiles('#kbDatei',exportDatei);await page.locator('#kbVorschau tbody tr').nth(4).waitFor()};
const position=(page,id)=>page.evaluate(id=>window.__fake.db.office_kosten_instances[0].state.positionen.find(p=>p.id===id),id);
const wartePosition=(page,id,f,arg)=>page.waitForFunction(([id,f,arg])=>{const p=window.__fake.db.office_kosten_instances[0].state.positionen.find(p=>p.id===id);return p&&new Function('p','arg','return '+f)(p,arg)},[id,f,arg]);
const feld=(page,key)=>page.locator('.inspektor [data-key="'+key+'"]');
// Den ganzen Inhalt ersetzen, wie mit der Tastatur; page.fill() markiert vor dem Fokus, und mit ihm wechselt hier der Inhalt.
async function tippe(page,ziel,text){await ziel.focus();await page.keyboard.press('ControlOrMeta+A');await page.keyboard.insertText(text)}
async function einfuegen(ziel,text){await ziel.focus();await ziel.evaluate((el,t)=>{const d=new DataTransfer();d.setData('text/plain',t);el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))},text)}

test('Kostenberechnung: rechnen im Feld, Mengenermittlung, Bericht; der nächste Import lässt die eigene Menge stehen',async()=>{
  const {ctx,page,fehler}=await kosten();
  try{
    await einlesen(page);await page.click('#kbUebernehmen');await page.locator('.kb-banner',{hasText:'Import übernommen: 5 neue'}).waitFor();
    const id='ac:AW-01:331',k='pos:'+id+':',m='weg:'+id+':menge:';
    await page.click('.pos[data-id="'+id+'"] .mehr');
    // Eine Rechnung statt der Zahl: Das Ergebnis steht im Feld, die Rechnung darunter; die Zahl des Modells bleibt sichtbar.
    await feld(page,k+'menge').fill('2 x (12,50 + 8,20) x 2,75 - 3 x 1,01 x 2,13');await page.keyboard.press('Tab');
    await page.locator('.inspektor .rw-formel',{hasText:'2 × (12,50 + 8,20) × 2,75 − 3 × 1,01 × 2,13'}).waitFor();
    assert.equal(await feld(page,k+'menge').inputValue(),'107,396');assert.match(await page.locator('.inspektor .hinweis',{hasText:'Menge von Hand'}).innerText(),/Im Modell stehen 238,75 m² \(\+131,354 m²\)/);
    await wartePosition(page,id,'p.menge==="107.396"&&p.mengenquelle.art==="manuell"&&p.modell.menge==="238.75"');
    // In der Zeile der Tabelle: Wer hineinklickt, sieht die Rechnung; wer nichts ändert, ändert nichts.
    const zelle=page.locator('.ktab [data-key="'+k+'menge"]');assert.equal(await zelle.inputValue(),'107,396');await zelle.focus();assert.match(await zelle.inputValue(),/^2 × \(12,50/);
    const rev=await page.evaluate(()=>window.__fake.db.office_kosten_instances[0].server_revision);await zelle.evaluate(e=>e.blur());assert.equal(await zelle.inputValue(),'107,396');
    // Mit dem Tabulator hinein und sofort getippt: Die Ziffer ersetzt die ganze Rechnung; sie hängt sich nicht an und ersetzt auch nicht nur ihren Anfang.
    await page.locator('.ktab [data-key="'+k+'ort"]').focus();await page.keyboard.press('Tab');await page.keyboard.type('7');assert.equal(await zelle.inputValue(),'7');
    await zelle.evaluate(e=>{e.value=e.defaultValue;e.blur()});assert.equal(await zelle.inputValue(),'107,396');
    // Unfertig: Sie bleibt im Feld stehen, es gilt weiter die alte Zahl; Escape verwirft sie.
    await tippe(page,feld(page,k+'menge'),'12,5 x');await page.keyboard.press('Tab');await page.locator('.inspektor .feld.falsch [role="alert"]').waitFor();
    assert.equal(await page.locator('.inspektor .feld.falsch [role="alert"]').innerText(),'Nach «×» fehlt eine Zahl. Es gilt weiter 107,396.');assert.equal(await feld(page,k+'menge').inputValue(),'12,5 x');
    assert.equal((await position(page,id)).menge,'107.396');await page.keyboard.press('Escape');await page.locator('.inspektor .feld.falsch').waitFor({state:'detached'});assert.equal(await page.locator('.inspektor').count(),1,'Escape verwirft erst die Rechnung');
    assert.equal(await page.evaluate(()=>window.__fake.db.office_kosten_instances[0].server_revision),rev,'gespeichert wurde nichts');

    // Mengenermittlung: Enter führt von der Bezeichnung zur Rechnung und in die nächste Zeile
    await page.click('.inspektor [data-act="weg-neu"]');await feld(page,m+'1:text').waitFor();await page.waitForFunction(k=>document.activeElement?.dataset?.key===k,m+'1:text');
    await page.keyboard.type('Abzug Tür');await page.keyboard.press('Enter');await page.waitForFunction(k=>document.activeElement?.dataset?.key===k,m+'1:formel');
    await page.keyboard.type('-1,01*2,13');await page.keyboard.press('Enter');await page.waitForFunction(k=>document.activeElement?.dataset?.key===k,m+'2:text');
    // Die Rechnung gleich in der Bezeichnung: Sie wandert in ihr Feld.
    await page.keyboard.type('Giebel 12,5*3,2/2');await page.keyboard.press('Tab');await page.waitForFunction(k=>document.querySelector('.inspektor [data-key="'+k+'"]')?.value==='12,5 × 3,2 ÷ 2',m+'2:formel');
    assert.equal(await feld(page,m+'2:text').inputValue(),'Giebel');assert.deepEqual((await page.locator('.rw-ergebnis').allInnerTexts()).map(x=>x.trim()),['107,396','−2,151','20']);
    assert.equal(await feld(page,k+'menge').inputValue(),'125,245');assert.equal(await feld(page,k+'menge').getAttribute('readonly'),'','die Summe ändert man in ihren Zeilen');
    assert.match(await page.locator('.ktab .pos[data-id="'+id+'"] .ep-kette').first().innerText(),/125,245\s*3 Zeilen/);
    // Unten arbeiten, ohne dass die Details nach oben springen; eine lange Rechnung steht ganz da
    const tiefe=await page.locator('.inspektor').evaluate(e=>e.scrollTop);assert.ok(tiefe>100,'gerollt: '+tiefe);await feld(page,m+'1:formel').fill('−2 × 1,01 × 2,13');await page.keyboard.press('Tab');await page.waitForFunction(()=>[...document.querySelectorAll('.rw-ergebnis')][1]?.textContent==='−4,303');
    assert.ok(Math.abs(await page.locator('.inspektor').evaluate(e=>e.scrollTop)-tiefe)<80,'die Details springen nach oben');
    const lang=await feld(page,m+'0:formel').evaluate(e=>[e.scrollHeight,e.clientHeight,e.scrollWidth,e.clientWidth]);assert.ok(lang[0]<=lang[1]+2&&lang[2]<=lang[3],'abgeschnitten: '+lang);await foto(page,'rechenweg-1-details');
    // Aus Excel eingefügt: jede Zeile eine Zeile, das Ergebnis der letzten Spalte fällt weg
    await page.click('.inspektor [data-act="weg-zeile"]');await feld(page,m+'3:text').waitFor();await einfuegen(feld(page,m+'3:text'),'Gaube\t2\t1,50\t2,00\t6,00\nLoggia\t1\t3,00\t2,75\t-8,25');
    await page.locator('.kb-banner',{hasText:'2 Zeilen eingefügt.'}).waitFor();assert.deepEqual(await page.locator('.rw-rechnung').evaluateAll(l=>l.slice(3).map(x=>x.value)),['2 × 1,50 × 2,00','−1 × 3,00 × 2,75']);
    await wartePosition(page,id,'p.menge===arg&&p.rechenweg.menge.length===5','120.843');

    // Bericht: auf Wunsch mit der Mengenermittlung
    await page.click('.tab[data-tab="bericht"]');assert.equal(await page.locator('.kb-mengen').count(),0);await page.check('[data-bericht-mengen]');const t=page.locator('.kb-mengen');await t.waitFor();
    assert.match((await t.innerText()).replace(/\s+/g,' '),/331 AW-01 · KS 17,5 \+ WDVS 16 120,843 m².*Abzug Tür −2 × 1,01 × 2,13 −4,303.*Loggia −1 × 3,00 × 2,75 −8,25/);

    // Noch einmal einlesen: Die Vorschau sagt es, die eigene Menge bleibt; mit einem Klick kommt sie wieder aus dem Modell
    await einlesen(page);assert.match(await page.locator('#kbVorschau').innerText(),/Kennwerte bleiben unverändert; eine von Hand geänderte Menge bleibt, wie sie ist\./);
    await page.click('#kbUebernehmen');await page.locator('.kb-banner',{hasText:'0 neue, 4 aktualisierte Positionen; eine von Hand geänderte Menge bleibt'}).waitFor();assert.equal((await position(page,id)).menge,'120.843');
    await page.click('.pos[data-id="'+id+'"] .mehr');await page.click('.inspektor [data-act="modell-menge"]');await page.locator('.kb-banner',{hasText:'Die Menge kommt wieder aus dem Modell: 238,75 m².'}).waitFor();
    await wartePosition(page,id,'p.menge==="238.75"&&p.mengenquelle.art==="archicad"&&!p.modell&&!p.rechenweg');

    // Pauschale: Beträge zusammenzählen
    await page.click('.inspektor [data-act="modus"][data-wert="betrag"]');await feld(page,k+'betrag').fill('29.000 + 26.000 + 35.600');await page.keyboard.press('Tab');await page.waitForFunction(k=>document.querySelector('.inspektor [data-key="'+k+'"]')?.value==='90.600',k+'betrag');
    await wartePosition(page,id,'p.betrag==="90600"&&p.rechenweg.betrag[0].formel===arg','29.000 + 26.000 + 35.600');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Telefon: Unter dem Feld liegen die Rechenzeichen, die der Zifferntastatur fehlen; die Seite wird nicht breiter',async()=>{
  const {ctx,page,fehler}=await kosten({kontext:{viewport:{width:390,height:844},hasTouch:true,isMobile:true}});
  try{
    await page.click('.tab[data-tab="positionen"]');await page.locator('.pos.kgz[data-kg="331"] .bez-link').click();await page.locator('.inspektor [data-act="pos-neu"]').first().click();
    const menge=page.locator('.inspektor [data-key$=":menge"]');await menge.tap();const tasten=page.locator('.rw-tasten button');await tasten.first().waitFor();assert.deepEqual(await tasten.allInnerTexts(),['×','+','−','÷','(',')']);
    await page.keyboard.type('12,5');await tasten.filter({hasText:'×'}).tap();assert.equal(await page.evaluate(()=>document.activeElement?.matches('[data-rechnet]')),true,'der Cursor bleibt im Feld');await page.keyboard.type('2,75');assert.equal(await menge.inputValue(),'12,5×2,75');
    const h=await tasten.first().evaluate(e=>e.getBoundingClientRect().height);assert.ok(h>=40,'zu klein für den Finger: '+h);await foto(page,'rechenweg-2-telefon');
    await page.locator('.inspektor [data-key$=":ort"]').tap();await page.waitForFunction(()=>document.querySelector('.inspektor [data-key$=":menge"]')?.value==='34,375');assert.equal(await page.locator('.rw-tasten').count(),0);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Querscrollen');assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Leistungsverzeichnis: rechnen in der Zeile, Mengenermittlung darunter; eine unfertige Rechnung lässt die alte Menge gelten',async()=>{
  const lv={...L.leer({titel:'Rohbau',ve:'01'}),stand:'2026-12-29',bereiche:[{id:'t1',oz:'01',titel:'Wände',positionen:[{id:'p1',oz:'0010',kurztext:'Mauerwerk',langtext:'',menge:'10',einheit:'m²',art:'normal',ep:'100'},{id:'p2',oz:'0020',kurztext:'Sturz',langtext:'',menge:'4',einheit:'St',art:'normal',ep:'50'}]}]};
  const {ctx,page,fehler}=await seite('lv.html?id=77777777-7777-4777-8777-777777777777',LV,{vorgaben:{__vgVergabe:{schema:'tba.office.vergabe.v1',lv,angebote:[],vergabe:{}}}});
  const p1=()=>page.evaluate(()=>window.__fake.db.office_vergaben[0].state.lv.bereiche[0].positionen[0]),warte=(f,arg)=>page.waitForFunction(([f,arg])=>new Function('p','arg','return '+f)(window.__fake.db.office_vergaben[0].state.lv.bereiche[0].positionen[0],arg),[f,arg]);
  try{
    await page.locator('h1',{hasText:'Rohbau'}).waitFor();await page.click('[data-act="bearbeiten"]');const menge=page.locator('[data-lv-pos="p1"][data-k="menge"]');await menge.waitFor();
    await menge.fill('2 x 12,50 x 2,75');await page.keyboard.press('Tab');await page.waitForFunction(()=>document.querySelector('[data-lv-pos="p1"][data-k="menge"]')?.value==='68,75');await warte('p.menge==="68.75"&&p.rechenweg.menge[0].formel===arg','2 × 12,50 × 2,75');
    assert.match(await page.locator('tr[data-id="p1"] .c-gp').innerText(),/6\.875,00/);await menge.focus();assert.equal(await menge.inputValue(),'2 × 12,50 × 2,75');await menge.evaluate(e=>e.blur());assert.equal(await menge.inputValue(),'68,75');
    // Beim Tippen gilt nie ein Stück der Rechnung: «7» allein wäre schon eine Zahl.
    await menge.focus();await menge.fill('');await page.keyboard.type('7 x',{delay:15});await page.keyboard.press('Tab');await page.locator('.ps-meldung',{hasText:'Menge «7 x»: Nach «×» fehlt eine Zahl. Es gilt weiter 68,75.'}).waitFor();
    assert.equal(await menge.inputValue(),'7 x');await warte('p.menge==="68.75"&&p.rechenweg.menge.length===1');await menge.fill('1.250');await page.keyboard.press('Tab');await warte('p.menge==="1250"&&!p.rechenweg');
    // Die Zeilen darunter
    await page.click('[data-lv-weg="auf"][data-id="p1"]');const z=(i,s)=>page.locator('[data-lv-zeile="p1"][data-i="'+i+'"][data-s="'+s+'"]');await z(1,'text').waitFor();assert.equal(await z(0,'formel').inputValue(),'1.250');
    await z(0,'formel').fill('12,50 x 2,75');await page.keyboard.press('Enter');await page.waitForFunction(()=>document.activeElement?.dataset?.i==='1');await page.keyboard.type('Abzug Fenster');await page.keyboard.press('Enter');await page.waitForFunction(()=>document.activeElement?.dataset?.s==='formel');
    await page.keyboard.type('-3*1,01*2,13');await page.keyboard.press('Enter');await z(2,'text').waitFor();await einfuegen(z(2,'text'),'Ost\t1\t8,20\t2,75\t22,55\nWest\t1\t8,20\t2,75\t22,55');await z(3,'formel').waitFor();
    await warte('p.menge==="73.021"&&p.rechenweg.menge.length===4');assert.equal(await page.locator('[data-lv-pos="p1"][data-k="menge"]').inputValue(),'73,021');assert.equal(await page.locator('[data-lv-pos="p1"][data-k="menge"]').getAttribute('readonly'),'');await foto(page,'rechenweg-3-lv');
    await page.click('[data-lv-weg="weg"][data-i="3"]');await warte('p.menge==="50.471"&&p.rechenweg.menge.length===3');
    await page.click('[data-lv-weg="loesen"]');assert.equal(await page.locator('[data-lv-weg="loesen"]').innerText(),'Wirklich? Die Zeilen gehen verloren.');await page.click('[data-lv-weg="loesen"]');await warte('p.menge==="50.471"&&!p.rechenweg');
    assert.equal((await p1()).kurztext,'Mauerwerk');assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
