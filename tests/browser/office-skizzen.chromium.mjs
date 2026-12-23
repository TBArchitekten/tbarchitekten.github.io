// Chromium: das Skizzenbuch (23.12.2026). Zeichnen mit Stift, Finger und Maus, Sichern, Transparentpapier, Pläne im Maßstab, Ausgabe als PDF.
// Erfundenes Projekt, selbst gezeichneter Plan, Supabase im Speicher nachgebaut. Kein Netz, keine Produktion. FOTOS=<Ordner> für Bilder.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url)),require=createRequire(import.meta.url);
const paket=n=>{for(const o of [root,process.env.NODE_PATH||'',path.dirname(path.dirname(require.resolve('playwright/package.json')))]){const p=path.join(o,o.endsWith('node_modules')?'':'node_modules',n);if(o&&fs.existsSync(p))return p}return path.dirname(require.resolve(n+'/package.json'))};
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{
  let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const file=path.join(root,p);if(!file.startsWith(root)){res.writeHead(403);res.end();return}
  fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)});
}).listen(0);
const browser=await chromium.launch({headless:true});test.after(async()=>{await browser.close();server.close()});
const FOTOS=process.env.FOTOS,ICH='11111111-1111-4111-8111-111111111111',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',id=n=>'cccccccc-cccc-4ccc-8ccc-'+String(n).padStart(12,'0');
const {PDFDocument,StandardFonts,rgb,degrees,PDFName,PDFRawStream,decodePDFRawStream}=require(path.join(paket('pdf-lib'),'cjs/index.js'));
const MM=72/25.4;
// Ein Plan auf A3 quer in 1:100: ein Haus von 12,00 × 8,00 m und ein Plankopf mit Nummer, Index und Maßstab
async function planPdf({dreh=0}={}){
  const doc=await PDFDocument.create(),p=doc.addPage([420*MM,297*MM]),f=await doc.embedFont(StandardFonts.Helvetica),t=(s,x,y,g=3)=>p.drawText(s,{x:x*MM,y:y*MM,size:g*MM,font:f});
  p.drawRectangle({x:60*MM,y:150*MM,width:120*MM,height:80*MM,borderColor:rgb(0,0,0),borderWidth:3*MM});t('Wohnen',100,190);t('42,0 m²',100,184);
  t('Haus am Hang',250,44,4);t('Grundriss Erdgeschoss',250,37);t('Plan-Nr.',250,28,2);t('2701-3-GR-EG-01',250,22);t('Index',310,28,2);t('b',310,22);t('Maßstab',330,28,2);t('1:100',330,22);t('Datum',360,28,2);t('14.12.2026',360,22);
  if(dreh)p.setRotation(degrees(dreh));return Buffer.from(await doc.save()).toString('base64');
}
const PLAN='data:application/pdf;base64,'+await planPdf(),PLAN90='data:application/pdf;base64,'+await planPdf({dreh:90});
const FOTO=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
const grund={office_members:[{user_id:ICH,display_name:'Anna Beispiel',role:'member',is_active:true},{user_id:id(900),display_name:'Bruno Muster',role:'member',is_active:true}],office_projects:[{id:P,number:'2701',name:'Haus am Hang',status:'aktiv',projektleiter_id:null}],office_project_members:[{project_id:P,user_id:ICH}],
  minds_work_folders:[],minds_work_files:[{id:id(1),project_id:P,user_id:ICH,folder_id:null,name:'2701-3-GR-EG-01_b.pdf',mime_type:'application/pdf',size_bytes:9000,storage_path:'p/plan',created_at:'2026-12-14T09:00:00Z',metadata:{}}],
  office_ausgaben:[{id:id(5),project_id:P,status:'ausgegeben',datum:'2026-12-14',created_at:'2026-12-14T09:00:00Z',inhalt:{plaene:[{datei_id:id(1),name:'2701-3-GR-EG-01_b.pdf',nummer:'2701-3-GR-EG-01',titel:'Grundriss Erdgeschoss',index:'b',massstab:'1:100'}]}}],office_pages_plaene:[],office_pages_plan_indizes:[],office_skizzen:[],office_skizze_schritte:[]};
