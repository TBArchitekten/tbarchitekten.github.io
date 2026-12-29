# Modell

Das Haus aus Archicad im Office. Sie exportieren eine IFC-Datei, das Office zeigt das Haus, prüft es nach den Modellierregeln des Büros, misst, was das Baurecht braucht, und zählt die Mengen für die Kostenberechnung. An jedem Bauteil steht, was es kostet, woraus es ist und was daran noch zu entscheiden ist; der Grundriss zeigt, welcher Belag in welchem Raum liegt.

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
- **Räume** mit Nummer und Name. Am Namen erkennt das Office, was ein Aufenthaltsraum ist: «Wohnen» ist einer, «Bad», «Flur» oder «Abstellraum» nicht. Name und Raumkategorie führen auch zu den Belägen.
- **Das Gelände** mit dem Freifläche-Werkzeug, die Element-ID beginnt mit «Gelände». Ohne Gelände bleibt offen, wie hoch der oberste Fußboden liegt, und damit die Gebäudeklasse.
- **Geschosse** mit ±0,00 auf dem fertigen Fußboden oder auf der Rohdecke, jedes Bauteil in seinem Geschoss. Der Fußbodenaufbau ist ein eigenes Bauteil; bis zu seiner Oberkante misst das Office.

## Ansehen

Ziehen dreht, mit zwei Fingern oder der rechten Maustaste verschieben, Rad oder zwei Finger holen heran. Links die Geschosse: Ein Tippen schneidet das Haus auf 1,20 m über dem Fußboden auf. **Von oben** zeigt es wie im Grundriss, **Ganzes Haus** führt zurück.

Ein Bauteil antippen nennt Kostengruppe, Bauteiltyp, Aufbau, Maße und Menge, und was das Projekt sonst darüber weiß: Kosten, Entscheidung, Produkt. **Alle Eigenschaften** zeigt, was Archicad mitgegeben hat. **Eindeutige ID kopieren** hilft beim Wiederfinden in Archicad, mit «Suchen & Aktivieren».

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

## Räume

**Räume** zeigt den Grundriss mit Namen und Flächen, je Geschoss die Summe und die lichte Höhe bis zur Decke. Ein «~» heißt schräge Decke, im Mittel gemessen. **Als Excel** gibt die Liste mit.

### Beläge

Führt die Entscheidungsliste Muster für die Böden, lässt sich der Grundriss danach färben, bei zwei Strategien mit **Beläge A** und **Beläge B**. Je Muster steht da, welche Fläche es im Modell bedeckt und was sie kostet: nach dem Kennwert der empfohlenen oder entschiedenen Variante, sonst nach dem Kostenrahmen des Musters. Ein Muster antippen zeigt nur seine Räume.

- **Welcher Belag in welchen Raum gehört**, liest das Office aus den Zonen des Musters, «Büro 30 · Flur EG 12 m²» etwa. Es zählen Raumnummer, Name, Raumkategorie und Geschoss, das Genauere zuerst: «Flur» meint alle Flure, «Flur EG» nur die im Erdgeschoss.
- **Einen Raum umziehen:** neben dem Raum ein anderes Muster wählen. Das gilt für diese Strategie und für das ganze Team, und es geht dem Text vor.
- **ohne Belag** sind Räume, die kein Muster nennt; **zweimal in der Liste** stehen Räume, die zwei Muster gleich genau nennen.
- Was in den Zonen nach «dazu» steht, «dazu die Treppen» etwa, zählt nicht zur Fläche des Musters und steht für sich.

Nennt die Liste eine andere Fläche als das Modell, steht sie daneben. **Flächen in die Liste** zeigt, was sich an Zonen und Flächen ändert, und schreibt es nach Ihrem Ja in die Entscheidungsliste; die Mustermappe zeigt dann dasselbe.

Aus dem abgelegten Stand macht die Mustermappe Belagspläne im Maßstab, je Geschoss und Strategie eine Seite: dort **+ › Belagspläne aus dem Modell**.

## Bauteile

**Bauteile** verbindet das Modell mit dem Projekt. Der Faden ist der **Bauteiltyp**: «AW-01» steht an der Wand im Modell, an der Position der Kostenberechnung, als Kürzel am Aufbau und als Code am Muster. «AW 1» und «AW-01» gelten als derselbe.

