// Produkte aus einem Chat in die Bibliothek (30.12.2026, Claude): was der Konnektor des Office annimmt, bevor er etwas schreibt, und was er
// nie tut. Der ganze Weg mit Datenbank, Rechten und Dateien läuft in tests/local/office-produkte-konnektor.local.mjs. Firmen sind erfunden.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createOfficeProdukteTools,pruefePaket,paketAus,KATEGORIEN,EINHEITEN,DOKUMENTARTEN,PREISARTEN} from '../supabase/functions/office-mcp/office-produkte.mjs';
import {ToolError} from '../supabase/functions/office-mcp/office-tools.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const datei={name:'Datenblatt.pdf',art:'datenblatt',mime:'application/pdf',bytes:1200,seiten:2,gelesen:true};
const gut={name:'Lamella Plan',hersteller:'Wärmewerk',kategorie:'heizkoerper',dateien:[datei],merkmale:[{feld:'Gewicht',wert:'24 kg',seite:2,datei:'Datenblatt.pdf'}],preise:[{betrag:1190.004,einheit:'St',stand:'2026-10-01',datei:'Datenblatt.pdf',seite:1}]};
const meldung=p=>{try{pruefePaket(p)}catch(e){assert.ok(e instanceof ToolError,String(e));return e.message}return ''};

test('Ein gutes Paket geht durch: Preis auf den Cent, Quelle ist das Dokument, leere Felder sind leer',()=>{
  const {produkte:[p],hersteller:[h]}=pruefePaket({hersteller:[{firma:' Wärmewerk ',website:'https://waermewerk.invalid',telefon:''}],produkte:[{...gut,fehlend:['Preis',' '],beschreibung:''}]});
  assert.deepEqual([p.name,p.beschreibung,p.serie,p.fehlend],['Lamella Plan',null,null,['Preis']]);
  assert.deepEqual(p.preise,[{art:'listenpreis_material',betrag:1190,einheit:'St',stand:'2026-10-01',kommentar:null,seite:1,datei:'Datenblatt.pdf',quelle:'Datenblatt.pdf'}]);
  assert.deepEqual([h.firma,h.website,h.telefon],['Wärmewerk','https://waermewerk.invalid',null]);
  // «m2» geschrieben, m² gemeint.
  assert.deepEqual(['m2','m3','m²','St'].map(einheit=>pruefePaket({produkte:[{...gut,preise:[{betrag:9,einheit,quelle:'Preisliste'}]}]}).produkte[0].preise[0].einheit),['m²','m³','m²','St']);
});

test('Alles, was nicht passt, steht auf einmal da, und geschrieben ist noch nichts',()=>{
  const t=meldung({hersteller:[{firma:'',website:'www.waermewerk.invalid'}],produkte:[
    {name:'',kategorie:'moebel',quelle_url:'http://alt.invalid',farbe:'rot'},
    {...gut,merkmale:[{feld:'Gewicht',wert:'24 kg'},{feld:'gewicht',wert:'25 kg'},{feld:'Maße',wert:'',datei:'fehlt.pdf',seite:'zwei'}],
      preise:[{betrag:0,einheit:'Stück',stand:'10/2026'},{betrag:'auf Anfrage',einheit:'St',quelle:'Preisliste'}],dateien:[datei,{...datei,bytes:30*1024*1024},{name:'Plan.dwg',art:'plan',mime:'image/vnd.dwg',bytes:5}]},gut,gut]});
  for(const satz of ['Noch nichts geschrieben','Hersteller 1: firma fehlt','Hersteller 1: website muss mit https:// beginnen','Produkt 1: name fehlt','Produkt 1: kategorie ist eine von bodenbelag','quelle_url muss mit https:// beginnen','farbe als Hex-Farbe',
    'Produkt 2 («Lamella Plan»): ein Merkmal steht doppelt','Merkmal 3: wert fehlt','die Datei «fehlt.pdf» steht nicht unter dateien','seite muss eine ganze Zahl sein','Preis 1: betrag ist eine Zahl über 0','Preis 1: einheit ist eine von m²','Preis 1: stand als JJJJ-MM-TT','Preis 1: quelle fehlt',
    'Preis 2: betrag ist eine Zahl über 0','zwei Dateien heißen gleich','Datei 2: bytes: die Größe der Datei','Datei 3: art ist eine von datenblatt','Datei 3: mime ist PDF, JPEG, PNG oder WebP','Produkt 3: «Lamella Plan» steht zweimal im Paket'])assert.ok(t.includes(satz),satz+'\n'+t);
  assert.match(meldung({}),/Paket: es ist leer/);assert.match(meldung({produkte:Array(21).fill(gut)}),/produkte: höchstens 20/);
  assert.match(meldung({produkte:[{...gut,beschreibung:'x'.repeat(4001)}]}),/beschreibung hat 4001 Zeichen, möglich sind 4000/);
});

