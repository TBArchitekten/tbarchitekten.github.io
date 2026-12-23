# Machbarkeit: Technik

Für die, die das Office bauen. Die Anleitung für das Team ist `docs/MACHBARKEIT.md`.

`machbarkeit-kern.js` (Geometrie, Recht, Suche, ohne DOM), `machbarkeit-ort.js` (Adresse, Kataster, Häuser, Gelände), `machbarkeit-unterlage.js`, `machbarkeit-tiff.js` und `machbarkeit-erkennen.js` (Seiten, Scans, Baugrenzen, Einpassen), `machbarkeit-umgebung.js`, `machbarkeit-kosten.js`, `machbarkeit-3d.js` (three.js), `machbarkeit-bild.js` (Plan, Schnitt, DXF, IFC), `machbarkeit-zeichnen.js`, `machbarkeit-blatt.js` (Zeit, Bericht), `machbarkeit.js` (Seite). Funktionen: `office-machbarkeit-ai` liest Unterlagen, `office-amtsdaten` fragt Kataster und Verzeichnisse der Länder, holt gefundene Unterlagen und sucht im Netz; beide schreiben nichts. Tabelle `office_machbarkeiten` mit Revision.
