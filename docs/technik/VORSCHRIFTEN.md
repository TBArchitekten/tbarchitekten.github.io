# Vorschriften · Technik

Der amtliche Wortlaut der Gesetze und Verordnungen, mit denen das Büro plant, liegt in der Datenbank des Office. Jede Nacht wird er mit der Quelle verglichen; ändert sich ein Paragraf, entsteht eine neue Fassung, die alte bleibt lesbar.

## Woher die Texte kommen

| Land | Quelle | Weg |
| --- | --- | --- |
| Bayern | Bürgerservice BAYERN.RECHT, `https://www.gesetze-bayern.de/Content/Zip/<Kennung>` | Zip mit XML (Form `byrecht-norm`), täglich neu gebaut. Die Nutzungsbedingungen geben Texte und Anlagen zur Weiterverwendung frei, auch gewerblich. |
| Bund | Bundesrecht als Markdown, jede Nacht aus `gesetze-im-internet.de` abgezogen: `raw.githubusercontent.com/Gesetze-fuer-KI/bundesrecht` | Das Portal des Bundes antwortet weder Supabase noch den Prüfläufen (geprüft am 25.12.2026). Der amtliche Link steht trotzdem bei jedem Paragrafen. |
| Nordrhein-Westfalen, Brandenburg | Landesrecht als Markdown, jede Nacht aus RECHT.NRW und BRAVORS abgezogen: `raw.githubusercontent.com/Gesetze-fuer-KI/landesrecht-nw` und `-bb` | Der Abzug hält die Regeln der Portale für Maschinen ein. Der Kopf der Datei nennt den Tag, ab dem die Fassung gilt. Brandenburg erlaubt nur eine Anfrage alle 20 Sekunden; sein Text kann zwei Tage alt sein. |
| Sachsen | REVOSax, `https://www.revosax.sachsen.de/vorschrift/<Nummer>` | HTML der amtlichen Seite, eine Seite je Gesetz; die Regeln für Maschinen erlauben es. |
| Baden-Württemberg | Neufassung der LBO vom 16.03.2026, Gesetzblatt 2026 Nr. 44 (PDF des Landtags) | Einmal gelesen mit `scripts/vorschriften/gesetzblatt_bw.py`. Das Landesportal schließt das automatische Lesen aus; Änderungen daher von Hand. |
| Hessen: Richtlinien und Bauvorlagenerlass | Anhänge HE 8 bis HE 12 der H-VV TB (Stand 20.11.2025), Anlage 2 des Erlasses vom 04.08.2026 (wirtschaft.hessen.de) | Seiten ausgeschnitten, gelesen mit `aus_pdf.py`. Fußnoten mit Buchstaben (`noten_abc`) kommen zu dem Abschnitt, in dem ihr Buchstabe steht. |
| Hessen und Rheinland-Pfalz: Nachbarrecht | Broschüren der Justizministerien (Hessen Stand 2022 mit zwei Buchseiten je Blatt: `buchseiten`; Rheinland-Pfalz Fassung 2003, die Änderung vom 22.12.2025 aus dem Gesetzblatt) | `laender.py`. |
| Nur eingescannt: Muster-Beherbergungsstättenverordnung, Hinweise von Rheinland-Pfalz | is-argebau.de, mkbwk.rlp.de | Gelesen mit Texterkennung, am Bild geprüft und abgeschrieben (`laender_abschriften.py`, `abschriften/`; `laender_rp.py`). Das Muster stimmt Wort für Wort mit der hessischen Richtlinie überein, wo diese nichts ändert. |
| Hessen | «Hessische Bauordnung», Broschüre des Ministeriums (wirtschaft.hessen.de, Stand Oktober 2025) | Einmal gelesen mit `aus_pdf.py`, liegt in der Ablage. Die Schriften des PDF sagen nicht, welches Zeichen sie zeigen; `mit_zeichen` ergänzt die Tabelle dazu. Das Landesportal schließt das automatische Lesen aus. |
| Berlin | Gegenüberstellung der Senatsverwaltung, alt und neu, das ganze Gesetz (berlin.de, Stand 09.07.2026) | Einmal gelesen mit `scripts/vorschriften/aus_synopse_be.py`: die rechte Spalte, Zelle für Zelle. Die Senatsverwaltung nennt sie eine unverbindliche Arbeitshilfe; das steht über dem Gesetz (`HERKUNFT` im Kern). |
| Richtlinien, Muster, BayTB, MVV TB, VOB/A, VOB/B, DSGVO, LBauO M-V | Ablage im Repo: `vorschriften-texte/*.json` und `vorschriften-bilder/*.png`, je Regelwerk eine Datei | Einmal aus der amtlichen Ausgabe gelesen (unten). Ob dort noch dieselbe Ausgabe steht, prüft das Office einmal in der Woche. |

| Baden-Württemberg (ohne LBO), Hamburg, Niedersachsen, Rheinland-Pfalz, Thüringen; in Hessen GaV und HGBP, in Berlin BauVorlV, BetrVO und WTG; Denkmalschutz in Berlin, Hessen, Mecklenburg-Vorpommern | Gesetz- und Verordnungsblätter der Länder, bei fünf Denkmalschutzgesetzen eine Textsammlung von 2023 als Anfang | Zusammengesetzt mit `scripts/vorschriften/laender.py` (unten), liegt in der Ablage. Die Portale dieser Länder schließen Maschinen aus, ihre Gesetzblätter nicht. |
| Rheinland-Pfalz: LBauO und BauuntPrüfVO | Gegenüberstellung des Ministeriums der Finanzen zur Novelle 2021: Ihre linke Spalte ist der ganze Text vom 18.06.2019 | Anfang für `laender.py`; danach sechs Änderungen der LBauO und vier der Verordnung aus dem Gesetzblatt. |
| Rheinland-Pfalz, Denkmalschutz | Ausgabe der Generaldirektion Kulturelles Erbe (gdke.rlp.de) | Einmal gelesen mit `aus_ausgabe.py`. |

Für die übrigen Gesetze der Länder steht in `vorschriften-laender.js`, welches welche Sache regelt, mit der amtlichen Seite.

Gesetze und Verordnungen sind gemeinfrei (§ 5 Abs. 1 UrhG), ebenso, was ein Ministerium im Bundesanzeiger oder Ministerialblatt bekannt macht (VOB/A, VOB/B, BayTB). Muster und Richtlinien der Bauministerkonferenz sind amtliche Werke (§ 5 Abs. 2 UrhG): Quelle nennen, nichts ändern. Normen (DIN) und VOB/C sind nicht frei: Das Office nennt sie beim Namen und verlinkt, mehr nicht.

