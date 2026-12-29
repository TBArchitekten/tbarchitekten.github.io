# Leistungsverzeichnis: Technik

Für die, die das Office bauen. Die Anleitung für das Team ist `docs/LV-WERKZEUG.md`.

Seite `lv.html`, Logik `lv-kern.js`, `preisspiegel-kern.js`, `vergabe-stand.js`, `vergabe-bruecken.js`, `lv-schnittstellen.js`; Tests `tests/office-lv.test.mjs`, `tests/office-gaeb-schema.test.mjs`, `tests/browser/office-lv.chromium.mjs`, `tests/browser/office-lv-projekt.chromium.mjs`.

Stand: 19.12.2026 · v0.6 (Vergaben im Projekt: gespeichert, LV bearbeiten, Stände; in den Kostenvergleich und in die Entscheidungsliste; LVs der Fachplanung und Schnittstellen). Seite `lv.html` (Werkzeuge → «Leistungsverzeichnis»), Logik in `lv-kern.js`, `preisspiegel-kern.js`, `vergabe-dokumente.js`, `vergabe-stand.js`, `vergabe-bruecken.js` und `lv-schnittstellen.js`, Muster aus `scripts/lv-muster/muster.mjs` nach `app/data/lv-muster-v0.1.json` und `scripts/lv-muster/angebote.mjs` nach `app/data/lv-muster-angebote/` (nie von Hand).

Anleitung für das Büro: `vergabe-hilfe.html` (Vergabe LPH 6 und 7: HOAI, Vergabeterminplan, LV, Preisspiegel, Vergabe, Kostenvergleich, Entscheidungsliste, Schnittstellen).

## Was v0.1 kann

- **Muster-LVs ansehen**: Titel und Positionen mit OZ, Kurztext, Langtext (aufklappen), Menge, Einheit, Einheitspreis und Gesamtbetrag. Bedarfspositionen sind markiert und zählen nicht zur Summe; Pauschalpositionen sind markiert. Dazu Summe netto, Umsatzsteuer und brutto.
- **Kostenkontrolle** (HOAI LPH 6 e): das bepreiste LV je Kostengruppe gegen die Vorgaben, mit Abweichung in Euro und Prozent; ab 10 % hervorgehoben.
- **Prüfung des LV**:
  - OZ nach der Gliederung, doppelte OZ;
  - Kurztext (Hinweis über 70 Zeichen), Menge größer null;
  - Einheit (höchstens vier Zeichen, wie GAEB), Kostengruppe nach DIN 276;
  - Pauschalposition mit «psch».
- **Export als GAEB DA XML 3.3**: X83 (Angebotsaufforderung, ohne Preise) und X81 (Leistungsbeschreibung).
- **Druck** mit oder ohne Preise («Ohne Preise zeigen» blendet Einheitspreise, Gesamtbeträge und die Kostenkontrolle aus), mit Titel und Stand.
- **Jede GAEB-DA-XML-Datei öffnen** (X81 bis X86, auch 3.2), etwa Angebote der Bieter (X84). Gezeigt werden:
  - Bieter, Einheitspreise und Gesamtbeträge;
  - die rechnerische Prüfung: Gesamtbetrag im Angebot gegen Menge × Einheitspreis, Summe im Angebot gegen gerechnet.
- Muster und geöffnete Dateien werden nicht gespeichert; eine geöffnete Datei bleibt im Browserfenster. Gespeichert werden die Vergaben im Projekt (unten).

## Rechnen im Feld und Mengenermittlung

- Gelesen und gerechnet wird in `kosten-rechnen.js` (`rechne`, `rechenweg`, `zeilenAus`), dieselbe Datei wie in der Kostenberechnung; die Zeilen zeichnet `rechenweg-feld.js`.
- Abgelegt an der Position: `rechenweg: {menge: [{text, formel}], ep: […]}`. Was gilt, ist weiter `menge` und `ep`. `vergabe-stand.js` nimmt das Feld beim Speichern mit; eine GAEB-Datei enthält es nie.
- Beim Tippen gilt eine Zahl sofort, eine Rechnung erst nach dem Verlassen des Feldes; geht sie nicht auf, gilt der Wert von vorher.
- Tests: `tests/office-rechenweg.test.mjs`, `tests/browser/office-rechenweg.chromium.mjs`.

