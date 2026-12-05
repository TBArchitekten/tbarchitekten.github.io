// Chromium · Chat-Eingabe kompakt (Gari, 05.12.2026): eine Zeile wie bei Claude, ChatGPT und Dot (+ · Text · Mikrofon ·
// Schallwelle), Senden erst, wenn es etwas zu senden gibt, an der Stelle der Schallwelle; Cursor und Hauptknopf in der
// Farbe des Avatars; ein Pfeil nach unten, sobald man weiter oben liest; Reaktionen mit Emojis wie bei Dot, die
// Schrift-Sticker im Blatt unter «Schrift». Supabase ist die Attrappe der Tests – kein Netz, keine Produktion.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../../',import.meta.url));
const fake=fs.readFileSync(new URL('./fixtures/fake-supabase.js',import.meta.url),'utf8');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png'};
const server=http.createServer((req,res)=>{
  let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';
  const file=path.join(root,p);
  if(!file.startsWith(root)){res.writeHead(403);res.end();return}
  fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}
    res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)});
}).listen(0);
const browser=await chromium.launch({headless:true});
test.after(async()=>{await browser.close();server.close()});
const UID='11111111-1111-4111-8111-111111111111';
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');

async function boot({farbe='gelb',width=390,height=844,nachrichten=false}={}){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:2,hasTouch:width<600,isMobile:width<600});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)|open-meteo/,r=>r.abort());
  const t=new Date().toISOString();
  await page.addInitScript(([UID,farbe,t,nachrichten])=>{window.__fakeRows={
    isabella_preferences:[{user_id:UID,preference_key:'assistant_avatar',value:{v:1,form:'sphere',oberflaeche:'ceramic',farbe,brille:'frame'}}],
    ...(nachrichten?{conversations:[{id:'c1',user_id:UID,title:'Test',updated_at:t,app_scope:'isabella',origin_kind:'global'}],
      conversation_messages:[{id:'m1',client_key:'k1',user_id:UID,conversation_id:'c1',role:'user',content:'Hallo',metadata:{},created_at:t,provisional:false},
        {id:'m2',client_key:'k2',user_id:UID,conversation_id:'c1',role:'assistant',content:'Was steht heute an?',metadata:{},created_at:t,provisional:false}]}:{})}},
    [UID,farbe,t,nachrichten]);
  await page.goto(`http://localhost:${server.address().port}/app/#section=assistant`);
  await page.waitForFunction(()=>document.querySelector('#assistantScreen .composer'));
  await page.waitForTimeout(900);
  return {page,errors};
}
const stand=page=>page.evaluate(()=>{
  const c=document.querySelector('#assistantScreen .composer'),s=e=>getComputedStyle(document.querySelector(e));
  return {hoehe:Math.round(c.getBoundingClientRect().height),live:s('#liveButton').display,senden:s('#sendButton').display,
    reihe:[...c.children].filter(e=>getComputedStyle(e).display!=='none').map(e=>e.id)};
});

