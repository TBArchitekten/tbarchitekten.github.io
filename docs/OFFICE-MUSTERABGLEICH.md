# Musterabgleich · neue Fassungen der Aufgabenbibliothek in laufenden Projekten

Stand 05.12.2026 · Claude, auf Wunsch von Gari («habrá que ver si hay una forma de que con nueva info esto se actualice
solo … ¿no sería esto algo que podría/debería de encargarse Samantha?»; «Sí construye este aviso de puntos
desactualizados»).

## Wozu

Die Karten im Planner eines Projekts, die aus einer Aufgabenbibliothek kommen (LPH 3; seit 21.12.2026 auch LPH 5 und LPH 6 und 7, je Karte gegen ihre eigene Bibliothek, `metadata.source` `lph3-`, `lph5-`, `lph67-aufgabenbibliothek`), behalten ihre Prüfpunkte so, wie sie
beim Anlegen lauteten. Wird ein Prüfpunkt in der Bibliothek verbessert (z. B. L3.FPB.1-02 nach den Hinweisen von Dot zum
Brandschutzkonzept), steht in den laufenden Projekten noch der alte Text. Der Musterabgleich findet diese Stellen und legt
sie der Projektleitung als Vorschlag vor. Geändert wird nur mit ihrer Bestätigung; die Häkchen bleiben.

## Ablauf

1. **Jede Nacht um 03:23 (Augsburg, Winter; 02:23 UTC)** ruft pg_cron die Funktion `office-muster-abgleich` mit ihrem
   eigenen Geheimnis auf (`office_muster_abgleich` in `isabella_runtime_secrets`, Job `office_muster_abgleich_v1`).
2. Die Funktion lädt die Bibliothek **so, wie das Office sie ausliefert**
   (`https://tbarchitekten.github.io/app/data/muster-planner-lph3-v0.3.json`, dieselbe Datei, aus der der Projektstart die
   Karten anlegt). Ist sie nicht zu laden, endet der Lauf ohne zu schreiben (503): eine mitgelieferte, womöglich ältere
   Fassung würde neuere Karten als veraltet melden und Rückschritte vorschlagen. Eine neue Fassung der Bibliothek braucht
   deshalb **kein** neues Deployment der Funktion; nach dem Merge reicht die nächste Nacht.
3. Sie vergleicht ohne KI die offenen Karten aktiver Projekte (`metadata.source = 'lph3-aufgabenbibliothek'`) über den
   Code der Aufgabe (`metadata.office_planner.task_code`) und den Code jedes Prüfpunkts (`checklist[].id`)
   (`supabase/functions/_office/muster-abgleich.mjs`).
4. Die Datenbank (`office_muster_abgleich_schreiben`) legt neue Befunde in `office_muster_abgleich` ab, schließt, was
   nicht mehr stimmt, und schreibt der **Projektleitung** (`office_projects.projektleiter_id`) eine Nachricht des
   Assistenten in ihr jüngstes Gespräch, mit dem Knopf «Vorschlag prüfen», und eine Mitteilung aufs Telefon (zu ihren
   Zeiten, nur mit Gerät). Höchstens 30 Punkte je Nachricht; die übrigen kommen in der nächsten Nacht.
5. Im Dialog: je Karte vorher und nachher, bei abgehakten Punkten «abgehakt, bleibt abgehakt». **Bestätigen** übernimmt
   (`office_muster_uebernehmen`), **Anpassen** lässt Punkte abwählen (die behalten den alten Text und gelten als
   abgelehnt), **Abbrechen** lehnt alle ab (`office_muster_ablehnen`). Danach lädt ein offenes Board desselben Projekts
   neu, damit eine geöffnete Karte nicht die alten Texte zurückschreibt.

## Was vorgeschlagen wird – und was nicht

