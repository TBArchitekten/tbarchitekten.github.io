// Mustermappe, Schritt 3 (20.12.2026): Anforderungen einer Position gegen die Kennwerte der Varianten.
// Feste Regeln, keine KI; erfundene Produkte und Werte.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';

const require=createRequire(import.meta.url);
const A=require('../anforderungen-kern.js');
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const st=(a,m)=>A.pruefe(a,m).status;

const DIELE=[{feld:'Format',wert:'1.200 × 190 mm'},{feld:'Stärke',wert:'14 mm'},{feld:'Nutzschicht',wert:'3,5 mm'},{feld:'Oberfläche',wert:'geölt'},
  {feld:'Brandverhalten',wert:'Cfl-s1'},{feld:'Rutschhemmung',wert:'R9'},{feld:'Fußbodenheizung',wert:'geeignet'},{feld:'Nutzungsklasse',wert:'23 / 33'},
  {feld:'Wärmedurchlasswiderstand',wert:'0,09 m²K/W'}];
const FLIESE=[{feld:'Format',wert:'60 × 60 cm'},{feld:'Stärke',wert:'9,5 mm'},{feld:'Rutschhemmung',wert:'R10 (matt), R11 (strukturiert)'},
  {feld:'Barfußbereich',wert:'Bewertungsgruppe A+B'},{feld:'Brandverhalten',wert:'A1fl'},{feld:'Abriebklasse',wert:'PEI IV'},{feld:'Frostbeständigkeit',wert:'frostbeständig'}];

test('Anforderungen aus dem Text: je Zeile, «·», «;» oder Komma vor einem neuen Begriff',()=>{
  assert.deepEqual(A.teile('R10 · Aufbau ≤ 15 mm; Brandverhalten A2-s1, d0\nWärmedurchlasswiderstand ≤ 0,15 m²K/W, für Fußbodenheizung'),
    ['R10','Aufbau ≤ 15 mm','Brandverhalten A2-s1, d0','Wärmedurchlasswiderstand ≤ 0,15 m²K/W','für Fußbodenheizung']);
  assert.deepEqual(A.teile(''),[]);
  assert.equal(A.teile(Array.from({length:20},(_,i)=>'Punkt '+i).join(' · ')).length,A.MAX,'höchstens zwölf');
});

test('Klassen: Rutschhemmung, Barfußbereich, Brandverhalten, Nutzungs- und Abriebklassen',()=>{
  assert.equal(st('R9',DIELE),'ja');
  assert.equal(st('Rutschhemmung R10',DIELE),'nein');
  assert.equal(st('R10',FLIESE),'ja','alle Oberflächen reichen');
  assert.equal(st('R11',FLIESE),'pruefen','nur die strukturierte reicht');
  assert.equal(st('R12',FLIESE),'nein');
  assert.equal(st('R10',[{feld:'Oberfläche',wert:'poliert'}]),'fehlt');
  assert.equal(st('Barfußbereich B',FLIESE),'ja');
  assert.equal(st('Barfußbereich Bewertungsgruppe C',FLIESE),'nein');
  assert.equal(st('Brandverhalten Cfl-s1',DIELE),'ja');
  assert.equal(st('Bfl-s1',DIELE),'nein','Klasse B verlangt, C vorhanden');
  assert.equal(st('Cfl-s1',FLIESE),'ja','A1fl ist besser als jede andere Klasse');
  assert.equal(st('Brandverhalten A2-s1, d0',[{feld:'Brandverhalten',wert:'A2-s2,d0'}]),'nein','Rauch s2 statt s1');
  assert.equal(st('Brandverhalten A2-s1, d0',[{feld:'Brandverhalten',wert:'A2'}]),'pruefen','s und d fehlen im Datenblatt');
  assert.equal(st('Brandverhalten B1',[{feld:'Baustoffklasse',wert:'B1 nach DIN 4102'}]),'ja');
  assert.equal(st('Brandverhalten B1',DIELE),'pruefen','DIN 4102 und DIN EN 13501-1 sind nicht gleichzusetzen');
  assert.equal(st('Bfl-s1',[{feld:'Brandverhalten',wert:'B-s1,d0'}]),'pruefen','Klasse für Wände, nicht für Böden');
  assert.equal(st('Nutzungsklasse 33',DIELE),'ja');
  assert.equal(st('Nutzungsklasse 34',DIELE),'nein');
  assert.equal(st('AC4',[{feld:'Abriebklasse',wert:'AC5'}]),'ja');
  assert.equal(st('AC4',[{feld:'Abriebklasse',wert:'AC3'}]),'nein');
  assert.equal(st('PEI 4',FLIESE),'ja','römische Ziffern');
  assert.equal(st('PEI V',FLIESE),'nein');
  assert.equal(A.pruefe('Strategie B',DIELE).art,'text','ein einzelner Buchstabe ist keine Brandklasse');
});

