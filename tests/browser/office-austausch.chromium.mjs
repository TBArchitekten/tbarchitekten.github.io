// Chromium: Austausch (22.12.2026), der ganze Weg mit erfundenen Plänen: hineinziehen, Zweifel klären, ausgeben, verschicken; die
// zweite Ausgabe vergleicht mit der ersten; das Team bereitet vor und legt vor; Projekte ohne Liste bekommen ihre Ausgaben aus dem
// Terminplan. Supabase ist nachgebaut, die Pläne zeichnet tests/fixtures/plan-pdf.cjs. Keine Produktion. FOTOS=<Ordner> für Bilder.
import test from 'node:test';import assert from 'node:assert/strict';import {chromium} from 'playwright';import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url)),require=createRequire(import.meta.url),{plan,RAEUME}=require('../fixtures/plan-pdf.cjs'),V=require('../../projektdokumente-vorlagen.js'),vorlagen=V.VORLAGEN||V;
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{const file=path.join(root,decodeURIComponent(req.url.split('?')[0]));if(!file.startsWith(root)){res.writeHead(403);res.end();return}fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)})}).listen(0);
const browser=await chromium.launch({headless:true});test.after(async()=>{await browser.close();server.close()});
const FOTOS=process.env.FOTOS,ICH='11111111-1111-4111-8111-111111111111',CHEF='22222222-2222-4222-8222-222222222222',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',lies=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8')),MUSTER=lies('supabase/seed/terminplan-templates.json'),muster=ph=>MUSTER.find(t=>t.phase===ph).state;
const aus=(()=>{let r=null;(function w(o){if(Array.isArray(o))o.forEach(w);else if(o&&typeof o==='object'){if(o.id==='L3.A2.AUS')r=o;Object.values(o).forEach(w)}})(lies('app/data/muster-planner-lph3-v0.3.json'));return r})();
const Z=(d,i,daten)=>({id:'z-'+d+'-'+i,dokument_id:d,nr:i+1,daten}),TERMIN=['t012','t008','t013','t059','t026','','t039','t050'];
const LPH3={office_members:[{user_id:ICH,display_name:'Erika Beispiel',role:'admin',is_active:true}],office_projects:[{id:P,number:'2701',name:'Haus am Hang',status:'aktiv',projektleiter_id:ICH}],office_project_members:[{project_id:P,user_id:ICH}],
  office_projekt_angaben:[{project_id:P,schluessel:'auftraggeber',wert:{name:'Familie Beispiel',art:'privat'}},{project_id:P,schluessel:'fachplaner',wert:{TWP:'beauftragt',HLS:'angefragt'}}],
  office_projektdokumente:[{id:'d-aus',project_id:P,art:'ausgaben',meta:{}},{id:'d-plan',project_id:P,art:'planliste',meta:{}},{id:'d-ent',project_id:P,art:'entscheidungsliste',meta:{}}],
  office_projektdokument_zeilen:[...vorlagen.ausgaben.map((d,i)=>Z('d-aus',i,{...d,termin:TERMIN[i]})),...vorlagen.planliste.map((d,i)=>Z('d-plan',i,d)),Z('d-ent',0,{thema:'Fassade',frage:'Holz oder Putz?',status:'vorbereitet'})],
  office_terminplan_instances:[{id:'tp',project_id:P,phase:'LPH3',is_archived:false,updated_at:'2026-12-22T09:00:00Z',state:muster('LPH3')}],
  isabella_tasks:[{id:'karte',project_id:P,title:aus.title,archived_at:null,completed_at:null,checklist:aus.checks.map((t,i)=>({id:aus.checkCodes[i],text:t,done:false})),metadata:{office_planner:{task_code:'L3.A2.AUS'}}}],
  office_pages_seiten:[{project_id:P,titel:'Haus am Hang',bereiche:{}}],office_projekt_fragen:[],office_ausgaben:[],minds_work_files:[{id:'f-obj',project_id:P,name:'2701 Objektbeschreibung LPH 3.pdf',created_at:'2027-01-28T10:00:00Z',storage_path:'x/objektbeschreibung.pdf',metadata:{}}],minds_work_folders:[{id:'o3',project_id:P,parent_id:null,name:'03 Pläne'}]};
