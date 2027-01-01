// Produktbibliothek: ein ganzes Paket (ZIP mit Tabelle, Datenblättern und Fotos) im echten Browser (30.12.2026). Kein Netz, keine
// Produktion; Firmen und Produkte sind erfunden, die KI ist ersetzt. Geprüft wird der Weg einer Kollegin: ZIP wählen, sehen, was da ist
// und was fehlt, lesen lassen, vier Karten durchsehen, übernehmen; mitten im Speichern bricht die Verbindung ab, und beim zweiten Mal
// entsteht nichts doppelt. Danach das Produktblatt mit zwei Fotos, Link und der Leistung bei niedriger Vorlauftemperatur.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';

const root=fileURLToPath(new URL('../../',import.meta.url));
const fake=fs.readFileSync(new URL('./fixtures/fake-supabase-produkte.js',import.meta.url),'utf8');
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
const FOTOS=process.env.FOTOS||'';
const foto=async(page,name)=>{if(FOTOS)await page.screenshot({path:path.join(FOTOS,name+'.png'),fullPage:true})};
const adresse=p=>`http://localhost:${server.address().port}/${p}`;
let pdfjsOrdner='';
try{pdfjsOrdner=path.join(path.dirname(createRequire(import.meta.url).resolve('pdfjs-dist/package.json')),'legacy','build')}catch{}
if(pdfjsOrdner&&!fs.existsSync(path.join(pdfjsOrdner,'pdf.min.mjs')))pdfjsOrdner='';

