// Kostenvergleich (30.11.2026): Rechenkern mit erfundenen Bietern und einer kleinen Kostenberechnung, ohne Projektdaten.
// Geprüft wird ohne Netz: Stand lesen, netto und brutto (die eingegebene Seite bleibt genau), «nicht angeboten» ist nie
// 0 €, unvollständige Summen, Nachlass und Skonto, günstigster und auffällige Werte, Rang und Abweichungen, die
// Kostenberechnung live (Kostengruppen und Positionen, ohne doppelt zu zählen), die Übernahme als Angebot und der
// Preisspiegel für Excel.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const R=require('../kosten-rechnen.js'),K=require('../kostenvergleich-kern.js');

const katalog=[{kg:'300',titel:'Bauwerk'},{kg:'330',titel:'Außenwände'},{kg:'331',titel:'Tragende Außenwände'},{kg:'335',titel:'Außenbekleidungen'},
  {kg:'350',titel:'Decken'},{kg:'351',titel:'Deckenkonstruktionen'},{kg:'390',titel:'Sonstiges'},{kg:'391',titel:'Baustelleneinrichtung'},{kg:'392',titel:'Gerüste'}];
const kobe=()=>({schema:R.SCHEMA,ustProzent:'19',kostenstand:'2026-Q4',indizes:[],katalog,gruppen:{},elemente:[],regionalfaktor:{wert:''},zuschlag:{wert:''},
  positionen:[
    {id:'k1',kg:'331',titel:'Holzrahmenwand',modus:'menge',menge:'100',einheit:'m²',mengenquelle:{art:'manuell'},kennwert:{art:'annahme',wert:'500'}},
    {id:'k2',kg:'335',titel:'Putz',modus:'betrag',betrag:'20000',kennwert:{art:'annahme'}},
    {id:'k3',kg:'391',titel:'Einrichten',modus:'betrag',betrag:'38250',kennwert:{art:'annahme'}},
    {id:'k4',kg:'392',titel:'Gerüst',modus:'betrag',betrag:'21000',kennwert:{art:'annahme'}},
    {id:'k5',kg:'351',titel:'Decke Holz',modus:'betrag',betrag:'71350',kennwert:{art:'annahme'}},
    {id:'k6',kg:'351',titel:'Decke alt',modus:'betrag',betrag:'999',kennwert:{art:'annahme'},status:'entfaellt'}]});
function vergleich(){
  const st=K.leer({titel:'Holzbau',heute:'2026-09-25'});
  st.bieter=[{id:'b1',name:'Bieter A',angebot:'2026-08-28',art:'richtpreis',brutto:true},{id:'b2',name:'Bieter B',angebot:'2026-08-07',art:'angebot',brutto:false}];
  st.zeilen=[
    {id:'z1',titel:'Einrichtung, Gerüst',gruppe:'vergleichbar',kobe:{kgs:['391','392']},werte:{b1:{betrag:'48219.37',umfang:'ohne Statik'},b2:{betrag:'43800'}}},
    {id:'z2',titel:'Außenwände inkl. Putz',gruppe:'vergleichbar',kobe:{positionen:['k1','k2']},werte:{b1:{betrag:'211904.55'},b2:{betrag:'176230.4',umfang:'mit Installationsebene'}}},
    {id:'z3',titel:'Decken',gruppe:'vergleichbar',kobe:{positionen:['k5','k6']},werte:{b1:{betrag:'69871.18'},b2:{betrag:'21400'}}},
    {id:'z4',titel:'Innentüren',gruppe:'weitere',werte:{b1:{betrag:'512.4',status:'nicht_vergleichbar',umfang:'nur Aufpreis'},b2:{betrag:'58600'}}}];
  return st;
}