async function seite(db={},{adresse='?projekt='+P,viewport={width:1180,height:820},touch=true,ctx=null,merken={gezeigt:true},bilder={}}={}){
  ctx=ctx||await browser.newContext({viewport,deviceScaleFactor:1,hasTouch:touch,isMobile:touch,timezoneId:'Europe/Berlin',locale:'de-DE',acceptDownloads:true});const page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  await page.route(/cdn\.jsdelivr\.net/,r=>{const u=new URL(r.request().url()).pathname,js=b=>r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:b});if(u.includes('@supabase'))return js(fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8'));if(u.includes('/pdf-lib@'))return js(fs.readFileSync(path.join(paket('pdf-lib'),'dist/pdf-lib.min.js')));if(u.includes('/pdfjs-dist@')){const f=path.join(paket('pdfjs-dist'),u.replace(/^.*pdfjs-dist@[^/]+\//,''));return fs.existsSync(f)?r.fulfill({contentType:/\.m?js$/.test(f)?'text/javascript':'application/octet-stream',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(f)}):r.abort()}return r.abort()});
  await page.route(/supabase\.co/,r=>r.abort());
  await page.addInitScript(({db,merken,bilder})=>{window.__db0=db;window.__bilder=bilder;for(const [k,v] of Object.entries(merken))if(localStorage.getItem('tba-skizze-'+k)===null)localStorage.setItem('tba-skizze-'+k,JSON.stringify(v));
    // Ein Zug mit Stift, Finger oder Maus; druck und flach (0 aufrecht, 1 flach) je Stelle
    window.zeichne=async(l,{art='pen',druck=()=>.5,flach=()=>0,halt=0,nr=5,taste=false}={})=>{const c=document.querySelector('.sz-nass'),ev=(t,p,i,n)=>c.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:nr,pointerType:art,clientX:p[0],clientY:p[1],pressure:t==='pointerup'?0:druck(i/n),buttons:t==='pointerup'?0:1,button:t==='pointermove'?-1:0,altitudeAngle:Math.PI/2-flach(i/n)*1.2,shiftKey:taste})),bild=()=>new Promise(r=>requestAnimationFrame(r)),n=l.length;
      ev('pointerdown',l[0],0,n);for(let i=1;i<n;i++){ev('pointermove',l[i],i,n);if(i%10===0)await bild()}if(halt)await new Promise(r=>setTimeout(r,halt));ev('pointerup',l[n-1],n-1,n);await bild();await bild()};
    window.kurve=(f,n=60)=>Array.from({length:n+1},(_,i)=>f(i/n));window.finger=(t,nr,x,y)=>document.querySelector('.sz-nass').dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:nr,pointerType:'touch',clientX:x,clientY:y,pressure:.5,button:t==='pointermove'?-1:0}));
  },{db:{...grund,...db},merken,bilder:{'p/plan':PLAN,'p/plan90':PLAN90,...bilder}});
  await page.goto(`http://localhost:${server.address().port}/skizzenbuch.html${adresse}`);
  const K=()=>page.evaluate(()=>window.__db.office_skizze_schritte.flatMap(z=>z.was)),t={ctx,page,fehler,schritte:K,foto:n=>FOTOS?page.screenshot({path:path.join(FOTOS,'skizzen-'+n+'.png')}):null,db:n=>page.evaluate(n=>window.__db[n]||[],n),
    offen:()=>page.locator('.sz-tisch.da').waitFor(),neu:async()=>{await page.click('[data-start=blatt]');await page.locator('.sz-tisch.da').waitFor()},stift:k=>page.click('.sz-dock [data-stift='+k+']'),
    // Was auf der offenen Skizze liegt, aus den gesicherten Schritten nachgerechnet
    dinge:()=>page.evaluate(()=>{const d=window.TBA_SKIZZE_KERN.ausSchritten([...window.__db.office_skizze_schritte].sort((a,b)=>a.nr-b.nr));return {dinge:[...d.dinge.values()].map(({_z,_l,p,...x})=>({...x,punkte:p?window.TBA_SKIZZE_KERN.punkteVon({p,m:x.m}).length:0})),blaetter:d.blaetter,seite:d.seite}}),
    gesichert:n=>page.waitForFunction(n=>window.__db.office_skizze_schritte.flatMap(z=>z.was).length>=n,n),meldung:r=>page.waitForFunction(r=>new RegExp(r).test(document.querySelector('[data-meldung]')?.textContent||''),r,{timeout:20000})};
  return t;
}
// Ist an dieser Stelle etwas gezeichnet? Liest einen Bildpunkt der Tafel.
const dunkel=(page,x,y,r=3)=>page.evaluate(([x,y,r])=>{const c=document.querySelector('.sz-bild'),f=c.width/c.clientWidth,d=c.getContext('2d').getImageData(Math.round((x-r)*f),Math.round((y-r)*f),Math.round(2*r*f),Math.round(2*r*f)).data;let m=255;for(let i=0;i<d.length;i+=4)m=Math.min(m,(d[i]+d[i+1]+d[i+2])/3);return m},[x,y,r]);

