// Chromium: Bauzeitenplan (LPH 8, 08.12.2026) im Terminplan und seine Bauherren-Ansicht, mit einer Attrappe von
// Supabase (kein Netz, keine Produktion). Der Plan entsteht im Test wie im Office: Muster, Zuschnitt aus einer
// erfundenen Kostenberechnung, Termine mit «so spät wie möglich». Bildschirmfotos nur, wenn BAU_FOTOS gesetzt ist.
import test from 'node:test';
import assert from 'node:assert/strict';
import {fensterJa} from './fixtures/fenster.mjs';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';

const require=createRequire(import.meta.url);
const R=require('../../kosten-rechnen.js'),G=require('../../gewerke.js'),B=require('../../bauzeit.js'),C=require('../../office-core.js');
const {MUSTER}=await import('../../scripts/bauzeitenplan/muster.mjs');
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
const FOTOS=process.env.BAU_FOTOS||'';
const foto=async(page,name)=>{if(FOTOS)await page.screenshot({path:path.join(FOTOS,name+'.png'),fullPage:true})};

const ICH='11111111-1111-4111-8111-111111111111';
const kbState={schema:R.SCHEMA,ustProzent:'19',bezug:{BGF:'600'},
  katalog:['300','310','311','320','322','330','331','334','335','340','342','344','350','351','353','360','361','363','400','410','411','420','423','440','500','530','533','570','573','600','610']
    .map(kg=>({kg,titel:'KG '+kg})),
  positionen:[['311','Baugrube',40000],['322','Bodenplatte',60000],['331','Außenwände UG Stahlbeton',90000],['331','Holzrahmen-Außenwand KVH',180000],
    ['351','Decke über UG Stahlbeton',50000],['351','Decke über EG Brettsperrholz',80000],['361','Dach Sparren GL24h',70000],['363','Biberschwanzdeckung',60000],
    ['334','Fenster Aluminium',150000],['335','Hinterlüftetes Putzsystem',90000],['342','Trockenbauwand GK',40000],['353','Heizestrich',30000],
    ['353','Parkett Eiche',50000],['353','Naturstein Kalkstein',70000],['344','Innentür flächenbündig',30000],['411','Abwasser',20000],
    ['423','Fußbodenheizung',30000],['440','Elektro',90000],['533','Terrasse',30000],['573','Pflanzung',15000],['610','Küche',60000]]
    .map(([kg,titel,b],i)=>({id:'p'+i,kg,titel,modus:'betrag',betrag:String(b)}))};
function bauzeitenplan(){
  const k=G.index(null),m=B.merkmale(kbState,{R,G,katalog:k});
  const frei=C.parseNonWorkingDates(B.weihnachtspause(2026,2028)).dates;
  const {state:st}=B.erzeugen({muster:MUSTER,merkmale:m,katalog:k,baubeginn:'2027-10-11',frei,core:C,projekt:{number:'T-08',name:'Testvilla'},heute:'2026-12-08'});
  // Beim Anlegen stand noch Abbruch (AR) in der Kostenberechnung; jetzt nicht mehr: die Leiste meldet es.
  st.project.ausKostenberechnung={...st.project.ausKostenberechnung,id:'kb-1',stand:'2026-12-01',gewerke:[...st.project.ausKostenberechnung.gewerke,'AR']};
  // Zwei gesicherte Basispläne für die Terminentwicklung; im zweiten lagen Gebäude dicht und Übergabe eine Woche später.
  const kopie=(tage)=>st.tasks.map(t=>{const d=tage[t.id]||0,x=s=>{const z=new Date(s+'T00:00:00Z');z.setUTCDate(z.getUTCDate()+d);return z.toISOString().slice(0,10)};
    return {id:t.id,name:t.name,start:x(t.start),end:x(t.end)}});
  st.project.baselines=[{id:'BL-001',label:'Abgestimmt mit Bauherrschaft',recordedAt:'2026-12-01T10:00:00Z',tasks:kopie({})},
    {id:'BL-002',label:'Vergabe Rohbau',recordedAt:'2026-12-05T10:00:00Z',tasks:kopie({m201:7,m602:7})}];
  return st;
}
const plan={id:'bz-1',owner_id:ICH,project_id:'p-8',project_number:'T-08',project_name:'Testvilla',phase:'LPH8',template_version:'0.1',
  updated_at:'2026-12-08T08:00:00Z',server_revision:1,is_archived:false,state:bauzeitenplan()};
