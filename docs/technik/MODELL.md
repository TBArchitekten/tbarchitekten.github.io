# Modell: Technik

Für die, die das Office bauen. Die Anleitung für das Team ist `docs/MODELL.md`.

| Datei | Aufgabe |
|---|---|
| `ifc-lesen.js` | Liest die STEP-Datei selbst: Geschosse, Räume, Bauteile mit Kennung, Klassifizierung, Eigenschaften, Aufbau, Beziehungen. Zeilen für Gestalt und Darstellung bleiben ungelesen, der Rest erst auf Nachfrage; so sind 70 MB in gut einer Sekunde gelesen. |
| `modell-gestalt.js` | Holt die Körper mit web-ifc (MPL-2.0, `0.0.81`, von jsDelivr) als Dreiecke in Metern, z nach oben; Glas steht hinten im Netz (`glas`: ab dieser Zahl). Räume ohne Körper entstehen aus ihrem Umriss. `kanten`: die Linien für das Bild. |
| `modell-masse.js` | Misst: Rauminhalt, Flächen, Hauptrichtung; Raster von 10 cm für Umriss, Überdeckung und Gelände. |
| `modell-kern.js` | `umfeld` → `pruefe`, `haus`, `raumbuch`, `raumPruefung`, `auswertung`, `gruppen`, `vergleiche`, `steckbrief`. Rein, ohne DOM und Netz. |
| `modell-arbeiter.js`, `modell-leser.js` | Worker und der Weg zu ihm. Die Kostenberechnung nimmt denselben Weg. |
| `modell-3d.js` | Das Bild mit three.js `0.180.0`: ein Netz je Bauteilart, gezeichnet nur bei Änderung; Schnitt mit einer Ebene, die Schnittflächen sind die Innenseiten in Dunkel. Pages zeichnet damit auch (`grund`: die Farbe dahinter). |
| `modell-bcf.js` | BCF 2.1. Die Kennung eines Befunds folgt aus Projekt und Regel. Blickwinkel sind dort auf 45 bis 60 Grad beschränkt; die Kamera rückt entsprechend heran. |
| `modell-verbund.js` | Verbindet die Bauteile mit Kostenberechnung, Aufbauten, Entscheidungen und Produkten: `verbinde`, `auswahl`, `suche`, `variante`, `betrag`, `ziel`. Rein; dieselbe Datei liegt in `supabase/functions/_office` für die Assistenten, ein Test hält beide gleich. |
| `modell-bauteile.js` | Der Reiter «Bauteile»: Farben, Liste, Varianten, Excel. Liest `office_kosten_instances`, `office_aufbauten`, die Entscheidungsliste, `office_produkt_verwendungen`, `office_produkte`; schreibt nichts. |
| `modell-belaege.js` | Liest die Zonen der Muster und ordnet jedem Raum seinen Belag zu, je Strategie: `zonen`, `belaege`, `ordne`, `bilanz`, `setze`, `fuerListe`, `abweichend`. Rein; dieselbe Datei liegt in `supabase/functions/_office`, ein Test hält beide gleich. |
| `modell-raeume.js` | Der Reiter «Räume»: Grundriss, Flächen, Wahl je Raum. Schreibt in `office_projektdokument_zeilen` nur `daten.muster` (`raeume`, auf Wunsch `zonen` und `flaeche`). |
| `modell-plan.js` | Zeichnet je Geschoss den Grundriss aus den Körpern, 1,20 m über dem Fußboden geschnitten: Wände, Fenster und Türen als Rechteck, Stufen, Räume. Läuft im Worker (`grundrisse`), wenn ein Stand abgelegt wird. |
| `belagsplan.js` | Der Belagsplan der Mustermappe: `inhalt` (welcher Raum welche Farbe, Legende, was offen ist), `massstaebe`, `svg` in Millimetern Papier. |
| `shared/bildfarbe.js` | Die mittlere Farbe eines Fotos, für Produkte ohne eigene Farbe. |
| `modell-ansicht.js` | Die leichte Fassung zum Ansehen als GLB-Datei: `packe`, `lies`, `vereine`. Rein; der Aufbau steht in `docs/technik/PAGES.md`. |
| `modell-pages.js` | «In Pages» unter «Stände»: `zusammenstellen` (rein: was mitkommt, und was dazu im Office bleibt) und das Ablegen. |
| `modell-ablauf.js` | Der Bauzeitenplan am Haus: `gewerke`, `ablauf`, `hinten`, `zeitraum`, `vergaben`, `satz`, `jeGewerk`. Rein; eine Kopie samt `gewerke.js` liegt in `supabase/functions/_office/`, ein Test hält sie gleich. |
| `modell-bauablauf.js` | Der Reiter «Bauablauf» und die Auskunft zur Vergabe für «Bauteile» und die Karte. Liest Pläne, LVs, Kostenvergleiche und Gewerke, schreibt nichts. |
| `modell-verweis.js` | «Im Modell zeigen» in Kostenberechnung, Listen, Produktbibliothek, Bauzeitenplan und LV: `hat(sb, projekt)`, `oeffne(projekt, ziel)`. |
| `modell.html`, `modell.js`, `modell.css` | Die Seite. |

