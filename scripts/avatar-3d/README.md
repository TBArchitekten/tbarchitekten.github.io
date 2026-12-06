# Avatar 3D · Serie Blanca 3D (Dot, 05.12.2026)

`runtime.mjs` ist der Quelltext von `app/office-avatar-3d.js`: ein WebGL-2-Renderer auf Three.js für die sechs Modelle in
`app/avatar/blanca-live/*.glb` (fünf aus Blender 4.3, die Kugel daraus abgeleitet; ohne Texturen, ohne externe Verweise). Das Office lädt ihn nur, wenn auf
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
Bewegung mit 20 Bildern je Sekunde. Dritte Runde (Nachmittag): Plüsch statt Fell (kurzer Flor nur an der Silhouette,
geglätteter samtiger Körper), runde Brille auf allen Formen kreisrund, Sonnenbrille aus der rechteckigen Fassung mit
dunklen Gläsern, geworfene Schatten halb so dunkel. Vierte Runde: Kristall statt Plüsch (Glas mit Brechung und
Dispersion vor einer unsichtbaren Studiokulisse), Seitenlichter gegen den dunklen Streifen beim Drehen, leichte
Perspektive mit kleinem Grundwinkel, Blick (`look()`, Blicksprünge in Ruhe), Sonnengläser passgenau. Fünfte Runde: Ruhe
wie die dots ohne festen Winkel, Reaktionen (`react()`), Klick-Spange, Glanzpunkte. Sechste Runde: Farben der dots,
Sonnenbrille im Stil der Wayfarer (eine Fassung für beide Gläser, Nieten); dann die Kugel als sechste Form; dann Filz
und Pompón (nur 3D); dann fünf Augenformen und drei weitere Brillen (nur 3D); dann (06.12.2026) der neue Standard (Kugel,
Filz, Koralle, runde Brille, große Augen), Augen «Wimpern» und «Lässig», die Architektenbrille, «Rund dunkel» statt
«Lennon», Sonnengläser ohne Glanzstreifen, Bügel und Flor ohne Schatten. Neu gebaut:
SHA-256 `794f08b574c55c2aa9dbe932b7c7f717e4d6e6f629416b7cb3faa54f57c9027d`. Der Test `tests/office-avatar-3d.test.mjs` hält
die Prüfsumme fest; wer neu baut, trägt die neue dort ein. Laden im Office: `office-avatar-3d.js?v=11`.

Lizenz von Three.js (MIT): `app/office-avatar-3d.LICENSE.txt`; der Kopf steht auch im gebauten Skript.

Die bearbeitbaren Blender-Dateien (`*.blend`, mit Zubehör und vier Augenstellungen) und das Skript, mit dem Dot die
Modelle gebaut hat, liegen in Dots Paket «TBA_Office_Avatar_3D_Integracion» (bei Gari), nicht im Repository.

## Farben abgleichen

Unser Licht ist auf weiße Körper eingestellt und hellt Farben auf. `grundfarbe` in `runtime.mjs` ist darum so gewählt, dass
die Vorderseite eines Würfels in Porzellan (oberhalb der Augen, 176 px, Gerätepixel 2) den Ton aus `palette` zeigt. So
abgeglichen (05.12.2026): je Farbe zeichnen, den Mittelwert messen, die Grundfarbe linear um Ziel/gemessen verschieben,
neun Runden; die größte Abweichung danach 16 von 255 (Himmelblau und Blau im Rotkanal, der nicht unter null kann).
Gips, Emaille und Marmor nehmen dieselbe Grundfarbe und zeigen sie mit ihrem eigenen Glanz; Kristall nimmt den Ton aus
`palette` als Tönung des Glases. In den Bildern (ohne 3D) liegt der Ton als Fläche unter dem weißen Körper, der ihn
multipliziert (`app/office-avatar.css`).

## Kugel

Die Kugel (Gari, 05.12.2026: «me gustaría que hicieras la esfera») hat kein eigenes Blender-Modell von Dot; beides ist
aus dem Ikosaeder abgeleitet und lässt sich neu erzeugen.

- **Modell:** `python3 scripts/avatar-3d/kugel.py app/avatar/blanca-live/icosahedron.glb app/avatar/blanca-live/sphere.glb 0.95`
  (nur numpy). Der Körper wird eine UV-Kugel (64 × 48, Radius 0,95 um die Mitte des Ikosaeders, Normalen exakt); das
  Zubehör rückt um den Unterschied zwischen Kugel und Ikosaeder in seiner Richtung mit, so dass sein Abstand zur
  Oberfläche bleibt: Augen, Ring, Bommel, Monokelkette und Muscheln starr (die Augen auf die Kugel ausgerichtet), der
  Kopfbügel um einen festen Abstand, Brillen, Mütze und Clip Punkt für Punkt mit neuen Normalen. Teile und Gruppen
  (`part_*`) bleiben, Knotentransformationen sind in die Geometrie eingerechnet.
- **Bilder ohne 3D:** `python -I scripts/avatar-3d/kugel-bilder.py <render_v3.py> <Avatarstudio_blanco_ojos_negros.blend>
  <arbeitsordner> app/avatar/blanca-v3` mit Blender 4.3 als Python-Modul (`pip install bpy==4.3.0 "numpy<2" pillow`
  unter Python 3.11). Rezept und Szene stammen aus Dots Paket (siehe oben) und sind fremder Code: vorher lesen; die Szene
  wird ohne ihre eingebetteten Skripte geöffnet. Das Rezept bleibt, wie es ist (Licht, Kamera, Materialien, Fell aus
  24 000 Fasern); dazu kommt eine sechste Form aus der Ikosaeder-Szene mit glatter Ikosphäre (Radius 0,95), Zubehör aus
  der Form berechnet wie beim Dodekaeder und runden Augen wie beim Ikosaeder. Gerahmt wie die anderen Formen: alle 17
  Ebenen zusammen (Alpha > 8) mittig auf 160/160, längste Seite 305,5 px, WebP Qualität 92 mit verlustfreiem Alpha. Mit
  Blender 4.3.0 auf zwei Kernen rund eine Minute; zweimal gerendert, byte-gleich.
- **Fellbild des Pompón:** `python -I scripts/avatar-3d/kugel-bilder.py pompon <render_v3.py> <…blend> <arbeitsordner>
  app/avatar/blanca-live` rendert dieselbe Kugel nur in «felt» mit 1024 px und schneidet sie auf 512 × 512 zu
  (halbe Bildbreite = 1,0666 Einheiten, `POMPON_HALB` in `runtime.mjs`).
