# Musterabgleich

Verbessert das Büro einen Prüfpunkt in seiner Aufgabenbibliothek, steht in den laufenden Projekten zunächst noch der alte Text. Der Musterabgleich findet diese Stellen jede Nacht und schlägt der Projektleitung die neue Fassung vor. Geändert wird nur, was sie bestätigt; die Häkchen bleiben.

## So läuft es

1. Jede Nacht vergleicht das Office die offenen Karten aller aktiven Projekte mit der Bibliothek ihrer Leistungsphase (LPH 1 und 2, LPH 3, LPH 5, LPH 6 und 7).
2. Gibt es neue Fassungen, bekommt die **Projektleitung** eine Nachricht des Assistenten im Chat, mit «Vorschlag prüfen», und eine Mitteilung aufs Telefon.
3. Der Dialog zeigt je Karte den Text vorher und nachher. Bei abgehakten Punkten steht «abgehakt, bleibt abgehakt».
4. **Bestätigen** übernimmt alles. **Anpassen** lässt einzelne Punkte weg; sie behalten den alten Text. **Abbrechen** lehnt alles ab. Was abgelehnt ist, kommt erst mit einer weiteren neuen Fassung wieder.

Mehr als dreißig Punkte auf einmal kommen nicht; der Rest folgt in der nächsten Nacht.

## Was vorgeschlagen wird und was nicht

- **Nur derselbe Prüfpunkt in neuer Fassung.** Prüft ein Punkt unter derselben Nummer heute etwas anderes, bleibt der alte Text stehen. Sonst zeigte ein altes Häkchen etwas als erledigt, was niemand geprüft hat.
- **Nicht vorgeschlagen** werden neue oder gestrichene Prüfpunkte, geänderte Titel und Beschreibungen, selbst ergänzte Punkte sowie erledigte und archivierte Karten.
- **Übernommen wird nur der Text**, und nur dort, wo noch genau der alte steht. Hat jemand ihn inzwischen geändert, bleibt dessen Fassung.

## Wer entscheidet

Das Projektteam sieht die Vorschläge, übernehmen und ablehnen können Projektleitung und Admin. Wechselt die Projektleitung, liegt der offene Vorschlag bei der neuen.

## Wer die Bibliothek pflegt

Codes bleiben beim Prüfpunkt: Wer einen Punkt umformuliert, behält den Code. Wer etwas anderes prüfen will, streicht die Nummer und hängt einen neuen Punkt an. Nur so erkennt der Abgleich, was dasselbe geblieben ist.

## Technik

- pg_cron ruft um 02:23 UTC `office-muster-abgleich` mit eigenem Geheimnis (`office_muster_abgleich`, Job `office_muster_abgleich_v1`). Die Funktion lädt die Bibliothek so, wie das Office sie ausliefert (`app/data/muster-planner-*.json` auf GitHub Pages); ist sie nicht zu laden, endet der Lauf ohne zu schreiben (503). Eine neue Fassung braucht darum kein Deployment.
- Verglichen wird ohne KI (`supabase/functions/_office/muster-abgleich.mjs`) über `metadata.source` (`lph2-`, `lph3-`, `lph5-`, `lph67-aufgabenbibliothek`), `metadata.office_planner.task_code` und `checklist[].id`. «Derselbe Punkt» heißt: Von den Wörtern des kürzeren Texts steht mindestens die Hälfte im anderen, bei weniger als vier Wörtern drei Viertel. Gemessen an allen Änderungen seit v0.3.3: Umformulierungen liegen darüber, weitergegebene Codes fast alle unter 0,35; bis v0.3.5 hat die Bibliothek Codes weitergegeben (L3.TRE.1-08).
- `office_muster_abgleich_schreiben` legt Befunde ab, schließt Überholtes (`nicht_mehr_aktuell`) und schreibt die Nachricht; `office_muster_uebernehmen` und `office_muster_ablehnen` entscheiden (`karte_geaendert`, `kein_zugriff`). Der Schlüssel je Karte, Punkt und neuem Text verhindert Wiederholungen. Danach lädt ein offenes Board neu (`office:karten-geaendert`).
- Probe ohne Schreiben: `{"secret": …, "probe": true}` meldet Zahlen und Codes, keine Texte.
- Migration `20261205090000_office_muster_abgleich.sql`; Tests `tests/office-muster-abgleich.test.mjs`, `tests/sql/office-muster-abgleich-acceptance.sql`, `tests/browser/office-muster-abgleich.chromium.mjs`. Regel zu den Codes: `docs/LPH3-AUFGABENBIBLIOTHEK-v0.3.md`.
