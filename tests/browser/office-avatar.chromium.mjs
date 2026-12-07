// Avatar des Assistenten (05.12.2026, «Avatarstudio · Serie Blanca v3», von Gari mit Dot entworfen). Bootet das ganze
// Office mit einem synthetischen Supabase: Kopf des Chats und Zeile über dem Chat (40 px), Editor in «Mein Assistent»
// (fünf Körper × fünf Oberflächen, Zubehör, Tastatur, Speichern), Neuladen, zwei Personen auf einem Gerät, reduzierte
// Bewegung und ein Bild, das nicht lädt. Keine echten Dienste. Mit AVATAR_FOTOS=<Ordner> entstehen Bilder für den Bericht.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../../',import.meta.url));
const fake=fs.readFileSync(new URL('./fixtures/fake-supabase.js',import.meta.url),'utf8');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
  let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';
  const file=path.join(root,p);
  if(!file.startsWith(root)){res.writeHead(403);res.end();return}
  fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}
    res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)});
}).listen(0);
const browser=await chromium.launch({headless:true});
test.after(async()=>{await browser.close();server.close()});
const FOTOS=process.env.AVATAR_FOTOS||'';
const UID='11111111-1111-4111-8111-111111111111';
const FORMEN=['tetrahedron','cube','octahedron','dodecahedron','icosahedron','sphere'],OBERFLAECHEN=['chalk','ceramic','stone','felt','enamel'];

// Diese Tests sind mit dem früheren Standard geschrieben (Würfel, Porzellan, weiß, rechteckige Brille, Punkte). Seit
// 06.12.2026 gilt für alle die Kugel in Filz; wer nichts gespeichert hat, bekommt hier den alten als gespeicherten Avatar.
// Den neuen Standard prüft der Test «Standard für alle» (boot mit neuerStandard).
const ALT_GESPEICHERT={user_id:'11111111-1111-4111-8111-111111111111',preference_key:'assistant_avatar',
  value:{v:1,form:'cube',oberflaeche:'ceramic',farbe:'weiss',brille:'frame',kopf:'',ring:false,clip:false,augen:'punkt'}};
