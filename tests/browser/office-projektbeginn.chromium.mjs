// Chromium: Projektbeginn und Angaben zum Projekt (22.12.2026). Erfundene Projekte, die echten Muster und Bibliotheken des
// Büros, Supabase im Speicher nachgebaut. Kein Netz, keine Produktion. FOTOS=<Ordner> für Bilder.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import * as D from '../fixtures/ort-dienste.mjs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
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
const FOTOS=process.env.FOTOS;
const ICH='11111111-1111-4111-8111-111111111111',LEITUNG='22222222-2222-4222-8222-222222222222',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const vorlagen=JSON.parse(fs.readFileSync(path.join(root,'supabase/seed/terminplan-templates.json'),'utf8')).map((t,i)=>({id:'vorlage-'+i,...t,is_active:true}));
const grund={office_members:[{user_id:ICH,display_name:'Anna Beispiel',role:'admin',is_active:true,must_change_password:false},{user_id:LEITUNG,display_name:'Tom Leitung',role:'projektleiter',is_active:true,must_change_password:false}],
  office_projects:[],isabella_projects:[],isabella_people:[{id:ICH,name:'Anna Beispiel'},{id:LEITUNG,name:'Tom Leitung'}],office_project_members:[],office_terminplan_templates:vorlagen,office_terminplan_instances:[],
  isabella_tasks:[],minds_work_buckets:[],minds_work_folders:[],minds_work_files:[],office_projektdokumente:[],office_projektdokument_zeilen:[],office_projekt_angaben:[],office_projekt_fragen:[],office_leitideen:[],office_project_abschnitte:[]};