test('Stand lesen: unbekannte Felder und Bieter fallen weg, Beträge und Prozente kanonisch',()=>{
  const st=K.normalisiere({titel:'  Test  ',ustProzent:'abc',bieter:[{id:'b1',name:'A',angebot:'2026-02-30',nachlass:'3,5'},{id:'b1',name:'doppelt'},{id:'x y',name:'falsch'}],
    zeilen:[{id:'z1',titel:'Zeile',gruppe:'egal',werte:{b1:{betrag:'-5',status:'erfunden'},b9:{betrag:'1'}},kobe:{kgs:['331','99','331'],positionen:['p1']}}],
    vergabe:{bieter:'b9',text:'x'},hack:1});
  assert.equal(st.schema,K.SCHEMA);assert.equal(st.titel,'Test');assert.equal(st.ustProzent,'19');
  assert.deepEqual(st.bieter.map(b=>b.id),['b1']);assert.equal(st.bieter[0].angebot,'','30. Februar gibt es nicht');
  assert.equal(st.bieter[0].nachlass,'','Prozent mit Punkt; ein Komma kommt nur aus dem Feld (eingabe)');
  assert.equal(st.zeilen[0].gruppe,'vergleichbar');assert.deepEqual(Object.keys(st.zeilen[0].werte),['b1']);
  assert.deepEqual(st.zeilen[0].werte.b1,{betrag:'',umfang:'',status:''},'negativ ist kein Angebot');
  assert.deepEqual(st.zeilen[0].kobe.kgs,['331']);assert.equal(st.vergabe.bieter,'');assert.equal(st.hack,undefined);
  assert.equal(K.eingabe('1.250,50',R),'1250.5');assert.equal(K.eingabe('1250',R),'1250');assert.equal(K.eingabe('',R),'');
  assert.equal(K.eingabe('-5',R),null);assert.equal(K.eingabe('zwölf',R),null);
});

test('Netto und brutto: die eingegebene Seite bleibt genau; Summen, Rang und Abweichungen',()=>{
  const r=K.rechne(vergleich(),{R,kobe:kobe()});
  const z1=r.zeilen.find(z=>z.id==='z1');
  assert.deepEqual(z1.werte.b1.wert,{netto:4052048n,brutto:4821937n},'48.219,37 € brutto ÷ 1,19');
  assert.deepEqual(z1.werte.b2.wert,{netto:4380000n,brutto:5212200n},'43.800 € netto × 1,19 = 52.122,00 €');
  assert.deepEqual(z1.kobe.wert,{netto:5925000n,brutto:7050750n},'KG 391 und 392 live: 59.250 € netto, 70.507,50 € brutto');
  const z3=r.zeilen.find(z=>z.id==='z3');
  assert.equal(z3.kobe.wert.netto,7135000n,'die Position außerhalb der Summe zählt nicht');
  assert.equal(z3.guenstigster,'b2');assert.deepEqual(z3.auffaellig,['b2'],'21.400 € netto gegen 58.715 € und 71.350 €');
  const a=r.bieter.b1,b=r.bieter.b2;
  assert.equal(a.vergleichbar.brutto,4821937n+21190455n+6987118n,'brutto genau die Summe der Eingaben');
  assert.equal(b.vergleichbar.netto,4380000n+17623040n+2140000n,'netto genau die Summe der Eingaben');
  assert.equal(a.weitere.brutto,0n,'nicht vergleichbar zählt nicht, auch nicht in den weiteren Leistungen');
  assert.equal(b.weitere.netto,5860000n);
  assert.equal(a.vollstaendig,true);assert.equal(b.vollstaendig,true);
  assert.equal(r.rang.b2.brutto,1);assert.equal(r.rang.b1.brutto,2);
  const ab=r.abweichung.b1.brutto.zumGuenstigsten;
  assert.equal(ab.cent,a.wertung.brutto-b.wertung.brutto);assert.ok(ab.prozent>0);
  assert.equal(r.abweichung.b2.brutto.zumGuenstigsten.cent,0n);
  const k=r.kobe.vergleichbar.netto;assert.equal(k,5925000n+7000000n+7135000n);
  assert.equal(r.abweichung.b2.netto.zurKobe.cent,b.wertung.netto-k);assert.equal(r.kobe.vollstaendig,true);
});

test('«Nicht angeboten» ist nie 0 €: die Summe ist unvollständig und ohne Rang',()=>{
  const st=vergleich();
  st.zeilen[1].werte.b2={betrag:'',status:'nicht_angeboten'};
  st.zeilen[2].werte.b1={betrag:''};
  const r=K.rechne(st,{R,kobe:kobe()});
  assert.equal(r.bieter.b2.vollstaendig,false);assert.equal(r.bieter.b2.fehltVergleichbar,1);
  assert.equal(r.bieter.b1.fehltVergleichbar,1,'ein leerer Betrag ist offen, nicht 0');
  assert.equal(r.zeilen[2].werte.b1.offen,true);assert.equal(r.zeilen[1].werte.b2.offen,false);
  assert.equal(r.rang.b1.brutto,null);assert.equal(r.abweichung.b2.netto.zumGuenstigsten,null);
  // Ohne Kostenberechnung: verknüpfte Zeilen haben keinen Wert, und das steht da.
  const ohne=K.rechne(vergleich(),{R,kobe:null});
  assert.equal(ohne.kobe.verbunden,false);assert.equal(ohne.zeilen[0].kobe.ohneKobe,true);assert.equal(ohne.kobe.vollstaendig,false);
});