## Aus Gesetzblättern

`scripts/vorschriften/laender.py <id> --pdf <Ordner>` nimmt die erste Fassung und arbeitet jede spätere Änderung ein, so wie sie im Gesetzblatt steht: «In § 7 Absatz 1 Satz 1 wird das Wort „oder“ durch das Wort „und“ ersetzt». Bleibt eine Anweisung offen, schreibt es nichts. `--quellen` nennt die Hefte mit ihrer Adresse.

- `laender_<land>.py`: je Gesetz das Heft der ersten Fassung (`stamm`), die Änderungen in ihrer Reihenfolge, was davon von Hand eingearbeitet ist (`hand`, mit Grund) und was erst später gilt (`spaeter`). `aus_gesetzblatt.py` liest ein Blatt nach Lage und Schrift der Zeichen; `aus_bild.py` liest gescannte Blätter zweispaltig mit `tesseract` (Ergebnis in `OCR_LAGER`). `einarbeiten.py` versteht die Anweisungen.
- **Was von Hand hinzukam,** steht dort am Bild nachgesehen: Tabellen ohne Linien, Vordrucke, ein Druckfehler mit Fundstelle der Berichtigung.
- **Nie still:** Findet das Programm einen Ort nicht, steht ein Wort nicht da oder zweimal, endet ein Zitat nicht, fehlt der Schluss einer Änderung, stehen zwei Anweisungen in einem Satz oder soll umgezählt werden, was dieselbe Änderung schon neu gefasst hat, meldet es den Punkt und schreibt nichts.
- `pruefe.py <id>` sieht den fertigen Text an: Zählung der Paragrafen, Absätze und Punkte, gerissene Zeilen, Überschriften mit Text darin, der Anfang einer Anlage in einem Paragrafen, Verweise auf Sätze, Absätze und Nummern, die es nicht gibt. Jede Auffälligkeit ist am Blatt geklärt. Die gescannten Blätter sind zweimal gelesen und verglichen.
- **Was später gilt** (`kuenftig` in der Datei: Tag, Fundstelle, nur die geänderten Paragrafen, `weg`, `nach`): Bis zum Tag nennt es die Vorschrift als Ankündigung, am Tag selbst setzt `ausAblage` es ein; der Lauf der Nacht wartet dann keine Woche. So kommen der Denkmalschutz in Hessen am 01.01.2027 und die Thüringer Bauordnung am 20.01.2027 und 04.04.2028.
- **Kürzel in mehreren Ländern** («VStättVO», «DSchG»): `verlinke` nimmt das Land des Projekts, sonst das einzige, das der Text nennt; sonst bleibt die Fundstelle Text (`VIELE` in `vorschriften-verweis.js`).
- **Paragrafen, die ein anderes Gesetz ändern** («In § 46 Satz 2 wird der Verweis …»), stehen in `AENDERT`: Dort meint eine Fundstelle ohne Gesetz nicht das eigene.
- **Schriften mit eigenen Tücken:** Leerzeichen, die das Blatt als Zeichen 7 schreibt (Rheinland-Pfalz 2016), gesperrte Überschriften (den richtigen Abstand hat das Inhaltsverzeichnis), eine einzige Spalte in der Mitte der letzten Seite (Niedersachsen), Wörter, die eine Seite mitten in der Zeile trennt («Umf angs», Hessen 2012: Liste in `laender_he.py`), Tabellen ohne Linien (von Hand gesetzt: Fahrgassen, Toiletten).
- **Eine Anweisung ganz oder gar nicht:** «Der bisherige Abs. 4 wird Abs. 6 und nach dem Wort … eingefügt» sind zwei Schritte. Versteht das Programm nur einen davon, bleibt die Anweisung offen; steht am Ende eine Absatznummer zweimal da, auch. Ganze Abschnitte einfügen und aufheben kann es selbst.
- **Kette der Änderungen:** Jede Änderung nennt die vorige («zuletzt geändert durch …»). Fehlt ein Glied, fällt es daran auf. Das Merkblatt «Bauvorschriften» von Hessen nennt für jede Vorschrift die letzte Änderung.
- Was hinter dem letzten Paragrafen steht (Ort, Tag, Namen, der nächste Artikel), schneidet `ohne_unterschrift` ab; ein Test sucht danach.
- **Baden-Württemberg:** durchgesehen bis GBl. 2026 Nr. 127 vom 23.12.2026; Nr. 69 bis 72 und 100 bis 103 fehlen im Archiv des Landtags.
- Neue Änderungen bemerkt noch niemand von selbst; die tägliche Prüfung sieht nach.

## Ablage: Richtlinien, Muster, VOB, DSGVO

28 Regelwerke gibt es nur als PDF oder als Webseite ohne festen Aufbau. `scripts/vorschriften/aus_pdf.py <id> <pdf>` liest sie anhand von Schrift, Größe und Lage der Zeichen: Überschriften, Absätze, Aufzählungen, Tabellen mit verbundenen Zellen, Fußnoten, Formelzeichen; mit `--bilder <Ordner>` schneidet es die Zeichnungen aus. `--schau` zeigt den Aufbau, `--text` den Text zum Vergleich. `aus_eu.py` liest die DSGVO aus dem Amtsblatt der EU, `aus_synopse_be.py` die Bauordnung für Berlin.

- Eine Datei hat die Form `{giltAb, stand, quelle, teile: [{schluessel, nr, titel, gliederung, inhalt}]}`, mit denselben Knoten wie die Gesetze. Eine Nummer mit Punkt («5.2.1») ist die Nummer einer Richtlinie und steht ohne Klammern; eine eigene Zeichnung ist `['b', Name, Titel, Legende]`.
- Wird ein Text besser gelesen, bekommt sein Eintrag in `DOKUMENTE` eine höhere `lesung`. Dann ersetzt der nächste Lauf nur ihn, ohne eine neue Fassung daraus zu machen.
- In `quellen.mjs` ist jede eine Zeile `ablage(…)`, die der Bauministerkonferenz `arge(…)`. Der Lauf der Nacht holt die Datei aus dem Repo (`main`), sobald der letzte Abgleich 6,5 Tage her ist.
- **Neue Ausgabe:** `wache` ist ein Stück Text, das auf der amtlichen Seite steht, solange die Ausgabe dieselbe ist. Fehlt es, steht `neue_ausgabe: …` in `fehler`, und die Seite sagt es über dem Text. `seite` nennt die Seite, wenn der Link für die Leute woanders hinführt (Hessen und Berlin: nachgesehen wird bei Ministerium und Senatsverwaltung, der Link geht zum Landesportal). VOB und DSGVO haben keine solche Seite.
- Eine neue Ausgabe kommt so ins Office: PDF laden, `aus_pdf.py`, Datei ansehen, `giltAb` und `stand` in der Datei, `wache` in `quellen.mjs`, `node --test tests/office-vorschriften-richtlinien.test.mjs`.

