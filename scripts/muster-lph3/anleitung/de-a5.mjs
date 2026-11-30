// Anleitung Planner LPH 3 · Abgabe A5 Bemusterung (Deutsch). Siehe de.mjs.
// "=VARIANTEN" usw. verweisen auf den Abschnitt «So arbeitet ein Themenpaket» (Einleitung des Buckets A5).
export default {
'L3.QUA.1':{
  zweck:'Hier wird die Bemusterung organisiert: Welche Qualitäten muss der Auftraggeber entscheiden, wie passen die Materialien zusammen, und wer bearbeitet welches Themenpaket? Ergebnis ist die Qualitäts- und Ausstattungsliste mit dem Status «Vorschlag» – nach der Bemusterung die Grundlage der Kostenberechnung.',
  pp:{
    '01':'Was schulden wir? Bemusterung, Innenraumplanung und Muster sind eine Frage des Vertrags: welche Bauteile, Räume und Themen, in welcher Tiefe.',
    '02':['Entscheidungsfelder sind die Qualitäten, die die Kosten spürbar bewegen.','Fassade, Fenster, Dach, Böden, Wände, Decken, Türen, Sanitär- und Elektrostandard.'],
    '03':'Materialfamilien, Farben und Oberflächen als ein Konzept – damit am Ende nicht sechs Pakete sechs verschiedene Stile bringen.',
    '04':'Die Anforderungen je Material – etwa Rutschhemmung, Feuerwiderstand, Schallschutz – kommen zuerst aus unseren Aufbauvorgaben (L3.BTK.1). Sobald der Bauteilkatalog der Bauphysik vorliegt (M03), wird abgeglichen; vorher gibt es ihn noch nicht.',
    '05':'Jede Position bekommt ihre Kostengruppe und ihre Mengeneinheit. Positionen der KG 400 – etwa Sanitärobjekte (KG 412) oder Leuchten (KG 445) – gehen an den zuständigen Fachplaner, denn die KG 400 rechnen die Fachplaner. So wird nichts doppelt und nichts gar nicht gerechnet.',
    '06':'Die Qualitäts- und Ausstattungsliste: je Position Qualität, Referenz und Status «Vorschlag».',
    '07':'Jedes Entscheidungsfeld gehört genau einem Paket; was kein eigenes Thema hat, kommt in ein weiteres Paket (L3.WEI.1). Je Paket eine Person, benannt von der Projektleitung.',
    '08':'Gemeinsame Regeln für alle Pakete, damit die Unterlagen zusammenpassen: Referenzcodes und Musterliste, Vergleichskriterien, Preis mit Quelle und Datum, dieselbe Form der Entscheidungsvorlage. Bei öffentlichem Auftraggeber produktneutral.',
    '09':'Qualitätswünsche aus der Rückmeldung zum Arbeitsstand 01 fließen ein.',
    '10':'Die Bemusterungstermine werden früh und vorläufig vereinbart – Muster brauchen Lieferzeit, der Auftraggeber einen freien Termin. Bestätigt werden sie mit der Übergabe der Unterlagen (L3.A5.AUS).'
  }
},
'L3.MAP.1':{
  zweck:'Übersichtspläne zeigen je Raum und Bauteil den Materialcode aus den Paketen – ein Blatt statt vieler Listen. Sie sind auch eine Grundlage für die Mengen.',
  pp:{
    '01':'Boden (aus dem Belagsplan), Wand und Decke je Raum, jeweils mit dem Code des Pakets.',
    '02':'Fassaden- und Außenmaterialien in den Ansichten mit Code.',
    '03':'Die Legende entspricht der Qualitäts- und Ausstattungsliste, Code für Code.',
    '04':'Flächen ohne Entscheidung sind markiert.',
    '05':'Auf welchem Planstand beruhen die Übersichtspläne? Angeben und die Planliste nachführen.'
  }
},
'L3.BAD.1':{
  zweck:'Eine Person bearbeitet die Bäder vollständig: Pläne je Badtyp im vertieften Maßstab, Varianten, Muster, Abstimmung mit HLS und die Entscheidungsvorlage. Nur, wenn Bad- oder Innenraumgestaltung beauftragt ist.',
  pp:{
    '01':'Welche Entscheidungsfelder gehören zum Paket, und wo endet es? Typische Grenzen: Bodenbeläge (Paket BOD) und Licht (Paket LIC).',
    '02':'Badtypen bilden – gleiche Bäder nur einmal. Je Typ ein Grundriss mit Sanitärgegenständen, Bewegungsflächen und Türaufschlag im vertieften Maßstab, etwa 1:20.',
    '03':'Wandansichten je Badtyp: wie hoch gefliest wird, wo Nischen und Einbauten sitzen. Ausdrücklich als Entwurf – Verlegepläne sind LPH 5.',
    '04':'=VARIANTEN','05':'=VERGLEICH','06':'=MUSTER_AN','07':'=MUSTER_GEPRUEFT',
    '08':'Sanitärgegenstände und Installationswände mit HLS abstimmen: Vorwandhöhe, Abflüsse, Armaturen. Offene Fragen gehen an den Fachplaner.',
    '09':'Codes in Plänen und Liste, Mengen ableitbar (Fliesenflächen, Stückzahlen), Kostenwirkung je Variante genannt. Die Sanitärobjekte rechnet HLS in der KG 412.',
    '10':'=VORLAGE'
  }
},
'L3.TRE.1':{
  zweck:'Für besondere Treppen: Geometrie, Material, Geländer – abgestimmt mit dem Tragwerk und, wo nötig, mit dem Brandschutz.',
  pp:{
    '01':'Grenzen klären, typisch zu Bodenbelägen (Paket BOD) und Licht (Paket LIC).',
    '02':['Steigungsverhältnis, Laufbreite, Podeste und Durchgangshöhe festlegen; Grundriss, Schnitt und Ansicht im vertieften Maßstab.','18/27 cm, Laufbreite 1,00 m, Kopfhöhe 2,10 m.'],
    '03':'Geländer, Handlauf und Oberflächen im Prinzip – die Details sind LPH 5.',
    '04':'=VARIANTEN','05':'=VERGLEICH','06':'=MUSTER_AN','07':'=MUSTER_GEPRUEFT',
    '08':'Das Tragprinzip mit dem Tragwerk abstimmen (z. B. eingespannte Stufen). Ist es eine notwendige Treppe, die Anforderungen der BayBO klären.',
    '09':'Codes eingetragen, Mengen ableitbar, Kostenwirkung je Variante genannt.',
    '10':'=VORLAGE'
  }
},
'L3.FAS.1':{
  zweck:'Wenn die Fassade konstruktiv oder im Material geklärt werden muss: ein kostenrelevanter Prinzipschnitt vom Sockel bis zum Dachrand, Varianten und Muster.',
  pp:{
    '01':'Grenzen klären zu Fenstern, Sonnenschutz und Dach.',
    '02':['Ein Prinzipschnitt mit den Schichten und den angenommenen Dicken – bemessen werden sie von der Bauphysik. Anschlüsse nur dort, wo Gestalt oder Kosten von ihnen abhängen; alles andere ist LPH 5.','Fensterlaibung bei 24 cm Dämmung, Dachrand ohne Blech.'],
    '03':'Sonnenschutz und Öffnungsarten schlagen wir im Entwurf vor. Ob und wie viel Sonnenschutz nötig ist, folgt aus dem sommerlichen Wärmeschutz, den die Bauphysik nachweist. Entschieden wird in der Bemusterung, die Details sind LPH 5.',
    '04':'=VARIANTEN','05':'=VERGLEICH','06':'=MUSTER_AN','07':'=MUSTER_GEPRUEFT',
    '08':'Fragen zu Wärmebrücken an die Bauphysik, zur Befestigung an das Tragwerk.',
    '09':'Codes eingetragen, die Fassadenfläche je Typ ableitbar, Kostenwirkung je Variante genannt.',
    '10':'=VORLAGE'
  }
},
'L3.LIC.1':{
  zweck:'Das Lichtkonzept je Raumgruppe, Leuchtenpositionen im Prinzip und eine klare Grenze zur Elektroplanung. Nur, wenn ein Lichtkonzept beauftragt oder gestalterisch nötig ist.',
  pp:{
    '01':'Grenzen klären zu Bädern und Treppen – dort gibt es oft eigenes Licht.',
    '02':'Grundbeleuchtung, Akzente und Tageslichtbezug je Raumgruppe beschreiben; Leuchtenpositionen im Prinzip im Grundriss oder Deckenspiegel.',
    '03':'Einbauleuchten brauchen Einbautiefe: mit Deckenaufbau und Tragwerk abgleichen (Leerdosen in Betondecken). Die Leuchtenplanung im Detail ist LPH 5.',
    '04':'=VARIANTEN','05':'=VERGLEICH','06':'=MUSTER_AN','07':'=MUSTER_GEPRUEFT',
    '08':'Wer plant was? Auslässe und Schaltung im Grundsatz mit ELT klären; die Zuständigkeit zwischen Lichtplaner, ELT und Architekt festlegen.',
    '09':'Leuchtenqualitäten in die Liste, Stückzahlen ableitbar, Kostenwirkung je Variante genannt. Die Leuchten rechnet ELT in der KG 445.',
    '10':'=VORLAGE'
  }
},
'L3.BOD.1':{
  zweck:'Der Belagsplan je Geschoss mit Belagsbereichen, Übergängen und Aufbauhöhen, dazu Varianten und Muster je Belag.',
  pp:{
    '01':'Grenzen klären zu Bädern und Treppen.',
    '02':'Die Belagsart je Raum nach Nutzung, Beanspruchung und Rutschhemmung festlegen – die Kategorie; das Produkt wählt die Bemusterung.',
    '03':'Belagsplan im Grundriss: Bereiche, Verlegerichtung im Prinzip, Übergänge und Schwellen. Als Entwurf – Verlegepläne sind LPH 5.',
    '04':'=VARIANTEN','05':'=VERGLEICH','06':'=MUSTER_AN','07':'=MUSTER_GEPRUEFT',
    '08':['Jeder Belag hat seinen Fußbodenaufbau: mit dem Bauteilkatalog abgleichen (Aufbauhöhe, Fußbodenheizung, Trittschall) und mit HLS und Tragwerk abstimmen.','Naturstein im Mörtelbett statt Parkett: 2 cm mehr Aufbau – gibt es dann eine Schwelle zum Nachbarraum?'],
    '09':'Codes in Plan und Liste, Mengen ableitbar (Fläche je Belag, Sockelleisten), Kostenwirkung je Variante genannt.',
    '10':'=VORLAGE'
  }
},
'L3.WEI.1':{
  zweck:'Für Entscheidungsfelder ohne eigenes Paket, etwa Wände und Decken, Türen, Einbauten oder Küche. Im Projekt wird die Karte nach dem Thema benannt; je weiterem Paket eine Karte.',
  pp:{
    '01':'Thema und Felder aus der Liste übernehmen, die Karte im Projekt umbenennen (z. B. «Themenpaket Türen») und die Grenzen zu den anderen Paketen klären.',
    '02':'Pläne nach Bedarf des Themas im vertieften Maßstab, als Entwurf – keine Ausführungsplanung.',
    '03':'=VARIANTEN','04':'=VERGLEICH','05':'=MUSTER_AN','06':'=MUSTER_GEPRUEFT',
    '07':'Fragen an die Fachplaner, die das Thema berührt, sind gestellt und beantwortet.',
    '08':'Codes in Plänen und Liste, Mengen ableitbar, Kostenwirkung je Variante genannt.',
    '09':'=VORLAGE'
  }
},
'L3.A5.AUS':{
  zweck:'Die Ausgabe-Karte der Abgabe A5: Die Projektleitung führt die Pakete zusammen, prüft sie und übergibt die Bemusterungsunterlagen. Die Bemusterung selbst gehört zur nächsten Karte.',
  pp:{
    '01':'Vollständig: Qualitäts- und Ausstattungsliste, Übersichtspläne und je Paket Pläne, Varianten, Muster und Entscheidungsvorlage.',
    '02':'Die Pakete werden gemeinsam angesehen: Passen Materialien und Farben zusammen, gibt es Lücken oder Doppelungen an den Grenzen? Die Muster liegen dafür nebeneinander, im Tageslicht.',
    '03':'Die Mustermappe ist einheitlich nummeriert, Varianten und Empfehlung sind klar unterschieden; bei öffentlichem Auftraggeber produktneutral.',
    '04':'Die Kostenfolgen je Entscheidungsfeld auf einen Blick.',
    '05':'Interne Prüfung und gestalterische Freigabe durch die Büroleitung.',
    '06':'Terminplan und Entscheidungsliste fortgeschrieben und beigelegt.',
    '07':'Die Übergabe ist dokumentiert; die früh vereinbarten Bemusterungstermine werden jetzt bestätigt.'
  }
},
'L3.A5.ABS':{
  zweck:'Die Abschluss-Karte der Abgabe A5: Bemusterung mit dem Auftraggeber, Protokoll und eine konsolidierte Qualitätsliste – die Basis der Kostenberechnung. Der Auftraggeber entscheidet; die Karte dokumentiert.',
  pp:{
    '01':'Je Paket und Entscheidungsfeld: die gewählte Option mit Referenzcode – oder offen, mit Frist.',
    '02':'Das Bemusterungsprotokoll nennt Entscheidung, Referenzcode, Datum und Entscheider.',
    '03':'Die Liste zeigt je Position «bestätigt» oder «offen mit Kostenannahme». Ohne Kostenannahme könnte die Kostenberechnung offene Positionen nicht rechnen.',
    '04':'Die Kosten- und Terminfolgen geänderter Qualitäten sind dokumentiert.',
    '05':'Die Liste geht dem Auftraggeber in Textform zur Bestätigung zu. M06 ist erreicht, wenn er bestätigt.',
    '06':'Die Bauphysik bekommt die Entscheidungen und schreibt den Bauteilkatalog fort (Endstand zu M07).',
    '07':'Die Qualitätsliste geht an Kostenplanung und Fachplaner, die Entscheidungsliste wird aktualisiert.'
  }
}
};
