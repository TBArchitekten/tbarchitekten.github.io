# Mein Notizbuch: Technik

Für die, die das Office bauen. Die Anleitung für das Team ist `docs/NOTIZBUCH.md`.

**Dateien**
- `notizbuch.html` mit `notizbuch.js` (die Seite: Reiter, Adressen, Gespräche, Text hinzufügen, Einfügen und Ablegen) und `notizbuch.css`.
- `notizbuch-dinge.js`: das Buch als Daten (Bilder hinaufladen, was die KI sah, Themen, ordnen lassen). `notizbuch-buch.js`: Tage, Themen, die Seite eines Dings.
- `notizbuch-kern.js`: rechnen ohne DOM (auch in Node und im Server; Abschrift `supabase/functions/_office/notizbuch-kern.js`, ein Test vergleicht beide): Text in Absätze, Stellen, Markierungen zeichnen, zusammenlegen und wiederfinden, was Sofia schreibt in HTML, PDF und Word in Lesetext.
- `notizbuch-speicher.js`: lesen und sichern. `notizbuch-lesen.js`: Liste und Leser. `notizbuch-sofia.js`: das Gespräch im gemeinsamen Fenster (`assistant-window.js`).
- `supabase/functions/office-notizbuch-ai/`: `index.ts` (Anmeldung, Rahmen), `gespraech.mjs` (der Weg einer Frage, läuft auch in Node), `core.mjs` (Auftrag an Sofia, Prüfung der Anfrage, was sie bekommt), `fassung.mjs` (übersetzen), `lektuere.mjs` (lesen und schreiben), `sehen.mjs` (ein Bild beschreiben), `ordnen.mjs` (Themen finden), `handgriffe.mjs` (was Sofia im Buch tun kann), `anfrage.mjs` (eine Anfrage mit fester Form, die Leitung zur Seite).

**Ein Text und seine Stellen**
- `office_notizbuch_texte.inhalt` ist einfacher Text mit `##`, `>`, `-`, `*kursiv*`, `**fett**`. `absaetze()` macht daraus nummerierte Absätze mit reinem Text und Spannen.
- Eine Stelle ist `{a: Absatz, v: von, b: bis}` im reinen Text des Absatzes; eine Markierung hat mehrere, wenn sie über Absätze geht. Was der Leser zeigt, hat Zeichen für Zeichen denselben Text, sonst säßen Stellen falsch.
- Ändert sich der Text, sucht `verankert()` die Stelle über ihr Zitat wieder. Findet sie nichts, bleibt die Markierung im Buch und fehlt nur im Text.
- Überlappt eine neue Markierung eigene, wird mit `verschmelze()` eine daraus; Kommentare gehen nicht verloren.

**Ein Text in mehreren Sprachen**
- `office_notizbuch_texte.sprache` ist die eigene Sprache des Textes; `office_notizbuch_fassungen` hält dieselben Absätze in anderen. Regel: gleich viele Absätze in gleicher Reihe. Daran hängen Markierungen, Verweise von Sofia und der Lesestand; die Seite und der Konnektor lehnen eine Fassung mit anderer Zahl ab.
- Eine Markierung merkt sich, in welcher Sprache sie gemacht ist (`sprache`, leer: die des Textes). In einer anderen Sprache zeigt der Leser nur ihren Absatz (`.nb-strich`), denn die Zeichen stehen dort woanders. Zusammengelegt wird nur innerhalb einer Sprache.
- Gewählt wird je Person in `office_einstellungen` (Schlüssel `notizbuch`, `{sprache}`). `V.kopf()` setzt Titel und Zeile in dieser Sprache ein, `V.inhalt(id, sprache)` holt den Wortlaut. Ohne Wahl gilt die Sprache des Geräts, wenn es sie hier gibt, sonst Deutsch.
- `zu` in einer Fassung ist der Stand des Textes, zu dem sie gehört (`inhalt_md5`). Ändert sich der Text, steht dabei, dass die Fassung älter ist.
- `ki`: von der KI geschrieben (Lektüre) oder übersetzt; die Seite sagt es dazu. `entsteht`: Die KI schreibt den Text noch.

**Auf jedem Gerät gleich**
- Die Datenbank ist der Stand, nicht der Browser. Geschrieben wird sofort (`upsert` mit Kennung vom Gerät); Realtime auf `office_notizbuch_marken` und `office_notizbuch_eintraege` bringt es auf die anderen Geräte. Nach einer Pause oder ohne Realtime holt die Seite neu.
- Was noch nicht angekommen ist, liegt in `localStorage` (`tba-notizbuch-offen:<Person>`) und über allem, was vom Server kommt. Lehnt die Datenbank etwas ab, fliegt es heraus, statt alles Weitere aufzuhalten.
- Wie weit jemand ist (`office_notizbuch_stand`), wird gesichert, wenn man anhält, und beim Weggehen. Ausgewertet wird es nicht.

