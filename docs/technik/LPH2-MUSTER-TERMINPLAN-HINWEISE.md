# Muster-Terminplan LPH 1 und 2: Technik

Für die, die das Office bauen. Die Anleitung für das Team ist `docs/LPH2-MUSTER-TERMINPLAN-HINWEISE.md`.

- v0.1, Phase «LPH2». Erzeugt aus `scripts/lph2/muster.mjs`, nie von Hand: Das Skript schreibt den Eintrag in `supabase/seed/terminplan-templates.json` und auf Wunsch die Migration. Die Rechnung mit Spannen und zugesagtem Datum steht in `office-core.js` (`cloneStateForProject`, Felder `minAT`, `maxAT`, `zielMeilensteinId`, `zieltermin`).
