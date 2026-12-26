// Chromium: Machbarkeit (22.12.2026), der ganze Weg in einem erfundenen Dorf: Adresse und Bebauungsplan hinein, ein Klick, alles heraus;
// danach korrigieren, im Modell ziehen, weitere Flurstücke, Bericht, DXF und IFC; ohne Bebauungsplan, ohne Kataster, mit gestörtem
// Lesen; ältere, gezeichnete Studien. Amtliche Dienste, Supabase und KI sind nachgebaut (tests/fixtures/ort-dienste.mjs), pdf.js und
// three.js kommen aus node_modules. Keine Produktion. FOTOS=<Ordner> für Bilder.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import * as D from '../fixtures/ort-dienste.mjs';
import * as A from '../../supabase/functions/office-amtsdaten/core.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),require=createRequire(import.meta.url),K=require('../../machbarkeit-kern.js'),B=require('../../machbarkeit-bild.js');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{
  let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';
  const file=path.join(root,p);
  if(!file.startsWith(root)){res.writeHead(403);res.end();return}
  fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}
    res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)});
}).listen(0);
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
test.after(async()=>{await browser.close();server.close()});
const FOTOS=process.env.FOTOS,ICH='11111111-1111-4111-8111-111111111111',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',M='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const vorlagen=JSON.parse(fs.readFileSync(path.join(root,'supabase/seed/terminplan-templates.json'),'utf8')).map((t,i)=>({id:'vorlage-'+i,...t,is_active:true}));
// Ein erfundenes Hanggrundstück mit zwei Baufenstern, Straße oben, Gefälle nach Süden.
const F=(id,art,p,o={})=>({id,art,name:'',von:'gezeichnet',p,...o});
const FLAECHEN=[F('str','strasse',[[-6,34],[66,34],[66,42],[-6,42]],{name:'Bergstraße'}),F('g1','grundstueck',[[0,0],[30,0],[30,34],[0,34]],{name:'101'}),F('g2','grundstueck',[[30,0],[60,0],[60,34],[30,34]],{name:'102'}),
  F('b1','baufenster',[[5,9],[24,9],[24,29],[5,29]],{name:'BF 1',haus:'Haus A'}),F('b2','baufenster',[[36,9],[55,9],[55,29],[36,29]],{name:'BF 2',haus:'Haus B'}),F('z2','zone',[[36,9],[55,9],[55,15],[36,15]],{gh:'512,00'}),F('n','nachbar',[[70,12],[82,12],[82,24],[70,24]],{h:'514,00'}),
  F('h1','hoehe',[[0,34]],{z:'508,00'}),F('h2','hoehe',[[60,34]],{z:'508,00'}),F('h3','hoehe',[[30,0]],{z:'505,50'})];
const R=(id,art,wert,zahl,gilt='alle',o={})=>({id,art,wert,zahl,gilt,stand:'bestaetigt',von:'ki',quelle:{name:'Bebauungsplan Bergstraße.pdf',seite:2,ziffer:'1.2',zitat:wert},...o});
const REGELN=[R('r1','nutzung','WA',null),R('r2','grz','0,4',.4),R('r3','gfz','1,2',1.2),R('r4','th','514,50 m ü. NN',514.5,'b1'),R('r5','gh','518,00 m ü. NN',518,'b1'),R('r6','th','514,00 m ü. NN',514,'b2'),R('r7','gh','517,50 m ü. NN',517.5,'b2'),R('r8','dachform','Satteldach',null),R('r9','neigung','30 bis 45°',null),R('r10','wohnungen','höchstens 4',4)];
const grund={office_members:[{user_id:ICH,display_name:'Anna Beispiel',role:'admin',is_active:true,must_change_password:false}],office_projects:[{id:P,number:'2701',name:'Haus am Hang',status:'aktiv',projektleiter_id:ICH}],office_project_members:[{project_id:P,user_id:ICH}],
  office_machbarkeiten:[],minds_work_files:[],minds_work_folders:[],office_projekt_angaben:[{project_id:P,schluessel:'ort',wert:{adresse:'Bergstraße 1',land:'BY'},stand:'angegeben'}],office_leitideen:[{project_id:P,satz:'Zur Straße geschlossen, zum Tal ganz offen.'}],office_terminplan_templates:vorlagen,office_kosten_instances:D.kosten};
const stand=(o={})=>K.normal({...K.LEER(),grundlage:{land:'BY',nord:0,breite:48.1,blick:180,gelaende:0},flaechen:FLAECHEN,festsetzungen:REGELN,...o});
const studie=(o={})=>({office_machbarkeiten:[{id:M,project_id:P,titel:'Machbarkeit Haus am Hang',archiviert:false,server_revision:1,updated_at:'2026-12-22T09:00:00Z',state:stand(o)}]});
const paket=n=>{for(const d of [require.resolve(n)].map(x=>x.slice(0,x.lastIndexOf('/node_modules/'+n+'/')+('/node_modules/'+n+'/').length)))return d};
/* Der nachgebaute Leser: Höhen aus den Ausschnitten, der Rest aus dem Textteil; beim zweiten Lesen für BF 1 ein anderer Wert. */
const LESER=`async b=>{(window.__fragen=window.__fragen||[]).push({action:b.action,fenster:b.fenster,namen:(b.seiten||b.boegen||[]).map(s=>s.fenster||''),art:(b.seiten||[]).map(s=>s.bild?'bild':'text')});
  if(b.action==='zweitlesung')return {data:{result:{fenster:b.seiten.map((s,i)=>({name:s.fenster,th:i?511.2:511.8,gh:i?515:515.4,wohnungen:null}))}},error:null};
  const q=b.seiten[0].name,z=(art,wert,zahl,gilt,ziffer,zitat,o={})=>({art,wert,zahl,einheit:'',gilt,zone:false,ziffer,quelle:q,seite:2,zitat,bild:false,...o}),l=[];
  if(b.seiten.some(s=>s.fenster))for(const [i,[th,gh]] of [[511.8,515.9],[511.2,515]].entries())for(const [a,w] of [['th',th],['gh',gh]])l.push(z(a,String(w.toFixed(2)).replace('.',',')+' m ü. NN',w,b.fenster[i],'Planzeichnung',a.toUpperCase()+' '+w,{seite:1,bild:true}));
  else l.push(z('nutzung','WA',null,'alle','1.1','Allgemeines Wohngebiet (WA)',{wirkung:'pflicht',kurz:'Allgemeines Wohngebiet'}),z('nutzung','Tankstellen und Gartenbaubetriebe',null,'alle','1.1','Tankstellen und Gartenbaubetriebe sind unzulaessig',{wirkung:'verboten',kurz:'Keine Tankstellen, keine Gartenbaubetriebe'}),z('grz','0,4',.4,'alle','1.2','0,4'),z('gfz','0,8',.8,'alle','1.2','0,8'),z('haustyp','nur Einzelhäuser',null,'alle','1.3','nur Einzelhaeuser'),z('wohnungen','höchstens 4',4,'alle','1.3','hoechstens 4 Wohnungen'),z('dachform','Satteldach',null,'alle','2.1','Satteldach'),z('neigung','30 bis 45°',null,'alle','2.1','30 bis 45 Grad'),z('gestaltung','Putz oder Holz',null,'alle','2.2','in Putz oder Holz',{wirkung:'pflicht',kurz:'Fassaden in Putz oder Holz'}),z('gruen','1 Laubbaum je angefangene 500 m²',null,'alle','3.1','ist ein heimischer Laubbaum zu pflanzen',{wirkung:'pflicht',kurz:'Ein heimischer Laubbaum je 500 m²'}));
  return {data:{result:{fenster:b.seiten.some(s=>s.fenster)?[{name:'BF 1',nummer:'1'},{name:'BF 2',nummer:'2'}]:[],festsetzungen:l,ohne_beleg:0}},error:null}}`;