test('Felder oder derselbe Inhalt als Text; anderes ist kein Paket',()=>{
  assert.deepEqual(paketAus({text:'{"produkte":[1]}'}),{produkte:[1]});assert.deepEqual(paketAus({produkte:[2]}),{produkte:[2]});
  for(const text of ['{kaputt','[1]','"x"'])assert.throws(()=>paketAus({text}),/kein lesbares JSON-Objekt/);
});

// Eine Datenbank im Speicher: gerade so viel, wie das Werkzeug anfasst. Ein Produkt mit dem Namen in bricht.name lässt sich nicht anlegen.
const leer=()=>({office_produkte:[],office_hersteller:[],office_produkt_dokumente:[],office_produkt_preise:[],office_produkt_ablage:[],office_produkt_seiten:[]});
const datenbank=(zeilen,bricht={})=>({from:t=>{const q={w:[],n:null};const k={select:()=>k,eq:(a,b)=>{q.w.push(z=>z[a]===b);return k},in:(a,b)=>{q.w.push(z=>b.includes(z[a]));return k},order:()=>k,limit:()=>k,range:()=>k,single:()=>{q.eins=true;return k},insert:v=>{q.neu=[].concat(v);return k},update:v=>{q.auf=v;return k},
    then:(ja,nein)=>Promise.resolve().then(()=>{
      if(q.neu){if(bricht.name&&q.neu.some(z=>z.name===bricht.name))return {data:null,error:{message:'abgerissen'}};const l=q.neu.map(z=>({id:'x'+zeilen[t].length,archiviert:false,...z}));zeilen[t].push(...l);return {data:q.eins?l[0]:l,error:null}}
      const l=zeilen[t].filter(z=>q.w.every(f=>f(z)));if(q.auf)for(const z of l)Object.assign(z,q.auf);return {data:q.eins?l[0]:l,error:null}}).then(ja,nein)};return k},
    rpc:async n=>({data:n==='office_produkt_dateien_eintragen'?{gespeichert:0,produkte:[],fehlt:zeilen.office_produkt_ablage.map(z=>z.name)}:null,error:null}),
    storage:{from:()=>({createSignedUploadUrl:async pfad=>({data:{signedUrl:'https://ablage.invalid/'+pfad},error:null})})}});
const werkzeug=sb=>createOfficeProdukteTools({sb,userId:'11111111-1111-4111-8111-111111111111'});