// ---------- Kleine Dateien ohne Bibliothek ----------
function pdf(seiten){
  const teile=['%PDF-1.4\n'],offs=[];const obj=(nr,t)=>{offs[nr]=teile.join('').length;teile.push(nr+' 0 obj\n'+t+'\nendobj\n')};
  const n=seiten.length,font=3+2*n;
  obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Kids ['+seiten.map((_,i)=>(3+2*i)+' 0 R').join(' ')+'] /Count '+n+' >>');
  seiten.forEach((t,i)=>{const s='BT /F1 14 Tf 50 800 Td ('+t+') Tj ET';
    obj(3+2*i,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 '+font+' 0 R >> >> /Contents '+(4+2*i)+' 0 R >>');obj(4+2*i,'<< /Length '+s.length+' >>\nstream\n'+s+'\nendstream')});
  obj(font,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const xref=teile.join('').length;
  teile.push('xref\n0 '+(font+1)+'\n0000000000 65535 f \n'+Array.from({length:font},(_,i)=>String(offs[i+1]).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+(font+1)+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
  return Buffer.from(teile.join(''),'latin1');
}
const crcTafel=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
const crc=b=>{let c=0xffffffff;for(const x of b)c=crcTafel[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0};
// Ein PNG mit durchsichtigem Rand, wie ein freigestelltes Produktfoto.
function png(w,h,[r,g,b]){
  const zeile=Buffer.alloc(1+w*4);for(let x=0;x<w;x++){const innen=x>w*0.2&&x<w*0.8;zeile.set(innen?[r,g,b,255]:[0,0,0,0],1+x*4)}
  const kopf=Buffer.alloc(13);kopf.writeUInt32BE(w,0);kopf.writeUInt32BE(h,4);kopf.set([8,6,0,0,0],8);
  return Buffer.concat([Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]),stueckPng('IHDR',kopf),stueckPng('IDAT',zlib.deflateSync(Buffer.concat(Array(h).fill(zeile)))),stueckPng('IEND',Buffer.alloc(0))]);
}
const stueckPng=(typ,d)=>{const t=Buffer.concat([Buffer.from(typ),d]),l=Buffer.alloc(4),c=Buffer.alloc(4);l.writeUInt32BE(d.length);c.writeUInt32BE(crc(t));return Buffer.concat([l,t,c])};
// Ein Maßbild: schwarze Linien auf Weiß.
function strichPng(w,h){
  const kopf=Buffer.alloc(13);kopf.writeUInt32BE(w,0);kopf.writeUInt32BE(h,4);kopf.set([8,0,0,0,0],8);
  const zeilen=Array.from({length:h},(_,y)=>Buffer.from([0,...Array.from({length:w},(_,x)=>x%90<3&&y>20&&y<h-20||y%80<3&&x>20&&x<w-20?20:255)]));
  return Buffer.concat([Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]),stueckPng('IHDR',kopf),stueckPng('IDAT',zlib.deflateSync(Buffer.concat(zeilen))),stueckPng('IEND',Buffer.alloc(0))]);
}
function zip(dateien){
  const lokal=[],zentral=[];let ort=0;
  for(const [name,inhalt] of dateien){
    const n=Buffer.from(name,'utf8'),d=Buffer.isBuffer(inhalt)?inhalt:Buffer.from(inhalt,'utf8'),z=zlib.deflateRawSync(d),k=Buffer.alloc(30),c=Buffer.alloc(46),summe=crc(d);
    k.writeUInt32LE(0x04034b50,0);k.writeUInt16LE(20,4);k.writeUInt16LE(0x800,6);k.writeUInt16LE(8,8);k.writeUInt32LE(summe,14);k.writeUInt32LE(z.length,18);k.writeUInt32LE(d.length,22);k.writeUInt16LE(n.length,26);
    c.writeUInt32LE(0x02014b50,0);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(0x800,8);c.writeUInt16LE(8,10);c.writeUInt32LE(summe,16);c.writeUInt32LE(z.length,20);c.writeUInt32LE(d.length,24);c.writeUInt16LE(n.length,28);c.writeUInt32LE(ort,42);
    lokal.push(k,n,z);zentral.push(c,n);ort+=30+n.length+z.length;
  }
  const mitte=Buffer.concat(zentral),e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50,0);e.writeUInt16LE(dateien.length,8);e.writeUInt16LE(dateien.length,10);e.writeUInt32LE(mitte.length,12);e.writeUInt32LE(ort,16);
  return Buffer.concat([...lokal,mitte,e]);
}
const KOPF='Nr; Name; Hersteller; Produktseite; Preis; Einheit; Preis gilt für; Preis Stand; Preisquelle; Kontakt; Adresse; Telefon; E-Mail; Website; Hinweis\n';
const TABELLE=KOPF+
  '1; Lamella Plan; Wärmewerk; https://waermewerk.invalid/lamella-plan; 1.190,00 brutto; Stück; 1800 × 500 mm; 2026-10; https://waermewerk.invalid/preise.pdf; Wärmewerk Vertrieb Süd; Musterweg 3, 80000 München; +49 89 000000; info@waermewerk.invalid; https://waermewerk.invalid; \n'+
  '2; Kugelleuchte Mond; Hersteller B; https://hersteller-b.invalid/mond; 450; ; ; ; ; ; ; +49 000 9999-9; ; ; \n'+
  '3; Griff Oval; Beschlag Werk; https://beschlag.invalid/oval; auf Anfrage; ; ; ; ; ; ; ; ; ; unsicher, im Video nur von der Seite zu sehen\n'+
  '4; Kalkstein geschliffen; Hersteller B; ; 130 netto; m²; ; 2026; Preisliste 2026; ; ; ; ; ; \n';
const PAKET={name:'Produkte.zip',mimeType:'application/zip',buffer:zip([
  ['Paket/Produkte.csv',TABELLE],['Paket/01_Datenblatt.pdf',pdf(['Lamella Plan Datenblatt','Technische Daten'])],['Paket/01_Foto1.png',png(3000,1500,[200,120,60])],['Paket/01_Foto2.png',png(900,600,[60,120,200])],
  ['Paket/02_Datenblatt.pdf','<!DOCTYPE html><html><head><title>Bitte Cookies erlauben</title></head></html>'],['Paket/02_Foto1.png',png(800,800,[240,230,200])],
  ['Paket/03_Datenblatt.pdf',pdf(['Knauf Rund Datenblatt'])],['Paket/03_Foto1.png',png(700,700,[90,90,90])],
  ['Paket/04_Datenblatt.pdf',pdf(Array.from({length:20},(_,i)=>i===14?'Kalkstein geschliffen Verlegung und Pflege':'Katalog Seite '+(i+1)))],['Paket/Liesmich.txt','Danke.'],['Paket/Titelbild.png',png(300,300,[1,2,3])]])};

const produkt=(name,hersteller,mehr={})=>({name,hersteller,serie:'',kategorie:'',familie:'',beschreibung:'',farbe:'',merkmale:[],fehlend:[],preise:[],bild_seiten:[],...mehr});
const gelesen=(...produkte)=>({erkannt:true,text:'',dokument_art:'datenblatt',seiten:2,ist_produktfoto:false,produkte});
const LESEN={
  '01_Datenblatt.pdf':gelesen(produkt('Lamella Plan 180','Wärmewerk GmbH',{serie:'Lamella',kategorie:'heizkoerper',familie:'Heizkörper',beschreibung:'Flacher Heizkörper aus Stahl.',
    merkmale:[{feld:'Wärmeleistung 75/65/20 °C',wert:'587 W (1800 × 500 mm)',seite:2},{feld:'Heizkörperexponent',wert:'1,27',seite:2},{feld:'Gewicht',wert:'24 kg',seite:2}],fehlend:['Preis','Nabenabstand']})),
  '03_Datenblatt.pdf':gelesen(produkt('Knauf Rund','Andere Beschläge',{kategorie:'beschlaege',merkmale:[{feld:'Durchmesser',wert:'50 mm',seite:1}]})),
  '04_Datenblatt.pdf':gelesen(produkt('Kalkstein, geschliffen','Hersteller B',{kategorie:'bodenbelag',merkmale:[{feld:'Emissionen',wert:'A+',seite:15}]}))};

async function oeffne(ziel,viewport={width:1280,height:900}){
  const ctx=await browser.newContext({viewport,deviceScaleFactor:1}),page=await ctx.newPage(),fehler=[];
  page.on('pageerror',e=>fehler.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/cdn\.jsdelivr\.net\/npm\/pdfjs-dist@[^/]+\/legacy\/build\/(pdf(\.worker)?\.min\.mjs)/,r=>r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},
    body:fs.readFileSync(path.join(pdfjsOrdner,/build\/(.*)$/.exec(r.request().url())[1]))}));
  await page.route(/supabase\.co/,r=>r.abort());
  await page.goto(adresse(ziel));await page.locator('h1').waitFor();
  return {ctx,page,fehler};
}
// Die KI ist ersetzt: Sie liest nach Dateinamen und findet beim Ordnen den vorhandenen Eintrag.
const leser=(page,plan)=>page.evaluate(p=>{
  window.__fake.leser=async(name,body)=>{
    const antwort=result=>({data:{version:'office-produkt-ai-v2',authority:'none',model:'test',result},error:null});
    if(body.action==='ordnen')return p.ordnenFehler?{data:{error:'ai_timeout_or_network'},error:null}:antwort({text:'',gruppen:body.produkte.map(x=>({quellen:[x.ref],dateien:[],
      vorhanden_id:/^Kalkstein/.test(x.name)?body.vorhandene.find(v=>/^Kalkstein/.test(v.name))?.id||null:null,name:x.name,hersteller:x.hersteller,serie:'',kategorie:/leuchte/i.test(x.name)?'licht':x.kategorie,familie:'',beschreibung:'',grund:'Dasselbe Produkt.'}))});
    const r=p.lesen[body.attachments?.[0]?.name||body.dateiname];return r?antwort(r):{data:{error:'ai_incomplete'},error:null};
  };
},{lesen:LESEN,...plan});
const db=page=>page.evaluate(()=>window.__fake.db);
const zeile=(page,nr)=>page.locator('[data-dateiliste] li',{hasText:nr+' ·'});
const karte=(page,i)=>page.locator('[data-karte="k'+i+'"]');
const ohneQuerscrollen=page=>page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1);