## Preisspiegel je Position (HOAI LPH 7 b und c)

- Im LV «Preisspiegel», dann «Angebote öffnen …»: Angebote der Bieter als GAEB-Datei (X84), bis acht, auch mehrere auf einmal. Beim Muster dazu «Muster-Angebote laden». Direkt: `lv.html?muster=05&preisspiegel`, mit `=muster` gleich mit den Muster-Angeboten.
- Zuordnung über die Ordnungszahl; führende Nullen zählen nicht («1.10» = «01.0010»). Abgelehnt wird:
  - eine Datei ohne Einheitspreise;
  - ein Angebot, das weniger als die Hälfte der Positionen trifft;
  - ein Angebot, bei dem mehr als die Hälfte der gefundenen Positionen andere Mengen hat (wohl ein anderes LV mit derselben Gliederung).
- Rechnerische Prüfung nach dem Vorbild der VOB/A § 16c Abs. 2: gerechnet wird mit den Mengen des LV und den Einheitspreisen der Bieter. Weicht der Gesamtbetrag einer Position im Angebot um mehr als 1 Cent von Menge × Einheitspreis ab, ist das ein Rechenfehler; es gilt der Einheitspreis. Einheitspreise mit drei Nachkommastellen werden genau gerechnet. Bei privaten Bauherren ist die VOB/A nicht verpflichtend; das Werkzeug folgt ihr als bewährter Praxis.
- Prüfhinweise je Position:
  - fehlt im Angebot, ohne Einheitspreis, Nullpreis, negativer Einheitspreis;
  - Menge im Angebot geändert, Rechenfehler;
  - ab drei Preisen: Einheitspreis mehr als 30 % über oder unter dem Median.
- Je Bieter:
  - geprüfte Summe netto (ohne Bedarfspositionen; gibt es Grund- und Wahlpositionen, mit der gewählten Ausführung) und Summe laut Angebot;
  - Nachlass laut Datei (`DiscountPcnt` oder `DiscountAmt` in den Summen): im Preisspiegel genannt («für die Wertung prüfen»); gewertet wird er in der Vergabe, in Prozent (siehe Wertung);
  - Abweichung zum bepreisten LV;
  - Rang nur für vollständige Angebote, nach der geprüften Summe (gleiche Summe, gleicher Rang);
  - Hinweis auf Mischkalkulation: mindestens zwei Positionen mehr als 30 % über und zwei mehr als 30 % unter dem Median;
  - Abstand des günstigsten zum nächsten Angebot, ab 10 % mit dem Hinweis, die Angemessenheit der Preise zu prüfen (VOB/A § 16d Abs. 1). Die Rechtsprechung sieht die Schwelle für eine Aufklärung meist bei 20 %, teils schon bei 10 %.
  - Die Schwellen (30 % zum Median, 10 % zum nächsten Angebot) hat Gari am 20.12.2026 so festgelegt («pon los umbrales como tú los propones»).
- Ansicht mit Einheitspreisen (mit Median) oder Gesamtbeträgen; Spalten nach Rang; der niedrigste Einheitspreis je Position fett.
- Excel: je Position EP und GP des bepreisten LV und je Bieter, Median, Prüfhinweise; unten Summen, Summe laut Angebot, Rang, Abweichung und Hinweise. GP und Summen sind Formeln (`RUNDEN`, `SUMMEWENN` ohne Bedarfspositionen), Beträge im Format 1.234,56.
- Nur Prüfhinweise, keine Wertung: Eignung, Nebenangebote, Wertungskriterien und die Aufklärung mit den Bietern bleiben im Büro. Nichts wird gespeichert.

