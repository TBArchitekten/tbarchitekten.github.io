# Der Assistent: Technik

Für die, die das Office bauen. Die Anleitung für das Team ist `docs/OFFICE-AVATAR.md`.

- Aussehen je Person in `isabella_preferences` (`assistant_avatar`, `{v:1, form, oberflaeche, farbe, augen, brille, kopf, ring, clip}`); der Motor liest den Schlüssel nicht. Name in `assistant_name`; Spitzname und Anrede gibt es nur in Window. Zwischenspeicher `minds-assistant-avatar` nur für den ersten Blick, der Server entscheidet.
- Jedes Element mit `data-assistant-avatar` bekommt den Avatar (`app/office-avatar.js`); den Editor ruft `office-personal.js` auf (Datei aus Window). Standard: Kugel in Filz, Koralle, runde Brille, große Augen.
- 3D: `app/office-avatar-3d.js` (Three.js 0.180.0, gebaut mit `scripts/avatar-3d/runtime.mjs`, Prüfsumme im Test), je Form ein Modell in `app/avatar/blanca-live/` (etwa 0,5 MB). Solange es lädt, bleibt der Platz leer; nach 2,5 s oder ohne WebGL zeigen die Bilder aus `app/avatar/blanca-v3/` (102 Ebenen, 320 × 320) den Avatar. Ein Renderer je Seite, höchstens etwa 20 Bilder je Sekunde, nichts außerhalb des Bildschirms oder bei `prefers-reduced-motion`. `minds-avatar-3d = '0'` im localStorage schaltet 3D ab (Fehlersuche).
- Die Blender-Dateien liegen nicht im Repository (`scripts/avatar-3d/README.md`).
- Tests: `tests/office-avatar.test.mjs`, `tests/office-avatar-3d.test.mjs`, `tests/browser/office-avatar.chromium.mjs` (mit `AVATAR_FOTOS=<Ordner>` auch Bilder), `tests/browser/office-avatar-3d.chromium.mjs`.
