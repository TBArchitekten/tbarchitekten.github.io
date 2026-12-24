// Projektstart · Projektstartvermerk und Kick-off Fachplanung als Dokumente des Projekts, im echten Chromium mit
// synthetischem Supabase (29.11.2026). Kein Netz, keine Produktion, erfundene Daten.
// Ablauf: Karte «Anlegen» → angelegt mit den Daten des Projekts (Projekt, Nummer, Projektleitung, Termine aus dem
// Terminplan, Fachplaner aus dem Fachplanerbedarf) → in der Zelle eintragen (Enter springt weiter) → Kästchen und
// «ja / nein» → neue Zeile mit laufender Nummer → Details mit Verlauf, Zeile löschen → Word → Kick-off: Lieferumfang in
// die Liste «Eingang», Antworten in die Fragenliste, Einladung und Protokoll als Word → iPhone ohne Querscrollen der Seite.
import test from 'node:test';
import assert from 'node:assert/strict';
import {fensterJa} from './fixtures/fenster.mjs';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../../',import.meta.url));
const fake=fs.readFileSync(new URL('./fixtures/fake-supabase-dokumente.js',import.meta.url),'utf8');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{
  let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';
  const file=path.join(root,p);
  if(!file.startsWith(root)){res.writeHead(403);res.end();return}
  fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}
    res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)});
}).listen(0);
const browser=await chromium.launch({headless:true});
let geteilt=null;
test.after(async()=>{await geteilt?.ctx.close();await browser.close();server.close()});
const FOTOS=process.env.DOKUMENTE_FOTOS||'';
const foto=async(page,name)=>{if(FOTOS)await page.screenshot({path:path.join(FOTOS,name+'.png'),fullPage:true})};
const adresse=p=>`http://localhost:${server.address().port}/${p}`;
function entpacke(buf){
  const out={};let i=0;
  while(i<buf.length-4&&buf.readUInt32LE(i)===0x04034b50){
    const methode=buf.readUInt16LE(i+8),groesse=buf.readUInt32LE(i+18),nl=buf.readUInt16LE(i+26),el=buf.readUInt16LE(i+28);
    const name=buf.subarray(i+30,i+30+nl).toString('utf8'),start=i+30+nl+el;
    out[name]=methode===0?buf.subarray(start,start+groesse).toString('utf8'):null;i=start+groesse;
  }
  return out;
}
const heute=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const deutsch=iso=>iso.split('-').reverse().join('.');
// Ein Tab für alle Schritte: die synthetischen Daten liegen im sessionStorage und bauen aufeinander auf.
async function oeffne(ziel='projektdokumente.html'){
  if(!geteilt){
    const ctx=await browser.newContext({viewport:{width:1440,height:1000},deviceScaleFactor:1,acceptDownloads:true});
    const page=await ctx.newPage();
    const fehler=[];
    page.on('pageerror',e=>fehler.push(e.message));
    await fensterJa(page);
    await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
    await page.route(/supabase\.co/,r=>r.abort());
    geteilt={ctx,page,fehler};
    // Der Terminplan des Testprojekts bekommt die Meilensteine M00 und M02; ein Fachplaner ist schon beauftragt.
    await page.goto(adresse('projektdokumente.html'));
    await page.locator('h1',{hasText:'Projektstart'}).waitFor();
    await page.evaluate(()=>{
      const db=window.__fake.db;
      db.office_terminplan_instances[0].state.tasks.push({id:'m00',name:'M00 · Projektauftakt',type:'milestone',start:'2026-12-01'},
        {id:'m02',name:'M02 · Kick-off Fachplaner',type:'milestone',start:'2026-12-11'});
      window.__fake.sichern();
    });
  }
  await geteilt.page.goto(adresse(ziel));
  return geteilt;
}
const zeilenVon=async(page,art)=>page.evaluate(art=>{
  const db=window.__fake.db,dok=db.office_projektdokumente.find(d=>d.art===art);
  return dok?db.office_projektdokument_zeilen.filter(z=>z.dokument_id===dok.id).sort((a,b)=>a.nr-b.nr):[];
},art);
const zeile=async(page,art,block,f)=>(await zeilenVon(page,art)).find(z=>z.daten.block===block&&f(z.daten));
const warteAuf=async(page,fn,arg)=>page.waitForFunction(fn,arg,{timeout:8000});

