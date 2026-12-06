# Avatar des Assistenten (Serie Blanca v3)

Stand 05.12.2026 (am selben Tag nach Garis Blick auf dem iPhone angepasst: schwebend, ohne Kachel, größer). Entwurf von Gari mit Dot («Avatarstudio · Serie Blanca v3», HTML-Studie und Referenzblatt), am 05.12.2026 von Gari zum Einbau freigegeben. Die Studie war Vorlage für Gestaltung und Verhalten, nicht für den Code.

## Was die Person sieht

- **Im Chat:**
  - Am Desktop steht der Avatar in 40 px vor dem Namen im Kopf des Chat-Panels.
  - Auf dem Telefon (Gari, 05.12.2026: «debería de aparecer flotando en medio siempre») schwebt er mittig über dem Chat, in 72 px, mit dem Namen in einer Kapsel darunter. Er bleibt beim Scrollen stehen; der Verlauf blendet darunter weich aus, wie in Dots Entwurf.
  - Keine graue Kachel; ein weicher Schatten hält den weißen Körper auf Weiß lesbar.
  - Der Name ist der eigene des Assistenten (`assistant_name`, sonst «KI-Assistent»); kein Name steht fest im Code.
  - Ein Tippen auf den Avatar (am Desktop im Kopf des Chats, auf dem Telefon die schwebende Zeile) öffnet «Mein
    Assistent» (seit 06.12.2026).
- **In «Mein Assistent»** (seit 06.12.2026): oben nur der Name des Assistenten («Wie soll dein Assistent heißen?»).
  Spitzname und «Wie soll dein Assistent dich nennen?» gibt es im Office nicht mehr: der Assistent nennt jede Person
  bei ihrem Namen. Dann «Aussehen»: große Vorschau, dieselbe Darstellung in 40 px, dazu die Wahl von Form, Oberfläche,
  Farbe, Augen, Brille und Zubehör (Baskenmütze oder Kopfhörer, Ring und Clip unabhängig dazu; Einzelheiten in den
  Runden unten), «Geste testen» und «Standard». **Ein einziges «Speichern»** steht immer sichtbar am Ende des Panels
  und speichert Name, Aussehen und Regeln zusammen.
- **Farbe:** Weiß und die neun Farben der dots (seit der sechsten Runde). Die Farbe des Avatars ist auch die
  Akzentfarbe des Office (Cursor, Hauptknöpfe, Fokusring; Weiß = Blau). Kein Bart.
- **Standard** für alle, die noch nichts gewählt haben (seit 06.12.2026): Kugel in Filz, Koralle, runde Brille, große
  Augen; ohne 3D das Bild der Kugel in «Filz» mit runder Brille. Wer schon gespeichert hat, behält das eigene Aussehen;
  ältere Einträge ohne Farbe oder Augen bleiben weiß mit Punktaugen.

## Bewegung

- Auf dem Telefon schwebt der Avatar ruhig: 7 Sekunden auf und ab, mit einer kleinen Neigung; der Name bleibt stehen.
- Ruhiger Blick, alle 5 bis 8 Sekunden ein kurzes Blinzeln (nicht bei verdeckter Seite).
- Das Lächeln gibt es nur mit «Geste testen» im Editor. Im Chat hängt kein Ausdruck an Zuhören oder anderen Zuständen des Assistenten.
- Mit `prefers-reduced-motion: reduce`: kein Blinzeln, kein Schweben; «Geste testen» schaltet das Lächeln ruhig an und aus.

## Technik