test('Ein Teilangebot zählt in der Summe, ist aber weder günstigster noch auffällig; das Fabrikat steht beim Bieter',()=>{
  const st=vergleich();
  // Bieter A bietet die Decke nur als Mehrpreis an: 2.000 € brutto gegen 21.400 € netto von B.
  st.zeilen[2].werte.b1={betrag:'2000',status:'teilweise',umfang:'nur Mehrkosten'};
  st.bieter[0].produkt='  Fabrikat Nord  ';
  const r=K.rechne(st,{R,kobe:kobe()});
  const z3=r.zeilen.find(z=>z.id==='z3');
  assert.equal(z3.guenstigster,null,'neben einem Teilangebot bleibt nur ein volles: kein günstigster');
  assert.deepEqual(z3.auffaellig,['b2'],'B gegen die Kostenberechnung; das Teilangebot zählt nicht mit');
  assert.equal(r.bieter.b1.vergleichbar.brutto,4821937n+21190455n+200000n,'in der Summe des Bieters zählt es');
  assert.equal(r.bieter.b1.vollstaendig,true);
  assert.equal(r.stand.bieter[0].produkt,'Fabrikat Nord');
  assert.equal(K.preisspiegel(r).koepfe[1],'Bieter A (Fabrikat Nord) · 28.08.2026');
  const neu=K.leer({titel:'X'});K.bieterHinzu(neu,{name:'C',produkt:'Fabrikat Süd'});
  assert.equal(neu.bieter[0].produkt,'Fabrikat Süd');
  assert.equal(K.normalisiere({bieter:[{id:'b1',name:'A',produkt:'x'.repeat(500)}]}).bieter[0].produkt.length,K.GRENZE.name);
});

test('Nachlass auf alles, Wertung der vergleichbaren Leistungen, Skonto nur als Hinweis',()=>{
  const st=vergleich();st.bieter[0].nachlass='3';st.bieter[0].skonto='2';
  const r=K.rechne(st,{R,kobe:kobe()}),a=r.bieter.b1;
  assert.equal(a.nachlass.brutto,R.teile(a.gesamt.brutto*3n,100n));
  assert.equal(a.wertung.brutto,a.vergleichbar.brutto-R.teile(a.vergleichbar.brutto*3n,100n));
  assert.equal(a.skonto.brutto,R.teile(a.gesamtNach.brutto*2n,100n));
  assert.equal(a.gesamtNach.brutto,a.gesamt.brutto-a.nachlass.brutto);
});

test('Kostengruppe und Position derselben Leistung zählen einmal; fehlende Verknüpfungen werden genannt',()=>{
  const st=vergleich();st.zeilen[1].kobe={kgs:['330'],positionen:['k1','weg']};
  const r=K.rechne(st,{R,kobe:kobe()});
  assert.equal(r.zeilen[1].kobe.wert.netto,7000000n,'KG 330 enthält 331 und 335; k1 nicht noch einmal');
  // Codeprüfung 01.12.2026: 330 und darunter 331 beide angehakt (die Liste bietet beide an): 331 zählt nicht doppelt.
  const beide=vergleich();beide.zeilen[1].kobe={kgs:['330','331'],positionen:[]};
  assert.equal(K.rechne(beide,{R,kobe:kobe()}).zeilen[1].kobe.wert.netto,7000000n,'KG 331 steckt schon in KG 330');
  const mit300=vergleich();mit300.zeilen[1].kobe={kgs:['300','330','391'],positionen:[]};
  assert.equal(K.rechne(mit300,{R,kobe:kobe()}).zeilen[1].kobe.wert.netto,R.berechne(kobe()).knoten.get('300').bekanntCent,'unter KG 300 zählt nichts ein zweites Mal');
  assert.deepEqual(r.zeilen[1].kobe.fehlt,['weg']);assert.deepEqual(r.kobe.fehlt,[{zeile:'z2',ref:'weg'}]);
  // Verknüpft, aber dort ohne Betrag (alles «entfällt»): kein Wert statt 0 €, die Summe der Kostenberechnung ist dann
  // unvollständig, und die Zeile sagt warum.
  const weg=vergleich();weg.zeilen[0].kobe={kgs:[],positionen:['k6']};
  const rw=K.rechne(weg,{R,kobe:kobe()});
  assert.equal(rw.zeilen[0].kobe.wert,null);assert.equal(rw.zeilen[0].kobe.entfaellt,true);
  assert.equal(rw.kobe.vollstaendig,false);assert.equal(rw.kobe.fehltVergleichbar,1);
  const k2=kobe();k2.gruppen={'391':{status:'entfaellt'},'392':{status:'entfaellt'}};
  assert.equal(K.rechne(vergleich(),{R,kobe:k2}).zeilen[0].kobe.entfaellt,true,'auch über die Kostengruppe');
  // Ohne Verknüpfung gilt ein von Hand eingetragener Wert (netto), etwa wenn das Projekt keine Kostenberechnung hat.
  st.zeilen[3].kobe={betrag:'50000'};
  assert.equal(K.rechne(st,{R,kobe:null}).zeilen[3].kobe.quelle,'manuell');
});

