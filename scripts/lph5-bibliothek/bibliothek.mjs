// TBA Office · Aufgabenbibliothek LPH 5 (Muster-Planner) v0.1 (20.12.2026, Claude; Gari: «El siguiente paso será hacer un
// Muster Planner para el LPH5, así como lo hicimos para el LPH3, también con Anleitung de cada Aufgabe»). Quelle der
// Bibliothek: aus dieser Datei entsteht app/data/muster-planner-lph5-v0.1.json, nie von Hand:
//   node scripts/lph5-bibliothek/bibliothek.mjs [ziel.json]
// Hinweise: docs/LPH5-AUFGABENBIBLIOTHEK.md. Die Anleitung zu jeder Karte baut scripts/muster-lph5/build_anleitung.mjs.
//
// Wie die Bibliothek LPH 3: Jeder Bucket ist eine Abgabe des Muster-Terminplans LPH 5 (v0.4), jede Karte eine Arbeit des
// Büros mit prüfbarem Ergebnis und Prüfpunkten. Karten sind über die Vorgangs-ID des Terminplans verknüpft (führt aus,
// wartet auf, fällig mit), nie über PSP oder Titel. Leistungen der Fachplaner und Prüfzeiten des Auftraggebers sind
// Wartezeit. Keine Stundenwerte; Termine des Musters sind keine Vertragsfristen. Prüfpunkte sind Arbeitshilfen des Büros,
// keine Rechtsberatung; zitiert werden Normen und Vorschriften nur mit ihrem Namen, nie mit ihrem Text.

export const VERSION='0.1-draft',STAND='2026-12-20',TERMINPLAN='0.4';

// Ergebnisregister: Code (3 Buchstaben), Name, Stände, Werkzeug im Office.
export const ERGEBNISSE=[
  ['GRL','Grundlagenvermerk LPH 5',{1:'Planstand, Auflagen, Nachweise und offene Punkte'},'Projektwissen, Entscheidungsliste'],
  ['FPL','Leistungen und Liefertermine der Fachplaner',{1:'für die LPH 5 bestätigt'},'Schnittstellen, Fachplanerbedarf'],
  ['PLI','Planliste und Planlaufplan LPH 5',{1:'angelegt mit Planläufen und Prüfregeln',2:'Endstand mit Index und Ausgabestatus'},'Planliste, Ausgaben, Verteiler'],
  ['GRU','Grundrisse 1:50',{1:'Arbeitsstand 01',2:'Arbeitsstand 02',3:'Endstand zur Ausführung'},'–'],
  ['SCH','Schnitte 1:50',{1:'Arbeitsstand 01',2:'Arbeitsstand 02',3:'Endstand zur Ausführung'},'–'],
  ['ANS','Ansichten 1:50',{1:'Arbeitsstand 01',2:'Arbeitsstand 02',3:'Endstand zur Ausführung'},'–'],
  ['LDT','Leitdetails und Bauteilaufbauten',{1:'Arbeitsstand 01',2:'mit der Fachplanung abgeglichen',3:'Endstand, von den Fachplanern bestätigt'},'–'],
  ['KAP','Detailliste (Konstruktions- und Anschlusspunkte)',{1:'erfasst und priorisiert'},'–'],
  ['SDP','Schlitz-, Durchbruchs- und Öffnungsplanung',{1:'koordiniert (Planlauf 01)',2:'abschließend abgeglichen'},'Klärungsliste'],
  ['KOL','Klärungsliste der Planläufe',{1:'Planlauf 01 erfasst',2:'Planlauf 01 gelöst',3:'Planlauf 02 integriert'},'Klärungsliste, Eingang'],
  ['SST','Schnittstellenliste und offene Entscheidungen',{1:'nach dem Planlauf 01 fortgeschrieben'},'Schnittstellen, Entscheidungsliste'],
  ['FEN','Fenster- und Außentürliste',{1:'mit Anforderungen je Element'},'–'],
  ['HUE','Detailpaket Hülle, Fugen und Abdichtungen',{1:'Details 1:10 bis 1:1'},'–'],
  ['INA','Detailpaket Innenausbau und technische Schnittstellen',{1:'Ausbaupläne und Details'},'Mustermappe'],
  ['TUE','Innentürliste',{1:'mit Anforderungen je Tür'},'–'],
  ['TXT','Textliche Ausführungsangaben',{1:'Bauteil- und Materialbeschreibung je Gewerk'},'Produktbibliothek, Leistungsverzeichnis'],
  ['PAB','Phasenabschluss LPH 5',{1:'Übergang in die Vergabe, Rückmeldung zur Bibliothek'},'Phasenwechsel, Projektwissen'],
  ['FOR','Fortgeschriebene Ausführungsplanung',{1:'an die Ergebnisse der Vergabe angepasst',2:'Rückläufe aus der Ausführung eingearbeitet'},'–'],
  ['MWP','Prüfvermerke zu Montageplänen',{1:'jeder vorgelegte Plan geprüft und vermerkt'},'–']
];

export const PARAMETER=[
  ['P-DIS','Beteiligte Disziplinen','TWP, HLS, ELT, BPH, BRS, …','Steuert die disziplinbezogenen Prüfpunkte in FPL, SDP, KOL und LDT. Ohne Fachplaner entfallen die Planläufe und die Schlitz- und Durchbruchsplanung.'],
  ['P-BRS','Brandschutzplanung in der LPH 5','ja / nein','Bei „ja“ warten L5.KOL.1 und L5.KOL.3 auch auf die Beiträge des Brandschutzes (Vorgänge 02.05 und 05.04); bei „nein“ entfallen diese Wartezeiten.'],
  ['P-FOR','Fortschreibung während Vergabe und Ausführung (Grundleistung e)','ja / nein','Grundleistung der LPH 5, im Muster-Terminplan optional. Bei „ja“ gibt es die Karten L5.FOR.1, L5.A7.AUS, L5.FOR.2 und L5.A7.ABS; bei „nein“ (vertraglich ausgeschlossen oder nicht erforderlich) entfallen sie. L5.MWP.1 gilt, sobald Firmen Montagepläne vorlegen.'],
  ['P-AGT','Art des Auftraggebers','privat / öffentlich','Bei öffentlichem Auftraggeber produktneutral beschreiben (L5.TXT.1-05).'],
  ['P-RBU','Raumbuch in detaillierter Form beauftragt','ja / nein','Besondere Leistung der LPH 5; nur bei „ja“ gilt L5.TXT.1-06.'],
  ['P-LPR','Leistungsbeschreibung mit Leistungsprogramm','ja / nein','Bei „ja“ wird die detaillierte Objektbeschreibung ganz oder teilweise Grundleistung, entsprechende Grundleistungen entfallen (HOAI Anlage 10, Fußnote zur LPH 5) – nicht ausgearbeitet.'],
  ['P-BES','Neubau oder Bestand','Neubau / Bestand','Bestand erfordert zusätzliche Grundlagen (Bestandsaufnahme, Schadstoffe, Bauteilöffnungen) – nicht ausgearbeitet.'],
  ['P-GRO','Projektgröße','klein / mittel / groß','Planarten je Person teilen oder bündeln; bei kleinen Projekten Grundrisse, Schnitte und Ansichten in einer Hand.']
];

export const BAUSTEINE={
  PLAN:'Planroutine: Plankopf, Index, Datum und Planliste',
  PRF:'Prüfroutine: Prüfung dokumentiert, Korrekturen eingearbeitet und bestätigt',
  AUS:'Ausgaberoutine: Freigabe, Versand mit Frist, Versandnachweis',
  F:'Terminplan fortschreiben (HOAI Anlage 10 LPH 5 d) – in jeder Ausgabe',
  KOO:'Koordinationsroutine: jede Klärung mit Nummer, Zuständigem und Termin in der Klärungsliste',
  ABS:'Abschlussroutine: Rückmeldung erfassen, bewerten, zuweisen, Entscheidungsliste'
};

export const STEP={E:'Erarbeiten',PRF:'Prüfen',AUS:'Ausgeben',ABS:'Abschließen'};
const SRC={E:'TBA-eigene Arbeit',PRF:'TBA-eigene Prüfung und Freigabe',AUS:'TBA-eigene Prüfung und Ausgabe',ABS:'TBA-eigene Nachbereitung und Abschluss'};

// Abgaben (Buckets): Ausgabe-Vorgang, interne Prüfung, weitere Vorgänge, Abschluss-Vorgang, Lieferumfang.
export const ABGABEN=[
  {id:'A1',title:'Grundlagen und Planläufe LPH 5',empfaenger:'Fachplaner und Auftraggeber',ausgabe:'m01',pruefung:null,weitere:['m00'],abschluss:null,
    liefer:['GRL.1','FPL.1','PLI.1'],abschlussErg:[],
    summary:'Projektstart der Ausführungsplanung: Planstand, Genehmigung und Auflagen prüfen, Leistungen und Liefertermine der Fachplaner bestätigen, Planliste und Planläufe festlegen; Ausgabe des Bearbeitungsrahmens mit M01.'},
  {id:'A2',title:'Arbeitsstand 01 an die Fachplaner',empfaenger:'Fachplaner',ausgabe:'m10',pruefung:'t013',weitere:[],abschluss:'t020',
    liefer:['GRU.1','SCH.1','ANS.1','LDT.1','KAP.1'],abschlussErg:[],
    summary:'Ausführungspläne 1:50, Leitdetails, Bauteilaufbauten und Detailliste im Arbeitsstand 01; interne Prüfung, Ausgabe an die Fachplaner mit M02 und Klärung ihrer Rückfragen.'},
  {id:'A3',title:'Planlauf 01 · Fachbeiträge koordinieren',empfaenger:'Fachplaner',ausgabe:'m30',pruefung:null,weitere:['m20'],abschluss:null,
    liefer:['SDP.1','KOL.1','SST.1','KOL.2'],abschlussErg:[],
    summary:'Fachbeiträge Arbeitsstand 01 prüfen, Schlitze und Durchbrüche koordinieren, Kollisionen erfassen und lösen, Schnittstellen fortschreiben; Ergebnis an die Fachplaner mit M04.'},
  {id:'A4',title:'Arbeitsstand 02 und Detailpakete',empfaenger:'Fachplaner',ausgabe:'m40',pruefung:'t044',weitere:[],abschluss:null,
    liefer:['GRU.2','SCH.2','ANS.2','FEN.1','HUE.1','INA.1','TUE.1','LDT.2'],abschlussErg:[],
    summary:'Ausführungspläne Stand 02, Detailpakete Hülle und Innenausbau, Fenster- und Türlisten, Abgleich der Leitdetails mit der Fachplanung; interne Prüfung und Ausgabe mit M05.'},
  {id:'A5',title:'Planlauf 02 und Prüfung durch den Auftraggeber',empfaenger:'Auftraggeber',ausgabe:'m55',pruefung:null,weitere:['m50','t060'],abschluss:'t061',
    liefer:['KOL.3','SDP.2','LDT.3'],abschlussErg:[],
    summary:'Abgestimmte Fachbeiträge integrieren, Schlitze, Durchbrüche und Leitdetails abschließend abgleichen; der koordinierte Stand geht mit M06A zur Prüfung an den Auftraggeber, seine Hinweise und Entscheidungen werden protokolliert.'},
  {id:'A6',title:'Ausgabe der Ausführungsplanung',empfaenger:'Auftraggeber, Fachplaner, Vergabe',ausgabe:'m60',pruefung:'t063',weitere:['t064'],abschluss:null,
    liefer:['GRU.3','SCH.3','ANS.3','TXT.1','PLI.2'],abschlussErg:['PAB.1'],
    summary:'Pläne im Endstand, textliche Ausführungsangaben, Vollständigkeits- und Schnittstellenprüfung, Planliste final; Ausgabe der koordinierten Ausführungsplanung mit M07 und Phasenabschluss.'},
  {id:'A7',title:'Fortschreibung während Vergabe und Ausführung',empfaenger:'Firmen',ausgabe:'m71',pruefung:null,weitere:['t072'],abschluss:'m70',
    liefer:['FOR.1','MWP.1','FOR.2'],abschlussErg:[],
    summary:'Bedingt: Ausführungsplanung an die Ergebnisse der Vergabe anpassen und den Firmen übergeben (M08), Montagepläne prüfen, Rückläufe aus der Ausführung einarbeiten; Folgeplanlauf dokumentieren (M09).'}
];

