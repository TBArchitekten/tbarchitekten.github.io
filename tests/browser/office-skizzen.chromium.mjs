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
// Zwei Fassungen desselben Plans: In der neuen ist eine Wand dazugekommen und der Index weiter.
async function planNeu(){
  const doc=await PDFDocument.create(),p=doc.addPage([420*MM,297*MM]),f=await doc.embedFont(StandardFonts.Helvetica),t=(s,x,y,g=3)=>p.drawText(s,{x:x*MM,y:y*MM,size:g*MM,font:f});
  p.drawRectangle({x:60*MM,y:150*MM,width:120*MM,height:80*MM,borderColor:rgb(0,0,0),borderWidth:3*MM});p.drawRectangle({x:140*MM,y:150*MM,width:3*MM,height:80*MM,color:rgb(0,0,0)});t('Wohnen',90,190);t('27,0 m²',90,184);
  t('Haus am Hang',250,44,4);t('Grundriss Erdgeschoss',250,37);t('Plan-Nr.',250,28,2);t('2701-3-GR-EG-01',250,22);t('Index',310,28,2);t('c',310,22);t('Maßstab',330,28,2);t('1:100',330,22);t('Datum',360,28,2);t('21.12.2026',360,22);
  return 'data:application/pdf;base64,'+Buffer.from(await doc.save()).toString('base64');
}
const PLANC=await planNeu();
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
// Das Blatt trocknet in Scheiben, auf einer langsamen Maschine erst nach ein paar Bildern: nachsehen, bis es so weit ist, höchstens drei Sekunden.
const bald=async(page,ok,...ort)=>{for(let i=0;;i++){if(ok(await dunkel(page,...ort)))return true;if(i>=60)return false;await page.waitForTimeout(50)}},dunkler=(page,n,...o)=>bald(page,m=>m<n,...o),heller=(page,n,...o)=>bald(page,m=>m>n,...o);

