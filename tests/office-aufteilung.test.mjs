// Aufteilen (29.12.2026): Ein Betrag oder Kennwert gehört zu mehreren Kostengruppen. Geprüft ohne Netz und mit erfundenen Zahlen: das Verteilen (Prozent, Betrag,
// Rest, Rundung), die Teile als gewöhnliche Positionen, was allen gemeinsam ist, einen Teil herausnehmen, aufheben, was fehlt oder zu viel ist, der Import aus
// Archicad, der Vergleich zweier Stände, Excel, eigene Anteile, Entscheidungen, der Kostenvergleich und der Assistent.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {SCHEMA,anweisungen,toContext,pruefeAntwort} from '../supabase/functions/office-kosten-ai/core.mjs';
const require=createRequire(import.meta.url);
const R=require('../kosten-rechnen.js'),I=require('../kosten-import.js'),X=require('../kosten-excel.js'),K=require('../kosten-stand.js'),P=require('../kosten-pool.js'),
  E=require('../kosten-entscheidungen.js'),Z=require('../projektdokumente-zahlen.js'),V=require('../kostenvergleich-kern.js'),A=require('../kosten-assistent.js'),B=require('../vergabe-bruecken.js');
const katalog=['300','330','331','335','336','360','361','400','410','411','420','421','422','423','429'].map(kg=>({kg,titel:'Gruppe '+kg}));
const kopie=x=>JSON.parse(JSON.stringify(x));
const stand=(positionen,mehr={})=>({schema:R.SCHEMA,norm:'DIN 276:2018-12',ustProzent:'19',kostenstand:'2026-Q3',indizes:[{quartal:'2024-Q1',wert:'120.3'},{quartal:'2026-Q3',wert:'131.7'}],regionalfaktor:{wert:'1.045'},zuschlag:{},bezug:{},gruppen:{},elemente:[],katalog,positionen:kopie(positionen),...mehr});
const HEIZUNG={id:'h',kg:'420',titel:'Heizung laut Fachplanung',gewerk:'HLS',ort:'',element:'',notiz:'Stand Entwurf',modus:'betrag',betrag:'60000',kennwert:{art:'fachplanung',fundstelle:'Kostenbeitrag'},rechenweg:{betrag:[{text:'',formel:'35.000 + 25.000'}]}};
const WAND={id:'ac:AW-01:330',kg:'330',titel:'Gruppe 330',bauteiltyp:'AW-01',modus:'menge',menge:'500',einheit:'m²',mengenquelle:{art:'archicad',text:'AW-01 · Import'},import:true,kennwert:{art:'bki',fundstelle:'S. 1',wert:'669.15',kostenstand:'2024-Q1'}};
const zaehler=()=>{let n=0;return v=>v+(++n)};
const teile=st=>R.aufteilungVon(st,st.aufteilungen[0].id).teile.map(t=>{const p=st.positionen.find(x=>x.id===t.position);return [p.kg,t.art,t.wert??null,st.aufteilungen[0].modus==='betrag'?p.betrag:p.kennwert.wert]});
const summe=st=>R.berechne(st).gesamt.bekanntCent;

test('Verteilen: Prozent, Betrag und Rest; hundert Prozent gehen auf den Cent auf; zu viel und zu wenig steht da',()=>{
  const v=(g,l,s)=>R.verteile(g,l.map(([art,wert])=>({art,wert})),s);
  assert.deepEqual(v('60000',[['rest'],['prozent','20'],['betrag','15000']]),{werte:['33000','12000','15000'],offen:'0',zuviel:false,rest:0});
  // 100 € durch drei: 33,33 + 33,33 + 33,34
  assert.deepEqual(v('100',[['prozent','33.33'],['prozent','33.33'],['prozent','33.34']]).werte,['33.33','33.33','33.34']);
  assert.deepEqual(v('0.05',[['prozent','50'],['prozent','50']]),{werte:['0.02','0.03'],offen:'0',zuviel:false,rest:-1},'zweimal 0,025 € sind nicht sechs Cent');
  assert.deepEqual(v('100000',[['prozent','33.3333'],['prozent','33.3333'],['prozent','33.3333']]).offen,'0','ein Drittel dreimal ist das Ganze');
  assert.deepEqual(v('1000',[['prozent','40'],['betrag','500']]),{werte:['400','500'],offen:'100',zuviel:false,rest:-1});
  assert.deepEqual(v('1000',[['rest'],['prozent','40'],['betrag','700']]),{werte:['-100','400','700'],offen:'0',zuviel:true,rest:0});
  assert.equal(v('1000',[['betrag','700'],['betrag','400']]).offen,'-100');assert.equal(v('1000',[['betrag','700'],['betrag','400']]).zuviel,true);
  assert.deepEqual(v('-1000',[['rest'],['prozent','25']]),{werte:['-750','-250'],offen:'0',zuviel:false,rest:0},'ein Abzug lässt sich auch aufteilen');
  assert.deepEqual(v(null,[['rest'],['prozent','20'],['betrag','300']]),{werte:[null,null,'300'],offen:null,zuviel:false,rest:0},'ohne Ganzes kein Anteil');
  assert.deepEqual(v('1000',[['rest'],['prozent','']]).werte,['1000',null],'ein leerer Anteil ist nicht null Prozent');
});

