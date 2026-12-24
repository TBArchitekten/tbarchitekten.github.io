// Chromium: Treppe, Dach und Maßketten im Skizzenbuch (24.12.2026). Zeichnen mit dem Stift, ändern in der Leiste, sehen im Modell, drucken im Maßstab;
// Maßketten rechnen immer aus den Wänden. Alles erfunden, Supabase im Speicher nachgebaut, three.js aus node_modules, WebGL mit SwiftShader.
// Kein Netz, keine Produktion. FOTOS=<Ordner> für Bilder.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url)),require=createRequire(import.meta.url),K=require('../../skizzen-kern.js'),R=require('../../skizzen-raum.js'),G=require('../../skizzen-grundriss.js');
const paket=n=>{for(const o of [root,process.env.NODE_PATH||'',path.dirname(path.dirname(require.resolve('playwright/package.json')))]){const p=path.join(o,o.endsWith('node_modules')?'':'node_modules',n);if(o&&fs.existsSync(p))return p}return path.dirname(require.resolve(n+'/package.json'))};
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const file=path.join(root,p);if(!file.startsWith(root)){res.writeHead(403);res.end();return}fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)})}).listen(0);
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});test.after(async()=>{await browser.close();server.close()});
const FOTOS=process.env.FOTOS,ICH='11111111-1111-4111-8111-111111111111',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',S='cccccccc-cccc-4ccc-8ccc-000000000001';
const X={art:'frei',x:0,y:0,w:1000,v:1000,d:0,geo:[0,100,100,100,0],massstab:100},pap=p=>R.zuPapier(X,p);
// Ein Haus in 1:100: Umriss in Metern, Außenwand 36,5; mehr: weitere Wände [a,b,Dicke]; oeff: [Wand,Art,Meter,Breite,Brüstung,Höhe]
function schritte(umriss,{innen=[],oeff=[],ab=[5,88],blatt='b0',vor='w'}={}){
  const w=G.ausUmriss(umriss.map(([x,y])=>[x+ab[0],y+ab[1]]),.365).map((q,i)=>({...q,i:vor+i,s:.365}));innen.forEach(([a,b,s],i)=>w.push({i:vor+'i'+i,a:[a[0]+ab[0],a[1]+ab[1]],b:[b[0]+ab[0],b[1]+ab[1]],s}));
  return [...w.map(q=>['+',{i:q.i,a:'e',e:'wand',b:blatt,...R.wandDing(X,q)}]),...oeff.map(([n,art,m,b,bh,hh],i)=>['+',{i:vor+'o'+i,a:'e',e:'oeffnung',art,an:vor+n,b:blatt,...R.oeffDing(X,w[n],m,b),bh,hh}])];
}
const HAUS=[[0,0],[12,0],[12,8],[0,8]],EG=schritte(HAUS,{innen:[[[6.9225,.1825],[6.9225,7.8175],.115]],oeff:[[0,'fenster',2.5,2.01,0,2.26],[0,'fenster',8.5,1.26,.9,1.38]]});
const grund={office_members:[{user_id:ICH,display_name:'Anna Beispiel',role:'member',is_active:true}],office_projects:[{id:P,number:'2701',name:'Haus am Hang',status:'aktiv',projektleiter_id:null}],office_project_members:[{project_id:P,user_id:ICH}],minds_work_folders:[],minds_work_files:[],office_ausgaben:[],office_pages_plaene:[],office_pages_plan_indizes:[],office_aufbauten:[],office_einstellungen:[],office_kosten_instances:[],office_machbarkeiten:[],
  office_skizzen:[{id:S,project_id:P,eigen:null,titel:'Haus',merkmale:{},lesetext:'',vorschau:null,angeheftet:false,archiviert:false,created_by:ICH,created_at:'2026-12-22T09:00:00Z',updated_by:ICH,updated_at:'2026-12-22T09:00:00Z'}]};
