// Chromium: Hilfen beim Zeichnen im Skizzenbuch (24.12.2026): Füllen mit einem Tippen, Symmetrieachse, Lineal, Spiegeln einer Auswahl.
// Alles erfunden, Supabase im Speicher nachgebaut. Kein Netz, keine Produktion. FOTOS=<Ordner> für Bilder.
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
const X={art:'frei',x:0,y:0,w:1000,v:1000,d:0,geo:[0,100,100,100,0],massstab:100};
const HAUS=[[0,0],[12,0],[12,8],[0,8]],wand=(i,a,b,s=.365)=>['+',{i,a:'e',e:'wand',b:'b0',...R.wandDing(X,{a,b,s})}],EG=G.ausUmriss(HAUS.map(([x,y])=>[x+5,y+88]),.365).map((w,i)=>wand('w'+i,w.a,w.b));
const grund={office_members:[{user_id:ICH,display_name:'Anna Beispiel',role:'member',is_active:true}],office_projects:[{id:P,number:'2701',name:'Haus am Hang',status:'aktiv',projektleiter_id:null}],office_project_members:[{project_id:P,user_id:ICH}],minds_work_folders:[],minds_work_files:[],office_ausgaben:[],office_pages_plaene:[],office_pages_plan_indizes:[],office_aufbauten:[],office_einstellungen:[],office_kosten_instances:[],office_machbarkeiten:[],
  office_skizzen:[{id:S,project_id:P,eigen:null,titel:'Haus',merkmale:{},lesetext:'',vorschau:null,angeheftet:false,archiviert:false,created_by:ICH,created_at:'2026-12-22T09:00:00Z',updated_by:ICH,updated_at:'2026-12-22T09:00:00Z'}]};
async function seite(ops=[],{viewport={width:1180,height:820},massstab=100,merken={},sicht=null}={}){
  const ctx=await browser.newContext({viewport,deviceScaleFactor:1,hasTouch:true,isMobile:true,timezoneId:'Europe/Berlin',locale:'de-DE'}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  await page.route(/cdn\.jsdelivr\.net/,r=>{const u=new URL(r.request().url()).pathname;if(u.includes('@supabase'))return r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8')});const m=/\/three@[\d.]+\/(.+)$/.exec(u);if(m){const f=path.join(paket('three'),m[1]);if(fs.existsSync(f))return r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(f)})}return r.abort()});
  await page.route(/supabase\.co/,r=>r.abort());
  await page.addInitScript(({db,merken})=>{window.__db0=db;for(const [k,v] of Object.entries({gezeigt:true,stift:true,raum:false,...merken}))localStorage.setItem('tba-skizze-'+k,JSON.stringify(v));let T;Object.defineProperty(window,'TBA_SKIZZE_TISCH',{configurable:true,get:()=>T,set:v=>{T={...v,oeffne:async o=>window.__sz=await v.oeffne(o)}}});
    // Ein Zug mit dem Stift; Punkte in Millimetern auf dem Papier. ziel: worauf er beginnt
    window.am=p=>{const q=window.__sz.tafel.schirm(p),r=document.querySelector('.sz-nass').getBoundingClientRect();return [q[0]+r.left,q[1]+r.top]};
    window.strich=async(l,{je=12,druck=.5}={})=>{const q=l.map(window.am),z=document.elementFromPoint(...q[0]),ev=(t,p,z)=>z.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:5,pointerType:'pen',clientX:p[0],clientY:p[1],pressure:t==='pointerup'?0:druck,buttons:t==='pointerup'?0:1,button:t==='pointermove'?-1:0})),n=document.querySelector('.sz-nass');ev('pointerdown',q[0],z);for(let i=1;i<q.length;i++)for(let k=1;k<=je;k++){ev('pointermove',[q[i-1][0]+(q[i][0]-q[i-1][0])*k/je,q[i-1][1]+(q[i][1]-q[i-1][1])*k/je],n);if(k%6===0)await new Promise(r=>requestAnimationFrame(r))}window.__schild=[...document.querySelectorAll('.sz-schild')].filter(e=>!e.hidden).map(e=>e.textContent).join();ev('pointerup',q.at(-1),n);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))};
  },{db:{...grund,office_skizze_schritte:[{nr:1,skizze_id:S,kennung:'anfang0001',was:[['s',{massstab,papier:'blanko'}],...ops],person:ICH,created_at:'2026-12-22T09:00:00Z'}]},merken});
  await page.goto(`http://localhost:${server.address().port}/skizzenbuch.html?projekt=${P}&skizze=${S}`);await page.waitForFunction(()=>window.__sz?.tafel&&document.querySelector('.sz-tisch.da'));await page.evaluate(k=>{const t=window.__sz.tafel,K=window.TBA_SKIZZE_KERN;t.passe(k||K.weiter(K.inhalt(t.dok),34),{oben:60,unten:150})},sicht);
  const t={ctx,page,fehler,foto:n=>FOTOS?page.screenshot({path:path.join(FOTOS,'hilfen-'+n+'.png')}):null,strich:(l,q)=>page.evaluate(([l,q])=>window.strich(l,q),[l,q||{}]),tippe:p=>page.evaluate(p=>window.strich([p]),p),dinge:a=>page.evaluate(a=>[...window.__sz.tafel.dok.dinge.values()].filter(x=>!a||x.a===a||x.e===a).map(({_z,_l,...x})=>x),a),punkte:i=>page.evaluate(i=>window.TBA_SKIZZE_KERN.punkteVon(window.__sz.tafel.dok.dinge.get(i)).map(p=>p.slice(0,2)),i),meldung:()=>page.locator('[data-meldung]').innerText(),schild:()=>page.evaluate(()=>window.__schild),
    form:async(was,wert)=>{await page.click('.sz-dock [data-w=form], .sz-dock [data-stift=form]');if(await page.locator('.sz-formen').count()===0)await page.click('.sz-dock [data-stift=form]');await page.click('.sz-blase [data-'+was+'='+wert+']')},hilfe:async was=>{await page.click('[data-massstab]');await page.click('.sz-blase [data-'+was+']')},feder:()=>page.evaluate(()=>{const b=document.querySelector('.sz-dock [data-stift=feder],.sz-dock [data-stift]');b.click()})};
  return t;
}
const nah=(a,b,d=.6,was='')=>assert.ok(Math.abs(a-b)<=d,was+' '+a+' statt '+b),inh=l=>Math.abs(l.reduce((s,p,i)=>{const q=l[(i+1)%l.length];return s+p[0]*q[1]-q[0]*p[1]},0)/2);