test('Paket: ZIP wählen, lesen, durchsehen, übernehmen; bricht die Verbindung ab, entsteht beim zweiten Mal nichts doppelt',async t=>{
  if(!pdfjsOrdner){t.skip('pdfjs-dist nicht installiert');return}
  const {ctx,page,fehler}=await oeffne('produktbibliothek.html?neu=unterlagen');
  try{
    await leser(page,{});
    await page.setInputFiles('#pbImportDateien',PAKET);
    // Bevor etwas kostet, sieht man, was da ist und was fehlt.
    await page.locator('[data-meldung]',{hasText:'4 Produkte im Paket: 3 PDFs, 4 Fotos, 3 Preise, 3 Hersteller.'}).waitFor();
    assert.equal(await page.locator('[data-import-start]').textContent(),'4 Produkte lesen');
    assert.match(await zeile(page,'01').textContent(),/Lamella Plan\s*Wärmewerk.*Datenblatt.*2 Fotos.*Preis/s);
    assert.match(await zeile(page,'02').textContent(),/02_Datenblatt\.pdf: Das ist kein PDF, sondern eine Webseite.*ohne Datenblatt/s);
    assert.equal(await zeile(page,'02').locator('a').getAttribute('href'),'https://hersteller-b.invalid/mond','von dort holt man es selbst');
    assert.match(await zeile(page,'03').textContent(),/ohne Preis.*Produkt unsicher/s);
    assert.match(await page.locator('[data-dateiliste] li',{hasText:'Titelbild.png'}).textContent(),/gehört zu keiner Zeile/);
    assert.equal(await page.locator('[data-dateiliste]',{hasText:'Liesmich'}).count(),0,'ein Begleittext stört nicht');
    await foto(page,'1-paket-gewaehlt');
    // Die beiliegende Datei, die zu nichts gehört, kann weg.
    await page.locator('[data-dateiliste] li',{hasText:'Titelbild.png'}).locator('button').click();
    assert.equal(await page.locator('[data-dateiliste] li').count(),4);
    await page.click('[data-import-start]');
    await page.locator('h1',{hasText:'4 Produkte im Paket'}).waitFor({timeout:30000});
    // Gelesen werden nur die drei echten PDFs, jedes mit dem Produkt, das gemeint ist; aus dem Katalog nur die Seiten, die es nennen.
    const anfragen=await page.evaluate(()=>window.__fake.anfragen.map(a=>({action:a.body.action,datei:a.body.attachments?.[0]?.name||a.body.dateiname||'',gesucht:a.body.gesucht||null,seiten:a.body.seiten_text?.map(s=>s.seite)||null,refs:a.body.produkte?.map(p=>p.ref)||null})));
    const von=n=>anfragen.find(a=>a.datei===n);
    assert.equal(anfragen.filter(a=>a.action==='lesen_v2').length,3);
    assert.deepEqual(von('01_Datenblatt.pdf').gesucht,{name:'Lamella Plan',hersteller:'Wärmewerk',groesse:'1800 × 500 mm'});assert.equal(von('01_Datenblatt.pdf').seiten,null);
    assert.deepEqual(von('04_Datenblatt.pdf').seiten,[1,2,14,15,16]);
    assert.deepEqual(anfragen.filter(a=>a.action==='ordnen').map(a=>a.refs),[['D1P1','D2P1','D3P1','D4P1']]);
    // Hersteller: eine neue Firma mit Kontakt; bei der vorhandenen bleibt, was im Katalog steht.
    // Sie stehen zugeklappt unter den Produkten: Zu entscheiden ist dort nichts.
    const firmen=page.locator('.pb-firmen',{has:page.locator('h2',{hasText:'3 Hersteller'})});
    assert.match(await firmen.locator('summary').innerText(),/3 Hersteller\s*2 neu im Katalog/);assert.equal(await firmen.evaluate(d=>d.open),false);
    assert.match(await firmen.textContent(),/Wärmewerk\s*neu im Katalog\s*Wärmewerk Vertrieb Süd · Musterweg 3, 80000 München · \+49 89 000000 · info@waermewerk\.invalid · waermewerk\.invalid/);
    assert.match(await firmen.textContent(),/Hersteller B\s*steht im Katalog.*Im Katalog bleibt: Telefon \+49 000 1234-0 \(im Paket: \+49 000 9999-9\)/s);
    // Karte 1: aus Tabelle und Datenblatt, geprüft, Preis netto gerechnet, zwei Fotos.
    const k1=karte(page,0),k2=karte(page,1),k3=karte(page,2),k4=karte(page,3);
    const chips=k=>k.locator('[data-paket-kopf] .chip').allTextContents(),offen=k=>k.locator('details').first().evaluate(d=>d.open);
    // Auf einen Blick: Name, Firma, Kategorie, Preis netto. Zugeklappt bleibt, was nichts braucht; offen steht, wo jemand entscheiden muss.
    assert.match(await k1.locator('[data-paket-kopf]').innerText(),/1 · Lamella Plan\s*Wärmewerk · Heizkörper · 1\.000\s€\/St netto/);
    assert.deepEqual(await chips(k1),[]);assert.deepEqual([await offen(k1),await offen(k2),await offen(k3),await offen(k4)],[false,false,true,false]);
    assert.match(await page.locator('.pb-intro').textContent(),/2 Karten brauchen einen Blick, sie sind markiert\. .*Neue Produkte kommen als «Entwurf»/);
    await k1.locator('summary',{hasText:'Ansehen und ändern'}).click();
    assert.equal(await k1.locator('[data-k="name"]').inputValue(),'Lamella Plan');assert.equal(await k1.locator('[data-k="kategorie"]').inputValue(),'heizkoerper');
    assert.match(await k1.textContent(),/1\.190 €.*= 1\.000 € netto.*01\.10\.2026 · waermewerk\.invalid · 1800 × 500 mm/s);
    assert.equal(await k1.locator('.pb-thumb img').count(),2);
    // Wer einen Namen ändert, sieht es oben; das Feld bleibt, wo es ist. Verglichen heißt geprüft.
    await k1.locator('[data-k="name"]').fill('Lamella Plan 180');assert.match(await k1.locator('[data-paket-kopf]').innerText(),/1 · Lamella Plan 180/);
    await k1.locator('[data-k="name"]').fill('Lamella Plan');
    await k1.locator('summary',{hasText:'Technische Daten · 3'}).click();await k1.locator('[data-geprueft]').check();
    // Karte 2: kein Datenblatt, der Preis ohne «netto» hat keinen Haken, bis jemand entscheidet.
    assert.deepEqual(await chips(k2),['ohne Datenblatt']);assert.match(await k2.locator('.pb-paket-frage').innerText(),/^450 €\s*\(hersteller-b\.invalid\)\s*sind\s*netto\s*brutto$/);
    assert.equal(await k2.locator('[data-k="kategorie"]').inputValue(),'licht','die Kategorie kommt aus dem Vergleich');
    assert.equal(await k2.locator('[data-preis="0"]').isChecked(),false);
    // Ein Tippen genügt, die Karte bleibt zu.
    await k2.locator('[data-mwst=netto]').click();assert.equal(await k2.locator('.pb-paket-frage').count(),0);assert.equal(await offen(k2),false);assert.equal(await k2.locator('[data-preis-mwst="0"]').inputValue(),'netto');
    assert.equal(await k2.locator('[data-preis="0"]').isChecked(),true);
    assert.deepEqual(await chips(k2),['ohne Datenblatt']);assert.match(await k2.locator('[data-paket-kopf]').innerText(),/450\s€\/St netto/);
    // Karte 3: Das PDF beschreibt ein anderes Produkt. Davon kommt nichts mit; die Kategorie fehlt noch.
    assert.deepEqual(await chips(k3),['Produkt unsicher','Das PDF beschreibt «Knauf Rund, Andere Beschläge»','ohne Preis','Kategorie wählen']);
    assert.match(await k3.textContent(),/Technische Daten · 0/);assert.equal(await k3.locator('[data-dok-mit]').isChecked(),false,'das falsche PDF kommt nicht mit');assert.match(await k3.textContent(),/Hinweis im Paket: unsicher, im Video nur von der Seite zu sehen/);
    // Karte 4: Den Stein gibt es schon; er wird ergänzt.
    assert.equal(await k4.locator('[data-k="ziel"]').inputValue(),await page.evaluate(()=>window.__fake.S1));
    assert.match(await k4.locator('[data-paket-kopf]').innerText(),/4 · Kalkstein, geschliffen\s*Hersteller B · Bodenbelag · 130\s€\/m² netto · ergänzt den vorhandenen Eintrag/);
    await foto(page,'2-paket-karten');
    await page.setViewportSize({width:390,height:844});assert.ok(await ohneQuerscrollen(page),'die Karten scrollen quer');await foto(page,'3-paket-iphone');
    await page.setViewportSize({width:1280,height:900});
    // Das unsichere Produkt kommt nicht mit. Beim zweiten Dokument von Karte 1 reißt die Verbindung ab.
    await k3.locator('[data-k="an"]').uncheck();
    assert.equal(await page.locator('[data-import-speichern]').textContent(),'3 Karten übernehmen');
    await page.evaluate(()=>{let n=0;window.__fake.fehler=(tabelle,op)=>tabelle==='office_produkt_dokumente'&&op==='insert'&&++n===2});
    await page.click('[data-import-speichern]');
    await page.locator('[data-meldung]',{hasText:'2 Karten übernommen. 1 Hersteller neu im Katalog. 1 nicht: siehe die markierten Karten.'}).waitFor({timeout:20000});
    assert.match(await k1.textContent(),/nicht gespeichert: Testfehler/);
    await page.click('[data-import-speichern]');
    await page.locator('[data-meldung]',{hasText:'1 Karte übernommen.'}).waitFor({timeout:20000});
    const d=await db(page),neu=d.office_produkte.filter(p=>p.name==='Lamella Plan'),leuchte=d.office_produkte.find(p=>p.name==='Kugelleuchte Mond');
    assert.equal(neu.length,1,'nicht doppelt angelegt');
    const firma=d.office_hersteller.find(h=>h.firma==='Wärmewerk');
    assert.deepEqual([neu[0].status,neu[0].kategorie,neu[0].serie,neu[0].quelle_url,neu[0].hersteller_id],['geprueft','heizkoerper','Lamella','https://waermewerk.invalid/lamella-plan',firma.id]);
    assert.deepEqual([firma.kategorien,firma.telefon,firma.ansprechpartner,firma.website,firma.typ],[['heizkoerper'],'+49 89 000000','Wärmewerk Vertrieb Süd','https://waermewerk.invalid','hersteller']);
    assert.deepEqual(neu[0].fehlend,['Nabenabstand']);
    const doks=d.office_produkt_dokumente.filter(x=>x.produkt_id===neu[0].id);
    assert.deepEqual(doks.map(x=>[x.art,x.name,x.mime_type]),[['datenblatt','01_Datenblatt.pdf','application/pdf'],['bild','01_Foto2.png','image/png'],['bild','01_Foto1.jpg','image/jpeg']],'das gewählte Foto zuletzt: Es steht vorn');
    assert.equal(neu[0].merkmale[0].dokument_id,doks[0].id);
    const preis=d.office_produkt_preise.filter(x=>x.produkt_id===neu[0].id);
    assert.deepEqual(preis.map(x=>[x.art,x.betrag,x.einheit,x.stand,x.quelle,x.kommentar]),[['listenpreis_material',1000,'St','2026-10-01','https://waermewerk.invalid/preise.pdf','1800 × 500 mm; aus 1.190 € mit 19 % MwSt. gerechnet']]);
    assert.deepEqual([leuchte.status,leuchte.hersteller_id===await page.evaluate(()=>window.__fake.H1)],['entwurf',true]);
    assert.equal(d.office_hersteller.find(h=>h.firma==='Hersteller B').telefon,'+49 000 1234-0','der Katalog behält seine Nummer');
    assert.ok(d.office_hersteller.find(h=>h.firma==='Hersteller B').kategorien.join()==='bodenbelag');
    const stein=d.office_produkte.filter(p=>/^Kalkstein/.test(p.name));assert.equal(stein.length,1);
    assert.deepEqual(stein[0].merkmale.map(m=>m.feld),['Rutschhemmung','Stärke','Emissionen']);assert.deepEqual(stein[0].fehlend,[]);
    assert.ok(!d.office_produkte.some(p=>p.name==='Griff Oval'));
    // Das große Foto ist kleiner geworden, und der durchsichtige Rand ist weiß.
    const rand=await page.evaluate(async p=>{const x=window.__fake.db.__dateien[p],b=await (await fetch('data:'+x.type+';base64,'+x.b64)).blob(),i=await createImageBitmap(b),c=document.createElement('canvas');c.width=i.width;c.height=i.height;
      const g=c.getContext('2d');g.drawImage(i,0,0);return [i.width,i.height,...g.getImageData(5,5,1,1).data]},doks[2].storage_path);
    assert.deepEqual(rand,[2400,1200,255,255,255,255]);
    // Das Produktblatt: Fotos zum Antippen, Link, Preis mit Quelle und die Leistung mit einer Wärmepumpe.
    await page.route(/fixtures\/signiert\//,r=>r.fulfill({contentType:'image/png',body:png(40,40,[9,9,9])}));
    await page.goto(adresse('produktbibliothek.html?id='+neu[0].id));
    await page.locator('h2',{hasText:'Leistung je Vorlauftemperatur'}).waitFor();
    assert.equal(await page.locator('header a',{hasText:'Seite des Herstellers'}).getAttribute('href'),'https://waermewerk.invalid/lamella-plan');
    await page.locator('[data-fotos] .pb-thumb').nth(1).click();
    assert.deepEqual(await page.locator('[data-fotos] .pb-thumb').evaluateAll(l=>l.map(b=>b.getAttribute('aria-pressed'))),['false','true']);
    const tabelle=page.locator('section',{has:page.locator('h2',{hasText:'Leistung je Vorlauftemperatur'})});
    assert.deepEqual(await tabelle.locator('tbody tr').allInnerTexts().then(l=>l.map(x=>x.replace(/\s+/g,' ').trim())),['75 / 65 °C 587 W 528 W','55 / 45 °C 304 W 253 W','45 / 35 °C 179 W 133 W']);
    assert.match(await page.locator('.pb-tabelle',{hasText:'Quelle'}).first().innerHTML(),/<a href="https:\/\/waermewerk\.invalid\/preise\.pdf" target="_blank" rel="noopener noreferrer">waermewerk\.invalid<\/a>/);
    await foto(page,'4-produktblatt');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Nur die Marke war bekannt, verkauft wird über Händler: Am Telefon entscheidet ein Tippen, und der Laden wird nie zur Firma',async t=>{
  if(!pdfjsOrdner){t.skip('pdfjs-dist nicht installiert');return}
  const {ctx,page,fehler}=await oeffne('produktbibliothek.html?neu=unterlagen',{width:390,height:844});
  try{
    const heiz=(name,firma,mehr)=>gelesen(produkt(name,firma,{kategorie:'heizkoerper',merkmale:[{feld:'Gewicht',wert:'9 kg',seite:1}],...mehr}));
    await leser(page,{lesen:{'01_Datenblatt.pdf':heiz('Stufe, einfaches Modul','Rohrwerk'),'02_Datenblatt.pdf':heiz('Serie T [T1M]','Lamellenhaus'),'03_Datenblatt.pdf':{...heiz('Relief towel warmer','Steinwerk'),dokument_art:'preisliste'}}});
    const marke='unsicher: Reel nennt nur die Marke, kein Modell; das Flaggschiff gewählt.';
    await page.setInputFiles('#pbImportDateien',{name:'radiatoren.zip',mimeType:'application/zip',buffer:zip([['Produkte.csv',KOPF.replace(/; /g,';')+
      '01;Stufe (elektrisch);Rohrwerk Radiatori;https://www.rohrwerkradiatori.invalid/en/stufe/;1.428,00 € brutto (inkl. MwSt., zzgl. Versand);Stück;H 120 cm;2026-12-30;https://www.badladen.invalid/stufe;BADLADEN e.K.;Hafenstraße 3, 20000 Hamburg, Deutschland;+49 (0)40-70 980 400;kontakt@badladen.invalid;https://www.badladen.invalid;'+marke+'\n'+
      '02;Serie T;Lamellenhaus IT;https://www.lamellenhaus.invalid/de/serie-t/;690 €;Stück;kleinste Ausführung;2026-12-30;https://www.lamellenhaus.invalid/de/serie-t/;Heizstudio Nord (Muster GbR);Am Markt 5, 10000 Berlin;+49 (0)30 51 30 11 11;info@heizstudio.invalid;https://heizstudio.invalid;'+marke+'\n'+
      '03;Relief & Relief Falte;Steinwerk;https://shop.steinwerk.invalid/relief;4760 brutto (Tax included);EUR/Stück;220 x 50 cm;2026-12-30;https://shop.steinwerk.invalid/relief;Frau Erika Muster;;;verkauf@steinwerk.invalid;https://www.steinwerk.invalid/de/kontakt/;'+marke+'\n'],
      ['03_Foto0_Masse.png',strichPng(600,400)],...[1,2,3].flatMap(n=>[['0'+n+'_Datenblatt.pdf',pdf(['Blatt '+n])],['0'+n+'_Foto1.png',png(400,300,[60*n,90,90])]]),['01_Post.png',png(360,640,[20,140,60])],['02_Post.png',png(360,640,[140,20,60])]])});
    await page.locator('[data-meldung]',{hasText:'3 Produkte im Paket: 3 PDFs, 4 Fotos, 2 Bilder aus dem Beitrag, 3 Preise, 3 Hersteller.'}).waitFor();
    await page.click('[data-import-start]');await page.locator('h1',{hasText:'3 Produkte im Paket'}).waitFor({timeout:30000});
    // Was für alle gilt, steht einmal oben, nicht auf jeder Karte.
    assert.match(await page.locator('.pb-intro').textContent(),/Eine Karte braucht einen Blick.*Bei allen war nur die Marke bekannt, das Modell ist angenommen: Steht unter «Im Beitrag» ein anderes Produkt als beim Hersteller, gehört der Haken weg\./);
    // Was im Beitrag zu sehen war, steht neben dem Foto des Herstellers; am Telefon nebeneinander, ganz und ohne Aufklappen.
    const vergleich=i=>karte(page,i).locator('.pb-paket-vergleich figure');
    assert.deepEqual([await vergleich(0).locator('figcaption').allInnerTexts(),await vergleich(2).count()],[['Im Beitrag','Vom Hersteller'],0]);
    const [links,rechts]=await vergleich(0).locator('img').evaluateAll(l=>Promise.all(l.map(async i=>{if(!i.complete)await new Promise(ok=>{i.onload=i.onerror=ok});const r=i.getBoundingClientRect();return {oben:Math.round(r.top),breit:r.width,da:i.naturalWidth,passt:getComputedStyle(i).objectFit}})));
    assert.deepEqual([links.oben===rechts.oben,links.breit>100,links.da,rechts.da,links.passt],[true,true,360,400,'contain']);
    assert.deepEqual(await karte(page,2).locator('.pb-thumb').evaluateAll(l=>l.map(b=>[b.title,b.getAttribute('aria-pressed')])),[['03_Foto0_Masse.png','false'],['03_Foto1.png','true'],['','false']]);
    const kopf=i=>karte(page,i).locator('[data-paket-kopf]').innerText().then(t=>t.replace(/\s+/g,' ').trim());
    assert.deepEqual([await kopf(0),await kopf(1),await kopf(2)],['1 · Stufe Rohrwerk Radiatori · Heizkörper · 1.200 €/St netto Händlerpreis','2 · Serie T Lamellenhaus IT · Heizkörper','3 · Relief & Relief Falte Steinwerk · Heizkörper · 4.000 €/St netto']);
    assert.ok(await ohneQuerscrollen(page));const mass=await karte(page,1).locator('[data-mwst]').evaluateAll(l=>l.map(b=>{const r=b.getBoundingClientRect();return [Math.round(r.top),r.height>=44]}));
    assert.deepEqual([mass[0][0]===mass[1][0],mass[0][1],mass[1][1]],[true,true,true],'beide Antworten nebeneinander, groß genug für den Finger');await foto(page,'5-nur-die-marke');
    // Ein Tippen daneben kostet nichts: Alle drei Wege hinaus fragen, und «Hier bleiben» lässt alles stehen.
    const fenster=page.locator('dialog[open]');
    for(const weg of ['[data-verwerfen]','[data-neu]','.pb-back']){await page.locator(weg).first().click();await fenster.waitFor();
      assert.match(await fenster.innerText(),/3 Karten verwerfen\?[\s\S]*Ihre Dateien bleiben/,weg);await fenster.getByRole('button',{name:'Hier bleiben'}).click();await fenster.waitFor({state:'hidden'})}
    assert.equal(await page.locator('[data-karte]').count(),3);
    await karte(page,1).locator('[data-mwst=brutto]').click();assert.equal(await kopf(1),'2 · Serie T Lamellenhaus IT · Heizkörper · 579,83 €/St netto');assert.doesNotMatch(await page.locator('.pb-import-liste').innerText(),/ sind\s/);
    await page.click('[data-import-speichern]');await page.locator('[data-meldung]',{hasText:'3 Karten übernommen. 3 Hersteller neu im Katalog.'}).waitFor({timeout:20000});
    const d=await db(page),bilder=d.office_produkt_dokumente.filter(x=>x.art==='bild');
    assert.deepEqual(bilder.map(x=>x.name).sort(),['01_Foto1.png','02_Foto1.png','03_Foto0_Masse.png','03_Foto1.png'],'das Bild aus dem Beitrag wird nie gespeichert');
    // Das Maßbild liegt im Paket vor dem Foto. Auf die Karte kommt das Foto; das Maßbild bleibt dahinter.
    const dritte=bilder.filter(x=>x.name.startsWith('03_'));assert.equal(await page.evaluate(l=>window.TBA_PRODUKTFOTO.reihe(l)[0].name,dritte),'03_Foto1.png');assert.equal(await page.locator('.pb-paket-vergleich').count(),0);
    const firma=n=>{const h=d.office_hersteller.find(x=>x.firma===n);return [h.website,h.telefon??null,h.email??null,h.adresse??null,h.ansprechpartner??null]};
    assert.deepEqual(firma('Rohrwerk Radiatori'),['https://www.rohrwerkradiatori.invalid',null,null,null,'Vertrieb in Deutschland: BADLADEN e.K., Hafenstraße 3, 20000 Hamburg, Tel. +49 (0)40-70 980 400, kontakt@badladen.invalid, badladen.invalid']);
    assert.deepEqual(firma('Steinwerk'),['https://www.steinwerk.invalid',null,'verkauf@steinwerk.invalid',null,'Frau Erika Muster']);
    const stufe=d.office_produkte.find(p=>p.name==='Stufe'),preis=d.office_produkt_preise.find(x=>x.produkt_id===stufe.id);assert.equal(stufe.status,'entwurf');
    assert.deepEqual([preis.betrag,preis.kommentar],[1200,'Händlerpreis; H 120 cm; aus 1.428 € mit 19 % MwSt. gerechnet']);
    // Der Vertrieb steht beim Produkt zum Antippen; die Null in der Klammer wählt niemand mit.
    // Alles gespeichert: Jetzt fragt kein Weg mehr.
    await page.locator('.pb-back').click();await page.locator('h1',{hasText:'Produktbibliothek'}).waitFor();assert.equal(await fenster.count(),0);
    await page.goto(adresse('produktbibliothek.html?id='+stufe.id));const box=page.locator('section',{has:page.locator('h2',{hasText:'Hersteller'})}).first();await box.waitFor();
    assert.deepEqual(await box.locator('dd a').evaluateAll(l=>l.map(a=>a.getAttribute('href'))),['https://www.rohrwerkradiatori.invalid','tel:+494070980400','mailto:kontakt@badladen.invalid']);
    // Die Angaben eines Produkts stehen nur in einer Preisliste: Die Seite führt dorthin, und verglichen wird mit ihr.
    const relief=d.office_produkte.find(p=>p.name==='Relief & Relief Falte'),liste=d.office_produkt_dokumente.find(x=>x.produkt_id===relief.id&&x.art==='preisliste');
    await page.goto(adresse('produktbibliothek.html?id='+relief.id));await page.locator('[data-geprueft]').waitFor();
    assert.deepEqual([await page.locator('[data-seite]').first().getAttribute('data-dok'),await page.locator('[data-geprueft]').textContent()],[liste.id,'Mit der Unterlage verglichen: geprüft']);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Paket ohne ZIP: Tabelle und Dateien einzeln; was fehlt, kommt nach; ohne KI bleibt der Weg offen',async t=>{
  if(!pdfjsOrdner){t.skip('pdfjs-dist nicht installiert');return}
  const {ctx,page,fehler}=await oeffne('produktbibliothek.html?neu=unterlagen',{width:390,height:844});
  try{
    await leser(page,{ordnenFehler:true});
    const csv={name:'Produkte.csv',mimeType:'text/csv',buffer:Buffer.from(KOPF+'1; Lamella Plan; Wärmewerk; ; CHF 900; ; ; ; ; ; ; ; ; ; \n2; Kalkstein, geschliffen; Hersteller B; ; ; ; ; ; ; ; ; ; ; ; \n3; Modell nicht gefunden; Ceramica Nord; ; ; ; ; ; ; ; ; ; ; ; siehe Bild aus dem Beitrag\n','utf8')};
    await page.setInputFiles('#pbImportDateien',[csv,{name:'1_Foto1.png',mimeType:'image/png',buffer:png(400,300,[5,5,5])},{name:'03_Post.png',mimeType:'image/png',buffer:png(300,500,[90,140,120])}]);
    await page.locator('[data-meldung]',{hasText:'3 Produkte im Paket: 0 PDFs, 1 Foto, 1 Bild aus dem Beitrag, 0 Preise, 3 Hersteller.'}).waitFor();
    assert.match(await zeile(page,'01').textContent(),/ohne Datenblatt.*Preis nur in CHF/s);
    // Das Datenblatt von Hand geladen und dazugelegt: Es findet sein Produkt.
    await page.setInputFiles('#pbImportDateien',{name:'01_Datenblatt.pdf',mimeType:'application/pdf',buffer:pdf(['Lamella Plan'])});
    await page.locator('[data-meldung]',{hasText:'3 Produkte im Paket: 1 PDF, 1 Foto'}).waitFor();
    assert.match(await zeile(page,'03').textContent(),/Ceramica Nord\s*Modell nicht gefunden$/);
    assert.ok(await ohneQuerscrollen(page));
    await page.click('[data-import-start]');
    await page.locator('h1',{hasText:'3 Produkte im Paket'}).waitFor({timeout:30000});
    // Zu sehen war es, gefunden nur die Marke: Die Karte zeigt das Bild aus dem Beitrag, ist nicht angehakt und fragt nach nichts.
    const gesucht=karte(page,2);
    assert.deepEqual([(await gesucht.locator('[data-paket-kopf]').innerText()).replace(/\s+/g,' ').trim(),await gesucht.locator('[data-k="an"]').isChecked(),await gesucht.locator('details').first().getAttribute('open'),await gesucht.locator('.pb-paket-vergleich figcaption').allInnerTexts()],
      ['3 · Ceramica Nord Modell nicht gefunden',false,null,['Im Beitrag']]);
    await foto(page,'7-modell-nicht-gefunden');
    // Wer es erkennt, hakt sie an und steht schon im Feld für den Namen.
    await gesucht.locator('[data-k="an"]').check();assert.equal(await page.evaluate(()=>document.activeElement.dataset.k),'name');
    await page.keyboard.type('Lilie');assert.match((await gesucht.locator('[data-paket-kopf]').innerText()).replace(/\s+/g,' '),/^3 · Lilie Ceramica Nord .*Kategorie wählen/);
    await gesucht.locator('[data-k="an"]').uncheck();
    // Der Vergleich ist ausgefallen: Der gleiche Name desselben Herstellers wird trotzdem erkannt, und die Seite sagt, was zu tun ist.
    assert.match(await page.locator('.pb-banner.warn').last().textContent(),/Der Vergleich mit der Bibliothek hat nicht geklappt/);
    assert.equal(await karte(page,1).locator('[data-k="ziel"]').inputValue(),await page.evaluate(()=>window.__fake.S1));
    assert.match(await karte(page,0).textContent(),/Das Paket nennt den Preis nur in CHF/);
    // Ein Foto abwählen: Es kommt nicht mit.
    await karte(page,0).locator('summary',{hasText:'Ansehen und ändern'}).click();
    await karte(page,0).locator('[data-foto-mit]').uncheck();
    await karte(page,1).locator('[data-k="an"]').uncheck();
    await page.click('[data-import-speichern]');
    await page.locator('[data-meldung]',{hasText:'1 Karte übernommen.'}).waitFor({timeout:20000});
    const d=await db(page),p=d.office_produkte.find(x=>x.name==='Lamella Plan');
    assert.equal(p.status,'entwurf','ohne Haken bei «verglichen» bleibt es ein Entwurf');
    assert.deepEqual(d.office_produkt_dokumente.filter(x=>x.produkt_id===p.id).map(x=>x.art),['datenblatt']);
    assert.equal(d.office_produkt_preise.some(x=>x.produkt_id===p.id),false);
    // Später mit dem Datenblatt verglichen: ein Knopf auf dem Produktblatt.
    await page.goto(adresse('produktbibliothek.html?id='+p.id));
    await page.locator('[data-geprueft]').click();
    await page.locator('.pb-intro',{hasText:'geprüft am'}).waitFor();
    assert.equal(await page.locator('[data-geprueft]').count(),0);assert.equal((await db(page)).office_produkte.find(x=>x.id===p.id).status,'geprueft');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Zweimal dasselbe Paket: Beim zweiten Mal findet jede Zeile ihren Eintrag, und nichts entsteht doppelt',async t=>{
  if(!pdfjsOrdner){t.skip('pdfjs-dist nicht installiert');return}
  const {ctx,page,fehler}=await oeffne('produktbibliothek.html');
  try{
    const klein={name:'Produkte.zip',mimeType:'application/zip',buffer:zip([['Produkte.csv',KOPF+'1; Lamella Plan; Wärmewerk; https://waermewerk.invalid/l; 1.000 netto; St; ; 2026-10; ; Vertrieb Süd; ; ; ; ; \n'],
      ['01_Datenblatt.pdf',pdf(['Lamella Plan'])],['01_Foto1.png',png(500,400,[7,8,9])],['01_Foto2.png',png(500,400,[7,8,9])]])};
    const zahlen=async()=>{const d=await db(page);return [d.office_produkte.length,d.office_produkt_dokumente.length,d.office_produkt_preise.length,d.office_hersteller.length]};
    const vorher=await zahlen(),lauf=async(text,speichern=true)=>{
      await page.goto(adresse('produktbibliothek.html?neu=unterlagen'));
      await page.evaluate(p=>{const f=window.__fake;let voll=true;f.leser=async(name,body)=>{
        const antwort=result=>({data:{version:'office-produkt-ai-v2',authority:'none',model:'test',result},error:null});
        if(body.action==='ordnen')return antwort({text:'',gruppen:[{quellen:['D1P1'],dateien:[],vorhanden_id:body.vorhandene[0]?.id||null,name:'',hersteller:'',serie:'',kategorie:'heizkoerper',familie:'',beschreibung:'',grund:''}]});
        if(voll){voll=false;return {data:{error:'ai_provider_unavailable'},error:null}}
        return antwort(p)}},LESEN['01_Datenblatt.pdf']);
      await page.setInputFiles('#pbImportDateien',klein);
      await page.locator('[data-meldung]',{hasText:'1 Produkt im Paket: 1 PDF, 1 Foto'}).waitFor();
      await page.click('[data-import-start]');await page.locator('h1',{hasText:'1 Produkt im Paket'}).waitFor({timeout:30000});
      assert.equal(await page.evaluate(()=>window.__fake.anfragen.filter(a=>a.body.action==='lesen_v2').length),2,'ein zweiter Versuch, wenn der Dienst voll war');
      assert.match(await karte(page,0).textContent(),text);
      if(speichern){await page.click('[data-import-speichern]');await page.locator('[data-meldung]',{hasText:'1 Karte übernommen.'}).waitFor({timeout:20000})}
    };
    await lauf(/Technische Daten · 3/);
    const einmal=await zahlen();assert.deepEqual(einmal.map((n,i)=>n-vorher[i]),[1,2,1,1],'ein Produkt, Datenblatt und ein Foto, ein Preis, eine Firma');
    await lauf(/ergänzt den vorhandenen Eintrag.*Der Eintrag hat schon ein Foto/s);
    assert.deepEqual(await zahlen(),einmal);
    // Doch nicht: Verworfen wird erst nach der Frage, und dann ohne Spur.
    await lauf(/ergänzt den vorhandenen Eintrag/,false);await page.click('[data-verwerfen]');
    const fenster=page.locator('dialog[open]');await fenster.waitFor();assert.match(await fenster.innerText(),/Eine Karte verwerfen\?/);
    await fenster.getByRole('button',{name:'Verwerfen'}).click();await page.locator('h1',{hasText:'Produktbibliothek'}).waitFor();assert.deepEqual(await zahlen(),einmal);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

// Derselbe Post noch einmal (30.12.2026): Was jemand schon weggelegt hat, kommt nicht als neuer Eintrag wieder.
test('Was im Archiv liegt, bleibt dort: ohne Haken geschieht nichts, mit Haken kommt derselbe Eintrag zurück',async()=>{
  const {ctx,page,fehler}=await oeffne('produktbibliothek.html');
  try{
    await page.evaluate(()=>{const F=window.__fake,zeit=new Date().toISOString();F.db.office_produkte.push({id:'f1111111-1111-4111-8111-111111111111',typ:'produkt',kategorie:'beschlaege',name:'Griff Oval',hersteller:'Beschlag Werk',hersteller_id:null,serie:null,familie:'Türdrücker',
      beschreibung:'Griff aus Messing.',merkmale:[{feld:'Länge',wert:'140 mm',seite:null,dokument_id:null}],fehlend:[],farbe:null,quelle_url:null,bestand:false,status:'entwurf',archiviert:true,created_by:F.UID,created_at:zeit,updated_at:zeit});F.sichern()});
    const paket={name:'Produkte.zip',mimeType:'application/zip',buffer:zip([['Produkte.csv',KOPF+'1; Griff  OVAL; Beschlag Werk GmbH; ; 48 netto; St; ; 2026-10; Preisliste; ; ; ; ; ; \n2; Griff Rund; Beschlag Werk GmbH; ; 52 netto; St; ; 2026-10; Preisliste; ; ; ; ; ; \n']])};
    const oeffnePaket=async()=>{await page.goto(adresse('produktbibliothek.html?neu=unterlagen'));await leser(page,{});await page.setInputFiles('#pbImportDateien',paket);
      await page.locator('[data-meldung]',{hasText:'2 Produkte im Paket'}).waitFor();await page.click('[data-import-start]');await page.locator('h1',{hasText:'2 Produkte im Paket'}).waitFor({timeout:30000})};
    const griffe=async()=>(await db(page)).office_produkte.filter(p=>/^Griff/.test(p.name)).map(p=>[p.name,p.archiviert]).sort(),haken=i=>karte(page,i).locator('[data-k="an"]');
    await oeffnePaket();
    assert.deepEqual([await haken(0).isChecked(),await haken(1).isChecked()],[false,true]);assert.match(await page.locator('.pb-intro').textContent(),/Eine Karte braucht einen Blick, sie ist markiert\./);
    assert.match(await karte(page,0).locator('[data-paket-kopf]').textContent(),/Griff Oval.*liegt im Archiv/s);assert.doesNotMatch(await karte(page,1).textContent(),/Archiv/);
    await karte(page,0).locator('summary',{hasText:'Ansehen und ändern'}).click();
    assert.equal(await karte(page,0).locator('[data-k="ziel"] option:checked').textContent(),'aus dem Archiv holen: «Griff Oval»');assert.match(await karte(page,0).locator('.pb-warn').textContent(),/^Liegt im Archiv\. Mit «Übernehmen» kommt der Eintrag zurück in die Bibliothek\./);
    await foto(page,'6-im-archiv');
    if(await karte(page,1).locator('[data-k="kategorie"]').inputValue()==='')await karte(page,1).locator('[data-k="kategorie"]').selectOption('beschlaege');
    await page.locator('[data-import-speichern]',{hasText:'1 Karte übernehmen'}).click();await page.locator('[data-meldung]',{hasText:'1 Karte übernommen.'}).waitFor({timeout:20000});
    assert.deepEqual(await griffe(),[['Griff Oval',true],['Griff Rund',false]],'der archivierte bleibt, wo er ist');
    // Mit Haken: derselbe Eintrag, ergänzt, kein zweiter.
    await oeffnePaket();await haken(1).uncheck();await haken(0).check();await page.locator('[data-import-speichern]',{hasText:'1 Karte übernehmen'}).click();
    await page.locator('[data-meldung]',{hasText:'1 Karte übernommen.'}).waitFor({timeout:20000});
    const d=await db(page),oval=d.office_produkte.find(p=>p.name==='Griff Oval');assert.deepEqual(await griffe(),[['Griff Oval',false],['Griff Rund',false]]);
    assert.deepEqual([oval.beschreibung,oval.merkmale.map(m=>m.wert),d.office_produkt_preise.filter(x=>x.produkt_id===oval.id).map(x=>x.betrag)],['Griff aus Messing.',['140 mm'],[48]]);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Ein ZIP mit einzelnen Unterlagen ohne Tabelle ist kein Paket: Es öffnet sich wie bisher',async()=>{
  const {ctx,page,fehler}=await oeffne('produktbibliothek.html?neu=unterlagen');
  try{
    await page.setInputFiles('#pbImportDateien',{name:'Unterlagen.zip',mimeType:'application/zip',buffer:zip([['Datenblatt Fenster.pdf',pdf(['Fenster'])],['Preisliste.pdf',pdf(['Preise'])],['plan.dwg','AC1032']])});
    await page.locator('[data-dateiliste] li',{hasText:'Datenblatt Fenster.pdf'}).waitFor();
    assert.equal(await page.locator('[data-dateiliste] li').count(),3);
    assert.match(await page.locator('[data-dateiliste] li',{hasText:'plan.dwg'}).textContent(),/Nur PDF, JPG, PNG oder WebP/);
    assert.equal(await page.locator('[data-import-start]').textContent(),'Lesen und ordnen');
    await page.setInputFiles('#pbImportDateien',{name:'kaputt.zip',mimeType:'application/zip',buffer:Buffer.from('PK\u0003\u0004 abgebrochen','latin1')});
    await page.locator('[data-dateiliste] li',{hasText:'kaputt.zip'}).waitFor();
    assert.match(await page.locator('[data-dateiliste] li',{hasText:'kaputt.zip'}).textContent(),/unvollständig/);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
