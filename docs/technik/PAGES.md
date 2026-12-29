# Pages: Technik

Für die, die das Office bauen. Die Anleitung für das Team ist `docs/PAGES.md`.

Seite `pages/`, Zugang von außen `supabase/functions/pages-tuer/`, Konten `hub/supabase/functions/hub-office/`, Tabellen `office_pages_*`; Tests `tests/office-pages.test.mjs`, `tests/browser/office-pages.chromium.mjs`.

## Seit 17.12.2026: Pages im Office («eine Tür»)

Gari, 17.12.2026: «hazlo como tú propones» zum Konzept «eine Tür» (Konzept im Projekt Window, `claude/tba-office-pages-konzept.md`). Umfang zunächst LPH 2 bis 5.

- **Daten nur einmal, im Office.** Seite, Planstände, Pläne mit ihren Fassungen, Bilder, Filme, Dokumente, Verlauf und freigegebene Kostenstände stehen in Tabellen des Office (`office_pages_*`). Die Dateien liegen im Desktop des Projekts (Ordner «Pages»). Nach Pages wird nichts kopiert.
- **Das Büro** meldet sich auf `/pages/` mit dem Konto des Office an; die Seite erkennt es an der Adresse des Büros. Es bearbeitet direkt auf der Seite:
  - «Bearbeiten» zeigt die Schalter (veröffentlicht, Bauherrschaft, Fachplanung) und die Knöpfe zum Hochladen;
  - ändern darf die Projektleitung (oder Admin), das Team liest;
  - Das Auge («Ansehen als»: Büro, Bauherrschaft, Fachplanung) zeigt die Seite so, wie die anderen sie sehen.
- **Bauherrschaft und Fachplanung** behalten ihre Konten im Projekt von Pages; dort stehen nur noch Anmeldung und Zugänge. Sie lesen ausschließlich über die Funktion `pages-tuer` des Office:
  - sie prüft die Anmeldung und liest den Zugang in Pages (`project_members` → `projects.office_project_id`);
  - sie gibt nur Veröffentlichtes für die jeweilige Gruppe in den eingeschalteten Bereichen aus;
  - Dateien kommen als signierter Link, zehn Minuten gültig.
- **Nachweis:** wann Konten von Pages Pläne und Unterlagen öffnen oder laden, steht in `office_pages_zugriffe` (lesen darf die Projektleitung). Konten des Office werden nicht protokolliert.
- **Planstände:** Art Präsentation, Vorabzug (Index VA01, VA02 …) oder Freigabe (Index a, b, c …).
- **Pläne hochladen** (seit 22.12.2026): je PDF ein Plan, benannt wie im Plankopf («2701-2-GR-EG-01_VA01.pdf», auch «GR_EG_001-…»; `plan-dateiname.js`). Vor dem Hochladen zeigt eine Tabelle je Datei Nummer, Titel und Index und ob daraus eine neue Fassung oder ein neuer Plan wird; Titel und Index lassen sich dort ändern. Der Titel kommt zuerst aus der Planliste des Office. Ein fehlender Index bleibt leer, Pages schlägt keinen vor.
  - Die Liste zeigt je Plan die neueste Fassung bis zum gewählten Stand («unverändert seit …»).
  - «Mit früherer Fassung vergleichen» legt zwei Fassungen übereinander.
  - Vorabzüge sieht die Bauherrschaft nur, wenn das Büro sie freigibt; die Fachplanung ab LPH 3 (Schalter je Stand).
- **Kosten** (Gari, 17.12.2026: «sí ponemos los costos … solo hasta que se apruebe»):
  - nur freigegebene Stände (Summen nach Kostengruppen und PDF);
  - der Bereich «Kosten» erscheint nur, wenn er eingeschaltet ist; für die Fachplanung ist er aus;
  - was in der Kostenberechnung des Office in Arbeit ist, erscheint erst nach der Freigabe;
  - seit 21.12.2026 «Aus der Kostenberechnung» (im Bearbeiten unter «Kosten»): eine Kostenberechnung des Projekts und ein Stand wählen, oder «Jetzt festhalten» (legt dort zuerst die Fassung «Freigabe für Pages · …» an). Der Eintrag trägt die Fassung (`kosten_version_id`) und die Summen je Kostengruppe der 1. Ebene, netto und brutto mit der Umsatzsteuer der Kostenberechnung; offene Positionen zählen nicht mit und stehen im Dialog (und als Vorschlag in der Notiz). Ein PDF ist dann nicht nötig. Seit 23.12.2026 kommt die Stufe aus der Kostenermittlung selbst (eine Kostenfortschreibung steht unter Kostenberechnung und heißt im Titel so), und ein Stand, den die Bauherrschaft sieht, gilt in der Kostenberechnung als abgegeben «Bauherrschaft, über Pages» (Trigger `office_pages_kosten_abgegeben`).