Was eine Richtlinie gilt, sagt `rolle` in `vorschriften-laender.js`: In Bayern nennt `BAYTB` Nummer und Anlage, im übrigen führt `TB` zur Liste der Technischen Baubestimmungen des Landes (Übersicht des DIBt, Stand 15.01.2026). `MUSTER` sagt, welches Muster welchem Gesetz des Landes entspricht. Die Suche nimmt ein Muster nur, wenn man es nennt oder dem Land ein eigener Text fehlt (`musterFuer`).

## Das Haus lesen

`supabase/functions/_office/haus-lesen.mjs` macht aus den Unterlagen eines Projekts Angaben, mit denen gerechnet werden kann. Gerechnet und eingeordnet wird danach ohne KI.

1. **Stellen** (`stellen`): Pläne, Nachweise und Baubeschreibungen nach ihrem Namen und nach Wörtern des Baurechts, höchstens vier Seiten je Datei; vom selben Plan nur der jüngste Stand (`nurJuengste`); Achsen, Maßketten, gezählte Stufen und das wiederholte Schriftfeld fallen weg (`planText`, `ohneSchriftfeld`). In Flächenlisten stehen Namen und Zahlen als Text weit auseinander: Welche Zahl die Summe ist, rechnet `mitSummen` nach und schreibt es daneben. Aus dem Projektwissen die besten Absätze aller Seiten (`auszuege`), dazu Entscheidungen, Angaben und Maße der Machbarkeit. Nie dabei: Ordner und Dateien, die jemand privat nennt, Honorar, Rechnungen, Kostenvergleiche.
2. **Aufruf** (`haus-modell.mjs`): ein Aufruf mit festem Schema: Häuser mit Nutzungen und Maßen, Ort, Phase und was die Unterlagen zum Baurecht festhalten. Dazu die größten Räume (`raeume`), aus denen man wählt, wenn die Seite nach einem fragt; Büros, Küchen und Technik stehen nicht zur Wahl, wenn es um einen Raum für Veranstaltungen geht. Fehlt die Fläche aller Einheiten, zählt `ausRaeumen` in `vorschriften-pruefen.js` die Räume über der Erde zusammen: Über 400 m² ist das eine Untergrenze (`mindestens`), mit der gerechnet wird. Eine Untergrenze entscheidet nur, wenn sie über einer Schwelle liegt; darunter bleibt die Frage offen. Was aus den Stellen eindeutig folgt (eine Villa mit einer Küche hat eine Wohnung), darf das Modell schließen und nennt im Hinweis, woraus. Etwa 15 000 Token hinein, 3 000 heraus.
3. **Prüfung** (`pruefe`): Ein Zitat muss wörtlich in seiner Stelle stehen, eine Zahl im Zitat; eine Rechnung («617,30 − 613,80 = 3,50») wird nachgerechnet, und ihre Zahlen müssen dastehen. Was das nicht besteht, fällt weg, ebenso ein Zitat mit einem Geldbetrag. Ein Mindestwert (`m`, etwa aus Nettoflächen) zählt nur, wenn schon er über der Grenze von 400 m² liegt; sonst steht er auf der Seite («mindestens 3»), gerechnet wird damit nicht (`nur` in `vomProjekt`).
4. **Ablage**: `office_projekt_angaben`, Schlüssel `haus_gelesen` (`haeuser[{name, kurz, massnahme, werte, belege, namen}]`, `projekt`, `ort`, `phase`, `stellen`, `spur`, `am`). `belege.<feld>` nennt Stelle `s`, Zitat `z`, Rechnung `r` und, wenn jemand nachsehen sollte, einen Hinweis `h` («Das Gelände ist nicht beschriftet»). Was jemand einträgt, steht getrennt unter `haus`, bei mehreren Häusern je Haus unter `haus.je`.

**Zusammen** kommt beides in `vomProjekt` (`vorschriften-pruefen.js`), für die Seite wie für die Assistenten (`lageVon`, `inKuerze`): Eingetragenes, dann Gelesenes, ohne Plan mit Höhen die Machbarkeit, zuletzt die anderen Angaben. Jedes Feld behält seine Herkunft (`herkunft`).

**Wann gelesen wird:** `spur` ist ein Abdruck aller Stellen; vom Projektwissen zählen nur die Zahlen, weil das Office die Seiten jede Nacht neu schreibt. Beim Öffnen des Reiters fragt die Seite `office-baurecht-ai` (Sitzung der Person, RLS); ist der Abdruck derselbe, antwortet sie ohne KI. Alle zehn Minuten sieht `office-projekt-check` nach (`hausNachlesen`): höchstens ein Projekt je Lauf, nach drei Minuten ohne neue Datei; was scheitert, kommt nach 55 Minuten wieder, höchstens dreimal. Wer am Lesen etwas verbessert, erhöht `VERSION` in `haus-lesen.mjs`: Dann liest das Office jedes Haus einmal neu. Der Verbrauch steht unter «Baurecht».

## Teile

