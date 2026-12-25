# Listen und Projektstart

Im Projekt der Reiter «Listen» in Work; das Muster mit den Bürovorlagen unter Werkzeuge › Projektstart.

## Wozu

Die Bürovorlagen LPH 3 sind im Office Dokumente des Projekts: Listen und Texte, die das ganze Projektteam gemeinsam bearbeitet, statt Excel-Dateien zu verschicken. Was in den Listen steht, lesen auch der Assistent, die Wissenspflege und «Fristen prüfen».

## Die Listen

- **Klärungsliste** (Koordination): Punkte mit Verantwortlichem, Frist und Status.
- **Entscheidungsliste**: Entscheidungen des Auftraggebers mit Frage, Varianten, Empfehlung und Entscheidung (Nummern E-01, E-02 …).
- **Entscheidungsvorlagen**: je Entscheidung ein Text mit festen Abschnitten; daraus auch die Positionen der Mustermappe.
- **Fachplanerbedarf** (mit Beauftragungsempfehlung), **Schnittstellen** (Liefermatrix), **Fragenliste** je Disziplin und **Eingang** der Fachplanungsbeiträge.
- **Planliste** (Plannummer aus dem Kürzel des Projekts, je Ausgabe der Index), **Dokumente**, **Ausgaben** (Versandnachweis; vorbereitet und ausgegeben wird im Austausch, `docs/AUSTAUSCH.md`), **Verteiler**, **Austauschformate** und **Ablage** (Ordnerstruktur).

## Planliste und Terminplan

Plannummern und die Tage der Ausgaben trägt niemand von Hand ein:

- **Kürzel:** ohne eigenen Eintrag die Projektnummer (z. B. «2701»), die **Leistungsphase** die des aktuellen Terminplans der Planung (LPH 1 bis 5). Gibt es noch keinen Terminplan, steht «(LPH)» in der Nummer, bis die Phase über der Liste gewählt ist; geraten wird nicht. Ein eigenes Kürzel in der Planliste gilt vor, eine eigene Plannummer in der Zeile auch.
- **Datum einer Ausgabe:** das eingetragene ist das der wirklichen Ausgabe. Ohne Eintrag gilt das des Terminplans, grau: über den verknüpften Vorgang, den Meilenstein («M01») oder die PSP-Nummer der Abgabe («01.03»), die die Aufgabenbibliothek der Phase ihrem Vorgang zuordnet. Verschiebt sich der Termin, wandert das Datum mit.
- **Ausgegeben** ist eine Ausgabe mit eingetragenem Datum oder wenn ihr Vorgang im Terminplan abgeschlossen ist (Status «Abgeschlossen» oder Ist-Ende; dann gilt das Ist-Ende). Ist das geplante Datum vorbei, steht sie als «überfällig» (Filter «Überfällig», über den Spalten der Planliste «offen»), bis eine Person sie bestätigt: ein Versandnachweis entsteht nie aus einem geplanten Termin, wie im Eingang.
- Die Spalten «Ausgabe n» der Planliste und das Excel zeigen dieses Datum.

### Der Stand eines Plans

Der Status heißt in jeder Leistungsphase anders:

| Phase | Stände |
|---|---|
| LPH 1 und 2 | Zwischenstand, Vorentwurf |
| LPH 3 | Teilstand (vorläufig), Arbeitsstand 01, Stand 02, Endstand LPH 3 |
| LPH 4 | zur Abstimmung, eingereicht, genehmigt |
| ab LPH 5 | **Vorabzug** (zur Information; danach wird nicht gebaut), **zur Abstimmung** (Fachplaner oder Auftraggeber prüfen ihn), **zur Ausführung** (danach wird gebaut) |

- Beginnt die nächste Phase, behält jeder Plan seinen Stand, bis er weitergeht. Der Filter «Stand einer anderen Phase» zeigt, welche noch fehlen.
- Eine Ausgabe im Austausch setzt den Stand nach ihrem Titel: «Arbeitsstand 02» zur Abstimmung, «Ausführungsplanung» zur Ausführung. Sagt der Titel nichts darüber, bleibt der Stand.
- Ein Plan mit dem Index eines Vorabzugs (VA01) wird dabei nie «zur Ausführung». Der Austausch sagt es vorher.
- Ob ein Plan geprüft ist, weiß das Office nicht; das bestätigt eine Person in der Karte.

## Entscheidungsliste und Terminplan