async function seite(db={},{adresse='projektbeginn.html',viewport={width:1280,height:900},fehlt=[],warte='[data-ergebnis]'}={}){
  const ctx=await browser.newContext({viewport}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  await page.clock.setFixedTime(new Date('2027-01-08T09:00:00+01:00'));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8')}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());await D.haengeAn(page,{photon:true});
  await page.addInitScript(({db,fehlt})=>{window.__db0=db;window.__fehlt0=fehlt},{db:{...grund,...db},fehlt});
  await page.goto(`http://localhost:${server.address().port}/${adresse}`);await page.locator(warte).first().waitFor();
  return {ctx,page,fehler,foto:(n,o={})=>FOTOS?page.screenshot({path:path.join(FOTOS,n+'.png'),...o}):null,db:t=>page.evaluate(t=>window.__db[t]||[],t)};
}
const w=(page,f,k)=>page.click(`[data-w="${f}"][data-k="${k}"]`);

test('Neues Projekt LPH 1 und 2: Vorschau mit zugesagtem Tag, dann steht alles',async()=>{
  const {ctx,page,fehler,foto,db}=await seite();
  try{
    assert.equal(await page.locator('[data-einrichten]').isDisabled(),true,'ohne Nummer und Name geht es nicht');
    await foto('beginn-1',{fullPage:true});
    await page.fill('[data-p="nummer"]','2701');await page.fill('[data-p="name"]','Haus am Hang');await page.selectOption('[data-p="leitung"]',LEITUNG);
    await page.fill('[data-f="auftraggeber.name"]','Familie Muster');await w(page,'auftraggeber.art','privat');
    assert.match(await page.locator('#frage-entscheidung').innerText(),/Es entscheidet Familie Muster/,'privat: die Antwort folgt');
    await page.fill('[data-f="ort.adresse"]','Seestraße 1, Musterstadt');await page.selectOption('[data-f="ort.land"]','BW');
    await w(page,'aufgabe.massnahme','neubau');await w(page,'aufgabe.nutzung','villa');await page.fill('[data-f="aufgabe.bgf"]','620');await page.check('[data-annahme="aufgabe"]');
    await w(page,'phase.beginn','LPH2');
    await page.fill('[data-f="termine.start"]','2027-01-11');await page.fill('[data-f="termine.zugesagt"]','2027-03-12');
    await page.locator('.pa-ms li.ziel').waitFor();assert.match(await page.locator('.pa-ms li.ziel').innerText(),/12\.03\.2027/);
    await page.fill('[data-f="kostenvorgabe.betrag"]','1,2 Mio.');await w(page,'kostenvorgabe.basis','brutto');
    await page.selectOption('[data-f="fachplaner.VER"]','beauftragt');
    await page.setInputFiles('[data-dateiwahl]',[{name:'Vertrag LPH 1-2.pdf',mimeType:'application/pdf',buffer:Buffer.from('x')},{name:'Bebauungsplan.pdf',mimeType:'application/pdf',buffer:Buffer.from('x')},{name:'Irgendwas.xyz',mimeType:'application/octet-stream',buffer:Buffer.from('x')}]);
    assert.deepEqual(await page.locator('[data-ordner]').evaluateAll(l=>l.map(x=>x.value)),['auftrag','grundstueck','']);
    await page.fill('[data-f="leitidee.satz"]','Zur Straße verschlossen, zum See ganz offen.');
    const t=await page.locator('[data-ergebnis]').innerText();
    assert.match(t,/30 Karten mit 165 Prüfpunkten, 1 weitere bei Bedarf/);assert.match(t,/14 Pläne, zum Beispiel 2701-2-GR-EG-01/);assert.match(t,/3 Dateien einsortiert/);
    assert.equal((await db('office_projects')).length,0,'vor dem Klick ist nichts geschrieben');
    await foto('beginn-2',{fullPage:true});
    await page.click('[data-einrichten]');await page.locator('.pa-fertig').waitFor();await foto('beginn-3');
    assert.match(await page.locator('.pa-fertig').innerText(),/Das Projekt steht[\s\S]*LPH 1 und 2, \d+ Vorgänge, Schlusspräsentation 12\.03\.2027[\s\S]*30 Karten in 4 Abgaben, 30 mit Termin[\s\S]*14 Pläne, 4 Ausgaben/);
    assert.equal(await page.locator('.pa-schritte .fehler').count(),0);
    const [pr]=await db('office_projects');assert.deepEqual([pr.number,pr.projektleiter_id],['2701',LEITUNG]);
    assert.deepEqual((await db('office_project_members')).map(m=>m.user_id).sort(),[ICH,LEITUNG]);
    const an=Object.fromEntries((await db('office_projekt_angaben')).map(a=>[a.schluessel,a]));
    assert.deepEqual([an.kostenvorgabe.wert.betrag,an.kostenvorgabe.wert.basis,an.aufgabe.stand,an.entscheidung.quelle],[1200000,'brutto','angenommen','abgeleitet']);
    const ordner=await db('minds_work_folders'),da=await db('minds_work_files');assert.equal(ordner.length,9);
    assert.equal(ordner.find(o=>o.id===da.find(f=>/Vertrag/.test(f.name)).folder_id).name,'01 Auftrag und Vertrag');assert.equal(da.find(f=>/xyz/.test(f.name)).folder_id,null);
    const karten=await db('isabella_tasks');assert.equal(karten.length,30);assert.ok(karten.every(k=>k.due_date&&k.metadata.office_planner.terminplan.instance_id));
    assert.ok((await page.evaluate(()=>window.__rpc.filter(r=>r[0]==='minds_work_set_task_assignees'))).every(r=>r[1].p_person_ids[0]===LEITUNG),'die Karten der Projektleitung');
    const fragen=(await db('office_projekt_fragen')).map(f=>f.schluessel.replace(/^(beginn:terminplan):.+$/,'$1')).sort();
    assert.deepEqual(fragen,['angabe:baurecht','angabe:kostenvorgabe:umfang','beginn:terminplan']);
    assert.equal((await db('office_leitideen'))[0].satz,'Zur Straße verschlossen, zum See ganz offen.');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Fast nichts bekannt: Nummer, Name und Phase genügen; ein Datum, das nicht reicht, und eine vergebene Nummer sagt die Seite',async()=>{
  const {ctx,page,fehler,db,foto}=await seite({office_projects:[{id:P,number:'2702',name:'Altbau',status:'aktiv',projektleiter_id:null}]});
  try{
    await page.fill('[data-p="nummer"]','2702');await page.fill('[data-p="name"]','Haus ohne Angaben');await w(page,'phase.beginn','LPH2');
    await page.fill('[data-f="termine.start"]','2027-01-11');await page.fill('[data-f="termine.zugesagt"]','2027-02-05');
    await page.locator('.pa-teil .warn').waitFor();assert.match(await page.locator('.pa-teil .warn').innerText(),/reicht die Zeit nicht\..*frühestens am 22\.02\.2027/);
    await page.click('[data-einrichten]');await page.locator('[role="alert"]').waitFor();
    assert.match(await page.locator('[role="alert"]').innerText(),/bereits vergeben/);assert.equal((await db('office_projects')).length,1);
    assert.equal(await page.inputValue('[data-p="name"]'),'Haus ohne Angaben','die Eingaben bleiben');
    await page.fill('[data-p="nummer"]','2703');await page.click('[data-einrichten]');await page.locator('.pa-fertig').waitFor();await foto('beginn-4');
    assert.equal((await db('office_terminplan_instances')).length,1);assert.equal((await db('office_projekt_fragen')).length,7+1);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('LPH 3 und LPH 5 als Beginn, LPH 8 ohne Muster: jeweils das Richtige',async()=>{
  for(const [phase,karten,plaene,text] of [['LPH3',45,18,/Projektauftakt/],['LPH5',40,21,/Arbeitsstand 01/],['LPH8',0,0,/entsteht aus der Kostenberechnung/]]){
    const {ctx,page,fehler,db,foto}=await seite();
    try{
      await page.fill('[data-p="nummer"]','2710');await page.fill('[data-p="name"]','Testhaus');await w(page,'phase.beginn',phase);await page.fill('[data-f="termine.start"]','2027-02-01');await page.waitForTimeout(500);
      assert.match(await page.locator('[data-ergebnis]').innerText(),text,phase);
      await page.click('[data-einrichten]');await page.locator('.pa-fertig').waitFor();await foto('beginn-'+phase);
      assert.equal(await page.locator('.pa-schritte .fehler').count(),0,phase+': '+await page.locator('.pa-schritte').innerText());
      assert.equal((await db('isabella_tasks')).length,karten,phase);
      const l=(await db('office_projektdokumente')).find(d=>d.art==='planliste');assert.equal(l?(await db('office_projektdokument_zeilen')).filter(z=>z.dokument_id===l.id).length:0,plaene,phase);
      assert.deepEqual(fehler,[]);
    }finally{await ctx.close()}
  }
});

test('Adresse wählen: Vorschläge beim Tippen, dann Karte, Postleitzahl und Bundesland; Weitertippen löst die Verknüpfung',async()=>{
  const db0={office_projects:[{id:P,number:'2601',name:'Laufendes Haus',status:'aktiv',projektleiter_id:LEITUNG}],office_project_members:[{project_id:P,user_id:ICH}],office_projekt_angaben:[{project_id:P,schluessel:'ort',wert:{adresse:'Lindenweg 7',land:'BY'},stand:'angegeben',quelle:'person',verlauf:[],updated_at:'2026-12-20T10:00:00Z'}]};
  const {ctx,page,fehler,foto,db}=await seite(db0,{adresse:'projektbeginn.html?projekt='+P+'&frage=ort'}),ort=async()=>(await db('office_projekt_angaben')).find(a=>a.schluessel==='ort').wert,feld=page.locator('[data-f="ort.adresse"]'),liste=page.locator('.ad-liste');
  try{
    // Ohne Ort eingetragen: Das Office zeigt, was es auf der Karte gefunden hat, und übernimmt es erst auf Klick.
    await page.locator('.ad-fund').waitFor();assert.match(await page.locator('.ad-fund').innerText(),/Auf der Karte: Lindenweg 7, 78999 Tannberg/);assert.deepEqual(await ort(),{adresse:'Lindenweg 7',land:'BY'});
    await page.click('.ad-fund button');await page.waitForFunction(()=>window.__db.office_projekt_angaben[0].wert.punkt);let o=await ort();assert.deepEqual([o.adresse,o.land,o.punkt.length],['Lindenweg 7, 78999 Tannberg','BW',2]);assert.equal(await page.locator('[data-f="ort.land"]').inputValue(),'BW');
    assert.match(await page.locator('.ad-karte figcaption').innerText(),/Lindenweg 7, 78999 Tannberg, Baden-Württemberg[\s\S]*Apple Karten[\s\S]*Google Maps/);assert.deepEqual(await page.locator('[data-ad-art]').allInnerTexts(),['Karte','Luftbild']);await foto('adresse-karte');
    // Neu tippen, mit den Pfeiltasten wählen: die Straße in Bayern, deren Hausnummer die Karte nicht kennt.
    await feld.fill('Lindenweg 12');await liste.locator('li').nth(1).waitFor();assert.equal(await page.locator('.ad-karte').isHidden(),true,'die alte Verknüpfung ist gelöst');await foto('adresse-liste');assert.equal(await feld.getAttribute('aria-expanded'),'true');
    await feld.press('ArrowDown');await feld.press('ArrowDown');await feld.press('Enter');assert.equal(await feld.inputValue(),'Lindenweg 12, 86999 Musterstadt');assert.equal(await liste.isHidden(),true);
    await page.waitForFunction(()=>window.__db.office_projekt_angaben[0].wert.land==='BY');assert.match(await page.locator('.ad-karte').innerText(),/Die Hausnummer kennt die Karte nicht/);assert.deepEqual(await page.locator('[data-ad-art]').allInnerTexts(),['Karte','Flurstücke','Luftbild']);
    await page.click('[data-ad-art="flst"]');assert.match(await page.locator('.ad-bild img').getAttribute('src'),/by_alkis_parzellarkarte_farbe/);await page.click('[data-ad-art="karte"]');await page.click('[data-ad-weite="1"]');
    // Wer weitertippt, behält seinen Text, ohne Punkt; ein Flurstück bekommt keine Vorschläge.
    await feld.fill('Gemarkung Musterstadt, Flst. 512/3');await feld.blur();await page.waitForFunction(()=>window.__db.office_projekt_angaben[0].wert.adresse.startsWith('Gemarkung'));o=await ort();assert.equal('punkt' in o,false);assert.equal(await liste.isHidden(),true);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Im laufenden Projekt: Antworten ändern, frühere Werte sehen, Fehlendes ergänzen, eine Frage erledigt sich',async()=>{
  const db0={office_projects:[{id:P,number:'2601',name:'Laufendes Haus',status:'aktiv',projektleiter_id:LEITUNG}],office_project_members:[{project_id:P,user_id:ICH}],
    office_projekt_angaben:[{project_id:P,schluessel:'kostenvorgabe',wert:{betrag:900000,basis:'netto',umfang:'300_400'},stand:'angegeben',quelle:'person',verlauf:[],updated_at:'2026-12-20T10:00:00Z'},
      {project_id:P,schluessel:'phase',wert:{beginn:'LPH3',beauftragt:['LPH3']},stand:'belegt',quelle:'dokument',fundstelle:'Vertrag.pdf, S. 1',verlauf:[],updated_at:'2026-12-20T10:00:00Z'}],
    office_projekt_fragen:[{id:'f1',project_id:P,schluessel:'angabe:baurecht',art:'frage',titel:'Was gilt am Grundstück?',status:'offen'}]};
  const {ctx,page,fehler,foto,db}=await seite(db0,{adresse:'projektbeginn.html?projekt='+P+'&frage=baurecht'});
  try{
    assert.match(await page.locator('h1').innerText(),/Angaben zum Projekt/);assert.match(await page.locator('#frage-phase').innerText(),/belegt[\s\S]*Vertrag\.pdf, S\. 1/);
    await w(page,'baurecht.art','bplan');await page.waitForFunction(()=>window.__db.office_projekt_angaben.some(a=>a.schluessel==='baurecht'));
    await page.waitForFunction(()=>window.__db.office_projekt_fragen[0].status==='beantwortet');
    await page.fill('[data-f="kostenvorgabe.betrag"]','1.100.000');await page.locator('[data-f="kostenvorgabe.betrag"]').blur();
    await page.waitForFunction(()=>window.__db.office_projekt_angaben.find(a=>a.schluessel==='kostenvorgabe').wert.betrag===1100000);
    await page.waitForFunction(()=>/vorher: 900\.000 € netto/.test(document.querySelector('[data-fuss="kostenvorgabe"]').innerText));
    await foto('angaben-1',{fullPage:true});
    assert.match(await page.locator('[data-ergebnis]').innerText(),/Lässt sich ergänzen[\s\S]*Terminplan LPH 3, 45 Karten aus der Bibliothek, Planliste/);
    await page.click('[data-ergaenzen]');await page.locator('.pa-fertig').waitFor();await foto('angaben-2');
    assert.equal((await db('office_projects')).length,1);assert.equal((await db('isabella_tasks')).length,45);assert.deepEqual((await db('office_projekt_angaben')).map(a=>a.schluessel).sort(),['baurecht','kostenvorgabe','phase','termine'],'keine Antwort doppelt; der Beginn als Annahme');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Nicht im Team: Die Seite sagt es, statt leere Felder zu zeigen',async()=>{
  const db={office_members:[{...grund.office_members[0],role:'member'},grund.office_members[1]],office_projects:[{id:P,number:'2701',name:'Haus am Hang',status:'aktiv',projektleiter_id:LEITUNG}]},adresse='projektbeginn.html?projekt='+P;
  const a=await seite(db,{adresse,warte:'.pb-banner'});assert.match(await a.page.locator('.pb-banner').innerText(),/^Die Angaben zum Projekt sieht das Projektteam\. Die Projektleitung nimmt Sie ins Team auf\.$/);assert.equal(await a.page.locator('[data-f]').count(),0);assert.deepEqual(a.fehler,[]);await a.ctx.close();
  const b=await seite({...db,office_project_members:[{project_id:P,user_id:ICH}]},{adresse});assert.ok(await b.page.locator('[data-f]').count()>3,'im Team stehen die Felder da');assert.deepEqual(b.fehler,[]);await b.ctx.close();
});

test('Ein Schritt scheitert: die übrigen laufen, «Noch einmal» ergänzt nur das Fehlende',async()=>{
  const {ctx,page,db}=await seite({},{fehlt:['office_leitideen']});
  try{
    await page.fill('[data-p="nummer"]','2720');await page.fill('[data-p="name"]','Testhaus');await w(page,'phase.beginn','LPH2');await page.fill('[data-f="leitidee.satz"]','Ein Hof in der Mitte.');await page.waitForTimeout(400);
    await page.click('[data-einrichten]');await page.locator('[data-nochmal]').waitFor();assert.equal(await page.locator('.pa-schritte .fehler').count(),1);
    await page.evaluate(()=>window.__fehlt.clear());await page.click('[data-nochmal]');await page.waitForFunction(()=>window.__db.office_leitideen?.length===1);
    assert.equal((await db('office_projects')).length,1);assert.equal((await db('isabella_tasks')).length,30);assert.equal((await db('minds_work_folders')).length,9);
  }finally{await ctx.close()}
});

test('iPhone: eine Spalte, nichts läuft über',async()=>{
  const {ctx,page,foto}=await seite({},{viewport:{width:390,height:844}});
  try{
    await w(page,'phase.beginn','LPH2');await page.waitForTimeout(400);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await foto('beginn-iphone',{fullPage:true});
  }finally{await ctx.close()}
});
