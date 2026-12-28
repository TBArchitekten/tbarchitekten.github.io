// 3D-Ansicht des Avatars (Serie Blanca 3D von Dot, 05.12.2026), seit 06.12.2026 für alle. Bootet das ganze Office mit
// einem synthetischen Supabase und WebGL 2 in Software (SwiftShader): ohne Schalter lädt nichts davon; mit «3D-Ansicht
// testen» zeichnet WebGL im Editor, im Kopf des Chats und über dem Chat am Telefon; Drehen mit Knopf, Pfeiltasten und
// «Blick zurücksetzen»; Blick und Reaktionen (Nicken, Freude); ohne Modell oder ohne WebGL bleiben die Bilder; mit
// reduzierter Bewegung kein Dauerzeichnen und keine Reaktionen;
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
const KOPF='.desk-panel--chat .assistant-identity [data-assistant-avatar]',GROSS='.office-personal-aussehen .assistant-avatar--gross';

// Diese Tests sind mit dem früheren Standard geschrieben (Würfel, Porzellan, weiß, rechteckige Brille, Punkte). Seit
// 06.12.2026 gilt für alle die Kugel in Filz; wer nichts gespeichert hat, bekommt hier den alten als gespeicherten Avatar.
// Den neuen Standard prüft der Test «Standard für alle» (boot mit neuerStandard).
const ALT_GESPEICHERT={user_id:'11111111-1111-4111-8111-111111111111',preference_key:'assistant_avatar',
  value:{v:1,form:'cube',oberflaeche:'ceramic',farbe:'weiss',brille:'frame',kopf:'',ring:false,clip:false,augen:'punkt'}};
async function boot({width=1300,height=900,reducedMotion='no-preference',dreiD=true,ohneModell=false,ohneWebgl=false,ohneModul=false,modellVerzoegert=0,neuerStandard=false}={}){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:2,reducedMotion});
  const errors=[],anfragen=[];page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/office-avatar-3d\.js|\.glb/.test(r.url()))anfragen.push(r.url().split('/').pop())});
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)|open-meteo/,r=>r.abort());
  if(ohneModell)await page.route(/\/avatar\/blanca-live\//,r=>r.fulfill({status:404,body:''}));
  if(ohneModul)await page.route(/office-avatar-3d\.js/,r=>r.fulfill({status:404,body:''}));
  if(modellVerzoegert)await page.route(/\/avatar\/blanca-live\//,async r=>{await new Promise(x=>setTimeout(x,modellVerzoegert));await r.continue()});
  if(ohneWebgl)await page.addInitScript(()=>{const g=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/.test(t)?null:g.call(this,t,...a)}});
  // Seit 06.12.2026 ist 3D für alle an; «0» im Gerät schaltet es nur für Tests und Fehlersuche aus.
  if(!dreiD)await page.addInitScript(()=>{try{localStorage.setItem('minds-avatar-3d','0')}catch{}});
  // Zeichnet das Modul, zählt es Bilder (jedes WebGL-Bild wird auf die Fläche des Avatars kopiert).
  await page.addInitScript(()=>{window.__bilder=0;const d=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(...a){if(this.canvas?.classList?.contains('tba-avatar-3d-canvas'))window.__bilder++;return d.apply(this,a)}});
  if(!neuerStandard)await page.addInitScript(r=>{window.__fakeRows={...(window.__fakeRows||{}),isabella_preferences:[r]}},ALT_GESPEICHERT);
  await page.goto(`http://localhost:${server.address().port}/app/#section=assistant`);
  await page.waitForTimeout(1500);
  return {page,errors,anfragen};
}
const zustand=(page,sel)=>page.evaluate(sel=>document.querySelector(sel)?.dataset.avatar3d||'',sel);
const bereit=(page,sel,timeout=30000)=>page.waitForFunction(sel=>document.querySelector(sel)?.dataset.avatar3d==='ready',sel,{timeout});
// Reaktionen mitschreiben (das Office ruft el.__tba3d.react(art)).
const mitschreiben=(page,sel)=>page.evaluate(sel=>{const v=document.querySelector(sel).__tba3d,r=v.react;v.__reaktionen=[];
  v.react=art=>{v.__reaktionen.push(art);return r(art)}},sel);