test('Projektstart: Karten statt «Noch nicht gebaut», Fachplanerbedarf als Quelle',async()=>{
  const {page,fehler}=await oeffne();
  const pid=await page.evaluate(()=>window.__fake.PID);
  await page.goto(adresse('projektdokumente.html?projekt='+pid));
  await page.locator('h1',{hasText:'Projektstart'}).waitFor();
  assert.equal(await page.getByText('Noch nicht gebaut').count(),0);
  const karte=page.locator('.pd-karte',{has:page.locator('h3',{hasText:'Projektstartvermerk'})});
  await karte.waitFor();
  assert.match(await karte.innerText(),/Noch nicht angelegt\./);
  assert.match(await karte.innerText(),/M00 Projektauftakt mit Auftraggeber · 01\.12\./);
  // Der Fachplanerbedarf mit der Bürovorlage; die Tragwerksplanung ist beauftragt (erfundenes Büro).
  await page.goto(adresse('projektdokumente.html?projekt='+pid+'&liste=fachplanerbedarf'));
  await page.locator('[data-act="anlegen-vorlage"]').click();
  await page.locator('.pd-tabelle tbody tr.pd-zeile').first().waitFor();
  await page.evaluate(()=>{
    const db=window.__fake.db,dok=db.office_projektdokumente.find(d=>d.art==='fachplanerbedarf');
    const z=db.office_projektdokument_zeilen.find(x=>x.dokument_id===dok.id&&x.daten.kuerzel==='TWP');
    z.daten={...z.daten,beauftragt:'ja',erforderlich:'ja',buero:'Statik Test GmbH, Frau Muster',lph:'1–4'};z.server_revision++;window.__fake.sichern();
  });
  assert.deepEqual(fehler,[]);
});