test('Eine Zeile: + · Text · Mikrofon · Schallwelle; Senden erst mit Text oder Anhang, an der Stelle der Schallwelle',async()=>{
  const {page,errors}=await boot();
  try{
    assert.deepEqual(await stand(page),{hoehe:48,live:'grid',senden:'none',reihe:['attachButton','chatInput','micButton','liveButton']});
    await page.click('#chatInput');await page.keyboard.type('Test');
    assert.deepEqual(await stand(page),{hoehe:48,live:'none',senden:'grid',reihe:['attachButton','chatInput','micButton','sendButton']});
    // Nur Leerzeichen sind nichts zum Senden.
    await page.fill('#chatInput','   ');await page.dispatchEvent('#chatInput','input');
    assert.equal((await stand(page)).senden,'none');
    // Ein Anhang ohne Text lässt sich senden.
    await page.fill('#chatInput','');await page.dispatchEvent('#chatInput','input');
    await page.setInputFiles('#chatImageInput',{name:'plan.png',mimeType:'image/png',buffer:PNG});
    await page.waitForFunction(()=>document.querySelector('#assistantScreen .composer').classList.contains('hat-inhalt'));
    assert.equal((await stand(page)).senden,'grid');
    assert.equal(await page.getAttribute('[data-remove-chat-file="0"]','aria-label'),'Anhang entfernen');
    await page.click('[data-remove-chat-file="0"]');
    assert.equal((await stand(page)).senden,'none');
    // Langer Text: das Feld wächst, die Knöpfe bleiben unten.
    await page.fill('#chatInput','Eine längere Nachricht, die über mehrere Zeilen geht, damit man sieht, wie das Feld mitwächst.');
    await page.dispatchEvent('#chatInput','input');
    const lang=await page.evaluate(()=>{const c=document.querySelector('#assistantScreen .composer').getBoundingClientRect(),
      s=document.getElementById('sendButton').getBoundingClientRect();return {hoehe:c.height,abstand:Math.round(c.bottom-s.bottom)}});
    assert.ok(lang.hoehe>70&&lang.abstand<=6,JSON.stringify(lang));
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Farbe des Avatars: Cursor, Hauptknopf und Rand; Weiß bleibt Blau; dunkler Pfeil auf hellen Farben',async()=>{
  for(const [farbe,flaeche,zeichen] of [['gelb','rgb(246, 205, 87)','rgb(29, 29, 31)'],['violett','rgb(153, 94, 246)','rgb(255, 255, 255)'],['weiss','rgb(0, 98, 204)','rgb(255, 255, 255)']]){
    const {page,errors}=await boot({farbe});
    try{
      await page.waitForFunction(f=>(document.documentElement.dataset.avatarFarbe||'weiss')===f,farbe);
      const leer=await page.evaluate(()=>{const s=getComputedStyle(document.getElementById('liveButton'));return [s.backgroundColor,s.color]});
      assert.deepEqual(leer,[flaeche,zeichen],farbe+' Schallwelle');
      await page.click('#chatInput');await page.keyboard.type('Hallo');
      const voll=await page.evaluate(()=>{const s=getComputedStyle(document.getElementById('sendButton'));
        return [s.backgroundColor,s.color,getComputedStyle(document.getElementById('chatInput')).caretColor]});
      assert.deepEqual(voll,[flaeche,zeichen,flaeche],farbe+' Senden und Cursor');
      assert.deepEqual(errors,[]);
    }finally{await page.close()}
  }
});

test('Pfeil nach unten: erscheint, wer weiter oben liest, und bringt zur neuesten Nachricht',async()=>{
  const {page,errors}=await boot();
  try{
    await page.evaluate(()=>{const box=document.getElementById('messages');
      for(let k=0;k<30;k++){const d=document.createElement('div');d.className='message';d.textContent='Nachricht '+k+' '+'Text '.repeat(40);box.append(d)}});
    const scroller='#assistantScreen .assistant-scroll';
    await page.evaluate(s=>{const e=document.querySelector(s);e.scrollTop=e.scrollHeight},scroller);
    await page.waitForTimeout(150);
    assert.equal(await page.locator('#chatNachUnten').isVisible(),false,'unten kein Pfeil');
    await page.evaluate(s=>{document.querySelector(s).scrollTop=0},scroller);
    await page.locator('#chatNachUnten').waitFor({state:'visible'});
    assert.equal(await page.getAttribute('#chatNachUnten','aria-label'),'Zur neuesten Nachricht');
    await page.click('#chatNachUnten');
    await page.waitForFunction(s=>{const e=document.querySelector(s);return e.scrollHeight-e.scrollTop-e.clientHeight<4},scroller);
    await page.locator('#chatNachUnten').waitFor({state:'hidden'});
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Reaktionen: Emojis wie bei Dot, Blatt auf Deutsch, Schrift-Sticker unter «Schrift»',async()=>{
  const {page,errors}=await boot({nachrichten:true});
  try{
    await page.locator('[data-message-react]').first().waitFor();
    await page.locator('[data-message-react]').first().click({force:true});
    const leiste=await page.$$eval('.reaction-quick-row [data-inline-reaction]',b=>b.map(x=>x.dataset.inlineReaction+'|'+x.getAttribute('aria-label')));
    assert.deepEqual(leiste,['💗|Gefällt mir sehr','👍|Ja, gut','👎|Nein, überzeugt mich nicht','😂|Zum Lachen','‼️|Wichtig','✅|Erledigt']);
    assert.equal(await page.locator('.reaction-quick-row .minds-reaction-art').count(),0,'keine Schrift in der Leiste');
    await page.click('[data-inline-reaction="👍"]');
    assert.equal((await page.locator('.message-reaction-badge .reaction-native-emoji').textContent()).trim(),'👍');
    await page.click('.message-reaction-badge');
    await page.click('.reaction-more');
    assert.equal((await page.locator('.emoji-sheet-head strong').textContent()).trim(),'Reagieren');
    const reiter=await page.$$eval('[data-emoji-category]',b=>b.map(x=>x.getAttribute('aria-label')));
    assert.deepEqual(reiter,['Zuletzt verwendet','Gesichter','Gesten und Personen','Herzen','Natur','Essen und Trinken','Aktivitäten',
      'Orte und Architektur','Objekte und Arbeit','Symbole','Schrift']);
    const oben=await page.$$eval('[data-emoji-category]',b=>new Set(b.map(x=>Math.round(x.getBoundingClientRect().top))).size);
    assert.equal(oben,1,'alle Reiter in einer Reihe');
    await page.click('[data-emoji-category="schrift"]');
    assert.equal(await page.locator('.emoji-grid .minds-reaction-art').count(),6);
    await page.click('[data-emoji-reaction="schrift:laugh"]');
    assert.equal(await page.locator('.message-reaction-badge .minds-reaction-art.tone-laugh').count(),1,'«HA!» als Schrift');
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});
