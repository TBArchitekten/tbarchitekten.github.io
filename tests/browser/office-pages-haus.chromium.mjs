// Chromium: das Haus in Pages (29.12.2026): die Bauherrschaft dreht es, geht Geschoss für Geschoss hinein und sieht, wo eine vorgelegte Entscheidung an ihm steckt. Haus,
// Preise und Produkte sind erfunden (fixtures/pages-haus.mjs, modell-verbund.mjs); die Tür ist nachgebaut, mit ihren echten Regeln. Kein Netz, keine Produktion.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createRequire} from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {filtern,entscheidungenAus,dateiFreigegeben,bereichAn} from '../../supabase/functions/pages-tuer/logik.mjs';
import {hausWo} from '../../supabase/functions/pages-tuer/haus.mjs';
import {pagesHaus} from '../fixtures/pages-haus.mjs';
import * as F from '../fixtures/modell-verbund.mjs';
import {seite,grund,GUT,ZWEI,ORT,P,ICH,MODELLDATEI} from './fixtures/modell-seite.mjs';
const require=createRequire(import.meta.url),A=require('../../modell-ansicht.js'),V=require('../../modell-verbund.js'),B=require('../../modell-belaege.js'),root=fileURLToPath(new URL('../../',import.meta.url)),fake=fs.readFileSync(new URL('./fixtures/fake-supabase-pages.js',import.meta.url),'utf8');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2'},paket=n=>{for(const o of [path.join(root,'node_modules'),...(process.env.NODE_PATH||'').split(path.delimiter)])if(o&&fs.existsSync(path.join(o,n)))return path.join(o,n);throw Error('fehlt: '+n)};
const server=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const file=path.join(root,p);if(!file.startsWith(root)){res.writeHead(403);res.end();return}fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)})}).listen(0);
const HAUS=pagesHaus(),browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
test.after(async()=>{await browser.close();server.close()});
const FOTOS=process.env.FOTOS,PID='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',MID='77777777-7777-4777-8777-777777777777',DOK='d1',glatt=t=>t.replace(/\s+/g,' ').trim(),CORS={'access-control-allow-origin':'*'};
// Vorgelegt sind die Fassade, die Türen im Haus und die Beläge; was sonst in der Liste steht, bleibt im Büro.
const vor=(z,mehr={})=>({...z,dokument_id:DOK,daten:{...z.daten,status:'vorgelegt',...mehr}}),nur=z=>({...z,dokument_id:DOK});
const INNEN={id:'e7',nr:12,dokument_id:DOK,daten:{thema:'Türen im Haus',frage:'Weiß lackiert oder Eiche?',status:'vorgelegt',empfehlung:'A',kostenbezug:'KG 344',optionen:[{id:'A',text:'Weiß lackiert'},{id:'B',text:'Eiche',produkt_id:F.pr(1)}]}};
const ZEILEN=[...F.ENTSCHEIDUNGEN.map(nur),INNEN,...F.BELAEGE.map(z=>vor(z))],PRODUKTE=[...F.PRODUKTE,...F.BODENPRODUKTE];
const pub={veroeffentlicht:true,fuer_bauherr:true,fuer_fachplanung:true};
function tuer({medium={},bereiche={},zeilen=ZEILEN,sicht='bauherr'}={}){
  const m={id:MID,art:'modell',titel:'Haus',datei_id:'f1',datum:'2026-12-20',stand_id:null,sortierung:0,...pub,...medium},seite={titel:'Haus am Hang',ort:'Starnberg',phase:'LPH 3',bereiche:{entscheidungen:true,...bereiche},kontakt:{},links:[],startbilder:[]};
  const fotos=new Map(PRODUKTE.map(p=>[p.id,{farbe:p.farbe||null,bild:p.id===F.pr(3)?'https://files.example.org/laerche.svg':p.id===F.pr(7)?'https://files.example.org/fliese.svg':null}]));
  return b=>{
    if(b.aktion==='projekte')return {konto:sicht==='buero'?'office':'pages',wer:'Ana Muster',projekte:[{id:PID,titel:seite.titel,phase:seite.phase}],ohne_seite:0};
    const frei=dateiFreigegeben({sicht,seite,art:'medium',eintrag:m,staende:[]});
    if(b.aktion==='datei')return frei&&b.id===MID?{url:'https://files.example.org/haus.glb',name:'Haus.glb'}:{status:404,error:'not_found'};
    if(b.aktion==='haus'){if(!frei||b.id!==MID)return {status:404,error:'not_found'};if(!bereichAn(seite,'entscheidungen',sicht))return {strategien:[],entscheidungen:{}};return hausWo({ansicht:HAUS.ansicht,zeilen,offen:zeilen.filter(z=>z.daten.status==='vorgelegt').map(z=>z.id),kobe:F.kostenberechnung(HAUS.mengen),produkte:PRODUKTE},{V,B})}
    const f=filtern({sicht,seite,medien:[m]});
    return {sicht,bearbeiten:sicht==='buero',projekt:{id:PID,nummer:'2701',name:'Haus am Hang'},seite,termine:null,terminplan:null,fragen:[],...f,medien:f.medien.map(x=>({...x,datei:{name:'Haus 2026-12-20.glb',typ:'model/gltf-binary',groesse:HAUS.bytes.length}})),
      entscheidungen:entscheidungenAus({sicht,seite,dokumente:[{id:DOK,art:'entscheidungsliste'}],zeilen,heute:'2026-12-29',fotos})};
  };
}
const SVG={laerche:'#a8713f',fliese:'#7a8288'};
async function auf(o={},{breite=1360,hoehe=860,ohne3d=false,hash=''}={}){
  const ctx=await browser.newContext({viewport:{width:breite,height:hoehe},hasTouch:breite<500,timezoneId:'Europe/Berlin'}),page=await ctx.newPage(),fehler=[],aufrufe=[],antwort=tuer(o);page.on('pageerror',e=>fehler.push(e.message));
  await page.addInitScript(b=>{if(b)window.__officeSitzung={access_token:'office-token',user:{id:'u-office',email:'anna@example.org',user_metadata:{}}};else window.__pagesSitzung={access_token:'pages-token',user:{id:'u1',email:'ana@example.org',user_metadata:{}}}},o.sicht==='buero');
  if(ohne3d)await page.addInitScript(()=>{const alt=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...x){return /webgl/.test(t)?null:alt.call(this,t,...x)}});
  await ctx.route(/cdn\.jsdelivr\.net/,r=>{const u=new URL(r.request().url()).pathname;if(u.includes('@supabase'))return r.fulfill({contentType:'text/javascript',body:fake});const m=/\/npm\/(three)@[\d.]+\/(.*)$/.exec(u);return m?r.fulfill({contentType:'text/javascript',headers:CORS,body:fs.readFileSync(path.join(paket(m[1]),m[2]))}):r.abort()});
  await ctx.route(/functions\/v1\/pages-tuer/,async r=>{const b=JSON.parse(r.request().postData()||'{}');aufrufe.push(b);const {status=200,...a}=antwort(b);await r.fulfill({status,contentType:'application/json',body:JSON.stringify(a)})});
  await ctx.route(/files\.example\.org/,r=>{const n=/([a-z]+)\.(glb|svg)$/.exec(new URL(r.request().url()).pathname);return n?.[2]==='glb'?r.fulfill({contentType:'model/gltf-binary',headers:CORS,body:Buffer.from(HAUS.bytes)}):r.fulfill({contentType:'image/svg+xml',headers:CORS,body:'<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="'+(SVG[n?.[1]]||'#ccc')+'"/></svg>'})});
  await page.goto('http://localhost:'+server.address().port+'/pages/'+hash);await page.waitForSelector('#app:not(.hidden)');
  const farbe=n=>page.evaluate(async([r,g,q])=>{const c=document.querySelector('.mo-3d');if(!c)return 0;const h=document.createElement('canvas'),b=await createImageBitmap(c);h.width=b.width;h.height=b.height;const x=h.getContext('2d');x.drawImage(b,0,0);const d=x.getImageData(0,0,h.width,h.height).data,v=(a,b)=>a/Math.max(1,b);let z=0;
    // Licht macht dieselbe Farbe heller oder dunkler; das Verhältnis ihrer Anteile bleibt.
    for(let i=0;i<d.length;i+=16){const m=Math.max(d[i],1);if(d[i]<250&&Math.abs(v(d[i+1],m)-g/r)<.05&&Math.abs(v(d[i+2],m)-q/r)<.05)z++}return z/(d.length/16)},n);
  return {ctx,page,fehler,aufrufe,farbe,bis:async(n,f)=>{for(let i=0;i<60;i++){if(f(await farbe(n)))return true;await page.waitForTimeout(80)}return false},foto:n=>FOTOS?page.screenshot({path:path.join(FOTOS,n+'.png')}):null,
    modell:async()=>{await page.evaluate(()=>{location.hash='modell'});await page.locator('.hs .mo-3d').waitFor()},frage:t=>page.locator('.hs-frage',{hasText:t}),oeffne:async t=>{await page.locator('.hs-frage h2 button',{hasText:t}).click()},schilder:async()=>(await page.locator('.mo-schilder span:visible').allInnerTexts()).map(glatt).sort()};
}
const HOLZ=[0xa8,0x71,0x3f],KLINKER=[0x8c,0x4a,0x38];