// Voller Bauzeitenplan: alle Gewerke und Bauteile des Musters (126 Zeilen, rund 16 Monate), für das PDF.
function vollerPlan(){
  const k=G.index(null),m=B.standardMerkmale(MUSTER);m.bgf=600;
  for(const key of Object.keys(m))if(typeof m[key]==='boolean')m[key]=true;
  for(const t of MUSTER.tasks)for(const c of [t.gewerk,...(t.fuer||[])])if(c&&!m.gewerke.has(c))m.gewerke.set(c,{cent:0n,anzahl:0,offen:0});
  const frei=C.parseNonWorkingDates(B.weihnachtspause(2026,2028)).dates;
  const {state}=B.erzeugen({muster:MUSTER,merkmale:m,katalog:k,baubeginn:'2027-10-11',frei,core:C,projekt:{number:'T-08',name:'Testvilla'},heute:'2026-12-08'});
  return {id:'bz-voll',owner_id:ICH,project_id:'p-8',project_number:'T-08',project_name:'Testvilla',phase:'LPH8',template_version:'0.1',
    updated_at:'2026-12-08T08:00:00Z',server_revision:1,is_archived:false,state};
}
const lph5={id:'tp-5',owner_id:ICH,project_id:'p-8',phase:'LPH5',is_archived:false,server_revision:1,
  state:{project:{phase:'LPH5'},groups:[],tasks:[{id:'m07',type:'milestone',name:'M07 · Ausführungsplanung zur Ausgabe bereit',start:'2027-02-26',end:'2027-02-26'}]}};
const attrappe=instanzen=>`(function(){
  const rows={office_members:[{user_id:'${ICH}',email:'t@fixture.invalid',display_name:'Test Leitung',role:'projektleiter',is_active:true,must_change_password:false}],
    office_terminplan_instances:${JSON.stringify(instanzen)},office_projects:[{id:'p-8',number:'T-08',name:'Testvilla',projektleiter_id:'${ICH}'}],
    office_project_members:[{user_id:'${ICH}'}],office_kosten_instances:[{id:'kb-1',updated_at:'2026-12-01T10:00:00Z',state:${JSON.stringify(kbState)}}],office_gewerke:[]};
  let rev=1;window.__geschrieben=[];window.__gespeichert=null;
  function builder(table){let single=false,art='select',daten=null;const q={};
    ['select','eq','neq','in','is','lt','lte','gt','gte','order','limit','range','match','not','or','filter','contains'].forEach(k=>q[k]=()=>q);
    ['insert','upsert','delete'].forEach(k=>q[k]=()=>{window.__geschrieben.push(table+':'+k);art=k;return q});
    q.update=x=>{window.__geschrieben.push(table+':update');art='update';daten=x;return q};
    q.single=()=>{single=true;return q};q.maybeSingle=()=>{single=true;return q};
    q.then=(ok,bad)=>{
      if(art==='update'&&table==='office_terminplan_instances'){rev++;window.__gespeichert=daten;return Promise.resolve({data:[{id:'bz-1',server_revision:rev}],error:null}).then(ok,bad)}
      const r=rows[table]||[];return Promise.resolve({data:single?(r[0]||null):r,error:null}).then(ok,bad)};
    return q}
  const session={access_token:'fake',user:{id:'${ICH}',email:'t@fixture.invalid'},expires_at:Math.floor(Date.now()/1000)+3600};
  const client={auth:{getSession:async()=>({data:{session},error:null}),getUser:async()=>({data:{user:session.user},error:null}),
      onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},
    from:builder,rpc:async()=>({data:null,error:null}),functions:{invoke:async()=>({data:null,error:null})},
    storage:{from:()=>({upload:async()=>({error:null}),remove:async()=>({error:null}),createSignedUrl:async()=>({data:null,error:null})})},
    channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){}};
  window.supabase={createClient:()=>client};
})();`;
const fake=attrappe([plan,lph5]);
async function oeffne(seite,viewport={width:1440,height:900},body=fake){
  const ctx=await browser.newContext({viewport});
  const page=await ctx.newPage();const fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  await fensterJa(page);
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.goto(`http://localhost:${server.address().port}/${seite}`);
  return {ctx,page,fehler};
}

