// Chromium: Handschrift im Skizzenbuch (24.12.2026). Was mit dem Stift geschrieben ist, findet die Suche in der Übersicht und in der Skizze, und sie
// führt an die Stelle; gelesen wird nur, was neu ist. Dazu der Satz Stifte, der auf jedem Gerät derselbe ist. Die Antworten der KI sind vorgegeben,
// alles erfunden, Supabase im Speicher nachgebaut. Kein Netz, keine Produktion. FOTOS=<Ordner> für Bilder.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {schreibe} from '../fixtures/handschrift.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const file=path.join(root,p);if(!file.startsWith(root)){res.writeHead(403);res.end();return}fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)})}).listen(0);
const browser=await chromium.launch({headless:true});test.after(async()=>{await browser.close();server.close()});
const FOTOS=process.env.FOTOS,ICH='11111111-1111-4111-8111-111111111111',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',id=n=>'cccccccc-cccc-4ccc-8ccc-'+String(n).padStart(12,'0');
const skizze=(n,titel,o={})=>({id:id(n),project_id:P,eigen:null,titel,merkmale:{},lesetext:'',vorschau:null,angeheftet:false,archiviert:false,created_by:ICH,created_at:'2026-12-2'+n+'T09:00:00Z',updated_by:ICH,updated_at:'2026-12-2'+n+'T09:00:00Z',...o});
const grund={office_members:[{user_id:ICH,display_name:'Anna Beispiel',role:'member',is_active:true}],office_projects:[{id:P,number:'2701',name:'Haus am Hang',status:'aktiv',projektleiter_id:null}],office_project_members:[{project_id:P,user_id:ICH}],minds_work_folders:[],minds_work_files:[],office_ausgaben:[],office_pages_plaene:[],office_pages_plan_indizes:[],office_skizze_schritte:[],office_aufbauten:[],office_einstellungen:[],
  office_skizzen:[skizze(1,'Fassade'),skizze(2,'Lageplan mit Bäumen'),skizze(3,'Besprechung',{lesetext:'Traufe 6,40 m',merkmale:{stellen:[['b0',10,10,60,6]]}})]};
async function seite({db={},antworten=[],merken={},viewport={width:1180,height:820},traege=null}={}){
  const ctx=await browser.newContext({viewport,deviceScaleFactor:1,hasTouch:true,isMobile:true,timezoneId:'Europe/Berlin',locale:'de-DE'}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  await page.route(/cdn\.jsdelivr\.net/,r=>new URL(r.request().url()).pathname.includes('@supabase')?r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8')}):r.abort());await page.route(/supabase\.co/,r=>r.abort());
  await page.addInitScript(({db,antworten,merken,traege})=>{window.__db0=db;window.__traege=traege;window.__antworten=antworten;window.__fragen=[];for(const [k,v] of Object.entries({gezeigt:true,stift:true,...merken}))if(localStorage.getItem('tba-skizze-'+k)===null)localStorage.setItem('tba-skizze-'+k,JSON.stringify(v));
    window.__fakeFn={'office-skizzen-ai':async b=>{window.__fragen.push(b);await new Promise(r=>setTimeout(r,60));const a=window.__antworten.shift();return a?{data:{result:{stellen:a.map((text,i)=>({nr:i+1,text}))}},error:null}:{data:null,error:{context:{json:async()=>({error:'ai_quota_exhausted'})}}}}};
    let T;Object.defineProperty(window,'TBA_SKIZZE_TISCH',{configurable:true,get:()=>T,set:v=>{T={...v,oeffne:async o=>window.__sz=await v.oeffne(o)}}});
    // Ein Strich mit dem Stift, Punkte am Bildschirm
    window.zieh=async l=>{const c=document.querySelector('.sz-nass'),ev=(t,p)=>c.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:5,pointerType:'pen',clientX:p[0],clientY:p[1],pressure:t==='pointerup'?0:.5,buttons:t==='pointerup'?0:1,button:t==='pointermove'?-1:0}));ev('pointerdown',l[0]);for(const p of l.slice(1))ev('pointermove',p);ev('pointerup',l.at(-1));await new Promise(r=>requestAnimationFrame(r))};
  },{db:{...grund,...db},antworten,merken,traege});
  await page.goto(`http://localhost:${server.address().port}/skizzenbuch.html?projekt=${P}`);
  const t={ctx,page,fehler,foto:n=>FOTOS?page.screenshot({path:path.join(FOTOS,'schrift-'+n+'.png')}):null,db:n=>page.evaluate(n=>window.__db[n]||[],n),fragen:()=>page.evaluate(()=>window.__fragen),da:()=>page.waitForFunction(()=>window.__sz?.tafel&&document.querySelector('.sz-tisch.da')),
    neu:async()=>{await page.click('[data-start=blatt]');await t.da()},auf:async n=>{await page.click('[data-oeffne="'+id(n)+'"]');await t.da()},zu:async()=>{await page.evaluate(()=>{window.__sz=null});await page.click('[data-zurueck]');await page.locator('.sz-tisch').waitFor({state:'detached'})},
    schreib:async(text,x,y,hoch=36)=>{for(const p of schreibe(text,{x,y,hoch,zittern:.012}))await page.evaluate(l=>window.zieh(l),p.map(q=>[q[0],q[1]]))},stifte:()=>page.locator('.sz-stifte [data-stift]').evaluateAll(l=>l.map(b=>b.getAttribute('aria-label')))};
  return t;
}
const bogen=(b,n)=>{if(FOTOS)fs.writeFileSync(path.join(FOTOS,'schrift-bogen-'+n+'.jpg'),Buffer.from(b.split(',')[1],'base64'))};

