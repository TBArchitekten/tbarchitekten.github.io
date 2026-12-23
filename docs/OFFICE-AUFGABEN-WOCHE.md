# Aufgaben in der Woche

Im Kalender gibt es neben Tag, Woche und Monat die Ansicht **«Aufgaben»**: meine Aufgaben aus allen Projekten, von Montag bis Freitag. Über jedem Tag steht, wie voll er ist («5 h 30 von 8 h»). Es sind dieselben Aufgaben wie im Planner, keine Kopien. Der Planner zeigt das Projekt, diese Ansicht die eigene Woche über alle Projekte.

## Einen Tag planen

- **Karte in einen Tag ziehen** (am Rechner) oder **«Tag»** auf der Karte (auch am Telefon): An diesem Tag arbeite ich daran.
- Das ändert nur den eigenen Arbeitstag. Beginn und Fälligkeit im Projekt bleiben, wie der Terminplan sie vorgibt, und **niemand sonst sieht, was jemand sich für welchen Tag vornimmt**.
- Eine Aufgabe kann mehrere Tage haben. «Nicht mehr planen» nimmt sie wieder heraus.
- Geplant wird ab heute, nicht rückwärts.

## Wo eine Aufgabe steht

- **Am eigenen Arbeitstag**, wenn man sie eingeplant hat; sonst an ihrem Datum.
- **Im Band über den Tagen** stehen Aufgaben, die über mehrere Tage gehen. Sie zählen erst mit, wenn man sie in einen Tag zieht oder mit «＋ Tag» einplant.
- **«Ohne Tag»**: Aufgaben ohne Datum.
- **«Überfällig»**: Was fällig war und nicht erledigt ist.
- Was man sich für einen vergangenen Tag vorgenommen und nicht geschafft hat, steht heute, mit «offen seit …».
- Erledigtes steht einmal, an dem Tag, an dem es erledigt wurde. Vergangene Wochen zeigen, wie sie geplant waren.

## Wie voll ein Tag ist

Ein Tag hat acht Stunden. Gezählt werden die eigenen Termine mit Uhrzeit und die geschätzte Dauer der eingeplanten Aufgaben; eine Aufgabe mit drei Arbeitstagen zählt an jedem ein Drittel. Aufgaben ohne Schätzung werden genannt («2 ohne Schätzung»), nicht geraten. Über acht Stunden wird der Tag orange.

## Bedienung

- Karte antippen öffnet die Aufgabe, der Kreis hakt sie ab, ein Termin öffnet den Termin, eine Frist das Projekt.
- Am Telefon steht heute zuerst im Bild; seitlich wischen zeigt die anderen Tage.
- Samstag und Sonntag erscheinen nur, wenn dort etwas liegt.

Was in einem Projekt je Woche ansteht, für das ganze Team oder nur für einen selbst, zeigt der Planner unter «Wochen»: `docs/PLANNER-KARTEN.md`.

## Technik

- Modell in `app/aufgaben-woche.js` (ohne DOM; `plan()` sagt, welche Bewegung was ändert), Ansicht `aufgabenWoche()` in `app/app.js` mit eigenen Klassen (`aw-…`), Gestaltung `app/kalender-aufgaben.css`. Tests `tests/office-aufgaben-woche.test.mjs`, `tests/browser/office-aufgaben-woche.chromium.mjs`. Vorbild Sunsama (Projekt-Dokument `claude/tba-office-sunsama.md`), 06.12.2026.
- «Meine» heißt: mir zugewiesen, oder ohne Verantwortliche und von mir angelegt.
- Arbeitstage in `office_aufgaben_arbeitstage` (Migration `20261206150000_office_arbeitstage_kontaktzeiten.sql`): eine Zeile je Person, Aufgabe und Tag; lesen, anlegen und löschen nur die eigenen; verschieben heißt löschen und neu anlegen. Ohne die Tabelle zeigt die Ansicht die Aufgaben und sagt beim Verschieben, dass es gerade nicht geht.
- Nicht gezählt: reservierte Arbeitszeiten (sonst doppelt), Termine anderer, Ganztägiges. `ARBEITSTAG_MIN` gilt für alle; Teilzeit wäre eine Einstellung je Person. Innerhalb eines Tages ist die Reihenfolge fest.
