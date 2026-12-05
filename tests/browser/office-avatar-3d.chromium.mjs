// 3D-Ansicht des Avatars (Serie Blanca 3D von Dot, 05.12.2026), vorerst als Test je Gerät. Bootet das ganze Office mit
// einem synthetischen Supabase und WebGL 2 in Software (SwiftShader): ohne Schalter lädt nichts davon; mit «3D-Ansicht
// testen» zeichnet WebGL im Editor, im Kopf des Chats und über dem Chat am Telefon; Drehen mit Knopf, Pfeiltasten und
// «Blick zurücksetzen»; ohne Modell oder ohne WebGL bleiben die Bilder; mit reduzierter Bewegung kein Dauerzeichnen;
// ausgeschaltet ist alles wie vorher. Der Schalter gilt nur für das Gerät und schreibt nichts in die Datenbank.
// Mit AVATAR3D_FOTOS=<Ordner> entstehen Bilder für den Bericht. Keine echten Dienste.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../../',import.meta.url));
const fake=fs.readFileSync(new URL('./fixtures/fake-supabase.js',import.meta.url),'utf8');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{
  let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';
  const file=path.join(root,p);
  if(!file.startsWith(root)){res.writeHead(403);res.end();return}
  fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}
    res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)});
}).listen(0);
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
test.after(async()=>{await browser.close();server.close()});
const FOTOS=process.env.AVATAR3D_FOTOS||'';
const KOPF='.desk-panel--chat .desk-panel-head [data-assistant-avatar]',GROSS='.office-personal-aussehen .assistant-avatar--gross';

async function boot({width=1300,height=900,reducedMotion='no-preference',dreiD=false,ohneModell=false,ohneWebgl=false,modellVerzoegert=0}={}){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:2,reducedMotion});
  const errors=[],anfragen=[];page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/office-avatar-3d\.js|\.glb/.test(r.url()))anfragen.push(r.url().split('/').pop())});
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)|open-meteo/,r=>r.abort());
  if(ohneModell)await page.route(/\/avatar\/blanca-live\//,r=>r.fulfill({status:404,body:''}));
  if(modellVerzoegert)await page.route(/\/avatar\/blanca-live\//,async r=>{await new Promise(x=>setTimeout(x,modellVerzoegert));await r.continue()});
  if(ohneWebgl)await page.addInitScript(()=>{const g=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/.test(t)?null:g.call(this,t,...a)}});
  if(dreiD)await page.addInitScript(()=>{try{localStorage.setItem('minds-avatar-3d','1')}catch{}});
  // Zeichnet das Modul, zählt es Bilder (jedes WebGL-Bild wird auf die Fläche des Avatars kopiert).
  await page.addInitScript(()=>{window.__bilder=0;const d=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(...a){if(this.canvas?.classList?.contains('tba-avatar-3d-canvas'))window.__bilder++;return d.apply(this,a)}});
  await page.goto(`http://localhost:${server.address().port}/app/#section=assistant`);
  await page.waitForTimeout(1500);
  return {page,errors,anfragen};
}
const zustand=(page,sel)=>page.evaluate(sel=>document.querySelector(sel)?.dataset.avatar3d||'',sel);
const bereit=(page,sel,timeout=30000)=>page.waitForFunction(sel=>document.querySelector(sel)?.dataset.avatar3d==='ready',sel,{timeout});
async function editor(page){
  await page.evaluate(()=>window.TBA_OFFICE_PERSONAL.openPanel());
  await page.locator('.office-personal-aussehen [data-gruppe="form"]').first().waitFor();
  return page.locator('.office-personal-aussehen');
}

