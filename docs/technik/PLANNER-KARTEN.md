# Planner · Karten aus der Bibliothek: Technik

Für die, die das Office bauen. Die Anleitung für das Team ist `docs/PLANNER-KARTEN.md`.

- `app/planner-bibliothek.js`: Zuordnung, Zeilen, Rückweg (ohne Oberfläche, getestet mit den echten Mustern). `app/planner-bibliothek-dialog.js`: Dialog und Schreiben. `app/planner-terminplan-sync.js`: Termine (rein). `app/planner-frist.js`: Hinweis an der Karte, über dem Board und in der offenen Karte, Dialoge und Schreiben.
- **Karten folgen dem Terminplan** in der Datenbank: Trigger `office_karten_folgen` auf `office_terminplan_instances` (Migration `20261230003000_office_karten_folgen_dem_terminplan`). Er vergleicht den bisherigen mit dem neuen Stand des Plans: Trug eine offene Karte die Frist, die der bisherige nannte, bekommt sie Beginn, Frist und Nummer des neuen. Deshalb braucht keine Karte ein Merkmal «von Hand geändert»: Wer eine andere Frist trägt, hat sie gewollt. Karten mit `eigen` bleiben. Ein Beginn, den jemand anders gesetzt hat, bleibt auch und liegt nie nach der Frist.
  - `private.office_plan_vorgaenge` und `private.office_plan_tage` rechnen dasselbe wie `pspMap` und `target` in `app/planner-terminplan-sync.js`; wer eines ändert, ändert beide. `tests/local/office-projektbeginn.local.mjs` vergleicht sie an den echten Mustern, `tests/sql/office-karten-folgen-acceptance.sql` prüft die Fälle.
  - `terminplan.gefolgt = {um, fassung, start_date, due_date}`: wann die Karte gefolgt ist, bei welcher `server_revision` des Plans, und ihre Tage davor. Verschiebt sich an einem Tag mehreres, bleiben die Tage vom Morgen stehen; ist am Ende wieder alles wie zuvor, fällt `gefolgt` weg. Danach zählt der Terminplan nach dem Speichern die Karten (`meldeKarten` in `terminplan.html`), und das Board zeigt seine Zeile (`bewegt`, je Person und Gerät einmal, `localStorage`).
  - Im Verlauf des Projekts steht ein Ereignis für alle Karten, nicht eines je Karte. Scheitert etwas, ist der Terminplan trotzdem gespeichert, und der Planner zeigt den Unterschied wie bei einer eigenen Frist.
- Jede Karte trägt `client_key` «lph5-bibliothek:<Projekt>:<Code>» (einmalig) und in `metadata.office_planner` Code, Version der Bibliothek und die Verbindung (`terminplan`).
- Andere Frist als im Terminplan: `plan(tasks, plan, {heute})` nennt je Karte `before`, `after`, `soll` (was der Terminplan sagt), `frist` (die Frist weicht ab), `vorbei` (der Tag des Terminplans liegt zurück, der der Karte nicht) und `eigen`. «So lassen» schreibt `soll` nach `metadata.office_planner.terminplan.eigen`; `eigen` gilt, solange der Terminplan dasselbe sagt, und fällt beim Übernehmen weg. Geschrieben wird nur auf den frisch gelesenen Stand der Karte: Hat jemand inzwischen ihre Tage geändert, bleibt sie.
- Der Assistent rechnet mit derselben Datei (Kopie in `supabase/functions/_office/`, ein Test prüft die Gleichheit): `werkzeug_lesen` nennt beim Terminplan `karten_mit_anderer_frist`.
- Prüfpunkte: `checklist[{id,text,done,nicht_gemacht,beleg}]`. `beleg` ist der Satz, mit dem ein Werkzeug des Office den Punkt belegt (etwa die Machbarkeit für die LPH 1 und 2); er steht in der Karte unter dem Punkt.
- LPH 6 und 7: `einheiten()` liest die Vergaben aus dem Terminplan, `jeVergabe()` macht daraus eine Bibliothek in der Form der anderen Phasen. Codes `VE05.S2` bis `VE05.S6`, Grundlagen `VE00.S1` bis `VE00.S3`; die Prüfpunkte behalten die Codes der Bibliothek, damit der Musterabgleich sie findet.

## Die Karte als Arbeitsplatz und «Leistungen»

