# Planner · Karten aus der Bibliothek

Seit 22.12.2026. Die Prüfpunkte des Büros kommen mit einem Klick in den Planner eines Projekts, in neue wie in laufende Projekte. Vorher ließen sie sich nur im Muster ansehen.

## Karten anlegen

1. Work → Projekt → **Planner → «Aus der Bibliothek …»**.
2. Leistungsphase wählen (LPH 1 und 2, LPH 3, LPH 5 oder LPH 6 und 7). Vorgeschlagen ist die Phase des Terminplans, dessen Karten noch fehlen.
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

## Nach Wochen (seit 23.12.2026)

Oben links im Planner stehen **Board** und **Wochen**. «Wochen» zeigt dieselben Karten, verteilt auf Kalenderwochen, und beantwortet die Frage, die am Montag zählt: Was mache ich diese Woche?

- **Jede Woche eine Zeile:** welche Abgabe oder Entscheidung in ihr liegt oder zu welcher Abgabe sie führt, und wie viel fertig wird oder beginnt. Diese und die nächste Woche sind aufgeklappt.
- **Darin zwei kurze Listen:** «Fertig werden» und «Beginnen». Darunter steht, was weiterläuft.
- **Zuerst «Noch offen»:** was aus früheren Wochen liegen blieb. Ganz unten: Karten ohne Termin.
- **«Nur meine»** oder eine Person im Filter zeigt die Wochen dieser Person.
- Abhaken, eine Karte öffnen und alles andere geht wie im Board.

Die Tage kommen aus dem Terminplan. Hat sich dort etwas verschoben, stehen die Wochen schon richtig, auch wenn eine Karte noch ihren alten Termin trägt; «Termine übernehmen …» bringt die Karten nach.

Im Muster-Planner (LPH 1 und 2, LPH 3, LPH 5) gibt es dieselbe Ansicht als Woche 1, 2, 3 …, und die Anleitungen der Leistungsphasen beginnen damit, dort auch getrennt nach Projektleitung und Mitarbeiter/in.

## LPH 6 und 7: je Vergabe (seit 23.12.2026)

- Die Bibliothek beschreibt eine Vergabe, ein Projekt hat viele. Darum wählt man, für welche Vergaben Karten entstehen; vorgewählt ist, was läuft oder in den nächsten acht Wochen beginnt. Die anderen kommen später über denselben Weg dazu.
- Je Vergabe ein Bucket «VE 05 · Fenster und Außentüren» mit fünf Karten: Leistungsverzeichnis, Kostenkontrolle und Vergabeunterlagen, Angebotsphase, Prüfen und werten, Vergabevorschlag und Auftrag. Darin stehen alle Prüfpunkte der Bibliothek. Die Grundlagen (drei Karten) gibt es einmal je Projekt.
- Stellt die Fachplanung das LV auf (Heizung, Lüftung, Sanitär, Elektro), enthält die erste Karte das Prüfen dieses LV statt Mengen und Beschreibung.
- Die Termine kommen aus dem Vergabeterminplan. Ohne ihn, oder solange er ein Entwurf ist, entstehen keine Karten; der Dialog sagt, was fehlt.
- Wer mit diesen Karten arbeitet, erfährt unter «Braucht Sie» drei Wochen vorher, welche Vergabe als Nächste beginnt, mit «Karten anlegen …».

## Eine Karte schließen

Eine Karte aus der Bibliothek darf schließen, obwohl ein Prüfpunkt offen blieb. Das Office zeigt dann die offenen Punkte; was nicht abgehakt wird, steht danach als «nicht gemacht» in der Karte. Andere Aufgaben schließen wie immer, ohne Rückfrage.

## Zurück in den Terminplan

Sind alle Karten eines Vorgangs erledigt, steht über dem Board eine Zeile: «Alle Karten zu … sind erledigt. Im Terminplan abschließen …». Nach dem Klick bekommt der Vorgang den Stand «Abgeschlossen» und das Ist-Ende (vorgeschlagen ist der Tag der letzten Karte). Geplante Termine ändern sich dadurch nicht. «Später» blendet die Zeile bis zum nächsten Besuch aus.

Umgekehrt holt «Termine aus Terminplan» verschobene Termine in die Karten, wie bisher.

## Technik

- `app/planner-bibliothek.js`: Zuordnung, Zeilen, Rückweg (ohne Oberfläche, getestet mit den echten Mustern). `app/planner-bibliothek-dialog.js`: Dialog und Schreiben. `app/planner-terminplan-sync.js`: Termine.
- Jede Karte trägt `client_key` «lph5-bibliothek:<Projekt>:<Code>» (einmalig) und in `metadata.office_planner` Code, Version der Bibliothek und die Verbindung (`terminplan`).
- Prüfpunkte: `checklist[{id,text,done,nicht_gemacht,beleg}]`. `beleg` ist der Satz, mit dem ein Werkzeug des Office den Punkt belegt (seit 22.12.2026 die Machbarkeit für die LPH 1 und 2); er steht in der Karte unter dem Punkt.
- LPH 6 und 7: `einheiten()` liest die Vergaben aus dem Terminplan, `jeVergabe()` macht daraus eine Bibliothek in der Form der anderen Phasen. Codes `VE05.S2` bis `VE05.S6`, Grundlagen `VE00.S1` bis `VE00.S3`; die Prüfpunkte behalten die Codes der Bibliothek, damit der Musterabgleich sie findet.
