// Produktbibliothek · Unterlagen hochladen (01.12.2026): wie Dateien gelesen werden, wo Fotos auf einer PDF-Seite liegen,
// wie gelesene Produkte zu Karten werden (jede Angabe mit Datei und Seite), was die Funktion annimmt und zurückgibt, und
// dass die Seite nichts ohne Prüfung speichert. Erfundene Hersteller und Produkte.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import * as core from '../supabase/functions/office-produkt-ai/core.mjs';

const require=createRequire(import.meta.url);
const K=require('../produktbibliothek-import.js');
const R=require('../kosten-rechnen.js'),P=require('../kosten-pool.js');
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const OPS={save:10,restore:11,transform:12,paintFormXObjectBegin:74,paintFormXObjectEnd:75,beginGroup:76,endGroup:77,
  paintImageMaskXObject:83,paintImageXObject:85,paintInlineImageXObject:86,paintImageXObjectRepeat:88};

test('Dateien: bis 8 MB als Datei, größeres PDF als Text der Seiten, großes Bild verkleinert, anderes nicht',()=>{
  assert.equal(K.dateiPlan({type:'application/pdf',size:2e6}).art,'datei');
  assert.equal(K.dateiPlan({type:'application/pdf',size:12e6}).art,'text');
  assert.equal(K.dateiPlan({type:'image/jpeg',size:9e6}).art,'verkleinern');
  assert.equal(K.dateiPlan({type:'application/pdf',size:30e6}).art,'nein');
  assert.equal(K.dateiPlan({type:'application/zip',size:1e3}).art,'nein');
  assert.equal(K.dateiPlan({type:'image/png',size:0}).art,'nein');
  const lang='x'.repeat(5000);
  const t=K.seitenText([{seite:1,text:'  Seite   eins '},{seite:2,text:''},{seite:'x',text:'a'},...Array.from({length:30},(_,i)=>({seite:i+3,text:lang}))]);
  assert.deepEqual(t[0],{seite:1,text:'Seite eins'});
  assert.equal(t.some(x=>x.seite===2),false,'leere Seiten fallen weg');
  assert.ok(t.reduce((s,x)=>s+x.text.length,0)<=120000,'höchstens 120 000 Zeichen');
});

test('Fotos: Bilder der Seite aus Matrix und Einheitsquadrat, Formulare und Gruppen, keine Masken; groß genug und je eines',()=>{
  // Seite 600 × 800 pt, Ansicht doppelt und gespiegelt wie bei pdf.js (y nach unten).
  const ansicht=[2,0,0,-2,0,1600];
  const fn=[OPS.save,OPS.transform,OPS.paintImageXObject,OPS.restore,
    OPS.paintFormXObjectBegin,OPS.save,OPS.transform,OPS.paintImageXObject,OPS.restore,OPS.paintFormXObjectEnd,
    OPS.save,OPS.transform,OPS.paintImageMaskXObject,OPS.restore,
    OPS.save,OPS.transform,OPS.paintInlineImageXObject,OPS.restore];
  const args=[null,[300,0,0,200,100,400],['img1',10,10],null,
    [[1,0,0,1,50,0],[0,0,600,800]],null,[100,0,0,100,0,0],['img2',10,10],null,null,
    null,[400,0,0,400,0,0],[{}],null,
    null,[30,0,0,30,10,10],[{}],null];
  const boxen=K.bildBoxen(fn,args,OPS,ansicht);
  assert.deepEqual(boxen,[{x1:200,y1:400,x2:800,y2:800},{x1:100,y1:1400,x2:300,y2:1600},{x1:20,y1:1520,x2:80,y2:1580}],'die Maske zählt nicht');
  const gewaehlt=K.waehleBoxen(boxen,1200,1600);
  assert.deepEqual(gewaehlt,[{x:200,y:400,w:600,h:400,ganzeSeite:false},{x:100,y:1400,w:200,h:200,ganzeSeite:false}],'das kleine Logo fällt weg');
  // Eine ganze Seite kommt nach den kleineren, ein schmaler Streifen nie, dasselbe Bild nur einmal.
  const voll=K.waehleBoxen([{x1:0,y1:0,x2:1200,y2:1600},{x1:0,y1:0,x2:1200,y2:150},{x1:200,y1:200,x2:600,y2:600},{x1:205,y1:205,x2:600,y2:600}],1200,1600);
  assert.deepEqual(voll.map(b=>[b.w,b.h,b.ganzeSeite]),[[400,400,false],[1200,1600,true]]);
});