async function boot({width=1300,height=900,rows=null,cache=null,reducedMotion='no-preference',ohneBilder=false,neuerStandard=false}={}){
  if(!neuerStandard&&!rows?.isabella_preferences)rows={...(rows||{}),isabella_preferences:[ALT_GESPEICHERT]};
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:2,reducedMotion});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)|open-meteo/,r=>r.abort());
  if(ohneBilder)await page.route(/\/avatar\/blanca-v3\//,r=>r.fulfill({status:404,body:''}));
  // Diese Tests prüfen die Bilder der v3 (Rückfall ohne WebGL); seit 06.12.2026 ist 3D für alle an, «0» schaltet es hier aus.
  await page.addInitScript(()=>{try{localStorage.setItem('minds-avatar-3d','0')}catch{}});
  if(rows)await page.addInitScript(r=>{window.__fakeRows=r},rows);
  if(cache)await page.addInitScript(c=>{try{if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');localStorage.setItem('minds-assistant-avatar',JSON.stringify(c))}}catch{}},cache);
  await page.goto(`http://localhost:${server.address().port}/app/#section=assistant`);
  await page.waitForTimeout(1500);
  return {page,errors};
}
// Ebenen eines Avatars, und ob jede geladen ist (320 × 320).
// Ein Blinzeln (eye1, eye2) mitten in einer Prüfung zählt als offene Augen: der Avatar blinzelt seit der fünften Runde
// alle drei bis vier Sekunden (geprüft wird hier der Aufbau der Ebenen; das Blinzeln prüft «blinzelt» unten).
const ebenen=(page,sel)=>page.evaluate(sel=>{const el=document.querySelector(sel);return el?[...el.querySelectorAll('img')].map(i=>i.getAttribute('src').split('/').pop().replace(/-eye[12]\.webp$/,'-eye0.webp')):null},sel);
const geladen=(page,sel)=>page.waitForFunction(sel=>{const el=document.querySelector(sel);const imgs=el?[...el.querySelectorAll('img')]:[];
  return imgs.length>0&&imgs.every(i=>i.complete&&i.naturalWidth===320)},sel,{timeout:5000});
async function editor(page,{bilder=true}={}){
  await page.evaluate(()=>window.TBA_OFFICE_PERSONAL.openPanel());
  // Ohne Bilder verschwindet die Vorschau (wie im Chat); dann genügt, dass der Abschnitt da ist.
  if(bilder)await page.locator('.office-personal-aussehen .assistant-avatar--gross img').first().waitFor();
  else await page.locator('.office-personal-aussehen [data-gruppe="form"]').first().waitFor();
  return page.locator('.office-personal-aussehen');
}
const KOPF='.desk-panel--chat .assistant-identity [data-assistant-avatar]',GROSS='.office-personal-aussehen .assistant-avatar--gross';

test('Desktop: Standard-Avatar (Würfel, Porzellan, rechteckige Brille) in 72 px mittig ganz oben im Chat, Name darunter, ohne Kopfzeile',async()=>{
  const {page,errors}=await boot();
  try{
    await geladen(page,KOPF);
    assert.deepEqual(await ebenen(page,KOPF),['cube-ceramic.webp','cube-eye0.webp','cube-frame.webp']);
    // Gemessen ohne die Schwebe-Neigung (die vergrößert den Rahmen).
    assert.deepEqual(await page.locator(KOPF).evaluate(e=>[e.offsetWidth,e.offsetHeight]),[72,72]);
    // Mittig über dem Chat (Gari, 06.12.2026: «en el medio … ni adentro de la pestaña del chat sino encima»).
    const mitte=await page.evaluate(()=>{const s=document.querySelector('.desk-panel--chat .assistant-scroll').getBoundingClientRect(),
      a=document.querySelector('.desk-panel--chat .assistant-identity .assistant-avatar').getBoundingClientRect();return Math.round((a.left+a.width/2)-(s.left+s.width/2))});
    assert.ok(Math.abs(mitte)<=1,'mittig: '+mitte);
    assert.equal(await page.locator('.desk-panel--chat .desk-panel-head [data-assistant-avatar]').count(),0,'nicht mehr im Kopf des Panels');
    assert.equal(await page.locator(KOPF).evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)','ohne graue Kachel');
    assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('#messages')).fontSize),'16px','Chat am Desktop in 16 px');
    assert.equal(await page.locator('.desk-panel--chat .desk-panel-title').innerText(),'KI-Assistent','der Name bleibt der eigene, kein fester');
    assert.equal(await page.locator('.assistant-identity').isVisible(),true,'am Desktop schwebt er über dem Chat');
    // Ohne Kopfzeile (Gari, 07.12.2026: «quita la columna que solo se ocupa para el nombre … pon el nombre del avatar abajo
    // del avatar»): der Avatar ganz oben, der Name darunter; Griff und «–» bleiben bedienbar; kein seitliches Scrollen.
    assert.equal(await page.locator('.desk-panel--chat .assistant-identity-name').isVisible(),true,'der Name unter dem Avatar');
    const lage=await page.evaluate(()=>{const r=s=>document.querySelector(s).getBoundingClientRect();
      const p=r('.desk-panel--chat'),a=r('.desk-panel--chat .assistant-identity .assistant-avatar'),n=r('.desk-panel--chat .assistant-identity-name'),
        k=document.querySelector('.desk-panel--chat .desk-panel-head'),sc=document.querySelector('.desk-panel--chat .assistant-scroll');
      return {oben:Math.round(a.top-p.top),nameUnter:n.top>a.top+a.height/2,kopf:getComputedStyle(k).position,breiter:sc.scrollWidth-sc.clientWidth,
        titel:Math.round(document.querySelector('.desk-panel--chat .desk-panel-title').getBoundingClientRect().width)}});
    assert.ok(lage.oben<=16,'ganz oben: '+lage.oben);assert.ok(lage.nameUnter,'Name unter dem Avatar');
    assert.equal(lage.kopf,'absolute');assert.equal(lage.breiter,0,'kein seitliches Scrollen');assert.ok(lage.titel<=1,'der Titel nur für Vorleser');
    assert.equal(await page.locator('.desk-panel--chat [data-desk-minimize="chat"]').isVisible(),true,'«–» bleibt');
    assert.equal(await page.locator('.desk-panel--chat .desk-panel-grip').isVisible(),true,'der Griff bleibt');
    if(FOTOS)await page.screenshot({path:FOTOS+'/chat-desktop.png',clip:{x:60,y:0,width:640,height:220}});
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Telefon: Avatar und Name schweben mittig über dem Chat, auch ganz unten im Verlauf; Text in 17 px',async()=>{
  const {page,errors}=await boot({width:390,height:760});
  try{
    await geladen(page,'.assistant-identity [data-assistant-avatar]');
    assert.equal(await page.locator('.assistant-identity').isVisible(),true);
    assert.equal(await page.locator('.assistant-identity-name').innerText(),'KI-Assistent');
    // Ein langer Verlauf, ganz nach unten gescrollt (Gari, 05.12.2026: «aparece solo si subí hasta arriba»).
    await page.evaluate(()=>{const rows=[];for(let i=0;i<24;i++)rows.push({id:'v'+i,role:i%2?'assistant':'user',
      content:i%2?'Das ist eine längere Antwort, damit der Verlauf weit über den Bildschirm hinausgeht und gescrollt werden muss.':'Frage '+i,
      created_at:new Date(Date.now()-(24-i)*60000).toISOString(),metadata:{}});window.ISABELLA_APP.setOfficeMessages(rows)});
    await page.evaluate(()=>{const s=document.querySelector('.assistant-scroll');s.scrollTop=s.scrollHeight});
    await page.waitForTimeout(300);
    // Gemessen im Ruhezustand: die Schwebe-Bewegung kurz anhalten, sonst misst man die Neigung mit.
    await page.addStyleTag({content:'.assistant-identity .assistant-avatar{animation:none!important}'});
    const lage=await page.evaluate(()=>{const s=document.querySelector('.assistant-scroll'),k=document.querySelector('.assistant-identity'),
      a=k.querySelector('.assistant-avatar').getBoundingClientRect();
      return {gescrollt:s.scrollTop>400,oben:Math.round(k.getBoundingClientRect().top),mitte:Math.round(a.left+a.width/2),breite:a.width,
        kachel:getComputedStyle(k.querySelector('.assistant-avatar')).backgroundColor,schrift:getComputedStyle(document.querySelector('#messages .message')).fontSize}});
    assert.deepEqual(lage,{gescrollt:true,oben:0,mitte:195,breite:72,kachel:'rgba(0, 0, 0, 0)',schrift:'17px'});
    assert.equal(await page.locator('.assistant-identity-name').isVisible(),true);
    if(FOTOS)await page.screenshot({path:FOTOS+'/chat-telefon.png',animations:'disabled'});
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Editor: nach dem Namen; sechs Körper × fünf Oberflächen laden; Zubehör nach den Regeln; Tastatur; Speichern',async()=>{
  const {page,errors}=await boot({height:1400});
  try{
    const box=await editor(page);
    // Reihenfolge im Panel: Name, Aussehen, Arbeitsweise.
    const reihe=await page.evaluate(()=>{const b=document.getElementById('modalBody');return [...b.children].map(c=>c.className||c.tagName)});
    assert.ok(reihe.indexOf('office-personal-name')<reihe.findIndex(c=>String(c).includes('office-personal-aussehen')));
    assert.ok(reihe.findIndex(c=>String(c).includes('office-personal-aussehen'))<reihe.indexOf('office-personal-arbeitsweise'));
    if(FOTOS)await box.screenshot({path:FOTOS+'/editor-standard.png',animations:'disabled'});
    for(const f of FORMEN)for(const o of OBERFLAECHEN){
      await box.locator(`[data-gruppe="form"][data-wert="${f}"]`).click();
      await box.locator(`[data-gruppe="oberflaeche"][data-wert="${o}"]`).click();
      await geladen(page,GROSS);
      assert.deepEqual(await ebenen(page,GROSS),[f+'-'+o+'.webp',f+'-eye0.webp',f+'-frame.webp'],f+' '+o);
      assert.equal(await box.locator(`[data-gruppe="form"][data-wert="${f}"]`).getAttribute('aria-pressed'),'true');
    }
    // Ring zusammen mit Brille.
    await box.locator('[data-gruppe="form"][data-wert="cube"]').click();
    await box.locator('[data-gruppe="oberflaeche"][data-wert="ceramic"]').click();
    await box.locator('[data-gruppe="detail"][data-wert="ring"]').click();
    await geladen(page,GROSS);
    assert.deepEqual(await ebenen(page,GROSS),['cube-ceramic.webp','cube-ring.webp','cube-eye0.webp','cube-frame.webp']);
    // Baskenmütze, dann Kopfhörer: die Kopfhörer ersetzen die Mütze, mit Hinweis.
    await box.locator('[data-gruppe="kopf"][data-wert="beret"]').click();
    if(FOTOS){await geladen(page,GROSS);await page.locator(GROSS).screenshot({path:FOTOS+'/wuerfel-muetze.png',animations:'disabled'})}
    await box.locator('[data-gruppe="kopf"][data-wert="phones"]').click();
    assert.equal(await box.locator('[data-gruppe="kopf"][data-wert="beret"]').getAttribute('aria-pressed'),'false');
    assert.equal(await box.locator('[data-gruppe="kopf"][data-wert="phones"]').getAttribute('aria-pressed'),'true');
    assert.equal(await box.locator('.office-avatar-hinweis').innerText(),'Kopfhörer ersetzt die Baskenmütze.');
    // Monokel, Clip und Kopfhörer, mit der Tastatur gewählt.
    await box.locator('[data-gruppe="detail"][data-wert="ring"]').click();
    await box.locator('[data-gruppe="brille"][data-wert="mono"]').focus();await page.keyboard.press('Enter');
    await box.locator('[data-gruppe="detail"][data-wert="clip"]').focus();await page.keyboard.press('Space');
    await geladen(page,GROSS);
    assert.deepEqual(await ebenen(page,GROSS),['cube-ceramic.webp','cube-phones.webp','cube-clip.webp','cube-eye0.webp','cube-mono.webp']);
    assert.match(await page.locator(GROSS).getAttribute('aria-label'),/^Avatar: Würfel in Porzellan seidenmatt, weiß, Augen schwarz; Brille monokel, Kopfhörer, Clip$/);
    assert.equal(await page.locator('.office-assistent-speichern .office-avatar-status').innerText(),'Noch nicht gespeichert.');
    // Speichern: eine Zeile in isabella_preferences, und der Kopf des Chats zeigt den neuen Avatar.
    await page.evaluate(()=>{window.__writes.length=0});
    await page.locator('.office-assistent-speichern button').click();
    await page.waitForFunction(()=>window.__writes.some(w=>w.table==='isabella_preferences'));
    const w=await page.evaluate(()=>window.__writes.filter(w=>w.table==='isabella_preferences'));
    assert.equal(w.length,1);
    assert.deepEqual([w[0].op,w[0].value.preference_key,w[0].value.status,w[0].value.value],
      ['upsert','assistant_avatar','confirmed',{v:1,form:'cube',oberflaeche:'ceramic',farbe:'weiss',brille:'mono',kopf:'phones',ring:false,clip:true,augen:'punkt'}]);
    await page.waitForFunction(()=>document.querySelector('.office-avatar-status')?.textContent==='Gespeichert.');
    await geladen(page,KOPF);
    assert.deepEqual(await ebenen(page,KOPF),['cube-ceramic.webp','cube-phones.webp','cube-clip.webp','cube-eye0.webp','cube-mono.webp']);
    if(FOTOS){await page.locator(GROSS).screenshot({path:FOTOS+'/wuerfel-monokel-clip-kopfhoerer.png',animations:'disabled'})}
    // Geste testen: kurz ein Lächeln (Bögen), dann wieder der ruhige Blick. Jeder Wechsel des Augenbilds wird
    // mitgeschrieben (das Lächeln steht nur eine Sekunde; abgefragt verpasste der Test es unter Last).
    await page.evaluate(sel=>{const img=document.querySelector(sel+' img[data-auge]');window.__augen=[];
      new MutationObserver(()=>window.__augen.push(img.getAttribute('src').split('-').pop())).observe(img,{attributes:true,attributeFilter:['src']})},GROSS);
    await box.locator('.office-avatar-aktionen button',{hasText:'Geste testen'}).click();
    await page.waitForFunction(()=>window.__augen.includes('eye3.webp')&&window.__augen.at(-1)==='eye0.webp',null,{timeout:5000});
    // Standard setzt die Vorschau zurück, ohne zu speichern.
    await box.locator('.office-avatar-aktionen button',{hasText:'Standard'}).click();
    assert.deepEqual(await ebenen(page,GROSS),['sphere-felt.webp','sphere-eye0.webp','sphere-round.webp'],'der neue Standard: Kugel in Filz (ohne 3D das Bild «Filz»)');
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Farbe: zehn runde Felder wie bei den dots; die Wahl färbt den Körper im Bild, wird gespeichert und erscheint im Chat',async()=>{
  const {page,errors}=await boot({height:1400});
  try{
    const box=await editor(page);
    const felder=box.locator('.office-avatar-farbfeld');
    assert.equal(await felder.count(),10);
    assert.deepEqual(await felder.evaluateAll(b=>b.map(x=>x.getAttribute('aria-label'))),
      ['Weiß','Rosa','Orchidee','Violett','Blau','Himmelblau','Türkis','Limette','Gelb','Koralle']);
    assert.equal(await box.locator('[data-gruppe="farbe"][data-wert="weiss"]').getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator(GROSS+' .assistant-avatar-farbe').count(),0,'Weiß ohne Farbfläche');
    await box.locator('[data-gruppe="farbe"][data-wert="gelb"]').click();
    await geladen(page,GROSS);
    const flaeche=page.locator(GROSS+' .assistant-avatar-farbe');
    assert.equal(await flaeche.count(),1);
    const st=await flaeche.evaluate(f=>{const c=getComputedStyle(f);return [c.backgroundColor,c.maskImage||c.webkitMaskImage,c.visibility]});
    assert.equal(st[0],'rgb(246, 205, 87)');
    assert.match(st[1],/cube-ceramic\.webp/,'auf den Körper beschnitten');
    assert.equal(await page.locator(GROSS+' img[data-koerper]').evaluate(i=>getComputedStyle(i).mixBlendMode),'multiply');
    assert.deepEqual(await ebenen(page,GROSS),['cube-ceramic.webp','cube-eye0.webp','cube-frame.webp'],'die Ebenen bleiben');
    assert.match(await page.locator(GROSS).getAttribute('aria-label'),/^Avatar: Würfel in Porzellan seidenmatt, Farbe Gelb, Augen schwarz; Brille rechteckig$/);
    if(FOTOS){await box.locator('[data-gruppe="kopf"][data-wert="beret"]').click();await geladen(page,GROSS);
      await box.screenshot({path:FOTOS+'/editor-farbe.png',animations:'disabled'});await box.locator('[data-gruppe="kopf"][data-wert="beret"]').click()}
    await page.evaluate(()=>{window.__writes.length=0});
    await page.locator('.office-assistent-speichern button').click();
    await page.waitForFunction(()=>window.__writes.some(w=>w.table==='isabella_preferences'));
    const w=await page.evaluate(()=>window.__writes.filter(w=>w.table==='isabella_preferences'));
    assert.equal(w[0].value.value.farbe,'gelb');
    await geladen(page,KOPF);
    assert.equal(await page.locator(KOPF+' .assistant-avatar-farbe[data-farbe="gelb"]').count(),1,'auch im Kopf des Chats');
    await box.locator('[data-gruppe="farbe"][data-wert="weiss"]').click();
    assert.equal(await page.locator(GROSS+' .assistant-avatar-farbe').count(),0);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Nach dem Neuladen: der gespeicherte Avatar kommt vom Server, nicht aus dem Browser',async()=>{
  const value={v:1,form:'dodecahedron',oberflaeche:'felt',brille:'round',kopf:'beret',ring:true,clip:false};
  const {page,errors}=await boot({rows:{isabella_preferences:[{user_id:UID,preference_key:'assistant_avatar',value}]}});
  try{
    await geladen(page,KOPF);
    assert.deepEqual(await ebenen(page,KOPF),['dodecahedron-felt.webp','dodecahedron-ring.webp','dodecahedron-beret.webp','dodecahedron-eye0.webp','dodecahedron-round.webp']);
    assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('minds-assistant-avatar'))),
      {user:UID,value:{form:'dodecahedron',oberflaeche:'felt',farbe:'weiss',brille:'round',kopf:'beret',ring:true,clip:false,augen:'punkt'}},'was vor den Farben und Augenformen gespeichert wurde, bleibt weiß mit Punkten');
    await page.reload();await page.waitForTimeout(1200);
    await geladen(page,KOPF);
    assert.equal((await ebenen(page,KOPF))[0],'dodecahedron-felt.webp');
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Zwei Personen auf einem Gerät: der Avatar der anderen erscheint nie',async()=>{
  const fremd={user:'22222222-2222-4222-8222-222222222222',value:{form:'tetrahedron',oberflaeche:'enamel',brille:'opal',kopf:'phones',ring:true,clip:true}};
  const {page,errors}=await boot({cache:fremd});
  try{
    await geladen(page,KOPF);
    assert.deepEqual(await ebenen(page,KOPF),['cube-ceramic.webp','cube-eye0.webp','cube-frame.webp'],'die angemeldete Person ohne eigenen Avatar sieht den Standard');
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('minds-assistant-avatar')||'null')?.user),UID,'der Zwischenspeicher gehört jetzt ihr');
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Blinzeln etwa alle drei bis vier Sekunden und nur ohne reduzierte Bewegung; mit reduzierter Bewegung steht alles still',async()=>{
  const blinzelt=async page=>page.evaluate(sel=>new Promise(res=>{const img=()=>document.querySelector(sel+' img[data-auge]');
    const t0=Date.now(),iv=setInterval(()=>{const s=img()?.getAttribute('src')||'';
      if(/eye[12]\.webp$/.test(s)){clearInterval(iv);res(true)}else if(Date.now()-t0>8600){clearInterval(iv);res(false)}},20)}),KOPF);
  const bewegt=await boot();
  try{await geladen(bewegt.page,KOPF);assert.equal(await blinzelt(bewegt.page),true,'blinzelt innerhalb von gut acht Sekunden')}finally{await bewegt.page.close()}
  const still=await boot({reducedMotion:'reduce',height:1400});
  try{
    await geladen(still.page,KOPF);
    assert.equal(await blinzelt(still.page),false,'kein Blinzeln');
    const box=await editor(still.page);
    assert.equal(await still.page.locator(GROSS).evaluate(e=>getComputedStyle(e).animationName),'none','kein Schweben');
    await box.locator('.office-avatar-aktionen button',{hasText:'Geste testen'}).click();
    assert.ok((await ebenen(still.page,GROSS)).includes('cube-eye3.webp'),'die Geste zeigt das Lächeln ruhig');
    await still.page.waitForTimeout(1500);
    assert.ok((await ebenen(still.page,GROSS)).includes('cube-eye3.webp'),'und bleibt, bis man noch einmal tippt');
    assert.deepEqual(still.errors,[]);
  }finally{await still.page.close()}
});