### Muster-Angebote

Erfundene Bieter zu den Muster-LVs; Datum ist die Angebotsabgabe im Muster-Vergabeterminplan.

| VE | Bieter | Zeigt |
|---|---|---|
| 05 | Muster-Bieter A | vollständig und richtig gerechnet |
| 05 | Muster-Bieter B | einen Rechenfehler (Gesamtbetrag mit 11 statt 12 Stück), Nachlass 2 % in der Datei |
| 05 | Muster-Bieter C | Mischkalkulation (Nebenleistungen hoch, Hauptpositionen niedrig), einen Nullpreis; am günstigsten, 13,2 % unter dem nächsten |
| 05 | Muster-Bieter D | eine geänderte Menge, eine Position ohne Preis (unvollständig) |
| 16 | Muster-Bieter E, F, G | vollständig; F liegt 15,9 % unter dem nächsten Angebot |

## Vergabe abschließen (HOAI LPH 6 f, 7 b bis h)

- Im LV oder im Preisspiegel «Vergabe». Direkt: `lv.html?muster=05&vergabe`, mit `=muster` gleich mit den Muster-Angeboten.
- **Angaben:** Bauvorhaben, Bauherrschaft mit Anschrift, Verfahren, Nebenangebote, Termine und der Vorschlag mit Begründung. Beim Muster aus `projektangaben` und `vergabeplan` der Muster-Daten (Termine aus dem Muster-Vergabeterminplan); sonst einzutragen. Beim Muster und bei einer geöffneten Datei bleiben die Angaben, solange das Fenster offen ist; in einer Vergabe im Projekt speichert das Office sie.
- **Termine:** Fragen bis eine Woche vor der Angebotsfrist (mindestens drei Tage nach dem Versand). Bindefrist sieben Kalendertage nach dem geplanten Auftrag, nach dem Vorbild der VOB/A § 10 so kurz wie möglich. Ausführung von und bis: die Vorgänge der Gewerke der Einheit im Bauzeitenplan, aus dem der Vergabeterminplan gerechnet ist (beim Muster `ausfuehrungVon`, `ausfuehrungBis` im `vergabeplan`); sie stehen in der Aufforderung und im Auftragsschreiben als Vertragsfristen. Hinweise: Reihenfolge der Termine, Angebotsfrist unter 10 Kalendertagen nach dem Versand (§ 10 Abs. 1), Bindefrist über 30 Kalendertage (§ 10 Abs. 4), Auftrag nach dem Ende der Bindefrist.
- **Bürovorlagen als Word** (A4, Arial, wie die Projektdokumente):
  - Aufforderung zur Abgabe eines Angebots: Fristen, Angebot an die Bauherrschaft, Abgabe in Textform (Angebotsschreiben, X84 und PDF), Fragen und Hinweise auf Unklarheiten für alle Bieter gleich, Bindefrist, Nebenangebote, Zuschlagskriterium Preis, Ausführung; zum Angebot: fehlende Preise werden grundsätzlich nicht nachgefordert, Mengen und Texte nicht ändern, es gilt der Einheitspreis, Nachlässe ohne Bedingungen nur in Prozent in der X84 (Skonti nie gewertet), VOB/B und VOB/C, keine AGB des Bieters, vertrauliche Prüfung nach der Frist; Anlagen. Ohne die Namen der anderen Bieter (VOB/A § 12a Abs. 3);
  - Bietergespräch je Bieter, vertraulich (VOB/A § 15): Leitfaden aus den Prüfhinweisen des Preisspiegels (je Auffälligkeit eine Frage; bei fehlenden Preisen der Hinweis auf § 16a Abs. 2) und drei feste Punkte (Fabrikate, Termine, Nachunternehmer), Spalte für die Antworten, Ergebnis zum Ankreuzen, Unterschriften;
  - Vergabevorschlag an die Bauherrschaft: Angebote mit Rang nach der Wertung, geprüfter Summe und (wenn ein Nachlass zählt) Wertungssumme, netto und brutto; Ergebnisse der Prüfung, Kosten je KG (Kostenberechnung, bepreistes LV, Vorschlag; mit Nachlass auch die Summe danach), Vorschlag mit Auftragssumme und Begründung, Entscheidung zum Ankreuzen;
  - Vergabevermerk (VOB/A § 20 als Vorbild): Ablauf mit Terminen, Angebote, Prüfung und Wertung, Ergebnis je Bieter mit Grund, Vorschlag, Kosten;
  - Auftragsschreiben der Bauherrschaft an den Auftragnehmer: Nachlass laut Angebot, vorläufige Auftragssumme netto, USt und brutto, Einheitspreisvertrag, Beginn und Fertigstellung als Vertragsfristen (Einzelfristen des Bauzeitenplans keine, VOB/B § 5 Abs. 1), Vertragsbestandteile in der Rangfolge der VOB/B § 1 Abs. 2 mit VOB/C, keine AGB des Auftragnehmers, Empfangsbestätigung; nach der Bindefrist oder bei geänderten Mengen die Bitte, die Annahme zu erklären (VOB/A § 18 Abs. 2, BGB § 150);
  - Absagen an die übrigen Bieter, ein Schreiben je Seite.
