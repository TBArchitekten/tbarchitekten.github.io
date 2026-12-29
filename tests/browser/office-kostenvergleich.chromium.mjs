// Kostenvergleich im echten Chromium mit synthetischem Supabase (30.11.2026). Kein Netz, keine Produktion, erfundene Bieter.
// Ablauf wie im Büro: anlegen → Bieter und Teilleistungen → Beträge (brutto und netto je Bieter) → Summen, günstigster,
// Nachlass → mit der Kostenberechnung verknüpfen → einen Betrag in die Kostenberechnung übernehmen → Stand festhalten →
// Preisspiegel. Dazu: Konflikt beim Speichern, der Assistent (Vorschlag, als Assistent gespeichert, rückgängig), die
// Ansicht für das übrige Office und das iPhone ohne Querscrollen. Bildschirmfotos nur, wenn KOSTEN_FOTOS auf einen Ordner zeigt.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../../',import.meta.url));
const fake=fs.readFileSync(new URL('./fixtures/fake-supabase-kostenvergleich.js',import.meta.url),'utf8');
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
const foto=async(page,name)=>{if(FOTOS)await page.screenshot({path:path.join(FOTOS,'kv-'+name+'.png'),fullPage:true})};
const adresse=p=>`http://localhost:${server.address().port}/${p}`;

async function oeffne({viewport={width:1440,height:1000},vorher=null}={}){
  const ctx=await browser.newContext({viewport,deviceScaleFactor:1,acceptDownloads:true});
  if(vorher)await ctx.addInitScript(vorher.fn,vorher.arg);
  const page=await ctx.newPage();
  const fehler=[];
  page.on('pageerror',e=>fehler.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co/,r=>r.abort());
  await page.goto(adresse('kostenvergleich.html'));
  await page.locator('h1',{hasText:'Kostenvergleiche'}).waitFor();
  return {ctx,page,fehler};
}
async function anlegen(page,titel='Holzbau'){
  await page.click('[data-act="neu"]');
  const dlg=page.locator('#kvDialog');await dlg.waitFor();
  await dlg.locator('input[name="titel"]').fill(titel);
  await dlg.locator('button[type="submit"]').click();
  await page.waitForURL(/kostenvergleich\.html\?id=/);
  await page.locator('.kv-titel-eingabe').waitFor();
}
const gespeichert=page=>page.waitForFunction(()=>/^gespeichert · Revision \d+$/.test(document.getElementById('kvSave')?.textContent||''));
const vergleich=page=>page.evaluate(()=>window.__fake.db.office_kostenvergleiche[0]);
const kobe=page=>page.evaluate(()=>window.__fake.db.office_kosten_instances[0]);
// Ein Feld ausfüllen und weitergehen (das Werkzeug übernimmt beim Verlassen des Feldes, wie in einer Tabelle).
async function eintragen(loc,text){await loc.fill(text);await loc.press('Tab')}
const betrag=(page,bieter,zeile)=>page.locator(`input[data-feld="betrag"][aria-label^="${bieter}, ${zeile}, Betrag"]`);
async function teilleistung(page,titel,gruppe='vergleichbar'){
  const vorher=await page.locator('textarea[data-feld="ztitel"]').count();
  if(gruppe==='vergleichbar')await page.click('.kv-werkzeuge [data-act="zeile-neu"]');
  else await page.click(`button.link[data-act="zeile-neu"][data-gruppe="${gruppe}"]`);
  await page.waitForFunction(n=>document.querySelectorAll('textarea[data-feld="ztitel"]').length===n+1,vorher);
  const neu=page.locator('textarea[data-feld="ztitel"]:focus');
  await neu.waitFor();
  await eintragen(neu,titel);
}
async function bieter(page,{name,angebot='',netto=false,nachlass=''}){
  await page.click('.kv-werkzeuge [data-act="bieter-neu"]');
  const name0=page.locator('.inspektor [data-feld="b-name"]');
  await page.waitForFunction(()=>document.activeElement?.dataset?.feld==='b-name');
  await eintragen(name0,name);
  if(angebot)await eintragen(page.locator('.inspektor [data-feld="b-angebot"]'),angebot);
  if(netto)await page.locator('.inspektor [data-feld="b-brutto"]').uncheck();
  if(nachlass)await eintragen(page.locator('.inspektor [data-feld="b-nachlass"]'),nachlass);
  await page.click('.inspektor [data-act="panel-zu"]');
  await page.locator('.inspektor').waitFor({state:'detached'});
}
const zeileId=async(page,titel)=>(await vergleich(page)).state.zeilen.find(z=>z.titel===titel)?.id;

