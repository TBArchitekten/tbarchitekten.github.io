// Rechnen im Feld (29.12.2026): Eine Menge oder ein Betrag darf als Rechnung dastehen; mehrere Zeilen sind die Mengenermittlung. Geprüft ohne Netz und mit
// erfundenen Zahlen: Lesen und Rechnen (kosten-rechnen.js), die Zeilen (rechenweg-feld.js), Excel, der Weg ins Leistungsverzeichnis, der Assistent und dass
// der nächste Import aus Archicad eine von Hand geänderte Menge stehen lässt.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {SCHEMA,anweisungen,toContext,pruefeAntwort,rechenwegAus} from '../supabase/functions/office-kosten-ai/core.mjs';
const require=createRequire(import.meta.url),read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const R=require('../kosten-rechnen.js'),W=require('../rechenweg-feld.js'),I=require('../kosten-import.js'),E=require('../kosten-excel.js'),A=require('../kosten-assistent.js'),
  L=require('../lv-kern.js'),B=require('../vergabe-bruecken.js'),V=require('../vergabe-stand.js');
const zeile=(text,formel)=>({text,formel});
const NORD=[zeile('Erdgeschoss',''),zeile('Nordwand','12,50 × 2,75'),zeile('Abzug Fenster','−3 × 1,01 × 2,13')]; // 34,375 − 6,454 = 27,921

test('Lesen und Rechnen: wie auf dem Papier, deutsch gelesen, mit Klammern, Potenzen, Wurzel und Neigung',()=>{
  // [Eingabe, Bezeichnung, wie sie dasteht, Ergebnis]; die Ergebnisse von Hand nachgerechnet
  for(const [ein,text,formel,wert] of [
    ['12,50*2,75','','12,50 × 2,75','34.375'],['2 x (12,50 + 8,20) x 2,75 - 3 x 1,01 x 2,13','','2 × (12,50 + 8,20) × 2,75 − 3 × 1,01 × 2,13','107.396'],
    ['=12*3','','12 × 3','36'],['12,5*2,75 = 34,38','','12,5 × 2,75','34.375'],['2x1,01x2,13','','2 × 1,01 × 2,13','4.303'],['3 mal 4','','3 × 4','12'],['2(12,5+3)','','2 × (12,5 + 3)','31'],
    ['12.5*2','','12,5 × 2','25'],['1.250*2','','1.250 × 2','2500'],['0.365*3','','0,365 × 3','1.095'],['1.250,50+1','','1.250,50 + 1','1251.5'],['29.000 + 26.000 + 35.600','','29.000 + 26.000 + 35.600','90600'],
    ['120/cos(35)','','120 ÷ cos(35°)','146.493'],['√(3²+4²)','','√(3² + 4²)','5'],['pi*0,15²*3','','π × 0,15² × 3','0.212'],['-3²','','−3²','-9'],['5--3','','5 − (−3)','8'],['1/3*3','','1 ÷ 3 × 3','1'],
    ['36 cm x 2,75 m','','36 cm × 2,75 m','0.99'],['240 mm*2','','240 mm × 2','0.48'],
    ['Nordwand: 12,50 x 2,75','Nordwand','12,50 × 2,75','34.375'],['Fenster Nord 2*1,01*2,13','Fenster Nord','2 × 1,01 × 2,13','4.303'],['12,5 x 2,75 (Nordwand)','Nordwand','12,5 × 2,75','34.375'],
    ['AW-01 12,5*2','AW-01','12,5 × 2','25'],['Raum 1.2: 12,5*3','Raum 1.2','12,5 × 3','37.5'],['Nordwand 12,50 : 2','Nordwand','12,50 ÷ 2','6.25'],['12:4','','12 ÷ 4','3'],['Abzug -3*1,01','Abzug','−3 × 1,01','-3.03'],
    ['Treppe 7 St','Treppe','7 St','7']]){
    const r=R.rechne(ein);assert.deepEqual([r?.text,r?.formel,r?.wert],[text,formel,wert],ein);
    const w=R.rechne(r.formel);assert.deepEqual([w.text,w.formel,w.wert],['',r.formel,r.wert],'liest sich selbst wieder: '+ein);
  }
  assert.equal(R.rechne(''),null);assert.equal(R.rechne('   '),null);assert.equal(R.rechne('7').nurZahl,true);assert.equal(R.rechne('7*1').nurZahl,false);
  assert.equal(R.eingabe('0.365'),'0.365','mit einer Null fängt keine Tausendergruppe an');assert.equal(R.eingabe('1.250'),'1250');
});

