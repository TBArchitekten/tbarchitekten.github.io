// TBA Office · Muster-Bauzeitenplan (LPH 8) v0.1 (08.12.2026, Claude; Gari: «Integra el Bauzeitplan tal como lo
// propones … tiene que ser mejor que las otras herramientas»). Quelle des Musters: aus dieser Datei entsteht die
// Migration (node scripts/bauzeitenplan/muster.mjs <ziel.sql>), nie von Hand. Hinweise und Quellen der Dauern:
// docs/BAUZEITENPLAN-MUSTER-HINWEISE.md.
//
// Referenz: Villa mit Keller, rund 400 m² BGF, gehobener Standard. Dauern in Arbeitstagen (AT); beim Anlegen aus der
// Kostenberechnung bleiben nur die Gewerke des Projekts, die Varianten (Keller, Holzbau, Steildach …) folgen aus ihr,
// und die Ausführung wird mit der Größe skaliert (√(BGF/400), 0,75 bis 1,6). Lieferzeiten, Trocknung und Vergabe
// werden nicht skaliert.
//
// Felder über den Terminplan hinaus: gewerk (Kürzel aus office_gewerke), fuer (Gewerke einer Sammel-Vergabe),
// bedingung (Merkmale der Kostenberechnung, Leerzeichen = und), alap (so spät wie möglich), skaliert, lieferzeit,
// wartezeit, witterung, bauherr (Meilenstein für die Bauherrschaft), frist:false (nicht in den Fristen des Teams).
// EA+1 = am nächsten Arbeitstag (Office-Konvention: EA+0 ist Übergabe am selben Tag).

import {createRequire} from 'node:module';

const ea=(pred,lag=1)=>({pred,rel:'EA',lagDays:lag});
const ms=pred=>({pred,rel:'EA',lagDays:0});
const aa=(pred,lag=0)=>({pred,rel:'AA',lagDays:lag});

export const GRUPPEN=[
  {id:'g00',wbs:'00',name:'Vergabe, Bemusterung und Lieferzeiten',category:'arch',collapsed:true},
  {id:'g01',wbs:'01',name:'Baubeginn, Erdarbeiten und Rohbau',category:'bau'},
  {id:'g02',wbs:'02',name:'Dach und Gebäudehülle',category:'bau'},
  {id:'g03',wbs:'03',name:'Technische Anlagen',category:'bau'},
  {id:'g04',wbs:'04',name:'Innenausbau',category:'bau'},
  {id:'g05',wbs:'05',name:'Außenanlagen',category:'bau'},
  {id:'g06',wbs:'06',name:'Abnahmen und Übergabe',category:'qa'}
];

// Vorlauf eines Gewerks: Entscheidung der Bauherrschaft (falls sie entscheidet) → Vergabe → Werkplanung, Fertigung und
// Lieferung (falls lang) → Montage. Alles «so spät wie möglich»: der Tag der Entscheidung ist der späteste.
function vorlauf(code,{entscheidung=null,vergabe='Vergabe '+code,vergabeAT=20,lieferung=null,lieferAT=0,aufmassNach=[]}){
  const out=[];
  if(entscheidung)out.push({id:'e_'+code,group:'g00',type:'milestone',name:'Entscheidung Bauherrschaft: '+entscheidung,
    gewerk:code,category:'ag',owner:'Bauherrschaft',alap:true,dependencies:[]});
  out.push({id:'v_'+code,group:'g00',type:'task',name:vergabe,gewerk:code,category:'arch',owner:'ARC',durationAT:vergabeAT,alap:true,
    dependencies:entscheidung?[ea('e_'+code)]:[]});
  if(lieferung)out.push({id:'l_'+code,group:'g00',type:'task',name:lieferung,gewerk:code,category:'bau',durationAT:lieferAT,alap:true,
    lieferzeit:true,dependencies:[ea('v_'+code),...aufmassNach.map(p=>ea(p))]});
  return out;
}