const paket=n=>{const x=require.resolve(n);return x.slice(0,x.lastIndexOf('/node_modules/'+n+'/')+('/node_modules/'+n+'/').length)};
async function seite({db=LPH3,viewport={width:1440,height:1000},frage='',zeit='2027-02-01T09:00:00+01:00',fehlerErwartet=/^$/}={}){
  const ctx=await browser.newContext({viewport,acceptDownloads:true}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));page.on('console',m=>m.type()==='error'&&!fehlerErwartet.test(m.text())&&fehler.push(m.text()));
  await page.clock.setFixedTime(new Date(zeit));
  await page.route(/cdn\.jsdelivr\.net/,r=>{const u=new URL(r.request().url()).pathname,js=b=>r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:b});if(u.includes('@supabase'))return js(fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8'));const m=/\/npm\/pdfjs-dist@[\d.]+\/(.*)$/.exec(u);if(m&&fs.existsSync(path.join(paket('pdfjs-dist'),m[1])))return js(fs.readFileSync(path.join(paket('pdfjs-dist'),m[1])));return m?r.fulfill({status:404}):r.abort()});
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  // Das Ausgeben in der Datenbank ist in tests/local/office-austausch.local.mjs gegen das echte Schema geprüft; hier sein Ergebnis.
  await page.addInitScript(db=>{window.__db0=db;window.__blobs={'x/objektbeschreibung.pdf':new Blob(['%PDF-1.4'])};window.__fakeRpc={office_ausgabe_ausgeben:async a=>{const x=window.__db.office_ausgaben.find(q=>q.id===a.p_ausgabe);if(window.__scheitert)return {data:null,error:{message:window.__scheitert}};
    // Abriss: 'weg' kommt nicht an, 'stumm' kommt an, aber die Antwort geht verloren
    const riss={data:null,error:{message:'Keine Verbindung: bitte noch einmal versuchen',code:''},status:0},wie=(window.__abriss||[]).shift();if(wie==='weg')return riss;if(x.status==='ausgegeben')return {data:null,error:{message:'Diese Ausgabe ist schon ausgegeben.'}};
    if(a.p.fest)Object.assign(x,JSON.parse(JSON.stringify(a.p.fest)));
    Object.assign(x,{status:'ausgegeben',datum:a.p.datum,ausgegeben_am:a.p.datum+'T10:00:00Z',nachweis:{liste_nr:2,planliste_geaendert:a.p.planliste.length,pages:a.p.pages?'gezeigt':'nicht gewünscht',termin:a.p.termin?'abgeschlossen':undefined,punkte:a.p.punkte.length}});x.inhalt.plaene.forEach((p,i)=>{p.zeile=a.p.planliste[i].zeile||p.zeile});return wie==='stumm'?riss:{data:x.nachweis,error:null}}}},db);
  await page.goto('http://localhost:'+server.address().port+'/austausch.html?projekt='+P+frage);await page.locator('#aw h1,#aw .pb-banner').first().waitFor();
  const t={ctx,page,fehler,db:n=>page.evaluate(n=>window.__db[n]||[],n),foto:(n,o={})=>FOTOS?page.screenshot({path:path.join(FOTOS,n+'.png'),fullPage:true,...o}):null,
    // Alles gelesen, verglichen und gespeichert
    ruhe:n=>page.waitForFunction(n=>!document.querySelector('.aw-lauf')&&document.querySelectorAll('.aw-plan').length===n&&![...document.querySelectorAll('[data-aenderung]')].some(t=>/verglichen/.test(t.placeholder)||!t.placeholder)&&!window.TBA_OFFICE_TOOL.pending(),n,{timeout:60000,polling:100}),
    gib:l=>page.setInputFiles('[data-dateien]',l),text:s=>page.locator(s).innerText(),zeile:n=>page.locator('.aw-zeile',{hasText:n}).locator('[data-vor]'),zeileText:n=>page.locator('.aw-zeile',{hasText:n}).first().innerText(),plan:n=>page.locator('.aw-plan',{hasText:n}),ja:()=>page.click('.aw-frage [data-ja]')};
  return t;
}
const dat=(name,o)=>({name,mimeType:'application/pdf',buffer:plan(o)}),K=(art,g,n,titel,o={})=>({nummer:['2701','3',art,g,n],titel,...o}),WAND=[[300,900,1500,900,4],[300,900,900,500,4],[900,500,1500,900,4]];
const ERSTE=[dat('2701-3-GR-EG-01_VA01.pdf',{raeume:RAEUME}),dat('2701-3-GR-1OG-01_VA01.pdf',{raeume:RAEUME.slice(0,3),kopf:K('GR','1OG','01','Grundriss Obergeschoss')}),dat('2701-3-SC-AA-01.pdf',{striche:WAND,kopf:K('SC','AA','01','Schnitt A-A',{index:''})}),dat('2701-3-AN-N-01_VA02.pdf',{striche:WAND.slice(0,1),kopf:K('AN','N','01','Ansicht Nord',{zusatz:'Flur-Nr. XXX'})}),{name:'2701-3-GR-EG-01_VA01.dwg',mimeType:'application/octet-stream',buffer:Buffer.from('AC1032')},dat('Flächenaufstellung.pdf',{breite:595,hoehe:842,scan:true})];

