// Kalender → «Aufgaben» (Gari, 06.12.2026): das ganze Office mit einem synthetischen Supabase an einem festen
// Mittwoch. Prüft, wo die Karten liegen, die Last je Tag, das Band, Ziehen und «Tag», «Nicht mehr planen», das Häkchen
// und dass Beginn und Fälligkeit der Aufgaben bleiben. Erfundene Aufgaben, keine echten Dienste.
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
const SCREENSHOTS=process.env.AUFGABEN_FOTOS||'';

const ICH='11111111-1111-4111-8111-111111111111',KOLLEGIN='22222222-2222-4222-8222-222222222222',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const jetzt=new Date('2026-12-09T09:00:00').toISOString();
const aufgabe=(id,title,extra={})=>({id:'id-'+id,client_key:id,user_id:ICH,title,due_date:null,start_date:null,completed_at:null,archived_at:null,
  project_id:P,metadata:{},updated_at:jetzt,created_at:jetzt,...extra});
const ROWS={
  isabella_tasks:[
    aufgabe('k-do','Fensterliste prüfen',{due_date:'2026-12-10',metadata:{planning:{estimated_minutes:120}}}),
    aufgabe('k-lang','Werkplanung Fassade',{start_date:'2026-12-07',due_date:'2026-12-11',metadata:{planning:{estimated_minutes:600}}}),
    aufgabe('k-alt','Rückfrage Statik',{due_date:'2026-12-04'}),
    aufgabe('k-ohne','Materialmuster sortieren',{project_id:null}),
    aufgabe('k-rest','Protokoll schreiben',{due_date:'2026-12-18',metadata:{planning:{estimated_minutes:90}}}),
    aufgabe('k-fertig','Bemusterung vorbereiten',{due_date:'2026-12-08',completed_at:'2026-12-09T08:00:00Z'}),
    aufgabe('k-kollegin','Aufgabe einer Kollegin',{user_id:KOLLEGIN,due_date:'2026-12-10'}),
    // Vier weitere über die ganze Woche: das Band zeigt vier Bahnen, die fünfte steht hinter «＋ 1 weitere».
    ...[1,2,3,4].map(n=>aufgabe('k-m'+n,'Lange Aufgabe '+n,{start_date:'2026-12-07',due_date:'2026-12-11'})),
  ],
  isabella_events:[{id:'ev-1',client_key:'ev-1',user_id:ICH,title:'Baubesprechung',starts_at:'2026-12-10T10:00:00',ends_at:'2026-12-10T11:30:00',
    all_day:false,project_id:P,metadata:{},updated_at:jetzt}],
  office_aufgaben_arbeitstage:[{id:'w-1',task_client_key:'k-rest',tag:'2026-12-07'}],
};

async function oeffnen(viewport,extra={}){
  const ctx=await browser.newContext({viewport,deviceScaleFactor:1,...extra});
  // Ein fester Mittwoch; die Zeit läuft von dort weiter.
  await ctx.clock.install({time:new Date('2026-12-09T09:00:00')});
  const page=await ctx.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>{errors.push('dialog '+d.message());void d.dismiss()});
  await page.addInitScript(r=>{window.__fakeRows=r;window.__fakeLive=['office_aufgaben_arbeitstage']},ROWS);
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)|open-meteo/,r=>r.abort());
  await page.goto(`http://localhost:${server.address().port}/app/#section=calendar`);
  await page.waitForFunction(()=>window.ISABELLA_APP?.getState?.().tasks.some(t=>t.id==='k-do'),null,{timeout:15000});
  await page.evaluate(()=>{window.ISABELLA_APP.show('calendar');window.ISABELLA_APP.selectCalendarDate('2026-12-09');window.ISABELLA_APP.setCalendarView('aufgaben')});
  await page.locator('.aw-karte[data-aw-key="k-rest"]').waitFor({timeout:10000});
  return {ctx,page,errors};
}
const spalte=(page,tag)=>page.locator(`.aw-tag[data-aw-datum="${tag}"]`);
const karten=(page,tag)=>spalte(page,tag).locator('.aw-karte').evaluateAll(n=>n.map(x=>x.dataset.awKey));
const kopf=(page,tag)=>page.locator(`.aw-kopf[data-aw-datum="${tag}"]`);
const tagWrites=page=>page.evaluate(()=>window.__writes.filter(w=>w.table==='office_aufgaben_arbeitstage').map(w=>[w.op,w.value]));