test('Eine Pauschale auf drei Kostengruppen: Jeder Teil ist eine Position, die Summe bleibt auf den Cent',()=>{
  const st=stand([HEIZUNG]),vorher=summe(st);
  const a=R.setzeAufteilung(st,'h',[{kg:'421',art:'rest'},{kg:'422',art:'prozent',wert:'20'},{kg:'423',art:'betrag',wert:'15000'}],{neueId:zaehler()});
  assert.deepEqual(teile(st),[['421','rest',null,'33000'],['422','prozent','20','12000'],['423','betrag','15000','15000']]);assert.equal(summe(st),vorher);
  // Der erste Teil behält seine Kennung, seinen Kommentar und sein Gewerk; die anderen tragen dieselbe Leistung und Quelle, aber keinen fremden Kommentar.
  assert.equal(a.teile[0].position,'h');const p=st.positionen.find(x=>x.kg==='422');assert.deepEqual([p.titel,p.gewerk,p.notiz,p.kennwert,p.modus],['Heizung laut Fachplanung','HLS','',{art:'fachplanung',fundstelle:'Kostenbeitrag'},'betrag']);
  assert.equal(st.positionen.find(x=>x.id==='h').rechenweg,undefined,'die Rechnung gehört zum Ganzen');assert.deepEqual(a.rechenweg.betrag[0].formel,'35.000 + 25.000');
  const e=R.berechne(st);assert.equal(e.knoten.get('420').bekanntCent,6000000n);assert.equal(e.fehlt.some(f=>f.art==='doppelt'||f.code==='rechenweg_passt_nicht'),false);assert.equal(e.gesamt.offenePositionen,0);
  assert.deepEqual(st.positionen.map(x=>R.anteilText(st,x.id,{mit:true}).replace(/\s/g,' ')),['Rest von 60.000,00 € (mit KG 422, 423)','20 % von 60.000,00 € (mit KG 421, 423)','Teil von 60.000,00 € (mit KG 421, 422)']);
  assert.equal(R.anteilText(stand([HEIZUNG]),'h'),'');
  // Das Ganze ändert sich: Prozent und Rest gehen mit, der feste Betrag bleibt.
  a.betrag='80000';R.rechneAufteilung(st,a);assert.deepEqual(teile(st).map(x=>x[3]),['49000','16000','15000']);
});

test('Ein Kennwert der 2. Ebene auf die 3.: Umsatzsteuer, Index und Region je Teil, die Summe je m² bleibt',()=>{
  const st=stand([WAND]),vorher=R.berechne(st).positionen[0];
  R.setzeAufteilung(st,WAND.id,[{kg:'331',art:'prozent',wert:'40'},{kg:'335',art:'prozent',wert:'35'},{kg:'336',art:'prozent',wert:'25'}],{neueId:zaehler()});
  const e=R.berechne(st),je=e.positionen.map(r=>r.kennwertCent);assert.equal(je.reduce((a,b)=>a+b,0n),vorher.kennwertCent);assert.equal(e.gesamt.bekanntCent,vorher.betragCent);
  assert.ok(st.positionen.every(p=>p.menge==='500'&&p.mengenquelle.art==='archicad'&&p.kennwert.fundstelle==='S. 1'));
  assert.deepEqual(st.positionen.map(p=>p.titel),['Gruppe 331','Gruppe 335','Gruppe 336'],'wer nur wie die Kostengruppe hieß, heißt jetzt wie seine');assert.deepEqual(st.positionen.map(p=>p.bauteiltyp),['AW-01','AW-01','AW-01']);
  // Viele Kennwerte, viele Anteile: nie ein Cent je m² daneben
  for(let i=1;i<=160;i++){
    const s=stand([{...WAND,kennwert:{...WAND.kennwert,wert:(100+i*7.13).toFixed(2)}}]),alt=R.berechne(s).positionen[0].kennwertCent,p=5+i%40;
    R.setzeAufteilung(s,WAND.id,[{kg:'331',art:i%2?'rest':'prozent',wert:String(100-p-17.5)},{kg:'335',art:'prozent',wert:String(p)},{kg:'336',art:'prozent',wert:'17.5'}],{neueId:zaehler()});
    const x=R.berechne(s);assert.equal(x.positionen.reduce((a,r)=>a+r.kennwertCent,0n),alt,'Kennwert '+s.aufteilungen[0].kennwert.wert+', '+p+' %');assert.equal(x.fehlt.some(f=>f.code==='aufteilung_passt_nicht'),false);
  }
});