test('Suchen mit Bildern: je Treffer die Adresse des Fotos, das auf der Karte steht; ohne den Wunsch keine',async()=>{
  const zeilen=leer(),sb=datenbank(zeilen),gefragt=[],von=sb.from;zeilen.office_produkte=[1,2,3,4,5].map(n=>({id:'p'+n,typ:'produkt',kategorie:'licht',name:'Leuchte '+n,hersteller:'Lichtwerk',merkmale:[],status:'entwurf',archiviert:false}));
  // Die Datenbank sortiert; hier steht schon das vorderste zuerst.
  zeilen.office_produkt_dokumente=[['p1','vorn.jpg'],['p1','neu.jpg'],['p2','zwei.jpg'],['p4','vier.jpg']].map(([produkt_id,n],i)=>({id:'d'+i,produkt_id,art:'bild',name:n,storage_path:'x/'+n}));zeilen.office_produkt_dokumente.push({id:'d9',produkt_id:'p3',art:'datenblatt',name:'Blatt.pdf',storage_path:'x/blatt.pdf'});
  sb.storage={from:b=>({createSignedUrls:async(l,s)=>{gefragt.push([b,l,s]);return {data:l.map(path=>path.includes('vier')?{path,error:'weg'}:{path,signedUrl:'https://ablage.invalid/'+path+'?zeit='+s}),error:null}}})};
  const ordnung=[];sb.from=n=>{const k=von(n),o=k.order;k.order=(f,w)=>{if(n==='office_produkt_dokumente')ordnung.push([f,w]);return o(f,w)};return k};
  const t=werkzeug(sb),r=await t.searchProducts({query:'leuchte',bilder:true});
  assert.deepEqual(r.produkte.map(p=>p.bild),['https://ablage.invalid/x/vorn.jpg?zeit=3600','https://ablage.invalid/x/zwei.jpg?zeit=3600',null,null,null]);
  assert.deepEqual(gefragt,[['office-produkte',['x/vorn.jpg','x/zwei.jpg','x/vier.jpg'],3600]],'eine Anfrage, eine Stunde gültig');
  assert.deepEqual(ordnung,[['vorn_seit',{ascending:false,nullsFirst:false}],['created_at',{ascending:false}],['id',{ascending:false}]],'dieselbe Reihenfolge wie auf der Seite');
  assert.ok((await t.searchProducts({query:'leuchte'})).produkte.every(p=>!('bild' in p)));assert.ok((await t.searchProducts({query:'leuchte',bilder:'false'})).produkte.every(p=>!('bild' in p)));assert.equal(gefragt.length,1);
  assert.equal((await t.searchProducts({query:'leuchte',bilder:'true'})).produkte.filter(p=>p.bild).length,2,'auch als Text');
  // Was es vielleicht nicht mehr gibt, steht schon in der Liste: Ein Assistent soll es nicht einfach vorschlagen.
  zeilen.office_produkte[2].merkmale=[{feld:'Lieferbarkeit',wert:'Auslaufmodell'}];assert.deepEqual((await t.searchProducts({query:'leuchte'})).produkte.map(p=>p.lieferbarkeit),[undefined,undefined,'Auslaufmodell',undefined,undefined]);
  // Ebenso, wo der Link zum Hersteller nicht mehr zum Produkt führt: erst beim zweiten Mal, und nicht, wenn er sich geändert hat oder jemand ihn bestätigt.
  for(const p of zeilen.office_produkte)p.quelle_url='https://lichtwerk.invalid/'+p.id;
  const seite=(id,mehr={})=>({produkt_id:id,url:'https://lichtwerk.invalid/'+id,stand:'weg',weg_male:2,weg_seit:'2027-01-05T01:37:00Z',stimmt_am:null,...mehr});
  zeilen.office_produkt_seiten=[seite('p1'),seite('p2',{weg_male:1}),seite('p4',{url:'https://lichtwerk.invalid/alt'}),seite('p5',{stimmt_am:'2027-01-06T08:00:00Z'})];
  assert.deepEqual((await t.searchProducts({query:'leuchte'})).produkte.map(p=>p.lieferbarkeit),['Der Link zum Hersteller führt nicht mehr zu diesem Produkt, bemerkt am 05.01.2027.',undefined,'Auslaufmodell',undefined,undefined]);
  assert.match((await t.searchProducts({query:'leuchte 1'})).produkte[0].lieferbarkeit,/^Der Link zum Hersteller/,'auch bei einem einzelnen Treffer');
});