- **Entscheidungen** (seit 21.12.2026): eigener Abschnitt unten, «Entscheidungen für die Bauherrschaft».
- **Fragen** (seit 23.12.2026): eigener Abschnitt unten, «Fragen zwischen Bauherrschaft und Büro».
- **Planlauf** (seit 23.12.2026): eigener Abschnitt unten, «Planlauf der Fachplanung».
- **Kopfleiste:** reicht der Platz nicht, fallen zuerst Ort und Phase neben dem Projekt weg (`.leiste.kurz`, seit 23.12.2026; die Bauherrschaft behält die Wörter bis rund 1020 px). Reicht das nicht (das Büro hat mehr Bereiche), zeigt sie nur die Symbole mit dem Namen als Titel. Neben «Entscheidungen» und «Fragen» steht, wie viele auf die Person warten. Reichen auch die Symbole nicht (Büro bei rund 1000 px), wird das Projekt links schmaler (`.leiste.eng`); der Name des Projekts bleibt immer ganz, Ort und Phase werden gekürzt.
- **Modell** (seit 29.12.2026): eigener Abschnitt unten, «Das Haus im Browser». Bilder aus D5 stehen unter Bilder.
- **Einspielen durch Claude:** die Funktion `pages-import` arbeitet mit einem einmaligen Schlüssel. In `office_pages_import_schluessel` steht nur sein Hash mit Ablauf, Besitzer und Projekten. Sie gibt nur Adressen zum Hochladen in den Desktop dieser Projekte aus.
  - Präsentationen und Studien als PDF (seit 21.12.2026, Gari: «¿Le has bajado la calidad al documento de pdf …?»): die Bilder in ihrer eigenen Auflösung (höchstens 3600 px, JPEG 88; vorher 2000 px, JPEG 80, auf A3 sichtbar weich), linearisiert, damit die erste Seite früh kommt; so bleiben sie unter rund 50 MB (Grenze beim Hochladen). Eine Datei im Desktop ändert ihren Speicherort nie (`office_desktop_file_guard`): die bessere Fassung kommt als neue Datei, `office_pages_medien.datei_id` zeigt auf sie, die vorige bleibt im Ordner «Pages» als «… (komprimiert).pdf» (für das Wissen des Projekts schon gelesen).
- **Die bisherige Seite** (`pages/alt.html`, Daten im Projekt von Pages) bleibt erreichbar. Der Inhalt von Bernried ist seit 17.12.2026 im Office (Vorabzug 01 mit 9 Plänen, Dokumente, Visualisierungen, Verlauf, Rundgang). Wer auf `/pages/` nur Projekte ohne Seite im Office hat, kommt nach der Anmeldung gleich dorthin.
- **Zugänge** für Bauherrschaft und Fachplanung legt das Büro auf der Seite unter «Zugänge» an (Konten im Projekt von Pages, über `hub-office`); die Tür findet das Projekt im Office über `projects.office_project_id`.

Aufbau der Seite (Gari, 17.12.2026, 14:59: «El Menú de Office es mucho mejor … se supone que es un mismo sistema»):
- Menü oben wie eine Website (Gari, 18.12.2026: «se me hace más como website cuando está arriba … en el lado izquierdo como en Office se me hace más como ambiente de trabajo»): eine schmale Kopfleiste mit Büro, Projekt (bei mehreren Projekten mit Wahl, Ort und Phase) und Bereichen, rechts Abmelden; für das Büro dazu Ansicht und Bearbeiten, ohne den eigenen Namen. Am Telefon eine Zeile oben, der Rest unter «⋯»; auf dem Start am Telefon unter dem Menü die weiteren Projekte (nur für Zugänge von Pages; das Büro wechselt oben oder im Office).
- Home-Bildschirm des iPhone: Safari → Teilen → «Zum Home-Bildschirm»; Pages öffnet dann wie eine App («TBA Pages», `pages/manifest.webmanifest`). Dort meldet man sich einmal an. Symbol seit 21.12.2026 das des Büros, gleich im Office (Gari: «pon este ícono como el oficial del Office y Pages de TBA … solo el círculo naranja con las letras de TBA … sin todo el background blanco»): der orange Kreis mit «TBA», im Browser und für Android ohne Grund; auf dem iPhone muss das Symbol deckend sein (iOS füllt Durchsichtiges schwarz), dort füllt der Kreis das Feld und die Ecken sind weiß wie die Buchstaben. Ein schon angelegtes Symbol auf dem Home-Bildschirm bleibt das alte, bis man es neu hinzufügt.
- Gestaltung «E» (Gari, 21.12.2026: «toma la dirección E, como el de la oficina, pero solo en diseño», «hazlo todo más minimalista», «la tipografía sí oriéntate en la página oficial de la oficina»): wie bernhardarchitekten.com, Barlow in 400 und 700 (liegt in `pages/fonts/`, SIL OFL 1.1, keine Schrift von Google), Text 16 px, Titel 20,8 px in Versalien. Kopfleiste «Titus Bernhard **Architekten**», das Projekt grau daneben, die Bereiche als Textlinks, der aktive fein unterstrichen. Kein zweiter Titel unter dem Menü («con el título de arriba basta»): ein Bereich beginnt mit einer Zeile für Hinweis, Filter und Werkzeuge. Funktion und Verbindung zum Office bleiben, wie sie waren.
- Start als Galerie nach der Vorlage «Vernissage» (Framer; Gari, 21.12.2026: «puede ser hasta un Landingpage muy cool mezclando imágenes y planos e inclusive video»; «solo las imágenes en limpio»): eine Wand, seitwärts mit Mausrad, Ziehen oder Pfeiltasten; jedes Stück in seinem Format, ohne Verzerrung, nummeriert [01], [02] …; ein Klick öffnet es groß, Filme im Film (ab der Stelle, an der er gerade lief). Bauherrschaft und Fachplanung sehen nur, was für sie veröffentlicht ist.
  - Seit dem 21.12.2026, 15:21 nur Film und Visualisierungen (Gari: «En el Landing solo quiero Visualisierungen (y el vídeo) pero no quiero Grundrisse ni planos de ningún tipo»): zuerst der Film, dann die Startbilder (im Bearbeiten «Startbilder wählen», Spalte `startbilder`). Ohne Startbilder und ohne Film steht das Titelbild da. Pläne nur noch unter «Pläne».
  - Läuft von selbst (Gari: «que cada cierta cantidad de segundos se vayan cambiando … para que uno lo pueda dejar corriendo»; «que esté corriendo por default el film»): der Film läuft stumm im Rahmen bis zum Ende (Browser spielen von selbst nur stumm ab), dann alle 6 Sekunden das nächste Bild, am Ende wieder von vorn. Wer scrollt, zieht oder eine Taste drückt, hält den Lauf an; nach 12 Sekunden Ruhe geht er weiter. «Pause»/«Abspielen» unten rechts. Kein Lauf, wenn das System «Bewegung reduzieren» oder «Datensparen» meldet, im Bearbeiten und solange ein Vollbild offen oder die Seite verdeckt ist. Spielt der Browser den Film nicht von selbst ab (Safari «Nie automatisch abspielen», iPad im Stromsparmodus) oder lädt er nicht, steht er wie ein Bild 6 Sekunden da (vorher bis zur Länge des Films und einer Minute). Am Telefon läuft die Bildstrecke genauso (seit 21.12.2026, abends; vorher Stücke untereinander mit dem Film in Schleife); scrollt man zum Menü, ruht der Lauf, bis die Strecke wieder zu sehen ist. Ein Tippen zeigt den Film groß mit Ton.
