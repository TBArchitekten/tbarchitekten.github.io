# Muster-Terminplan LPH 1 und 2 · Hinweise

Stand: 22.12.2026 · v0.1, Entwurf. Erzeugt aus `scripts/lph2/muster.mjs`, nie von Hand.

## Wozu

- Grundlagenermittlung (LPH 1) und Vorplanung (LPH 2) sind im Büro ein Auftrag. Der Plan führt beide zusammen, unter der Phase «LPH2»; im Office heißt er «LPH 1 und 2».
- Er ist zuerst ein Arbeitsmittel des Büros: Er sagt, was jede Woche geschehen muss, damit die Schlusspräsentation zum zugesagten Tag steht. Der Auftraggeber braucht daraus zwei Termine (Zwischen- und Schlusspräsentation) und die Fristen für seine Entscheidungen.

## Aufbau

34 Vorgänge und Meilensteine in sechs Gruppen, im Muster acht Wochen bis zur Schlusspräsentation:

| Gruppe | Inhalt | Meilenstein |
|---|---|---|
| 00 | Aufgabenstellung, Ortsbesichtigung, Grundlagen, Baurecht, Bedarf an Fachplanern; Vermessung als Wartezeit | M00 Projektstart, M01 Grundlagen bestätigt |
| 01 | Leitidee, 3D-Grundmodell, Varianten, Bewertung, Vorklärung mit der Gemeinde | M02 Konzept intern freigegeben |
| 02 | Unterlagen, Zwischenpräsentation, Wahl des Auftraggebers | M03 Zwischenpräsentation, M04 Richtung gewählt |
| 03 | Grundrisse, Schnitte, Ansichten 1:100, Lageplan, Haustechnik und Tragkonzept, Flächen | M05 Planstand geschlossen |
| 04 | Kostenschätzung, Baubeschreibung, Terminrahmen, Bilder, Arbeitsmodell (wenn vereinbart) | – |
| 05 | Interne Prüfung, Planmappe, Schlusspräsentation, Freigabe | M06 Schlusspräsentation, M07 Vorplanung freigegeben |

## Das zugesagte Datum

- Beim Anlegen lässt sich der zugesagte Tag der Schlusspräsentation eintragen. Jeder Vorgang hat eine kürzeste und eine längste Dauer; das Office passt sie so an, dass M06 auf diesem Tag liegt.
- Kürzer als sechs Wochen geht es mit diesen Dauern nicht. Dann entsteht der kürzeste Plan, und das Office nennt den frühesten Tag.
- Bleibt Zeit übrig, liegt sie als Puffer vor der Schlusspräsentation.
- Ohne zugesagten Tag gelten die acht Wochen des Musters.

## Annahmen

- Die Vermessung dauert im Muster 15 Arbeitstage. Bis dahin arbeitet das Konzept mit Kataster und Höhenmodell; der Lageplan wartet auf sie.
- Der Auftraggeber wählt die Richtung in fünf Arbeitstagen. Der Vorentwurf beginnt zwei Tage nach der Zwischenpräsentation mit dem, was in jeder Variante gilt.
- Kosten, Bilder, Beschreibung und Terminrahmen entstehen aus demselben Planstand (M05).
- Eine öffentliche Vergabe der Fachplanung ist ein Sonderfall und nicht Teil des Musters. Braucht ein Projekt sie, trägt die Projektleitung ihre Schritte als eigene Vorgänge ein.
- Das Arbeitsmodell steht nur im Plan, wenn es vereinbart ist.

## Technik

- `scripts/lph2/muster.mjs` schreibt den Eintrag in `supabase/seed/terminplan-templates.json` und auf Wunsch die Migration. Die Rechnung mit Spannen und zugesagtem Datum steht in `office-core.js` (`cloneStateForProject`, Felder `minAT`, `maxAT`, `zielMeilensteinId`, `zieltermin`).
