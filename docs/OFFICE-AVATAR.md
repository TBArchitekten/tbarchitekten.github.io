# Avatar des Assistenten (Serie Blanca v3)

Stand 05.12.2026 (am selben Tag nach Garis Blick auf dem iPhone angepasst: schwebend, ohne Kachel, größer). Entwurf von Gari mit Dot («Avatarstudio · Serie Blanca v3», HTML-Studie und Referenzblatt), am 05.12.2026 von Gari zum Einbau freigegeben. Die Studie war Vorlage für Gestaltung und Verhalten, nicht für den Code.

## Was die Person sieht

- **Im Chat:**
  - Am Desktop steht der Avatar in 40 px vor dem Namen im Kopf des Chat-Panels.
  - Auf dem Telefon (Gari, 05.12.2026: «debería de aparecer flotando en medio siempre») schwebt er mittig über dem Chat, in 72 px, mit dem Namen in einer Kapsel darunter. Er bleibt beim Scrollen stehen; der Verlauf blendet darunter weich aus, wie in Dots Entwurf.
  - Keine graue Kachel; ein weicher Schatten hält den weißen Körper auf Weiß lesbar.
  - Der Name ist der eigene des Assistenten (`assistant_name`, sonst «KI-Assistent»); kein Name steht fest im Code.
- **In «Mein Assistent» → «Aussehen»** (gleich nach dem Namen): große Vorschau, dieselbe Darstellung in 40 px, dazu die Wahl:
  - Form: Tetraeder, Würfel, Oktaeder, Dodekaeder, Ikosaeder.
  - Oberfläche: Gips matt, Porzellan seidenmatt, Mineral porös, Filz, Emaille glänzend.
  - Brille: keine, rechteckig, rund, Opal, Monokel (eine auf einmal).
  - Zubehör: Baskenmütze oder Kopfhörer (eins von beiden, mit Hinweis beim Wechsel), Ring und Clip unabhängig dazu, auch mit Brille.
  - «Geste testen» (Lächeln), «Standard», «Speichern».
- **Keine Farbwahl:** Körper und Zubehör weiß, nur die Augen schwarz. Kein Bart.
- **Standard** für alle, die noch nichts gewählt haben: Würfel in Porzellan, rechteckige Brille.

## Bewegung

- Auf dem Telefon schwebt der Avatar ruhig: 7 Sekunden auf und ab, mit einer kleinen Neigung; der Name bleibt stehen.
- Ruhiger Blick, alle 5 bis 8 Sekunden ein kurzes Blinzeln (nicht bei verdeckter Seite).
- Das Lächeln gibt es nur mit «Geste testen» im Editor. Im Chat hängt kein Ausdruck an Zuhören oder anderen Zuständen des Assistenten.
- Mit `prefers-reduced-motion: reduce`: kein Blinzeln, kein Schweben; «Geste testen» schaltet das Lächeln ruhig an und aus.

## Technik

- **Bilder:** 85 WebP-Ebenen in `app/avatar/blanca-v3/`, 5 Körper × 17 Ebenen (5 Oberflächen, Augen `eye0` bis `eye3`, 4 Brillen, Baskenmütze, Kopfhörer, Ring, Clip). Jede Ebene ist 320 × 320 und je Körper fest gerahmt. Das Zubehör ist schon an den Körper angepasst, zum Beispiel die angehobene Mütze auf dem Würfel. Zusammen etwa 480 KB; ein Avatar lädt 3 bis 6 Ebenen.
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
  - `tests/office-avatar.test.mjs`: Kern, 85 Dateien, Speicherort.
  - `tests/browser/office-avatar.chromium.mjs`: Kopf und Telefon, alle 25 Kombinationen, Zubehör, Tastatur, Speichern, Neuladen, zwei Personen, reduzierte Bewegung, fehlende Bilder. Mit `AVATAR_FOTOS=<Ordner>` entstehen auch die Bilder für einen Bericht.

## Offen: Ansicht von vorn

Die Renderings der v3 zeigen jeden Körper leicht von oben, die Augen schauen daher etwas nach unten. Gari möchte ihn von vorn (05.12.2026). Das geht nur mit neuen Renderings aus Dots Blender-Szene (gleiche 85 Ebenen, Kamera auf Augenhöhe; optional fünf Drehwinkel je Ebene für ein langsames Umschauen). Mit einer 2D-Drehung der vorhandenen Bilder lässt sich der Blickwinkel nicht ändern.
