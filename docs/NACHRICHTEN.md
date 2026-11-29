# Nachrichten und Mitteilungen

Stand 30.11.2026. Gari, 29.11.2026: «Sí, empieza por los avisos para todos y el chat, con Bernried como piloto. El chat que funcione como Slack o Teams, como tú prefieras.» Teams bleibt für Videoanrufe und für das, was das ganze Büro betrifft; der Chat im Office gehört zum Projekt: zu seinem Team, seinem Desktop und den Assistenten.

## Was es gibt

**Ein Chat je Projekt.** Das ganze Projektteam liest und schreibt darin, sonst niemand (auch die Administration nicht, wenn sie nicht im Team ist). Wer ins Team kommt, sieht den ganzen Verlauf; wer geht, sieht ihn nicht mehr.

**Direktnachrichten** mit einer Person oder einer kleinen Runde (zwei bis acht Personen). Dieselbe Runde ist immer derselbe Chat. Nur die Teilnehmenden lesen sie.

**Wie Slack:**
- links die Chats (oben die Projekte, darunter die Direktnachrichten), mit der Zahl der ungelesenen Nachrichten und «@», wenn man erwähnt wurde;
- rechts das Gespräch: Tage, Nachrichten derselben Person in Gruppen, «Neu» ab der letzten gelesenen Stelle;
- **Antworten im Faden** neben dem Gespräch, damit ein Thema nicht den ganzen Chat füllt;
- **@Erwähnungen**: «@» und die ersten Buchstaben schlagen die Personen des Chats vor;
- Links werden klickbar; HTML aus einer Nachricht wird nie ausgeführt;
- die eigene Nachricht lässt sich bearbeiten («bearbeitet») und löschen («Nachricht gelöscht», Antworten bleiben stehen);
- am Handy erst die Liste, dann das Gespräch; Enter macht dort eine neue Zeile, am PC schickt Enter (Umschalt+Enter: neue Zeile).

**Dateien** im Projekt-Chat landen im Desktop des Projekts, Ordner «Aus dem Chat» (bis 50 MB je Datei, zehn auf einmal). Der Chat zeigt nur den Link; die Datei bleibt im Desktop, auch wenn die Nachricht gelöscht wird. In Direktnachrichten gibt es keine Dateien.

**«An Samantha»** (der Name des eigenen Assistenten): Jede Nachricht lässt sich dem eigenen Assistenten geben. Der Assistent öffnet sich mit der Nachricht im Eingabefeld; man sagt, was daraus werden soll (eine Aufgabe, eine Entscheidung, ein Beitrag ins Projektwissen, eine Antwort), und er schlägt es wie immer vor.

**Ohne «gesehen» und ohne «online».** Das Office beobachtet niemanden: keine Lesebestätigungen, kein Status, keine «schreibt gerade». Gelesen ist, was offen und sichtbar ist; den Lesestand kennt nur die Person selbst.

## Mitteilungen

Unter «Mehr → Mitteilungen» schaltet jede Person sie für ihr Gerät ein: am PC im Browser (Edge, Chrome, Firefox), auf dem iPhone, wenn das Office auf dem Home-Bildschirm liegt (Safari → Teilen → «Zum Home-Bildschirm», dann von dort öffnen). In der Window-App kommen sie wie bisher.

- **Zeiten:** Mitteilungen von Kolleginnen und Kollegen (Chat, Anfragen) kommen nur in den eigenen Zeiten, Vorgabe werktags 7:30–19:00; was außerhalb kommt, wartet bis zum Beginn. Wer will, stellt «Immer» ein.
- **Je Chat:** alle Nachrichten, nur @Erwähnungen (in Projekt-Chats) oder keine; einstellbar oben rechts im Chat.
- **Ruhig:** Eine Mitteilung kommt 30 Sekunden nach der Nachricht; wer den Chat offen hat, liest sie vorher und bekommt keine. Mehrere Nachrichten desselben Chats werden eine («3 neue Nachrichten. Zuletzt …»). Was gelesen ist, fällt aus der Warteschlange.
- Ein Klick auf die Mitteilung öffnet den Chat.

## Der Versuch mit Bernried

Einen Projekt-Chat richtet die Projektleitung ein («+» → «Chat für ein Projekt einrichten»; die Administration auch, wenn sie im Team ist). Solange der Versuch läuft, gibt es Direktnachrichten nur zwischen Personen, die in einem Projekt mit Chat sind. Wer keinen Chat hat, sieht «Nachrichten» nicht. Für weitere Projekte genügt «+»; für das ganze Büro wäre eine kleine Änderung nötig (Direktnachrichten für alle).

## Technik

- Tabellen `office_chats`, `office_chat_teilnehmer`, `office_chat_nachrichten`, `office_chat_lesestand` (Migration `office_nachrichten`), alle mit RLS über `private.office_chat_darf`. Geschrieben wird nur über die Funktionen `office_chat_projekt_einrichten`, `office_chat_direkt`, `office_chat_senden`, `office_chat_bearbeiten`, `office_chat_loeschen`, `office_chat_gelesen`, `office_chat_mitteilungen`; gelesen über `office_chat_uebersicht`, `office_chat_moeglich` und die Tabelle der Nachrichten mit den Rechten der Person.
- Neue und geänderte Nachrichten kommen über Supabase Realtime (`postgres_changes` auf `office_chat_nachrichten`, mit derselben Regel zum Lesen); ohne Realtime fragt die Seite alle 4 Sekunden nach, solange sie offen ist, sonst jede Minute (im Hintergrund alle fünf).
- Mitteilungen gehen über die Warteschlange `office_push_nachrichten` (art «hinweis», ziel «chat») an `office-push`, das iPhones (APNs) und Browser (Web Push) beliefert; Zeiten aus `office_push_zeiten`, Geräte aus `office_push_browser` (Migration `office_mitteilungen_browser`).
- Seite: `app/office-nachrichten.js` (Aufbau, Daten, Ereignisse), `app/office-nachrichten-kern.js` (reine Funktionen: Tage, Gruppen, Erwähnungen, maskierter Text), `app/office-nachrichten.css`; Mitteilungen `app/office-mitteilungen.js` und `app/sw.js`.
- Tests: `tests/office-nachrichten.test.mjs`, `tests/browser/office-nachrichten.chromium.mjs`, `tests/sql/office-nachrichten-acceptance.sql`.

## Noch nicht

- Der Assistent liest den Chat nicht von selbst; er sieht nur, was man ihm gibt.
- Suche im Chat, Reaktionen und angeheftete Nachrichten.
- In der Window-App öffnet ein Tippen auf eine Chat-Mitteilung den Assistenten, nicht den Chat.