test('Die Bauherrschaft sieht das Haus, geht hinein und sieht die Varianten der Fassade an ihm; von dort zur Entscheidung und zurück',async()=>{
  const s=await auf(),{page}=s;
  try{
    await s.modell();await page.locator('.hs-wahl:not([hidden])').waitFor();await s.foto('pages-haus');
    assert.deepEqual((await page.locator('.hs-leiste button').allInnerTexts()).map(glatt),['Ganzes Haus','1. OG','EG','Von oben']);
    assert.deepEqual((await page.locator('.hs-frage h2').allInnerTexts()).map(glatt),['Bodenbeläge','Fassade bis 22.01.2027','Türen im Haus'],'nur, was vorgelegt ist');
    // Die Empfehlung steht zuerst am Haus, in der Farbe ihres Materials; eine andere Variante mit einem Tippen
    assert.ok(await s.farbe(HOLZ)<.002);await s.oeffne('Fassade');assert.ok(await s.bis(HOLZ,x=>x>.05),'die Lärche steht an der Fassade');await s.foto('pages-haus-fassade');
    assert.deepEqual((await page.locator('.hs-frage.auf li').allInnerTexts()).map(glatt),['Kalkputz Variante A','Lärchenschalung Variante B · Empfehlung des Büros','Klinker Variante C']);
    await page.locator('.hs-frage.auf li button',{hasText:'Klinker'}).click();assert.ok(await s.bis(KLINKER,x=>x>.05));assert.equal(await page.locator('.hs-frage.auf li button[aria-pressed=true]').innerText().then(glatt),'Klinker Variante C');assert.equal(await page.evaluate(()=>document.activeElement?.dataset?.wert),'C','der Knopf behält den Fokus');
    // Türen liegen im Haus: Der Rest tritt zurück.
    await s.oeffne('Türen im Haus');await page.waitForFunction(()=>document.querySelector('.hs-frage.auf h2')?.innerText.includes('Türen'));assert.ok(await s.bis(KLINKER,x=>x<.002));await s.foto('pages-haus-innen');
    // Zur Entscheidung, dort das Foto, und zurück ans Haus
    await s.oeffne('Fassade');await page.locator('.hs-frage.auf [data-hs=zur]').click();await page.locator('#ev-e1').waitFor();await page.waitForFunction(()=>document.activeElement?.id==='ev-e1');assert.deepEqual([await page.locator('#ev-e1 .ev-bild').count(),await page.locator('#ev-e1 .ev-bild img').count(),await page.locator('#ev-e7 .ev-bild').count()],[3,1,0],'die Lärche hat ein Foto, Putz und Klinker ihre Farbe; ohne jedes Foto bleibt es bei Worten');assert.ok(await page.locator('#ev-e1').evaluate(e=>e.getBoundingClientRect().top)>=60,'nicht unter der Kopfzeile');await s.foto('pages-entscheidung');
    await page.locator('#ev-e7 [data-am-haus]').click();await page.locator('.hs-frage.auf h2',{hasText:'Türen im Haus'}).waitFor();assert.equal(await page.locator('.hs .mo-3d').count(),1);assert.equal(s.aufrufe.filter(b=>b.aktion==='datei').length,1,'das Haus lädt nur einmal');
    assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Ein Geschoss von oben: Räume mit Namen und Fläche, die Bodenbeläge je Strategie in ihrer Farbe',async()=>{
  const s=await auf(),{page}=s;
  try{
    await s.modell();await page.locator('.hs-leiste button',{hasText:'EG'}).click();await page.waitForFunction(()=>document.querySelectorAll('.mo-schilder span:not([hidden])').length===3);assert.deepEqual(await s.schilder(),['Flur 16,3 m²','Küche 15,1 m²','Wohnen 33 m²']);await s.foto('pages-eg');
    // Die Beläge führen in das Geschoss mit der größten Fläche.
    await s.oeffne('Bodenbeläge');assert.deepEqual((await page.locator('.hs-frage.auf .umschalter button').allInnerTexts()).map(glatt),['Strategie A','Strategie B']);assert.deepEqual((await page.locator('.hs-frage.auf li').allInnerTexts()).map(glatt),['B1 · Diele Eiche 98 m²','B2 · Feinsteinzeug 31 m²']);
    const eiche=[0xc3,0x9a,0x63],terrazzo=[0xd8,0xd2,0xc4];assert.ok(await s.bis(eiche,x=>x>.04));await s.foto('pages-belaege');
    await page.locator('.hs-frage.auf .umschalter button',{hasText:'Strategie B'}).click();assert.ok(await s.bis(terrazzo,x=>x>.04));assert.deepEqual((await page.locator('.hs-frage.auf li').allInnerTexts()).map(glatt),['B1 · Terrazzo 65 m²','B3 · Teppich 33 m²']);
    // Ein Belag allein, auch im anderen Geschoss
    await page.locator('.hs-frage.auf li button',{hasText:'Teppich'}).click();await page.waitForFunction(()=>[...document.querySelectorAll('.mo-schilder span:not([hidden])')].some(x=>x.innerText.includes('Schlafen')));assert.equal(await page.locator('.hs-leiste button[aria-pressed=true]').innerText(),'1. OG');assert.ok(await s.bis([0x6f,0x7f,0x94],x=>x>.03));
    // Zurück zum ganzen Haus: keine Schilder mehr
    await page.locator('.hs-leiste button',{hasText:'Ganzes Haus'}).click();await page.waitForFunction(()=>!document.querySelectorAll('.mo-schilder span:not([hidden])').length);assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Am Telefon: das Haus über die ganze Breite, die Fragen darunter, nichts ragt hinaus; ohne 3D bleibt die Liste',async()=>{
  const s=await auf({},{breite:390,hoehe:844}),{page}=s;
  try{
    await s.modell();await page.locator('.hs-wahl:not([hidden])').waitFor();const b=await page.locator('.hs-bild').boundingBox();assert.ok(b.x<=.5&&b.width>=389,'ganze Breite');assert.ok(b.height<844*.62,'darunter bleibt Platz zum Rollen');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await s.oeffne('Fassade');assert.ok(await s.bis(HOLZ,x=>x>.04));for(const h of await page.locator('.hs button').evaluateAll(l=>l.map(e=>e.getBoundingClientRect().height)))assert.ok(h>=32);await s.foto('pages-telefon');assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
  const o=await auf({},{ohne3d:true});
  try{await o.page.locator('#tabs a',{hasText:'Modell'}).click();await o.page.locator('.hs-warten',{hasText:'Dieses Gerät zeigt kein 3D.'}).waitFor();await o.oeffne('Fassade');assert.equal(await o.page.locator('.hs-frage.auf li').count(),3);assert.deepEqual(o.fehler,[])}finally{await o.ctx.close()}
});

test('Was niemand freigegeben hat, sieht niemand: kein Haus, keine Entscheidungen; das Büro schaltet beides in der Seite',async()=>{
  const zu=await auf({medium:{veroeffentlicht:false}});
  try{assert.doesNotMatch(await zu.page.locator('#tabs').innerText(),/Modell/);assert.equal(zu.aufrufe.filter(b=>b.aktion==='haus').length,0)}finally{await zu.ctx.close()}
  // Sind die Entscheidungen nicht eingeschaltet, steht das Haus allein da.
  const ohne=await auf({bereiche:{entscheidungen:false}});
  try{await ohne.modell();await ohne.page.locator('.hs-leiste button',{hasText:'EG'}).waitFor();assert.equal(await ohne.page.locator('.hs-wahl').isHidden(),true);assert.equal(ohne.aufrufe.filter(b=>b.aktion==='haus').length,0);await ohne.foto('pages-haus-allein')}finally{await ohne.ctx.close()}
  const b=await auf({sicht:'buero',medium:{veroeffentlicht:false}}),{page}=b;
  try{
    await b.modell();assert.equal(await page.locator('#hausOben .schalter').count(),0);await page.locator('#bearbBtn').click();await page.locator('#hausOben .schalter').waitFor();assert.match(glatt(await page.locator('#hausOben').innerText()),/Das Haus vom 20\.12\.2026 nicht veröffentlicht veröffentlicht Bauherrschaft Fachplanung Von der Seite nehmen/);assert.equal(await page.locator('.hs .mo-3d').count(),1,'das Bild bleibt stehen');
    await page.locator('#hausOben .schalter input').first().check();await page.waitForFunction(()=>window.__schreiben?.some(x=>x.tabelle==='office_pages_medien'&&x.werte.veroeffentlicht===true));assert.deepEqual(b.fehler,[]);
  }finally{await b.ctx.close()}
});

/* Im Office: der Reiter «Stände». Der erste Stand liegt schon im Projekt. */
const buero=(mehr={},rolle='admin')=>({...grund([ORT],{minds_work_files:[MODELLDATEI],office_pages_seiten:[{project_id:P,titel:'Haus am Hang',bereiche:{}}],office_pages_medien:[],...mehr}),office_members:[{user_id:ICH,display_name:'Anna Beispiel',role:rolle,is_active:true}]});
const inhalt=(page,pfad)=>page.evaluate(async p=>{const b=new Uint8Array(await window.__blobs[p].arrayBuffer());let t='';for(let i=0;i<b.length;i+=8192)t+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(t)},pfad).then(t=>Buffer.from(t,'base64'));
test('Im Office legt die Projektleitung das Haus in Pages ab: leicht, ohne Kostengruppen und Typen; der nächste Stand ersetzt es und bleibt für dieselben sichtbar',async()=>{
  const s=await seite(buero(),{ablage:{'m/1':GUT}}),{page}=s;
  try{
    await page.locator('.mo-3d').waitFor();await s.reiter('Stände');await page.locator('[data-mo=pages-zeigen]').waitFor();assert.match(glatt(await page.locator('[data-inhalt]').innerText()),/In Pages Die Bauherrschaft kann das Haus im Browser ansehen/);
    // Wer es sieht, sagt ein Mensch; vorgeschlagen ist: noch niemand.
    await page.locator('[data-mo=pages-zeigen]').click();const d=page.locator('.tf-fenster');await d.waitFor();assert.deepEqual((await d.locator('.tf-zeile').allInnerTexts()).map(glatt),['Noch niemand erst selbst ansehen','Bauherrschaft','Bauherrschaft und Fachplanung']);assert.equal(await d.locator('input[name=wahl]').first().isChecked(),true);assert.match(await d.innerText(),/Nicht dabei: Preise, Kostengruppen, Bauteiltypen, Notizen und die IFC-Datei\./);await s.foto('office-in-pages');
    await d.locator('.tf-zeile',{hasText:/^Bauherrschaft$/}).click();await d.locator('[data-ja]').click();await s.melde('Das Haus steht in Pages.');
    const [m]=await s.db('office_pages_medien'),dateien=await s.db('minds_work_files'),f=dateien.find(x=>x.id===m.datei_id),ordner=await s.db('minds_work_folders');assert.deepEqual([m.art,m.datum,m.veroeffentlicht,m.fuer_bauherr,m.fuer_fachplanung],['modell','2026-12-20',true,true,false]);assert.deepEqual([f.name,f.mime_type,f.metadata.pages,f.metadata.ansicht.von],['Haus 2026-12-20.glb','model/gltf-binary',true,MODELLDATEI.id]);assert.deepEqual(ordner.map(o=>[o.name,o.parent_id??null]),[['Pages',null],['Modell',ordner[0].id]]);
    // In der Datei stehen Netze mit Nummern, Arten und Räume; was die Nummern bedeuten, bleibt an der Datei im Office.
    const b=await inhalt(page,f.storage_path),z=A.lies(b);assert.equal(b.length,f.size_bytes);assert.deepEqual(z.raeume.map(r=>r.name),['Wohnen','Küche','Flur','Schlafen','Kind']);assert.doesNotMatch(b.toString('latin1'),/AW-01|IW-01|Ziegel|"331"|"kg"|Wohnung 1|Muster/);assert.ok(f.metadata.ansicht.mengen.some(x=>x.kg==='331'&&x.typ==='AW-01'&&z.gruppen.some(g=>g.k===x.k&&g.art==='Wand')));
    assert.match(glatt(await page.locator('[data-inhalt]').innerText()),/In Pages Stand vom 20\.12\.2026, sichtbar für Bauherrschaft\. In Pages ansehen/);assert.equal(await page.locator('[data-mo=pages-zeigen]').count(),0,'dieser Stand steht schon da');
    // Der nächste Stand: Gezeigt wird erst, was im Projekt liegt.
    await s.waehle(ZWEI);await s.reiter('Stände');await page.locator('[data-inhalt]',{hasText:'Gezeigt wird ein Stand, der im Projekt liegt.'}).waitFor();await page.locator('[data-mo=ablegen]').click();await s.melde('Liegt im Projekt.');await page.locator('[data-mo=pages-zeigen]',{hasText:'Diesen Stand zeigen'}).click();await s.melde('Pages zeigt jetzt diesen Stand.');
    const [n]=await s.db('office_pages_medien'),da=await s.db('minds_work_files');assert.equal((await s.db('office_pages_medien')).length,1);assert.deepEqual([n.id,n.datum,n.veroeffentlicht,n.fuer_fachplanung],[m.id,'2027-01-15',true,false]);assert.notEqual(n.datei_id,m.datei_id);assert.equal(da.some(x=>x.id===f.id),false,'die alte Datei ist weg');assert.equal(await page.evaluate(p=>p in window.__blobs,f.storage_path),false);assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
  // Das Team sieht den Stand und kann ihn ansehen; ablegen kann, wer das Projekt leitet. Ohne Seite in Pages steht es da.
  const t=await seite(buero({office_pages_medien:[{id:MID,project_id:P,art:'modell',titel:'Haus',datei_id:'f1',datum:'2026-12-20',veroeffentlicht:false,fuer_bauherr:true,fuer_fachplanung:true}]},'member'),{ablage:{'m/1':GUT}});
  try{await t.page.locator('.mo-3d').waitFor();await t.reiter('Stände');await t.page.locator('[data-mo=pages-ansehen]').waitFor();assert.match(glatt(await t.page.locator('[data-inhalt]').innerText()),/Stand vom 20\.12\.2026, noch für niemanden sichtbar\./);assert.equal(await t.page.locator('[data-mo=pages-zeigen]').count(),0);await t.page.locator('[data-mo=pages-ansehen]').click();await t.page.waitForURL(/\/pages\/\?projekt=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa#modell$/)}finally{await t.ctx.close()}
  const o=await seite(buero({office_pages_seiten:[]}),{ablage:{'m/1':GUT}});
  try{await o.page.locator('.mo-3d').waitFor();await o.reiter('Stände');await o.page.locator('[data-inhalt]',{hasText:'Dieses Projekt hat noch keine Seite in Pages.'}).waitFor();assert.equal(await o.page.locator('[data-mo^=pages-]').count(),0);assert.deepEqual(o.fehler,[])}finally{await o.ctx.close()}
});