test('Woche: Karten, Last, Band, Überfällig und Ohne Tag; Ziehen und «Tag» ändern nur den eigenen Arbeitstag',async()=>{
  const {ctx,page,errors}=await oeffnen({width:1440,height:1000});
  try{
    assert.equal(await page.locator('#calTitle').innerText(),'KW 50');
    assert.equal(await page.locator('[data-view="aufgaben"]').getAttribute('class'),'active');
    assert.equal(await page.locator('.aw-kopf').count(),5,'Montag bis Freitag, das Wochenende ist leer');
    assert.deepEqual(await karten(page,'2026-12-07'),[],'vergangen: nur Erledigtes');
    assert.deepEqual(await karten(page,'2026-12-09'),['k-rest','k-fertig']);
    assert.match(await page.locator('.aw-karte[data-aw-key="k-rest"] .aw-meta').innerText(),/^Beispielhaus · 1 h 30 · offen seit Mo 7\.12\.$/);
    assert.equal(await page.locator('.aw-karte[data-aw-key="k-fertig"].ist-erledigt').count(),1);
    assert.deepEqual(await karten(page,'2026-12-10'),['k-do']);
    assert.equal(await page.locator('.aw-karte[data-aw-key="k-kollegin"]').count(),0,'nur meine Aufgaben');
    assert.match(await kopf(page,'2026-12-09').innerText(),/Mi\s*9\.12\.\s*Heute\s*1 h 30 von 8 h/);
    assert.match(await kopf(page,'2026-12-10').innerText(),/3 h 30 von 8 h/,'Termin 1 h 30 plus Schätzung 2 h');
    assert.match(await spalte(page,'2026-12-10').locator('.aw-termin').innerText(),/10:00–11:30\s*Baubesprechung/);
    const band=page.locator('.aw-band[data-aw-key="k-lang"]');
    assert.match(await band.getAttribute('style'),/grid-column:1 \/ span 5/);
    assert.match(await band.innerText(),/Werkplanung Fassade · bis Fr 11\.12\./);
    assert.equal(await page.locator('.aw-karte[data-aw-key="k-lang"]').count(),0,'mehrtägig zählt erst in einem Tag');
    assert.equal(await page.locator('.aw-band').count(),4,'vier Bahnen');
    const mehr=page.locator('[data-aw-band-mehr]');
    assert.equal(await mehr.innerText(),'＋ 1 weitere mehrtägige Aufgabe');
    await mehr.click();
    assert.equal(await page.locator('.aw-band').count(),5);
    assert.equal(await page.locator('[data-aw-band-mehr]').innerText(),'Weniger zeigen');
    await page.locator('[data-aw-band-mehr]').click();
    assert.equal(await page.locator('.aw-band').count(),4);
    assert.match(await page.locator('.aw-liste-ueberfaellig > summary').innerText(),/Überfällig\s*1/);
    assert.match(await page.locator('.aw-liste-ueberfaellig .aw-karte[data-aw-key="k-alt"] .aw-meta').innerText(),/fällig Fr 4\.12\./);
    assert.match(await page.locator('.aw-liste-ohne > summary').innerText(),/Ohne Tag\s*1/);
    assert.equal(await page.locator('.aw-liste-ohne').getAttribute('open'),null,'«Ohne Tag» beginnt zu');
    if(SCREENSHOTS)await page.locator('#calendarContent').screenshot({path:SCREENSHOTS+'/aufgaben-woche.png'});

    // 1 · Ziehen: «Fensterliste prüfen» von Donnerstag auf Freitag.
    await page.locator('.aw-karte[data-aw-key="k-do"]').dragTo(spalte(page,'2026-12-11'));
    await page.waitForFunction(()=>window.__writes.some(w=>w.table==='office_aufgaben_arbeitstage'));
    assert.deepEqual(await tagWrites(page),[['insert',{task_client_key:'k-do',tag:'2026-12-11'}]]);
    await page.waitForFunction(()=>window.__fakeDb.office_aufgaben_arbeitstage.length===2);
    assert.deepEqual(await karten(page,'2026-12-11'),['k-do']);
    assert.deepEqual(await karten(page,'2026-12-10'),[]);
    assert.match(await page.locator('.aw-karte[data-aw-key="k-do"] .aw-meta').innerText(),/2 h · fällig Do 10\.12\./);
    assert.match(await kopf(page,'2026-12-10').innerText(),/1 h 30 von 8 h/);

    // 2 · «Tag»: «Materialmuster sortieren» aus «Ohne Tag» auf Donnerstag (der Weg ohne Maus).
    await page.locator('.aw-liste-ohne > summary').click();
    await page.locator('.aw-liste-ohne [data-aw-menu="k-ohne"]').click();
    const menue=page.locator('#awMenue');
    assert.deepEqual(await menue.locator('[data-aw-nach]').allInnerTexts(),['Heute · Mi 9.12.','Do 10.12.','Fr 11.12.','Nächste Woche · Mo 14.12.']);
    await menue.locator('[data-aw-nach="2026-12-10"]').click();
    await page.waitForFunction(()=>window.__fakeDb.office_aufgaben_arbeitstage.length===3);
    assert.deepEqual(await karten(page,'2026-12-10'),['k-ohne']);
    assert.match(await page.locator('.aw-liste-ohne > summary').innerText(),/Ohne Tag\s*0/);
    assert.match(await page.locator('.aw-karte[data-aw-key="k-ohne"] .aw-meta').innerText(),/^Persönlich$/);
    assert.match(await kopf(page,'2026-12-10').innerText(),/1 h 30 von 8 h · 1 ohne Schätzung/);

    // 3 · Aus dem Band in einen Tag: «＋ Tag» → heute; der Tag ist damit über 8 Stunden.
    await page.locator('.aw-band[data-aw-key="k-lang"] [data-aw-menu]').click();
    await page.locator('#awMenue [data-aw-nach="2026-12-09"]').click();
    await page.waitForFunction(()=>window.__fakeDb.office_aufgaben_arbeitstage.length===4);
    assert.deepEqual(await karten(page,'2026-12-09'),['k-rest','k-lang','k-fertig']);
    assert.match(await kopf(page,'2026-12-09').innerText(),/11 h 30 von 8 h/);
    assert.match(await kopf(page,'2026-12-09').getAttribute('class'),/ist-voll/);
    assert.equal(await page.locator('.aw-band[data-aw-key="k-lang"]').count(),1,'das Band bleibt');

    // 4 · «Nicht mehr planen» für die liegen gebliebene Aufgabe: ihr Tag fällt weg, sie steht wieder an ihrer Fälligkeit.
    await page.locator('.aw-karte[data-aw-key="k-rest"]').hover();
    await page.locator('.aw-karte[data-aw-key="k-rest"] [data-aw-menu]').click();
    await page.locator('#awMenue [data-aw-nach="none"]').click();
    await page.waitForFunction(()=>!window.__fakeDb.office_aufgaben_arbeitstage.some(r=>r.id==='w-1'));
    assert.equal(await page.locator('.aw-karte[data-aw-key="k-rest"]').count(),0,'fällig am 18.12., also nächste Woche');
    assert.deepEqual((await tagWrites(page)).map(w=>w[0]),['insert','insert','insert','delete']);

    // 5 · Häkchen: erledigt heute, steht heute (abgehakt).
    await page.locator('.aw-karte[data-aw-key="k-do"] [data-task-toggle]').click();
    await page.locator('.aw-karte.ist-erledigt[data-aw-key="k-do"]').waitFor();
    assert.ok((await karten(page,'2026-12-09')).includes('k-do'));
    // Beginn und Fälligkeit der Aufgaben sind unverändert, auch in allem, was zum Server ging.
    const st=await page.evaluate(()=>Object.fromEntries(window.ISABELLA_APP.getState().tasks.map(t=>[t.id,[t.startDate,t.date]])));
    assert.deepEqual([st['k-do'],st['k-lang'],st['k-ohne'],st['k-rest']],[[null,'2026-12-10'],['2026-12-07','2026-12-11'],[null,null],[null,'2026-12-18']]);
    // Was nicht mitgeschickt wird, bleibt in der Datenbank unberührt; geprüft wird, was mitgeht.
    const gesendet=await page.evaluate(()=>window.__writes.filter(w=>w.table==='isabella_tasks').flatMap(w=>Array.isArray(w.value)?w.value:[w.value]).filter(Boolean));
    for(const r of gesendet){
      const vorher=ROWS.isabella_tasks.find(t=>t.client_key===r.client_key);
      if(!vorher)continue;
      for(const feld of ['start_date','due_date'])if(feld in r)assert.equal(r[feld],vorher[feld],r.client_key+' '+feld);
    }

    // 6 · Vergangene Woche: nur ansehen.
    await page.locator('#prevButton').click();
    assert.equal(await page.locator('#calTitle').innerText(),'KW 49');
    assert.equal(await page.locator('.aw-seiten').count(),0);
    assert.equal(await page.locator('[data-aw-drop]').count(),0);
    assert.equal(await page.locator('[data-aw-menu], [data-aw-card][draggable="true"]').count(),0,'nur ansehen');
    assert.match(await page.locator('.aw-fuss').innerText(),/Vergangene Woche/);
    assert.deepEqual(errors,[]);
  }finally{await ctx.close()}
});