test('Ablauf: anlegen, Bieter, Beträge brutto und netto, Kostenberechnung live, übernehmen, Stand, Preisspiegel',async()=>{
  const {ctx,page,fehler}=await oeffne();
  try{
    assert.match(await page.locator('.kb-wrap').textContent(),/Noch kein Kostenvergleich angelegt\./);
    await page.click('[data-act="neu"]');
    assert.deepEqual(await page.locator('#kvDialog select[name="projekt"] option').allTextContents(),['T-01 · Testhaus']);
    await page.click('#kvDialog [data-dlg="abbrechen"]');
    await anlegen(page);
    const neu=await vergleich(page);
    assert.equal(neu.owner_id,'11111111-1111-4111-8111-111111111111');
    assert.equal(neu.titel,'Holzbau');
    assert.equal(neu.state.schema,'tba.office.kostenvergleich.v1');
    assert.equal(neu.server_revision,1);
    // Der Abschnitt «Kostenvergleich» in Work, damit das Team ihn dort findet.
    assert.deepEqual(await page.evaluate(()=>window.__fake.db.office_project_abschnitte.map(x=>x.abschnitt)),['kostenvergleich']);
    assert.equal(await page.locator('.kv-leer').count(),1);
    assert.match(await page.locator('.kv-kopf-meta').textContent(),/0 Bieter · 0 Teilleistungen · Kostenberechnung LPH 5 live/);
    await foto(page,'1-leer');

    // Bieter: A mit Beträgen inkl. USt (wie im Angebot), B netto mit 3 % Nachlass.
    await bieter(page,{name:'Bieter A',angebot:'2026-08-28'});
    await bieter(page,{name:'Bieter B',netto:true,nachlass:'3'});
    await teilleistung(page,'Gerüst');
    await teilleistung(page,'Außenwände');
    await teilleistung(page,'Elektro','weitere');
    await eintragen(betrag(page,'Bieter A','Gerüst'),'48.219,37');
    await eintragen(betrag(page,'Bieter B','Gerüst'),'43800');
    await eintragen(betrag(page,'Bieter A','Außenwände'),'211.904,55');
    await eintragen(betrag(page,'Bieter B','Außenwände'),'176230,4');
    await eintragen(betrag(page,'Bieter B','Elektro'),'79.500');
    // Tippfehler: kein Betrag, der Wert bleibt, ein Hinweis erklärt die Schreibweise.
    await eintragen(betrag(page,'Bieter A','Elektro'),'12,34,5');
    await page.locator('.kb-banner.info',{hasText:'«12,34,5» ist kein Betrag'}).waitFor();
    assert.equal(await betrag(page,'Bieter A','Elektro').inputValue(),'');
    const feldA=betrag(page,'Bieter A','Elektro');
    const [zE,bA]=[await feldA.getAttribute('data-z'),await feldA.getAttribute('data-b')];
    await page.locator(`select[data-feld="status"][data-z="${zE}"][data-b="${bA}"]`).selectOption('nicht_angeboten');
    await gespeichert(page);
    const st=(await vergleich(page)).state;
    assert.deepEqual(st.bieter.map(b=>[b.name,b.brutto,b.nachlass,b.angebot]),[['Bieter A',true,'','2026-08-28'],['Bieter B',false,'3','']]);
    assert.deepEqual(st.zeilen.map(z=>[z.titel,z.gruppe]),[['Gerüst','vergleichbar'],['Außenwände','vergleichbar'],['Elektro','weitere']]);
    assert.equal(st.zeilen[0].werte[st.bieter[0].id].betrag,'48219.37');
    assert.equal(st.zeilen[1].werte[st.bieter[1].id].betrag,'176230.4');
    assert.equal(st.zeilen[2].werte[st.bieter[0].id].status,'nicht_angeboten');
    // Die eingegebene Seite bleibt genau, die andere ist umgerechnet; je Zeile der günstigste.
    assert.equal(await betrag(page,'Bieter A','Gerüst').inputValue(),'48.219,37');
    const zelleB=page.locator('td',{has:betrag(page,'Bieter B','Gerüst')});
    assert.match(await zelleB.locator('.kv-umgerechnet').textContent(),/52\.122,00\s€ brutto/);
    assert.equal(await page.locator('td',{has:betrag(page,'Bieter A','Gerüst')}).locator('.chip-guenstig').count(),1);
    assert.equal(await page.locator('td',{has:betrag(page,'Bieter B','Außenwände')}).locator('.chip-guenstig').count(),1);
    // Summen brutto: vergleichbar, Nachlass, Wertung, weitere, gesamt; B ist in der Wertung günstiger.
    const fuss=await page.locator('.kv-tab tfoot').textContent();
    assert.match(fuss,/260\.123,92\s€/);
    assert.match(fuss,/261\.836,18\s€/);
    assert.match(fuss,/− 7\.855,09\s€/);
    assert.match(fuss,/253\.981,09\s€/);
    assert.match(fuss,/\+2,4\s%\s\(\+6\.143\s€\) zum günstigsten/);
    assert.doesNotMatch(fuss,/(^|[^\d.])0,00\s€/,'ohne Werte steht ein Strich, nicht 0,00 €');
    assert.match(fuss,/94\.605,00\s€/);
    assert.match(fuss,/345\.747,94\s€/);
    assert.match(fuss,/2 von 3 Teilleistungen angeboten/);
    // Oben das Ergebnis: B ist in der Wertung vorn.
    assert.match(await page.locator('.kv-erg-zeile.ist-erster').textContent(),/Bieter B.*günstigster/s);
    await foto(page,'2-beträge');
    // Netto: dieselben Angebote, die Sicht bleibt gemerkt.
    await page.click('[data-act="sicht"][data-sicht="netto"]');
    assert.match(await page.locator('td',{has:betrag(page,'Bieter A','Gerüst')}).locator('.kv-umgerechnet').textContent(),/40\.520,48\s€ netto/);
    assert.match(await page.locator('.kv-tab tfoot').textContent(),/220\.030,40\s€/);
    assert.equal(await page.evaluate(()=>localStorage.getItem('tba.office.kostenvergleich.ansicht')),'{"sicht":"netto"}');
    await page.click('[data-act="sicht"][data-sicht="brutto"]');

    // Mit der Kostenberechnung verknüpfen: Gerüst mit KG 391 und 392, Außenwände mit KG 331.
    await page.click(`[data-act="zeile"][data-z="${await zeileId(page,'Gerüst')}"].kv-mehr`);
    const panel=page.locator('.inspektor .panel');
    await panel.locator('input[data-feld="link-kg"][value="391"]').check();
    await panel.locator('input[data-feld="link-kg"][value="392"]').check();
    await page.locator('.inspektor .panel',{hasText:'59.250,00'}).waitFor();
    await page.click('.inspektor [data-act="panel-zu"]');
    await page.click(`[data-act="zeile"][data-z="${await zeileId(page,'Außenwände')}"].kv-mehr`);
    // Suchen grenzt den Baum ein.
    await eintragen(panel.locator('input[data-feld="suche"]'),'Wand');
    await panel.locator('input[data-feld="link-kg"][value="391"]').waitFor({state:'detached'});
    await panel.locator('input[data-feld="link-kg"][value="331"]').check();
    await gespeichert(page);
    const kobeZellen=await page.locator('tbody td.kv-kobe .big-num').allTextContents();
    assert.deepEqual(kobeZellen.map(t=>t.replace(/\s/g,' ')),['70.507,50 €','59.500,00 €']);
    assert.match(await page.locator('.kv-tab tfoot').textContent(),/zur Kostenberechnung/);
    await foto(page,'3-verknüpft');

    // In die Kostenberechnung übernehmen: der günstigste (B) ist vorgewählt; vorher hält die Kostenberechnung ihren Stand fest.
    const kobeVorher=await kobe(page);
    assert.equal(await panel.locator('input[name="kvUebernahme"]:checked').inputValue(),(await vergleich(page)).state.bieter[1].id);
    await panel.locator('[data-act="uebernehmen"]').click();
    await page.locator('#kvDialog',{hasText:'Betrag von Bieter B übernehmen?'}).waitFor();
    await page.locator('#kvDialog button[type="submit"]').click();
    await page.locator('.kb-banner.info',{hasText:'Übernommen: Bieter B, 176.230,40 € netto in KG 331. 1 Position zählt dort nicht mehr.'}).waitFor();
    await gespeichert(page);
    const versionen=await page.evaluate(()=>window.__fake.db.office_kosten_versions);
    assert.equal(versionen.length,1);
    assert.match(versionen[0].label,/^Vor Übernahme aus dem Kostenvergleich «Holzbau» · \d{2}\.\d{2}\.\d{4}$/);
    assert.equal(versionen[0].server_revision,kobeVorher.server_revision);
    assert.deepEqual(versionen[0].state,kobeVorher.state);
    const kobeNach=await kobe(page);
    assert.equal(kobeNach.server_revision,kobeVorher.server_revision+1);
    const pos=kobeNach.state.positionen.find(p=>p.kennwert?.art==='angebot');
    assert.equal(pos.kg,'331');
    assert.equal(pos.modus,'betrag');
    assert.equal(pos.betrag,'176230.4');
    assert.equal(pos.kennwert.fundstelle,'Bieter B · Kostenvergleich «Holzbau», Außenwände');
    assert.equal(kobeNach.state.positionen.find(p=>p.id==='k1').status,'entfaellt');
    const z2=(await vergleich(page)).state.zeilen.find(z=>z.titel==='Außenwände');
    assert.equal(z2.uebernommen.position,pos.id);
    assert.deepEqual(z2.kobe.kgs,['331']);
    // Die Zeile zeigt, was übernommen ist, und rechnet mit dem neuen Stand der Kostenberechnung.
    assert.equal(await page.locator('.chip-src',{hasText:'übernommen: Bieter B'}).count(),1);
    assert.deepEqual((await page.locator('tbody td.kv-kobe .big-num').allTextContents()).map(t=>t.replace(/\s/g,' ')),['70.507,50 €','209.714,18 €']);
    assert.match(await panel.textContent(),/übernommen Bieter B am \d{2}\.\d{2}\.\d{4}, 176\.230,40\s€ netto/);
    await foto(page,'4-übernommen');
    await page.click('.inspektor [data-act="panel-zu"]');
    // Das Gerüst liegt in zwei Kostengruppen: Der Betrag wird aufgeteilt wie die Kosten, die er ersetzt; vorher steht da, wie.
    await page.click(`[data-act="zeile"][data-z="${await zeileId(page,'Gerüst')}"].kv-mehr`);await panel.locator('[data-act="uebernehmen"]').click();
    await page.locator('#kvDialog',{hasText:/Der Betrag wird aufgeteilt wie die Kosten, die er ersetzt: KG 391 64,6\s%, KG 392 35,4\s%\. In der Kostenberechnung lassen sich die Anteile ändern\./}).waitFor();
    await page.locator('#kvDialog button[type="submit"]').click();await page.locator('.kb-banner.info',{hasText:/ netto in KG 391, 392\. 2 Positionen zählen dort nicht mehr\./}).waitFor();await gespeichert(page);
    const geteilt=(await kobe(page)).state,teile=geteilt.positionen.filter(p=>p.aufteilung);assert.deepEqual(teile.map(p=>p.kg),['391','392']);assert.equal(geteilt.aufteilungen.length,1);
    assert.equal(Math.round(teile.reduce((x,p)=>x+Number(p.betrag),0)*100),Math.round(Number(geteilt.aufteilungen[0].betrag)*100),'auf den Cent');
    await page.click('.inspektor [data-act="panel-zu"]');

    // Vergabevorschlag von Hand.
    await page.locator('select[data-feld="vergabe-bieter"]').selectOption({label:'Bieter B'});
    await eintragen(page.locator('textarea[data-feld="vergabe-text"]'),'Bieter B, vorbehaltlich Statik.');
    // Stand festhalten.
    await page.click('[data-act="stand"]');
    await eintragen(page.locator('#kvDialog input[name="label"]'),'vor dem Bietergespräch');
    await page.locator('#kvDialog button[type="submit"]').click();
    await page.locator('.kb-banner.info',{hasText:'Stand «vor dem Bietergespräch» festgehalten.'}).waitFor();
    await page.locator('.kv-staende li',{hasText:'vor dem Bietergespräch'}).waitFor();
    const staende=await page.evaluate(()=>window.__fake.db.office_kostenvergleich_versions);
    assert.equal(staende.length,1);
    assert.equal(staende[0].state.vergabe.text,'Bieter B, vorbehaltlich Statik.');
    // Preisspiegel als Excel.
    const [datei]=await Promise.all([page.waitForEvent('download'),page.click('[data-act="excel"]')]);
    assert.match(datei.suggestedFilename(),/^Kostenvergleich_T-01_Holzbau_\d{4}-\d{2}-\d{2}\.xlsx$/);
    const bytes=fs.readFileSync(await datei.path());
    assert.equal(bytes.subarray(0,2).toString(),'PK');
    assert.ok(bytes.length>2000);
    await foto(page,'5-stand');
    // Neu laden: alles da. Ein Vergleich mit Inhalt öffnet zum Lesen; «Bearbeiten» bringt die Felder zurück.
    await page.reload();
    await page.locator('.kv-titel-eingabe').waitFor();
    assert.equal(await page.locator('input[data-feld="betrag"]').count(),0);
    await page.click('[data-act="bearbeiten"]');
    assert.equal(await betrag(page,'Bieter A','Außenwände').inputValue(),'211.904,55');
    assert.equal(await page.locator('select[data-feld="vergabe-bieter"] option:checked').textContent(),'Bieter B');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Konflikt beim Speichern: nichts überschrieben, neu laden oder als Datei sichern',async()=>{
  const {ctx,page,fehler}=await oeffne();
  try{
    await anlegen(page,'Fenster');
    await teilleistung(page,'Fenster und Haustür');
    await gespeichert(page);
    const rev=(await vergleich(page)).server_revision;
    // Jemand anderes hat inzwischen gespeichert.
    await page.evaluate(()=>{const r=window.__fake.db.office_kostenvergleiche[0];r.server_revision+=1;r.state.titel='Anderswo';window.__fake.sichern()});
    await eintragen(page.locator('.kv-titel-eingabe'),'Fenster neu');
    await page.locator('.kb-banner.warn',{hasText:'Nicht gespeichert'}).waitFor();
    assert.equal((await vergleich(page)).state.titel,'Anderswo','die fremde Änderung bleibt');
    assert.equal((await vergleich(page)).server_revision,rev+1);
    const [datei]=await Promise.all([page.waitForEvent('download'),page.click('[data-act="sichern"]')]);
    const gesichert=JSON.parse(fs.readFileSync(await datei.path(),'utf8'));
    assert.equal(gesichert.state.titel,'Fenster neu');
    await foto(page,'6-konflikt');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Assistent: Vorschlag prüfen, übernehmen (als Assistent gespeichert) und rückgängig machen',async()=>{
  const {ctx,page,fehler}=await oeffne();
  try{
    await anlegen(page);
    await teilleistung(page,'Gerüst');
    await gespeichert(page);
    const as=page.locator('#kvAssistent');
    await as.waitFor({state:'visible'});
    await page.click('#asToggle');
    await page.locator('#asBody').waitFor({state:'visible'});
    await page.waitForFunction(()=>/test-modell/.test(document.getElementById('asModell')?.textContent||''));
    assert.equal(await as.locator('.as-start').count(),5);
    await page.fill('#asText','Werte das Angebot aus.');
    await page.click('#asSenden');
    const karte=as.locator('.as-karte');
    await karte.waitFor();
    const text=await karte.textContent();
    assert.match(text,/1 Bieter · 1 Teilleistung · 2 Beträge/);
    assert.match(text,/Bieter C/);
    assert.match(text,/60\.000,00 €/);
    assert.match(text,/150\.000,00 €/);
    assert.match(await as.locator('.as-fragen').textContent(),/Ist die Statik enthalten\?/);
    const anfrage=await page.evaluate(()=>window.__fake.anfragen.find(a=>a.body.action==='frage').body);
    assert.equal(anfrage.expected_revision,(await vergleich(page)).server_revision);
    assert.equal(anfrage.tabelle,null);
    assert.deepEqual(anfrage.attachments,[]);
    assert.equal((await vergleich(page)).state.bieter.length,0,'vor dem Übernehmen ändert sich nichts');
    await karte.locator('[data-as="uebernehmen"]').click();
    await as.locator('.as-msg.ok',{hasText:'Übernommen: 1 Bieter, 1 Teilleistung, 2 Beträge'}).waitFor();
    await gespeichert(page);
    // Gespeichert über office_kostenvergleich_ki_speichern mit der Anfrage der Person (das Projekt-Ereignis nennt den Assistenten).
    const ki=await page.evaluate(()=>window.__fake.rpcs.filter(x=>x.name==='office_kostenvergleich_ki_speichern').map(x=>x.args));
    assert.equal(ki.length,1);
    assert.equal(ki[0].p_anfrage,'Werte das Angebot aus.');
    assert.equal(ki[0].p_revision+1,(await vergleich(page)).server_revision);
    const s=(await vergleich(page)).state;
    assert.deepEqual(s.bieter.map(b=>[b.name,b.angebot,b.brutto]),[['Bieter C','2026-09-25',true]]);
    assert.deepEqual(s.zeilen.map(z=>z.titel),['Gerüst','Dach']);
    assert.equal(s.zeilen[0].werte[s.bieter[0].id].umfang,'ohne Statik');
    assert.equal(await page.locator('.kv-bieter-kopf button',{hasText:'Bieter C'}).count(),1);
    await foto(page,'7-assistent');
    // Rückgängig, solange nichts anderes geändert wurde: das ist wieder die Person.
    await as.locator('[data-as="rueckgaengig"]').click();
    await as.locator('.as-msg.ok',{hasText:'Rückgängig gemacht'}).waitFor();
    await gespeichert(page);
    assert.equal(await page.evaluate(()=>window.__fake.rpcs.filter(x=>x.name==='office_kostenvergleich_ki_speichern').length),1);
    const z=(await vergleich(page)).state;
    assert.equal(z.bieter.length,0);
    assert.deepEqual(z.zeilen.map(x=>x.titel),['Gerüst']);
    const verlauf=await page.evaluate(()=>window.__fake.db.office_kostenvergleich_dialogue_messages.map(m=>m.role+':'+m.event_kind));
    assert.deepEqual(verlauf,['user:question','assistant:proposal','assistant:receipt','assistant:receipt']);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Das übrige Office sieht den Vergleich nur an; auf dem iPhone ohne Querscrollen',async()=>{
  const vorgabe={schema:'tba.office.kostenvergleich.v1',titel:'Fenster',kostenberechnung:'',
    bieter:[{id:'b1',name:'Bieter Eins',angebot:'2026-08-28',art:'angebot',brutto:true},{id:'b2',name:'Bieter Zwei',angebot:'2026-09-25',art:'richtpreis',brutto:true}],
    zeilen:[{id:'z1',titel:'Fenster und Haustür',gruppe:'vergleichbar',werte:{b1:{betrag:'318240.6',umfang:'ohne Verschattung',status:''},b2:{betrag:'297615',umfang:'ohne Verschattung',status:''}},kobe:{kgs:['331'],positionen:[],betrag:'',notiz:''},notiz:''},
      {id:'z2',titel:'Insektenschutz',gruppe:'weitere',werte:{b1:{betrag:'',umfang:'',status:'nachfragen'},b2:{betrag:'4200',umfang:'',status:''}},kobe:{kgs:[],positionen:[],betrag:'',notiz:''},notiz:''}],
    vergabe:{bieter:'',text:''}};
  const vorher={fn:v=>{window.__kvRolle='fremd';window.__kvVergleich=v},arg:vorgabe};
  for(const [name,viewport] of [['desktop',{width:1440,height:1000}],['iphone',{width:390,height:844}]]){
    const {ctx,page,fehler}=await oeffne({viewport,vorher});
    try{
      assert.equal(await page.locator('[data-act="neu"]').count(),0,'anlegen nur Projektleitung und Team');
      const karte=page.locator('.liste .card',{hasText:'Fenster'});
      assert.match(await karte.textContent(),/2 Bieter · 2 Teilleistungen · günstigster vergleichbar: Bieter Zwei, 297\.615,00\s€ brutto/);
      await karte.locator('a',{hasText:'Öffnen'}).click();
      await page.locator('h1',{hasText:'Fenster'}).waitFor();
      assert.equal(await page.locator('.kb-banner.info',{hasText:'Nur Ansicht: Fortschreiben können das Projektteam'}).count(),1);
      assert.equal(await page.locator('#kvSave').textContent(),'');
      assert.equal(await page.locator('input[data-feld="betrag"]').count(),0);
      assert.equal(await page.locator('[data-act="stand"],[data-act="bieter-neu"],[data-act="zeile-neu"]').count(),0);
      assert.equal(await page.locator('[data-act="excel"]').count(),1);
      assert.match(await page.locator('.kv-tab tbody').textContent(),/318\.240,60\s€.*nachfragen/s);
      assert.equal((await page.locator('.kv-tab tbody').textContent()).match(/nachfragen/g).length,1,'nachfragen steht einmal da');
      assert.match(await page.locator('.kv-tab tfoot tr',{hasText:'Weitere Leistungen'}).locator('td.kv-kobe').textContent(),/^–$/);
      assert.match(await page.locator('.kv-tab thead').textContent(),/Richtpreisangebot vom 25\.09\.2026/);
      // Die Zeile mit der Kostenberechnung: KG 331 live.
      assert.deepEqual((await page.locator('tbody td.kv-kobe .big-num').allTextContents()).map(t=>t.replace(/\s/g,' ')),['59.500,00 €']);
      if(name==='iphone'){
        const breite=await page.evaluate(()=>({seite:document.documentElement.scrollWidth,fenster:innerWidth,tabelle:document.querySelector('.kv-scroll').scrollWidth>document.querySelector('.kv-scroll').clientWidth}));
        assert.ok(breite.seite<=breite.fenster,'die Seite scrollt quer: '+JSON.stringify(breite));
        assert.ok(breite.tabelle,'die Tabelle scrollt in ihrem Rahmen');
      }
      await foto(page,'8-ansicht-'+name);
      assert.deepEqual(fehler,[]);
    }finally{await ctx.close()}
  }
});

// Lesen (Gari, 30.11.2026: «batallo para entender a primera vista qué estoy comparando con qué»): oben das Ergebnis nach
// Rang mit der Kostenberechnung als Bezug, darunter je Zelle ein Betrag in derselben Sicht, der günstigste der Zeile
// hinterlegt; ein Teilangebot zählt in der Summe, wird aber nicht als günstigster markiert und sagt es oben.
test('Lesen: Ergebnis oben, ein Betrag je Zelle in derselben Sicht, Teilangebot, Notiz, Bearbeiten',async()=>{
  const lang='Bieter Eins mit Fensterbänken außen, Bieter Zwei ohne; beide ohne Innenfensterbänke. Die Eventualpositionen sind nicht enthalten und werden im Bietergespräch geklärt, ebenso die Montage.';
  const vorgabe={schema:'tba.office.kostenvergleich.v1',titel:'Fenster',kostenberechnung:'',
    bieter:[{id:'b1',name:'Bieter Eins',produkt:'Fabrikat Nord',angebot:'2026-08-24',art:'angebot',brutto:true},{id:'b2',name:'Bieter Zwei',angebot:'',art:'angebot',brutto:false}],
    zeilen:[{id:'z1',titel:'Außenwände',gruppe:'vergleichbar',werte:{b1:{betrag:'61880',umfang:'mit Fensterbänken außen',status:''},b2:{betrag:'48500',umfang:'',status:''}},kobe:{kgs:['331'],positionen:[],betrag:'',notiz:''},notiz:lang},
      {id:'z2',titel:'Putz außen',gruppe:'vergleichbar',werte:{b1:{betrag:'2380',umfang:'nur Mehrkosten Sockel',status:'teilweise'},b2:{betrag:'21000',umfang:'',status:''}},kobe:{kgs:['335'],positionen:[],betrag:'',notiz:''},notiz:''},
      {id:'z3',titel:'Gerüst',gruppe:'weitere',werte:{b1:{betrag:'',umfang:'',status:'nicht_angeboten'},b2:{betrag:'19800',umfang:'',status:''}},kobe:{kgs:['392'],positionen:[],betrag:'',notiz:''},notiz:''}],
    vergabe:{bieter:'',text:''}};
  const vorher={fn:v=>{window.__kvVergleich=v;try{localStorage.removeItem('tba.office.kostenvergleich.ansicht')}catch{}},arg:vorgabe};
  for(const [name,viewport] of [['desktop',{width:1440,height:1000}],['iphone',{width:390,height:844}]]){
    const {ctx,page,fehler}=await oeffne({viewport,vorher});
    try{
      await page.locator('.liste .card',{hasText:'Fenster'}).locator('a',{hasText:'Öffnen'}).click();
      await page.locator('.kv-ergebnis').waitFor();
      // Zum Lesen: keine Felder, «Bearbeiten» statt «+ Bieter».
      assert.equal(await page.locator('input[data-feld="betrag"]').count(),0);
      assert.equal(await page.locator('[data-act="bearbeiten"]').textContent(),'Bearbeiten');
      assert.equal(await page.locator('.kv-werkzeuge [data-act="bieter-neu"]').count(),0);
      // Ergebnis brutto: Eins vorn (mit einem Teilangebot, das dabeisteht), Zwei +28,7 %, die Kostenberechnung als Bezug.
      const erg=page.locator('.kv-erg-zeile');
      assert.deepEqual((await erg.locator('.kv-erg-name > :first-child').allTextContents()),['Bieter Eins','Bieter Zwei','Kostenberechnung']);
      assert.deepEqual((await erg.locator('.kv-erg-betrag').allTextContents()).map(t=>t.replace(/\s/g,' ')),['64.260,00 €','82.705,00 €','83.300,00 €']);
      const eins=await erg.nth(0).innerText(),zwei=await erg.nth(1).innerText();
      assert.match(eins,/günstigster/);assert.match(eins,/1 Teilleistung nur teilweise angeboten/);assert.match(eins,/Fabrikat Nord/);
      assert.match(eins,/−22,9\s%\szur Kostenberechnung/);
      assert.match(zwei,/\+28,7\s%\s\(\+18\.445\s€\) zum günstigsten/);
      assert.equal(await page.locator('.kv-ergebnis h2').textContent(),'Summe der vergleichbaren Leistungen');
      assert.equal(await page.locator('.kv-erg-zeile.ist-erster .kv-erg-rang').textContent(),'1');
      assert.match(await page.locator('.kv-erg-fuss').textContent(),/Mit den weiteren Leistungen: Bieter Eins 64\.260,00\s€ · Bieter Zwei 106\.267,00\s€/);
      // Kopf: Fabrikat unter dem Bieter.
      assert.equal(await page.locator('.kv-tab thead .kv-produkt').textContent(),'Fabrikat Nord');
      // Zellen: ein Betrag in der Sicht, der günstigste der Zeile hinterlegt, Abweichung zur Kostenberechnung.
      const zeile=t=>page.locator('.kv-tab tbody tr',{has:page.locator('.kv-titel',{hasText:t})});
      const wand=zeile('Außenwände').locator('td.kv-z');
      assert.match(await wand.nth(0).innerText(),/61\.880,00\s€[\s\S]*\+4\s%\szur Kostenberechnung/);
      assert.match(await wand.nth(1).innerText(),/57\.715,00\s€[\s\S]*−3\s%\szur Kostenberechnung/);
      assert.deepEqual(await wand.evaluateAll(t=>t.map(x=>x.classList.contains('ist-guenstig'))),[false,true]);
      // Teilangebot: markiert, ohne Abweichung, kein günstigster in der Zeile.
      const putz=zeile('Putz außen').locator('td.kv-z');
      assert.match(await putz.nth(0).innerText(),/2\.380,00\s€[\s\S]*teilweise[\s\S]*nur Mehrkosten Sockel/);
      assert.doesNotMatch(await putz.nth(0).innerText(),/zur Kostenberechnung/);
      assert.equal(await zeile('Putz außen').locator('td.ist-guenstig').count(),0);
      assert.match(await zeile('Gerüst').locator('td.kv-z').nth(0).innerText(),/nicht angeboten/);
      // Die lange Notiz zuerst gekürzt; «mehr» zeigt sie ganz.
      const notiz=zeile('Außenwände').locator('.kv-notiz');
      assert.equal(await notiz.evaluate(n=>n.classList.contains('offen')),false);
      assert.ok(await notiz.evaluate(n=>n.scrollHeight>n.clientHeight+2),'gekürzt');
      await zeile('Außenwände').locator('[data-act="notiz"]').click();
      assert.equal(await zeile('Außenwände').locator('.kv-notiz').evaluate(n=>n.classList.contains('offen')),true);
      assert.equal(await zeile('Außenwände').locator('[data-act="notiz"]').textContent(),'weniger');
      await foto(page,'9-lesen-'+name);
      if(name==='iphone'){
        const breite=await page.evaluate(()=>({seite:document.documentElement.scrollWidth,fenster:innerWidth}));
        assert.ok(breite.seite<=breite.fenster,'die Seite scrollt quer: '+JSON.stringify(breite));
      }else{
        // Netto: dieselben Angebote, alle Beträge netto.
        await page.click('[data-act="sicht"][data-sicht="netto"]');
        assert.match(await zeile('Außenwände').locator('td.kv-z').nth(0).innerText(),/52\.000,00\s€/);
        assert.deepEqual((await page.locator('.kv-erg-betrag').allTextContents()).map(t=>t.replace(/\s/g,' ')),['54.000,00 €','69.500,00 €','70.000,00 €']);
        // Bearbeiten: die Felder; «Fertig» zurück zum Lesen.
        await page.click('[data-act="bearbeiten"]');
        assert.equal(await page.locator('input[data-feld="betrag"]').count(),6);
        assert.equal(await page.locator('[data-act="bearbeiten"]').textContent(),'Fertig');
        assert.equal(await page.locator('.kv-werkzeuge [data-act="bieter-neu"]').count(),1);
        await foto(page,'10-bearbeiten');
        await page.click('[data-act="bearbeiten"]');
        assert.equal(await page.locator('input[data-feld="betrag"]').count(),0);
      }
      assert.deepEqual(fehler,[]);
    }finally{await ctx.close()}
  }
});

// Ein Vergleich nur aus weiteren Leistungen (etwa je Raum, ohne Wertung): keine leere Gruppe, keine Wertung, kein «unvollständig: 0».
test('Ohne vergleichbare Leistungen: je Zeile der günstigste, unten weitere Leistungen und Gesamtsumme',async()=>{
  const vorgabe={schema:'tba.office.kostenvergleich.v1',titel:'Einbaumöbel je Raum',kostenberechnung:'',
    bieter:[{id:'b1',name:'Bieter Eins',angebot:'',art:'angebot',brutto:false},{id:'b2',name:'Bieter Zwei',angebot:'',art:'angebot',brutto:false}],
    zeilen:[{id:'z1',titel:'Raum 1',gruppe:'weitere',werte:{b1:{betrag:'5000',umfang:'',status:''},b2:{betrag:'6000',umfang:'',status:''}},kobe:{kgs:[],positionen:[],betrag:'',notiz:''},notiz:''},
      {id:'z2',titel:'Raum 2',gruppe:'weitere',werte:{b1:{betrag:'',umfang:'',status:'nicht_angeboten'},b2:{betrag:'4000',umfang:'',status:''}},kobe:{kgs:[],positionen:[],betrag:'',notiz:''},notiz:''}],
    vergabe:{bieter:'',text:''}};
  const {ctx,page,fehler}=await oeffne({vorher:{fn:v=>{window.__kvVergleich=v},arg:vorgabe}});
  try{
    await page.locator('.liste .card',{hasText:'Einbaumöbel je Raum'}).locator('a',{hasText:'Öffnen'}).click();
    await page.locator('.kv-tab').waitFor();
    assert.equal(await page.locator('.kv-ergebnis').count(),0,'ohne vergleichbare Leistungen keine Wertung oben');
    assert.equal(await page.locator('.kv-tab tbody tr.kv-gruppe',{hasText:'Vergleichbare Leistungen'}).count(),0);
    const fuss=await page.locator('.kv-tab tfoot').innerText();
    assert.doesNotMatch(fuss,/Wertung|unvollständig/);
    assert.match(fuss,/Weitere Leistungen/);assert.match(fuss,/Gesamtsumme/);
    const raum1=page.locator('.kv-tab tbody tr',{has:page.locator('.kv-titel',{hasText:'Raum 1'})});
    assert.deepEqual(await raum1.locator('td.kv-z').evaluateAll(t=>t.map(x=>x.classList.contains('ist-guenstig'))),[true,false]);
    // Im Bearbeiten bleiben beide Gruppen da, mit «+ Teilleistung».
    await page.click('[data-act="bearbeiten"]');
    assert.equal(await page.locator('.kv-tab tbody tr.kv-gruppe').count(),2);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