test('Übernahme: der Betrag wird eine Position «Angebot», die verknüpften zählen nicht mehr',()=>{
  const k=kobe();let n=0;const neueId=()=>'neu'+(++n);
  const u=K.uebernahme(vergleich(),{zeileId:'z2',bieterId:'b1',kobe:k,R,neueId,heute:'2026-11-30'});
  const p=u.kobe.positionen.find(x=>x.id==='neu1');
  // Bisher 50.000 € in KG 331 und 20.000 € in KG 335: Das Angebot wird im selben Verhältnis aufgeteilt (29.12.2026), der größte Teil trägt die Rundung.
  assert.equal(p.kg,'331');assert.equal(p.modus,'betrag');assert.deepEqual(u.anteile,[{kg:'331',prozent:71.43},{kg:'335',prozent:28.57}]);
  assert.equal(R.ganzes(u.kobe,'neu1').betrag,'178071.05','211.904,55 € brutto ÷ 1,19');assert.deepEqual(u.kobe.positionen.filter(x=>x.aufteilung).map(x=>[x.kg,x.betrag]),[['331','127196.15'],['335','50874.9']]);
  assert.equal(p.kennwert.art,'angebot');assert.equal(p.kennwert.kostenstand,'2026-Q3');
  assert.equal(p.kennwert.fundstelle,'Bieter A, Richtpreisangebot vom 28.08.2026 · Kostenvergleich «Holzbau», Außenwände inkl. Putz');
  assert.deepEqual(u.ersetzt.sort(),['k1','k2']);
  for(const id of ['k1','k2'])assert.equal(u.kobe.positionen.find(x=>x.id===id).status,'entfaellt');
  assert.match(u.kobe.positionen.find(x=>x.id==='k1').notiz,/^Ersetzt durch Richtpreisangebot Bieter A vom 28\.08\.2026 \(Kostenvergleich, 30\.11\.2026\)\./);
  assert.equal(k.positionen.find(x=>x.id==='k1').status,undefined,'der alte Stand bleibt unverändert');
  assert.deepEqual(u.zeile.kobe.positionen,['neu1']);assert.equal(u.zeile.uebernommen.bieter,'b1');
  const nach=R.berechne(u.kobe);
  assert.equal(nach.knoten.get('330').bekanntCent,17807105n,'KG 330 trägt jetzt das Angebot, netto, auf den Cent');
  // Über eine Kostengruppe verknüpft: alles darunter wird ersetzt, die Verknüpfung bleibt.
  n=1;const g=K.uebernahme(vergleich(),{zeileId:'z1',bieterId:'b2',kobe:kobe(),R,neueId,heute:'2026-11-30'});
  assert.equal(g.kg,'391');assert.deepEqual(g.ersetzt.sort(),['k3','k4']);assert.deepEqual(g.zeile.kobe.kgs,['391','392']);
  assert.equal(R.ganzes(g.kobe,'neu2').betrag,'43800');assert.deepEqual(g.anteile.map(x=>x.kg),['391','392']);assert.equal(R.berechne(g.kobe).knoten.get('390').bekanntCent,4380000n);
  assert.throws(()=>K.uebernahme(vergleich(),{zeileId:'z4',bieterId:'b1',kobe:kobe(),R,neueId:()=>'x',heute:'2026-11-30'}),/nicht angeboten oder nicht vergleichbar/);
  assert.throws(()=>K.uebernahme(vergleich(),{zeileId:'z4',bieterId:'b2',kobe:kobe(),R,neueId:()=>'x',heute:'2026-11-30'}),/verknüpfen/);
  assert.equal(K.quartalVon('2026-08-28'),'2026-Q3');assert.equal(K.quartalVon('2026-12-01'),'2026-Q4');
});