- `vorschriften.html`, `vorschriften.js`, `vorschriften.css`: die Seite. Liest `office_vorschriften` und `office_vorschrift_teile` selbst, schreibt nichts; Land und Gebäudeklasse, die jemand hier wählt, merkt sich nur das Gerät.
- `vorschriften-themen.js`: 69 Themen mit rund 680 Sätzen. Jeder Satz hat eine Fundstelle und mindestens einen Anker, eine Stelle, die im geltenden Wortlaut stehen muss. Dazu `WECHSEL`: was beschlossen ist und wann es gilt.
- `vorschriften-werte.js`: die Zahlen der Bauordnungen und Sonderbauverordnungen von acht Ländern, eine Zeile je Sache, eine Zelle je Land (`[Fundstelle, Satz, Zahlen, Anker …]`, mit `@Tag` und `~Tag` wie bei den Sätzen). Grundlage für «Länder → Zahlen» und für das Prüfen.
- `vorschriften-pruefen.js`: rechnen am Haus ohne DOM und Netz: `pruefen` (was aus den Angaben folgt), `messen` (einzelne Maße), `fristen` (ab einem Tag; Monate nach § 188 BGB, Wochenende und Feiertag nach § 193 BGB), `vergleich` (Länder), `saetze` (die Zahlen eines Landes als Sätze zu einem Thema), `ausStudie` (Maße aus der Machbarkeit), `ausWorten` (Maße aus einem Satz, von links nach rechts gelesen: jede Zahl gehört zu dem Wort davor, sonst zu dem dahinter, jede Stelle zählt einmal, Kommas braucht es nicht; `werte`; `unklar` für das, was zwei Dinge heißen kann; `offen` für das, was dasteht und zu keiner Angabe gehört, auch jede übrige Zahl; `hinweise` ist beides; `rest` die Frage ohne die Maße; `allgemein`, wenn sie nach nichts Bestimmtem fragt), `meintHaus` («Was gilt für unser Haus?»), `eigeneThemen` (Hotel, Schule, Laden … haben ein eigenes Thema). Was fehlt, nimmt es nicht an: Dann ist das Ergebnis `offen` und nennt die Angabe. `versammlung` entscheidet, ob die Versammlungsstättenverordnung gilt (Zeilen `vstaettv`, `vszahl`, `vstragwerk`, `vsklasse`, `vsmuseum` in `vorschriften-werte.js`): Bayern bemisst die Besucher nach der Fläche (`fest`), die anderen Länder lassen gelten, was in den Bauvorlagen steht. Ein Land ohne Wortlaut der Verordnung bekommt keine Zeile. `scripts/vorschriften/auszug.mjs` holt den Wortlaut für die Prüfläufe aus der Ablage; nach einer neuen Zeile einmal laufen lassen.
- `vorschriften-haus.js`: die Ansichten «Prüfen» (das Formular) und «Zahlen» und der Block «An diesem Haus» über einem Thema. Ohne Projekt merkt sich das Gerät die Angaben. Nach einer Eingabe bleiben die Felder dieselben Elemente (`abgleich`), sonst verlöre die Tabulatortaste ihren Platz.
- `vorschriften-projekt.js` (seit 26.12.2026): was der Reiter «Baurecht» in einem Projekt zeigt: Haus, Ergebnis, Fragen, Angaben mit Herkunft, was das Projekt selbst festhält. `vorschriften-haus.js` gibt ihm Stand und Werkzeuge; `?pruefen=1` in einem Projekt führt hierher, mit Maßen (`?pruefen=hoehe:…`) oder `neu` bleibt es das Formular zum Durchspielen. Eine Änderung steht zuerst auf der Seite, dann in der Datenbank; vorher liest die Seite die Zeile noch einmal, damit nichts von anderen verloren geht (`schreibe`).
- Im Projekt: Reiter `baurecht` in Work (`app/work.js`, immer da) lädt `vorschriften.html?projekt=…&pruefen=1`; im Reiter gibt es keine Projektwahl. `nimmProjekt` liest die Angaben (`ort`, `haus`, `haus_gelesen`, `aufgabe`, `baurecht`, `phase`), die Machbarkeit und die Terminpläne (die Phase ist die des zuletzt geänderten, ein Entwurf zählt nicht; sonst die gelesene). Das Land steht fest, wenn es jemand eingetragen hat, sonst aus der Postleitzahl (`landAus` in `vorschriften-laender.js`: Bereiche, in denen alle Orte im selben Land liegen, aus zwei unabhängigen Verzeichnissen), sonst aus der Lesung oder der Machbarkeit. Steht es nirgends, fragt die Seite; sie nimmt keines an. `PHASEN` in `vorschriften-themen.js`: die Themen je Phase, aus den Karten (`karten-zuordnung.js`, Feld `v`); wer dort ein Thema ändert, trägt es nach, `tests/office-vorschriften-projekt.test.mjs` hält beides gleich. Das Panorama zeigt das Haus mit `hausText` (`projektangaben-kern.js`).
- `vorschriften-verweis.js`: Fundstellen in Texten erkennen («§§ 19, 20 BauNVO», «Art. 6 Abs. 5a BayBO») und in fertigem HTML zu Links machen (`verlinke`), auch mit dem Gesetz vorn und in Reihen («BayBO Art. 62a, 62b», «HOAI Anlage 10 LPH 3 a) und b); Anlage 14 LPH 3 c)»). `ausAdresse` macht aus einer Adresse von gesetze-im-internet.de oder gesetze-bayern.de dieselbe Stelle. Im Wortlaut führt ein Gesetz auch zu seinen eigenen Anlagen (`ANLAGEN`: wie viele es gibt). Kennt nur die 128 Gesetze und Regelwerke der Liste; was in Links, Knöpfen und Code steht, bleibt. «LBO» heißt ohne Land Baden-Württemberg. Innerhalb einer Richtlinie gilt «Abschnitt 4.1» ihr selbst, «Anlage A 4.2/1» den BayTB. `finde` führt von einer Nummer ohne eigenen Abschnitt zu dem, in dem sie steht.
- `vorschriften-kern.js`: rechnen ohne DOM und Netz: Anker prüfen, Themen und Paragrafen finden, Ausschnitt, Vergleich zweier Fassungen, `aenderungen` (was sich für ein Land um einen Tag herum ändert). `themen` ordnet eine Frage Themen zu: Füllwörter zählen nicht, und nach dem besten Thema kommt für jedes übrige Wort das Thema, das so heißt («Treppenraum ohne Aufzug»). Fragt jemand, was sich ändert, erkennt es `wandel`; die Antwort kommt dann aus `wasSichAendert`, mit altem und neuem Satz, auf der Seite wie beim Assistenten und im Connector.
- `vorschriften-laender.js`: welches Gesetz in welchem der sechzehn Länder welche Sache regelt (`LAENDER`, zwölf Sachen in `ARTEN`): die `id`, wo der Wortlaut da ist (`'nw-sbauvo#Teil 5'` nur dieser Teil), sonst Kürzel, Name und amtliche Seite. Dazu `PAARE`, die Paragrafen der Bauordnungen zur selben Sache, deren Überschriften sich nicht gleichen.
- Zwei Länder nebeneinander: `gegenstueck` findet den Paragrafen des anderen Landes, zuerst über `PAARE`, sonst über dieselbe Überschrift (`verwandt`); `gegenueber` vergleicht Wort für Wort. Abkürzungen («Abs.» und «Absatz») und Nummern von Paragrafen zählen nicht als Unterschied, Maße schon.
- Ein Land ohne eigene Sätze (`ohneSaetze`): Ein Thema zeigt die Zahlen des Landes (`saetze`) und die Paragrafen, auf denen die bayerischen Sätze beruhen, im Recht dieses Landes (`paragrafenZu`, auf der Seite wie in `_office/vorschriften-lesen.mjs`).
- Leistungsphasen: Die Leistungsbilder der HOAI stehen in Tabellen ihrer Anlagen. `phaseVon`, `phasen`, `absatz` und `gemeint` in `vorschriften-kern.js` machen jede Phase zu einem Ziel: `bund-hoai:anlage-10:lph3.ab` ist die LPH 3 mit den Grundleistungen a und b, `bund-hoai:anlage-1:1.2.2lph3` die der Bauphysik. `direkt` versteht «LPH 5 Tragwerksplanung».
- `vorschriften-blatt.js`: das Blatt über einer Seite. Ein Klick auf `a[data-vorschrift]` öffnet es; Kern, Themen und Stil lädt es erst dann (`SKRIPTE`, `STIL`: Fassungen wie in `vorschriften.html`). Eingebunden in `machbarkeit.html` und `app/index.html`; Links setzen `machbarkeit.js` (`mitWortlaut`), `app/app.js` (`formatMessageText`), `app/office-wissen.js` und `app/karten-platz.js` («Grundlage» in der Karte). Eine Seite mit fertigem Text schreibt `data-verlinke="main"` an das Skript (die großen Anleitungen), eine, die laufend zeichnet, `data-verlinke-immer="…"` mit der Auswahl ihrer Stücke (Antworten der Assistenten in Terminplan, Kosten und Listen). Hat die Seite keine Verbindung zum Office, lädt das Blatt sie mit dem ersten Klick; ohne Anmeldung zeigt es den Weg ins Office und zur amtlichen Seite.
- `vorschriften-blatt.js`, `amHaus(masse)`: dasselbe Prüfen für Seiten, die die Maße kennen; lädt die beiden Dateien und die Paragrafen erst dann (`ZAHLEN`, Fassungen wie in `vorschriften.html`).
- `supabase/functions/_office/vorschriften-lesen.mjs`: dieselben geprüften Sätze für den Assistenten (`read_vorschriften`, über `office-werkzeug-lesen` mit `werkzeug: 'vorschriften'`) und den Connector (`search_vorschriften`, `read_vorschrift` in `office-mcp`). Themen, Verweis, Länder, Kern, Werte und Prüfen liegen dort als gleiche Kopien. Kennt das Office das Haus, steht unter `am_haus`, was zum gefragten Thema folgt, auf «Haus prüfen» oder eine allgemeine Frage («Was gilt für …?») alles, bei einer besonderen Nutzung mit deren Thema; ein Tag in der Frage gibt `termine`; `vergleich` nennt dazu `zahlen_der_laender`. Andere Maße kommen mit `haus`, als Liste oder als Satz, oder in der Frage selbst (`ausWorten`); kennt das Office das Haus des Projekts, zählen die Worte der Frage nur, wenn sie die Höhe nennen. Was nicht eindeutig ist, steht unter `nicht_eindeutig`.
- `supabase/functions/_office/recht-nachschlagen.mjs`: dasselbe für die Assistenten einzelner Werkzeuge (`office-terminplan-ai`, `office-kosten-ai`, `office-dokumente-ai`). Das Modell bekommt ein Werkzeug `vorschriften` und die Regel, nichts aus dem Gedächtnis zu sagen; `mitRecht` führt die Runden (höchstens drei Nachfragen, dann muss es antworten). In den Listen gilt es für Gespräch, Frage und Textabschnitt, nicht beim Auslesen und Kürzen. `office-machbarkeit-ai` liest nur Bebauungspläne aus und braucht es nicht.
- `karten-zuordnung.js` (`v`, `VORSCHRIFTEN`) und `app/karten-platz.js`: die Zeile in der Karte.

