# Leistungsverzeichnis

Mit dem Werkzeug **Leistungsverzeichnis** (Werkzeuge, oder im Projekt der Reiter «Vergabe») stellt das Büro ein LV auf, bepreist es, gibt es als GAEB-Datei an die Bieter und liest ihre Angebote wieder ein. Den ganzen Weg bis zum Auftrag, mit Preisspiegel und Vergabevorschlag, erklärt `vergabe-hilfe.html`; hier geht es um das LV selbst.

## Ein LV anlegen

1. **«Neue Vergabe»** im Reiter Vergabe oder **«Vergabe anlegen»** im Werkzeug: Projekt, Nummer der Vergabeeinheit, Titel.
2. **Womit beginnen?** Leer, mit einem Muster-LV des Büros oder mit einer GAEB-Datei (X81, X83, X86).
3. **Wer stellt es auf?** Das Büro oder die Fachplanung. Ein LV der Fachplanung gehört mit hinein, dann prüft das Office die Schnittstellen.

Anlegen und bearbeiten kann das Projektteam, lesen das ganze Büro. Gespeichert wird von selbst, kurz nach jeder Änderung.

## Positionen schreiben

- **«Bearbeiten»** öffnet Kopf, Titel und Positionen: Kurztext, Langtext, Menge, Einheit, Kostengruppe, Einheitspreis. Art der Position: normal, Bedarf oder pauschal.
- **«Positionen übernehmen …»** holt sie aus der Kostenberechnung des Projekts (mit Menge und Preis) oder aus einem anderen LV des Büros (nur Texte). Woher eine Position kommt, steht dabei, aber nicht in der Datei für die Bieter.
- **Ordnen:** am Griff ziehen oder mit den Pfeiltasten, auch in einen anderen Titel. «+ Untertitel» gliedert weiter.
- **«+ Wahlposition»** legt zu einer Position eine andere Ausführung an, zum Beispiel Eiche statt Lärche. In jeder Gruppe zählt eine; im Preisspiegel sieht man, was die andere beim jeweiligen Bieter kosten würde, und wählt dort.
- Sind die Unterlagen verschickt, bleiben die Ordnungszahlen fest: Sonst passten die Angebote nicht mehr zum LV.

## Kosten im Blick

- **«Aus der Kostenberechnung …»** setzt je Kostengruppe die Vorgabe. Man sieht alt und neu und wählt, was übernommen wird.
- Die **Kostenkontrolle** stellt das bepreiste LV daneben, ab 10 % Abweichung hervorgehoben. Das ist die Kostenkontrolle der LPH 6, bevor etwas hinausgeht.
- «Ohne Preise zeigen» blendet alle Beträge aus, auch im Druck.

## Vor dem Versand prüfen

Die Prüfung nennt, was die Bieter stolpern ließe: doppelte Ordnungszahlen, fehlende Mengen, zu lange Kurztexte, unbekannte Einheiten, fehlende Kostengruppen.

**«Schnittstellen prüfen»** vergleicht alle LVs des Projekts, Büro und Fachplanung: Was steht vielleicht doppelt? Welches Bauteil kommt in zwei LVs vor, und wer liefert es? Welche Vergabeeinheit des Terminplans hat noch kein LV? Es sind Hinweise aus gleichen Wörtern; was zu klären ist, kommt in die Schnittstellenliste.

## Hinaus und wieder herein

- **Export:** X83 für die Anfrage (ohne Preise), X81 für die Beschreibung, X86 mit dem Auftrag. Dazu Druck und Excel.
- **Angebote** kommen als X84 in den Preisspiegel, bis zu acht. Ein Angebot, das nicht zu diesem LV passt, lehnt das Office ab und sagt, warum.
- **Jede GAEB-Datei** (X81 bis X86) lässt sich im Werkzeug auch nur ansehen, ohne sie zu speichern.

**«Stand festhalten»** bewahrt das LV mit einer Bezeichnung auf. Ein Stand lässt sich zurückholen; vorher sichert das Office den jetzigen.

## Muster-LVs

Für «Fenster und Außentüren» und «Innentüren» gibt es Muster-LVs mit eigenen, herstellerneutralen Texten des Büros und erfundenen Preisen, dazu Muster-Angebote zum Üben. Dort wird nichts gespeichert: Man kann alles ausprobieren.

## Technik

Regeln, Rechenweg, GAEB-Aufbau und Verlauf stehen in `docs/LV-TECHNIK.md`. Seite `lv.html`, Logik `lv-kern.js`, `preisspiegel-kern.js`, `vergabe-stand.js`, `vergabe-bruecken.js`, `lv-schnittstellen.js`; Tests `tests/office-lv.test.mjs`, `tests/office-gaeb-schema.test.mjs`, `tests/browser/office-lv.chromium.mjs`, `tests/browser/office-lv-projekt.chromium.mjs`.