- **Wertung** (`wertung(ps)` in `vergabe-dokumente.js`): Zuschlagskriterium Preis. Wertungssumme = geprüfte Summe abzüglich eines Nachlasses ohne Bedingungen in Prozent aus der X84 (die Stelle, die die Aufforderung nennt: VOB/A § 13 Abs. 4, § 16d Abs. 4; VHB 212 Nr. 3.7); Rang nach der Wertungssumme, nur vollständige Angebote. Ein Nachlass als Betrag wird nicht gewertet, bleibt aber Teil des Angebots: `auftragssumme` zieht ihn ab, wie den Nachlass in Prozent. Der Preisspiegel selbst bleibt beim Rang nach der geprüften Summe; der Kostenvergleich wertet den Nachlass in Prozent wie bisher.
- Ein Dokument entsteht nur vollständig, ohne Platzhalter; sonst nennt die Seite, was fehlt (das Auftragsschreiben braucht auch «Ausführung von» und «Ausführung bis»). Eine Begründung braucht der Vorschlag, wenn er nach der Wertung nicht Rang 1 ist oder Prüfhinweise hat (auch einen Nachlass laut Datei); ein unvollständiges Angebot kann nicht vorgeschlagen werden. Im Vorschlag und im Vermerk stehen die Prüfhinweise als Ergebnis («gewertet mit dem Einheitspreis»), nicht als Aufgabe.
- Geprüft am 20.12.2026 gegen VOB/A 2019 Abschnitt 1, VOB/B 2016, BGB § 150 und die Formblätter 211, 212, 321, 331, 332 und 338 des VHB Bund (Lesefassung 2023). Behoben: die Aufforderung nannte alle Bieter (Verteiler), die Wertung rechnete den Nachlass nicht ein und das Auftragsschreiben nannte ihn nicht, die Rangfolge der Vertragsbestandteile stellte das Angebot über die Vertragsbedingungen und ließ die VOB/C aus.
- **Auftrag und Kostenstand:** je KG Kostenberechnung (Kostenvorgaben des LV), bepreistes LV und Auftrag mit Abweichung; das Auftrags-LV als GAEB X86 (Texte und Preise des Vorschlags, Auftraggeber und Auftragnehmer mit Anschrift, Datum des Auftrags, Summen); die Auftragspreise als Excel mit Herkunft («Angebot … vom …»). Den Datenpool des Büros speisen die Vergaben seit 23.12.2026 von selbst (`vergabe-preise.js`): je Position der Preis des gewählten Angebots, sonst der Median, ein Nachlass in Prozent abgezogen; ohne Namen der Firmen, ohne Pauschalen und Stundenlohn. Im Projekt übernimmt der Kostenvergleich die Auftragssumme in die Kostenberechnung; damit stehen die Preise im Datenpool.
- Die Vorlagen sind Entwürfe des Büros: vor dem ersten Einsatz einmal durchsehen, besonders das Auftragsschreiben (Vertragsbedingungen, Sicherheiten, Zahlung).

