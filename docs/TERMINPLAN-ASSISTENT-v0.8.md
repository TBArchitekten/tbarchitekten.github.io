# TBA Office · Terminplan-Assistent v0.8 · Planer mit Werkzeugen

Datum: 07.12.2026. Gleicher Assistent im Gantt-Editor, gleiches Fenster; geändert sind sein Arbeitsweg und was er kann.

## Anlass

Am 07.12.2026 hat Garis Chef in einem LPH-5-Terminplan über Garis Konto zwei Dinge gefragt:

1. Die Zuarbeit der Fachplaner gewerkeweise gestaffelt starten.
2. Die Weihnachtspause vom 23.12.2026 bis zum 10.01.2027 berücksichtigen, die Fertigstellung LPH 5 zum 30.03.2027 aber halten.

Der Assistent hat beides nicht umgesetzt. Er hat zweimal abgelehnt («vollständigen Plan nicht zuverlässig rekonstruieren … unlesbare Angaben präzisieren») und ist einmal mit `source_row_counts_inconsistent` abgebrochen.

Gari: «Tiene que ser el asistente tan inteligente o astuto o flexible o poder hacer los cambios que tú y como tú los haces.»

## Befund (v0.6/v0.7)

An Rechten und Modell lag es nicht. Der Plan gehörte Gari, Bearbeiten war erlaubt, und das Modell war GPT‑6.1 Terra.

- **Alles neu schreiben:** Jede Änderung ging über `transform`. Das Modell musste den ganzen Plan neu ausgeben (40 Zeilen), zusätzlich die Zeilen selbst zählen und durfte nur «unmissverständliche» Änderungen machen. Alles, was Urteil braucht, endete laut Anweisung mit `complete=false`.
- **Kein Kalender:** Das Format kannte keine arbeitsfreien Tage. Eine Pause hätte das Modell als Termine von Hand ausrechnen müssen.
- **Kein Rechnen:** Das Modell sah die Folgen nicht (Ende, Meilensteine), konnte also auch keinen Hebel suchen.
- **Falscher Text:** Der Wortlaut stammte aus dem PDF-Neuaufbau («unlesbar»).

## Umsetzung

**Schritte statt neuer Plan.** Das Modell beschreibt Änderungen als Schritte; `terminplan-schritte.js` wendet sie auf eine Kopie an und plant nach den Regeln des Netzplans neu. Diese Schritte gibt es:

- `arbeitsfrei`, `arbeitstage`
- `verschieben` (neuer Anfang oder um AT)
- `dauer`, `ende`
- `beziehung`, `beziehung_loeschen`
- `nachziehen`
- `festhalten` (geschützter Termin)
- `anlegen`, `umbenennen`, `verantwortlich`, `loeschen`

**Regeln des Netzplans:**

- Ein Vorgang behält Anfang und Dauer in Arbeitstagen, bis ein Schritt oder ein Vorgänger ihn bewegt.
- Fällt ein Anfang auf einen neuen freien Tag, beginnt der Vorgang am nächsten Arbeitstag.
- Früher wird nur, was `nachziehen` oder `verschieben` sagt.
- EA+0 heißt Übergabe am selben Tag.

Der Motor ist dieselbe Datei im Editor und in der Edge Function (gleiche Kopie in `supabase/functions/_shared/`; ein Test prüft die Gleichheit).

**Werkzeuge:**

- `rechnen(schritte)` liefert neue Termine, Meilensteine, Planende und Freigabe-Meilenstein. Dazu kommen geänderte Dauern und Beziehungen, überschrittene Deadlines oder geschützte Termine, Hinweise und kritische Vorgänge – oder genaue Fehler je Schritt.
- `antworten(art, text, schritte, annahmen)` schließt ab, mit `art=vorschlag`, `antwort` oder `rueckfrage`.

Ein Vorschlag gilt nur, wenn der Netzplan ihn fehlerfrei rechnet. Sonst geht der Fehler zurück ans Modell.

**Anweisung «wie ein Projektleiter» (`planer-core.mjs`):**

