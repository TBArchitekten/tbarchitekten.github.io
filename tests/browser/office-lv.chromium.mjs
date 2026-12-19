// Chromium: Leistungsverzeichnis (19.12.2026): Muster-LVs ansehen, Langtext, ohne Preise, GAEB X83 herunterladen und
// wieder lesen, ein Angebot (X84) öffnen mit rechnerischer Prüfung. Attrappe von Supabase (nur die Sitzung), kein Netz.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';

const require=createRequire(import.meta.url);
const L=require('../../lv-kern.js');
const root=fileURLToPath(new URL('../../',import.meta.url));
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{
  let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';
  const file=path.join(root,p);
  if(!file.startsWith(root)){res.writeHead(403);res.end();return}
  fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}
    res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)});
}).listen(0);
const browser=await chromium.launch({headless:true});
test.after(async()=>{await browser.close();server.close()});
const attrappe=`(function(){
  const session={access_token:'fake',user:{id:'11111111-1111-4111-8111-111111111111',email:'t@fixture.invalid'},expires_at:Math.floor(Date.now()/1000)+3600};
  window.__abfragen=[];
  const q={};['select','eq','order','limit','maybeSingle','single'].forEach(k=>q[k]=()=>q);q.then=(ok)=>Promise.resolve({data:null,error:null}).then(ok);
  const client={auth:{getSession:async()=>({data:{session},error:null}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},
    from:t=>{window.__abfragen.push(t);return q},rpc:async()=>({data:null,error:null})};
  window.supabase={createClient:()=>client};
})();`;

test('LV: Muster öffnen, Langtext, ohne Preise, X83 herunterladen und lesen, Angebot X84 mit rechnerischer Prüfung',async()=>{
  const ctx=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
  const page=await ctx.newPage();const fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:attrappe}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  try{
    await page.goto(`http://localhost:${server.address().port}/lv.html`);
    await page.locator('.liste .card').first().waitFor();
    assert.equal(await page.locator('.liste .card').count(),2);
    assert.match(await page.locator('.liste').innerText(),/Fenster und Außentüren[\s\S]*22 Positionen · bepreist 236\.488,00 € netto/);
    await page.locator('[data-muster="05"]').click();
    await page.locator('h1',{hasText:'Fenster und Außentüren'}).waitFor();
    assert.equal(await page.locator('tr.lv-pos').count(),22);
    assert.match(await page.locator('tfoot').innerText(),/Summe netto\s+236\.488,00 €/);
    assert.match(await page.locator('.lv-karten').innerText(),/Kostenkontrolle[\s\S]*334[\s\S]*−27\.012,00 € \(−10,39 %\)/);
    // Ein Titel nur mit Bedarfspositionen zeigt deren Summe in Klammern.
    assert.match(await page.locator('tr.lv-titel',{hasText:'Bedarfs- und Zulagepositionen'}).innerText(),/\(6\.040,00 €\)/);
    // Langtext auf- und zuklappen.
    await page.locator('tr.lv-pos').nth(4).locator('.lv-kurz').click();
    assert.match(await page.locator('tr.lv-lang').innerText(),/Dreifach-Wärmedämmglas/);
    // Ohne Preise: EP und GP verschwinden.
    await page.locator('[data-act="preise"]').click();
    assert.equal(await page.locator('th.c-ep').isVisible(),false);
    await page.locator('[data-act="preise"]').click();
    assert.equal(await page.locator('th.c-ep').isVisible(),true);
    // GAEB X83 herunterladen und mit dem Kern wieder lesen.
    const [dl]=await Promise.all([page.waitForEvent('download'),page.locator('[data-act="x83"]').click()]);
    assert.match(dl.suggestedFilename(),/^Muster_VE05_Fenster-und-Au.*\.X83$/);
    const x83=fs.readFileSync(await dl.path(),'utf8');
    const g=L.gaebLesen(x83);
    assert.equal(g.phase,'X83');assert.equal([...L.allePositionen(g.lv)].length,22);
    assert.doesNotMatch(x83,/<UP>/);
    // Ein Angebot (X84) mit einem falschen Gesamtbetrag öffnen.
    const muster=JSON.parse(fs.readFileSync(path.join(root,'app/data/lv-muster-v0.1.json'),'utf8')).lvs[0];
    let x84=L.gaebSchreiben(muster,{phase:'X84',datum:'2026-12-19',bieter:{name:'Bieter A',strasse:'Weg 1',plz:'86150',ort:'Augsburg'}});
    x84=x84.replace(/<IT>25280\.00<\/IT>/,'<IT>25380.00</IT>');
    const datei=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'lv-')),'Angebot_A.X84');fs.writeFileSync(datei,x84);
    await page.locator('#lvDatei').setInputFiles(datei);
    await page.locator('.kicker',{hasText:'Datei · X84'}).waitFor();
    assert.match(await page.locator('.kb-intro').innerText(),/Angebot_A\.X84 · Muster-Villa · Bieter: Bieter A/);
    assert.match(await page.locator('.lv-karten').innerText(),/Position 02\.0010: Gesamtbetrag im Angebot 25\.380,00 €, gerechnet 25\.280,00 €/);
    assert.equal(await page.locator('tr.lv-pos').count(),22);
    assert.match(await page.locator('tr.lv-pos').first().innerText(),/im Angebot ohne Text/);
    assert.deepEqual(await page.evaluate(()=>window.__abfragen),[],'keine Abfrage der Datenbank');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
