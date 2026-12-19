// TBA Office · Aufgabenbibliothek LPH 6 und 7 (Muster-Planner) v0.1 (19.12.2026, Claude; Gari: «Empieza a construir
// todo lo que propones para el LPH6 y LPH7. Como Tools … solo Muster Tools»). Quelle der Bibliothek: aus dieser Datei
// entsteht app/data/muster-planner-lph67-v0.1.json (node scripts/lph67-bibliothek/bibliothek.mjs <ziel.json>), nie von
// Hand. Hinweise: docs/LPH67-AUFGABENBIBLIOTHEK.md.
//
// Jeder Bucket ist ein Schritt der Vergabe, jede Karte eine Aufgabe des Büros mit Prüfpunkten. Die Karten gelten je
// Vergabeeinheit (VE) des Vergabeterminplans, die Grundlagen einmal je Projekt. «schritte» nennt die Vorgänge des
// Vergabeterminplans (Feld schritt in vergabe.js), an denen die Karte arbeitet. Prüfpunkte sind Arbeitshilfen des
// Büros, keine Rechtsberatung; Hinweise auf die VOB/A gelten verbindlich nur für öffentliche Auftraggeber.

const JE_VE='je Vergabeeinheit';
const karte=(id,titel,{ergebnis,pruef,schritte,hoai=[],basis,scope=JE_VE,owner='Mitarbeiter/in Architektur',review='Projektleitung',fertig}={})=>
  ({id,title:titel,result:ergebnis,checks:pruef,schritte,hoai,basis,scope,owner,review,doneWhen:fertig});

export const SCHRITTE_GRUNDLAGEN=['terminplan','strategie','vertrag','abstimmung','strategie_freigabe'];
// Wie die Vorgänge im Muster-Vergabeterminplan heißen: die Grundlagen mit ihrem PSP, die übrigen je Vergabeeinheit.
const PSP_TEXT={terminplan:'00.01',strategie:'00.02',vertrag:'00.03',abstimmung:'00.04',strategie_freigabe:'00.05',
  lv:'je VE: Leistungsverzeichnis',koordination:'je VE: LV der Fachplanung prüfen',kosten:'je VE: LV bepreisen, Kostenkontrolle, Vergabeunterlagen',
  freigabe:'je VE: Freigabe',versand:'je VE: Versand',angebotsfrist:'je VE: Angebotsfrist',angebotsabgabe:'je VE: Angebotsabgabe',
  wertung:'je VE: Prüfen und werten',vorschlag:'je VE: Vergabevorschlag',vergabeentscheidung:'je VE: Vergabeentscheidung',auftrag:'je VE: Auftrag'};

