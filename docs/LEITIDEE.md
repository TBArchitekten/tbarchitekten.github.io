# Leitidee · der Satz, der das Haus trägt, und sein Notizbuch

Seit 22.12.2026. Work → Projekt → **Leitidee**, gleich nach dem Panorama. Der Leitsatz steht auch unter dem Namen des Projekts im Panorama.

## Leitsatz und Sätze

- Oben steht **ein Satz**: Was muss dieses Haus können? Er kommt vom Projektbeginn oder wird hier geschrieben.
- Darunter **drei bis fünf Sätze, an denen man sie erkennt**. Jeder lässt sich durch Hinsehen prüfen: «Von der Haustür sieht man durch das Haus bis zum Wasser», zu sehen im Grundriss EG. Ein Satz wie «hochwertig und zeitlos» hilft nicht, denn niemand kann ihn im Plan zeigen.
- Alles speichert sich von selbst. Frühere Fassungen bleiben erhalten. Schreiben zwei zugleich, führt das Office beides zusammen und sagt es.

## Notizbuch

- **Notiz**, **Bild**, **Skizze**, **Referenz** (Haus, Ort, Architekt, Link, was daran gefällt) und **Theorie** (ein Gedanke, seine Quelle, was er für dieses Haus heißt).
- Bilder auf die Seite ziehen, mit Strg+V einfügen oder am Telefon aufnehmen. Sie liegen als Dateien im Ordner «Leitidee» auf dem Desktop des Projekts.
- **Skizze** öffnet ein leeres Blatt zum Zeichnen, mit Stift, Finger oder Maus. «Darauf zeichnen» legt Transparentpapier über ein Bild, zum Beispiel über einen Grundriss.
- «Gehört zu» verbindet einen Eintrag mit einem Satz; danach lässt sich filtern.
- **Aus anderen Projekten …** übernimmt Referenzen, Theorie und Bilder aus Projekten, in deren Team man ist, als Kopie.

## Ist sie noch da?

Das Office urteilt nicht. Es zeigt die Sätze und fragt je Satz: **Ja**, **Schwächer** oder **Nicht mehr**, auf Wunsch mit einem Satz dazu, was passiert ist.

- **Bevor der Entwurf das Büro verlässt** (Präsentation, Stand oder Unterlagen an den Auftraggeber, Endstand): In den fünf Arbeitstagen davor steht die Frage unter «Braucht Sie», höchstens alle drei Wochen. Vor einem Auftaktgespräch oder vor Grundlagen für die Fachplaner fragt es nicht.
- **Neben einer Entscheidung:** in der Entscheidungsvorlage und in den Details einer Entscheidung.
- **Vor dem Sparen:** in der Kostenberechnung, Ansicht «Übersicht». Liegt sie über der Vorgabe, steht der Streifen offen da.

Neben jedem Satz zeigen Punkte die Antworten, die älteste links: gefüllt ist da, halb ist schwächer, leer ist nicht mehr da. Was jemand dazu schreibt, steht auch im Projektwissen.

## Wer sie sieht

Projektteam, Projektleitung und Admins. Die Bauherrschaft sieht sie nicht. Der Assistent kennt Leitsatz, Sätze, die letzte Prüfung und die jüngsten Einträge des Notizbuchs.

## Drucken

«Drucken» macht daraus ein Blatt A4 mit Leitsatz, Sätzen und Bildern.

## Technik

- `leitidee.html` mit `leitidee.js` (Seite), `leitidee-skizze.js` (Zeichnen), `leitidee-streifen.js` (Prüfblatt und Streifen in anderen Werkzeugen), `leitidee-kern.js` (rechnen, ohne DOM und Netz).
- Daten: `office_leitideen` (Satz und Sätze, mit Verlauf), `office_leitidee_eintraege` (Notizbuch; entfernte Einträge bleiben archiviert), `office_leitidee_pruefungen` (Antworten, unveränderlich).
- Die Frage unter «Braucht Sie» stellt `projekt-check-kern.js` (`leitidee:`, `zeigtEntwurf`). Die Wissenspflege überspringt den Ordner «Leitidee».
