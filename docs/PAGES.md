# Pages

Pages ist die Seite des Projekts für **Bauherrschaft und Fachplanung**: Pläne, Termine, Entscheidungen, Dokumente und Bilder an einem Ort, immer im freigegebenen Stand. Sie liest aus dem Office, nichts wird doppelt gepflegt. Bauherrschaft und Fachplanung sehen nur, was das Büro freigibt.

Im Office öffnet sie der Reiter **Work → Pages**. Von außen: `https://tbarchitekten.github.io/pages/`.

## Eine Seite anlegen und pflegen

1. **Work → Pages → «Seite anlegen»**, wenn das Projekt noch keine hat. Der Kontakt des Büros steht gleich darin.
2. **«Bearbeiten»** zeigt an jedem Stück die Schalter: veröffentlicht, Bauherrschaft, Fachplanung. Unter «Seite bearbeiten» lassen sich ganze Bereiche ein- und ausschalten.
3. **«Ansicht: Bauherrschaft»** und **«Ansicht: Fachplanung»** zeigen die Seite genau so, wie die anderen sie sehen. Vor dem ersten Zugang einmal ansehen.

Ändern darf die Projektleitung (oder ein Admin), das Team liest.

## Zugänge

Unter **«Zugänge»**: Name, E-Mail und Rolle (Bauherrschaft oder Fachplanung), je Person ein eigener.

- Pages zeigt das Startpasswort **einmal**, zusammen mit einem Text zum Weitergeben. Das Office verschickt keine E-Mail.
- Beim ersten Anmelden legt die Person ihr eigenes Passwort fest. Vergessen? «Neues Startpasswort».
- «Entfernen» schließt den Zugang zu diesem Projekt sofort.

Am iPhone lässt sich Pages wie eine App ablegen: Safari → Teilen → «Zum Home-Bildschirm».

## Was wo herkommt

- **Start:** eine Galerie aus Film und Visualisierungen. Welche Bilder, sagt «Startbilder wählen».
- **Pläne:** Üblich ist der Weg über den **Austausch**: Wer dort einen Stand ausgibt, legt den Planstand in Pages gleich mit an. Für Präsentationen geht es auch direkt: PDF hineinziehen, je Plan eine Datei, benannt wie im Plankopf. Eine Tabelle zeigt vorher, was eine neue Fassung wird und was ein neuer Plan. Einen fehlenden Index erfindet Pages nicht. Ein Stand ist Präsentation, Vorabzug (VA01, VA02 …) oder Freigabe (a, b, c …). Zwei Fassungen lassen sich übereinanderlegen.
- **Termine:** aus dem Terminplan des Projekts. Die Bauherrschaft sieht Meilensteine und was sie und den Bau betrifft, die Fachplanung auch die Planung. Notizen, Verantwortliche und Puffer bleiben im Büro.
- **Dokumente, Bilder, Filme:** aus dem Desktop, Ordner «Pages». PDFs öffnen auf der Seite.
- **Verlauf:** «Vorschläge aus dem Office» nennt Planstände und Entscheidungen, die noch fehlen; nur Angehaktes kommt hinein.
- **Kosten:** nur, wenn eingeschaltet, und nur freigegebene Stände: aus der Kostenberechnung («Aus der Kostenberechnung») oder als PDF. Was in Arbeit ist, erscheint nie. Ein Stand, den die Bauherrschaft hier sieht, gilt in der Kostenberechnung als abgegeben.

## Entscheidungen

Zuerst eingeschaltet von der Projektleitung, nur für die Bauherrschaft:

- Sie sieht, was in der Entscheidungsliste «vorgelegt» ist: Frage, Varianten mit Mehr- oder Minderkosten, unsere Empfehlung, bis wann.
- Sie wählt eine Variante und kann etwas dazu schreiben. Das ist ihre Wahl, noch keine Entscheidung: In der Liste steht «Bauherr wählt B am …», und die Projektleitung trägt die Entscheidung ein.
- Ändert das Büro danach Produkt oder Preis, gilt die frühere Wahl nicht mehr, und die Bauherrschaft wird neu gefragt.
- Eigener Schalter: **wie lange eine Entscheidung warten kann.** Dann steht dort in Worten, was sich verschiebt, wenn sie später kommt.

## Fragen

Zuerst eingeschaltet, nur für die Bauherrschaft:

- **Ihre Frage an uns** wird eine offene Klärung und eine Karte in «Braucht Sie». Die Projektleitung antwortet in Pages.
- **Wir fragen:** Eine Klärung, für die die Bauherrschaft zuständig ist, stellt die Projektleitung ihr hier. Den Text liest sie vorher noch einmal; in der Liste ist er für das Büro geschrieben. Die Antwort steht danach bei der Klärung.

## Planlauf der Fachplanung

Zuerst eingeschaltet, ab LPH 3, nur für die Fachplanung:

- **«Das brauchen wir»** zeigt jeder Disziplin ihren Umfang und den Tag, aus der Liste «Eingang» und dem Terminplan.
- **«Bitte prüfen»**: Stimmt der neueste Stand mit ihrer Planung überein, oder gibt es einen Vorbehalt?
- **Dateien schicken** (PDF, DWG, IFC, ZIP). Sie warten im **Austausch**, bis jemand sie ansieht und übernimmt (`docs/AUSTAUSCH.md`).

## Gut zu wissen

- Jede Datei öffnet über einen Link, der nach zehn Minuten verfällt. Wann jemand mit einem Zugang etwas geöffnet hat, sieht die Projektleitung.
- Bauherrschaft und Fachplanung sehen einander nicht: Die Entscheidungen, Fragen und Kosten der einen sieht die andere nie.
- Pages zeigt, es entscheidet nicht. Entschieden, geklärt und festgelegt wird im Office.
- Noch nicht: der Bauablauf und ein Modell zum Drehen (IFC).

## Technik

Aufbau, Regeln und Verlauf stehen in `docs/PAGES-TECHNIK.md`. Seite `pages/`, Zugang von außen `supabase/functions/pages-tuer/`, Konten `hub/supabase/functions/hub-office/`, Tabellen `office_pages_*`; Tests `tests/office-pages.test.mjs`, `tests/browser/office-pages.chromium.mjs`.
