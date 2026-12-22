// Adresse mit Vorschlägen und Karte (22.12.2026): aus Treffern werden vollständige Adressen, die Karte steht um den Punkt, und beide
// Seiten binden dasselbe Feld ein. Ohne Netz; erfundene Orte.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const A=createRequire(import.meta.url)('../adresse-feld.js'),AN=createRequire(import.meta.url)('../projektangaben-kern.js'),read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const f=(p,c=[10.9,48.4])=>({type:'Feature',geometry:{type:'Point',coordinates:c},properties:{countrycode:'DE',...p}});

test('Vorschläge: Straße mit Nummer, Postleitzahl, Ort, Bundesland und Punkt; die getippte Nummer bleibt, wenn die Karte sie nicht kennt',()=>{
  const l=A.vorschlaege({features:[f({type:'house',street:'Lindenweg',housenumber:'32',postcode:'86999',city:'Musterstadt',district:'Nord',state:'Bayern'}),f({type:'street',name:'Lindenweg',postcode:'78999',city:'Tannberg',state:'Baden-Württemberg'}),f({type:'house',street:'Lindenweg',housenumber:'32',postcode:'86999',city:'Musterstadt',state:'Bayern'}),
    f({type:'city',name:'Lindau',state:'Bayern'}),f({type:'house',street:'Lindenweg',housenumber:'1',city:'Drüben',countrycode:'AT'}),{geometry:null}]},'Lindenweg 32');
  assert.deepEqual(l.map(t=>[t.text,t.land,t.haus]),[['Lindenweg 32, 86999 Musterstadt','BY',true],['Lindenweg 32, 78999 Tannberg','BW',false],['Lindau','BY',false]]);assert.deepEqual([l[0].lat,l[0].lon,l[0].teil],[48.4,10.9,'Nord']);assert.deepEqual(A.vorschlaege(null,'x'),[]);
  assert.deepEqual(['Lindenweg 7 a, Tannberg','Am Hang 3-5','Straße des 17. Juni','86199 Augsburg'].map(A.nummerAus),['7 a','3-5','','']);assert.ok(A.FLST.test('Gemarkung Tannberg 512/3')&&!A.FLST.test('Lindenweg 7, Tannberg'));
  // Dieselben Bundesländer wie in den Angaben zum Projekt.
  assert.deepEqual(Object.entries(A.LAND).map(([n,k])=>k+n).sort(),AN.LAENDER.filter(([k])=>!['AT','XX'].includes(k)).map(([k,n])=>k+n).sort());
});
test('Karte: der Punkt liegt in der Mitte, die Weite stimmt in Metern; Flurstücke nur in Bayern, Luftbild in Bayern und Baden-Württemberg',()=>{
  const u=new URL(A.kartenUrl('karte',{lat:48.4,lon:10.9},{b:800,h:352,weite:260})),[x0,y0,x1,y1]=u.searchParams.get('bbox').split(',').map(Number),[x,y]=A.mercator(48.4,10.9);assert.ok(Math.abs((x0+x1)/2-x)<.2&&Math.abs((y0+y1)/2-y)<.2);assert.ok(Math.abs((x1-x0)*Math.cos(48.4*Math.PI/180)-260)<.5);assert.ok(Math.abs((x1-x0)/(y1-y0)-800/352)<.01);assert.equal(u.searchParams.get('format'),'image/png');
  const k=l=>A.arten(l).map(([,x])=>x.name);assert.deepEqual([k('BY'),k('BW'),k('HE')],[['Karte','Flurstücke','Luftbild'],['Karte','Luftbild'],['Karte']]);
});
test('Einbindung: in den Angaben zum Projekt und in der Machbarkeit; Farben nur aus den Tokens; kein Schlüssel',()=>{
  for(const p of ['projektbeginn.html','machbarkeit.html']){const h=read(p);assert.ok(h.indexOf('./adresse-feld.js?v=1')>0&&h.indexOf('./adresse-feld.js?v=1')<h.indexOf(p.replace('.html','.js?v=')),p);assert.match(h,/adresse-feld\.css\?v=1/)}
  assert.ok(!/#[0-9a-f]{3,8}\b/i.test(read('adresse-feld.css').replace(/\/\*[\s\S]*?\*\//g,'')));assert.ok(!/api[_-]?key|token=/i.test(read('adresse-feld.js')));
});
