// TBA Office · Gewerke des Büros (08.12.2026): Katalog, Regel KG + Text → Gewerk und die Kostenberechnung.
// Gari: «una KG no siempre es un Gewerk … La agrupación la propone el asistente y tú la corriges … definida una vez,
// sirve para la KB, la Vergabe y el Bauzeitenplan». Alle Texte sind erfunden oder allgemein.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const G=require('../gewerke.js'),R=require('../kosten-rechnen.js');
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const migration=read('supabase/migrations/'+fs.readdirSync(new URL('../supabase/migrations/',import.meta.url)).find(f=>/_office_gewerke\.sql$/.test(f)));

test('Regel: dieselbe Kostengruppe, je nach Text ein anderes Gewerk',()=>{
  const v=(kg,titel)=>G.vorschlag({kg,titel}).code;
  assert.equal(v('331','Holzrahmen-Außenwand aus KVH, Ständer 60/240'),'ZI');
  assert.equal(v('331','Außenwand UG aus Stahlbeton C25/30'),'BM');
  assert.equal(v('351','Decke aus Brettsperrholz 5-lagig'),'ZI');
  assert.equal(v('351','Decke über UG, Stahlbeton'),'BM');
  assert.equal(v('361','Dach mit Sparrenpfetten GL24h und OSB'),'ZI');
  assert.equal(v('333','Stahlstützen HEB'),'SB');
  assert.equal(v('335','Hinterlüftetes Putzsystem'),'PU');
  assert.equal(v('335','Fassadenbekleidung Aluminiumblech'),'FA');
  assert.equal(v('336','Malerarbeiten Außenwände innen, Q3 und Anstrich'),'MA');
  assert.equal(v('336','Vorsatzschale Gipskarton'),'TB');
  assert.equal(v('342','nichttragende Trockenbauwand, Metallständer'),'TB');
  assert.equal(v('342','KS-Innenwand 11,5 cm'),'BM');
  assert.equal(v('353','Heizestrich mit Trittschalldämmung'),'ES');
  assert.equal(v('353','Parkett Eiche'),'BO');
  assert.equal(v('353','Naturstein Kalkstein'),'NS');
  assert.equal(v('353','Feinsteinzeug 60/60'),'FL');
  assert.equal(v('324','Fußbodenheizung wassergeführt'),'HLS');
  assert.equal(v('324','Abdichtung Nassbereich'),'AB');
  assert.equal(v('325','Perimeterdämmung XPS unter der Bodenplatte'),'BM');
  assert.equal(v('325','Bauwerksabdichtung'),'AB');
  assert.equal(v('354','Deckenbekleidung GKF mit Spachtelung und Anstrich'),'TB','Trockenbau vor Maler, wenn beides im Text steht');
  assert.equal(v('355','Fertigteiltreppe Stahlbeton'),'BM');
  assert.equal(v('355','Stahltreppe mit Holzstufen'),'SL');
  assert.equal(v('363','Biberschwanzdeckung'),'DA');
  assert.equal(v('363','Terrasse über UG mit Gefälledämmung und Abdichtung'),'DAB');
  assert.equal(v('363','Photovoltaik-Anlage'),'ELT');
  assert.equal(v('363','Attikaverblechung Zink'),'SP');
  assert.equal(v('344','Innentür flächenbündig 80/210'),'IT');
  assert.equal(v('344','Glastür zur Sauna'),'WE');
  assert.equal(v('352','Glasbrüstung innen (Ganzglas)'),'GL');
  assert.equal(v('359','Absturzsicherung Galerie'),'SL');
  assert.equal(v('334','Fenster Aluminium mit Raffstore'),'FE','Fenster mit Sonnenschutz bleibt Fenster');
  assert.equal(v('334','Garagentor'),'SL');
  assert.equal(v('338','Raffstore außen'),'SS');
  assert.equal(v('381','Kamin mit Sichtfenster'),'KA');
  assert.equal(v('397','Baureinigung'),'RE');
  assert.equal(v('429','Saunaanlage'),'WE');
  assert.equal(v('461','Aufzug 3 Haltestellen'),'AZ');
  assert.equal(v('543','Stützwand Sichtbeton'),'BM');
  assert.equal(v('545','Pergola mit Glasdach und textilem Sonnenschutz'),'SL');
  assert.equal(v('559','Whirlpool'),'WE');
  assert.equal(v('573','Bäume und Sträucher'),'AA');
  assert.equal(v('610','Einbauschrank raumhoch'),'BT');
  assert.equal(v('610','Küche mit Geräten'),'BT');
  assert.equal(v('222','Anschlussgebühr Wasser'),'HA');
  assert.equal(v('731','Honorar Architektur'),'');
});