- `supabase/functions/office-vorschriften/quellen.mjs`: die Liste. Ein neues Gesetz ist eine Zeile.
- `supabase/functions/office-vorschriften/lesen.mjs`: liest XML, Markdown, Zip und die Ablage und macht daraus eine Form (Knoten für Absätze, Aufzählungen, Tabellen; ⟨2⟩ ist die amtliche Nummer eines Satzes). Ohne Netz und Datenbank, deshalb im Test prüfbar.
- `supabase/functions/office-vorschriften/index.ts`: der Lauf der Nacht. `pg_cron` ruft zwischen 3 und 6 Uhr UTC alle fünf Minuten (`office_vorschriften_nacht_v1`), jeder Aufruf nimmt die vier Vorschriften, deren Abgleich am längsten her ist. Die 36 Aufrufe reichen für 144 in einer Nacht; Texte der Ablage kommen nur einmal in der Woche dran, das genügt für alle 159. Scheitert eine Quelle, steht der Grund bei der Vorschrift (`fehler`), der bisherige Text bleibt.
- `supabase/functions/office-vorschriften/gesetzblatt.mjs`: das Bundesgesetzblatt mitlesen (unten). Ohne Netz, deshalb im Test prüfbar.
- Datenbank: `office_vorschriften` (Kopf, Stand, Fassungen, was angekündigt ist, Sätze ohne Halt), `office_vorschrift_teile` (Paragrafen; `gilt_bis` leer ist die geltende Fassung), `office_gesetzblatt` (gelesene Nummern). Ablegen kann nur der Dienst über `office_vorschrift_speichern`, suchen jedes Mitglied über `office_vorschriften_suchen`.

**Ausliefern:** Wer Themen, Verweis, Länder, Kern, Werte oder Prüfen ändert, kopiert sie nach `supabase/functions/_office/` und liefert alle aus, die sie laden: `office-vorschriften office-mcp office-werkzeug-lesen office-projekt-check office-rechtsprechung office-terminplan-ai office-kosten-ai office-dokumente-ai office-baurecht-ai`. Wer `haus-lesen.mjs` oder `haus-modell.mjs` ändert: `office-baurecht-ai office-projekt-check`.

## Urteile