test('Zahlen mit Einheit: Begriff, Operator, Umrechnung, mehrere Werte',()=>{
  assert.deepEqual(A.pruefe('Aufbau ≤ 15 mm',DIELE),{art:'zahl',status:'ja',merkmal:{feld:'Stärke',wert:'14 mm'},hinweis:''});
  assert.equal(st('Aufbau ≤ 1,2 cm',DIELE),'nein','14 mm sind 1,4 cm');
  assert.equal(st('Stärke mind. 15 mm',DIELE),'nein');
  assert.equal(st('Stärke max. 14 mm',DIELE),'ja');
  assert.equal(st('Stärke < 14 mm',DIELE),'nein');
  assert.equal(st('Nutzschicht ≥ 2,5 mm',DIELE),'ja');
  assert.equal(st('Nutzschicht ab 4 mm',DIELE),'nein');
  assert.equal(st('Wärmedurchlasswiderstand ≤ 0,15 m²K/W',DIELE),'ja');
  assert.equal(st('Stärke ≤ 12 mm',[{feld:'Stärke',wert:'10 / 12 / 14 mm'}]),'pruefen','je nach Ausführung');
  assert.equal(st('Stärke ≤ 16 mm',[{feld:'Stärke',wert:'10–14 mm'}]),'ja');
  assert.equal(st('Stärke ≤ 8 mm',[{feld:'Stärke',wert:'10–14 mm'}]),'nein');
  assert.equal(st('Stärke ≤ 15 mm',[{feld:'Stärke',wert:'auf Anfrage'}]),'pruefen','Feld da, keine Zahl');
  assert.equal(st('Aufbau ≤ 15 mm',[{feld:'Format',wert:'1.200 × 190 mm'},{feld:'Nutzschicht',wert:'4 mm'}]),'fehlt','eine Länge nie aus einem anderen Feld');
  assert.equal(st('Rw ≥ 42 dB',[{feld:'Schalldämmung',wert:'Rw 44 dB'}]),'ja');
  assert.equal(st('≥ 40 dB',[{feld:'Prüfwert',wert:'38 dB'}]),'nein','eindeutige Einheit ohne Begriff');
  assert.equal(st('Format 60 × 60 cm',FLIESE),'ja');
  assert.equal(st('Format 600 × 600 mm',FLIESE),'ja','umgerechnet');
  assert.equal(st('Format 30 × 60 cm',FLIESE),'nein');
  assert.equal(st('Format 1200 × 190 mm',DIELE),'ja','Tausenderpunkt im Datenblatt');
  assert.equal(st('Format 60 × 120 cm',[{feld:'Format',wert:'30 × 60 cm, 60 × 60 cm, 60 × 120 cm'}]),'ja','eines von mehreren Formaten');
  assert.equal(st('Format 60 × 60 cm',[{feld:'Format',wert:'nach Wahl'}]),'pruefen');
  assert.deepEqual(A.formate('1.200 × 190 × 14 mm'),[[1200,190,14]]);
  assert.equal(A.zahlenIn('1.200 × 190 mm','mm').join(),'1200,190','Tausenderpunkt');
  assert.deepEqual(A.zahlAnforderung('max. 15 mm Aufbau'),{op:'le',wert:15,einheit:'mm',label:'aufbau',ohneOperator:false});
  assert.equal(A.zahlAnforderung('Uw ≤ 0,95 W/(m²K)').einheit,'w/m²k');
});

test('Eignungen und Freitext',()=>{
  assert.equal(st('für Fußbodenheizung geeignet',DIELE),'ja');
  assert.equal(st('Fußbodenheizung',[{feld:'Fußbodenheizung',wert:'nicht geeignet'}]),'nein');
  assert.equal(st('Fußbodenheizung',[{feld:'Fußbodenheizung',wert:'bedingt geeignet'}]),'pruefen');
  assert.equal(st('FBH geeignet',FLIESE),'fehlt');
  assert.equal(st('frostbeständig',FLIESE),'pruefen','steht im Datenblatt: von Hand prüfen');
  assert.equal(st('wasserfest',DIELE),'fehlt');
});

test('Matrix je Variante und kurzer Text für den Assistenten',()=>{
  const m=A.matrix('R10 · Aufbau ≤ 15 mm · Brandverhalten Cfl-s1 · wasserfest',[{id:'A',merkmale:DIELE},{id:'B',merkmale:FLIESE},{id:'',merkmale:[]}]);
  assert.equal(m.zeilen.length,4);
  assert.deepEqual(m.zeilen.map(z=>[z.anforderung,z.je.A.status,z.je.B.status]),
    [['R10','nein','ja'],['Aufbau ≤ 15 mm','ja','ja'],['Brandverhalten Cfl-s1','ja','ja'],['wasserfest','fehlt','fehlt']]);
  assert.deepEqual(m.summe,{A:{ja:2,nein:1,pruefen:0,fehlt:1},B:{ja:3,nein:0,pruefen:0,fehlt:1}});
  assert.equal(A.kurzText(m,'A'),'2 von 4 erfüllt; nicht: R10; keine Angabe: wasserfest');
  assert.equal(A.kurzText(A.matrix('',[{id:'A',merkmale:DIELE}]),'A'),'');
  assert.deepEqual(Object.keys(A.STATUS),['ja','nein','pruefen','fehlt']);
});

test('Kopie im Lesewerkzeug des Assistenten ist gleich',()=>{
  assert.equal(read('supabase/functions/office-werkzeug-lesen/anforderungen-kern.js'),read('anforderungen-kern.js'));
});