const MA='Mitarbeiter/in Architektur',PL='Projektleitung',BL='Büroleitung';
const PLAN='Plankopf, Index und Datum aktuell; Planliste nachgeführt';
// karte(id, Abgabe, Schritt, Titel, Angaben): checks als Text oder [Text, Baustein].
const k=(id,abg,schritt,title,o)=>({id,abg,schritt,title,owner:MA,review:PL,bet:'–',scope:'Regelfall',bed:null,hoai:[],vorgang:[],wartet:[],anker:null,
  erzeugt:[id.slice(3)],braucht:[],luecke:false,entfallen:{},...o,checks:o.checks.map(c=>Array.isArray(c)?c:[c,null])});

export const KARTEN=[
  // ── A1 · Grundlagen und Planläufe LPH 5
  k('L5.GRL.1','A1','E','Grundlagen der Ausführungsplanung prüfen: Entwurf, Genehmigung, Auflagen',{owner:PL,review:BL,bet:MA,
    vorgang:['m00','t001'],hoai:['a'],
    result:'Grundlagenvermerk LPH 5: maßgeblicher Planstand, Auflagen der Genehmigung, Nachweise, offene Punkte und Projektparameter',
    basis:'H: HOAI Anlage 10 LPH 5 a) (auf der Grundlage der Entwurfs- und Genehmigungsplanung). R: Baugenehmigung mit Nebenbestimmungen; bautechnische Nachweise (BayBO Art. 62, 68). V: Leistungsumfang LPH 5 laut Vertrag. I: Prüfpunkte (Bürostandard).',
    fertig:'Vermerk liegt vor; jede Auflage und jeder offene Punkt hat eine Zuständigkeit und einen Termin.',
    checks:['Maßgeblicher Planstand festgelegt: Endstand der Entwurfsplanung (L3.A7) und genehmigte Bauvorlagen mit Datum und Index',
      'Baugenehmigung oder Genehmigungsfreistellung liegt vor; jede Nebenbestimmung (Auflagen, Bedingungen) mit Zuständigkeit und Termin in einer Liste',
      'Abweichungen zwischen Genehmigungsplanung und Entwurfsstand erkannt; genehmigungsrelevante Änderungen geklärt (Änderungsantrag, Abweichung)',
      'Nachweise mit Ersteller und Termin vor Baubeginn festgehalten: Standsicherheit, Brand- und Schallschutz (BayBO Art. 62) sowie der Energienachweis; Prüfpflichten geklärt',
      'Grundlagen für die Ausführung aktuell: Vermessung und Höhenbezug, Baugrundgutachten mit Bemessungswasserstand, Leitungsauskünfte',
      'Entscheidungen und Qualitäten der LPH 3 übernommen (Entscheidungsliste, Qualitätsliste L3.QUA.2, Bauteilkatalog L3.BTK.3); offene Punkte im Planner der LPH 5',
      'Leistungsumfang LPH 5 laut Vertrag: Grundleistungen a) bis f), vereinbarte Besondere Leistungen und Ausschlüsse; Projektparameter festgelegt',
      'Kostenstand der Kostenberechnung und Budget als Bezug für die Entscheidungen der LPH 5 festgehalten',
      'Projektstart LPH 5 (M00) mit dem Auftraggeber: Ziele, Termine, Entscheidungswege und Prüffristen protokolliert']}),
  k('L5.FPL.1','A1','E','Leistungen und Liefertermine der Fachplaner für die LPH 5 bestätigen',{owner:PL,review:'–',bet:'Fachplaner',
    vorgang:['t002'],hoai:['c','d'],
    result:'Bestätigte Leistungen, Liefertermine und Austauschregeln aller beteiligten Fachplaner',
    basis:'H: HOAI Anlage 10 LPH 5 c) (Koordination und Integration der Leistungen der fachlich Beteiligten) und d) (Terminplan). R: Verantwortung des Entwurfsverfassers für das Ineinandergreifen der Fachplanungen (BayBO Art. 51 Abs. 2). V: Verträge der Fachplaner. I: Prüfpunkte.',
    fertig:'Jede Disziplin hat Leistungsumfang und Liefertermine in Textform bestätigt.',
    checks:['Beauftragung jeder benötigten Disziplin für die LPH 5 bestätigt; fehlende Beauftragung dem Auftraggeber mit ihren Folgen mitgeteilt',
      'Leistungsumfang je Fachplaner gegen die LPH 5 abgeglichen: Schal- und Bewehrungspläne, Schlitz- und Durchbruchspläne, Prüfen von Montageplänen; Lücken und Doppelungen benannt',
      'Liefertermine für den Arbeitsstand 01 der Fachbeiträge (M03) und den abgestimmten Beitrag (M06) im Terminplan bestätigt',
      'Austausch bestätigt: Dateiformat, Nullpunkt, Höhenbezug, Modell- oder Layerstruktur',
      'Jour fixe, Ansprechpartner, Rückfragewege und Prüffristen der Planläufe vereinbart',
      'Schnittstellen- und Liefermatrix der LPH 3 übernommen und für die Ausführungsplanung erweitert: wer zeichnet welches Detail in welchem Maßstab',
      'Bauphysik: Nachweise und Detailbeiträge (Wärmebrücken, Luftdichtheit, Schall- und Feuchteschutz) mit Termin abgestimmt']}),
  k('L5.PLI.1','A1','E','Planliste, Planläufe und Prüfregeln der LPH 5 festlegen',{
    vorgang:['t003'],braucht:['GRL.1','FPL.1'],hoai:['a','c'],
    result:'Planliste LPH 5 mit Planlaufplan, Prüfregeln, Verteiler und Ablage',
    basis:'H: HOAI Anlage 10 LPH 5 a) und c). I: Bürostandard für Planliste, Plannummern und Index; Office: Planliste, Ausgaben und Verteiler in den Listen des Projekts.',
    fertig:'Planliste und Planlaufplan liegen im Projekt; das Team arbeitet danach.',
    checks:['Planliste LPH 5 angelegt: alle Ausführungs-, Detail- und Ausbaupläne sowie die Listen, auch die noch nicht begonnenen',
      'Plannummern, Maßstäbe und Indexregel nach Bürostandard; Planstatus festgelegt (Vorabzug, zur Abstimmung, zur Ausführung)',
      'Planläufe mit Inhalt, Empfängern und Termin: Arbeitsstand 01 (M02), Planlauf 01 (M04), Arbeitsstand 02 (M05), Planlauf 02 (M06), Ausgabe (M07)',
      'Prüfregeln: interne Prüfung vor jedem Planlauf im Vier-Augen-Prinzip, Freigabe durch die Projektleitung; Status «zur Ausführung» erst mit der Ausgabe M07',
      'Verteiler und Format je Empfänger: Fachplaner PDF und Austauschdatei, Auftraggeber PDF, später Firmen nur gültige Pläne',
      'Ablage für Eingang, Ausgang, Fachbeiträge und Protokolle der LPH 5 im Desktop des Projekts angelegt',
      'Plankopf und Layouts im CAD für die LPH 5 eingerichtet: Planstatus, Maßstab, Verweis auf die Detailliste']}),
  k('L5.A1.AUS','A1','AUS','Bearbeitungsrahmen an Fachplaner und Auftraggeber ausgeben (M01)',{owner:PL,review:BL,
    vorgang:['m01'],braucht:['GRL.1','FPL.1','PLI.1'],hoai:['c','d'],
    result:'Bearbeitungsrahmen LPH 5 bei allen Beteiligten: Planliste, Planlaufplan, Liefertermine, Auflagenliste',
    basis:'H: HOAI Anlage 10 LPH 5 c) und d). I: Ausgaberoutine des Büros.',
    fertig:'Alle Beteiligten haben den Rahmen; M01 ist im Terminplan erledigt.',
    checks:['Rahmen vollständig: Planliste, Planlaufplan, Liefertermine, Schnittstellenmatrix, Auflagenliste und offene Punkte',
      ['Terminplan LPH 5 mit den bestätigten Lieferterminen fortgeschrieben und beigefügt','F'],
      'Offene Entscheidungen des Auftraggebers mit spätestem Termin in der Entscheidungsliste',
      ['An Fachplaner und Auftraggeber versandt; Versand dokumentiert (Datum, Verteiler); Liste «Ausgaben» nachgeführt','AUS'],
      'M01 im Terminplan als erledigt gemeldet']}),

  // ── A2 · Arbeitsstand 01 an die Fachplaner
  k('L5.GRU.1','A2','E','Grundrisse 1:50 · Arbeitsstand 01',{
    vorgang:['t010'],braucht:['GRL.1','PLI.1','LDT.1'],hoai:['a','b'],
    result:'Grundrisse aller Geschosse als Ausführungspläne im Maßstab 1:50, Arbeitsstand 01',
    basis:'H: HOAI Anlage 10 LPH 5 a) und b) (bei Gebäuden 1:50 bis 1:1). I: Prüfpunkte (Berufspraxis, Bürostandard).',
    fertig:'Grundrisssatz vollständig und in sich widerspruchsfrei; Übergabe an die Prüfung in L5.A2.PRF.',
    checks:['Alle Geschosse im Maßstab 1:50 auf Grundlage des genehmigten Entwurfs; Auflagen der Genehmigung eingearbeitet',
      'Vollständige Bemaßung: Achsen, Außen- und Innenmaßketten, Rohbaumaße der Öffnungen, Brüstungs- und Sturzhöhen',
      'Höhenkoten von Rohbau und Fertigfußboden je Raum; Bezug ±0,00 in Meter über Normalhöhennull',
      'Wandarten nach Material und Dicke gekennzeichnet (tragend, nichttragend, Vorwand); Bauteilaufbauten mit Code nach L5.LDT.1',
      'Raumstempel mit Nummer, Bezeichnung, Fläche, Bodenbelag und lichter Höhe',
      'Fenster und Türen mit Positionsnummer, Rohbaumaß und Öffnungsrichtung',
      'Schächte, Vorwände und Technikflächen nach den Angaben der Fachplanung vorgehalten; Sanitärgegenstände lagerichtig',
      'Treppen mit Steigungsverhältnis, Lauflinie und Durchgangshöhe; Umwehrungen und Absturzsicherungen dargestellt',
      [PLAN,'PLAN']]}),
  k('L5.SCH.1','A2','E','Schnitte 1:50 · Arbeitsstand 01',{
    vorgang:['t010'],braucht:['GRL.1','PLI.1','LDT.1','KAP.1'],hoai:['a','b'],
    result:'Schnitte durch alle maßgeblichen Bereiche im Maßstab 1:50, Arbeitsstand 01',
    basis:'H: HOAI Anlage 10 LPH 5 a) und b). I: Prüfpunkte (Berufspraxis, Bürostandard).',
    fertig:'Schnitte vollständig und mit den Grundrissen widerspruchsfrei; Übergabe an die Prüfung in L5.A2.PRF.',
    checks:['Schnittführung durch die maßgeblichen Bereiche: Treppen, Höhenversprünge, Dachränder, erdberührte Bauteile',
      'Höhenkoten von Rohbau und Fertig, Geschoss- und lichte Raumhöhen',
      'Bauteilaufbauten von Bodenplatte, Decken, Dach und Wänden mit Schichtdicken nach L5.LDT.1',
      'Gründung nach Baugrundgutachten und Tragwerksannahme; Dämmung unter der Bodenplatte und Frostschutz dargestellt',
      'Gelände bestehend und geplant, mit den Anschlüssen an Zugänge, Terrassen und Lichtschächte',
      'Detailverweise an allen Anschlusspunkten, Nummern nach der Detailliste L5.KAP.1',
      [PLAN,'PLAN']]}),
  k('L5.ANS.1','A2','E','Ansichten 1:50 · Arbeitsstand 01',{
    vorgang:['t010'],braucht:['GRL.1','PLI.1'],hoai:['a','b'],
    result:'Alle Ansichten im Maßstab 1:50, Arbeitsstand 01',
    basis:'H: HOAI Anlage 10 LPH 5 a) und b). I: Prüfpunkte (Berufspraxis, Bürostandard).',
    fertig:'Ansichten vollständig und mit Grundrissen und Schnitten widerspruchsfrei; Übergabe an die Prüfung in L5.A2.PRF.',
    checks:['Alle Ansichten mit Gelände bestehend und geplant sowie Höhenkoten von First, Traufe oder Attika',
      'Fassadenmaterialien mit Code; Fugenbild, Plattenraster und Teilungen bemaßt',
      'Fenster- und Türteilungen mit Öffnungsart; Sonnenschutz in der Lage dargestellt',
      'Dachentwässerung mit Rinnen, Fallrohren und Notüberläufen; Spenglerarbeiten und Durchdringungen',
      'Übereinstimmung mit den genehmigten Ansichten geprüft: Höhen, Öffnungen, Materialien',
      [PLAN,'PLAN']]}),
  k('L5.LDT.1','A2','E','Leitdetails und Bauteilaufbauten · Arbeitsstand 01',{
    vorgang:['t011'],braucht:['GRL.1','FPL.1','PLI.1'],hoai:['a','b'],
    result:'Regelaufbauten aller Bauteile und Leitdetails der prägenden Anschlüsse, Arbeitsstand 01',
    basis:'H: HOAI Anlage 10 LPH 5 a) und b). E: Abdichtungsnormen DIN 18531 bis 18535, Wärmeschutz und Wärmebrücken (Gebäudemodernisierungsgesetz, DIN 4108), Schallschutz (DIN 4109). I: Prüfpunkte.',
    fertig:'Aufbauten und Leitdetails liegen vor und sind mit der Bauphysik vorabgestimmt.',
    checks:['Regelaufbauten je Bauteil mit Schichten, Dicken und Materialien: Bodenplatte, erdberührte Wand, Außenwand, Decke, Dach, Innenwände',
      'Aufbauten mit der Bauphysik abgestimmt: Wärmeschutz nach dem Energienachweis, Schall-, Feuchte- und Brandschutz',
      'Leitdetails 1:20 bis 1:5 für die prägenden Anschlüsse: Sockel, Fenster, Dachrand oder Traufe, Terrasse, Übergang innen–außen',
      'Erdberührte Bauteile: Abdichtung nach Wassereinwirkungsklasse (DIN 18533) und Bemessungswasserstand des Baugrundgutachtens, oder WU-Konzept mit der Tragwerksplanung',
      'Dämm-, Abdichtungs- und Luftdichtheitsebene in jedem Detail durchgehend und gekennzeichnet; Wärmebrücken benannt',
      'Statische Annahmen (Auflager, Konsolen, Dämmung unter Lasten) als Annahme gekennzeichnet und an die Tragwerksplanung gegeben',
      'Toleranzen und Bauablauf berücksichtigt: wer baut zuerst, wer schließt an',
      [PLAN,'PLAN']]}),
  k('L5.KAP.1','A2','E','Konstruktions- und Anschlusspunkte erfassen und priorisieren (Detailliste)',{
    vorgang:['t012'],braucht:['GRL.1','PLI.1'],hoai:['a','b'],
    result:'Detailliste: alle Anschlusspunkte nummeriert, mit Priorität, Zuständigkeit und Termin',
    basis:'H: HOAI Anlage 10 LPH 5 b) (Detail- und Konstruktionszeichnungen im erforderlichen Umfang und Detaillierungsgrad). I: Bürostandard.',
    fertig:'Jeder Anschlusspunkt hat eine Nummer, eine Priorität und eine verantwortliche Stelle.',
    checks:['Alle Anschlusspunkte aus Grundrissen und Schnitten erfasst und nummeriert',
      'Priorität je Punkt nach Risiko (Wasser, Wärme, Tragwerk, Schall, Brand) und nach dem Bedarf der Vergabe',
      'Zuständigkeit je Punkt: Leitdetail der Architektur, Detail der Fachplanung oder Werkplanung der Firma',
      'Wiederkehrende Punkte als Regeldetail zusammengefasst, Sonderpunkte einzeln',
      'Termin je Detail nach dem Bedarf der Vergabe: welches Leistungsverzeichnis braucht das Detail bis wann',
      'Detailliste in Planliste und Planlaufplan übernommen']}),
  k('L5.A2.PRF','A2','PRF','Arbeitsstand 01 intern prüfen',{owner:PL,review:BL,
    vorgang:['t013'],braucht:['GRU.1','SCH.1','ANS.1','LDT.1','KAP.1'],hoai:['a','b'],
    result:'Geprüfter Arbeitsstand 01 mit erledigten Korrekturen',
    basis:'H: HOAI Anlage 10 LPH 5 a). I: Vier-Augen-Prinzip des Büros.',
    fertig:'Korrekturen eingearbeitet und von der prüfenden Person bestätigt.',
    checks:['Vollständig gegen die Planliste: alle Pläne und Listen des Arbeitsstands 01',
      'Pläne untereinander widerspruchsfrei: Grundrisse, Schnitte, Ansichten und Leitdetails',
      'Übereinstimmung mit Genehmigung und Auflagen; Abweichungen markiert und geklärt',
      'Maße stichprobenweise nachgerechnet: Maßketten, Gesamtmaße, Höhen',
      'Fragen an die Fachplaner in der Fragenliste gesammelt',
      ['Prüfung dokumentiert (Datum, prüfende Person, Ergebnis); Korrekturen eingearbeitet und bestätigt','PRF']]}),
  k('L5.A2.AUS','A2','AUS','Arbeitsstand 01 an die Fachplaner ausgeben (M02)',{owner:PL,review:BL,
    vorgang:['m10'],braucht:['A2.PRF'],hoai:['c','d'],
    result:'Arbeitsstand 01 bei allen Fachplanern, mit Lieferauftrag für ihre Beiträge',
    basis:'H: HOAI Anlage 10 LPH 5 c) (Bereitstellen der Arbeitsergebnisse als Grundlage für die anderen fachlich Beteiligten) und d). I: Ausgaberoutine.',
    fertig:'Versand an alle Fachplaner dokumentiert.',
    checks:['Paket vollständig: Pläne als PDF und Austauschdatei, Leitdetails, Detailliste, Fragenliste',
      'Lieferumfang und Termin der Fachbeiträge Arbeitsstand 01 (M03) im Anschreiben genannt',
      ['Gestalterische Freigabe durch die Büroleitung dokumentiert','AUS'],
      ['Versand an alle Fachplaner dokumentiert (Datum, Verteiler, Index); Liste «Ausgaben» nachgeführt','AUS'],
      ['Terminplan fortgeschrieben und beigefügt','F']]}),
  k('L5.A2.ABS','A2','ABS','Rückfragen der Fachplaner zum Arbeitsstand 01 klären',{
    anker:['t020','end'],braucht:['A2.AUS'],hoai:['c'],
    result:'Beantwortete Rückfragen der Fachplaner; offene Punkte mit Termin',
    basis:'H: HOAI Anlage 10 LPH 5 c). I: Abschlussroutine.',
    fertig:'Jede Rückfrage ist beantwortet oder hat einen Termin.',
    checks:['Rückfragen aller Fachplaner in der Fragenliste erfasst, je Disziplin nummeriert',
      'Antworten in Textform; Planänderungen mit Index',
      'Fragen mit Entscheidungsbedarf des Auftraggebers in die Entscheidungsliste übernommen',
      ['Offene Punkte einer Person und dem Planlauf 01 zugewiesen','ABS']]}),

  // ── A3 · Planlauf 01
  k('L5.SDP.1','A3','E','Schlitz-, Durchbruchs- und Öffnungsplanung koordinieren',{bet:'Fachplaner (HLS, ELT, TWP)',
    vorgang:['t025'],wartet:['t021','t022','t023'],braucht:['A2.AUS'],hoai:['c'],
    result:'Abgestimmte Lage und Größe aller Schlitze, Durchbrüche und Aussparungen, übernommen in die Pläne',
    basis:'H: HOAI Anlage 10 LPH 5 c); die Schlitz- und Durchbruchspläne erstellt die Technische Ausrüstung (HOAI Anlage 15 LPH 5 c), die Schalpläne die Tragwerksplanung (Anlage 14 LPH 5 b). E: Mauerwerksnorm (Schlitze), Leitungsanlagen-Richtlinie (Abschottungen). I: Prüfpunkte.',
    fertig:'Alle Durchbrüche sind abgestimmt und in den Plänen; Widersprüche stehen in der Klärungsliste.',
    checks:['Angaben der Technischen Ausrüstung zu Schlitzen, Durchbrüchen und Aussparungen eingegangen: Lage, Größe, Höhe, Zweck',
      'Mit Grundrissen, Schnitten und Schächten der Architektur abgeglichen; Lage in die Pläne übernommen',
      'Durchbrüche in tragenden Bauteilen von der Tragwerksplanung geprüft und in den Schalplänen',
      'Schlitze in Mauerwerk nur in den Grenzen der Mauerwerksnorm oder mit statischem Nachweis',
      'Durchführungen durch Bauteile mit Brandschutzanforderung mit Abschottung gekennzeichnet',
      ['Widersprüche als Punkte mit Zuständigem und Termin in die Klärungsliste','KOO']]}),
  k('L5.KOL.1','A3','E','Planlauf 01: Fachbeiträge prüfen und Kollisionen erfassen',{owner:PL,review:'–',bet:MA+', Fachplaner',
    vorgang:['t030'],wartet:['t021','t022','t023','t024'],braucht:['A2.AUS','A2.ABS'],hoai:['c'],
    result:'Klärungsliste Planlauf 01 mit allen Kollisionen und Widersprüchen; Koordinationsprotokoll',
    basis:'H: HOAI Anlage 10 LPH 5 c) (Koordination und Integration der Leistungen der fachlich Beteiligten). I: Prüfpunkte.',
    fertig:'Jede Kollision ist erfasst und einer Lösung mit Termin zugeordnet; das Protokoll ist verteilt.',
    checks:['Eingang jedes Fachbeitrags Arbeitsstand 01 festgehalten und gegen den Lieferumfang geprüft (Liste «Eingang»)',
      'Pläne oder Modelle von Tragwerk, Technischer Ausrüstung und Architektur überlagert',
      ['Jede Kollision mit Nummer, Ort, Beteiligten, Lösungsvorschlag, Zuständigem und Termin in der Klärungsliste','KOO'],
      'Koordinationsbesprechung mit allen Fachplanern; Protokoll verteilt',
      'Folgen für Kosten, Termine und Gestaltung bewertet; Entscheidungsbedarf des Auftraggebers erkannt',
      'Lösungen, die die Genehmigung berühren, markiert']}),
  k('L5.SST.1','A3','E','Schnittstellenliste und offene Entscheidungen fortschreiben',{owner:PL,review:'–',
    vorgang:['t031'],braucht:['FPL.1','KAP.1','A2.ABS'],hoai:['c'],
    result:'Fortgeschriebene Schnittstellenliste und Entscheidungsliste nach dem Planlauf 01',
    basis:'H: HOAI Anlage 10 LPH 5 c). I: Office: Schnittstellen- und Liefermatrix, Entscheidungsliste.',
    fertig:'Beide Listen fortgeschrieben und an das Team verteilt.',
    checks:['Schnittstellen je Gewerk fortgeschrieben: wer plant, wer liefert, wer montiert, wer schließt an',
      'Für jeden Punkt der Detailliste die Zuständigkeit bestätigt: Architektur, Fachplanung oder Firma',
      'Offene Entscheidungen des Auftraggebers mit spätestem Termin und der Folge eines Verzugs in der Entscheidungsliste',
      'Schnittstellen den künftigen Vergabeeinheiten zugeordnet',
      'Listen an Projektteam und Fachplaner verteilt']}),
  k('L5.KOL.2','A3','E','Planlauf 01: Kollisionen lösen und Durchbrüche festlegen',{bet:'Fachplaner',
    vorgang:['t032'],wartet:['m20'],braucht:['KOL.1','SDP.1','SST.1'],hoai:['c'],
    result:'Gelöste Kollisionen und abgestimmte Durchbrüche als Grundlage für den Arbeitsstand 02',
    basis:'H: HOAI Anlage 10 LPH 5 c). I: Prüfpunkte.',
    fertig:'Jede Kollision ist gelöst oder hat einen Termin im Planlauf 02.',
    checks:['Jede Kollision der Klärungsliste mit Lösung, Status und Datum',
      'Lösungen in die Pläne der Architektur übernommen oder an die Fachplaner zurückgegeben',
      'Geänderte Durchbrüche von der Tragwerksplanung bestätigt',
      'Kostenwirksame Lösungen dem Auftraggeber zur Entscheidung vorgelegt (Entscheidungsliste)',
      'Restpunkte mit Termin dem Planlauf 02 zugewiesen']}),
  k('L5.A3.AUS','A3','AUS','Ergebnis des Planlaufs 01 an die Fachplaner ausgeben (M04)',{owner:PL,review:'–',
    vorgang:['m30'],braucht:['KOL.2'],hoai:['c','d'],
    result:'Ergebnis des Planlaufs 01 bei allen Fachplanern, mit dem Auftrag für ihre abgestimmten Beiträge',
    basis:'H: HOAI Anlage 10 LPH 5 c) und d). I: Ausgaberoutine.',
    fertig:'Versand an alle Fachplaner dokumentiert; M04 im Terminplan erledigt.',
    checks:['Protokoll, Klärungsliste und Schnittstellenliste mit Status je Punkt',
      'Grundlage der abgestimmten Fachbeiträge benannt (Planstand, Index), mit Liefertermin M06',
      ['Versand an alle Fachplaner dokumentiert (Datum, Verteiler, Index); Liste «Ausgaben» nachgeführt','AUS'],
      ['Terminplan fortgeschrieben und beigefügt','F']]}),

  // ── A4 · Arbeitsstand 02 und Detailpakete
  k('L5.GRU.2','A4','E','Grundrisse 1:50 · Arbeitsstand 02',{
    vorgang:['t040'],braucht:['GRU.1','KOL.2'],hoai:['a','b','c'],
    result:'Grundrisse mit den Ergebnissen des Planlaufs 01 und den Angaben zum Ausbau, Arbeitsstand 02',
    basis:'H: HOAI Anlage 10 LPH 5 a) bis c) (Integration der Leistungen der Fachplanung). I: Prüfpunkte.',
    fertig:'Grundrisse Stand 02 vollständig; Änderungen gegenüber Arbeitsstand 01 markiert.',
    checks:['Ergebnisse des Planlaufs 01 eingearbeitet (Klärungsliste L5.KOL.2)',
      'Schächte, Vorwände, Schlitze und Durchbrüche nach dem abgestimmten Stand',
      'Ausbau angegeben: Bodenbeläge, Wandbekleidungen, abgehängte Decken, mit Verweis auf die Ausbaupläne',
      'Einbauten und Ausstattung lagerichtig: Küche, Schränke, Sanitärgegenstände',
      'Barrierefreiheit, wo gefordert oder vereinbart: Bewegungsflächen, Türbreiten, Schwellen',
      ['Änderungen gegenüber Arbeitsstand 01 markiert; Index und Planliste aktuell','PLAN']]}),
  k('L5.SCH.2','A4','E','Schnitte 1:50 · Arbeitsstand 02',{
    vorgang:['t040'],braucht:['SCH.1','LDT.1','KOL.2'],hoai:['a','b','c'],
    result:'Schnitte mit Tragwerk, Aufbauten und Trassen der Technik, Arbeitsstand 02',
    basis:'H: HOAI Anlage 10 LPH 5 a) bis c). I: Prüfpunkte.',
    fertig:'Schnitte Stand 02 vollständig; Änderungen markiert.',
    checks:['Tragwerk nach den Positions- und Schalplänen der Tragwerksplanung',
      'Aufbauten nach den Leitdetails (L5.LDT.1) und den Ergebnissen des Planlaufs 01',
      'Trassen der Technischen Ausrüstung und abgehängte Decken mit Höhen',
      'Treppen mit Steigungen, Podesten, Geländer- und Durchgangshöhen',
      ['Änderungen gegenüber Arbeitsstand 01 markiert; Index und Planliste aktuell','PLAN']]}),
  k('L5.ANS.2','A4','E','Ansichten 1:50 · Arbeitsstand 02',{
    vorgang:['t040'],braucht:['ANS.1','FEN.1','KOL.2'],hoai:['a','b'],
    result:'Ansichten mit Fassadenteilung, Durchdringungen und Sonnenschutz, Arbeitsstand 02',
    basis:'H: HOAI Anlage 10 LPH 5 a) und b). I: Prüfpunkte.',
    fertig:'Ansichten Stand 02 vollständig; Änderungen markiert.',
    checks:['Fassadenteilung nach der Fenster- und Außentürliste (L5.FEN.1)',
      'Durchdringungen der Technischen Ausrüstung in Fassade und Dach: Lüftung, Abgas, Entwässerung',
      'Sonnenschutz, Absturzsicherungen und Geländer in der Ansicht',
      ['Änderungen gegenüber Arbeitsstand 01 markiert; Index und Planliste aktuell','PLAN']]}),
  k('L5.FEN.1','A4','E','Fenster- und Außentürliste',{
    vorgang:['t041'],braucht:['GRU.1','ANS.1','LDT.1'],hoai:['a'],
    result:'Liste aller Fenster und Außentüren mit Maßen und Anforderungen je Element',
    basis:'H: HOAI Anlage 10 LPH 5 a) (textliche Einzelangaben). E: DIN 18008 (Glas), DIN EN 1627 (Einbruchhemmung), RAL-Leitfaden zur Montage von Fenstern und Haustüren. I: Prüfpunkte.',
    fertig:'Jede Position der Pläne steht in der Liste, mit allen Anforderungen.',
    checks:['Jede Position mit Nummer aus den Grundrissen, Rohbaumaß, Öffnungsart, Material und Profil',
      'Anforderungen je Element: Wärmeschutz, Schallschutz, Einbruchhemmung, Absturzsicherung, Barrierefreiheit',
      'Verglasung: Sicherheitsglas, wo Anprall oder Absturz droht; Sonnenschutzglas nach dem Nachweis zum sommerlichen Wärmeschutz',
      'Sonnenschutz ausführungsreif (aus L3.FAS.1): Art, Kasten, Führung und Antrieb, mit der Elektroplanung abgestimmt',
      'Einbau nach Leitdetail: Lage in der Wand, Anschlussfugen, innen dichter als außen',
      'Offene Bemusterung (Farben, Beschläge) mit Termin in der Entscheidungsliste']}),
  k('L5.HUE.1','A4','E','Detailpaket Hülle, Fugen und Abdichtungen',{
    vorgang:['t041'],braucht:['LDT.1','KAP.1','KOL.1'],hoai:['a','b'],
    result:'Ausführungsreife Details der Gebäudehülle im Maßstab 1:10 bis 1:1',
    basis:'H: HOAI Anlage 10 LPH 5 b). E: DIN 18531 und Flachdachrichtlinie (Dächer), DIN 18533 (erdberührte Bauteile), WU-Richtlinie des DAfStb, DIN 4108 Beiblatt 2 (Wärmebrücken). I: Prüfpunkte.',
    fertig:'Jeder Punkt der Hülle aus der Detailliste ist gezeichnet oder einer Fachplanung oder Firma zugeordnet.',
    checks:['Alle Punkte der Hülle aus der Detailliste gezeichnet, im Maßstab 1:10 bis 1:1 nach Bedarf',
      'Erdberührte Bauteile: Abdichtung oder WU-Konzept, Sockel, Lichtschächte und Perimeterdämmung',
      'Dach: Abdichtung, Gefälle, Entwässerung mit Notüberlauf, Aufkantungen und Anschlusshöhen',
      'Fenster und Türen in der Hülle: Dämmung, innere Luftdichtheit, äußere Schlagregendichtheit, Schwellen',
      'Fugen: Bewegungs-, Gebäudetrenn- und Anschlussfugen mit Breite und Material',
      'Wärmebrücken der Details mit der Bauphysik abgestimmt',
      'Spenglerarbeiten, Absturzsicherungen und Befestigungen in der Hülle festgelegt',
      [PLAN,'PLAN']]}),
  k('L5.INA.1','A4','E','Detailpaket Innenausbau und technische Schnittstellen',{
    vorgang:['t042'],braucht:['GRU.1','KAP.1','KOL.1'],hoai:['a','b','c'],
    result:'Ausbaupläne und Details des Innenausbaus mit den Schnittstellen zur Technischen Ausrüstung',
    basis:'H: HOAI Anlage 10 LPH 5 a) bis c). E: DIN 18534 (Abdichtung von Innenräumen), DIN 18560 (Estriche), DIN 18065 (Gebäudetreppen). I: Prüfpunkte.',
    fertig:'Der Ausbau ist so dargestellt, dass jedes Gewerk ein Leistungsverzeichnis daraus bekommt.',
    checks:['Deckenspiegel mit Leuchten, Revisionsöffnungen, Auslässen und Rauchwarnmeldern (Leuchtenplanung aus L3.LIC.1)',
      'Verlegepläne für Böden und Fliesen aus dem Belagsplan (L3.BOD.1): Verlegerichtung, Fugen, Übergänge, Schwellen',
      'Wandabwicklungen der Bäder (aus L3.BAD.1) mit Fliesenraster, Armaturen, Nischen und Einbauten',
      'Bodenaufbauten mit Estrichart und -dicke, Fußbodenheizung, Trittschalldämmung und Höhen an den Türen',
      'Abdichtung der Nassräume nach Wassereinwirkungsklasse (DIN 18534); bodengleiche Duschen mit Gefälle',
      'Treppen und Geländer ausführungsreif (aus L3.TRE.1): Steigung, Auftritt, Belag, Handlauf, Befestigung',
      'Einbauten (Schreiner, Küche) mit den Anschlüssen der Technischen Ausrüstung',
      [PLAN,'PLAN']]}),
  k('L5.TUE.1','A4','E','Innentürliste',{
    vorgang:['t042'],braucht:['GRU.1','KAP.1'],hoai:['a'],
    result:'Liste aller Innentüren mit Maßen und Anforderungen je Tür',
    basis:'H: HOAI Anlage 10 LPH 5 a). E: Lüftungskonzept nach DIN 1946-6; Brand- und Rauchschutz nach dem Brandschutznachweis. I: Prüfpunkte.',
    fertig:'Jede Tür der Grundrisse steht in der Liste.',
    checks:['Jede Tür mit Nummer aus den Grundrissen, lichtem Durchgang, Rohbaumaß und Öffnungsrichtung',
      'Anforderungen je Tür: Brand- und Rauchschutz, Schallschutz, Barrierefreiheit, Einbruchhemmung',
      'Zarge, Türblatt, Oberfläche, Beschläge und Schließung festgelegt',
      'Bodenanschluss: Schwelle oder Unterschnitt nach dem Lüftungskonzept',
      'Elektrische Ausstattung mit der Elektroplanung abgestimmt: Öffner, Kontakte, Zutritt']}),
  k('L5.LDT.2','A4','E','Leitdetails mit der Fachplanung abgleichen',{bet:'Fachplaner',
    vorgang:['t043'],braucht:['LDT.1','HUE.1','INA.1','KOL.2'],hoai:['b','c'],
    result:'Leitdetails, mit Tragwerk, Technischer Ausrüstung und Bauphysik abgeglichen',
    basis:'H: HOAI Anlage 10 LPH 5 b) und c). I: Prüfpunkte.',
    fertig:'Jedes Leitdetail ist mit den betroffenen Fachplanern abgeglichen.',
    checks:['Mit der Tragwerksplanung abgeglichen: Auflager, Bewehrungsführung, Konsolen, thermische Trennung',
      'Mit der Technischen Ausrüstung abgeglichen: Durchführungen, Lüftung, Leerrohre, Einbauleuchten',
      'Von der Bauphysik bestätigt: Wärmebrücken, Luftdichtheit, Schall- und Feuchteschutz',
      'Brandschutz an Durchdringungen und Fugen festgelegt',
      ['Widersprüche zwischen Details und Fachplänen in der Klärungsliste und gelöst','KOO']]}),
  k('L5.A4.PRF','A4','PRF','Arbeitsstand 02 intern prüfen',{owner:PL,review:BL,
    vorgang:['t044'],braucht:['GRU.2','SCH.2','ANS.2','FEN.1','HUE.1','INA.1','TUE.1','LDT.2'],hoai:['a','b'],
    result:'Geprüfter Arbeitsstand 02 mit erledigten Korrekturen',
    basis:'H: HOAI Anlage 10 LPH 5 a). I: Vier-Augen-Prinzip des Büros.',
    fertig:'Korrekturen eingearbeitet und von der prüfenden Person bestätigt.',
    checks:['Vollständig gegen Planliste und Detailliste',
      'Pläne, Details und Listen widerspruchsfrei: Positionsnummern, Maße, Aufbauten',
      'Ergebnisse des Planlaufs 01 nachweislich eingearbeitet',
      'Übereinstimmung mit der Genehmigung; Änderungen, die eine Genehmigung brauchen, geklärt',
      'Ausführbarkeit und Bauablauf plausibel: Toleranzen, Montagefolge, Zugänglichkeit',
      ['Prüfung dokumentiert (Datum, prüfende Person, Ergebnis); Korrekturen eingearbeitet und bestätigt','PRF']]}),
  k('L5.A4.AUS','A4','AUS','Arbeitsstand 02 ausgeben (M05)',{owner:PL,review:BL,
    vorgang:['m40'],braucht:['A4.PRF'],hoai:['c','d'],
    result:'Arbeitsstand 02 bei allen Fachplanern als Grundlage ihrer abgestimmten Beiträge',
    basis:'H: HOAI Anlage 10 LPH 5 c) und d). I: Ausgaberoutine.',
    fertig:'Versand dokumentiert; M05 im Terminplan erledigt.',
    checks:['Paket vollständig: Pläne, Details, Fenster- und Türlisten, Detailliste, Schnittstellenliste',
      'Im Anschreiben: Grundlage der abgestimmten Fachbeiträge bis M06',
      ['Gestalterische Freigabe durch die Büroleitung dokumentiert','AUS'],
      ['Versand dokumentiert (Datum, Verteiler, Index); Liste «Ausgaben» nachgeführt','AUS'],
      ['Terminplan fortgeschrieben und beigefügt','F']]}),

  // ── A5 · Planlauf 02 und Prüfung durch den Auftraggeber
  k('L5.KOL.3','A5','E','Planlauf 02: abgestimmte Fachbeiträge prüfen und integrieren',{owner:PL,review:'–',bet:MA+', Fachplaner',
    vorgang:['t054'],wartet:['t050','t051','t052','t053'],braucht:['KOL.2','A3.AUS','A4.AUS'],hoai:['c'],
    result:'Integrierter Planstand mit den abgestimmten Fachbeiträgen; Klärungsliste Planlauf 02',
    basis:'H: HOAI Anlage 10 LPH 5 c). E: HOAI Anlage 14 LPH 5 b) (Schalpläne in Ergänzung der Ausführungspläne des Objektplaners). I: Prüfpunkte.',
    fertig:'Alle Pflichtbeiträge sind integriert; jeder Restpunkt hat einen Termin vor der Ausgabe.',
    checks:['Eingang jedes abgestimmten Fachbeitrags festgehalten und gegen den Lieferumfang geprüft',
      'Schal- und Bewehrungspläne gegen die Ausführungspläne der Architektur geprüft: Maße, Öffnungen, Höhen',
      'Ausführungspläne der Technischen Ausrüstung gegen Schächte, Decken und Wände geprüft',
      'Punkte aus dem Planlauf 01 erledigt; neue Kollisionen erfasst',
      ['Koordinationsbesprechung mit Protokoll; jeder offene Punkt mit Zuständigem und Termin vor der Ausgabe','KOO']]}),
  k('L5.SDP.2','A5','E','Schlitze und Durchbrüche abschließend abgleichen',{bet:'Fachplaner (HLS, ELT, TWP)',
    vorgang:['t055'],braucht:['SDP.1','KOL.3'],hoai:['c'],
    result:'Endstand der Schlitz-, Durchbruchs- und Öffnungsplanung, mit Architektur und Tragwerk abgeglichen',
    basis:'H: HOAI Anlage 10 LPH 5 c). I: Prüfpunkte.',
    fertig:'Keine offene Durchbruchsfrage mehr ohne Termin.',
    checks:['Schlitz- und Durchbruchspläne im Endstand mit den Ausführungs- und Schalplänen abgeglichen',
      'Nachträgliche Kernbohrungen nur mit Freigabe der Tragwerksplanung vorgesehen',
      'Abschottungen und Abdichtungen an jeder Durchdringung festgelegt',
      'Punkte der Schnittstellenliste zu Durchbrüchen geschlossen oder mit Termin in der Ausführung']}),
  k('L5.LDT.3','A5','E','Leitdetails abschließend abgleichen',{bet:'Fachplaner',
    vorgang:['t055'],braucht:['LDT.2','KOL.3'],hoai:['b','c'],
    result:'Leitdetails im Endstand, von den Fachplanern bestätigt',
    basis:'H: HOAI Anlage 10 LPH 5 b) und c). I: Prüfpunkte.',
    fertig:'Jedes Leitdetail ist bestätigt und einer künftigen Vergabeeinheit zugeordnet.',
    checks:['Bestätigung der Fachplaner zu jedem Leitdetail dokumentiert',
      'Jedes Detail den künftigen Vergabeeinheiten zugeordnet',
      'Details, die die Firmen in ihrer Werkplanung ausarbeiten, benannt, mit den Vorgaben der Architektur',
      [PLAN,'PLAN']]}),
  k('L5.A5.AUS','A5','AUS','Koordinierten Ausführungsstand dem Auftraggeber zur Prüfung geben',{owner:PL,review:BL,
    vorgang:['m55'],wartet:['m50'],braucht:['KOL.3','SDP.2','LDT.3','A4.AUS'],hoai:['a','d'],
    result:'Prüfpaket beim Auftraggeber, mit Prüffrist und den offenen Entscheidungen',
    basis:'H: HOAI Anlage 10 LPH 5 a) und d). I: Ausgaberoutine; die Ausgabe ist M06A (06.01), die Prüfung durch den Auftraggeber sieht der Muster-Terminplan in 06.02 vor.',
    fertig:'Paket beim Auftraggeber; Prüffrist vereinbart.',
    checks:['Prüfpaket: Pläne, Details, Listen und die offenen Entscheidungen mit Termin',
      'Änderungen seit der Entwurfsplanung erläutert: was, warum, Kostenwirkung',
      ['Prüffrist und Form der Rückmeldung vereinbart und im Anschreiben genannt','AUS'],
      ['Versand dokumentiert (Datum, Verteiler, Index); Liste «Ausgaben» nachgeführt','AUS'],
      ['Terminplan fortgeschrieben und beigefügt','F']]}),
  k('L5.A5.ABS','A5','ABS','Prüfhinweise des Auftraggebers erfassen und Entscheidungen protokollieren',{owner:PL,review:'–',bet:MA,
    vorgang:['t061'],wartet:['t060'],braucht:['A5.AUS'],hoai:['a'],
    result:'Erfasste Prüfhinweise und protokollierte Entscheidungen des Auftraggebers',
    basis:'H: HOAI Anlage 10 LPH 5 a). I: Abschlussroutine; Office: Entscheidungsliste und Mustermappe.',
    fertig:'Jeder Hinweis ist bewertet und zugewiesen; die Entscheidungen stehen in der Entscheidungsliste.',
    checks:[['Jeder Prüfhinweis einzeln erfasst, bewertet und einer Person zugewiesen','ABS'],
      'Je Hinweis entschieden: Korrektur, Planungsänderung mit Mehraufwand oder Entscheidungspunkt',
      'Entscheidungen des Auftraggebers mit Datum in der Entscheidungsliste',
      'Offene Qualitätsentscheidungen (etwa Fliesen, Armaturen, Beläge) in der Mustermappe vorbereitet, mit spätestem Termin für die Vergabe',
      'Kostenwirkung der Entscheidungen festgehalten',
      'Protokoll dem Auftraggeber zur Bestätigung in Textform zugesandt']}),

  // ── A6 · Ausgabe der Ausführungsplanung
  k('L5.GRU.3','A6','E','Grundrisse 1:50 · Endstand zur Ausführung',{
    vorgang:['t062'],braucht:['GRU.2','KOL.3','A5.ABS'],hoai:['a','b'],
    result:'Grundrisse im Endstand der Ausführungsplanung',
    basis:'H: HOAI Anlage 10 LPH 5 a) und b) (bis zur ausführungsreifen Lösung). I: Prüfpunkte.',
    fertig:'Grundrisse im Endstand; Übergabe an die Prüfung in L5.A6.PRF.',
    checks:['Prüfhinweise des Auftraggebers und Ergebnisse des Planlaufs 02 eingearbeitet',
      'Raumstempel und Bodenbeläge mit den Entscheidungen des Auftraggebers abgeglichen',
      'Planstatus «zur Ausführung» vorbereitet; gesetzt erst mit der Ausgabe M07',
      ['Änderungen gegenüber Arbeitsstand 02 markiert; Index und Planliste aktuell','PLAN']]}),
  k('L5.SCH.3','A6','E','Schnitte 1:50 · Endstand zur Ausführung',{
    vorgang:['t062'],braucht:['SCH.2','KOL.3','A5.ABS'],hoai:['a','b'],
    result:'Schnitte im Endstand der Ausführungsplanung',
    basis:'H: HOAI Anlage 10 LPH 5 a) und b). I: Prüfpunkte.',
    fertig:'Schnitte im Endstand; Übergabe an die Prüfung in L5.A6.PRF.',
    checks:['Prüfhinweise und Ergebnisse des Planlaufs 02 in den Schnitten nachgeführt',
      'Höhen und Aufbauten mit den Endständen der Fachplanung abgeglichen',
      ['Änderungen gegenüber Arbeitsstand 02 markiert; Index und Planliste aktuell','PLAN']]}),
  k('L5.ANS.3','A6','E','Ansichten 1:50 · Endstand zur Ausführung',{
    vorgang:['t062'],braucht:['ANS.2','KOL.3','A5.ABS'],hoai:['a','b'],
    result:'Ansichten im Endstand der Ausführungsplanung',
    basis:'H: HOAI Anlage 10 LPH 5 a) und b). I: Prüfpunkte.',
    fertig:'Ansichten im Endstand; Übergabe an die Prüfung in L5.A6.PRF.',
    checks:['Materialien und Farben nach den Entscheidungen des Auftraggebers',
      'Fassadenteilung mit den Endständen von Fenstern, Sonnenschutz und Spenglerarbeiten abgeglichen',
      ['Änderungen gegenüber Arbeitsstand 02 markiert; Index und Planliste aktuell','PLAN']]}),
  k('L5.TXT.1','A6','E','Textliche Ausführungsangaben zusammenstellen',{
    vorgang:['t062'],braucht:['FEN.1','TUE.1','HUE.1','INA.1','LDT.3','A5.ABS'],hoai:['a'],
    result:'Bauteil- und Materialbeschreibung je Gewerk als Grundlage der Leistungsbeschreibungen',
    basis:'H: HOAI Anlage 10 LPH 5 a) (zeichnerisch und textlich); Grundlage für LPH 6 b). V: Raumbuch nur als Besondere Leistung. I: Prüfpunkte.',
    fertig:'Jedes Gewerk hat seine textlichen Angaben; die Leistungsverzeichnisse können beginnen.',
    checks:['Je Gewerk Qualitäten, Materialien, Oberflächen und Toleranzen beschrieben',
      'Entschiedene Produkte mit Code aus Entscheidungsliste und Produktbibliothek; Offenes als Leitfabrikat mit Kriterien',
      'Anforderungen je Bauteil aus Genehmigung, Energienachweis, Schall- und Brandschutz übernommen',
      'Angaben den künftigen Vergabeeinheiten zugeordnet',
      'Bei öffentlichem Auftraggeber produktneutral beschrieben',
      'Raumbuch fortgeschrieben, nur wenn als Besondere Leistung beauftragt']}),
  k('L5.A6.PRF','A6','PRF','Vollständigkeit und Schnittstellen intern prüfen',{owner:PL,review:BL,
    vorgang:['t063'],braucht:['GRU.3','SCH.3','ANS.3','TXT.1','SDP.2','LDT.3'],hoai:['a','c'],
    result:'Geprüfte, vollständige und widerspruchsfreie Ausführungsplanung',
    basis:'H: HOAI Anlage 10 LPH 5 a) (bis zur ausführungsreifen Lösung) und c). I: Vier-Augen-Prinzip des Büros.',
    fertig:'Prüfung dokumentiert; Korrekturen eingearbeitet und bestätigt.',
    checks:['Vollständig gegen Planliste, Detailliste und Elementlisten',
      'Pläne, Fachpläne und Texte widerspruchsfrei',
      'Ausführungsreif: jede Leistung so dargestellt, dass ein Leistungsverzeichnis aufgestellt werden kann',
      'Übereinstimmung mit Genehmigung und Auflagen bestätigt',
      'Offene Punkte mit Zuständigkeit für die LPH 6 bis 8 gesammelt',
      ['Prüfung dokumentiert (Datum, prüfende Person, Ergebnis); Korrekturen eingearbeitet und bestätigt','PRF']]}),
  k('L5.PLI.2','A6','E','Planliste, Planindizes und Ausgabestatus final prüfen',{
    vorgang:['t064'],braucht:['PLI.1','A6.PRF'],hoai:['a'],
    result:'Planliste im Endstand mit Index, Datum und Status jedes Plans',
    basis:'H: HOAI Anlage 10 LPH 5 a). I: Bürostandard für Planliste und Index.',
    fertig:'Die Planliste zeigt für jeden Plan den gültigen Stand.',
    checks:['Jeder Plan mit aktuellem Index, Datum und Status',
      'Status «zur Ausführung» nur für geprüfte Pläne',
      'Verteiler und Format je Empfänger für die Ausgabe festgelegt',
      'Ältere Stände als ungültig gekennzeichnet und archiviert']}),
  k('L5.A6.AUS','A6','AUS','Koordinierte Ausführungsplanung ausgeben (M07)',{owner:PL,review:BL,
    vorgang:['m60'],braucht:['PLI.2','A6.PRF'],hoai:['a','c','d'],
    result:'Ausführungsplanung bei Auftraggeber und Fachplanern; Planstand für die Vergabe festgehalten',
    basis:'H: HOAI Anlage 10 LPH 5 a), c) und d). I: Ausgaberoutine.',
    fertig:'Ausgabe dokumentiert; M07 im Terminplan erledigt.',
    checks:['Ausgabe an Auftraggeber und Fachplaner mit der Planliste',
      'Planstand für die Leistungsverzeichnisse festgehalten (Index je Plan); für den Auftraggeber als Planstand in Pages',
      ['Gestalterische und fachliche Freigabe durch die Büroleitung dokumentiert','AUS'],
      ['Versand dokumentiert (Datum, Verteiler, Index); Liste «Ausgaben» nachgeführt','AUS'],
      ['Terminplan fortgeschrieben, mit Ausblick auf Vergabe und Ausführung','F']]}),
  k('L5.PAB.1','A6','E','Phasenabschluss LPH 5: Übergang in die Vergabe',{owner:PL,review:'–',scope:'Regelfall (bürointern)',
    anker:['m60','end'],braucht:['A6.AUS'],
    result:'Offene Punkte übergeben, Phasenwechsel im Office, Rückmeldung zur Bibliothek',
    basis:'I: Bürostandard; Office: Phasenwechsel und Projektwissen.',
    fertig:'LPH 5 im Office abgeschlossen; Vorschläge zur Bibliothek liegen vor.',
    checks:['Offene Punkte mit Zuständigkeit an Vergabe, Objektüberwachung und Fachplaner übergeben',
      'Phasenwechsel im Office durchgeführt: Freigabe, offene Punkte, Kosten, Honorar, nächste Phase',
      'Projektwissen aktualisiert: Beschlüsse und Entscheidungen der LPH 5',
      'Angepasste oder gestrichene Prüfpunkte als Vorschlag an die Bibliothekspflege']}),

  // ── A7 · Fortschreibung während Vergabe und Ausführung (bedingt)
  k('L5.FOR.1','A7','E','Ausführungsplanung an die Ergebnisse der Vergabe anpassen',{bet:'Fachplaner',
    scope:'Bedingt: bei Fortschreibung während Vergabe und Ausführung',bed:'P-FOR = ja',
    vorgang:['t070'],braucht:['A6.AUS'],hoai:['e'],
    result:'Ausführungsplanung auf die beauftragten Fabrikate und Systeme fortgeschrieben',
    basis:'H: HOAI Anlage 10 LPH 5 e) (Fortschreiben der Ausführungsplanung auf Grund der gewerkeorientierten Bearbeitung während der Objektausführung). I: Prüfpunkte.',
    fertig:'Die Pläne stehen auf dem Stand der Aufträge; Änderungen tragen einen Index.',
    checks:['Ergebnisse der Vergabe erfasst: Auftrag, angebotene Fabrikate, zugelassene Nebenangebote',
      'Pläne und Details auf die beauftragten Fabrikate und Systeme angepasst',
      'Änderungen mit Index und Begründung; Kostenwirkung festgehalten',
      'Fachplaner über die Änderungen informiert']}),
  k('L5.A7.AUS','A7','AUS','Fortgeschriebenen Ausführungsstand an die Firmen übergeben (M08)',{owner:PL,review:'–',
    scope:'Bedingt: bei Fortschreibung während Vergabe und Ausführung',bed:'P-FOR = ja',
    vorgang:['m71'],braucht:['FOR.1'],hoai:['c','e'],
    result:'Jede Firma hat die für sie gültigen Pläne',
    basis:'H: HOAI Anlage 10 LPH 5 c) und e). I: Ausgaberoutine.',
    fertig:'Übergabe an jede Firma dokumentiert.',
    checks:['Jede Firma erhält nur die für ihr Gewerk gültigen Pläne mit Index',
      ['Übergabe dokumentiert (Datum, Empfänger, Index); Liste «Ausgaben» nachgeführt','AUS'],
      'Ungültige Stände bei den Firmen zurückgezogen']}),
  k('L5.MWP.1','A7','E','Montagepläne der Firmen prüfen',{owner:MA,review:PL,
    scope:'Bedingt: sobald Firmen Montagepläne vorlegen',
    vorgang:['t072'],braucht:['A6.AUS'],hoai:['f'],
    result:'Prüfvermerk zu jedem vorgelegten Montageplan',
    basis:'H: HOAI Anlage 10 LPH 5 f) (Überprüfen erforderlicher Montagepläne der vom Objektplaner geplanten Baukonstruktionen und baukonstruktiven Einbauten). Pläne Dritter für Anlagen, die nicht in den anrechenbaren Kosten erfasst sind, zu prüfen und anzuerkennen, ist eine Besondere Leistung. I: Prüfpunkte.',
    fertig:'Jeder vorgelegte Plan hat einen Prüfvermerk mit Datum.',
    checks:['Nur Montagepläne der vom Büro geplanten Baukonstruktionen und baukonstruktiven Einbauten; die der Technischen Ausrüstung prüft deren Fachplanung',
      'Geprüft auf Übereinstimmung mit der Ausführungsplanung: Maße, Anschlüsse, Materialien, Oberflächen',
      'Prüfvermerk je Plan mit Datum: freigegeben, freigegeben mit Anmerkungen oder nicht freigegeben',
      'Im Anschreiben festgehalten: die Prüfung ersetzt nicht die Verantwortung der Firma für ihre Planung',
      'Prüffrist nach Vertrag und Terminplan eingehalten']}),
  k('L5.FOR.2','A7','E','Rückläufe aus der Ausführung einarbeiten',{bet:'Fachplaner',
    scope:'Bedingt: bei Fortschreibung während Vergabe und Ausführung',bed:'P-FOR = ja',
    vorgang:['t073'],braucht:['FOR.1','MWP.1'],hoai:['e'],
    result:'Ausführungsplanung mit den Rückläufen aus der Baustelle fortgeschrieben',
    basis:'H: HOAI Anlage 10 LPH 5 e). I: Prüfpunkte.',
    fertig:'Jeder Rücklauf ist eingearbeitet oder beantwortet.',
    checks:['Rückfragen und Änderungen aus der Ausführung gesammelt: Objektüberwachung, Firmen',
      'Pläne fortgeschrieben, mit Index an die Betroffenen verteilt',
      'Fachplaner bei Änderungen ihres Bereichs einbezogen',
      'Änderungen mit Kosten- oder Terminwirkung dem Auftraggeber mitgeteilt']}),
  k('L5.A7.ABS','A7','ABS','Folgeplanlauf dokumentieren (M09)',{owner:PL,review:'–',
    scope:'Bedingt: bei Fortschreibung während Vergabe und Ausführung',bed:'P-FOR = ja',
    vorgang:['m70'],braucht:['A7.AUS','FOR.2'],hoai:['d'],
    result:'Dokumentierter Folgeplanlauf; offene Punkte bei der Objektüberwachung',
    basis:'H: HOAI Anlage 10 LPH 5 d). I: Abschlussroutine.',
    fertig:'Planlauf dokumentiert; M09 im Terminplan erledigt.',
    checks:['Alle Ausgaben an die Firmen in der Planliste',
      ['Rückmeldungen der Firmen erfasst und zugewiesen; Entscheidungsliste aktualisiert','ABS'],
      'Offene Punkte an die Objektüberwachung (LPH 8) übergeben',
      ['Terminplan fortgeschrieben','F']]})
];