export const BUCKETS=[
  {id:'S1',title:'Grundlagen der Vergabe',gate:'Vergabeterminplan 00 · bis zur Freigabe der Vergabestrategie',
    summary:'Einmal je Projekt: Vergabeterminplan aus dem Bauzeitenplan, Vergabeeinheiten, Vergabeart und Bieterkreis, Vertragsbedingungen und Vorbemerkungen; Abschluss mit der Freigabe der Bauherrschaft.',
    tasks:[
      karte('L6.VTP.1','Vergabeterminplan aufstellen',{schritte:['terminplan'],hoai:['6 a'],owner:'Projektleitung',review:'Bauherrschaft',
        ergebnis:'Vergabeterminplan aus dem Bauzeitenplan, mit der Bauherrschaft abgestimmt',
        basis:'HOAI Anlage 10.1, LPH 6 a. Office: Vergabeterminplan (vergabe.js) aus dem Bauzeitenplan des Projekts; Prüfungen und Vergabeübersicht in der Leiste.',
        scope:'einmal je Projekt, fortschreiben bei jeder Änderung des Bauzeitenplans',
        fertig:'Plan steht im Office und ist mit der Bauherrschaft abgestimmt.',
        pruef:[
          'Bauzeitenplan des Projekts liegt vor; Baubeginn und Bedarf je Gewerk übernommen',
          'Vergabeeinheiten festgelegt und jedem Bedarf zugeordnet; keine Leistung ohne Vergabeeinheit',
          'Entscheidungen der Bauherrschaft (Bemusterung) vor dem Bepreisen des jeweiligen LV eingeplant',
          'Angebotsfrist je Einheit mindestens zehn Kalendertage; Weihnachten und August berücksichtigt',
          'Auftrag innerhalb der Bindefrist eingeplant; Bindefrist je Einheit als Kalendertag festgelegt',
          'Puffer zwischen Auftrag und Bedarf; Einheiten mit langer Lieferzeit (Fenster, Aufzug, Schreiner) früh',
          'Termine der Leistungsverzeichnisse der Fachplanung mit ihr abgestimmt',
          'Spitzen in der LV-Erstellung mit der Kapazität des Büros abgeglichen',
          'Plan mit der Bauherrschaft abgestimmt; Fortschreibung bei Änderungen des Bauzeitenplans vereinbart'
        ]}),
      karte('L6.STR.1','Vergabestrategie vorschlagen',{schritte:['strategie','abstimmung','strategie_freigabe'],hoai:['6 a','6 f'],owner:'Projektleitung',review:'Bauherrschaft',
        ergebnis:'Vorschlag zu Vergabeeinheiten, Vergabeart und Bieterkreis, von der Bauherrschaft freigegeben',
        basis:'HOAI Anlage 10.1, LPH 6. Private Bauherren sind frei in der Vergabeart; mit Fördermitteln oder als öffentlicher Auftraggeber gilt das Vergaberecht (VOB/A).',
        scope:'einmal je Projekt',fertig:'Freigabe der Bauherrschaft in Textform liegt vor.',
        pruef:[
          'Vergabeeinheiten: Einzelvergabe nach Gewerken oder Pakete; Schnittstellen zwischen den Einheiten benannt',
          'Vergabeart je Einheit; bei Fördermitteln oder öffentlichem Auftraggeber das Vergaberecht geklärt',
          'Bieterkreis je Einheit mit mindestens drei geeigneten Firmen; Vorschläge der Bauherrschaft aufgenommen',
          'Eignung der Bieter: Referenzen, Kapazität im geplanten Zeitraum, Nachweise und Versicherung',
          'Nebenangebote zugelassen oder ausgeschlossen; Leitfabrikate mit «oder gleichwertig» und Kriterien',
          'Form der Angebote: GAEB-Datei (X84) und unterschriebenes Angebotsschreiben; Weg der Abgabe',
          'Termine je Einheit aus dem Vergabeterminplan übernommen',
          'Freigabe der Bauherrschaft in Textform eingeholt'
        ]}),
      karte('L6.VTB.1','Vertragsbedingungen und Vorbemerkungen aufstellen',{schritte:['vertrag','abstimmung'],hoai:['6 f'],owner:'Projektleitung',review:'Bauherrschaft',
        ergebnis:'Vertragsbedingungen und Allgemeine Vorbemerkungen für alle Leistungsverzeichnisse, mit der Bauherrschaft abgestimmt',
        basis:'HOAI Anlage 10.1, LPH 6 f (Vergabeunterlagen). Vertragsgrundlagen mit einer Privatperson (etwa die Vereinbarung der VOB/B) im Einzelfall rechtlich prüfen lassen.',
        scope:'einmal je Projekt',fertig:'Ein Satz Vertragsbedingungen und Vorbemerkungen gilt für alle Einheiten.',
        pruef:[
          'Vertragsgrundlagen und ihre Reihenfolge festgelegt; Vereinbarungen mit einer Privatperson rechtlich prüfen lassen',
          'Ausführungsfristen und Zwischentermine aus dem Bauzeitenplan; Vertragsstrafe nur nach rechtlicher Prüfung',
          'Sicherheiten für Vertragserfüllung und Mängelansprüche: Höhe, Form, Rückgabe',
          'Abrechnung: Aufmaß nach den ATV der VOB/C, Pauschalen, Stundenlohnarbeiten nur nach Anordnung',
          'Baustelleneinrichtung, Gerüst, Baustrom und Bauwasser, Entsorgung, Reinigung: wer stellt, wer zahlt',
          'Zahlungsplan, Abschlagsrechnungen, Schlussrechnung und Skonto',
          'Versicherungen der Firmen; Nachunternehmer nur mit Zustimmung',
          'Allgemeine Vorbemerkungen einheitlich für alle Leistungsverzeichnisse: Planstand, Bemusterung, Muster, Dokumentation'
        ]})
    ]},
  {id:'S2',title:'Leistungsverzeichnis',gate:'Vergabeterminplan je VE · Leistungsverzeichnis erstellen',
    summary:'Je Vergabeeinheit: Mengen aus der Ausführungsplanung, eindeutige Leistungsbeschreibung, Schnittstellen zu den anderen Einheiten; bei Heizung, Lüftung, Sanitär und Elektro das LV der Fachplanung prüfen.',
    tasks:[
      karte('L6.MEN.1','Mengen ermitteln',{schritte:['lv'],hoai:['6 b'],
        ergebnis:'Nachvollziehbare Mengen je Position aus dem Planstand der Ausführungsplanung',
        basis:'HOAI Anlage 10.1, LPH 6 b: Mengen auf der Grundlage der Ausführungsplanung, mit den Beiträgen der Fachplanung. Office: Mengen aus Archicad wie in der Kostenberechnung.',
        fertig:'Jede Position hat eine Menge mit Herkunft.',
        pruef:[
          'Planstand der Ausführungsplanung je Einheit festgehalten (Planliste, Index)',
          'Mengen aus Modell oder Plan nachvollziehbar ermittelt (Auswertung, Aufmaßskizze)',
          'Abrechnungsregeln der ATV (VOB/C) beachtet: Übermessungen, Abzüge, Einheiten',
          'Beiträge der Fachplanung übernommen (etwa Bewehrung aus der Tragwerksplanung)',
          'Mengen gegen die Kostenberechnung plausibilisiert; große Abweichungen begründet',
          'Unsichere Mengen gekennzeichnet'
        ]}),
      karte('L6.LVB.1','Leistung beschreiben',{schritte:['lv'],hoai:['6 b'],
        ergebnis:'Leistungsverzeichnis mit eindeutiger, vollständiger Leistungsbeschreibung',
        basis:'HOAI Anlage 10.1, LPH 6 b. Leitlinie: Die Leistung so beschreiben, dass alle Bieter sie gleich verstehen und ohne umfangreiche Vorarbeiten kalkulieren können (vgl. VOB/A § 7). Office: LV-Editor (folgt).',
        fertig:'LV im Vier-Augen-Prinzip geprüft.',
        pruef:[
          'Leistung eindeutig und vollständig beschrieben, so dass alle Bieter gleich kalkulieren können',
          'Gliederung nach Titeln und Ordnungszahlen; Einheit und Menge je Position',
          'Entscheidungen der Bauherrschaft eingearbeitet; sonst Leitfabrikat «oder gleichwertig» mit Kriterien',
          'Nebenleistungen und Besondere Leistungen nach den ATV unterschieden; Besondere Leistungen als eigene Positionen',
          'Bedarfs- und Wahlpositionen sparsam und gekennzeichnet',
          'Technische Vorbemerkungen je Gewerk; Normen benannt, nicht abgeschrieben',
          'Keine Position, die zu Mischkalkulation einlädt (etwa unklare Pauschalen)',
          'Einheiten, Summenstruktur und Texte im Vier-Augen-Prinzip geprüft'
        ]}),
      karte('L6.SST.1','Schnittstellen abstimmen',{schritte:['lv','koordination'],hoai:['6 c'],
        ergebnis:'Schnittstellenliste je Einheit; jede Leistung genau einmal ausgeschrieben',
        basis:'HOAI Anlage 10.1, LPH 6 c: Abstimmen und Koordinieren der Schnittstellen zu den Leistungsbeschreibungen der Fachplanung.',
        fertig:'Keine Leistung fehlt, keine ist doppelt.',
        pruef:[
          'Schnittstellenliste je Einheit: wer liefert, wer montiert, wer schließt an',
          'Angrenzende Einheiten abgeglichen (etwa Fenster, Sonnenschutz, Putz und Spengler)',
          'Leistungen für mehrere Gewerke nur einmal ausgeschrieben (Gerüst, Baustrom, Entsorgung, Reinigung)',
          'Durchbrüche, Schlitze und Aussparungen eindeutig zugeordnet',
          'Termine und Vorleistungen aus dem Bauzeitenplan in den Vorbemerkungen'
        ]}),
      karte('L6.FPL.1','LV der Fachplanung prüfen',{schritte:['koordination'],hoai:['6 c','7 a'],owner:'Projektleitung',review:'Projektleitung',
        ergebnis:'Geprüftes LV der Fachplanung mit den Vorbemerkungen und Vertragsbedingungen des Büros',
        basis:'HOAI Anlage 10.1, LPH 6 c und LPH 7 a: Koordinieren der Vergaben der Fachplaner.',
        scope:'nur Einheiten mit LV der Fachplanung (im Muster Heizung, Lüftung, Sanitär und Elektro)',
        fertig:'Rückmeldung an die Fachplanung, LV versandbereit.',
        pruef:[
          'LV der Fachplanung termingerecht eingegangen (Vergabeterminplan)',
          'Vorbemerkungen und Vertragsbedingungen des Büros übernommen',
          'Schnittstellen zu Rohbau, Trockenbau, Estrich und den anderen Fachplanungen geprüft',
          'Entscheidungen der Bauherrschaft enthalten (Sanitärobjekte, Schalterprogramm, Leuchten)',
          'Kostenkontrolle der Fachplanung liegt vor (bepreistes LV gegen Kostenberechnung)',
          'Format für den Preisspiegel: GAEB-Datei und PDF'
        ]})
    ]},
  {id:'S3',title:'Kostenkontrolle und Vergabeunterlagen',gate:'Vergabeterminplan je VE · LV bepreisen, Kostenkontrolle, Vergabeunterlagen; Freigabe',
    summary:'Je Vergabeeinheit: LV bepreisen, mit der Kostenberechnung vergleichen, Vergabeunterlagen zusammenstellen; Abschluss mit der Freigabe der Bauherrschaft vor dem Versand.',
    tasks:[
      karte('L6.BEP.1','LV bepreisen',{schritte:['kosten'],hoai:['6 d'],
        ergebnis:'Vom Büro bepreistes LV als Bezug für Kostenkontrolle und Preisspiegel',
        basis:'HOAI Anlage 10.1, LPH 6 d: Ermitteln der Kosten auf der Grundlage vom Planer bepreister Leistungsverzeichnisse. Office: Preise aus dem Datenpool und den Kostenvergleichen früherer Projekte.',
        fertig:'Jede Position hat einen Preis mit Herkunft.',
        pruef:[
          'Einheitspreise mit Herkunft: Kostenvergleiche früherer Projekte, Datenpool, Baupreisindex mit Stand',
          'Positionen ohne belastbaren Preis gekennzeichnet; keine Nullpreise',
          'Summe je Titel und Einheit, netto und brutto',
          'Bepreistes LV gespeichert; es geht nicht an die Bieter'
        ]}),
      karte('L6.KKO.1','Kostenkontrolle',{schritte:['kosten'],hoai:['6 e'],owner:'Projektleitung',
        ergebnis:'Vergleich bepreistes LV mit der Kostenberechnung je Kostengruppe, Abweichungen begründet',
        basis:'HOAI Anlage 10.1, LPH 6 e: Kostenkontrolle durch Vergleich der vom Planer bepreisten Leistungsverzeichnisse mit der Kostenberechnung. Office: Kostenberechnung des Projekts.',
        fertig:'Bauherrschaft kennt den Kostenstand vor dem Versand.',
        pruef:[
          'Bepreistes LV mit der Kostenberechnung je Kostengruppe verglichen',
          'Abweichungen begründet (Menge, Standard, Markt)',
          'Mehrkosten vor dem Versand der Bauherrschaft mitgeteilt; Einsparvorschläge mit ihren Folgen',
          'Kostenstand des Projekts fortgeschrieben'
        ]}),
      karte('L6.VGU.1','Vergabeunterlagen zusammenstellen',{schritte:['kosten'],hoai:['6 f'],
        ergebnis:'Vollständige, widerspruchsfreie Vergabeunterlagen je Einheit',
        basis:'HOAI Anlage 10.1, LPH 6 f: Zusammenstellen der Vergabeunterlagen für alle Leistungsbereiche. Office: Bürovorlagen der LPH 6 und 7 (folgen).',
        fertig:'Unterlagen im Vier-Augen-Prinzip geprüft, Bieterliste vollständig.',
        pruef:[
          'Aufforderung zur Angebotsabgabe: Termin und Form der Abgabe, Bindefrist als Kalendertag, Ansprechpartner',
          'Bewerbungsbedingungen: Nebenangebote, Fragen nur in Textform, Festpreise',
          'LV als GAEB-Datei (X83) und PDF; Pläne und Details mit Planstand; Ergebnisse der Bemusterung',
          'Vertragsbedingungen, Vorbemerkungen und Formblätter (Angebotsschreiben, Nachunternehmer, Erklärungen) beigefügt',
          'Bieterliste mit Kontakten; Weg des Versands festgelegt',
          'Unterlagen vollständig und widerspruchsfrei (Vier-Augen-Prinzip)'
        ]}),
      karte('L6.FRG.1','Freigabe durch die Bauherrschaft einholen',{schritte:['freigabe'],owner:'Projektleitung',review:'Bauherrschaft',
        ergebnis:'Freigabe der Vergabeunterlagen, der Bieterliste und des Kostenstands in Textform',
        basis:'Keine eigene Grundleistung; Voraussetzung für den Versand. Die Bauherrschaft entscheidet über Bieterkreis und Kosten.',
        fertig:'Freigabe dokumentiert, Versand kann erfolgen.',
        pruef:[
          'Bauherrschaft hat Vergabeunterlagen, Bieterliste und Kostenstand mit einer Frist zur Freigabe erhalten',
          'Anmerkungen eingearbeitet; Freigabe in Textform dokumentiert',
          'Versandtermin laut Vergabeterminplan gehalten'
        ]})
    ]},
  {id:'S4',title:'Angebotsphase',gate:'Vergabeterminplan je VE · Versand, Angebotsfrist, Angebotsabgabe',
    summary:'Je Vergabeeinheit: Unterlagen an alle Bieter gleichzeitig, Fragen für alle beantwortet, Angebote mit Eingang dokumentiert und zu zweit geöffnet.',
    tasks:[
      karte('L7.VER.1','Vergabeunterlagen versenden',{schritte:['versand'],hoai:['7 b'],
        ergebnis:'Versand an alle Bieter am selben Tag, dokumentiert',
        basis:'HOAI Anlage 10.1, LPH 7 b: Einholen von Angeboten. VOB/A § 10: Angebotsfrist auch bei Dringlichkeit nicht unter zehn Kalendertagen (für private Bauherren ein Richtwert).',
        fertig:'Alle Bieter haben die Unterlagen; Teilnahme bestätigt.',
        pruef:[
          'Alle Bieter am selben Tag mit denselben Unterlagen; Versand dokumentiert (Datum, Empfänger)',
          'Eingang und Teilnahme der Bieter bestätigt; Absagen früh nachbesetzt',
          'Angebotsfrist mindestens zehn Kalendertage; über Feiertage und im August länger'
        ]}),
      karte('L7.FRA.1','Bieterfragen beantworten',{schritte:['angebotsfrist'],hoai:['7 b'],
        ergebnis:'Gleiche Information für alle Bieter, dokumentiert',
        basis:'HOAI Anlage 10.1, LPH 7 b. Gleichbehandlung der Bieter: Antworten und Änderungen gehen an alle.',
        fertig:'Alle Fragen vor dem Ende der Angebotsfrist beantwortet.',
        pruef:[
          'Fragen nur in Textform; Antworten an alle Bieter gleichzeitig, ohne den Fragesteller zu nennen',
          'Änderungen der Unterlagen allen Bietern mitgeteilt; bei wesentlichen Änderungen die Frist verlängert',
          'Fragen und Antworten für die Dokumentation gesammelt'
        ]}),
      karte('L7.ERF.1','Angebote annehmen und öffnen',{schritte:['angebotsabgabe'],hoai:['7 b'],
        ergebnis:'Niederschrift der Öffnung mit Bietern und Angebotssummen',
        basis:'HOAI Anlage 10.1, LPH 7 b. Bei privaten Bauherren kein förmlicher Eröffnungstermin vorgeschrieben; die Öffnung zu zweit schützt das Büro.',
        fertig:'Alle Angebote mit Eingang erfasst, Original abgelegt.',
        pruef:[
          'Eingang jedes Angebots mit Datum und Uhrzeit; verspätete Angebote gekennzeichnet',
          'Öffnung zu zweit; Niederschrift mit Bietern und Angebotssummen',
          'Angebote unverändert abgelegt; Arbeitskopie für die Prüfung'
        ]})
    ]},
  {id:'S5',title:'Prüfen und werten',gate:'Vergabeterminplan je VE · Angebote prüfen und werten, Preisspiegel, Bietergespräche',
    summary:'Je Vergabeeinheit: formal und rechnerisch prüfen, Preisspiegel je Position mit dem bepreisten LV, technisch und wirtschaftlich werten, Bietergespräche führen.',
    tasks:[
      karte('L7.FOP.1','Angebote formal prüfen',{schritte:['wertung'],hoai:['7 c'],
        ergebnis:'Liste der vollständigen Angebote mit offenen Punkten je Bieter',
        basis:'HOAI Anlage 10.1, LPH 7 c: Prüfen und Werten der Angebote.',
        fertig:'Je Angebot steht fest, ob es gewertet wird.',
        pruef:[
          'Angebotsschreiben unterschrieben, alle Preise eingetragen, geforderte Erklärungen und Nachweise vorhanden',
          'Änderungen oder Vorbehalte an den Vergabeunterlagen erkannt und geklärt',
          'Nebenangebote getrennt erfasst'
        ]}),
      karte('L7.REP.1','Angebote rechnerisch prüfen',{schritte:['wertung'],hoai:['7 c'],
        ergebnis:'Geprüfte Angebotssumme je Bieter',
        basis:'HOAI Anlage 10.1, LPH 7 c. Bei Widerspruch zwischen Einheitspreis und Gesamtbetrag gilt der Einheitspreis (vgl. VOB/A § 16c).',
        fertig:'Jede Abweichung zur Angebotssumme ist dokumentiert.',
        pruef:[
          'Je Position Menge mal Einheitspreis gleich Gesamtbetrag nachgerechnet',
          'Summen je Titel und Gesamtsumme, Nachlässe und Skonto geprüft',
          'Abweichungen zur Angebotssumme dokumentiert (geprüfte Angebotssumme)'
        ]}),
      karte('L7.PRS.1','Preisspiegel je Position aufstellen',{schritte:['wertung'],hoai:['7 c'],
        ergebnis:'Preisspiegel nach Einzelpositionen mit dem bepreisten LV als Bezug und markierten Auffälligkeiten',
        basis:'HOAI Anlage 10.1, LPH 7 c: Aufstellen eines Preisspiegels nach Einzelpositionen oder Teilleistungen. Ein mischkalkuliertes Angebot nicht zu erkennen, kann das Büro haften lassen (etwa OLG Nürnberg, 1 U 970/07). Office: Kostenvergleich, Preisspiegel je Position (folgt).',
        fertig:'Rangfolge der Bieter steht, Auffälligkeiten sind geklärt.',
        pruef:[
          'Alle Bieter je Position nebeneinander, mit dem bepreisten LV als Bezug',
          'Auffällige Preise markiert: weit vom Median, Null- oder Minuspreise',
          'Mischkalkulation geprüft: hohe Preise bei Positionen mit Mengenmehrung, niedrige bei Mengenminderung',
          'Rangfolge nach geprüfter Angebotssumme; Nebenangebote getrennt gewertet'
        ]}),
      karte('L7.WER.1','Technisch und wirtschaftlich werten',{schritte:['wertung'],hoai:['7 c'],owner:'Projektleitung',
        ergebnis:'Wertung je Bieter: Fabrikate, Angemessenheit der Preise, Eignung, Termine',
        basis:'HOAI Anlage 10.1, LPH 7 c: Prüfen und Werten der Angebote einschließlich der Angemessenheit der Preise.',
        fertig:'Wertung schriftlich, Grundlage des Vorschlags.',
        pruef:[
          'Angebotene Fabrikate gegen Leitfabrikat und Kriterien geprüft; Gleichwertigkeit nachgewiesen',
          'Angemessenheit der Preise; ungewöhnlich niedrige Angebote aufgeklärt',
          'Eignung bestätigt: Kapazität im Bauzeitraum, Referenzen',
          'Termine der Bieter mit dem Bauzeitenplan abgeglichen'
        ]}),
      karte('L7.BGE.1','Bietergespräche führen',{schritte:['wertung'],hoai:['7 d'],owner:'Projektleitung',
        ergebnis:'Protokoll je Bietergespräch, vom Bieter bestätigt',
        basis:'HOAI Anlage 10.1, LPH 7 d: Führen von Bietergesprächen. Private Bauherren dürfen verhandeln; öffentliche Auftraggeber nach VOB/A nur aufklären, nicht über Preise verhandeln.',
        fertig:'Ergebnisse im Preisspiegel nachgeführt.',
        pruef:[
          'Gespräche mit den Bietern in der engeren Wahl; gleiche Fragen an alle',
          'Inhalt, Fabrikate, Termine und Preise aufgeklärt; verhandelt nur in Abstimmung mit der Bauherrschaft',
          'Ergebnis protokolliert und vom Bieter bestätigt',
          'Geänderte Angebote im Preisspiegel nachgeführt'
        ]})
    ]},
  {id:'S6',title:'Vergabevorschlag und Auftrag',gate:'Vergabeterminplan je VE · Vergabevorschlag, Vergabeentscheidung, Auftrag',
    summary:'Je Vergabeeinheit: Vorschlag mit Preisspiegel und Kostenvergleich, Dokumentation des Verfahrens, Vertragsunterlagen, Auftrag und Absagen; die Auftragssumme geht in den Kostenstand.',
    tasks:[
      karte('L7.VVS.1','Vergabevorschlag erstellen',{schritte:['vorschlag'],hoai:['7 e','7 g'],owner:'Projektleitung',review:'Bauherrschaft',
        ergebnis:'Vergabevorschlag mit Begründung, Preisspiegel und Vergleich mit bepreistem LV und Kostenberechnung',
        basis:'HOAI Anlage 10.1, LPH 7 e (Vergabevorschläge) und 7 g (Vergleich der Ausschreibungsergebnisse mit den bepreisten Leistungsverzeichnissen oder der Kostenberechnung).',
        fertig:'Vorschlag bei der Bauherrschaft, mit Frist zur Entscheidung.',
        pruef:[
          'Empfehlung mit Begründung: Preis, Qualität, Termine, Eignung',
          'Preisspiegel und geprüfte Angebotssummen beigefügt',
          'Vergleich mit dem bepreisten LV und der Kostenberechnung; Mehr- oder Minderkosten benannt',
          'Offene Punkte und Risiken für die Entscheidung der Bauherrschaft'
        ]}),
      karte('L7.DOK.1','Vergabeverfahren dokumentieren',{schritte:['vorschlag'],hoai:['7 e'],
        ergebnis:'Vergabevermerk je Einheit',
        basis:'HOAI Anlage 10.1, LPH 7 e: Dokumentation des Vergabeverfahrens.',
        fertig:'Vermerk und Unterlagen im Projekt abgelegt.',
        pruef:[
          'Vergabevermerk: Bieter, Fristen, Fragen, Öffnung, Prüfung, Wertung, Gespräche, Vorschlag',
          'Unterlagen im Projekt abgelegt (Desktop, Projektwissen)'
        ]}),
      karte('L7.VTU.1','Vertragsunterlagen zusammenstellen',{schritte:['vergabeentscheidung','auftrag'],hoai:['7 f'],
        ergebnis:'Vertragsunterlagen für den Auftrag: Auftragsschreiben oder Bauvertrag, LV in der Auftragsfassung',
        basis:'HOAI Anlage 10.1, LPH 7 f: Zusammenstellen der Vertragsunterlagen für alle Leistungsbereiche.',
        fertig:'Unterlagen vollständig, Bauherrschaft kann unterschreiben.',
        pruef:[
          'Auftragsschreiben oder Bauvertrag mit Auftragssumme, Vertragsgrundlagen und ihrer Reihenfolge',
          'LV in der Auftragsfassung (GAEB X86) mit den Ergebnissen der Bietergespräche',
          'Ausführungsfristen aus dem Bauzeitenplan, Sicherheiten und Zahlungsplan'
        ]}),
      karte('L7.AUF.1','Bei der Auftragserteilung mitwirken',{schritte:['vergabeentscheidung','auftrag'],hoai:['7 h'],owner:'Projektleitung',review:'Bauherrschaft',
        ergebnis:'Auftrag erteilt und bestätigt, Absagen versandt',
        basis:'HOAI Anlage 10.1, LPH 7 h: Mitwirken bei der Auftragserteilung. Den Auftrag erteilt die Bauherrschaft.',
        fertig:'Auftrag im Vergabeterminplan erledigt.',
        pruef:[
          'Vergabeentscheidung der Bauherrschaft in Textform',
          'Auftrag von der Bauherrschaft unterschrieben und an die Firma; Auftragsbestätigung eingegangen',
          'Absagen an die übrigen Bieter',
          'Auftrag im Vergabeterminplan erledigt; Firma in den Kontakten des Projekts'
        ]}),
      karte('L7.KAN.1','Kostenstand fortschreiben',{schritte:['auftrag'],hoai:['7 g'],owner:'Projektleitung',
        ergebnis:'Auftragssumme im Kostenstand des Projekts, Abweichung kommentiert',
        basis:'HOAI Anlage 10.1, LPH 7 g. Office: Kostenberechnung des Projekts und Datenpool des Büros.',
        fertig:'Bauherrschaft kennt den neuen Kostenstand.',
        pruef:[
          'Auftragssumme je Kostengruppe in den Kostenstand übernommen',
          'Abweichung zur Kostenberechnung kommentiert; Bauherrschaft informiert',
          'Einheitspreise für spätere Projekte in den Datenpool des Büros übernommen'
        ]})
    ]}
];

