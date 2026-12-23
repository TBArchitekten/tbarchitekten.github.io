# Musterabgleich: Technik

Für die, die das Office bauen. Die Anleitung für das Team ist `docs/OFFICE-MUSTERABGLEICH.md`.

- pg_cron ruft um 02:23 UTC `office-muster-abgleich` mit eigenem Geheimnis (`office_muster_abgleich`, Job `office_muster_abgleich_v1`). Die Funktion lädt die Bibliothek so, wie das Office sie ausliefert (`app/data/muster-planner-*.json` auf GitHub Pages); ist sie nicht zu laden, endet der Lauf ohne zu schreiben (503). Eine neue Fassung braucht darum kein Deployment.
- Verglichen wird ohne KI (`supabase/functions/_office/muster-abgleich.mjs`) über `metadata.source` (`lph2-`, `lph3-`, `lph5-`, `lph67-aufgabenbibliothek`), `metadata.office_planner.task_code` und `checklist[].id`. «Derselbe Punkt» heißt: Von den Wörtern des kürzeren Texts steht mindestens die Hälfte im anderen, bei weniger als vier Wörtern drei Viertel. Umformulierungen liegen darüber; ein Code, der an einen anderen Punkt weitergegeben wurde, fast immer unter 0,35.
- `office_muster_abgleich_schreiben` legt Befunde ab, schließt Überholtes (`nicht_mehr_aktuell`) und schreibt die Nachricht; `office_muster_uebernehmen` und `office_muster_ablehnen` entscheiden (`karte_geaendert`, `kein_zugriff`). Der Schlüssel je Karte, Punkt und neuem Text verhindert Wiederholungen. Danach lädt ein offenes Board neu (`office:karten-geaendert`).
- Probe ohne Schreiben: `{"secret": …, "probe": true}` meldet Zahlen und Codes, keine Texte.
- Migration `20261205090000_office_muster_abgleich.sql`; Tests `tests/office-muster-abgleich.test.mjs`, `tests/sql/office-muster-abgleich-acceptance.sql`, `tests/browser/office-muster-abgleich.chromium.mjs`. Regel zu den Codes: `docs/LPH3-AUFGABENBIBLIOTHEK-v0.3.md`.