- **Entscheidungen aus dem Terminplan:** Stehen im Terminplan Entscheidungen der Bauherrschaft («Entscheidung Bauherrschaft: Fenster (Profil, Farbe, Glas)»), die in der Liste noch fehlen, sagt es die Liste. «In die Liste …» legt je Entscheidung eine Zeile an: Thema «Fenster», als Anlass, was dabei zu entscheiden ist.
- **«Entscheidung bis» folgt dem Terminplan**, grau wie in der Planliste: Die Entscheidung hängt an einem Vorgang (im Detail «Im Terminplan», frei wählbar) oder an einem Meilenstein («M05»). Verschiebt er sich, wandert der Tag mit; ein eingetragener Tag gilt vor. Aus einem Entwurf steht der Tag da, macht aber nichts überfällig.
- **Wie lange sie warten kann,** steht im Detail: «Kann 3 Arbeitstage warten, bis 20.01.2027; danach verschiebt sich «Bezug»», gerechnet mit dem Netzplan. Hängt im Terminplan nichts an ihr, sagt das Office das. Die Bauherrschaft liest in Pages höchstens einen Satz mit zwei Tagen, wenn die Projektleitung ihn einschaltet (`docs/PAGES.md`).
- Gespräche, «Braucht Sie» und Pages nehmen denselben Tag.

## Klärungsliste und Pages

Was an der Bauherrschaft hängt («verantwortlich: AG»), stellt die Projektleitung ihr mit «In Pages stellen …» als kurze Frage; den Text ändert sie vorher, wenn er zu intern ist. Fragt die Bauherrschaft in Pages, entsteht hier eine offene Klärung. In der Zeile steht «in Pages gefragt», «Bauherrschaft hat geantwortet» oder «Bauherrschaft fragt»; im Detail macht «Übernehmen, Klärung gelöst» ihre Antwort zur Lösung.

## Punkte aus einer Skizze

Eine Marke im Skizzenbuch wird mit «Klären» zum Punkt der Klärungsliste, mit «Frage» zur Zeile der Fragenliste, jeweils mit Plannummer und Index. Im Detail führt «Stelle in der Skizze ansehen» dorthin; ist der Punkt gelöst oder die Frage beantwortet, wird die Marke grün. In der Planliste öffnet «Auf dem Plan skizzieren» den letzten Index.

## Zuerst die Planliste, dann der Plankopf

1. Die Planliste anlegen: sie gibt jedem Plan seine Nummer, zum Beispiel **2701-2-GR-EG-01** (Projektnummer – Leistungsphase – Planart – Geschoss – laufende Nummer).
2. Danach in Archicad den Plankopf und die Layoutnamen auf dieselbe Nummer einrichten; das macht man je Projekt einmal.
3. Beim Export heißt die Datei wie der Plankopf, mit dem Index dahinter: «2701-2-GR-EG-01_VA01.pdf», später «2701-5-GR-EG-01_a.pdf».
- Pages erkennt daran beim Hochladen den Plan, seine Zeile in der Planliste, den Titel und den Index und zeigt es vorher zum Prüfen. Fehlt der Index, bleibt er leer: er gehört in den Plankopf.
- Projekte, die vor dem Office begonnen haben, behalten ihre eigene Codierung; Pages liest auch die ältere Schreibweise («GR_EG_001»).

## Ausgaben aus dem Terminplan anlegen

- Mit der **ersten Planliste** entsteht die Liste «Ausgaben» aus dem Terminplan, wenn es sie noch nicht gibt; «Ausgaben anlegen» geht denselben Weg.
- In der LPH 3 die Zeilen der Bürovorlage (Anlass, Empfänger, Formate), sonst die sieben Abgaben der Aufgabenbibliothek (LPH 5); dazu die Meilensteine derselben Phase, mit denen Pläne das Büro verlassen («an … übergeben, versandt, vorlegen», nicht intern). Nach Datum, ohne Termin am Ende. Ohne passenden Terminplan bleibt es bei der Bürovorlage.
- Den Vorgang im Terminplan findet das Office über Nummer, Code oder eindeutig gleiche Wörter; sonst bleibt eine Ausgabe ohne Datum.
- Nummern der Ausgaben ändern sich nie; eine Liste aus der Vorlage behält deren Reihenfolge.
- Texte: **Projektstartvermerk** (mit dem Protokoll des Projektauftakts M00) und **Kick-off Fachplanung** (M02). Beide füllen sich beim Festhalten ihres Gesprächs (`docs/AUSTAUSCH.md`); was jemand eingetragen hat, bleibt.

