# Muster-Bauzeitenplan LPH 8

Woher Gewerke, Dauern und Abhängigkeiten kommen und was das Office beim Anlegen für ein Projekt daraus macht. Ein Terminplan enthält keine Notizen; die Begründungen stehen hier. Wie man damit arbeitet, erklärt Teil V von `terminplan-hilfe.html`.

## Wozu

- Der Bauzeitenplan ist der Terminplan der LPH 8 eines Projekts (HOAI Anlage 10: Aufstellen, Fortschreiben und Überwachen eines Terminplans als Balkendiagramm).
- Er entsteht aus der Kostenberechnung des Projekts: nur die Gewerke, die gebaut werden.
- Die Vorläufe, an denen eine Villa in der Regel hängt, gehören dazu: Entscheidungen der Bauherrschaft, Vergabe, Werkplanung, Fertigung und Lieferung.

## Aufbau

| PSP | Abschnitt | Inhalt |
|---|---|---|
| 00 | Vergabe, Bemusterung und Lieferzeiten (zugeklappt) | je Gewerk mit Vorlauf: Entscheidung der Bauherrschaft → Vergabe → Werkplanung, Fertigung, Lieferung |
| 01 | Baubeginn, Erdarbeiten und Rohbau | Baugenehmigung, Baubeginn, Abbruch, Baugrube, Bodenplatte, UG, Rohbau oder Holzbau EG/OG, Stahlbau, Dachkonstruktion, Richtfest |
| 02 | Dach und Gebäudehülle | Dachdeckung, Dachabdichtung, Spengler, Fenster, Gebäude dicht, Fassadenbekleidung, Außenputz, Sonnenschutz, Gerüst ab |
| 03 | Technische Anlagen | Hausanschlüsse, Rohinstallation HLS und Elektro, Aufzug, Wärmeerzeuger in Betrieb, Endmontagen, Medientechnik |
| 04 | Innenausbau | Trockenbau, Innenputz, Fußbodenheizung, Estrich, Trocknung und Belegreife, Fliesen, Naturstein, Maler, Parkett, Metallbau, Glas, Innentüren, Schreiner, Kamin, Sauna, Schließanlage |
| 05 | Außenanlagen | Stützwände, Gelände und Unterbau, Wege und Terrassen, Gartenbauten, Pool, Pflanzung |
| 06 | Abnahmen und Übergabe | Inbetriebnahmen, Baureinigung, Abnahme, Fertigstellung, Mängelbeseitigung, Übergabe |

- **Meilensteine für die Bauherrschaft:** Baubeginn, Richtfest, Gebäude dicht, Außenanlagen fertig, Fertigstellung, Übergabe.
- **«Estrich belegreif»** steht nur im Plan, nicht in den Fristen des Teams.

## Regeln

- **So spät wie möglich:** Entscheidungen, Vergaben und Lieferzeiten liegen so spät, wie ihre Nachfolger es erlauben, nie früher als vorwärts gerechnet.
  - Das Datum einer Entscheidung ist der späteste Tag.
  - Sie liegen nur dann auf dem kritischen Weg, wenn es die Montage auch tut.
- **Plan und Baubeginn:** Der Plan beginnt 40 Arbeitstage vor dem Baubeginn. Hängt der Baubeginn an einem Meilenstein (etwa M07 der LPH 5), schlägt der Dialog 40 AT danach vor: dann beginnt der Bauzeitenplan mit dem Meilenstein. Nennt der Terminplan der Planung den Baubeginn selbst («Baustellenbeginn»), ist er vorgewählt, mit 0 AT. Darin liegen die Vergabe von Erd- und Rohbau (25 AT) und 10 AT Arbeitsvorbereitung. Die Baugenehmigung liegt eine Woche vor dem Baubeginn, damit der Baubeginn rechtzeitig angezeigt werden kann.
- **Aufmaß auf der Baustelle:** Schreiner, Innentüren und Glas warten zusätzlich auf den Baufortschritt (Trockenbau beziehungsweise Belegreife), Naturstein und Metallbau auf «Gebäude dicht».
- **Physik des Bauablaufs:**
  - Gebäude dicht vor dem Innenausbau;
  - Rohinstallation vor der Beplankung;
  - Wärmeerzeuger in Betrieb vor dem Aufheizen des Estrichs;
  - Trocknung mit Funktions- und Belegreifheizen (30 AT) vor den Bodenbelägen;
  - Gerüst erst nach Fassade und Spengler ab.
