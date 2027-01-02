// Beispielbilder der Produktbibliothek (02.01.2027, Claude): Jede Leistung, die das Büro üblicherweise ansetzt, zeigt, was gemeint ist;
// ein Produkt bekommt nie ein Beispiel. Zu jeder Regel gibt es genau ein Bild, im Format der Karte und klein genug für das Telefon.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createRequire} from 'node:module';
const beispiel=createRequire(import.meta.url)('../produktbibliothek-beispiel.js');
const read=p=>readFileSync(new URL('../'+p,import.meta.url)),text=p=>read(p).toString('utf8');
const fuer=(kategorie,name,mehr={})=>(beispiel({typ:'leistung',kategorie,name,...mehr})||'').replace(/^\.\/produkt-beispiele\/|\.jpg$/g,'');
// Breite und Höhe aus dem Kopf einer JPEG-Datei (SOF0 oder SOF2).
function masse(b){let i=2;while(i<b.length){const m=b[i+1],n=b.readUInt16BE(i+2);if(m===0xc0||m===0xc2)return [b.readUInt16BE(i+7),b.readUInt16BE(i+5)];i+=2+n}return [0,0]}

test('Übliche Leistungen zeigen ihr Bild; die genauere Regel gilt vor der allgemeinen',()=>{
  const SOLL={bodenbelag:[['Saunaboden','saunaboden'],['Abdichtung unter dem Belag','abdichtung'],['Imprägnierung Naturstein','impraegnierung'],['Bodenaufbau: Estrich mit Dämmung','bodenaufbau'],['Trockenschüttung','schuettung'],
      ['Dämmung unter Estrich','daemmung'],['Belag, ableitfähig','ableitfaehig'],['Doppelboden','doppelboden'],['Hohlraumboden','doppelboden'],['Holzdeck auf der Loggia','holzdeck'],['Beschichtung, salzbeständig','salzbestaendig'],
      ['OS-Beschichtung','os-beschichtung'],['OS 8 Oberflächenschutz','os-beschichtung'],['Beschichtung, Epoxidharz','epoxid'],['Terrazzo ergänzen','terrazzo-ergaenzen'],['Terrazzo schleifen','terrazzo-schleifen'],['Terrazzo','terrazzo'],
      ['Kalkstein, geschliffen','naturstein'],['Parkett, geklebt','parkett'],['Teppichfliesen','textil'],['Feinsteinzeug 60 × 60','fliesen'],['Heizestrich, schwimmend','estrich']],
    wandbelag:[['Saunaverkleidung','saunaverkleidung'],['Glaswand Dusche','glaswand'],['Naturstein an der Wand','naturstein-wand'],['Wandfliesen','wandfliesen']],
    decke:[['Streckmetalldecke','streckmetalldecke'],['Rasterdecke','rasterdecke'],['Akustikdecke, gelocht','akustikdecke']],
    fassade:[['Lüftungslamellen','lamellen'],['Hinterlüftetes Putzsystem','putz-hinterlueftet'],['Putz auf Holzfaserdämmplatte','putz-holzfaser'],['Außenputz','aussenputz'],['Metallbekleidung','baubronze'],['Fassadenbekleidung','fassadenbekleidung']]};
  const gesehen=new Set();
  for(const [kategorie,l] of Object.entries(SOLL))for(const [name,bild] of l){assert.equal(fuer(kategorie,name),bild,name);gesehen.add(bild+'.jpg')}
  assert.deepEqual([...gesehen].sort(),[...beispiel.dateien].sort(),'jede Regel ist geprüft');
  // Auch die Familie zählt, und die Kategorie trennt Boden und Wand.
  assert.equal(fuer('bodenbelag','Belag im Bad',{familie:'Fliesen, Feinsteinzeug'}),'fliesen');assert.equal(fuer('wandbelag','Fliesen im Bad'),'wandfliesen');
});

test('Ein Produkt bekommt nie ein Beispiel, und was keine Regel kennt, auch nicht',()=>{
  assert.equal(beispiel({typ:'produkt',kategorie:'bodenbelag',name:'Parkett Eiche'}),'');assert.equal(beispiel({typ:'leistung',kategorie:'sanitaer',name:'Waschtisch'}),'');
  assert.equal(beispiel({typ:'leistung',kategorie:'bodenbelag',name:'Sonstiger Belag'}),'');assert.equal(beispiel(null),'');assert.equal(beispiel({typ:'leistung',kategorie:'decke',name:null}),'');
});

test('Zu jeder Regel genau ein Bild: 4:3, mindestens 800 Pixel breit, unter 200 kB',()=>{
  assert.deepEqual(readdirSync(new URL('../produkt-beispiele/',import.meta.url)).sort(),[...beispiel.dateien].sort());
  for(const d of beispiel.dateien){const b=read('produkt-beispiele/'+d),[w,h]=masse(b);assert.ok(w>=800&&Math.abs(w/h-4/3)<.01,d+': '+w+' × '+h);assert.ok(b.length<200*1024,d+': '+Math.round(b.length/1024)+' kB')}
  const seite=text('produktbibliothek.html');assert.ok(seite.indexOf('produktbibliothek-beispiel.js')>0&&seite.indexOf('produktbibliothek-beispiel.js')<seite.indexOf('./produktbibliothek.js'),'vor der Seite geladen');
});

test('Auf der Karte heißt die Firma ohne Rechtsform; wo der Name allein nicht reicht, bleibt der Zusatz',()=>{
  const kurz=new Function(text('produktbibliothek.js').match(/const firmaKurz=.*/)[0]+';return firmaKurz')();
  assert.deepEqual(['Wärmewerk Vertriebs GmbH','Lichtwerk Bad GmbH & Co. KG','Ceramica Nord S.p.A.','Steinwerk srl (Marke)','Beschlag Werk AG (Bad und Küche)','Rohrwerk','Ofen SE','AG Steine','',null].map(kurz),
    ['Wärmewerk','Lichtwerk Bad','Ceramica Nord','Steinwerk (Marke)','Beschlag Werk','Rohrwerk','Ofen','AG Steine','','']);
});