test('Füllen: Mit der Hand umrandet, in die Mitte getippt; eine offene Stelle wird gezeigt und auf Wunsch geschlossen',async()=>{
  const t=await seite([],{massstab:0,sicht:[0,0,200,140]}),{page}=t;
  try{
    await t.feder();await t.strich([[40,40],[120,41],[119,90]]);await t.strich([[119.5,90],[41,89],[40,40.6]]);await t.form('fuell','voll');assert.match(await t.meldung(),/In eine umrandete Fläche tippen/);await t.tippe([80,60]);let f=await t.dinge('f');assert.equal(f.length,1);assert.equal(f[0].o,1);assert.equal(f[0].q,undefined);const l=await t.punkte(f[0].i);nah(inh(l),79.3*49.4,90);assert.ok(l.length<60);await page.waitForTimeout(120);await t.foto('voll');
    // Noch einmal: dieselbe Stelle, jetzt schraffiert; noch einmal dreht die Schraffur. Es bleibt eine Fläche.
    await t.form('fuell','s');await t.tippe([60,70]);f=await t.dinge('f');assert.deepEqual([f.length,f[0].mu,f[0].mw],[1,'s',undefined]);await t.tippe([60,70]);f=await t.dinge('f');assert.deepEqual([f.length,f[0].mw],[1,135]);await page.waitForTimeout(100);await t.foto('schraffur');
    // Eine Lücke von acht Millimetern
    await t.feder();await t.strich([[140,40],[180,40],[180,90],[140,90],[140,56]]);await t.form('form','fuellen');await t.tippe([160,70]);assert.match(await t.meldung(),/Hier ist die Linie offen\.\s*Trotzdem füllen/);assert.equal((await t.dinge('f')).length,1);const ring=await page.locator('.sz-luecke').boundingBox(),soll=await page.evaluate(()=>window.am([140,48]));nah(ring.x+17,soll[0],16,'die Lücke');nah(ring.y+17,soll[1],30,'die Lücke');await t.foto('luecke');
    await page.click('[data-meldung] button');f=await t.dinge('f');assert.equal(f.length,2);nah(inh(await t.punkte(f[1].i)),40*50,70);assert.equal(await page.locator('.sz-luecke').count(),0);await t.tippe([10,10]);assert.match(await t.meldung(),/schließt sich keine Linie/);assert.equal((await t.dinge('f')).length,2);
    await page.click('[data-undo]');assert.equal((await t.dinge('f')).length,1);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Füllen im Plan: ein Raum mit seinen Quadratmetern, bis an die Türöffnung oder dahinter; die Wand als geschnittene Fläche',async()=>{
  // Ein gezeichneter Plan aus Doppellinien: zwei Räume mit einer offenen Tür von einem Meter, 1:100
  const linie=(i,a,b)=>['+',{i,a:'g',form:'linie',b:'b0',c:'#1b1c1e',g:.35,p:K.packe([[...a,.5,0],[...b,.5,0]],8)}],r=(v,x0,y0,x1,y1)=>[linie(v+1,[x0,y0],[x1,y0]),linie(v+2,[x1,y0],[x1,y1]),linie(v+3,[x1,y1],[x0,y1]),linie(v+4,[x0,y1],[x0,y0])];
  const t=await seite([...r('a',50,50,153,103),...r('i',53,53,150,100),linie('m1',[100,53],[100,70]),linie('m2',[101.15,53],[101.15,70]),linie('m3',[100,70],[101.15,70]),linie('n1',[100,80],[100,100]),linie('n2',[101.15,80],[101.15,100]),linie('n3',[100,80],[101.15,80])]),{page}=t;
  try{
    await page.click('.sz-dock [data-w=form], .sz-dock [data-stift=form]');if(await page.locator('.sz-formen').count()===0)await page.click('.sz-dock [data-stift=form]');await page.waitForTimeout(120);await t.foto('formen');await page.click('.sz-blase [data-fuell=ton]');await t.tippe([75,75]);let f=await t.dinge('f');assert.equal(f.length,1);assert.match(await t.meldung(),/Gefüllt bis an die Öffnungen\.\s*Auch dahinter/);nah(f[0].fl/100,4.7*4.7,.25,'Quadratmeter des linken Raums');assert.equal(f[0].q,1);await page.waitForTimeout(120);await t.foto('raum');await page.click('[data-meldung] button');f=await t.dinge('f');assert.equal(f.length,1,'statt des einen Raums beide');nah(f[0].fl/100,9.7*4.7-.115*3.7,.3,'beide Räume');
    await page.click('[data-undo]');await t.form('fuell','voll');await t.tippe([51.5,75]);f=await t.dinge('f');assert.equal(f.length,1);assert.equal(f[0].lo.length,1,'die Wand ist ein Ring');assert.equal(await page.evaluate(i=>window.TBA_SKIZZE_KERN.getroffen(window.__sz.tafel.dok.dinge.get(i),[75,75],0),f[0].i),false);await page.waitForTimeout(120);await t.foto('wand');assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Füllen im gebauten Grundriss: Es gilt der genaue Umriss des Raums, seine Zahl steht nur einmal da; ein Strich darin teilt die Fläche',async()=>{
  const t=await seite([...EG,wand('i1',[11,88.18],[11,95.82],.115)]),{page}=t,raum=()=>page.evaluate(()=>window.TBA_SKIZZE_BAUTEILE.gerechnet(window.__sz.tafel.dok,'b0').raeume.raeume.map(r=>r.flaeche));
  try{
    await t.form('fuell','ton');await t.tippe(R.zuPapier(X,[8,90]));let f=await t.dinge('f');assert.equal(f.length,1);nah(f[0].fl/100,Math.max(...await raum()),.01);nah(inh(await t.punkte(f[0].i))/100,f[0].fl/100,.01);assert.equal(f[0].q,undefined,'die Quadratmeter stehen schon im Raum');
    await t.feder();await t.strich([R.zuPapier(X,[11.1,92]),R.zuPapier(X,[16.75,92])]);await t.form('fuell','ton');await t.tippe(R.zuPapier(X,[14,94]));f=await t.dinge('f');assert.equal(f.length,2);assert.ok(f[1].fl/100<22&&f[1].fl/100>19,'nur der halbe Raum: '+f[1].fl/100);assert.equal(f[1].q,1);await page.waitForTimeout(120);await t.foto('gebaut');assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Symmetrie: Jeder Strich entsteht auf beiden Seiten, auch beim Radieren und beim Bauen; die Achse rastet in der Hausmitte ein',async()=>{
  const t=await seite(EG),{page}=t;
  try{
    await page.click('[data-massstab]');await page.waitForTimeout(120);await t.foto('massstab');await page.click('.sz-blase [data-achse]');assert.equal(await page.locator('.sz-achse').count(),1);let a=await page.evaluate(()=>window.__sz.tafel.achse);const m=R.zuPapier(X,[11,92]);nah(a.p[0],m[0],.01,'in der Mitte des Hauses');
    await t.feder();const p0=R.zuPapier(X,[6,87]),q0=R.zuPapier(X,[9,86.5]);await t.strich([p0,q0]);let s=await t.dinge('s');assert.equal(s.length,2);const l=await t.punkte(s[0].i),r=await t.punkte(s[1].i);l.forEach((p,i)=>{nah(p[0]+r[i][0],2*m[0],.02);nah(p[1],r[i][1],.02)});await t.foto('achse');await page.click('[data-undo]');assert.equal((await t.dinge('s')).length,0,'ein Schritt');await page.click('[data-redo]');
    await page.click('.sz-dock [data-w=radierer], .sz-dock [data-stift=radierer]');await t.strich([[p0[0]-4,p0[1]],[q0[0]+4,q0[1]]]);s=await t.dinge('s');assert.equal(s.length,0,'der Radierer nimmt beide');
    // Bauen: eine Innenwand links, ein Fenster in der Südwand; beides steht auch rechts
    await page.keyboard.press('b');await page.click('.sz-bauwahl [data-modus=wand]');if(await page.locator('.sz-womit [data-opt=innenwand][aria-pressed=true]').count()===0)await page.click('.sz-womit [data-opt=innenwand]');await t.strich([R.zuPapier(X,[8,88.2]),R.zuPapier(X,[8,95.7])]);let w=await t.dinge('wand');assert.equal(w.length,6);const xs=w.slice(4).map(x=>x.ax[0]);nah(xs[0]+xs[1],2*m[0],.1);
    await page.click('.sz-bauwahl [data-modus=fenster]');await t.tippe(R.zuPapier(X,[7,88.18]));let o=await t.dinge('oeffnung');assert.equal(o.length,2);nah(o[0].x+o[0].w/2+o[1].x+o[1].w/2,2*m[0],.1);assert.equal(o[0].an,o[1].an,'in derselben Wand, die über die Achse reicht');await page.waitForTimeout(150);await t.foto('achse-haus');
    // Achse verschieben und drehen
    const g=await page.locator('.sz-achse [data-schieben]').boundingBox();await page.mouse.move(g.x+20,g.y+20);await page.mouse.down();await page.mouse.move(g.x+80,g.y+20,{steps:5});await page.mouse.up();a=await page.evaluate(()=>window.__sz.tafel.achse);assert.ok(a.p[0]>m[0]+3);const h=await page.locator('.sz-achse [data-schieben]').boundingBox();await page.mouse.move(h.x+20,h.y+20);await page.mouse.down();await page.mouse.move(h.x-36,h.y+20,{steps:6});await page.mouse.up();a=await page.evaluate(()=>window.__sz.tafel.achse);nah(a.p[0],m[0],.01,'rastet wieder ein');
    await page.click('.sz-achse [data-drehen]');a=await page.evaluate(()=>window.__sz.tafel.achse);nah(Math.abs(Math.sin(a.w)),0,1e-6);await page.click('.sz-achse [data-aus]');assert.equal(await page.evaluate(()=>window.__sz.tafel.achse),null);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Lineal: Ein Strich an der Kante wird gerade und nennt seine Länge; verschieben, drehen, weglegen',async()=>{
  const t=await seite([],{sicht:[0,0,200,140]}),{page}=t;
  try{
    await t.hilfe('lineal');const e=await page.locator('.sz-lineal').boundingBox(),oben=e.y;assert.ok(e.width>1200);await t.feder();
    // Zittrig und bis zu vier Bildpunkte neben der Kante gezogen
    const zu=(x,y)=>page.evaluate(([x,y])=>{const r=document.querySelector('.sz-nass').getBoundingClientRect();return window.__sz.tafel.welt(x-r.left,y-r.top)},[x,y]);await t.strich([await zu(300,oben-3),await zu(420,oben-6),await zu(560,oben-1),await zu(700,oben-5)]);let s=await t.dinge('s');assert.equal(s.length,1);const l=await t.punkte(s[0].i),y=l.map(p=>p[1]);assert.ok(Math.max(...y)-Math.min(...y)<.05,'gerade: '+y);const z=await page.evaluate(()=>window.__sz.tafel.sicht.z);nah(K.abstand(l[0],l.at(-1)),400/z,.6);assert.match(await t.schild(),/ m · 0°/);await t.foto('lineal');
    // Weiter weg vom Lineal zeichnet die Hand frei.
    await t.strich([await zu(300,oben-90),await zu(420,oben-120),await zu(560,oben-80)]);s=await t.dinge('s');const f=(await t.punkte(s[1].i)).map(p=>p[1]);assert.ok(Math.max(...f)-Math.min(...f)>3);
    // Verschieben mit dem Finger, drehen am Griff: es rastet alle 45 Grad ein.
    const fass=(a,b,art='touch')=>page.evaluate(async([a,b,art])=>{const z=document.elementFromPoint(...a),n=z.closest('.sz-lineal'),ev=(t,p)=>(t==='pointerdown'?z:n).dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:9,pointerType:art,clientX:p[0],clientY:p[1],buttons:t==='pointerup'?0:1}));n.setPointerCapture=()=>{};ev('pointerdown',a);for(let i=1;i<=8;i++)ev('pointermove',[a[0]+(b[0]-a[0])*i/8,a[1]+(b[1]-a[1])*i/8]);ev('pointerup',b);await new Promise(r=>requestAnimationFrame(r))},[a,b,art]);
    await fass([300,oben+39],[300,oben+99]);nah((await page.locator('.sz-lineal').boundingBox()).y,oben+60,1);const d=await page.locator('.sz-lineal [data-drehen]').boundingBox(),m=await page.locator('.sz-lineal output').boundingBox(),c=[590,m.y+m.height/2];await fass([d.x+19,d.y+18],[c[0]-35,c[1]+33]);assert.equal(await page.locator('.sz-lineal output').innerText(),'45°');await t.foto('lineal-45');
    await page.click('.sz-lineal [data-drehen]');assert.equal(await page.locator('.sz-lineal output').innerText(),'0°','ein Tippen legt es gerade');await page.click('.sz-lineal [data-aus]');assert.equal(await page.locator('.sz-lineal').count(),0);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Spiegeln: eine Auswahl an Ort und Stelle und als Kopie daneben, mit gemeinsamer Wand; ein Schritt zurück nimmt alles mit',async()=>{
  const w=G.ausUmriss([[5,88],[11,88],[11,96],[5,96]],.24).map((q,i)=>wand('w'+i,q.a,q.b,.24)),t=await seite([...w,['+',{i:'t',a:'e',e:'oeffnung',art:'tuer',an:'w0',b:'b0',...R.oeffDing(X,{a:[5,88.12],b:[11,88.12],s:.24},1.5,1.01),bh:0,hh:2.13,au:1}],['+',{i:'k',a:'k',b:'b0',k:'bett2',x:60,y:60,w:20,v:20,c:'#1b1c1e',g:.22}]]),{page}=t;
  try{
    await page.click('.sz-dock [data-w=lasso], .sz-dock [data-stift=lasso]');await page.evaluate(()=>{const t=window.__sz.tafel;t.waehle([...t.dok.dinge.keys()])});await page.click('.sz-auswahl [data-spiegeln]');await t.foto('spiegeln');await page.click('.sz-blase [data-sp=neben]');let e=await t.dinge('wand');assert.equal(e.length,5,'zwei Wände länger, eine neu, die gemeinsame bleibt eine');const raeume=await page.evaluate(()=>{const t=window.__sz.tafel;return window.TBA_SKIZZE_BAUTEILE.gerechnet(t.dok,'b0').raeume.raeume.map(r=>r.flaeche)});assert.equal(raeume.length,2);nah(raeume[0],raeume[1],.05);assert.equal((await t.dinge('oeffnung')).length,2);assert.equal((await t.dinge('k')).length,2);await page.waitForTimeout(150);await t.foto('daneben');await page.click('[data-undo]');assert.equal((await t.dinge()).length,6);
    await page.evaluate(()=>window.__sz.tafel.waehle(['k']));await page.click('.sz-auswahl [data-spiegeln]');await page.click('.sz-blase [data-sp=lr]');const k=(await t.dinge('k'))[0];assert.equal(k.s,1);nah(k.x,60,.01);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});
