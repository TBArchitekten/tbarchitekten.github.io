# Assistent im Terminplan

Im Terminplan genügt ein Satz: «Die Weihnachtspause bis 10. Januar eintragen, aber die Fertigstellung am 30. März halten.» Der Assistent rechnet mit dem Netzplan, zeigt vorher, was sich ändert, und schreibt nur, was jemand übernimmt.

## Was man ihn bitten kann

- **Kalender:** Ferien, Feiertage und Pausen eintragen, einzelne Tage wieder freigeben.
- **Verschieben:** einen Vorgang auf ein Datum oder um eine Zahl von Arbeitstagen; was daran hängt, rückt nach.
- **Dauern und Abhängigkeiten:** kürzen, verlängern, überlappen, staffeln («die Fachplaner nacheinander beginnen lassen»).
- **Ein Datum halten:** Er sucht, wo sich Zeit gewinnen lässt, und rechnet Varianten.
- **Vorgänge** anlegen, umbenennen, löschen, Verantwortliche eintragen.
- **Fragen:** Was liegt auf dem kritischen Weg? Was passiert, wenn die Entscheidung eine Woche später kommt?
- **Eine PDF:** einen fremden Terminplan daraus neu aufbauen.

## So arbeitet er

1. Er versteht zuerst die Absicht, auch Ziele, die nur mitgemeint sind.
2. Er rechnet, bevor er antwortet. Termine schätzt er nie.
3. Hält ein Ziel nicht, kürzt er zuerst bei eigenen Leistungen des Büros, dann überlappt oder staffelt er. Bei Fachplanern, Bauherrschaft und Behörden sagt er dazu, dass sie zustimmen müssen.
4. Fehlt etwas, trifft er eine sinnvolle Annahme und nennt sie. Er fragt nur bei einer echten Entscheidung, dann mit zwei oder drei gerechneten Varianten.

## Prüfen und übernehmen

- Unter seiner Antwort steht eine Vorschau: wie viele Termine sich ändern, neue freie Tage, was mit der Freigabe geschieht, welche Grenzen überschritten werden.
- **«Prüfen und übernehmen»** zeigt die Änderungen im Einzelnen, das Wichtigste zuerst: Kalender, Dauern, Abhängigkeiten, Meilensteine.
- Vor dem Übernehmen sichert das Office die bisherige Fassung. Sie steht unter «Versionen» und lässt sich zurückholen.
- Hat inzwischen jemand anderes den Plan geändert, gilt der Vorschlag nicht mehr; dann einfach noch einmal fragen.
- Ist der Terminplan **festgelegt**, gilt dafür, was in `docs/TERMINPLAN-FESTLEGEN.md` steht: Termine ändern sich nur mit einer neuen Fassung und einem Grund.
- Wer den Plan nur ansehen darf, bekommt Antworten, aber keine Vorschläge.

## Wie der Netzplan rechnet

- Ein Vorgang behält Anfang und Dauer, bis ein Schritt oder ein Vorgänger ihn bewegt.
- Fällt ein Anfang auf einen freien Tag, beginnt der Vorgang am nächsten Arbeitstag.
- Früher wird nur, was man ausdrücklich vorzieht.

## Technik

- Seit 07.12.2026 (v0.8) beschreibt das Modell Schritte statt eines neuen Plans; `terminplan-schritte.js` wendet sie auf eine Kopie an (dieselbe Datei in `supabase/functions/_shared/`, ein Test vergleicht): `arbeitsfrei`, `arbeitstage`, `verschieben`, `dauer`, `ende`, `beziehung`, `beziehung_loeschen`, `nachziehen`, `festhalten`, `anlegen`, `umbenennen`, `verantwortlich`, `loeschen`. EA+0 heißt Übergabe am selben Tag.
- Werkzeuge des Modells: `rechnen(schritte)` und `antworten(art, text, schritte, annahmen)` mit `vorschlag`, `antwort` oder `rueckfrage`. Ein Vorschlag gilt nur, wenn der Netzplan ihn fehlerfrei rechnet; sonst geht der Fehler zurück ans Modell. Anweisung in `planer-core.mjs`.
- `office-terminplan-ai`, Aktion `auto`: ohne Dokument direkt an den Planer; mit Dokument ordnet ein kurzer Aufruf ein (neu aufbauen → Rekonstruktion). Höchstens 8 Runden und 140 s. Denktiefe `medium`, über das Secret `OFFICE_TERMINPLAN_EFFORT` änderbar. Verbrauch in `office_ki_verbrauch` (`planen`).
- Der Editor rechnet die Schritte selbst nach; nur sein Ergebnis zählt. Gespeichert wird über `office_terminplan_ki_speichern`, die Revision wird geprüft. Das Modell hat keine Schreibrechte.
- Tests: `tests/terminplan-schritte.test.mjs`, `tests/office-terminplan-planer.test.mjs`, `tests/browser/office-terminplan-planer.chromium.mjs`.