test('Foto, Zeichnung oder Zeichen: Auf die Karte kommt von selbst nur ein Bild, auf dem ein Körper zu sehen ist',()=>{
  // Kleine Abbilder wie auf der Seite; die Farbe je Punkt als [r, g, b] oder ein Grauwert.
  const art=(w,h,f)=>{const data=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=f(x,y);data.set([...(Array.isArray(v)?v:[v,v,v]),255],(y*w+x)*4)}return K.bildArt({data,width:w,height:h})};
  const kreis=(x,y,r)=>Math.hypot(x-80,y-60)<r,rahmen=(x,y,a,b,c,d)=>x>=a&&x<=c&&y>=b&&y<=d&&(x===a||x===c||y===b||y===d);
  assert.equal(art(160,120,(x,y)=>kreis(x,y,40)?110+Math.round(x/2+y/4):255),'foto','ein Körper mit Licht und Schatten');
  assert.equal(art(160,120,(x,y)=>x>30&&x<130&&y>20&&y<100?238+Math.round(x/16):255),'foto','ein weißes Produkt auf Weiß');
  assert.equal(art(160,120,(x,y)=>rahmen(x,y,20,20,120,100)||rahmen(x,y,40,40,100,80)||x===135&&y>20||y===110&&x<120?40:255),'zeichnung','Umrisse und Maßlinien');
  assert.equal(art(160,120,(x,y)=>x%20===10||y%20===10?215:Math.abs(y-100+x/2)<1.5?[20,120,200]:255),'zeichnung','eine Kurve im Raster');
  // Ein Zeichen: große glatte Flächen, auch wenn das Bild gespeichert ein wenig rauscht.
  const schrift=(x,y)=>y>30&&y<90&&(x>20&&x<60||x>90&&x<130);
  assert.equal(art(160,120,(x,y)=>schrift(x,y)?255:[215,20,30]),'zeichen');assert.equal(art(160,120,(x,y)=>schrift(x,y)?6+(x*7+y*3)%9:252),'zeichen');
  // Ein Muster ohne Rand, ein glattes Farbmuster auf Weiß: beides zeigt das Material.
  assert.equal(art(160,120,()=>250),'foto');assert.equal(art(160,120,(x,y)=>120+((x*13+y*7)%11)),'foto');assert.equal(art(160,120,(x,y)=>x>20&&x<140&&y>15&&y<105?[228,224,210]:255),'foto');
});

test('Fotos: Zeigt das Datenblatt sein Produkt nur klein, zählt das eine größere Bild; eine Reihe gleicher Zeichen nie',()=>{
  const q=(x,y,a,b=a)=>({x1:x,y1:y,x2:x+a,y2:y+b}),kurz=l=>K.waehleBoxen(l,1131,1600).map(b=>[b.x,b.w,b.h,b.ganzeSeite]);
  // So liegen die Bilder auf vielen Blättern von Schaltern und Armaturen: oben das Produkt, darunter je Ausführung ein winziges.
  assert.deepEqual(kurz([q(129,366,162),q(129,640,57),q(129,740,57,33),q(129,840,57,17)]),[[129,162,162,false]]);
  assert.deepEqual(kurz([q(100,1400,110),q(230,1400,110),q(360,1400,110)]),[],'Prüfzeichen nebeneinander sind kein Foto');
  assert.deepEqual(kurz([q(100,300,121,110),...[0,1,2,3].map(i=>q(260+i*110,300,97))]),[],'auch nicht, wenn eines davon ein wenig größer ist');
  assert.deepEqual(kurz([q(100,100,190,60)]),[],'ein breites Logo auch nicht');
  // Liegt unter allem eine ganzseitige Fläche, kommt das kleine Bild trotzdem zuerst.
  assert.deepEqual(kurz([q(0,0,1131,1600),q(129,366,162)]),[[129,162,162,false],[0,1131,1600,true]]);
  // In Streifen zerlegt: acht schmale Bilder Kante an Kante sind ein Foto; zwei Fotos ohne Abstand bleiben zwei.
  assert.deepEqual(kurz(Array.from({length:8},(_,i)=>q(556,583-i*67,540,67))),[[556,540,536,false]]);
  assert.deepEqual(kurz([q(100,100,300,200),q(100,300,300,200)]),[[100,300,200,false],[100,300,200,false]]);
  // Gibt es ein großes, bleiben die kleinen draußen.
  assert.deepEqual(kurz([q(97,830,900,697),q(97,200,160)]),[[97,900,697,false]]);
});