- **Varianten aus der Kostenberechnung:**

  | Variante | Woran erkannt |
  |---|---|
  | Keller | Erdarbeiten in KG 311–313 oder Rohbau mit UG, Untergeschoss oder Keller in der Bezeichnung |
  | Holzbau | Holzbau in den tragenden KG 331, 332, 341, 342, 351, 355 |
  | Massive Teile | Stahlbeton über Gelände: Kern, Treppenhaus |
  | Dach aus Holz | Holzbau in KG 361 oder 365 |
  | Steildach, Flachdach | Gewerk Dachdeckung beziehungsweise Dachabdichtung |
  | Innenputz, Außenputz | Putz in KG 336, 345 oder 354 beziehungsweise 335 |
  | Fußbodenheizung | Fußbodenheizung oder Heizestrich |
  | Stützwand | Beton in KG 500 |
  | Gartenbauten | KG 52x, 545–549, 56x |
  | Sauna, Pool | Sauna und Wellness in KG 300 und 400 beziehungsweise in KG 500 |

- **Fehlt ein Gewerk:** Seine Vorgänger werden mit seinen Nachfolgern verbunden, ohne seine Dauer.
- **Größe:** Die Ausführung wird mit dem Faktor √(BGF/400) skaliert, begrenzt auf 0,75 bis 1,6. Lieferzeiten, Trocknung und Vergabe werden nicht skaliert.
- **Laufende Vergabe:** Hat ein Kostenvergleich des Gewerks Angebote, dauert die Vergabe noch 5 AT und steht auf «In Bearbeitung». Steht ein Bieter als vergeben, ist sie erledigt.
- **Außenanlagen nicht im Winter:** Begänne das Gelände oder der Belag zwischen dem 15. Dezember und Ende Februar, beginnen die Außenanlagen frühestens am 1. März. Abnahme, Fertigstellung und Übergabe hängen nicht an den Außenanlagen (im Test geprüft), die Fertigstellung bleibt. Erdarbeiten, Rohbau, Dach und Fassade im Winter bleiben Hinweise: dort entscheidet die Projektleitung zwischen Winterbaumaßnahmen und einem späteren Baubeginn.
- **Pflanzfenster:** Fällt die Pflanzung in den Winter (Dezember bis Februar) oder Sommer (Juni bis August), beginnt sie frühestens am 1. März beziehungsweise 1. September.
- **Ohne Kostenberechnung** gilt als Standard eine Villa mit Keller, massiv, mit Holzdachstuhl, Steildach, Innen- und Außenputz und Fußbodenheizung.

## Hinweise zum Bauablauf

Die Hinweise verschieben nichts:

- Witterung für Erdarbeiten, Beton, Abdichtung, Holzbau, Dach, Spengler, Fassade, Außenputz und Außenanlagen zwischen dem 15. Dezember und Ende Februar;
- Pflanzzeit;
- Bodenbelag vor der Belegreife;
- Innenausbau vor «Gebäude dicht»;
- Gewerk mit mindestens 6 Wochen Vorlauf ohne Vergabe und Lieferzeit im Plan;
- Entscheidungen der Bauherrschaft, die fällig oder überfällig sind;
- Abgleich mit der Kostenberechnung: Gewerke, die seit dem Anlegen dazugekommen oder entfallen sind, und ein anderer Faktor der Ausführung (ab 0,05). Die Leiste vergleicht mit der Kostenberechnung, aus der der Plan entstand, und markiert «Aus der Kostenberechnung vom …» mit «seitdem geändert, siehe Hinweise». Der Plan ändert sich dadurch nicht.

## Bauherren-Ansicht und Mittelabfluss