**Warum selbst messen.** Archicad gibt Mengen nur mit, wenn der Übersetzer es sagt; ab Version 24 standardmäßig nicht. Gemessen wird deshalb immer, an Beispielen gegen die Mengen aus Archicad geprüft (Rauminhalt bis 0,5 %, Wandseiten bis 3 %). Steht in der Datei eine Netto-Menge, gilt sie.

**Außen oder innen.** Zuerst zählt die Lage am Umriss des Geschosses, dann `IsExternal`. Ist der Umriss offen (keine geschlossene Fassade), gilt der Rand der Decke, und niemand wird an der Lage gemessen. Liegt das ganze Haus in der Datei höher als seine Geschosse sagen, verschiebt `versatz` die Geschosse.

**Kostengruppen.** `kgVorschlag` und `kgErlaubt` sind die Tabelle aus Teil III der Kostenberechnung; wer sie dort ändert, ändert sie hier. `BODEN`, `DAEMM` und `TRAGWERK` erkennen am Namen und an den Schichten, ob eine Decke Rohdecke, Fußbodenaufbau oder Dachaufbau ist.

**Was beim Projekt steht.** Die Datei liegt als `.ifczip` in `minds_work_files` mit `metadata.modell=true`, `geschrieben`, `bauteile`, `fehler`. Der Steckbrief steht in `office_projekt_angaben` unter `haus_modell` (höchstens 11.800 Byte, gemessen wie die Datenbank: `werte`, `belege`, `raeume`, `mengen`), die gewollten Befunde unter `modell_gewollt` (je Regel die Kurzkennungen der Bauteile). `VERSION` in `modell-kern.js` steht im Steckbrief; wer das Messen verbessert, zählt sie weiter, dann misst die Seite den abgelegten Stand beim nächsten Öffnen neu.

**Wer es liest.** `vomProjekt` in `vorschriften-pruefen.js` nimmt `modell` nach dem Eingetragenen und vor dem Gelesenen, bei mehreren Häusern nur für das genannte (`haus`). Auf dem Server lesen es `_office/vorschriften-lesen.mjs` und `_office/werkzeug-lesen.mjs` (`modellLesen`: Räume und Mengen in Worten für den Assistenten). `projektangaben-kern.js` schreibt die Zeile im Panorama.

**Wie verbunden wird.** `code()` macht aus «AW 1», «aw-01» und «AW-01» denselben Schlüssel. Eine Gruppe ist Kostengruppe und Code, ohne Code Kostengruppe und Bauteilart. Zuerst kommen die Positionen mit Bauteiltyp (mit Rezept der ganze Typ, sonst die Bauteile ihrer Kostengruppe, steht sie in einer anderen, wieder alle) und die eingelesenen ohne Typ (`ac:ohne-334:334`); danach die Positionen der 3. und zuletzt der 2. Ebene, nur für Bauteile, die noch nichts haben. Hat eine Kostengruppe Positionen je Typ, gehört eine weitere ohne Typ keinem einzelnen Bauteil. Der Betrag verteilt sich nach dem Maß der Einheit, `teileAuf` ohne Rundungsrest: Die Gruppen ergeben zusammen auf den Cent die Positionen.

