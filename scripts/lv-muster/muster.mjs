// TBA Office · Muster-Leistungsverzeichnisse v0.1 (19.12.2026, Claude; Gari: «Empieza a construir todo lo que propones
// para el LPH6 y LPH7 … solo Muster Tools … como si fueran para … una Villa de esas dimensiones»). Quelle der Muster:
// aus dieser Datei entsteht app/data/lv-muster-v0.1.json (node scripts/lv-muster/muster.mjs <ziel.json>), nie von Hand.
//
// Eigene, herstellerneutrale Texte des Büros für die Muster-Villa (rund 750 m² BGF, siehe
// docs/VERGABETERMINPLAN-MUSTER-HINWEISE.md); keine Normtexte, keine Marken, keine Daten eines Projekts. Mengen und
// Einheitspreise sind erfundene Richtwerte des Musters (netto), kein Angebot; im Projekt kommen sie aus der
// Ausführungsplanung und dem Datenpool. Kostenvorgaben: die Kostengruppen des Musters, ebenfalls erfunden.

import {createRequire} from 'node:module';
import {MUSTER as VERGABE,BAUZEITENPLAN} from '../vergabe/muster.mjs';
const require=createRequire(import.meta.url);
const L=require('../../lv-kern.js'),V=require('../../vergabe.js');

const pos=(kurztext,menge,einheit,ep,{lang=[],art='normal',kg='334'}={})=>({kurztext,langtext:lang.join('\n'),menge,einheit,ep,art,kg,
  herkunft:{art:'richtwert',text:'Richtwert des Musters (erfunden)'}});
const titel=(name,positionen,vorbemerkung='')=>({titel:name,vorbemerkung,positionen});