- **Nur dieselbe Prüfung in neuer Fassung.** Bis v0.3.5 hat die Bibliothek Codes auch an andere Punkte weitergegeben
  (L3.TRE.1-08 hieß in v0.3.3 «Ausführungsdetails ausdrücklich der LPH 5 vorbehalten», heute «Tragprinzip mit der
  Tragwerksplanung abgestimmt»). Dort würde ein neuer Text mit stehendem Häkchen etwas als erledigt zeigen, was niemand
  geprüft hat. Deshalb gilt: von den Wörtern des kürzeren Texts (ab drei Buchstaben, ohne Füllwörter) steht mindestens
  die Hälfte auch im anderen; bei Texten unter vier Wörtern drei Viertel. Gemessen an allen Änderungen seit v0.3.3:
  Umformulierungen und Ergänzungen liegen bei 0,5 und darüber, weitergegebene Codes fast alle unter 0,35. Im Zweifel
  bleibt der alte Text: ein Vorschlag weniger ist harmlos, ein falsches Häkchen nicht. Punkte unter derselben Nummer, die
  heute etwas anderes prüfen, zählt der Lauf (`anderer_punkt`), ändert sie aber nie.
- **Nicht:** neue oder entfallene Prüfpunkte, Titel, Beschreibungen, selbst ergänzte Punkte (ohne Code), erledigte oder
  archivierte Karten, Karten aus einer neueren Fassung als der ausgelieferten. Den Aufbau einer älteren Karte an eine
  neuere Fassung anzugleichen (Punkte ergänzen oder streichen) ist eine andere Aufgabe und bleibt bei der Projektleitung.
- **Übernehmen ersetzt nur den Text** und nur, wo in der offenen Karte desselben Projekts noch genau der alte steht.
  Häkchen, Reihenfolge und eigene Punkte bleiben. Steht inzwischen etwas anderes da, bleibt es (`karte_geaendert`).

## Regeln

- Lesen darf das Projektteam; niemand schreibt direkt in die Tabelle. Übernehmen und ablehnen dürfen nur die
  Projektleitung des Projekts und die Administration (`kein_zugriff` sonst).
- Derselbe neue Text für denselben Punkt derselben Karte ist derselbe Befund (Schlüssel): abgelehnt oder übernommen kommt
  er nicht wieder, erst eine weitere neue Fassung der Bibliothek.
- Was der Lauf nicht mehr findet (Text von Hand geändert, weitere Fassung, Karte erledigt oder archiviert, Projekt nicht
  mehr aktiv), schließt er (`nicht_mehr_aktuell`); ist dann über eine Nachricht ganz entschieden, zeigt sie «Dieser
  Vorschlag ist überholt».
- Wechselt die Projektleitung, liegt der offene Vorschlag bei der neuen: Die alte Nachricht verliert ihren Knopf
  («überholt»), die neue Projektleitung bekommt eine eigene.
- Die Nachricht ist kanonisch (Fassung 1, Bereich des Projekts, Herkunft «system»), damit der Assistent sie im Verlauf
  sieht, wenn die Projektleitung dazu fragt. Ihr Zustand (`review_state`) steht in der Datenbank, weil der Chat des Office
  aus der Datenbank aufgebaut wird.
- Damit der Abgleich trägt, bleiben **Codes beim Punkt** (Regel 8 in `docs/LPH3-AUFGABENBIBLIOTHEK-v0.3.md`): Wer einen
  Prüfpunkt umformuliert, behält den Code; wer einen anderen Punkt braucht, streicht die Nummer (`entfallen`) und hängt
  einen neuen an.

## Probe und Betrieb

- Probe ohne Schreiben (Dienst, mit dem Geheimnis aus der Datenbank): `{"secret": …, "probe": true}` meldet Bibliothek,
  Karten, Vorschläge, abgehakte Punkte darunter, Punkte mit anders belegtem Code und je Karte die Codes – ohne Texte.
- Dateien: Migration `supabase/migrations/20261205090000_office_muster_abgleich.sql`, Funktion
  `supabase/functions/office-muster-abgleich/index.ts`, Vergleich `supabase/functions/_office/muster-abgleich.mjs`,
  Chat `app/app.js` (Art `muster_abgleich`), Board `app/work.js` (Ereignis `office:karten-geaendert`), Stil
  `app/office-assistant.css`.
- Tests: `tests/office-muster-abgleich.test.mjs`, `tests/sql/office-muster-abgleich-acceptance.sql`,
  `tests/browser/office-muster-abgleich.chromium.mjs`.