- Pläne in drei Darstellungen (Gari, 21.12.2026), gemerkt je Browser, über die ganze Breite des Fensters (Gari: «no sé si estamos desperdiciando mucho espacio a los lados»; seitdem ohne Höchstbreite, der Rand wie in der Kopfleiste; mehr Breite bekommt die Vorschau, die Tabelle bleibt höchstens 1100 px breit): «Übersicht» (alle Pläne des Stands je Gruppe, wie früher in Bernried), «Liste» wie Planfred (Nummer, Plan, Maßstab, Index, Stand, Datum, Fassungen, PDF; rechts die Vorschau mit der Indexfolge; ein Klick wählt, ein Doppelklick öffnet) und «Einzeln» wie die Mustermappe (schmale Liste, der Plan groß, ‹ › und Pfeiltasten, Fassungen, «Vergleichen», Vollbild mit Zoom und Verschieben). Gruppen als Filter in derselben Zeile, auch in «Einzeln» (Gari, 21.12.2026: «en la opción de Einzeln, no puedo filtrar por Grundrisse, Schnitte, etc?»; vorher dort bewusst ausgeblendet, weil die schmale Liste schon nach Gruppen geordnet ist). Bilder öffnen im selben Vollbild. Liste und Einzeln ordnen die Pläne nach Gruppen wie die Übersicht (vorher stand eine Gruppe zweimal, wenn die Sortierung sie trennte); Spalten ohne Inhalt (Nummer, Index) fallen in der Liste weg.
- Bilder als «Galerie» (dieselbe Wand wie der Start) oder «Übersicht» (Raster je Album; bis 21.12.2026 «Index», Gari: «index me suena a los planos»; «Alle» ist schon der erste Filter der Alben); Alben als Filter. Die Galerie füllt die Höhe des Fensters wie bei «Vernissage» (Gari, 21.12.2026: «no crees que en la sección de Bilder desperdiciamos mucho espacio?»).
- Termine wie im Office (Gari, 21.12.2026: «es más difícil hacer que aparezca algo diferente a reproducir el mismo que ya tenemos en Office»): Pages zeigt `terminplan.html?pages=1` selbst in einem Rahmen, nur lesen (Lesemodus, Zoom, Heute, Suche, Verbindungen, Legende; ohne Anlegen, Export, Druck, Farben, Assistent, Netzplan-Hinweise und die Leisten von Bauzeiten- und Vergabeterminplan). Den Stand schickt Pages per `postMessage` nur an diesen Rahmen (gleicher Ursprung); der Rahmen lädt nichts aus der Datenbank und speichert nichts, auch nicht die Ansicht des Office. Die Tür liefert ihn als `terminplan` im Format des Office (`terminplanAus` in `logik.mjs`): Vorgänge wie bisher je Sicht (Meilensteine immer), Abhängigkeiten nur zwischen sichtbaren Vorgängen, nur Kopfdaten des Projekts; nie Verantwortliche, Notizen, Fortschritt, Fristen, Soll-Termine (Basisplan) oder Verweise auf andere Pläne und die Kostenberechnung. Gruppen mit ihrer Art, damit die Sammelbalken die Farbe wie im Office haben. Den kritischen Weg rechnet die Tür auf dem ganzen Plan (`netzKritisch`, derselbe Netzplan wie im Office, `_shared/terminplan-planning.js`); der Rahmen rechnet in Pages keinen eigenen Netzplan, denn auf dem Ausschnitt einer Sicht wäre der kritische Weg ein anderer (geprüft am 21.12.2026 mit einem echten Plan: 4 von 5 kritischen Vorgängen der Bauherrschaft fehlten, die Puffer wichen ab). Puffer zeigt Pages nicht.
- Die Inhalte nutzen die ganze Breite; Tabellen und Texte bleiben lesbar begrenzt.
- PDFs öffnen in der Seite (Gari, 21.12.2026: «cuando le doy click a Öffnen no quiero que se abra en una nueva pestaña, sino en la misma página donde estoy»): ein Betrachter über der Seite mit PDF.js (dieselbe Bibliothek wie beim Hochladen), Seiten untereinander, gezeichnet nur nahe am Bildschirm; Querformat (Präsentation, Studie) zuerst als ganze Seite, Hochformat lesbar breit; «−», «Einpassen», «+» und die Tasten + − 0; «Laden» lädt die Datei herunter, Esc oder × schließt. Gilt für Dokumente, Pläne und Kosten; andere Dateien (Excel, Word) lädt «Öffnen» herunter. Jedes Öffnen geht wie bisher über die Tür (`datei`, Zweck `oeffnen`) und steht im Nachweis der Zugriffe.
- Verlauf: bei einem Planstand neben «Zum Planstand →» die Präsentation oder Studie desselben Stands («Präsentation ansehen →», Dokumente als PDF mit derselben `stand_id`); sie öffnet im Betrachter. «Zum Planstand →» wählt den Stand ausdrücklich, setzt Plan, Gruppe und Vergleich zurück und zeigt die Pläne auch, wenn «Pläne» schon offen war.
- Im Office: der Reiter Work → Pages zeigt die Seite selbst (`pages/?projekt=…&im=office`, Gari 17.12.2026: «sin salir de office»), mit den Bereichen als Reiterzeile; dort auch «Zugänge» (über `hub-office`) und «Seite anlegen» für Projekte ohne Seite. Das Büro nimmt den Client des Office (`shared/supabase-client.js`): im Browser dieselbe Sitzung, in der iPhone-App die Sitzung der App über ihre Brücke (keine zweite Anmeldung; Pages meldet die App nie ab, ohne «Abmelden» und «Eigenes Fenster»).
- Am Telefon zeigt der Start oben eine Bildstrecke mit allen Stücken (Gari, 21.12.2026: «solo aparece una imagen arriba y después la lista del menú y abajo de esa lista las demás imágenes, no está tan chic así»): je eines über die ganze Breite in einem Rahmen 3:2 (Querformate füllen ihn und sind am Rand knapp beschnitten, Hochformate stehen eingepasst), mit dem Finger zu wischen, darunter Nummer, Fortschritt und «Pause»; sie läuft von selbst wie am großen Bildschirm. Darunter der Name des Projekts und das Menü als Liste; keine Bilder mehr unter dem Menü.
- Kontakt: das Büro, die Geschäftsführung (`kontakt.buero.leitung`, Gari 17.12.2026; kommt mit «Seite anlegen» auf jede neue Seite) und die Personen des Projekts, je mit E-Mail und Telefon zum Antippen (Gari, 21.12.2026: «agrega mi número de teléfono y el de Titus, no solo los emails»; eingetragen in `office_pages_seiten.kontakt` der drei Seiten). Beim Büro seit 21.12.2026 auch die allgemeine E-Mail (`kontakt.buero.mail`, «agrega también el email de la oficina el de info@»).