export const VORGAENGE=[
  // ---------- 00 · Vergabe, Bemusterung und Lieferzeiten ----------
  ...vorlauf('BM',{vergabe:'Vergabe Erd-, Rohbau- und Abdichtungsarbeiten',vergabeAT:25}),
  ...vorlauf('AR',{vergabe:'Vergabe Abbruch und Rückbau'}),
  ...vorlauf('SB',{vergabe:'Vergabe Stahlbau',lieferung:'Stahlbau: Werkplanung und Fertigung',lieferAT:30}),
  ...vorlauf('ZI',{vergabe:'Vergabe Holzbau',lieferung:'Holzbau: Werkplanung, Abbund und Vorfertigung',lieferAT:40}).map(t=>t.id==='l_ZI'?{...t,bedingung:'holzbau'}:t),
  ...vorlauf('FE',{entscheidung:'Fenster (Profil, Farbe, Glas, Sonnenschutz)',vergabe:'Vergabe Fenster und Außentüren',
    lieferung:'Fenster: Werkplanung, Fertigung und Lieferung',lieferAT:50}),
  ...vorlauf('SS',{vergabe:'Vergabe Sonnenschutz',lieferung:'Sonnenschutz: Fertigung und Lieferung',lieferAT:30}),
  ...vorlauf('DA',{entscheidung:'Dachdeckung (Material, Farbe) und Dachfenster',vergabe:'Vergabe Dachdeckung und Spengler'}),
  ...vorlauf('DAB',{vergabe:'Vergabe Dachabdichtung',vergabeAT:15}),
  ...vorlauf('FA',{entscheidung:'Fassadenbekleidung (Material, Farbe, Musterfläche)',vergabe:'Vergabe Fassadenbekleidung',
    lieferung:'Fassadenbekleidung: Werkplanung, Fertigung und Lieferung',lieferAT:40}),
  ...vorlauf('PU',{entscheidung:'Putz (Struktur, Farbe, Musterfläche)',vergabe:'Vergabe Putz'}),
  ...vorlauf('HA',{vergabe:'Hausanschlüsse beantragen und abstimmen (Versorger)',vergabeAT:60}),
  ...vorlauf('HLS',{entscheidung:'Sanitärobjekte, Armaturen und Heizflächen (vor der Rohinstallation)',vergabe:'Vergabe Heizung, Lüftung, Sanitär'}),
  ...vorlauf('ELT',{entscheidung:'Schalterprogramm, Leuchten und Gebäudetechnik (vor der Rohinstallation)',vergabe:'Vergabe Elektro'}),
  ...vorlauf('AZ',{entscheidung:'Aufzug (Kabine, Türen, Ausstattung)',vergabe:'Vergabe Aufzug',
    lieferung:'Aufzug: Werkplanung, Fertigung und Lieferung',lieferAT:70}),
  {id:'v_AUS',group:'g00',type:'task',name:'Vergabe Trockenbau, Estrich und Maler',gewerk:'',fuer:['TB','ES','MA'],category:'arch',owner:'ARC',
    durationAT:20,alap:true,dependencies:[]},
  ...vorlauf('NS',{entscheidung:'Naturstein (Material, Oberfläche, Formate)',vergabe:'Vergabe Naturstein',
    lieferung:'Naturstein: Aufmaß, Zuschnitt und Lieferung',lieferAT:40,aufmassNach:['m201']}),
  ...vorlauf('FL',{entscheidung:'Fliesen (Bemusterung)',vergabe:'Vergabe Fliesen'}),
  ...vorlauf('BO',{entscheidung:'Parkett (Holzart, Format, Oberfläche)',vergabe:'Vergabe Parkett und Bodenbeläge',
    lieferung:'Parkett: Lieferung',lieferAT:20}),
  ...vorlauf('IT',{entscheidung:'Innentüren (Modell, Oberfläche, Beschläge)',vergabe:'Vergabe Innentüren',
    lieferung:'Innentüren: Aufmaß, Fertigung und Lieferung',lieferAT:40,aufmassNach:['t403']}),
  ...vorlauf('BT',{entscheidung:'Küche und Einbaumöbel (Planung, Fronten, Geräte)',vergabe:'Vergabe Schreiner',
    lieferung:'Schreiner: Aufmaß, Werkplanung und Fertigung',lieferAT:40,aufmassNach:['t403']}),
  ...vorlauf('SL',{entscheidung:'Treppen und Geländer (Gestaltung)',vergabe:'Vergabe Metallbau',
    lieferung:'Metallbau: Aufmaß, Werkplanung und Fertigung',lieferAT:30,aufmassNach:['m201']}),
  ...vorlauf('GL',{vergabe:'Vergabe Glas',lieferung:'Glas: Aufmaß und Fertigung',lieferAT:20,aufmassNach:['m401']}),
  ...vorlauf('KA',{entscheidung:'Kamin (Modell, Verkleidung)',vergabe:'Vergabe Kamin',lieferung:'Kamin: Fertigung und Lieferung',lieferAT:40}),
  ...vorlauf('WE',{entscheidung:'Sauna und Wellness (Ausstattung, Holz)',vergabe:'Vergabe Sauna und Wellness',
    lieferung:'Sauna und Wellness: Fertigung und Lieferung',lieferAT:40}),
  ...vorlauf('AA',{entscheidung:'Außenanlagen (Beläge, Pflanzen, Beleuchtung)',vergabe:'Vergabe Außenanlagen'}),

  // ---------- 01 · Baubeginn, Erdarbeiten und Rohbau ----------
  {id:'m100',group:'g01',type:'milestone',name:'Baugenehmigung liegt vor, Baubeginn angezeigt',category:'ag',owner:'Bauherrschaft + ARC',alap:true,dependencies:[]},
  {id:'m101',group:'g01',type:'milestone',name:'Baubeginn',category:'qa',owner:'Bauleitung',bauherr:true,earliestOffsetAT:40,
    dependencies:[ea('m100',5),ea('v_BM',10)]},
  {id:'t100',group:'g01',type:'task',name:'Abbruch und Rückbau des Bestands',gewerk:'AR',category:'bau',durationAT:15,skaliert:true,
    dependencies:[ea('m101',0),ea('v_AR',5)]},
  {id:'t101',group:'g01',type:'task',name:'Baustelleneinrichtung, Schnurgerüst und Vermessung',gewerk:'BM',category:'bau',durationAT:5,skaliert:true,
    dependencies:[ea('m101',0),ea('t100')]},
  {id:'t102',group:'g01',type:'task',name:'Baugrube ausheben, Bodenaustausch',gewerk:'ER',category:'bau',durationAT:10,skaliert:true,witterung:true,
    bedingung:'keller',dependencies:[aa('t101',2)]},
  {id:'t103',group:'g01',type:'task',name:'Erdarbeiten und Gründung vorbereiten',gewerk:'ER',category:'bau',durationAT:5,skaliert:true,witterung:true,
    bedingung:'!keller',dependencies:[aa('t101',2)]},
  {id:'t104',group:'g01',type:'task',name:'Sauberkeitsschicht, Grundleitungen, Fundamente und Bodenplatte',gewerk:'BM',category:'bau',durationAT:10,
    skaliert:true,witterung:true,dependencies:[ea('t102'),ea('t103')]},
  {id:'t105',group:'g01',type:'task',name:'Wände Untergeschoss (Stahlbeton)',gewerk:'BM',category:'bau',durationAT:15,skaliert:true,witterung:true,
    bedingung:'keller',dependencies:[ea('t104',2)]},
  {id:'t106',group:'g01',type:'task',name:'Decke über Untergeschoss',gewerk:'BM',category:'bau',durationAT:8,skaliert:true,witterung:true,
    bedingung:'keller',dependencies:[ea('t105')]},
  {id:'t107',group:'g01',type:'task',name:'Abdichtung, Perimeterdämmung und Dränage Untergeschoss',gewerk:'AB',category:'bau',durationAT:8,
    skaliert:true,witterung:true,bedingung:'keller',dependencies:[ea('t105',5)]},
  {id:'t108',group:'g01',type:'task',name:'Arbeitsraum verfüllen',gewerk:'ER',category:'bau',durationAT:5,skaliert:true,witterung:true,
    bedingung:'keller',dependencies:[ea('t107'),ea('t106')]},
  {id:'t109',group:'g01',type:'task',name:'Rohbau Erd- und Obergeschoss (Wände, Decken, Treppen)',gewerk:'BM',category:'bau',durationAT:35,
    skaliert:true,witterung:true,bedingung:'!holzbau',dependencies:[ea('t106',2)]},
  {id:'t110',group:'g01',type:'task',name:'Massive Bauteile Erd- und Obergeschoss (Kern, Treppenhaus, Aufzugsschacht)',gewerk:'BM',category:'bau',
    durationAT:10,skaliert:true,witterung:true,bedingung:'holzbau massivteile',dependencies:[ea('t106',2)]},
  {id:'t113',group:'g01',type:'task',name:'Stahlbau: Stützen und Träger',gewerk:'SB',category:'bau',durationAT:5,skaliert:true,
    dependencies:[ea('t106',2),ea('l_SB')]},
  {id:'t111',group:'g01',type:'task',name:'Holzbau Erd- und Obergeschoss: Montage Wände und Decken',gewerk:'ZI',category:'bau',durationAT:10,
    skaliert:true,witterung:true,bedingung:'holzbau',dependencies:[ea('t106',3),aa('t110',5),aa('t113',2),ea('l_ZI')]},
  {id:'t112',group:'g01',type:'task',name:'Dachkonstruktion (Abbund, Montage)',gewerk:'ZI',category:'bau',durationAT:8,skaliert:true,witterung:true,
    bedingung:'holzdach',dependencies:[ea('t111'),ea('t109'),ea('l_ZI')]},
  {id:'m102',group:'g01',type:'milestone',name:'Richtfest (Rohbau und Dachkonstruktion stehen)',category:'qa',owner:'Bauherrschaft + ARC',bauherr:true,
    dependencies:[ms('t112'),ms('t111'),ms('t109'),ms('t110'),ms('t113')]},

  // ---------- 02 · Dach und Gebäudehülle ----------
  {id:'t201',group:'g02',type:'task',name:'Dachdeckung mit Unterdach und Dachfenstern',gewerk:'DA',category:'bau',durationAT:15,skaliert:true,witterung:true,
    dependencies:[ea('m102'),ea('v_DA',5)]},
  {id:'t202',group:'g02',type:'task',name:'Dachabdichtung (Flachdach, Terrassen)',gewerk:'DAB',category:'bau',durationAT:8,skaliert:true,witterung:true,
    dependencies:[ea('m102'),ea('v_DAB',5)]},
  {id:'t203',group:'g02',type:'task',name:'Spenglerarbeiten (Rinnen, Anschlüsse, Verblechungen)',gewerk:'SP',category:'bau',durationAT:8,skaliert:true,
    witterung:true,dependencies:[aa('t201',5),aa('t202',3),ea('v_DA',5)]},
  {id:'t204',group:'g02',type:'task',name:'Fenster und Außentüren montieren',gewerk:'FE',category:'bau',durationAT:10,skaliert:true,
    dependencies:[ea('m102'),ea('l_FE')]},
  {id:'m201',group:'g02',type:'milestone',name:'Gebäude dicht (Dach und Fenster geschlossen)',category:'qa',owner:'Bauleitung',bauherr:true,
    dependencies:[ms('t201'),ms('t202'),ms('t204')]},
  {id:'t205',group:'g02',type:'task',name:'Fassadenbekleidung: Unterkonstruktion, Dämmung und Bekleidung',gewerk:'FA',category:'bau',durationAT:20,
    skaliert:true,witterung:true,dependencies:[ea('t204',5),ea('l_FA')]},
  {id:'t206',group:'g02',type:'task',name:'Fassade: Putzträger, Außenputz und Anstrich',gewerk:'PU',category:'bau',durationAT:20,skaliert:true,
    witterung:true,bedingung:'aussenputz',dependencies:[ea('t204',5),ea('v_PU',5)]},
  {id:'t207',group:'g02',type:'task',name:'Sonnenschutz montieren',gewerk:'SS',category:'bau',durationAT:5,skaliert:true,
    dependencies:[ea('t205'),ea('t206'),ea('l_SS')]},
  {id:'t208',group:'g02',type:'task',name:'Gerüst abbauen',gewerk:'BM',category:'bau',durationAT:3,skaliert:true,
    dependencies:[ea('t205'),ea('t206'),ea('t203'),ea('t207')]},

  // ---------- 03 · Technische Anlagen ----------
  {id:'t301',group:'g03',type:'task',name:'Hausanschlüsse herstellen (Wasser, Abwasser, Strom, Telekommunikation)',gewerk:'HA',category:'bau',durationAT:5,
    dependencies:[ea('t108',10),ea('t104',10),ea('v_HA')]},
  {id:'t302',group:'g03',type:'task',name:'Heizung, Lüftung, Sanitär: Rohinstallation',gewerk:'HLS',category:'bau',durationAT:25,skaliert:true,
    dependencies:[ea('m201'),ea('v_HLS',5)]},
  {id:'t303',group:'g03',type:'task',name:'Elektro: Rohinstallation',gewerk:'ELT',category:'bau',durationAT:20,skaliert:true,
    dependencies:[ea('m201'),ea('v_ELT',5)]},
  {id:'t304',group:'g03',type:'task',name:'Aufzug: Montage',gewerk:'AZ',category:'bau',durationAT:15,
    dependencies:[ea('m201'),ea('t110'),ea('l_AZ')]},
  {id:'t305',group:'g03',type:'task',name:'Wärmeerzeuger in Betrieb (für das Aufheizen des Estrichs)',gewerk:'HLS',category:'bau',durationAT:5,
    dependencies:[ea('t302'),ea('t301')]},
  {id:'t306',group:'g03',type:'task',name:'Heizung, Lüftung, Sanitär: Endmontage (Objekte, Armaturen)',gewerk:'HLS',category:'bau',durationAT:15,skaliert:true,
    dependencies:[ea('t407'),ea('t408')]},
  {id:'t307',group:'g03',type:'task',name:'Elektro: Endmontage (Schalter, Leuchten, Verteiler)',gewerk:'ELT',category:'bau',durationAT:10,skaliert:true,
    dependencies:[aa('t417',3)]},
  {id:'t308',group:'g03',type:'task',name:'Medientechnik einbauen',gewerk:'MM',category:'bau',durationAT:5,dependencies:[aa('t307',2)]},

  // ---------- 04 · Innenausbau ----------
  {id:'t401',group:'g04',type:'task',name:'Trockenbau: Ständerwände (erste Seite) und Vorsatzschalen',gewerk:'TB',category:'bau',durationAT:15,skaliert:true,
    dependencies:[ea('m201'),ea('v_AUS',5)]},
  {id:'t402',group:'g04',type:'task',name:'Innenputz',gewerk:'PU',category:'bau',durationAT:15,skaliert:true,bedingung:'innenputz',
    dependencies:[ea('t302'),ea('t303'),ea('v_PU',5)]},
  {id:'t403',group:'g04',type:'task',name:'Trockenbau: Beplankung, Decken und Spachtelung',gewerk:'TB',category:'bau',durationAT:20,skaliert:true,
    dependencies:[ea('t401'),ea('t302'),ea('t303')]},
  {id:'t404',group:'g04',type:'task',name:'Fußbodenheizung verlegen',gewerk:'HLS',category:'bau',durationAT:5,skaliert:true,bedingung:'fbh',
    dependencies:[aa('t403',5),ea('t402'),ea('t302')]},
  {id:'t405',group:'g04',type:'task',name:'Estrich einbringen (Heizestrich mit Dämmung)',gewerk:'ES',category:'bau',durationAT:5,skaliert:true,
    dependencies:[ea('t404'),ea('v_AUS',5)]},
  {id:'t406',group:'g04',type:'task',name:'Estrich trocknen (Heizestrich: Funktions- und Belegreifheizen)',gewerk:'ES',category:'bau',durationAT:30,wartezeit:true,
    dependencies:[ea('t405'),ea('t305')]},
  {id:'m401',group:'g04',type:'milestone',name:'Estrich belegreif (CM-Messung)',category:'qa',owner:'Bauleitung',frist:false,
    dependencies:[ms('t406')]},
  {id:'t407',group:'g04',type:'task',name:'Fliesen und Platten (Bäder, Nebenräume)',gewerk:'FL',category:'bau',durationAT:15,skaliert:true,
    dependencies:[ea('m401'),ea('v_FL',5)]},
  {id:'t408',group:'g04',type:'task',name:'Naturstein: Böden, Treppen und Bäder',gewerk:'NS',category:'bau',durationAT:20,skaliert:true,
    dependencies:[ea('m401'),ea('l_NS')]},
  {id:'t409',group:'g04',type:'task',name:'Maler: Grund- und Zwischenbeschichtung',gewerk:'MA',category:'bau',durationAT:10,skaliert:true,
    dependencies:[ea('t403'),ea('t402',10)]},
  {id:'t410',group:'g04',type:'task',name:'Parkett und Bodenbeläge',gewerk:'BO',category:'bau',durationAT:10,skaliert:true,
    dependencies:[ea('m401',5),ea('t409'),ea('l_BO')]},
  {id:'t411',group:'g04',type:'task',name:'Treppen, Geländer und Brüstungen (Metallbau)',gewerk:'SL',category:'bau',durationAT:8,skaliert:true,
    dependencies:[ea('t408'),ea('t410'),ea('l_SL')]},
  {id:'t412',group:'g04',type:'task',name:'Glaswände, Ganzglastüren und Glasbrüstungen',gewerk:'GL',category:'bau',durationAT:5,skaliert:true,
    dependencies:[ea('t410'),ea('t408'),ea('l_GL')]},
  {id:'t413',group:'g04',type:'task',name:'Innentüren montieren',gewerk:'IT',category:'bau',durationAT:8,skaliert:true,
    dependencies:[ea('t410'),ea('t408'),ea('l_IT')]},
  {id:'t414',group:'g04',type:'task',name:'Einbaumöbel und Küche',gewerk:'BT',category:'bau',durationAT:15,skaliert:true,
    dependencies:[ea('t410'),ea('t409'),ea('l_BT')]},
  {id:'t415',group:'g04',type:'task',name:'Kamin: Feuerstätte und Verkleidung',gewerk:'KA',category:'bau',durationAT:5,
    dependencies:[ea('t409'),ea('l_KA')]},
  {id:'t416',group:'g04',type:'task',name:'Sauna und Wellness einbauen',gewerk:'WE',category:'bau',durationAT:8,
    bedingung:'sauna',dependencies:[ea('t407'),ea('t408'),ea('l_WE')]},
  {id:'t417',group:'g04',type:'task',name:'Maler: Schlussbeschichtung',gewerk:'MA',category:'bau',durationAT:8,skaliert:true,
    dependencies:[ea('t413'),aa('t414',5),ea('t411'),ea('t409')]},
  {id:'t418',group:'g04',type:'task',name:'Schließanlage einbauen',gewerk:'SA',category:'bau',durationAT:2,dependencies:[ea('t413')]},

  // ---------- 05 · Außenanlagen ----------
  {id:'t501',group:'g05',type:'task',name:'Stützwände und Mauern (Stahlbeton)',gewerk:'BM',category:'bau',durationAT:15,skaliert:true,witterung:true,
    bedingung:'stuetzwand',dependencies:[ea('t108'),ea('t104')]},
  {id:'t502',group:'g05',type:'task',name:'Außenanlagen: Gelände, Leitungen und Unterbau',gewerk:'AA',category:'bau',durationAT:15,skaliert:true,witterung:true,
    dependencies:[ea('t208'),ea('v_AA',5)]},
  {id:'t503',group:'g05',type:'task',name:'Wege, Zufahrt, Terrassen und Beläge',gewerk:'AA',category:'bau',durationAT:20,skaliert:true,witterung:true,
    dependencies:[ea('t502')]},
  {id:'t504',group:'g05',type:'task',name:'Nebengebäude und Einbauten im Garten',gewerk:'AA',category:'bau',durationAT:15,skaliert:true,witterung:true,
    bedingung:'gartenbauten',dependencies:[aa('t502',5)]},
  {id:'t505',group:'g05',type:'task',name:'Pool oder Whirlpool',gewerk:'WE',category:'bau',durationAT:5,bedingung:'pool',
    dependencies:[aa('t503',5),ea('l_WE')]},
  {id:'t506',group:'g05',type:'task',name:'Pflanzung, Rasen und Fertigstellungspflege',gewerk:'AA',category:'bau',durationAT:10,skaliert:true,witterung:true,
    pflanzzeit:true,dependencies:[ea('t503')]},
  {id:'m501',group:'g05',type:'milestone',name:'Außenanlagen fertig',category:'qa',owner:'Bauleitung',bauherr:true,
    dependencies:[ms('t506'),ms('t503'),ms('t504'),ms('t505')]},

  // ---------- 06 · Abnahmen und Übergabe ----------
  {id:'t601',group:'g06',type:'task',name:'Inbetriebnahmen, Einregulierung und Prüfungen (Technik, Aufzug)',gewerk:'HLS',category:'qa',durationAT:5,
    dependencies:[ea('t306'),ea('t307'),ea('t304'),ea('t308')]},
  {id:'t602',group:'g06',type:'task',name:'Baureinigung',gewerk:'RE',category:'bau',durationAT:3,dependencies:[ea('t417'),ea('t414'),aa('t601')]},
  {id:'t603',group:'g06',type:'task',name:'Abnahme mit Begehung und Mängelliste',gewerk:'',category:'qa',owner:'ARC + Bauherrschaft',durationAT:3,
    dependencies:[ea('t602'),ea('t601'),ea('t417'),ea('t415'),ea('t416'),ea('t412'),ea('t418')]},
  {id:'m601',group:'g06',type:'milestone',name:'Fertigstellung',category:'qa',owner:'Bauleitung',bauherr:true,dependencies:[ms('t603')]},
  {id:'t604',group:'g06',type:'task',name:'Mängelbeseitigung',gewerk:'',category:'bau',owner:'Firmen',durationAT:15,dependencies:[ea('t603')]},
  {id:'m602',group:'g06',type:'milestone',name:'Übergabe an die Bauherrschaft',category:'ag',owner:'Bauherrschaft + ARC',bauherr:true,
    dependencies:[ea('m601',5)]}
];