const GRUNDLEISTUNGEN=['a','b','c','d','e','f'];
const KARTEN_CODE=/^L5\.([A-Z]{3}\.[1-3]|A[1-7]\.(PRF|AUS|ABS))$/;
// Codes in Texten: L5 (diese Bibliothek) und L3 (Bibliothek der Entwurfsplanung).
const VERWEIS=/\bL[35]\.(?:[A-Z]{3}|A[1-7])(?:\.(?:[1-3]|PRF|AUS|ABS))?(?:-\d{2})?(?![A-Za-z0-9])/g;

// Vorgänge des Muster-Terminplans: PSP aus Gruppe und Reihenfolge, Meilensteinnummer aus dem Namen.
export function vorgaenge(vorlage){
  const st=vorlage.state,wbs=new Map(st.groups.map(g=>[g.id,g.wbs])),n={},V=new Map();
  for(const t of st.tasks){n[t.group]=(n[t.group]||0)+1;
    V.set(t.id,{id:t.id,psp:wbs.get(t.group)+'.'+String(n[t.group]).padStart(2,'0'),name:t.name,typ:t.type,owner:t.owner,
      start:t.start,end:t.end,optional:!!t.optional,ms:(/^(M\d+A?) · /.exec(t.name)||[])[1]||null})}
  return {V,ORDER:st.tasks.map(t=>t.id)};
}
const buero=owner=>/\b(ARC|Projektleitung)\b/.test(owner);
const datumDe=iso=>iso.slice(8,10)+'.'+iso.slice(5,7)+'.';