const GRUNDLEISTUNGEN=['6 a','6 b','6 c','6 d','6 e','6 f','7 a','7 b','7 c','7 d','7 e','7 f','7 g','7 h'];

// Prüfungen der Bibliothek; build wirft, wenn eine scheitert.
export function pruefen(buckets,{schritteVergabe=[]}={}){
  const out=[],codes=new Set();
  const ok=(check,result,detail)=>out.push({check,result:result?'OK':'FEHLER',detail});
  const alle=buckets.flatMap(b=>b.tasks);
  const formgerecht=alle.every(t=>/^L[67]\.[A-Z]{3}\.\d$/.test(t.id));
  ok('Codes formgerecht (L6 oder L7, Objekt, Nummer)',formgerecht,alle.length+' Karten');
  for(const t of alle)codes.add(t.id);
  ok('Codes eindeutig',codes.size===alle.length,codes.size+' Codes');
  ok('Jede Karte hat Ergebnis, Einordnung, Geltung und Prüfpunkte',alle.every(t=>t.result&&t.basis&&t.scope&&t.checks?.length>=2&&t.doneWhen),'');
  const bekannt=new Set([...schritteVergabe,...SCHRITTE_GRUNDLAGEN]);
  const unbekannt=alle.flatMap(t=>t.schritte.filter(s=>!bekannt.has(s)||!PSP_TEXT[s]).map(s=>t.id+': '+s));
  ok('Jede Karte nennt bekannte Vorgänge des Vergabeterminplans',!unbekannt.length,unbekannt.join(', ')||'alle bekannt');
  const genutzt=new Set(alle.flatMap(t=>t.schritte));
  const ohne=[...bekannt].filter(s=>s!=='entscheidung'&&!genutzt.has(s));
  ok('Jeder Vorgang des Büros im Vergabeterminplan hat eine Karte (außer der Entscheidung der Bauherrschaft)',!ohne.length,ohne.join(', ')||'alle');
  const hoai=new Set(alle.flatMap(t=>t.hoai));
  const fehlt=GRUNDLEISTUNGEN.filter(g=>!hoai.has(g));
  ok('Jede Grundleistung der LPH 6 und 7 hat eine Karte',!fehlt.length,fehlt.join(', ')||'14 von 14');
  const fremd=[...hoai].filter(g=>!GRUNDLEISTUNGEN.includes(g));
  ok('Nur Grundleistungen der LPH 6 und 7',!fremd.length,fremd.join(', ')||'');
  const doppelt=alle.flatMap(t=>t.checks).filter((c,i,a)=>a.indexOf(c)!==i);
  ok('Kein Prüfpunkt doppelt',!doppelt.length,doppelt.join(' | ')||'');
  return out;
}

