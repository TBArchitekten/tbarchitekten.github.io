# Aufgabenbibliothek LPH 3

Was in welcher Woche ansteht und jede Karte im Einzelnen erklärt `planner-lph3-hilfe.html`; hier steht, wie die Bibliothek aufgebaut ist.

## Wozu

Sie verbindet den Muster-Terminplan LPH 3 mit dem Planner. Wer ein Projekt beginnt, bekommt mit «Aus der Bibliothek …» einen geordneten Arbeitsraum (`docs/PLANNER-KARTEN.md`): Abgaben als Buckets, Aufgaben mit Prüfpunkten, und jede Aufgabe weiß, welchen Vorgang sie ausführt und welche Ergebnisse sie braucht.

**Kette:** Terminplan-Vorgang → Abgabe (= Bucket) → Aufgabe → Prüfpunkt. Quer dazu das **Ergebnisregister**: Jede Aufgabe *erzeugt* Ergebnisstände und *braucht* Ergebnisstände anderer Aufgaben.

## Regeln
1. **Kodierung** `L3.<Objekt>.<Zustand>`. Objekt = Arbeitsergebnis (3 Buchstaben, phasenunabhängig, z. B. GRU Grundrisse, BAD Themenpaket Bäder) oder Abgabe (A1 … A7). Zustand = Stand des Ergebnisses (1 Arbeitsstand 01, 2 Stand 02, 3 Endstand) oder Schritt der Abgabe (PRF, AUS, ABS). Prüfpunkt `<Aufgabe>-NN`, z. B. `L3.GRU.1-03`. Eine Aufgabe trägt den Code des Ergebnisstands, den sie erzeugt. Codes werden nie neu vergeben und hängen nicht an Bucket, Reihenfolge oder PSP.
2. **Anatomie jeder Abgabe:** Erarbeiten (n Karten) → Ausgeben (genau eine Karte, Label „Abgabe“) → Abschließen (genau eine Karte). Eine Karte endet mit der letzten Handlung des Büros; Prüfzeiten Dritter sind Wartezeit (`waitsFor`) der folgenden Karte.
3. **Ein Bucket je Abgabe** des Terminplans. Organisationsaufgaben sind Aufgaben in der Abgabe, zu der sie gehören, kein eigener Bucket. Projekte dürfen weitere Buckets anlegen.
4. **Pläne** werden nach Planart geteilt (Grundrisse, Schnitte, Ansichten, Lageplan), Vertiefungen nach Thema (Bäder, Treppen, Fassade, Licht …): ein Thema, eine Person, mit allem, was zum Thema gehört (Recherche, Varianten, Muster, Entscheidungsvorlage).
5. **Checklisten** so lang wie nötig, höchstens zehn Punkte. Wiederkehrende Routinen sind als Baustein markiert (PLAN, AUS, F, ABS, THEMA).
6. **Verknüpfung mit dem Terminplan:** Jede Karte weiß, welchen Vorgang sie ausführt, auf welchen Vorgang Dritter sie wartet und woran ihre Fälligkeit hängt. Ändert sich eine PSP-Nummer oder ein Titel, bleibt die Verbindung.
7. Keine Stundenwerte; Mustertermine sind keine Vertragsfristen; nur Arbeit des Büros.
8. **Codes bleiben beim Punkt**, damit der Musterabgleich sie wiedererkennt (`docs/OFFICE-MUSTERABGLEICH.md`): Wer einen Prüfpunkt umformuliert oder ergänzt, behält seinen Code; laufende Projekte bekommen die neue Fassung als Vorschlag, die Häkchen bleiben. Wer einen anderen Punkt braucht, streicht die alte Nummer (sie wird nie neu vergeben) und hängt einen neuen Punkt an.

## Bemusterung (A5)

Die Vorbereitung der Bemusterung hat im Muster-Terminplan ihren eigenen Vorgang (04.03, 20 Arbeitstage, ein Orientierungswert), die Übergabe der Unterlagen einen Meilenstein (04.04). Danach stimmt der Auftraggeber ab (04.05) bis M06. Die Vorbereitungskarten (Materialkonzept, Übersichtspläne, Themenpakete) führen 04.03 aus. Den Zusammenhang mit den Kosten erklärt `docs/LPH3-MUSTERPLANNER-BEMUSTERUNG-v01.md`.

## Bauteilkatalog

- **Die Architektur gibt vor, die Bauphysik liefert:** `L3.BTK.1` legt Konstruktionsart, Schichten, Materialien und angenommene Dicken je Bauteil fest und geht mit den Planungsgrundlagen (M01) an die Bauphysik.
- Der Bauteilkatalog kommt als Beitrag der Bauphysik zum Arbeitsstand 01 zurück; `L3.BTK.2` prüft und übernimmt ihn.
- Die Entscheidungen der Bemusterung gehen an die Bauphysik; ihr Endstand kommt mit dem abgestimmten Beitrag vor M07.
- Ist keine Bauphysik beauftragt, klärt der Vertrag, wer den Bauteilkatalog macht (HOAI Anlage 1 Nr. 1.2.2).

## Themenpakete

Bäder, Treppen, Fassade, Licht, Bodenbeläge und **weitere Entscheidungsfelder** (etwa Wände und Decken, Türen, Einbauten, Küche; die Karte bekommt im Projekt den Namen ihres Themas).

- **Eine Person je Paket, vom Plan bis zur Entscheidungsvorlage:** Umfang und Grenzen zu den Nachbarpaketen, Geometrie im vertieften Maßstab, mindestens zwei Varianten je Entscheidung, Vergleich mit Empfehlung, Preis mit Quelle und Datum, Muster angefragt und im Zusammenhang beurteilt, Schnittstellen zu den Fachplanern, Mengen und Kostenwirkung, Abgrenzung zur LPH 5.
- Was alle Pakete betrifft (jedes Feld genau einem Paket zugeordnet, gemeinsame Referenzcodes und Kriterien), regelt `L3.QUA.1`; aufeinander abgestimmt werden sie in `L3.A5.AUS`.
- `L3.MAP.1` führt die Codes der Pakete in den Übersichtsplänen zusammen.
- Im Office: Materialien in der **Produktbibliothek**, das Paket als **Mustermappe**, die Entscheidung in der **Entscheidungsliste**.
