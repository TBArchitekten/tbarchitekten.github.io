// Zum erfundenen Haus (ifc-haus.mjs) alles, was im Office daran hängt: eine Kostenberechnung mit den eingelesenen Mengen, Aufbauten, Produkte, ihre Verwendung im Projekt
// und die Entscheidungsliste. Namen, Zahlen und Preise sind erfunden; die Bezeichnungen der Kostengruppen sind unsere eigenen Worte.
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),I=require('../../kosten-import.js'),R=require('../../kosten-rechnen.js');
export const KOBE='cccccccc-cccc-4ccc-8ccc-cccccccccccc',pr=n=>'99999999-9999-4999-8999-'+String(n).padStart(12,'0');
const KATALOG=[['300','Bauwerk'],['320','Gründung'],['322','Bodenplatte'],['324','Boden auf der Platte'],['330','Wände außen'],['331','Mauerwerk außen'],['334','Fenster und Türen außen'],['335','Putz und Dämmung außen'],['336','Putz innen an Außenwänden'],['340','Wände innen'],['341','Mauerwerk innen'],['342','Trockenbau'],['344','Türen innen'],['345','Putz auf Innenwänden'],['350','Decken'],['351','Rohdecke'],['353','Boden auf der Decke'],['359','Geländer'],['360','Dach'],['361','Rohdecke unter dem Dach'],['363','Dachaufbau'],['390','Baustelle'],['391','Baustelle einrichten']].map(([kg,titel])=>({kg,titel}));
const REZEPTE={'AW-01':{einheit:'m²',zeilen:[{kg:'331',faktor:'1'},{kg:'335',faktor:'1'},{kg:'336',faktor:'1'}]},'IW-01':{einheit:'m²',zeilen:[{kg:'341',faktor:'1'},{kg:'345',faktor:'2'}]}};
/* Was je Position gilt: Kennwert, Herkunft, Fundstelle */
const PREISE={'ac:BP-01:322':['172','bki','BKI, Seite 210'],'ac:FB-01:324':['118','annahme',''],'ac:AW-01:331':['148','bki','BKI, Seite 214'],'ac:AW-01:335':['92','angebot','Angebot Putz, 12.12.2026'],'ac:AW-01:336':['34','bki','BKI, Seite 231'],'ac:ohne-334:334':['980','angebot','Angebot Fenster, 04.12.2026'],
  'ac:IW-01:341':['96','bki','BKI, Seite 240'],'ac:IW-01:345':['31','bki','BKI, Seite 244'],'ac:ohne-344:344':['640','annahme',''],'ac:DE-01:351':['164','bki','BKI, Seite 252'],'ac:FB-01:353':['136','annahme',''],'ac:DA-01:361':['171','bki','BKI, Seite 260']};
export function kostenberechnung(mengen,{ohne=[],mehr=[],faktor=1}={}){
  let st={schema:R.SCHEMA,kostenstand:'2026-Q4',ustProzent:'19',katalog:KATALOG,rezepte:REZEPTE,gruppen:{},positionen:[]};st=I.anwenden(st,I.gruppiere(mengen.zeilen,I.erkenneSpalten(mengen.zeilen)).gruppen,{datum:'2026-12-21',datei:'Haus am Hang.ifc'}).state;
  st.positionen=st.positionen.filter(p=>!ohne.includes(p.id)).map(p=>{const q=PREISE[p.id];return {...p,...(faktor===1?{}:{menge:String(Math.round(Number(p.menge)*faktor*100)/100)}),kennwert:q?{art:q[1],wert:q[0],fundstelle:q[2],brutto:false,regional:false,zuschlag:false}:{}}});
  st.positionen.push({id:'h1',kg:'359',titel:'Geländer der Treppe',modus:'menge',menge:'6',einheit:'m',mengenquelle:{art:'manuell',text:''},kennwert:{art:'annahme',wert:'420'}},{id:'h2',kg:'391',titel:'Kran, Container, Bauzaun',modus:'betrag',betrag:'18500',kennwert:{art:'eigen',fundstelle:'Hof am See'}},...mehr);
  return {id:KOBE,phase:'LPH3',updated_at:'2026-12-22T10:00:00Z',state:st};
}
export const AUFBAUTEN=[
  {id:'a1',art:'aussenwand',kuerzel:'AW 1',name:'Ziegel, einschalig',stand:'vorgabe',archiviert:false,schichten:[{n:'Außenputz',d:20},{n:'Hochlochziegel, wärmedämmend',d:425},{n:'Innenputz',d:15}]},
  {id:'a2',art:'decke',kuerzel:'FB 1',name:'Heizestrich mit Parkett',stand:'annahme',archiviert:false,schichten:[{n:'Parkett',d:15,produkt:pr(1),pn:'Diele Eiche'},{n:'Heizestrich',d:65},{n:'Trittschalldämmung',d:30}]}];
