# Modell

Das Haus aus Archicad im Office. Sie exportieren eine IFC-Datei, das Office zeigt das Haus, prüft es nach den Modellierregeln des Büros, misst, was das Baurecht braucht, und zählt die Mengen für die Kostenberechnung.

Öffnen: im Projekt, Reiter **Modell**. Eine IFC-Datei auf dem Desktop des Projekts öffnet ebenfalls hier.

Gelesen wird auf Ihrem Gerät. So lässt sich eine Datei während der Arbeit beliebig oft prüfen, ohne dass sie ins Projekt kommt. Erst **Im Projekt ablegen** gibt sie dem Team, dem Baurecht und den Assistenten.

## Export aus Archicad

Einmal je Archicad-Datei, am besten in der Bürovorlage, einen eigenen Übersetzer anlegen: **Ablage › Interoperabilität › IFC › IFC-Übersetzer**, den «Allgemeinen Übersetzer» duplizieren und «TBA Office» nennen. In seiner Voreinstellung **Datenkonvertierung**:

| Einstellung | Stand | Wofür |
|---|---|---|
| Klassifizierungen | an, alle | Kostengruppe je Bauteil |
| Element-Eigenschaften | an, alle | Bauteiltyp, Umbau-Status |
| Archicad IFC-ID behalten | an | dasselbe Bauteil im nächsten Stand wiederfinden |
| Elementparameter | aus | sie machen die Datei um ein Vielfaches größer |

Dann bei jedem Export:

1. Im 3D-Fenster einblenden, was zum Haus gehört: Bauteile, Räume und das Gelände. Pläne, Möbel und Fachmodelle ausblenden.
2. **Ablage › Sichern als**, Dateityp IFC, Übersetzer «TBA Office».
3. Im Office **IFC-Datei wählen** oder die Datei auf die Seite ziehen.

## Was im Modell stehen muss

- **Kostengruppe** und **Bauteiltyp** wie in der Anleitung zur Kostenberechnung, Teil III. Fehlt eine Kostengruppe, ordnet das Office das Bauteil nach derselben Tabelle zu und sagt es dazu.
- **Räume** mit Nummer und Name. Am Namen erkennt das Office, was ein Aufenthaltsraum ist: «Wohnen» ist einer, «Bad», «Flur» oder «Abstellraum» nicht.
- **Das Gelände** mit dem Freifläche-Werkzeug, die Element-ID beginnt mit «Gelände». Ohne Gelände bleibt offen, wie hoch der oberste Fußboden liegt, und damit die Gebäudeklasse.
- **Geschosse** mit ±0,00 auf dem fertigen Fußboden oder auf der Rohdecke, jedes Bauteil in seinem Geschoss. Der Fußbodenaufbau ist ein eigenes Bauteil; bis zu seiner Oberkante misst das Office.

## Ansehen

Ziehen dreht, mit zwei Fingern oder der rechten Maustaste verschieben, Rad oder zwei Finger holen heran. Links die Geschosse: Ein Tippen schneidet das Haus auf 1,20 m über dem Fußboden auf. **Von oben** zeigt es wie im Grundriss, **Ganzes Haus** führt zurück.

Ein Bauteil antippen nennt Kostengruppe, Bauteiltyp, Aufbau, Maße und Menge. **Alle Eigenschaften** zeigt, was Archicad mitgegeben hat. **Eindeutige ID kopieren** hilft beim Wiederfinden in Archicad, mit «Suchen & Aktivieren».

## Prüfen

**Fehler** verfälschen Mengen oder Maße. Was unter **Ansehen** steht, ist meist ein Versehen, kann aber richtig sein. **Hinweise** sind gut zu wissen. Ein Tippen auf den Befund lässt die Bauteile leuchten; darunter steht, welche es sind, und der Weg zur Regel des Büros.

