// Rechnungen am Bau (29.12.2026, rechnung-kern.js): lesen, jede Zahl im Blatt wiederfinden, gegen Auftrag, Nachträge und frühere Abschläge prüfen. Alles erfunden, ohne Netz.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import * as F from './fixtures/kostenverfolgung.mjs';
const require=createRequire(import.meta.url),RE=require('../rechnung-kern.js'),L=require('../lv-kern.js'),P=require('../preisspiegel-kern.js'),D=require('../vergabe-dokumente.js');
const zeilen=()=>RE.zeilen(F.blattText()),lesung=(mehr={})=>RE.normal({...F.GELESEN(),...mehr},zeilen());
const v=F.VERGABEN[0].state,vertrag=RE.vertragAus(D.auftragsLv(v.lv,P.preisspiegel(v.lv,v.angebote.map(a=>a.gaeb)),0));
const NT=F.NACHTRAEGE.filter(n=>n.auftrag_id===F.A(1)).map(n=>({nr:n.nr,titel:n.titel,stand:n.stand,cent:n.angebot_cent}));
const fall=(mehr={})=>({lesung:lesung(),auftrag:{firma:'Baufirma Muster GmbH',titel:'Rohbau',cent:43170000},projekt:{name:'Haus am Hang',nummer:'2701',adresse:''},vertrag,nachtraege:NT,vor:21200000,gezahlt:23966600,andere:['2027-91','2027-92'],menge:p=>p.oz==='02.0030'?{menge:'161.4',einheit:'m²',wo:'Im Modell',position:'p:kv2'}:null,...mehr});
const kurz=l=>l.map(b=>[b.art,b.text]);