test('Ausgabe: Pläne hinein, zwei Zweifel klären, ausgeben; alles steht in den Registern, und die Nachricht ist fertig',async()=>{
  const t=await seite(),{page}=t;assert.match(await t.text('.aw-liste'),/26\.01\.[\s\S]*vor 6 Tagen[\s\S]*Arbeitsstand 01/);await t.foto('austausch-1-uebersicht');
  await t.zeile('Arbeitsstand 01').click();await page.locator('[data-wurf]').waitFor();assert.equal(await page.inputValue('[data-titel]'),'Arbeitsstand 01');assert.match(page.url(),/ausgabe=/,'die Adresse führt hierher zurück');
  assert.deepEqual(await page.locator('[data-wer][aria-pressed=true]').allInnerTexts(),['Familie Beispiel'],'der Empfänger steht schon da');
  await t.gib(ERSTE);await t.ruhe(4);await t.foto('austausch-2-gelesen');
  const pl=await page.locator('.aw-plan').allInnerTexts();assert.match(pl[0],/Grundriss Erdgeschoss\s+2701-3-GR-EG-01 · 1:100 · A1 · 01\.02\.2027 · DWG\s+VA01/,'die DWG liegt bei ihrem Plan');assert.match(pl[1],/Grundriss 1\. Obergeschoss/,'der Titel der Planliste gilt');
  const zweifel=await t.text('.aw-ansehen');assert.match(zweifel,/Bei «Schnitt A-A» steht kein Index/);assert.match(zweifel,/«Ansicht Nord»: Im Plankopf steht VA01, im Dateinamen VA02\./);assert.match(zweifel,/steht noch «Flur-Nr\. XXX»/);
  // Beide Zweifel mit einem Griff
  await page.fill('.aw-index input','VA01');await page.locator('.aw-index input').press('Tab');await page.click('[data-setze="index:VA01"]');await page.waitForFunction(()=>!/Dateinamen|kein Index/.test(document.querySelector('.aw-ansehen').innerText));
  assert.deepEqual(await page.locator('.aw-ix b').allInnerTexts(),['VA01','VA01','VA01','VA01']);
  for(const x of ['Lageplan','Dachaufsicht'])await page.locator('[data-folgt]',{hasText:x}).click();await page.click('[data-desktop]');await page.click('[data-liste="entscheidungsliste"]');await page.locator('.aw-unterlagen',{hasText:'Entscheidungsliste'}).waitFor();
  const text=await page.inputValue('[data-text]');assert.match(text,/^Guten Tag Familie Beispiel,\n\nhier ist der Arbeitsstand 01 für «Haus am Hang»: 4 Pläne als PDF und DWG, die Planliste, die Flächenaufstellung, /);assert.doesNotMatch(text,/Lageplan|Dachaufsicht/);assert.match(text,/\n\nEs folgen noch 6 Pläne\.\n/,'mehr als fünf zählt die Nachricht nur');assert.doesNotMatch(text,/weitere/);
  await page.fill('[data-text]',text+'\nPS: Bis Freitag im Büro.');await page.click('[data-ausgeben]');await page.locator('.aw-frage').waitFor();assert.match(await t.text('.aw-frage'),/Ausgeben an Familie Beispiel\?[\s\S]*4 Pläne mit Planliste und 3 Unterlagen, Datum 01\.02\.2027\. In Pages sieht das die Bauherrschaft sofort\./);await t.foto('austausch-3-frage',{fullPage:false});await t.ja();await page.locator('[data-mail]').waitFor();
  const p=(await page.evaluate(()=>window.__rpc.find(r=>r[0]==='office_ausgabe_ausgeben')[1])).p,[a]=await t.db('office_ausgaben');
  assert.equal(p.datum,'2027-02-01');assert.deepEqual(p.termin,{plan:'tp',vorgang:'t008'});assert.deepEqual(p.planliste.map(z=>[!!z.zeile,z.daten.index]),Array(4).fill([true,'VA01']));assert.equal(p.pages.fuer_bauherr,true);assert.equal(p.pages.plaene.length,4);assert.ok(p.pages.plaene.every(x=>x.datei_id&&x.vorschau_pfad));assert.ok(p.punkte.find(x=>x.id==='L3.A2.AUS-09').done);
  assert.equal(a.inhalt.unterlagen[0].titel,'Planliste');assert.ok(!('kopf' in a.inhalt.plaene[0])&&!('vergleich' in a.inhalt.plaene[0]),'gespeichert wird das Ergebnis, nicht das Lesen');assert.match(a.nachricht.text,/PS: Bis Freitag im Büro\./);
  const ordner=await t.db('minds_work_folders');assert.deepEqual(ordner.map(o=>o.name),['03 Pläne','Ausgaben','2027-02-01 Arbeitsstand 01']);const dateien=await t.db('minds_work_files');assert.ok(dateien.some(f=>f.name==='Planliste 2701 2027-02-01.pdf'));assert.ok(dateien.filter(f=>f.id!=='f-obj').every(f=>f.metadata.ausgabe===a.id));
  assert.match(await t.text('#aw'),/Ausgaben Nr 2[\s\S]*Pages: neuer Planstand[\s\S]*Terminplan: Vorgang abgeschlossen[\s\S]*Prüfpunkte belegt/);await t.foto('austausch-4-beleg');
  const [zip]=await Promise.all([page.waitForEvent('download'),page.click('[data-paket]')]);assert.equal(zip.suggestedFilename(),'2701-2027-02-01-Arbeitsstand-01.zip');const b=fs.readFileSync(await zip.path()).toString('latin1');
  for(const n of ['2701-3-GR-EG-01_VA01.pdf','Austausch/2701-3-GR-EG-01_VA01.dwg','Planliste 2701 2027-02-01.pdf','Unterlagen/Entscheidungsliste'])assert.ok(b.includes(Buffer.from(n).toString('latin1')),n);
  assert.deepEqual(t.fehler,[]);await t.ctx.close();
});