- **Bilder:** 102 WebP-Ebenen in `app/avatar/blanca-v3/`, 6 Körper × 17 Ebenen (5 Oberflächen, Augen `eye0` bis `eye3`, 4 Brillen, Baskenmütze, Kopfhörer, Ring, Clip). Jede Ebene ist 320 × 320 und je Körper fest gerahmt. Das Zubehör ist schon an den Körper angepasst, zum Beispiel die angehobene Mütze auf dem Würfel. Zusammen etwa 480 KB; ein Avatar lädt 3 bis 6 Ebenen.
- **Zusammensetzung:** übereinander gelegte Bilder, in der Reihenfolge des Entwurfs: Oberfläche, Ring, Kopf, Clip, Augen, Brille (`ebenen()` in `app/office-avatar.js`). Kein WebGL, kein Blender, keine fremde Bibliothek.
- **Speichern:** pro Person in `isabella_preferences`, `preference_key = 'assistant_avatar'`, Wert `{v:1, form, oberflaeche, brille, kopf, ring, clip}`. Das ist getrennt von Rechten, Projektdaten und Arbeitsweise. Der Motor liest diesen Schlüssel nicht.
- **Zwischenspeicher:** `localStorage` (`minds-assistant-avatar`) nur für den ersten Blick, immer mit der Person, der er gehört. Der Server entscheidet.
- **Einbindung:**
  - Jedes Element mit `data-assistant-avatar` bekommt den Avatar.
  - `app/dashboard.js` setzt einen solchen Platzhalter in den Kopf des Chat-Panels.
  - `office-avatar.js` legt die Zeile über dem Chat an.
  - Den Editor ruft `office-personal.js` auf, die Quelle dafür liegt in Window (gari01234/minds#374).
- **Fehler:** Lädt der Körper nicht, verschwindet der Avatar; lädt eine andere Ebene nicht, nur diese Ebene. Chat und Panel bleiben unverändert.
- **Tests:**
  - `tests/office-avatar.test.mjs`: Kern, 102 Dateien, Speicherort.
  - `tests/browser/office-avatar.chromium.mjs`: Kopf und Telefon, alle 30 Kombinationen, Zubehör, Tastatur, Speichern, Neuladen, zwei Personen, reduzierte Bewegung, fehlende Bilder. Mit `AVATAR_FOTOS=<Ordner>` entstehen auch die Bilder für einen Bericht.

## 3D-Ansicht (seit 06.12.2026 für alle)

Dot hat statt neuer Renderings echte 3D-Modelle geliefert («Serie Blanca 3D»): je Form ein GLB aus Blender mit allen
Zubehörteilen und vier Augenstellungen (die Kugel ist aus dem Ikosaeder abgeleitet, siehe sechste Runde), gezeichnet in WebGL 2 mit Kamera auf Augenhöhe, also **von vorn**, und mit einer
ruhigen eigenen Bewegung (leichtes Wiegen und Schweben). Im Editor lässt sich der Avatar drehen («Drehen», Pfeiltasten,
Ziehen) und mit «Blick zurücksetzen» wieder nach vorn stellen.

- **Für alle** (Gari, 06.12.2026: «quita ya la opción de 3D-Ansichten testen y ponlo ahora ya para todos en 3D»): kein
  Schalter mehr. Nur `minds-avatar-3d = '0'` im localStorage des Browsers schaltet 3D ab (für Tests und Fehlersuche, ohne
  Knopf). Vom 05. bis 06.12.2026 war 3D ein Test je Gerät («3D-Ansicht testen», `minds-avatar-3d = '1'`). Das
  gespeicherte Aussehen (`assistant_avatar` v1) bleibt, wie es ist.
- **Laden:** `office-avatar.js` lädt `office-avatar-3d.js` bei Bedarf und für jede Form nur ihr Modell
  (`app/avatar/blanca-live/<form>.glb`, je etwa 0,5 MB). Die Bilder bleiben darunter liegen, bis das erste WebGL-Bild
  steht, und sind der Rückfall, wenn WebGL fehlt, der Kontext verloren geht oder ein Modell nicht lädt. Ein Renderer je
  Seite; außerhalb des Bildschirms, bei verdeckter Seite und bei reduzierter Bewegung wird nicht laufend gezeichnet
  (sonst etwa 20 Bilder je Sekunde; die Bewegung verschiebt weniger als einen halben Bildpunkt je Bild, mehr Bilder sähe
  man nicht). Die CSS-Bewegung über dem Chat entfällt, solange das Modell sich selbst bewegt.
- **Geprüft:** `app/office-avatar-3d.js` ist byte-gleich mit dem Nachbau aus `scripts/avatar-3d/runtime.mjs` mit Three.js
  0.180.0 und esbuild 0.25.11 (Prüfsumme im Test); der Renderer lädt nur die eigenen Modelle, nichts von außen. Die
  Modelle haben keine Texturen und keine externen Verweise. Lizenz von Three.js: `app/office-avatar-3d.LICENSE.txt`.
  In Dots Anpassung blieben «Drehen» und «Blick zurücksetzen» beim ersten Laden verborgen (`[data-avatar-3d-control]`
  statt `[data-avatar3d-control]`); behoben.
- **Was auffällt (Vergleich 05.12.):** Von vorn und in Ruhe wirkt der Würfel wie eine Fläche, und die weiße Brille ist
  auf dem weißen Körper kaum zu sehen; in 40 und 72 px stärker als in der Vorschau. In Bewegung gewinnt das Modell. Ob
  es so die Bilder ersetzt, entscheidet Gari am iPhone; Vorschlag an Dot, falls nicht: perspektivische Kamera mit leichtem
  Winkel in Ruhe (auf Augenhöhe) und mehr Kontrast an Brille und Kanten.
- **Feinschliff (Gari, 05.12.2026: «va muy bien», Filz «más peludo», Zubehör schwarz, «el arete Gold», mehr Qualität):**
  Brillen, Baskenmütze und Kopfhörer schwarz; Ring und Clip in Gold (der Clip ist Schmuck wie der Ring; schwarz las er
  sich als Braue). Filz mit Fell aus 32 Schalen um den Körper (Büschel und einzelne Haare, innen dunkler, Spitzen leicht
  hängend); das Fell schreibt keine Tiefe und wird vor Augen und Zubehör gezeichnet, damit es sie nie verdeckt. Weiß
  bleibt weiß (Tonwerte «Khronos PBR Neutral» statt ACES), weichere Schatten, bis zu dreifache Gerätepixel. Die Bilder
  der v3 haben weißes Zubehör: solange das Modell lädt, zeigen sie nur Körper und Augen; nur wenn es scheitert, stehen
  sie mit allem Zubehör als Rückfall da.
- **Zweite Runde (Gari, 05.12.2026: Filz «no funciona … intenta uno que sea como peludo», Mineral → «un tipo de Mármol
  (Blanco también)», Kopfhörer «les falta estilo … todos negro», beim Wechseln blitzen die alten Renderings auf):**
  - *Fell, dritte Fassung:* bis zu 48 Schalen, je Zelle ein Haar mit eigener Länge, Neigung und Büschelung, weiche
    Spitzen (Alpha zu Abdeckung), unten dunkler; reinweiß mit Glanz (Sheen). Es zeichnet etwa eine Schale je Bildpunkt
    Haarlänge (Kopf des Chats 12, Editor rund 27, groß bis 48): gleiches Bild, rund halbe Last. Filz bleibt die teuerste
    Oberfläche (in Software-WebGL gut zwanzigmal Porzellan); auf Telefon und Rechner mit Grafik kein Problem.
  - *Marmor statt «Mineral porös»* (gleicher Schlüssel `stone`, nur in der 3D-Ansicht so benannt): fast weiß, feine graue
    Adern aus Rauschen im Modellraum, polierter Klarlack. Die Bilder der v3 zeigen weiter das Mineral; darum heißen Knopf
    und Beschreibung nur bei eingeschalteter 3D-Ansicht «Marmor».
  - *Kopfhörer ganz schwarz:* Bügel glänzend, Muscheln seidenmatt, Deckel spiegelnd mit etwas Metall, Gelenke als dunkles
    Metall, Polster samtig; Muscheln und Polster etwas größer.
  - *Kein Aufblitzen:* steht schon ein 3D-Bild, bleibt es beim Wechseln stehen, bis das neue Modell gezeichnet ist; die
    Bilder der v3 kommen nur noch beim ersten Laden und als Rückfall. Die Vorschaubilder der Knöpfe (Form, Oberfläche)
    kommen bei eingeschalteter 3D-Ansicht aus dem Modell (`TBA_AVATAR_3D.bild`, nur der Körper); dafür lädt der Editor
    alle Modelle einmal (seit der Kugel sechs, zusammen etwa 3,2 MB), der Kopf des Chats weiter nur das gewählte.
- **Dritte Runde (Gari, 05.12.2026, 13:33, am iPhone):** «El Filz lamentablemente no funciona … otro truco para que
  parezca peluche», runde Brille an manchen Formen oval, «lentes oscuros como los de Dot», der Schatten hinter Brille und
  Zubehör «muy fuerte/oscura».
  - *Plüsch statt Fell:* Am iPhone wurde das Fell zu Rauschen (Haare von ein, zwei Bildpunkten flimmern, Alpha zu
    Abdeckung zitterte), und die Form ging verloren. Jetzt ein samtiger Körper mit geglätteten Normalen (Kanten wie
    gepolstert, Glanz an den Rändern) und ein kurzer, weicher Flor aus 16 Schalen, dessen Deckung mit dem Blickwinkel
    wächst: von vorn unsichtbar, an der Silhouette dicht. Augen und Zubehör werden danach gezeichnet (im
    Durchsichtig-Durchgang, Deckkraft 1). In der 3D-Ansicht heißt «Filz» «Plüsch»; die Bilder der v3 bleiben Filz.
  - *Runde Brille:* In Dots Modellen ist sie nur am Ikosaeder ein Kreis, sonst eine Ellipse (Breite zu Höhe 1,16 am
    Tetraeder, 1,27 an Würfel, Oktaeder und Dodekaeder). Beim Laden rückt jeder Punkt der Fassung auf den Kreis gleicher
    Fläche; Strichstärke und Steg bleiben. Die Bilder der v3 sind davon nicht betroffen.
  - *Sonnenbrille* (`brille: 'sonne'`, nur in der 3D-Ansicht wählbar): die rechteckige Fassung, 1,2-fach (am Tetraeder
    1,08), mit fast schwarzen, spiegelnden Gläsern und zwei schrägen Glanzstreifen; die Augen dahinter werden nicht
    gezeichnet. Ohne 3D zeigt das Bild die rechteckige Fassung der v3 (dort ist alles Zubehör weiß). Gespeichert wird der
    Wert wie jeder andere in `assistant_avatar`.
  - *Schatten:* geworfene Schatten (Brille, Zubehör, Mütze) halb so dunkel (`shadow.intensity` 0,45).
- **Vierte Runde (Gari, 05.12.2026, 14:29):** Plüsch «tampoco funcionó, cambiemos de material, ¿se puede un cristal?»;
  unter den Sonnengläsern ein zweites schwarzes Volumen (am Würfel); hinter den Avataren «aún … una sombra oscura,
  quítala»; die Vorschläge «pruébalas».
  - *Kristall statt Plüsch* (Schlüssel `felt`, in 3D «Kristall»): Glas mit Brechung (ior 1,52), Dispersion und einem
    Hauch Eisblau in der Tiefe; Glas wirft und empfängt keine Schatten. three.js bricht im Glas ein Zwischenbild der
    deckenden Teile; damit der Kristall nicht leeres Weiß bricht, steht im Zwischenbild eine Studiokulisse (oben hell,
    unten grau, zwei Lichtstreifen), die im eigentlichen Bild nie zu sehen ist. Augen und Zubehör kommen nicht ins
    Zwischenbild (sonst erschienen sie im Kristall vielfach gespiegelt). Fell und Plüsch sind entfernt.
  - *Sonnengläser passgenau:* Die Fassung des Würfels hat Punkte nur in den Ecken; die Glasform kommt jetzt aus Strahlen
    gegen die Kanten der Fassung statt aus Punkten, die Gläser ragen nicht mehr heraus.
  - *Kein dunkler Streifen dahinter:* Seitenlichter links und rechts und ein Licht von unten hellen die Flächen auf, die
    beim Drehen erscheinen; der CSS-Schatten hinter dem 3D-Bild ist weg.
  - *Leichte Perspektive* (18°) mit kleinem Grundwinkel (rund 9°): die Körper zeigen Tiefe; «Blick zurücksetzen» führt
    dorthin zurück.
  - *Blick:* in Ruhe ab und zu ein kurzer Blick zur Seite; beim Schreiben schaut der Avatar zur Eingabe, während der
    Assistent arbeitet nach oben, mit der Antwort kurz zu dir. Das Modul hat dafür `look(x,y)`; die Augen rücken um
    höchstens 0,034 × 0,026 Einheiten. Bei reduzierter Bewegung bleiben die Augen ruhig.
- **Fünfte Runde (Gari, 05.12.2026, 16:30):** «agrega las dos reacciones al estilo dots»; Wayfarer, neuer Clip (in Gold
  «parece una aureola») und weicher Schatten «quizá si lo haces tú»; der Avatar stehe «siempre en un ángulo … a veces
  más de frente, a veces más hacia el otro lado».
  - *Ruhe wie bei den dots:* ein Kreis von 6 s hebt, dreht, neigt und nickt den Körper ein wenig; darüber wandert die
    Drehung ohne festen Takt (17 s und 29 s überlagert, höchstens rund 15°): mal frontal, mal zur einen, mal zur
    anderen Seite. Der Grundwinkel ist weg. Die Augen gleichen die Drehung aus und suchen den Betrachter. Die ruhige
    Bewegung bleibt bei 20 Bildern je Sekunde.
  - *Zwei Reaktionen* (`react('freude')`, `react('nicken')`): Freude (2,3 s: ducken, abspringen, in der Luft kippen,
    landen, nachfedern; gestaucht über dem Boden des Körpers, das Volumen bleibt) beim Wählen einer Form, sobald sie
    steht, beim Speichern und mit «Geste testen»; Nicken (0,9 s, zweimal), wenn die Antwort da ist. Nicht bei
    reduzierter Bewegung und nicht in ruhenden Ansichten (Chatzeile im Editor).
  - *Blinzeln* etwa alle 3–4 s, manchmal zweimal kurz hintereinander (vorher alle 5–8 s).
  - *Wayfarer* aus eigener Geometrie: je Glas eine Fassung in D-Form (oben fast gerade, außen hochgezogen), Gläser fast
    schwarz mit Glanzstreifen, kurze Bügel, Steg nur wo die Fassungen nicht aneinanderstoßen. Maße aus der
    rechteckigen Fassung jeder Form.
  - *Clip als Klick-Spange:* verjüngt, mit Ausschnitt, etwas steiler; satiniertes Gold (die flache Spange spiegelte
    sonst das Dunkle hinter der Kamera und wirkte oliv). In Lage und Richtung von Dots Clip.
  - *Glanzpunkte* in den offenen Augen (ein kleiner heller Punkt oben links je Auge; beim Blinzeln weg).
  - *Weicher Studio-Verlauf* auf Keramik und Marmor (oben links etwas heller, unten rechts etwas dunkler) statt eines
    gebackenen Schattens aus Blender: Blender gibt es in dieser Umgebung nicht, und Umgebungsverdeckung bringt an
    konvexen Körpern wenig.
- **Sechste Runde (Gari, 05.12.2026, 19:07):** «Excelente trabajo, ha mejorado muchísimo la calidad y el movimiento!!»;
  die Sonnenbrille «al estilo Ray-Ban» (mit Foto), «Agrega los colores de Dots y después vemos si los ajustamos».
  - *Farben:* Weiß (Standard) und die neun Töne der dots aus Garis Bildschirmfotos (Rosa, Orchidee, Violett, Blau,
    Himmelblau, Türkis, Limette, Gelb, Koralle), im Editor als runde Felder unter «Form». In 3D färbt das Modell den
    Körper (Grundfarbe so abgeglichen, dass die Vorderseite den Ton zeigt, `scripts/avatar-3d/README.md`), Kristall wird
    getönt; in den Bildern liegt der Ton unter dem weißen Körper, der ihn multipliziert (Licht und Schatten bleiben).
    Gespeichert als `farbe`; was vorher gespeichert wurde, bleibt weiß.
  - *Sonnenbrille im Stil der Wayfarer:* trapezförmige Gläser (oben breit und fast gerade, außen schräg, unten rund),
    eine Fassung für beide Gläser ohne Naht am Steg, oben am dicksten, Flügel mit je zwei Nieten, Nasenausschnitt,
    dunkelgraue Gläser mit Glanzstreifen; etwas größer als zuvor. Keine Marke.
  - *Kugel* («me gustaría que hicieras la esfera»), sechster Körper im Editor nach dem Ikosaeder, in allen Oberflächen,
    Farben und mit allem Zubehör.
    - 3D: `app/avatar/blanca-live/sphere.glb`, aus dem Ikosaeder abgeleitet (`scripts/avatar-3d/kugel.py`): Körper eine
      glatte Kugel mit Radius 0,95; das Zubehör rückt um den Unterschied zur Oberfläche mit (kleine Teile starr, Brillen,
      Mütze und Clip Punkt für Punkt, der Kopfbügel glatt). Größe und Höhe wie beim Ikosaeder.
    - Bilder (ohne 3D): 17 Ebenen `app/avatar/blanca-v3/sphere-*.webp`, mit Dots Rezept der v3 in Blender gerendert
      (Blender 4.3 als Python-Modul, `scripts/avatar-3d/kugel-bilder.py`): gleiches Licht, gleiche Kamera, Zubehör aus der
      Form berechnet wie beim Dodekaeder, Filz mit echten Fasern; gerahmt wie die anderen (alle Ebenen zusammen mittig,
      längste Seite 305,5 von 320 px). Die Ebenen der fünf anderen Formen bleiben unverändert.
    - Im Editor stehen die sechs Formen in einer Reihe, auf dem Telefon in zwei Reihen zu drei.
- **Siebte Runde (05.12.2026, Gari: «sí prueba el pompón. Prueba el Filz también, si no funciona lo quitamos»):** zwei
  Oberflächen nur in 3D; ohne 3D zeigen beide das Bild «Filz» der v3.
  - *Pompón* (nur an der Kugel): das Fell aus Blender (Dots Rezept, 24 000 Fasern, `app/avatar/blanca-live/pompon.webp`,
    `scripts/avatar-3d/kugel-bilder.py pompon`) als Bild, das immer zur Kamera schaut, in der Farbe des Avatars. Eine
    Kugel sieht von jeder Seite gleich aus, und das Licht steht zur Kamera fest; so gibt es Fell ohne Flimmern. Der
    Körper schreibt nur Tiefe, damit Augen und Zubehör richtig davor oder dahinter liegen. Wechselt man die Form, wird
    aus Pompón Filz.
  - *Filz* (jede Form): ganz matt mit weichem hellem Rand, Fasern aus einer kachelbaren Textur mit Mipmaps (dreifach
    projiziert, am Körper fest) und sechs Schalen kurzer Flor, dicht nur am Umriss. Der Unterschied zu Fell und Plüsch der
    zweiten und dritten Runde: dort war das Rauschen je Bildpunkt gerechnet (mit Alpha zu Abdeckung) und flimmerte am
    iPhone; eine Textur mit Mipmaps mittelt sich bei kleinen Größen von selbst.
  - Kristall bleibt, wie er ist (Schlüssel «felt»).
- **Achte Runde (05.12.2026, Gari: «¿te animas a probar distintos tipos de ojos? ¿Y de lentes?»):** nach den dots, nur in
  3D; ohne 3D zeigen die Bilder die bisherigen Augen und die nächste Brille (Pilot rechteckig, Lennon und Retro rund).
  - *Augen* (neue Gruppe im Editor, Feld `augen`): Punkte (wie bisher), groß mit zweitem kleinem Glanzpunkt, hoch, klein,
    müde (halb geschlossen; Blinzeln schließt ganz). Jede Seite wird um ihre eigene Mitte gestreckt; Blinzeln, Blick und
    Freude bleiben, wie sie sind.
  - *Brillen:* Pilot (ein Steg über beiden Gläsern, Gläser oben gerade und unten rund, dunkel), Lennon (runde dunkle Gläser
    in dünnem Metall), Retro (runde Fassung aus bernsteinbraunem Acetat, getönte Gläser, die Augen bleiben sichtbar). Hinter
    dunklen Gläsern (Wayfarer, Pilot, Lennon) keine Augen.
- **Neunte Runde (06.12.2026, Gari 06:48 bis 07:19):**
  - *3D für alle* und *ein Speichern*, *nur der Name*, *Tippen auf den Avatar*: siehe oben. Die Felder für Spitzname
    und Anrede kommen aus der Window-Datei `office-personal.js`; das Office blendet sie aus und speichert nur `{name}`.
    Gespeichert hatte sie niemand (nur lesend geprüft, 06.12.2026). In Window gibt es sie noch.
  - *Standard:* Kugel in Filz, Koralle, runde Brille, große Augen (zuerst die müden Augen von Garis Bildschirmfoto,
    07:18: «Quería los ojos grandes como estándar»). Weil die Farbe des Avatars die Akzentfarbe ist, sind Cursor,
    Hauptknöpfe und Fokusring für alle ohne eigene Wahl koralle statt blau.
  - *Augen:* «Wimpern» (drei feine Striche oben außen an jedem Auge) und «Lässig» (nach den «T T»-Augen der dots: ein
    gerades Lid über einer halben Pupille, ohne Glanzpunkt).
  - *Brillen:* «Lennon» heißt «Rund dunkel» (Schlüssel `rundsonne`; ein gespeichertes `lennon` fällt auf den Standard
    zurück). Neu «Architekt» (nach der Brille von Le Corbusier): kräftige runde schwarze Fassung, klare Gläser; ohne 3D
    das Bild der runden Brille. Sonnengläser ohne Glanzstreifen (Gari, 07:19); Retro- und Klarglas behalten sie.
  - *Schatten:* Die Bügel werfen keinen Schatten mehr (auf der Kugel lag er als dunkler Streifen), der Flor des Filzes
    auch nicht (der Schattenpass zeichnete sonst die sechs Schalen als volle Kugeln).
  - *Panel:* Felder und Knöpfe von «Mein Assistent» sehen im Office aus wie die übrigen Formulare (vorher
    Browser-Standard, die Datei aus Window bringt keine Gestaltung mit); die Leiste mit «Speichern» deckt auch den
    unteren Rand des Fensters ab.
  - *Leistung:* Im Software-Zeichnen (SwiftShader, wie in den Tests und auf Rechnern ohne Grafikbeschleunigung, etwa
    in manchen Remote-Desktop-Sitzungen) schafft die Kugel in Filz mit Brille etwa 9 Bilder je Sekunde, Porzellan 60;
    auf Geräten mit Grafikkarte ist das kein Unterschied. Fehlt WebGL ganz, zeigt das Office die Bilder.
- **Nachtrag 06.12.2026 (Gari, 12:15: «primero me aparece por un milisegundo una imagen estática del avatar y después ya
  se cambia al 3D»):** Solange Modul und Modell laden, bleibt der Platz leer; das 3D-Bild blendet in 0,22 s ein. Erst
  nach 2,5 s ohne 3D-Bild (`data-avatar-langsam`) zeigen Körper und Augen den Avatar; scheitert das Modell oder fehlt
  WebGL, sind die Bilder wie bisher der Rückfall.
- **Nicht im Repository:** die bearbeitbaren Blender-Dateien und Dots Bauskript (in Dots Paket bei Gari).
- Tests: `tests/office-avatar-3d.test.mjs`, `tests/browser/office-avatar-3d.chromium.mjs` (WebGL 2 in Software).
