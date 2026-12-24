// Chromium: Wände, Decken, Fenster und Türen im Skizzenbuch (23.12.2026). Erst wählen, dann zeichnen; Räume, Mengen und Modell folgen; schieben, ziehen,
// Maße eintippen; Aufbauten; vom Baukörper zum Grundriss, Geschosse auf eigenen Blättern; im Modell antippen und ziehen; Lasso, PDF, Telefon.
// Alles erfunden. Supabase im Speicher nachgebaut, three.js aus node_modules, WebGL mit SwiftShader. Kein Netz, keine Produktion. FOTOS=<Ordner> für Bilder.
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
  const t={ctx,page,fehler,foto:n=>FOTOS?page.screenshot({path:path.join(FOTOS,'grundriss-'+n+'.png')}):null,haeuser:()=>page.evaluate(()=>haeuser()),zug:(l,o)=>page.evaluate(([l,o])=>zug(l,o),[l,o]),werte:()=>page.locator('.sz-raum-text').innerText(),
    lage:()=>page.waitForFunction(()=>window.__sz?.tafel&&window.TBA_SKIZZE_RAUM.grund(window.__sz.tafel.dok)?.art==='lage'&&document.querySelector('.sz-tisch.da')),modell:()=>page.waitForFunction(()=>window.__modell&&(window.__modell.zustand().eigene>0||window.__modell.zustand().teile.length>0),null,{timeout:30000}),
    // Was gesichert ist: gelesen, sobald der letzte Schritt angekommen ist und beide Stände gleich sind.
    dinge:async()=>{await page.waitForFunction(()=>{const d=window.TBA_SKIZZE_KERN.ausSchritten([...window.__db.office_skizze_schritte].sort((a,b)=>a.nr-b.nr)),rein=q=>JSON.stringify([...q.dinge.values()].map(x=>Object.entries(x).filter(([k])=>k[0]!=='_'&&k!=='nr').sort((a,b)=>a[0]<b[0]?-1:1)).sort((a,b)=>JSON.stringify(a)<JSON.stringify(b)?-1:1));return rein(d)===rein(window.__sz.tafel.dok)},null,{timeout:8000});return page.evaluate(()=>{const d=window.TBA_SKIZZE_KERN.ausSchritten([...window.__db.office_skizze_schritte].sort((a,b)=>a.nr-b.nr));return [...d.dinge.values()].map(({_z,_l,...x})=>x)})},
    leer:async(massstab=100)=>{await page.click('[data-start=blatt]');await page.waitForFunction(()=>window.__sz?.tafel&&document.querySelector('.sz-tisch.da'));await page.keyboard.press('b');await page.evaluate(m=>{const s=window.__sz.tafel;s.tu([['s',{massstab:m}]]);s.bewege(3.4,90,560,{ruhig:true})},massstab);t.ursprung=await page.evaluate(()=>window.TBA_SKIZZE_RAUM.zuPlan(window.TBA_SKIZZE_RAUM.grund(window.__sz.tafel.dok),[0,0]))},
    // Zeichnen in Metern, gezählt ab der Ecke unten links des leeren Blatts
    z:(l,o)=>t.zug(l.map(([x,y])=>[x+t.ursprung[0],y+t.ursprung[1]]),{wackel:.6,...o}),tipp:([x,y])=>t.zug([[x+t.ursprung[0],y+t.ursprung[1]],[x+t.ursprung[0]+.004,y+t.ursprung[1]]],{wackel:0}),
    modus:m=>page.click('.sz-bauwahl [data-modus='+m+']'),bau:()=>page.evaluate(()=>{const R=window.TBA_SKIZZE_RAUM,t=window.__sz.tafel,x=R.grund(t.dok),w=R.waende(t.dok,x,t.blatt),G=window.TBA_SKIZZE_GRUNDRISS,r=G.raeume(w);return {waende:w,oeffnungen:R.oeffnungen(t.dok,x,t.blatt,w),decken:R.decken(t.dok,x,t.blatt),raeume:r.raeume.map(q=>+q.flaeche.toFixed(2)),bgf:r.aussen.map(q=>+q.flaeche.toFixed(2)),blatt:t.blatt}}),
    // Ein Haus in Metern: Mitte, Länge, Breite, Winkel
    meter:()=>page.evaluate(()=>{const R=window.TBA_SKIZZE_RAUM,g=R.grund(window.__sz.tafel.dok);return haeuser().map(h=>({...R.mass(g,h),g:h.g,dach:h.dach,t:h.t}))})};
  return t;
}
const nah=(a,b,d=.03,was='')=>assert.ok(Math.abs(a-b)<=d,was+' '+a+' statt '+b),lang=w=>Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]);
// Ein Haus 10 × 8 m mit zwei Innenwänden, zwei Fenstern und einer Tür
async function haus(t){
  const {page}=t;await t.leer();await t.modus('wand');await t.z([[0,0],[10,0],[10,8],[0,8],[0,.15]]);await page.click('[data-opt=innenwand]');await t.z([[4,.3],[4,7.7]]);await t.z([[4.1,4],[9.8,4]]);await t.modus('fenster');await t.tipp([2,0]);await t.tipp([7,8]);await t.modus('tuer');await t.tipp([4,2]);await page.keyboard.press('Escape');
}

