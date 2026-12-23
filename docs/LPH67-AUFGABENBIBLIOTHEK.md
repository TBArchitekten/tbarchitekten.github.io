# Aufgabenbibliothek LPH 6 und 7 (Muster-Planner) · Hinweise

Stand: 19.12.2026 · v0.1, Entwurf zur gemeinsamen Prüfung. Erzeugt aus `scripts/lph67-bibliothek/bibliothek.mjs` nach `app/data/muster-planner-lph67-v0.1.json`, nie von Hand.

## Wozu

- Die Bibliothek beschreibt, was das Büro in der Vorbereitung der Vergabe (LPH 6) und bei der Mitwirkung bei der Vergabe (LPH 7) tut.
  - Jede Karte ist eine Aufgabe mit prüfbarem Ergebnis und Prüfpunkten.
- Sie passt zum Muster-Vergabeterminplan (`docs/VERGABETERMINPLAN-MUSTER-HINWEISE.md`):
  - Jede Karte nennt die Vorgänge des Plans, an denen sie arbeitet (`schritte`, im Feld «Terminplan PSP» lesbar).
  - Die Grundlagen gelten einmal je Projekt (PSP 00.01 bis 00.05).
  - Die übrigen Karten gelten je Vergabeeinheit.
- Ansicht: Werkzeuge → Muster-Planner → «LPH 6 und 7» (`muster-planner-lph67.html` → Work, `#section=work&muster=LPH6`), schreibgeschützt wie der Muster-Planner LPH 3.

## Aufbau

| Bucket | Schritt | Karten |
|---|---|---|
| S1 | Grundlagen der Vergabe (einmal je Projekt) | L6.VTP.1 Vergabeterminplan · L6.STR.1 Vergabestrategie · L6.VTB.1 Vertragsbedingungen und Vorbemerkungen |
| S2 | Leistungsverzeichnis | L6.MEN.1 Mengen · L6.LVB.1 Leistung beschreiben · L6.SST.1 Schnittstellen · L6.FPL.1 LV der Fachplanung prüfen |
| S3 | Kostenkontrolle und Vergabeunterlagen | L6.BEP.1 LV bepreisen · L6.KKO.1 Kostenkontrolle · L6.VGU.1 Vergabeunterlagen · L6.FRG.1 Freigabe der Bauherrschaft |
| S4 | Angebotsphase | L7.VER.1 Versand · L7.FRA.1 Bieterfragen · L7.ERF.1 Angebote annehmen und öffnen |
| S5 | Prüfen und werten | L7.FOP.1 formal · L7.REP.1 rechnerisch · L7.PRS.1 Preisspiegel je Position · L7.WER.1 technisch und wirtschaftlich · L7.BGE.1 Bietergespräche |
| S6 | Vergabevorschlag und Auftrag | L7.VVS.1 Vergabevorschlag · L7.DOK.1 Dokumentation · L7.VTU.1 Vertragsunterlagen · L7.AUF.1 Auftragserteilung · L7.KAN.1 Kostenstand |

24 Karten, 110 Prüfpunkte.

## Codes

- `L6.<Objekt>.<Nr>` für die Vorbereitung der Vergabe, `L7.<Objekt>.<Nr>` für die Mitwirkung bei der Vergabe.
- Prüfpunkte: `<Aufgabe>-NN`, etwa `L7.PRS.1-03`.
- Codes werden nie neu vergeben; auch die Nummer eines gestrichenen Prüfpunkts bleibt frei.

## Prüfungen beim Erzeugen (`validation`)

- Codes formgerecht und eindeutig.
- Jede Karte hat ein Ergebnis, eine fachliche Einordnung, ihre Geltung, «fertig, wenn …» und mindestens zwei Prüfpunkte.
- Jede Karte nennt nur Vorgänge, die der Vergabeterminplan kennt (`vergabe.js`).
- Jeder Vorgang des Büros im Plan hat mindestens eine Karte. Ausgenommen sind die Entscheidung der Bauherrschaft und die Termine aus dem Bauzeitenplan.
- Jede der 14 Grundleistungen der LPH 6 (a–f) und LPH 7 (a–h) nach HOAI Anlage 10.1 hat mindestens eine Karte; andere Grundleistungen kommen nicht vor.
- Kein Prüfpunkt doppelt.

## Grenzen

- Prüfpunkte sind Arbeitshilfen des Büros, keine Rechtsberatung.
- Hinweise auf die VOB/A (Fristen, Aufklärung statt Verhandlung, Einheitspreis vor Gesamtbetrag) gelten verbindlich nur für öffentliche Auftraggeber. Für private Bauherren sind sie Richtwerte guter Praxis.
- Vertragsgrundlagen mit einer Privatperson, etwa die Vereinbarung der VOB/B, und Vertragsstrafen im Einzelfall rechtlich prüfen lassen.
- Keine Stundenwerte.
- Karten in einem Projekt: Planner → «Aus der Bibliothek …» → «LPH 6 und 7 · Vergabe», je Vergabe fünf Karten mit allen Prüfpunkten (seit 23.12.2026, `docs/PLANNER-KARTEN.md`).
