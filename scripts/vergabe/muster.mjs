// TBA Office · Muster-Vergabeterminplan (LPH 6 und 7) v0.1 (19.12.2026, Claude; Gari: «Empieza a construir todo lo que
// propones para el LPH6 y LPH7. Como Tools … solo Muster Tools Como el Terminplan, pero como si fueran para … una Villa
// de esas dimensiones»). Quelle des Musters: aus dieser Datei entsteht die Migration
// (node scripts/vergabe/muster.mjs <ziel.sql>), nie von Hand. Hinweise und Quellen: docs/VERGABETERMINPLAN-MUSTER-HINWEISE.md.
//
// Referenz: eine erfundene Villa mit rund 750 m² BGF (Ersatzneubau nach Abbruch eines Bestandsgebäudes): Untergeschoss
// mit Technik und Wellness, zwei Vollgeschosse in Massivbauweise, Flachdach, Putzfassade mit Teilflächen in vorgehängter
// Bekleidung, Personenaufzug, Kamin, Sauna, Außenpool, Hanglage mit Stützwänden. 24 Vergabeeinheiten, Einzelvergabe nach
// Gewerken; Heizung, Lüftung, Sanitär und Elektro schreibt die Fachplanung aus.
//
// Der Bedarf jeder Vergabeeinheit kommt aus dem Muster-Bauzeitenplan (scripts/bauzeitenplan/muster.mjs), zugeschnitten
// auf diese Villa, mit dem Baubeginn BAUBEGINN und der Weihnachtspause der Baustelle. Felder über den Terminplan hinaus
// (vergabe.js): ve (Nummer der VE), schritt, gewerk und fuer (Kürzel aus office_gewerke), bezug (Meilenstein des
// Bauzeitenplans zur Orientierung), bedarf (Vorgänge des
// Bauzeitenplans, Puffer, Datum), regelAT (Richtdauer der Angebotsfrist und der Schritte der Bauherrschaft), frist:false (nicht in den Fristen des Teams).

import {createRequire} from 'node:module';

const require=createRequire(import.meta.url);
const B=require('../../bauzeit.js'),C=require('../../office-core.js'),V=require('../../vergabe.js');
const {MUSTER:BZP}=await import('../bauzeitenplan/muster.mjs');

export const BAUBEGINN='2027-06-07';
export const REFERENZ_BGF=750;
const ea=(pred,lag=1)=>({pred,rel:'EA',lagDays:lag});
const ms=pred=>({pred,rel:'EA',lagDays:0});
// Entscheidungen der Bauherrschaft heißen wie im Bauzeitenplan.
const entscheidung=code=>{
  const t=BZP.tasks.find(x=>x.id==='e_'+code);
  if(!t)throw new Error('Entscheidung fehlt im Bauzeitenplan: '+code);
  return t.name.replace(/^Entscheidung Bauherrschaft: /,'');
};

// Merkmale der Muster-Villa für den Zuschnitt des Bauzeitenplans (bauzeit.js).
export function villaMerkmale(){
  const m=B.standardMerkmale(BZP);
  for(const c of ['AR','SB','DAB','FA','WE','KA','AZ','MM','SA'])m.gewerke.set(c,{cent:0n,anzahl:0,offen:0});
  for(const c of ['DA','ZI'])m.gewerke.delete(c);
  return {...m,keller:true,holzbau:false,massivteile:false,holzdach:false,steildach:false,flachdach:true,innenputz:true,aussenputz:true,
    fbh:true,stuetzwand:true,gartenbauten:true,sauna:true,pool:true,bgf:REFERENZ_BGF};
}

export const GRUNDLAGEN=[
  {id:'g00_vt',type:'task',schritt:'terminplan',name:'Vergabeterminplan aufstellen und mit der Bauherrschaft abstimmen',category:'arch',owner:'ARC',
    durationAT:3,dependencies:[]},
  {id:'g00_ve',type:'task',schritt:'strategie',name:'Vergabeeinheiten, Vergabeart und Bieterkreis vorschlagen',category:'arch',owner:'ARC',
    durationAT:5,dependencies:[ea('g00_vt')]},
  {id:'g00_vb',type:'task',schritt:'vertrag',name:'Vertragsbedingungen und Vorbemerkungen aufstellen (Vertragsgrundlagen, Sicherheiten, Abrechnung, Baustelleneinrichtung)',
    category:'arch',owner:'ARC',durationAT:8,dependencies:[ea('g00_vt')]},
  {id:'g00_ab',type:'task',schritt:'abstimmung',name:'Vergabestrategie und Vertragsbedingungen mit der Bauherrschaft abstimmen',category:'ag',
    owner:'Bauherrschaft + ARC',durationAT:5,dependencies:[ea('g00_ve'),ea('g00_vb')]},
  {id:'g00_fr',type:'milestone',schritt:'strategie_freigabe',name:'Freigabe Bauherrschaft: Vergabestrategie, Vertragsbedingungen und Bieterkreis',
    category:'ag',owner:'Bauherrschaft',dependencies:[ms('g00_ab')]}
];
// Zur Orientierung: Meilensteine des Bauzeitenplans (nicht in den Fristen; dort stehen sie im Bauzeitenplan).
export const BEZUG=[
  {id:'bz_m101',schritt:'baubeginn',bezug:'m101',name:'Bauzeitenplan: Baubeginn'},
  {id:'bz_m102',schritt:'bezug',bezug:'m102',name:'Bauzeitenplan: Richtfest'},
  {id:'bz_m201',schritt:'bezug',bezug:'m201',name:'Bauzeitenplan: Gebäude dicht'},
  {id:'bz_m601',schritt:'bezug',bezug:'m601',name:'Bauzeitenplan: Fertigstellung'}
];

