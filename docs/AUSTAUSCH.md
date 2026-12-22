# Austausch · was das Büro verlässt

Seit 22.12.2026. Work → Projekt → **Austausch**. Pläne hineinziehen, ansehen, was auffällt, ausgeben. Danach steht in allen Listen, was hinausging, an wen und mit welchem Index.

## Vorbereiten

1. **«Als Nächstes»** zeigt die Ausgaben aus dem Terminplan, die nächste oben. «Vorbereiten» öffnet sie; die Empfänger stehen schon da. «Etwas anderes ausgeben» ist für alles, was nicht im Terminplan steht.
2. **Alle Dateien auf einmal hineinziehen:** Pläne als PDF, dazu DWG, IFC und Unterlagen. Das Office liest jeden Plankopf: Nummer, Index, Titel, Maßstab, Datum. Austauschdateien legt es zu ihrem Plan. Denselben Plan noch einmal hineinziehen ersetzt ihn.
3. **«Bitte ansehen»** nennt nur Zweifel: kein Index, zwei Pläne mit einer Nummer, geändert bei gleichem Index, «Flur-Nr. XXX» im Plankopf. Steht dort nichts, ist nichts zu tun.

Ein Index wird nie erfunden. Steht er weder im Plankopf noch im Dateinamen, fragt das Office.

## Änderungen

- Zu jedem Plan, von dem es eine frühere Fassung gibt, schlägt das Office den **Änderungsvermerk** vor: «Küche 15,1 statt 14,2 m²». Er lässt sich überschreiben und geht in Planliste, Pages und Nachricht.
- Ein Klick auf das Bild legt beide Fassungen **übereinander**: rot stand nur im alten Plan, blau steht nur im neuen.
- Verglichen wird auf dem eigenen Rechner, ohne KI. Ein Scan ohne Text lässt sich nur als Bild vergleichen.

## Nicht im Paket

Pläne, die laut Aufgabenbibliothek zu dieser Abgabe gehören und fehlen. Was blau ist, kündigt die Nachricht als «folgt» an; ein Klick nimmt es heraus. Was schon einmal ausgegeben ist und jetzt nicht dabei liegt, steht als «weiter gültig».

## Nachricht

- Sie entsteht aus dem Paket: was dabei ist, was neu ist, was folgt, bis wann eine Antwort nötig ist. Die Frist kommt aus dem Terminplan; ist die Zeit nach einer späten Ausgabe zu knapp, steht keine da.
- An Fachplaner klingt sie anders als an die Bauherrschaft: Sie sagt, welche Pläne überholt sind und wann der Beitrag gebraucht wird.
- Jeder Satz lässt sich ändern. «Neu schreiben» holt den Vorschlag zurück.

## Ausgeben

- Vorbereiten kann das ganze Team. **Ausgeben kann nur die Projektleitung** (oder ein Admin). Alle anderen klicken «Der Projektleitung vorlegen»; sie bekommt eine Mitteilung und sieht die Ausgabe unter «Braucht Sie».
- Das Office schreibt in einem Zug: Liste «Ausgaben», Planliste (Index, Datum, Änderung), Pages, wenn gewünscht, den Vorgang im Terminplan und die Prüfpunkte der Karte, die sich belegen lassen. Geht ein Teil nicht, wird nichts geschrieben.
- Das Office verschickt keine E-Mail. «E-Mail öffnen» füllt Betreff und Text im eigenen Programm; «Paket laden» gibt alle Dateien mit der Planliste als ZIP.

## Danach

- Was ausgegeben ist, bleibt. Eine Ausgabe lässt sich nicht ändern, ihre Dateien lassen sich im Desktop nicht löschen. Was dazukommt, ist eine **Nachlieferung**.
- **«Wer hat welchen Stand»** zeigt, wer noch mit einem überholten Plan arbeitet. Der Assistent weiß es auch.
- Die Dateien liegen im Desktop unter «03 Pläne / Ausgaben» (ohne den Ordner «03 Pläne» unter «Ausgaben»), je Ausgabe ein Ordner mit ihrem Datum.

## Technik

- `austausch.html` mit `austausch.js` (Seite) und `austausch-dateien.js` (Dateien). Ohne DOM: `plankopf-kern.js` (lesen), `plan-vergleich.js` (vergleichen), `ausgabe-kern.js` (zuordnen, prüfen, Nachricht, Register), `pdf-blatt.js` (Planliste als Blatt).
- Daten: `office_ausgaben`. `office_ausgabe_ausgeben` schreibt mit den Rechten der Person, die ausgibt, alles oder nichts.
- Adresse: `austausch.html?projekt=…`, dazu `ausgabe=`, `zeile=` (Liste «Ausgaben») oder `vorgang=` (Terminplan).