test('Projektstartvermerk: anlegen mit den Daten des Projekts, eintragen, ankreuzen, neue Zeile, Verlauf, Word',async()=>{
  const {page,fehler}=await oeffne();
  const pid=await page.evaluate(()=>window.__fake.PID);
  await page.goto(adresse('projektdokumente.html?projekt='+pid+'&liste=projektstartvermerk'));
  await page.locator('h1',{hasText:'Projektstartvermerk LPH 3'}).waitFor();
  assert.match(await page.locator('.pd-anlegen').innerText(),/Schon eingesetzt: Projekt und Nummer, Projektleitung, Termin M00 aus dem Terminplan, Fachplaner aus dem Fachplanerbedarf, Antworten vom Projektbeginn/);
  // Was beim Projektbeginn beantwortet wurde (23.12.2026); Angenommenes kommt nicht in den Vermerk.
  await page.evaluate(pid=>{window.__fake.db.office_projekt_angaben=[{project_id:pid,schluessel:'auftraggeber',wert:{name:'Familie Muster',art:'privat'},stand:'angegeben'},{project_id:pid,schluessel:'kostenvorgabe',wert:{betrag:1200000,basis:'brutto',umfang:'300_400'},stand:'belegt'},{project_id:pid,schluessel:'baurecht',wert:{art:'34'},stand:'angenommen'}];window.__fake.sichern()},pid);
  await page.locator('[data-act="tx-anlegen"]').click();
  await page.locator('.tx-papier').waitFor();
  const alle=await zeilenVon(page,'projektstartvermerk');
  assert.ok(alle.length>50,'alle Blöcke angelegt: '+alle.length);
  const kopf=alle.find(z=>z.daten.block==='kopf').daten;
  assert.deepEqual([kopf.projekt,kopf.projektnummer,kopf.verfasser,kopf.datum],['Testhaus','T-01','Test Leitung',heute()]);
  assert.equal(alle.find(z=>z.daten.block==='m00').daten.datum_ort,'01.12.2026');
  const grund=c=>alle.find(z=>z.daten.block==='grundlagen'&&z.daten.code===c).daten;assert.deepEqual([kopf.auftraggeber,grund('1.2').stand,grund('1.7').stand,alle.find(z=>z.daten.code==='P-AGT').daten.festlegung],['Familie Muster','Kostenvorgabe 1.200.000 € brutto, nur Bauwerk (KG 300 und 400)',undefined,'privat']);
  const twp=alle.find(z=>z.daten.block==='fachplaner'&&z.daten.kuerzel==='TWP').daten;
  assert.deepEqual([twp.buero,twp.beauftragt,twp.lph],['Statik Test GmbH, Frau Muster','ja','1–4']);
  assert.equal(alle.find(z=>z.daten.block==='rollen'&&z.daten.thema==='Projektleitung').daten.person,'Test Leitung');
  // Auf dem Papier: der Kopf, die Abschnitte der Vorlage, graue Hinweise.
  const papier=page.locator('.tx-papier');
  for(const t of ['1 Grundlagen und Auftrag','2 Beauftragter Leistungsumfang LPH 3','3 Fachplaner','4 Projektparameter für den Planner','5 Rollen im Büro','6 Protokoll Projektauftakt (M00)','7 Nach dem Vermerk','Fundstellen'])
    await papier.locator('.dv-h1,.dv-h2',{hasText:t}).first().waitFor();
  assert.match(await papier.locator('.tx-platz',{hasText:'Datum, Form – z. B. E-Mail vom …'}).innerText(),/E-Mail vom/);
  assert.match(await page.locator('.pd-head .meta').innerText(),/0 von 9 Grundlagen bestätigt · 1 Fachplaner beauftragt · nach dem Vermerk 0 von 6 erledigt/);
  // 1.1: Stand eintragen, Enter springt in «offen» (das Kästchen dazwischen schaltet mit einem Klick).
  const z11=alle.find(z=>z.daten.block==='grundlagen'&&z.daten.code==='1.1');
  await page.locator(`.tx-c[data-z="${z11.id}"][data-k="stand"]`).click();
  await page.locator(`[data-edit][data-z="${z11.id}"][data-k="stand"]`).fill('E-Mail des Auftraggebers vom 20.11.2026');
  await page.keyboard.press('Enter');
  await page.locator(`[data-edit][data-z="${z11.id}"][data-k="offen"]`).waitFor();
  await page.keyboard.press('Escape');
  await page.locator(`[data-act="tx-haken"][data-z="${z11.id}"]`).click();
  await warteAuf(page,id=>window.__fake.db.office_projektdokument_zeilen.find(z=>z.id===id)?.daten.bestaetigt==='ja',z11.id);
  assert.equal((await zeile(page,'projektstartvermerk','grundlagen',d=>d.code==='1.1')).daten.stand,'E-Mail des Auftraggebers vom 20.11.2026');
  assert.equal(await page.locator(`[data-act="tx-haken"][data-z="${z11.id}"]`).getAttribute('aria-pressed'),'true');
  // Grundleistung a) beauftragt: ja.
  const za=alle.find(z=>z.daten.block==='grundleistungen'&&z.daten.code==='a)');
  await page.locator(`[data-act="tx-jn"][data-z="${za.id}"][data-wert="ja"]`).click();
  await warteAuf(page,id=>window.__fake.db.office_projektdokument_zeilen.find(z=>z.id===id)?.daten.beauftragt==='ja',za.id);
  // Neue Zeile in «1 Grundlagen»: Nummer 1.10 (1.9 ist seit 05.12.2026 der Genehmigungsweg), in der Gruppe der Planungsgrundlagen; Enter springt in «Stand».
  await page.locator('[data-tx-neu="grundlagen"]').fill('Denkmalschutz: Abstimmung mit der Unteren Denkmalschutzbehörde');
  await page.keyboard.press('Enter');
  const neu=await (async()=>{await warteAuf(page,()=>window.__fake.db.office_projektdokument_zeilen.some(z=>z.daten.block==='grundlagen'&&z.daten.code==='1.10'));return zeile(page,'projektstartvermerk','grundlagen',d=>d.code==='1.10')})();
  assert.equal(neu.daten.gruppe,'Planungsgrundlagen (L3.PSV.1-05)');
  await page.locator(`[data-edit][data-z="${neu.id}"][data-k="stand"]`).waitFor();
  await page.keyboard.type('Termin vereinbart');await page.keyboard.press('Escape');
  // Offene Punkte: laufende Nummer ab 1.
  await page.locator('[data-tx-neu="offene"]').fill('Vermessung beim Auftraggeber anfordern');
  await page.keyboard.press('Enter');
  await page.locator('[data-edit][data-k="verantwortlich"]').waitFor();
  await page.keyboard.type('AG');await page.keyboard.press('Enter');
  await page.locator('[data-edit][data-k="termin"]').waitFor();
  await page.keyboard.press('Escape');
  await warteAuf(page,()=>window.__fake.db.office_projektdokument_zeilen.some(z=>z.daten.block==='offene'&&z.daten.verantwortlich==='AG'));
  const op=await zeile(page,'projektstartvermerk','offene',()=>true);
  assert.deepEqual([op.daten.code,op.daten.thema,op.daten.verantwortlich],['1','Vermessung beim Auftraggeber anfordern','AG']);
  // Nach dem Vermerk: ankreuzen.
  const schritt=alle.find(z=>z.daten.block==='nachher');
  await page.locator(`[data-act="tx-haken"][data-z="${schritt.id}"]`).click();
  await warteAuf(page,id=>window.__fake.db.office_projektdokument_zeilen.find(z=>z.id===id)?.daten.erledigt==='ja',schritt.id);
  await page.waitForFunction(()=>/1 von 10 Grundlagen bestätigt · 1 Fachplaner beauftragt · 1 offener Punkt · nach dem Vermerk 1 von 6 erledigt/.test(document.querySelector('.pd-head .meta')?.textContent||''));
  // Details der neuen Zeile: Verlauf, dann löschen.
  await page.locator(`.tx-mehr-btn[data-z="${neu.id}"]`).click();
  await page.locator('.pd-detail h2',{hasText:'1.10 · Details'}).waitFor();
  await page.locator('.pd-detail [data-verlauf] li').first().waitFor();
  assert.match(await page.locator('.pd-detail').innerText(),/1 Grundlagen und Auftrag/);
  assert.match(await page.locator('.pd-detail [data-verlauf]').innerText(),/Stand · Fundstelle: Termin vereinbart|angelegt/);
  await foto(page,'texte-1-psv');
  await page.locator('.pd-detail [data-act="loeschen"]').click();
  await warteAuf(page,id=>!window.__fake.db.office_projektdokument_zeilen.some(z=>z.id===id),neu.id);
  // Word: Aufbau der Vorlage mit den Einträgen; Kästchen angekreuzt, Hinweise der Vorlage nicht.
  const [dl]=await Promise.all([page.waitForEvent('download'),page.locator('.pd-actions [data-act="tx-word"]').click()]);
  assert.equal(dl.suggestedFilename(),'T-01_Projektstartvermerk_'+heute()+'.docx');
  const docx=entpacke(fs.readFileSync(await dl.path()));
  const xml=docx['word/document.xml'];
  for(const t of ['Projektstartvermerk LPH 3','E-Mail des Auftraggebers vom 20.11.2026','☒','☒ ja  ☐ nein','Statik Test GmbH, Frau Muster','Vermessung beim Auftraggeber anfordern','Fundstellen'])
    assert.ok(xml.includes(t),'Word enthält: '+t);
  assert.ok(!xml.includes('Datum, Form – z. B. E-Mail vom'),'keine grauen Hinweise im Word');
  assert.ok(!xml.includes('Denkmalschutz'),'die gelöschte Zeile fehlt');
  assert.ok(docx['word/footer1.xml'].includes('T-01 · Testhaus · Projektstartvermerk · Stand '+deutsch(heute())));
  // Druckfassung (PDF) aus denselben Blöcken.
  assert.match(await page.locator('.pd-druck').innerHTML(),/E-Mail des Auftraggebers vom 20\.11\.2026/);
  assert.deepEqual(fehler,[]);
});

