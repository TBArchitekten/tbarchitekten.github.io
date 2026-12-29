// Chromium: Vergaben im Projekt (lv.html, v0.4, 19.12.2026) mit synthetischem Supabase, kein Netz, erfundene Bieter.
// Ablauf wie im Büro: Vergabe aus einem Muster-LV anlegen → Angebote öffnen (gespeichert, nach dem Neuladen noch da) →
// Termine aus dem Vergabeterminplan des Projekts, Vorschlag, Vergabevorschlag als Word → LV bearbeiten (Menge, Kurztext,
// neue Position, ohne verlorenen Klick) → Stand festhalten und zurückholen → Konflikt beim Speichern. Dazu: leer beginnen
// bis zur GAEB-Datei X83, nur lesen für das übrige Office, das iPhone ohne Querscrollen; aus der Vergabe in den
// Kostenvergleich und in die Entscheidungsliste, geprüft auf deren eigenen Seiten; ein LV der Fachplanung und die
// Schnittstellen der LVs eines Projekts.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {MUSTER as VERGABETERMINPLAN} from '../../scripts/vergabe/muster.mjs';

const require=createRequire(import.meta.url);
const L=require('../../lv-kern.js'),P=require('../../preisspiegel-kern.js'),V=require('../../vergabe-stand.js'),I=require('../../kosten-import.js');
const root=fileURLToPath(new URL('../../',import.meta.url));
const fake=fs.readFileSync(new URL('./fixtures/fake-supabase-vergaben.js',import.meta.url),'utf8');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const MUSTER=JSON.parse(read('app/data/lv-muster-v0.1.json'));
const INDEX=JSON.parse(read('app/data/lv-muster-angebote/index.json'));
const ANGEBOTE05=INDEX.angebote.filter(a=>a.ve==='05').map(a=>path.join(root,'app/data/lv-muster-angebote',a.datei));
const PLAN05=MUSTER.vergabeplan.find(e=>e.ve==='05');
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
const adresse=p=>`http://localhost:${server.address().port}/${p}`;

async function oeffne({viewport={width:1440,height:1000},vorgaben={},ziel='lv.html'}={}){
  const ctx=await browser.newContext({viewport,deviceScaleFactor:1,acceptDownloads:true});
  await ctx.addInitScript(v=>{for(const [k,w] of Object.entries(v))window[k]=w},vorgaben);
  const page=await ctx.newPage();
  const fehler=[];
  page.on('pageerror',e=>fehler.push(e.message));
  page.on('dialog',d=>{fehler.push('Dialog: '+d.message());void d.dismiss()});
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.goto(adresse(ziel));
  return {ctx,page,fehler};
}
const db=page=>page.evaluate(()=>JSON.parse(JSON.stringify(window.__fake.db)));
const vergabe=async page=>(await db(page)).office_vergaben[0];
const gespeichert=async(page,revision)=>{
  await page.locator('#lvSave',{hasText:'gespeichert · Revision '+revision}).waitFor({timeout:5000});
  assert.equal((await vergabe(page)).server_revision,revision);
};
const laden=async(page,sel)=>{const [dl]=await Promise.all([page.waitForEvent('download'),page.locator(sel).click()]);return {name:dl.suggestedFilename(),bytes:fs.readFileSync(await dl.path())}};
const wort=async b=>{const zip=await I.zipDateien(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));return (await zip.text('word/document.xml')).replace(/<\/w:p>/g,'\n').replace(/<[^>]+>/g,'')};
const zeilen=page=>page.locator('tr.lv-pos').count();