const ROH={
  project:{name:'Muster Bauzeitenplan',phase:'LPH8',planArt:'bauzeitenplan',start:'2027-01-04',end:'2027-01-04',standDate:'2027-01-04',
    standLabel:'Muster v0.1',scheduleModel:'network-v1',criticalPathState:'not_calculated',referenzBGF:400,calendar:{region:'DE-BY',nonWorkingDates:[]}},
  groups:GRUPPEN,
  tasks:VORGAENGE.map(t=>({owner:'',note:'',status:'Nicht begonnen',progress:0,critical:false,optional:false,...t,
    durationAT:t.type==='milestone'?0:t.durationAT,start:'2027-01-04',end:'2027-01-04',
    pred:t.dependencies?.[0]?.pred||'',rel:t.dependencies?.[0]?.rel||'EA'}))
};
// Termine nur für die Ansicht des Musters (alle Varianten nebeneinander, ab Montag, 4. Januar 2027); beim Anlegen
// rechnet office-core.js sie aus dem Zuschnitt neu.
const core=createRequire(import.meta.url)('../../office-core.js');
const gerechnet=core.cloneStateForProject(ROH,{start:'2027-01-04',number:'Muster',name:'Bauzeitenplan',phase:'LPH8',version:'0.1',today:'2027-01-04'});
export const MUSTER={...ROH,project:{...ROH.project,end:gerechnet.project.end,calendar:gerechnet.project.calendar},
  tasks:ROH.tasks.map(t=>{const g=gerechnet.tasks.find(x=>x.id===t.id);return {...t,start:g.start,end:g.end}})};