Oben steht, was die Bauteile des Modells zusammen kosten, netto wie in der Kostenberechnung. Darunter nimmt das Haus die Farbe der Frage an, die Sie stellen:

| Frage | Das Haus zeigt |
|---|---|
| Preis | woher der Preis kommt: Angebot, Kennwert oder Annahme. Fehlt an einem Bauteil ein Preis, steht es unter «ohne Preis»; sonst zählt, woher der größte Teil des Betrags stammt. |
| Entscheidung | entschieden, beim Bauherrn oder noch offen, nach der Entscheidungsliste |
| Material | die Farbe des Produkts: des entschiedenen, sonst dessen, das im Projekt diesen Code trägt oder im Aufbau steht. Ohne eingetragene Farbe gilt die seines Fotos. |
| Vergabe | wie weit das Gewerk ist, das dieses Bauteil baut: beauftragt, Angebote da, ausgeschrieben, geplant oder noch offen. Orange heißt: Der nächste Schritt ist überfällig. Diese Frage gibt es, sobald das Projekt Vergaben oder einen Bauzeitenplan hat. |

- Eine Farbe antippen lässt nur diese Bauteile stehen, noch einmal antippen hebt es auf.
- **Suchen** nimmt mehrere Worte zugleich: «AW-01 EG», «KG 334», «Putz».
- Ist links ein Geschoss gewählt, zählen nur seine Bauteile.
- Eine Zeile antippen zeigt ihre Bauteile am Haus und darunter Positionen, Entscheidungen, Produkte und Aufbau. Ein Bauteil im Bild antippen öffnet seine Zeile.
- **Als Excel** nimmt mit, was in der Liste steht, Bauteil für Bauteil, mit dem Anteil am Betrag; mit Vergaben oder Bauzeitenplan auch Gewerk, Stand der Vergabe und Einbau.

Unter **Vergabe** steht jedes Gewerk mit seinem Betrag; der Putz einer Wand zählt beim Putz, nicht beim Rohbau. Beauftragt ist ein Gewerk, wenn sein Auftrag in der Kostenverfolgung steht oder im Bauzeitenplan oder Vergabeterminplan als erledigt eingetragen ist. Ein Datum allein ist ein Plan. Angebote zählen, sobald sie im LV oder im Kostenvergleich stehen; Bieter werden hier nicht genannt.

### Varianten am Haus ansehen

Hat ein Bauteil eine Entscheidung mit Varianten, nennt jede ihren Unterschied zur Kostenberechnung von heute. Antippen zeigt sie: Das Bauteil nimmt ihr Material an, Zeile und Summe rechnen mit. Das geht mit mehreren Entscheidungen zugleich; **Wie gerechnet** führt zurück.

Geändert wird dabei nichts. Entschieden wird in der Entscheidungsliste, und von dort kommt der Preis in die Kostenberechnung.

Den Unterschied gibt es, wenn die Menge der Variante aus der Kostenberechnung stammt und ihr Kennwert ein eingebauter Preis ist. Sonst steht der Grund da, zum Beispiel «nur Material» oder «nicht verknüpft».

### Welche Position zu welchem Bauteil gehört

- Eine Position mit Bauteiltyp gilt für die Bauteile dieses Typs, auch wenn sie in einer anderen Kostengruppe steht, wie Putz und Dämmung einer Wand. Ist das Feld leer, zählt ein Code am Anfang der Bezeichnung: «AW-01 Außenputz».
- Ohne Bauteiltyp gilt sie für die Bauteile ihrer Kostengruppe, die nicht schon genauer gerechnet sind. Nennt die Bezeichnung eine Art, «Haustür» etwa, gilt sie nur für diese. Das geht auch auf der 2. Ebene: «330» verteilt sich nach der Fläche auf Wände, Fenster und Türen.
- Was kein Bauteil im Modell hat, die Baustelleneinrichtung etwa, steht unter **Nicht im Modell**.

Über der Liste steht, was nicht zusammenpasst: Bauteiltypen, die in der Kostenberechnung fehlen, und Mengen, die im Modell anders sind. Beides klärt sich dort mit **Mengen aus Archicad**.

### Hin und zurück