Technik:
- Migrationen `supabase/migrations/20261217131500_office_pages_im_office.sql`, `20261217141500_office_pages_kosten.sql`, `20261217150000_office_pages_startbilder.sql` und `20261221080000_office_pages_wahlen.sql` und `20261221100000_office_pages_wahlen_fassung.sql` (jede Tabelle mit RLS über `private.office_*`).
- Funktionen `supabase/functions/pages-tuer/` (Regeln in `logik.mjs`) und `supabase/functions/pages-import/` (Regeln in `core.mjs`); beide mit `verify_jwt = false`, weil sie selbst prüfen.
- Seite: `pages/index.html`, `pages/pages.js`, `pages/pages.css`.
- Tests: `tests/office-pages.test.mjs`, `tests/browser/office-pages.chromium.mjs`, `tests/sql/office-pages-wahlen-acceptance.sql`; im Office `tests/browser/office-projektdokumente.chromium.mjs` (Wahl in der Entscheidungsliste) und `tests/browser/office-listen-pages.chromium.mjs` (Terminplan und Fragen in den Listen).

## Das Haus im Browser (seit 29.12.2026)

- **Datei:** `modell-ansicht.js` packt aus den Körpern eines abgelegten Stands eine GLB-Datei (glTF 2.0, `KHR_mesh_quantization`): je Kostengruppe, Bauteiltyp und Art ein Netz mit seinen Kanten, Punkte als ganze Zahlen mit einem gemeinsamen Schritt (größte Ausdehnung durch 65 000, bei 60 m also ein Millimeter). Rund 15 Byte je Dreieck, 2 bis 5 MB für ein großes Haus. Über 450 000 Dreiecken fallen Möbel, Technik und Kleinteile weg (`ENTBEHRLICH`), über dem Doppelten bricht sie ab. Geprüft mit dem Validator von Khronos: keine Fehler.
- **Was darin steht:** Netze mit einer Nummer und ihrer Art («Wand»), Räume mit Name und Fläche, Geschosse mit Höhen. Was die Nummern bedeuten (Kostengruppe, Bauteiltyp, Raumkategorie, Kennung des Raums), steht in `minds_work_files.metadata.ansicht` und verlässt das Office nicht.
- **Ablegen:** `modell-pages.js` im Reiter «Modell» unter «Stände», für Projektleitung und Admins (RLS von `office_pages_medien`). Je Projekt eine Zeile mit `art = 'modell'`; ein neuer Stand bekommt eine neue Datei, die Zeile zeigt danach auf sie, Schalter und Kennung bleiben. Die alte Datei geht, wenn sie derselben Person gehört.
- **Tür:** Die Datei kommt über `datei` (Adresse für zehn Minuten, im Zugangsnachweis). `haus` sagt, wo die vorgelegten Entscheidungen stecken (`haus.mjs`): je Entscheidung die Nummern der Netze (`teile`, `innen`, wenn alle im Haus liegen) oder der Räume je Strategie (`belag`). Gerechnet wird mit `modell-verbund.js` und `modell-belaege.js`, mit der neuesten Kostenberechnung und der ganzen Liste, damit ein Belag nur die Räume bekommt, die kein genaueres Muster nennt. Ohne den Bereich «Entscheidungen» ist die Antwort leer. Die Seite fragt danach erst nach dem Laden.
- **Fotos:** Eine Variante mit `produkt_id` bekommt in `seite` das erste Bild des Produkts (Adresse für eine Stunde) und seine Farbe, nie das Produkt. Ohne Farbe rechnet der Browser die mittlere des Fotos (`shared/bildfarbe.js`).
- **Seite:** `pages/haus.js` zeichnet mit `modell-3d.js`. Es bleibt stehen, solange Projekt und Stand gleich sind (`hausSchluessel`). Was außen sitzt, zeigt das ganze Haus; was innen liegt, macht den Rest durchsichtig; Beläge öffnen das Geschoss mit der größten Fläche.
- **Tests:** `tests/office-pages-haus.test.mjs`, `tests/browser/office-pages-haus.chromium.mjs`, das Haus dazu in `tests/fixtures/pages-haus.mjs`.