export const EINHEITEN=[
  {nr:'01',titel:'Abbruch und Rückbau',gewerke:['AR'],umfang:'S',bedarf:{vergabe:['v_AR']}},
  {nr:'02',titel:'Erd-, Rohbau- und Abdichtungsarbeiten',gewerke:['BM','ER','AB'],umfang:'XL',zugeklappt:false,bedarf:{vergabe:['v_BM']},
    lvName:'Leistungsverzeichnis erstellen: Leistungsbeschreibung, Mengen aus der Ausführungs- und der Tragwerksplanung'},
  {nr:'03',titel:'Stahlbau',gewerke:['SB'],umfang:'M',bedarf:{vergabe:['v_SB']}},
  {nr:'04',titel:'Dachabdichtung und Spenglerarbeiten',gewerke:['DAB','SP'],umfang:'M',bedarf:{vergabe:['v_DAB','v_DA']}},
  {nr:'05',titel:'Fenster und Außentüren',gewerke:['FE'],umfang:'L',entscheidung:entscheidung('FE'),bedarf:{vergabe:['v_FE']}},
  {nr:'06',titel:'Sonnenschutz',gewerke:['SS'],umfang:'M',bedarf:{vergabe:['v_SS']}},
  {nr:'07',titel:'Fassadenbekleidung',gewerke:['FA'],umfang:'L',entscheidung:entscheidung('FA'),bedarf:{vergabe:['v_FA']}},
  {nr:'08',titel:'Putz und Stuck',gewerke:['PU'],umfang:'M',entscheidung:entscheidung('PU'),bedarf:{vergabe:['v_PU']}},
  {nr:'09',titel:'Heizung, Lüftung, Sanitär',gewerke:['HLS'],umfang:'L',lv:'fach',fachplanung:'HLS',entscheidung:entscheidung('HLS'),
    bedarf:{vergabe:['v_HLS']}},
  {nr:'10',titel:'Elektro und Medientechnik',gewerke:['ELT','MM'],umfang:'L',lv:'fach',fachplanung:'ELT',entscheidung:entscheidung('ELT'),
    bedarf:{vergabe:['v_ELT']}},
  {nr:'11',titel:'Aufzug',gewerke:['AZ'],umfang:'M',entscheidung:entscheidung('AZ'),bedarf:{vergabe:['v_AZ']}},
  {nr:'12',titel:'Trockenbau, Estrich und Maler',gewerke:['TB','ES','MA'],umfang:'L',bedarf:{vergabe:['v_AUS']},
    lvName:'Leistungsverzeichnisse erstellen: Trockenbau, Estrich, Maler'},
  {nr:'13',titel:'Naturstein',gewerke:['NS'],umfang:'M',entscheidung:entscheidung('NS'),bedarf:{vergabe:['v_NS']}},
  {nr:'14',titel:'Fliesen und Platten',gewerke:['FL'],umfang:'M',entscheidung:entscheidung('FL'),bedarf:{vergabe:['v_FL']}},
  {nr:'15',titel:'Parkett und Bodenbeläge',gewerke:['BO'],umfang:'M',entscheidung:entscheidung('BO'),bedarf:{vergabe:['v_BO']}},
  {nr:'16',titel:'Innentüren',gewerke:['IT'],umfang:'M',entscheidung:entscheidung('IT'),bedarf:{vergabe:['v_IT']}},
  {nr:'17',titel:'Schreiner: Küche und Einbaumöbel',gewerke:['BT'],umfang:'L',entscheidung:entscheidung('BT'),bedarf:{vergabe:['v_BT']}},
  {nr:'18',titel:'Metallbau: Treppen und Geländer',gewerke:['SL'],umfang:'M',entscheidung:entscheidung('SL'),bedarf:{vergabe:['v_SL']}},
  {nr:'19',titel:'Glas',gewerke:['GL'],umfang:'S',bedarf:{vergabe:['v_GL']}},
  {nr:'20',titel:'Kamin',gewerke:['KA'],umfang:'S',entscheidung:entscheidung('KA'),bedarf:{vergabe:['v_KA']}},
  {nr:'21',titel:'Sauna, Wellness und Pool',gewerke:['WE'],umfang:'M',entscheidung:entscheidung('WE'),bedarf:{vergabe:['v_WE']}},
  {nr:'22',titel:'Schließanlage',gewerke:['SA'],umfang:'S',bedarf:{beginn:['t418'],vorlaufAT:20}},
  {nr:'23',titel:'Baureinigung',gewerke:['RE'],umfang:'S',bedarf:{beginn:['t602'],vorlaufAT:10}},
  {nr:'24',titel:'Außenanlagen',gewerke:['AA'],umfang:'L',entscheidung:entscheidung('AA'),bedarf:{vergabe:['v_AA']}}
];

