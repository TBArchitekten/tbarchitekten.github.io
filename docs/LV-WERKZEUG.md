# Leistungsverzeichnis (LV) · Werkzeug und GAEB

Stand: 19.12.2026 · v0.2 (Preisspiegel je Position). Seite `lv.html` (Werkzeuge → «Leistungsverzeichnis»), Logik in `lv-kern.js` und `preisspiegel-kern.js`, Muster aus `scripts/lv-muster/muster.mjs` nach `app/data/lv-muster-v0.1.json` und `scripts/lv-muster/angebote.mjs` nach `app/data/lv-muster-angebote/` (nie von Hand).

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
- Nichts wird gespeichert; eine geöffnete Datei bleibt im Browserfenster.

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
  - geprüfte Summe netto (ohne Bedarfspositionen) und Summe laut Angebot;
  - Nachlass laut Datei (`DiscountPcnt` oder `DiscountAmt` in den Summen): nur genannt, für die Wertung prüfen;
  - Abweichung zum bepreisten LV;
  - Rang nur für vollständige Angebote, nach der geprüften Summe (gleiche Summe, gleicher Rang);
  - Hinweis auf Mischkalkulation: mindestens zwei Positionen mehr als 30 % über und zwei mehr als 30 % unter dem Median;
  - Abstand des günstigsten zum nächsten Angebot, ab 10 % mit dem Hinweis, die Angemessenheit der Preise zu prüfen (VOB/A § 16d Abs. 1). Die Rechtsprechung sieht die Schwelle für eine Aufklärung meist bei 20 %, teils schon bei 10 %.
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

## Rechnen

- Beträge in Cent als BigInt.
- Gesamtbetrag = Menge (drei Nachkommastellen) × Einheitspreis (Cent), kaufmännisch auf Cent gerundet.
- Bedarfspositionen (`art: 'bedarf'`, GAEB `Provis WithoutTotal`) gehen nicht in die Summe; ein Titel nur mit Bedarfspositionen zeigt deren Summe in Klammern.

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
- Beim Lesen auch die Summen des Angebots (`BoQInfo/Totals`): Gesamtbetrag, Nachlass mit dem Betrag danach, netto, brutto.
- Noch nicht: Wahl- und Alternativpositionen, Zuschlagspositionen, Preisanteile (UPComp), Textergänzungen der Bieter, Lose. Beim Lesen werden Zuschlagspositionen gemeldet und nicht übernommen.
- Der eigene XML-Leser lehnt Dateien mit DOCTYPE ab; ältere Kodierungen (ISO-8859-1) liest die Seite nach der XML-Deklaration.

## Muster-LVs v0.1

| VE | LV | Positionen | Kostenvorgaben (erfunden) |
|---|---|---|---|
| 05 | Fenster und Außentüren | 22 (davon 5 Bedarf) | KG 334, KG 391 |
| 16 | Innentüren | 9 (davon 2 Bedarf) | KG 344, KG 391 |

- Eigene, herstellerneutrale Texte des Büros für die Muster-Villa (750 m² BGF). Keine Normtexte, keine Marken.
- Mengen und Einheitspreise sind erfundene Richtwerte des Musters (netto), kein Angebot.

## Was folgt

- LVs je Projekt speichern und bearbeiten (Tabellen mit RLS wie die Kostenberechnung).
- Die geprüften Summen aus dem Preisspiegel in den Kostenvergleich des Projekts übernehmen; der Vergabevorschlag aus dem Preisspiegel.
- Weitere Muster-LVs.
- Gegenprüfung der GAEB-Dateien mit einem zweiten Programm.
