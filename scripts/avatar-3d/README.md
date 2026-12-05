# Avatar 3D · Serie Blanca 3D (Dot, 05.12.2026)

`runtime.mjs` ist der Quelltext von `app/office-avatar-3d.js`: ein WebGL-2-Renderer auf Three.js für die fünf Modelle in
`app/avatar/blanca-live/*.glb` (aus Blender 4.3, ohne Texturen, ohne externe Verweise). Das Office lädt ihn nur, wenn auf
dem Gerät «3D-Ansicht testen» eingeschaltet ist (`docs/OFFICE-AVATAR.md`).

## Bauen

```sh
npm install --save-exact three@0.180.0 esbuild@0.25.11
npx --no-install esbuild scripts/avatar-3d/runtime.mjs --bundle --format=iife --minify --legal-comments=inline --outfile=app/office-avatar-3d.js
```

Am 05.12.2026 von Claude so nachgebaut: byte-gleich mit Dots Lieferung (SHA-256
`aa7f83c1095d3d8333fe08b2eeca78bd61fb53f918b06156a7cab47280ba4bd0`). Danach Garis Feinschliff in `runtime.mjs` (Zubehör
schwarz, Ring und Clip in Gold, Fell aus 32 Schalen, die keine Tiefe schreiben und vor Augen und Zubehör gezeichnet werden,
Tonwerte «Khronos PBR Neutral» statt ACES, weichere Schatten, bis zu dreifache Gerätepixel) und neu gebaut: SHA-256
`016362748bd8753298a88a6f74978daf46b4c1d4b636660a0626f992adfb683e`. Der Test `tests/office-avatar-3d.test.mjs` hält die
Prüfsumme fest; wer neu baut, trägt die neue dort ein. Laden im Office: `office-avatar-3d.js?v=2`.

Lizenz von Three.js (MIT): `app/office-avatar-3d.LICENSE.txt`; der Kopf steht auch im gebauten Skript.

Die bearbeitbaren Blender-Dateien (`*.blend`, mit Zubehör und vier Augenstellungen) und das Skript, mit dem Dot die
Modelle gebaut hat, liegen in Dots Paket «TBA_Office_Avatar_3D_Integracion» (bei Gari), nicht im Repository.
