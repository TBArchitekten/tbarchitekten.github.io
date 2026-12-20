# Aufgabenbibliothek LPH 5 (Muster-Planner) · Hinweise

Stand: 20.12.2026 · v0.1, Entwurf zur gemeinsamen Prüfung. Erzeugt aus `scripts/lph5-bibliothek/bibliothek.mjs` nach `app/data/muster-planner-lph5-v0.1.json`, nie von Hand:

```
node scripts/lph5-bibliothek/bibliothek.mjs
node scripts/muster-lph5/build_anleitung.mjs
```

Der zweite Befehl baut die Anleitung `planner-lph5-hilfe.html` und `shared/codes-lph5.js` aus der Bibliothek und den Erklärungen in `scripts/muster-lph5/anleitung/` (de.mjs mit de-a1-a3.mjs, de-a4-a5.mjs, de-a6-a7.mjs). Ändert sich die Bibliothek, beides neu bauen; die Tests prüfen, dass alles aktuell ist.

## Wozu

- Die Bibliothek beschreibt, was das Büro in der Ausführungsplanung (LPH 5) tut, wie die Bibliothek LPH 3 für die Entwurfsplanung.
  - Jeder Bucket ist eine Abgabe des Muster-Terminplans LPH 5 (v0.3).
  - Jede Karte ist eine Arbeit des Büros mit prüfbarem Ergebnis und Prüfpunkten.
- Karten sind über die Vorgangs-ID des Terminplans verknüpft (führt aus, wartet auf, fällig mit), nie über PSP oder Titel.
- Leistungen der Fachplaner, Prüfzeiten des Auftraggebers und Arbeit der Firmen sind Wartezeit, keine Karte.
- Ansicht: Werkzeuge → «Muster-Planner LPH 5» (`muster-planner-lph5.html` → Work, `#section=work&muster=LPH5`), schreibgeschützt wie der Muster-Planner LPH 3. In der Leiste: Anleitung und Codes.
- In einem Projekt führt der Code einer Karte (Feld «Aufgabe / Kennung», etwa `L5.GRU.1`) zu ihrer Erklärung in der Anleitung.

## Aufbau

| Bucket | Abgabe | Ausgabe | Karten |
|---|---|---|---|
| A1 | Grundlagen und Planläufe LPH 5 | M01 | L5.GRL.1 Grundlagen, Genehmigung, Auflagen · L5.FPL.1 Fachplaner · L5.PLI.1 Planliste und Planläufe · L5.A1.AUS |
| A2 | Arbeitsstand 01 an die Fachplaner | M02 | L5.GRU.1 · L5.SCH.1 · L5.ANS.1 · L5.LDT.1 Leitdetails · L5.KAP.1 Detailliste · L5.A2.PRF · L5.A2.AUS · L5.A2.ABS |
| A3 | Planlauf 01 · Fachbeiträge koordinieren | M04 | L5.SDP.1 Schlitze und Durchbrüche · L5.KOL.1 Kollisionen erfassen · L5.SST.1 Schnittstellen · L5.KOL.2 Kollisionen lösen · L5.A3.AUS |
| A4 | Arbeitsstand 02 und Detailpakete | M05 | L5.GRU.2 · L5.SCH.2 · L5.ANS.2 · L5.FEN.1 Fenster · L5.HUE.1 Hülle · L5.INA.1 Innenausbau · L5.TUE.1 Innentüren · L5.LDT.2 · L5.A4.PRF · L5.A4.AUS |
| A5 | Planlauf 02 und Prüfung durch den Auftraggeber | M06 | L5.KOL.3 · L5.SDP.2 · L5.LDT.3 · L5.A5.AUS · L5.A5.ABS |
| A6 | Ausgabe der Ausführungsplanung | M07 | L5.GRU.3 · L5.SCH.3 · L5.ANS.3 · L5.TXT.1 Texte · L5.A6.PRF · L5.PLI.2 · L5.A6.AUS · L5.PAB.1 Phasenabschluss |
| A7 | Fortschreibung während Vergabe und Ausführung (bedingt) | M08 | L5.FOR.1 · L5.A7.AUS · L5.MWP.1 Montagepläne · L5.FOR.2 · L5.A7.ABS |

45 Karten, 242 Prüfpunkte, 19 Ergebnisse, 8 Projektparameter, 6 Bausteine (PLAN, PRF, AUS, F, KOO, ABS).