test('Bieter und Zeilen anlegen, verschieben, entfernen',()=>{
  const st=vergleich();
  const b=K.bieterHinzu(st,{name:'Bieter C'});assert.equal(b,'b3');
  const z=K.zeileHinzu(st,{titel:'Dach',nach:'z1'});assert.equal(st.zeilen[1].id,z);
  assert.equal(K.zeileVerschieben(st,z,-1),true);assert.equal(st.zeilen[0].id,z);assert.equal(K.zeileVerschieben(st,z,-1),false);
  st.vergabe.bieter='b1';st.zeilen[1].uebernommen={bieter:'b1'};
  K.bieterEntfernen(st,'b1');
  assert.equal(st.vergabe.bieter,'');assert.equal(st.zeilen[1].uebernommen,undefined);assert.equal(st.zeilen[1].werte.b1,undefined);
  K.zeileEntfernen(st,z);assert.equal(st.zeilen.some(x=>x.id===z),false);
  for(let i=0;i<6;i++)K.bieterHinzu(st);
  assert.throws(()=>K.bieterHinzu(st),/Höchstens 8 Bieter/);
});

test('Preisspiegel für Excel: zwei Spalten je Bieter, Summen als Formel mit Wert',()=>{
  const r=K.rechne(vergleich(),{R,kobe:kobe()});
  const blatt=K.preisspiegel(r,{sicht:'brutto',projekt:'T-1 Testhaus'});
  assert.deepEqual(blatt.koepfe,['Teilleistung','Bieter A · 28.08.2026','Umfang / Hinweis','Bieter B · 07.08.2026','Umfang / Hinweis','Kostenberechnung','Notiz']);
  assert.equal(blatt.zeilen[0][0],'Vergleichbare Leistungen');
  assert.deepEqual(blatt.zeilen[1].slice(0,4),['Einrichtung, Gerüst',48219.37,'ohne Statik',52122]);
  const summe=blatt.zeilen.find(z=>z[0]==='Summe vergleichbare Leistungen');
  assert.deepEqual(summe[1],{formel:'B8+B9+B10',wert:String(Number(r.bieter.b1.vergleichbar.brutto)/100)});
  const tueren=blatt.zeilen.find(z=>z[0]==='Innentüren');
  assert.equal(tueren[1],'');assert.equal(tueren[2],'nicht vergleichbar · nur Aufpreis');
  assert.match(blatt.untertitel,/^Beträge brutto \(inkl\. 19 % USt\) · Stand 25\.09\.2026$/);
});

// ---------- Assistent (Client und Funktion), Seite, Work und Anleitung ----------
import {readFileSync} from 'node:fs';
const lies=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const A=require('../kostenvergleich-assistent.js');

test('Vorschlag übernehmen: neue Bieter und Zeilen über Verweise, Beträge, Vergabe; Unpassendes fällt weg',()=>{
  const st=vergleich();
  const r=A.wendeAn(st,{bieter:[{ref:'B1',name:'Bieter C',produkt:'Fabrikat Ost',angebot:'2026-09-25',art:'angebot',brutto:true,nachlass:'3',skonto:'',notiz:''}],
    zeilen:[{ref:'Z1',titel:'Fenster',gruppe:'weitere',kgs:['334','99'],notiz:'ohne Verschattung'}],
    werte:[{zeile:'Z1',bieter:'B1',betrag:'312640',umfang:'ohne Verschattung',status:''},{zeile:'z1',bieter:'B1',betrag:'60000',umfang:'',status:'nachfragen'},
      {zeile:'z9',bieter:'b1',betrag:'1',umfang:'',status:''},{zeile:'z2',bieter:'b2',betrag:'',umfang:'nur Teilflächen',status:'nachfragen'}],
    aenderungen:[{zeile:'z4',feld:'gruppe',wert:'vergleichbar'}],vergabe:{bieter:'B1',text:'Empfehlung: Bieter C.'}},K);
  assert.equal(r.bieter,1);assert.equal(r.werte,3);assert.equal(r.weg,1,'z9 gibt es nicht');assert.equal(r.vergabe,true);
  const c=r.stand.bieter.find(b=>b.name==='Bieter C');
  assert.equal(c.nachlass,'3');assert.equal(c.produkt,'Fabrikat Ost');assert.equal(r.stand.vergabe.bieter,c.id);
  const fenster=r.stand.zeilen.find(z=>z.titel==='Fenster');
  assert.deepEqual(fenster.kobe.kgs,['334']);assert.equal(fenster.gruppe,'weitere');assert.equal(fenster.werte[c.id].betrag,'312640');
  assert.deepEqual(r.stand.zeilen.find(z=>z.id==='z2').werte.b2,{betrag:'176230.4',umfang:'nur Teilflächen',status:'nachfragen'},'ein leerer Betrag ändert nur Umfang und Stand');
  assert.equal(r.stand.zeilen.find(z=>z.id==='z4').gruppe,'vergleichbar');
});