test('Erst wählen, dann zeichnen: Außenwände in einem Zug, Innenwände von Wand zu Wand, Fenster und Tür mit einem Tippen',async()=>{
  const t=await seite({adresse:'',db:{office_machbarkeiten:[]}}),{page}=t;
  try{
    await t.leer();const namen=await page.locator('.sz-bauwahl [data-modus]').allInnerTexts();assert.equal(namen.length,8);await t.modus('wand');assert.match(await page.locator('.sz-womit').innerText(),/Außenwand\s+46 cm\s+Innenwand\s+14,5 cm\s+EG/);
    await t.z([[0,0],[10,0],[10,8],[0,8],[0,.15]]);let b=await t.bau();assert.equal(b.waende.length,4);nah(b.waende.reduce((a,w)=>a+lang(w),0),36,.8);for(const w of b.waende)assert.ok(Math.abs(w.a[0]-w.b[0])<.005||Math.abs(w.a[1]-w.b[1])<.005,'im Lot');assert.equal(b.raeume.length,1);assert.ok(b.waende.every(w=>w.typ==='aw-ziegel'&&Math.abs(w.s-.46)<.002));
    await page.click('[data-opt=innenwand]');assert.equal(await page.locator('[data-opt=innenwand]').getAttribute('aria-pressed'),'true');await t.z([[4,.3],[4,7.7]]);await t.z([[4.1,4],[9.8,4]]);b=await t.bau();assert.equal(b.raeume.length,3,'drei Räume');assert.deepEqual(b.waende.slice(4).map(w=>w.typ),['iw-115','iw-115']);
    // Ohne Wand kein Fenster; auf der Wand sitzt es, wo getippt wurde.
    await t.modus('fenster');await t.tipp([7,2]);assert.match(await page.locator('[data-meldung]').innerText(),/auf die Wand/);await t.tipp([2,0]);await t.z([[6,8],[8,8]],{wackel:.1});b=await t.bau();assert.equal(b.oeffnungen.length,2);nah(b.oeffnungen[0].w,1.26);nah(b.oeffnungen[1].w,2,.11,'gezogen: so breit wie der Zug');
    await t.modus('tuer');await t.tipp([4,2]);b=await t.bau();assert.equal(b.oeffnungen[2].art,'tuer');assert.equal(b.oeffnungen[2].an,b.waende[4].i);await page.locator('.sz-bau [data-bau=spiegeln]').click();await page.locator('.sz-bau [data-bau=wenden]').click();const vor=b.oeffnungen[2];b=await t.bau();assert.notEqual(b.oeffnungen[2].sp,vor.sp);assert.notEqual(b.oeffnungen[2].au,vor.au);
    // Räume heißen, wie man sie nennt; die Fläche steht von selbst dabei.
    await page.keyboard.press('Escape');await t.modus('wand');await t.tipp([2,5]);await page.locator('.sz-raumname').waitFor();assert.match(await page.locator('.sz-raumname').innerText(),/m²/);await page.click('.sz-raumname [data-n=Wohnen]');await t.tipp([7,6]);await page.fill('.sz-raumname [data-name]','Atelier');await page.press('.sz-raumname [data-name]','Enter');
    await t.modell();const w=await t.werte();assert.match(w,/^EG/);assert.match(w,/BGF\s+\d+,\d m²[\s\S]*Raumfläche[\s\S]*Räume\s+3/);assert.match(w,/Außenwand\s+Ziegel, einschalig · 46 cm\s+\d+,\d m²/);assert.match(w,/2 Fenster\s+[\d,]+ m²\s+1 Tür/);await page.waitForFunction(()=>[...document.querySelectorAll('.mb-schild.raum')].map(x=>x.textContent).sort().join()==='Atelier,Wohnen');await t.foto('gezeichnet');
    const g=await t.dinge();assert.deepEqual(['wand','oeffnung','raum'].map(k=>g.filter(x=>x.e===k).length),[6,3,2],'alles gesichert');assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Verbunden bleibt verbunden: eine Wand schieben, eine Ecke ziehen, Fenster rücken; jeder Griff ist ein Schritt zurück',async()=>{
  const t=await seite({adresse:'',db:{office_machbarkeiten:[]}}),{page}=t,schritte=()=>page.evaluate(()=>window.__sz.tafel.dok.dinge.size);
  try{
    await haus(t);await t.modus('wand');let vor=await t.bau();const mitte=vor.waende[4];await t.tipp([4,6]);assert.match(await page.locator('.sz-bau').innerText(),/Mauerwerk 11,5\s+14,5 cm/);
    await t.z([[4,6],[5,6]],{wackel:.1});let b=await t.bau();nah(b.waende[4].a[0]-mitte.a[0],1,.13,'die Wand ist gerückt');nah(lang(b.waende[5])-lang(vor.waende[5]),-1,.13,'die Querwand wird kürzer');assert.equal(b.raeume.length,3);nah(b.oeffnungen[2].m,vor.oeffnungen[2].m,.03,'die Tür bleibt, wo sie war');await page.click('[data-undo]');b=await t.bau();nah(b.waende[4].a[0],mitte.a[0]);nah(lang(b.waende[5]),lang(vor.waende[5]));
    // Außenwand schieben: Das Haus wächst, das Fenster in der Nachbarwand bleibt an seiner Stelle.
    await page.keyboard.press('Escape');await t.tipp([10,2]);await t.z([[10,2],[12,2]],{wackel:.1});b=await t.bau();nah(b.bgf[0]-vor.bgf[0],2*8.46,1.2);const ort=(q,i)=>{const o=q.oeffnungen[i],w=q.waende.find(x=>x.i===o.an),l=lang(w);return [w.a[0]+(w.b[0]-w.a[0])*o.m/l,w.a[1]+(w.b[1]-w.a[1])*o.m/l]};for(const i of [0,1]){nah(ort(b,i)[0],ort(vor,i)[0],.03,'Fenster '+i);nah(ort(b,i)[1],ort(vor,i)[1],.03)}await page.click('[data-undo]');
    // Länge eintippen
    await page.keyboard.press('Escape');await t.tipp([8.5,4]);await page.click('.sz-bau [data-bau=laenge]');await page.fill('.sz-blase [data-f=l]','4,50');await page.press('.sz-blase [data-f=l]','Enter');b=await t.bau();nah(lang(b.waende[5]),4.5,.01);await page.click('[data-undo]');
    // Fenster entlang der Wand schieben, breiter ziehen, Maße wählen
    await page.keyboard.press('Escape');await t.modus('fenster');const o=ort(vor,0),x=o[0]-t.ursprung[0],y=o[1]-t.ursprung[1];await t.tipp([x,y]);await t.z([[x,y],[x-.6,y]],{wackel:.1});b=await t.bau();nah(ort(b,0)[0],o[0]-.6,.08);await t.z([[x-.6-.63,y],[x-.6-1,y]],{wackel:.1});b=await t.bau();assert.ok(b.oeffnungen[0].w>1.4,'breiter: '+b.oeffnungen[0].w);
    await page.click('.sz-bau [data-bau=masse]');await page.locator('.sz-ansichten button',{hasText:'Bodentief'}).click();b=await t.bau();assert.deepEqual([b.oeffnungen[0].bh,b.oeffnungen[0].hh],[0,2.26]);await page.keyboard.press('Escape');for(let i=0;i<3;i++)await page.click('[data-undo]');b=await t.bau();nah(ort(b,0)[0],o[0],.01);nah(b.oeffnungen[0].w,1.26,.005);
    // Wand gelöscht, Tür mit ihr; ein Schritt holt beide zurück.
    const n=await schritte();await page.keyboard.press('Escape');await t.modus('wand');await t.tipp([4,6]);await page.click('.sz-bau [data-bau=weg]');assert.equal(await schritte(),n-2);await page.click('[data-undo]');assert.equal(await schritte(),n);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Eine Länge eintippen macht das Haus länger, nicht schief; die Decke geht mit, und was keinen Platz mehr hat, sagt es',async()=>{
  const t=await seite({adresse:'',db:{office_machbarkeiten:[]}}),{page}=t,flaeche=p=>Math.abs(p.reduce((a,q,i)=>a+q[0]*p[(i+1)%p.length][1]-p[(i+1)%p.length][0]*q[1],0)/2),laenge=async n=>{await page.click('.sz-bau [data-bau=laenge]');await page.fill('.sz-blase [data-f=l]',n);await page.press('.sz-blase [data-f=l]','Enter')},gerade=b=>assert.ok(b.waende.every(w=>Math.abs(w.a[0]-w.b[0])<.005||Math.abs(w.a[1]-w.b[1])<.005),'im Lot'),sagt=async r=>assert.match(await page.locator('[data-meldung]').innerText(),r);
  try{
    await haus(t);await t.modus('decke');await t.tipp([2,6]);const vor=await t.bau();assert.equal(vor.decken.length,1);nah(flaeche(vor.decken[0].p),vor.bgf[0],.02);
    await page.keyboard.press('Escape');await t.modus('wand');await t.tipp([9,0]);await laenge('12,00');let b=await t.bau();gerade(b);assert.equal(b.raeume.length,3);nah(b.bgf[0],12.46*8.46,.6);nah(flaeche(b.decken[0].p),b.bgf[0],.02,'die Decke');await t.foto('laenger');
    await laenge('5,50');b=await t.bau();gerade(b);assert.equal(b.raeume.length,3);nah(flaeche(b.decken[0].p),b.bgf[0],.02);assert.equal(b.oeffnungen.length,2,'das Fenster rechts oben ist weg');await sagt(/Ein Fenster hat in der Wand keinen Platz mehr/);await page.click('[data-meldung] button');b=await t.bau();assert.equal(b.oeffnungen.length,3);nah(b.bgf[0],12.46*8.46,.6);await page.click('[data-undo]');
    // Eine Ecke ziehen: Die Innenwand bleibt an der Außenwand, die dabei schräg wird.
    await page.keyboard.press('Escape');await t.tipp([9,8]);await t.z([[10,8],[10,9.5]],{wackel:.1});b=await t.bau();assert.equal(b.raeume.length,3,'keine Lücke');assert.ok(b.bgf[0]>vor.bgf[0]+5);nah(flaeche(b.decken[0].p),b.bgf[0],.05);await page.click('[data-undo]');
    // Ein Fenster endet spätestens unter der Decke: drei Meter weniger 38 Zentimeter.
    await page.keyboard.press('Escape');await t.modus('fenster');await t.tipp([2,0]);await page.click('.sz-bau [data-bau=masse]');await page.fill('.sz-blase [data-f=hh]','4,00');await page.press('.sz-blase [data-f=hh]','Enter');b=await t.bau();const f=b.oeffnungen[0];nah(f.bh+f.hh,2.7,.005);await sagt(/Bis zur Decke sind es 2,70 m: Das Fenster ist jetzt 1,80 m hoch/);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Aufbauten: wählen, tauschen, eigene Dicke; die Wahl gilt für die nächste Wand und ist morgen noch da',async()=>{
  const t=await seite({adresse:'',db:{office_machbarkeiten:[]}}),{page}=t;
  try{
    await t.leer();await t.modus('wand');await page.click('[data-opt=aussenwand]');assert.equal(await page.locator('.sz-typenwahl [data-t]').count(),4);assert.match(await page.locator('.sz-typenwahl').innerText(),/bemisst die Bauphysik/);await t.foto('aufbauten');await page.locator('.sz-typenwahl [data-t=aw-holz]').click();assert.match(await page.locator('[data-opt=aussenwand]').innerText(),/46,7 cm/);
    await t.z([[0,0],[8,0]]);let b=await t.bau();assert.equal(b.waende[0].typ,'aw-holz');nah(b.waende[0].s,.467,.002);
    await t.tipp([4,0]);await page.click('.sz-bau [data-bau=typ]');await page.locator('.sz-typenwahl [data-t=iw-beton]').click();b=await t.bau();assert.equal(b.waende[0].typ,'iw-beton');nah(b.waende[0].s,.2,.002);assert.match(await page.locator('[data-opt=aussenwand]').innerText(),/46,7 cm/,'das nächste Teil bleibt, wie es gewählt war');
    await page.click('.sz-bau [data-bau=typ]');await page.fill('.sz-typenwahl [data-frei]','30');await page.press('.sz-typenwahl [data-frei]','Tab');b=await t.bau();assert.equal(b.waende[0].typ,'');nah(b.waende[0].s,.3,.002);await page.keyboard.press('Escape');assert.match(await page.locator('.sz-bau').innerText(),/Eigene Dicke\s+30 cm/);
    await page.waitForFunction(()=>window.__db.office_skizze_schritte.length>0);assert.deepEqual(await page.evaluate(()=>{const v=JSON.parse(localStorage.getItem('tba-skizze-stifte'));return [v.bau.modus,v.bau.typ.aussenwand]}),['wand','aw-holz']);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Decke: ins Haus tippen oder den Umriss zeichnen; ihr Rand lässt sich ziehen',async()=>{
  const t=await seite({adresse:'',db:{office_machbarkeiten:[]}}),{page}=t,flaeche=d=>Math.abs(d.p.reduce((q,a,i)=>{const b=d.p[(i+1)%d.p.length];return q+a[0]*b[1]-b[0]*a[1]},0)/2);
  try{
    await haus(t);await t.modus('decke');await t.tipp([2,5]);let b=await t.bau();assert.equal(b.decken.length,1);nah(flaeche(b.decken[0]),b.bgf[0],.2,'bis zur Außenkante der Wände');nah(b.decken[0].d,.38,.002);assert.match(await page.locator('.sz-bau').innerText(),/Stahlbeton, Heizestrich\s+38 cm · \d+,\d m²/);
    // Den Rand an der Mitte der Nordseite nach außen ziehen: ein Balkon über die ganze Breite
    const y=Math.max(...b.decken[0].p.map(p=>p[1]))-t.ursprung[1],x=b.decken[0].p.reduce((a,p)=>a+p[0],0)/4-t.ursprung[0];await t.z([[x,y],[x,y+1.5]],{wackel:.1});const nach=await t.bau();nah(flaeche(nach.decken[0])-flaeche(b.decken[0]),1.5*10.46,1.6);await page.click('[data-undo]');nah(flaeche((await t.bau()).decken[0]),flaeche(b.decken[0]),.01);
    await page.keyboard.press('Escape');await t.z([[12,1],[15,1],[15,5],[12,5],[12,1.2]]);b=await t.bau();assert.equal(b.decken.length,2);nah(flaeche(b.decken[1]),12,1.6);await t.modell();assert.match(await t.werte(),/Decke\s+Stahlbeton, Heizestrich · 38 cm\s+\d+/);await t.foto('decke');assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Vom Baukörper zum Grundriss und ein Geschoss weiter: jedes auf seinem Blatt, das Modell stapelt sie',async()=>{
  const t=await seite(),{page}=t;
  try{
    await t.lage();await t.zug([[8,12],[20,12],[20,22],[8,22],[8,12]]);await t.modell();const [h]=await t.meter();await page.click('.sz-bau [data-bau=waende]');let b=await t.bau();assert.equal(b.waende.length,4);nah(b.bgf[0],h.l*h.b,.1,'die Außenkante ist das Haus');assert.equal(await page.evaluate(()=>window.__sz.tafel.dok.blaetter.at(-1).name),'EG');assert.notEqual(b.blatt,'b0');
    await page.waitForFunction(()=>window.__modell.zustand().teile.length>3);assert.equal(await page.evaluate(()=>window.TBA_SKIZZE_BAUTEILE.huellen(window.__sz.tafel.dok).size),1,'vom Haus darunter bleibt der Umriss');assert.match(await t.werte(),/^EG\s+BGF\s+120,0 m²[\s\S]*Raumfläche/);
    // Ein Geschoss darüber, mit den Außenwänden
    await page.click('[data-opt=geschoss]');await page.click('.sz-geschosse [data-neu="1"]');b=await t.bau();assert.equal(b.waende.length,4);assert.deepEqual(await page.evaluate(()=>window.__sz.tafel.dok.blaetter.map(q=>[q.name,q.ge??null])),[['Blatt 1',null],['EG',0],['1. OG',1]]);assert.match(await page.locator('[data-opt=geschoss]').innerText(),/1\. OG/);
    await page.waitForFunction(()=>/Alle 2 Geschosse, BGF/.test(document.querySelector('.sz-raum-text')?.innerText||''));const hoch=()=>page.evaluate(()=>window.__modell.zustand().teile.length);const beide=await hoch();await page.click('[data-opt=geschoss]');await page.fill('.sz-blase [data-f=gh]','2,80');await page.press('.sz-blase [data-f=gh]','Tab');assert.equal(await page.evaluate(()=>window.__sz.tafel.dok.blaetter.at(-1).gh),2.8);
    // Zurück ins Erdgeschoss: Das Obergeschoss geht aus dem Weg, auf dem Blatt und im Modell.
    await page.locator('.sz-geschosse [data-ge="0"]').click();assert.equal((await t.bau()).blatt,await page.evaluate(()=>window.__sz.tafel.dok.blaetter[1].id));assert.equal(await page.evaluate(()=>{const s=window.__sz.tafel;return [s.dok.blaetter[2].da,window.TBA_SKIZZE_MALEN.verdeckt(s.dok.blaetter[2],{geschoss:0}),window.TBA_SKIZZE_MALEN.verdeckt(s.dok.blaetter[0],{geschoss:0})].join()}),'1,true,false','beiseitegelegt, nicht ausgeblendet');await page.waitForFunction(n=>window.__modell.zustand().teile.length<n,beide);assert.match(await t.werte(),/Alle 2 Geschosse, BGF\s+240,0 m²/);await page.click('[data-opt=geschoss]');await page.locator('.sz-geschosse [data-ge="1"]').click();await page.waitForFunction(n=>window.__modell.zustand().teile.length===n,beide);await t.foto('geschosse');
    // Als PDF bekommt jedes Geschoss seine Seite.
    const pdf=await page.evaluate(async()=>{const s=window.__sz,b=await window.TBA_SKIZZE_AUSGABE.pdf(s.tafel.dok,{lager:s.lager,titel:'Probe',format:'A3',fuss:'Probe'}),u=new Uint8Array(await b.arrayBuffer());return Array.from(u)});const L=require(path.join(paket('pdf-lib'),'dist/pdf-lib.min.js')),dok=await L.PDFDocument.load(Uint8Array.from(pdf));assert.equal(dok.getPageCount(),2);
    // Und der Grundriss für sich in 1:100 und 1:50, auf dem kleinsten Blatt, das reicht
    for(const [m,gross] of [['1:100',[210,297]],['1:50',[297,420]]]){const p=await page.evaluate(async m=>{const s=window.__sz,b=await window.TBA_SKIZZE_AUSGABE.pdf(s.tafel.dok,{lager:s.lager,titel:'Probe',format:m,fuss:'Probe'});return Array.from(new Uint8Array(await b.arrayBuffer()))},m),q=await L.PDFDocument.load(Uint8Array.from(p)),g=q.getPage(0).getSize();assert.deepEqual([g.width,g.height].map(n=>Math.round(n*25.4/72)).sort((a,b)=>a-b),gross,m);assert.equal(q.getPageCount(),2);if(FOTOS)fs.writeFileSync(path.join(FOTOS,'grundriss-'+m.slice(2)+'.pdf'),Uint8Array.from(p))}assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

// Das Modell zeigt eine neue Ansicht erst mit dem nächsten Bild; vorher stimmen die Stellen am Bildschirm nicht.
const bilder=(page,n=4)=>page.evaluate(n=>new Promise(ok=>{const weiter=()=>n-->0?requestAnimationFrame(weiter):ok();weiter()}),n);
test('Im Modell antippen wählt in der Zeichnung, auch dicht neben einer dünnen Wand; im Modell ziehen verschiebt sie, in einem Schritt',async()=>{
  const t=await seite({adresse:'',db:{office_machbarkeiten:[]}}),{page}=t;
  try{
    await haus(t);await t.modell();await bilder(page);await page.click('[data-blick=oben]');await bilder(page);const vor=await t.bau(),id=vor.waende[4].i,ort=async()=>page.evaluate(id=>{const r=document.querySelector('.mb-3d').getBoundingClientRect(),q=window.__modell.zustand().teile.find(x=>x.i===id).bild;return [q[0]+r.left,q[1]+r.top]},id);
    let p=await ort();await page.mouse.click(p[0],p[1]);assert.match(await page.locator('.sz-bau').innerText(),/Mauerwerk 11,5/);await bilder(page);
    // Von oben ist die Wand drei Pixel breit: Vier Pixel daneben wählt sie ab und wieder an, und dort lässt sie sich auch fassen.
    const neben=async x=>{await bilder(page);const q=await ort();return [q[0]+x,q[1]+40]};await page.mouse.click(...await neben(4));await page.locator('.sz-bau').waitFor({state:'hidden'});await page.mouse.click(...await neben(-4));await page.locator('.sz-bau').waitFor();assert.match(await page.locator('.sz-bau').innerText(),/Mauerwerk 11,5/);
    p=await neben(4);await page.mouse.move(p[0],p[1]);await page.mouse.down();for(let i=1;i<=6;i++)await page.mouse.move(p[0]+i*5,p[1]);await page.mouse.up();
    let b=await t.bau();assert.ok(b.waende[4].a[0]-vor.waende[4].a[0]>.3,'nach Osten: '+(b.waende[4].a[0]-vor.waende[4].a[0]));nah(b.waende[4].a[1],vor.waende[4].a[1],.01);assert.equal(b.raeume.length,3);await page.click('[data-undo]');b=await t.bau();nah(b.waende[4].a[0],vor.waende[4].a[0]);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Lasso, Kopie und Papier: Fenster gehen mit ihrer Wand; im PDF bleibt alles Linie, in 1:50 mit Schichten',async()=>{
  const t=await seite({adresse:'',db:{office_machbarkeiten:[]}}),{page}=t;
  try{
    await haus(t);const vor=await t.bau();await page.keyboard.press('l');await t.z([[-1,-1],[11,-1],[11,1],[-1,1],[-1,-.9]]);let wahl=await page.evaluate(()=>window.__sz.tafel.gewaehlt().map(x=>x.e).sort());assert.deepEqual(wahl,['oeffnung','wand'],'die Südwand mit ihrem Fenster');
    await page.click('[data-kopieren]');const b=await t.bau(),neu=b.waende.filter(w=>!vor.waende.some(q=>q.i===w.i));assert.equal(neu.length,1);assert.equal(b.oeffnungen.filter(o=>o.an===neu[0].i).length,1,'das kopierte Fenster sitzt in der kopierten Wand');await page.click('[data-undo]');assert.equal((await t.bau()).waende.length,vor.waende.length);
    // Der Radierer nimmt Wand und Tür zusammen; ein Schritt zurück bringt beide.
    await page.keyboard.press('e');await page.evaluate(()=>{const s=window.__sz.tafel;s.setzeGeraet({art:'r',g:3,ganz:true})});await t.z([[3.6,6.5],[4.4,6.5]],{wackel:.1});let e=await t.bau();assert.deepEqual([e.waende.length,e.oeffnungen.length],[vor.waende.length-1,vor.oeffnungen.length-1]);assert.equal(await page.evaluate(()=>[...window.__sz.tafel.dok.dinge.values()].filter(x=>x.e==='oeffnung').length),2);await page.click('[data-undo]');e=await t.bau();assert.deepEqual([e.waende.length,e.oeffnungen.length],[vor.waende.length,vor.oeffnungen.length]);
    const pdf=m=>page.evaluate(async m=>{const s=window.__sz;s.tafel.tu([['s',{massstab:m}]]);const a=await window.TBA_SKIZZE_AUSGABE.pdf(s.tafel.dok,{lager:s.lager,titel:'Probe'}),u=new Uint8Array(a.arrayBuffer?await a.arrayBuffer():a);return {gross:u.length,kopf:String.fromCharCode(...u.slice(0,5)),bilder:(new TextDecoder('latin1').decode(u).match(/\/Subtype\s*\/Image/g)||[]).length}},m);const q=await pdf(100);assert.equal(q.kopf,'%PDF-');assert.equal(q.bilder,0,'gezeichnet, nicht als Bild');assert.ok(q.gross>900&&q.gross<200000,'Größe '+q.gross);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Ein Aufbau des Projekts: aus einer Vorlage, mit Produkt; wer ihn ändert, ändert ihn überall, wo er gezeichnet ist',async()=>{
  const Q='cccccccc-cccc-4ccc-8ccc-cccccccccccc',t=await seite({adresse:'',db:{office_machbarkeiten:[],office_aufbauten:[],office_produkte:[{id:Q,name:'Kalkputz glatt',hersteller:'Muster',serie:'',kategorie:'wandbelag',merkmale:[{feld:'Dicke',wert:'10 mm'}],farbe:null,archiviert:false},{id:Q.replace(/c/g,'d'),name:'Eiche Landhausdiele',hersteller:'Beispiel',serie:'',kategorie:'bodenbelag',merkmale:[],farbe:'#b08d57',archiviert:false}],office_produkt_verwendungen:[]}}),{page}=t,zeile=()=>page.evaluate(()=>window.__db.office_aufbauten);
  try{
    await t.leer();await t.modus('wand');await t.z([[0,0],[10,0],[10,8],[0,8],[0,.15]]);await page.click('[data-opt=aussenwand]');await page.click('[data-stift-t=aw-ziegel]');await page.locator('.ab-dialog').waitFor();
    assert.equal(await page.inputValue('.ab-dialog [data-f=kuerzel]'),'AW 1');assert.equal(await page.locator('.ab-schichten li').count(),3);assert.match(await page.locator('.ab-bild').innerText(),/außen\s+innen\s+46 cm/);await t.foto('aufbau-dialog');
    await page.fill('.ab-schichten [data-i="1"] [data-d]','365');assert.match(await page.locator('.ab-bild output').innerText(),/^40 cm$/);
    // Ein Produkt für den Innenputz: Die passende Abteilung steht oben, seine Dicke kommt mit.
    await page.click('.ab-schichten [data-i="2"] [data-produkt]');await page.locator('.ab-produkte [data-p]').first().waitFor();assert.match(await page.locator('.ab-produkte [data-p]').first().innerText(),/Kalkputz glatt\s+Muster · Wandbelag · 10 mm/);await page.fill('.ab-suche [data-suche]','diele');assert.equal(await page.locator('.ab-produkte [data-p]').count(),1);await page.fill('.ab-suche [data-suche]','kalk');await t.foto('aufbau-produkt');await page.locator('.ab-produkte [data-p]').click();
    assert.equal(await page.inputValue('.ab-schichten [data-i="2"] [data-d]'),'10');assert.match(await page.locator('.ab-fehler').innerText(),/10 mm aus dem Produkt/);await page.click('.ab-dialog [data-sichern]');await page.locator('.ab-dialog').waitFor({state:'detached'});
    let [r]=await zeile();assert.deepEqual([r.kuerzel,r.art,r.project_id,r.schichten.length,r.schichten[2].pn],['AW 1','aussenwand',P,3,'Muster Kalkputz glatt']);assert.match(await page.locator('[data-opt=aussenwand]').innerText(),/AW 1 · 39,5 cm/);
    // Damit weiterzeichnen; dann wird die Dämmung dicker, und jede Wand aus AW 1 mit ihr.
    await t.z([[12,0],[16,0],[16,6],[12,6],[12,.15]]);let b=await t.bau();const neue=b.waende.slice(4);assert.equal(neue.length,4);assert.ok(neue.every(w=>w.typ===r.id&&Math.abs(w.s-.395)<.002));await page.click('[data-opt=aussenwand]');assert.match(await page.locator('.sz-typenwahl').innerText(),/^Außenwände dieses Projekts\s+AW 1 · Ziegel, einschalig\s+39,5 cm\s+Vorlagen/);await page.click('[data-stift-t="'+r.id+'"]');assert.match(await page.locator('.ab-dialog').innerText(),/in dieser Skizze an 4 Stellen/);
    await page.fill('.ab-schichten [data-i="1"] [data-d]','490');await page.click('.ab-dialog [data-sichern]');await page.locator('.ab-dialog').waitFor({state:'detached'});b=await t.bau();assert.ok(b.waende.slice(4).every(w=>Math.abs(w.s-.52)<.002),'alle vier');assert.ok(b.waende.slice(0,4).every(w=>Math.abs(w.s-.46)<.002),'die aus der Vorlage bleiben');assert.match(await page.locator('[data-meldung]').innerText(),/AW 1 · Ziegel, einschalig ist gesichert und gilt für 4 Bauteile/);
    await t.modell();await page.waitForFunction(()=>/Produkte\s+Muster Kalkputz glatt\s+AW 1\s+[\d,]+ m²/.test(document.querySelector('.sz-raum-text').innerText));
    // Ein Raum bekommt seinen Bodenbelag; das Modell zeigt ihn in seiner Farbe. Alles zusammen geht als Vorschlag in das Projekt.
    await page.keyboard.press('Escape');await t.modus('wand');await t.tipp([4,4]);await page.locator('.sz-raumname').waitFor();await page.fill('.sz-raumname [data-name]','Wohnen');await page.click('.sz-raumname [data-belag=bb]');await page.locator('.ab-dialog [data-p]',{hasText:'Landhausdiele'}).click();await page.locator('.ab-dialog').waitFor({state:'detached'});
    assert.deepEqual((await page.evaluate(()=>[...window.__sz.tafel.dok.dinge.values()].filter(x=>x.e==='raum').map(x=>[x.t,x.bb.n,x.bb.f]))),[['Wohnen','Beispiel Eiche Landhausdiele','#b08d57']]);await page.waitForFunction(()=>/Beispiel Eiche Landhausdiele\s+Wohnen\s+7\d,\d m²/.test(document.querySelector('.sz-raum-text').innerText));await t.foto('raum-boden');
    await page.click('.sz-raum [data-produkte]');await page.waitForFunction(()=>/2 Produkte für das Projekt vorgeschlagen/.test(document.querySelector('[data-meldung]').textContent));const v=await page.evaluate(()=>window.__db.office_produkt_verwendungen);assert.equal(v.length,2);for(const [ort,q] of [['AW 1','cccc'],['Wohnen','dddd']]){const x=v.find(y=>y.produkt_id.startsWith(q));assert.equal(x.projekt_id,P);assert.match(x.notiz,new RegExp('^Aus der Skizze «Ohne Titel»: '+ort+', rund \\d+ m²\\.$'));assert.ok(!('menge' in x)&&!('status' in x),'nur die Auswahl')}
    await page.evaluate(()=>{window.__db.office_produkt_verwendungen[0].status='verworfen';window.__db.office_produkt_verwendungen[1].status='freigegeben'});await page.click('.sz-raum [data-produkte]');await page.waitForFunction(()=>/1 steht schon im Projekt, 1 wurde im Projekt schon verworfen/.test(document.querySelector('[data-meldung]').textContent));assert.equal((await page.evaluate(()=>window.__db.office_produkt_verwendungen)).length,2,'nichts doppelt');
    // Inzwischen ändert ihn jemand anderes: Der eigene Stand überschreibt nichts.
    await page.click('[data-opt=aussenwand]');await page.click('[data-stift-t="'+r.id+'"]');await page.evaluate(()=>{const z=window.__db.office_aufbauten[0];z.server_revision++;z.notiz='von nebenan'});await page.fill('.ab-dialog [data-f=name]','Mein Name');await page.click('.ab-dialog [data-sichern]');await page.waitForFunction(()=>/inzwischen jemand geändert/.test(document.querySelector('.ab-fehler').textContent));assert.equal((await zeile())[0].name,'Ziegel, einschalig');
    // Im Dialog steht jetzt der gesicherte Stand; die eigene Fassung lässt sich wieder einsetzen und dann auch sichern.
    assert.equal(await page.inputValue('.ab-dialog [data-f=name]'),'Ziegel, einschalig');await page.click('.ab-fehler [data-meine]');assert.equal(await page.inputValue('.ab-dialog [data-f=name]'),'Mein Name');await page.click('.ab-dialog [data-sichern]');await page.locator('.ab-dialog').waitFor({state:'detached'});assert.equal((await zeile())[0].name,'Mein Name');
    // Wer nach der Warnung weiterschreibt, wird vor dem Schließen noch einmal gefragt. Ein Zusatz am Kürzel bleibt klein.
    await page.click('[data-opt=aussenwand]');await page.click('[data-stift-t="'+r.id+'"]');await page.fill('.ab-dialog [data-f=kuerzel]','aw1A');await page.click('.ab-dialog footer [data-zu]');assert.match(await page.locator('.ab-fehler').innerText(),/Noch nicht gesichert/);assert.equal(await page.inputValue('.ab-dialog [data-f=kuerzel]'),'AW 1a');await page.fill('.ab-dialog [data-f=name]','Ziegel');assert.equal(await page.locator('.ab-fehler').isVisible(),false);
    await page.click('.ab-dialog footer [data-zu]');assert.match(await page.locator('.ab-fehler').innerText(),/Noch nicht gesichert/);await page.click('.ab-dialog [data-sichern]');await page.locator('.ab-dialog').waitFor({state:'detached'});assert.deepEqual([(await zeile())[0].kuerzel,(await zeile())[0].name],['AW 1a','Ziegel']);await page.click('[data-opt=aussenwand]');await page.click('[data-stift-t="'+r.id+'"]');await page.fill('.ab-dialog [data-f=kuerzel]','AW 1');await page.click('.ab-dialog [data-sichern]');await page.locator('.ab-dialog').waitFor({state:'detached'});
    // Was fehlt, steht als Satz da; ein doppeltes Kürzel geht nicht.
    await page.click('[data-opt=aussenwand]');await page.locator('[data-neuer=aussenwand]').click();assert.equal(await page.inputValue('.ab-dialog [data-f=kuerzel]'),'AW 2');await page.fill('.ab-dialog [data-f=kuerzel]','AW 1');await page.click('.ab-dialog [data-sichern]');assert.match(await page.locator('.ab-fehler').innerText(),/AW 1 gibt es in diesem Projekt schon/);await page.keyboard.press('Escape');await page.keyboard.press('Escape');await page.locator('.ab-dialog').waitFor({state:'detached'});assert.equal((await zeile()).length,1);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Am Telefon passt die Leiste der Bauteile auf den Bildschirm, und nichts liegt übereinander',async()=>{
  const t=await seite({adresse:'',db:{office_machbarkeiten:[]},viewport:{width:390,height:844}}),{page}=t;
  try{
    await t.leer();await page.evaluate(()=>window.__sz.tafel.bewege(2.2,60,320,{ruhig:true}));await t.modus('wand');await t.z([[0,0],[9,0],[9,8],[0,8],[0,.2]]);assert.equal((await t.bau()).waende.length,4);await t.modell();
    const k=await page.evaluate(()=>{const r=q=>{const b=document.querySelector(q).getBoundingClientRect();return [b.left,b.top,b.right,b.bottom].map(Math.round)};return {wahl:r('.sz-bauwahl'),dock:r('.sz-dock'),raum:r('.sz-raum'),breit:document.documentElement.scrollWidth,klein:[...document.querySelectorAll('.sz-bauwahl button')].map(b=>b.offsetHeight)}});assert.ok(k.wahl[0]>=0&&k.wahl[2]<=390);assert.ok(k.wahl[3]<=k.dock[1]+1,'über der Stiftleiste');assert.ok(k.dock[3]<=k.raum[1]);assert.equal(k.breit,390);assert.ok(k.klein.every(h=>h>=44));
    await page.click('[data-opt=innenwand]');await page.click('[data-opt=innenwand]');const b=await page.locator('.sz-typenwahl').boundingBox();assert.ok(b.x>=0&&b.x+b.width<=391);await t.foto('telefon');assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});
