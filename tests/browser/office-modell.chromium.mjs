// Chromium: das Modell aus Archicad (26.12.2026). Ein erfundenes Haus als IFC-Datei (fixtures/ifc-haus.mjs), gelesen mit dem echten web-ifc und gezeigt mit dem echten
// three.js aus node_modules; Supabase im Speicher nachgebaut. Kein Netz, keine Produktion. FOTOS=<Ordner> für Bilder.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {haus} from '../fixtures/ifc-haus.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'},require=createRequire(import.meta.url),I=require('../../kosten-import.js');
const paket=n=>{for(const o of [path.join(root,'node_modules'),...(process.env.NODE_PATH||'').split(path.delimiter)])if(o&&fs.existsSync(path.join(o,n)))return path.join(o,n);throw Error('fehlt: '+n)};
const server=http.createServer((req,res)=>{const file=path.join(root,decodeURIComponent(req.url.split('?')[0]));if(!file.startsWith(root)){res.writeHead(403);res.end();return}fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)})}).listen(0);
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
test.after(async()=>{await browser.close();server.close()});
const FOTOS=process.env.FOTOS,ICH='11111111-1111-4111-8111-111111111111',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',TEXTE=JSON.parse(fs.readFileSync(new URL('./fixtures/vorschriften-zahlen.json',import.meta.url),'utf8')),glatt=t=>t.replace(/\s+/g,' ').trim();
const ORT={project_id:P,schluessel:'ort',wert:{adresse:'Seestraße 12, 82319 Starnberg'}};
const grund=(angaben=[ORT],mehr={})=>({office_members:[{user_id:ICH,display_name:'Anna Beispiel',role:'member',is_active:true}],office_projects:[{id:P,number:'2701',name:'Haus am Hang',status:'aktiv'}],office_project_members:[{project_id:P,user_id:ICH}],office_projekt_angaben:angaben,minds_work_files:[],minds_work_folders:[],office_projektdokumente:[],office_projektdokument_zeilen:[],office_machbarkeiten:[],office_terminplan_instances:[],
  office_vorschriften:TEXTE.map(({teile,...v})=>({...v,angekuendigt:[],fassungen:[],teile_anzahl:teile.length,geprueft_am:'2026-12-28T04:10:00Z',fehler:null})),office_vorschrift_teile:TEXTE.flatMap(v=>v.teile.map((t,i)=>({vorschrift_id:v.id,...t,reihenfolge:i+1,gilt_ab:null,gilt_bis:null}))),...mehr});
const GUT=haus({}).ifc,SCHLECHT=haus({fehler:true}).ifc,ZWEI=haus({stand:2}).ifc,datei=(ifc,name='Haus am Hang.ifc')=>({name,mimeType:'application/octet-stream',buffer:Buffer.from(ifc)});
/* ablage: Dateien, die schon im Projekt liegen: {Pfad: IFC-Text} */
async function seite(db,{viewport={width:1360,height:860},adresse='modell.html?projekt='+P,ablage={},ohneNetz=false}={}){
  const ctx=await browser.newContext({viewport,hasTouch:viewport.width<500,timezoneId:'Europe/Berlin',acceptDownloads:true}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));await page.clock.install({time:new Date('2026-12-28T09:00:00+01:00')});await page.clock.resume();
  await ctx.route(/cdn\.jsdelivr\.net/,r=>{const u=new URL(r.request().url()).pathname;if(u.includes('@supabase'))return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8')});const m=/\/npm\/(three|web-ifc)@[\d.]+\/(.*)$/.exec(u);if(!m||ohneNetz)return r.abort();
    return r.fulfill({contentType:m[2].endsWith('.wasm')?'application/wasm':'text/javascript',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(path.join(paket(m[1]),m[2]))})});
  await ctx.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());await page.addInitScript(([d,a])=>{window.__db0=d;window.__namen=[];const klick=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download)window.__namen.push(this.download);return klick.call(this)};addEventListener('DOMContentLoaded',()=>{window.__blobs=Object.fromEntries(Object.entries(a).map(([k,t])=>[k,new Blob([t])]))})},[db,ablage]);
  await page.goto('http://localhost:'+server.address().port+'/'+adresse);
  // Wie viel vom Bild in einer Farbe leuchtet: ein Bauteil in Rot, Orange, Grün oder Blau
  const farbe=n=>page.evaluate(async n=>{const c=document.querySelector('.mo-3d'),h=document.createElement('canvas'),b=await createImageBitmap(c);h.width=b.width;h.height=b.height;const x=h.getContext('2d');x.drawImage(b,0,0);const d=x.getImageData(0,0,h.width,h.height).data;let z=0;for(let i=0;i<d.length;i+=16){const [r,g,q]=[d[i],d[i+1],d[i+2]];if(n==='rot'?r>g+60&&r>q+45:n==='orange'?r>q+90&&g>q+25&&r>g+50:n==='blau'?q>r+90&&q>g+30:g>r+50&&g>q+25)z++}return z/(d.length/16)},n);
  return {ctx,page,fehler,namen:()=>page.evaluate(()=>window.__namen),db:t=>page.evaluate(t=>window.__db[t],t),angabe:async k=>(await page.evaluate(()=>window.__db.office_projekt_angaben)).find(a=>a.schluessel===k)?.wert,waehle:async(ifc,name)=>{await page.locator('.mo').evaluate(e=>e.setAttribute('data-alt',''));await page.setInputFiles('[data-mo-datei]',datei(ifc,name));await page.locator('.mo:not([data-alt]) .mo-reiter button').first().waitFor();await page.locator('.mo-3d, .mo-kein').waitFor()},
    reiter:n=>page.locator('.mo-reiter button',{hasText:n}).click(),befund:t=>page.locator('.mo-befund',{hasText:t}),melde:t=>page.locator('[data-melde]',{hasText:t}).waitFor(),farbe,bis:async(n,f)=>{for(let i=0;i<60;i++){if(f(await farbe(n)))return true;await page.waitForTimeout(80)}return false},foto:n=>FOTOS?page.screenshot({path:path.join(FOTOS,n+'.png')}):null};
}