test('Was allen Teilen gemeinsam ist, ändert sich bei allen: Menge, Mengenermittlung, Einheit, Quelle; der Import aus Archicad trifft den ersten',()=>{
  const st=stand([WAND]);R.setzeAufteilung(st,WAND.id,[{kg:'331',art:'rest'},{kg:'335',art:'prozent',wert:'35'}],{neueId:zaehler()});
  const zweiter=st.positionen.find(p=>p.kg==='335'),q=R.zustaendig(st,zweiter,'menge');assert.equal(q.id,WAND.id);assert.equal(R.zustaendig(st,zweiter,'titel'),zweiter);assert.equal(R.zustaendig(st,HEIZUNG,'menge'),HEIZUNG);
  R.vonHand(q);q.menge='34.375';q.rechenweg={menge:[{text:'Nordwand',formel:'12,50 × 2,75'}]};q.kennwert.fundstelle='S. 7';R.gleichziehen(st,q);
  assert.deepEqual([zweiter.menge,zweiter.rechenweg.menge[0].text,zweiter.kennwert.fundstelle,zweiter.mengenquelle.art,zweiter.import],['34.375','Nordwand','S. 7','manuell',undefined]);
  delete q.rechenweg;R.ausModell(q);R.gleichziehen(st,q);assert.deepEqual([zweiter.menge,zweiter.rechenweg,zweiter.mengenquelle.art],['500',undefined,'archicad']);
  // Neuer Import: eine Position, nicht noch eine dazu
  const g=(menge,elemente)=>({kg:'330',bauteiltyp:'AW-01',elemente,mengen:{flaeche:menge,volumen:null,laenge:null}}),n=I.anwenden(st,[g('520',9)],{datum:'2026-12-29'});
  assert.deepEqual(n.bericht,{neu:0,aktualisiert:1,entfernt:0,vonHand:0});assert.deepEqual(n.state.positionen.map(p=>[p.kg,p.menge]),[['331','520'],['335','520']]);assert.equal(n.state.positionen.length,2);
});

test('Einen Teil herausnehmen: Das Ganze bleibt; bleibt nur einer, ist es wieder eine Position; aufheben stellt die von vorher her',()=>{
  const neu=()=>{const st=stand([HEIZUNG],{klaerungen:[{id:'k1',kg:'420',position:'h',frage:'?'},{id:'k2',kg:'422',position:'p:2',frage:'?'}]});R.setzeAufteilung(st,'h',[{kg:'421',art:'rest'},{kg:'422',art:'prozent',wert:'20'},{kg:'423',art:'betrag',wert:'15000'}],{neueId:zaehler()});return st};
  let st=neu();R.teilWeg(st,'p:3');assert.deepEqual(teile(st),[['421','rest',null,'48000'],['422','prozent','20','12000']]);assert.equal(summe(st),6000000n);
  // Der erste geht: Der nächste übernimmt seine Kennung und wird zum Rest; Fragen wandern mit.
  st=neu();const y=R.teilWeg(st,'h');assert.equal(y.id,'h');assert.deepEqual(teile(st),[['422','rest',null,'45000'],['423','betrag','15000','15000']]);assert.equal(st.klaerungen[1].position,'h');assert.equal(st.klaerungen[0].position,'');assert.equal(summe(st),6000000n);
  const z=R.teilWeg(st,'p:3');assert.deepEqual([z.id,z.kg,z.betrag,z.aufteilung,st.aufteilungen.length,st.positionen.length],['h','422','60000',undefined,0,1]);
  st=neu();const p=R.hebeAuf(st,'h');assert.deepEqual([p.id,p.kg,p.betrag,p.titel,p.notiz,p.rechenweg.betrag[0].formel],['h','420','60000','Heizung laut Fachplanung','Stand Entwurf','35.000 + 25.000']);assert.equal(st.klaerungen[1].position,'h');assert.equal(st.positionen.length,1);assert.equal(summe(st),6000000n);
  assert.equal(R.setzeAufteilung(stand([HEIZUNG]),'h',[{kg:'421',art:'rest'}],{neueId:zaehler()}),null,'eine Kostengruppe ist keine Aufteilung');
});

test('Neu verteilen: Wer seine Kostengruppe behält, behält Bezeichnung und Kommentar',()=>{
  const st=stand([HEIZUNG]),neueId=zaehler();R.setzeAufteilung(st,'h',[{kg:'421',art:'rest'},{kg:'422',art:'prozent',wert:'20'}],{neueId});
  const alt=st.positionen.find(p=>p.kg==='422');alt.notiz='mit Dämmung';alt.titel='Leitungen';R.setzeAufteilung(st,alt.id,[{kg:'422',art:'prozent',wert:'50'},{kg:'423',art:'prozent',wert:'10'},{kg:'421',art:'rest'}],{neueId});
  assert.deepEqual(teile(st),[['421','rest',null,'24000'],['422','prozent','50','30000'],['423','prozent','10','6000']]);assert.equal(st.positionen.find(p=>p.kg==='422'),alt);assert.equal(alt.notiz,'mit Dämmung');assert.equal(st.aufteilungen.length,1);
});