## Entscheidungen für die Bauherrschaft (seit 21.12.2026)

Edgar Martínez, 21.12.2026: so wie vorgeschlagen. Die Bauherrschaft sieht die Entscheidungen, die das Büro ihr vorlegt, und meldet ihre Wahl; entschieden wird im Office.

- der Bereich «Entscheidungen» ist aus, bis die Projektleitung ihn unter «Seite bearbeiten» einschaltet; die Fachplanung sieht ihn nie;
- die Bauherrschaft sieht nur Entscheidungen der Entscheidungsliste mit Status «vorgelegt»: Thema, Frage, Varianten (Beschreibung, Produkt, Kennwert × Menge oder Betrag, netto und brutto mit 19 %, Mehr- oder Minderkosten gegenüber der Empfehlung, Folgen, Beleg), Empfehlung mit Begründung, «Was danach festliegt» und «Entscheidung bis»;
- nie Fundstellen (sie nennen andere Projekte und Zeilen), Verweise auf Kostenberechnung oder Produkte, Herkunft, Anlass, Annahmen oder die Entscheidung selbst;
- sie meldet ihre Wahl mit einer Rückfrage («Variante B wählen?»); die Tür (`waehlen`) prüft Konto, Schalter, Status, Variante und Fassung und schreibt in `office_pages_wahlen` (Variante, ihr Text, Fassung, ihre Angaben, Name aus dem Zugang, Zeit). Dieselbe Variante in derselben Fassung noch einmal ist keine neue Wahl; eine andere ersetzt sie;
- die Wahl gilt der Fassung, die vorgelegt war, nicht nur dem Buchstaben (Befund von Dot, 21.12.2026). Die Fassung ist ein Fingerabdruck aus Beschreibung, Produkt, Kennwert, Menge, Betrag und Folgen der Variante (`_office/entscheidung-fassung.mjs`, gleich in `projektdokumente-kern.js`; Belege zählen nicht). Ändert das Büro danach Produkt oder Preis, zeigt Pages «Ihre frühere Wahl …», die Variante ist wieder wählbar, und im Office steht «Frühere Wahl: B am …» statt «Bauherr wählt»; «Entscheidung eintragen» schlägt sie dann nicht vor. Die Seite schickt die Fassung mit, die sie zeigt: war sie vor der Änderung geöffnet, speichert die Tür nichts (`fassung_geaendert`), die Seite lädt neu. Ohne Änderung bleibt die Wahl erhalten;
- die Entscheidungsliste ändert sich dadurch nicht. Im Office steht in der Zeile «Bauherr wählt B am …», im Detail mit Text und Namen; «Entscheidung eintragen» schlägt die Wahl vor, gespeichert und «entschieden» wird nur von Hand. Jede Wahl ist ein Ereignis des Projekts (Bereich Listen), Agnes liest sie unter Pages;
- das Büro sieht dieselben Karten (auch bei ausgeschaltetem Bereich), wählt aber nicht in Pages.

### Wie lange eine Entscheidung warten kann (seit 23.12.2026)

Edgar Martínez, 21.12.2026 und 23.12.2026: so wie vorgeschlagen. Der Puffer bleibt im Büro; das ist die eine Ausnahme, in Worten und mit eigenem Schalter.

- Hängt die Entscheidung an einem Vorgang des Terminplans (`docs/LISTEN-PROJEKTSTART.md`), kommt ihr Tag von dort. Ist «Entscheidungen: wie lange sie warten können» eingeschaltet, steht darunter ein Satz: «Entscheiden Sie bis 15.01.2027, bleibt alles wie geplant. Kommt Ihre Entscheidung später, rücken die nächsten Schritte nach; nach dem 20.01.2027 verschiebt sich auch «Bezug» (geplant am 12.02.2027).»
- Gerechnet wird mit dem Netzplan des Terminplans, für diese Entscheidung allein (`entscheidung-termin-kern.js`). Nie eine Zahl von Arbeitstagen, nie aus einem Entwurf. Hängt im Terminplan nichts an ihr oder ist er in sich nicht stimmig, steht nichts da. Das Büro sieht den Satz immer, auch solange er ausgeschaltet ist.