## Eine Liste anlegen: aus der Bürovorlage oder leer

Klärungsliste, Entscheidungsliste und die anderen Listen legt man im Reiter «Listen» an: mit den Zeilen der Bürovorlage oder leer («Leer anlegen»). Danach gehört sie dem Projekt: spätere Änderungen an der Vorlage ändern sie nicht. Texte werden mit den Daten des Projekts angelegt (Projekt, Projektleitung, Termine M00 und M02 aus dem Terminplan, Fachplaner aus dem Fachplanerbedarf); der Projektstartvermerk auch mit den Antworten vom Projektbeginn.

**Der Projektstartvermerk füllt sich auf drei Wegen:** beim Anlegen aus dem Projektbeginn, beim Festhalten des Projektauftakts (`docs/AUSTAUSCH.md`) und mit «Vorschläge holen» aus den Unterlagen im Desktop (Vertrag, Vorentwurf, Kostenschätzung, Gutachten), jede Angabe mit Datei und Seite. Eingetragen wird, was angehakt ist; was schon dasteht, bleibt. Honorare kommen nicht hinein, und Dateien oder Ordner mit «privat», «persönlich» oder «vertraulich» im Namen liest dabei niemand.

## Bearbeiten

- In der Zelle schreiben; «Kompakt» oder «Alle Spalten»; Filter je Spalte.
- «Details» zeigt eine Zeile ganz, mit Verlauf (wer hat wann was geändert).
- Arbeiten zwei Personen gleichzeitig an einer Zeile, führt das Office die Felder zusammen.
- Termine als Meilenstein: das Datum kommt aus dem Terminplan des Projekts.
- Ausgabe als Excel, Word oder über «Drucken» als PDF. In Word und PDF kommt nur, was eingetragen ist.

## Wer darf in der Entscheidungsliste «entschieden» setzen, und was daraus wird

- Eine Klärung mit Verantwortlichem und Frist wird eine Aufgabe im Planner.
- Ein Entscheidungspunkt des Auftraggebers wird eine Entscheidung; eine Entscheidung kommt in eine Vorlage.
- «entschieden» setzen darf in der Entscheidungsliste nur das Projektteam, mit Datum, Entscheider und Entscheidung; die KI und der Assistent schlagen nur vor. Was dort entschieden ist, steht im Projektwissen als beschlossen.
- Die Fristen der Listen prüft «Fristen mit dem Terminplan prüfen».

## Die KI der Liste

Der Assistent der Liste (Gespräch je Person und Liste, privat) schlägt aus Protokollen, Mails und Plänen Zeilen vor, jede mit Fundstelle, blau markiert. Erst «Übernehmen» ändert eine Zeile; im Verlauf steht «Vorschlag von der KI, übernommen von …». Dazu: Fragen an die Fachplaner, Fristen gegen den Terminplan, die Bestätigung einer Entscheidung als Mail und Abschnitte einer Vorlage neu formuliert (grün eingefügt, rot gestrichen). Fragt jemand nach einer Vorschrift, schlägt er in den «Vorschriften» des Office nach und nennt die Fundstelle; ein Klick darauf zeigt den Wortlaut. Eine Entscheidung trägt die KI nie ein.

## Zahlen der Varianten

In Entscheidungsliste und Vorlagen holt «Zahlen aus dem Office» je Variante ein Produkt der Produktbibliothek, einen Kennwert (aus einem Preis, dem Datenpool oder der Kostenberechnung) und die Menge aus der Kostenberechnung, jede Zahl mit Fundstelle. «Zahlen holen» lässt die KI unter diesen Kandidaten wählen und vorschlagen. Nach der Entscheidung gibt «In der Produktbibliothek freigeben» das gewählte Produkt im Projekt frei.

## Projektstart (das Muster)

Werkzeuge › Projektstart erklärt, was ein Projekt braucht, damit die KI mitarbeiten kann (Stufen 1 bis 3: was fehlen darf und was nicht), und hält die Bürovorlagen LPH 3 zum Herunterladen bereit: Projektstartvermerk, Planliste und Dokumentenstruktur, Koordination LPH 3, Kick-off Fachplanung (M02) und Entscheidungsvorlage, mit den Grundlagen und Fundstellen, auf denen sie beruhen. Im Projekt arbeitet man mit den Listen, nicht mit den Dateien.