test('Was nicht aufgeht, steht unter «Was noch fehlt»; der Rest oben und der Anteil unten sind kein Doppel',()=>{
  const st=stand([HEIZUNG]);R.setzeAufteilung(st,'h',[{kg:'421',art:'betrag',wert:'50000'},{kg:'422',art:'betrag',wert:'5000'}],{neueId:zaehler()});
  let e=R.berechne(st);assert.deepEqual(e.fehlt.filter(f=>f.positionId).map(f=>f.text.replace(/\s/g,' ')),['KG 421 Heizung laut Fachplanung: 5.000,00 € sind noch keiner Kostengruppe zugeordnet']);assert.equal(e.gesamt.vollstaendig,false);assert.equal(e.gesamt.offenePositionen,1);
  st.aufteilungen[0].teile[1].wert='15000';R.rechneAufteilung(st,st.aufteilungen[0]);assert.match(R.berechne(st).fehlt.find(f=>f.positionId).text,/Die Anteile ergeben 5\.000,00\s€ mehr als das Ganze/);
  // Ein Teil ohne Anteil ist offen, wie jede Position ohne Betrag.
  st.aufteilungen[0].teile[0]={position:'h',art:'rest'};st.aufteilungen[0].teile[1].wert=null;R.rechneAufteilung(st,st.aufteilungen[0]);assert.match(R.berechne(st).fehlt.find(f=>f.positionId).text,/^KG 422 .*: Betrag fehlt$/);assert.equal(summe(st),6000000n);
  // Jemand ändert einen Teil an der Aufteilung vorbei: Der Stand sagt es und rechnet nichts still um.
  st.aufteilungen[0].teile[1].wert='15000';R.rechneAufteilung(st,st.aufteilungen[0]);st.positionen.find(p=>p.kg==='422').betrag='1';assert.ok(R.berechne(st).fehlt.some(f=>f.code==='aufteilung_passt_nicht'));assert.equal(R.verteilt(st,st.aufteilungen[0]).passt,false);
  // Rest in KG 420, Anteil in KG 422: kein Doppel. Eine fremde Position in KG 423 daneben ist eins.
  const s=stand([HEIZUNG]);R.setzeAufteilung(s,'h',[{kg:'420',art:'rest'},{kg:'422',art:'prozent',wert:'20'}],{neueId:zaehler()});e=R.berechne(s);assert.equal(e.fehlt.some(f=>f.art==='doppelt'),false);assert.equal(e.blaetter.get('421'),'enthalten');
  s.positionen.push({id:'x',kg:'423',titel:'Heizkörper',modus:'betrag',betrag:'900',kennwert:{art:'annahme'}});assert.ok(R.berechne(s).fehlt.some(f=>f.art==='doppelt'&&f.kg==='420'));
});

test('Zwei Stände: Aufteilen ist keine Änderung der Kosten, sondern steht als «aufgeteilt» da',()=>{
  const alt=stand([HEIZUNG,WAND]),neu=kopie(alt);R.setzeAufteilung(neu,'h',[{kg:'421',art:'rest'},{kg:'422',art:'prozent',wert:'20'}],{neueId:zaehler()});
  let v=K.vergleiche(alt,neu,{R});assert.equal(v.deltaCent,0n);assert.deepEqual(v.ursachen,[]);assert.deepEqual(v.positionen.map(z=>[z.id,z.kg,z.deltaCent,K.satz(z,R)]),[['h','420',0n,'auf KG 421 und 422 aufgeteilt']]);assert.equal(v.gleich,1);
  // Aufgeteilt und teurer: ein Grund, einmal genannt; aufgeteilt auf beiden Seiten: nur der Preis
  neu.aufteilungen[0].betrag='66000';R.rechneAufteilung(neu,neu.aufteilungen[0]);v=K.vergleiche(alt,neu,{R});assert.equal(v.deltaCent,600000n);assert.deepEqual(v.ursachen.map(u=>[u.key,u.cent]),[['preis',600000n]]);assert.match(K.satz(v.positionen[0],R).replace(/\s/g,' '),/^Pauschale 60\.000 € → 66\.000 €, auf KG 421 und 422 aufgeteilt$/);
  const mitte=kopie(neu);mitte.aufteilungen[0].betrag='60000';R.rechneAufteilung(mitte,mitte.aufteilungen[0]);v=K.vergleiche(mitte,neu,{R});assert.deepEqual(v.positionen.map(z=>K.satz(z,R).replace(/\s/g,' ')),['Pauschale 60.000 € → 66.000 €']);
  // Ein Teil entfällt: Dann ist es nicht mehr dasselbe, und die Teile stehen einzeln da.
  const ohne=kopie(neu);ohne.positionen.find(p=>p.kg==='422').status='entfaellt';assert.equal(R.zusammen(ohne).positionen.length,ohne.positionen.length);assert.equal(K.vergleiche(neu,ohne,{R}).deltaCent,-1320000n);
});

