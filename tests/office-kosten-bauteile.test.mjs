// Kostenberechnung: Bauteil für Bauteil von der Position bis zur Zeile der Auswertung, und zwei Stände des Modells verglichen
// (23.12.2026, Issue #129). Alles erfunden; kein Netz.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),R=require('../kosten-rechnen.js'),I=require('../kosten-import.js');
const KOPF=['DIN 276:2018-12 (TBA)','Bauteiltyp','Aufbau','Elementtyp','Ausgangsgeschoss','Element-ID','Eindeutige ID','Anzahl','Wandfläche netto','Oberfläche','Länge','Volumen netto'];
const zeile=(kg,typ,geschoss,id,guid,m={},aufbau=typ+' Aufbau')=>[kg,typ,aufbau,'Wand',geschoss,id,guid,m.n??'1',m.w??'',m.o??'',m.l??'',m.v??''];
const blatt=(...z)=>[KOPF,...z].map((x,i)=>Object.assign([...x],{nr:i+1})),teile=(...z)=>{const b=blatt(...z);return I.bauteile(b,I.erkenneSpalten(b))};
const alt=()=>teile(zeile('331','AW-01','EG','AW-001','{A1}',{w:'20',v:'3.5'}),zeile('331','AW-01','EG','AW-002','{A2}',{w:'12.5',v:'2.2'}),zeile('331','AW-01','1.OG','AW-003','{A3}',{w:'18',v:'3.15'}),zeile('331','AW-01','1.OG','AW-004','{A4}',{w:'9',v:'1.6'}),
  zeile('342','IW-02','EG','IW-001','{B1}',{w:'7'}),zeile('351','DE-01','EG','DE-001','{C1}',{o:'80',v:'17.6'}));

test('Die Auswertung mit einzelnen Bauteilen: Spalten, Zeilennummern, welche Fläche galt',()=>{
  const b=blatt(zeile('331','AW-01','EG','AW-001','{A1}',{w:'20',v:'3.5'}),['Summe'],zeile('351','DE-01','EG','DE-001','{C1}',{o:'80'})),s=I.erkenneSpalten(b);
  assert.deepEqual([s.kg,s.bauteiltyp,s.aufbau,s.elementtyp,s.geschoss,s.elementid,s.kennung,s.anzahl,s.flaeche,s.laenge,s.volumen],[0,1,2,3,4,5,6,7,[8,9],10,11]);
  const t=I.bauteile(b,s);assert.equal(t.length,2);
  assert.deepEqual(t[0],{kg:'331',typ:'AW-01',kennung:'{A1}',id:'AW-001',geschoss:'EG',art:'Wand',aufbau:'AW-01 Aufbau',anzahl:'1',flaeche:'20',laenge:'',volumen:'3.5',regel:8,zeile:2});
  assert.equal(KOPF[t[1].regel],'Oberfläche');assert.equal(t[1].zeile,4,'die Zeile der Datei, auch wenn eine dazwischen nicht zählt');
  assert.deepEqual(I.teileAusListe(JSON.parse(JSON.stringify(I.teileAlsListe(t)))),t,'so kommt es aus der Datenbank zurück');
  // Andere Schreibweisen der beiden Spalten; ohne sie bleibt alles wie bisher.
  for(const x of ['GUID','Global eindeutige ID','ARCHICAD IFC ID','IFC GlobalId','Unique ID'])assert.equal(I.erkenneSpalten([['KG',x,'Fläche']]).kennung,1,x);
  for(const x of ['ID','Element ID','Haupt-ID'])assert.equal(I.erkenneSpalten([['KG',x,'Fläche']]).elementid,1,x);
  const ohne=I.erkenneSpalten([['KG','Elementtyp','Baustoff/Mehrschichtiger Aufbau/Profil','Fläche']]);assert.deepEqual([ohne.kennung,ohne.elementid,ohne.elementtyp,ohne.aufbau],[-1,-1,1,2]);
  assert.deepEqual(I.bauteile([['Name']],null),[]);
});

test('Die Summen der Bauteile sind die Mengen des Imports, auch bei deutschen Zahlen und fehlender Anzahl',()=>{
  let saat=7;const z=()=>{saat=(saat*1103515245+12345)%2147483648;return saat/2147483648},pick=l=>l[Math.floor(z()*l.length)];
  for(let r=0;r<120;r++){
    const de=r%2===1,zahl=x=>de?x.toFixed(3).replace('.',','):x.toFixed(3),zs=Array.from({length:1+Math.floor(z()*40)},(_,i)=>zeile(pick(['331','342','351','']),pick(['AW-01','IW-02','']),pick(['EG','1.OG']),'W-'+i,'{'+i+'}',{n:pick(['1','2','']),w:z()<.6?zahl(z()*50):'',o:z()<.3?zahl(z()*50):'',l:z()<.5?zahl(z()*20):'',v:z()<.5?zahl(z()*9):''}));
    const b=blatt(...zs),s=I.erkenneSpalten(b),g=I.gruppiere(b,s),t=I.bauteile(b,s);assert.equal(t.length,g.gelesen);
    for(const x of g.gruppen){
      const m=t.filter(y=>I.gruppeVon(y)===x.schluessel);assert.equal(m.length,x.elemente);
      for(const mass of ['flaeche','laenge','volumen','anzahl']){const summe=m.reduce((a,y)=>a+(y[mass]===''?0n:R.mikro(y[mass])),0n);assert.equal(R.textAusMikro(summe,3),x.mengen[mass]===null?'0':x.mengen[mass],mass)}
    }
  }
});