test('Zweite Ausgabe: jeder Plan mit der vorigen Fassung verglichen, der Vermerk steht da, die Bauherrschaft liest nur, was neu ist',async()=>{
  const t=await seite(),{page}=t;await t.zeile('Arbeitsstand 01').click();await page.locator('[data-wurf]').waitFor();await t.gib([ERSTE[0],ERSTE[1],dat('2701-3-SC-AA-01_VA01.pdf',{striche:WAND,kopf:K('SC','AA','01','Schnitt A-A')})]);await t.ruhe(3);await page.click('[data-wer="Tragwerk"]');await page.click('[data-ausgeben]');await t.ja();await page.locator('[data-mail]').waitFor();
  await page.clock.setFixedTime(new Date('2027-03-10T09:00:00+01:00'));await page.click('[data-uebersicht]');await page.locator('[data-neu]').waitFor();assert.match(await t.text('#aw'),/Ausgegeben[\s\S]*01\.02\.2027[\s\S]*3 Pläne/);
  await t.zeile('Vorabzug 02').click();await page.locator('[data-wurf]').waitFor();
  const R2=RAEUME.map(r=>r.name==='Küche'?{...r,m2:15.1,b:350}:r.name==='Bad'?{...r,x:1210,b:230,m2:6.4}:r),D={datum:'10.03.2027'};
  await t.gib([dat('2701-3-GR-EG-01_VA02.pdf',{raeume:R2,kopf:{index:'VA02',...D}}),dat('2701-3-GR-1OG-01_VA01.pdf',{raeume:[...RAEUME.slice(0,2),{name:'Bibliothek',m2:9.8,x:860,y:560,b:320,h:160}],kopf:K('GR','1OG','01','Grundriss Obergeschoss',D)}),dat('2701-3-SC-AA-01_VA02.pdf',{striche:WAND,kopf:K('SC','AA','01','Schnitt A-A',{index:'VA02',...D})})]);await t.ruhe(3);await page.waitForFunction(()=>[...document.querySelectorAll('[data-aenderung]')].filter(x=>x.value).length>=2,null,{timeout:60000});await t.foto('austausch-5-zweite');
  assert.equal(await page.locator('.aw-plan',{hasText:'Erdgeschoss'}).locator('textarea').inputValue(),'Küche 15,1 statt 14,2 m² und Bad 6,4 statt 7,1 m²');const z=await t.text('.aw-ansehen');
  assert.match(z,/«Grundriss 1\. Obergeschoss» hat sich seit dem 01\.02\.2027 geändert, trägt aber weiter den Index VA01\./);assert.match(z,/«Schnitt A-A» hat den neuen Index VA02; eine Änderung in der Zeichnung ist nicht zu finden\./);
  const text=await page.inputValue('[data-text]');assert.match(text,/Neu gegenüber dem 01\.02\.2027:\n– Grundriss Erdgeschoss \(VA02\): Küche 15,1 statt 14,2 m² und Bad 6,4 statt 7,1 m²\n– Grundriss 1\. Obergeschoss \(VA01\): Flur heißt jetzt Bibliothek/);
  // Ein eigener Vermerk geht in die Nachricht; die Große Ansicht legt beide Fassungen übereinander.
  await page.locator('.aw-plan',{hasText:'Schnitt A-A'}).locator('textarea').fill('Dachüberstand ergänzt');await page.waitForFunction(()=>/Schnitt A-A \(VA02\): Dachüberstand ergänzt/.test(document.querySelector('[data-text]').value));
  await page.locator('.aw-plan',{hasText:'Erdgeschoss'}).locator('[data-blick]').click();await page.waitForFunction(()=>document.querySelector('.aw-flaeche canvas')&&document.querySelector('[data-b=beide][aria-pressed=true]'),null,{timeout:30000});
  await page.waitForFunction(()=>{const c=document.querySelector('.aw-flaeche canvas');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let r=0,b=0;for(let i=0;i<d.length;i+=4){if(d[i]>180&&d[i+1]<90)r++;if(d[i]<60&&d[i+2]>180)b++}return r>50&&b>50},null,{timeout:30000,polling:300});await t.foto('austausch-6-uebereinander',{fullPage:false});await page.click('[data-zu]');
  await page.click('[data-ausgeben]');await t.ja();await page.locator('[data-mail]').waitFor();await page.click('[data-uebersicht]');await page.locator('[data-neu]').waitFor();
  assert.match(await t.text('#aw'),/Wer hat welchen Stand[\s\S]*Tragwerk[\s\S]*2 Pläne überholt[\s\S]*Grundriss Erdgeschoss \(VA01 statt VA02\)[\s\S]*Familie Beispiel[\s\S]*3 Pläne, alle aktuell/);
  // Nachliefern: eigene Ausgabe, dieselben Empfänger
  await page.locator('button.aw-zeile',{hasText:'Vorabzug 02'}).click();await page.click('[data-nachliefern]');await page.locator('[data-wurf]').waitFor();assert.equal(await page.inputValue('[data-titel]'),'Nachlieferung zu Vorabzug 02');assert.equal(await page.locator('[data-fehlt]').innerText(),'','bei einer Nachlieferung fehlt nichts');
  assert.deepEqual(t.fehler,[]);await t.ctx.close();
});