test('Telefon: der schwebende Avatar bewegt sich ruhig, bei reduzierter Bewegung nicht',async()=>{
  for(const [reducedMotion,erwartet] of [['no-preference','office-avatar-atmen'],['reduce','none']]){
    const {page,errors}=await boot({width:390,height:760,reducedMotion});
    try{
      await geladen(page,'.assistant-identity [data-assistant-avatar]');
      assert.equal(await page.locator('.assistant-identity .assistant-avatar').evaluate(e=>getComputedStyle(e).animationName),erwartet,reducedMotion);
      assert.equal(await page.locator('.assistant-identity-name').evaluate(e=>getComputedStyle(e).animationName),'none','der Name bleibt stehen');
      assert.deepEqual(errors,[]);
    }finally{await page.close()}
  }
});

test('Lädt kein Bild, verschwindet nur der Avatar; Chat und Panel funktionieren',async()=>{
  const {page,errors}=await boot({ohneBilder:true,height:1200});
  try{
    await page.waitForFunction(sel=>document.querySelector(sel)?.classList.contains('is-fehlt'),KOPF,{timeout:5000});
    assert.equal(await page.locator(KOPF).isVisible(),false);
    assert.equal(await page.locator('.desk-panel--chat .desk-panel-title').innerText(),'KI-Assistent');
    await page.locator('#chatInput').fill('Hallo');
    assert.equal(await page.locator('#chatInput').inputValue(),'Hallo');
    const box=await editor(page,{bilder:false});
    assert.equal(await box.locator('[data-gruppe="form"]').count(),6,'der Editor bleibt bedienbar');
    await box.locator('[data-gruppe="form"][data-wert="octahedron"]').click();
    assert.equal(await box.locator('[data-gruppe="form"][data-wert="octahedron"]').getAttribute('aria-pressed'),'true');
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('«Was … sich gemerkt hat»: der Name öffnet die Seite (Zusammenfassung, Punkte mit Datum und Stand); Seiten folgen dem Namen des Assistenten; Regeln in wachsenden Feldern',async()=>{
  // Synthetische Einträge (keine echten Daten) in der Form der nächtlichen Pflege: {resumen, hechos}.
  const seite=(resumen,hechos=[])=>({resumen,hechos,source:'isabella_dream',updated_at:'2026-12-01T03:00:00Z',version:2});
  const {page,errors}=await boot({width:390,height:844,rows:{
    isabella_preferences:[{user_id:UID,preference_key:'assistant_name',value:{name:'Agnes'}}],
    isabella_entities:[
      {id:'e1',user_id:UID,name:'Person A',entity_type:'person',metadata:{origin:'isabella_dream',page:seite('Fachplanung Tragwerk.',[
        {texto:'Schreibt lieber Mails als zu telefonieren.',fecha:'2026-11-28',fuente:'Gespräch',estado:'vigente'},
        {texto:'Rief früher jeden Morgen an.',fecha:'2026-11-02',fuente:'Gespräch',estado:'reemplazado'}])}},
      {id:'e2',user_id:UID,name:'Samantha',entity_type:'isabella',metadata:{origin:'isabella_dream',page:seite('Antwortet knapp und fragt nach.')}},
      {id:'e3',user_id:UID,name:'Edgar y Samantha',entity_type:'relationship',metadata:{origin:'isabella_dream',page:seite('Arbeiten auf Spanisch.')}},
      {id:'e4',user_id:UID,name:'Ohne Seite',entity_type:'person',metadata:{origin:'isabella_dream'}}],
    isabella_memories:[{id:'m1',user_id:UID,content:'Morgens zuerst die Termine.',status:'active',created_at:'2026-12-01T08:00:00Z'}]}});
  try{
    await editor(page);
    const seiten=page.locator('details.office-personal-seite');
    await seiten.first().waitFor();
    assert.equal(await seiten.count(),3,'nur Einträge mit Seite');
    // Der Name des Assistenten ist Agnes: die Seite über ihn und die über beide werden umbenannt (Gari: «sí»).
    const umbenannt=await page.evaluate(()=>window.__writes.filter(w=>w.table==='isabella_entities'&&w.op==='update').map(w=>w.value.name+'|'+w.value.normalized_name));
    assert.deepEqual(umbenannt,['Agnes|agnes','Edgar y Agnes|edgar y agnes']);
    assert.equal(await seiten.nth(0).locator('summary').innerText(),'Person A Person');
    const inhalt=seiten.nth(0).locator('.office-personal-seite-text');
    assert.equal(await inhalt.isVisible(),false,'zu, bis man den Namen antippt');
    await seiten.nth(0).locator('summary').click();
    assert.equal(await inhalt.innerText(),'Fachplanung Tragwerk.');
    const punkte=seiten.nth(0).locator('.office-personal-seite-punkte li');
    assert.deepEqual(await punkte.allInnerTexts(),['Schreibt lieber Mails als zu telefonieren. 28.11.2026','Rief früher jeden Morgen an. 02.11.2026 · überholt']);
    assert.equal(await punkte.nth(1).evaluate(li=>li.classList.contains('ist-ueberholt')),true);
    assert.equal(await page.locator('#modalBody').evaluate(b=>b.textContent.includes('[object Object]')),false);
    if(FOTOS)await page.locator('#modal').screenshot({path:FOTOS+'/gemerkte-seiten.png'});
    // Die Erinnerung bleibt eine Zeile mit ihrem Text; «Vergessen» steht neben jedem Eintrag.
    const zeilen=page.locator('#modalBody > .office-personal-memory-row');
    assert.equal(await zeilen.count(),4);
    assert.equal(await zeilen.nth(0).locator('span').innerText(),'Morgens zuerst die Termine.');
    assert.equal(await zeilen.getByRole('button',{name:'Persönlichen Eintrag vergessen'}).count(),4);
    // Arbeitsweise: Regeln in Feldern, die mit dem Text wachsen (Gari: «un box grande en el que pueda leer todo el texto»).
    const neu=page.getByRole('textbox',{name:'Neue Regel'});
    await neu.scrollIntoViewIfNeeded();
    assert.equal(await neu.evaluate(e=>e.tagName),'TEXTAREA');
    const lang='Guten-Morgen-Nachricht immer mit den Terminen des Tages beginnen, dann die Fristen der Woche und zuletzt was offen ist.';
    const hoch=await neu.evaluate(e=>e.offsetHeight);
    await neu.fill(lang);
    assert.ok(await neu.evaluate(e=>e.offsetHeight)>hoch,'das Feld wächst mit dem Text');
    assert.equal(await neu.evaluate(e=>e.scrollHeight<=e.clientHeight+1),true,'der ganze Text ist zu sehen');
    await neu.press('Enter');
    const regel=page.getByRole('textbox',{name:'Regel',exact:true});
    assert.equal(await regel.inputValue(),lang,'Enter fügt die Regel hinzu, ohne Zeilenumbruch');
    assert.equal(await neu.inputValue(),'');
    // Die neue Zeile wächst im nächsten Bild (requestAnimationFrame); unter Last in CI kam die Prüfung sonst zu früh.
    await regel.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    assert.ok(await regel.evaluate(e=>e.offsetHeight)>50,'die hinzugefügte Regel zeigt sich ganz');
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Lesbarkeit in 40 px auf hellem und dunklem Grund (Bilder für den Bericht)',async()=>{
  if(!FOTOS)return;
  const {page}=await boot();
  try{
    await page.setContent('<html><body style="margin:0;font:14px system-ui"></body></html>');
    await page.addStyleTag({path:path.join(root,'shared/minds-design-tokens.css')});
    await page.addStyleTag({path:path.join(root,'app/office-avatar.css')});
    const base=`http://localhost:${server.address().port}/app/avatar/blanca-v3/`;
    await page.evaluate(([base,formen,ob])=>{
      const zeile=(bg,ink)=>{const z=document.createElement('div');z.style.cssText=`display:flex;gap:14px;padding:14px 16px;background:${bg};color:${ink}`;document.body.appendChild(z);return z};
      for(const [bg,ink] of [['#ffffff','#171717'],['#272925','#f6f5f0']]){
        for(const lens of ['frame','none']){const z=zeile(bg,ink);
          for(const f of formen){const s=document.createElement('span');s.className='assistant-avatar';
            for(const e of ['ceramic','eye0',lens==='none'?null:lens].filter(Boolean)){const i=document.createElement('img');i.src=base+f+'-'+e+'.webp';s.appendChild(i)}
            z.appendChild(s)}
          for(const o of ob){const s=document.createElement('span');s.className='assistant-avatar';
            for(const e of [o,'eye0','frame']){const i=document.createElement('img');i.src=base+'cube-'+e+'.webp';s.appendChild(i)}
            z.appendChild(s)}}
      }
    },[base,FORMEN,OBERFLAECHEN]);
    await page.waitForTimeout(600);
    await page.screenshot({path:FOTOS+'/lesbarkeit-40px.png',fullPage:true});
  }finally{await page.close()}
});