test('Excel: Das Ganze steht einmal da, die Teile sind Formeln darauf; eine gemeinsame Mengenermittlung steht einmal',()=>{
  const st=stand([HEIZUNG,{...WAND,import:undefined,menge:'27.921',mengenquelle:{art:'manuell'},rechenweg:{menge:[{text:'Nordwand',formel:'12,50 × 2,75'},{text:'Fenster',formel:'−3 × 1,01 × 2,13'}]}}]),neueId=zaehler();
  R.setzeAufteilung(st,'h',[{kg:'421',art:'rest'},{kg:'422',art:'prozent',wert:'20'},{kg:'423',art:'betrag',wert:'15000'}],{neueId});R.setzeAufteilung(st,WAND.id,[{kg:'331',art:'rest'},{kg:'335',art:'prozent',wert:'35'}],{neueId});
  const m=X.mappe(st,{R}),blatt=n=>m.blaetter.find(b=>b.name===n),t=blatt('Aufteilung').reihen.map(z=>z.zellen),kb=blatt('Kostenberechnung').reihen.filter(z=>z.art==='pos');
  assert.deepEqual(t.map(z=>[z[0],z[2]?.n??z[2],z[3].f??null,z[3].n]),[['420','','ROUND(35000+25000,2)',60000],['421','Rest','D7-D9-D10',33000],['422',0.2,'ROUND(D7*C9,2)',12000],['423','',null,15000]]);
  assert.deepEqual(kb.filter(z=>z.zellen[5]==='psch').map(z=>z.zellen[6].f),["'Aufteilung'!D8","'Aufteilung'!D9","'Aufteilung'!D10"]);assert.deepEqual(kb.filter(z=>z.zellen[5]==='m²').map(z=>z.zellen[4].f),["'Mengenermittlung'!D7","'Mengenermittlung'!D7"]);
  assert.equal(blatt('Mengenermittlung').reihen.filter(z=>z.art==='kg3').length,1);assert.equal(blatt('Mengenermittlung').reihen[0].zellen[0],'331, 335');assert.match(kb.find(z=>z.zellen[5]==='m²').zellen[10],/^Rest von 669,15\s€\/m² \(mit KG 335\)/);
  assert.equal(X.mappe(stand([HEIZUNG]),{R}).blaetter.some(b=>b.name==='Aufteilung'),false);
});

test('Eigene Anteile: je Projekt eine Kostenberechnung, keine mit Pauschale darüber; das Mittel ab zwei',()=>{
  const kb=(nr,werte,mehr={})=>({id:'i'+nr+(mehr.is_archived?'a':'')+(mehr.stand||''),project_number:nr,project_name:'Haus '+nr,is_archived:!!mehr.is_archived,state:stand(Object.entries(werte).map(([kg,b],i)=>({id:'q'+i,kg,titel:'x',modus:'betrag',betrag:b,kennwert:{art:'annahme'}})),mehr.stand?{archiv:{stand:mehr.stand,dokumentKurz:'KB '+mehr.stand}}:{})});
  const l=[kb('2701',{421:'40000',422:'35000',423:'25000'}),kb('2702',{421:'600',422:'400'},{is_archived:true,stand:'2021-05-01'}),kb('2702',{421:'500',422:'500'},{is_archived:true,stand:'2022-05-01'}),kb('2703',{420:'9000',421:'1',422:'1'}),kb('2704',{421:'100'})],kgs=['421','422','423','429'];
  const a=P.anteile(l,kgs,R);assert.deepEqual(a.map(x=>[x.name,x.stand,x.teile.map(t=>[t.kg,t.prozent])]),[['2701 Haus 2701','laufende Kostenberechnung',[['421',40],['422',35],['423',25]]],['2702 Haus 2702','KB 2022-05-01',[['421',50],['422',50]]]]);
  assert.deepEqual(P.anteileMittel(a,kgs).teile,[{kg:'421',prozent:45},{kg:'422',prozent:42.5},{kg:'423',prozent:12.5}]);assert.equal(P.anteileMittel(a.slice(0,1),kgs),null);assert.deepEqual(P.anteile([],kgs,R),[]);
});