test('Der Text des Blatts: Zeilen mit Lage, und was privat ist, bleibt hier', ()=>{
  const l=zeilen();assert.equal(l.length,F.BLATT_ZEILEN.length);assert.equal(l[10].text,'02.0030 | Bodenplatte, Stahlbeton | 186,000 m² | 170,00 | 31.620,00');
  const t=RE.fuerKI(l);assert.match(t,/^1-1\tBaufirma Muster GmbH\n/);assert.doesNotMatch(t,/DE12|5407|1234567/);assert.match(t,/14 Tagen mit 2 % Skonto/);
  assert.equal(RE.schwaerze('Steuernummer 143/123/12345, USt-IdNr. DE123456789, rechnung@bau.example'),'…, …, …');
  assert.equal(RE.schwaerze('Bodenplatte 186,000 m² 170,00 31.620,00 vom 27.04.2027'),'Bodenplatte 186,000 m² 170,00 31.620,00 vom 27.04.2027','Zahlen der Rechnung bleiben');
  assert.deepEqual([...RE.zahlenIn('31 620,00 und 1.234 und -5,5')].sort(),['-5.5','1.234','1234','31620','5.5']);
});
test('Die Lesung: jede Zahl steht in der Zeile, die das Modell nennt', ()=>{
  const x=lesung();assert.deepEqual(x.unbelegt,[]);assert.ok(x.positionen.every(p=>!p.unbelegt));
  assert.deepEqual([x.firma,x.nummer,x.datum,x.nr,x.leistung,x.netto,x.ust,x.brutto],['Baufirma Muster GmbH','2027-118','2027-04-27',3,28600000,7400000,1406000,8806000]);
  // Eine erfundene Zahl fällt auf, auch wenn sie fast stimmt.
  const y=lesung({brutto:'88600.00',positionen:F.GELESEN().positionen.map((p,i)=>i===3?{...p,menge:'168'}:p)});assert.deepEqual(y.unbelegt,['brutto']);assert.deepEqual(y.positionen[3].unbelegt,['menge']);
  assert.deepEqual(RE.normal({leistung:'abc',positionen:'x',datum:'2027-02-31'},zeilen()).positionen,[]);
});
test('Prüfen: was passt, was fehlt und was es kostet', ()=>{
  const l=RE.pruefe(fall());
  assert.deepEqual(kurz(l),[['gut','Firma, Auftrag und Bauvorhaben passen'],['gut','Richtig gerechnet, frühere Abschläge abgezogen'],['gut','Nachtrag N1 ist beauftragt'],['frage','Bodenplatte, Stahlbeton, 25 cm: 186\u00a0m² abgerechnet, im Auftrag 160\u00a0m²']]);
  const m=l[3];assert.equal(m.dazu,'Das Aufmaß fehlt. Im Modell sind es 161,4\u00a0m². Über zehn Prozent mehr: Für den Teil darüber kann ein neuer Preis verlangt werden (VOB/B § 2 Abs. 3).');assert.deepEqual([m.position,m.vorschlag,m.ziel],[3,{menge:'161.4'},'p:kv2']);
  assert.equal(RE.bisHeute(lesung()),28600000);assert.equal(RE.korrekturen(lesung(),{positionen:{3:m.vorschlag}}).cent,2743800-3162000);assert.equal(RE.korrekturen(lesung(),{positionen:{8:{betrag:0},3:{ep:'160'}}}).cent,-1240000-186000);assert.equal(RE.korrekturen(null,{}).cent,0);
});
test('Prüfen: andere Firma, falscher Abzug, offener Nachtrag, anderer Preis, zu viel', ()=>{
  assert.match(kurz(RE.pruefe(fall({auftrag:{firma:'Zimmerei Beispiel',cent:43170000}})))[0][1],/kommt von «Baufirma Muster GmbH», der Auftrag ging an «Zimmerei Beispiel»/);
  assert.ok(kurz(RE.pruefe(fall({projekt:{name:'Hof am See',nummer:'2702',adresse:''}}))).some(b=>b[0]==='frage'&&/Bauvorhaben steht «Haus am Hang»/.test(b[1])));
  assert.ok(kurz(RE.pruefe(fall({vor:20000000}))).some(b=>b[0]==='frage'&&/zieht die Firma 212\.000,00 € ab, geprüft sind 200\.000,00 €/.test(b[1])));
  // Viele Firmen ziehen ab, was gezahlt wurde: brutto, ohne Einbehalt und Skonto.
  assert.ok(kurz(RE.pruefe(fall({lesung:lesung({abzuege:[{art:'abschlag',text:'Zahlungen',nr:null,netto:null,brutto:'239666.00',zeile:''}]})}))).some(b=>b[1]==='Richtig gerechnet, frühere Abschläge abgezogen'));
  assert.ok(kurz(RE.pruefe(fall({nachtraege:NT.map(n=>({...n,stand:'offen'}))}))).some(b=>b[1]==='Nachtrag N1 ist noch nicht beauftragt'));
  assert.ok(kurz(RE.pruefe(fall({nachtraege:[]}))).some(b=>b[1]==='Nachtrag N1 ist im Office nicht bekannt'));
  assert.ok(kurz(RE.pruefe(fall({nachtraege:NT.map(n=>({...n,cent:1000000}))}))).some(b=>b[1]==='Nachtrag N1: 12.400,00 € abgerechnet, beauftragt sind 10.000,00 €'));
  assert.ok(kurz(RE.pruefe(fall({vertrag:vertrag.map(p=>p.oz==='03.0010'?{...p,ep:'210'}:p)}))).some(b=>/^Außenwände Untergeschoss, Stahlbeton: 214\u00a0€ je m² abgerechnet, im Auftrag 210\u00a0€$/.test(b[1])));
  assert.ok(kurz(RE.pruefe(fall({auftrag:{firma:'Baufirma Muster GmbH',cent:28000000}}))).some(b=>b[1]==='Bis heute 286.000,00 € abgerechnet, beauftragt sind 280.000,00 €'));
  assert.ok(kurz(RE.pruefe(fall({andere:['2027-118']}))).some(b=>b[1]==='Die Rechnungsnummer 2027-118 gibt es schon'));
});
test('Prüfen: ein Rechenfehler der Firma, und eine Rechnung, die nur die neue Leistung nennt', ()=>{
  const p=F.GELESEN().positionen.map((x,i)=>i===1?{...x,betrag:'9900.00'}:x),l=RE.pruefe(fall({lesung:lesung({positionen:p})}));
  const r=l.filter(b=>b.key==='rechnen');assert.equal(r[0].text,'Hinterfüllen und verdichten: 350 m³ × 28 € sind 9.800,00 €, auf der Rechnung stehen 9.900,00 €');assert.deepEqual(r[0].vorschlag,{betrag:980000});assert.match(r[1].text,/^Die Positionen ergeben 286\.100,00 €/);assert.ok(!l.some(b=>b.key==='summe'));
  const neu=lesung({leistung:'74000.00',netto:'74000.00',abzuege:[],positionen:[]});assert.ok(kurz(RE.pruefe(fall({lesung:neu}))).some(b=>b[1]==='Frühere Abschläge sind nicht abgezogen'));
  assert.equal(RE.bisHeute(neu,21200000,true),28600000);assert.equal(RE.bisHeute({...neu,kumuliert:false},21200000),28600000);assert.equal(RE.bisHeute(neu,21200000),7400000);
});
test('Auf dem Blatt: die Zeile mit der Frage und die gelesenen Summen', ()=>{
  const l=zeilen(),m=RE.marken(lesung(),l,RE.pruefe(fall()));
  const f=m.find(x=>x.art==='frage');assert.equal(f.position,3);assert.deepEqual([f.x,f.b],[56,490+45-56]);assert.deepEqual(m.filter(x=>x.key).map(x=>x.key),['leistung','netto','brutto','nummer','datum','zeitraum']);
  const b=m.find(x=>x.key==='leistung');assert.equal(b.x,490,'nur die Zahl, nicht die ganze Zeile');
});