test('Was nicht aufgeht, wird gesagt, nie geraten: keine Zahl fällt still heraus',()=>{
  for(const [ein,muster] of [['12,5 3,2',/Zwischen «12,5» und «3,2» fehlt ein Rechenzeichen/],['Achse 5 12,5*2',/Zwischen «5» und «12,5»/],['12,5*',/Nach «×» fehlt eine Zahl/],['(12,5+3',/nicht geschlossen/],['12,5)',/zu viel/],['()',/leer/],
    ['12/0',/Durch null/],['34,38+10%',/× 1,10 statt/],['12,5 x 2,75 Wand 3',/«Wand» gehört in die Bezeichnung/],['Nordwand',/gehört in die Bezeichnung/],['Nordwand - 12,5*2',/Doppelpunkt/],['1.25.3*2',/keine Zahl/],['12,5,3',/keine Zahl/],
    ['tan(90)',/90°/],['36 cm² * 3',/m² und m³/],['999999999*99999999',/zu groß/],['2^10',/von 1 bis 9/],['12;5',/gehört nicht in eine Rechnung/],['1+'.repeat(210)+'1',/zu lang/]])
    assert.match(R.rechne(ein)?.fehler||'',muster,ein);
});

test('Mehrere Zeilen: jede gerundet, dann zusammengezählt; Überschriften zählen nicht; geht eine nicht auf, gibt es keine Summe',()=>{
  const e=R.rechenweg(NORD);assert.deepEqual([e.wert,e.rechnungen,e.fehler],['27.921',2,0]);assert.deepEqual(e.zeilen.map(z=>z.wert),[null,'34.375','-6.454']);
  assert.equal(R.rechenweg([zeile('','1/3'),zeile('','1/3'),zeile('','1/3')]).wert,'0.999','die Liste geht auch auf dem Papier auf');
  const f=R.rechenweg([zeile('a','2 × 3'),zeile('b','4 ×')]);assert.deepEqual([f.wert,f.fehler],[null,1]);assert.match(f.zeilen[1].fehler,/fehlt eine Zahl/);assert.equal(R.rechenweg([]).wert,null);
  assert.equal(R.rechenweg([zeile('','10/3')],2).wert,'3.33');
});

test('Einfügen aus Excel: Zahlen nebeneinander werden malgenommen, ihr Ergebnis am Ende fällt weg, sein Minus bleibt',()=>{
  const t='Erdgeschoss\nNordwand\t1\t12,50\t2,75\t34,38\nAbzug Fenster\t3\t1,01\t2,13\t-6,45\n\nSüdwand: 8,20 x 2,75\nStütze\t4\tSt\t0,30\t0,30\t3,00\nDecke\t120,5\t120,5\nAchse 5 12 3';
  const {zeilen,ungelesen}=R.zeilenAus(t);
  assert.deepEqual(zeilen,[zeile('Erdgeschoss',''),zeile('Nordwand','1 × 12,50 × 2,75'),zeile('Abzug Fenster','−3 × 1,01 × 2,13'),zeile('Südwand','8,20 × 2,75'),zeile('Stütze','4 × 0,30 × 0,30 × 3,00'),
    zeile('Decke 120,5 120,5',''),zeile('Achse 5 12 3','')]);
  assert.equal(ungelesen,2,'zweimal dieselbe Zahl kann ein Quadrat sein oder ein Maß mit seinem Ergebnis: Das entscheidet ein Mensch');
});