`supabase/functions/office-rechtsprechung` sucht für angemeldete Mitglieder in zwei Datenbanken, die ihre Nutzung durch Programme erlauben; gelesen und geordnet wird in `supabase/functions/_office/urteile.mjs` (ohne Netz, deshalb im Test prüfbar).

| Quelle | Weg | Was das Office zeigt |
| --- | --- | --- |
| BAYERN.RECHT | die Suche der Seite, Feld «Norm» («BayBO Art. 6»), dann die Filter bis zum Verwaltungsgerichtshof; die Sitzung hängt an einem Cookie | Gericht, Art, Tag, Aktenzeichen, Überschrift, Link. Die Nutzungsbedingungen erlauben die Weiterverwendung; Leitsätze der Redaktion bleiben auf der Seite |
| Rechtsinformationen des Bundes | `testphase.rechtsinformationen.bund.de/v1/rechtsprechung`, ohne Schlüssel, höchstens 600 Anfragen je Minute | dazu der amtliche Leitsatz mit Randnummer |

- Gesucht wird mit «§ 34» und «BauGB» getrennt, damit auch «§ 34 Abs. 1 Satz 1 BauGB» dabei ist. Was die Norm in Überschrift oder Leitsatz nennt, geht vor (`kern`), ebenso, was die Sache des Artikels im Titel nennt (`sache`, aus seiner Überschrift: Abstandsfläche, Stellplatz); danach das Neueste, beim Bundesverwaltungsgericht zuerst der 4. Senat. In Bayern liest die Funktion dafür bis zu drei Seiten der Liste, zuerst der letzten drei Jahre, bei weniger als acht Treffern seit 2008.
- `ZIVIL`: zu BGB, HOAI, WEG und Vergabe spricht der Bundesgerichtshof, sonst das Bundesverwaltungsgericht. Zu Worten beide.
- Eine Antwort bleibt in `office_rechtsprechung` liegen, drei Tage, zu Worten einen. Ohne Person und Projekt; nach neunzig Tagen räumt die Funktion sie weg. Lesen kann die Tabelle nur der Dienst.
- Die Schnittstelle des Bundes ist ein Probebetrieb und wechselt gerade von englischen zu deutschen Feldnamen; gelesen werden beide.
- Fragt jemand den Assistenten nach Urteilen (`K.urteilsfrage`), antwortet `office-werkzeug-lesen` mit derselben Funktion, der Connector über `search_rechtsprechung`.

## Sätze und Anker

Eine Zeile in `vorschriften-themen.js` ist `[Fundstelle, Satz, Anker …]`. Die Seite zeigt den Satz nur, wenn alle Anker im geltenden Absatz stehen (`pruefe`):

| Ergebnis | Bedeutung | Anzeige |
| --- | --- | --- |
| `gilt` | alle Anker stehen da | der Satz |
| `weg` | der Absatz lautet jetzt anders | «Art. 34 Abs. 2 BayBO hat sich geändert. Bitte dort nachlesen.» |
| `ab` | verkündet, gilt erst ab dem Tag hinter `@` | der Satz mit «ab 01.01.2027» |
| `neu` | gilt seit dem Tag hinter `@`, die Quelle zeigt aber noch den alten Text | der Satz mit «seit …» |
| `vorbei` | galt nur bis zum Tag hinter `~` | nichts |

Steht der Tag noch nicht fest, weil ein Gesetz beschlossen, aber nicht verkündet ist, heißt er `?` (`@?`, `~?`). Dann geht es in drei Schritten, ohne dass jemand etwas einträgt:

1. **Beschlossen:** Der alte Satz trägt «gilt noch», der neue «beschlossen».
2. **Verkündet:** Der Lauf der Nacht findet das Gesetz im Bundesgesetzblatt, an seinem Titel. Es gilt `nach` Tage später (`abWann`); beide Sätze tragen den Tag, und der alte endet mit ihm, auch wenn die amtliche Seite noch den alten Wortlaut zeigt.
3. **Angekommen:** Eine Fassung nach dem Beschluss ändert wenigstens fünf der Paragrafen (`ankunft`); ein einzelner kommt von einem anderen Gesetz. Von da an entscheidet wieder der Text.

Für die **Zahlen** in `vorschriften-werte.js` gilt dasselbe. Steht ein Anker nicht mehr da, fehlt nicht nur der Satz: Mit der Zahl wird nicht mehr gerechnet, und «Prüfen» nennt oben, welche sich geändert hat. Wer eine Zahl ändert oder ergänzt:

1. Fundstelle mit Absatz lesen, Satz und Zahlen eintragen, dazu einen Anker, der die Zahl selbst enthält.
2. Gilt sie erst ab einem Tag, die alte Zelle mit `~Tag` beenden und die neue mit `@Tag` daneben stellen.
3. Den Absatz in den Auszug der Tests aufnehmen (`tests/browser/fixtures/vorschriften-zahlen.json`: nur die Absätze, auf denen eine Zahl ruht).
4. `node --test tests/office-vorschriften-pruefen.test.mjs`; er hält auch Machbarkeit und Prüfen gleich.

Ob die neue Fassung schon da ist, sagt `seit`: in Bayern der Tag, den die Quelle nennt, beim Bund der, an dem das Office die Änderung gelesen hat.

Ändert sich ein Gesetz:

1. Im Gesetzblatt nachlesen, was sich ändert. Das Portal zeigt beim Bund nur den heutigen Text, keine künftigen Fassungen.
2. `WECHSEL` in `vorschriften-themen.js` ergänzen: Tag, Titel, Fundstelle mit Link, betroffene Themen und Artikel, `worum` in einem Satz, `tag`, wonach sich richtet, welche Fassung gilt, `antrag`, wenn das der Tag des Bauantrags ist. Ohne Tag (`?`) dazu `beschlossen`, `nach` (Tage nach der Verkündung), `anlass`, der amtliche Titel und eine `id`, die alle Gesetze derselben Änderung zusammenhält. Sie ist auch der Schlüssel in «Braucht Sie» und bleibt, wenn der Tag bekannt wird.
3. Alte Sätze mit `~Tag` beenden, neue mit `@Tag` dazu. Jeder steht für sich: In der Liste der Änderungen fehlt der Satz davor (Test). Der Anker eines neuen Satzes darf nur im neuen Text stehen, sonst gilt er als schon in Kraft.
4. `node scripts/vorschriften/anker.mjs` vergleicht jeden Satz mit den amtlichen Quellen.

