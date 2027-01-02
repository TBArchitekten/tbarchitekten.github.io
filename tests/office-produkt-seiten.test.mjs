// Führt der Link zum Hersteller noch zum Produkt? (02.01.2027) Erfundene Häuser; nichts ruft ein Netz auf.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {adresse,beurteilen,faellig,merkworte,zeile} from '../supabase/functions/_office/produkt-seite.mjs';
import {ansehen,lauf} from '../supabase/functions/office-produkt-seiten/lauf.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const H='https://www.rohrwerk.example',seite=(titel,text='')=>'<html><head><title>'+titel+'</title></head><body>'+text+'</body></html>';
const P={name:'Kiesel Waschtisch 45',serie:'Kiesel',hersteller:'Rohrwerk GmbH',url:H+'/de/produkte/kiesel-45'};
const urteil=(antwort,vorher,produkt=P)=>{const r=beurteilen(produkt,{status:200,ziel:produkt.url,html:'',...antwort},vorher);return r.stand+(r.grund?':'+r.grund:'')};

test('Woran man ein Produkt erkennt: an seinen eigenen Wörtern, nicht an «Waschtisch» oder der Firma; Kurzes zählt zusammen',()=>{
  const w=(name,serie)=>merkworte({name,serie,hersteller:'Rohrwerk GmbH'});
  assert.deepEqual(w('Kiesel Waschtisch 45','Kiesel'),['kiesel']);assert.deepEqual(w('Rohrwerk Wandleuchte Düne XL 2','Düne'),['dune']);
  assert.deepEqual([w('R1 Badewanne'),w('PH 5 Ø 500'),w('Kopfbrause 060-100'),w('Armatur 20002')],[['r1'],['ph 5'],['060 100'],['20002']]);
  assert.deepEqual([w('Wippe'),w('Abdeckrahmen schwarz matt')],[[],[]]);
});
test('Dass eine Seite antwortet, genügt nicht: Startseite, fremde Seite und Fehlerseite werden erkannt',()=>{
  assert.equal(urteil({html:seite('Kiesel | Rohrwerk')}),'da');for(const h of ['<p>Serie KIESEL</p>','<h2>K&#105;esel</h2>','<h2>&#x4B;iesel</h2>'])assert.equal(urteil({html:seite('Waschtische',h)}),'da',h);assert.equal(urteil({html:seite('D&uuml;ne | Rohrwerk')},false,{...P,name:'Düne',serie:''}),'da');
  assert.equal(urteil({status:404}),'weg:nicht_gefunden');assert.equal(urteil({status:410}),'weg:nicht_gefunden');
  for(const ziel of [H+'/',H+'/de/',H+'/de/index.html'])assert.equal(urteil({ziel,html:seite('Rohrwerk','Kiesel, Düne, Welle')}),'weg:startseite',ziel);
  assert.equal(urteil({ziel:'https://www.neuesrohr.example/de/wir-ziehen-um',html:seite('Zwei Marken, ein Haus')}),'weg:andere_seite');
  assert.equal(urteil({ziel:'https://shop.neuesrohr.example/kiesel',html:seite('Kiesel')}),'da');
  for(const t of ['404','Seite nicht gefunden','Page not found | Rohrwerk','Pagina non trovata','Dieses Produkt ist nicht mehr verfügbar'])assert.equal(urteil({html:seite(t)}),'weg:fehlerseite',t);
  assert.equal(urteil({html:seite('Kiesel 404 Mischer')}),'da');
});
test('Im Zweifel meldet das Office nichts: gesperrt, langsam, anderes Land oder eine Seite, die sich erst im Browser füllt',()=>{
  for(const status of [0,401,403,429,500,503])assert.match(urteil({status}),/^offen:antwort_/);
  assert.equal(urteil({ziel:H+'/en-us',html:seite('Rohrwerk')},false,{...P,url:H+'/de-de/produkte/kiesel'}),'offen:anderes_land');
  assert.equal(urteil({html:seite('Rohrwerk','<div id="app"></div>')}),'offen:name_fehlt');
  assert.equal(urteil({html:seite('Rohrwerk','<div id="app"></div>')},true),'weg:name_fehlt','hat sie es schon einmal genannt, ist es ein Zeichen');
  assert.equal(urteil({html:seite('Schalter')},false,{name:'Wippe',hersteller:'Schaltwerk',url:H+'/schalter.html'}),'offen:ohne_namen');
});
test('Nur gewöhnliche Adressen im Netz',()=>{
  assert.equal(adresse(H+'/a b'),H+'/a%20b');
  for(const u of ['','kein Link','http://www.rohrwerk.example/','https://127.0.0.1/','https://[::1]/','https://localhost/','https://rohrwerk/','https://a:b@www.rohrwerk.example/','https://www.rohrwerk.example:8443/','https://db.internal/','ftp://www.rohrwerk.example/',null])assert.equal(adresse(u),'',String(u));
});
const jetzt=Date.parse('2027-03-10T01:37:00Z'),vor=tage=>new Date(jetzt-tage*864e5).toISOString();
test('Reihenfolge: erst der zweite Blick, dann neue und geänderte Links, dann die älteste Prüfung; jede Seite etwa einmal im Monat',()=>{
  const p=(id,mehr={})=>({id,quelle_url:H+'/'+id,...mehr}),s=(id,tage,mehr={})=>({produkt_id:id,url:H+'/'+id,stand:'da',weg_male:0,geprueft_am:vor(tage),...mehr});
  const produkte=[p('frisch'),p('alt'),p('aelter'),p('neu'),p('geaendert'),p('gestern-weg'),p('eben-weg'),p('lange-weg'),p('ohne',{quelle_url:'http://x'})];
  const seiten=[s('frisch',5),s('alt',29),s('aelter',40),s('geaendert',3,{url:H+'/vorher'}),s('gestern-weg',1,{stand:'weg',weg_male:1}),s('eben-weg',.1,{stand:'weg',weg_male:1}),s('lange-weg',10,{stand:'weg',weg_male:4})];
  assert.deepEqual(faellig(produkte,seiten,jetzt).map(x=>x.id),['gestern-weg','neu','geaendert','aelter'],'vier je Nacht');
  const viele=Array.from({length:250},(_,i)=>p('p'+i));assert.equal(faellig(viele,[],jetzt).length,10);assert.equal(faellig(Array.from({length:2000},(_,i)=>p('q'+i)),[],jetzt).length,30);
});
test('Gezählt wird, wie oft hintereinander der Link nicht zum Produkt führt; ein neuer Link fängt von vorn an',()=>{
  const q={id:'a',quelle_url:H+'/kiesel'},weg={stand:'weg',grund:'startseite'},am=t=>new Date(Date.parse('2027-03-10T01:37:00Z')+t*864e5);
  const eins=zeile(q,weg,undefined,am(0)),zwei=zeile(q,weg,eins,am(1));assert.deepEqual([eins.weg_male,zwei.weg_male,zwei.weg_seit],[1,2,eins.weg_seit]);
  const da=zeile(q,{stand:'da',grund:''},{...zwei,stimmt_am:am(1).toISOString()},am(2));assert.deepEqual([da.weg_male,da.weg_seit,da.genannt,da.stimmt_am],[0,null,true,am(1).toISOString()]);
  assert.deepEqual([zeile(q,{stand:'offen',grund:'antwort_403'},da,am(3)).genannt,zeile({...q,quelle_url:H+'/neu'},weg,{...zwei,genannt:true,stimmt_am:am(1).toISOString()},am(3))].map(x=>x.weg_male===undefined?x:[x.weg_male,x.genannt,x.stimmt_am]),[true,[1,false,null]]);
});