## Fragen zwischen Bauherrschaft und Büro (seit 23.12.2026)

Edgar Martínez, 23.12.2026: so wie vorgeschlagen. Der Bereich «Fragen» ist aus, bis die Projektleitung ihn unter «Seite bearbeiten» einschaltet; die Fachplanung sieht ihn nie, sie hat ihre Fragenliste.

- **Ihre Frage an uns:** Die Bauherrschaft schreibt eine kurze Frage. Sie wird eine offene Klärung der Klärungsliste, eine Karte in «Braucht Sie» mit Mitteilung an die Projektleitung und ein Punkt der Tagesordnung im nächsten Gespräch mit ihr. Die Antwort schreibt die Projektleitung in Pages; mit «Antwort zeigen» liest die Bauherrschaft sie, und auf Wunsch ist die Klärung damit gelöst. Steht in der Klärungsliste schon eine Lösung, ist sie als Antwort vorgeschlagen.
- **Das Büro fragt Sie:** Eine Klärung mit «verantwortlich: AG» sieht die Bauherrschaft erst, wenn jemand aus der Projektleitung sie stellt, einzeln oder alle auf einmal: Der Text in der Liste ist für das Büro geschrieben und lässt sich vorher ändern. Ihre Antwort steht danach bei der Klärung («Bauherrschaft hat geantwortet») und in «Braucht Sie»; «Übernehmen» macht sie zur Lösung.
- «Gelöst» setzt immer das Büro. Eine Frage lässt sich zurücknehmen, solange sie nicht beantwortet ist; eine Antwort des Büros lässt sich ändern, die der Bauherrschaft nicht.
- Höchstens zwanzig Fragen am Tag je Projekt. Eine Frage, die nach einem Abriss noch einmal ankommt, entsteht nicht doppelt.
- Alle mit einem Zugang der Bauherrschaft lesen dieselben Fragen und Antworten. Der Assistent liest sie im Office unter Pages, ohne Namen.
- Technik: Tabelle `office_pages_fragen` (Migration `20261223100000_office_pages_fragen.sql`; lesen Projektteam und Projektleitung, geschrieben nur über Funktionen: die der Bauherrschaft ruft allein `pages-tuer`, Aktionen `fragen` und `antworten`, die des Büros die Projektleitung). Prüfung `tests/sql/office-pages-fragen-acceptance.sql`.

## Planlauf der Fachplanung (seit 23.12.2026)

Edgar Martínez, 17.12.2026: «Planlauf … en Pages: sí, pero solo a partir de la LPH 3». Der Bereich ist aus, bis die Projektleitung ihn unter «Seite bearbeiten» einschaltet; die Bauherrschaft sieht ihn nie.

- **Das brauchen wir:** je Stand der vereinbarte Umfang und der Tag aus der Liste «Eingang»; steht dort ein Meilenstein, folgt er dem Terminplan. Jede Disziplin sieht nur ihre. Was das Büro sonst in die Liste schreibt, sieht sie nicht.
- **Bitte prüfen:** der neueste Vorabzug oder die neueste Freigabe, die für die Fachplanung veröffentlicht ist. «Stimmt überein» oder «Vorbehalt …» mit Text und Dateien, je Stand einmal.
- **Dateien schicken:** PDF, DWG, IFC und übliche Anhänge oder ein ZIP; je Datei höchstens 49 MB, zusammen 300 MB, vierzig Dateien. Reißt die Verbindung ab, bleiben Dateien und Text stehen, und «Senden» macht mit demselben Beitrag weiter.
- **Geschickt:** beim Büro, wird geprüft, eingetragen am …, und was laut Eingang noch fehlt.
- **Welche Disziplin** ein Zugang hat, sagt das Büro: was es von derselben Adresse zuletzt übernommen oder eingetragen hat (`disziplinAus`). Bis dahin wählt die Fachplanung sie selbst und sieht nur, was sie selbst geschickt hat.
- **Im Büro** wartet alles im Austausch und in «Braucht Sie» mit Mitteilung an die Projektleitung (`docs/AUSTAUSCH.md`). Bis jemand es übernimmt, liegen die Dateien nicht im Desktop, und keine KI liest sie.

Technik: Tabelle `office_pages_beitraege` (Migration `20261223130000_office_pages_planlauf.sql`). Lesen Projektteam und Projektleitung; für die Fachplanung schreibt allein `pages-tuer` (Aktionen `beitrag`, `beitrag_da`), übernehmen und verwerfen das Projektteam. Die Dateien liegen bis dahin unter `pages-eingang/<Projekt>/<Beitrag>/` im Eimer des Desktops, erreichbar nur über signierte Adressen der Tür (`beitrag_dateien`); danach räumt sie auf (`beitrag_weg`), Angefangenes nach einer Woche. Prüfung `tests/sql/office-pages-planlauf-acceptance.sql`.

## Bis 16.12.2026: Pages als eigenes Projekt (heute `pages/alt.html`)

