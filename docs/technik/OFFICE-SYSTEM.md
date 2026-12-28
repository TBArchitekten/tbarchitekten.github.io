# So arbeitet das Office: Technik

Für die, die das Office bauen. Die Anleitung für das Team ist `docs/OFFICE-SYSTEM.md`.

Betrieb. Zeiten in Winterzeit.

- **Mitteilungen**, jede Minute. **Aufräumen**, täglich 4:17 bis 4:29: Fehlerprotokoll nach 30 Tagen; Projekt-Ereignisse bleiben, nach 180 Tagen ohne die Person. Wissenspflege höchstens 400.000 Tokens in 24 Stunden für alle Projekte.
- **Budget der KI** (`_office/ki-budget.mjs`): Was im Hintergrund liest, hört auf, wenn sein Geld für den Kalendermonat ausgegeben ist: Baurecht 3 $ (und 0,50 $ in 24 Stunden), Wissenspflege 3 $, Projekt-Check 1 $. Gerechnet wird aus `office_ki_verbrauch` mit den Preisen der Seite «Kosten» (Test hält beide gleich); ein unbekanntes Modell zählt wie das teuerste. Was jemand öffnet, fragt oder hochlädt, prüft das Budget nicht. Eine neue Arbeit im Hintergrund bekommt dort ihre Zeile.
- **Anfragen an OpenAI** (`_office/ki-anfrage.mjs`): Seit GPT-5.6 merkt sich OpenAI ungefragt jede Eingabe für eine halbe Stunde und berechnet das mit dem 1,25-Fachen. Was etwas einmal liest (Datei, Haus, Seite, Skizze), schickt deshalb `auftragUndInhalt(auftrag, inhalt)`: Gemerkt wird nur der Auftrag. Gespräche und Werkzeuge mit mehreren Schritten bleiben beim Merken von selbst, dort kommt der ganze Anfang wieder. `details.gemerkt` in `office_ki_verbrauch` hält fest, wie viel gemerkt wurde; «Kosten» und das Budget rechnen den Aufschlag mit.
- **Geplante Aufgaben in Claude:** montags 7:21 Projektübersicht der Woche; Baupreisindex am 12. Januar, April, Juli und Oktober; Office-Prüfung Mo, Mi, Fr 6:23; Codeprüfung Di und Fr 4:47; Radar montags 6:52; Quellen-Wächter am 3. jedes Monats.
- Bauablauf-Ansicht: `bauablauf.html`. Der Assistent läuft mit dem Motor aus Window.
- **Anleitungen:** Reihenfolge, Namen und Ids stehen in `anleitungen.json`; die Technik zu jeder Anleitung in `docs/technik/` unter demselben Namen. Handbuch und Assistent lesen sie nicht.