test('Klappt ein Produkt nicht, kommen die anderen trotzdem, und derselbe Aufruf macht dort weiter',async()=>{
  const zeilen=leer(),bricht={name:'Kugel'},t=werkzeug(datenbank(zeilen,bricht)),laut=console.error;console.error=()=>{};
  try{
    const paket={hersteller:[{firma:'Wärmewerk'}],produkte:[{...gut,name:'Kugel'},gut]},r=await t.addProducts(paket);
    assert.deepEqual([r.nicht_abgelegt,r.produkte.map(p=>p.name),r.dateien.length],[['Kugel'],['Lamella Plan'],1]);assert.equal(zeilen.office_produkte[0].status,'entwurf');
    bricht.name='';const zwei=await t.addProducts(paket);assert.deepEqual(zwei.produkte.map(p=>p.stand),['neu','schon da']);assert.equal(zeilen.office_produkte.length,2);assert.equal(zeilen.office_hersteller.length,1);assert.equal(zeilen.office_produkt_preise.length,2);
    // Was noch nicht angekommen ist, behält seinen Platz: dieselbe Adresse, nichts steht zweimal in der Liste.
    assert.equal(zeilen.office_produkt_ablage.length,2);assert.equal(zwei.dateien.find(d=>d.produkt==='Lamella Plan').url,r.dateien[0].url);assert.deepEqual(Object.keys(r.dateien[0]),['produkt','name','mime','url']);
    const e=await t.addProductFiles();assert.deepEqual([e.gespeichert,e.nicht_angekommen],[0,['Datenblatt.pdf','Datenblatt.pdf']]);zeilen.office_produkt_ablage=[];assert.match((await t.addProductFiles()).hinweis,/Es wartet keine Datei/);
    // Was jemand archiviert hat, bleibt archiviert: kein neuer Eintrag, keine Datei, und der Assistent erfährt es.
    zeilen.office_produkte.find(z=>z.name==='Kugel').archiviert=true;const drei=await t.addProducts(paket);
    assert.deepEqual([drei.produkte.map(p=>[p.name,p.stand,p.dateien]),zeilen.office_produkte.length],[[['Kugel','im Archiv',0],['Lamella Plan','schon da',1]],2]);assert.match(drei.im_archiv,/^Im Büro archiviert und deshalb nicht noch einmal angelegt: «Kugel»\./);assert.equal(zwei.im_archiv,undefined);
  }finally{console.error=laut}
});