**Im Modell zeigen** steht in den Details einer Position, an einer Entscheidung der Entscheidungsliste, beim Produkt unter «Verwendet in», am Vorgang des Bauzeitenplans und am LV. Das Modell zeigt dann nur diese Bauteile, bei einem Bodenbelag seine Räume; **Alle Bauteile** hebt es auf. Umgekehrt öffnet jede Position, jede Entscheidung und jedes Produkt hier sein Werkzeug.

## Bauablauf

Hat das Projekt einen Bauzeitenplan, wächst das Haus hier nach seinen Vorgängen. Der Regler geht vom ersten Tag am Haus bis zur Übergabe, **Abspielen** läuft ihn ab. Blau ist, woran an diesem Tag gearbeitet wird; was noch kommt, steht als feine Linie da. Die Striche unter dem Regler sind Meilensteine, der orange ist heute.

Daneben stehen die Vorgänge des Tages, was danach kommt und der nächste Meilenstein. Ein Vorgang angetippt zeigt alle seine Bauteile, ein Bauteil angetippt alle seine Vorgänge.

Zugeordnet wird von selbst, zu verknüpfen ist nichts:

- Das **Gewerk** kommt aus der Position der Kostenberechnung, ohne Position aus der Kostengruppe. Eine Außenwand hat mehrere: Rohbau, Außenputz, Innenputz. Ein Fußboden hat die seiner Schichten, etwa Estrich und Parkett.
- Unter den Vorgängen dieses Gewerks zählen die Worte: das Bauteil («Wände», «Fenster»), innen oder außen, das Geschoss («Decke über Untergeschoss»).
- In einem Vorgang wächst das Haus von unten nach oben, jedes Bauteil so lange wie sein Anteil an der Menge. Das ist eine Annahme für das Bild, kein Termin.

**Hinter dem Plan** leuchtet orange, was heute fertig sein sollte und es nach dem Fortschritt im Bauzeitenplan nicht ist. Trägt dort niemand den Fortschritt ein, steht nichts da. Was wirklich begonnen oder geendet hat (Ist-Anfang, Ist-Ende), geht dem Plan vor.

**Ohne Gegenstück** nennt die Vorgänge, zu denen das Modell kein Bauteil hat, wie Haustechnik und Garten, und die Bauteile ohne Vorgang. Passt etwas nicht, hilft der Name oder das Gewerk des Vorgangs im Bauzeitenplan.

## Mengen

Gemessen werden Wände auf einer Seite ohne Öffnungen, Decken und Dächer auf der Oberseite, Fenster und Türen Breite mal Höhe. Abbruch, Möbel und Technik zählen nicht mit.

In die Kostenberechnung kommen die Mengen dort über **Mengen aus Archicad**: den abgelegten Stand des Projekts wählen, oder die IFC-Datei selbst. Die Vorschau zeigt wie bei der Excel-Auswertung, was neu, geändert oder entfallen ist; erst «Übernehmen» schreibt.

## Der Bauherrschaft zeigen

**Stände → In Pages zeigen** legt den offenen Stand als leichte Fassung in Pages ab: das Haus, seine Geschosse, Namen und Flächen der Räume. Wer es sieht, sagt die Projektleitung dabei selbst. Preise, Kostengruppen und Bauteiltypen bleiben im Büro. Die vorgelegten Entscheidungen lassen sich dort am Haus ansehen, jede Variante in der Farbe ihres Materials (`docs/PAGES.md`).

Vorher lohnt ein Blick auf die Namen der Räume: Die Bauherrschaft liest sie so, wie sie in Archicad stehen. Bauteile auf «Abbruch» und was weit neben dem Haus liegt, kommen nicht mit.

## Stände vergleichen

Jedes **Im Projekt ablegen** ist ein Stand. Unter **Stände** lässt sich der offene mit jedem früheren vergleichen: Grün ist neu, Orange geändert, Rot entfallen. Darunter steht, was sich an jedem Bauteil geändert hat, und der Unterschied der Mengen je Kostengruppe.

Ein kopiertes oder neu gezeichnetes Bauteil hat in Archicad eine neue ID: Es gilt als neu, das alte als entfallen, auch wenn es gleich aussieht.

Gepackt passen 50 MB in das Projekt, das sind einige hundert MB IFC. Auf dem Telefon öffnet ein großes Modell erst, wenn Sie es verlangen.