test('Funktion: Antwort prüfen, Beträge lesen, Verweise und Grenzen',async()=>{
  const C=await import('../supabase/functions/office-kostenvergleich-ai/core.mjs');
  assert.equal(C.betrag('12.345,67'),'12345.67');assert.equal(C.betrag('12345,67 €'),'12345.67');assert.equal(C.betrag('1.250.000'),'1250000');
  assert.equal(C.betrag('12345.67'),'12345.67');assert.equal(C.betrag('-5'),null);assert.equal(C.betrag(''),'');
  const antwort={kind:'vorschlag',text:'Zwei Beträge aus dem Angebot.',links:[{titel:'x',url:'javascript:alert(1)'}],
    bieter:[{ref:'B1',name:'Bieter C',produkt:'  Fabrikat West ',angebot:'2026-02-30',art:'richtpreis',brutto:true,nachlass:'2,5',skonto:'',notiz:''},{ref:'B1',name:'doppelt',angebot:'',art:'angebot',brutto:false,nachlass:'',skonto:'',notiz:''}],
    zeilen:[{ref:'Z1',titel:'Dach',gruppe:'vergleichbar',kgs:['361','abc'],notiz:''}],
    werte:[{zeile:'Z1',bieter:'B1',betrag:'138.912,47',umfang:'ohne Spengler',status:''},{zeile:'z1',bieter:'b2',betrag:'12',umfang:'',status:'nicht_angeboten'},
      {zeile:'zx',bieter:'b1',betrag:'1',umfang:'',status:''},{zeile:'z2',bieter:'b1',betrag:'zwölf',umfang:'',status:''}],
    aenderungen:[{zeile:'z3',feld:'gruppe',wert:'weitere'},{zeile:'z9',feld:'titel',wert:'x'}],vergabe:{bieter:'',text:''},fragen:['Warum nur Teilflächen?']};
  const r=C.pruefeAntwort(antwort,vergleich(),K,{darfBearbeiten:true,zitate:[{title:'VOB/A',url:'https://example.org/vob'}]});
  assert.deepEqual(r.links,[{titel:'VOB/A',url:'https://example.org/vob'}]);
  assert.equal(r.vorschlag.bieter.length,1);assert.equal(r.vorschlag.bieter[0].angebot,'');assert.equal(r.vorschlag.bieter[0].nachlass,'2.5');
  assert.equal(r.vorschlag.bieter[0].produkt,'Fabrikat West');assert.ok(C.SCHEMA.properties.bieter.items.required.includes('produkt'));
  assert.deepEqual(r.vorschlag.zeilen[0].kgs,['361']);
  const w=Object.fromEntries(r.vorschlag.werte.map(x=>[x.zeile+'|'+x.bieter,x]));
  assert.equal(w['Z1|B1'].betrag,'138912.47');assert.equal(w['z1|b2'].betrag,'','nicht angeboten hat keinen Betrag');
  assert.equal(w['z2|b1'].betrag,'');assert.equal(w['zx|b1'],undefined);
  assert.equal(r.vorschlag.aenderungen.length,1);assert.equal(r.vorschlag.vergabe,null);
  assert.ok(r.hinweise.some(h=>/nicht lesbar/.test(h)));
  // Nur ansehen: Antwort ja, Vorschlag nein.
  assert.equal(C.pruefeAntwort(antwort,vergleich(),K,{darfBearbeiten:false}).vorschlag,null);
  assert.throws(()=>C.pruefeAntwort({kind:'frei',text:'x'},vergleich(),K),/invalid_response/);
  // Kontext: Summen aus dem Rechenkern, Kostengruppen der Kostenberechnung mit Betrag.
  const ctx=C.toContext({stand:vergleich(),rechnung:K.rechne(vergleich(),{R,kobe:kobe()}),kobe:kobe(),R,projekt:'T-1 Testhaus',heute:'2026-11-30',darfBearbeiten:true});
  assert.equal(ctx.summen.bieter.b2.rang,1);assert.equal(ctx.kostenberechnung.vorhanden,true);
  assert.ok(ctx.kostenberechnung.kostengruppen.some(k=>k.kg==='331'&&k.netto==='50000.00'));
  assert.equal(ctx.zeilen[0].kostenberechnung.netto,'59250.00');
  assert.ok(!JSON.stringify(C.SCHEMA).includes('"additionalProperties":true'));
});