test('Die Zeilen ändern: Rechnung in der Bezeichnung wandert, ein Fehler ändert nichts, der erste Schritt nimmt die Zahl mit',()=>{
  const o={R,stellen:3};
  assert.deepEqual(W.aendere([zeile('','')],0,'text','Giebel 12,5*3,2/2',o),{weg:[zeile('Giebel','12,5 × 3,2 ÷ 2')]});
  assert.deepEqual(W.aendere([zeile('','')],0,'text','Raum 101',o),{weg:[zeile('Raum 101','')]},'eine Nummer ist keine Rechnung');
  assert.match(W.aendere(NORD,1,'formel','12,50 ×',o).fehler,/fehlt eine Zahl/);assert.equal(NORD[1].formel,'12,50 × 2,75');
  assert.deepEqual(W.tun('neu',[],{...o,wert:'34.38'}),{weg:[zeile('','34,38'),zeile('','')],fokus:1});assert.deepEqual(W.tun('weg',NORD,{...o,i:0}).weg,NORD.slice(1));assert.deepEqual(W.tun('loesen',NORD,o).weg,[]);
  assert.equal(W.einfuegen(NORD,0,'nur eine Zeile',o),null);
  const x=W.einfuegen([zeile('','')],0,'a\t2\t3\nb 4*5\nAchse 5 12 3',{...o,leer:true});assert.deepEqual(x.weg.map(z=>z.formel),['2 × 3','4 × 5','']);assert.equal(x.meldung,'3 Zeilen eingefügt; 1 ließ sich nicht als Rechnung lesen und steht als Text da.');
  const p={menge:'1',rechenweg:{betrag:[zeile('','1+1')]}};W.setze(p,'menge',NORD);assert.deepEqual(Object.keys(p.rechenweg),['betrag','menge']);W.setze(p,'menge',null);W.setze(p,'betrag',[]);assert.equal('rechenweg' in p,false,'nichts Leeres bleibt im Stand');
  assert.equal(W.eine([zeile('','2 × 3')]),'2 × 3');assert.equal(W.eine([zeile('a','2 × 3')]),'');assert.equal(W.zahlDerZeilen(NORD),'2 Zeilen');
  // Bearbeiten und Lesen; fremder Text wird nie zu HTML
  const h=W.liste([zeile('<b>x</b>','2 × 3')],{...o,einheit:'m²',feld:(i,s)=>'data-x="'+i+s+'"',knopf:a=>'data-k="'+a+'"'});assert.match(h,/&lt;b&gt;x/);assert.doesNotMatch(h,/<b>x/);assert.match(h,/data-x="0formel"/);assert.match(h,/<strong>6<\/strong> m²/);
  const l=W.liste(NORD,{...o,darf:false});assert.doesNotMatch(l,/<input|<textarea|<button/);assert.match(l,/−6,454/);
});

const KAT=['300','330','331','334','400','420','421'].map(kg=>({kg,titel:'Gruppe '+kg}));
const kw=(wert='100')=>({art:'angebot',wert,fundstelle:'Beleg'});
const pos=(id,kg,mehr={})=>({id,kg,titel:'Position '+id,modus:'menge',menge:'10',einheit:'m²',mengenquelle:{art:'manuell'},kennwert:kw(),...mehr});
const ST=(positionen,mehr={})=>({schema:R.SCHEMA,norm:'DIN 276',ustProzent:'19',kostenstand:'2026-Q4',indizes:[],katalog:KAT,gruppen:{},bezug:{},regionalfaktor:{},zuschlag:{},elemente:[],positionen,...mehr});

test('Was gilt, ist die Zahl; ergibt ihr Rechenweg etwas anderes, sagt es ein Hinweis',()=>{
  const gut=pos('a','331',{menge:'27.921',rechenweg:{menge:NORD}}),alt=pos('b','331',{menge:'40',rechenweg:{menge:NORD}}),b=pos('c','421',{modus:'betrag',betrag:'90600',rechenweg:{betrag:[zeile('','29.000 + 26.000 + 35.600')]}});
  const e=R.berechne(ST([gut,alt,b]));assert.deepEqual(e.positionen.map(p=>[String(p.betragCent),p.hinweise.join()]),[['279210',''],['400000','rechenweg_passt_nicht'],['9060000','']]);
  assert.ok(e.fehlt.some(f=>f.code==='rechenweg_passt_nicht'&&f.positionId==='b'));
});

