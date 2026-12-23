# Aufgabenbibliothek LPH 3

Stand 01.12.2026, v0.3.6, ein Entwurf zur gemeinsamen Prüfung. Was in welcher Woche ansteht und jede Karte im Einzelnen erklärt `planner-lph3-hilfe.html`; hier steht, wie die Bibliothek aufgebaut ist und warum.

## Was das ist
Sie verbindet den Muster-Terminplan LPH 3 mit dem Planner. Wer ein Projekt beginnt, bekommt mit «Aus der Bibliothek …» einen geordneten Arbeitsraum (`docs/PLANNER-KARTEN.md`): Abgaben als Buckets, Aufgaben mit Prüfpunkten, und jede Aufgabe weiß, welchen Vorgang sie ausführt und welche Ergebnisse sie braucht.

**Kette:** Terminplan-Vorgang → Abgabe (= Bucket) → Aufgabe → Prüfpunkt. Quer dazu das **Ergebnisregister**: Jede Aufgabe *erzeugt* Ergebnisstände und *braucht* Ergebnisstände anderer Aufgaben.

## Regeln
1. **Kodierung** `L3.<Objekt>.<Zustand>`. Objekt = Arbeitsergebnis (3 Buchstaben, phasenunabhängig, z. B. GRU Grundrisse, BAD Themenpaket Bäder) oder Abgabe (A1 … A7). Zustand = Stand des Ergebnisses (1 Arbeitsstand 01, 2 Stand 02, 3 Endstand) oder Schritt der Abgabe (PRF, AUS, ABS). Prüfpunkt `<Aufgabe>-NN`, z. B. `L3.GRU.1-03`. Eine Aufgabe trägt den Code des Ergebnisstands, den sie erzeugt. Codes werden nie neu vergeben und hängen nicht an Bucket, Reihenfolge oder PSP.
2. **Anatomie jeder Abgabe:** Erarbeiten (n Karten) → Ausgeben (genau eine Karte, Label „Abgabe“) → Abschließen (genau eine Karte). Eine Karte endet mit der letzten Handlung des Büros; Prüfzeiten Dritter sind Wartezeit (`waitsFor`) der folgenden Karte.
3. **Ein Bucket je Abgabe** des Terminplans. Organisationsaufgaben sind Aufgaben in der Abgabe, zu der sie gehören, kein eigener Bucket. Projekte dürfen weitere Buckets anlegen.
4. **Pläne** werden nach Planart geteilt (Grundrisse, Schnitte, Ansichten, Lageplan), Vertiefungen nach Thema (Bäder, Treppen, Fassade, Licht …): ein Thema, eine Person – seit v0.3.5 mit allem, was zum Thema gehört (Recherche, Varianten, Muster, Entscheidungsvorlage).
5. **Checklisten** so lang wie nötig (0–10 Punkte, derzeit 4–10). Wiederkehrende Routinen sind als Baustein markiert (PLAN, AUS, F, ABS, THEMA).
6. **Verknüpfung mit dem Terminplan über die Vorgangs-ID** (`t030`), nie über PSP oder Titel: `executes` (eigener Vorgang), `waitsFor` (Vorgang Dritter), `anchor` (Fälligkeit). Die PSP-Nummern im JSON sind aus der Vorlage abgeleitet.
7. Keine Stundenwerte; Mustertermine sind keine Vertragsfristen; nur TBA-eigene Arbeit.
8. **Codes bleiben beim Punkt**, damit der Musterabgleich sie wiedererkennt (`docs/OFFICE-MUSTERABGLEICH.md`): Wer einen Prüfpunkt umformuliert oder ergänzt, behält seinen Code; laufende Projekte bekommen die neue Fassung als Vorschlag, die Häkchen bleiben. Wer einen anderen Punkt braucht, streicht die alte Nummer (sie wird nie neu vergeben) und hängt einen neuen Punkt an.

## Bemusterung (A5)

Die Vorbereitung der Bemusterung hat im Muster-Terminplan ihren eigenen Vorgang (04.03, 20 Arbeitstage, ein Orientierungswert), die Übergabe der Unterlagen einen Meilenstein (04.04). Danach stimmt der Auftraggeber ab (04.05) bis M06. Die Vorbereitungskarten (Materialkonzept, Übersichtspläne, Themenpakete) führen 04.03 aus. Warum das in der LPH 3 steht: `docs/LPH3-MUSTERPLANNER-BEMUSTERUNG-v01.md`.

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

## Noch offen

