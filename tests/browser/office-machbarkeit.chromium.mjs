// Chromium: Machbarkeit (22.12.2026), der ganze Weg mit einem erfundenen Grundstück: DXF einlesen, zeichnen, Festsetzungen lesen
// lassen und bestätigen, Varianten suchen, ändern, Blätter, DXF und IFC. Supabase im Speicher, das Modell als Funktion, keine PDF aus dem
// Netz, keine Produktion. FOTOS=<Ordner> für Bilder.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url)),require=createRequire(import.meta.url),K=require('../../machbarkeit-kern.js'),B=require('../../machbarkeit-bild.js');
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
const FOTOS=process.env.FOTOS,ICH='11111111-1111-4111-8111-111111111111',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',M='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const vorlagen=JSON.parse(fs.readFileSync(path.join(root,'supabase/seed/terminplan-templates.json'),'utf8')).map((t,i)=>({id:'vorlage-'+i,...t,is_active:true}));
// Ein erfundenes Hanggrundstück mit zwei Baufenstern, Straße oben, Gefälle nach Süden.
const F=(id,art,p,o={})=>({id,art,name:'',von:'gezeichnet',p,...o});
const FLAECHEN=[F('str','strasse',[[-6,34],[66,34],[66,42],[-6,42]],{name:'Bergstraße'}),F('g1','grundstueck',[[0,0],[30,0],[30,34],[0,34]],{name:'101'}),F('g2','grundstueck',[[30,0],[60,0],[60,34],[30,34]],{name:'102'}),
  F('b1','baufenster',[[5,9],[24,9],[24,29],[5,29]],{name:'BF 1',haus:'Haus A'}),F('b2','baufenster',[[36,9],[55,9],[55,29],[36,29]],{name:'BF 2',haus:'Haus B'}),F('z2','zone',[[36,9],[55,9],[55,15],[36,15]],{gh:'512,00'}),F('n','nachbar',[[70,12],[82,12],[82,24],[70,24]],{h:'514,00'}),
  F('h1','hoehe',[[0,34]],{z:'508,00'}),F('h2','hoehe',[[60,34]],{z:'508,00'}),F('h3','hoehe',[[30,0]],{z:'505,50'})];
const R=(id,art,wert,zahl,gilt='alle',o={})=>({id,art,wert,zahl,gilt,stand:'bestaetigt',von:'ki',quelle:{name:'Bebauungsplan Bergstraße.pdf',seite:2,ziffer:'1.2',zitat:wert},...o});
const REGELN=[R('r1','nutzung','WA',null),R('r2','grz','0,4',.4),R('r3','gfz','1,2',1.2),R('r4','th','514,50 m ü. NN',514.5,'b1'),R('r5','gh','518,00 m ü. NN',518,'b1'),R('r6','th','514,00 m ü. NN',514,'b2'),R('r7','gh','517,50 m ü. NN',517.5,'b2'),R('r8','dachform','Satteldach',null),R('r9','neigung','30 bis 45°',null),R('r10','wohnungen','höchstens 4',4)];
const grund={office_members:[{user_id:ICH,display_name:'Anna Beispiel',role:'admin',is_active:true,must_change_password:false}],office_projects:[{id:P,number:'2701',name:'Haus am Hang',status:'aktiv',projektleiter_id:ICH}],office_project_members:[{project_id:P,user_id:ICH}],
  office_machbarkeiten:[],minds_work_files:[],minds_work_folders:[],office_projekt_angaben:[{project_id:P,schluessel:'ort',wert:{adresse:'Bergstraße 1',land:'BY'},stand:'angegeben'}],office_leitideen:[{project_id:P,satz:'Zur Straße geschlossen, zum Tal ganz offen.'}],office_terminplan_templates:vorlagen,office_kosten_instances:[]};