// Ein kleines Netz und eine kleine Datenbank im Speicher.
function welt(seiten,zeilen){
  const rufe=[],spur=[];
  const netz=async(url,o)=>{rufe.push(url);assert.match(o.headers['User-Agent'],/^TBA-Office\/1\.0 \(/);const a=seiten[url];if(a instanceof Error)throw a;if(!a)return new Response('',{status:404});return new Response(a.status>=300?null:a.text??a,{status:a.status||200,headers:a.ziel?{location:a.ziel}:{}})};
  const sb={from:n=>{const f=[],q={select:()=>q,order:()=>q,eq:(k,w)=>{f.push(r=>r[k]===w);return q},not:k=>{f.push(r=>r[k]!=null);return q},range:async(a,b)=>({data:zeilen[n].filter(r=>f.every(p=>p(r))).slice(a,b+1),error:null}),
      upsert:async l=>{spur.push(['geschrieben',n,l.length]);for(const z of l){const i=zeilen[n].findIndex(x=>x.produkt_id===z.produkt_id);if(i<0)zeilen[n].push(z);else zeilen[n][i]=z}return {error:null}}};return q},
    rpc:async n=>{assert.equal(n,'office_produkt_dateien_ohne_eintrag');return {data:zeilen.verwaist||[],error:null}},
    storage:{from:b=>({remove:async l=>{spur.push(['abgeräumt',b,...l]);zeilen.verwaist=[];return {data:l.map(name=>({name})),error:null}}})}};
  return {netz,sb,rufe,spur};
}
const ware=(id,name,url,mehr={})=>({id,name,serie:null,hersteller:'Rohrwerk',quelle_url:url,typ:'produkt',archiviert:false,...mehr});
test('Ein Lauf: robots.txt zuerst und je Haus einmal, Weiterleitungen nach, nur das Ergebnis gespeichert; der zweite Blick am nächsten Tag',async()=>{
  const zeilen={office_produkt_seiten:[],verwaist:['u/p/alt.jpg'],office_produkte:[ware('1','Kiesel',H+'/kiesel'),ware('2','Düne',H+'/duene'),ware('3','Welle','https://zu.example/welle'),
    ware('4','Ofen','https://ofen.example/ofen'),ware('5','Weg',H+'/weg',{archiviert:true}),ware('6','Estrich',H+'/estrich',{typ:'leistung'})]};
  const w=welt({[H+'/robots.txt']:'User-agent: *\nDisallow: /intern',[H+'/kiesel']:seite('Kiesel'),[H+'/duene']:{status:302,ziel:'/'},[H+'/']:seite('Rohrwerk','Geheimer Text'),'https://zu.example/robots.txt':'User-agent: *\nDisallow: /','https://ofen.example/ofen':new Error('timeout')},zeilen);
  const o=t=>({sb:w.sb,rufe:w.netz,warte:async()=>{},jetzt:()=>new Date(Date.parse('2027-03-10T01:37:00Z')+t*864e5)});
  assert.deepEqual(await lauf(o(0)),{produkte:4,angesehen:4,da:1,weg:1,offen:2,abgeraeumt:1});
  assert.deepEqual(w.rufe.filter(u=>u.startsWith(H)),[H+'/robots.txt',H+'/kiesel',H+'/duene',H+'/']);assert.ok(!w.rufe.includes('https://zu.example/welle'),'was ein Haus nicht erlaubt, holt niemand');
  assert.deepEqual(w.spur,[['geschrieben','office_produkt_seiten',4],['abgeräumt','office-produkte','u/p/alt.jpg']]);
  const z=id=>zeilen.office_produkt_seiten.find(x=>x.produkt_id===id);assert.deepEqual(['1','2','3','4'].map(i=>[z(i).stand,z(i).grund]),[['da',''],['weg','startseite'],['offen','robots_verbietet'],['offen','antwort_keine: timeout']]);
  assert.ok(!JSON.stringify(zeilen.office_produkt_seiten).includes('Geheimer'),'nie der Inhalt der Seite');
  w.rufe.length=0;assert.deepEqual(await lauf(o(1)),{produkte:4,angesehen:1,da:0,weg:1,offen:0,abgeraeumt:0});assert.equal(z('2').weg_male,2);
  assert.equal((await lauf(o(2))).angesehen,0,'danach erst wieder nach einem Monat');
});
test('Die Probe schreibt und räumt nichts; gefragt wird auch ein einzelnes Produkt; eine Weiterleitung führt nie nach innen',async()=>{
  const zeilen={office_produkt_seiten:[],verwaist:['u/p/alt.jpg'],office_produkte:[ware('1','Kiesel',H+'/kiesel'),ware('2','Düne',H+'/duene')]},w=welt({[H+'/kiesel']:{status:301,ziel:'https://10.0.0.1/x'},[H+'/duene']:seite('Düne')},zeilen);
  const r=await lauf({sb:w.sb,rufe:w.netz,warte:async()=>{},probe:true,nur:['1']});
  assert.deepEqual(r.einzeln,[{name:'Kiesel',hersteller:'Rohrwerk',stand:'offen',grund:'adresse',male:0}]);assert.equal(r.ohne_eintrag,1);assert.deepEqual(w.spur,[]);assert.ok(!w.rufe.some(u=>u.includes('10.0.0.1')));
  const kreis=welt({[H+'/a']:{status:302,ziel:'/b'},[H+'/b']:{status:302,ziel:'/a'}},{});assert.deepEqual(await ansehen(H+'/a',{rufe:kreis.netz,haeuser:new Map()}),{grund:'leitet_im_kreis'});
});
test('Die Funktion: eigenes Geheimnis, kein Inhalt in der Antwort; die Tabelle lesen Mitglieder, ändern dürfen sie nur «Der Link stimmt»',()=>{
  const f=read('supabase/functions/office-produkt-seiten/index.ts'),sql=read('supabase/migrations/20270102090000_office_produkt_seiten.sql'),l=read('supabase/functions/office-produkt-seiten/lauf.mjs');
  assert.match(read('supabase/config.toml'),/\[functions\.office-produkt-seiten\]\nverify_jwt = false\n/);assert.match(f,/eq\("key", "office_produkt_seiten"\)/);assert.match(f,/geheimnisPasst\(/);
  assert.ok(f.indexOf('geheimnisPasst(String(')<f.indexOf('lauf({sb'),'erst das Geheimnis, dann die Arbeit');assert.doesNotMatch(l,/html: ?a\.html|einzeln[^\n]*html/);
  assert.match(sql,/revoke all on public\.office_produkt_seiten from public, anon, authenticated, service_role;\ngrant select on public\.office_produkt_seiten to authenticated;\ngrant update \(stimmt_am\) on public\.office_produkt_seiten to authenticated;/);
  assert.match(sql,/grant execute on function public\.office_produkt_dateien_ohne_eintrag\(integer\) to service_role;/);assert.match(sql,/cron\.schedule\('office_produkt_seiten_v1', '37 1 \* \* \*'/);assert.match(read('office-uebersicht.js'),/office_produkt_seiten_v1:'/);
});
