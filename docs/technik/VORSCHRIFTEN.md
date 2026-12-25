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
- `vorschriften-themen.js`: 62 Themen mit rund 560 Sätzen. Jeder Satz hat eine Fundstelle und mindestens einen Anker, eine Stelle, die im geltenden Wortlaut stehen muss. Dazu `WECHSEL`: was beschlossen ist und wann es gilt.
- `vorschriften-verweis.js`: Fundstellen in Texten erkennen («§§ 19, 20 BauNVO», «Art. 6 Abs. 5a BayBO») und in fertigem HTML zu Links machen (`verlinke`). Kennt nur die 31 Gesetze der Liste; was in Links, Knöpfen und Code steht, bleibt. «LBO» zählt nur für Baden-Württemberg.
- `vorschriften-kern.js`: rechnen ohne DOM und Netz: Anker prüfen, Themen und Paragrafen finden, Ausschnitt, Vergleich zweier Fassungen, `aenderungen` (was sich für ein Land um einen Tag herum ändert).
- `vorschriften-blatt.js`: das Blatt über einer Seite. Ein Klick auf `a[data-vorschrift]` öffnet es; Kern, Themen und Stil lädt es erst dann (`SKRIPTE`, `STIL`: Fassungen wie in `vorschriften.html`). Eingebunden in `machbarkeit.html` und `app/index.html`; Links setzen `machbarkeit.js` (`mitWortlaut`), `app/app.js` (`formatMessageText`) und `app/office-wissen.js`.
- `supabase/functions/_office/vorschriften-lesen.mjs`: dieselben geprüften Sätze für den Assistenten (`read_vorschriften`, über `office-werkzeug-lesen` mit `werkzeug: 'vorschriften'`) und den Connector (`search_vorschriften`, `read_vorschrift` in `office-mcp`). Themen, Verweis und Kern liegen dort als gleiche Kopien.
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

Steht der Tag noch nicht fest, weil ein Gesetz beschlossen, aber nicht verkündet ist, heißt er `?` (`@?`, `~?`). Der alte Satz trägt dann «gilt noch», der neue «beschlossen». Angekommen ist die Änderung, wenn eine Fassung nach dem Beschluss wenigstens fünf ihrer Paragrafen ändert (`ankunft`); ein einzelner geänderter Paragraf kommt von einem anderen Gesetz. Von da an gilt der neue Satz, sein Anker entscheidet wie immer, und der alte ist `vorbei`. Von Hand ist dafür nichts zu tun.

Ob die neue Fassung schon da ist, sagt `seit`: in Bayern der Tag, den die Quelle nennt, beim Bund der, an dem das Office die Änderung gelesen hat.

Ändert sich ein Gesetz:

1. Im Gesetzblatt nachlesen, was sich ändert. Das Portal zeigt beim Bund nur den heutigen Text, keine künftigen Fassungen.
2. `WECHSEL` in `vorschriften-themen.js` ergänzen: Tag, Titel, Fundstelle mit Link, betroffene Themen und Artikel, `worum` in einem Satz, `tag`, wonach sich richtet, welche Fassung gilt, `antrag`, wenn das der Tag des Bauantrags ist. Ohne Tag (`?`) dazu `beschlossen`, `anlass` und eine `id`, die alle Gesetze derselben Änderung zusammenhält. Sie ist auch der Schlüssel in «Braucht Sie» und bleibt, wenn der Tag bekannt wird.
3. Alte Sätze mit `~Tag` beenden, neue mit `@Tag` dazu. Der Anker eines neuen Satzes darf nur im neuen Text stehen, sonst gilt er als schon in Kraft.
4. `node scripts/vorschriften/anker.mjs` vergleicht jeden Satz mit den amtlichen Quellen.

Meldet die Seite `weg`, fehlt genau das.

## Fassungen

- Gleicher Text bleibt, wie er ist. Geänderter bekommt eine neue Zeile, die alte endet am Tag davor.
- Bayern nennt den Tag, ab dem eine Fassung gilt. Der Bund nicht: Dort zählt der Tag, an dem das Office den neuen Text gelesen hat (`genau: false`).
- Was beschlossen ist und noch nicht gilt, steht unter `angekuendigt` (Bayern, aus dem Änderungsverlauf). Eine Fassung mit Beginn in der Zukunft wird nicht abgelegt.
- Fehlt auf einmal mehr als ein Fünftel eines Gesetzes, ist meist die Quelle gestört: Es wird nichts geschrieben.
- Von einem Gesetz lässt sich ein Teil nehmen (`teil: '42a'`, `'631-650v'`).
- Wer `lesen.mjs` verbessert, hebt `LESUNG`. Dann ersetzt der nächste Lauf die Texte, ohne eine neue Fassung daraus zu machen.

## Wie geprüft wurde

- Sätze: jeder Anker gegen den Wortlaut vom 25.12.2026 und gegen BayBO, GModG und GEIG, wie sie ab 01.01.2027 lauten (von Hand übertragen aus GVBl. 2026 S. 745 und BGBl. 2026 I Nr. 226). Ebenso die zehn Paragrafen von BauGB und BauNVO, auf denen Sätze beruhen, nach BR-Drs. 737/26: vorher und nachher trägt jeder Satz.
- Bayern: sechzehn Gesetze und Verordnungen, jedes Wort des XML gegen die gelesene Form. Es fehlen nur Unterschriften am Schluss.
- Bund: dreizehn der vierzehn Gesetze, jedes Wort gegen das amtliche XML vom 13.12.2026. Unterschiede nur in Fundstellen der Anlagen und in Tabellen (Aufzählungen in einer Zelle).
- Baden-Württemberg: 175.764 Zeichen, gleich mit dem Text des PDF; 97 Paragrafen und zwei Anhänge, Absätze und Aufzählungen ohne Lücke.
- Laufend: `tests/office-vorschriften-themen.test.mjs` (Sätze, Suche, Änderungen), `tests/office-vorschriften-antwort.test.mjs` (was Assistent und Connector bekommen), `tests/office-vorschriften-lesen.test.mjs` (erfundene Gesetze, Liste, LBO) und `tests/sql/office-vorschriften-acceptance.sql` (Fassungen, Suche, Rechte).

## Grenzen

- Maßgeblich ist die amtliche Veröffentlichung; jeder Paragraf verlinkt sie.
- Tabellen der Anlagen zum Bundesrecht können in der Umwandlung Zeichen verlieren (Formeln, Fußnoten in Zellen).
- Abbildungen (Planzeichen) stehen nur als Hinweis da, mit dem Link zum Original.
- Andere Länder: kein Wortlaut, nur der Link zum Landesportal.
- Eine künftige Änderung des Bundesrechts oder der LBO kündigt keine der Quellen an. Sie steht erst in `WECHSEL`, wenn jemand sie einträgt.