const stand=(o={})=>K.normal({...K.LEER(),grundlage:{land:'BY',nord:0,breite:48.1,blick:180,gelaende:0},flaechen:FLAECHEN,festsetzungen:REGELN,...o});
const studie=(o={})=>({office_machbarkeiten:[{id:M,project_id:P,titel:'Machbarkeit Haus am Hang',archiviert:false,server_revision:1,updated_at:'2026-12-22T09:00:00Z',state:stand(o)}]});
async function seite({db={},fn='',viewport={width:1440,height:1000},adresse='machbarkeit.html?projekt='+P}={}){
  const ctx=await browser.newContext({viewport,acceptDownloads:true}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  await page.clock.setFixedTime(new Date('2026-12-22T09:00:00+01:00'));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8')}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.addInitScript(({db,fn})=>{window.__db0=db;if(fn)window.__fakeFn={'office-machbarkeit-ai':new Function('body','return ('+fn+')(body)')}},{db:{...grund,...db},fn});
  await page.goto(`http://localhost:${server.address().port}/${adresse}`);await page.locator('#mb h1').first().waitFor();
  return {ctx,page,fehler,foto:(n,o={})=>FOTOS?page.screenshot({path:path.join(FOTOS,n+'.png'),...o}):null,db:t=>page.evaluate(t=>window.__db[t]||[],t),gespeichert:()=>page.waitForFunction(()=>!window.TBA_OFFICE_TOOL.pending(),null,{polling:50})};
}
const punkt=async(page,x,y)=>page.evaluate(([x,y])=>{const s=document.querySelector('.mb-buehne>svg'),p=new DOMPoint(x,-y).matrixTransform(s.getScreenCTM());return [p.x,p.y]},[x,y]);
const klick=async(page,x,y,o={})=>{const [a,b]=await punkt(page,x,y);await page.mouse.click(a,b,o)};

test('Beginn: eine neue Studie, DXF mit erkannten Ebenen, ein Baufenster von Hand mit genauen Maßen; Rückgängig',async()=>{
  const {ctx,page,fehler,foto,db,gespeichert}=await seite();
  try{
    await foto('mb-beginn');await page.click('[data-los]');await page.locator('.mb-schritte').waitFor();const [m]=await db('office_machbarkeiten');assert.equal(m.titel,'Machbarkeit Haus am Hang');assert.equal(m.state.grundlage.land,'BY');
    const dxf=B.dxf({flaechen:[F('a','grundstueck',[[0,0],[30,0],[30,34],[0,34]]),F('s','strasse',[[-6,34],[40,34],[40,42],[-6,42]])],haeuser:[],versatz:[654000,5312000]});
    const [w]=await Promise.all([page.waitForEvent('filechooser'),page.click('[data-hoch="dxf"]')]);await w.setFiles({name:'Lageplan.dxf',mimeType:'application/dxf',buffer:Buffer.from(dxf,'latin1')});
    await page.waitForFunction(()=>/2 Flächen aus/.test(document.querySelector('[data-melde]').textContent));assert.deepEqual(await page.locator('.mb-liste b').allInnerTexts(),['Straße, öffentlich','Grundstück'].reverse());
    // Rechteck: zwei Punkte für die Seite, einer für die Tiefe; danach auf den Zentimeter genau.
    await page.click('[data-neu-art="baufenster"]');await klick(page,5,9);await klick(page,24,9);await klick(page,20,28);await page.locator('.mb-gewaehlt').waitFor();
    assert.equal(await page.inputValue('[data-k="f.name"]'),'BF 1');await page.fill('[data-k="f.l"]','19');await page.press('[data-k="f.l"]','Tab');await page.fill('[data-k="f.b"]','20,5');await page.press('[data-k="f.b"]','Tab');
    assert.match(await page.locator('.mb-gewaehlt .meta').innerText(),/389,5 m²/);await foto('mb-grund');
    await page.locator('.mb-buehne').focus();await page.keyboard.press('Delete');assert.equal(await page.locator('.mb-liste li').count(),2);await page.click('[data-zurueck]');assert.equal(await page.locator('.mb-liste li').count(),3);
    await gespeichert();const st=(await db('office_machbarkeiten'))[0].state;assert.deepEqual(st.versatz,[653994,5312000]);assert.equal(st.flaechen.find(f=>f.art==='baufenster').haus,'Haus 1');assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
test('Maßstab und Norden über zwei Punkte; Baufenster aus dem Grundstück mit drei Metern Abstand',async()=>{
  const {ctx,page,fehler,db,gespeichert}=await seite({db:studie({flaechen:[F('g','grundstueck',[[0,0],[30,0],[30,34],[0,34]])],festsetzungen:[]})});
  try{
    await page.click('.mb-schritte [data-schritt="grund"]');await page.click('[data-einruecken]');await page.waitForFunction(()=>document.querySelectorAll('.mb-liste li').length===2);assert.match(await page.locator('.mb-liste').innerText(),/BF 1\s*672 m²/);
    await page.click('[data-werkzeug="norden"]');await klick(page,15,10);await klick(page,20,20);await page.waitForFunction(()=>/Norden gesetzt/.test(document.querySelector('[data-melde]').textContent));assert.equal(await page.inputValue('[data-k="g.nord"]'),'26,6');
    await gespeichert();assert.ok(Math.abs((await db('office_machbarkeiten'))[0].state.grundlage.nord-26.6)<.2);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
test('Festsetzungen: gelesen mit Zitat, gerechnet erst nach «Stimmt»; das Baufenster wird zugeordnet, Eigenes ergänzt',async()=>{
  const fn=`b=>{window.__gelesen=b;return {data:{result:{ohne_beleg:1,festsetzungen:[{art:'grz',wert:'0,4',zahl:0.4,einheit:'',gilt:'alle',ziffer:'1.2',quelle:'Bebauungsplan.png',seite:1,zitat:'GRZ 0,4',bild:true},{art:'gh',wert:'518,00 m ü. NN',zahl:518,einheit:'m ü. NN',gilt:'BF 1',ziffer:'Planzeichnung',quelle:'Bebauungsplan.png',seite:1,zitat:'GH 518,00',bild:true},{art:'gestaltung',wert:'nur Putz oder Holz',zahl:null,einheit:'',gilt:'alle',ziffer:'2.1',quelle:'Bebauungsplan.png',seite:1,zitat:'Fassaden in Putz oder Holz',bild:true}]}},error:null}}`;
  const {ctx,page,fehler,foto,db,gespeichert}=await seite({fn,db:{...studie({festsetzungen:[]}),minds_work_files:[{id:'cccccccc-cccc-4ccc-8ccc-cccccccccccc',project_id:P,name:'Bebauungsplan.png',mime_type:'image/png',size_bytes:9,storage_path:'x/plan.png',created_at:'2026-12-20T09:00:00Z'}]}});
  try{
    await page.evaluate(()=>{const c=document.createElement('canvas');c.width=60;c.height=40;(window.__bilder=window.__bilder||{})['x/plan.png']=c.toDataURL('image/png')});
    await page.click('.mb-schritte [data-schritt="regeln"]');assert.equal(await page.locator('[data-lies]:checked').count(),1,'der Bebauungsplan ist schon angekreuzt');await page.click('[data-lesen]');await page.waitForFunction(()=>/3 Festsetzungen gefunden/.test(document.querySelector('[data-melde]').textContent));await foto('mb-regeln',{fullPage:true});
    const b=await page.evaluate(()=>({a:window.__gelesen.action,f:window.__gelesen.fenster,n:window.__gelesen.seiten.length,bild:/^data:image\/jpeg/.test(window.__gelesen.seiten[0].bild)}));assert.deepEqual(b,{a:'festsetzungen',f:['BF 1','BF 2'],n:1,bild:true});
    assert.match(await page.locator('[data-melde]').innerText(),/1 ohne wörtlichen Beleg/);assert.match(await page.locator('.mb-schritte').innerText(),/3 offen|2 offen/);assert.match(await page.locator('.mb-fest').first().innerText(),/GH 518,00[\s\S]*bitte im Plan ansehen/);
    const gh=page.locator('.mb-fest li',{hasText:'Gebäudehöhe'});assert.equal(await gh.locator('[data-fgilt]').inputValue(),'b1');await gh.locator('[data-stimmt]').click();await page.locator('.mb-fest li',{hasText:'GRZ'}).locator('[data-gilt-nicht]').click();
    // Mehrere Unterlagen auf einmal hochladen: sie liegen beim Projekt, der Speicher nimmt den Pfad, und das Office liest sie gleich.
    const [w]=await Promise.all([page.waitForEvent('filechooser'),page.click('[data-hoch="lesen"]')]);assert.equal(w.isMultiple(),true);const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
    await page.evaluate(()=>{const b=window.supabase.createClient().storage;window.__bilderAuto=1});await w.setFiles([{name:'Textteil.png',mimeType:'image/png',buffer:png},{name:'Örtliche Bauvorschriften.png',mimeType:'image/png',buffer:png}]);await page.waitForFunction(()=>(window.__db.minds_work_files||[]).length===3);
    const pf=await page.evaluate(()=>window.__files.map(f=>f.pfad));assert.equal(pf.length,2);for(const x of pf)assert.match(x,new RegExp('^'+ICH+'/'+P+'/[^/]+/[^/]+$'));await page.waitForFunction(()=>!document.querySelector('.mb-lauf'));
    await page.selectOption('[data-k="neu.art"]','grz');await page.fill('[data-eigen] [name=wert]','0,35');await page.click('[data-eigen] button');
    await gespeichert();const st=(await db('office_machbarkeiten'))[0].state,q=K.feldAus(K.normal(st));assert.equal(q.regeln.grz,.35);assert.equal(q.feld.baufenster[0].gh,518);assert.equal(q.feld.baufenster[1].gh,null);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
test('Varianten: gesucht nach dem, was zählt; ansehen, behalten, ändern, prüfen; dann die Blätter, DXF, IFC und die Angaben',async()=>{
  const {ctx,page,fehler,foto,db,gespeichert}=await seite({db:studie()});
  try{
    await page.click('.mb-schritte [data-schritt="varianten"]');await page.click('[data-wichtig="blick"][data-n="3"]');await page.click('[data-suche]');await page.locator('.mb-vorschlaege article').first().waitFor({timeout:90000});
    const n=await page.locator('.mb-vorschlaege article').count();assert.ok(n>=3&&n<=5,String(n));const erste=await page.locator('.mb-vk b').allInnerTexts();assert.match(erste[0],/^ca\. [\d.]+ m²$/);await foto('mb-varianten');await foto('mb-varianten-ganz',{fullPage:true});
    assert.match(await page.locator('.mb-schritt').first().innerText(),/−?-?\d+ m² gegenüber 1/);assert.ok(await page.locator('.mb-punktbild .mb-punkte circle').count()>100);
    await page.locator('.mb-nr').nth(1).click();assert.equal(await page.locator('[data-vorschlag="1"][aria-pressed="true"]').count(),1);await page.click('[data-behalte="1"]');assert.equal(await page.inputValue('[data-vname]'),'Variante 1');
    // Zu hoch gebaut: das Office sagt, was nicht passt, und «So hoch wie möglich» richtet es.
    await page.locator('.mb-haus-t summary').first().click();await page.fill('[data-k="h.0.traufe"]','520');await page.press('[data-k="h.0.traufe"]','Tab');await page.locator('.mb-pruef .nein').first().waitFor();assert.match(await page.locator('.mb-pruef').innerText(),/Traufe 520,00 von höchstens 514,50/);
    await page.click('[data-hoch-wie="0"]');await page.waitForFunction(()=>!document.querySelector('.mb-pruef .nein'));await page.click('[data-modus="plan"]');await foto('mb-plan');await page.check('[data-sonne]');await page.locator('.mb-schatten path').first().waitFor({state:'attached'});await foto('mb-sonne');
    await page.click('.mb-schritte [data-schritt="blatt"]');await page.locator('.mb-blatt').first().waitFor();assert.equal(await page.locator('.mb-blatt').count(),4-1+Number(await page.locator('.mbb-zeit').count()>0));
    for(const q of await page.locator('[data-zeige]').all())if(!await q.isChecked())await q.check();await foto('mb-blatt',{fullPage:true});
    // Eine unverändert behaltene Variante ersetzt ihren Vorschlag: nichts steht doppelt auf dem Blatt.
    const wahl=await page.locator('.mb-wahl li').allInnerTexts();assert.ok(wahl.some(x=>/^\s*Variante 1/.test(x))&&!wahl.some(x=>/Vorschlag 2/.test(x)),wahl.join(' | '));
    const t=await page.locator('.mb-blaetter').innerText();assert.match(t,/2701 HAUS AM HANG \| MACHBARKEIT/);assert.match(t,/Empfehlung: Nr\. \d/);assert.match(t,/GH 512,00/);assert.match(t,/Zur Straße geschlossen, zum Tal ganz offen/);assert.ok(!/offen\b.*«Stimmt»|TODO|noch nicht/i.test(t));assert.ok(!/undefined|NaN|null/.test(t));
    for(const [k,re] of [['dxf',/^\s*0\r?\nSECTION/],['ifc',/^ISO-10303-21;/]]){const [d]=await Promise.all([page.waitForEvent('download'),page.click('[data-'+k+']')]);assert.match(d.suggestedFilename(),new RegExp('^2701_Machbarkeit_261222\\.'+k+'$'));assert.match(fs.readFileSync(await d.path(),'utf8'),re)}
    await page.click('[data-angaben]');await page.waitForFunction(()=>/In den Angaben zum Projekt/.test(document.querySelector('[data-melde]').textContent));const a=(await db('office_projekt_angaben')).find(x=>x.schluessel==='aufgabe');assert.ok(a.wert.bgf>400&&a.wert.einheiten>=2);assert.equal(a.stand,'angenommen');
    await gespeichert();const st=(await db('office_machbarkeiten'))[0].state;assert.equal(st.varianten.length,1);assert.ok(JSON.stringify(st).length<400000,'die Studie bleibt klein: '+JSON.stringify(st).length);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
test('Jemand anderes hat gespeichert: nichts wird überschrieben, der neue Stand lässt sich laden',async()=>{
  const {ctx,page,fehler}=await seite({db:studie()});
  try{await page.evaluate(()=>{window.__db.office_machbarkeiten[0].server_revision=9;window.__db.office_machbarkeiten[0].state.grundlage.nord=12});await page.click('.mb-schritte [data-schritt="grund"]');await page.fill('[data-k="g.nord"]','5');await page.press('[data-k="g.nord"]','Tab');await page.locator('[data-neu-laden]').waitFor();await page.click('[data-neu-laden]');await page.click('.mb-schritte [data-schritt="grund"]');await page.waitForFunction(()=>document.querySelector('[data-k="g.nord"]')?.value==='12,0');assert.deepEqual(fehler,[])}finally{await ctx.close()}
});
test('iPhone: alles in einer Spalte, nichts läuft über; ohne Projekt eine Auswahl',async()=>{
  const {ctx,page,fehler,foto}=await seite({db:studie(),viewport:{width:390,height:844}});
  try{for(const s of ['grund','regeln','varianten']){await page.click('.mb-schritte [data-schritt="'+s+'"]');assert.deepEqual(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth?[]:[...document.querySelectorAll('#mb *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&!e.closest('svg')).slice(0,6).map(e=>e.tagName+'.'+e.className+' '+Math.round(e.getBoundingClientRect().right))),[],s);await foto('mb-iphone-'+s)}assert.deepEqual(fehler,[])}finally{await ctx.close()}
  const b=await seite({adresse:'machbarkeit.html'});try{assert.match(await b.page.locator('.mb-projekte').innerText(),/Haus am Hang/)}finally{await b.ctx.close()}
});