## Vergabeübersicht

Auf der Startseite des Werkzeugs: alle 24 Vergabeeinheiten der Muster-Villa mit Versand, Angebotsfrist, Vorschlag und Auftrag aus dem Muster-Vergabeterminplan; wo ein Muster-LV besteht, Kostenvorgabe, bepreistes LV und die Links zu Preisspiegel und Vergabe. Im Projekt kommen Budget, Angebot und Auftrag je Einheit aus Kostenberechnung und Kostenvergleich (Pilot).

## Vergaben im Projekt (v0.4 und v0.5)

- **Anlegen:** auf der Startseite «Vergabe anlegen» (Projektleitung und Projektteam laufender Projekte) oder im Muster-LV «In ein Projekt übernehmen». Je Vergabeeinheit eine Vergabe: Projekt, Nummer der VE, Titel und die Grundlage des LV, nämlich leer, ein Muster-LV oder eine GAEB-Datei (X81, X83, X86; ein Angebot X84 kommt in den Preisspiegel). Die Startseite zeigt die Vergaben je Projekt.
- **Gespeichert** (Tabelle `office_vergaben`, Schema `tba.office.vergabe.v1`, `vergabe-stand.js`):
  - das LV;
  - die Angebote: je Datei das gelesene Angebot mit Bieter, Datum, Summen, Mengen und Preisen je OZ, ohne Texte;
  - die Angaben der Vergabe: Termine, Vorschlag, Begründung.
- **Speichern:** kurz nach jeder Änderung, auf die bekannte Revision. Hat inzwischen jemand anderes gespeichert, wird nichts überschrieben («Neu laden»). Höchstens 4,5 MB und acht Angebote je Vergabe.
- **Rechte** wie im Kostenvergleich:
  - lesen das ganze Office;
  - anlegen Projektleitung und Projektteam;
  - fortschreiben Ersteller, Projektleitung und Projektteam.
  - Wer nur liest, sieht LV, Preisspiegel und Angaben und bekommt die Bürovorlagen aus dem gespeicherten Stand.
