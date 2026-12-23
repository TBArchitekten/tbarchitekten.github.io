# Nachrichten: Technik

Für die, die das Office bauen. Die Anleitung für das Team ist `docs/NACHRICHTEN.md`.

- Tabellen `office_chats`, `office_chat_teilnehmer`, `office_chat_nachrichten`, `office_chat_lesestand` (Migration `office_nachrichten`), RLS über `private.office_chat_darf`. Geschrieben wird nur über Funktionen: `office_chat_projekt_einrichten`, `office_chat_direkt`, `office_chat_senden`, `office_chat_senden_zitat` (Spalte `zitat_von`; ruft `office_chat_senden`), `office_chat_bearbeiten`, `office_chat_loeschen`, `office_chat_gelesen`, `office_chat_mitteilungen`, `office_chat_reagieren` (Spalte `reaktionen`). Gelesen: `office_chat_uebersicht`, `office_chat_moeglich`.
- `office_chat_moeglich` lässt Direktnachrichten nur zwischen Personen zu, die in einem Projekt mit Chat sind; für das ganze Büro wäre das die eine Stelle.
- Neues kommt über Supabase Realtime (`office_chat_nachrichten`); ohne Realtime fragt die offene Seite alle 4 Sekunden, sonst jede Minute, im Hintergrund alle fünf.
- Mitteilungen: Warteschlange `office_push_nachrichten` (art «hinweis», ziel «chat»), `office-push` für APNs und Web Push, Zeiten `office_push_zeiten`, Geräte `office_push_browser` (Migration `office_mitteilungen_browser`).
- HTML aus einer Nachricht wird nie ausgeführt. Seite `app/office-nachrichten.js`, reine Funktionen `app/office-nachrichten-kern.js`, Mitteilungen `app/office-mitteilungen.js`, `app/sw.js`. Tests `tests/office-nachrichten.test.mjs`, `tests/browser/office-nachrichten.chromium.mjs`, `tests/sql/office-nachrichten-acceptance.sql`, `tests/sql/office-chat-reaktionen-zitate-acceptance.sql`.