// Abgeleitete Felder: Bezug zum Terminplan, PSP, Beginn und Ende im Muster.
function ableiten(karten,V,ORDER){
  return karten.map(t=>{
    const bezug=[...new Set([...t.vorgang,...t.wartet,...(t.anker?[t.anker[0]]:[])])].sort((a,b)=>ORDER.indexOf(a)-ORDER.indexOf(b));
    const fehlt=bezug.filter(x=>!V.has(x));
    let beginn=null,ende=null;
    if(!fehlt.length){
      if(t.anker){const v=V.get(t.anker[0]);ende=t.anker[1]==='start'?v.start:v.end;beginn=t.vorgang.length?t.vorgang.map(x=>V.get(x).start).sort()[0]:null}
      else if(t.vorgang.length){ende=t.vorgang.map(x=>V.get(x).end).sort().at(-1);beginn=t.vorgang.map(x=>V.get(x).start).sort()[0]}
    }
    return {...t,bezug,fehlt,beginn,ende,psp:bezug.filter(x=>V.has(x)).map(x=>V.get(x).psp)};
  });
}

// Prüfungen der Bibliothek; bibliothek() wirft, wenn eine scheitert.
export function pruefen(karten,{V,ORDER},{lph3Codes=null}={}){
  const P=[],ok=(check,fehler,detail,hinweis=false)=>P.push({check,result:fehler.length?(hinweis?'Hinweis':'FEHLER'):'OK',detail:fehler.length?fehler.join('; '):detail});
  const T=ableiten(karten,V,ORDER),TB=new Map(T.map(t=>[t.id,t]));
  const formfalsch=T.filter(t=>!KARTEN_CODE.test(t.id)).map(t=>t.id),doppelt=T.map(t=>t.id).filter((c,i,a)=>a.indexOf(c)!==i);
  ok('Codes eindeutig und formgerecht (L5.<Objekt>.<Zustand>)',[...formfalsch,...doppelt],T.length+' Codes');
  ok('Jede Karte nennt nur Vorgänge des Muster-Terminplans',T.flatMap(t=>t.fehlt.map(x=>t.id+' → '+x)),'alle bekannt');
  const ergdef=new Set(ERGEBNISSE.flatMap(([c,,st])=>Object.keys(st).map(s=>c+'.'+s)));
  const abgst=new Set(T.filter(t=>t.schritt!=='E').map(t=>t.id.slice(3)));
  const prod=new Map(),dup=[];
  for(const t of T)for(const e of t.erzeugt){if(prod.has(e))dup.push(e+' in '+prod.get(e)+' und '+t.id);prod.set(e,t.id)}
  ok('Jeder erzeugte Ergebnisstand ist im Ergebnisregister definiert',[...prod.keys()].filter(e=>!ergdef.has(e)&&!abgst.has(e)),
    [...prod.keys()].filter(e=>ergdef.has(e)).length+' Ergebnisstände, '+abgst.size+' Abgabe-Zustände');
  ok('Jeder Ergebnisstand wird von genau einer Aufgabe erzeugt',[...dup,...[...ergdef].filter(e=>!prod.has(e)).map(e=>e+' ohne Aufgabe')],'kein Stand doppelt, keiner ohne Aufgabe');
  ok('Jede Voraussetzung verweist auf einen erzeugten Ergebnisstand',T.flatMap(t=>t.braucht.filter(b=>!prod.has(b)).map(b=>t.id+' → '+b)),
    T.reduce((n,t)=>n+t.braucht.length,0)+' Verweise aufgelöst');
  const farbe=new Map(),zyklen=[];
  const tiefe=(u,pfad)=>{farbe.set(u,1);for(const b of TB.get(u).braucht){const w=prod.get(b);if(!w||w===u)continue;
    if(farbe.get(w)===1)zyklen.push([...pfad,u,w].join(' → '));else if(!farbe.has(w))tiefe(w,[...pfad,u])}farbe.set(u,2)};
  for(const t of T)if(!farbe.has(t.id))tiefe(t.id,[]);
  ok('Abhängigkeiten ohne Zirkelbezug',zyklen,'Graph ist zyklenfrei');
  const spaet=T.flatMap(t=>t.braucht.filter(b=>prod.has(b)&&TB.get(prod.get(b)).ende&&t.ende&&TB.get(prod.get(b)).ende>t.ende)
    .map(b=>t.id+' ('+datumDe(t.ende)+') braucht '+b+' ('+datumDe(TB.get(prod.get(b)).ende)+')'));
  ok('Zeitliche Konsistenz: kein Ergebnis wird früher gebraucht, als es laut Muster-Terminplan fertig ist',spaet,'alle Voraussetzungen liegen terminlich vor dem Verbraucher');
  const warten=T.flatMap(t=>t.wartet.filter(w=>V.has(w)&&t.ende&&V.get(w).end>t.ende).map(w=>t.id+' wartet auf '+w));
  ok('Wartezeiten enden vor der Fälligkeit der wartenden Aufgabe',warten,'alle externen Vorgänge enden rechtzeitig');
  const genutzt=new Set(T.flatMap(t=>t.bezug));
  ok('Alle '+ORDER.length+' Vorgänge des Muster-Terminplans sind einer Aufgabe zugeordnet (ausgeführt, Wartezeit oder Anker)',
    ORDER.filter(x=>!genutzt.has(x)).map(x=>x+' '+V.get(x).psp),ORDER.length+' Vorgänge zugeordnet');
  ok('Vorgänge Dritter sind nie als Büroarbeit verknüpft (nur Wartezeit oder Anker)',
    T.flatMap(t=>t.vorgang.filter(x=>V.has(x)&&!buero(V.get(x).owner)).map(x=>t.id+' führt '+x+' ('+V.get(x).owner+') aus')),
    'Fachplaner, Auftraggeber und Projektteam nur als Wartezeit oder Anker');
  const anat=[];
  for(const a of ABGABEN){
    const ts=T.filter(t=>t.abg===a.id),aus=ts.filter(t=>t.schritt==='AUS'),abs=ts.filter(t=>t.schritt==='ABS'),prf=ts.filter(t=>t.schritt==='PRF');
    if(aus.length!==1)anat.push(a.id+': '+aus.length+' Ausgabe-Karten');
    else if(!aus[0].bezug.includes(a.ausgabe))anat.push(a.id+': Ausgabe-Vorgang nicht in '+aus[0].id);
    if(abs.length>1||(abs.length===1)!==!!a.abschluss)anat.push(a.id+': Abschluss-Karte passt nicht zum Abschluss-Vorgang');
    else if(abs.length&&!abs[0].bezug.includes(a.abschluss))anat.push(a.id+': Abschluss-Vorgang nicht in '+abs[0].id);
    if((prf.length===1)!==!!a.pruefung||prf.length>1)anat.push(a.id+': Prüf-Karte passt nicht zur internen Prüfung');
    else if(prf.length&&!prf[0].vorgang.includes(a.pruefung))anat.push(a.id+': Prüf-Vorgang nicht in '+prf[0].id);
    for(const e of [...a.liefer,...a.abschlussErg])if(TB.get(prod.get(e))?.abg!==a.id)anat.push(a.id+': '+e+' wird nicht im eigenen Bucket erzeugt');
  }
  ok('Jede Abgabe hat genau eine Ausgabe-Karte; Prüf- und Abschluss-Karten genau dort, wo der Terminplan sie vorsieht; der Lieferumfang entsteht im eigenen Bucket',
    anat,ABGABEN.length+' Abgaben');
  const hoai=new Map(GRUNDLEISTUNGEN.map(g=>[g,0]));for(const t of T)for(const h of t.hoai)hoai.set(h,(hoai.get(h)||0)+1);
  ok('HOAI Anlage 10 LPH 5: jede Grundleistung a) bis f) ist mindestens einer Aufgabe zugeordnet, andere kommen nicht vor',
    [...GRUNDLEISTUNGEN.filter(g=>!hoai.get(g)).map(g=>g+') fehlt'),...[...hoai.keys()].filter(g=>!GRUNDLEISTUNGEN.includes(g)).map(g=>g+') gibt es nicht')],
    GRUNDLEISTUNGEN.map(g=>g+') '+hoai.get(g)).join(', '));
  const n=T.map(t=>t.checks.length);
  ok('Checklisten: Länge nach Bedarf, höchstens 10 Punkte',T.filter(t=>t.checks.length>10||t.checks.length<3).map(t=>t.id+' ('+t.checks.length+')'),
    n.reduce((a,b)=>a+b,0)+' Prüfpunkte, je Karte '+Math.min(...n)+' bis '+Math.max(...n));
  const texte=T.flatMap(t=>t.checks.filter(([,b])=>!b).map(([c])=>c));
  ok('Kein Prüfpunkt doppelt (Bausteine ausgenommen)',texte.filter((c,i,a)=>a.indexOf(c)!==i),'');
  ok('Bausteine bekannt',T.flatMap(t=>t.checks.filter(([,b])=>b&&!BAUSTEINE[b]).map(([,b])=>t.id+': '+b)),Object.keys(BAUSTEINE).join(', '));
  const codes=new Set(T.map(t=>t.id)),fremd=[];
  for(const t of T)for(const c of JSON.stringify([t.title,t.result,t.basis,t.fertig,t.checks]).match(VERWEIS)||[]){
    const ohne=c.replace(/-\d{2}$/,'');
    if(c.startsWith('L5.')&&!codes.has(ohne)&&!ABGABEN.some(a=>'L5.'+a.id===ohne))fremd.push(t.id+' → '+c);
    if(c.startsWith('L3.')&&lph3Codes&&!lph3Codes.has(ohne))fremd.push(t.id+' → '+c);
  }
  ok('Verweise auf Karten (L5 und L3) führen auf Karten, die es gibt',fremd,'alle Verweise gefunden');
  ok('Aufgaben ohne eigenen Vorgang im Muster-Terminplan (Lücke – Vorschlag: Vorgang ergänzen)',T.filter(t=>t.luecke).map(t=>t.id),'keine',true);
  const liefer=new Set(ABGABEN.flatMap(a=>[...a.liefer,...a.abschlussErg])),gebraucht=new Set(T.flatMap(t=>t.braucht));
  ok('Ergebnisstände, die weder Lieferumfang noch Voraussetzung sind (reine Arbeitsstände oder Abschlüsse)',
    [...prod.keys()].filter(e=>ergdef.has(e)&&!liefer.has(e)&&!gebraucht.has(e)).sort(),'keine',true);
  return {P,T,prod};
}

