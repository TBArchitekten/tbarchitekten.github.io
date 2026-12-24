// Chromium · Rand des Geräts (23.12.2026, Gari: «corrige que en el celular no colisione la parte de arriba con lo del IPhone … así como está no
// le puedo picar al botón de arriba para regresar»). In der iPhone-App reicht jede Seite bis unter Uhr und Kamera. Hier bekommt jede Seite, die
// allein im Fenster stehen kann, den Rand eines iPhones (59 oben, 34 unten): Was man antippt, liegt darunter, auch nach dem Blättern; im Rahmen
// (Reiter von Work) hält die App den Rand frei, dort kommt nichts dazu. Kein Netz; FOTOS=<Ordner> für Bilder.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url)),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.md':'text/markdown'};
const fake=fs.readFileSync(new URL('./fixtures/fake-supabase.js',import.meta.url),'utf8');
const server=http.createServer((req,res)=>{
  let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const file=path.join(root,p);if(!file.startsWith(root)){res.writeHead(403);res.end();return}
  fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)});
}).listen(0);
const browser=await chromium.launch({headless:true}),FOTOS=process.env.FOTOS;
test.after(async()=>{await browser.close();server.close()});
const OBEN=59,UNTEN=34,P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
async function auf(adresse,{breite=402,hoehe=874}={}){
  const ctx=await browser.newContext({viewport:{width:breite,height:hoehe},isMobile:true,hasTouch:true,deviceScaleFactor:1,locale:'de-DE',timezoneId:'Europe/Berlin'}),page=await ctx.newPage(),cdp=await ctx.newCDPSession(page);
  await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:OBEN,topMax:OBEN,bottom:UNTEN,bottomMax:UNTEN,left:0,leftMax:0,right:0,rightMax:0}});
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)|cdnjs|unpkg/,r=>r.abort());
  await page.addInitScript(P=>{window.__fakeRows={office_projects:[{id:P,number:'101',name:'Beispielhaus',status:'aktiv'}],isabella_projects:[{id:P,client_key:P,name:'Beispielhaus',number:'101',archived:false}]}},P);
  await page.goto('http://localhost:'+server.address().port+'/'+adresse);
  return {ctx,page,foto:n=>FOTOS?page.screenshot({path:path.join(FOTOS,n+'.png')}):null};
}
// Alle Seiten mit eigenem Inhalt (tests/office-geraeterand.test.mjs prüft, dass jede die Regel lädt); was zu einem Projekt gehört, mit einem.
const DATEIEN=fs.readdirSync(root).filter(f=>f.endsWith('.html')&&f!=='index.html'&&!/^muster-planner/.test(f));
const SEITEN=[...DATEIEN,...['austausch','leitidee','projektdokumente','terminplan','machbarkeit'].map(s=>s+'.html?projekt='+P),'anleitung.html?id=austausch','anleitung.html?id=planner-lph3','anleitung.html?druck'];

// Was in der Zone der Uhr liegt und sich antippen oder lesen lässt.
const inDerUhr=oben=>[...document.querySelectorAll('a,button,input,select,h1,h2,h3,p,td,label')].filter(e=>{
  const r=e.getBoundingClientRect();if(!r.width||!r.height||r.top>=oben-1||r.bottom<=1||r.left>=innerWidth||r.right<=0)return false;
  const x=Math.min(Math.max((r.left+r.right)/2,1),innerWidth-1),y=Math.max(1,Math.min((Math.max(r.top,0)+Math.min(r.bottom,oben))/2,oben-1)),t=document.elementFromPoint(x,y);return !!t&&(e===t||e.contains(t));
}).map(e=>e.tagName+' «'+(e.textContent||e.value||'').trim().slice(0,40)+'» '+Math.round(e.getBoundingClientRect().top)).slice(0,4);

test('Jede Seite allein im Fenster: Unter der Uhr liegt nichts zum Antippen, auch nicht nach dem Blättern',{skip:process.env.SAFARI&&'braucht die Entwicklerwerkzeuge von Chromium'},async()=>{
  for(const f of SEITEN){
    const {ctx,page,foto}=await auf(f);
    try{
      await page.waitForLoadState('networkidle').catch(()=>{});await page.waitForTimeout(250);await foto('rand-'+f.replace(/\W+/g,'-').slice(0,40));
      assert.deepEqual(await page.evaluate(inDerUhr,OBEN),[],f+' oben');
      await page.evaluate(()=>{scrollTo({top:420,behavior:'instant'})});await page.waitForTimeout(60);assert.deepEqual(await page.evaluate(inDerUhr,OBEN),[],f+' nach dem Blättern');await foto('rand-'+f.replace(/\W+/g,'-').slice(0,40)+'-2');
    }finally{await ctx.close()}
  }
});

test('Handbuch: «‹ Inhalt» lässt sich oben und nach dem Blättern antippen; ein Sprung landet unter der Leiste',{skip:process.env.SAFARI&&'braucht die Entwicklerwerkzeuge von Chromium'},async()=>{
  const {ctx,page}=await auf('anleitung.html?id=austausch');
  try{
    await page.locator('.a-weiter').waitFor();const r=await page.locator('#aZurueck').boundingBox();assert.ok(r.y>=OBEN,'unter der Uhr: '+r.y);assert.ok(r.height>=44&&r.width>=44);
    await page.evaluate(()=>scrollTo({top:900,behavior:'instant'}));const q=await page.locator('#aZurueck').boundingBox();assert.ok(q.y>=OBEN);
    await page.evaluate(()=>{const s=document.querySelectorAll('.a-text section')[3];location.hash=s.id});await page.waitForTimeout(700);
    const s=await page.evaluate(()=>({h:document.querySelectorAll('.a-text section h2')[3].getBoundingClientRect().top,leiste:document.querySelector('.a-top').getBoundingClientRect().bottom}));assert.ok(s.h>=s.leiste,'die Überschrift steht unter der Leiste: '+JSON.stringify(s));
    await page.tap('#aZurueck');await page.locator('#aListe li').first().waitFor();
  }finally{await ctx.close()}
});

test('Im Rahmen (Reiter von Work) kommt kein Rand dazu',{skip:process.env.SAFARI&&'braucht die Entwicklerwerkzeuge von Chromium'},async()=>{
  const {ctx,page}=await auf('anleitung.html');
  try{
    await page.setContent('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><iframe src="/produktbibliothek.html" style="width:380px;height:700px;border:0"></iframe>');
    const f=await (await page.waitForSelector('iframe')).contentFrame();await f.waitForLoadState('load');
    assert.equal(await f.evaluate(()=>document.documentElement.classList.contains('ganz')),false);assert.equal(await f.evaluate(()=>getComputedStyle(document.body).paddingTop),'0px');
  }finally{await ctx.close()}
});