**16.12.2026 (Gari: «quiero que hagamos como lo habíamos hecho en el proyecto de Bernried»):** die Seite `/pages/` war ab da die Seite von Bernried für alle Projekte (seit 17.12.2026 `pages/alt.html` mit `pages/portal.js`, `pages/portal.css`): Titelbild, Pläne mit Planständen, 3D Modell, Terminplan, Timeline, Dokumente, Images, Kontakt. Zugänge der Rolle «Büro» (`editor`, im Office anzulegen als «Büro (bearbeitet die Seite)») laden direkt auf der Seite hoch und bearbeiten. Anmeldung je Person; mehrere Projekte unten rechts wählbar, `?projekt=<Kurzname>` öffnet eines direkt. Die Vorschau des Office liegt in `pages/vorschau.html` (die frühere Seite). Die Regel «ein Konto je Gruppe» (`UNIQUE (project_id, audience)`) ist mit Garis OK entfernt (Migration `hub_zugaenge_je_person`): beliebig viele Zugänge je Rolle und Projekt.

Stand: 08.12.2026 (Phase 1). Auftrag: Gari, 07.12.2026: «Tienes mi OK hazlo como propones» zum Vorschlag, den «Bernried Project Hub» zum gemeinsamen Hub aller Projekte zu machen, mit Bernried als erstem Projekt. Name «Pages» und Adresse `/pages/`: Gari, 08.12.2026. Im Code heißen Funktion und Dateien weiter `hub` (`hub-office`, `projekt-hub.*`, `pages/hub.js`).

## Was es ist

Eine Seite für die Bauherrschaft je Projekt, unter einer Adresse für alle: **https://tbarchitekten.github.io/pages/**.
- Jede Person meldet sich mit ihrem eigenen Zugang an (E-Mail und Passwort).
- Beim ersten Anmelden legt sie ein eigenes Passwort fest.
- Danach sieht sie nur die Projekte, für die sie einen Zugang hat.

Gepflegt wird Pages aus dem Office: **Work → Pages** (Seite `projekt-hub.html`).

**Vorschau:** im Werkzeug «Vorschau». Sie zeigt die Seite so, wie die Bauherrschaft sie sieht, mit der eigenen Anmeldung im Office (gleicher Browser, `/pages/?vorschau=<Projekt>`). Ein eigener Zugang ist dafür nicht nötig. Die Daten kommen über die Funktion mit denselben Regeln wie in der Datenbank.

## Getrennt vom Office

Pages ist ein eigenes Supabase-Projekt («Bernried Project Hub», `mmrteayudgywutghpdev`, Frankfurt).
- Dort liegt nur, was die Bauherrschaft sehen soll. Die Datenbank des Office bleibt getrennt.
- Die Konten der Bauherrschaft sind Konten von Pages, keine Konten des Office. Mit der Anmeldung des Office kommt man nicht hinein (nur in die Vorschau).
- Kosten: die Rechenleistung des Projekts, etwa 10 $ im Monat (steht in Office → Mehr → Kosten).

## Wer was darf

- **Projektleitung des Projekts oder Admin des Office:** Seite anlegen, festlegen, was die Bauherrschaft sieht, Zugänge anlegen, ein neues Startpasswort setzen, Zugänge entfernen, Planstand und Termine veröffentlichen.
- **Team:** sieht im Werkzeug den Stand und die Vorschau, ändert nichts.
- **Bauherrschaft und Fachplanung:** lesen in Pages, was veröffentlicht ist.

### Was die Datenbank ausliefert (seit 08.12.2026, Garis OK)

Die Datenbank entscheidet, nicht die Seite (Migration `hub_sichtbarkeit`). Das Büro (Zugänge mit `role` editor) sieht alles. Alle anderen sehen nur Veröffentlichtes in den eingeschalteten Bereichen:

| Bereich | Was dazu gehört |
|---|---|
| Pläne | Dokumente der Kategorie `plaene`, Planstände |
| Dokumente | die übrigen Dokumente |
| Termine | Termine für den Bauherrn, das Terminplan-Dokument, der Terminplan des alten Hub |
| Projektverlauf | Einträge des Verlaufs mit ihren Dokumenten und Dateien |

- Bilder nur veröffentlicht.
- Eine Datei im Speicher nur, wenn ein sichtbarer Eintrag auf sie zeigt. Dateien ohne Eintrag (alte Fassungen) sieht nur das Büro.
- Ein entfernter Zugang sieht nichts mehr.

Die Funktion `hub-office` prüft jede Anfrage beim Office selbst:
- die Anmeldung im Office;
- ein aktives Mitglied;
- das Projekt ist für die Person lesbar;
- verwalten darf nur die Projektleitung oder ein Admin.

Erst danach schreibt sie mit der Service-Rolle des Hub. Es gibt kein geteiltes Geheimnis und keinen Schlüssel im Browser.

## Was das Werkzeug kann (Phase 1)

- **Seite anlegen:** Kurzname aus Nummer und Name, zum Beispiel `2401-bernried`. Der Kontakt des Büros wird wie im ersten Projekt übernommen.
- **Was die Bauherrschaft sieht:** Pläne, Dokumente, Termine, Projektverlauf; jeder Bereich ist ein Schalter.
- **Zugänge:**
  - Name, E-Mail und Rolle (Bauherrschaft oder Fachplanung).
  - Pages erzeugt ein Startpasswort, zwölf Zeichen ohne Verwechslungen.
  - Das Werkzeug zeigt es einmal, zusammen mit einem Text zum Weitergeben. Das Office verschickt keine E-Mail.
  - Hat die Person schon einen Zugang zu Pages (anderes Projekt), bleibt ihr Passwort.
  - «Neues Startpasswort» setzt ein neues Passwort.
  - «Entfernen» nimmt den Zugang zu diesem Projekt. Die Zeile bleibt als Nachweis. Ohne weiteren Zugang kann sich das Konto nicht mehr anmelden.
