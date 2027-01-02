// Produktbibliothek im echten Chromium mit synthetischem Supabase (23.11.2026). Kein Netz, keine Produktion.
// Abläufe wie im Büro: Bibliothek mit Herkunft der Preise (übernommener Ansatz zählt als eine Quelle, Spanne,
// Listenpreis ist kein eingebauter Preis), Suche und Filter; Datenblatt lesen lassen, prüfen, erst dann speichern;
// Zu Projekt mit Code je Projekt; Preis eintragen; Entfernen nur nach Rückfrage (Esc zählt nie als «ja»);
// von Hand anlegen; Leser nicht erreichbar; iPhone ohne Querscrollen. Bildschirmfotos nur mit PRODUKTE_FOTOS.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';

const root=fileURLToPath(new URL('../../',import.meta.url));
const fake=fs.readFileSync(new URL('./fixtures/fake-supabase-produkte.js',import.meta.url),'utf8');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.jpg':'image/jpeg'};
const server=http.createServer((req,res)=>{
  let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';
  const file=path.join(root,p);
  if(!file.startsWith(root)){res.writeHead(403);res.end();return}
  fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}
    res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)});
}).listen(0);
const browser=await chromium.launch({headless:true});
test.after(async()=>{await browser.close();server.close()});
const FOTOS=process.env.PRODUKTE_FOTOS||'';
const foto=async(page,name)=>{if(FOTOS)await page.screenshot({path:path.join(FOTOS,name+'.png'),fullPage:true})};
const adresse=p=>`http://localhost:${server.address().port}/${p}`;
const PDF={name:'Datenblatt Diele.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\n% Test\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n')};

async function oeffne(ziel='produktbibliothek.html',viewport={width:1440,height:1000}){
  const ctx=await browser.newContext({viewport,deviceScaleFactor:1});
  const page=await ctx.newPage();
  const fehler=[];
  page.on('pageerror',e=>fehler.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co/,r=>r.abort());
  await page.goto(adresse(ziel));
  await page.locator('h1').waitFor();
  return {ctx,page,fehler};
}
const db=page=>page.evaluate(()=>window.__fake.db);
const karte=(page,name)=>page.locator('.pb-karte',{has:page.locator('h2',{hasText:name})});
const ohneQuerscrollen=page=>page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1);

