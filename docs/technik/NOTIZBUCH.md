# Mein Notizbuch: Technik

Für die, die das Office bauen. Die Anleitung für das Team ist `docs/NOTIZBUCH.md`.

**Dateien**
- `notizbuch.html` mit `notizbuch.js` (die Seite: Liste, Buch, Gespräche, Text hinzufügen, Adressen) und `notizbuch.css`.
- `notizbuch-kern.js`: rechnen ohne DOM (auch in Node und im Server; Abschrift `supabase/functions/_office/notizbuch-kern.js`, ein Test vergleicht beide): Text in Absätze, Stellen, Markierungen zeichnen, zusammenlegen und wiederfinden, was Sofia schreibt in HTML, PDF und Word in Lesetext.
- `notizbuch-speicher.js`: lesen und sichern. `notizbuch-lesen.js`: Liste und Leser. `notizbuch-sofia.js`: das Gespräch im gemeinsamen Fenster (`assistant-window.js`).
- `supabase/functions/office-notizbuch-ai/`: `index.ts` (Anmeldung, Rahmen), `gespraech.mjs` (der Weg einer Frage, läuft auch in Node), `core.mjs` (Auftrag an Sofia, Prüfung der Anfrage, was sie bekommt), `fassung.mjs` (übersetzen), `lektuere.mjs` (lesen und schreiben), `anfrage.mjs` (eine Anfrage mit fester Form, die Leitung zur Seite).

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

**Sofia**
- Die Antwort kommt als Ereignisse: `{t}` Text, `{sucht}` Websuche, `{ende: {quellen, ganz}}`, `{fehler}`. Der Server liest zu Ende, auch wenn die Seite zu ist, und sichert die Antwort im Gespräch. Reißt die Verbindung, sieht die Seite dort nach, statt noch einmal zu fragen; eine Kennung je Frage verhindert doppelte.
- Absätze zählt sie ab eins und schreibt `[[14]]`; `antwortHtml()` macht daraus Knöpfe und lässt Nummern weg, die es nicht gibt.
- Ein langes Buch geht nicht ganz mit: `auswahl()` nimmt Überschriften, die Umgebung der Stelle und Absätze mit Worten der Frage.

**Übersetzen** (`action: "fassung"`)
- `teile()` schneidet den Text in Stücke zu etwa 5.000 Zeichen, vier gehen zugleich hinaus. Jeder Absatz hat seine Nummer; `fehltEtwas()` prüft, dass jeder genau einmal und mit seinen Links zurückkommt, sonst geht das Stück noch einmal hinaus, und beim zweiten Mal entsteht nichts. `alsRoh()` macht aus den Absätzen wieder Text.
- Die Seite bekommt `{fertig, von}`, dann `{ende}` oder `{fehler}`. Reißt die Verbindung, arbeitet der Server weiter, und die Seite sieht in `office_notizbuch_fassungen` nach.

**Lektüre auf Wunsch** (`action: "lektuere"`)
- Die Zeile in `office_notizbuch_texte` entsteht sofort, mit `entsteht: {seit, schritt, thema, interesse, fehler?, warum?}`; die Liste zeigt daran, wie weit es ist, und fragt alle fünf Sekunden nach. `entsteht` leer heißt fertig. Assistenten sehen sie erst dann.
- Zwei Schritte: gpt-6.1-terra liest im Netz und gibt Befunde mit ihrer Quelle zurück, gpt-6.2-sol schreibt nur aus diesen Notizen. `pruefeFund()` lässt nur Seiten gelten, die die Suche wirklich offen hatte (`besucht()`), und verlangt zwei Quellen, davon eine eigene, und sechs Befunde. `maengel()` prüft Länge, Gliederung, Zitate, Sprache; ein Mangel geht einmal zurück. Die Quellenliste setzt `baue()`, nie das Modell.
- Zum Klang bekommt das Modell bis zu zwei Lektüren, die für das Büro da sind, in derselben Sprache. Eigene Texte von Personen gehen nie mit.
- Alle Schritte zusammen bleiben unter sechs Minuten; länger läuft eine Funktion nicht. Wer nach neun Minuten nichts hat, bekommt «Noch einmal», auf derselben Zeile.

**Für die Assistenten**
- `supabase/functions/_office/notizbuch-werkzeug.mjs`: `nachschlagen()` (ohne Worte das Neueste, mit Worten Markierungen, Gedanken, Gespräche und der Wortlaut der Texte) und `textLesen()` (Absätze mit Nummern, in Teilen, mit den eigenen Markierungen). Beide lesen in der Sprache, die die Person gewählt hat, und suchen in allen. Es liest mit der Sitzung der Person und holt nur das Eigene; was andere zeigen, bleibt auf der Seite.
- Der eigene Assistent: `read_notizbuch` geht über `office-werkzeug-lesen` (`werkzeug: "notizbuch"`); `note_to_notizbuch` ist eine Karte (`notizbuch_gedanke`), die `app/app.js` nach der Bestätigung schreibt, mit der Kennung des Vorschlags. Claude: `office-mcp/office-notizbuch.mjs`.
- Kommt etwas Neues ins Buch (Bilder, Skizzen, Themen), gehört es auch in `nachschlagen()`.

**Prüfen**
- `tests/office-notizbuch-kern.test.mjs`, `tests/office-notizbuch-ai.test.mjs`, `tests/office-notizbuch-lektuere.test.mjs`, `tests/office-notizbuch-werkzeuge.test.mjs`, `tests/local/office-notizbuch-konnektor.local.mjs` (mit echter Datenbank), `tests/sql/office-notizbuch-acceptance.sql` und `tests/browser/office-notizbuch.chromium.mjs`: mehrere Geräte und zwei Personen vor einem nachgebauten Server (`fixtures/notizbuch-server.mjs`).