test('Excel: Die Menge verweist auf ihre Mengenermittlung, jede Zeile ist eine Formel; was nicht passt, bleibt eine Zahl',()=>{
  const m=E.mappe(ST([pos('a','331',{menge:'27.921',ort:'EG',rechenweg:{menge:NORD}}),pos('b','334',{menge:'146.493',rechenweg:{menge:[zeile('','120 ÷ cos(35°)')]}}),pos('c','331',{menge:'40',rechenweg:{menge:NORD}}),
    pos('d','421',{modus:'betrag',betrag:'90600',rechenweg:{betrag:[zeile('Heizung','29.000'),zeile('Lüftung','26.000 + 35.600')]}})]),{R});
  assert.deepEqual(m.blaetter.map(b=>b.name),['Zusammenfassung','Kostenberechnung','Mengenermittlung','Gewerke','Offene Punkte'].filter(n=>m.blaetter.some(b=>b.name===n)));
  const z=m.blaetter.find(b=>b.name==='Mengenermittlung').reihen.map(x=>x.zellen);
  assert.deepEqual(z.map(x=>[x[0],x[1],x[2],x[3]&&(x[3].f||x[3].n),x[4]]),[['331','Position a · EG','','SUM(D8:D10)','m²'],['','Erdgeschoss','','',''],['','Nordwand','12,50 × 2,75','ROUND(12.5*2.75,3)',''],['','Abzug Fenster','−3 × 1,01 × 2,13','ROUND(-3*1.01*2.13,3)',''],
    ['334','Position b','','SUM(D12:D12)','m²'],['','','120 ÷ cos(35°)','ROUND(120/COS(RADIANS(35)),3)','']]);
  const k=m.blaetter.find(b=>b.name==='Kostenberechnung').reihen.filter(x=>x.art==='pos').map(x=>[x.zellen[2],x.zellen[4].f||x.zellen[4].n,x.zellen[6].f||x.zellen[6].n]);
  assert.deepEqual(k,[['Position a',"'Mengenermittlung'!D7",100],['Position c',40,100],['Position b',"'Mengenermittlung'!D11",100],['Position d',1,'ROUND(ROUND(29000,2)+ROUND(26000+35600,2),2)']]);
  assert.equal(E.mappe(ST([pos('a','331')]),{R}).blaetter.some(b=>b.name==='Mengenermittlung'),false,'ohne Rechenweg kein leeres Blatt');
});