export function bibliothek({schritteVergabe=[]}={}){
  const buckets=BUCKETS.map(b=>({id:b.id,code:'L67.'+b.id,title:b.title,gate:b.gate,kind:'Schritt',summary:b.summary,plannerDescription:b.summary,
    tasks:b.tasks.map(t=>({...t,labels:t.hoai.map(h=>'LPH '+h),checkCodes:t.checks.map((_,i)=>t.id+'-'+String(i+1).padStart(2,'0')),
      psp:t.schritte.map(s=>PSP_TEXT[s]||s),
      schedule:{schritte:t.schritte,jeVergabeeinheit:!t.schritte.every(s=>SCHRITTE_GRUNDLAGEN.includes(s))}}))}));
  const validation=pruefen(BUCKETS,{schritteVergabe});
  return {id:'tba-lph67-aufgabenbibliothek',version:'0.1-draft',draft:true,phase:'LPH6',updated:'2026-12-19',
    status:'Entwurf zur gemeinsamen Prüfung · nicht freigegeben',
    reference:'Muster-Vergabeterminplan LPH 6 und 7 v0.1 · HOAI Anlage 10.1 · Konzept «TBA Office für LPH 6 und 7»',
    warning:'Jeder Bucket ist ein Schritt der Vergabe; die Karten gelten je Vergabeeinheit des Vergabeterminplans, die Grundlagen einmal je Projekt. Prüfpunkte sind Arbeitshilfen des Büros, keine Rechtsberatung; Hinweise auf die VOB/A gelten verbindlich nur für öffentliche Auftraggeber. Keine Stundenwerte.',
    coding:{pattern:'L6.<Objekt>.<Nr> (Vorbereitung der Vergabe) und L7.<Objekt>.<Nr> (Mitwirkung bei der Vergabe)',checkpoint:'<Aufgabe>-NN',
      rule:'Codes werden nie neu vergeben; auch die Nummer eines gestrichenen Prüfpunkts bleibt frei.'},
    validation,buckets};
}

// Aufruf von Hand: node scripts/lph67-bibliothek/bibliothek.mjs <ziel.json> schreibt die Daten des Muster-Planners.
if(process.argv[1]&&process.argv[2]&&import.meta.url===(await import('node:url')).pathToFileURL((await import('node:path')).resolve(process.argv[1])).href){
  const fs=await import('node:fs');
  const {createRequire}=await import('node:module');
  const V=createRequire(import.meta.url)('../../vergabe.js');
  const b=bibliothek({schritteVergabe:V.SCHRITTE});
  const fehler=b.validation.filter(v=>v.result!=='OK');
  if(fehler.length)throw new Error('Bibliothek ungültig: '+fehler.map(v=>v.check+' ('+v.detail+')').join('; '));
  fs.writeFileSync(process.argv[2],JSON.stringify(b,null,1)+'\n');
  const karten=b.buckets.reduce((n,x)=>n+x.tasks.length,0),punkte=b.buckets.reduce((n,x)=>n+x.tasks.reduce((m,t)=>m+t.checks.length,0),0);
  console.log('geschrieben:',process.argv[2],b.buckets.length,'Buckets,',karten,'Karten,',punkte,'Prüfpunkte');
}