test('Team: vorbereiten und vorlegen, ausgeben nicht; aus dem Terminplan auch ohne Liste; ersetzen, verwerfen, anderes ausgeben',async()=>{
  const db={...LPH3,office_members:[{user_id:ICH,display_name:'Erika Beispiel',role:'mitarbeiter',is_active:true}],office_projects:[{...LPH3.office_projects[0],projektleiter_id:CHEF}],office_projektdokumente:[],office_projektdokument_zeilen:[],isabella_tasks:[],office_pages_seiten:[],office_terminplan_instances:[{...LPH3.office_terminplan_instances[0],phase:'LPH5',state:muster('LPH5')}],minds_work_files:[],minds_work_folders:[]};
  const t=await seite({db}),{page}=t;assert.equal(await page.locator('[data-vor]').count(),4);await t.zeile('Arbeitsstand 01').click();await page.locator('[data-wurf]').waitFor();
  const [z]=await t.db('office_projektdokument_zeilen');assert.deepEqual([z.daten.termin,z.daten.anlass,z.daten.datum],['m10','Arbeitsstand 01 an Fachplaner übergeben',''],'die Liste «Ausgaben» entsteht mit der Zeile');assert.deepEqual(await page.locator('[data-wer][aria-pressed=true]').allInnerTexts(),['Tragwerk']);
  const eg=o=>dat('2701-5-GR-EG-01_a.pdf',{raeume:RAEUME,...o,kopf:{nummer:['2701','5','GR','EG','01'],index:'a',status:''}});await t.gib([eg()]);await t.ruhe(1);assert.match(await page.inputValue('[data-text]'),/als Grundlage für Ihre Arbeit[\s\S]*Rückfragen bitte bis zum \d\d\.\d\d\.2027\. Ihren Beitrag zu diesem Stand brauchen wir bis zum /);
  assert.equal(await page.locator('[data-ausgeben]').count(),0);assert.equal(await t.text('[data-vorlegen]'),'Der Projektleitung vorlegen');await page.click('[data-vorlegen]');await page.waitForFunction(()=>window.__db.office_projekt_fragen.some(f=>f.status==='offen'));const [f]=await t.db('office_projekt_fragen'),[a]=await t.db('office_ausgaben');
  assert.deepEqual([f.schluessel,f.gewicht>=85,f.bezug.ausgabe,a.status],['ausgabe:'+a.id,true,a.id,'vorgelegt']);await t.foto('austausch-7-vorgelegt');
  // Derselbe Plan noch einmal: Er ersetzt den alten; vorgelegt ist die Ausgabe danach nicht mehr.
  await t.gib([eg({raeume:RAEUME.slice(0,4)})]);await page.waitForFunction(()=>window.__db.office_ausgaben[0].status==='entwurf');await t.ruhe(1);assert.equal((await t.db('minds_work_files')).length,1);await page.waitForFunction(()=>window.__db.office_projekt_fragen[0].status==='erledigt');
  await page.click('[data-verwerfen]');assert.match(await t.text('.aw-frage'),/Eine Datei wird aus dem Desktop genommen|1 Datei wird aus dem Desktop genommen/);await t.ja();await page.locator('[data-neu]').waitFor();assert.deepEqual([(await t.db('office_ausgaben')).length,(await t.db('minds_work_files')).length,(await t.db('minds_work_folders')).map(o=>o.name)],[0,0,['Ausgaben']]);
  await page.click('[data-neu]');await page.locator('[data-wurf]').waitFor();await page.fill('[data-titel]','Unterlagen für das Bauamt');await page.fill('[data-person] [name=name]','Bauamt');await page.selectOption('[data-person] [name=rolle]','behoerde');await page.click('[data-person] button');await t.gib([ERSTE[5]]);await page.locator('.aw-unterlagen',{hasText:'Flächenaufstellung'}).waitFor();
  assert.match(await page.inputValue('[data-text]'),/hier sind die Unterlagen für das Bauamt zu «Haus am Hang»: die Flächenaufstellung, Stand 01\.02\.2027\./);assert.deepEqual(t.fehler,[]);await t.ctx.close();
});

test('Aus «Braucht Sie» und den Listen öffnet sie bei der gemeinten Ausgabe; scheitert das Ausgeben, bleibt der Entwurf; am Telefon läuft nichts über',async()=>{
  const v=await seite({frage:'&vorgang=t013'});await v.page.locator('[data-wurf]').waitFor();assert.equal(await v.page.inputValue('[data-titel]'),'Vorabzug 02');await v.ctx.close();
  const t=await seite({frage:'&zeile=z-d-aus-1',viewport:{width:390,height:800},fehlerErwartet:/Ausgeben/}),{page}=t;await page.locator('[data-wurf]').waitFor();await t.gib(ERSTE.slice(0,3));await t.ruhe(3);await t.foto('austausch-8-telefon');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.evaluate(()=>{window.__scheitert='Eine Zeile der Planliste gibt es nicht mehr. Bitte die Seite neu laden.'});
  const karten=()=>page.locator('.aw-plan').evaluateAll(l=>l.map(x=>[...x.querySelectorAll('.aw-plantext b,.aw-plantext span,.aw-ix b')].map(e=>e.textContent).join(' · '))),vorher=await karten();assert.match(vorher[0],/2701-3-GR-EG-01.*VA01/);
  await page.click('[data-ausgeben]');await t.ja();await page.waitForFunction(()=>/Nicht ausgegeben: Eine Zeile der Planliste/.test(document.querySelector('[data-melde]').textContent));assert.equal((await t.db('office_ausgaben'))[0].status,'entwurf');assert.equal(await page.locator('[data-ausgeben]').isEnabled(),true);
  // Der Entwurf ist wieder, wie er war: Titel, Nummer und Index stehen da, die Planliste liegt nicht herum; beim zweiten Mal geht alles.
  const listen=async()=>[(await t.db('office_ausgaben'))[0].inhalt.unterlagen.filter(u=>u.planliste).length,(await t.db('minds_work_files')).filter(f=>/^Planliste /.test(f.name)).length];assert.deepEqual(await karten(),vorher);assert.deepEqual(await listen(),[0,0]);
  await page.evaluate(()=>{window.__scheitert=''});await page.click('[data-ausgeben]');await t.ja();await page.locator('[data-mail]').waitFor();assert.deepEqual(await listen(),[1,1]);assert.deepEqual(t.fehler,[]);await t.ctx.close();
});

