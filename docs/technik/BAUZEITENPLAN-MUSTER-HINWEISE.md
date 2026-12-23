# Muster-Bauzeitenplan LPH 8: Technik

Für die, die das Office bauen. Die Anleitung für das Team ist `docs/BAUZEITENPLAN-MUSTER-HINWEISE.md`.

- v0.1 (08.12.2026), erzeugt aus `scripts/bauzeitenplan/muster.mjs`, nie von Hand. Vorgänge der Vorläufe: `e_` Entscheidung, `v_` Vergabe, `l_` Lieferung. Felder `bauherr`, `frist:false`, `alap` (`office-core.js`), `skaliert`, `bedingung` (`keller`, `holzbau`, `massivteile`, `holzdach`, `steildach`, `flachdach`, `innenputz`, `aussenputz`, `fbh`, `stuetzwand`, `gartenbauten`, `sauna`, `pool`).
- Fehlt ein Gewerk, wird aus P →r1 B →r2 T die Verknüpfung P →r1[0]+r2[1] mit Versatz l1+l2 T.
- Hinweise `bauzeit.js` (`pruefen`, `kbAbgleich`, `project.ausKostenberechnung.id`); Bauherren-Ansicht `bauablauf.js`, `bauablauf.html` (`kette`, `svgEntscheidungen`, `mta`, `svgMta`); Farben #257de0, #f47230, #00b894, #f2a600 (Kontrast unter 3:1, deshalb Namen an den Linien und die Tabelle).
- Die Abbildungen 9 bis 12 der Anleitung rechnet `scripts/bauzeitenplan/anleitung.mjs` aus dem Muster; `tests/terminplan-anleitung.test.mjs` prüft Zahlen und Abbildungen. Nach einer Änderung am Muster neu laufen lassen.