Meldet die Seite `weg`, fehlt genau das. Welche Sätze und Zahlen es sind, hält der Lauf der Nacht je Gesetz fest: `office_vorschriften.ohne_halt`, leer ist gut (`thema` beginnt bei Zahlen mit `zahl:`).

## Bundesgesetzblatt

Ein Bundesgesetz kündigt seine Änderung nur dort an. `gesetzblatt.mjs` liest deshalb Teil I mit, Nummer für Nummer, von der letzten bekannten an (`office_gesetzblatt`):

- Jede Nummer nennt die Gesetze, die sie ändert, mit ihrer Nummer im Fundstellennachweis (FNA). In `quellen.mjs` steht sie bei jedem Bundesgesetz (`fna`); ohne sie zählt der Name im Titel.
- Was verkündet ist, steht im Kopf der Vorschrift (`angekuendigt`, beim Bund mit `am`, `fundstelle`, `url`). Ob der Wortlaut es schon enthält (`da`), sagt sein Änderungsvermerk: «… I Nr. 226».
- `www.recht.bund.de` gibt `/bgbl/` für Maschinen frei und bittet um 30 Sekunden zwischen zwei Seiten. Der Lauf hält sie ein: höchstens drei Seiten je Aufruf, nach den Gesetzen; kommt nichts mehr, ruht er bis zur nächsten Nacht.
- Eine ausgelassene Nummer überspringt er, nach dem Jahreswechsel beginnt er bei Nr. 1.
- Vom BGB steht nur ein Teil im Office. Dort sagt eine Nummer nichts Brauchbares; sie wird festgehalten, aber nicht gezeigt.

Probe ohne Schreiben: `{secret, probe: true, blatt: [2026, 426]}`.

## Fassungen

- Gleicher Text bleibt, wie er ist. Geänderter bekommt eine neue Zeile, die alte endet am Tag davor.
- Bayern nennt meist den Tag, ab dem eine Fassung gilt; fehlt er, nennt `fassung` die letzte Änderung aus dem Vollzitat. Der Bund nennt ihn nie: Dort zählt der Tag, an dem das Office den neuen Text gelesen hat (`genau: false`).
- Was beschlossen ist und noch nicht gilt, steht unter `angekuendigt` (Bayern, aus dem Änderungsverlauf; Brandenburg, aus dem Hinweis über dem Gesetz, mit Tag `ab` und Paragrafen `was`). Eine Fassung mit Beginn in der Zukunft wird nicht abgelegt.
- Fehlt auf einmal mehr als ein Fünftel eines Gesetzes, ist meist die Quelle gestört: Es wird nichts geschrieben.
- Von einem Gesetz lässt sich ein Teil nehmen (`teil: '42a'`, `'631-650v'`).
- Wer `lesen.mjs` verbessert, hebt `LESUNG`. Dann ersetzt der nächste Lauf die Texte, ohne eine neue Fassung daraus zu machen; für einen Text der Ablage genügt seine eigene `lesung`.

## Wie geprüft wurde