test('Reißt die Verbindung ab, fehlt nichts und nichts geht zweimal hinaus: Was nicht ankam, steht da, und ausgegeben wird genau einmal',async()=>{
  const t=await seite({frage:'&zeile=z-d-aus-1',fehlerErwartet:/Ausgeben|VA01|status of 5|Failed to load/}),{page}=t,rufe=()=>page.evaluate(()=>window.__rpc.filter(r=>r[0]==='office_ausgabe_ausgeben').length);await page.locator('[data-wurf]').waitFor();
  await page.evaluate(()=>{window.__ohneNetz=/1OG/});await t.gib(ERSTE.slice(0,2));await page.locator('[data-nochmal]').waitFor();await t.ruhe(1);assert.match(await t.text('[data-lauf]'),/Nicht aufgenommen[\s\S]*«2701-3-GR-1OG-01_VA01\.pdf»: Keine Verbindung, bitte noch einmal versuchen\.[\s\S]*Noch einmal[\s\S]*Ohne diese Datei/);
  await page.click('[data-ausgeben]');await page.locator('.aw-frage').waitFor();assert.match(await t.text('.aw-frage'),/«2701-3-GR-1OG-01_VA01\.pdf» ist nicht dabei\./,'wer ausgibt, erfährt es noch einmal');await page.click('.aw-frage [data-nein]');await page.waitForFunction(()=>{const k=document.querySelector('[data-ausgeben]');return k.textContent==='Ausgeben'&&!k.disabled});
  await page.evaluate(()=>{window.__ohneNetz=null});await page.click('[data-nochmal]');await t.ruhe(2);assert.equal(await page.locator('[data-nochmal]').count(),0);
  // Dieselbe Austauschdatei noch einmal ersetzt die alte, auch im Desktop.
  for(let i=0;i<2;i++){await t.gib([ERSTE[4]]);await page.waitForFunction(()=>!document.querySelector('.aw-lauf')&&!window.TBA_OFFICE_TOOL.pending())}await page.waitForFunction(()=>window.__db.minds_work_files.filter(f=>/\.dwg$/.test(f.name)).length===1);
  assert.match((await page.locator('.aw-plantext b').allInnerTexts()).join('|'),/^Grundriss Erdgeschoss\|Grundriss 1\. Obergeschoss$/,'in der Reihenfolge der Planliste');
  // Ganz ohne Netz: Das Office behauptet nichts, und der Entwurf in der Datenbank ist noch der Entwurf, mit den gelesenen Planköpfen.
  await page.evaluate(()=>{window.__abriss=['weg','weg','weg']});await page.click('[data-ausgeben]');await t.ja();await page.waitForFunction(()=>/Ob die Ausgabe schon eingetragen ist, zeigt die Seite/.test(document.querySelector('[data-melde]').textContent),null,{timeout:20000});
  const [a]=await t.db('office_ausgaben');assert.equal(a.status,'entwurf');assert.ok(a.inhalt.plaene.every(p=>p.kopf?.nummer));assert.equal(a.inhalt.unterlagen.length,0);assert.equal(await rufe(),3);
  // Nach dem Öffnen: Der erste Ruf kommt nicht an, der zweite schon, nur seine Antwort nicht. Ausgegeben ist einmal, mit einer Planliste.
  await page.click('[data-uebersicht]');await t.zeile('Arbeitsstand 01').click();await page.locator('[data-ausgeben]').waitFor();await page.evaluate(()=>{window.__abriss=['weg','stumm']});await page.click('[data-ausgeben]');await t.ja();await page.locator('[data-mail]').waitFor({timeout:20000});
  assert.equal(await rufe(),5);const [b]=await t.db('office_ausgaben');assert.equal(b.status,'ausgegeben');assert.deepEqual(b.inhalt.plaene.map(p=>p.nummer+' '+p.index),['2701-3-GR-EG-01 VA01','2701-3-GR-1OG-01 VA01']);await page.waitForFunction(()=>window.__db.minds_work_files.filter(f=>/^Planliste /.test(f.name)).length===1);
  await t.foto('austausch-9-abriss');assert.deepEqual(t.fehler,[]);await t.ctx.close();
});