const VE05={titel:'Fenster und Außentüren',ve:'05',gewerke:['FE'],stlb:['026'],
  vorbemerkungen:[
    'Grundlage ist die Ausführungsplanung mit dem in den Vergabeunterlagen genannten Planstand; Maße am Bau nehmen.',
    'Alle Elemente nach der Bemusterung mit der Bauherrschaft: Holzart, Oberflächen, Farbtöne, Beschläge und Griffe.',
    'Wärmeschutz: Nachweis des Wärmedurchgangskoeffizienten je Element (Uw) mit dem Angebot; Werte der Positionen sind Höchstwerte.',
    'Montage nach den anerkannten Regeln der Technik, innen luftdicht, außen schlagregendicht und diffusionsoffen; Montageplanung vor der Fertigung zur Freigabe.',
    'Schnittstellen: Sonnenschutz (eigene Vergabeeinheit) mit Führungsschienen und Revisionsöffnungen abstimmen; Putz und Spengler schließen an die Anschlussbänder an.',
    'Zur Abnahme: Pflege- und Wartungsanleitung, Wartungsplan, Nachweise der Verglasung und der Montage.'
  ].join('\n'),
  bereiche:[
    titel('Allgemeine Leistungen',[
      pos('Baustelleneinrichtung',1,'psch',3500,{art:'pauschal',kg:'391',lang:['Einrichten, Vorhalten und Räumen der Baustelle für die Leistungen dieses LV, einschließlich Lagerung der Elemente und Abfuhr der Verpackung.']}),
      pos('Aufmaß am Bau, Werk- und Montageplanung',1,'psch',4800,{art:'pauschal',lang:['Aufmaß aller Öffnungen am Bau, Werkplanung der Elemente und Montageplanung der Anschlüsse in Grundriss und Schnitt, zur Freigabe vor der Fertigung.']}),
      pos('Bemusterung',1,'psch',1200,{art:'pauschal',lang:['Musterecke Rahmen und Flügel mit Oberfläche innen und außen, Beschlag und Griff; Vorstellung im Bemusterungstermin.']}),
      pos('Schutz bis zur Abnahme und Endreinigung',1,'psch',1900,{art:'pauschal',lang:['Schutz der eingebauten Elemente bis zur Abnahme, Entfernen der Schutzfolien, Reinigung von Rahmen und Glas.']})
    ]),
    titel('Fenster',[
      pos('Fenster Holz-Aluminium, einflügelig, Dreh-Kipp',16,'St',1580,{lang:['Fenster aus Holz mit äußerer Aluminium-Deckschale, einflügelig, Dreh-Kipp.',
        'Holz nach Bemusterung, innen lackiert nach Farbkonzept; Aluminium außen pulverbeschichtet, Farbton nach Bemusterung.',
        'Verglasung: Dreifach-Wärmedämmglas, Ug höchstens 0,6 W/(m²K), warme Kante; Uw des Elements höchstens 0,85 W/(m²K).',
        'Beschlag verdeckt liegend, Fehlbedienungssperre; Griff nach Bemusterung.',
        'Größe etwa 1,01 × 1,51 m, genaue Maße nach Aufmaß am Bau.']}),
      pos('Fenster Holz-Aluminium, zweiflügelig mit Stulp',12,'St',2650,{lang:['Wie Position 02.0010, zweiflügelig mit Stulp, ein Flügel Dreh-Kipp, ein Flügel Dreh.','Größe etwa 1,76 × 1,51 m.']}),
      pos('Festverglasung bodentief',8,'St',4900,{lang:['Festverglasung in Holz-Aluminium-Rahmen, bodentief, Anschluss an die Bodenplatte nach Detail.',
        'Verglasung innen Verbundsicherheitsglas (absturzsichernd nach Statik), Ug höchstens 0,6 W/(m²K).','Größe etwa 2,51 × 2,76 m.']}),
      pos('Fenster Bad, einflügelig, Kipp, Ornamentglas',5,'St',1090,{lang:['Wie Position 02.0010, Öffnungsart Kipp, Verglasung mit satiniertem Glas innen.','Größe etwa 0,88 × 1,01 m.']})
    ]),
    titel('Fenstertüren und Hebe-Schiebe-Türen',[
      pos('Fenstertür einflügelig, Dreh-Kipp',6,'St',2350,{lang:['Wie Position 02.0010 als Fenstertür, mit Bodenschwelle nach Detail.','Größe etwa 1,01 × 2,51 m.']}),
      pos('Hebe-Schiebe-Tür, ein Schiebe- und ein Festflügel',4,'St',16500,{lang:['Hebe-Schiebe-Tür in Holz-Aluminium, ein Schiebeflügel und ein Festflügel, Schwelle mit thermischer Trennung.',
        'Verglasung Dreifach-Wärmedämmglas, innen Verbundsicherheitsglas; Uw höchstens 0,9 W/(m²K).','Größe etwa 4,51 × 2,76 m; Gewicht der Flügel in der Montageplanung angeben.']}),
      pos('Zulage barrierearme Schwelle',10,'St',420,{lang:['Zulage zu den Positionen 03.0010 und 03.0020 für eine Schwelle mit höchstens 20 mm Höhe, mit Entwässerung nach Detail.']})
    ]),
    titel('Außentüren',[
      pos('Haustür mit Seitenteil',1,'St',12500,{lang:['Haustür in Holz-Aluminium mit verglastem Seitenteil, Türblatt flächenbündig nach Bemusterung.',
        'Mehrfachverriegelung, Sicherheitsbeschlag Widerstandsklasse RC 2, Vorbereitung für das Zutrittssystem der Elektroplanung.','Größe etwa 2,01 × 2,51 m.']}),
      pos('Nebeneingangstür Technikraum',1,'St',3200,{lang:['Außentür aus Aluminium mit thermischer Trennung, Türblatt geschlossen, Drückergarnitur und Profilzylinder nach Schließplan.','Größe etwa 1,01 × 2,13 m.']})
    ]),
    titel('Anschlüsse und Fensterbänke',[
      pos('Anschluss innen, luftdicht',300,'m',14.5,{lang:['Luftdichter Anschluss der Elemente an den Baukörper mit Fugenband, raumseitig, umlaufend.']}),
      pos('Anschluss außen, schlagregendicht',300,'m',12.8,{lang:['Schlagregendichter, diffusionsoffener Anschluss außen, umlaufend; Übergabe an Putz und Spengler.']}),
      pos('Vorwandmontage mit Montagezarge',220,'m',48,{lang:['Montage der Elemente in der Dämmebene auf Montagezarge oder -winkeln nach Montageplanung, einschließlich Befestigung und Lastabtrag.']}),
      pos('Fensterbank außen, Aluminium',48,'m',96,{lang:['Fensterbank aus Aluminium, pulverbeschichtet, Ausladung bis 280 mm, mit Endstücken und Gefälle, Anschluss an die Fensterbankanschlussprofile.']})
    ]),
    titel('Bedarfs- und Zulagepositionen',[
      pos('Zulage Sicherheitsbeschlag RC 2, Fenster im Erdgeschoss',12,'St',240,{art:'bedarf',lang:['Zulage zu den Fenstern im Erdgeschoss für Beschlag und Verglasung der Widerstandsklasse RC 2; nur auf Anordnung.']}),
      pos('Zulage Schallschutzverglasung',20,'m²',68,{art:'bedarf',lang:['Zulage für Verglasung mit erhöhtem Schallschutz; nur auf Anordnung.']}),
      pos('Insektenschutz-Drehrahmen',10,'St',180,{art:'bedarf',lang:['Insektenschutz als Drehrahmen, Rahmen pulverbeschichtet im Farbton der Fenster; nur auf Anordnung.']})
    ]),
    titel('Stundenlohnarbeiten',[
      pos('Stundenlohn Facharbeiter',16,'h',68,{art:'bedarf',lang:['Stundenlohnarbeiten nur nach vorheriger Anordnung durch die Bauleitung; Stundenzettel täglich zur Bestätigung.']}),
      pos('Stundenlohn Helfer',16,'h',52,{art:'bedarf',lang:['Wie Position 07.0010.']})
    ])
  ],
  kostenvorgaben:{'334':'260000','391':'4000'}
};