// Die Bibliothek im Format des Muster-Planners (wie app/data/muster-planner-lph3-v0.3.json).
export function bibliothek({vorlage,lph3=null}){
  const VO=vorgaenge(vorlage);
  // Codes der LPH 3: Abgaben, Karten und Ergebnisstände (etwa L3.QUA.2, erzeugt von einer Abschluss-Karte).
  const lph3Codes=lph3?new Set([...lph3.buckets.map(b=>'L3.'+b.id),...lph3.buckets.flatMap(b=>b.tasks.map(t=>t.id)),
    ...lph3.results.flatMap(r=>['L3.'+r.code,...Object.keys(r.states||{}).map(s=>'L3.'+r.code+'.'+s)])]):null;
  const {P,T,prod}=pruefen(KARTEN,VO,{lph3Codes});
  const {V}=VO,label=x=>{const v=V.get(x);return v.ms?v.psp+' ('+v.ms+')':v.psp};
  const ref=(x,role)=>{const v=V.get(x),d={taskId:x,psp:v.psp,role,name:v.name,type:v.typ};
    if(v.typ==='milestone')d.date=v.end;else{d.dateStart=v.start;d.dateEnd=v.end}return d};
  const nr=(t,i)=>t.id+'-'+String(i+1).padStart(2,'0');
  const buckets=ABGABEN.map(a=>{
    const rollen=[[a.ausgabe,'Ausgabe'],...(a.pruefung?[[a.pruefung,'Interne Prüfung']]:[]),
      ...a.weitere.map(x=>[x,V.get(x).typ==='milestone'?'Weiterer Meilenstein':'Weiterer Vorgang']),...(a.abschluss?[[a.abschluss,'Abschluss']]:[])];
    const gate='PSP '+[...rollen].sort((x,y)=>VO.ORDER.indexOf(x[0])-VO.ORDER.indexOf(y[0])).map(([x])=>label(x)).join(' / ');
    const tasks=T.filter(t=>t.abg===a.id).map(t=>({id:t.id,title:t.title,result:t.result,checks:t.checks.map(([c])=>c),
      checkCodes:t.checks.map((_,i)=>nr(t,i)),checkBlocks:t.checks.map(([,b])=>b),psp:t.psp,scope:t.scope,owner:t.owner,review:t.review,
      participants:t.bet,basis:t.basis,effortHours:null,sourceType:SRC[t.schritt],step:STEP[t.schritt],labels:t.schritt==='AUS'?['Abgabe']:[],
      produces:t.erzeugt,requires:t.braucht,hoai:t.hoai,condition:t.bed,doneWhen:t.fertig,
      schedule:{executes:t.vorgang,waitsFor:t.wartet,anchor:t.anker?{taskId:t.anker[0],edge:t.anker[1]}:null,
        templateStart:t.beginn,templateEnd:t.ende,noOwnActivity:t.luecke}}));
    return {id:a.id,code:'L5.'+a.id,title:a.title,gate,kind:'Abgabe',recipient:a.empfaenger,summary:a.summary,plannerDescription:a.summary,
      scheduleReferences:rollen.map(([x,r])=>ref(x,r)),deliverables:a.liefer,closingResults:a.abschlussErg,tasks};
  });
  return {id:'tba-lph5-aufgabenbibliothek',version:VERSION,draft:true,phase:'LPH5',updated:STAND,
    status:'Entwurf zur gemeinsamen Prüfung · nicht freigegeben',
    reference:'Muster-Terminplan LPH 5 v'+vorlage.version+' · HOAI Anlage 10 LPH 5 · Aufgabenbibliothek LPH 3 v'+(lph3?.version||'0.3.6-draft').replace(/-draft$/,''),
    warning:'Jeder Bucket ist eine Abgabe des Muster-Terminplans LPH 5. Nur TBA-eigene Arbeit; Leistungen der Fachplaner und Prüfzeiten des Auftraggebers sind Wartezeit. Keine Stundenwerte. Termine des Musters sind keine Vertragsfristen. Prüfpunkte sind Arbeitshilfen des Büros, keine Rechtsberatung.',
    coding:{pattern:'L5.<Objekt>.<Zustand>',checkpoint:'<Aufgabe>-NN',object:'Arbeitsergebnis (3 Buchstaben) oder Abgabe (A1 … A7)',
      state:'Stand des Ergebnisses (1, 2, 3) oder Schritt der Abgabe (PRF, AUS, ABS)',
      rule:'Eine Aufgabe trägt den Code des Ergebnisstands, den sie erzeugt. Codes werden nie neu vergeben – auch die Nummer eines gestrichenen Prüfpunkts bleibt frei.'},
    steps:STEP,blocks:BAUSTEINE,
    results:ERGEBNISSE.map(([code,name,st,hook])=>({code,name,states:Object.fromEntries(Object.entries(st).map(([s,b])=>[String(s),b])),toolHook:hook,
      producedBy:Object.fromEntries(Object.keys(st).map(s=>[String(s),prod.get(code+'.'+s)||null]))})),
    parameters:PARAMETER.map(([code,name,values,effect])=>({code,name,values,effect})),
    retired:{pruefpunkte:{}},validation:P,buckets};
}