test('Weitergehen, während Pläne gelesen werden: Sie stehen danach im Entwurf, auch wenn man gleich zurückkommt; verworfen bleibt nichts liegen',async()=>{
  const t=await seite({frage:'&zeile=z-d-aus-1'}),{page}=t;await page.locator('[data-wurf]').waitFor();const id=new URL(page.url()).searchParams.get('ausgabe'),im=async()=>(await t.db('office_ausgaben')).find(a=>a.id===id)?.inhalt.plaene.map(p=>p.name).sort();
  await page.evaluate(()=>{window.__langsam=500});await t.gib(ERSTE.slice(0,3));await page.locator('.aw-lauf').waitFor();await page.click('[data-uebersicht]');await page.locator('[data-neu]').waitFor();assert.match(await t.zeileText('Arbeitsstand 01'),/Dateien? w(ird|erden) gelesen …/);
  // Zurück, bevor alles da ist: derselbe Entwurf, der Rest kommt noch dazu.
  await t.zeile('Arbeitsstand 01').click();await page.locator('[data-wurf]').waitFor();await page.waitForFunction(()=>!window.TBA_OFFICE_TOOL.arbeitet()&&!window.TBA_OFFICE_TOOL.pending());assert.deepEqual(await im(),ERSTE.slice(0,3).map(f=>f.name).sort());assert.equal(await page.locator('.aw-plan').count(),3);
  // Weg, ohne zurückzukommen; dann verwerfen, während wieder etwas ankommt: Weder Dateien noch Ordner bleiben.
  await t.gib([{...ERSTE[0],name:'Notiz.txt',mimeType:'text/plain',buffer:Buffer.from('Notiz')}]);await page.click('[data-uebersicht]');await page.locator('[data-neu]').waitFor();await page.waitForFunction(()=>!window.TBA_OFFICE_TOOL.arbeitet());assert.deepEqual((await t.db('office_ausgaben')).find(a=>a.id===id).inhalt.unterlagen.map(u=>u.name),['Notiz.txt']);
  await t.zeile('Arbeitsstand 01').click();await page.locator('[data-wurf]').waitFor();await t.gib([{...ERSTE[0],name:'Brief.txt',mimeType:'text/plain',buffer:Buffer.from('Brief')}]);await page.click('[data-verwerfen]');await t.ja();await page.locator('[data-neu]').waitFor();await page.waitForFunction(()=>!window.TBA_OFFICE_TOOL.arbeitet());await page.waitForTimeout(300);
  assert.deepEqual([(await t.db('office_ausgaben')).filter(a=>a.id===id).length,(await t.db('minds_work_files')).filter(f=>f.metadata?.ausgabe).length,(await t.db('minds_work_folders')).filter(o=>/Vorbereitung/.test(o.name)).length],[0,0,0]);assert.deepEqual(t.fehler,[]);await t.ctx.close();
});

test('Zwei Personen am selben Entwurf: Niemand überschreibt den anderen, und ausgegeben wird nur, was man gesehen hat',async()=>{
  const t=await seite({frage:'&zeile=z-d-aus-1'}),{page}=t;await page.locator('[data-wurf]').waitFor();await t.gib([ERSTE[0]]);await t.ruhe(1);
  // Die Kollegin hat denselben Entwurf offen: Sie legt einen Plan und einen Empfänger dazu.
  const kollegin=(name,nr)=>page.evaluate(([name,nr])=>{const a=window.__db.office_ausgaben[0];window.__db.minds_work_files.push({...window.__db.minds_work_files[0],id:'f-'+nr,name});a.inhalt={...a.inhalt,plaene:[...a.inhalt.plaene,{...a.inhalt.plaene[0],id:'von-ihr-'+nr,name,datei_id:'f-'+nr,vorschau_pfad:null,kopf:{...a.inhalt.plaene[0].kopf,nummer:'2701-3-GR-1OG-0'+nr,titel:'Grundriss 1. Obergeschoss '+nr}}]};a.empfaenger=[...a.empfaenger,{name:'Kollegin '+nr,rolle:'fachplaner'}];a.updated_at='2026-12-22T12:00:0'+nr+'.000Z'},[name,nr]);
  await kollegin('2701-3-GR-1OG-01_VA01.pdf',1);await page.fill('[data-titel]','Arbeitsstand 01, mit Obergeschoss');await page.waitForFunction(()=>/Jemand hat diesen Entwurf inzwischen auch geändert\. Jetzt steht beides hier\./.test(document.querySelector('[data-melde]').textContent));
  assert.equal(await page.locator('.aw-plan').count(),2);const [a]=await t.db('office_ausgaben');assert.deepEqual([a.titel,a.inhalt.plaene.map(p=>p.name),a.empfaenger.some(e=>e.name==='Kollegin 1')],['Arbeitsstand 01, mit Obergeschoss',['2701-3-GR-EG-01_VA01.pdf','2701-3-GR-1OG-01_VA01.pdf'],true]);
  // Kurz vor dem Ausgeben kommt noch etwas von ihr: Zuerst steht es da, ausgegeben wird beim zweiten Mal.
  await kollegin('2701-3-GR-1OG-02_VA01.pdf',2);await page.click('[data-ausgeben]');await page.waitForFunction(()=>/^Jemand hat diesen Entwurf inzwischen .*Bitte ansehen, dann ausgeben\.$/.test(document.querySelector('[data-melde]').textContent));assert.equal(await page.locator('.aw-frage').count(),0);assert.equal(await page.locator('.aw-plan').count(),3);
  await page.click('[data-ausgeben]');await page.locator('.aw-frage').waitFor();await kollegin('2701-3-GR-1OG-03_VA01.pdf',3);await t.ja();await page.waitForFunction(()=>document.querySelectorAll('.aw-plan').length===4);assert.equal((await t.db('office_ausgaben'))[0].status,'entwurf','auch während der Frage');
  await page.click('[data-ausgeben]');await t.ja();await page.locator('[data-mail]').waitFor();const [b]=await t.db('office_ausgaben');assert.deepEqual([b.status,b.inhalt.plaene.length],['ausgegeben',4]);assert.deepEqual(t.fehler,[]);await t.ctx.close();
});

