// «Mehr → Mitteilungen» im echten Chromium mit einer erfundenen Supabase (30.11.2026). Gari, 29.11.: «empieza por los
// avisos para todos». Geprüft wird: der Eintrag im Menü öffnet das Fenster; ein Browser ohne Erlaubnis zeigt «aus» und
// «Mitteilungen einschalten»; die Zeiten (Vorgabe werktags 7:30–19:00) werden mit office_push_zeiten_setzen gespeichert,
// «Immer» blendet die Zeiten aus, Beginn nach Ende wird nicht geschickt; der Test ruft office_push_test.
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

async function boot(){
  const page=await browser.newPage({viewport:{width:1400,height:950}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  // Ein Browser, der noch nicht gefragt wurde (headless Chromium sagt sonst je nach Version «denied»).
  await page.addInitScript(()=>{try{Object.defineProperty(Notification,'permission',{configurable:true,get:()=>'default'})}catch{}});
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.goto(`http://localhost:${server.address().port}/app/`);
  await page.waitForTimeout(1200);
  await page.evaluate(()=>{
    window.__rpc=[];
    const c=window.MINDS_SUPABASE;
    c.rpc=async(name,args)=>{window.__rpc.push([name,args]);return {data:name==='office_push_test'?'kein_geraet':null,error:null}};
  });
  return {page,errors};
}

test('Mehr → Mitteilungen: Zustand, Zeiten speichern, Test',async()=>{
  const {page,errors}=await boot();
  try{
    await page.evaluate(()=>document.querySelector('[data-office-mitteilungen]').click());
    await page.waitForSelector('[data-mitteilungen] .mitteilungen-teil');
    const titel=await page.evaluate(()=>document.getElementById('modalTitle').textContent);
    assert.equal(titel,'Mitteilungen');
    const zustand=await page.evaluate(()=>document.querySelector('.mitteilungen-status').dataset.zustand);
    assert.equal(zustand,'aus','ein Browser ohne Erlaubnis ist aus');
    assert.ok(await page.isVisible('[data-mi-an]'),'Mitteilungen einschalten');
    // Vorgabe: werktags 7:30–19:00, «Nur zu meinen Zeiten».
    const vorgabe=await page.evaluate(()=>({von:document.querySelector('input[name="mi-von"]').value,bis:document.querySelector('input[name="mi-bis"]').value,
      tage:[...document.querySelectorAll('input[name="mi-tag"]:checked')].map(x=>Number(x.value)),
      wahl:document.querySelector('input[name="mi-zeit"]:checked').value}));
    assert.deepEqual(vorgabe,{von:'07:30',bis:'19:00',tage:[1,2,3,4,5],wahl:'zeiten'});
    // Samstag dazu, 8 bis 17 Uhr, speichern.
    await page.fill('input[name="mi-von"]','08:00');
    await page.fill('input[name="mi-bis"]','17:00');
    await page.evaluate(()=>document.querySelector('input[name="mi-tag"][value="6"]').click());
    await page.click('[data-mi-zeiten-speichern]');
    await page.waitForFunction(()=>document.querySelector('[data-mi-zeiten-meldung]').textContent==='Gespeichert.');
    assert.deepEqual(await page.evaluate(()=>window.__rpc.find(r=>r[0]==='office_push_zeiten_setzen')),
      ['office_push_zeiten_setzen',{p_immer:false,p_von:'08:00',p_bis:'17:00',p_tage:[1,2,3,4,5,6]}]);
    // Beginn nach Ende wird nicht geschickt.
    await page.evaluate(()=>{window.__rpc=[]});
    await page.fill('input[name="mi-von"]','18:00');
    await page.click('[data-mi-zeiten-speichern]');
    assert.equal(await page.textContent('[data-mi-zeiten-meldung]'),'Der Beginn muss vor dem Ende liegen.');
    assert.equal(await page.evaluate(()=>window.__rpc.length),0);
    // «Immer» blendet die Zeiten aus.
    await page.evaluate(()=>document.querySelector('input[name="mi-zeit"][value="immer"]').click());
    assert.equal(await page.evaluate(()=>document.querySelector('[data-mi-zeiten]').hidden),true);
    // Test: ohne Gerät sagt die Seite, was zu tun ist.
    await page.click('[data-mi-test]');
    await page.waitForFunction(()=>document.querySelector('[data-mi-meldung]').textContent.length>0);
    assert.equal(await page.textContent('[data-mi-meldung]'),'Noch ist kein Gerät angemeldet: zuerst Mitteilungen einschalten.');
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});
