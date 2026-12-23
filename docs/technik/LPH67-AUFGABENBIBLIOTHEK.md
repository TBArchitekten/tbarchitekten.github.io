# Aufgabenbibliothek LPH 6 und 7: Technik

Für die, die das Office bauen. Die Anleitung für das Team ist `docs/LPH67-AUFGABENBIBLIOTHEK.md`.

Erzeugt aus `scripts/lph67-bibliothek/bibliothek.mjs` nach `app/data/muster-planner-lph67-v0.1.json`, nie von Hand. Seite `muster-planner-lph67.html` → Work, `#section=work&muster=LPH6`. Die Vorgänge stehen im Feld `schritte`.

Beim Erzeugen wird geprüft (`validation`):

- Codes formgerecht und eindeutig.
- Jede Karte hat ein Ergebnis, eine fachliche Einordnung, ihre Geltung, «fertig, wenn …» und mindestens zwei Prüfpunkte.
- Jede Karte nennt nur Vorgänge, die der Vergabeterminplan kennt (`vergabe.js`).
- Jeder Vorgang des Büros im Plan hat mindestens eine Karte. Ausgenommen sind die Entscheidung der Bauherrschaft und die Termine aus dem Bauzeitenplan.
- Jede der 14 Grundleistungen der LPH 6 (a–f) und LPH 7 (a–h) nach HOAI Anlage 10.1 hat mindestens eine Karte; andere Grundleistungen kommen nicht vor.
- Kein Prüfpunkt doppelt.