- **LV bearbeiten** («Bearbeiten»; ein leeres LV beginnt gleich damit):
  - Kopf: Titel, VE, Stand, Gewerke, Umsatzsteuer, Vorbemerkungen und die Kostenvorgaben je KG;
  - «Aus der Kostenberechnung …» (seit 20.12.2026): je Kostengruppe des LV der Wert der Kostenberechnung des Projekts netto; hat das LV Gewerke, zählen nur Positionen dieser Gewerke (sonst die ganze Kostengruppe, das steht dabei). Jede Position zählt bei der genauesten Kostengruppe des LV; Positionen ohne Wert werden genannt. Man sieht alt und neu, wählt die Zeilen und übernimmt; die Herkunft («Aus der Kostenberechnung LPH 3 vom …, übernommen am …») steht unter den Vorgaben (`vergabe-bruecken.js`, kostenvorgaben);
  - je Titel «+ Position»; je Position Kurztext, Art (normal, Bedarf, Pauschal), KG, Menge, Einheit, Einheitspreis und Langtext.
  - **Grund- und Wahlpositionen** (23.12.2026; Regeln in `lv-kern.js`: wahlVon, wahlgruppen, zaehlt; Bedienung in `vergabe-stand.js`: alternativeNeu, waehle):
    - «+ Wahlposition» legt zu einer Position eine andere Ausführung an, gleich darunter, ohne Preis. Ist das LV bei den Bietern, kommt sie mit der nächsten freien OZ ans Ende des Titels.
    - An der Position: `wahl: {g, n}` (Gruppe 1–999; n = 0 ist die Grundposition, 1–9 die Wahlpositionen). Am LV: `wahl: {g: n}`, welche gerade gilt; ohne Eintrag die Grundposition.
    - In jeder Gruppe zählt eine: für Summen, Kostenkontrolle, Preisspiegel, Kostenvergleich und Auftrag. Was nicht zählt, steht in Klammern.
    - Im Preisspiegel zeigt die Karte «Grund- und Wahlpositionen» je Ausführung das Mehr oder Weniger beim LV und bei jedem Bieter und wer damit das günstigste Angebot hätte. Dort wählt man; alles rechnet sofort neu.
    - Gewählt, aber von einem Bieter nicht angeboten: Sein Angebot ist unvollständig. Nicht gewählt und nicht angeboten: nur ein Hinweis.
    - Entfernen räumt auf: Fehlt die Grundposition, ist es die nächste Ausführung; bleibt nur eine, ist sie eine gewöhnliche Position.
    - Vergabevorschlag und Vergabevermerk nennen, was statt der Grundposition gewählt ist; ins Auftrags-LV (X86) kommt die Wahl mit, ohne die Wahlpositionen, die der Bieter nicht angeboten hat.
  - «+ Untertitel» (23.12.2026): Hat der Titel schon Positionen, nimmt der erste Untertitel sie auf; Titel und Positionen nebeneinander kennt GAEB nicht. Höchstens zwei Ebenen.
  - Ordnen (23.12.2026; `vergabe-stand.js`: verschiebePosition, verschiebeTitel, schritt): am Griff ziehen oder mit den Pfeiltasten, auch in einen anderen Titel. Nummeriert wird danach nur, wo sich etwas geändert hat (Zehnerschritte).
  - «Positionen übernehmen …» (23.12.2026; `vergabe-bruecken.js`: positionenAusKb, positionenAusLv): aus der Kostenberechnung des Projekts mit Menge und Einheitspreis netto, vorgewählt nach Gewerk, sonst Kostengruppe des LV; aus einem LV des Büros oder einem Muster-LV nur Texte, Einheit und Kostengruppe. Notizen der Kostenberechnung und LVs der Fachplanung kommen nicht vor. Die Herkunft steht an der Position (`herkunft`), nicht in der GAEB-Datei.
  - Zahlen in deutscher Schreibweise («12,5»), in den Feldern ohne Tausenderpunkt. Ein ungültiger Wert ist markiert und wird nicht gespeichert.
  - Neue Positionen bekommen die nächste freie OZ (Zehnerschritte nach der höchsten). Ist das LV bei den Bietern (der Versand laut Terminen ist vorbei oder ein Angebot liegt vor: `ozFest`), bleibt jede OZ: Ziehen und «Neu nummerieren» gibt es dann nicht.