test('Telefon: ein Tag je Bildschirmbreite, heute im Bild, «Tag» ohne Ziehen',async()=>{
  const {ctx,page,errors}=await oeffnen({width:390,height:844},{isMobile:true,hasTouch:true});
  try{
    const scroller=page.locator('.aw-scroller');
    const lage=await scroller.evaluate(s=>{const h=s.querySelector('.aw-kopf.ist-heute');return {left:s.scrollLeft,vorn:h.getBoundingClientRect().left-s.getBoundingClientRect().left,
      breit:s.scrollWidth>s.clientWidth,spalte:h.getBoundingClientRect().width}});
    assert.ok(lage.breit,'waagrecht wischen');
    assert.ok(lage.left>0&&lage.vorn>=0&&lage.vorn<=16,'heute steht vorn: '+JSON.stringify(lage));
    assert.ok(lage.spalte>=280&&lage.spalte<=320,'eine Spalte etwa vier Fünftel der Breite');
    assert.equal(await page.locator('.aw-karte[data-aw-key="k-rest"] [data-aw-menu]').evaluate(b=>getComputedStyle(b).opacity),'1','ohne Maus immer sichtbar');
    if(SCREENSHOTS)await page.screenshot({path:SCREENSHOTS+'/aufgaben-telefon.png'});
    await page.locator('.aw-karte[data-aw-key="k-rest"] [data-aw-menu]').tap();
    const menue=page.locator('#awMenue');
    await menue.waitFor();
    const box=await menue.boundingBox();
    assert.ok(box.x>=8&&box.x+box.width<=390-8,'Menü im Bild');
    if(SCREENSHOTS)await page.screenshot({path:SCREENSHOTS+'/aufgaben-telefon-menue.png'});
    await menue.locator('[data-aw-nach="2026-12-11"]').tap();
    await page.waitForFunction(()=>window.__writes.filter(w=>w.table==='office_aufgaben_arbeitstage').length===2);
    assert.deepEqual(await tagWrites(page),[['delete',null],['insert',{task_client_key:'k-rest',tag:'2026-12-11'}]]);
    assert.deepEqual(await page.evaluate(()=>window.__fakeDb.office_aufgaben_arbeitstage.map(r=>[r.task_client_key,r.tag])),[['k-rest','2026-12-11']]);
    assert.deepEqual(errors,[]);
  }finally{await ctx.close()}
});