const VE16={titel:'Innentüren',ve:'16',gewerke:['IT'],stlb:['027'],
  vorbemerkungen:[
    'Grundlage ist die Ausführungsplanung (Türliste) mit dem in den Vergabeunterlagen genannten Planstand; Maße am Bau nehmen.',
    'Modell, Oberfläche, Zargen und Beschläge nach der Bemusterung mit der Bauherrschaft.',
    'Zargen erst nach dem Spachteln des Trockenbaus und vor dem Malerschluss; Türblätter nach der Schlussbeschichtung.',
    'Schließung nach dem Schließplan der Vergabeeinheit Schließanlage; Türen für Profilzylinder vorbereitet.'
  ].join('\n'),
  bereiche:[
    titel('Allgemeine Leistungen',[
      pos('Baustelleneinrichtung',1,'psch',1500,{art:'pauschal',kg:'391',lang:['Einrichten, Vorhalten und Räumen der Baustelle für die Leistungen dieses LV.']}),
      pos('Aufmaß am Bau und Werkplanung',1,'psch',1600,{art:'pauschal',kg:'344',lang:['Aufmaß aller Öffnungen am Bau und Werkplanung nach Türliste, zur Freigabe vor der Fertigung.']})
    ]),
    titel('Innentüren',[
      pos('Innentür flächenbündig, Holz lackiert',24,'St',1180,{kg:'344',lang:['Innentür mit flächenbündigem Türblatt, Röhrenspan, Oberfläche lackiert nach Farbkonzept, Blockzarge, verdeckt liegende Bänder, Magnetschloss.',
        'Größe etwa 0,885 × 2,135 m (Rohbaumaß).']}),
      pos('Innentür raumhoch',8,'St',1640,{kg:'344',lang:['Wie Position 02.0010, raumhoch ohne Sturz, Zarge bis zur Decke.','Größe etwa 0,885 × 2,60 m.']}),
      pos('Schiebetür in der Wand laufend',3,'St',2350,{kg:'344',lang:['Schiebetür in Wandtasche (Einbaukasten durch den Trockenbau), Türblatt wie Position 02.0010, Soft-Close.']}),
      pos('Ganzglastür Wellness',2,'St',1950,{kg:'344',lang:['Ganzglastür aus Einscheibensicherheitsglas, satiniert, Beschläge Edelstahl gebürstet, für feuchte Räume geeignet.']})
    ]),
    titel('Zulagen und Bedarfspositionen',[
      pos('Zulage Schallschutz Schlafräume',6,'St',260,{kg:'344',lang:['Zulage für Schallschutztüren der Schlafräume mit absenkbarer Bodendichtung.']}),
      pos('Zulage Rauchschutz Technikraum',1,'St',780,{kg:'344',art:'bedarf',lang:['Zulage für eine Rauchschutztür zum Technikraum mit Obentürschließer; nur auf Anordnung.']}),
      pos('Stundenlohn Facharbeiter',8,'h',62,{kg:'344',art:'bedarf',lang:['Stundenlohnarbeiten nur nach vorheriger Anordnung durch die Bauleitung.']})
    ])
  ],
  kostenvorgaben:{'344':'60000','391':'1500'}
};