test('Projektstartvermerk: aus den Unterlagen füllen, mit Fundstelle; was schon dasteht, bleibt, bis jemand es anhakt',async()=>{
  const {page,fehler}=await oeffne();const pid=await page.evaluate(()=>window.__fake.PID),z=async(b,f)=>(await zeile(page,'projektstartvermerk',b,f)).daten,holen=()=>page.locator('[data-act="tx-unterlagen"]').click();
  await page.goto(adresse('projektdokumente.html?projekt='+pid+'&liste=projektstartvermerk'));await page.locator('[data-act="tx-unterlagen"]').waitFor();
  await page.evaluate(()=>{window.__fake.fn={'office-besprechung-ai':body=>window.__antwort||{data:{result:{dateien:3,vermerk:[{feld:'1.1',wert:'E-Mail vom 02.12.2026',ja:'ja',lph:'',datei:'Freigabe.pdf',seite:1},{feld:'1.5',wert:'Geotechnischer Bericht vom 12.10.2026',ja:'ja',lph:'',datei:'Baugrund.pdf',seite:2},{feld:'fp:HLS',wert:'Technik Beispiel',ja:'ja',lph:'3–5',datei:'Vertrag HLS.pdf',seite:4},{feld:'besondere',wert:'Fortschreiben von Raumbüchern',ja:'ja',lph:'',datei:'Architektenvertrag.pdf',seite:3},{feld:'weitere',wert:'Möblierungsplanung',ja:'ja',lph:'',datei:'Architektenvertrag.pdf',seite:3}]}},error:null}}});
  await holen();const d=page.locator('#pdDialog');await d.locator('h2',{hasText:'Aus den Unterlagen'}).waitFor();await foto(page,'texte-1b-unterlagen');
  assert.deepEqual(await d.locator('label').evaluateAll(l=>l.map(x=>[x.innerText.replace(/\s*\n\s*/g,' | ').trim(),x.querySelector('input').checked])),[['Freigabe der Vorplanung: E-Mail vom 02.12.2026 | «Freigabe.pdf», S. 1 · Dort steht: E-Mail des Auftraggebers vom 20.11.2026',false],['Baugrund: Geotechnischer Bericht vom 12.10.2026 | «Baugrund.pdf», S. 2',true],['Besondere Leistung: Fortschreiben von Raumbüchern | «Architektenvertrag.pdf», S. 3',true],['Weitere Leistung: Möblierungsplanung | «Architektenvertrag.pdf», S. 3',true],['HLS: Technik Beispiel, beauftragt, LPH 3–5 | «Vertrag HLS.pdf», S. 4',true]]);
  await d.locator('label',{hasText:'HLS'}).locator('input').uncheck();await d.locator('button[type=submit]').click();await page.locator('[role=status]',{hasText:/eingetragen\./}).first().waitFor();await warteAuf(page,()=>window.__fake.db.office_projektdokument_zeilen.some(z=>z.daten.thema==='Möblierungsplanung'));
  const b=await z('grundlagen',x=>x.code==='1.5');assert.deepEqual([b.stand,b.bestaetigt],['Geotechnischer Bericht vom 12.10.2026 («Baugrund.pdf», S. 2)','ja']);assert.equal((await z('grundlagen',x=>x.code==='1.1')).stand,'E-Mail des Auftraggebers vom 20.11.2026');assert.ok(!(await z('fachplaner',x=>x.kuerzel==='HLS')).buero);
  assert.equal((await z('besondere',x=>/Raumbüchern/.test(x.thema))).vereinbart,'ja');assert.deepEqual(await z('weitere',x=>x.thema==='Möblierungsplanung'),{block:'weitere',thema:'Möblierungsplanung',vereinbart:'ja'});
  // Ohne gelesene Unterlage, und wenn die KI nicht antwortet, steht da, woran es liegt.
  await page.evaluate(()=>{window.__antwort={data:{result:{dateien:0,vermerk:[]}},error:null}});await holen();await page.getByText('noch keine Unterlage gelesen').waitFor();await page.evaluate(()=>{window.__antwort={data:null,error:{context:{json:async()=>({error:'ai_timeout_or_network'})}}}});await holen();await page.getByText('nicht rechtzeitig geantwortet').waitFor();
  assert.deepEqual(fehler,[]);
});

