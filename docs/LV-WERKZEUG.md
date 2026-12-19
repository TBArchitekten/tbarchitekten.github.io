# Leistungsverzeichnis (LV) · Werkzeug und GAEB

Stand: 19.12.2026 · v0.1. Seite `lv.html` (Werkzeuge → «Leistungsverzeichnis»), Logik in `lv-kern.js`, Muster aus `scripts/lv-muster/muster.mjs` nach `app/data/lv-muster-v0.1.json` (nie von Hand).

## Was v0.1 kann

- **Muster-LVs ansehen**: Titel und Positionen mit OZ, Kurztext, Langtext (aufklappen), Menge, Einheit, Einheitspreis und Gesamtbetrag. Bedarfspositionen sind markiert und zählen nicht zur Summe; Pauschalpositionen sind markiert. Dazu Summe netto, Umsatzsteuer und brutto.
- **Kostenkontrolle** (HOAI LPH 6 e): das bepreiste LV je Kostengruppe gegen die Vorgaben, mit Abweichung in Euro und Prozent; ab 10 % hervorgehoben.
- **Prüfung des LV**:
  - OZ nach der Gliederung, doppelte OZ;
  - Kurztext (Hinweis über 70 Zeichen), Menge größer null;
  - Einheit (höchstens vier Zeichen, wie GAEB), Kostengruppe nach DIN 276;
  - Pauschalposition mit «psch».
- **Export als GAEB DA XML 3.3**: X83 (Angebotsaufforderung, ohne Preise) und X81 (Leistungsbeschreibung).
- **Druck** mit oder ohne Preise («Ohne Preise zeigen» blendet Einheitspreise, Gesamtbeträge und die Kostenkontrolle aus).
- **Jede GAEB-DA-XML-Datei öffnen** (X81 bis X86, auch 3.2), etwa Angebote der Bieter (X84). Gezeigt werden:
  - Bieter, Einheitspreise und Gesamtbeträge;
  - die rechnerische Prüfung: Gesamtbetrag im Angebot gegen Menge × Einheitspreis, Summe im Angebot gegen gerechnet.
- Nichts wird gespeichert; eine geöffnete Datei bleibt im Browserfenster.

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
- Preisspiegel je Position aus mehreren Angeboten (X84) mit Auffälligkeiten.
- Weitere Muster-LVs.
- Gegenprüfung der GAEB-Dateien mit einem zweiten Programm.
