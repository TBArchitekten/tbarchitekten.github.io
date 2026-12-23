# Aufgabenbibliothek LPH 1 und 2 (Muster-Planner) · Hinweise

Stand: 22.12.2026 · v0.1, Entwurf zur gemeinsamen Prüfung.

## Wozu

- Was das Büro vom Auftrag bis zur freigegebenen Vorplanung tut: 4 Abgaben, 31 Karten, 169 Prüfpunkte.
- Der Umfang folgt den Grundleistungen der HOAI (Anlage 10, LPH 1 a bis e, LPH 2 a bis i) und dem, was das Büro in seinen Verträgen für diese Phasen zusagt.
- Karten sind über die Vorgangs-ID mit dem Terminplan verknüpft. Was Auftraggeber, Vermesser und Behörde tun, ist Wartezeit.
- In ein Projekt kommen die Karten im Planner über «Aus der Bibliothek …» oder beim Projektbeginn. Was in welcher Woche ansteht und jede Karte im Einzelnen erklärt `planner-lph2-hilfe.html`.

## Aufbau

| Bucket | Abgabe | Ausgabe | Karten |
|---|---|---|---|
| A1 | Grundlagen und Aufgabenstellung (LPH 1) | M01 | L1.AUF.1 Aufgabe · L1.ORT.1 Ortsbesichtigung · L1.GDL.1 Grundlagen · L1.BAU.1 Baurecht · L1.BED.1 Fachplaner · L1.A1.AUS |
| A2 | Konzept und Zwischenpräsentation | M03 | L2.LEI.1 Leitidee · L2.MOD.1 Grundmodell · L2.VAR.1 und L2.VAR.2 Varianten · L2.GEN.1 Genehmigungsfähigkeit · L2.A2.PRF · L2.ZWI.1 · L2.A2.AUS · L2.A2.ABS |
| A3 | Vorentwurf 1:100 | M05 | L2.GRU.1 · L2.SCH.1 · L2.ANS.1 · L2.LAG.1 · L2.TEC.1 · L2.FLA.1 · L2.A3.AUS |
| A4 | Schlusspräsentation und Übergabe | M06 | L2.KSC.1 Kosten · L2.OBJ.1 Beschreibung · L2.TER.1 Termine · L2.BIL.1 Bilder · L2.ARM.1 Modell (bedingt) · L2.A4.PRF · L2.A4.AUS · L2.A4.ABS · L2.PAB.1 |

## Codes

- `L1.<Objekt>.<Zustand>` für die Grundlagenermittlung, `L2.<Objekt>.<Zustand>` für die Vorplanung; Objekt ein Arbeitsergebnis (drei Buchstaben) oder eine Abgabe (A1 bis A4), Zustand der Stand oder der Schritt (PRF, AUS, ABS).
- Prüfpunkte: `<Aufgabe>-NN`, etwa `L2.KSC.1-03`. Codes werden nie neu vergeben.

## Grenzen

- Ein Entwurf: noch nicht mit einem echten Projekt durchlaufen.
- Bestand ist nicht ausgearbeitet; eine Bestandsaufnahme ist eine Besondere Leistung.
- Prüfpunkte sind Arbeitshilfen des Büros, keine Rechtsberatung.

## Technik

Erzeugt aus `scripts/lph2/bibliothek.mjs` nach `app/data/muster-planner-lph2-v0.1.json`, nie von Hand:

```
node scripts/lph2/muster.mjs
node scripts/lph2/bibliothek.mjs
node scripts/lph2/anleitung.mjs
```

Der dritte Befehl baut die Anleitung `planner-lph2-hilfe.html` und `shared/codes-lph2.js`. Der gemeinsame Kern (Prüfen, Bauen) steht in `scripts/bibliothek-kern.mjs`; die Bibliothek LPH 5 nutzt ihn auch.