- **Stände:** «Stand festhalten» mit Bezeichnung (Tabelle `office_vergabe_versions`). Ein Stand lässt sich zurückholen; vorher hält das Office den jetzigen fest.
- **Termine aus dem Vergabeterminplan:** hat das Projekt einen Vergabeterminplan (Terminplan, LPH 6) mit dieser VE, übernimmt «Termine aus dem Vergabeterminplan» Versand, Angebotsfrist, Vorschlag, Entscheidung und Auftrag. Fragen bis und Bindefrist rechnet das Office wie oben; Ausführung von und bis kommen aus dem Bauzeitenplan und sind einzutragen. Ist der Vergabeterminplan noch ein Entwurf, sagen Knopf, Meldung und Überschrift das («aus dem Entwurf des Vergabeterminplans»).
- **Verlauf des Projekts** (Bereich Kosten): angelegt; geändert, wenn sich die Zahl der Positionen, die Zahl der Angebote oder der Vorschlag ändern, nicht bei jedem Text.
- **In den Kostenvergleich** (Karte «Im Projekt» in der Vergabe; `vergabe-bruecken.js`):
  - je Titel des LV eine Teilleistung, Bedarfspositionen und nicht gewählte Wahlpositionen getrennt unter «Weitere Leistungen»; je Bieter die geprüften Beträge netto wie im Preisspiegel; Nachlass in Prozent laut Angebot, Datum des Angebots;
  - fehlt einem Bieter in einem Titel ein Preis, bleibt der Betrag leer («nachfragen», mit Teilsumme und OZ), so ist das Angebot auch dort unvollständig; Prüfhinweise des Preisspiegels stehen kurz im Umfang der Zelle;
  - fehlen einem Bieter nur Preise von Bedarfspositionen, wertet der Kostenvergleich ihn (er zählt nur die vergleichbaren Leistungen), der Preisspiegel nicht; das sagt die Meldung;
  - verknüpft mit der Kostenberechnung wird im Kostenvergleich selbst; von dort geht der Auftrag je Teilleistung in die Kostenberechnung (Herkunft «Angebot»).
  - Ein zweites Übernehmen fragt zuerst, hält den Stand des Kostenvergleichs fest und behält, was das Büro dort ergänzt hat: Verknüpfungen, Notizen, Gruppen, Übernahmen, eigene Bieter und Zeilen. Was nicht mehr im Preisspiegel oder LV steht, bleibt stehen und wird genannt.
- **In die Entscheidungsliste:** der Vorschlag als Zeile «vorbereitet», wie «+ Entscheidung» in der Liste: Thema, Herkunft «Vergabe VE …», Frage an die Bauherrschaft, je vollständigem Angebot eine Option nach dem Rang der Wertung, mit der Summe des Auftrags (geprüfte Summe abzüglich des Nachlasses laut Angebot; die Liste rechnet die Mehrkosten), Empfehlung und Begründung des Büros, «Entscheidung bis» aus den Terminen. Nur wenn der Vergabevorschlag vollständig ist (dieselbe Prüfung wie für das Word). Fehlt die Liste, entsteht sie leer; steht dieselbe Frage schon da, nichts Neues. Vorlegen und entscheiden bleiben in der Liste; die Vergabe zeigt danach Status und Entscheidung.
- **LVs der Fachplanung** (v0.6): beim Anlegen «Aufgestellt von: Fachplanung» mit Disziplin (Pflicht) und Büro, meist mit der GAEB-Datei der Fachplanung (X81, X83); im Kopf des LV steht «Fachplanung HLS (Büro)», im Bearbeiten lässt es sich ändern.
- **Schnittstellen prüfen** (v0.6, HOAI LPH 6 c; `lv-schnittstellen.js`): auf der Startseite je Projekt. Verglichen werden die Kurztexte aller LVs des Projekts, Büro und Fachplanung:
  - «möglicherweise doppelt»: gleicher oder fast gleicher Kurztext in zwei LVs;
  - «gemeinsame Bauteile: wer liefert was?»: dasselbe Bauteil in zwei LVs, etwa die Hebe-Schiebe-Tür im LV Fenster und ihr Antrieb im LV Elektro;
  - allgemeine Positionen, die jedes LV hat (Baustelleneinrichtung, Stundenlohn, Bemusterung, Aufmaß, Reinigung …), zählen nicht;
  - mit dem Vergabeterminplan des Projekts: Vergabeeinheiten ohne LV, nach dem Versand laut Plan, und LVs ohne Einheit im Plan.
  - Hinweise aus gleichen Wörtern, keine Wertung; was zu klären ist, kommt in die Schnittstellenliste des Projekts (Link). Nur lesen, nichts wird gespeichert.

## Rechnen

