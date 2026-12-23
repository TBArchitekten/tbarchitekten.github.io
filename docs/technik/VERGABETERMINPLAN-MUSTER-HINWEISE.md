# Muster-Vergabeterminplan LPH 6 und 7: Technik

Für die, die das Office bauen. Die Anleitung für das Team ist `docs/VERGABETERMINPLAN-MUSTER-HINWEISE.md`.

v0.1 (19.12.2026), erzeugt aus `scripts/vergabe/muster.mjs`, nie von Hand; die Logik steht in `vergabe.js` (`kette`, `fuerProjekt`, `nachziehen`, `pruefen`), die Merkmale der Villa in `villaMerkmale`; ihre Ausführung ist mit ×1,37 skaliert (√(750/400)). Sie ist erfunden und enthält keine Daten eines Projekts.

- Felder über den Terminplan hinaus: `ve`, `schritt`, `gewerk` und `fuer` (Kürzel aus `office_gewerke`; das erste ist das Hauptgewerk), `bedarf` (Vorgänge des Bauzeitenplans, Puffer, Datum), `regelAT`, `bezug`.
- `alap` und `earliestOffsetAT` rechnet `office-core.js`; `frist:false` hält einen Meilenstein aus den Fristen, `bezug` verweist auf den Vorgang im Bauzeitenplan, `project.ausBauzeitenplan` merkt sich dessen Stand.
- Nach einer Änderung an den Richtdauern auch `node scripts/wochen-anleitung.mjs` laufen lassen: Es schreibt «Woche für Woche» in `vergabe-hilfe.html`.
