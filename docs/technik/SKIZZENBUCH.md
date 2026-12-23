# Skizzenbuch: Technik

Für die, die das Office bauen. Die Anleitung für das Team ist `docs/SKIZZENBUCH.md`.

**Dateien**
- `skizzenbuch.html` mit `skizzenbuch.js` (Übersicht, Papierkorb, Weg in eine Skizze) und `skizzenbuch.css`.
- `skizzen-kern.js`: rechnen ohne DOM (auch in Node): Punkte packen, Schritte anwenden und umkehren, Radieren, Formen erkennen, Maßstab.
- `skizzen-malen.js`: malt eine Skizze auf ein Canvas; `maler()` malt in Scheiben, damit der Stift auch bei tausend Strichen nicht wartet.
- `skizzen-tafel.js`: die Zeichenfläche (Stift, Finger, Maus, Zoom, Auswahl), ohne Datenbank und Knöpfe.
- `skizzen-tisch.js`: die offene Skizze mit Stiften, Blättern, Maßstab, Menüs; `ganz` lässt den Rahmen der App über das ganze Fenster wachsen.
- `skizzen-unterlage.js` (Fotos, PDF, Nachschärfen), `skizzen-auswahl.js` (Pläne und Dateien wählen), `skizzen-schablonen.js`, `skizzen-ausgabe.js` (PDF, Bild, Entstehung), `skizzen-speicher.js` (sichern).
- `skizzen-laden.js` lädt dasselbe auf einer anderen Seite nach (Leitidee). Liste und Fassungen wie in `skizzenbuch.html`; der Test vergleicht beide.

**Eine Skizze ist eine Folge von Schritten**
- Gespeichert wird nie ein Bild, sondern jeder Schritt: `['+',ding]`, `['-',id]`, `['~',id,{…}]`, `['b',{…}]` (Blatt), `['x',id]`, `['s',{…}]` (Papier, Maßstab). Rückgängig ist ein neuer Schritt.
- Maße in Millimetern auf dem Papier. Ein Strich ist ein kurzer Text (`packe`, rund vier Zeichen je Punkt); Versetztes bekommt eine Matrix (`m`) statt neuer Punkte.
- Es gilt je Eigenschaft der Schritt mit der höheren Nummer (`nr`). Eigenes ohne Nummer gilt vorerst als zuletzt; was währenddessen Fremdes ankommt, wartet (`wartet`) bis `bestaetigt()`.
- Wie hoch ein Ding liegt, trägt es selbst (`z`), eins über allem, was beim Zeichnen da war.

**Daten**
- `office_skizzen`: eine Zeile je Skizze, entweder `project_id` (Projektteam) oder `eigen` (nur die Person, auch kein Admin). `vorschau` ist ein kleines JPEG für die Übersicht, `merkmale` nennt Striche, Blätter, Maßstab, Pläne und Dateien, `lesetext` den geschriebenen Text für die Suche.
- `office_skizze_schritte`: nur anfügen. `kennung` vergibt das Gerät; derselbe Stapel kommt nie doppelt an (`on conflict do nothing`).
- Stapel gehen nach knapp einer Sekunde hinaus und liegen bis zur Bestätigung in IndexedDB (`tba-skizzen`), neue Unterlagen ebenso. Fremdes kommt über Realtime, sonst alle 25 Sekunden und beim Zurückkommen.
- Unterlagen einer Projektskizze sind Dateien des Desktops (Ordner «Skizzen», `metadata.skizzen`), die einer eigenen liegen unter `<Person>/personal/skizzen/…`.

**PDF**
- `skizzen-ausgabe.js` gibt `skizzen-malen.js` eine Zeichenfläche, die PDF schreibt (`pdfFlaeche`): Striche als Flächen, das Korn des Bleistifts als Kachel. Der Plan darunter ist die eingebettete Originalseite (pdf-lib, erst beim Ausgeben geladen, mit Prüfsumme), auch bei gedrehten Seiten.

**Tests:** `tests/office-skizzen.test.mjs`, `tests/browser/office-skizzen.chromium.mjs`, `tests/sql/office-skizzen-acceptance.sql`.