- Beträge in Cent als BigInt.
- Gesamtbetrag = Menge (drei Nachkommastellen) × Einheitspreis (Cent), kaufmännisch auf Cent gerundet.
- Bedarfspositionen (`art: 'bedarf'`, GAEB `Provis WithoutTotal`) gehen nicht in die Summe; ein Titel nur mit Bedarfspositionen zeigt deren Summe in Klammern. Von Grund- und Wahlpositionen zählt je Gruppe eine.

## GAEB DA XML 3.3: was geschrieben wird

- Namensraum `http://www.gaeb.de/GAEB_DA_XML/DA8x/3.3`, `GAEBInfo` mit Version 3.3 und VersDate 2021-05.
- `PrjInfo`, `Award` mit `DP` und `AwardInfo` (Währung).
- `BoQ` mit `BoQInfo`:
  - Name höchstens 20 Zeichen (VE-Nummer), LblBoQ, Datum, OutlCompl;
  - Gliederung `BoQBkdn`: Titel zwei Stellen, Position vier Stellen.
- `BoQCtgy` mit `LblTx`; `Item` in der Reihenfolge des Schemas:
  - Art (`Provis` oder `LumpSumItem`), `Qty`, `QU`;
  - `Description` mit Langtext (`DetailTxt/Text`) und Kurztext (`OutlineText`).
- X84 (nur für Beispiele und Prüfungen):
  - `CTR` mit Adresse;
  - je Position `Qty`, `UP`, `IT` ohne Texte;
  - `Totals` je Titel und im `BoQInfo`.
- Beim Lesen auch die Summen des Angebots (`BoQInfo/Totals`): Gesamtbetrag, Nachlass mit dem Betrag danach, netto, brutto; das Datum der Datei (`GAEBInfo/Date`); bei X86 Auftraggeber und Datum des Auftrags.
- X86 (Auftragserteilung): wie X81 mit Einheitspreis und Gesamtbetrag je Position (`UP`, `IT` zwischen Einheit und Texten), `OWN` und `CTR` mit Anschrift, `ContrDate` und Summen je Titel und LV.
- Grund- und Wahlpositionen (23.12.2026): `ALNGroupNo` (Gruppe) und `ALNSerNo` (0 Grundposition, 1–9 Wahlpositionen) in X81, X83 und X86; im Auftrag dazu `Accepted` (`AltAccept` bei der gewählten Wahlposition, `BasReject` bei der ersetzten Grundposition). Ein Angebot (X84) nennt sie nicht; die Zuordnung kennt nur das LV. `NotOffered` im Angebot wird gelesen: nicht angeboten.
- Geprüft am 23.12.2026 gegen die amtlichen Schemata GAEB DA XML 3.3, Stand 2021-05: alle Muster-LVs und Muster-Angebote, X81, X83, X84 und X86, mit und ohne Wahlpositionen, sind gültig. Die Schemata liegen nicht im Repo.
- Noch nicht: Zuschlagspositionen, Preisanteile (UPComp), Textergänzungen der Bieter, Lose. Beim Lesen werden Zuschlagspositionen gemeldet und nicht übernommen.
- Der eigene XML-Leser lehnt Dateien mit DOCTYPE ab; ältere Kodierungen (ISO-8859-1) liest die Seite nach der XML-Deklaration.

## Muster-LVs v0.1

| VE | LV | Positionen | Kostenvorgaben (erfunden) |
|---|---|---|---|
| 05 | Fenster und Außentüren | 22 (davon 5 Bedarf) | KG 334, KG 391 |
| 16 | Innentüren | 9 (davon 2 Bedarf) | KG 344, KG 391 |

- Eigene, herstellerneutrale Texte des Büros für die Muster-Villa (750 m² BGF). Keine Normtexte, keine Marken.
- Mengen und Einheitspreise sind erfundene Richtwerte des Musters (netto), kein Angebot.

## Was folgt

- Weitere Muster-LVs.
- GAEB: die Profile der Phasen sind geprüft (`tests/office-gaeb-schema.test.mjs`); der Import in das AVA-Programm des Büros steht aus.