test('Ein leeres Blatt: Striche sichern sich von selbst und sind nach dem Schließen noch da',async()=>{
  const t=await seite();const {page}=t;
  try{
    assert.match(await page.locator('.sb-leer').innerText(),/Noch keine Skizze/);await t.foto('leer');await t.neu();
    await page.evaluate(()=>zeichne(kurve(t=>[200+t*400,300+40*Math.sin(t*9)]),{druck:t=>.2+.6*t}));await t.stift('blei');await page.evaluate(()=>zeichne(kurve(t=>[200+t*400,420]),{flach:()=>.7}));
    assert.ok(await dunkel(page,400,300+40*Math.sin(4.5))<60,'der Strich steht auf dem Blatt');await t.gesichert(2);
    const d=await t.dinge();assert.deepEqual(d.dinge.map(x=>[x.a,x.w,x.e]),[['s','feder',1],['s','blei',1]]);assert.ok(d.dinge[0].punkte>12&&d.dinge[0].punkte<66);
    await page.click('[data-zurueck]');await page.locator('.sz-tisch').waitFor({state:'detached'});const k=page.locator('.sb-karte');assert.equal(await k.count(),1);await page.locator('.sb-bild img').waitFor();
    const z=(await t.db('office_skizzen'))[0];assert.match(z.vorschau,/^data:image\/jpeg;base64,/);assert.equal(z.merkmale.striche,2);assert.equal(z.project_id,P);assert.equal(z.eigen,null);await t.foto('uebersicht');
    await k.locator('a').click();await t.offen();await page.waitForTimeout(150);assert.ok(await dunkel(page,400,420,12)<150,'nach dem Öffnen wieder da');assert.match(page.url(),/skizze=/);
    await page.goBack();await page.locator('.sz-tisch').waitFor({state:'detached'});assert.doesNotMatch(page.url(),/skizze=/);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Ein Blatt ohne Strich bleibt nicht liegen',async()=>{
  const t=await seite();try{await t.neu();await t.page.click('[data-zurueck]');await t.page.locator('.sz-tisch').waitFor({state:'detached'});await t.page.waitForFunction(()=>window.__db.office_skizzen.length===0);assert.match(await t.page.locator('.sb-leer').innerText(),/Noch keine Skizze/);assert.deepEqual(t.fehler,[])}finally{await t.ctx.close()}
});

test('Rückgängig, Wiederholen, Radieren und die Gesten mit zwei und drei Fingern',async()=>{
  const t=await seite();const {page}=t;
  try{
    await t.neu();await page.evaluate(async()=>{await zeichne(kurve(t=>[200+t*500,300]));await zeichne(kurve(t=>[200+t*500,360]))});assert.ok(await dunkel(page,450,360)<80);
    await page.click('[data-undo]');await page.waitForTimeout(60);assert.ok(await dunkel(page,450,360,2)>200);await page.click('[data-redo]');await page.waitForTimeout(60);assert.ok(await dunkel(page,450,360)<80);
    // Zwei Finger tippen: zurück; drei: wieder vor
    await page.evaluate(async()=>{finger('pointerdown',21,500,500);finger('pointerdown',22,600,500);await new Promise(r=>setTimeout(r,60));finger('pointerup',21,500,500);finger('pointerup',22,600,500)});await page.waitForTimeout(60);assert.ok(await dunkel(page,450,360,2)>200,'zwei Finger nehmen den Strich zurück');
    await page.evaluate(async()=>{for(const [n,x] of [[31,500],[32,600],[33,650]])finger('pointerdown',n,x,500);await new Promise(r=>setTimeout(r,60));for(const [n,x] of [[31,500],[32,600],[33,650]])finger('pointerup',n,x,500)});await page.waitForTimeout(60);assert.ok(await dunkel(page,450,360)<80,'drei Finger holen ihn wieder');
    await t.stift('radierer');await page.evaluate(()=>zeichne(kurve(t=>[450,260+t*140])));await page.waitForTimeout(60);assert.ok(await dunkel(page,450,300,2)>200&&await dunkel(page,450,360,2)>200);assert.ok(await dunkel(page,300,300)<80&&await dunkel(page,600,360)<80,'der Rest der Striche bleibt');
    await page.click('[data-undo]');await page.waitForTimeout(60);assert.ok(await dunkel(page,450,300)<80,'Radieren ist ein Schritt');await t.gesichert(8);assert.equal((await t.dinge()).dinge.length,2);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Handballen und Finger: Ist der Stift da, malt kein Finger mehr; ohne Stift zeichnet er',async()=>{
  const t=await seite();const {page}=t;
  try{
    await t.neu();await page.evaluate(()=>zeichne(kurve(t=>[200+t*300,250]),{art:'touch'}));await t.gesichert(1);assert.equal((await t.dinge()).dinge[0].e,undefined,'ein Finger hat keinen Druck');
    await page.evaluate(async()=>{finger('pointerdown',41,700,600);await zeichne(kurve(t=>[200+t*300,320]));finger('pointermove',41,704,610);finger('pointerup',41,704,610)});await t.gesichert(2);await t.meldung('Ihr Stift ist da');
    const vorher=await page.evaluate(()=>document.querySelector('[data-zoom]').textContent);await page.evaluate(()=>zeichne(kurve(t=>[300+t*200,500-t*90]),{art:'touch',nr:44}));await page.waitForTimeout(1200);
    assert.equal((await t.dinge()).dinge.length,2,'der Finger hat geschoben, nicht gezeichnet');assert.ok(await dunkel(page,250,250,2)>200,'das Papier ist gewandert');assert.equal(await page.evaluate(()=>document.querySelector('[data-zoom]').textContent),vorher);
    await page.evaluate(async()=>{finger('pointerdown',51,500,400);finger('pointerdown',52,600,400);for(let i=1;i<=8;i++){finger('pointermove',51,500-i*10,400);finger('pointermove',52,600+i*10,400);await new Promise(r=>setTimeout(r,16))}finger('pointerup',51,420,400);finger('pointerup',52,680,400)});assert.ok(parseInt(await page.evaluate(()=>document.querySelector('[data-zoom]').textContent))>200,'zwei Finger zoomen');assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Still halten macht aus dem Strich eine Form; Formen ziehen, Flächen und Maße kennen den Maßstab',async()=>{
  const t=await seite();const {page}=t;
  try{
    await t.neu();await page.evaluate(()=>zeichne([...kurve(t=>[200+t*200,200+3*Math.sin(t*20)],30),...kurve(t=>[400,200+t*150],30),...kurve(t=>[400-t*200,350+3*Math.sin(t*20)],30),...kurve(t=>[200,350-t*146],30)],{halt:560}));await t.gesichert(1);assert.equal((await t.dinge()).dinge[0].form,'rechteck');
    await page.click('[data-massstab]');await page.click('[data-m="100"]');await t.stift('form');await page.click('[data-form=mass]');const mm=await page.evaluate(()=>5.2);await page.evaluate(()=>zeichne(kurve(t=>[500+t*260,200+t*2],12)));
    await t.stift('form');await page.click('[data-form=flaeche]');await page.evaluate(()=>zeichne([...kurve(t=>[500+t*260,300],30),...kurve(t=>[760,300+t*156],30),...kurve(t=>[760-t*260,456],30),...kurve(t=>[500,456-t*150],30)],{halt:560}));await t.gesichert(4);
    const d=await t.dinge();assert.equal(d.seite.massstab,100);assert.equal(d.dinge[1].form,'mass');const f=d.dinge.find(x=>x.a==='f');assert.equal(f.q,1);
    // 260 × 156 Bildpunkte sind bei 5,2 Punkten je Millimeter 50 × 30 mm, in 1:100 also 15 m²
    const text=await page.evaluate(()=>{const K=TBA_SKIZZE_KERN,x=window.__db.office_skizze_schritte.flatMap(z=>z.was).find(o=>o[0]==='+'&&o[1].a==='f')[1];return K.flaeche(K.punkteVon(x))/100});assert.ok(Math.abs(text-15)<.4,'15 m², gemessen '+text+' bei '+mm);await t.foto('formen');assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Auf einem Plan: der letzte Index in wirklicher Größe, der Maßstab aus dem Plan, Transparentpapier darüber',async()=>{
  const t=await seite();const {page}=t;
  try{
    await page.click('[data-start=plan]');const p=page.locator('.sz-planliste button');await p.first().waitFor();assert.match(await p.first().innerText(),/2701-3-GR-EG-01[\s\S]*Grundriss Erdgeschoss[\s\S]*Index b · 1:100/);await p.first().click();await t.meldung('Maßstab aus dem Plan übernommen: 1:100');
    await t.gesichert(3);let d=await t.dinge();const u=d.dinge[0];assert.deepEqual([u.a,u.art,u.datei,u.nummer,u.index,u.mass,u.fest],['u','pdf',id(1),'2701-3-GR-EG-01','b',100,1]);assert.ok(Math.abs(u.w-420)<.1&&Math.abs(u.v-297)<.1,'A3 in Millimetern');assert.equal(await page.locator('[data-masszahl]').innerText(),'1:100');assert.match(await page.locator('[data-titel]').innerText(),/2701-3-GR-EG-01 · Grundriss Erdgeschoss/);
    await page.click('[data-blaetter]');await page.click('.sz-blase [data-neu]');await page.waitForTimeout(200);await page.keyboard.press('Escape');await page.evaluate(()=>zeichne(kurve(t=>[300+t*300,480])));await t.gesichert(5);d=await t.dinge();assert.equal(d.blaetter.length,2);assert.ok(d.blaetter[1].schleier>.4);assert.equal(d.dinge.find(x=>x.a==='s').b,d.blaetter[1].id,'gezeichnet wird auf dem neuen Papier');await t.foto('plan');
    // Ausblenden: Die Variante verschwindet, der Plan bleibt
    await page.click('[data-blaetter]');await page.locator('[data-sicht]').first().click();await page.keyboard.press('Escape');await page.waitForTimeout(400);assert.ok(await dunkel(page,450,480,2)>150);
    // Hineinzoomen: Der sichtbare Teil wird aus dem PDF nachgeschärft
    await page.evaluate(async()=>{for(let i=0;i<14;i++)document.querySelector('.sz-tafel').dispatchEvent(new WheelEvent('wheel',{deltaY:-120,clientX:420,clientY:260,bubbles:true,cancelable:true}))});
    await page.waitForFunction(()=>window.__lupen>0||(()=>{const o=CanvasRenderingContext2D.prototype.drawImage;if(!o.__z){CanvasRenderingContext2D.prototype.drawImage=function(...a){if(a.length===5&&a[0] instanceof HTMLCanvasElement&&a[3]<200)window.__lupen=(window.__lupen||0)+1;return o.apply(this,a)};CanvasRenderingContext2D.prototype.drawImage.__z=1;document.querySelector('.sz-tafel').dispatchEvent(new WheelEvent('wheel',{deltaY:-120,clientX:420,clientY:260,bubbles:true,cancelable:true}))}return false})(),null,{timeout:15000});assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Ein Lageplan in anderem Maßstab passt sich der Skizze an; ohne Angabe hilft eine bekannte Strecke',async()=>{
  const t=await seite();const {page}=t;
  try{
    await t.neu();await page.click('[data-massstab]');await page.click('[data-m="50"]');await page.click('[data-unterlage]');await page.locator('.sz-planliste button').first().click();await t.meldung('in 1:100 gezeichnet und liegt jetzt in 1:50');await t.gesichert(2);assert.ok(Math.abs((await t.dinge()).dinge[0].w-840)<.2,'doppelt so groß');
    await page.click('[data-massstab]');await page.click('[data-eichen]');await page.evaluate(()=>zeichne(kurve(t=>[400+t*200,300],12)));const l=await page.evaluate(()=>{const z=parseFloat(document.querySelector('[data-zoom]').textContent)/100*5.2;return 200/z});await page.fill('.sz-dialog input','4,00');await page.click('.sz-dialog [type=submit]');await t.meldung('Maßstab 1:');
    await page.waitForFunction(()=>window.__db.office_skizze_schritte.flatMap(z=>z.was).filter(o=>o[0]==='s'&&o[1].massstab).length>1);const m=(await t.dinge()).seite.massstab;assert.ok(Math.abs(m-4000/l)/m<.03,'Maßstab '+m+' für '+l+' mm');assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Fotos vom Gerät werden Dateien im Ordner «Skizzen»; ohne Netz bleiben sie auf dem Gerät und gehen später hinaus',async()=>{
  const t=await seite();const {page}=t;
  try{
    await t.neu();await page.evaluate(()=>{window.__ohneNetz=/foto/});await page.click('[data-unterlage]');await page.locator('[data-geraet]').last().setInputFiles({name:'foto.png',mimeType:'image/png',buffer:FOTO});await page.locator('.sz-stand.offline').waitFor();await t.gesichert(1);let u=(await t.dinge()).dinge[0];assert.ok(u.lokal&&!u.datei,'gesichert ist der Verweis auf das Gerät');
    await page.evaluate(()=>{window.__ohneNetz=null;dispatchEvent(new Event('online'))});await page.waitForFunction(()=>window.__db.minds_work_files.some(f=>f.name==='foto.png'));await t.gesichert(2);u=(await t.dinge()).dinge[0];const f=(await t.db('minds_work_files')).find(x=>x.name==='foto.png');assert.equal(u.datei,f.id);assert.equal(u.lokal,undefined);assert.ok(f.metadata.skizzen);assert.equal((await t.db('minds_work_folders'))[0].name,'Skizzen');assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Reißt das Netz, geht kein Strich verloren: Sie liegen auf dem Gerät und kommen genau einmal an',async()=>{
  const t=await seite();const {page}=t;
  try{
    await t.neu();await page.evaluate(()=>{window.__fehlt.add('office_skizze_schritte')});await page.evaluate(async()=>{await zeichne(kurve(t=>[200+t*300,250]));await zeichne(kurve(t=>[200+t*300,300]))});await page.locator('.sz-stand.offline').waitFor();
    const amGeraet=()=>page.evaluate(()=>new Promise(ok=>{const r=indexedDB.open('tba-skizzen',1);r.onsuccess=()=>{const q=r.result.transaction('offen').objectStore('offen').getAll();q.onsuccess=()=>ok(q.result.flatMap(z=>z.was).length)}}));assert.equal(await amGeraet(),2);
    await page.evaluate(()=>{window.__fehlt.delete('office_skizze_schritte');dispatchEvent(new Event('online'))});await t.gesichert(2);await page.waitForFunction(()=>/gesichert|^$/.test(document.querySelector('[data-stand]').textContent));assert.equal(await amGeraet(),0);assert.equal((await t.schritte()).length,2);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Zu zweit: Was jemand anderes zeichnet, kommt von selbst dazu; Rückgängig nimmt nur das Eigene zurück',async()=>{
  const t=await seite();const {page}=t;
  try{
    await t.neu();await page.evaluate(()=>zeichne(kurve(t=>[200+t*300,250])));await t.gesichert(1);const s=(await t.db('office_skizzen'))[0].id;
    await page.evaluate(([s,wer])=>{const K=TBA_SKIZZE_KERN,l=kurve(t=>[60+t*40,60],20).map(p=>[...p,.6,0]),z={id:'x',nr:++window.__nr,skizze_id:s,kennung:'fremdfremd12',person:wer,was:[['+',{i:'fremd1',a:'s',b:'b0',w:'feder',c:'#cf3a30',g:1.4,e:1,p:K.packe(l,6)}]]};window.__db.office_skizze_schritte.push(z);window.__live('skizze-'+s,'postgres_changes',{new:z});window.__dabei={['skizze-'+s]:{[wer]:[{name:'Bruno Muster'}]}};window.__live('skizze-'+s,'presence',{})},[s,id(900)]);
    await page.waitForTimeout(150);const ort=await page.evaluate(()=>{const z=5.2;return [24+80*z,76+60*z]});assert.ok(await dunkel(page,ort[0],ort[1],4)<170,'der fremde Strich ist da');assert.equal(await page.locator('.sz-dabei span').innerText(),'BM');await t.foto('zu-zweit');
    await page.click('[data-undo]');await page.waitForTimeout(80);assert.ok(await dunkel(page,350,250,2)>200);assert.ok(await dunkel(page,ort[0],ort[1],4)<170);assert.ok(await page.locator('[data-undo]').isDisabled());assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Auswählen, verschieben, duplizieren, umfärben, Text und Schablone, auch mit der Tastatur',async()=>{
  const t=await seite({},{touch:false,viewport:{width:1440,height:900}});const {page}=t;
  try{
    await t.neu();await page.mouse.move(300,300);await page.mouse.down();for(let i=1;i<=20;i++)await page.mouse.move(300+i*10,300+Math.sin(i/3)*20);await page.mouse.up();await page.keyboard.press('l');await page.mouse.click(400,300+Math.sin(10/3)*20);assert.ok(await page.locator('[data-auswahl]').isVisible());
    await page.click('[data-kopieren]');await t.gesichert(2);await page.click('[data-umfaerben]');await page.click('.sz-blase [data-farbe=rot]');await t.gesichert(3);await page.keyboard.press('Escape');let d=await t.dinge();assert.equal(d.dinge.length,2);assert.equal(d.dinge[1].c,'#cf3a30');
    await page.keyboard.press('ArrowRight');await t.gesichert(4);await page.keyboard.press('Delete');await t.gesichert(5);assert.equal((await t.dinge()).dinge.length,1);await page.keyboard.press('Control+z');await t.gesichert(6);assert.equal((await t.dinge()).dinge.length,2);
    await page.keyboard.press('t');await page.mouse.click(600,500);await page.locator('.sz-text').waitFor();await page.keyboard.type('Oberlicht über der Treppe');await page.keyboard.press('Escape');await t.gesichert(7);d=await t.dinge();assert.equal(d.dinge.find(x=>x.a==='t').t,'Oberlicht über der Treppe');
    await t.stift('schablone');await page.click('[data-schablone=mensch]');await t.gesichert(8);d=await t.dinge();const m=d.dinge.find(x=>x.a==='k');assert.ok(Math.abs(m.v-17.6)<.2,'1,76 m sind ohne Maßstab wie in 1:100');await t.foto('auswahl');
    await page.click('[data-zurueck]');await page.locator('.sz-tisch').waitFor({state:'detached'});await page.waitForFunction(()=>/Oberlicht/.test(window.__db.office_skizzen[0].lesetext));assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('PDF: Der Plan bleibt eine PDF-Seite, die Striche bleiben Linien, und die Größe stimmt auch bei gedrehten Seiten',async()=>{
  for(const [pfad,dreh] of [['p/plan',0],['p/plan90',90]]){
    const t=await seite({minds_work_files:[{...grund.minds_work_files[0],storage_path:pfad}]});const {page}=t;
    try{
      await page.click('[data-start=plan]');await page.locator('.sz-planliste button').first().click();await t.meldung('Maßstab');await page.evaluate(async()=>{await zeichne(kurve(t=>[400+t*300,300+30*Math.sin(t*6)]),{druck:t=>.3+.4*t})});await t.stift('blei');await page.evaluate(()=>zeichne(kurve(t=>[400+t*300,380])));await t.stift('marker');await page.evaluate(()=>zeichne(kurve(t=>[400+t*300,440])));
      await page.click('[data-mehr]');await page.click('[data-aus=teilen]');assert.match(await page.locator('.sz-aus').innerText(),/PDF, A3/);await page.waitForFunction(()=>/Fertig/.test(document.querySelector('.sz-ausstand')?.textContent||''),null,{timeout:20000});const [lade]=await Promise.all([page.waitForEvent('download'),page.click('.sz-dialog [data-w=laden]')]);const b=fs.readFileSync(await lade.path());if(FOTOS)fs.writeFileSync(path.join(FOTOS,'skizze-'+dreh+'.pdf'),b);
      assert.match(lade.suggestedFilename(),/^2701_.*\.pdf$/);const doc=await PDFDocument.load(b),s=doc.getPage(0),g=s.getSize(),soll=dreh?[297,420]:[420,297];assert.ok(Math.abs(g.width/MM-soll[0])<.5&&Math.abs(g.height/MM-soll[1])<.5,'Größe '+g.width/MM+' × '+g.height/MM);
      const R=s.node.normalizedEntries().Resources,x=R.get(PDFName.of('XObject'));assert.ok(x&&x.keys().length>=1,'der Plan liegt als Seite im PDF');const form=doc.context.lookup(x.get(x.keys()[0]));assert.equal(String(form.dict.get(PDFName.of('Subtype'))),'/Form','nicht als Bild');assert.ok(R.get(PDFName.of('Pattern')),'das Korn des Bleistifts');
      const inhalt=doc.context.enumerateIndirectObjects().filter(([,o])=>o instanceof PDFRawStream&&!o.dict.get(PDFName.of('Subtype'))).map(([,o])=>Buffer.from(decodePDFRawStream(o).decode()).toString('latin1')).join('\n');assert.ok((inhalt.match(/ c\b/g)||[]).length>40,'die Striche sind Kurven');assert.match(inhalt,/ Do/);assert.ok(b.length<400000,'klein: '+b.length);assert.deepEqual(t.fehler,[]);
    }finally{await t.ctx.close()}
  }
});

test('Übersicht: suchen, anheften, Papierkorb und zurück; das eigene Buch bleibt für sich',async()=>{
  const z=(n,x={})=>({id:id(100+n),project_id:P,eigen:null,titel:'Skizze '+n,merkmale:{},lesetext:'',vorschau:null,angeheftet:false,archiviert:false,created_by:ICH,created_at:'2026-12-20T10:00:00Z',updated_at:'2026-12-20T10:0'+n%10+':00Z',...x}),t=await seite({office_skizzen:[...Array.from({length:8},(_,i)=>z(i)),z(20,{titel:'Dachrand',lesetext:'Attika 15 cm höher',created_by:id(900)}),z(30,{titel:'Nur für mich',project_id:null,eigen:ICH})]});const {page}=t;
  try{
    await page.waitForFunction(()=>document.querySelectorAll('.sb-karte').length===9);await page.fill('[data-suche]','attika');assert.equal(await page.locator('.sb-karte').count(),1);assert.match(await page.locator('.sb-karte').innerText(),/Dachrand[\s\S]*Bruno/);await page.fill('[data-suche]','');
    await page.locator('.sb-karte',{hasText:'Dachrand'}).locator('.sb-mehr').click();await page.click('[data-tu=nadel]');await page.waitForFunction(()=>/Dachrand/.test(document.querySelector('.sb-karte').textContent));
    await page.locator('.sb-mehr').first().click();await page.click('[data-tu=weg]');await page.waitForFunction(()=>document.querySelectorAll('.sb-karte').length===8);await page.click('[data-archiv]');await page.locator('.sb-karte',{hasText:'Dachrand'}).waitFor();await page.locator('.sb-mehr').first().click();assert.equal(await page.locator('[data-tu=loeschen]').count(),0,'endgültig löschen kann nur, wer sie angelegt hat');await page.click('[data-tu=zurueck]');await page.click('[data-archiv]');await page.waitForFunction(()=>document.querySelectorAll('.sb-karte').length===9);
    await page.click('[data-buch=eigen]');await page.waitForFunction(()=>document.querySelectorAll('.sb-karte').length===1);assert.match(await page.locator('.pb-intro').innerText(),/sehen nur Sie/);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Aus dem eigenen Buch ins Projekt: Das Foto wird eine Datei des Teams; bricht es ab, bleibt keine halbe Kopie liegen',async()=>{
  const foto=ICH+'/personal/skizzen/x/foto.png',t=await seite({office_skizzen:[{id:id(140),project_id:null,eigen:ICH,titel:'Baustelle',merkmale:{},lesetext:'',vorschau:null,angeheftet:false,archiviert:false,created_by:ICH,created_at:'2026-12-20T10:00:00Z',updated_at:'2026-12-20T10:00:00Z'}],
    office_skizze_schritte:[{nr:1,skizze_id:id(140),kennung:'aaaaaaaa11',person:ICH,created_at:'2026-12-20T10:00:00Z',was:[['b',{id:'eins',name:'Blatt 1'}],['+',{i:'bild1',a:'u',b:'eins',x:0,y:0,w:200,v:1,art:'bild',name:'Foto.png',pfad:foto}],['+',{i:'text1',a:'t',b:'eins',x:10,y:20,t:'Riss prüfen',c:'#cf3a30',g:18}]]}]},{adresse:'?buch=eigen',bilder:{[foto]:'data:image/png;base64,'+FOTO.toString('base64')}});const {page}=t;
  const kopiere=async()=>{await page.locator('.sb-mehr').first().click();await page.click('[data-tu=projekt]');await page.click('.sb-projektwahl [data-p]')};
  const sagt=r=>page.waitForFunction(r=>new RegExp(r).test(document.querySelector('[data-melde]')?.textContent||''),r);
  try{
    await page.locator('.sb-karte',{hasText:'Baustelle'}).waitFor();await page.evaluate(()=>{window.__ohneNetz=/./});await kopiere();await sagt('Das ging nicht');
    assert.equal((await t.db('office_skizzen')).length,1,'nichts Halbes');assert.equal((await t.db('minds_work_files')).length,1);
    await page.evaluate(()=>{window.__ohneNetz=null});await kopiere();await sagt('Liegt jetzt auch im Skizzenbuch des Projekts');
    const z=(await t.db('office_skizzen')).find(x=>x.project_id===P);assert.equal(z.titel,'Baustelle');assert.match(z.id,/^[0-9a-f-]{36}$/);const datei=(await t.db('minds_work_files')).find(f=>f.name==='Foto.png');assert.equal(datei.project_id,P);assert.equal(datei.metadata.skizzen,z.id);
    const l=(await t.db('office_skizze_schritte')).filter(x=>x.skizze_id===z.id).flatMap(x=>x.was).filter(o=>o[0]==='+').map(o=>o[1]);assert.deepEqual(l.map(x=>[x.a,x.datei||'',x.pfad||'']),[['u',datei.id,''],['t','','']]);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('In der App: Reiter in jedem Projekt, zum Zeichnen das ganze Fenster, danach wieder an seinem Platz; «Skizzieren» im Desktop',async()=>{
  const ctx=await browser.newContext({viewport:{width:1360,height:900},locale:'de-DE',timezoneId:'Europe/Berlin'}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  try{
    await page.route(/cdn\.jsdelivr\.net/,r=>{const u=new URL(r.request().url()).pathname;if(u.includes('@supabase'))return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8')});if(u.includes('/pdfjs-dist@')){const f=path.join(paket('pdfjs-dist'),u.replace(/^.*pdfjs-dist@[^/]+\//,''));return fs.existsSync(f)?r.fulfill({contentType:/\.m?js$/.test(f)?'text/javascript':'application/octet-stream',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(f)}):r.abort()}return r.abort()});await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
    await page.addInitScript(({db,P,plan})=>{window.__db0=db;window.__bilder={'p/plan':plan};localStorage.setItem('minds-work-project',P);localStorage.setItem('minds-work-view','overview');localStorage.setItem('tba-skizze-gezeigt','true')},{db:{...grund,office_members:[{...grund.office_members[0],role:'admin'}],office_terminplan_instances:[],isabella_tasks:[],minds_work_buckets:[],office_projekt_fragen:[],office_projekt_angaben:[],office_projektdokumente:[],office_projektdokument_zeilen:[],office_leitideen:[],office_leitidee_eintraege:[],office_leitidee_pruefungen:[],office_project_abschnitte:[],isabella_projects:[{id:P,client_key:P,name:'Haus am Hang',number:'2701',archived:false}]},P,plan:PLAN});
    await page.goto(`http://localhost:${server.address().port}/app/#section=work&project=${P}`);const reiter=page.locator('#lensWork [data-lens-view="skizzen"]');await reiter.waitFor({timeout:20000});await reiter.click();
    const rahmen=page.locator('#workToolHost [data-work-tool-pane="skizzen"] iframe'),f=page.frameLocator('#workToolHost [data-work-tool-pane="skizzen"] iframe');await f.locator('[data-start=blatt]').waitFor({timeout:15000});const vorher=await rahmen.boundingBox();assert.ok(vorher.x>40);if(FOTOS)await page.screenshot({path:path.join(FOTOS,'skizzen-reiter.png')});
    await f.locator('[data-start=blatt]').click();await f.locator('.sz-tisch.da').waitFor();assert.deepEqual(await rahmen.boundingBox(),{x:0,y:0,width:1360,height:900});
    // Nichts von der App liegt darüber, auch nicht an den Ecken
    assert.deepEqual(await page.evaluate(()=>[[5,5],[1355,5],[5,895],[1355,895],[680,450]].map(([x,y])=>document.elementFromPoint(x,y)?.tagName)),['IFRAME','IFRAME','IFRAME','IFRAME','IFRAME']);
    await page.mouse.move(400,400);await page.mouse.down();await page.mouse.move(700,420,{steps:12});await page.mouse.up();if(FOTOS)await page.screenshot({path:path.join(FOTOS,'skizzen-reiter-offen.png')});
    await f.locator('[data-zurueck]').click();await f.locator('.sz-tisch').waitFor({state:'detached'});assert.deepEqual(await rahmen.boundingBox(),vorher);await f.locator('.sb-karte').waitFor();
    // Aus dem Desktop: Der Plan liegt gleich als Unterlage in einer neuen Skizze
    await page.locator('#lensWork [data-lens-view="desktop"]').click();const datei=page.locator('.office-desktop-item',{hasText:'2701-3-GR-EG-01_b.pdf'});await datei.waitFor();await datei.locator('button',{hasText:'Skizzieren'}).evaluate(b=>b.click());
    await f.locator('.sz-tisch.da').waitFor({timeout:20000});await f.locator('.sz-mass.an').waitFor({timeout:20000});assert.equal(await f.locator('[data-masszahl]').innerText(),'1:100');assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
