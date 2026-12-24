// Chromium: Dateien lesen im Browser (23.12.2026), mit dem echten pdf.js und erfundenen Dateien. Supabase und das Modell sind nachgebaut;
// was die Datenbank daraus macht, prüft tests/sql/office-datei-lesen-acceptance.sql. Keine Produktion.
import test from 'node:test';import assert from 'node:assert/strict';import {chromium} from 'playwright';import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import {fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../../',import.meta.url)),require=createRequire(import.meta.url),{seitenPdf,zip}=require('../fixtures/seiten-pdf.cjs');
const paket=n=>{const x=require.resolve(n);return x.slice(0,x.lastIndexOf('/node_modules/'+n+'/')+('/node_modules/'+n+'/').length)},typen={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript'};
const dateien=new Map(),HALLE='<!doctype html><html lang="de"><meta charset="utf-8"><title>Lesen</title><script src="../datei-lesen-kern.js"></script><script src="./datei-lesen.js"></script><p>Office</p>';
const server=http.createServer((q,a)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/app/halle.html'){a.writeHead(200,{'content-type':'text/html'});a.end(HALLE);return}if(u.startsWith('/datei/')){a.writeHead(200,{'content-type':'application/octet-stream'});a.end(dateien.get(u.slice(7)));return}
  fs.readFile(path.join(root,u),(e,b)=>{if(e){a.writeHead(404);a.end();return}a.writeHead(200,{'content-type':typen[path.extname(u)]||'application/octet-stream'});a.end(b)})});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true});test.after(async()=>{await browser.close();server.close()});