- Sätze: jeder Anker gegen den Wortlaut vom 25.12.2026 und gegen BayBO, GModG und GEIG, wie sie ab 01.01.2027 lauten (von Hand übertragen aus GVBl. 2026 S. 745 und BGBl. 2026 I Nr. 226). Ebenso die zehn Paragrafen von BauGB und BauNVO, auf denen Sätze beruhen, nach BR-Drs. 737/26: vorher und nachher trägt jeder Satz.
- Bayern: zwanzig Gesetze und Verordnungen, jedes Wort des XML gegen die gelesene Form. Es fehlen nur Unterschriften am Schluss.
- Bund: dreizehn Gesetze gegen das amtliche XML vom 13.12.2026, die sechs dazugekommenen gegen den Abzug, jedes Wort. Unterschiede nur in Fundstellen der Anlagen und in Tabellen (Aufzählungen in einer Zelle).
- Nordrhein-Westfalen (11), Brandenburg (13) und Sachsen (10): jedes Wort der Quelle gegen die gelesene Form. Es fehlen nur Unterschriften, Hinweise auf EU-Richtlinien und Links auf PDF-Anlagen.
- Die Tabelle der Paare: alle 328 Paragrafen gibt es im geltenden Text.
- Baden-Württemberg: 175.764 Zeichen, gleich mit dem Text des PDF; 97 Paragrafen und zwei Anhänge, Absätze und Aufzählungen ohne Lücke.
- Hessen und Berlin: 173.378 und 177.586 Zeichen, keines fehlt gegenüber dem PDF; Satznummern lückenlos bis auf zwei Stellen, die schon in der Quelle fehlen. Abstandsflächen, Dächer und Vollgeschosse stimmen mit den Regeln überein, mit denen die Machbarkeit seit 22.12.2026 rechnet (Test). Was Berlin erst ab 20.01.2027 anders regelt (Windenergie, § 1 und § 66), steht als Fußnote.
- Richtlinien, Muster, BayTB, MVV TB, VOB: die Zeichen jeder Seite des PDF gegen die gelesene Form; was fehlt, sind Kopf- und Fußzeilen, Seitenzahlen und Inhaltsverzeichnisse. Druckfehler der Quelle bleiben stehen. Von rund 3.250 Verweisen darin führt nur eine Handvoll ins Leere, weil die Quelle einen aufgehobenen Paragrafen nennt.
- Zahlen: 513 Zellen in 75 Zeilen, jede gegen den Wortlaut gelesen und mit Anker belegt, dazu zwölf feste Stellen (VwGO, BauGB, Feuerwehrflächen, die Frist der Stellungnahmen).
- Die zweite Lesung fand, was ein Anker allein nicht zeigt: Ausnahmen im Satz daneben. In Nordrhein-Westfalen sind auch kleinere Anlagen besonderer Nutzung Sonderbauten und nie freigestellt, eine Einheit zählt je Geschoss, Garagen über 1 000 m² sind große Sonderbauten; in Baden-Württemberg gibt es für Gaststätten kein Kenntnisgabeverfahren; in Mecklenburg-Vorpommern bleibt mit einer Mittelgarage nur das volle Verfahren; ein Raum für mehr als 100 Personen genügt für einen Sonderbau; vor dem Giebel zählt das Dach nach eigener Regel. Jeder Fall steht in `tests/office-vorschriften-pruefen.test.mjs`.
- Hessen und Berlin brachten eigene Fälle: Hessen misst bis zum Rohfußboden, rundet die Abstandsfläche auf 0,10 m ab, zählt bei Gaststätten die Fläche der Gasträume (`gastraum`), bei Büros und Kindertagesstätten nur, was außerhalb des Erdgeschosses liegt, lässt Nachweise durch Nachweisberechtigte erstellen und stellt Wohngebäude bis Ende 2030 auch im Innenbereich frei (Zeile `innen`). Berlin verlangt den Aufzug ab dem fünften Geschoss und mit ihm die Hälfte der Wohnungen barrierefrei, keine Stellplätze für Wohnungen, 4 m² Spielfläche je Wohnung, die Genehmigung hat zwei Fristen (Beginn und Fertigstellung), und ohne Bebauungsplan führt ein planungsrechtlicher Bescheid in die Freistellung (`bescheid`).
- «Soll» im Gesetz heißt im Satz «soll», «in der Regel» oder «als Richtwert», nie eine glatte Zahl: Rauchabschnitte im Flur (nur Hessen schreibt «dürfen»), Spielfläche in Berlin, Pausenhof, Hauptgänge im Industriebau, Sicherheiten nach VOB/A. «Ab» heißt mindestens, «über» heißt mehr als. Ein Test hält beides für jede Zelle gegen das Gesetz (`tests/office-vorschriften-pruefen.test.mjs`, «Grenzen und Soll»).
- Zum 01.01.2027 wechseln neun Zeilen: in Bayern der Brandschutznachweis (Mittelgaragen) und das große Geschoss (erdgeschossige Läden), in Brandenburg das ganze Verfahren (Genehmigungsfreistellung statt Bauanzeige, §§ 62 bis 64, 69 und 72 BbgBO; GVBl. I Nr. 20 vom 29.06.2026, Artikel 1). Beide Fassungen stehen als «bis» und «ab» in derselben Zelle; `tests/browser/fixtures/vorschriften-januar.json` hält den künftigen Wortlaut für den Test. `bald()` vergleicht ein Haus heute und am nächsten Tag, an dem eine Zahl wechselt.
- Ein Anker allein reicht für einen Wechsel nicht: Der Satz «alles Übrige: Das Amt prüft auch die Bauordnung» hätte in Brandenburg auch nach dem 1. Januar noch Halt gefunden, obwohl § 64 dann nur für Sonderbauten gilt. Kündigt eine amtliche Seite eine Änderung an, wird das Gesetzblatt gelesen, bevor der Tag kommt.
- Laufend: `tests/office-vorschriften-themen.test.mjs` (Sätze, Suche, Änderungen), `tests/office-vorschriften-pruefen.test.mjs` (Zahlen, Prüfen, Fristen, Assistenten), `tests/office-vorschriften-gesetzblatt.test.mjs` (Bundesgesetzblatt), `tests/office-vorschriften-antwort.test.mjs` (was Assistent und Connector bekommen), `tests/office-vorschriften-lesen.test.mjs` (erfundene Gesetze, Liste, LBO), `tests/office-vorschriften-laender.test.mjs` (Nordrhein-Westfalen, Brandenburg, Sachsen, Länderliste, Vergleich), `tests/office-vorschriften-richtlinien.test.mjs` (die Ablage: Texte, Bilder, Verweise, was sie wo gilt), `tests/office-vorschriften-zitate.test.mjs` (Fundstellen mit dem Gesetz vorn, Anlagen, Leistungsphasen), `tests/office-recht-nachschlagen.test.mjs` (die Assistenten der Werkzeuge schlagen nach), `tests/office-urteile.test.mjs` (Urteile, mit erfundenen Antworten beider Quellen) und `tests/sql/office-vorschriften-acceptance.sql` (Fassungen, Suche, Rechte).

## Grenzen

- Maßgeblich ist die amtliche Veröffentlichung; jeder Paragraf verlinkt sie.
- Tabellen der Anlagen zum Bundesrecht können in der Umwandlung Zeichen verlieren (Formeln, Fußnoten in Zellen).
- Abbildungen in Gesetzen (Planzeichen) stehen nur als Hinweis da, mit dem Link zum Original; die Zeichnungen der Richtlinien sind da.
- Bremen, Saarland, Sachsen-Anhalt und Schleswig-Holstein: kein eigener Wortlaut, nur Name und Link, dazu die Richtlinien und Muster. In den anderen Ländern fehlen einzelne Gesetze; `vorschriften-laender.js` nennt sie.
- Eine Richtlinie steht in der jüngsten Ausgabe da. Hat ein Land eine ältere eingeführt, sagt es der Satz darüber; für Bayern ist jede Abweichung einzeln genannt (`BAYTB`).
- Geprüfte Sätze gibt es für Bund, Bayern und Baden-Württemberg; Nordrhein-Westfalen, Hessen, Berlin, Brandenburg, Sachsen und Mecklenburg-Vorpommern haben die Zahlen und den Wortlaut, Hamburg, Niedersachsen, Rheinland-Pfalz und Thüringen nur den Wortlaut.
- «Prüfen» kennt die Bauordnung und die Garagenverordnung, nicht die übrigen Sonderbauverordnungen, keine Satzungen und keine Abweichungen. Einen Brandschutznachweis kennt Baden-Württemberg nicht; den Standsicherheitsnachweis prüft dort bei Wohngebäuden bis Klasse 3 niemand, außer das Haus steht auf einer Garage mit mehr als 200 m² (§ 18 LBOVVO). Größe, Rampe und Stellplätze von Garagen fehlen in Mecklenburg-Vorpommern, weil die Verordnung nicht im Wortlaut da ist, und in Berlin steht dazu nichts in der Bauordnung. Feiertage, die nur in einem Teil eines Landes gelten (Mariä Himmelfahrt in Bayern, Fronleichnam in Sachsen), zählen nicht.
- Dass ein Bundesgesetz geändert wird, merkt das Office selbst; welche Sätze sich dadurch ändern, trägt jemand in `WECHSEL` und die Themen ein. Bis dahin steht nur das Gesetz auf der Seite, und ein Satz ohne Halt verschwindet.
- Eine Änderung der LBO von Baden-Württemberg kündigt keine Quelle an; Text und Sätze kommen von Hand. Für die Bauordnungen von Hessen, Berlin und Mecklenburg-Vorpommern, die Richtlinien und die BayTB meldet `wache` die neue Ausgabe; der Text kommt auch dort von Hand. Die LBauO M-V hat ab 14.01.2027 eine neue Fassung; sie ändert nur § 1.
