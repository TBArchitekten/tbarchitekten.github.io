# Vorschriften · Technik

Der amtliche Wortlaut der Gesetze und Verordnungen, mit denen das Büro plant, liegt in der Datenbank des Office. Jede Nacht wird er mit der Quelle verglichen; ändert sich ein Paragraf, entsteht eine neue Fassung, die alte bleibt lesbar.

## Woher die Texte kommen

| Land | Quelle | Weg |
| --- | --- | --- |
| Bayern | Bürgerservice BAYERN.RECHT, `https://www.gesetze-bayern.de/Content/Zip/<Kennung>` | Zip mit XML (Form `byrecht-norm`), täglich neu gebaut. Die Nutzungsbedingungen geben Texte und Anlagen zur Weiterverwendung frei, auch gewerblich. |
| Bund | Bundesrecht als Markdown, jede Nacht aus `gesetze-im-internet.de` abgezogen: `raw.githubusercontent.com/Gesetze-fuer-KI/bundesrecht` | Das Portal des Bundes antwortet weder Supabase noch den Prüfläufen (geprüft am 25.12.2026). Der amtliche Link steht trotzdem bei jedem Paragrafen. |
| Baden-Württemberg | Neufassung der LBO vom 16.03.2026, Gesetzblatt 2026 Nr. 44 (PDF des Landtags) | Einmal gelesen mit `scripts/vorschriften/gesetzblatt_bw.py`. Das Landesportal schließt das automatische Lesen aus; Änderungen daher von Hand. |

Gesetze und Verordnungen sind gemeinfrei (§ 5 Abs. 1 UrhG). Normen (DIN) und VOB/C sind es nicht: Das Office nennt sie beim Namen und verlinkt, mehr nicht.

## Teile

- `vorschriften.html`, `vorschriften.js`, `vorschriften.css`: die Seite. Liest `office_vorschriften` und `office_vorschrift_teile` selbst, schreibt nichts; Land und Gebäudeklasse, die jemand hier wählt, merkt sich nur das Gerät.
- `vorschriften-themen.js`: 60 Themen mit knapp 500 Sätzen. Jeder Satz hat eine Fundstelle und mindestens einen Anker, eine Stelle, die im geltenden Wortlaut stehen muss.
- `vorschriften-kern.js`: rechnen ohne DOM und Netz: Fundstellen lesen, Anker prüfen, Themen und Paragrafen finden, Verweise erkennen, Ausschnitt und Vergleich zweier Fassungen.
- `karten-zuordnung.js` (`v`, `VORSCHRIFTEN`) und `app/karten-platz.js`: die Zeile in der Karte.

- `supabase/functions/office-vorschriften/quellen.mjs`: die Liste. Ein neues Gesetz ist eine Zeile.
- `supabase/functions/office-vorschriften/lesen.mjs`: liest XML, Markdown und Zip und macht daraus eine Form (Knoten für Absätze, Aufzählungen, Tabellen; ⟨2⟩ ist die amtliche Nummer eines Satzes). Ohne Netz und Datenbank, deshalb im Test prüfbar.
- `supabase/functions/office-vorschriften/index.ts`: der Lauf der Nacht. `pg_cron` ruft zwischen 4 und 6 Uhr UTC alle zehn Minuten (`office_vorschriften_nacht_v1`), jeder Aufruf nimmt vier Vorschriften. Scheitert eine Quelle, steht der Grund bei der Vorschrift (`fehler`), der bisherige Text bleibt.
- Datenbank: `office_vorschriften` (Kopf, Stand, Fassungen, was angekündigt ist), `office_vorschrift_teile` (Paragrafen; `gilt_bis` leer ist die geltende Fassung). Ablegen kann nur der Dienst über `office_vorschrift_speichern`, suchen jedes Mitglied über `office_vorschriften_suchen`.

## Sätze und Anker

Eine Zeile in `vorschriften-themen.js` ist `[Fundstelle, Satz, Anker …]`. Die Seite zeigt den Satz nur, wenn alle Anker im geltenden Absatz stehen (`pruefe`):

| Ergebnis | Bedeutung | Anzeige |
| --- | --- | --- |
| `gilt` | alle Anker stehen da | der Satz |
| `weg` | der Absatz lautet jetzt anders | «Art. 34 Abs. 2 BayBO hat sich geändert. Bitte dort nachlesen.» |
| `ab` | verkündet, gilt erst ab dem Tag hinter `@` | der Satz mit «ab 01.01.2027» |
| `neu` | gilt seit dem Tag hinter `@`, die Quelle zeigt aber noch den alten Text | der Satz mit «seit …» |
| `vorbei` | galt nur bis zum Tag hinter `~` | nichts |

Ändert sich ein Gesetz: `WECHSEL` in `vorschriften-themen.js` ergänzen (Tag, Fundstelle, betroffene Themen), alte Sätze mit `~Tag` beenden, neue mit `@Tag` dazu. Meldet die Seite `weg`, fehlt genau das.

## Fassungen

- Gleicher Text bleibt, wie er ist. Geänderter bekommt eine neue Zeile, die alte endet am Tag davor.
- Bayern nennt den Tag, ab dem eine Fassung gilt. Der Bund nicht: Dort zählt der Tag, an dem das Office den neuen Text gelesen hat (`genau: false`).
- Was beschlossen ist und noch nicht gilt, steht unter `angekuendigt` (Bayern, aus dem Änderungsverlauf). Eine Fassung mit Beginn in der Zukunft wird nicht abgelegt.
- Fehlt auf einmal mehr als ein Fünftel eines Gesetzes, ist meist die Quelle gestört: Es wird nichts geschrieben.
- Von einem Gesetz lässt sich ein Teil nehmen (`teil: '42a'`, `'631-650v'`).
- Wer `lesen.mjs` verbessert, hebt `LESUNG`. Dann ersetzt der nächste Lauf die Texte, ohne eine neue Fassung daraus zu machen.

## Wie geprüft wurde

- Sätze: jeder Anker gegen den Wortlaut vom 25.12.2026 und gegen die BayBO, wie sie ab 01.01.2027 lautet (von Hand übertragen aus GVBl. 2026 S. 745).
- Bayern: sechzehn Gesetze und Verordnungen, jedes Wort des XML gegen die gelesene Form. Es fehlen nur Unterschriften am Schluss.
- Bund: dreizehn der vierzehn Gesetze, jedes Wort gegen das amtliche XML vom 13.12.2026. Unterschiede nur in Fundstellen der Anlagen und in Tabellen (Aufzählungen in einer Zelle).
- Baden-Württemberg: 175.764 Zeichen, gleich mit dem Text des PDF; 97 Paragrafen und zwei Anhänge, Absätze und Aufzählungen ohne Lücke.
- Laufend: `tests/office-vorschriften-lesen.test.mjs` (erfundene Gesetze, Liste, LBO) und `tests/sql/office-vorschriften-acceptance.sql` (Fassungen, Suche, Rechte).

## Grenzen

- Maßgeblich ist die amtliche Veröffentlichung; jeder Paragraf verlinkt sie.
- Tabellen der Anlagen zum Bundesrecht können in der Umwandlung Zeichen verlieren (Formeln, Fußnoten in Zellen).
- Abbildungen (Planzeichen) stehen nur als Hinweis da, mit dem Link zum Original.
- Andere Länder: kein Wortlaut, nur der Link zum Landesportal.