// Zwei Firmen mit demselben ersten Wort: Kontakt, Kategorie und Produkte kommen zur richtigen, gleich, welche schon im Katalog steht.
test('Zwei Firmen mit ähnlichem Namen bleiben zwei, jede mit ihren Produkten',async()=>{
  const zeilen=leer(),t=werkzeug(datenbank(zeilen)),bad={firma:'Lichtwerk Bad GmbH',website:'https://lichtwerk-bad.invalid'},moebel={firma:'Lichtwerk',website:'https://www.lichtwerk.invalid',telefon:'+49 89 1234567'};
  const wc={name:'Becken Rund',hersteller:'Lichtwerk Bad GmbH',kategorie:'sanitaer'},lampe={name:'Ballon',hersteller:'Lichtwerk',kategorie:'licht'};
  await t.addProducts({hersteller:[bad],produkte:[wc]});zeilen.office_produkte.push({id:'alt',typ:'produkt',name:'Stuhl',hersteller:'Lichtwerk',hersteller_id:null,archiviert:false});
  const r=await t.addProducts({hersteller:[moebel],produkte:[lampe]});
  assert.deepEqual(r.hersteller,[{firma:'Lichtwerk',stand:'neu im Katalog',verknuepft:1}]);
  const firma=n=>zeilen.office_hersteller.find(h=>h.firma===n),bei=n=>zeilen.office_produkte.find(p=>p.name===n).hersteller_id;
  assert.deepEqual([firma('Lichtwerk Bad GmbH').kategorien,firma('Lichtwerk Bad GmbH').telefon,firma('Lichtwerk').kategorien,firma('Lichtwerk').telefon],[['sanitaer'],undefined,['licht'],'+49 89 1234567']);
  assert.deepEqual([bei('Becken Rund'),bei('Ballon'),bei('Stuhl')],[firma('Lichtwerk Bad GmbH').id,firma('Lichtwerk').id,firma('Lichtwerk').id]);
  // Beide in einem Paket, und noch einmal dasselbe: Es kommt nichts dazu, und keine bekommt die Kategorie der anderen.
  const zwei=await t.addProducts({hersteller:[bad,moebel],produkte:[wc,lampe]});assert.deepEqual(zwei.hersteller.map(h=>h.stand),['unverändert','unverändert']);assert.equal(zeilen.office_hersteller.length,2);
  // Eine Kurzform ohne eigene Website bleibt bei der einen Firma, die so heißt.
  const kurz=await t.addProducts({hersteller:[{firma:'Rohrwerk Vertriebs GmbH',website:'https://rohrwerk.invalid'},{firma:'Rohrwerk'}],produkte:[{name:'Bogen',hersteller:'Rohrwerk',kategorie:'sanitaer'}]});
  assert.deepEqual(kurz.hersteller.map(h=>[h.firma,h.stand]),[['Rohrwerk Vertriebs GmbH','neu im Katalog'],['Rohrwerk Vertriebs GmbH','ergänzt']]);assert.equal(bei('Bogen'),firma('Rohrwerk Vertriebs GmbH').id);
});

test('Die Listen sind die der Bibliothek; die Regeln für gleiche Namen und Firmen sind die der Seite',()=>{
  const seite=read('produktbibliothek.js'),liste=/array\[([^\]]+)\]::text\[\]\n\$\$/.exec(read('supabase/migrations/20261230140000_office_produkte_schalter_spiegel.sql'))[1].match(/[a-z_]+/g);
  assert.deepEqual([...KATEGORIEN],liste);assert.ok(seite.includes("const EINHEITEN=['"+EINHEITEN.join("','")+"'];"));
  const arten=Object.keys(Object.fromEntries([.../const DOKARTEN=\{([^}]+)\}/.exec(seite)[1].matchAll(/([a-z]+):'/g)].map(m=>[m[1],1])));assert.deepEqual([...DOKUMENTARTEN].sort(),arten.sort());
  for(const a of PREISARTEN)assert.ok(new RegExp('\\b'+a+":'").test(seite),a);assert.ok(!PREISARTEN.includes('ansatz_kobe'),'ein Ansatz kommt nur aus einer Kostenberechnung');
  assert.equal(read('supabase/functions/_office/produktbibliothek-import.js'),read('produktbibliothek-import.js'),'nach einer Änderung neu kopieren');
});

test('Der Konnektor: drei Werkzeuge, mit den Rechten der Person; nichts gilt als geprüft, nichts wird gelöscht',()=>{
  const ts=read('supabase/functions/office-mcp/index.ts'),m=read('supabase/functions/office-mcp/office-produkte.mjs');
  assert.match(ts,/registerTool\("search_products",[\s\S]{0,700}annotations:READ\}/);for(const n of ['add_products','add_product_files'])assert.match(ts,new RegExp('registerTool\\("'+n+'",[\\s\\S]{0,4200}?annotations:WRITE\\}'),n);
  assert.match(ts,/createOfficeProdukteTools\(\{sb,userId:person\.id\}\)/);assert.match(ts,/Everything enters as «Entwurf»: a person checks it in the Office/);
  assert.match(m,/status:'entwurf'/);assert.doesNotMatch(m,/status:'geprueft'|\.delete\(|\.remove\(|SERVICE_ROLE|geprueft_von/);
});
