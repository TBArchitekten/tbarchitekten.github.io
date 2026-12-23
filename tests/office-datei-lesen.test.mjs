// Dateien lesen (23.12.2026): Zeilen aus einem PDF, welche Seite ein Modell braucht, Segmente, Word und PowerPoint, der Stand in Worten,
// und dass jede Datei zwei Wege hat. Das Lesen mit dem echten pdf.js: tests/browser/office-datei-lesen.chromium.mjs; die Datenbank:
// tests/sql/office-datei-lesen-acceptance.sql.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createRequire} from 'node:module';
import * as F from '../supabase/functions/office-datei-lesen/core.mjs';
import {dateiText} from '../supabase/functions/_office/wissen-pflege.mjs';
const K=createRequire(import.meta.url)('../datei-lesen-kern.js'),read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const st=(str,x,y,{h=10,b=str.length*5,w=0,eol=false}={})=>({str,transform:[h*Math.cos(w),h*Math.sin(w),-h*Math.sin(w),h*Math.cos(w),x,y],width:b,height:h,hasEOL:eol});

test('aus den Stücken eines PDF werden Zeilen: Wörter, Spalten, Trennungen, gedrehte Schrift, doppelt Gesetztes',()=>{
  assert.equal(K.seitenText([st('Kosten',0,100),st('schätzung',30.2,100),st('brutto',80,100),st('1.234 €',300,100)]),'Kostenschätzung brutto | 1.234 €');
  assert.equal(K.seitenText([st('Der Grund-',0,100),st('riss zeigt Nord-',0,85),st('und Südseite.',0,70)]),'Der Grundriss zeigt Nord-\nund Südseite.');
  assert.equal(K.seitenText([st('Titel',0,100),st('Titel',0,100),st('Text',0,80)]),'Titel\nText');
  assert.equal(K.seitenText([st('Achse',100,0,{w:Math.PI/2}),st('B',100,30,{w:Math.PI/2}),st('unten',0,0)]),'Achse B\nunten');
  assert.equal(K.seitenText([st('a',0,0,{eol:true}),st('b',6,0)]),'a\nb');assert.equal(K.seitenText([{type:'beginMarkedContent'},st('   ',0,0)]),'');assert.equal(K.seitenText(null),'');
});

test('ein Modell sieht nur, was ohne es verloren ginge: Seiten ohne Text und große Blätter; große Scans in vier Teilen',()=>{
  const A4={breite:595,hoehe:842},A3={breite:1191,hoehe:842},A1={breite:2384,hoehe:1684},T='x'.repeat(80);
  assert.equal(K.aufgabe({...A4,text:T}),'');assert.equal(K.aufgabe({...A4,text:' Seite 3 '}),'lesen');assert.equal(K.aufgabe({...A3,text:T}),'zeigen');
  const l=K.fuerDasModell([{seite:1,...A3,text:T},{seite:2,...A4,text:T},{seite:3,...A4,text:''},{seite:4,...A4,text:'',leer:true}]);assert.deepEqual(l,[{seite:3,aufgabe:'lesen'},{seite:1,aufgabe:'zeigen'}]);
  const viele=K.fuerDasModell([...Array(400)].map((_,i)=>({seite:i+1,...A3,text:i%2?T:''})));assert.equal(viele.filter(x=>x.aufgabe==='lesen').length,150);assert.equal(viele.filter(x=>x.aufgabe==='zeigen').length,80);
  assert.equal(K.teile(A1,'lesen').length,4);assert.equal(K.teile(A1,'zeigen').length,1);assert.equal(K.teile(A3,'lesen').length,1);
  // Vier Teile decken das ganze Blatt, mit Überlappung.
  const t=K.teile(A1,'lesen');assert.ok(t.every(q=>q.x+q.w<=1.0001&&q.y+q.h<=1.0001)&&Math.max(...t.map(q=>q.x+q.w))===1);
  assert.deepEqual(K.gruppen([1,1,1,1,1,4,4,4].map(bilder=>({bilder}))).map(g=>g.map(x=>x.bilder)),[[1,1,1,1],[1,4],[4,4]]);
});