async function seite(ops,{viewport={width:1180,height:820},merken={}}={}){
  const ctx=await browser.newContext({viewport,deviceScaleFactor:1,hasTouch:true,isMobile:true,timezoneId:'Europe/Berlin',locale:'de-DE',acceptDownloads:true}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  await page.route(/cdn\.jsdelivr\.net/,r=>{const u=new URL(r.request().url()).pathname,js=b=>r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:b});if(u.includes('@supabase'))return js(fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8'));if(u.includes('/pdf-lib'))return js(fs.readFileSync(path.join(paket('pdf-lib'),'dist/pdf-lib.min.js')));const m=/\/three@[\d.]+\/(.+)$/.exec(u);if(m){const f=path.join(paket('three'),m[1]);if(fs.existsSync(f))return js(fs.readFileSync(f))}return r.abort()});
  await page.route(/supabase\.co/,r=>r.abort());
  await page.addInitScript(({db,merken})=>{window.__db0=db;for(const [k,v] of Object.entries({gezeigt:true,stift:true,raum:false,...merken}))localStorage.setItem('tba-skizze-'+k,JSON.stringify(v));let T,M;Object.defineProperty(window,'TBA_SKIZZE_TISCH',{configurable:true,get:()=>T,set:v=>{T={...v,oeffne:async o=>window.__sz=await v.oeffne(o)}}});Object.defineProperty(window,'TBA_MB_3D',{configurable:true,get:()=>M,set:v=>{M={...v,einrichten:async(...a)=>window.__modell=await v.einrichten(...a)}}});
    // Ein Zug mit dem Stift in Metern des Plans (1:100)
    window.meter=(x,y)=>{const t=window.__sz.tafel,R=window.TBA_SKIZZE_RAUM,p=t.schirm(R.zuPapier(R.grund(t.dok),[x,y])),r=document.querySelector('.sz-nass').getBoundingClientRect();return [p[0]+r.left,p[1]+r.top]};
    window.zieh=async(l,{halt=0}={})=>{const c=document.querySelector('.sz-nass'),ev=(t,p)=>c.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:5,pointerType:'pen',clientX:p[0],clientY:p[1],pressure:t==='pointerup'?0:.5,buttons:t==='pointerup'?0:1,button:t==='pointermove'?-1:0})),q=l.map(p=>window.meter(...p));ev('pointerdown',q[0]);for(let i=1;i<q.length;i++)for(let k=1;k<=10;k++){ev('pointermove',[q[i-1][0]+(q[i][0]-q[i-1][0])*k/10,q[i-1][1]+(q[i][1]-q[i-1][1])*k/10]);if(k===5)await new Promise(r=>requestAnimationFrame(r))}if(halt)await new Promise(r=>setTimeout(r,halt));window.__hinweis=document.querySelector('.sz-hinweis,.sz-mass-hinweis')?.textContent||'';ev('pointerup',q.at(-1));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))};
  },{db:{...grund,office_skizze_schritte:[{nr:1,skizze_id:S,kennung:'anfang0001',was:[['s',{massstab:100,papier:'blanko'}],...ops],person:ICH,created_at:'2026-12-22T09:00:00Z'}]},merken});
  await page.goto(`http://localhost:${server.address().port}/skizzenbuch.html?projekt=${P}&skizze=${S}`);await page.waitForFunction(()=>window.__sz?.tafel&&document.querySelector('.sz-tisch.da'));await page.evaluate(()=>window.__sz.tafel.passe(window.TBA_SKIZZE_KERN.weiter(window.TBA_SKIZZE_KERN.inhalt(window.__sz.tafel.dok),34),{oben:60,unten:150}));
  const t={ctx,page,fehler,foto:n=>FOTOS?page.screenshot({path:path.join(FOTOS,'ausbau-'+n+'.png')}):null,bau:async modus=>{if(await page.locator('.sz-bauwahl').isHidden())await page.keyboard.press('b');await page.click('.sz-bauwahl [data-modus='+modus+']')},zieh:(...l)=>page.evaluate(l=>window.zieh(l),l),tippe:(x,y)=>page.evaluate(p=>window.zieh([p]),[x,y]),
    dinge:e=>page.evaluate(e=>[...window.__sz.tafel.dok.dinge.values()].filter(x=>x.a==='e'&&(!e||x.e===e)).map(({_z,_l,...x})=>x),e),ketten:()=>page.evaluate(()=>{const t=window.__sz.tafel,M=window.TBA_SKIZZE_MASSE;return window.TBA_SKIZZE_BAUTEILE.gerechnet(t.dok,t.blatt).ketten.map(k=>k.teile.map(x=>M.text(x.m)+(x.hh?'/'+M.text(x.hh):'')))}),meldung:()=>page.locator('[data-meldung]').innerText(),leiste:()=>page.locator('.sz-bau').innerText(),
    wahl:()=>page.locator('.sz-bauwahl [data-womit]').innerText(),treppe:i=>page.evaluate(i=>{const t=window.__sz.tafel,R=window.TBA_SKIZZE_RAUM,x=R.treppen(t.dok,R.grund(t.dok),t.blatt)[i||0],q=window.TBA_SKIZZE_TREPPEN.rechne(x.e,3);return {...x,n:q.n,a:q.a,breit:q.breit,tief:q.tief,antritt:window.TBA_SKIZZE_TREPPEN.imPlan(q,x.m,x.w)(q.lauf[0]),austritt:window.TBA_SKIZZE_TREPPEN.imPlan(q,x.m,x.w)(q.lauf.at(-1))}},i)};
  return t;
}
const nah=(a,b,d=.03,was='')=>assert.ok(Math.abs(a-b)<=d,was+' '+a+' statt '+b);