| Datei | Aufgabe |
|---|---|
| `app/planner-bibliothek.js`, `app/planner-bibliothek-dialog.js` | Karten aus der Bibliothek anlegen und mit dem Terminplan verbinden |
| `app/planner-terminplan-sync.js`, `app/planner-frist.js` | Karte und Terminplan vergleichen; den Unterschied zeigen und entscheiden lassen |
| `app/planner-wochen.js`, `planner-wochen-kern.js` | Ansicht «Wochen»; die Umschaltung Board, Wochen, Leistungen |
| `karten-zuordnung.js` | nur Daten: Karte → Werkzeuge, Prüfpunkt → Grad, Werkzeug und Beleg; Schritte der Vergabe; Grundleistungen der HOAI je Phase |
| `karten-werkzeuge.js` | was die Zuordnung bedeutet: Stand der Werkzeuge, Regeln der Belege, Leistungen. Rein, ohne DOM; braucht `karten-zuordnung.js` davor |
| `app/karten-platz.js` | liest den Stand des Projekts, zeigt «Womit» und Belege in der Karte, Ansicht «Leistungen» |
| `karten-verweis.js` | auf Listen und Werkzeugen: «Gebraucht für … Aufgaben» |

### Zuordnung (`karten-zuordnung.js`)

```
'L3.PLI.1': { w: [['planliste','Planliste führen'], …],          // Werkzeug, was man dort tut
              p: { '01': 'o planliste planliste:arten', … } }     // Grad Werkzeug Beleg:Angabe
```

- **Grad:** `o` macht das Office, `v` bereitet es vor, `s` macht die Person.
- **Beleg:** eine Funktion in `REGELN`. Sie bekommt die Daten des Projekts und die Karte und gibt `{voll, text}` oder `null`. `voll` nur, wenn der ganze Satz des Prüfpunkts in den Daten steht; bei Grad `s` nie.
- Endet ein Prüfpunkt auf ` teil`, trägt der Beleg nur einen Teil des Satzes: Er steht da, aber nie als erledigt.
- **Phase:** `phaseVon(code)` nennt den Terminplan einer Karte (LPH 1 → `LPH2`, LPH 7 und Vergaben → `LPH6`), `beginn()` seinen ersten Tag. Regeln bekommen das als viertes Argument `{code, von, alt(datum), ungewiss, id}`.
- **Stufe der Kosten:** Eine Kostenberechnung belegt keine Karte der LPH 2, eine Kostenschätzung keine der LPH 3 (`falscheStufe`).
- **Vergabe:** `VE03.S2` ist keine Karte der Bibliothek, sondern bündelt sie (`teileVon`). Die Prüfpunkte behalten ihre Nummern (`L6.LVB.1-02`); `vergabeZu()` findet die Vergabe über die Nummer der Einheit. `vergabeKurz()` in `app/karten-platz.js` rechnet mit `lv-kern.js` und `preisspiegel-kern.js` und lässt die Namen der Firmen weg.
- **Machbarkeit:** `belege()` in `machbarkeit-projekt.js` nennt die Prüfpunkte mit ihrem Satz; `machbarkeit.js` legt sie beim Sichern in `state.belege`, die Regel `studie` liest sie dort.
- `g` und `a` sind die Namen, an denen Gespräch und Ausgabe einer Karte erkannt werden, wenn sie nicht über den Vorgang des Terminplans verbunden sind; `paket` ist das Themenpaket der Mustermappe.
- `braucht(codes)` sagt, welche Tabellen und Listen für diese Karten zu lesen sind.

Eine weitere Phase braucht: ihre Karten in `KARTEN`, ihre Grundleistungen in `LEISTUNGEN`, ihre Bibliothek in `MUSTER_PLANNER` (`app/work.js`), dazu `PHASE` und `ANLEITUNG` (`app/karten-platz.js`). Der Test `tests/office-karten-werkzeuge.test.mjs` verlangt, dass jeder Prüfpunkt der Bibliothek zugeordnet ist.

### Regeln

- Was sich nicht lesen lässt, fehlt in den Daten; dann sagt die Karte nichts dazu. «Noch nicht angelegt» steht nur da, wenn die Listen wirklich gelesen sind.
- Listen, Austausch, Leitidee und Machbarkeit gibt die Datenbank nur dem Team, der Projektleitung und der Büroleitung, den Desktop nur dem Team. Wer nicht dabei ist, liest «Den Stand sieht das Projektteam».
- Geschrieben wird allein über die Karte (`task-detail.js`): «Bestätigen» setzt `done` und den Beleg (`checklist[].beleg`).
- Die Kosten rechnet `kosten-rechnen.js`, wie in der Kostenberechnung selbst.
- Ein Werkzeug mit Ziel öffnet `MINDS_WORK.oeffneWerkzeug(projekt, reiter, ziel)`; aus einem Werkzeug öffnet `{tbaOfficeTool:'oeffnen', kind:'aufgabe', id}` die Karte.
