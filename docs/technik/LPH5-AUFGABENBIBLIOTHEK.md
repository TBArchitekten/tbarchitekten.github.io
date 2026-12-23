# Aufgabenbibliothek LPH 5: Technik

Für die, die das Office bauen. Die Anleitung für das Team ist `docs/LPH5-AUFGABENBIBLIOTHEK.md`.

Erzeugt aus `scripts/lph5-bibliothek/bibliothek.mjs` nach `app/data/muster-planner-lph5-v0.1.json`, nie von Hand:

```
node scripts/lph5-bibliothek/bibliothek.mjs
node scripts/muster-lph5/build_anleitung.mjs
```

Der zweite Befehl baut die Anleitung `planner-lph5-hilfe.html` und `shared/codes-lph5.js` aus der Bibliothek und den Erklärungen in `scripts/muster-lph5/anleitung/` (de.mjs mit de-a1-a3.mjs, de-a4-a5.mjs, de-a6-a7.mjs). Ändert sich die Bibliothek, beides neu bauen; die Tests prüfen, dass alles aktuell ist.

19 Ergebnisse, 8 Projektparameter (P-LPR, P-BES …), 6 Bausteine (PLAN, PRF, AUS, F, KOO, ABS). Beim Erzeugen wird geprüft (`validation`):

- Codes formgerecht und eindeutig; jede Karte nennt nur Vorgänge des Muster-Terminplans.
- Jeder Ergebnisstand ist im Register, wird von genau einer Karte erzeugt, jede Voraussetzung ist aufgelöst, keine Zirkelbezüge.
- Zeitliche Konsistenz: kein Ergebnis wird früher gebraucht, als es laut Muster-Terminplan fertig ist; Wartezeiten enden vor der Fälligkeit.
- Alle 46 Vorgänge des Muster-Terminplans (v0.4) sind einer Karte zugeordnet; Vorgänge Dritter (Fachplaner, Auftraggeber, Projektteam) nie als Büroarbeit.
- Jede Abgabe hat genau eine Ausgabe-Karte; Prüf- und Abschluss-Karten genau dort, wo der Terminplan eine interne Prüfung oder einen Abschluss vorsieht.
- Jede Grundleistung a) bis f) der HOAI Anlage 10 LPH 5 hat mindestens eine Karte; 3 bis 10 Prüfpunkte je Karte; kein Prüfpunkt doppelt; Bausteine bekannt.
- Verweise auf Karten der LPH 5 und der LPH 3 führen auf Codes, die es gibt.
- Jede Karte hat ihren Vorgang: L5.A5.AUS (Prüfstand an den Auftraggeber) führt den Meilenstein M06A (06.01) aus und wartet auf M06.
