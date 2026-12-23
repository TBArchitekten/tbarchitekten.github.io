# Planner · Karten aus der Bibliothek: Technik

Für die, die das Office bauen. Die Anleitung für das Team ist `docs/PLANNER-KARTEN.md`.

- `app/planner-bibliothek.js`: Zuordnung, Zeilen, Rückweg (ohne Oberfläche, getestet mit den echten Mustern). `app/planner-bibliothek-dialog.js`: Dialog und Schreiben. `app/planner-terminplan-sync.js`: Termine.
- Jede Karte trägt `client_key` «lph5-bibliothek:<Projekt>:<Code>» (einmalig) und in `metadata.office_planner` Code, Version der Bibliothek und die Verbindung (`terminplan`).
- Prüfpunkte: `checklist[{id,text,done,nicht_gemacht,beleg}]`. `beleg` ist der Satz, mit dem ein Werkzeug des Office den Punkt belegt (etwa die Machbarkeit für die LPH 1 und 2); er steht in der Karte unter dem Punkt.
- LPH 6 und 7: `einheiten()` liest die Vergaben aus dem Terminplan, `jeVergabe()` macht daraus eine Bibliothek in der Form der anderen Phasen. Codes `VE05.S2` bis `VE05.S6`, Grundlagen `VE00.S1` bis `VE00.S3`; die Prüfpunkte behalten die Codes der Bibliothek, damit der Musterabgleich sie findet.