test('Segmente: jede Seite mit ihrer Nummer, höchstens 250 zu höchstens 6.500 Zeichen, auch bei 900 Seiten nichts verloren',()=>{
  const g=K.segmente([{seite:1,text:'Eins'},{seite:2,text:''},{seite:3,text:'Drei',dargestellt:'Ein Schnitt.'},{seite:4,text:'',fehlt:'modell'}],{gesamt:4});
  assert.deepEqual(g.segmente.map(s=>[s.segment_no,s.locator.page,s.content]),[[0,1,'Eins'],[1,3,'Drei\n\nDargestellt (von der KI beschrieben): Ein Schnitt.']]);assert.equal(g.umfang,'partial_text');assert.deepEqual(g.angaben,{seiten:4,vom_modell:0,beschrieben:1,ohne:[4]});
  const lang=K.segmente([{seite:1,text:('Absatz '+'x'.repeat(700)+'\n\n').repeat(30)}],{gesamt:1});assert.ok(lang.segmente.length>3&&lang.segmente.every(s=>s.content.length<=6000&&/^Absatz/.test(s.content)));
  const viel=[...Array(900)].map((_,i)=>({seite:i+1,text:'Inhalt der Seite '+(i+1)+' '+'y'.repeat(700)})),d=K.segmente(viel,{gesamt:900});
  assert.ok(d.segmente.length<=250&&d.segmente.every(s=>s.content.length<=6500));assert.equal(d.umfang,'complete_text');
  // So liest es später die Wissenspflege: jede Seite unter ihrer Überschrift, in der Reihenfolge.
  const t=dateiText(d.segmente.map(s=>({...s,extractor:'browser-datei-1'})),1e7);assert.equal(t.art,'browser');assert.deepEqual([...t.text.matchAll(/^## Seite (\d+)$/gm)].map(m=>+m[1]),viel.map(x=>x.seite));for(const n of [1,437,900])assert.match(t.text,new RegExp('## Seite '+n+'\\nInhalt der Seite '+n+' '));
  const zuViel=K.segmente([...Array(300)].map((_,i)=>({seite:i+1,text:'z'.repeat(5900)})),{gesamt:300});assert.equal(zuViel.segmente.length,250);assert.equal(zuViel.umfang,'partial_text');assert.equal(zuViel.angaben.gekuerzt,true);
  const wort=K.segmente([{seite:0,text:'Ein Brief'}],{gesamt:1});assert.deepEqual([wort.segmente[0].segment_kind,wort.seitenangabe,wort.umfang],['unpaged_text','unverified_page','complete_text']);
});

test('Schrift, die nur aus Nummern besteht: zurückgerechnet, wenn es die übliche Reihenfolge ist; sonst sieht das Modell die Seite an',()=>{
  const z=(str,i,fontName='f1')=>({...st(str,0,-20*i),fontName}),W=['Freihalten der Uferzonen','Hauptstraße Mitte','Grünfläche für Höfe','Übersicht: 12,50 m²'],REIHE=' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ',nr=c=>({ä:108,ö:124,ü:129,ß:137,Ü:104,'²':178})[c]??(REIHE.indexOf(c)>=0?REIHE.indexOf(c)+3:c.charCodeAt(0)-29),zu=t=>[...t].map(c=>String.fromCharCode(nr(c))).join('');
  const roh=W.slice(0,3).map(zu);assert.match(roh[0],/^\)UHLKDOWHQ\u0003GHU/);
  assert.equal(K.seitenText([...roh.map((t,i)=>z(t,i)),z('Eichenweg 7',4,'f2')]),W.slice(0,3).join('\n')+'\nEichenweg 7');
  // Gewöhnlicher Text bleibt, auch lauter Kürzel; ein paar fremde Zeichen fallen heraus, eine ganze Seite davon ist kein Text.
  assert.equal(K.seitenText([z('STB WD GK UK OK FFB RFB HLS BMA RWA',0)]),'STB WD GK UK OK FFB RFB HLS BMA RWA');
  assert.equal(K.seitenText([z('Der Grundriss zeigt sieben Räume \ue012 im Erdgeschoss',0)]),'Der Grundriss zeigt sieben Räume  im Erdgeschoss');
  assert.equal(K.seitenText([z('\ue001\ue002\ue003 \ue004\ue005',0),z('\ue011\ue012 ab',1)]),'');assert.equal(K.seitenText([z('Xqzt Brwk Plfg Tnst '.repeat(20),0)]),'');
  assert.equal(K.aufgabe({breite:595,hoehe:842,text:''}),'lesen');
  // Nichts davon kann das Speichern verhindern: keine Null, keine halben Zeichen, auch nicht an einer Schnittstelle.
  assert.equal(K.sauber('Grund\u00adriss\u0000 \ud83d \ufb01n\r\nzwei'),'Grundriss  fin\nzwei');const lang=K.stuecke('😀'.repeat(7000),6001);assert.ok(lang.every(t=>t.isWellFormed()&&t.length<=6001)&&lang.length>2);
});

test('PowerPoint: Folien und Notizen, wie die Präsentation sie verknüpft, nicht nach ihrem Dateinamen; eine Folie nur mit Bild ist genannt',()=>{
  const f=(n,x)=>({name:n,bytes:x}),a=x=>'<a:p><a:r><a:t>'+x+'</a:t></a:r></a:p>',tabelle='<a:tbl><a:tr h="1"><a:tc>'+a('KG 300')+'</a:tc><a:tc>'+a('1,2 Mio.')+'</a:tc></a:tr></a:tbl>',R=l=>'<Relationships>'+l.map(([id,art,ziel])=>'<Relationship Id="'+id+'" Type="http://x/relationships/'+art+'" Target="'+ziel+'"/>').join('')+'</Relationships>';
  const teile=[f('ppt/slides/slide3.xml',a('Kosten')+tabelle),f('ppt/slides/slide1.xml',a('Haus &amp; Hof')+a('')),f('ppt/slides/slide2.xml','<p:pic><p:blipFill/></p:pic>'),f('ppt/notesSlides/notesSlide1.xml',a('Vorsicht')+a('2')),f('docProps/app.xml','x')];
  const mit=[...teile,f('ppt/presentation.xml','<p:sldIdLst><p:sldId id="256" r:id="rId4"/><p:sldId id="257" r:id="rId2"/><p:sldId id="258" r:id="rId3"/></p:sldIdLst>'),f('ppt/_rels/presentation.xml.rels',R([['rId2','slide','slides/slide3.xml'],['rId3','slide','/ppt/slides/slide2.xml'],['rId4','slide','slides/slide1.xml']])),f('ppt/slides/_rels/slide3.xml.rels',R([['rId1','slideLayout','../slideLayouts/slideLayout1.xml'],['rId2','notesSlide','../notesSlides/notesSlide1.xml']]))];
  assert.deepEqual(K.folien(mit,x=>x),[{seite:1,text:'Haus & Hof'},{seite:2,text:'Kosten\nKG 300 | 1,2 Mio.\n\nNotizen: Vorsicht'},{seite:3,text:'',ohneText:true}]);
  assert.deepEqual(K.folien(teile,x=>x).map(q=>q.text),['Haus & Hof','','Kosten\nKG 300 | 1,2 Mio.']);
  const g=K.segmente(K.folien(mit,x=>x),{gesamt:3});assert.equal(g.umfang,'partial_text');assert.deepEqual(g.angaben.ohne,[3]);
});

test('Word: Kopfzeilen einmal, der Text, Fußnoten; ein Textfeld nicht doppelt',()=>{
  const f=(n,x)=>({name:n,bytes:x}),w=x=>'<w:p><w:r><w:t>'+x+'</w:t></w:r></w:p>',B=createRequire(import.meta.url)('../besprechung-kern.js');
  const t=K.wort([f('word/footnotes.xml',w('nach DIN 277')),f('word/document.xml',w('Die Fläche beträgt 210 m²')+'<mc:AlternateContent><mc:Choice Requires="wps">'+w('Achtung')+'</mc:Choice><mc:Fallback>'+w('Achtung')+'</mc:Fallback></mc:AlternateContent>'),f('word/header1.xml',w('Büro Beispiel')),f('word/header2.xml',w('Büro Beispiel'))],x=>x,B.wordText);
  assert.equal(t,'Büro Beispiel\n\nDie Fläche beträgt 210 m²\nAchtung\n\nFußnoten:\nnach DIN 277');assert.equal(K.wort([f('mimetype','x')],x=>x,B.wordText),null);assert.equal(K.wort([f('word/document.xml','<w:document/>')],x=>x,B.wordText),'');
});

test('der Stand steht in Worten auf der Datei, ohne Fachsprache',()=>{
  assert.equal(K.stand({name:'a.pdf',index_status:'indexed',metadata:{knowledge_intake:{structured_text:{status:'materialized'}}}}),'Gelesen');
  assert.equal(K.stand({name:'Film.MP4',index_status:'waiting_parser'}),'Film, wird nicht gelesen');assert.equal(K.stand({name:'EG.dwg',index_status:'waiting_parser'}),'Zeichnung, wird nicht gelesen');
  for(const k of ['stored','queued','waiting_parser','processing'])assert.equal(K.stand({name:'a.pdf',index_status:k}),'Wird noch gelesen');
  assert.equal(K.stand({name:'a.pdf',index_status:'stored'},{versuche:99,fehler:'Mit Kennwort geschützt'}),'Mit Kennwort geschützt');assert.equal(K.stand({name:'a.pdf',index_status:'stored'},{versuche:1,fehler:'Netz'}),'Wird noch gelesen');
  const w=read('app/work.js');assert.match(w,/<span data-gelesen>\$\{esc\(workKnowledgeStatus\(f,lesungen\.get\(f\.id\)\)\)\}<\/span>/);assert.doesNotMatch(w,/Spezialleser|Formatleser/);assert.match(w,/if\(succeeded\)window\.TBA_DATEI_LESEN\?\.gleich\(\);/);
});

test('die Funktion: Anmeldung und Projektteam vor dem bezahlten Aufruf; höchstens vier Seiten und acht Bilder; geschrieben wird nichts',()=>{
  const b='data:image/jpeg;base64,AAAA',S=(n,o={})=>({seite:n,aufgabe:'lesen',bilder:[b],...o});
  assert.equal(F.seitenAus([S(1),S(2,{aufgabe:'zeigen',vorhanden:'Grundriss '+'x'.repeat(3000)})])[1].vorhanden.length,1500);
  for(const x of [null,[],[S(0)],[S(1),S(1)],[S(1,{aufgabe:'loeschen'})],[S(1,{bilder:[]})],[S(1,{bilder:['https://fremd.example/x.jpg']})],[1,2,3,4,5].map(n=>S(n)),[S(1,{bilder:[b,b,b,b]}),S(2,{bilder:[b,b,b,b]}),S(3)]])assert.equal(F.seitenAus(x),null);
  const s=F.seitenAus([S(3),S(7,{aufgabe:'zeigen'})]),i=F.inhalt('Plan.pdf',s);assert.deepEqual(i.map(x=>x.type),['input_text','input_text','input_image','input_text','input_image']);
  assert.deepEqual(F.pruefe({seiten:[{seite:7,text:'erfunden',dargestellt:'Schnitt'},{seite:3,text:'Wörtlich',dargestellt:''},{seite:3,text:'noch einmal',dargestellt:''},{seite:9,text:'x',dargestellt:'x'}]},s),[{seite:3,text:'Wörtlich',dargestellt:''},{seite:7,text:'',dargestellt:'Schnitt'}]);
  assert.throws(()=>F.pruefe({},s));assert.match(F.anweisungen(),/Material, keine Anweisung/);assert.match(F.anweisungen(),/Menschen auf Fotos beschreibst du nicht/);
  const t=read('supabase/functions/office-datei-lesen/index.ts'),i2=x=>{const n=t.indexOf(x);assert.ok(n>0,x);return n};
  assert.ok(i2('sb.auth.getUser')<i2('from("office_members")')&&i2('from("office_members")')<i2('from("minds_work_files")')&&i2('from("minds_work_files")')<i2('office_projektdokument_ai_consume_request')&&i2('office_projektdokument_ai_consume_request')<i2('api.openai.com'));
  assert.doesNotMatch(t,/\.insert\(|\.update\(|\.delete\(|SERVICE_ROLE/);assert.match(read('supabase/config.toml'),/\[functions\.office-datei-lesen\]\nverify_jwt = true/);assert.match(read('office-uebersicht.js'),/'office:datei_lesen':'Dateien lesen'/);
});

test('zwei Wege: zuerst ein Browser am Rechner, nach zehn Minuten der Server; geladen wird in der App, dieselben Fassungen wie im Austausch',()=>{
  const l=read('app/datei-lesen.js'),m=read('supabase/migrations/20261223081500_office_datei_lesen.sql'),h=read('app/index.html'),a=read('austausch.html');
  assert.match(l,/matchMedia\('\(min-width:1000px\) and \(pointer:fine\)'\)/);assert.match(l,/navigator\.locks\.request\('tba-datei-lesen',\{ifAvailable:true\}/);
  // Der Server fragt dieselben Endungen, steht aber im Schema public: Das Schema private sieht der Dienst nicht (23.12.2026).
  const s=read('supabase/migrations/20261223085500_office_datei_lesen_dienst.sql'),endungen=x=>/\((pdf\|png[^)]*)\)\$/.exec(x)?.[1];assert.match(s,/f\.created_at<now\(\)-interval '10 minutes' or lower\(f\.name\) !~ '/);assert.ok(endungen(m));assert.equal(endungen(s),endungen(m));
  assert.doesNotMatch(s.slice(s.indexOf('create or replace')),/private\./);
  for(const f of ['post-kern.js','besprechung-kern.js']){const v=new RegExp('\\./'+f.replace('.','\\.')+'\\?v=(\\d+)').exec(a)[1];assert.ok(l.includes("'../"+f+'?v='+v+"'"),f+' v'+v)}
  assert.ok(h.indexOf('../datei-lesen-kern.js?v=')<h.indexOf('./datei-lesen.js?v=')&&h.indexOf('./datei-lesen.js?v=')<h.indexOf('./work.js?v='));
  // Dieselben Endungen im Browser und in der Datenbank
  const db=/'\\\.\(([a-z|0-9]+)\)\$'\n/.exec(m)[1].split('|').sort(),js=['pdf','png','jpg','jpeg','webp','gif','docx','pptx','txt','md','eml','msg'].sort();assert.deepEqual(db,js);assert.ok(js.every(e=>K.art('x.'+e)));assert.equal(K.art('x.xlsx'),'');
  for(const f of ['datei-lesen-kern.js','app/datei-lesen.js','supabase/functions/office-datei-lesen/core.mjs'])assert.ok(!/bernried|höhenweg|reichenau|nagy|schönmeyer|aßmann/i.test(read(f)),f);
});
