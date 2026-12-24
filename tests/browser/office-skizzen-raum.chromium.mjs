// Chromium: Baukörper im Skizzenbuch (23.12.2026). Auf dem Lageplan einer erfundenen Studie zeichnen, verschieben, an Wänden ziehen, drehen; das Modell
// daneben folgt und zieht die Zeichnung mit; Baurecht, Kostenrahmen, Varianten auf Transparentpapier, Übergabe an die Studie; ohne Studie nur Meter.
// Supabase im Speicher nachgebaut, three.js aus node_modules, WebGL mit SwiftShader. Kein Netz, keine Produktion. FOTOS=<Ordner> für Bilder.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import * as D from '../fixtures/ort-dienste.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),require=createRequire(import.meta.url),K=require('../../machbarkeit-kern.js');
const paket=n=>{for(const o of [root,process.env.NODE_PATH||'',path.dirname(path.dirname(require.resolve('playwright/package.json')))]){const p=path.join(o,o.endsWith('node_modules')?'':'node_modules',n);if(o&&fs.existsSync(p))return p}return path.dirname(require.resolve(n+'/package.json'))};
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const file=path.join(root,p);if(!file.startsWith(root)){res.writeHead(403);res.end();return}fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)})}).listen(0);
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});test.after(async()=>{await browser.close();server.close()});
const FOTOS=process.env.FOTOS,ICH='11111111-1111-4111-8111-111111111111',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',S='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const F=(id,art,p,o={})=>({id,art,name:'',von:'gezeichnet',p,...o}),kasten=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]],Z=(id,art,wert,zahl,gilt='alle')=>({id,art,wert,zahl,gilt,stand:'bestaetigt',von:'ki',quelle:{name:'Bebauungsplan.pdf',seite:2,ziffer:'1.2',zitat:wert}});
const FLAECHEN=[F('s','strasse',kasten(-6,34,66,42),{name:'Bergstraße'}),F('g1','grundstueck',kasten(0,0,30,34),{name:'101'}),F('g2','grundstueck',kasten(30,0,60,34),{name:'102'}),F('b1','baufenster',kasten(5,9,24,29),{name:'BF 1'}),F('b2','baufenster',kasten(36,9,55,29),{name:'BF 2'}),F('n','nachbar',kasten(70,12,82,24),{h:'514,00'}),F('h1','hoehe',[[0,34]],{z:'508,00'}),F('h2','hoehe',[[60,34]],{z:'508,00'}),F('h3','hoehe',[[30,0]],{z:'505,50'})];
const stand=(o={})=>K.normal({...K.LEER(),grundlage:{land:'BY',nord:0,breite:48.1,blick:180,gelaende:0},flaechen:FLAECHEN,festsetzungen:[Z('r2','grz','0,4',.4),Z('r3','gfz','1,2',1.2),Z('r4','th','514,50 m ü. NN',514.5,'b1'),Z('r5','gh','518,00 m ü. NN',518,'b1'),Z('r8','dachform','Satteldach',null),Z('r9','neigung','30 bis 45°',null)],...o});
const studie=(state=stand())=>({id:S,project_id:P,titel:'Machbarkeit Haus am Hang',archiviert:false,server_revision:1,updated_at:'2026-12-22T09:00:00Z',state});
const grund={office_members:[{user_id:ICH,display_name:'Anna Beispiel',role:'member',is_active:true}],office_projects:[{id:P,number:'2701',name:'Haus am Hang',status:'aktiv',projektleiter_id:null}],office_project_members:[{project_id:P,user_id:ICH}],minds_work_folders:[],minds_work_files:[],office_ausgaben:[],office_pages_plaene:[],office_pages_plan_indizes:[],office_skizzen:[],office_skizze_schritte:[],office_machbarkeiten:[studie()],office_kosten_instances:D.kosten};
async function seite({db={},adresse='&lageplan='+S,viewport={width:1180,height:820},merken={gezeigt:true,stift:true}}={}){
  const ctx=await browser.newContext({viewport,deviceScaleFactor:1,hasTouch:true,isMobile:true,timezoneId:'Europe/Berlin',locale:'de-DE',acceptDownloads:true}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  await page.route(/cdn\.jsdelivr\.net/,r=>{const u=new URL(r.request().url()).pathname,js=b=>r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:b});if(u.includes('@supabase'))return js(fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8'));if(u.includes('/pdf-lib@'))return js(fs.readFileSync(path.join(paket('pdf-lib'),'dist/pdf-lib.min.js')));const m=/\/npm\/three@[\d.]+\/(.*)$/.exec(u);return m?js(fs.readFileSync(path.join(paket('three'),m[1]))):r.abort()});
  await page.route(/supabase\.co/,r=>r.abort());
  await page.addInitScript(({db,merken})=>{window.__db0=db;for(const [k,v] of Object.entries(merken))if(localStorage.getItem('tba-skizze-'+k)===null)localStorage.setItem('tba-skizze-'+k,JSON.stringify(v));
    // Der offene Tisch und das Modell, um im Test Meter und Bildpunkte umzurechnen
    let T,M;Object.defineProperty(window,'TBA_SKIZZE_TISCH',{configurable:true,get:()=>T,set:v=>{T={...v,oeffne:async o=>window.__sz=await v.oeffne(o)}}});Object.defineProperty(window,'TBA_MB_3D',{configurable:true,get:()=>M,set:v=>{M={...v,einrichten:async(...a)=>window.__modell=await v.einrichten(...a)}}});
    const dinge=()=>[...window.__sz.tafel.dok.dinge.values()];window.haeuser=()=>dinge().filter(x=>x.a==='e').map(({_z,_l,...x})=>x);
    // p in Metern des Lageplans (oder in mm auf dem Blatt, wenn blatt) → Bildpunkte
    window.punkt=(p,blatt=false)=>{const R=window.TBA_SKIZZE_RAUM,t=window.__sz.tafel,q=blatt?p:R.zuPapier(R.grund(t.dok),p),r=document.querySelector('.sz-nass').getBoundingClientRect(),v=t.sicht;return [q[0]*v.z+v.x+r.left,q[1]*v.z+v.y+r.top]};
    window.zug=async(ecken,{blatt=false,nr=5,wackel=.8}={})=>{const l=ecken.map(p=>window.punkt(p,blatt)),o=[];l.forEach((a,i)=>{const b=l[i+1];if(!b)return o.push(a);const n=Math.max(2,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/9));for(let k=0;k<n;k++)o.push([a[0]+(b[0]-a[0])*k/n+Math.sin(k*1.7)*wackel,a[1]+(b[1]-a[1])*k/n+Math.cos(k*1.3)*wackel])});
      const c=document.querySelector('.sz-nass'),ev=(t,p)=>c.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:nr,pointerType:'pen',clientX:p[0],clientY:p[1],pressure:t==='pointerup'?0:.5,buttons:t==='pointerup'?0:1,button:t==='pointermove'?-1:0})),bild=()=>new Promise(r=>requestAnimationFrame(r));ev('pointerdown',o[0]);for(let i=1;i<o.length;i++){ev('pointermove',o[i]);if(i%8===0)await bild()}ev('pointerup',o.at(-1));await bild();await bild()};
  },{db:{...grund,...db},merken});
  await page.goto(`http://localhost:${server.address().port}/skizzenbuch.html?projekt=${P}${adresse}`);
  const t={ctx,page,fehler,foto:n=>FOTOS?page.screenshot({path:path.join(FOTOS,'raum-'+n+'.png')}):null,haeuser:()=>page.evaluate(()=>haeuser()),zug:(l,o)=>page.evaluate(([l,o])=>zug(l,o),[l,o]),werte:()=>page.locator('.sz-raum-text').innerText(),
    lage:()=>page.waitForFunction(()=>window.__sz?.tafel&&window.TBA_SKIZZE_RAUM.grund(window.__sz.tafel.dok)?.art==='lage'&&document.querySelector('.sz-tisch.da')),modell:()=>page.waitForFunction(()=>window.__modell?.zustand().eigene>0,null,{timeout:30000}),
    // Was gesichert ist: gelesen, sobald der letzte Schritt angekommen ist und beide Stände gleich sind.
    dinge:async()=>{await page.waitForFunction(()=>{const d=window.TBA_SKIZZE_KERN.ausSchritten([...window.__db.office_skizze_schritte].sort((a,b)=>a.nr-b.nr)),rein=q=>JSON.stringify([...q.dinge.values()].map(x=>Object.entries(x).filter(([k])=>k[0]!=='_'&&k!=='nr').sort((a,b)=>a[0]<b[0]?-1:1)).sort((a,b)=>JSON.stringify(a)<JSON.stringify(b)?-1:1));return rein(d)===rein(window.__sz.tafel.dok)},null,{timeout:8000});return page.evaluate(()=>{const d=window.TBA_SKIZZE_KERN.ausSchritten([...window.__db.office_skizze_schritte].sort((a,b)=>a.nr-b.nr));return [...d.dinge.values()].map(({_z,_l,...x})=>x)})},
    // Ein Haus in Metern: Mitte, Länge, Breite, Winkel
    meter:()=>page.evaluate(()=>{const R=window.TBA_SKIZZE_RAUM,g=R.grund(window.__sz.tafel.dok);return haeuser().map(h=>({...R.mass(g,h),g:h.g,dach:h.dach,t:h.t}))})};
  return t;
}
const nah=(a,b,d=.03,was='')=>assert.ok(Math.abs(a-b)<=d,was+' '+a+' statt '+b);

