// Chromium: Bauen mit Worten im Skizzenbuch (23.12.2026). Tippen oder sprechen; aus dem Satz werden Wände, Räume, Fenster, Türen und Baukörper, als ein
// Schritt, der sich zurücknehmen lässt; was die KI vom Blatt erfährt; was nicht geht, steht als Satz da. Die Antworten der KI sind hier vorgegeben.
// Alles erfunden. Supabase im Speicher nachgebaut, three.js aus node_modules, WebGL mit SwiftShader. Kein Netz, keine Produktion. FOTOS=<Ordner> für Bilder.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url)),require=createRequire(import.meta.url),K=require('../../machbarkeit-kern.js');
const paket=n=>{for(const o of [root,process.env.NODE_PATH||'',path.dirname(path.dirname(require.resolve('playwright/package.json')))]){const p=path.join(o,o.endsWith('node_modules')?'':'node_modules',n);if(o&&fs.existsSync(p))return p}return path.dirname(require.resolve(n+'/package.json'))};
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const file=path.join(root,p);if(!file.startsWith(root)){res.writeHead(403);res.end();return}fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)})}).listen(0);
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});test.after(async()=>{await browser.close();server.close()});
const FOTOS=process.env.FOTOS,ICH='11111111-1111-4111-8111-111111111111',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',S='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const F=(id,art,p,o={})=>({id,art,name:'',von:'gezeichnet',p,...o}),kasten=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]],Z=(id,art,wert,zahl,gilt='alle')=>({id,art,wert,zahl,gilt,stand:'bestaetigt',von:'ki',quelle:{name:'Bebauungsplan.pdf',seite:2,ziffer:'1.2',zitat:wert}});
const studie={id:S,project_id:P,titel:'Machbarkeit Haus am Hang',archiviert:false,server_revision:1,updated_at:'2026-12-22T09:00:00Z',state:K.normal({...K.LEER(),grundlage:{land:'BY',nord:0,breite:48.1,blick:180,gelaende:0},flaechen:[F('s','strasse',kasten(-6,34,66,42),{name:'Bergstraße'}),F('g1','grundstueck',kasten(0,0,30,34),{name:'101'}),F('g2','grundstueck',kasten(30,0,60,34),{name:'102'}),F('b1','baufenster',kasten(5,9,24,29),{name:'BF 1'}),F('b2','baufenster',kasten(36,9,55,29),{name:'BF 2'})],festsetzungen:[Z('r2','grz','0,4',.4),Z('r3','gfz','1,2',1.2),Z('r6','vollgeschosse','III',3),Z('r8','dachform','Satteldach',null),Z('r9','neigung','30 bis 45°',null)]})};
const grund={office_members:[{user_id:ICH,display_name:'Anna Beispiel',role:'member',is_active:true}],office_projects:[{id:P,number:'2701',name:'Haus am Hang',status:'aktiv',projektleiter_id:null}],office_project_members:[{project_id:P,user_id:ICH}],minds_work_folders:[],minds_work_files:[],office_ausgaben:[],office_pages_plaene:[],office_pages_plan_indizes:[],office_skizzen:[],office_skizze_schritte:[],office_aufbauten:[],office_machbarkeiten:[studie]};
async function seite({db={},adresse='',viewport={width:1180,height:820},antworten=[],gesprochen='Zwei Fenster nach Süden'}={}){
  const ctx=await browser.newContext({viewport,deviceScaleFactor:1,hasTouch:true,isMobile:true,timezoneId:'Europe/Berlin',locale:'de-DE',permissions:['microphone']}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));let gehoert=0;
  await page.route(/cdn\.jsdelivr\.net/,r=>{const u=new URL(r.request().url()).pathname,js=b=>r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:b});if(u.includes('@supabase'))return js(fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8'));const m=/\/three@[\d.]+\/(.+)$/.exec(u);if(m){const f=path.join(paket('three'),m[1]);if(fs.existsSync(f))return js(fs.readFileSync(f))}return r.abort()});
  await page.route(/supabase\.co/,r=>/isabella-transcribe/.test(r.request().url())?(gehoert++,r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'},body:JSON.stringify({text:gesprochen})})):r.abort());
  await page.addInitScript(({db,antworten})=>{window.__db0=db;for(const k of ['gezeigt','stift'])localStorage.setItem('tba-skizze-'+k,'true');window.__antworten=antworten;window.__fragen=[];
    window.__fakeFn={'office-skizzen-ai':async b=>{window.__fragen.push(b);await new Promise(r=>setTimeout(r,60));const a=window.__antworten.shift();return a?.fehler?{data:null,error:{context:{json:async()=>({error:a.fehler})}}}:{data:{result:{anweisungen:a?.tun||[],antwort:a?.antwort||''}},error:null}}};
    let T,M;Object.defineProperty(window,'TBA_SKIZZE_TISCH',{configurable:true,get:()=>T,set:v=>{T={...v,oeffne:async o=>window.__sz=await v.oeffne(o)}}});Object.defineProperty(window,'TBA_MB_3D',{configurable:true,get:()=>M,set:v=>{M={...v,einrichten:async(...a)=>window.__modell=await v.einrichten(...a)}}});
  },{db:{...grund,...db},antworten});
  await page.goto(`http://localhost:${server.address().port}/skizzenbuch.html?projekt=${P}${adresse}`);
  const t={ctx,page,fehler,gehoert:()=>gehoert,foto:n=>FOTOS?page.screenshot({path:path.join(FOTOS,'sagen-'+n+'.png')}):null,fragen:()=>page.evaluate(()=>window.__fragen),meldung:()=>page.locator('.sz-sagen-antwort').innerText(),
    blatt:async()=>{await page.click('[data-start=blatt]');await page.waitForFunction(()=>window.__sz?.tafel&&document.querySelector('.sz-tisch.da'));await page.keyboard.press('b');await page.click('[data-sagen]')},
    lage:async()=>{await page.waitForFunction(()=>window.__sz?.tafel&&window.TBA_SKIZZE_RAUM.grund(window.__sz.tafel.dok)?.art==='lage'&&document.querySelector('.sz-tisch.da'));await page.evaluate(()=>{const s=document.querySelector('.sz-geraete [data-geraet=bau]');if(s?.getAttribute('aria-checked')!=='true'&&s?.getAttribute('aria-pressed')!=='true')s?.click()});await page.locator('.sz-bauwahl [data-sagen]').click()},
    antwort:a=>page.evaluate(a=>{window.__antworten.push(a)},a),sag:async(w,{weg='enter'}={})=>{const n=(await t.fragen()).length;await page.fill('.sz-sagen [data-worte]',w);if(weg==='enter')await page.press('.sz-sagen [data-worte]','Enter');else await page.click('.sz-sagen [data-los]');await page.waitForFunction(n=>window.__fragen.length>n,n);await page.waitForFunction(()=>!document.querySelector('.sz-sagen').classList.contains('laeuft'))},
    schritte:()=>page.evaluate(()=>window.__db.office_skizze_schritte.length),bau:()=>page.evaluate(()=>{const R=window.TBA_SKIZZE_RAUM,t=window.__sz.tafel,x=R.grund(t.dok);if(!x)return {waende:[],oeffnungen:[],massstab:0};const w=R.waende(t.dok,x,t.blatt),G=window.TBA_SKIZZE_GRUNDRISS;return {massstab:t.dok.seite.massstab,waende:w,oeffnungen:R.oeffnungen(t.dok,x,t.blatt,w),decken:R.decken(t.dok,x,t.blatt).length,raeume:G.raeume(w).raeume.map(q=>+q.flaeche.toFixed(1)).sort((a,b)=>a-b),namen:[...t.dok.dinge.values()].filter(q=>q.e==='raum').map(q=>q.t).sort(),blaetter:t.dok.blaetter.map(q=>q.name)}}),
    haeuser:()=>page.evaluate(()=>{const R=window.TBA_SKIZZE_RAUM,t=window.__sz.tafel,x=R.grund(t.dok);return R.bauten(t.dok,t.blatt).map(h=>({...R.mass(x,h),g:h.g,dach:h.dach,n:h.n,t:h.t,i:h.i}))})};
  return t;
}
const nah=(a,b,d=.03,was='')=>assert.ok(Math.abs(a-b)<=d,was+' '+a+' statt '+b),leer=null;
const HAUS={antwort:'Ein Haus mit 12 × 8 m: Wohnen, Schlafen, Bad und Flur.',tun:[{tun:'haus',breite:12,tiefe:8,winkel_breite:leer,winkel_tiefe:leer,name:'Haus'},{tun:'teile',raum:'Haus',ab:'West',bei:6.5,name:'Wohnen',rest:'Rest'},{tun:'teile',raum:'Rest',ab:'Süd',bei:3.5,name:'Schlafen',rest:'Rest'},{tun:'teile',raum:'Rest',ab:'Ost',bei:2,name:'Bad',rest:'Flur'},{tun:'tuer',raum:'Wohnen',zu:'Flur',wand:leer,seite:leer,breite:leer,hoehe:leer},{tun:'tuer',raum:'Flur',zu:'außen',wand:leer,seite:leer,breite:leer,hoehe:leer},{tun:'fenster',raum:'Wohnen',wand:leer,seite:'Süd',anzahl:2,breite:2.01,hoehe:2.26,bruestung:0}]};

test('Aus einem Satz ein Grundriss: ein Schritt, der sich zurücknehmen lässt; danach weiter mit Worten und mit der Hand',async()=>{
  const t=await seite({db:{office_machbarkeiten:[]},antworten:[HAUS]}),{page}=t;
  try{
    await t.blatt();assert.equal(await page.locator('.sz-sagen').isVisible(),true);assert.equal(await page.getAttribute('.sz-sagen [data-worte]','placeholder'),'Was soll entstehen?');assert.deepEqual(await page.locator('.sz-sagen [data-b]').allInnerTexts(),['Haus 12 × 8 m']);assert.equal(await page.isDisabled('.sz-sagen [data-los]'),true);await t.foto('leer');
    await t.sag('Haus 12 mal 8, links Wohnen, rechts Schlafen, Bad und Flur, zwei bodentiefe Fenster nach Süden');let b=await t.bau();assert.equal(b.massstab,100,'jetzt kennt das Blatt Meter');assert.deepEqual([b.waende.length,b.raeume.length,b.oeffnungen.length],[7,4,4]);assert.deepEqual(b.namen,['Bad','Flur','Schlafen','Wohnen']);nah(b.raeume.at(-1),6.5*7.08,.06);
    assert.match(await t.meldung(),/^Ein Haus mit 12 × 8 m: Wohnen, Schlafen, Bad und Flur\.\s*Rückgängig$/);assert.equal(await page.inputValue('.sz-sagen [data-worte]'),'');await page.waitForTimeout(400);await t.foto('haus');
    // Es passt ganz auf den Bildschirm und liegt nicht unter den Leisten.
    const r=await page.evaluate(()=>{const s=window.__sz.tafel,K=window.TBA_SKIZZE_KERN;let k=K.leer();for(const x of s.dok.dinge.values())if(x.e==='wand')k=K.vereint(k,K.ausmass(x));const a=s.schirm([k[0],k[1]]),b=s.schirm([k[2],k[3]]);return {oben:a[1],unten:b[1],leiste:document.querySelector('.sz-sagen').getBoundingClientRect().top,breit:(b[0]-a[0])/s.breite,modell:!!document.querySelector('.mit-raum')}});assert.ok(r.oben>50&&r.unten<r.leiste,JSON.stringify(r));
    // Auch neben dem Modell, das sich erst danach öffnet, so groß wie möglich: ringsum bleiben drei Meter.
    assert.ok(r.modell&&r.breit>.55,JSON.stringify(r));
    // Ein Schritt zurück, und alles ist weg; einer vor, und es ist wieder da.
    await page.click('.sz-sagen-antwort [data-rueck]');b=await t.bau();assert.equal(await page.locator('.sz-sagen-antwort').isVisible(),false);assert.deepEqual([b.waende.length,b.oeffnungen.length,b.namen.length],[0,0,0]);await page.click('[data-redo]');b=await t.bau();assert.equal(b.waende.length,7);
    // Weiter: Die KI erfährt, was dasteht, was gewählt ist und worum es eben ging. Eine Wand wandert, ein Fenster geht mit, ein Name ändert sich.
    await t.antwort({antwort:'Das Wohnzimmer ist jetzt 7 m breit, und das Schlafzimmer heißt Atelier.',tun:[{tun:'schiebe',wand:'W5',um:.5,nach:'Ost'},{tun:'nenne',raum:'Schlafen',name:'Atelier'},{tun:'decke'}]});await t.sag('Mach das Wohnzimmer einen halben Meter breiter, nenn Schlafen Atelier und leg die Decke',{weg:'knopf'});
    const f=(await t.fragen())[1];assert.equal(f.action,'bauen');assert.match(f.skizze_id,/^[0-9a-f-]{36}$/);assert.equal(f.stand.blatt,'Grundriss');assert.deepEqual(f.stand.haus,{breite:12,tiefe:8});assert.deepEqual(f.stand.vorher,[{auftrag:'Haus 12 mal 8, links Wohnen, rechts Schlafen, Bad und Flur, zwei bodentiefe Fenster nach Süden',antwort:HAUS.antwort}]);assert.ok(f.stand.aufbauten.aussen.length>2);assert.doesNotMatch(JSON.stringify(f),/Beispiel|Hang|2701/,'weder Namen von Personen noch das Projekt');
    b=await t.bau();nah(b.raeume.at(-1),7*7.08,.06);assert.deepEqual(b.namen,['Atelier','Bad','Flur','Wohnen']);assert.equal(b.decken,1);assert.equal(await page.locator('.sz-sagen [data-b]').count(),0,'solange die Antwort dasteht, keine Vorschläge');await page.click('[data-undo]');b=await t.bau();assert.deepEqual(await page.locator('.sz-sagen [data-b]').allInnerTexts(),['Zwei Fenster nach Süden','Treppe','Satteldach','Maßketten'],'vorgeschlagen wird, was noch fehlt');nah(b.raeume.at(-1),6.5*7.08,.06);assert.equal(b.decken,0);
    assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Sprechen: antippen, sagen, noch einmal antippen; das Gesagte steht da und wird gezeichnet',{skip:process.env.SAFARI&&'WebKit hat hier kein erfundenes Mikrofon'},async()=>{
  const t=await seite({db:{office_machbarkeiten:[]},antworten:[{antwort:'Zwei Fenster nach Süden.',tun:[{tun:'haus',breite:10,tiefe:8,winkel_breite:leer,winkel_tiefe:leer,name:leer},{tun:'fenster',raum:leer,wand:leer,seite:'Süd',anzahl:2,breite:leer,hoehe:leer,bruestung:leer}]}]}),{page}=t;
  try{
    await t.blatt();await page.click('.sz-sagen [data-sprich]');await page.locator('.sz-sagen.hoert').waitFor();assert.match(await page.getAttribute('.sz-sagen [data-worte]','placeholder'),/^Ich höre zu/);assert.equal(await page.getAttribute('.sz-sagen [data-sprich]','aria-pressed'),'true');await t.foto('hoert');await page.waitForTimeout(1300);await page.click('.sz-sagen [data-sprich]');
    await page.waitForFunction(()=>window.__fragen.length===1&&!document.querySelector('.sz-sagen').classList.contains('laeuft'));assert.equal((await t.fragen())[0].worte,'Zwei Fenster nach Süden');assert.equal(t.gehoert(),1);const b=await t.bau();assert.deepEqual([b.waende.length,b.oeffnungen.length],[4,2]);assert.match(await t.meldung(),/^Zwei Fenster nach Süden\./);
    // Zwei Außenwände schauen nach Süden? Nein, eine; und die Fenster sitzen in ihr, gleichmäßig verteilt.
    const an=new Set(b.oeffnungen.map(o=>o.an));assert.equal(an.size,1);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Was nicht geht, steht als Satz da; der Satz bleibt stehen, wenn das Netz fehlt; nichts wird halb gezeichnet',async()=>{
  const t=await seite({db:{office_machbarkeiten:[]},antworten:[{antwort:'Wie groß soll das Haus sein?',tun:[]},{fehler:'ai_quota_exhausted'},{antwort:'Fertig.',tun:[{tun:'fenster',raum:'Küche',wand:leer,seite:leer,anzahl:1,breite:leer,hoehe:leer,bruestung:leer}]}]}),{page}=t;
  try{
    await t.blatt();await t.sag('Ein Haus');assert.equal(await t.meldung(),'Wie groß soll das Haus sein?');assert.equal((await t.bau()).waende.length,0);assert.equal((await t.bau()).massstab,0,'gefragt, nicht gezeichnet');
    await t.sag('12 mal 8');assert.match(await t.meldung(),/Guthaben der KI ist aufgebraucht\. Zeichnen geht wie immer/);assert.equal(await page.inputValue('.sz-sagen [data-worte]'),'12 mal 8','der Satz bleibt zum Wiederholen');
    await t.sag('Ein Fenster in die Küche');assert.equal(await t.meldung(),'Den Raum «Küche» gibt es nicht.','kein «Fertig.», wenn nichts geschah');
    // Escape schließt die Zeile; mit einem anderen Werkzeug ist sie weg und kommt mit «Bauen» wieder.
    await page.focus('.sz-sagen [data-worte]');await page.keyboard.press('Escape');assert.equal(await page.locator('.sz-sagen').isVisible(),false);await page.click('[data-sagen]');assert.equal(await page.locator('.sz-sagen').isVisible(),true);await page.evaluate(()=>document.activeElement.blur());await page.keyboard.press('p');assert.equal(await page.locator('.sz-sagen').isVisible(),false);await page.keyboard.press('b');assert.equal(await page.locator('.sz-sagen').isVisible(),true);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Im Lageplan entstehen Baukörper: ins Baufenster, so hoch wie zulässig, daneben; ändern; und von dort zum Grundriss',async()=>{
  const k={tun:'koerper',laenge:18,breite:12,geschosse:leer,dach:leer,neigung:leer,name:leer,in:leer,neben:leer,seite:leer,abstand:leer,laengs:leer},t=await seite({adresse:'&lageplan='+S,antworten:[{antwort:'Zwei Häuser, je 18 × 12 m, eines in jedem Baufenster.',tun:[k,{...k,in:'BF 2',seite:'Süd'}]}]}),{page}=t;
  try{
    await t.lage();assert.deepEqual(await page.locator('.sz-sagen [data-b]').allInnerTexts(),['Haus 18 × 12 m']);await page.waitForFunction(()=>!!window.__sz);await t.sag('Zwei Häuser, je 18 mal 12, eines in jedem Baufenster, das rechte ganz im Süden');
    const f=(await t.fragen())[0].stand;assert.equal(f.blatt,'Lageplan');assert.deepEqual(f.felder.map(q=>[q.art,q.name]),[['Grundstück','101'],['Grundstück','102'],['Baufenster','BF 1'],['Baufenster','BF 2']]);assert.deepEqual(f.koerper,[]);
    let h=await t.haeuser();assert.equal(h.length,2);assert.deepEqual(h.map(q=>q.t),['A','B']);const s=h.map(q=>{const w=Math.abs(Math.cos(q.w))>.7;return {b:w?q.l:q.b,t:w?q.b:q.l,x:q.x,y:q.y}});assert.ok(s[0].x-s[0].b/2>4.98&&s[0].x+s[0].b/2<24.02&&s[0].y-s[0].t/2>8.98&&s[0].y+s[0].t/2<29.02,'im ersten Baufenster');nah(s[1].y-s[1].t/2,9,.03,'an der südlichen Baugrenze');
    assert.deepEqual(h.map(q=>q.dach),['sattel','sattel'],'das Dach nach dem Bebauungsplan');assert.deepEqual(h.map(q=>q.g),[2,2],'so viele Geschosse, wie die Abstandsflächen hier erlauben');await page.waitForFunction(()=>window.__modell?.zustand().eigene===2,null,{timeout:30000});assert.equal(await page.locator('.sz-bau').isVisible(),true,'das letzte ist gewählt');await t.foto('lageplan');
    // Ändern, mit dem, was gewählt ist; dann der Grundriss auf einem eigenen Blatt
    await t.antwort({antwort:'Haus B hat jetzt ein Geschoss und ein Walmdach.',tun:[{tun:'koerper_aendere',koerper:'K2',laenge:leer,breite:leer,geschosse:1,dach:'walm',neigung:leer,name:leer}]});await t.sag('Dieses hier mit einem Geschoss und Walmdach');assert.equal((await t.fragen())[1].stand.gewaehlt,'K2');h=await t.haeuser();assert.deepEqual(h.map(q=>[q.g,q.dach]),[[2,'sattel'],[1,'walm']]);assert.ok(h[1].n>=30,'mit einer Neigung, die der Plan erlaubt');
    await t.antwort({antwort:'Der Grundriss von Haus A steht auf einem eigenen Blatt.',tun:[{tun:'grundriss',koerper:'A'}]});await t.sag('Zeichne den Grundriss von A');const b=await t.bau();assert.deepEqual(b.blaetter,['Blatt 1','EG']);assert.equal(b.waende.length,4);assert.match(await t.meldung(),/eigenen Blatt/);
    // Auf dem neuen Blatt geht es um Räume.
    await t.antwort({antwort:'Der Raum links ist die Praxis.',tun:[{tun:'teile',raum:'R1',ab:'West',bei:5,name:'Praxis',rest:leer}]});await t.sag('Links die Praxis, fünf Meter');const g=(await t.fragen())[3].stand;assert.equal(g.blatt,'Grundriss');assert.equal(g.vorher.length,1,'der letzte Auftrag gehört noch dazu, ältere vom anderen Blatt nicht');assert.equal((await t.bau()).raeume.length,2);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Am Telefon: die Zeile passt, nichts liegt übereinander, und die Tastatur vergrößert nichts',async()=>{
  const t=await seite({db:{office_machbarkeiten:[]},viewport:{width:390,height:844},antworten:[HAUS]}),{page}=t;
  try{
    await t.blatt();await t.sag('Haus 12 mal 8');await page.waitForTimeout(500);await t.foto('telefon');const k=await page.evaluate(()=>{const q=s=>{const e=document.querySelector(s),r=e?.getBoundingClientRect();return r&&r.width?{l:r.left,r:r.right,o:r.top,u:r.bottom}:null};return {sagen:q('.sz-sagen'),bau:q('.sz-bauwahl'),dock:q('.sz-dock'),antwort:q('.sz-sagen-antwort'),knopf:q('[data-sagen]'),schrift:parseFloat(getComputedStyle(document.querySelector('.sz-sagen input')).fontSize),breit:document.documentElement.scrollWidth,ziele:[...document.querySelectorAll('.sz-sagen button')].filter(b=>b.offsetWidth).map(b=>Math.min(b.offsetWidth,b.offsetHeight))}});
    assert.ok(k.sagen.l>=0&&k.sagen.r<=390);assert.equal(k.bau,null,'die Zeile steht an der Stelle der Bauteile');assert.ok(k.sagen.u<=k.dock.o+1,JSON.stringify(k));assert.ok(k.antwort&&k.antwort.l>=8&&k.antwort.r<=382,'die Antwort steht über der Zeile');assert.ok(k.schrift>=16,'sonst vergrößert das iPhone die Seite');assert.equal(k.breit,390);assert.ok(Math.min(...k.ziele)>=36,'Ziele: '+k.ziele);
    // Was entstand, ist ganz zu sehen: unter der oberen Leiste und über der Antwort.
    const r=await page.evaluate(()=>{const s=window.__sz.tafel,K=window.TBA_SKIZZE_KERN;let k=K.leer();for(const x of s.dok.dinge.values())if(x.e==='wand')k=K.vereint(k,K.ausmass(x));const f=document.querySelector('.sz-nass').getBoundingClientRect(),a=s.schirm([k[0],k[1]]),b=s.schirm([k[2],k[3]]);return [a[0]+f.left,b[0]+f.left,a[1]+f.top,b[1]+f.top]});assert.ok(r[0]>=0&&r[1]<=390&&r[2]>=50&&r[3]<=k.antwort.o+2,JSON.stringify([r,k.antwort]));
    // Zu, und die Bauteile sind wieder da; das Mikrofon steht dort ohne Wischen am Rand.
    await page.click('.sz-sagen [data-zu]');const b=await page.evaluate(()=>{const l=document.querySelector('.sz-bauwahl');l.scrollLeft=0;const a=l.getBoundingClientRect(),m=l.querySelector('[data-sagen]').getBoundingClientRect();return {an:document.querySelector('.sz-sagen').hidden,drin:m.left>=a.left&&m.right<=a.right+1&&a.width>300,breit:m.width}});assert.deepEqual([b.an,b.drin],[true,true]);assert.ok(b.breit>=44);await t.foto('telefon-zu');assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});