**Preis eines Bauteils.** `HERKUNFT` ordnet die Arten der Kostenberechnung in Angebot, Kennwert und Annahme. Fehlt ein Preis, gilt «ohne»; sonst die Art mit dem größten Betrag. Die Summen über der Liste rechnen je Position, nicht je Bauteil.

**Varianten.** Gemeint ist die Position in `kobe_ref`, bei einem gemeinsamen Code auch die einzige Position eines anderen Bauteils mit diesem Code. Der Unterschied ist Kennwert mal Menge der Position minus ihr Betrag. Preise nur für das Material (`NUR_MATERIAL`) werden nicht verglichen.

**Beläge.** Die Zonen eines Musters sind Text. `zonen` zerlegt ihn in Name, Fläche, Geschoss und Strategie; `passt` bewertet Zone gegen Raum: Nummer 100, gleicher Name 90, enthalten 70 und 60, Wortende 50 («Küche» meint die Teeküche), Kategorie und Zone 40, nur das Geschoss 10. Die beste Zone gewinnt, bei gleichem Wert die erste nach Code; `andere` nennt die übrigen. Die Wahl am Modell steht als Ausnahme am Muster: `muster.raeume = {A: {mit: ['Kennung|Nr. Name'], ohne: […]}}`, ohne Strategien unter `alle`. Gespeichert wird nur, was der Text nicht sagt; ein neuer Raum folgt also weiter dem Text. Die Kennung ist die kurze der Eindeutigen ID; fehlt sie im neuen Stand, zählen Nummer und Name. Vor jedem Schreiben holt die Seite die Zeilen neu und rechnet noch einmal, wenn sich die Fassung geändert hat.

**Grundrisse.** `office_modell_grundrisse`: je Datei und Geschoss eine Zeile, `daten` in Millimetern ab der linken unteren Ecke des Hauses, wenige Kilobyte je Geschoss. Lesen und schreiben darf das Projektteam, und nur zu einer Datei desselben Projekts; mit der Datei gehen sie. Geschrieben werden sie beim Ablegen, beim Öffnen des jüngsten Stands nur, wenn sie fehlen oder von einer älteren Fassung sind (`VERSION` in `modell-plan.js`, Spalte `version`). Züge entstehen aus Strecken: Ein Punkt auf einer Strecke teilt sie, was doppelt liegt, hebt sich auf; so stören T-Stöße der Dreiecke nicht. Ein schräg im Koordinatensystem stehendes Haus wird gerade gedreht (`dreh`). Die Mustermappe hält im vorgelegten Stand fest, was der Plan zeigte (`inhalt.plaene`).

**Bauablauf.** Vorgänge am Haus sind die mit `category` «bau» ohne `lieferzeit` und `wartezeit`, außerhalb von `g00`, dazu eine kurze Liste von Namen, die an keinem Bauteil arbeiten (`NIE`: Gerüst, Reinigung, Abnahme). `gewerke` nimmt die Positionen des Bauteils (`TBA_GEWERKE.wirksam`), bei Fußböden zusätzlich die Schichten, ohne Position den Vorschlag zur Kostengruppe; das Gewerk der eigenen Kostengruppe stellt das Bauteil her (`eigen`), die anderen arbeiten danach daran. `passt` bewertet Vorgang gegen Bauteil: Bauteilwort 4, innen oder außen 4, Geschoss 3, falsches Geschoss −9; unter −3 passt nichts. Hat das Gewerk keinen Vorgang, darf ein verwandtes (`AUCH`), aber nur mit passendem Bauteilwort. Das Geschoss kommt aus dem Namen, sonst aus der Höhe über dem Erdgeschoss (`rollen`). Im Bild trägt jede Ecke den Tag ihres Bauteils (Attribut `zeit`); die Grafikkarte lässt weg, was später kommt. Der Regler ändert deshalb nur eine Zahl, auch bei großen Modellen.

