# Projektbeginn · Angaben zum Projekt: Technik

Für die, die das Office bauen. Die Anleitung für das Team ist `docs/PROJEKTBEGINN.md`.

Adresse: `adresse-feld.js` und `.css` (auch in der Machbarkeit). Vorschläge von Photon (OpenStreetMap), Karte von basemap.de, Flurstücke und Luftbild von den Vermessungsämtern; an den Suchdienst geht nur der getippte Text. Der Punkt steht als `punkt` (Breite, Länge) bei der Angabe «ort».

- `projektangaben-kern.js`: Fragen, Ableitungen, offene Fragen, Ordner (ohne Oberfläche). `projektbeginn-einrichten.js`: Vorschau und Schritte, jeder für sich; ein zweiter Lauf ergänzt nur, was fehlt. `projektbeginn.html/.js/.css`: die Seite (`?projekt=<id>` für ein laufendes Projekt, `&frage=<schlüssel>` springt zu einer Frage).
- Daten: `office_projekt_angaben` (je Projekt und Schlüssel eine Zeile, frühere Werte in `verlauf`), `office_projekt_fragen`. Lesen und schreiben: Projektteam, Projektleitung, Admins.