1. Die Absicht verstehen, auch mitgemeinte Ziele.
2. Vor jeder Antwort rechnen und nie Termine selbst ausrechnen.
3. Hält ein Ziel nicht, den Hebel auf dem kritischen Weg suchen und Varianten rechnen. Zuerst bei eigenen Leistungen (ARC, Projektleitung) kürzen, dann überlappen oder staffeln. Bei Fachplanern, Bauherr oder Behörden nur mit dem Hinweis, dass sie zustimmen müssen.
4. Fehlt etwas, eine sinnvolle Annahme treffen und nennen, statt abzulehnen. Rückfrage nur bei einer echten Entscheidung, dann mit 2–3 gerechneten Varianten.
5. Nie behaupten, etwas sei gespeichert.

**Ablauf in `office-terminplan-ai` (Aktion `auto`):**

- Ohne Dokument geht alles direkt an den Planer.
- Mit Dokument ordnet ein kurzer Aufruf ein: «aus dem PDF neu aufbauen» geht an die Rekonstruktion (unverändert), alles andere an den Planer.
- Grenzen: höchstens 8 Runden und 140 s, danach muss das Modell abschließen.
- Reasoning und Aufrufe gehen unverändert in die nächste Runde (`store:false`, verschlüsseltes Reasoning).
- Verbrauch je Runde in `office_ki_verbrauch` (`schritt: planen`).
- Denktiefe `medium`; ohne Deploy über das Secret `OFFICE_TERMINPLAN_EFFORT` (`low | medium | high`) änderbar.

**Editor (`terminplan.html`):**

- Der Editor prüft die Antwort (`office-ai-v0.8`, gleiche Revision) und rechnet die Schritte mit dem eigenen Netzplan nach. Es zählt nur dieses Ergebnis.
- Er zeigt Text, Annahmen und eine Vorschau (Zahl der Termine, neue freie Tage, Freigabe-Meilenstein, überschrittene Grenzen).
- «Prüfen und übernehmen» listet zuerst, was die Änderung ausmacht: Kalender, Dauer, Beziehungen, Meilensteine.
- Danach sichert er die bisherige Fassung als Version («Vor Planänderung · Datum · Revision») und speichert über `office_terminplan_ki_speichern` als KI-Änderung mit der Bitte.
- Wer nur ansehen darf, bekommt Antworten, keine Vorschläge.

## Was gleich bleibt

- Keine Schreibrechte für das Modell, keine Schlüssel im Browser.
- Revision geprüft, Kontingent vor jedem Modellaufruf.
- Plan, Verlauf und Dokumente sind Daten, keine Anweisungen.
- Die Prüfung nach manuellen Änderungen (`review`) und der PDF-Neuaufbau (`rebuild`) arbeiten wie bisher.

## Prüfung

- `tests/terminplan-schritte.test.mjs` rechnet mit dem öffentlichen Muster LPH 5, angelegt für ein Testhaus. Geprüft werden:
  - Pause: 3 neue freie Tage, +3 AT, M07 am 02.04.;
  - mit Kürzung: M07 bleibt am 30.03., genau die Termine vom 07.12.;
  - Staffelung, Vorgänger gehen vor, `nachziehen`, `anlegen`, `löschen`;
  - Fehler, Freigabe auf demselben Stand, Kontext, gleiche Kopien.
- `tests/office-terminplan-planer.test.mjs` arbeitet mit einem nachgebauten Modell. Geprüft werden:
  - der Lauf rechnen → rechnen → antworten;
  - ein Fehler geht ans Modell zurück;
  - Antwort, nur Ansicht, Zeitgrenze;
  - die Verdrahtung in `index.ts`.
- `tests/browser/office-terminplan-planer.chromium.mjs` prüft Vorschau, Bestätigung, Sicherung, KI-Speichern und das Ablehnen eines veralteten Stands.

## Offen

- **Erster echter Lauf nach dem Deploy:** dieselben zwei Bitten im Terminplan stellen. Das Modell ist nachgebaut getestet, nicht live.
- **Später:** derselbe Planer im Chat mit dem eigenen Assistenten («im Terminplan von … die Pause eintragen»), mit denselben Schritten und derselben Freigabe.