**Wer was sieht**
- Texte: `eigen` leer heißt Büro. Vom eigenen zum Büro geht es, zurück nicht. Gelöscht wird nur ein eigener.
- Markierungen, Stand, Gedanken, Gespräche, Nachrichten: nur die Person, kein Admin, und auch der Dienst hat keine Rechte. Eine Markierung sehen andere nur mit `geteilt` und nur in einem Text des Büros. Neue Tabellen mit Persönlichem bekommen dieselbe Regel.
- `office-notizbuch-ai` liest und schreibt mit der Sitzung der Person. Der Dienst schreibt nur den Verbrauch (`office_ki_verbrauch`, Funktion `notizbuch`), ohne Person und Inhalt.

**Das Buch**
- Ein Ding ist eine Markierung, ein Eintrag (`office_notizbuch_eintraege`: `text`, `bild`, `link`) oder eine eigene Skizze (`office_skizzen.eigen`). Markierungen und Skizzen werden nicht kopiert: `D.liste()` legt die drei Quellen nebeneinander, auf dem Server macht es `buchLaden()` (`_office/notizbuch-buch.mjs`).
- Bilder: im Browser auf 2.000 und 640 Punkte verkleinert, als JPEG nach `minds-work/<Person>/personal/notizbuch/<Eintrag>.jpg` und `-klein.jpg`; `daten` hält Ort, Maße und mittlere Farbe. Erst die Dateien, dann die Zeile. Adressen gelten eine Stunde und werden für alle sichtbaren auf einmal geholt.
- Vom iPhone: Das Teilen-Blatt der App (`OfficeShared/OfficeShare.swift` bei Window) legt dieselben beiden Dateien und dieselbe Zeile an, mit der Sitzung der Person. Die Kennung gehört zum Ding, nicht zum Versuch: Ein zweiter Anlauf legt nichts doppelt an. Ist die Sitzung abgelaufen, wartet es auf dem Telefon, bis die App aufgeht.
- Was ohne diese Seite ins Buch kam, sieht sich die KI an, sobald das Notizbuch offen ist: beim Öffnen (`holeNach()`, zwölf auf einmal, bis alle dran waren) oder eine Minute, nachdem es dazukam. So lange ist das Gerät dran, von dem es kam: Sonst fragten zwei offene Geräte für dasselbe Bild. Für das Ordnen ist ein Bild noch einmal neu, sobald es angesehen ist (`gesehen_am`).
- Auf dem Gerät bleiben ein angefangener Satz (`tba-notizbuch-entwurf:<Person>`) und der zuletzt gewählte Reiter (`tba-notizbuch-reiter`); eine Adresse mit Angaben geht vor.
- Entfernen wartet acht Sekunden (`versteckt`), weil Beschreibung und Themen an der Zeile hängen und mit ihr gingen. Danach gehen Zeile und Dateien; was an Dateien noch aussteht, merkt sich `localStorage` (`tba-notizbuch-weg:<Person>`).
- `office_notizbuch_gesehen`: was die KI auf einem Bild sah und las, mit Suchwörtern in drei Sprachen (`action: "bild"`, gpt-6.1-terra). Gefragt wird einmal je Bild; eine Skizze noch einmal, wenn danach weitergezeichnet wurde.
- `office_notizbuch_themen` und `office_notizbuch_zuordnung`: `von` sagt, ob Person oder KI; `fest`: Name und Satz gehören der Person; `raus`: herausgenommen, bleibt draußen; `aufgeloest`: ein Thema der KI, das die Person nicht will. Diese drei Merkmale sind der Grund, warum Zeilen stehen bleiben, statt gelöscht zu werden.
- Ordnen (`action: "ordnen"`): Die Seite bittet darum, zwanzig Sekunden nachdem zuletzt etwas dazukam, oder gleich, wenn jemand «Themen» öffnet. Zur KI gehen die vorhandenen Themen mit Beispielen und nur, was neu ist oder kein Thema hat, höchstens 160 Dinge; passt das Ältere nicht hinein, kommt jeden Tag ein anderer Teil davon an die Reihe. `plane()` lässt nur gelten, was es gibt und was nichts von der Person aufhebt. `office_notizbuch_ordnung` hält `bis` (bis wohin geordnet ist) und `seit` (ein Gerät ordnet gerade): Zwei zugleich ergäben jedes Thema doppelt.
- «Ähnliches» rechnet der Browser (`aehnlich()`): gemeinsame Themen und gemeinsame, seltene Worte. Ohne KI.