test('Archicad: Eine von Hand geänderte Menge bleibt beim nächsten Import, daneben steht das Modell; sind beide gleich, folgt sie ihm wieder',()=>{
  const g=(typ,kg,flaeche)=>({schluessel:kg+'|'+typ,kg,bauteiltyp:typ,aufbau:'',elemente:3,mengen:{flaeche,laenge:null,volumen:null,anzahl:'3'}});
  const eins=I.anwenden(ST([]),[g('AW-01','331','131.2'),g('FE-01','334','20')],{datum:'2026-12-01'}).state,p=eins.positionen.find(x=>x.id==='ac:AW-01:331');
  assert.equal(R.vonHand(p),true);p.menge='128.4';assert.equal(R.vonHand(p),false,'ein zweites Mal ändert die Zahl des Modells nicht');
  assert.deepEqual([p.mengenquelle,p.modell.menge,R.modellAnders(p)],[{art:'manuell',text:''},'131.2',{menge:'131.2',einheit:'m²',delta:'2.8'}]);
  p.kg='332';
  const zwei=I.anwenden(eins,[g('AW-01','331','135'),g('FE-01','334','22')],{datum:'2026-12-20'}),q=zwei.state.positionen.find(x=>x.id==='ac:AW-01:331'),f=zwei.state.positionen.find(x=>x.id==='ac:FE-01:334');
  assert.deepEqual(zwei.bericht,{neu:0,aktualisiert:1,entfernt:0,vonHand:1});assert.deepEqual([q.menge,q.modell.menge,q.kg,f.menge],['128.4','135','332','22'],'auch die verschobene Kostengruppe bleibt');
  assert.equal(I.neuVerteilen(zwei.state).anders,0,'kein Angebot, die eigene Zahl wieder zu überschreiben');
  const drei=I.anwenden(zwei.state,[g('AW-01','331','128.4'),g('FE-01','334','22')],{datum:'2027-01-10'}),r=drei.state.positionen.find(x=>x.id==='ac:AW-01:331');
  assert.deepEqual([r.modell,r.mengenquelle.art,drei.bericht.vonHand],[undefined,'archicad',0]);
  // Eine eigene Mengenermittlung bleibt auch bei gleicher Zahl
  const s=structuredClone(eins),t=s.positionen.find(x=>x.id==='ac:FE-01:334');R.vonHand(t);t.menge='20';t.rechenweg={menge:[zeile('','4 × 5')]};assert.equal(I.anwenden(s,[g('FE-01','334','20')]).state.positionen.find(x=>x.id==='ac:FE-01:334').rechenweg.menge.length,1);
  assert.equal(R.ausModell(q),true);assert.deepEqual([q.menge,q.mengenquelle.art,'modell' in q],['135','archicad',false]);assert.equal(R.vonHand(pos('x','331')),false,'ohne Import gibt es kein Modell');
});

test('Ins Leistungsverzeichnis kommt die Mengenermittlung mit; die Datei für die Bieter enthält sie nicht',()=>{
  const kb=ST([pos('a','331',{menge:'27.921',rechenweg:{menge:NORD}}),pos('b','331',{menge:'40',rechenweg:{menge:NORD}}),pos('c','331')]),lv={...L.leer(),titel:'Rohbau',ve:'01'};
  const l=B.positionenAusKb({lv,kb,R});assert.deepEqual(l.map(x=>x.rechenweg?.length||0),[3,0,0],'nur, wenn sie die Menge wirklich ergibt');
  const neu=V.positionenDazu(lv,l);assert.deepEqual(neu.map(p=>p.rechenweg?.menge?.length||0),[3,0,0]);assert.equal(neu[0].menge,'27.921');
  // Gespeichert wird sie auch; beim Speichern fällt sonst alles weg, was die Vergabe nicht kennt.
  const da=V.ausAnsicht({lv}).lv.bereiche[0].positionen;assert.deepEqual(da[0].rechenweg,{menge:NORD});assert.equal('rechenweg' in da[1],false);
  const w=V.alternativeNeu(lv,neu[0].id);assert.equal(w.rechenweg.menge.length,3);w.rechenweg.menge[1].text='anders';assert.equal(neu[0].rechenweg.menge[1].text,'Nordwand','die Wahlposition hat ihre eigene');
  const datei=String(L.gaebSchreiben(lv,{phase:'X83',datum:'2026-12-29'}));assert.match(datei,/Position a/);assert.doesNotMatch(datei,/Nordwand|Abzug Fenster|12,50/);
});

