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
Tonwerte «Khronos PBR Neutral» statt ACES, weichere Schatten, bis zu dreifache Gerätepixel). Zweite Runde am selben Tag:
Marmor statt Mineral, Kopfhörer ganz schwarz in fünf Materialien, Fell in dritter Fassung (bis 48 Schalen, etwa eine je
Bildpunkt Haarlänge), Vorschaubilder aus dem Modell (`bild()`), beim Wechseln bleibt das letzte Bild stehen, ruhige
Bewegung mit 20 Bildern je Sekunde. Neu gebaut: SHA-256
`f9f4ec3a0c6f0b21017992729c92610b6376d3fad9f6c53ae17c7b39565a1340`. Der Test `tests/office-avatar-3d.test.mjs` hält die
Prüfsumme fest; wer neu baut, trägt die neue dort ein. Laden im Office: `office-avatar-3d.js?v=3`.

Lizenz von Three.js (MIT): `app/office-avatar-3d.LICENSE.txt`; der Kopf steht auch im gebauten Skript.

Die bearbeitbaren Blender-Dateien (`*.blend`, mit Zubehör und vier Augenstellungen) und das Skript, mit dem Dot die
Modelle gebaut hat, liegen in Dots Paket «TBA_Office_Avatar_3D_Integracion» (bei Gari), nicht im Repository.
