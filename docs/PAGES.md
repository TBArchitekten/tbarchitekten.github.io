# Pages (früher Projekt-Hub)

**16.12.2026 (Gari: «quiero que hagamos como lo habíamos hecho en el proyecto de Bernried»):** die Seite `/pages/` ist jetzt die Seite von Bernried für alle Projekte (`pages/index.html`, `pages/portal.js`, `pages/portal.css`): Titelbild, Pläne mit Planständen, 3D Modell, Terminplan, Timeline, Dokumente, Images, Kontakt. Zugänge der Rolle «Büro» (`editor`, im Office anzulegen als «Büro (bearbeitet die Seite)») laden direkt auf der Seite hoch und bearbeiten. Anmeldung je Person; mehrere Projekte unten rechts wählbar, `?projekt=<Kurzname>` öffnet eines direkt. Die Vorschau des Office liegt in `pages/vorschau.html` (die frühere Seite). Die Regel «ein Konto je Gruppe» (`UNIQUE (project_id, audience)`) ist mit Garis OK entfernt (Migration `hub_zugaenge_je_person`): beliebig viele Zugänge je Rolle und Projekt.

Stand: 08.12.2026 (Phase 1). Auftrag: Gari, 07.12.2026: «Tienes mi OK hazlo como propones» zum Vorschlag, den «Bernried Project Hub» zum gemeinsamen Hub aller Projekte zu machen, mit Bernried als erstem Projekt. Name «Pages» und Adresse `/pages/`: Gari, 08.12.2026. Im Code heißen Funktion und Dateien weiter `hub` (`hub-office`, `projekt-hub.*`, `pages/hub.js`).

## Was es ist

Eine Seite für die Bauherrschaft je Projekt, unter einer Adresse für alle: **https://tbarchitekten.github.io/pages/**.
- Jede Person meldet sich mit ihrem eigenen Zugang an (E-Mail und Passwort).
- Beim ersten Anmelden legt sie ein eigenes Passwort fest.
- Danach sieht sie nur die Projekte, für die sie einen Zugang hat.

Gepflegt wird Pages aus dem Office: **Work → Pages** (Seite `projekt-hub.html`).

**Vorschau:** im Werkzeug «Vorschau». Sie zeigt die Seite so, wie die Bauherrschaft sie sieht, mit der eigenen Anmeldung im Office (gleicher Browser, `/pages/?vorschau=<Projekt>`). Ein eigener Zugang ist dafür nicht nötig. Die Daten kommen über die Funktion mit denselben Regeln wie in der Datenbank.

## Getrennt vom Office

Pages ist ein eigenes Supabase-Projekt («Bernried Project Hub», `mmrteayudgywutghpdev`, Frankfurt).
- Dort liegt nur, was die Bauherrschaft sehen soll. Die Datenbank des Office bleibt getrennt.
- Die Konten der Bauherrschaft sind Konten von Pages, keine Konten des Office. Mit der Anmeldung des Office kommt man nicht hinein (nur in die Vorschau).
- Kosten: die Rechenleistung des Projekts, etwa 10 $ im Monat (steht in Office → Mehr → Kosten).

## Wer was darf

- **Projektleitung des Projekts oder Admin des Office:** Seite anlegen, festlegen, was die Bauherrschaft sieht, Zugänge anlegen, ein neues Startpasswort setzen, Zugänge entfernen, Planstand und Termine veröffentlichen.
- **Team:** sieht im Werkzeug den Stand und die Vorschau, ändert nichts.
- **Bauherrschaft und Fachplanung:** lesen in Pages, was veröffentlicht ist.

### Was die Datenbank ausliefert (seit 08.12.2026, Garis OK)

Die Datenbank entscheidet, nicht die Seite (Migration `hub_sichtbarkeit`). Das Büro (Zugänge mit `role` editor) sieht alles. Alle anderen sehen nur Veröffentlichtes in den eingeschalteten Bereichen:

| Bereich | Was dazu gehört |
|---|---|
| Pläne | Dokumente der Kategorie `plaene`, Planstände |
| Dokumente | die übrigen Dokumente |
| Termine | Termine für den Bauherrn, das Terminplan-Dokument, der Terminplan des alten Hub |
| Projektverlauf | Einträge des Verlaufs mit ihren Dokumenten und Dateien |

- Bilder nur veröffentlicht.
- Eine Datei im Speicher nur, wenn ein sichtbarer Eintrag auf sie zeigt. Dateien ohne Eintrag (alte Fassungen) sieht nur das Büro.
- Ein entfernter Zugang sieht nichts mehr.

Die Funktion `hub-office` prüft jede Anfrage beim Office selbst:
- die Anmeldung im Office;
- ein aktives Mitglied;
- das Projekt ist für die Person lesbar;
- verwalten darf nur die Projektleitung oder ein Admin.

Erst danach schreibt sie mit der Service-Rolle des Hub. Es gibt kein geteiltes Geheimnis und keinen Schlüssel im Browser.

## Was das Werkzeug kann (Phase 1)