test('Ein leeres Blatt: Striche sichern sich von selbst und sind nach dem Schließen noch da',async()=>{
  const t=await seite();const {page}=t;
  try{
    assert.match(await page.locator('.sb-leer').innerText(),/Noch keine Skizze/);await t.foto('leer');await t.neu();
    await page.evaluate(()=>zeichne(kurve(t=>[200+t*400,300+40*Math.sin(t*9)]),{druck:t=>.2+.6*t}));await t.stift('blei');await page.evaluate(()=>zeichne(kurve(t=>[200+t*400,420]),{flach:()=>.7}));
    assert.ok(await dunkler(page,60,400,300+40*Math.sin(4.5)),'der Strich steht auf dem Blatt');await t.gesichert(2);
    const d=await t.dinge();assert.deepEqual(d.dinge.map(x=>[x.a,x.w,x.e]),[['s','feder',1],['s','blei',1]]);assert.ok(d.dinge[0].punkte>12&&d.dinge[0].punkte<66);
    await page.click('[data-zurueck]');await page.locator('.sz-tisch').waitFor({state:'detached'});const k=page.locator('.sb-karte');assert.equal(await k.count(),1);await page.locator('.sb-bild img').waitFor();
    const z=(await t.db('office_skizzen'))[0];assert.match(z.vorschau,/^data:image\/jpeg;base64,/);assert.equal(z.merkmale.striche,2);assert.equal(z.project_id,P);assert.equal(z.eigen,null);await t.foto('uebersicht');
    await k.locator('a').click();await t.offen();await page.waitForTimeout(150);assert.ok(await dunkler(page,150,400,420,12),'nach dem Öffnen wieder da');assert.match(page.url(),/skizze=/);
    await page.goBack();await page.locator('.sz-tisch').waitFor({state:'detached'});assert.doesNotMatch(page.url(),/skizze=/);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Kommen die Bilder mitten im Zug spät, bleibt der Strich ein Strich; nur wer still hält, bekommt die Form',async()=>{
  const t=await seite();const {page}=t;
  try{
    await t.neu();
    // Ab dem 25. Punkt kommt 700 ms lang kein Bild, wie auf einem Gerät, das gerade lädt. Die Uhren laufen weiter.
    await page.evaluate(async()=>{
      const echt=window.requestAnimationFrame.bind(window);let bis=0;window.requestAnimationFrame=f=>echt(function w(z){performance.now()<bis?echt(w):f(z)});
      const c=document.querySelector('.sz-nass'),l=kurve(t=>[200+t*400,300+40*Math.sin(t*9)]),bild=()=>new Promise(r=>requestAnimationFrame(r));
      const ev=(art,p)=>c.dispatchEvent(new PointerEvent(art,{bubbles:true,cancelable:true,pointerId:5,pointerType:'pen',clientX:p[0],clientY:p[1],pressure:art==='pointerup'?0:.5,buttons:art==='pointerup'?0:1,button:art==='pointermove'?-1:0}));
      ev('pointerdown',l[0]);for(let i=1;i<l.length-1;i++){ev('pointermove',l[i]);if(i===25)bis=performance.now()+700;if(i%5===0)await bild()}ev('pointerup',l.at(-1));window.requestAnimationFrame=echt;
    });
    await t.gesichert(1);assert.deepEqual((await t.dinge()).dinge.map(x=>[x.a,x.w,x.form??null]),[['s','feder',null]]);assert.ok(await dunkler(page,60,400,300+40*Math.sin(4.5)),'der Strich liegt, wo der Stift war');
    await page.evaluate(()=>zeichne(kurve(t=>[200+t*400,500+2*Math.sin(t*9)]),{halt:900}));await t.gesichert(2);assert.equal((await t.dinge()).dinge[1].form,'linie');assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Ein Blatt ohne Strich bleibt nicht liegen',async()=>{
  const t=await seite();try{await t.neu();await t.page.click('[data-zurueck]');await t.page.locator('.sz-tisch').waitFor({state:'detached'});await t.page.waitForFunction(()=>window.__db.office_skizzen.length===0);assert.match(await t.page.locator('.sb-leer').innerText(),/Noch keine Skizze/);assert.deepEqual(t.fehler,[])}finally{await t.ctx.close()}
});

test('Rückgängig, Wiederholen, Radieren und die Gesten mit zwei und drei Fingern',async()=>{
  const t=await seite();const {page}=t;
  try{
    await t.neu();await page.evaluate(async()=>{await zeichne(kurve(t=>[200+t*500,300]));await zeichne(kurve(t=>[200+t*500,360]))});assert.ok(await dunkler(page,80,450,360));
    await page.click('[data-undo]');await page.waitForTimeout(60);assert.ok(await heller(page,200,450,360,2));await page.click('[data-redo]');await page.waitForTimeout(60);assert.ok(await dunkler(page,80,450,360));
    // Zwei Finger tippen: zurück; drei: wieder vor
    await page.evaluate(async()=>{finger('pointerdown',21,500,500);finger('pointerdown',22,600,500);await new Promise(r=>setTimeout(r,60));finger('pointerup',21,500,500);finger('pointerup',22,600,500)});await page.waitForTimeout(60);assert.ok(await heller(page,200,450,360,2),'zwei Finger nehmen den Strich zurück');
    await page.evaluate(async()=>{for(const [n,x] of [[31,500],[32,600],[33,650]])finger('pointerdown',n,x,500);await new Promise(r=>setTimeout(r,60));for(const [n,x] of [[31,500],[32,600],[33,650]])finger('pointerup',n,x,500)});await page.waitForTimeout(60);assert.ok(await dunkler(page,80,450,360),'drei Finger holen ihn wieder');
    await t.stift('radierer');await page.evaluate(()=>zeichne(kurve(t=>[450,260+t*140])));await page.waitForTimeout(60);assert.ok(await heller(page,200,450,300,2)&&await heller(page,200,450,360,2));assert.ok(await dunkler(page,80,300,300)&&await dunkler(page,80,600,360),'der Rest der Striche bleibt');
    await page.click('[data-undo]');await page.waitForTimeout(60);assert.ok(await dunkler(page,80,450,300),'Radieren ist ein Schritt');await t.gesichert(8);assert.equal((await t.dinge()).dinge.length,2);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Wer schon zeichnet, während die Seite noch auf ihre Größe wächst, trifft genau',async()=>{
  const t=await seite();const {page}=t;
  try{
    await t.neu();await page.waitForFunction(()=>!document.querySelector('.sz-tisch').getAnimations({subtree:true}).some(a=>a.playState==='running'&&a.effect.target===document.querySelector('.sz-tisch')));
    const m=await page.evaluate(async()=>{const e=document.querySelector('.sz-tisch');e.style.animation='none';e.style.transform='scale(.9)';const r=document.querySelector('.sz-tafel').getBoundingClientRect();await zeichne(kurve(t=>[300+t*400,300]));e.style.transform='';return [r.left,r.top]});
    const x=q=>(q-m[0])/.9,y=q=>(q-m[1])/.9;await page.waitForTimeout(60);assert.ok(await dunkler(page,80,x(320),y(300))&&await dunkler(page,80,x(690),y(300)),'der Strich liegt, wo der Stift war');
    await page.evaluate(()=>zeichne(kurve(t=>[300+t*400,500])));await t.gesichert(2);
    const l=await page.evaluate(()=>{const K=window.TBA_SKIZZE_KERN;return window.__db.office_skizze_schritte.flatMap(z=>z.was).map(([,x])=>K.punkteVon(x)).map(p=>[p.at(-1)[0]-p[0][0],Math.abs(p.at(-1)[1]-p[0][1])])});
    assert.ok(Math.abs(l[0][0]*.9-l[1][0])<.3,JSON.stringify(l));assert.ok(l[0][1]<.2,JSON.stringify(l));assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Die Leiste: Jeder Stift ist die Linie, die er zieht; Stärke über Rand, Ziehen und Tasten, ein eigener Satz, der bleibt',async()=>{
  const t=await seite();const {page}=t;const stifte=()=>page.evaluate(()=>[...document.querySelectorAll('.sz-strich')].map(b=>[b.dataset.stift,b.lastChild.textContent,b.getAttribute('aria-pressed')==='true']));
  // Wie dunkel und wie bunt ist die Linie in ihrem Feld?
  const linie=k=>page.evaluate(k=>{const c=document.querySelector('.sz-strich[data-stift="'+k+'"] canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0,r=0,b=0,deckt=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>40){n++;r+=d[i];b+=d[i+2];deckt=Math.max(deckt,d[i+3])}return {n:n/(d.length/4),rot:n&&r/n-b/n>60,blau:n&&b/n-r/n>30,deckt}},k);
  try{
    await t.neu();assert.deepEqual(await stifte(),[['fein','0,35',false],['feder','0,7',true],['blei','0,5',false],['marker','5,6',false],['pinsel','2,8',false]]);
    assert.equal(await page.locator('.sz-dock svg').count()>0,true);assert.equal(await page.locator('.sz-strich svg').count(),0,'keine Bilder von Stiften');
    const f=await linie('fein'),fe=await linie('feder'),m=await linie('marker');assert.ok(f.n>.01&&fe.n>f.n*1.4&&m.n>fe.n,'stärker heißt mehr Tinte: '+[f.n,fe.n,m.n]);assert.ok(m.deckt<200,'der Marker deckt nicht');
    assert.match(await page.getAttribute('.sz-strich[data-stift=feder]','aria-label'),/^Füller, 0,7 mm, Tinte$/);
    // Der Regler am Rand geht in den Stufen der Tuschefüller; daneben steht, wie stark es wird. Pfeiltasten gehen auch.
    const r=await page.locator('[data-schieber=g]').boundingBox();await page.mouse.move(r.x+16,r.y+70);await page.mouse.down();await page.mouse.move(r.x+16,r.y+50,{steps:4});assert.match(await page.textContent('.sz-zeigt b'),/^(1,4|2) mm$/);await page.mouse.up();
    const g=(await stifte())[1][1];assert.ok(['1,4','2'].includes(g),g);await page.focus('[data-schieber=g]');await page.keyboard.press('ArrowDown');assert.equal((await stifte())[1][1],g==='2'?'1,4':'1');
    await page.focus('[data-schieber=o]');for(let i=0;i<10;i++)await page.keyboard.press('ArrowDown');assert.equal(await page.getAttribute('[data-schieber=o]','aria-valuetext'),'50 %');assert.ok((await linie('feder')).deckt<140);
    await page.evaluate(()=>zeichne(kurve(t=>[300+t*300,300])));await t.gesichert(1);assert.equal((await t.dinge()).dinge[0].o,.5);assert.equal((await t.dinge()).dinge[0].w,'feder');
    // Auf einer Linie nach oben ziehen: stärker, und das Loslassen tippt sie nicht an
    await page.evaluate(()=>{const b=document.querySelector('.sz-strich[data-stift=fein]'),q=b.getBoundingClientRect(),e=(t,y)=>b.dispatchEvent(new PointerEvent(t,{bubbles:true,pointerId:7,pointerType:'touch',clientX:q.left+20,clientY:y}));e('pointerdown',q.top+20);e('pointermove',q.top+4);e('pointermove',q.top-28);e('pointerup',q.top-28);b.click()});
    assert.deepEqual((await stifte())[0],['fein','0,7',true]);assert.equal(await page.locator('.sz-blase').count(),0);await page.mouse.click(500,560);await page.keyboard.press(',');assert.equal((await stifte())[0][1],'0,5','Komma: dünner');
    // Ein zweiter Stift derselben Art, mit eigener Farbe; er bleibt beim nächsten Öffnen
    await page.click('.sz-strich[data-stift=fein]');await page.click('[data-satz=dazu]');await page.click('.sz-farben [data-farbe=rot]');assert.deepEqual((await stifte()).map(x=>x[0]),['fein','fein-2','feder','blei','marker','pinsel']);assert.ok((await linie('fein-2')).rot&&!(await linie('fein')).rot);
    await page.click('.sz-strich[data-stift=blei]');await page.click('.sz-strich[data-stift=blei]');await page.click('.sz-blase [data-art=marker]');await page.keyboard.press('Escape');assert.match(await page.getAttribute('.sz-strich[data-stift=blei]','aria-label'),/^Marker, 5,6 mm/);
    await page.click('.sz-strich[data-stift=pinsel]');await page.click('.sz-strich[data-stift=pinsel]');await page.click('[data-satz=weg]');assert.equal((await stifte()).length,5);await page.click('[data-meldung] button');assert.equal((await stifte()).length,6);await page.click('.sz-strich[data-stift=pinsel]');await page.click('[data-satz=weg]');
    await page.keyboard.press('2');assert.equal((await stifte())[1][2],true,'Ziffern folgen der Leiste');await page.evaluate(()=>zeichne(kurve(t=>[300+t*300,360])));await t.gesichert(3);assert.deepEqual((({w,c})=>[w,c])((await t.dinge()).dinge.at(-1)),['fein','#c43a2c']);
    await page.click('[data-zurueck]');await page.locator('.sz-tisch').waitFor({state:'detached'});await t.neu();assert.deepEqual((await stifte()).map(x=>x[0]),['fein','fein-2','feder','blei','marker']);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Pipette: ein ruhender Finger nimmt die Farbe auf, ein Handballen nicht; vier Finger zeigen nur die Zeichnung',async()=>{
  const t=await seite({},{merken:{gezeigt:true,stift:true}});const {page}=t;const farbe=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('tba-skizze-stifte')).stifte.feder.c);
  const halten=(x,y,breit)=>page.evaluate(([x,y,b])=>{const c=document.querySelector('.sz-nass'),e=t=>c.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:31,pointerType:'touch',clientX:x,clientY:y,width:b,height:b}));e('pointerdown');return new Promise(r=>setTimeout(()=>{const an=!document.querySelector('.sz-pipette').hidden;e('pointerup');r(an)},700))},[x,y,breit]);
  try{
    await t.neu();await t.stift('marker');await page.click('.sz-farben [data-farbe=blau]');await page.evaluate(()=>zeichne(kurve(t=>[300+t*300,300])));await t.stift('feder');const vorher=await farbe();
    assert.equal(await halten(450,300,90),false,'der Handballen ist breit');assert.equal(await farbe(),vorher);assert.equal(await halten(450,300,24),true);const c=await farbe();assert.match(c,/^#[0-9a-f]{6}$/);assert.ok(parseInt(c.slice(5),16)-parseInt(c.slice(1,3),16)>30,'das Blau des Markers, wie es auf dem Blatt steht: '+c);
    await t.gesichert(1);assert.equal((await t.dinge()).dinge.length,1,'gezeichnet hat der Finger nichts');
    // Über die Palette, mit dem Stift; danach zeichnet er wieder
    await page.click('[data-palette]');await page.click('[data-pipette]');await page.evaluate(()=>{const c=document.querySelector('.sz-nass'),e=t=>c.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:5,pointerType:'pen',clientX:700,clientY:500}));e('pointerdown');e('pointerup')});assert.equal(await farbe(),'#ffffff');assert.equal(await page.getAttribute('.sz-strich[data-stift=feder]','aria-pressed'),'true');assert.equal(await page.locator('.sz-strich.hell').count(),1,'weiße Tinte ist in der Leiste zu sehen');
    const vier=()=>page.evaluate(async()=>{const l=[[41,400],[42,470],[43,540],[44,610]];for(const [n,x] of l)finger('pointerdown',n,x,500);await new Promise(r=>setTimeout(r,60));for(const [n,x] of l)finger('pointerup',n,x,500)});
    await vier();assert.equal(await page.locator('.sz-dock').isVisible(),false);assert.equal(await page.locator('.sz-oben').isVisible(),false);await page.evaluate(()=>zeichne(kurve(t=>[300+t*200,420])));await t.gesichert(2);await page.click('[data-kahl]');assert.equal(await page.locator('.sz-dock').isVisible(),true);await vier();await vier();assert.equal(await page.locator('.sz-dock').isVisible(),true);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Am Telefon passt die Leiste ohne Schieben; die übrigen Werkzeuge liegen mit Namen hinter dem Plus',async()=>{
  const t=await seite({},{viewport:{width:390,height:844}});const {page}=t;
  try{
    await t.neu();const m=await page.evaluate(()=>{const s=document.querySelector('.sz-stifte'),d=document.querySelector('.sz-dock').getBoundingClientRect();return {stifte:s.scrollWidth-s.clientWidth,links:d.left,rechts:innerWidth-d.right,regler:getComputedStyle(document.querySelector('.sz-rand')).display}});assert.ok(m.stifte<=1&&m.links>=0&&m.rechts>=0,JSON.stringify(m));assert.equal(m.regler,'none');
    await page.click('[data-weitere]');assert.deepEqual(await page.locator('.sz-weitereliste span').allTextContents(),['Auswählen','Linien und Formen','Bauen','Text','Schablonen','Marke']);await page.click('[data-w=lasso]');assert.equal(await page.locator('.sz-weitere.an').count(),1);await page.evaluate(()=>document.querySelector('.sz-strich').click());assert.equal(await page.locator('.sz-weitere.an').count(),0);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

// Kreis mit dem Lasso um eine Stelle
const kreis=(page,x,y,r)=>page.evaluate(([x,y,r])=>zeichne(kurve(t=>[x+r*Math.cos(t*6.4),y+r*.6*Math.sin(t*6.4)])),[x,y,r]);

test('Die Leiste der Auswahl steht gleich an der Auswahl; auf neuem Papier liegt der letzte Stift in der Hand; ein langer Dialog beginnt oben',async()=>{
  const t=await seite();const {page}=t;
  try{
    await t.neu();await t.stift('blei');await page.evaluate(()=>zeichne(kurve(t=>[560+t*120,430])));await t.gesichert(1);await t.stift('lasso');await kreis(page,620,430,130);await page.locator('[data-auswahl]:not([hidden])').waitFor();
    const m=await page.evaluate(()=>{const a=document.querySelector('[data-auswahl]').getBoundingClientRect(),w=document.querySelector('.sz-wahl').getBoundingClientRect();return {x:a.left+a.width/2-(w.left+w.width/2),y:w.top-a.bottom}});assert.ok(Math.abs(m.x)<3&&m.y>0&&m.y<70,'ohne zu schieben oder zu zoomen: '+JSON.stringify(m));
    await page.keyboard.press('Escape');await t.stift('radierer');await page.click('[data-blaetter]');await page.click('.sz-blattwahl [data-neu]');await page.waitForFunction(()=>document.querySelector('.sz-strich[data-stift=blei]').getAttribute('aria-pressed')==='true');assert.equal(await page.getAttribute('.sz-hand [data-stift=radierer]','aria-pressed'),'false');await page.keyboard.press('Escape');
    await page.setViewportSize({width:1180,height:560});await page.click('[data-mehr]');await page.click('[data-hilfe]');const h=await page.evaluate(()=>{const q=document.querySelector('.sz-dialog');return [q.scrollTop,q.scrollHeight>q.clientHeight+20,q.querySelector('h2').getBoundingClientRect().top>0]});assert.deepEqual(h,[0,true,true]);await page.keyboard.press('Escape');await page.locator('.sz-dialog').waitFor({state:'detached'});
    // In einem niedrigen Fenster stünde die Meldung auf der Leiste der Auswahl; dann geht sie nach oben. Sonst bleibt sie unten.
    const beide=()=>page.evaluate(()=>{const b=n=>document.querySelector(n).getBoundingClientRect(),m=b('.sz-meldung'),a=b('.sz-auswahl');return {frei:m.right<=a.left||a.right<=m.left||m.bottom<=a.top||a.bottom<=m.top,oben:m.top<innerHeight/2}});
    await page.setViewportSize({width:844,height:390});await page.waitForTimeout(300);await t.stift('blei');await page.evaluate(()=>zeichne(kurve(t=>[380+t*90,140+t*75])));await t.stift('lasso');await kreis(page,425,178,100);await page.locator('[data-auswahl]:not([hidden])').waitFor();await page.keyboard.press('Control+c');await t.meldung('Kopiert');await page.waitForTimeout(100);assert.deepEqual(await beide(),{frei:true,oben:true});
    await page.keyboard.press('Escape');await page.setViewportSize({width:1180,height:820});await page.waitForTimeout(300);await kreis(page,593,405,130);await page.locator('[data-auswahl]:not([hidden])').waitFor();await page.keyboard.press('Control+c');await page.waitForTimeout(100);assert.deepEqual(await beide(),{frei:true,oben:false});assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Am Telefon: Meldungen nutzen die Breite, ein Text am Rand bricht um und bleibt so; quer steht das Modell neben dem Blatt',async()=>{
  const t=await seite({},{viewport:{width:390,height:844}});const {page}=t;
  try{
    await t.neu();await page.click('[data-weitere]');await page.click('[data-w=text]');await page.mouse.click(340,300);await page.keyboard.type('Eingang von Süden, Licht von oben, die Treppe an der Nordwand');const f=await page.evaluate(()=>{const r=document.querySelector('.sz-text').getBoundingClientRect();return {links:r.left,rechts:innerWidth-r.right,hoch:r.height,breit:r.width}});
    assert.ok(f.links>=0&&f.rechts>=8&&f.breit>200&&f.hoch>40,JSON.stringify(f));await page.keyboard.press('Escape');await t.gesichert(1);const x=(await t.dinge()).dinge[0];assert.ok(x.t.split('\n').length>1,'die Zeilen bleiben, wie sie standen');assert.equal(x.t.replace(/\n/g,' '),'Eingang von Süden, Licht von oben, die Treppe an der Nordwand');
    const k=await page.evaluate(()=>{const a=window.TBA_SKIZZE_KERN.ausmass([...window.__db.office_skizze_schritte].flatMap(z=>z.was).at(-1)[1]);return a[2]-a[0]});assert.ok(k>0);
    await page.click('[data-blaetter]');await page.click('.sz-blattwahl [data-neu]');await t.meldung('Neues Transparentpapier');assert.ok((await page.locator('.sz-meldung').boundingBox()).width>330,'die Meldung nutzt die Breite');await page.keyboard.press('Escape');
    await page.click('[data-mehr]');assert.equal(await page.locator('.sz-randwahl').isVisible(),false,'einen Regler am Rand gibt es hier nicht');await page.keyboard.press('Escape');
    // Quer, mit einem Haus und dem Modell: Zum Zeichnen bleibt mehr als die Hälfte der Höhe.
    await page.setViewportSize({width:844,height:390});await page.waitForTimeout(300);await t.stift('bau');await page.evaluate(()=>zeichne([[180,110],[330,190]].flatMap((p,i,l)=>i?[]:kurve(t=>[p[0]+(l[1][0]-p[0])*t,p[1]+(l[1][1]-p[1])*t]))));await page.locator('.sz-raum:not([hidden])').waitFor();await page.waitForTimeout(400);
    const q=await page.evaluate(()=>{const b=n=>{const e=document.querySelector(n),r=e?.getBoundingClientRect();return r&&r.width?[r.left,r.top,r.right,r.bottom]:null};return {tisch:b('.sz-tisch'),raum:b('.sz-raum'),oben:b('.sz-oben'),dock:b('.sz-dock'),bau:b('.sz-bauwahl')}});
    assert.ok(q.raum[0]>=q.tisch[2]-1&&q.raum[1]<=0&&q.raum[3]>=389,'daneben, nicht darunter: '+JSON.stringify(q));assert.ok(q.bau[1]-q.oben[3]>160,'Platz zum Zeichnen: '+JSON.stringify(q));assert.ok(q.dock[2]<=q.tisch[2]&&q.bau[3]<=q.dock[1],'nichts liegt übereinander');assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Ausgeben: Knöpfe nur, wo sie etwas tun; eine kleine Skizze auf A3 heißt vergrößert; der Name der Datei ist sauber; der Grundriss schneidet nichts ab',async()=>{
  const t=await seite();const {page}=t;
  try{
    await page.click('[data-start=blatt]');await t.offen();await page.evaluate(()=>zeichne(kurve(t=>[300+t*100,300])));await t.gesichert(1);
    await page.click('[data-mehr]');await page.click('.sz-blase [data-name]');await page.fill('.sz-dialog input','Haus/Garten: «Nord» & West!');await page.click('.sz-dialog button[type=submit],.sz-dialog .btn-primary');await page.locator('.sz-dialog').waitFor({state:'detached'});
    await page.click('[data-mehr]');await page.click('.sz-blase [data-mass]');await page.click('.sz-massliste [data-m="100"]');
    await page.evaluate(()=>{delete navigator.canShare;Object.defineProperty(navigator,'canShare',{configurable:true,value:undefined})});await page.click('[data-mehr]');await page.click('[data-aus=teilen]');assert.equal(await page.locator('.sz-dialog [data-w=teilen]').isVisible(),false,'dieses Gerät teilt nicht');assert.equal(await page.locator('.sz-dialog .btn-primary:visible').count(),1);
    await page.check('.sz-dialog [value=A3]');await page.waitForFunction(()=>/Fertig/.test(document.querySelector('.sz-ausstand')?.textContent||''),null,{timeout:20000});const [l]=await Promise.all([page.waitForEvent('download'),page.click('.sz-dialog [data-w=laden]')]);assert.match(l.suggestedFilename(),/^2701_Haus Garten Nord West_\d{4}-\d\d-\d\d\.pdf$/);
    const doc=await PDFDocument.load(fs.readFileSync(await l.path())),inhalt=doc.context.enumerateIndirectObjects().filter(([,o])=>o instanceof PDFRawStream&&!o.dict.get(PDFName.of('Subtype'))).map(([,o])=>Buffer.from(decodePDFRawStream(o).decode()).toString('latin1')).join('\n'),hex=q=>Buffer.from(q,'latin1').toString('hex');assert.ok(inhalt.toLowerCase().includes(hex('vergrößert, nicht im Maßstab')),'die Fußzeile sagt, was geschehen ist');assert.deepEqual(t.fehler,[]);
    // Wände in 1:100 und ein Text, der über die Hausecke hinausläuft: Er kommt ganz mit.
    const r=await page.evaluate(()=>{const K=window.TBA_SKIZZE_KERN,A=window.TBA_SKIZZE_AUSGABE,w=(i,...ax)=>['+',{i,a:'e',e:'wand',b:'b1',ax,s:4}],d=K.ausSchritten([{nr:1,was:[['s',{massstab:100}],['b',{id:'b1',name:'Blatt 1',da:1}],w('w1',100,100,200,100),w('w2',200,100,200,180),w('w3',200,180,100,180),w('w4',100,180,100,100),['+',{i:'t1',a:'t',b:'b1',x:190,y:140,t:'Terrasse nach Westen',g:4,c:'#1b1c1e'}],['+',{i:'t2',a:'t',b:'b1',x:400,y:400,t:'weit weg',g:4,c:'#1b1c1e'}]]}]);return {feld:A.hausfeld(d),text:K.ausmass(d.dinge.get('t1')),weit:K.ausmass(d.dinge.get('t2'))}});
    assert.ok(r.feld[0]<=88&&r.feld[1]<=88&&r.feld[3]>=192,JSON.stringify(r));assert.ok(r.feld[2]>=r.text[2],'der Text ist ganz auf dem Blatt: '+JSON.stringify(r));assert.ok(r.feld[2]<r.weit[0],'was nicht bis ans Haus reicht, bleibt weg');
  }finally{await t.ctx.close()}
});

test('Handballen und Finger: Ist der Stift da, malt kein Finger mehr; ohne Stift zeichnet er',async()=>{
  const t=await seite();const {page}=t;
  try{
    await t.neu();await page.evaluate(()=>zeichne(kurve(t=>[200+t*300,250]),{art:'touch'}));await t.gesichert(1);assert.equal((await t.dinge()).dinge[0].e,undefined,'ein Finger hat keinen Druck');
    await page.evaluate(async()=>{finger('pointerdown',41,700,600);await zeichne(kurve(t=>[200+t*300,320]));finger('pointermove',41,704,610);finger('pointerup',41,704,610)});await t.gesichert(2);await t.meldung('Ihr Stift ist da');
    const vorher=await page.evaluate(()=>document.querySelector('[data-zoom]').textContent);await page.evaluate(()=>zeichne(kurve(t=>[300+t*200,500-t*90]),{art:'touch',nr:44}));await page.waitForTimeout(1200);
    assert.equal((await t.dinge()).dinge.length,2,'der Finger hat geschoben, nicht gezeichnet');assert.ok(await heller(page,200,250,250,2),'das Papier ist gewandert');assert.equal(await page.evaluate(()=>document.querySelector('[data-zoom]').textContent),vorher);
    await page.evaluate(async()=>{finger('pointerdown',51,500,400);finger('pointerdown',52,600,400);for(let i=1;i<=8;i++){finger('pointermove',51,500-i*10,400);finger('pointermove',52,600+i*10,400);await new Promise(r=>setTimeout(r,16))}finger('pointerup',51,420,400);finger('pointerup',52,680,400)});assert.ok(parseInt(await page.evaluate(()=>document.querySelector('[data-zoom]').textContent))>200,'zwei Finger zoomen');assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Still halten macht aus dem Strich eine Form; Formen ziehen, Flächen und Maße kennen den Maßstab',async()=>{
  const t=await seite();const {page}=t;
  try{
    await t.neu();await page.evaluate(()=>zeichne([...kurve(t=>[200+t*200,200+3*Math.sin(t*20)],30),...kurve(t=>[400,200+t*150],30),...kurve(t=>[400-t*200,350+3*Math.sin(t*20)],30),...kurve(t=>[200,350-t*146],30)],{halt:900}));await t.gesichert(1);assert.equal((await t.dinge()).dinge[0].form,'rechteck');
    await page.click('[data-massstab]');await page.click('[data-m="100"]');await t.stift('form');await page.click('[data-form=mass]');const mm=await page.evaluate(()=>5.2);await page.evaluate(()=>zeichne(kurve(t=>[500+t*260,200+t*2],12)));
    await t.stift('form');await page.click('[data-form=flaeche]');await page.evaluate(()=>zeichne([...kurve(t=>[500+t*260,300],30),...kurve(t=>[760,300+t*156],30),...kurve(t=>[760-t*260,456],30),...kurve(t=>[500,456-t*150],30)],{halt:900}));await t.gesichert(4);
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
    await page.click('[data-blaetter]');await page.locator('[data-sicht]').first().click();await page.keyboard.press('Escape');await page.waitForTimeout(400);assert.ok(await heller(page,150,450,480,2));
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
    await page.evaluate(([s,wer])=>{const K=TBA_SKIZZE_KERN,l=kurve(t=>[60+t*40,60],20).map(p=>[...p,.6,0]),z={id:'x',nr:++window.__nr,skizze_id:s,kennung:'fremdfremd12',person:wer,was:[['+',{i:'fremd1',a:'s',b:'b0',w:'feder',c:'#c43a2c',g:1.4,e:1,p:K.packe(l,6)}]]};window.__db.office_skizze_schritte.push(z);window.__live('skizze-'+s,'postgres_changes',{new:z});window.__dabei={['skizze-'+s]:{[wer]:[{name:'Bruno Muster'}]}};window.__live('skizze-'+s,'presence',{})},[s,id(900)]);
    await page.waitForTimeout(150);const ort=await page.evaluate(()=>{const z=5.2;return [24+80*z,76+60*z]});assert.ok(await dunkler(page,170,ort[0],ort[1],4),'der fremde Strich ist da');assert.equal(await page.locator('.sz-dabei span').innerText(),'BM');await t.foto('zu-zweit');
    await page.click('[data-undo]');await page.waitForTimeout(80);assert.ok(await heller(page,200,350,250,2));assert.ok(await dunkler(page,170,ort[0],ort[1],4));assert.ok(await page.locator('[data-undo]').isDisabled());assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Auswählen, verschieben, duplizieren, umfärben, Text und Schablone, auch mit der Tastatur',async()=>{
  const t=await seite({},{touch:false,viewport:{width:1440,height:900}});const {page}=t;
  try{
    await t.neu();await page.mouse.move(300,300);await page.mouse.down();for(let i=1;i<=20;i++)await page.mouse.move(300+i*10,300+Math.sin(i/3)*20);await page.mouse.up();await page.keyboard.press('l');await page.mouse.click(400,300+Math.sin(10/3)*20);assert.ok(await page.locator('[data-auswahl]').isVisible());
    await page.click('[data-kopieren]');await t.gesichert(2);await page.click('[data-umfaerben]');await page.click('.sz-blase [data-farbe=rot]');await t.gesichert(3);await page.keyboard.press('Escape');let d=await t.dinge();assert.equal(d.dinge.length,2);assert.equal(d.dinge[1].c,'#c43a2c');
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
    office_skizze_schritte:[{nr:1,skizze_id:id(140),kennung:'aaaaaaaa11',person:ICH,created_at:'2026-12-20T10:00:00Z',was:[['b',{id:'eins',name:'Blatt 1',da:1,h:1}],['+',{i:'bild1',a:'u',b:'eins',x:0,y:0,w:200,v:1,art:'bild',name:'Foto.png',pfad:foto}],['+',{i:'text1',a:'t',b:'eins',x:10,y:20,t:'Riss prüfen',c:'#c43a2c',g:18}]]}]},{adresse:'?buch=eigen',bilder:{[foto]:'data:image/png;base64,'+FOTO.toString('base64')}});const {page}=t;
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

const listen={isabella_tasks:[],minds_work_task_assignees:[],office_projektdokumente:[],office_projektdokument_zeilen:[],office_project_members:[{project_id:P,user_id:ICH},{project_id:P,user_id:id(900)}]};
const punkt=(page,x,y)=>page.touchscreen.tap(x,y);

test('Eine Marke wird zur Aufgabe: mit dem Ausschnitt, der Person und dem Plan darunter; ist sie erledigt, wird die Marke grün',async()=>{
  const t=await seite(listen);const {page}=t;
  try{
    await page.click('[data-start=plan]');await page.locator('.sz-planliste button').first().click();await t.offen();await page.locator('.sz-mass.an').waitFor();await t.stift('marke');await punkt(page,420,330);
    const b=page.locator('.sz-marke');await b.waitFor();assert.match(await b.innerText(),/Marke 1/);await b.locator('[data-art=aufgabe]').click();await b.locator('[data-los]').click();await t.meldung('Bitte sagen, was hier ist');
    // Kommen die Namen des Teams erst später an, geht nichts verloren, was inzwischen geschrieben ist.
    await b.locator('[data-art=notiz]').click();await page.evaluate(()=>{window.__traege={office_members:500}});await b.locator('[data-art=aufgabe]').click();await b.locator('[data-text]').fill('Stütze um 40 cm nach Norden, damit die Tür frei bleibt');await b.locator('[data-wer]').waitFor();assert.equal(await b.locator('[data-text]').inputValue(),'Stütze um 40 cm nach Norden, damit die Tür frei bleibt');assert.equal(await page.evaluate(()=>document.activeElement.matches('.sz-marke [data-text]')),true,'der Zeiger bleibt im Text');await b.locator('[data-wer]').selectOption({label:'Bruno Muster'});await b.locator('[data-bis]').fill('2099-01-12');await t.foto('marke');await b.locator('[data-los]').click();await t.meldung('Steht im Planner');
    const [a]=await t.db('isabella_tasks');assert.equal(a.title,'Stütze um 40 cm nach Norden, damit die Tür frei bleibt');assert.equal(a.project_id,P);assert.equal(a.due_date,'2099-01-12');assert.equal(a.assignee_person_id,id(900));assert.match(a.notes,/Plan: 2701-3-GR-EG-01, Index b\nAus: Skizze «.*», Marke 1\./);
    assert.deepEqual((await t.db('minds_work_task_assignees')).map(x=>[x.task_id,x.person_id,x.user_id]),[[a.id,id(900),ICH]]);const [bild]=a.attachments;assert.equal(bild.mime,'image/jpeg');assert.ok(bild.path.startsWith(ICH+'/'+P+'/tasks/'+a.id+'/')&&bild.size>2000,JSON.stringify(bild));
    await page.waitForFunction(()=>window.__db.office_skizze_schritte.flatMap(z=>z.was).some(o=>o[0]==='~'&&o[2].ref));const m=(await t.dinge()).dinge.find(x=>x.a==='m');assert.deepEqual(m.ref,{art:'aufgabe',id:a.id});assert.equal(m.t,a.title);assert.deepEqual(a.metadata.skizze,{id:(await t.db('office_skizzen'))[0].id,marke:m.i,nr:1});assert.match(await b.innerText(),/Aufgabe · offen · Bruno Muster · bis 12\.01\.2099/);await t.foto('marke-aufgabe');
    // Erledigt im Planner: Beim nächsten Blick auf die Skizze ist die Marke grün, und das bleibt gesichert.
    await page.evaluate(()=>{window.__db.isabella_tasks[0].completed_at='2026-12-23T10:00:00Z';document.dispatchEvent(new Event('visibilitychange'))});await page.waitForFunction(()=>window.__db.office_skizze_schritte.flatMap(z=>z.was).some(o=>o[0]==='~'&&o[2].erledigt===1));assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Klären und Fragen: Der Punkt steht mit Plan, Index und Zuständigem in der Liste; die Antwort steht danach an der Marke',async()=>{
  const t=await seite(listen);const {page}=t;
  try{
    await page.click('[data-start=plan]');await page.locator('.sz-planliste button').first().click();await t.offen();await page.locator('.sz-mass.an').waitFor();await t.stift('marke');
    const b=page.locator('.sz-marke');for(const [x,y,art,wer,text] of [[400,300,'klaerung','HLS','Schacht trifft auf den Unterzug'],[520,360,'frage','TWP','Kann die Wand hier entfallen?']]){await punkt(page,x,y);await b.waitFor();await b.locator('[data-art='+art+']').click();await b.locator('[data-text]').fill(text);await b.locator('[data-wer]').selectOption(wer);await b.locator('[data-los]').click();await b.locator('[data-hin]').waitFor();await page.keyboard.press('Escape');await b.waitFor({state:'detached'})}
    const doks=await t.db('office_projektdokumente'),z=await t.db('office_projektdokument_zeilen'),von=a=>z.find(x=>x.dokument_id===doks.find(d=>d.art===a).id).daten;assert.deepEqual(doks.map(d=>d.art).sort(),['fragenliste','klaerungsliste']);
    const k=von('klaerungsliste');assert.deepEqual([k.sachverhalt,k.verantwortlich,k.disziplinen,k.plan,k.ort,k.status,k.ag],['Schacht trifft auf den Unterzug','HLS',['HLS'],'2701-3-GR-EG-01 · Index b','Grundriss Erdgeschoss','offen','nein']);assert.match(k.protokoll,/Skizze «.*», Marke 1/);
    const f=von('fragenliste');assert.deepEqual([f.frage,f.disziplin,f.wer,f.grundlage,f.status],['Kann die Wand hier entfallen?','TWP','Architektur → Fachplanung','2701-3-GR-EG-01 · Index b','offen']);
    // Die Antwort kommt in der Fragenliste an und steht an der Stelle
    await page.evaluate(()=>{const z=window.__db.office_projektdokument_zeilen.find(x=>x.daten.frage);z.daten.antwort='Ja, mit einem Unterzug HEB 200';z.daten.status='beantwortet';document.dispatchEvent(new Event('visibilitychange'))});await page.waitForFunction(()=>window.__db.office_skizze_schritte.flatMap(z=>z.was).some(o=>o[0]==='~'&&o[2].erledigt===1));
    await t.stift('marke');const l=page.locator('.sz-markenliste');await l.waitFor();assert.match(await l.innerText(),/Schacht trifft auf den Unterzug\s*Punkt 1 · offen · Haustechnik/);await t.foto('marken-liste');await l.locator('[data-m]').nth(1).click();await b.waitFor();assert.match(await b.innerText(),/Frage 1 · beantwortet · Tragwerk[\s\S]*Ja, mit einem Unterzug HEB 200/);await t.foto('marke-antwort');assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Marken im eigenen Buch bleiben Notizen; mit dem Finger auf eine Marke tippen öffnet sie, und was dort steht, findet die Suche',async()=>{
  const t=await seite(listen,{adresse:'?projekt='+P+'&eigen=1',merken:{gezeigt:true,stift:true}});const {page}=t;
  try{
    await t.neu();await t.stift('marke');await page.evaluate(()=>zeichne([[500,400],[500,400]],{art:'pen'}));const b=page.locator('.sz-marke');await b.waitFor();assert.equal(await b.locator('[data-art]').count(),0);await b.locator('[data-text]').fill('Handlauf in Eiche');await page.keyboard.press('Escape');await b.waitFor({state:'detached'});
    await t.stift('feder');await punkt(page,500,385);await b.waitFor();assert.equal(await b.locator('[data-text]').inputValue(),'Handlauf in Eiche');await b.locator('[data-weg]').click();await t.meldung('Marke gelöscht');await page.click('[data-undo]');await punkt(page,500,385);await b.waitFor();await page.keyboard.press('Escape');
    // Auch mit dem Stift in der Hand setzt ein Finger eine Marke, wenn das Werkzeug gewählt ist
    await t.stift('marke');await punkt(page,300,300);await b.waitFor();assert.match(await b.innerText(),/Marke 2/);
    // Ohne ein Wort bleibt keine Marke liegen; danebentippen schließt nur das Blatt
    await punkt(page,700,250);await b.waitFor({state:'detached'});await page.waitForTimeout(1300);assert.deepEqual((await t.dinge()).dinge.filter(x=>x.a==='m').map(x=>x.nr),[1]);
    await page.click('[data-zurueck]');await page.locator('.sz-tisch').waitFor({state:'detached'});await page.waitForFunction(()=>/Eiche/.test(window.__db.office_skizzen[0].lesetext));assert.equal((await t.db('isabella_tasks')).length,0);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Ein neuer Index: Das Buch sagt es, tauscht den Plan an Ort und Stelle und zeigt gelb, was sich geändert hat; beides lässt sich zurücknehmen',async()=>{
  const t=await seite(listen);const {page}=t;
  try{
    await page.click('[data-start=plan]');await page.locator('.sz-planliste button').first().click();await t.offen();await page.locator('.sz-mass.an').waitFor();await t.stift('feder');await page.evaluate(()=>zeichne(kurve(t=>[400+t*200,300])));await t.gesichert(4);await page.click('[data-zurueck]');await page.locator('.sz-tisch').waitFor({state:'detached'});
    const vorher=(await t.dinge()).dinge.find(x=>x.a==='u');
    await page.evaluate(([f,p,bild])=>{window.__bilder['p/planc']=bild;window.__db.minds_work_files.push({id:f,project_id:p,user_id:'x',folder_id:null,name:'2701-3-GR-EG-01_c.pdf',mime_type:'application/pdf',size_bytes:9000,storage_path:'p/planc',created_at:'2026-12-21T09:00:00Z',metadata:{}});window.__db.office_ausgaben.push({id:'neu',project_id:p,status:'ausgegeben',datum:'2026-12-21',created_at:'2026-12-21T09:00:00Z',inhalt:{plaene:[{datei_id:f,name:'2701-3-GR-EG-01_c.pdf',nummer:'2701-3-GR-EG-01',titel:'Grundriss Erdgeschoss',index:'c',massstab:'1:100'}]}})},[id(2),P,PLANC]);
    await page.locator('.sb-karte [data-oeffne]').click();await t.offen();const f=page.locator('[data-fassung]');await f.waitFor();assert.match(await f.innerText(),/Grundriss Erdgeschoss: Index c vom 21\.12\. ist da\. Darunter liegt noch b\./);await t.foto('neuer-index');await f.locator('[data-f=ja]').click();await t.meldung('Gelb ist, was sich geändert hat');
    await page.waitForFunction(()=>window.__db.office_skizze_schritte.flatMap(z=>z.was).some(o=>o[0]==='b'&&/Geändert/.test(o[1].name||'')));let d=await t.dinge();const u=d.dinge.find(x=>x.a==='u');assert.deepEqual([u.i,u.x,u.y,u.w,u.v,u.datei,u.index],[vorher.i,vorher.x,vorher.y,vorher.w,vorher.v,id(2),'c']);assert.equal(d.dinge.filter(x=>x.a==='s').length,1);const b=d.blaetter.find(x=>/Geändert von b nach c/.test(x.name)),gelb=d.dinge.filter(x=>x.a==='f'&&x.b===b.id);
    // Die neue Wand steht im Plan bei 140 mm: Dort liegt ein gelbes Feld, und der Strich bleibt, wo er war.
    assert.ok(gelb.length&&await page.evaluate(()=>{const d=window.TBA_SKIZZE_KERN.ausSchritten([...window.__db.office_skizze_schritte].sort((a,b)=>a.nr-b.nr)),K=window.TBA_SKIZZE_KERN;return [...d.dinge.values()].some(x=>{if(x.a!=='f')return false;const k=K.ausmass(x);return k[0]<141.5&&k[2]>141.5&&k[3]-k[1]>40})}),JSON.stringify(gelb));await page.waitForTimeout(500);await t.foto('neuer-index-gelb');
    await page.click('[data-undo]');await page.click('[data-undo]');await page.waitForFunction(()=>{const d=window.TBA_SKIZZE_KERN.ausSchritten([...window.__db.office_skizze_schritte].sort((a,b)=>a.nr-b.nr));return [...d.dinge.values()].find(x=>x.a==='u').index==='b'&&d.blaetter.length===1});
    // «So lassen» gilt für diesen Index: Beim nächsten Öffnen fragt niemand mehr.
    await page.click('[data-zurueck]');await page.locator('.sz-tisch').waitFor({state:'detached'});await page.locator('.sb-karte [data-oeffne]').click();await t.offen();await f.waitFor();await f.locator('[data-f=nein]').click();await page.click('[data-zurueck]');await page.locator('.sz-tisch').waitFor({state:'detached'});await page.locator('.sb-karte [data-oeffne]').click();await t.offen();await page.waitForTimeout(900);assert.equal(await f.isVisible(),false);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Varianten zeigen: jedes Transparentpapier allein über demselben Plan, mit Wischen, Tippen und Pfeiltasten; die Skizze bleibt, wie sie war',async()=>{
  const t=await seite(listen);const {page}=t;
  try{
    await page.click('[data-start=plan]');await page.locator('.sz-planliste button').first().click();await t.offen();await page.locator('.sz-mass.an').waitFor();
    // Zwei Varianten: eine Wand links, eine rechts; dazu ein ausgeblendetes Blatt, das nicht gezeigt wird
    for(const x of [330,460,400]){await page.click('[data-blaetter]');await page.click('[data-neu]');await page.keyboard.press('Escape');await t.stift('pinsel');await page.evaluate(x=>zeichne(kurve(t=>[x,240+t*140]),{druck:()=>.9}),x)}
    await page.waitForFunction(()=>window.__db.office_skizze_schritte.flatMap(z=>z.was).filter(o=>o[0]==='+'&&o[1].a==='s').length===3);assert.equal((await t.dinge()).blaetter.length,4);await page.click('[data-blaetter]');await page.locator('[data-sicht]').first().click();await page.waitForTimeout(400);await page.locator('[data-schau]').click();const s=page.locator('.sz-schau');await s.waitFor();await page.waitForTimeout(450);
    const steht=()=>s.locator('p').innerText(),an=()=>page.evaluate(()=>{const c=document.querySelector('.sz-schaubild canvas.an'),g=c.getContext('2d'),f=c.width/innerWidth,dunkel=x=>{const d=g.getImageData(Math.round((x-6)*f),Math.round(c.height*.36),Math.round(12*f),4).data;let m=255;for(let i=0;i<d.length;i+=4)m=Math.min(m,(d[i]+d[i+1]+d[i+2])/3);return m};const spalten=[];for(let x=0;x<innerWidth;x+=4)if(dunkel(x)<70)spalten.push(x);return spalten});
    assert.match(await steht(),/1 von 2/);await t.foto('varianten-1');const a=await an();await page.keyboard.press('ArrowRight');await page.waitForTimeout(400);assert.match(await steht(),/2 von 2/);const b=await an();assert.notDeepEqual(a,b,'eine andere Wand über demselben Plan');assert.ok(a.some(x=>b.includes(x)),'der Plan bleibt stehen');await t.foto('varianten-2');
    // Wischen nach links geht weiter und fängt vorn wieder an; ein Tipp links geht zurück
    await page.evaluate(()=>{const p=document.querySelector('.sz-schaubild'),e=(t,x)=>p.dispatchEvent(new PointerEvent(t,{bubbles:true,clientX:x,clientY:300,pointerId:3}));e('pointerdown',700);e('pointerup',500)});assert.match(await steht(),/1 von 2/);await page.evaluate(()=>{const p=document.querySelector('.sz-schaubild'),e=(t,x)=>p.dispatchEvent(new PointerEvent(t,{bubbles:true,clientX:x,clientY:300,pointerId:3}));e('pointerdown',80);e('pointerup',80)});assert.match(await steht(),/2 von 2/);
    await page.keyboard.press('Escape');await s.waitFor({state:'detached'});assert.equal(await page.locator('.sz-tisch.da').count(),1,'nur die Schau ist zu');await page.waitForFunction(()=>window.__db.office_skizze_schritte.flatMap(z=>z.was).some(o=>o[0]==='b'&&o[1].da===0));const nach=await t.dinge();assert.deepEqual(nach.blaetter.map(q=>q.da!==0),[true,true,true,false]);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Aus der Planliste und dem Austausch: Der letzte Index liegt gleich darunter; von einem Plan ohne PDF sagt es das Buch',async()=>{
  const t=await seite(listen,{adresse:'?projekt='+P+'&plan=2701_3_gr_eg_01'});const {page}=t;
  try{
    await t.offen();await page.locator('.sz-mass.an').waitFor();await t.gesichert(1);const u=(await t.dinge()).dinge.find(x=>x.a==='u');assert.deepEqual([u.nummer,u.index,u.datei],['2701-3-GR-EG-01','b',id(1)]);assert.doesNotMatch(page.url(),/plan=/);
    await page.goto(page.url().split('?')[0]+'?projekt='+P+'&plan=2701-3-SN-AA-01');await page.waitForFunction(()=>/Von 2701-3-SN-AA-01 liegt noch kein PDF im Office/.test(document.querySelector('[data-melde]')?.textContent||''));assert.equal(await page.locator('.sz-tisch').count(),0);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Verschicken: Das PDF mit den Marken und ihren Texten liegt im Desktop und als Unterlage in einer neuen Ausgabe',async()=>{
  const t=await seite(listen);const {page}=t;
  try{
    await page.click('[data-start=plan]');await page.locator('.sz-planliste button').first().click();await t.offen();await page.locator('.sz-mass.an').waitFor();await t.stift('marke');await punkt(page,420,330);const b=page.locator('.sz-marke');await b.waitFor();await b.locator('[data-text]').fill('Schlitz für die Leitung, 12 × 25 cm');await page.keyboard.press('Escape');await b.waitFor({state:'detached'});
    // Heruntergeladen: der Plan und eine Seite mit den Texten; ohne Häkchen nur der Plan
    const q=page.locator('dialog.sz-dialog'),fertig=()=>page.waitForFunction(()=>/Fertig/.test(document.querySelector('.sz-ausstand')?.textContent||''),null,{timeout:20000}),laden=async()=>{await fertig();const [d]=await Promise.all([page.waitForEvent('download'),q.locator('[data-w=laden]').click()]);await q.waitFor({state:'detached'});return PDFDocument.load(fs.readFileSync(await d.path()))};
    await page.click('[data-mehr]');await page.click('[data-aus=teilen]');assert.equal((await laden()).getPageCount(),2);await page.click('[data-mehr]');await page.click('[data-aus=teilen]');await fertig();await q.locator('[name=marken]').uncheck();assert.equal((await laden()).getPageCount(),1);
    await page.click('[data-mehr]');await page.click('[data-aus=verschicken]');await q.locator('[data-w=austausch]').waitFor();assert.equal(await q.locator('[name=f]').count(),3);assert.equal(await q.locator('[name=marken]').isChecked(),true);await page.waitForFunction(()=>/Fertig/.test(document.querySelector('.sz-ausstand')?.textContent||''),null,{timeout:20000});await t.foto('verschicken');
    const weg=page.waitForRequest(r=>/austausch\.html/.test(r.url())),da=page.waitForURL(/austausch\.html/);await q.locator('[data-w=austausch]').click();const u=new URL((await weg).url());await da;assert.match(u.searchParams.get('titel'),/^Skizze /);assert.match(u.searchParams.get('dateien'),/^[0-9a-f-]{36}$/);
    // Im Austausch: eine neue Ausgabe mit dem Titel der Skizze, die Datei liegt schon darin
    await page.goto(`http://localhost:${server.address().port}/austausch.html?`+new URLSearchParams({projekt:P,dateien:id(1),titel:'Skizze Treppe'}));await page.waitForFunction(()=>window.__db?.office_ausgaben?.some(a=>a.titel==='Skizze Treppe'),null,{timeout:20000});
    const a=(await t.db('office_ausgaben')).find(a=>a.titel==='Skizze Treppe');assert.deepEqual([a.status,a.inhalt.unterlagen.map(x=>[x.name,x.datei_id]),a.inhalt.plaene.length],['entwurf',[['2701-3-GR-EG-01_b.pdf',id(1)]],0]);await page.getByText('2701-3-GR-EG-01_b.pdf').first().waitFor();assert.deepEqual(t.fehler,[]);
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
