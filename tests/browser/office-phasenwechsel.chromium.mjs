// Ablauf «Phasenwechsel» im echten Chromium mit synthetischem Supabase (29.11.2026). Kein Netz, keine Produktion,
// erfundene Daten. Ablauf: Karte in den Abläufen → Dialog (abgeschlossene Phase aus dem Terminplan) → sieben Schritte,
// jeder mit dem Stand aus seinem Werkzeug → Freigabe und Beauftragung in die Entscheidungsliste → offene Punkte und
// Abschluss ins Projektwissen → Stand der Kostenberechnung → Aufgaben im Planner → Terminplan der nächsten Phase.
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
test.after(async()=>{await browser.close();server.close()});
const FOTOS=process.env.DOKUMENTE_FOTOS||'';
const adresse=p=>`http://localhost:${server.address().port}/${p}`;
const heute=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const deutsch=iso=>iso.split('-').reverse().join('.');

test('Phasenwechsel LPH 3 → LPH 4: sieben Schritte mit dem Stand aus den Werkzeugen',async()=>{
  const ctx=await browser.newContext({viewport:{width:1280,height:1000}});
  const page=await ctx.newPage();
  const fehler=[];
  page.on('pageerror',e=>fehler.push(e.message));
  await fensterJa(page);
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co/,r=>r.abort());
  await page.goto(adresse('projektdokumente.html'));
  const pid=await page.evaluate(()=>window.__fake.PID);
  // Eine offene Klärung ohne Frist, damit es offene Punkte gibt.
  await page.evaluate(pid=>{
    const db=window.__fake.db,d={id:'77777777-7777-4777-8777-777777777771',project_id:pid,art:'klaerungsliste',owner_id:window.__fake.UID,meta:{runde:'01'},server_revision:1,updated_at:new Date().toISOString()};
    db.office_projektdokumente.push(d);
    db.office_projektdokument_zeilen.push({id:'77777777-7777-4777-8777-777777777772',dokument_id:d.id,nr:1,daten:{sachverhalt:'Aussparung Schacht fehlt',verantwortlich:'TWP',status:'offen'},
      server_revision:1,created_by:window.__fake.UID,created_at:new Date().toISOString(),updated_at:new Date().toISOString(),quelle:'hand'});
    window.__fake.sichern();
  },pid);
  await page.goto(adresse('projektdokumente.html?projekt='+pid));
  const karte=page.locator('.pd-karte',{has:page.locator('h3',{hasText:'Phasenwechsel'})});
  await karte.waitFor();
  await karte.locator('[data-act="pw-start"]',{hasText:'Phase abschließen …'}).click();
  // Abgeschlossen wird die Phase des Terminplans (LPH 3), die nächste ist vorgewählt.
  assert.equal(await page.locator('#pdDialog select[name="von"]').inputValue(),'LPH3');
  assert.equal(await page.locator('#pdDialog select[name="nach"]').inputValue(),'LPH4');
  await page.locator('#pdDialog button[type="submit"]').click();
  await page.locator('h1',{hasText:'Phasenwechsel LPH 3 → LPH 4'}).waitFor();
  await page.locator('.pw-schritt').nth(6).waitFor();
  const stand=async()=>page.$$eval('.pw-schritt',l=>l.map(x=>x.dataset.schritt+':'+(x.classList.contains('fertig')?'erledigt':x.classList.contains('teilweise')?'teilweise':'offen')));
  assert.deepEqual(await stand(),['freigabe:offen','offene:offen','kosten:offen','honorar:offen','terminplan:offen','aufgaben:offen','abschluss:offen']);
  assert.match(await page.locator('.pw-schritt[data-schritt="offene"]').innerText(),/1 Klärung offen; 1 Klärung ohne Verantwortlichen oder Frist\./);
  assert.match(await page.locator('.pw-schritt[data-schritt="kosten"]').innerText(),/1 Kostenberechnung im Office/);
  // 1: Freigabe und Beauftragung in die Entscheidungsliste.
  await page.locator('[data-act="pw-entscheidungen"]').click();
  await page.locator('.pw-schritt[data-schritt="freigabe"].teilweise').waitFor();
  const el=await page.evaluate(()=>{const db=window.__fake.db,d=db.office_projektdokumente.find(x=>x.art==='entscheidungsliste');return db.office_projektdokument_zeilen.filter(z=>z.dokument_id===d.id).map(z=>z.daten)});
  assert.deepEqual(el.map(d=>[d.thema,d.status,d.phasenwechsel.art]),[['Freigabe der LPH 3 Entwurfsplanung','vorbereitet','freigabe'],['Beauftragung der LPH 4 Genehmigungsplanung','vorbereitet','beauftragung']]);
  // 2: offene Punkte ins Projektwissen.
  await page.locator('[data-act="pw-offene"]').click();
  await page.locator('.pw-schritt[data-schritt="offene"].fertig').waitFor();
  const rpc=await page.evaluate(()=>window.__fake.rpc.filter(r=>r.name==='office_wissen_beitrag_teilen').map(r=>r.args));
  assert.equal(rpc[0].p_titel,'Offene Punkte zum Abschluss der LPH 3');
  assert.match(rpc[0].p_inhalt,/Klärungen:\n- 1 · Aussparung Schacht fehlt · TWP · offen/);
  assert.equal(rpc[0].p_quelle,'Phasenwechsel LPH 3 → LPH 4');
  // 3: Stand der Kostenberechnung festhalten.
  await page.locator('[data-act="pw-kosten"]').first().click();
  await page.locator('.pw-schritt[data-schritt="kosten"].fertig').waitFor();
  const v=await page.evaluate(()=>window.__fake.db.office_kosten_versions);
  assert.equal(v.length,1);assert.equal(v[0].label,'Phasenabschluss LPH 3 · '+deutsch(heute()));
  assert.ok(v[0].state&&Array.isArray(v[0].state.positionen),'der Stand der Kostenberechnung');
  // 4 und 6: als Aufgabe im Planner; erledigt, wenn die Aufgabe erledigt ist.
  await page.locator('[data-act="pw-aufgabe"][data-schritt="honorar"]').click();
  await page.locator('.pw-schritt[data-schritt="honorar"].teilweise').waitFor();
  await page.locator('[data-act="pw-aufgabe"][data-schritt="aufgaben"]').click();
  await page.locator('.pw-schritt[data-schritt="aufgaben"].teilweise').waitFor();
  const tasks=await page.evaluate(()=>window.__fake.db.isabella_tasks.filter(t=>t.metadata?.source==='phasenwechsel').map(t=>[t.title,t.metadata.phasenwechsel.schritt]));
  assert.deepEqual(tasks,[['Honorar: LPH 3 im Controlling abschließen, LPH 4 anlegen','honorar'],['Aufgaben der LPH 4 im Planner anlegen','aufgaben']]);
  // Außerhalb: die Aufgabe wird erledigt, ein Terminplan der LPH 4 entsteht, der Auftraggeber entscheidet.
  await page.evaluate(pid=>{
    const db=window.__fake.db;
    db.isabella_tasks.find(t=>t.metadata?.phasenwechsel?.schritt==='honorar').completed_at=new Date().toISOString();
    db.office_terminplan_instances.push({id:'55555555-5555-4555-8555-555555555556',project_id:pid,phase:'LPH4',is_archived:false,state:{tasks:[]},updated_at:new Date().toISOString()});
    const d=db.office_projektdokumente.find(x=>x.art==='entscheidungsliste');
    for(const z of db.office_projektdokument_zeilen.filter(z=>z.dokument_id===d.id)){
      z.daten={...z.daten,status:'entschieden',entschieden_am:'2026-11-27',entscheider:'Bauherr',entscheidung:'A',bestaetigt_am:'2026-11-28'};z.server_revision++;
    }
    window.__fake.sichern();
  },pid);
  await page.locator('[data-act="pw-neu-laden"]').click();
  await page.locator('.pw-schritt[data-schritt="terminplan"].fertig').waitFor();
  await page.locator('.pw-schritt[data-schritt="freigabe"].fertig').waitFor();
  await page.locator('.pw-schritt[data-schritt="honorar"].fertig').waitFor();
  // 7: Phasenabschluss ins Projektwissen.
  await page.locator('[data-act="pw-abschluss"]').click();
  await page.locator('.pw-schritt[data-schritt="abschluss"].fertig').waitFor();
  const ab=await page.evaluate(()=>window.__fake.rpc.filter(r=>r.name==='office_wissen_beitrag_teilen').at(-1).args);
  assert.equal(ab.p_titel,'Phasenabschluss LPH 3');
  assert.match(ab.p_inhalt,/Freigabe und Beauftragung: Freigabe der LPH 3: entschieden am 27\.11\.2026 \(«A»\), in Textform bestätigt am 28\.11\.2026\./);
  assert.match(ab.p_inhalt,/Terminplan: Terminplan der LPH 4 ist angelegt\./);
  assert.deepEqual(await stand(),['freigabe:erledigt','offene:erledigt','kosten:erledigt','honorar:erledigt','terminplan:erledigt','aufgaben:teilweise','abschluss:erledigt']);
  assert.match(await page.locator('.pd-head .meta').innerText(),/6 von 7 Schritten erledigt/);
  if(FOTOS)await page.screenshot({path:path.join(FOTOS,'phasenwechsel.png'),fullPage:true});
  // Die Karte führt zurück in den begonnenen Wechsel.
  await page.locator('.pd-back').click();
  const k2=page.locator('.pd-karte',{has:page.locator('h3',{hasText:'Phasenwechsel'})});
  await k2.locator('.pd-wann',{hasText:'Begonnen: LPH 3 → LPH 4'}).waitFor();
  await k2.locator('a',{hasText:'Weiter'}).click();
  await page.locator('h1',{hasText:'Phasenwechsel LPH 3 → LPH 4'}).waitFor();
  // Aus dem Panorama ohne Phasen: der Dialog zum Beginnen.
  await page.goto(adresse('projektdokumente.html?projekt='+pid+'&ablauf=phasenwechsel'));
  await page.locator('#pdDialog h2',{hasText:'Phasenwechsel'}).waitFor();
  assert.deepEqual(fehler,[]);
  await ctx.close();
});
