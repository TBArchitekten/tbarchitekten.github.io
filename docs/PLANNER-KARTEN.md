# Planner · Karten aus der Bibliothek

Seit 22.12.2026. Die Prüfpunkte des Büros kommen mit einem Klick in den Planner eines Projekts, in neue wie in laufende Projekte. Vorher ließen sie sich nur im Muster ansehen.

## Karten anlegen

1. Work → Projekt → **Planner → «Aus der Bibliothek …»**.
2. Leistungsphase wählen (LPH 1 und 2, LPH 3 oder LPH 5). Vorgeschlagen ist die Phase des Terminplans, dessen Karten noch fehlen.
3. Das Ergebnis ansehen: wie viele Karten ihren Termin aus dem Terminplan bekommen, welche zu prüfen sind, welche ohne Termin bleiben.
4. «Karten anlegen». Buckets, Karten, Prüfpunkte und die Verbindung zum Terminplan entstehen zusammen. «Rückgängig» nimmt alles wieder zurück.

Vor dem Klick wird nichts geschrieben. Karten, die es im Projekt schon gibt (auch im Archiv), entstehen nicht noch einmal.

## Was der Dialog fragt

- **Bitte prüfen:** Der Vorgang heißt im Projekt anders als im Muster. Der Vorschlag kommt aus dem Namen; ein anderer Vorgang oder «ohne Termin» lässt sich wählen.
- **Termin schon vorbei:** In einem laufenden Projekt ist manches fertig. Was abgehakt ist, entsteht als erledigte Karte.
- **Nur, wenn es zutrifft:** Karten mit einer Bedingung («Bedingt: …») sind abgewählt, bis jemand sagt, dass sie zutreffen.
- **Zuweisen:** Auf Wunsch gehen die Karten der Projektleitung gleich an die Projektleitung des Projekts.
- **Verbinden:** Gab es die Karten vor dem Terminplan, bekommen sie hier nachträglich ihren Termin.

Ein Vorgang gilt nur dann als gefunden, wenn ID und Name zusammenpassen oder ein Name eindeutig passt: in einem gewachsenen Terminplan kann dieselbe ID etwas anderes heißen.

## Eine Karte schließen

Eine Karte aus der Bibliothek darf schließen, obwohl ein Prüfpunkt offen blieb. Das Office zeigt dann die offenen Punkte; was nicht abgehakt wird, steht danach als «nicht gemacht» in der Karte. Andere Aufgaben schließen wie immer, ohne Rückfrage.

## Zurück in den Terminplan

Sind alle Karten eines Vorgangs erledigt, steht über dem Board eine Zeile: «Alle Karten zu … sind erledigt. Im Terminplan abschließen …». Nach dem Klick bekommt der Vorgang den Stand «Abgeschlossen» und das Ist-Ende (vorgeschlagen ist der Tag der letzten Karte). Geplante Termine ändern sich dadurch nicht. «Später» blendet die Zeile bis zum nächsten Besuch aus.

Umgekehrt holt «Termine aus Terminplan» verschobene Termine in die Karten, wie bisher.

## Technik

- `app/planner-bibliothek.js`: Zuordnung, Zeilen, Rückweg (ohne Oberfläche, getestet mit den echten Mustern). `app/planner-bibliothek-dialog.js`: Dialog und Schreiben. `app/planner-terminplan-sync.js`: Termine.
- Jede Karte trägt `client_key` «lph5-bibliothek:<Projekt>:<Code>» (einmalig) und in `metadata.office_planner` Code, Version der Bibliothek und die Verbindung (`terminplan`).
- Prüfpunkte: `checklist[{id,text,done,nicht_gemacht,beleg}]`. `beleg` ist der Satz, mit dem ein Werkzeug des Office den Punkt belegt (seit 22.12.2026 die Machbarkeit für die LPH 1 und 2); er steht in der Karte unter dem Punkt.
- LPH 6 und 7 fehlen noch: ihre Karten entstehen je Vergabeeinheit.