**Sofia**
- Die Antwort kommt als Ereignisse: `{t}` Text, `{sucht}` Websuche, `{getan}` was sie im Buch getan hat, `{ende: {quellen, ganz, getan?}}`, `{fehler}`. Der Server liest zu Ende, auch wenn die Seite zu ist, und sichert die Antwort im Gespräch. Reißt die Verbindung, sieht die Seite dort nach, statt noch einmal zu fragen; eine Kennung je Frage verhindert doppelte.
- Absätze zählt sie ab eins und schreibt `[[14]]`; `antwortHtml()` macht daraus Knöpfe und lässt Nummern weg, die es nicht gibt.
- Auf Dinge im Buch zeigt sie mit den ersten acht Zeichen ihrer Kennung, `{{a1b2c3d4}}`; `antwortHtml()` legt sie unter den Absatz. Ein Gespräch gehört zu einem Text (`text_id`), einem Ding (`ding`), einem Thema (`thema_id`) oder zum ganzen Buch. Liegt ein Bild vor der Person, geht es mit der Frage mit.
- Sie hat drei Werkzeuge: `thema`, `notiere`, `ansehen`. Ruft sie eines auf, geht ihre Ausgabe unverändert in die nächste Runde, höchstens fünf. Was sie so ändert, zählt als Wunsch der Person (`von: "ich"`). Löschen kann keines.
- Ein langer Text geht nicht ganz mit: `auswahl()` nimmt Überschriften, die Umgebung der Stelle und Absätze mit Worten der Frage.

**Übersetzen** (`action: "fassung"`)
- `teile()` schneidet den Text in Stücke zu etwa 5.000 Zeichen, vier gehen zugleich hinaus. Jeder Absatz hat seine Nummer; `fehltEtwas()` prüft, dass jeder genau einmal und mit seinen Links zurückkommt, sonst geht das Stück noch einmal hinaus, und beim zweiten Mal entsteht nichts. `alsRoh()` macht aus den Absätzen wieder Text.
- Die Seite bekommt `{fertig, von}`, dann `{ende}` oder `{fehler}`. Reißt die Verbindung, arbeitet der Server weiter, und die Seite sieht in `office_notizbuch_fassungen` nach.

**Lektüre auf Wunsch** (`action: "lektuere"`)
- Die Zeile in `office_notizbuch_texte` entsteht sofort, mit `entsteht: {seit, schritt, thema, interesse, fehler?, warum?}`; die Liste zeigt daran, wie weit es ist, und fragt alle fünf Sekunden nach. `entsteht` leer heißt fertig. Assistenten sehen sie erst dann.
- Zwei Schritte: gpt-6.1-terra liest im Netz und gibt Befunde mit ihrer Quelle zurück, gpt-6.2-sol schreibt nur aus diesen Notizen; lehnt der Anbieter es ab, schreibt gpt-6.1-terra (`ersatz` in `frageKi()`). `pruefeFund()` lässt nur Seiten gelten, die die Suche wirklich offen hatte (`besucht()`), und verlangt zwei Quellen, davon eine eigene, und sechs Befunde. `maengel()` prüft Länge, Gliederung, Zitate, Sprache; ein Mangel geht einmal zurück. Die Quellenliste setzt `baue()`, nie das Modell.
- Zum Klang bekommt das Modell bis zu zwei Lektüren, die für das Büro da sind, in derselben Sprache. Eigene Texte von Personen gehen nie mit.
- Alle Schritte zusammen bleiben unter sechs Minuten; länger läuft eine Funktion nicht. Wer nach neun Minuten nichts hat, bekommt «Noch einmal», auf derselben Zeile.

**Für die Assistenten**
- `supabase/functions/_office/notizbuch-werkzeug.mjs`: `nachschlagen()` (ohne Worte das Neueste und die Themen, mit Worten Markierungen, Bilder, Skizzen, Gedanken, Links, Themen, Gespräche und der Wortlaut der Texte) und `textLesen()` (Absätze mit Nummern, in Teilen, mit den eigenen Markierungen). Beide lesen in der Sprache, die die Person gewählt hat, und suchen in allen. Es liest mit der Sitzung der Person und holt nur das Eigene; was andere zeigen, bleibt auf der Seite.
- Der eigene Assistent: `read_notizbuch` geht über `office-werkzeug-lesen` (`werkzeug: "notizbuch"`); `note_to_notizbuch` ist eine Karte (`notizbuch_gedanke`), die `app/app.js` nach der Bestätigung schreibt, mit der Kennung des Vorschlags. Claude: `office-mcp/office-notizbuch.mjs`.
- Kommt eine neue Art von Ding ins Buch, gehört sie in `buchLaden()`; dann kennen sie Sofia, das Ordnen und die Assistenten zugleich.

**Prüfen**
- `tests/office-notizbuch-{kern,ai,lektuere,werkzeuge,buch}.test.mjs`, `tests/local/office-notizbuch-konnektor.local.mjs` (mit echter Datenbank), `tests/sql/office-notizbuch-acceptance.sql`, `tests/sql/office-notizbuch-buch-acceptance.sql`, `tests/browser/office-notizbuch.chromium.mjs` und `tests/browser/office-notizbuch-buch.chromium.mjs`: mehrere Geräte und zwei Personen vor einem nachgebauten Server (`fixtures/notizbuch-server.mjs`).
