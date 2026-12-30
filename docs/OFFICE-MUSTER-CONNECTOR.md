# ChatGPT und die Muster des Büros

Ein Assistent außerhalb des Office, zum Beispiel in ChatGPT, darf lesen, was das Büro als **Muster** benutzt: Produkte, Hersteller, Muster-Terminpläne, Aufgabenbibliotheken und Bürovorlagen. Projekte und Personen sieht er nie. Er kann außerdem Änderungen an Produktbibliothek und Herstellerkatalog **vorschlagen**; hinein kommen sie erst, wenn jemand im Office sie bestätigt.

## Was er lesen kann

- **Produktbibliothek:** Produkte mit Merkmalen und der Seite im Datenblatt, fehlende Angaben, Listenpreise, Texte der Datenblätter, Verlege- und Pflegeanleitungen, Zertifikate.
- **Herstellerkatalog:** Firmen, was sie anbieten, ihre Webseite und ihre Produkte in der Bibliothek.
- **Muster-Terminpläne:** Vorgänge, Dauern, Abhängigkeiten und Rollen.
- **Aufgabenbibliotheken** der LPH 1 und 2, LPH 3, LPH 5 und LPH 6 und 7: jede Karte mit Ergebnis, Prüfpunkten und «fertig, wenn».
- **Muster-Kostenberechnung:** die Kostengruppen, wie das Büro sie vorgibt, ohne Beträge.
- **Bürovorlagen des Projektstarts:** Listen, Projektstartvermerk und Kick-off mit ihrem Aufbau.

## Was er nie bekommt

- **Projekte:** wo ein Produkt verwendet wird, Preise eines Projekts, Projektnamen.
- **Personen:** wer etwas angelegt oder geprüft hat, Ansprechpartner, Adressen, Telefonnummern, wer mit wem gesprochen hat.
- **Interne Preise und Unterlagen:** Angebote, Ansätze und Abrechnungen, interne Preislisten.

Steht in einem freien Text doch ein Projektname, kommt er als «[Projekt]» heraus. Der Zugang, den der Assistent beim Verbinden bekommt, öffnet nur diese Muster, nichts anderes im Office.

## Vorschläge prüfen

1. Der Vorschlag kommt als Karte in den Chat des Office, zu der Person, mit deren Zugang der Assistent arbeitet. Er nennt immer eine Begründung und mindestens eine Quelle.
2. **«Vorschlag prüfen»** zeigt vorher und nachher, Merkmale, Listenpreis und die Quellen zum Öffnen.
3. **Bestätigen** übernimmt alles, **Anpassen** lässt einzelne Punkte weg, **Abbrechen** lehnt ab.

Neue Produkte kommen als «Entwurf» in die Bibliothek; geprüft setzt sie ein Mensch. Hat jemand den Eintrag inzwischen selbst geändert, bleibt dessen Fassung. Vorschlagen kann er neue Produkte und Firmen, geänderte Angaben, Merkmale mit Seite, Listenpreise und dass ein Produkt nicht mehr hergestellt wird; nie einen Prüfstand, Kontakte oder Notizen.

## In ChatGPT verbinden

Einmal, im Browser:

1. **chatgpt.com/plugins → Add → Create custom MCP server**. Name «TBA Office Muster», Adresse `https://ynzsbemisjvfgbqcqliq.supabase.co/functions/v1/office-muster-mcp`, Anmeldung OAuth.
2. Mit E-Mail und Passwort des Büros anmelden, dann **Erlauben**.
3. Den Assistenten bitten, dieses Plugin zu benutzen.

Wieder trennen: das Plugin in ChatGPT entfernen. Was der Assistent dort schon gelesen hat, bleibt in seinem eigenen Gedächtnis, bis man es zurücksetzt.

Meldet er, dass er eine Leistungsphase nicht kennt, einmal trennen und neu verbinden: Er lädt die Liste dessen, was es gibt, nur beim Verbinden.

## Technik

- Server: `supabase/functions/office-muster-mcp` (Streamable HTTP, ohne Sitzung), der Filter in `office-muster.mjs`. Anmeldung wie beim Claude-Connector (`docs/OFFICE-CONNECTOR.md`).
- Zugang: Eine verbundene App arbeitet nur über diesen Konnektor. Ihr Token nennt sie als `client_id`; vor jeder Anfrage fragt die Datenbank danach (`public.office_vor_anfrage`, dieselbe Regel bei Dateien und laufenden Änderungen) und nimmt sie nur mit dem Ausweis an, den die Funktion mitschickt (`_office/konnektor.mjs`). Die Funktionen des Assistenten und die Verwaltung antworten einer verbundenen App mit 403. Der Connector in Claude arbeitet mit den Rechten der Person.
- Lesen: `overview`, `search_products`, `read_product`, `read_document`, `search_manufacturers`, `read_manufacturer`, `schedule_templates`, `cost_template` (`kg` für einen Teil), `task_library` (`phase`, `abgabe`, `aufgabe`, `query`; ohne Stunden), `project_start_templates`, `my_proposals`. Schreiben: `propose_changes`, höchstens 20 je Aufruf und 100 offene je Person.
- Jede Abfrage nennt ihre Spalten, jede Antwort besteht aus einer festen Liste von Feldern. In freien Texten des Büros werden Nummern und Namen von Projekten zu «[Projekt]»; im Text eines Dokuments nur die Namen, weil vierstellige Zahlen dort meist Maße sind. Wörter, die auch sonst üblich sind (eine Farbe), bleiben.
- Vorschläge prüft die Datenbank (`office_muster_vorschlaege_einreichen`), hält den vorigen Stand fest und schreibt eine feste Nachricht ohne freien Text in den Chat; höchstens ein Hinweis am Tag aufs Telefon. Was sich inzwischen geändert hat, wird «überholt». Migration `20261205170000_office_muster_vorschlaege.sql`.
- Bibliotheken und Bürovorlagen liegen als Kopie im Ordner der Funktion (`muster-planner-lph2|3|5|67.json`, `projektdokumente-vorlagen.js`, `projektdokumente-texte.js`); ein Test vergleicht sie. Nach einer Änderung kopieren und `office-muster-mcp` ausliefern.
- Tests: `tests/office-muster-mcp.test.mjs` (Zeilen mit allem, was nie hinausdarf), `tests/office-muster-vorschlaege.test.mjs`, `tests/sql/office-muster-vorschlaege-acceptance.sql`, `tests/browser/office-muster-vorschlaege.chromium.mjs`.