test('Eine IFC-Datei wählen: Das Office liest sie auf dem Gerät, zeigt das Haus und nennt jeden Fehler; ein Klick zeigt, wo er liegt',async()=>{
  const s=await seite(grund()),{page}=s;
  try{
    await page.locator('.mo-leer').waitFor();assert.match(glatt(await page.locator('.mo-leer').innerText()),/^Das Haus aus Archicad Prüfen was nach den Modellierregeln/);assert.equal(await page.locator('[data-mo=waehlen]').count(),1);assert.match(await page.locator('.mo-leer a').getAttribute('href'),/anleitung\.html\?id=modell#export-aus-archicad$/);
    await s.waehle(SCHLECHT);assert.equal(glatt(await page.locator('.mo-stand').innerText()),'Haus am Hang gesichert 20.12.2026, 16:20 · 35 Bauteile');assert.deepEqual(await page.locator('.mo-geschosse button').allInnerTexts(),['Ganz','1. OG','EG']);
    assert.deepEqual((await page.locator('.mo-befund>button>span').allInnerTexts()).map(glatt),['1 Bauteil ohne Kostengruppe','1 Bauteil mit unpassender Kostengruppe','1 Code mit verschiedenen Aufbauten','1 Bauteil liegt doppelt','1 Wand endet knapp neben der Decke','1 Bauteil liegt weit neben dem Haus','1 Raumnummer kommt mehrfach vor','1 Aufenthaltsraum hat weniger Fensterfläche als 1/8']);
    assert.equal(glatt(await page.locator('.mo-reiter [aria-current]').innerText()),'Prüfen 8');assert.ok(await s.farbe('rot')<.002,'noch leuchtet nichts');
    const b=s.befund('Bauteil ohne Kostengruppe');await b.locator('[data-mo=befund]').click();assert.equal(await b.locator('[data-mo=befund]').getAttribute('aria-expanded'),'true');assert.ok(await s.bis('rot',x=>x>.03),'die Wand leuchtet rot');await s.foto('modell-befund');assert.match(await b.locator('a').getAttribute('href'),/kostenberechnung-hilfe\.html#ac-zuordnung$/);
    const f=s.befund('Fensterfläche');await f.locator('[data-mo=befund]').click();assert.equal(await b.locator('[data-mo=befund]').getAttribute('aria-expanded'),'false','immer nur einer offen');assert.ok(await s.bis('orange',x=>x>.03));assert.match(glatt(await f.locator('.mo-mehr').innerText()),/^Verlangt nach Art\. 45 Abs\. 2 BayBO\..*1\.02 Kind: 3,\d\d m² Fenster für 31,9 m²/);
    // Die Fundstelle öffnet den Wortlaut als Blatt über der Seite.
    await f.locator('a[data-vorschrift]').click();await page.locator('.vs-blatt h2',{hasText:'Art. 45'}).waitFor();await page.locator('[data-blatt-zu]').click();await f.locator('[data-mo=befund]').click();assert.ok(await s.bis('orange',x=>x<.002),'zugeklappt steht das Haus wieder ganz da');assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Ein Bauteil antippen nennt, was es ist: Kostengruppe, Aufbau, Maße; alle Eigenschaften kommen aus der Datei',async()=>{
  const s=await seite(grund()),{page}=s;
  try{
    await s.waehle(GUT);assert.equal(glatt(await page.locator('.mo-inhalt h2').innerText()),'Nichts gefunden');await page.locator('[data-mo=geschoss]',{hasText:/^EG$/}).click();assert.equal(await page.locator('[data-mo=geschoss][aria-pressed=true]').innerText(),'EG');await page.locator('[data-mo=ganz]').click();await page.waitForTimeout(500);
    const k=await page.locator('.mo-3d').boundingBox();await page.mouse.click(k.x+k.width*.5,k.y+k.height*.66);const e=page.locator('[data-karte]');await e.waitFor();assert.ok(await s.bis('blau',x=>x>.01));const t=glatt(await e.innerText());assert.match(t,/^(Wand|Fenster) .*Kostengruppe 33[14]/);await e.locator('[data-mo=alles]').click();await e.locator('[data-alles] dt',{hasText:/Renovation Status/}).waitFor();
    await page.keyboard.press('Escape');assert.equal(await e.isVisible(),false);assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Baurecht, Räume und Mengen: gemessen, mit ihrem Beleg; der Grundriss zeigt die Räume; Excel und Tabelle zum Mitnehmen',async()=>{
  const s=await seite(grund()),{page}=s;
  try{
    await s.waehle(SCHLECHT);await s.reiter('Baurecht');assert.deepEqual((await page.locator('.mo-masse li').evaluateAll(l=>l.map(x=>x.children[0].textContent+' '+x.querySelector('b').textContent))),['Oberster Fußboden über dem Gelände 3,27 m','Fensterbrüstung im obersten Geschoss 4,17 m','Geschosse über der Erde 2','Größtes Geschoss 80 m²','Alle Geschosse über der Erde 160 m²','Höhe des Hauses 6,77 m','Wohnungen 1']);
    assert.match(glatt(await page.locator('.mo-klasse').innerText()),/^Gebäudeklasse 1 oder 2 /);assert.match(glatt(await page.locator('.mo-los').innerText()),/sobald der Stand im Projekt liegt\.$/);await page.locator('.mo-masse button').first().click();assert.ok(await s.bis('blau',x=>x>.02));
    await s.reiter('Räume');assert.match(glatt(await page.locator('.mo-summe').innerText()),/^129,5 m² in 5 Räumen$/);await page.locator('.mo-schilder span:not([hidden])',{hasText:'Wohnen'}).waitFor();assert.equal(await page.locator('[data-mo=geschoss][aria-pressed=true]').innerText(),'EG');await s.foto('modell-raeume');
    const [x]=await Promise.all([page.waitForEvent('download'),page.locator('[data-mo=raum-excel]').click()]);assert.deepEqual(await s.namen(),['Räume 2701 2026-12-28.xlsx']);const zeilen=await I.leseXlsx(new Uint8Array(fs.readFileSync(await x.path())));assert.ok(zeilen.some(z=>z.includes('Wohnen')&&z.includes('33,12')),JSON.stringify(zeilen.slice(5,8)));
    await s.reiter('Mengen');assert.match(glatt(await page.locator('.mo-inhalt .meta').first().innerText()),/^1 Bauteil hat im Modell keine Kostengruppe\. Seine Zuordnung folgt der Tabelle des Büros und ist zu prüfen\.$/);const z=page.locator('.mo-mengen>li',{hasText:'331'});assert.match(glatt(await z.locator('summary').innerText()),/^331 Wände 1 nach Tabelle 184,2 m² · 83,2 m$/);await z.locator('summary').click();assert.ok(await s.bis('blau',q=>q>.05));assert.match(glatt(await z.locator('ul').innerText()),/AW-01 · Ziegel 36,5 \d × /);
    const [c]=await Promise.all([page.waitForEvent('download'),page.locator('[data-mo=mengen-csv]').click()]),csv=fs.readFileSync(await c.path(),'utf8');assert.match(csv,/^\ufeff"KG";"Bauteiltyp";/);const r=I.leseCsv(csv.slice(1)),g=I.gruppiere(r,I.erkenneSpalten(r)).gruppen;assert.equal(g.find(y=>y.kg==='351').mengen.flaeche,'80');assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Im Projekt ablegen: gepackt als .ifczip, mit den Maßen beim Projekt; beim nächsten Öffnen steht es da, und der neue Stand lässt sich vergleichen',async()=>{
  const s=await seite(grund()),{page}=s;
  try{
    await s.waehle(GUT);await page.locator('[data-mo=ablegen]').click();await s.melde('Liegt im Projekt.');const [f]=await s.db('minds_work_files');assert.deepEqual([f.name,f.metadata.modell,f.metadata.geschrieben,f.metadata.bauteile,f.metadata.fehler],['Haus am Hang.ifczip',true,'2026-12-20T16:20:00',31,0]);assert.ok(f.size_bytes<GUT.length/3,'gepackt');assert.equal(await page.locator('[data-mo=ablegen]').count(),0);
    const w=await s.angabe('haus_modell');assert.deepEqual([w.id,w.werte.hoehe,w.werte.geschosse,w.raeume.length,w.version],[f.id,3.27,2,5,'modell-1']);assert.match(w.belege.hoehe,/^Fußboden «1\.01 Schlafen»/);
    // Der nächste Stand: eine Wand ist verschoben, ein Fenster breiter, ein Raum heißt anders.
    await s.waehle(ZWEI);assert.equal(await page.locator('[data-mo-stand] option').count(),2);await s.reiter('Stände');await page.locator('[data-mo=vergleiche]').click();await page.locator('.mo-farben').waitFor();assert.match(glatt(await page.locator('.mo-farben').innerText()),/^0 neu \d+ geändert 0 entfallen \d+ gleich$/);assert.match(glatt(await page.locator('.mo-anders').first().innerText()),/Wand IW EG verschoben um 20 cm/);assert.ok(await s.bis('orange',x=>x>.01));await s.foto('modell-vergleich');
    assert.match(glatt(await page.locator('.mo-anders').nth(1).innerText()),/Wohnen heißt jetzt Wohnen und Essen/);const kg=await page.locator('.mo-kg tbody tr').evaluateAll(l=>l.map(r=>[...r.children].map(c=>c.textContent)));assert.ok(kg.some(([k,,,u])=>k==='334'&&/^\+0,8 m²$/.test(u.replace(/\s/g,' '))),JSON.stringify(kg));
    // Ein alter Stand aus der Liste, geöffnet aus dem Projekt
    await page.locator('[data-mo=vergleich-zu]').click();await page.locator('[data-mo-stand]').selectOption(f.id);await page.locator('.mo-stand small',{hasText:'20.12.2026'}).waitFor();await page.locator('.mo-3d').waitFor();assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('«Ist so gewollt» gilt auch für den nächsten Stand; die Liste für Archicad ist eine BCF-Datei mit den offenen Befunden, Bild und Blick',async()=>{
  const s=await seite(grund()),{page}=s;
  try{
    await s.waehle(SCHLECHT);const b=s.befund('liegt weit neben dem Haus');await b.locator('[data-mo=befund]').click();await b.locator('[data-mo=gewollt]').click();await s.melde('Gemerkt');assert.equal(await page.locator('.mo-gewollt summary').innerText(),'So gewollt (1)');assert.deepEqual(Object.keys(await s.angabe('modell_gewollt')),['verirrt']);
    await s.waehle(SCHLECHT);assert.equal(await page.locator('.mo-gewollt summary').innerText(),'So gewollt (1)','auch in der neu gelesenen Datei');assert.equal(glatt(await page.locator('.mo-reiter [aria-current]').innerText()),'Prüfen 7');
    const [d]=await Promise.all([page.waitForEvent('download'),page.locator('[data-mo=bcf]').click()]);assert.deepEqual(await s.namen(),['Modellprüfung 2701 2026-12-28.bcf']);const z=fs.readFileSync(await d.path()),namen=[];for(let i=z.indexOf('PK\x01\x02','latin1');i>=0;i=z.indexOf('PK\x01\x02',i+4,'latin1'))namen.push(z.subarray(i+46,i+46+z.readUInt16LE(i+28)).toString());
    assert.equal(namen[0],'bcf.version');for(const e of ['markup.bcf','viewpoint.bcfv','snapshot.png'])assert.equal(namen.filter(n=>n.endsWith('/'+e)).length,7,e);assert.ok(z.includes('1 Bauteil ohne Kostengruppe'));await s.melde('Issue-Organisator');
    await page.locator('.mo-gewollt summary').click();await b.locator('[data-mo=befund]').click();await b.locator('[data-mo=gewollt]').click();await s.melde('Steht wieder in der Liste');assert.deepEqual(await s.angabe('modell_gewollt'),{});assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

const MODELLDATEI={id:'cccccccc-cccc-4ccc-8ccc-000000000001',project_id:P,name:'Haus am Hang.ifc',storage_path:'m/1',size_bytes:GUT.length,created_at:'2026-12-21T08:00:00Z',metadata:{modell:true,geschrieben:'2026-12-20T16:20:00',bauteile:31}};
test('«Baurecht» rechnet mit den Maßen des Modells und führt zu ihnen; aus dem Baurecht öffnet das Modell mit dem Maß im Bild',async()=>{
  const db=grund(undefined,{minds_work_files:[MODELLDATEI]}),s=await seite(db,{ablage:{'m/1':GUT}}),{page}=s;let wert;
  try{await page.locator('.mo-3d').waitFor();for(let i=0;i<50&&!wert;i++){wert=await s.angabe('haus_modell');if(!wert)await page.waitForTimeout(100)}assert.equal(wert.id,MODELLDATEI.id,'ein Stand, den noch niemand gemessen hat, wird beim Öffnen gemessen')}finally{await s.ctx.close()}
  const v=await seite(grund([ORT,{project_id:P,schluessel:'haus_modell',wert}],{minds_work_files:[MODELLDATEI]}),{adresse:'vorschriften.html?projekt='+P+'&pruefen=1',ablage:{'m/1':GUT}});
  try{
    const h=v.page.locator('[data-fakt=hoehe]');await h.waitFor();assert.match(glatt(await h.locator('summary').innerText()),/^Oberster Fußboden 3,27 m über dem Gelände Modell «Haus am Hang»/);await v.page.locator('[data-vp-stand]',{hasText:'Die Maße kommen aus dem Modell «Haus am Hang», Stand 20.12.2026.'}).waitFor();await h.locator('summary').click();assert.match(glatt(await h.innerText()),/Gelände rundum im Mittel −0,27 m/);await v.foto('modell-baurecht');
    await h.locator('[data-vp=modell]').click();await v.page.waitForURL(/modell\.html\?projekt=[^&]+&mass=hoehe$/);await v.page.locator('.mo-reiter [aria-current]',{hasText:'Baurecht'}).waitFor();assert.ok(await v.bis('blau',x=>x>.02),'der Raum leuchtet');assert.deepEqual(v.fehler,[]);
  }finally{await v.ctx.close()}
});

test('Telefon: Haus oben, Liste darunter, nichts ragt hinaus; ohne Netz sagt die Seite, woran es liegt; eine andere Datei wird abgewiesen',async()=>{
  const s=await seite(grund(),{viewport:{width:390,height:780}}),{page}=s,breit=()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  try{
    await page.locator('.mo-leer').waitFor();assert.ok(await breit()<=0);await page.setInputFiles('[data-mo-datei]',{name:'plan.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF')});await s.melde('Gebraucht wird eine IFC-Datei');await page.setInputFiles('[data-mo-datei]',datei('nichts','leer.ifc'));await s.melde('Das ist keine IFC-Datei.');
    await s.waehle(SCHLECHT);for(const n of ['Baurecht','Räume','Mengen','Stände','Prüfen']){await s.reiter(n);assert.ok(await breit()<=0,n)}await s.foto('modell-telefon');assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
  const o=await seite(grund(),{ohneNetz:true});try{await o.page.setInputFiles('[data-mo-datei]',datei(GUT));await o.melde('Ohne Internet geht es nicht.');assert.deepEqual(o.fehler,[])}finally{await o.ctx.close()}
});
