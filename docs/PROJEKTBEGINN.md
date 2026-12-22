# Projektbeginn · Angaben zum Projekt

Seit 22.12.2026. Ein Projekt beginnt vollständig: Fast alles ist zuerst angenommen, und die Arbeit macht daraus Tatsachen.

## Ein neues Projekt

1. Werkzeuge → **Projekte → «+ Neues Projekt»**.
2. Nummer, Name und Team eintragen. Dann die Fragen, soweit bekannt: Auftraggeber, wer entscheidet, Ort, was gebaut wird, womit es beginnt, Termine, Kostenvorgabe, Baurecht, Fachplaner, Unterlagen, was das Haus können muss.
3. Rechts steht, was daraus entsteht: die Meilensteine mit Datum, Karten, Planliste, Ordner und wie viele Fragen offen bleiben.
4. **«Projekt einrichten»**. Vorher wird nichts gespeichert.

**Adresse auswählen:** Beim Tippen erscheinen Vorschläge. Wer einen wählt, hat Postleitzahl, Ort und Bundesland in einem Zug und sieht das Haus auf der Karte; in Bayern auch mit Flurstücken, dazu das Luftbild. Von dort geht es zu Apple Karten oder Google Maps. Steht ein Haus noch nicht auf der Karte, bleibt die getippte Nummer. Ein Flurstück oder eine freie Angabe lässt sich weiter einfach eintragen.

Es genügen Nummer, Name und die Leistungsphase. Alles andere lässt sich später beantworten oder ändern.

## Was dabei entsteht

- **Terminplan** aus dem Muster der Phase (LPH 1 und 2, LPH 3 oder LPH 5), mit bayerischen Feiertagen und der Weihnachtspause. Bei LPH 1 und 2 liegt die Schlusspräsentation auf dem zugesagten Tag. Reicht die Zeit nicht, nennt das Office den frühesten.
- **Karten** im Planner, mit Terminen; die der Projektleitung sind ihr zugewiesen. Karten mit einer Bedingung kommen erst, wenn sie zutrifft («Aus der Bibliothek …»).
- **Planliste** mit Plannummern aus der Projektnummer (2701-2-GR-EG-01) und die **Ausgaben** aus dem Terminplan. Erst die Planliste, dann der Plankopf in Archicad.
- **Neun Ordner** auf dem Desktop; hochgeladene Unterlagen liegen schon im passenden.
- **Offene Fragen** unter «Braucht Sie», die wichtigste zuerst: den Terminplan prüfen und festlegen. Steht die Projektleitung noch nicht fest, kommt diese Frage davor; bis sie eingetragen ist, gibt die Büroleitung aus und legt fest.

Beginnt ein Projekt mit LPH 8, entsteht der Bauzeitenplan später aus der Kostenberechnung; für LPH 4, 6 und 7 gibt es hier noch kein Muster.

## Antworten, die sich ergeben

Ist der Auftraggeber privat, entscheidet er selbst; die Frage danach entfällt («Jemand anders» ändert es). Fehlt bei der Kostenvorgabe netto oder brutto, fragt das Office genau danach und nennt den Unterschied in Euro.

## Später ändern

In den Projekten steht bei jedem Projekt **«Angaben»**. Jede Antwort speichert für sich; der frühere Wert bleibt darunter stehen. Eine Antwort trägt nur dann ein Zeichen, wenn es zählt: «angenommen» (noch nicht vereinbart), «belegt» (mit Fundstelle), «offen».

Fehlt einem laufenden Projekt etwas, zum Beispiel die Karten oder die Planliste, steht rechts «Lässt sich ergänzen». Was es schon gibt, bleibt, wie es ist.

## Technik

Adresse: `adresse-feld.js` und `.css` (auch in der Machbarkeit). Vorschläge von Photon (OpenStreetMap), Karte von basemap.de, Flurstücke und Luftbild von den Vermessungsämtern; an den Suchdienst geht nur der getippte Text. Der Punkt steht als `punkt` (Breite, Länge) bei der Angabe «ort».

- `projektangaben-kern.js`: Fragen, Ableitungen, offene Fragen, Ordner (ohne Oberfläche). `projektbeginn-einrichten.js`: Vorschau und Schritte, jeder für sich; ein zweiter Lauf ergänzt nur, was fehlt. `projektbeginn.html/.js/.css`: die Seite (`?projekt=<id>` für ein laufendes Projekt, `&frage=<schlüssel>` springt zu einer Frage).
- Daten: `office_projekt_angaben` (je Projekt und Schlüssel eine Zeile, frühere Werte in `verlauf`), `office_projekt_fragen`. Lesen und schreiben: Projektteam, Projektleitung, Admins.