- **Seite anlegen:** Kurzname aus Nummer und Name, zum Beispiel `2608-schwarz-hoehenweg`. Der Kontakt des Büros wird wie im ersten Projekt übernommen.
- **Was die Bauherrschaft sieht:** Pläne, Dokumente, Termine, Projektverlauf; jeder Bereich ist ein Schalter.
- **Zugänge:**
  - Name, E-Mail und Rolle (Bauherrschaft oder Fachplanung).
  - Pages erzeugt ein Startpasswort, zwölf Zeichen ohne Verwechslungen.
  - Das Werkzeug zeigt es einmal, zusammen mit einem Text zum Weitergeben. Das Office verschickt keine E-Mail.
  - Hat die Person schon einen Zugang zu Pages (anderes Projekt), bleibt ihr Passwort.
  - «Neues Startpasswort» setzt ein neues Passwort.
  - «Entfernen» nimmt den Zugang zu diesem Projekt. Die Zeile bleibt als Nachweis. Ohne weiteren Zugang kann sich das Konto nicht mehr anmelden.
- **Planstand veröffentlichen:**
  - PDF aus dem Desktop des Projekts wählen; die Funktion liest sie mit der Anmeldung der Person aus dem Office, höchstens 60 MB je Datei.
  - Der neue Planstand ersetzt den bisherigen in Pages; der alte bleibt im Verlauf.
  - Danach steht die Ausgabe in der Liste «Ausgaben» des Projekts: Anlass «Pages: …», Empfänger Bauherrschaft. Die Planliste liest Datum und Anlass von dort; den Index je Plan trägt man in der Planliste ein.
- **Termine für den Bauherrn:**
  - Meilensteine aus den Terminplänen des Projekts anhaken und veröffentlichen.
  - Nach einer Änderung im Terminplan erneut veröffentlichen; das Datum kommt aus dem Terminplan.

## Die Seite (Pages)

- Anmeldung.
- Eigenes Passwort beim ersten Mal (mindestens zehn Zeichen).
- Wahl des Projekts, wenn es mehrere sind.
- Inhalt:
  - Titelbild und 3D-Ansicht, wenn vorhanden;
  - aktueller Planstand;
  - Termine, Kommendes zuerst, darunter der Terminplan;
  - Dokumente;
  - Projektverlauf;
  - Kontakt des Büros.
- Dateien öffnen über signierte Links, die fünf Minuten gelten.
- Nur Veröffentlichtes.

Passwort vergessen: die Projektleitung setzt im Werkzeug ein neues Startpasswort.

## Bernried

- Erstes Projekt in Pages, mit dem Projekt 2401 im Office verbunden.
- Inhalt bleibt, wie er ist: Dokumente, Bilder, Planstand und Verlauf.
- Die bisherige Seite `tbarchitekten.github.io/Bernried/` liegt in einem eigenen Repository und bleibt vorerst, wie sie ist.
- Ihre bisherigen Zugänge laufen weiter, bis Gari sie im Werkzeug entfernt.
- Die neue Seite zeigt denselben Inhalt den persönlichen Zugängen.

## Technik

- Pages, Datenbank: `hub/supabase/migrations/20261208060541_hub_gemeinsam.sql`.
  - Neu sind `office_project_id`, `bereiche` und `status` an `projects`.
  - Neu sind `email`, `name`, `angelegt_von` und `entfernt_am` an `project_members`.
  - Neu ist die Tabelle `hub_termine`; nur Mitglieder lesen sie, geschrieben wird nur über die Funktion.
  - Die Prüfungen der Mitgliedschaft lassen entfernte Zugänge nicht durch.
  - Nur ergänzt, nichts entfernt.
  - Angewendet über den Supabase-Connector auf das Projekt von Pages (nicht über die Migrationen des Office).
- Sichtbarkeit: `hub/supabase/migrations/20261208120144_hub_sichtbarkeit.sql` (ersetzt nur die Leseregeln; Abnahme `hub/supabase/tests/hub-sichtbarkeit-abnahme.sql`, zurückgerollt in Produktion geprüft).
- Pages, Funktion: `hub/supabase/functions/hub-office/` (`index.ts`, Regeln in `logik.mjs`, auch `sichtbareDokumente` für die Vorschau).
  - Bereitgestellt über den Supabase-Connector; `verify_jwt` ist aus, weil die Funktion die Anmeldung beim Office selbst prüft.
- Office: `projekt-hub.html`, `projekt-hub.js`, `projekt-hub-kern.js`, `projekt-hub.css`; in Work der Reiter «Pages» (`app/work.js`, `app/shell.js`).
- Seite: `pages/index.html`, `pages/hub.js`, `pages/hub-kern.js`, `pages/hub.css` (Adresse `/pages/`, Garis Wunsch vom 08.12.).
- Tests: `tests/office-projekt-hub.test.mjs` und `tests/browser/office-projekt-hub.chromium.mjs`.

## Phase 2 (noch nicht gebaut)

- **Entscheidungen:**
  - Die Entscheidungsvorlage (Varianten, Kosten, Fotos der Mustermappe) in Pages.
  - Die Bauherrschaft wählt; die Wahl kommt in die Entscheidungsliste als «Bauherr wählt B am …».
  - Die Projektleitung bestätigt «entschieden».
- **Fragen:** Fragen der Bauherrschaft gehen in «Braucht Sie» oder in die Klärungsliste.
- **Projektverlauf:** auch aus dem Office (Entscheidungen, Termine).
- **Die alte Seite `/Bernried/`:** auf `/pages/` umleiten, sobald ihr Repository in der Sitzung ist; danach die Gruppenzugänge entfernen.