| Geprüft wird | Gefunden wird zum Beispiel |
|---|---|
| Kostengruppen | Bauteile ohne, eine Innenwand als Außenwand, Ganzes und Teile doppelt klassifiziert |
| Bauteiltypen | keiner eingetragen, ein Code mit zwei verschiedenen Aufbauten |
| Bauteile | doppelt an derselben Stelle, Decken, die sich überdecken, eine Wand, die 3 cm vor der Decke endet, eine vergessene Kopie neben dem Haus |
| Geschoss und Lage | Bauteile im falschen Geschoss, «außen» angegeben und innen gelegen |
| Räume | überdecken sich, doppelte Nummern, Flächen ohne Raum |
| Baurecht | Aufenthaltsräume, die zu niedrig sind oder zu wenig Fenster haben, nach der Bauordnung des Landes |

**Ist so gewollt** nimmt einen Befund aus der Liste, für das ganze Team und auch im nächsten Stand. Kommt ein weiteres Bauteil dazu, steht er wieder da.

## Zurück nach Archicad

**Liste für Archicad** speichert alle offenen Befunde als BCF-Datei, jeden mit seinen Bauteilen, einem Bild und dem Blick darauf.

1. In Archicad **Dokumentation › Issue-Organisator** öffnen.
2. **Zusätzliche Einstellungen › Importieren**, die Datei wählen. Das Fenster «IFC-Dateien lokalisieren» lässt sich übergehen: Archicad erkennt seine Bauteile an ihrer IFC-ID.
3. Ein Issue doppelt anklicken, die Bauteile auswählen, berichtigen.

Danach neu exportieren und wieder prüfen. Derselbe Befund behält seine Kennung; beim nächsten Import ist er für Archicad derselbe Issue.

## Baurecht

Gemessen werden der oberste Fußboden und die Fensterbrüstung über dem Gelände, die Geschosse über der Erde, ihre Umrisse und die Höhe des Hauses. Unter jeder Zahl steht, woran sie gemessen ist; ein Tippen zeigt die Stelle.

Das Gelände zählt rund um das Haus im Mittel, einen halben Meter vor der Wand gemessen. Der Umriss eines Geschosses ist auf 10 cm genau: Liegt ein Wert so knapp an einer Grenze, entscheidet der Plan.

Liegt der Stand im Projekt, rechnet der Reiter **Baurecht** mit diesen Maßen. Sie gehen dem vor, was das Office in den Unterlagen gelesen hat. Was jemand im Baurecht selbst einträgt, geht dem Modell vor. Hat das Projekt mehrere Häuser, fragt das Office beim Ablegen, welches das Modell zeigt.

Ob das Haus frei steht und ob es den Bebauungsplan einhält, sagt kein Modell. Danach fragt das Baurecht.

## Räume und Mengen

**Räume** zeigt den Grundriss mit Namen und Flächen, je Geschoss die Summe und die lichte Höhe bis zur Decke. Ein «~» heißt schräge Decke, im Mittel gemessen. **Als Excel** gibt die Liste mit.

**Mengen** fasst die Bauteile je Kostengruppe zusammen: Wände eine Seite ohne Öffnungen, Decken und Dächer die Oberseite, Fenster und Türen Breite mal Höhe. Abbruch, Möbel und Technik zählen nicht mit.

In die Kostenberechnung kommen sie dort über **Mengen aus Archicad**: den abgelegten Stand des Projekts wählen, oder die IFC-Datei selbst. Die Vorschau zeigt wie bei der Excel-Auswertung, was neu, geändert oder entfallen ist; erst «Übernehmen» schreibt.

## Stände vergleichen

Jedes **Im Projekt ablegen** ist ein Stand. Unter **Stände** lässt sich der offene mit jedem früheren vergleichen: Grün ist neu, Orange geändert, Rot entfallen. Darunter steht, was sich an jedem Bauteil geändert hat, und der Unterschied der Mengen je Kostengruppe.

Ein kopiertes oder neu gezeichnetes Bauteil hat in Archicad eine neue ID: Es gilt als neu, das alte als entfallen, auch wenn es gleich aussieht.

Gepackt passen 50 MB in das Projekt, das sind einige hundert MB IFC. Auf dem Telefon öffnet ein großes Modell erst, wenn Sie es verlangen.