test('Von Hand geschrieben und wiedergefunden: beim Schließen gelesen, in der Übersicht gesucht, an der Stelle geöffnet',async()=>{
  const t=await seite({antworten:[['Attika prüfen mit Spengler','']]}),{page}=t;
  try{
    await t.neu();await t.schreib('Attika prüfen\nmit Spengler',330,200);
    // Ein kleiner Baum daneben: Er kommt mit auf den Bogen, und die KI sagt, dass dort nichts geschrieben ist.
    for(let i=0;i<7;i++)await page.evaluate(i=>window.zieh(Array.from({length:14},(_,k)=>[820+i*9+8*Math.sin(k),520+k*5+4*Math.cos(k*1.7)])),i);await t.foto('blatt');
    assert.equal((await t.fragen()).length,0,'solange gezeichnet wird, liest niemand');await t.zu();await page.waitForFunction(()=>window.__fragen.length===1);const f=(await t.fragen())[0];assert.deepEqual([f.action,f.anzahl],['lesen',2]);assert.match(f.bild,/^data:image\/jpeg;base64,/);assert.ok(f.bild.length<400000);bogen(f.bild,1);
    await page.waitForFunction(()=>window.__db.office_skizzen.some(z=>/Attika/.test(z.lesetext)));const z=(await t.db('office_skizzen')).at(-1);assert.equal(z.lesetext,'Attika prüfen mit Spengler');assert.equal(z.merkmale.stellen.length,1);assert.equal(z.merkmale.ohne.length,1);assert.ok(z.merkmale.striche>20);
    await page.waitForFunction(()=>document.querySelectorAll('.sb-karte').length===4);await page.fill('[data-suche]','attika');await page.locator('.sb-fund').waitFor();assert.equal(await page.locator('.sb-karte').count(),1);assert.equal(await page.locator('.sb-fund').innerText(),'Attika prüfen mit Spengler');assert.equal(await page.locator('.sb-fund mark').innerText(),'Attika');await t.foto('uebersicht');
    await page.fill('[data-suche]','spengler atika');assert.equal(await page.locator('.sb-karte').count(),1,'ein Buchstabe fehlt');await page.fill('[data-suche]','traufe');assert.equal(await page.locator('.sb-karte strong').innerText(),'Besprechung');await page.fill('[data-suche]','attika');
    // Antippen öffnet die Skizze dort, wo es steht: kurz umrandet, ganz zu sehen und groß genug zum Lesen
    await page.click('.sb-karte [data-oeffne]');await t.da();await page.locator('.sz-fund').waitFor();await page.waitForTimeout(450);const r=await page.evaluate(()=>{const e=document.querySelector('.sz-fund').getBoundingClientRect(),s=window.__sz.tafel,K=window.TBA_SKIZZE_KERN,l=[...s.dok.dinge.values()].sort((a,b)=>a._l-b._l).slice(0,20).map(x=>K.ausmass(x)),k=l.reduce((a,b)=>K.vereint(a,b)),a=s.schirm([k[0],k[1]]),b=s.schirm([k[2],k[3]]);return {drin:e.left<=a[0]&&e.top<=a[1]&&e.right>=b[0],e:[e.left,e.top,e.right,e.bottom],w:innerWidth,h:document.querySelector('.sz-dock').getBoundingClientRect().top,zoom:s.sicht.z}});
    assert.ok(r.drin,JSON.stringify(r));assert.ok(r.e[0]>=0&&r.e[1]>=50&&r.e[2]<=r.w&&r.e[3]<=r.h,JSON.stringify(r));assert.ok(r.e[2]-r.e[0]>200);await t.foto('stelle');await page.locator('.sz-fund').waitFor({state:'detached',timeout:9000});
    // Beim Öffnen ist alles schon gelesen: keine zweite Frage
    await page.waitForTimeout(4600);assert.equal((await t.fragen()).length,1);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('In der Skizze suchen: Getipptes und Geschriebenes, hinspringen; gelesen wird nur das Neue, und wer will, schaltet es aus',async()=>{
  const t=await seite({antworten:[['Treppe zwei Läufe'],['Küche nach Westen']]}),{page}=t;
  try{
    await t.auf(1);await t.schreib('Treppe',300,220);await page.keyboard.press('Control+f');const b=page.locator('.sz-suche');await b.waitFor();await page.waitForFunction(()=>/Treppe zwei Läufe/.test(document.querySelector('[data-fundliste]')?.textContent||''));bogen((await t.fragen())[0].bild,2);await page.keyboard.press('Escape');
    // Die Notiz wandert, eine zweite kommt dazu: Gefragt wird nur nach der neuen.
    await page.evaluate(()=>{const s=window.__sz.tafel;s.tu([...s.dok.dinge.values()].map(x=>['~',x.i,window.TBA_SKIZZE_KERN.versetzt(x,[1,0,0,1,30,20])]))});await t.schreib('Küche',820,560);
    await page.click('.sz-oben [data-mehr]');await page.click('[data-suchen]');await page.waitForFunction(()=>/Küche nach Westen/.test(document.querySelector('[data-fundliste]')?.textContent||''));let f=await t.fragen();assert.equal(f.length,2);assert.equal(f[1].anzahl,1);assert.equal(await page.locator('[data-fundliste] .sz-zeile').count(),2);await t.foto('suchen');
    await page.fill('.sz-suche [data-q]','kueche');assert.deepEqual((await page.locator('[data-fundliste] .sz-zeile').allInnerTexts()).map(x=>x.trim()),['Küche nach Westen']);const vor=await page.evaluate(()=>({...window.__sz.tafel.sicht}));await page.keyboard.press('Enter');await page.locator('.sz-fund').waitFor();const nach=await page.evaluate(()=>({...window.__sz.tafel.sicht}));assert.notDeepEqual(nach,vor);await t.foto('gefunden');
    await page.fill('.sz-suche [data-q]','xyz');assert.match(await page.locator('[data-fundliste]').innerText(),/Nichts gefunden/);
    // Ausschalten: Es wird nicht mehr gelesen, auch beim Schließen nicht; die Wahl gilt für die Person.
    await page.locator('.sz-suche [data-schrift]').uncheck();await page.keyboard.press('Escape');await page.waitForFunction(()=>window.__db.office_einstellungen[0]?.wert.schrift===false,null,{timeout:8000});await t.schreib('Wand',300,560);await t.zu();await page.waitForTimeout(500);assert.equal((await t.fragen()).length,2);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Ohne Guthaben oder Netz bleibt alles wie sonst: Die Skizze ist gesichert, und beim nächsten Öffnen wird nachgeholt',async()=>{
  const t=await seite({antworten:[]}),{page}=t;
  try{
    await t.neu();await t.schreib('Attika',330,220);await t.zu();await page.waitForFunction(()=>window.__fragen.length===1);const z=(await t.db('office_skizzen')).at(-1);assert.equal(z.lesetext,'');assert.ok(z.vorschau);await page.evaluate(()=>window.__antworten.push(['Attika']));
    await page.click('[data-oeffne="'+z.id+'"]');await t.da();await page.waitForFunction(()=>window.__db.office_skizzen.some(z=>z.lesetext==='Attika'),null,{timeout:12000});assert.equal((await t.fragen()).length,2);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Die Stifte einer Person auf jedem Gerät: Was hier eingestellt ist, liegt dort bereit; ein eigener Satz geht nicht verloren',async()=>{
  const a=await seite();let satz;
  try{
    await a.auf(1);assert.equal((await a.db('office_einstellungen')).length,0,'wer nichts eingestellt hat, schreibt nichts');const vorher=await a.stifte();await a.page.click('.sz-stifte [data-stift=fein]');await a.page.click('.sz-stifte [data-stift=fein]');await a.page.click('.sz-blase [data-satz=dazu]');await a.page.click('.sz-farben [data-farbe=rot]');await a.page.waitForFunction(()=>window.__db.office_einstellungen.length===1,null,{timeout:8000});await a.page.waitForTimeout(300);await a.zu();
    await a.page.waitForFunction(()=>window.__db.office_einstellungen[0].wert.reihe.length===6);satz=(await a.db('office_einstellungen'))[0];assert.deepEqual([satz.user_id,satz.schluessel],[ICH,'skizzen_stifte']);assert.equal(vorher.length,5);assert.ok(!('werkzeug' in satz.wert));assert.deepEqual(a.fehler,[]);
  }finally{await a.ctx.close()}
  // Ein zweites Gerät, auf dem noch nie gezeichnet wurde
  const b=await seite({db:{office_einstellungen:[satz]}});
  try{await b.auf(1);const l=await b.stifte();assert.equal(l.length,6);assert.ok(l.some(x=>/Fineliner.*Rot/.test(x)),l.join(' | '));await b.foto('stifte');assert.equal(await b.page.locator('[data-meldung]').isVisible(),false);await b.zu();assert.deepEqual((await b.db('office_einstellungen'))[0].wert,satz.wert,'nur gelesen, nichts geschrieben');assert.deepEqual(b.fehler,[])}finally{await b.ctx.close()}
  // Ein drittes mit einem eigenen Satz von früher: Es bekommt den gemeinsamen, und ein Tippen holt den eigenen zurück; der gilt dann überall.
  const eigen={werkzeug:'blei',reihe:['blei','pinsel'],stifte:{blei:{w:'blei',c:'graphit',g:1},pinsel:{w:'pinsel',c:'blau',g:4}}},c=await seite({db:{office_einstellungen:[satz]},merken:{stifte:eigen}});
  try{
    await c.auf(1);assert.equal((await c.stifte()).length,6);await c.page.waitForFunction(()=>/Stifte von Ihrem anderen Gerät/.test(document.querySelector('[data-meldung]').textContent));await c.page.click('[data-meldung] button');const l=await c.stifte();assert.equal(l.length,2);assert.match(l.join(),/Bleistift.*Pinsel/);await c.page.waitForFunction(()=>window.__db.office_einstellungen[0].wert.reihe.length===2,null,{timeout:8000});
    await c.zu();await c.auf(1);assert.equal((await c.stifte()).length,2);assert.equal(await c.page.locator('[data-meldung]').isVisible(),false,'beim zweiten Mal keine Meldung');assert.deepEqual(c.fehler,[]);
  }finally{await c.ctx.close()}
  // Langsames Netz: Die Skizze wartet nicht. Wer inzwischen einen Stift verstellt, behält ihn, der Rest kommt nach.
  const d=await seite({db:{office_einstellungen:[satz]},traege:{office_einstellungen:2600}});
  try{
    const t0=Date.now();await d.auf(1);assert.ok(Date.now()-t0<2500,'offen, bevor die Stifte da sind');assert.equal((await d.stifte()).length,5);await d.page.click('.sz-stifte [data-stift=blei]');await d.page.keyboard.press('.');const dick=(await d.stifte())[2];await d.page.waitForFunction(()=>document.querySelectorAll('.sz-stifte [data-stift]').length===6);assert.ok((await d.stifte()).includes(dick),dick);await d.page.waitForFunction(()=>window.__db.office_einstellungen[0].wert.stifte.blei.g>.5&&window.__db.office_einstellungen[0].wert.reihe.length===6,null,{timeout:12000});assert.deepEqual(d.fehler,[]);
  }finally{await d.ctx.close()}
});