test('Bauzeitenplan im Terminplan: Entwurf freigeben, Hinweise zum Bauablauf, Gewerke, Ausführung',async()=>{
  const {ctx,page,fehler}=await oeffne('terminplan.html?id=bz-1');
  try{
    await page.waitForFunction(()=>/Bearbeitung/.test(document.querySelector('#officeMode')?.textContent||''));
    assert.match(await page.locator('#officePlanLabel').textContent(),/Bauzeitenplan/);
    const leiste=page.locator('#bzLeiste');
    await leiste.locator('.bz-entwurf').waitFor();
    assert.match(await leiste.textContent(),/Entwurf.*Noch nicht in den Fristen des Teams und nicht in Pages/s);
    assert.match(await leiste.textContent(),/Aus der Kostenberechnung vom 01\.12\.2026 · Ausführung ×1,22/);
    // Abgleich mit der Kostenberechnung: Abbruch stand beim Anlegen darin und fehlt jetzt.
    await page.waitForFunction(()=>/seitdem geändert, siehe Hinweise/.test(document.querySelector('#bzLeiste')?.textContent||''));
    assert.ok(await page.locator('.row.task .gw-chip').count()>15,'Kürzel der Gewerke in der Tabelle');
    assert.equal(await page.locator('#legendBau').isVisible(),true,'Legende «Ausführung»');
    // Vergabe, Bemusterung und Lieferzeiten sind zugeklappt.
    assert.equal(await page.locator('.row.task',{hasText:'Vergabe Fenster und Außentüren'}).count(),0);
    assert.ok(await page.locator('.row.group',{hasText:'Vergabe, Bemusterung und Lieferzeiten'}).count()===1);
    // Hinweise zum Bauablauf; «Zeigen» wählt den Vorgang.
    const knopf=leiste.locator('[data-bz="hinweise"]');
    assert.match(await knopf.textContent(),/Bauablauf: \d+ Hinweis/);
    await knopf.click();
    await leiste.locator('.bz-liste li').first().waitFor();
    assert.match(await leiste.locator('.bz-liste').textContent(),/Winter/);
    assert.match(await leiste.locator('.bz-liste li').first().textContent(),/^Kostenberechnung: AR · .+ ist dort nicht mehr enthalten; die Vorgänge des Gewerks prüfen\./);
    await leiste.locator('.bz-liste [data-bz="zeigen"]').first().click();
    await page.locator('.row.selected').waitFor();
    await foto(page,'bauzeitenplan-entwurf');
    // Freigeben: gespeichert über die Revision, danach «Freigegeben am …».
    await leiste.locator('[data-bz="freigeben"]').click();
    await page.waitForFunction(()=>window.__gespeichert?.state?.project?.entwurf===false);
    assert.match(await leiste.textContent(),/Freigegeben am \d\d\.\d\d\.\d{4}/);
    const gespeichert=await page.evaluate(()=>window.__gespeichert.state.project);
    assert.equal(gespeichert.standLabel,'Freigegeben');assert.match(gespeichert.freigegeben.am,/^\d{4}-\d{2}-\d{2}$/);
    // Der Dialog eines Vorgangs zeigt beim Bauzeitenplan das Gewerk.
    await page.locator('.row.task',{hasText:'Fenster und Außentüren montieren'}).dblclick();
    assert.equal(await page.locator('#taskGewerkField').isVisible(),true);
    assert.equal(await page.locator('#taskGewerk').inputValue(),'FE');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Bauherren-Ansicht: Ablauf nach Monaten, Meilensteine, Entscheidungen, Mittelabfluss; auf dem iPhone ohne Querscrollen',async()=>{
  for(const viewport of [{width:1440,height:1000},{width:390,height:844}]){
    const {ctx,page,fehler}=await oeffne('bauablauf.html?id=bz-1',viewport);
    try{
      await page.locator('h1',{hasText:'T-08 · Testvilla'}).waitFor();
      assert.match(await page.locator('.ba-meta').textContent(),/Entwurf, noch nicht freigegeben/);
      assert.equal(await page.locator('svg.ba-svg').count(),4,'Ablauf, Entscheidungen, Terminentwicklung und Mittelabfluss');
      const kette=page.locator('section',{hasText:'Von Ihrer Entscheidung bis zum Einbau'}).first();assert.match(await kette.locator('.ba-naechste').innerText(),/^(Als Nächstes|Noch offen): .+/);assert.ok(await kette.locator('svg .ba-einbau').count()>=6);assert.equal(await kette.locator('svg .ba-raute').count(),await page.locator('.ba-zwei section',{hasText:'Ihre Entscheidungen'}).locator('tbody tr').count());
      // Terminentwicklung: vier Meilensteine, zwei Basispläne und heute, Verschiebung in Kalendertagen.
      const trend=page.locator('section',{hasText:'Terminentwicklung'});
      assert.deepEqual(await trend.locator('.ba-leg').allTextContents(),['Baubeginn','Richtfest','Gebäude dicht','Übergabe']);
      assert.equal(await trend.locator('tbody tr').count(),4);
      assert.match(await trend.locator('tbody tr').nth(1).textContent(),/Vergabe Rohbau/);
      assert.match(await trend.locator('tr.ba-summe').textContent(),/Verschiebung seit dem ersten Basisplan±0 KT±0 KT±0 KT±0 KT/);
      const ablauf=await page.locator('svg.ba-svg').first().textContent();
      for(const s of ['Gesamtablauf','Ausführungsplanung (LPH 5)','Vergabe und Bemusterung','Bauzeit','Erdarbeiten und Rohbau','Innenausbau','Baubeginn','Richtfest'])
        assert.ok(ablauf.includes(s),s);
      const entsch=page.locator('.ba-zwei section',{hasText:'Ihre Entscheidungen'}).locator('tbody tr');
      assert.ok(await entsch.count()>=6);
      assert.match(await entsch.first().textContent(),/bis \d\d\.\d\d\.\d{4}/);
      const ma=page.locator('section',{hasText:'Voraussichtlicher Mittelabfluss'});
      assert.ok(await ma.locator('tbody tr').count()>=8,'Monate des Mittelabflusses');
      assert.match(await ma.textContent(),/brutto mit 19 % Umsatzsteuer: 1\.588\.650 €/);
      const breit=await page.evaluate(()=>document.scrollingElement.scrollWidth-document.scrollingElement.clientWidth);
      assert.ok(breit<=1,'quer scrollbar um '+breit+' px');
      await foto(page,'bauablauf-'+viewport.width);
      assert.deepEqual(fehler,[]);
    }finally{await ctx.close()}
  }
});

// Anlegen im Office (app/office-projects.js): Muster «Bauzeitenplan», Baubeginn nach dem Meilenstein eines anderen
// Plans, Zuschnitt aus der Kostenberechnung, laufende Vergabe aus einem Kostenvergleich, Entwurf. Attrappe der App.
test('Anlegen: Baubeginn nach Meilenstein, Zuschnitt aus der Kostenberechnung, Entwurf',async()=>{
  const P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const ctx=await browser.newContext({viewport:{width:1440,height:900}});
  const page=await ctx.newPage();const fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  try{
    await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',
      body:fs.readFileSync(new URL('./fixtures/fake-supabase.js',import.meta.url),'utf8')}));
    await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
    await page.addInitScript(({P,MUSTER,kbState})=>{
      window.__fakeLive=['office_terminplan_instances'];
      window.__fakeRows={office_projects:[{id:P,number:'T-08',name:'Testvilla',status:'aktiv',projektleiter_id:null}],
        isabella_projects:[{id:P,client_key:P,name:'Testvilla',number:'T-08',archived:false}],
        office_project_members:[{project_id:P,user_id:'11111111-1111-4111-8111-111111111111'}],
        office_terminplan_templates:[{id:'tpl-8',phase:'LPH8',version:'0.1',title:'Muster-Bauzeitenplan',state:MUSTER}],
        office_terminplan_instances:[{id:'tp-5',project_id:P,phase:'LPH5',is_archived:false,updated_at:'2026-12-01T08:00:00Z',
          state:{project:{phase:'LPH5'},groups:[],tasks:[{id:'m07',type:'milestone',name:'M07 · Ausführungsplanung zur Ausgabe bereit',start:'2027-03-30',end:'2027-03-30'},{id:'m90',type:'milestone',name:'Maßnahmenbeginn · Baustellenbeginn',start:'2027-04-12',end:'2027-04-12'}]}}],
        office_kosten_instances:[{id:'kb-1',updated_at:'2026-12-01T10:00:00Z',state:kbState}],office_gewerke:[],
        office_kostenvergleiche:[{titel:'Fenster',state:{bieter:[{name:'A'},{name:'B'}],vergabe:{bieter:''},stand:'2026-11-19'}}]};
    },{P,MUSTER,kbState});
    await page.goto(`http://localhost:${server.address().port}/app/#section=tools`);
    await page.waitForFunction(()=>!!window.TBA_OFFICE_PROJECTS?.openNewPlan);
    await page.evaluate(P=>window.TBA_OFFICE_PROJECTS.openNewPlan(P,{onCreated:id=>{window.__neu=id}}),P);
    const form=page.locator('#officeCreatePlanForm');
    await form.waitFor();
    await form.locator('select[name="template"]').selectOption('tpl-8');
    // Die Module und die Daten des Projekts sind geladen: Anker, Zuschnitt, Weihnachtspause.
    await page.locator('#officePlanAnkerOption').waitFor({state:'visible'});
    assert.equal(await page.locator('#officePlanStartLabel').textContent(),'Baubeginn');
    assert.equal(await form.locator('input[name="ausKosten"]').isChecked(),true);
    assert.match(await form.locator('[name="extraDays"]').inputValue(),/24\.12\.\d{4}–06\.01\.\d{4}/);
    // Der Terminplan der Planung nennt den Baubeginn selbst: Er ist vorgewählt, am selben Tag. Ein anderer Meilenstein schlägt wieder 40 AT vor.
    assert.equal(await form.locator('select[name="anker"]').inputValue(),'tp-5:m90');
    assert.equal(await form.locator('input[name="ankerAT"]').inputValue(),'0');
    assert.equal(await form.locator('input[name="start"]').inputValue(),'2027-04-12');
    await form.locator('select[name="anker"]').selectOption('tp-5:m07');
    assert.equal(await form.locator('input[name="ankerAT"]').inputValue(),'40');
    // M07 am 30.03.2027 + 40 Arbeitstage (Ostern, 1. Mai, Himmelfahrt, Pfingsten, Fronleichnam frei) = 28.05.2027.
    assert.equal(await form.locator('input[name="start"]').inputValue(),'2027-05-28');
    assert.equal(await form.locator('input[name="start"]').isDisabled(),true);
    const vorschau=await page.locator('#officeCreatePlanPreview').textContent();
    assert.match(vorschau,/Vorgänge und Meilensteine · \d+ Gewerke aus der Kostenberechnung \(Ausführung ×1,22 für 600 m² BGF\) · Vergabe läuft: FE · Baubeginn 28\.05\.2027 · Fertigstellung \d\d\.\d\d\.\d{4} · Übergabe/);
    assert.match(vorschau,/erste Entscheidung der Bauherrschaft bis \d\d\.\d\d\.\d{4}/);
    await form.locator('button[type="submit"]').click();
    await page.waitForFunction(()=>!!window.__neu);
    const neu=await page.evaluate(()=>window.__writes.find(w=>w.table==='office_terminplan_instances'&&w.op==='insert').value);
    assert.equal(neu.phase,'LPH8');assert.equal(neu.source,'kostenberechnung');assert.equal(neu.template_id,'tpl-8');
    const pr=neu.state.project;
    assert.deepEqual([pr.entwurf,pr.planArt,pr.standLabel,pr.baubeginn,pr.start],[true,'bauzeitenplan','Entwurf','2027-05-28','2027-03-30'],'beginnt mit dem Meilenstein');
    assert.deepEqual(pr.anker,{planId:'tp-5',taskId:'m07',lagAT:40,label:'LPH 5 · M07 · Ausführungsplanung zur Ausgabe bereit'});
    assert.equal(pr.ausKostenberechnung.id,'kb-1');
    const by=new Map(neu.state.tasks.map(t=>[t.id,t]));
    assert.equal(by.get('v_FE').status,'In Bearbeitung','Vergabe Fenster läuft (Kostenvergleich mit Angeboten)');
    assert.ok(!neu.state.tasks.some(t=>t.gewerk==='AZ'),'kein Aufzug ohne Aufzug in der Kostenberechnung');
    assert.equal(by.get('m101').start,'2027-05-28');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

// PDF des Bauzeitenplans (Gari, 09.12.2026: «que aparezca en el formato que debe ser para que se lea bien todo … si se
// ocupa un formato como A1, hazlo»): A1 quer statt A2 auf 48 %, nichts verkleinert, Spalten so breit wie ihre Texte,
// Kalenderwochen statt unlesbarer Tage, Namen neben den Balken.
test('PDF: Bauzeitenplan in A1 quer, lesbar ohne Verkleinern',{skip:process.env.SAFARI&&'ein PDF druckt nur Chromium ohne Fenster'},async()=>{
  const voll=vollerPlan();
  const {ctx,page,fehler}=await oeffne('terminplan.html?id=bz-voll',undefined,attrappe([voll]));
  try{
    await page.waitForFunction(()=>/Bearbeitung/.test(document.querySelector('#officeMode')?.textContent||''));
    await page.evaluate(()=>{window.print=()=>{}});
    await page.evaluate(()=>document.getElementById('printBtn').click());
    const info=await page.evaluate(()=>{
      const s=document.getElementById('printSheet');
      return {format:s.dataset.format,seite:document.getElementById('printPageStyle').textContent,
        zeilen:document.querySelectorAll('#printLeftBody .print-left-row').length,
        tage:document.getElementById('printDays').classList.contains('aus'),wochen:document.getElementById('printWeeks').classList.contains('aus'),
        schrift:s.style.getPropertyValue('--p-schrift'),namen:document.querySelectorAll('#printSheet svg text').length,
        legende:document.getElementById('printLegende').textContent};
    });
    assert.equal(info.format,'A1');
    assert.match(info.seite,/@page\{size:841mm 594mm;margin:8mm\}/);
    assert.equal(info.zeilen,voll.state.tasks.length+voll.state.groups.length,'alle Zeilen');
    assert.ok(info.zeilen>120,'voller Plan: '+info.zeilen);
    assert.equal(info.tage,true,'keine Tageszeile bei mehr als einem Jahr');
    assert.equal(info.wochen,false,'Kalenderwochen');
    assert.ok(parseFloat(info.schrift)>=7,'Schrift '+info.schrift);
    assert.equal(info.namen,voll.state.tasks.length,'jeder Vorgang mit Namen neben dem Balken');
    // Ein weißer Rand um die Schrift schriebe jeden Namen zweimal ins PDF; Suchen und Kopieren ginge nicht (23.12.2026).
    assert.equal(await page.locator('#printSheet svg text[stroke]').count(),0,'Namen ohne Rand, auf einem weißen Streifen');
    assert.match(info.legende,/Architektur.*Ausführung.*Meilenstein/);
    // Druckansicht in der Größe der bedruckbaren Fläche von A1 quer (841 × 594 mm, Rand 8 mm).
    const mm=96/25.4;
    await page.setViewportSize({width:Math.round((841-16)*mm),height:Math.round((594-16)*mm)});
    await page.emulateMedia({media:'print'});
    const m=await page.evaluate(()=>{
      const s=document.getElementById('printSheet').getBoundingClientRect();
      const namen=[...document.querySelectorAll('#printLeftBody .print-name')];
      return {hoehe:s.height,breite:s.width,abgeschnitten:namen.filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.textContent).slice(0,3),
        fs:getComputedStyle(document.querySelector('#printLeftBody .print-left-row.task > div')).fontSize};
    });
    assert.ok(m.hoehe<=(594-16)*mm,'passt auf eine Seite: '+(m.hoehe/mm).toFixed(1)+' mm');
    assert.ok(Math.abs(m.breite-(841-16)*mm)<2,'volle Breite: '+(m.breite/mm).toFixed(1)+' mm');
    assert.deepEqual(m.abgeschnitten,[],'kein Vorgangsname abgeschnitten');
    assert.ok(parseFloat(m.fs)>=9.3,'mindestens 7 pt: '+m.fs);
    const pdf=await page.pdf({preferCSSPageSize:true,printBackground:true});
    const text=pdf.toString('latin1');
    const box=text.match(/\/MediaBox\s*\[\s*0 0 ([\d.]+) ([\d.]+)\s*\]/);
    assert.ok(box&&Math.abs(Number(box[1])-2383.9)<1.5&&Math.abs(Number(box[2])-1683.8)<1.5,'A1 quer: '+(box?box[1]+' × '+box[2]:'?'));
    assert.equal((text.match(/\/Type\s*\/Page\b/g)||[]).length,1,'eine Seite');
    if(process.env.BAU_FOTOS)fs.writeFileSync(path.join(process.env.BAU_FOTOS,'bauzeitenplan-a1.pdf'),pdf);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