test('Kick-off: Einladung und Protokoll, Lieferumfang in den Eingang, Antworten in die Fragenliste',async()=>{
  const {page,fehler}=await oeffne();
  const pid=await page.evaluate(()=>window.__fake.PID);
  // Die Fragenliste mit der Bürovorlage (Codes wie TWP-01).
  await page.goto(adresse('projektdokumente.html?projekt='+pid+'&liste=fragenliste'));
  await page.locator('[data-act="anlegen-vorlage"]').click();
  await page.locator('.pd-tabelle tbody tr.pd-zeile').first().waitFor();
  const frage=(await zeilenVon(page,'fragenliste')).find(z=>/^TWP-/.test(z.daten.code||''));
  assert.ok(frage,'eine Frage an die TWP');
  await page.goto(adresse('projektdokumente.html?projekt='+pid+'&liste=kickoff'));
  await page.locator('[data-act="tx-anlegen"]').click();
  await page.locator('.tx-papier').waitFor();
  const alle=await zeilenVon(page,'kickoff');
  const einladung=alle.find(z=>z.daten.block==='einladung').daten;
  assert.deepEqual([einladung.projekt,einladung.termin,einladung.einladende,einladung.eingeladen],['T-01 · Testhaus','11.12.2026','Test Leitung','TWP: Statik Test GmbH, Frau Muster']);
  assert.equal(alle.find(z=>z.daten.block==='teilnehmer'&&z.daten.kuerzel==='TWP').daten.firma,'Statik Test GmbH, Frau Muster');
  assert.equal(alle.filter(z=>z.daten.block==='tagesordnung').length,10);
  // TOP 3: Lieferumfang der TWP vereinbaren und in den Eingang übernehmen (die Liste entsteht mit der Bürovorlage).
  const lu=alle.find(z=>z.daten.block==='lieferumfang'&&z.daten.disziplin==='TWP');
  await page.locator(`.tx-c[data-z="${lu.id}"][data-k="umfang01"]`).click();
  await page.locator(`[data-edit][data-z="${lu.id}"][data-k="umfang01"]`).fill('Positionsplan Vorabzug, Gründungskonzept');
  await page.keyboard.press('Enter');
  await page.locator(`[data-edit][data-z="${lu.id}"][data-k="umfang_end"]`).waitFor();
  await page.keyboard.press('Escape');
  await page.locator('[data-act="tx-eingang"]',{hasText:'In den Eingang übernehmen (1)'}).click();
  await page.locator('.pd-meldung',{hasText:'Liste «Eingang»'}).waitFor();
  const eingang=await zeilenVon(page,'eingang');
  assert.ok(eingang.length>1,'Eingang mit der Bürovorlage angelegt');
  assert.equal(eingang.find(z=>z.daten.disziplin==='TWP').daten.umfang01,'Positionsplan Vorabzug, Gründungskonzept');
  await page.locator('.tx-abgleich',{hasText:'Der Eingang hat den Lieferumfang aus dem Protokoll.'}).waitFor();
  // Andere Disziplinen zeigen grau, was der Eingang schon nennt.
  const hls=alle.find(z=>z.daten.block==='lieferumfang'&&z.daten.disziplin==='HLS');
  const grau=await page.locator(`.tx-c[data-z="${hls.id}"][data-k="umfang01"] .tx-platz`).getAttribute('title');
  assert.equal(grau,'aus der Liste «Eingang»');
  // TOP 6: Rückfrage mit Code der Fragenliste, Antwort, in die Fragenliste.
  await page.locator('[data-tx-neu="rueckfragen"]').fill(frage.daten.code);
  await page.keyboard.press('Enter');
  await page.locator('[data-edit][data-k="antwort"]').waitFor();
  await page.keyboard.type('Gründung als Bodenplatte, Bericht folgt bis M03');
  await page.keyboard.press('Tab');
  await page.locator('[data-edit][data-k="wer"]').waitFor();
  await page.keyboard.type('TWP');await page.keyboard.press('Enter');
  await warteAuf(page,()=>window.__fake.db.office_projektdokument_zeilen.some(z=>z.daten.block==='rueckfragen'&&z.daten.wer==='TWP'));
  const rf=await zeile(page,'kickoff','rueckfragen',()=>true);
  assert.equal(rf.daten.frage,frage.daten.code);
  assert.match(await page.locator(`.tx-c[data-z="${rf.id}"][data-k="frage"] .pd-unter`).innerText(),/\S/);
  await page.locator('[data-act="tx-fragen"]',{hasText:'Antworten in die Fragenliste (1)'}).click();
  await page.locator('.pd-meldung',{hasText:'Fragenliste: '+frage.daten.code}).waitFor();
  const f2=(await zeilenVon(page,'fragenliste')).find(z=>z.id===frage.id).daten;
  assert.deepEqual([f2.antwort,f2.beantwortet_von,f2.status,f2.beantwortet_am],['Gründung als Bodenplatte, Bericht folgt bis M03','TWP','beantwortet',heute()]);
  // TOP 1: Festlegung mit Nummer 1.1; anwesend ankreuzen.
  await page.locator('[data-tx-neu="top1"]').fill('Planungsziele wie in der Vorplanung');
  await page.keyboard.press('Enter');
  await page.locator('[data-edit][data-k="wer"]').waitFor();await page.keyboard.press('Escape');
  assert.equal((await zeile(page,'kickoff','top1',()=>true)).daten.code,'1.1');
  const arch=alle.find(z=>z.daten.block==='teilnehmer'&&z.daten.kuerzel==='ARCH');
  await page.locator(`[data-act="tx-haken"][data-z="${arch.id}"]`).click();
  await warteAuf(page,id=>window.__fake.db.office_projektdokument_zeilen.find(z=>z.id===id)?.daten.anwesend==='ja',arch.id);
  await foto(page,'texte-2-kickoff');
  // Einladung (Teil A) und Protokoll (Teil B) getrennt als Word.
  const [a]=await Promise.all([page.waitForEvent('download'),page.locator('.pd-actions [data-act="tx-word"][data-teil="A"]').click()]);
  assert.equal(a.suggestedFilename(),'T-01_Kickoff_Fachplanung_Einladung_'+heute()+'.docx');
  const xa=entpacke(fs.readFileSync(await a.path()))['word/document.xml'];
  assert.ok(xa.includes('Tagesordnung')&&xa.includes('Bitte bringen Sie mit')&&xa.includes('11.12.2026'));
  assert.ok(!xa.includes('Positionsplan Vorabzug')&&!xa.includes('Teil B'),'die Einladung ohne Protokoll');
  const [b]=await Promise.all([page.waitForEvent('download'),page.locator('.pd-actions [data-act="tx-word"][data-teil="B"]').click()]);
  assert.equal(b.suggestedFilename(),'T-01_Kickoff_Fachplanung_Protokoll_'+heute()+'.docx');
  const xb=entpacke(fs.readFileSync(await b.path()))['word/document.xml'];
  for(const t of ['Positionsplan Vorabzug, Gründungskonzept','Gründung als Bodenplatte','Planungsziele wie in der Vorplanung','Einwände gegen dieses Protokoll','Anlagen: Schnittstellenliste v1'])
    assert.ok(xb.includes(t),'Protokoll enthält: '+t);
  assert.ok(!xb.includes('Tagesordnung')&&!xb.includes('Nach dem Kick-off'),'das Protokoll ohne Einladung und ohne die Schritte im Büro');
  // Auf der Übersicht: beide Karten mit Stand und Word.
  await page.goto(adresse('projektdokumente.html?projekt='+pid));
  const karte=page.locator('.pd-karte',{has:page.locator('h3',{hasText:'Kick-off Fachplanung'})});
  await karte.waitFor();
  assert.match(await karte.innerText(),/Termin 11\.12\.2026 · 1 von 6 anwesend · 1 Festlegung · 1 Rückfrage · nach dem Kick-off 0 von 3 erledigt/);
  assert.equal(await karte.locator('[data-act="tx-word"]').count(),1);
  assert.deepEqual(fehler,[]);
});

test('iPhone: das Papier scrollt in der Tabelle, nicht die Seite',async()=>{
  const {page,fehler}=await oeffne();
  const pid=await page.evaluate(()=>window.__fake.PID);
  await page.setViewportSize({width:390,height:844});
  await page.goto(adresse('projektdokumente.html?projekt='+pid+'&liste=projektstartvermerk'));
  await page.locator('.tx-papier').waitFor();
  const breit=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  assert.ok(breit<=1,'kein Querscrollen der Seite: '+breit);
  await foto(page,'texte-3-iphone');
  await page.setViewportSize({width:1440,height:1000});
  assert.deepEqual(fehler,[]);
});
