// Anleitung Planner LPH 3 · Abgaben A1 und A2 (Deutsch). Siehe de.mjs.
export default {
'L3.PSV.1':{
  zweck:'Bevor gezeichnet wird, klären wir, worauf die LPH 3 aufbaut und was beauftragt ist. Das Ergebnis ist der Projektstartvermerk: bestätigte Grundlagen, offene Punkte und die Projektparameter, mit denen der Planner für das Projekt zugeschnitten wird. Die Karte endet mit dem Projektauftakt mit dem Auftraggeber (M00).',
  pp:{
    '01':['Die LPH 3 baut auf der Vorplanung auf. Ohne Freigabe in Textform – eine E-Mail genügt – planen wir auf unsicherem Grund, und spätere Änderungen an der Vorplanung lassen sich kaum von Planungsänderungen unterscheiden. Änderungswünsche, die mit der Freigabe kommen, gehören in den Vermerk.','Der Auftraggeber schreibt: «Vorplanung passt, aber die Garage soll an die Nordseite.» Das ist eine Freigabe mit Änderungswunsch – beides wird festgehalten.'],
    '02':'Wir lesen im Vertrag nach, was wir schulden: die Grundleistungen der LPH 3 (HOAI Anlage 10, a bis g), dazu vereinbarte Besondere Leistungen und ausdrückliche Ausschlüsse. Davon hängt ab, welche Karten im Projekt gebraucht werden – etwa die Bemusterung oder die Themenpakete.',
    '03':'Die Kostenberechnung der LPH 3 wird mit der Kostenschätzung der LPH 2 verglichen (HOAI LPH 3 e). Dafür muss feststehen, welche Fassung der Schätzung gilt und welches Budget der Auftraggeber vorgibt. Ohne diesen Bezugsstand lässt sich später keine Abweichung erklären.',
    '04':'Die HOAI verweist auf die DIN 276 von 2008, viele Verträge vereinbaren die Fassung von 2018. Die Gliederungstiefe (2. oder 3. Ebene) bestimmt, wie fein Mengen und Kosten ermittelt werden. Steht es nicht im Vertrag, fragen wir den Auftraggeber und halten die Antwort fest.',
    '05':['Vermessung, Baugrundgutachten, Bestandspläne, Bebauungsplan und Raumprogramm stellt der Auftraggeber. Wir prüfen, ob alles da und aktuell ist, und fordern Fehlendes mit Termin an. Was dann noch fehlt, ist ein Risiko und steht im Vermerk.','Fehlt das Baugrundgutachten, kann das Tragwerk die Gründung nur annehmen; das Gutachten wird mit Termin angefordert.'],
    '06':'Eine kurze Tabelle: welche Disziplin, ob beauftragt, für welche Leistungsphasen, wer Ansprechpartner ist. Sie entscheidet, ob die Karte L3.FPB.1 (Fachplanerbedarf) gebraucht wird.',
    '07':'Die Projektparameter (P-FPL bis P-GRO, siehe Teil I) schneiden den Planner zu: welche Karten entfallen, welche Themenpakete es gibt, wie tief die Kostenberechnung wird. Die Gebäudeklasse wird hier vorläufig aus der Vorplanung übernommen; am Entwurf bestätigt wird sie in L3.GEN.1.',
    '08':'Jede Karte braucht eine verantwortliche Person. Hier wird festgelegt, wer welche Planart und welches Thema bearbeitet, wer die Kosten macht und wer prüft und freigibt.',
    '09':'Der Projektauftakt mit dem Auftraggeber (M00) startet die Phase: Ziele, Termine, Entscheidungswege. Das Protokoll hält offene Punkte mit Termin und Verantwortlichem fest; sie wandern in die Entscheidungsliste.'
  }
},
'L3.PLI.1':{
  zweck:'Die Planliste ist das Inhaltsverzeichnis aller Pläne der Phase; die Ablagestruktur sorgt dafür, dass jedes Dokument seinen Platz hat. Beides wird zu Beginn angelegt und bis zum Abgabeverzeichnis (L3.DOK.1) fortgeschrieben.',
  pp:{
    '01':'Aus der Bürovorlage (Projektstart: Planliste) werden alle Pläne eingetragen, die in der LPH 3 entstehen sollen – auch die, die es noch nicht gibt. So sieht man bei jeder Ausgabe, was fehlt.',
    '02':'Plannummer, Maßstab und Index folgen dem Bürostandard. Einheitliche Nummern verhindern, dass zwei Pläne dieselbe Nummer tragen oder ein alter Stand verschickt wird.',
    '03':'Plankopf und Layouts werden einmal im CAD eingerichtet und dann für alle Pläne verwendet.',
    '04':'Ordner für Eingang und Ausgang, Fachplaner, Behörden und Protokolle. Wer etwas sucht, findet es, ohne nachzufragen.',
    '05':['Wer bekommt bei welcher Abgabe was, in welchem Format?','Der Auftraggeber bekommt PDF, die Fachplaner PDF und DWG oder IFC.'],
    '06':['Dateiformat, Nullpunkt, Höhenbezug und Layer- oder Modellstruktur schlagen wir vor; verbindlich werden sie im Kick-off mit den Fachplanern (L3.A1.ABS-07). Vorher sind die Fachplaner oft noch gar nicht beauftragt.','Nullpunkt im Schnittpunkt der Achsen A und 1, ±0,00 = 512,40 m ü. NHN; Austausch als IFC und DWG.']
  }
},
'L3.FPB.1':{
  zweck:'Nur nötig, wenn bei Phasenbeginn noch nicht alle erforderlichen Fachplaner beauftragt sind (P-FPL = nein). Eigentlich ist das eine Leistung der LPH 1 (HOAI Anlage 10 LPH 1 c und d: zum Leistungsbedarf beraten, Entscheidungshilfen für die Auswahl der Fachplaner), die hier nachgeholt wird. Wir beraten; der Auftraggeber entscheidet und beauftragt.',
  pp:{
    '01':['Welche Fachdisziplinen braucht das Projekt, und warum? Eine Zeile je Disziplin, damit der Auftraggeber versteht, wofür er zahlt. Rechtlich wichtig: Wo dem Entwurfsverfasser die Sachkunde fehlt, muss er den Bauherrn veranlassen, Fachplaner heranzuziehen (BayBO Art. 51 Abs. 2).','Einfamilienhaus am Hang: Tragwerk, HLS, ELT, Bauphysik (GEG-Nachweis), Geotechnik (Baugrund), Vermessung. Den Brandschutznachweis erstellt bei GK 1 bis 3 meist das Büro selbst.'],
    '02':['Die Fachplaner bieten ihre Leistungen an; wir sagen, was das Projekt braucht, damit es in der Anfrage steht. Was niemand anfragt, ist auch nicht beauftragt. Mindestens LPH 3 mit Kostenbeitrag – sonst fehlt uns die KG 400 für die Kostenberechnung.','Den Bauteilkatalog liefert die Bauphysik nur, wenn er als Besondere Leistung angefragt und beauftragt ist. Ein Brandschutzkonzept steht gar nicht in der HOAI und muss eigens vereinbart werden.'],
    '03':['Die Gebäudeklasse ergibt sich aus unserem Entwurf: Höhe, Zahl und Größe der Nutzungseinheiten. Aus ihr folgt, wer die Nachweise für Standsicherheit und Brandschutz erstellen darf und ob sie geprüft oder bescheinigt werden müssen – und damit, ob ein Prüfsachverständiger Geld und Zeit kostet. Der Brandschutznachweis wird bei GK 5, Sonderbauten sowie Mittel- und Großgaragen geprüft oder bescheinigt, sonst nicht; der Standsicherheitsnachweis bei GK 4 und 5 immer, bei Wohngebäuden der GK 1 und 2 nie, dazwischen nach Kriterienkatalog.','Eine Villa mit einer einzigen Nutzungseinheit von 450 m², der oberste Aufenthaltsraum mehr als 7 m über Gelände: Das ist GK 5, denn für GK 4 dürfte keine Nutzungseinheit größer als 400 m² sein. Beide Nachweise werden dann geprüft oder bescheinigt.'],
    '04':['Wir legen die Angebote nebeneinander und schauen auf die Grenzen: Was macht keiner, was wird doppelt bezahlt? Den Fachplanern schreiben wir nicht vor, wie sie arbeiten. Wir sichern, dass die Teile zusammenpassen – dafür bleibt der Entwurfsverfasser verantwortlich (BayBO Art. 51 Abs. 2).','Den Energienachweis bieten Bauphysik und HLS beide an; die Schlitz- und Durchbruchsplanung bietet keiner an.'],
    '05':'Bewertet wird fachlich: Ist der Umfang vollständig, passen die Termine zum Terminplan? Preis und Vertrag sind Sache des Auftraggebers. Die Empfehlung wird kurz begründet.',
    '06':'Die Entscheidungshilfe geht an den Auftraggeber, mit der Bitte, vor dem Kick-off Fachplaner (M02) zu beauftragen. Im Kick-off werden Lieferumfang, Kostenbeitrag und Schnittstellen vereinbart – das geht nur mit beauftragten Fachplanern. Im Muster fallen Beauftragung (M00A) und Kick-off auf denselben Tag.'
  }
},
'L3.SSM.1':{
  zweck:'Eine Tabelle Themen mal Disziplinen: Wer plant was, wer wirkt mit, wer liefert nur Angaben – und bis wann. Die Version v0 ist unser Vorschlag; im Kick-off wird daraus die abgestimmte v1 (L3.A1.ABS). Sie verhindert Lücken («das dachte ich, macht ihr») und doppelte Arbeit.',
  pp:{
    '01':'Wir beginnen mit der Bürovorlage (Projektstart: Koordination, Blatt «Schnittstellen») und tragen die Disziplinen des Projekts ein.',
    '02':'Die Themen decken die üblichen Berührungspunkte ab. Was im Projekt nicht vorkommt, wird gestrichen (kein Aufzug), Besonderes kommt dazu (Schwimmbad, Photovoltaik, Wärmepumpe im Garten).',
    '03':'Je Thema wird eingetragen, wer plant, wer mitwirkt und wer Angaben liefert – soweit das eindeutig ist. Was unklar ist, wird nicht erraten, sondern als offene Frage markiert (Prüfpunkt 06).',
    '04':['Objektbeschreibung, Kostenberechnung und Terminplan sind unsere Dokumente, aber jeder Fachplaner trägt etwas bei. Die Matrix hält als Vorschlag fest, was – verbindlich wird es im Kick-off.','HLS: Text zur Haustechnik, Kostenbeitrag KG 410 bis 430, Dauern für den Terminplan. ELT: KG 440 bis 450 und, wenn nicht anders vereinbart, KG 460 Aufzug. Tragwerk: keine eigene Kostengruppe – das Tragwerk steckt in unserer KG 300 –, aber Mengen und Text.'],
    '05':'Statt fester Daten zeigt jede Lieferung auf einen Meilenstein: M01 unsere Grundlagen, M03 der Arbeitsstand 01 der Fachplaner, M07 ihr abgestimmter Endstand. Verschiebt sich der Terminplan, bleibt die Matrix richtig. Verbindlich werden die Termine erst im Kick-off (M02).',
    '06':['Jede Zuständigkeit, die nicht eindeutig ist, wird als Frage für das Kick-off markiert – mit unserem Vorschlag.','Schlitze und Durchbrüche: HLS und ELT planen sie, das Tragwerk prüft sie – wer überträgt sie in unsere Pläne? Aufzug: Grube und Lasten beim Tragwerk, Anschluss bei ELT – wer kümmert sich um die Lüftung des Schachts? Kamin: Abgasanlage und Verbrennungsluft – HLS oder Ofenbauer?']
  }
},
'L3.BTK.1':{
  zweck:'Den Bauteilkatalog erstellt die Bauphysik: als Besondere Leistung, und das Bemessen der Bauteile ist ihre Grundleistung in LPH 3 (HOAI Anlage 1 Nr. 1.2.2). Damit sie anfangen kann, geben wir ihr unsere Entwurfsannahmen: welche Konstruktion, welche Schichten, welche Materialien, mit welchen angenommenen Dicken. Die Bauphysik bemisst; wir gleichen ihren Katalog später ab (L3.KLA.1) und übernehmen ihn (L3.BTK.2).',
  pp:{
    '01':['Für jedes Regelbauteil geben wir die gestalterische und konstruktive Entscheidung vor und nehmen eine Dicke an, damit wir zeichnen können. Wie dick die Dämmung wirklich sein muss, rechnet die Bauphysik.','Außenwand: Stahlbeton 20 cm, mineralische Dämmung angenommen 20 cm, hinterlüftete Holzschalung. Die Bauphysik meldet zurück: 24 cm Dämmung nötig.'],
    '02':['Der Entwurf legt die Kategorie fest – Parkett, Terrazzo, Putz, Holzschalung –, das Produkt wählt die Bemusterung. Was noch nicht entschieden ist, geht als «offen – Bemusterung» mit den Varianten an die Bauphysik; sie rechnet dann den ungünstigeren Fall.','Boden im Wohnraum: Parkett oder Terrazzo – beide angeben. Der Terrazzo ist schwerer und braucht eine andere Aufbauhöhe.'],
    '03':'Die Werte kennen wir nicht, die Ziele schon – und sie kommen vom Bauherrn oder aus dem Recht, nicht von den Fachplanern: der energetische Standard (gesetzliches Minimum oder ein Effizienzhaus wegen einer Förderung), das gewünschte Schallschutzniveau, der Feuerwiderstand aus der Gebäudeklasse. Was wir nicht wissen, fragen wir die Bauphysik.',
    '04':'Die angenommenen Dicken und Aufbauhöhen müssen in den Plänen stehen, die wir gleichzeitig zeichnen. Sonst bekommt die Bauphysik Vorgaben, die zu keinem Plan passen.',
    '05':['Leitdetails gehören in die LPH 5. In LPH 3 zählen nur die Anschlüsse, von denen der Entwurf abhängt – nur dort gibt es eine Prinzipskizze.','Schwellenloser Ausgang zur Terrasse, Attika ohne Blechabdeckung, Fenster ohne sichtbaren Rahmen.'],
    '07':'Die Fragen an die Bauphysik kommen mit den Vorgaben ins Paket. Fragen zu den Aufbauten, die Tragwerk oder Brandschutz betreffen, kommen in die gemeinsame Fragenliste (L3.PGF.1) – so findet jeder Fachplaner seine Fragen an einer Stelle.'
  },
  gestrichen:{'06':'Der Prüfpunkt verlangte, jedes Bauteil einer Kostengruppe zuzuordnen. Das geschieht in der Mengenermittlung über die Klassifizierung im Modell (L3.MEN.1-02, -03), nicht über den Bauteilkatalog der Bauphysik – hier wäre es doppelte Arbeit (Entscheidungen vom 21. und 30.11.2026).'}
},
'L3.PGF.1':{
  zweck:'Das Paket, mit dem die Fachplaner anfangen: ein eingefrorener Teilstand unserer Pläne, die Grundlagen der LPH 2 und die Fragen je Disziplin. Es ist ausdrücklich kein freigegebener Entwurf – wir zeichnen parallel weiter.',
  pp:{
    '01':'Der Teilstand wird mit Datum und Index gespeichert und deutlich als «vorläufig – kein freigegebener Entwurf» gekennzeichnet. So weiß jeder, worauf sich spätere Rückfragen beziehen.',
    '02':'Ohne Achsraster, Geschosshöhen, Höhenbezug und Schnitte kann kein Fachplaner rechnen. Diese Grundgeometrie sollte sich danach möglichst wenig ändern.',
    '03':'Wo tragende Wände, Schächte oder Technikräume nur angenommen sind, wird das markiert. Die Fachplaner bestätigen oder korrigieren es in ihrem Arbeitsstand 01.',
    '04':'Export nach dem Austauschstandard, den wir in L3.PLI.1 vorgeschlagen haben. Vor dem Versand selbst öffnen und prüfen: Liegt der Nullpunkt richtig, stimmen Maßstab und Struktur?',
    '05':'Was die Fachplaner sonst erst suchen müssten: Ergebnisse der Vorplanung, Baugrund, Vermessung, Raumprogramm.',
    '06':['Gezielte Fragen sparen Rückfragen. Die Fragenliste der Bürovorlage hat für jede Disziplin vorbereitete Fragen; dazu kommen die Fragen zu den Aufbauten aus L3.BTK.1.','Tragwerk: Welche Spannweite ist für die Decke über dem Wohnraum wirtschaftlich? Technik: Wo braucht die Wärmepumpe Platz? Brandschutz: Genügt ein zweiter Rettungsweg über das Fenster?']
  }
},
'L3.A1.AUS':{
  zweck:'Die Ausgabe-Karte der Abgabe A1: Paket prüfen, verschicken, Versand dokumentieren. Seit Muster-Terminplan v1.7 heißt M01 «an die Fachplaner (beauftragte und angefragte)»: Im Muster liegt M01 vor der Beauftragung (M00A), und wer noch ein Angebot macht, braucht die Unterlagen dafür.',
  pp:{
    '01':'Alles drin? Pläne als PDF und als Austauschdatei, Grundlagen, Schnittstellenmatrix v0, Aufbauvorgaben für die Bauphysik, Fragenliste.',
    '02':'Auf jedem Blatt stehen «vorläufig» und der Index – damit niemand mit einem vorläufigen Stand weiterarbeitet, als wäre er freigegeben.',
    '03':'Das Anschreiben nennt die vorgeschlagenen Liefertermine M03 und M07; verbindlich werden sie im Kick-off. Den Terminplan schreiben wir zum Versand fort.',
    '04':'Datum, Verteiler und Index werden festgehalten (Liste «Ausgaben» im Projektstart), die Planliste wird nachgeführt. So lässt sich später belegen, wer wann welchen Stand bekam.'
  }
},
'L3.A1.ABS':{
  zweck:'Das Kick-off macht aus unseren Vorschlägen Vereinbarungen: Lieferumfang und Termine je Disziplin, Kostenbeiträge, Zuständigkeiten (Schnittstellenliste v1), Austausch und Rhythmus. Voraussetzung ist, dass die Fachplaner beauftragt sind (M00A). Danach prüfen die Fachplaner die Grundlagen und stellen Rückfragen.',
  pp:{
    '01':'Einladung mit Tagesordnung und Unterlagen vorab – die Bürovorlage «Kick-off» hat beides.',
    '02':'Alle sollen dasselbe Bild haben: Entwurf, Ziele des Auftraggebers, Kostenvorgabe und Terminplan.',
    '03':'Je Disziplin wird vereinbart, was zu M03 (Arbeitsstand 01) und zu M07 (Endstand) geliefert wird: Pläne, Schemata, Berechnungen, Kostenbeitrag, Texte. Damit werden die vorgeschlagenen Termine aus der Matrix verbindlich.',
    '04':'Der Kostenbeitrag braucht klare Regeln, sonst lässt er sich nicht in die Kostenberechnung übernehmen: welche Kostengruppen, welche Tiefe (z. B. 3. Ebene), welcher Preisstand (Datum, netto oder brutto).',
    '05':'Die Matrix wird Zeile für Zeile durchgegangen, jede offene Zuständigkeit jetzt entschieden. Ergebnis ist die Schnittstellenliste v1.',
    '06':'Rückfragen der Fachplaner werden beantwortet oder mit Termin versehen. Die meisten kommen in der Woche nach dem Kick-off, wenn die Fachplaner die Grundlagen prüfen.',
    '07':['Wie oft wird koordiniert, auf welchem Weg wird kommuniziert, in welchen Formaten wird ausgetauscht – jetzt verbindlich, ausgehend von unserem Vorschlag aus L3.PLI.1.','Koordinationsrunde alle zwei Wochen dienstags; Pläne über die Projektablage; Austausch als IFC.'],
    '08':'Das Protokoll mit der Schnittstellenliste v1 geht an alle. Widerspricht niemand innerhalb der vereinbarten Frist, gilt die Liste.'
  }
},
'L3.GRU.1':{
  zweck:'Der erste vollständige Grundrisssatz der Entwurfsplanung, bei Gebäuden in der Regel im Maßstab 1:100 (HOAI LPH 3 a). Arbeitsstand 01 heißt: vollständig genug, dass Auftraggeber und Fachplaner ihn prüfen können – noch ohne die Beiträge der Fachplaner.',
  pp:{
    '01':'Jeder Raum hat Bezeichnung, Nummer und Fläche. Die Nummern bleiben bis zur Ausführung stabil, denn Fachplaner und Raumbuch beziehen sich darauf.',
    '02':'Achsraster, Hauptmaße und Höhenkoten machen den Plan maßlich prüfbar.',
    '03':'Tragende Wände, Stützen und Spannrichtungen sind unsere Annahme, bis das Tragwerk sie bestätigt (L3.KLA.1). Als Annahme kennzeichnen.',
    '04':'Platz für Schächte und Technikräume wird jetzt freigehalten – später ist er kaum noch zu finden. Die Größen zuerst aus Erfahrung, dann von HLS und ELT bestätigt.',
    '05':'Von jedem Raum führt ein Rettungsweg ins Freie: Treppen, Flure und Ausgänge sind durchgängig. Fehler hier kosten später Grundrissqualität.',
    '06':['Öffnungsmaße und Aufschlagrichtungen; wo Barrierefreiheit gefordert oder gewünscht ist, mit den Bewegungsflächen.','Bewegungsfläche 1,50 × 1,50 m vor dem WC, wenn das Bad barrierefrei sein soll.'],
    '07':'Jede Abweichung vom Raumprogramm oder von der freigegebenen Vorplanung wird markiert und begründet – der Auftraggeber soll sie nicht selbst suchen müssen.',
    '08':'Planroutine: Plankopf, Index und Datum, Planliste nachgeführt.'
  }
},
'L3.SCH.1':{
  zweck:'Schnitte durch alle Bereiche, die man im Grundriss allein nicht versteht: Treppen, Höhenversprünge, Dach, Gründung.',
  pp:{
    '01':'Die Schnitte sind so gelegt, dass jede Höhensituation einmal geschnitten ist.',
    '02':'Geschoss-, Raum- und Gebäudehöhen und der Höhenbezug (m ü. NHN). Die Gebäudehöhe zählt für Abstandsflächen und Gebäudeklasse.',
    '03':'Decken-, Dach- und Bodenaufbauten mit den angenommenen Aufbauhöhen aus L3.BTK.1 – dieselben Zahlen wie in den Aufbauvorgaben.',
    '04':'Bestehendes und geplantes Gelände: wichtig für Abstandsflächen, Belichtung und Entwässerung.',
    '05':['Steigungsverhältnis und Kopfhöhe im Prinzip prüfen, damit die Treppe später nicht mehr Platz braucht als gezeichnet.','17,5/28 cm, Durchgangshöhe mindestens 2,00 m.'],
    '06':'Achsen, Wandstärken und Öffnungen stimmen mit den Grundrissen überein.',
    '07':'Planroutine: Plankopf, Index und Datum, Planliste nachgeführt.'
  }
},
'L3.ANS.1':{
  zweck:'Ansichten aller Gebäudeseiten, abgestimmt mit Grundrissen und Schnitten.',
  pp:{
    '01':'Alle Seiten, auch die unscheinbaren – gerade dort fallen Widersprüche auf.',
    '02':'Fenster und Türen sitzen dort, wo der Grundriss sie zeigt, und haben dieselbe Größe.',
    '03':'Traufe, First oder Attika und Gelände stimmen mit den Schnitten überein.',
    '04':'Gelände und Nachbarbebauung zeigen, wie das Haus in seiner Umgebung steht – wichtig für Auftraggeber und Behörde.',
    '05':'Fassadengliederung und Materialien als Entwurfsangabe; was noch offen ist, wird als Annahme gekennzeichnet. Entschieden wird in der Bemusterung.',
    '06':'Planroutine: Plankopf, Index und Datum, Planliste nachgeführt.'
  }
},
'L3.LAG.1':{
  zweck:'Der Entwurfslageplan: das Gebäude auf dem Grundstück, Zufahrt, Stellplätze und die Abstandsflächen als Vorabdarstellung. Die baurechtliche Bewertung macht L3.GEN.1.',
  pp:{
    '01':'Grenzen, Baugrenzen und Baulinien und den Höhenbezug aus der Vermessung übernehmen – nicht abzeichnen oder schätzen.',
    '02':'Lage und Höhe des Gebäudes stimmen mit den Grundrissen überein.',
    '03':'Die Abstandsflächen vorab eintragen: So sieht man früh, ob das Gebäude passt. Den Nachweis führt L3.GEN.1.',
    '04':'Zufahrt, Stellplätze und Fahrradstellplätze in der Zahl, die die Satzung der Gemeinde verlangt.',
    '05':'Wo nötig, Zufahrt und Aufstellflächen der Feuerwehr. Beim Einfamilienhaus meist unkritisch, bei größeren Gebäuden entscheidend.',
    '06':'Wo Freianlagen- oder Entwässerungsplanung anschließen, wird markiert – sie brauchen diese Übergabepunkte.',
    '07':'Planroutine: Plankopf, Index und Datum, Planliste nachgeführt.'
  }
},
'L3.FLA.1':{
  zweck:'Die Flächen- und Rauminhaltsaufstellung nach DIN 277: Brutto-Grundfläche, gegliederte Netto-Raumfläche und Brutto-Rauminhalt je Geschoss, mit Vergleich zum Raumprogramm. Sie ist Grundlage für Kennwerte und Kostenberechnung.',
  pp:{
    '01':'Normfassung und Planstand stehen auf dem Deckblatt – Flächen ohne Bezug sind wertlos.',
    '02':'BGF und BRI je Geschoss und gesamt. Sie sind die Bezugsgrößen für Kostenkennwerte.',
    '03':'Die Netto-Raumfläche gegliedert in Nutzungs-, Technik- und Verkehrsfläche (NUF, TF, VF).',
    '04':'Die Raumliste kommt aus dem CAD-Modell; einige Räume werden von Hand nachgerechnet, um Modellfehler zu finden.',
    '05':'Soll (Raumprogramm) gegen Ist (Entwurf), mit Begründung jeder Abweichung.',
    '06':['Kennwerte zeigen, ob der Entwurf effizient ist.','NUF/BGF 0,65 gegenüber 0,68 in der Vorplanung: Die Verkehrsflächen sind gewachsen – warum?'],
    '07':'Die Wohnfläche nach Wohnflächenverordnung ist eine Zusatzleistung und wird nur ermittelt, wenn vereinbart. GRZ und GFZ dagegen braucht der Baurechts-Check (L3.GEN.1), sobald der Bebauungsplan sie festsetzt.'
  }
},
'L3.GEN.1':{
  zweck:'Der Baurechts-Check: eine Liste aller öffentlich-rechtlichen Anforderungen mit dem Nachweis im Entwurf und einem Status – dazu frühe Gespräche mit Bauaufsicht und Fachstellen (HOAI LPH 3 d: Verhandlungen über die Genehmigungsfähigkeit). Ziel ist, dass der Bauantrag keine Überraschung bringt.',
  pp:{
    '01':'Art und Maß der Nutzung, Baugrenzen und Festsetzungen des Bebauungsplans – oder, ohne Bebauungsplan, ob sich das Vorhaben in die Umgebung einfügt (§ 34 BauGB). GRZ und GFZ werden nachgerechnet, wenn sie festgesetzt sind.',
    '02':['Die Gebäudeklasse aus dem Projektstart wird am Entwurf geprüft und dokumentiert. Ändert sie sich, wird der Projektparameter korrigiert – mit Folgen für Brandschutz und Nachweise.','Durch ein höheres Dachgeschoss liegt der oberste Aufenthaltsraum jetzt 7,20 m über Gelände: Aus GK 3 wird GK 4 oder 5.'],
    '03':'Die Abstandsflächen nach BayBO und einer etwaigen örtlichen Satzung vorab nachweisen.',
    '04':'Stellplätze und Fahrradstellplätze nach der Satzung der Gemeinde.',
    '05':'Rettungswege und die Grundzüge des Brandschutzes, mit dem Brandschutzplaner, falls einer beauftragt ist – sonst im Büro.',
    '06':'Barrierefreiheit, Spielplatz, Gestaltungssatzung – soweit sie für das Vorhaben gelten.',
    '07':'Aus der bestätigten Gebäudeklasse folgt, ob Standsicherheits- und Brandschutznachweis geprüft oder bescheinigt werden müssen (BayBO Art. 62a, 62b). Wurde das schon in L3.FPB.1 geklärt, wird es hier bestätigt. Ändert sich etwas, erfahren es Auftraggeber und Fachplaner sofort – es kostet Zeit und Geld.',
    '08':['Denkmal, Wasser, Naturschutz, Immissionsschutz, Nachbarn: kurz abfragen, ob etwas zutrifft. Eine einzige vergessene Auflage kann Monate kosten.','Ein geschützter Baum auf dem Grundstück, Bauen in einem Überschwemmungsgebiet, eine Wärmepumpe an der Nachbargrenze.'],
    '09':'Jedes Gespräch mit Bauaufsicht oder Fachstelle bekommt einen Vermerk: Datum, Gesprächspartner, Ergebnis.',
    '10':'Abweichungen und Befreiungen werden aufgelistet und dem Auftraggeber mit ihrem Risiko genannt. Er entscheidet, ob er es eingeht.'
  }
},
'L3.OBJ.1':{
  zweck:'Die Objektbeschreibung (HOAI LPH 3 c) beschreibt in Worten, was die Pläne zeigen: Konzept, Konstruktion, Ausbau, Technik. Arbeitsstand 01 legt die Gliederung an und füllt unsere Kapitel; die Technik-Kapitel liefern später die Fachplaner.',
  pp:{
    '01':'Die Gliederung der Bürovorlage ist zugleich die Struktur, in die die Fachplaner ihre Texte liefern.',
    '02':'Entwurfs- und Nutzungskonzept, Erschließung und Flächenkennwerte – kurz und verständlich für den Auftraggeber.',
    '03':'Konstruktion und Bauteile genau wie in den Aufbauvorgaben (L3.BTK.1). Es gibt keine zweite, abweichende Beschreibung.',
    '04':'Ausbau- und Oberflächenqualitäten je Raumgruppe; Annahmen sind als Annahmen erkennbar.',
    '05':'Die Kapitel HLS, ELT usw. bleiben Platzhalter mit dem Namen des Zulieferers. Was der Fachplaner liefert, schreiben wir nicht selbst.',
    '06':'Maße, Materialien und Flächen stimmen mit den Plänen überein.'
  }
},
'L3.A2.AUS':{
  zweck:'Die Ausgabe-Karte der Abgabe A2: Der erste Planstand geht an den Auftraggeber. Die Karte endet mit dem dokumentierten Versand; seine Prüfzeit ist Wartezeit.',
  pp:{
    '01':'Gegen die Planliste prüfen: alle Pläne, Objektbeschreibung, Flächenaufstellung, Baurechts-Check.',
    '02':'Eine zweite Person prüft: Passen Grundriss, Schnitt, Ansicht und Lageplan zusammen, stimmen Maße, Beschriftung und Index?',
    '03':'Pläne, Objektbeschreibung und Flächen erzählen dieselbe Geschichte.',
    '04':'Abweichungen von Vorplanung und Raumprogramm stehen im Anschreiben – der Auftraggeber soll sie nicht selbst finden müssen.',
    '05':'Offene Punkte und die Entscheidungen, die wir vom Auftraggeber brauchen, werden aufgelistet.',
    '06':'Terminplan und Entscheidungsliste werden aktualisiert und beigelegt.',
    '07':'Die Büroleitung gibt den Entwurf gestalterisch frei, bevor er das Büro verlässt.',
    '08':['Prüffrist und Form der Rückmeldung werden vereinbart und im Anschreiben genannt.','«Ihre Rückmeldung bitte bis 02.02. schriftlich, gern als Anmerkungen im PDF.»'],
    '09':'Versand dokumentieren (Datum, Verteiler, Index), Planliste nachführen.'
  }
},
'L3.A2.ABS':{
  zweck:'Die Abschluss-Karte der Abgabe A2: die Rückmeldung des Auftraggebers erfassen, bewerten und verteilen. Daraus entsteht die Rückmelde- und Änderungsliste, nach der Stand 02 bearbeitet wird.',
  pp:{
    '01':'Jede Anmerkung einzeln und nummeriert – auch mündliche, dann als Protokoll.',
    '02':['Jede Anmerkung wird eingeordnet: Korrektur im Rahmen der Planung, neuer Wunsch – also eine Planungsänderung mit möglichem Mehraufwand und Honorar (HOAI § 10) – oder Entscheidungspunkt.','«Fenster im Bad etwas höher» ist eine Korrektur. «Ein zusätzliches Gästezimmer» ist eine Planungsänderung. «Flachdach oder Satteldach?» ist ein Entscheidungspunkt.'],
    '03':'Grob einschätzen: Was kostet es, wie viel Zeit braucht es, ändert sich etwas an der Genehmigungsfähigkeit?',
    '04':'Jede Anmerkung bekommt eine Person und das Ziel «Stand 02».',
    '05':'Entscheidungspunkte gehen an die Entscheidungsvorlage (L3.ENV.1); die Entscheidungsliste wird aktualisiert.',
    '06':'Kommt keine Rückmeldung: erinnern, dokumentieren und sagen, was das für den Terminplan bedeutet.'
  }
}
};
