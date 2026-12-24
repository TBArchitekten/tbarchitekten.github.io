# Braucht Sie · drei Fragen statt vieler Listen: Technik

Für die, die das Office bauen. Die Anleitung für das Team ist `docs/BRAUCHT-SIE.md`.

- `projekt-check-kern.js`: feste Regeln, ohne KI, dieselbe Datei im Browser und nachts. `app/braucht-sie.js`: Karten und Antworten. `supabase/functions/office-projekt-check` mit `_office/projekt-check.mjs`: speichern, Antworten suchen, Dauern vergleichen (Zeitplan in der Datenbank, mit eigenem Geheimnis; `{probe:true}` schreibt nichts). Ein Merker je Projekt (`lauf:projekt-check` in `office_projekt_fragen`) hält fest, bis wann gelesen ist und woran ein Lauf scheiterte; ein gescheiterter wartet eine Stunde.
- Die Karten mit `kosten:` entstehen nur nachts auf dem Server (`REGEL_SERVER`): über der Vorgabe, seit der Abgabe gestiegen, `kosten:entscheidung:` für Entscheidungen, die noch nicht eingerechnet sind. Welche das sind, sagt `kosten-entscheidungen.js`, dieselbe Datei wie in der Kostenberechnung; ist alles eingerechnet, schließt der nächste Lauf die Karte.
- Daten: `office_projekt_fragen` (je Projekt und Schlüssel eine), `office_projekt_angaben`, `office_muster_erkenntnisse`, Chat-Hinweise in `office_abgleich_hinweise`.