**Stand der Vergabe.** `vergaben` fragt den Bauzeitenplan («Vergabe …» in `g00`), den Vergabeterminplan (`schritt` je `ve`), die LVs und die Kostenvergleiche; je Gewerk gilt die weiteste Auskunft. Erledigt ist ein Schritt nur mit Fortschritt 100, Status «Abgeschlossen» oder Ist-Ende, nie, weil sein Tag vorbei ist. `dann` ist der nächste Schritt, `spaet` heißt, dass sein Tag vorbei ist. Vom LV lädt die Seite nur Titel, Gewerke, Termine und ob ein Angebot da ist.

**Karte.** Der Kopf steht, der Rest rollt (`.mo-rollt`). Rollt die Karte selbst, lässt Chromium ohne Grafikkarte neben ihr einen Teil des 3D-Bilds weg.

**Zwei Reiter.** Wer in der Entscheidungsliste, der Mustermappe oder unter «Räume» speichert, meldet es im BroadcastChannel `tba-office-listen` mit der Kennung des Projekts; die anderen holen die Liste neu. Die Angaben eines Musters führt `zusammenfuehren` in `projektdokumente-kern.js` einzeln zusammen.

**Ziele.** `modell.html#position=`, `#typ=`, `#entscheidung=`, `#produkt=`, `#vorgang=` und `#gewerk=` öffnen den Reiter mit nur diesen Bauteilen. In der App geht ein offenes Modell selbst hin (`TBA_OFFICE_TOOL.ziel`, `geheHin` in `app/work.js`), ebenso eine offene Kostenberechnung mit `#tab=positionen&position=`.

**Assistenten.** `modellBauteile` in `_office/werkzeug-lesen.mjs` baut aus den Mengen des Steckbriefs dieselben Zeilen und gibt je Bauteiltyp Betrag, Herkunft des Preises, Entscheidung mit Varianten und Produkt, zusammen mit der Kostenberechnung. `modellBelaege` gibt mit der Mustermappe je Strategie die Beläge mit Räumen, Fläche und Kosten; Kategorie und Zonen der Räume stehen dafür im Steckbrief (`raumarten`, am Raum nur ihre Stelle `c`). `bauAmModell` hängt an jeden Bauteiltyp Gewerk, Stand der Vergabe und Einbau; der Steckbrief kennt keine einzelnen Bauteile, deshalb rechnet dort `zeitraum`.

**Regeln des Landes.** `TBA_VORSCHRIFTEN_BLATT.zahlenVon(land)` gibt die geltenden Zahlen mit ihrer Fundstelle; geprüft werden lichte Höhe, Höhe unter der Schräge und Fensterfläche. In kleinen Wohnhäusern ist die Höhe in einigen Ländern frei, dann entfällt die Prüfung.

**Vorrat.** Geladene Stände bleiben in der Cache Storage des Browsers (`tba-modelle`, die letzten vier), damit ein Modell nicht bei jedem Öffnen neu kommt. Ohne Anmeldung wird er geleert.

**Tests.** `tests/office-modell.test.mjs` rechnet ohne web-ifc an `tests/fixtures/ifc-haus.mjs`: ein erfundenes Haus als IFC-Text und als Dreiecke, sauber, mit eingebauten Fehlern und als nächster Stand. `tests/browser/office-modell.chromium.mjs` liest dieselbe Datei mit web-ifc und sieht im Bild nach, ob das Richtige leuchtet. `tests/office-modell-verbund.test.mjs` und `tests/browser/office-modell-bauteile.chromium.mjs` hängen eine erfundene Kostenberechnung, Entscheidungen und Produkte daran (`tests/fixtures/modell-verbund.mjs`); `tests/office-modell-belaege.test.mjs` und `tests/browser/office-modell-raeume.chromium.mjs` ebenso Muster für die Böden, `tests/office-belagsplan.test.mjs` und `tests/browser/office-belagsplan.chromium.mjs` den Weg bis in die Mustermappe, `tests/office-pages-haus.test.mjs` und `tests/browser/office-pages-haus.chromium.mjs` den bis zur Bauherrschaft, `tests/office-modell-ablauf.test.mjs` und `tests/browser/office-modell-ablauf.chromium.mjs` den Bauzeitenplan und die Vergaben am Haus.
