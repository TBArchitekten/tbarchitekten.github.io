// Kostenberechnung im echten Chromium mit synthetischem Supabase (21.11.2026). Kein Netz, keine Produktion.
// Ablauf wie im Büro: Muster übernehmen → Mengen aus Archicad (Testexport) → Kennwert mit Herkunft →
// Regionalfaktor (Tippfehler wird abgefangen) → Rezept → Vergleich → Bericht und Stand festhalten.
// Dazu: Muster nur ansehen, Konflikt beim Speichern, und die Seite auf dem iPhone ohne Querscrollen.
// Bildschirmfotos nur, wenn KOSTEN_FOTOS auf einen Ordner zeigt.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {haus,kennung} from '../fixtures/ifc-haus.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const fake=fs.readFileSync(new URL('./fixtures/fake-supabase-kosten.js',import.meta.url),'utf8');
const exportDatei=fileURLToPath(new URL('../fixtures/kosten-archicad-beispiel.xlsx',import.meta.url));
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
const FOTOS=process.env.KOSTEN_FOTOS||'';
const foto=async(page,name)=>{if(FOTOS)await page.screenshot({path:path.join(FOTOS,name+'.png'),fullPage:true})};
const adresse=p=>`http://localhost:${server.address().port}/${p}`;

async function oeffne(viewport={width:1440,height:1000}){
  const ctx=await browser.newContext({viewport,deviceScaleFactor:1});
  const page=await ctx.newPage();
  const fehler=[];
  page.on('pageerror',e=>fehler.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co/,r=>r.abort());
  await page.goto(adresse('kostenberechnung.html'));
  await page.locator('h1',{hasText:'Kostenberechnungen'}).waitFor();
  return {ctx,page,fehler};
}
async function anlegen(page){
  await page.click('[data-act="neu"]');
  const dlg=page.locator('#kbNeu');await dlg.waitFor();
  await dlg.locator('button[type="submit"]').click();
  await page.waitForURL(/kostenberechnung\.html\?id=/);
  await page.locator('h1',{hasText:'Testhaus'}).waitFor();
}
const gespeichert=page=>page.waitForFunction(()=>/^gespeichert · Revision \d+$/.test(document.getElementById('kbSave')?.textContent||''));
const stand=page=>page.evaluate(()=>window.__fake.db.office_kosten_instances[0]);

test('Ablauf: anlegen, Mengen aus Archicad, Kennwert mit Herkunft, Vergleich, Bericht',async()=>{
  const {ctx,page,fehler}=await oeffne();
  try{
    // Liste: das Muster nur zur Ansicht; anlegen nur für aktive Projekte.
    assert.equal(await page.locator('.liste .card h2',{hasText:'Kostenberechnung LPH 3'}).count(),1);
    await foto(page,'1-liste');
    await page.click('[data-act="neu"]');
    const optionen=await page.locator('#kbNeu select[name="projekt"] option').allTextContents();
    assert.deepEqual(optionen,['T-01 · Testhaus'],'ein archiviertes Projekt wird zum Anlegen angeboten');
    await page.click('#kbNeu [data-dlg="zu"]');
    await anlegen(page);
    const angelegt=await stand(page);
    assert.equal(angelegt.owner_id,'11111111-1111-4111-8111-111111111111');
    assert.equal(angelegt.template_version,'1.0');
    assert.match(angelegt.state.kostenstand,/^\d{4}-Q[1-4]$/);

    // Übersicht: vier Karten, vorläufig, KG 300 aufgeklappt, was noch fehlt.
    assert.equal(await page.locator('.sum .card').count(),4);
    assert.equal(await page.locator('.sum .chip',{hasText:'vorläufig'}).count(),1);
    assert.ok(await page.locator('.row.sub',{hasText:'Gruppe 390'}).count()>=1,'KG 300 ist nicht aufgeklappt');
    assert.ok(await page.locator('.todo').count()>=5);
    await foto(page,'2-uebersicht-leer');

    // Mengen aus Archicad.
    await page.click('.kb-actions [data-act="import"]');
    await page.setInputFiles('#kbDatei',exportDatei);
    await page.locator('#kbVorschau tbody tr').nth(4).waitFor();
    assert.equal(await page.locator('#kbVorschau tbody tr').count(),5);
    assert.match(await page.locator('#kbVorschau').textContent(),/7 Zeilen gelesen, 5 Gruppen, 2 Zeilen ohne Kostengruppe übersprungen/);
    await foto(page,'3-import-vorschau');
    await page.click('#kbUebernehmen');
    await page.locator('.kb-banner',{hasText:'Import übernommen: 5 neue'}).waitFor();
    await gespeichert(page);
    let s=await stand(page);
    assert.equal(s.server_revision,2);
    assert.equal(s.state.positionen.find(p=>p.id==='ac:AW-01:331').menge,'238.75');
    assert.equal(s.state.positionen.find(p=>p.id==='ac:DE-01:351').menge,'182.4');

    // Kennwert aus dem BKI-Buch: brutto, Fundstelle, Herkunftskette.
    await page.click('.pos[data-id="ac:AW-01:331"] .mehr');
    const k='pos:ac:AW-01:331:';
    await page.selectOption(`.panel [data-key="${k}kennwert.art"]`,'bki');
    await page.fill(`.panel [data-key="${k}kennwert.wert"]`,'250');
    // Direkt auf den nächsten Knopf: der Klick darf nicht verloren gehen.
    await page.click(`.panel [data-key="${k}kennwert.fundstelle"]`);
    await page.fill(`.panel [data-key="${k}kennwert.fundstelle"]`,'BKI Bauelemente, S. 120');
    await page.click('.tab[data-tab="quellen"]');
    assert.equal(await page.locator('.tab[aria-selected="true"]').textContent(),'Quellen','der erste Klick nach der Eingabe ging verloren');
    await page.waitForFunction(()=>window.__fake.db.office_kosten_instances[0].state.positionen.find(p=>p.id==='ac:AW-01:331').kennwert.fundstelle==='BKI Bauelemente, S. 120');
    s=await stand(page);
    const kw=s.state.positionen.find(p=>p.id==='ac:AW-01:331').kennwert;
    assert.deepEqual([kw.art,kw.wert,kw.fundstelle],['bki','250','BKI Bauelemente, S. 120']);

    // Regionalfaktor: «1.045» wäre deutsch 1045 und wird abgefangen; «1,045» gilt.
    await page.fill('[data-key="st:regionalfaktor.wert"]','1.045');
    await page.press('[data-key="st:regionalfaktor.wert"]','Tab');
    await page.locator('.kb-banner',{hasText:'Den Regionalfaktor als Faktor eingeben'}).waitFor();
    assert.equal((await stand(page)).state.regionalfaktor.wert,'');
    await page.fill('[data-key="st:regionalfaktor.wert"]','1,045');
    await page.press('[data-key="st:regionalfaktor.wert"]','Tab');
    await page.waitForFunction(()=>window.__fake.db.office_kosten_instances[0].state.regionalfaktor.wert==='1.045');
    // Rezept für die Außenwand vorschlagen und neu einlesen: 331 bleibt mit Kennwert, 335 und 336 kommen dazu.
    await page.click('[data-act="rezept-vorschlag"][data-typ="AW-01"]');
    await page.locator('.kb-banner',{hasText:'Rezept für AW-01 angelegt'}).waitFor();
    await foto(page,'4-quellen');
    await page.click('.kb-actions [data-act="import"]');
    await page.setInputFiles('#kbDatei',exportDatei);
    await page.locator('#kbVorschau',{hasText:'Rezept: 331, 335, 336'}).waitFor();
    await page.click('#kbUebernehmen');
    await page.locator('.kb-banner',{hasText:'Import übernommen: 2 neue, 5 aktualisierte'}).waitFor();
    await gespeichert(page);
    s=await stand(page);
    assert.deepEqual(s.state.positionen.filter(p=>p.id.startsWith('ac:AW-01:')).map(p=>p.id).sort(),['ac:AW-01:331','ac:AW-01:335','ac:AW-01:336']);
    assert.equal(s.state.positionen.find(p=>p.id==='ac:AW-01:331').kennwert.wert,'250');

    // 238,75 m² × (250 ÷ 1,19 × 1,045 = 219,54 €/m²) = 52.415,18 €.
    await page.click('.pos[data-id="ac:AW-01:331"] .mehr');
    const panel=page.locator('.panel');
    assert.match(await panel.textContent(),/238,75 m² × 219,54 € = 52\.415,18 € netto/);
    assert.match(await panel.textContent(),/Herkunft des KennwertsBKI-Buch/);
    assert.match(await panel.textContent(),/ohne Umsatzsteuer÷ 1,19 = 210,08 €/);
    assert.match(await panel.textContent(),/Regionalfaktor× 1,045 = 219,54 €/);
    await foto(page,'5-positionen');

    // Vergleich: Kostenschätzung 300 eintragen; die Abweichung braucht eine Ursache.
    await page.click('.tab[data-tab="vergleich"]');
    await page.fill('[data-key="ks:300"]','40.000');
    await page.press('[data-key="ks:300"]','Tab');
    await page.waitForFunction(()=>window.__fake.db.office_kosten_instances[0].state.kostenschaetzung['300']==='40000');
    assert.match(await page.locator('.kb-table tbody tr',{hasText:'Gruppe 300'}).textContent(),/40\.000|\+|−/);
    await foto(page,'6-vergleich');
    await page.click('.tab[data-tab="uebersicht"]');
    assert.ok(await page.locator('.todo',{hasText:'Abweichung zur Kostenschätzung ohne Ursache'}).count()===1);
    assert.ok(await page.locator('.todo',{hasText:'Zuschlag'}).count()===0,'Zuschlag gemeldet, obwohl keine Heinze-Position');
    await foto(page,'7-uebersicht');

    // Bericht und Stand.
    await page.click('.kb-actions [data-tab="bericht"]');
    const bericht=page.locator('#kbBericht');
    for(const t of ['Kostenberechnung nach DIN 276:2018-12','Testhaus','Zusammenstellung, 1. Ebene','Positionen','Vergleich mit der Kostenschätzung','Quellen','BKI-Buch: BKI Bauelemente, S. 120'])
      assert.ok((await bericht.textContent()).includes(t),'fehlt im Bericht: '+t);
    await page.fill('#kbStand input[name="label"]','Stand zur Kostenbesprechung');
    await page.click('#kbStand button[value="festhalten"]');
    await page.locator('.kb-stand',{hasText:'Stand zur Kostenbesprechung'}).waitFor();
    const version=await page.evaluate(()=>window.__fake.db.office_kosten_versions[0]);
    assert.equal(version.label,'Stand zur Kostenbesprechung');
    assert.equal(version.server_revision,(await stand(page)).server_revision);
    await foto(page,'8-bericht');
    assert.deepEqual(fehler,[],'Fehler auf der Seite');
  }finally{await ctx.close()}
});