- **Gesamtablauf:** die Pläne der Planung, die Vergabe und die Bauzeit.
- **Abschnitte 01–06** nach Monaten, in ihren Arbeitszeiträumen (Vorgänge mit weniger als drei Wochen Abstand bilden einen Balken; die Weihnachtspause trennt nicht), mit den Meilensteinen.
- **Ihre Entscheidungen:** das Datum ist der späteste Tag. Sie stehen auf der Zeitachse: Raute am spätesten Tag, Vergabe und Werkplanung, Fertigung und Lieferung, Beginn des Einbaus. Gelesen wird aus den Verknüpfungen des Plans, nichts wird geschätzt; eine Entscheidung, an der nichts hängt, zeigt nur die Raute. Braucht ein anderes Gewerk sie früher als das eigene (der Rohbau die Maße des Aufzugs), steht das dabei. Kein Puffer. Der Stand («liegt Ihnen vor», «entschieden am …») kommt aus der Entscheidungsliste, wo die Zeile über `termin` mit dem Plan verknüpft ist, sonst aus dem Status im Plan («Abgeschlossen»).
- **Terminentwicklung** (Meilenstein-Trendanalyse): Baubeginn, Richtfest, Gebäude dicht und Übergabe über die gesicherten Basispläne bis heute; ein Meilenstein, dessen Termin nicht mehr nach dem Stand liegt, endet auf der Diagonale. Farben aus der geprüften Palette (#257de0, #f47230, #00b894, #f2a600; Kontrast unter 3:1, deshalb Namen an den Linien und eine Tabelle mit der Verschiebung in Kalendertagen). Ohne Basisplan steht nur am Bildschirm ein Hinweis.
- **Mittelabfluss:**
  - Die Kosten je Gewerk (KG 200–600; Gewerk wie in der Kostenberechnung) werden gleichmäßig über die Arbeitstage seiner Ausführung verteilt; Lieferzeit und Trocknung zählen nicht als Ausführung.
  - Das Ergebnis steht brutto mit der Umsatzsteuer der Kostenberechnung, je Monat und kumuliert, ohne Rundungsverlust (der Rest liegt am letzten Tag).
  - Gewerke ohne Vorgang im Plan stehen gesondert.
  - Nicht enthalten: Baunebenkosten, Anzahlungen, Einbehalte.
- **Pages:** Veröffentlicht wird erst nach der Freigabe, und erst wenn das Büro die Ansicht geprüft hat; in Pages steht sie noch nicht.

## Dauern und Lieferzeiten (Referenz 400 m² BGF)

Annahmen, zu kalibrieren mit Angeboten, Bauzeitenplänen der Firmen und abgeschlossenen Projekten (Soll/Ist).

| Gewerk | Ausführung (AT) | Vorlauf nach Zuschlag | Herkunft |
|---|---|---|---|
| Fenster | 10 | 50 AT (10 Wochen) | Fenster 6–8 Wochen Lieferzeit (leanWOOD, TU München; Erfahrungen aus Bauforen), Profile zeitweise bis 12 Wochen; dazu Werkplanung und Freigabe |
| Holzbau | 10 Montage, 8 Dach | 40 AT (Werkplanung, Abbund, Vorfertigung) | Vorfertigung je nach Umfang 2–8 Wochen; Montage bis «geschlossen» oft 2–3 Wochen |
| Rohbau massiv | 35 EG/OG, UG 15 + 8 | – | Rohbau EFH 1–3 Monate (Ratgeber zum Bauablauf) |
| Aufzug | 15 | 70 AT | Annahme |
| Naturstein, Schreiner, Innentüren, Kamin, Sauna | 5–20 | 40 AT | Annahme |
| Metallbau, Sonnenschutz | 5–8 | 30 AT | Annahme |
| Glas | 5 | 20 AT nach Aufmaß | Annahme |
| Hausanschlüsse | 5 | 60 AT Antrag | Annahme |
| Estrich trocknen und heizen | 30 | – | Belegreife nach Dicke und Heizen; Messung (CM) entscheidet |

## Noch offen

- Dauern, Lieferzeiten und der Faktor für die Größe sind mit Angeboten und abgeschlossenen Projekten zu kalibrieren.
- Der Bauablauf in Pages.

## Technik

- v0.1 (08.12.2026), erzeugt aus `scripts/bauzeitenplan/muster.mjs`, nie von Hand. Vorgänge der Vorläufe: `e_` Entscheidung, `v_` Vergabe, `l_` Lieferung. Felder `bauherr`, `frist:false`, `alap` (`office-core.js`), `skaliert`, `bedingung` (`keller`, `holzbau`, `massivteile`, `holzdach`, `steildach`, `flachdach`, `innenputz`, `aussenputz`, `fbh`, `stuetzwand`, `gartenbauten`, `sauna`, `pool`).
- Fehlt ein Gewerk, wird aus P →r1 B →r2 T die Verknüpfung P →r1[0]+r2[1] mit Versatz l1+l2 T.
- Hinweise `bauzeit.js` (`pruefen`, `kbAbgleich`, `project.ausKostenberechnung.id`); Bauherren-Ansicht `bauablauf.js`, `bauablauf.html` (`kette`, `svgEntscheidungen`, `mta`, `svgMta`).
- Die Abbildungen 9 bis 12 der Anleitung rechnet `scripts/bauzeitenplan/anleitung.mjs` aus dem Muster; `tests/terminplan-anleitung.test.mjs` prüft Zahlen und Abbildungen. Nach einer Änderung am Muster neu laufen lassen.
