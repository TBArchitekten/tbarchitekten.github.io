# Aufgaben in der Woche: Technik

Für die, die das Office bauen. Die Anleitung für das Team ist `docs/OFFICE-AUFGABEN-WOCHE.md`.

- Modell in `app/aufgaben-woche.js` (ohne DOM; `plan()` sagt, welche Bewegung was ändert), Ansicht `aufgabenWoche()` in `app/app.js` mit eigenen Klassen (`aw-…`), Gestaltung `app/kalender-aufgaben.css`. Tests `tests/office-aufgaben-woche.test.mjs`, `tests/browser/office-aufgaben-woche.chromium.mjs`.
- «Meine» heißt: mir zugewiesen, oder ohne Verantwortliche und von mir angelegt.
- Arbeitstage in `office_aufgaben_arbeitstage` (Migration `20261206150000_office_arbeitstage_kontaktzeiten.sql`): eine Zeile je Person, Aufgabe und Tag; lesen, anlegen und löschen nur die eigenen; verschieben heißt löschen und neu anlegen. Ohne die Tabelle zeigt die Ansicht die Aufgaben und sagt beim Verschieben, dass es gerade nicht geht.
- Nicht gezählt: reservierte Arbeitszeiten (sonst doppelt), Termine anderer, Ganztägiges. `ARBEITSTAG_MIN` gilt für alle; Teilzeit wäre eine Einstellung je Person. Innerhalb eines Tages ist die Reihenfolge fest.
