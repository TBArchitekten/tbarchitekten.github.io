# Projekt-Hub

Stand: 08.12.2026 (Phase 1). Auftrag: Gari, 07.12.2026: «Tienes mi OK hazlo como propones» zum Vorschlag, den «Bernried Project Hub» zum gemeinsamen Hub aller Projekte zu machen, mit Bernried als erstem Projekt.

## Was es ist

Eine Seite für die Bauherrschaft je Projekt, unter einer Adresse für alle: **https://tbarchitekten.github.io/pages/**.
- Jede Person meldet sich mit ihrem eigenen Zugang an (E-Mail und Passwort).
- Beim ersten Anmelden legt sie ein eigenes Passwort fest.
- Danach sieht sie nur die Projekte, für die sie einen Zugang hat.

Gepflegt wird der Hub aus dem Office: **Work → Projekt-Hub** (Seite `projekt-hub.html`).

## Getrennt vom Office

Der Hub ist ein eigenes Supabase-Projekt («Bernried Project Hub», `mmrteayudgywutghpdev`, Frankfurt).
- Dort liegt nur, was die Bauherrschaft sehen soll. Die Datenbank des Office bleibt getrennt.
- Die Konten der Bauherrschaft sind Konten des Hub, keine Konten des Office.
- Kosten: die Rechenleistung des Projekts, etwa 10 $ im Monat (steht in Office → Mehr → Kosten).

## Wer was darf

- **Projektleitung des Projekts oder Admin des Office:** Hub anlegen, festlegen, was die Bauherrschaft sieht, Zugänge anlegen, ein neues Startpasswort setzen, Zugänge entfernen, Planstand und Termine veröffentlichen.
- **Team:** sieht im Werkzeug den Stand, ändert nichts.
- **Bauherrschaft und Fachplanung:** lesen im Hub, was veröffentlicht ist.

Die Funktion `hub-office` (im Hub) prüft jede Anfrage beim Office selbst:
- die Anmeldung im Office;
- ein aktives Mitglied;
- das Projekt ist für die Person lesbar;
- verwalten darf nur die Projektleitung oder ein Admin.

Erst danach schreibt sie mit der Service-Rolle des Hub. Es gibt kein geteiltes Geheimnis und keinen Schlüssel im Browser.

## Was das Werkzeug kann (Phase 1)

- **Hub anlegen:** Kurzname aus Nummer und Name, zum Beispiel `2608-schwarz-hoehenweg`. Der Kontakt des Büros wird wie im ersten Projekt übernommen.
- **Was die Bauherrschaft sieht:** Pläne, Dokumente, Termine, Projektverlauf; jeder Bereich ist ein Schalter.
- **Zugänge:**
  - Name, E-Mail und Rolle (Bauherrschaft oder Fachplanung).
  - Der Hub erzeugt ein Startpasswort, zwölf Zeichen ohne Verwechslungen.
  - Das Werkzeug zeigt es einmal, zusammen mit einem Text zum Weitergeben. Das Office verschickt keine E-Mail.
  - Hat die Person schon ein Konto im Hub (anderes Projekt), bleibt ihr Passwort.
  - «Neues Startpasswort» setzt ein neues Passwort.
  - «Entfernen» nimmt den Zugang zu diesem Projekt. Die Zeile bleibt als Nachweis. Ohne weiteren Zugang kann sich das Konto nicht mehr anmelden.
- **Planstand veröffentlichen:**
  - PDF aus dem Desktop des Projekts wählen; die Funktion liest sie mit der Anmeldung der Person aus dem Office, höchstens 60 MB je Datei.
  - Der neue Planstand ersetzt den bisherigen im Hub; der alte bleibt im Verlauf.
  - Danach steht die Ausgabe in der Liste «Ausgaben» des Projekts: Anlass «Projekt-Hub: …», Empfänger Bauherrschaft. Die Planliste liest Datum und Anlass von dort; den Index je Plan trägt man in der Planliste ein.
- **Termine für den Bauherrn:**
  - Meilensteine aus den Terminplänen des Projekts anhaken und veröffentlichen.
  - Nach einer Änderung im Terminplan erneut veröffentlichen; das Datum kommt aus dem Terminplan.

## Die Seite des Hub

- Anmeldung.
- Eigenes Passwort beim ersten Mal (mindestens zehn Zeichen).
- Wahl des Projekts, wenn es mehrere sind.
- Inhalt:
  - Titelbild und 3D-Ansicht, wenn vorhanden;
  - aktueller Planstand;
  - Termine, Kommendes zuerst;
  - Dokumente;
  - Projektverlauf;
  - Kontakt des Büros.
- Dateien öffnen über signierte Links, die fünf Minuten gelten.
- Nur Veröffentlichtes.

Passwort vergessen: die Projektleitung setzt im Werkzeug ein neues Startpasswort.

## Bernried

- Erstes Projekt des gemeinsamen Hub, mit dem Projekt 2401 im Office verbunden.
- Inhalt bleibt, wie er ist: Dokumente, Bilder, Planstand und Verlauf.
- Die bisherige Seite `tbarchitekten.github.io/Bernried/` liegt in einem eigenen Repository und bleibt vorerst, wie sie ist.
- Ihre bisherigen Zugänge laufen weiter, bis Gari sie im Werkzeug entfernt.
- Die neue Seite zeigt denselben Inhalt den persönlichen Zugängen.

## Technik

- Hub, Datenbank: `hub/supabase/migrations/20261208090000_hub_gemeinsam.sql`.
  - Neu sind `office_project_id`, `bereiche` und `status` an `projects`.
  - Neu sind `email`, `name`, `angelegt_von` und `entfernt_am` an `project_members`.
  - Neu ist die Tabelle `hub_termine`; nur Mitglieder lesen sie, geschrieben wird nur über die Funktion.
  - Die Prüfungen der Mitgliedschaft lassen entfernte Zugänge nicht durch.
  - Nur ergänzt, nichts entfernt.
  - Angewendet über den Supabase-Connector auf das Projekt des Hub (nicht über die Migrationen des Office).
- Hub, Funktion: `hub/supabase/functions/hub-office/` (`index.ts`, Regeln in `logik.mjs`).
  - Bereitgestellt über den Supabase-Connector; `verify_jwt` ist aus, weil die Funktion die Anmeldung beim Office selbst prüft.
- Office: `projekt-hub.html`, `projekt-hub.js`, `projekt-hub-kern.js`, `projekt-hub.css`; in Work der Reiter «Projekt-Hub» (`app/work.js`, `app/shell.js`).
- Seite: `pages/index.html`, `pages/hub.js`, `pages/hub-kern.js`, `pages/hub.css` (Adresse `/pages/`, Garis Wunsch vom 08.12.).
- Tests: `tests/office-projekt-hub.test.mjs` und `tests/browser/office-projekt-hub.chromium.mjs`.

## Phase 2 (noch nicht gebaut)

- **Entscheidungen:**
  - Die Entscheidungsvorlage (Varianten, Kosten, Fotos der Mustermappe) im Hub.
  - Die Bauherrschaft wählt; die Wahl kommt in die Entscheidungsliste als «Bauherr wählt B am …».
  - Die Projektleitung bestätigt «entschieden».
- **Fragen:** Fragen der Bauherrschaft gehen in «Braucht Sie» oder in die Klärungsliste.
- **Projektverlauf:** auch aus dem Office (Entscheidungen, Termine).
- **Die alte Seite `/Bernried/`:** auf `/pages/` umleiten, sobald ihr Repository in der Sitzung ist; danach die Gruppenzugänge entfernen.