test('Eine Entscheidung trifft das Ganze, nicht den ersten Teil; ihre Zahl löst den alten Rechenweg ab',()=>{
  const st=stand([WAND]);R.setzeAufteilung(st,WAND.id,[{kg:'331',art:'prozent',wert:'60'},{kg:'335',art:'prozent',wert:'40'}],{neueId:zaehler()});
  const n=Z.inKobe(st,{positionId:WAND.id,R,neu:{art:'eigen',wert:'700',fundstelle:'Entscheidungsliste E-03',kostenstand:'2026-Q3'},notiz:'Kennwert aus E-03.'});
  assert.deepEqual(n.positionen.map(p=>[p.kg,p.kennwert.wert,p.kennwert.art,p.kennwert.fundstelle]),[['331','420','eigen','Entscheidungsliste E-03'],['335','280','eigen','Entscheidungsliste E-03']]);assert.equal(n.aufteilungen[0].kennwert.wert,'700');assert.equal(st.aufteilungen[0].kennwert.wert,'669.15','der alte Stand bleibt');
  assert.deepEqual(Z.positionen({id:'i',state:st},R,P,'').map(x=>[x.id,x.kg,x.epCent]),[[WAND.id,'330',R.berechne(stand([WAND])).positionen[0].kennwertCent]],'zur Wahl steht das Ganze, einmal');
  const alt={id:'a',kg:'334',modus:'betrag',betrag:'60000',kennwert:{art:'fachplanung'},rechenweg:{betrag:[{text:'',formel:'35.000 + 25.000'}]}},f={text:'x',thema:'y',nr:'E-07',cent:8880000n,quelle:'',datum:''};
  const p=E.inPosition(alt,f,{R}).p;assert.equal(p.betrag,'88800.00');assert.equal(p.rechenweg,undefined);assert.ok(alt.rechenweg,'das Original bleibt');
});

test('Kostenvergleich: eine ältere Verknüpfung meint das Ganze; ein Angebot über mehrere Kostengruppen wird aufgeteilt wie die Kosten, die es ersetzt',()=>{
  const st=stand([HEIZUNG]);R.setzeAufteilung(st,'h',[{kg:'421',art:'rest'},{kg:'422',art:'prozent',wert:'20'}],{neueId:zaehler()});
  const kv=positionen=>({...V.leer({titel:'Heizung'}),bieter:[{id:'b1',name:'Bieter A',brutto:false}],zeilen:[{id:'z1',titel:'Heizung',gruppe:'vergleichbar',kobe:{positionen,kgs:[]},werte:{b1:{betrag:'70000'}}}]});
  assert.equal(V.rechne(kv(['h']),{R,kobe:st}).zeilen[0].kobe.wert.netto,6000000n);assert.equal(V.rechne(kv(['p:2']),{R,kobe:st}).zeilen[0].kobe.wert.netto,1200000n);assert.equal(V.rechne(kv(['h','p:2']),{R,kobe:st}).zeilen[0].kobe.wert.netto,6000000n,'nicht doppelt');
  const u=V.uebernahme(kv(['h']),{zeileId:'z1',bieterId:'b1',kobe:st,R,neueId:(n=>()=>'neu'+(++n))(0),heute:'2026-12-29'});
  assert.deepEqual(u.ersetzt.sort(),['h','p:2']);assert.deepEqual(u.anteile,[{kg:'421',prozent:80},{kg:'422',prozent:20}]);const neu=u.kobe.positionen.filter(p=>p.status!=='entfaellt');assert.deepEqual(neu.map(p=>[p.id,p.kg,p.betrag,p.kennwert.art]),[['neu1','421','56000','angebot'],['neu2','422','14000','angebot']]);
  assert.equal(summe(u.kobe),7000000n);assert.deepEqual(u.zeile.kobe.positionen,['neu1']);assert.equal(V.rechne({...kv([]),zeilen:[{...kv([]).zeilen[0],...u.zeile}]},{R,kobe:u.kobe}).zeilen[0].kobe.wert.netto,7000000n,'danach zeigt die Zeile das ganze Angebot');
  assert.equal(V.verteilung({kobe:{positionen:[],kgs:['420']}},st,R),null,'mit einer Kostengruppe verknüpft bleibt es eine Pauschale');
});