test('Zwei Stände des Modells: gleich, geändert, neu, entfallen; nur über die eindeutige ID',()=>{
  const neu=teile(zeile('331','AW-01','EG','AW-001','{A1}',{w:'20',v:'3.5'}),zeile('331','AW-01','EG','AW-002','{A2}',{w:'10.25',v:'1.8'}),zeile('331','AW-01','1.OG','AW-003','{A9}',{w:'18',v:'3.15'}),
    zeile('331','AW-01','1.OG','AW-005','{A5}',{w:'6'}),zeile('332','IW-02','EG','IW-001','{B1}',{w:'7'}),zeile('351','DE-01','EG','DE-001','{C1}',{o:'80',v:'17.6'}));
  const v=I.vergleicheBauteile(alt(),neu);assert.equal(v.kennungen,true);
  const aw=v.gruppen.get('331|AW-01');assert.equal(aw.gleich,1);assert.deepEqual(aw.geaendert.map(([a,b])=>[a.id,a.flaeche,b.flaeche]),[['AW-002','12.5','10.25']]);
  assert.deepEqual(aw.neu.map(t=>t.id),['AW-005']);assert.deepEqual(aw.weg.map(t=>t.id),['AW-004']);
  assert.deepEqual(aw.unsicher.map(([a,b])=>[a.kennung,b.kennung]),[['{A3}','{A9}']],'gleiche Element-ID und Maße, andere Kennung: nicht behauptet');
  assert.equal(I.bauteileSatz(aw),'1 neu, 1 entfallen, 1 geändert, 1 nicht sicher zuzuordnen');
  // Umgehängt in eine andere Kostengruppe: dort neu mit Herkunft, hier entfallen mit Ziel.
  assert.deepEqual(v.gruppen.get('332|IW-02').neu.map(t=>[t.id,t.von]),[['IW-001','342|IW-02']]);assert.deepEqual(v.gruppen.get('342|IW-02').weg.map(t=>[t.id,t.nach]),[['IW-001','332|IW-02']]);
  assert.equal(I.bauteileSatz(v.gruppen.get('351|DE-01')),'alle gleich');
  const gleich=I.vergleicheBauteile(alt(),alt());for(const g of gleich.gruppen.values())assert.equal(I.bauteileSatz(g),'alle gleich');
});

test('Ohne eindeutige ID wird nichts gleich genannt; einzelne Zeilen ohne sie werden gezählt',()=>{
  const ohne=l=>l.map(t=>({...t,kennung:''}));
  for(const [a,b] of [[ohne(alt()),alt()],[alt(),ohne(alt())],[ohne(alt()),ohne(alt())]]){const v=I.vergleicheBauteile(a,b);assert.equal(v.kennungen,false);for(const g of v.gruppen.values()){assert.equal(g.gleich,0);assert.equal(I.bauteileSatz(g),'')}}
  const n=alt();n[0]={...n[0],kennung:''};const g=I.vergleicheBauteile(alt(),n).gruppen.get('331|AW-01');
  assert.equal(g.gleich,3);assert.equal(g.ohne,1);assert.deepEqual(g.weg.map(t=>t.id),['AW-001']);assert.equal(I.bauteileSatz(g),'1 entfallen, 1 ohne eindeutige ID');
});

test('Mehrere Zeilen je Bauteil (Schichten): sie zählen zusammen; ein neuer Aufbau ist eine Änderung, kein neues Bauteil',()=>{
  const a=teile(zeile('331','AW-01','EG','AW-001','{A1}',{w:'20'},'KS 17,5'),zeile('331','AW-01','EG','AW-001','{A1}',{w:'20'},'Putz'),zeile('331','AW-01','EG','AW-001','{A1}',{w:'5'},'Putz'));
  const b=teile(zeile('331','AW-01','EG','AW-001','{A1}',{w:'20'},'KS 24'),zeile('331','AW-01','EG','AW-001','{A1}',{w:'25'},'Putz'));
  const g=I.vergleicheBauteile(a,b).gruppen.get('331|AW-01');assert.equal(g.gleich,1);assert.deepEqual(g.geaendert.map(([x,y])=>[x.aufbau,y.aufbau]),[['KS 17,5','KS 24']]);assert.equal(g.neu.length+g.weg.length,0);
});

