# Der Assistent

Jede Person im Büro hat ihren eigenen Assistenten, mit eigenem Namen und eigenem Aussehen, im Office und auf dem iPhone. Man schreibt ihm im Chat, diktiert oder spricht mit ihm. Er kennt die Projekte, in deren Team man ist, und das ganze Handbuch.

Was er liest, was er vorschlägt und was er nie sieht, steht in `docs/OFFICE-SYSTEM.md`.

## Mit ihm sprechen

- **Schreiben** im Chat. Am Rechner steht der Chat im Schreibtisch, am Telefon in der Leiste unten.
- **Mikrofon:** diktieren. Der Text steht im Feld und lässt sich vor dem Senden ändern.
- **Schallwelle («Live sprechen»):** ein Gespräch mit Stimme. Man kann ihn unterbrechen, das Mikrofon stumm schalten und jederzeit aufhören.
- **Dateien und Fotos** lassen sich anhängen.
- In einem Projekt führt der Reiter **Threads** eigene Gespräche zu diesem Projekt. Sie sind privat.

Was er im Projekt ändern möchte, zeigt er zuerst als Karte. Erst «Bestätigen» schreibt.

## Mein Assistent

Ein Tippen auf seinen Avatar öffnet **«Mein Assistent»**. Ein einziges «Speichern» am Ende sichert alles zusammen:

- **Name.** Er spricht jede Person mit ihrem Namen an.
- **Aussehen:** Form, Oberfläche, Farbe, Augen, Brille, Mütze oder Kopfhörer, Ring und Clip. Die Farbe des Avatars ist auch die Akzentfarbe des Office. Am Telefon schwebt er über dem Chat; wer in den Einstellungen seines Geräts weniger Bewegung eingestellt hat, sieht ihn ruhig.
- **Arbeitsweise:** wie er antworten soll, zum Beispiel kurz oder zuerst mit einem Entwurf.
- **Kontaktzeiten:** wann er sich von selbst melden darf. Außerhalb davon schweigt er.
- **Persönliches merken:** aus, bis man es einschaltet. Dann liest er nachts die Gespräche des Tages noch einmal. Unter «Gedächtnis» sieht man, was er sich gemerkt hat, und kann ihn einzelnes oder alles vergessen lassen.

## Technik

- Aussehen je Person in `isabella_preferences` (`assistant_avatar`, `{v:1, form, oberflaeche, farbe, augen, brille, kopf, ring, clip}`); der Motor liest den Schlüssel nicht. Name in `assistant_name`; Spitzname und Anrede gibt es nur in Window. Zwischenspeicher `minds-assistant-avatar` nur für den ersten Blick, der Server entscheidet.
- Jedes Element mit `data-assistant-avatar` bekommt den Avatar (`app/office-avatar.js`); den Editor ruft `office-personal.js` auf (Datei aus Window). Standard: Kugel in Filz, Koralle, runde Brille, große Augen.
- 3D für alle seit 06.12.2026: `app/office-avatar-3d.js` (Three.js 0.180.0, gebaut mit `scripts/avatar-3d/runtime.mjs`, Prüfsumme im Test), je Form ein Modell in `app/avatar/blanca-live/` (etwa 0,5 MB). Solange es lädt, bleibt der Platz leer; nach 2,5 s oder ohne WebGL zeigen die Bilder aus `app/avatar/blanca-v3/` (102 Ebenen, 320 × 320) den Avatar. Ein Renderer je Seite, höchstens etwa 20 Bilder je Sekunde, nichts außerhalb des Bildschirms oder bei `prefers-reduced-motion`. `minds-avatar-3d = '0'` im localStorage schaltet 3D ab (Fehlersuche).
- Entwurf von Edgar Martínez mit Dot («Avatarstudio · Serie Blanca v3» und «3D»), 05. und 06.12.2026 in neun Runden angepasst; der Verlauf steht in `docs/BITACORA.md`, die Blender-Dateien liegen nicht im Repository (`scripts/avatar-3d/README.md`).
- Tests: `tests/office-avatar.test.mjs`, `tests/office-avatar-3d.test.mjs`, `tests/browser/office-avatar.chromium.mjs` (mit `AVATAR_FOTOS=<Ordner>` auch Bilder), `tests/browser/office-avatar-3d.chromium.mjs`.
