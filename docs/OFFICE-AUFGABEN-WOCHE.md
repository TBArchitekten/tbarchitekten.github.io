# Kalender → «Aufgaben»: die Woche meiner Aufgaben

Wunsch von Gari (06.12.2026), nach dem Vorbild von Sunsama (`claude/tba-office-sunsama.md` im Claude-Projekt). Eine vierte Ansicht im Kalender neben Tag, Woche und Monat. Sie zeigt meine Aufgaben aus allen Projekten als Woche, Montag bis Freitag. Über jedem Tag steht die Last («5 h 30 von 8 h»).

Es sind dieselben Aufgaben wie im Planner, keine Kopien. Der Planner bleibt die Sicht des Projekts; diese Ansicht ist die Sicht der Person über alle Projekte.

## Wo eine Karte liegt
Das Modell steht in `app/aufgaben-woche.js` (ohne DOM, getestet in `tests/office-aufgaben-woche.test.mjs`).

- **Meine Aufgaben:** alles, was der Kalender als meine kennt (`mine !== false`): mir zugewiesen, oder ohne Verantwortliche und von mir angelegt. Archiviertes fehlt.
- **Eigener Arbeitstag zuerst:** Hat die Aufgabe eigene Arbeitstage (siehe unten), liegt sie an diesen Tagen. Eine Aufgabe kann mehrere Tage haben.
- **Sonst bestimmen die Daten des Projekts den Platz:**
  - Eine eintägige Aufgabe liegt an ihrem Datum.
  - Eine mehrtägige steht nur im **Band** über den Tagen. Sie zählt erst mit, wenn man sie in einen Tag zieht oder mit «＋ Tag» einplant. Das Band zeigt höchstens vier Bahnen; der Rest steht hinter «＋ n weitere mehrtägige Aufgaben».
  - Eine Aufgabe ohne Datum steht unter **«Ohne Tag»**.
- **Laufende Woche, vergangene Tage:** Dort steht nur Erledigtes.
  - Was ich für einen vergangenen Tag geplant und nicht erledigt habe, steht heute, mit «offen seit Mo 7.12.».
  - Was nur fällig war, steht unter **«Überfällig»**.
- **Erledigtes** steht einmal, am Tag, an dem es erledigt wurde. Eine mehrtägige Aufgabe ohne eigene Tage erscheint nur abgehakt im Band.
- **Vergangene Wochen** zeigen, wie sie geplant waren. Dort gibt es kein Verschieben und keine Listen.
- **Samstag und Sonntag** erscheinen nur, wenn dort etwas liegt oder heute Wochenende ist.

## Last eines Tages
Ein Tag hat 8 Stunden (`ARBEITSTAG_MIN`). Die Last zählt drei Dinge zusammen:
- **Eigene Termine mit Uhrzeit,** auch die aus dem anderen Kalender.
- **Die Schätzung jeder Aufgabe des Tages,** geteilt durch die Zahl ihrer eigenen Arbeitstage. Eine Aufgabe ohne eigene Tage zählt ganz.

Nicht mit:
- Reservierte Arbeitszeiten, weil sonst die Aufgabe doppelt zählt.
- Termine von Kolleginnen und Kollegen.
- Ganztägiges.

Aufgaben ohne Schätzung werden gezählt («· 2 ohne Schätzung»), nicht geraten. Über 8 Stunden wird der Tag orange. Am Wochenende steht nur die Summe («2 h geplant»).

## Eigener Arbeitstag
Ziehen (am PC) oder der Knopf «Tag» (auch am Telefon) ändert nur den eigenen Arbeitstag: an welchem Tag ich an der Aufgabe arbeite. Beginn und Fälligkeit im Projekt, die aus dem Terminplan kommen, bleiben, wie sie sind.

**Gespeichert** wird in der Tabelle `office_aufgaben_arbeitstage` (Migration `20261206150000_office_arbeitstage_kontaktzeiten.sql`).
- Eine Zeile je Person, Aufgabe und Tag.
- Lesen, Anlegen und Löschen nur für die eigenen Zeilen.
- Anlegen nur für eine Aufgabe, die die Person sehen kann und die nicht archiviert ist.
- Kein Ändern: Verschieben heißt löschen und neu anlegen.
- Wird die Aufgabe gelöscht, gehen ihre Tage mit.

**Niemand sieht den Arbeitstag einer anderen Person.**

**Welche Bewegung was ändert** (`plan()` im Modell):

| Bewegung | Änderung |
|---|---|
| Von einem eigenen Tag auf einen anderen | Den alten Tag löschen, den neuen anlegen. |
| Von einer liegen gebliebenen Karte («offen seit …») | Alle vergangenen Tage löschen, den neuen anlegen. |
| Aus dem Band, aus «Überfällig», aus «Ohne Tag» oder von ihrem Fälligkeitstag | Nur den neuen Tag anlegen. |
| «Nicht mehr planen», oder die Karte in eine der Listen oben ziehen | Den eigenen Tag löschen; die Aufgabe steht wieder dort, wo ihre Daten sie hinlegen. |

Ziele sind nur Tage ab heute.

Fehlt die Tabelle, etwa vor der Migration, zeigt das Brett die Aufgaben trotzdem. Verschieben meldet dann, dass es gerade nicht geht.

## Bedienung
- **Karte antippen:** öffnet die Aufgabe (wie im Planner).
- **Kreis:** erledigt / offen.
- **Termin antippen:** öffnet den Termin.
- **Frist antippen:** öffnet das Projekt.
- **Am Telefon:** eine Spalte je Tag, waagrecht wischen; heute steht zuerst im Bild. Titel und «＋ Tag» der Bänder bleiben beim Wischen sichtbar.
- **Mit Maus:** «Tag» erscheint auf der Karte beim Darüberfahren.
- **Code:** `aufgabenWoche()` in `app/app.js`, mit eigenen Klassen (`aw-…`), damit die Ziehen-Funktionen der anderen Ansichten (die Daten ändern) hier nicht greifen. Gestaltung in `app/kalender-aufgaben.css`, nur mit Tokens.

## Offen
- 8 Stunden gelten für alle. Ein eigener Arbeitstag je Person (Teilzeit) wäre eine Einstellung.
- Reihenfolge innerhalb eines Tages: fest (Liegengebliebenes zuerst, dann nach Fälligkeit). Ziehen innerhalb eines Tages sortiert nicht.