test('Assistent: teilt neue und vorhandene Positionen auf, gerechnet wird im Werkzeug; der Kontext nennt den Anteil',()=>{
  const st=stand([HEIZUNG]),raw=mehr=>({kind:'vorschlag',text:'ok',links:[],elemente:[],positionen:[],aenderungen:[],aufteilungen:[],entfallen:[],fragen:[],...mehr});
  assert.ok(SCHEMA.required.includes('aufteilungen')&&SCHEMA.properties.positionen.items.required.includes('aufteilung'));assert.match(anweisungen(),/ist er EINE Position mit dem ganzen Betrag/);
  const teil=(kg,anteil,titel='')=>({kg,titel,anteil}),r=pruefeAntwort(raw({aufteilungen:[{id:'h',teile:[teil('421','rest'),teil('422','20 %'),teil('423','15.000')],grund:'wie im Kostenbeitrag'},{id:'gibtsnicht',teile:[],grund:''}]}),st,R);
  assert.deepEqual(r.vorschlag.aufteilungen[0].teile.map(t=>[t.kg,t.art,t.wert??null]),[['421','rest',null],['422','prozent','20'],['423','betrag','15000']]);assert.match(r.hinweise.join(' '),/unbekannten oder entfallenen Position/);
  const s=kopie(st),w=A.wendeAn(s,pruefeAntwort(raw({aufteilungen:[{id:'h',teile:[teil('421','rest'),teil('422','20 %'),teil('423','15000')],grund:''}]}),s,R).vorschlag,R,{neueId:zaehler(),heute:'2026-12-29'});
  assert.deepEqual(teile(s).map(x=>[x[0],x[3]]),[['421','33000'],['422','12000'],['423','15000']]);assert.equal(w.aenderungen,1);assert.equal(w.geaendert.length,3);
  const kontext=toContext(s,R).positionen.map(p=>p.teil.replace(/\s/g,' '));assert.equal(kontext[1],'20 % von 60.000,00 € (mit KG 421, 423)');
  // Eine neue Position in einem Zug aufgeteilt; Vorschau nennt jeden Teil
  const neu=pruefeAntwort(raw({positionen:[{kg:'330',element:'',gewerk:'ZI',titel:'Holzbau',ort:'',modus:'menge',menge:'100',rechenweg:[],einheit:'m²',mengenquelle:'manuell',ep:'250',betrag:'',quelle:'angebot',fundstelle:'Bieter A',kostenstand:'',brutto:false,notiz:'',aufteilung:[teil('331','60 %'),teil('361','40 %','Dachstuhl')]}]}),st,R).vorschlag;
  assert.equal(neu.positionen[0].modus,'menge','an KG 330 wird daraus keine Pauschale');const v=A.vorschau(neu,st,R);assert.deepEqual(v.zeilen.map(z=>[z.kg,z.titel,z.betragCent,z.teil.replace(/\s/g,' ')]),[['331','Holzbau',1500000n,'60 % von 250,00 €/m²'],['361','Dachstuhl',1000000n,'40 % von 250,00 €/m²']]);assert.equal(v.deltaCent,2500000n);
  // Was nicht stimmt, fällt heraus und wird gesagt; der Betrag eines Teils ist nicht einzeln zu ändern.
  for(const [l,m] of [[[teil('421','rest'),teil('422','rest')],/zweimal «Rest»/],[[teil('421','rest'),teil('999','5 %')],/KG 999 steht nicht/],[[teil('421','120 %'),teil('422','rest')],/nicht lesbar/],[[teil('421','rest')],/nur eine Kostengruppe/]]){const x=pruefeAntwort(raw({aufteilungen:[{id:'h',teile:l,grund:''}]}),st,R);assert.equal(x.vorschlag,null);assert.match(x.hinweise.join(' '),m)}
  assert.match(pruefeAntwort(raw({aufteilungen:[{id:'h',teile:[teil('421','50 %'),teil('422','20 %')],grund:''}]}),st,R).hinweise.join(' ').replace(/\s/g,' '),/18\.000 € sind noch keiner Kostengruppe zugeordnet/);
  const x=pruefeAntwort(raw({aenderungen:[{id:'h',feld:'betrag',wert:'5',grund:''},{id:'p:2',feld:'fundstelle',wert:'Kostenbeitrag 2',grund:''}]}),s,R);assert.match(x.hinweise.join(' '),/Teil einer Aufteilung/);A.wendeAn(s,x.vorschlag,R,{neueId:zaehler()});assert.ok(s.positionen.every(p=>p.kennwert.fundstelle==='Kostenbeitrag 2'));
});

test('Ins Leistungsverzeichnis kommen die Teile einzeln, jeder in seiner Kostengruppe',()=>{
  const st=stand([HEIZUNG]);R.setzeAufteilung(st,'h',[{kg:'421',art:'rest'},{kg:'422',art:'prozent',wert:'20'}],{neueId:zaehler()});
  assert.deepEqual(B.positionenAusKb({lv:{gewerke:['HLS'],bereiche:[]},kb:st,R}).map(z=>[z.kg,z.ep,z.art]),[['421','48000','pauschal'],['422','12000','pauschal']]);
  // Gleich benannt, unterscheidet sie im LV ihre Kostengruppe; eigene Namen bleiben.
  const namen=()=>B.positionenAusKb({lv:{gewerke:['HLS'],bereiche:[]},kb:st,R}).map(z=>z.kurztext);assert.deepEqual(namen(),['Heizung laut Fachplanung, Gruppe 421','Heizung laut Fachplanung, Gruppe 422']);
  st.positionen.find(p=>p.kg==='422').titel='Heizkörper';assert.deepEqual(namen(),['Heizung laut Fachplanung','Heizkörper']);
});