// Aufruf von Hand: node scripts/bauzeitenplan/muster.mjs <ziel.sql> schreibt die Migration des Musters.
// Nur wenn genau diese Datei aufgerufen wird (nicht beim Import aus einem anderen Skript gleichen Namens).
if(process.argv[1]&&process.argv[2]&&import.meta.url===(await import('node:url')).pathToFileURL((await import('node:path')).resolve(process.argv[1])).href){
  const fs=await import('node:fs');
  // Eine Zeile je Gruppe und Vorgang: Änderungen am Muster bleiben im Diff lesbar.
  if(Object.keys(MUSTER).join()!=='project,groups,tasks')throw new Error('Muster: unerwartete Schlüssel');
  const zeilen=(name,liste)=>'"'+name+'":[\n'+liste.map(x=>JSON.stringify(x)).join(',\n')+'\n]';
  const json='{"project":'+JSON.stringify(MUSTER.project)+',\n'+zeilen('groups',MUSTER.groups)+',\n'+zeilen('tasks',MUSTER.tasks)+'}';
  const sql='-- TBA Office: Muster-Bauzeitenplan LPH 8 v0.1 (erzeugt aus scripts/bauzeitenplan/muster.mjs, nie von Hand).\n'+
    '-- Additiv: neue Muster-Version, keine Instanz wird berührt. Hinweise und Quellen: docs/BAUZEITENPLAN-MUSTER-HINWEISE.md.\n'+
    "insert into public.office_terminplan_templates(phase,title,description,version,status,is_active,state)\n"+
    "values ('LPH8','Muster-Bauzeitenplan','Bauzeitenplan einer Villa mit Keller (Referenz 400 m² BGF): Vergabe, Bemusterung und Lieferzeiten so spät wie möglich, "+
    "Rohbau, Hülle, Technik, Ausbau, Außenanlagen und Übergabe; beim Anlegen aus der Kostenberechnung zugeschnitten. Richtdauern sind Annahmen und zu kalibrieren.',"+
    "'0.1','Entwurf',true,$tpl$"+json+"$tpl$::jsonb)\non conflict (phase,version) do nothing;\n";
  fs.writeFileSync(process.argv[2],sql);
  console.log('geschrieben:',process.argv[2],json.length,'Zeichen,',MUSTER.tasks.length,'Vorgänge');
}