test('Fotos mit pdf.js: ein eingebettetes Bild wird an der richtigen Stelle gefunden',async t=>{
  let pdfjs,PDFLib;
  try{pdfjs=await import(require.resolve('pdfjs-dist/legacy/build/pdf.mjs'));PDFLib=require('pdf-lib')}
  catch{t.skip('pdfjs-dist oder pdf-lib nicht installiert');return}
  const doc=await PDFLib.PDFDocument.create(),seite=doc.addPage([595,842]);
  const png=await doc.embedPng(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==','base64'));
  seite.drawImage(png,{x:100,y:400,width:300,height:200});
  seite.drawImage(png,{x:50,y:50,width:20,height:20});
  const pdf=await pdfjs.getDocument({data:await doc.save(),isEvalSupported:false,verbosity:0}).promise;
  const s=await pdf.getPage(1),vp=s.getViewport({scale:2}),ops=await s.getOperatorList();
  const gewaehlt=K.waehleBoxen(K.bildBoxen(ops.fnArray,ops.argsArray,pdfjs.OPS,vp.transform),vp.width,vp.height);
  assert.deepEqual(gewaehlt,[{x:200,y:484,w:600,h:400,ganzeSeite:false}]);
  await pdf.loadingTask?.destroy?.();
});

test('Seiten mit dem Produkt: Typenbezeichnung oder die meisten Wörter des Namens',()=>{
  const seiten=[{seite:1,text:'Prospekt Dachfenster 2026'},{seite:2,text:'Schwingfenster GGU 0066 Holz-Kunststoff'},
    {seite:3,text:'Klapp-Schwingfenster GPU 0066'},{seite:4,text:'Zubehör für GGU'}];
  assert.deepEqual(K.erwaehnungsSeiten(seiten,{name:'Schwingfenster GGU 0066',serie:'GGU'}),[2]);
  assert.deepEqual(K.erwaehnungsSeiten(seiten,{name:'Klapp-Schwingfenster GPU 0066'}),[3]);
  assert.deepEqual(K.erwaehnungsSeiten(seiten,{name:''}),[]);
});

const BIB=[
  {id:'11111111-1111-4111-8111-111111111111',name:'Schwingfenster GGU 0066',hersteller:'Fenster AG',serie:'GGU',familie:'Dachflächenfenster',kategorie:'fenster_tueren',
    merkmale:[{feld:'Uw-Wert',wert:'1,3 W/(m²K)',seite:2,dokument_id:'d-alt'},{feld:'Material',wert:'Holz',seite:2}],fehlend:['Preis','Schallschutz'],archiviert:false},
  {id:'22222222-2222-4222-8222-222222222222',name:'Landhausdiele Eiche',hersteller:'Holz GmbH',kategorie:'bodenbelag',archiviert:false},
  {id:'33333333-3333-4333-8333-333333333333',name:'Schwingfenster GGU 0066',hersteller:'Andere Firma',kategorie:'fenster_tueren',archiviert:false},
  {id:'44444444-4444-4444-8444-444444444444',name:'Schwingfenster GGU 0066 alt',hersteller:'Fenster AG',kategorie:'fenster_tueren',archiviert:true}];
const GELESEN=[
  {name:'Datenblatt GGU.pdf',ergebnis:{dokument_art:'datenblatt',text:'Datenblatt',seiten:4,ist_produktfoto:false,produkte:[
    {name:'Schwingfenster GGU 0066',hersteller:'Fenster AG',serie:'GGU',kategorie:'fenster_tueren',familie:'Dachflächenfenster',beschreibung:'Holz-Kunststoff',farbe:'',
      merkmale:[{feld:'Uw-Wert',wert:'1,0 W/(m²K)',seite:2},{feld:'Abmessungen',wert:'78 × 140 cm',seite:1}],fehlend:['Preis','Schallschutz'],preise:[],bild_seiten:[1]}]}},
  {name:'Preisliste.pdf',ergebnis:{dokument_art:'preisliste',text:'Preisliste',seiten:12,ist_produktfoto:false,produkte:[
    {name:'GGU 0066',hersteller:'Fenster AG Deutschland GmbH',serie:'GGU',kategorie:'fenster_tueren',familie:'',beschreibung:'',farbe:'',
      merkmale:[{feld:'uw-wert',wert:'1,1',seite:3},{feld:'Schallschutz',wert:'35 dB',seite:3}],fehlend:[],
      preise:[{art:'listenpreis_material',betrag:712.5,einheit:'St',stand:'2026-03-01',seite:3,bezug:'MK08'},
        {art:'listenpreis_material',betrag:712.5,einheit:'St',stand:'2026-03-01',seite:3,bezug:'MK08'}],bild_seiten:[]},
    {name:'Lichtkuppel Flach F100',hersteller:'Fenster AG',serie:'',kategorie:'fenster_tueren',familie:'Lichtkuppel',beschreibung:'',farbe:'',
      merkmale:[],fehlend:['Uw-Wert'],preise:[],bild_seiten:[5]}]}},
  {name:'Foto.jpg',ergebnis:{dokument_art:'sonstiges',text:'Ein Foto eines Dachfensters.',seiten:1,ist_produktfoto:true,produkte:[]}},
  {name:'kaputt.pdf',ergebnis:null}];

test('Vorhandene Einträge: gleicher Hersteller und Typ sind ähnlich, ein anderer Hersteller nie, Archiv nicht',()=>{
  assert.ok(K.aehnlichkeit({name:'GGU 0066',hersteller:'Fenster AG Deutschland GmbH',serie:'GGU'},BIB[0])>=0.8);
  assert.equal(K.aehnlichkeit({name:'Schwingfenster GGU 0066',hersteller:'Fenster AG'},BIB[2]),0,'anderer Hersteller');
  assert.ok(K.gleicheFirma('Fenster AG','FENSTER AG Deutschland GmbH'));
  // Was viele Firmen im Namen tragen, macht zwei nicht zu einer; ohne es ist es dieselbe.
  assert.ok(!K.gleicheFirma('Ceramica Nord','Ceràmica Süd'));assert.ok(!K.gleicheFirma('Terrazzo Nord GmbH','Terrazzo-Beton GmbH'));assert.ok(K.gleicheFirma('Rubinetterie Rohrwerk','Rohrwerk'));assert.ok(K.gleicheFirma('Terrazzo-Beton GmbH','Terrazzo Beton'));
  const k=K.kandidaten(GELESEN[0].ergebnis.produkte,BIB);
  assert.deepEqual(k.map(e=>e.id),[BIB[0].id]);
});

test('Welche Firma gemeint ist: der gleiche Name vor dem ähnlichen; eine andere Website oder zwei ähnliche sind eine andere Firma',()=>{
  const bad={firma:'Lichtwerk Bad GmbH',website:'https://www.lichtwerk-bad.invalid'},moebel={firma:'LICHTWERK',website:'https://www.lichtwerk.invalid/de'},rohr={firma:'Rohrwerk Vertriebs GmbH',website:'https://rohrwerk.invalid'},alt={firma:'Badladen',archiviert:true};
  const L=[bad,moebel,rohr,alt];
  assert.equal(K.firmaZu(L,'Lichtwerk'),moebel,'gleich geschrieben, auch wenn die ähnliche zuerst steht');assert.equal(K.firmaZu(L,'Lichtwerk Bad'),bad,'ohne Rechtsform gleich');
  // Nur eine ähnliche: Sie ist es, außer die Website sagt etwas anderes. Dieselbe Firma mit .de und .com bleibt eine.
  assert.equal(K.firmaZu([bad],'Lichtwerk'),bad);assert.equal(K.firmaZu([bad],'Lichtwerk','https://lichtwerk.invalid'),null);assert.equal(K.firmaZu(L,'Rohrwerk','https://www.rohrwerk.example/de/'),rohr);
  assert.equal(K.firmaZu([{firma:'Muster',website:'https://shop.muster.co.uk'}],'Muster Armaturen','https://muster.de')?.firma,'Muster');
  assert.equal(K.firmaZu([{firma:'Rohrwerk Nord'},{firma:'Rohrwerk Süd'}],'Rohrwerk'),null,'zwei ähnliche: niemand rät');
  assert.equal(K.firmaZu(L,'Badladen'),null,'archiviert');assert.equal(K.firmaZu(L,' '),null);assert.equal(K.firmaZu(null,'Lichtwerk'),null);
});

test('Im Archiv: derselbe Name derselben Firma, auch anders geschrieben; ein anderes Modell und ein aktiver Eintrag nicht',()=>{
  const b=[{id:1,typ:'produkt',name:'Griff Oval',hersteller:'Beschlag Werk',archiviert:true},{id:2,typ:'produkt',name:'Griff Rund',hersteller:'Beschlag Werk',archiviert:false},{id:3,typ:'leistung',name:'Griff montieren',archiviert:true}];
  assert.equal(K.imArchiv({name:'griff  OVAL',hersteller:'Beschlag Werk GmbH'},b).id,1);assert.equal(K.imArchiv({name:'Griff Oval'},b).id,1);
  for(const p of [{name:'Griff Oval',hersteller:'Rohrwerk'},{name:'Griff Rund',hersteller:'Beschlag Werk'},{name:'Griff Oval 2',hersteller:'Beschlag Werk'},{name:'Griff montieren'},{name:''},null])assert.equal(K.imArchiv(p,b),null,JSON.stringify(p));
  assert.equal(K.imArchiv({name:'Griff Oval'},undefined),null);
});

test('Ordnen: Produkte mit ref, Unterlagen ohne Produkt, ähnliche Einträge; nicht Gelesenes fehlt',()=>{
  const e=K.ordnenEingabe(GELESEN,BIB);
  assert.deepEqual(e.produkte.map(p=>p.ref),['D1P1','D2P1','D2P2']);
  assert.deepEqual(e.produkte[1].preise,['712,5 €/St (MK08)','712,5 €/St (MK08)']);
  assert.deepEqual(e.produkte[0].merkmale,['Uw-Wert: 1,0 W/(m²K)','Abmessungen: 78 × 140 cm']);
  assert.deepEqual(e.dateien,[{ref:'D3',datei:'Foto.jpg',dokument_art:'sonstiges',text:'Ein Foto eines Dachfensters.'}]);
  assert.deepEqual(e.vorhandene.map(v=>v.id),[BIB[0].id]);
  // Was die Funktion annimmt: die gleiche Form, sonst 400.
  const geprueft=core.pruefeOrdnenEingabe(e);
  assert.equal(geprueft.produkte.length,3);assert.equal(geprueft.vorhandene[0].id,BIB[0].id);
  assert.throws(()=>core.pruefeOrdnenEingabe({produkte:[{ref:'x'}]}),/invalid_request/);
  assert.throws(()=>core.pruefeOrdnenEingabe({produkte:[]}),/invalid_request/);
});

test('Ohne KI: gleicher Hersteller und Name sind eine Gruppe; ein gleichnamiger Eintrag wird vorgeschlagen',()=>{
  const g=K.gruppenOhneKi(GELESEN,BIB);
  assert.deepEqual(g.map(x=>x.quellen),[['D1P1'],['D2P1'],['D2P2']]);
  assert.equal(g[0].vorhanden_id,BIB[0].id);
  assert.equal(g[1].vorhanden_id,null);
  const eins=K.gruppenOhneKi([GELESEN[0],GELESEN[2]],[]);
  assert.deepEqual(eins[0].dateien,['D2'],'das Foto gehört zur einzigen Karte');
});

test('Karte: Datenblatt vor Preisliste, jede Angabe mit Datei und Seite, Preise je einmal, fehlend ohne Vorhandenes',()=>{
  const k=K.karte({quellen:['D2P1','D1P1'],dateien:['D3'],vorhanden_id:null,name:'',hersteller:'',serie:'',kategorie:'',familie:'',beschreibung:'',grund:'gleiches Modell'},GELESEN);
  assert.equal(k.name,'Schwingfenster GGU 0066','der Name aus dem Datenblatt');
  assert.equal(k.hersteller,'Fenster AG');assert.equal(k.familie,'Dachflächenfenster');assert.equal(k.kategorie,'fenster_tueren');
  assert.deepEqual(k.merkmale,[{feld:'Uw-Wert',wert:'1,0 W/(m²K)',seite:2,datei:0},{feld:'Abmessungen',wert:'78 × 140 cm',seite:1,datei:0},
    {feld:'Schallschutz',wert:'35 dB',seite:3,datei:1}],'«uw-wert» aus der Preisliste ist dieselbe Angabe');
  assert.equal(k.preise.length,1);assert.equal(k.preise[0].datei,1);
  assert.deepEqual(k.fehlend,[],'Preis und Schallschutz stehen jetzt da');
  assert.deepEqual(k.dateien,[0,1,2]);
  assert.deepEqual(k.bildSeiten,{0:[1]});
  assert.equal(K.karte({quellen:['D9P9']},GELESEN),null);
});

test('In einen vorhandenen Eintrag: neue Angaben dazu, gleicher Name ersetzt (und wird genannt); Codes je Projekt',()=>{
  const m=K.merkmaleMischen(BIB[0].merkmale,[{feld:'uw-wert',wert:'1,0 W/(m²K)',seite:2},{feld:'Schallschutz',wert:'35 dB',seite:3},{feld:'Material',wert:'Holz'}]);
  assert.deepEqual(m.liste.map(x=>x.feld+'='+x.wert),['uw-wert=1,0 W/(m²K)','Material=Holz','Schallschutz=35 dB']);
  assert.deepEqual(m.ersetzt,[{feld:'uw-wert',alt:'1,3 W/(m²K)',neu:'1,0 W/(m²K)'}]);
  assert.equal(K.naechsterFreierCode('FE',new Set(['FE-01','FE-02'])),'FE-03');
  assert.equal(K.naechsterFreierCode('',new Set()),'SO-01');
});

test('Lieferbarkeit: Auslaufmodell, Restbestand oder «klären» ist ein Hinweis; eine Lieferzeit, eine gute Nachricht oder nichts ist keiner',()=>{
  const m=(feld,wert)=>K.lieferbarkeit([{feld:'Material',wert:'Stahl'},{feld,wert}]);
  for(const w of ['Auslaufmodell','nur, solange der Vorrat reicht (02.01.2027)','nicht mehr in der Liste, vor der Auswahl klären','Seite verschwunden; vor der Auswahl klären'])assert.equal(m('Lieferbarkeit',w),w);
  assert.equal(m('Lieferbar',' Restbestand '),'Restbestand');
  for(const [f,w] of [['Lieferzeit','nur noch 5 Werktage, solange der Vorrat reicht'],['Lieferbarkeit','ab Lager, großer Vorrat'],['Lieferumfang','Auslaufgarnitur, nicht mehr als zwei Teile'],['Lieferbarkeit','']])assert.equal(m(f,w),'',f+': '+w);
  assert.equal(K.lieferbarkeit(null),'');assert.equal(K.lieferbarkeit([null,{}]),'');
  const url='https://www.rohrwerk.example/kiesel',s={url,stand:'weg',weg_male:2,weg_seit:'2026-12-31T23:30:00Z',stimmt_am:null};
  assert.equal(K.linkWeg(s,url),'Der Link zum Hersteller führt nicht mehr zu diesem Produkt, bemerkt am 01.01.2027.','der Tag in Berlin');assert.equal(K.linkWeg({...s,weg_seit:null},url),'Der Link zum Hersteller führt nicht mehr zu diesem Produkt.');
  for(const nein of [undefined,{...s,weg_male:1},{...s,stand:'offen',weg_male:0},{...s,stimmt_am:'2027-01-02T08:00:00Z'},{...s,url:url+'/alt'}])assert.equal(K.linkWeg(nein,url),'');
});

test('Noch offen: Was inzwischen da ist, fehlt nicht mehr; eine genauere Frage zum Preis bleibt stehen',()=>{
  const f=['Preis','Datenblatt','Gewicht','Preis mit Licht'];
  assert.deepEqual(K.nochOffen(f),f);
  assert.deepEqual(K.nochOffen(f,{preis:true}),['Datenblatt','Gewicht','Preis mit Licht']);
  assert.deepEqual(K.nochOffen(f,{datenblatt:true,merkmale:[{feld:'gewicht',wert:'9 kg'},null]}),['Preis','Preis mit Licht']);
  assert.deepEqual(K.nochOffen(null,{preis:true}),[]);assert.deepEqual(f.length,4,'der Eintrag selbst bleibt, wie er ist');
});

// Jedes Objekt eines strikten Schemas: keine weiteren Felder, alle Felder Pflicht (sonst lehnt der Anbieter ab).
function strikt(s,pfad='schema'){
  if(s&&s.type==='object'){
    assert.equal(s.additionalProperties,false,pfad);
    assert.deepEqual([...s.required].sort(),Object.keys(s.properties).sort(),pfad);
    for(const [k,v] of Object.entries(s.properties))strikt(v,pfad+'.'+k);
  }
  if(s&&s.type==='array')strikt(s.items,pfad+'[]');
}
test('Funktion: lesen_v2 (Datei oder Text der Seiten) und ordnen, strikte Schemas, geprüfte Antworten, nichts gespeichert',()=>{
  strikt(core.SCHEMA_V2);strikt(core.ORDNEN_SCHEMA);
  assert.equal(core.VERSION_V2,'office-produkt-ai-v2');
  const r=core.pruefeAntwortV2({erkannt:true,text:'t',dokument_art:'preisliste',seiten:'6',ist_produktfoto:false,produkte:[
    {name:'Modell A',hersteller:'H',serie:'',kategorie:'fenster_tueren',familie:'',beschreibung:'',farbe:'#ABCDEF',merkmale:[{feld:'Uw',wert:'1',seite:'2'}],fehlend:[],
      preise:[{art:'listenpreis_material',betrag:'712.50',einheit:'St',stand:'2026-03',seite:'3',bezug:'MK08'},{art:'erfunden',betrag:'1',einheit:'St',stand:'',seite:'',bezug:''}],bild_seiten:[1,9,1,2]},
    {name:'',hersteller:'leer'},...Array.from({length:12},(_,i)=>({name:'P'+i}))]});
  assert.equal(r.produkte.length,8,'höchstens acht, ohne Namen keines');
  assert.deepEqual(r.produkte[0].bild_seiten,[1,2],'nur Seiten im Dokument, jede einmal');
  assert.equal(r.produkte[0].farbe,'#abcdef');
  assert.deepEqual(r.produkte[0].preise,[{art:'listenpreis_material',betrag:712.5,einheit:'St',stand:'2026-03-01',seite:3,bezug:'MK08'}]);
  assert.equal(core.pruefeAntwortV2({erkannt:true,produkte:[]}).erkannt,false);
  const o=core.pruefeOrdnen({text:'t',gruppen:[{quellen:['D1P1','D1P1','D2P1','D3','D9'],vorhanden_id:'fremd',name:'A',hersteller:'',serie:'',kategorie:'licht',familie:'',beschreibung:'',grund:'g'},
    {quellen:['D3'],vorhanden_id:null,name:'nur Datei'}]},{produkte:['D1P1','D2P1','D2P2'],dateien:['D3'],vorhandene:['v1']});
  assert.deepEqual(o.gruppen.map(g=>[g.quellen,g.dateien,g.vorhanden_id]),[[['D1P1','D2P1'],['D3'],null],[['D2P2'],[],null]],'vergessene ref wird eigene Gruppe');
  assert.throws(()=>core.pruefeSeitenText([{seite:1,text:'a'},{seite:1,text:'b'}]),/invalid_page_text/);
  assert.throws(()=>core.pruefeSeitenText(Array.from({length:61},(_,i)=>({seite:i+1,text:'a'}))),/invalid_page_text/);
  assert.throws(()=>core.pruefeSeitenText(Array.from({length:30},(_,i)=>({seite:i+1,text:'x'.repeat(6000)}))),/page_text_too_long/);
  assert.match(core.anweisungenV2(),/Dachfenster, Lichtkuppeln und Türen sind fenster_tueren/);
  assert.match(core.anweisungenV2(),/bild_seiten: die Seiten, auf denen ein Foto oder eine Abbildung genau dieses Produkts/);
  assert.match(core.ordnenAnweisungen(),/Nie eine id, die nicht in vorhandene steht/);
  const edge=read('supabase/functions/office-produkt-ai/index.ts');
  assert.match(edge,/if\(!\["status","lesen","lesen_v2","ordnen"\]\.includes\(action\)\)return respond\(400,\{error:"invalid_request"\}\);/);
  assert.match(edge,/try\{e=pruefeOrdnenEingabe\(input\)\}catch\{return respond\(400,\{error:"invalid_request"\}\)\}/);
  assert.match(edge,/try\{seiten=pruefeSeitenText\(input\.seiten_text\)\}/);
  assert.ok(edge.indexOf('office_produkt_ai_consume_request')<edge.indexOf('api.openai.com'),'gezählt vor dem Modellaufruf');
  assert.match(edge,/result=action==="ordnen"\?pruefeOrdnen\(roh,ordnenBekannt\):action==="lesen_v2"\?pruefeAntwortV2\(roh,\{seiten:seitenZahl\}\):pruefeAntwort\(roh\);/);
  assert.match(edge,/if\(action==="lesen"\)return respond\(200,\{version:VERSION,authority:"none"/,'das Produktblatt liest weiter wie bisher');
  assert.ok(!/\.insert\(|\.update\(|\.delete\(|\.upsert\(/.test(edge),'die Funktion schreibt nichts');
});

test('Seite: Unterlagen hochladen statt eines einzelnen Datenblatts, auch im Projekt; Prüfen vor dem Speichern',()=>{
  const ui=read('produktbibliothek.js'),html=read('produktbibliothek.html');
  assert.match(ui,/else if\(NEU==='unterlagen'\)zeigeImport\(\);/);
  assert.match(ui,/href="\.\/produktbibliothek\.html\?neu=unterlagen">\$\{ICON_HOCH\}Unterlagen hochladen<\/a>/);
  assert.match(ui,/href="\.\/produktbibliothek\.html\?neu=unterlagen&amp;projekt=\$\{esc\(PROJEKT\)\}"/);
  assert.match(ui,/const LESER_V2='office-produkt-ai-v2';/);
  assert.match(ui,/const PDFJS_ORDNER='https:\/\/cdn\.jsdelivr\.net\/npm\/pdfjs-dist@6\.2\.108\/',PDFJS=PDFJS_ORDNER\+'legacy\/build\/';/);
  // Erst «übernehmen» schreibt; vorher liest die Seite nur.
  const vorher=ui.slice(ui.indexOf('// ---------- Unterlagen hochladen'),ui.indexOf('// ---------- Übernehmen ----------'));
  assert.ok(!/\.insert\(|\.update\(|\.upload\(|speichereDokument\(/.test(vorher),'vor «übernehmen» wird nichts gespeichert');
  assert.match(ui,/hersteller_id:herstellerIdFuer\(k\.hersteller\)/);
  assert.match(ui,/dokument_id:m\.seite&&dokId\[m\.datei\]\?dokId\[m\.datei\]:null/);
  assert.match(ui,/const dok=await speichereDokument\(eintrag\.id,datei,'bild',null,false\);/);
  assert.match(ui,/if\(error\.code!=='23505'\|\|versuch\)throw/,'ein belegter Code wird einmal neu vergeben');
  for(const s of ['./kosten-rechnen.js?v=office10','./kosten-pool.js?v=office6','./vergabe-preise.js?v=3','./produktbibliothek-import.js?v=7','./produktbibliothek.js?v=office32'])
    assert.ok(html.includes(s),s);
  assert.ok(html.indexOf('produktbibliothek-import.js')<html.indexOf('produktbibliothek.js?v='),'der Kern vor der Seite');
  assert.match(read('produktbibliothek.css'),/\.pb-thumb\[aria-pressed="true"\]\{border:2px solid var\(--m-blue\)/);
});

test('Kennwerte aus eigenen Projekten: gleiche Suche wie im Inspektor, Werte wie eingetragen, nicht doppelt',()=>{
  const ui=read('produktbibliothek.js');
  assert.match(ui,/const poolZeigen=\(e,eigene,familie\)=>!!RECHNEN&&!!POOL&&!\[\.\.\.eigene,\.\.\.familie\]\.some\(x=>x\.art==='ansatz_kobe'\);/);
  assert.match(ui,/return \{text:e\.familie\|\|e\.name,kg,verwandt:!!kg,alleKg:!kg,einheit,andereEinheiten:!einheit\};/);
  assert.match(ui,/const stat=POOL\.statistik\(gruppen,null,RECHNEN\)/);
  // Die Suche des Pools findet ein Dachfenster über die Familie, auch wenn der Titel kürzer ist.
  const inst={id:'a',project_number:'T-21',project_name:'Ort',is_archived:true,state:{schema:R.SCHEMA,ustProzent:'19',kostenstand:'2026-Q3',indizes:[],
    katalog:[{kg:'360',titel:'G36'},{kg:'362',titel:'G362'}],elemente:[],gruppen:{},bezug:{},regionalfaktor:{wert:''},zuschlag:{wert:''},
    archiv:{reifegrad:'berechnung',stand:'2026-09-01',dokumentKurz:'Prognose',massnahme:'Neubau'},
    positionen:[{id:'p1',kg:'362',titel:'Dachfenster F0, 2mx1m',modus:'menge',menge:'3',einheit:'St',mengenquelle:{art:'manuell'},
      kennwert:{art:'angebot',wert:'4200',kostenstand:'',fundstelle:'Zeile 9'},archivZeile:9}]}};
  const treffer=P.suche(P.eintraege([inst],R),{text:'Dachflächenfenster',kg:'',alleKg:true,einheit:'',andereEinheiten:true});
  assert.equal(treffer.length,1);
  assert.equal(P.centText(treffer[0].e.epCent),'4200.00');
});

test('Öffentliches Repository: neue Dateien ohne Projekte, Personen, echte Marken und Spanisch',()=>{
  // Die Wörter werden zusammengesetzt, damit diese Datei sich nicht selbst findet.
  const verboten=new RegExp(['Bern'+'ried','Schw'+'arz','Anto'+'nia','Ve'+'lux','\\bRo'+'to\\b','Fa'+'kro','Lami'+'lux'].join('|'),'i');
  const spanisch=new RegExp('\\b('+['pa'+'ra','q'+'ue','co'+'mo','des'+'de','proy'+'ecto','arch'+'ivo','tamb'+'ién','guar'+'dar'].join('|')+')\\b','i');
  for(const f of ['produktbibliothek-import.js','supabase/functions/office-produkt-ai/core.mjs','tests/office-produkt-import.test.mjs']){
    const t=read(f);
    assert.ok(!verboten.test(t),f+' nennt ein Projekt, eine Person oder eine echte Marke: '+(t.match(verboten)||[])[0]);
    assert.ok(!spanisch.test(t),'spanische Wörter in '+f+': '+(t.match(spanisch)||[])[0]);
  }
});
test('Gescannte PDF: wo pdf.js ab Fassung 5 eine Datei öffnet, gehen die Entschlüsseler mit, sonst bleiben Fax- und JBIG2-Seiten weiß',()=>{
  const seiten=readdirSync(new URL('../',import.meta.url)).filter(f=>f.endsWith('.js')).filter(f=>/pdfjs-dist@([5-9]|\d\d)\./.test(read(f)));assert.ok(seiten.includes('projektdokumente.js')&&seiten.includes('produktbibliothek.js'));
  for(const f of seiten){const s=read(f),auf=s.match(/\.getDocument\(.*/g)||[];assert.ok(auf.length,f);for(const z of auf)assert.match(z,/\.\.\.PDF_DAZU\}/,f);assert.match(s,/PDF_DAZU=\{wasmUrl:PDFJS_ORDNER\+'wasm\/'/,f)}
});