test('Regel: «prüfen», wenn nur die Kostengruppe passt; sicher, wenn der Text oder die KG eindeutig ist',()=>{
  assert.equal(G.vorschlag({kg:'362',titel:'2,60 × 1,15 m'}).sicher,false);
  assert.equal(G.vorschlag({kg:'355',titel:'Treppe im Technikraum'}).sicher,false);
  assert.equal(G.vorschlag({kg:'344',titel:'Pos 4'}).sicher,true);
  assert.equal(G.vorschlag({kg:'411',titel:'Abwasser'}).sicher,true);
  assert.match(G.vorschlag({kg:'331',titel:'Holzrahmen'}).regel,/KG 331: Holzbau/);
  assert.equal(G.vorschlag({kg:'',titel:'ohne'}).code,'');
  // Der Titel des Elements zählt mit (Fensterliste: Positionen heißen nur nach Maßen).
  assert.equal(G.vorschlag({kg:'345',titel:'2,10 × 1,00'},{element:'Duschwand Glas'}).code,'GL');
});

test('Katalog: Alias, Lose, «--», Namen',()=>{
  const k=G.index(null);
  assert.equal(k.aufloesen('so'),'SS');
  assert.equal(k.aufloesen('HS'),'SP');
  assert.equal(k.aufloesen('BTII'),'BTII','ein Los bleibt eigenes Gewerk');
  assert.equal(k.name('BTII'),'Schreiner (Einbaumöbel, Küche) · Los II');
  assert.equal(k.name('BT2'),'Schreiner (Einbaumöbel, Küche) · Los 2');
  assert.equal(k.aufloesen('--'),'');
  assert.equal(k.name('ZI'),'Holzbau (Zimmerer)');
  assert.equal(k.eintrag('FE').vorlauf,10);
  // Ein Katalog aus der Datenbank (vorlauf_wochen) gilt vor dem Standard.
  const db=G.index([{code:'FE',name:'Fenster',block:'huelle',vorlauf_wochen:12,aliase:['FT'],aktiv:true}]);
  assert.equal(db.eintrag('FT').code,'FE');assert.equal(db.eintrag('FE').vorlauf,12);assert.equal(db.name('ZI'),'');
});

test('Vergabeeinheit: Gewerk aus dem Titel des Kostenvergleichs',()=>{
  for(const [t,c] of [['Holzbau','ZI'],['Fenster','FE'],['Aufzug','AZ'],['Sauna','WE'],['Kamin','KA'],['Schreiner: Küche mit Backofen','BT'],
    ['Sanitäranlagen','HLS'],['Dachabdichtung','DAB'],['Pflasterarbeiten','AA'],['Bodenbelag','BO'],['Bodenbeläge','BO'],['Gerüst','BM'],['Baustelleneinrichtung','BM'],['Unbekannt','']])assert.equal(G.ausTitel(t),c,t);
});

test('Wirksam: was in GW steht, gilt; sonst der Vorschlag',()=>{
  assert.deepEqual(G.wirksam({kg:'331',titel:'Holzrahmen',gewerk:'bm'}),{code:'BM',quelle:'gesetzt',sicher:true,regel:'in der Spalte GW eingetragen'});
  assert.equal(G.wirksam({kg:'331',titel:'Holzrahmen'}).code,'ZI');
  assert.equal(G.wirksam({kg:'331',titel:'Holzrahmen'}).quelle,'regel');
  assert.equal(G.wirksam({kg:'338',gewerk:'SO'}).code,'SS');
  assert.equal(G.wirksam({kg:'331',titel:'Holzrahmen',gewerk:'--'}).code,'');
});