test('Bibliothek: Preise mit Herkunft, Suche, Filter und Archiv',async()=>{
  const {ctx,page,fehler}=await oeffne();
  try{
    await page.locator('.pill[aria-pressed="true"]',{hasText:'Bodenbeläge · 3'}).waitFor();
    assert.match(await page.locator('[data-zahl]').textContent(),/3 Einträge · Bodenbeläge · .*auf der Bodenplatte KG 324, auf Decken KG 353/);
    assert.equal(await karte(page,'Kalkstein, geschliffen').locator('.pb-verwendung').textContent(),'Ausgewählt in Testhaus · BO-01 · bemustert');
    // Was die Preise bedeuten, steht hinter «?», nicht als Kasten über jeder Liste.
    assert.match(await page.locator('.pb-zeile .pb-hilfe-text').textContent(),/aus 4 Kostenberechnungen \(2022–2026\): Schätzungen, keine Angebote/);assert.equal(await page.locator('.pb-banner.info').count(),0);
    await page.locator('.pb-zeile .pb-hilfe summary').click();await page.locator('.pb-hilfe-text',{hasText:'Jeder Preis trägt seine Herkunft.'}).waitFor();await page.locator('.pb-zeile .pb-hilfe summary').click();
    // Derselbe Ansatz in drei Kostenberechnungen: übernommen, zählt als eine Quelle.
    const parkett=karte(page,'Parkett, vollflächig geklebt');
    assert.match(await parkett.locator('.pb-preis').textContent(),/^180 €\/m² eingebaut$/);
    const pt=await parkett.textContent();
    assert.equal(await parkett.locator('.meta').first().textContent(),'Leistung · KG 324/353','die Familie wiederholt nicht den Namen; KG aus den Ansätzen');
    assert.match(pt,/Ansätze aus 3 Kostenberechnungen \(2022–2026\)/,'je Kostenberechnung einmal');
    assert.match(pt,/seit 2022 unverändert übernommen/);
    // Was auf jeder Karte gleich wäre, steht auf keiner.
    assert.equal(await parkett.locator('.pb-verwendung').count(),0);assert.ok(!/1 Quelle|in keinem Projekt/.test(pt));
    assert.ok(!/Datenblatt/.test(pt),'eine Leistung braucht kein Datenblatt');
    // Spanne × 2,5 in den Ansätzen: Umfang prüfen.
    const estrich=karte(page,'Heizestrich, schwimmend');
    assert.match(await estrich.locator('.pb-preis').textContent(),/^38–95 €\/m² eingebaut$/);
    assert.match(await estrich.textContent(),/Spanne × 2,5: Umfang prüfen/);
    assert.match(await estrich.textContent(),/Ansätze aus 2 Kostenberechnungen \(2022–2024\)/);
    // Ein Listenpreis ist Material, nicht eingebaut.
    const stein=karte(page,'Kalkstein, geschliffen');
    assert.equal(await stein.locator('.pb-preis').textContent(),'120 €/m² Listenpreis, ohne Verlegung');
    const st=await stein.textContent();
    assert.equal(await stein.locator('.chip').textContent(),'geprüft');
    assert.match(st,/Testhaus · BO-01 · bemustert/);
    await foto(page,'1-bibliothek');
    // Suche über Merkmale; das Suchfeld behält den Fokus.
    await page.fill('#pbSuche','r10');
    await page.waitForFunction(()=>document.querySelectorAll('.pb-karte').length===1);
    assert.equal(await page.evaluate(()=>document.activeElement?.id),'pbSuche');
    assert.equal(await karte(page,'Kalkstein, geschliffen').count(),1);
    await page.fill('#pbSuche','kg 324');
    await page.waitForFunction(()=>document.querySelectorAll('.pb-karte').length===2);
    await page.fill('#pbSuche','');
    // Auswahl für ein Projekt: nur was dort gewählt ist.
    await page.selectOption('#pbProjekt',await page.evaluate(()=>window.__fake.P1));
    await page.waitForFunction(()=>document.querySelectorAll('.pb-karte').length===1);
    assert.match(await page.locator('[data-zahl]').textContent(),/^1 Eintrag ausgewählt für T-01 · Testhaus · Bodenbeläge/);
    await page.selectOption('#pbProjekt','alle');
    // Herkunft: nur Datenblatt-Listenpreise, dann nur ohne Preis.
    await page.selectOption('#pbHerkunft','liste');
    await page.waitForFunction(()=>document.querySelectorAll('.pb-karte').length===1);
    await page.selectOption('#pbHerkunft','ohne');
    await page.locator('.pb-leer',{hasText:'Nichts gefunden'}).waitFor();
    await page.selectOption('#pbHerkunft','alle');
    // Sortieren nach Preis eingebaut: das Günstigste zuerst, ohne eingebauten Preis zuletzt.
    await page.selectOption('#pbSort','preis');
    assert.deepEqual(await page.locator('.pb-karte h2').allTextContents(),['Heizestrich, schwimmend','Parkett, vollflächig geklebt','Kalkstein, geschliffen']);
    // Archiv: Archiviertes erscheint nur dort.
    await page.click('[data-archiv]');
    await page.locator('.pb-karte h2',{hasText:'Teppich, alt'}).waitFor();
    assert.equal(await page.locator('.pb-karte').count(),1);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

// Ein hohes Foto in einer breiten Karte (30.12.2026): Vom Mischer war nur die Mitte zu sehen, vom Standwaschtisch nur der Zylinder.
test('Hohes Foto: ganz, wenn der Schnitt durch das Produkt ginge und die Kanten ruhig sind; und welches Foto auf der Karte steht, lässt sich wählen',async()=>{
  const {ctx,page,fehler}=await oeffne();
  try{
    const bilder=await page.evaluate(()=>{
      const F=window.__fake,d=F.db,id=n=>'e'+n+'111111-1111-4111-8111-111111111111',zeit=new Date().toISOString(),b=240,h=320;
      const bild=malen=>{const c=document.createElement('canvas');c.width=b;c.height=h;malen(c.getContext('2d'));return c.toDataURL('image/png').split(',')[1]};
      // Eine Wand, die nach unten dunkler wird, darunter ein Boden; das Produkt steht davor und berührt unten rechts den Rand des Fotos.
      const wand=x=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#f0f0f0');g.addColorStop(1,'#a0a0a0');x.fillStyle=g;x.fillRect(0,0,b,h);x.fillStyle='#604020';x.fillRect(0,250,b,70)};
      const L=[['Mischer hoch',x=>{wand(x);x.fillStyle='#102040';x.fillRect(90,10,50,280);x.fillRect(90,160,150,16)}],['Mischer klein',x=>{wand(x);x.fillStyle='#102040';x.fillRect(90,130,60,50)}],
        ['Mischer im Raum',x=>{for(let y=0;y<h;y+=20){x.fillStyle=y%40?'#102040':'#f0e0c0';x.fillRect(0,y,b,20)}x.fillStyle='#d02020';x.fillRect(90,10,50,300)}],
        // Ein Sessel bis an den Rand zöge einen dunklen Streifen; vor Weiß darf das Produkt alle Ränder berühren.
        ['Mischer am Sessel',x=>{wand(x);x.fillStyle='#102040';x.fillRect(90,10,50,280);x.fillStyle='#301010';x.fillRect(0,130,80,90)}],['Mischer vor Weiß',x=>{x.fillStyle='#fff';x.fillRect(0,0,b,h);x.fillStyle='#708090';x.fillRect(0,110,b,90);x.fillRect(90,0,50,h)}]];
      return L.map(([name,malen],i)=>{const n=i+1,pfad=F.UID+'/'+id(n)+'/hoch'+n+'.png',b64=bild(malen);
        d.office_produkte.push({id:id(n),typ:'produkt',kategorie:'kamine',name,hersteller:null,hersteller_id:null,serie:null,familie:null,beschreibung:null,merkmale:[],fehlend:[],farbe:null,quelle_url:null,bestand:false,status:'entwurf',archiviert:false,created_by:F.UID,created_at:zeit,updated_at:zeit});
        d.__dateien[pfad]={type:'image/png',b64};d.office_produkt_dokumente.push({id:id(n+3),produkt_id:id(n),art:'bild',name:'Hoch '+n+'.png',storage_path:pfad,mime_type:'image/png',size_bytes:9,seiten:null,gelesen_am:null,created_by:F.UID,created_at:zeit});
        // Ein zweites, älteres Foto beim zweiten Produkt; die Datei ist dieselbe wie beim ersten.
        if(n===2){const alt=F.UID+'/'+id(n)+'/hoch1.png';d.__dateien[alt]={type:'image/png',b64};d.office_produkt_dokumente.push({id:id(9),produkt_id:id(n),art:'bild',name:'Hoch, älter.png',storage_path:alt,mime_type:'image/png',size_bytes:9,seiten:null,gelesen_am:null,created_by:'99999999-9999-4999-8999-999999999999',created_at:'2026-12-01T08:00:00.000Z'})}
        F.sichern();return b64});
    });
    await page.route(/signiert\/hoch(\d)\.png/,r=>r.fulfill({contentType:'image/png',body:Buffer.from(bilder[Number(/hoch(\d)/.exec(r.request().url())[1])-1],'base64')}));
    await page.goto(adresse('produktbibliothek.html?kategorie=kamine'));
    const hoch=karte(page,'Mischer hoch').locator('.pb-swatch'),weiss=karte(page,'Mischer vor Weiß').locator('.pb-swatch');await page.locator('.pb-swatch.ganz').nth(1).waitFor();
    await page.waitForFunction(()=>{const l=[...document.querySelectorAll('.pb-swatch img')];return l.length===5&&l.every(i=>i.complete&&i.naturalWidth)});
    assert.equal(await page.locator('.pb-swatch.ganz').count(),2);assert.deepEqual(await weiss.evaluate(s=>[s.classList.contains('ganz'),getComputedStyle(s).backgroundColor]),[true,'rgb(255, 255, 255)']);assert.equal(await hoch.locator('img').evaluate(i=>getComputedStyle(i).objectFit),'contain');
    for(const n of ['Mischer klein','Mischer im Raum','Mischer am Sessel'])assert.equal(await karte(page,n).locator('.pb-swatch img').evaluate(i=>getComputedStyle(i).objectFit),'cover',n);
    // Links und rechts läuft jede Kante mit ihren eigenen Farben weiter: oben hell, unten der Boden; das Produkt zieht keinen Streifen.
    const grund=await hoch.evaluate(s=>getComputedStyle(s).backgroundImage),seiten=grund.split('linear-gradient(').slice(1).map(t=>[...t.matchAll(/rgb\((\d+), (\d+), (\d+)\)/g)].map(m=>m.slice(1).map(Number)));
    assert.equal(seiten.length,2,grund);for(const l of seiten){assert.equal(l.length,32);assert.ok(l[0].every(v=>v>225),l[0].join());assert.ok(Math.abs(l[31][0]-0x60)<8&&l[31][2]<60,l[31].join())}
    assert.ok(seiten[1].slice(12,20).every(([r,,v])=>r>150&&v>150),'kein Streifen neben dem Auslauf');
    // Das neueste Foto steht auf der Karte, bis jemand ein anderes nach vorn holt, auch das einer Kollegin.
    const klein=karte(page,'Mischer klein'),datei=l=>l.evaluate(i=>i.getAttribute('src').split('/').pop());assert.equal(await datei(klein.locator('.pb-swatch img')),'hoch2.png');
    await klein.locator('h2 a, h2').first().click();const vorn=page.locator('[data-foto-vorn]'),thumbs=page.locator('[data-fotos] .pb-thumb');await thumbs.nth(1).waitFor();
    assert.equal(await vorn.isVisible(),false,'das erste steht schon vorn');await thumbs.nth(1).click();await vorn.click();
    await page.locator('.pb-banner.info',{hasText:'Dieses Foto steht jetzt auf der Karte.'}).waitFor();
    await thumbs.nth(1).waitFor();assert.deepEqual([await datei(page.locator('.pb-swatch.gross img')),await datei(thumbs.first().locator('img')),await vorn.isVisible()],['hoch1.png','hoch1.png',false]);
    await page.goto(adresse('produktbibliothek.html?kategorie=kamine'));await page.locator('.pb-swatch.ganz').nth(2).waitFor();assert.equal(await datei(klein.locator('.pb-swatch img')),'hoch1.png');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

// Mit vielen Produkten fremder Hersteller (30.12.2026): Jede Karte zeigt das ganze Produkt und nur Preise, die etwas über es sagen.
test('Viele Produkte: ganze Fotos, kein Preis vom Nachbarn, Kategorie in der Adresse, Notiz des Herstellers; auf dem Telefon nichts zum Querschieben',async()=>{
  const {ctx,page,fehler}=await oeffne();
  try{
    const ids=await page.evaluate(()=>{
      const F=window.__fake,d=F.db,id=n=>'b'+n+'111111-1111-4111-8111-111111111111',zeit=new Date().toISOString();
      const bild=(malen,b=300,h=300)=>{const c=document.createElement('canvas');c.width=b;c.height=h;malen(c.getContext('2d'),b,h);return c.toDataURL('image/png').split(',')[1]};
      const frei=bild((x,b,h)=>{x.fillStyle='#e6e4df';x.fillRect(0,0,b,h);x.fillStyle='#805030';x.fillRect(120,20,60,260)}),raum=bild((x,b,h)=>{const g=x.createLinearGradient(0,0,b,h);g.addColorStop(0,'#102030');g.addColorStop(1,'#f0e0c0');x.fillStyle=g;x.fillRect(0,0,b,h)});
      d.office_hersteller.push({id:id(9),firma:'Rohrwerk',typ:'hersteller',produkte:null,kategorien:['sanitaer'],adresse:null,telefon:'+39 030 765432',email:null,website:'https://rohrwerk.invalid',ansprechpartner:'Vertrieb in Deutschland: Badladen e.K., Tel. +49 40 1234567, info@badladen.invalid',
        notiz:'Gemerkt aus einem Post: https://www.posts.invalid/p/Ab-1/. Dort stand nur die Marke.',archiviert:false,created_at:zeit,updated_at:zeit});
      const p=(n,name,mehr={})=>({id:id(n),typ:'produkt',kategorie:'sanitaer',name,hersteller:'Rohrwerk',hersteller_id:id(9),serie:null,familie:'Waschtischarmatur',beschreibung:'Einhebelmischer.',merkmale:[{feld:'Ausladung',wert:'126 mm',seite:1,dokument_id:null}],fehlend:['Durchfluss'],
        farbe:null,quelle_url:null,bestand:false,status:'entwurf',archiviert:false,created_by:F.UID,created_at:zeit,updated_at:zeit,...mehr});
      d.office_produkte.push(p(1,'Mischer Bogen'),p(2,'Mischer Kante'),p(3,'Mischer Kugel',{kategorie:'heizkoerper',familie:'Heizkörper',merkmale:[{feld:'Wärmeleistung 75/65/20 °C',wert:'600 W (60 × 180 cm)',seite:null,dokument_id:null}]}));
      const foto=(n,b64)=>{const pfad=F.UID+'/'+id(n)+'/foto'+n+'.png';d.__dateien[pfad]={type:'image/png',b64};d.office_produkt_dokumente.push({id:id(n+3),produkt_id:id(n),art:'bild',name:'Foto '+n+'.png',storage_path:pfad,mime_type:'image/png',size_bytes:9,seiten:null,gelesen_am:null,created_by:F.UID,created_at:zeit})};
      foto(1,frei);foto(2,raum);
      d.office_produkt_preise.push({id:id(8),produkt_id:id(1),art:'listenpreis_material',betrag:149.4,einheit:'St',stand:'2026-12-30',quelle:'https://laden.invalid/x',kommentar:'Händlerpreis, 177,79 € brutto',created_by:F.UID,created_at:zeit});
      F.sichern();return {zwei:id(2),drei:id(3),bilder:[frei,raum]};
    });
    await page.route(/signiert\/foto(\d)\.png/,r=>r.fulfill({contentType:'image/png',body:Buffer.from(ids.bilder[Number(/foto(\d)/.exec(r.request().url())[1])-1],'base64')}));
    await page.goto(adresse('produktbibliothek.html?kategorie=sanitaer'));
    await page.locator('.pill[aria-pressed="true"]',{hasText:'Sanitär · 2'}).waitFor();
    // Vor glattem Grund ganz, mit seinem Grund daneben; ein Raum füllt die Karte.
    const bogen=karte(page,'Mischer Bogen'),kante=karte(page,'Mischer Kante');
    await bogen.locator('.pb-swatch.ganz').waitFor();
    assert.deepEqual(await bogen.locator('.pb-swatch').evaluate(s=>[getComputedStyle(s).backgroundColor,getComputedStyle(s.querySelector('img')).objectFit]),['rgb(230, 228, 223)','contain']);
    await page.waitForFunction(()=>[...document.querySelectorAll('.pb-swatch img')].every(i=>i.complete&&i.naturalWidth));
    assert.deepEqual([await kante.locator('.pb-swatch.ganz').count(),await kante.locator('.pb-swatch img').evaluate(i=>getComputedStyle(i).objectFit)],[0,'cover']);
    // Zum Vergleichen ohne Cent, genau auf dem Blatt; das Produkt ohne Preis zeigt nicht den Listenpreis des anderen.
    assert.equal(await bogen.locator('.pb-preis').textContent(),'149 €/St Listenpreis, ohne Einbau');
    assert.equal(await kante.locator('.pb-preis').textContent(),'Preis offen');
    // Telefon und E-Mail von derselben Stelle: der Vertrieb in Deutschland, nicht die Nummer der einen und die E-Mail der anderen Firma.
    assert.deepEqual(await kante.locator('a.pb-knopf').evaluateAll(l=>l.map(a=>[a.getAttribute('href'),a.title,a.getAttribute('aria-label')])),[['tel:+49401234567','+49 40 1234567','Rohrwerk anrufen: +49 40 1234567'],['mailto:info@badladen.invalid','info@badladen.invalid','E-Mail an Rohrwerk: info@badladen.invalid']]);
    // Die Kategorie steht in der Adresse, und vom Produktblatt geht es dorthin zurück.
    await page.locator('[data-kat="heizkoerper"]').click();assert.match(page.url(),/kategorie=heizkoerper/);
    await page.goto(adresse('produktbibliothek.html?id='+ids.zwei));await page.locator('h1',{hasText:'Mischer Kante'}).waitFor();
    assert.equal(await page.locator('.pb-back').getAttribute('href'),'./produktbibliothek.html?kategorie=sanitaer');
    // Der Listenpreis des anderen steht zum Aufklappen da, die Fotos ebenso; die Notiz führt zum Post.
    const andere=page.locator('.pb-main details',{hasText:'Listenpreise anderer Produkte'});assert.equal(await andere.getAttribute('open'),null);
    await andere.locator('summary').click();assert.match(await andere.locator('.p-quelle').textContent(),/laden\.invalid.*Mischer Bogen.*Händlerpreis/s);
    assert.equal(await andere.locator('th',{hasText:'Projekt'}).count(),0,'ohne Projekt keine leere Spalte');
    assert.match(await page.locator('.pb-side details summary').textContent(),/Fotos verwalten\s*1/);
    assert.deepEqual(await page.locator('.pb-merkmale a',{hasText:'posts.invalid'}).evaluate(a=>[a.textContent,a.getAttribute('href')]),['posts.invalid/p/Ab-1','https://www.posts.invalid/p/Ab-1/']);
    assert.match(await page.locator('.pb-fehlt').textContent(),/^Noch offen: Durchfluss$/,'ohne Datenblatt ist es nicht «nicht im Datenblatt»');
    await foto(page,'9-produktblatt');
    // Telefon: erst Angaben und Preise, dann Hersteller und Dokumente; Preise als Blöcke, jede Zahl im Bild.
    await page.setViewportSize({width:390,height:844});
    const oben=s=>page.locator(s).first().evaluate(e=>e.getBoundingClientRect().top+scrollY);
    assert.ok(await oben('.pb-main .pb-box')<await oben('.pb-side .pb-box:has(.pb-doks),.pb-side .pb-box:has(details)'),'die Angaben stehen vor den Dokumenten');
    assert.ok(await andere.locator('.pb-preise').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'nichts zum Querschieben');
    assert.ok(await ohneQuerscrollen(page));
    await page.goto(adresse('produktbibliothek.html?id='+ids.drei));await page.locator('h2',{hasText:'Leistung je Vorlauftemperatur'}).waitFor();
    assert.ok(await page.locator('.pb-schmal').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'die Leistung steht ganz im Bild');
    await page.goto(adresse('produktbibliothek.html?kategorie=heizkoerper'));const wahl=page.locator('.pill[aria-pressed="true"]');await wahl.waitFor();
    const r=await wahl.boundingBox();assert.ok(r.x>=0&&r.x+r.width<=390,'die gewählte Kategorie ist zu sehen');assert.ok((await page.locator('.pb-pills[aria-label="Kategorie"]').boundingBox()).height<60,'eine Zeile');
    assert.ok(await ohneQuerscrollen(page));
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

// Ein Paket mit vielen Vorschlägen durchsehen (30.12.2026): ein Tipp je Karte, und wer ein Blatt ansieht, kommt an dieselbe Stelle zurück.
test('Durchsehen: Entwürfe auf der Karte archivieren und zurückholen; vom Blatt an dieselbe Stelle, mit derselben Suche',async()=>{
  const {ctx,page,fehler}=await oeffne('produktbibliothek.html',{width:390,height:844});
  try{
    await page.evaluate(()=>{
      const F=window.__fake,d=F.db,zeit=n=>new Date(Date.UTC(2026,0,1,0,n)).toISOString(),id=n=>'e'+String(n).padStart(7,'0')+'-1111-4111-8111-111111111111';
      const p=(n,mehr={})=>({id:id(n),typ:'produkt',kategorie:'heizkoerper',name:'Modell '+String(n).padStart(2,'0'),hersteller:'Wärmewerk',hersteller_id:null,serie:null,familie:'Heizkörper',beschreibung:null,merkmale:[],fehlend:[],farbe:null,quelle_url:null,bestand:false,
        status:'entwurf',archiviert:false,created_by:F.UID,created_at:zeit(n),updated_at:zeit(n),...mehr});
      for(let n=1;n<=9;n++)d.office_produkte.push(p(n));
      d.office_produkte.push(p(10,{status:'geprueft'}),p(11));
      d.office_produkt_verwendungen.push({id:id(90),projekt_id:d.office_projects[0].id,produkt_id:id(11),code:'HK-01',status:'vorgeschlagen',einsatzort:null,menge:null,einheit:null,notiz:null,created_by:F.UID,created_at:zeit(1),updated_at:zeit(1)});
      F.sichern();
    });
    await page.goto(adresse('produktbibliothek.html?kategorie=heizkoerper'));
    const pille=page.locator('[data-kat="heizkoerper"]'),knopf=n=>karte(page,'Modell '+n).locator('[data-karte-archiv]'),da=async n=>(await db(page)).office_produkte.find(x=>x.name==='Modell '+n).archiviert;
    await page.locator('.pill',{hasText:'Heizkörper · 11'}).waitFor();
    // Nur ein Entwurf ohne Projekt hat den schnellen Knopf; Geprüftes und Verwendetes nicht.
    assert.deepEqual([await knopf('01').count(),await knopf('10').count(),await knopf('11').count()],[1,0,0]);
    // Ein doppelter Tipp nimmt die Karte nicht mit, die an dieselbe Stelle rückt.
    await knopf('05').scrollIntoViewIfNeeded();const wo=await knopf('05').boundingBox();await page.mouse.dblclick(wo.x+wo.width/2,wo.y+wo.height/2);
    await page.locator('.pb-ansage',{hasText:'«Modell 05» ist im Archiv.'}).waitFor();
    assert.deepEqual([await karte(page,'Modell 05').count(),await pille.textContent(),await da('05')],[0,'Heizkörper · 10',true]);assert.match(await page.locator('[data-zahl]').textContent(),/^10 Einträge/);
    await page.locator('.pb-ansage button').click();await karte(page,'Modell 05').waitFor();assert.deepEqual([await pille.textContent(),await da('05'),await page.locator('.pb-ansage').count()],['Heizkörper · 11',false,0]);
    // Aufs Blatt und zurück: dieselbe Suche, dieselbe Stelle.
    await page.fill('#pbSuche','modell 0');await page.locator('[data-zahl]',{hasText:'9 Einträge'}).waitFor();
    const y=await karte(page,'Modell 04').evaluate(k=>{k.scrollIntoView({block:'center'});return Math.round(scrollY)});assert.ok(y>500,'die Liste ist lang: '+y);
    await karte(page,'Modell 04').locator('h2 a').click();await page.locator('h1',{hasText:'Modell 04'}).waitFor();
    assert.equal(await page.locator('.pb-back').getAttribute('href'),'./produktbibliothek.html?kategorie=heizkoerper');
    await page.click('[data-archivieren]');await page.locator('#pbDialog button[value="ja"]').click();
    await page.locator('.pb-ansage',{hasText:'«Modell 04» ist im Archiv.'}).waitFor();
    assert.deepEqual([await page.inputValue('#pbSuche'),await da('04'),await karte(page,'Modell 04').count()],['modell 0',true,0]);assert.match(await page.locator('[data-zahl]').textContent(),/^8 Einträge/);
    assert.ok(Math.abs(await page.evaluate(()=>scrollY)-y)<40,'an derselben Stelle');
    // Eine Liste aus dem Zwischenspeicher des Browsers holt nach, was sich inzwischen geändert hat.
    await page.evaluate(()=>{window.__fake.db.office_produkte.find(x=>x.name==='Modell 07').archiviert=true;window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))});
    await page.locator('[data-zahl]',{hasText:'7 Einträge'}).waitFor();assert.equal(await karte(page,'Modell 07').count(),0);
    // Im Archiv holt derselbe Platz auf der Karte zurück.
    await page.click('[data-filter]');await page.click('[data-archiv]');await page.locator('[data-zahl]',{hasText:'2 Einträge'}).waitFor();
    assert.equal(await page.locator('[data-filter]').textContent(),'Filter · 1','der Knopf sagt, dass etwas eingestellt ist');
    assert.equal(await knopf('07').textContent(),'Zurückholen');assert.equal(await karte(page,'Modell 07').locator('[data-zu-projekt]').count(),0);
    await knopf('07').click();await page.locator('[data-zahl]',{hasText:'1 Eintrag'}).waitFor();assert.equal(await da('07'),false);
    await foto(page,'10-durchsehen');assert.ok(await ohneQuerscrollen(page));assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

// Das Bild zuerst (02.01.2027): Leistungen ohne Foto zeigen ein Beispiel und sagen es; auf dem Telefon stehen zwei Karten nebeneinander.
test('Karten: erst Produkte, dann Leistungen mit Beispielbild; auf dem Telefon zwei nebeneinander und früh im Bild',async()=>{
  const {ctx,page,fehler}=await oeffne();
  try{
    const bild=(name,s='.pb-swatch img')=>karte(page,name).locator(s),namen=()=>page.locator('.pb-karte h2').allTextContents();
    await karte(page,'Parkett, vollflächig geklebt').waitFor();
    // Das Produkt steht vorn, auch wenn eine Leistung zuletzt geändert wurde; nach Preis sortiert ist es eine Reihe.
    assert.equal((await namen())[0],'Kalkstein, geschliffen');assert.match(await page.locator('.pb-abschnitt').textContent(),/^Leistungen/);assert.equal(await page.locator('.pb-grid').count(),2);
    await page.selectOption('#pbSort','preis');assert.deepEqual([await page.locator('.pb-abschnitt').count(),await page.locator('.pb-grid').count()],[0,1]);await page.selectOption('#pbSort','zuletzt');
    assert.deepEqual([await bild('Parkett').getAttribute('src'),await bild('Heizestrich').getAttribute('src')],['./produkt-beispiele/parkett.jpg','./produkt-beispiele/estrich.jpg']);
    await bild('Parkett').scrollIntoViewIfNeeded();await page.waitForFunction(()=>[...document.querySelectorAll('.pb-swatch img[src*="beispiele"]')].some(i=>i.complete&&i.naturalWidth>600));
    assert.equal(await karte(page,'Parkett').locator('.pb-marke').textContent(),'Beispielbild');
    // Ein Produkt ohne Foto bekommt keines: Das Beispiel sähe wie das Produkt aus.
    assert.deepEqual([await bild('Kalkstein').count(),await karte(page,'Kalkstein').locator('.pb-marke').count()],[0,0]);
    await foto(page,'11-karten');
    // Auf dem Blatt steht dasselbe Bild mit demselben Hinweis.
    await karte(page,'Parkett').locator('h2 a').click();await page.locator('h1',{hasText:'Parkett, vollflächig geklebt'}).waitFor();
    assert.equal(await page.locator('.pb-swatch.gross img').getAttribute('src'),'./produkt-beispiele/parkett.jpg');await page.locator('.pb-bildtext',{hasText:'kein bestimmtes Produkt'}).waitFor();
    // Telefon: Suche und Kategorien, dann gleich Bilder, zwei nebeneinander; Preisquelle, Projekt und Sortierung hinter «Filter».
    await page.setViewportSize({width:390,height:844});await page.goto(adresse('produktbibliothek.html?kategorie=bodenbelag'));await page.locator('.pb-karte').nth(2).waitFor();
    const orte=await page.locator('.pb-karte').evaluateAll(l=>l.map(k=>{const r=k.getBoundingClientRect();return [Math.round(r.x),Math.round(r.y),Math.round(r.width)]}));
    assert.ok(orte[0][1]<520,'die erste Karte beginnt bei '+orte[0][1]);assert.equal(orte[1][1],orte[2][1],'zwei Leistungen nebeneinander');assert.ok(orte[1][2]<185&&orte[2][0]>orte[1][0]);
    assert.deepEqual(await page.locator('.pb-karte .chip,.pb-karte .pb-preis,.pb-karte .btn').evaluateAll(l=>l.filter(x=>x.getBoundingClientRect().right>x.closest('.pb-karte').getBoundingClientRect().right-4).map(x=>x.textContent)),[],'nichts ragt aus einer schmalen Karte');
    assert.equal(await page.locator('#pbSort').isVisible(),false);await page.click('[data-filter]');assert.equal(await page.locator('#pbSort').isVisible(),true);assert.equal(await page.locator('[data-filter]').getAttribute('aria-expanded'),'true');
    await page.selectOption('#pbSort','name');assert.equal(await page.locator('[data-filter]').textContent(),'Filter · 1');
    assert.ok(await ohneQuerscrollen(page));await foto(page,'12-karten-telefon');assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Lieferbarkeit klären: auf der Karte, auf dem Blatt und bei «Zu Projekt»; eine Lieferzeit ist kein Hinweis',async()=>{
  const {ctx,page,fehler}=await oeffne();
  try{
    await page.evaluate(()=>{
      const F=window.__fake;for(const [n,name,feld,wert] of [[1,'Wanne alt','Lieferbarkeit','Auslaufmodell; vor der Auswahl klären'],[2,'Wanne neu','Lieferzeit','15 Werktage']])
        F.db.office_produkte.push({id:'d000000'+n+'-1111-4111-8111-111111111111',typ:'produkt',kategorie:'sanitaer',name,hersteller:'Rohrwerk',hersteller_id:null,serie:null,familie:'Badewanne',beschreibung:null,merkmale:[{feld,wert}],fehlend:[],farbe:null,quelle_url:null,
          status:'entwurf',archiviert:false,created_by:F.UID,created_at:'2026-01-01T00:00:0'+n+'Z',updated_at:'2026-01-01T00:00:0'+n+'Z'});
      F.sichern();
    });
    await page.goto(adresse('produktbibliothek.html?kategorie=sanitaer'));await karte(page,'Wanne alt').waitFor();
    assert.deepEqual([await karte(page,'Wanne alt').locator('.chip').allTextContents(),await karte(page,'Wanne neu').locator('.chip').allTextContents()],[['Lieferbarkeit klären','Datenblatt fehlt'],['Datenblatt fehlt']]);
    await karte(page,'Wanne alt').locator('[data-zu-projekt]').click();assert.equal(await page.locator('dialog[open] .pb-warn').textContent(),'Lieferbarkeit: Auslaufmodell; vor der Auswahl klären');await page.keyboard.press('Escape');
    await karte(page,'Wanne alt').locator('h2 a').click();await page.locator('h1',{hasText:'Wanne alt'}).waitFor();assert.equal(await page.locator('.pb-wrap>.pb-warn').textContent(),'Lieferbarkeit: Auslaufmodell; vor der Auswahl klären');
    await page.goto(adresse('produktbibliothek.html?id=d0000002-1111-4111-8111-111111111111'));await page.locator('h1',{hasText:'Wanne neu'}).waitFor();assert.equal(await page.locator('.pb-wrap>.pb-warn').count(),0);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

// Der Link zum Hersteller (02.01.2027): Das Office sieht nachts nach. Die Bibliothek sagt es erst nach dem zweiten Mal, und ein Mensch entscheidet.
test('Führt der Link nicht mehr zum Produkt, sagt es die Bibliothek; «Der Link stimmt» oder ein neuer Link beendet das',async()=>{
  const {ctx,page,fehler}=await oeffne();
  const id=n=>'d000001'+n+'-1111-4111-8111-111111111111';
  try{
    await page.evaluate(()=>{
      const F=window.__fake,url=n=>'https://www.rohrwerk.example/'+n;
      for(const [n,name,kategorie,male,stimmt,andere] of [[1,'Wanne Kiesel','sanitaer',2],[2,'Wanne Düne','sanitaer',1],[3,'Wanne Welle','sanitaer',3,'2027-01-01T08:00:00Z'],[4,'Wanne Bach','sanitaer',5,null,'vorher'],[5,'Ofen Glut','kamine',2]]){
        const pid='d000001'+n+'-1111-4111-8111-111111111111';
        F.db.office_produkte.push({id:pid,typ:'produkt',kategorie,name,hersteller:'Rohrwerk',hersteller_id:null,serie:null,familie:'Badewanne',beschreibung:null,merkmale:n===5?[{feld:'Lieferbarkeit',wert:'Auslaufmodell'}]:[],fehlend:[],farbe:null,quelle_url:url(n),
          status:'entwurf',archiviert:false,created_by:F.UID,created_at:'2026-01-01T00:00:0'+n+'Z',updated_at:'2026-01-01T00:00:0'+n+'Z'});
        F.db.office_produkt_seiten.push({produkt_id:pid,url:url(andere||n),stand:'weg',grund:'startseite',genannt:true,weg_male:male,weg_seit:'2026-12-30T01:37:00Z',stimmt_am:stimmt||null,geprueft_am:'2027-01-02T01:37:00Z'});
      }
      F.sichern();
    });
    await page.goto(adresse('produktbibliothek.html?kategorie=licht'));
    // Auch aus einer anderen Kategorie: wie viele es sind, und mit einem Tipp nur diese, über die ganze Bibliothek.
    const knopf=page.locator('[data-klaeren]');await knopf.waitFor();assert.deepEqual([await knopf.textContent(),await knopf.getAttribute('aria-pressed')],['Lieferbarkeit klären · 2','false']);
    await knopf.click();await karte(page,'Wanne Kiesel').waitFor();assert.deepEqual((await page.locator('.pb-karte h2').allTextContents()).sort(),['Ofen Glut','Wanne Kiesel']);
    assert.deepEqual([await knopf.getAttribute('aria-pressed'),await page.locator('[data-kat="alle"]').getAttribute('aria-pressed')],['true','true']);
    assert.equal(await karte(page,'Wanne Kiesel').locator('.chip').first().textContent(),'Lieferbarkeit klären');await foto(page,'13-lieferbarkeit-liste');
    await karte(page,'Wanne Kiesel').locator('h2 a').click();await page.locator('h1',{hasText:'Wanne Kiesel'}).waitFor();
    const satz='Der Link zum Hersteller führt nicht mehr zu diesem Produkt, bemerkt am 30.12.2026.',hinweis=page.locator('.pb-wrap>.pb-warn');
    assert.equal((await hinweis.textContent()).replace(/\s+/g,' ').trim(),satz+' Link ändernDer Link stimmt');assert.match(await hinweis.locator('a').getAttribute('href'),new RegExp('\\?bearbeiten='+id(1)+'$'));await foto(page,'14-lieferbarkeit-blatt');
    await page.locator('[data-zu-projekt]').click();assert.equal(await page.locator('dialog[open] .pb-warn').textContent(),satz);await page.keyboard.press('Escape');
    await page.getByRole('button',{name:'Der Link stimmt'}).click();await page.waitForFunction(()=>!document.querySelector('.pb-wrap>.pb-warn'));
    assert.match(await page.locator('[data-meldung]').textContent(),/Der Link gilt\./);assert.ok(await page.evaluate(i=>window.__fake.db.office_produkt_seiten.find(x=>x.produkt_id===i).stimmt_am,id(1)));
    // Zurück steht die Liste noch beim Klären; ausgeschaltet geht es in der Kategorie von vorher weiter.
    await page.goBack();await karte(page,'Ofen Glut').waitFor();assert.deepEqual([await knopf.textContent(),await page.locator('.pb-karte').count()],['Lieferbarkeit klären · 1',1]);
    await knopf.click();await page.waitForFunction(()=>document.querySelector('[data-kat="licht"]').getAttribute('aria-pressed')==='true');assert.equal(new URL(page.url()).searchParams.get('kategorie'),'licht');
    for(const n of [2,3,4]){await page.goto(adresse('produktbibliothek.html?id='+id(n)));await page.locator('h1').waitFor();assert.equal(await hinweis.count(),0,'einmal, bestätigt oder ein anderer Link: kein Hinweis ('+n+')')}
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

// Eine große Bibliothek (30.12.2026): Die Datenbank gibt höchstens 1.000 Zeilen auf einmal; ein Produkt vom Anfang hat trotzdem sein Datenblatt.
test('Groß: mehr als tausend Dokumente kommen alle an, und in einer großen Kategorie filtert eine zweite Zeile nach der Art',async()=>{
  const {ctx,page,fehler}=await oeffne();
  try{
    await page.evaluate(()=>{
      const F=window.__fake,d=F.db,zeit=n=>new Date(Date.UTC(2026,0,1,0,0,n)).toISOString(),id=(a,n)=>a+String(n).padStart(7,'0')+'-1111-4111-8111-111111111111';
      const art=n=>n<=8?'WC, wandhängend':n<=11?'WC, bodenstehend':n<=17?'Badewanne':n===18?'Bidet':'Waschtischarmatur';
      for(let n=1;n<=22;n++)d.office_produkte.push({id:id('a',n),typ:'produkt',kategorie:'sanitaer',name:'Modell '+String(n).padStart(2,'0'),hersteller:'Rohrwerk',hersteller_id:null,serie:null,familie:art(n),beschreibung:null,merkmale:[],fehlend:[],farbe:null,quelle_url:null,bestand:false,
        status:'entwurf',archiviert:false,created_by:F.UID,created_at:zeit(n),updated_at:zeit(n)});
      // Das Datenblatt von Modell 01 ist das älteste Dokument, nach 1.300 anderen.
      d.office_produkt_dokumente.push({id:id('b',0),produkt_id:id('a',1),art:'datenblatt',name:'Modell 01.pdf',storage_path:F.UID+'/x/1.pdf',mime_type:'application/pdf',size_bytes:9,seiten:1,gelesen_am:null,created_by:F.UID,created_at:zeit(0)});
      for(let n=1;n<=1300;n++)d.office_produkt_dokumente.push({id:id('c',n),produkt_id:id('a',2),art:'sonstiges',name:'Anlage '+n+'.pdf',storage_path:F.UID+'/y/'+n+'.pdf',mime_type:'application/pdf',size_bytes:9,seiten:1,gelesen_am:null,created_by:F.UID,created_at:zeit(100+n)});
      F.sichern();
    });
    await page.goto(adresse('produktbibliothek.html?kategorie=sanitaer'));
    await page.locator('.pill',{hasText:'Sanitär · 22'}).waitFor();
    assert.deepEqual([await karte(page,'Modell 01').locator('.chip').count(),await karte(page,'Modell 03').locator('.chip').textContent()],[0,'Datenblatt fehlt'],'das älteste Dokument ist da');
    // Arten mit ihrer Zahl, die häufigste zuerst; was nur einmal vorkommt, steht unter «Alle».
    const arten=()=>page.locator('[data-familien] .pill').evaluateAll(l=>l.map(b=>[b.textContent,b.getAttribute('aria-pressed')])),zahl=()=>page.locator('[data-zahl]').textContent();
    assert.deepEqual(await arten(),[['Alle','true'],['WC · 11','false'],['Badewanne · 6','false'],['Waschtischarmatur · 4','false']]);
    await page.locator('[data-familie="WC"]').click();assert.match(await zahl(),/^11 Einträge · Sanitär · WC/);assert.match(page.url(),/kategorie=sanitaer&familie=WC$/);
    await page.fill('#pbSuche','Modell 09');assert.match(await zahl(),/^1 Eintrag/);await page.fill('#pbSuche','');
    // Vom Blatt zurück: dieselbe Art. Eine andere Kategorie beginnt wieder mit allem, eine kleine hat keine zweite Zeile.
    await karte(page,'Modell 09').locator('h2 a').click();await page.locator('h1',{hasText:'Modell 09'}).waitFor();await page.locator('.pb-back').click();
    await page.locator('[data-familie="WC"][aria-pressed="true"]').waitFor();assert.match(await zahl(),/^11 Einträge/);
    await foto(page,'11-arten');
    await page.locator('[data-kat="bodenbelag"]').click();assert.equal(await page.locator('[data-familien]').isVisible(),false);assert.doesNotMatch(page.url(),/familie/);assert.match(await zahl(),/Bodenbeläge/);
    await page.locator('[data-kat="sanitaer"]').click();assert.match(await zahl(),/^22 Einträge/);
    await page.setViewportSize({width:390,height:844});assert.ok(await ohneQuerscrollen(page));assert.ok((await page.locator('[data-familien]').boundingBox()).height<70,'eine Zeile');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Datenblatt: die KI liest, die Person prüft, gespeichert wird erst danach',async()=>{
  const {ctx,page,fehler}=await oeffne('produktbibliothek.html?neu=datenblatt');
  try{
    const lesen=page.locator('[data-lesen]');
    assert.equal(await lesen.isDisabled(),true);
    await page.setInputFiles('#pbLeserDatei',PDF);
    await lesen.click();
    await page.locator('h1',{hasText:'Die KI hat das Dokument gelesen'}).waitFor();
    // Noch nichts gespeichert, nur gelesen.
    assert.equal((await db(page)).office_produkte.length,4);
    const anfrage=await page.evaluate(()=>window.__fake.anfragen[0]);
    assert.equal(anfrage.name,'office-produkt-ai');
    assert.equal(anfrage.body.action,'lesen');
    assert.equal(anfrage.body.kategorie,'bodenbelag');
    assert.equal(anfrage.body.attachments.length,1);
    assert.equal(anfrage.body.attachments[0].name,'Datenblatt Diele.pdf');
    assert.equal(anfrage.body.attachments[0].size,PDF.buffer.length);
    assert.ok(anfrage.body.attachments[0].data.startsWith('data:application/pdf;base64,'));
    // Vier Angaben mit Seite; eine passt nicht und wird abgewählt.
    assert.equal(await page.locator('.pb-merkmal-liste .pb-merkmal').count(),4);
    assert.equal(await page.locator('.pb-merkmal-liste [data-zeige-seite="2"]').count(),2);
    await page.uncheck('#mk3');
    assert.match(await page.locator('.pb-fehlt-box').textContent(),/Rutschhemmung · Emissionen/);
    assert.equal(await page.inputValue('[name="pr_betrag_0"]'),'62,5');
    assert.match(await page.locator('.pb-preiszeile').textContent(),/S\. 4 · Sortierung Natur/);
    // Zuordnung: Name korrigieren; Projekte nur, wo die Person im Team ist und das Projekt aktiv.
    assert.equal(await page.inputValue('[name="name"]'),'Landhausdiele Eiche 15 mm');
    await page.fill('[name="name"]','Landhausdiele Eiche 15 mm, geölt');
    assert.deepEqual(await page.locator('[name="projekt"] option').allTextContents(),['kein Projekt','T-01 · Testhaus']);
    const ids=await page.evaluate(()=>({P1:window.__fake.P1,UID:window.__fake.UID}));
    await page.selectOption('[name="projekt"]',ids.P1);
    assert.equal(await page.inputValue('[name="code"]'),'BO-02','nächster freier Code im Projekt');
    await foto(page,'2-pruefen');
    await page.click('#pbPruefen button[type="submit"]');
    await page.waitForURL(/produktbibliothek\.html\?id=/);
    await page.locator('h1',{hasText:'Landhausdiele Eiche 15 mm, geölt'}).waitFor();
    const d=await db(page);
    const neu=d.office_produkte.find(p=>p.name==='Landhausdiele Eiche 15 mm, geölt');
    assert.equal(neu.status,'geprueft');
    assert.equal(neu.geprueft_von,ids.UID);
    assert.equal(neu.familie,'Parkett, vollflächig geklebt');
    assert.deepEqual(neu.merkmale.map(m=>m.feld),['Format','Stärke','Brandverhalten']);
    assert.deepEqual(neu.fehlend,['Rutschhemmung','Emissionen']);
    const dok=d.office_produkt_dokumente.find(x=>x.produkt_id===neu.id);
    assert.match(dok.storage_path,new RegExp('^'+ids.UID+'/'+neu.id+'/[0-9a-f-]{36}\\.pdf$'));
    assert.equal(dok.art,'datenblatt');assert.equal(dok.seiten,4);assert.ok(dok.gelesen_am);
    assert.ok(d.__dateien[dok.storage_path],'die Datei liegt im Speicher');
    assert.ok(neu.merkmale.every(m=>m.dokument_id===dok.id),'jede Angabe verweist auf das Datenblatt');
    const preis=d.office_produkt_preise.find(x=>x.produkt_id===neu.id);
    assert.deepEqual({art:preis.art,betrag:preis.betrag,einheit:preis.einheit,stand:preis.stand,seite:preis.seite,dokument_id:preis.dokument_id,
      quelle:preis.quelle,kommentar:preis.kommentar},
      {art:'listenpreis_material',betrag:62.5,einheit:'m²',stand:'2026-01-01',seite:4,dokument_id:dok.id,
        quelle:'Datenblatt Diele.pdf',kommentar:'Sortierung Natur, 1900 × 190 mm'});
    assert.match(await page.locator('.pb-tabelle tr',{hasText:'Listenpreis Material'}).textContent(),/Datenblatt Diele\.pdf S\. 4(?! ·? ?S\.)/,'die Seite steht einmal');
    assert.equal(await page.locator('.pb-preise .pb-seite',{hasText:'S. 4'}).count(),1,'und öffnet das Datenblatt dort');
    const v=d.office_produkt_verwendungen.find(x=>x.produkt_id===neu.id);
    assert.equal(v.projekt_id,ids.P1);assert.equal(v.code,'BO-02');
    // Produktblatt: Seiten, was fehlt, Listenpreis mit Hinweis, Preise der Familie, Verwendung mit Stand.
    assert.equal(await page.locator('.pb-merkmale [data-seite="2"]').count(),2);
    assert.match(await page.locator('.pb-fehlt').textContent(),/Nicht im Datenblatt: Rutschhemmung · Emissionen/);
    const preise=await page.locator('.pb-main').textContent();
    assert.match(preise,/Listenpreis Material/);
    assert.match(preise,/Ein Listenpreis ist kein eingebauter Preis/);
    assert.match(preise,/Preise der Familie «Parkett, vollflächig geklebt»/);
    assert.match(preise,/seit 2022 unverändert übernommen/,'die eigenen Preise ersetzen nicht den Blick auf die Familie');
    assert.equal(await page.locator('select[data-status]').count(),1);
    await foto(page,'3-produktblatt');
    // «S. 2» öffnet das Datenblatt auf Seite 2.
    const [fenster]=await Promise.all([page.waitForEvent('popup'),page.locator('.pb-merkmale [data-seite="2"]').first().click()]);
    await fenster.waitForURL(/#page=2$/);
    await fenster.close();
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Karte: ein Klick irgendwo öffnet das Produktblatt; Knöpfe, markierter Text und Strg+Klick bleiben, wie sie sind',async()=>{
  // Gari (01.12.2026): bisher öffnete nur der Name das Produktblatt; ein Klick auf die Karte soll genügen.
  const {ctx,page,fehler}=await oeffne();
  try{
    const k=karte(page,'Kalkstein, geschliffen');
    await k.waitFor();
    assert.equal(await k.evaluate(e=>getComputedStyle(e).cursor),'pointer');
    // «Zu Projekt» bleibt der Dialog, kein Produktblatt.
    await k.locator('[data-zu-projekt]').click();
    await page.locator('#pbDialog h2',{hasText:'Zu Projekt'}).waitFor();
    assert.doesNotMatch(page.url(),/[?&]id=/);
    await page.locator('#pbDialog button[value="abbrechen"]').click();
    await page.waitForFunction(()=>!document.getElementById('pbDialog').open);
    // Text markieren (ziehen) öffnet nichts.
    const box=await k.locator('.pb-preis').boundingBox();
    await page.mouse.move(box.x+2,box.y+box.height/2);await page.mouse.down();
    await page.mouse.move(box.x+box.width-2,box.y+box.height/2,{steps:6});await page.mouse.up();
    assert.ok((await page.evaluate(()=>String(getSelection()).trim())).length>0,'Text markiert');
    await page.waitForTimeout(200);
    assert.doesNotMatch(page.url(),/[?&]id=/);
    await page.evaluate(()=>getSelection().removeAllRanges());
    // Strg+Klick: das Produktblatt in einem neuen Tab, diese Seite bleibt.
    const [neu]=await Promise.all([ctx.waitForEvent('page'),k.locator('.meta').first().click({modifiers:['Control']})]);
    await neu.waitForURL(/produktbibliothek\.html\?id=/);
    await neu.close();
    assert.doesNotMatch(page.url(),/[?&]id=/);
    // Ein Klick auf die Karte, nicht auf den Namen: das Produktblatt.
    await Promise.all([page.waitForURL(/produktbibliothek\.html\?id=/),k.locator('.pb-preis').click()]);
    await page.locator('h1',{hasText:'Kalkstein, geschliffen'}).waitFor();
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Zu Projekt, Preis eintragen, Stand ändern und Entfernen nur nach Rückfrage',async()=>{
  const {ctx,page,fehler}=await oeffne();
  try{
    const ids=await page.evaluate(()=>({P1:window.__fake.P1,S1:window.__fake.S1,D1:window.__fake.D1}));
    await karte(page,'Heizestrich, schwimmend').locator('[data-zu-projekt]').click();
    const dlg=page.locator('#pbDialog');
    await dlg.locator('h2',{hasText:'Zu Projekt'}).waitFor();
    assert.deepEqual(await dlg.locator('[name="projekt"] option').allTextContents(),['T-01 · Testhaus']);
    assert.equal(await dlg.locator('[name="code"]').inputValue(),'BO-02');
    assert.equal(await dlg.locator('[name="raeume"], [name="menge"], [name="status"]').count(),0,'Zu Projekt wählt nur aus');
    await dlg.locator('[name="code"]').fill('BO-01');
    await dlg.locator('button[value="speichern"]').click();
    await dlg.locator('[data-dialog-fehler]',{hasText:'Diesen Code gibt es im Projekt schon.'}).waitFor();
    await dlg.locator('[name="code"]').fill('bo-03');
    await dlg.locator('[name="notiz"]').fill('Variante Wohnen');
    await dlg.locator('button[value="speichern"]').click();
    await page.locator('.pb-banner.info',{hasText:'Zum Projekt hinzugefügt: T-01 · Testhaus · BO-03.'}).waitFor();
    assert.match(await karte(page,'Heizestrich, schwimmend').locator('.pb-verwendung').textContent(),/Testhaus · BO-03 · vorgeschlagen/);
    const v=(await db(page)).office_produkt_verwendungen.find(x=>x.code==='BO-03');
    assert.equal(v.projekt_id,ids.P1);assert.equal(v.notiz,'Variante Wohnen');assert.equal(v.status,'vorgeschlagen');

    await page.goto(adresse('produktbibliothek.html?id='+ids.S1));
    await page.locator('h1',{hasText:'Kalkstein, geschliffen'}).waitFor();
    // Foto: erscheint als Musterfläche der Karte.
    await page.setInputFiles('[data-foto]',{name:'Muster.png',mimeType:'image/png',buffer:Buffer.from('89504e470d0a1a0a0000000d4948445200000001000000010806000000','hex')});
    await page.locator('.pb-banner.info',{hasText:'Hochgeladen: Muster.png.'}).waitFor();
    assert.equal((await db(page)).office_produkt_dokumente.filter(d=>d.produkt_id===ids.S1&&d.art==='bild').length,1);
    assert.equal(await page.locator('.pb-swatch.gross img').count(),1);
    assert.match(await page.locator('.pb-side label.btn').first().textContent(),/Weiteres Foto/);
    // Preis eintragen: deutsche Zahl, Tippfehler wird abgefangen.
    await page.click('[data-preis-neu]');
    await dlg.locator('[name="art"]').selectOption('angebot_eingebaut');
    await dlg.locator('[name="betrag"]').fill('abc');
    await dlg.locator('button[value="speichern"]').click();
    await dlg.locator('[data-dialog-fehler]',{hasText:'Bitte Betrag, Menge und KG als Zahl angeben.'}).waitFor();
    await dlg.locator('[name="betrag"]').fill('1.234,50');
    await dlg.locator('[name="kg"]').fill('353');
    await dlg.locator('[name="quelle"]').fill('Angebot Test, Pos. 3');
    await dlg.locator('button[value="speichern"]').click();
    await page.locator('.pb-banner.info',{hasText:'Preis eingetragen.'}).waitFor();
    const angebot=(await db(page)).office_produkt_preise.find(x=>x.art==='angebot_eingebaut');
    assert.equal(angebot.betrag,1234.5);assert.equal(angebot.kg,'353');assert.equal(angebot.produkt_id,ids.S1);
    // Dokument entfernen: Rückfrage mit «Entfernen».
    await page.locator('[data-dok-weg="'+ids.D1+'"]').click();
    await dlg.locator('button[value="ja"]').click();
    await page.waitForFunction(id=>!window.__fake.db.office_produkt_dokumente.some(d=>d.id===id),ids.D1);
    assert.ok(!Object.keys((await db(page)).__dateien).some(p=>p.includes('b1111111-1111')),'die Datei ist auch aus dem Speicher entfernt');
    // Danach Esc beim Entfernen eines Preises: das alte «ja» zählt nicht.
    const zeile=page.locator('.pb-tabelle tr',{hasText:'1.234,5'});
    await zeile.locator('[data-preis-weg]').click();
    await dlg.locator('h2',{hasText:'Preis entfernen?'}).waitFor();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
    assert.ok((await db(page)).office_produkt_preise.some(x=>x.id===angebot.id),'Esc hat den Preis nicht entfernt');
    await page.locator('.pb-tabelle tr',{hasText:'1.234,5'}).locator('[data-preis-weg]').click();
    await dlg.locator('button[value="ja"]').click();
    await page.waitForFunction(id=>!window.__fake.db.office_produkt_preise.some(x=>x.id===id),angebot.id);
    // Stand der Bemusterung ändert das Projektteam.
    await page.locator('select[data-status]').selectOption('freigegeben');
    await page.locator('.pb-banner.info',{hasText:'Stand geändert: freigegeben.'}).waitFor();
    assert.equal((await db(page)).office_produkt_verwendungen.find(x=>x.code==='BO-01').status,'freigegeben');
    // Archivieren mit Rückfrage; danach geht es in die Liste, und der Eintrag steht nur im Archiv.
    await page.click('[data-archivieren]');
    await dlg.locator('button[value="ja"]').click();
    await page.locator('.pb-ansage',{hasText:'«Kalkstein, geschliffen» ist im Archiv.'}).waitFor();
    assert.match(page.url(),/produktbibliothek\.html\?kategorie=bodenbelag$/);assert.equal(await karte(page,'Kalkstein, geschliffen').count(),0);
    assert.equal((await db(page)).office_produkte.find(x=>x.id===ids.S1).archiviert,true);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Von Hand: Leistung im Bestand anlegen, dann als geprüft markieren',async()=>{
  const {ctx,page,fehler}=await oeffne('produktbibliothek.html?neu=hand');
  try{
    await page.selectOption('[name="typ"]','leistung');
    await page.fill('[name="name"]','Bestandsboden abschleifen und ölen');
    await page.fill('[name="familie"]','Parkett, Bestand');
    await page.check('[name="bestand"]');
    await page.fill('#mf0','Fläche');await page.fill('#mw0','ca. 120 m²');await page.check('#mk0');
    await page.click('#pbFormular button[type="submit"]');
    await page.waitForURL(/produktbibliothek\.html\?id=/);
    await page.locator('.kicker',{hasText:'Leistung · Bodenbelag · Bestand'}).waitFor();
    let e=(await db(page)).office_produkte.find(x=>x.name==='Bestandsboden abschleifen und ölen');
    assert.equal(e.typ,'leistung');assert.equal(e.bestand,true);assert.equal(e.status,'entwurf');
    assert.deepEqual(e.merkmale.map(m=>[m.feld,m.wert]),[['Fläche','ca. 120 m²']]);
    await page.click('a[href*="bearbeiten="]');
    await page.locator('h1',{hasText:'Eintrag bearbeiten'}).waitFor();
    await page.selectOption('[name="status"]','geprueft');
    await page.click('#pbFormular button[type="submit"]');
    await page.waitForURL(/produktbibliothek\.html\?id=/);
    await page.locator('.pb-intro',{hasText:'geprüft am'}).waitFor();
    e=(await db(page)).office_produkte.find(x=>x.id===e.id);
    assert.equal(e.status,'geprueft');assert.ok(e.geprueft_am);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Leser nicht erreichbar: klare Meldung, das Dokument kommt trotzdem von Hand dazu',async()=>{
  const {ctx,page,fehler}=await oeffne('produktbibliothek.html?neu=datenblatt');
  try{
    await page.evaluate(()=>{window.__fake.leser=()=>({data:null,error:{message:'Edge Function returned a non-2xx status code',
      context:new Response(JSON.stringify({error:'ai_timeout_or_network'}),{status:504,headers:{'content-type':'application/json'}})}})});
    await page.setInputFiles('#pbLeserDatei',PDF);
    await page.click('[data-lesen]');
    await page.locator('.pb-banner.warn',{hasText:'Der Leser hat nicht rechtzeitig geantwortet. Sie können das Dokument trotzdem von Hand übernehmen.'}).waitFor();
    assert.equal(await page.locator('[data-ohne-lesen]').isDisabled(),false);
    await page.click('[data-ohne-lesen]');
    await page.locator('h1',{hasText:'Dokument von Hand übernehmen'}).waitFor();
    await page.fill('[name="name"]','Diele ohne Lesung');
    await page.click('#pbPruefen button[type="submit"]');
    await page.waitForURL(/produktbibliothek\.html\?id=/);
    const d=await db(page),e=d.office_produkte.find(x=>x.name==='Diele ohne Lesung');
    const dok=d.office_produkt_dokumente.find(x=>x.produkt_id===e.id);
    assert.equal(dok.gelesen_am,null);
    // Nachträglich lesen lassen: neue Angaben kommen zum Eintrag dazu.
    await page.evaluate(()=>{window.__fake.leser=null});
    await page.click('[data-dok-lesen="'+dok.id+'"]');
    await page.locator('h1',{hasText:'Die KI hat das Dokument gelesen'}).waitFor();
    assert.equal(await page.locator('[name="name"]').count(),0,'beim Nachlesen bleibt der Eintrag, wie er ist');
    await page.click('#pbPruefen button[type="submit"]');
    await page.waitForURL(/produktbibliothek\.html\?id=/);
    const d2=await db(page),e2=d2.office_produkte.find(x=>x.id===e.id);
    assert.equal(e2.name,'Diele ohne Lesung');
    assert.ok(e2.merkmale.some(m=>m.feld==='Format'&&m.dokument_id===dok.id));
    assert.ok(d2.office_produkt_dokumente.find(x=>x.id===dok.id).gelesen_am);
    assert.equal(d2.office_produkt_dokumente.filter(x=>x.produkt_id===e.id).length,1,'kein zweites Dokument');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('iPhone: Bibliothek, Produktblatt und Prüfen ohne Querscrollen',async()=>{
  const {ctx,page,fehler}=await oeffne('produktbibliothek.html',{width:390,height:844});
  try{
    assert.ok(await ohneQuerscrollen(page),'Bibliothek scrollt quer');
    await foto(page,'4-iphone-bibliothek');
    const S1=await page.evaluate(()=>window.__fake.S1);
    await page.goto(adresse('produktbibliothek.html?id='+S1));
    await page.locator('h1',{hasText:'Kalkstein, geschliffen'}).waitFor();
    assert.ok(await ohneQuerscrollen(page),'Produktblatt scrollt quer');
    await page.goto(adresse('produktbibliothek.html?neu=datenblatt'));
    await page.setInputFiles('#pbLeserDatei',PDF);
    await page.click('[data-lesen]');
    await page.locator('h1',{hasText:'Die KI hat das Dokument gelesen'}).waitFor();
    assert.ok(await ohneQuerscrollen(page),'Prüfen scrollt quer');
    await foto(page,'5-iphone-pruefen');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

// ---------- Unterlagen hochladen (01.12.2026) ----------
// pdf.js kommt im Büro vom CDN; hier aus dem lokal installierten Paket, sonst wird der Test übersprungen.
let pdfjsOrdner='';
try{pdfjsOrdner=path.join(path.dirname(createRequire(import.meta.url).resolve('pdfjs-dist/package.json')),'legacy','build')}catch{}
if(pdfjsOrdner&&!fs.existsSync(path.join(pdfjsOrdner,'pdf.min.mjs')))pdfjsOrdner='';
// Ein kleines PDF ohne Bibliothek: je Seite ein Text und auf Wunsch ein eingebettetes Bild an [x, y, Breite, Höhe] (pt).
// «polster» macht die Datei größer als 8 MB, damit die KI den Text der Seiten bekommt statt der Datei.
// Ein Raster für ein Bild im PDF: f(x,y) → [r,g,b].
const raster=(w,h,f)=>({w,h,hex:Array.from({length:w*h},(_,i)=>f(i%w,Math.floor(i/w)).map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')).join('')+'>'});
const VIERFARBEN={w:2,h:2,hex:'C0503C3C78B4DCB43CB4B4B4>'};
function testPdf(seiten,polster=0){
  const teile=['%PDF-1.4\n'],offs=[];
  const obj=(nr,inhalt)=>{offs[nr]=Buffer.byteLength(teile.join(''),'latin1');teile.push(nr+' 0 obj\n'+inhalt+'\nendobj\n')};
  let next=3;const bilder=s=>s.bilder||(s.bild?[{ort:s.bild}]:[]),plan=seiten.map(s=>({seite:next++,inhalt:next++,bilder:bilder(s).map(b=>({...b,nr:next++}))}));
  const font=next++,fuell=polster?next++:null;
  obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
  obj(2,'<< /Type /Pages /Kids ['+plan.map(x=>x.seite+' 0 R').join(' ')+'] /Count '+plan.length+' >>');
  seiten.forEach((s,i)=>{const x=plan[i];
    obj(x.seite,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 '+font+' 0 R >>'+(x.bilder.length?' /XObject << '+x.bilder.map((b,j)=>'/Im'+(j+1)+' '+b.nr+' 0 R').join(' ')+' >>':'')+' >> /Contents '+x.inhalt+' 0 R >>');
    const text='BT /F1 14 Tf 50 800 Td ('+s.text+') Tj ET'+x.bilder.map((b,j)=>'\nq '+b.ort[2]+' 0 0 '+b.ort[3]+' '+b.ort[0]+' '+b.ort[1]+' cm /Im'+(j+1)+' Do Q').join('');
    obj(x.inhalt,'<< /Length '+text.length+' >>\nstream\n'+text+'\nendstream');
    for(const b of x.bilder){const {w,h,hex}=b.inhalt||VIERFARBEN;obj(b.nr,'<< /Type /XObject /Subtype /Image /Width '+w+' /Height '+h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /ASCIIHexDecode /Length '+hex.length+' >>\nstream\n'+hex+'\nendstream')}
  });
  obj(font,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  if(fuell)obj(fuell,'<< /Length '+polster+' >>\nstream\n'+' '.repeat(polster)+'\nendstream');
  const xref=Buffer.byteLength(teile.join(''),'latin1');
  teile.push('xref\n0 '+next+'\n0000000000 65535 f \n'+Array.from({length:next-1},(_,i)=>String(offs[i+1]).padStart(10,'0')+' 00000 n \n').join('')+
    'trailer\n<< /Size '+next+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
  return Buffer.from(teile.join(''),'latin1');
}
const DATENBLATT={name:'Datenblatt GGU.pdf',mimeType:'application/pdf',buffer:testPdf([{text:'Schwingfenster GGU 0066',bild:[100,400,300,200]},{text:'Technische Daten Uw-Wert'}])};
const PREISLISTE={name:'Preisliste 2026.pdf',mimeType:'application/pdf',buffer:testPdf([{text:'Preisliste 2026 GGU 0066 Lichtkuppel F100'}])};
const PROSPEKT={name:'Prospekt gross.pdf',mimeType:'application/pdf',buffer:testPdf([{text:'Prospekt Dachfenster Uebersicht'}],8.5*1024*1024)};

async function oeffneMitPdf(ziel){
  const ctx=await browser.newContext({viewport:{width:1440,height:1000},deviceScaleFactor:1});
  const page=await ctx.newPage();
  const fehler=[];
  page.on('pageerror',e=>fehler.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/cdn\.jsdelivr\.net\/npm\/pdfjs-dist@[^/]+\/legacy\/build\/(pdf(\.worker)?\.min\.mjs)/,async r=>{
    const datei=/build\/(.*)$/.exec(r.request().url())[1];
    await r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(path.join(pdfjsOrdner,datei))});
  });
  await page.route(/supabase\.co/,r=>r.abort());
  await page.goto(adresse(ziel));
  await page.locator('h1').waitFor();
  return {ctx,page,fehler};
}
// Die KI ist ersetzt: was sie aus jeder Unterlage liest und wie sie ordnet. Die Seiten stehen dabei, wie im Büro.
function leserImTest(vorhandenId){
  const produkt=(name,mehr)=>({name,hersteller:'Fenster AG',serie:'',kategorie:'fenster_tueren',familie:'',beschreibung:'',farbe:'',
    merkmale:[],fehlend:[],preise:[],bild_seiten:[],...mehr});
  return {vorhandenId,lesen:{
    'Datenblatt GGU.pdf':{erkannt:true,text:'Datenblatt eines Schwingfensters.',dokument_art:'datenblatt',seiten:2,ist_produktfoto:false,produkte:[
      produkt('Schwingfenster GGU 0066',{serie:'GGU',familie:'Dachflächenfenster',beschreibung:'Holz-Kunststoff, Schwingflügel',
        merkmale:[{feld:'Uw-Wert',wert:'1,0 W/(m²K)',seite:2},{feld:'Abmessungen',wert:'78 × 140 cm',seite:1}],fehlend:['Preis','Schallschutz'],bild_seiten:[1]})]},
    'Preisliste 2026.pdf':{erkannt:true,text:'Preisliste 2026, nur Material.',dokument_art:'preisliste',seiten:1,ist_produktfoto:false,produkte:[
      produkt('GGU 0066',{serie:'GGU',merkmale:[{feld:'Schallschutz',wert:'35 dB',seite:1}],
        preise:[{art:'listenpreis_material',betrag:712.5,einheit:'St',stand:'2026-03-01',seite:1,bezug:'MK08'}]}),
      produkt('Lichtkuppel Flach F100',{merkmale:[{feld:'Uw-Wert',wert:'1,2 W/(m²K)',seite:1}],
        preise:[{art:'listenpreis_material',betrag:455,einheit:'St',stand:'2026-03-01',seite:1,bezug:'100 × 100 cm'}]})]},
    'Prospekt gross.pdf':{erkannt:false,text:'Ein Überblick ohne einzelnes Produkt.',dokument_art:'sonstiges',seiten:1,ist_produktfoto:false,produkte:[]}}};
}

test('Unterlagen: mehrere Dateien, die KI ordnet, Foto aus dem PDF, vorhandener Eintrag wird ergänzt; gespeichert erst danach',async t=>{
  if(!pdfjsOrdner){t.skip('pdfjs-dist nicht installiert');return}
  const {ctx,page,fehler}=await oeffneMitPdf('produktbibliothek.html');
  try{
    // Ein vorhandenes Produkt und eine alte Kostenberechnung mit einem Dachfenster (für die Kennwerte).
    const ids=await page.evaluate(()=>{
      const f=window.__fake,id='e5555555-5555-4555-8555-555555555555',jetzt=new Date().toISOString();
      f.db.office_produkte.push({id,typ:'produkt',kategorie:'fenster_tueren',name:'Lichtkuppel Flach F100',hersteller:'Fenster AG',serie:null,familie:'Lichtkuppel',
        beschreibung:null,merkmale:[{feld:'Uw-Wert',wert:'1,5 W/(m²K)',seite:1,dokument_id:null}],fehlend:['Schallschutz'],farbe:null,quelle_url:null,bestand:false,
        status:'geprueft',archiviert:false,created_by:f.UID,created_at:jetzt,updated_at:jetzt});
      f.db.office_kosten_instances=[{id:'k1',project_number:'T-09',project_name:'Altes Haus',is_archived:true,state:{schema:'tba.office.kostenberechnung.v1',ustProzent:'19',
        kostenstand:'2026-Q3',indizes:[],katalog:[{kg:'360',titel:'G36'},{kg:'362',titel:'G362'}],elemente:[],gruppen:{},bezug:{},regionalfaktor:{wert:''},zuschlag:{wert:''},
        archiv:{reifegrad:'berechnung',stand:'2026-09-01',dokumentKurz:'Prognose',massnahme:'Neubau'},
        positionen:[{id:'p1',kg:'362',titel:'Dachfenster F0, 2mx1m',modus:'menge',menge:'3',einheit:'St',mengenquelle:{art:'manuell'},
          kennwert:{art:'angebot',wert:'4200',kostenstand:'',fundstelle:'Zeile 9'},archivZeile:9}]}}];
      f.sichern();return {vorhanden:id,P1:f.P1,UID:f.UID};
    });
    await page.goto(adresse('produktbibliothek.html?neu=unterlagen'));
    await page.locator('h1',{hasText:'Unterlagen hochladen'}).waitFor();
    const start=page.locator('[data-import-start]');
    assert.equal(await start.isDisabled(),true);
    await page.evaluate(plan=>{
      window.__fake.leser=(name,body)=>{
        if(body.action==='ordnen')return {data:{version:'office-produkt-ai-v2',authority:'none',model:'test',result:{text:'Datenblatt und Preisliste zeigen dasselbe Fenster; die Lichtkuppel steht schon in der Bibliothek.',
          gruppen:[{quellen:['D1P1','D2P1'],dateien:[],vorhanden_id:null,name:'Schwingfenster GGU 0066',hersteller:'Fenster AG',serie:'GGU',kategorie:'fenster_tueren',
            familie:'Dachflächenfenster',beschreibung:'Holz-Kunststoff, Schwingflügel',grund:'Datenblatt und Preisliste nennen dasselbe Modell.'},
            {quellen:['D2P2'],dateien:[],vorhanden_id:plan.vorhandenId,name:'Lichtkuppel Flach F100',hersteller:'Fenster AG',serie:'',kategorie:'fenster_tueren',
            familie:'Lichtkuppel',beschreibung:'',grund:'Steht schon in der Bibliothek.'}]}},error:null};
        const datei=body.attachments?.[0]?.name||body.dateiname;
        return {data:{version:'office-produkt-ai-v2',authority:'none',model:'test',quelle:datei,result:plan.lesen[datei]},error:null};
      };
    },leserImTest(ids.vorhanden));
    await page.setInputFiles('#pbImportDateien',[DATENBLATT,PREISLISTE,PROSPEKT]);
    assert.equal(await page.locator('[data-dateiliste] li').count(),3);
    assert.match(await page.locator('[data-dateiliste]').textContent(),/Prospekt gross\.pdf.*Größer als 8 MB: Die KI liest den Text der Seiten/s);
    await page.selectOption('#pbImportProjekt',ids.P1);
    await start.click();
    await page.locator('h1',{hasText:'2 Produkte erkannt'}).waitFor({timeout:30000});
    // Gelesen: zwei Dateien als Datei, das große PDF als Text seiner Seiten; dann geordnet. Gespeichert ist nichts.
    const anfragen=await page.evaluate(()=>window.__fake.anfragen.map(a=>({action:a.body.action,datei:a.body.attachments?.[0]?.name||a.body.dateiname||null,
      text:a.body.seiten_text?a.body.seiten_text.map(s=>s.seite+':'+s.text).join('|'):null,anhaenge:a.body.attachments?.length||0,produkte:a.body.produkte?.map(p=>p.ref)||null,
      vorhandene:a.body.vorhandene?.map(v=>v.id)||null})));
    assert.deepEqual(anfragen.filter(a=>a.action==='lesen_v2').map(a=>a.datei).sort(),['Datenblatt GGU.pdf','Preisliste 2026.pdf','Prospekt gross.pdf']);
    const gross=anfragen.find(a=>a.datei==='Prospekt gross.pdf');
    assert.equal(gross.anhaenge,0);assert.match(gross.text,/^1:Prospekt Dachfenster Uebersicht$/);
    const ordnen=anfragen.find(a=>a.action==='ordnen');
    assert.deepEqual(ordnen.produkte,['D1P1','D2P1','D2P2']);
    assert.ok(ordnen.vorhandene.includes(ids.vorhanden),'der ähnliche Eintrag geht mit');
    let d=await db(page);
    assert.equal(d.office_produkte.length,5);assert.ok(!Object.keys(d.__dateien).some(k=>!k.includes('b1111111')),'noch keine Datei hochgeladen');
    // Karte 1: neu, Angaben mit Datei und Seite, Preis aus der Preisliste, Foto aus dem Datenblatt, Code FE-01.
    const k1=page.locator('[data-karte="k0"]'),k2=page.locator('[data-karte="k1"]');
    assert.equal(await k1.locator('[data-k="ziel"]').inputValue(),'neu');
    assert.equal(await k1.locator('[data-k="name"]').inputValue(),'Schwingfenster GGU 0066');
    assert.equal(await k1.locator('[data-k="kategorie"]').inputValue(),'fenster_tueren');
    assert.equal(await k1.locator('[data-k="familie"]').inputValue(),'Dachflächenfenster');
    assert.equal(await k1.locator('[data-k="code"]').inputValue(),'FE-01');
    const zeilen=await k1.locator('.pb-merkmal-liste .pb-import-zeile').allTextContents();
    assert.equal(zeilen.length,3);
    assert.match(zeilen[0],/Uw-Wert: 1,0 W\/\(m²K\)\s*Datenblatt GGU\.pdf · S\. 2/);
    assert.match(zeilen[2],/Schallschutz: 35 dB\s*Preisliste 2026\.pdf · S\. 1/);
    assert.match(await k1.locator('details').nth(1).textContent(),/712,50 €\/St.*Preisliste 2026\.pdf · S\. 1 · MK08/s);
    assert.ok(await k1.locator('.pb-thumb img').count()>=1,'ein Foto aus dem PDF');
    assert.equal(await k1.locator('.pb-thumb[aria-pressed="true"] img').count(),1);
    assert.match(await k1.locator('.pb-import-foto .meta').textContent(),/Aus Datenblatt GGU\.pdf · S\. 1/);
    assert.deepEqual(await k1.locator('[data-dok-art]').evaluateAll(s=>s.map(x=>x.value)),['datenblatt','preisliste']);
    assert.ok(!/Nicht in den Unterlagen/.test(await k1.textContent()),'Preis und Schallschutz stehen jetzt da');
    // Karte 2: zum vorhandenen Eintrag; der neue Uw-Wert ersetzt den alten und sagt es.
    assert.equal(await k2.locator('[data-k="ziel"]').inputValue(),ids.vorhanden);
    assert.match(await k2.textContent(),/Kommt zu «Lichtkuppel Flach F100» dazu/);
    assert.match(await k2.textContent(),/ersetzt «1,5 W\/\(m²K\)»/);
    assert.equal(await k2.locator('[data-k="code"]').inputValue(),'FE-02');
    // Das große PDF hat kein Produkt: ohne Zuordnung wird es nicht gespeichert.
    assert.match(await page.locator('section',{hasText:'Ohne Karte'}).textContent(),/Prospekt gross\.pdf/);
    await foto(page,'6-unterlagen-pruefen');
    // Auf dem iPhone ohne Querscrollen.
    await page.setViewportSize({width:390,height:844});
    assert.ok(await ohneQuerscrollen(page),'Karten prüfen scrollt quer');
    await page.setViewportSize({width:1440,height:1000});
    await page.click('[data-import-speichern]');
    await page.locator('[data-meldung]',{hasText:'2 Karten übernommen.'}).waitFor({timeout:20000});
    d=await db(page);
    const neu=d.office_produkte.find(p=>p.name==='Schwingfenster GGU 0066');
    assert.equal(neu.status,'geprueft');assert.equal(neu.kategorie,'fenster_tueren');assert.equal(neu.familie,'Dachflächenfenster');assert.equal(neu.serie,'GGU');
    const doks=d.office_produkt_dokumente.filter(x=>x.produkt_id===neu.id);
    assert.deepEqual(doks.map(x=>x.art).sort(),['bild','datenblatt','preisliste']);
    const db1=doks.find(x=>x.art==='datenblatt'),pl=doks.find(x=>x.art==='preisliste'),bild=doks.find(x=>x.art==='bild');
    assert.equal(bild.mime_type,'image/jpeg');assert.match(bild.name,/^Foto · Datenblatt GGU S\. 1\.jpg$/);
    assert.ok(d.__dateien[bild.storage_path],'das Foto liegt im Speicher');
    assert.deepEqual(neu.merkmale.map(m=>[m.feld,m.dokument_id]),[['Uw-Wert',db1.id],['Abmessungen',db1.id],['Schallschutz',pl.id]]);
    assert.deepEqual(neu.fehlend,[]);
    const preis=d.office_produkt_preise.find(x=>x.produkt_id===neu.id);
    assert.deepEqual({art:preis.art,betrag:preis.betrag,einheit:preis.einheit,seite:preis.seite,dokument_id:preis.dokument_id,quelle:preis.quelle,kommentar:preis.kommentar,projekt_id:preis.projekt_id},
      {art:'listenpreis_material',betrag:712.5,einheit:'St',seite:1,dokument_id:pl.id,quelle:'Preisliste 2026.pdf',kommentar:'MK08',projekt_id:null});
    assert.deepEqual(d.office_produkt_verwendungen.filter(v=>v.produkt_id===neu.id).map(v=>[v.projekt_id,v.code]),[[ids.P1,'FE-01']]);
    const alt=d.office_produkte.find(p=>p.id===ids.vorhanden);
    assert.equal(d.office_produkte.filter(p=>p.name==='Lichtkuppel Flach F100').length,1,'nicht doppelt angelegt');
    assert.deepEqual(alt.merkmale.map(m=>m.feld+'='+m.wert),['Uw-Wert=1,2 W/(m²K)']);
    assert.deepEqual(alt.fehlend,['Schallschutz']);
    assert.ok(d.office_produkt_preise.some(x=>x.produkt_id===alt.id&&x.betrag===455));
    assert.deepEqual(d.office_produkt_dokumente.filter(x=>x.produkt_id===alt.id).map(x=>x.art),['preisliste']);
    assert.deepEqual(d.office_produkt_verwendungen.filter(v=>v.produkt_id===alt.id).map(v=>v.code),['FE-02']);
    assert.ok(!Object.values(d.__dateien).some(x=>x.b64.length>4e6),'das große PDF ohne Karte wurde nicht gespeichert');
    // Das Produktblatt: Foto, Angaben mit Seite und die Kennwerte aus eigenen Projekten.
    await page.locator('[data-karte="k0"] a',{hasText:'Schwingfenster GGU 0066'}).click();
    await page.locator('h1',{hasText:'Schwingfenster GGU 0066'}).waitFor();
    const pool=page.locator('[data-pool]');
    await pool.locator('ul.pb-pool li').first().waitFor();
    const pt=await pool.textContent();
    assert.match(pt,/1 Wert aus 1 Kostenberechnung/);
    assert.match(pt,/4\.200 €\/St T-09 Altes Haus · KG 362 · «Dachfenster F0, 2mx1m»/);
    assert.match(pt,/Gesucht nach «Dachflächenfenster» in allen Kostengruppen/);
    assert.equal(await page.locator('.pb-swatch.gross img').count(),1,'das Foto steht auf dem Produktblatt');
    await foto(page,'7-unterlagen-produktblatt');
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Auf die Karte kommt ein Foto des Produkts: auch ein kleines, scharf; Zeichnung, Logo und ganze Seite nie von selbst',async t=>{
  if(!pdfjsOrdner){t.skip('pdfjs-dist nicht installiert');return}
  const {ctx,page,fehler}=await oeffneMitPdf('produktbibliothek.html?neu=unterlagen');
  try{
    // So sehen viele Blätter aus: ein kleines Bild über der Tabelle; nur die Tabelle; eine große Zeichnung und darunter das Foto; ein Logo in der Ecke.
    const zeichnung=raster(150,100,(x,y)=>x%30===5&&y>10&&y<90||y%35===12&&x>4&&x<140?[40,40,40]:[255,255,255]),koerper=raster(60,60,(x,y)=>Math.hypot(x-30,y-30)<22?[90+x,100+y,120]:[255,255,255]),
      logo=raster(45,45,(x,y)=>y>12&&y<32&&(x>6&&x<20||x>25&&x<39)?[255,255,255]:[215,20,30]);
    const dateien=[['Abdeckrahmen Linie.pdf',[{text:'Abdeckrahmen Linie',bild:[68,566,85,85]}]],['Wippe Linie.pdf',[{text:'Wippe Linie Ausführungen und Preise'}]],
      ['Drehschalter Linie.pdf',[{text:'Drehschalter Linie',bilder:[{ort:[60,480,450,300],inhalt:zeichnung},{ort:[60,250,180,180],inhalt:koerper}]}]],['Taster Linie.pdf',[{text:'Taster Linie',bilder:[{ort:[480,735,85,85],inhalt:logo}]}]]]
      .map(([name,seiten])=>({name,mimeType:'application/pdf',buffer:testPdf(seiten)}));
    await page.evaluate(()=>{window.__fake.leser=(name,body)=>{
      const p=n=>({name:n,hersteller:'Lichtwerk',serie:'Linie',kategorie:'schalter',familie:'Abdeckrahmen',beschreibung:'',farbe:'',merkmale:[{feld:'Farbe',wert:'Weiß',seite:1}],fehlend:[],preise:[],bild_seiten:[1]});
      const antwort=result=>({data:{version:'office-produkt-ai-v2',authority:'none',model:'test',result},error:null});
      if(body.action==='ordnen')return antwort({text:'',gruppen:body.produkte.map(x=>({quellen:[x.ref],dateien:[],vorhanden_id:null,name:x.name,hersteller:'Lichtwerk',serie:'Linie',kategorie:'schalter',familie:'Abdeckrahmen',beschreibung:'',grund:''}))});
      return antwort({erkannt:true,text:'',dokument_art:'datenblatt',seiten:1,ist_produktfoto:false,produkte:[p(body.attachments[0].name.replace('.pdf',''))]});
    }});
    await page.setInputFiles('#pbImportDateien',dateien);await page.click('[data-import-start]');
    const k=i=>page.locator('[data-karte="k'+i+'"] .pb-import-foto'),gewaehlt=i=>k(i).locator('.pb-thumb[aria-pressed="true"]').getAttribute('data-foto');
    await k(3).waitFor({timeout:20000});
    assert.deepEqual([await gewaehlt(0),await k(0).locator('.meta').textContent()],['0','Aus Abdeckrahmen Linie.pdf · S. 1']);
    const bild=await k(0).locator('.pb-swatch img').evaluate(async i=>{if(!i.complete)await new Promise(ok=>{i.onload=ok});
      const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;const x=c.getContext('2d');x.drawImage(i,0,0);
      const farbe=(a,b)=>[...x.getImageData(Math.round(c.width*a),Math.round(c.height*b),1,1).data].slice(0,3);return {groesse:[c.width,c.height],ecken:[farbe(.06,.06),farbe(.94,.94)]}});
    assert.ok(bild.groesse.every(x=>x>450&&x<=700),'aus 85 Punkten auf dem Blatt wird ein Bild, das die Karte füllt: '+bild.groesse);
    // Genau dieser Ausschnitt: oben links und unten rechts die Farben des Bildes, kein Rand der Seite.
    for(const [ist,soll] of [[bild.ecken[0],[192,80,60]],[bild.ecken[1],[180,180,180]]])assert.ok(ist.every((v,i)=>Math.abs(v-soll[i])<35),ist+' statt '+soll);
    // Nur eine Tabelle: Die Karte bleibt ohne Foto und sagt es. Die Seite steht zur Wahl, mehr nicht.
    assert.deepEqual([await gewaehlt(1),await k(1).locator('.pb-ohne-foto').textContent(),await k(1).locator('.pb-thumb img').count()],['-1','In den Unterlagen kein Foto gefunden',1]);
    await foto(page,'8-unterlagen-ohne-foto');
    await k(1).locator('[data-foto="0"]').click();assert.match(await k(1).locator('.meta').textContent(),/S\. 1 \(ganze Seite\)$/);
    await k(1).locator('[data-foto="-1"]').click();assert.equal(await gewaehlt(1),'-1');
    // Die Zeichnung ist das größte Bild der Seite und steht zur Wahl; vorn steht das Foto. Ein Logo ist gar keine Wahl.
    assert.deepEqual([await k(2).locator('.pb-thumb img').count(),await gewaehlt(2)],[2,'1']);
    assert.deepEqual([await gewaehlt(3),await k(3).locator('.pb-ohne-foto').textContent()],['-1','In den Unterlagen kein Foto gefunden']);
    await k(3).locator('[data-foto="0"]').click();assert.match(await k(3).locator('.meta').textContent(),/\(ganze Seite\)$/);await k(3).locator('[data-foto="-1"]').click();
    await page.click('[data-import-speichern]');await page.locator('[data-meldung]',{hasText:'4 Karten übernommen.'}).waitFor({timeout:20000});
    const d=await db(page),arten=n=>{const p=d.office_produkte.find(x=>x.name===n);return d.office_produkt_dokumente.filter(x=>x.produkt_id===p.id).map(x=>x.art).sort()};
    assert.deepEqual(['Abdeckrahmen Linie','Wippe Linie','Drehschalter Linie','Taster Linie'].map(arten),[['bild','datenblatt'],['datenblatt'],['bild','datenblatt'],['datenblatt']]);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
