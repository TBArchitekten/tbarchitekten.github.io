/* TBA Office · Projektdokumente · Texte des Projektstarts (29.11.2026, Claude, Auftrag Gari: dritter Teil der Listen).
   Projektstartvermerk (L3.PSV.1, mit dem Protokoll des Projektauftakts M00) und Kick-off Fachplanung (L3.A1.ABS, M02)
   aus den Bürovorlagen LPH3_1_Projektstartvermerk.docx und LPH3_4_Kickoff_Fachplanung.docx werden Dokumente des
   Projekts. Feste Abschnitte und Texte stehen hier; was eingetragen wird, sind Zeilen wie in den Listen
   (office_projektdokument_zeilen, je Zeile daten.block): eine Zeile je Tabellenzeile, je Punkt zum Ankreuzen und je
   Block mit Angaben (Kopf, Protokoll). So gelten Speichern, Zusammenführen, Verlauf und Projekt-Ereignisse der Listen
   auch hier, ohne neue Tabelle.
   Die grauen Klammertexte der Vorlage sind im Office Platzhalter; ins Word und ins PDF kommt nur, was eingetragen ist.
   Angelegt wird mit den Daten des Projekts: Projekt und Nummer, Projektleitung, Termine M00 und M02 aus dem Terminplan,
   Fachplaner aus dem Fachplanerbedarf. Rein und ohne DOM, im Browser und in Node prüfbar. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.TBA_PD_TEXTE=api;
})(typeof self!=='undefined'?self:this,function(){
'use strict';

const s=v=>v===null||v===undefined?'':String(v);
const ISO=/^(\d{4})-(\d{2})-(\d{2})$/;
const datumLang=iso=>{const m=ISO.exec(s(iso));return m?m[3]+'.'+m[2]+'.'+m[1]:''};
const heuteIso=(jetzt=new Date())=>jetzt.getFullYear()+'-'+String(jetzt.getMonth()+1).padStart(2,'0')+'-'+String(jetzt.getDate()).padStart(2,'0');
const ja=v=>s(v).trim()==='ja';
const kurz=(t,n=60)=>{const x=s(t).replace(/\s+/g,' ').trim();return x.length>n?x.slice(0,n-1).replace(/\s+\S*$/,'')+' …':x};
const sp=(key,kopf,typ='text',breite=20,extra={})=>Object.freeze({key,kopf,typ,breite,...extra});

const ARTEN=['projektstartvermerk','kickoff'];
const DOKUMENTE={
  projektstartvermerk:{titel:'Projektstartvermerk LPH 3',kurz:'Projektstartvermerk',code:'L3.PSV.1 · M00',zeile:'Zeile',zeilen:'Zeilen',
    untertitel:'mit Protokoll des Projektauftakts (M00) · Aufgabe L3.PSV.1 · Prüfpunkte L3.PSV.1-01 bis -09',
    karte:'Grundlagen und Auftrag, Leistungsumfang, Fachplaner, Projektparameter, Rollen und das Protokoll des Projektauftakts',
    meilenstein:'M00',datei:'Projektstartvermerk'},
  kickoff:{titel:'Kick-off Fachplanung LPH 3 (M02)',kurz:'Kick-off Fachplanung',code:'L3.A1.ABS · M02',zeile:'Zeile',zeilen:'Zeilen',
    untertitel:'Einladung mit Tagesordnung und Protokoll · Aufgabe L3.A1.ABS · Prüfpunkte L3.A1.ABS-01 bis -08',
    untertitelTeil:{A:'Einladung mit Unterlagen und Tagesordnung · Aufgabe L3.A1.ABS',B:'Protokoll · Aufgabe L3.A1.ABS · Prüfpunkte L3.A1.ABS-01 bis -08'},
    karte:'Einladung mit Unterlagen und Tagesordnung, Protokoll mit Lieferumfang, Kostenbeitrag, Schnittstellen und Rückfragen',
    meilenstein:'M02',datei:'Kickoff_Fachplanung'}
};
// Teile des Kick-offs: A geht als Einladung vorab hinaus, B ist das Protokoll, C bleibt im Büro.
const TEILE={A:'Einladung',B:'Protokoll'};

const STAND='Fundstellen abgerufen am 20.11.2026. HOAI 2021 ist in Kraft; eine HOAI-Novelle ist in Vorbereitung (Entwurf Herbst 2026, Ziel Anfang 2027). '+
  'Bei Inkrafttreten die Fundstellen prüfen. Rechtliche Hinweise in den Vorlagen sind Arbeitshilfen, keine Rechtsberatung.';
const F_ANLAGE10=['HOAI 2021, Anlage 10 – Objektplanung Gebäude und Innenräume, Leistungsphase 3 a) bis g) und Besondere Leistungen','https://www.gesetze-im-internet.de/hoai_2013/anlage_10.html'];
const F_BIBLIOTHEK=['TBA Aufgabenbibliothek LPH 3 v0.3.4 (Entwurf, 15.11.2026) mit Muster-Terminplan LPH 3 v1.6 – Karten, Prüfpunkte, Meilensteine','https://tbarchitekten.github.io/app/#section=work&muster=LPH3'];

// Spalten der Festlegungen im Protokoll des Kick-offs (TOP 1, 2, 8 und 10).
const FESTLEGUNG=[sp('code','Nr','nr',8),sp('ergebnis','Festlegung · Ergebnis','lang',58),sp('wer','wer','text',16),sp('bis','bis wann','text',18)];
const PLANUNGSGRUNDLAGEN='Planungsgrundlagen (L3.PSV.1-05)';

// Abschnitte je Dokument, in der Reihenfolge der Vorlage. typ: h1, h2, text (steht im Dokument), klein (steht klein im
// Dokument), hinweis (nur im Office), fundstellen, und die gespeicherten Blöcke: felder (eine Zeile mit Angaben),
// absatz (eine Zeile, als Absätze gesetzt), tabelle (eine Zeile je Tabellenzeile), haken (ankreuzen), liste (Aufzählung).
// zeilen: die Zeilen der Vorlage; platz: graue Hinweise der Vorlage je Feld (werden nicht gespeichert). nummern: Vorsatz
// der laufenden Nummer neuer Zeilen. schluessel: woran eine Zeile ihre Zeile der Vorlage wiedererkennt. titel (Angaben):
// Name des Abschnitts, mit der Zeile gespeichert.
const BLOECKE={
  projektstartvermerk:[
    {typ:'hinweis',text:'Der Vermerk hält fest, womit die LPH 3 beginnt. Fehlt die Freigabe der LPH 2 oder ist der Leistungsumfang unklar: vor Planungsbeginn an die Büroleitung (L3.PSV.1, erledigt wenn).'},
    {typ:'felder',id:'kopf',titel:'Kopf',felder:[['projekt','Projekt','Name wie im Office'],['projektnummer','Projektnummer',''],
      ['auftraggeber','Auftraggeber','Firma bzw. Name; Ansprechpartner mit Rolle'],['verfasser','Verfasser','Projektleitung'],
      ['datum','Datum','TT.MM.JJJJ','datum'],['verteiler','Verteiler','Büroleitung, Projektteam'],
      ['ablage','Ablage','05_Protokolle und Office · Schreibtisch des Projekts']]},
    {typ:'h1',text:'1 Grundlagen und Auftrag'},
    {typ:'tabelle',id:'grundlagen',nummern:'1.',neu:'Punkt',
      spalten:[sp('code','Nr','nr',7),sp('thema','Punkt','lang',36),sp('stand','Stand · Fundstelle','lang',28),sp('bestaetigt','bestätigt','haken',11),sp('offen','offen: wer, bis wann','lang',18)],
      zeilen:[
        {code:'1.1',thema:'Vorplanung (LPH 2) vom Auftraggeber in Textform freigegeben oder Änderungswünsche dokumentiert',pruefpunkt:'L3.PSV.1-01',platz:{stand:'Datum, Form – z. B. E-Mail vom …'}},
        {code:'1.2',thema:'Kostenschätzung LPH 2 und Kostenvorgabe bzw. Budget liegen vor; Bezugsstand für den späteren Vergleich festgelegt',pruefpunkt:'L3.PSV.1-03',platz:{stand:'Betrag, Stand, brutto/netto, Kostengruppen'}},
        {code:'1.3',thema:'Fassung der DIN 276 und Gliederungstiefe der Kostenberechnung vertraglich geklärt',pruefpunkt:'L3.PSV.1-04',platz:{stand:'Fassung 2018-12 / 2008-12; 2. / 3. Ebene; Fundstelle im Vertrag'}},
        {code:'1.4',gruppe:PLANUNGSGRUNDLAGEN,thema:'Vermessung: Lage- und Höhenplan mit Höhenbezug',platz:{stand:'liegt vor vom … / fehlt, angefordert bei …'}},
        {code:'1.5',gruppe:PLANUNGSGRUNDLAGEN,thema:'Baugrund: geotechnischer Bericht (Gründung, Grundwasser, Versickerung)'},
        {code:'1.6',gruppe:PLANUNGSGRUNDLAGEN,thema:'Bestandsunterlagen (bei Bestand: Aufmaß, Bauakten)'},
        {code:'1.7',gruppe:PLANUNGSGRUNDLAGEN,thema:'Bebauungsplan, örtliche Satzungen (Stellplätze, Gestaltung, Freiflächen, Entwässerung)'},
        {code:'1.8',gruppe:PLANUNGSGRUNDLAGEN,thema:'Raumprogramm mit Nutzungen'},
        {code:'1.9',gruppe:PLANUNGSGRUNDLAGEN,thema:'Genehmigungsweg: zuständige Bauaufsichtsbehörde und ob dort digital eingereicht wird. Bei Wohnungsbau: ob der Bau-Turbo (§ 246e BauGB) in Frage kommt – er braucht die Zustimmung der Gemeinde (§ 36a BauGB); deren Frist im Terminplan berücksichtigen.',platz:{stand:'Behörde; digital ja / nein; Bau-Turbo ja / nein'}}]},
    {typ:'klein',text:'Zu 1.3: Für das Honorar gilt DIN 276-1:2008-12 (HOAI § 4 Abs. 1); DIN 276:2018-12 gilt nicht automatisch. Für die Kostenberechnung als Leistung: '+
      'nach DIN 276:2018-12 mindestens 3. Ebene, nach DIN 276-1:2008-12 mindestens 2. Ebene (ByAK-Merkblatt M01); Technische Ausrüstung 3. Ebene (HOAI Anlage 15 LPH 3 f).'},
    {typ:'h1',text:'2 Beauftragter Leistungsumfang LPH 3'},
    {typ:'text',text:'Grundleistungen nach HOAI Anlage 10 (Objektplanung Gebäude und Innenräume), Leistungsphase 3 (L3.PSV.1-02):'},
    {typ:'tabelle',id:'grundleistungen',
      spalten:[sp('code','','nr',6),sp('thema','Grundleistung','lang',54),sp('beauftragt','beauftragt','janein',16),sp('bemerkung','Bemerkung','lang',24)],
      zeilen:[
        {code:'a)',thema:'Erarbeiten der Entwurfsplanung auf der Grundlage der Vorplanung unter Verwendung der Beiträge anderer an der Planung fachlich Beteiligter; Zeichnungen z. B. bei Gebäuden im Maßstab 1:100, bei Innenräumen 1:50 bis 1:20'},
        {code:'b)',thema:'Bereitstellen der Arbeitsergebnisse als Grundlage für die anderen an der Planung fachlich Beteiligten sowie Koordination und Integration von deren Leistungen'},
        {code:'c)',thema:'Objektbeschreibung'},
        {code:'d)',thema:'Verhandlungen über die Genehmigungsfähigkeit'},
        {code:'e)',thema:'Kostenberechnung nach DIN 276 und Vergleich mit der Kostenschätzung'},
        {code:'f)',thema:'Fortschreiben des Terminplans'},
        {code:'g)',thema:'Zusammenfassen, Erläutern und Dokumentieren der Ergebnisse'}]},
    {typ:'h2',text:'Besondere Leistungen LPH 3 (vereinbart?)'},
    {typ:'haken',id:'besondere',feld:'vereinbart',feldKopf:'vereinbart',neu:'Besondere Leistung',schluessel:'thema',
      zeilen:[{thema:'Analyse der Alternativen und Varianten mit Kostenuntersuchung (Optimierung)'},{thema:'Wirtschaftlichkeitsberechnung'},
        {thema:'Aufstellen und Fortschreiben einer vertieften Kostenberechnung'},{thema:'Fortschreiben von Raumbüchern'}]},
    {typ:'h2',text:'Weitere vereinbarte Leistungen · Ausschlüsse'},
    {typ:'haken',id:'weitere',feld:'vereinbart',feldKopf:'vereinbart',neu:'Leistung',schluessel:'thema',
      zeilen:[{thema:'Bemusterung (Themenpakete, Mustermappe)'},{thema:'Innenraumplanung'}]},
    {typ:'felder',id:'ausschluesse',titel:'Ausschlüsse',felder:[['ausschluesse','Ausschlüsse','was nicht beauftragt ist','lang']]},
    {typ:'klein',text:'Eine vertiefte Kostenuntersuchung von Varianten ist Besondere Leistung; ohne Beauftragung bleibt die Kostenfolge in Entscheidungsvorlagen in der vertraglich vereinbarten Tiefe (L3.ENV.1-03).'},
    {typ:'h1',text:'3 Fachplaner'},
    {typ:'text',text:'Stand der Fachplaner (L3.PSV.1-06). Fehlt eine Beauftragung, folgt die Liste «Fachplanerbedarf» (L3.FPB.1).'},
    {typ:'tabelle',id:'fachplaner',neu:'Disziplin',schluessel:'kuerzel',
      spalten:[sp('disziplin','Disziplin','text',19),sp('buero','Büro · Ansprechpartner (Firma, Rolle)','lang',27),sp('beauftragt','beauftragt','janein',15),sp('lph','Leistungsphasen','text',15),sp('bemerkung','Bemerkung','lang',24)],
      zeilen:[{kuerzel:'TWP',disziplin:'Tragwerksplanung (TWP)'},{kuerzel:'HLS',disziplin:'HLS'},{kuerzel:'ELT',disziplin:'ELT'},{kuerzel:'BPH',disziplin:'Bauphysik (BPH)'},
        {kuerzel:'BRS',disziplin:'Brandschutz (BRS)',platz:{bemerkung:'Prüfpflicht: Art. 62b BayBO'}},{kuerzel:'GEO',disziplin:'Geotechnik (GEO)'},
        {kuerzel:'VER',disziplin:'Vermessung (VER)'},{kuerzel:'FRA',disziplin:'Freianlagen (FRA)'}]},
    {typ:'h1',text:'4 Projektparameter für den Planner'},
    {typ:'text',text:'Die Parameter steuern, welche Aufgaben und Prüfpunkte der Planner für das Projekt anlegt (L3.PSV.1-07).'},
    {typ:'tabelle',id:'parameter',neu:'Parameter',
      spalten:[sp('code','Code','nr',9),sp('thema','Parameter','text',22),sp('festlegung','Festlegung','text',22),sp('wirkung','Wirkung im Planner','lang',47)],
      zeilen:[
        {code:'P-FPL',thema:'Fachplaner bei Phasenbeginn beauftragt',wirkung:'Bei „ja“ entfällt L3.FPB.1; das Kick-off folgt unmittelbar auf M01. Die Option gibt es im Terminplan bereits.',platz:{festlegung:'ja / nein'}},
        {code:'P-DIS',thema:'Beteiligte Disziplinen',wirkung:'Steuert die disziplinbezogenen Prüfpunkte in SSM, PGF, A1.ABS, KLA, OBJ.2 und KOB. Ohne Fachplaner entfallen SSM, PGF, A1.AUS, A1.ABS und KLA.',platz:{festlegung:'TWP, HLS, ELT, BRS, BPH, …'}},
        {code:'P-GKL',thema:'Gebäudeklasse und Sonderbau',wirkung:'Steuert die Prüfpflichten in FPB.1 und GEN.1.',platz:{festlegung:'GK 1–5; Sonderbau ja / nein'}},
        {code:'P-AGT',thema:'Art des Auftraggebers',wirkung:'Bei öffentlichem Auftraggeber: Bemusterung produktneutral (Regel in QUA.1, Prüfung in A5.AUS); Vergabe der Fachplaner als eigener Terminstrang (im Muster nicht enthalten).',platz:{festlegung:'privat / öffentlich'}},
        {code:'P-KOT',thema:'Kostenberechnung: Normfassung und Gliederungstiefe',wirkung:'Steuert den Umfang von MEN.1 und KOB.1.',platz:{festlegung:'DIN 276 Fassung; 2. / 3. Ebene'}},
        {code:'P-THE',thema:'Aktive Themenpakete',wirkung:'Je aktivem Thema eine Themenkarte; eine Person bearbeitet das ganze Paket (Pläne, Varianten, Muster, Entscheidungsvorlage). Weitere Entscheidungsfelder: Karte L3.WEI.1, im Projekt umbenannt, je weiterem Paket eine.',platz:{festlegung:'BAD, TRE, FAS, LIC, BOD, weitere'}},
        {code:'P-MUS',thema:'Physische Muster / Mustermappe vereinbart',wirkung:'Bei „nein“ entfallen in den Themenpaketen die Prüfpunkte zu Mustern; die Entscheidung stützt sich auf Datenblätter und Abbildungen.',platz:{festlegung:'ja / nein'}},
        {code:'P-BES',thema:'Neubau oder Bestand',wirkung:'Bestand erfordert zusätzliche Grundlagen; im Muster nicht enthalten.',platz:{festlegung:'Neubau / Bestand'}},
        {code:'P-GRO',thema:'Projektgröße',wirkung:'Planarten je Person teilen oder bündeln; bei kleinen Projekten KLA.1 und KLA.2 zusammenlegen.',platz:{festlegung:'klein / mittel / groß'}}]},
    {typ:'klein',text:'Gebäudeklasse nach Art. 2 Abs. 3 BayBO, Sonderbau nach Art. 2 Abs. 4 BayBO. Daraus folgen die Prüfpflichten von Standsicherheits- und Brandschutznachweis (Art. 62a, 62b BayBO).'},
    {typ:'h1',text:'5 Rollen im Büro'},
    {typ:'tabelle',id:'rollen',neu:'Rolle',schluessel:'thema',
      spalten:[sp('thema','Rolle (L3.PSV.1-08)','text',40),sp('person','Person','text',30,{liste:'team'}),sp('vertretung','Vertretung','text',30,{liste:'team'})],
      zeilen:[{thema:'Projektleitung'},{thema:'Bearbeitung Grundrisse, Schnitte, Ansichten, Lageplan',platz:{person:'je Planart'}},
        {thema:'Themenpakete (Bäder, Treppen, Fassade, Licht, Böden)',platz:{person:'je Thema eine Person'}},{thema:'Kostenplanung'},
        {thema:'Planliste und Ablage'},{thema:'Prüfung und Freigabe',platz:{person:'Büroleitung'}}]},
    {typ:'h1',text:'6 Protokoll Projektauftakt (M00)'},
    {typ:'felder',id:'m00',titel:'Protokoll Projektauftakt (M00)',felder:[['datum_ort','Datum, Ort','TT.MM.JJJJ, Ort oder Videokonferenz'],
      ['teilnehmende','Teilnehmende','Auftraggeber: Name, Rolle · Büro: Name, Rolle','lang'],['protokoll','Protokoll','Name'],['verteiler','Verteiler','alle Teilnehmenden']]},
    {typ:'tabelle',id:'top',nummern:'',neu:'TOP',
      spalten:[sp('code','TOP','nr',7),sp('thema','Gegenstand','lang',27),sp('ergebnis','Ergebnis · Festlegung','lang',38),sp('wer','wer','text',13),sp('bis','bis wann','text',15)],
      zeilen:[{code:'1',thema:'Ziele und Rahmen der LPH 3; Ergebnis der Vorplanung'},{code:'2',thema:'Freigabe der LPH 2, Änderungswünsche'},
        {code:'3',thema:'Leistungsumfang LPH 3, Besondere Leistungen, Ausschlüsse'},{code:'4',thema:'Kostenvorgabe, Kostenschätzung, Fassung der DIN 276'},
        {code:'5',thema:'Terminplan LPH 3: Meilensteine M00 bis M11, Prüffristen des Auftraggebers'},{code:'6',thema:'Fachplaner: Bedarf, Beauftragung (M00A), Kick-off (M02)'},
        {code:'7',thema:'Entscheidungswege: wer entscheidet beim Auftraggeber, in welcher Form (Textform), mit welchen Fristen'},
        {code:'8',thema:'Bemusterung und Qualitäten (falls vereinbart)'},{code:'9',thema:'Nächste Schritte'}]},
    {typ:'h2',text:'Offene Punkte'},
    {typ:'tabelle',id:'offene',nummern:'',neu:'Offener Punkt',leer:'Keine offenen Punkte.',
      spalten:[sp('code','Nr','nr',7),sp('thema','Punkt','lang',55),sp('verantwortlich','verantwortlich','text',20),sp('termin','Termin','text',18)],zeilen:[]},
    {typ:'h1',text:'7 Nach dem Vermerk'},
    {typ:'haken',id:'nachher',feld:'erledigt',feldKopf:'erledigt',neu:'Schritt',schluessel:'thema',zeilen:[
      {thema:'Vermerk in der Projektablage und im Office abgelegt (Schreibtisch des Projekts) – dort liest die KI ihn mit.'},
      {thema:'Projektsteckbrief im Office ausgefüllt, vor allem die beauftragten Leistungsphasen: daran erkennt die KI, ob eine Arbeit innerhalb des Auftrags liegt.'},
      {thema:'Beteiligte im Office eingetragen (Firma, Rolle) – private Daten gehören nicht hinein.'},
      {thema:'Projektparameter im Planner gesetzt; Terminplan mit den Meilensteinen angelegt.'},
      {thema:'Listen der Koordination im Office angelegt (Fachplanerbedarf, Schnittstellen, Fragenliste, Eingang).'},
      {thema:'Bei fehlender Freigabe der LPH 2 oder unklarem Leistungsumfang: Büroleitung informiert, bevor die Planung beginnt.'}]},
    {typ:'fundstellen',liste:[F_ANLAGE10,
      ['HOAI § 4 – anrechenbare Kosten nach DIN 276 in der Fassung Dezember 2008','https://www.gesetze-im-internet.de/hoai_2013/__4.html'],
      ['BayBO Art. 62a – Standsicherheitsnachweis (Ersteller, Bescheinigung, Prüfung)','https://www.gesetze-bayern.de/Content/Document/BayBO-62a'],
      ['BayBO Art. 62b – Brandschutznachweis (Ersteller, Bescheinigung, Prüfung)','https://www.gesetze-bayern.de/Content/Document/BayBO-62b'],
      ['Bayerische Architektenkammer, Merkblatt M01: Kostenberechnung (01/2021)','https://byak.de/data/pdfs/Recht/Merkblaetter/M01-HOAI-2021-Kostenberechnung.pdf'],
      ['Deutsches Architektenblatt / ByAK: Die neue DIN 276 (01/2019) – DIN 276:2018-12 gilt nicht automatisch für die HOAI','https://byak.de/data/pdfs/AuT/Normung/DAB_Artikel_ab_17-09/NN_19-01_DIN-276.pdf'],
      F_BIBLIOTHEK]}
  ],
  kickoff:[
    {typ:'hinweis',text:'Teil A geht mit den Unterlagen vorab hinaus (L3.A1.ABS-01), Teil B ist das Protokoll. Voraussetzung: die Fachplaner sind beauftragt (M00A). Die Koordinationsrunden 01 und 02 (L3.KLA.1, L3.KLA.2) führt die Klärungsliste.'},
    {typ:'h1',text:'Teil A · Einladung',teil:'A',teilKopf:true},
    {typ:'felder',id:'einladung',teil:'A',titel:'Einladung',felder:[['projekt','Projekt',''],['termin','Termin','TT.MM.JJJJ, Uhrzeit, Dauer'],['ort','Ort','Büro / Videokonferenz, Link'],
      ['einladende','Einladende','Projektleitung'],['eingeladen','Eingeladen','TWP · HLS · ELT · BPH · BRS · weitere – je Firma und Ansprechpartner; ggf. Auftraggeber','lang']]},
    {typ:'h2',text:'Unterlagen (mit dem Paket M01 versandt)',teil:'A'},
    {typ:'liste',id:'unterlagen',teil:'A',neu:'Unterlage',schluessel:'thema',zeilen:[
      {thema:'Planungsgrundlagen: Pläne als PDF und Austauschdatei, gekennzeichnet «vorläufig – kein freigegebener Entwurf», mit Datum und Index (L3.PGF.1)'},
      {thema:'Schnittstellen- und Liefermatrix v0 (Liste «Schnittstellen»)'},
      {thema:'Aufbauvorgaben für die Bauphysik (L3.BTK.1)'},
      {thema:'Fragenliste je Disziplin (Liste «Fragenliste»)'},
      {thema:'Terminplan LPH 3, Auszug mit M03 und M07'}]},
    {typ:'h2',text:'Tagesordnung',teil:'A'},
    {typ:'tabelle',id:'tagesordnung',teil:'A',nummern:'',neu:'TOP',
      spalten:[sp('code','TOP','nr',8),sp('thema','Gegenstand','lang',66),sp('bezug','Bezug','text',26)],
      zeilen:[{code:'1',thema:'Projekt, Entwurf und Planungsziele',bezug:'L3.A1.ABS-02'},
        {code:'2',thema:'Kostenvorgabe und Terminplan LPH 3; Liefertermine Arbeitsstand 01 (M03) und Endstand (M07)',bezug:'L3.A1.ABS-02'},
        {code:'3',thema:'Lieferumfang je Disziplin: Pläne, Schemata, Berechnungen, Kostenbeitrag, Beschreibungstexte',bezug:'L3.A1.ABS-03'},
        {code:'4',thema:'Kostenbeitrag je Disziplin: Kostengruppen, Gliederungstiefe, Preisstand',bezug:'L3.A1.ABS-04'},
        {code:'5',thema:'Schnittstellenmatrix Punkt für Punkt; offene Zuständigkeiten entscheiden',bezug:'L3.A1.ABS-05'},
        {code:'6',thema:'Rückfragen zu den Planungsgrundlagen (Fragenliste)',bezug:'L3.A1.ABS-06'},
        {code:'7',thema:'Austausch: Dateiformate, Nullpunkt, Planstände und Index',bezug:'L3.PLI.1-06'},
        {code:'8',thema:'Behördenabstimmungen in der LPH 3 (Genehmigungsfähigkeit)',bezug:'HOAI Anl. 10 LPH 3 d)'},
        {code:'9',thema:'Koordinationsrhythmus und Kommunikationsweg',bezug:'L3.A1.ABS-07'},
        {code:'10',thema:'Verschiedenes, nächste Termine'}]},
    {typ:'text',teil:'A',text:'Bitte bringen Sie mit: Ihre Rückfragen zu den Planungsgrundlagen, Ihren vorgesehenen Lieferumfang für Arbeitsstand 01 und Endstand sowie Ihre Terminzusagen.'},
    {typ:'h1',text:'Teil B · Protokoll',teil:'B',teilKopf:true,seitenumbruch:true},
    {typ:'felder',id:'protokoll',teil:'B',titel:'Protokoll',felder:[['projekt','Projekt',''],['datum_ort','Datum, Ort','TT.MM.JJJJ, Ort'],['protokoll','Protokoll','Name'],['verteiler','Verteiler','alle Teilnehmenden, Auftraggeber']]},
    {typ:'tabelle',id:'teilnehmer',teil:'B',neu:'Teilnehmer',schluessel:'kuerzel',
      spalten:[sp('disziplin','Disziplin','text',24),sp('name','Name','text',28),sp('firma','Firma','text',30),sp('anwesend','anwesend','haken',18)],
      zeilen:[{kuerzel:'ARCH',disziplin:'Architektur'},{kuerzel:'TWP',disziplin:'Tragwerksplanung'},{kuerzel:'HLS',disziplin:'HLS'},{kuerzel:'ELT',disziplin:'ELT'},
        {kuerzel:'BPH',disziplin:'Bauphysik'},{kuerzel:'BRS',disziplin:'Brandschutz'}]},
    {typ:'h2',text:'TOP 1 Projekt, Entwurf, Planungsziele',teil:'B'},
    {typ:'tabelle',id:'top1',teil:'B',nummern:'1.',neu:'Festlegung',spalten:FESTLEGUNG,zeilen:[],leer:'Keine Festlegung.'},
    {typ:'h2',text:'TOP 2 Kostenvorgabe und Terminplan',teil:'B'},
    {typ:'tabelle',id:'top2',teil:'B',nummern:'2.',neu:'Festlegung',spalten:FESTLEGUNG,zeilen:[],leer:'Keine Festlegung.'},
    {typ:'h2',text:'TOP 3 Lieferumfang je Disziplin',teil:'B'},
    {typ:'tabelle',id:'lieferumfang',teil:'B',neu:'Disziplin',schluessel:'disziplin',
      spalten:[sp('disziplin','Disziplin','text',12),sp('umfang01','Arbeitsstand 01 (M03)','lang',36),sp('umfang_end','Endstand (M07)','lang',36),sp('termin','Termin bestätigt','text',16)],
      zeilen:[
        {disziplin:'TWP',platz:{umfang01:'Tragwerkslösung, Hauptabmessungen, Bauteildicken, Gründungskonzept',umfang_end:'überschlägige Bemessung, Mengen, Textbeitrag'}},
        {disziplin:'HLS',platz:{umfang01:'Anlagenkonzept, Technikflächen, Schächte, Schemata',umfang_end:'Entwurf, Anlagenliste, Durchführungen und Lasten, Kosten 3. Ebene, Text'}},
        {disziplin:'ELT',platz:{umfang01:'Konzept, Technikflächen, Trassen, Sicherheitsanlagen',umfang_end:'Entwurf, Anlagenliste, Kosten 3. Ebene, Text'}},
        {disziplin:'BPH',platz:{umfang01:'Bauteilkatalog Arbeitsstand 01',umfang_end:'Bauteilkatalog Endstand, Kennwerte, Bericht'}},
        {disziplin:'BRS',platz:{umfang01:'Brandschutzkonzept, Entwurf',umfang_end:'abgestimmtes Brandschutzkonzept'}}]},
    {typ:'hinweis',teil:'B',text:'Grau: Vorschläge nach HOAI Anlage 14, 15 und Anlage 1 Nr. 1.2, oder was die Liste «Eingang» schon nennt. Im Termin je Disziplin vereinbaren; «In den Eingang übernehmen» trägt den Lieferumfang in die Liste «Eingang» ein.'},
    {typ:'h2',text:'TOP 4 Kostenbeitrag je Disziplin',teil:'B'},
    {typ:'tabelle',id:'kostenbeitrag',teil:'B',neu:'Disziplin',schluessel:'disziplin',
      spalten:[sp('disziplin','Disziplin','text',12),sp('kostengruppen','Kostengruppen','text',20),sp('tiefe','Gliederungstiefe','text',17),sp('preisstand','Preisstand','text',17),sp('format','Format','text',14),sp('termin','Termin','text',20)],
      zeilen:[{disziplin:'TWP',platz:{kostengruppen:'Mengen für KG 300'}},{disziplin:'HLS',platz:{kostengruppen:'KG 410–430',tiefe:'3. Ebene',format:'XLSX'}},
        {disziplin:'ELT',platz:{kostengruppen:'KG 440–480',tiefe:'3. Ebene',format:'XLSX'}},{disziplin:'FRA',platz:{kostengruppen:'KG 500'}}]},
    {typ:'h2',text:'TOP 5 Schnittstellenmatrix: Änderungen gegenüber v0',teil:'B'},
    {typ:'tabelle',id:'schnittstellen',teil:'B',neu:'Thema',platzNeu:'Thema, z. B. Aufzug und Förderanlagen',leer:'Keine Änderung gegenüber v0.',
      spalten:[sp('thema','Thema','text',30),sp('entscheidung','Entscheidung','lang',46),sp('zustaendig','zuständig (planend)','text',24)],zeilen:[]},
    {typ:'text',teil:'B',text:'Mit diesen Änderungen gilt die Schnittstellenmatrix als Version v1.'},
    {typ:'hinweis',teil:'B',text:'In der Liste «Schnittstellen» danach die abgestimmten Zeilen auf «v1 abgestimmt» setzen.'},
    {typ:'h2',text:'TOP 6 Rückfragen',teil:'B'},
    {typ:'tabelle',id:'rueckfragen',teil:'B',neu:'Rückfrage',platzNeu:'Nr der Frage, z. B. TWP-05',leer:'Keine Rückfrage.',
      spalten:[sp('frage','Nr (Fragenliste)','text',20,{liste:'fragen'}),sp('antwort','Antwort oder Termin','lang',58),sp('wer','wer','text',22)],zeilen:[]},
    {typ:'h2',text:'TOP 7 Austausch',teil:'B'},
    {typ:'tabelle',id:'austausch',teil:'B',schluessel:'block',
      spalten:[sp('dateiformat','Dateiformat','text',20),sp('nullpunkt','Nullpunkt (Lage)','text',20),sp('hoehe','Höhenbezug','text',20),sp('struktur','Layer · Modell','text',20),sp('weg','Plattform','text',20)],
      zeilen:[{platz:{dateiformat:'DWG, IFC, PDF',hoehe:'±0,00 = … m ü. NHN'}}]},
    {typ:'h2',text:'TOP 8 Behördenabstimmungen',teil:'B'},
    {typ:'tabelle',id:'top8',teil:'B',nummern:'8.',neu:'Festlegung',spalten:FESTLEGUNG,zeilen:[],leer:'Keine Festlegung.'},
    {typ:'h2',text:'TOP 9 Koordinationsrhythmus und Kommunikationsweg',teil:'B'},
    {typ:'felder',id:'rhythmus',teil:'B',titel:'Koordinationsrhythmus und Kommunikationsweg',felder:[['runden','Koordinationsrunden','Turnus, Tag, Dauer; Runde 01 nach M03, Runde 02 vor M07','lang'],
      ['kommunikation','Kommunikationsweg','E-Mail-Verteiler, Plattform, Ansprechpartner','lang'],['planstaende','Planstände','wer gibt neue Stände frei, wie werden sie angekündigt','lang']]},
    {typ:'h2',text:'TOP 10 Verschiedenes, nächste Termine',teil:'B'},
    {typ:'tabelle',id:'top10',teil:'B',nummern:'10.',neu:'Festlegung',spalten:FESTLEGUNG,zeilen:[],leer:'Keine Festlegung.'},
    {typ:'absatz',id:'schluss',teil:'B',titel:'Schluss des Protokolls',felder:[['einwaende','','Frist für Einwände','lang'],['anlagen','Anlagen','Schnittstellenliste v1 · beantwortete Rückfragenliste · Terminplan LPH 3','lang']]},
    {typ:'h1',text:'Nach dem Kick-off',teil:'C'},
    {typ:'haken',id:'nachher',teil:'C',feld:'erledigt',feldKopf:'erledigt',neu:'Schritt',schluessel:'thema',zeilen:[
      {thema:'Protokoll mit Schnittstellenliste v1 an alle verteilt (L3.A1.ABS-08).'},
      {thema:'Lieferumfang je Disziplin in die Liste «Eingang» übertragen; Termine M03 und M07 im Terminplan bestätigt.'},
      {thema:'Protokoll im Schreibtisch des Projekts abgelegt – die KI liest es und kann Fristen und offene Punkte daraus vorschlagen.'}]},
    {typ:'fundstellen',teil:'C',liste:[F_ANLAGE10,
      ['HOAI 2021, Anlage 14 – Tragwerksplanung, Leistungsphase 3 a) bis i)','https://www.gesetze-im-internet.de/hoai_2013/anlage_14.html'],
      ['HOAI 2021, Anlage 15 – Technische Ausrüstung, Leistungsphase 3 a) bis h); Anlagengruppen nach § 53','https://www.gesetze-im-internet.de/hoai_2013/anlage_15.html'],
      ['HOAI 2021, Anlage 1 – Bauphysik (1.2), Geotechnik (1.3), Ingenieurvermessung (1.4)','https://www.gesetze-im-internet.de/hoai_2013/anlage_1.html'],
      ['Bayerische Architektenkammer, Merkblatt M13: Muster-Schnittstellenkatalog nach DIN 276 (11/2020) – Legende V, G, B, K, M, F','https://www.byak.de/data/pdfs/Recht/Merkblaetter/M13-Schnittstellenkatalog_nach_DIN-276.pdf'],
      ['Bayerische Architektenkammer: Leistungskatalog mit Definition der Schnittstellen, Anlage 10 Gebäude und Innenräume','https://www.byak.de/data/Recht/Schnittstellenliste_Gebaeude_Innenraeume.pdf'],
      ['Bayerische Architektenkammer, Merkblatt M08: Koordinations- und Integrationspflicht (01/2021)','https://www.byak.de/data/pdfs/Recht/Merkblaetter/M08_HOAI_Koordinations-und-Integrationspflicht_Januar_2021.pdf'],
      F_BIBLIOTHEK]}
  ]
};
const GESPEICHERT=new Set(['felder','absatz','tabelle','haken','liste']);
const EINZELN=new Set(['felder','absatz']);
for(const art of ARTEN){
  const ids=BLOECKE[art].filter(b=>GESPEICHERT.has(b.typ)).map(b=>b.id);
  if(new Set(ids).size!==ids.length)throw new Error('Block doppelt in '+art);
}
const bloecke=art=>BLOECKE[art]||[];
const block=(art,id)=>bloecke(art).find(b=>b.id===id&&GESPEICHERT.has(b.typ))||null;
const gespeichert=art=>bloecke(art).filter(b=>GESPEICHERT.has(b.typ));

// Spalten eines gespeicherten Blocks: Tabelle wie in der Vorlage; Angaben je Feld; Ankreuzen mit Kästchen und Text.
const spaltenCache=new Map();
function spalten(art,id){
  const k=art+'|'+id;if(spaltenCache.has(k))return spaltenCache.get(k);
  const b=block(art,id);let l=[];
  if(b?.typ==='tabelle')l=b.spalten;
  else if(b&&EINZELN.has(b.typ))l=b.felder.map(([key,kopf,platz,typ])=>sp(key,kopf,typ||'text',20,{platz}));
  else if(b?.typ==='haken')l=[sp(b.feld,b.feldKopf||b.feld,'haken',8),sp('thema','Text','lang',92)];
  else if(b?.typ==='liste')l=[sp('thema','Text','lang',100)];
  l=Object.freeze(l);spaltenCache.set(k,l);return l;
}
const spalte=(art,daten,key)=>spalten(art,daten?.block).find(x=>x.key===key)||null;
const ALLGEMEIN={block:'Abschnitt',code:'Nr',gruppe:'Gruppe',pruefpunkt:'Prüfpunkt',kuerzel:'Kürzel'};
function feldName(art,key,daten){
  const x=daten?spalte(art,daten,key):null;
  if(x)return x.kopf||ALLGEMEIN[key]||key;
  if(ALLGEMEIN[key])return ALLGEMEIN[key];
  for(const b of gespeichert(art)){const y=spalten(art,b.id).find(c=>c.key===key);if(y?.kopf)return y.kopf}
  return key;
}
// Die Zeile der Vorlage, aus der eine Zeile stammt (für ihre grauen Hinweise).
function vorlageZeile(art,daten){
  const b=block(art,daten?.block);if(!b||!Array.isArray(b.zeilen)||!b.zeilen.length)return null;
  const k=b.schluessel||(b.spalten?.some(x=>x.key==='code')?'code':'thema');
  if(k==='block')return b.zeilen[0];
  const w=s(daten[k]).trim();if(!w)return null;
  return b.zeilen.find(t=>s(t[k]).trim()===w)||null;
}
function platzhalter(art,daten,key){
  const t=vorlageZeile(art,daten);
  if(t?.platz&&t.platz[key])return t.platz[key];
  return spalte(art,daten,key)?.platz||'';
}
// Zeilen eines Blocks in der Reihenfolge ihrer Nummer.
const zeilenVon=(zeilen,id)=>(zeilen||[]).filter(z=>z?.daten?.block===id).sort((a,b)=>(a.nr||0)-(b.nr||0));
function naechsterCode(art,id,zeilen){
  const b=block(art,id);if(!b||b.nummern===undefined)return '';
  const vor=b.nummern;
  const n=zeilenVon(zeilen,id).map(z=>s(z.daten.code).trim()).filter(c=>c.startsWith(vor)).map(c=>parseInt(c.slice(vor.length),10)).filter(Number.isFinite);
  return vor+((n.length?Math.max(...n):0)+1);
}
// Das Feld, das eine neue Zeile benennt (wird beim Anlegen eingetippt).
const neuFeld=b=>b?.neuFeld||(b?.typ==='haken'||b?.typ==='liste'?'thema':(b?.spalten||[]).find(x=>x.key!=='code'&&(x.typ==='text'||x.typ==='lang'))?.key||'thema');
// Kürzel einer Disziplin aus dem, was in der Zeile steht: «Tragwerksplanung (TWP)», «TWP» oder «Tragwerksplanung».
const NAMEN={architektur:'ARCH',tragwerksplanung:'TWP',tragwerk:'TWP',bauphysik:'BPH',brandschutz:'BRS',geotechnik:'GEO',baugrund:'GEO',
  vermessung:'VER',freianlagen:'FRA',elektro:'ELT',aufzug:'AUF','förderanlagen':'AUF',heizung:'HLS'};
function kuerzelVon(text){
  const x=s(text).trim();if(!x)return '';
  const k=/\(([A-ZÄÖÜ]{2,5})\)/.exec(x);if(k)return k[1];
  if(/^[A-Za-zÄÖÜäöü]{2,5}$/.test(x))return x.toUpperCase();
  const w=x.toLowerCase().split(/[^a-zäöüß]+/).filter(Boolean)[0]||'';
  return NAMEN[w]||'';
}
function neueZeile(art,id,zeilen,text){
  const b=block(art,id);if(!b)return null;
  const d={block:id,[neuFeld(b)]:s(text).trim()};
  if(b.nummern!==undefined)d.code=naechsterCode(art,id,zeilen);
  const letzte=zeilenVon(zeilen,id).slice(-1)[0];
  if(letzte&&s(letzte.daten.gruppe).trim())d.gruppe=letzte.daten.gruppe;
  if(b.typ==='haken')d[b.feld]='';
  if(b.schluessel==='kuerzel'){const k=kuerzelVon(text);if(k)d.kuerzel=k}
  return d;
}
// Gespeicherte Blöcke mit Angaben, denen die Zeile fehlt (sie lassen sich aus der Vorlage ergänzen).
const fehlend=(art,zeilen)=>gespeichert(art).filter(b=>EINZELN.has(b.typ)&&!zeilenVon(zeilen,b.id).length).map(b=>b.id);

// ---------- Anlegen mit den Daten des Projekts ----------
const ohnePlatz=t=>{const d={...t};delete d.platz;return d};
const fpVon=(fachplaner,k)=>(fachplaner||[]).find(f=>s(f?.kuerzel).trim()===k)||null;
const beteiligt=f=>ja(f?.beauftragt)||ja(f?.erforderlich);
// Was ein Block beim Anlegen enthält. ctx: {projekt:{number,name}, leitung, heute, termine:{M00,M02}, fachplaner:[daten]}.
function blockVorlage(art,id,ctx={}){
  const b=block(art,id);if(!b)return [];
  const p=ctx.projekt||{},fp=Array.isArray(ctx.fachplaner)?ctx.fachplaner:[],heute=ctx.heute||heuteIso(),t=ctx.termine||{};
  const leitung=s(ctx.leitung).trim(),pname=[s(p.number).trim(),s(p.name).trim()].filter(Boolean).join(' · ');
  const mit=(d)=>Object.fromEntries(Object.entries({block:id,...d}).filter(([,v])=>v!==''&&v!==undefined&&v!==null));
  if(EINZELN.has(b.typ)){
    // titel: Name des Abschnitts; die Projekt-Ereignisse nennen die Zeile danach.
    const v={titel:b.titel||''};
    if(art==='projektstartvermerk'&&id==='kopf')Object.assign(v,{projekt:s(p.name).trim(),projektnummer:s(p.number).trim(),verfasser:leitung,datum:heute,
      ablage:'05_Protokolle und Office · Schreibtisch des Projekts'});
    if(art==='projektstartvermerk'&&id==='m00'&&t.M00)v.datum_ort=datumLang(t.M00);
    if(art==='kickoff'&&id==='einladung'){
      const eingeladen=fp.filter(f=>ja(f.beauftragt)&&s(f.kuerzel).trim()&&s(f.kuerzel).trim()!=='–').map(f=>s(f.kuerzel).trim()+(s(f.buero).trim()?': '+s(f.buero).trim():'')).join(' · ');
      Object.assign(v,{projekt:pname,termin:t.M02?datumLang(t.M02):'',einladende:leitung,eingeladen});
    }
    if(art==='kickoff'&&id==='protokoll')Object.assign(v,{projekt:pname,datum_ort:t.M02?datumLang(t.M02):''});
    if(art==='kickoff'&&id==='schluss')Object.assign(v,{einwaende:'Einwände gegen dieses Protokoll bitte innerhalb von 5 Arbeitstagen in Textform. Danach gelten das Protokoll und die Schnittstellenliste v1 als abgestimmt.',
      anlagen:'Schnittstellenliste v1 · beantwortete Rückfragenliste · Terminplan LPH 3 (Stand '+datumLang(heute)+')'});
    return [mit(v)];
  }
  const reihen=(b.zeilen||[]).map(z=>{
    const d=ohnePlatz(z);
    if(b.typ==='haken')d[b.feld]='';
    if(art==='projektstartvermerk'&&id==='fachplaner'){
      const f=fpVon(fp,d.kuerzel);
      if(f){d.buero=s(f.buero).trim();d.lph=s(f.lph).trim();
        if(ja(f.beauftragt))d.beauftragt='ja';else if(s(f.beauftragt).trim()==='nein')d.beauftragt='nein';else if(s(f.beauftragt).trim()==='angefragt')d.bemerkung='angefragt'}
    }
    if(art==='projektstartvermerk'&&id==='parameter'&&d.code==='P-DIS'){
      const dis=fp.filter(beteiligt).map(f=>s(f.kuerzel).trim()).filter(k=>k&&k!=='–');
      if(dis.length)d.festlegung=[...new Set(dis)].join(', ');
    }
    if(art==='projektstartvermerk'&&id==='parameter'&&d.code==='P-FPL'){
      const noetig=fp.filter(f=>ja(f.erforderlich));
      if(noetig.length)d.festlegung=noetig.every(f=>ja(f.beauftragt))?'ja':'nein';
    }
    if(art==='projektstartvermerk'&&id==='rollen'&&d.thema==='Projektleitung'&&leitung)d.person=leitung;
    if(art==='kickoff'&&id==='teilnehmer'){
      if(d.kuerzel==='ARCH'&&leitung)d.name=leitung;
      const f=fpVon(fp,d.kuerzel);if(f&&s(f.buero).trim())d.firma=s(f.buero).trim();
    }
    return mit(d);
  });
  // Fachplaner des Projekts, die die Vorlage nicht nennt (z. B. Förderanlagen), wenn sie beteiligt sind.
  if(art==='projektstartvermerk'&&id==='fachplaner'){
    const da=new Set((b.zeilen||[]).map(z=>z.kuerzel));
    for(const f of fp.filter(beteiligt)){
      const k=s(f.kuerzel).trim();if(!k||k==='–'||da.has(k))continue;da.add(k);
      const dn=s(f.disziplin).trim();
      reihen.push(mit({kuerzel:k,disziplin:!dn?k:dn.includes('(')?dn:dn+' ('+k+')',buero:s(f.buero).trim(),lph:s(f.lph).trim(),
        beauftragt:ja(f.beauftragt)?'ja':s(f.beauftragt).trim()==='nein'?'nein':'',bemerkung:s(f.beauftragt).trim()==='angefragt'?'angefragt':''}));
    }
  }
  return reihen;
}
const vorlage=(art,ctx={})=>gespeichert(art).flatMap(b=>blockVorlage(art,b.id,ctx));

// ---------- Zählen ----------
const plural=(n,e,m)=>n+' '+(n===1?e:m);
function zaehle(art,zeilen){
  const z=id=>zeilenVon(zeilen,id);
  const anz=(id,f)=>z(id).filter(x=>f(x.daten)).length;
  if(art==='projektstartvermerk')return {gesamt:(zeilen||[]).length,grundlagen:z('grundlagen').length,bestaetigt:anz('grundlagen',d=>ja(d.bestaetigt)),
    grundleistungen:z('grundleistungen').length,beauftragt:anz('grundleistungen',d=>ja(d.beauftragt)),
    fachplaner:z('fachplaner').length,fachplanerBeauftragt:anz('fachplaner',d=>ja(d.beauftragt)),offene:z('offene').length,
    nachher:z('nachher').length,erledigt:anz('nachher',d=>ja(d.erledigt))};
  if(art==='kickoff'){
    const e=z('einladung')[0]?.daten||{};
    return {gesamt:(zeilen||[]).length,termin:s(e.termin).trim(),teilnehmer:z('teilnehmer').length,anwesend:anz('teilnehmer',d=>ja(d.anwesend)),
      rueckfragen:z('rueckfragen').length,festlegungen:['top1','top2','top8','top10'].reduce((n,id)=>n+z(id).length,0),
      nachher:z('nachher').length,erledigt:anz('nachher',d=>ja(d.erledigt))};
  }
  return {gesamt:(zeilen||[]).length};
}
function zusammenfassung(art,zeilen){
  const n=zaehle(art,zeilen);
  if(!n.gesamt)return '';
  if(art==='projektstartvermerk')return [n.bestaetigt+' von '+n.grundlagen+' Grundlagen bestätigt',plural(n.fachplanerBeauftragt,'Fachplaner beauftragt','Fachplaner beauftragt'),
    n.offene?plural(n.offene,'offener Punkt','offene Punkte'):'','nach dem Vermerk '+n.erledigt+' von '+n.nachher+' erledigt'].filter(Boolean).join(' · ');
  if(art==='kickoff')return [n.termin?'Termin '+n.termin:'Termin offen',n.anwesend+' von '+n.teilnehmer+' anwesend',n.festlegungen?plural(n.festlegungen,'Festlegung','Festlegungen'):'',
    n.rueckfragen?plural(n.rueckfragen,'Rückfrage','Rückfragen'):'','nach dem Kick-off '+n.erledigt+' von '+n.nachher+' erledigt'].filter(Boolean).join(' · ');
  return '';
}
// Kurzname einer Zeile für Überschriften und Meldungen («1.4», «TWP», «Wirtschaftlichkeitsberechnung»).
function nummer(art,daten,nr){
  const d=daten||{};
  const b=block(art,d.block);
  if(b&&EINZELN.has(b.typ))return b.titel||'Angaben';
  return s(d.code).trim()||s(d.disziplin).trim()||kurz(d.thema||d.ergebnis||d.frage||d.dateiformat,40)||('Nr '+(nr||''));
}

// ---------- Ausgabe (Word, PDF) ----------
const haken=v=>ja(v)?'☒':'☐';
const janein=v=>(s(v).trim()==='ja'?'☒':'☐')+' ja  '+(s(v).trim()==='nein'?'☒':'☐')+' nein';
function zellText(x,d){
  const v=d?.[x.key];
  if(x.typ==='haken')return haken(v);
  if(x.typ==='janein')return janein(v);
  if(x.typ==='datum')return datumLang(v)||s(v);
  if(x.key==='thema'&&s(d?.pruefpunkt).trim())return s(v)+' ('+s(d.pruefpunkt).trim()+')';
  return s(v);
}
// Blöcke für TBA_PROJEKTDOKUMENTE_EXPORT.docx und die Druckfassung. teil: 'A' (Einladung) oder 'B' (Protokoll) beim
// Kick-off, sonst das ganze Dokument.
function ausgabe(art,zeilen,{projekt={},teil='',heute=heuteIso()}={}){
  const doc=DOKUMENTE[art];if(!doc)return null;
  const nur=teil&&TEILE[teil]?teil:'';
  const pname=[s(projekt.number).trim(),s(projekt.name).trim()].filter(Boolean).join(' · ');
  const titel=doc.titel+(nur?' · '+TEILE[nur]:'');
  const out=[{typ:'titel',text:titel},{typ:'unter',text:[pname,nur&&doc.untertitelTeil?.[nur]||doc.untertitel].filter(Boolean).join(' · ')}];
  for(const b of bloecke(art)){
    if(nur&&b.teil!==nur)continue;
    if(b.typ==='hinweis')continue;
    if(b.typ==='h1'){if(nur&&b.teilKopf)continue;out.push({typ:'h1',text:b.text,seitenumbruch:!!b.seitenumbruch&&!nur});continue}
    if(b.typ==='h2'||b.typ==='text'||b.typ==='klein'){out.push({typ:b.typ,text:b.text});continue}
    if(b.typ==='fundstellen'){out.push({typ:'h2',text:'Fundstellen'});for(const [t,u] of b.liste)out.push({typ:'klein',text:t+' – '+u});out.push({typ:'klein',text:STAND});continue}
    const reihen=zeilenVon(zeilen,b.id);
    if(b.typ==='felder'){const d=reihen[0]?.daten||{};out.push({typ:'felder',zeilen:b.felder.map(([k,l,,t])=>[l,t==='datum'?datumLang(d[k])||s(d[k]):s(d[k])])});continue}
    if(b.typ==='absatz'){const d=reihen[0]?.daten||{};for(const [k,l] of b.felder){const v=s(d[k]).trim();if(v)out.push({typ:'text',text:(l?l+': ':'')+v})}continue}
    if(b.typ==='haken'){for(const z of reihen)out.push({typ:'text',text:haken(z.daten[b.feld])+'  '+s(z.daten.thema)});if(!reihen.length&&b.leer)out.push({typ:'klein',text:b.leer});continue}
    if(b.typ==='liste'){for(const z of reihen)out.push({typ:'text',text:'•  '+s(z.daten.thema)});continue}
    if(b.typ==='tabelle'){
      if(!reihen.length){if(b.leer)out.push({typ:'klein',text:b.leer});continue}
      const gi=Math.max(0,b.spalten.findIndex(x=>x.key==='thema'));
      const zeilenText=[];let gruppe='';
      for(const z of reihen){
        const g=s(z.daten.gruppe).trim();
        if(g&&g!==gruppe)zeilenText.push(b.spalten.map((_,i)=>i===gi?g:''));
        gruppe=g;
        zeilenText.push(b.spalten.map(x=>zellText(x,z.daten)));
      }
      out.push({typ:'tabelle',kopf:b.spalten.map(x=>x.kopf),zeilen:zeilenText,breiten:b.spalten.map(x=>x.breite)});
    }
  }
  const stand=datumLang(heute);
  return {titel,bloecke:out,fusszeile:[pname,doc.kurz+(nur?' · '+TEILE[nur]:''),'Stand '+stand].filter(Boolean).join(' · '),
    datei:[s(projekt.number).trim()||'Projekt',doc.datei+(nur?'_'+TEILE[nur]:''),heute].join('_')};
}

// ---------- Kick-off und Listen ----------
// Lieferumfang (TOP 3) ↔ Eingang der Beiträge: welche Felder der Liste «Eingang» sich ändern (nur, was im Protokoll steht
// und dort anders ist), und welche Zeilen der Liste fehlen.
const EINGANG_FELDER=['umfang01','umfang_end'];
function eingangAbgleich(kickoffZeilen,eingangZeilen){
  const out=[];
  for(const z of zeilenVon(kickoffZeilen,'lieferumfang')){
    const k=kuerzelVon(z.daten.disziplin);if(!k)continue;
    const e=(eingangZeilen||[]).find(x=>s(x?.daten?.disziplin).trim().toUpperCase()===k)||null;
    const patch={};
    for(const f of EINGANG_FELDER){const v=s(z.daten[f]).trim();if(v&&v!==s(e?.daten?.[f]).trim())patch[f]=v}
    if(Object.keys(patch).length)out.push({disziplin:k,zeile:e,patch});
  }
  return out;
}
// Was die Liste «Eingang» schon zum Lieferumfang einer Disziplin sagt (grau im Protokoll, solange dort nichts steht).
function ausEingang(daten,eingangZeilen,key){
  if(daten?.block!=='lieferumfang'||!EINGANG_FELDER.includes(key))return '';
  const k=kuerzelVon(daten.disziplin);if(!k)return '';
  const e=(eingangZeilen||[]).find(x=>s(x?.daten?.disziplin).trim().toUpperCase()===k);
  return s(e?.daten?.[key]).trim();
}
// Rückfragen (TOP 6) → Fragenliste: Antwort und wer, je Frage mit diesem Code.
function fragenAbgleich(kickoffZeilen,fragenZeilen){
  const out=[];
  for(const z of zeilenVon(kickoffZeilen,'rueckfragen')){
    const code=s(z.daten.frage).trim().toUpperCase();if(!code)continue;
    const f=(fragenZeilen||[]).find(x=>s(x?.daten?.code).trim().toUpperCase()===code);if(!f)continue;
    const patch={};
    const a=s(z.daten.antwort).trim(),w=s(z.daten.wer).trim();
    if(a&&a!==s(f.daten.antwort).trim())patch.antwort=a;
    if(w&&w!==s(f.daten.beantwortet_von).trim())patch.beantwortet_von=w;
    if(Object.keys(patch).length)out.push({code,zeile:f,patch});
  }
  return out;
}

return Object.freeze({ARTEN,DOKUMENTE,TEILE,BLOECKE,STAND,bloecke,block,gespeichert,spalten,spalte,feldName,vorlageZeile,platzhalter,zeilenVon,
  naechsterCode,neuFeld,kuerzelVon,neueZeile,fehlend,blockVorlage,vorlage,zaehle,zusammenfassung,nummer,haken,janein,zellText,ausgabe,
  eingangAbgleich,ausEingang,fragenAbgleich});
});