test('Assistent: Er nennt die Rechnung, gerechnet wird hier; seine Zahl entscheidet nur, wie ein Punkt gemeint war',()=>{
  const wegSchema=SCHEMA.properties.positionen.items;assert.ok(wegSchema.required.includes('rechenweg'));assert.match(anweisungen(),/Das Ergebnis rechnet das Werkzeug aus/);
  assert.deepEqual(rechenwegAus([zeile('Nord','12.50 × 2.75')],R,3,'34.38'),{wert:'34.375',zeilen:[zeile('Nord','12,50 × 2,75')]});
  assert.equal(rechenwegAus([zeile('','1.045 × 2.500')],R,3,'2.6125').wert,'2.613','«1.045» neben 2,6125 ist 1,045');assert.equal(rechenwegAus([zeile('','1.045 × 2')],R,3,'2090').wert,'2090');
  assert.equal(rechenwegAus([],R,3),null);assert.match(rechenwegAus([zeile('','12 +')],R,3).fehler,/fehlt eine Zahl/);
  const st=ST([pos('p:alt','331',{menge:'27.921',rechenweg:{menge:NORD}})]);
  assert.equal(toContext(st,R).positionen[0].rechenweg,'Nordwand: 12,50 × 2,75; Abzug Fenster: −3 × 1,01 × 2,13');
  const p=x=>({kg:'331',element:'',gewerk:'',titel:'Wand',ort:'',modus:'menge',menge:'',rechenweg:[],einheit:'m²',mengenquelle:'manuell',ep:'100',betrag:'',quelle:'angebot',fundstelle:'Beleg',kostenstand:'',brutto:false,notiz:'',...x});
  const r=pruefeAntwort({kind:'vorschlag',text:'x',links:[],elemente:[],entfallen:[],fragen:[],positionen:[p({titel:'gerechnet',menge:'30',rechenweg:[zeile('Nord','12,50 × 2,75')]}),p({titel:'kaputt',menge:'5',rechenweg:[zeile('','5 ×')]}),p({titel:'ohne',menge:'7'}),
    p({titel:'Pauschale',modus:'pauschal',kg:'420',betrag:'90600',rechenweg:[zeile('Heizung','29.000 + 26.000'),zeile('Lüftung','35.600')]})],aenderungen:[{id:'p:alt',feld:'menge',wert:'Nord: 12,50 × 2,75; Ost: 8 × 2,75',grund:'gemessen'},{id:'p:alt',feld:'ep',wert:'95',grund:''}]},st,R);
  const v=r.vorschlag;assert.deepEqual(v.positionen.map(x=>[x.menge||x.betrag,x.rechenweg?.length||0]),[['34.375',1],['5',0],['7',0],['90600',2]]);
  assert.ok(r.hinweise.some(h=>/ergibt 34,375, genannt waren 30/.test(h))&&r.hinweise.some(h=>/«kaputt»: Rechenweg nicht lesbar/.test(h)));
  assert.deepEqual([v.aenderungen[0].wert,v.aenderungen[0].rechenweg.map(z=>z.text)],['56.375',['Nord','Ost']]);
  // Übernehmen: mit Rechenweg; eine neue Zahl ohne ihn nimmt den alten weg, eine Menge aus dem Modell gehört dann der Hand
  const s=structuredClone(st);A.wendeAn(s,v,R,{neueId:(i=>x=>x+(++i))(0),heute:'2026-12-29'});
  const alt=s.positionen.find(x=>x.id==='p:alt');assert.deepEqual([alt.menge,alt.rechenweg.menge.length],['56.375',2]);assert.equal(s.positionen.find(x=>x.titel==='gerechnet').rechenweg.menge[0].formel,'12,50 × 2,75');
  assert.equal(R.berechne(s).positionen.some(x=>x.hinweise.includes('rechenweg_passt_nicht')),false);
  const i=ST([{...pos('ac:AW-01:331','331'),import:true,mengenquelle:{art:'archicad',text:'AW-01'}}]);A.wendeAn(i,{aenderungen:[{id:'ac:AW-01:331',feld:'menge',wert:'12'}]},R,{neueId:x=>x,heute:''});assert.deepEqual([i.positionen[0].menge,i.positionen[0].modell.menge],['12','10']);
});

test('Beide Seiten laden die Bausteine vor ihrem Programm; die Kopien des Rechenkerns sind gleich',()=>{
  for(const [seite,programm] of [['kostenberechnung.html','./kostenberechnung.js'],['lv.html','./lv.js']]){const h=read(seite),i=x=>h.indexOf('src="'+x);assert.ok(i('./kosten-rechnen.js')>0&&i('./rechenweg-feld.js')>0&&i('./rechenweg-feld.js')<i(programm)&&i('./kosten-rechnen.js')<i(programm),seite)}
  for(const f of ['office-kosten-ai','office-kostenvergleich-ai'])assert.equal(read('supabase/functions/'+f+'/kosten-rechnen.js'),read('kosten-rechnen.js'));
});