- Die fachliche Prüfung aller Karten durch das Büro.
- Prüfpunkte, die nur unter einer Bedingung gelten (keine Muster vereinbart), nennen sie noch im Text.

## Technik

**Planner und Terminplan** (seit 14.11.2026). Eine Projekt-Aufgabe ist verknüpft, wenn `metadata.office_planner.terminplan = {instance_id, executes, waits_for, anchor}` gesetzt ist (Vorgangs-IDs des Projekt-Terminplans). Der Knopf **„Termine aus Terminplan“** im Planner (nur sichtbar, wenn es verknüpfte Aufgaben gibt) rechnet Start = frühester Start, Fällig = spätestes Ende der ausgeführten Vorgänge (ohne eigenen Vorgang: Ankerdatum), zeigt alle Änderungen und speichert erst nach „Übernehmen“. Erledigte Aufgaben bleiben unverändert. Logik: `app/planner-terminplan-sync.js` (rein, getestet).

**Dateien**

- `app/data/muster-planner-lph3-v0.3.json` – vom Planner gelesen (`app/work.js`, nur Ansicht). Enthält zusätzlich `coding`, `steps`, `blocks`, `results`, `parameters`, `retired`, `validation` und je Aufgabe `produces`, `requires`, `schedule`, `origin`.
- `scripts/lph3-bibliothek/lib.py` – Inhalt (Ergebnisregister, Abgaben, Aufgaben, Prüfpunkte, Konkordanz).
- `scripts/lph3-bibliothek/build.py` – prüft und erzeugt: `python3 scripts/lph3-bibliothek/build.py [/tmp/ordner]` (braucht `openpyxl`); schreibt das JSON und eine Excel-Prüfmatrix. Bricht bei jedem FEHLER ab.

**Nie das JSON von Hand ändern:** Änderungen in `lib.py`, dann `build.py`, dann `node --test tests/*.test.cjs tests/*.test.mjs`.

**Maschinelle Prüfungen** (build.py, teilweise auch in den Node-Tests): Codes eindeutig und formgerecht · jeder Ergebnisstand genau einmal erzeugt · alle Voraussetzungen aufgelöst · zyklenfrei · **zeitlich konsistent mit den Musterterminen** (kein Ergebnis wird gebraucht, bevor es laut Terminplan fertig ist) · Wartezeiten enden rechtzeitig · alle 61 Vorgänge zugeordnet · Vorgänge Dritter nie als Büroarbeit · gleiche Anatomie in allen Abgaben · HOAI Anlage 10 LPH 3 a)–g) abgedeckt · ≤ 10 Prüfpunkte · Konkordanz zu den 137 Karten der drei Vorversionen vollständig.

**Verlauf:** Stand 01.12.2026 (v0.3.6: Durchsicht aller Karten und Freigaben vom 30.11.2026 – Fachplanerbedarf, Liefermatrix und Aufbauvorgaben als Vorschlag bzw. Annahme, `L3.BTK.1-06` gestrichen und nicht neu vergeben, keine Fachleistungen und keine Doppelungen, KG 400 von den Fachplanern, Mengen über die Klassifizierung; Muster-Terminplan v1.7 mit neuem Namen für M01; jede Karte erklärt in `planner-lph3-hilfe.html`. v0.3.5: Themenpakete von einer Person vollständig bearbeitet, `L3.MAT.1` und `L3.MUS.1` entfallen, neu `L3.WEI.1`; v0.3.4: Bauteilkatalog durch die Bauphysik, bezogen auf Vorlage v1.6 – ohne Notizen, Hinweise in `docs/LPH3-MUSTER-TERMINPLAN-HINWEISE.md`; v0.3.3: Themenpaket Bodenbeläge) · ersetzt als Muster-Planner die Fassung v0.2.1 (`app/data/muster-planner-lph3-v0.2.json` bleibt als Referenz der Konkordanz im Repo). Bis v0.3.5 gab die Bibliothek Codes auch an andere Punkte weiter; der Musterabgleich erkennt das an den gemeinsamen Wörtern und schlägt dort nichts vor. Gestrichene Punkte stehen unter `entfallen` in `scripts/lph3-bibliothek/build.py`. Die Vorgänge der Bemusterung: `t058` (04.03), `t059` (04.04), `t030` (04.05), M06 `t031` (04.06); des Bauteilkatalogs: `t060` (02.07), `t061` (05.05). `L3.MAT.1` und `L3.MUS.1` sind seit v0.3.5 entfallen: Dieselbe Matrix stand zweimal da, als Zeilen und als Spalten.