test('Kostenberechnung: dieselbe Summe, nach Gewerken aufgeteilt; der Stand bleibt unverändert',()=>{
  const st={schema:R.SCHEMA,ustProzent:'19',katalog:[{kg:'300',titel:'Bauwerk'},{kg:'330',titel:'Außenwände'},{kg:'331',titel:'Tragende Außenwände'}],
    positionen:[{id:'a',kg:'331',titel:'Außenwand UG Stahlbeton',modus:'betrag',betrag:'1000'},
      {id:'b',kg:'331',titel:'Holzrahmen-Außenwand',modus:'betrag',betrag:'2000'},
      {id:'c',kg:'331',titel:'Holzrahmen, vom Büro dem Rohbau zugeordnet',modus:'betrag',betrag:'500',gewerk:'BM'}]};
  const vorher=JSON.stringify(st);
  const kopie={...st,positionen:st.positionen.map(p=>({...p,gewerk:G.wirksam(p).code}))};
  const e=R.berechne(kopie);
  assert.equal(e.gewerke.get('BM').bekanntCent,150000n);
  assert.equal(e.gewerke.get('ZI').bekanntCent,200000n);
  assert.equal(e.gesamt.bekanntCent,350000n);
  assert.equal(JSON.stringify(st),vorher);
});

test('Katalog in der Datenbank gleich dem Standard in gewerke.js; RLS, kein Löschen',()=>{
  const werte=[...migration.matchAll(/\('([A-ZÄÖÜ0-9]+)', '([^']+)', (?:array\[([^\]]*)\]|'\{\}')::text\[\], '(\w+)', (\d+), (\d+), (true|false), (?:array\[([^\]]*)\]|'\{\}')::text\[\]\)/g)];
  assert.equal(werte.length,G.STANDARD.length);
  werte.forEach((w,i)=>{
    const g=G.STANDARD[i],liste=x=>x?x.split(',').map(s=>s.replace(/'/g,'')):[];
    assert.deepEqual([w[1],w[2],liste(w[3]),w[4],Number(w[6]),w[7]==='true',liste(w[8])],[g.code,g.name,[...g.stlb],g.block,g.vorlauf,g.witterung,[...g.aliase]],g.code);
  });
  assert.match(migration,/alter table public\.office_gewerke enable row level security;/);
  assert.match(migration,/for select to authenticated using \(\(select private\.office_is_member\(\)\)\)/);
  assert.match(migration,/for insert to authenticated with check \(\(select private\.office_can_lead\(\)\)\)/);
  assert.match(migration,/grant select, insert, update on public\.office_gewerke to authenticated;/);
  assert.doesNotMatch(migration,/\bdelete\s+from\b|\bdrop\s+(table|policy|column|function)\b|\btruncate\b|grant[^;]*delete/i);
  assert.match(migration,/new\.code := old\.code;/,'das Kürzel bleibt beim Ändern');
  const verify=read('.github/workflows/verify.yml');
  assert.match(verify,/tests\/sql\/office-gewerke-acceptance\.sql/);
});

test('Seite: Gewerk nur in der Kopie für die Rechnung, Vorschlag grau, Katalog nur ändern oder anlegen',()=>{
  const kb=read('kostenberechnung.js'),html=read('kostenberechnung.html'),css=read('kostenberechnung.css');
  assert.ok(html.indexOf('gewerke.js?v=2')>0&&html.indexOf('gewerke.js?v=2')<html.indexOf('kostenberechnung.js?v='),'Modul vor der Seite');
  assert.match(kb,/calc=R\.berechne\(mitGewerken\(st\)\)/);
  assert.match(kb,/return w\.code===R\.gewerkKurz\(p\.gewerk\)\?p:\{\.\.\.p,gewerk:w\.code\};/,'nur eine Kopie');
  assert.doesNotMatch(kb,/p\.gewerk=w\.code|st\.positionen\[[^\]]+\]\.gewerk=/);
  assert.match(kb,/zelle\('gw',gwFeld\(k\+'gewerk',p\)\)/);
  assert.match(kb,/from\('office_gewerke'\)\.update\(\{\[feld\]:w\}\)\.eq\('code',code\)/);
  assert.match(kb,/from\('office_gewerke'\)\.insert\(\{code,name,block,reihenfolge:max\+10\}\)/);
  assert.doesNotMatch(kb,/office_gewerke'\)\.delete/);
  assert.match(css,/\.ktab \.c-gw \.ci\.gw-auto::placeholder,\.ktab \.c-gw \.ct\.gw-auto\{color:var\(--m-ink-faint\)\}/);
  assert.match(css,/gw-pruefen\{color:var\(--m-attention\)\}/);
});