## Codes

- `L5.<Objekt>.<Zustand>`: Objekt ein Arbeitsergebnis (drei Buchstaben) oder eine Abgabe (A1 bis A7); Zustand der Stand (1, 2, 3) oder der Schritt der Abgabe (PRF, AUS, ABS).
- Prüfpunkte: `<Aufgabe>-NN`, etwa `L5.GRU.1-03`.
- Codes werden nie neu vergeben; auch die Nummer eines gestrichenen Prüfpunkts bleibt frei.
- Verweise auf die Entwurfsplanung tragen den Code der LPH 3 (etwa `L3.QUA.2`, `L3.BTK.3`); die Anleitung verlinkt sie in die Anleitung LPH 3.

## Prüfungen beim Erzeugen (`validation`)

- Codes formgerecht und eindeutig; jede Karte nennt nur Vorgänge des Muster-Terminplans.
- Jeder Ergebnisstand ist im Register, wird von genau einer Karte erzeugt, jede Voraussetzung ist aufgelöst, keine Zirkelbezüge.
- Zeitliche Konsistenz: kein Ergebnis wird früher gebraucht, als es laut Muster-Terminplan fertig ist; Wartezeiten enden vor der Fälligkeit.
- Alle 45 Vorgänge des Muster-Terminplans sind einer Karte zugeordnet; Vorgänge Dritter (Fachplaner, Auftraggeber, Projektteam) nie als Büroarbeit.
- Jede Abgabe hat genau eine Ausgabe-Karte; Prüf- und Abschluss-Karten genau dort, wo der Terminplan eine interne Prüfung oder einen Abschluss vorsieht.
- Jede Grundleistung a) bis f) der HOAI Anlage 10 LPH 5 hat mindestens eine Karte; 3 bis 10 Prüfpunkte je Karte; kein Prüfpunkt doppelt; Bausteine bekannt.
- Verweise auf Karten der LPH 5 und der LPH 3 führen auf Codes, die es gibt.
- Hinweis: L5.A5.AUS (Prüfstand an den Auftraggeber) hat im Muster-Terminplan keinen eigenen Vorgang und ist mit M06 fällig. Vorschlag für die nächste Fassung des Musters: ein Meilenstein «Prüfstand an den Auftraggeber» in PSP 06.

## Fachliche Grundlagen (geprüft am 20.12.2026)

- HOAI Anlage 10 LPH 5: Grundleistungen a) bis f) und Besondere Leistungen (detaillierte Objektbeschreibung und Prüfen der Ausführungspläne des Unternehmens bei Leistungsprogramm, Raumbuch, Anlagenkennzeichnung, Pläne Dritter für Anlagen außerhalb der anrechenbaren Kosten).
- HOAI Anlage 14 LPH 5 (Schalpläne in Ergänzung der Ausführungspläne des Objektplaners; § 51 Abs. 2) und Anlage 15 LPH 5 (Schlitz- und Durchbruchspläne; Prüfen und Anerkennen der Montage- und Werkstattpläne; § 55 Abs. 2).
- BayBO Art. 51 Abs. 2 (Ineinandergreifen der Fachplanungen), Art. 62, 62a, 62b (bautechnische Nachweise und Prüfpflichten), Art. 68 (Baubeginn); Bauvorlagenverordnung § 15 (Erklärung des Nachweiserstellers spätestens mit der Baubeginnsanzeige).
- Das Gebäudeenergiegesetz heißt seit Juli 2026 Gebäudemodernisierungsgesetz; die Bibliothek nennt es so.
- Normen und Richtlinien nur mit ihrem Namen, nie mit ihrem Text.

## Grenzen

- Prüfpunkte sind Arbeitshilfen des Büros, keine Rechtsberatung. Termine des Musters sind keine Vertragsfristen.
- Keine Stundenwerte, keine Zuweisungen an Mitarbeitende.
- Leistungsbeschreibung mit Leistungsprogramm (P-LPR) und Bauen im Bestand (P-BES) sind nicht ausgearbeitet.
- Aufgaben aus der Bibliothek mit einem Klick in ein Projekt anlegen fehlt (wie in der LPH 3).
- Der Musterabgleich und der Muster-Connector kennen bisher nur die Bibliothek der LPH 3.