// Wer im Desktop aufräumt, trifft auch einmal einen Plan, der gerade hinausgehen soll (Durchsicht, 23.12.2026): Der Entwurf zeigte ihn weiter,
// und beim Ausgeben kam ein englischer Satz aus der Datenbank oder die Ausgabe enthielt eine Datei, die es nicht mehr gibt.
test('Im Desktop gelöscht: Der Entwurf sagt es, und was fehlt, geht nicht hinaus',async()=>{
  const t=await seite({frage:'&zeile=z-d-aus-1'}),{page}=t;await page.locator('[data-wurf]').waitFor();await t.gib(ERSTE.slice(0,2));await t.ruhe(2);
  const name=await page.evaluate(()=>{const p=window.__db.office_ausgaben[0].inhalt.plaene[1];window.__db.minds_work_files=window.__db.minds_work_files.filter(f=>f.id!==p.datei_id);return p.name});
  await page.click('[data-ausgeben]');await page.waitForFunction(()=>/^Eine Datei liegt nicht mehr im Desktop\. Bitte ansehen, dann ausgeben\.$/.test(document.querySelector('[data-melde]').textContent));assert.equal(await page.locator('.aw-frage').count(),0);assert.equal(await page.locator('.aw-plan').count(),1);
  const karte=page.locator('.aw-ansehen',{hasText:'Nicht aufgenommen'});assert.match(await karte.innerText(),new RegExp('«'+name.replace(/[.]/g,'\\.')+'»: liegt nicht mehr im Desktop\\. Bitte noch einmal hierher ziehen\\.'));await t.foto('austausch-11-geloescht');
  // Wer den Entwurf neu öffnet, sieht es auch; noch einmal hineingezogen, ist der Plan wieder dabei.
  await page.click('[data-uebersicht]');await page.locator('[data-vor="z-d-aus-1"]').click();await page.locator('[data-wurf]').waitFor();await karte.waitFor();await t.gib([ERSTE[1]]);await t.ruhe(2);await karte.waitFor({state:'detached'});
  await page.click('[data-ausgeben]');await t.ja();await page.locator('[data-mail]').waitFor();const [a]=await t.db('office_ausgaben'),da=new Set((await t.db('minds_work_files')).map(f=>f.id));assert.equal(a.status,'ausgegeben');assert.equal(a.inhalt.plaene.length,2);assert.ok(a.inhalt.plaene.every(p=>da.has(p.datei_id)));assert.deepEqual(t.fehler,[]);await t.ctx.close();
});

test('Büroleitung, nicht im Team: Bevor die erste Datei kommt, fragt das Office, nimmt sie auf und macht weiter; Nachlieferung am selben Tag',async()=>{
  const t=await seite({db:{...LPH3,office_members:[{user_id:ICH,display_name:'Erika Beispiel',role:'admin',is_active:true}],office_projects:[{...LPH3.office_projects[0],projektleiter_id:CHEF}],office_project_members:[{project_id:P,user_id:CHEF}]},frage:'&zeile=z-d-aus-1'}),{page}=t,dialog=page.locator('dialog[data-projektteam]');await page.locator('[data-wurf]').waitFor();assert.match(await t.text('.aw-team'),/Vorschau und Dateien sieht nur das Projektteam\./);
  await t.gib(ERSTE.slice(0,2));await dialog.waitFor();assert.match(await dialog.innerText(),/Dateien ansehen und ablegen kann nur das Team von «[^»]+», und Sie sind noch nicht dabei\./);await t.foto('austausch-10-team');await dialog.locator('[data-nein]').click();await dialog.waitFor({state:'detached'});assert.deepEqual([await page.locator('.aw-plan,.aw-lauf').count(),(await t.db('office_project_members')).length],[0,1]);
  await t.gib(ERSTE.slice(0,2));await dialog.locator('[data-ja]').click();await t.ruhe(2);assert.deepEqual((await t.db('office_project_members')).map(m=>[m.user_id,m.added_by??null]),[[CHEF,null],[ICH,ICH]]);assert.equal(await page.locator('.aw-team').count(),0);
  await page.click('[data-ausgeben]');await t.ja();await page.locator('[data-mail]').waitFor();
  // Am selben Tag eine Nachlieferung: ihr eigener Ordner, mit dem Namen, den sie trägt.
  await page.click('[data-nachliefern]');await page.locator('[data-wurf]').waitFor();await t.gib([ERSTE[2]]);await t.ruhe(1);const namen=async()=>(await t.db('minds_work_folders')).map(o=>o.name).filter(n=>/2027-|Vorbereitung/.test(n));assert.deepEqual(await namen(),['2027-02-01 Arbeitsstand 01','Nachlieferung zu Arbeitsstand 01 (in Vorbereitung)']);
  await page.click('[data-ausgeben]');await t.ja();await page.locator('[data-mail]').waitFor();assert.deepEqual(await namen(),['2027-02-01 Arbeitsstand 01','2027-02-01 Nachlieferung zu Arbeitsstand 01']);assert.deepEqual(t.fehler,[]);await t.ctx.close();
});

test('Ohne Zugang keine Ausgaben: weder ohne Projekt noch außerhalb des Teams',async()=>{
  const t=await seite({db:{...LPH3,office_members:[{user_id:ICH,display_name:'Erika Beispiel',role:'mitarbeiter',is_active:true}],office_projects:[{...LPH3.office_projects[0],projektleiter_id:CHEF}],office_project_members:[]}});assert.match(await t.text('#aw'),/Den Austausch sieht das Projektteam/);await t.ctx.close();
});