test('Von der Position zurück zu den Bauteilen: mit Rezept der ganze Typ, sonst die Kostengruppe; die Menge geht auf',()=>{
  const b=blatt(zeile('331','AW-01','EG','AW-001','{A1}',{w:'20'}),zeile('332','AW-01','1.OG','AW-002','{A2}',{w:'12.5'}),zeile('342','IW-02','EG','IW-001','{B1}',{w:'7'}),zeile('342','','EG','','{B2}',{w:'3'})),s=I.erkenneSpalten(b),g=I.gruppiere(b,s),t=I.bauteile(b,s);
  const leer={schema:R.SCHEMA,katalog:[],positionen:[],importe:[]},mit={...leer,rezepte:{'AW-01':{einheit:'m²',zeilen:[{kg:'331',faktor:'1'},{kg:'335',faktor:'1.1'}]}}},pos=(st,id)=>st.positionen.find(p=>p.id===id);
  // Derselbe Typ in zwei Kostengruppen: das Rezept verteilt den ganzen Typ (vorher galt nur die letzte Gruppe).
  const r=I.anwenden(mit,g.gruppen,{datum:'2027-03-01',datei:'M.xlsx',id:'import-1',modellstand:'Vorabzug 02'}).state;
  assert.equal(pos(r,'ac:AW-01:331').menge,'32.5');assert.equal(pos(r,'ac:AW-01:335').menge,'35.75');assert.match(pos(r,'ac:AW-01:331').mengenquelle.text,/^AW-01 · 2 Elemente · Import 2027-03-01 · M\.xlsx · Modell Vorabzug 02$/);
  assert.deepEqual(I.bauteileFuer(t,pos(r,'ac:AW-01:335'),r.rezepte).map(x=>x.id),['AW-001','AW-002'],'von unten nach oben');
  assert.deepEqual(['Dach','1.OG','EG','2.UG','Fundament','1. Untergeschoss','2. Obergeschoss','','Zwischenebene','KG 1'].sort((a,b)=>I.geschossRang(a)-I.geschossRang(b)),['Fundament','2.UG','1. Untergeschoss','EG','1.OG','2. Obergeschoss','Dach','Zwischenebene','KG 1','']);
  assert.equal(r.importe[0].id,'import-1');assert.equal(r.importe[0].modellstand,'Vorabzug 02');assert.equal(r.importe[0].gruppen.length,4,'aufbewahrt wird, was gelesen wurde');
  const o=I.anwenden(leer,g.gruppen,{datum:'2027-03-01'}).state;assert.equal(pos(o,'ac:AW-01:331').menge,'20');assert.equal(pos(o,'ac:AW-01:332').menge,'12.5');
  assert.deepEqual(I.bauteileFuer(t,pos(o,'ac:AW-01:332'),o.rezepte).map(x=>x.id),['AW-002']);assert.deepEqual(I.bauteileFuer(t,pos(o,'ac:ohne-342:342'),o.rezepte).map(x=>x.kennung),['{B2}']);
  assert.equal(o.importe[0].id,undefined);
});

test('Ein geändertes Rezept gilt ohne neue Datei: die zuletzt eingelesenen Mengen noch einmal verteilen',()=>{
  const b=blatt(zeile('331','AW-01','EG','AW-001','{A1}',{w:'20'}),zeile('351','DE-01','EG','DE-001','{C1}',{o:'80'})),s=I.erkenneSpalten(b),g=I.gruppiere(b,s),leer={schema:R.SCHEMA,katalog:[],positionen:[],importe:[]};
  const erst=I.anwenden(I.anwenden(leer,g.gruppen,{datum:'2027-02-01'}).state,g.gruppen,{datum:'2027-03-01',datei:'M.xlsx',id:'import-2',modellstand:'V02',zeilen:2}).state;
  assert.equal(I.neuVerteilen(leer),null);assert.equal(I.neuVerteilen(erst).anders,0,'nichts geändert, nichts zu tun');
  const mit={...erst,rezepte:{'AW-01':{einheit:'m²',zeilen:[{kg:'331',faktor:'1'},{kg:'336',faktor:'2'}]}}},r=I.neuVerteilen(mit);
  assert.equal(r.anders,1);assert.equal(r.state.positionen.find(p=>p.id==='ac:AW-01:336').menge,'40');assert.equal(r.state.importe.length,2);assert.deepEqual([r.state.importe[0].id,r.state.importe[0].datum,r.state.importe[0].modellstand,r.state.importe[0].zeilen],['import-2','2027-03-01','V02',2],'kein neuer Import');
  assert.equal(I.neuVerteilen(r.state).anders,0);
  // Rezept wieder weg: Die Position der KG 336 hat keine Menge aus der Auswertung mehr; gelöscht wird sie nicht.
  const ohne=I.neuVerteilen({...r.state,rezepte:{}});assert.equal(ohne.anders,1);assert.equal(ohne.state.positionen.find(p=>p.id==='ac:AW-01:336').ausImportEntfernt,true);assert.equal(ohne.bericht.entfernt,1);
});
