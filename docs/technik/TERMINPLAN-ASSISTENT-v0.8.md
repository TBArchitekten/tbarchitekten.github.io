# Assistent im Terminplan: Technik

Für die, die das Office bauen. Die Anleitung für das Team ist `docs/TERMINPLAN-ASSISTENT-v0.8.md`.

- Das Modell beschreibt Schritte statt eines neuen Plans; `terminplan-schritte.js` wendet sie auf eine Kopie an (dieselbe Datei in `supabase/functions/_shared/`, ein Test vergleicht): `arbeitsfrei`, `arbeitstage`, `verschieben`, `dauer`, `ende`, `beziehung`, `beziehung_loeschen`, `nachziehen`, `festhalten`, `anlegen`, `umbenennen`, `verantwortlich`, `loeschen`. EA+0 heißt Übergabe am selben Tag.
- Werkzeuge des Modells: `rechnen(schritte)` und `antworten(art, text, schritte, annahmen)` mit `vorschlag`, `antwort` oder `rueckfrage`. Ein Vorschlag gilt nur, wenn der Netzplan ihn fehlerfrei rechnet; sonst geht der Fehler zurück ans Modell. Anweisung in `planer-core.mjs`.
- `office-terminplan-ai`, Aktion `auto`: ohne Dokument direkt an den Planer; mit Dokument ordnet ein kurzer Aufruf ein (neu aufbauen → Rekonstruktion). Höchstens 8 Runden und 140 s. Denktiefe `medium`, über das Secret `OFFICE_TERMINPLAN_EFFORT` änderbar. Verbrauch in `office_ki_verbrauch` (`planen`).
- Der Editor rechnet die Schritte selbst nach; nur sein Ergebnis zählt. Gespeichert wird über `office_terminplan_ki_speichern`, die Revision wird geprüft. Das Modell hat keine Schreibrechte.
- Tests: `tests/terminplan-schritte.test.mjs`, `tests/office-terminplan-planer.test.mjs`, `tests/browser/office-terminplan-planer.chromium.mjs`.
