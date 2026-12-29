# Kostenverfolgung: Technik

Zur Anleitung `docs/KOSTENVERFOLGUNG.md`.

## Dateien

| Datei | Aufgabe |
|---|---|
| `kostenverfolgung.html`, `kostenverfolgung.css` | die Seite; `?projekt=`, `&vergabe=<id>` und `&auftrag=neu` aus der Vergabe; `#einheit=`, `#rechnung=`, `#gewerk=` |
| `kostenverfolgung.js` | laden, Übersicht, Einheit, Fenster mit Feldern; Schnittstelle zu Work (`TBA_OFFICE_TOOL`) |
| `rechnung-seite.js` | eine Rechnung: Datei annehmen, lesen, Blatt mit Marken, Prüfung, Freigabe, Prüfvermerk, Übergabe an den Austausch |
| `kostenverfolgung-kern.js` | rechnen, rein: `ausVergabe`, `ausKostenvergleich`, `bilde`, `reihe`, `zahlung`, `fristen`; Kopie in `supabase/functions/_office/` |
| `rechnung-kern.js` | rein: Zeilen aus dem Text des PDF, was vor der KI entfernt wird, E-Rechnung (CII und UBL), Prüfung, Korrekturen, Lage auf dem Blatt |
| `kostenverfolgung-blatt.js` | Excel (über `kosten-excel.js`) und Prüfvermerk (über `pdf-blatt.js`) |
| `supabase/functions/office-rechnung-ai` | ordnet den Text oder die Bilder einer Rechnung nach festem Schema; schreibt nichts |
| `supabase/functions/_office/kostenverfolgung-lesen.mjs` | was der Assistent liest (`read_project_werkzeug`, «kostenverfolgung») |
| `tests/fixtures/kostenverfolgung.mjs` | ein erfundenes Haus auf der Baustelle, für alle Tests |

## Regeln der Rechnung

- Beträge sind netto in Cent (BigInt); was zu zahlen und einbehalten ist, brutto. Verteilt wird auf den Cent genau (`verteile`), gezeigt auf ganze Euro, die zusammen die Summe ergeben (`ganzeEuro`).
- Jede Position der Kostenberechnung gehört zu genau einer Einheit (nächster Abschnitt). Was übrig bleibt, steht je Gewerk als offene Einheit.
- Jeder Cent des Unterschieds steht unter genau einer Ursache. Die zufälligen Prüfungen in `tests/office-kostenverfolgung.test.mjs` halten das fest.
- Eine Vergabe wird erst zur Zeile in `office_auftraege`, wenn es etwas zu ihr festzuhalten gibt: Auftrag, Nachtrag, Rechnung oder eine andere Zuordnung.
- Welche Kostenberechnung und welcher Stand gelten, sagen `welcheKosten` und `welchesBudget`; die Wahl steht in `office_projekt_angaben` unter `kostenverfolgung`.

## Welche Position wohin gehört

`bilde` geht in dieser Reihenfolge vor; was vergeben ist, bekommt niemand sonst:

1. Von Hand: `positionen_dazu` und `positionen_weg` der Zeile in `office_auftraege`.
2. Einheiten mit eigenem Preis (Auftrag, Angebote, bepreistes LV), nach Gewerk und Kostengruppe.
3. Kostenvergleiche: genau die verknüpften Positionen und Kostengruppen, gleich in welchem Gewerk, wie im Kostenvergleich selbst (`gemeint` nimmt bei einer aufgeteilten Position alle Teile). Eine solche Einheit ist `genau` und bekommt nichts über ihr Gewerk; beim Auftrag bleibt `gewerke` deshalb leer. Nennen zwei verschiedene dieselbe Stelle, gehört sie der, die weniger nennt.
4. Einheiten ohne eigenen Preis, nach Gewerk und Kostengruppe, zuletzt auch auf der Ebene darüber.

Damit nichts zweimal zählt:

- Ein Kostenvergleich und eine Vergabe sind eine Einheit, wenn sie gleich heißen oder fast dieselben Positionen meinen. Es zählt die jüngere Auskunft; Tage geben den Ausschlag, wo es nur ein bepreistes LV gibt.
- Liegt der größere Teil dessen, was ein Kostenvergleich meint, schon bei einer Einheit mit Preis, ist er überholt (`statt`). Von zwei Kostenvergleichen für dasselbe zählt der jüngere, und der Hinweis nennt, wo die Positionen stehen (`bei`).
- Abgelegte Vergaben und Kostenvergleiche zählen nur, wenn ein Auftrag auf ihnen beruht (`geltende`).
- `luecke` nennt Leistungen eines Angebots, zu denen im Budget nichts steht, mit ihrem Betrag nach Nachlass; sie sind eine eigene Ursache, nicht «Preise der Firmen». Ein Auftrag ohne jede Position der Kostenberechnung zählt ganz dazu.

## Datenbank

`office_auftraege`, `office_nachtraege`, `office_rechnungen` (Migration `20261229224500_office_kostenverfolgung`). Lesen und Schreiben nur mit `private.office_projekt_zugang`. Wer geprüft hat und wann, schreibt die Datenbank; danach lehnt sie Änderungen an Beträgen, Lesung und Prüfung ab, bis die Prüfung zurückgenommen ist. Ereignisse stehen im Bereich «kosten» des Verlaufs. Abnahme: `tests/sql/office-kostenverfolgung-acceptance.sql`.

## Eine Rechnung lesen

1. XML oder ein PDF mit angehängter XML (ZUGFeRD): `ausXml`, ohne KI. pdf.js 6 gibt den Inhalt eines Anhangs erst mit `getAttachmentContent`.
2. PDF mit Text: Der Browser bildet die Zeilen, entfernt Bankverbindung, Steuernummern, Telefon und E-Mail-Adressen (`fuerKI`) und schickt sie nummeriert. Zu jedem Wert nennt das Modell die Zeile; steht die Zahl dort nicht, gilt sie als nicht belegt.
3. Scan oder Foto: die Seiten als Bild, höchstens zehn. Hier lässt sich nichts entfernen.

Das Modell rechnet nichts. Die Prüfung (`pruefe`) ist fest und läuft im Browser.

## Work

Kein eigener Abschnitt: `abschnittAn('kostenverfolgung')` folgt «Vergabe» oder «Kostenvergleich». So blieb die Prüfung der Tabelle `office_project_abschnitte` unverändert.

## Tests

`tests/office-kostenverfolgung.test.mjs`, `tests/office-rechnung.test.mjs`, `tests/browser/office-kostenverfolgung.chromium.mjs` (auch mit WebKit), `tests/sql/office-kostenverfolgung-acceptance.sql`, dazu der Assistent in `tests/local/office-werkzeug-lesen.local.mjs`.
