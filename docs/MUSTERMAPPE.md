# Mustermappe

Im Projekt der Reiter «Mustermappe» in Work, auch unter Werkzeuge › Mustermappe.

## Wozu

Je Themenpaket eine Mappe A3 quer für den Bemusterungstermin mit dem Auftraggeber: Positionen mit dem Code aus dem Plan, Kandidaten aus der Produktbibliothek, Texte und Bilder auf der Seite. Vorgestellt wird im Termin; entschieden wird in der Entscheidungsliste, nicht auf dem Blatt (keine Unterschrift auf den Seiten).

## Aufbau

- **Mappe**: ein Themenpaket (Bodenbeläge, Bäder, Treppen, Fassade, Licht, weitere Entscheidungsfelder) mit Titel, Termin und Stand (Entwurf, dann vorgelegt).
- **Position**: ein Muster mit Code (z. B. BO-01), Bezeichnung, Zonen, Anforderungen, Kosten. Jede Position ist zugleich ein Punkt der Entscheidungsvorlagen und gehört zu einer Entscheidung der Entscheidungsliste.
- **Varianten**: die Kandidaten einer Position, jeweils ein Produkt der Produktbibliothek mit Kennwert und Beleg.
- **Seiten**: Deckblatt, Übersicht, Vergleich (je Position), Material (je Variante), Belagsplan (je Geschoss) und freie Seiten.

## Mappe anlegen, Position hinzufügen, Seiten füllen

1. «Neue Mustermappe»: Themenpaket und Termin wählen. Eine Mappe je Themenpaket.
2. «Position hinzufügen …» (über das «+» bei den Seiten): Code aus dem Plan, Bezeichnung und Strategie. Die Position ist ein Eintrag der Entscheidungsliste; die Kandidaten kommen danach aus der Produktbibliothek. «aus der Mappe nehmen» entfernt sie nur aus der Mappe, in der Entscheidungsliste bleibt sie.
3. Die Seiten entstehen aus Vorlagen. Texte werden direkt auf der Seite geschrieben; Rahmen lassen sich verschieben und in der Größe ändern, Feld für Feld auf dem TBA-Raster (12 × 8 Felder, Kopf- und Fußzeile wie im Archicad-Master, Arial).
4. Name, Hersteller, Serie, Kennwerte und Beschreibung einer Variante lassen sich für diese Mappe anpassen; das ist markiert und lässt sich zurücksetzen. Fotos lassen sich ersetzen (aus der Bibliothek oder ein eigenes Bild) und zuschneiden.

## Bibliothek und Mappe

Eine Seite zeigt einen neuen Stand der Produktbibliothek erst nach «Übernehmen». Aus dem Projekt heraus ändert sich die Bibliothek nie. Im Dokument an den Auftraggeber steht je Zahl nur der Beleg, nie die Fundstelle mit anderen Projekten.

## Anforderungen prüfen

Im Reiter «Position» stehen unter «Anforderungen» die Vorgaben, je Zeile oder mit «·» getrennt, etwa «R10 · Aufbau ≤ 15 mm · Brandverhalten Cfl-s1 · für Fußbodenheizung geeignet». Unter einer Vergleichs- oder Materialseite zeigt «Nur im Büro sichtbar» je Anforderung und Variante: ✓ erfüllt, ✗ nicht erfüllt, ? von Hand prüfen, – keine Angabe. Geprüft wird nach festen Regeln, ohne KI, nur mit den Kennwerten der Variante (aus dem Datenblatt, in der Mappe gegebenenfalls angepasst):

- Klassen: Rutschhemmung R 9 bis R 13, Barfußbereich A bis C, Brandverhalten (mit Rauch s und Abtropfen d; DIN 4102 nur gegen DIN 4102), Nutzungsklasse, AC, PEI;
- Zahlen mit Einheit (≤, ≥, max., mind., bis, ab), auch Formate wie 60 × 60 cm;
- Eignungen wie Fußbodenheizung; sonst: steht etwas dazu in den Kennwerten.

Die Prüfung ist eine Arbeitshilfe, keine Zusicherung; maßgebend sind Datenblatt und Norm. Die Seite für den Auftraggeber zeigt sie nicht.

## Belagsplan

**+ › Belagspläne aus dem Modell** legt je Geschoss und Strategie eine Seite an: den Grundriss im Maßstab, jeden Raum in der Farbe seines Belags, daneben die Legende mit Foto, Produkt und Fläche. Der Grundriss kommt vom letzten Stand, der unter **Modell** abgelegt ist. Dort steht unter **Räume** auch, welcher Raum welchen Belag bekommt; ändert es sich, ändert sich der Plan mit. Ein vorgelegter Stand behält seinen.

- **Eigenschaften › Seite**: Geschoss, Strategie, Maßstab, ob die Flächen in den Räumen stehen und ob der Grundriss um 90° gedreht liegt. Ohne Wahl gilt der größte übliche Maßstab, der in den Rahmen passt; wird der Rahmen kleiner, rechnet der Plan neu.
- Gezeigt werden die Beläge dieser Mappe. Räume ohne Belag, Räume mit einem Belag aus einer anderen Mappe und Flächen, die in der Liste anders sind, stehen unter «Nur im Büro sichtbar», nicht auf dem Blatt.
- Die Farbe ist die des Produkts in der Produktbibliothek, sonst die seines Fotos.

## Zonen und Flächen aus dem Modell

Liegt ein Modell im Projekt, zeigt es unter **Modell › Räume**, welche Räume ein Bodenbelag nach seinen Zonen bedeckt, und misst sie. **Flächen in die Liste** bringt Zonen und Fläche von dort in die Positionen der Mappe. «Im Modell zeigen» an der Entscheidung führt zu den Räumen.

Gelesen werden die Zonen so, wie sie auf der Seite stehen: Räume mit «·» getrennt, dahinter ihre Fläche, das Geschoss dort, wo es nötig ist, «in Strategie B auch …» für das, was nur dort gilt.

## Vorlegen und entscheiden

- «PDF erstellen» erzeugt die Mappe so, wie sie beim Bearbeiten aussieht.
- «Vorlegen und Stand festhalten» hält den vorgelegten Stand mit Datum fest.
- Die Entscheidung des Auftraggebers wird in der Entscheidungsliste eingetragen (mit Datum, Entscheider und Entscheidung). Danach gibt «In der Produktbibliothek freigeben» das gewählte Produkt im Projekt frei.
- «In die Kostenberechnung übernehmen» (in den Eigenschaften der Mappe nach dem Termin, oder an der Zeile der Entscheidungsliste) bringt den Kennwert der gewählten Variante in die Position der Kostenberechnung, mit der die Menge verknüpft ist; sonst wählt man die Position. Der Dialog zeigt Kennwert und Betrag vorher und nachher, Herkunft und Fundstelle (die Entscheidung). Ein Materialpreis ist markiert und nicht vorgewählt. Vorher hält die Kostenberechnung ihren Stand fest.

## Mit dem Assistenten

Der Assistent liest die Mappen eines Projekts mit ihren Positionen, Varianten, Kennwerten und dem, was entschieden oder noch offen ist, und je Variante, wie sie die Anforderungen erfüllt. Er schlägt Entscheidungen nur als Zeile der Entscheidungsliste vor; entscheiden tut der Auftraggeber, eintragen das Projektteam.