test('Die Funktion rechnet mit denselben Kernen wie die Seite; Anmeldung und RLS zuerst',()=>{
  assert.equal(lies('supabase/functions/office-kostenvergleich-ai/kosten-rechnen.js'),lies('kosten-rechnen.js'));
  assert.equal(lies('supabase/functions/office-kostenvergleich-ai/kostenvergleich-kern.js'),lies('kostenvergleich-kern.js'));
  const fn=lies('supabase/functions/office-kostenvergleich-ai/index.ts');
  const auth=fn.indexOf('sb.auth.getUser(token)'),member=fn.indexOf('from("office_members")'),rpc=fn.indexOf('office_kostenvergleich_ai_consume_request'),ki=fn.indexOf('api.openai.com');
  assert.ok(auth>0&&member>auth&&rpc>member&&ki>rpc,'Anmeldung, Mitgliedschaft, Prüfung, dann erst die KI');
  assert.match(fn,/const ORIGIN="https:\/\/tbarchitekten\.github\.io"/);
  assert.match(fn,/tools:gross\?\[\]:\[\{type:"web_search"/,'mit Anhängen keine Websuche');
  assert.match(fn,/funktion:"kostenvergleich"/);assert.doesNotMatch(fn,/SERVICE_ROLE/,'der Vergleich wird nur mit der Sitzung der Person gelesen');
  assert.match(lies('supabase/config.toml'),/\[functions\.office-kostenvergleich-ai\]\nverify_jwt = true\nentrypoint = "\.\/functions\/office-kostenvergleich-ai\/index\.ts"/);
  assert.equal(A.VERSION,(fn.match(/VERSION/)?'office-kostenvergleich-ai-v1':''));
  assert.match(lies('supabase/functions/office-kostenvergleich-ai/core.mjs'),/export const VERSION="office-kostenvergleich-ai-v1"/);
});

test('Seite, Work, Werkzeuge und Anleitung',()=>{
  const html=lies('kostenvergleich.html'),js=lies('kostenvergleich.js'),css=lies('kostenvergleich.css');
  const reihenfolge=['kosten-rechnen.js?v=office10','kosten-import.js?v=office7','projektdokumente-export.js?v=office8','kostenvergleich-kern.js?v=office5',
    'assistant-window.js?v=1','kostenvergleich-assistent.js?v=office3','kostenvergleich.js?v=office9'];
  let vorher=-1;for(const s of reihenfolge){const i=html.indexOf(s);assert.ok(i>vorher,'Reihenfolge: '+s);vorher=i}
  assert.match(html,/kostenberechnung\.css\?v=office22/);assert.match(html,/kostenvergleich\.css\?v=office2/);
  assert.match(js,/window\.TBA_OFFICE_TOOL=Object\.freeze\(\{kind:'kostenvergleich'/);
  assert.match(js,/\.eq\('id',doc\.id\)\.eq\('server_revision',serverRevision\)/,'gespeichert nur auf die erwartete Revision');
  assert.match(js,/office_kosten_versions'\)\.insert\(\{instance_id:aktuell\.id,label:\('Vor Übernahme aus dem Kostenvergleich/,'vor der Übernahme hält die Kostenberechnung ihren Stand fest');
  assert.match(js,/\.eq\('id',aktuell\.id\)\.eq\('server_revision',aktuell\.server_revision\)/);
  for(const t of ['Vergleichbare Leistungen','Weitere Leistungen','Gesamtsumme','In die Kostenberechnung übernehmen','Preisspiegel (Excel)','Stand festhalten','Vergabevorschlag','günstigster','auffällig','unvollständig'])
    assert.ok(js.includes(t),'fehlt: '+t);
  assert.doesNotMatch(css,/#[0-9a-f]{3,6}\b/i,'Farben nur aus den Tokens');
  const work=lies('app/work.js'),shell=lies('app/shell.js');
  assert.match(work,/kostenvergleich:\{table:'office_kostenvergleiche',page:'\.\.\/kostenvergleich\.html',name:'Kostenvergleich',load:loadKostenvergleiche/);
  assert.match(work,/\['kostenvergleich','Kostenvergleich','Angebote der Bieter je Teilleistung, mit der Kostenberechnung live\.'\]/);
  assert.match(shell,/<button data-work-view="kostenvergleich" hidden>Kostenvergleich<\/button>/);
  assert.match(shell,/id="officeToolsKostenvergleich"/);assert.match(lies('app/office-projects.js'),/'\.\.\/kostenvergleich\.html'/);
  const hilfe=lies('kostenberechnung-hilfe.html');
  assert.match(hilfe,/<section class="kap" id="kostenvergleich">/);assert.match(hilfe,/href="#kostenvergleich"><span class="kicker">Teil VII<\/span>/);
  for(const t of ['«Vergleichbare Leistungen»','«Weitere Leistungen»','«Verknüpfen»','«In die Kostenberechnung übernehmen»','«Vergleich Assistent»','«Preisspiegel (Excel)»'])
    assert.ok(hilfe.includes(t),'Anleitung: '+t);
  assert.match(js,/const ANLEITUNG='\.\/kostenberechnung-hilfe\.html#kostenvergleich'/);
  assert.match(lies('office-uebersicht.js'),/'office:kostenvergleich':'Kostenvergleich'/);
});

test('Ein übernommener Vorschlag des Assistenten speichert als Assistent mit der Anfrage; Rückgängig ist die Person',()=>{
  const js=lies('kostenvergleich.js'),as=lies('kostenvergleich-assistent.js'),sql=lies('supabase/migrations/20261130101535_office_kostenvergleich.sql');
  const ueb=as.slice(as.indexOf('function uebernehmen(){'),as.indexOf('function rueckgaengigMachen(){'));
  assert.ok(ueb.indexOf('b.alsKi?.(anfrage);')>ueb.indexOf('wendeAn(')&&ueb.indexOf('b.alsKi?.(anfrage);')<ueb.indexOf('b.geaendert();'));
  assert.doesNotMatch(as.slice(as.indexOf('function rueckgaengigMachen(){'),as.indexOf('const STARTS=')),/alsKi/,'Rückgängig ist die Person');
  assert.match(js,/alsKi:anfrage=>\{kiStand=\{anfrage:String\(anfrage\|\|''\)\.replace\(\/\\s\+\/g,' '\)\.trim\(\)\.slice\(0,300\),json:JSON\.stringify\(st\)\}\}/);
  const speichern=js.slice(js.indexOf('async function speichern(){'),js.indexOf('async function speichernJetzt(){'));
  assert.match(speichern,/const ki=kiStand&&kiStand\.json===JSON\.stringify\(stand\)\?kiStand:null;/,'nur wenn nichts anderes dazukam');
  assert.match(speichern,/sb\.rpc\('office_kostenvergleich_ki_speichern',\{p_vergleich:doc\.id,p_state:stand,p_revision:serverRevision,p_anfrage:ki\.anfrage\|\|null\}\)/);
  assert.match(speichern,/kiStand=null;/);
  // In der Datenbank: Aufrufer-Rechte (RLS) und dieselbe Revisionsprüfung; das Ereignis nennt dann den Assistenten.
  const fn=sql.slice(sql.indexOf('create or replace function public.office_kostenvergleich_ki_speichern'),sql.indexOf('grant execute on function public.office_kostenvergleich_ki_speichern'));
  assert.match(fn,/security invoker/);assert.match(fn,/where k\.id = p_vergleich and k\.server_revision = p_revision/);
  assert.match(sql,/case when v_ki then 'ki' else 'person' end/);
  assert.match(sql,/revoke all on function public\.office_kostenvergleich_ki_speichern\(uuid, jsonb, bigint, text\) from public, anon;/);
});