export const PRODUKTE=[
  {id:pr(1),name:'Diele Eiche, geölt',hersteller:'Holzwerk Nord',kategorie:'bodenbelag',farbe:'#c39a63'},{id:pr(2),name:'Kalkputz, Kellenstrich',hersteller:'Putzhaus',kategorie:'fassade',farbe:'#e6dfd0'},
  {id:pr(3),name:'Lärchenschalung, stehend',hersteller:'Sägewerk am Tobel',kategorie:'fassade',farbe:'#a8713f'},{id:pr(4),name:'Klinker, wassergestrichen',hersteller:'Ziegelei Wald',kategorie:'fassade',farbe:'#8c4a38'},
  {id:pr(5),name:'Holz-Aluminium-Fenster',hersteller:'Fensterbau Muster',kategorie:'fenster_tueren',farbe:'#4a4d50'},{id:pr(6),name:'Terrazzo, hell',hersteller:'Steinwerk',kategorie:'bodenbelag',farbe:'#d8d2c4'}];
export const VERWENDUNGEN=[{id:'v1',produkt_id:pr(1),code:'FB-01',status:'bemustert',raeume:'Wohnen, Küche'},{id:'v2',produkt_id:pr(5),code:null,status:'freigegeben',raeume:''},{id:'v3',produkt_id:pr(6),code:null,status:'vorgeschlagen',raeume:''},{id:'v4',produkt_id:pr(4),code:null,status:'verworfen',raeume:''}];
const wahl=(id,text,p,kennwert,pos,mehr={})=>({id,text,produkt:'',produkt_id:p?pr(p):'',kennwert,kennwert_quelle:'Angebot',menge:'',kobe_ref:pos?KOBE+':'+pos:'',...mehr});
export const ENTSCHEIDUNGEN=[
  {id:'e1',nr:4,daten:{thema:'Fassade',frage:'Welche Oberfläche bekommt das Haus?',status:'vorgelegt',bis:'2027-01-22',empfehlung:'B',optionen:[wahl('A','Kalkputz',2,'92,00 €/m²','ac:AW-01:335'),wahl('B','Lärchenschalung',3,'214,00 €/m²','ac:AW-01:335'),wahl('C','Klinker',4,'268,00 €/m²','ac:AW-01:335')]}},
  {id:'e2',nr:7,daten:{thema:'Bodenbelag',frage:'Diele oder Terrazzo im ganzen Haus?',status:'vorbereitet',bis:'',empfehlung:'A',muster:{code:'FB-01'},optionen:[wahl('A','Diele Eiche',1,'136,00 €/m²','ac:FB-01:353'),wahl('B','Terrazzo',6,'188,00 €/m²','ac:FB-01:353')]}},
  {id:'e3',nr:2,daten:{thema:'Fenster',frage:'Holz oder Holz-Aluminium?',status:'entschieden',entschieden_am:'2026-12-08',entscheider:'Familie Beispiel',entscheidung:'B: Holz-Aluminium',empfehlung:'B',optionen:[wahl('A','Holz',0,'890,00 €/m²','ac:ohne-334:334'),wahl('B','Holz-Aluminium',5,'980,00 €/m²','ac:ohne-334:334')]}},
  {id:'e4',nr:9,daten:{thema:'Dachfläche',frage:'Kies oder Begrünung?',status:'vertagt',kostenbezug:'KG 363',optionen:[{id:'A',text:'Kies'},{id:'B',text:'Begrünung'}]}},
  {id:'e5',nr:11,daten:{thema:'Pool',frage:'Mit oder ohne?',status:'entfällt',kostenbezug:'KG 331',optionen:[]}}];
/* Dasselbe Projekt mit Mustern für die Böden, in zwei Strategien: Zonen und Flächen in Worten, wie das Büro sie schreibt. B2 nennt eine zu kleine Fläche, im Kinderzimmer
   liegt in Strategie B noch nichts, und das Feinsteinzeug hat keine Farbe. */
const belag=(id,nr,code,bezeichnung,strategie,zonen,flaeche,kosten,p)=>({id,nr,daten:{thema:code+' · '+bezeichnung,frage:'',status:'vorbereitet',empfehlung:'A',muster:{code,bezeichnung,strategie,zonen,flaeche,kosten,kosten_beleg:'Marktspanne',anforderungen:'',hinweise:''},optionen:[wahl('A',bezeichnung,p,'','')]}});
export const BELAEGE=[belag('b1',21,'B1','Diele Eiche','A','Wohnen 33 · Schlafen 33 · Kind 32 m²; dazu die Treppe (6 m²)','98 m² ohne Treppe (V01)','120–150 €/m²',1),belag('b2',22,'B1','Terrazzo','B','Wohnen 33 · Küche 15 · Flur 16 m²','64 m²','180–240 €/m²',6),
  belag('b3',23,'B2','Feinsteinzeug','A','Küche 12 · Flur 16 m²','28 m² (V01)','90–140 €/m²',7),belag('b4',24,'B3','Teppich','B','Schlafen 33 m²','33 m²','50–75 €/m²',8)];
export const BODENPRODUKTE=[{id:pr(7),name:'Feinsteinzeug, unglasiert',hersteller:'Fliesenwerk',kategorie:'bodenbelag',farbe:''},{id:pr(8),name:'Teppich, gewebt',hersteller:'Weberei',kategorie:'bodenbelag',farbe:'#6f7f94'}];
