# Aufgabenbibliothek LPH 1 und 2: Technik

Für die, die das Office bauen. Die Anleitung für das Team ist `docs/LPH2-AUFGABENBIBLIOTHEK.md`.

Erzeugt aus `scripts/lph2/bibliothek.mjs` nach `app/data/muster-planner-lph2-v0.1.json`, nie von Hand:

```
node scripts/lph2/muster.mjs
node scripts/lph2/bibliothek.mjs
node scripts/lph2/anleitung.mjs
```

Der dritte Befehl baut die Anleitung `planner-lph2-hilfe.html` und `shared/codes-lph2.js`. Der gemeinsame Kern (Prüfen, Bauen) steht in `scripts/bibliothek-kern.mjs`; die Bibliothek LPH 5 nutzt ihn auch.