const PLAN=D.pdf([{bild:D.planBild()},{text:D.TEXTTEIL}]);
// Ein echter Plan, aber spiegelverkehrt: ein anderer Ort.
const spiegel=q=>{const d=new Uint8Array(q.d.length);for(let y=0;y<q.h;y++)for(let x=0;x<q.b;x++)for(let k=0;k<3;k++)d[(y*q.b+x)*3+k]=q.d[(y*q.b+q.b-1-x)*3+k];return {...q,d}};
/* Das Dorf als Land mit eigenem Dienst: Flurstücke, was gilt (plaene), die Dateien dazu (dateien: Adresse → PDF) und was im Netz liegt. */
function AMT(b,{plaene=null,dateien={},netz=null,weg=false,bund={}}){
  if(b.action==='umgebung')return weg||bund[b.was]===null?{fehler:'service_unavailable'}:{antworten:b.punkte.map(()=>bund[b.was]||(b.was==='gefahr'?'<FeatureInfoResponse></FeatureInfoResponse>':'{"type":"FeatureCollection","features":[]}'))};
  if(b.action==='flurstuecke')return weg?{fehler:'service_unavailable'}:{dienst:true,zone:32,quelle:'Kataster: © Probe',flurstuecke:A.flurstueckeAus(A.lies(D.FLST_GML(),'ave:Flurstueck')),nutzung:A.nutzungAus(A.lies(D.NUTZUNG_GML(),'ave:NutzungFlurstueck'))};
  if(b.action==='plaene')return plaene?{dienst:true,plaene,vollstaendig:false,quelle:'Verzeichnis: Probe',hinweis:'Nicht jede Gemeinde trägt dazu bei.'}:{dienst:true,plaene:[],vollstaendig:false,quelle:'Verzeichnis: Probe',hinweis:'Nicht jede Gemeinde trägt dazu bei.'};
  if(b.action==='dokument')return dateien[b.url]?{datei:dateien[b.url].toString('base64')}:{fehler:'document_unavailable'};if(b.action==='suche')return netz||{gefunden:[],gemeinde_seite:'',hinweis:''};return {fehler:'invalid_request'};
}
async function seite({db={},fn=LESER,viewport={width:1440,height:1000},adresse='machbarkeit.html?projekt='+P,dienste={},amtsdaten={}}={}){
  const ctx=await browser.newContext({viewport,acceptDownloads:true}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  await page.clock.setFixedTime(new Date('2026-12-22T09:00:00+01:00'));
  await page.route(/cdn\.jsdelivr\.net/,r=>{const u=new URL(r.request().url()).pathname,js=b=>r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:b});if(u.includes('@supabase'))return js(fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8'));const m=/\/npm\/(three|pdfjs-dist|utif2|pako)@[\d.]+\/(.*)$/.exec(u);return m?js(fs.readFileSync(path.join(paket(m[1]),m[2]))):r.abort()});
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());const anfragen=await D.haengeAn(page,dienste);
  // Die Amtsdaten antworten aus Node, mit den Lesern des Servers; eine Unterlage kommt als Blob zurück wie im Betrieb.
  const amt=[];await page.exposeFunction('__amt',async body=>{amt.push(body);return AMT(body,amtsdaten)});
  await page.addInitScript(({db,fn})=>{window.__db0=db;window.__fakeFn={'office-amtsdaten':async b=>{const r=await window.__amt(b);if(r.datei){const s=atob(r.datei),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return {data:new Blob([u]),error:null}}return r.fehler?{data:null,error:{message:'x',context:{json:async()=>({error:r.fehler})}}}:{data:{result:r},error:null}},...(fn?{'office-machbarkeit-ai':new Function('body','return ('+fn+')(body)')}:{})}},{db:{...grund,...db},fn});
  await page.goto(`http://localhost:${server.address().port}/${adresse}`);await page.locator('#mb h1').first().waitFor();
  const t={ctx,page,fehler,anfragen,amt,foto:(n,o={})=>FOTOS?page.screenshot({path:path.join(FOTOS,n+'.png'),...o}):null,db:t=>page.evaluate(t=>window.__db[t]||[],t),gespeichert:()=>page.waitForFunction(()=>!window.TBA_OFFICE_TOOL.pending(),null,{polling:50}),
    stand:async()=>{await t.gespeichert();return (await t.db('office_machbarkeiten'))[0].state},reiter:k=>page.click('.mb-reiter [data-reiter="'+k+'"]'),
    // Wo ein Schild steht, sobald das Modell stillhält: Nach dem Lauf stellt sich die Ansicht noch einmal ein, und wer vorher zugreift, fasst daneben.
    ruht:async l=>{let alt='';for(let i=0;i<80;i++){const b=await l.boundingBox(),s=JSON.stringify(b);if(b&&s===alt)return b;alt=s;await page.waitForTimeout(150)}throw Error('Das Modell kommt nicht zur Ruhe.')},
    // Adresse, Dateien, ein Klick; dann warten, bis das Office fertig ist.
    los:async(adresse,dateien=[])=>{await page.fill('[name=adresse]',adresse);if(dateien.length){const [w]=await Promise.all([page.waitForEvent('filechooser'),page.click('[data-ablage]')]);assert.equal(w.isMultiple(),true);await w.setFiles(dateien);await page.locator('[data-neu-weg]').nth(dateien.length-1).waitFor()}await page.click('[data-los] .btn-primary')},
    fertig:()=>page.waitForFunction(()=>{const l=document.querySelector('[data-lauf]');if(l&&/^Fertig/.test(l.innerText.trim()))window.__fertig=l.innerText;return window.__fertig&&document.querySelector('.mb-kacheln')},null,{timeout:120000,polling:100}).catch(async e=>{throw Error(e.message+' · '+await page.evaluate(()=>[document.querySelector('[data-lauf]')?.innerText,document.querySelector('[data-melde]')?.textContent].join(' · ').replace(/\s+/g,' '))+' · '+fehler.join(' | '))}).then(()=>page.evaluate(()=>window.__fertig))};
  return t;
}
const BPLAN=[{name:'Bebauungsplan Lindenweg.pdf',mimeType:'application/pdf',buffer:PLAN}],ADRESSE='Lindenweg 7, Tannberg';
const punkt=async(page,x,y)=>page.evaluate(([x,y])=>{const s=document.querySelector('.mb-buehne>svg'),p=new DOMPoint(x,-y).matrixTransform(s.getScreenCTM());return [p.x,p.y]},[x,y]);
const klick=async(page,x,y,o={})=>{const [a,b]=await punkt(page,x,y);await page.mouse.click(a,b,o)};
const sauber=t=>assert.ok(!/undefined|NaN|\bnull\b|Infinity/.test(t),(/.{0,60}(undefined|NaN|\bnull\b|Infinity).{0,40}/.exec(t)||[])[0]);

test('Adresse und Bebauungsplan, ein Klick: Kataster, Modell, Plan auf dem Kataster, Festsetzungen, Varianten, Kosten, Umgebung',async()=>{
  const t=await seite({dienste:{hochwasser:true}}),{page,fehler}=t;
  try{
    await t.foto('mb-beginn');await t.los(ADRESSE,BPLAN);const lauf=await t.fertig();assert.match(lauf,/14 Flurstücke/);assert.match(lauf,/12 Häuser, Gelände \d+ bis \d+ m ü\. NN/);assert.match(lauf,/2 Baufenster, 1:500, auf \d+ cm genau/);assert.match(lauf,/14 Festsetzungen, eine bitte ansehen/);await t.foto('mb-fertig');
    const st=await t.stand(),n=K.normal(st);assert.equal(st.ort.flst[0].nr,'214');assert.ok(st.einpassung.treffer>=8&&st.einpassung.rest<.2,JSON.stringify(st.einpassung));
    // Die Baufenster liegen, wo sie im Dorf sind, und haben die Maße des Plans.
    const bf=st.flaechen.filter(f=>f.art==='baufenster').sort((a,b)=>a.name<b.name?-1:1);assert.deepEqual(bf.map(f=>[f.name,!!f.aus]),[['BF 1',false],['BF 2',true]]);const wo=p=>p.map(q=>[q[0]+st.versatz[0]-D.ORT.E0,q[1]+st.versatz[1]-D.ORT.N0]);
    bf.forEach((f,i)=>{const p=wo(f.p),r=K.alsRechteck(p);assert.ok(K.gemeinsam(p,D.FENSTER[i])/K.flaeche(D.FENSTER[i])>.985,f.name);assert.deepEqual([r.l,r.b].sort((a,b)=>a-b).map(x=>Math.round(x*10)/10),[13,[18,20][i]])});
    const {feld,regeln}=K.feldAus(n);assert.deepEqual([feld.baufenster.length,feld.baufenster[0].th,feld.baufenster[0].gh,regeln.grz,regeln.gfz,regeln.nutzung],[1,511.8,515.9,.4,.8,'WA']);assert.equal(st.festsetzungen.filter(f=>f.stand!=='gelesen').length,0,'nichts wartet auf eine Bestätigung');
    // Plan und Textteil liest es zugleich, die Höhen danach ein zweites Mal.
    const fr=await page.evaluate(()=>window.__fragen);assert.deepEqual(fr.map(f=>f.action),['festsetzungen','festsetzungen','festsetzungen','zweitlesung']);const [blatt]=fr.filter(f=>f.namen.length===5);assert.deepEqual(blatt.namen,['','','','',''],'das Blatt und vier Teile');assert.equal(fr.filter(f=>f.action==='festsetzungen'&&f.namen.join()==='BF 1,BF 2').length,1);assert.equal(fr.filter(f=>f.art.join()==='text').length,1);assert.deepEqual(fr.at(-1).namen,['BF 1','BF 2']);
    const pf=await page.evaluate(()=>window.__files.map(f=>f.pfad));assert.equal(pf.length,1);assert.match(pf[0],new RegExp('^'+ICH+'/'+P+'/[^/]+/[^/]+$'));
    // Das Ergebnis: jede Variante zulässig und sichtbar anders, Kosten, Zeit, Umgebung.
    const v=st.ergebnis.vorschlaege;assert.ok(v.length>=3&&v.length<=5);for(const x of v)assert.ok(K.pruefe(x.haeuser,feld,regeln).every(q=>q.gut||q.offen),JSON.stringify(K.pruefe(x.haeuser,feld,regeln).filter(q=>!q.gut)));assert.equal(new Set(v.map(x=>x.haeuser.map(h=>[Math.round(h.l),Math.round(h.b),h.dach.first,h.dach.form,Math.round(h.dach.neigung/9)]).join())).size,v.length);
    const e=await page.locator('[data-ergebnis]').innerText();assert.match(e,/[\d,]+ bis [\d,]+ Mio\. €/);assert.match(e,/ca\. \d+ m² BGF/);assert.match(e,/Fertig\s+\S+ 20(29|30)/);assert.match(e,/passt/);sauber(e);
    assert.equal(st.umgebung.punkte.length>=7,true);assert.match(st.umgebung.punkte.find(p=>p.key==='schutz').satz,/Wasserschutzgebiet Tannberg Brunnen II/);assert.equal(st.umgebung.punkte.find(p=>p.key==='hochwasser').stand,'achtung');
    // Nur der Zweifel steht zum Ansehen da; ein Klick, und er ist weg. Alles andere bleibt zum Nachlesen, mit Stelle und Zitat.
    await t.reiter('recht');assert.equal(await page.locator('.mb-ansehen li').count(),1);assert.match(await page.locator('.mb-ansehen').innerText(),/Zweimal gelesen, zwei Ergebnisse: 515,90 m ü\. NN und 515,40/);await t.foto('mb-recht',{fullPage:true});await page.click('.mb-ansehen [data-stimmt]');assert.equal(await page.locator('.mb-ansehen').count(),0);
    assert.match(await page.locator('.mb-tafel').innerText(),/Verbot\s+Keine Tankstellen, keine Gartenbaubetriebe/);assert.match(await page.locator('.mb-tafel').innerText(),/Für andere Baufenster/);
    for(const [k,re] of [['kosten',/Kostenrahmen nach DIN 276[\s\S]*Honorar Gebäude, HOAI 2021[\s\S]*Flächen nach DIN 277/],['zeit',/\d+ Monate[\s\S]*LPH 4, Bauantrag[\s\S]*Baubeginn/],['umgebung',/Hochwasser\s+beachten[\s\S]*Starkregen[\s\S]*Lärm[\s\S]*Sonne auf den Fassaden/],['grund',/Flurstück 214[\s\S]*10 von 10 Nachbarhäusern passen/]]){await t.reiter(k);const x=await page.locator('.mb-tafel').innerText();assert.match(x,re);sauber(x);await t.foto('mb-'+k,{fullPage:true})}
    assert.deepEqual(fehler,[]);
  }finally{await t.ctx.close()}
});
test('Vollständig: eine Nummer ohne Zeile liest das Office noch einmal; worauf der Plan verweist und was fehlt, steht da; Überblicke liest es nicht',async()=>{
  // Der Textteil hat eine Nummer mehr, als die erste Lesung Zeilen bringt, und verweist auf örtliche Bauvorschriften.
  const fn=`async b=>{const text=b.action==='festsetzungen'&&!b.seiten.some(s=>s.bild),q=b.seiten?.[0]?.name,z=(ziffer,kurz)=>({art:'gestaltung',wert:kurz,zahl:null,einheit:'',gilt:'alle',zone:false,ziffer,quelle:q,seite:b.seiten[0].seite,zitat:kurz,bild:false,wirkung:'pflicht',kurz});
    if(text&&/Bauvorschriften/.test(q)){(window.__fragen=window.__fragen||[]).push({action:b.action,name:q});return {data:{result:{fenster:[],festsetzungen:[z('1.1','Dachziegel rot bis braun'),...['Gaupen höchstens halb so lang wie das Dach','Gaupen nur in einer Ebene','Gaupen 1,50 m vom Giebel entfernt','Keine Gaupen auf Querhäusern','Balkone höchstens 2 m tief','Balkone nicht über die Traufe','Hecken bis 1,80 m','Zäune bis 1 m'].map((t,i)=>z('1.'+(i+2),t)),...['Balkone','Querhäuser','Fassaden','Solarmodule','Stützmauern','Garagen'].flatMap((n,j)=>Array.from({length:10},(_,i)=>z((j+2)+'.'+(i+1),n+' nach Regel '+(i+1)+' der örtlichen Bauvorschriften, mit allen Maßen und Materialien')))],ziffern:[{ziffer:'1.1',quelle:q,seite:1}],verweise:[],ohne_beleg:0}},error:null}}
    if(text&&b.fehlend){(window.__fragen=window.__fragen||[]).push({action:b.action,fehlend:b.fehlend});return {data:{result:{fenster:[],festsetzungen:[z('3.2','Nur warmweisse Leuchten'),z('9.9','Nicht gefragt')],ziffern:[],verweise:[],ohne_beleg:0}},error:null}}
    const r=await (${LESER})(b);if(text){await new Promise(q=>setTimeout(q,6000));const sp=(n,t)=>({...z('1.6',t),art:'stellplaetze',wert:t,zahl:n,kurz:''});r.data.result.festsetzungen.push(sp(1.5,'1,5 je Wohnung über 45 bis 90 m²'),sp(2,'2 je Wohnung über 90 m²'))}if(text)Object.assign(r.data.result,{ziffern:['1.1','1.2','1.3','2.1','2.2','3.1','3.2'].map(ziffer=>({ziffer,quelle:q,seite:2})),verweise:[{unterlage:'Örtliche Bauvorschriften der Gemeinde',quelle:q,seite:2}]});return r}`;
  const t=await seite({fn}),{page,fehler}=t,ueber=D.pdf([{text:Array(12).fill('Uebersicht der Bebauungsplaene im Gemeindegebiet.')}]),oebv=D.pdf([{text:Array(8).fill('1.1 Zulaessig sind nur Dachziegel in den Farben rot bis braun.')}]);
  try{
    await t.los(ADRESSE,[...BPLAN,{name:'Übersicht Bebauungspläne.pdf',mimeType:'application/pdf',buffer:ueber}]);
    // Während der Textteil noch gelesen wird, steht schon ein erstes Haus mit Kosten da.
    await page.waitForFunction(()=>/Erstes Ergebnis nach der Planzeichnung/.test(document.querySelector('[data-lauf]')?.innerText||'')&&/Mio\. €/.test(document.querySelector('.mb-kacheln')?.innerText||''),null,{timeout:60000});assert.match(await page.locator('[data-lauf]').innerText(),/Das Office arbeitet/);
    const lauf=await t.fertig();assert.match(lauf,/2 Baufenster, 1:500/);assert.match(await page.locator('.mb-kacheln').innerText(),/4 Wohnungen, [68] Stellplätze nötig/);assert.match(lauf,/es fehlen noch: Örtliche Bauvorschriften/);
    let st=await t.stand();const fr=await page.evaluate(()=>window.__fragen);assert.deepEqual(fr.filter(f=>f.fehlend).map(f=>f.fehlend),[['3.2']],'nur die fehlende Nummer, nur einmal');
    assert.ok(st.festsetzungen.some(f=>f.kurz==='Nur warmweisse Leuchten'));assert.ok(!st.festsetzungen.some(f=>f.kurz==='Nicht gefragt'));assert.deepEqual(st.unterlagen.map(u=>u.gelesen),[true,false]);
    await t.reiter('grund');const g=await page.locator('.mb-tafel').innerText();assert.match(g,/Planzeichnung Seite 1, \d+ Festsetzungen/);assert.match(g,/Überblick, nicht verbindlich/);
    await t.reiter('recht');const karte=page.locator('.mb-karte',{hasText:'Fehlt noch: Örtliche Bauvorschriften'});assert.match(await karte.innerText(),/verweist darauf, Seite 2/);await t.foto('mb-fehlt',{fullPage:true});
    // Nachgereicht: Das Office liest nur die neue Unterlage dazu, das Übrige bleibt.
    const vorher=st.festsetzungen.length,[w]=await Promise.all([page.waitForEvent('filechooser'),karte.locator('[data-ablage]').click()]);await w.setFiles([{name:'Örtliche Bauvorschriften Tannberg.pdf',mimeType:'application/pdf',buffer:oebv}]);
    await page.waitForFunction(()=>/Gaupen und Dachfenster/.test(document.querySelector('.mb-tafel')?.innerText||''),null,{timeout:60000});await page.waitForFunction(()=>document.querySelector('[data-lauf]')?.hidden,null,{timeout:60000});
    st=await t.stand();assert.equal(st.festsetzungen.length,vorher+69);
    // Ein langes Thema steht nach Gegenstand geordnet da, zugeklappt; ein Klick zeigt die Zeilen.
    await t.reiter('recht');const gr=page.locator('.mb-gruppe',{hasText:'Gaupen und Dachfenster'});assert.match(await gr.locator('summary').first().innerText(),/Gaupen und Dachfenster\s+4/);assert.equal(await gr.locator('b',{hasText:'Gaupen nur in einer Ebene'}).evaluate(e=>e.checkVisibility()),false);await gr.locator('summary').first().click();assert.equal(await gr.locator('b',{hasText:'Gaupen nur in einer Ebene'}).evaluate(e=>e.checkVisibility()),true);await t.foto('mb-gruppen',{fullPage:true});
    // Im Bericht passt die Auswahl auf ein Blatt, aus jeder Gruppe etwas, und sie nennt sich Auswahl.
    await page.click('[data-bericht]');const auf=page.locator('.mb-blatt',{hasText:'Was dabei zu beachten ist'});await auf.waitFor();assert.match(await auf.innerText(),/Das Wichtigste aus \d\d Vorschriften\. Vollständig in: /);for(const n of ['Balkone','Querhäuser','Hecken','Garagen'])assert.ok((await auf.innerText()).includes(n),n);
    assert.deepEqual(await auf.evaluate(b=>{const f=b.querySelector('footer').getBoundingClientRect(),r=b.getBoundingClientRect();return [...b.querySelectorAll('li')].filter(e=>{const q=e.getBoundingClientRect();return q.bottom>f.top+2||q.right>r.right-8}).map(e=>e.textContent.slice(0,40))}),[]);await t.foto('mb-auflagen');await page.click('[data-b-zu]');assert.equal(await page.locator('.mb-karte',{hasText:'Fehlt noch'}).count(),0);assert.equal(st.flaechen.filter(f=>f.art==='baufenster').length,2);assert.ok(st.ergebnis.vorschlaege.length);assert.deepEqual(fehler,[]);
  }finally{await t.ctx.close()}
});
test('Jeder Satz, der etwas verlangt: Zwei Regeln mit derselben Zahl bleiben zwei, ein übersehener Satz wird nachgelesen; noch einmal lesen ersetzt, ohne Eigenes zu verlieren',async()=>{
  const S=['1.1 Gaupen muessen mindestens 0,40 m unter dem First ansetzen.','1.2 Der First des Querhauses muss mindestens 0,40 m unter dem Hauptfirst liegen.','1.3 Die Traufe darf je Haus an max. zwei Stellen unterbrochen werden.','1.4 Hecken duerfen hoechstens 1,80 m hoch werden.','1.5 Zisternen sind je Haus mit mindestens 3 Kubikmetern herzustellen.'],satzung=D.pdf([{text:['Oertliche Bauvorschriften Tannberg',...S]}]);
  const fn=`async b=>{const q=b.seiten?.[0]?.name||'',S=${JSON.stringify(S)},z=(i,wert,zahl,kurz)=>({art:'gestaltung',wert,zahl,einheit:'m',gilt:'alle',zone:false,ziffer:'1.'+(i+1),quelle:q,seite:1,zitat:S[i].slice(4,-1),bild:false,wirkung:'grenze',kurz}),antwort=l=>({data:{result:{fenster:[],festsetzungen:l,ziffern:[],verweise:[],ohne_beleg:0}},error:null});
    if(b.action!=='festsetzungen'||!/Satzung/.test(q))return (${LESER})(b);(window.__satzung=window.__satzung||[]).push({fehlend:b.fehlend,offen:b.offen});
    const gaupen=z(0,'mindestens 0,40 m',.4,'Gaupen mindestens 0,40 m unter dem First'),first=z(1,'mindestens 0,40 m',.4,'First des Querhauses mindestens 0,40 m unter dem Hauptfirst'),traufe=z(2,'höchstens zwei Stellen',2,'Traufe höchstens an zwei Stellen unterbrochen'),hecken=z(3,'höchstens 1,80 m',1.8,'Hecken höchstens 1,80 m hoch'),zisterne=z(4,'mindestens 3 m³',3,'Zisterne je Haus mindestens 3 m³');
    if(b.offen)return antwort([traufe,zisterne,z(3,'x',9,'Nicht gefragt')]);
    return antwort(window.__zweite?[gaupen,{...first,wert:'0,40 m senkrecht gemessen',kurz:'Querhaus: Firstlinie bleibt darunter'},traufe,hecken,zisterne]:[gaupen,first,hecken])}`;
  const t=await seite({fn}),{page,fehler}=t;
  try{
    await t.los(ADRESSE,[...BPLAN,{name:'Satzung Tannberg.pdf',mimeType:'application/pdf',buffer:satzung}]);await t.fertig();const zeilen=async()=>(await t.stand()).festsetzungen.filter(f=>/Satzung/.test(f.quelle?.name)&&f.stand!=='verworfen'),je=l=>l.map(f=>f.quelle.ziffer+' '+f.kurz).sort();
    let l=await zeilen();assert.deepEqual(je(l),['1.1 Gaupen mindestens 0,40 m unter dem First','1.2 First des Querhauses mindestens 0,40 m unter dem Hauptfirst','1.3 Traufe höchstens an zwei Stellen unterbrochen','1.4 Hecken höchstens 1,80 m hoch','1.5 Zisterne je Haus mindestens 3 m³']);
    assert.deepEqual(await page.evaluate(()=>window.__satzung.map(f=>f.offen||null)),[null,[S[2],S[4]]],'nur die Sätze ohne Zeile, nur einmal');assert.equal(K.regelnAus(await t.stand()).regeln.quer.first,.4,'und die Regel zählt');
    // Jemand berichtigt eine Zeile und streicht eine. Eine neuere Fassung bietet das Lesen noch einmal an.
    const mit=t0=>page.locator('.mb-tafel li[data-f]',{hasText:t0}).first();await t.reiter('recht');const auf=async t0=>{await page.evaluate(()=>{for(const d of document.querySelectorAll('.mb-tafel details'))d.open=true});return mit(t0)};
    const h=await auf('Hecken höchstens');await h.locator('[data-fwert]').fill('höchstens 2,00 m');await h.locator('[data-fwert]').press('Tab');await (await auf('Zisterne je Haus')).getByRole('button',{name:'Entfernen'}).click();assert.equal(await page.locator('[data-lies-alt]').count(),0);
    await page.evaluate(()=>{window.__zweite=true;const M=window.TBA_MACHBARKEIT;window.TBA_MACHBARKEIT=M;M.LESUNG+=1});await t.reiter('grund');await t.reiter('recht');const karte=page.locator('.mb-karte',{hasText:'Noch einmal lesen'});assert.match(await karte.innerText(),/2 Unterlagen sind mit einer früheren Fassung gelesen/);await t.foto('mb-noch-einmal');
    await karte.locator('[data-lies-alt]').click();await page.waitForFunction(()=>document.querySelector('[data-lauf]')&&!document.querySelector('[data-lauf]').hidden,null,{timeout:20000});await page.waitForFunction(()=>document.querySelector('[data-lauf]')?.hidden,null,{timeout:90000});
    l=await zeilen();assert.deepEqual(l.map(f=>[f.quelle.ziffer,f.wert,f.stand]).sort(),[['1.1','mindestens 0,40 m','gelesen'],['1.2','0,40 m senkrecht gemessen','gelesen'],['1.3','höchstens zwei Stellen','gelesen'],['1.4','höchstens 2,00 m','bestaetigt']]);
    await t.reiter('recht');assert.equal(await page.locator('[data-lies-alt]').count(),0);assert.deepEqual((await t.stand()).unterlagen.map(u=>u.lesung),[K.LESUNG+1,K.LESUNG+1]);assert.deepEqual(fehler,[]);
  }finally{await t.ctx.close()}
});
test('Danach korrigieren: im Modell ziehen, ein Geschoss mehr, was nicht passt steht sofort da; Rückgängig, Schnitt, weitere Flurstücke',async()=>{
  const t=await seite(),{page,fehler}=t;
  try{
    await t.los(ADRESSE,BPLAN);await t.fertig();assert.equal(await page.locator('.mb-3d').count(),1);assert.match(await page.locator('.mb-schild.haus').innerText(),/Haus 1 · \d+ m² BGF/);
    // Das Haus im Modell ziehen: aus dem Vorschlag wird eine eigene Variante, der Vorschlag bleibt.
    const vor=(await t.stand()).ergebnis.vorschlaege[0].haeuser[0],b=await t.ruht(page.locator('.mb-schild.haus')),x=b.x+b.width/2,y=b.y+b.height+34;await page.mouse.move(x,y);await page.mouse.down();for(let i=1;i<9;i++)await page.mouse.move(x+i*9,y+i*5);await page.mouse.up();
    let st=await t.stand();assert.equal(st.varianten.length,1);const h=st.varianten[0].haeuser[0];assert.ok(Math.hypot(h.x-vor.x,h.y-vor.y)>4,'verschoben');assert.deepEqual(st.ergebnis.vorschlaege[0].haeuser[0],vor);await page.locator('.mb-kacheln .nein').waitFor();assert.match(await page.locator('.mb-kacheln .nein').innerText(),/liegt|ragt|BF 1/);await t.foto('mb-gezogen');
    await page.click('[data-zurueck]:visible');st=await t.stand();assert.equal(st.varianten.length,0);
    // Ein Geschoss mehr ist zu hoch; bestmöglich setzen richtet es.
    await page.locator('.mb-vk[data-vorschlag="0"]').click();await page.click('[data-hw="0.geschoss"][data-w="1"]');await page.locator('.mb-kacheln .nein').waitFor();await t.reiter('recht');assert.match(await page.locator('.mb-pruef').first().innerText(),/Traufe [\d,]+ von höchstens 511,80/);await t.reiter('entwurf');await page.click('[data-best="0"]');await page.locator('.mb-kacheln .ja').waitFor();
    const kosten=async()=>(await page.locator('.mb-kacheln dd').first().innerText()),k0=await kosten();await page.fill('[data-k="h.0.l"]','12');await page.press('[data-k="h.0.l"]','Tab');await page.waitForFunction(k=>document.querySelector('.mb-kacheln dd').innerText!==k,k0);
    await page.click('[data-sicht="schnitt"]');const s=await page.locator('.mb-schnittbild').innerHTML();sauber(s);assert.match(s,/GH 515,9/);assert.match(s,/First 5\d\d,\d\d/);assert.match(s,/mb-smasszahl/);await t.foto('mb-schnitt');await page.click('[data-sicht="modell"]');
    // Der Plan zeigt ein Baufenster auf dem Nachbarflurstück: dazunehmen, und das Office sucht neu, jetzt mit zwei Häusern.
    assert.match(await page.locator('.mb-mehr').innerText(),/BF 2 auf Flurstück 215/);await page.click('[data-dazu]');await page.waitForFunction(()=>document.querySelector('.mb-wo')?.textContent.includes('215')&&!document.querySelector('[data-such]')&&/Haus 2/.test(document.querySelector('.mb-tafel').innerText),null,{timeout:120000});
    st=await t.stand();assert.deepEqual(st.ort.flst.map(f=>f.nr).sort(),['214','215']);assert.ok(st.ergebnis.vorschlaege.every(v=>v.haeuser.length===2));await page.locator('.mb-mehr').waitFor({state:'detached'});await t.foto('mb-zwei');assert.deepEqual(fehler,[]);
  }finally{await t.ctx.close()}
});
test('Gauben und Balkone: vorschlagen, je Seite ändern, im Modell schieben; das Office sagt, was sie bringen und warum nicht',async()=>{
  const t=await seite(),{page,fehler}=t;
  try{
    // Das Modell für den Test greifbar machen: Wo liegen die Griffe im Bild?
    await page.evaluate(()=>{const o=window.TBA_MB_3D;window.TBA_MB_3D={...o,einrichten:async(...a)=>{const m=await o.einrichten(...a);window.__modell=m;return m}}});
    await t.los(ADRESSE,BPLAN);await t.fertig();const h=async()=>(await t.stand()).varianten[0].haeuser[0],kopf=n=>page.locator('.mb-dran').nth(n).locator('.mb-dran-k');
    // Auf einem langsamen Rechner kommt die Eingabe erst nach dem Tastendruck an: kurz warten, bis sie im Stand steht.
    const bis=async f=>{for(let i=0;i<60;i++){const q=await h();if(f(q))return q;await page.waitForTimeout(100)}return h()};
    assert.ok((await t.stand()).ergebnis.vorschlaege.every(v=>v.haeuser[0].balkone.length),'die Vorschläge haben Balkone');assert.match(await kopf(2).innerText(),/Balkone\s*\d+ m²/);assert.match(await page.locator('.mb-dran').nth(2).innerText(),/ein Viertel, hier \d+ m²/);
    // Steileres Dach, dann Gauben: mehr Fläche, und sie passen.
    await page.fill('[data-k="h.0.neigung"]','42');await page.press('[data-k="h.0.neigung"]','Tab');await page.click('[data-gauben-v]');await page.locator('.mb-seiten.g').waitFor();assert.match(await kopf(1).innerText(),/\+\d+ m² BGF/);let q=await h();assert.ok(q.gauben.length>=2);const seiten=[...new Set(q.gauben.map(g=>g.seite))];assert.equal(seiten.length,2);if(FOTOS){await page.evaluate(()=>document.querySelector('.mb-dran').scrollIntoView({block:'center'}));await t.foto('mb-gauben-tafel')}
    // Während jemand tippt, zeichnet die Seite neu (ein Ergebnis trifft ein): Das Getippte bleibt stehen und gilt beim Verlassen des Felds.
    const zahl='[data-k="h.0.gauben-'+seiten[0]+'-n"]';await page.fill(zahl,'1');await page.evaluate(()=>document.querySelector('[data-schalte="abst"]').click());assert.equal(await page.inputValue(zahl),'1');assert.equal(await page.evaluate(()=>document.activeElement?.dataset?.k),'h.0.gauben-'+seiten[0]+'-n','der Cursor bleibt im Feld');await page.press(zahl,'Tab');q=await bis(q=>q.gauben.filter(g=>g.seite===seiten[0]).length===1);assert.equal(q.gauben.filter(g=>g.seite===seiten[0]).length,1);assert.ok(q.gauben.filter(g=>g.seite===seiten[1]).length>=1);
    await page.selectOption('[data-k="h.0.gauben-'+seiten[1]+'-art"]','giebel');q=await bis(q=>q.gauben.filter(g=>g.seite===seiten[1]).every(g=>g.art==='giebel'));assert.ok(q.gauben.filter(g=>g.seite===seiten[1]).every(g=>g.art==='giebel'));
    // Am Haus gewählt, hat jede Gaube und jeder Balkon einen Griff; ziehen schiebt nur diesen einen.
    await page.evaluate(()=>scrollTo(0,0));const schild=await t.ruht(page.locator('.mb-schild.haus'));if(!(await page.evaluate(()=>window.__modell.zustand().griffe.length)))await page.mouse.click(schild.x+schild.width/2,schild.y+schild.height+30);await page.waitForFunction(()=>window.__modell.zustand().griffe.some(g=>g.teil==='gaube'));await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(ok)))));await t.foto('mb-gauben-modell');
    const griff=await page.evaluate(()=>window.__modell.zustand().griffe.filter(g=>g.teil==='gaube').sort((a,b)=>b.bild[1]-a.bild[1])[0]),b=await page.locator('.mb-3d canvas,.mb-modell canvas').first().boundingBox(),vor=(await h()).gauben;await page.mouse.move(b.x+griff.bild[0],b.y+griff.bild[1]);await page.mouse.down();for(let i=1;i<9;i++)await page.mouse.move(b.x+griff.bild[0]+i*2.5,b.y+griff.bild[1]-i*1.2);await page.mouse.up();
    const nach=(await h()).gauben;assert.ok(Math.abs(nach[griff.i].x-vor[griff.i].x)>.3,'geschoben: '+vor[griff.i].x+' -> '+nach[griff.i].x);nach.forEach((g,i)=>{if(i!==griff.i)assert.equal(g.x,vor[i].x)});
    await t.reiter('recht');assert.match(await page.locator('.mb-tafel').innerText(),/Gauben|gauben/);await t.reiter('entwurf');await page.click('[data-gauben-weg]');assert.equal((await h()).gauben.length,0);await page.click('[data-balkon-weg]');assert.equal((await h()).balkone.length,0);
    // Auf dem Flachdach stehen keine, und das Office sagt es.
    await page.selectOption('[data-k="h.0.form"]','flach');assert.equal(await page.locator('[data-gauben-v]').count(),0);assert.deepEqual(fehler,[]);
  }finally{await t.ctx.close()}
});
test('Querhäuser: vorschlagen, Maße ändern, im Modell aus der Fassade ziehen; Plan, Schnitt und Bericht zeigen sie, und was nicht passt, steht da',async()=>{
  const t=await seite(),{page,fehler}=t;
  try{
    await page.evaluate(()=>{const o=window.TBA_MB_3D;window.TBA_MB_3D={...o,einrichten:async(...a)=>{const m=await o.einrichten(...a);window.__modell=m;return m}}});
    await t.los(ADRESSE,BPLAN);await t.fertig();const h=async()=>(await t.stand()).varianten[0].haeuser[0],setze=async(k,w)=>{await page.fill('[data-k="h.0.'+k+'"]',w);await page.press('[data-k="h.0.'+k+'"]','Tab')},kopf=page.locator('.mb-dran').first().locator('.mb-dran-k');
    // Ein schmaleres Haus lässt dem Querhaus Platz im Baufenster.
    await setze('b','8');await setze('neigung','42');assert.match(await kopf.innerText(),/Querhäuser\s*keine/);await page.click('[data-quer-v]');await page.locator('.mb-seiten.q').waitFor();
    let q=(await h()).quer;assert.equal(q.length,2);assert.ok(q.every(x=>x.t>=1));assert.match(await kopf.innerText(),/\+\d+ m² BGF/);assert.match(await page.locator('.mb-kacheln').innerText(),/Baurecht\s*passt/);await page.evaluate(()=>document.querySelector('.mb-dran').scrollIntoView({block:'center'}));await t.foto('mb-quer-tafel');await page.evaluate(()=>scrollTo(0,0));
    // Zahlen: ohne Vorsprung ein Zwerchhaus; die Breite geht vor, wenn beides nicht unter den First passt; 0 nimmt es weg.
    const [a,b]=q.map(x=>x.seite);await setze('quer-'+b+'-t','0');q=(await h()).quer;assert.equal(q.find(x=>x.seite===b).t,0);assert.ok(q.find(x=>x.seite===a).t>=1);await setze('quer-'+b+'-b','7');q=(await h()).quer.find(x=>x.seite===b);assert.equal(q.b,7);assert.ok(q.s<.5);await setze('quer-'+b+'-n','0');assert.deepEqual((await h()).quer.map(x=>x.seite),[a]);
    // Im Modell: Der Griff zieht es aus der Fassade, oder an ihr entlang; das andere Maß bleibt dabei stehen.
    const ruhe=()=>page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(ok))))),schild=await t.ruht(page.locator('.mb-schild.haus'));if(!(await page.evaluate(()=>window.__modell.zustand().griffe.length)))await page.mouse.click(schild.x+schild.width/2,schild.y+schild.height+30);await page.waitForFunction(()=>window.__modell.zustand().griffe.some(g=>g.teil==='quer'));await page.evaluate(()=>{const m=window.__modell,z=m.zustand();m.zeigeAuf([z.ziel[0],z.ziel[1]],70)});await ruhe();await t.foto('mb-quer-modell');
    // Auf einem langsamen Rechner kommt das neue Maß einen Augenblick nach dem Loslassen: gewartet wird, bis es da ist.
    const zieh=async(dx,dy)=>{await ruhe();const davor=JSON.stringify((await h()).quer[0]),g=await page.evaluate(()=>window.__modell.zustand().griffe.find(g=>g.teil==='quer')),c=await page.locator('.mb-3d canvas,.mb-modell canvas').first().boundingBox();await page.mouse.move(c.x+g.bild[0],c.y+g.bild[1]);await page.mouse.down();for(let i=1;i<9;i++)await page.mouse.move(c.x+g.bild[0]+dx*i/8,c.y+g.bild[1]+dy*i/8);await page.mouse.up();for(let i=0;i<40;i++){const x=(await h()).quer[0];if(JSON.stringify(x)!==davor)return x;await page.waitForTimeout(100)}return (await h()).quer[0]};
    const vor=(await h()).quer[0],sued=await page.evaluate(()=>{const m=window.__modell.zustand().griffe,w=m.filter(g=>g.teil==='wand'),q=m.find(g=>g.teil==='quer');return w.length>3&&q.bild[1]>w.reduce((s,g)=>s+g.bild[1],0)/w.length});let nach=await zieh(0,sued?-24:24);assert.ok(Math.abs(nach.t-vor.t)>.3,'herausgezogen: '+vor.t+' -> '+nach.t);assert.equal(nach.x,vor.x);const t1=nach.t;nach=await zieh(26,0);assert.ok(Math.abs(nach.x-vor.x)>.3,'geschoben: '+vor.x+' -> '+nach.x);assert.equal(nach.t,t1);
    // Zu weit vor: über die Baugrenze, und das Maß steht da.
    await setze('quer-'+a+'-t','9');assert.match(await page.locator('.mb-kacheln').innerText(),/passt nicht|passen nicht|Befreiung/);await t.reiter('recht');assert.match(await page.locator('.mb-tafel').innerText(),/Querhaus tritt \d+,\d\d m über die Baugrenze/);await t.reiter('entwurf');await setze('quer-'+a+'-t','1,5');
    await page.click('[data-sicht="plan"]');await page.locator('.mb-buehne .mb-quer').waitFor();assert.equal(await page.locator('.mb-buehne .mb-quer').count(),1);await t.foto('mb-quer-plan');await page.click('[data-sicht="schnitt"]');await page.locator('.mb-schnittbild').waitFor();await t.foto('mb-quer-schnitt');await page.click('[data-sicht="modell"]');
    await page.click('[data-quer-weg]');assert.deepEqual((await h()).quer,[]);await page.selectOption('[data-k="h.0.form"]','flach');assert.equal(await page.locator('[data-quer-v]').count(),0);
    // In der Suche auf Wunsch.
    await page.evaluate(()=>{for(const d of document.querySelectorAll('details[data-auf="haus"]'))d.open=true});assert.equal(await page.isChecked('[data-k="v.quer"]'),false);await page.check('[data-k="v.quer"]');assert.equal((await t.stand()).vorgaben.quer,true);
    assert.deepEqual(fehler,[]);
  }finally{await t.ctx.close()}
});
test('Ohne eigene Unterlage: Das Office fragt das Verzeichnis, lädt den Bebauungsplan in den Desktop und liest ihn; auch in anderen Ländern',async()=>{
  const url='https://www.tannberg.de/plaene/lindenweg.pdf',p={name:'Am Lindenweg',nummer:'12',art:'Bebauungsplan',gemeinde:'Tannberg',inkraft:'1998-05-04',stand:'inkraft',aenderung:false,dokumente:[{art:'plan',url,beleg:'b'}]},t=await seite({dienste:{weg:/owsproxy/,osm:'Hessen'},amtsdaten:{plaene:[p],dateien:{[url]:PLAN},bund:{gefahr:'<FeatureInfoResponse><FIELDS LikelihoodOfOccurrence="medium" SpecificHazardType="fluvial"/></FeatureInfoResponse>'}}}),{page,fehler}=t;
  try{
    await t.los(ADRESSE);await t.fertig();const st=await t.stand();assert.equal(st.ort.land,'HE');assert.equal(st.grundlage.land,'HE');assert.deepEqual(st.ort.flst.map(f=>f.nr),['214']);assert.ok(st.flaechen.some(f=>f.art==='strasse'),'die Straße kommt aus der Nutzung');
    assert.ok(st.einpassung?.treffer>=5,'der Plan liegt auf dem Kataster');assert.ok(st.flaechen.some(f=>f.art==='baufenster'&&f.von==='erkannt'));assert.ok(st.festsetzungen.some(f=>f.art==='gh'&&f.von==='ki'));assert.ok(!st.festsetzungen.some(f=>f.von==='umgebung'));
    const f=(await t.db('minds_work_files')).at(-1);assert.equal(f.name,'Bebauungsplan Am Lindenweg.pdf');assert.equal(st.planfund.plaene[0].dokumente[0].datei,f.id);assert.deepEqual([...new Set(t.amt.map(b=>b.action))].sort(),['dokument','flurstuecke','plaene','umgebung'],'ohne Suche im Netz');assert.ok(!JSON.stringify(t.amt).includes('Haus am Hang'),'nichts aus dem Projekt geht hinaus');
    await t.reiter('recht');const x=await page.locator('.mb-tafel').innerText();assert.match(x,/Am Lindenweg\s*Nr\. 12 · in Kraft seit 04\.05\.1998/);assert.match(x,/Plan gelesen/);assert.match(x,/Verzeichnis: Probe/);sauber(await page.locator('.mb-tafel').innerHTML());if(FOTOS)await page.locator('.mb-tafel').screenshot({path:path.join(FOTOS,'mb-plan-gefunden.png')});await t.reiter('grund');assert.match(await page.locator('.mb-tafel').innerText(),/Kataster: © Probe/);assert.equal(await page.inputValue('[data-k="g.land"]'),'HE');
    // Hessen rechnet nach seiner eigenen Bauordnung, und der Bund sagt, wie es mit dem Hochwasser steht.
    assert.match(x,/Abstandsflächen\s*0,4 H, mindestens 2,50 m, auf 0,10 m abgerundet[\s\S]*§ 6 HBO, geltend ab 14\.10\.2025/);const u=(await t.stand()).umgebung.punkte;assert.equal(u.find(q=>q.key==='hochwasser').stand,'achtung');assert.equal(u.find(q=>q.key==='schutz').stand,'ruhig');await t.reiter('umgebung');const w=await page.locator('.mb-tafel').innerText();assert.match(w,/hundertjährlichen Hochwassers\. Mit der Wasserbehörde klären/);assert.match(w,/WasserBLIcK\/BfG/);if(FOTOS)await page.locator('.mb-tafel').screenshot({path:path.join(FOTOS,'mb-hessen.png')});assert.deepEqual(fehler,[]);
  }finally{await t.ctx.close()}
});
test('Das Verzeichnis kennt nur den Namen: Das Office sucht bei der Gemeinde und nimmt nur, was auf den Ort passt; sonst sagt es, wen man fragt',async()=>{
  const gut='https://www.tannberg.de/b12.pdf',fremd='https://www.tannberg.de/anderswo.pdf',p={name:'Am Lindenweg',nummer:'',art:'Bebauungsplan',gemeinde:'Tannberg',inkraft:'',stand:'inkraft',aenderung:false,dokumente:[]},fund=(url,titel)=>({titel,url,art:'plan',rechtskraeftig:null,warum:'Steht auf der Seite der Gemeinde.',datei:'pdf',bytes:1,beleg:'b'}),anderswo=D.pdf([{bild:spiegel(D.planBild())}]);
  const t=await seite({amtsdaten:{plaene:[p],dateien:{[gut]:PLAN,[fremd]:anderswo},netz:{gefunden:[fund(fremd,'Ein anderer Plan'),fund(gut,'Lindenweg')],gemeinde_seite:'https://www.tannberg.de/bauen',hinweis:''}}}),{page,fehler}=t;
  try{
    await t.los(ADRESSE);await t.fertig();const st=await t.stand(),s=t.amt.find(b=>b.action==='suche');assert.deepEqual([s.gemeinde,s.strasse,s.name],['Tannberg','Lindenweg','Am Lindenweg']);assert.ok(st.einpassung?.treffer>=5);const n=(await t.db('minds_work_files')).map(f=>f.name);assert.deepEqual(n,['Bebauungsplan Lindenweg.pdf'],'der fremde Plan kommt nicht in den Desktop');
    await t.reiter('recht');const x=await page.locator('.mb-tafel').innerText();assert.match(x,/Gelesen: Lindenweg, www\.tannberg\.de/);assert.ok(!x.includes('Ein anderer Plan'),'was nicht hierher gehört, steht nicht mehr da');if(FOTOS)await page.locator('.mb-tafel').screenshot({path:path.join(FOTOS,'mb-plan-netz.png')});assert.deepEqual(fehler,[]);
  }finally{await t.ctx.close()}
  const u=await seite({amtsdaten:{plaene:[p],dateien:{[fremd]:anderswo},netz:{gefunden:[fund(fremd,'Ein anderer Plan')],gemeinde_seite:'https://www.tannberg.de/bauen',hinweis:''}}});
  try{
    await u.los(ADRESSE);await u.fertig();const st=await u.stand();assert.ok(st.festsetzungen.some(f=>f.von==='umgebung'),'bis dahin nach der Umgebung');await u.reiter('recht');const x=await u.page.locator('.mb-tafel').innerText();assert.match(x,/Ein anderer Plan/);assert.match(x,/passt nicht auf dieses Kataster/);assert.equal((await u.db('minds_work_files')).length,0);assert.match(x,/Gemeinde Tannberg anfragen/);assert.match(await u.page.locator('[data-ergebnis]').innerText(),/vorläufig\s*Der Bebauungsplan «Am Lindenweg» gilt hier und fehlt noch/);assert.ok(!st.festsetzungen.some(f=>/§ 34/.test(f.quelle?.name||'')),'§ 34 gilt dort nicht');const h=decodeURIComponent(await u.page.locator('a[href^="mailto:"]').getAttribute('href'));assert.match(h,/Bebauungsplan «Am Lindenweg»/);assert.match(h,/Flurstück 214/);assert.ok(!/Haus am Hang|2701/.test(h));if(FOTOS){await u.page.locator('.mb-tafel').screenshot({path:path.join(FOTOS,'mb-plan-fehlt.png')});await u.foto('mb-plan-fehlt-seite')}assert.deepEqual(u.fehler,[]);
  }finally{await u.ctx.close()}
});
test('Ein gescannter Plan als TIFF: hingelegt oder aus dem Verzeichnis, er kommt als PDF in den Desktop und liegt auf dem Kataster',{skip:process.env.SAFARI&&'WebKit für Linux verliert Bilder zwischen Arbeiter und Seite (WebKit 319131); Safari am Mac nicht'},async()=>{
  const url='https://www.tannberg.de/scan.tif',scan=D.tiff(D.planBild()),p={name:'Am Lindenweg',nummer:'',art:'Bebauungsplan',gemeinde:'Tannberg',inkraft:'',stand:'inkraft',aenderung:false,dokumente:[{art:'plan',url,beleg:'b'}]};
  for(const [wie,o,l] of [['hingelegt',{},[{name:'Bebauungsplan Lindenweg.tif',mimeType:'image/tiff',buffer:scan}]],['Verzeichnis',{amtsdaten:{plaene:[p],dateien:{[url]:scan}}},[]]]){
    const t=await seite(o);try{
      await t.los(ADRESSE,l);await t.fertig();const st=await t.stand(),f=await t.db('minds_work_files');assert.deepEqual(f.map(x=>[x.name,x.mime_type]),[[l.length?'Bebauungsplan Lindenweg.pdf':'Bebauungsplan Am Lindenweg.pdf','application/pdf']],wie);
      assert.ok(st.einpassung?.treffer>=9&&st.einpassung.massstab===500,wie+': '+JSON.stringify(st.einpassung));assert.ok(st.flaechen.some(x=>x.art==='baufenster'&&x.von==='erkannt'));assert.deepEqual(t.fehler,[]);
    }finally{await t.ctx.close()}
  }
});
test('Eigener Plan und Verzeichnis: Was hier auch gilt, steht da und wird mit einem Klick gelesen; ein Plan von anderswo legt sich nicht aufs Kataster',async()=>{
  const url='https://www.tannberg.de/lindenweg-1.pdf',text=D.pdf([{text:D.TEXTTEIL}]),p=(name,x={})=>({name,nummer:'',art:'Bebauungsplan',gemeinde:'Tannberg',inkraft:'1998-05-04',stand:'inkraft',aenderung:false,dokumente:[],...x}),plaene=[p('Am Lindenweg, 1. Änderung',{inkraft:'2011-02-01',dokumente:[{art:'plan',url,beleg:'b'}]}),p('Am Lindenweg')];
  const t=await seite({amtsdaten:{plaene,dateien:{[url]:text}}}),{page,fehler}=t;
  try{
    await t.los(ADRESSE,[{...BPLAN[0],name:'Bebauungsplan von anderswo.pdf',buffer:D.pdf([{bild:spiegel(D.planBild())}])},...BPLAN]);await t.fertig();let st=await t.stand();assert.equal(st.bild.name,'Bebauungsplan Lindenweg.pdf','der zweite passt');assert.ok(st.einpassung.treffer>=9);assert.deepEqual(t.amt.map(x=>x.action),['plaene'],'nichts geladen, nur gefragt');
    await t.reiter('grund');assert.match(await page.locator('.mb-tafel').innerText(),/Bebauungsplan von anderswo\.pdf[\s\S]*passt nicht auf dieses Kataster/);await t.reiter('recht');const l=page.locator('.mb-plaene').first();assert.match(await l.innerText(),/1\. Änderung\s*in Kraft seit 01\.02\.2011\s*Noch nicht gelesen/);assert.equal(await l.locator('.mb-fremd').count(),1,'der eigene ist gelesen, auch wenn die Datei anders heißt');
    await page.locator('[data-lauf]').waitFor({state:'hidden'});await page.evaluate(()=>{window.__fertig='';document.querySelector('[data-lauf]').textContent=''});await page.click('[data-plan-nimm]');await t.fertig();st=await t.stand();assert.ok(st.unterlagen.some(u=>u.name==='Bebauungsplan Am Lindenweg, 1. Änderung.pdf'&&u.gelesen));assert.equal(st.bild.name,'Bebauungsplan Lindenweg.pdf','die Zeichnung bleibt liegen');await t.reiter('recht');assert.match(await page.locator('.mb-plaene').first().innerText(),/1\. Änderung\s*in Kraft seit 01\.02\.2011\s*Plan gelesen/);assert.deepEqual(fehler,[]);
  }finally{await t.ctx.close()}
  // Der Dienst des Landes antwortet nicht: Die Karte liegt darunter, und das Office sagt, was zu tun ist.
  const u=await seite({dienste:{weg:/owsproxy/,osm:'Sachsen'},amtsdaten:{weg:true}});
  try{await u.los(ADRESSE);await u.page.waitForFunction(()=>/antwortet gerade nicht/.test(document.querySelector('[data-melde]')?.textContent||''),null,{timeout:60000});const st=await u.stand();assert.equal(st.ort.land,'SN');assert.equal(st.flaechen.filter(f=>f.art==='grundstueck').length,0);assert.deepEqual([...new Set(u.amt.map(x=>x.action))],['flurstuecke']);assert.ok(u.amt.length<=2,'höchstens ein zweiter Versuch');assert.equal(u.amt[0].mitte.length,2);assert.ok(u.amt[0].mitte[0]<500000,'Sachsen fragt in Zone 33');assert.deepEqual(u.fehler,[])}finally{await u.ctx.close()}
});
test('Bericht: sechs Blätter ohne Lücken und ohne fremde Projekte, DXF und IFC, Fläche in die Angaben',async()=>{
  const t=await seite(),{page,fehler}=t;
  try{
    await t.los(ADRESSE,BPLAN);await t.fertig();await page.click('[data-bericht]');await page.locator('.mb-blatt').first().waitFor();assert.equal(await page.locator('.mb-blatt').count(),6);assert.match(await page.locator('.mbb-titel img').getAttribute('src'),/^data:image\/jpeg/);
    const x=await page.locator('.mb-blaetter').innerText();sauber(x);sauber((await page.locator('.mb-blaetter').innerHTML()).replace(/data:image\/[^"]+/g,''));assert.match(x,/2701 HAUS AM HANG \| MACHBARKEIT/);assert.match(x,/Lindenweg 7, Tannberg/);assert.match(x,/Was das Baurecht zulässt/);assert.match(x,/Empfehlung: Nr\. \d/);assert.match(x,/Kosten und Termine/);assert.match(x,/Zur Straße geschlossen, zum Tal ganz offen/);assert.ok(!/Haus Birke|Haus Linde|bitte ansehen|Zweimal gelesen|BF 2 5/i.test(x),'nichts Offenes, keine anderen Projekte');
    // Nichts läuft über den Rand der Blätter.
    assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('.mb-blatt')].flatMap((b,i)=>{const r=b.getBoundingClientRect(),f=b.querySelector('footer').getBoundingClientRect();return [...b.querySelectorAll('p,td,th,h2,h3,h4,dd,small')].filter(e=>{const q=e.getBoundingClientRect();return q.width&&!e.closest('footer')&&(q.right>r.right-8||q.bottom>f.top+2)}).slice(0,2).map(e=>(i+1)+': '+e.tagName+' '+e.textContent.slice(0,40))})),[]);
    await t.foto('mb-bericht');
    await page.uncheck('[data-k="b.mitKosten"]');assert.ok(!/Mio\. €/.test(await page.locator('.mb-blaetter').innerText()));await page.fill('[data-k="b.text"]','Ein Haus, längs zum Hang.');await page.press('[data-k="b.text"]','Tab');assert.match(await page.locator('.mb-blaetter').innerText(),/Ein Haus, längs zum Hang\./);
    await page.click('[data-angaben]');await page.waitForFunction(()=>(window.__db.office_projekt_angaben||[]).some(a=>a.schluessel==='aufgabe'));const a=(await t.db('office_projekt_angaben')).find(q=>q.schluessel==='aufgabe');assert.ok(a.wert.bgf>300&&a.wert.einheiten>=2);assert.equal(a.stand,'angenommen');await page.click('[data-b-zu]');assert.equal(await page.locator('.mb-bericht').count(),0);
    for(const [k,re] of [['dxf',/^\s*0\r?\nSECTION/],['ifc',/^ISO-10303-21;/]]){const [d]=await Promise.all([page.waitForEvent('download'),page.click('[data-'+k+']')]);assert.match(d.suggestedFilename(),new RegExp('^2701_Machbarkeit_261222\\.'+k+'$'));assert.match(fs.readFileSync(await d.path(),'utf8'),re)}
    // Mit vier Varianten hat der Vergleich eine Spalte «Zu den Zahlen»; die Auswahl daneben bleibt daneben und kommt nie auf ein Blatt.
    await t.reiter('entwurf');await page.fill('[data-k="h.0.l"]','12');await page.press('[data-k="h.0.l"]','Tab');await page.waitForFunction(()=>/Variante 1/.test(document.querySelector('.mb-vleiste')?.innerText||''));await page.click('[data-bericht]');await page.locator('.mb-blatt').first().waitFor();for(const k of await page.locator('[data-zeige]').all())await k.setChecked(true);
    assert.equal(await page.locator('.mbb-karten.n4 article').count(),4);assert.match(await page.locator('.mbb-karten.n4 aside').innerText(),/Zu den Zahlen/i);assert.equal(await page.locator('.mb-bspalten>aside [data-zeige]').count(),4);assert.equal(await page.locator('.mb-blatt [data-zeige]').count(),0);await t.foto('mb-bericht-vier');
    assert.ok(JSON.stringify(await t.stand()).length<420000,'die Studie bleibt klein');assert.deepEqual(fehler,[]);
  }finally{await t.ctx.close()}
});
test('Ins Projekt: Ziele, Fragen an die Gemeinde, Fachplaner und die vierzehn Grundleistungen; je ein Klick, und ein zweiter Lauf legt nichts doppelt an',async()=>{
  const t=await seite({db:{office_projekt_angaben:[{project_id:P,schluessel:'kostenvorgabe',wert:{betrag:900000,basis:'brutto',umfang:'200_700'},stand:'angegeben'}],office_projektdokumente:[],office_projektdokument_zeilen:[],isabella_tasks:[],minds_work_buckets:[]}}),{page,fehler}=t;
  try{
    await t.los(ADRESSE,BPLAN);await t.fertig();await t.reiter('recht');assert.match(await page.locator('.mb-tafel').innerText(),/Gebäudeklasse 3: oberster Fußboden \d,\d m über dem Gelände, 4 Wohnungen/);
    await t.reiter('projekt');await page.locator('[data-in="planner"]').waitFor();const x=await page.locator('.mb-tafel').innerText();sauber(x);
    assert.match(x,/Die Vorgabe von 900\.000 € reicht nicht/);assert.match(x,/Denkmalschutz: Sind das Grundstück oder seine Umgebung geschützt\?/);assert.match(x,/Baugrund/);assert.match(x,/4 da, 10 vorbereitet/i);assert.equal(await page.locator('.mb-lp li').count(),14);await t.foto('mb-projekt',{fullPage:true});
    await page.click('[data-in="klaerung"]');await page.getByText('Steht im Projekt in der Klärungsliste').waitFor();let z=await t.db('office_projektdokument_zeilen');assert.ok(z.length>=1&&z.every(q=>q.daten.status==='offen'&&/Machbarkeit «/.test(q.daten.fundstelle)));const fragen=z.length;
    await page.click('[data-in="fachplaner"]');await page.getByText('Steht im Projekt in der Liste Fachplanerbedarf').waitFor();z=(await t.db('office_projektdokument_zeilen')).filter(q=>q.daten.kuerzel);assert.ok(z.length>=11);assert.deepEqual(z.filter(q=>q.daten.erforderlich).map(q=>q.daten.kuerzel).sort(),['BPH','BRS','ELT','FRA','GEO','HLS','TWP','VER']);
    await page.click('[data-in="planner"]');await page.getByText('Was die Studie belegt, ist im Planner abgehakt').waitFor({timeout:20000});let k=await t.db('isabella_tasks');const c=(code)=>k.flatMap(q=>q.checklist).find(q=>q.id===code);assert.ok(k.length>20);assert.ok((await t.db('minds_work_buckets')).length>=4);
    assert.equal(c('L1.BAU.1-01').done,true);assert.match(c('L1.BAU.1-01').beleg,/^Machbarkeit, 22\.12\.2026: Bebauungsplan/);assert.deepEqual([c('L1.BAU.1-06').done,/Offen: /.test(c('L1.BAU.1-06').beleg)],[false,true]);assert.ok(!k.some(q=>q.completed_at),'keine Karte schließt von selbst');
    // Jemand nimmt einen Haken heraus: Das Office bietet ihn wieder an, und setzt nur diesen.
    await page.evaluate(()=>{const q=window.__db.isabella_tasks.find(w=>w.checklist.some(e=>e.id==='L1.BAU.1-01'));q.checklist.find(e=>e.id==='L1.BAU.1-01').done=false});await t.reiter('recht');await t.reiter('projekt');await page.getByText('Im Planner ist ein Prüfpunkt belegt und noch offen.').waitFor();await page.click('[data-in="planner"]');await page.getByText('Was die Studie belegt, ist im Planner abgehakt').waitFor();k=await t.db('isabella_tasks');assert.equal(c('L1.BAU.1-01').done,true);
    assert.equal((await t.db('office_projektdokumente')).length,2);assert.equal((await t.db('office_projektdokument_zeilen')).filter(q=>q.daten.sachverhalt).length,fragen);assert.deepEqual(fehler,[]);
  }finally{await t.ctx.close()}
});
test('Adresse wählen statt tippen: Vorschläge, Karte, dann derselbe Lauf; antwortet das Amt nicht, gilt der gewählte Punkt',async()=>{
  const t=await seite({dienste:{photon:true}}),{page,fehler}=t;
  try{
    await page.fill('[name=adresse]','Lindenw');await page.locator('.ad-liste li').first().click();assert.equal(await page.inputValue('[name=adresse]'),'Lindenweg 7, 78999 Tannberg');assert.match(await page.locator('.ad-karte').innerText(),/Lindenweg 7, 78999 Tannberg/);await t.foto('mb-adresse');
    await page.click('[data-los] .btn-primary');await t.fertig();const st=await t.stand();assert.deepEqual([st.ort.flst[0].nr,st.ort.text],['214','Lindenweg 7, Tannberg']);assert.match(JSON.stringify(st.umgebung.punkte.find(p=>p.key==='boden')),/Tannberg-Formation/);assert.deepEqual(fehler,[]);
  }finally{await t.ctx.close()}
  const u=await seite({dienste:{photon:true,weg:/v_al_gemeinde|v_al_strasse|v_al_lage|nominatim/}});
  try{await u.page.fill('[name=adresse]','Lindenw');await u.page.locator('.ad-liste li').first().click();await u.page.click('[data-los] .btn-primary');await u.fertig();const st=await u.stand();assert.equal(st.ort.flst[0].nr,'214');assert.equal(st.ort.text,'Lindenweg 7, 78999 Tannberg');assert.deepEqual(u.fehler,[])}finally{await u.ctx.close()}
});
test('Ohne Unterlagen nach der Umgebung; scheitert das Lesen, kommt trotzdem ein Ergebnis, und was angenommen ist, steht da',async()=>{
  const a=await seite();
  try{
    await a.los(ADRESSE);const lauf=await a.fertig();assert.match(lauf,/§ 34 BauGB/);const st=await a.stand(),f=st.festsetzungen;assert.ok(f.length>=3&&f.every(x=>x.von==='umgebung'));const bf=st.flaechen.filter(x=>x.art==='baufenster').map(x=>x.p),weit=Math.min(...bf[0].flatMap(p=>bf[1].map(q=>Math.hypot(p[0]-q[0],p[1]-q[1]))));assert.equal(bf.length,2,'zwei Häuser längs der Straße, so dicht wie die Nachbarn');assert.ok(weit>=6.5,'mit Abstand zueinander: '+weit);assert.ok(st.ergebnis.vorschlaege.length>=2);assert.equal((await a.page.evaluate(()=>window.__fragen||[])).length,0,'ohne Unterlage keine Anfrage an die KI');await a.reiter('recht');assert.match(await a.page.locator('.mb-tafel').innerText(),/wie die höheren Nachbarn/);await a.foto('mb-34');assert.deepEqual(a.fehler,[]);
  }finally{await a.ctx.close()}
  const b=await seite({fn:"async()=>({data:null,error:{message:'x',context:{json:async()=>({error:'ai_quota_exhausted'})}}})"});
  try{
    await b.los(ADRESSE,BPLAN);const lauf=await b.fertig();assert.match(lauf,/2 Baufenster, 1:500/);assert.match(lauf,/Bei OpenAI ist das Guthaben aufgebraucht/);const st=await b.stand();assert.ok(st.ergebnis.vorschlaege.length>=2);await b.reiter('recht');assert.match(await b.page.locator('.mb-ansehen').innerText(),/Im Bebauungsplan nicht gefunden; angenommen wie die höheren Nachbarn/);assert.deepEqual(b.fehler,[]);
  }finally{await b.ctx.close()}
});
test('Anhalten, schließen oder keine KI: Eine Unterlage gilt erst als gelesen, wenn sie es ist; «Lesen» macht weiter, und verloren ist nichts',async()=>{
  const t=await seite({fn:'async b=>{while(window.__halte)await new Promise(ok=>setTimeout(ok,50));if(window.__ohneKi)return {data:null,error:{message:"x",context:{json:async()=>({error:"ai_quota_exhausted"})}}};return ('+LESER+')(b)}'}),{page}=t,fragt=()=>page.evaluate(()=>{const e=new Event('beforeunload',{cancelable:true});dispatchEvent(e);return e.defaultPrevented}),karte=()=>page.locator('.mb-karte',{hasText:'Bebauungsplan Lindenweg.pdf'}).first().innerText();
  try{
    await page.evaluate(()=>{window.__halte=true});await t.los(ADRESSE,BPLAN);await page.waitForFunction(()=>(window.__fragen||[]).length||/Planzeichnung wird gelesen/.test(document.querySelector('[data-lauf]')?.innerText||''),null,{timeout:60000});assert.equal(await fragt(),true,'der Browser fragt, bevor er schließt');assert.equal(await page.evaluate(()=>window.TBA_OFFICE_TOOL.arbeitet()),true);
    await page.click('[data-halt]');await page.evaluate(()=>{window.__halte=false});await page.waitForFunction(()=>!window.TBA_OFFICE_TOOL.arbeitet());await t.reiter('grund');assert.match(await karte(),/Bebauungsplan Lindenweg\.pdf\s*noch nicht gelesen\s*Lesen/);assert.equal(await fragt(),false);
    // Die KI antwortet nicht: Auch dann steht nicht «keine Festsetzungen» da.
    await page.evaluate(()=>{window.__ohneKi=true;window.__fertig=''});await page.click('[data-lies]');await t.fertig();await t.reiter('grund');assert.match(await karte(),/noch nicht gelesen\s*Noch einmal lesen/);
    await page.evaluate(()=>{window.__ohneKi=false;window.__fertig=''});await page.waitForFunction(()=>!document.querySelector('[data-lauf]:not([hidden])'));await page.click('[data-lies]');await t.fertig();await t.reiter('grund');assert.match(await karte(),/Planzeichnung Seite 1, 1\d Festsetzungen/);const st=await t.stand();assert.equal(st.unterlagen[0].offen,undefined);assert.equal(st.festsetzungen.filter(f=>f.von==='ki').length,14);assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('Kein Kataster, keine Adresse: das Office sagt es und lässt zeichnen',async()=>{
  const {ctx,page,fehler,...t}=await seite({dienste:{weg:/v_al_flurstueck|v_al_gebaeude|v_al_tatsaechliche|3d_gebaeude|3d_gelaende/}});
  try{
    await page.fill('[name=adresse]','Nirgendweg 1, Nirgendwo');await page.click('[data-los] .btn-primary');await page.waitForFunction(()=>/nicht gefunden/.test(document.querySelector('[data-melde]').textContent));
    await page.fill('[name=adresse]',ADRESSE);await page.click('[data-los] .btn-primary');await page.waitForFunction(()=>/Das Grundstück ist noch nicht gezeichnet/.test(document.querySelector('.mb-tafel')?.innerText||''),null,{timeout:60000});await page.click('.mb-fehlt~button,[data-sicht="plan"]:visible >> nth=0');await page.locator('.mb-buehne').waitFor();assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
test('Ältere, gezeichnete Studien öffnen im Plan: DXF mit erkannten Ebenen, ein Baufenster mit genauen Maßen, Norden, Rückgängig; suchen geht wie immer',async()=>{
  const t=await seite({db:studie({flaechen:[F('g','grundstueck',[[0,0],[30,0],[30,34],[0,34]]),F('h','hoehe',[[15,17]],{z:'506,00'})],festsetzungen:REGELN.filter(r=>r.gilt==='alle')})}),{page,fehler}=t;
  try{
    assert.equal(await page.locator('.mb-buehne>svg').isVisible(),true);assert.equal(await page.locator('[data-sicht="modell"]').isVisible(),false);
    const dxf=B.dxf({flaechen:[F('s','strasse',[[-6,34],[40,34],[40,42],[-6,42]])],haeuser:[],versatz:[0,0]});await t.reiter('grund');const [w]=await Promise.all([page.waitForEvent('filechooser'),page.click('[data-hoch="dxf"]')]);await w.setFiles({name:'Lageplan.dxf',mimeType:'application/dxf',buffer:Buffer.from(dxf,'latin1')});await page.waitForFunction(()=>/1 Flächen aus/.test(document.querySelector('[data-melde]').textContent));
    // Rechteck: zwei Punkte für die Seite, einer für die Tiefe; danach auf den Zentimeter genau.
    await page.click('[data-neu-art="baufenster"]');await klick(page,5,9);await klick(page,24,9);await klick(page,20,28);await page.locator('.mb-gewaehlt').waitFor();assert.equal(await page.inputValue('[data-k="f.name"]'),'BF 1');await page.fill('[data-k="f.l"]','19');await page.press('[data-k="f.l"]','Tab');await page.fill('[data-k="f.b"]','20,5');await page.press('[data-k="f.b"]','Tab');assert.match(await page.locator('.mb-gewaehlt .meta').innerText(),/389,5 m²/);await t.foto('mb-gezeichnet');
    await page.locator('.mb-buehne').focus();await page.keyboard.press('Delete');assert.equal((await t.stand()).flaechen.filter(f=>f.art==='baufenster').length,0);await page.click('[data-zurueck]:visible');const st=await t.stand();assert.equal(st.flaechen.find(f=>f.art==='baufenster').haus,'Haus 1');
    await t.reiter('recht');await page.selectOption('[data-k="neu.art"]','gh');await page.fill('[data-eigen] [name=wert]','516,00');await page.click('[data-eigen] button');await t.reiter('entwurf');await page.locator('.mb-tafel [data-suche],[data-ergebnis] [data-suche]').first().click();await page.locator('.mb-vorschlaege article').first().waitFor({timeout:90000});assert.equal(await page.locator('[data-sicht="schnitt"]').isVisible(),true);assert.deepEqual(fehler,[]);
    // Neu geöffnet, die Felder in der Reihenfolge der Datenbank: Das Ergebnis gilt noch. Erst eine andere Vorgabe macht es alt; eines ohne Zählung der Rechnung heißt «früher».
    await t.stand();const zeile=(await t.db('office_machbarkeiten'))[0],jsonb=x=>Array.isArray(x)?x.map(jsonb):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort((a,b)=>a.length-b.length||(a<b?-1:1)).map(k=>[k,jsonb(x[k])])):x;
    for(const [frueher,erwartet] of [[false,/zulässig$/],[true,/zulässig, mit einer früheren Fassung gerechnet$/]]){
      const state=jsonb(zeile.state);if(frueher)delete state.ergebnis.rechnung;const n=await seite({db:{office_machbarkeiten:[{...zeile,state}]}});
      try{const kopf=n.page.locator('.mb-vkopf .meta');assert.match(await kopf.innerText(),erwartet);if(!frueher){await n.reiter('entwurf');await n.page.evaluate(()=>{for(const d of document.querySelectorAll('.mb-tafel details'))d.open=true});await n.page.fill('[data-k="v.tief"]','13');await n.page.press('[data-k="v.tief"]','Tab');await n.page.waitForFunction(()=>/zulässig, seitdem hat sich etwas geändert$/.test(document.querySelector('.mb-vkopf .meta').innerText))}assert.deepEqual(n.fehler,[])}finally{await n.ctx.close()}
    }
  }finally{await t.ctx.close()}
});
test('Jemand anderes hat gespeichert: nichts wird überschrieben, der neue Stand lässt sich laden',async()=>{
  const {ctx,page,fehler,reiter}=await seite({db:studie()});
  try{await page.evaluate(()=>{window.__db.office_machbarkeiten[0].server_revision=9;window.__db.office_machbarkeiten[0].state.grundlage.nord=12});await reiter('grund');await page.fill('[data-k="g.nord"]','5');await page.press('[data-k="g.nord"]','Tab');await page.locator('[data-neu-laden]').waitFor();await page.click('[data-neu-laden]');await reiter('grund');await page.waitForFunction(()=>document.querySelector('[data-k="g.nord"]')?.value==='12,0');assert.deepEqual(fehler,[])}finally{await ctx.close()}
});
test('Baurecht: Jede Fundstelle, auch im Zitat aus dem Bebauungsplan, öffnet den amtlichen Wortlaut als Blatt; die Studie bleibt stehen',async()=>{
  const A=JSON.parse(fs.readFileSync(new URL('./fixtures/vorschriften.json',import.meta.url),'utf8')),recht={office_vorschriften:A.vorschriften.map(({teile,...v})=>({...v,fassungen:[],teile_anzahl:teile.length})),office_vorschrift_teile:A.vorschriften.flatMap(v=>v.teile.map(x=>({...x,vorschrift_id:v.id,gilt_ab:null,gilt_bis:null})))};
  const t=await seite({db:{...recht,...studie({festsetzungen:[...REGELN,R('r99','sonstiges','Untergeordnete Bauteile dürfen vortreten',null,'alle',{quelle:{name:'Bebauungsplan Bergstraße.pdf',seite:2,ziffer:'1.4',zitat:'Ein Vortreten im Sinn des § 20 Abs. 1 BauNVO ist zulässig.'}})]})}}),{page,fehler}=t;
  try{
    await t.reiter('recht');const karte=page.locator('.mb-karte',{has:page.locator('h2',{hasText:'Abstandsflächen'})});assert.match(await karte.innerText(),/Art\. 6 BayBO, Abs\. 1 bis 7 in der Fassung ab 01\.05\.2026/);
    const z=page.locator('.mb-tafel a[data-vorschrift="bund-baunvo:20:1"]');assert.equal(await z.count(),1,'auch im Zitat');assert.match(await z.getAttribute('href'),/vorschriften\.html\?projekt=aaaaaaaa.*&stelle=bund-baunvo:20:1$/);
    const wo=page.url();await karte.locator('a[data-vorschrift="by-baybo:6"]').click();const blatt=page.locator('dialog.vs-blatt');await blatt.locator('h2',{hasText:'Abstandsflächen'}).waitFor();assert.equal(page.url(),wo);await t.foto('mb-vorschrift');await page.keyboard.press('Escape');await blatt.waitFor({state:'detached'});
    assert.equal(await page.locator('.mb-reiter [aria-current="true"]').innerText().then(x=>/Baurecht/.test(x)),true);assert.deepEqual(fehler,[]);
  }finally{await t.ctx.close()}
});
test('Bauordnung am Entwurf: Aus Höhe, Wohnungen und Bebauungsplan folgt, was das Land verlangt; ändert sich das Haus, ändert es sich mit, und die Maße stehen in der Studie',async()=>{
  // Der Wortlaut, auf dem die Zahlen ruhen (amtlich, gemeinfrei)
  const TEXTE=JSON.parse(fs.readFileSync(new URL('./fixtures/vorschriften-zahlen.json',import.meta.url),'utf8')),recht={office_vorschriften:TEXTE.map(({teile,...v})=>({...v,angekuendigt:[],fassungen:[],teile_anzahl:teile.length,geprueft_am:'2026-12-22T04:10:00Z',fehler:null})),office_vorschrift_teile:TEXTE.flatMap(v=>v.teile.map((t,i)=>({vorschrift_id:v.id,...t,reihenfolge:i+1,gilt_ab:null,gilt_bis:null})))};
  const H=(id,bf,o={})=>({id,name:bf==='b1'?'Haus A':'Haus B',bf,x:bf==='b1'?14:45,y:bf==='b1'?19:22,l:14,b:11,dreh:0,gelaende:507,eg:507.2,hoehe:3,gg:false,traufe:512.8,dach:{form:'sattel',first:'l',neigung:35},...o});
  const s=studie({varianten:[{id:'v1',name:'Entwurf',haeuser:[H('h1','b1'),H('h2','b2',{traufe:511.4})]}]}),t=await seite({db:{...s,...recht}}),{page}=t;
  try{
    await t.reiter('recht');const k=page.locator('.mb-karte',{has:page.locator('.mb-amhaus')});await k.waitFor();const zeile=n=>k.locator('.mb-amhaus>li',{has:page.locator('span',{hasText:new RegExp('^'+n+'$')})});
    assert.match(await k.locator('.meta').innerText(),/^Haus A, das Haus mit der höchsten Gebäudeklasse\.$/);assert.match(await zeile('Verfahren').innerText(),/Genehmigungsfreistellung möglich/);assert.match(await zeile('Aufzug').innerText(),/nicht nötig/);assert.equal(await zeile('Sonderbau').count(),0,'was nicht zutrifft und nichts ändert, steht nicht da');await t.foto('machbarkeit-bauordnung');
    // Die Fundstelle öffnet den Wortlaut als Blatt; «Alles prüfen» nimmt dieselben Maße mit.
    await zeile('Aufzug').locator('a[data-vorschrift]').click();await page.locator('.vs-blatt h2',{hasText:'Aufzüge'}).waitFor();await page.locator('[data-blatt-zu]').click();assert.match(await k.locator('.mb-kk a').getAttribute('href'),/vorschriften\.html\?projekt=aaaaaaaa.*&pruefen=hoehe:[\d.]+,geschosse:\d,wohnungen:\d,groesste:\d+,.*plan:ja,gebiet:WA$/);
    // Drei Geschosse mehr: höher als 13 m und über den Festsetzungen. Dann braucht das Haus einen Aufzug, und eine Freistellung gibt es nicht mehr.
    await t.reiter('entwurf');const mehr=page.locator('[data-hw="0.geschoss"][data-w="1"]');if(!await mehr.isVisible())await page.locator('[data-tafel] details',{has:mehr}).last().locator('summary').first().click();for(let i=0;i<3;i++)await mehr.click();await t.reiter('recht');await page.waitForFunction(()=>/Vereinfachtes Verfahren/.test(document.querySelector('.mb-amhaus')?.innerText||''));assert.match(await zeile('Aufzug').innerText(),/^Aufzug\s+nötig/);assert.match(await zeile('Zweiter Rettungsweg').innerText(),/Drehleiter oder zweite Treppe/);
    const m=(await t.stand()).masse;assert.equal(m.name,'Machbarkeit Haus am Hang');assert.equal(m.plan,'befreiung');assert.equal(m.gebiet,'WA');assert.deepEqual(m.haeuser.map(h=>h.name),['Haus A','Haus B']);assert.equal(m.haeuser[0].klasse,5);assert.ok(m.haeuser[0].hoehe>13&&m.haeuser[1].hoehe<13);
    assert.deepEqual(t.fehler,[]);
  }finally{await t.ctx.close()}
});

test('iPhone: der Lauf steht oben, alles in einer Spalte, nichts läuft über; ohne Projekt eine Auswahl',async()=>{
  const t=await seite({viewport:{width:390,height:844}}),{page,fehler}=t;
  try{
    await t.los(ADRESSE,BPLAN);await page.locator('[data-lauf] li.laeuft').first().waitFor();const [l,m]=await page.evaluate(()=>['[data-lauf]','.mb-buehne2'].map(q=>document.querySelector(q).getBoundingClientRect().top));assert.ok(l<m,'der Lauf steht über dem Modell');await t.fertig();
    for(const s of ['entwurf','recht','kosten','zeit','umgebung','projekt','grund']){await t.reiter(s);assert.deepEqual(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth?[]:[...document.querySelectorAll('#mb *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&!e.closest('svg,.mb-vorschlaege,.mb-werkzeuge')).slice(0,6).map(e=>e.tagName+'.'+e.className+' '+Math.round(e.getBoundingClientRect().right))),[],s);await t.foto('mb-iphone-'+s,{fullPage:true});
      // Jede Zahl ist ganz zu lesen, auch neben ihrer Einheit.
      if(s==='entwurf'){assert.ok(await page.locator('.mb-seiten input').count()>3);for(const [b,h] of [[1024,768],[820,1180],[390,844]]){await page.setViewportSize({width:b,height:h});assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('.mb-tafel input:not([type=checkbox])')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1).map(e=>e.dataset.k+' '+e.value)),[],b+' breit')}}}
    await page.click('[data-bericht]');await page.locator('.mb-blatt').first().waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(fehler,[]);
  }finally{await t.ctx.close()}
  const b=await seite({adresse:'machbarkeit.html'});try{assert.match(await b.page.locator('.mb-projekte').innerText(),/Haus am Hang/)}finally{await b.ctx.close()}
});
test('«Skizzieren» führt mit dem Lageplan ins Skizzenbuch; eine Variante, die dort entstanden ist, steht beim Zurückkommen da',async()=>{
  const t=await seite({db:studie()}),{page,fehler}=t;
  try{
    await page.locator('[data-skizzieren]').waitFor();const haus={id:'h1',name:'Haus A',bf:'b1',x:14,y:18,l:14,b:12,dreh:0,eg:507.05,gelaende:506.9,hoehe:3,gg:false,dach:{form:'sattel',neigung:32,first:'l'},traufe:513.35,anbau:null,gauben:[],balkone:[]};
    await page.evaluate(haus=>{const s=window.__db.office_machbarkeiten[0];s.state={...s.state,varianten:[...(s.state.varianten||[]),{id:'sabcb0',name:'Skizze: Probe',haeuser:[haus]}]};s.server_revision++;document.dispatchEvent(new Event('visibilitychange'))},haus);
    await page.waitForFunction(()=>/Neu aus dem Skizzenbuch: Skizze: Probe/.test(document.querySelector('[data-melde]')?.innerText||''));assert.match(await page.locator('[data-tafel]').innerText(),/Haus A\s+14,0 × 12,0 m/);
    await page.route('**/skizzenbuch.html*',r=>r.fulfill({contentType:'text/html',body:'Skizzenbuch'}));await page.click('[data-skizzieren]');await page.waitForURL(new RegExp('skizzenbuch\\.html\\?projekt='+P+'&lageplan='+M));assert.deepEqual(fehler,[]);
  }finally{await t.ctx.close()}
});
test('Ein Baukörper mit schrägen Seiten aus dem Skizzenbuch: im Plan, im Schnitt und im Bericht derselbe Umriss; Maße strecken ihn, Dach und Gauben gibt es nicht',async()=>{
  const haus=o=>({id:'h1',name:'Haus A',bf:'b1',x:14.5,y:18,l:18,b:14,dreh:0,eg:507.05,gelaende:506.9,hoehe:3,gg:false,dach:{form:'flach',neigung:0,first:'l'},traufe:513.45,anbau:null,gauben:[],balkone:[],...o}),um=[[-9,-7],[9,-7],[7.5,7],[4,7],[4.4,0],[-4,0],[-4,7],[-9,7]];
  const t=await seite({db:studie({varianten:[{id:'v1',name:'Skizze: Hof',haeuser:[haus({um}),haus({id:'h2',name:'Haus B',bf:'b2',x:45.5,y:20,l:14,b:9,um:[[-7,-4.5],[7,-4.5],[4,4.5],[-7,4.5]]})]}]})}),{page,fehler}=t,h=async()=>(await t.stand()).varianten[0].haeuser[0];
  try{
    await t.reiter('entwurf');const tafel=page.locator('[data-tafel]');assert.match(await tafel.innerText(),/Haus A\s+über alles 18,0 × 14,0 m[\s\S]*Haus B\s+über alles 14,0 × 9,0 m/);await tafel.locator('details').first().evaluate(d=>{d.open=true});assert.match(await tafel.innerText(),/Schräger Umriss aus dem Skizzenbuch, \d+,\d m² Grundfläche/);
    assert.equal(await page.locator('[data-k="h.0.form"]').count(),0);assert.equal(await page.locator('[data-gauben-v="0"],[data-balkon-v="0"]').count(),0);const f0=K.standflaeche(await h());
    await page.fill('[data-k="h.0.l"]','19,8');await page.press('[data-k="h.0.l"]','Tab');const n=await h();assert.equal(n.l,19.8);assert.ok(Math.abs(K.standflaeche(n)/f0-1.1)<.002,'der Umriss geht mit');assert.equal(n.um.length,8);await page.locator('[data-zurueck]:visible').first().click();assert.equal((await h()).l,18);
    await page.click('[data-sicht="plan"]');assert.equal(await page.locator('.mb-buehne svg .mb-koerper').count(),2);const ecken=await page.locator('.mb-buehne svg .mb-koerper').first().evaluate(p=>p.getAttribute('d').match(/-?[\d.]+ -?[\d.]+/g).length);assert.equal(ecken,8);await t.foto('mb-schraeg-plan');
    await page.click('[data-sicht="schnitt"]');await page.locator('.mb-shaus').first().waitFor();await t.foto('mb-schraeg-schnitt');
    await page.click('[data-bericht]');await page.locator('.mb-blatt').first().waitFor();await page.waitForTimeout(400);await t.foto('mb-schraeg-bericht',{fullPage:true});assert.deepEqual(fehler,[]);
  }finally{await t.ctx.close()}
});