const reaktionen=(page,sel)=>page.evaluate(sel=>document.querySelector(sel).__tba3d.__reaktionen,sel);
async function editor(page){
  await page.evaluate(()=>window.TBA_OFFICE_PERSONAL.openPanel());
  await page.locator('.office-personal-aussehen [data-gruppe="form"]').first().waitFor();
  return page.locator('.office-personal-aussehen');
}

test('Mit «0» im Gerät (nur Tests und Fehlersuche): nichts von 3D wird geladen; einen Schalter gibt es nicht mehr',async()=>{
  const {page,errors,anfragen}=await boot({dreiD:false});
  try{
    await page.locator(KOPF+' img').first().waitFor();
    const box=await editor(page);
    assert.equal(await box.locator('.office-avatar-3d-schalter').count(),0,'kein Schalter «3D-Ansicht testen»');
    assert.equal(await box.getByRole('button',{name:'Drehen'}).isVisible(),false);
    await page.waitForTimeout(500);
    assert.deepEqual(anfragen,[],'weder das Modul noch ein Modell');
    assert.equal(await page.locator('.tba-avatar-3d-canvas').count(),0);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Für alle: WebGL zeichnet im Editor und im Kopf des Chats; drehen und zurücksetzen; ohne WebGL-Bild die Bilder',async()=>{
  const {page,errors,anfragen}=await boot();
  try{
    const box=await editor(page);
    await bereit(page,GROSS);await bereit(page,KOPF);
    assert.equal(await page.evaluate(()=>localStorage.getItem('minds-avatar-3d')),null,'nichts im Gerät nötig');
    // Im Editor zeigen die Knöpfe jede Form aus dem Modell: jedes Modell genau einmal geladen.
    await page.waitForFunction(()=>[...document.querySelectorAll('.office-avatar-wahl img')].every(i=>i.src.startsWith('data:image/png')),null,{timeout:60000});
    assert.deepEqual([...new Set(anfragen.map(a=>a.split('?')[0]))].sort(),['cube.glb','dodecahedron.glb','icosahedron.glb','octahedron.glb','office-avatar-3d.js','sphere.glb','tetrahedron.glb']);
    assert.equal(anfragen.filter(a=>/\.glb/.test(a)).length,6,'kein Modell doppelt');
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
    assert.equal(JSON.parse(await page.locator(KOPF).getAttribute('data-avatar-stand')).form,'cube','der gespeicherte Avatar');
    // Aus (Fehlersuche): keine WebGL-Fläche mehr, die Bilder sind wieder da.
    await page.evaluate(()=>window.TBA_OFFICE_AVATAR.dreiDSetzen(false));
    assert.equal(await page.locator('.tba-avatar-3d-canvas').count(),0);
    assert.equal(await page.locator(KOPF+' img').first().evaluate(i=>getComputedStyle(i).visibility),'visible');
    assert.equal(await box.getByRole('button',{name:'Drehen'}).isVisible(),false);
    assert.equal(await page.evaluate(()=>localStorage.getItem('minds-avatar-3d')),'0');
    // Und wieder an: dieselben Stellen zeichnen erneut.
    await page.evaluate(()=>window.TBA_OFFICE_AVATAR.dreiDSetzen(true));
    await bereit(page,KOPF);await bereit(page,GROSS);
    // Der Schalter schreibt nichts in die Datenbank.
    assert.equal(await page.evaluate(()=>(window.__writes||[]).filter(w=>JSON.stringify(w).includes('avatar-3d')||JSON.stringify(w).includes('dreiD')).length),0);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Telefon: der Avatar über dem Chat zeichnet in 3D, bewegt sich selbst und trägt keine CSS-Bewegung darüber',async()=>{
  const {page,errors,anfragen}=await boot({width:390,height:760,dreiD:true});
  try{
    const sel='.assistant-identity [data-assistant-avatar]';
    await bereit(page,sel);
    assert.equal(await page.locator(sel).evaluate(e=>getComputedStyle(e).animationName),'none');
    const box=await page.locator(sel).boundingBox();assert.deepEqual([box.width,box.height],[72,72]);
    // Rund 20 Bilder je Sekunde, solange sichtbar. Ein beladener Rechner zeichnet in Software weit weniger: Es zählt, dass von selbst immer neue Bilder kommen, nicht wie schnell.
    const vorher=await page.evaluate(()=>window.__bilder);await page.waitForFunction(v=>window.__bilder-v>=5,vorher,{timeout:20000});
    assert.deepEqual([...new Set(anfragen.map(a=>a.split('?')[0]))].sort(),['cube.glb','office-avatar-3d.js'],'ohne Editor nur das Modell der gewählten Form');
    if(FOTOS)await page.locator('.assistant-identity').screenshot({path:FOTOS+'/3d-telefon.png'});
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Solange das Modell lädt: kein Standbild (06.12.2026); nach 2,5 s Körper und Augen aus den Bildern, das Zubehör erst mit dem Modell',async()=>{
  const {page,errors}=await boot({dreiD:true,modellVerzoegert:5000});
  try{
    await page.waitForFunction(sel=>{const e=document.querySelector(sel);return e&&(e.dataset.avatar3d==='loading'||e.dataset.avatarPending)},KOPF,{timeout:15000});
    // Ein Blinzeln (eye1, eye2) in diesem Moment zählt als offene Augen (seit der fünften Runde alle drei bis vier Sekunden).
    const sicht=()=>page.locator(KOPF).evaluate(e=>[...e.querySelectorAll('img')].map(i=>i.getAttribute('src').split('/').pop().replace(/-eye[12]\.webp$/,'-eye0.webp')+':'+getComputedStyle(i).visibility));
    // Zuerst bleibt der Platz leer (Gari: «primero me aparece por un milisegundo una imagen estática»).
    if(!await page.locator(KOPF).evaluate(e=>!!e.dataset.avatarLangsam))
      assert.deepEqual(await sicht(),['cube-ceramic.webp:hidden','cube-eye0.webp:hidden','cube-frame.webp:hidden']);
    // Dauert es länger: Körper und Augen; das (in den Bildern weiße) Zubehör erst mit dem Modell.
    await page.waitForFunction(sel=>document.querySelector(sel).dataset.avatarLangsam==='1',KOPF,{timeout:8000});
    assert.deepEqual(await sicht(),['cube-ceramic.webp:visible','cube-eye0.webp:visible','cube-frame.webp:hidden']);
    await bereit(page,KOPF);
    assert.equal(await page.locator(KOPF+' .tba-avatar-3d-canvas').evaluate(c=>getComputedStyle(c).visibility),'visible');
    await page.waitForFunction(sel=>getComputedStyle(document.querySelector(sel+' .tba-avatar-3d-canvas')).opacity==='1',KOPF,{timeout:3000});
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Schnelles Modell: kein Standbild bis zum 3D-Bild, dann blendet es ein',async()=>{
  const {page,errors}=await boot({dreiD:true});
  try{
    // Jede Änderung mitschreiben: sichtbare Bilder vor dem fertigen 3D-Bild dürfen nicht vorkommen.
    await page.evaluate(sel=>{window.__stand=[];const t=()=>{const e=document.querySelector(sel);
      if(e&&e.dataset.avatar3d!=='ready'&&!e.dataset.avatarLangsam){const sicht=[...e.querySelectorAll(':scope > img')].filter(i=>getComputedStyle(i).visibility!=='hidden');if(sicht.length)window.__stand.push(sicht.length)}
      if(!e||e.dataset.avatar3d!=='ready')requestAnimationFrame(t)};t()},KOPF);
    await bereit(page,KOPF);
    const langsam=await page.locator(KOPF).evaluate(e=>!!e.dataset.avatarLangsam);
    if(!langsam)assert.deepEqual(await page.evaluate(()=>window.__stand),[],'kein Standbild vor dem 3D-Bild');
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Wechseln im Editor: die alten Bilder blitzen nie auf; Vorschaubilder aus dem Modell; Marmor, Kristall und Sonnenbrille nur in 3D',async()=>{
  const {page,errors}=await boot({dreiD:true,modellVerzoegert:900});
  try{
    const box=await editor(page);
    await bereit(page,GROSS);
    // Beobachtet jede Änderung: zu keinem Zeitpunkt darf ein Bild der v3 sichtbar sein, solange das 3D-Bild steht.
    await page.evaluate(sel=>{window.__blitz=[];const el=document.querySelector(sel);
      const pruefen=()=>{const sicht=[...el.querySelectorAll(':scope > img')].filter(i=>getComputedStyle(i).visibility!=='hidden');
        const c=el.querySelector('.tba-avatar-3d-canvas');if(sicht.length||!c||getComputedStyle(c).visibility!=='visible')window.__blitz.push(sicht.map(i=>i.src.split('/').pop()).join(',')||'leer')};
      new MutationObserver(pruefen).observe(el,{subtree:true,childList:true,attributes:true});
      const t=()=>{pruefen();if(window.__blitzAn!==false)requestAnimationFrame(t)};t()},GROSS);
    for(const f of ['octahedron','tetrahedron','icosahedron']){
      await box.locator('[data-gruppe="form"][data-wert="'+f+'"]').click();
      await page.waitForFunction(([sel,f])=>JSON.parse(document.querySelector(sel).dataset.avatarStand).form===f&&document.querySelector(sel).__tba3d?.current?.state?.form===f,[GROSS,f],{timeout:30000});
    }
    // Auch der Wechsel der Oberfläche (Marmor; Filz ist in Software-WebGL zu langsam für den Test) blitzt nicht.
    await box.locator('[data-gruppe="oberflaeche"][data-wert="stone"]').click();
    await page.waitForFunction(sel=>document.querySelector(sel).__tba3d?.current?.state?.oberflaeche==='stone',GROSS,{timeout:30000});
    await page.evaluate(()=>{window.__blitzAn=false});
    assert.deepEqual(await page.evaluate(()=>window.__blitz),[],'kein Bild der v3, nie ohne 3D-Bild');
    // Vorschaubilder: aus dem Modell (Bildadresse data:), Marmor statt Mineral.
    await page.waitForFunction(()=>[...document.querySelectorAll('.office-avatar-wahl img')].every(i=>i.src.startsWith('data:image/png')),null,{timeout:60000});
    assert.equal(await box.locator('.office-avatar-wahl[data-wert="stone"] span').innerText(),'Marmor');
    assert.equal(await box.locator('.office-avatar-wahl[data-wert="felt"] span').innerText(),'Kristall');
    assert.match(await page.locator(GROSS).getAttribute('aria-label'),/^Avatar: Ikosaeder in Marmor/);
    // Sonnenbrille: nur in 3D; gewählt zeichnet das Modell die dunklen Gläser (ohne Augen dahinter).
    const sonne=box.locator('.office-avatar-wahl[data-gruppe="brille"][data-wert="sonne"]');
    assert.equal(await sonne.isVisible(),true);
    await sonne.click();
    await page.waitForFunction(sel=>document.querySelector(sel).__tba3d?.current?.state?.brille==='sonne',GROSS,{timeout:30000});
    assert.match(await page.locator(GROSS).getAttribute('aria-label'),/; Sonnenbrille$/);
    assert.equal(await page.locator(GROSS).evaluate(e=>e.__tba3d.current.parts.sonne.visible&&!e.__tba3d.current.parts.frame.visible&&!e.__tba3d.current.parts.eye0.visible),true);
    await box.locator('.office-avatar-wahl[data-gruppe="brille"][data-wert="round"]').click();
    await page.waitForFunction(sel=>document.querySelector(sel).__tba3d?.current?.state?.brille==='round',GROSS,{timeout:30000});
    if(FOTOS)await box.screenshot({path:FOTOS+'/3d-editor-vorschau.png'});
    // Aus (Fehlersuche): wieder die Bilder der v3 und der alte Name.
    await page.evaluate(()=>window.TBA_OFFICE_AVATAR.dreiDSetzen(false));
    assert.equal(await box.locator('.office-avatar-wahl[data-wert="stone"] span').innerText(),'Mineral porös');
    assert.equal(await box.locator('.office-avatar-wahl[data-wert="felt"] span').innerText(),'Filz');
    assert.equal(await box.locator('.office-avatar-wahl[data-gruppe="brille"][data-wert="sonne"]').isVisible(),false,'ohne 3D keine Sonnenbrille');
    assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.office-avatar-wahl img')].every(i=>/\/avatar\/blanca-v3\//.test(i.src))));
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Blick: beim Schreiben zur Eingabe, beim Arbeiten nach oben, mit der Antwort kurz zu dir und ein Nicken, dann wieder von selbst',async()=>{
  const {page,errors}=await boot({dreiD:true});
  try{
    await bereit(page,KOPF);await mitschreiben(page,KOPF);
    const ziel=()=>page.evaluate(sel=>document.querySelector(sel).__tba3d.blickZiel,KOPF);
    // Schreiben und das nächste Bild in einem Zug: im Software-Zeichnen der Tests kamen nach dem Laden zeitweise länger
    // als die 1,4 s des Schreib-Blicks keine Bilder (auch vor dem 06.12.2026; der Test schlug dann zufällig fehl).
    const [zielY,augeY]=await page.evaluate(sel=>{const ein=document.getElementById('chatInput');ein.value='Hallo';
      ein.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText',data:'Hallo'}));
      const v=document.querySelector(sel).__tba3d;v.draw(performance.now()+500);return [v.blickZiel?.y,v.current.parts.eye0.position.y]},KOPF);
    assert.ok(zielY<-.5,'beim Schreiben schaut er zur Eingabe');
    assert.ok(augeY<-.01,'die Augen folgen im nächsten Bild');
    await page.waitForFunction(sel=>document.querySelector(sel).__tba3d.blickZiel===null,KOPF,{timeout:6000});
    // Der Assistent arbeitet: im Chat steht die Zeile «… denkt nach».
    await page.evaluate(()=>{const n=document.createElement('div');n.id='isabellaChatActivity';document.getElementById('messages').appendChild(n)});
    await page.waitForFunction(sel=>(document.querySelector(sel).__tba3d.blickZiel?.y??0)>.5,KOPF,{timeout:5000});
    assert.deepEqual(await reaktionen(page,KOPF),[],'beim Denken noch kein Nicken');
    await page.evaluate(()=>document.getElementById('isabellaChatActivity').remove());
    await page.waitForFunction(sel=>{const z=document.querySelector(sel).__tba3d.blickZiel;return z&&z.x===0&&z.y===0},KOPF,{timeout:5000});
    assert.deepEqual(await reaktionen(page,KOPF),['nicken'],'mit der Antwort ein Nicken');
    await page.waitForFunction(sel=>document.querySelector(sel).__tba3d.reaktion===null,KOPF,{timeout:5000});
    await page.waitForFunction(sel=>document.querySelector(sel).__tba3d.blickZiel===null,KOPF,{timeout:5000});
    assert.equal(await ziel(),null);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Freude: beim Wählen einer Form, sobald sie steht, beim Speichern und mit «Geste testen»; der Avatar springt',async()=>{
  const {page,errors}=await boot({dreiD:true});
  try{
    const box=await editor(page);
    await bereit(page,GROSS);await mitschreiben(page,GROSS);
    await box.locator('.office-avatar-wahl[data-gruppe="form"][data-wert="octahedron"]').click();
    await page.waitForFunction(sel=>document.querySelector(sel).__tba3d.__reaktionen.length===1,GROSS,{timeout:30000});
    assert.equal(await page.evaluate(sel=>document.querySelector(sel).__tba3d.current.state.form,GROSS),'octahedron','erst wenn die neue Form steht');
    // Der Sprung, unabhängig davon, wie schnell der Rechner zeichnet: ein Bild 0,54 s nach dem Anlauf (höchster Punkt).
    await page.waitForFunction(sel=>document.querySelector(sel).__tba3d.reaktion?.t0!=null,GROSS,{timeout:10000});
    assert.ok(await page.evaluate(sel=>{const v=document.querySelector(sel).__tba3d;v.draw(v.reaktion.t0+540);return v.current.model.position.y},GROSS)>.1,'springt');
    await page.waitForFunction(sel=>document.querySelector(sel).__tba3d.reaktion===null,GROSS,{timeout:8000});
    await box.locator('.office-avatar-wahl[data-gruppe="form"][data-wert="octahedron"]').click();
    await page.locator('.office-assistent-speichern').getByRole('button',{name:'Speichern'}).click();
    await page.waitForFunction(()=>document.querySelector('.office-avatar-status')?.textContent==='Gespeichert.',null,{timeout:10000});
    await box.getByRole('button',{name:'Geste testen'}).click();
    assert.deepEqual(await reaktionen(page,GROSS),['freude','freude','freude'],'dieselbe Form noch einmal: keine Freude');
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Farbe in 3D: das Modell färbt den Körper (Kristall wird getönt); die Farbfläche der Bilder bleibt verborgen',async()=>{
  const {page,errors}=await boot({dreiD:true});
  try{
    const box=await editor(page);
    await bereit(page,GROSS);
    await box.locator('[data-gruppe="farbe"][data-wert="violett"]').click();
    await page.waitForFunction(sel=>document.querySelector(sel).__tba3d?.current?.state.farbe==='violett',GROSS,{timeout:30000});
    await page.waitForTimeout(400);
    assert.equal(await page.locator(GROSS+' .assistant-avatar-farbe').evaluate(f=>getComputedStyle(f).visibility),'hidden');
    // Oberhalb der Augen ist der Würfel jetzt violett (blau vor rot vor grün), nicht weiß.
    const px=await page.locator(GROSS+' canvas').evaluate(c=>{const g=c.getContext('2d'),d=g.getImageData(c.width/2-8,c.height*.3,16,8).data;
      let r=0,gr=0,b=0,n=0;for(let i=0;i<d.length;i+=4){if(d[i+3]<250)continue;r+=d[i];gr+=d[i+1];b+=d[i+2];n++}return [r/n,gr/n,b/n]});
    assert.ok(px[2]>px[0]&&px[0]>px[1]&&px[2]-px[1]>60,'violett: '+px.map(Math.round));
    assert.match(await page.locator(GROSS).getAttribute('aria-label'),/Farbe Violett/);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Filz und Pompón nur in 3D: Pompón erscheint nur an der Kugel und zeigt das Fell in der Farbe',async()=>{
  // Gari (05.12.2026): «sí prueba el pompón. Prueba el Filz también, si no funciona lo quitamos».
  const {page,errors}=await boot({dreiD:true});
  try{
    const box=await editor(page);
    await bereit(page,GROSS);
    const pompon=box.locator('[data-gruppe="oberflaeche"][data-wert="pompon"]'),filz=box.locator('[data-gruppe="oberflaeche"][data-wert="filz"]');
    assert.equal(await filz.isVisible(),true,'Filz an jeder Form');
    assert.equal(await pompon.isVisible(),false,'Pompón nur an der Kugel');
    await filz.click();
    await page.waitForFunction(sel=>document.querySelector(sel).__tba3d?.current?.state.oberflaeche==='filz',GROSS,{timeout:30000});
    await box.locator('[data-gruppe="form"][data-wert="sphere"]').click();
    await pompon.waitFor({state:'visible'});
    await pompon.click();
    await box.locator('[data-gruppe="farbe"][data-wert="gelb"]').click();
    await page.waitForFunction(sel=>{const c=document.querySelector(sel).__tba3d?.current;return c?.state.oberflaeche==='pompon'&&c.state.farbe==='gelb'&&c.pompon?.visible},GROSS,{timeout:30000});
    await page.waitForTimeout(400);
    // Über den Augen ist das Fell gelb (rot und grün hoch, blau tief).
    const px=await page.locator(GROSS+' canvas').evaluate(c=>{const g=c.getContext('2d'),d=g.getImageData(c.width/2-8,c.height*.3,16,8).data;
      let r=0,gr=0,b=0,n=0;for(let i=0;i<d.length;i+=4){if(d[i+3]<250)continue;r+=d[i];gr+=d[i+1];b+=d[i+2];n++}return [r/n,gr/n,b/n]});
    assert.ok(px[0]>170&&px[1]>140&&px[2]<px[1]-60,'gelb: '+px.map(Math.round));
    assert.match(await page.locator(GROSS).getAttribute('aria-label'),/Kugel in Pompón, Farbe Gelb/);
    // Wieder eine andere Form: aus Pompón wird Filz.
    await box.locator('[data-gruppe="form"][data-wert="cube"]').click();
    await page.waitForFunction(sel=>document.querySelector(sel).__tba3d?.current?.state.oberflaeche==='filz',GROSS,{timeout:30000});
    assert.equal(await pompon.isVisible(),false);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Augen und Brillen nur in 3D: große Augen, Retro mit sichtbaren Augen, Pilot ohne Augen dahinter',async()=>{
  // Gari (05.12.2026): «¿te animas a probar distintos tipos de ojos? ¿Y de lentes?»
  const {page,errors}=await boot({dreiD:true});
  try{
    const box=await editor(page);
    await bereit(page,GROSS);
    assert.equal(await box.locator('[data-gruppe="augen"]').count(),7);
    await box.locator('[data-gruppe="augen"][data-wert="gross"]').click();
    await box.locator('[data-gruppe="brille"][data-wert="retro"]').click();
    await page.waitForFunction(sel=>{const c=document.querySelector(sel).__tba3d?.current;return c?.state.augen==='gross'&&c.state.brille==='retro'},GROSS,{timeout:30000});
    const sicht=await page.evaluate(sel=>{const c=document.querySelector(sel).__tba3d.current;
      return {retro:!!c.parts.retro,glanz:c.parts.eye0.children.filter(o=>o.userData.key==='glanzpunkt').length}},GROSS);
    assert.deepEqual(sicht,{retro:true,glanz:4},'zwei Glanzpunkte je Auge');
    assert.match(await page.locator(GROSS).getAttribute('aria-label'),/Augen groß; Retrobrille/);
    await box.locator('[data-gruppe="brille"][data-wert="pilot"]').click();
    await page.waitForFunction(sel=>document.querySelector(sel).__tba3d?.current?.state.brille==='pilot',GROSS,{timeout:30000});
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(sel=>document.querySelector(sel).__tba3d.current.parts.eye0.visible,GROSS),false,'hinter dunklen Gläsern keine Augen');
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Standard für alle (06.12.2026): Kugel in Filz, Koralle, runde Brille, große Augen; Tippen auf den Avatar öffnet den Editor; ein Speichern',async()=>{
  const {page,errors}=await boot({width:390,height:760,neuerStandard:true});
  try{
    const KOPF_TELEFON='.assistant-identity [data-assistant-avatar]';
    await bereit(page,KOPF_TELEFON);
    const stand=JSON.parse(await page.locator(KOPF_TELEFON).getAttribute('data-avatar-stand'));
    assert.deepEqual([stand.form,stand.oberflaeche,stand.farbe,stand.brille,stand.augen],['sphere','filz','koralle','round','gross']);
    assert.equal(await page.evaluate(()=>document.documentElement.dataset.avatarFarbe),'koralle','Akzent der Eingabe');
    // Tippen auf den Avatar über dem Chat öffnet «Mein Assistent».
    const zeile=page.locator('.assistant-identity[data-bearbeiten]');
    assert.equal(await zeile.getAttribute('aria-label'),'Assistent bearbeiten');
    await page.locator('.assistant-identity [data-assistant-avatar]').click();
    const box=page.locator('.office-personal-aussehen');await box.locator('[data-gruppe="form"]').first().waitFor();
    // Nur noch der Name, kein Spitzname, keine Anrede, und ein einziges Speichern.
    assert.equal(await page.locator('form.office-personal-name').isVisible(),false);
    assert.equal(await page.locator('#modalBody input[name="spitzname"]:visible, #modalBody input[name="rufname"]:visible').count(),0);
    assert.equal(await page.locator('#modalBody button:visible',{hasText:/^Speichern$/}).count(),1,'ein Speichern');
    await box.locator('.office-avatar-name input').fill('Agnes');
    await box.locator('[data-gruppe="augen"][data-wert="laessig"]').click();
    await page.locator('.office-assistent-speichern button').click();
    await page.waitForFunction(()=>/Gespeichert/.test(document.querySelector('.office-assistent-speichern .office-avatar-status')?.textContent||''));
    const schreiben=await page.evaluate(()=>(window.__writes||[]).filter(w=>JSON.stringify(w).includes('isabella_preferences')).map(w=>JSON.stringify(w)));
    assert.ok(schreiben.some(w=>w.includes('assistant_name')&&w.includes('Agnes')&&!w.includes('spitzname')),'Name gespeichert');
    assert.ok(schreiben.some(w=>w.includes('assistant_avatar')&&w.includes('laessig')),'Augen gespeichert');
    assert.equal(await page.locator('.assistant-identity-name').textContent(),'Agnes');
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Reduzierte Bewegung: ein Bild, dann Stille; Blinzeln und Reaktionen bleiben aus',async()=>{
  const {page,errors}=await boot({width:390,height:760,dreiD:true,reducedMotion:'reduce'});
  try{
    const sel='.assistant-identity [data-assistant-avatar]';
    await bereit(page,sel);await page.waitForTimeout(300);
    const vorher=await page.evaluate(()=>window.__bilder);await page.waitForTimeout(1000);
    assert.equal(await page.evaluate(()=>window.__bilder)-vorher,0,'kein Dauerzeichnen');
    assert.equal(await page.evaluate(sel=>document.querySelector(sel).__tba3d.react('freude'),sel),false,'keine Reaktion');
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Ohne Modul, ohne Modell oder ohne WebGL: die bisherigen Bilder bleiben, der Chat funktioniert',async()=>{
  for(const art of ['ohneModul','ohneModell','ohneWebgl']){
    const {page,errors}=await boot({dreiD:true,[art]:true});
    try{
      await page.locator(KOPF+' img').first().waitFor();
      await page.waitForFunction(sel=>{const s=document.querySelector(sel)?.dataset.avatar3d;return s==='error'||s===undefined||s===''},KOPF,{timeout:15000}).catch(()=>{});
      await page.waitForTimeout(800);
      assert.notEqual(await zustand(page,KOPF),'ready',art);
      assert.equal(await page.locator(KOPF).evaluate(e=>e.classList.contains('is-fehlt')),false,art);
      assert.equal(await page.locator(KOPF+' img').first().evaluate(i=>getComputedStyle(i).visibility),'visible',art);
      // Die Knöpfe im Editor zeigen dann die Bilder der v3, sichtbar (nicht leer).
      await editor(page);
      await page.waitForFunction(()=>{const b=[...document.querySelectorAll('.office-avatar-wahl img')];
        return b.length===13&&b.every(i=>getComputedStyle(i).visibility==='visible'&&/\/avatar\/blanca-v3\//.test(i.src))},null,{timeout:30000});
      await page.locator('#chatInput').fill('Hallo');
      assert.equal(await page.locator('#chatInput').inputValue(),'Hallo');
      assert.deepEqual(errors,[],art);
    }finally{await page.close()}
  }
});