test('Maßketten: rings um das Haus und in den Räumen von selbst, eigene mit einem Zug; schiebt man eine Wand, stehen neue Maße da',async()=>{
  const t=await seite(EG),{page}=t;
  try{
    await t.bau('mass');assert.match(await t.wahl(),/Außen[\s\S]*Innen/);await page.click('[data-opt=mk1]');let k=await t.ketten();assert.deepEqual(k[0],['1,68','2,01/2,26','4,36','1,26/1,38','2,69']);assert.deepEqual(k[1],['12,00']);assert.equal(k.length,5);await page.waitForTimeout(150);await t.foto('masse-aussen');
    await page.click('[data-opt=mk2]');k=await t.ketten();assert.ok(k.some(x=>x.join()==='365,6,50,115,4,655,365'),JSON.stringify(k));assert.equal(await page.locator('[data-opt=mk2]').getAttribute('aria-pressed'),'true');await t.foto('masse-innen');await page.click('[data-opt=mk2]');
    // Eine eigene Kette durch beide Räume, gezogen von Raum zu Raum
    await t.zieh([6.2,90],[16.2,90.2]);k=await t.ketten();assert.deepEqual(k.at(-1),['6,50','115','4,655']);assert.match(await t.leiste(),/11,27 m/);await t.foto('masse-eigene');
    // Die Innenwand wandert einen halben Meter: Alle Ketten rechnen neu.
    await page.keyboard.press('Escape');await page.evaluate(()=>{const s=window.__sz.tafel,x=s.dok.dinge.get('wi0');s.tu([['~','wi0',{ax:[x.ax[0]+5,x.ax[1],x.ax[2]+5,x.ax[3]]}]])});k=await t.ketten();assert.deepEqual(k.at(-1),['7,00','115','4,155']);
    // Neben dem Haus misst eine Kette, was dort zu sehen ist; ins Leere gezogen sagt sie, was fehlt.
    await t.zieh([5.2,87.2],[12,87.2]);k=await t.ketten();assert.deepEqual(k.at(-1),['1,68','2,01/2,26','4,365']);await page.keyboard.press('Escape');await t.zieh([40,60],[44,60]);assert.match(await t.meldung(),/nichts zu messen/);
    // Ausschalten, löschen, zurückholen
    await page.click('[data-opt=mk1]');assert.equal((await t.ketten()).length,2);await t.tippe(8.2,90);await page.click('.sz-bau [data-bau=weg]');assert.equal((await t.ketten()).length,1);await page.click('[data-undo]');assert.equal((await t.ketten()).length,2);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Treppe: von Hand gezogen, an die Wand gelegt, Form und Stufen in der Leiste; das Obergeschoss ist darüber offen',async()=>{
  const t=await seite(EG),{page}=t;
  try{
    await t.bau('treppe');assert.match(await t.wahl(),/Gerade\s+1,00 m · 17 Stg\. 17,6\/27,5/);
    // Ein gerader Lauf nach Norden, knapp neben der Westwand gezogen: Er legt sich an sie. Die Länge des Zugs sagt den Auftritt.
    await t.zieh([6.05,89],[6.1,93.6]);let x=await t.treppe();nah(x.antritt[0],5.365+.5,.02,'an der Wand');nah(x.antritt[1],89,.02);nah(Math.sin(x.w),0,1e-4);nah(Math.cos(x.w),1,1e-4);nah(x.a,.29,.006);assert.equal(x.n,17);assert.match(await t.leiste(),/Gerade\s+17 Stg\. 17,6\/29/);await t.foto('treppe-gerade');
    // In der Leiste wird sie eine U-Treppe; der Antritt bleibt, wo er ist.
    await page.click('.sz-bau [data-bau=form]');await page.click('.sz-genauwahl [data-form=u]');x=await t.treppe();nah(x.antritt[1],89,.02);nah(x.breit,2.1);await page.click('.sz-genauwahl [data-ws="1"]');const w=await t.treppe();assert.ok(w.tief<x.tief-.5,'gewendelt ist sie kürzer');await page.fill('.sz-genauwahl [data-f=lb]','0,9');await page.press('.sz-genauwahl [data-f=lb]','Tab');nah((await t.treppe()).breit,1.9);await page.fill('.sz-genauwahl [data-f=n]','15');await page.press('.sz-genauwahl [data-f=n]','Tab');assert.match(await page.locator('.sz-genauwahl .sz-kopf').innerText(),/15 Stg\. 20\/2/);await t.foto('treppe-form');
    await page.fill('.sz-genauwahl [data-f=n]','3,5');await page.press('.sz-genauwahl [data-f=n]','Tab');assert.match(await t.meldung(),/geht hier nicht/);assert.equal((await t.dinge('treppe'))[0].tn,15);await page.fill('.sz-genauwahl [data-f=n]','');await page.press('.sz-genauwahl [data-f=n]','Tab');assert.equal((await t.dinge('treppe'))[0].tn,undefined);await page.keyboard.press('Escape');
    // Verschieben mit der Hand, spiegeln, umdrehen: Umgedreht liegt sie auf derselben Fläche.
    x=await t.treppe();await t.zieh([x.m[0],x.m[1]],[x.m[0]+2.5,x.m[1]+.5]);const y=await t.treppe();assert.ok(y.m[0]>x.m[0]+2.1&&y.m[1]>x.m[1]+.2,JSON.stringify([x.m,y.m]));await page.click('.sz-bau [data-bau=spiegeln]');nah((await t.treppe()).antritt[0],y.antritt[0],.02);await page.click('.sz-bau [data-bau=wenden]');const u=await t.treppe(),v=(await t.dinge('treppe'))[0];nah(Math.abs(v.d),Math.PI,1e-3);assert.ok(u);
    // Darüber ein Obergeschoss: Die Decke ist offen, wo die Treppe ankommt, und im Modell stehen ihre Stufen.
    await page.click('[data-raum]');await page.waitForFunction(()=>window.__modell&&document.querySelector('.sz-raum-mengen')?.textContent.includes('Treppe'),null,{timeout:30000});assert.match(await page.locator('.sz-raum-mengen').first().innerText(),/Treppe[\s\S]*U-Form · 17 Stg\./);await page.click('.sz-bauwahl [data-opt=geschoss]');await page.click('.sz-geschosse [data-neu="1"]');await page.waitForTimeout(500);
    const loch=await page.evaluate(()=>{const t=window.__sz.tafel,R=window.TBA_SKIZZE_RAUM,G=window.TBA_SKIZZE_GRUNDRISS,l=R.gebaut(t.dok,t.blatt);const g=l[1],o=G.koerper({...g,loecher:l[0].treppen.map(q=>G.treppenloch(q,l[0].hoehe))}).find(k=>k.stoff==='decke');let a=0;for(let i=0;i<o.tri.length;i+=3){const [p,q,r]=o.tri.slice(i,i+3);if(Math.abs(p[2]-g.z0)<1e-6)a+=Math.abs((q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]))/2}return {a,loch:Math.abs(G.flaeche(G.treppenloch(l[0].treppen[0],3)))}});nah(loch.a+loch.loch,96,.1,'Decke und Treppenauge');await t.foto('treppe-modell');assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Dach: ein Tippen ins Haus, Form und Neigung in der Leiste; mit den Wänden geht es mit, im Modell liegt es auf',async()=>{
  const L=[[0,0],[14,0],[14,5],[6,5],[6,10],[0,10]],t=await seite(schritte(L,{ab:[5,86]})),{page}=t,dach=()=>page.evaluate(()=>{const t=window.__sz.tafel,R=window.TBA_SKIZZE_RAUM,q=R.daecher(t.dok,R.grund(t.dok),t.blatt)[0];if(!q)return null;const r=window.TBA_SKIZZE_DACH.rechne(q.e,q.p),z=n=>r.linien.filter(l=>l.art===n).length;return {p:q.p,e:q.e,first:r.first,flaeche:r.flaeche,firste:z('first'),grate:z('grat'),kehlen:z('kehle')}});
  try{
    await t.bau('dach');assert.match(await t.wahl(),/Satteldach\s+35° · 0,50 m Überstand/);await t.tippe(8,88);let d=await dach();assert.deepEqual([d.firste,d.grate,d.kehlen],[2,0,2]);assert.equal(d.p.length,6);await t.foto('dach-sattel');
    await page.click('.sz-bau [data-bau=form-walm]');d=await dach();assert.deepEqual([d.firste,d.grate,d.kehlen],[2,6,1]);const f=d.flaeche;nah(f,125/Math.cos(35*Math.PI/180),.1);await page.click('.sz-bau [data-bau=neigung]');await page.fill('.sz-genauwahl [data-f=n]','22');await page.press('.sz-genauwahl [data-f=n]','Tab');nah((await dach()).e.n,22);await page.fill('.sz-genauwahl [data-f=ue]','0,8');await page.press('.sz-genauwahl [data-f=ue]','Tab');assert.ok((await dach()).flaeche>f*.95);await page.keyboard.press('Escape');await t.foto('dach-walm');
    // Eine Außenwand wandert: Das Dach geht mit.
    await t.bau('wand');await t.tippe(18.8175,88.5);await t.zieh([18.8175,88.5],[20.8175,88.5]);d=await dach();nah(Math.max(...d.p.map(p=>p[0])),21,.13);
    // Im Modell: am Dach zu sehen, sonst abgenommen; der Knopf holt es dazu
    await t.bau('dach');await page.click('[data-raum]');await page.waitForFunction(()=>window.__modell&&!document.querySelector('[data-dachan]')?.hidden,null,{timeout:30000});assert.equal(await page.getAttribute('[data-dachan]','aria-pressed'),'true');await page.waitForTimeout(700);await t.foto('dach-modell');assert.match(await page.locator('.sz-raum-mengen').first().innerText(),/Dach[\s\S]*Walmdach 22°[\s\S]*m²/);
    await t.bau('wand');await page.waitForFunction(()=>document.querySelector('[data-dachan]').getAttribute('aria-pressed')==='false');await page.click('[data-dachan]');assert.equal(await page.getAttribute('[data-dachan]','aria-pressed'),'true');
    // Wo die Wände sich nicht schließen, sagt es das Buch; über einen schrägen Winkel geht nur flach oder Pult.
    await t.bau('dach');await t.tippe(40,60);assert.match(await t.meldung(),/dessen Wände sich schließen/);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Mehrere Geschosse: Das Dach zieht mit nach oben, ein Tippen im EG legt es obenauf; das PDF im Maßstab zeigt Ketten, Treppe und Dachrand ganz',async()=>{
  const t=await seite([...EG,['b',{id:'b0',mk:1}]]),{page}=t,auf=()=>page.evaluate(()=>{const d=window.__sz.tafel.dok;return [...d.dinge.values()].filter(x=>x.e==='dach').map(x=>d.blaetter.find(b=>b.id===x.b).ge??0)});
  try{
    await t.bau('dach');await t.tippe(9,90);assert.deepEqual(await auf(),[0]);await page.keyboard.press('Escape');await page.click('.sz-bauwahl [data-opt=geschoss]');await page.click('.sz-geschosse [data-neu="1"]');assert.match(await t.meldung(),/1\. OG liegt auf einem eigenen Blatt, das Dach jetzt darüber\./);assert.deepEqual(await auf(),[1]);
    // Weg damit, zurück ins EG, dort ins Haus getippt: Es liegt wieder oben.
    await page.evaluate(()=>{const t=window.__sz.tafel,x=[...t.dok.dinge.values()].find(q=>q.e==='dach');t.tu([['-',x.i]])});await page.click('.sz-bauwahl [data-opt=geschoss]');await page.click('.sz-geschosse [data-ge="0"]');await t.tippe(9,90);assert.deepEqual(await auf(),[1]);assert.match(await t.meldung(),/Das Dach liegt auf dem obersten Geschoss, 1\. OG\./);
    // Drucken in 1:100: je Geschoss eine Seite; die äußerste Kette liegt 17 mm vor der Wand und ist mit auf dem Blatt.
    const pdf=await page.evaluate(async()=>{const t=window.__sz.tafel,K=window.TBA_SKIZZE_KERN,p=await window.TBA_SKIZZE_AUSGABE.pdf(t.dok,{format:'1:100',sb:null,lager:{bilder:()=>null},titel:'Haus',fuss:'x'}),k=K.inhalt(t.dok);return {n:new Uint8Array(await p.arrayBuffer()).length,k}});assert.ok(pdf.n>2000);const wand=[...await page.evaluate(()=>{const R=window.TBA_SKIZZE_RAUM,t=window.__sz.tafel,x=R.grund(t.dok);return [...R.zuPapier(x,[5,88]),...R.zuPapier(x,[17,96])]})];
    assert.ok(pdf.k[3]>=wand[1]+17&&pdf.k[0]<=wand[0]-10,'Inhalt '+pdf.k+' Wand '+wand);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Dasselbe gesagt: Treppe, Dach und Maßketten entstehen aus einem Satz, als ein Schritt',async()=>{
  const t=await seite(EG),{page}=t,leer={gewendelt:null,breite:null,seite:null};
  try{
    await page.evaluate(()=>{window.__fragen=[];window.__fakeFn={'office-skizzen-ai':async b=>{window.__fragen.push(b);return {data:{result:{anweisungen:window.__sagt,antwort:'Eine Treppe im Wohnraum, darüber ein Satteldach mit 40°.',verworfen:0}},error:null}}}});await page.keyboard.press('b');await page.click('.sz-bauwahl [data-sagen]');await t.foto('sagen');
    await page.evaluate(l=>{window.__sagt=[{tun:'treppe',raum:'R1',form:'U',...l},{tun:'dach',form:'sattel',neigung:40,ueberstand:null,first:null,hoch:null},{tun:'masse',aussen:true,innen:false}]},leer);await page.fill('.sz-sagen [data-worte]','Eine U-Treppe, Satteldach 40 Grad, und bemaßen');await page.press('.sz-sagen [data-worte]','Enter');await page.waitForFunction(()=>[...window.__sz.tafel.dok.dinge.values()].some(x=>x.e==='dach'));
    const [x]=await t.dinge('treppe'),[d]=await t.dinge('dach');assert.deepEqual([x.tf,x.lb,d.df,d.dn,d.ue],['u',1,'sattel',40,.5]);assert.equal((await t.ketten()).length,5);assert.equal(await page.evaluate(()=>window.__sz.tafel.dok.blaetter[0].mk),1);await page.waitForTimeout(120);await t.foto('gesagt');
    const st=(await page.evaluate(()=>window.__fragen))[0].stand;assert.deepEqual([st.treppen,st.dach,st.masse],[[],[],{aussen:false,innen:false}]);await page.click('.sz-sagen [data-rueck]');assert.deepEqual([(await t.dinge('treppe')).length,(await t.dinge('dach')).length,(await t.ketten()).length],[0,0,0],'ein Schritt zurück nimmt alles mit');assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});
