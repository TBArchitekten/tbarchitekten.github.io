# Aufgabenbibliothek LPH 5

## Wozu

- Die Bibliothek beschreibt, was das Büro in der Ausführungsplanung (LPH 5) tut.
  - Jeder Bucket ist eine Abgabe des Muster-Terminplans LPH 5.
  - Jede Karte ist eine Arbeit des Büros mit prüfbarem Ergebnis und Prüfpunkten.
- Karten sind mit dem Terminplan verknüpft: Sie führen einen Vorgang aus, warten auf einen anderen oder sind mit einem Meilenstein fällig.
- Leistungen der Fachplaner, Prüfzeiten des Auftraggebers und Arbeit der Firmen sind Wartezeit, keine Karte.
- Ansehen: Werkzeuge → Muster-Planner → «LPH 5», als Board oder nach Wochen. In der Leiste: Anleitung und Codes.
- In ein Projekt kommen die Karten im Planner über «Aus der Bibliothek …», mit den Terminen seines Terminplans (`docs/PLANNER-KARTEN.md`).
- In einem Projekt führt der Code einer Karte (Feld «Aufgabe / Kennung», etwa `L5.GRU.1`) zu ihrer Erklärung in der Anleitung.

## Aufbau

| Bucket | Abgabe | Ausgabe | Karten |
|---|---|---|---|
| A1 | Grundlagen und Planläufe LPH 5 | M01 | L5.GRL.1 Grundlagen, Genehmigung, Auflagen · L5.FPL.1 Fachplaner · L5.PLI.1 Planliste und Planläufe · L5.A1.AUS |
| A2 | Arbeitsstand 01 an die Fachplaner | M02 | L5.GRU.1 · L5.SCH.1 · L5.ANS.1 · L5.LDT.1 Leitdetails · L5.KAP.1 Detailliste · L5.A2.PRF · L5.A2.AUS · L5.A2.ABS |
| A3 | Planlauf 01 · Fachbeiträge koordinieren | M04 | L5.SDP.1 Schlitze und Durchbrüche · L5.KOL.1 Kollisionen erfassen · L5.SST.1 Schnittstellen · L5.KOL.2 Kollisionen lösen · L5.A3.AUS |
| A4 | Arbeitsstand 02 und Detailpakete | M05 | L5.GRU.2 · L5.SCH.2 · L5.ANS.2 · L5.FEN.1 Fenster · L5.HUE.1 Hülle · L5.INA.1 Innenausbau · L5.TUE.1 Innentüren · L5.LDT.2 · L5.A4.PRF · L5.A4.AUS |
| A5 | Planlauf 02 und Prüfung durch den Auftraggeber | M06A | L5.KOL.3 · L5.SDP.2 · L5.LDT.3 · L5.A5.AUS · L5.A5.ABS |
| A6 | Ausgabe der Ausführungsplanung | M07 | L5.GRU.3 · L5.SCH.3 · L5.ANS.3 · L5.TXT.1 Texte · L5.A6.PRF · L5.PLI.2 · L5.A6.AUS · L5.PAB.1 Phasenabschluss |
| A7 | Fortschreibung während Vergabe und Ausführung (bedingt) | M08 | L5.FOR.1 · L5.A7.AUS · L5.MWP.1 Montagepläne · L5.FOR.2 · L5.A7.ABS |

45 Karten, 242 Prüfpunkte.

## Codes

- `L5.<Objekt>.<Zustand>`: Objekt ein Arbeitsergebnis (drei Buchstaben) oder eine Abgabe (A1 bis A7); Zustand der Stand (1, 2, 3) oder der Schritt der Abgabe (PRF, AUS, ABS).
- Prüfpunkte: `<Aufgabe>-NN`, etwa `L5.GRU.1-03`.
- Codes werden nie neu vergeben; auch die Nummer eines gestrichenen Prüfpunkts bleibt frei.
- Verweise auf die Entwurfsplanung tragen den Code der LPH 3 (etwa `L3.QUA.2`, `L3.BTK.3`); die Anleitung verlinkt sie in die Anleitung LPH 3.

## Fachliche Grundlagen

- HOAI Anlage 10 LPH 5: Grundleistungen a) bis f) und Besondere Leistungen (detaillierte Objektbeschreibung und Prüfen der Ausführungspläne des Unternehmens bei Leistungsprogramm, Raumbuch, Anlagenkennzeichnung, Pläne Dritter für Anlagen außerhalb der anrechenbaren Kosten).
- HOAI Anlage 14 LPH 5 (Schalpläne in Ergänzung der Ausführungspläne des Objektplaners; § 51 Abs. 2) und Anlage 15 LPH 5 (Schlitz- und Durchbruchspläne; Prüfen und Anerkennen der Montage- und Werkstattpläne; § 55 Abs. 2).
- BayBO Art. 51 Abs. 2 (Ineinandergreifen der Fachplanungen), Art. 62, 62a, 62b (bautechnische Nachweise und Prüfpflichten), Art. 68 (Baubeginn); Bauvorlagenverordnung § 15 (Erklärung des Nachweiserstellers spätestens mit der Baubeginnsanzeige).
- Das Gebäudeenergiegesetz heißt seit Juli 2026 Gebäudemodernisierungsgesetz.

## Grenzen

- Prüfpunkte sind Arbeitshilfen des Büros, keine Rechtsberatung. Termine des Musters sind keine Vertragsfristen.
- Keine Stundenwerte, keine Zuweisungen an Mitarbeitende.
- Leistungsbeschreibung mit Leistungsprogramm und Bauen im Bestand sind nicht ausgearbeitet.
- Verbesserte Prüfpunkte kommen über den Musterabgleich in laufende Projekte (`docs/OFFICE-MUSTERABGLEICH.md`).