test('Vergabe im Projekt: anlegen aus dem Muster, Angebote gespeichert, Termine aus dem Vergabeterminplan, Vorschlag als Word',async()=>{
  const {ctx,page,fehler}=await oeffne({vorgaben:{__vgTerminplan:VERGABETERMINPLAN}});
  try{
    await page.locator('h1',{hasText:'Leistungsverzeichnisse'}).waitFor();
    await page.locator('p.meta',{hasText:'Noch keine Vergabe in einem Projekt'}).waitFor();
    // Anlegen: Muster-LV VE 05; Nummer und Titel kommen aus dem Muster.
    await page.locator('[data-act="neu"]').click();
    const dlg=page.locator('#lvDialog');
    await dlg.locator('h2',{hasText:'Vergabe anlegen'}).waitFor();
    assert.match(await dlg.locator('select[name="projekt"]').innerText(),/T-01 · Testhaus/);
    await dlg.locator('select[name="grundlage"]').selectOption('muster:05');
    assert.equal(await dlg.locator('input[name="ve"]').inputValue(),'05');
    assert.equal(await dlg.locator('input[name="titel"]').inputValue(),'Fenster und Außentüren');
    await Promise.all([page.waitForURL(/lv\.html\?id=[0-9a-f-]{36}$/),dlg.locator('button[type="submit"]').click()]);
    await page.locator('h1',{hasText:'Fenster und Außentüren'}).waitFor();
    assert.equal(await page.locator('.kicker').first().textContent(),'Vergabe · T-01 · Testhaus · VE 05');
    assert.equal(await zeilen(page),22);
    assert.equal(await page.locator('#lvSave').innerText(),'gespeichert · Revision 1');
    let v=await vergabe(page);
    assert.equal(v.project_id,'22222222-2222-4222-8222-222222222222');
    assert.equal(v.ve,'05');assert.equal(v.titel,'Fenster und Außentüren');assert.equal(v.owner_id,'11111111-1111-4111-8111-111111111111');
    assert.equal(v.state.schema,'tba.office.vergabe.v1');
    assert.deepEqual(v.state.lv.projekt,{name:'Testhaus',nummer:'T-01'});
    assert.equal([...L.allePositionen(v.state.lv)].length,22);
    assert.match(await page.locator('.kb-actions').innerText(),/Bearbeiten[\s\S]*Stand festhalten/);
    assert.equal(await page.locator('[data-act="datei"]').count(),0,'im Projekt kein «GAEB-Datei öffnen»');

    // Preisspiegel: vier Angebote öffnen; gespeichert mit der Vergabe.
    await page.locator('[data-act="preisspiegel"]').click();
    assert.match(page.url(),/\?id=[0-9a-f-]{36}&preisspiegel$/);
    assert.equal(await page.locator('[data-act="musterangebote"]').count(),0,'im Projekt keine Muster-Angebote');
    await page.setInputFiles('#lvAngebote',ANGEBOTE05);
    await page.locator('.ps-meldung',{hasText:'4 Angebote übernommen.'}).waitFor();
    await gespeichert(page,2);
    v=await vergabe(page);
    assert.equal(v.state.angebote.length,4);
    const reihe=async()=>(await page.locator('.ps-bieter tbody tr td:nth-child(2) strong').allInnerTexts());
    assert.deepEqual(await reihe(),['Muster-Bieter C','Muster-Bieter A','Muster-Bieter B','Muster-Bieter D']);
    // Nach dem Neuladen ist alles noch da, auch die Ansicht.
    await page.reload();
    await page.locator('.ps-bieter').waitFor();
    assert.deepEqual(await reihe(),['Muster-Bieter C','Muster-Bieter A','Muster-Bieter B','Muster-Bieter D']);
    assert.match(await page.locator('.ps-bieter').innerText(),/200\.444,60 €[\s\S]*231\.022,40 €[\s\S]*247\.148,40 €[\s\S]*260\.584,00 €/);

    // Vergabe: Termine aus dem Vergabeterminplan des Projekts (dieselben wie im Muster), Angaben, Vorschlag.
    await page.locator('[data-act="vergabe"]').click();
    await page.locator('#vgForm').waitFor();
    assert.equal(await page.inputValue('input[name="bauvorhaben"]'),'T-01 · Testhaus');
    await page.locator('[data-act="terminplan"]').click();
    await page.locator('.ps-meldung',{hasText:'Termine aus dem Vergabeterminplan übernommen (VE 05)'}).waitFor();
    assert.match(await page.locator('#vgForm legend').nth(1).innerText(),/aus dem Vergabeterminplan des Projekts/);
    assert.equal(await page.inputValue('input[name="t_versand"]'),PLAN05.versand);
    assert.equal(await page.inputValue('input[name="t_angebotsfrist"]'),PLAN05.angebotsabgabe);
    assert.equal(await page.inputValue('input[name="t_auftrag"]'),PLAN05.auftrag);
    assert.equal(await page.inputValue('input[name="t_bindefrist"]'),'2027-09-23');
    await page.fill('input[name="bh_name"]','Bauherrschaft Testhaus');
    await page.fill('input[name="bh_strasse"]','Testweg 1');
    await page.fill('input[name="bh_plz"]','00000');
    await page.fill('input[name="bh_ort"]','Teststadt');
    await page.fill('input[name="t_ausfuehrungVon"]',PLAN05.ausfuehrungVon);
    await page.fill('input[name="t_ausfuehrungBis"]',PLAN05.ausfuehrungBis);
    assert.match(await page.locator('select[name="vorschlag"] option[value="VE05_Muster-Bieter-C.x84"]').textContent(),/^Rang 1 · Muster-Bieter C · 200\.444,60 €$/);
    await page.locator('select[name="vorschlag"]').selectOption('VE05_Muster-Bieter-C.x84');
    await page.waitForFunction(()=>window.__fake.db.office_vergaben[0].state.vergabe?.vorschlagName==='Muster-Bieter C');
    await page.locator('#lvSave',{hasText:'gespeichert · Revision'}).waitFor();
    v=await vergabe(page);
    assert.equal(v.state.vergabe.angaben.bauherrschaft.ort,'Teststadt');
    assert.equal(v.state.vergabe.termine.versand,PLAN05.versand);
    assert.equal(v.state.vergabe.termine.ausfuehrungBis,PLAN05.ausfuehrungBis);
    assert.equal(v.state.vergabe.plan.freigabe,PLAN05.freigabe);
    // C hat Prüfhinweise (Mischkalkulation, Nullpreis): ohne Begründung kein Vorschlag.
    await page.locator('[data-dok="vorschlag"]').click();
    await page.locator('.ps-meldung.att',{hasText:'Begründung'}).waitFor();
    await page.fill('textarea[name="begruendung"]','Nach dem Bietergespräch: Preise aufgeklärt und schriftlich bestätigt.');
    const vs=await laden(page,'[data-dok="vorschlag"]');
    assert.equal(vs.name,'Vergabevorschlag_VE05.docx');
    const text=await wort(vs.bytes);
    assert.match(text,/T-01 · Testhaus/);
    assert.match(text,/Muster-Bieter C/);
    assert.match(text,/Preise aufgeklärt und schriftlich bestätigt/);
    assert.doesNotMatch(text,/TODO|XXX|\{\{|undefined|null|NaN/);
    // Nach dem Neuladen: Vorschlag, Angaben und Termine sind gespeichert.
    await page.locator('#lvSave',{hasText:'gespeichert · Revision'}).waitFor();
    await page.reload();
    await page.locator('#vgForm').waitFor();
    assert.equal(await page.inputValue('input[name="bh_name"]'),'Bauherrschaft Testhaus');
    assert.equal(await page.inputValue('select[name="vorschlag"]'),'VE05_Muster-Bieter-C.x84');
    assert.match(await page.inputValue('textarea[name="begruendung"]'),/Preise aufgeklärt/);
    assert.equal(await page.inputValue('input[name="t_angebotsfrist"]'),PLAN05.angebotsabgabe);
    // Was die Seite schrieb: die Vergabe und (seit 20.12.2026) den Abschnitt «Vergabe» des Projekts in Work, sonst nichts.
    const schreibt=[...new Set((await page.evaluate(()=>window.__fake.anfragen)).filter(a=>!a.endsWith(':select')))];
    assert.deepEqual(schreibt.sort(),['office_project_abschnitte:insert','office_vergaben:insert','office_vergaben:update']);
    assert.deepEqual((await db(page)).office_project_abschnitte.map(r=>[r.project_id,r.abschnitt]),[['22222222-2222-4222-8222-222222222222','vergabe']]);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('LV im Projekt bearbeiten: Menge, Kurztext, neue Position ohne verlorenen Klick, Stand festhalten und zurückholen, Konflikt',async()=>{
  const st=V.leer({lv:MUSTER.lvs.find(x=>x.ve==='05')});
  st.lv.projekt={name:'Testhaus',nummer:'T-01'};
  const {ctx,page,fehler}=await oeffne({vorgaben:{__vgVergabe:st},ziel:'lv.html'});
  try{
    // Die Vergabe hat jemand anderes angelegt; die Projektleitung schreibt sie fort.
    await page.locator('a[href^="./lv.html?id="]').first().click();
    await page.locator('h1',{hasText:'Fenster und Außentüren'}).waitFor();
    await page.locator('#lvSave',{hasText:'gespeichert · Revision 1'}).waitFor();
    await page.locator('[data-act="bearbeiten"]').click();
    await page.locator('table.lv-tab-edit').waitFor();
    assert.equal(await page.locator('[data-act="bearbeiten"]').innerText(),'Fertig');
    assert.equal(await page.locator('[data-lv-pos][data-k="kurztext"]').count(),22);
    assert.equal(await page.locator('[data-lv="nummerieren"]').count(),1,'ohne Angebote: neu nummerieren möglich');
    // Menge der ersten Fensterposition auf deutsche Schreibweise ändern; Gesamtbetrag rechnet nach dem Verlassen.
    const b2=st.lv.bereiche[1],p=b2.positionen[0];
    const menge=page.locator(`[data-lv-pos="${p.id}"][data-k="menge"]`);
    assert.equal(await menge.inputValue(),String(p.menge).replace('.',','));
    await menge.fill('12,5');
    await menge.press('Tab');
    const gp=L.euro(L.rechne({...st.lv,bereiche:[{id:'x',positionen:[{...p,menge:'12.5'}]}]}).nettoCent);
    await page.locator(`tr[data-id="${p.id}"] td.c-gp`,{hasText:gp}).waitFor();
    await gespeichert(page,2);
    let v=await vergabe(page);
    assert.equal(V.findePosition(v.state.lv,p.id).p.menge,'12.5');
    // Der Fokus ist nach dem Neuzeichnen im nächsten Feld (Einheit derselben Position).
    assert.equal(await page.evaluate(()=>document.activeElement?.dataset?.k),'einheit');
    // Ein Einheitspreis über 1.000 € steht ohne Tausenderpunkt im Feld und bleibt beim Bearbeiten richtig.
    const teuer=[...L.allePositionen(st.lv)].map(x=>x.position).find(x=>Number(x.ep)>=1000);
    const ep=page.locator(`[data-lv-pos="${teuer.id}"][data-k="ep"]`);
    assert.doesNotMatch(await ep.inputValue(),/\./);
    await ep.fill((await ep.inputValue()).replace(/,\d+$/,'')+',5');
    await ep.press('Tab');
    await gespeichert(page,3);
    assert.equal(V.findePosition((await vergabe(page)).state.lv,teuer.id).p.ep,String(Math.trunc(Number(teuer.ep)))+'.5');
    // Kurztext ändern und gleich auf «+ Position» klicken: der Klick geht nicht verloren.
    const b1=st.lv.bereiche[0];
    const kurz=page.locator(`[data-lv-pos="${b1.positionen[1].id}"][data-k="kurztext"]`);
    await kurz.fill('Aufmaß am Bau, Werk- und Montageplanung, Statik der Befestigung');
    await page.locator(`[data-lv-pos-neu="${b1.id}"]`).click();
    await page.waitForFunction(()=>document.querySelectorAll('tr.lv-pos').length===23);
    const neu=page.locator('tr.lv-pos').nth(4);
    assert.match(await neu.locator('td.c-oz').innerText(),/01\.0050$/);
    assert.equal(await page.evaluate(()=>document.activeElement?.dataset?.k),'kurztext','Fokus im Kurztext der neuen Position');
    await page.keyboard.type('Zusätzliche Bemusterung vor Ort');
    await page.keyboard.press('Tab');
    await page.waitForFunction(()=>{const s=window.__fake.db.office_vergaben[0].state;return s.lv.bereiche[0].positionen.length===5&&s.lv.bereiche[0].positionen[4].kurztext==='Zusätzliche Bemusterung vor Ort'});
    await page.locator('#lvSave',{hasText:'gespeichert · Revision'}).waitFor();
    v=await vergabe(page);
    assert.equal(v.state.lv.bereiche[0].positionen[1].kurztext,'Aufmaß am Bau, Werk- und Montageplanung, Statik der Befestigung');
    assert.equal(v.state.lv.bereiche[0].positionen[4].oz,'0050');
    // Ungültige Menge: Feld markiert, nichts gespeichert.
    const rev=v.server_revision;
    const mNeu=page.locator(`tr.lv-pos >> nth=4`).locator('[data-k="menge"]');
    await mNeu.fill('zwei');
    assert.equal(await mNeu.getAttribute('aria-invalid'),'true');
    await page.waitForTimeout(900);
    assert.equal((await vergabe(page)).server_revision,rev);
    await mNeu.fill('2');
    assert.equal(await mNeu.getAttribute('aria-invalid'),null);
    await mNeu.press('Tab');
    await gespeichert(page,rev+1);

    // Stand festhalten, eine Position entfernen, den Stand zurückholen.
    await page.locator('[data-act="stand"]').click();
    await page.locator('#lvDialog input[name="label"]').fill('vor dem Versand');
    await page.locator('#lvDialog button[type="submit"]').click();
    await page.locator('.ps-meldung',{hasText:'Stand «vor dem Versand» festgehalten.'}).waitFor();
    await page.locator('section',{hasText:'Stände'}).locator('li',{hasText:'vor dem Versand'}).waitFor();
    assert.equal((await db(page)).office_vergabe_versions.length,1);
    await page.locator(`[data-lv-pos-weg="${b1.positionen[0].id}"]`).click();
    assert.equal(await zeilen(page),22);
    await page.waitForFunction(()=>window.__fake.db.office_vergaben[0].state.lv.bereiche[0].positionen.length===4);
    await page.locator('#lvSave',{hasText:'gespeichert · Revision'}).waitFor();
    await page.locator('section',{hasText:'Stände'}).locator('li',{hasText:'vor dem Versand'}).locator('[data-zurueck]').click();
    await page.locator('#lvDialog h2',{hasText:'Stand zurückholen?'}).waitFor();
    await page.locator('#lvDialog button[type="submit"]').click();
    await page.locator('.ps-meldung',{hasText:/^Stand «vor dem Versand · \d{2}\.\d{2}\.\d{4}» zurückgeholt\.$/}).waitFor();
    assert.equal(await zeilen(page),23);
    v=await vergabe(page);
    assert.equal(v.state.lv.bereiche[0].positionen.length,5);
    const staende=(await db(page)).office_vergabe_versions.map(x=>x.label);
    assert.equal(staende.length,2);
    assert.ok(staende.some(l=>/^Vor dem Zurückholen von «vor dem Versand/.test(l)),staende.join(' | '));

    // Fertig: die gewohnte Ansicht mit dem neuen Stand.
    await page.locator('[data-act="bearbeiten"]').click();
    await page.locator('table.lv-tab:not(.lv-tab-edit)').waitFor();
    assert.match(await page.locator('tr.lv-pos').nth(4).innerText(),/01\.0050\s+Zusätzliche Bemusterung vor Ort/);

    // Konflikt: jemand anderes hat inzwischen gespeichert.
    await page.evaluate(()=>{const r=window.__fake.db.office_vergaben[0];r.server_revision+=5;window.__fake.sichern()});
    await page.locator('[data-act="bearbeiten"]').click();
    const k0=page.locator('[data-lv-kopf="titel"]');
    await k0.fill('Fenster und Außentüren, Holz-Alu');
    await k0.press('Tab');
    await page.locator('.kb-banner.warn',{hasText:'an anderer Stelle geändert'}).waitFor();
    await Promise.all([page.waitForEvent('load'),page.locator('[data-act="neuladen"]').click()]);
    await page.locator('h1',{hasText:'Fenster und Außentüren'}).waitFor();
    assert.equal(await page.locator('h1').innerText(),'Fenster und Außentüren');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Leer beginnen: Titel und Position anlegen, Prüfung, GAEB X83 aus dem Projekt',async()=>{
  const {ctx,page,fehler}=await oeffne();
  try{
    await page.locator('[data-act="neu"]').click();
    const dlg=page.locator('#lvDialog'),datei=dlg.locator('[data-feld-datei]');
    // Nach der GAEB-Datei fragt der Dialog erst, wenn das LV aus einer kommt.
    assert.equal(await datei.isVisible(),false);await dlg.locator('select[name="grundlage"]').selectOption('datei');assert.equal(await datei.isVisible(),true);await dlg.locator('select[name="grundlage"]').selectOption('leer');assert.equal(await datei.isVisible(),false);
    await dlg.locator('input[name="ve"]').fill('12');
    await dlg.locator('input[name="titel"]').fill('Trockenbau');
    await Promise.all([page.waitForURL(/lv\.html\?id=/),dlg.locator('button[type="submit"]').click()]);
    // Ein leeres LV beginnt im Bearbeiten.
    await page.locator('table.lv-tab-edit').waitFor();
    assert.equal(await page.locator('[data-act="bearbeiten"]').innerText(),'Fertig');
    await page.locator('[data-lv="titel-neu"]').click();
    const titel=page.locator('[data-lv-titel]');
    assert.equal(await titel.inputValue(),'Neuer Titel');
    await titel.fill('Wände');
    await titel.press('Tab');
    await page.locator('[data-lv-pos-neu]').click();
    await page.locator('.lv-karten',{hasText:'Kurztext fehlt'}).waitFor();
    const kurz=page.locator('[data-k="kurztext"]');
    await kurz.fill('Ständerwand, doppelt beplankt');
    await kurz.press('Tab');
    const m=page.locator('[data-k="menge"]');await m.fill('48');await m.press('Tab');
    const eh=page.locator('[data-k="einheit"]');await eh.fill('m²');await eh.press('Tab');
    const ep=page.locator('[data-k="ep"]');await ep.fill('65,50');await ep.press('Tab');
    await page.locator('tr.lv-pos td.c-gp',{hasText:'3.144,00 €'}).waitFor();
    assert.equal(await page.locator('.lv-karten',{hasText:'Kurztext fehlt'}).count(),0);
    await page.waitForFunction(()=>window.__fake.db.office_vergaben[0]?.state?.lv?.bereiche?.[0]?.positionen?.[0]?.ep==='65.5');
    await page.locator('#lvSave',{hasText:'gespeichert · Revision'}).waitFor();
    await page.locator('[data-act="bearbeiten"]').click();
    await page.locator('table.lv-tab:not(.lv-tab-edit)').waitFor();
    assert.match(await page.locator('tfoot').innerText(),/Summe netto\s+3\.144,00 €/);
    const x83=await laden(page,'[data-act="x83"]');
    assert.equal(x83.name,'T-01_VE12_Trockenbau.X83');
    const g=L.gaebLesen(x83.bytes.toString('utf8'));
    assert.equal(g.phase,'X83');
    const pos=[...L.allePositionen(g.lv)];
    assert.equal(pos.length,1);
    assert.equal(pos[0].oz,'01.0010');
    assert.equal(pos[0].position.kurztext,'Ständerwand, doppelt beplankt');
    assert.equal(pos[0].position.menge,'48');
    assert.equal(pos[0].position.einheit,'m²');
    assert.equal(pos[0].position.ep,undefined,'X83 ohne Preise');
    // Die Übersicht zeigt die Vergabe beim Projekt.
    await page.locator('[data-act="liste"]').click();
    await page.locator('h2.lib',{hasText:'T-01 · Testhaus'}).waitFor();
    assert.match(await page.locator('.liste').first().textContent(),/Vergabe · VE 12\s*Trockenbau/);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Nur lesen: das übrige Office sieht die Vergabe, ändert nichts und bekommt die Bürovorlagen aus dem gespeicherten Stand',async()=>{
  const lv=MUSTER.lvs.find(x=>x.ve==='05');
  const angebote=ANGEBOTE05.map(f=>({datei:path.basename(f),gaeb:L.gaebLesen(fs.readFileSync(f,'utf8')),warnungen:[]}));
  const st=V.ausAnsicht({lv:{...lv,projekt:{name:'Testhaus',nummer:'T-01'}},angebote,
    vergabe:{angaben:{bauvorhaben:'T-01 · Testhaus',bauherrschaft:{name:'Bauherrschaft Testhaus',strasse:'Testweg 1',plz:'00000',ort:'Teststadt'},
      verfahren:'Angebotsanfrage bei ausgewählten Firmen',nebenangebote:'mitHaupt'},
      termine:{versand:PLAN05.versand,angebotsfrist:PLAN05.angebotsabgabe,uhrzeit:'12:00',fragenBis:'',bindefrist:'2027-09-23',vorschlag:PLAN05.vorschlag,
        entscheidung:PLAN05.vergabeentscheidung,auftrag:PLAN05.auftrag,ausfuehrungVon:PLAN05.ausfuehrungVon,ausfuehrungBis:PLAN05.ausfuehrungBis},
      vorschlagDatei:'VE05_Muster-Bieter-A.x84',begruendung:'Begründung des Büros.'},vorschlagName:'Muster-Bieter A'});
  const {ctx,page,fehler}=await oeffne({vorgaben:{__vgRolle:'fremd',__vgVergabe:st,__vgTerminplan:VERGABETERMINPLAN},ziel:'lv.html?id=77777777-7777-4777-8777-777777777777'});
  try{
    await page.locator('h1',{hasText:'Fenster und Außentüren'}).waitFor();
    assert.equal(await page.locator('#lvSave').innerText(),'nur lesen');
    assert.equal(await page.locator('[data-act="bearbeiten"]').count(),0);
    assert.equal(await page.locator('[data-act="stand"]').count(),0);
    assert.match(await page.locator('p.meta').last().innerText(),/Nur lesen: fortschreiben darf das Projektteam/);
    await page.locator('[data-act="preisspiegel"]').click();
    await page.locator('.ps-bieter').waitFor();
    assert.equal(await page.locator('[data-act="angebote"]').count(),0);
    assert.equal(await page.locator('[data-entfernen]').count(),0);
    await page.locator('[data-act="vergabe"]').click();
    await page.locator('#vgForm').waitFor();
    assert.equal(await page.locator('input[name="bh_name"]').getAttribute('readonly'),'');
    assert.equal(await page.locator('select[name="vorschlag"]').isDisabled(),true);
    assert.equal(await page.inputValue('select[name="vorschlag"]'),'VE05_Muster-Bieter-A.x84');
    await page.waitForTimeout(300);
    assert.equal(await page.locator('[data-act="terminplan"]').count(),0);
    assert.match(await page.locator('.vg-projekt').innerText(),/Noch kein Kostenvergleich aus dieser Vergabe/);
    assert.equal(await page.locator('.vg-projekt [data-act]').count(),0,'nur lesen: weder Kostenvergleich noch Entscheidungsliste');
    const vs=await laden(page,'[data-dok="vorschlag"]');
    const text=await wort(vs.bytes);
    assert.match(text,/Muster-Bieter A/);
    assert.match(text,/Begründung des Büros/);
    const schreibt=(await page.evaluate(()=>window.__fake.anfragen)).filter(a=>!a.endsWith(':select'));
    assert.deepEqual(schreibt,[],'nichts geschrieben');
    assert.equal((await vergabe(page)).server_revision,1);
    // Die Übersicht: die Vergabe ist sichtbar, anlegen kann nur das Projektteam.
    await page.locator('[data-act="zumlv"]').click();
    await page.locator('[data-act="liste"]').click();
    await page.locator('h2.lib',{hasText:'T-01 · Testhaus'}).waitFor();
    assert.equal(await page.locator('[data-act="neu"]').count(),0);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('LV ordnen: am Griff ziehen, mit den Pfeiltasten, Untertitel; ab dem Versand bleibt jede Ordnungszahl',async()=>{
  const st=V.leer({lv:MUSTER.lvs.find(x=>x.ve==='05')}),{ctx,page,fehler}=await oeffne({vorgaben:{__vgVergabe:st},ziel:'lv.html?id=77777777-7777-4777-8777-777777777777'});
  try{
    await page.locator('[data-act="bearbeiten"]').click();await page.locator('table.lv-tab-edit').waitFor();
    const [b1,b2]=st.lv.bereiche,folge=async b=>(await vergabe(page)).state.lv.bereiche.find(x=>x.id===b.id)?.positionen.map(p=>p.id),griff=id=>page.locator('[data-lv-griff="'+id+'"]'),mitte=async l=>{const b=await l.boundingBox();return {x:b.x+b.width/2,y:b.y+b.height/2,h:b.height,o:b.y}};
    // Die letzte Position des ersten Titels vor die erste ziehen: Die Linie zeigt, wohin, danach steht sie mit neuer Nummer da.
    const letzte=b1.positionen.at(-1),erste=b1.positionen[0];await page.locator('tr[data-id="'+erste.id+'"]').evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-160));const von=await mitte(griff(letzte.id)),nach=await mitte(page.locator('tr[data-id="'+erste.id+'"]'));
    await page.mouse.move(von.x,von.y);await page.mouse.down();await page.mouse.move(von.x,nach.o+6,{steps:8});await page.locator('.lv-linie:not([hidden])').waitFor();if(process.env.FOTOS)await page.screenshot({path:process.env.FOTOS+'/lv-ordnen-ziehen.png'});await page.mouse.up();
    await page.locator('tr[data-id="'+letzte.id+'"] td.c-oz',{hasText:'01.0010'}).waitFor();await gespeichert(page,2);assert.deepEqual(await folge(b1),[letzte.id,...b1.positionen.slice(0,-1).map(p=>p.id)]);assert.equal(await page.locator('.lv-linie:not([hidden])').count(),0);
    // Pfeil nach oben aus dem zweiten Titel: ans Ende des ersten; der Griff behält den Fokus. Esc bricht einen Zug ab.
    const p2=b2.positionen[0];await griff(p2.id).focus();await page.keyboard.press('ArrowUp');await gespeichert(page,3);assert.equal((await folge(b1)).at(-1),p2.id);assert.equal(await page.evaluate(()=>document.activeElement?.dataset?.lvGriff),p2.id);await page.keyboard.press('ArrowDown');await gespeichert(page,4);assert.equal((await folge(b2))[0],p2.id);
    await griff(p2.id).evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-400));const m=await mitte(griff(p2.id));await page.mouse.move(m.x,m.y);await page.mouse.down();await page.mouse.move(m.x,m.y-120,{steps:4});await page.keyboard.press('Escape');await page.mouse.up();assert.equal((await folge(b2))[0],p2.id);
    // Untertitel: Er nimmt die Positionen des Titels auf und lässt sich gleich benennen.
    await page.locator('[data-lv-unter-neu="'+b1.id+'"]').click();await page.keyboard.type('Baustelle einrichten');await page.keyboard.press('Tab');let neu;for(let i=0;i<40&&neu?.bereiche?.[0]?.titel!=='Baustelle einrichten';i++){await page.waitForTimeout(100);neu=(await vergabe(page)).state.lv.bereiche[0]}assert.deepEqual([neu.positionen.length,neu.bereiche.length,neu.bereiche[0].titel,neu.bereiche[0].positionen.length],[0,1,'Baustelle einrichten',b1.positionen.length]);
    await page.locator('tr[data-id="'+letzte.id+'"] td.c-oz',{hasText:'01.01.0010'}).waitFor();if(process.env.FOTOS)await page.screenshot({path:process.env.FOTOS+'/lv-ordnen-untertitel.png'});assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
  const weg=V.leer({lv:MUSTER.lvs.find(x=>x.ve==='05')});weg.vergabe=V.vergabeNormal({termine:{versand:'2026-01-15'}});const u=await oeffne({vorgaben:{__vgVergabe:weg},ziel:'lv.html?id=77777777-7777-4777-8777-777777777777'});
  try{await u.page.locator('[data-act="bearbeiten"]').click();await u.page.locator('table.lv-tab-edit').waitFor();assert.equal(await u.page.locator('[data-lv-griff],[data-lv="nummerieren"]').count(),0);assert.match(await u.page.locator('body').innerText(),/Das LV ist seit dem 15\.01\.2026 bei den Bietern: Ordnungszahlen bleiben/);assert.deepEqual(u.fehler,[])}finally{await u.ctx.close()}
});

test('Grund- und Wahlpositionen: im LV anlegen, im Preisspiegel sehen, was sie kosten, und wählen; die Reihenfolge folgt',async()=>{
  const lv=V.lvNormal({titel:'Fenster und Außentüren',ve:'07',bereiche:[]}),b=V.titelNeu(lv,{titel:'Erdgeschoss'}),f=V.positionNeu(lv,b.id,{kurztext:'Fenster F1 in Eiche',menge:'4'}),bank=V.positionNeu(lv,b.id,{kurztext:'Innenbank',menge:'10',einheit:'m'});
  Object.assign(f,{ep:'2000',kg:'334',langtext:'Liefern und einbauen.'});Object.assign(bank,{ep:'50',kg:'334',langtext:'Liefern und einbauen.'});
  const ziel='lv.html?id=77777777-7777-4777-8777-777777777777',eins=await oeffne({vorgaben:{__vgVergabe:V.leer({lv})},ziel});let st;
  try{
    // Im LV: eine andere Ausführung dazu; sie steht gleich darunter, zählt nicht mit und lässt sich gleich benennen.
    const {page}=eins;await page.locator('[data-act="bearbeiten"]').click();await page.locator('[data-lv-wahl-neu="'+f.id+'"]').click();assert.equal(await page.evaluate(()=>document.activeElement?.dataset?.k),'kurztext');await page.keyboard.type('Fenster F1 in Accoya');await page.keyboard.press('Tab');
    const reihe=page.locator('tr.lv-pos',{has:page.locator('.chip',{hasText:/^Wahl zu 01\.0010$/})});await reihe.waitFor();const id=await reihe.getAttribute('data-id');await page.locator('[data-lv-pos="'+id+'"][data-k="ep"]').fill('2150');await page.keyboard.press('Tab');
    await reihe.locator('td.c-gp',{hasText:'(8.600,00 €)'}).waitFor();assert.match(await page.locator('table.lv-tab-edit').innerText(),/8\.500,00 €/);assert.match(await page.locator('tr.lv-pos',{has:page.locator('[data-lv-pos="'+f.id+'"]')}).first().innerText(),/Grundposition/);
    if(process.env.FOTOS)await page.screenshot({path:process.env.FOTOS+'/lv-wahl-bearbeiten.png'});
    let da;for(let i=0;i<60;i++){da=(await vergabe(page)).state.lv.bereiche[0].positionen;if(da.some(p=>p.kurztext==='Fenster F1 in Accoya'&&p.ep==='2150'))break;await page.waitForTimeout(100)}assert.deepEqual(da.map(p=>[p.oz,p.kurztext,p.wahl]),[['0010','Fenster F1 in Eiche',{g:1,n:0}],['0020','Fenster F1 in Accoya',{g:1,n:1}],['0030','Innenbank',undefined]]);
    // «Diese wählen» im LV: Die Summe folgt, die Grundposition steht leise da.
    await page.locator('[data-lv-waehlen="'+id+'"]').click();await page.locator('.chip',{hasText:'Gewählt statt 01.0010'}).waitFor();await page.locator('.chip',{hasText:'Grundposition, ersetzt'}).waitFor();assert.match(await page.locator('table.lv-tab-edit').innerText(),/9\.100,00 €/);await page.locator('[data-lv-waehlen="'+f.id+'"]').click();await page.locator('.chip',{hasText:/^Grundposition$/}).waitFor();
    for(let i=0;i<60;i++){st=(await vergabe(page)).state;if(st.lv.bereiche[0].positionen.length===3&&!st.lv.wahl&&st.lv.bereiche[0].positionen[1].ep==='2150')break;await page.waitForTimeout(100)}assert.deepEqual(eins.fehler,[]);
  }finally{await eins.ctx.close()}
  const angebot=(name,preise)=>{const s=JSON.parse(JSON.stringify(st.lv));s.bereiche[0].positionen.forEach((p,i)=>{p.ep=preise[i]});return {datei:name+'.x84',gaeb:L.gaebLesen(L.gaebSchreiben(s,{phase:'X84',datum:'2027-02-01',bieter:{name,ort:'Musterstadt'}})),warnungen:[]}};
  const mit=V.ausAnsicht({lv:st.lv,angebote:[angebot('Fensterbau Alfa',['1900','2300','50']),angebot('Fensterbau Beta',['1950','2050','50'])]});
  const zwei=await oeffne({vorgaben:{__vgVergabe:mit},ziel:ziel+'&preisspiegel'});
  try{
    // Im Preisspiegel: mehr oder weniger je Bieter, und dass mit der Wahlposition ein anderes Angebot vorn liegt.
    const {page}=zwei,karte=page.locator('.ps-wahl');await karte.waitFor();let zeilen=(await karte.locator('tbody tr').allInnerTexts()).map(x=>x.replace(/\s+/g,' ').trim());
    assert.match(zeilen[0],/01\.0010 Fenster F1 in Eiche Grundposition – – – Fensterbau Alfa$/);assert.match(zeilen[1],/01\.0020 Fenster F1 in Accoya \+600,00 € \+1\.600,00 € \+400,00 € Fensterbau Beta andere Reihenfolge$/);
    const kopf=async()=>(await page.locator('table.ps-tab thead').innerText()).replace(/\s+/g,' '),summe=async()=>(await page.locator('table.ps-tab tfoot').innerText()).replace(/\s+/g,' ');
    assert.match(await summe(),/ohne Bedarfspositionen und nicht gewählte Wahlpositionen/);assert.match(await summe(),/8\.100,00 €/);
    if(process.env.FOTOS)await page.screenshot({path:process.env.FOTOS+'/lv-wahl-preisspiegel.png',fullPage:true});
    await karte.locator('tbody tr').nth(1).locator('input').click();await page.locator('.ps-wahl tr.an',{hasText:'Accoya'}).waitFor();assert.match(await summe(),/8\.700,00 €/);assert.match(await summe(),/Summe laut Angebot \(mit den Grundpositionen\) 8\.300,00 € 8\.100,00 €/);assert.match(await kopf(),/Fensterbau Beta.*Fensterbau Alfa/,'das günstigste Angebot steht wieder vorn');
    assert.equal(await page.evaluate(()=>document.activeElement?.matches('.ps-wahl input:checked')),true,'mit der Tastatur geht es dort weiter');for(let i=0;i<60;i++){if((await vergabe(page)).state.lv.wahl?.[1]===1)break;await page.waitForTimeout(100)}assert.deepEqual((await vergabe(page)).state.lv.wahl,{1:1});
    if(process.env.FOTOS)await page.screenshot({path:process.env.FOTOS+'/lv-wahl-gewaehlt.png',fullPage:true});assert.deepEqual(zwei.fehler,[]);
  }finally{await zwei.ctx.close()}
  // Wer nur liest, sieht die Karte, wählt aber nicht.
  const drei=await oeffne({vorgaben:{__vgRolle:'fremd',__vgVergabe:mit},ziel:ziel+'&preisspiegel'});
  try{await drei.page.locator('.ps-wahl').waitFor();assert.equal(await drei.page.locator('.ps-wahl input:not(:disabled)').count(),0);assert.deepEqual(drei.fehler,[])}finally{await drei.ctx.close()}
});

test('iPhone: das LV im Projekt bearbeiten ohne Querscrollen der Seite',async()=>{
  const st=V.leer({lv:MUSTER.lvs.find(x=>x.ve==='05')});
  const {ctx,page,fehler}=await oeffne({viewport:{width:390,height:844},vorgaben:{__vgVergabe:st},ziel:'lv.html?id=77777777-7777-4777-8777-777777777777'});
  try{
    await page.locator('h1',{hasText:'Fenster und Außentüren'}).waitFor();
    await page.locator('[data-act="bearbeiten"]').click();
    await page.locator('table.lv-tab-edit').waitFor();
    const breit=await page.evaluate(()=>({seite:document.documentElement.scrollWidth,fenster:window.innerWidth}));
    assert.ok(breit.seite<=breit.fenster,'Seite '+breit.seite+' px breit bei '+breit.fenster+' px');
    for(const ansicht of ['preisspiegel','vergabe']){
      await page.locator(`[data-act="${ansicht}"]`).first().click();
      await page.waitForTimeout(150);
      const b=await page.evaluate(()=>({seite:document.documentElement.scrollWidth,fenster:window.innerWidth}));
      assert.ok(b.seite<=b.fenster,ansicht+': Seite '+b.seite+' px breit');
      await page.locator('[data-act="zumlv"]').first().click();
    }
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Im Projekt: in den Kostenvergleich und in die Entscheidungsliste; beide Seiten zeigen es',async()=>{
  const lv=MUSTER.lvs.find(x=>x.ve==='05');
  const angebote=ANGEBOTE05.map(f=>({datei:path.basename(f),gaeb:L.gaebLesen(fs.readFileSync(f,'utf8')),warnungen:[]}));
  const st=V.ausAnsicht({lv:{...lv,projekt:{name:'Testhaus',nummer:'T-01'}},angebote,
    vergabe:{angaben:{bauvorhaben:'T-01 · Testhaus',bauherrschaft:{name:'Bauherrschaft Testhaus',strasse:'Testweg 1',plz:'00000',ort:'Teststadt'},
      verfahren:'Angebotsanfrage bei ausgewählten Firmen',nebenangebote:'mitHaupt'},
      termine:{versand:PLAN05.versand,angebotsfrist:PLAN05.angebotsabgabe,uhrzeit:'12:00',fragenBis:'',bindefrist:'2027-09-23',vorschlag:PLAN05.vorschlag,
        entscheidung:PLAN05.vergabeentscheidung,auftrag:PLAN05.auftrag,ausfuehrungVon:PLAN05.ausfuehrungVon,ausfuehrungBis:PLAN05.ausfuehrungBis},
      vorschlagDatei:'VE05_Muster-Bieter-C.x84',begruendung:'Preise im Bietergespräch aufgeklärt.'},vorschlagName:'Muster-Bieter C'});
  const {ctx,page,fehler}=await oeffne({vorgaben:{__vgVergabe:st},ziel:'lv.html?id=77777777-7777-4777-8777-777777777777&vergabe'});
  const karte=page.locator('.vg-projekt');
  try{
    await karte.locator('p',{hasText:'Noch kein Kostenvergleich aus dieser Vergabe.'}).waitFor();
    // Anlegen: vier Bieter netto, sieben Teilleistungen; der Hinweis zu D (unvollständig nur bei Bedarf).
    await page.locator('[data-act="kv"]').click();
    await page.locator('.ps-meldung',{hasText:'Kostenvergleich «VE 05 · Fenster und Außentüren» angelegt: 4 Bieter, 7 Teilleistungen mit den geprüften Beträgen netto.'}).waitFor();
    assert.match(await page.locator('.ps-meldung').innerText(),/«Muster-Bieter D» ist im Preisspiegel unvollständig/);
    let d=await db(page);
    assert.equal(d.office_kostenvergleiche.length,1);
    const kv=d.office_kostenvergleiche[0];
    assert.equal(kv.project_id,'22222222-2222-4222-8222-222222222222');
    assert.equal(kv.titel,'VE 05 · Fenster und Außentüren');
    assert.deepEqual(kv.state.bieter.map(b=>[b.name,b.brutto]),[['Muster-Bieter A',false],['Muster-Bieter B',false],['Muster-Bieter C',false],['Muster-Bieter D',false]]);
    assert.equal(kv.state.zeilen.length,7);
    await page.locator('#lvSave',{hasText:'gespeichert · Revision'}).waitFor();
    assert.equal((await vergabe(page)).state.vergabe.kostenvergleich,kv.id);
    assert.equal(await karte.locator('a[href^="./kostenvergleich.html"]').getAttribute('href'),'./kostenvergleich.html?id='+kv.id);
    // Aktualisieren: erst fragen, dann den Stand des Kostenvergleichs festhalten.
    await page.locator('[data-act="kv"]').click();
    await page.locator('#lvDialog h2',{hasText:'Kostenvergleich aktualisieren?'}).waitFor();
    await page.locator('#lvDialog button[type="submit"]').click();
    await page.locator('.ps-meldung',{hasText:'Kostenvergleich «VE 05 · Fenster und Außentüren» aktualisiert'}).waitFor();
    d=await db(page);
    assert.equal(d.office_kostenvergleiche.length,1);
    assert.equal(d.office_kostenvergleiche[0].server_revision,2);
    assert.equal(d.office_kostenvergleich_versions.length,1);
    assert.match(d.office_kostenvergleich_versions[0].label,/^Vor der Übernahme aus der Vergabe VE 05 · \d{2}\.\d{2}\.\d{4}$/);
    assert.equal(d.office_kostenvergleich_versions[0].server_revision,1);
    // Entscheidungsliste: die Liste entsteht, eine Zeile «vorbereitet» mit drei Optionen; ein zweites Mal nichts Neues.
    await page.locator('[data-act="entscheidung"]').click();
    await page.locator('.ps-meldung',{hasText:/^In der Entscheidungsliste: E-01 «Vergabe VE 05 Fenster und Außentüren», vorbereitet, 3 Optionen, Empfehlung A\./}).waitFor();
    d=await db(page);
    assert.equal(d.office_projektdokumente.length,1);
    assert.equal(d.office_projektdokumente[0].art,'entscheidungsliste');
    assert.equal(d.office_projektdokument_zeilen.length,1);
    const z=d.office_projektdokument_zeilen[0];
    assert.equal(z.daten.status,'vorbereitet');assert.equal(z.daten.herkunft,'Vergabe VE 05');assert.equal(z.daten.empfehlung,'A');
    // Betrag je Option: Summe des Auftrags; B mit 2 % Nachlass laut GAEB-Datei (Wertung seit 20.12.2026).
    assert.deepEqual(z.daten.optionen.map(o=>o.betrag),['200.444,60','231.022,40','242.205,43']);
    assert.equal(z.daten.bis,PLAN05.vergabeentscheidung);
    assert.equal((d.office_projektdokument_vorschlaege||[]).length,0,'eine Zeile wie von Hand, kein Vorschlag der KI');
    await page.locator('#lvSave',{hasText:'gespeichert · Revision'}).waitFor();
    assert.deepEqual((await vergabe(page)).state.vergabe.entscheidung,{zeile:z.id,dokument:d.office_projektdokumente[0].id,nr:1});
    assert.match(await karte.innerText(),/Entscheidungsliste: E-01 · vorbereitet · Liste öffnen/);
    assert.equal(await karte.locator('a',{hasText:'Liste öffnen'}).getAttribute('href'),'./projektdokumente.html?projekt=22222222-2222-4222-8222-222222222222&liste=entscheidungsliste');
    await page.locator('[data-act="entscheidung"]').click();
    await page.locator('.ps-meldung',{hasText:'Diese Frage steht schon in der Entscheidungsliste (E-01).'}).waitFor();
    assert.equal((await db(page)).office_projektdokument_zeilen.length,1);
    // Entschieden in der Liste: die Vergabe zeigt es nach dem Neuladen.
    await page.evaluate(()=>{const r=window.__fake.db.office_projektdokument_zeilen[0];r.daten={...r.daten,status:'entschieden',entscheidung:'A: Auftrag an Muster-Bieter C'};window.__fake.sichern()});
    await page.reload();
    await karte.locator('p',{hasText:'E-01 · entschieden · Entscheidung: A: Auftrag an Muster-Bieter C'}).waitFor();
    // Der Kostenvergleich auf seiner eigenen Seite: dieselben Bieter und Summen (brutto: 200.444,60 € × 1,19).
    await page.goto(adresse('kostenvergleich.html?id='+kv.id));
    // Die Projektleitung darf ihn bearbeiten: der Titel steht im Eingabefeld.
    await page.locator('.kv-titel-eingabe').waitFor();
    assert.equal(await page.locator('.kv-titel-eingabe').inputValue(),'VE 05 · Fenster und Außentüren');
    await page.locator('td',{hasText:'01 Allgemeine Leistungen'}).first().waitFor();
    // Geschützte Leerzeichen der Beträge wie normale lesen.
    const kvText=(await page.locator('body').innerText()).replace(/[\u00a0\u202f]/g,' ');
    for(const t of ['Muster-Bieter C','238.529,07 €','274.916,66 €','01 Allgemeine Leistungen','KG 334, 391 · aus dem LV der Vergabe VE 05'])assert.ok(kvText.includes(t),'Kostenvergleich: '+t);
    // Die Entscheidungsliste auf ihrer Seite: die Zeile mit Frage, Optionen und Empfehlung.
    await page.goto(adresse('projektdokumente.html?projekt=22222222-2222-4222-8222-222222222222&liste=entscheidungsliste'));
    await page.locator('h1',{hasText:'Entscheidungsliste'}).waitFor();
    await page.locator('td',{hasText:'Wer erhält den Auftrag für «Fenster und Außentüren» (VE 05)?'}).first().waitFor();
    const liste=(await page.locator('body').innerText()).replace(/[\u00a0\u202f]/g,' ');
    for(const t of ['E-01','Vergabe VE 05 Fenster und Außentüren','A: Auftrag an Muster-Bieter C (Rang 1)','B: Auftrag an Muster-Bieter A (Rang 2)'])assert.ok(liste.includes(t),'Liste: '+t);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Fachplanung und Schnittstellen: LV der Fachplanung anlegen, die LVs eines Projekts prüfen',async()=>{
  // Im Projekt: das LV Fenster (Büro, Muster) und ein LV der Fachplanung Elektro mit einer Fensterbank und dem Antrieb der HST.
  const elektro=L.leer({titel:'Elektro und Medientechnik',ve:'10'});
  elektro.herkunft={art:'fachplanung',disziplin:'Elektro',buero:'Muster-Ingenieure'};
  elektro.bereiche=[{id:'e2',oz:'',titel:'Fenster und Türen',positionen:[
    {id:'e21',oz:'',kurztext:'Fensterbank außen, Aluminium',menge:'48',einheit:'m',art:'normal'},
    {id:'e22',oz:'',kurztext:'Elektrischer Antrieb Hebe-Schiebe-Tür',menge:'4',einheit:'St',art:'normal'}]}];
  const st=V.leer({lv:MUSTER.lvs.find(x=>x.ve==='05')}),st2=V.leer({lv:L.nummerieren(elektro)});
  const {ctx,page,fehler}=await oeffne({vorgaben:{__vgVergabe:st,__vgWeitere:[st2],__vgTerminplan:VERGABETERMINPLAN}});
  try{
    await page.locator('h1',{hasText:'Leistungsverzeichnisse'}).waitFor();
    await page.locator('[data-schnittstellen="22222222-2222-4222-8222-222222222222"]').click();
    const karte=page.locator('.lv-schnitt');
    await karte.locator('h2',{hasText:'Schnittstellen der LVs'}).waitFor();
    const text=await karte.innerText();
    assert.match(text,/2 LVs \(davon 1 der Fachplanung\) · 1 möglicherweise doppelt · 1 gemeinsames Bauteil · 22 Vergabeeinheiten ohne LV/);
    assert.match(text,/Möglicherweise doppelt ausgeschrieben\s+VE 05 05\.0040 «Fensterbank außen, Aluminium» \(m\) · Büro ↔ VE 10 01\.0010 «Fensterbank außen, Aluminium» \(m\) · Fachplanung Elektro/);
    assert.match(text,/Gemeinsame Bauteile: wer liefert was\?\s+VE 05 03\.0020 «Hebe-Schiebe-Tür, ein Schiebe- und ein Festflügel» \(St\) · Büro ↔ VE 10 01\.0020 «Elektrischer Antrieb Hebe-Schiebe-Tür» \(St\) · Fachplanung Elektro/);
    assert.match(text,/VE 01 Abbruch und Rückbau \(Versand \d{2}\.\d{2}\.\d{4}\)/);
    assert.equal(await karte.locator('a',{hasText:'Schnittstellenliste'}).getAttribute('href'),'./projektdokumente.html?projekt=22222222-2222-4222-8222-222222222222&liste=schnittstellen');
    // Nur gelesen, nichts geschrieben.
    assert.deepEqual((await page.evaluate(()=>window.__fake.anfragen)).filter(a=>!a.endsWith(':select')),[]);
    // Ein LV der Fachplanung anlegen: ohne Disziplin nicht; mit Disziplin steht die Herkunft im Kopf.
    await page.locator('[data-act="neu"]').click();
    const dlg=page.locator('#lvDialog');
    await dlg.locator('input[name="ve"]').fill('09');
    await dlg.locator('input[name="titel"]').fill('Heizung, Lüftung, Sanitär');
    assert.equal(await dlg.locator('[data-feld-fp]').isHidden(),true);
    await dlg.locator('select[name="herkunft"]').selectOption('fachplanung');
    assert.equal(await dlg.locator('[data-feld-fp]').isVisible(),true);
    await dlg.locator('button[type="submit"]').click();
    await dlg.locator('#lvNeuFehler',{hasText:'Bitte die Disziplin der Fachplanung angeben.'}).waitFor();
    await dlg.locator('input[name="disziplin"]').fill('HLS');
    await dlg.locator('input[name="fpbuero"]').fill('Muster-TGA');
    await Promise.all([page.waitForURL(/lv\.html\?id=/),dlg.locator('button[type="submit"]').click()]);
    await page.locator('table.lv-tab-edit').waitFor();
    assert.match(await page.locator('.kb-intro').first().innerText(),/^Fachplanung HLS \(Muster-TGA\)/);
    assert.equal(await page.locator('[data-lv-herkunft="art"]').inputValue(),'fachplanung');
    assert.equal(await page.locator('[data-lv-herkunft="disziplin"]').inputValue(),'HLS');
    const v3=(await db(page)).office_vergaben.find(x=>x.ve==='09');
    assert.deepEqual(v3.state.lv.herkunft,{art:'fachplanung',disziplin:'HLS',buero:'Muster-TGA'});
    // Im Bearbeiten umstellen auf «Büro»: die Felder der Fachplanung verschwinden, gespeichert ohne Herkunft.
    await page.locator('[data-lv-herkunft="art"]').selectOption('buero');
    await page.waitForFunction(()=>!document.querySelector('[data-lv-herkunft="disziplin"]'));
    await page.waitForFunction(()=>{const x=window.__fake.db.office_vergaben.find(v=>v.ve==='09');return x&&!x.state.lv.herkunft&&x.server_revision>1});
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

// Als Reiter in Work (20.12.2026): «Neue Vergabe» öffnet im Rahmen nur den Dialog (keine Liste aller Projekte dahinter).
// Abbrechen und Escape melden Work den Abbruch; Anlegen öffnet die neue Vergabe im Rahmen und nimmt den Abschnitt auf.
const rahmenSeite=`<!doctype html><html lang="de"><body style="margin:0"><script>
window.__nachrichten=[];addEventListener('message',e=>{if(e.origin===location.origin)window.__nachrichten.push(e.data)});
</script><iframe id="f" style="width:1300px;height:900px;border:0" src="/lv.html?neu=22222222-2222-4222-8222-222222222222"></iframe></body></html>`;
test('Als Reiter in Work: «Neue Vergabe» nur mit dem Dialog, Abbrechen gemeldet, Anlegen nimmt den Reiter auf',async()=>{
  const ctx=await browser.newContext({viewport:{width:1320,height:940},deviceScaleFactor:1});
  const page=await ctx.newPage();const fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.route(/\/__rahmen__\.html$/,r=>r.fulfill({contentType:'text/html',body:rahmenSeite}));
  try{
    await page.goto(adresse('__rahmen__.html'));
    const f=page.frameLocator('#f');
    const rahmen=()=>page.frames().find(x=>/lv\.html/.test(x.url()));
    const neu=async()=>{await rahmen().evaluate(()=>{setTimeout(()=>location.assign('/lv.html?neu=22222222-2222-4222-8222-222222222222'))});await f.locator('#lvDialog[open] form').waitFor()};
    await f.locator('#lvDialog[open] form').waitFor();
    assert.equal(await f.locator('#lvDialog select[name="projekt"]').inputValue(),'22222222-2222-4222-8222-222222222222');
    assert.equal(await f.locator('h1',{hasText:'Leistungsverzeichnisse'}).count(),0,'hinter dem Dialog keine Liste aller Projekte');
    assert.equal(await rahmen().evaluate(()=>document.documentElement.classList.contains('im-reiter')),true);
    await f.locator('#lvDialog [data-dlg="abbrechen"]').click();
    await page.waitForFunction(()=>window.__nachrichten.length===1);
    assert.deepEqual(await page.evaluate(()=>window.__nachrichten),[{tbaOfficeTool:'abgebrochen'}]);
    // Escape ist auch ein Abbruch.
    await neu();
    await f.locator('#lvDialog input[name="titel"]').press('Escape');
    await page.waitForFunction(()=>window.__nachrichten.length===2);
    // Anlegen: die neue Vergabe steht im Rahmen, kein Abbruch, der Abschnitt «Vergabe» des Projekts ist aufgenommen.
    await neu();
    await f.locator('#lvDialog input[name="ve"]').fill('03');
    await f.locator('#lvDialog input[name="titel"]').fill('Rohbau');
    await f.locator('#lvDialog button[type="submit"]').click();
    await f.locator('table.lv-tab-edit').waitFor();
    assert.match(rahmen().url(),/lv\.html\?id=/);
    assert.equal((await page.evaluate(()=>window.__nachrichten)).length,2,'Anlegen ist kein Abbruch');
    const d=await rahmen().evaluate(()=>JSON.parse(JSON.stringify(window.__fake.db)));
    assert.deepEqual(d.office_vergaben.map(v=>[v.ve,v.titel]),[['03','Rohbau']]);
    assert.deepEqual(d.office_project_abschnitte.map(r=>[r.project_id,r.abschnitt]),[['22222222-2222-4222-8222-222222222222','vergabe']]);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

// Lücke 4 der Systemkarte (20.12.2026): Kostenvorgaben aus der Kostenberechnung des Projekts, mit Wahl und Herkunft.
test('Kostenvorgaben aus der Kostenberechnung: Vorschlag je Kostengruppe, nur die Gewerke des LV, übernehmen mit Herkunft',async()=>{
  const R=require('../../kosten-rechnen.js');
  const pos=(id,kg,gewerk,menge,ep)=>({id,kg,gewerk,titel:id,modus:'menge',menge,einheit:'St',mengenquelle:{art:'manuell'},kennwert:{art:'angebot',wert:ep}});
  const kb={schema:R.SCHEMA,ustProzent:'19',kostenstand:'2026-Q4',indizes:[],regionalfaktor:{wert:''},zuschlag:{wert:''},
    katalog:[{kg:'334',titel:'Außenfenster und -türen'},{kg:'391',titel:'Baustelleneinrichtung'}],
    positionen:[pos('f1','334','FE','20','11000'),pos('f2','334','FE','1',''),pos('r1','334','SO','20','900'),pos('e1','391','RB','1','15000')],elemente:[],gruppen:{}};
  const st=V.leer({lv:MUSTER.lvs.find(x=>x.ve==='05')});
  const {ctx,page,fehler}=await oeffne({vorgaben:{__vgVergabe:st,__vgKosten:kb},ziel:'lv.html'});
  try{
    await page.locator('a[href^="./lv.html?id="]').first().click();
    await page.locator('h1',{hasText:'Fenster und Außentüren'}).waitFor();
    await page.locator('#lvSave',{hasText:'gespeichert · Revision 1'}).waitFor();
    await page.locator('[data-act="bearbeiten"]').click();
    await page.locator('[data-lv="vorgaben-kb"]').click();
    const dlg=page.locator('#lvDialog');
    await dlg.locator('h2',{hasText:'Kostenvorgaben aus der Kostenberechnung'}).waitFor();
    assert.match(await dlg.innerText(),/mit den Gewerken des LV \(FE\) nur deren Positionen/);
    const zeilen=await dlg.locator('table.lv-vorgaben-kb tbody tr').allInnerTexts();
    assert.equal(zeilen.length,2);
    assert.match(zeilen[0],/KG 334[\s\S]*220\.000,00 €[\s\S]*nur Gewerke FE, 2 Positionen, 1 ohne Wert[\s\S]*260\.000,00 €/);
    assert.match(zeilen[1],/KG 391[\s\S]*15\.000,00 €[\s\S]*ganze Kostengruppe \(kein Gewerk FE darin\), 1 Position[\s\S]*4\.000,00 €/);
    // Nur 334 übernehmen.
    await dlg.locator('input[name="kg"][value="391"]').uncheck();
    await dlg.locator('button[type="submit"]').click();
    await page.locator('.ps-meldung',{hasText:'Kostenvorgaben aus der Kostenberechnung übernommen: KG 334.'}).waitFor();
    await gespeichert(page,2);
    const lv=(await vergabe(page)).state.lv;
    assert.deepEqual(lv.kostenvorgaben,{'334':'220000','391':'4000'});
    const q=lv.kostenvorgabenQuelle;
    assert.deepEqual([q.kosten,q.phase,q.stand,q.gewerke],['66666666-6666-4666-8666-666666666666','LPH3','2026-12-01',['FE']]);
    assert.match(q.am,/^\d{4}-\d{2}-\d{2}$/);
    assert.match(await page.locator('.lv-vorgaben-quelle').innerText(),/^Aus der Kostenberechnung LPH 3 vom 01\.12\.2026, übernommen am \d\d\.\d\d\.\d{4} \(Gewerke FE\)\.$/);
    assert.equal(await page.locator('[data-lv-vorgabe="334"]').inputValue(),'220000,00','im Feld ohne Tausenderpunkt');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Positionen übernehmen: aus der Kostenberechnung vorgewählt, aus einem Muster-LV gesucht; die Menge fehlt dann noch',async()=>{
  const R=require('../../kosten-rechnen.js'),pos=(id,kg,gewerk,titel,menge,ep)=>({id,kg,gewerk,titel,modus:'menge',menge,einheit:'St',mengenquelle:{art:'manuell'},kennwert:{art:'angebot',wert:ep},notiz:'nur fürs Büro'});
  const kb={schema:R.SCHEMA,ustProzent:'19',kostenstand:'2026-Q4',indizes:[],regionalfaktor:{wert:''},zuschlag:{wert:''},katalog:[{kg:'334',titel:'Außenwandöffnungen'},{kg:'362',titel:'Dachöffnungen'}],
    positionen:[pos('f1','334','FE','Rundfenster, festverglast','3','2400'),pos('r1','334','SO','Raffstore','20','900'),pos('d1','362','SPE','Lichtkuppel','2','1800')],elemente:[],gruppen:{}};
  const {ctx,page,fehler}=await oeffne({vorgaben:{__vgVergabe:V.leer({lv:MUSTER.lvs.find(x=>x.ve==='05')}),__vgKosten:kb},ziel:'lv.html?id=77777777-7777-4777-8777-777777777777'});
  try{
    await page.locator('[data-act="bearbeiten"]').click();await page.locator('[data-lv="holen"]').click();const dlg=page.locator('#lvDialog'),knopf=dlg.locator('button[type="submit"]');
    await dlg.locator('td',{hasText:'Rundfenster'}).waitFor();assert.deepEqual(await dlg.locator('input[type=checkbox][value]').evaluateAll(l=>l.filter(x=>x.dataset.gruppe===undefined).map(x=>[x.value,x.checked])),[['f1',true],['r1',false],['d1',false]]);assert.equal(await knopf.innerText(),'Übernehmen (1)');
    assert.doesNotMatch(await dlg.innerText(),/fürs Büro/);assert.match(await dlg.innerText(),/Dachöffnungen/);if(process.env.FOTOS)await page.screenshot({path:process.env.FOTOS+'/lv-holen-kb.png'});
    assert.equal(await dlg.locator('select[name="titel"] option:checked').innerText(),'02 Fenster','dort stehen die meisten Positionen der KG 334');await knopf.click();await page.locator('.ps-meldung',{hasText:'Eine Position übernommen.'}).waitFor();await gespeichert(page,2);
    const p=(await vergabe(page)).state.lv.bereiche[1].positionen.at(-1);assert.deepEqual([p.kurztext,p.menge,p.ep,p.kg,p.herkunft.text],['Rundfenster, festverglast','3','2400','334','Kostenberechnung LPH 3, Stand 01.12.2026']);
    // Aus dem Muster-LV Innentüren: suchen, anhaken, in einen Titel wie dort. Die Menge trägt das Büro ein.
    await page.locator('[data-lv="holen"]').click();await dlg.locator('td',{hasText:'Rundfenster'}).waitFor();assert.match(await dlg.locator('tr',{hasText:'Rundfenster'}).innerText(),/steht schon im LV/);
    await dlg.locator('select[name="quelle"]').selectOption('muster:16');await page.waitForFunction(()=>document.querySelectorAll('#lvDialog .lv-holen-liste tr').length>9);const alle=await dlg.locator('.lv-holen-liste input[value]').count();
    await dlg.locator('input[name="suche"]').fill('schiebe');const treffer=await dlg.locator('.lv-holen-liste input[type=checkbox]:not([data-gruppe])').count();assert.ok(treffer>0&&treffer<alle,'gefunden '+treffer+' von '+alle);await dlg.locator('.lv-holen-liste input[type=checkbox]:not([data-gruppe])').first().check();if(process.env.FOTOS)await page.screenshot({path:process.env.FOTOS+'/lv-holen-muster.png'});
    assert.equal(await dlg.locator('select[name="titel"] option:checked').innerText(),'Titel wie in der Quelle');await knopf.click();await page.locator('.ps-meldung',{hasText:'Eine Position übernommen; einer fehlt noch die Menge.'}).waitFor();await gespeichert(page,3);
    const q=(await vergabe(page)).state.lv.bereiche.at(-1).positionen[0];assert.deepEqual([q.menge,q.ep,/^Muster-LV VE 16/.test(q.herkunft.text),q.langtext.length>20],['',undefined,true,true]);assert.equal(await page.evaluate(()=>document.activeElement?.dataset?.k),'menge','gleich im Feld, das fehlt');assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Kostenvorgaben ohne Kostenberechnung im Projekt: eine Meldung, nichts geändert',async()=>{
  const st=V.leer({lv:MUSTER.lvs.find(x=>x.ve==='05')});
  const {ctx,page,fehler}=await oeffne({vorgaben:{__vgVergabe:st},ziel:'lv.html'});
  try{
    await page.locator('a[href^="./lv.html?id="]').first().click();
    await page.locator('#lvSave',{hasText:'gespeichert · Revision 1'}).waitFor();
    await page.locator('[data-act="bearbeiten"]').click();
    await page.locator('[data-lv="vorgaben-kb"]').click();
    await page.locator('.ps-meldung',{hasText:'Das Projekt hat noch keine Kostenberechnung im Office.'}).waitFor();
    assert.equal((await vergabe(page)).server_revision,1);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Termine aus dem Entwurf des Vergabeterminplans: so beschriftet, in der Vergabe vermerkt',async()=>{
  const entwurf={...VERGABETERMINPLAN,project:{...VERGABETERMINPLAN.project,entwurf:true,standLabel:'Entwurf'}};
  const st=V.leer({lv:MUSTER.lvs.find(x=>x.ve==='05')});
  const {ctx,page,fehler}=await oeffne({vorgaben:{__vgVergabe:st,__vgTerminplan:entwurf},ziel:'lv.html'});
  try{
    await page.locator('a[href^="./lv.html?id="]').first().click();
    await page.locator('h1',{hasText:'Fenster und Außentüren'}).waitFor();
    await page.locator('[data-act="vergabe"]').click();
    await page.locator('#vgForm').waitFor();
    await page.locator('[data-act="terminplan"]',{hasText:'Termine aus dem Vergabeterminplan (Entwurf)'}).click();
    await page.locator('.ps-meldung',{hasText:'Termine aus dem Entwurf des Vergabeterminplans übernommen (VE 05)'}).waitFor();
    assert.match(await page.locator('#vgForm legend').nth(1).innerText(),/aus dem Entwurf des Vergabeterminplans/);
    assert.equal(await page.inputValue('input[name="t_versand"]'),PLAN05.versand);
    await page.locator('#lvSave',{hasText:/gespeichert · Revision 2/}).waitFor({timeout:8000});
    assert.equal((await vergabe(page)).state.vergabe.plan.stand,'Entwurf');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Der Vergabeterminplan ist inzwischen verschoben: Die Vergabe sagt, welche Termine jetzt gelten, und übernimmt sie mit einem Klick',async()=>{
  const st=V.leer({lv:MUSTER.lvs.find(x=>x.ve==='05')});st.vergabe=V.vergabeNormal({plan:{versand:'2027-07-12',angebotsabgabe:'2027-08-02',vorschlag:PLAN05.vorschlag,vergabeentscheidung:PLAN05.vergabeentscheidung,auftrag:PLAN05.auftrag},termine:{versand:'2027-07-13',angebotsfrist:'2027-08-02',auftrag:PLAN05.auftrag}});
  const {ctx,page,fehler}=await oeffne({vorgaben:{__vgVergabe:st,__vgTerminplan:VERGABETERMINPLAN},ziel:'lv.html?id=77777777-7777-4777-8777-777777777777&vergabe'}),de=s=>s.split('-').reverse().join('.');
  try{
    const h=page.locator('.lv-liste li',{hasText:'Im Vergabeterminplan stehen inzwischen andere Termine'});await h.waitFor();assert.equal((await h.innerText()).trim(),'Im Vergabeterminplan stehen inzwischen andere Termine: Versand am '+de(PLAN05.versand)+' statt am 12.07.2027, Angebotsfrist am '+de(PLAN05.angebotsabgabe)+' statt am 02.08.2027. «Termine aus dem Vergabeterminplan» übernimmt sie.');
    await page.locator('[data-act="terminplan"]').click();await h.waitFor({state:'detached'});assert.equal(await page.inputValue('input[name="t_versand"]'),PLAN05.versand);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
