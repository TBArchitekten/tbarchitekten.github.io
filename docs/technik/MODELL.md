# Modell: Technik

Für die, die das Office bauen. Die Anleitung für das Team ist `docs/MODELL.md`.

| Datei | Aufgabe |
|---|---|
| `ifc-lesen.js` | Liest die STEP-Datei selbst: Geschosse, Räume, Bauteile mit Kennung, Klassifizierung, Eigenschaften, Aufbau, Beziehungen. Zeilen für Gestalt und Darstellung bleiben ungelesen, der Rest erst auf Nachfrage; so sind 70 MB in gut einer Sekunde gelesen. |
| `modell-gestalt.js` | Holt die Körper mit web-ifc (MPL-2.0, `0.0.81`, von jsDelivr) als Dreiecke in Metern, z nach oben; Glas steht hinten im Netz (`glas`: ab dieser Zahl). Räume ohne Körper entstehen aus ihrem Umriss. `kanten`: die Linien für das Bild. |
| `modell-masse.js` | Misst: Rauminhalt, Flächen, Hauptrichtung; Raster von 10 cm für Umriss, Überdeckung und Gelände. |
| `modell-kern.js` | `umfeld` → `pruefe`, `haus`, `raumbuch`, `raumPruefung`, `auswertung`, `gruppen`, `vergleiche`, `steckbrief`. Rein, ohne DOM und Netz. |
| `modell-arbeiter.js`, `modell-leser.js` | Worker und der Weg zu ihm. Die Kostenberechnung nimmt denselben Weg. |
| `modell-3d.js` | Das Bild mit three.js `0.180.0`: ein Netz je Bauteilart, gezeichnet nur bei Änderung; Schnitt mit einer Ebene, die Schnittflächen sind die Innenseiten in Dunkel. |
| `modell-bcf.js` | BCF 2.1. Die Kennung eines Befunds folgt aus Projekt und Regel. Blickwinkel sind dort auf 45 bis 60 Grad beschränkt; die Kamera rückt entsprechend heran. |
| `modell.html`, `modell.js`, `modell.css` | Die Seite. |

**Warum selbst messen.** Archicad gibt Mengen nur mit, wenn der Übersetzer es sagt; ab Version 24 standardmäßig nicht. Gemessen wird deshalb immer, an Beispielen gegen die Mengen aus Archicad geprüft (Rauminhalt bis 0,5 %, Wandseiten bis 3 %). Steht in der Datei eine Netto-Menge, gilt sie.

**Außen oder innen.** Zuerst zählt die Lage am Umriss des Geschosses, dann `IsExternal`. Ist der Umriss offen (keine geschlossene Fassade), gilt der Rand der Decke, und niemand wird an der Lage gemessen. Liegt das ganze Haus in der Datei höher als seine Geschosse sagen, verschiebt `versatz` die Geschosse.

**Kostengruppen.** `kgVorschlag` und `kgErlaubt` sind die Tabelle aus Teil III der Kostenberechnung; wer sie dort ändert, ändert sie hier. `BODEN`, `DAEMM` und `TRAGWERK` erkennen am Namen und an den Schichten, ob eine Decke Rohdecke, Fußbodenaufbau oder Dachaufbau ist.

**Was beim Projekt steht.** Die Datei liegt als `.ifczip` in `minds_work_files` mit `metadata.modell=true`, `geschrieben`, `bauteile`, `fehler`. Der Steckbrief steht in `office_projekt_angaben` unter `haus_modell` (höchstens 11.800 Byte, gemessen wie die Datenbank: `werte`, `belege`, `raeume`, `mengen`), die gewollten Befunde unter `modell_gewollt` (je Regel die Kurzkennungen der Bauteile). `VERSION` in `modell-kern.js` steht im Steckbrief; wer das Messen verbessert, zählt sie weiter, dann misst die Seite den abgelegten Stand beim nächsten Öffnen neu.

**Wer es liest.** `vomProjekt` in `vorschriften-pruefen.js` nimmt `modell` nach dem Eingetragenen und vor dem Gelesenen, bei mehreren Häusern nur für das genannte (`haus`). Auf dem Server lesen es `_office/vorschriften-lesen.mjs` und `_office/werkzeug-lesen.mjs` (`modellLesen`: Räume und Mengen in Worten für den Assistenten). `projektangaben-kern.js` schreibt die Zeile im Panorama.

**Regeln des Landes.** `TBA_VORSCHRIFTEN_BLATT.zahlenVon(land)` gibt die geltenden Zahlen mit ihrer Fundstelle; geprüft werden lichte Höhe, Höhe unter der Schräge und Fensterfläche. In kleinen Wohnhäusern ist die Höhe in einigen Ländern frei, dann entfällt die Prüfung.

**Vorrat.** Geladene Stände bleiben in der Cache Storage des Browsers (`tba-modelle`, die letzten vier), damit ein Modell nicht bei jedem Öffnen neu kommt. Ohne Anmeldung wird er geleert.

**Tests.** `tests/office-modell.test.mjs` rechnet ohne web-ifc an `tests/fixtures/ifc-haus.mjs`: ein erfundenes Haus als IFC-Text und als Dreiecke, sauber, mit eingebauten Fehlern und als nächster Stand. `tests/browser/office-modell.chromium.mjs` liest dieselbe Datei mit web-ifc und sieht im Bild nach, ob das Richtige leuchtet.