// Bauzeitenplan der Muster-Villa: zugeschnitten, Baubeginn BAUBEGINN, Weihnachtspause der Baustelle.
const y=Number(BAUBEGINN.slice(0,4));
export const BAUZEITENPLAN=B.erzeugen({muster:BZP,merkmale:villaMerkmale(),baubeginn:BAUBEGINN,
  frei:C.parseNonWorkingDates(B.weihnachtspause(y-1,y+2)).dates,core:C,projekt:{number:'Muster',name:'Villa'},version:'0.1',heute:'2026-12-19'}).state;

// Der Vergabeterminplan hat dieselbe Weihnachtspause (Bieter, Bauherrschaft und Büro), sonst nur die Feiertage in Bayern.
export const FREI=C.parseNonWorkingDates(B.weihnachtspause(y-1,y+2)).dates;
const NETZ=V.netz({grundlagen:GRUNDLAGEN,einheiten:EINHEITEN,bezug:BEZUG});
const {state:GERECHNET,bericht}=V.terminieren(NETZ,{bauzeitenplan:BAUZEITENPLAN,core:C,frei:FREI,projekt:{number:'Muster',name:'Vergabeterminplan'},heute:'2026-12-19'});
export const BERICHT=bericht;
// Das Muster: das Netz mit den Terminen der Muster-Villa (Ansicht); beim Anlegen für ein Projekt rechnet vergabe.js
// (terminieren) sie aus dem Bauzeitenplan des Projekts neu.
export const MUSTER={
  project:{name:'Muster Vergabeterminplan',phase:'LPH6',planArt:'vergabeterminplan',start:GERECHNET.project.start,end:GERECHNET.project.end,
    standDate:GERECHNET.project.start,standLabel:'Muster v0.1',scheduleModel:'network-v1',criticalPathState:'not_calculated',
    referenzBGF:REFERENZ_BGF,baubeginn:BAUBEGINN,calendar:{region:'DE-BY',nonWorkingDates:GERECHNET.project.calendar.nonWorkingDates}},
  groups:NETZ.groups,
  tasks:GERECHNET.tasks
};

// Aufruf von Hand: node scripts/vergabe/muster.mjs <ziel.sql> schreibt die Migration des Musters.
// Nur wenn genau diese Datei aufgerufen wird (nicht beim Import aus einem anderen Skript gleichen Namens).
if(process.argv[1]&&process.argv[2]&&import.meta.url===(await import('node:url')).pathToFileURL((await import('node:path')).resolve(process.argv[1])).href){
  const fs=await import('node:fs');
  if(Object.keys(MUSTER).join()!=='project,groups,tasks')throw new Error('Muster: unerwartete Schlüssel');
  // Eine Zeile je Gruppe und Vorgang: Änderungen am Muster bleiben im Diff lesbar.
  const zeilen=(name,liste)=>'"'+name+'":[\n'+liste.map(x=>JSON.stringify(x)).join(',\n')+'\n]';
  const json='{"project":'+JSON.stringify(MUSTER.project)+',\n'+zeilen('groups',MUSTER.groups)+',\n'+zeilen('tasks',MUSTER.tasks)+'}';
  const sql='-- TBA Office: Muster-Vergabeterminplan LPH 6 und 7 v0.1 (erzeugt aus scripts/vergabe/muster.mjs, nie von Hand).\n'+
    '-- Additiv: neue Muster-Version, keine Instanz wird berührt. Hinweise und Quellen: docs/VERGABETERMINPLAN-MUSTER-HINWEISE.md.\n'+
    "insert into public.office_terminplan_templates(phase,title,description,version,status,is_active,state)\n"+
    "values ('LPH6','Muster-Vergabeterminplan LPH 6 und 7','Vergabeterminplan einer Villa (Referenz 750 m² BGF, 24 Vergabeeinheiten): je Einheit "+
    "Entscheidung der Bauherrschaft, Leistungsverzeichnis, Kostenkontrolle, Freigabe, Versand, Angebotsfrist, Prüfung und Wertung, Vergabevorschlag, "+
    "Vergabeentscheidung und Auftrag, so spät wie möglich vor dem Bedarf laut Bauzeitenplan. Richtdauern sind Annahmen und zu kalibrieren.',"+
    "'0.1','Entwurf',true,$tpl$"+json+"$tpl$::jsonb)\non conflict (phase,version) do nothing;\n";
  fs.writeFileSync(process.argv[2],sql);
  console.log('geschrieben:',process.argv[2],json.length,'Zeichen,',MUSTER.tasks.length,'Vorgänge');
}