test('Vom Lageplan zum Haus: Umriss zeichnen, und es steht gerade, zulässig und im Raum; Zahlen, Regeln und Kostenrahmen daneben',async()=>{
  const t=await seite(),{page}=t;
  try{
    await t.lage();assert.equal(await page.locator('.sz-titel').innerText(),'Baukörper auf dem Lageplan');assert.equal(await page.locator('.sz-dock [data-stift=bau]').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('[data-raum]').isVisible(),true);assert.equal(await page.locator('[data-masszahl]').innerText(),'1:200');await t.foto('lageplan');
    await t.zug([[5.3,9.4],[19.8,9.2],[20.2,21.8],[5.1,22.1],[5.2,9]]);const [h]=await t.meter();nah(h.x-h.l/2,5,.02,'links an der Baugrenze');nah(h.y-h.b/2,9,.02,'unten an der Baugrenze');nah(h.l*2%1,0);assert.deepEqual([h.g,h.dach,h.t],[2,'sattel','A']);
    await page.locator('.sz-raum').waitFor();await t.modell();assert.match(await t.werte(),/BGF\s+\d{3} m²[\s\S]*GRZ\s+0,\d\d\s*von 0,40[\s\S]*Kostenrahmen, brutto\s+\d,\d\d bis \d,\d\d Mio\. €[\s\S]*Hält ein, was der Bebauungsplan hier verlangt\.[\s\S]*nicht als Kostenberechnung/);await t.foto('haus');
    // Ein Geschoss mehr: Was dagegen steht, steht im Klartext da, und das Modell färbt sich.
    await page.click('[data-bau=mehr]');await page.waitForFunction(()=>/Traufe 51\d,\d\d von höchstens 514,50/.test(document.querySelector('.sz-raum-regeln.schlecht')?.innerText||''));assert.equal(await page.locator('.sz-bau output').innerText(),'III+D');await page.click('[data-bau=genau]');await page.click('[data-hoch]');assert.equal((await t.haeuser())[0].g,2);
    // Gesichert ist ein Ding, kein Bild; wieder geöffnet, steht alles da.
    await page.waitForFunction(()=>window.__db.office_skizze_schritte.flatMap(z=>z.was).some(o=>o[0]==='~'&&o[2].g===2));const x=(await t.dinge()).find(q=>q.a==='e');assert.deepEqual([x.e,x.t,x.dach],['haus','A','sattel']);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Zwei Seiten, eine Diagonale, ein Winkel: weniger zeichnen, dasselbe meinen; ein Baum wird kein Haus',async()=>{
  const t=await seite(),{page}=t;
  try{
    await t.lage();await t.zug([[7,11],[20,11],[20,22]]);await page.keyboard.press('Escape');await t.zug([[37,10],[49,19]]);await page.keyboard.press('Escape');let m=await t.meter();assert.equal(m.length,2);assert.deepEqual(m.map(h=>h.t),['A','B']);nah(m[0].l,13,.6);nah(m[0].b,11,.6);
    await page.keyboard.press('Delete');await t.zug([[37,21],[53,21],[53,26],[45,26],[45,28.5],[37,28.5],[37,21]]);m=await t.meter();assert.equal(m.length,4,'ein Winkel aus zwei Teilen');const gr=(await t.haeuser()).slice(-2);assert.ok(gr[0].gr&&gr[0].gr===gr[1].gr);assert.deepEqual(gr.map(h=>h.t),['C','C']);
    // Beide Teile gehen zusammen, und Löschen nimmt beide.
    await page.click('[data-bau=weg]');assert.equal((await t.haeuser()).length,2);await page.click('[data-meldung] button');assert.equal((await t.haeuser()).length,4);await page.keyboard.press('Escape');
    const c=await page.evaluate(()=>punkt([27,16]));await page.evaluate(([x,y])=>{const R=window.TBA_SKIZZE_RAUM;return zug(Array.from({length:24},(_,i)=>R.zuPlan(R.grund(window.__sz.tafel.dok),window.__sz.tafel.welt(x+26*Math.cos(i/23*6.4)-document.querySelector('.sz-nass').getBoundingClientRect().left,y+26*Math.sin(i/23*6.4)-document.querySelector('.sz-nass').getBoundingClientRect().top))))},c);
    assert.equal((await t.haeuser()).length,4);assert.match(await page.locator('[data-meldung]').innerText(),/noch kein Haus/);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Verschieben, Wände ziehen, drehen, Maße eintippen; jeder Griff ist ein Schritt zurück',async()=>{
  const t=await seite(),{page}=t;
  try{
    await t.lage();await t.zug([[8,12],[20,12],[20,22],[8,22],[8,12]]);await t.modell();const [a]=await t.meter();
    await t.zug([[12,14],[10.6,12.6]],{wackel:0});const [b]=await t.meter();nah(b.x-b.l/2,5+a.x-a.l/2-8+1.6,2);assert.equal(b.l,a.l);await page.click('[data-undo]');const [c]=await t.meter();nah(c.x,a.x);nah(c.y,a.y);
    // Die Ostwand nach außen: Westen bleibt stehen
    const ost=await page.evaluate(()=>{const h=haeuser()[0];return [h.x+h.w,h.y+h.v/2]});await t.zug([ost,[ost[0]+10,ost[1]]],{blatt:true,wackel:0});const [d]=await t.meter();nah(d.l,a.l+2,.3);nah(d.x-d.l/2,a.x-a.l/2,.02);
    await page.click('[data-bau=genau]');await page.fill('[data-f=b]','11,40');await page.press('[data-f=b]','Tab');nah((await t.meter())[0].b,11.4);await page.fill('[data-f=l]','500');await page.press('[data-f=l]','Tab');assert.match(await page.locator('[data-meldung]').innerText(),/zwischen 2 und 300 Metern/);await page.keyboard.press('Escape');
    const dreh=await page.evaluate(()=>{const h=haeuser()[0],z=window.__sz.tafel.sicht.z;return [[h.x+h.w+20/z,h.y-20/z],[h.x+h.w+20/z+18,h.y+22]]});await t.zug(dreh,{blatt:true,wackel:0});assert.ok(Math.abs((await t.haeuser())[0].d)>.1);await t.foto('gedreht');
    await page.click('[data-undo]');nah((await t.haeuser())[0].d,0);
    // Mit dem Lasso ist es ein Ding wie jedes andere.
    await page.click('.sz-dock [data-stift=lasso]');await t.zug([[a.x,a.y]]);await page.locator('.sz-auswahl').waitFor();await page.click('[data-kopieren]');assert.equal((await t.haeuser()).length,2);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

// Das Modell zeigt eine neue Ansicht erst mit dem nächsten Bild; vorher stimmen die Stellen am Bildschirm nicht.
const bilder=(page,n=4)=>page.evaluate(n=>new Promise(ok=>{const weiter=()=>n-->0?requestAnimationFrame(weiter):ok();weiter()}),n);
test('Im Modell ziehen verschiebt die Zeichnung; die Skizze liegt auf dem Boden, und jedes Transparentpapier ist eine Variante',async()=>{
  const t=await seite(),{page}=t;
  try{
    await t.lage();await t.zug([[8,12],[20,12],[20,22],[8,22],[8,12]]);await t.modell();await bilder(page);const [a]=await t.meter();
    // Der Griff an der Südwand im Modell, dann das Haus selbst
    const griff=await page.evaluate(()=>{const g=window.__modell.zustand().griffe.find(q=>q.teil==='wand'&&q.i===0),r=document.querySelector('.mb-3d').getBoundingClientRect();return [g.bild[0]+r.left,g.bild[1]+r.top]});await page.mouse.move(...griff);await page.mouse.down();await page.mouse.move(griff[0]-6,griff[1]+16,{steps:4});await page.mouse.move(griff[0]-12,griff[1]+34,{steps:4});await page.mouse.up();
    const [b]=await t.meter();assert.ok(b.b>a.b+.4||b.l>a.l+.4,'das Haus ist gewachsen: '+[a.l,a.b,b.l,b.b]);nah(b.y+b.b/2,a.y+a.b/2,.02,'die Nordwand bleibt');await page.click('[data-undo]');nah((await t.meter())[0].b,a.b);
    // Ein Baum auf dem Blatt kommt auf den Boden des Modells: Die Karte wird neu gemalt.
    await page.keyboard.press('Escape');await page.keyboard.press('1');await page.evaluate(()=>{const alt=window.__modell.karte;window.__karten=0;window.__modell.karte=d=>{window.__karten++;window.__boden=d.ueber?.bild.width;return alt(d)}});await t.zug([[26,14],[27,16],[28,14],[26,13]]);await page.waitForFunction(()=>window.__karten>0&&window.__boden>500);
    // Zweites Blatt, zweite Variante
    await page.keyboard.press('n');await page.click('.sz-dock [data-stift=bau]');await t.zug([[6,10],[18,27]]);await page.waitForFunction(()=>document.querySelectorAll('.sz-raum-varianten tbody tr').length===2);const zeilen=await page.locator('.sz-raum-varianten tbody tr').allInnerTexts();assert.match(zeilen[0],/^Blatt 1\s+\d+ m²\s+ca\. \d,\d Mio\. €\s+passt$/);assert.match(zeilen[1],/^Transparentpapier 1\s+\d+ m²/);await t.foto('varianten');
    await page.click('.sz-raum-varianten [data-blatt=b0]');await page.waitForFunction(()=>window.__sz.tafel.blatt==='b0');assert.equal(await page.evaluate(()=>window.__sz.tafel.dok.blaetter[1].da),0,'die andere Variante ist ausgeblendet');nah((await t.meter()).length,2);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('In die Studie übernehmen: als Variante, die sich dort weiterrechnen lässt; zweimal übernommen bleibt es eine',async()=>{
  const t=await seite(),{page}=t,studieJetzt=()=>page.evaluate(()=>window.__db.office_machbarkeiten[0]);
  try{
    await t.lage();await t.zug([[8,12],[20,12],[20,22],[8,22],[8,12]]);await t.modell();await page.click('[data-uebernehmen]');await page.waitForFunction(()=>/bei den Varianten der Studie/.test(document.querySelector('[data-meldung]')?.textContent||''));
    let s=await studieJetzt();assert.equal(s.server_revision>1||s.state.varianten.length===1,true);const v=s.state.varianten[0];assert.equal(v.name,'Skizze: Baukörper auf dem Lageplan');assert.equal(v.haeuser.length,1);const gut=K.normal(s.state);assert.equal(gut.varianten.length,1,'gültig für die Studie');const f=K.feldAus(gut);assert.ok(K.pruefe(gut.varianten[0].haeuser,f.feld,f.regeln).every(p=>p.gut||p.offen));
    await page.click('[data-bau=dach-flach]');await page.click('[data-uebernehmen]');await page.waitForFunction(()=>window.__db.office_machbarkeiten[0].state.varianten[0].haeuser[0].dach.form==='flach');s=await studieJetzt();assert.equal(s.state.varianten.length,1);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

// Ein keilförmiges Grundstück: Die Baugrenze im Osten läuft schräg.
const KEIL=[F('s','strasse',kasten(-6,34,66,42),{name:'Bergstraße'}),F('g1','grundstueck',[[0,0],[34,0],[26,34],[0,34]],{name:'101'}),F('b1','baufenster',[[5,5],[28.7,5],[23,29],[5,29]],{name:'BF 1'})],keil=()=>studie(stand({flaechen:KEIL,festsetzungen:[Z('r2','grz','0,4',.4),Z('r3','gfz','1,2',1.2)]}));
test('Schräg gezeichnet bleibt schräg: an der Baugrenze entlang, mit Flachdach, im Modell und als Grundriss; «Rechtwinklig» macht daraus ein Rechteck',async()=>{
  const t=await seite({db:{office_machbarkeiten:[keil()]}}),{page}=t,wand=n=>page.evaluate(n=>{const R=window.TBA_SKIZZE_RAUM,g=R.grund(window.__sz.tafel.dok),e=window.TBA_SKIZZE_KERN.eckenVon(haeuser()[0]).map(q=>R.zuPlan(g,q)),a=e[n],b=e[(n+1)%e.length];return {a,b,mitte:[(a[0]+b[0])/2,(a[1]+b[1])/2],alle:e}},n),bfWeg=q=>Math.abs((q[0]-28.7)*24-(q[1]-5)*-5.7)/Math.hypot(5.7,24);
  try{
    await t.lage();await t.zug([[12,6],[27.9,5.8],[25.2,17],[12.2,17],[12,6.2]]);let [m]=await t.meter();assert.equal(m.um?.length,4,'ein schräger Umriss');const auf=(await wand(0)).alle.filter(q=>bfWeg(q)<.02);assert.equal(auf.length,2,'die Ostwand liegt auf der Baugrenze');
    assert.match(await page.locator('[data-meldung]').innerText(),/Mit schrägen Seiten gezeichnet\.\s*Rechtwinklig/);await t.modell();await bilder(page);assert.match(await t.werte(),/BGF\s+\d{3} m²[\s\S]*Hält ein, was der Bebauungsplan hier verlangt/);assert.equal(await page.locator('.sz-bau [data-bau^=dach]').count(),0,'mit schrägen Seiten ist es ein Flachdach');await t.foto('schraeg');
    // Eine Wand ziehen: Die schräge Nachbarin läuft in ihrer Richtung weiter.
    const flaeche=()=>page.evaluate(()=>{const R=window.TBA_SKIZZE_RAUM;return R.inhaltVon(R.mass(R.grund(window.__sz.tafel.dok),haeuser()[0]))}),f0=await flaeche(),nord=await page.evaluate(()=>{const R=window.TBA_SKIZZE_RAUM,g=R.grund(window.__sz.tafel.dok),e=window.TBA_SKIZZE_KERN.eckenVon(haeuser()[0]).map(q=>R.zuPlan(g,q));let k=0;e.forEach((a,i)=>{const b=e[(i+1)%4],m=(a[1]+b[1])/2;if(m>(e[k][1]+e[(k+1)%4][1])/2)k=i});return k}),w=await wand(nord);
    await t.zug([w.mitte,[w.mitte[0],w.mitte[1]+3]],{wackel:0});const w2=await wand(nord);nah(w2.mitte[1],w.mitte[1]+3,.13);assert.equal(w2.alle.filter(q=>bfWeg(q)<.03).length,2,'noch immer auf der Baugrenze');assert.ok(await flaeche()>f0+30);
    // Im Modell geht es genauso.
    await bilder(page);const griff=await page.evaluate(n=>{const g=window.__modell.zustand().griffe.find(q=>q.teil==='wand'&&q.i===n),r=document.querySelector('.mb-3d').getBoundingClientRect();return g?[g.bild[0]+r.left,g.bild[1]+r.top]:null},nord);assert.ok(griff,'ein Griff an jeder Wand');const f1=await flaeche();await page.mouse.move(...griff);await page.mouse.down();await page.mouse.move(griff[0]+4,griff[1]-14,{steps:4});await page.mouse.move(griff[0]+8,griff[1]-30,{steps:4});await page.mouse.up();assert.notEqual(Math.round(await flaeche()),Math.round(f1));await page.click('[data-undo]');nah(await flaeche(),f1,.1);
    // Maße über alles: strecken, der Umriss geht mit
    await page.click('[data-bau=genau]');assert.match(await page.locator('.sz-genauwahl').innerText(),/m² Grundfläche[\s\S]*Länge über alles[\s\S]*Breite über alles[\s\S]*Rechtwinklig/);const [v]=await t.meter();await page.fill('[data-f=l]',String((v.l*1.5).toFixed(2)).replace('.',','));await page.press('[data-f=l]','Tab');nah(await flaeche(),f1*1.5,.4);await page.keyboard.press('Escape');await page.click('[data-undo]');
    // Die Außenwände als Grundriss, auch die schräge
    await page.click('[data-bau=waende]');await page.waitForFunction(()=>haeuser().filter(x=>x.e==='wand').length===4);const winkel=await page.evaluate(()=>haeuser().filter(x=>x.e==='wand').map(x=>Math.abs(Math.atan2(x.ax[3]-x.ax[1],x.ax[2]-x.ax[0])*180/Math.PI)%90));assert.equal(winkel.filter(x=>x>1&&x<89).length,1);await t.foto('schraeg-grundriss');assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Ein Haus um einen Hof, mit schrägem Flügel: ein Umriss, ein Körper; die Zahl der Geschosse steht im Haus, die Regel für den Hof daneben',async()=>{
  const t=await seite(),{page}=t;
  try{
    await t.lage();await t.zug([[5.5,9.5],[23.5,9.5],[18.8,27],[14.6,27],[16.8,17],[11,17],[11,27],[5.5,27],[5.5,9.8]]);const l=await t.meter();assert.equal(l.length,1);assert.equal(l[0].um?.length,8);await t.modell();await bilder(page);
    await page.waitForFunction(()=>/Im Hof überdecken sich die Abstandsflächen auf \d+/.test(document.querySelector('.sz-raum-text')?.innerText||''));await t.foto('hof');
    // Antippen im Hof trifft das Haus nicht, daneben im Flügel schon.
    const trifft=p=>page.evaluate(p=>{const R=window.TBA_SKIZZE_RAUM;return window.TBA_SKIZZE_KERN.getroffen(haeuser()[0],R.zuPapier(R.grund(window.__sz.tafel.dok),p),0)},p);assert.deepEqual([await trifft([13.5,23]),await trifft([8,23]),await trifft([12,13])],[false,true,true]);
    await page.click('[data-bau=genau]');await page.click('[data-gerade]');const [r]=await t.meter();assert.equal(r.um,undefined,'der Kasten um den Umriss');nah(r.l,l[0].l,.02);assert.equal(await page.locator('.sz-bau [data-bau^=dach]').count(),3);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Aus dem Rechteck an der Ecke gezogen, und zurück: Es rastet im rechten Winkel wieder ein und hat sein Dach von vorher; in der Studie bleibt der Umriss',async()=>{
  const t=await seite(),{page}=t,ecke=()=>page.evaluate(()=>{const R=window.TBA_SKIZZE_RAUM,g=R.grund(window.__sz.tafel.dok);return window.TBA_SKIZZE_KERN.eckenVon(haeuser()[0]).map(q=>R.zuPlan(g,q)).sort((a,b)=>b[1]*5+b[0]-a[1]*5-a[0])[0]}); // die Ecke im Nordosten
  try{
    await t.lage();await t.zug([[8,12],[20,12],[20,22],[8,22],[8,12]]);await t.modell();const [a]=await t.meter();assert.equal(a.dach,'sattel');const e=await ecke();
    await t.zug([e,[e[0]-3,e[1]]],{wackel:0});let [b]=await t.meter();assert.equal(b.um?.length,4);nah((await ecke())[0],e[0]-3,.2);nah((await ecke())[1],e[1],.02,'auf einer Höhe mit der Nachbarecke');assert.equal((await t.haeuser())[0].dach,'sattel','das Dach von vorher ist nicht vergessen');await t.foto('ecke');
    await page.click('[data-uebernehmen]');await page.waitForFunction(()=>window.__db.office_machbarkeiten[0].state.varianten?.length===1);const s=K.normal((await page.evaluate(()=>window.__db.office_machbarkeiten[0])).state),h=s.varianten[0].haeuser[0];assert.equal(h.um.length,4);assert.equal(h.dach.form,'flach');nah(K.standflaeche(h),a.l*a.b-1.5*a.b,1.5);
    await t.zug([await ecke(),[e[0]-.15,e[1]+.1]],{wackel:0});[b]=await t.meter();assert.equal(b.um,undefined,'wieder ein Rechteck');nah(b.l,a.l,.02);nah(b.b,a.b,.02);assert.equal((await t.haeuser())[0].dach,'sattel');assert.equal(await page.locator('.sz-bau [data-bau=dach-sattel]').getAttribute('aria-pressed'),'true');
    // Schräg gezeichnet und doch gerade gemeint
    await page.keyboard.press('Escape');await t.zug([[37,10],[50,10],[46,20],[37,20],[37,10.2]]);assert.equal((await t.meter()).at(-1).um?.length,4);await page.click('[data-meldung] button');const l=await t.meter();assert.equal(l.length,2);assert.equal(l[1].um,undefined);assert.equal(l[1].t,'B');assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Aus Strichen, die schon da sind: auswählen, «Als Baukörper», mit First und Geschossen, wie sie gezeichnet sind',async()=>{
  const t=await seite(),{page}=t;
  try{
    await t.lage();await page.keyboard.press('1');await t.zug([[37,11],[52,11],[52,22],[37,22],[37,11.2]]);await t.zug([[37.4,16.5],[51.6,16.5]]);for(const x of [42,43.2,44.4])await t.zug([[x,20.6],[x+.1,18.4]],{wackel:.2});assert.equal((await t.haeuser()).length,0);
    await page.keyboard.press('l');await t.zug([[34,8],[57,8],[57,26],[34,26],[34,8]]);await page.locator('[data-alsbau]').click();const [h]=await t.haeuser(),[m]=await t.meter();assert.deepEqual([h.g,h.dach,h.first],[3,'sattel','l']);nah(m.l,15,.6);nah(m.b,11,.6);assert.equal((await t.dinge()).filter(x=>x.a==='s').length,0,'die Striche sind im Haus aufgegangen');await t.foto('aus-strichen');
    await page.click('[data-undo]');assert.equal((await t.haeuser()).length,0);assert.equal(await page.evaluate(()=>[...window.__sz.tafel.dok.dinge.values()].filter(x=>x.a==='s').length),5);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Ohne Studie: Das Werkzeug geht auf jedem Blatt, in Metern und im Raum, ohne Baurecht zu behaupten',async()=>{
  const t=await seite({adresse:'',db:{office_machbarkeiten:[]}}),{page}=t;
  try{
    await page.click('[data-start=lageplan]');await page.waitForFunction(()=>/braucht es eine Studie/.test(document.querySelector('[data-meldung]')?.textContent||''));await page.click('.sz-dock [data-stift=bau]');
    await page.evaluate(()=>window.__sz.tafel.bewege(3,0,0,{ruhig:true}));await t.zug([[60,60],[130,60],[130,110],[60,110],[60,60]],{blatt:true});assert.equal(await page.locator('[data-masszahl]').innerText(),'1:200');const [m]=await t.meter();nah(m.l,14,.6);assert.equal(m.dach,'flach');
    await t.modell();const w=await t.werte();assert.match(w,/BGF\s+\d+ m²[\s\S]*Grundfläche\s+\d+ m²[\s\S]*Geschosse\s+2/);assert.doesNotMatch(w,/GRZ|Bebauungsplan|Studie/);await t.foto('frei');assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Ändert sich die Studie, fragt die Skizze; am Telefon liegt das Modell unten, und nichts steht über',async()=>{
  const t=await seite({viewport:{width:390,height:844}}),{page}=t;
  try{
    await t.lage();await t.zug([[8,12],[20,12],[20,22],[8,22],[8,12]]);await t.modell();const k=await page.evaluate(()=>{const r=q=>{const b=document.querySelector(q).getBoundingClientRect();return [b.left,b.top,b.right,b.bottom].map(Math.round)};return {raum:r('.sz-raum'),tisch:r('.sz-tisch'),dock:r('.sz-dock'),bau:r('.sz-bau'),oben:r('.sz-oben'),breit:document.documentElement.scrollWidth}});
    assert.ok(k.raum[0]===0&&k.raum[2]===390&&k.raum[1]>=k.tisch[3]-1,'unten, über die ganze Breite');for(const n of ['dock','bau','oben'])assert.ok(k[n][0]>=0&&k[n][2]<=390&&k[n][3]<=k.tisch[3],n+' '+k[n]);assert.equal(k.breit,390);await t.foto('telefon');
    // Inzwischen ist das Baufenster kleiner geworden.
    await page.evaluate(()=>{const s=window.__db.office_machbarkeiten[0];s.state.flaechen.find(f=>f.id==='b1').p=[[5,12],[24,12],[24,29],[5,29]];s.server_revision++});await page.waitForFunction(()=>window.__db.office_skizze_schritte.length>0);await page.click('[data-zurueck]');await page.locator('.sz-tisch').waitFor({state:'detached'});await page.locator('[data-oeffne]').first().click();
    await page.locator('[data-fassung]').waitFor();assert.match(await page.locator('[data-fassung]').innerText(),/Die Studie hat sich geändert\./);const vor=(await t.meter())[0];await page.click('[data-fassung] [data-f=ja]');await page.waitForFunction(()=>/auf dem Stand der Studie/.test(document.querySelector('[data-meldung]')?.textContent||''));const nach=(await t.meter())[0];nah(nach.x,vor.x);nah(nach.y,vor.y);assert.equal(await page.evaluate(()=>[...window.__sz.tafel.dok.dinge.values()].filter(x=>x.art==='lage').length),1);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Als PDF bleibt der Lageplan Linie, mit Haus, Geschossen und Schatten',async()=>{
  const t=await seite(),{page}=t;
  try{
    await t.lage();await t.zug([[8,12],[20,12],[20,22],[8,22],[8,12]]);const p=await page.evaluate(async()=>{const s=window.__sz,b=await window.TBA_SKIZZE_AUSGABE.pdf(s.tafel.dok,{lager:s.lager,titel:'Probe'}),u=new Uint8Array(b.arrayBuffer?await b.arrayBuffer():b);return {gross:u.length,kopf:String.fromCharCode(...u.slice(0,5))}});assert.equal(p.kopf,'%PDF-');assert.ok(p.gross>1500&&p.gross<400000,'gezeichnet, nicht als Bild: '+p.gross);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});