// files: [{id,name,bytes}]; modell: Antworten je Anfrage, null heißt: nicht erreichbar
async function halle(files,{viewport={width:1440,height:900},versuche={},modell='gut'}={}){ // vorher: wie weit ein Modell schon gelesen hat
  for(const f of files)dateien.set(f.id,f.bytes);const ctx=await browser.newContext({viewport}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  await page.route(/cdn\.jsdelivr\.net/,r=>{const p=new URL(r.request().url()).pathname.replace(/^\/npm\/pdfjs-dist@[^/]+\//,'');fs.readFile(path.join(paket('pdfjs-dist'),p),(e,b)=>e?r.abort():r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:b}))});
  // Jede geöffnete Datei hat ihren Arbeiter; wer fertig ist, muss ihn beenden, sonst bleibt sie im Speicher.
  await page.addInitScript(()=>{const W=window.Worker;window.__arbeiter={auf:0,zu:0};window.Worker=class extends W{constructor(...a){super(...a);window.__arbeiter.auf++}terminate(){window.__arbeiter.zu++;super.terminate()}}});
  await page.addInitScript(({files,versuche,modell})=>{
    const offen=new Map(files.map(f=>[f.id,f])),L=window.__log={rpc:[],ansehen:[],stand:[]};window.addEventListener('office:datei-lesen',e=>L.stand.push(e.detail.name+': '+e.detail.text));
    window.MINDS_SUPABASE={rpc:async(n,a)=>{L.rpc.push([n,a]);if(n==='office_dateien_zu_lesen')return {data:[...offen.values()].slice(0,1),error:null};if(n==='office_datei_lesen_beginnen')return {data:versuche[a.p_file]??1,error:null};offen.delete(a.p_file);return {data:{status:'completed'},error:null}},
      storage:{from:()=>({download:async p=>({data:await(await fetch('/datei/'+p)).blob(),error:null})})},
      functions:{invoke:async(n,{body})=>{L.ansehen.push(body.seiten.map(s=>({seite:s.seite,aufgabe:s.aufgabe,...(s.vorhanden?{vorhanden:s.vorhanden}:{}),bilder:s.bilder.length,jpeg:s.bilder.every(b=>b.startsWith('data:image/jpeg;base64,')&&b.length>2000)})));if(modell==='weg')return {data:null,error:{message:'502'}};return {data:{seiten:body.seiten.map(s=>({seite:s.seite,text:s.aufgabe==='lesen'?'GELESEN '+s.seite:'',dargestellt:'Zeichnung auf Seite '+s.seite+'.'}))},error:null}}}};
    // Zwischen zwei Versuchen wartet der Leser Sekunden; hier nicht.
    const st=window.setTimeout;window.setTimeout=(f,ms,...a)=>st(f,ms>=1000&&ms<=3000?5:ms,...a);
  },{files:files.map(f=>({id:f.id,name:f.name,storage_path:f.id,project_id:'p',size_bytes:f.bytes.length,vorher:f.vorher||null})),versuche,modell});
  await page.goto('http://127.0.0.1:'+server.address().port+'/app/halle.html');
  const t={page,fehler,log:()=>page.evaluate(()=>window.__log),arbeiter:async()=>{await page.waitForTimeout(400);return page.evaluate(()=>[window.__arbeiter.auf,window.__arbeiter.zu])},lies:async()=>{await page.evaluate(()=>window.TBA_DATEI_LESEN.runde());return t.log()},ab:l=>l.rpc.filter(([n])=>n==='office_datei_lesen_ablegen').map(([,a])=>a),weg:l=>l.rpc.filter(([n])=>n==='office_datei_lesen_gescheitert').map(([,a])=>a),zu:()=>ctx.close()};return t;
}
const A4={breite:595,hoehe:842},A3={breite:1191,hoehe:842},A1={breite:2384,hoehe:1684};
const TEXT=[[60,780,18,'Objektbeschreibung'],[60,740,11,'Das Haus steht am Hang, die Räume öffnen sich nach Süden. Der Grund-'],[60,724,11,'riss folgt dem Gelände.'],[60,690,11,'KG 300'],[300,690,11,'1.234.567 €']];

test('eine große Präsentation: jede Seite mit ihrem Text und ihrer Nummer; das Modell sieht nur Scan und Zeichnung, die leere Seite nicht',async()=>{
  const bytes=seitenPdf([{...A4,text:TEXT},{...A4,striche:true},A4,{...A3,striche:true,text:[[80,780,14,'Grundriss Erdgeschoss M 1:100'],[200,400,9,'Wohnen 45,30 m²'],[500,400,9,'Küche 18,20 m²'],[700,300,9,'Bad 8,10 m² und Garderobe 6,00 m²']]}],{ballast:25e6});
  assert.ok(bytes.length>25e6);const t=await halle([{id:'f1',name:'Präsentation.pdf',bytes}]),l=await t.lies(),[a]=t.ab(l),p=a.p;
  assert.deepEqual(t.fehler,[]);assert.equal(t.ab(l).length,1);assert.equal(p.fassung,createHash('sha256').update(bytes).digest('hex'));assert.equal(p.leser,'browser-datei-1');assert.equal(p.umfang,'complete_text');assert.equal(p.seitenangabe,'pdf_page');
  assert.deepEqual(p.segmente.map(s=>[s.segment_no,s.segment_kind,s.locator.page,s.locator.verified]),[[0,'page_text',1,true],[1,'page_text',2,true],[2,'page_text',4,true]]);
  assert.equal(p.segmente[0].content,'Objektbeschreibung\nDas Haus steht am Hang, die Räume öffnen sich nach Süden. Der Grundriss folgt dem Gelände.\nKG 300 | 1.234.567 €');
  assert.equal(p.segmente[1].content,'GELESEN 2\n\nDargestellt (von der KI beschrieben): Zeichnung auf Seite 2.');assert.equal(p.segmente[1].locator.reading,'model');
  assert.match(p.segmente[2].content,/^Grundriss Erdgeschoss M 1:100[\s\S]*Wohnen 45,30 m² \| Küche 18,20 m²[\s\S]*Dargestellt \(von der KI beschrieben\): Zeichnung auf Seite 4\.$/);assert.equal(p.segmente[2].locator.reading,undefined);
  assert.deepEqual(l.ansehen.map(g=>g.map(s=>[s.seite,s.aufgabe,s.bilder,s.jpeg,/^Grundriss Erdgeschoss/.test(s.vorhanden||'')])),[[[2,'lesen',1,true,false],[4,'zeigen',1,true,true]]]);
  assert.deepEqual(p.angaben,{seiten:4,vom_modell:1,beschrieben:2});assert.equal(l.stand.at(-1),'Präsentation.pdf: Gelesen');assert.ok(l.stand.some(x=>/Seite 3 von 4/.test(x)));
  assert.deepEqual(await t.arbeiter(),[1,1],'nach dem Lesen ist die Datei wieder zu');
  await t.zu();
});

test('ein großer Plan ohne Text kommt in vier Teilen; ein Bild wird ein Text ohne Seiten; Word und PowerPoint brauchen kein Modell',async()=>{
  const png=await(async()=>{const p=await browser.newPage();const b=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=1200;c.height=800;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,1200,800);g.fillStyle='#345';for(let i=0;i<60;i++)g.fillRect(i*19,i*13,300,6);return c.toDataURL('image/png').split(',')[1]});await p.close();return Buffer.from(b,'base64')})();
  const w=x=>'<w:p><w:r><w:t>'+x+'</w:t></w:r></w:p>',f=x=>'<p:sld><a:p><a:r><a:t>'+x+'</a:t></a:r></a:p></p:sld>';
  const t=await halle([{id:'plan',name:'Lageplan.pdf',bytes:seitenPdf([{...A1,striche:true}])},{id:'foto',name:'Attika.png',bytes:png},{id:'word',name:'Protokoll.docx',bytes:zip([['word/document.xml','<w:document><w:body>'+w('Jour fixe vom 11.01.2027')+w('Die Fassade wird aus Holz &amp; Putz.')+'</w:body></w:document>']])},
    {id:'folien',name:'Entwurf.pptx',bytes:zip([['ppt/slides/slide2.xml',f('Ansicht Süd')],['ppt/slides/slide1.xml',f('Entwurf')],['ppt/slides/slide10.xml',f('Danke')],['ppt/slides/_rels/slide2.xml.rels','<Relationships><Relationship Id="r1" Type="http://x/notesSlide" Target="../notesSlides/notesSlide1.xml"/></Relationships>'],['ppt/notesSlides/notesSlide1.xml',f('Fenster zeigen')]])},{id:'mail',name:'Rückfrage.txt',bytes:Buffer.from('Bitte das Bad noch einmal prüfen.')}]);
  const l=await t.lies(),ab=t.ab(l),von=id=>ab.find(a=>a.p_file===id).p;assert.deepEqual(t.fehler,[]);assert.equal(ab.length,5);
  assert.deepEqual(l.ansehen,[[{seite:1,aufgabe:'lesen',bilder:4,jpeg:true}],[{seite:1,aufgabe:'lesen',bilder:1,jpeg:true}]]);
  const b=von('foto');assert.deepEqual([b.umfang,b.seitenangabe,b.segmente[0].segment_kind,b.segmente[0].locator],['partial_text','unverified_page','unpaged_text',{reading:'model'}]);assert.match(b.segmente[0].content,/^GELESEN 1/);
  assert.match(von('word').segmente[0].content,/Jour fixe vom 11\.01\.2027\n[\s\S]*Holz & Putz\./);assert.equal(von('word').umfang,'complete_text');
  assert.deepEqual(von('folien').segmente.map(s=>[s.locator.page,s.content]),[[1,'Entwurf'],[2,'Ansicht Süd\n\nNotizen: Fenster zeigen'],[3,'Danke']]);assert.equal(von('mail').segmente[0].content,'Bitte das Bad noch einmal prüfen.');
  await t.zu();
});

test('das Modell ist nicht erreichbar: später noch einmal; beim dritten Mal gilt, was da ist; ein kaputtes PDF nie wieder',async()=>{
  const teils=seitenPdf([{...A4,text:TEXT},{...A4,striche:true}]),scan=seitenPdf([{...A4,striche:true}]);
  const t=await halle([{id:'eins',name:'Gutachten.pdf',bytes:teils},{id:'drei',name:'Gutachten 2.pdf',bytes:teils},{id:'scan',name:'Scan.pdf',bytes:scan},{id:'kaputt',name:'Kaputt.pdf',bytes:Buffer.from('das ist kein PDF')},{id:'leer',name:'Leer.pdf',bytes:seitenPdf([A4])}],{versuche:{eins:1,drei:3,scan:3},modell:'weg'});
  const l=await t.lies(),ab=t.ab(l),weg=t.weg(l);assert.deepEqual(t.fehler,[]);
  assert.deepEqual(ab.map(a=>a.p_file),['drei']);assert.equal(ab[0].p.umfang,'partial_text');assert.deepEqual(ab[0].p.angaben.ohne,[2]);assert.equal(ab[0].p.segmente.length,1);
  assert.deepEqual(weg.map(a=>[a.p_file,a.p_endgueltig,a.p_pause]),[['eins',false,180],['scan',false,180],['kaputt',true,60],['leer',true,60]]);assert.equal(weg[2].p_grund,'Die Datei ist beschädigt');assert.equal(weg[3].p_grund,'Kein Text und nichts zu erkennen');
  const [auf,zu]=await t.arbeiter();assert.equal(auf,5);assert.equal(zu,5,'auch die kaputte');
  await t.zu();
});

test('was ein Modell schon gelesen hat: Der Text der Datei kommt dazu; ein Scan, der schon ganz gelesen ist, kostet nichts noch einmal',async()=>{
  const scan=seitenPdf([{...A4,striche:true},{...A4,striche:true}]),t=await halle([{id:'plan',name:'Grundriss.pdf',bytes:seitenPdf([{...A3,text:TEXT}]),vorher:'ganz'},{id:'ganz',name:'Vertrag.pdf',bytes:scan,vorher:'ganz'},{id:'teil',name:'Satzung.pdf',bytes:scan,vorher:'teil'}]);
  const l=await t.lies(),ab=t.ab(l);assert.deepEqual(t.fehler,[]);assert.deepEqual(ab.map(a=>[a.p_file,a.p.angaben.vom_modell,a.p.umfang]),[['plan',0,'complete_text'],['teil',2,'complete_text']]);
  assert.match(ab[0].p.segmente[0].content,/KG 300 \| 1\.234\.567 €/);assert.deepEqual(l.ansehen.map(g=>g.map(s=>s.aufgabe)),[['zeigen'],['lesen','lesen']]);
  assert.deepEqual(t.weg(l).map(a=>[a.p_file,a.p_grund,a.p_endgueltig]),[['ganz','Schon gelesen',true]]);assert.ok(l.stand.includes('Vertrag.pdf: Gelesen'));await t.zu();
});

test('am Telefon liest niemand nebenbei',async()=>{
  const t=await halle([{id:'f',name:'Plan.pdf',bytes:seitenPdf([{...A4,text:TEXT}])}],{viewport:{width:390,height:844}}),l=await t.lies();assert.deepEqual(l.rpc,[]);await t.zu();
});
