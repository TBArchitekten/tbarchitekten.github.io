# Nachrichten

Im Office schreibt sich das Projektteam im Chat seines Projekts und Einzelne in Direktnachrichten. Teams bleibt für Videoanrufe und für das, was das ganze Büro betrifft. Der Chat im Office gehört zum Projekt: zu seinem Team, seinem Desktop und den Assistenten.

## Ein Chat je Projekt

- Das ganze Projektteam liest und schreibt darin, sonst niemand, auch Admins nicht, wenn sie nicht im Team sind. Wer ins Team kommt, sieht den ganzen Verlauf; wer geht, sieht ihn nicht mehr.
- Einrichten kann ihn die Projektleitung: Nachrichten → **«+» → «Chat für ein Projekt einrichten»**.
- **Dateien** landen im Desktop des Projekts, im Ordner «Aus dem Chat» (bis 50 MB je Datei, zehn auf einmal). Sie bleiben dort, auch wenn die Nachricht gelöscht wird.

## Direktnachrichten

Mit einer Person oder einer Runde von zwei bis acht. Dieselbe Runde ist immer derselbe Chat, und nur sie liest ihn. Bisher gehen sie zwischen Personen, die in einem Projekt mit Chat zusammenarbeiten; wer noch in keinem ist, sieht «Nachrichten» nicht. Dateien gibt es in Direktnachrichten nicht.

## Eine Nachricht antippen

Ein Tippen (am Rechner ein Klick) auf eine Nachricht öffnet das Menü:

- **Reagieren:** ❤️ 👍 👎 😂 🙏 ✅, mit «+» weitere. Je Person eine; dieselbe noch einmal nimmt sie zurück. Reaktionen lösen keine Mitteilung aus.
- **Antworten:** Die Antwort zeigt, worauf sie sich bezieht; ein Tippen auf das Zitat springt dorthin.
- **Im Faden antworten:** Ein Thema bekommt sein eigenes Gespräch neben dem Chat (nur im Projekt-Chat).
- **Kopieren**, und bei eigenen Nachrichten **Bearbeiten** und **Löschen**.
- **«An …»** mit dem Namen des eigenen Assistenten: Er öffnet sich mit der Nachricht. Man sagt, was daraus werden soll (eine Aufgabe, eine Entscheidung, ein Beitrag ins Projektwissen), und er schlägt es vor.

Mit **@** und den ersten Buchstaben erwähnt man jemanden. Am Rechner schickt Enter ab, Umschalt+Enter macht eine neue Zeile; am Telefon macht Enter eine neue Zeile.

**Ohne «gesehen» und ohne «online».** Das Office beobachtet niemanden. Was man gelesen hat, weiß nur man selbst.

## Mitteilungen

Unter **Mehr → Mitteilungen** schaltet jede Person sie für ihr Gerät ein: am Rechner im Browser, auf dem iPhone, wenn das Office auf dem Home-Bildschirm liegt (Safari → Teilen → «Zum Home-Bildschirm», dann von dort öffnen).

- **Zeiten:** Mitteilungen von Kolleginnen und Kollegen kommen nur in den eigenen Zeiten, zuerst werktags 7:30 bis 19:00. Was außerhalb kommt, wartet. Wer will, stellt «Immer» ein.
- **Je Chat** (oben rechts im Chat): alle Nachrichten, nur Erwähnungen oder keine.
- **Ruhig:** Eine Mitteilung kommt 30 Sekunden nach der Nachricht. Wer den Chat offen hat, bekommt keine, und mehrere Nachrichten werden eine.

## Was es noch nicht gibt

- Eine Suche im Chat und angeheftete Nachrichten.
- Der Assistent liest den Chat nicht von selbst; er sieht nur, was man ihm gibt.
- In der Window-App öffnet eine Chat-Mitteilung den Assistenten, nicht den Chat. Den Chat findet man dort oben rechts neben «•••».

## Technik

- Seit 29.11.2026; Reaktionen und Zitate seit 07.12.2026. Tabellen `office_chats`, `office_chat_teilnehmer`, `office_chat_nachrichten`, `office_chat_lesestand` (Migration `office_nachrichten`), RLS über `private.office_chat_darf`. Geschrieben wird nur über Funktionen: `office_chat_projekt_einrichten`, `office_chat_direkt`, `office_chat_senden`, `office_chat_senden_zitat` (Spalte `zitat_von`; ruft `office_chat_senden`), `office_chat_bearbeiten`, `office_chat_loeschen`, `office_chat_gelesen`, `office_chat_mitteilungen`, `office_chat_reagieren` (Spalte `reaktionen`). Gelesen: `office_chat_uebersicht`, `office_chat_moeglich`.
- `office_chat_moeglich` lässt Direktnachrichten nur zwischen Personen zu, die in einem Projekt mit Chat sind; für das ganze Büro wäre das die eine Stelle.
- Neues kommt über Supabase Realtime (`office_chat_nachrichten`); ohne Realtime fragt die offene Seite alle 4 Sekunden, sonst jede Minute, im Hintergrund alle fünf.
- Mitteilungen: Warteschlange `office_push_nachrichten` (art «hinweis», ziel «chat»), `office-push` für APNs und Web Push, Zeiten `office_push_zeiten`, Geräte `office_push_browser` (Migration `office_mitteilungen_browser`).
- HTML aus einer Nachricht wird nie ausgeführt. Seite `app/office-nachrichten.js`, reine Funktionen `app/office-nachrichten-kern.js`, Mitteilungen `app/office-mitteilungen.js`, `app/sw.js`. Tests `tests/office-nachrichten.test.mjs`, `tests/browser/office-nachrichten.chromium.mjs`, `tests/sql/office-nachrichten-acceptance.sql`, `tests/sql/office-chat-reaktionen-zitate-acceptance.sql`.