export const ZIEL='app/data/muster-planner-lph5-v0.1.json';

// Aufruf von Hand: node scripts/lph5-bibliothek/bibliothek.mjs [ziel.json] prüft und schreibt die Daten des Muster-Planners.
if(process.argv[1]&&import.meta.url===(await import('node:url')).pathToFileURL((await import('node:path')).resolve(process.argv[1])).href){
  const fs=await import('node:fs'),path=await import('node:path'),{fileURLToPath}=await import('node:url');
  const REPO=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..','..');
  const lies=p=>JSON.parse(fs.readFileSync(path.join(REPO,p),'utf8'));
  const vorlage=lies('supabase/seed/terminplan-templates.json').find(x=>x.phase==='LPH5'&&x.version===TERMINPLAN);
  const b=bibliothek({vorlage,lph3:lies('app/data/muster-planner-lph3-v0.3.json')});
  for(const v of b.validation)console.log('['+v.result.padEnd(7)+'] '+v.check+'\n          '+String(v.detail).slice(0,400));
  const fehler=b.validation.filter(v=>v.result==='FEHLER');
  if(fehler.length)throw new Error('Bibliothek ungültig: '+fehler.map(v=>v.check).join('; '));
  const ziel=process.argv[2]||path.join(REPO,ZIEL);
  fs.writeFileSync(ziel,JSON.stringify(b,null,1)+'\n');
  const karten=b.buckets.reduce((n,x)=>n+x.tasks.length,0),punkte=b.buckets.reduce((n,x)=>n+x.tasks.reduce((m,t)=>m+t.checks.length,0),0);
  console.log('geschrieben:',path.relative(process.cwd(),ziel),b.buckets.length,'Buckets,',karten,'Karten,',punkte,'Prüfpunkte');
}