test('Aus dem Reiter eines Projekts: ?neu= öffnet «Anlegen» mit diesem Projekt, ohne Hinweistext',async()=>{
  const ctx=await browser.newContext({viewport:{width:1440,height:1000},deviceScaleFactor:1});
  const page=await ctx.newPage();const fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co/,r=>r.abort());
  try{
    await page.goto(adresse('kostenberechnung.html?neu=22222222-2222-4222-8222-222222222222'));
    const dlg=page.locator('#kbNeu');await dlg.waitFor();
    assert.equal(await dlg.locator('select[name="projekt"]').inputValue(),'22222222-2222-4222-8222-222222222222');
    assert.equal(await dlg.locator('p.meta',{hasText:'Ansehen kann'}).count(),0,'kein Hinweistext im Dialog (Gari, 24.11.2026)');
    assert.equal(new URL(page.url()).search,'','neu einmal: das Neuladen öffnet den Dialog nicht wieder');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

// Als Reiter in Work (Gari, 24.11.2026): die Seite läuft in einem Rahmen der App. Sie leiht die Brücke der App (in der
// iPhone-App nimmt die Brücke nur den Hauptrahmen an), zeigt keinen Rücksprung-Link, meldet ein abgebrochenes Anlegen
// und speichert auf Zuruf, bevor Work den Rahmen schließt.
const rahmenSeite=`<!doctype html><html lang="de"><body style="margin:0"><script>
window.__nachrichten=[];window.__bruecke=[];
addEventListener('message',e=>{if(e.origin===location.origin)window.__nachrichten.push(e.data)});
window.WINDOW_NATIVE={available:true,version:1,call:async(type)=>{window.__bruecke.push(type);
  if(type==='session.get')return {v:1,ok:true,session:{access_token:'fake',expires_at:Math.floor(Date.now()/1000)+3600,
    user:{id:'11111111-1111-4111-8111-111111111111',email:'test@fixture.invalid'}}};
  return {v:1,ok:true}}};
</script><iframe id="f" style="width:1300px;height:900px;border:0" src="/kostenberechnung.html?neu=22222222-2222-4222-8222-222222222222"></iframe></body></html>`;
test('Als Reiter in Work: Sitzung über die App, kein Rücksprung, Abbrechen gemeldet, Speichern auf Zuruf',async()=>{
  const ctx=await browser.newContext({viewport:{width:1320,height:940},deviceScaleFactor:1});
  const page=await ctx.newPage();const fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co/,r=>r.abort());
  await page.route(/\/__rahmen__\.html$/,r=>r.fulfill({contentType:'text/html',body:rahmenSeite}));
  try{
    await page.goto(adresse('__rahmen__.html'));
    const f=page.frameLocator('#f');
    const rahmen=()=>page.frames().find(x=>/kostenberechnung\.html/.test(x.url()));
    await f.locator('#kbNeu').waitFor();
    assert.equal(await f.locator('#kbNeu select[name="projekt"]').inputValue(),'22222222-2222-4222-8222-222222222222');
    assert.deepEqual(await rahmen().evaluate(()=>[document.documentElement.classList.contains('im-reiter'),!!window.WINDOW_NATIVE?.available]),[true,true]);
    assert.ok((await page.evaluate(()=>window.__bruecke)).includes('session.get'),'die Sitzung kommt über die Brücke der App');
    assert.equal(await f.locator('.liste').count(),0,'hinter dem Dialog keine Liste aller Projekte');
    await f.locator('#kbNeu [data-dlg="zu"]').click();
    await page.waitForFunction(()=>window.__nachrichten.length===1);
    assert.deepEqual(await page.evaluate(()=>window.__nachrichten),[{tbaOfficeTool:'abgebrochen'}]);
    // Anlegen: die Seite öffnet die neue Kostenberechnung im Rahmen, ohne «‹ Kostenberechnungen».
    await rahmen().evaluate(()=>{setTimeout(()=>location.assign('/kostenberechnung.html?neu=22222222-2222-4222-8222-222222222222'))});
    await f.locator('#kbNeu button[type="submit"]').click();
    // Im Reiter gibt es keine Überschrift mehr (B2): die Werkzeugzeile zeigt, dass die Kostenberechnung offen ist.
    await f.locator('.kb-zeile').waitFor();
    assert.match(rahmen().url(),/kostenberechnung\.html\?id=/);
    assert.equal(await f.locator('.kb-back').count(),0,'kein Rücksprung-Link im Reiter');
    // Im Reiter steht das Projekt schon in Work (Gari, 24.11.2026), und seit B2 (27.11.2026) gibt es nur eine Werkzeugzeile:
    // Ansichten, knappe Angaben (voll im Tooltip), Speicherstand, «Mengen aus Archicad» und «?» für die Anleitung.
    assert.equal(await f.locator('.kb-head').count(),0,'keine Kopfzeile');
    await f.locator('.kb-zeile .tabs').waitFor();
    assert.match(await f.locator('.kb-zeile-info').textContent(),/^Kostenberechnung · DIN 276/);
    assert.match(await f.locator('.kb-zeile-info').getAttribute('title'),/T-01 · Kostenberechnung · DIN 276/);
    const zeile=await f.locator('.kb-zeile').evaluate(z=>[...z.children].filter(e=>e.offsetWidth).map(e=>Math.round(e.getBoundingClientRect().top+e.getBoundingClientRect().height/2)));
    assert.ok(Math.max(...zeile)-Math.min(...zeile)<=8,'eine Zeile: '+zeile.join(', '));
    assert.equal(await f.locator('.kb-zeile .kb-hilfe').getAttribute('href'),'./kostenberechnung-hilfe.html');
    assert.deepEqual(await page.evaluate(()=>window.__nachrichten),[{tbaOfficeTool:'abgebrochen'}],'Anlegen ist kein Abbruch');
    assert.deepEqual(await rahmen().evaluate(()=>[window.TBA_OFFICE_TOOL.revision(),window.TBA_OFFICE_TOOL.pending()]),[1,false]);
    // Eine Änderung steht aus; Work ruft flush, bevor es den Rahmen schließt: gespeichert, nichts mehr offen.
    await f.locator('.tab[data-tab="quellen"]').click();
    await f.locator('[data-key="st:bezug.BGF"]').fill('412,5');
    await f.locator('[data-key="st:bezug.BGF"]').press('Tab');
    assert.equal(await rahmen().evaluate(()=>window.TBA_OFFICE_TOOL.pending()),true);
    await rahmen().evaluate(()=>window.TBA_OFFICE_TOOL.flush());
    assert.deepEqual(await rahmen().evaluate(()=>[window.TBA_OFFICE_TOOL.revision(),window.TBA_OFFICE_TOOL.pending(),
      window.__fake.db.office_kosten_instances[0].state.bezug.BGF]),[2,false,'412.5']);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

// Gari, 24.11.2026: eine neue Kostenberechnung zeigte 14 % Vollständigkeit, ohne dass etwas geklärt war; und der
// Kostenstand ließ Quartale wählen, für die es noch nichts gibt.
test('Vollständigkeit ohne Vorbelegung des Musters; bestätigen zählt; Kostenstand höchstens das laufende Quartal',async()=>{
  const {ctx,page,fehler}=await oeffne();
  try{
    await anlegen(page);
    const stand=async()=>{const t=await page.locator('.sum .card',{hasText:'Vollständigkeit'}).textContent();
      const m=t.match(/(\d+)\s*%.*?(\d+) von (\d+) Kostengruppen geklärt(?:(\d+) weitere vom Muster als «entfällt» vorbelegt, nicht mitgezählt\.)?/s);
      return m?m.slice(1).map(Number):t};
    const neu=await stand();
    assert.deepEqual(neu.slice(0,2),[0,0],'neu: 0 % und nichts geklärt, nicht '+JSON.stringify(neu));
    assert.ok(neu[3]>0,'die Vorbelegung steht als Hinweis da');
    // Eine ältere Kostenberechnung ohne Marke: beim Laden erkannt, solange der Eintrag dem Muster entspricht.
    await page.evaluate(()=>{for(const g of Object.values(window.__fake.db.office_kosten_instances[0].state.gruppen))delete g.vorbelegt;window.__fake.sichern()});
    await page.reload();await page.locator('h1',{hasText:'Testhaus'}).waitFor();
    assert.deepEqual(await stand(),neu);
    // Quellen: der Kostenstand reicht bis zum laufenden Quartal; die Vorbelegung lässt sich bestätigen.
    await page.click('.tab[data-tab="quellen"]');
    const jetzt=new Date(),aktuell=jetzt.getFullYear()+'-Q'+(Math.floor(jetzt.getMonth()/3)+1);
    const optionen=await page.locator('select[data-key="st:kostenstand"] option').evaluateAll(o=>o.map(x=>x.value));
    assert.equal(optionen[0],aktuell,'keine künftigen Quartale');
    assert.match(await page.locator('label.feld:has([data-key="st:kostenstand"])').textContent(),/Zeitpunkt der Ermittlung \(DIN 276\), höchstens das laufende Quartal\./);
    await page.locator('[data-act="kg-bestaetigen"][data-kg="100"]').click();
    await gespeichert(page);
    assert.equal((await page.evaluate(()=>window.__fake.db.office_kosten_instances[0].state.gruppen['100'].vorbelegt)),false);
    await page.click('.tab[data-tab="uebersicht"]');
    const danach=await stand();
    assert.ok(danach[1]>0&&danach[1]+danach[3]===neu[3],'KG 100 zählt jetzt als geklärt: '+JSON.stringify([neu,danach]));
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Jede Kostengruppe bis zur 3. Ebene steht in der Liste und im Bericht',async()=>{
  const {ctx,page,fehler}=await oeffne();
  try{
    await anlegen(page);
    await page.click('.tab[data-tab="positionen"]');
    // KG 330: alle Kostengruppen der 3. Ebene, auch ohne Position.
    for(const kg of ['331','332','333','334','335','336','337','338','339'])
      assert.equal(await page.locator('.pos[data-kg="'+kg+'"]').count(),1,'KG '+kg+' fehlt in der Liste');
    assert.match(await page.locator('.pos[data-kg="339"]').textContent(),/optional/);
    assert.match(await page.locator('.pos[data-kg="331"]').textContent(),/ohne Ansatz/);
    // «Alle»: jedes Blatt der Gliederung als Zeile.
    await page.click('[data-act="filter"][data-kg=""]');
    const fehlend=await page.evaluate(()=>{
      const kat=window.__fake.db.office_kosten_instances[0].state.katalog.map(k=>k.kg);
      const hat=kg=>kat.some(x=>x!==kg&&((kg.endsWith('00')&&x[0]===kg[0])||(!kg.endsWith('00')&&kg.endsWith('0')&&x.slice(0,2)===kg.slice(0,2))));
      return kat.filter(kg=>!document.querySelector('.pos[data-kg="'+kg+'"]')&&!hat(kg)).length+kat.filter(kg=>hat(kg)&&!document.querySelector('.pos[data-kg="'+kg+'"]')).length;
    });
    assert.equal(fehlend,0,'Kostengruppen fehlen in «Alle»');
    // Übersicht: 330 aufklappen zeigt 331–339.
    await page.click('.tab[data-tab="uebersicht"]');
    await page.click('[data-act="aufklappen"][data-kg="330"]');
    assert.equal(await page.locator('.row.sub2').count(),9);
    // Bericht: Gliederung bis zur 3. Ebene, 370 entfällt ohne ihre Unter-KG.
    await page.click('.kb-actions [data-tab="bericht"]');
    const zeilen=await page.locator('#kbBericht table.gliederung tbody tr').allTextContents();
    assert.ok(zeilen.some(z=>/^337Gruppe 337ohne Ansatz/.test(z)),'337 fehlt im Bericht');
    assert.ok(zeilen.some(z=>/^370Gruppe 370entfällt/.test(z)));
    assert.ok(!zeilen.some(z=>/^371/.test(z)),'Unter-KG einer entfallenden Gruppe im Bericht');
    await foto(page,'10-bericht-ebene3');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Kostengruppen klären: Position anlegen, entfällt, Pauschale, Rest entfällt; Index, Gruppen, brutto',async()=>{
  const {ctx,page,fehler}=await oeffne();
  try{
    await anlegen(page);
    const db=()=>page.evaluate(()=>window.__fake.db.office_kosten_instances[0].state);
    // KG 211: Position anlegen. Die Vorgabe des Musters für KG 200 ist «Betrag».
    await page.click('.tab[data-tab="positionen"]');
    await page.click('[data-act="filter"][data-kg="200"]');
    await page.click('.pos[data-act="kg"][data-kg="211"] .bez-link');
    assert.match(await page.locator('.panel').textContent(),/Ohne Ansatz: noch nicht entschieden/);
    await page.click('.panel [data-act="pos-neu"]');
    await page.fill('.panel input[data-key$=":betrag"]','12.500');
    await page.press('.panel input[data-key$=":betrag"]','Tab');
    await page.selectOption('.panel select[data-key$=":kennwert.art"]','annahme');
    await page.waitForFunction(()=>window.__fake.db.office_kosten_instances[0].state.positionen.some(p=>p.kg==='211'&&p.betrag==='12500'&&p.modus==='betrag'&&p.kennwert.art==='annahme'));
    // KG 212 entfällt, mit Begründung.
    await page.click('.pos[data-act="kg"][data-kg="212"] .bez-link');
    await page.click('.panel [data-act="kg-entfaellt"]');
    await page.fill('[data-key="gruppe:212:notiz"]','kein Abbruch');
    await page.press('[data-key="gruppe:212:notiz"]','Tab');
    await page.waitForFunction(()=>window.__fake.db.office_kosten_instances[0].state.gruppen['212']?.notiz==='kein Abbruch');
    // Gruppe 210: die übrigen ohne Ansatz entfallen in einem Schritt; «Sonstiges» bleibt optional.
    await page.click('.pos[data-act="kg"][data-kg="210"] .bez-link');
    await page.click('.panel [data-act="kg-rest"]');
    await page.locator('.kb-banner',{hasText:'als «entfällt» markiert: 213, 214, 215, 216'}).waitFor();
    await page.waitForFunction(()=>window.__fake.db.office_kosten_instances[0].state.gruppen['216']?.status==='entfaellt');
    let s=await db();
    assert.deepEqual(['213','214','215','216'].map(k=>s.gruppen[k]?.status),['entfaellt','entfaellt','entfaellt','entfaellt']);
    assert.equal(s.gruppen['219'],undefined);
    assert.match(await page.locator('.pos[data-kg="210"]').textContent(),/vollständig/);
    // KG 410 als Pauschale aus dem Kostenbeitrag: 411–419 gelten als enthalten.
    await page.click('[data-act="filter"][data-kg="400"]');
    await page.click('.pos[data-act="kg"][data-kg="410"] .bez-link');
    await page.click('.panel [data-act="pos-neu"]');
    assert.match(await page.locator('.panel').textContent(),/Gilt für die ganze KG 410/);
    await page.fill('.panel input[data-key$=":betrag"]','48.000');
    await page.press('.panel input[data-key$=":betrag"]','Tab');
    await page.fill('.panel input[data-key$=":kennwert.fundstelle"]','Kostenbeitrag HLS');
    await page.press('.panel input[data-key$=":kennwert.fundstelle"]','Tab');
    await page.waitForFunction(()=>window.__fake.db.office_kosten_instances[0].state.positionen.some(p=>p.kg==='410'&&p.betrag==='48000'&&p.kennwert.art==='fachplanung'));
    assert.match(await page.locator('.pos[data-kg="411"]').textContent(),/in der Pauschale von KG 410/);
    // Freie Position: ungültige Kostengruppe wird abgewiesen; entfällt, dann löschen.
    await page.click('.card-head [data-act="pos-neu"]');
    await page.fill('.panel input[data-key$=":kg"]','33');
    await page.press('.panel input[data-key$=":kg"]','Tab');
    await page.locator('.kb-banner',{hasText:'Die Kostengruppe hat drei Ziffern'}).waitFor();
    await page.fill('.panel input[data-key$=":kg"]','338');
    await page.press('.panel input[data-key$=":kg"]','Tab');
    await page.waitForFunction(()=>window.__fake.db.office_kosten_instances[0].state.positionen.some(p=>p.kg==='338'));
    await page.click('.panel [data-act="entfaellt"]');
    assert.match(await page.locator('.panel [data-act="entfaellt"]').textContent(),/Wieder aufnehmen/);
    await page.click('.panel [data-act="loeschen"]');
    assert.match(await page.locator('.panel [data-act="loeschen"]').textContent(),/Wirklich löschen\?/);
    await page.click('.panel [data-act="loeschen"]');
    await page.waitForFunction(()=>!window.__fake.db.office_kosten_instances[0].state.positionen.some(p=>p.kg==='338'));
    // Baupreisindex: Quartal anlegen und Wert setzen; doppeltes Quartal wird abgewiesen.
    await page.click('.tab[data-tab="quellen"]');
    await page.click('[data-act="index-neu"]');
    await page.click('[data-act="index-neu"]');
    await page.fill('[data-key="index:0:wert"]','131,4');
    await page.press('[data-key="index:0:wert"]','Tab');
    await page.waitForFunction(()=>window.__fake.db.office_kosten_instances[0].state.indizes[0]?.wert==='131.4');
    const q0=await page.locator('[data-key="index:0:quartal"]').inputValue();
    await page.selectOption('[data-key="index:1:quartal"]',q0);
    await page.locator('.kb-banner',{hasText:'gibt es schon einen Wert'}).waitFor();
    // In «Quellen» stehen die einzeln entfallenden Kostengruppen; eine wieder aufnehmen.
    assert.equal(await page.locator('[data-act="kg-wieder"][data-kg="212"]').count(),1);
    await page.click('[data-act="kg-wieder"][data-kg="216"]');
    await page.waitForFunction(()=>!window.__fake.db.office_kosten_instances[0].state.gruppen['216']);
    // KG 600 entfällt als Ganzes: zählt nicht mehr und nicht als offen.
    await page.check('[data-key="gruppe:600:status"]');
    await page.waitForFunction(()=>window.__fake.db.office_kosten_instances[0].state.gruppen['600']?.status==='entfaellt');
    await page.click('.tab[data-tab="uebersicht"]');
    assert.match(await page.locator('.row',{hasText:'Gruppe 600'}).first().textContent(),/entfällt/);
    assert.equal(await page.locator('.todo',{hasText:'KG 600'}).count(),0);
    // Netto und Brutto stehen nebeneinander wie im Büro-Excel; die Summe nennt beides.
    assert.match(await page.locator('.row.head').first().textContent(),/Netto.*Brutto.*Anteil/);
    assert.match(await page.locator('.sumrow').textContent(),/Summe netto.*brutto/);
    // Eine Gruppe der 2. Ebene führt zu ihren Kostengruppen.
    await page.click('[data-act="aufklappen"][data-kg="400"]');
    await page.click('.row.sub[data-kg="420"]');
    assert.equal(await page.locator('.tab[aria-selected="true"]').textContent(),'Positionen');
    assert.match(await page.locator('.card-head h2').first().textContent(),/KG 420/);
    assert.match(await page.locator('.panel h2').textContent(),/KG 420/);
    await foto(page,'11-kg-panel');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Muster: nur Ansicht, ohne Import und ohne Speichern',async()=>{
  const {ctx,page,fehler}=await oeffne();
  try{
    await page.click('.liste a[href*="muster="]');
    await page.locator('.kb-banner',{hasText:'Muster · nur Ansicht'}).waitFor();
    assert.equal(await page.locator('[data-act="import"]').count(),0);
    await page.click('.tab[data-tab="positionen"]');
    await page.click('.pos[data-act="kg"][data-kg="392"] .bez-link');
    assert.match(await page.locator('.panel').textContent(),/Gerüstfläche/);
    assert.equal(await page.locator('.panel [data-act="pos-neu"]').count(),0);
    assert.equal(await page.locator('.panel [data-act="kg-entfaellt"]').count(),0);
    // Die Klassifizierung für Archicad gibt es auch zur Ansicht: aus der Gliederung des Stands, ohne zu speichern.
    await page.click('.tab[data-tab="uebersicht"]');
    const [laden]=await Promise.all([page.waitForEvent('download'),page.click('[data-act="klassifizierung"]')]);
    assert.equal(laden.suggestedFilename(),'DIN276-2018_TBA_Archicad-Klassifizierung.xml');
    const xml=fs.readFileSync(await laden.path(),'utf8');
    assert.match(xml,/<Name>DIN 276:2018-12 \(TBA\)<\/Name>/);
    assert.match(xml,/<ID>330<\/ID>\n\t+<Name>Gruppe 330<\/Name>[\s\S]*?<Children>\n\t+<Item>\n\t+<ID>331<\/ID>/);
    assert.ok(!/<ID>[178]\d\d<\/ID>/.test(xml),'nur KG 200 bis 600');
    assert.equal(await page.evaluate(()=>window.__fake.aufrufe.filter(a=>a.op!=='select').length),0);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Konflikt: ein neuerer Stand auf dem Server wird nicht überschrieben',async()=>{
  const {ctx,page,fehler}=await oeffne();
  try{
    await anlegen(page);
    await page.evaluate(()=>{window.__fake.db.office_kosten_instances[0].server_revision=7;window.__fake.sichern()});
    await page.click('.tab[data-tab="quellen"]');
    await page.fill('[data-key="st:bezug.BGF"]','412,5');
    await page.press('[data-key="st:bezug.BGF"]','Tab');
    // Während die Meldung kommt, tippt jemand schon im nächsten Feld: Das Getippte bleibt stehen, mit dem Zeiger darin, und zählt beim Verlassen.
    await page.waitForTimeout(150);await page.focus('[data-key="st:bezug.BRI"]');await page.keyboard.type('1650');
    await page.locator('.kb-banner.warn',{hasText:'Nicht gespeichert'}).waitFor();
    assert.deepEqual(await page.evaluate(()=>[document.activeElement.dataset.key,document.activeElement.value]),['st:bezug.BRI','1650']);
    await page.keyboard.press('Tab');await page.waitForTimeout(150);assert.match(await page.inputValue('[data-key="st:bezug.BRI"]'),/^1\.?650/);
    assert.equal(await page.locator('.kb-banner.warn [data-act="sichern"]').count(),1);
    assert.equal(await page.locator('.kb-banner.warn [data-act="neuladen"]').count(),1);
    const s=await stand(page);
    assert.equal(s.server_revision,7);
    assert.equal(s.state.bezug.BGF,'','der neuere Stand wurde überschrieben');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('iPhone: Liste und Kostenberechnung ohne Querscrollen',async()=>{
  const {ctx,page,fehler}=await oeffne({width:390,height:844});
  try{
    const breit=()=>page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
    assert.ok(await breit()<=1,'Liste breiter als der Bildschirm');
    await anlegen(page);
    await foto(page,'9-iphone-uebersicht');
    for(const tab of ['uebersicht','positionen','quellen','vergleich','bericht']){
      await page.click(`.tab[data-tab="${tab}"]`);
      assert.ok(await breit()<=1,tab+' breiter als der Bildschirm');
    }
    // Die Anleitung mit Teil III: Schemata und Tabellen schieben sich in ihrem Rahmen, die Seite nicht.
    await page.goto(adresse('kostenberechnung-hilfe.html#archicad'));
    await page.locator('h2',{hasText:'So modellieren, dass die Mengen stimmen'}).waitFor();
    assert.ok(await breit()<=1,'Anleitung breiter als der Bildschirm');
    assert.equal(await page.locator('#archicad .abb-scroll svg').count(),6);
    assert.ok(await page.locator('#archicad .abb-scroll').first().evaluate(e=>e.scrollWidth>e.clientWidth),'Schema wird auf dem iPhone nur verkleinert');
    await foto(page,'10-iphone-anleitung-archicad');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Tabelle wie im Büro-Excel: Element mit Positionen, direkt in der Zeile, Enter, Gewerke, einzeilig, Details',async()=>{
  // Gari, 21.11.: volle Breite; Zeilen aufziehen wie in Excel; Spalten wie im Büro; unter jeder KG mehrere Elemente.
  const {ctx,page,fehler}=await oeffne({width:1900,height:1000});
  try{
    await anlegen(page);
    await page.click('.tab[data-tab="positionen"]');
    await page.click('[data-act="filter"][data-kg="330"]');
    assert.match(await page.locator('.ktab .pos.kopf').textContent(),/KG.*GW.*Bezeichnung.*Ort.*Menge.*EH.*EP netto.*Netto.*Brutto.*Quelle.*Kommentar/);
    // Kein Leerraum an den Seiten: die Tabelle nutzt die Breite.
    const breite=await page.locator('.tabelle-karte').evaluate(el=>el.getBoundingClientRect().width);
    assert.ok(breite>1700,'Tabelle nur '+breite+' px breit');
    // Element in KG 335, darin zwei Positionen direkt in der Zeile.
    await page.click('.pos.kgz[data-kg="335"] [data-act="el-neu"]');
    // Das neue Feld bekommt den Fokus nach dem Neuzeichnen; erst dann tippen (im CI ist der Rechner langsamer).
    await page.waitForFunction(()=>/^el:.*:titel$/.test(document.activeElement?.dataset?.key||''));
    await page.keyboard.type('WDVS Mineralwolle 160–200 mm + Putz');
    await page.keyboard.press('Enter');
    await page.waitForFunction(()=>window.__fake.db.office_kosten_instances[0].state.elemente?.[0]?.titel==='WDVS Mineralwolle 160–200 mm + Putz');
    for(const [gw,bez,menge,ep] of [['wd','Wärmedämmung Mineralfaser 200 mm','638,94','130'],['PU','Putz Außenputz zweilagig, Besenstrich','638,94','150']]){
      const vorher=await page.locator('.pos.zeile.im-el').count();
      await page.locator('.pos.el').first().locator('[data-act="pos-neu"]').click();
      await page.waitForFunction(n=>document.querySelectorAll('.pos.zeile.im-el').length===n+1&&/^pos:.*:titel$/.test(document.activeElement?.dataset?.key||''),vorher);
      await page.keyboard.type(bez);
      const zeile=()=>page.locator('.pos.zeile.im-el').last();
      for(const [feld,wert] of [['gewerk',gw],['menge',menge],['kennwert.wert',ep]]){
        await zeile().locator(`[data-key$=":${feld}"]`).fill(wert);
        await zeile().locator(`[data-key$=":${feld}"]`).press('Tab');
        await page.waitForTimeout(60);
      }
    }
    await page.waitForFunction(()=>window.__fake.db.office_kosten_instances[0].state.positionen.filter(p=>p.element).length===2&&
      window.__fake.db.office_kosten_instances[0].state.positionen.some(p=>p.gewerk==='WD'&&p.menge==='638.94'&&p.kennwert.wert==='130'));
    assert.match(await page.locator('.pos.el').first().textContent(),/178\.903,20/); // 83.062,20 + 95.841,00
    assert.match(await page.locator('.pos.kgz[data-kg="335"]').textContent(),/178\.903,20/);
    // Enter springt in dieselbe Spalte der nächsten Zeile.
    const mengen=page.locator('.pos.zeile.im-el [data-key$=":menge"]');
    await mengen.first().focus();
    await page.keyboard.press('Enter');
    const naechste=await mengen.nth(1).getAttribute('data-key');
    await page.waitForFunction(k=>document.activeElement?.dataset?.key===k,naechste);
    // Details zur Position: Quelle mit Fundstelle; Escape schließt.
    await page.locator('.pos.zeile.im-el').first().locator('.mehr').click();
    // Die Auswahl zeichnet das Feld neu. Der Test tippt schneller als jeder Mensch und muss das abwarten, sonst schreibt er in das alte Feld.
    await page.evaluate(()=>{window.__vorher=document.querySelector('.panel select[data-key$=":kennwert.art"]')});
    await page.selectOption('.panel select[data-key$=":kennwert.art"]','angebot');
    await page.waitForFunction(()=>!window.__vorher.isConnected);
    await page.fill('.panel input[data-key$=":kennwert.fundstelle"]','Angabe Sto');
    await page.press('.panel input[data-key$=":kennwert.fundstelle"]','Tab');
    await page.waitForFunction(()=>window.__fake.db.office_kosten_instances[0].state.positionen.some(p=>p.kennwert?.fundstelle==='Angabe Sto'));
    assert.match(await page.locator('.pos.zeile.im-el').first().locator('.chip.q').textContent(),/Angebot · Angabe Sto/);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.inspektor:not(.assistent)').count(),0);
    // Dieselben Positionen nach Gewerken; die Summe bleibt dieselbe.
    await page.click('[data-act="sicht"][data-wert="gewerke"]');
    // WD ist im Katalog des Büros ein anderes Kürzel für PU (Wärmedämmsysteme macht der Stuckateur): eine Gruppe mit
    // dem Namen aus dem Katalog; gespeichert bleibt, was eingetragen ist (08.12.2026).
    assert.match(await page.locator('.pos.grp',{hasText:'Putz und Stuck, Wärmedämmsysteme'}).textContent(),/PU.*178\.903,20/s);
    assert.ok((await stand(page)).state.positionen.some(p=>p.gewerk==='WD'));
    assert.match(await page.locator('.pos.summe').textContent(),/178\.903,20/);
    // Einzeilig wie in Excel; die Wahl bleibt im Browser.
    await page.click('[data-act="zeilen"][data-wert="kompakt"]');
    assert.equal(await page.locator('.ktab.einzeilig').count(),1);
    assert.match(await page.evaluate(()=>localStorage.getItem('tba.office.kostenberechnung.ansicht')),/"zeilen":"kompakt"/);
    // Bericht: Positionen mit GW, Element und Brutto; Zusammenstellung nach Gewerken.
    await page.click('.tab[data-tab="bericht"]');
    assert.match(await page.locator('.positionen-b').textContent(),/WDVS Mineralwolle 160–200 mm \+ Putz.*Wärmedämmung Mineralfaser 200 mm/);
    assert.match(await page.locator('#kbBericht').textContent(),/Zusammenstellung nach Gewerken/);
    assert.match(await page.locator('#kbBericht').textContent(),/PU\s*Putz und Stuck, Wärmedämmsysteme/);
    // Quellen: Gewerke mit Namen aus dem Katalog; der Katalog des Büros als Dialog (ohne Tabelle in der Datenbank: Standard).
    await page.click('.tab[data-tab="quellen"]');
    assert.match(await page.locator('.card',{hasText:'Ein Gewerk ist die Vergabeeinheit'}).textContent(),/PU.*Putz und Stuck/s);
    await page.click('[data-act="gw-katalog"]');
    await page.locator('#kbDialog .dlg-breit tbody tr').nth(33).waitFor();
    assert.equal(await page.locator('#kbDialog .dlg-breit tbody tr').count(),34);
    await page.click('#kbDialog [data-dlg="zu"]');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

// Gari, 30.11.2026: KG 334 hat viele Positionen; um zu 335 zu kommen, muss man an allen vorbei. Pfeil links der Nummer
// klappt eine Kostengruppe zu und auf, die Ebenen 1 · 2 · 3 · Alle wie die Gliederung im Excel; gemerkt je Kostenberechnung.
test('Klappen: Kostengruppen zu- und aufklappen, Ebenen 1 · 2 · 3 · Alle, gemerkt',async()=>{
  const {ctx,page,fehler}=await oeffne({width:1900,height:1000});
  try{
    await anlegen(page);
    await page.click('.tab[data-tab="positionen"]');
    await page.click('[data-act="filter"][data-kg="330"]');
    for(const bez of ['Fenster Holz-Alu','Fenstertür Holz-Alu','Haustür']){
      const vorher=await page.locator('.pos.zeile').count();
      await page.click('.pos.kgz[data-kg="334"] [data-act="pos-neu"]');
      await page.waitForFunction(n=>document.querySelectorAll('.pos.zeile').length===n+1&&/^pos:.*:titel$/.test(document.activeElement?.dataset?.key||''),vorher);
      await page.keyboard.type(bez);await page.keyboard.press('Tab');
    }
    await page.waitForFunction(()=>window.__fake.db.office_kosten_instances[0].state.positionen.filter(p=>p.kg==='334').length===3);
    const zeilen334=()=>page.evaluate(()=>{const t=[...document.querySelectorAll('.ktab .pos')];const i=t.findIndex(e=>e.dataset.kg==='334'),j=t.findIndex(e=>e.dataset.kg==='335');
      return t.slice(i+1,j).filter(e=>e.classList.contains('zeile')).length});
    assert.equal(await zeilen334(),3);
    // Ohne Eintrag in GW schlägt die Regel das Gewerk vor (grau); gespeichert wird nichts (08.12.2026).
    const gw334=page.locator('.pos.zeile [data-key$=":gewerk"]');
    assert.deepEqual(await gw334.evaluateAll(els=>els.map(e=>e.placeholder)),['FE','FE','FE']);
    assert.match(await gw334.first().getAttribute('title'),/^Vorschlag: FE · Fenster und Außentüren/);
    assert.ok((await stand(page)).state.positionen.filter(p=>p.kg==='334').every(p=>!p.gewerk));
    const pfeil=page.locator('.pos.kgz[data-kg="334"] .klapp');
    assert.equal(await pfeil.getAttribute('aria-expanded'),'true');
    await pfeil.click();
    assert.equal(await zeilen334(),0);
    assert.equal(await page.locator('.pos.kgz[data-kg="334"] .klapp').getAttribute('aria-expanded'),'false');
    assert.match(await page.locator('.pos.kgz[data-kg="334"]').textContent(),/3 Positionen/);
    assert.equal(await page.locator('.pos.kgz[data-kg="335"]').count(),1,'KG 335 direkt darunter');
    await foto(page,'kobe-klappen-334');
    // Gemerkt: nach dem Neuladen bleibt KG 334 zu.
    await page.reload();await page.locator('h1',{hasText:'Testhaus'}).waitFor();
    await page.click('.tab[data-tab="positionen"]');
    await page.click('[data-act="filter"][data-kg="330"]');
    assert.equal(await zeilen334(),0);
    // Eine neue Position in einer zugeklappten Kostengruppe klappt sie auf.
    await page.click('.pos.kgz[data-kg="334"] [data-act="pos-neu"]');
    await page.waitForFunction(()=>/^pos:.*:titel$/.test(document.activeElement?.dataset?.key||''));
    assert.equal(await zeilen334(),4);
    // Ebenen auf «Alle Kostengruppen»: 1 nur die 1. Ebene, 3 alle Kostengruppen ohne Positionen, Alle alles.
    await page.click('[data-act="filter"][data-kg=""]');
    await page.click('[data-act="ebene"][data-wert="1"]');
    assert.equal(await page.locator('.ktab .pos.grp').count(),0);
    assert.equal(await page.locator('.ktab .pos.kgz').count(),0);
    assert.ok(await page.locator('.ktab .pos.grp1').count()>=7);
    assert.equal(await page.locator('[data-act="ebene"][data-wert="1"]').getAttribute('aria-pressed'),'true');
    await page.click('[data-act="ebene"][data-wert="3"]');
    assert.ok(await page.locator('.ktab .pos.kgz[data-kg="334"]').count()===1);
    assert.equal(await page.locator('.ktab .pos.zeile').count(),0);
    await foto(page,'kobe-klappen-ebene3');
    await page.click('.pos.grp[data-kg="330"] .klapp');
    assert.equal(await page.locator('.ktab .pos.kgz[data-kg="334"]').count(),0,'KG 330 zu');
    assert.equal(await page.locator('[data-act="ebene"][aria-pressed="true"]').count(),0,'eigene Auswahl: keine Ebene gedrückt');
    await page.click('[data-act="ebene"][data-wert="alle"]');
    assert.equal(await zeilen334(),4);
    assert.equal(await page.locator('[data-act="ebene"][data-wert="alle"]').getAttribute('aria-pressed'),'true');
    // «Zu klären» zeigt immer alles, ohne Pfeile und ohne Ebenen.
    await page.click('[data-act="ebene"][data-wert="1"]');
    await page.click('[data-act="filter"][data-kg="offen"]');
    assert.equal(await page.locator('.ktab .klapp').count(),0);
    assert.equal(await page.locator('[data-act="ebene"]').count(),0);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

// Gari, 30.11.2026: offene Punkte sichtbar markieren, mit kurzer Erklärung, damit jemand aus dem Team sie allein klären
// kann. «Zu klären» an Position oder Kostengruppe: Hinweis in der Zeile, im Filter «Zu klären» und in «Was noch fehlt»;
// geklärt mit Antwort, Name und Datum, danach in den Details nachzulesen.
test('Zu klären: Frage mit Erklärung an Position und Kostengruppe, sichtbar, geklärt mit Antwort',async()=>{
  const {ctx,page,fehler}=await oeffne({width:1900,height:1000});
  try{
    await anlegen(page);
    await page.click('.tab[data-tab="positionen"]');
    await page.click('[data-act="filter"][data-kg="330"]');
    await page.click('.pos.kgz[data-kg="334"] [data-act="pos-neu"]');
    await page.waitForFunction(()=>/^pos:.*:titel$/.test(document.activeElement?.dataset?.key||''));
    await page.keyboard.type('Fenster Holz-Alu');await page.keyboard.press('Tab');
    const vorher=Number((await page.locator('[data-act="filter"][data-kg="offen"]').textContent()).replace(/\D+/g,''));
    // An der Position: «Zu klären» in den Details, Frage und Erklärung.
    await page.locator('.pos.zeile').first().locator('.mehr').click();
    await page.click('.inspektor [data-act="kl-neu"]');
    await page.waitForFunction(()=>/^kl:kl:.*:frage$/.test(document.activeElement?.dataset?.key||''));
    await page.keyboard.type('Sonnenschutz im Einheitspreis enthalten?');
    await page.locator('.inspektor [data-key$=":erklaerung"]').fill('Die Angebote rechnen ohne Verschattung; der Einheitspreis hier mit. Beim Bieter nachfragen, dann den Preis anpassen.');
    await page.locator('.inspektor [data-key$=":erklaerung"]').press('Tab');
    await page.waitForFunction(()=>{const k=window.__fake.db.office_kosten_instances[0].state.klaerungen?.[0];
      return k&&k.frage==='Sonnenschutz im Einheitspreis enthalten?'&&/ohne Verschattung/.test(k.erklaerung)&&k.status==='offen'&&k.von==='Test Leitung'&&!!k.position});
    // In der Zeile, im Filter und in «Was noch fehlt».
    await page.keyboard.press('Escape');
    assert.match(await page.locator('.pos.zeile .kl-chip').first().textContent(),/Zu klären.*Sonnenschutz im Einheitspreis enthalten\?/);
    assert.equal(Number((await page.locator('[data-act="filter"][data-kg="offen"]').textContent()).replace(/\D+/g,'')),vorher+1);
    await page.click('.pos.kgz[data-kg="334"] .klapp');
    assert.match(await page.locator('.pos.kgz[data-kg="334"]').textContent(),/1 Position · 1 zu klären/);
    await page.click('.tab[data-tab="uebersicht"]');
    const erster=page.locator('.todo .todo-link').first();
    assert.match(await erster.textContent(),/KG 334: Sonnenschutz im Einheitspreis enthalten\?/);
    await erster.click();
    await page.locator('.inspektor .klaerung.aktiv').waitFor();
    await foto(page,'kobe-klaerung-offen');
    assert.equal(await page.locator('.pos.zeile .kl-chip').count(),1,'aufgeklappt, um die Position zu zeigen');
    // Geklärt nur mit Antwort.
    await page.click('.inspektor [data-act="kl-geklaert"]');
    await page.waitForFunction(()=>/^kl:kl:.*:antwort$/.test(document.activeElement?.dataset?.key||''));
    assert.match(await page.locator('.kb-banner.info').textContent(),/Bitte kurz die Antwort eintragen/);
    await page.keyboard.type('Bieter nennt den Sonnenschutz extra; Einheitspreis bleibt.');
    await page.click('.inspektor [data-act="kl-geklaert"]');
    await page.waitForFunction(()=>{const k=window.__fake.db.office_kosten_instances[0].state.klaerungen?.[0];
      return k?.status==='geklaert'&&k.geklaertVon==='Test Leitung'&&/extra/.test(k.antwort)&&!!k.geklaertAm});
    assert.equal(await page.locator('.pos.zeile .kl-chip').count(),0);
    assert.match(await page.locator('.inspektor .kl-erledigt summary').textContent(),/Geklärt \(1\)/);
    // Wieder öffnen.
    await page.locator('.inspektor .kl-erledigt summary').click();
    await page.click('.inspektor [data-act="kl-wieder"]');
    await page.waitForFunction(()=>window.__fake.db.office_kosten_instances[0].state.klaerungen?.[0]?.status==='offen');
    // An der Kostengruppe: Hinweis in ihrer Zeile.
    await page.click('.pos.kgz[data-kg="335"] .bez-link');
    await page.click('.inspektor [data-act="kl-neu"]');
    await page.waitForFunction(()=>/^kl:kl:.*:frage$/.test(document.activeElement?.dataset?.key||''));
    await page.keyboard.type('Gehört die Metallbekleidung hierher?');await page.keyboard.press('Tab');
    await page.waitForFunction(()=>window.__fake.db.office_kosten_instances[0].state.klaerungen?.some(k=>k.kg==='335'&&!k.position&&/Metallbekleidung/.test(k.frage)));
    assert.match(await page.locator('.pos.kgz[data-kg="335"] .kl-chip').textContent(),/Metallbekleidung/);
    // Entfernen braucht zwei Klicks.
    await page.click('.inspektor [data-act="kl-weg"]');
    assert.match(await page.locator('.inspektor [data-act="kl-weg"]').textContent(),/Wirklich entfernen\?/);
    await page.click('.inspektor [data-act="kl-weg"]');
    await page.waitForFunction(()=>!window.__fake.db.office_kosten_instances[0].state.klaerungen.some(k=>k.kg==='335'));
    await foto(page,'kobe-zu-klaeren');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Assistent: Vorschlag aus einem Angebot prüfen, übernehmen und rückgängig machen; Details gehen vor',async()=>{
  // Gari, 21.11.: «Falta agregar el asistente (de Inteligencia artificial, como en el Terminplan …)». Die KI ist hier
  // ein Testersatz (fake-supabase-kosten.js): Status bereit, ein fester Vorschlag mit Element, zwei Positionen und «entfällt».
  const {ctx,page,fehler}=await oeffne();
  try{
    await anlegen(page);
    // Wie beim Terminplan (Gari, 24.11.2026): der Reiter unten rechts öffnet das Fenster; die Tabelle rückt nicht.
    const as=page.locator('#kbAssistent');
    await as.waitFor({state:'visible'});
    assert.equal(await page.locator('.kb-actions [data-act="assistent"]').count(),0,'kein eigener Knopf mehr im Kopf');
    await page.click('#asToggle');
    await page.locator('#asBody').waitFor({state:'visible'});
    await page.waitForFunction(()=>/test-modell/.test(document.getElementById('asModell')?.textContent||''));
    assert.equal(await page.locator('#asToggle').getAttribute('aria-expanded'),'true');
    assert.ok(!(await page.evaluate(()=>document.getElementById('kb').classList.contains('mit-inspektor'))),'die Seite rückt nicht zur Seite');
    assert.equal(await as.locator('.as-start').count(),5);
    // Ein Angebot als PDF anhängen (synthetisch) und fragen.
    await page.setInputFiles('#asDatei',{name:'angebot-test.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\n% Test\n')});
    await as.locator('.as-chip',{hasText:'angebot-test.pdf'}).waitFor();
    await page.fill('#asText','Werte das Angebot aus.');
    await page.click('#asSenden');
    const karte=as.locator('.as-karte');
    await karte.waitFor();
    const text=await karte.textContent();
    assert.match(text,/\+ 52\.800,00\s€/);                        // 412,5 m² × 128,00 €
    assert.match(text,/2 Positionen \(1 offen\) · 1 Element · 1 Kostengruppe entfällt/);
    assert.match(text,/WDVS Mineralwolle 160 mm \+ Putz/);
    assert.match(await as.locator('.as-hinweise summary').textContent(),/1 Hinweis der Prüfung/);
    // Quellen der Antwort als Links, die in einem neuen Fenster aufgehen.
    const link=as.locator('.as-links a',{hasText:'Hersteller Beispiel'});
    assert.equal(await link.getAttribute('href'),'https://hersteller.example/wdvs');
    assert.equal(await link.getAttribute('rel'),'noopener noreferrer');
    // Die Anfrage: erwartete Revision, Anhang als data:-URL, keine Tabelle, nichts geschrieben.
    const anfrage=await page.evaluate(()=>window.__fake.anfragen.find(a=>a.body.action==='frage').body);
    assert.equal(anfrage.expected_revision,(await stand(page)).server_revision);
    assert.equal(anfrage.attachments.length,1);
    assert.match(anfrage.attachments[0].data,/^data:application\/pdf;base64,/);
    assert.equal(anfrage.tabelle,null);
    assert.equal((await stand(page)).state.positionen.length,0);
    // Prüfen und übernehmen: gespeichert wie jede Änderung, mit Quelle und Fundstelle.
    await karte.locator('[data-as="uebernehmen"]').click();
    await as.locator('.as-msg.ok',{hasText:'Übernommen: 2 Positionen, 1 Element, 1 Kostengruppe entfällt'}).waitFor();
    await gespeichert(page);
    // Samantha in der Kostenberechnung (29.11.2026): die übernommene Änderung der KI geht über office_kosten_ki_speichern,
    // mit der Anfrage der Person; das Projekt-Ereignis nennt dann die KI. Das Rückgängig danach ist wieder die Person.
    const ki=await page.evaluate(()=>(window.__fake.rpcs||[]).filter(x=>x.name==='office_kosten_ki_speichern').map(x=>x.args));
    assert.equal(ki.length,1);
    assert.equal(ki[0].p_anfrage,'Werte das Angebot aus.');
    assert.equal(ki[0].p_revision+1,(await stand(page)).server_revision);
    const s=(await stand(page)).state;
    const neu=s.positionen.filter(p=>p.assistent);
    assert.equal(neu.length,2);
    assert.equal(s.elemente.length,1);
    assert.ok(neu.every(p=>p.element===s.elemente[0].id&&p.kg==='335'&&p.gewerk==='PU'));
    assert.deepEqual(neu[0].kennwert,{art:'angebot',wert:'128',fundstelle:'Angebot Test, Pos. 1'});
    assert.deepEqual(neu[1].kennwert,{});
    assert.equal(s.gruppen['394'].status,'entfaellt');
    await page.locator('.ktab .pos.el',{hasText:'WDVS Mineralwolle 160 mm + Putz'}).waitFor();
    assert.match(await page.locator('.ktab .pos.el').textContent(),/52\.800,00/);
    assert.equal(await page.locator('.ktab .pos.zeile.neu').count(),2,'übernommene Zeilen sind nicht hervorgehoben');
    // Details gehen vor: die Position öffnen zeigt die Details; Escape bringt den Assistenten zurück.
    await page.locator('.ktab .pos.zeile.im-el').first().locator('.mehr').click();
    await page.locator('.inspektor:not(.assistent) .panel').waitFor();
    assert.ok(await as.isHidden());
    assert.match(await page.locator('.inspektor:not(.assistent) .panel').textContent(),/Vom Assistenten vorgeschlagen, übernommen am/);
    await page.keyboard.press('Escape');
    await as.waitFor({state:'visible'});
    assert.match(await as.locator('#asBezug').textContent(),/Bezug: Position «Dämmung Mineralwolle 160 mm»/);
    // Rückgängig, solange nichts anderes geändert wurde.
    await as.locator('[data-as="rueckgaengig"]').click();
    await as.locator('.as-msg.ok',{hasText:'Rückgängig gemacht'}).waitFor();
    await gespeichert(page);
    assert.equal(await page.evaluate(()=>window.__fake.rpcs.filter(x=>x.name==='office_kosten_ki_speichern').length),1,'Rückgängig ist die Person');
    const z=(await stand(page)).state;
    assert.equal(z.positionen.length,0);
    assert.equal((z.elemente||[]).length,0);
    assert.ok(!z.gruppen['394']);
    // Verlauf je Person und Kostenberechnung.
    const verlauf=await page.evaluate(()=>window.__fake.db.office_kosten_dialogue_messages.map(m=>m.role+':'+m.event_kind));
    assert.deepEqual(verlauf,['user:question','assistant:proposal','assistant:receipt','assistant:receipt']);
    // Schließen: zurück in den Reiter; die Tabelle behält ihre volle Breite.
    await as.locator('[data-as="zu"]').click();
    assert.ok(await page.locator('#asBody').isHidden());
    assert.equal(await as.evaluate(e=>e.classList.contains('is-open')),false);
    assert.ok(await as.isVisible(),'der Reiter bleibt');
    assert.ok(!(await page.evaluate(()=>document.getElementById('kb').classList.contains('mit-inspektor'))));
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Assistent: altes Büro-Excel als Tabelle mit Zeilennummern; Fehler der KI ändern nichts',async()=>{
  const {ctx,page,fehler}=await oeffne();
  try{
    await anlegen(page);
    await page.evaluate(()=>{window.__fake.ki=async(name,body)=>body.action==='status'?{data:{ready:true,version:'office-kosten-ai-v2',model:'test-modell'},error:null}:
      {data:{error:'ai_timeout_or_network'},error:{message:'504'}}});
    await page.click('#asToggle');
    await page.waitForFunction(()=>/test-modell/.test(document.getElementById('asModell')?.textContent||''));
    const csv='KG;Bezeichnung;Menge;EH;EP;Kommentar\n\n335;Dämmung;412,5;m²;128;BKI\n';
    const [wahl]=await Promise.all([page.waitForEvent('filechooser'),page.click('[data-as="start"][data-start="excel"]')]);
    await wahl.setFiles({name:'altes-buero-excel.csv',mimeType:'text/csv',buffer:Buffer.from(csv,'utf8')});
    await page.locator('#kbAssistent .as-chip',{hasText:'altes-buero-excel.csv · 2 Zeilen'}).waitFor();
    assert.match(await page.inputValue('#asText'),/Übernimm die Positionen aus dem Büro-Excel/);
    await page.click('#asSenden');
    await page.locator('#kbAssistent .as-msg.warn',{hasText:'Die Anfrage hat zu lange gedauert'}).waitFor();
    const anfrage=await page.evaluate(()=>window.__fake.anfragen.filter(a=>a.body.action==='frage').pop().body);
    assert.equal(anfrage.tabelle.name,'altes-buero-excel.csv');
    assert.equal(anfrage.tabelle.text,'1\tKG\tBezeichnung\tMenge\tEH\tEP\tKommentar\n3\t335\tDämmung\t412,5\tm²\t128\tBKI');
    assert.equal(await page.locator('#kbAssistent .as-karte').count(),0);
    assert.equal((await stand(page)).state.positionen.length,0);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Assistent auf dem iPhone: von unten, ohne Querscrollen',async()=>{
  const {ctx,page,fehler}=await oeffne({width:390,height:844});
  try{
    await anlegen(page);
    await page.click('#asToggle');
    const as=page.locator('#kbAssistent');
    await as.waitFor({state:'visible'});
    const box=await as.boundingBox();
    assert.ok(box.width<=390&&box.y>40,'kein Blatt von unten: '+JSON.stringify(box));
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'Querscrollen');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Kennwert aus eigenen Projekten: der Preis aus einer Vergabe steht vorn, ohne Firma, und geht mit seiner Herkunft in die Position',async()=>{
  for(const viewport of [{width:1440,height:1000},{width:390,height:844}]){
    const {ctx,page,fehler}=await oeffne(viewport);
    try{
      await anlegen(page);
      await page.evaluate(()=>{
        const f=window.__fake,db=f.db,eigene=db.office_kosten_instances[0];
        const pos=(id,titel,wert)=>({id,kg:'334',titel,modus:'menge',menge:'4',einheit:'St',mengenquelle:{art:'manuell'},kennwert:{art:'annahme',wert,kostenstand:'',fundstelle:''}});
        eigene.state.positionen=[{id:'z1',kg:'334',titel:'Fenster Holz-Aluminium',modus:'menge',menge:'9',einheit:'St',mengenquelle:{art:'manuell'},kennwert:{art:'annahme',wert:'',kostenstand:'',fundstelle:''}}];
        db.office_kosten_instances.push({...structuredClone(eigene),id:'99999999-9999-4999-8999-999999999991',project_number:'T-07',project_name:'Früheres Haus',
          state:{...structuredClone(eigene.state),kostenstand:'2024-Q2',positionen:[pos('a1','Fenster Holz-Aluminium einflügelig','1450')]}});
        const lv={titel:'Fenster',ve:'05',bereiche:[{id:'b1',oz:'01',titel:'Fenster',positionen:[{id:'p1',oz:'0010',kurztext:'Fenster Holz-Aluminium einflügelig',menge:'16',einheit:'St',kg:'334'}]}]};
        const an=(firma,ep)=>({datei:firma+'.x84',warnungen:[],gaeb:{phase:'X84',version:'3.3',datum:'2026-11-20',bieter:{name:firma,ort:'Ort'},summe:null,summen:null,lv:{bereiche:[{oz:'01',titel:'',positionen:[{oz:'0010',menge:'16',ep}],bereiche:[]}]}}});
        const vergabe=(id,nr,state)=>({id,titel:'Fenster',ve:'05',is_archived:false,updated_at:'2026-12-01T08:00:00Z',project_id:'x',projekt:{number:nr,name:'Haus '+nr},state});
        db.office_vergaben=[vergabe('99999999-9999-4999-8999-999999999992','T-08',{lv,angebote:[an('Alfa Fensterbau','1500'),an('Beta Schreinerei','1620')],vergabe:{vorschlagDatei:'Beta Schreinerei.x84',termine:{}}}),
          vergabe('99999999-9999-4999-8999-999999999993','T-01',{lv,angebote:[an('Alfa Fensterbau','2000')],vergabe:null}),
          vergabe('99999999-9999-4999-8999-999999999994','T-09',{lv,angebote:[],vergabe:null})];
        f.sichern();
      });
      await page.reload();await page.locator('h1',{hasText:'Testhaus'}).waitFor();
      await page.evaluate(()=>{window.__geladen=()=>[...document.scripts].map(s=>s.src.split('/').pop()).filter(x=>/^lv-kern/.test(x)).length});
      assert.equal(await page.evaluate(()=>window.__geladen()),0,'die LV-Kerne kommen erst, wenn sie gebraucht werden');
      await page.locator('[data-tab="positionen"]').first().click();
      await page.locator('.pos.zeile button[data-act="waehle"][data-id="z1"]').first().click();
      await page.locator('[data-act="pool"][data-id="z1"]').click();
      const erg=page.locator('#kbPoolErgebnis');await erg.locator('.pool-gruppe').first().waitFor();
      const text=(await erg.innerText()).replace(/\s+/g,' ');
      assert.match(text,/2 Werte aus 1 Kostenberechnung und 1 Vergabe · 2 unabhängig/,text.slice(0,300));
      const erste=(await erg.locator('.pool-gruppe').first().innerText()).replace(/\s+/g,' ');
      assert.match(erste,/1\.620,00 €.*aus einer Vergabe/);assert.match(erste,/T-08 Haus T-08 · VE 05 Fenster, Pos\. 01\.0010 · Fenster Holz-Aluminium einflügelig 16 St · 4\. Quartal 2026/);
      assert.match(erste,/Angebot · Vergabe, keine Abrechnung gewählt unter 2 Angeboten, 1\.500,00 € bis 1\.620,00 € · Vergabe öffnen/);
      assert.doesNotMatch(text,/Alfa|Beta|Schreinerei/,'keine Firma');assert.doesNotMatch(text,/2\.000,00/,'das eigene Projekt ist kein Vergleich');
      assert.match(text,/Gesucht in 1 Kostenberechnung und 1 Vergabe\./);
      assert.equal(await erg.locator('a[href="./lv.html?id=99999999-9999-4999-8999-999999999992"]').count(),1);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'Querscrollen');
      await foto(page,'pool-vergabe-'+viewport.width);
      // «nur Angebote» lässt den Ansatz der alten Kostenberechnung weg.
      await page.locator('[data-act="pool-filter"][data-f="angebote"]').click();
      assert.match((await erg.innerText()).replace(/\s+/g,' '),/1 Wert aus 1 Vergabe · 1 unabhängig/);
      await erg.locator('[data-act="pool-nehmen"]').first().click();await gespeichert(page);
      const kw=(await stand(page)).state.positionen[0].kennwert;
      assert.equal(kw.art,'eigen');assert.equal(kw.wert,'1620');assert.equal(kw.kostenstand,'2026-Q4');
      assert.equal(kw.fundstelle,'Vergabe T-08 Haus T-08, VE 05 Fenster, Pos. 01.0010 · gewählt unter 2 Angeboten, 1.500,00 € bis 1.620,00 €');
      assert.deepEqual(fehler,[]);
    }finally{await ctx.close()}
  }
});

test('Bericht als Excel: ein Klick, eine Datei mit Formeln; auch wer nur lesen darf, bekommt sie',async()=>{
  const {ctx,page,fehler}=await oeffne();
  try{
    await anlegen(page);
    await page.evaluate(()=>{const f=window.__fake,k=f.db.office_kosten_instances[0];
      k.state.positionen=[{id:'z1',kg:'334',titel:'Fenster',modus:'menge',menge:'16',einheit:'St',mengenquelle:{art:'manuell'},kennwert:{art:'angebot',wert:'1564.2',kostenstand:'',fundstelle:'Angebot vom 10.02.'}},
        {id:'z2',kg:'335',titel:'WDVS + Putz',modus:'menge',menge:'412.5',einheit:'m²',mengenquelle:{art:'manuell'},kennwert:{art:'angebot',wert:'170',kostenstand:'',fundstelle:'Angebot'}}];f.sichern()});
    await page.reload();await page.locator('h1',{hasText:'Testhaus'}).waitFor();await page.locator('[data-tab="bericht"]').first().click();
    const [datei]=await Promise.all([page.waitForEvent('download'),page.locator('[data-act="excel"]').click()]);
    assert.match(datei.suggestedFilename(),/^T-01_Kostenberechnung_\d{4}-\d{2}-\d{2}\.xlsx$/);
    const t=fs.readFileSync(await datei.path(),'utf8');for(const n of ['Zusammenfassung','Kostenberechnung','Gewerke','Offene Punkte'])assert.ok(t.includes('<sheet name="'+n+'"'),n);
    // Das Gewerk, das auf der Seite gilt (hier der Vorschlag der Regel), steht auch in der Datei.
    assert.match(t,/<t xml:space="preserve">FE<\/t>/);assert.match(t,/<f>ROUND\(E\d+\*G\d+,2\)<\/f><v>25027\.2<\/v>/);assert.match(t,/T-01 · Testhaus/);
    assert.equal(await page.locator('[data-act="excel"]').isEnabled(),true);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Stände: festhalten, abgeben, wieder öffnen und sehen, was sich seitdem geändert hat und warum',async()=>{
  const {ctx,page,fehler}=await oeffne();
  try{
    await anlegen(page);await gespeichert(page);
    // Ein Haus mit Wand (Angebot), Fenster (Preis allein von der KI) und Heizung (Pauschale der Fachplanung).
    await page.evaluate(()=>{const i=window.__fake.db.office_kosten_instances[0],m=(id,kg,titel,menge,ep,art,fundstelle)=>({id,kg,titel,modus:'menge',menge,einheit:'m²',mengenquelle:{art:'manuell'},kennwert:{art,wert:ep,fundstelle,brutto:false,regional:false}});
      i.state.positionen=[m('w','331','Wand Ziegel','400','210','angebot','Angebot A'),m('f','334','Fenster Holz','120','1150','ki',''),{id:'h',kg:'420',titel:'Heizung',modus:'betrag',betrag:'60000',kennwert:{art:'fachplanung',fundstelle:'Kostenbeitrag'}}];
      window.__fake.db.office_projekt_angaben=[{project_id:window.__fake.PID,schluessel:'auftraggeber',wert:{name:'Familie Muster',art:'privat'},stand:'vereinbart'}];window.__fake.sichern()});
    await page.goto(page.url().split('#')[0]+'#tab=quellen');await page.reload();
    // Art der Kostenermittlung: steht über dem Bericht und in der Liste.
    await page.selectOption('[data-key="st:stufe"]','fortschreibung');await gespeichert(page);
    assert.match(await page.locator('.kb-intro').textContent(),/T-01 · Kostenfortschreibung · DIN 276/);
    await page.click('.kb-actions [data-tab="bericht"]');
    const bericht=page.locator('#kbBericht');
    assert.match(await bericht.textContent(),/Kostenfortschreibung nach DIN 276:2018-12/);assert.match(await bericht.textContent(),/Leistungsphasen 5 bis 7/);assert.doesNotMatch(await bericht.textContent(),/Leistungsphase 3/);
    assert.match((await bericht.locator('table').first().textContent()).replace(/\u202f/g,' '),/500Gruppe 500ohne Ansatz/,'ohne eine Position steht nicht «0 €»');assert.doesNotMatch(await bericht.locator('table').first().textContent(),/Gruppe \d000?\s€/);
    // Worauf die Beträge beruhen, steht im Bericht erst, wenn jemand es dort haben will.
    assert.equal(await bericht.locator('.kb-grundlage').count(),0);await page.check('[data-bericht-grundlage]');await gespeichert(page);assert.equal((await stand(page)).state.bericht.grundlage,true);
    assert.match((await bericht.locator('.kb-grundlage').textContent()).replace(/\u202f/g,' '),/Annahme KI \(Assistent\)138\.000 €48,9 %.*Angebot oder Richtpreis84\.000 €29,8 %.*Fachplanung60\.000 €21,3 %/,'worauf die Beträge beruhen');

    // Festhalten und abgeben: Der Dialog sagt, was zu diesem Stand gehört, und kennt die Bauherrschaft.
    await page.fill('#kbStand input[name="label"]','Kostenbesprechung 1');await page.click('#kbStand button[value="abgeben"]');
    const dlg=page.locator('#kbAbgabe');await dlg.waitFor();
    const text=(await dlg.textContent()).replace(/\u202f/g,' ');
    assert.match(text,/«Kostenbesprechung 1»: 282\.000 € netto, 335\.580 € brutto/);assert.match(text,/48,9 % der Summe sind Annahmen/);assert.match(text,/1 Preis stammt allein von der KI \(138\.000 €\); bestätigt hat ihn noch niemand/);assert.match(text,/Das Office verschickt nichts/);
    assert.equal(await dlg.locator('[name="an"]').inputValue(),'Familie Muster');await foto(page,'20-abgeben');
    await dlg.locator('button[type="submit"]').click();await dlg.waitFor({state:'detached'}).catch(()=>{});
    const zeile=page.locator('.kb-stand',{hasText:'Kostenbesprechung 1'});await zeile.locator('.chip',{hasText:'abgegeben'}).waitFor();
    assert.match(await zeile.textContent(),/an Familie Muster/);assert.match(await zeile.textContent(),/seitdem gleich/);
    const v=await page.evaluate(()=>window.__fake.db.office_kosten_versions[0]);
    assert.equal(v.abgegeben_an,'Familie Muster');assert.equal(v.abgabe_pruefung.ki_preise,1);assert.equal(v.abgabe_pruefung.annahmen_prozent,48.9);assert.equal(v.abgabe_pruefung.netto_cent,'28200000','der Betrag von damals bleibt dabei');assert.equal(v.abgabe_pruefung.brutto_cent,'33558000');
    assert.doesNotMatch(await zeile.textContent(),/rechnet diesen Stand inzwischen anders/);await page.evaluate(()=>{window.__fake.db.office_kosten_versions[0].abgabe_pruefung.netto_cent='28199900';window.__fake.sichern()});await page.reload();await zeile.waitFor();
    assert.match((await zeile.textContent()).replace(/\u202f/g,' '),/Bei der Abgabe waren es 281\.999,00 € netto\. Das Office rechnet diesen Stand inzwischen anders; abgegeben ist der Betrag von damals\./);await page.evaluate(()=>{window.__fake.db.office_kosten_versions[0].abgabe_pruefung.netto_cent='28200000';window.__fake.sichern()});

    // Danach ändert sich etwas: mehr Fenster zu einem Preis aus einem Angebot, die Wand entfällt, ein Aufzug kommt dazu.
    await page.evaluate(()=>{const i=window.__fake.db.office_kosten_instances[0],p=i.state.positionen;p[1].menge='132';Object.assign(p[1].kennwert,{art:'angebot',wert:'1210',fundstelle:'Angebot F'});p[0].status='entfaellt';p.push({id:'a',kg:'461',titel:'Aufzug',modus:'betrag',betrag:'45000',kennwert:{art:'angebot',fundstelle:'Angebot L'}});window.__fake.sichern()});
    await page.goto(page.url().split('#')[0]+'#tab=uebersicht');await page.reload();
    const karte=page.locator('.sum .card').first();await karte.locator('.kb-zur').waitFor();
    assert.match((await karte.textContent()).replace(/\u202f/g,' '),/Kostenfortschreibung.*Abgegeben am \d\d\.\d\d\.\d{4}: 282\.000 €seitdem −17\.280 €/);await foto(page,'21-uebersicht-abgabe');
    await karte.locator('.kb-zur').click();
    const seit=page.locator('#kbSeit');await seit.waitFor();const s=(await seit.textContent()).replace(/\u202f/g,' ');
    assert.match(s,/Seit der Abgabe am [\d.]+ −17\.280 € netto \(−6,1 %\), von 282\.000 € auf 264\.720 €/);
    assert.match(s,/Mengen\+13\.800 €Preise\+7\.920 €Neu oder erstmals mit Betrag\+45\.000 €Entfallen−84\.000 €Unterschied−17\.280 €/);
    assert.match(s,/334Fenster HolzMenge 120 → 132 m² \(\+13\.800 €\), Preis 1\.150,00 → 1\.210,00 €\/m² \(\+7\.920 €\)\+21\.720 €/);assert.match(s,/331Wand Ziegelentfallen−84\.000 €/);assert.match(s,/1 Position ist gleich geblieben/);
    await foto(page,'22-seit-abgabe');
    // Im Bericht zeigen, wenn man es will; es bleibt mit der Kostenberechnung gespeichert.
    await page.check('[data-seit-bericht]');await gespeichert(page);
    assert.equal((await stand(page)).state.bericht.seit,v.id);
    await page.click('.kb-actions [data-tab="bericht"]');assert.match(await bericht.textContent(),/Änderungen seit «Kostenbesprechung 1»/);assert.match(await bericht.textContent(),/entfallen/);await foto(page,'23-bericht-mit-vergleich');
    // Die Position ist vom Vergleich aus zu erreichen.
    await page.click('.tab[data-tab="vergleich"]');await seit.locator('.kb-zur',{hasText:'Fenster Holz'}).click();await page.locator('.inspektor').waitFor();assert.match(await page.locator('.inspektor').textContent(),/Fenster Holz|334/);

    // Den Stand wieder öffnen: wie er war, nichts zu bearbeiten, auch als Bericht mit dem Tag der Abgabe.
    await page.click('.kb-actions [data-tab="bericht"]');await page.locator('.kb-stand a',{hasText:'Ansehen'}).click();await page.waitForURL(/stand=/);
    await page.locator('.kb-banner',{hasText:'nur zum Ansehen'}).waitFor();const alt=(await bericht.textContent()).replace(/\u202f/g,' ');
    assert.match(alt,/282\.000 €/);assert.match(alt,/Abgegeben am [\d.]+ an Familie Muster/);assert.doesNotMatch(alt,/Aufzug/);assert.equal(await page.locator('#kbStand').count(),0);assert.equal(await page.locator('[data-act="import"]').count(),0);
    await page.click('.tab[data-tab="positionen"]');assert.equal(await page.locator('.ktab textarea, .ktab input').count(),0,'im Stand lässt sich nichts ändern');await foto(page,'24-stand-ansehen');
    const vorher=(await stand(page)).server_revision;await page.locator('.kb-banner a',{hasText:'Was ist seitdem anders?'}).click();await seit.waitFor();assert.doesNotMatch(page.url(),/stand=/);assert.equal((await stand(page)).server_revision,vorher,'Ansehen ändert nichts');

    // Falsch eingetragen: berichtigen oder zurücknehmen; der Stand bleibt.
    await page.click('.kb-actions [data-tab="bericht"]');await zeile.locator('button',{hasText:'Abgabe berichtigen …'}).click();await dlg.waitFor();
    assert.equal(await dlg.locator('[name="an"]').inputValue(),'Familie Muster');await dlg.locator('#kbAbgabeZurueck').click();
    await zeile.locator('button',{hasText:'Abgegeben …'}).waitFor();assert.equal(await zeile.locator('.chip',{hasText:'abgegeben'}).count(),0);assert.match(await zeile.textContent(),/Festgehalten am/);
    await zeile.locator('button',{hasText:'Abgegeben …'}).click();await dlg.waitFor();assert.equal(await dlg.locator('#kbAbgabeZurueck').count(),0,'nichts zurückzunehmen');await dlg.locator('button[type="submit"]').click();await zeile.locator('.chip',{hasText:'abgegeben'}).waitFor();
    await page.click('.tab[data-tab="vergleich"]');await seit.waitFor();

    // Die Kostenschätzung aus einem Stand statt von Hand.
    await page.selectOption('[data-ks-stand]',v.id);await gespeichert(page);
    assert.deepEqual(Object.fromEntries(Object.entries((await stand(page)).state.kostenschaetzung).filter(([,x])=>x)),{'300':'222000.00','400':'60000.00'});
    assert.deepEqual(fehler,[],'Fehler auf der Seite');
  }finally{await ctx.close()}
});

test('Mengen aus dem Modell: Eine IFC-Datei braucht keine Auswertung mehr; der abgelegte Stand des Projekts steht zur Wahl, und der nächste sagt, was anders ist',async()=>{
  const {ctx,page,fehler}=await oeffne(),datei=o=>({name:'Haus am Hang.ifc',mimeType:'application/octet-stream',buffer:Buffer.from(haus(o).ifc)}),glatt=async l=>(await l.textContent()).replace(/\s+/g,' ');
  const paket=n=>{for(const o of [path.join(root,'node_modules'),...(process.env.NODE_PATH||'').split(path.delimiter)])if(o&&fs.existsSync(path.join(o,n)))return path.join(o,n);throw Error('fehlt: '+n)};
  await ctx.route(/cdn\.jsdelivr\.net\/npm\/web-ifc/,r=>{const f=/web-ifc@[\d.]+\/(.*)$/.exec(new URL(r.request().url()).pathname)[1];return r.fulfill({contentType:f.endsWith('.wasm')?'application/wasm':'text/javascript',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(path.join(paket('web-ifc'),f))})});
  try{
    await anlegen(page);await gespeichert(page);const v=page.locator('#kbVorschau');
    await page.click('.kb-actions [data-act="import"]');await page.setInputFiles('#kbDatei',datei({fehler:true}));await v.locator('table').waitFor();assert.match(await glatt(v),/1 Bauteil hat im Modell keine Kostengruppe\. Die Zuordnung folgt der Tabelle des Büros; bitte ansehen\./);
    // Eine andere Datei im selben Fenster ersetzt die erste.
    await page.setInputFiles('#kbDatei',datei({}));await v.locator('.meta',{hasText:/^31 Zeilen gelesen, 11 Gruppen\.$/}).waitFor();assert.doesNotMatch(await glatt(v),/keine Kostengruppe/);assert.match(await glatt(v),/331AW-01Ziegel 36,5165,2 m²neu/);assert.equal(await page.inputValue('#kbModellstand'),'Modell vom 20.12.2026');
    await page.click('#kbUebernehmen');await page.locator('.pos[data-id="ac:AW-01:331"]').waitFor();await gespeichert(page);const [i]=await page.evaluate(()=>window.__fake.db.office_kosten_importe);assert.equal(i.zeilen.length,31);assert.equal(i.zeilen[0][2],kennung(101));
    // Der Stand, der im Reiter «Modell» liegt
    await page.evaluate(t=>{const p=window.__fake.db.office_kosten_instances[0].project_id;window.__fake.db.minds_work_files=[{id:'f2',project_id:p,name:'Haus am Hang.ifc',storage_path:'m/2',created_at:'2027-01-15T12:00:00Z',metadata:{modell:true,geschrieben:'2027-01-15T11:05:00'}}];window.MINDS_SUPABASE.storage={from:()=>({download:async()=>({data:new Blob([t]),error:null})})}},haus({stand:2}).ifc);
    await page.click('.kb-actions [data-act="import"]');await page.locator('#kbModelle button',{hasText:'Modell des Projekts, 15.01.2027'}).click();await v.locator('table').waitFor();const zeile=await glatt(v.locator('tr',{hasText:'AW-01'}));assert.match(zeile,/−0,8\d? m²/);assert.match(zeile,/1 geändert/);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Bauteile: Die Auswertung bleibt Zeile für Zeile; von der Position geht es zurück bis zum Bauteil, und der nächste Import sagt, welches anders ist',async()=>{
  const {ctx,page,fehler}=await oeffne();
  const csv=(...z)=>({name:'TBA Kosten Mengen.csv',mimeType:'text/csv',buffer:Buffer.from(['DIN 276:2018-12 (TBA);Bauteiltyp;Aufbau;Elementtyp;Ausgangsgeschoss;Element-ID;Eindeutige ID;Anzahl;Wandfläche netto;Oberfläche;Volumen netto',...z].join('\n'))});
  const glatt=async l=>(await l.textContent()).replace(/\u202f/g,' ');
  const lies=async datei=>{await page.click('.kb-actions [data-act="import"]');await page.setInputFiles('#kbDatei',datei);await page.locator('#kbVorschau table').waitFor()};
  try{
    await anlegen(page);await gespeichert(page);
    await lies(csv('331;AW-01;KS 17,5;Wand;EG;AW-001;{A1};1;20,00;;3,5','331;AW-01;KS 17,5;Wand;EG;AW-002;{A2};1;12,50;;2,2','331;AW-01;KS 17,5;Wand;1.OG;AW-003;{A3};1;18,00;;3,15','342;IW-02;GK;Wand;EG;IW-001;{B1};1;7,00;;','351;DE-01;Stahlbeton;Decke;EG;DE-001;{C1};1;;80,00;17,6'));
    assert.match(await glatt(page.locator('#kbVorschau')),/331AW-01KS 17,550,5 m²neu3 Zeilen/);assert.doesNotMatch(await page.locator('#kbVorschau').textContent(),/keine Spalte «Eindeutige ID»/);
    await page.fill('#kbModellstand','Vorabzug 01');await page.click('#kbUebernehmen');await page.locator('.pos[data-id="ac:AW-01:331"]').waitFor();await gespeichert(page);
    let i=await page.evaluate(()=>window.__fake.db.office_kosten_importe);assert.equal(i.length,1);assert.equal(i[0].modellstand,'Vorabzug 01');assert.match(i[0].datei_hash,/^[0-9a-f]{64}$/);assert.equal(i[0].zeilen.length,5);assert.deepEqual(i[0].zeilen[1].slice(0,5),['331','AW-01','{A2}','AW-002','EG']);
    let s=(await stand(page)).state;assert.equal(s.importe[0].id,i[0].id);assert.match(s.positionen.find(p=>p.id==='ac:AW-01:331').mengenquelle.text,/Modell Vorabzug 01$/);
    // Der nächste Stand des Modells: eine Wand kürzer, eine neu, eine weg; die Innenwand fehlt ganz.
    await lies(csv('331;AW-01;KS 17,5;Wand;EG;AW-001;{A1};1;20,00;;3,5','331;AW-01;KS 17,5;Wand;EG;AW-002;{A2};1;10,25;;1,8','331;AW-01;KS 17,5;Wand;2.OG;AW-004;{A4};1;6,00;;1','351;DE-01;Stahlbeton;Decke;EG;DE-001;{C1};1;;80,00;17,6'));
    const vor=await glatt(page.locator('#kbVorschau'));assert.match(vor,/331AW-01KS 17,536,25 m²−14,25 m²1 neu, 1 entfallen, 1 geändert/);assert.match(vor,/351DE-01Stahlbeton80 m²gleichalle gleich/);assert.match(vor,/342IW-027 m²nicht mehr im Modell/);await foto(page,'30-import-bauteile');
    await page.click('#kbUebernehmen');await page.waitForFunction(()=>window.__fake.db.office_kosten_importe.length===2);await gespeichert(page);
    // Von der Position zurück: aus welchen Bauteilen, in welchem Geschoss, was sich daran geändert hat, in welcher Zeile der Datei.
    await page.click('.pos[data-id="ac:AW-01:331"] .mehr');await page.click('[data-act="bauteile"]');const d=page.locator('#kbBauteile');await d.locator('table').first().waitFor();const text=await glatt(d);
    assert.match(text,/36,25 m² aus 3 Zeilen der Auswertung in 2 Geschossen, gezählt ist die Spalte «Wandfläche netto»\./);assert.match(text,/EG 2 Zeilen30,25 m²/);assert.match(text,/AW-002WandKS 17,510,25 m²vorher 12,5 m²3/);assert.match(text,/AW-004WandKS 17,56 m²neu4/);assert.match(text,/Nicht mehr hierAW-0031\.OG18 m²nicht mehr im Modell/);
    await foto(page,'31-bauteile');await page.click('#kbBauteile [data-dlg="zu"]');
    // Ein Rezept, das jemand danach anlegt, gilt ohne neue Datei.
    await page.click('.tab[data-tab="quellen"]');assert.equal(await page.locator('[data-act="neu-verteilen"]').count(),0);await page.click('[data-act="rezept-vorschlag"][data-typ="AW-01"]');await page.locator('[data-act="neu-verteilen"]').click();
    await page.locator('.kb-banner',{hasText:'Mengen neu verteilt: 2 neue, 2 aktualisierte Positionen.'}).waitFor();await gespeichert(page);s=(await stand(page)).state;assert.equal(s.positionen.find(p=>p.id==='ac:AW-01:335').menge,'36.25');assert.equal(s.importe.length,2,'kein neuer Import');assert.equal(await page.locator('[data-act="neu-verteilen"]').count(),0);
    await page.click('.tab[data-tab="positionen"]');await page.click('.pos[data-id="ac:AW-01:331"] .mehr');
    // Wer die Menge von Hand ändert, sieht dort beide Zahlen.
    await page.fill('.inspektor [data-key="pos:ac:AW-01:331:menge"]','40');await page.locator('.inspektor [data-key="pos:ac:AW-01:331:menge"]').press('Tab');await gespeichert(page);await page.click('[data-act="bauteile"]');await d.locator('table').first().waitFor();
    assert.match(await glatt(d),/In der Position stehen 40 m²; die Menge ist seit dem Einlesen geändert worden\./);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Eine Auswertung ohne «Eindeutige ID», und die Liste lässt sich nicht aufbewahren: Die Mengen kommen trotzdem',async()=>{
  const {ctx,page,fehler}=await oeffne();
  try{
    await anlegen(page);await gespeichert(page);await page.evaluate(()=>{window.__fake.keineImporte=true});
    await page.click('.kb-actions [data-act="import"]');await page.setInputFiles('#kbDatei',exportDatei);await page.locator('#kbVorschau table').waitFor();
    assert.match(await page.locator('#kbVorschau').textContent(),/hat keine Spalte «Eindeutige ID». Die Mengen stimmen auch so/);await page.click('#kbUebernehmen');
    await page.locator('.kb-banner,.kb-meldung,[role="status"]',{hasText:'ließ sich nicht aufbewahren; die Mengen sind da'}).first().waitFor();await gespeichert(page);
    const s=(await stand(page)).state;assert.equal(s.positionen.find(p=>p.id==='ac:AW-01:331').menge,'238.75');assert.equal(s.importe[0].id,undefined);
    await page.click('.pos[data-id="ac:AW-01:331"] .mehr');assert.equal(await page.locator('[data-act="bauteile"]').count(),0,'ohne Liste kein Knopf');assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Stände am iPhone: ohne Querscrollen, und eine Abgabe in der Zukunft geht nicht',async()=>{
  const {ctx,page,fehler}=await oeffne({width:390,height:844});
  try{
    await anlegen(page);await gespeichert(page);
    await page.evaluate(()=>{const f=window.__fake,i=f.db.office_kosten_instances[0],p=(id,kg,t,m,ep)=>({id,kg,titel:t,modus:'menge',menge:m,einheit:'m²',mengenquelle:{art:'manuell'},kennwert:{art:'angebot',wert:ep,fundstelle:'Angebot'}});
      const alt=structuredClone(i.state);alt.positionen=[p('w','331','Eine Wand mit einem recht langen Namen, damit die Zeile umbricht','400','210')];i.state.positionen=[p('w','331','Eine Wand mit einem recht langen Namen, damit die Zeile umbricht','460','215'),p('x','334','Fenster','20','900')];
      f.db.office_kosten_versions=[{id:'v1',instance_id:i.id,label:'Kostenbesprechung mit der Bauherrschaft vor dem Bauantrag',state:alt,server_revision:3,created_at:'2026-11-02T09:00:00Z',abgegeben_am:'2026-11-03',abgegeben_an:'Eine Bauherrengemeinschaft mit langem Namen'},{id:'v2',instance_id:i.id,label:'Vor Übernahme aus dem Kostenvergleich «Fenster» · 05.11.2026',state:alt,server_revision:4,created_at:'2026-11-05T09:00:00Z'}];f.sichern()});
    await page.goto(page.url().split('#')[0]+'#tab=vergleich');await page.reload();await page.locator('#kbSeit').waitFor();await page.locator('.kb-ursache').first().waitFor();
    assert.equal(await page.locator('[data-seit]').inputValue(),'v1','verglichen wird zuerst mit dem, was abgegeben wurde');
    const breite=()=>page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
    assert.ok(await breite()<=0,'Vergleich');await foto(page,'25-iphone-vergleich');
    await page.click('.tab[data-tab="bericht"]');await page.locator('.kb-stand').first().waitFor();assert.ok(await breite()<=0,'Stände');await foto(page,'26-iphone-staende');
    await page.locator('.kb-stand',{hasText:'Vor Übernahme'}).locator('[data-act="stand-abgeben"]').click();const dlg=page.locator('#kbAbgabe');await dlg.waitFor();
    await dlg.locator('[name="an"]').fill('Bank');await dlg.locator('[name="am"]').evaluate(x=>{x.removeAttribute('max');x.value='2099-01-01'});await dlg.locator('button[type="submit"]').click();
    await page.waitForFunction(()=>/nicht in der Zukunft/.test(document.getElementById('kbAbgabeFehler')?.textContent||''));await dlg.locator('[data-dlg="zu"]').click();
    assert.equal(await page.evaluate(()=>window.__fake.db.office_kosten_versions[1].abgegeben_am??null),null);
    assert.deepEqual(fehler,[],'Fehler auf der Seite');
  }finally{await ctx.close()}
});

test('Entscheidungen mit Kosten: was entschieden und hier noch nicht eingerechnet ist; in eine vorhandene Position, als neue, oder ohne Folgen',async()=>{
  const {ctx,page,fehler}=await oeffne();
  try{
    await anlegen(page);await gespeichert(page);
    await page.evaluate(()=>{const F=window.__fake,i=F.db.office_kosten_instances[0],o=(id,text,x={})=>({id,text,...x}),z=(nr,daten)=>({id:'e'+nr,dokument_id:'liste',nr,daten:{status:'entschieden',entschieden_am:'2026-11-10',entscheider:'Familie Muster',...daten}});
      i.state.positionen=[{id:'w',kg:'335',titel:'Fassade Putz',modus:'menge',menge:'500',einheit:'m²',mengenquelle:{art:'archicad'},kennwert:{art:'bki',wert:'120',fundstelle:'BKI Neubau',brutto:false,regional:false}}];
      F.db.office_projektdokumente=[{id:'liste',project_id:F.PID,art:'entscheidungsliste'}];
      F.db.office_projektdokument_zeilen=[z(3,{thema:'Fassade',entscheidung:'B: Faserzement',empfehlung:'A',kostenbezug:'KG 335',optionen:[o('A','Putz',{kennwert:'120,00 €/m²',menge:'480 m²'}),o('B','Faserzement',{kennwert:'185,00 €/m²',menge:'480 m²',kennwert_quelle:'Datenpool: drei Projekte'})]}),
        z(4,{thema:'Aufzug',entscheidung:'A: Aufzug bis ins Dach',optionen:[o('A','Aufzug bis ins Dach',{betrag:'45.000 €'}),o('B','Aufzug bis 2. OG',{betrag:'38.000 €'})]}),
        z(5,{thema:'Farbe der Fenster',entscheidung:'A: Weiß',optionen:[o('A','Weiß',{kosten:'spart 2.000 €'}),o('B','Grau')]}),z(6,{status:'vorgelegt',thema:'Bodenbelag',entscheidung:'',optionen:[o('A','Eiche',{betrag:'9.000 €'})]})];F.sichern()});
    await page.reload();const karte=page.locator('.kb-entsch');await karte.waitFor();const text=async()=>(await karte.innerText()).replace(/\u202f/g,' ');
    assert.match(await text(),/Entscheidungen mit Kosten\s+3 offen[\s\S]*E-03 Fassade\s+B: Faserzement · 88\.800 € netto\s+31\.200 € mehr als A, unsere Empfehlung[\s\S]*E-04 Aufzug\s+A: Aufzug bis ins Dach · 45\.000 € netto\s+7\.000 € mehr als B[\s\S]*E-05 Farbe der Fenster\s+A: Weiß\s+spart 2\.000 €/);assert.doesNotMatch(await text(),/Bodenbelag/);await foto(page,'30-entscheidungen');
    // In die vorhandene Position: vorher steht da, was sich ändert; die Menge aus dem Modell bleibt.
    await karte.locator('li',{hasText:'E-03'}).getByRole('button',{name:/Einrechnen/}).click();const dlg=page.locator('#kbEntsch');await dlg.waitFor();const was=async()=>(await dlg.locator('#kbEntschWas').innerText()).replace(/\u202f/g,' ');
    assert.equal(await dlg.locator('[name=kg]').inputValue(),'335');assert.match(await was(),/^Neue Position in KG 335 .*: 88\.800 € netto\.$/);await dlg.locator('[name=wohin][value=da]').check();assert.equal(await was(),'Kennwert 120,00 €/m² → 185,00 €/m², Betrag 60.000 € → 92.500 € netto. Die Menge bleibt.');await foto(page,'31-einrechnen');
    await dlg.getByRole('button',{name:'Einrechnen'}).click();await dlg.waitFor({state:'detached'}).catch(()=>{});assert.match((await page.locator('.kb-banner.info').innerText()).replace(/\u202f/g,' '),/E-03 ist eingerechnet: Kennwert 120,00/);await gespeichert(page);
    let s=(await stand(page)).state;assert.deepEqual([s.positionen.length,s.positionen[0].menge,s.positionen[0].kennwert.wert,s.positionen[0].kennwert.art],[1,'500','185','eigen']);assert.match(s.positionen[0].kennwert.fundstelle,/^Entscheidungsliste E-03, Variante B \(entschieden am 10\.11\.2026, Familie Muster\): Faserzement/);assert.match(s.positionen[0].notiz.replace(/\u202f/g,' '),/^Bis \d\d\.\d\d\.\d{4}: 120,00 €\/m² \(BKI\)\.$/);assert.deepEqual([s.entscheidungen.e3.wie,s.entscheidungen.e3.position],['uebernommen','w']);
    // Als neue Position; eine Kostengruppe, die es nicht gibt oder die entfällt, sagt es.
    await page.click('.tabs [data-tab="uebersicht"]');await karte.locator('li',{hasText:'E-04'}).getByRole('button',{name:/Einrechnen/}).click();await dlg.waitFor();assert.equal(await was(),'In welche Kostengruppe?');assert.equal(await dlg.getByRole('button',{name:'Einrechnen'}).isDisabled(),true);
    await dlg.locator('[name=kg]').fill('199');assert.match(await was(),/KG 199 gibt es in dieser Gliederung nicht/);await dlg.locator('[name=kg]').fill('461');assert.match(await was(),/^Neue Position in KG 461.*45\.000 € netto\.$/);await dlg.getByRole('button',{name:'Einrechnen'}).click();await gespeichert(page);
    s=(await stand(page)).state;const neu=s.positionen.find(p=>p.kg==='461');assert.deepEqual([neu.modus,neu.betrag,neu.titel],['betrag','45000.00','Aufzug bis ins Dach']);
    await page.click('.tabs [data-tab="uebersicht"]');await karte.locator('li',{hasText:'E-05'}).getByRole('button',{name:/Ohne Folgen/}).click();assert.match(await text(),/eingerechnet[\s\S]*3 erledigt/);await gespeichert(page);
    // Erledigtes lässt sich nachlesen und wieder öffnen; anders entschieden, ist es von selbst wieder offen.
    await karte.locator('summary').click();assert.match(await text(),/E-05 Farbe der Fenster\s+Ohne Folgen für die Kosten am \d\d\.\d\d\.\d{4}, .+ · wieder öffnen/);await karte.locator('li',{hasText:'E-05'}).getByRole('button',{name:'wieder öffnen'}).click();assert.match(await text(),/1 offen/);await gespeichert(page);
    await page.evaluate(()=>{const z=window.__fake.db.office_projektdokument_zeilen.find(x=>x.id==='e4');z.daten.entscheidung='B: Aufzug bis 2. OG';window.__fake.sichern()});await page.reload();await karte.waitFor();assert.match(await text(),/2 offen[\s\S]*E-04 Aufzug\s+B: Aufzug bis 2\. OG · 38\.000 € netto\s+7\.000 € weniger als A\s+Seit dem letzten Eintrag anders entschieden\./);
    // Vor der Abgabe steht es bei dem, was zu diesem Stand gehört.
    await page.click('.tabs [data-tab="bericht"]');await page.fill('#kbStand input[name="label"]','Kostenbesprechung 2');await page.click('#kbStand button[value="abgeben"]');await page.locator('#kbAbgabe').waitFor();assert.match(await page.locator('#kbAbgabe').innerText(),/2 Entscheidungen mit Kosten sind nicht eingerechnet: E-04 Aufzug, E-05 Farbe der Fenster\./);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Kommt die Menge der Entscheidung aus einer Position, ist sie schon gewählt; ist diese aufgeteilt, gilt der neue Preis dem Ganzen',async()=>{
  const {ctx,page,fehler}=await oeffne();
  try{
    await anlegen(page);await gespeichert(page);
    await page.evaluate(()=>{const F=window.__fake,i=F.db.office_kosten_instances[0],teil=(id,kg,wert)=>({id,kg,titel:'Außenwand',modus:'menge',menge:'100',einheit:'m²',mengenquelle:{art:'manuell'},kennwert:{art:'bki',wert,fundstelle:'BKI Neubau',brutto:false,regional:false},aufteilung:'t:1'});
      i.state.positionen=[teil('p:mk1','331','120'),teil('p:mk2','335','80')];i.state.aufteilungen=[{id:'t:1',modus:'menge',kg:'330',kennwert:{wert:'200'},teile:[{position:'p:mk1',art:'rest'},{position:'p:mk2',art:'prozent',wert:'40'}]}];
      F.db.office_projektdokumente=[{id:'liste',project_id:F.PID,art:'entscheidungsliste'}];F.db.office_projektdokument_zeilen=[{id:'e3',dokument_id:'liste',nr:3,daten:{status:'entschieden',entschieden_am:'2026-11-10',thema:'Außenwand',entscheidung:'B: Holzrahmen',optionen:[{id:'A',text:'Ziegel'},{id:'B',text:'Holzrahmen',kennwert:'250,00 €/m²',menge:'100 m²',kobe_ref:i.id+':p:mk2'}]}}];F.sichern()});
    await page.reload();await page.locator('.kb-entsch').waitFor();await page.locator('.kb-entsch').getByRole('button',{name:/Einrechnen/}).click();const dlg=page.locator('#kbEntsch');await dlg.waitFor();
    assert.equal(await dlg.locator('[name=wohin][value=da]').isChecked(),true);assert.equal(await dlg.locator('[name=position]').inputValue(),'p:mk1');assert.equal((await dlg.locator('#kbEntschWas').innerText()).replace(/\s+/g,' '),'Kennwert 200,00 €/m² → 250,00 €/m², Betrag 20.000 € → 25.000 € netto. Die Menge bleibt.');
    await dlg.getByRole('button',{name:'Einrechnen'}).click();await dlg.waitFor({state:'detached'}).catch(()=>{});await gespeichert(page);const s=(await stand(page)).state;assert.deepEqual(s.positionen.map(p=>[p.kg,p.kennwert.wert]),[['331','150'],['335','100']]);assert.equal(s.aufteilungen[0].kennwert.wert,'250');
    await page.click('.tabs [data-tab="uebersicht"]');await page.locator('.kb-entsch',{hasText:'eingerechnet'}).waitFor();assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Entscheidungen mit Kosten am iPhone: eine Spalte, der Dialog passt; ohne Entscheidungen keine Karte',async()=>{
  const {ctx,page,fehler}=await oeffne({width:390,height:844});
  try{
    await anlegen(page);await gespeichert(page);assert.equal(await page.locator('.kb-entsch').count(),0);
    await page.evaluate(()=>{const F=window.__fake;F.db.office_projektdokumente=[{id:'liste',project_id:F.PID,art:'entscheidungsliste'}];F.db.office_projektdokument_zeilen=[{id:'e1',dokument_id:'liste',nr:1,daten:{status:'entschieden',thema:'Außenanlagen mit einem sehr langen Namen, der umbricht',entscheidung:'A: Natursteinpflaster im ganzen Vorbereich',optionen:[{id:'A',text:'Natursteinpflaster im ganzen Vorbereich',betrag:'64.000 €'}]}}];F.sichern()});
    await page.reload();await page.locator('.kb-entsch').waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.locator('.kb-entsch').scrollIntoViewIfNeeded();await foto(page,'32-entscheidungen-iphone');
    await page.locator('.kb-entsch [data-act=en-nehmen]').click();const d=await page.locator('#kbEntsch').evaluate(e=>{const r=e.getBoundingClientRect();return [r.left,r.right,e.scrollWidth-e.clientWidth]});assert.ok(d[0]>=0&&d[1]<=390&&d[2]<=1,String(d));if(FOTOS)await page.screenshot({path:path.join(FOTOS,'33-einrechnen-iphone.png')});assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