test('Zwei Teile in derselben Kostengruppe: Neu verteilen findet jeden wieder, keiner bleibt ohne Aufteilung zurück',()=>{
  const st=stand([HEIZUNG]),neueId=zaehler();R.setzeAufteilung(st,'h',[{kg:'421',art:'rest'},{kg:'422',art:'prozent',wert:'20'},{kg:'423',art:'prozent',wert:'10'}],{neueId});
  // Jemand gibt dem dritten Teil die Kostengruppe des zweiten, dann kommt eine weitere dazu.
  st.positionen.find(p=>p.kg==='423').kg='422';const l=teile(st).map(([kg,art,wert])=>({kg,art,wert}));assert.deepEqual(l.map(x=>x.kg),['421','422','422']);
  R.setzeAufteilung(st,'h',[...l,{kg:'429',art:'prozent',wert:'5'}],{neueId});assert.deepEqual(teile(st).map(x=>[x[0],x[3]]),[['421','39000'],['422','12000'],['422','6000'],['429','3000']]);
  assert.equal(st.positionen.length,4);assert.ok(st.positionen.every(p=>p.aufteilung===st.aufteilungen[0].id));assert.equal(summe(st),6000000n);
  // Nur noch eine davon: Die andere geht, ihr Betrag bleibt im Rest.
  R.setzeAufteilung(st,'h',[{kg:'421',art:'rest'},{kg:'422',art:'prozent',wert:'20'}],{neueId});assert.deepEqual(teile(st).map(x=>[x[0],x[3]]),[['421','48000'],['422','12000']]);assert.equal(st.positionen.length,2);assert.equal(summe(st),6000000n);
});

test('Zufällige Folgen aus Aufteilen, Ändern, Herausnehmen und Aufheben: Jeder Teil gehört zu genau einer Aufteilung, und die Teile ergeben das Ganze',()=>{
  let saat=20261229;const zufall=()=>{saat=(saat*1664525+1013904223)>>>0;return saat/4294967296},eines=l=>l[Math.floor(zufall()*l.length)],zahl=(a,b)=>a+Math.floor(zufall()*(b-a+1)),KG=['331','335','336','361','411','421','422','423','429'],betrag=c=>c<0n?-c:c;
  for(let lauf=0;lauf<120;lauf++){
    const st=stand([HEIZUNG,{...WAND,id:'w'},{...HEIZUNG,id:'k',kg:'411',betrag:'-1234.56',rechenweg:undefined}]),neueId=zaehler();
    for(let i=0;i<8;i++){
      const p=eines(st.positionen),a=R.aufteilungVon(st,p.id),was=eines(['teile','teile','kg','weg','heben','menge','preis']);
      if(was==='teile')R.setzeAufteilung(st,p.id,Array.from({length:zahl(2,4)},(_,j)=>j?{kg:eines(KG),art:'prozent',wert:String(zahl(1,30))}:{kg:eines(KG),art:'rest'}),{neueId});
      else if(was==='kg'&&a)p.kg=eines(KG);else if(was==='weg'&&a)R.teilWeg(st,p.id);else if(was==='heben'&&a)R.hebeAuf(st,a.id);
      else if(was==='menge'){const q=R.zustaendig(st,p,'menge');if(q.modus==='menge'){q.menge=String(zahl(1,900));R.gleichziehen(st,q)}}
      else if(was==='preis'&&a){const g=R.ganzes(st,p.id);if(g.modus==='betrag')g.betrag=String(zahl(100,90000));else g.kennwert.wert=String(zahl(1,900));R.setzeGanzes(st,g)}
      const wo='Lauf '+lauf+', '+was,ids=st.positionen.map(x=>x.id),in_=new Map();assert.equal(new Set(ids).size,ids.length,wo);
      for(const x of st.aufteilungen||[]){
        assert.ok(x.teile.length>1,wo);for(const t of x.teile){assert.ok(!in_.has(t.position),wo);in_.set(t.position,x.id);assert.equal(st.positionen.find(y=>y.id===t.position)?.aufteilung,x.id,wo)}
        const v=R.verteilt(st,x);assert.ok(v.passt,wo);if(v.offen!=='0'||v.zuviel)continue;
        const ganz=R.position(R.ganzes(st,x.id),st).betragCent,da=v.teile.reduce((s,y)=>s+R.position(y.p,st).betragCent,0n);assert.ok(betrag(da-ganz)<=(x.modus==='betrag'?0n:BigInt(v.teile.length)*900n),wo+': '+da+' statt '+ganz);
      }
      for(const x of st.positionen)assert.equal(x.aufteilung,in_.get(x.id),wo);
    }
  }
});
