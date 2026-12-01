// Chromium · Eingabefelder (01.12.2026, Gari): im Thread wächst das Feld mit dem Text; jedes Feld hat ein Fokuszeichen statt
// eines zweiten blauen Rechtecks; ein Bild aus der Zwischenablage (Strg+V, Snipping Tool) wird ein Anhang, kopierter Text
// bleibt Text. Geprüft im Thread und im Chat mit dem Assistenten (die Nachrichten prüft office-nachrichten.chromium.mjs).
// Supabase ist die Attrappe der Tests – kein Netz, keine Produktion.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../../',import.meta.url));
const fake=fs.readFileSync(new URL('./fixtures/fake-supabase.js',import.meta.url),'utf8');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
  let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';
  const file=path.join(root,p);
  if(!file.startsWith(root)){res.writeHead(403);res.end();return}
  fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}
    res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)});
}).listen(0);
const browser=await chromium.launch({headless:true});
test.after(async()=>{await browser.close();server.close()});

const P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
async function oeffne(hash,{ansicht=null}={}){
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.addInitScript(([P,ansicht])=>{
    window.__fakeRows={
      isabella_projects:[{id:P,client_key:P,name:'Beispielhaus',number:'101',archived:false}],
      office_projects:[{id:P,number:'101',name:'Beispielhaus',status:'aktiv'}],
      minds_work_threads:[{id:'th1',project_id:P,conversation_id:'conv1',title:'Türen',summary:'',status:'active',sort_order:0,
        last_activity_at:'2026-12-01T10:00:00Z',updated_at:'2026-12-01T10:00:00Z',metadata:{}}],
      conversation_messages:[]};
    try{if(ansicht&&!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');localStorage.setItem('minds-work-project',P);localStorage.setItem('minds-work-view',ansicht)}}catch{}
  },[P,ansicht]);
  await page.goto(`http://localhost:${server.address().port}/app/${hash}`);
  return {page,errors};
}
// Ein Einfügen wie mit Strg+V: ein kleines PNG, wahlweise mit Text daneben (wie beim Kopieren aus Excel).
const einfuegen=(page,sel,{text=''}={})=>page.evaluate(([sel,text])=>{
  const bytes=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='),c=>c.charCodeAt(0));
  const dt=new DataTransfer();dt.items.add(new File([bytes],'image.png',{type:'image/png'}));if(text)dt.setData('text/plain',text);
  const ev=new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true});
  document.querySelector(sel).dispatchEvent(ev);return ev.defaultPrevented;
},[sel,text]);

test('Thread: Feld wächst mit, ein Fokuszeichen, Strg+V legt einen Ausschnitt bereit',async()=>{
  const {page,errors}=await oeffne('#section=work',{ansicht:'threads'});
  try{
    await page.waitForSelector('[data-work-thread="th1"]',{timeout:10000});
    await page.click('[data-work-thread="th1"]');
    await page.waitForSelector('#workThreadInput');
    const feld='#workThreadInput';
    const leer=await page.$eval(feld,e=>e.getBoundingClientRect().height);
    await page.fill(feld,Array.from({length:12},(_,i)=>'Zeile '+(i+1)+': Türen im Bestand prüfen, Maße und Anschläge.').join('\n'));
    const voll=await page.$eval(feld,e=>e.getBoundingClientRect().height);
    assert.ok(voll>leer+80,'das Feld wächst ('+leer+' → '+voll+')');
    assert.ok(voll<=320+1,'höchstens 320 px ('+voll+')');
    // Ein Fokuszeichen: der Rand des Feldes, kein Umriss daneben.
    await page.focus(feld);
    const fokus=await page.$eval(feld,e=>{const s=getComputedStyle(e);return {outline:s.outlineStyle,schatten:s.boxShadow}});
    assert.equal(fokus.outline,'none');
    assert.match(fokus.schatten,/rgba\(0, 98, 204/);
    // Strg+V mit einem Bild: ein Anhang mit Vorschau; mit Text daneben bleibt es Text.
    assert.equal(await einfuegen(page,feld),true);
    await page.waitForSelector('#workThreadAttachments:not([hidden]) .work-thread-anhang-wartet.is-bild img');
    assert.match(await page.$eval('#workThreadAttachments img',i=>i.alt),/^Bildschirmfoto \d{4}-\d{2}-\d{2} \d{2}\.\d{2}\.\d{2}\.png$/);
    assert.equal(await einfuegen(page,feld,{text:'A1\tB1'}),false);
    assert.equal(await page.$$eval('#workThreadAttachments .work-thread-anhang-wartet',x=>x.length),1);
    // Wegnehmen.
    await page.click('#workThreadAttachments [data-thread-anhang-weg="0"]');
    assert.equal(await page.$eval('#workThreadAttachments',b=>b.hidden),true);
    assert.equal(await page.$eval('#workThreadAttach',b=>b.getAttribute('aria-label')),'Bild oder Datei anhängen');
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Chat mit dem Assistenten: Strg+V legt das Bild bereit wie die Büroklammer',async()=>{
  const {page,errors}=await oeffne('#section=assistant');
  try{
    await page.waitForSelector('#chatInput',{state:'attached',timeout:10000});
    await page.waitForTimeout(600);
    assert.equal(await einfuegen(page,'#chatInput'),true);
    await page.waitForSelector('#chatAttachmentPreview .pending-photo img');
    assert.equal(await page.$$eval('#chatAttachmentPreview .pending-photo',x=>x.length),1);
    assert.equal(await einfuegen(page,'#chatInput',{text:'nur Text'}),false);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});