- **Planstand veröffentlichen:**
  - Üblich ist der **Austausch** («Neuen Stand ausgeben», `docs/AUSTAUSCH.md`); «Planstand ohne Ausgabe» für Präsentationen.
  - PDF aus dem Desktop des Projekts wählen; die Funktion liest sie mit der Anmeldung der Person aus dem Office, höchstens 60 MB je Datei.
  - Der neue Planstand ersetzt den bisherigen in Pages; der alte bleibt im Verlauf.
  - Danach steht die Ausgabe in der Liste «Ausgaben» des Projekts: Anlass «Pages: …», Empfänger Bauherrschaft. Die Planliste liest Datum und Anlass von dort; den Index je Plan trägt man in der Planliste ein.
  - Seit 21.12.2026 beim Planstand «In die Liste «Ausgaben»»: nennt die Pläne mit Index und für wen sie sichtbar sind; derselbe Planstand kommt nicht zweimal hinein.
- **Termine für den Bauherrn:**
  - Meilensteine aus den Terminplänen des Projekts anhaken und veröffentlichen.
  - Nach einer Änderung im Terminplan erneut veröffentlichen; das Datum kommt aus dem Terminplan.

## Die Seite (Pages)

- Anmeldung.
- Eigenes Passwort beim ersten Mal (mindestens zehn Zeichen).
- Wahl des Projekts, wenn es mehrere sind.
- Inhalt:
  - Titelbild und 3D-Ansicht, wenn vorhanden;
  - aktueller Planstand;
  - Termine, Kommendes zuerst, darunter der Terminplan;
  - Dokumente;
  - Projektverlauf;
  - Kontakt des Büros.
- Dateien öffnen über signierte Links, die fünf Minuten gelten.
- Nur Veröffentlichtes.

Passwort vergessen: die Projektleitung setzt im Werkzeug ein neues Startpasswort.

## Bernried

- Erstes Projekt in Pages, mit dem Projekt 2401 im Office verbunden.
- Inhalt bleibt, wie er ist: Dokumente, Bilder, Planstand und Verlauf.
- Die bisherige Seite `tbarchitekten.github.io/Bernried/` liegt in einem eigenen Repository und bleibt vorerst, wie sie ist.
- Ihre bisherigen Zugänge laufen weiter, bis Gari sie im Werkzeug entfernt.
- Die neue Seite zeigt denselben Inhalt den persönlichen Zugängen.

## Technik

- Pages, Datenbank: `hub/supabase/migrations/20261208060541_hub_gemeinsam.sql`.
  - Neu sind `office_project_id`, `bereiche` und `status` an `projects`.
  - Neu sind `email`, `name`, `angelegt_von` und `entfernt_am` an `project_members`.
  - Neu ist die Tabelle `hub_termine`; nur Mitglieder lesen sie, geschrieben wird nur über die Funktion.
  - Die Prüfungen der Mitgliedschaft lassen entfernte Zugänge nicht durch.
  - Nur ergänzt, nichts entfernt.
  - Angewendet über den Supabase-Connector auf das Projekt von Pages (nicht über die Migrationen des Office).
- Sichtbarkeit: `hub/supabase/migrations/20261208120144_hub_sichtbarkeit.sql` (ersetzt nur die Leseregeln; Abnahme `hub/supabase/tests/hub-sichtbarkeit-abnahme.sql`, zurückgerollt in Produktion geprüft).
- Pages, Funktion: `hub/supabase/functions/hub-office/` (`index.ts`, Regeln in `logik.mjs`, auch `sichtbareDokumente` für die Vorschau).
  - Bereitgestellt über den Supabase-Connector; `verify_jwt` ist aus, weil die Funktion die Anmeldung beim Office selbst prüft.
- Office: `projekt-hub.html`, `projekt-hub.js`, `projekt-hub-kern.js`, `projekt-hub.css`; in Work der Reiter «Pages» (`app/work.js`, `app/shell.js`).
- Seite: bis 16.12.2026 `pages/index.html` mit `pages/hub.js`, `pages/hub-kern.js`, `pages/hub.css`; danach `pages/portal.js` (heute `pages/alt.html`).
- Tests: `tests/office-projekt-hub.test.mjs` und `tests/browser/office-projekt-hub.chromium.mjs`.

## Phase 2 (noch nicht gebaut)

- **Entscheidungen:** gebaut am 21.12.2026 (oben). Offen: Fotos der Mustermappe zu den Varianten.
- **Fragen:** gebaut am 23.12.2026 (oben).
- **Bauablauf:** wartet, bis die Bauherren-Ansicht eines Bauzeitenplans angesehen ist.
- **Projektverlauf:** aus dem Office seit 21.12.2026 als Vorschläge im Bearbeiten («Vorschläge aus dem Office»: Entscheidungen der Entscheidungsliste und Planstände, die noch nicht im Verlauf stehen; nur Angehaktes, nicht veröffentlicht). Termine folgen.
- **Die alte Seite `/Bernried/`:** auf `/pages/` umleiten, sobald ihr Repository in der Sitzung ist; danach die Gruppenzugänge entfernen.