function bauen(def,{stand='2026-12-19'}={}){
  let n=0;
  const lv={...L.leer({titel:def.titel,ve:def.ve,gewerke:def.gewerke}),stand,stlb:def.stlb,
    projekt:{name:'Muster-Villa',nummer:'Muster'},vorbemerkungen:def.vorbemerkungen,kostenvorgaben:def.kostenvorgaben,
    bereiche:def.bereiche.map(b=>({id:'b'+(++n),titel:b.titel,vorbemerkung:b.vorbemerkung,
      positionen:b.positionen.map(p=>({id:'p'+(++n),oz:'',...p,menge:String(p.menge),ep:String(p.ep)}))}))};
  const fertig=L.nummerieren(lv);
  const fehler=L.pruefen(fertig).filter(x=>x.schwere==='fehler');
  if(fehler.length)throw new Error('Muster-LV '+def.ve+' fehlerhaft: '+fehler.map(x=>x.text).join('; '));
  return fertig;
}

// Angaben für die Bürovorlagen der Vergabe (19.12.2026): erfundene Bauherrschaft und Adresse des Musters.
const PROJEKTANGABEN={bauvorhaben:'Neubau einer Villa (Muster), rund 750 m² BGF',
  bauherrschaft:{name:'Bauherrschaft Muster-Villa',strasse:'Beispielweg 2',plz:'00000',ort:'Musterstadt'},
  verfahren:'Angebotsanfrage bei ausgewählten Firmen (privater Auftraggeber)'};
// Termine je Vergabeeinheit aus dem Muster-Vergabeterminplan (scripts/vergabe/muster.mjs), für die Vergabeübersicht und
// die Bürovorlagen.
const schritt=(ve,k)=>VERGABE.tasks.find(t=>t.id==='ve'+ve+'_'+k)||{};
// Ausführung je Vergabeeinheit: die Vorgänge ihrer Gewerke im Bauzeitenplan, aus dem der Vergabeterminplan gerechnet ist
// (Ids mit t, ohne Entscheidung, Vergabe und Lieferung).
const ausfuehrung=gewerke=>{
  const t=BAUZEITENPLAN.tasks.filter(x=>(gewerke||[]).includes(x.gewerk)&&/^t\d/.test(x.id)&&x.start&&x.end);
  return t.length?{von:t.map(x=>x.start).sort()[0],bis:t.map(x=>x.end).sort().at(-1)}:{von:'',bis:''};
};
const VERGABEPLAN=V.uebersicht(VERGABE).map(u=>({ve:u.ve,titel:u.titel,gewerke:u.gewerke,lvBeginn:u.lvBeginn,
  freigabe:schritt(u.ve,'fr').end||'',versand:u.versand,angebotsabgabe:u.angebotsabgabe,pruefungBis:schritt(u.ve,'pw').end||'',
  vorschlag:u.vorschlag,vergabeentscheidung:schritt(u.ve,'en').end||'',auftrag:u.auftrag,bedarf:u.bedarf,bindefristKT:u.bindefristKT,
  ausfuehrungVon:ausfuehrung(u.gewerke).von,ausfuehrungBis:ausfuehrung(u.gewerke).bis,
  entscheidungen:(u.entscheidungen||[]).map(e=>({name:e.name,datum:e.datum}))}));

export const MUSTER={id:'tba-lv-muster',version:'0.1',stand:'2026-12-19',
  hinweis:'Eigene, herstellerneutrale Texte des Büros für die Muster-Villa (750 m² BGF). Mengen und Einheitspreise sind erfundene Richtwerte des Musters, kein Angebot.',
  projektangaben:PROJEKTANGABEN,vergabeplan:VERGABEPLAN,
  lvs:[bauen(VE05),bauen(VE16)]};

// Aufruf von Hand: node scripts/lv-muster/muster.mjs <ziel.json>.
if(process.argv[1]&&process.argv[2]&&import.meta.url===(await import('node:url')).pathToFileURL((await import('node:path')).resolve(process.argv[1])).href){
  const fs=await import('node:fs');
  fs.writeFileSync(process.argv[2],JSON.stringify(MUSTER,null,1)+'\n');
  for(const lv of MUSTER.lvs){const r=L.rechne(lv);console.log('VE',lv.ve,lv.titel,[...L.allePositionen(lv)].length,'Positionen, netto',L.euro(r.nettoCent),'Bedarf',L.euro(r.bedarfCent))}
}