test('Ohne Schalter: nichts von 3D wird geladen, alles bleibt wie bisher',async()=>{
  const {page,errors,anfragen}=await boot();
  try{
    await page.locator(KOPF+' img').first().waitFor();
    const box=await editor(page);
    assert.equal(await box.locator('.office-avatar-3d-schalter input').isChecked(),false);
    assert.match(await box.locator('.office-avatar-3d-schalter').innerText(),/3D-Ansicht testen · nur auf diesem Gerät/);
    assert.equal(await box.getByRole('button',{name:'Drehen'}).isVisible(),false);
    await page.waitForTimeout(500);
    assert.deepEqual(anfragen,[],'weder das Modul noch ein Modell');
    assert.equal(await page.locator('.tba-avatar-3d-canvas').count(),0);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Schalter an: WebGL zeichnet im Editor und im Kopf des Chats; drehen und zurücksetzen; aus bringt die Bilder zurück',async()=>{
  const {page,errors,anfragen}=await boot();
  try{
    const box=await editor(page);
    await box.locator('.office-avatar-3d-schalter input').check();
    await bereit(page,GROSS);await bereit(page,KOPF);
    assert.equal(await page.evaluate(()=>localStorage.getItem('minds-avatar-3d')),'1');
    assert.deepEqual([...new Set(anfragen.map(a=>a.split('?')[0]))].sort(),['cube.glb','office-avatar-3d.js'],'nur das Modell der gewählten Form');
    // Das Bild liegt über den Ebenen, die nur noch Rückfall sind.
    assert.equal(await page.locator(GROSS+' .tba-avatar-3d-canvas').evaluate(c=>getComputedStyle(c).visibility),'visible');
    assert.equal(await page.locator(GROSS+' img').first().evaluate(i=>getComputedStyle(i).visibility),'hidden');
    const drehen=box.getByRole('button',{name:'Avatar nach rechts drehen'}),zurueck=box.getByRole('button',{name:'Blick zurücksetzen'});
    await drehen.waitFor();assert.equal(await zurueck.isVisible(),true);
    if(FOTOS)await page.locator(GROSS).screenshot({path:FOTOS+'/3d-editor-frontal.png',animations:'disabled'});
    await drehen.click();
    assert.ok(Math.abs(await page.locator(GROSS).evaluate(e=>e.__tba3d.yaw-.35))<1e-9);
    await page.locator(GROSS).focus();await page.keyboard.press('ArrowLeft');
    assert.ok(Math.abs(await page.locator(GROSS).evaluate(e=>e.__tba3d.yaw-.13))<1e-9,'Pfeiltaste dreht zurück');
    if(FOTOS){await page.waitForTimeout(200);await page.locator(GROSS).screenshot({path:FOTOS+'/3d-editor-gedreht.png',animations:'disabled'})}
    await zurueck.click();
    assert.equal(await page.locator(GROSS).evaluate(e=>e.__tba3d.yaw),0);
    // Eine andere Form lädt ihr Modell; der Kopf des Chats bleibt beim Gespeicherten, bis gespeichert ist.
    await box.locator('[data-gruppe="form"][data-wert="icosahedron"]').click();
    await bereit(page,GROSS);
    assert.ok(anfragen.some(a=>a.startsWith('icosahedron.glb')));
    assert.equal(JSON.parse(await page.locator(KOPF).getAttribute('data-avatar-stand')).form,'cube');
    // Aus: keine WebGL-Fläche mehr, die Bilder sind wieder da.
    await box.locator('.office-avatar-3d-schalter input').uncheck();
    assert.equal(await page.locator('.tba-avatar-3d-canvas').count(),0);
    assert.equal(await page.locator(KOPF+' img').first().evaluate(i=>getComputedStyle(i).visibility),'visible');
    assert.equal(await box.getByRole('button',{name:'Drehen'}).isVisible(),false);
    assert.equal(await page.evaluate(()=>localStorage.getItem('minds-avatar-3d')),null);
    // Und wieder an: dieselben Stellen zeichnen erneut.
    await box.locator('.office-avatar-3d-schalter input').check();
    await bereit(page,KOPF);await bereit(page,GROSS);
    // Der Schalter schreibt nichts in die Datenbank.
    assert.equal(await page.evaluate(()=>(window.__writes||[]).filter(w=>JSON.stringify(w).includes('avatar-3d')||JSON.stringify(w).includes('dreiD')).length),0);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Telefon: der Avatar über dem Chat zeichnet in 3D, bewegt sich selbst und trägt keine CSS-Bewegung darüber',async()=>{
  const {page,errors}=await boot({width:390,height:760,dreiD:true});
  try{
    const sel='.assistant-identity [data-assistant-avatar]';
    await bereit(page,sel);
    assert.equal(await page.locator(sel).evaluate(e=>getComputedStyle(e).animationName),'none');
    const box=await page.locator(sel).boundingBox();assert.deepEqual([box.width,box.height],[72,72]);
    const vorher=await page.evaluate(()=>window.__bilder);await page.waitForTimeout(800);
    assert.ok(await page.evaluate(()=>window.__bilder)-vorher>=5,'bewegt sich (rund 30 Bilder je Sekunde, solange sichtbar)');
    if(FOTOS)await page.locator('.assistant-identity').screenshot({path:FOTOS+'/3d-telefon.png'});
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Solange das Modell lädt: Körper und Augen aus den Bildern, das (dort weiße) Zubehör erst mit dem Modell',async()=>{
  const {page,errors}=await boot({dreiD:true,modellVerzoegert:2500});
  try{
    await page.waitForFunction(sel=>{const e=document.querySelector(sel);return e&&(e.dataset.avatar3d==='loading'||e.dataset.avatarPending)},KOPF,{timeout:15000});
    const sicht=await page.locator(KOPF).evaluate(e=>[...e.querySelectorAll('img')].map(i=>i.getAttribute('src').split('/').pop()+':'+getComputedStyle(i).visibility));
    assert.deepEqual(sicht,['cube-ceramic.webp:visible','cube-eye0.webp:visible','cube-frame.webp:hidden']);
    await bereit(page,KOPF);
    assert.equal(await page.locator(KOPF+' .tba-avatar-3d-canvas').evaluate(c=>getComputedStyle(c).visibility),'visible');
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Reduzierte Bewegung: ein Bild, dann Stille; Blinzeln bleibt aus',async()=>{
  const {page,errors}=await boot({width:390,height:760,dreiD:true,reducedMotion:'reduce'});
  try{
    const sel='.assistant-identity [data-assistant-avatar]';
    await bereit(page,sel);await page.waitForTimeout(300);
    const vorher=await page.evaluate(()=>window.__bilder);await page.waitForTimeout(1000);
    assert.equal(await page.evaluate(()=>window.__bilder)-vorher,0,'kein Dauerzeichnen');
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Ohne Modell oder ohne WebGL: die bisherigen Bilder bleiben, der Chat funktioniert',async()=>{
  for(const art of ['ohneModell','ohneWebgl']){
    const {page,errors}=await boot({dreiD:true,[art]:true});
    try{
      await page.locator(KOPF+' img').first().waitFor();
      await page.waitForFunction(sel=>{const s=document.querySelector(sel)?.dataset.avatar3d;return s==='error'||s===undefined||s===''},KOPF,{timeout:15000}).catch(()=>{});
      await page.waitForTimeout(800);
      assert.notEqual(await zustand(page,KOPF),'ready',art);
      assert.equal(await page.locator(KOPF).evaluate(e=>e.classList.contains('is-fehlt')),false,art);
      assert.equal(await page.locator(KOPF+' img').first().evaluate(i=>getComputedStyle(i).visibility),'visible',art);
      await page.locator('#chatInput').fill('Hallo');
      assert.equal(await page.locator('#chatInput').inputValue(),'Hallo');
      assert.deepEqual(errors,[],art);
    }finally{await page.close()}
  }
});
