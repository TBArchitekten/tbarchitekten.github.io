# TBA Office · Bitácora de cambios

Una entrada por cambio, **la más nueva arriba**. Cada agente (ChatGPT, Claude u otro) o Gari añade la suya en el mismo PR del cambio. Lo que *es* el sistema ahora se describe en `docs/ESTADO.md`; aquí queda *qué pasó y qué quedó pendiente*.

## Plantilla (copiar y llenar)
```
### AAAA-MM-DD · Título corto · Autor (ChatGPT / Claude / Gari)
- Qué cambió y por qué:
- Archivos:
- Base de datos: migración `…` — aplicada en Supabase: sí / no (cómo)
- Deploy de funciones: ninguno / `nombre` (cómo)
- Cómo se probó:
- Quedó pendiente o sin probar:
- Riesgos o decisiones que necesitan a Gari:
- PR: #92
```

---

### 2026-12-23 · Der Vergabeterminplan folgt dem Bauzeitenplan; Karten je Vergabe · Claude
- Qué cambió y por qué: Edgar Martínez, 23.12.2026, 07:13: «Empieza con todo lo que puedas hacer tú»; vorbereitet für den ersten echten Durchgang der LPH 6 und 7 im Januar. Offen aus der eigenen Liste: Änderte sich der Bauzeitenplan, sagte der Vergabeterminplan nur, dass etwas anders ist; Karten der LPH 6 und 7 gab es nur als Muster.
  - **Nachziehen:** Die Leiste sagt jetzt, welche Vergaben eine Änderung betrifft. «Ansehen …» zeigt je Vergabe Bedarf, Entscheidung, Versand und Auftrag, bisher und neu; «Übernehmen» schreibt es. Was noch nicht begonnen hat, rückt zusammen mit; was bei den Bietern oder vergeben ist, bleibt. In die Vergangenheit rückt nichts: Reicht die Zeit nicht, steht es da. War der Plan freigegeben, bleibt der bisherige Stand als Basisplan. Ein neuer Text im Bauzeitenplan löst nichts mehr aus.
  - **Braucht Sie:** Die Projektleitung bekommt die Karte «Der Bauzeitenplan hat sich geändert: … Vergaben brauchen neue Termine», bis jemand sie übernimmt. Eine Vergabe, die ihre Termine aus dem Plan hat, sagt, wenn dort inzwischen andere stehen.
  - **Karten je Vergabe:** Planner → «Aus der Bibliothek …» → «LPH 6 und 7 · Vergabe». Man wählt, welche Vergaben dran sind; je Vergabe entstehen fünf Karten, vom Leistungsverzeichnis bis zum Auftrag, mit allen Prüfpunkten und den Terminen des Vergabeterminplans. Drei Wochen bevor die nächste beginnt, sagt es «Braucht Sie».
  - Dabei gefunden und berichtigt: Der Vergleich der Bauzeit in zwei Terminplänen (heute früh, #414) hätte ab vier verschiedenen Tagen nicht gespeichert werden können, und seine Karte wäre nach der Korrektur stehen geblieben. Der nächtliche Musterabgleich ließ Vorschläge für Karten der LPH 1 und 2 still fallen. In beiden Fällen war in keinem Projekt etwas betroffen.
  - Eine Vergabe von Anfang bis Ende an einem erfundenen Projekt durchgespielt (Terminplan, Karten, LV, zwei Angebote, Entscheidung, Auftrag) und drei Dinge gerichtet: Eine Verschiebung im Bauzeitenplan ergab zwei Karten für dieselbe Sache. Wer gleich nach einer Eingabe die App wechselte, konnte die letzte Eingabe verlieren; LV, Kostenberechnung, Kostenvergleich und Terminplan speichern jetzt in diesem Moment. Der Assistent im Terminplan antwortete bei Plänen mit mehr als 160 Vorgängen nicht (jeder Vergabeterminplan hat mehr); er bekommt sie jetzt in Kurzform.
- Archivos: `vergabe.js` (nachziehen), `terminplan-vergabe.js`, `terminplan.html`, `lv.{js,html}`, `kostenberechnung.{js,html}`, `kostenvergleich.{js,html}`; `terminplan-schritte.js` und seine Kopie, `supabase/functions/office-terminplan-ai/core.mjs`; `projekt-check-kern.js` und seine Kopie, `app/braucht-sie.js`, `supabase/functions/_office/{projekt-check,muster-abgleich}.mjs`, `supabase/functions/office-projekt-check/{index.ts,vergabe.js}`; `app/planner-bibliothek.js`, `app/planner-bibliothek-dialog.js`, `app/office-projects.js`; Seiten mit neuen Fassungen; Tests `tests/office-{vergabeterminplan,projekt-check,planner-bibliothek,muster-abgleich,kostenberechnung,kostenvergleich,lv,work-reiter}.test.mjs`, `tests/browser/office-{vergabeterminplan,braucht-sie,planner-bibliothek,lv-projekt}.chromium.mjs`, `tests/sql/office-muster-abgleich-acceptance.sql`; `vergabe-hilfe.html`, `docs/{VERGABETERMINPLAN-MUSTER-HINWEISE,PLANNER-KARTEN,LPH67-AUFGABENBIBLIOTHEK,BRAUCHT-SIE,OFFICE-SYSTEM,ESTADO,BITACORA}.md`.
- Base de datos: migración `20261223150000_office_muster_abgleich_lph2.sql` (eine Funktion neu gefasst, keine Daten) — aplicada en Supabase: noch nicht; nach dem Merge.
- Deploy de funciones: `office-projekt-check`, `office-muster-abgleich` und `office-terminplan-ai` nach dem Merge; steht im nächsten Eintrag.
- Cómo se probó: `node --test`; hat noch nichts begonnen, stehen nach dem Nachziehen Vorgang für Vorgang dieselben Termine da wie in einem neu angelegten Plan, bei drei verschobenen Baubeginnen; mitten im Ablauf mit vergebenen und versandten Einheiten; Browser am Rechner und am Telefon; Abnahme des Musterabgleichs; der ganze Ablauf mit den echten Seiten, dem echten Schema und dem nächtlichen Lauf (Karte erscheint, geht nach dem Übernehmen von selbst; die Termine der Vergabe und ihrer fünf Karten folgen; Auftrag als X86 mit der gewählten Ausführung).
- Quedó pendiente o sin probar: ein echter Vergabeterminplan; der erste entsteht mit dem Piloten. Der Assistent mit einem großen Plan und der echten KI.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- Nachtrag: #425 ist seit dem 23.12., 11:49 in main und veröffentlicht. `office-werkzeug-lesen` und die fünf Funktionen des Motors sind ausgeliefert (antworten ohne Anmeldung mit 401).
- PR: (siehe Merge)

---

### 2026-12-23 · Grund- und Wahlpositionen; der Assistent nennt dieselbe Reihenfolge wie der Preisspiegel; eigene Aufgaben · Claude
- Qué cambió y por qué: Edgar Martínez, 23.12.2026, 07:13: «Empieza con todo lo que puedas hacer tú». Für den ersten echten Durchgang der LPH 6 und 7 im Januar fehlte, was private Leistungsverzeichnisse oft haben: dieselbe Leistung in zwei Ausführungen. Bisher las das Office beide als gewöhnliche Positionen und zählte beide zur Summe.
  - **Grund- und Wahlpositionen:** «+ Wahlposition» legt eine andere Ausführung an. In jeder Gruppe zählt eine, zuerst die Grundposition. Der Preisspiegel zeigt, was die andere bei jedem Bieter mehr oder weniger kostet und wer damit das günstigste Angebot hätte; dort wählt man. Summen, Rang, Kostenkontrolle, Kostenvergleich, Vergabevorschlag, Entscheidungsliste und Auftrags-LV rechnen damit.
  - **GAEB:** Gruppen werden gelesen und geschrieben, im Auftrag mit der Wahl; «nicht angeboten» im Angebot wird erkannt. Der Export aller Muster ist gegen die amtlichen Schemata GAEB DA XML 3.3 geprüft und gültig.
  - **Der Assistent und die Angebote:** Er nannte die Reihenfolge nach der Summe in der Datei. Ein Angebot, dem Preise fehlen, stand damit vorn, weil es billiger aussah. Jetzt rechnet er mit demselben Kern wie der Preisspiegel; ein unvollständiges Angebot hat keinen Rang.
  - **Eigene Aufgaben** (Motor, aus Window gari01234/minds#391): Der Assistent spricht mit jeder Person von den Aufgaben, die ihr zugewiesen sind, und von den selbst angelegten ohne Zuständige, wie «Heute». Bisher ging es danach, wer die Aufgabe angelegt hatte: Wer eine bekam, hörte nichts davon; wer sie verteilte, wurde erinnert.
- Archivos: `lv-kern.js`, `preisspiegel-kern.js` (mit `wertung`, bisher in `vergabe-dokumente.js`) und ihre Kopien in `supabase/functions/office-werkzeug-lesen/`, `vergabe-{stand,bruecken,dokumente}.js`, `lv.{js,css,html}`, `vergabe-hilfe.html`; `supabase/functions/_office/werkzeug-lesen.mjs`, `supabase/functions/office-werkzeug-lesen/index.ts`; aus Window `supabase/functions/_shared/{own-tasks,isabella-presence,live-context}.mjs`, `supabase/functions/isabella-{chat,heartbeat,live-session,routine-runner}/index.ts` und die Manifeste; Tests `tests/office-lv-wahl.test.mjs` (neu), `tests/office-{lv,work-reiter,werkzeug-lesen}.test.mjs`, `tests/romy-engine-parity.test.mjs`, `tests/local/office-{projektbeginn,werkzeug-lesen}.local.mjs`, `tests/sql/office-werkzeug-lesen-fixtures.sql`, `tests/browser/office-lv-projekt.chromium.mjs`; `docs/{LV-WERKZEUG,OFFICE-SYSTEM,ESTADO,BITACORA}.md`.
- Base de datos: keine Migration.
- Deploy de funciones: `office-werkzeug-lesen` und die fünf des Motors, die eigene Aufgaben lesen, nach dem Merge; steht im nächsten Eintrag.
- Cómo se probó: `node --test`; die Summenformel im Excel mit LibreOffice nachgerechnet; Browser (Wahlposition anlegen, im Preisspiegel wählen, nur lesen); eigene Aufgaben gegen das echte Schema mit echten Sitzungen und mit dem Dienst.
- Quedó pendiente o sin probar: ein LV mit Wahlpositionen in einem fremden AVA-Programm; Zuschlagspositionen liest das Office weiter nicht und sagt es.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- Nachtrag: #424 ist seit dem 23.12., 11:21 in main und veröffentlicht. Die Migration `20261223130000_office_pages_planlauf` ist seit 11:22 angewendet und mit den echten Rollen geprüft (zurückgerollt); `pages-tuer` und `office-werkzeug-lesen` sind ausgeliefert (antworten ohne Anmeldung mit 401). Eingeschaltet ist der Planlauf in keinem Projekt.
- PR: #425

---

### 2026-12-23 · Pages: Planlauf der Fachplanung · Claude
- Qué cambió y por qué: Edgar Martínez, 17.12.2026, zum Konzept von Pages: «Planlauf … en Pages: sí, pero solo a partir de la LPH 3»; 23.12.2026: «Empieza con todo lo que puedas hacer tú». Bisher kam alles von der Fachplanung per E-Mail, und niemand außerhalb wusste, ob es angekommen ist und ob etwas fehlt.
  - **Die Fachplanung liefert in Pages** (eigener Schalter, aus): Sie sieht, was wir von ihr brauchen und bis wann (aus der Liste «Eingang», der Tag folgt dem Terminplan), legt ihre Dateien ab und sieht danach, dass sie da sind, wann sie eingetragen wurden und was noch fehlt. Jede Disziplin sieht nur ihre.
  - **Rückmeldung zum Planstand:** «stimmt überein» oder «Vorbehalt» mit Text und Dateien. Sie kommt mit einem Klick in die Zeile ihrer Disziplin.
  - **Im Büro** wartet es im Austausch und als Karte in «Braucht Sie» mit Mitteilung an die Projektleitung. «Ansehen» macht daraus denselben Eingang wie aus einer E-Mail: Plankopf, Vergleich, Lage auf unserem Grundriss, Antwort. Nach dem, was schon wartet, fragt der Austausch nicht mehr nach. Vorher liegen die Dateien nicht im Desktop, und keine KI liest sie.
  - Reißt die Verbindung ab, auf der einen oder der anderen Seite, geht es mit demselben Beitrag weiter; nichts kommt doppelt an.
  - Im Überblick `docs/OFFICE-SYSTEM.md` stand noch, dass es Fragen der Bauherrschaft nicht gibt; seit #421 gibt es sie.
- Archivos: `pages/{pages.js,pages.css,index.html}`, `supabase/functions/pages-tuer/{logik.mjs,index.ts}`, `austausch-eingang.js`, `austausch.{js,html}`, `supabase/functions/_office/werkzeug-lesen.mjs`; Tests `tests/sql/office-pages-planlauf-acceptance.sql` (neu, mit Schritt in `verify.yml`), `tests/office-{pages,werkzeug-lesen}.test.mjs`, `tests/browser/office-{pages,austausch-eingang}.chromium.mjs`; `docs/{PAGES,AUSTAUSCH,OFFICE-SYSTEM,ESTADO}.md`.
- Base de datos: migración `20261223130000_office_pages_planlauf.sql` (eine Tabelle mit RLS, fünf Funktionen; nichts Bestehendes ändert sich) — aplicada en Supabase: noch nicht; nach dem Merge.
- Deploy de funciones: `pages-tuer` und `office-werkzeug-lesen` nach dem Merge; steht im nächsten Eintrag.
- Cómo se probó: `node --test`; Abnahme mit den echten Rollen (Dienst, Team, fremd, ohne Anmeldung); Browser für Pages (Büro und Fachplanung, am Telefon, abgebrochenes Hochladen) und Austausch (Holen reißt ab, Vorbehalt, Verwerfen, jemand war schneller); an einem erfundenen Projekt vom Einschalten bis zum Eintragen durchgespielt, mit der echten Tür, dem echten Schema und den echten Seiten auf dem eigenen Rechner; `deno check`.
- Quedó pendiente o sin probar: ein echter Zugang der Fachplanung mit echten Dateien; eingeschaltet ist in keinem Projekt etwas.
- Riesgos o decisiones que necesitan a Gari: ninguno; der Schalter steht unter «Seite bearbeiten».
- Nachtrag: #422 und #423 sind seit dem 23.12., 10:21 und 10:42 in main und veröffentlicht. Die Migration `20261223113000_office_leitfaden_warum` ist seit 10:43 angewendet, der Leitfaden bleibt aus. Neun Funktionen des Motors sind ausgeliefert (antworten ohne Anmeldung mit 401). Was der Assistent sich über eine Person merkt, ist seitdem für alle aus, bis sie es selbst einschaltet; für Edgar Martínez ist es wie bisher an.
- PR: #424

---

### 2026-12-23 · LV ordnen und füllen; vom Entschluss bis zum Einbau; Persönliches nur mit Ja · Claude
- Qué cambió y por qué: Edgar Martínez, 23.12.2026, 07:13: «Empieza con todo lo que puedas hacer tú»; 07:19: «Concuerdo con lo que tú propones así que hazlo así».
  - **LV bearbeiten:** Titel und Positionen lassen sich am Griff verschieben, auch in einen anderen Titel, mit der Maus, dem Finger oder den Pfeiltasten; «+ Untertitel». Nummeriert wird nur, wo sich etwas geändert hat. Ist das LV bei den Bietern (Versand vorbei oder ein Angebot da), bleibt jede Ordnungszahl.
  - **«Positionen übernehmen …»:** aus der Kostenberechnung des Projekts mit Menge und Einheitspreis, vorgewählt nach Gewerk oder Kostengruppe; aus einem LV des Büros oder einem Muster-LV nur die Texte, denn Menge und Preis gehören zu jenem Projekt. Notizen der Kostenberechnung bleiben im Büro.
  - **Bauherren-Ansicht:** je Entscheidung der Weg bis zum Einbau (Vergabe und Werkplanung, Fertigung und Lieferung), aus den Verknüpfungen des Bauzeitenplans gelesen, mit dem Stand aus der Entscheidungsliste. Am Telefon sind die Grafiken jetzt lesbar.
  - Dabei gefunden: Eine schon vergebene Vergabe bekam beim Anlegen des Bauzeitenplans den Status «Erledigt», den der Terminplan nicht kennt; jetzt «Abgeschlossen». Ein erledigter Vorgang stand in der Bauherren-Ansicht rot, wenn sein Tag vorbei war. In gespeicherten Plänen kam der falsche Status nicht vor.
  - **Persönliches nur mit Ja:** Der Assistent liest nachts die Gespräche eines Menschen nur noch einmal durch, wenn er es selbst einschaltet («Mein Assistent» → «… darf sich Persönliches merken»), und nur, was danach gesagt wurde. Bisher war das für alle an.
  - **Leitfaden** «Was darf ins TBA Office?» mit dem Abschnitt «Warum das erlaubt ist». Er bleibt ausgeschaltet; niemand hatte ihn bestätigt, also liest ihn niemand zweimal.
- Archivos: `vergabe-stand.js`, `vergabe-bruecken.js`, `lv.{js,css,html}`; `bauablauf.{js,html}`, `bauzeit.js`, `terminplan.html`, `app/office-projects.js`; `app/office-leitfaden.js`, `app/office-avatar.css`, `app/index.html`; aus Window (gari01234/minds#390) `app/office-personal.js`, `supabase/functions/_shared/{assistant-profile,isabella-dream}.mjs` und die beiden Manifeste; Tests `tests/office-{vergabe-stand,vergabe-bruecken,bauzeitenplan,leitfaden}.test.mjs`, `tests/browser/office-{lv-projekt,bauzeitenplan,leitfaden,kontaktzeiten}.chromium.mjs`, Versionsnummern; `vergabe-hilfe.html`, `terminplan-hilfe.html`, `docs/{LV-WERKZEUG,BAUZEITENPLAN-MUSTER-HINWEISE,OFFICE-SYSTEM,ESTADO}.md`.
- Base de datos: migración `20261223113000_office_leitfaden_warum.sql` (setzt den Stand des Leitfadens, eine Zeile) — aplicada en Supabase: noch nicht; nach dem Merge.
- Deploy de funciones: `isabella-dream` und die anderen, die `assistant-profile.mjs` laden, nach dem Merge; steht im nächsten Eintrag.
- Cómo se probó: `node --test`; Browser für LV (Ziehen, Tasten, Untertitel, Übernehmen, nach dem Versand), Bauherren-Ansicht (Rechner und iPhone), Leitfaden und «Mein Assistent»; ein geordnetes LV als GAEB geschrieben und wieder gelesen; die Ansicht an einem echten Bauzeitenplan angesehen, nicht im Repository.
- Quedó pendiente o sin probar: Ziehen auf einem echten iPad; ein geordnetes LV in einem fremden AVA-Programm.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- Nachtrag: #422 ist seit dem 23.12., 10:21 in main und veröffentlicht. Die Migration `20261223110000_office_besprechung_kickoff` ist seit 10:22 angewendet, `office-besprechung-ai` ausgeliefert (antwortet ohne Anmeldung mit 401). Im Entwurf eines Bauzeitenplans hing an der Entscheidung über die Sanitärobjekte nichts; sie ist jetzt mit der Prüfung der Montagepläne verknüpft, ohne dass sich ein Termin ändert (nur Daten).
- PR: #423

---

### 2026-12-23 · Das Kick-off mit den Fachplanern schreibt sein Protokoll mit · Claude
- Qué cambió y por qué: Edgar Martínez, 23.12.2026, 07:13: «Empieza con todo lo que puedas hacer tú». Offen war, was der Projektauftakt seit heute kann, auch für das Kick-off der Fachplanung (M02).
  - **Kick-off festhalten schreibt «Kick-off Fachplanung» mit.** Teilnehmer, Ergebnis je Punkt und Rückfragen stehen von selbst im Protokoll. Je Disziplin stehen Lieferumfang, zugesagter Tag, Austauschformat, Vorabzüge und Rhythmus zum Anhaken; was so nicht in der Mitschrift steht, ist nicht angehakt.
  - **Was ein Büro zusagt, geht in die Liste «Eingang».** Daraus rechnen danach Nachfragen und Eingangsprüfung: welcher Stand, bis wann, mit welchem Umfang.
  - **Zusage gegen Terminplan:** Nennt ein Büro einen späteren Tag als der Terminplan, steht gleich dort, was sich verschiebt, solange alle am Tisch sitzen. Der Terminplan ändert sich dadurch nicht.
  - **Nachricht an die Fachplaner:** je Disziplin ein Satz, was bis wann von ihr erwartet wird.
  - Beim Durchspielen gefunden, gilt für jedes Gespräch: Wurde ein offener Punkt beantwortet, der nicht auf der Tagesordnung stand, entstand er ein zweites Mal. Die KI kennt jetzt auch die übrigen offenen Punkte und schreibt den vorhandenen fort.
- Archivos: `kickoff-kern.js` (neu), `startvermerk-kern.js` (die Regeln des Füllens gelten für beide), `austausch-besprechung.js`, `austausch.{js,css,html}`, `projektdokumente.html`, `supabase/functions/office-besprechung-ai/{core.mjs,index.ts}` (Fassung 3); Tests `tests/office-kickoff.test.mjs` (neu), `tests/office-{besprechung,startvermerk}.test.mjs`, `tests/local/office-austausch.local.mjs`, `tests/browser/office-austausch-besprechung.chromium.mjs`; `docs/{AUSTAUSCH,LISTEN-PROJEKTSTART,OFFICE-SYSTEM,ESTADO}.md`.
- Base de datos: migración `20261223110000_office_besprechung_kickoff.sql` (ersetzt `office_besprechung_festhalten`; keine Tabelle, keine Rechte) — aplicada en Supabase: noch nicht; nach dem Merge.
- Deploy de funciones: `office-besprechung-ai` nach dem Merge; steht im nächsten Eintrag.
- Cómo se probó: `node --test`; ein erfundenes Kick-off mit vier Büros gegen das echte Schema festgehalten, Protokoll, «Eingang» und Nachricht verglichen; Browser für Austausch, Listen und die Texte zum Projektstart; das PDF des Protokolls angesehen; `deno check`.
- Quedó pendiente o sin probar: das echte Modell an einem echten Kick-off.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- Nachtrag: #421 ist seit dem 23.12., 10:01 in main und veröffentlicht. Die Migrationen `20261223100000_office_pages_fragen` und `20261223101000_office_besprechung_vermerk_leer` sind seit 10:02 angewendet; `pages-tuer`, `office-werkzeug-lesen`, `office-projekt-check` und `office-dokumente-ai` sind ausgeliefert (antworten ohne Anmeldung mit 401). Frage und Antwort in beide Richtungen in der echten Datenbank mit den echten Rollen durchgespielt, in einer zurückgerollten Transaktion: Ohne den Schalter wird abgelehnt, dieselbe Frage entsteht nur einmal, eine Antwort lässt sich nicht überschreiben.
- PR: #422

---

### 2026-12-23 · Entscheidungen hängen am Terminplan; Fragen zwischen Bauherrschaft und Büro in Pages · Claude
- Qué cambió y por qué: Edgar Martínez, 23.12.2026, 07:19, zu den Vorschlägen für Pages (was danach festliegt, wie lange eine Entscheidung warten kann, Fragen in beide Richtungen): «Concuerdo con lo que tú propones así que hazlo así».
  - **Der Tag einer Entscheidung folgt dem Terminplan.** Bisher trug ihn jemand ein, und er blieb stehen, wenn der Plan sich verschob. Jetzt hängt die Entscheidung an einem Vorgang oder Meilenstein; die Liste sagt, bis wann sie warten kann und was sich danach verschiebt. Stehen im Terminplan Entscheidungen der Bauherrschaft, die in der Liste fehlen, legt ein Klick sie an.
  - **Pages, Entscheidungen:** «Was danach festliegt» steht dabei und, mit eigenem Schalter, ein Satz mit zwei Tagen («Entscheiden Sie bis …, bleibt alles wie geplant … nach dem … verschiebt sich auch «Bezug»»). Nie eine Zahl von Arbeitstagen, nie aus einem Entwurf. Der Puffer selbst bleibt im Büro.
  - **Pages, Fragen** (eigener Schalter, aus): Die Bauherrschaft fragt; daraus wird eine offene Klärung, eine Karte in «Braucht Sie» und ein Punkt im nächsten Gespräch mit ihr. Die Antwort liest sie, wenn die Projektleitung sie zeigt. Umgekehrt stellt das Büro ihr eine Klärung mit «verantwortlich: AG»; ihre Antwort steht danach bei der Klärung. «Gelöst» setzt immer das Büro.
  - **Anders als vorgeschlagen:** Eine Klärung erscheint nicht von selbst bei der Bauherrschaft, erst mit «Stellen» (auch alle auf einmal). Der Text der Liste ist für das Büro geschrieben und kann Dinge nennen, die nicht für sie sind.
  - Auf den Karten dieser Fragen fehlt «Antworten …»: Was man dort hineinschriebe, läse die Bauherrschaft nie.
  - Kopfleiste von Pages: Zuerst fallen Ort und Phase weg, dann erst die Wörter der Bereiche.
  - Ein angelegter, aber leerer Projektstartvermerk hielt das Festhalten des Projektauftakts auf; er wird jetzt gefüllt.
- Archivos: `entscheidung-termin-kern.js` (neu, dieselbe Datei in `supabase/functions/_office/`), `projektdokumente{,-kern,-export}.js`, `projektdokumente.{html,css}`, `austausch.{js,html}`, `austausch-besprechung.js`, `besprechung-kern.js`, `projekt-check-kern.js`, `app/{work,braucht-sie}.js`, `app/index.html`, `pages/{pages.js,pages.css,index.html}`, `supabase/functions/pages-tuer/{logik.mjs,index.ts}`, `supabase/functions/_office/werkzeug-lesen.mjs`, Kopien der Kerne in `office-dokumente-ai` und `office-projekt-check`; Tests `tests/office-entscheidung-termin.test.mjs`, `tests/browser/office-listen-pages.chromium.mjs`, `tests/sql/office-pages-fragen-acceptance.sql` (alle neu), `tests/office-{pages,startvermerk,werkzeug-lesen,projekt-hub}.test.mjs`, `tests/local/office-austausch.local.mjs`, `tests/browser/{office-pages,office-braucht-sie}.chromium.mjs`, Versionsnummern; `docs/{PAGES,LISTEN-PROJEKTSTART,BRAUCHT-SIE,AUSTAUSCH,OFFICE-SYSTEM,ESTADO}.md`.
- Base de datos: migraciones `20261223100000_office_pages_fragen.sql` (eine Tabelle mit RLS, fünf Funktionen; nichts Bestehendes ändert sich) y `20261223101000_office_besprechung_vermerk_leer.sql` (ersetzt `office_besprechung_festhalten`, zwei Zeilen anders) — aplicadas en Supabase: noch nicht; nach dem Merge.
- Deploy de funciones: `pages-tuer`, `office-werkzeug-lesen`, `office-projekt-check`, `office-dokumente-ai` und was dieselben Dateien lädt, nach dem Merge; steht im nächsten Eintrag.
- Cómo se probó: `node --test`; Abnahme der Fragen mit den echten Rollen (Dienst, Projektleitung, Team, fremd); Austausch und Projektbeginn mit echten Sitzungen gegen das echte Schema; Browser für Pages, Listen, Austausch, «Braucht Sie» und die App; `deno check`; der Kern an einem echten Bauzeitenplan gegengerechnet.
- Quedó pendiente o sin probar: Bauherrschaft mit einem echten Zugang; eingeschaltet ist in keinem Projekt etwas. Wer die beiden Schalter braucht, setzt sie unter «Seite bearbeiten».
- Riesgos o decisiones que necesitan a Gari: «Stellen» statt von selbst, siehe oben; ist es ihm zu viel, lässt es sich ändern.
- Nachtrag: #420 ist seit dem 23.12., 09:23 in main und veröffentlicht. Die Migration `20261223093000_office_besprechung_vermerk` ist seit 09:24 angewendet, `office-besprechung-ai` ausgeliefert (antwortet ohne Anmeldung mit 401). Der Server hat inzwischen auch die beiden anderen Bilder gelesen, die seit dem 17.12. warteten (09:10 und 09:15).
- PR: #421

---

### 2026-12-23 · Der Projektstartvermerk schreibt sich mit · Claude
- Qué cambió y por qué: Edgar Martínez, 23.12.2026, 07:19, zum Vorschlag, den Vermerk aus dem Projektauftakt entstehen zu lassen: «Concuerdo con lo que tú propones así que hazlo así». Bisher füllte ihn jemand von Hand aus, meist nach dem Gespräch und aus dem Gedächtnis.
  - **Projektauftakt festhalten schreibt ihn mit.** Gibt es ihn noch nicht, entsteht er dabei mit allen Zeilen der Bürovorlage. Runde, Ergebnisse je Punkt der Tagesordnung, nächste Schritte und offene Punkte stehen dann im Protokoll zu M00. Was zu Grundlagen, Leistungsumfang, Fachplanern, Parametern und Rollen gesagt wurde, steht vorher unter «Für den Projektstartvermerk» zum Anhaken; was so nicht in der Mitschrift steht, ist nicht angehakt.
  - **Aus den Unterlagen:** Auf der Seite des Vermerks sucht «Vorschläge holen» in den gelesenen Dateien (Vertrag, Vorentwurf, Kostenschätzung, Gutachten), was hineingehört. Es gilt nur, was wörtlich im Auszug steht, mit Datei und Seite.
  - **Vom Projektbeginn:** Kostenvorgabe, Baurecht, Auftraggeber, Neubau oder Bestand und der Stand der Fachplaner sind beim Anlegen schon eingetragen; Angenommenes nicht.
  - **Nichts geht verloren:** Leeres wird gefüllt. Was jemand eingetragen hat, bleibt, bis jemand das Neue anhakt, und halb kommt nichts hinein («angefordert» und daneben «bestätigt»). Schreibt in dem Moment ein anderer in dieselbe Zeile, rechnet die Seite einmal neu; ersetzt wird nur, was vorher zu sehen war.
  - Honorare kommen nicht in den Vermerk, auch wenn ein Vertrag sie nennt. Dateien und Ordner mit «privat», «persönlich» oder «vertraulich» im Namen liest dabei niemand.
  - `app/manifest.webmanifest` entfernt: Die App nimmt `office.webmanifest` (zugesagt in #114).
- Archivos: `startvermerk-kern.js` (neu), `austausch-besprechung.js`, `austausch.js`, `austausch.html`, `projektdokumente.{js,css,html}`, `app/work.js`, `app/index.html`, `supabase/functions/office-besprechung-ai/{core.mjs,index.ts}` (Fassung 2); Tests `tests/office-startvermerk.test.mjs` (neu), `tests/office-besprechung.test.mjs`, `tests/local/office-austausch.local.mjs`, `tests/browser/{office-austausch-besprechung,office-projektstart-texte}.chromium.mjs`, Versionsnummern; `docs/{AUSTAUSCH,LISTEN-PROJEKTSTART,OFFICE-SYSTEM,ESTADO}.md`.
- Base de datos: migración `20261223093000_office_besprechung_vermerk.sql` (ersetzt `office_besprechung_festhalten` um einen Schritt; keine Tabelle, keine Rechte) — aplicada en Supabase: noch nicht; nach dem Merge.
- Deploy de funciones: `office-besprechung-ai` nach dem Merge; steht im nächsten Eintrag.
- Cómo se probó: `node --test`; gegen das echte Schema mit echten Sitzungen angelegt, fortgeschrieben, zweimal angelegt (abgelehnt) und zugleich geschrieben (abgelehnt, dann neu gerechnet); Browser `office-austausch-besprechung`, `office-austausch`, `office-austausch-eingang`, `office-projektstart-texte`, `office-projektdokumente`, `office-mustermappe`, `office-listen-excel`, `office-app-boot`; `deno check`.
- Quedó pendiente o sin probar: das echte Modell an einem echten Auftakt und an echten Unterlagen; der erste Projektauftakt ist im Januar. Dasselbe für den Kick-off der Fachplanung (M02).
- Riesgos o decisiones que necesitan a Gari: ninguno.
- Nachtrag: #419 ist seit dem 23.12., 09:11 in main. Die Migration `20261223085500_office_datei_lesen_dienst` ist seit 09:01 angewendet; der Lauf um 09:05 las wieder, zuerst ein Bild, das seit dem 17.12. wartete.
- PR: #420

---

### 2026-12-23 · Der Server liest wieder mit: ein Fehler von heute früh · Claude
- Qué cambió y por qué: Mit der Migration `20261223081500` (heute, 08:41) brach das Lesen auf dem Server bei jedem Lauf ab: Die Funktion, die ungelesene Dateien einreiht, läuft mit den Rechten des Dienstes und fragte im Schema `private` nach der Endung; das sieht der Dienst nicht. Beim Nachsehen nach dem ersten Lauf aufgefallen. Betroffen war nur der zweite Weg; was ein Browser liest, wurde gelesen. Verloren ging nichts: Was in der Zeit hochgeladen wurde, holt der nächste Lauf nach.
  - Die Endungen stehen jetzt in der Funktion selbst; ein Test vergleicht sie mit denen des Browsers.
  - **Warum es niemand vorher sah:** Die Abnahme rief die Funktion als Eigentümer der Datenbank auf. Jetzt ruft sie sie mit der Rolle des Dienstes auf und prüft dazu jede Funktion, die nur er aufrufen darf. Ohne die Reparatur schlägt sie fehl.
- Archivos: `supabase/migrations/20261223085500_office_datei_lesen_dienst.sql` (neu), `tests/sql/office-datei-lesen-acceptance.sql`, `tests/office-datei-lesen.test.mjs`.
- Base de datos: migración `20261223085500_office_datei_lesen_dienst.sql` (ersetzt eine Funktion) — aplicada en Supabase: noch nicht; nach dem Merge.
- Deploy de funciones: ninguno.
- Cómo se probó: Abnahme mit und ohne Reparatur; die neue Fassung in der echten Datenbank mit der Rolle des Dienstes, in einer zurückgerollten Transaktion; `node --test`.
- Quedó pendiente o sin probar: der erste Lauf danach; steht im nächsten Eintrag.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- Nachtrag: #418 ist seit dem 23.12., 08:38 in main und veröffentlicht. Danach ausgeliefert: `isabella-work-ingest-runner isabella-chat office-datei-lesen office-mcp office-wissen-pflege`; jede antwortet ohne Anmeldung mit 401. Die Migrationen `20261223080000_office_rechte_und_aufbewahrung` und `20261223081500_office_datei_lesen` sind seit 08:41 angewendet. #338 (der Assistent der Kostenberechnung kennt die Preise) ist seit 08:41 in main, `office-kosten-ai` ausgeliefert. In einem Projekt sind 26 Zeilen der Planliste, die nur aus der Bürovorlage stammten, durch die echten Pläne ersetzt (nur Daten).
- PR: #419

---

### 2026-12-23 · Jede Datei wird gelesen, ganz und mit ihren Seiten; der Verlauf bleibt, nach 180 Tagen ohne Namen · Claude
- Qué cambió y por qué: Edgar Martínez, 23.12.2026, 07:39, zu einem Bericht über ungelesene Dateien: «podías cambiarlo para que siempre funcione y pueda leer todo». Ungelesen waren fünf große PDFs, drei große Bilder und ein Schnitt. Beim Nachsehen zeigte sich mehr: Der Server ließ ein Modell lesen, mit begrenzter Länge und einem verkleinerten Bild je Seite. Von einem gescannten Dokument mit 67 Seiten standen 27 da, und auf den Plänen stand bei den Maßen «unlesbar».
  - **Jetzt liest der Browser.** Wer das Office am Rechner offen hat, liest nebenbei, was in den eigenen Projekten noch niemand gelesen hat: PDF, Word, PowerPoint, E-Mails und Bilder. Der Text kommt aus der Datei selbst, vollständig und mit den echten Seitenzahlen, auch jedes Maß und jede Raumfläche eines Plans. Ein Modell sieht nur an, was keinen Text hat (Scans, Fotos), und beschreibt, was auf großen Blättern dargestellt ist. Es wartet, solange jemand tippt; am Telefon liest niemand nebenbei.
  - **Zwei Wege:** Kommt in zehn Minuten kein Browser dazu, liest der Server wie bisher, und zwar jede Größe, die er kann (die Warteschlange stellte PDFs über 20 MB zurück, obwohl der Leser sie seit dem 05.12. kann).
  - **Nachgelesen** werden die PDFs, die bisher nur ein Modell gelesen hat: Der Text der Datei tritt an diese Stelle, bei abgebrochenen Scans die ganze Lesung. Nie umgekehrt.
  - **Schrift, die nur aus Nummern besteht:** Manche PDF nennen zu einer Schrift keine Zeichen («+DXSWVWUD…H»). Folgt sie der üblichen Reihenfolge, rechnet der Leser sie zurück; sonst sieht das Modell die Seite an.
  - **Im Desktop** steht auf jeder Datei, ob sie gelesen ist oder warum nicht («Mit Kennwort geschützt», «Film, wird nicht gelesen»); «Lesen» liest sie sofort. Vorher standen dort Wörter wie «wartet auf Spezialleser».
  - **Verlauf eines Projekts** (Edgar Martínez, 07:19: einverstanden): Was sich wann geändert hat, bleibt; nach 180 Tagen verschwindet nur, wer es war. Bisher wurde alles gelöscht.
  - **Rechte an Tabellen** aufgeräumt: Die aus der ersten Zeit haben nur noch, was das Office braucht, wie alle neueren.
  - **Der Assistent blättert jetzt in allen Dateien des Projektteams.** Er fand Stellen darin, konnte aber nur in den selbst hochgeladenen weiterlesen.
  - **Motor aus Window** (gari01234/minds#387, #389 und #359): Liegt der Text aus dem Browser vor, nimmt der Server ihn und zieht nur noch die Aussagen; scheitern die, bleibt die Datei lesbar. Eine gesprochene Antwort, die nicht gespeichert ist, gilt nicht mehr als zugestellt.
- Archivos: `datei-lesen-kern.js`, `app/datei-lesen.js`, `supabase/functions/office-datei-lesen/` (neu), `app/{work,office-desktop-ops}.js`, `app/index.html`, `office-uebersicht.js`, `supabase/functions/office-mcp/office-tools.mjs`, `supabase/functions/_office/wissen-pflege.mjs`, `supabase/config.toml`; aus Window `_shared/{work-ingest-core.ts,work-lesefassung.mjs}`, `isabella-work-ingest-runner/index.ts`, `isabella-chat/index.ts`, `docs/sync-window-engine-manifest.json`; Tests `tests/office-datei-lesen.test.mjs`, `tests/browser/office-datei-lesen.chromium.mjs`, `tests/sql/office-datei-lesen-acceptance.sql`, `tests/fixtures/seiten-pdf.cjs` (neu); `docs/{OFFICE-SYSTEM,ESTADO}.md`.
- Base de datos: migraciones `20261223080000_office_rechte_und_aufbewahrung.sql` (Rechte entziehen, eine Funktion ersetzen) y `20261223081500_office_datei_lesen.sql` (eine Tabelle, fünf Funktionen, eine ersetzt) — aplicadas en Supabase: noch nicht; nach dem Merge und der Auslieferung der Funktionen, damit der Server den Text aus dem Browser schon kennt.
- Deploy de funciones: `isabella-work-ingest-runner isabella-chat office-datei-lesen office-mcp office-wissen-pflege` nach dem Merge; steht im nächsten Eintrag.
- Cómo se probó: der Leser in Chromium mit dem echten pdf.js an rund zwanzig echten Dateien im Arbeitsbereich (Pläne, Satzungen, Scans, Datenblätter, eine Präsentation mit 115 MB und 53 Seiten in 26 Sekunden; längste Stockung der Seite 0,2 Sekunden) und an erfundenen im Test; die Datenbank mit der Abnahme in einer zurückgerollten Transaktion; `node --test`, Browser `office-datei-lesen` und `office-app-boot`, `deno check` der fünf Funktionen.
- Quedó pendiente o sin probar: das echte Modell an einer Seite; der erste Lauf an einem Rechner im Büro. Die Auslieferung meldet sich im nächsten Eintrag.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- Nachtrag: #417 ist seit dem 23.12., 07:44 in main und veröffentlicht. Danach ausgeliefert: `office-projekt-check office-wissen-pflege office-werkzeug-lesen office-muster-mcp office-dokumente-ai`; jede antwortet ohne Anmeldung mit 401.
- PR: #418

---

### 2026-12-23 · Zwei Terminpläne, ein Baubeginn; Reparaturen aus der eigenen Liste · Claude
- Qué cambió y por qué: Edgar Martínez, 23.12.2026, 07:13: «Empieza con todo lo que puedas hacer tú», und 07:15: Den Terminplan eines Projekts hatte die Büroleitung ändern lassen, samt der Übersicht der Bauzeit darin; der Bauzeitenplan daneben blieb, wie er war. Eine Woche lang nannten zwei Pläne desselben Hauses verschiedene Tage, acht Wochen auseinander, und das Office sagte nichts.
  - **Der Bauzeitenplan des Projekts** folgt jetzt der Übersicht im Terminplan der Planung (nur Daten, ohne Code): dieselben Tage für Baubeginn, Rohbau, Holzbau, Fenster, «Gebäude dicht», Ausbau, Fassade, Außenanlagen, Bezug. Was die Übersicht nicht nennt, liegt dazwischen in der Reihenfolge des Musters; Vergaben und Lieferzeiten so spät wie möglich, außer wo der Terminplan sie früher braucht. Er hängt nun am Baustellenbeginn des anderen Plans statt an «Ausführungsplanung zur Ausgabe bereit» + 40 AT. Die Fassung davor liegt unter «Versionen».
  - **«Braucht Sie» merkt es künftig:** Nennen zwei Terminpläne eines Projekts für Baubeginn, Richtfest, «Gebäude dicht», Bezug oder Freianlagen Tage, die mehr als eine Woche auseinanderliegen, steht es in einer Karte, mit dem Plan, der zuletzt geändert wurde. Auch ein Entwurf zählt.
  - **Beim Anlegen** eines Bauzeitenplans ist der Baubeginn vorgewählt, wenn der Terminplan der Planung ihn schon nennt.
  - **Bauherren-Ansicht:** Die Zeile «Ausführungsplanung» endete erst mit der Bauzeit, weil die Übersicht mitgezählt wurde.
  - **Eine Abgabe konnte den Tag eines fremden Vorgangs bekommen:** Gleiche ID genügte. In einem gewachsenen Terminplan heißt dieselbe ID oft etwas anderes; jetzt muss auch der Name passen, sonst bleibt der Tag leer.
  - **PDF des Terminplans:** Beim Suchen und Kopieren standen die Namen neben den Balken doppelt («VVeerrggaabbee»). Sie liegen jetzt auf einem weißen Streifen statt mit weißem Rand.
  - **Funktionen des Servers** lasen höchstens tausend Zeilen und sagten es nicht (Projekt-Check, Wissenspflege, Werkzeuge, Muster). Noch hat keine Tabelle so viele.
  - Wer im Desktop eine Datei löscht, liest auch, wenn sie zur Leitidee oder zu einer Machbarkeit gehört. Legen zwei zugleich den Ordner «Aus dem Chat» an, ist es derselbe.
- Archivos: `projekt-check-kern.js` und `projektdokumente-kern.js` mit ihren Kopien in den Funktionen, `bauablauf.js`, `terminplan.html`, `app/{office-projects,office-desktop-ops,office-nachrichten}.js`, `supabase/functions/_office/alle.mjs` (neu), `_office/{projekt-check,wissen-pflege,werkzeug-lesen}.mjs`, `office-muster-mcp/office-muster.mjs`, Versionsnummern in den Seiten, Tests, `docs/{BRAUCHT-SIE,BAUZEITENPLAN-MUSTER-HINWEISE,ESTADO}.md`, `terminplan-hilfe.html`.
- Base de datos: keine Migration. Daten: ein Bauzeitenplan (Entwurf) in einer Transaktion ersetzt, die Fassung davor gesichert, das Ergebnis byte-gleich mit dem vorher gerechneten.
- Deploy de funciones: `office-projekt-check office-wissen-pflege office-werkzeug-lesen office-muster-mcp office-dokumente-ai` nach dem Merge; steht im nächsten Eintrag.
- Cómo se probó: Netzplan gültig, keine Beziehung verletzt, jede Zeile der Übersicht deckt sich mit ihren Vorgängen; im echten Editor, im A1-Druck und in der Bauherren-Ansicht angesehen. Die neue Regel gegen den alten Stand (eine Karte mit vier Abweichungen) und den neuen (keine). `node --test`, Browser `office-bauzeitenplan`, `deno check` der fünf Funktionen.
- Quedó pendiente o sin probar: «Freigeben» des Bauzeitenplans macht die Projektleitung. Auf einem echten Plotter.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- Nachtrag: #416 ist seit dem 23.12., 06:07 in main und veröffentlicht. Die Migration `20261223033000_office_ausgabe_in_einem_zug` ist seit 06:06 angewendet und in einer zurückgerollten Transaktion geprüft; keine Funktion ausgeliefert. Der erste volle Nachtlauf des Projekt-Checks um 05:10 lief fehlerfrei.
- PR: #417

---

### 2026-12-23 · Durchsicht, vierter Teil: Nichts geht verloren und nichts entsteht doppelt: schlechtes Netz, weitergehen, zu zweit, nicht im Team, löschen · Claude
- Qué cambió y por qué: dieselbe Bitte («asegúrate de que no haya errores»), diesmal mit schlechtem Netz. Beim Anlegen eines Projekts, beim Ausgeben, Eintragen und Festhalten riss jede einzelne Schreibanfrage einmal ab: bevor sie ankam, nachdem sie angekommen war (nur die Antwort fehlte), und zwölf Sekunden lang ganz. Danach wurde verglichen, was in der Datenbank steht. Anschließend dieselben Abläufe so, wie sie im Büro vorkommen: Jemand geht weiter, während die Seite noch liest, zwei arbeiten am selben Entwurf, zwei Lieferungen kommen am selben Tag, die Büroleitung ist nicht im Projektteam. Mit schlechtem Netz stimmte es bei gut der Hälfte der Stellen nicht:
  - **Ein Eintrag ohne Datei:** Kam die Zeile einer Datei an und nur die Antwort nicht zurück, räumte die Seite auf und löschte die Datei. Im Desktop stand dann ein Name, der sich nicht öffnen lässt. Das Muster gab es an acht Stellen, auch beim gewöhnlichen Hochladen.
  - **Neues Projekt:** Je nach Stelle fehlten die Zuständigen aller Karten, die Karten verloren ihre Abgaben (Buckets), der Terminplan entstand ohne seinen Reiter in Work, der Vertrag lag lose auf dem Desktop, oder es hieß «Projektnummer ist bereits vergeben», und das eigene, eben angelegte Projekt blieb leer.
  - **Ausgeben:** «Nicht ausgegeben» stand da, obwohl es ausgegeben war. Riss das Netz länger ab, lag beim nächsten Öffnen ein Entwurf ohne gelesene Planköpfe da, und die Ausgabe daraus bekam falsche Namen und zwei neue Zeilen in der Planliste.
  - **Ein Plan, der nicht ankam, verschwand still:** Die Meldung ging beim nächsten Neumalen verloren. Wer vierzehn Pläne hineinzieht, merkte nicht, dass einer fehlt.
- Und ohne jede Störung:
  - **Wer weiterging, während noch gelesen wurde, verlor die Arbeit.** Der Entwurf blieb leer, die Pläne lagen lose im Desktop, ohne ein Wort. Am schlimmsten beim Diktat: Wer sprach und dann zurückging, verlor, was er gesagt hatte.
  - **Nicht im Projektteam:** Dateien sieht und schreibt nur das Team, auch bei der Büroleitung. Wer ein Projekt führt oder vertritt und nicht eingetragen ist, sah einen leeren Desktop und bekam bei jeder Datei einen englischen Satz aus der Datenbank: im Austausch, beim Projektbeginn, in der Machbarkeit, der Leitidee, Pages, an Aufgaben.
  - **Zu zweit am selben Entwurf** gewann, wer zuletzt speicherte; was die Kollegin gerade dazugelegt hatte, war weg oder ging nicht mit hinaus.
  - **Zwei Lieferungen am selben Tag** teilten sich einen Ordner. Nach dem Eintragen lagen beide Büros im Ordner des zweiten. Ordner behielten «noch nicht eingetragen», wenn dabei eine Anfrage fehlschlug.
  - **Machbarkeit angehalten oder ohne KI:** Ungelesene Unterlagen galten als «keine Festsetzungen».
  - **Löschen im Desktop** nahm zuerst die Datei und fragte dann die Datenbank. Sagte die Nein (Pages zeigt die Datei), war die Datei trotzdem weg, und die Bauherrschaft hätte einen Plan gesehen, der sich nicht öffnen lässt. «Duplikate» machte das mit allen auf einmal und schlug auch Kopien vor, die Pages oder ein Eingang braucht. In den echten Projekten ist nichts verloren: Zu jedem Eintrag gibt es seine Datei.
  - **Gelöscht, während die Ausgabe vorbereitet wird:** Der Entwurf zeigte den Plan weiter; beim Ausgeben kam ein englischer Satz oder die Ausgabe enthielt eine Datei, die es nicht mehr gibt.
  - **Zwei Projekte und ein langsames Netz:** Antwortete das vorige Projekt spät, standen seine Ordner im Desktop des neuen und seine Buckets in dessen Planner. Wer beim Hochladen das Projekt wechselte, hatte den Rest der Dateien im falschen. Pages mit mehreren Projekten: dasselbe mit der ganzen Seite.
  - **Ein Ordner, in den Desktop gezogen,** galt als eine Datei und scheiterte.
  - **Über tausend Zeilen** in den Listen eines Projekts: Die Datenbank schickt tausend und sagt es nicht; der Rest fehlte ohne ein Wort (so viele hat noch keines).
- Jetzt: `shared/netz.js` sitzt auf allen Seiten vor der Datenbank und schickt nach einem Abriss von selbst noch einmal, was dabei nicht doppelt entstehen kann; die Kennung neuer Zeilen vergibt dafür die Seite. Handlungen geschehen genau einmal (`akt()`: erst nachsehen, dann noch einmal rufen). Ausgeben hält den Inhalt in derselben Transaktion fest (`p.fest`), bis dahin bleibt der Entwurf der Entwurf. Was nicht ankam, steht unter «Nicht aufgenommen» mit «Noch einmal». Pläne stehen in der Reihenfolge der Planliste statt in der, in der sie fertig wurden. Weiß das Office ohne Netz nicht, ob etwas geschehen ist, sagt es das, statt etwas zu behaupten.
- Jetzt außerdem: Was läuft, gehört zum Entwurf und nicht zur Ansicht; es läuft im Hintergrund zu Ende und meldet sich dort, auch wenn man in Work das Projekt wechselt. Ein Diktat bleibt da, bis es geschrieben ist. Gespeichert wird nur auf dem Stand, den die Seite kennt; ist er überholt, werden beide Fassungen zusammengeführt (`gemeinsam-kern.js`), und wer ausgibt, sieht vorher, was neu ist. Jeder Entwurf hat seinen eigenen Ordner. Wer nicht im Team ist, wird dort, wo es darauf ankommt, einmal gefragt, mit einem Klick aufgenommen und macht weiter (`shared/projekt-team.js`); Work sagt, warum der Desktop nichts zeigt. In der Machbarkeit steht an jeder Unterlage, ob sie gelesen ist. Gelöscht wird zuerst der Eintrag, dann die Datei; was Pages zeigt, was ausgegeben oder eingegangen ist, bleibt und sagt, warum. Was im Desktop fehlt, steht im Entwurf unter «Nicht aufgenommen» und geht nicht hinaus. Eine späte Antwort malt nichts ins andere Projekt, und was hochlädt, bleibt bei seinem. Ganze Ordner lassen sich in den Desktop ziehen, mit ihren Unterordnern; noch einmal gezogen kommt nur, was fehlt. Umlaute in Dateinamen vom Mac haben überall dieselbe Schreibweise.
- Archivos: `shared/netz.js` (neu), `shared/supabase-client.js` und alle Seiten, die es laden; `projektbeginn-einrichten.js`, `projektbeginn.js`, `app/planner-bibliothek-dialog.js`, `austausch.js`, `austausch-{dateien,eingang,besprechung}.js`, `gemeinsam-kern.js` und `shared/projekt-team.js` (neu), `machbarkeit.js`, `leitidee.js`, `austausch.css`, `app/{work,task-detail,app,office-wissen,office-desktop-ops}.js`, `pages/pages.{js,css}`, `projektdokumente.js`, `machbarkeit-kern.js`, `post-kern.js`; Tests: `tests/office-{netz,gemeinsam,projekt-team,desktop-ablage}.test.mjs` (neu), neue Fälle in `tests/browser/office-{austausch,austausch-eingang,austausch-besprechung,machbarkeit,leitidee,pages,app-boot,projektdokumente,assistent-schreibt}.chromium.mjs`, `tests/local/{office-projektbeginn,office-austausch}.local.mjs` (ein Projekt über eine brüchige Leitung gegen das echte Schema), `docs/{AUSTAUSCH,MACHBARKEIT,LEITIDEE,OFFICE-SYSTEM,ESTADO}.md`.
- Base de datos: migración `20261223033000_office_ausgabe_in_einem_zug.sql` (ersetzt eine Funktion, keine Daten; die Funktion prüft jetzt auch, dass es jede Datei der Ausgabe noch gibt) — aplicada en Supabase: noch nicht; nach grüner Prüfung, vor dem Merge.
- Deploy de funciones: ninguno.
- Cómo se probó: dieselben Abrisse noch einmal, rund 150 Durchläufe auf dem echten Schema: nach einem kurzen Abriss überall dasselbe wie ohne, ohne dass jemand etwas drückt; nach zwölf Sekunden ohne Netz ein bis zwei Handgriffe, mit Ansage. Übrig bleibt höchstens eine Datei im Speicher, zu der es keinen Eintrag gibt. Jeder Fall ohne Störung lief zuerst gegen das, was heute in Betrieb ist (dort zeigt sich der Fehler), dann gegen diesen Stand, auf dem echten Schema und mit zwei Personen zugleich.
- Quedó pendiente o sin probar: ein echtes Funkloch mit dem iPhone; wie zuvor die echte KI bei einem Gespräch, eine echte E-Mail und die Dienste der Länder.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- Nachtrag: #415 ist seit dem 23.12., 01:43 in main und veröffentlicht. Die Migration `20261223013000_office_heartbeat_wartezeit` ist seit 01:43 angewendet; der nächste Heartbeat um 01:45 antwortete ohne Abbruch. `office-projekt-check` ist seit 01:44 im Betrieb, ausgeliefert mit der festen CLI-Version; ein Probelauf ohne Schreiben lief fehlerfrei.
- PR: #416

---

### 2026-12-23 · Durchsicht, dritter Teil: ganze Projekte Tag für Tag gelesen; Projektauftakt und Kick-off mit der Tagesordnung des Büros · Claude
- Qué cambió y por qué: noch einmal dieselbe Bitte («Has ejercicios ficticios e intenta detectar errores que haya que reparar»). Diesmal lief jede Phase von Anfang bis Ende, und jede Frage, jede Nachricht und jede Einladung wurde nacheinander gelesen. Einzeln sah alles richtig aus, in der Reihe nicht:
  - **Die Einladung zum Projektauftakt war leer.** Es gibt am ersten Tag noch keine Listen, also stand dort «Das möchten wir mit Ihnen klären:» und nichts darunter. Jetzt bringen Projektauftakt und Kick-off die feste Tagesordnung des Büros mit (Projektstartvermerk, TOP zu M00; Kick-off, Teil A), in Worten für den Empfänger und ohne Codes. Beim Auftakt steht dabei, was vom Projektbeginn offen ist (Baugrund, Baurecht, Kostenvorgabe …). Was dort offen bleibt und bei jemand anderem liegt, kommt in die Klärungsliste; was besprochen wurde, steht in der Nachricht danach. Ist wirklich nichts offen, fragt die Einladung, was der andere besprechen möchte.
  - **«Ist die Leitidee noch da?»** kam in der LPH 3 zehnmal, auch vor dem Projektauftakt und vor Grundlagen für die Fachplaner. Jetzt nur, bevor der Entwurf das Büro verlässt, und höchstens alle drei Wochen.
  - **«Wartet auf …»** nannte von fünf Fachplanern einen, auch einen, den es im Projekt nicht gibt («sofern beauftragt»), mahnte am ersten Tag einer Woche und wartete auf uns selbst («Auftraggeber + ARC», «Reserve»). Jetzt stehen alle Büros in einer Karte, mit dem Weg zur fertigen Nachfrage, und erst in der zweiten Hälfte der Frist.
  - **Abgestimmte Beiträge** (der zweite Stand der Fachplaner) fragte niemand nach, wenn ihr Tag vorbei war.
  - **Laufende Projekte, deren Fachplaner das Office nicht kennt** (begonnen, bevor es danach fragte): In Ausgabe, Eingang und Gespräch stand niemand zur Wahl, und «Wartet auf …» riet. Ab LPH 3 fragt es jetzt einmal danach; mit der Antwort sind sie überall da. Ein von Hand dazugenommenes Büro erkennt das Office am Namen («Haustechnik …»), samt dem, was mit ihm offen ist.
  - «Fachplanerbeauftragung laut Eingabe bereits erfolgt: geschehen?» wird nicht mehr gefragt. Die Karte vor einer Abgabe nennt jede Aufgabe einmal statt zweimal. In Nachrichten heißt «Ergebnisse LPH 3» jetzt «Ergebnisse der Entwurfsplanung», und über eine Rückmeldung steht nur etwas da, wenn wir um eine bitten.
  - **Betrieb:** Die Auslieferung nimmt eine feste Version der Supabase-CLI; «latest» scheiterte in zwei Tagen viermal an der Zahl der Anfragen bei GitHub. Der Heartbeat bekommt dreißig Sekunden wie alle anderen Zeitpläne: Er lief immer durch, stand aber jedes dritte Mal als abgebrochen in den Protokollen. Zwei Zeitpläne haben im Systemstatus jetzt einen Namen.
- Archivos: `projekt-check-kern.js` mit der Kopie in `office-projekt-check`, `supabase/functions/_office/projekt-check.mjs`, `app/braucht-sie.js`, `besprechung-kern.js`, `austausch-besprechung.js`, `austausch.js`, `ausgabe-kern.js`, `office-uebersicht.js`, Versionsnummern in den Seiten, `.github/workflows/{deploy,retire}-functions.yml`, Tests (`tests/office-zeitplaene.test.mjs` und `tests/office-ki-schemas.test.mjs` neu; in `office-projekt-check.test.mjs` geht einer Tag für Tag durch LPH 2, 3 und 5), `docs/{AUSTAUSCH,BRAUCHT-SIE,ESTADO,LEITIDEE,OFFICE-SYSTEM}.md`.
- Base de datos: migración `20261223013000_office_heartbeat_wartezeit.sql` (ändert nur die Wartezeit eines Zeitplans) — aplicada en Supabase: noch nicht; nach grüner Prüfung, vor dem Merge.
- Deploy de funciones: `office-projekt-check`, noch nicht; nach dem Merge.
- Cómo se probó: Projektauftakt von der Karte in «Braucht Sie» bis zum festgehaltenen Gespräch auf dem echten Schema (die KI nachgebaut), Einladung zum Kick-off mit den Tagen aus dem Terminplan; ein laufendes Projekt ohne bekannte Fachplaner, von der Frage bis zur Runde im Gespräch. Ob das Modell die 51 Ausgabeschemata der elf KI-Funktionen annimmt, prüft jetzt ein Test nach den Regeln der strengen Ausgabe: alle gültig. In der echten Datenbank nur gelesen: Dateien, Ordner, Karten, Listen und Fragen passen zueinander; Browser, Seiten und Funktionen meldeten seit dem 22.12., 17 Uhr keinen neuen Fehler.
- Quedó pendiente o sin probar: wie zuvor die echte KI bei einem Gespräch, eine echte E-Mail, Diktat und Teilen am iPhone, die Dienste der Länder.
- Riesgos o decisiones que necesitan a Gari: Die Leitidee fragt seltener als «vor jeder Abgabe». Soll es dabei bleiben, ist nichts zu tun.
- Nachtrag: #414 ist seit dem 23.12., 00:56 in main und veröffentlicht. Die Migration `20261223003500_office_vorgelegt_mitteilen` ist seit 00:55 angewendet und in einer zurückgerollten Transaktion geprüft; `office-projekt-check` und `office-werkzeug-lesen` sind seit 00:59 im Betrieb, ein Probelauf ohne Schreiben lief fehlerfrei.
- PR: #415

---

### 2026-12-23 · Durchsicht des Tages, zweiter Teil: Work öffnet das richtige Projekt, Vorgelegtes erreicht jemanden · Claude
- Qué cambió y por qué: weiter mit der Bitte vom 22.12.2026, 23:07, alles noch einmal mit erfundenen Projekten durchzugehen. Diesmal alle Werkzeuge des Tages, jeder Knopf, am Rechner und in Telefonbreite, als Büroleitung, Projektleitung, Team und Fremde. Gefunden und repariert:
  - **Work überlas das Projekt in der Adresse** und öffnete das zuletzt geöffnete. Wer ein Projekt begann und «Zum Projekt» wählte, landete deshalb womöglich in einem anderen; ebenso bei «‹ Zum Projekt» in den Werkzeugen und bei einem geschickten Link. Jetzt gilt die Adresse, und wer wechselt, nimmt sie mit.
  - **Ein Projekt ohne Projektleitung** (ein Mitglied hat es begonnen): Vorgelegtes meldete das Office niemandem. Jetzt bekommt es die Büroleitung, die Seite sagt es auch so, und «Braucht Sie» fragt als Erstes, wer das Projekt leitet.
  - **Eine E-Mail ohne Dateien** («der Beitrag kommt am Freitag») galt als Beitrag, die Antwort dankte für Unterlagen. Jetzt ist sie eine Nachricht: Sie beantwortet Fragen, im Terminplan und in der Liste «Eingang» ändert sich nichts.
  - **Verweise:** «Planliste» nach dem Projektbeginn und die Listen aus der Machbarkeit öffneten die Übersicht statt der Liste.
  - **Listen:** Die KI-Knöpfe zu einer Auswahl standen auch dort, wo der Server sie ablehnt. Der Fachplanerbedarf aus der Machbarkeit kennt jetzt, wer laut Angaben beauftragt ist.
  - **Wer nicht im Team ist,** sah in den Angaben leere Felder und in Pages «Noch keine Seite». Beide sagen jetzt, dass es das Projektteam sieht.
  - **Kleineres:** zwei Doppelpunkte oder zwei Punkte in einem Satz, ein abgeschnittener Zeitraum über dem Terminplan, derselbe Satz zweimal beim Assistenten, das Datum zwischen Mitternacht und ein Uhr in Kosten und Machbarkeit, ein leerer Entwurf zum selben Termin.
- Archivos: `app/{work,shell,braucht-sie}.js`, `austausch{,-besprechung,-eingang}.js`, `eingang-kern.js`, `projekt-check-kern.js` mit der Kopie in `office-projekt-check`, `projektbeginn{,-einrichten}.js`, `projektdokumente.js`, `machbarkeit{,-blatt,-projekt}.js`, `kostenberechnung.js`, `kosten-import.js`, `terminplan.html`, `pages/pages.js`, `supabase/functions/_office/{projekt-check,werkzeug-lesen}.mjs`, Versionsnummern in den Seiten, Tests (`tests/office-verweise.test.mjs` neu: jeder Verweis nennt nur, was die Zielseite auch liest), `docs/{ESTADO,AUSTAUSCH,BRAUCHT-SIE,PROJEKTBEGINN}.md`.
- Base de datos: migración `20261223003500_office_vorgelegt_mitteilen.sql` (ersetzt nur die Funktion hinter den Mitteilungen aus «Braucht Sie») — aplicada en Supabase: noch nicht; nach grüner Prüfung, vor dem Merge.
- Deploy de funciones: `office-projekt-check` und `office-werkzeug-lesen`, noch nicht; nach dem Merge.
- Cómo se probó: drei erfundene Projekte (LPH 2, LPH 3, LPH 5) im ganzen Office auf dem eigenen Rechner, mit allen Migrationen, Rechten und Funktionen; nur die KI ist nachgebaut. Dort liefen Ausgabe, Eingang, Gespräch, Machbarkeit mit Übernahme ins Projekt, Leitidee, Pages, Controlling, Mitglieder, Listen, der nächtliche Check und das Lesen des Assistenten.
- Quedó pendiente o sin probar: die echte KI beim Verteilen eines Gesprächs, eine echte E-Mail eines Fachplaners, das Diktat und das Teilen am echten iPhone, die Dienste der Länder.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- Nachtrag: #413 ist seit dem 23.12., 00:01 in main. Die Migration `20261222235500_office_ausgabe_eindeutig` ist seit 00:01 angewendet und in einer zurückgerollten Transaktion geprüft (ausgegeben, Dateien fest, für das Team abgelehnt, für Fremde unsichtbar); `office-dokumente-ai` und `office-werkzeug-lesen` sind seit 00:02 im Betrieb.
- PR: #414

---

### 2026-12-22 · Austausch: Ausgeben geht jetzt; Reparaturen aus der Durchsicht des Tages · Claude
- Qué cambió y por qué: Edgar Martínez, 22.12.2026, 23:07: «revisa todo lo que hiciste hoy. Has ejercicios ficticios e intenta detectar errores que haya que reparar.» Dafür laufen erfundene Projekte durch ein ganzes Office auf dem eigenen Rechner: alle Migrationen mit ihren Rechten, die Seiten, die Funktionen; nur die KI ist nachgebaut. Gefunden und repariert:
  - **«Ausgeben» brach immer ab** (seit 19:22 veröffentlicht, #406): In `office_ausgabe_ausgeben` hieß eine Variable wie eine Spalte. Benutzt hatte es noch niemand, geschrieben wurde nichts. Danach verlor außerdem der Entwurf Titel, Nummer und Index der Pläne; jetzt bleibt er, wie er war.
  - **Wer dabei ist:** Mit der Liste «Verteiler» aus der Vorlage standen alle doppelt zur Wahl («Tragwerk» und «Tragwerksplanung (TWP)»). «Eingang» und Fragenliste erwarteten Büros, die es im Projekt nicht gibt. Und wer erst als «Tragwerk», später mit dem Namen des Büros geführt wird, zählt jetzt als dieselben Leute, im Reiter und beim Assistenten.
  - **Nachrichten und Belege:** In LPH 2 hieß der Lageplan der Vermessung «Beiträge zum Arbeitsstand 01»; jetzt heißt er wie im Terminplan. Bei vielen fehlenden Plänen steht nur noch die Zahl. Eine beantwortete Frage ohne Text verweist auf die E-Mail. Der Beleg an der Karte behauptet nicht mehr «alle Pläne», wenn die Planliste mehr führt.
  - **Planliste:** «OG» und «1OG» sind derselbe Plan, solange es kein zweites Obergeschoss gibt.
  - **Mitglieder:** Wer das Projekt nicht leitet, sieht, wer dabei ist, statt einer Meldung der Datenbank. Wer sein Startpasswort noch nicht geändert hat, verschwand beim Speichern aus dem Team; das ist vorbei.
  - **Pages:** «Seite anlegen» steht nur noch da, wo es auch geht; sonst steht dort, wer die Seite anlegt.
  - **Prüfung im GitHub:** Die Testdatenbank rief über ihre geplanten Aufgaben die echten Funktionen auf (rund dreißig abgewiesene Aufrufe am Tag). Jetzt kommt sie nicht mehr hinaus.
- Archivos: `ausgabe-kern.js`, `austausch{,-eingang}.js`, `eingang-kern.js`, `plan-dateiname.js`, `projektdokumente{,-kern}.js` mit der Kopie in `office-dokumente-ai`, `app/office-projects.js`, `pages/pages.js`, `supabase/functions/_office/werkzeug-lesen.mjs`, Versionsnummern in den Seiten, `.github/workflows/verify.yml`, Tests (`tests/local/office-austausch.local.mjs` neu), `docs/{AUSTAUSCH,ESTADO}.md`.
- Base de datos: migración `20261222235500_office_ausgabe_eindeutig.sql` (ersetzt nur `office_ausgabe_ausgeben`, sonst gleicher Text) — aplicada en Supabase: noch nicht; nach grüner Prüfung, vor dem Merge.
- Deploy de funciones: `office-dokumente-ai` (Kopie des Kerns) und `office-werkzeug-lesen`, noch nicht; nach dem Merge.
- Cómo se probó: zwei erfundene Projekte (LPH 2 und LPH 3) vom Projektbeginn bis zur zweiten Ausgabe, zum Eingang der Haustechnik und zur festgehaltenen Entscheidungsbesprechung, als Projektleitung, Team, Admin und Fremde. Neu läuft im GitHub vor jeder Änderung der ganze Austausch gegen das echte Schema; mit der alten Funktion schlägt diese Prüfung an.
- Quedó pendiente o sin probar: weiterhin mit echter KI, echten E-Mails und einem echten Gespräch. Die übrigen Werkzeuge gehen denselben Weg noch durch.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- Nachtrag: #412 ist seit 23:17 in main, `office-projekt-check` seit 23:18 im Betrieb.
- PR: #413

---

### 2026-12-22 · Austausch: was eine spätere Entscheidung kostet, und Entscheidungen, die per E-Mail kommen · Claude
- Qué cambió y por qué: zwei Verbindungen, die den drei Teilen des Austauschs noch fehlten.
  - **Entscheidung und Terminplan.** Hängt eine Entscheidung an einem Meilenstein («bis M05»), steht bei ihr auf der Tagesordnung, wie lange sie warten kann; hat sie keinen Puffer, nennt die Einladung, was daran hängt. Kommt sie danach später als vorgesehen, steht darunter, was daraus folgt: «Lässt sich das nicht aufholen, kommt … am … statt am …», oder dass der Terminplan es auffängt. «Ins Protokoll» übernimmt den Satz, er steht dann auch in der Nachricht; der Puffer bleibt im Büro. Der Terminplan selbst bleibt, wie er freigegeben ist (Edgar Martínez, 22.12.2026: «se trabaja sobre ese terminplan y ya no se mueve»); gerechnet wird mit seinem Netzplan, nur lesend.
  - **Eingang und Listen.** Entscheidungen kommen oft per E-Mail, Vereinbarungen in fremden Protokollen. An einem eingetragenen Eingang gibt es dafür «Auswerten», an der Nachricht und an einem Protokoll im Anhang (Prüf- und Abnahmeprotokolle nicht). Der Text wird wie ein Gespräch auf die offenen Punkte verteilt, durchgesehen und festgehalten. Nichts wird doppelt abgelegt; zu einer E-Mail entsteht eine Antwort («So halten wir es fest»), kein Protokoll.
  - «Braucht Sie» unterscheidet jetzt, ob ein Gespräch noch zu erzählen ist oder nur noch festzuhalten.
- Archivos: `besprechung-kern.js`, `austausch{,-besprechung,-eingang}.js`, `austausch.{html,css}`, `projekt-check-kern.js` mit seiner Kopie, `app/braucht-sie.js`, `supabase/functions/_office/projekt-check.mjs`, Versionsnummern in `app/index.html`, `wochen.html`, `projektbeginn.html`, `leitidee.html`, Tests, `docs/{AUSTAUSCH,ESTADO}.md`.
- Base de datos: ninguna.
- Deploy de funciones: `office-projekt-check`, noch nicht; nach dem Merge.
- Cómo se probó: Puffer und Folgen an den drei Muster-Terminplänen nachgerechnet, auch mit einem unstimmigen Netzplan (dann steht nichts da). Browser: eine vertagte Entscheidung von der Einladung bis in die Nachricht; die E-Mail einer Bauherrschaft und ein Protokoll im Anhang, vom Eingang bis in die Listen; beides auch in Telefonbreite angesehen.
- Quedó pendiente o sin probar: mit der echten KI und einer echten E-Mail.
- Riesgos o decisiones que necesitan a Gari: ninguno. Der Text einer E-Mail geht nur dann an OpenAI, wenn jemand «Auswerten» wählt.
- Nachtrag: #411 ist seit 22:58 in main und veröffentlicht. Die Migration `20261222234500_office_besprechungen` ist angewendet (um 22:58) und in einer zurückgerollten Transaktion mit Leitung, Team und einer fremden Person geprüft; `office-besprechung-ai`, `office-werkzeug-lesen` und `office-projekt-check` sind seit 22:59 im Betrieb. Ein echtes Gespräch hat dort noch niemand festgehalten.
- PR: #412

---

### 2026-12-22 · Austausch: Gespräche, von der Tagesordnung bis zum Protokoll · Claude
- Qué cambió y por qué: Edgar Martínez, 22.12.2026, zu «Entregar, recibir, reunirse»: «ligado como tú propones a todo el sistema de Office». Nach Ausgabe und Eingang der dritte Teil:
  - **Die Tagesordnung steht schon da.** Besprechungen, Präsentationen, Kick-off und Planläufe kommen aus dem Terminplan. Die Punkte sind, was mit genau diesen Leuten offen ist: Entscheidungen, Klärungen, Fragen, fehlende Beiträge, ein überholter Stand, Aufgaben aus dem letzten Gespräch, die nächsten Termine. Die Einladung sagt, zu welchen Punkten eine Entscheidung mitzubringen ist; dazu der Kalendereintrag.
  - **Danach erzählt jemand, was war,** getippt oder diktiert, in seiner Sprache; oder legt ein fremdes Protokoll oder eine E-Mail hinein. Das Office verteilt es auf die Punkte und nennt, was neu ist. Was so nicht in der Mitschrift steht, wird angezeigt; Namen und Tage, die niemand genannt hat, bleiben leer.
  - **Festhalten in einem Zug:** Entscheidungs-, Klärungs- und Fragenliste, Aufgaben im Planner, Terminplan, Prüfpunkte; das Protokoll als PDF im Desktop, die Nachricht nach Empfänger geordnet. Das kann das Team; ist etwas entschieden, hält es die Projektleitung fest.
  - **Auch ein Anruf, auch am Telefon:** Person wählen, sehen, was mit ihr offen ist, erzählen, festhalten, mit Protokoll teilen.
  - **«Braucht Sie»** führt vor dem Gespräch zu Tagesordnung und Einladung und fragt danach, was herauskam. «Besprechung nachbereiten» im Panorama und in den Listen beginnt jetzt hier; die Vorschläge je Zeile bleiben in den Listen als zweiter Weg.
  - Kein Gespräch wird aufgenommen. Die Mitschrift verschwindet beim Festhalten.
  - «So arbeitet das Office» war vom 20.12.; der Assistent liest es. Jetzt stehen darin auch Projektbeginn, Leitidee, Machbarkeit, Austausch und Projekt-Check.
- Archivos: `austausch-besprechung.js`, `besprechung-kern.js`, `supabase/functions/office-besprechung-ai/{core.mjs,index.ts}` (neu), `austausch{,-eingang,-dateien}.js`, `austausch.{html,css}`, `projekt-check-kern.js` mit seiner Kopie, `app/{work,braucht-sie}.js`, `projektdokumente.{js,html}`, `office-uebersicht.js`, `supabase/functions/_office/{werkzeug-lesen,projekt-check}.mjs`, `supabase/config.toml`, Tests (`office-besprechung.test.mjs` und `office-austausch-besprechung.chromium.mjs` neu), `docs/{AUSTAUSCH,OFFICE-SYSTEM,BRAUCHT-SIE,ESTADO}.md`, `anleitungen.json`.
- Base de datos: migración `20261222234500_office_besprechungen.sql` (nur Neues: Tabelle `office_besprechungen` mit RLS, `office_besprechung_festhalten`; `private.office_ereignis` bekommt eine Bedingung mehr) — aplicada en Supabase: noch nicht; nach grüner Prüfung, vor dem Merge.
- Deploy de funciones: `office-besprechung-ai` (neu), `office-werkzeug-lesen` (der Assistent liest, was besprochen wurde) und `office-projekt-check`, noch nicht; nach dem Merge.
- Cómo se probó: die Migration mit allen früheren in einer lokalen Datenbank, mit Leitung, Team und einer fremden Person. Browser: sieben Wege mit erfundenen Listen und nachgebauter KI: vorbereiten, festhalten, Anruf mit Diktat am Telefon, ohne KI, fremdes Protokoll als PDF, E-Mail, zwei Geräte zugleich; dazu der Weg aus «Braucht Sie».
- Quedó pendiente o sin probar: **mit der echten KI und einem echten Gespräch.** Das Diktat nur mit einem künstlichen Mikrofon; «Mit Protokoll teilen» hängt vom Gerät ab und ist auf keinem iPhone probiert. Protokolle als Scan liest das Office hier nicht.
- Riesgos o decisiones que necesitan a Gari: ninguno. Zum Verteilen geht die Mitschrift an OpenAI, wie die anderen Texte der Listen.
- Nachtrag: #410 ist seit 21:59 in main; die Migration `20261222230000_office_eingaenge` ist angewendet, vorher in einer zurückgerollten Transaktion geprüft; `office-werkzeug-lesen` und `office-projekt-check` sind seit 22:00 im Betrieb. Eine echte E-Mail hat dort noch niemand hineingezogen.
- PR: #411

---

### 2026-12-22 · Austausch: was ankommt · Claude
- Qué cambió y por qué: Edgar Martínez, 22.12.2026, zu «Entregar, recibir, reunirse»: «como por ejemplo en Planfred (pero 10 veces mejor) y ligado como tú propones a todo el sistema de Office». Nach der Ausgabe jetzt die andere Richtung, ohne eigenes Postfach und ohne IT:
  - **Die E-Mail aus Outlook auf die Seite ziehen** (.msg, .eml, ZIP, Ordner, einzelne Dateien). Das Office packt sie aus und erkennt an Adresse, Unterschrift, früherer Post und Plankopf, von wem sie ist und zu welchem Stand sie gehört. Mehrere E-Mails verschiedener Büros werden mehrere Eingänge.
  - **Auf welchem Stand gezeichnet ist:** Fachplaner legen unseren Grundriss unter ihre Leitungen. Das Office findet ihn dort wieder, auch blass, verschoben oder auf anderem Blatt, und sieht an den Wänden, welche unserer Fassungen es ist. Ist es eine alte, steht dabei, was inzwischen neu ist, und die Antwort bittet um den gültigen Stand. In der großen Ansicht liegen beide übereinander.
  - **Was fehlt:** Der vereinbarte Umfang aus der Liste «Eingang» wird in den Dateien gesucht; was fehlt, ist ein Klick und steht in der Antwort. Offene Fragen an diese Disziplin stehen daneben, mit dem Satz der E-Mail, der davon spricht.
  - **Eintragen in einem Zug:** Liste «Eingang», Terminplan (nur, wenn nichts fehlt), Fragenliste, Prüfpunkte, eine Aufgabe zum Prüfen. Das kann das ganze Team.
  - **Nachfragen:** Was laut Liste oder Terminplan kommen soll, steht unter «Als Nächstes»; ist es fällig, liegt die E-Mail bereit, mit dem vereinbarten Tag und dem Grund. «Sind die Beiträge … da?» in «Braucht Sie» führt jetzt dorthin.
  - **«Wer hat welchen Stand»** zeigt nun auch, wer auf einem überholten Plan zeichnet, obwohl er den gültigen hat.
- Archivos: `austausch-eingang.js`, `eingang-kern.js`, `post-kern.js`, `plan-lage.js` (neu), `austausch{,-dateien}.js`, `austausch.{html,css}`, `plankopf-kern.js` (Plankopf anderer Büros), `projekt-check-kern.js` mit seiner Kopie, `app/{work,braucht-sie}.js`, `supabase/functions/_office/werkzeug-lesen.mjs`, Tests (`office-austausch-eingang` zweimal neu, `fixtures/post.cjs` neu), `docs/{AUSTAUSCH,ESTADO}.md`.
- Base de datos: migración `20261222230000_office_eingaenge.sql` (nur Neues: Tabelle `office_eingaenge` mit RLS, `office_eingang_eintragen`; drei Funktionen bekommen je eine Bedingung mehr) — aplicada en Supabase: noch nicht; nach grüner Prüfung, vor dem Merge.
- Deploy de funciones: `office-werkzeug-lesen` (der Assistent liest Eingänge) und `office-projekt-check`, noch nicht; nach dem Merge.
- Cómo se probó: Der Leser für Outlook-Nachrichten an 47 öffentlichen Beispielen gegen einen fremden Leser: Zwei öffnet der fremde nicht; bei den übrigen stimmen Absender, Betreff und Anhänge überein, ausgenommen zwei mit altem japanischem Zeichensatz und ein leerer Kalendereintrag. Die Migration mit allen früheren in einer lokalen Datenbank, mit Leitung, Team und einer fremden Person. Das Erkennen des Stands an zwei echten Fassungen eines Grundrisses außerhalb des Repos, mit nachgebauten Fachplänen, auch sehr blassen und solchen voller Leitungen: jedes Mal die richtige Fassung, und nichts, wo kein Grundriss darunter liegt. Browser: fünf Wege mit erfundener Post und erfundenen Plänen.
- Quedó pendiente o sin probar: **mit echter Post und echten Fachplänen.** Im Office liegt noch keiner. Ob sich eine E-Mail direkt aus Outlook ziehen lässt, hängt von Outlook und Browser ab; über den Schreibtisch geht es immer. Schnitte und Schemata werden nicht auf unsere gelegt. Es folgt die Besprechung.
- Riesgos o decisiones que necesitan a Gari: ninguno. Den Text der E-Mail sieht das Projektteam; er lässt sich vor dem Eintragen weglassen.
- Nachtrag: #409 ist seit 20:56 in main.
- PR: #410

---

### 2026-12-22 · Machbarkeit: gescannte Pläne als TIFF · Claude
- Qué cambió y por qué: Edgar Martínez, 22.12.2026, 19:13: weiter, bis nichts mehr fehlt. Die Verzeichnisse der Länder nennen zu älteren Bebauungsplänen oft ein TIFF, und kein Browser zeigt eines. Das Office macht daraus eine PDF im Papiermaß des Scans, gleich ob jemand die Datei hinlegt oder ob sie aus dem Verzeichnis kommt. Damit stimmen Maßstab und Einpassung wie bei jedem anderen Plan, und die Datei lässt sich im Desktop ansehen.
- Archivos: `machbarkeit-tiff.js` (neu), `machbarkeit{,-unterlage}.js`, `machbarkeit.html`, `.github/workflows/verify-romy-browser.yml` (zwei Pakete für den Browsertest), Tests (`office-machbarkeit-tiff.test.mjs` neu), `docs/{MACHBARKEIT,ESTADO}.md`.
- Base de datos: nichts.
- Deploy de funciones: ninguno.
- Cómo se probó: acht Arten gepackter Scans (Fax G3 und G4, LZW, JPEG, ZIP, PackBits, Palette, Graustufen) an einem echten Plan außerhalb des Repos Punkt für Punkt gegen das Original; ein Blatt A1 mit 300 dpi in etwa vier Sekunden. Browser: ein TIFF hingelegt und eines aus dem Verzeichnis, beide liegen danach auf dem Kataster.
- Quedó pendiente o sin probar: im Betrieb; sehr große Blätter am Telefon.
- Riesgos o decisiones que necesitan a Gari: ninguno. Das Entpacken übernimmt eine freie Bibliothek (UTIF, MIT), geladen wie die anderen in fester Fassung.
- Nachtrag: #408 ist seit 20:44 in main, `office-amtsdaten` seitdem im Betrieb; die Dienste der Länder hat dort noch niemand abgefragt.
- PR: #409

---

### 2026-12-22 · Machbarkeit: Flurstücke aller Länder, und das Office sucht den Bebauungsplan selbst · Claude
- Qué cambió y por qué: Edgar Martínez, 22.12.2026, 18:50 und 19:13: Auch das Übrige kommt dazu, worin andere noch vorn liegen. Nach den Gauben jetzt die beiden letzten Punkte:
  - **Flurstücke in allen sechzehn Ländern:** Vierzehn fragt die neue Funktion `office-amtsdaten` ab, weil deren Dienste keine Seite im Browser zulassen; Baden-Württemberg und Bayern bleiben, wie sie waren. Straßen kommen aus der Nutzung. Berlin, Brandenburg, Mecklenburg-Vorpommern und Sachsen rechnen in ihrer eigenen Zone und werden umgerechnet.
  - **Den Bebauungsplan sucht das Office selbst,** wenn keiner dabei liegt: erst im Verzeichnis des Landes (zehn Länder), dann auf den Seiten der Gemeinde. Der Fund kommt in den Desktop des Projekts und wird gelesen wie jede Unterlage.
  - **Von hier oder von anderswo:** Ein paar Häuser passen immer irgendwo. Das Office legt den Plan deshalb auch gespiegelt auf das Kataster; nur wenn der richtige deutlich besser passt, gilt er. Das prüft jeden Fund aus dem Netz und jeden Plan, den jemand dazulegt. Passt der erste nicht, versucht es den nächsten; bisher blieb es beim ersten.
  - **Gilt ein Plan und fehlt,** heißt das Ergebnis «vorläufig» und nennt § 34 nicht. Dabei stehen eine fertige E-Mail an die Gemeinde und die Frage für die Klärungsliste. Gilt noch ein zweiter, etwa eine Änderung, steht er als «Noch nicht gelesen» da.
  - **Was in einem Land niemand beantwortet,** etwa Hochwasser außerhalb von Bayern und Baden-Württemberg, steht jetzt als nicht abgefragt da; vorher fehlte es einfach. Ebenso, dass für vierzehn Länder nur die Musterbauordnung hinterlegt ist.
- Archivos: `supabase/functions/office-amtsdaten/{core.mjs,index.ts}` (neu), `supabase/config.toml`, `machbarkeit{,-kern,-ort,-erkennen,-unterlage,-umgebung,-projekt}.js`, `machbarkeit.{html,css}`, Tests (`office-amtsdaten.test.mjs` neu), `docs/{MACHBARKEIT,ESTADO}.md`.
- Base de datos: nichts. Neu im Stand der Studie: `planfund`.
- Deploy de funciones: `office-amtsdaten` (neu), noch nicht; nach dem Merge.
- Cómo se probó: Leser an nachgebauten Antworten in der Form jedes Landes, dazu fünf aufgezeichnete Antworten aus einem offenen Projekt, außerhalb des Repos. Die Gegenprobe an einem echten Bebauungsplan und an sechzig erfundenen Dörfern, in keinem hielt sie den Plan für sicher. Browser: Plan aus dem Verzeichnis, Plan aus dem Netz, ein fremder Plan, eine Änderung mit einem Klick, ein Dienst, der nicht antwortet.
- Quedó pendiente o sin probar: **die Dienste der Länder im Betrieb.** Ihre Adressen stammen aus offenen Projekten und Veröffentlichungen; keine ist von hier aus aufgerufen. Bebauungspläne, die nur als TIFF vorliegen, zeigt das Office an und liest sie noch nicht. Die Bauordnungen der übrigen Länder, Hochwasser und Schutzgebiete dort.
- Riesgos o decisiones que necesitan a Gari: Jede Suche im Netz kostet einige Cent bei OpenAI; sie läuft nur, wenn das Verzeichnis keine Unterlage hat.
- Nachtrag: #407 ist seit 19:57 in main.
- PR: #408

---

### 2026-12-22 · Machbarkeit: Gauben und Balkone; Bayerns Giebel richtig · Claude
- Qué cambió y por qué: Edgar Martínez, 22.12.2026, 18:50: Was dem Werkzeug noch fehlt, kommt dazu, zuerst die Gauben. Jetzt stehen Gauben und Balkone am Haus, und das Office setzt sie selbst:
  - **Gauben** (Flachdach, Schlepp, Giebel) nach dem, was die Bauvorschriften sagen: Neigung, Form, Länge, Stirnhöhe, Abstand zu Giebel und First. Die Suche nimmt sie, wo sie Fläche bringen, und nennt das beste Haus mit und ohne. Nie wird das Dachgeschoss dadurch zum Vollgeschoss, wo das nicht mehr geht.
  - **Balkone** je Wohnung und Geschoss, zum Blick oder zur Sonne, so tief, wie Vorschrift, Baugrenze und Abstandsflächen es erlauben. Sie zählen zur GRZ, nicht zur GFZ.
  - **Von Hand:** je Seite eine Zeile mit Zahl und Maßen, im Modell jede einzeln zu schieben. Ändert sich das Haus, rücken sie mit.
  - **Überall mitgerechnet:** BGF, Vollgeschoss, Rauminhalt, Hülle, Schatten, Blick; in Plan, Ansicht, Schnitt, 3D, Bericht, DXF und IFC (eigene geschlossene Körper).
  - **Drei Fehler im Baurecht behoben,** beim Nachlesen gefunden: In Bayern zählt der Giebel seit 2021 ganz und seine Abstandsfläche hat die Form des Giebels (bisher ein Drittel, das gilt nur nach Art. 6 Abs. 5a). Dort fehlte die Erleichterung für zwei Wände bis 16 m. Und die Abstandsflächen eines Vorbaus zeigten zum Haus statt nach außen; zu nah an der Grenze fiel das nicht auf. Die Musterbauordnung für andere Länder rechnet jetzt auch flache Dächer zu einem Drittel, wie ihr Wortlaut.
- Archivos: `machbarkeit{,-kern,-bild,-3d,-blatt}.js`, `machbarkeit.{html,css}`, Tests (`office-machbarkeit-gauben.test.mjs` neu), `docs/{MACHBARKEIT,ESTADO}.md`.
- Base de datos: nichts. Gespeicherte Studien öffnen wie bisher; Gauben und Balkone sind neue Felder am Haus.
- Deploy de funciones: ninguno.
- Cómo se probó: Flächen und Rauminhalt von neun Dächern gegen ein Raster nachgemessen; jede Gaube und jeder Körper im IFC geschlossen; Regeln und Vorschlag an erfundenen Vorschriften, der Kern zusätzlich an einer echten Studie, außerhalb des Repos: Dort bringen Gauben keine Fläche, weil sie erst ab 35° zulässig sind und bei der festgesetzten Firsthöhe das flachere, tiefere Haus gewinnt. Browser: vorschlagen, ändern, im Modell schieben. Das Landesrecht an Art. 6 BayBO, den Vollzugshinweisen von 2021 und § 5 LBO nachgelesen.
- Quedó pendiente o sin probar: im Betrieb; das IFC in Archicad; Querhäuser und Dacheinschnitte setzt das Office noch nicht.
- Riesgos o decisiones que necesitan a Gari: Studien in Bayern, die vor diesem Stand gerechnet wurden, einmal neu suchen lassen.
- Nachtrag: #406 ist seit 19:20 in main; die Migration ist seit 19:19 angewendet, vorher waren auch der Teil mit den Dateien und die Mitteilung in einer zurückgerollten Transaktion geprüft. `office-werkzeug-lesen` v7, `office-projekt-check` und `office-dokumente-ai` sind seit 19:22 im Betrieb.
- PR: #407

---

### 2026-12-22 · Austausch: was das Büro verlässt · Claude
- Qué cambió y por qué: Edgar Martínez, 22.12.2026, 11:22, zu «Entregar, recibir, reunirse»: gute Idee; das Hochladen der Pläne vielleicht wie in Planfred, aber zehnmal besser und mit dem ganzen Office verbunden. Der erste der drei Teile, die **Ausgabe**, steht als Reiter **Austausch** in jedem Projekt:
  - **Hineinziehen genügt.** Alle Pläne auf einmal, dazu DWG, IFC und Unterlagen. Das Office liest jeden Plankopf (Nummer, Index, Titel, Maßstab, Datum), findet die Zeile der Planliste und die vorige Fassung. Gefragt wird nur bei Zweifeln; ein Index wird nie erfunden.
  - **Was ist neu?** Jeder Plan wird mit seiner vorigen Fassung verglichen, in der Zeichnung und in den Raumflächen. Daraus wird der Änderungsvermerk vorgeschlagen; beide Fassungen lassen sich übereinander ansehen. Der teuerste Fehler, geändert bei gleichem Index, steht vorn.
  - **Nachricht und Paket:** an Bauherrschaft und Fachplaner verschieden, mit Fristen aus dem Terminplan; die Planliste liegt als Blatt bei, alles zusammen als ZIP. Das Office verschickt keine E-Mail.
  - **Ein Klick schreibt alles:** «Ausgaben», Planliste, Pages, Terminplan und die Prüfpunkte, die sich belegen lassen. Vorbereiten kann das Team, ausgeben die Projektleitung.
  - **Danach:** Was ausgegeben ist, bleibt, auch seine Dateien. «Wer hat welchen Stand» nennt überholte Pläne je Empfänger; der Assistent weiß es auch.
  - **Verbunden:** «Ausgabe vorbereiten» unter «Braucht Sie», in der Liste «Ausgaben» und in Pages («Neuen Stand ausgeben»). Projekte ohne diese Liste bekommen ihre Ausgaben aus dem Terminplan, in jeder Phase. Die Liste «Austausch» heißt jetzt «Austauschformate».
- Archivos: `austausch.{html,css,js}`, `austausch-dateien.js`, `ausgabe-kern.js`, `plankopf-kern.js`, `plan-vergleich.js`, `pdf-blatt.js` (neu); `app/{work,shell,work-lens,office-werkzeug,braucht-sie,office-desktop-ops}.js`, `app/index.html`, `projekt-check-kern.js`, `projektdokumente{,-kern}.js`, `pages/pages.js`, `supabase/functions/_office/werkzeug-lesen.mjs`, Tests, `docs/AUSTAUSCH.md` (neu), `docs/{PAGES,BRAUCHT-SIE,LISTEN-PROJEKTSTART,ESTADO}.md`, `anleitungen.json`.
- Base de datos: Migration `20261222200000_office_ausgaben.sql`: Tabelle `office_ausgaben` mit RLS, `office_ausgabe_ausgeben`, Schutz ausgegebener Dateien, je eine Zeile mehr in drei Funktionen (Ereignisse, Mitteilung). **Noch nicht angewendet.** Der Hauptteil ist in einer zurückgerollten Transaktion geprüft (Rechte, alle Register, Nachlieferung, nur ein Ereignis); der Teil mit den Dateien und der Mitteilung noch nicht.
- Deploy de funciones: `office-werkzeug-lesen` (v7), `office-projekt-check` und `office-dokumente-ai` (gemeinsame Kerne), noch nicht; nach dem Merge.
- Cómo se probó: 30 Unit-Tests und 5 Browser-Tests mit erfundenen Plänen; die Kerne zusätzlich an neun echten Plänen, außerhalb des Repos.
- Quedó pendiente o sin probar: Eingang und Besprechung, die beiden anderen Teile. Im Betrieb mit echten Plänen; die erste geplante Ausgabe ist im Januar.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- Nachtrag: #405 ist seit 18:21 in main. Der Lauf der Machbarkeit im Betrieb mit `office-machbarkeit-ai` v5 steht weiter aus.
- PR: #406

---

### 2026-12-22 · Machbarkeit: der Übergang ins Projekt, LPH 1 und 2 · Claude
- Qué cambió y por qué: Edgar Martínez, 22.12.2026, 15:09: Auch für die LPH 1 und 2 soll das Office mehr können als das Werkzeug, das er als Maßstab nannte, und zwar angesehen, nicht angenommen. Dessen Seiten zu den Leistungsphasen sind gelesen: Es bereitet 12 der 14 Grundleistungen vor, kennt aber weder Aufgabe und Budget noch die Listen und Aufgaben des Projekts. Hier setzt der neue Reiter **Projekt** der Machbarkeit an:
  - **Was gewünscht ist und was geht:** Fläche, Wohnungen und Kostenvorgabe aus den Angaben gegen den Entwurf, Gleiches mit Gleichem (Umfang, netto oder brutto).
  - **Für das Gespräch mit der Gemeinde:** Fragen, die aus der Studie folgen; ein Klick legt sie in die Klärungsliste, nie doppelt.
  - **Fachplaner** mit Begründung; ein Klick füllt die Liste Fachplanerbedarf, nur wo noch nichts steht.
  - **Die vierzehn Grundleistungen**, je da, vorbereitet oder offen, mit dem, was dem Büro bleibt.
  - **Karten der LPH 1 und 2** im Planner: Was die Studie belegt, entsteht abgehakt, mit dem Satz dazu; gibt es die Karten schon, hakt das Office nur neu Belegtes ab. Karten schließen nie von selbst.
  - **Gebäudeklasse** beim Baurecht und im Bericht.
- Archivos: `machbarkeit-projekt.js` (neu), `machbarkeit.{js,css,html}`, `machbarkeit-blatt.js`, `app/planner-bibliothek.js`, `app/planner-bibliothek-dialog.js`, `app/task-detail.{js,css}`, `app/index.html`, `projektbeginn.html`, Tests, `docs/MACHBARKEIT.md`, `docs/PLANNER-KARTEN.md`, `docs/ESTADO.md`.
- Base de datos: nichts. `beleg` ist ein neues Feld in den Prüfpunkten der Karten (JSON).
- Deploy de funciones: ninguno.
- Cómo se probó: Unit-Tests, darunter: jeder belegte Prüfpunkt steht in der Bibliothek, jede Zeile passt zu den Feldern ihrer Liste; Browser: alle drei Klicks, ein zweiter Lauf, die Karte mit ihrem Beleg, Breite eines iPhone; der Kern zusätzlich an einer echten Studie, außerhalb des Repos.
- Quedó pendiente o sin probar: im Betrieb, an einem echten Projekt. Welche Angaben einen Prüfpunkt belegen, sollte jemand aus dem Büro einmal durchsehen.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- Nachtrag: #404 ist seit 17:57 in main; `office-machbarkeit-ai` v5 und `office-werkzeug-lesen` v6 sind seitdem im Betrieb. Der neue Lauf mit echten Unterlagen steht noch aus.
- PR: #405

---

### 2026-12-22 · Machbarkeit: viele Vorschriften übersichtlich, Stellplätze gerechnet, erstes Ergebnis früher · Claude
- Qué cambió y por qué: Ein Lauf im Betrieb mit allen Unterlagen eines Projekts (Bebauungsplan und örtliche Bauvorschriften, 67 und 18 Seiten) brachte in 99 Sekunden 150 Festsetzungen, keine davon zweifelhaft. Dabei fiel auf:
  - **Zu lang:** 64 Zeilen unter «Dach und Gestaltung». Lange Themen stehen jetzt nach Gegenstand geordnet da (Gaupen, Balkone, Einfriedungen …), zugeklappt; vorn steht, womit das Office rechnet. Der Bericht nimmt aus jeder Gruppe das Wichtigste und sagt, dass es eine Auswahl ist.
  - **Bericht:** Bei vier oder fünf Varianten landete die Auswahl, die daneben stehen soll, auf dem Blatt «Vergleich» und wäre mitgedruckt worden; behoben. Auflagen laufen über drei Spalten, mit Maß; Höhen einheitlich in m ü. NN, die niedrigere Zone beim Namen; Dateinamen lesbar. In der Empfehlung steht das Haus mit seinen Nachbarn da, nicht klein im ganzen Ort. Verbotenes heißt überall «Verbot» («nicht erlaubt: keine Dacheinschnitte» las sich doppelt verneint).
  - **Stellplätze fehlten:** Die Staffel je Wohnungsgröße stand in einer Tabelle mit Fußnote; ihr Wortlaut ließ sich nicht Buchstabe für Buchstabe wiederfinden, und die Zeilen fielen heraus. Der Beleg gilt jetzt, wenn die Wörter in derselben Reihenfolge dastehen, auch über einen Seitenwechsel. Fehlt er, aber die Zahl steht auf der Seite, bleibt die Zeile und das Office fragt nach. Aus der Staffel rechnet es, wie viele Stellplätze ein Entwurf braucht.
  - **Ausnahme statt Grenze:** Bei Vorbauten gewann die letzte Zeile, eine Ausnahme für eingeschossige. Jetzt geht die Grenze vor. «Nur Satteldächer» steht als Pflicht da, nicht als erlaubt.
  - **Warten:** Mit den Höhen aus der Planzeichnung steht schon ein erstes Haus mit Kosten da, während der Textteil noch gelesen wird; die Karten zur Umgebung antworten gleichzeitig. Kleinere Pakete, acht Leser.
  - **Assistent:** Er bekam die ersten 30 Zeilen, wie sie kamen. Jetzt zuerst, womit gerechnet wird, und mit einem Suchwort die passenden. Er kennt die Studie auch, wenn das Projekt noch keinen Terminplan hat.
- Archivos: `machbarkeit.{js,css,html}`, `machbarkeit-{kern,blatt,umgebung}.js`, `supabase/functions/office-machbarkeit-ai/core.mjs`, `supabase/functions/_office/werkzeug-lesen.mjs`, Tests, `docs/MACHBARKEIT.md`, `docs/ESTADO.md`.
- Base de datos: nichts.
- Deploy de funciones: `office-machbarkeit-ai` (v5) und `office-werkzeug-lesen` (v6), noch nicht; nach dem Merge. Die Seite kommt auch mit den bisherigen Fassungen zurecht.
- Cómo se probó: 30 Unit-Tests und 10 Browser-Tests der Machbarkeit; Gruppen, Regeln und Blätter zusätzlich an den 150 echten Zeilen, außerhalb des Repos.
- Quedó pendiente o sin probar: der neue Lauf im Betrieb, danach.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- Nachtrag: #402 ist seit 17:23 in main, `office-machbarkeit-ai` v4 seitdem im Betrieb; #403 seit 17:31, im Betrieb angesehen (Vorschläge, Karte, Flurstücke, Luftbild).
- PR: #404

---

### 2026-12-22 · Adresse auswählen und auf der Karte sehen · Claude
- Qué cambió y por qué: Edgar Martínez, 22.12.2026, 17:08: In einem neuen Projekt fehlte bei der Adresse die Stadt; wie auf anderen Seiten soll man eine Adresse auswählen und auf der Karte sehen. Jetzt erscheinen beim Tippen Vorschläge. Nach dem Wählen stehen Postleitzahl, Ort und Bundesland da, und die Karte zeigt das Haus: amtliche Karte, in Bayern auch Flurstücke, dazu das Luftbild, mit Wegen zu Apple Karten und Google Maps. Der Punkt bleibt an der Angabe und führt die Machbarkeit direkt hin.
  - An zwei Stellen: Angaben zum Projekt (neu und später) und Beginn der Machbarkeit. Eine Adresse, die schon dasteht, sucht das Office auf der Karte und schlägt sie vor; übernehmen tut sie die Person.
  - Freie Angaben und Flurstücke gehen wie bisher. Kennt die Karte die Hausnummer nicht, bleibt die getippte.
- Archivos: `adresse-feld.{js,css}` (neu), `projektbeginn.{js,html}`, `machbarkeit.{js,html}`, `tests/office-adresse.test.mjs` (neu), Browser-Tests `office-projektbeginn` und `office-machbarkeit`, `tests/fixtures/ort-dienste.mjs`, `docs/PROJEKTBEGINN.md`, `docs/MACHBARKEIT.md`, `docs/ESTADO.md`.
- Base de datos: keine Migration (`punkt` steht im vorhandenen Feld der Angabe). Bei einem Projekt die fehlende Stadt eingetragen, wie von Edgar Martínez gesagt; der frühere Wert steht im Verlauf.
- Deploy de funciones: ninguno.
- Cómo se probó: Unit-Tests; Browser mit nachgebauten Diensten (Vorschläge, Pfeiltasten, Verknüpfung lösen, Ausfall des Amts); der echte Dienst im Browser an mehreren Adressen.
- Quedó pendiente o sin probar: auf einem echten iPhone.
- Riesgos o decisiones que necesitan a Gari: der Suchdienst von OpenStreetMap ist kostenlos und ohne Gewähr; antwortet er nicht, tippt man die Adresse wie bisher.
- PR: #403

---

### 2026-12-22 · Machbarkeit: liest vollständig, sagt, was fehlt, und schneller · Claude
- Qué cambió y por qué: Der erste ganze Lauf im Betrieb stimmte mit den bekannten Werten überein, ließ aber eine von rund 25 Nummern des Textteils aus, brauchte zwei Minuten und fand den Baugrund nicht.
  - **Vollständig:** Der Leser nennt jetzt auch die Nummern der Seite. Hat eine keine Zeile, liest das Office genau diese noch einmal.
  - **Fehlt noch:** Verweist der Plan auf eine Unterlage, die nicht dabei ist (örtliche Bauvorschriften, Stellplatzsatzung), steht das da; liegt sie schon beim Projekt, reicht ein Klick.
  - **Mehrere Unterlagen:** Verbindliches zuerst. Übersichten, Konzepte und Bauvoranfragen stehen dabei, werden aber nicht als Festsetzungen gelesen. Passt die beste Planzeichnung nicht auf das Kataster, versucht es die nächste.
  - **Örtliche Bauvorschriften:** Höhe, Dach und Neigung von Gauben, Querhäusern, Garagen und Carports bestimmen nicht mehr das Haus; ein verbotenes Dach fällt heraus.
  - **Schneller:** Gescannte Seiten sehen mehrere Arbeiter zugleich an, und das Lesen beginnt, während die übrigen Seiten noch angesehen werden. Es läuft weiter, wenn man den Tab wechselt.
  - **Baugrund** in Baden-Württemberg vom LGRB: geologische Einheit und Baugrundgefahren (Rutschung, Setzung, Hebung, Karst), je mit dem, was es für den Entwurf heißt.
  - Eine Unterlage, die man gleich nach dem Lauf nachreichte, wurde abgelegt, aber nicht gelesen. Behoben.
- Archivos: `machbarkeit.{js,html}`, `machbarkeit-{kern,unterlage,umgebung}.js`, `supabase/functions/office-machbarkeit-ai/{core.mjs,index.ts}`, Tests, `docs/MACHBARKEIT.md`, `docs/ESTADO.md`.
- Base de datos: nichts.
- Deploy de funciones: `office-machbarkeit-ai` (v4), noch nicht; nach dem Merge. Die Seite kommt auch mit der bisherigen Fassung zurecht.
- Cómo se probó: 28 Unit-Tests und 9 Browser-Tests der Machbarkeit; der Dienst des LGRB im Browser an fünf Orten.
- Quedó pendiente o sin probar: der Lauf im Betrieb mit allen Unterlagen eines Projekts, danach.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- Nachtrag: #401 (Projektleitung im Dialog «Mitglieder») ist seit 17:14 in main.
- PR: #402

---

### 2026-12-22 · Projektleitung im Dialog «Mitglieder»; gescannte PDF in Listen und Produktbibliothek · Claude
- Qué cambió y por qué:
  - Edgar Martínez, 22.12.2026, 17:03: In einem neuen Projekt ließ sich eine Kollegin nicht als Projektleitung eintragen. Wählen konnte man sie nur beim Anlegen. Jetzt steht sie oben im Dialog «Mitglieder» (Projekte → Projekt); ändern darf sie, wie in der Datenbank, die Büroleitung oder wer das Projekt leitet. Wer leitet, kommt von selbst ins Team. Die Karte des Projekts nennt die Projektleitung.
  - Gescannte Seiten in PDF blieben beim Übernehmen in die Mustermappe und beim Einlesen in die Produktbibliothek weiß, wenn die Schrift als Fax- oder JBIG2-Bild liegt: pdf.js braucht dafür eigene Entschlüsseler. Gefunden an der Machbarkeit; Pages ist nicht betroffen (ältere Fassung, sie bringt sie mit).
- Archivos: `app/office-projects.js`, `app/index.html`, `projektdokumente.{js,html}`, `produktbibliothek.{js,html}`, `tests/office-produkt-import.test.mjs`, `tests/browser/office-app-boot.chromium.mjs`, zwei Tests mit der neuen Fassung.
- Base de datos: keine Migration. In zwei Projekten Projektleitung und Team nach Angabe von Edgar Martínez eingetragen.
- Deploy de funciones: ninguno.
- Cómo se probó: Unit-Tests; Browser `office-app-boot` (Projektleitung wählen, kommt ins Team).
- Quedó pendiente o sin probar: eine echte gescannte PDF in der Mustermappe.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- Nachtrag: #400 (Machbarkeit neu) ist seit 16:52 in main; `office-machbarkeit-ai` und `office-werkzeug-lesen` danach am 22.12.2026 bereitgestellt, die Seiten mit main verglichen. Der erste ganze Lauf im Betrieb ging durch.
- PR: #401

---

### 2026-12-22 · Machbarkeit neu: Adresse und Bebauungsplan, den Rest macht das Office · Claude
- Qué cambió y por qué: Edgar Martínez, 22.12.2026, 15:29: «lo más conveniente sería que yo solo ponga la dirección y si tengo el B-plan que suba ese documento y listo, todo lo demás se hace solo. después yo corrijo.» Das Werkzeug ist dafür neu gebaut, nach einem gründlichen Blick auf das, was andere Werkzeuge dieser Art können.
  - **Ort:** Adresse oder Flurstück gibt Grundstück, Nachbarn, Straßen und Gelände in 3D, aus amtlichen offenen Diensten. In Bayern, wo es Flurstücke nur als Karte gibt, liest das Office die Grenze aus der Karte. Ist das Flurstück nicht sicher, fragt es, statt zu raten.
  - **Bebauungsplan:** Das Office findet die Planzeichnung unter vielen Seiten, liest Maßstab und Baugrenzen und legt sie über die Häuser passend auf das Kataster. Was gelesen ist, zählt sofort; unter «Bitte ansehen» steht nur, was sich widerspricht. Kein «Stimmt» je Zeile mehr. Ohne Plan nach § 34 BauGB aus den Nachbarn.
  - **Modell:** Haus ziehen, Wände und Höhe an Griffen, Schnitt mit den Höhen des Plans, Baurecht rechnet mit; Auflagen nach Themen als erlaubt, Pflicht, Grenze oder nicht erlaubt.
  - **Kosten und Zeit** bei jeder Änderung neu: DIN 276 aus eigenen Kostenberechnungen mit Baupreisindex, Honorar nach HOAI 2021, Flächen nach DIN 277, Termine aus den Mustern des Büros.
  - **Umgebung:** Hochwasser, Starkregen, Lärm, Schutzgebiete, Denkmal, Boden, Gelände, Nachbarschaft, Sonne, je mit einem Satz für den Entwurf und der Quelle.
  - **Bericht** auf A3 mit Modell, Lageplan, Varianten, Schnitt, Kosten, Terminen und Umgebung; DXF und IFC in amtlichen Koordinaten.
- Archivos: `machbarkeit*.js`, `machbarkeit.{html,css}` (neu: `-ort`, `-umgebung`, `-kosten`, `-3d`, `-erkennen`, `-unterlage`), `supabase/functions/office-machbarkeit-ai/{core.mjs,index.ts}`, `supabase/functions/_office/werkzeug-lesen.mjs`, `tests/office-machbarkeit.test.mjs`, `tests/browser/office-machbarkeit.chromium.mjs`, `tests/fixtures/{ort-dienste,plan-bild}.mjs`, `.github/workflows/verify-romy-browser.yml` (three.js), `docs/MACHBARKEIT.md`, `docs/ESTADO.md`.
- Base de datos: nichts. Alte Studien öffnen weiter; ihr «offen» zählt jetzt als gelesen.
- Deploy de funciones: `office-machbarkeit-ai` und `office-werkzeug-lesen`, noch nicht; nach dem Merge.
- Cómo se probó: 25 Unit-Tests und 8 Browser-Tests mit einem erfundenen Ort und nachgebauten Diensten; dazu der Stand des Zweigs an echten Diensten und einem echten gescannten Bebauungsplan, ohne etwas zu speichern.
- Quedó pendiente o sin probar: ein ganzer Lauf im Betrieb; das IFC in Archicad; der Stift auf dem iPad. Bebauungspläne im Portal der Länder finden (die Datei legt man noch selbst dazu). Flurstücke außerhalb von Bayern und Baden-Württemberg.
- Riesgos o decisiones que necesitan a Gari: die Dienste der Länder und von OpenStreetMap antworten ohne Gewähr; fällt einer aus, steht «nicht abgefragt» da.
- Nachtrag: #399 (Lesen v3) ist seit 16:11 in main, `office-machbarkeit-ai` v3 danach am 22.12.2026 bereitgestellt.
- PR: #400

---

### 2026-12-22 · Machbarkeit: das Lesen sieht mehr und prüft sich selbst · Claude
- Qué cambió y por qué: Edgar Martínez, 22.12.2026, 15:29: jede gelesene Festsetzung einzeln zu bestätigen spart keine Zeit. Das Werkzeug wird deshalb neu gebaut (folgt in einem eigenen PR); dies ist der Teil auf dem Server, vorab, damit sich das Neue am echten Lesen prüfen lässt.
  - `office-machbarkeit-ai` v3: ordnet viele gescannte Seiten zuerst nach ihren Köpfen (`seiten`), liest Ausschnitte je Baufenster samt dessen Nummer und eigener Zone, nennt zu jeder Festsetzung die Wirkung (erlaubt, Pflicht, Grenze, nicht erlaubt) und eine Kurzfassung, und liest Höhen und Wohnungen ein zweites Mal, ohne die erste Antwort zu kennen (`zweitlesung`).
  - Zwei Arten mehr: Firstrichtung und Größe des Grundstücks. Die heutige Seite ruft weiter nur `festsetzungen` und bekommt dieselben Felder wie bisher, dazu die neuen.
- Archivos: `supabase/functions/office-machbarkeit-ai/{core.mjs,index.ts}`, `machbarkeit-kern.js`, `machbarkeit.html`, `tests/office-machbarkeit.test.mjs`.
- Base de datos: nichts.
- Deploy de funciones: `office-machbarkeit-ai`, noch nicht; nach dem Merge.
- Cómo se probó: Unit-Tests (Ausschnitte, Zonen, Übersichtsbögen, Wirkung, zweite Lesung), `deno check`.
- Quedó pendiente o sin probar: das neue Lesen an einem echten Bebauungsplan im Betrieb.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- Nachtrag: #397 (eine Karte für den Muster-Planner) ist seit 14:59 in main, #398 (Hochladen) seit 15:19; beide sind veröffentlicht, #398 mit der Datei im Betrieb verglichen.
- PR: #399

---

### 2026-12-22 · Machbarkeit: Hochladen ging nicht · Claude
- Qué cambió y por qué: Edgar Martínez, 22.12.2026, 15:09: der Bebauungsplan ließ sich nicht hochladen. Fehler im Werkzeug: Es legte Dateien unter einem Pfad ohne das Projekt ab, den der Speicher zu Recht ablehnt. Jetzt derselbe Pfad wie auf dem Desktop des Projekts. Und wie gewünscht mehrere Dateien auf einmal: Als Hintergrund kommt der Lageplan oder Bebauungsplan, die anderen liegen beim Projekt.
  - Der Test hatte es nicht gemerkt, weil der nachgebaute Speicher jeden Pfad annahm. Er prüft ihn jetzt wie die echte Regel; das gilt für alle Browser-Tests.
- Archivos: `machbarkeit.js`, `machbarkeit.html`, `tests/browser/fixtures/fake-supabase-db.js`, `tests/browser/office-machbarkeit.chromium.mjs`.
- Base de datos: nichts.
- Deploy de funciones: ninguno.
- Cómo se probó: Browser `office-machbarkeit` (zwei Dateien zugleich, Pfad geprüft), alle Unit-Tests. Der Pfad gegen die Regeln des echten Speichers gelesen.
- Quedó pendiente o sin probar: der erste echte Upload im Office.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: #398

---

### 2026-12-22 · Muster-Planner: eine Karte unter Werkzeuge · Claude
- Qué cambió y por qué: Edgar Martínez, 22.12.2026, 14:48: vier Karten «Muster-Planner» unter Werkzeuge; besser eine, wie beim Terminplan. Jetzt steht dort eine Karte, dahinter (`#section=planners`) die Muster LPH 1 und 2, LPH 3, LPH 5, LPH 6 und 7, je mit Fassung, Zahlen, «Muster ansehen» und «Anleitung». «‹ Muster-Planner» in der Leiste des Musters führt dorthin zurück. Dazu: Tage in den Projektterminplänen deutsch (08.12.2026 statt 2026-12-08), Karten einer Reihe gleich hoch.
- Archivos: `app/shell.js`, `app/app.js`, `app/office-projects.js`, `app/work.js`, `app/office.css`, `vergabe-hilfe.html`, `docs/LPH5-AUFGABENBIBLIOTHEK.md`, `docs/LPH67-AUFGABENBIBLIOTHEK.md`, `docs/ESTADO.md`, Tests.
- Base de datos: nichts. Nachgetragen: `20261222170000_office_machbarkeit_reiter.sql` (#396) ist am 22.12.2026 angewandt.
- Deploy de funciones: ninguno. Nachgetragen: `office-machbarkeit-ai` und `office-werkzeug-lesen` aus #396 sind am 22.12.2026 bereitgestellt.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (Fassung und Zahlen der Liste gegen die Bibliotheken); Browser `office-werkzeug`, `office-musterplanner`, `office-lph2-anlegen`.
- Quedó pendiente o sin probar: die iPhone-App (die Liste gehört dort zum Reiter «Tools», wie die Terminpläne).
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: #397

---

### 2026-12-22 · Machbarkeit: vom Lageplan bis zum A3-Blatt, selbst gebaut · Claude
- Qué cambió y por qué: Edgar Martínez, 22.12.2026, 11:22: ein Werkzeug für die Phasen vor dem Entwurf, «quiero que todo lo hagamos nosotros». Welche Häuser passen auf ein Grundstück, was kostet jeder Quadratmeter an Licht und Blick, und wie sagt man es dem Auftraggeber auf einem Blatt.
  - **Grundstück:** Lageplan (PDF oder Bild) nachzeichnen, mit Maßstab über zwei Punkte, oder DXF einlesen; Baufenster auf den Zentimeter, Zonen mit eigener Höhe, Gelände aus Höhenpunkten, Nachbarhäuser, Straße.
  - **Festsetzungen:** die KI liest Bebauungsplan, Textteil und örtliche Bauvorschriften und nennt jede Zeile mit Ziffer, Seite und wörtlichem Zitat; was sie nicht belegt, fällt weg. Gerechnet wird nur, was jemand mit «Stimmt» bestätigt.
  - **Varianten:** einige Zehntausend geprüft, übrig bleiben bis zu fünf: je die beste mit mindestens 100, 95, 90, 85 und 80 % der größten Fläche, nach dem, was hier zählt (Blick, Licht zwischen den Häusern, Sonne, Freiraum). Jede lässt sich im Plan ändern; daneben steht, welche Regel wie weit nicht passt. Sonne und Schatten zu jeder Stunde.
  - **Blätter:** A3 quer mit Baurecht, Vergleich, Empfehlung, Zeit (aus den Mustern) und Kosten (aus eigenen Kostenberechnungen); DXF mit Ebenen und IFC4 mit Geschossen.
  - **Baurecht, nachgelesen am 22.12.2026:** § 5 LBO Baden-Württemberg (Fassung 16.03.2026) und Art. 6 BayBO (ab 01.05.2026).
- Archivos: `machbarkeit.html`, `machbarkeit.js`, `machbarkeit-kern.js`, `machbarkeit-bild.js`, `machbarkeit-zeichnen.js`, `machbarkeit-blatt.js`, `machbarkeit.css`, `docs/MACHBARKEIT.md`, `supabase/functions/office-machbarkeit-ai/` (alle neu), `supabase/functions/_office/werkzeug-lesen.mjs`, `supabase/config.toml`, `app/work.js`, `app/shell.js`, `app/work-lens.js`, `app/office-projects.js`, `app/office-werkzeug.js`, `office-uebersicht.js`, `anleitungen.json`, Tests.
- Base de datos: migración `20261222170000_office_machbarkeit_reiter.sql` (nur die Liste der erlaubten Reiter wird um «machbarkeit» länger, keine Zeile ändert sich) — nach dem Merge; beim Schreiben noch nicht angewandt. Die Tabelle `office_machbarkeiten` steht seit `20261222140000`.
- Deploy de funciones: nach dem Merge `office-machbarkeit-ai` (neu) und `office-werkzeug-lesen`; beim Schreiben noch nicht. Nachgetragen: #394 und #395 sind seit dem 22.12.2026 auf `main`, `office-projekt-check` daraus ist bereitgestellt.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (neu `tests/office-machbarkeit.test.mjs`, 15 Fälle mit erfundenem Grundstück); Browser `office-machbarkeit` (6 Fälle, auch iPhone). Außerhalb des Repos mit einer eigenen Studie des Büros abgeglichen: Flächen von fünf Varianten auf ein Prozent, Verbauung auf ein Grad, Sonne auf rund eine halbe Stunde. IFC und DXF mit fremden Bibliotheken geprüft, ohne Fehler.
- Quedó pendiente o sin probar: das Lesen eines echten Bebauungsplans; das Öffnen der IFC in Archicad; Zeichnen mit dem Stift auf einem echten iPad. Später: amtliche Umgebung (Flurstücke, 3D-Gebäude), § 34.
- Riesgos o decisiones que necesitan a Gari: ninguno; es ist eine erste Antwort und ersetzt keine Prüfung des Baurechts.
- PR: #396

---

### 2026-12-22 · «Braucht Sie»: Entscheidungen vom selben Tag in einer Karte · Claude
- Qué cambió y por qué: der erste schreibende Lauf des Projekt-Checks (22.12.2026, 14:10 Uhr) war inhaltlich richtig: Ort, Auftraggeber und Maßnahme mit Fundstelle, die neun Monate eines Versorgers als Erkenntnis beim Muster, als Frage im eigenen Projekt und als Hinweis in einem zweiten. In einem Projekt standen aber sieben Karten für eine einzige Bemusterung, und die Frage zum Netzanschluss kam doppelt.
  - Entscheidungen, die am selben Tag fällig sind, stehen in einer Karte mit den ersten vier Themen.
  - Gibt es zu einem Vorgang schon einen genaueren Hinweis, fragt das Office nicht noch einmal allgemein.
- Archivos: `projekt-check-kern.js` mit Kopie, `app/index.html`, `leitidee.html`, `wochen.html`, `projektbeginn.html`, Tests.
- Base de datos: nichts. Der Zeitplan `office_projekt_check_eilig_v1` läuft seit dem 22.12.2026, 14:06 Uhr, wieder; die sieben alten Zeilen beendet der nächste Lauf selbst.
- Deploy de funciones: `office-projekt-check` nach dem Merge; beim Schreiben noch nicht. Nachgetragen: `office-projekt-check` aus #394 am 22.12.2026.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (ein neuer Fall); Browser `office-braucht-sie`.
- Quedó pendiente o sin probar: nichts.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: #395

---

### 2026-12-22 · Das Büro nach Wochen: alle Projekte nebeneinander, auch beim Anlegen eines neuen · Claude
- Qué cambió y por qué: Edgar Martínez, 22.12.2026, 11:22, zur Sicht des ganzen Büros nach Wochen: «me parece clave». Beim Anlegen zeigt das Office, wohin ein Projekt fällt; jedem Auftraggeber seine Entscheidungen, zuerst die, die nicht warten können. Zwei Projekte in derselben Phase zur selben Zeit sind normal: das Office zeigt es und warnt nicht. Gezählt werden Vorgänge, nie Stunden und nie Personen.
  - **Neue Seite unter Werkzeuge:** Projekte mal Kalenderwochen, je Woche eine Säule (im Büro, bei anderen), schwarze Rauten für Abgaben, violette für Entscheidungen des Auftraggebers, Betriebsferien schraffiert. Ein Klick auf eine Woche zeigt, was fällig ist, was im Büro läuft und worauf das Projekt wartet. Quartal, Halbjahr oder Jahr; alle Projekte oder die eigenen.
  - **Entscheidungen der Auftraggeber** je Projekt, nach dem Puffer im Terminplan geordnet; «Als Text kopieren» gibt die Liste ohne den Puffer für eine Nachricht.
  - **Im Projektbeginn** steht neben der Vorschau, was zur gleichen Zeit läuft und welche Abgaben in dieselbe Woche fallen.
  - **Projekt-Check nach dem zweiten Probelauf (13:47 Uhr, alle fünf Projekte ohne Fehler, nur lesend):** er nannte «zwei statt drei Arbeitstage» aus dem eigenen Terminplan als Fund, und eine Stelle mit neun Monaten Vorlauf bei einem Versorger übersah er, weil in demselben Beitrag viele andere Fristen vorher stehen. Seitdem sucht er genannte Dauern statt einzelner Wörter und nimmt zuerst, was nach Lieferung, Vorlauf oder Bearbeitung klingt. Es zählt nur, was jemand von außen nennt oder was wirklich gebraucht wurde, ab fünf Arbeitstagen Unterschied. Das Projekt, in dem es steht, fragt auch dann, wenn sein Terminplan den Vorgang noch nicht kennt, und legt daraus auf Wunsch eine Aufgabe an. Angaben, die er nur zum Teil gefunden hat, ergänzt er aus späteren Unterlagen.
  - **Eine Regel für beide Stellen:** was eine Abgabe ist, sagt `projekt-check-kern.js`. Eine interne Freigabe und was Fachplaner liefern, zählt seitdem nirgends mehr als Abgabe des Büros.
- Archivos: `supabase/functions/_office/projekt-check.mjs`, `app/braucht-sie.js`, `docs/BRAUCHT-SIE.md`, `wochen.html`, `wochen.js`, `wochen-kern.js`, `wochen-bild.js`, `wochen.css`, `docs/WOCHEN.md` (alle neu), `projektbeginn.html`, `projektbeginn.js`, `projektbeginn.css`, `projekt-check-kern.js` mit Kopie, `app/shell.js`, `app/office-projects.js`, `app/office-werkzeug.js`, `anleitungen.json`, Tests.
- Base de datos: nichts; die Seite liest nur `office_projects` und `office_terminplan_instances`.
- Deploy de funciones: `office-projekt-check` nach dem Merge; beim Schreiben noch nicht. Nachgetragen: #393 ist seit dem 22.12.2026, 13:45 Uhr, auf `main`; `office-projekt-check`, `office-werkzeug-lesen` und `office-wissen-pflege` daraus sind bereitgestellt.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (neu `tests/office-wochen.test.mjs`); Browser `office-wochen` (5 Fälle mit erfundenen Projekten, auch iPhone und die Vorschau im Projektbeginn) und `office-projektbeginn` (6). Mit Kopien der echten Terminpläne nur lesend gerechnet: die Zahlen je Woche stimmen, die Betriebsferien erscheinen.
- Quedó pendiente o sin probar: der Blick mit den echten Projekten im Office.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: #394

---

### 2026-12-22 · Leitidee: Leitsatz, prüfbare Sätze, Notizbuch mit Skizzen; Kostenvorgabe aus den Angaben · Claude
- Qué cambió y por qué: Edgar Martínez, 22.12.2026, 11:22: «una propuesta excelente … lo podemos ligar también con teoría, o fotos de referencia … como una libreta de ideas en las que se basa el concepto del proyecto … no deberíamos perderlo de vista».
  - **Neuer Reiter «Leitidee»** nach dem Panorama: ein Leitsatz, drei bis fünf Sätze, die man im Plan oder im Bild sieht, und ein Notizbuch (Notiz, Bild, Skizze, Referenz, Theorie). Skizzieren mit Stift, Finger oder Maus, auch über einem Bild wie auf Transparentpapier. Einträge lassen sich einem Satz zuordnen und aus anderen Projekten übernehmen. Ein Blatt A4 zum Drucken.
  - **«Ist sie noch da?»** statt eines Urteils: je Satz Ja, Schwächer oder Nicht mehr. Die Frage kommt in den fünf Arbeitstagen vor einer Abgabe unter «Braucht Sie», steht neben jeder Entscheidung (Vorlage und Details) und in der Kostenberechnung; liegt diese über der Vorgabe, steht sie offen da.
  - **Der Leitsatz steht unter dem Projektnamen** im Panorama. Der Assistent liest Leitsatz, Sätze, die letzte Prüfung und das Notizbuch. Die Wissenspflege überspringt den Ordner «Leitidee».
  - **Kostenvorgabe:** dieselbe Zahl steht nur einmal im Projekt. Die Kostenberechnung bietet sie aus den Angaben an (brutto wird umgerechnet); der nächtliche Check vergleicht im selben Umfang (etwa KG 300 und 400) und auf derselben Basis und fragt erst über drei Prozent.
  - **Projekt-Check nach dem ersten Lauf mit KI (nur lesend, 13:28 Uhr):** er fand Auftraggeber, Ort und Maßnahme in den Unterlagen richtig, mit Fundstelle; in einem Projekt lief die Antwort über ihre Grenze. Seitdem gehen höchstens fünf Fragen je Aufruf ans Modell, eine abgeschnittene Antwort gilt als Fehler (nach drei gleichen wartet das Projekt auf neuen Text), und beim ersten Mal zählt auch, was schon länger im Projektwissen steht.
- Archivos: `leitidee.html`, `leitidee.js`, `leitidee-kern.js`, `leitidee-streifen.js`, `leitidee-skizze.js`, `leitidee.css`, `leitidee-streifen.css`, `docs/LEITIDEE.md` (alle neu), `projekt-check-kern.js` mit Kopie, `app/work.js`, `app/shell.js`, `app/work-lens.js`, `app/braucht-sie.js`, `app/braucht-sie.css`, `app/office-werkzeug.js`, `projektdokumente.js`, `kostenberechnung.js`, `supabase/functions/_office/projekt-check.mjs`, `_office/werkzeug-lesen.mjs`, `_office/wissen-pflege.mjs`, `supabase/functions/office-projekt-check/index.ts`, `anleitungen.json`, Tests.
- Base de datos: sin migración nueva; die drei Tabellen (`office_leitideen`, `office_leitidee_eintraege`, `office_leitidee_pruefungen`) stehen seit `20261222140000`. Auf Wunsch von Edgar Martínez eingetragen: Guthaben bei OpenAI 19,98 $ (abgelesen 22.12.2026, 13:26 Uhr); seither antwortet die KI wieder.
- Deploy de funciones: nach dem Merge `office-projekt-check`, `office-werkzeug-lesen`, `office-wissen-pflege`; beim Schreiben noch nicht. Nachgetragen: `office-projekt-check` aus #392 am 22.12.2026.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (neu `tests/office-leitidee.test.mjs`); Browser `office-leitidee` (9 Fälle mit erfundenen Projekten: leeres Blatt, Prüfen, Notizbuch, Skizze, andere Projekte, iPhone, in Work, neben einer Entscheidung, vor dem Sparen).
- Quedó pendiente o sin probar: Zeichnen mit einem echten Stift auf dem iPad; der erste schreibende Lauf des Projekt-Checks.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: #393

---

### 2026-12-22 · Projekt-Check: Merker je Projekt, Pause nach einem Fehler, Mitteilung, wenn die KI nicht antwortet · Claude
- Qué cambió y por qué: beim ersten Probelauf mit echten Projekten (nur lesend) kamen zwei Dinge heraus. Erstens antwortet OpenAI seit dem 21.12.2026, 23:03 Uhr, auf jede Anfrage des Office mit 429 (die Wissenspflege der Nacht, die Verdichtung des Assistenten und der Probelauf scheiterten daran); niemand hat es gemerkt. Zweitens hätte ein Projekt, zu dem das Modell nichts findet, tagsüber alle zehn Minuten wieder gefragt.
  - **Merker je Projekt:** `lauf:projekt-check` in `office_projekt_fragen` (Status «erledigt», keine Frage) hält fest, bis wann alles gelesen ist. Geschrieben wird er erst, wenn der ganze Lauf durch ist; scheitert er vorher, liest der nächste das Liegengebliebene.
  - **Nach einem Fehler** wartet das Projekt knapp eine Stunde. Die festen Regeln laufen auch ohne KI.
  - **Mitteilung an die Admins**, höchstens eine am Tag und nur tagsüber, wenn OpenAI ablehnt, mit dem Grund (Guthaben oder Monatslimit, Schlüssel).
- Archivos: `supabase/functions/_office/projekt-check.mjs`, `supabase/functions/office-projekt-check/index.ts`, `docs/BRAUCHT-SIE.md`, `docs/ESTADO.md`, Tests.
- Base de datos: sin migración nueva. Nachgetragen: die Migrationen `20261222121500` (Muster LPH 1 und 2, geprüft: 34 Vorgänge, Inhalt gleich der Datei), `20261222140000` (sieben Tabellen, RLS aktiv, anon ohne Rechte) und `20261222160000` (Zeitplan) sind am 22.12.2026 angewandt. Der Zeitplan «eilig» steht bis zu diesem Deploy still.
- Deploy de funciones: `office-projekt-check` nach dem Merge; beim Schreiben noch nicht. Nachgetragen, alle am 22.12.2026: `office-dokumente-ai`, `office-muster-mcp`, `office-muster-abgleich` (#387 bis #390), `office-projekt-check`, `office-abgleich`, `office-push`, `office-werkzeug-lesen` (#391).
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (zwei neue Fälle: ohne Fund erst bei neuem Text wieder; OpenAI antwortet nicht); im CI derselbe Ablauf gegen das echte Schema.
- Quedó pendiente o sin probar: der erste echte Lauf mit KI, sobald OpenAI wieder antwortet.
- Riesgos o decisiones que necesitan a Gari: Guthaben oder Monatslimit bei OpenAI prüfen.
- PR: #392

---

### 2026-12-22 · «Braucht Sie»: drei Fragen, die sich auch selbst beantworten; Terminplan festlegen; Erkenntnisse für die Muster · Claude
- Qué cambió y por qué: Edgar Martínez, 22.12.2026, 11:22: die Fragen gehören in «Braucht Sie» jedes Projekts und sollen sich aus Unterlagen und Wissen selbst beantworten («las secciones tienen que hablar entre ellas»); Hinweise folgen dem Terminplan («la siguiente semana tienes esta entrega …»); Funde wie neun Monate beim Versorger gehen als Hinweis an die Projekte und in einen Abschnitt bei den Mustern, den er einzeln entscheidet; ein Terminplan bleibt nach der Freigabe fest.
  - **«Braucht Sie» im Panorama** (vorher «Für dich»): höchstens drei Karten nach Gewicht, aus festen Regeln ohne KI; Antworten in Sekunden, mit Wirkung: Ist-Termin in den Terminplan, Aufgabe aus «Noch niemand», Freitext ins Projektwissen, «Später», «Nicht nötig», Rückgängig. Überfällige Aufgaben stehen in einer Zeile. Nie eine Aussage über eine Person.
  - **Antworten aus Dokumenten und Wissen:** die neue Funktion `office-projekt-check` läuft nachts und tagsüber, sobald neue Unterlagen gelesen sind. Nur eine Antwort mit wörtlichem Zitat zählt; Angaben werden «belegt» mit Fundstelle; «Stimmt nicht» öffnet die Frage wieder.
  - **Dauern zwischen Projekten:** weicht eine genannte Dauer um mehr als ein Drittel vom Muster ab, entsteht eine Erkenntnis beim Muster, eine Frage in den Projekten, die den Vorgang noch vor sich haben, und ein Hinweis, den der Assistent im Chat kennt. Muster und Terminpläne ändern sich nie von selbst.
  - **Terminplan festlegen** (LPH 1 bis 5): Vorschlag, Fassung mit Basisplan, danach Termine nur mit neuer Fassung und Grund; «Verwerfen» bringt die festgelegten Termine zurück.
  - **Angaben zum Projekt** im Panorama; auf dem Schreibtisch je geleitetem Projekt die wichtigste Frage; der Assistent liest beim Terminplan Angaben, offene Fragen und Leitidee mit.
- Archivos: `projekt-check-kern.js`, `terminplan-festlegen.js`, `app/braucht-sie.js`, `app/braucht-sie.css`, `app/muster-erkenntnisse.js`, `supabase/functions/office-projekt-check/`, `supabase/functions/_office/projekt-check.mjs` (alle neu), `app/work.js`, `app/planner-bibliothek-dialog.js`, `app/bandeja.js`, `app/ahora.js`, `app/office-projects.js`, `app/shell.js`, `terminplan.html`, `supabase/functions/office-abgleich/index.ts`, `supabase/functions/office-push/core.mjs`, `supabase/functions/_office/werkzeug-lesen.mjs`, `supabase/config.toml`, `docs/BRAUCHT-SIE.md`, `docs/TERMINPLAN-FESTLEGEN.md` (neu, im Assistenten), Tests.
- Base de datos: migración `20261222160000_office_projekt_check_zeitplan.sql` (Geheimnis des Laufs, Mitteilung an die Projektleitung, zwei Zeitpläne; keine Tabelle, keine Zeile eines Projekts) — aplicada en Supabase: beim Schreiben dieses Eintrags noch nicht.
- Deploy de funciones: nach dem Merge zuerst `office-projekt-check`, `office-abgleich`, `office-push`, `office-werkzeug-lesen`, dann die Migration; beim Schreiben noch nicht.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (neu `tests/office-projekt-check.test.mjs`, 16 Fälle); Browser `office-braucht-sie` (7) und `office-terminplan-festlegen` (2) mit erfundenen Projekten, dazu 16 vorhandene Browser-Dateien; im CI derselbe Lauf gegen das echte Schema (`tests/local/office-projekt-check.local.mjs`). Nur lesend mit Kopien der drei echten Terminpläne gerechnet: je Projekt ein bis drei Fragen, die passen.
- Quedó pendiente o sin probar: der erste Lauf mit echten Unterlagen (zuerst mit `{probe:true}`); Kosten gegen Vorgabe rechnet erst mit, wenn die Summe der Kostenberechnung dazukommt.
- Riesgos o decisiones que necesitan a Gari: die laufenden Terminpläne stehen als «Vorschlag», bis jemand sie festlegt.
- PR: #391

---

### 2026-12-22 · Projektbeginn: ein neues Projekt beginnt vollständig; Angaben zum Projekt · Claude
- Qué cambió y por qué: Edgar Martínez, 22.12.2026, 11:22: ein Projekt soll vollständig beginnen, fast alles zuerst angenommen («hagámoslo así»); die Fragen lassen sich später beantworten und ändern und sind im Projekt zu finden; aus einer Antwort folgt die nächste (privat: der Bauherr entscheidet); Kostenvorgabe mit netto oder brutto; Unterlagen gleich hochladen, das Office sortiert sie; Beispiele in Grau bei «Was muss dieses Haus können?».
  - **Neue Seite `projektbeginn.html`:** elf Fragen und die Unterlagen auf einer Seite, daneben live die Meilensteine mit Datum, Karten, Planliste, Ordner und offene Fragen. Es genügen Nummer, Name und Leistungsphase.
  - **«Projekt einrichten»** legt alles zusammen an, Schritt für Schritt; scheitert einer, laufen die übrigen weiter, «Noch einmal» ergänzt nur das Fehlende. Eine öffentliche Vergabe der Fachplanung ist nicht Teil davon (Sonderfall).
  - **Im laufenden Projekt** (Projekte → «Angaben»): dieselben Fragen, jede speichert für sich; frühere Werte bleiben; fehlt etwas aus dem Muster, ergänzt es ein Klick. «angenommen», «belegt» und «offen» stehen nur dort, wo sie zählen.
  - Planliste der LPH 5 als eigene Vorlage (21 Pläne, 1:50, Details, Türlisten); vorher bekam ein Projekt der LPH 5 die der LPH 3.
  - Der bisherige kleine Dialog «Neues Projekt» entfällt.
- Archivos: `projektbeginn.html`, `projektbeginn.js`, `projektbeginn.css`, `projektbeginn-einrichten.js`, `projektangaben-kern.js` (alle neu), `projektdokumente-kern.js` mit Kopie, `app/office-projects.js`, `app/office-werkzeug.js`, `app/planner-bibliothek-dialog.js` (lädt die Daten neben ihrem Skript), `docs/PROJEKTBEGINN.md` (neu, im Assistenten), `docs/ESTADO.md`, `anleitungen.json`, `.github/workflows/`, Tests.
- Base de datos: migración `20261222140000_office_projekt_angaben_fragen_leitidee.sql`: sieben neue Tabellen mit RLS (`office_projekt_angaben`, `office_projekt_fragen`, `office_muster_erkenntnisse`, `office_leitideen`, `office_leitidee_eintraege`, `office_leitidee_pruefungen`, `office_machbarkeiten`); nichts Vorhandenes ändert sich. Die letzten fünf nutzen die nächsten Änderungen — aplicada en Supabase: beim Schreiben dieses Eintrags noch nicht.
- Deploy de funciones: `office-dokumente-ai` (Kopie des Kerns) nach dem Merge.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (neu `tests/office-projektbeginn.test.mjs`); Browser `office-projektbeginn` (6 Fälle mit erfundenen Projekten: LPH 1 und 2 mit zugesagtem Tag, fast ohne Angaben, vergebene Nummer, LPH 3, 5 und 8, laufendes Projekt, ein Schritt scheitert, iPhone); im CI «Projekt einrichten» gegen das echte Schema mit echten Sitzungen (`tests/local/office-projektbeginn.local.mjs`), Rechte in `tests/sql/office-projektbeginn-acceptance.sql`.
- Quedó pendiente o sin probar: das erste echte Projekt; «Braucht Sie» zeigt die offenen Fragen mit der nächsten Änderung.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: #390

---

### 2026-12-22 · LPH 1 und 2 als Paket: Muster-Terminplan, Muster-Planner, Anleitung, Planliste · Claude
- Qué cambió y por qué: Edgar Martínez, 22.12.2026, 11:22: für neue Projekte auch LPH 1 und 2 als Paket, Muster-Planner und Terminplan; eher intern, um die zugesagten sechs bis acht Wochen zu halten. Der Umfang folgt dem, was das Büro in seinen Verträgen für LPH 1 und 2 zusagt (Zwischenpräsentation, Schlusspräsentation, Übergabe). Eine öffentliche Vergabe der Fachplanung ist ein Sonderfall und steht nicht im Muster.
  - **Muster-Terminplan LPH 1 und 2 v0.1** (Phase «LPH2», im Office «LPH 1 und 2»): 34 Vorgänge und Meilensteine, acht Wochen bis zur Schlusspräsentation. Beim Anlegen das zugesagte Datum eintragen: die Dauern passen sich in ihrer Spanne an, M06 liegt auf dem Tag; kürzer als sechs Wochen geht es nicht, dann nennt das Office den frühesten Tag. Übrige Zeit liegt als Puffer davor. Arbeitsmodell nur, wenn vereinbart.
  - **Aufgabenbibliothek LPH 1 und 2 v0.1:** 4 Abgaben, 31 Karten, 169 Prüfpunkte, Codes L1 und L2; jede Grundleistung (HOAI Anlage 10, LPH 1 a bis e, LPH 2 a bis i) und jeder Vorgang hat eine Karte. Muster-Planner unter Werkzeuge, «Aus der Bibliothek …» im Projekt, Phasenwechsel (LPH 1 und 2), nächtlicher Musterabgleich und Muster-Connector kennen sie.
  - **Anleitung** `planner-lph2-hilfe.html` und `shared/codes-lph2.js`, beide aus dem Skript.
  - **Listen:** eigene Planliste der LPH 1 und 2 (14 Pläne, Nummern mit der Phase 2), Ausgaben aus den vier Abgaben.
  - Der Kern der Bibliotheken steht jetzt einmal (`scripts/bibliothek-kern.mjs`); die Daten der LPH 5 sind Byte für Byte gleich geblieben.
- Archivos: `scripts/lph2/` (neu: `muster.mjs`, `bibliothek.mjs`, `anleitung.mjs`), `scripts/bibliothek-kern.mjs` (neu), `scripts/lph5-bibliothek/bibliothek.mjs`, `app/data/muster-planner-lph2-v0.1.json` (neu, mit Kopie im Muster-Connector), `planner-lph2-hilfe.html`, `muster-planner-lph2.html`, `shared/codes-lph2.js` (neu), `office-core.js` (Spannen, zugesagtes Datum, `phasenName`), `app/office-projects.js`, `app/shell.js`, `app/work.js`, `app/task-detail.js`, `app/office-werkzeug.js`, `app/planner-bibliothek.js`, `terminplan.html`, `phasenwechsel-kern.js`, `projektdokumente-kern.js` (mit Kopie), `projektdokumente.js`, `supabase/functions/office-muster-mcp/`, `supabase/functions/office-muster-abgleich/`, `supabase/functions/_office/muster-abgleich.mjs`, `docs/LPH2-*.md`, `docs/LISTEN-PROJEKTSTART.md`, `docs/PLANNER-KARTEN.md`, `anleitungen.json`, `app/office.css` (Kästchen im Dialog «Neuer Terminplan» in einer Zeile), Versionen, Tests.
- Base de datos: migración `20261222121500_office_terminplan_muster_lph2_v01.sql` (eine neue Zeile in `office_terminplan_templates`, nichts wird geändert oder gelöscht) — aplicada en Supabase: beim Schreiben dieses Eintrags noch nicht.
- Deploy de funciones: nach dem Merge `office-dokumente-ai`, `office-muster-mcp`, `office-muster-abgleich`; beim Schreiben noch nicht.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (1022; neu `tests/office-lph2-paket.test.mjs`: Vorlage und Migration gleich dem Skript, zugesagtes Datum in fünf Lagen, jede Karte findet ihren Vorgang, Planliste und Ausgaben, Anleitung und Codes). Browser mit erfundenen Projekten: neu `office-lph2-anlegen` (zugesagtes Datum, frühester Tag, Arbeitsmodell, Anleitung am Rechner und iPhone), dazu `office-musterplanner`, `office-planner-bibliothek`, `office-planner-board`, `office-planner-karten`, `office-planner-terminplan-sync`, `office-app-boot`, `office-phasenwechsel`, `office-pages`, `office-projektdokumente`, `office-werkzeug`, `office-bauzeitenplan`, `office-vergabeterminplan`. `deno check` der drei Funktionen.
- Quedó pendiente o sin probar: das erste echte Projekt mit dem Paket; Bestand ist nicht ausgearbeitet.
- Riesgos o decisiones que necesitan a Gari: Karten und Prüfpunkte einmal durchsehen (Entwurf).
- PR: #389

---

### 2026-12-22 · Planner: Karten aus der Bibliothek mit einem Klick; zurück in den Terminplan · Claude
- Qué cambió y por qué: Edgar Martínez, 22.12.2026, 11:22, zu «Aus der Bibliothek …»: er dachte, das ginge schon («Corrígelo»). Bisher ließen sich die Karten der LPH 3 und LPH 5 nur im Muster ansehen; in ein Projekt kamen sie nur von Hand.
  - **«Aus der Bibliothek …»** im Planner: Phase wählen, Ergebnis ansehen, anlegen. Buckets, Karten, Prüfpunkte mit Codes und die Verbindung zum Terminplan entstehen zusammen; «Rückgängig» nimmt sie zurück. Vor dem Klick wird nichts geschrieben, vorhandene Karten (auch archivierte) entstehen nicht noch einmal.
  - Zuordnung: ein Vorgang gilt nur als gefunden, wenn ID und Name zusammenpassen, der Code (M01 …) passt oder ein Name eindeutig ist. In einem gewachsenen Terminplan heißt dieselbe ID oft etwas anderes; das zeigte die Probe mit drei echten Plänen. Zweifelhaftes steht oben mit Vorschlag, eine Person entscheidet. Bedingte Karten sind abgewählt, vergangene lassen sich als erledigt anlegen, die der Projektleitung auf Wunsch gleich zuweisen, Karten von vor dem Terminplan nachträglich verbinden.
  - **Schließen mit offenen Prüfpunkten:** eine Karte der Bibliothek darf schließen; was nicht abgehakt ist, steht danach als «nicht gemacht» beim Punkt (Board und Karte). Andere Aufgaben ohne Rückfrage wie bisher.
  - **Rückweg:** sind alle Karten eines Vorgangs erledigt, bietet eine Zeile über dem Board an, ihn im Terminplan abzuschließen (Stand und Ist-Ende; geplante Termine bleiben). Mit Prüfung der Version des Plans.
  - CI: die Browser-Tests laufen in drei Läufen nebeneinander (`chromium`, `chromium-chat`, `chromium-team`), dieselben Tests.
- Archivos: `app/planner-bibliothek.js` (neu, ohne Oberfläche), `app/planner-bibliothek-dialog.js` (neu), `app/work.js` (office95), `app/task-detail.js` (office9), `app/task-detail.css` (v8), `app/work-buckets.css` (v5), `app/index.html`, `docs/PLANNER-KARTEN.md` (neu, im Assistenten über `anleitungen.json`), `docs/ESTADO.md`, `.github/workflows/verify-romy-browser.yml`, `tests/office-planner-bibliothek.test.mjs` (neu), `tests/browser/office-planner-bibliothek.chromium.mjs` (neu), Versionen in dreizehn Tests.
- Base de datos: ninguna (vorhandene Tabellen und Rechte).
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (1013); Browser `office-planner-bibliothek` (3, erfundenes Projekt, die echten Muster), `office-planner-board`, `office-planner-karten`, `office-planner-terminplan-sync`, `office-musterplanner`. Nur lesend gegen die Terminpläne von drei Projekten gerechnet: 45 Karten LPH 5 → 31 sicher, 11 zu prüfen, 3 ohne; 39, 0, 6; 52 Karten LPH 3 → 48, 2, 2.
- Quedó pendiente o sin probar: LPH 1 und 2 (Bibliothek in Arbeit); LPH 6 und 7 (Karten je Vergabeeinheit); der erste Klick in einem echten Projekt.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: #388

---

### 2026-12-22 · Ein Planschlüssel für neue Projekte; Pages liest den Dateinamen richtig · Claude
- Qué cambió y por qué: Edgar Martínez, 22.12.2026, 11:22: neue Projekte tragen den Planschlüssel des Office, die Nummer beginnt immer mit der Projektnummer; zuerst entsteht die Planliste, dann der Plankopf in Archicad; ältere Projekte behalten ihre eigene Codierung. Dabei zwei Fehler behoben:
  - Die Leistungsphase der Plannummer war ohne Terminplan immer die 3. Jetzt kommt sie aus dem Terminplan oder wird über der Planliste gewählt (neues Feld «LPH»); ohne beides steht «(LPH)» in der Nummer. Geraten wird nicht.
  - Pages verstand den Dateinamen falsch: aus «2701-2-GR-EG-01_VA01.pdf» wurde der ganze Name zum Titel, die Gruppe «Sonstige», und fehlte der Index, erfand Pages den nächsten der Reihe. Jetzt liest `plan-dateiname.js` Projekt, Leistungsphase, Planart, Geschoss, Nummer, Index, Titel und Maßstab (auch die ältere Schreibweise «GR_EG_001»), der Titel kommt zuerst aus der Planliste, und vor dem Hochladen zeigt eine Tabelle je Datei, was daraus wird (neue Fassung, aus der Planliste, neuer Plan). Titel und Index lassen sich dort ändern; ein fehlender Index bleibt leer. Die Nummer und die Zeile der Planliste stehen danach beim Plan.
- Archivos: `plan-dateiname.js` (neu), `pages/pages.js`, `pages/pages.css`, `pages/index.html` (css v14, js v21), `projektdokumente-kern.js` und die Kopie in `supabase/functions/office-dokumente-ai/` (office10), `projektdokumente.js` (office38), `projektdokumente.css` (office27), `projektdokumente.html`, `docs/LISTEN-PROJEKTSTART.md` (Abschnitt «Zuerst die Planliste, dann der Plankopf»), `docs/PAGES.md`, `docs/ESTADO.md`, `tests/office-plan-dateiname.test.mjs` (neu), `tests/browser/office-pages.chromium.mjs`, `tests/browser/office-projektdokumente.chromium.mjs`, Versionen in sieben Tests.
- Base de datos: ninguna migración en este PR. Nachtrag zu #386: `20261222104500_office_controlling_sonstiges.sql` am 22.12.2026 nach grünem CI angewendet (in Supabase als 20261222104556), danach geprüft: vier Spalten, zwei Prüfungen, RLS an, die sieben vorhandenen Zahlungen unverändert; dann #386 zusammengeführt.
- Deploy de funciones: `office-dokumente-ai` (Kopie des Kerns) nach dem Merge; steht im nächsten Eintrag.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (1006); Browser `office-pages` (13; neu: Pläne hochladen zeigt vorher Nummer, Titel und Index, Titel aus der Planliste, kein erfundener Index) und `office-projektdokumente` (16; neu: Leistungsphase wählen).
- Quedó pendiente o sin probar: die erste echte Planliste eines neuen Projekts und der erste Export aus Archicad mit diesem Plankopf.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: #387

---

### 2026-12-22 · Controlling: «Sonstiges» auf der Rechnung, vor oder nach der MwSt · Claude
- Qué cambió y por qué: Wunsch der Buchhaltung über Edgar Martínez, 22.12.2026, 11:22: «bitte zwei Optionen "Sonstiges": 1. nach den NK & vor MwSt 2. nach MwSt & vor Gesamtsumme». Anlass: Rechnungen, auf denen Fahrten eigens stehen. Bisher ließ sich so eine Rechnung nur mit falschem Abschlag eintragen (die Fahrten zählten zum Honorar).
  - «Zahlung erfassen»: zwei leise Knöpfe an ihrer Stelle der Rechnung, «+ Sonstiges vor der MwSt» (mit 19 %) und «+ Sonstiges nach der MwSt» (ohne MwSt). Ein Klick öffnet Text und Betrag; vor der MwSt erscheint die Zwischensumme. Abschlag, Netto, Brutto rechnen sich wie bisher aus jedem Eingang, auf den Cent. Ein Abzug steht mit Minus.
  - Tabelle, Summe und PDF: eigene Spalte nur, wenn eine Rechnung des Pakets sie braucht; der Text steht unter der Bezeichnung. Kopf, Zeilen und Summe kommen aus einer Liste (`SPALTEN`).
  - Sonstiges zählt nicht zum Honorar: «Bezahlt», «Erarbeitet, nicht bezahlt», Ergebnis und Gewinn ändern sich nicht. Unter «Zahlungen» und bei «Zum Gehalt» steht die Summe dabei, damit die Zahlen zu den Rechnungen passen.
- Archivos: `controlling-kern.js` (`rechnung`, neu `rechnungVon`, `kennzahlen`), `controlling.js`, `controlling.css`, `controlling.html` (css office9, kern office8, js office11), `docs/CONTROLLING.md`, `docs/ESTADO.md`, `tests/office-controlling.test.mjs`, `tests/browser/office-controlling.chromium.mjs`, `tests/browser/fixtures/fake-supabase-controlling.js`.
- Base de datos: migración `20261222104500_office_controlling_sonstiges.sql` (vier Spalten an `office_controlling_zahlungen` mit Vorgabe 0, zwei Prüfungen; Rechte unverändert) — aplicada en Supabase: beim Schreiben dieses Eintrags noch nicht; sie kommt nach grünem CI und vor dem Merge, die Anwendung steht im nächsten Eintrag.
- Deploy de funciones: ninguno. Der Assistent liest weiter Netto (Abschlag und Nebenkosten); Sonstiges liest er noch nicht.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs`; Browser `office-controlling` lokal (9; neu: beide Zeilen öffnen, rechnen aus Abschlag und Gesamtsumme, speichern, Spalten, Summe, wieder entfernen, am Telefon ohne Querscrollen). Eine echte Rechnung des Büros mit Fahrten nachgerechnet: MwSt und Gesamtsumme auf den Cent gleich.
- Quedó pendiente o sin probar: die Buchhaltung trägt es an einer echten Zahlung ein.
- Riesgos o decisiones que necesitan a Gari: Sonstiges zählt nicht in Ergebnis und Gewinn (deckt Auslagen); falls die Buchhaltung es dort haben will, sagen.
- PR: #386

---

### 2026-12-21 · Listen: Kürzel aus der Projektnummer, Ausgaben mit dem Datum aus dem Terminplan · Claude
- Qué cambió y por qué: Edgar Martínez, 21.12.2026, 19:48: das Kürzel der Planliste nicht von Hand, sondern aus der Projektnummer; in der ersten Planliste die Daten der Ausgaben automatisch aus den Abgaben des Terminplans, die Planliste mit dem Terminplan verknüpft.
  - Kürzel und Leistungsphase der Plannummer: ohne eigenen Eintrag die Projektnummer (`office_projects.number`) und die Phase des aktuellen Terminplans der Planung (LPH 1 bis 5, ohne Entwürfe); ein eigenes Kürzel oder eine eigene Plannummer in der Zeile gilt vor.
  - Datum einer Ausgabe (`K.ausgabeTermin`): das eingetragene ist das der wirklichen Ausgabe; ohne Eintrag das des Terminplans, über den verknüpften Vorgang (neues Feld `termin`), den Meilenstein oder die PSP-Nummer der Abgabe. Die PSP-Nummern ordnen die Aufgabenbibliotheken (LPH 3 v0.3, LPH 5 v0.1, Rolle «Ausgabe») ihrem Vorgang im Muster-Terminplan zu; im Kern als Tabelle `ABGABEN`, ein Test vergleicht sie mit den Bibliotheken. Den Vorgang im Plan des Projekts findet `findeAufgabe` über gleiche ID, gleiche Nummer («t008»/«t-source-0008»), gleichen Code oder eindeutig gleiche Wörter. Kopf der Spalten «Ausgabe n», Zelle «Datum» (grau), Zählen und Filter der Ausgaben, «Index eintragen in» und das Excel nutzen dieses Datum. Ausgegeben ist eine Ausgabe mit eingetragenem Datum oder wenn ihr Vorgang im Terminplan abgeschlossen ist (Status «Abgeschlossen» oder Ist-Ende, beides von einer Person eingetragen; dann gilt das Ist-Ende). Ein vorbeigegangenes geplantes Datum heißt «überfällig» (neuer Filter, im Kopf der Planliste «offen»), wie im Eingang; ein Versandnachweis entsteht nie aus einem geplanten Termin.
  - Erste Planliste: mit ihr entsteht die Liste «Ausgaben» aus dem Terminplan, wenn es sie noch nicht gibt (`ausgabenAusTerminplan`): in der LPH 3 die Zeilen der Bürovorlage mit ihrem Vorgang, sonst die Abgaben der Bibliothek; dazu die Meilensteine derselben Phase, mit denen Pläne das Büro verlassen; nach Datum. Ohne passenden Terminplan bleibt es bei der Bürovorlage. «Ausgaben anlegen» nutzt denselben Weg.
  - Am Rand: die Meldung nach dem Anlegen im Dativ («mit 18 Plänen»).
- Archivos: `projektdokumente-kern.js` (und die Kopie in `supabase/functions/office-dokumente-ai/`), `projektdokumente.js`, `projektdokumente-export.js`, `projektdokumente.html` (kern office9, export office7, Seite office37), `kostenvergleich.html`, `lv.html`, `pages/index.html` (Versionen), `tests/office-planliste-terminplan.test.mjs` (neu), `tests/browser/office-projektdokumente.chromium.mjs`, Versionen in acht Tests, `docs/LISTEN-PROJEKTSTART.md`, `docs/ESTADO.md`.
- Base de datos: ninguna migración (das Feld `termin` steht in `daten`).
- Deploy de funciones: `office-dokumente-ai` (Kopie des Kerns) desplegada tras el merge (Workflow «Deploy Supabase Edge Functions», Lauf 50882281087, erfolgreich); veröffentlicht geprüft: Seite office37, Kern office9, Export office7.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (1001; neu: Abgaben gleich den Bibliotheken, Vorgang über ID, Nummer, Code und Wörter, Datum aus Vorgang, Code und PSP, Zählen, Filter und Excel mit dem Datum des Terminplans (überfällig statt ausgegeben), neue Ausgaben LPH 3 und LPH 5, Meilensteine einer Ausgabe); Browser `office-projektdokumente` (16; neu: die erste Planliste legt die Ausgaben aus dem Terminplan an, Kürzel = Projektnummer, Kopf «Ausgabe 1 04.12. geplant»), `office-pages` (12), `office-kostenvergleich` (6), `office-projektstart-texte` (4); `deno check` von `office-dokumente-ai`. Mit den Meilensteinen eines echten Plans LPH 3 (ältere IDs) und eines LPH 5 nachgerechnet: alle sieben Abgaben der LPH 3 gefunden, in der LPH 5 fünf von sieben (M06A und M08 fehlen dort im Plan).
- Quedó pendiente o sin probar: in einem Projekt mit Liste aus der Vorlage bleibt deren Reihenfolge (Nummern sind unveränderlich), auch wenn die Termine anders liegen; neu anlegen nur mit Edgars OK, weil dafür Zeilen gelöscht werden. Der Assistent der Listen liest das Datum aus dem Terminplan noch nicht (er sieht das Feld `termin`).
- Riesgos o decisiones que necesitan a Gari: siehe oben (Reihenfolge der Ausgaben in einem Projekt).
- PR: #384

---

### 2026-12-21 · Pages: Start am Telefon als Bildstrecke; Symbol des Büros für Office und Pages · Claude
- Qué cambió y por qué:
  - Start am Telefon (Edgar Martínez, 21.12.2026, 17:14: «entré ahorita desde mi cel y en el landing solo aparece una imagen arriba y después la lista del menú y abajo de esa lista las demás imágenes, no está tan chic así»): oben eine Bildstrecke mit allen Stücken, je eines über die ganze Breite in einem Rahmen 3:2 (Querformate füllen ihn, am Rand knapp beschnitten; Hochformate eingepasst), mit dem Finger zu wischen (Scroll-Snap), darunter Nummer, Fortschritt und «Pause». Sie läuft von selbst wie am großen Bildschirm (Film stumm bis zum Ende, dann alle 6 s das nächste Bild). Darunter Name und Menü als Liste wie bisher; keine Bilder mehr unter dem Menü. Ob eine Wand seitwärts läuft, entscheidet jetzt ihre Bahn (`bahnQuer`), nicht mehr die Breite des Fensters; die Bilder am Telefon stehen weiter untereinander. Neu für beide: ist die Strecke aus dem Bild gescrollt, ruht der Lauf und geht weiter, sobald sie wieder zu sehen ist.
  - Symbol (Edgar Martínez, 21.12.2026, 17:19: «pon este ícono como el oficial del Office y Pages de TBA … es solo el círculo naranja con las letras de TBA o sea sin todo el background blanco»): aus seiner Datei (1080 px, der Grund war schon durchsichtig, der Kreis nur gut die Hälfte des Bildes) der Kreis knapp zugeschnitten. Browser und Android ohne Grund (32, 192, 512 px); iPhone (`apple-touch-icon`, 180 px) muss deckend sein, iOS füllt Durchsichtiges schwarz: dort füllt der Kreis das Feld, die Ecken weiß wie die Buchstaben. Neu `favicon.ico` im Hauptordner für alle Werkzeuge in eigenen Fenstern (16, 32, 48 px) und ein einfarbiges Abzeichen für Mitteilungen (`app/badge-96.png`: Kreis, die Buchstaben ausgespart). Das schwarze Quadrat (`app/icon.svg`) ist weg. Verweise und Manifeste mit neuer Version, damit Browser das Symbol neu holen; ein schon angelegtes Symbol auf dem Home-Bildschirm bleibt das alte, bis man es neu hinzufügt.
- Archivos: `pages/pages.js`, `pages/pages.css`, `pages/index.html` (css v13, js v20; Symbole), `pages/manifest.webmanifest`, `pages/icon-32.png`, `pages/icon-192.png`, `pages/icon-512.png`, `pages/apple-touch-icon.png`, `app/index.html`, `app/office.webmanifest`, `app/sw.js`, `app/icon-32.png`, `app/icon-192.png`, `app/icon-512.png`, `app/apple-touch-icon.png`, `app/badge-96.png`, `app/icon.svg` (gelöscht), `favicon.ico`, `tests/office-symbol.test.mjs` (neu), `tests/office-pages.test.mjs`, `tests/office-mitteilungen.test.mjs`, `tests/browser/office-pages.chromium.mjs`, `docs/PAGES.md`, `docs/ESTADO.md`.
- Base de datos: ninguna.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (995; neu: gleiche Symbole in Office und Pages, Größen, durchsichtig oder deckend, `favicon.ico` mit drei Größen, Abzeichen, Versionen in Manifesten und Verweisen); `office-pages.chromium` (12; am Telefon: Strecke seitwärts, je 390 px breit, alle Stücke über dem Namen, «01 / 02», «Pause»), `office-app-boot.chromium` (13), `office-mitteilungen.chromium` (1). Lokal am Telefon (390 px) angesehen: Film läuft in der Strecke, darunter Name und Menü.
- Quedó pendiente o sin probar: auf einem echten iPhone (Wischen, Film von selbst, Symbol auf dem Home-Bildschirm). Das Symbol der iPhone-App (Window) ist nicht Teil dieses Repos.
- Riesgos o decisiones que necesitan a Gari: auf dem iPhone weiße Ecken statt keinem Grund (geht bei iOS nicht anders).
- PR: #383

---

### 2026-12-21 · Pages: der Start läuft weiter, wenn der Film nicht von selbst spielt · Claude
- Qué cambió y por qué: Beim Durchsehen von #380 gefunden: lehnt der Browser das Abspielen ab (Safari mit «Nie automatisch abspielen», iPad im Stromsparmodus, auch stumm) oder lädt der Film nicht, wartete der Lauf auf dem Standbild bis zur Länge des Films und einer Minute (ohne bekannte Länge drei Minuten). Jetzt steht der Film dann wie ein Bild 6 Sekunden da, danach das nächste Stück. Am Telefon (Stücke untereinander) ändert sich nichts: dort bleibt das Standbild.
- Archivos: `pages/pages.js` (`startLauf`: `spiel` mit Rückruf, `alsBild`, `error` des Films), `pages/index.html` (js v19), `tests/browser/office-pages.chromium.mjs`, `docs/PAGES.md`.
- Base de datos: ninguna.
- Deploy de funciones: ninguno.
- Cómo se probó: neuer Browser-Test mit abgelehntem `play()`: der Lauf geht nach rund 6 s zum nächsten Stück, der Film gilt nicht als laufend; ohne die Änderung schlägt der Test fehl (Zeitüberschreitung). `node --test tests/*.test.cjs tests/*.test.mjs` und `tests/browser/office-pages.chromium.mjs`.
- Quedó pendiente o sin probar: auf einem echten iPad im Stromsparmodus.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: #382

---

### 2026-12-21 · Pages: Präsentationen und Studie in voller Bildqualität (nur Daten) · Claude
- Qué cambió y por qué: Edgar Martínez, 21.12.2026: «¿Le has bajado la calidad al documento de pdf que está en la sección de Dokumente? por ejemplo el de Reichenau.» Ja: beim Einspielen am 17./18.12. wurden die großen Bilder der PDFs auf 2000 px (JPEG 80) verkleinert, damit die Dateien unter der Grenze beim Hochladen blieben; vergrößert sah man das. Jetzt drei PDFs neu aus den Originalen: Bilder in ihrer eigenen Auflösung (höchstens 3600 px, JPEG 88), linearisiert. Studie 27 → 45 MB, Präsentation des Vorentwurfs 18 → 30 MB, Zwischenpräsentation 24 → 49 MB (Originale 242, 196 und 120 MB). Im Vergleich bei 200 dpi kaum vom Original zu unterscheiden.
  - Weg: einmaliger Schlüssel für `pages-import` (30 Minuten, nach dem Hochladen geschlossen), drei neue Dateien im selben Ordner «Pages» des Desktops (`minds_work_files`, `metadata.ersetzt` nennt die vorige), `office_pages_medien.datei_id` auf die neuen. Den Speicherort der vorhandenen Datei zu ändern verbietet `office_desktop_file_guard` (gewollt); die vorigen Dateien bleiben, umbenannt in «… (komprimiert).pdf», nichts gelöscht.
  - In Produktion geprüft: die Präsentation (45 Seiten) und die Zwischenpräsentation (53 Seiten) öffnen im Betrachter der Seite, auch aus dem Verlauf; «Zum Planstand» beim Zwischenstand zeigt dessen 7 Pläne.
- Archivos: `docs/PAGES.md`, `docs/BITACORA.md`.
- Base de datos: ninguna migración; Daten (drei neue Zeilen in `minds_work_files`, drei umbenannt, drei Verweise in `office_pages_medien`, ein Schlüssel in `office_pages_import_schluessel` angelegt und geschlossen).
- Deploy de funciones: ninguno.
- Cómo se probó: Größe der Dateien im Speicher gegen die lokalen geprüft; Seiten 1 der Studie bei 200 dpi verglichen (Original, verkleinert, neu); in Produktion geöffnet.
- Quedó pendiente o sin probar: wie schnell die 49 MB am Telefon über Mobilfunk kommen. Das Wissen des Projekts liest die neuen Dateien nicht ein (Status «stored»); es hat den Inhalt aus den vorigen.
- Riesgos o decisiones que necesitan a Gari: ob die verkleinerten Dateien im Ordner «Pages» bleiben sollen (Löschen nur mit seinem OK).
- PR: #381

---

### 2026-12-21 · Pages: Start nur Film und Visualisierungen, läuft von selbst; PDFs in der Seite; Pläne und Bilder über die ganze Fläche; Präsentation im Verlauf · Claude
- Qué cambió y por qué: Edgar Martínez, 21.12.2026, 15:21–15:34, nach der Durchsicht in Produktion («ha mejorado mucho! … Ahora hagamos los siguientes ajustes»):
  - Start («En el Landing solo quiero Visualisierungen (y el vídeo) pero no quiero Grundrisse ni planos de ningún tipo», «que empiece con el vídeo», «que cada cierta cantidad de segundos se vayan cambiando … para que uno lo pueda dejar corriendo», «que esté corriendo por default el film»): die Wand zeigt zuerst den Film, dann die Startbilder; keine Pläne mehr. Der Film läuft stumm im Rahmen bis zum Ende (Browser spielen von selbst nur stumm ab), dann alle 6 s das nächste Bild, am Ende von vorn. Scrollen, Ziehen oder eine Taste halten den Lauf an, nach 12 s Ruhe geht er weiter; «Pause»/«Abspielen» unten rechts. Kein Lauf bei «Bewegung reduzieren» oder «Datensparen», im Bearbeiten, bei offenem Vollbild oder verdeckter Seite. Am Telefon läuft der Film in Schleife, sobald er zu sehen ist. Ein Klick zeigt den Film groß mit Ton, an derselben Stelle.
  - Pläne («no sé si estamos desperdiciando mucho espacio a los lados … cómo se hace profesionalmente en estos casos?»): der Inhalt nutzt die ganze Breite (keine Höchstbreite mehr, Rand wie die Kopfleiste); die Liste bleibt höchstens 1100 px breit, die Vorschau bekommt den Rest und wächst bis zur Höhe des Fensters. In «Einzeln» wieder die Gruppen als Filter («en la opción de Einzeln, no puedo filtrar por Grundrisse, Schnitte, etc?»).
  - Dokumente («cuando le doy click a Öffnen no quiero que se abra en una nueva pestaña, sino en la misma página donde estoy»): PDFs öffnen in einem Betrachter in der Seite (PDF.js 4.10.38 wie beim Hochladen; Seiten nur nahe am Bildschirm gezeichnet; Querformat zuerst als ganze Seite, Hochformat lesbar breit; Zoom von der Mitte aus; «Laden»). Gilt auch für Pläne und Kosten; andere Dateien lädt «Öffnen» herunter. Kein `window.open` mehr.
  - Bilder: «Index» heißt «Übersicht» («index me suena a los planos»; «Alle» ist schon der erste Filter der Alben). Die Galerie füllt die Höhe des Fensters wie «Vernissage» («no crees que en la sección de Bilder desperdiciamos mucho espacio?»).
  - Verlauf: neben «Zum Planstand →» die Präsentation oder Studie desselben Stands («Präsentation ansehen →», öffnet im Betrachter). Edgar meldete, «Zum Planstand» beim Zwischenstand habe die Pläne des späteren Stands gezeigt; lokal und in Produktion (Büro, Liste und Einzeln) nicht nachzustellen, die Daten stimmen. Der Link wählt den Stand jetzt ausdrücklich, setzt Plan, Gruppe und Vergleich zurück und zeichnet die Pläne auch, wenn «Pläne» schon offen ist.
  - Kontakt: die allgemeine E-Mail des Büros («agrega también el email de la oficina el de info@»).
- Archivos: `pages/pages.js`, `pages/pages.css`, `pages/index.html` (Betrachter, Versionen css v12, js v18), `tests/browser/office-pages.chromium.mjs`, `docs/PAGES.md`, `docs/ESTADO.md`; im Eintrag von #379 den Deploy nachgetragen.
- Base de datos: ninguna migración. Daten der drei Seiten direkt mit SQL geändert, nichts gelöscht: `office_pages_seiten.startbilder` (zwei Projekte: alle Visualisierungen der letzten Präsentation bzw. beider Varianten, ohne Moodboards; das dritte: Außenansicht und Innenräume) und `kontakt.buero.mail`.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (994 bestanden); `tests/browser/office-pages.chromium.mjs` (11; neu: Start ohne Pläne, Film zuerst und stumm, «Pause»/«Abspielen»; «Übersicht»; die Präsentation aus dem Verlauf und «Öffnen» in Dokumente öffnen den Betrachter in der Seite, kein neues Fenster, Zugriff über die Tür; PDF.js kommt im Test nicht aus dem Netz); `tests/browser/office-projekt-hub.chromium.mjs` (4). Lokal angesehen mit erfundenen Daten, einem kurzen Ausschnitt eines Films und acht Seiten einer Studie, in 1440, 1920 und 2560 px und am Telefon: Film läuft von selbst, Bilder in der Höhe des Fensters, Pläne breit, Betrachter (ganze Seite, Zoom, Telefon).
- Quedó pendiente o sin probar: in Produktion mit Konto ansehen (Film von selbst in Safari und am iPhone, Betrachter mit den großen PDFs).
- Riesgos o decisiones que necesitan a Gari: die Startbilder des dritten Projekts (Außenansicht und Innenräume) sind gesetzt, änderbar mit «Startbilder wählen»; Takt von 6 s.
- PR: #380

---

### 2026-12-21 · Pages: Termine wirklich wie im Office (Farben der Gruppen, kritischer Weg auf dem ganzen Plan), Kopfleiste bei 1024 px, Liste nach Gruppen · Claude
- Qué cambió y por qué: Nach dem Merge von #378 den eingebetteten Terminplan mit einem echten Plan geprüft (lokal, mit den Daten der Datenbank, als Bauherrschaft und als Büro). Zwei Unterschiede zum Office gefunden (Edgar Martínez, 21.12.2026: «es más difícil hacer que aparezca algo diferente a reproducir el mismo que ya tenemos en Office»):
  - Die Sammelbalken der Gruppen hatten alle dieselbe Farbe: `terminplanAus` ließ die Art der Gruppe (`category`) weg, nach der das Office sie färbt. Jetzt geht sie mit.
  - Der kritische Weg (rote Umrandung) und die Puffer im Kärtchen wurden im Rahmen auf dem Ausschnitt der Sicht gerechnet, ohne die Vorgänge, die die Sicht nicht sieht. Beim echten Plan fehlten so als Bauherrschaft 4 von 5 kritischen Vorgängen, und 20 von 24 Puffern wichen ab. Jetzt rechnet die Tür den Netzplan auf dem ganzen Plan (derselbe Code wie im Office, `_shared/terminplan-planning.js`) und gibt je sichtbarem Vorgang nur `netzKritisch` mit; in Pages bindet der Terminplan `OfficePlanFeatures` nicht ein und übernimmt die Marken (`pagesNetzMarken`). Puffer zeigt Pages nicht (wie den Fortschritt: Arbeitsstand des Büros).
  - Bewusst weiter anders als im Office: ohne Verantwortliche, Notizen, Fortschritt, Fristen und Soll-Termine (Basisplan); Gruppen aufgeklappt.
  - In Produktion angesehen (Edgar meldete Claude im eingebauten Browser an, 21.12.2026, Fenster von 1024 px): als Büro lagen Bilder, Kontakt und Zugänge hinter dem rechten Rand der Kopfleiste (auch als Symbole zu breit) und waren mit der Maus nicht erreichbar; jetzt wird dann das Projekt links schmaler (`.leiste.eng`), der Name des Projekts bleibt ganz (vorher wurde er vor dem Ort gekürzt). In der Liste der Pläne stand eine Gruppe zweimal, wenn die Sortierung sie trennte (ein Plan der Gruppe «Lage» nach den Grundrissen); Liste und Einzeln ordnen jetzt nach Gruppen wie die Übersicht. Spalten ohne Inhalt (Nummer, Index) fallen in der Liste weg. Start, Übersicht der Pläne und die Bilder luden mit den echten Dateien ohne Fehler.
- Archivos: `supabase/functions/pages-tuer/logik.mjs`, `terminplan.html`, `pages/pages.js`, `pages/pages.css`, `pages/index.html` (Versionen), `tests/office-pages.test.mjs`, `tests/browser/office-pages.chromium.mjs`, `docs/PAGES.md`, `docs/ESTADO.md`; in den Einträgen von #377 und #378 die Deploys nachgetragen.
- Base de datos: ninguna.
- Deploy de funciones: `pages-tuer` — desplegada tras el merge con el workflow «deploy-functions» (Run 50802066132, 21.12.2026; der erste Versuch scheiterte, weil GitHub beim Auflösen der Supabase-CLI ein Limit meldete, «rerun-failed-jobs» lief durch). In Produktion geprüft: v17/v11 ausgeliefert, Sammelbalken in Farbe, Kopfleiste bei 1024 px mit allen Bereichen.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (994 bestanden; neu: Farbe der Gruppen, kritischer Weg auf dem ganzen Plan gegen den Ausschnitt, keine Puffer); `tests/browser/office-pages.chromium.mjs` (11; der Testplan hat jetzt einen kritischen Weg über einen internen Vorgang, ohne die Änderung schlägt der Test fehl; ein dritter Plan prüft die Reihenfolge nach Gruppen und die Spalten der Liste; das Anlegen einer Seite wartet über das Neuladen hinweg, vorher brach der Test manchmal ab), `office-projekt-hub` (4); `office-terminplan-heute-soll`, `office-terminplan-reiter`, `office-terminplan-planer` (im Office weiter mit Netzplan und Soll-Terminen); `deno check` für `pages-tuer` (10 bekannte Meldungen wie vorher); lokal mit dem echten Plan: als Büro 9 von 9 kritischen Vorgängen wie im Office, als Bauherrschaft 5, alle auch im Office kritisch, keine Puffer.
- Quedó pendiente o sin probar: die Kopfleiste und die Liste in Produktion nach dem Merge noch einmal ansehen; der eingebettete Terminplan von Bernried in Produktion mit Konto.
- Riesgos o decisiones que necesitan a Gari: ob die Bauherrschaft Puffer, Fortschritt oder Soll-Termine sehen soll (heute nicht).
- PR: #379

---

### 2026-12-21 · Pages: Gestaltung «E» wie die Website des Büros, Start als Galerie, Planliste, Telefon im Kontakt · Claude
- Qué cambió y por qué: Edgar Martínez, 21.12.2026, zu den Entwürfen «Pages · Redesign»: «toma la dirección E, como el de la oficina, pero solo en diseño, en la forma sistemática en la que funciona nos quedamos con como está ya todo conectado con Office. Agrega también el Planliste de la opción de tipo Planfred, se me hace práctica. En la parte de Kontakt agrega mi número de teléfono y el de Titus, no solo los emails.» Dazu die Vorlage «Vernissage» (Framer) für Start und Bilder («puede ser hasta un Landingpage muy cool mezclando imágenes y planos e inclusive video») und nach den ersten Bildern: «solo las imágenes en limpio», «con el título de arriba basta. Hazlo todo más minimalista», «la tipografía sí oriéntate en la página oficial de la oficina».
  - Gestaltung: Barlow 400 und 700 im Repo (`pages/fonts/`, SIL OFL 1.1, keine Schrift von Google), Text 16 px, Titel 20,8 px in Versalien wie auf bernhardarchitekten.com; Kopfleiste «Titus Bernhard Architekten», Projekt grau daneben, Bereiche als Textlinks; kein zweiter Titel unter dem Menü, stattdessen eine Werkzeugzeile; Darstellung und Filter als Textlinks.
  - Start: Galerie an einer Wand (Startbilder, Filme, Pläne des aktuellen Planstands), seitwärts mit Mausrad, Ziehen oder Pfeiltasten, nummeriert; ein Klick öffnet das Vollbild (Pläne mit PDF) oder den Film. Am Telefon das erste Bild, Name, Menüliste, dann die übrigen Stücke. Die Startbilder wechseln sich nicht mehr ab, sie stehen am Anfang der Wand.
  - Pläne: «Übersicht» (je Gruppe), «Liste» wie Planfred (Vorschau mit Indexfolge) und «Einzeln» wie die Mustermappe, knapp über dem Plan; die Darstellung bleibt je Browser gemerkt.
  - Bilder: «Galerie» (dieselbe Wand) oder «Index» (Raster je Album).
  - Kontakt: E-Mail und Telefon zum Antippen. Die Telefonnummern von Geschäftsführung und Projektleitung stehen in den Kontaktdaten der drei Seiten im Office (nicht im Repo).
  - Termine wie im Office (Edgar, 21.12.2026: «en la página de Bernried donde tenemos el Terminplan aparece algo demasiado diferente al terminplan que tenemos en Office … es más difícil hacer que aparezca algo diferente a reproducir el mismo»): Pages zeigt `terminplan.html?pages=1` selbst, nur lesen. Die Tür liefert dafür `terminplan` im Format des Office, gefiltert je Sicht (`terminplanAus`: Vorgänge wie bisher, Meilensteine immer, Abhängigkeiten nur zwischen sichtbaren Vorgängen, nur Kopfdaten; nie Verantwortliche, Notizen, Fortschritt, Verweise auf andere Pläne oder die Kostenberechnung). Pages schickt den Stand per `postMessage` nur an diesen Rahmen (gleicher Ursprung, Absender geprüft); der Rahmen lädt nichts aus der Datenbank, speichert nichts und ändert die Ansicht des Office nicht; beim ersten Zeigen steht er bei «heute». Ohne die Werkzeuge des Büros (Anlegen, Export, Druck, Farben, Assistent, Netzplan-Hinweise, Leisten).
  - Nebenbei im Terminplan: ein verborgener Eintrag der Legende («Ausführung») blieb sichtbar; jetzt nicht mehr.
  - Beim Prüfen gefunden und behoben: wurde ein zweites Vollbild geöffnet, setzte der Browser den Fokus auf Knöpfe des vorigen Bildes, die gleich ersetzt wurden; danach wirkten die Pfeiltasten nicht mehr.
- Archivos: `pages/index.html`, `pages/pages.css`, `pages/pages.js`, `pages/fonts/` (neu: `barlow-400.woff2`, `barlow-700.woff2`, `OFL.txt`), `terminplan.html`, `supabase/functions/pages-tuer/logik.mjs`, `supabase/functions/pages-tuer/index.ts`, `tests/office-pages.test.mjs`, `tests/browser/office-pages.chromium.mjs`, `docs/PAGES.md`, `docs/OFFICE-SYSTEM.md`, `docs/ESTADO.md`.
- Base de datos: ninguna migración. Daten: `office_pages_seiten.kontakt` der drei Seiten um die Telefonnummern ergänzt (21.12.2026, über den Connector, auf Wunsch von Edgar; nur ein Feld hinzugefügt).
- Deploy de funciones: `pages-tuer` (liefert `terminplan`) über `deploy-functions.yml` nach dem Merge (21.12.2026, Lauf erfolgreich). Danach geprüft: die Seite lädt `pages.js?v=16`, `pages.css?v=10` und die Schrift aus `pages/fonts/`, `terminplan.html` hat den Modus für Pages, die Tür antwortet ohne Anmeldung mit 401.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (994 bestanden, mit `terminplanAus`); `tests/browser/office-pages.chromium.mjs` (11: Galerie auf dem Start mit Startbild, Film und Plänen, die drei Darstellungen der Pläne, Bilder als Galerie und Index, Kontakt mit `tel:`, Termine als Terminplan des Office im Rahmen, als Bauherrschaft ohne interne Vorgänge); `deno check` für `pages-tuer` (10 bekannte Meldungen wie vorher); `tests/browser/office-projekt-hub.chromium.mjs` (4); lokale Ansicht mit erfundenen Daten am großen Bildschirm und am Telefon.
- Quedó pendiente o sin probar: die Seiten in Produktion mit einem Konto (siehe Eintrag darüber). Nachgeprüft am 21.12.2026: die echten Vorschauen der drei Seiten (im Mittel 170 bis 740 KB, höchstens 1,2 MB; die Wand lädt die ersten fünf sofort, den Rest beim Blättern) und der eingebettete Terminplan mit einem echten Plan (lokal mit den Daten der Datenbank; zwei Unterschiede zum Office, behoben im Eintrag darüber).
- Riesgos o decisiones que necesitan a Gari: die Startbilder wechseln sich nicht mehr ab (sie stehen am Anfang der Galerie); so mit der Vorlage «Vernissage» gewünscht.
- PR: #378

---

### 2026-12-21 · Pages: die Wahl gilt der vorgelegten Fassung der Variante (Befund von Dot) · Claude
- Qué cambió y por qué: Befund von Dot (21.12.2026), über Edgar Martínez: die Bauherrschaft wählte B (Eiche, 1.000 €); nachdem das Büro B durch Terrazzo zu 1.500 € ersetzt hatte, zeigte Pages die neue B weiter als «Ihre Wahl», auch wenn sich nur der Preis änderte. Auftrag: «Die Wahl an den vorgelegten Stand binden, nicht nur an den Buchstaben. Ändert sich Produkt oder Preis, bisherige Rückmeldung als historisch anzeigen und B erneut wählbar machen. Auch bei einer vor der Änderung geöffneten Seite keine Wahl für den neuen Stand speichern. Kontrollfall: Ohne Änderung bleibt die Wahl erhalten.»
  - Fassung einer Variante: Fingerabdruck (FNV-1a, 64 Bit, 16 Hex-Zeichen) aus Beschreibung, Produkt, Produkt im Office, Kennwert, Menge, Betrag, Kosten, Termine, Qualität und Genehmigung; Leerraum, Belege und Quellen zählen nicht. Einmal in `supabase/functions/_office/entscheidung-fassung.mjs` (Tür, Agnes), gleich in `projektdokumente-kern.js` (Office); ein Test prüft, dass beide gleich rechnen.
  - Tür (`pages-tuer`): jede vorgelegte Variante trägt ihre Fassung, die Wahl `aktuell` (nur wenn die gespeicherte Fassung zur Variante passt). `waehlen` verlangt die Fassung, die die Seite zeigt; passt sie nicht mehr, speichert sie nichts (`fassung_geaendert`, 409). Gespeichert werden Fassung und die Angaben der Variante beim Wählen (`variante_daten`, ohne Belege und Verweise). Dieselbe Variante in neuer Fassung ist eine neue Wahl.
  - Seite: «Ihre Wahl» und «Gewählt» nur für die aktuelle Fassung; sonst «Ihre frühere Wahl: Variante B am … Diese Variante hat das Büro seitdem geändert …», und B ist wieder wählbar. Eine vor der Änderung geöffnete Seite lädt neu und meldet «Diese Variante hat das Büro inzwischen geändert».
  - Office: «Frühere Wahl: B am …» statt «Bauherr wählt»; «Entscheidung eintragen» schlägt eine frühere Wahl nicht vor. Agnes liest je Wahl `fuer_aktuelle_fassung`.
  - Beim Prüfen gefunden und behoben (Fehler aus #376): die Marke `.pd-wahl` traf auch die Karte «Projekt wählen» der Listen (grüne Pille ohne Umbruch). Die Marke heißt jetzt `.pd-bauherrwahl`.
- Archivos: `supabase/functions/_office/entscheidung-fassung.mjs` (neu), `supabase/migrations/20261221100000_office_pages_wahlen_fassung.sql` (neu), `supabase/functions/pages-tuer/logik.mjs`, `supabase/functions/pages-tuer/index.ts`, `supabase/functions/_office/werkzeug-lesen.mjs`, `projektdokumente-kern.js` (+ Kopie in `supabase/functions/office-dokumente-ai/`), `projektdokumente.js`, `projektdokumente.css`, `projektdokumente.html`, `pages/pages.js`, `pages/pages.css`, `pages/index.html`, Tests (`tests/office-pages.test.mjs`, `tests/office-werkzeug-lesen.test.mjs`, `tests/browser/office-pages.chromium.mjs`, `tests/browser/office-projektdokumente.chromium.mjs`, `tests/sql/office-pages-wahlen-acceptance.sql`, Versionen in sechs weiteren Tests), `docs/PAGES.md`, `docs/OFFICE-SYSTEM.md`, `docs/ESTADO.md`.
- Base de datos: migración `20261221100000_office_pages_wahlen_fassung.sql` (nur zwei neue Spalten mit Prüfung, `fassung` und `variante_daten`; nichts Zerstörendes, Rechte unverändert) — aplicada en Supabase: sí (21.12.2026, 10:40, Version 20261221094000, über den Connector nach grünem CI und Ankündigung an Gari). Danach in Produktion in einem Block geprüft, der sich selbst zurückrollt: gültige Wahl mit Fassung angenommen, falsche Fassung und Angaben als Liste abgewiesen, ein Ereignis; nichts geblieben (0 Wahlen). Bis dahin gab es keine Wahl ohne Fassung.
- Deploy de funciones: `pages-tuer`, `office-werkzeug-lesen`, `office-dokumente-ai` (Kopie des Kerns) über `deploy-functions.yml` nach dem Merge (21.12.2026, Lauf erfolgreich); die Seiten laden `projektdokumente.js?v=office36` und den Kern `?v=office8`.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (993 bestanden); `tests/browser/office-pages.chromium.mjs` (11, mit dem Ablauf von Dot: Preis geändert → frühere Wahl, B wieder wählbar; offene Seite nach einer Änderung → nichts gespeichert; Kontrollfall ohne Änderung); im Office die Wahl in der Entscheidungsliste (Chromium, mit geänderter Variante); SQL-Abnahme im CI (falsche Fassung und Angaben werden abgewiesen); `deno check` für `pages-tuer` (10 bekannte Meldungen wie vorher), `office-werkzeug-lesen` und `office-dokumente-ai` (0).
- Quedó pendiente o sin probar: eine Wahl ohne Fassung (vor dieser Änderung) gilt als frühere Rückmeldung; die Bauherrschaft wählt dann einmal neu.
- Riesgos o decisiones que necesitan a Gari: ninguna.
- PR: #377

---

### 2026-12-21 · Pages: Entscheidungen für die Bauherrschaft, Wahl als Rückmeldung (Lücke 6, Teil 2) · Claude
- Qué cambió y por qué: Edgar Martínez (21.12.2026, 06:04) zur Lücke 6 «Entscheidungen und Fragen in Pages»: «Concuerdo con tu propuesta, puedes hacerlo así»: die Bauherrschaft sieht nur «vorgelegte» Entscheidungen mit Frage, Varianten und Belegen, Empfehlung und Frist; der Schalter ist aus; sie kann melden, was sie wählt («Bauherr wählt B am …»), «entschieden» setzt immer die Projektleitung.
  - Tür (`pages-tuer`): Bereich «entscheidungen», wie «kosten» nur, wenn ausdrücklich eingeschaltet; nur Sicht Bauherrschaft und Büro, nie Fachplanung. Aus der Entscheidungsliste nur Zeilen mit Status «vorgelegt»; je Variante Beschreibung, Produkt, Kennwert, Menge, Betrag, Folgen und Beleg (wie `belegText` im Kern). Nie Fundstellen, Verweise auf Kostenberechnung oder Produkte, Herkunft, Anlass, Annahmen oder die Entscheidung. Neue Aktion `waehlen`: nur Konten von Pages mit Sicht Bauherrschaft, Schalter an, Zeile der Entscheidungsliste dieses Projekts, Status «vorgelegt», Variante mit Text; dieselbe Variante noch einmal ist keine neue Wahl. Der Name kommt aus dem Zugang in Pages (`project_members.name`).
  - Neue Tabelle `office_pages_wahlen` (Variante, ihr Text, Name, Zeit): schreibt nur die Tür, lesen Team und Projektleitung; nur Zeilen einer Entscheidungsliste desselben Projekts (Trigger); jede Wahl ist ein Ereignis des Projekts (Listen, «Entscheidungsliste Nr …», Wahl vorher → nachher). Die Entscheidungsliste selbst ändert sich nicht.
  - Seite: Bereich «Entscheidungen» mit Karten (Varianten nebeneinander, Kennwert × Menge = Betrag netto und brutto, Mehr- oder Minderkosten gegenüber der Empfehlung, Folgen, Beleg, Empfehlung mit Begründung, «Entscheidung bis»), «Variante B wählen» mit Rückfrage; das Büro sieht dieselben Karten mit «Bauherr wählt …» und wählt nicht; in der Ansicht als Bauherrschaft sind die Knöpfe nur zur Ansicht. Schalter «Entscheidungen» in «Seite bearbeiten».
  - Office (Entscheidungsliste): «Bauherr wählt B am …» in der Statuszelle, im Detail mit Text und Name; «Entscheidung eintragen» schlägt die Wahl vor (Entscheidung und Entscheider), gespeichert wird nur von Hand.
  - Agnes (Lesen der Werkzeuge, Pages): Bereich «entscheidungen» und die neuesten Wahlen der Bauherrschaft (ohne Namen).
  - Beim Prüfen gefunden und behoben: in der Kopfleiste fielen beim Büro links Bereiche heraus und waren nicht erreichbar (bei 1280 px schon vorher «Start»). Die Reihe beginnt jetzt links, wenn sie nicht passt, und zeigt dann nur Symbole mit dem Namen als Titel.
  - Fristen des Vergabeterminplans nach «Freigeben»: so bestätigt (Edgar, 21.12.2026: «sí, déjalo así»); vermerkt in `docs/VERGABETERMINPLAN-MUSTER-HINWEISE.md`.
- Archivos: `supabase/migrations/20261221080000_office_pages_wahlen.sql`, `supabase/functions/pages-tuer/logik.mjs`, `supabase/functions/pages-tuer/index.ts`, `pages/pages.js`, `pages/index.html`, `pages/pages.css`, `projektdokumente.js`, `projektdokumente.css`, `projektdokumente.html`, `supabase/functions/_office/werkzeug-lesen.mjs`, `tests/office-pages.test.mjs`, `tests/office-werkzeug-lesen.test.mjs`, `tests/sql/office-pages-wahlen-acceptance.sql`, `tests/browser/office-pages.chromium.mjs`, `tests/browser/office-projektdokumente.chromium.mjs`, Versionsstände in fünf Tests, `.github/workflows/verify.yml`, `docs/PAGES.md`, `docs/OFFICE-SYSTEM.md`, `docs/ESTADO.md`, `docs/VERGABETERMINPLAN-MUSTER-HINWEISE.md`.
- Base de datos: migración `20261221080000_office_pages_wahlen.sql` (nur neue Tabelle, Funktionen und Trigger; nichts Zerstörendes) — aplicada en Supabase: sí (21.12.2026, 06:57, Version 20261221055718, über den Connector nach grünem CI und Ankündigung an Gari). Danach geprüft: RLS an, eine Leseregel für angemeldete Konten, `authenticated` nur SELECT, `anon` nichts, beide Funktionen für `authenticated` und `anon` nicht ausführbar; in einem Block, der sich selbst zurückrollt, an einer echten Zeile: ein Ereignis «Entscheidungsliste Nr …» mit `bauherr_wahl` und `ueber: Pages`, Zeile einer anderen Liste verweigert, ein Konto ohne Projekt sieht 0, `anon` verweigert; danach 0 Wahlen und 0 solche Ereignisse in der Datenbank.
- Deploy de funciones: `pages-tuer` und `office-werkzeug-lesen` über den Workflow «Deploy Supabase Edge Functions».
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs`; neu: Regeln der Tür (Schalter, nur vorgelegt, nur Bauherrschaft und Büro, keine Fundstellen und internen Felder, neueste Wahl), Prüfung der Wahl (Sicht, Schalter, Projekt, Dokument, Status, Variante), Beleg wie im Kern, Migration und Tür statisch, Seite und Office statisch, Agnes liest die Wahlen ohne Namen. SQL-Abnahme in der Datenbank des CI (nur Zeilen einer Entscheidungsliste desselben Projekts, lesen Team und Projektleitung, kein Konto schreibt, ein Ereignis, Liste unverändert). Chromium: Bauherrschaft ohne und mit Schalter, Wahl mit Rückfrage, Büro sieht «Bauherr wählt A am …» und wählt nicht; Entscheidungsliste mit Hinweis, vorbelegtem Dialog und ohne Speichern; alle Tests von Pages und der Listen; Kopfleiste bei 1100, 1280, 1366, 1440 und 1920 px gemessen.
- Quedó pendiente o sin probar: der erste echte Durchgang (eine Entscheidung auf «vorgelegt», Schalter an, Wahl mit einem Zugang der Bauherrschaft); Fragen der Bauherrschaft an das Büro (nicht Teil des Vorschlags); Fotos der Mustermappe zu den Varianten.
- Riesgos o decisiones que necesitan a Gari: welche Entscheidungen er auf «vorgelegt» setzt und wann er den Schalter einschaltet.
- PR: #376

---

### 2026-12-21 · Pages: Kostenstand aus der Kostenberechnung, Planstand in die Liste «Ausgaben», Verlauf aus dem Office (Lücke 6, Teil 1) · Claude
- Qué cambió y por qué: Edgar (20.12.2026, 21:39): alle Pendientes der Systemkarte erledigen. Lücke 6 nennt «Kosten direkt aus der KB» und «Planstände in die Liste «Ausgaben»».
  - «Aus der Kostenberechnung» (Pages, Bearbeiten, Kosten): Kostenberechnung und Stand wählen oder «Jetzt festhalten» (legt in der Kostenberechnung die Fassung «Freigabe für Pages · …» an, aus dem frisch gelesenen Stand). Eingefroren: Summen je Kostengruppe der 1. Ebene, netto und brutto mit der Umsatzsteuer der Kostenberechnung (`projekt-hub-kern.js` `kostenSummen`), `kosten_version_id`, Freigabe mit Datum und Person; Stufe aus der Phase. Offene Positionen zählen nicht mit und stehen im Dialog und als Vorschlag in der Notiz. Wie Gari am 17.12. wollte: Pages zeigt nie den Arbeitsstand.
  - «In die Liste «Ausgaben»» beim Planstand: wie früher im Projekt-Hub, jetzt in der neuen Seite; Pläne mit Index, Empfänger nach der Sichtbarkeit (Bauherrschaft, Fachplanung); nicht zweimal; fehlt die Liste, entsteht sie.
  - «Vorschläge aus dem Office» im Verlauf: Entscheidungen der Entscheidungsliste (entschieden, mit Datum) und Planstände ohne Eintrag; nur Angehaktes kommt hinein, nicht veröffentlicht und für die Fachplanung aus, bis man es einschaltet.
- Archivos: `pages/pages.js` (`?v=13`), `pages/pages.css` (`?v=7`), `pages/index.html` (lädt `kosten-rechnen.js`), `projekt-hub-kern.js` (`?v=office4`, auch `projekt-hub.html`), `docs/PAGES.md`, `docs/OFFICE-SYSTEM.md`, `docs/ESTADO.md`, Tests (`office-pages`, Chromium `office-pages`, die Attrappe liest jetzt auch Zeilen).
- Base de datos: ninguna (Tabellen und Rechte von Pages und Kostenberechnung bestehen).
- Deploy de funciones: ninguno.
- Cómo se probó: Einheitstests (Summen, Brutto mit anderer Umsatzsteuer, Offenes, Stufen wie in der Tabelle, Zeile der Ausgaben); Chromium: Vorschau, Stand wählen, «Jetzt festhalten» mit Fassung zuerst, Eintrag mit Fassung und Summen, für die Fachplanung aus, Ausgaben-Zeile mit Plänen und Empfängern, kein zweites Mal; Verlauf: nur Neues vorgeschlagen, nur Angehaktes geschrieben, nicht veröffentlicht.
- Quedó pendiente o sin probar: mit einer echten Kostenberechnung; Lücke 6 Rest: Entscheidungen und Fragen an die Bauherrschaft, Bauablauf, Modellansicht.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #375

---

### 2026-12-21 · Bibliotheken LPH 5 und LPH 6 und 7 für Dot und den Musterabgleich (Lücke 9) · Claude
- Qué cambió y por qué: Edgar (20.12.2026, 21:39): alle Pendientes der Systemkarte erledigen. Lücke 9: «Dot und Musterabgleich auch für LPH 5 und 6–7».
  - Dot (Muster-Connector `office-muster-mcp`): `task_library` liest jetzt auch die Aufgabenbibliotheken LPH 5 und LPH 6 und 7 (Argument `phase`; der Code einer Aufgabe wählt die Bibliothek, L7 gehört zur LPH 6 und 7; ohne Phase wie bisher die LPH 3). Kopien der Dateien des Planners, per Test gleich; `overview` nennt sie.
  - Musterabgleich (`office-muster-abgleich`, `_office/muster-abgleich.mjs`): lädt die drei Bibliotheken, wie der Planner sie ausliefert; jede Karte nur gegen ihre eigene Bibliothek (`metadata.source` `lph3-`, `lph5-`, `lph67-aufgabenbibliothek`); eine nicht ladbare Bibliothek fällt weg, ihre Karten bleiben unberührt; ein Aufruf der Datenbank für alle, damit je Projekt eine Nachricht kommt.
  - Datenbank: `office_muster_abgleich_schreiben` nimmt die drei Herkünfte an; die Nachricht nennt die Bibliothek(en) am Code der Karte statt immer «LPH 3». Sonst derselbe Text (ein Test vergleicht ihn Zeile für Zeile mit der Fassung vom 05.12.2026).
  - Heute gibt es in den Projekten nur Karten der LPH 3 (51, aus einer Übernahme vom 14.11.2026); für LPH 5 und LPH 6 und 7 wirkt der Abgleich, sobald Karten aus diesen Bibliotheken entstehen.
- Archivos: `supabase/functions/office-muster-mcp/{office-muster.mjs,index.ts,muster-planner-lph5.json,muster-planner-lph67.json}`, `supabase/functions/office-muster-abgleich/index.ts`, `supabase/functions/_office/muster-abgleich.mjs`, `supabase/migrations/20261221030000_office_muster_abgleich_bibliotheken.sql`, `docs/OFFICE-SYSTEM.md`, `docs/ESTADO.md`, `docs/OFFICE-MUSTER-CONNECTOR.md`, `docs/OFFICE-MUSTERABGLEICH.md`, Tests (`office-muster-mcp`, `office-muster-abgleich`).
- Base de datos: migración `20261221030000_office_muster_abgleich_bibliotheken` (nur `create or replace function`, nichts gelöscht) — aplicada en Supabase: sí (21.12.2026 nach grünem CI und Ankündigung im Chat, über den Connector; geprüft: neue Fassung mit den drei Herkünften und der Nachricht, Rechte unverändert).
- Deploy de funciones: `office-muster-mcp` und `office-muster-abgleich` über `deploy-functions.yml` nach dem Merge und der Migration (21.12.2026).
- Cómo se probó: Einheitstests: Kopien gleich den Dateien des Planners; Phase, Code und Übersicht; jede Karte nur gegen ihre Bibliothek; Codes je Bibliothek eindeutig; Migration bis auf die zwei Änderungen gleich der alten Funktion; nichts Destruktives. Deno-Prüfung beider Funktionen. Im CI die Migrationen auf einer leeren Datenbank.
- Quedó pendiente o sin probar: Karten aus den Bibliotheken mit einem Klick im Projekt anlegen; dann der erste echte Lauf mit LPH 5.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #374

---

### 2026-12-20 · Mustermappe: Anforderungen prüfen und Entschiedenes in die Kostenberechnung (Lücke 5) · Claude
- Qué cambió y por qué: Edgar (20.12.2026, 21:39): alle Pendientes der Systemkarte erledigen. Lücke 5 der Systemkarte: «Entschiedenes zurück in die KB · Mustermappe, Schritte 3 und 4 heute von Hand».
  - Schritt 3: `anforderungen-kern.js` prüft die Anforderungen einer Position gegen die Kennwerte jeder Variante nach festen Regeln (Rutschhemmung, Barfußbereich, Brandverhalten mit s/d und «fl», DIN 4102 nur gegen DIN 4102, Nutzungsklasse, AC, PEI, Zahlen mit Einheit und Operatoren, Formate, Eignung für Fußbodenheizung, sonst ob die Kennwerte etwas dazu sagen): ja, nein, von Hand prüfen, keine Angabe. In der Mappe unter «Nur im Büro sichtbar» als Tabelle; nicht auf der Seite für den Auftraggeber.
  - Schritt 4: «In die Kostenberechnung übernehmen» (Karte «Entscheidungen der Bemusterung» und Zeile der Entscheidungsliste): der Kennwert der gewählten Variante geht in die über `kobe_ref` verknüpfte Position oder eine gewählte; Dialog mit Kennwert und Betrag vorher/nachher, Herkunft (aus der Fundstelle der Variante abgeleitet, änderbar) und Fundstelle (die Entscheidung); Materialpreise markiert und nicht vorgewählt; Prüfungen (Pauschale, entfällt, Einheit, Position fehlt). Vorher eine Fassung «Vor Übernahme aus der Entscheidungsliste (E-xx)», geschrieben nur auf den gelesenen Stand (Revision); die Zeile merkt sich `kobe_uebernahme`.
  - Lesewerkzeug des Assistenten berichtigt: die Positionen einer Mappe stehen in der Entscheidungsliste, nicht in den Entscheidungsvorlagen; bisher las er die Mappen ohne Positionen. Jetzt mit Nummer E-xx, Anforderungen, Kennwerten und dem Abgleich je Variante und ob es schon in der Kostenberechnung steht (Version `werkzeug-lesen-2`).
- Archivos: `anforderungen-kern.js` (neu; Kopie `supabase/functions/office-werkzeug-lesen/anforderungen-kern.js`), `projektdokumente-zahlen.js` (`?v=office4`), `projektdokumente.js` (`?v=office34`), `projektdokumente.css` (`?v=office24`), `projektdokumente.html`, `supabase/functions/_office/werkzeug-lesen.mjs`, `supabase/functions/office-werkzeug-lesen/index.ts`, `docs/MUSTERMAPPE.md`, `docs/OFFICE-SYSTEM.md`, `docs/ESTADO.md`, Tests (`office-anforderungen` neu, `office-projektdokumente-zahlen`, `office-werkzeug-lesen`, Chromium `office-mustermappe`, Fixtures des erfundenen Office; Versionen nachgezogen), `.github/workflows/verify.yml` (das erfundene Office läuft jetzt auch bei Änderungen am Lesewerkzeug).
- Base de datos: ninguna (nur Felder in `daten` der Zeile und im Stand der Kostenberechnung).
- Deploy de funciones: `office-werkzeug-lesen` über `deploy-functions.yml` nach dem Merge.
- Cómo se probó: 6 Tests des Prüfkerns mit erfundenen Datenblättern (Klassen, Zahlen, Formate, Eignungen, Matrix); Einheitstest der Übernahme (Kennwert, Herkunft, Fundstelle, alle Prüfungen, nur die eine Position ändert sich, alter Stand bleibt); Chromium: Anforderungen in der Tabelle, Position wählen, Vorher/Nachher, Fassung «Vor Übernahme», Kennwert, Notiz und `kobe_uebernahme` gespeichert, danach kein zweites Angebot; Lesewerkzeug mit Positionen aus der Entscheidungsliste (auch im erfundenen Office im CI).
- Quedó pendiente o sin probar: mit echten Datenblättern eines Projekts; Mengen gehen nicht zurück (sie kommen ja aus der Kostenberechnung).
- Riesgos o decisiones que necesitan a Gari: keine; die Prüfung ist eine Arbeitshilfe, maßgebend bleiben Datenblatt und Norm.
- PR: #373

---

### 2026-12-20 · LV: Kostenvorgaben aus der Kostenberechnung (Lücke 4) · Claude
- Qué cambió y por qué: Gari (20.12.2026, 21:39): die Pendientes der Systemkarte alle erledigen. Lücke 4: die Kostenvorgaben des LV je Kostengruppe wurden von Hand eingetragen. Neu im LV-Kopf «Aus der Kostenberechnung …»: je Kostengruppe des LV (aus den Positionen und den schon eingetragenen Vorgaben) der Wert der Kostenberechnung des Projekts netto. Jede Position der Kostenberechnung zählt bei der genauesten Kostengruppe des LV (330 und 334 im LV: eine Position in 334 nur bei 334); hat das LV Gewerke und tragen Positionen der Kostengruppe eines davon, zählen nur sie (eine Vergabeeinheit umfasst selten die ganze Kostengruppe), sonst die ganze Kostengruppe, und das steht dabei. Positionen ohne Wert werden gezählt und genannt, nie als 0 € verschwiegen; eine Kostengruppe ohne Wert bekommt keinen Vorschlag. Dialog mit bisher und neu, Wahl je Zeile, bei mehreren Kostenberechnungen die Wahl; übernommen wird erst mit «Übernehmen», die Herkunft (Kostenberechnung, Phase, Stand, übernommen am, Gewerke) bleibt am LV und steht unter den Vorgaben. Dazu: kommen die Termine aus einem Vergabeterminplan im Entwurf, sagen Knopf, Meldung und Überschrift das, und die Vergabe vermerkt es (`plan.stand`).
- Archivos: `vergabe-bruecken.js` (kostenvorgaben), `vergabe-stand.js` (kostenvorgabenQuelle), `lv.js`, `lv.html` (`kosten-rechnen.js?v=office6`, `vergabe-stand.js?v=4`, `vergabe-bruecken.js?v=3`, `lv.js?v=11`), `docs/LV-WERKZEUG.md`, `vergabe-hilfe.html`, `docs/OFFICE-SYSTEM.md`, `docs/ESTADO.md`, Tests (`tests/office-vergabe-bruecken.test.mjs` 2 neu, `tests/browser/office-lv-projekt.chromium.mjs` 2 neu, `tests/browser/fixtures/fake-supabase-vergaben.js` mit Kostenberechnung, `tests/office-lv.test.mjs` Reihenfolge der Skripte).
- Base de datos: ninguna (die Kostenberechnung lesen alle Mitglieder schon heute).
- Deploy de funciones: ninguno.
- Cómo se probó: Einheitstests mit dem echten Rechenkern (genaueste Kostengruppe, Gewerke, ohne Wert, leeres LV, keine Änderung am LV; Herkunft bleibt beim Speichern, Unlesbares fällt weg). Chromium: Dialog mit zwei Kostengruppen (nur Gewerk FE, 1 Position ohne Wert; ganze Kostengruppe ohne FE), nur eine übernommen, gespeichert mit Herkunft, Zeile unter den Vorgaben; ohne Kostenberechnung eine Meldung und nichts gespeichert. Alle LV-Tests in Chromium (13) grün. Chromium: Termine aus dem Entwurf beschriftet und gespeichert.
- Quedó pendiente o sin probar: mit einer echten Kostenberechnung und einem echten LV eines Projekts noch nicht benutzt.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #372

---

### 2026-12-20 · Vergabeterminplan im Projekt: aus dem Bauzeitenplan, als Entwurf (Lücke 3) · Claude
- Qué cambió y por qué: Gari (20.12.2026, 21:39): die Pendientes der Systemkarte alle erledigen. Lücke 3: der Vergabeterminplan war nur ein Muster («kommt mit dem Pilot»). Jetzt bietet «Neuer Terminplan» das Muster «Vergabeterminplan LPH 6 und 7» an und rechnet den Plan aus dem Bauzeitenplan des Projekts (`vergabe.js`, neu `fuerProjekt`: dasselbe Netz und dieselbe Rechnung wie das Muster, ohne Kalendertage und Bezugsgröße der Muster-Villa, mit bayerischen Feiertagen und Weihnachtspause). Vorschau mit Vergabeeinheiten, Beginn, erstem Versand, letztem Auftrag, entfallenen Einheiten (Gewerk nicht im Bauzeitenplan) und Zahl der Hinweise; ohne Bauzeitenplan erklärt der Dialog, was fehlt, und legt nichts an. Der Plan entsteht als Entwurf (nicht in den Fristen), mit Herkunft `ausBauzeitenplan`; in der Leiste «Freigeben» (wie beim Bauzeitenplan) und der Hinweis, wenn der Bauzeitenplan seitdem geändert wurde. Entscheidung zu den Fristen (bisher «beim Pilot»): nach der Freigabe wie im Muster Entscheidungen der Bauherrschaft, Versand, Vergabevorschlag und Auftrag, nicht die Angebotsabgabe; Edgar kann das ändern. Der Assistent sieht beim Lesen des Terminplans, dass ein Vergabeterminplan ein Entwurf ist und seine Termine noch keine Fristen sind. Von allen Seiten geprüft, wo ein Entwurf auftaucht: der Phasenwechsel zählt den Vergabeterminplan für LPH 6 und 7 und einen Entwurf erst nach der Freigabe; ein Entwurf zeigt nicht mehr die Phase des Projekts an; der Listen-Assistent nimmt aus einem Entwurf keine Fristen; in Pages ist ein Entwurf nicht wählbar und die Tür zeigt ihn Bauherrschaft und Fachplanung nicht; Work nennt ihn «Vergabeterminplan · Entwurf».
- Archivos: `vergabe.js`, `terminplan-vergabe.js`, `terminplan.html` (`vergabe.js?v=2`, `terminplan-vergabe.js?v=2`, Leiste mit Schreiben), `app/office-projects.js`, `app/index.html` (`?v=office77`), `terminplan-hilfe.html`, `vergabe-hilfe.html`, `docs/VERGABETERMINPLAN-MUSTER-HINWEISE.md`, `docs/OFFICE-SYSTEM.md`, `docs/ESTADO.md`, Tests (`tests/office-vergabeterminplan.test.mjs` 2 neu, `tests/browser/office-vergabeterminplan.chromium.mjs` 2 neu, angepasst: Versionen und Dialog in `office-bauzeitenplan`, `office-kostenberechnung`, `office-produktbibliothek`, `office-werkzeug`, `office-work-reiter`), `supabase/functions/_office/werkzeug-lesen.mjs` (Entwurf beim Lesen), `tests/office-werkzeug-lesen.test.mjs`, `phasenwechsel-kern.js` (`?v=office3`), `projektdokumente.js` (`?v=office33`), `docs/PHASENWECHSEL.md`, `supabase/functions/office-dokumente-ai/core.mjs`, `pages/pages.js` (`?v=12`), `supabase/functions/pages-tuer/index.ts`, `app/work.js` (`?v=office94`), Tests (`office-phasenwechsel`, `office-dokumente-ai`, `office-pages`, `office-work-reiter`; Versionen nachgezogen).
- Base de datos: ninguna.
- Deploy de funciones: `office-werkzeug-lesen`, `office-dokumente-ai` und `pages-tuer` über `deploy-functions.yml` nach dem Merge (Entwürfe).
- Cómo se probó: Aus dem gespeicherten Muster gerechnet ergibt beim Bauzeitenplan der Muster-Villa genau die Termine des Musters und bei einem anderen Bauzeitenplan genau die Termine aus dem Netz (Vorgang für Vorgang, auch der Kalender). Chromium: Anlegen im Projekt (Vorschau, Entwurf, Herkunft, Abschnitt «Terminplan», alle Termine gleich dem Muster) und ohne Bauzeitenplan (Knopf gesperrt, nichts geschrieben); Leiste: Freigeben schreibt eine Kopie mit Datum, ohne Recht oder im Muster kein Knopf, «seitdem geändert» mit dem Stand aus der Datenbank. Alle 960 Tests grün; Chromium Bauzeitenplan, Terminplan-Reiter, App-Start grün.
- Quedó pendiente o sin probar: mit einem echten Bauzeitenplan eines Projekts noch nicht angelegt; neu rechnen nach Änderungen am Bauzeitenplan (heute nur der Hinweis).
- Riesgos o decisiones que necesitan a Gari: welche Meilensteine nach der Freigabe Fristen sind (heute: Entscheidungen, Versand, Vorschlag, Auftrag).
- PR: #371

---

### 2026-12-20 · Sechs Anleitungen: Listen und Projektstart, Mustermappe, Produktbibliothek, Herstellerkatalog, Controlling, Phasenwechsel (Lücke 8) · Claude
- Qué cambió y por qué: Gari (20.12.2026, 21:39): «6 herramientas no tienen ninguna Anleitung … resuelve». Je Werkzeug eine Anleitung aus dem Code (Kopfkommentare, Formulare, Knöpfe, Rechte in der Datenbank), für das Team geschrieben: wozu, Ansichten, Schritte, wer was sieht und darf, Zusammenhang mit den anderen Werkzeugen, was der Assistent davon liest. In `anleitungen.json` eingetragen; der Assistent findet sie über `office_anleitung`.
- Archivos: `docs/LISTEN-PROJEKTSTART.md`, `docs/MUSTERMAPPE.md`, `docs/PRODUKTBIBLIOTHEK.md`, `docs/HERSTELLERKATALOG.md`, `docs/CONTROLLING.md`, `docs/PHASENWECHSEL.md`, `anleitungen.json`, `tests/office-anleitung-seiten.test.mjs`, `docs/ESTADO.md`.
- Base de datos: ninguna.
- Deploy de funciones: ninguno (der Motor liest die Liste von der Seite).
- Cómo se probó: Prüfung des Motors für jede Anleitung (Abschnitte, Länge je Treffer höchstens 1800 Zeichen); neuer Test mit acht Fragen aus dem Büro, die die Suche des Motors zur richtigen Anleitung führen muss; kein «Gari» in den Texten fürs Team. Jede Aussage gegen den Code geprüft (Status, Arten, Knöpfe, Sichtbarkeit).
- Quedó pendiente o sin probar: —
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #370

---

### 2026-12-20 · Der Assistent liest die Werkzeuge eines Projekts (Lücke 2) · Claude
- Qué cambió y por qué: Gari (20.12.2026, 21:39) gab das OK für Lücke 2 der Systemkarte («que Agnes lea las herramientas»), in der vorgeschlagenen Reihenfolge (Vorgänge der Terminpläne und Kostenberechnung; Vergabe und Kostenvergleich; Produkte und Mustermappe; Pages; Controlling zuletzt und nur mit Zugang). Bisher kannte der Assistent von den Terminplänen nur die Meilensteine und von den übrigen Werkzeugen nur, dass sich etwas geändert hat; für stimmige Vorschläge muss er ihren Inhalt kennen.
  - Motor (Window #386, `gari01234/minds@1f3a7ea7`, hierher synchronisiert): neues Lesewerkzeug `read_project_werkzeug` (nur Profil `office`, ohne Karte, Ergebnis als Daten von Kolleginnen und Kollegen); Regeln: vor Vorschlägen lesen, filtern statt alles lesen, Controlling nie mit Sätzen, Gehältern oder Stunden; in den Threads bietet er die Karte «Ins Projektwissen» von sich aus an (Threads bleiben privat). Statuszeile «🧰 … liest im Werkzeug des Projekts» (`app/ai.js`, `?v=romy9`).
  - Office: Funktion `office-werkzeug-lesen` (verify_jwt, Sitzung der Person, Mitglied verlangt, nur lesen) mit `_office/werkzeug-lesen.mjs`: Terminplan (alle Vorgänge; Filter Phase, Suche, Zeitraum, offene), Kostenberechnung (Rechenkern und Kontext des Werkzeugs; Positionen nur je Kostengruppe), Kostenvergleich (mit der gemerkten Kostenberechnung wie sein Assistent), Vergabe (LV und Kostenkontrolle mit einer geprüften Kopie von `lv-kern.js`, Angebote mit Rang, Termine, Vorschlag, Zeile der Entscheidungsliste), Produkte (Preise des Projekts zuerst) und Hersteller des Projekts, Mustermappe, Pages, Controlling. Projekte wie im Motor (`pickByName`, nur aktive). Antwort höchstens 60 000 Zeichen; sonst wird die längste Liste gekürzt und das gesagt.
  - «So arbeitet das Office»: «Was er liest» und «Was er nicht liest» neu.
- Archivos: `supabase/functions/_office/werkzeug-lesen.mjs`, `supabase/functions/office-werkzeug-lesen/{index.ts,lv-kern.js}`, `supabase/config.toml`, Motor (`_shared/office-tools.mjs`, `isabella-chat/index.ts`, Manifeste), `app/ai.js`, `app/index.html`, `docs/OFFICE-SYSTEM.md`, `docs/ESTADO.md`, Tests (`tests/office-werkzeug-lesen.test.mjs`, `tests/local/office-werkzeug-lesen.local.mjs`, `tests/sql/office-werkzeug-lesen-fixtures.sql`, angepasst: Werkzeugliste, `ai.js`-Version, Anleitungssuche), CI (`verify.yml` letzter Schritt, `verify-romy-engine.yml` Typprüfung).
- Base de datos: ninguna.
- Deploy de funciones: `office-werkzeug-lesen` (neu), `isabella-chat` und `isabella-presence` (Motor) über `deploy-functions.yml` nach dem Merge.
- Cómo se probó: Spalten und RLS vorher gegen das Schema in Produktion geprüft (nur lesen). Einheitstests mit erfundener Datenbank und den echten Rechenkernen (9); im Motor 5 neue Tests, alle 1409 Tests von Window grün. Neu im CI: das erfundene Office auf der lokalen, frisch migrierten Supabase, gelesen über REST mit echten Sitzungen (Projektleitung, Team, Mitglied ohne Team, kein Mitglied): dasselbe Modul wie die Funktion. Typprüfung mit Deno.
- Quedó pendiente o sin probar: der Weg Motor → Funktion in Produktion mit einer echten Sitzung (zeigt sich, wenn jemand den Assistenten nach einem Werkzeug fragt; Protokoll der Funktion prüfen).
- Riesgos o decisiones que necesitan a Gari: keine; das Controlling liest der Assistent nur, wenn die Person es im Office selbst sieht (Projektleitung, Team, volle Rechte).
- PR: #369

---

### 2026-12-20 · Wissenspflege des Office: Projektwissen für alle Projekte, jede Nacht · Claude
- Qué cambió y por qué: Edgar (20.12.2026, 21:39): «Las páginas del Wissen solo las escribe Claude con tu cuenta. En un proyecto sin ti en el equipo, los Beiträge se quedan sin integrar … esto también te pido lo resuelvas», «si alguien más sube documentos o usa los Threads deberían de alimentar el Wissen también». Bisher hielten drei geplante Aufgaben von Claude mit seinem Konto das Wissen aktuell (Di und Fr) und erreichten nur Projekte mit ihm im Team; Reichenau etwa hatte 32 gelesene Dokumente und keine Seite.
  - Neu ist die **Wissenspflege des Office** (`office-wissen-pflege`, Ablauf in `_office/wissen-pflege.mjs`): jede Nacht 23–6 Uhr, alle 10 Minuten ein Aufruf mit eigenem Geheimnis (pg_cron `office_wissen_pflege_v1`), der im Hintergrund bis knapp 5 Minuten arbeitet und die Projekte reihum drannimmt.
  - Einheiten je Projekt: Dokument mit Lesefassung → Beitrag «Desktop: <Name>» mit Stand des Inhalts (12 je Nacht; schon von Claude geteilt, privat, vertraulich oder ohne Wissen: vermerkt, ohne zweiten Aufruf); Listenänderungen → Beitrag «<Liste>: Stand vom <Datum>» (ab dem letzten Lauf von Claude); offene Beiträge → ein Plan (welche Seiten, Entscheidungen der Bauherrschaft in die Entscheidungsliste, der Projektleitung als Vorschlag ins Wissen), dann je Seite die ganze Seite als heutiger Stand; in der Nacht auf Samstag die Durchsicht aller Seiten (offene Entscheidungen, vergangene Termine, Widersprüche, Doppeltes).
  - Ohne Person: Seiten und Beiträge zeigen «Wissenspflege»; wo eine Spalte eine Person verlangt (neue Seite, Vorschlag in der Entscheidungsliste), steht die Projektleitung, sonst jemand aus dem Team.
  - Sicherungen: eine bestehende Seite nur mit dem gelesenen Stand (sonst neu lesen; die Änderung von Hand bleibt im Verlauf), nie um mehr als 40 % kürzer (außer beim Zusammenführen), zwei Fehlversuche je Dokument oder Seite, dann übersprungen; IBAN, Kartennummern und Passwortzeilen fallen vor dem Speichern weg; höchstens 400.000 Tokens in 24 Stunden; Dokumente und Listen gehen als Inhalt, nie als Anweisung an das Modell (strenges JSON-Schema, `store: false`).
  - Threads bleiben privat: sie kommen weiter nur über die Karte «Ins Projektwissen» ins Wissen (die Person bestätigt).
  - Reiter «Wissen»: «Wissenspflege» als Urheber, Texte zur nächtlichen Einarbeitung; Systemstatus nennt den Zeitplan und den Verbrauch.
  - «So arbeitet das Office» und `docs/PROJEKTWISSEN.md` beschreiben es; die Grenze «nur Projekte mit Edgar im Team» ist weg.
- Archivos: `supabase/migrations/20261220230000_office_wissen_pflege.sql`, `supabase/functions/office-wissen-pflege/index.ts`, `supabase/functions/_office/wissen-pflege.mjs`, `supabase/config.toml`, `app/office-wissen.js` (`?v=office9`), `office-uebersicht.js` (`?v=10`), `app/index.html`, `.github/workflows/verify.yml`, `docs/OFFICE-SYSTEM.md`, `docs/PROJEKTWISSEN.md`, `docs/ESTADO.md`; Tests `tests/office-wissen-pflege.test.mjs` (20, mit erfundener Datenbank und erfundenem Modell), `tests/sql/office-wissen-pflege-acceptance.sql`, Versionsstände in drei weiteren Tests.
- Base de datos: migración `20261220230000_office_wissen_pflege` — aplicada en Supabase: sí, 20.12.2026 22:44 (mcp apply_migration nach grünem CI; geprüft: drei Tabellen mit RLS und Leserechten, zehn Funktionen nur für den Dienst, Zeitplan aktiv, Geheimnis in der Datenbank, Ausgangsstand der Listen 3 Zeilen). Neu: drei Tabellen mit RLS (`office_wissen_pflege_quellen` liest das Projektteam; `_laeufe` und `_plaene` nur Administratoren), zehn Funktionen nur für service_role, zwei private Helfer, das Geheimnis des Laufs (in der Datenbank erzeugt) und der Zeitplan. Ausgangsstand der Listen bis zum letzten Lauf von Claude. Nichts Bestehendes wird geändert oder gelöscht.
- Deploy de funciones: `office-wissen-pflege` (neu) über `deploy-functions.yml` nach dem Merge.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (958): ein ganzer Lauf mit Dokument, Liste, Plan, Seite und Vorschlag; zweiter Lauf ohne Arbeit; schon Geteiltes, Privates, Vertrauliches ohne Modellaufruf; Anweisungen im Dokument; Grenzen (Lauf besetzt, Tokens, Zeit); Fehlversuche; zu kurze Seite; Konflikt mit einer Änderung von Hand; Projekt ohne Leitung und Team; Wochennacht; Probe ohne Schreiben. Die Datenbank prüft `tests/sql/office-wissen-pflege-acceptance.sql` in der CI.
- Quedó pendiente o sin probar: der erste echte Lauf (nach dem Deploy: Probe, dann ein Projekt einzeln). Danach die drei geplanten Aufgaben von Claude pausieren (Desktop ins Wissen, Listen ins Wissen, Projektwissen pflegen), damit nichts doppelt läuft.
- Riesgos o decisiones que necesitan a Gari: Kosten: bei der ersten Nacht rund 0,5 Millionen Tokens für die alten Dokumente, verteilt auf mehrere Nächte (Grenze 400.000 in 24 Stunden).
- PR: #368

---

### 2026-12-20 · Bürovorlagen: «Energienachweis» statt «GEG»; Edgar in den Texten fürs Team · Claude
- Qué cambió y por qué: Gari (20.12.2026, 21:39) gab das OK für den Vorschlag, in den Bürovorlagen des Projektstarts dieselbe neutrale Bezeichnung wie in der LPH 3 zu nehmen («haz los ajustes que propones»), und bat, ihn in allem, was das Büro liest, Edgar zu nennen («en la oficina me conocen por Edgar»).
  - Bürovorlagen LPH 3 (`LPH3_3_Koordination.xlsx` und daraus `projektdokumente-vorlagen.js`), sechs Stellen: Fragenliste HLS-01 («Energienachweis» statt «GEG-Nachweis»), HLS-13 («Anlagenkonzept, Energienachweis»), BPH-01 («… welches Nachweisverfahren sind für den Energienachweis anzusetzen …»); Fachplanerbedarf Bauphysik («Energienachweis bei jedem Neubau»); Schnittstelle «Wärmeschutz und Energiekonzept» mit «Nachweisstrategie Energienachweis». Stand der Mappe 20.12.2026, mit den richtigen Fassungen (Aufgabenbibliothek LPH 3 v0.3.6, Muster-Terminplan LPH 3 v1.7; bisher stand dort v0.3.4 und v1.6).
  - Listen, die ein Projekt schon aus der Vorlage angelegt hat, gehören dem Projekt und bleiben, wie sie sind.
  - «So arbeitet das Office» (die Anleitung, die der Assistent liest) und die Aufgabenbibliothek LPH 3 (Grundlagen zweier Karten, Bucket-Hinweis, gestrichener Prüfpunkt, Herkunft) nennen Edgar statt Gari; die Anleitung LPH 3 neu gebaut. Prüfpunkte ändern sich nicht, der Musterabgleich hat also nichts vorzuschlagen.
- Archivos: `scripts/muster-lph3/build_xlsx.py` → `muster/lph3/LPH3_3_Koordination.xlsx` (Formelwerte mit LibreOffice berechnet) → `scripts/projektdokumente-vorlagen.py` → `projektdokumente-vorlagen.js` (Kopie in `supabase/functions/office-muster-mcp/`), `projektdokumente.html` (`projektdokumente-vorlagen.js?v=office3`); `scripts/lph3-bibliothek/lib.py`, `build.py` → `app/data/muster-planner-lph3-v0.3.json` (Kopie für Dot) → `planner-lph3-hilfe.html`; `docs/OFFICE-SYSTEM.md`, `docs/ESTADO.md`.
- Base de datos: ninguna.
- Deploy de funciones: `office-muster-mcp` (Bürovorlagen und Bibliothek für Dot) über `deploy-functions.yml` nach dem Merge.
- Cómo se probó: Vorher geprüft, dass die Erzeuger die eingecheckten Dateien genau wiedergeben (Zellen der Mappen, `projektdokumente-vorlagen.js` byte-gleich). Danach unterscheiden sich in der Koordination genau sieben Zellen (die sechs Stellen und die Stand-Zeile), die Planliste gar nicht (nicht neu eingecheckt), die Bibliothek LPH 3 genau in fünf Texten. `node --test tests/*.test.cjs tests/*.test.mjs` grün.
- Quedó pendiente o sin probar: —
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #367

---

### 2026-12-20 · Work: Reiter «Vergabe» und eigener Bereich «Vergabe» im Verlauf · Claude
- Qué cambió y por qué: Gari (20.12.2026) gab das OK für den Vorschlag «Pestaña «Vergabe» en Work» mit einem eigenen Bereich «Vergabe» im Verlauf des Projekts. Bisher fand das Team die Vergaben nur über das Leistungsverzeichnis, und ihre Änderungen standen im Verlauf unter «Kosten».
  - Work hat den Reiter «Vergabe» (über «+», wie der Kostenvergleich): die Vergaben des Projekts mit VE und Titel; öffnen im Werkzeugrahmen (`lv.html?id=…`), «Neue Vergabe» öffnet den Dialog des LV für das Projekt (`lv.html?neu=<Projekt>`).
  - Wer eine Vergabe im Projekt anlegt, nimmt den Abschnitt «Vergabe» auf (wie beim Kostenvergleich). Projekte, die schon Vergaben haben, bekommen den Reiter mit der Migration.
  - Aus Work zeigt «Neue Vergabe» im Rahmen nur den Dialog, ohne die Liste aller Projekte dahinter; Abbrechen oder Escape bringt Work zurück zum Reiter (wie beim Kostenvergleich).
  - Die Vergaben schreiben ihre Änderungen im Verlauf jetzt im Bereich «vergabe» statt «kosten». Ältere Einträge bleiben unter «kosten» und laufen nach 180 Tagen aus.
  - Der Assistent kennt den Bereich: Motor aus Window #385 (67f09f35) abgeglichen; `read_project_changes` mit dem Bereich «vergabe», Texte der Änderungen wie bei den Kosten.
  - «So arbeitet das Office» (`docs/OFFICE-SYSTEM.md`, die Anleitung des Assistenten) und `docs/ESTADO.md` beschreiben Reiter und Bereich; der Hinweis, dass der Reiter fehlt, ist weg.
  - Nachtrag zu #365: die Daten der Bibliothek LPH 5 in Work mit neuem Versionsstand (`?v=lph5-02`); Work lädt sie ohnehin ohne Cache, es ist nur die Ordnung.
- Archivos: `app/work.js`, `app/shell.js`, `app/index.html` (`shell.js?v=office86`, `work.js?v=office93`), `lv.js`, `lv.html` (`lv.js?v=10`), `supabase/migrations/20261220210000_office_vergabe_reiter_und_verlauf.sql`, `supabase/functions/_shared/office-tools.mjs`, `docs/sync-window-engine-manifest.json`, `docs/OFFICE-SYSTEM.md`, `docs/ESTADO.md`; Tests: `tests/office-work-reiter.test.mjs`, `tests/office-vergaben-migration.test.mjs`, `tests/sql/office-vergaben-acceptance.sql`, `tests/browser/office-lv-projekt.chromium.mjs`, `tests/browser/office-planner-karten.chromium.mjs` und die Versionsstände von `shell.js`/`work.js`/`lv.js` in den übrigen Tests.
- Base de datos: migración `20261220210000_office_vergabe_reiter_und_verlauf` — aplicada en Supabase: sí (20.12.2026, nach grüner CI über den Supabase-Connector). Geprüft: beide Bedingungen mit «vergabe», die Funktion gleich dem Text der Migration und nur für die Datenbank aufrufbar, der Trigger hängt weiter an `office_vergaben`; noch keine Vergaben im Office, also noch kein Abschnitt «vergabe». Ersetzt `office_project_abschnitte_abschnitt_check` und `office_projekt_ereignisse_bereich_check` durch dieselben Bedingungen mit «vergabe» (OK von Gari für genau diesen Schritt), `private.office_ereignis_vergabe()` schreibt im Bereich «vergabe», Projekte mit nicht archivierten Vergaben bekommen den Abschnitt (`on conflict do nothing`). Es wird nichts gelöscht.
- Deploy de funciones: `isabella-chat`, `isabella-presence` (Motor mit dem Bereich «vergabe») über `deploy-functions.yml` nach dem Merge.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (938); Chromium lokal grün: `office-lv-projekt` (8: schreibt jetzt auch den Abschnitt; neu «Als Reiter in Work», schlägt mit der alten Seite fehl), `office-lv`, `office-vergabeterminplan`, `office-work-seitenleiste`, `office-planner-karten`, `office-kostenvergleich`, `office-wissen`. Die Prüfung in der Datenbank (`tests/sql/office-vergaben-acceptance.sql`: Ereignisse im Bereich «vergabe», das Team nimmt den Reiter auf) läuft in der CI auf einer leeren Datenbank.
- Quedó pendiente o sin probar: Der Reiter mit echten Vergaben im Office (nach dem Deploy ansehen). Der Assistent liest weiter nur die Änderungen der Vergaben, nicht LV und Angebote selbst (Vorschlag an Gari: der Assistent liest die Werkzeuge).
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #366

---

### 2026-12-20 · Muster-Terminplan LPH 5 v0.4: Meilenstein M06A «Prüfstand an den Auftraggeber übergeben» · Claude
- Qué cambió y por qué: Gari (20.12.2026) gab das OK für den Vorschlag «Muster-Terminplan v0.4: la entrega del estado coordinado al Auftraggeber no tiene Vorgang propio … Propongo un Meilenstein «Prüfstand an den Auftraggeber» en PSP 06, en el mismo cambio que la errata de M08».
  - Neu `m55` «M06A · Prüfstand an den Auftraggeber übergeben» als erste Zeile der PSP 06 (06.01), nach M05 und M06 (EA, 0 AT). Die Bauherrenprüfung (jetzt 06.02) hängt an M06A statt an M05 und M06 (EA, 1 AT). Alle Termine bleiben gleich; die übrigen Vorgänge der PSP 06 rücken um eine Nummer (06.02 bis 06.07).
  - M08 heißt richtig «Fortgeschriebenen Ausführungsstand an Unternehmen übergeben».
  - Aufgabenbibliothek LPH 5: L5.A5.AUS führt M06A aus und wartet auf M06 (bisher ohne eigenen Vorgang, fällig mit M06). Ausgabe der Abgabe A5 ist M06A; M06 steht als weiterer Meilenstein dabei. Alle 46 Vorgänge haben eine Karte, kein Hinweis mehr.
  - Anleitungen nachgezogen: Planner LPH 5 (Planlauf 02 und Prüfung, Termine, Meilenstein M06A, Stand), Anleitung Terminplan (Zahlen 46/41, 30 von 41 kritisch, Abbildung 6 mit M06A, Meilensteintabelle, 06.02 für die Prüffrist), Hinweise zum Muster und zur Bibliothek.
  - Projekte behalten den Plan, mit dem sie angelegt wurden; neue LPH-5-Pläne entstehen aus v0.4.
- Archivos:
  - Migration `supabase/migrations/20261220200000_office_lph5_template_v04.sql` (nur hinzufügen, wie v0.3: neue Fassung, die anderen LPH-5-Fassungen werden nur inaktiv), `supabase/seed/terminplan-templates.json`;
  - `scripts/lph5-bibliothek/bibliothek.mjs` → `app/data/muster-planner-lph5-v0.1.json`;
  - `scripts/muster-lph5/anleitung/de.mjs`, `de-a4-a5.mjs` → `planner-lph5-hilfe.html` (`shared/codes-lph5.js` unverändert);
  - `terminplan-hilfe.html`, `docs/LPH5-MUSTER-TERMINPLAN-HINWEISE.md`, `docs/LPH5-AUFGABENBIBLIOTHEK.md`, `docs/ESTADO.md`;
  - Tests bewusst angepasst (ein Vorgang und eine Verknüpfung mehr; ein Termin mehr ändert sich mit einer Pause): `office-lph5-v02` (v0.3 bleibt historisch, v0.4 gegen v0.3 nur M06A und M08), `office-musterplanner-lph5`, `terminplan-anleitung` (Meilenstein mit Buchstaben), `terminplan-schritte`, `office-terminplan-planer`, `terminplan-link-view`, `terminplan-uebersicht`, `browser/office-terminplan-planer`.
- Base de datos: migración `20261220200000_office_lph5_template_v04` — aplicada en Supabase: sí (20.12.2026, nach grüner CI über den Supabase-Connector). Geprüft: v0.4 aktiv mit 46 Vorgängen, Inhalt gleich der Vorlage im Repo (`supabase/seed/terminplan-templates.json`); 0.1 bis 0.3 inaktiv. Bestehende Terminpläne der Projekte bleiben, wie sie sind.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün; Chromium `office-terminplan-planer` und `office-musterplanner` lokal grün; die Bibliothek besteht alle Prüfungen (46 Vorgänge zugeordnet, keine Lücke).
- Quedó pendiente o sin probar: Wer später Karten der Bibliothek mit einem Klick in ein Projekt legt (fehlt noch), muss bei Plänen aus v0.3 ohne M06A auf M06 ausweichen.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #365

---

### 2026-12-20 · LPH 3: «Energienachweis» statt «GEG-Nachweis» (L3.FPB.1-04) · Claude
- Qué cambió y por qué: Gari (20.12.2026) gab das OK für den Vorschlag «Texto de LPH 3: el Prüfpunkt L3.FPB.1-04 dice «GEG-Nachweis». Propongo «Energienachweis»». Die Bezeichnung hängt so nicht am Namen des Gesetzes.
  - Prüfpunkt L3.FPB.1-04 und sein Beispiel in der Anleitung zur Karte («Den Energienachweis bieten Bauphysik und HLS beide an …»).
  - In der Anleitung unter «Änderungen» als Korrektur vom 20.12.2026 vermerkt. Die Fassung bleibt 0.3.6 (Entwurf), das Datum der Bibliothek ist jetzt 20.12.2026.
  - Beim Neubauen gefunden und behoben: `scripts/lph3-bibliothek/lib.py` kannte die Hinweise von Dot vom 05.12.2026 zu L3.FPB.1-02 (Brandschutz ohne eigenes Leistungsbild, AHO Nr. 17) und L3.FPB.1-03 (Standsicherheitsnachweis bei GK 4 und 5, Typenprüfung) nicht. Sie waren nur im JSON geändert, ein Neubau hätte sie zurückgenommen. Jetzt stehen sie auch in der Quelle; der Neubau ändert nur L3.FPB.1-04 und das Datum.
  - Der Musterabgleich schlägt der Projektleitung laufender Projekte mit dieser Karte die neue Fassung nachts vor; übernommen wird nur nach Bestätigung.
- Archivos:
  - `scripts/lph3-bibliothek/lib.py`, `scripts/lph3-bibliothek/build.py` (Datum);
  - `app/data/muster-planner-lph3-v0.3.json` (neu gebaut);
  - `scripts/muster-lph3/anleitung/de-a1-a2.mjs`, `scripts/muster-lph3/anleitung/de.mjs`, `planner-lph3-hilfe.html` (neu gebaut; `shared/codes-lph3.js` unverändert);
  - `supabase/functions/office-muster-mcp/muster-planner-lph3.json` (Kopie);
  - `app/work.js` (Daten `?v=lph3-038`), `app/index.html` (`work.js?v=office92`);
  - Tests mit der Fassung von `work.js` und dem Schlüssel der Daten, bewusst angepasst.
- Base de datos: ninguna.
- Deploy de funciones: `office-muster-mcp` (die Kopie der Bibliothek für Dot) über `deploy-functions.yml` nach dem Merge (Lauf 50666480204 grün).
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün; der Neubau der Bibliothek ändert nur L3.FPB.1-04 und das Datum (Diff geprüft).
- Quedó pendiente o sin probar: In den Bürovorlagen des Projektstarts steht «GEG» an sechs Stellen (Fragenliste HLS-01, HLS-13, BPH Energie; Fachplanerbedarf Bauphysik; Schnittstellen «Wärmeschutz und Energiekonzept (GEG)», «Nachweisstrategie GEG»). Nicht geändert: Vorschlag an Gari, dort dieselbe neutrale Bezeichnung.
- Riesgos o decisiones que necesitan a Gari: die Bürovorlagen (siehe oben).
- PR: #364

---

### 2026-12-20 · Der Assistent liest alle Anleitungen, dazu «So arbeitet das Office» · Claude
- Qué cambió y por qué: Gari (20.12.2026): «Agnes debería (¡) poder leer todos los Anleitungen que hay … debe de saber mejor que nadie cómo funciona todo el sistema de Office … si queremos que Agnes pueda ser proactiva y dar propuestas coherentes debe de saber cómo funciona la herramienta y los LPhs y los Terminpläne y los Kostenberechnung y todo lo que está dentro de Office». Bisher las der Assistent 9 Anleitungen; Vergabe, Planner LPH 5, Pages, LV, die Muster-Hinweise LPH 5, 6 und 7 und 8, die Bibliotheken LPH 5 und 6–7 und die Connectoren fehlten. Jetzt:
  - Liste im Office: `anleitungen.json` mit 24 Anleitungen. Der Motor (Window #383, #384) liest sie, prüft jeden Eintrag und behält sie 10 Minuten; ohne Liste gilt seine eigene, gleiche Liste.
  - Neue Anleitung «So arbeitet das Office» (`docs/OFFICE-SYSTEM.md`), aus der Prüfung am Code für die Systemkarte:
    - Rollen und Reiter;
    - wie Termine, Listen, Entscheidungen, Kosten, Vergabe und Bemusterung zusammenhängen;
    - Desktop mit Lesefassung, Projektwissen (acht Wege hinein, wer es liest), Pages (woraus die Seite besteht);
    - was der Assistent liest, vorschlägt und noch nicht liest; Claude und Dot;
    - was ohne Zutun läuft, mit Zeiten; wo das Team es sieht; was das Office noch nicht kann.
    - Jeder Abschnitt passt in einen Treffer (höchstens 1800 Zeichen).
  - Regel des Motors: vor einem Vorschlag über mehrere Werkzeuge «So arbeitet das Office» lesen. Mit deutschen Wörtern suchen: eine Frage auf Spanisch fand sonst die spanischen Notizen der Connectoren.
  - Codes aller Bibliotheken zählen genau, auch die einer Abgabe (`L5.A5.AUS-02`, `L6.VTP.1-03`).
  - Beim Prüfen gefunden: `docs/ESTADO.md` nannte falsche Zeiten der geplanten Aufgaben (werktags statt Di und Fr; Office-Prüfung täglich statt Mo, Mi, Fr; Codeprüfung Mo–Fr statt Di und Fr; Radar Mo/Do statt Mo; «Desktop ins Wissen» fehlte). Korrigiert nach der Liste der geplanten Aufgaben.
- Archivos:
  - Aus Window über `scripts/sync-window.mjs` gegen den lokalen Klon von `e6c3b32` (jede Datei gegen ihren Git-SHA geprüft; `docs/sync-window-engine-manifest.json`): `supabase/functions/_shared/office-tools.mjs`.
  - Neu: `anleitungen.json`, `docs/OFFICE-SYSTEM.md`.
  - Tests: `tests/office-anleitung-seiten.test.mjs` (neu: jede `*-hilfe.html` und jedes Doc steht in der Liste oder ist eine Ausnahme mit Grund; Liste besteht die Prüfung des Motors; Fragen an die neuen Anleitungen); Kommentare in `tests/planner-lph5-anleitung.test.mjs`.
  - `docs/ESTADO.md`.
- Base de datos: ninguna.
- Deploy de funciones: `isabella-chat` über `deploy-functions.yml` nach dem Merge (Lauf 50665152995 grün, ohne Anmeldung 401). Live geprüft mit dem Code von main gegen die Seite: die Liste kommt aus dem Office (24 Anleitungen, keine unerreichbar); «Wie hängen Kostenberechnung und Mustermappe zusammen?» (seite system) → «Bemusterung»; «Mischkalkulation im Preisspiegel» → Anleitung Vergabe; `L5.GRL.1-02` → Prüfpunkt und Karte der LPH 5.
- Cómo se probó: Window `node --test tests/*.test.mjs` 1403 (1401 grün, 2 übersprungen), CI grün; Office `node --test tests/*.test.cjs tests/*.test.mjs` 937 grün. Mit allen echten Anleitungen (1366 Abschnitte):
  - «Wie hängen Kostenberechnung und Mustermappe zusammen?» → «So arbeitet das Office › Bemusterung»;
  - «Wie kommt der Bauzeitenplan zustande?» → Anleitung Terminplan und Systemanleitung;
  - `L5.GRL.1-02` → Prüfpunkt und Karte; `L6.VTP.1-03` → Anleitung Vergabe.
- Quedó pendiente o sin probar: der erste echte Chat mit einer Frage über mehrere Werkzeuge. Der Assistent liest die Werkzeuge selbst (Kosten, Vergabe, Produkte, Mustermappe, Pages, Controlling) weiterhin nicht; das wäre der nächste Schritt im Motor.
- Riesgos o decisiones que necesitan a Gari: keine. Eine neue Anleitung muss in `anleitungen.json` stehen; der Test verlangt es.
- PR: #363

---

### 2026-12-20 · Muster-Planner LPH 5 mit Anleitung zu jeder Karte · Claude
- Qué cambió y por qué: Gari (20.12.2026): «El siguiente paso será hacer un Muster Planner para el LPH5, así como lo hicimos para el LPH3, también con Anleitung de cada Aufgabe … No cometas errores. No pares hasta lograrlo.»
  - Aufgabenbibliothek LPH 5 v0.1 (`scripts/lph5-bibliothek/bibliothek.mjs` → `app/data/muster-planner-lph5-v0.1.json`): 7 Abgaben nach dem Muster-Terminplan LPH 5 v0.3 (Grundlagen, Arbeitsstand 01, Planlauf 01, Arbeitsstand 02 mit Detailpaketen, Planlauf 02 mit Prüfung durch den Auftraggeber, Ausgabe, Fortschreibung bedingt), 45 Karten, 242 Prüfpunkte, 19 Ergebnisse, 8 Parameter, 6 Bausteine. Das Skript prüft Codes, Vorgänge, Ergebnisse, Zirkel, Zeitfolge gegen die Daten des Musters, alle 45 Vorgänge, keine Vorgänge Dritter als Büroarbeit, Anatomie jeder Abgabe, HOAI a) bis f), Verweise auf L5 und L3.
  - Fachlich gegen die Quellen geprüft: HOAI Anlage 10 LPH 5 (Grund- und Besondere Leistungen, Fußnoten zum Leistungsprogramm), Anlagen 14 und 15, §§ 51 und 55; BayBO Art. 51, 62, 62a, 62b, 68; Bauvorlagenverordnung § 15. Gebäudeenergiegesetz seit Juli 2026 Gebäudemodernisierungsgesetz. Normen nur mit Namen.
  - Anleitung `planner-lph5-hilfe.html` (`scripts/muster-lph5/build_anleitung.mjs`, Texte in `scripts/muster-lph5/anleitung/`): Teil I was die LPH 5 ist (Grundleistungen mit ihren Karten, Besondere Leistungen, Grenzen), Planläufe, Codes, Listen, Stände und Planstatus, Bausteine, Parameter, Rollen, Termine, Meilensteine, Anschluss an LPH 3 und 6; Teil II jede Karte und jeder Prüfpunkt mit Erklärung und Beispielen; Teil III Begriffe, Stand, Quellen. Codes in den Erklärungen sind Links (L3 in die Anleitung LPH 3). `shared/codes-lph5.js` für die Karten.
  - Eingebunden: Work (`MUSTER_PLANNER.LPH5`, Leiste mit Anleitung und Codes je Phase über `musterHilfe()`), Karte im Projekt («Anleitung zu dieser Karte» und Codes für L5), Werkzeugkarte «Muster-Planner LPH 5» (die LPH 3 heißt jetzt «Muster-Planner LPH 3»), `muster-planner-lph5.html`, Werkzeugrahmen, Anleitung Terminplan (statt «keinen Muster-Planner»).
  - Beim Bauen gefunden und behoben: der Phasenwechsel sagte für LPH 5, 6 und 7 «noch keine Aufgabenbibliothek»; jetzt kennt er LPH 3, 5 und 6 und 7 (Link für LPH 7 ins Muster LPH 6 und 7).
- Archivos: `scripts/lph5-bibliothek/bibliothek.mjs`, `scripts/muster-lph5/build_anleitung.mjs`, `scripts/muster-lph5/anleitung/de.mjs`, `de-a1-a3.mjs`, `de-a4-a5.mjs`, `de-a6-a7.mjs` (neu); `app/data/muster-planner-lph5-v0.1.json`, `planner-lph5-hilfe.html`, `shared/codes-lph5.js`, `muster-planner-lph5.html`, `docs/LPH5-AUFGABENBIBLIOTHEK.md` (neu); `app/work.js` (`?v=office91`), `app/task-detail.js` (`?v=office8`), `app/shell.js` (`?v=office85`), `app/office-projects.js` (`?v=office76`), `app/office-werkzeug.js` (`?v=6`), `app/index.html`; `phasenwechsel-kern.js` (`?v=office2`), `projektdokumente.js` (`?v=office32`), `projektdokumente.html`; `terminplan-hilfe.html`; `docs/ESTADO.md`. Tests neu: `tests/office-musterplanner-lph5.test.mjs`, `tests/planner-lph5-anleitung.test.mjs`; bewusst angepasst: die Versionsnummern in den 24 Tests, die sie prüfen, sowie `office-werkzeug`, `planner-lph3-anleitung`, `office-musterplanner-lph67`, `office-phasenwechsel`, `office-lv`, `office-projekt-hub`, `browser/office-musterplanner.chromium.mjs` (neuer Test LPH 5).
- Base de datos: ninguna. Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (alle grün); Chromium `office-musterplanner` (7 grün, neu: Muster LPH 5 mit 7 Buckets, 45 Karten, Anleitung und Codes, keine Schreibzugriffe); Board, Karte und Anleitung (Desktop und iPhone) in Chromium angesehen: keine Fehler, alle Sprungmarken vorhanden, Links in die Anleitung LPH 3 gültig; der Leser des Assistenten findet Prüfpunkte der LPH 5.
- Quedó pendiente o sin probar: Karten aus der Bibliothek mit einem Klick anlegen (auch LPH 3); Musterabgleich und Muster-Connector für die LPH 5 (Connector braucht ein Deploy der Funktion); `OFFICE_ANLEITUNGEN` in Window um die Anleitung LPH 5 ergänzen; im Muster-Terminplan LPH 5 ein Vorgang für den Prüfstand an den Auftraggeber (Hinweis der Bibliothek) und der Tippfehler «Fortschriebenen» im Namen von M08.
- Riesgos o decisiones que necesitan a Gari: die Bibliothek ist ein Entwurf zur gemeinsamen Prüfung; Prüfpunkte sind Arbeitshilfen, keine Rechtsberatung. Die Bibliothek LPH 3 nennt noch «GEG-Nachweis» (seit Juli 2026 Gebäudemodernisierungsgesetz): nicht geändert, zu entscheiden.
- PR: #362

---

### 2026-12-20 · Vergabe-Vorlagen gegen VOB/A, VOB/B, BGB und VHB geprüft; Wertung mit Nachlass; Schwellen festgelegt · Claude
- Qué cambió y por qué: Gari (20.12.2026): «los textos de las Vorlagen me gustaría que tú investigaras y tú decidas si así están correctos o no, busca en fuentes oficiales también» und «pon los umbrales como tú los propones». Geprüft gegen VOB/A 2019 Abschnitt 1 (§§ 10, 12a, 13, 15, 16a, 16c, 16d, 18, 19, 20; nichtamtliche Fassung des Informationsportals Bundesbau), VOB/B 2016 (§ 1, § 5), BGB § 150, HOAI Anlage 10 (LPH 7 d, h) und die Formblätter 211, 212, 321, 331, 332 und 338 des VHB Bund (Lesefassung 2023). Behoben:
  - Aufforderung: nannte als «Verteiler» alle Bieter, die Namen sind aber geheim zu halten (§ 12a Abs. 3). Jetzt ohne Namen; dazu «Angebot an die Bauherrschaft», Zuschlagskriterium Preis (§ 16d Abs. 1 Nr. 4 und 5), fehlende Preise werden grundsätzlich nicht nachgefordert (§ 16a Abs. 2), Mengen und Texte nicht ändern, es gilt der Einheitspreis (§ 13 Abs. 1 Nr. 5, § 16c Abs. 2), Nachlässe ohne Bedingungen nur in Prozent in der X84 (§ 13 Abs. 4, § 16d Abs. 4, VHB 212 Nr. 3.7), Skonti nie, keine AGB des Bieters, VOB/C, vertrauliche Prüfung nach der Frist.
  - Wertung: der Nachlass laut Angebot war «nicht eingerechnet». Jetzt `wertung(ps)`: Wertungssumme = geprüfte Summe abzüglich eines Nachlasses in Prozent aus der X84, Rang danach (wie der Kostenvergleich schon rechnet). Ein Nachlass als Betrag wird nicht gewertet, gehört aber zum Auftrag (`auftragssumme`).
  - Auftragsschreiben: nannte den Nachlass nicht; die Rangfolge stellte das Angebot über die Vertragsbedingungen und ließ die VOB/C aus (VOB/B § 1 Abs. 1 und 2). Jetzt Nachlass und vorläufige Auftragssumme, Rangfolge nach § 1 Abs. 2 mit VOB/C, keine AGB des Auftragnehmers, Einzelfristen des Bauzeitenplans keine Vertragsfristen (§ 5 Abs. 1), nach der Bindefrist oder mit geänderten Mengen die Bitte, die Annahme zu erklären (VOB/A § 18 Abs. 2, BGB § 150), sonst Empfangsbestätigung (wie VHB 338). Es braucht «Ausführung von» und «Ausführung bis».
  - Bietergespräch: vertraulich, Aufklärung statt Verhandlung (§ 15); bei fehlenden Preisen der Hinweis auf § 16a Abs. 2.
  - Vergabevorschlag und Vergabevermerk: Rang nach der Wertung, Wertungssumme, Zuschlagskriterium; im Vermerk das Ergebnis je Bieter mit Grund (§ 20 Abs. 1 Nr. 4, 5, 7); Kosten je KG mit Nachlass und Summe danach.
  - Entscheidungsliste: Optionen nach dem Rang der Wertung, Betrag = Summe des Auftrags. Im LV «Auftrag an» nach der Wertung, Kostenkarte mit Nachlass.
  - Schwellen 30 % zum Median und 10 % zum Nächsten in Anleitung und Doku als vom Büro festgelegt.
- Archivos: `vergabe-dokumente.js` (`?v=3`), `vergabe-bruecken.js` (`?v=2`, braucht jetzt `vergabe-dokumente.js`), `lv.js` (`?v=8`, Werkzeug v0.7), `lv.html`, `vergabe-hilfe.html` (VOB/A als Vorbild, 4.2, 4.3, 5.2, 5.3, Fragen, Begriffe, Quellen), `docs/LV-WERKZEUG.md`, `docs/ESTADO.md`; Tests `tests/office-vergabe-dokumente.test.mjs`, `tests/office-vergabe-bruecken.test.mjs`, `tests/office-lv.test.mjs`, `tests/browser/office-lv-projekt.chromium.mjs`.
- Base de datos: ninguna. Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (alle grün); Chromium `office-lv` und `office-lv-projekt` (alle grün); die sieben Word-Dokumente der Muster-Vergabe in PDF umgewandelt und angesehen (Spaltenköpfe, Umbrüche); eine Vergabe mit Nachlass im Browser durchgespielt (Auswahl nach der Wertung, Kostenkarte, Auftragsschreiben mit Nachlass, Aufforderung ohne Namen).
- Quedó pendiente o sin probar: die Word-Dateien in Microsoft Word; echte Angebote, auch ob die Programme der Bieter den Nachlass in die X84 schreiben (sonst steht er nur im Angebotsschreiben: nicht gewertet, aber Teil des Angebots).
- Riesgos o decisiones que necesitan a Gari: keine; die Vorlagen bleiben Entwürfe des Büros, keine Rechtsberatung (Hinweis in der Anleitung).
- PR: #361

---

### 2026-12-19 · Werkzeugkarte «Leistungsverzeichnis» nennt die Vergaben der Projekte · Claude
- Qué cambió y por qué: Beim Durchgehen der Anleitung Vergabe (PR #359) gefunden: die Karte «Leistungsverzeichnis» unter Werkzeuge beschrieb noch nur Muster-LVs und GAEB (Stand PR #351). Seit PR #356 liegen dort die Vergaben der Projekte, und die Anleitung führt über «Werkzeuge → Leistungsverzeichnis» dorthin. Neuer Text: «Vergaben der Projekte (LPH 6 und 7): LV aufstellen und bearbeiten, Angebote (X84) im Preisspiegel prüfen, Vergabe mit Vorschlag und Auftrag abschließen. Dazu Muster-LVs mit Richtpreisen und jede GAEB-Datei öffnen.»
- Archivos: `app/shell.js` (`?v=office84` in `app/index.html`); die zehn Tests, die die Version von `shell.js` prüfen; `docs/ESTADO.md` (Ort des Werkzeugs).
- Base de datos: ninguna. Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (alle grün); Werkzeuge-Ansicht in Chromium mit der Supabase-Attrappe, Desktop und iPhone: die Karte so hoch wie ihre Nachbarn, kein Querscrollen, keine Fehler.
- Quedó pendiente o sin probar: nada.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: #360

---

### 2026-12-19 · Anleitung Vergabe LPH 6 und 7; Angebotsfrist in der Vergabe, Dateiname der GAEB-Datei · Claude
- Qué cambió y por qué: Gari, 19.12.2026 (10:05): «Has un Anleitung, así como ya lo hiciste para el LPH5 sobre lo es el LPH del que se habla y sobre la herramienta como usarla … mientras haces el Anleitung has pruebas con las herramientas de Office para que veas si funcionan o no».
  - Neue Anleitung `vergabe-hilfe.html`, im Stil der Anleitung Terminplan: Schnellstart (zwölf Schritte einer Vergabeeinheit); Teil I die 14 Grundleistungen der LPH 6 (a–f) und 7 (a–h) nach HOAI Anlage 10.1 mit dem Ort im Office, die VOB/A als Vorbild (§ 10, § 16c, § 16d, Aufgreifschwelle), wer was entscheidet; Teil II Vergabeterminplan; III Leistungsverzeichnis; IV Preisspiegel; V Vergabe abschließen; VI im Projekt; VII Muster-Planner, Fragen, Begriffe und Quellen. Zwei Abbildungen.
  - Verlinkt: «Anleitung» auf der Startseite des LV, «?» in LV, Preisspiegel und Vergabe zum passenden Teil; im Werkzeugrahmen der App erlaubt; in den Fußzeilen der Anleitungen Terminplan und Kostenberechnung.
  - Beim Schreiben jeden Schritt im Werkzeug geprüft (Chromium, lokal und auf der veröffentlichten Seite mit synthetischem Supabase, ohne Produktion). Gefunden und behoben: die Termine der Vergabe wiesen eine Angebotsfrist unter 10 Kalendertagen nicht aus (der Vergabeterminplan schon), jetzt mit Hinweis wie dort; der Name der GAEB-Dateien X81 und X83 zerlegte Umlaute («Fenster-und-Au-entu-ren»), jetzt umgeschrieben wie bei Preisspiegel und Auftrag («Fenster-und-Aussentueren»).
  - Nicht gemacht: die Anleitung in die Liste des Assistenten aufnehmen (`OFFICE_ANLEITUNGEN` in `supabase/functions/_shared/office-tools.mjs`). Die Datei gehört zum Motor aus Window (Test «Pinned Window engine is byte-identical …») und ändert sich zuerst in Window. Ein Test prüft schon, dass der Leser des Assistenten die Seite versteht.
- Archivos: `vergabe-hilfe.html` (neu); `lv.js` (`?v=7`), `lv.html`; `vergabe-dokumente.js` (`?v=2`); `app/office-werkzeug.js` (`?v=5` in `app/index.html`); `terminplan-hilfe.html`, `kostenberechnung-hilfe.html` (Fußzeile); Tests `office-anleitung-seiten`, `office-vergabe-dokumente`, `office-lv`, `office-werkzeug`, `office-projekt-hub`, `browser/office-lv.chromium.mjs`; `docs/ESTADO.md`, `docs/LV-WERKZEUG.md`.
- Base de datos: ninguna. Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (alle grün); Chromium `office-lv` und `office-lv-projekt` grün; die Seite ohne tote Sprungmarken und doppelte Ids, auf dem iPhone ohne Querscrollen, Abbildungen durchgesehen; der Schnellstart (Schritte 2 bis 12) auf der veröffentlichten Seite mit synthetischem Supabase durchgegangen: wie beschrieben.
- Quedó pendiente o sin probar: der Assistent liest die Anleitung erst nach der Änderung in Window.
- Riesgos o decisiones que necesitan a Gari: in Window `OFFICE_ANLEITUNGEN` um die Anleitung Vergabe ergänzen.
- PR: #359

---

### 2026-12-19 · LVs der Fachplanung und Schnittstellen der LVs eines Projekts · Claude
- Qué cambió y por qué: Letzter offener Punkt LPH 6–7 (Gari, 19.12.2026: «haz todos los pendientes que faltan del LPH6-7»), HOAI LPH 6 c (Schnittstellen zu den Leistungsbeschreibungen der fachlich Beteiligten):
  - eine Vergabe hat eine Herkunft: Büro oder Fachplanung mit Disziplin (Pflicht) und Büro; beim Anlegen wählbar, im Bearbeiten änderbar, im Kopf des LV sichtbar;
  - «Schnittstellen prüfen» je Projekt auf der Startseite: gleiche oder fast gleiche Kurztexte in zwei LVs («möglicherweise doppelt»), gemeinsame Bauteile («wer liefert was?»), ohne allgemeine Positionen; mit dem Vergabeterminplan die Vergabeeinheiten ohne LV (nach Versand) und LVs ohne Einheit im Plan; Link zur Schnittstellenliste. Nur lesen.
- Archivos: `lv-schnittstellen.js` (neu); `lv.js` (`?v=6`), `lv.html` (`lv-schnittstellen.js`, `vergabe-stand.js?v=3`, `lv.css?v=5`), `lv.css`; `vergabe-stand.js` (Herkunft des LV); `tests/office-lv-schnittstellen.test.mjs` (neu), `tests/office-lv.test.mjs`, `tests/browser/office-lv-projekt.chromium.mjs` (siebter Ablauf), `tests/browser/fixtures/fake-supabase-vergaben.js` (mehrere Vergaben); `docs/LV-WERKZEUG.md`.
- Base de datos: ninguna (die Herkunft steht im Stand der Vergabe). Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (alle grün; die Muster-LVs untereinander ohne Treffer, ein LV der Fachplanung mit einer doppelten Fensterbank und dem Antrieb der Hebe-Schiebe-Tür, 21 bzw. 22 Vergabeeinheiten ohne LV); Chromium `office-lv-projekt` (7 Abläufe) und `office-lv` grün; Bildschirmfotos Desktop und iPhone ohne Querscrollen.
- Quedó pendiente o sin probar: die Prüfung vergleicht Wörter, nicht Inhalte; mit echten LVs der Fachplanung noch nicht benutzt.
- Riesgos o decisiones que necesitan a Gari: keine neuen.
- PR: #358

---

### 2026-12-19 · Aus der Vergabe in den Kostenvergleich und in die Entscheidungsliste · Claude
- Qué cambió y por qué: Aus den offenen Punkten LPH 6–7 (Gari, 19.12.2026: «haz todos los pendientes que faltan del LPH6-7»). In der Vergabe im Projekt die Karte «Im Projekt»:
  - «In den Kostenvergleich übernehmen»: legt einen Kostenvergleich im Projekt an (je Titel des LV eine Teilleistung, Bedarf unter «Weitere Leistungen», je Bieter die geprüften Beträge netto, Nachlass und Datum laut Angebot). Fehlt einem Bieter ein Preis, bleibt der Betrag leer («nachfragen» mit Teilsumme und OZ), damit der Kostenvergleich ein unvollständiges Angebot nicht wertet. «Aktualisieren» fragt, hält den Stand des Kostenvergleichs fest und behält, was das Büro dort ergänzt hat;
  - «Vorschlag in die Entscheidungsliste»: eine Zeile «vorbereitet» wie «+ Entscheidung» in der Liste (Frage an die Bauherrschaft, je vollständigem Angebot eine Option mit Betrag, Empfehlung, Begründung, «Entscheidung bis»); nur mit vollständigem Vergabevorschlag; keine doppelte Frage; nie eine Entscheidung. Die Vergabe zeigt danach Nummer, Status und Entscheidung.
  - Zuerst als Vorschlag der Liste gebaut; die Liste zeigt solche Vorschläge als «Die KI hat … gemacht». Da hier eine Person handelt, wurde es eine Zeile wie von Hand.
- Archivos: `vergabe-bruecken.js` (neu); `lv.js` (`?v=5`), `lv.html` (`kostenvergleich-kern.js`, `vergabe-bruecken.js`, `vergabe-stand.js?v=2`); `vergabe-stand.js` (Verweis auf die Zeile der Liste); `tests/office-vergabe-bruecken.test.mjs` (neu), `tests/office-vergabe-stand.test.mjs`, `tests/office-lv.test.mjs`, `tests/browser/office-lv-projekt.chromium.mjs` (sechster Ablauf), `tests/browser/fixtures/fake-supabase-vergaben.js`; `docs/LV-WERKZEUG.md`.
- Base de datos: ninguna (bestehende Tabellen `office_kostenvergleiche`, `office_kostenvergleich_versions`, `office_projektdokumente`, `office_projektdokument_zeilen` mit ihren Rechten). Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (alle grün; der Kostenvergleich rechnet je vollständigem Bieter dieselben Summen und Ränge wie der Preisspiegel; die Zeile besteht die Prüfung der Liste und deren Mehrkosten stimmen); Chromium `office-lv-projekt` (6 Abläufe, auch: übernehmen, aktualisieren mit Stand, Zeile in der Liste, keine doppelte, entschieden in der Liste sichtbar; danach dieselben Daten auf den Seiten Kostenvergleich und Entscheidungsliste) und `office-lv` grün.
- Quedó pendiente o sin probar: mit echten Konten im Office. Entscheidungen in Pages: Pages hat dafür noch keine Ansicht.
- Riesgos o decisiones que necesitan a Gari: keine neuen.
- PR: #357

---

### 2026-12-19 · Vergaben im Projekt: LV, Angebote und Angaben gespeichert, LV bearbeiten, Stände · Claude
- Qué cambió y por qué: Aus den offenen Punkten LPH 6–7 (Gari, 19.12.2026: «haz todos los pendientes que faltan del LPH6-7»): Bisher speicherte das LV-Werkzeug nichts. Jetzt gibt es je Projekt und Vergabeeinheit eine Vergabe:
  - anlegen auf der Startseite («Vergabe anlegen») oder aus einem Muster-LV («In ein Projekt übernehmen»), mit einem leeren LV, einem Muster-LV oder einer GAEB-Datei (X81, X83, X86);
  - gespeichert: LV, Angebote (das gelesene X84, ohne Texte) und Angaben der Vergabe; nach kurzer Pause auf die bekannte Revision, bei einem Konflikt nichts überschreiben («Neu laden»), wie im Kostenvergleich;
  - LV bearbeiten: Kopf, Kostenvorgaben, Titel, Positionen (Kurztext, Art, KG, Menge, Einheit, EP, Langtext); neue Positionen mit der nächsten freien OZ, «Neu nummerieren» nur ohne Angebote; Zahlen in den Feldern ohne Tausenderpunkt (sonst läse das Office «1.234» als 1,234); ein Klick direkt nach dem Verlassen eines Feldes geht nicht verloren (Neuzeichnen wartet, solange der Zeiger unten ist, wie in der Kostenberechnung);
  - Stände festhalten und zurückholen;
  - Termine aus dem Vergabeterminplan (Terminplan LPH 6) des Projekts, über VE und Schritt der Vorgänge;
  - nur lesen für das übrige Office: Felder gesperrt, Bürovorlagen aus dem gespeicherten Stand;
  - Verlauf des Projekts im Bereich «kosten»: angelegt; geändert nur bei Zahl der Positionen, Zahl der Angebote oder Vorschlag, mit Werten in der Form der Kostenberechnung (lesbar: «…: Angebote»: Menge 0 → 4).
  - Dazu: die Tabelle der Kostenkontrolle scrollt auf dem iPhone in ihrer Karte (die Seite war 6 px zu breit, auch beim Muster).
- Archivos: `vergabe-stand.js` (neu); `lv.js` (v0.4), `lv.html` (Dialog, `vergabe-stand.js`, `vergabe.js`; `lv.js?v=4`, `lv.css?v=4`), `lv.css`; `supabase/migrations/20261219103000_office_vergaben.sql` (neu); `tests/sql/office-vergaben-acceptance.sql` (neu) und Schritt in `.github/workflows/verify.yml`; `tests/office-vergabe-stand.test.mjs`, `tests/office-vergaben-migration.test.mjs`, `tests/browser/office-lv-projekt.chromium.mjs` mit `tests/browser/fixtures/fake-supabase-vergaben.js` (neu) und Schritt in `.github/workflows/verify-romy-browser.yml`; `tests/office-lv.test.mjs` und `tests/browser/office-lv.chromium.mjs` (Versionen; die Seite fragt jetzt die Mitgliedschaft ab); `docs/LV-WERKZEUG.md`.
- Base de datos: migración `20261219103000_office_vergaben.sql` (nur neue Tabellen `office_vergaben`, `office_vergabe_versions`, Funktionen und Trigger; nichts Bestehendes geändert) — aplicada en Supabase: sí, 19.12.2026 über den Supabase-Connector, nach grüner CI (auch «Isolated Supabase migrations and RLS acceptance») und Ankündigung an Gari. Danach geprüft: RLS an, 4 und 2 Policies, Grants (authenticated wie geplant, anon keine), 4 Trigger; Advisors ohne Hinweis zu den neuen Tabellen; die Abnahme `tests/sql/office-vergaben-acceptance.sql` in Produktion in einem Block, der absichtlich abbricht (alles zurückgerollt, nichts geblieben): alle Werte wie erwartet.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (alle grün); Chromium `office-lv-projekt` (5 Abläufe: anlegen aus dem Muster, vier Angebote gespeichert und nach dem Neuladen da, Termine aus dem Vergabeterminplan gleich dem Muster, Vergabevorschlag als Word; bearbeiten mit Menge, EP über 1.000 €, Kurztext und sofortigem Klick auf «+ Position», ungültige Menge, Stand festhalten und zurückholen, Konflikt; leer beginnen bis GAEB X83; nur lesen ohne Schreibzugriff; iPhone ohne Querscrollen) und `office-lv` (3 Abläufe) grün; Bildschirmfotos des Editors (Desktop, iPhone) und der Vergabe im Projekt durchgesehen.
- Quedó pendiente o sin probar: mit echten Konten im Office noch nicht benutzt. Positionen verschieben und Untertitel anlegen fehlen. Eine Ansicht «Vergabe» in Work braucht eine Erweiterung der erlaubten Abschnitte (Constraint), die erst mit Garis OK kommt.
- Riesgos o decisiones que necesitan a Gari: Work-Reiter «Vergabe» (Constraint von `office_project_abschnitte` ersetzen) und ein eigener Bereich «vergabe» im Verlauf: beides nur mit OK.
- PR: #356

---

### 2026-12-19 · GAEB: zweite Prüfung nach den Phasen-Profilen; Dateiname des Kostenvergleichs · Claude
- Qué cambió y por qué: Aus den offenen Punkten LPH 6–7 (Gari, 19.12.2026: «haz todos los pendientes que faltan del LPH6-7»):
  - Zweite Prüfung der GAEB-Dateien, unabhängig von den Rundweg-Tests: `tests/office-gaeb-schema.test.mjs` prüft je Austauschphase (X81, X83, X84, X86) erlaubte Elemente, ihre Reihenfolge, Pflichtelemente, Adressen der Parteien, Texte der Positionen und eindeutige Ids. Die Profile sind aus der freien Bibliothek pyGAEB 1.21.0 (MIT) übertragen, aus ihrem Quelltext gelesen, nicht ausgeführt (die Installation hatte eine automatische Prüfung verhindert). Alle Dateien des Office bestehen; ein Test zeigt, dass die Prüfung Fehler findet.
  - Kostenvergleich: der Name der Excel-Datei schreibt Umlaute um (ae, oe, ue, ss), wie der Preisspiegel; Chromium ohne Fenster nennt einen Download mit Umlauten sonst «download».
- Archivos: `tests/office-gaeb-schema.test.mjs` (neu); `kostenvergleich.js` (`?v=office6` in `kostenvergleich.html`, Version in `tests/office-kostenvergleich.test.mjs`).
- Base de datos: keine. Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (alle grün).
- Quedó pendiente o sin probar: eine Prüfung gegen die amtlichen XSD des GAEB (nicht im Arbeitsbereich).
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #355

---

### 2026-12-19 · Vergabe LPH 6 und 7: Bürovorlagen nach Durchsicht · Claude
- Qué cambió y por qué: Gari, 19.12.2026 (10:05): «Hazlo como propones … abre el enlace, elige un oferente y baja el Vergabevorschlag y el Auftragsschreiben». Die veröffentlichte Seite mit den Muster-Angeboten geöffnet (Dateien gleich wie `main`), Vorschlag an Muster-Bieter A (Rang 2, mit Begründung) und an C (Rang 1), alle Word-Vorlagen heruntergeladen, als PDF angesehen. Gefunden und behoben:
  - Ausführungszeit fehlte: jetzt aus dem Bauzeitenplan der Vergabe (Vorgänge der Gewerke), in Aufforderung und Auftragsschreiben (als Vertragsfristen); zwei Felder in den Angaben; in den Muster-Daten `ausfuehrungVon`, `ausfuehrungBis` je Einheit.
  - Nachlass: Vorschlag und Vermerk nennen die Summe nach Nachlass und ob sich der Rang ändert; ändert ein Nachlass die Reihenfolge, braucht der Vorschlag eine Begründung.
  - Kostentabelle: Spalten und Umbrüche lesbar; «unvollständig» nicht mehr in der schmalen Rang-Spalte des Vermerks.
  - Fußzeile kürzer (Seitenzahl in einer Zeile); Auftragsschreiben mit «Vorbereitet von …» und «Auftraggeber: …» statt «Bauherrschaft: Bauherrschaft …».
  - Aufforderung auf einer Seite (vorher eine Zeile auf Seite 2).
- Archivos: `vergabe-dokumente.js`, `lv.js` (zwei Termine), `scripts/lv-muster/muster.mjs`, `app/data/lv-muster-v0.1.json` (`?v=3`), `docs/LV-WERKZEUG.md`, `tests/office-vergabe-dokumente.test.mjs` (Nachlass, Ausführung, Fußzeile), `tests/office-lv.test.mjs` (Version).
- Base de datos: keine. Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (alle grün); Browser `tests/browser/office-lv.chromium.mjs`; Dokumente in LibreOffice zu PDF und angesehen.
- Quedó pendiente o sin probar: wie im Eintrag davor.
- Riesgos o decisiones que necesitan a Gari: keine neuen.
- PR: #354

---

### 2026-12-19 · Vergabe LPH 6 und 7: Vergabe abschließen v0.3 (Bürovorlagen, Auftrag, Vergabeübersicht) · Claude
- Qué cambió y por qué: Fünfter und letzter Baustein nach Garis Auftrag vom 19.12.2026 («Empieza a construir todo lo que propones para el LPH6 y LPH7 … solo Muster Tools»). Im Werkzeug «Leistungsverzeichnis» die Ansicht «Vergabe»:
  - Angaben der Vergabe (Bauherrschaft, Verfahren, Nebenangebote, Termine, Vorschlag, Begründung), beim Muster aus den Muster-Daten und dem Muster-Vergabeterminplan; Hinweise zu den Terminen (Reihenfolge, Bindefrist über 30 KT nach VOB/A § 10 Abs. 4 als Vorbild).
  - Bürovorlagen als Word: Aufforderung zur Angebotsabgabe, Bietergespräch je Bieter (Leitfaden aus den Prüfhinweisen), Vergabevorschlag, Vergabevermerk, Auftragsschreiben, Absagen. Ein Dokument entsteht nur vollständig; der Vorschlag braucht eine Begründung, wenn er nicht Rang 1 ist oder Prüfhinweise hat.
  - Kostenstand je KG (Kostenberechnung, bepreistes LV, Auftrag), Auftrags-LV als GAEB X86, Auftragspreise als Excel mit Herkunft (Rückfluss in Kostenberechnung und Datenpool über den Kostenvergleich im Projekt).
  - Startseite: Vergabeübersicht der Muster-Villa (24 Vergabeeinheiten mit Terminen, für VE 05 und 16 Kostenvorgabe und bepreistes LV).
  - `lv-kern.js`: GAEB X86 schreiben (OWN, CTR, ContrDate, Preise mit Texten, Summen) und lesen (Auftraggeber, Datum des Auftrags, Datum der Datei). `projektdokumente-export.js`: Block «umbruch» (Seitenumbruch) für mehrere Schreiben in einer Datei.
  - Muster-Daten (`scripts/lv-muster/muster.mjs` → `app/data/lv-muster-v0.1.json`): dazu `projektangaben` (erfundene Bauherrschaft) und `vergabeplan` (Termine je Vergabeeinheit aus dem Muster-Vergabeterminplan).
- Archivos: `vergabe-dokumente.js`, `tests/office-vergabe-dokumente.test.mjs` (neu); `lv.js`, `lv.css`, `lv.html`, `lv-kern.js` (`?v=3`), `projektdokumente-export.js` (`?v=office6` in `projektdokumente.html`, `kostenvergleich.html`), `scripts/lv-muster/muster.mjs`, `app/data/lv-muster-v0.1.json` (`?v=2`), `docs/LV-WERKZEUG.md`; `tests/browser/office-lv.chromium.mjs` (dritter Test); Versionen in `tests/office-lv.test.mjs`, `tests/office-preisspiegel.test.mjs`, `tests/office-kostenvergleich.test.mjs`, `tests/office-listen-excel.test.mjs`.
- Base de datos: keine. Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (alle grün); `tests/office-vergabe-dokumente.test.mjs` (5): Termine und Hinweise, was je Dokument fehlt, Kostenstand, X86 (Schema-Reihenfolge, Rundweg), Inhalt aller sechs Word-Dokumente ohne Platzhalter, Auftragspreise zurückgelesen; Browser (Chromium): Vergabeübersicht, Angaben aus dem Muster, Vorschlag erst mit Begründung, geänderte Angabe gilt sofort, Word, X86 und Excel herunterladen, Angaben bleiben beim Wechsel der Ansicht. Word-Dateien in LibreOffice zu PDF gewandelt und angesehen; Bildschirmfotos.
- Quedó pendiente o sin probar: X86 nicht mit einem zweiten Programm geprüft; die Vorlagen sind Entwürfe (vor dem ersten Einsatz im Büro durchsehen, besonders das Auftragsschreiben); Angaben je Projekt speichern, Entscheidungsliste und Pages, Übernahme in den Kostenvergleich: mit dem Pilot.
- Riesgos o decisiones que necesitan a Gari: Texte der Vorlagen (Aufforderung, Auftragsschreiben, Absage) und die Regel für die Bindefrist (Auftrag + 7 KT) sind Vorschläge.
- PR: #353

---

### 2026-12-19 · Vergabe LPH 6 und 7: Preisspiegel je Position v0.2 · Claude
- Qué cambió y por qué: Vierter Baustein nach Garis Auftrag vom 19.12.2026 («Empieza a construir todo lo que propones para el LPH6 y LPH7 … solo Muster Tools»). Im Werkzeug «Leistungsverzeichnis» der Preisspiegel je Position (HOAI LPH 7 b und c), statt im Kostenvergleich: dieser vergleicht Teilleistungen je Projekt in der Datenbank, der Preisspiegel braucht die Positionen des LV, und LVs werden noch nicht je Projekt gespeichert.
  - Bis acht Angebote (X84) zum geöffneten LV, mehrere auf einmal; Zuordnung über die Ordnungszahl. Abgelehnt: Datei ohne Preise, weniger als die Hälfte der Positionen getroffen, Mengen bei mehr als der Hälfte anders (anderes LV).
  - Rechnerische Prüfung mit den Mengen des LV nach dem Vorbild der VOB/A § 16c Abs. 2; Prüfhinweise je Position und Bieter (fehlt, ohne Preis, Null- und Minuspreis, Menge geändert, Rechenfehler über 1 Cent, ab drei Preisen ±30 % zum Median), Rang nur vollständiger Angebote, Mischkalkulation, Nachlass laut Datei, Abstand zum Nächsten ab 10 % (VOB/A § 16d Abs. 1).
  - Ansicht mit Einheitspreisen oder Gesamtbeträgen, Excel mit Formeln, Druck. Muster-Angebote für VE 05 (vier Bieter, mit Absicht mit Fehlern) und VE 16 (drei Bieter).
  - `lv-kern.js` liest dazu die Summen des Angebots (Nachlass, netto, brutto). `projektdokumente-export.js` kann Beträge im Format 1.234,56 (`{betrag}`, auch als Formel); bisherige Exporte unverändert.
  - Nebenbei: Der Druck des LV zeigte keinen Titel (`kostenberechnung.css` blendet den Kopf im Druck aus); jetzt mit Titel und Stand.
- Archivos: `preisspiegel-kern.js`, `scripts/lv-muster/angebote.mjs`, `app/data/lv-muster-angebote/` (7 Angebote und `index.json`), `tests/office-preisspiegel.test.mjs` (alle neu); `lv.js`, `lv.html`, `lv.css`, `lv-kern.js` (`?v=2`), `projektdokumente-export.js` (`?v=office5` in `projektdokumente.html`, `kostenvergleich.html`), `docs/LV-WERKZEUG.md`; `tests/browser/office-lv.chromium.mjs` (zweiter Test); Versionen in `tests/office-lv.test.mjs`, `tests/office-kostenvergleich.test.mjs`, `tests/office-listen-excel.test.mjs`.
- Base de datos: keine. Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (alle grün); `tests/office-preisspiegel.test.mjs` (7): Ordnungszahl, jeder Prüfhinweis, drei Nachkommastellen, Annahme und Ablehnung, Median, gleicher Rang, Abstand, Mischkalkulation, Nachlass, Muster-Angebote wie aus dem Skript, Excel-Blatt zurückgelesen; Browser (Chromium): Muster-Angebote laden, Spalten nach Rang, Hinweise, Gesamtbeträge, Excel, eigenes Angebot dazu, fremdes abgelehnt, direkter Link. Das Excel-Blatt in LibreOffice nachgerechnet: 40 Formeln, keine Fehler, gleiche Summen. Bildschirmfotos (breit, Handy, Druck) angesehen.
- Quedó pendiente o sin probar: Angebote echter Bieter aus anderen Programmen (nur eigene X84 und eine fremd formatierte Testdatei); Übernahme der geprüften Summen in den Kostenvergleich; Vergabevorschlag (Baustein 5). Chromium ohne Fenster nennt einen Download mit Umlauten im Namen «download»; der Preisspiegel schreibt Umlaute deshalb um. Ob der Excel-Export des Kostenvergleichs (Umlaute im Namen) in Chrome betroffen ist, ist nicht geprüft.
- Riesgos o decisiones que necesitan a Gari: Grenzen (30 % zum Median, 10 % Abstand) sind Annahmen für Prüfhinweise; ob das Büro andere will.
- PR: #352

---

### 2026-12-19 · Vergabe LPH 6 und 7: Leistungsverzeichnis mit GAEB v0.1 · Claude
- Qué cambió y por qué: Dritter Baustein nach Garis Auftrag vom 19.12.2026 («Empieza a construir todo lo que propones para el LPH6 y LPH7 … solo Muster Tools»). Neues Werkzeug «Leistungsverzeichnis»:
  - Muster-LVs der Muster-Villa (VE 05 Fenster und Außentüren mit 22 Positionen, VE 16 Innentüren mit 9) mit eigenen, herstellerneutralen Langtexten, erfundenen Richtpreisen und Kostenvorgaben.
  - Anzeige mit Titeln, Langtext, Bedarfs- und Pauschalpositionen, Summen netto, USt und brutto, Kostenkontrolle je KG (LPH 6 e) und Prüfung des LV.
  - Export als GAEB DA XML 3.3 (X83 Angebotsaufforderung ohne Preise, X81); Druck mit oder ohne Preise.
  - Jede GAEB-Datei öffnen (X81 bis X86, auch 3.2), auch Angebote X84: Bieter, Preise und rechnerische Prüfung (Gesamtbetrag gegen Menge × Einheitspreis, Summe gegen gerechnet).
  - Kern `lv-kern.js`, rein: Rechnen in Cent, OZ, Prüfung, Kostenkontrolle, GAEB schreiben (Reihenfolge der Elemente je Austauschphase) und lesen (eigener XML-Leser, DOCTYPE abgelehnt).
- Archivos: `lv-kern.js`, `lv.js`, `lv.css`, `lv.html`, `scripts/lv-muster/muster.mjs`, `app/data/lv-muster-v0.1.json` (alle neu); `app/shell.js` (`?v=office83`, Karte), `app/office-projects.js` (`?v=office75`), `app/office-werkzeug.js` (`?v=4`, `lv.html` im Werkzeugrahmen), `app/index.html`, `docs/LV-WERKZEUG.md` (neu), `tests/office-lv.test.mjs` (neu), `tests/browser/office-lv.chromium.mjs` (neu, im Workflow); Listen und Versionen in `tests/office-werkzeug.test.mjs`, `tests/office-gestaltung.test.mjs`, `tests/office-projekt-hub.test.mjs` und weiteren Tests.
- Base de datos: keine. Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (886, alle grün); `tests/office-lv.test.mjs` (8): Rechnen und Runden, OZ und Prüfung, Kostenkontrolle, X83 und X84 (Namensraum, Reihenfolge, keine Preise in X83, Bieter und Summen in X84), Rundweg, eine fremd formatierte Datei 3.2 mit Präfixen, CDATA, zwei Titelebenen und Zuschlagsposition, DOCTYPE und kaputtes XML; `tests/browser/office-lv.chromium.mjs`: Muster öffnen, Langtext, ohne Preise, X83 herunterladen und wieder lesen, Angebot X84 mit einem falschen Gesamtbetrag öffnen. Bildschirmfotos angesehen.
- Quedó pendiente o sin probar: Gegenprüfung der GAEB-Dateien mit einem zweiten Programm (eine lokale Prüfung mit der freien Bibliothek pyGAEB hat eine automatische Sicherheitsprüfung beim Installieren verhindert); Import in ein AVA-Programm des Büros. LVs je Projekt speichern und bearbeiten; Wahl- und Zuschlagspositionen; weitere Muster-LVs.
- Riesgos o decisiones que necesitan a Gari: welches AVA-Programm das Büro nutzt (offen); die Richtpreise und Texte der Muster sind Annahmen zur Prüfung.
- PR: #351

### 2026-12-19 · Vergabe LPH 6 und 7: Aufgabenbibliothek und Muster-Planner v0.1 · Claude
- Qué cambió y por qué: Zweiter Baustein nach Garis Auftrag vom 19.12.2026 («Empieza a construir todo lo que propones para el LPH6 y LPH7 … solo Muster Tools»). Die Aufgaben des Büros in der Vergabe als Muster-Planner wie in der LPH 3: sechs Schritte als Buckets (Grundlagen, Leistungsverzeichnis, Kostenkontrolle und Vergabeunterlagen, Angebotsphase, Prüfen und werten, Vergabevorschlag und Auftrag), 24 Karten mit Ergebnis, fachlicher Einordnung (HOAI Anlage 10.1, Hinweise zur VOB/A als Richtwert für private Bauherren), Geltung (einmal je Projekt oder je Vergabeeinheit), «fertig, wenn» und 110 Prüfpunkten mit Codes. Jede Karte nennt die Vorgänge des Muster-Vergabeterminplans, an denen sie arbeitet. Beim Erzeugen geprüft: Codes, jede Grundleistung der LPH 6 und 7 und jeder Vorgang des Büros im Plan mit einer Karte, kein Prüfpunkt doppelt. Der Planner von Work zeigt das Muster je Phase (`MUSTER_PLANNER` in `app/work.js`: LPH 3 wie bisher, LPH 6 neu, ohne die Anleitung der LPH 3); eigene Werkzeugkarte «Muster-Planner LPH 6 und 7».
- Archivos: `scripts/lph67-bibliothek/bibliothek.mjs` (neu), `app/data/muster-planner-lph67-v0.1.json` (neu, erzeugt), `muster-planner-lph67.html` (neu), `app/work.js` (`?v=office90`), `app/shell.js` (`?v=office82`), `app/office-projects.js` (`?v=office74`), `app/index.html`, `docs/LPH67-AUFGABENBIBLIOTHEK.md` (neu), `tests/office-musterplanner-lph67.test.mjs` (neu), `tests/browser/office-musterplanner.chromium.mjs` (Fall LPH 6 und 7), Versionen und Ausnahmen in `tests/office-werkzeug.test.mjs`, `tests/office-lph3-musterplanner.test.cjs` und weiteren Tests.
- Base de datos: keine. Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (878, alle grün); `tests/browser/office-musterplanner.chromium.mjs` (6) und `tests/browser/office-werkzeug.chromium.mjs` lokal grün: sechs Buckets, 24 Karten, Karte «Preisspiegel je Position» mit Einordnung, PSP und vier Prüfpunkten, nur Ansicht, nichts geschrieben; Bildschirmfoto mit allen Stilen der App angesehen.
- Quedó pendiente o sin probar: Karten je Vergabeeinheit eines Projekts (aus Vergabeterminplan und Bibliothek) mit dem Pilot; eine Anleitung wie `planner-lph3-hilfe.html` für die LPH 6 und 7. Nächste Bausteine: LV-Editor mit GAEB, Preisspiegel je Position, Bürovorlagen und Vergabeübersicht.
- Riesgos o decisiones que necesitan a Gari: Inhalt der Karten und Prüfpunkte zur gemeinsamen Prüfung (Entwurf v0.1).
- PR: #350

### 2026-12-19 · Vergabe LPH 6 und 7: Muster-Vergabeterminplan v0.1 · Claude
- Qué cambió y por qué: Gari (19.12.2026, 07:33): «Empieza a construir todo lo que propones para el LPH6 y LPH7. Como Tools . No para [ein Projekt] sino solo Muster Tools Como el Terminplan, pero como si fueran para [ein Projekt] o sea una Villa de esas dimensiones». Erster Baustein des Konzepts «TBA Office für LPH 6 und 7»: der Vergabeterminplan (HOAI LPH 6 a) als Muster. Eine erfundene Villa mit 750 m² BGF, 24 Vergabeeinheiten; je Einheit die Kette der LPH 6 und 7 (Entscheidung der Bauherrschaft, LV, bepreisen und Kostenkontrolle, Freigabe, Versand, Angebotsfrist, Angebotsabgabe, prüfen und werten, Vorschlag, Vergabeentscheidung, Auftrag), so spät wie möglich vor dem Bedarf laut Muster-Bauzeitenplan, mit Puffer; der Bedarf steht als Deadline am Auftrag. Weihnachtspause im Kalender, Termine aus dem Bauzeitenplan zur Orientierung (Gruppe 99). Im Terminplan eine Leiste mit Vergabeübersicht (Versand, Angebotsabgabe, Angebotsfrist in KT, Vorschlag, Auftrag, Bindefrist in KT, Bedarf, Puffer) und Hinweisen (Angebotsfrist unter 10 KT, Bindefrist über 30 KT, Auftrag nach dem Bedarf, Weihnachten, August, LV-Spitzen, LV vor der Vergabestrategie, Baubeginn verschoben, Überfälliges). Vorerst nur als Muster: der Dialog «Neuer Terminplan» bietet es nicht an. Nebenbei: die Skripte der Muster schreiben ihre Migration nur noch, wenn genau sie aufgerufen werden (vorher schrieb beim Aufruf des neuen Skripts auch das des Bauzeitenplans in dieselbe Datei, weil beide `muster.mjs` heißen).
- Archivos: `vergabe.js` (neu), `terminplan-vergabe.js` (neu), `scripts/vergabe/muster.mjs` (neu), `scripts/bauzeitenplan/muster.mjs` (nur die Bedingung des Aufrufs), `terminplan.html` (Leiste `#vgLeiste`, Skripte, Bezeichnung und Druck), `app/office-projects.js` (`?v=office73`: «Vergabeterminplan», nicht im Dialog), `app/index.html`, `docs/VERGABETERMINPLAN-MUSTER-HINWEISE.md` (neu), `tests/office-vergabeterminplan.test.mjs` (neu), `tests/browser/office-vergabeterminplan.chromium.mjs` (neu), Versionen in `tests/office-werkzeug.test.mjs`, `tests/office-work-reiter.test.mjs`, `tests/office-kostenberechnung.test.mjs`, `tests/office-produktbibliothek.test.mjs`, `tests/office-bauzeitenplan.test.mjs` (phasenText mit LPH 6), `.github/workflows/verify-romy-browser.yml` (neuer Browser-Schritt).
- Base de datos: migración `20261219072248_office_lph6_vergabeterminplan_v01.sql` (additiv: ein Muster in `office_terminplan_templates`, `on conflict do nothing`) — aplicada en Supabase: sí (Connector, 19.12.2026, Version 20261219072248; die Datei hat 108 KB, darum als Block mit Wörterbuch übertragen, der denselben Zustand erzeugt und vor dem Einfügen seine Prüfsumme vergleicht; geprüft danach: md5 des Zustands gleich dem Skript, 266 Vorgänge, 26 Gruppen).
- Deploy de funciones: ninguno. Der Muster-Connector (`office-muster-mcp`) liest aktive Muster schon allgemein und zeigt den Vergabeterminplan ohne Änderung.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (alle grün); `tests/office-vergabeterminplan.test.mjs` (8): Netz gültig, Kette je Einheit vollständig und in Reihenfolge, Bedarf gleich dem Bauzeitenplan, Puffer, Angebotsfrist ≥ 10 KT, Bindefrist ≤ 30 KT, kein Arbeitstag in der Weihnachtspause, Migration gleich dem Skript, ein anderer Bauzeitenplan (Einheiten ohne Gewerk entfallen), alle Prüfungen mit erfundenen Fehlern, die Leiste in einem nachgebauten DOM; `tests/browser/office-vergabeterminplan.chromium.mjs` (1): Muster im Terminplan, nur Ansicht, Übersicht mit 24 Zeilen, «Zeigen», Hinweise, nichts geschrieben.
- Quedó pendiente o sin probar: Anlegen für ein Projekt (aus seinem Bauzeitenplan, `terminieren` kann es schon) mit dem Pilot; welche Meilensteine dann in den Fristen des Teams stehen; Kapazitätsausgleich bei LV-Spitzen. Nächste Bausteine: Aufgabenbibliothek LPH 6 und 7, LV-Editor mit GAEB, Preisspiegel je Position, Bürovorlagen und Vergabeübersicht.
- Riesgos o decisiones que necesitan a Gari: Richtdauern (Umfang S bis XL, Angebotsfrist 10 bis 20 AT, Puffer 5 oder 10 AT) und die Einteilung in 24 Vergabeeinheiten sind Annahmen; am Pilot kalibrieren.
- PR: #349

### 2026-12-18 · Pages: «Weitere Projekte» nur für Zugänge von Pages · Claude
- Qué cambió y por qué: Gari (18.12.2026, 18:17, iPhone, Reiter Pages im Office, Ansicht Bauherrschaft): «si le doy scroll hasta abajo me aparece también la posibilidad de ver el proyecto de Bernried, ¿por qué?». Die Liste «Weitere Projekte» unter dem Menü (seit #347) nahm die Projekte des angemeldeten Kontos; das Büro sieht alle Seiten, also auch Bernried, auch in der Ansicht als Bauherrschaft und im Reiter des Office. Jetzt nur für Zugänge von Pages; eine Bauherrschaft sah nie fremde Projekte (die Tür liefert ihr nur ihre eigenen).
- Archivos: `pages/pages.js` (`?v=11`), `pages/index.html`, `tests/office-pages.test.mjs`, `tests/browser/office-pages.chromium.mjs` (neuer Test, mit dem alten Code rot), `docs/PAGES.md`.
- Base de datos: keine. Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs`; `tests/browser/office-pages.chromium.mjs` (7): Bauherrschaft mit zwei Projekten sieht das andere; das Büro am Telefon, als Bauherrschaft angesehen, allein und im Reiter des Office, sieht keine Liste.
- Quedó pendiente o sin probar: nichts.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #348

### 2026-12-18 · Pages: Menü oben wie eine Website, Home-Bildschirm des iPhone · Claude
- Qué cambió y por qué: Gari (18.12.2026, 16:32): «para pages me gusta más que el menú esté arriba, como en el de Bernried, se me hace más como website cuando está arriba. y en el lado izquierdo como está en office se me hace más como ambiente de trabajo». Statt der Seitenleiste eine schmale Kopfleiste (58 px): Büro, Projekt, Bereiche mit Unterstrich, rechts Abmelden; das Büro mit Ansicht und Bearbeiten, ohne den eigenen Namen. Telefon und Reiter im Office blieben Zeilen oben (im Office blau unterstrichen wie Work). Zwei Projekte einer Bauherrschaft: im Projektmenü Ort und Phase, am Telefon die weiteren Projekte unter dem Menü; unter dem Namen zuerst der Ort. Home-Bildschirm: Manifest, Symbol und Name «TBA Pages».
- Archivos: `pages/index.html`, `pages/pages.css` (`?v=6`), `pages/pages.js` (`?v=10`), neu `pages/manifest.webmanifest`, `pages/apple-touch-icon.png`, `pages/icon-192.png`, `pages/icon-512.png`; Tests; `docs/PAGES.md`, `docs/ESTADO.md`.
- Base de datos: keine Migration. Daten (über `pages-import`, Schlüssel danach geschlossen): die Machbarkeitsstudie eines Projekts vom 18.12.2026 als Planstand nur für die Bauherrschaft (18 Pläne, 14 Bilder, die Studie unter Dokumente, Verlauf, Startbilder); dazu im Desktop des Projekts der Ordner «Pages» mit Pläne, Bilder, Dokumente.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (866); `tests/browser/office-pages.chromium.mjs` (6: Kopfleiste oben über die ganze Breite und in einer Zeile, keine Seitenleiste, Büro ohne Überlappung bei 1280 px, der Name des Büros führt zum Start); `tests/browser/office-projekt-hub.chromium.mjs` (4); Bildschirmfotos mit den echten Daten beider Seiten in der Sicht der Bauherrschaft (1440 und 390 px).
- Quedó pendiente o sin probar: der Home-Bildschirm auf einem echten iPhone.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #347

### 2026-12-17 · Pages in der iPhone-App ohne zweite Anmeldung · Claude
- Qué cambió y por qué: Gari (17.12.2026, 21:44, iPhone-App, Work → Pages): «me pide que haga Login de nuevo en Pages, es eso necesario? Digo ya estoy dentro de Office». In der App gehört die Sitzung des Office der App (Schlüsselbund); die Seiten in Work leihen sie über die Brücke (`shared/supabase-client.js`), Pages hatte aber einen eigenen Client mit dem Speicher des Browsers und fand dort keine Sitzung. Jetzt nimmt Pages den Client des Office (`window.MINDS_SUPABASE`): im Browser dieselbe Sitzung wie bisher, in der App die der App. In der App meldet Pages nie ab (bei 401 holt es die Sitzung einmal neu von der App) und zeigt weder «Abmelden» noch «Eigenes Fenster» (führte nur aus der App hinaus).
- Archivos: `pages/index.html` (lädt `../shared/supabase-client.js?v=office4`, `pages.js?v=9`), `pages/pages.js`, `tests/office-pages.test.mjs`, `tests/browser/office-pages.chromium.mjs`, `tests/browser/fixtures/fake-supabase-pages.js` (jeder `createClient` ein eigener Client, wie supabase-js), `docs/PAGES.md`, `docs/ESTADO.md` (dazu: «Werkzeug Work → Pages umstellen» aus «Offen» gestrichen, erledigt mit #344).
- Base de datos: keine.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (866); `tests/browser/office-pages.chromium.mjs` (6) mit neuem Test: Rahmen in einer Seite mit `WINDOW_NATIVE` wie die App, erste Antwort der Tür 401: keine Anmeldung, die Tür bekommt den Token der App, kein Eintrag im Speicher, kein `session.signOut`. Mit dem alten Code schlägt dieser Test fehl (geprüft). `tests/browser/office-projekt-hub.chromium.mjs` (4).
- Quedó pendiente o sin probar: in der echten iPhone-App prüft es Gari.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #346

### 2026-12-17 · Pages: Karte der Geschäftsführung im Kontakt jeder Seite · Claude
- Qué cambió y por qué: Gari (17.12.2026, 19:25): «en Kontakt de todos los Pages encuentro adecuado también el correo de Titus con su tarjeta de jefe». Der Kontakt zeigt jetzt nach der Karte des Büros eine Karte der Geschäftsführung (Name, Adresse; Rolle wie im Office «Geschäftsführung»), danach die Personen des Projekts. Sie gehört zum Büro (`kontakt.buero.leitung`) und kommt deshalb mit «Seite anlegen» auf jede neue Seite.
- Archivos: `pages/pages.js`, `pages/index.html` (`pages.js?v=8`), `tests/office-pages.test.mjs`, `tests/browser/office-pages.chromium.mjs`, `docs/PAGES.md`, `docs/ESTADO.md`.
- Base de datos: keine Migration. Daten: `kontakt.buero.leitung` in den drei Seiten ergänzt. Außerdem eingespielt (nur Daten, über `pages-import`, Schlüssel danach geschlossen): eine Zwischenpräsentation vom 22.09.2026 als früherer Planstand eines Projekts, nur für die Bauherrschaft (sieben Pläne als frühere Fassungen, die Präsentation unter Dokumente, ein Eintrag im Verlauf).
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (866); `tests/browser/office-pages.chromium.mjs` (Reihenfolge Büro, Geschäftsführung, Projektleitung und der Mail-Link); der eingespielte Planstand mit den echten Daten durch die Regeln der Tür (`logik.mjs`) und als Bildschirmfoto in der Sicht der Bauherrschaft (Fassungen, Vergleich, Verlauf, Dokumente); die Fachplanung sieht ihn nicht.
- Quedó pendiente o sin probar: der Kontakt hat noch keine Bearbeitung auf der Seite (Änderungen über Claude).
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #345

### 2026-12-17 · Pages im Reiter des Office, Zugänge auf der Seite, Start am Telefon · Claude
- Qué cambió y por qué: Gari (17.12.2026, 18:47) öffnete Pages am Telefon aus dem Office und sah im Reiter Work → Pages noch das bisherige Werkzeug; «Pensé que podía entrar directo desde office … sin salir de office». Und: «el Landing no se ve bien para el cel». Dafür:
  - der Reiter Work → Pages zeigt jetzt die Seite selbst (`pages/?projekt=…&im=office`), mit der Anmeldung des Office: die Bereiche als Reiterzeile oben wie in Work (keine zweite Seitenleiste), Ansicht, Bearbeiten und «Eigenes Fenster»; kein Abmelden (das macht das Office);
  - «Zugänge» als Bereich der Seite fürs Büro: anlegen, neues Startpasswort, entfernen, Text zum Weitergeben, über die Funktion `hub-office` wie im bisherigen Werkzeug (`projekt-hub-kern.js`);
  - ein Projekt im Office ohne Seite: «Seite anlegen» (Projektleitung; die Datenbank prüft es);
  - Start am Telefon: unter dem ganzen Bild der Name des Projekts und das Menü als Liste; oben nur Kürzel und «⋯». Am großen Bildschirm bleibt es beim Bild allein;
  - in der iPhone-App des Office rückt die Leiste unter die Statusleiste (`viewport-fit=cover`, `env(safe-area-inset-top)`).
- Archivos: `pages/index.html`, `pages/pages.js`, `pages/pages.css`, `app/work.js`, `app/index.html` (`work.js?v=office89`), `tests/office-pages.test.mjs`, `tests/browser/office-pages.chromium.mjs`, `tests/browser/fixtures/fake-supabase-pages.js`, `tests/office-projekt-hub.test.mjs` und die Tests mit der Fassung von `work.js`, `docs/PAGES.md`, `docs/ESTADO.md`.
- Base de datos: sin cambios.
- Deploy de funciones: ninguno.
- Cómo se probó:
  - `node --test tests/*.test.cjs tests/*.test.mjs` (866);
  - `tests/browser/office-pages.chromium.mjs`: im Office Reiterzeile ohne zweite Leiste und ohne Abmelden, Zugänge laden und anlegen (mit nachgebauter `hub-office`), «Seite anlegen»; Start am Telefon mit Name und Menüliste;
  - die App des Office lädt im Reiter `../pages/?projekt=…&im=office`; Bildschirmfotos am Telefon und im Reiter.
- Quedó pendiente o sin probar: der Reiter in der iPhone-App des Office (prüft Gari); das bisherige Werkzeug `projekt-hub.html` bleibt erreichbar, wird aber nicht mehr verlinkt.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #344

### 2026-12-17 · Pages: Menü wie im Office, Start nur mit Bildern, Pläne wie die Mustermappe · Claude
- Qué cambió y por qué: Gari (17.12.2026, 14:59) zur neuen Seite: die Kopfzeile ist verlorener Platz; das Startbild soll man wählen können, ganz und in seiner Proportion; der Start nur mit dem Bild (oder mehreren im Wechsel) und dem Menü; zu viel Platz an den Seiten, die Planliste zu groß, der Plan soll so groß zu sehen sein wie in der Mustermappe; «El Menú de Office es mucho mejor … se supone que es un mismo sistema». Dafür:
  - Seitenleiste wie im Office (auf Symbole reduzierbar, wird gemerkt), keine Kopfzeile; am Telefon eine Zeile oben, Ansicht, Bearbeiten und Abmelden unter «⋯»;
  - die Inhalte über die ganze Breite (Tabellen und Texte bleiben lesbar begrenzt);
  - Start nur mit den Startbildern: ganz und in ihrer Proportion, mehrere wechseln sich ab (Punkte zum Wählen, ohne Bewegung, wenn das System weniger Bewegung wünscht). Das Büro wählt sie in «Startbilder wählen» oder unter «Bilder» mit «Als Startbild»;
  - Pläne wie die Mustermappe: schmale Liste links, der Plan groß, ‹ › und Pfeiltasten, Fassungen als Knöpfe, Vollbild mit Zoom (Rad, zwei Finger, Doppelklick) und Verschieben; Bilder im selben Vollbild.
- Archivos: `pages/index.html`, `pages/pages.js`, `pages/pages.css`, `supabase/migrations/20261217150000_office_pages_startbilder.sql`, `supabase/functions/pages-tuer/` (`index.ts`, `logik.mjs`), `tests/office-pages.test.mjs`, `tests/browser/office-pages.chromium.mjs`, `docs/PAGES.md`, `docs/ESTADO.md`.
- Base de datos: Migration `office_pages_startbilder` (nur die Spalte `startbilder uuid[]` ergänzt, höchstens zwölf) — aplicada en Supabase (Office): sí (Connector). Vorbelegt: 2608 mit den vier Außenperspektiven im Wechsel; 2401 mit dem bisherigen Titelbild, das dafür als «Außenansicht» unter Bilder steht.
- Deploy de funciones: `pages-tuer` nach dem Merge über den Workflow (gibt die Startbilder aus; Bauherrschaft und Fachplanung nur, was für sie veröffentlicht ist).
- Cómo se probó:
  - `node --test tests/*.test.cjs tests/*.test.mjs` (866), neu: Regeln der Startbilder, Migration;
  - `tests/browser/office-pages.chromium.mjs`: keine Kopfzeile, ein Projekt ohne Wahl, Start nur mit dem veröffentlichten Bild in seiner Proportion, Pläne mit ‹ ›, Pfeiltasten und Vollbild, Startbilder wählen, Leiste reduziert und gemerkt, Telefon mit einer Zeile und «⋯»;
  - Bildschirmfotos mit den echten Bildern und Plänen des ersten Projekts (Bauherrschaft, Büro, reduziert, Telefon).
- Quedó pendiente o sin probar: Prüfung in Produktion mit Gari; die Zwischenpräsentation von 2608 als früherer Planstand (Gari schickt sie).
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #343

### 2026-12-17 · Pages im Office: eine Tür, Planstände mit Fassungen, freigegebene Kosten · Claude
- Qué cambió y por qué: Gari entschied am 17.12.2026 das Konzept «eine Tür» («hazlo como tú propones»): Umfang LPH 2 bis 5; VA für Vorabzüge, Buchstaben nach der Freigabe; Vorabzüge für die Bauherrschaft nur, wenn das Büro sie auswählt; Fachplanung ab LPH 3; Bilder aus D5 unter Bilder, ein IFC-Modell für das Modell. Um 13:17 auch die Kosten, in Pages aber nur, was freigegeben ist. Dafür:
  - neue Tabellen im Office für Seite, Planstände, Pläne mit Fassungen, Medien, Verlauf, Kostenstände und Zugangsnachweis (`office_pages_*`);
  - die neue Seite `/pages/`: das Büro bearbeitet mit dem Konto des Office, Bauherrschaft und Fachplanung lesen über die Funktion `pages-tuer`;
  - die Funktion `pages-import`, mit der Claude Unterlagen mit einem einmaligen Schlüssel in den Desktop einspielt;
  - die bisherige Seite bleibt als `pages/alt.html` für Bernried; wer nur Projekte dort hat, kommt nach der Anmeldung gleich dorthin (gleiche Anmeldung);
  - «Seite bearbeiten» verbindet einen Terminplan des Office; Bauherrschaft und Fachplanung sehen daraus nur ihre Vorgänge und die Meilensteine (auch in der «Ansicht» des Büros).
- Archivos: `supabase/migrations/20261217131500_office_pages_im_office.sql`, `supabase/migrations/20261217141500_office_pages_kosten.sql`, `supabase/functions/pages-tuer/` (`index.ts`, `logik.mjs`), `supabase/functions/pages-import/` (`index.ts`, `core.mjs`), `supabase/config.toml`, `pages/index.html`, `pages/pages.js`, `pages/pages.css`, `pages/alt.html`, `tests/office-pages.test.mjs`, `tests/browser/office-pages.chromium.mjs`, `tests/browser/fixtures/fake-supabase-pages.js`, `tests/office-projekt-hub.test.mjs`, `tests/browser/office-projekt-hub.chromium.mjs`, `.github/workflows/verify-romy-browser.yml`, `docs/PAGES.md`, `docs/ESTADO.md`.
- Base de datos: Migrationen `office_pages_im_office` und `office_pages_kosten` — aplicadas en Supabase (Office): sí (Connector).
  - RLS in einer zurückgerollten Transaktion geprüft: Fremde lesen nicht, das Team liest und ändert nicht, die Projektleitung legt an, der Trigger prüft das Projekt.
  - Inhalte des ersten Projekts (LPH 2) im Office: 15 Pläne, 30 Medien, ein Kostenstand, ein Eintrag im Verlauf, 47 Dateien im Desktop (Ordner «Pages»).
  - Bernried aus der bisherigen Seite übernommen: Vorabzug 01 (13.08.2026) mit 9 Plänen, 3 Dokumente, 3 Visualisierungen, Titelbild, Eintrag im Verlauf, Rundgang aus D5 als Link; 16 Dateien im Desktop (Ordner «Pages»). Der Terminplan LPH 3 des Office ist mit der Seite verbunden; der Bereich «Termine» bleibt für Bauherrschaft und Fachplanung aus, bis Gari ihn einschaltet.
  - Seite der Machbarkeitsstudie 2612 angelegt, noch ohne Inhalt.
- Deploy de funciones: `pages-import` und `pages-tuer` Version 1 über den Connector. `pages-tuer` nach dem Merge erneut über den Workflow, weil die Version 1 Kosten, kleine Vorschauen, Links und den Hinweis auf die bisherige Seite noch nicht kennt.
  - Im Projekt von Pages vorübergehend `pages-export` (Connector): nur signierte Links zum Lesen, nur Pfade von Bernried, einmaliger Schlüssel, Ablauf am selben Tag. Nach dem Herunterladen durch eine geschlossene Fassung ersetzt (antwortet immer 410); entfernen kann man sie im Dashboard. Nicht im Repo, weil sie nur einmal gebraucht wurde.
- Cómo se probó:
  - `node --test tests/*.test.cjs tests/*.test.mjs`; neu `tests/office-pages.test.mjs` (Regeln der Tür, Pfade des Imports, RLS in den Migrationen, Seite);
  - `tests/browser/office-pages.chromium.mjs`: die Bauherrschaft sieht nur Veröffentlichtes, das Büro arbeitet mit Schaltern und der Ansicht als Bauherrschaft, die Anmeldung richtet sich nach der Adresse, das Telefon rollt nicht quer;
  - die Tests der bisherigen Seite zeigen auf `pages/alt.html`;
  - Funktionen in Produktion: ohne Anmeldung 401, OPTIONS 204.
- Quedó pendiente o sin probar:
  - Anmeldung und Bearbeiten in Produktion (mit Gari);
  - mit dem Merge sehen die Zugänge von Bernried die neue Seite mit dem Inhalt aus dem Office; die bisherige Seite bleibt unter `pages/alt.html`;
  - Zugänge der Bauherrschaft für die neuen Projekte, also die Zuordnung `projects.office_project_id` im Projekt von Pages;
  - IFC-Betrachter;
  - «Für Pages freigeben» in der Kostenberechnung;
  - das Werkzeug Work → Pages auf die neuen Tabellen umstellen;
  - ein Speicherobjekt aus dem ersten Einspielen ohne Eintrag (ältere Fassung einer Präsentation) — löschen nur mit Garis OK.
- Riesgos o decisiones que necesitan a Gari: keine neuen; Zugänge legt er an.
- PR: #342

### 2026-12-16 · Terminplan-Assistent: vorgezogene Vorgänge ziehen den Projektbeginn mit · Claude
- Qué cambió y por qué: Edgar Martínez bat den Assistenten im Terminplan, die LPH 5 im September beginnen zu lassen. Die Vorgänge wurden richtig vorgezogen, der Projektbeginn blieb aber am alten Datum; Ansicht und Druck zeigen den Plan erst ab dem Projektbeginn, die vorgezogenen Vorgänge fielen deshalb aus dem Bild. Jetzt zieht der Projektbeginn mit, wenn ein Vorgang davor zu liegen kommt (wie das Projektende schon bisher nach hinten mitging); später beginnen verschiebt ihn nicht. Vorschau und Bestätigung nennen die Änderung («Projektbeginn 02.11.2026 → 01.09.2026»). Gari: «te doy el ok».
- Archivos: `terminplan-schritte.js` und die gleiche Kopie `supabase/functions/_shared/terminplan-schritte.js`, `terminplan.html` (Skript-Version), `tests/terminplan-schritte.test.mjs`, `docs/ESTADO.md`.
- Base de datos: ninguna.
- Deploy de funciones: `office-terminplan-ai` (enthält die Kopie für die Rechnung der KI) über den Workflow «Deploy Supabase Edge Functions»; gespeichert wird ohnehin, was der Editor im Browser rechnet.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (857), neu: Vorgänge vor den Projektbeginn ziehen ihn mit, Bericht und Kurzfassung nennen es, später beginnen ändert ihn nicht.
- Quedó pendiente o sin probar: —
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #341

### 2026-12-16 · Pages: mehrere Zugänge je Gruppe, Rolle «Büro» aktiv, Zugang für Edgar Martínez · Claude
- Qué cambió y por qué: Gari (11:56) konnte sich in Pages nicht anmelden: mit dem Büro-Zugang von Bernried stimmte das Passwort nicht (Anmeldeprotokoll: `invalid_credentials`), mit seinem eigenen Konto ging die Anmeldung, aber kein Projekt war freigegeben. Die Datenbank von Pages hatte noch die Regel der ersten Seite von Bernried «ein Konto je Gruppe und Projekt» (`UNIQUE (project_id, audience)`), darum ging kein zweiter Büro-Zugang. Mit Garis OK («Sí, hazlo ahora») ist die Regel weg; der Primärschlüssel (project_id, user_id) bleibt. Danach hat sein Konto bei Bernried die Rolle Büro (`editor`). Die Funktion `hub-office` ist jetzt mit der Rolle «Büro» bereitgestellt (Stand aus PR #339): ein Zugang «Büro (bearbeitet die Seite)» aus dem Office bearbeitet direkt auf der Seite.
- Archivos: `hub/supabase/migrations/20261216105736_hub_zugaenge_je_person.sql`, `docs/PAGES.md`, `docs/ESTADO.md`.
- Base de datos: Migration `hub_zugaenge_je_person` — aplicada en Supabase (Projekt von Pages): sí (Connector). Dazu eine Zeile in `project_members` (Bernried, Konto von Edgar Martínez, `editor`/`tba`), geprüft in einer zurückgerollten Transaktion mit seiner Rolle: sieht Bernried (13 Dokumente, Planstand, Verlauf), darf bearbeiten und hochladen.
- Deploy de funciones: `hub-office` Version 4 (Connector, `verify_jwt` aus wie bisher); OPTIONS 204, ohne Anmeldung 401 wie vorgesehen.
- Cómo se probó: siehe oben; die Seite selbst wie in PR #339.
- Quedó pendiente o sin probar: Hochladen durch Gari in Produktion; persönliche Zugänge für die Bauherrschaft von Bernried (jetzt möglich, aus dem Office); danach die Gruppenzugänge und die alte Seite `/Bernried/` ablösen.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #340

### 2026-12-16 · Pages wie die erste Seite von Bernried: direkt auf der Seite hochladen · Claude
- Qué cambió y por qué: Gari (16.12., 10:33): Pages soll so funktionieren wie die Seite, die es für Bernried gab: deren Aufbau ist ihm am praktischsten, und dort lud er die Dokumente direkt auf der Seite hoch, ohne sie vorher in den Desktop des Office zu legen. Der Code der alten Seite (Repository `TBArchitekten/bernried`, öffentlich, nur gelesen) ist jetzt die Seite `/pages/`, für alle Projekte:
  - **Aufbau wie Bernried:** Titelbild, Pläne (Planstand wählbar, Vorschaubilder), 3D Modell, Terminplan, Timeline, Dokumente, Images, Kontakt.
  - **Büro bearbeitet direkt auf der Seite** (Zugang mit Rolle `editor`): Stand anlegen, Pläne hochladen (PDF, Vorschaubild wird erzeugt), Dokumente, Images, Timeline-Ereignisse mit Dateien, Terminplan, Titelbild, Projektname, 3D-Link, Kontakt. Die Regeln dafür standen schon in der Datenbank von Pages (`private.is_project_editor`, Speicher je Kurzname des Projekts).
  - **Anmeldung je Person** (E-Mail und Passwort, beim ersten Mal eigenes Passwort) statt der drei Gruppenknöpfe; mehrere Projekte: Wahl unten rechts, `?projekt=<Kurzname>` öffnet eines direkt. Bauherrschaft und Fachplanung sehen nur eingeschaltete Bereiche (die Datenbank liefert ohnehin nur Veröffentlichtes); Termine aus dem Terminplan des Office stehen über dem Terminplan.
  - **Vorschau** des Office bleibt: `/pages/?vorschau=…` führt auf `pages/vorschau.html` (die bisherige Seite).
  - **Office, Work → Pages:** neue Rolle «Büro (bearbeitet die Seite)» beim Anlegen eines Zugangs; Hinweis, dass Pläne und Dokumente direkt auf der Seite hochgeladen werden.
- Archivos: `pages/index.html`, `pages/portal.js`, `pages/portal.css` (neu, aus der Seite von Bernried), `pages/vorschau.html` (bisherige `pages/index.html`), `projekt-hub.js`, `hub/supabase/functions/hub-office/index.ts` und `logik.mjs` (Rolle `buero` → `editor`/`tba`), `tests/office-projekt-hub.test.mjs`, `tests/browser/office-projekt-hub.chromium.mjs` (Seite neu, Büro bearbeitet, zwei Projekte), `docs/PAGES.md`, `docs/ESTADO.md`.
- Base de datos: ninguna Migration. Gefunden: `project_members` hat noch `UNIQUE (project_id, audience)` aus der ersten Seite (ein Konto je Gruppe); damit geht je Projekt nur **ein** Zugang je Rolle, auch über das Office. Entfernen braucht Garis OK (DROP).
- Deploy de funciones: `hub-office` mit der Rolle «Büro»: bereitgestellt am selben Tag mit dem Eintrag darüber.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs`; Chromium `tests/browser/office-projekt-hub.chromium.mjs` (Anmeldung, eigenes Passwort, Ansichten, nur Veröffentlichtes, Text statt HTML, kein unsicherer Link, Büro mit Bearbeiten, Wechsel zwischen zwei Projekten, Vorschau).
- Quedó pendiente o sin probar: echtes Hochladen in Produktion (mit Garis Anmeldung); persönlicher Büro-Zugang für Gari bei Bernried (geht erst ohne die Regel «ein Zugang je Gruppe»; bis dahin der Büro-Zugang von Bernried); die alte Seite `/Bernried/` bleibt, wie sie ist.
- Riesgos o decisiones que necesitan a Gari: OK für `alter table project_members drop constraint project_members_project_id_audience_key` im Projekt von Pages (erteilt, siehe Eintrag darüber).
- PR: #339

### 2026-12-15 · Kostenassistent: ein Preis behält beim Übernehmen seinen Wert · Claude (Codeprüfung)
- Qué cambió y por qué: Codeprüfung des Bereichs «Edge Functions mit KI». Vier Fälle, in denen ein Vorschlag des Kostenassistenten ohne Hinweis einen falschen Betrag oder Beleg ergab:
  - Menge × EP an einer Kostengruppe mit Unterkostengruppen (etwa KG 330): aus 380 m² × 638,94 € wurde eine Pauschale von 638,94 €; jetzt 242.797,20 €, mit Hinweis.
  - Eine Pauschale mit `brutto=true` kam mit dem Bruttobetrag in das Feld «Betrag netto»; jetzt wird die Umsatzsteuer herausgerechnet, mit Hinweis.
  - Neuer Einheitspreis aus einer anderen Quelle: Kostenstand, Umsatzsteuer und Zuschläge des alten Preises galten weiter (der neue Preis wurde etwa noch einmal indexiert); jetzt nicht mehr. Bei derselben Quelle bleiben sie.
  - Neue Quelle ohne neue Fundstelle: die alte Fundstelle belegte den neuen Preis; jetzt «Annahme KI», bei «Annahme» ohne Fundstelle.
- Archivos: `supabase/functions/office-kosten-ai/core.mjs`, `kosten-assistent.js` (`office7`), `kostenberechnung.html`, `tests/office-kosten-assistent.test.mjs` (drei neue Tests; der Fall «Kostenbeitrag» ohne Menge, wie er gemeint war), Versionen in `tests/office-kostenberechnung.test.mjs` und `tests/office-warten-sichtbar.test.mjs`, `docs/ESTADO.md`.
- Base de datos: ninguna.
- Deploy de funciones: `office-kosten-ai` nach dem Merge am 23.12.2026; steht in einem Eintrag dieses Tages.
- Cómo se probó: die neuen Tests schlagen ohne die Korrektur fehl und sind mit ihr grün; node grün.
- Quedó pendiente o sin probar: ein Gespräch mit dem echten Modell.
- Riesgos o decisiones que necesitan a Gari: ninguno. Edgar Martínez, 23.12.2026, 07:19: durchsehen, auf den Stand von heute bringen, übernehmen. Dabei noch einmal geprüft; alle Tests auf dem Stand vom 23.12. grün.
- PR: #338

### 2026-12-09 · Drucken / PDF: Format nach dem Umfang des Plans, Spalten nach den Texten · Claude
- Qué cambió y por qué: Gari (09.12., 10:09): der Bauzeitenplan als PDF kam in A2 auf 48 % verkleinert und war kaum lesbar; die Spalten sollen sich den Texten anpassen, und wenn nötig A1. Der Druck (`buildPrintSheet`, `buildPrintHeader`, neu `printLayout` in `terminplan.html`) rechnet jetzt in Millimetern und verkleinert nichts mehr:
  - **Format** nach der Zahl der Zeilen: das kleinste Papier, auf dem jede Zeile mindestens 4 mm hoch ist (Schrift 7 bis 8,5 pt) und ein Arbeitstag mindestens 0,5 mm breit: A2 quer (LPH-5-Muster, 53 Zeilen, 8,5 pt), A1 quer (vollständiger Bauzeitenplan, 126 Zeilen, 7,3 pt), A0 quer nur darüber. `@page` setzt das Blatt je Plan (`#printPageStyle`, Maße in mm); die feste Angabe A2 gilt nur bis zum ersten Aufbau.
  - **Spalten** so breit wie ihr längster Text (gemessen mit der Schrift des Drucks); erst ein Name über 30 % der Breite würde gekürzt. Der Gantt bekommt den Rest (beim vollständigen Bauzeitenplan rund 590 mm statt rund 180 mm wirksam).
  - **Zeitachse**: Monate (lang oder kurz, je nach Platz), Kalenderwochen, Tage nur ab 3,5 mm je Tag; Raster mit Tageslinien oder, bei schmalen Tagen, Wochen und kräftiger die Monate. Zebrastreifen.
  - **Namen neben den Balken** (rechts, am Ende der Zeitachse links), mit weißem Rand über Raster und Pfeilen; Meilensteine fett.
  - **Verbindungen** in einer schmalen Gasse hinter dem Ende des Vorgängers und in der Zeile des Nachfolgers; bei knappen Folgen endet der Pfeil von oben auf dem Balken, Anfang–Anfang fällt aus dem Balken des Vorgängers. Auswahl wie bisher (`visibleConnections`, Übersicht, Alle, Ohne).
  - **Legende** im Fuß aus den Kategorien des Plans; am Knopf ein Hinweis zum Druckdialog («Als PDF speichern», Skalierung «Standard»).
  - **Anleitung**: Abschnitt 4 und 10, Schnellstart Schritt 10, Frage «Wie bekommt der Bauherr den Plan?» und Teil V (Bauherren-Ansicht) nennen das Format nach dem Umfang und den Druckdialog.
- Archivos: `terminplan.html`, `terminplan-hilfe.html`, `tests/browser/office-bauzeitenplan.chromium.mjs` (voller Plan aus dem Muster, Test «PDF: Bauzeitenplan in A1 quer»), `docs/ESTADO.md`.
- Base de datos: ninguna.
- Deploy de funciones: ninguno.
- Cómo se probó: node grün (856); Browser: neuer Test (A1 quer 2384 × 1684 pt, eine Seite, alle 126 Zeilen, Schrift ≥ 7 pt, kein Name abgeschnitten, Kalenderwochen ohne Tageszeile, jeder Vorgang mit Namen am Balken, Legende) und die Terminplan-Tests mit dem A2-Test für kleine Pläne grün. PDF des vollständigen Musters (A1), des Plans mit 76 Zeilen (A2) und des LPH-5-Musters (A2) gerendert und angesehen.
- Quedó pendiente o sin probar: Druck auf einen echten Plotter. Mit einem Drucker als Ziel (statt «Als PDF speichern») passt Chrome das Blatt an dessen Papier an; das steht in der Anleitung.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #337

### 2026-12-09 · Anleitung als Büroanleitung; Terminentwicklung (MTA) und Abgleich mit der Kostenberechnung · Claude
- Qué cambió y por qué: Gari (09.12., 07:52): die Anleitungen «con lupa» lesen und so schreiben, wie eine Anleitung des Büros, ohne Bemerkungen an ihn und ohne Hinweise auf Änderungen; dazu die Anleitung zur Bedienung; sie werden gedruckt und sind die Anleitung für alle im Büro. Gari (07:57) zu den Vorschlägen: «Hazlo como tú has propuesto».
  - **Anleitung** (`terminplan-hilfe.html`, Stand 09.12.2026): Du-Form im Abschnitt zum Assistenten durch die Form der Anleitung ersetzt; Entwicklerbemerkungen gestrichen (Netzgerüst und Vorgangskennung bei «Übersicht», Serverstand, Microsoft-Project-Vergleich, «mit Herkunft beschrieben», «ohne Kundendaten»); «PSP 00» statt «Abschnitt 00» (Abschnitt 0 bis 10 sind die Abschnitte der Bedienung); Kategorie «Ausführung» (braun) in der Legende; Teil V: Faktor der Größe, Außenanlagen im Winter und Baubeginn unter 34 AT klarer; vier Fragen und sechs Begriffe zum Bauzeitenplan; neuer Abschnitt «Die Terminentwicklung lesen» mit Abbildung 12.
  - **Terminentwicklung** in der Bauherren-Ansicht (`bauablauf.js` `mta`, `svgMta`; `bauablauf.html`): Meilenstein-Trendanalyse für Baubeginn, Richtfest, Gebäude dicht und Übergabe über die gesicherten Basispläne bis heute, mit Legende, Namen an den Linien und Tabelle (Verschiebung in Kalendertagen); erreichte Meilensteine enden auf der Diagonale; ohne Basisplan nur ein Hinweis am Bildschirm. Palette mit dem Validator der Diagrammregeln geprüft.
  - **Abgleich mit der Kostenberechnung** (`bauzeit.js` `kbAbgleich`, `terminplan-bauzeit.js`): Die Leiste lädt die Kostenberechnung, aus der der Plan entstand, und meldet neue oder entfallene Gewerke und eine andere BGF unter den Hinweisen; «Aus der Kostenberechnung vom …» trägt dann «seitdem geändert, siehe Hinweise». Der Plan ändert sich nicht von selbst. `terminplan.html` lädt dafür `kosten-rechnen.js`.
- Archivos: `terminplan-hilfe.html`, `scripts/bauzeitenplan/anleitung.mjs`, `bauablauf.js` (v=3), `bauablauf.html`, `bauzeit.js` (v=3), `terminplan-bauzeit.js` (v=2), `terminplan.html`, `app/office-projects.js` (Skript-Liste, `office72`), `app/index.html`, Tests (`terminplan-anleitung`, `terminplan-uebersicht`, `office-bauzeitenplan` mit Browser, Versionen in `office-werkzeug`, `office-work-reiter`, `office-produktbibliothek`, `office-kostenberechnung`), `docs/BAUZEITENPLAN-MUSTER-HINWEISE.md`, `docs/ESTADO.md`.
- Base de datos: ninguna.
- Deploy de funciones: ninguno.
- Cómo se probó: node grün (856; neu: Abgleich, Terminentwicklung, 34 AT, Wortlaut); Browser Bauzeitenplan (Abgleich in der Leiste, Terminentwicklung mit zwei Basisplänen, iPhone ohne Querscrollen) und Terminplan grün; Abbildung 12 und Bauherren-Ansicht angesehen.
- Quedó pendiente o sin probar: Tippfehler im Namen von M08 der Vorlage LPH 5 v0.3 wird mit der nächsten Änderung der Vorlage korrigiert (so entschieden). Die PDF der Anleitung entstehen außerhalb des Repositorys aus dieser Seite.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #336

### 2026-12-08 · Anleitung zum Terminplan: Teil V «Bauzeitenplan», LPH 5 nachgeschärft · Claude
- Qué cambió y por qué: Gari (08.12., 22:47): «Puedes agregar también un Anleitung como el de Terminplan LPH5. Revisa muy bien también el del LPH5 seguro encuentras algo.»
  - **Teil V · Bauzeitenplan (LPH 8)** in `terminplan-hilfe.html`, in der Tiefe von LPH 5: das Muster in Zahlen (7 Abschnitte, 121 Vorgänge, 248 AT bis zur Fertigstellung), Meilensteine mit PSP und Woche ab Baubeginn, Vorläufe «so spät wie möglich» mit Tabelle je Gewerk (Entscheidung, Vergabe, Lieferzeit, Aufmaß), Varianten aus der Kostenberechnung, Anlegen in sechs Schritten, Entwurf und Hinweise, Bauherren-Ansicht mit Mittelabfluss, Kostenberechnung und Bauzeitenplan (was beim Anlegen übernommen wird und was danach nicht mehr von selbst), Anpassen, Fortschreiben, typische Fehler, Verbindlichkeit. Drei neue Abbildungen (9 Zeitraster, 10 Kette der Fenster, 11 Bauherren-Ansicht mit erfundener Kostenberechnung), gerechnet von `scripts/bauzeitenplan/anleitung.mjs` aus dem Muster, ohne Kundendaten. Kopf mit acht Karten (Teil V, Nachschlagen jetzt Teil VI, Grundlagen), Quellen um LPH 8 ergänzt.
  - **LPH 5 geprüft:** Ist-Anfang beim Fortschreiben war falsch beschrieben (jetzt: sobald die Arbeit begonnen hat; Ist-Ende, wenn das Ergebnis vorliegt); «Anlegen» nennt das Muster Bauzeitenplan; «LPH 5 ist nicht LPH 6» verweist auf den Bauzeitenplan (Baubeginn nach M07, Abschnitt 00 als Vergabeterminplan). Der Rest stimmt mit der Vorlage v0.3 überein (Zahlen, PSP, Wochen, Abhängigkeiten, Beschriftungen).
  - `docs/BAUZEITENPLAN-MUSTER-HINWEISE.md`: Holzdach auch KG 365, Steil- und Flachdach, Keller ohne DIN-Titel, Abschnitt «Anleitung».
- Archivos: `terminplan-hilfe.html`, `scripts/bauzeitenplan/anleitung.mjs` (neu), `app/office-projects.js` (Verweis «Anleitung zum Terminplan · Werkzeug, Assistent, LPH 3, LPH 5 und Bauzeitenplan», `office71`), `tests/terminplan-anleitung.test.mjs`, `tests/office-kostenberechnung.test.mjs` (Anleitungsstand, Verweis) und die Tests mit der Version von `office-projects.js`, `docs/BAUZEITENPLAN-MUSTER-HINWEISE.md`, `docs/ESTADO.md`.
- Base de datos: ninguna.
- Deploy de funciones: ninguno.
- Cómo se probó: node grün (854; neu: Zahlen, Meilensteintabelle und Vorlauftabelle gegen das Muster, Beschriftungen gegen den Code, Abbildungen aktuell); Seite am Desktop und bei 390 px angesehen, ohne Konsolenfehler.
- Quedó pendiente o sin probar: Tippfehler im Namen von M08 der Vorlage LPH 5 v0.3 («Fortschriebenen …»): Korrektur nur mit neuer Vorlagenversion (Migration), Gari entscheidet.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #335

### 2026-12-08 · Bauzeitenplan (LPH 8): aus der Kostenberechnung, Vorläufe so spät wie möglich, Bauherren-Ansicht · Claude
- Qué cambió y por qué: Gari (08.12., 20:43): «Integra el Bauzeitplan tal como lo propones … has una investigación exhaustiva de lo que hacen las otras herramientas … tiene que ser mejor que las otras herramientas … analiza en conjunto con office». Recherche (NOVA AVA, California, MS Project, Powerproject, Capmo, CoConstruct/Buildertrend, Lean, ALICE/nPlan; Entwurf im Projekt-Doc `tba-office-bauzeitenplan`) und Umsetzung:
  - **Muster-Bauzeitenplan LPH 8 v0.1** (`scripts/bauzeitenplan/muster.mjs` → Migration, Hinweise `docs/BAUZEITENPLAN-MUSTER-HINWEISE.md`): 121 Vorgänge in sieben Abschnitten; je Gewerk mit Vorlauf die Kette Entscheidung der Bauherrschaft → Vergabe → Werkplanung, Fertigung, Lieferung → Montage; Aufmaß auf der Baustelle, Gebäude dicht, Wärmeerzeuger vor dem Estrichheizen, Trocknung und Belegreife; Meilensteine für die Bauherrschaft.
  - **«So spät wie möglich»** in `office-core.js` (`alap`, nur wo gesetzt): das Datum einer Entscheidung ist der späteste Tag.
  - **Zuschnitt aus der Kostenberechnung** (`bauzeit.js`): Gewerke und Varianten (Keller, Holzbau, Steildach, Innenputz, Fußbodenheizung, Sauna, Pool …), Größe √(BGF/400), laufende Vergaben aus den Kostenvergleichen; Außenanlagen nicht im Winter (Beginn am 1. März, die Fertigstellung hängt nicht an ihnen) und Pflanzung ins Pflanzfenster; fehlt ein Gewerk, werden seine Vorgänger mit seinen Nachfolgern verbunden.
  - **Anlegen** (`app/office-projects.js`): Muster «Bauzeitenplan» fragt den Baubeginn (Datum oder Meilenstein eines anderen Plans + Arbeitstage, vorgeschlagen 40: dann beginnt der Plan mit dem Meilenstein), schlägt die Weihnachtspause vor, zeigt Fertigstellung, Übergabe und die erste Entscheidung; legt einen **Entwurf** an.
  - **Im Terminplan** (`terminplan-bauzeit.js`): Leiste mit «Freigeben», Baubeginn nach Meilenstein («Bauzeitenplan verschieben»), Hinweise zum Bauablauf (Witterung, Pflanzzeit, Trocknung, Gebäude dicht, fehlender Vorlauf, überfällige Entscheidung) mit «Zeigen», Kürzel des Gewerks je Zeile, Kategorie «Ausführung», Feld «Gewerk (GW)», Kopf und PDF «Bauzeitenplan».
  - **Bauherren-Ansicht** `bauablauf.html` (`bauablauf.js`): Gesamtablauf, Abschnitte nach Monaten in ihren Arbeitszeiträumen (eine Pause über drei Wochen trennt den Balken, etwa Stützwände im Herbst und Außenanlagen im Frühjahr), Meilensteine, «Ihre Entscheidungen», Mittelabfluss brutto je Monat und kumuliert aus der Kostenberechnung; A3 quer, am Handy ohne Querscrollen.
  - **Entwurf außen vor:** keine Fristen in Heute und Kalender, im Abgleich am Morgen, im Connector, in Pages; Meilensteine mit `frist:false` nur im Plan; in Pages heißen sie «Bauzeit · …», in Work und den Werkzeugen «Bauzeitenplan».
  - **Assistent des Terminplans:** Linse LPH 8 (Bauablauf, Trocknung, Witterung, Lieferzeiten, VOB/B), Gewerk und «so spät wie möglich» je Vorgang, Rahmen bis 48 000 Zeichen.
- Archivos: neu `bauzeit.js`, `bauablauf.js`, `bauablauf.html`, `terminplan-bauzeit.js`, `scripts/bauzeitenplan/muster.mjs`, `docs/BAUZEITENPLAN-MUSTER-HINWEISE.md`, `supabase/migrations/20261208204948_office_lph8_bauzeitenplan_v01.sql`, `tests/office-bauzeitenplan.test.mjs`, `tests/browser/office-bauzeitenplan.chromium.mjs`; geändert `office-core.js` (`office41`, `index.html` `9`), `app/office-projects.js` (`office69`), `app/office-fristen.js` (`office4`), `app/work.js` (`office88`), `app/office-werkzeug.js` (`3`), `projekt-hub-kern.js` (`office3`), `terminplan.html`, `terminplan-hilfe.html` (Teil VI), `supabase/functions/_office/fristen-wissen.mjs`, `supabase/functions/office-mcp/office-tools.mjs`, `supabase/functions/office-terminplan-ai/core.mjs` und `expertise.mjs`, `.github/workflows/verify-romy-browser.yml`, `supabase/functions/_shared/office-terminplan.mjs` und `docs/sync-window-engine-manifest.json` (Engine-Abgleich), Pins in Tests.
- Base de datos: Migration `office_lph8_bauzeitenplan_v01` (neues Muster LPH 8 v0.1, additiv, Status «Entwurf») — aplicada el 08.12. (Version `20261208204948`), vorher in einer zurückgerollten Transaktion geprüft; die Vorlage in der Datenbank ist gleich der Datei (Fingerabdruck verglichen).
- Deploy de funciones: `office-terminplan-ai`, `office-mcp`, `office-abgleich` und, wegen des Engine-Abgleichs, `isabella-chat`, `isabella-heartbeat`, `isabella-presence`, `isabella-routine-runner`, `isabella-live-session` nach dem Merge über den Workflow.
- Cómo se probó: node grün (neu 12: Muster ohne Lücke und Zyklus, Migration gleich dem Skript, Zuschnitt massiv und Holzbau, Außenanlagen nicht im Winter ohne Folgen für die Fertigstellung, «so spät wie möglich» Tag für Tag, Skalierung, laufende Vergabe, Prüfungen, Mittelabfluss ohne Rundungsverlust, Entwurf außerhalb der Fristen und Pages, Assistent); Browser neu 3 grün (Anlegen im Dialog mit Meilenstein als Anker, Zuschnitt und laufender Vergabe; Leiste, Freigeben über die Revision, Hinweise und «Zeigen», Gewerk im Dialog; Bauherren-Ansicht am Desktop und iPhone ohne Querscrollen).
  - **Motor des Assistenten** (aus Window): `_shared/office-terminplan.mjs` liefert aus einem Entwurf und für `frist:false` keine Meilensteine (Window PR gari01234/minds#382, Engine-Abgleich auf `28e17f9`: nur diese Datei und das Manifest).
- Quedó pendiente o sin probar: Bauablauf in Pages, Meilensteintrendanalyse, Entscheidungen in die Entscheidungsliste: später. Dauern und Lieferzeiten sind Annahmen (kalibrieren).
- Riesgos o decisiones que necesitan a Gari: den ersten Entwurf eines Projekts prüfen und freigeben; die Bauherren-Ansicht ansehen, bevor etwas in Pages steht.
- PR: #334

### 2026-12-08 · Gewerke des Büros: Katalog, Vorschlag aus KG und Text, Kostenberechnung · Claude
- Qué cambió y por qué: Gari (08.12., 20:43) zur Kostenberechnung: «La KB está ordenada por KG, no por Gewerk, y la columna GW … está vacía. Además una KG no siempre es un Gewerk … La agrupación la propone el asistente y tú la corriges … definida una vez, sirve para la KB, la Vergabe y el Bauzeitenplan». Erster Teil des Bauzeitenplans (Entwurf im Projekt-Doc `tba-office-bauzeitenplan`):
  - **Katalog** `office_gewerke` (34 Gewerke, Kürzel des Büros aus der Hoja «Leistungsbereiche» nach STLB-Bau und den GW der alten Kostenberechnungen: BM, ER, AB, SB, ZI, DA, DAB, SP, FE, SS, FA, PU, HA, HLS, ELT, AZ, MM, TB, ES, FL, NS, BO, MA, IT, BT, SL, GL, KA, WE, SA, RE, AU, AA, AR), mit STLB-Bau-LB, Block im Bauablauf, Vorlauf in Wochen (Werkplanung, Fertigung, Lieferung; Annahmen), Witterung und alten Kürzeln (SO → SS, HS → SP, WD → PU, RB → BM, TI → BT). Lesen alle, pflegen Projektleitung und Admin, nichts wird gelöscht.
  - **Regel** `gewerke.js` (rein, getestet): KG + Bezeichnung (+ Titel des Elements) → Gewerk, etwa 331 «Holzrahmen» → ZI, «Stahlbeton» → BM; «?», wenn nur die KG passt. Lose (BT1, BTII) heißen wie ihr Gewerk mit «Los»; «--» = ohne Gewerk; `ausTitel` für Vergabeeinheiten (Kostenvergleich «Holzbau» → ZI).
  - **Kostenberechnung**: ohne Eintrag in GW steht der Vorschlag grau in der Spalte (Grund im Hinweis, «?» in der Farbe für Aufmerksamkeit); «Gewerke» gruppiert nach dem Gewerk, das gilt, in der Reihenfolge des Bauablaufs mit Namen aus dem Katalog und der Zahl der Vorschläge; Bericht ebenso; «Quellen» → Karte «Gewerke» und Dialog «Katalog der Gewerke» (Namen, Vorlauf, aktiv; neues Kürzel). Gerechnet wird mit einer Kopie; gespeichert wird nur, was jemand in GW schreibt: keine Position und kein Betrag ändert sich.
- Archivos: `gewerke.js` (neu), `kostenberechnung.js` (`office21`), `kostenberechnung.css` (`office15`, auch in `kostenvergleich.html`), `kostenberechnung.html`, `kostenberechnung-hilfe.html`, `supabase/migrations/20261208201754_office_gewerke.sql`, `tests/office-gewerke.test.mjs` (neu), `tests/sql/office-gewerke-acceptance.sql` (neu, in `verify.yml`), `tests/browser/office-kostenberechnung.chromium.mjs`, Pins in `tests/office-kostenberechnung.test.mjs`, `tests/office-work-reiter.test.mjs`, `tests/office-kostenvergleich.test.mjs`.
- Base de datos: Migration `20261208201754_office_gewerke` (neue Tabelle mit RLS, nicht destruktiv) — aplicada über den Supabase-Connector (angekündigt); 34 Gewerke vorbelegt.
- Deploy de funciones: ninguno.
- Cómo se probó: node grün (neu 8: Regel an allgemeinen Texten, «prüfen», Katalog mit Alias und Losen, gleiche Summe mit und ohne Gewerke, Stand unverändert, Katalog in der Migration gleich `STANDARD`); Browser Kostenberechnung 15 grün (Vorschlag FE grau in KG 334 ohne Speichern, WD in der Gruppe PU, Katalog-Dialog mit 34 Gewerken); die Migration vorher in einer zurückgerollten Transaktion.
- Quedó pendiente o sin probar: der Kostenvergleich zeigt sein Gewerk noch nicht (der Bauzeitenplan liest es aus dem Titel); Vorlaufwochen sind Annahmen, zu kalibrieren.
- Riesgos o decisiones que necesitan a Gari: die Kürzel und Namen des Katalogs sind ein Vorschlag; er korrigiert sie im Dialog «Katalog der Gewerke» (WD als eigenes Gewerk statt PU, HLS getrennt nach Heizung und Sanitär, Garagentor bei SL oder FE …).
- PR: #333

### 2026-12-08 · Zeitplan des alten Läufers gelöscht; OPENAI_DEEP_MODEL bleibt ungesetzt · Claude
- Qué cambió y por qué: Gari (08.12., 18:06) zum seit dem 07.11.2026 pausierten Zeitplan `office-romy-mission-runner`: «Te doy el ok». Seine Funktion ist seit heute aus Supabase entfernt; der Eintrag in pg_cron ist jetzt gelöscht, sonst nichts (die übrigen 12 Zeitpläne laufen weiter; keiner ruft eine entfernte Funktion auf). Zu `OPENAI_DEEP_MODEL`: «sí, hazlo como propones» – es bleibt ungesetzt (gpt-6.1-terra «high» brauchte gemessen bis zur ersten Zeile etwa dreimal so lange); im Stand vermerkt.
- Archivos: `supabase/migrations/20261208171045_office_romy_mission_runner_zeitplan_entfernt.sql`, `tests/office-romy-persistent-work.test.mjs`, `docs/ESTADO.md`.
- Base de datos: Migration `20261208171045` angewandt (`cron.unschedule` nur für diesen Namen). Vorher in einer zurückgerollten Transaktion geprüft: 13 → 12 Zeitpläne, nur dieser fehlt. Danach: kein Eintrag mehr, 12 Zeitpläne aktiv.
- Deploy de funciones: ninguno.
- Cómo se probó: node grün (die Migration löscht genau diesen einen Eintrag, ohne DROP, DELETE oder ALTER).
- Quedó pendiente o sin probar: nichts. Ohne Nutzen, aber harmlos, bleiben die private Kennung des Läufers und ihre Prüffunktion (nur für den Dienst); entfernen nur mit Garis OK.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #332

### 2026-12-08 · CI: alle Browser-Tests laufen mit; /hub/ führt zu /pages/ · Claude
- Qué cambió y por qué: Beim Prüfen der Wartezeit fiel auf, dass sechs Browser-Tests in keinem Workflow standen (Chat-Eingabe, Aufgabenwoche, Kontaktzeiten, Listen aus Excel, Muster-Vorschläge, Soll-Termine im Terminplan); lokal sind alle grün, jetzt laufen sie in der CI mit. Ein neuer Test prüft, dass jeder Browser-Test in einem Workflow steht. Die alte Adresse `/hub/` (bis 08.12. die Seite für die Bauherrschaft) führt mit ihren Parametern zu `/pages/`.
- Archivos: `.github/workflows/verify-romy-browser.yml`, `hub/index.html` (neu), `tests/office-ci-vollstaendig.test.mjs` (neu); `deploy-functions.yml` und `retire-functions.yml` zeigen die Version der Supabase-CLI.
- Base de datos: ninguna.
- Deploy de funciones: ninguno.
- Cómo se probó: node grün; die sechs Browser-Tests lokal 13 grün.
- Quedó pendiente o sin probar: beide Workflows für Funktionen nehmen die neueste Supabase-CLI und `--project-ref`; die CLI meldet, dass die Option mit v4 entfällt. Vor v4 auf `--remote` umstellen oder die Version festlegen (der erste Lauf mit der Versionszeile zeigt, welche gerade läuft).
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #331

### 2026-12-08 · Alter Assistent entfernt: office-assistant, sein Transport und der Läufer der Missionen · Claude
- Qué cambió y por qué: Gari (08.12., 12:41) zu «retirar office-assistant»: «si, retíralo». Seit dem 23.11.2026 ließ er sich nicht mehr wählen (die Seite setzt immer den gemeinsamen Motor und löscht eine alte Wahl), Code und Funktion lagen trotzdem noch da. Entfernt: `app/office-assistant.js` und `app/romy-transport.js` (nicht mehr geladen), der Rückweg in `app/app.js` (`office91`; Uploads immer in `isabella-uploads`, wie schon seit dem 23.11.), die Funktionen `office-assistant` und `office-romy-mission-runner` (Ordner und `supabase/config.toml`) und die Prüfungen, die nur ihnen galten. Neu: Workflow `retire-functions.yml` mit der Liste `supabase/retired-functions.txt` (dazu `office-messung`, die vorübergehende Messung der Antwortzeiten); er nimmt nur Namen aus der Liste, die hier keinen Ordner mehr haben, und prüft danach, dass sie weg sind. Der Deploy-Workflow schlägt jetzt `isabella-chat` vor.
- Archivos: gelöscht `app/office-assistant.js`, `app/romy-transport.js`, `supabase/functions/office-assistant/`, `supabase/functions/office-romy-mission-runner/`, `tests/office-romy-runtime.test.mjs`, `tests/office-romy-research-recall.test.mjs`, `tests/office-romy-time-and-attachment.test.mjs`; geändert `app/app.js`, `app/index.html`, `supabase/config.toml`, `.github/workflows/deploy-functions.yml`, `docs/ESTADO.md`, `docs/PROJEKTWISSEN.md` und 15 Tests (Prüfungen der Tabellen, Karten und der App bleiben); neu `.github/workflows/retire-functions.yml`, `supabase/retired-functions.txt`, `tests/office-funktionen-entfernt.test.mjs`.
- Base de datos: ninguna. Tabellen `office_assistant_*` und `office_romy_*` und die Buckets bleiben unverändert (`office-romy-artifacts` nutzt der Motor weiter für erzeugte Dateien).
- Deploy de funciones: nach dem Merge der Workflow «Retire Supabase Edge Functions» (`office-assistant`, `office-romy-mission-runner`, `office-messung`).
- Cómo se probó: node grün (neu: Liste ohne Ordner und ohne Eintrag in `config.toml`, Workflow, kein Aufruf einer entfernten Funktion in Seiten, Skripten und Funktionen); Browser Chat, Start der App, Warten, Eingabe, Sprache 35 grün.
- Quedó pendiente o sin probar: der erste Lauf des neuen Workflows.
- Riesgos o decisiones que necesitan a Gari: den seit dem 07.11.2026 pausierten Zeitplan `office-romy-mission-runner` in der Datenbank entfernen (`cron.unschedule`, destruktiv) – nur mit seinem OK; bis dahin bleibt er pausiert und ruft nichts auf.
- PR: #330

### 2026-12-08 · Wartezeit sichtbar: Schritte mit Emoji, «Gelesen», Werkzeug-Assistenten nach der Zeit · Claude
- Qué cambió y por qué: Gari (08.12., 12:41): «puedes porfa agregar textos, así como contigo, que en el tiempo de espera uno va viendo lo que la IA hace … Sería bueno para todos los asistentes esto. Dots también lo hace igual, inclusive con emojis … gelesen». Gemessen vorher: Terra «high» braucht bis zur ersten Zeile etwa so lange wie früher Luna «medio»; die Wartezeit soll trotzdem sichtbar sein. (1) Motor (aus Window, PR gari01234/minds#380): `isabella-chat` meldet `reading`, sobald die Nachricht da ist, `thinking` vor jeder Runde und `tool:<Name>` vor jedem Werkzeug; nur Namen, nie Text des Modells. `ai.js` gibt jeder Phase zwei Texte: was sie jetzt tut («📅 Agnes schaut in den Kalender …») und was erledigt ist («Kalender angesehen»); Unbekanntes zeigt nichts. (2) Chat: «📨 Wird an … gesendet …», dann der Schritt von jetzt, darunter leise die erledigten Schritte (höchstens vier, die neuesten unten); «Gelesen» unter der eigenen Nachricht für vier Sekunden, sobald der Server sie hat. Nur beim Assistenten: zwischen Personen zeigt das Office weiterhin nie, wer was gelesen hat. (3) Threads: dasselbe, die erledigten Schritte in einer Zeile, damit das Eingabefeld nicht springt. (4) Werkzeug-Assistenten (Terminplan, Kostenberechnung, Kostenvergleich, Listen) antworten in einem Stück, ihr Server meldet keine Schritte: neben den Punkten steht darum, worum es geht («📊 … geht die Kostenberechnung durch …», mit Anhang «📄 … liest die Anhänge …»), nach 25 s «🧠 … denkt gründlicher nach …», nach 60 s «⏳ Das dauert etwas länger, … arbeitet noch …» (`assistant-warten.js`).
- Archivos: aus Window synchronisiert `app/ai.js` (`romy8`) und `supabase/functions/isabella-chat/index.ts` (Manifeste); `app/app.js` (`office90`: `setChatActivity` mit Schritten, `zeigeGelesen`), `app/work.js` (`office87`: `setThreadProgress` mit Schritten, `threadGelesen`), `app/office-assistant.css` (`office13`), `app/index.html`; neu `assistant-warten.js`, dazu `kosten-assistent.js` (`office6`), `kostenvergleich-assistent.js` (`office3`), `listen-assistent.js` (`office2`), `terminplan.html`, `assistant-surface.css` (`office40`) und die drei Seiten; Tests neu `tests/office-warten-sichtbar.test.mjs`, `tests/browser/office-warten-sichtbar.chromium.mjs` (im Workflow), angepasst `office-progress-retry`, `office-review-1107`, `office-entwurf-karte` und Versionen in rund 30 Tests.
- Base de datos: ninguna.
- Deploy de funciones: `isabella-chat` nach dem Merge über den Workflow (Profil im Dashboard gesetzt).
- Cómo se probó: node grün; Window 1393 grün und Deno; Browser neu 3 grün (Chat: «Gelesen» direkt unter der Nachricht und nach einigen Sekunden weg, Schritte in Reihenfolge, höchstens vier, unbekannte Phase unsichtbar, am Ende nichts mehr; Thread: eine Zeile; Kostenberechnung: Stufen mit vorgestellter Uhr); Bildschirmfotos von Chat (Desktop und iPhone) und Kosten-Assistent angesehen.
- Quedó pendiente o sin probar: der erste echte Turn mit dem neuen Motor (Reihenfolge und Takt der Schritte im echten Netz); Window zeigt die neuen Schritte auf Spanisch, ohne Liste und ohne «Leído» – nur wenn Gari es dort auch will.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #329

### 2026-12-08 · Pages: die Datenbank liefert nur Sichtbares, Name «Pages», Vorschau für das Büro · Claude
- Qué cambió y por qué: Gari (08.12., 12:41): (1) zu «Lo que apagas hoy solo se oculta en la página …»: «Tienes mi OK». Die Datenbank von Pages liefert der Bauherrschaft und der Fachplanung jetzt nur Veröffentlichtes in den eingeschalteten Bereichen (Pläne, Dokumente, Termine mit Terminplan, Projektverlauf); Bilder nur veröffentlicht; eine Datei nur, wenn ein sichtbarer Eintrag auf sie zeigt; das Büro (role editor) sieht alles. Ersetzt sind nur die Leseregeln «members read …». (2) «En el screenshot … se sigue llamando Hub en vez de Pages»: sichtbar heißt es jetzt überall «Pages» (Seite, Werkzeug, Reiter in Work, Meldungen der Funktion, Text für die Bauherrschaft, Zeile in «Ausgaben»; der Verlauf schreibt «N Pläne veröffentlicht»). (3) «no pude entrar a ver una, como funciona lo de crear una cuenta»: «Vorschau» im Werkzeug öffnet `/pages/?vorschau=<Projekt>` mit der Anmeldung des Office (gleicher Browser), ohne eigenen Zugang; die Funktion `hub-office` liefert dafür dieselben Daten wie die Datenbank der Bauherrschaft (`sichtbareDokumente`) und Dateien über Links für fünf Minuten. Das Terminplan-Dokument steht auf der Seite jetzt unter «Termine» (wie in der Datenbank).
- Archivos: `hub/supabase/migrations/20261208120144_hub_sichtbarkeit.sql` (neu), `hub/supabase/tests/hub-sichtbarkeit-abnahme.sql` (neu), `hub/supabase/migrations/20261208060541_hub_gemeinsam.sql` (umbenannt auf die Version in Supabase), `hub/supabase/functions/hub-office/{index.ts,logik.mjs}` (`vorschau`, `vorschau_datei`, `bereichVon`, `sichtbareDokumente`, Texte), `pages/index.html`, `pages/hub.js`, `pages/hub-kern.js`, `pages/hub.css`, `projekt-hub.html`, `projekt-hub.js`, `projekt-hub-kern.js`, `app/work.js` (`office86`), `app/shell.js` (`office81`), `app/index.html`, `docs/PAGES.md` (vorher `docs/PROJEKT-HUB.md`); Tests `tests/office-projekt-hub.test.mjs`, `tests/browser/office-projekt-hub.chromium.mjs` (neu: Vorschau), `tests/office-work-reiter.test.mjs` und die Versionen von work.js und shell.js in den übrigen Tests.
- Base de datos: Office ninguna. Pages (`mmrteayudgywutghpdev`): migración `hub_sichtbarkeit` — aplicada: sí (Connector, 08.12.2026, nach Ankündigung und Garis Bestätigung in Supabase); vorher zurückgerollt in Produktion geprüft: Bauherrschaft 13/13 veröffentlichte Dokumente, 25 von 40 Dateien (die 15 ohne Eintrag nur das Büro), jeder Bereich aus blendet seine Zeilen und Dateien aus, unveröffentlicht weder Bauherrschaft noch Fachplanung, das Büro unverändert, ein entfernter Zugang nichts.
- Deploy de funciones: `hub-office` im Projekt von Pages, Version 3 (Connector); ohne Anmeldung 401, Preflight 204.
- Cómo se probó: node grün (Regeln der Vorschau, Migration, Funktion, Texte «Pages»); Browser `office-projekt-hub` 3 grün (Anmeldung und Seite, Werkzeug, Vorschau mit Datei über die Funktion); Deno-Typprüfung grün.
- Quedó pendiente o sin probar: die Vorschau mit einer echten Anmeldung im Office (Gari); die alte Seite `/Bernried/` (anderes Repository) liest dieselbe Datenbank und zeigt jetzt ebenfalls nur Veröffentlichtes.
- Riesgos o decisiones que necesitan a Gari: keine neuen.
- PR: #327

### 2026-12-08 · Projektstartvermerk: P-AGT und P-THE wie in der Bibliothek; «Nächste Frist» im Panel «Heute» · Claude
- Qué cambió y por qué: Gari (08.12., 12:58): «Concuerdo con estas dos propuestas tuyas» und zu «Nächste Frist»: «Hazlo como lo propones». (1) Im Projektstartvermerk (Vorlage für neue Dokumente) stehen P-AGT («Bemusterung produktneutral (Regel in QUA.1, Prüfung in A5.AUS)» statt der früheren Karte MAT.1) und P-THE (eine Person bearbeitet das ganze Paket; weitere Felder auf L3.WEI.1) jetzt wortgleich wie in der Aufgabenbibliothek; der Test kennt keine Ausnahme mehr. Schon angelegte Vermerke behalten ihren Text. (2) Am Desktop zeigt das Panel «Heute» (für heute) über dem Fuß die nächste Frist der eigenen Projekte: Titel, Projekt, Datum und «in N Tagen», aus den Meilensteinen der Terminpläne wie Heute am Telefon (`office-fristen.js`); ein Klick öffnet das Projekt in Work.
- Archivos: `projektdokumente-texte.js` (`?v=office4`) und die Kopie für Dot `supabase/functions/office-muster-mcp/projektdokumente-texte.js`, `projektdokumente.html`; `app/dashboard.js` (`office50`: `fristLaden`, `fristHtml`, Klick `data-desk-frist`), `app/office.css` (`office55`), `app/index.html`; Tests `tests/office-projektstart-texte.test.mjs`, `tests/browser/office-app-boot.chromium.mjs` (neu: «Nächste Frist»), Versionen in vier Tests.
- Base de datos: ninguna.
- Deploy de funciones: `office-muster-mcp` (die Kopie der Texte) nach dem Merge über den Workflow.
- Cómo se probó: node grün; Browser «Schreibtisch» 3 grün (nur die nächste künftige Frist, «in 6 Tagen», Klick öffnet Work); Bildschirmfoto des Panels angesehen.
- Quedó pendiente o sin probar: nichts.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #328

### 2026-12-08 · Kosten: jeder Posten in seiner Währung, Apple 98,99 € · Claude
- Qué cambió y por qué: Gari (08.12., 12:41): «Sobre Apple son 98,99 Euros». Die festen Posten kannten nur US-Dollar. Jetzt trägt jeder Posten seine Währung (USD oder EUR, wie der Anbieter berechnet); die Seite zeigt Beträge in ihrer Währung und summiert je Währung, ohne umzurechnen («≈ 25,00 $ + 8,25 €»). Im Formular «Währung». Apple Developer Program: 98,99 € im Jahr.
- Archivos: `supabase/migrations/20261208120151_office_kosten_waehrung.sql` (neu: `betrag_usd` → `betrag`, `waehrung`, Apple), `office-uebersicht.js` (`?v=9`: `betragText`, `summeText`, `kostenRechnen` je Währung, Formular, Laden), `app/index.html`; Tests `tests/office-kosten-seite.test.mjs`, `tests/sql/office-kosten-posten-acceptance.sql`, `tests/browser/office-app-boot.chromium.mjs` (Kosten).
- Base de datos: migración `office_kosten_waehrung` — aplicada: sí (Connector, 08.12.2026, nach Ankündigung; vorher zurückgerollt geprüft). Nichts entfernt: Spalte und Prüfung umbenannt, Spalte `waehrung` neu.
- Deploy de funciones: ninguno.
- Cómo se probó: node `office-kosten-seite` grün (Migration, Rechnen je Währung, ältere Zeilen mit `betrag_usd` zählen weiter in Dollar, Seite, Eingaben); Browser «Kosten» grün (Summe «25,00 $ + 8,25 €», Ändern und Hinzufügen mit Währung).
- Quedó pendiente o sin probar: zwischen Migration und Veröffentlichung dieser Seite (wenige Minuten) las die alte Seite die Posten nicht.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #326

### 2026-12-08 · Projekt-Hub: verständliche Meldung bei abgelehntem Passwort · Claude
- Qué cambió y por qué: Lehnt die Anmeldung des Hub ein neues Passwort als zu leicht oder bekannt ab, sagte die Seite bisher «Bitte ein anderes Passwort als das Startpasswort wählen» (die Meldung enthält «different»). Jetzt je Grund eine eigene Meldung; die Zuordnung steht in `hub-kern.js` und ist getestet.
- Archivos: `pages/hub-kern.js` (`speicherFehler`), `pages/hub.js`, `pages/index.html` (`v=2`), `tests/office-projekt-hub.test.mjs`.
- Base de datos: ninguna.
- Deploy de funciones: ninguno.
- Cómo se probó: node `office-projekt-hub` grün (drei Fälle und unbekannter Fehler); Browser `office-projekt-hub` 2 grün.
- Quedó pendiente o sin probar: nichts Neues.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #325

### 2026-12-08 · Projekt-Hub, Phase 1: ein Hub für alle Projekte, gepflegt aus dem Office · Claude
- Qué cambió y por qué: Gari (07.12., 21:58): «Tienes mi OK hazlo como propones» zum Vorschlag, den «Bernried Project Hub» zum gemeinsamen Hub zu machen, mit Bernried als erstem Projekt. Phase 1: (1) Seite für die Bauherrschaft unter `/pages/` (Adresse nach Garis Wunsch vom 08.12., 07:19, statt `/hub/`; persönliche Zugänge, eigenes Passwort beim ersten Mal, Wahl des Projekts, Planstand, Termine, Dokumente, Verlauf, Kontakt, Dateien über Links für fünf Minuten, nur Veröffentlichtes); (2) Werkzeug «Projekt-Hub» in Work: Hub anlegen, Bereiche schalten, Zugänge anlegen (Startpasswort, Text zum Weitergeben, das Office verschickt nichts), neues Startpasswort, Zugang entfernen, Planstand aus PDF des Desktops veröffentlichen (danach eine Zeile in «Ausgaben»), Meilensteine des Terminplans «für den Bauherrn»; (3) im Hub-Projekt die Funktion `hub-office` (prüft die Anmeldung beim Office, verwalten nur Projektleitung oder Admin, liest Dateien mit der Anmeldung der Person; kein geteiltes Geheimnis) und eine Migration, die nur ergänzt (Verbindung zum Office, Bereiche, E-Mail/Name/entfernt je Zugang, `hub_termine`, entfernte Zugänge zählen nicht, Bernried mit 2401 verbunden).
- Archivos: `pages/` (Seite: `index.html`, `hub.js`, `hub-kern.js`, `hub.css`); `hub/supabase/` (Hub-Projekt: `migrations/20261208090000_hub_gemeinsam.sql`, `functions/hub-office/{index.ts,logik.mjs}`); `projekt-hub.html`, `projekt-hub.js`, `projekt-hub-kern.js`, `projekt-hub.css`; `app/work.js` (`office85`, Reiter «Projekt-Hub»), `app/shell.js` (`office80`), `app/office-werkzeug.js` (`v=2`), `app/index.html`; `docs/PROJEKT-HUB.md`; neu `tests/office-projekt-hub.test.mjs`, `tests/browser/office-projekt-hub.chromium.mjs` (mit `fixtures/fake-supabase-hub.js`, Schritt in `verify-romy-browser.yml`); bewusst angepasst: Versionen und Reiterliste in den Tests, Liste der Werkzeugseiten.
- Base de datos: Office ninguna. Hub-Projekt (`mmrteayudgywutghpdev`): migración `hub_gemeinsam` — aplicada: sí (Connector, 08.12.2026), vorher zurückgerollt geprüft (Gruppe sieht ihre 13 Dokumente, entfernt keine; Termine schreibt niemand direkt; anon nichts).
- Deploy de funciones: `hub-office` im Hub-Projekt über den Connector (Version 2 mit der Adresse `/pages/`, `verify_jwt` aus, eigene Prüfung beim Office); ohne oder mit falscher Anmeldung 401, Preflight nur für tbarchitekten.github.io.
- Cómo se probó: node 867 grün (Regeln, Migration, Funktion, Werkzeug, Seite); Browser `office-projekt-hub` 2 grün (Anmeldung, eigenes Passwort, nur Veröffentlichtes, maskierter Text, Dateien; Werkzeug mit nachgebauter Funktion: Zugang anlegen, Termine); Deno-Typprüfung der Funktion grün.
- Quedó pendiente o sin probar: der echte Lauf mit einer Anmeldung im Office (Hub für ein Projekt anlegen, Zugang, Planstand); Phase 2 (Entscheidungen mit Wahl der Bauherrschaft, Fragen); die alte Seite `/Bernried/` liegt in einem anderen Repository (nicht in dieser Sitzung) und bleibt vorerst, wie sie ist.
- Riesgos o decisiones que necesitan a Gari: zwei Einstellungen der Anmeldung im Dashboard des Hub-Projekts (Authentication), im Bericht an Gari genannt; wann die bisherigen Zugänge von Bernried entfallen.
- PR: #324

### 2026-12-07 · Kosten statt KI-Nutzung: feste Posten und OpenAI je Monat · Claude
- Qué cambió y por qué: Gari (07.12., 21:58) zu «Página «Kosten» en vez de «KI-Nutzung» … Supabase, OpenAI y Apple Developer (99 $/año, renovación el 26.10.2027)»: «también constrúyelo … la verdad no sé qué más entra … Si notas algo más me dices». Die Seite der Administration heißt jetzt «Kosten»: oben die Hochrechnung des Monats (feste Posten plus OpenAI bis Monatsende) und des Jahres, die nächsten Zahlungen (Apple am 26.10.2027), dann die Tabelle der Posten mit «Ändern» und «Posten hinzufügen» (Betrag in US-Dollar, monatlich oder jährlich, nächste Zahlung, Notiz; «fällt weg» blendet aus, gelöscht wird nichts), OpenAI als eigene Zeile (bis heute und hochgerechnet, ein Konto für Office und Window) und die Summe. Darunter OpenAI im Detail wie bisher (Guthaben, Monatslimit, Tage, Funktionen, Projekte). Feste Posten in der neuen Tabelle `office_kosten_posten` (nur Administratoren), vorbelegt: Supabase Plan Pro 25 $/Monat (enthält 10 $ Rechenguthaben), Supabase Rechenleistung 10 $/Monat (TBA Office und Projekt-Hub je Micro-Instanz, abzüglich des Guthabens), Apple Developer Program 99 $/Jahr, Verlängerung 26.10.2027. Kostenlos und auf der Seite genannt: GitHub mit Pages, Web Push; die Mitteilungen aufs iPhone sind im Apple-Programm enthalten. Am Telefon steht jeder Posten als Block.
- Archivos: `supabase/migrations/20261207233000_office_kosten_posten.sql`; `office-uebersicht.js` (`?v=8`; `kostenHtml`, `kostenRechnen`, `postenWerte`, `faelligText`), `app/office-verwaltung.css` (`?v=4`), `app/shell.js` (Menü «Kosten»), `app/index.html`; neu `tests/office-kosten-seite.test.mjs`, `tests/sql/office-kosten-posten-acceptance.sql` (Schritt in `verify.yml`), Browser-Test «Kosten» in `office-app-boot`; bewusst angepasst: `tests/office-uebersicht.test.mjs`, `tests/office-core.test.mjs` (Name der Seite).
- Base de datos: migración `20261207233000_office_kosten_posten` — aplicada en Supabase: sí (Connector, 07.12.2026; 3 Posten, 43,25 $ je Monat, RLS an, anon ohne Recht, niemand löscht).
- Deploy de funciones: ninguno.
- Cómo se probó: node 861 grün; Browser `office-app-boot` 12 grün (neu: Kosten mit Ändern und Hinzufügen); Abnahme in der isolierten Datenbank (Administration liest und schreibt, Mitglied nichts, niemand löscht, anon nichts); Seite am Desktop und am Telefon angesehen.
- Quedó pendiente o sin probar: die Beträge von Supabase sind die des Plans; was über die Kontingente hinausgeht, steht nur bei Supabase (Usage). Apple rechnet in Deutschland womöglich in Euro ab (99 €); zu prüfen.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #323

### 2026-12-07 · Entscheidungen der Bauherrschaft an einem Ort: aus dem Wissen in die Entscheidungsliste · Claude
- Qué cambió y por qué: Gari (07.12., 21:58) zu meinem Vorschlag: «Sí, hazlo así» – die nächtliche Pflege des Wissens sucht offene Entscheidungen der Bauherrschaft, die noch nicht in der Liste stehen, und schlägt sie dort vor (Fundstelle «Projektwissen · Seite …») und in «Braucht Sie» der Projektleitung; «Entscheidungen vorgeschlagen» der Bauherrschaft gehen in die Liste statt im Wissen bestätigt zu werden («decidir en un solo sitio, como acordamos el 29.11»); dazu ein Filter nach Thema. Umgesetzt: (1) Funktion `office_entscheidung_vorschlagen`: legt einen Vorschlag für eine neue Zeile der Entscheidungsliste an wie die KI in der Liste (blau, mit Fundstelle, Herkunft «Projektwissen», Status «vorbereitet», nie eine Entscheidung), legt die Liste leer an, wenn sie fehlt, nennt die Zeile, wenn dieselbe Frage schon da ist, und nimmt eine vorgeschlagene Entscheidung des Wissens mit (dort «ersetzt», im Verlauf vermerkt); nur das Projektteam, nur aktive Projekte. (2) Connector: neues Werkzeug `propose_decision`; `open_project` zeigt die Entscheidungsliste (Zeilen E-01 … und offene Vorschläge); Anleitung und `record_decision`: was die Bauherrschaft entscheidet, nie mehr im Wissen, `record_decision` nur für Entscheidungen der Projektleitung zur eigenen Planung. (3) Regeln des Wissens, Abschnitt «Entscheidungen», entsprechend. (4) «Braucht Sie»: die Vorschläge aus dem Wissen für die Projektleitung («Für die Entscheidungsliste»: In der Liste ansehen, Verwerfen); Work öffnet eine Liste auch ohne Zeile. (5) Entscheidungsliste: Filter «Thema» mit der Zahl je Thema. (6) Die geplante Aufgabe «Projektwissen pflegen» angepasst (nach dem Deploy).
- Archivos: `supabase/migrations/20261207230000_office_entscheidung_vorschlagen.sql`; `supabase/functions/office-mcp/{office-wissen.mjs,index.ts}`; `app/bandeja.js` (`office4`), `app/ahora.js` (`office8`), `app/work.js` (`office84`), `app/index.html`; `projektdokumente-kern.js` (`office7`, Kopie in `office-dokumente-ai`), `projektdokumente.js` (`office31`), `projektdokumente.html`; neu `tests/office-entscheidungen-aus-dem-wissen.test.mjs`, `tests/sql/office-entscheidung-vorschlagen-acceptance.sql` (Schritt in `verify.yml`); bewusst angepasst: `tests/office-projektwissen.test.mjs` (Text des Connectors zu Entscheidungen), `tests/office-wissen-aus-listen.test.mjs` (Liste ohne Zeile), Versionen in den Tests; `docs/PROJEKTWISSEN.md`, `docs/OFFICE-CONNECTOR.md`, ESTADO.
- Base de datos: migración `20261207230000_office_entscheidung_vorschlagen` — aplicada en Supabase: sí (Connector, 07.12.2026; Funktion da, anon ohne Recht, Regeln geändert). Vorher in Produktion in einer zurückgerollten Transaktion geprüft (Garis Konto, ein Projekt ohne Liste): neu, Felder, doppelt, Wanderung, Fundstelle, fremd 42501, anon 42501, Regeln – alles wie erwartet.
- Deploy de funciones: `office-mcp` über `deploy-functions.yml` nach dem Merge (Version 16, Lauf grün; ohne Anmeldung 401, Metadaten erreichbar). Die geplante Aufgabe «Projektwissen pflegen» schlägt Entscheidungen der Bauherrschaft seitdem mit `propose_decision` vor (Freitags auch offene von allen Seiten); fehlt das Werkzeug in einem Lauf, listet sie sie im Bericht.
- Cómo se probó: node 855 grün (neu: Migration, Connector mit Attrappe, «Braucht Sie», Work, Filter, Schritt in CI); Abnahme in der isolierten Datenbank in CI.
- Quedó pendiente o sin probar: der erste Lauf der nächtlichen Pflege mit dem neuen Werkzeug (Dienstag, 08.12., 22:54); Übernehmen direkt aus «Braucht Sie» (bisher in der Liste).
- Riesgos o decisiones que necesitan a Gari: keine; wer im Team eine Entscheidung der Bauherrschaft über Claude teilt, landet jetzt ebenfalls in der Liste statt im Wissen.
- PR: #322

### 2026-12-07 · Assistent im Chat: Terra «high» und die Anleitungen des Office · Claude
- Qué cambió y por qué: Gari (07.12., 21:58): «Súbelos de OpenAI Terra medio a alto» und «si le pregunto algo a Agnes, como que me diga qué significa el Codierung que está en el Planner, me lo pueda decir. O cualquier cosa que esté dentro del Office … si le pido ayúdame con este punto de LPH3 que lo haga». Bisher lief der Assistent im Chat im Alltag im schnellen Modell (Luna) mit mittlerer Denktiefe und kannte die Anleitungen des Office nicht. Jetzt: (1) im Profil `office` läuft jede Nachricht außer einem bloßen Gruß in Terra mit Denktiefe «high»; (2) neues Werkzeug `office_anleitung`: liest bei Bedarf die eigenen Anleitungen (Planner LPH 3 mit jeder Karte, jedem Prüfpunkt und «Codes lesen», Aufgabenbibliothek, Terminplan, Kostenberechnung, Nachrichten, Projektwissen, Woche, Musterabgleich, Muster-Terminplan LPH 3), gibt die passenden Stellen mit Link zurück; ein genauer Code (z. B. `L3.PSV.1-02`) kommt zuerst, dann seine Karte. Regel: das Office nicht aus dem Gedächtnis erklären, erst lesen; bei einem Punkt der LPH 3 Karte und Prüfpunkte lesen und mitarbeiten wie eine Kollegin. Zuerst in Window (PR gari01234/minds#379), dann übernommen.
- Archivos: aus Window über `scripts/sync-window.mjs` (`docs/sync-window-engine-manifest.json`): `supabase/functions/_shared/chat-model-routing.mjs`, `_shared/office-tools.mjs`, `isabella-chat/index.ts`; neu `tests/office-anleitung-seiten.test.mjs` (alle Anleitungen liegen hier, und die echten Anleitungen beantworten die Fragen); bewusst angepasst: `tests/office-assistent-schreibt.test.mjs` (Liste der Werkzeuge).
- Base de datos: ninguna.
- Deploy de funciones: `isabella-chat` über `deploy-functions.yml` nach dem Merge (Lauf grün, Start geprüft).
- Cómo se probó: Window node 1392 grün, Deno-Typprüfung grün; Office node 846 grün; mit den echten Anleitungen: «Was bedeutet die Codierung im Planner?» und «¿Qué significa la codificación del Planner?» finden «Alle Codes auf einen Blick» und «Codes lesen», `L3.PSV.1-02` findet den Prüfpunkt und seine Karte.
- Quedó pendiente o sin probar: der erste echte Chat mit der Frage nach der Codierung.
- Riesgos o decisiones que necesitan a Gari: «high» kostet mehr und antwortet etwas langsamer; ohne Deploy zurück mit dem Secret `OFFICE_CHAT_TERRA=off`. Der Motor nimmt als Terra das Modell aus `OPENAI_DEEP_MODEL` (sonst den Standard des Motors), die Werkzeuge des Office nutzen `gpt-6.1-terra`.
- PR: #321

### 2026-12-07 · Assistenten wie ein Kollege, Denktiefe «high» · Claude
- Qué cambió y por qué: Gari (07.12., 21:58): «quizá hay otros de los asistentes en Office que tampoco reaccionarían como tú … acerca a los asistentes a que reaccionen como tú lo harías, do not give up. Súbelos de OpenAI Terra medio a alto». Geprüft wurden die Assistenten, die nicht aus Window kommen: Kostenberechnung, Kostenvergleich, Listen, Terminplan, Produktbibliothek, Abgleich. Kostenberechnung und Kostenvergleich fragten bei jeder Unklarheit zurück; jetzt nennen sie eine fachliche Annahme und schlagen trotzdem vor, nachgefragt wird nur bei einer Entscheidung, die das Ergebnis wesentlich ändert, und dann mit 2–3 Varianten. Der Assistent der Listen durfte im Gespräch nichts ausarbeiten («Rate nie»); jetzt arbeitet er Optionen, Folgen, Empfehlungen und Lösungen fachlich aus («Vorschlag KI: …»), Fakten erfindet er weiter nie, Entscheidungen trägt weiter nur das Team ein, und das Auslesen von Protokollen bleibt streng. Denktiefe von «medium» auf «high»: Gespräch und Vorschläge der Kostenberechnung, des Kostenvergleichs, der Listen und des Terminplans (Planer und Prüfung, mit mehr Zeit: 110 s, mit Dokument 125 s). Große Importe, Produkt-Auslesen und Abgleich bleiben «low» (mechanisch, sonst zu langsam).
- Archivos: `supabase/functions/office-kosten-ai/{core.mjs,index.ts}`, `office-kostenvergleich-ai/{core.mjs,index.ts}`, `office-dokumente-ai/{core.mjs,index.ts}`, `office-terminplan-ai/index.ts`; neu `tests/office-assistenten-kollege.test.mjs`; bewusst angepasst `tests/terminplan-assistant-v06.test.mjs` (Denktiefe).
- Base de datos: ninguna.
- Deploy de funciones: `office-kosten-ai`, `office-kostenvergleich-ai`, `office-dokumente-ai`, `office-terminplan-ai` über `deploy-functions.yml` nach dem Merge (Lauf grün).
- Cómo se probó: node 844 grün.
- Quedó pendiente o sin probar: der Assistent im Chat (Agnes) und die nächtliche Pflege des Wissens kommen aus dem Motor von Window; dort zuerst ändern, dann übernehmen (nächster Schritt).
- Riesgos o decisiones que necesitan a Gari: «high» kostet mehr und dauert länger; ohne Deploy zurück über das Secret `OFFICE_TERMINPLAN_EFFORT` (Terminplan) bzw. eine Zeile je Function.
- PR: #320

### 2026-12-07 · Nachrichten in der Window-App: Knopf oben rechts · Claude
- Qué cambió y por qué: Gari (07.12., 21:58): «en el iPhone no veo la sección de chat, quería escribirle algo a Antonia». In der Window-App ist die untere Leiste der Seite aus, die App zeigt ihre eigene Tableiste (Chat · Ahora · Tiempo · Work · Tools) ohne «Nachrichten»; erreichbar war es nur über «••• → Nachrichten». Jetzt steht in der App in jedem Bereich direkt vor dem Menü ein Knopf «Nachrichten» mit der Zahl der ungelesenen (dieselbe Regel wie Leiste und Menü: nur wer chatten kann). Im Browser ändert sich nichts.
- Archivos: `app/shell.js` (`office79`, Knopf in den `top-actions`), `app/app.js` (`office89`, `placeGlobalMenu` stellt ihn vor das Menü), `app/office-nachrichten.css` (`?v=6`, nur Tokens), `app/index.html`; Versionen in den Tests; `docs/NACHRICHTEN.md`.
- Base de datos: ninguna.
- Deploy de funciones: ninguno.
- Cómo se probó: node 841 grün; Browser `office-nachrichten` 7 grün (neu: Window-App am Handy, Knopf vor dem Menü, Zahl, öffnet die Nachrichten; ohne Chat bleibt er verborgen).
- Quedó pendiente o sin probar: am echten iPhone ansehen.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #319

### 2026-12-07 · Terminplan-Assistent v0.8: Planer mit Werkzeugen, rechnet wie die Projektleitung · Claude
- Qué cambió y por qué: Gari (07.12., 18:31): «Tiene que ser el asistente tan inteligente o astuto o flexible o poder hacer los cambios que tú y como tú los haces». Der Assistent im Terminplan hatte am Nachmittag die beiden Bitten von Garis Chef (Fachplaner gewerkeweise gestaffelt starten; Weihnachtspause 23.12.–10.01. berücksichtigen, Fertigstellung LPH 5 halten) zweimal abgelehnt und einmal mit `source_row_counts_inconsistent` abgebrochen. Grund: Jede Änderung musste als ganzer neuer Plan kommen, ohne Kalender, ohne Rechnen, und Urteil war per Anweisung ausgeschlossen. Jetzt beschreibt das Modell Schritte (arbeitsfrei, verschieben, dauer, ende, beziehung, nachziehen, festhalten, anlegen …), lässt sie mit `rechnen` vom Netzplan des Office durchrechnen, vergleicht Varianten und schließt mit `antworten` ab. Anweisung «wie ein Projektleiter»: Hebel zuerst bei eigenen Leistungen, bei Fachplanern und Bauherr nur mit Hinweis auf deren Zustimmung, Annahmen statt Ablehnung, Rückfrage nur mit gerechneten Varianten. Der Editor rechnet die Schritte selbst nach, zeigt Folgen und Änderungsliste, sichert die bisherige Fassung und speichert als KI-Änderung mit der Bitte. Details in `docs/TERMINPLAN-ASSISTENT-v0.8.md`.
- Archivos: `terminplan-schritte.js` (neu; gleiche Kopien von ihm und `terminplan-planning.js` in `supabase/functions/_shared/`), `supabase/functions/office-terminplan-ai/planer-core.mjs` (neu), `index.ts` (Planer statt `transform`; eingeordnet wird nur noch mit Dokument: planen oder rebuild; Denktiefe über das Secret `OFFICE_TERMINPLAN_EFFORT`), `terminplan.html` (Vorschlag aus Schritten, Freigabe, Sicherung; bei Planänderungen kein «unlesbar» mehr), `terminplan-hilfe.html`, Browser-Workflow; bewusst angepasst: `tests/office-38-window-parity.test.mjs` (Einordnung) und `tests/office-ki-verbrauch.test.mjs` (der Planer zählt über `index.ts`).
- Base de datos: ninguna.
- Deploy de funciones: `office-terminplan-ai` (Version 15) über `deploy-functions.yml` nach dem Merge; Anmeldung weiter Pflicht, Start geprüft (ohne Konto antwortet sie `invalid_session`), Pages ausgeliefert.
- Cómo se probó: node 840 grün (neu: Schritte 11 mit dem öffentlichen Muster LPH 5 als Testhaus, Planer 7 mit nachgebautem Modell); Browser `office-terminplan-planer` 2 sowie Terminplan Team, Reiter und Heute grün; Deno lädt Planer und Motor.
- Quedó pendiente o sin probar: der erste echte Lauf mit dem Modell (die zwei Bitten von heute noch einmal stellen); später derselbe Planer im Chat mit dem eigenen Assistenten.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #317

---

### 2026-12-07 · LPH-5-Terminplan: Weihnachtspause eingetragen, Fertigstellung gehalten (Daten, auf Garis Wunsch) · Claude
- Qué cambió y por qué: Gari (07.12., 18:31): «mete la pausa». In dem LPH-5-Terminplan, in dem sein Chef gefragt hatte: neu arbeitsfrei 23.12.2026, 07.01. und 08.01.2027 (24.12.–06.01. war schon frei). Die Vorgänge ab den Fachbeiträgen behalten ihre Arbeitstage und rücken 3 AT. Damit der Freigabe-Meilenstein am 30.03.2027 bleibt, hat «Ausführungsplanung finalisieren und Prüfhinweise einarbeiten» 7 statt 10 AT, und die beiden Prüfungen beginnen 2 statt 5 AT nach dessen Start. Vorher mit dem Netzplan gerechnet; dieselben Schritte rechnet der neue Motor genauso.
- Archivos: ninguno.
- Base de datos: Datenänderung in `office_terminplan_instances` (ein Plan, Revision 2 → 3) über `office_terminplan_ki_speichern` als Gari (KI-Änderung mit Anfrage im Projektereignis); vorher die Version «Vor Planänderung · 2026-12-07 · Revision 2» in `office_terminplan_versions`; Notiz im Gespräch des Assistenten. Abgleich danach: geändert nur 26 Termine, eine Dauer, zwei Abstände und drei Kalendertage, alles andere gleich.
- Deploy de funciones: ninguno.
- Cómo se probó: Netzplan gültig, Freigabe-Meilenstein 30.03.2027; alte Version gegen neuen Stand per SQL verglichen.
- Quedó pendiente o sin probar: nada.
- Riesgos o decisiones que necesitan a Gari: die Kürzung beim Finalisieren ist eine Annahme (eigene Leistung); mit dem Chef bestätigen.
- PR: keiner (nur Daten)

### 2026-12-07 · Reaktionen: rotes Herz und 🙏 statt 💗 und ‼️ · Claude
- Qué cambió y por qué: Gari (07.12., 12:16): «solo el emoji del corazón, por el corazón rojo normal, no ese rosa … como los principales, y cambia por otro el de ‼️, ese no es de los que más se usa»; dasselbe im Chat mit dem Assistenten. Die Schnellreaktionen sind jetzt in beiden Chats ❤️ 👍 👎 😂 🙏 ✅ (🙏 «Danke», wie in den gängigen Chats). Unter «+» in «Nachrichten» stehen ❤️ und 🙏 nicht mehr doppelt (dafür 😍 und 😉). Ältere Reaktionen mit 💗 oder ‼️ bleiben an ihren Nachrichten stehen; in «Nachrichten» gab es noch keine. Die Reaktionen sind nur Anzeige; der Motor liest sie nicht.
- Archivos: `app/app.js` (`office88`, `REACTION_QUICK`), `app/office-nachrichten-kern.js` (`?v=3`), `app/index.html`; Tests mit der Version von `app.js`; `docs/NACHRICHTEN.md`.
- Base de datos: ninguna.
- Deploy de funciones: ninguno.
- Cómo se probó: node 822 grün; Browser `office-nachrichten` und `office-chat-eingabe` 10 grün (Leiste im Chat mit dem Assistenten und in «Nachrichten»).
- Quedó pendiente o sin probar: nichts.
- Riesgos o decisiones que necesitan a Gari: keine. Window hat seine eigene Leiste; beim Übernehmen von Window-Code bleibt die des Office (Liste in `docs/ESTADO.md`).
- PR: #316

### 2026-12-07 · Nachrichten wie ein Chat: zwei Farben, Reaktionen, Antworten mit Zitat · Claude
- Qué cambió y por qué: Gari (07.12., 10:46): «que funcione más como un chat … que cada mensaje salga de un color distinto (el mío y el de la otra persona), que pueda picarle y poner emojis, que pueda picarle y responder o copiar». Die eigenen Nachrichten stehen jetzt rechts in Blau, die der anderen links in Grau, die Uhrzeit klein in der Blase; Bild und Name nur in Runden mit mehr als zwei Personen. Ein Tippen (am PC ein Klick) öffnet dasselbe Menü wie im Chat mit dem Assistenten (gleiche Bausteine aus `app.css`): oben die sechs Reaktionen und «+» für mehr, darunter «Antworten» (mit Zitat), «Im Faden antworten» (Projekt-Chat), «Kopieren», «An Samantha», bei eigenen «Bearbeiten» (in der Blase) und «Löschen». Am PC dazu Reagieren, Antworten und «…» beim Darüberfahren. Reaktionen: je Person eine, noch einmal nimmt sie zurück, andere ersetzt sie; sie machen nichts «bearbeitet» und schicken keine Mitteilung. Das Zitat steht oben in der Antwort und springt beim Tippen zur Nachricht; es kommt nur aus demselben Chat. Weiter ohne «gesehen» und ohne «online».
- Archivos: `app/office-nachrichten.js` (`?v=4`: Blasen, Menü, Reaktionen, Zitat, Kopieren; die alten Knöpfe unter der Nachricht entfernt), `app/office-nachrichten-kern.js` (`?v=2`: `reaktionenListe`, `zitatKurz`, Emoji-Listen), `app/office-nachrichten.css` (`?v=5`, nur Tokens), `app/index.html`; `docs/NACHRICHTEN.md`.
- Base de datos: migración `20261207120000_office_chat_reaktionen_zitate.sql` (zwei neue Spalten in `office_chat_nachrichten`, `reaktionen` und `zitat_von`, und zwei neue Funktionen `office_chat_reagieren` und `office_chat_senden_zitat`; `office_chat_senden` bleibt unverändert, die neue ruft sie auf; nichts gelöscht) — aplicada en Supabase: sí, mit dem MCP von Supabase (Version 20261207100622), nach Ankündigung an Gari. Abnahme in CI und zurückgerollt in Produktion: alle 16 Fälle wie erwartet, keine Testdaten geblieben, noch keine Nachricht mit Reaktion oder Zitat; Sicherheitshinweise von Supabase ohne neue Art von Eintrag.
- Deploy de funciones: ninguno.
- Cómo se probó: node 822 grün; Browser `office-nachrichten` 6 grün (zwei Farben, Gruppen, Menü am PC und am Handy, Reaktion setzen, ersetzen und zurücknehmen, Reaktion einer anderen Person über Realtime, Antworten mit Zitat und Sprung, Kopieren, Bearbeiten in der Blase, Faden, «An Samantha»); SQL-Abnahme `tests/sql/office-chat-reaktionen-zitate-acceptance.sql` in CI (wer nicht im Chat ist, reagiert und zitiert nicht; Buchstaben statt Emoji abgelehnt; gelöschte Nachricht ohne Reaktion; Zitat aus einem fremden Chat abgelehnt; anon nichts).
- Quedó pendiente o sin probar: echter Lauf mit zwei Personen am iPhone (Menü über der Tastatur, Kopieren in der App von Window).
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #315

### 2026-12-07 · Assistent in den Listen statt «KI fragen» · Claude
- Qué cambió y por qué: Gari (07.12., 08:28, «Sí, hazlo»): In jeder Liste des Projekts gibt es jetzt den Assistenten im gemeinsamen Fenster (unten rechts, wie im Kostenvergleich) statt des Dialogs «KI fragen». Ein Gespräch je Person und Liste, nur für sie sichtbar. Er beantwortet Fragen zur Liste und zu ausgewählten Zeilen, liest einen Anhang (PDF, Bild) oder eingefügten Text (ab 1.500 Zeichen als Material) und schlägt neue Zeilen, Änderungen und das Löschen von Zeilen vor. Neue Zeilen und Änderungen werden wie bisher Vorschläge der Liste (blau, für das Team, einzeln übernehmen); das Löschen schlägt er nur der Person vor, die fragt (auf seiner Karte, die Zeile in der Liste rot markiert). «Alle übernehmen» auf der Karte ist ein Schritt, den «Rückgängig» (↶, Strg+Z) zurücknimmt; auch «Alle übernehmen» über der Liste ist jetzt ein Schritt, und ein einzeln übernommener Vorschlag lässt sich rückgängig machen. Eine entschiedene Entscheidung löscht er nie (Prüfung in der Funktion und auf der Seite).
- Archivos: neu `listen-assistent.js` (`?v=office1`); `projektdokumente.js` (`office30`: Brücke, «KI fragen» und der alte Dialog entfernt, Übernehmen mit Rückgängig, Quelle «im Gespräch mit dem Assistenten»), `projektdokumente.css` (`office23`, nur Tokens), `projektdokumente.html` (lädt `assistant-surface.css`, `assistant-window.js`); `supabase/functions/office-dokumente-ai/core.mjs` und `index.ts` (Fassung 4: Aktion «gespraech», Schema mit «loeschen», `pruefeGespraech`, eigener Verlauf aus der Datenbank, eigener Assistent); Tests `tests/office-listen-assistent.test.mjs` (neu), `tests/office-dokumente-ai.test.mjs`, `tests/office-alle-listen.test.mjs`, `tests/office-listen-vorschlag.test.mjs`, Browser `tests/browser/office-projektdokumente.chromium.mjs` mit Attrappe, Fassungen.
- Base de datos: migración `20261207100000_office_listen_assistent.sql` (nur eine neue Tabelle mit RLS: das eigene Gespräch, nur zu Listen, die man sehen darf; auch Admins lesen fremde Gespräche nicht) — aplicada en Supabase: sí, mit dem MCP von Supabase (Version 20261207082927), nach Ankündigung an Gari. Abnahme `tests/sql/office-listen-assistent-acceptance.sql` in CI und zurückgerollt in Produktion: alle 13 Fälle wie erwartet, keine Testdaten geblieben; Sicherheitshinweise von Supabase ohne neuen Eintrag.
- Deploy de funciones: `office-dokumente-ai` (Workflow, nach dem Merge).
- Cómo se probó: node 818 grün; Browser 14 grün (Material im Gespräch → Vorschläge blau in der Liste und auf der Karte; Auswahl geht mit; Löschen nur auf der Karte, «Alle übernehmen», Rückgängig holt die Zeile mit Kennung und Nummer zurück; entschiedene Entscheidung bleibt); `deno check` der Funktion grün; Bildschirmfotos angesehen.
- Quedó pendiente o sin probar: echte Antworten des Modells (Ton, Länge, ob es Löschen zu oft vorschlägt); mehrere Dateien auf einmal (bisher eine).
- Nebenbei: zwei Browserprüfungen schlugen in CI zufällig fehl (Werkzeug im Rahmen, «Was … sich gemerkt hat»). Die zweite prüfte die Höhe einer neuen Regel, bevor sie im nächsten Bild wuchs; sie wartet jetzt zwei Bilder (`tests/browser/office-avatar.chromium.mjs`).
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #314

### 2026-12-07 · Heute im Schreibtisch (Desktop) · Claude
- Qué cambió y por qué: Gari (07.12., 08:28, «Has la C»): Am Desktop ist Heute jetzt Teil des Schreibtischs statt einer eigenen Seite mit viel leerer Fläche. Neues Panel «Braucht Sie» oben in der Spalte neben dem Chat, mit denselben Karten wie in Heute (Anfragen, Entscheidungen, Fristen zum Bestätigen); im Kopf die Zahl, leer nur «Nichts wartet auf dich.». Wer schon eine eigene Reihenfolge der Panels hat, bekommt es oben dazu. «Heute» und der Eingang (`#section=feed`, Bandeja) führen am Desktop in den Schreibtisch, auch beim Wechsel von schmal auf breit; der Eintrag «Heute» in der Seitenleiste entfällt dort. Das Panel «Heute» nennt Überfälliges («N überfällig» → Kalender «Aufgaben»). Am Telefon und in der iPhone-App bleibt Heute die eigene Seite. Nach einer Handlung zeichnet das Panel neu, ein angefangener Antworttext auf einer anderen Karte bleibt stehen, die Rückmeldung («Antwort gesendet an …») steht 20 Sekunden.
- Archivos: `app/ahora.js` (`?v=office7`: «Braucht Sie» zeichnet in Heute und ins Panel, `MINDS_AHORA.inbox`), `app/dashboard.js` (`office49`: Panel, `MINDS_DESK.zeigeBraucht`, Hinweis «überfällig»), `app/dashboard-model.js` (`office3`), `app/app.js` (`office87`: Weiterleitung nur Office, nicht in der iPhone-App, ab 950 px), `app/office.css` (`office54`), `app/index.html`; Tests `tests/office-kalender-heute.test.mjs`, `tests/browser/office-app-boot.chromium.mjs`, Fassungen in den übrigen Tests.
- Base de datos: keine. Deploy de funciones: keiner.
- Cómo se probó: node 815 grün. Browser: Anfrage im Panel am Desktop und in Heute am Telefon beantwortet, leeres Panel, «überfällig» öffnet Kalender «Aufgaben», `#section=feed` landet am Desktop im Schreibtisch, schmal → breit ebenso; Bildschirmfotos Desktop und Telefon angesehen. `office-avatar-3d` (Bilder je Sekunde) scheitert hier auch auf `main` (Software-WebGL unter Last), in CI grün.
- Quedó pendiente o sin probar: «Bald fällig», «Demnächst» und das Wetter gibt es am Desktop nur noch über den Kalender; Nutzung mit vielen Einträgen (Panel höchstens 440 px, scrollt innen).
- Riesgos o decisiones que necesitan a Gari: ob am Desktop eine Zeile «Nächste Frist» im Panel «Heute» fehlt.
- PR: #313

### 2026-12-07 · Projektstartvermerk: P-MUS wie in der Aufgabenbibliothek · Claude
- Qué cambió y por qué: Gari (07.12., 08:28, «Sí, cámbialo»): Der Projektstartvermerk nannte bei P-MUS noch die Karte `L3.MUS.1`, die es seit v0.3.5 nicht mehr gibt. Jetzt steht dort der Text der Bibliothek: «Bei „nein“ entfallen in den Themenpaketen die Prüfpunkte zu Mustern; die Entscheidung stützt sich auf Datenblätter und Abbildungen.» Ein neuer Test hält Name und Wirkung jedes Parameters gleich mit der Bibliothek; noch ausgenommen und Gari vorgeschlagen: P-AGT (nennt die frühere Karte MAT.1) und P-THE (kürzer als in der Bibliothek). Die Ausnahme `L3.MUS.1` im Codes-Test ist weg.
- Archivos: `projektdokumente-texte.js` (`?v=office3`) und seine Kopie für Dot `supabase/functions/office-muster-mcp/projektdokumente-texte.js`, `projektdokumente.html`; Tests `tests/office-projektstart-texte.test.mjs`, `tests/planner-lph3-anleitung.test.mjs`, Fassungen.
- Base de datos: keine. Deploy de funciones: `office-muster-mcp` (die Kopie) – nach dem Merge über den Workflow.
- Cómo se probó: node grün. Schon angelegte Projektstartvermerke behalten ihren Text (die Vorlage gilt beim Anlegen).
- Quedó pendiente o sin probar: P-AGT und P-THE (Vorschlag an Gari).
- Riesgos o decisiones que necesitan a Gari: P-AGT und P-THE angleichen?
- PR: #312

---

### 2026-12-07 · ESTADO.md kurz; Historial getrennt · Claude
- Qué cambió y por qué: Gari (01.12.2026, «sí, hazlo»): `docs/ESTADO.md` lesen alle Sitzungen ganz und war mit ~188 KB zu teuer. Die bisherige Datei heißt jetzt `docs/ESTADO-HISTORIAL.md` (`git mv`, Geschichte bleibt; oben zwei Zeilen, sonst unverändert). Neues `docs/ESTADO.md` (~14 KB, deutsch): Was es gibt, Betrieb, Offen und Vorsicht, Wo steht was. Offene Punkte gegen Historial und Bitácora geprüft; Unsicheres als «zu prüfen». `AGENTS.md`: Regel 1 vor dem Start und Regel 2 am Ende angepasst (ESTADO kurz halten, an Ort und Stelle korrigieren, eine Stand-Zeile).
- Archivos: `docs/ESTADO.md` (neu), `docs/ESTADO-HISTORIAL.md` (umbenannt), `AGENTS.md`, `tests/office-romy-profile-contract.test.mjs` (historische Sätze jetzt im Historial), `tests/office-controlling.test.mjs` (Historial in der Liste der geprüften Dateien).
- Base de datos: keine. Deploy de funciones: keine.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (813).
- Quedó pendiente o sin probar: die Punkte «zu prüfen» in ESTADO.md (Modell-Secrets des Motors, Controlling-Fragen, Satz zu `L3.MUS.1` im Projektstartvermerk, System-Autor der Projektakte).
- Riesgos o decisiones que necesitan a Gari: keine.

### 2026-12-07 · Chat am Desktop ohne Kopfzeile: Avatar ganz oben, Name darunter · Claude
- Qué cambió y por qué: Gari (07.12., 00:56, mit Bild): «el avatar tiene que ir más arriba, quita la columna que solo se ocupa para el nombre de Agnes (que es mucho desperdicio de espacio) y pon el nombre del avatar abajo del avatar, así como se ve en el cel y en la foto de Dot».
  - Das große Chat-Panel am Schreibtisch hat keine Kopfzeile mehr. Der Avatar steht ganz oben mittig, sein Name darunter (dieselbe Pille wie am Telefon); beim Scrollen bleibt beides oben.
  - Griff zum Verschieben und «–» schweben klein in den oberen Ecken und funktionieren wie vorher. Der Name im Kopf bleibt nur für Vorleser.
  - Im schmalen Stapel rechts (wenn ein anderes Panel groß ist) bleibt der Kopf des Chats wie bei den übrigen Panels; darüber nur der Avatar.
  - Behoben: Seit dem Avatar über dem Chat (#306) reichte sein Schleier 40 px über den Rand; der Verlauf war dadurch breiter als das Panel und der Chat zeigte unten einen seitlichen Rollbalken (in Garis Bild zu sehen). Jetzt nicht mehr.
- Archivos: `app/office-avatar.css` (`?v=16`), `app/dashboard.js` (`?v=office48`, nur der Kommentar), `app/index.html`; Tests `tests/office-avatar.test.mjs`, `tests/browser/office-avatar.chromium.mjs`, Fassungen.
- Base de datos: keine. Deploy de funciones: keine.
- Cómo se probó: node grün; Chromium Avatar grün (ganz oben ≤ 16 px, Name darunter, kein seitliches Scrollen, «–» und Griff sichtbar); «–» minimiert weiterhin; Bilder mit leerem und mit langem Verlauf angesehen.
- Quedó pendiente o sin probar: Garis Blick am PC.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #310

---

### 2026-12-07 · Codes erklärt und verlinkt: Tabelle «Alle Codes», Codes in Karten und Listen · Claude
- Qué cambió y por qué: Gari (06.12., 23:39, Punkt 6 und aus Punkt 9): «ponemos el link en las tarjetas? … no encuentro todo el significado de todos los codierung, hay alguna tabla que los muestre todos? … tiene que tener estructura clara, ahorrar trabajo y no repetir todo mil veces» und in den Listen «ocupo saber qué significa».
  - Eine Stelle für alle Codes: in der Anleitung zum Planner LPH 3 die Tabelle «Alle Codes auf einen Blick» (`#alle-codes`): je Arbeitsergebnis (32) seine Stände und die Karte, die jeden Stand erzeugt; L3.PLA; je Abgabe A1–A7 ihre Schritte (PRF, AUS, ABS) mit Karte. Dazu «Kürzel und Nummern in den Listen»: Disziplinen, Zuständigkeit der Schnittstellenmatrix, Planarten, die Nummern (Nr 3, E-03, TWP-02, Runde, Index). Die übrigen Kürzel (M00–M11, P-…, Bausteine, H/R/V/E) verweisen auf ihre Tabellen, nichts doppelt.
  - Gebaut, nicht abgeschrieben: alles aus `app/data/muster-planner-lph3-v0.3.json` und `projektdokumente-kern.js` (`scripts/muster-lph3/build_anleitung.mjs`); ändert sich die Bibliothek, baut der Befehl Tabelle und Codes neu, der Test prüft es.
  - `shared/codes-lph3.js` (gebaut): Bedeutung und Anker jedes Codes. Karte, Prüfpunkt (auch gestrichene), Ergebnis, Abgabe; unbekannte Codes bleiben Text.
  - Karten (Detail im Planner und im Muster): «Codes in dieser Karte» – jeder Code aus Titel, Ergebnis, Einordnung, Notizen und Checkliste mit Bedeutung und Link (z. B. L3.KLA.1 → «L3.BTK.1 Karte «Aufbauvorgaben für die Bauphysik festlegen»»), dazu «Alle Codes erklärt ›».
  - Listen: die Codes auf den Karten und in den Untertiteln der Texte sind Links mit der Bedeutung als Titel (Zeigen) und öffnen die Erklärung in einem neuen Tab.
  - Muster-Planner: in der Leiste neben «Anleitung» der Link «Codes».
- Archivos: `scripts/muster-lph3/build_anleitung.mjs`, `scripts/muster-lph3/anleitung/de.mjs`, `planner-lph3-hilfe.html` und `shared/codes-lph3.js` (beide gebaut), `app/task-detail.js` (`?v=office7`), `app/task-detail.css` (`?v=7`), `app/work.js` (`?v=office83`), `app/index.html`, `projektdokumente.js` (`?v=office29`), `projektdokumente.css` (`?v=office22`), `projektdokumente.html`; Tests `tests/planner-lph3-anleitung.test.mjs` (drei neue), `tests/browser/office-musterplanner.chromium.mjs`, `tests/browser/office-listen-excel.chromium.mjs`, Fassungen.
- Base de datos: keine. Deploy de funciones: keine.
- Cómo se probó: node grün; Chromium Muster-Planner, Listen, Projektdokumente, Mustermappe, Projektstart-Texte, Phasenwechsel grün; Bilder der Tabelle und einer Karte angesehen. Ein Test prüft, dass jeder Code in Karten, Listen, Vorlagen und Texten eine Bedeutung und einen Anker hat.
- Quedó pendiente o sin probar: Garis Blick.
- Riesgos o decisiones que necesitan a Gari: Der Projektstartvermerk nennt bei P-MUS noch die frühere Karte «L3.MUS.1» («Bei „nein“ entfällt L3.MUS.1.»); in der Bibliothek entfallen bei «nein» die Prüfpunkte zu Mustern in den Themenpaketen. Vorschlag: den Satz an die Bibliothek angleichen. Bis dahin ist der Code im Test als bekannt vermerkt.
- PR: #309

---

### 2026-12-07 · Listen: angelegte Listen als Zeilen · Claude
- Qué cambió y por qué: Gari (06.12., Punkt 9): die schon angelegten Listen nicht als Karten, sondern als Zeile, die man anklickt und die Liste sieht.
  - Unter «Listen» stehen oben «Im Projekt · N»: je angelegte Liste eine Zeile mit Name, Code, Stand (z. B. «3 Punkte · 3 offen …»), Termin im Ablauf, KI-Vorschlägen und «Excel». Ein Klick irgendwo auf die Zeile öffnet die Liste.
  - Darunter, in den Gruppen der Bürovorlage, die noch nicht angelegten als Karten mit «Anlegen».
  - Der Hinweis «Der Briefkopf des Büros fehlt noch» unter «Ausgabe» ist ersetzt: Listen tragen als PDF und Excel den Briefkopf und das Datum des Stands.
- Archivos: `projektdokumente.js`, `projektdokumente.css` (in derselben Fassung wie oben); `tests/browser/office-mustermappe.chromium.mjs` (öffnet die Entscheidungsliste über ihre Zeile), `tests/browser/office-listen-excel.chromium.mjs`.
- Base de datos: keine. Deploy de funciones: keine.
- Cómo se probó: wie oben; Bild der Übersicht angesehen.
- Quedó pendiente o sin probar: Garis Blick. Die Texte (Projektstartvermerk, Kick-off) und Entscheidungsvorlagen bleiben Karten.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #309

---

### 2026-12-07 · Muster-Planner als eigenes Werkzeug · Claude
- Qué cambió y por qué: Gari (06.12., 23:39, Punkt 7): «El Muster-Planner lo tienes adentro del Tool de Terminplan, ¿no debería ser su propio Tool?»
  - Unter Werkzeuge steht jetzt die Karte «Muster-Planner» (gleich nach Terminplan, mit dem Symbol des Planner-Boards): die Musteraufgaben der LPH 3 je Abgabe, mit Prüfpunkten, Codes und Anleitung; Fassung und Umfang stehen auf der Karte.
  - In der Bibliothek der Terminpläne sind die Karte «Muster-Planner LPH 3» und der Link «Muster-Planner ansehen» am Muster LPH 3 weg (nichts doppelt).
  - Im Muster führt «‹ Werkzeuge» zurück (vorher «‹ Terminpläne»); «Anleitung» bleibt daneben.
  - Die Karte lädt die App wie bisher über `muster-planner.html` neu: in der iPhone-App fängt die Tab-Leiste einen reinen #-Wechsel ab.
- Archivos: `app/shell.js` (`?v=office78`, Karte und Symbol `NAV_ICONS.planner`), `app/office-projects.js` (`?v=office68`), `app/work.js` (`?v=office82`), `app/index.html`; Tests angepasst: `tests/office-werkzeug.test.mjs`, `tests/browser/office-werkzeug.chromium.mjs` (die Anleitung öffnet jetzt aus der Leiste des Musters im Rahmen), `tests/planner-lph3-anleitung.test.mjs`, `tests/office-musterplanner-lph3.test.cjs`, `tests/office-lph3-musterplanner.test.cjs` und die Fassungen.
- Base de datos: keine. Deploy de funciones: keine.
- Cómo se probó: node 803 grün; Chromium Werkzeuge (3), Muster-Planner (5), Planner-Board grün; Bild der Werkzeuge und des Musters angesehen.
- Quedó pendiente o sin probar: Garis Blick.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #308

---

### 2026-12-07 · Listen wie Excel: Rückgängig, Zeilen löschen, Spalten, PDF mit Briefkopf und Stände · Claude
- Qué cambió y por qué: Gari (06.12., 23:39, Punkt 9): In einer Liste gab es kein Rückgängig (weder Knopf noch Strg+Z), keine Möglichkeit, Zeilen zu löschen, und die Spaltenköpfe ließen sich weder anpassen noch entfernen («quizá deba funcionar más como Excel»). Dazu die Fragen nach PDF, Briefkopf, Datum der Ausgabe und festgehaltenen Ständen (zu jeder Abgabe geht eine Planliste hinaus).
  - Rückgängig und Wiederholen: Knöpfe ↶ ↷ neben «+ Zeile», Strg/⌘+Z, Strg+Umschalt+Z, Strg+Y. Ein Schritt ist das, was ein Klick oder eine Eingabe auslöst: eine Zelle, eine Änderung in den Details, eine neue Zeile, ein Löschen (mit allen Verweisen), eine Spaltenänderung. Bis zu 100 Schritte; gilt für die offene Liste (eine andere Liste oder ein anderes Projekt beginnt von vorn). In einem Feld, in dem man schon tippt, gilt das Rückgängig des Felds.
  - Löschen: in der Auswahlleiste («Löschen», eine oder mehrere Zeilen) und wie bisher in den Details, mit Rückfrage. Rückgängig holt die Zeile mit Nummer, Kennung und Inhalt zurück und stellt die Verweise wieder her (Klärungspunkt ↔ Entscheidung, Punkte einer Vorlage). Der Verlauf behält das Löschen.
  - Spalten wie in Excel: ⋯ im Kopf → «Umbenennen …», «Name der Vorlage», «Breite zurücksetzen», «Ausblenden» (nicht für «Nr»); am rechten Rand des Kopfs die Breite ziehen (Doppelklick: zurück). Ausgeblendete Spalten stehen unter der Tabelle zum Einblenden. Gespeichert in der Liste des Projekts (alle sehen dasselbe), gilt für Excel und PDF. Löschen einer Spalte gibt es bewusst nicht: die Spalten sind die der Bürovorlage, die Werte gehen nicht verloren.
  - «PDF»: druckt die sichtbare Ansicht (Filter, Spalten) mit dem Briefkopf «Titus Bernhard Architekten BDA», Datum («Stand vom») und Bezeichnung (z. B. «Ausgabe 03»), A4 quer, «Seite x von y». Auf Wunsch («Als Stand festhalten», vorbelegt) wird der Stand in `office_projektdokument_staende` festgehalten (ohne Zeile: der Stand der ganzen Liste, Schema `liste-v1`).
  - «Stände»: die festgehaltenen Stände der Liste, je als Blatt zum Ansehen und wieder als PDF oder Excel. Ein Stand ändert sich nicht.
  - Excel: Kopfzeile mit dem Büro links und Titel · Stand rechts, Fußzeile mit dem Projekt und «Seite x von y»; umbenannte Spalten mit ihrem Namen. Excel behält alle Spalten der Vorlage, das PDF druckt die sichtbaren.
- Archivos: `projektdokumente.js` (`?v=office28`), `projektdokumente.css` (`?v=office21`), `projektdokumente-export.js` (`?v=office4`, Kopf- und Fußzeile nur wenn `kopfzeile` gesetzt: der Kostenvergleich bleibt wie er ist), `projektdokumente.html`, `kostenvergleich.html` (nur die Fassung des Exporters); Tests neu `tests/office-listen-excel.test.mjs`, `tests/browser/office-listen-excel.chromium.mjs`, `tests/sql/office-listen-nummer-zurueck-acceptance.sql` (in `.github/workflows/verify.yml`); angepasst `tests/browser/fixtures/fake-supabase-dokumente.js` (`.is()`, gelöschte Nummer zurück) und die Fassungen in vier Tests.
- Base de datos: migración `20261207010000_office_listen_nummer_zurueck.sql` — `private.office_projektdokument_zeile_vorher()` lässt eine angegebene Nummer nur stehen, wenn das Dokument sie schon hatte, ihre Zeile gelöscht ist (Verlauf «geloescht») und sie frei ist; sonst wie bisher die nächste. Der Rest der Funktion ist Zeichen für Zeichen der von v1 (Test). Aplicada en Supabase: sí, 07.12.2026 nach dem Merge über MCP `apply_migration` (registriert als Version `20261206233632`; vorher geprüft: die Funktion in Produktion war unverändert v1); Abnahme in Produktion in einer zurückgerollten Transaktion grün (gleiche Prüfung wie `tests/sql/office-listen-nummer-zurueck-acceptance.sql`), danach keine Testdaten und keine offene Transaktion.
- Deploy de funciones: ninguno.
- Cómo se probó: node 810 grün; Chromium neu (Rückgängig, Strg+Z, Löschen und Zurückholen mit Nummer und Kennung, Spalten umbenennen/ausblenden/Breite, PDF mit Stand, Stände, Excel mit Kopfzeile) grün; Projektdokumente (13), Mustermappe (12), Wissen (12), Projektstart-Texte (4), Kostenvergleich (6), Zahlen grün; PDF über Chromium auf A4 quer angesehen.
- Quedó pendiente o sin probar: Garis Blick. Aus Punkt 9 noch offen: angelegte Listen als Zeilen statt Karten; der Assistent im Gespräch statt «KI fragen» (braucht Vorschläge zum Ändern und Löschen von Zeilen in der Engine, zuerst in Window).
- Riesgos o decisiones que necesitan a Gari: Spalten gelten für alle im Projekt (nicht je Person); ob das PDF statt der sichtbaren Spalten immer alle drucken soll.
- PR: #307

---

### 2026-12-06 · Avatar mittig über dem Chat, auch am Desktop · Claude
- Qué cambió y por qué: Gari (23:39, Punkt 1): «el avatar debe salir en el medio, tipo como en GPT (Dot) y no al lado tan pequeño, ni adentro de la pestaña del chat sino encima».
  - Am Desktop stand der Avatar mit 40 px im Kopf des Chat-Panels. Jetzt schwebt er wie am Telefon mittig über dem Chat, 72 px, und bleibt beim Scrollen oben stehen; der Verlauf läuft darunter durch.
  - Der Name steht am Desktop nur im Kopf des Panels (nicht doppelt), am Telefon wie bisher unter dem Avatar.
  - Antippen öffnet weiterhin «Mein Assistent».
- Archivos: `app/dashboard.js` (`?v=office47`, kein Avatar mehr im Kopf), `app/office-avatar.css` (`?v=15`), `app/office-avatar.js` (`?v=18`, nur der Kommentar), `app/index.html`; Tests `tests/office-avatar.test.mjs`, `tests/browser/office-avatar.chromium.mjs`, `tests/browser/office-avatar-3d.chromium.mjs` (Ort, 72 px, mittig).
- Base de datos: keine. Deploy de funciones: keine.
- Cómo se probó: node 803 grün; Chromium Avatar und Avatar 3D (25) grün; Bild am Desktop, auch gescrollt.
- Quedó pendiente o sin probar: Garis Blick am PC.
- Riesgos o decisiones que necesitan a Gari: ob am Desktop auch der Name unter dem Avatar stehen soll (wie bei Dot); dann stünde er doppelt, im Kopf des Panels und darunter.
- PR: #306

---

### 2026-12-06 · Feinschliff: Karten «Aufgaben», kleiner Kalender, rote Linie für heute, Soll-Termine abschaltbar · Claude
- Qué cambió y por qué: Gari (23:39), Punkte 8, 2, 4 und 5.
  - Die Karten in «Aufgaben» haben keinen farbigen Streifen links mehr; sie sehen aus wie die Karten im Planner («como una sombra»). Die Bänder ebenso.
  - Kleiner Kalender am Schreibtisch: Der Kreis liegt nur um die Zahl, die Punkte der Termine darunter. Vorher war der ganze Knopf der Kreis, und die Zahl saß über der Mitte. Heute hat einen feinen roten Ring.
  - Terminplan: Die rote Linie für heute fehlte, weil heute Sonntag war und die Wochenenden ausgeblendet sind. Jetzt steht sie dann zwischen Freitag und Montag, auch im Druck.
  - Terminplan: Die gestrichelten Linien sind die Soll-Termine des Basisplans. Sie lassen sich im Menü «•••» abschalten («Soll-Termine anzeigen (gestrichelt)»). Die Wahl bleibt im Browser; der Schalter in der Auswertung ist derselbe.
- Archivos: `app/kalender-aufgaben.css` (`?v=3`), `app/app.js` (`?v=office86`), `app/office.css` (`?v=office53`), `app/index.html`, `terminplan.html`, `terminplan-features.js` (`?v=office3`); Test neu `tests/browser/office-terminplan-heute-soll.chromium.mjs`; im Aufgaben-Test wird nur geprüft, was an Daten mitgeht (fehlende Felder bleiben in der Datenbank unberührt).
- Base de datos: keine. Deploy de funciones: keine.
- Cómo se probó: node 803 grün; Chromium Terminplan (Sonntag, Linie an der Kante zum Montag, Soll-Termine aus und nach dem Neuladen noch aus) und Aufgaben grün; Bilder vom kleinen Kalender (Kreis 25 × 25, Zahl mittig) und vom Monat.
- Quedó pendiente o sin probar: nichts.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #305

---

### 2026-12-06 · Kalender «Aufgaben»: Band höchstens vier Bahnen · Claude
- Qué cambió y por qué: Wer viele mehrtägige Aufgaben in einer Woche hat (Terminplan-Phasen), hätte sonst viele Bänder über den Tagen; die Tage rutschen nach unten, am Telefon weit. Jetzt höchstens vier Bahnen, der Rest hinter «＋ n weitere mehrtägige Aufgaben» (aufklappbar, «Weniger zeigen»).
- Archivos: `app/app.js` (`?v=office85`), `app/kalender-aufgaben.css` (`?v=2`), `app/index.html`, `docs/OFFICE-AUFGABEN-WOCHE.md`; Tests `tests/browser/office-aufgaben-woche.chromium.mjs` (fünf mehrtägige Aufgaben), Versionen in den übrigen Tests.
- Base de datos: keine. Deploy de funciones: keine.
- Cómo se probó: node 803 grün; Chromium Aufgaben (PC und Telefon) grün; Bild am PC.
- Quedó pendiente o sin probar: Garis Blick mit seinen echten Aufgaben.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #304

---

### 2026-12-06 · Kalender «Aufgaben» (meine Woche über alle Projekte) und Kontaktzeiten je Person · Claude
- Qué cambió y por qué: Gari (15:01): «Puedes hacer todos estos puntos».
  - (1) Neue Ansicht «Aufgaben» im Kalender, nach dem Vorbild von Sunsama:
    - Meine Aufgaben aus allen Projekten als Woche Mo–Fr. Sa und So erscheinen nur, wenn dort etwas liegt.
    - Über jedem Tag die Last, «5 h 30 von 8 h»: Termine mit Uhrzeit plus Schätzungen.
    - Mehrtägige Aufgaben stehen als Band über ihren Tagen. Es sind dieselben Karten wie im Planner, keine Kopien; sie zählen erst, wenn man sie in einen Tag zieht.
    - Oben stehen «Überfällig» und «Ohne Tag».
    - Geplantes, das liegen blieb, steht heute («offen seit …»).
    - Ziehen (PC) oder «Tag» (auch Telefon) legt nur den eigenen Arbeitstag fest (Gari: «día de trabajo propio por persona: sí»). Beginn und Fälligkeit aus dem Terminplan bleiben.
    - Regeln: `docs/OFFICE-AUFGABEN-WOCHE.md`.
  - (2) Kontaktzeiten: Statt der festen Zeile «höchstens drei Nachrichten, werktags 7:30–19 Uhr» stellt jede Person in «Mein Assistent» selbst ein:
    - «Wann»: Tage und von–bis.
    - «Wie oft»: Selten = nur die Morgennachricht, Normal = bis drei, Öfter = bis fünf.
    - Sofort gespeichert. Der Standard bleibt wie bisher.
    - Auch per Chat («ab jetzt nur vormittags»), als Karte, gespeichert erst mit «Bestätigen».
    - Der Motor kam zuerst in Window (gari01234/minds#378, `62ff723`), dann per Sync hierher.
- Archivos:
  - Neu: `app/aufgaben-woche.js` (`?v=1`, das Modell), `app/kalender-aufgaben.css` (`?v=1`), `docs/OFFICE-AUFGABEN-WOCHE.md`.
  - Geändert: `app/app.js` (`?v=office84`: Ansicht, Speichern der Tage, Karte «Kontaktzeiten ändern»), `app/shell.js` (`?v=office77`: Knopf «Aufgaben»), `app/office-avatar.css` (`?v=14`: Gestaltung der Kontaktzeiten), `app/index.html`.
  - Sync aus Window: `app/office-personal.js` (`?v=romy10`), `app/turn-integrity.js` (`?v=romy11`), `supabase/functions/_shared/isabella-presence.mjs`, `supabase/functions/_shared/office-tools.mjs`, `supabase/functions/isabella-chat/index.ts`, beide Manifeste.
  - Tests: neu `tests/office-aufgaben-woche.test.mjs`, `tests/browser/office-aufgaben-woche.chromium.mjs`, `tests/browser/office-kontaktzeiten.chromium.mjs`. Das Test-Supabase merkt sich auf Wunsch Einfügen und Löschen einer Tabelle (`__fakeLive`) und beantwortet RPCs (`__fakeRpc`). Versionen in den übrigen Tests.
- Base de datos: Migration `20261206150000_office_arbeitstage_kontaktzeiten.sql`, nur hinzugefügt.
  - Tabelle `office_aufgaben_arbeitstage`: RLS nur eigene Zeilen; anlegen nur für sichtbare, nicht archivierte Aufgaben; kein `update`.
  - Funktion `office_assistent_kontaktzeiten_setzen`: security invoker; führt zusammen und prüft das Ganze.
  - Aplicada en Supabase: ja, nach dem Merge mit Supabase MCP, registriert als Version `20261206150105`.
  - Abnahme in Produktion, zurückgerollt, alles grün:
    - Eigene Zeilen: anlegen, sehen, löschen.
    - Abgelehnt: doppelte Zeile, `update`, archivierte Aufgabe, persönliche Aufgabe einer anderen Person, fremde `user_id`.
    - Eine andere Person sieht und löscht nichts. `anon` ist gesperrt.
    - Löschen der Aufgabe nimmt ihre Tage mit.
    - Kontaktzeiten: zusammenführen, Tage sortiert, zu kurz, zu früh, ohne Tag, Tag 8 und unbekanntes «wie oft» abgelehnt; der Rest der Einstellung unverändert; `null` stellt den Standard her.
    - Danach geprüft: 0 Zeilen, keine Kontaktzeiten gespeichert.
- Deploy de funciones: `isabella-chat`, `isabella-heartbeat`, `isabella-presence` im Office (Workflow, `profile_set_in_dashboard=true`) und dieselben in Window; beide erfolgreich.
- Cómo se probó:
  - Window: 1387 Tests grün.
  - Office: node 803 grün.
  - Chromium neu: Aufgaben (Woche, Last, Band, Ziehen, Menü, Nicht mehr planen, Häkchen, vergangene Woche, Telefon) und Kontaktzeiten (Panel, gesperrt, Chat-Karte).
  - Der Browser-Test fand einen Fehler: Speichern aus der Chat-Karte verlangte das offene Panel; in Window behoben.
  - Bilder am PC (1440 und 1100 px) und am Telefon.
- Quedó pendiente o sin probar: Garis Blick am iPhone und am PC.
- Riesgos o decisiones que necesitan a Gari:
  - 8 Stunden gelten für alle; Teilzeit wäre eine Einstellung.
  - Liegengebliebenes zählt heute mit seinem Anteil (Schätzung ÷ geplante Tage).
  - Die Reihenfolge innerhalb eines Tages ist fest.
- PR: #302

---

### 2026-12-06 · Mein Assistent: Seiten lesbar, ganze Regeln, Seiten folgen dem Namen; Avatar ohne Standbild; Planner ohne leere Buckets beim Filtern · Claude
- Qué cambió y por qué: Gari (12:15), fünf Punkte. (1) «solo sale object object»: Seiten der nächtlichen Pflege sind Objekte (`resumen`, `hechos` mit Datum und Stand); #300 zeigte sie als Text, also «[object Object]» (mein Fehler: geprüft hatte ich nur die Länge des JSON-Textes). Jetzt Zusammenfassung und Punkte mit Datum, überholte, widersprüchliche und unsichere Punkte so markiert; offen nutzt die Seite die ganze Breite. (2) «un box grande en el que pueda leer todo el texto»: Regeln der Arbeitsweise in Feldern, die mit dem Text wachsen; Enter fügt die neue Regel hinzu statt einer Zeile. (3) «¿Quieres que se renombren solas cuando cambies el nombre?» – «sí»: nach dem Speichern des Namens und beim Öffnen von «Mein Assistent» heißen die Seite über den Assistenten und die über beide wie er (bei Gari «Samantha» und «Edgar y Samantha» → «Agnes» und «Edgar y Agnes»); das spanische «y» wird vor einem i-Laut zu «e». (4) «primero me aparece por un milisegundo una imagen estática del avatar»: solange Modul und Modell laden, bleibt der Platz leer, dann blendet das 3D-Bild ein; nach 2,5 s ohne 3D zeigen Körper und Augen den Avatar, scheitert das Modell, wie bisher die Bilder. (5) Planner: «si le pico a mi nombre me aparecen todos los Buckets (la mayoría vacíos)»: mit Filter treten Buckets ohne passende Aufgabe zurück, das Ergebnis nennt, wie viele; passt nichts, steht ein Satz statt leerer Buckets.
- Archivos: Sync aus Window (gari01234/minds#377, `6846753`): `app/office-personal.js` (`?v=romy9`), `docs/sync-window-app-manifest.json`; `app/office-avatar.css` (`?v=13`), `app/office-avatar.js` (`?v=17`), `app/work.js` (`?v=office81`), `app/work-polish.css` (`?v=9`), `app/index.html`; Tests `tests/browser/office-avatar.chromium.mjs`, `tests/browser/office-avatar-3d.chromium.mjs`, `tests/browser/office-planner-karten.chromium.mjs` und die Versionen in den Unit-Tests.
- Base de datos: keine Migration. Die Umbenennung schreibt Name und `normalized_name` in die eigenen Zeilen von `isabella_entities` (RLS: nur die eigenen, nur die jüngste Seite jeder der zwei Arten). Deploy de funciones: keine.
- Cómo se probó: Window 1380 Tests grün; Office node 793 grün; Chromium: Avatar (auch Seiten als Objekte, Umbenennung, wachsende Felder), Avatar 3D (kein Standbild, Einblenden, Rückfall nach 2,5 s), Planner-Karten (leere Buckets beim Filtern), App-Start; Bilder am Telefon.
- Quedó pendiente o sin probar: Garis Blick am iPhone. Die nächtliche Pflege findet die zwei Seiten nach ihrer Art und übernimmt den Namen, den das Modell schreibt; nach der Umbenennung sieht es «Agnes».
- Riesgos o decisiones que necesitan a Gari: Wie oft und wann der Assistent von sich aus schreibt (höchstens drei am Tag, werktags 7:30–19 Uhr) steht fest im Motor; ob und wie jede Person das ändern kann, ist ein Vorschlag im Bericht.
- PR: #301

---

### 2026-12-06 · «Was … sich gemerkt hat»: der Name einer Seite öffnet sie · Claude
- Qué cambió y por qué: Gari (08:25): «solo aparecen nombres y no el contexto, ¿por qué?»; 09:24: «Hazlo». Die Liste zeigt drei Arten von Einträgen: Erinnerungen und Annahmen mit ihrem Text, Seiten (eine je Person oder Thema, aus der nächtlichen Pflege) nur mit dem Namen. Bei Gari waren alle sechs Einträge Seiten (nur lesend geprüft, nur seine). Jetzt öffnet der Name die Seite, wie der Assistent sie geschrieben hat (nur als Text), mit ihrer Art daneben: über dich, über sich (die Seite des Assistenten), Person, Thema, Beziehung. «Vergessen» bleibt neben jedem Eintrag.
- Archivos: Sync aus Window (gari01234/minds#376, `fa0c5af`): `app/office-personal.js` (`?v=romy8`), `docs/sync-window-app-manifest.json`; `app/office-avatar.css` (`?v=12`, Gestaltung der Seiten), `app/index.html`; Tests `tests/browser/office-avatar.chromium.mjs` (neu: Seiten öffnen), Versionen in `tests/office-avatar.test.mjs`, `tests/office-arbeitsweise.test.mjs`, `tests/romy-phase4-personal-ui.test.mjs`.
- Base de datos: keine. Deploy de funciones: keine.
- Cómo se probó: Window 1377 Tests grün; Office node grün, Chromium «Mein Assistent» mit synthetischen Seiten (zu, aufgeklappt, Art, Vergessen); Bild am Telefon.
- Quedó pendiente o sin probar: Garis Blick am iPhone. Die Seite des Assistenten und die der Beziehung heißen bei Gari noch «Samantha» (der frühere Name); ein neuer Name des Assistenten benennt die Seiten nicht um.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #300

---

### 2026-12-06 · Test Projektdokumente: ein fester Tag statt heute · Claude
- Qué cambió y por qué: Der Browser-Test der Projektdokumente legt eine Klärung mit Frist 05.12.2026 an und erwartet «0 überfällig». Seit dem 06.12.2026 ist die Frist vorbei; der Test schlug auch auf `main` fünfmal fehl und hielt jeden PR auf. Die Seite im Test läuft jetzt ab einem festen Tag (25.11.2026; die Zeit läuft von dort weiter, Playwright `clock.install`).
- Archivos: `tests/browser/office-projektdokumente.chromium.mjs`.
- Base de datos: keine. Deploy de funciones: keine.
- Cómo se probó: die Gruppe der Projektdokumente im CI (31 Tests) grün; auf `main` ohne die Änderung 5 Fehler.
- Quedó pendiente o sin probar: nichts.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #299

---

### 2026-12-06 · Avatar, neunte Runde: 3D für alle, neuer Standard, ein Speichern · Claude
- Qué cambió y por qué: Gari (06:48): Spitzname und «Wie soll dein Assistent dich nennen?» weg («siempre debe usar el nombre del usuario»), neue Augen (Wimpern und die «T T»-Augen der dots), «Lennon» umbenennen, gern eine Brille wie Le Corbusier, Tippen auf den Avatar öffnet den Editor, «3D-Ansicht testen» weg und 3D für alle, Standard für alle die Kugel in Filz «de color naranja» mit Brille wie auf seinem Bild, Fehler beheben; 06:52: «hay muchos botones de speichern, quizá habrá que reducirlo a solo uno»; 07:18: große Augen als Standard; 07:19: Sonnenbrillen ohne Reflexlinien. Umgesetzt: 3D für alle (nur `minds-avatar-3d = '0'` schaltet ab), Standard Kugel/Filz/Koralle/rund/groß, ein «Speichern» am Ende des Panels (Name, Aussehen, Regeln), nur der Name des Assistenten (das Office speichert `{name}`), Tippen auf den Avatar öffnet «Mein Assistent», Augen «Wimpern» und «Lässig», «Rund dunkel» (`rundsonne`) statt «Lennon», Brille «Architekt», Sonnengläser ohne Glanzstreifen. Das Panel «Mein Assistent» (aus Window, ohne eigene Gestaltung der Felder) hat im Office jetzt Felder und Knöpfe wie die übrigen Formulare; vorher Browser-Standard. Fehler: die Bügel warfen einen dunklen Streifen auf die Kugel; der Flor des Filzes warf Schatten (sechs volle Schalen im Schattenpass); der Blick-Test schlug zufällig fehl, wenn das Software-Zeichnen nach dem Laden länger als 1,4 s keine Bilder lieferte (auch vorher schon); ebenso verpasste der Test des Lächelns im Editor unter Last die eine Sekunde, in der es steht (jetzt wird jeder Wechsel mitgeschrieben).
- Archivos: `app/office-avatar.js` (`?v=16`), `app/office-avatar.css` (`?v=11`), `app/index.html`, `scripts/avatar-3d/runtime.mjs`, `app/office-avatar-3d.js` (`?v=11`), `scripts/avatar-3d/README.md`, `docs/OFFICE-AVATAR.md`; Tests `tests/office-avatar.test.mjs`, `tests/office-avatar-3d.test.mjs`, `tests/browser/office-avatar.chromium.mjs`, `tests/browser/office-avatar-3d.chromium.mjs`, `tests/browser/office-nachrichten.chromium.mjs` (Fokusring in der Akzentfarbe).
- Base de datos: keine (nur lesend geprüft: niemand hatte Spitzname oder Anrede gespeichert). Deploy de funciones: keine.
- Cómo se probó: node 793 grün; Chromium: Avatar, Avatar 3D und Nachrichten grün, dazu Chat-Eingabe, App-Start und Eingabe; Bilder in iPhone-Auflösung (Standard, neue Augen, Architekt, Sonnenbrillen ohne Glanz, Panel am Telefon und am Desktop). Gemessen im Software-Zeichnen der Tests: Kugel in Filz mit Brille etwa 9 Bilder je Sekunde, Porzellan 60 (auf echten Grafikkarten kein Unterschied).
- Quedó pendiente o sin probar: Garis Urteil am iPhone. In Window gibt es Spitzname und Anrede noch (`office-personal.js` und der Motor sind Window-Dateien; das Office blendet die Felder nur aus). Die Zeilen «Wünsche aus dem Team» (nur Admin) haben weiter je ein eigenes «Speichern».
- Riesgos o decisiones que necesitan a Gari: Die Akzentfarbe folgt dem Avatar, also sind Cursor und Hauptknöpfe für alle ohne eigene Wahl jetzt koralle statt blau.
- PR: #299

---

### 2026-12-05 · Avatar, achte Runde: Augenformen und weitere Brillen (nur 3D) · Claude
- Qué cambió y por qué: Gari (21:06): «¿te animas a probar distintos tipos de ojos? ¿Y de lentes?», mit Bildschirmfotos der dots. Neues Feld `augen` (Punkte, groß, hoch, klein, müde), im Editor eine Gruppe «Augen» vor «Brille»; jede Seite um ihre eigene Mitte gestreckt (die Kugel hat die Lage in der Geometrie, die anderen Formen im Knoten), «groß» mit zweitem Glanzpunkt, «müde» zeigt halb geschlossen und schließt beim Blinzeln ganz. Brillen Pilot, Lennon und Retro aus eigener Geometrie mit den Maßen der Wayfarer; hinter dunklen Gläsern keine Augen, hinter Retro schon. Ohne 3D: bisherige Augen, Brille als Bild rechteckig (Pilot) oder rund (Lennon, Retro). Was vorher gespeichert wurde, hat Punkte.
- Archivos: `scripts/avatar-3d/runtime.mjs`, `app/office-avatar-3d.js` (`?v=10`), `app/office-avatar.js` (`?v=14`; Vorschaubilder der Formen in der Farbe des Avatars), `app/index.html`; `scripts/avatar-3d/README.md`, `docs/OFFICE-AVATAR.md`; Tests `tests/office-avatar.test.mjs`, `tests/office-avatar-3d.test.mjs`, `tests/browser/office-avatar.chromium.mjs`, `tests/browser/office-avatar-3d.chromium.mjs` (neu: große Augen mit vier Glanzpunkten, Retro, Pilot ohne Augen dahinter).
- Base de datos: keine. Deploy de funciones: keine.
- Cómo se probó: node 793 grün; Chromium Avatar 10/10, Avatar 3D 12/12; Bilder in iPhone-Auflösung (alle Augenformen, alle neuen Brillen an mehreren Formen).
- Quedó pendiente o sin probar: Garis Urteil am iPhone; Augen mit Wimpern und die Lupe der dots fehlen noch.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #298

---

### 2026-12-05 · Avatar, siebte Runde: Filz und Pompón (nur 3D) · Claude
- Qué cambió y por qué: Gari (21:06): «sí prueba el pompón. Prueba el Filz también, si no funciona lo quitamos». Pompón (nur Kugel): Fellbild aus Blender (Dots Rezept, 24 000 Fasern, 1024 px, auf 512 × 512 zugeschnitten) als Sprite, das zur Kamera schaut, in der Farbe des Avatars (Ton ×1,28, weil das weiße Fell selbst dunkler ist); der Körper schreibt nur Tiefe (zuerst), damit Augen und Zubehör davor oder dahinter liegen; an anderen Formen wird aus Pompón Filz. Filz (jede Form): MeshPhysical matt mit Sheen, Fasern aus einer kachelbaren Textur (2600 gebogene Fasern, 256², Mipmaps), dreifach projiziert, als Helligkeit und Relief; sechs Schalen Flor (3,4 % der Größe) mit geglätteten Normalen, dicht nur am Umriss. Kein Rauschen je Bildpunkt, kein Alpha zu Abdeckung (daran flimmerten Fell und Plüsch der zweiten und dritten Runde). Editor: beide nur in 3D, Pompón nur an der Kugel; ohne 3D das Bild «Filz».
- Archivos: `scripts/avatar-3d/runtime.mjs`, `app/office-avatar-3d.js` (`?v=9`), neu `app/avatar/blanca-live/pompon.webp`, `app/office-avatar.js` (`?v=12`), `app/index.html`, `scripts/avatar-3d/kugel-bilder.py` (Modus `pompon`), `scripts/avatar-3d/README.md`, `docs/OFFICE-AVATAR.md`; Tests `tests/office-avatar.test.mjs`, `tests/office-avatar-3d.test.mjs`, `tests/browser/office-avatar-3d.chromium.mjs` (neu: Pompón nur an der Kugel, Fell gelb, Wechsel zu Filz).
- Base de datos: keine. Deploy de funciones: keine.
- Cómo se probó: node 792 grün; Chromium Avatar und Avatar 3D; Bilder in iPhone-Auflösung (Pompón in fünf Farben mit Zubehör, Filz an allen Formen).
- Quedó pendiente o sin probar: Garis Urteil am iPhone, vor allem ob der Filz überzeugt (sonst nehmen wir ihn wieder heraus).
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #297

---

### 2026-12-05 · Chat-Eingabe kompakt, Akzent aus dem Avatar, Pfeil nach unten, Reaktionen mit Emojis · Claude
- Qué cambió y por qué: Gari (21:06, mit Bildschirmfotos von ChatGPT, Claude und Dot): «reducir el tamaño del Text box … hasta que uno empieza escribir aparece el botón de enviar»; die zwei Audio-Knöpfe «quizá vemos cómo juntarlos»; der Pfeil nach unten wie bei Claude; Cursor und Knöpfe in der Farbe des Avatars wie bei Dot; «otros emojis en vez de los … con letras». Eingabe: Reihenfolge + · Text · Mikrofon · Schallwelle (im Markup, damit auch die Tastatur so geht), 48 px hoch statt bis zu 108 px; Senden ersetzt die Schallwelle, sobald Text oder ein Anhang da ist oder eine Antwort läuft (`composerStand`), wie bei Claude und ChatGPT; das Mikrofon diktiert weiter. Akzent: Tokens `--m-akzent…` in `shared/minds-design-tokens.css` (je Avatarfarbe; das Zeichen darauf dunkel oder weiß nach Kontrast), `office-avatar.js` setzt `data-avatar-farbe` am Dokument; Ausnahme in AGENTS.md vermerkt. Pfeil ↓ über der Eingabe, sobald man mehr als 240 px über dem Ende liest. Reaktionen: Schnellleiste 💗 👍 👎 😂 ‼️ ✅ als Emojis des Geräts; die Schrift-Sticker mit eigenem Wert `schrift:<Ton>` im Blatt unter «Schrift»; Blatt und Anhänge auf Deutsch (waren spanisch).
- Archivos: `app/shell.js` (`?v=office76`), `app/app.js` (`?v=office83`), `app/office-avatar.js` (`?v=11`), neu `app/chat-eingabe.css` (`?v=1`), `app/office-nachrichten.css` (`?v=4`, dieselbe Eingabe in Nachrichten), `shared/minds-design-tokens.css` (`?v=5` auf allen 15 Seiten), `app/index.html`, `scripts/muster-lph3/build_anleitung.mjs`; `AGENTS.md`; Tests neu `tests/browser/office-chat-eingabe.chromium.mjs`, Versionsstände in 27 Tests.
- Base de datos: keine. Deploy de funciones: keine.
- Cómo se probó: node 791 grün; Chromium neu 4/4 (eine Zeile, Senden mit Text oder Anhang, Farben Gelb/Violett/Weiß mit Cursor, Pfeil ↓, Reaktionen und Blatt), dazu App-Start, Eingabefelder, Gespräch im Chat, Nachrichten 4/4 (gleiche Eingabe wie beim Assistenten), Avatar. Bilder in iPhone-Größe und am Rechner.
- Quedó pendiente o sin probar: Garis Urteil am iPhone (Emojis des Geräts sehen dort wie die von Apple aus). In Window (persönliche App) ist die Eingabe noch die alte; übertragen, wenn Gari will.
- Riesgos o decisiones que necesitan a Gari: ob das Gespräch wie bei Dot als Telefon oben im Chat stehen soll (dann bliebe in der Eingabe nur das Mikrofon).
- PR: #296

---

### 2026-12-05 · Avatar: die Kugel als sechste Form · Claude
- Qué cambió y por qué: Gari (19:07): «me gustaría que hicieras la esfera». Die Kugel ist aus dem Ikosaeder abgeleitet. 3D: `sphere.glb` mit `scripts/avatar-3d/kugel.py` (nur numpy): Körper eine UV-Kugel mit Radius 0,95, das Zubehör rückt um den Unterschied zur Oberfläche mit (kleine Teile starr, Augen auf die Kugel ausgerichtet, Kopfbügel glatt, Brillen, Mütze und Clip Punkt für Punkt); Größe und Höhe wie beim Ikosaeder. Bilder ohne 3D: 17 Ebenen mit Dots Rezept der v3 in Blender 4.3 (als Python-Modul installiert, `scripts/avatar-3d/kugel-bilder.py`): gleiches Licht, gleiche Kamera, Zubehör aus der Form berechnet, Filz mit echten Fasern; gerahmt nach der Regel der anderen Formen (alle Ebenen mittig, längste Seite 305,5 px). Editor: sechs Formen in einer Reihe, auf dem Telefon zwei Reihen zu drei.
- Archivos: `app/avatar/blanca-live/sphere.glb`, `app/avatar/blanca-v3/sphere-*.webp` (17), `scripts/avatar-3d/kugel.py`, `scripts/avatar-3d/kugel-bilder.py`, `scripts/avatar-3d/runtime.mjs`, `app/office-avatar-3d.js` (`?v=8`), `app/office-avatar.js` (`?v=10`), `app/office-avatar.css` (`?v=8`), `app/index.html`; `scripts/avatar-3d/README.md`, `docs/OFFICE-AVATAR.md`; Tests `tests/office-avatar.test.mjs` (102 Ebenen), `tests/office-avatar-3d.test.mjs` (sechs Modelle, Radius der Kugel), `tests/browser/office-avatar.chromium.mjs` (30 Kombinationen), `tests/browser/office-avatar-3d.chromium.mjs` (sechs Modelle, elf Vorschaubilder).
- Base de datos: keine. Deploy de funciones: keine.
- Cómo se probó: Modell und Bilder je zweimal erzeugt, byte-gleich mit dem Stand, den ich angesehen habe (Skript im Repo gegen Arbeitsfassung). Zur Probe Ikosaeder-Ebenen mit demselben Rezept gerendert: gleiches Bild wie die v3, die Rahmungsregel aus den 85 vorhandenen Ebenen abgelesen (alle fünf Formen mittig, längste Seite 305 bis 306 px). node 698 grün; Chromium Avatar 10/10 und Avatar 3D 10/10. Bilder in iPhone-Auflösung: Kugel in fünf Farben mit allem Zubehör, von vorn und von der Seite; Editor mit sechs Formen.
- Quedó pendiente o sin probar: Garis Urteil am iPhone. Filz in 3D nicht neu versucht (siehe Bericht an Gari).
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #295

---

### 2026-12-05 · Avatar, sechste Runde: Farben der dots, Sonnenbrille im Stil der Wayfarer · Claude
- Qué cambió y por qué: Gari (19:07): die Sonnenbrille «al estilo Ray-Ban» (mit Foto); «Agrega los colores de Dots y después vemos si los ajustamos». Palette Weiß und neun Töne der dots (aus seinen Bildschirmfotos abgelesen) als `farbe` im Zustand. In 3D setzt jeder Körper seine Farbe unmittelbar vor dem Zeichnen (die Materialien teilen sich alle Avatare), mit einer Grundfarbe, abgeglichen auf den Ton der Vorderseite (neun Runden, größte Abweichung 16 von 255); Kristall wird getönt. In den Bildern eine Fläche in der Farbe, auf den Körper beschnitten, unter dem weißen Körper, der sie multipliziert. Editor: Gruppe «Farbe» mit runden Feldern wie bei den dots. Sonnenbrille neu: eine Fassung für beide Gläser (ohne Naht am Steg), Trapezform, Flügel mit zwei Nieten, Nasenausschnitt, dunkelgraue Gläser; etwas größer.
- Archivos: `scripts/avatar-3d/runtime.mjs`, `app/office-avatar-3d.js` (`?v=7`), `app/office-avatar.js` (`?v=9`), `app/office-avatar.css` (`?v=7`), `app/index.html`; `scripts/avatar-3d/README.md`, `docs/OFFICE-AVATAR.md`; Tests `tests/office-avatar.test.mjs`, `tests/office-avatar-3d.test.mjs`, `tests/browser/office-avatar.chromium.mjs`, `tests/browser/office-avatar-3d.chromium.mjs` (den Sprung der «Freude» misst jetzt ein Bild bei 0,54 s, unabhängig davon, wie schnell der Rechner zeichnet).
- Base de datos: keine (der Zustand liegt in `isabella_preferences`, der Server prüft ihn nicht). Deploy de funciones: keine.
- Cómo se probó: node 698 grün; Chromium Avatar 10/10 (neu: zehn Farbfelder, multiplizierte Fläche, Speichern, Kopf des Chats) und Avatar 3D 10/10 (neu: das Modell violett, die Fläche der Bilder verborgen). Bilder in iPhone-Auflösung: zehn Farben, die Sonnenbrille auf allen fünf Formen.
- Quedó pendiente o sin probar: Garis Urteil am iPhone; Töne nachjustieren, falls nötig.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #294

---

### 2026-12-05 · Vorabzüge: Dot schlägt vor, Gari übernimmt im Chat · Claude
- Qué cambió y por qué: Gari (16:30): «Construye la bandeja así»; Dot soll Materialien recherchieren und als Vorabzug einbringen, «si yo los acepto entran los cambios … no quiero hacer tantos filtros». Neue Tabelle `office_muster_vorschlaege` (lesen nur die eigenen; niemand schreibt direkt) mit `office_muster_vorschlaege_einreichen` (prüft jeden Vorschlag, merkt sich den Stand vorher, schreibt eine feste Nachricht mit Vorschlagskarte und höchstens eine Mitteilung am Tag), `…_uebernehmen` (nur die eigene Person; nur was sich seither nicht geändert hat, sonst «überholt»; neue Produkte als Entwurf) und `…_ablehnen`. Muster-Connector: `propose_changes` und `my_proposals` (nur was der Assistent selbst geschickt hat und die Entscheidung). Chat: Art `muster_vorschlag` mit vorher und nachher, Merkmalen, Listenpreis, Begründung und Quellen (nur https als Link), Auswahl unter «Anpassen».
- Archivos: `supabase/migrations/20261205170000_office_muster_vorschlaege.sql`, `supabase/functions/office-muster-mcp/index.ts`, `supabase/functions/office-muster-mcp/office-muster.mjs`, `app/app.js` (`?v=office82`), `app/office-assistant.css` (`?v=office12`), `app/index.html`; `docs/OFFICE-MUSTER-CONNECTOR.md`; Tests `tests/office-muster-vorschlaege.test.mjs`, `tests/office-muster-mcp.test.mjs`, `tests/office-muster-abgleich.test.mjs`, `tests/sql/office-muster-vorschlaege-acceptance.sql`, `tests/browser/office-muster-vorschlaege.chromium.mjs`, Versionsstände in 15 Tests.
- Base de datos: migración `office_muster_vorschlaege` — aplicada en Supabase: sí (MCP `apply_migration`, vorher angekündigt; nur neue Tabelle, Funktionen und Policy).
- Deploy de funciones: `office-muster-mcp` (Workflow «Deploy Supabase Edge Functions» nach dem Merge).
- Cómo se probó: Abnahme-SQL erst lokal (Postgres 16 mit Attrappen), dann gegen die echte Datenbank in einer zurückgerollten Transaktion: 9 Vorschläge (5 gültig, 4 mit Grund abgelehnt), fester Text, Mitteilung, Rechte (B liest nicht, niemand schreibt direkt, C mit Startpasswort darf nicht), «überholt», Merkmale ersetzt und ergänzt, Listenpreis, neues Produkt mit Preis, neue Firma, ablehnen, archivieren; danach 0 Zeilen. node 697 grün, `deno check` des Connectors, Chromium Vorabzug 2/2 und Musterabgleich 4/4.
- Quedó pendiente o sin probar: Dot ruft die Werkzeuge erst nach dem Deploy und einem Neuverbinden des Plugins in ChatGPT auf (die Werkzeugliste lädt ChatGPT beim Verbinden). Muster-Texte (Aufgabenbibliothek) bleiben außen vor; sie liegen im Repo.
- Riesgos o decisiones que necesitan a Gari: ob Dot auch Dokumente (Datenblätter als Datei) vorschlagen soll; ob abgelaufene offene Vorabzüge nach einer Zeit verfallen.
- PR: #293

---

### 2026-12-05 · Avatar 3D, fünfte Runde: Ruhe wie die dots, Reaktionen, Wayfarer, Klick-Spange · Claude
- Qué cambió y por qué: Gari (16:30): «agrega las dos reacciones al estilo dots»; Wayfarer, neuer Clip (in Gold «parece una aureola») und weicher Schatten «quizá si lo haces tú»; der Avatar stehe «siempre en un ángulo». Ruhe nach dem Muster der dots (Kreis von 6 s für Höhe, Drehung, Neigung, Nicken; darüber eine wandernde Drehung aus 17 s und 29 s, höchstens rund 15°, Grundwinkel 0); die Augen gleichen die Drehung aus. `react('freude')` (2,3 s, über dem Boden gestaucht) beim Wählen einer Form, beim Speichern und mit «Geste testen»; `react('nicken')` (0,9 s), wenn die Antwort da ist; beides nicht bei reduzierter Bewegung. Blinzeln alle 2,8–4,2 s, zu 30 % doppelt. Wayfarer aus eigener Geometrie (D-Form, Steg nur bei Lücke), Clip als Klick-Spange mit Ausschnitt in satiniertem Gold, Glanzpunkte in den offenen Augen, weicher Studio-Verlauf auf Keramik und Marmor statt eines gebackenen Schattens (kein Blender hier; Umgebungsverdeckung bringt an konvexen Körpern wenig).
- Archivos: `scripts/avatar-3d/runtime.mjs`, `app/office-avatar-3d.js` (`?v=6`), `app/office-avatar.js` (`?v=8`), `app/index.html`; `scripts/avatar-3d/README.md` (Prüfsumme), `docs/OFFICE-AVATAR.md`, `tests/office-avatar-3d.test.mjs`, `tests/office-avatar.test.mjs`, `tests/browser/office-avatar-3d.chromium.mjs`.
- Base de datos: keine. Deploy de funciones: keine.
- Cómo se probó: node 691 grün; Chromium Avatar 3D 9/9 (neu: Nicken mit der Antwort; Freude beim Wählen, Speichern, Geste; keine Reaktion bei reduzierter Bewegung), Avatar 9/9. Die Prüfungen der Bildebenen zählen ein Blinzeln mitten in der Prüfung als offene Augen (in CI traf eine Prüfung ein Blinzeln, seit es öfter kommt). Bilder in iPhone-Auflösung: Wayfarer an allen Formen, Clip vorher/nachher, Ruhe über 26 s, Freude und Nicken Bild für Bild.
- Quedó pendiente o sin probar: Garis Urteil am iPhone (Stärke der Bewegung, Sprunghöhe); die Ruhe bleibt bei 20 Bildern je Sekunde, nur Reaktionen zeichnen mit voller Rate.
- Riesgos o decisiones que necesitan a Gari: Farben (Vorschlag im Bericht); Reaktionen auch an anderen Stellen (etwa wenn ein Vorschlag übernommen wird).
- PR: #292

---

### 2026-12-05 · Avatar 3D, vierte Runde: Kristall, kein dunkler Streifen, Perspektive, Blick · Claude
- Qué cambió y por qué: Garis Rückmeldung vom iPhone (14:29): Plüsch «tampoco funcionó … ¿se puede un cristal?»; unter den Sonnengläsern ein zweites schwarzes Volumen; hinter den Avataren noch ein dunkler Schatten («quítala»); meine Vorschläge «pruébalas». Kristall statt Plüsch (Glas mit Brechung, Dispersion, unsichtbare Studiokulisse für den Blick durchs Glas; Augen und Zubehör nicht im Glas gespiegelt). Sonnengläser aus Strahlen gegen die Kanten der Fassung (am Würfel waren sie aus Eckpunkten zu groß). Seitenlichter und Licht von unten gegen den dunklen Streifen beim Drehen; CSS-Schatten hinter dem 3D-Bild entfernt. Leichte Perspektive mit kleinem Grundwinkel. Blick: Blicksprünge in Ruhe, zur Eingabe beim Schreiben, nach oben beim Arbeiten, kurz zu dir mit der Antwort.
- Archivos: `scripts/avatar-3d/runtime.mjs`, `app/office-avatar-3d.js` (`?v=5`), `app/office-avatar.js` (`?v=7`: Blick, «Kristall»), `app/office-avatar.css` (`?v=6`), `app/index.html`; `scripts/avatar-3d/README.md`, `docs/OFFICE-AVATAR.md`; Tests `tests/office-avatar.test.mjs`, `tests/office-avatar-3d.test.mjs`, `tests/browser/office-avatar-3d.chromium.mjs` (Blick).
- Base de datos: keine. Deploy de funciones: keine.
- Cómo se probó: node 691 grün; Chromium Avatar 3D 8/8, Avatar 9/9. Bilder in iPhone-Auflösung: Kristall an allen Formen, Sonnenbrille am Würfel, gedrehte Avatare vorher/nachher.
- Quedó pendiente o sin probar: Garis Urteil am iPhone (Kristall, Perspektive); Glas kostet etwa doppelt so viel Rechenzeit wie Porzellan (ein Zwischenbild je Ansicht).
- Riesgos o decisiones que necesitan a Gari: Kristall behalten; Perspektive und Grundwinkel behalten.
- PR: #291

---

### 2026-12-05 · Avatar 3D, dritte Runde: Plüsch, runde Brille rund, Sonnenbrille, hellere Schatten · Claude
- Qué cambió y por qué: Garis Rückmeldung vom iPhone (13:33): das Fell wird zu Rauschen («el Filz lamentablemente no funciona»), die runde Brille ist an manchen Formen oval, «lentes oscuros como los de Dot», der Schatten hinter Brille und Zubehör ist «muy fuerte/oscura». Plüsch statt Fell: samtiger, geglätteter Körper und kurzer Flor nur an der Silhouette (16 Schalen, Deckung nach Blickwinkel, ohne Alpha zu Abdeckung); in 3D heißt «Filz» «Plüsch». Runde Fassungen beim Laden auf Kreise gleicher Fläche gebracht (Dots Modelle: nur am Ikosaeder rund). Sonnenbrille `sonne` nur in 3D: rechteckige Fassung mit dunklen, glänzenden Gläsern, ohne Augen dahinter; ohne 3D die rechteckige Fassung der v3. Geworfene Schatten auf 0,45.
- Archivos: `scripts/avatar-3d/runtime.mjs`, `app/office-avatar-3d.js` (neu gebaut, `?v=4`), `app/office-avatar.js` (`?v=6`: Sonnenbrille, Namen der 3D-Ansicht), `app/index.html`; `scripts/avatar-3d/README.md`, `docs/OFFICE-AVATAR.md`; Tests `tests/office-avatar.test.mjs`, `tests/office-avatar-3d.test.mjs`, `tests/browser/office-avatar-3d.chromium.mjs`.
- Base de datos: keine (der Wert `sonne` liegt wie jede Wahl in `assistant_avatar`). Deploy de funciones: keine.
- Cómo se probó: node 691 grün; Chromium Avatar 3D 7/7, Avatar 9/9. Bilder in iPhone-Auflösung (176 px, dreifach): Plüsch an allen Formen, runde Brille vorher/nachher, Sonnenbrille, Schatten vorher/nachher am gedrehten Würfel.
- Quedó pendiente o sin probar: Garis Urteil am iPhone; ob mit «sombra atrás» die Seitenfläche beim Drehen gemeint war (die blieb, wie sie ist).
- Riesgos o decisiones que necesitan a Gari: Plüsch behalten oder Material tauschen; Clip (golden wirkt er wie ein Heiligenschein); Kugel als sechste Form.
- PR: #290

---

### 2026-12-05 · Avatar 3D, zweite Runde: Fell, Marmor, schwarze Kopfhörer, kein Aufblitzen · Claude
- Qué cambió y por qué: Garis Rückmeldung von 11:58 (Filz «no funciona … como peludo», Mineral → weißer Marmor, Kopfhörer «les falta estilo … todos negro», beim Wechseln blitzen für einen Moment die alten Renderings auf, Qualität «nos vamos acercando»). Fell in dritter Fassung (bis 48 Schalen, je Zelle ein Haar mit eigener Länge, Neigung und Büschelung, weiche Spitzen, reinweiß mit Glanz), etwa eine Schale je Bildpunkt Haarlänge, damit kleine Ansichten nicht unnötig rechnen. `stone` heißt in der 3D-Ansicht «Marmor» (fast weiß, feine graue Adern, Klarlack); ohne 3D bleibt «Mineral porös», weil die Bilder der v3 das zeigen. Kopfhörer ganz schwarz in fünf Materialien (Bügel, Muscheln, Deckel, Gelenke, Polster). Beim Wechseln bleibt das letzte 3D-Bild stehen, bis das neue gezeichnet ist; die Vorschaubilder der Knöpfe kommen bei eingeschalteter 3D-Ansicht aus dem Modell (`TBA_AVATAR_3D.bild`). Ruhige Bewegung mit 20 statt 30 Bildern je Sekunde (unter einem halben Bildpunkt je Bild, sichtbar gleich, halbe Last).
- Archivos: `scripts/avatar-3d/runtime.mjs`, `app/office-avatar-3d.js` (neu gebaut, `?v=3`), `app/office-avatar.js` (`?v=5`), `app/index.html`; `scripts/avatar-3d/README.md`, `docs/OFFICE-AVATAR.md`; Tests `tests/office-avatar-3d.test.mjs`, `tests/office-avatar.test.mjs` (Versionsstand), `tests/browser/office-avatar-3d.chromium.mjs` (Wechseln ohne Aufblitzen, Vorschaubilder aus dem Modell, Marmor, Anfragen mit und ohne Editor).
- Base de datos: keine. Deploy de funciones: keine.
- Cómo se probó: node 690 grün; Chromium Avatar 3D 7/7 (WebGL 2 in Software; dazu: ohne Modul zeigen die Knöpfe die Bilder der v3), Avatar 9/9. Bilder vorher/nachher in 176 und 300 px; 48 Schalen und nach Größe gezählte nebeneinander (gleich). Zeit je Bild in Software-WebGL: Filz im Editor 4,0 → 2,2 s, im Kopf des Chats 0,64 → 0,21 s; Porzellan 0,1 s.
- Quedó pendiente o sin probar: Garis Urteil am iPhone; Filz kostet auf schwachen Geräten am meisten (dort keine Messung).
- Riesgos o decisiones que necesitan a Gari: ob die 3D-Ansicht für alle kommt; Clip golden oder schwarz.
- PR: #289

---

### 2026-12-05 · Vorschläge, die eine ältere Fassung der App nicht kennt · Claude
- Qué cambió y por qué: Bei der Probe des Musterabgleichs tippte Gari am iPhone um 09:54 «Bestätigen»; die App lief noch mit der Fassung von vorher (nicht neu geladen) und kannte die Art `muster_abgleich` nicht. Sie fiel in den allgemeinen Weg für Termine und Aufgaben und meldete «Es ist nicht klar, welcher Eintrag geändert werden soll»; geändert wurde nichts. Ab jetzt meldet `applyProposal` bei einer unbekannten Art: «Diesen Vorschlag kennt diese Fassung der App noch nicht. Lade die App neu …»; nichts wird angelegt (der allgemeine Weg hätte bei «anlegen» sonst eine Aufgabe erzeugt) und nichts gilt als erledigt. Ohne Art bleiben es Aufgaben wie bisher.
- Archivos: `app/app.js` (`?v=office81`), `app/index.html`; Test `tests/browser/office-muster-abgleich.chromium.mjs` (unbekannte Art), Versionsstände in den Tests.
- Base de datos: keine. Deploy de funciones: keine.
- Cómo se probó: node 783 grün; Chromium Musterabgleich 4/4.
- Quedó pendiente o sin probar: Gari bestätigt den Vorschlag des Musterabgleichs noch einmal mit der neuen Fassung.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #288

---

### 2026-12-05 · Avatar 3D: Zubehör schwarz, Schmuck in Gold, Fell, sauberes Weiß · Claude
- Qué cambió y por qué: Gari am iPhone: «va muy bien. Solo el Filz creo que podemos hacerlo más peludo. Y los lentes no se notan mucho, o sea los accesorios … quizá deberían ser negros. Y el arete Gold. Y no sé si es posible aumentar la calidad» (mit Bildern von Coucou als Bezug). Im Renderer: Brillen, Baskenmütze und Kopfhörer schwarz; Ring und Clip in Gold (Clip als Schmuck; schwarz las er sich als Braue); Filz mit Fell aus 32 Schalen (keine Tiefe, vor Augen und Zubehör gezeichnet, damit es sie nie verdeckt); Tonwerte «Khronos PBR Neutral» (Weiß bleibt weiß), weichere Schatten, bis zu dreifache Gerätepixel. Weil die Bilder der v3 weißes Zubehör haben, zeigen sie beim Laden nur Körper und Augen.
- Archivos: `scripts/avatar-3d/runtime.mjs`, `app/office-avatar-3d.js` (neu gebaut, `?v=2`), `app/office-avatar.js` (`?v=4`), `app/office-avatar.css` (`?v=5`), `app/index.html`; `scripts/avatar-3d/README.md`, `docs/OFFICE-AVATAR.md`; Tests `tests/office-avatar-3d.test.mjs` (neue Prüfsumme), `tests/browser/office-avatar-3d.chromium.mjs` (Laden ohne weißes Zubehör), `tests/office-avatar.test.mjs` (Versionen).
- Base de datos: keine. Deploy de funciones: keine.
- Cómo se probó: Vorher/nachher in Chromium (WebGL 2 in Software) in 176 und 72 px, Filz groß und gedreht; Augen und Brillen auf Filz sichtbar. Fell kostet höchstens rund 61 000 Dreiecke (die Körper haben 380 bis 1 916). Avatar-Tests in Chromium 15/15, node grün.
- Quedó pendiente o sin probar: echtes iPhone (Gari hat den Schalter an).
- Riesgos o decisiones que necesitan a Gari: ob 3D für alle gilt.
- PR: #287

---

### 2026-12-05 · Avatar in 3D (Dot) als Test je Gerät · Claude
- Qué cambió y por qué: Gari wollte den Avatar «de frente y con movimiento»; Dot hat dafür echte 3D-Modelle geliefert («Serie Blanca 3D»: fünf GLB aus Blender, Renderer auf Three.js in WebGL 2, Kamera auf Augenhöhe, ruhige eigene Bewegung, im Editor drehbar). Gari: «te adjunto el 3D que hizo Dot» (zuvor zum Avatar: einbauen, wenn alles geprüft ist und die Idee überzeugt). Eingebaut mit Dots Anpassung von `office-avatar.js`, aber **als Test je Gerät**: «Mein Assistent» → «Aussehen» → «3D-Ansicht testen». Ohne Schalter lädt nichts davon und alle sehen die Bilder wie bisher. Grund: Dot selbst verlangt einen Test am echten iPhone vor dem Einsatz, und im Vergleich wirkt der Würfel von vorn in Ruhe flächig, die weiße Brille ist in 40/72 px kaum zu sehen; in Bewegung gewinnt er. Gari entscheidet am iPhone.
- Archivos: `app/office-avatar-3d.js` (Renderer, gebaut aus `scripts/avatar-3d/runtime.mjs`), `app/avatar/blanca-live/*.glb`, `app/office-avatar-3d.LICENSE.txt` (Three.js, MIT), `app/office-avatar.js` (`?v=3`, Dots Anpassung plus Schalter), `app/office-avatar.css` (`?v=4`), `app/index.html`; `scripts/avatar-3d/README.md`; `docs/OFFICE-AVATAR.md`; Tests `tests/office-avatar-3d.test.mjs`, `tests/browser/office-avatar-3d.chromium.mjs` (Schritt in `verify-romy-browser.yml`), `tests/office-avatar.test.mjs` (Versionen).
- Base de datos: keine. Der Schalter liegt im Browser des Geräts; `assistant_avatar` v1 bleibt unverändert.
- Deploy de funciones: keine.
- Cómo se probó: Renderer mit three@0.180.0 und esbuild@0.25.11 nachgebaut: byte-gleich mit Dots Datei (SHA-256 im Test). Quelltext gelesen: lädt nur `./avatar/blanca-live/<form>.glb`, nichts von außen, kein eval. Modelle zerlegt: Blender-Export, je 13 Teile, keine Texturen, keine externen Verweise. Chromium mit WebGL 2 in Software: ohne Schalter keine Anfrage; mit Schalter Editor, Kopf des Chats und Telefon in 3D, drehen und zurücksetzen, nur das Modell der Form, aus und wieder an; ohne Modell oder ohne WebGL bleiben die Bilder; reduzierte Bewegung zeichnet nicht laufend. Bestehende Avatar-Tests unverändert grün. Fehler in Dots Anpassung gefunden und behoben: «Drehen» und «Blick zurücksetzen» blieben beim ersten Laden verborgen (Selektor `[data-avatar-3d-control]` statt `[data-avatar3d-control]`).
- Quedó pendiente o sin probar: echtes iPhone (Safari, Akku, Wärme), Ansicht in hell/dunkel am Gerät. Die Blender-Dateien bleiben in Dots Paket.
- Riesgos o decisiones que necesitan a Gari: ob die 3D-Ansicht für alle die Bilder ersetzt, so oder nach einer Überarbeitung durch Dot (perspektivische Kamera mit leichtem Winkel in Ruhe, mehr Kontrast an Brille und Kanten).
- PR: #286

---

### 2026-12-05 · Musterabgleich: neue Fassungen der Aufgabenbibliothek als Vorschlag an die Projektleitung · Claude
- Qué cambió y por qué: Gari: «habrá que ver si hay una forma de que con nueva info esto se actualice solo … ¿no sería esto algo que podría/debería de encargarse Samantha?» und «Sí construye este aviso de puntos desactualizados». Jede Nacht vergleicht `office-muster-abgleich` ohne KI die offenen Bibliothekskarten aktiver Projekte mit der Bibliothek, wie das Office sie ausliefert (GitHub Pages; ohne sie kein Lauf, nie eine ältere Fassung). Findet sie einen Prüfpunkt mit gleichem Code und neuer Fassung, schreibt die Datenbank der Projektleitung eine Nachricht des Assistenten mit «Vorschlag prüfen» (vorher und nachher je Karte, «abgehakt, bleibt abgehakt») und eine Mitteilung. Bestätigen ersetzt nur den Text, nur wo noch genau der alte steht; Häkchen, Reihenfolge und eigene Punkte bleiben. «Anpassen» lässt Punkte abwählen, «Abbrechen» lehnt ab; abgelehnt kommt derselbe Vorschlag nicht wieder. Wichtiger Befund beim Bauen: bis v0.3.5 hat die Bibliothek Codes auch an andere Punkte weitergegeben (z. B. L3.TRE.1-08); ein neuer Text mit stehendem Häkchen hätte dort Ungeprüftes als erledigt gezeigt. Darum schlägt der Abgleich nur vor, wenn alter und neuer Text mindestens die Hälfte der Wörter teilen (gemessen an allen Änderungen seit v0.3.3); anders belegte Codes werden nur gezählt. Neue Regel 8 der Bibliothek: Codes bleiben beim Punkt.
- Archivos: `supabase/migrations/20261205090000_office_muster_abgleich.sql`, `supabase/functions/office-muster-abgleich/index.ts`, `supabase/functions/_office/muster-abgleich.mjs`, `supabase/config.toml`; `app/app.js` (`?v=office80`), `app/work.js` (`?v=office80`), `app/office-assistant.css` (`?v=office11`), `app/index.html`; `docs/OFFICE-MUSTERABGLEICH.md`, `docs/LPH3-AUFGABENBIBLIOTHEK-v0.3.md` (Regel 8); Tests `tests/office-muster-abgleich.test.mjs`, `tests/sql/office-muster-abgleich-acceptance.sql` (Schritt in `verify.yml`), `tests/browser/office-muster-abgleich.chromium.mjs` (Schritt in `verify-romy-browser.yml`), Versionsstände in den bestehenden Tests.
- Base de datos: migración `20261205090000_office_muster_abgleich` (Tabelle `office_muster_abgleich`, nur Lesen fürs Team; `office_muster_uebernehmen`, `office_muster_ablehnen` für die Projektleitung; `office_muster_abgleich_schreiben` nur für den Dienst; Geheimnis in der Datenbank erzeugt; Job `office_muster_abgleich_v1` um 02:23 UTC) — aplicada en Supabase: sí, 05.12. über den Supabase-Connector (`apply_migration`, Name `office_muster_abgleich`), weil `apply-migration.yml` die Migrationsgeschichte nicht lesen darf (HTTP 403: dem Token fehlt «Migrations: Read-write»; steht schon auf der Liste für Montag). Geprüft: Tabelle mit RLS, Geheimnis in der Datenbank, Job aktiv, Rechte wie vorgesehen; im Security Advisor nur die beabsichtigten Hinweise zu `office_muster_uebernehmen` und `office_muster_ablehnen` (prüfen selbst, wer entscheiden darf).
- Deploy de funciones: `office-muster-abgleich` (über `deploy-functions.yml`, 05.12.). Probe und ein echter Lauf direkt danach: Bibliothek 0.3.6-draft · 2026-12-01, 46 offene Bibliothekskarten (alle Bernried), 0 Vorschläge, 0 anders belegte Codes – die Karten tragen schon die heutigen Texte (die Kennung `template_version` ist bei früheren Angleichungen nur nicht mitgezogen worden). Heute also keine Nachricht.
- Cómo se probó: `node --test` grün (779); Chromium alle 179 grün, davon 3 neu (Vorschlag, Auswahl und Abbrechen, ohne Projektleitung); SQL-Abnahme in CI (Team liest, niemand schreibt direkt, nur die Projektleitung entscheidet, Text ersetzt und Häkchen bleiben, von Hand geänderte Karte bleibt, überholt, Wechsel der Projektleitung, 30 je Nachricht). Klassifizierung an allen Änderungen der Bibliothek seit v0.3.3 nachgemessen.
- Quedó pendiente o sin probar: Den Aufbau älterer Karten an neuere Fassungen angleichen (Punkte ergänzen oder streichen) ist nicht Teil davon. Kurze, umformulierte Punkte unter vier Wörtern werden vorsichtshalber oft nicht vorgeschlagen.
- Riesgos o decisiones que necesitan a Gari: ob er den Ablauf einmal live sehen will (einen Prüfpunkt in Bernried auf den alten Text setzen und den Lauf anstoßen; sein Tippen stellt ihn wieder her). Das Token für `apply-migration.yml` braucht «Migrations: Read-write».
- PR: #284

---

### 2026-12-05 · Avatar bewegt sich ruhig; Bernried-Karte mit den neuen Prüfpunkttexten · Claude
- Qué cambió y por qué: Gari auf dem iPhone: «está siempre como en un ángulo mirando hacia abajo, estaría mejor de frente y con movimiento». Bewegung: der schwebende Avatar auf dem Telefon schwebt jetzt ruhig auf und ab, mit einer kleinen Neigung (7 s); mit reduzierter Bewegung steht er still, der Name bewegt sich nie. Die Ansicht von vorn braucht neue Renderings von Dot (siehe `docs/OFFICE-AVATAR.md`). Bernried: Gari hat die Aktualisierung freigegeben («Sí, actualízalo»).
- Archivos: `app/office-avatar.css` (`?v=3`), `app/index.html`; Tests `office-avatar.test.mjs`, `tests/browser/office-avatar.chromium.mjs`; `docs/OFFICE-AVATAR.md`.
- Base de datos: keine Migration. Daten: in Bernried (2401) haben bei der offenen Karte «Fachplanerbedarf klären und Beauftragung fachlich unterstützen» die Prüfpunkte L3.FPB.1-02 und -03 die neuen Texte der Bibliothek. Häkchen, Reihenfolge und die übrigen Punkte sind unverändert; geändert wurde nur, wo noch genau der alte Text stand.
- Deploy de funciones: keine.
- Cómo se probó: `node --test` grün; Chromium: Bewegung auf dem Telefon an, mit reduzierter Bewegung aus, Name still; die Lage des Kopfes in Ruhe unverändert (oben, mittig, 72 px).
- Quedó pendiente o sin probar: Renderings von vorn (Dot).
- Riesgos o decisiones que necesitan a Gari: ob der Abgleich laufender Projektkarten mit der Bibliothek gebaut wird (Vorschlag an Gari).
- PR: #283

---

### 2026-12-05 · Avatar schwebt über dem Chat; größere Schrift im Chat · Claude
- Qué cambió y por qué: Gari auf dem iPhone: «aparece solo si subí hasta arriba de la conversación. Debería de aparecer flotando en medio siempre. Y obvio sin el fondo gris», mit einem Bildschirmfoto von Dots App zum Vergleich; dazu: «el tamaño de las letras también es más chico … si lo comparo también con Claude». Auf dem Telefon schwebt der Avatar jetzt mittig über dem Chat (72 px, Name in einer Kapsel darunter). Er bleibt beim Scrollen stehen, und der Verlauf blendet darunter weich aus. Die graue Kachel ist überall weg; ein weicher Schatten hält den weißen Körper lesbar. Der Chattext war 14 px; jetzt 16 px am Desktop und 17 px auf dem Telefon, Eingabefeld ebenso (wie iOS). In Window dieselbe Schrift (gari01234/minds#375).
- Archivos: `app/office-avatar.css` und `.js` (`?v=2`), `app/minds-unified-surface.css` (`?v=3`), `app/index.html`; Tests `office-avatar.test.mjs`, `tests/browser/office-avatar.chromium.mjs`; `docs/OFFICE-AVATAR.md`.
- Base de datos: keine. Deploy de funciones: keine.
- Cómo se probó: `node --test` grün; Chromium im Telefonformat (390 × 760): langer Verlauf ganz unten, der Kopf steht oben bei 0, mittig, 72 px, ohne Kachel, Schrift 17 px; Desktop 40 px ohne Kachel, Schrift 16 px; die übrigen Chat-Tests (Live, Stimme, Vorschläge, Fenster, Eingabe) grün.
- Quedó pendiente o sin probar: Garis iPhone (Sicherheitszone oben).
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #282

---

### 2026-12-05 · Avatar des Assistenten (Serie Blanca v3) · Claude
- Qué cambió y por qué: Gari hat mit Dot einen Avatar für den Assistenten entworfen («Avatarstudio · Serie Blanca v3», HTML-Studie und Referenzblatt) und ihn am 05.12. zum Einbau freigegeben («sí lo hagas, siempre que hayas comprobado y aprobado todo»). Fünf weiße Körper in fünf Oberflächen, nur die Augen schwarz; Brille, Baskenmütze oder Kopfhörer, Ring und Clip. Im Chat steht er in 40 px vor dem Namen des Assistenten (Desktop: Kopf des Chat-Panels; Telefon: Zeile über dem Chat). In «Mein Assistent» gibt es nach dem Namen den Abschnitt «Aussehen». Er blinzelt selten, ein Lächeln gibt es nur mit «Geste testen»; mit reduzierter Bewegung steht er still. Gespeichert wird pro Person in `isabella_preferences` (`assistant_avatar`). Standard für alle, die nichts gewählt haben: Würfel in Porzellan mit rechteckiger Brille. Beschreibung: `docs/OFFICE-AVATAR.md`.
- Archivos: `app/avatar/blanca-v3/` (85 WebP-Ebenen aus der Studie), `app/office-avatar.js`, `app/office-avatar.css` (neu), `app/dashboard.js` (Platzhalter im Chat-Kopf, `?v=office46`), `app/index.html`; Sync aus Window (gari01234/minds#374): `app/office-personal.js` (`?v=romy7`, Aufruf des Editors); `.github/workflows/verify-romy-browser.yml`; Tests `office-avatar.test.mjs`, `tests/browser/office-avatar.chromium.mjs`; `docs/OFFICE-AVATAR.md`.
- Base de datos: keine Migration; ein weiterer Schlüssel in `isabella_preferences` (eigene Zeilen, bestehende Policy). Der Motor liest ihn nicht.
- Deploy de funciones: keine (nur die Seite).
- Cómo se probó: `node --test` grün; Chromium: Standard im Chat-Kopf (40 × 40) und auf dem Telefon; alle 5 × 5 Körper und Oberflächen laden; Ring mit Brille; Monokel mit Clip und Kopfhörern (Tastatur); Baskenmütze ↔ Kopfhörer mit Hinweis; Speichern (eine Zeile, Kopf ändert sich); Neuladen vom Server; zwei Personen auf einem Gerät; Blinzeln nur ohne reduzierte Bewegung; fehlende Bilder (Avatar verschwindet, Chat geht). Lesbarkeit in 40 px auf hellem und dunklem Grund angesehen; die Kachel hat deshalb den Ton von `--m-border`.
- Quedó pendiente o sin probar: wie es auf Garis iPhone in der Window-App aussieht.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #281

---

### 2026-12-05 · Entwurfskarte: Knopf für Kalender oder Aufgabe · Claude
- Qué cambió y por qué: Gari am 03.12.: «¿por qué no me preguntó si quiero que lo agregue al calendario?»; im Prüfstand fragte Samantha danach mal ja, mal nein, egal wie die Regel lautete. Am 05.12. hat Gari den Knopf freigegeben («Botón sí»). Nennt eine Fassung des Entwurfs einen Tag, zeigt die Karte darunter selbst «In den Kalender: Fr 11.12., 10:00» (mit Uhrzeit oder Zeitspanne; ohne Uhrzeit ganztägig), bei «bis …»/«hasta …» «Als Aufgabe: bis …». Ein Tippen trägt ein (Titel aus dem Betreff, Notiz mit der Stelle im Entwurf), «Rückgängig» nimmt es zurück. Erkannt werden deutsche und spanische Angaben («Freitag um 10 Uhr», «am 12.12. von 14 bis 15:30 Uhr», «morgen 9:00», «el viernes a las 10», «bis 15. Dezember»); nicht: Öffnungszeiten («Montag bis Freitag»), Vergangenes, Tageszeiten («Guten Morgen», «por la mañana»), bloße Zahlen. Höchstens zwei Knöpfe je Fassung; der Knopf zeigt immer das ausgerechnete Datum. Im Motor steht statt der Frage nur noch, dass die App den Knopf zeigt.
- Archivos: `app/termin-erkennen.js` (neu), `app/entwurf-karte.js` und `.css` (`?v=2`), `app/app.js` (`entwurfEintrag`, `entwurfEintragen`, `entwurfZuruecknehmen`; `?v=office79`), `app/work.js` (Zeit der Nachricht an die Karte; `?v=office79`), `app/index.html`; Sync aus Window (gari01234/minds#373): `supabase/functions/_shared/office-tools.mjs`; Tests `office-termin-erkennen.test.mjs`, `tests/browser/office-entwurf-kalender.chromium.mjs`.
- Base de datos: keine Migration; Einträge sind normale Termine und Aufgaben (`metadata.source = 'entwurf'`).
- Deploy de funciones: `isabella-chat` (neue Zeile in den Regeln).
- Cómo se probó: `node --test` grün; Chromium: Knopf, Eintragen, Neuzeichnen, Rückgängig mit Grabstein, Frist als Aufgabe, Fokus auf «Rückgängig».
- Quedó pendiente o sin probar: der nächste echte Entwurf mit Termin.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #280

---

### 2026-12-05 · Aufgabenbibliothek und Projektstart: Hinweise von Dot (A, B, D) · Claude
- Qué cambió y por qué: Dot hat beim Durchsehen der Muster vier Stellen gefunden; Gari hat A, B und D so freigegeben, wie Claude sie vorgeschlagen hat (C klärt er selbst mit Dot). A: L3.FPB.1-02 nennt das Brandschutzkonzept nicht mehr als Besondere Leistung eines Fachplaners; Brandschutz hat kein Leistungsbild in der HOAI (Umfang und Honorar eigens vereinbaren, Orientierung AHO-Schriftenreihe Nr. 17; besondere Brandschutznachweise nur als Besondere Leistung der Objektplanung, Anlage 10.1 LPH 2). B: L3.FPB.1-03 sagt, dass der Standsicherheitsnachweis bei GK 4 und 5 grundsätzlich geprüft wird, außer für Bauteile mit Typenprüfung. D: der Projektstartvermerk hat die neue Zeile 1.9 «Genehmigungsweg» (Bauaufsichtsbehörde, digitale Einreichung, bei Wohnungsbau Bau-Turbo § 246e BauGB mit Zustimmung der Gemeinde § 36a BauGB).
- Archivos: `app/data/muster-planner-lph3-v0.3.json` und die Kopie in `supabase/functions/office-muster-mcp/`, `planner-lph3-hilfe.html` (neu gebaut), `projektdokumente-texte.js` und die Kopie im Muster-Connector, `projektdokumente.html` (`?v=office2`), `app/work.js` (`lph3-037`), `app/index.html` (`work.js?v=office78`); Tests angepasst (neue Zeile 1.9, eigene neue Zeilen beginnen bei 1.10).
- Base de datos: keine Migration. Bestehende Projektstartvermerke gibt es noch keine. In Bernried (2401) trägt die offene Karte «Fachplanerbedarf klären …» noch den alten Prüfpunkttext; nicht angefasst (Projektdaten).
- Deploy de funciones: `office-muster-mcp` (damit Dot die neuen Texte liest).
- Cómo se probó: `node --test` grün; Browser: Projektstart-Texte, Musterplaner, Planner-Karten, Projektdokumente grün.
- Quedó pendiente o sin probar: C (Datum der Graphisoft-Richtlinie) fragt Gari bei Dot nach.
- Riesgos o decisiones que necesitan a Gari: ob die Bernried-Karte den neuen Text bekommen soll.
- PR: #279

---

### 2026-12-05 · Desktop: Pläne, Fotos, Modelle und große Dateien lesen · Claude
- Qué cambió y por qué: Gari: «que la IA lea planos, imágenes, modelos y archivos grandes del Desktop … resuélvelo todo». Ohne Docling liest jetzt das Dokumentmodell PDFs und Bilder (png, jpg, webp, gif) bis 48 MB einmal: Text wörtlich, Seite für Seite, Pläne und Fotos sachlich beschrieben; über 20 MB holt es die Datei über eine signierte URL. Die Lesefassung wird Quelltext mit ungeprüften Seitenangaben, die Claims kommen daraus. IFC: der Browser legt beim Hochladen einen Modellauszug in die Metadaten (Geschosse, Räume mit Flächen, Bauteile, Materialien; ohne Geometrie), die Engine liest nur diesen, auch bei sehr großen Modellen. HEIC wird im Browser zu JPEG, wo er das kann (Safari); DWG/PLN bekommen den Hinweis, ein PDF oder IFC daneben abzulegen. Der Connector (`read_file`) nimmt bei Bildern, Scans, Plänen mit wenig Text, Dateien über 40 MB und IFC die gespeicherte Lesefassung; Text-PDFs liest er weiter genau.
- Archivos: Sync aus Window (gari01234/minds#372, `65aac60`): `supabase/functions/_shared/work-lesefassung.mjs` (neu), `work-ingest-core.ts`, `work-source-materialize.ts`, `work-text-segments.mjs`, `app/datei-vorbereitung.js` (neu, in `APP_SHARED_FILES`); Office: `app/work.js` (Upload), `app/index.html` (`work.js?v=office77`), `supabase/functions/office-mcp/office-tools.mjs`, `index.ts`; Tests `office-mcp.test.mjs`, `romy-engine-parity.test.mjs` (104 Dateien).
- Base de datos: keine Migration. Kosten in `minds_ai_usage` mit `feature: work_source_reading`. Schalter `WORK_LESEFASSUNG=off`.
- Deploy de funciones: `isabella-work-ingest-runner`, `office-mcp`.
- Cómo se probó: Window 1372 von 1372 (neu: `work-lesefassung.test.mjs`, `datei-vorbereitung.test.mjs`), Office `node --test` grün, Deno-Check beider Funktionen sauber; IFC-Auszug mit erfundenem Modell und 69 MB synthetisch (unter 1 s).
- Quedó pendiente o sin probar: der erste echte Plan, das erste echte Foto und das erste echte IFC im Office (bisher liegen dort zwei Dateien); PDFs über 48 MB.
- Riesgos o decisiones que necesitan a Gari: PDFs über 48 MB (Docling-Server oder Teilen im Browser) – entscheidet Gari.
- PR: #278

---

### 2026-12-05 · Assistent: Kommentar nach der Entwurfskarte in der Sprache der Person · Claude
- Qué cambió y por qué: Im Samantha-Prüfstand (Window) kam der Kommentar nach der Entwurfskarte teils auf Deutsch, obwohl die Person Spanisch schreibt: «in der Sprache der Person» wurde als Sprache des Empfängers gelesen. Notiz nach der Karte, Beschreibung von `entwurf_zeigen` und `OFFICE · ENTWÜRFE` sagen jetzt: die Sprache, in der die Person schreibt. Gari, 05.12.2026: «Sí».
- Archivos: Sync aus Window (gari01234/minds#371, `b3aec83`): `supabase/functions/_shared/office-tools.mjs`, `supabase/functions/isabella-chat/index.ts` (die Notiz kommt jetzt als `ENTWURF_GEZEIGT` aus office-tools.mjs, gleicher Text), `docs/sync-window-engine-manifest.json`.
- Base de datos: keine Migration. Daten: bei «Holzdeck, außen» steht bei beiden Preisen «Zu prüfen (05.12.2026)» (die Werte passen nicht zusammen); dazu eine persönliche Aufgabe für Gari am 07.12.
- Deploy de funciones: `isabella-chat`, `office-mcp`.
- Cómo se probó: Window 1362 von 1362; Office `node --test` grün.
- Quedó pendiente o sin probar: der nächste echte Entwurf.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #277

---

### 2026-12-04 · Dot: Muster-Kostenberechnung, Aufgabenbibliothek LPH 3 und Projektstart im Muster-Connector; «Holzdeck, außen» geordnet · Claude
- Qué cambió y por qué: Gari (03.12., 17:00; 04.12., 20:10): «ábrele el Aufgabenbibliothek y el Projektstart», dazu die Kostenberechnung. Drei neue Lesewerkzeuge in `office-muster-mcp`: `cost_template` (Kostengruppen der DIN 276 mit der Vorbelegung des Büros und die Reihe des Baupreisindex; keine Beträge, nichts, was ein Projekt einträgt), `task_library` (Abgaben, Aufgaben, Prüfpunkte, Rollen, HOAI; ohne Stunden) und `project_start_templates` (Listen und die Texte Projektstartvermerk und Kick-off). Aufgabenbibliothek und Vorlagen liegen als Kopie im Ordner der Funktion; ein Test hält sie gleich mit den Dateien des Planners und der Projektdokumente.
- Archivos: `supabase/functions/office-muster-mcp/office-muster.mjs`, `index.ts`, Kopien `muster-planner-lph3.json`, `projektdokumente-vorlagen.js`, `projektdokumente-texte.js`; `tests/office-muster-mcp.test.mjs`; `docs/OFFICE-MUSTER-CONNECTOR.md`.
- Base de datos: keine Migration. Daten (Gari, 03.12., 16:46: «lo del Holzdeck sí hazlo»): beim Produkt «Holzdeck, außen» steht der Unterschied der beiden Ansätze jetzt beim jeweiligen Preis (Kommentar «Umfang: ganzer Aufbau …» bzw. «Umfang: nur das Deck …»); die Beschreibung beschreibt nur das Produkt. Beide Preise blieben Ansätze der Kostenberechnung; geändert mit Prüfung der alten Werte, nur diese drei Felder.
- Deploy de funciones: `office-muster-mcp`.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` 758 von 758; `deno check supabase/functions/office-muster-mcp/index.ts` ohne Fehler.
- Quedó pendiente o sin probar: ein Aufruf aus Dot mit Garis Anmeldung.
- Riesgos o decisiones que necesitan a Gari: ändert sich die Aufgabenbibliothek (neue Version) oder eine Vorlage, schlägt der Test an; dann Kopie erneuern und die Funktion neu ausliefern.
- PR: #276

---

### 2026-12-03 · Assistent: Entwürfe reagieren besser, Nachfrage nach Besprechungen passt zum Thema · Claude
- Qué cambió y por qué: Gari testete die Entwurfskarte mit der Antwort auf eine E-Mail. Die Anrede war «Sie», obwohl er den Empfänger im Verlauf selbst duzt (die Grußformel des anderen enthielt «Sie»); auf seine Korrektur kam nur «wäre besser gewesen» statt eines neuen Entwurfs; und der Entwurf, der einen Termin zusagte, fragte nicht nach dem Kalendereintrag (die Regel erlaubte nach der Karte «nur ein oder zwei Sätze»). Neu in `OFFICE · ENTWÜRFE`: die Anrede, die die Person selbst mit dem Empfänger nutzt; eine Korrektur am gerade gezeigten Entwurf ruft `entwurf_zeigen` im selben Turn erneut auf; legt der Text einen Termin, eine Frist oder einen Auftrag fest, endet die Antwort mit einer konkreten Frage zum Eintragen (Kalender oder Aufgabe). Die Nachfrage nach einer Besprechung nennt nur offene Punkte, die zum Thema der Besprechung passen, und rät das Thema nicht.
- Archivos: Sync aus Window (gari01234/minds#366, `bded9ca`): `supabase/functions/_shared/office-tools.mjs`, `supabase/functions/_shared/isabella-presence.mjs`, `docs/sync-window-engine-manifest.json`.
- Base de datos: keine Migration. Gari bat am 03.12.2026 um eine ausführlichere Guten-Morgen-Nachricht; sie steht als seine eigene Arbeitsweise-Regel über `office_assistent_regeln_setzen` (mit Verlauf; in «Mein Assistent» sichtbar und rückgängig zu machen).
- Deploy de funciones: `isabella-chat`, `isabella-heartbeat`, `isabella-presence`, `office-mcp`.
- Cómo se probó: Window `node --test tests/*.test.mjs` 1356 von 1356 (neue Fälle in `office-entwurf` und `presencia-como-sam`); Office `node --test tests/*.test.cjs tests/*.test.mjs` 755 von 755.
- Quedó pendiente o sin probar: das Verhalten des Modells im echten Chat (nächster Entwurf und nächste Guten-Morgen-Nachricht beobachten).
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #275

---

### 2026-12-01 · Kostenvergleich: Unter-Kostengruppen zählen nicht doppelt · Claude (Codeprüfung)
- Qué cambió y por qué: In der Verknüpfung einer Zeile mit der Kostenberechnung lassen sich eine Kostengruppe der 2. Ebene und darunter eine der 3. Ebene zugleich anhaken (etwa KG 330 und KG 331); beide Häkchen bietet die Liste an. `kobeWert` zählte dann die Summe von 331 ein zweites Mal, weil nur Positionen, nicht Unter-Kostengruppen, gegen die verknüpften Kostengruppen geprüft wurden. Folge: der Wert der Kostenberechnung in der Zeile und in der Summe war zu hoch, und die Abweichungen der Bieter zur Kostenberechnung (%) waren falsch. Jetzt fällt eine Kostengruppe weg, die unter einer ebenfalls verknüpften liegt (`R.liegtUnter`), genau wie schon die Positionen.
- Archivos: `kostenvergleich-kern.js` und seine Kopie `supabase/functions/office-kostenvergleich-ai/kostenvergleich-kern.js`, `kostenvergleich.html` (`?v=office4`), `tests/office-kostenvergleich.test.mjs`.
- Base de datos: ninguna. Gespeicherte Stände bleiben, wie sie sind; nur die Rechnung ändert sich.
- Deploy de funciones: `office-kostenvergleich-ai` am 03.12.2026 nach dem Merge ausgeliefert (Workflow «Deploy Supabase functions», Anmeldeprüfung grün); die Kopie des Kerns gibt dem Assistenten die Zahlen.
- Cómo se probó: neuer Fall im Test «Kostengruppe und Position derselben Leistung zählen einmal» (330 und 331 angehakt ergibt 70.000 € wie 330 allein, vorher 120.000 €; 300 mit 330 und 391 ergibt die Summe von 300). Der Test schlug vor der Korrektur fehl. `node --test tests/*.test.cjs tests/*.test.mjs`: 694 von 694.
- Quedó pendiente o sin probar: die Seite im Browser. Die Liste zeigt eine angehakte Unter-Kostengruppe weiterhin als angehakt; sie zählt nur nicht mehr mit.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #261 (Codeprüfung, am 03.12.2026 geprüft und gemergt)

---

### 2026-12-02 · Muster-Zugang: Projekte auch in Freitexten geschwärzt · Claude
- Qué cambió y por qué: Bei der Prüfung nach dem Deploy (#272) zeigte sich, dass eine Produktbeschreibung die Ansätze zweier Projekte mit deren Nummern vergleicht. Der Muster-Zugang verspricht «nie Projekte»; deshalb werden jetzt in allen Freitexten des Büros (Beschreibung, Merkmale, fehlende Angaben, Quelle eines Listenpreises, Angebot einer Firma, Datei- und Produktnamen) Nummern und Namen der Projekte zu «[Projekt]». Im Text eines Dokuments nur die Namen: dort sind vierstellige Zahlen meist Maße. Wörter eines Projektnamens, die zugleich Alltagswörter sind (etwa eine Farbe), bleiben.
- Archivos: `supabase/functions/office-muster-mcp/office-muster.mjs` (`projektSchwaerzer`, liest dafür nur `office_projects.number,name`), `tests/office-muster-mcp.test.mjs`, `docs/OFFICE-MUSTER-CONNECTOR.md`.
- Base de datos: ninguna.
- Deploy de funciones: `office-muster-mcp`.
- Cómo se probó: `node --test` 755 grün (neu: Schwärzen als ganze Wörter, Alltagswörter bleiben, im Dokument nur Namen); `deno check` grün.
- Quedó pendiente o sin probar: nada Neues.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: #273

---

### 2026-12-02 · Muster-Zugang nur zum Lesen für einen Assistenten außerhalb des Office · Claude
- Qué cambió y por qué: Gari (02.12.2026) will, dass Dot (OpenAI, in seinem ChatGPT) mit allem arbeiten kann, was das Büro als Muster nutzt, ohne Projekte oder Personen zu sehen: «sí haz el conector y todo lo necesario para que funcione».
  - Neuer MCP-Connector `office-muster-mcp`, nur Lesewerkzeuge: Übersicht, Produkte suchen und lesen, Dokumente lesen (Datenblatt, Anleitungen, Leistungserklärung, EPD, Zertifikat, Sicherheitsdatenblatt), Hersteller suchen und lesen, Muster-Terminpläne.
  - Nie dabei: Projekte und Verwendungen, Personen, Angebote, Ansätze und Abrechnungen, Ansprechpartner, Adresse, Telefon, E-Mail, Notizen, das Kontaktprotokoll, Angebots- und interne Preislisten-Dokumente. Jede Abfrage nennt ihre Spalten; jede Antwort entsteht aus einer festen Liste von Feldern.
  - Die Vorlage der Kostenberechnung bleibt draußen, bis mit Gari geklärt ist, was sie enthält.
  - Anmeldung wie beim Office-Connector für Claude (OAuth von Supabase, Login der Person, nur aktive Mitglieder).
- Archivos: neu `supabase/functions/office-muster-mcp/index.ts` und `office-muster.mjs`, `tests/office-muster-mcp.test.mjs`, `docs/OFFICE-MUSTER-CONNECTOR.md`; geändert `supabase/config.toml` (`verify_jwt = false`, die Funktion antwortet selbst mit 401), `.github/workflows/verify-romy-engine.yml` (Deno-Prüfung), `docs/OFFICE-CONNECTOR.md` (Verweis).
- Base de datos: ninguna.
- Deploy de funciones: `office-muster-mcp` (nach dem Merge).
- Cómo se probó: `node --test` 754 grün, neu 9 Tests mit erfundenen Zeilen, in denen alles Verbotene steht (nichts davon kommt heraus); `deno check` der neuen Funktion und von `office-mcp` grün.
- Quedó pendiente o sin probar: das Verbinden in ChatGPT macht Gari (Schritte in `docs/OFFICE-MUSTER-CONNECTOR.md`); erst dann ist die Anmeldung mit ChatGPT echt geprüft.
- Riesgos o decisiones que necesitan a Gari: ob die Vorlage der Kostenberechnung dazukommt.
- PR: #272

---

### 2026-12-01 · Herstellerkarten öffnen mit einem Klick · Claude
- Qué cambió y por qué: Gari (01.12.2026) auf die Frage, ob die Karten im Herstellerkatalog wie die Produktkarten öffnen sollen: «Sí, hazlo también».
  - Ein Klick irgendwo auf die Karte einer Firma öffnet das Firmenblatt, nicht nur der Name.
  - Links in der Karte (Telefon, E-Mail, Website, Produkte der Firma), markierter Text und Strg-, Cmd- oder Umschalt-Klick (neuer Tab) bleiben, wie sie sind.
  - Im Projekt behält ein neuer Tab das Projekt, wie ein Klick auf den Namen; dasselbe jetzt auch bei den Produktkarten (vorher öffnete Strg-Klick dort das Blatt ohne Projekt).
- Archivos: `herstellerkatalog.js` (office5), `herstellerkatalog.css` (office3), `produktbibliothek.js` (office14), Seiten und Versionsstifte; Tests `tests/office-herstellerkatalog.test.mjs`, `tests/browser/office-herstellerkatalog.chromium.mjs`.
- Base de datos: ninguna.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` 745 grün; Chromium `office-herstellerkatalog` (8, neu: Karte, Strg-Klick im Projekt bei Firma und Produkt) und `office-produktbibliothek` (8) grün.
- Quedó pendiente o sin probar: nada.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: #271

---

### 2026-12-01 · Nachrichten wie der Assistent, Dateien in Direktnachrichten, Werkzeuge mit Seitenleiste, Produktkarten · Claude
- Qué cambió y por qué: vier Wünsche von Gari (01.12.2026).
  - **Eingabefeld der Nachrichten** («tiene que ser el mismo estilo y el mismo diseño» wie im Chat mit dem Assistenten):
    - Kapsel mit «+» links und Senden rechts, dieselben Maße, Farben, Schrift und derselbe Fokus wie das Feld des Assistenten am Desktop.
    - Die Werte stehen als Tokens `--m-composer-*` in `shared/minds-design-tokens.css` (v4); der Browsertest vergleicht beide Felder Wert für Wert.
    - Platzhalter «Nachricht an <Chat> …».
  - **Dateien in jedem Chat** («que en el chat también pueda enviar documentos, como con samantha»):
    - Im Projekt-Chat wie bisher in den Desktop des Projekts.
    - In Direktnachrichten in den neuen privaten Speicher `office-chat-dateien`, Pfad `<chat>/<person>/<datei>`: lesen nur die Teilnehmenden, hochladen nur in den eigenen Ordner, kein Überschreiben und kein Löschen.
    - `office_chat_senden` nimmt in einer Direktnachricht nur eigene Dateien, die dort wirklich liegen; sonst ist die Funktion unverändert. Geöffnet wird über einen Link, der 15 Minuten gilt.
  - **Werkzeuge mit Seitenleiste** («cuando entro a los tools (a la que sea) desaparece la barra lateral»):
    - Die Werkzeugseiten öffnen in der App im Rahmen `tba-werkzeug` (Bereich `werkzeug`, `app/office-werkzeug.js`); Seitenleiste und untere Leiste bleiben, «Tools» ist markiert.
    - Am Namen des Rahmens zeigt sich eine Seite wie allein (eigenes «‹ Werkzeuge»), als Reiter von Work bleibt sie Reiter.
    - Adresse `#section=werkzeug&seite=…`: Neuladen öffnet das Werkzeug wieder, Zurück und Vorwärts funktionieren; über die Seitenleiste weg nennt die Adresse den neuen Bereich.
    - Vor dem Wechsel speichert die Seite, was aussteht (`TBA_OFFICE_TOOL`).
    - Die App und die Anmeldung laden nie im Rahmen: eine Wache als erstes Skript gibt an das Fenster ab.
    - Fremde Links aus einer Werkzeugseite öffnen in einem neuen Tab, statt das Office zu verlassen.
    - In der iPhone-App (eigene Tableiste) bleibt es beim Seitenwechsel wie bisher.
  - **Produktkarten:** Ein Klick irgendwo auf die Karte öffnet das Produktblatt, nicht nur der Name. Knöpfe und Links in der Karte, markierter Text und Strg-Klick (neuer Tab) bleiben, wie sie sind.
  - **Nebenbei:** Am Handy stehen mit «Nachrichten» sechs Symbole in einer Zeile; vorher rutschte «Tools» in eine zweite.
- Archivos:
  - Neu: `app/office-werkzeug.js`, Migration `supabase/migrations/20261201173238_office_chat_dateien_direkt.sql`, `tests/sql/office-chat-dateien-acceptance.sql`, `tests/office-werkzeug.test.mjs`, `tests/office-chat-dateien-direkt.test.mjs`, `tests/browser/office-werkzeug.chromium.mjs`.
  - Geändert: `app/office-nachrichten.js` und `.css` (v3), `shared/minds-design-tokens.css` (v4 in allen Seiten), `app/shell.js` (office75), `app/app.js` (office78), `app/office-projects.js` (office67), `app/office.css` (office52), `app/index.html` und `index.html` (Wache), Frage «im Rahmen?» in allen Werkzeugseiten (`controlling` office10, `kostenberechnung` office20, `kostenvergleich` office5, `produktbibliothek` office13 und CSS office8, `herstellerkatalog` office4, `projektdokumente` office27, `terminplan.html`), `produktbibliothek.js`/`.css` (Karte).
  - Prüfung: `.github/workflows/verify.yml` (SQL-Abnahme), `.github/workflows/verify-romy-browser.yml` (Werkzeuge im Browser); Versionsstifte in den Tests.
- Base de datos: migración `20261201173238_office_chat_dateien_direkt` (neuer Speicher, Funktion `private.office_chat_datei_darf`, zwei Regeln auf `storage.objects`, `office_chat_senden` neu mit dem Zweig für Direktnachrichten; nichts entfernt) — aplicada en Supabase: sí (01.12.2026, nach grüner Prüfung und Ankündigung an Gari, über `apply_migration`; Version 20261201173238, die Datei heißt danach). Geprüft: Speicher privat (50 MB je Datei), zwei Regeln nur für `authenticated`, Hilfsfunktion `security definer` ohne Ausführung für `anon`, `office_chat_senden` gleich der Datei (md5 des Rumpfs).
- Deploy de funciones: ninguno.
- Cómo se probó:
  - `node --test` im Office: 744 grün (neu: Werkzeuge, Dateien in Direktnachrichten, Produktkarte).
  - Chromium lokal, alle 30 Dateien grün; neu oder erweitert: `office-werkzeug` (Desktop, Rahmen-Wache, Handy), `office-nachrichten` (Dateien in Direktnachrichten, Feld wie beim Assistenten), `office-produktbibliothek` (Karte).
  - Bildschirmfotos geprüft: Werkzeug neben der Seitenleiste, Nachrichten am Desktop und am Handy.
  - SQL-Abnahme der Rechte in der Prüfung (lokales Supabase, erfundene Personen, zurückgerollt).
- Quedó pendiente o sin probar: der erste echte Versand einer Datei in einer Direktnachricht; Diktieren und Live-Sprechen gibt es weiter nur im Chat mit dem Assistenten.
- Riesgos o decisiones que necesitan a Gari: ob die Karten im Herstellerkatalog genauso öffnen sollen.
- PR: #270

---

### 2026-12-01 · Entwürfe als Karte, geschrieben vom tieferen Modell · Claude
- Qué cambió y por qué: Gari (01.12.2026) hat einen E-Mail-Entwurf des Assistenten mit dem von Claude für dieselbe Aufgabe verglichen; der von Claude war deutlich besser.
  - **Technischer Befund:** Der Turn lief auf dem schnellen Modell, in einer Runde, ohne Schreibhinweise.
  - **Garis Entscheidungen:**
    - Texte für Dritte schreibt das tiefere Modell («concuerdo totalmente»).
    - Die Unterschrift nur mit dem, was das Office schon von jeder Person weiß.
    - Eine E-Mail-Karte wie bei Claude, mit einer oder mehreren Fassungen und danach einer Erklärung.
  - **Motor** (Window gari01234/minds#365, Kopie aus `679829a`):
    - Neues Werkzeug `entwurf_zeigen` (nur Office): ein bis drei Fassungen mit Titel, Betreff und Text.
    - Regel `OFFICE · ENTWÜRFE`: Ziel klären, eine Fassung, außer es gibt eine echte Wahl, «AW:» beim Antworten, kurz, nichts, was die Person nicht sagen will, danach ein, zwei Sätze ohne Wiederholung.
    - Unterschrift mit `office_members.display_name`, ohne erfundene Angaben.
    - Greift das schnelle Modell zur Karte, läuft dieselbe Runde auf dem tieferen Modell mit mittlerem Aufwand neu (`model_route.reason: writing`, Fortschritt «… schreibt den Entwurf …»).
    - Die Karte steht in der Antwort und in `metadata.message_draft` der gespeicherten Zeile; die folgenden Turns sehen den Entwurf als Text.
  - **Seite:** `app/entwurf-karte.js` (neu) zeigt die Karte über der Erklärung, im Chat und in den Threads.
    - Reiter je Fassung, Betreff und Text.
    - «Kopieren» kopiert den Text.
    - «In Mail öffnen» öffnet eine neue Mail (mailto) mit Betreff und Text, die Adresse nur, wenn sie eine reine Adresse ist.
- Archivos: `app/entwurf-karte.js` und `app/entwurf-karte.css` (neu), `app/app.js` (office77), `app/work.js` (office76), `app/index.html`; Kopien aus Window: `supabase/functions/_shared/office-tools.mjs`, `supabase/functions/isabella-chat/index.ts`, `app/ai.js` (romy7), beide Manifeste; Test `tests/office-entwurf-karte.test.mjs` (neu), Pins in `tests/office-assistent-schreibt.test.mjs` und anderen.
- Base de datos: ninguna.
- Deploy de funciones: `isabella-chat` (mit `profile_set_in_dashboard=true`).
- Cómo se probó:
  - Window `node --test tests/*.test.mjs` (1355 grün, neu `tests/office-entwurf.test.mjs`), CI grün (auch `deno check`).
  - Office `node --test` (730 grün).
  - Chromium lokal: Karte mit zwei Fassungen im Chat, Reiterwechsel, keine Fehler; Bildschirmfoto geprüft.
- Quedó pendiente o sin probar: der erste echte Entwurf (Kosten etwa 9 US-Cent statt unter 1 Cent je Entwurf; Dauer).
- Riesgos o decisiones que necesitan a Gari: ob es feste Schreibregeln des Büros geben soll; vorerst nur die allgemeine Regel oben.
- PR: #269

---

### 2026-12-01 · Eingabefelder: Thread-Feld wächst mit, ein Fokuszeichen, Bilder mit Strg+V · Claude
- Qué cambió y por qué: Gari (01.12.2026):
  - «cuando escribo en los Threads y el mensaje es más largo que un par de oraciones el textbox no se hace más grande».
  - «en el chatbox del chat siempre que voy a escribir algo aparece un rectángulo azul».
  - «para los screenshot […] "snipping tool" […] en el textbox solo uso ctrl + v y se pega […] que eso mismo funcione también en Office».
  - **Thread-Feld:** wächst mit dem Text bis 40 % der Fensterhöhe (zwischen 120 und 320 px), dann rollt es. Vorher blieb es einzeilig (keine Höhenanpassung, `max-height:140px`).
  - **Ein Fokuszeichen:** In den Nachrichten und im Thread zeigte das Textfeld zusätzlich zum Rahmen des Feldes den globalen Fokus-Umriss (`.app textarea:focus-visible`, in den Nachrichten auch `.nn textarea:focus-visible`), also ein zweites blaues Rechteck.
    - Jetzt zeigt nur noch der Rahmen den Fokus: in den Nachrichten der Rahmen um das Feld, im Thread der Rand des Feldes mit Ring.
    - Im Chat mit dem Assistenten war das schon so (UX A.4.6).
  - **Strg+V:** `app/zwischenablage.js` (neu) macht aus einem Bild der Zwischenablage einen Anhang. Ein «image.png» heißt dann «Bildschirmfoto JJJJ-MM-TT HH.MM.SS.png». Steht auch Text in der Zwischenablage (z. B. aus Excel), wird der Text eingefügt.
    - **Chat mit dem Assistenten:** Das Bild liegt bereit wie über die Büroklammer (höchstens drei).
    - **Threads:** Es gibt neu eine Büroklammer, dazu Strg+V.
      - Höchstens drei Anhänge mit Vorschau. Sie gehen mit der Frage an denselben Motor (`attachments`, Bucket `isabella-uploads`, wie im Chat).
      - Danach stehen sie an der eigenen Frage im Verlauf (`persistOfficeAttachments` über `ISABELLA_APP.chatUploads`).
    - **Nachrichten im Projekt-Chat:** Büroklammer und Strg+V legen Dateien bereit (Vorschau, entfernen). Erst «Senden» lädt sie in den Desktop («Aus dem Chat») und schickt sie mit dem Text. Vorher schickte die Büroklammer sofort.
    - **Direktnachrichten:** ein Hinweis, dass dort noch keine Dateien gehen (es gibt dafür noch keinen Ablageort).
- Archivos: `app/zwischenablage.js` (neu), `app/app.js` (office76), `app/work.js` (office75), `app/office-nachrichten.js` (v2), `app/design-system.css` (v10), `app/office-nachrichten.css` (v2), `app/index.html`; Tests `tests/office-zwischenablage.test.mjs` (neu), `tests/browser/office-eingabe.chromium.mjs` (neu), `tests/browser/office-nachrichten.chromium.mjs` (Strg+V), `tests/office-threads.test.mjs` und Versions-Pins; `.github/workflows/verify-romy-browser.yml` (neuer Schritt).
- Base de datos: ninguna. Deploy de funciones: ninguno (der Motor nimmt Anhänge schon an).
- Cómo se probó:
  - `node --test` (726 grün).
  - Chromium lokal und in CI: `office-eingabe`, `office-nachrichten` (neuer Fall: Anhang wartet bis «Senden», Name, `source_kind:image`, Hinweis in Direktnachrichten, kein Umriss im Feld), `office-work-seitenleiste`, `office-app-boot`.
  - Bildschirmfoto des Thread-Felds mit sieben Zeilen und einem eingefügten Ausschnitt.
- Quedó pendiente o sin probar: ein echter Thread-Turn mit Bild (Antwort des Motors auf das Bild).
- Riesgos o decisiones que necesitan a Gari: Dateien in Direktnachrichten bräuchten einen eigenen Ablageort mit Rechten nur für die beiden Personen.
- PR: #268

---

### 2026-12-01 · Chat und Threads: sichtbarer Fortschritt, offene Verbindung, eine Wiederholung · Claude
- Qué cambió y por qué: Gari (01.12.2026, nach #266): Der Thread «denkt» zu lange und antwortet nicht.
  - **Befund (nur technische Daten):** Die Antwort kam nach 2½ Minuten an.
    - Der Assistent hat «gründlicher nachgedacht» (`think_deeper`: tiefes Modell, hoher Aufwand); allein diese Runde dauerte 83 s.
    - Die Seite zeigte die ganze Zeit nichts Neues, deshalb wurde die Frage ein zweites Mal geschickt.
    - Der erste Versuch endete nach 3 Minuten mit `model_stream_failed`: Der Anbieter hat den Stream mit einem Fehler abgebrochen.
  - **Änderung im Motor** (Window, gari01234/minds#364, Kopie aus `7a0e25f`):
    - Nach 15 s ohne Daten geht eine Kommentarzeile (`: ping`), damit die Verbindung unterwegs nicht geschlossen wird.
    - Der Turn meldet seine Phase (`work`, `deep`, `research`, `tools`, `retry`). Die Seite zeigt dazu eigene deutsche Texte, z. B. «Der KI-Assistent denkt gründlicher nach. Das kann ein bis zwei Minuten dauern …».
    - Bricht der Anbieter eine Runde ab und ist noch nichts von ihrem Text angekommen, läuft dieselbe Runde einmal pro Turn neu (Fehler im Stream, abgebrochener Stream oder 5xx). Werkzeuge laufen erst nach einer vollständigen Runde, also läuft nichts doppelt.
    - Der Lauf speichert den Code des Anbieters (`model_stream_failed:<code>`) und die Wiederholungen (`provider_retries`).
    - In `ai.js` steht `officeChat` jetzt vor dem Hinweis ohne Anmeldung (vorher ein ReferenceError statt des Hinweises).
- Archivos: Kopien aus Window: `supabase/functions/_shared/final-round.mjs`, `supabase/functions/isabella-chat/index.ts`, `app/ai.js`, `app/final-round.js`; beide Manifeste; `app/index.html` (`final-round.js?v=romy5`, `ai.js?v=romy6`); Test `tests/office-progress-retry.test.mjs`; `tests/office-threads-bounded.test.mjs` ohne SHA-Pin.
- Base de datos: ninguna.
- Deploy de funciones: `isabella-chat` (mit `profile_set_in_dashboard=true`).
- Cómo se probó:
  - Window `node --test tests/*.test.mjs` (1352 grün, neu `tests/office-progress-retry.test.mjs`: Kommentarzeilen bei Stille, Fortschritt bis zur Seite, Fehlercode, «schon gesendet» ja/nein); CI der PR grün.
  - Office `node --test`.
- Quedó pendiente o sin probar: der nächste lange Thread-Turn im Browser (Fortschrittstexte sichtbar, keine Unterbrechung).
- Riesgos o decisiones que necesitan a Gari: ob «gründlicher nachdenken» im Office beim hohen Aufwand bleibt oder auf mittel geht (schneller, etwas weniger tief).
- PR: #267

---

### 2026-12-01 · Threads in Work antworten wieder (begrenzte Geschichte wie im Hauptchat) · Claude
- Qué cambió y por qué: Gari (01.12.2026): Eine Kollegin hat einen Thread in Work probiert und nie eine Antwort bekommen.
  - **Ursache:** In `minds_agent_runs` stand bei beiden Versuchen `conversation_lock: permission denied for table conversations`.
    - Ein Thread nutzt eine eigene Unterhaltung beim Anbieter (`scoped_work_thread`). Dafür reserviert der Motor die Unterhaltung (`minds_lock_conversation` setzt `runtime_lease_token`/`runtime_lease_until`) und speichert deren id in `metadata`.
    - Das Office erlaubt seinen Mitgliedern auf `conversations` nur `update (title, updated_at)` (`20261108203000`).
    - So konnte im Office noch nie ein Thread antworten. Der Hauptchat war nicht betroffen: Er nutzt `bounded_scoped`.
  - **Änderung im Motor** (Window, gari01234/minds#363, Kopie aus `fb635ae`): Im Profil `multi_user` wird `scoped_work_thread` zu `bounded_scoped`.
    - Die letzten Nachrichten des Threads kommen wie im Hauptchat aus der Datenbank, mit dem Bereich des Threads.
    - Keine Reservierung, nichts in `metadata`.
    - Die Rechte bleiben, wie sie sind; Window ist unverändert.
- Archivos: `supabase/functions/isabella-chat/index.ts` (Kopie aus Window), `docs/sync-window-engine-manifest.json`, Test `tests/office-threads-bounded.test.mjs`.
- Base de datos: ninguna.
- Deploy de funciones: `isabella-chat` (mit `profile_set_in_dashboard=true`).
- Cómo se probó:
  - Window `node --test tests/*.test.mjs` (1347 grün, neu `tests/office-work-threads-bounded.test.mjs`); CI der PR grün.
  - Office `node --test`.
- Quedó pendiente o sin probar: der nächste echte Thread-Turn. Die beiden unbeantworteten Nachrichten der Kollegin bleiben im Thread; sie schickt die Frage noch einmal.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #266

---

### 2026-12-01 · Produktbibliothek: «Unterlagen hochladen» – mehrere Dateien, die KI ordnet, Fotos aus den PDFs · Claude
- Qué cambió y por qué: Gari (01.12.2026): Eine Kollegin will Dachfenster in die Produktbibliothek bringen. Statt eines einzelnen Herstellerdatenblatts sollen Unterlagen hochgeladen werden, und die KI soll alles ordnen, wie es bisher Claude im Chat gemacht hat (Bodenbeläge, 24.11.). Der Vorschlag mit Recherche (Submittal: Hochladen, Analysieren, Extrahieren, Prüfen; Fohlio: Spec-Book-Import mit Prüfung; Programa: Produkt aus der Herstellerseite) ist am 01.12. freigegeben.
  - **Entscheidung (Gari, 01.12.):**
    - In die Produktbibliothek kommt jedes Produkt, das für ein Projekt relevant ist, also auch Fenster, Türen und Dachfenster. Das ersetzt «Fenster und Türen nicht» vom 23.11.
    - Über Licht spricht Gari später; für Licht ist nichts Eigenes gebaut.
  - **«Unterlagen hochladen»** (`?neu=unterlagen`, Knopf in der Bibliothek und im Reiter «Produkte» eines Projekts):
    - bis 12 Dateien (PDF, JPG, PNG, WebP; je 25 MB), optional «für ein Projekt»;
    - bis 8 MB liest die KI die Datei;
    - ein größeres PDF als Text seiner Seiten (bis 60 Seiten, pdf.js im Browser);
    - ein großes Bild verkleinert.
  - **Lesen (`office-produkt-ai`, `lesen_v2`):**
    - Je Unterlage bis 8 Produkte (Katalog, Preisliste, Angebot), jedes mit Merkmalen und Preisen samt Seite und mit den Seiten, auf denen ein Foto des Produkts ist.
    - Fehlende Felder auch für Fenster und Türen (Uw, Ug, g, Schallschutz …).
    - Dachfenster und Lichtkuppeln sind «Fenster und Türen».
  - **Ordnen (`ordnen`, nur Text):**
    - Welche Quellen dasselbe Produkt sind (Datenblatt + Zeile der Preisliste + Angebot).
    - Welche schon in der Bibliothek stehen: ähnliche Einträge vorgefiltert, eine id nur aus dieser Liste.
    - Familie wörtlich aus den bekannten.
    - Die Funktion prüft jede ref; was das Modell vergisst, wird eine eigene Karte. Ohne Antwort ordnet die Seite nach Hersteller und Name.
  - **Fotos:**
    - Aus den PDFs: pdf.js zeichnet die Seite, die Operatorliste sagt, wo Bilder liegen, ausgeschnitten wird das Bild.
    - Seiten in dieser Reihenfolge: die Seiten, die die KI als Foto nennt; die, auf denen der Text das Produkt nennt; die erste.
    - Ein Bild, das selbst ein Produktfoto ist, geht vor.
    - Die Person wählt das Foto oder keines.
  - **Prüfen:** eine Seite mit einer Karte je Produkt.
    - Felder: Neu oder «zu … hinzufügen», Foto, Kategorie, Name, Hersteller (mit Herstellerkatalog), Serie, Familie, Beschreibung, Code im Projekt.
    - Angaben und Preise mit Datei und Seite, abwählbar; die Art des Preises lässt sich ändern.
    - Die Art jedes Dokuments; was in keiner Unterlage steht.
    - Bei einem vorhandenen Eintrag steht «ersetzt «alt»» an jeder Angabe, die ersetzt würde.
    - Unterlagen ohne Karte lassen sich einer Karte zuordnen, sonst werden sie nicht gespeichert.
  - **Übernehmen:** je Karte mit der Sitzung der Person, wie beim Datenblatt.
    - Neuer Eintrag «geprüft», Hersteller verknüpft.
    - Jede Unterlage beim Eintrag; liegt eine bei mehreren Produkten, wird sie bei jedem gespeichert.
    - Angaben mit `dokument_id` der Unterlage, aus der sie stammen.
    - Preise mit Dokument, Seite und Quelle. Ein Angebot bekommt das gewählte Projekt, ein Listenpreis nicht.
    - Das Foto wird als «Bild» gespeichert.
    - Mit Projekt: Verwendung «vorgeschlagen» mit dem nächsten Code (FE-01 …); ein belegter Code wird einmal neu vergeben.
    - Eine Karte, die nicht klappt, bleibt markiert und lässt sich erneut übernehmen.
  - **Preise automatisch:**
    - Preise aus den Unterlagen kommen mit der Karte.
    - Die Familie zeigt ihre Preise wie bisher.
    - Neu auf dem Produktblatt: **«Kennwerte aus eigenen Projekten»**.
      - Dieselbe Suche wie im Inspektor der Kostenberechnung (`kosten-pool.js`), nach Familie, sonst Name, mit der KG der Preise.
      - Werte wie eingetragen, mit Kostenstand; ein Vergleich, kein Preis des Produkts.
      - Ausgeblendet, wenn beim Eintrag oder seiner Familie schon Ansätze aus Kostenberechnungen stehen; so steht nichts doppelt.
  - **KG-Hinweis für Fenster und Türen:** 334 außen, 344 innen, 362 Dachfenster und Lichtkuppeln.
- Archivos:
  - Seite: `produktbibliothek-import.js` (neu, rein: Dateiplan, Bilder einer Seite, Ähnlichkeit, Karten), `produktbibliothek.js` (office12), `produktbibliothek.html`, `produktbibliothek.css` (office7, auch in `herstellerkatalog.html` und `controlling.html`).
  - Funktion: `supabase/functions/office-produkt-ai/core.mjs` und `index.ts` (`lesen` bleibt für das Produktblatt).
  - Tests: `tests/office-produkt-import.test.mjs` (neu); `tests/browser/office-produktbibliothek.chromium.mjs` (Ablauf mit drei PDFs, eines über 8 MB, Foto aus dem PDF, vorhandener Eintrag, Kennwerte, iPhone); Pins in `tests/office-produktbibliothek.test.mjs`, `tests/office-herstellerkatalog.test.mjs`, `tests/office-controlling.test.mjs` und im Rahmen-Test des Herstellerkatalogs.
- Base de datos: ninguna.
- Deploy de funciones: `office-produkt-ai` über `deploy-functions.yml`.
- Cómo se probó:
  - `node --test tests/*.test.cjs tests/*.test.mjs` (718 grün); Chromium: Produktbibliothek 7/7, Herstellerkatalog 7/7, Controlling 9/9.
  - Lage der Bilder mit dem echten pdf.js in Node gegen ein PDF mit eingebettetem Bild.
  - Bildschirmfotos von «Karten prüfen» und Produktblatt (lokal, nicht im Repo).
- Quedó pendiente o sin probar:
  - Der erste echte Lauf mit dem Modell (Unterlagen der Kollegin).
  - Ein gescanntes PDF über 8 MB ohne Text kann die KI nicht lesen, es lässt sich nur einer Karte zuordnen.
  - Von großen Katalogen liest sie die ersten 60 Seiten.
- Riesgos o decisiones que necesitan a Gari: Fotos aus Herstellerunterlagen sind für die interne Bibliothek; vor einer Weitergabe nach außen die Rechte prüfen (wie am 24.11.).
- PR: #265

---

### 2026-12-01 · Samantha kennt «Fristen prüfen»; Migrationen erkennen angewandte Versionen · Claude
- Qué cambió y por qué: Gari (01.12.2026): «Samantha en el chat todavía no conoce estos avisos … esto hay que resolverlo también».
  - **Im Motor (Window, gari01234/minds#362, Kopie aus `f641cc0`):** der Assistent sieht die offenen Hinweise von «Fristen prüfen».
    - Im Chat (`fristen_pruefen`): bis zu 5 aus den aktiven Projekten der Person, nächster Frist zuerst, mit `neu` für die des letzten Tages.
    - In der Nachricht am Morgen: die der letzten 2 Tage, bis zu 3.
    - Einen neuen nennt er einmal. Welche Seite recht hat, entscheidet er nicht.
    - Einen Frist verschiebt er nie: Das macht der Assistent des Terminplans, und der Assistent sagt, wo.
  - **«Passt so» im Chat:** Sagt die Person, der Frist passt, schlägt `frist_passt_so` eine Karte vor; Kandidaten sind nur offene Hinweise in den eigenen Projekten.
    - Bestätigt schreibt `app/app.js` mit der Sitzung der Person über `office_abgleich_hinweis_passt`, dieselbe Funktion wie der Knopf im Wissen.
    - Ist der Hinweis inzwischen erledigt (Frist oder Seite geändert), sagt die App das.
  - **`apply-migration.yml`:**
    - «schon angewandt» erkennt jetzt auch die Version (die 14 Ziffern vorn im Dateinamen). Die aus der Datenbank angewandten Migrationen (08.11. und 01.12.) stehen ohne diese Ziffern im Namen, und der Workflow hätte sie sonst ein zweites Mal geschickt.
    - Ohne lesbaren Verlauf bricht er ab, statt blind anzuwenden.
- Archivos:
  - Motor aus Window (`docs/sync-window-engine-manifest.json` auf `f641cc0`): `supabase/functions/_shared/office-tools.mjs`, `supabase/functions/_shared/isabella-presence.mjs`, `supabase/functions/isabella-chat/index.ts`.
  - App aus Window (`docs/sync-window-app-manifest.json` auf `f641cc0`): `app/turn-integrity.js` (romy10; Live romy5).
  - Office: `app/app.js` (office75), `app/index.html`, `app/live/index.html`, `.github/workflows/apply-migration.yml`.
  - Tests: `tests/office-fristen-wissen.test.mjs` (Karte im Chat) und Versions-Pins.
  - Übernommen mit `scripts/sync-window.mjs` gegen den lokalen Klon desselben Commits; jede Datei ist gegen ihren Git-SHA geprüft.
- Base de datos: ninguna (die Funktion `office_abgleich_hinweis_passt` gibt es seit #262).
- Deploy de funciones: `isabella-chat` und `isabella-presence` über `deploy-functions.yml` (mit `profile_set_in_dashboard=true`).
- Cómo se probó:
  - Window: `node --test tests/*.test.mjs` (1346 grün, neu `tests/office-fristen-pruefen.test.mjs`); CI der PR grün, auch `deno check`.
  - Office: `node --test tests/*.test.cjs tests/*.test.mjs` (705 grün).
  - Der Workflow-Abgleich lokal mit `jq` gegen einen Verlauf mit beiden Namensformen.
- Quedó pendiente o sin probar:
  - Ein echtes Gespräch, in dem Samantha den Hinweis von Bernried nennt.
  - Der Workflow selbst, bis das neue Token mit «Migrations: Read-write» im Environment `supabase` steht. Das kann nur Gari tun.
- Riesgos o decisiones que necesitan a Gari: das Token (siehe oben).
- PR: #264

---

### 2026-12-01 · Abgleich Fristen ↔ Projektwissen («Fristen prüfen») · Claude
- Qué cambió y por qué: Gari (01.12.2026): «si en Wissen ya está que el tema … se hablará en la reunión con los Bauherren el 07.12, y en el Terminplan hay un Frist para el 04.12, porque no se da cuenta Office/Samantha …?» und «no lo haría para que solo lo vea el Projektleitung sino todos los del proyecto». Bisher prüfte jede Kontrolle nur ein Dokument; niemand legte eine Frist neben das, was das Wissen sagt. Neu:
  - **Abgleich an Werktagen um 06:47** (Edge Function `office-abgleich`, pg_cron `office_abgleich_v1`, eigenes Geheimnis): je aktivem Projekt die Meilensteine der nächsten drei Wochen aus den Terminplänen und die Absätze des Projektwissens, die von ihnen sprechen. Die Auswahl geschieht ohne KI (Wortstämme auch in Komposita, Kürzel wie HLS/ELT/BPH, Daten nach der Frist zuerst; `_office/fristen-wissen.mjs`). Nur dann fragt sie das Modell (`gpt-6-luna`, über `TBA_OFFICE_ABGLEICH_MODEL` änderbar), ob ein Absatz die Frist unhaltbar oder überholt macht. Übernommen werden nur Befunde mit wörtlichem Zitat aus dem Absatz (sonst der passende Satz des Absatzes), höchstens drei je Plan; der Verbrauch steht in `office_ki_verbrauch` (Funktion `abgleich`).
  - **Für das ganze Projektteam:** Hinweise in `office_abgleich_hinweise` (lesen: Team; schreiben: nur der Dienst). Jeder neue Hinweis wird eine Mitteilung an alle im Team mit iPhone oder Browser, zu ihren Zeiten; mehrere eines Projekts werden eine. Ein Klick öffnet im Wissen des Projekts die neue Ansicht «Fristen prüfen» (Frist, Befund, Zitat mit Seite, «Terminplan öffnen», «Passt so»); im Panorama zeigt «Neu im Projektwissen» die Zahl.
  - **Ohne Rauschen:** derselbe Absatz zur selben Frist kommt nicht wieder, auch nicht nach «Passt so» (das jede Person im Team setzen kann). Erledigt wird ein Hinweis nur nachweisbar: Frist verschoben, entfernt oder vorbei, oder der Absatz steht so nicht mehr im Wissen – nie, weil das Modell ihn einmal nicht nennt. Nichts davon ändert einen Terminplan, eine Seite oder eine Aufgabe.
- Archivos: `supabase/functions/_office/fristen-wissen.mjs` (nuevo), `supabase/functions/office-abgleich/index.ts` (nuevo), `supabase/config.toml`, `supabase/functions/office-push/core.mjs` (Ziel «wissen»), `app/office-wissen.js` (?v=office8), `app/office-wissen.css` (?v=office3), `app/index.html`, `tests/office-fristen-wissen.test.mjs` (nuevo), `tests/sql/office-abgleich-acceptance.sql` (nuevo), `.github/workflows/verify.yml`, Pins in `tests/office-projektwissen.test.mjs` und `tests/office-wissen-aus-listen.test.mjs`.
- Base de datos: migración `20261201100000_office_abgleich_fristen_wissen.sql` (Tabelle mit RLS, `office_abgleich_hinweis_passt`, Auslöser der Mitteilung, Geheimnis, Zeitplan) — aplicada en Supabase: sí (01.12.2026, `net.http_get` der Datei am Merge-Commit df19a48, SHA-256 geprüft, ohne den Rahmen begin/commit ausgeführt, in `supabase_migrations.schema_migrations` eingetragen). `apply-migration.yml` scheiterte: dem Token fehlt `database_migrations_write`.
- Deploy de funciones: `office-abgleich` (neu) und `office-push` (Ziel «wissen») über `deploy-functions.yml` (01.12.2026; beide antworten ohne Geheimnis 401).
- Erster Lauf (01.12.2026, 09:10): Probe ohne Schreiben, dann echt – 5 Projekte, 1 Modellaufruf, 1 Hinweis (Bernried: Frist M00A am 04.12. gegen die Seite «Fachplanerbeauftragung Entwurfsplanung», Vorstellung beim Jour fixe am 07.12.); die Mitteilung ging an die Person im Team mit angemeldetem Gerät. Keine Fehlmeldung zu den übrigen Fristen. Die Projektübersicht am Montag (geplante Aufgabe in Claude) liest die offenen Hinweise jetzt mit und schaut selbst ein zweites Mal nach.
- Cómo se probó: `node --test` (704 grün; neu: Auswahl, Stichworte, Daten, Zitatprüfung, Schlüssel, «erledigt», Mitteilungsziel, Ansicht, Migration gegen die Regeln von `apply-migration.yml`). SQL-Abnahme in der CI auf dem migrierten Schema: Team liest, niemand schreibt direkt, «Passt so» nur im Team, Mitteilung nur an Mitglieder mit Gerät und zusammengefasst. Ansicht im Browser angesehen.
- Quedó pendiente o sin probar: Samantha selbst kennt die Hinweise im Chat noch nicht (dafür bräuchte der Motor aus Window einen Bereich «abgleich» in den Projekt-Ereignissen). Auf dem iPhone öffnet die Mitteilung die App; der Sprung direkt zu «Fristen prüfen» gilt im Browser.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #262

---

### 2026-12-01 · Bernried: Korrekturen der Durchsicht v0.3.6 übernommen · Claude
- Qué cambió y por qué: Gari (01.12.2026, 01:08): «Pasa a Bernried todas las correcciones». Damit sind die 38 Korrekturen der Durchsicht v0.3.6 (#258) freigegeben, und sie stehen jetzt auch im Planner von Bernried:
  - 29 Prüfpunkte: PSV.1-05/-07, PLI.1-06, SSM.1-03/-04, PGF.1-04/-06, A1.AUS-03, A1.ABS-03/-07, FLA.1-07, GEN.1-01/-02/-07, KLA.1-04/-06, BTK.2-01/-04, GEN.2-03/-05, QUA.1-04/-05/-10, FAS.1-02/-03, A5.AUS-07, MEN.1-02, KOB.1-02, PAB.1-01;
  - Arbeitsergebnis von BTK.1 und BTK.2;
  - «Fertig, wenn» von KLA.1, GRU.2 und OBJ.3;
  - fachliche Einordnung von LIC.1, BOD.1 und A7.ABS;
  - Voraussetzung BTK.1 bei SCH.1.

  In allen 38 Feldern stand vorher noch genau der Text von v0.3.5. 25 Karten tragen jetzt `template_version` 0.3.6-draft: die 24 betroffenen und FPB.1, deren Inhalt seit dem 30.11. dem von v0.3.6 entspricht. Die übrigen 26 Karten hatten schon den Inhalt von v0.3.6; ihre Versionsangabe (0.3.3, 0.3.4 oder 0.3.5) blieb. `L3.WEI.1` gibt es im Projekt weiterhin nicht. Projektbezogene Notizen blieben unverändert (A1.ABS, A4.ABS, A4.AUS, A5.AUS, A6.ABS, A7.ABS, FPB.1, PAB.1), ebenso die projektbezogene fachliche Einordnung von QUA.1.
- Archivos: nur `docs/BITACORA.md`, `docs/ESTADO.md` und `docs/LPH3-AUFGABENBIBLIOTHEK-v0.3.md` (Stand). Der Änderungsblock bezieht sich auf das Projekt und liegt nicht im Repo.
- Base de datos: keine Migration. Die Daten wurden in Produktion in einem einzigen `DO`-Block als Edgar mit RLS geändert.
  - **Vorprüfung:** jede Karte genau einmal vorhanden, `updated_at` seit dem Lesen unverändert, jeder alte Text per MD5 bestätigt. Sonst Abbruch ohne Änderung.
  - **Nachprüfung** im selben Block: gegen v0.3.6 (Prüfpunkte, Ergebnis, «Fertig, wenn», Einordnung, Voraussetzungen) und gegen den Zustand vorher (Haken, projektbezogene Notizen). Sonst wird alles zurückgenommen.
  - **Geändert** wurden nur Texte, `template_version` und `updated_at`. Termine, Status, Verantwortliche, Bucket und Terminplan-Verknüpfungen blieben unberührt.
  - **Keine Mitteilungen ans Team:** der Trigger `office_ereignis_planner` meldet nur Änderungen an Titel, Terminen, Status, Zuständigkeit und Spalte.
- Deploy de funciones: ninguno.
- Cómo se probó:
  - **Vorher** derselbe Block gegen eine lokale Postgres-Kopie des erwarteten Zustands, gebaut aus den Bibliothekstexten. Ergebnis: Erfolg, und Abbruch ohne Änderung bei einer seit dem Lesen bearbeiteten Karte, bei einem im Projekt geänderten Prüfpunkt und ohne Rechte.
  - **Nach dem Lauf:** 38 von 38 Feldern mit dem neuen Text, genau 25 Karten geändert, die 6 Haken im Projekt wie vorher. PSV.1-05 bleibt abgehakt: das neue «geprüft …; Fehlendes … angefordert» ist im abgehakten «vollständig» enthalten.
  - **Vergleich aller 51 Karten mit v0.3.6:** gleich, bis auf die projektbezogenen Notizen.
- Quedó pendiente o sin probar: die Ansicht im Office mit Garis Sitzung. Die Texte kommen vom Server; ein offener Planner zeigt sie nach dem Neuladen.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #260

---

### 2026-12-01 · Aufgabenbibliothek LPH 3 v0.3.6, Muster-Terminplan v1.7 und Anleitung zum Planner LPH 3 · Claude
- Qué cambió y por qué: Gari (30.11.) gab die Änderungen an `L3.FPB.1`, `L3.SSM.1-05`, `L3.BTK.1` und den neuen Namen von M01 frei und bat um eine Durchsicht aller 52 Karten sowie um eine Anleitung, die jeden Prüfpunkt einfach erklärt. (1) **Freigegeben:** FPB.1-02/03/04/06 (wir fragen an, prüfen Angebote nebeneinander, fordern die Beauftragung vor dem Kick-off an; aus der Gebäudeklasse folgt, wer die Nachweise erstellt und ob sie geprüft werden), SSM.1-05 (Liefertermine als Vorschlag, verbindlich nach M02), BTK.1-01/02/03/05/07 (Aufbauten als Annahme, bemessen von der Bauphysik; Offenes als «offen – Bemusterung»; nur kritische Anschlüsse; Fragen zu Aufbauten an Tragwerk und Brandschutz in die Fragenliste), **BTK.1-06 gestrichen** – die Nummer bleibt frei (`retired.pruefpunkte`), M01 «… an die Fachplaner übermittelt (beauftragte und angefragte)». (2) **Durchsicht (Entwurf, zur Prüfung durch Gari):** Folgen der Freigaben (PLI.1-06 Austauschformate als Vorschlag, PGF.1-04/-06, A1.AUS-03, A1.ABS-03/-07); keine Fachleistung (KLA.1-04 abgleichen statt Wärme-/Schall-/Feuchteschutz nachrechnen, KLA.1-06 Abstimmung TGA/Tragwerk nachhalten, FAS.1-02/-03 angenommene Dicken, kritische Anschlüsse, Sonnenschutz aus dem sommerlichen Wärmeschutz); Doppelungen aufgelöst (Gebäudeklasse PSV.1-07 vorläufig / GEN.1-02 bestätigt / GEN.1-07 abgeleitet; BTK.2-01 nach KLA.1-04; BTK.2-04 übergibt, GRU.2/SCH.2 zeichnen; QUA.1-10 vorläufig, A5.AUS-07 bestätigt; GEN.2-05 fortgeschrieben); Zeitfolge (QUA.1-04: Katalog der Bauphysik erst mit M03); Entscheidungen 21./23.11. (MEN.1-02 Mengen über die Klassifizierung im Modell; QUA.1-05 und KOB.1-02 KG 400 von den Fachplanern); FLA.1-07/GEN.1-01 GRZ/GFZ gehören zum Baurechts-Check; PSV.1-05 Grundlagen prüfen und anfordern; GEN.2-03 Brandschutz «falls beauftragt»; SSM.1-03/-04 klarer; PAB.1-01 Stunden nur je Abgabe, nie je Person; Pflegehinweise aus «Fertig, wenn» in den Ursprung (GRU.2, OBJ.3); veralteter Verweis in A7.ABS; LIC.1/BOD.1 durchgesehen; SCH.1 braucht BTK.1. (3) **Anleitung** `planner-lph3-hilfe.html`: jede Karte und jeder Prüfpunkt erklärt, mit Beispielen; Karten- und Prüfpunkttexte kommen aus der Bibliothek (`scripts/muster-lph3/build_anleitung.mjs`, Erklärungen in `scripts/muster-lph3/anleitung/`). Verlinkt von der Karte «Muster-Planner LPH 3», aus der Muster-Vorschau, aus jeder Projektkarte mit L3-Kennung («Anleitung zu dieser Karte»), aus der Anleitung zum Terminplan und vom Projektstart. (4) Vorlagen: M01-Name im Kern der Projektdokumente und in den Excel-Vorlagen, Ausgabe M01 «an alle beauftragten und angefragten Fachplaner», Frage BPH-07 «kritische Anschlüsse» statt «Leitdetails»; Vorbelegung neu erzeugt (Liste «Dokumente» jetzt 22 Ergebnisse: MAT/MUS entfallen seit v0.3.5, WEI neu).
- Archivos: `scripts/lph3-bibliothek/lib.py`, `scripts/lph3-bibliothek/build.py` (gestrichene Prüfpunkt-Nummern), `app/data/muster-planner-lph3-v0.3.json`, `supabase/seed/terminplan-templates.json`, `supabase/migrations/20261201090000_office_lph3_template_v17.sql`, `planner-lph3-hilfe.html`, `scripts/muster-lph3/build_anleitung.mjs`, `scripts/muster-lph3/anleitung/*.mjs`, `app/office-projects.js` (office66), `app/work.js` (office74, Muster `?v=lph3-036`, Prüfpunkt-Codes in der Vorschau), `app/task-detail.js` (office6), `app/task-detail.css` (v6), `app/index.html`, `terminplan-hilfe.html`, `projektstart.html`, `projektdokumente-kern.js` (+ Kopie in `supabase/functions/office-dokumente-ai/`), `projektdokumente-vorlagen.js`, `scripts/muster-lph3/build_xlsx.py`, `scripts/muster-lph3/quellen.json`, `muster/lph3/LPH3_2_Planliste.xlsx`, `muster/lph3/LPH3_3_Koordination.xlsx`, `docs/LPH3-MUSTER-TERMINPLAN-HINWEISE.md`, `docs/LPH3-AUFGABENBIBLIOTHEK-v0.3.md`, Tests.
- Base de datos: migración `20261201090000_office_lph3_template_v17.sql` (neue Vorlage LPH 3 v1.7, v1.6 bleibt für Verweise, keine Projektinstanz berührt) — aplicada en Supabase: sí (01.12.2026, `net.http_get` der Datei auf Merge-Commit `03a0e1e`, SHA-256 geprüft, eingetragen in `supabase_migrations.schema_migrations`); v1.7 aktiv, v1.6 inaktiv. Bernried (Produktion, als Edgar mit RLS, mit `updated_at`-Prüfung): nur die freigegebenen Texte in den Karten FPB.1, SSM.1 und BTK.1; BTK.1-06 entfernt; nichts war abgehakt. Das M01 des Bernried-Terminplans heißt dort «an TWP/HLS übermittelt» und liegt im September – projektbezogen und vergangen, daher nicht umbenannt.
- Deploy de funciones: `office-dokumente-ai` (Meilensteinliste im Kern) — ausgeliefert am 01.12.2026 (Workflow «deploy-functions», erfolgreich).
- Cómo se probó: `python3 scripts/lph3-bibliothek/build.py` (alle Prüfungen OK, neu: «Gestrichene Prüfpunkte: Nummer bleibt frei»); `node --test tests/*.test.cjs tests/*.test.mjs`; neue Tests `tests/planner-lph3-anleitung.test.mjs` (Seite aktuell, jede Karte und jeder Prüfpunkt erklärt, Verknüpfungen, Tokens, keine Namen) und Regressionstests der Änderungen in `tests/office-lph3-musterplanner.test.cjs`; Excel neu berechnet (LibreOffice, 0 Formelfehler); Seite in Chromium angesehen (Desktop und iPhone-Breite).
- Quedó pendiente o sin probar: Gari prüft die Durchsicht (Liste mit Vorher/Nachher und Begründung im spanischen PDF); danach ggf. dieselben Korrekturen in Bernried.
- Riesgos o decisiones que necesitan a Gari: ob die Korrekturen der Durchsicht freigegeben werden und auch in Bernried gelten sollen.
- PR: #258

---

### 2026-11-30 · Assistent: fragt, wenn es einen nächsten Schritt gibt (Kern v8) · Claude
- Qué cambió y por qué: Gari (30.11.): Samantha schließt fast nie mit einer Frage, auch wenn ein nächster Schritt naheliegt. Kern v8 mit den zwei Zeilen, die er freigegeben hat: «Conversa, no despaches» (eine einzige konkrete Frage, wenn es einen nächsten Schritt gibt oder etwas, das sie wirklich wissen will; leere Schlussformeln entfallen; nie, um ein Profil zu füllen), und «nur bei zwei Lesarten fragen» gilt nur noch, um eine Bitte zu verstehen. Im Motor (Window, PR gari01234/minds#361), hier über die Synchronisierung.
- Archivos: `supabase/functions/_shared/isabella-core.mjs` (Kopie aus Window), `docs/sync-window-engine-manifest.json`.
- Base de datos: ninguna.
- Deploy de funciones: `isabella-chat`, `isabella-routine-runner`, `isabella-live-session` (mit `profile_set_in_dashboard=true`).
- Cómo se probó: Window `node --test tests/*.test.mjs` (1343 grün); Office `node --test tests/*.test.cjs tests/*.test.mjs`.
- Quedó pendiente o sin probar: im Gespräch beobachten, ob sie mit einer passenden Frage schließt, nicht bei jeder Antwort.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #257

---

### 2026-11-30 · Terminplan-PDF: Verbindungen der Übersicht, A2 quer ohne Umstellen · Claude
- Qué cambió y por qué: Gari (30.11.): das PDF des Terminplans hatte keine Verbindungen, wie die Ansicht «Aus» statt «Übersicht»; er will es per E-Mail verschicken. Und beim Drucken soll gleich A2 quer eingestellt sein, damit der Plan immer auf eine Seite passt. Jetzt: «PDF-Verbindungen» hat «Übersicht (Standard)», «Ohne» und «Alle (technisch)»; der Druck zeichnet mit derselben Auswahl wie der Bildschirm (`TBATerminplanLinkView.visibleConnections`), «Ohne» zeichnet keine; die Fußzeile nennt den Modus. Seitenformat: `@page{size:594mm 420mm}` statt `A2 landscape`: Chrome kennt das Wort «A2» nicht und verwarf die ganze Angabe (geprüft in Chromium: «A2 landscape» ergab Letter hoch, das Maß ergibt 1684 × 1191 pt), deshalb öffnete der Druckdialog in A4 hoch.
- Archivos: `terminplan.html` (`@page`, Auswahl «PDF-Verbindungen», `printConnectionMode='overview'`, `buildPrintSheet`), `terminplan-hilfe.html` (Druck: Übersicht als Standard, A2 quer voreingestellt); Tests: `terminplan-uebersicht`, `terminplan-link-view`, `terminplan-editor-v02`, `terminplan-anleitung`, Chromium «PDF: Verbindungen wie die Übersicht, A2 quer ohne Umstellen».
- Base de datos: ninguna.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (685 grün); Chromium Terminplan (Team, Reiter, Planner-Sync: 8 grün); PDF eines LPH-5-Musters gerendert (44 Verbindungen, eine Seite A2 quer).
- Quedó pendiente o sin probar: Safari übernimmt das Seitenformat aus der Seite nicht (dort A2 quer im Dialog wählen).
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #256

---

### 2026-11-30 · Kostenvergleich ohne Wertung (nur weitere Leistungen) · Claude
- Qué cambió y por qué: Gari (30.11.): alles aus der Vergleichstabelle des Büros soll im Office stehen, auch ein Vergleich je Raum, in dem nicht jeder Bieter jede Zeile anbietet. Ein Vergleich nur aus weiteren Leistungen zeigte eine leere Gruppe «Vergleichbare Leistungen» und unten «Wertung … unvollständig: 0 Zeilen». Jetzt: zum Lesen nur Gruppen mit Zeilen, ohne vergleichbare Zeilen keine Wertungszeilen (nur weitere Leistungen und Gesamtsumme), oben kein Ergebnis; je Zeile bleibt der günstigste hinterlegt. Im Bearbeiten bleiben beide Gruppen mit «+ Teilleistung».
- Archivos: `kostenvergleich.js` (`office4`: `tabelle`, `summen`), `kostenvergleich.html`; Tests: Chromium «Ohne vergleichbare Leistungen», Versionsnummer.
- Base de datos: ninguna.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (685 grün); Chromium Kostenvergleich (6 grün).
- Quedó pendiente o sin probar: nada.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #255

---

### 2026-11-30 · Kostenvergleich: zum Lesen, Ergebnis oben, Fabrikat, Teilangebote · Claude
- Qué cambió y por qué: Gari (30.11.): «batallo para entender a primera vista qué estoy comparando con qué»; die einfache Tabelle des Büros erklärt sich besser. Bisher stand jede Zelle als Eingabe (Betrag wie im Angebot, darunter umgerechnet, Auswahl, Umfang), Bieter mit und ohne Umsatzsteuer gemischt. Jetzt: ein Vergleich mit Inhalt öffnet **zum Lesen**: oben «Summe der vergleichbaren Leistungen» je Bieter nach Rang als Balken (der günstigste grün, die anderen mit Abstand in % und €, die Kostenberechnung als hohler Balken; die Abweichung zur Kostenberechnung nur, wenn sie für alle vergleichbaren Zeilen einen Wert hat), darunter je Zelle **ein Betrag in der gewählten Sicht** für alle Bieter, der günstigste der Zeile grün hinterlegt, Marken (auffällig, teilweise, nachfragen), Abweichung zur Kostenberechnung, Umfang; Legende über der Tabelle; lange Notizen gekürzt mit «mehr». «Bearbeiten» zeigt die bisherigen Felder und «+ Bieter/+ Teilleistung», «Fertig» zurück; ein neuer, leerer Vergleich beginnt im Bearbeiten. Neu beim Bieter: **«Produkt, Fabrikat»** (wenn der Bieter nicht selbst herstellt, etwa ein Fensterbauer mit Fenstern eines Herstellers): unter dem Namen, im Ergebnis, im Preisspiegel; der Assistent schlägt es mit vor. Rechenkern: ein **Teilangebot** («teilweise», etwa nur Mehrkosten) zählt weiter in der Summe seines Bieters, ist aber weder günstigster noch auffällig in seiner Zeile (sonst wäre es fast immer der günstigste); oben steht dabei «1 Teilleistung nur teilweise angeboten», in der Zelle keine Abweichung zur Kostenberechnung.
- Archivos: `kostenvergleich.js` (`office3`: `ui.bearbeiten`, `ergebnis()`, `zelleLesen`/`zelleBearbeiten`, Legende, Notiz «mehr»), `kostenvergleich.css` (`office2`, nur Token-Farben), `kostenvergleich-kern.js` (`office3`, `produkt`; Teilangebot ohne günstigster/auffällig) und Kopie in `supabase/functions/office-kostenvergleich-ai/`, `supabase/functions/office-kostenvergleich-ai/core.mjs` (`produkt` im Schema, Kontext, Prüfung), `kostenvergleich-assistent.js` (`office2`), `kostenvergleich.html`, `kostenberechnung-hilfe.html` (Abbildung 12 als Lesesicht, «Lesen und Bearbeiten», Fabrikat, Teilangebot), `anleitung.css` (`office8`), `terminplan-hilfe.html` (CSS-Version); Tests: Kern (Teilangebot, Fabrikat), Assistent/Funktion (Fabrikat), Chromium «Lesen» (Desktop und iPhone) und Ablauf mit «Bearbeiten».
- Base de datos: ninguna (Daten im Stand des Vergleichs; `produkt` ist ein neues Feld im Stand).
- Deploy de funciones: `office-kostenvergleich-ai` (Kern und Schema geändert), per Workflow nach dem Merge.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (685 grün); Chromium Kostenvergleich (5 grün, darunter iPhone ohne Querscrollen); Bildschirmfotos Lesen/Bearbeiten geprüft.
- Quedó pendiente o sin probar: nichts. Nach dem Merge (und dem Deploy) ist der laufende Kostenvergleich «Fenster» eines Projekts auf die Tabelle des Büros vom 19.11. gebracht; die vorige Fassung steht dort als Stand.
- Riesgos o decisiones que necesitan a Gari: keine; die Regel zum Teilangebot steht in der Anleitung.
- PR: #253

---

### 2026-11-30 · Kostenberechnung: «Zu klären» an Kostengruppe oder Position · Claude
- Qué cambió y por qué: Gari (30.11.): die offenen Punkte einer Kostenberechnung sollen markiert sein, mit kurzer Erklärung, damit eine Kollegin sie allein klären kann; bisher standen sie als «Zu klären: …» im Kommentar, ohne Stand und ohne dass jemand sah, wie viele offen sind (Vorschlag mit der Kommentarspalte verworfen). Jetzt: in den Details «+ Zu klären» mit Frage und Erklärung; in der Zeile ein Hinweis «Zu klären» mit der Frage; der Filter «Zu klären» zählt und zeigt sie, «Was noch fehlt» in der Übersicht nennt sie zuerst (Sprung öffnet die Details, klappt auf); zugeklappte Kostengruppen nennen die Zahl. Geklärt mit Antwort (Pflicht), Name und Datum; Geklärtes bleibt in den Details nachzulesen und lässt sich wieder öffnen; Entfernen mit zweitem Klick. Steht im Stand der Kostenberechnung (`state.klaerungen`), keine Migration.
- Archivos: `kostenberechnung.js` (`office19`: `klaerungen`, `klZiel`, `klChip`, `panelKlaerungen`, `zeigeKlaerung`, Klicks `klaerung`, `kl-neu`, `kl-geklaert`, `kl-wieder`, `kl-weg`, Feld `kl:<id>:…`), `kostenberechnung.css` (`office14`, nur Token-Farben), `kostenberechnung.html`, `kostenvergleich.html` (CSS-Version), `kostenberechnung-hilfe.html` (neuer Abschnitt «Zu klären»); Tests: neu «Zu klären: …» in `tests/browser/office-kostenberechnung.chromium.mjs`, Versionen in drei Tests.
- Base de datos: ninguna (Daten im Stand der Kostenberechnung).
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün; Chromium Kostenberechnung, Kostenvergleich, Kostenarchiv (24 grün); Bildschirmfotos geprüft.
- Quedó pendiente o sin probar: die Punkte einer laufenden Kostenberechnung eintragen (nach dem Merge, als Edgar).
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #252

---

### 2026-11-30 · Kostenberechnung: Kostengruppen in der Tabelle zu- und aufklappen · Claude
- Qué cambió y por qué: Gari (30.11.): In KG 334 eines Projekts stehen viele Positionen; um zu 335 zu kommen, muss man an allen vorbei – zuklappen wie im Excel. In «Positionen» steht links der Nummer jeder Kostengruppe mit Unter-Kostengruppen, Positionen oder Elementen ein Pfeil: zu- und aufklappen; zugeklappt nennt die Zeile die Zahl der Positionen. Über der Tabelle «Ebene 1 · 2 · 3 · Alle» wie die Gliederung im Excel (1 nur die 1. Ebene, 2 bis zur 2., 3 alle Kostengruppen ohne Positionen); gedrückt ist die Ebene, die dem Zustand entspricht. Der Browser merkt sich je Kostenberechnung, was zu ist. Was ausgewählt wird (Sprung aus «Was noch fehlt», neue Position, neues Element), klappt seine Kostengruppen auf; schließt man eine Kostengruppe mit der ausgewählten Position, gehen die Details zu. «Zu klären» und «Gewerke» zeigen immer alles.
- Archivos: `kostenberechnung.js` (`office18`: `ui.zu`, `klappbar`, `zuAufEbene`, `aktiveEbene`, `aufklappenBis`, `klappKnopf`, Klicks `klappen` und `ebene`), `kostenberechnung.css` (`office13`, nur Token-Farben; KG-Spalte 64 px), `kostenberechnung.html`, `kostenvergleich.html` (CSS-Version), `kostenberechnung-hilfe.html` (Absatz in «Positionen und Elemente»); Tests: neu «Klappen: …» in `tests/browser/office-kostenberechnung.chromium.mjs`, Versionen in drei Tests.
- Base de datos: ninguna.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün; Chromium Kostenberechnung, Kostenvergleich und Kostenarchiv (23 grün); Bildschirmfotos geprüft.
- Quedó pendiente o sin probar: —
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #251

---

### 2026-11-30 · Assistent: bei einer direkten Anlage seine eigenen Worte statt «Eingetragen.» · Claude
- Qué cambió y por qué: Gari (30.11.): «le di una explicación y solo me respondió con "Eingetragen"» – «sí corrígelo para todos». Legt der Assistent einen Termin oder eine Aufgabe direkt an (mit «Rückgängig»), ersetzte die App seine Antwort durch «Eingetragen.»; was er verstanden hatte (die Entscheidung in dieser Besprechung, ein Vorschlag, den die Person nachreicht), stand nirgends. Jetzt steht seine Antwort im Chat, sobald alles gespeichert ist, über der Zeile der App; schlägt eine Anlage fehl, nur Worte, die nicht «erledigt» sagen. Eine direkte Anlage, die nicht im Kalender steht, zeigt «Anlage freigegeben, Bestätigung steht noch aus.» mit «Vorschlag prüfen», nie sein «ist eingetragen». Die Zeile der App nennt bei Terminen die Uhrzeiten, mehrere Einträge eines Tages in ihrer Reihenfolge («3 Einträge für Montag, 7. Dezember angelegt: Hinfahrt (12:30–14:00), …»). Im Motor (Window, PR gari01234/minds#360): die Antwort einer direkten Anlage sind seine Worte (`direct_prose`, Zeile im Chat mit `direct_create`), Kern v7 (auf alles antworten, was gesagt wurde; nennen, was er berechnet oder selbst ergänzt hat; keine inneren Vorsichtsmaßnahmen erzählen).
- Archivos: `app/app.js` (`office74`: `resolvedReviewText`, `directWords`, direkter Ablauf, `confirmationTextDe`, `eventHours`, `applyDirectCalendarCreate`, keine doppelten Worte in `setOfficeMessages`), `app/index.html`; Tests: `tests/office-assistant.test.mjs` (neu: eigene Worte und Uhrzeiten), `tests/browser/office-app-boot.chromium.mjs` (neu: «Direkte Anlage: die eigenen Worte …»), Versionen in zwölf Tests. Motor aus Window synchronisiert (`docs/sync-window-engine-manifest.json` auf `28414d4`): `supabase/functions/_shared/isabella-core.mjs`, `supabase/functions/_shared/reply-verification.mjs`, `supabase/functions/isabella-chat/index.ts`.
- Base de datos: ninguna.
- Deploy de funciones: `isabella-chat isabella-live-session isabella-routine-runner` über `deploy-functions.yml` mit `profile_set_in_dashboard=true` (am 30.11. nach dem Merge).
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün; Chromium `office-app-boot` (8 grün); in Window 1343 Tests grün.
- Quedó pendiente o sin probar: eine echte direkte Anlage im Chat nach dem Deploy.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #250

---

### 2026-11-30 · Produktbibliothek: Dokumente und Bilder wieder aus dem Browser hochladen · Claude (tägliche Codeprüfung)
- Qué cambió y por qué: In der Regel `office_produkte_dateien_hochladen` (Migration `20261123180000`) stand in der Unterabfrage `storage.foldername(name)` ohne Tabelle. Postgres löst `name` dort zur Spalte des Produkts auf (`p.name`, so steht die Regel auch in der Datenbank), nicht zum Pfad der Datei. «Es gibt den Eintrag» war damit für jedes Produkt falsch, und jeder Upload aus `produktbibliothek.js` (Pfad `<Person>/<Produkt>/<Datei>`) wurde mit «new row violates row-level security policy» abgelehnt. In der Datenbank haben alle Dateien des Buckets `office-produkte` keinen Besitzer, kamen also nur über den Import (Service-Rolle). Die Korrektur nennt `objects.name`; sonst bleibt die Regel gleich (eigener Pfad, vorhandener Eintrag).
- Archivos: Migration `supabase/migrations/20261130113657_office_produkte_dateien_pfad.sql` (nur `alter policy`), Abnahme `tests/sql/office-produktbibliothek-dateien-acceptance.sql` (neuer Schritt in `verify.yml`), Test in `tests/office-produktbibliothek.test.mjs`.
- Base de datos: migración `office_produkte_dateien_pfad` — aplicada en Supabase: sí, am 30.11. mit Garis OK (angekündigt), registriert als `20261130113657`; die Regel in der Datenbank nennt jetzt `objects.name`.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün. Lokal auf Postgres 16 mit nachgebauten `storage.objects`/`storage.foldername`: mit der alten Regel scheitert der Upload wie im Browser, nach der Migration geht er; unbekannter Eintrag, fremder Pfad und Nicht-Mitglied bleiben abgelehnt. In der Datenbank (nur lesend) ist die Unterabfrage der alten Regel für keines der Produkte wahr.
- Quedó pendiente o sin probar: ein Upload im Browser (Datenblatt oder Foto) nach dem Anwenden. Die Abnahme lief im CI gegen das Supabase-Schema grün.
- Riesgos o decisiones que necesitan a Gari: keine (OK vom 30.11.).
- PR: #244

---

### 2026-11-30 · Kostenvergleich: was in der Kostenberechnung entfällt, zählt nicht als 0 € · Claude
- Qué cambió y por qué: Beim ersten echten Vergleich zeigte eine Zeile in der Spalte der Kostenberechnung 0,00 €, weil die verknüpften Positionen dort «entfällt» sind (offener Punkt aus dem Import der Kostenberechnung); die Abweichung «zur Kostenberechnung» sah dadurch vollständig aus und war zu hoch. Jetzt hat eine verknüpfte Zeile, in der nichts einen Betrag trägt, keinen Wert: sie sagt «entfällt in der Kostenberechnung» oder «dort noch ohne Betrag», die Summe der Kostenberechnung zeigt «1 Zeile ohne Wert», und die Abweichungen tragen «(unvollständig)». Sobald die Kostenberechnung die Positionen wieder zählt, rechnet der Vergleich live mit.
- Archivos: `kostenvergleich-kern.js` (`kobeWert`, `?v=office2`) und seine Kopie in `supabase/functions/office-kostenvergleich-ai/`, `kostenvergleich.js` (`?v=office2`, Text der Zelle), `kostenvergleich.html`; Test in `tests/office-kostenvergleich.test.mjs`.
- Base de datos: ninguna.
- Deploy de funciones: `office-kostenvergleich-ai` (Kopie des Kerns) über «Deploy Supabase Edge Functions» nach dem Merge.
- Cómo se probó: `node --test` (682 grün); der Vergleich des Projekts lokal im Chromium mit einer nachgebauten Kostenberechnung (gleiche Ids und Summen), Bildschirmfotos geprüft.
- Quedó pendiente o sin probar: —
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #249

### 2026-11-30 · Kostenvergleich: Angebote je Teilleistung, live neben der Kostenberechnung, mit Assistent · Claude
- Qué cambió y por qué: Gari, 30.11.: die Tabelle «Kostenvergleich» des Büros als Werkzeug, «live, editable y con asistente»; Entwurf am selben Tag freigegeben (KoBe-Spalte live, Schalter brutto/netto, Stand je Zelle, Assistent, «In die Kostenberechnung übernehmen», Preisspiegel als Excel und PDF; lesen das ganze Office, fortschreiben Projektteam, Projektleitung, Admins).
  - Werkzeug `kostenvergleich.html`: Liste je Projekt; ein Vergleich je Vergabeeinheit. Zeilen in zwei Gruppen («Vergleichbare Leistungen» zählen in die Wertung, «Weitere Leistungen» nicht). Je Bieter: Datum, Angebot oder Richtpreisangebot, Beträge mit oder ohne USt (die eingegebene Seite bleibt genau, die andere ist umgerechnet), Nachlass (zählt) und Skonto (nur Hinweis). Je Zelle Betrag, Stand und Umfang. «Nicht angeboten» ist nie 0 €: die Summe heißt dann unvollständig und hat keinen Rang. Günstigster je Zeile und in der Wertung, «auffällig» unter der Hälfte oder über dem Doppelten der übrigen Werte der Zeile. Ohne Wert steht ein Strich, nie 0,00 €.
  - Kostenberechnung live: je Zeile Kostengruppen (mit allem darunter) oder einzelne Positionen der laufenden Kostenberechnung des Projekts; ohne Kostenberechnung im Office ein Wert von Hand (netto). Abfrage alle 45 s, neu gerechnet nicht während der Eingabe. «In die Kostenberechnung übernehmen»: vorher ein Stand der Kostenberechnung («Vor Übernahme aus dem Kostenvergleich …»), dann eine neue Position «Angebot <Bieter>: <Zeile>» (Betrag netto, Herkunft «Angebot» mit Fundstelle), die bisher verknüpften Positionen auf «entfällt» mit Hinweis; beides nur auf die erwartete Revision.
  - Preisspiegel als Excel (zwei Spalten je Bieter, Summen als Formel), Drucken (PDF), Stände festhalten und wiederherstellen, Vergabevorschlag (Empfehlung und Begründung), Konflikt beim Speichern wie in der Kostenberechnung.
  - Assistent im gemeinsamen Fenster («Vergleich Assistent»): liest Angebote (PDF, Fotos, bis 3) und Tabellen (Excel, CSV), schlägt Bieter, Zeilen, Beträge mit Umfang, Stände, den Vergabevorschlag und Fragen für das Bietergespräch vor. Übernommen wird mit «Prüfen und übernehmen» und gespeichert über `office_kostenvergleich_ki_speichern` (dieselbe Revision und RLS), damit das Projekt-Ereignis den Assistenten mit der Anfrage nennt; Rückgängig ist die Person. Edge Function `office-kostenvergleich-ai` (`gpt-6.1-terra`, Websuche nur ohne Anhänge, Antwort nach Schema geprüft, Verbrauch in `office_ki_verbrauch`); sie liest den Vergleich nur mit der Sitzung der Person und rechnet mit denselben Kernen wie die Seite (Kopien, ein Test prüft die Gleichheit).
  - Work: Abschnitt «Kostenvergleich» (über «+», der erste Vergleich legt ihn an), Fassungen nach Titel; Werkzeuge: Kachel «Kostenvergleich». Anleitung: Teil VII in `kostenberechnung-hilfe.html` (Abbildung 12 mit Zahlen aus dem Rechenkern).
- Archivos: `kostenvergleich.html`, `kostenvergleich.js`, `kostenvergleich.css`, `kostenvergleich-kern.js`, `kostenvergleich-assistent.js` (alle `?v=office1`); `supabase/functions/office-kostenvergleich-ai/` (`index.ts`, `core.mjs`, Kopien der Kerne), `supabase/config.toml`; `app/work.js` (`office73`), `app/shell.js` (`office74`), `app/office-projects.js` (`office65`), `office-uebersicht.js` (`v7`), `app/index.html`; `kostenberechnung-hilfe.html`; Tests: `tests/office-kostenvergleich.test.mjs` (13), `tests/browser/office-kostenvergleich.chromium.mjs` (4, mit `fixtures/fake-supabase-kostenvergleich.js`), `tests/sql/office-kostenvergleich-acceptance.sql`, Pins und Reiterfolge in den bestehenden Tests; CI: Abnahme in `verify.yml`, Browser in `verify-romy-browser.yml`.
- Base de datos: migración `office_kostenvergleich` (`20261130101535_office_kostenvergleich.sql`): Tabellen `office_kostenvergleiche`, `office_kostenvergleich_versions`, `office_kostenvergleich_dialogue_messages` mit RLS über `private.office_*`; `office_kostenvergleich_ai_consume_request`, `office_kostenvergleich_ki_speichern`; Projekt-Ereignisse im Bereich «kosten» (je Zeile und Bieter Betrag und Stand). Die Regel der Abschnitte in Work bekommt «kostenvergleich» (ersetzt, kein Datensatz ändert sich; Garis OK vom 30.11.). Aplicada en Supabase: sí, am 30.11. vor dem Merge (angekündigt), registriert als `20261130101535`; Advisor ohne neuen Befund.
- Datos: in einem Projekt die beiden Vergleiche aus der Tabelle des Büros (Stand 25.09.2026) angelegt, «Holzbau» (2 Bieter, 20 Teilleistungen) und «Fenster» (2 Bieter), über die Sitzung der Administration (RLS), verknüpft mit der laufenden Kostenberechnung des Projekts; Abschnitt «Kostenvergleich» in Work. Beträge wie in der Tabelle (ein Bieter netto, die übrigen brutto), Umfang und Fragen je Zelle; die Summen stimmen mit der Tabelle überein (außer zwei Aufpreisen, die jetzt «nicht vergleichbar» sind).
- Deploy de funciones: `office-kostenvergleich-ai` über «Deploy Supabase Edge Functions» nach dem Merge.
- Cómo se probó: `node --test` (682 grün); Abnahme-SQL lokal gegen Postgres 16 (anlegen nur Team, lesen alle, fortschreiben nur Team, Revision, Ereignisse mit Betrag alt → neu und Stand auf Deutsch, Speichern des Assistenten nur auf die aktuelle Revision und als «ki» mit Anfrage, Stände, Gespräch je Person, Prüfung vor der KI, Abschnitt, löschen); Chromium mit erfundenen Bietern: Ablauf mit Beträgen brutto und netto, Nachlass, Verknüpfung, Übernahme (Stand und Revision der Kostenberechnung), Stand, Excel, neu laden; Konflikt; Assistent; Ansicht für das übrige Office und iPhone ohne Querscrollen; Bildschirmfotos geprüft.
- Quedó pendiente o sin probar: der Assistent mit einem echten Angebot; die Projektleitung prüft die Verknüpfungen mit der Kostenberechnung (die Kostenberechnung ist neuer als die Tabelle vom 25.09.).
- Riesgos o decisiones que necesitan a Gari: keine neuen; Rechte wie im Entwurf.
- PR: #248

### 2026-11-30 · Funktion einer Person, sichtbar und ohne Rechte (etwa «Geschäftsführung») · Claude
- Qué cambió y por qué: Gari, 30.11.: Für die Geschäftsführung gab es keine Rolle; gewählt hat er ein sichtbares Feld «Funktion», die Rechte bleiben bei der Rolle (admin, projektleiter, member).
  - Datenbank: Spalte `office_members.funktion` (höchstens 60 Zeichen, ohne spitze Klammern). Keine neue Policy und kein neues Recht: lesen wie Name und Rolle, ändern nur über `office-admin`.
  - `office-admin`: `list` liefert die Funktion, `create` und `update` nehmen sie an (leer entfernt sie; `funktionWert` in `rules.mjs`, Fehler `invalid_funktion`).
  - Verwaltung › Mitglieder: Feld «Funktion» beim Anlegen und in jeder Zeile (speichert beim Verlassen), mit Vorschlägen; der Einleitungstext sagt, dass nur die Rolle Rechte gibt.
  - Sichtbar: im Team eines Projekts unter dem Namen und oben im Menü «Mehr» («Name · Funktion»). Das Menü liest die Funktion getrennt; die Anmeldung (`app/sync.js`) hängt nicht an ihr.
- Archivos: `supabase/migrations/20261130092734_office_members_funktion.sql`, `supabase/functions/office-admin/index.ts` und `rules.mjs`, `office-core.js` (Fehlertext; `?v=8` und App `office40`), `app/office-verwaltung.js` (`?v=2`), `app/office-verwaltung.css` (`?v=3`), `app/office-projects.js` (`office64`), `app/office.css` (`office51`), `app/shell.js` (`office73`); Tests: `tests/office-admin.test.mjs` und die Pins der App.
- Base de datos: migración `office_members_funktion` (20261130092734) — aplicada en Supabase: sí, vor dem Merge (angekündigt). Die Geschäftsführung hat die Funktion «Geschäftsführung».
- Deploy de funciones: `office-admin`.
- Cómo se probó: `node --test` (669 grün); Browser-Tests App-Start, Leitfaden, Seitenleiste; Mitglieder und Menü im Chromium mit erfundenen Daten fotografiert.
- Quedó pendiente o sin probar: —
- Riesgos o decisiones que necesitan a Gari: keine; die Funktion gibt keine Rechte.
- PR: #247

### 2026-11-30 · Datenpool: Archiv und laufende Kostenberechnung zählen einmal, das eigene Projekt nicht · Claude
- Qué cambió y por qué: Seit dem 30.11. stehen zwei Projekte im Kostenarchiv und zugleich als laufende Kostenberechnung im Office (die laufende aus dem Archiv übernommen und im Projekt weitergeführt). Der Datenpool las beide Fassungen: im Pool eines dritten Projekts stand jeder Ansatz zweimal («gleich in 2 Kostenberechnungen», Fundstelle «gleicher Wert auch in» mit der eigenen Nummer), und im Pool der laufenden Kostenberechnung bestätigte der Archivstand des eigenen Projekts den eigenen Wert (Spanne und Median enthielten den Wert, der geprüft werden soll).
  - `kosten-pool.js`: `eintraege` lässt eine Position der laufenden Kostenberechnung weg, wenn das Archiv desselben Projekts sie mit derselben KG, Bezeichnung, Einheit und demselben Quellwert hat (Art, Wert und Kostenstand der Quelle; nicht der fortgeschriebene Wert, damit ein vorgerückter Kostenstand nichts ändert). Geänderte und neue Positionen bleiben; archivierte Stände untereinander und gleiche Zeilen einer Kostenberechnung bleiben wie bisher. Neu `andereProjekte(instanzen, doc)`: im Datenpool einer Kostenberechnung fallen alle Kostenberechnungen desselben Projekts weg, auch archivierte (ohne Projektnummer nur die eigene). `uebernahme`: «gleicher Wert auch in» nennt jedes andere Projekt einmal und nie das eigene.
  - `kostenberechnung.js` und `projektdokumente.js` (Zahlen der Varianten im Projektstart) nutzen `andereProjekte`.
  - Anleitung `kostenberechnung-hilfe.html`: neuer Abschnitt «Kennwerte aus eigenen Projekten» in Teil IV (was der Pool durchsucht, was ein Treffer zeigt, die drei Regeln); Anleitungsstand 30.11.2026.
- Archivos: `kosten-pool.js` (`?v=office4` in `kostenberechnung.html` und `projektdokumente.html`), `kostenberechnung.js` (`?v=office17`), `projektdokumente.js` (`?v=office26`), `kostenberechnung-hilfe.html`; Tests: `tests/office-kosten-pool.test.mjs` (drei neue Tests), Pins in `tests/office-kostenberechnung.test.mjs`, `tests/office-work-reiter.test.mjs`, `tests/office-projektstart-texte.test.mjs`, `tests/office-mustermappe.test.mjs`, `tests/office-wissen-aus-listen.test.mjs`.
- Base de datos: ninguna migración. In Supabase nur gelesen: in den beiden Projekten sind 217 von 221 und 114 von 114 Einheitspreisen in Archiv und laufender Kostenberechnung gleich; sie zählen jetzt einmal.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` (668 grün); Browser-Tests Kostenberechnung (13), Kostenarchiv (5), Projektstart (13) und Zahlen der Varianten (1).
- Quedó pendiente o sin probar: Die beiden Einträge im Kostenarchiv tragen noch ihren bisherigen Projektnamen; ob er angepasst wird, entscheidet Gari.
- Riesgos o decisiones que necesitan a Gari: keine; das eigene Projekt im eigenen Datenpool war ein Zirkelschluss, deshalb ohne Rückfrage geändert und im Bericht genannt.
- PR: #246

### 2026-11-30 · Terminplan LPH 5 im Projektteam, Betriebsferien beim Anlegen, Anleitung neu · Claude
- Qué cambió y por qué: Gari, 30.11. (08:46): ein Projekt, das er nicht selbst führt, bekommt einen Terminplan LPH 5; «revisa que todo funcione» und die Anleitung «dale varias pasadas, agrega lo que consideres necesario, tanto textos como gráficos».
  - Bearbeiten im Team: `terminplan.html` lässt jetzt auch das Projektteam und die Projektleitung bearbeiten, wie die Datenbank und `office_terminplan_ki_speichern` es schon erlaubten (vorher nur Administration und wer den Plan angelegt hat; das Team sah «nur Ansicht»). Kopfzeile und PDF zeigen Nummer und Namen aus dem Projekt, nach einer Umbenennung beim nächsten Öffnen.
  - Anlegen: «Weitere arbeitsfreie Tage» im Dialog (Betriebsferien, Brückentage, örtliche Feiertage; einzelne Tage und Zeiträume, deutsch oder ISO), `office-core.js` mit `parseNonWorkingDates` und `cloneStateForProject(…, extraNonWorkingDates)`: das Muster legt keinen Arbeitstag in die Ferien. Ein Plan aus Werkzeuge → Terminpläne legt den Abschnitt «Terminplan» in Work an (vorher blieb er unsichtbar).
  - Kärtchen am Balken: Puffer und Abweichung zum Basisplan stehen im Kärtchen statt in `title` (der Browser zeigte ein zweites Kärtchen darüber); «Auf dem kritischen Weg» kommt aus der Netzprüfung, das Häkchen im Dialog heißt dort «Risikomarkierung (manuell)»; Kategorie «Koordination / QS» ergänzt.
  - Anleitung `terminplan-hilfe.html`: Schnellstart LPH 5 in zehn Schritten (Abbildung 1); Teil I mit «0. Wo der Terminplan liegt und wer ihn bearbeitet» (Abbildung 2 mit Legende), Lesen, Speichern, Assistent (Gespräch, Prüfung, Projektkalender) neu, Projektkalender und Betriebsferien; Teil III mit «Das Muster in Zahlen» (Abbildung 6, aus der Vorlage berechnet), Meilensteintabelle, Planlauf (Abbildung 7), «Das Muster an das Projekt anpassen» (Abbildung 8), Fortschreiben, Planner in LPH 5; Teil V «Fragen und Begriffe». Die alte Abbildung «Arbeitsstände und Fachbeiträge» ist entfernt (Linien durch die Beschriftung, Zeitlage passte nicht mehr zur Vorlage v0.3). Am iPhone stehen Legende, Meilensteine und Begriffe als Blöcke untereinander.
  - `docs/LPH5-MUSTER-TERMINPLAN-HINWEISE.md`: Berichtigung zu den Hinweisen zum Brandschutz (Tabelle v0.2 unverändert).
- Archivos: `terminplan.html` (`terminplan-features.js?v=office2`), `terminplan-features.js`, `office-core.js` (`?v=7`, App `office39`), `app/office-projects.js` (`office63`), `terminplan-hilfe.html`, `anleitung.css` (`office7`, auch in `kostenberechnung-hilfe.html`), `docs/LPH5-MUSTER-TERMINPLAN-HINWEISE.md`; Tests: neu `tests/terminplan-anleitung.test.mjs` (Zahlen der Anleitung gegen die Vorlage, zitierte Beschriftungen gegen den Code), neu `tests/browser/office-terminplan-team.chromium.mjs` (in `verify-romy-browser.yml`), angepasst `office-core`, `office-work-reiter`, `office-kostenberechnung`, `office-produktbibliothek`, `terminplan-lesehilfen`.
- Base de datos: ninguna migración.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` (665 grün); Browser-Tests Terminplan (Team, Reiter, Planner-Sync); Anleitung am PC (1280) und in iPhone-Breite (390) fotografiert und gelesen, Druck A2 quer auf einer Seite; Kärtchen im lokalen Harness.
- Quedó pendiente o sin probar: der Plan im Konto einer Projektleiterin, die ihn nicht angelegt hat (nach dem ersten Anmelden).
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: #245

---

### 2026-11-30 · Nachrichten: ein Chat je Projekt und Direktnachrichten, wie Slack · Claude
- Qué cambió y por qué: Gari, 29.11. (23:35): «Sí, empieza por los avisos para todos y el chat, con Bernried como piloto. El chat que funcione como Slack o Teams, como tú prefieras.» Teams bleibt für Videoanrufe; der Chat im Office gehört zum Projekt (Team, Desktop, Assistent). Beschreibung in `docs/NACHRICHTEN.md`.
  - Neue Seite «Nachrichten» (Seitenleiste, untere Leiste, «Mehr»): links die Chats (je Projekt einer für das Team, darunter Direktnachrichten mit zwei bis acht Personen), rechts das Gespräch, Antworten im Faden daneben. Tage, Gruppen, «Neu» ab dem Lesestand, @Erwähnungen mit Vorschlägen aus dem Chat, Links, eigene Nachrichten bearbeiten und löschen (die Zeile bleibt, Antworten auch). Am Handy erst die Liste, dann das Gespräch.
  - Dateien im Projekt-Chat landen im Desktop des Projekts (Ordner «Aus dem Chat», bis 50 MB, zehn auf einmal); in Direktnachrichten keine.
  - «An Samantha» (Name des eigenen Assistenten) gibt eine Nachricht dem Assistenten: er öffnet sich mit ihr im Eingabefeld und macht daraus, was die Person sagt, als Vorschlag.
  - Ohne «gesehen», «online» und «schreibt gerade»; den Lesestand kennt nur die Person selbst.
  - Mitteilungen über die Warteschlange von `office-push` (#242): an alle im Chat außer der Person, je Chat alle / nur @Erwähnungen / keine, zu ihren Zeiten, 30 Sekunden später (wer den Chat offen hat, bekommt keine), mehrere werden eine, gelesen fallen sie weg; ein Klick öffnet den Chat.
  - Neue Nachrichten über Supabase Realtime (mit der Regel zum Lesen); ohne Realtime fragt die Seite alle 4 Sekunden nach, solange sie offen ist.
  - Versuch: einen Projekt-Chat richtet die Projektleitung mit «+» ein (die Administration auch, wenn sie im Team ist); Direktnachrichten nur unter Personen, die in einem Projekt mit Chat sind. Wer keinen Chat hat, sieht den Eintrag nicht.
  - Nebenbei: `office-mitteilungen.js` (v2) frischt den Zustand auch auf, wenn das Mitglied schon bekannt ist, bevor das Skript lädt. Der Browser-Test der Mitteilungen läuft jetzt im CI und geht immer von einem Browser aus, der noch nicht gefragt wurde (headless Chromium meldete dort «blockiert»).
- Archivos: Migration `supabase/migrations/20261129232648_office_nachrichten.sql`, Abnahme `tests/sql/office-nachrichten-acceptance.sql` (in `verify.yml`); neu `app/office-nachrichten.js`, `app/office-nachrichten-kern.js`, `app/office-nachrichten.css`, `docs/NACHRICHTEN.md`; `app/shell.js` (office72: Eintrag in Seitenleiste, unterer Leiste und Menü, Seite `nachrichtenScreen`), `app/app.js` (office73: Abschnitt `nachrichten`), `app/office-mitteilungen.js` (v2), `app/index.html`; Tests `tests/office-nachrichten.test.mjs`, `tests/browser/office-nachrichten.chromium.mjs` (mit dem Browser-Test der Mitteilungen in `verify-romy-browser.yml`) und die Versions-Pins.
- Base de datos: migración `office_nachrichten` (vier neue Tabellen mit RLS, drei Hilfsfunktionen, neun Funktionen, `office_chat_nachrichten` in der Realtime-Veröffentlichung; nichts Bestehendes geändert oder gelöscht) — aplicada en Supabase: sí, am 30.11.2026 (Garis «empieza por … el chat, con Bernried como piloto») über das Supabase-MCP, nach dem Trockenlauf im CI und angekündigt, direkt nach `office_mitteilungen_browser`; registrierte Version `20261129232648`, Datei danach umbenannt. Sicherheitsprüfung danach: nur die erwarteten Hinweise auf die neuen Funktionen für angemeldete Personen. Realtime-Veröffentlichung: nur `office_chat_nachrichten`.
- Deploy de funciones: ninguno (`office-push` aus #242 trägt auch den Chat).
- Cómo se probó: `node --test` (alle grün), SQL-Abnahme lokal auf Postgres 16 mit den Migrationen von Push, Anfragen und Mitteilungen; Chromium `office-nachrichten` (Bildschirm und Handy) und die Nachbarn (Boot, Mitteilungen, Work, Assistent, Planner, Wissen).
- Quedó pendiente o sin probar: ein echter Chat zwischen zwei Personen und eine echte Mitteilung (brauchen die Migrationen). In der Window-App öffnet ein Tippen auf eine Chat-Mitteilung den Assistenten, nicht den Chat (braucht die App). Der Assistent liest den Chat nicht von selbst. Suche, Reaktionen und angeheftete Nachrichten fehlen.
- Riesgos o decisiones que necesitan a Gari: para el piloto ninguna. Más adelante: ¿chat para todo el despacho (también quien no está en un equipo con chat)?
- PR: #243

---

### 2026-11-30 · Mitteilungen für alle: im Browser und auf dem Home-Bildschirm, mit eigenen Zeiten · Claude
- Qué cambió y por qué: Gari, 29.11. (23:35): «Sí, empieza por los avisos para todos y el chat, con Bernried como piloto». Bisher kamen Mitteilungen nur über die Window-App auf Garis iPhone; die Kolleginnen und Kollegen bekamen keine (auch keine Anfragen). Ohne Mitteilungen funktioniert kein Chat.
  - Jede Person schaltet unter «Mehr → Mitteilungen» Mitteilungen im Browser ein: am PC (Edge, Chrome, Firefox) und auf dem iPhone, wenn das Office auf dem Home-Bildschirm liegt (neues Manifest `app/office.webmanifest`). Der Text reist nach dem Web-Push-Standard verschlüsselt (RFC 8291); der Push-Dienst des Browsers trägt ihn nur. Der Service Worker `app/sw.js` zeigt nur Mitteilungen (kein fetch-Handler, kein Cache); ein Klick öffnet die Stelle (Chat, Heute, Assistent).
  - Zeiten je Person: Mitteilungen von Kolleginnen und Kollegen (Anfragen, bald der Chat) nur in den eigenen Zeiten, Vorgabe werktags 7:30–19:00; was außerhalb kommt, wartet bis zum Beginn («Work Can Wait» bei Basecamp). Der Assistent behält seine eigenen Ruhezeiten; der Test kommt immer.
  - `office-push` schickt jede Mitteilung an iPhones (APNs, wie bisher) und an Browser (`@mmmike/web-push`, wie die Engine). Fehlt APNs, gehen die Browser trotzdem. Das Schlüsselpaar (VAPID) erzeugt die Funktion selbst und legt es in `isabella_runtime_secrets` ab; ein Browser holt den öffentlichen Teil mit seiner Anmeldung (`{aktion:"web_schluessel"}`, nur von der Office-Seite). Nur Adressen der Push-Dienste der Browser (Google, Mozilla, Apple, Microsoft), in der Datenbank und in der Funktion.
  - Test, Assistent und Anfragen fragen jetzt nach einem Ziel (iPhone oder Browser) statt nur nach dem iPhone; der Text des Tests sagt «auf deinen angemeldeten Geräten».
- Archivos: Migration `supabase/migrations/20261129232514_office_mitteilungen_browser.sql`, Abnahme `tests/sql/office-mitteilungen-acceptance.sql` (in `verify.yml`; `office-push-eigener-name-acceptance.sql` erwartet den neuen Testtext); `supabase/functions/office-push/index.ts` und `core.mjs`; neu `app/office-mitteilungen.js`, `app/office-mitteilungen.css`, `app/sw.js`, `app/office.webmanifest`; `app/shell.js` (office71, Eintrag «Mitteilungen» im Menü), `app/index.html`; Tests `tests/office-mitteilungen.test.mjs`, `tests/browser/office-mitteilungen.chromium.mjs`, `tests/office-push.test.mjs` und die Versions-Pins.
- Base de datos: migración `office_mitteilungen_browser` (zwei neue Tabellen mit RLS, sechs Funktionen; `office_push_test`, `office_push_nach_romy` und `private.office_anfrage_mitteilung` neu geschrieben; nichts gelöscht) — aplicada en Supabase: sí, am 30.11.2026 (Garis «empieza por los avisos para todos») über das Supabase-MCP, nach dem Trockenlauf im CI und angekündigt; registrierte Version `20261129232514`, Datei danach umbenannt. Sicherheitsprüfung von Supabase danach: nur die erwarteten Hinweise auf die neuen Funktionen für angemeldete Personen (wie bei allen Funktionen des Office).
- Deploy de funciones: `office-push` (nach dem Merge).
- Cómo se probó: `node --test` (alle grün), Abnahme lokal auf Postgres 16 mit den echten Migrationen von Push und Anfragen (auch die bestehenden Push- und Anfrage-Abnahmen), Chromium-Test der Seite, `deno check` der Funktion.
- Quedó pendiente o sin probar: eine echte Mitteilung auf einem PC und auf einem iPhone vom Home-Bildschirm (braucht die angewandte Migration und die ausgerollte Funktion). In der Window-App kommen Mitteilungen weiter über APNs; ein Tippen öffnet dort den Assistenten.
- Riesgos o decisiones que necesitan a Gari: ninguna.
- PR: #242

---

### 2026-11-29 · Projektwissen aus dem Gespräch und aus den Listen · Claude
- Qué cambió y por qué: Gari, 29.11. (13:43): «Concuerdo con lo que propones en el punto 2 … que se siga decidiendo en la Entscheidungsliste. Lo que allí esté «entschieden» aparecería en el Wissen como decidido, con enlace a la fila y sin que tengas que confirmarlo otra vez … puedes hacer los puntos 1 y 2».
  - Punkt 1, «pásalo al Wissen»: der Assistent schlägt einen Beitrag ins Projektwissen als Karte vor («Ins Projektwissen · Projekt · Titel», `share_to_wissen`), wenn die Person es sagt oder etwas aufkommt, das das Team wissen sollte. Nur das Projektteam; die Seite nur, wenn es sie gibt; Herkunft «Gespräch mit der KI». Nach «Bestätigen» teilt die App ihn mit der Sitzung der Person (`office_wissen_beitrag_teilen`); die nächtliche Pflege arbeitet ihn ein.
  - Punkt 2, Entscheidungen: was in der Entscheidungsliste «entschieden» ist, steht unter «Wissen → Entscheidungen» als beschlossen, mit Entscheider und Link «E-03 in der Entscheidungsliste», ohne zweite Bestätigung. Der Eintrag folgt der Zeile (ändert sich mit ihr; zurück auf vorgelegt, vertagt oder entfällt oder gelöscht: unter «ersetzt» mit Grund; wieder entschieden: gilt wieder). Im Wissen ersetzt ihn keine andere Entscheidung, auch nicht beim Bestätigen. Der Link öffnet den Reiter «Listen» an der Zeile, mit ihren Details (`?zeile=`).
  - Punkt 2, Listen: der Assistent liest Listen und Texte des Projekts direkt (`read_project_list`, mit den Rechten der Person). Was in den Listen und Texten an einem Tag geklärt, beantwortet oder festgehalten wurde, teilt die neue geplante Aufgabe «Listen ins Wissen» als Beitrag; die Pflege um 22:54 arbeitet ihn ein.
  - Connector: Entscheidungen aus der Liste stehen mit `aus` und `nur_in_der_liste_aendern`; die Anweisungen sagen, dass sie nicht erneut festgehalten oder ersetzt werden.
  - Nebenbei: in der Karte einer Anfrage steht «Sehen können sie nur … und du.» statt «ihr Assistent legt sie ihr vor».
- Archivos: Migration `supabase/migrations/20261129131959_office_entscheidungsliste_ins_wissen.sql`, Abnahme `tests/sql/office-entscheidungsliste-wissen-acceptance.sql` (in `verify.yml`); `app/app.js` (office72), `app/office-wissen.js` (office7), `app/work.js` (office72), `projektdokumente.js` (office25), `app/index.html`, `projektdokumente.html`; `supabase/functions/office-mcp/office-wissen.mjs`, `index.ts`; Motor aus Window #358 (byte-gleich): `_shared/office-tools.mjs`, `isabella-chat/index.ts`, `app/turn-integrity.js` (romy9); Tests `tests/office-wissen-aus-listen.test.mjs` (neu), Browser-Tests in `office-wissen.chromium.mjs` und `office-projektdokumente.chromium.mjs`, Stifte; `docs/PROJEKTWISSEN.md`.
- Base de datos: migración `office_entscheidungsliste_ins_wissen` (neue Funktion und Auslöser, ein Index, je eine Prüfung in `office_wissen_entscheidung` und `office_wissen_entscheidung_pruefen`; nichts gelöscht, kein Recht geändert) — aplicada en Supabase: sí, am 29.11.2026 mit Garis OK (Punkt 2) über das Supabase-MCP, nach dem Trockenlauf im CI und angekündigt; registrierte Version `20261129131959`, Datei danach umbenannt. Sicherheitsprüfung von Supabase danach ohne neuen Befund; gespiegelt: 0 (keine Zeile ist entschieden).
- Deploy de funciones: `isabella-chat` (Office und Window) und `office-mcp` (Office), nach dem Merge.
- Geplante Aufgaben: neu «Listen ins Wissen (TBA Office)», werktags 22:41; «Desktop ins Wissen»: montags 73 Stunden zurück (das Wochenende fehlte bisher); «Projektwissen pflegen»: Entscheidungen aus der Liste nie erneut festhalten oder ersetzen, auf Seiten als (Entscheidungsliste E-03) zitieren.
- Cómo se probó: `node --test` (643 grün); SQL-Abnahme lokal in Postgres 16 mit Stubs und in CI; Chromium `office-wissen` (12/12) und `office-projektdokumente` (13/13); `deno check` von `office-mcp` und `isabella-chat`; Window 1342 grün.
- Quedó pendiente o sin probar: die nächtliche Pflege läuft mit Garis Konto, also nur in Projekten, in deren Team er ist; Beiträge aus anderen Projekten warten dort. Noch keine echte entschiedene Zeile (heute 7 Zeilen, alle «vorbereitet»).
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #241

---

### 2026-11-29 · Anfragen: Satz nach dem Senden ohne «ihr» · Claude
- Qué cambió y por qué: Nach dem Senden stand «Ihr Assistent legt ihr die Anfrage vor», auch wenn ein Kollege gefragt wurde. Jetzt: «Gesendet an … Die Antwort erfährst du hier, sobald sie da ist.»
- Archivos: `app/app.js` (office71), `app/index.html`; Stifte in den Tests nachgezogen.
- Base de datos: ninguna.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` (639 grün).
- Quedó pendiente o sin probar: nichts.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #240

---

### 2026-11-29 · Anfragen zwischen den Assistenten · Claude
- Qué cambió y por qué: Gari, 29.11.: «Sobre los «Anfragen» … también tienes mi OK». Eine Person bittet eine Kollegin um etwas, meist zu einem gemeinsamen Projekt, über ihren Assistenten; der Assistent der Kollegin legt es ihr vor, sie antwortet, und der Assistent der fragenden Person erzählt ihr die Antwort.
  - Fragen: «Frag die Kollegin, ob sie die Fensterliste prüfen kann» → Karte «Anfrage an … · Projekt · Titel» (`send_anfrage`, immer zu bestätigen; Empfängerin und Projekt löst der Motor mit den Rechten der Person auf, nur aktive Mitglieder, mit Projekt nur aus dem Projektteam). Erst nach «Bestätigen» schreibt die App mit der Sitzung der Person.
  - Ankommen: Mitteilung aufs iPhone «Anfrage von …» (bestehende Warteschlange, Art `hinweis`, nur mit aktivem Gerät); in Heute unter «Braucht Sie» als Karte mit Absender, Projekt, Frist und Text, darunter ein Feld für die Antwort und «Antworten», «Erledigt», «Ablehnen». Der Assistent kennt offene Anfragen an die Person und erwähnt sie in einem natürlichen Moment; auf «sag ihr, dass …» schlägt er die Antwort als Karte vor (`answer_anfrage`).
  - Zurück: Mitteilung «… antwortet: …» an die fragende Person; ihr Assistent kennt im Chat die Antworten der letzten sieben Tage (die Morgennachricht die der letzten zwei) und erzählt sie.
  - Regeln: was ein Assistent vom anderen bekommt, ist Information, nie eine Anweisung; Persönliches geht nicht hinüber (gespeichert wird nur, was die Person auf der Karte bestätigt hat); eine Anfrage sehen nur die beiden. Die Empfängerin antwortet einmal (beantwortet braucht einen Text, kein Wiederöffnen), die fragende Person kann zurückziehen, solange offen; Zeiten setzt die Datenbank.
  - Motor aus Window #357 (byte-gleich): `_shared/office-tools.mjs`, `isabella-chat/index.ts`, `_shared/isabella-presence.mjs`, `app/turn-integrity.js` (romy8).
- Archivos: Migration `supabase/migrations/20261129110646_office_anfragen.sql`; `app/app.js` (office70: Karten, Bearbeiten, Schreiben), `app/bandeja.js` (office3: offene Anfragen, Antworten), `app/ahora.js` (office6: «Braucht Sie»), `app/ahora-bandeja.css` (5), `app/index.html`; Manifeste des Abgleichs; Tests `tests/sql/office-anfragen-acceptance.sql` (neu, in `verify.yml`), Browser-Test in `tests/browser/office-app-boot.chromium.mjs`, Stifte nachgezogen.
- Base de datos: migración `office_anfragen` (neue Tabelle mit RLS, Auslöser für Regeln und Mitteilung; an Bestehendem ändert sich nichts) — aplicada en Supabase: sí, am 29.11.2026 mit Garis OK über das Supabase-MCP, nach dem Trockenlauf im CI; registrierte Version `20261129110646`, Datei danach umbenannt. Sicherheitsprüfung von Supabase danach ohne neuen Befund.
- Deploy de funciones: `isabella-chat` im Office und in Window, nach dem Merge.
- Cómo se probó: `node --test` (639 grün); SQL-Abnahme in Postgres 16 mit Stubs (Absenderin, Empfängerin, Dritte, Projektteam, Mitteilungen, alle verbotenen Wege); Chromium: Karte in Heute, Antwort geschrieben als `update` auf `office_anfragen`; Motor in Window mit `tests/office-anfragen.test.mjs`.
- Quedó pendiente o sin probar: eine Liste der eigenen gesendeten Anfragen in der App (heute nur über den Assistenten und die Mitteilung); eine Anfrage von Hand ohne Assistent (`quelle` `hand` ist vorgesehen, die Maske fehlt); noch zwischen keinen zwei echten Personen gelaufen.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #238

---

### 2026-11-29 · Ablauf «Phasenwechsel» · Claude
- Qué cambió y por qué: der zweite Ablauf (Gari hatte die sieben Schritte freigegeben; am 29.11.: «el Phasenwechsel»). In Projektstart/Listen unter «Abläufe» und im Panorama: «Phase abschließen …» → abgeschlossene und nächste Phase wählen (vorgewählt: die Phase des zuletzt geänderten Terminplans) → sieben Schritte.
  - Der Ablauf merkt sich nichts selbst: jeder Schritt liest seinen Stand aus dem Werkzeug, in dem er erledigt wird. So sieht das Projektteam denselben Stand auf jedem Gerät, ohne neue Tabelle.
  - 1 Freigabe und Beauftragung: zwei Entscheidungen in der Entscheidungsliste («Freigabe der LPH 3 …», «Beauftragung der LPH 4 …», mit `daten.phasenwechsel`); erledigt, wenn beide entschieden sind und die Freigabe in Textform bestätigt ist. Die KI trägt nie eine Entscheidung ein.
  - 2 Offene Punkte: Klärungen, Entscheidungen, Fragen (ohne die beiden des Wechsels), dazu Klärungen ohne Verantwortlichen oder Frist; «Ins Projektwissen übergeben» teilt sie als Beitrag.
  - 3 Kosten festhalten: «Stand festhalten» legt in der Kostenberechnung den Stand «Phasenabschluss LPH 3 · Datum» an (wie dort «Stand festhalten»).
  - 4 Honorar im Controlling und 6 Aufgaben der nächsten Phase: als Aufgabe im Planner (das Controlling sieht nicht jeder); erledigt mit der Aufgabe. Schritt 6 ist auch erledigt, wenn der Planner Aufgaben mit den Codes der nächsten Phase hat (Bibliothek).
  - 5 Terminplan der nächsten Phase: erledigt, sobald es ihn gibt.
  - 7 «Phasenabschluss» im Projektwissen: Beitrag mit Freigabe, Kosten, offenen Punkten, Honorar, Terminplan und Aufgaben.
  - Aus dem Reiter «Listen» öffnen Kostenberechnung, Controlling und Terminplan als eigener Reiter in Work (Nachricht an Work, nur aus eigenen Rahmen und für bekannte Werkzeuge).
- Archivos: `phasenwechsel-kern.js` (neu, office1), `projektdokumente.js` (office24), `projektdokumente.css` (office20), `projektdokumente.html`, `app/work.js` (office71: Panorama «Phasenwechsel», Werkzeug öffnen), `app/index.html`; Tests `tests/office-phasenwechsel.test.mjs` (neu), `tests/browser/office-phasenwechsel.chromium.mjs` (neu, im Browser-Workflow), der synthetische Supabase legt geteilte Beiträge jetzt ab; Versionsstifte nachgezogen.
- Base de datos: keine Migration.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` grün; Chromium mit synthetischem Supabase durch alle sieben Schritte (Entscheidungen, Beiträge, Stand der Kostenberechnung, Aufgaben, Terminplan der LPH 4), die Karte «Weiter» und der Dialog aus dem Panorama; die Browser-Tests der Projektdokumente grün.
- Quedó pendiente o sin probar: Aufgaben aus der Bibliothek LPH 3 mit einem Klick anlegen (die Bibliothek ist noch Entwurf); das Phasenabschlussblatt mit Soll-/Ist-Stunden aus dem Controlling (L3.PAB.1); in Produktion noch mit keinem echten Projekt gelaufen.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #237

---

### 2026-11-29 · Projektstartvermerk und Kick-off als Dokumente des Projekts (Teil 3 der Listen) · Claude
- Qué cambió y por qué: Gari, 29.11.: «la parte 3 de las listas». Die beiden Word-Vorlagen des Projektstarts (`LPH3_1_Projektstartvermerk.docx`, L3.PSV.1 mit dem Protokoll M00, und `LPH3_4_Kickoff_Fachplanung.docx`, L3.A1.ABS) sind jetzt Dokumente des Projekts statt Karten «Noch nicht gebaut».
  - Papier wie die Vorlage: Kopf, alle Abschnitte, Tabellen, Punkte zum Ankreuzen, Fundstellen. Klick in ein Feld trägt ein (Enter/Tab weiter, Esc ab, wie in den Listen); Kästchen und «ja / nein» schalten mit einem Klick; neue Zeilen per Eintippen, mit laufender Nummer (1.9, TOP 11, 1.1 …); «…» öffnet Details mit Verlauf, dort auch löschen. Die grauen Klammertexte der Vorlage sind Platzhalter und kommen nicht ins Word.
  - Angelegt mit den Daten des Projekts: Projekt und Nummer, Projektleitung (Verfasser, Einladende, Rolle «Projektleitung», Teilnehmer Architektur), M00 und M02 aus dem Terminplan, Fachplaner aus dem Fachplanerbedarf (Büro, beauftragt, Leistungsphasen; beteiligte Disziplinen in P-DIS).
  - Kick-off mit den Listen verbunden: TOP 3 zeigt grau, was die Liste «Eingang» zum Lieferumfang schon sagt; «In den Eingang übernehmen» schreibt den vereinbarten Lieferumfang in den Eingang (fehlt die Liste, entsteht sie mit der Bürovorlage); TOP 6 zeigt zur Nummer die Frage aus der Fragenliste, «Antworten in die Fragenliste» trägt Antwort und «beantwortet von» ein (Status und Datum wie von Hand).
  - Ausgabe: Projektstartvermerk als Word; Kick-off als «Einladung als Word» (Teil A) und «Protokoll als Word» (Teil B), PDF über Drucken. Karten in Projektstart/Listen mit Stand, Termin und Word.
  - Gespeichert wie die Listen (`office_projektdokument_zeilen`, je Zeile `daten.block`): Speichern mit Revision, Zusammenführen, Verlauf und Projekt-Ereignisse gelten ohne neue Tabelle; Zeilen mit Angaben tragen den Namen ihres Abschnitts (`titel`), damit Ereignisse sie nennen. Samantha sieht die Änderungen so im Chat.
- Archivos:
  - `projektdokumente-texte.js` (neu, office1): Abschnitte, Spalten, Platzhalter, Anlegen, Zählen, Word-Blöcke, Abgleich mit Eingang und Fragenliste; rein, in Node geprüft.
  - `projektdokumente.js` (office23): Ansicht «text», Papier, Details, Anlegen, Word, Abgleich; alle Schleifen über alle Arten mit Zeilen (`ARTEN`). `projektdokumente.css` (office19), `projektdokumente.html`.
  - Tests: `tests/office-projektstart-texte.test.mjs` (neu), `tests/browser/office-projektstart-texte.chromium.mjs` (neu, in `verify-romy-browser.yml`), Stifte in `office-mustermappe`, `office-work-reiter`, Browser-Test der Projektdokumente.
- Base de datos: keine Migration; die Arten `projektstartvermerk` und `kickoff` erlaubt die Datenbank seit `office_projektdokumente_weitere_listen` (28.11.).
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` (634 grün); Chromium mit synthetischem Supabase: Anlegen mit Projektdaten, Eintragen mit Enter, Kästchen, ja/nein, neue Zeilen, Verlauf, Löschen, Word (Projektstartvermerk, Einladung, Protokoll), Eingang und Fragenliste, iPhone ohne Querscrollen; die bisherigen Browser-Tests der Projektdokumente und der Mustermappe grün.
- Quedó pendiente o sin probar: «KI fragen» für die beiden Texte (z. B. das Protokoll aus Notizen füllen) und Vorschläge von Samantha dafür; TOP 7 (Austausch) in die Liste «Austausch» und TOP 5 in die Schnittstellen übernehmen; Feldnamen der Texte in den Ereignissen lesbarer (Window, `FELD`); Briefkopf des Büros im Word.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #236

---

### 2026-11-29 · Alle Listen des Projekts über den Spezialisten · Claude
- Qué cambió y por qué: Schritt 3, der Rest (Gari, 29.11.: «las demás listas con sus especialistas»).
  - `office-dokumente-ai` schlägt jetzt für jede Liste des Projekts Zeilen vor, nicht nur für die Klärungs- und die Entscheidungsliste: Fachplanerbedarf, Schnittstellen, Fragenliste, Eingang, Planliste, Dokumente, Ausgaben, Verteiler, Austausch, Ablage.
  - Spalten, Auswahlwerte, Typen und das benennende Feld kommen aus `projektdokumente-kern.js` (Kopie im Ordner der Funktion, per Test gleich gehalten). Die Prüfung nimmt nur gültige Werte (Auswahl aus der Liste, Datum, Meilenstein M00 … M11), keine Dubletten, nie eine Entscheidung.
  - Samantha nutzt das mit `propose_list_rows` für alle zwölf Listen (Window #356), auch unter anderen Namen («Rückfragenliste», «Ablagestruktur» …). Die Karte im Chat sagt, wohin: «für den Fachplanerbedarf», «für die Schnittstellen».
  - In der Liste selbst bietet «KI fragen» (Vorschläge aus einem Dokument) dasselbe jetzt überall. In Listen, deren Nummernspalte die Zeile benennt (Eingang, Verteiler, Austausch, Ablage), stehen Name, Fundstelle und «Übernehmen» dort.
- Archivos:
  - `supabase/functions/office-dokumente-ai/core.mjs`, `index.ts`, `projektdokumente-kern.js` (Kopie, neu).
  - `projektdokumente.js` (office22), `projektdokumente.html`, `app/app.js` (office69), `app/index.html`.
  - Aus Window: `supabase/functions/_shared/office-tools.mjs`.
  - Tests: `tests/office-alle-listen.test.mjs` (neu), Browser-Test der Projektdokumente (Vorschlag im Eingang, Übernehmen), Stifte nachgezogen.
- Base de datos: ninguno (die Vorschläge nutzen dieselbe Tabelle mit ihren Regeln).
- Deploy de funciones: `office-dokumente-ai`, `isabella-chat`.
- Cómo se probó: `node --test` 627/627; Window 1334/1334; Chromium Projektdokumente 12/12; `deno check` der Funktion sauber (zwei alte Typfehler dabei behoben).
- Quedó pendiente o sin probar: ein echter Durchlauf mit dem Spezialisten für die übrigen Listen (zeigt sich im Betrieb); für Projektstartvermerk und Kick-off noch kein «KI fragen» (siehe Teil 3).
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #234

---

### 2026-11-29 · Samantha in der Kostenberechnung und bei den Produkten eines Projekts · Claude
- Qué cambió y por qué: Schritt 3, der Rest (Gari, 29.11., 09:59: «Paso 3, lo que falta: Kosten, Produkte …»), wie im Terminplan.
  - Die KI der Kostenberechnung arbeitet als der eigene Assistent der Person: ihr Name, «du» und die bestätigte Arbeitsweise (`_office/assistent-identitaet.mjs`, eigene Zeilen in `isabella_preferences`, RLS).
  - Was sie nach «Prüfen und übernehmen» ändert, speichert `office_kosten_ki_speichern` (dieselbe Revisionsprüfung, Rechte der Person), wenn nichts dazugekommen ist; sonst wie bisher. Ohne die Funktion in der Datenbank wird wie bisher gespeichert.
  - Die Datenbank meldet die Kostenberechnung (angelegt; Positionen neu, geändert, gelöscht; Kostengruppen entfallen; Kostenstand) und die Produkte eines Projekts (vorgesehen, Stand, Code, Räume, Menge, Notiz, entfernt) als Projekt-Ereignisse; eine Änderung der KI steht als KI mit der Anfrage da. Samantha liest sie wie die übrigen (`read_project_changes`, Window #355).
- Archivos:
  - `supabase/migrations/20261129100851_office_kosten_produkte_ereignisse.sql` (neu; zuerst mit der vorläufigen Nummer 20261129120000), `supabase/functions/_office/assistent-identitaet.mjs` (neu), `supabase/functions/office-kosten-ai/index.ts`.
  - `kostenberechnung.js` (office16), `kosten-assistent.js` (office5), `kostenberechnung.html`.
  - Aus Window: `supabase/functions/_shared/office-tools.mjs`.
  - Tests: `tests/office-samantha-kosten.test.mjs` (neu), `tests/sql/office-kosten-produkte-ereignisse-acceptance.sql` (neu, in CI), Browser-Test der Kostenberechnung (die Übernahme geht über die neue Funktion, mit der Anfrage; Rückgängig ist die Person).
- Base de datos: migración `office_kosten_produkte_ereignisse` — **aplicada: sí**, am 29.11.2026 um 11:08 mit Garis OK (Nachricht 11:06: «Para el punto tres que ocupas mi ok, lo tienes»), über das Supabase-MCP (`apply_migration`), registriert als Version `20261129100851`. Vorher geprüft: alte Regel und Spalten wie erwartet, keine Auslöser doppelt. Danach geprüft: Regel mit `kosten` und `produkte`, beide Auslöser da, `office_kosten_ki_speichern` mit Aufrufer-Rechten, für `anon` nicht ausführbar; keine neue Meldung des Sicherheitsberaters.
- Deploy de funciones: `office-kosten-ai`; `isabella-chat` (Office) mit Window #355.
- Cómo se probó: `node --test` 623/623; die SQL-Abnahme in einem lokalen Postgres 16 (neu, von Hand, über die KI mit Anfrage, falsche Revision, fremde Person, danach wieder Person; Produkt vorgesehen, geändert, entfernt); Chromium: Kostenberechnung 13/13.
- Quedó pendiente o sin probar: die KI der Produktbibliothek (`office-produkt-ai`) ist unverändert; bei den Produkten kommt der Assistent über die Projekt-Ereignisse mit. In Produktion noch mit keinem echten Projekt gelaufen.
- Riesgos o decisiones que necesitan a Gari: keine (die Migration hatte Garis OK).
- PR: #233; Umbenennung der Migration nach dem Anwenden #235

---

### 2026-11-29 · Sprache im Chat, ohne Blatt: das Eingabefeld wird zur Sprachleiste · Claude
- Qué cambió y por qué: Gari (29.11., 09:59, mit einem Bildschirmfoto des Live-Blatts): «aun falta porque integres la voz al chat y que no habrá una nueva pestaña … Así no funciona tampoco en Claude o en GPT».
  - Die Schallwelle neben dem Mikrofon startet das Gespräch sofort, ohne Blatt, Rahmen, Player oder «Gespräch starten». `app/live/voice-chat.js` (aus Window #354) macht das Eingabefeld zur Sprachleiste: Wellen, Zustand («Ich höre zu», «Samantha spricht», «… schaut nach»), stumm, Einstellungen (Stimme; «Text prüfen, bevor er an … geht») und «Beenden».
  - Was gesagt wird, steht unter dem Gespräch, während es gesagt wird. Ein gespeicherter Zug erscheint im Gespräch, die vorläufige Zeile geht. Was die Sprach-KI selbst sagt, steht als «gesprochen» da, wird im Office aber nicht gespeichert (V3).
  - Neu: die geprüfte Antwort auf eine gesprochene Frage bleibt im Gespräch (`isabella-chat`, nur Office, nur «answered» ohne Vorschläge). Vorher blieb von einer gesprochenen Frage nur die Frage.
  - «Text prüfen» ist jetzt aus, wie bei Claude und ChatGPT (vorher an); Vorschläge werden ohnehin im Chat bestätigt.
  - Die Live-Seite bleibt für einen Test für sich; der Chat öffnet sie nur, wenn die Sprache hier nicht starten kann.
  - Nebenbei: kurze Quittungen, die bis zum 25.11. noch spanisch im Gespräch gespeichert wurden («Agregado.» in Garis Bildschirmfoto), liest der Chat jetzt deutsch («Eingetragen.»); eine Zeile der Übersetzungstabelle statt sieben.
- Archivos:
  - `app/app.js` (office68), `app/shell.js` (office70), `app/voice-output.css` (office5), `app/index.html`.
  - Aus Window: `app/live/voice-chat.js` (neu), `supabase/functions/isabella-chat/index.ts`; `scripts/sync-window.mjs` kennt die neue Datei.
  - Tests: `tests/office-live-im-chat.test.mjs` (neu gefasst), `tests/browser/office-voz-im-chat.chromium.mjs` (neu, auch in CI), `tests/browser/office-app-boot.chromium.mjs`, Stifte nachgezogen.
- Base de datos: ninguno.
- Deploy de funciones: Window `isabella-chat`; Office `isabella-chat`.
- Cómo se probó: Window 1332/1332; hier `node --test` 619/619; Chromium 5/5 mit simuliertem WebRTC (Leiste statt Eingabefeld, Zeilen unter dem Gespräch, nur die Person gespeichert, eine delegierte Frage einmal und nur die geprüfte Antwort an die Stimme, «Text prüfen», stumm und Stimme); Start-Test und Live-Seite 9/9. Mit echtem Mikrofon und Lautsprecher: Montag mit Gari.
- Quedó pendiente o sin probar: das Gespräch mit echtem Mikrofon und Lautsprecher (Montag mit Gari, V1).
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #232

---

### 2026-11-29 · Listen über den Spezialisten der Projektdokumente: Samantha schlägt Zeilen vor, das Team übernimmt · Claude
- Qué cambió y por qué: Schritt 3 aus Garis Plan (28.11., 23:25; 29.11., 07:16 «Has estos tres pasos»): «Listen: neue Zeilen über den Spezialisten der Projektdokumente».
  - Werkzeug `propose_list_rows` (Window #353, synchronisiert): Samantha gibt das Material aus dem Gespräch (wer es wann gesagt oder geschrieben hat) für die Klärungsliste oder die Entscheidungsliste an `office-dokumente-ai` weiter, mit der Sitzung der Person.
  - Der Spezialist kennt die Spalten, liest die vorhandenen Zeilen (nichts doppelt), gibt jedem Vorschlag seine Fundstelle und schlägt nie eine Entscheidung vor.
  - Die Karte im Chat zeigt die Zeilen; einzelne lassen sich abwählen. Bestätigt, liegen sie als Vorschläge in der Liste (`office_projektdokument_vorschlaege`), bis jemand aus dem Team sie übernimmt oder verwirft. Direkt in die Liste schreibt die KI nie.
  - Für die anderen Listen gibt es noch keinen Spezialisten: der Assistent sagt das und bietet einen Wunsch an.
- Archivos:
  - `app/app.js` (office67), `app/index.html`.
  - Aus Window: `app/turn-integrity.js` (romy7), `supabase/functions/_shared/office-tools.mjs`, `supabase/functions/isabella-chat/index.ts`.
  - Tests: `tests/office-listen-vorschlag.test.mjs` (neu), ein Browser-Test mehr in `tests/browser/office-assistent-schreibt.chromium.mjs`, Stifte nachgezogen.
- Base de datos: ninguno (die Vorschläge nutzen die bestehende Tabelle mit ihren Regeln).
- Deploy de funciones: Window `isabella-chat`; Office `isabella-chat`.
- Cómo se probó: Window 1330/1330 (Werkzeug, Weitergabe an den Spezialisten, alle Rückfragen, Aufruf mit Zeitlimit); hier `node --test` 618/618; Chromium (Karte «Vorschläge für die Klärungsliste», geschrieben als Vorschläge).
- Quedó pendiente o sin probar: ein echter Durchlauf mit dem Spezialisten (zeigt sich ab jetzt im Betrieb); die übrigen Listen, Kosten und Produkte.
- Riesgos o decisiones que necesitan a Gari: ninguna.
- PR: #231

### 2026-11-29 · Samantha im Terminplan (erster Teil): die KI des Terminplans arbeitet als ihr Assistent und meldet, was sie ändert · Claude
- Qué cambió y por qué: Schritt 3 aus Garis Plan (28.11., 23:25: «si sin decir nada entro al Terminplan y le pido a la IA de ahí que haga algún cambio, esta IA también se lo debería comentar a Samantha … que es la que debería estar como manager de todo»; 29.11., 07:16 «Has estos tres pasos»).
  - Die KI des Terminplans spricht als der Assistent der Person: ihr Name im Fenster («Samantha · Terminplan», sonst «KI-Assistent»), «du», und sie folgt der bestätigten Arbeitsweise. `office-terminplan-ai` liest dafür nur die eigenen Einstellungen `assistant_name` und `assistant` (RLS).
  - Was die KI nach der Freigabe ändert, speichert der Terminplan über `office_terminplan_ki_speichern`: dieselbe Revisionsprüfung, mit den Rechten der Person. Das Projekt-Ereignis steht dann als «KI, von dir bestätigt», mit der Anfrage («Anfrage: …»). Von Hand bleibt alles wie bisher.
  - Motor (Window #352, synchronisiert): Jeder Chat-Zug im Office kennt die Änderungen des letzten Tages in den eigenen Projekten (`cambios_en_proyectos`, höchstens 6, auch die eigenen und die der KI mit Anfrage). So weiß Samantha, was im Terminplan passiert ist, ohne dass jemand es ihr sagt.
  - Die Knöpfe des Terminplans funktionieren wie bisher.
- Archivos:
  - `supabase/migrations/20261129065716_office_terminplan_ki.sql` (neu); `tests/sql/office-terminplan-ki-acceptance.sql` (neu, in `verify.yml`).
  - `terminplan.html`, `supabase/functions/office-terminplan-ai/index.ts`.
  - Aus Window: `supabase/functions/_shared/office-tools.mjs`, `supabase/functions/isabella-chat/index.ts`.
  - Tests: `tests/office-samantha-terminplan.test.mjs` (neu); `tests/terminplan-ai-v04.test.mjs` erlaubt jetzt genau das Lesen der eigenen Assistenten-Einstellungen; `tests/office-assistent-fenster.test.mjs`.
- Base de datos: migración `office_terminplan_ki` — aplicada en Supabase: sí (MCP `apply_migration`, angekündigt; vorher im CI geprüft). Registrierte Version 20261129065716.
- Deploy de funciones: Window `isabella-chat`; Office `isabella-chat`, `office-terminplan-ai`.
- Cómo se probó: SQL-Abnahme lokal und im CI (von Hand Person; über die Funktion KI mit Anfrage und neuer Revision; falsche Revision und fremde Person ändern nichts; danach wieder Person); `node --test` 616/616; Window 1325/1325; Chromium-Tests des Terminplans.
- Quedó pendiente o sin probar: Eine echte Freigabe im Terminplan mit der KI (zeigt sich ab jetzt im Betrieb). Als Nächstes: Kosten, Produkte und Projektdokumente auf dieselbe Weise.
- Riesgos o decisiones que necesitan a Gari: ninguna.
- PR: #230

### 2026-11-29 · Arbeitsweise des Assistenten auf dem Server, mit Verlauf, Rückgängig und Wunschliste · Claude
- Qué cambió y por qué: Schritt 1 aus Garis Plan (28.11., 23:35 freigegeben; 29.11., 07:16 «Has estos tres pasos»).
  - Das Problem: Was eine Person ihrem Assistenten über seine Arbeitsweise bestätigt («ab jetzt …», z. B. wie die Morgennachricht aufgebaut ist), lag nur im Browser des jeweiligen Geräts. Morgennachricht, Live, Routinen und andere Geräte kannten es nicht.
  - Datenbank: Die Regeln liegen jetzt wie im Motor in `isabella_preferences` (`assistant`, `value.behaviorRules`).
    - Geändert wird nur über `office_assistent_regeln_setzen`: höchstens 20 Regeln zu je 300 Zeichen, Doppeltes fällt weg, andere Einstellungen bleiben. War ein anderes Gerät schneller, ändert sich nichts.
    - Jede Änderung landet im Verlauf (`office_assistent_regeln_verlauf`); `office_assistent_regeln_rueckgaengig` nimmt die letzte zurück (noch einmal: stellt sie wieder her).
    - Was ein Browser noch lokal hatte, kommt einmalig dazu (`uebernahme`), nie über Regeln, die schon auf dem Server stehen.
  - Motor (Window #351, synchronisiert):
    - im Office gilt im Chat die Liste des Servers, auch in Routinen und auf jedem Gerät;
    - Morgennachricht und Live bekommen den Block «FORMA DE TRABAJAR», ans Ende gestellt und nach der Namensanpassung, damit die Worte der Person nie umgeschrieben werden;
    - neues Werkzeug `note_wish`.
  - App:
    - die bestätigte Karte geht über den Server und meldet erst danach «Übernommen …»;
    - «Mein Assistent → Arbeitsweise» zeigt die Regeln zum Bearbeiten, den Verlauf und «Letzte Änderung rückgängig»;
    - Wünsche, die neuen Code brauchen (`office_assistent_wuensche`), sieht die Person selbst; die Administration sieht alle und gibt Status und Antwort.
- Archivos:
  - `supabase/migrations/20261129064336_office_assistent_arbeitsweise.sql` (neu); `tests/sql/office-assistent-arbeitsweise-acceptance.sql` (neu, in `verify.yml`).
  - `app/app.js` (office66), `app/index.html`.
  - Aus Window: `app/office-personal.js` (romy6), `app/turn-integrity.js` (romy6), `supabase/functions/_shared/arbeitsweise.mjs` (neu, Manifest 103), `office-tools.mjs`, `isabella-presence.mjs`, `live-context.mjs`, `isabella-chat`, `isabella-live-session`.
  - Tests: `tests/office-arbeitsweise.test.mjs` (neu), zwei neue Browser-Tests in `tests/browser/office-assistent-schreibt.chromium.mjs`, Stifte nachgezogen.
- Base de datos: migración `office_assistent_arbeitsweise` — aplicada en Supabase: sí (MCP `apply_migration`, angekündigt; vorher im CI geprüft). Registrierte Version 20261129064336.
- Deploy de funciones: Window `isabella-chat`, `isabella-presence`, `isabella-live-session`; Office ebenso.
- Cómo se probó:
  - SQL-Abnahme lokal und im CI: Setzen, veraltet, zu lang/zu viele, Übernahme, Rückgängig hin und zurück, fremde Person sieht und ändert nichts, Wünsche mit Administration.
  - Window 1324/1324; hier `node --test` 612/612; Chromium (Karte «Wunsch», Karte «Arbeitsweise»).
- Quedó pendiente o sin probar: Die erste echte Änderung im Chat und eine Morgennachricht mit einer eigenen Regel; beides zeigt sich ab jetzt im Betrieb.
- Riesgos o decisiones que necesitan a Gari: ninguna.
- PR: #229

### 2026-11-29 · Projekt-Ereignisse nach 180 Tagen löschen · Claude
- Qué cambió y por qué: Gari (29.11., 07:16): «Tienes mi OK» zum Vorschlag, Projekt-Ereignisse nach 180 Tagen zu löschen. Jede Nacht um 03:29 UTC löscht `private.office_projekt_ereignisse_aufraeumen()` die Ereignisse, die zuletzt vor mehr als 180 Tagen geändert wurden. Aufgaben, Pläne, Listen und Dateien bleiben unberührt; die App kann das Löschen nicht auslösen.
- Archivos: `supabase/migrations/20261129062307_office_projekt_ereignisse_aufbewahrung.sql` (neu); `tests/sql/office-projekt-ereignisse-acceptance.sql` (zweiter Block); `tests/office-projekt-ereignisse.test.mjs`.
- Base de datos: migración `office_projekt_ereignisse_aufbewahrung` — aplicada en Supabase: sí (MCP `apply_migration`, angekündigt; vorher im CI geprüft). Zeitplan `office_projekt_ereignisse_aufraeumen_v1` (`29 3 * * *`) steht.
- Deploy de funciones: ninguno.
- Cómo se probó: SQL-Abnahme im CI und lokal (181 Tage weg, 179 bleiben, die App darf nicht, der Zeitplan steht); `node --test`.
- Quedó pendiente o sin probar: der erste nächtliche Lauf (es gibt noch keine so alten Ereignisse).
- Riesgos o decisiones que necesitan a Gari: ninguna.
- PR: #228

### 2026-11-29 · Der Assistent weiß, was sich in den Projekten ändert, egal wer es ändert · Claude
- Qué cambió y por qué: Gari (28.11., 23:25): «la asistente del chat también sepa de los cambios que hacen las IAs herramientas … que es la que debería estar como manager de todo». Grundlage für Schritt 3 (Samantha in den Werkzeugen).
  - Datenbank: neue Tabelle `office_projekt_ereignisse`. Auslöser notieren jede Änderung in Planner, Terminplan, Listen und Desktop eines Projekts als kurzes Ereignis: was, wer (Person, KI nach Bestätigung, System) und wann.
  - Kein Rauschen:
    - dieselbe Sache durch dieselbe Person innerhalb von 10 Minuten ist ein Ereignis (das erste «alt», das letzte «neu»);
    - viele neue, erledigte oder gelöschte Dinge auf einmal (eine Vorlage, ein Ordner voller Dateien) sind ein Ereignis mit Anzahl und bis zu 20 Namen;
    - Zurückgestelltes ergibt «alt» = «neu», und der Assistent erwähnt es nicht.
  - Listen: das Ereignis sagt, wovon die Zeile handelt (ihr erstes Textfeld). Was im Verlauf in zwei Schritten getippt oder zurückgenommen wird, schreibt auch das Ereignis fort.
  - Lesen darf nur das Projektteam (RLS); selbst schreiben darf niemand. Scheitert ein Ereignis, wird die eigentliche Änderung trotzdem gespeichert.
  - Motor (gari01234/minds #350, synchronisiert):
    - `read_project_changes` liest die Ereignisse mit der Sitzung der Person, als lesbare Zeilen («Antonia: «Fliesenmuster anfragen» geändert (fällig 05.12.2026 → 12.12.2026)»);
    - die Morgennachricht bekommt, was andere seit dem letzten Blick in die App geändert haben (mindestens 14 Stunden, höchstens 4 Tage), nur aus aktiven Projekten ihres Teams.
- Archivos:
  - `supabase/migrations/20261128231728_office_projekt_ereignisse.sql` (neu).
  - `tests/sql/office-projekt-ereignisse-acceptance.sql` (neu, in `verify.yml` nach dem Schritt zum eigenen Namen).
  - `tests/office-projekt-ereignisse.test.mjs` (neu).
  - Motor aus Window: `supabase/functions/_shared/office-tools.mjs`, `_shared/isabella-presence.mjs`, `isabella-chat/index.ts`; Manifest weiter 102 Dateien. Dazu der Stift in `tests/office-assistent-schreibt.test.mjs`.
- Base de datos: migración `office_projekt_ereignisse` — aplicada en Supabase: sí (MCP `apply_migration`, angekündigt; vorher im CI gegen eine leere Datenbank mit allen Migrationen geprüft). Registrierte Version 20261128231728.
- Deploy de funciones: Window `isabella-chat`, `isabella-presence`; Office `isabella-chat`, `isabella-presence`.
- Cómo se probó:
  - SQL-Abnahme im CI (Planner, Terminplan, Listen über die echten Zeilen und ihren Verlauf, Desktop, Lesen und Schreiben). Lokal zusätzlich: ein Fehler beim Ereignis hält die Änderung nicht auf.
  - Window 1317/1317 und `deno check` von `isabella-chat` und `isabella-presence`.
  - Hier `node --test` 606/606.
- Quedó pendiente o sin probar:
  - Änderungen der Terminplan-KI zählen noch als Änderung der Person, weil die App sie mit deren Sitzung speichert. Sie werden «KI», wenn Samantha im Terminplan arbeitet (Schritt 3).
  - Im echten Betrieb noch ungesehen: die Tabelle füllt sich ab jetzt.
- Riesgos o decisiones que necesitan a Gari: Alte Ereignisse werden nicht von selbst gelöscht. Vorschlag: nach 180 Tagen löschen. Das ist Löschen und braucht dein OK.
- PR: #227

### 2026-11-28 · Der Assistent schreibt im Projekt: Planner und Desktop, immer als Vorschlag · Claude
- Qué cambió y por qué: Gari (28.11., 23:25): «Que pueda escribir: guardar en el Desktop, añadir filas a las listas y crear tareas del Planner, siempre como propuesta». Und (23:35): «Te doy el sí también para el paso 1».
  - Motor (gari01234/minds #349, synchronisiert): zwei Werkzeuge nur für das Office, `create_planner_task` und `save_to_desktop`, immer als Karte.
  - Projekt (Name oder Nummer), Spalte, Person aus dem Projektteam, Ordner und die eigene Datei des Assistenten löst der Motor mit dem Client der Person auf. Unklares kommt als Auswahl zurück und er fragt nach.
  - Die App zeigt die Karte («Planner-Aufgabe anlegen · Projekt · Titel», «Im Desktop speichern · Projekt · Datei»), lässt Titel, Daten, Notizen bzw. den Dateinamen bearbeiten und schreibt erst nach «Bestätigen».
  - Geschrieben wird mit der Sitzung der Person:
    - die Aufgabe ans Ende ihrer Spalte;
    - die Datei in den Desktop-Pfad, den die Speicherregeln verlangen (fremde Dateien werden abgelehnt, ohne Eintrag bleibt keine Datei zurück).
  - Die Zeile der App nennt den Vorschlag: «Vorschlag: Planner-Aufgabe «…» in … · Bestätigung ausstehend.»
  - Nebenbei: der Knopf im Bestätigen-Fenster sagte nach einem Fehler noch «Confirmar».
- Archivos:
  - Motor: `supabase/functions/_shared/office-tools.mjs` (neu) und `isabella-chat/index.ts`, beide aus Window; Manifest jetzt 102 Dateien.
  - App: `app/turn-integrity.js` (romy5) aus Window; `app/app.js` (office65), `app/office.css` (office50), `app/index.html`.
  - Tests: `tests/office-assistent-schreibt.test.mjs`, `tests/browser/office-assistent-schreibt.chromium.mjs` (neu, in `verify-romy-browser.yml`), dazu die Versionsstifte.
- Base de datos: keine Migration. Es gelten die bestehenden Regeln für `isabella_tasks`, `minds_work_files` und den Speicher `minds-work`.
- Deploy de funciones: Window `isabella-chat`; Office `isabella-chat`.
- Cómo se probó:
  - Window 1310/1310 und `deno check isabella-chat`.
  - Hier `node --test` 602/602.
  - Chromium: Planner-Karte schreibt genau eine Aufgabe ans Ende der Spalte; Text landet mit lesbarem Namen im Ordner; fremde Datei wird abgelehnt, nichts geschrieben.
- Quedó pendiente o sin probar:
  - Ein echter Vorschlag im Gespräch mit Samantha.
  - Die Listen: sie kommen mit dem Projektdokumente-Spezialisten (Schritt 3), der ihre Spalten kennt und prüft.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #226

### 2026-11-28 · Jeder nennt seinen Assistenten; der Assistent duzt · Claude
- Qué cambió y por qué: Gari (28.11., 12:28): «Propongo ponerle a todos por default KI-Assistent y que cada quien pueda escoger el suyo o dejarlo así». Seiner heißt «Samantha», Spitzname «Sam». Und: «Quiero que tutee, es más natural … acercarlo a Sam», «en todo lo del asistente, para todos».
  - Motor und gemeinsame Seiten aus Window (gari01234/minds #348): der Name kommt aus der eigenen Einstellung (`assistant_name`: name, spitzname, rufname); «Mein Assistent» im Menü; «du» in Chat, Live und Threads; der Vorgabename trägt im Satz seinen Artikel.
  - Im Office tragen den Namen: Menü, Eingabefeld, Eingang, Live (Blatt und Seite, jetzt mit «du»), Threads und alle Hinweise des Chats.
  - Mitteilungen aufs iPhone tragen den Namen (Migration); Apple sieht «TBA Office».
  - Gemeinsame Werkzeuge und Bürovorlagen sagen «KI»; die Verwaltung sagt «Assistent».
  - Unterwegs: das Fenster «Was … über mich weiß» und die Lesart des Projekts waren noch spanisch und sind jetzt deutsch. Der Schalter der Präsenz sagt, was sie tut: höchstens dreimal am Tag, werktags von 7:30 bis 19 Uhr.
- Archivos:
  - Motor und App aus Window synchronisiert (Manifeste; `assistant-i18n.js`, `office-personal.js`, `ai.js`, `live/live.js`, `live/canonical.js`).
  - App: `app/shell.js` (office69), `app/app.js` (office64), `app/work.js` (office70), `app/office-engine-chat.js` (romy6), `app/dashboard.js` (office45, die Karte des Gesprächs heißt wie der Assistent), `app/live/index.html` (live romy9, canonical romy7, i18n office2), `app/index.html`.
  - Werkzeuge: `projektdokumente.js` (office21), `projektdokumente-kern.js` (office6), `projektdokumente-zahlen.js` (office3), `projektdokumente.css` (office18, Marke «KI» statt «R»), `produktbibliothek.js` (office11), `projektstart.html`, `office-uebersicht.js` (6), `oauth-consent.html`.
  - Funktionen: `supabase/functions/office-push/{core.mjs,index.ts}`, `office-dokumente-ai/{core.mjs,index.ts}`, `office-produkt-ai/{core.mjs,index.ts}`, `office-romy-mission-runner/index.ts`.
  - Bürovorlagen: `muster/lph3/*`, nur die Sätze mit «Romy», direkt im XML; `scripts/muster-lph3/{build_xlsx.py,build_docx.cjs}`.
  - Tests: `tests/sql/office-push-eigener-name-acceptance.sql` (neu, in `verify.yml`), `office-push`, `office-live-im-chat` und alle Tests, die «Romy» festhielten.
- Base de datos: migración `20261128121522_office_push_eigener_name.sql`: neue Hilfsfunktion `private.office_assistent_name`; ersetzt `office_push_test` und `office_push_nach_romy`; Tabellen, Rechte und Auslöser bleiben. Aplicada en Supabase: sí (28.11., über den Connector, vorher angekündigt). Garis Einstellung `assistant_name` (Samantha, Sam) ist gesetzt.
- Deploy de funciones:
  - Window: `isabella-chat isabella-live-session isabella-heartbeat isabella-presence isabella-dream isabella-routine-runner window-akte-pflege isabella-delivery-runner isabella-work-ingest-runner`.
  - Office: `isabella-chat isabella-delivery-runner isabella-dream isabella-heartbeat isabella-live-session isabella-presence isabella-routine-runner isabella-work-ingest-runner office-dokumente-ai office-produkt-ai office-push office-romy-mission-runner window-akte-pflege`.
- Cómo se probó:
  - Window: 1300/1300 und `deno check` aller Funktionen.
  - Hier: `node --test` 599/599; Chromium für Live, App-Start, Chat, Projektdokumente, Mustermappe und Zahlen grün; die SQL-Abnahme läuft im CI.
  - Die Hilfsfunktion in der Datenbank gibt für Gari «Samantha» und für die anderen «KI-Assistent».
  - Chromium Produktbibliothek: lokal scheitert das Datenblatt-Lesen wie schon vor dieser Änderung (Seite lädt im Sandkasten nicht); das CI zeigt es.
- Quedó pendiente o sin probar:
  - Eine Mitteilung mit «Samantha» auf Garis iPhone.
  - Die anderen Mitglieder haben noch keinen Namen gewählt und sehen «KI-Assistent».
  - Die Bürovorlagen sind nicht neu erzeugt: die Aufgabenbibliothek hat sich seit dem 21.11. weiterentwickelt, das gehört zu «Parte 3».
  - `app/office-assistant.js` (alter Rückweg, läuft nicht mehr) sagt noch «Romy»; er geht mit `office-assistant` am 07.12.
  - Zwei Texte in der Datenbank nennen noch «Romy», beide nur im Ausnahmefall sichtbar: der Ersatztitel von `minds_publish_attention` («Actualización de Romy», wenn ein Hinweis keinen Titel hat) und die Fehlermeldung von `office_projektdokument_zeile_vorher` («Romy trägt keine Entscheidung ein»). Bei der nächsten Migration mitnehmen.
- Riesgos o decisiones que necesitan a Gari: der Assistent nennt ihn «Edgar» (Vorname im Office), solange er unter «Mein Assistent» bei «Wie soll dein Assistent dich nennen?» nicht «Gari» einträgt.
- PR: #225

### 2026-11-28 · Ein Motor: Romys Fähigkeiten wieder mit GPT-6.2 Sol · Claude
- Qué cambió y por qué: zweiter Unterschied zwischen Romys zwei Motoren. Garis Entscheidung vom 27.11. («no solo conmigo, haz el cambio para todos», #208) ließ Romys Fähigkeiten (Dateien, Auswertungen) im alten Motor mit `gpt-6.2-sol` laufen; im Motor aus Window, den Romy im Chat nutzt, stand `gpt-6-astra` fest (fünfmal so teuer). Jetzt entscheidet das Profil: Office `gpt-6.2-sol`, Window weiter `gpt-6-astra`; das Secret `OPENAI_CAPABILITY_MODEL` ginge vor (Window `692dff4`, minds #347).
- Archivos: Motor aus Window synchronisiert (`supabase/functions/_shared/capability-runtime.ts`, Manifest).
- Base de datos: ninguna.
- Deploy de funciones: `isabella-capability-runner isabella-capability-runtime isabella-mission-runner`.
- Cómo se probó: in Window 1292/1292 (neuer Test `capacidades-modelo`); hier `node --test` 598/598. Aufwand und Werkzeuge bleiben (`medium`, Code Interpreter); Sol kann beides (#208).
- Quedó pendiente o sin probar: der nächste echte Auftrag, der eine Datei erzeugt.
- Riesgos o decisiones que necesitan a Gari: ninguna.
- PR: #224

### 2026-11-28 · Ein Motor: Romys Threads laufen auf dem Motor aus Window · Claude
- Qué cambió y por qué: Gari (28.11., 10:30): «supongo que lo mejor es empezar ya a hacer solo un motor … confío en ti». Romy hatte im Office zwei Motoren: der Chat lief schon auf dem Motor aus Window (`isabella-chat`, byte-gleich), die Threads in Work noch auf dem älteren `office-assistant` mit eigenem Gedächtnis, eigenen Werkzeugen und Modellen. Jetzt laufen auch die Threads auf `isabella-chat`, wie in Window: (1) **Datenbank:** ein Thread gehört zu einem Gespräch in `conversations` (`app_scope` `work_thread`) statt zu `office_assistant_conversations`; `minds_ensure_work_thread_conversation` legt es wie in Window an, `minds_rename_work_thread` benennt es mit um. Vorher geprüft: 0 Threads, also geht keine Verknüpfung verloren. (2) **Motor** (Window `minds #346`, nur Profil `office`): der Browser darf im Office nur eigene Züge schreiben; deshalb schreibt der Server Frage und Antwort eines Thread-Zugs in das Gespräch des Threads, nur wenn es der Person gehört und der Bereich der des Threads ist, idempotent nach der Anfrage-ID — wie im Chat. (3) **Seite:** der Thread schickt die Frage mit dem gemeinsamen Client (`ISABELLA_AI.ask`, Anfrage-ID) und lädt danach das Gespräch neu; Vorschläge öffnen dieselbe Prüfung wie im Chat; Dateien aus `minds-artifacts`. Der alte Weg über `office-assistant` (Übertragung, eigene Vorschlagskarten) ist aus `work.js` entfernt. (4) Texte der Threads in «Sie» («Nur Sie sehen sie», «Geben Sie dem Thread einen Namen.», «Stellen Sie die erste Frage.», «Sie können sie fortsetzen»).
- Archivos: `supabase/migrations/20261128100934_office_threads_im_motor.sql` (neu), Motor aus Window synchronisiert (Manifest), `app/work.js` (office69), `app/index.html`; Tests: `tests/sql/office-threads-im-motor-acceptance.sql` (neu, in `verify.yml`), `tests/office-threads.test.mjs`, `tests/office-romy-like-isabella.test.mjs`, Versionen in neun Tests.
- Base de datos: migración `20261128100934_office_threads_im_motor.sql` — tauscht den Fremdschlüssel von `minds_work_threads.conversation_id` (DROP und neu) und ersetzt zwei Funktionen — aplicada en Supabase: sí (28.11., über den Connector, nach Garis OK «Sí, aplícala»; vorher erneut 0 Threads geprüft; danach Fremdschlüssel, Funktion und Rechte geprüft).
- Deploy de funciones: `isabella-chat`.
- Cómo se probó: in Window 1291/1291 (neuer Test `office-threads-im-motor`); hier `node --test` 598/598; SQL-Abnahme im CI (Gespräch in `conversations`, nur einmal, umbenannt; andere Person kommt nicht heran und kann nicht auf ein fremdes Gespräch zeigen; der Browser schreibt die Frage, nie die Antwort).
- Quedó pendiente o sin probar: der erste echte Thread mit Anmeldung. `office-assistant` bleibt deployt: er trägt nur noch den alten Chat-Rückweg (`tba_office_chat_backend=legacy`); ihn ganz abzuschalten entscheidet Gari.
- Riesgos o decisiones que necesitan a Gari: ninguna; `office-assistant` ganz abzuschalten, wenn er will.
- PR: #223

### 2026-11-28 · Romy proaktiv «wie Sam»: Anlässe statt Alarme · Claude
- Qué cambió y por qué: Gari (28.11., 08:03) zur Proaktivität: P1 «Guten Morgen» um 7:45; P2 drei Auslöser (Frist in höchstens 3 Arbeitstagen, Entscheidung wartet seit mehr als 2 Tagen, nach einer Besprechung «Nachbereiten?»), «aber vielleicht besser weniger systematisch und natürlicher, wie Sam aus dem Film?»; um 10:30: «Hazlo». Motor aus Window `321ea6a` (minds #345, `docs/PRESENCIA-COMO-SAM.md`): (1) **Anlässe, keine Alarme:** die Präsenzprüfung bekommt `motivos` (Fristen in höchstens 3 Arbeitstagen aus Projektakte und Terminplan; vorgeschlagene Entscheidungen, die seit mehr als 2 Tagen warten, neu im Radar als `esperan`); sie sind Gründe, in einem natürlichen Moment zu sprechen, keine eigenen Meldungen; das Modell entscheidet weiter «jetzt / später / nichts». (2) **Wiederholt sich nicht:** Gesagtes (`motivos_usados`) kommt 3 Tage nicht wieder, außer es ändert sich. (3) **Bereitet vor statt anzubieten;** nach einer Besprechung eines Projekts nennt Romy dessen offene Punkte und fragt nur, was entschieden wurde («Besprechung nachbereiten»). (4) **Nur Romy:** «Guten Morgen» werktags ab 7:45 (eigener Schlüssel, auch aufs iPhone), nichts vor 7:30, nach 19:00 und am Wochenende, höchstens drei am Tag; «Demnächst: … · Beginnt um …» kommt nicht mehr in den Chat und nicht aufs iPhone (der Termin wird still erfasst, `silent_requested`). Isabella behält ihren Rhythmus.
- Archivos: Motor aus Window synchronisiert (`docs/sync-window-engine-manifest.json` auf `321ea6a`): `supabase/functions/_shared/isabella-presence.mjs`, `supabase/functions/_shared/isabella-radar.mjs`, `supabase/functions/isabella-heartbeat/index.ts`.
- Base de datos: ninguna migración (die Weiterleitung `silent_requested` gibt es in `minds_route_attention` schon, geprüft).
- Deploy de funciones: `isabella-heartbeat isabella-presence isabella-chat isabella-routine-runner isabella-live-session` (die drei letzten lesen das Radar).
- Cómo se probó: in Window 1288/1288, neuer Test `presencia-como-sam` (Zeiten, Morgen, Anlässe, Wiederholung, Radar, ein Lauf am Montagmorgen mit Fake-Datenbank, Samstag still); hier `node --test` 598/598 und `romy-engine-parity`. Vorher in der Datenbank gesehen: in 7 Tagen vier «Demnächst»-Zeilen im Chat; keine Routinen, also bisher kein Morgengruß.
- Quedó pendiente o sin probar: der erste echte Morgen (Montag 30.11., 7:45); ob die Anlässe im Alltag zu oft oder zu selten kommen.
- Riesgos o decisiones que necesitan a Gari: ninguna; abschalten lässt es sich wie bisher mit «Romy darf mir zuerst schreiben».
- PR: #222

### 2026-11-28 · Live wie bei Claude: ohne feste Dauer, eigener Knopf neben dem Mikrofon · Claude
- Qué cambió y por qué: Gari (28.11., 10:30), nachdem er gesehen hatte, wie Claude es macht: «hazlo así como recomiendas … pero sin el máximo de 30 minutos. Los botones también hazlo como lo recomiendas, o sea como Claude». (1) **Dauer:** keine 90 Sekunden mehr. Das Gespräch läuft, bis man «Beenden» wählt, und endet von selbst nach 2 Minuten, in denen niemand spricht (GPT-Live kostet je Sekunde, auch die Stille). Es endet nicht, solange eine Anfrage an den Chat unterwegs ist. (2) **Knöpfe:** im Eingabefeld diktiert das Mikrofon («Diktieren»), die Schallwelle daneben («Live sprechen», `#liveButton`) öffnet Live im Blatt über dem Chat; ohne Blatt die eigene Seite. Der Link «Live sprechen» im Diktatfenster entfällt: jeder Knopf macht eine Sache. (3) **Texte:** die Live-Seite spricht «Sie» (vorher «Du», «Prüfe», «deine», «Wähle», «Bitte sprich») und erwähnt Isabella nicht mehr; Zeilen, die nur spanisch waren (Bildschirm verlassen, Start fehlgeschlagen), sind auch deutsch.
- Archivos: `app/live/live.js` (gepinnt aus Window `928a9b8`, minds #344; Manifest), `app/live/index.html` (live.js romy8), `app/shell.js` (office68), `app/app.js` (office63), `app/voice-output.css` (office4; die Regeln des alten Links mit eigenen Farben entfernt), `app/index.html`; Tests: `tests/office-live-im-chat.test.mjs` (neuer Test: ohne feste Dauer, «Sie»), `tests/browser/office-app-boot.chromium.mjs` (Knopf neben dem Mikrofon öffnet das Blatt), Versionen in zwölf Tests.
- Base de datos: ninguna.
- Deploy de funciones: ninguno (nur die Seiten).
- Cómo se probó: `node --test` 598/598; Chromium `office-app-boot` 6/6; Bildschirmfotos Schreibtisch und iPhone: zwei Knöpfe nebeneinander, die Schallwelle öffnet das Blatt, keine Fehler.
- Quedó pendiente o sin probar: das Gespräch selbst mit Mikrofon und Lautsprecher (Montag, V1). Auf dem iPhone bricht der Platzhalter «Nachricht an Romy …» jetzt in zwei Zeilen um, weil das Feld schmaler ist.
- Riesgos o decisiones que necesitan a Gari: ninguna.
- PR: #221

### 2026-11-28 · Live im Chat (V2): das Sprachgespräch mit Romy öffnet über dem Chat · Claude
- Qué cambió y por qué: Gari (28.11., 08:03): «V2: sí, como tú propones» (Live dentro del chat, sin página aparte) und «V3: sí» (die Transkripte bleiben im Chat). «Live sprechen» (in der Oberfläche des Diktats) öffnet die Live-Seite jetzt in einem Blatt über dem Chat (`#liveSheet`, Rahmen mit `allow="microphone; autoplay"`); der Chat bleibt sichtbar. Jeder gespeicherte Zug und das Ende des Gesprächs melden sich beim Chat (`postMessage`, nur an die eigene Seite, ein Zug erst nach dem geprüften Beleg von `save_transcript`), der Chat lädt dann neu (`TBA_OFFICE_ENGINE_CHAT.reconcile`). Im Rahmen ist die Live-Seite kompakt (ohne Kopf und Titel); Links zum Prüfen öffnen den ganzen Chat; Schließen beendet das Gespräch. Wie bisher speichert Live im Office nur das Gesagte der Person, nie die ungeprüfte Sprachausgabe als Antwort von Romy (V3 bleibt so). Gebaut in Window (gari01234/minds #343, Merge `6ca4bc2`); `app/live/live.js` und `live.css` mit dem Manifest übernommen.
- Archivos: `app/live/live.js`, `app/live/live.css` (gepinnt, `docs/sync-window-app-manifest.json` auf `6ca4bc2`), `app/live/index.html` (romy7), `app/shell.js` (office67), `app/app.js` (office62), `app/voice-output.css` (office3, nur Token-Farben), `app/index.html`; Tests: neu `tests/office-live-im-chat.test.mjs`, Versionen in acht Tests.
- Base de datos: ninguna.
- Deploy de funciones: ninguno (nur die Seiten).
- Cómo se probó: `node --test` grün; Chromium mit Fake-Supabase (Schreibtisch und iPhone): «Live sprechen» öffnet das Blatt mit der kompakten Live-Seite. Das echte Gespräch (Mikrofon, Ton) prüfen wir am Montag zusammen (V1).
- Quedó pendiente o sin probar: das Gespräch selbst mit Mikrofon und Lautsprecher, auf dem Rechner und im iPhone. Die Dauer ist weiter auf 90 Sekunden begrenzt.
- Riesgos o decisiones que necesitan a Gari: ob die 90 Sekunden bleiben (Kosten je Minute Audio) und ob Live einen eigenen Knopf im Eingabefeld bekommt (bisher bewusst kein zweites Mikrofon).
- PR: #220

### 2026-11-28 · Listen des Projektstarts, zweiter Teil: Planliste, Dokumente, Ausgaben, Verteiler, Austausch, Ablage · Claude
- Qué cambió y por qué: Zweiter Teil von Garis Wunsch (28.11.), die Listen des Projektstarts im Projekt zu bearbeiten statt als Excel: die sechs Blätter von `LPH3_2_Planliste.xlsx` sind Dokumente des Projekts, mit Spalten und Auswahllisten der Vorlage, angelegt mit ihren Zeilen (18 Pläne, 23 Ergebnisse, 8 Ausgaben, 9 Empfänger, 8 Fachplanungen, 12 Ordner) oder leer. **Planliste:** die Plannummer rechnet sich wie die Formel der Vorlage aus dem Kürzel des Projekts (Feld «Kürzel» über der Liste, beim Dokument gespeichert), Leistungsphase, Planart, Geschoss und laufender Nummer; eine eigene Nummer in der Zeile gilt vor. Ein neuer Index bekommt das Datum von heute. Die Spalten «Ausgabe n» zeigen Datum (oder «geplant») und Anlass der Ausgabe Nr n aus der Liste «Ausgaben»; ausgewählte Pläne bekommen mit «Aktuellen Index eintragen» ihren Index in eine Ausgabe (vorgewählt die zuletzt ausgegebene). Filter nach Status und Planart. **Ausgaben:** ohne eigenen Eintrag zeigt «Pläne und Dokumente» grau die Pläne mit Index aus der Planliste; ohne Datum steht grau das Datum des Meilensteins aus dem Terminplan, wenn der Anlass einen nennt (M04). **Verteiler:** je Empfänger das Format jeder Ausgabe, die Spalten mit Datum und Anlass. **Dokumente:** «aktueller Stand» schlägt die Zustände laut Bibliothek vor. **Austausch** (vereinbart am) und **Ablage** (ins Office?) mit Zählen und Filtern. Die Übersicht ordnet die Listen in drei Gruppen (Koordination und Entscheidungen, Fachplaner, Pläne und Dokumente); die Karte «Planliste · Noch nicht gebaut» entfällt. Excel wie die Vorlage, in der Planliste mit Datum und Anlass der Ausgaben über den Spalten (Zeilen 4 und 5). Auf dem iPhone bricht der lange Knopf «Mit den … anlegen» um.
- Archivos: `projektdokumente-kern.js` (office5), `projektdokumente-export.js` (office3), `projektdokumente.js` (office20), `projektdokumente.css` (office17), `projektdokumente-vorlagen.js` (office2, aus beiden Bürovorlagen), `scripts/projektdokumente-vorlagen.py`, `projektdokumente.html`; Tests: `tests/office-projektdokumente-listen.test.mjs` (Spalten und Breiten jetzt aus den Dateien in `muster/lph3` gelesen, für alle zehn Listen; Planliste, die übrigen fünf), `tests/browser/office-projektdokumente.chromium.mjs` (neuer Ablauf Planliste, Ausgaben, Verteiler; iPhone mit der Planliste), Versionen in `tests/office-mustermappe.test.mjs`.
- Base de datos: ninguna (die Arten erlaubt schon `office_projektdokumente_weitere_listen`).
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` grün; Chromium mit Fake-Supabase 11 grün (Kürzel, Index, «Aktuellen Index eintragen», Ausgabe mit Plänen aus der Planliste, Verteiler mit Anlass, Excel mit Anlass über den Spalten, iPhone ohne Querscrollen).
- Quedó pendiente o sin probar: Teil 3, Projektstartvermerk und Kick-off als Texte. Das Abgabeverzeichnis (L3.DOK.1) aus der Planliste am Ende der Phase.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #219

### 2026-11-28 · Listen des Projektstarts im Projekt: Fachplanerbedarf, Schnittstellen, Fragenliste, Eingang · Claude
- Qué cambió y por qué: Gari (28.11., 08:03): die Listen des Projektstarts nicht als Excel herunterladen («se ve súper feo y no es un documento live»), sondern im Projekt bearbeiten wie die Entscheidungsliste. Erster Teil: Fachplanerbedarf (L3.FPB.1), Schnittstellen- und Liefermatrix (L3.SSM.1), Fragenliste (L3.PGF.1) und Eingang der Beiträge (L3.KLA.1-01) sind Dokumente des Projekts, im Reiter «Listen» und im Projektstart, bearbeitet wie Klärungs- und Entscheidungsliste (Zelle, Filter, Suche, Details mit Verlauf, Excel). Spalten und Auswahllisten wie in `LPH3_3_Koordination.xlsx`. «Anlegen» bietet die Zeilen der Bürovorlage an (12 Disziplinen, 25 Schnittstellen in drei Gruppen, 85 Fragen, 6 Disziplinen; in einem Schritt eingefügt und in dieser Reihenfolge nummeriert) oder eine leere Liste. Termine stehen als Meilenstein (M00 … M11) oder als Datum; das Datum eines Meilensteins kommt aus dem Terminplan des Projekts (LPH 3 zuerst), wie in der Vorlage aus dem Blatt «Projekt»; ohne Meilensteine im Terminplan sagt die Liste das. Was die Vorlage mit Formeln rechnet, rechnet der Kern: «Zuständigkeit eindeutig?» (genau eine planende Stelle G/B; «?» offen; bei Grundlagen und Zuarbeit «–» wie in der Vorlage) und «Stand» im Eingang. Überfällig: eine offene Frage nach ihrem Termin, ein Fachplaner, der erforderlich sein kann und nicht beauftragt ist, nach «Entscheidung AG bis», ein Beitrag nach seinem erwarteten Termin. Kleine Folgen wie von Hand: eine Antwort setzt «beantwortet» mit Datum, «beauftragt? ja» setzt den Status, eine neue Frage bekommt mit der Disziplin ihren Code (TWP-07), nach «v1 abgestimmt» wird eine Änderung an Zuständigkeit oder Lieferung «geändert». Für den Versand an eine Fachplanung: nach Disziplin filtern (ihre Fragen und die an alle), dann «Excel für TWP» oder ausgewählte Fragen «Für die Mail kopieren». Der Eingang zeigt ohne eigenes Büro das Büro aus dem Fachplanerbedarf. Die Zahlen an den Filtern gelten für die gewählte Disziplin (auch in der Klärungsliste). Excel im Aufbau der Vorlage, mit der Spalte «Datum» neben dem Meilenstein, Gruppenzeilen und Legende der Matrix. Romy schlägt weiter nur in Klärungs- und Entscheidungsliste vor.
- Archivos: `projektdokumente-kern.js` (office4), `projektdokumente-export.js` (office2), `projektdokumente.js` (office19), `projektdokumente.css` (office16), `projektdokumente.html`, neu `projektdokumente-vorlagen.js` (office1, erzeugt von `scripts/projektdokumente-vorlagen.py` aus der Bürovorlage); Tests: neu `tests/office-projektdokumente-listen.test.mjs`, neu `tests/sql/office-projektdokumente-listen-acceptance.sql` (CI), `tests/browser/office-projektdokumente.chromium.mjs` (neuer Ablauf, iPhone mit der Matrix), Fake mit Nummern beim Einfügen mehrerer Zeilen, Versionen in `tests/office-mustermappe.test.mjs`.
- Base de datos: migración `office_projektdokumente_weitere_listen` — ersetzt nur die Prüfregel der Art (alte Regel entfernt, erweitert neu angelegt, in einer Transaktion; alle bisherigen Werte bleiben, dazu die Arten der nächsten Schritte: Planliste, Dokumente, Ausgaben, Verteiler, Austausch, Ablage, Projektstartvermerk, Kick-off). Keine Zeile geändert oder gelöscht, Rechte unverändert. Aplicada en Supabase: sí (OK von Gari am 28.11., angekündigt, `apply_migration`, Version 20261128074445; Prüfregel danach mit allen 15 Arten geprüft).
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` grün; Chromium mit Fake-Supabase (Anlegen mit der Vorlage, Filter TWP, Antwort, «Excel für TWP», Matrix mit «eindeutig», Eingang mit Stand, «beauftragt», iPhone ohne Querscrollen); in Postgres (temporäre Tabelle, zurückgerollt) geprüft, dass mehrere Zeilen in einer Anweisung ihre Nummern in der Reihenfolge bekommen.
- Quedó pendiente o sin probar: Teil 2 (Planliste, Dokumente, Ausgaben, Verteiler, Austausch, Ablage) und Teil 3 (Projektstartvermerk und Kick-off als Texte). Fachplanerbedarf → Entscheidungsliste (die Beauftragung entscheidet der Auftraggeber) als Verknüpfung wäre der nächste kleine Schritt.
- Riesgos o decisiones que necesitan a Gari: keine (OK für die Migration gegeben).
- PR: #218

### 2026-11-28 · Romy: der Schreibtisch ist zurück · Claude
- Qué cambió y por qué: Gari (28.11., 08:03): «La página de inicio, la que cambiaste que ahora solo aparece el chat, se me hacía mucho más práctica como estaba antes … esa era como la página donde yo podía ver todo como tipo Dashboard y así me ahorraba estar cambiando tanto de páginas.» Am 27.11. (#214) hatte ich seine «vista vieja» als diesen Schreibtisch verstanden und ihn auf das Gespräch allein reduziert; das war ein Missverständnis. `app/dashboard.js` und `app/office-assistant.css` sind wieder wie vor #214 (Romy mit Kalender, Heute und Arbeitsplan), mit einem Kommentar zur Entscheidung und einem Test, der den Schreibtisch mit allen vier Feldern verlangt. Die übrigen Teile von #214 (Administration in der App, Startseite nur Anmeldung) bleiben.
- Archivos: `app/dashboard.js` (office44), `app/office-assistant.css` (office10), `app/index.html`; Tests: `tests/office-kalender-heute.test.mjs`, Versionen in `tests/office-assistant.test.mjs`.
- Base de datos: ninguna.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` grün; Chromium mit Fake-Supabase: Romy mit Kalender, Heute und Arbeitsplan.
- Quedó pendiente o sin probar: —
- Riesgos o decisiones que necesitan a Gari: ninguna.
- PR: #217

### 2026-11-27 · Work: Reiter «Listen» · Claude
- Qué cambió y por qué: Gari (27.11., 15:50, Punkt 14, und 18:23: «1. listen», «hazlo»): die Listen und Texte des Projekts gehören in Work, wie der Terminplan; das Muster bleibt unter Werkzeuge. Neuer Reiter «Listen» neben dem Planner, eine Seite je Projekt (`projektdokumente.html?projekt=` im Rahmen, Werkzeug `listen` in `WORK_TOOLS`, immer da wie das Controlling, Symbol in der Seitenleiste). Im Rahmen zeigt die Seite keinen eigenen Kopf, keine Projektwahl und keinen Rückweg; Unterseiten führen «‹ Listen» zurück. «Besprechung nachbereiten» im Panorama öffnet jetzt im Reiter (vorher ein neues Browserfenster) mit seinem Dialog; ist die Seite schon offen, wird vorher gespeichert, was aussteht. Karten für noch Fehlendes sagen «Noch nicht gebaut» statt «folgt nach dem ersten Schritt».
- Archivos: `app/work.js` (office68), `app/shell.js` (office66), `app/work-lens.js` (v5), `app/index.html`, `projektdokumente.js` (office18), `projektdokumente.html`; Tests: `tests/office-work-reiter.test.mjs` und die Versionen in weiteren.
- Base de datos: ninguna.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` grün; Chromium mit Fake-Supabase: Reiter sichtbar, Seite im Rahmen ohne Kopf, Projektwahl und Rückweg, Symbol in der Seitenleiste.
- Quedó pendiente o sin probar: der Phasenwechsel (sieben Schritte) kommt als zweiter Ablauf in diesen Reiter.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #216

### 2026-11-27 · KI-Nutzung: Guthaben und Monatslimit zusammen · Claude
- Qué cambió y por qué: Gari (27.11., 18:23): «cambié el Monatslimit a 50 … al cambiarlo en la vista de KI-Nutzung, no se ajusta la gráfica y parece como si ya estuviéramos casi al límite» und «por alguna razón me cambió ahora en OpenAI a 12,01 (creo que solo tengo eso de créditos, aunque tenga un limit de 50?)». Seine Bildschirme bei OpenAI: Pay-as-you-go mit Guthaben 12,01 $, automatische Aufladung aus («When your credit balance reaches $0, your API requests will stop working»), November 7,93 $ von 50 $. Das Guthaben ist also die eigentliche Grenze. (1) Die KI-Nutzung zeigt wieder das Guthaben: abgelesen minus Verbrauch seitdem (das ganze Konto nach der Tagesrate des Monats, wenn das mehr ist als die Schätzung des Office, denn Window läuft über dasselbe Konto), wie viele Tage es reicht, Stufe nach «warnen ab» (Tage), Formular zum Eintragen; (2) der Balken des Monatslimits endet am Limit, ausgegeben voll, die Hochrechnung schraffiert als Verlängerung, «0 $» und «Limit 50 $» an den Enden, die Warnung in der Legende; vorher stand die Hochrechnung als schwarzer Strich direkt neben der Füllung und sah aus wie das Limit; (3) der Systemstatus prüft das Guthaben; (4) `office_ki_nutzung` markiert jede Zeile mit `nach_guthaben` und reicht bis zur älteren der beiden Ablesungen zurück (`nach_stand` bleibt wie es war).
- Archivos: `supabase/migrations/20261127175740_office_ki_guthaben_und_limit.sql`, `office-uebersicht.js` (v5), `app/office-verwaltung.css` (v2), `app/index.html`; Tests: `tests/office-uebersicht.test.mjs`, `tests/sql/office-ki-guthaben-limit-acceptance.sql` (neu, in `.github/workflows/verify.yml`).
- Base de datos: migración `20261127175740_office_ki_guthaben_und_limit` — aplicada en Supabase: sí (MCP, 27.11., nach grüner Abnahme im CI). Garis Ablesungen aus seinen Bildschirmen eingetragen (je eine neue Zeile, 18:20 Uhr): Guthaben 12,01 $, November 7,93 $ bei Limit 50 $ und Warnung 80 %.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` grün; Chromium mit Fake-Supabase (Desktop und Telefon): beide Karten, Balken mit Enden und Legende, Systemstatus mit beiden Prüfungen.
- Quedó pendiente o sin probar: die Office-Prüfung warnt künftig auch, wenn das Guthaben knapp wird (Auftrag der geplanten Aufgabe).
- Riesgos o decisiones que necesitan a Gari: ob er bei OpenAI die automatische Aufladung mit Obergrenze einschaltet oder von Hand Guthaben kauft.
- PR: #215

### 2026-11-27 · Eine Oberfläche: Administration in der App, Romy nur Gespräch · Claude
- Qué cambió y por qué: Gari (27.11., 18:23): «cuando entro por ejemplo a Systemstatus se vuelve a colar de nuevo la versión de pantalla que no debe de ser … hace hasta un login entremedio … por favor revísalo en todos lados que esto no pase. Después voy a Romy y sigue la vista vieja.» Ursache: Mitglieder, KI-Nutzung und Systemstatus lagen noch auf der alten Startseite (eigene Seitenleiste, beim Laden zuerst die Anmeldung, dann die alte Oberfläche), und «Romy» zeigte im Office den Schreibtisch aus Window mit Kalender, Heute und Arbeitsplan daneben (das alte Heute). Jetzt: (1) Mitglieder, KI-Nutzung und Systemstatus sind Seiten der App (`#section=mitglieder|kinutzung|systemstatus`), «Passwort ändern» ein Dialog der App; (2) die Startseite ist nur noch Anmeldung und erstes Passwort: beide Ansichten beginnen verborgen, mit Sitzung geht es sofort in die App, jede alte Adresse führt vor der Anmeldung auf ihre Seite der App; die alte Oberfläche (Seitenleiste, Projekte, Muster, Dialoge) ist aus `index.html` und `app.js` entfernt; (3) «Romy» ist im Office nur das Gespräch über die ganze Fläche, die Eingabe in der Spalte der Nachrichten.
- Archivos: `index.html`, `app.js` (v10), `office-uebersicht.js` (Verweis auf `#section=kinutzung`), `app/office-verwaltung.js` (neu), `app/office-verwaltung.css` (neu, nur Tokens), `app/shell.js` (office65), `app/app.js` (office61), `app/dashboard.js` (office43), `app/office-assistant.css` (office9), `app/index.html`; Tests: `office-app`, `office-core`, `office-uebersicht`, `office-leitfaden`, `office-navigation-parity`, `office-parity`, `office-planner`, `office-terminplan-in-app`, `office-35-integration` und die Versionen in weiteren.
- Base de datos: ninguna.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` grün (580). Chromium mit dem Fake-Supabase: Romy nur Gespräch; KI-Nutzung, Systemstatus, Mitglieder als Seiten der App; `/#systemstatus` geht direkt auf `/app/#section=systemstatus`, `/` direkt auf `/app/`, ohne dass die Anmeldung erscheint; «Passwort ändern» als Dialog.
- Quedó pendiente o sin probar: mit echter Anmeldung im Browser (Gari). Der «Arbeitsplan» des Schreibtischs (Woche mit der Last je Person) kam aus Window und war nur dort zu sehen; er fehlt jetzt im Office. Wenn er gebraucht wird, gehört er in den Kalender.
- Riesgos o decisiones que necesitan a Gari: ob der Arbeitsplan im Kalender gebraucht wird.
- PR: #214

### 2026-11-27 · Projektwissen: Stand der Quellen · Claude
- Qué cambió y por qué: Gari (27.11.), zu Dokumenten aus dem Desktop im Wissen und dem Problem, dass ein altes Protokoll neueres Wissen überschreibt: «hazlo como propones … 1. manda la fecha del contenido; 2. si la fecha no se sabe, se pregunta. Si vemos que se pregunta mucho y no es eficiente, lo hablamos de nuevo.» Die Regeln des Projektwissens (`office_wissen_regeln`, gehen bei jedem Teilen an Claude und an die nächtliche Pflege) haben jetzt den Abschnitt «Stand der Quellen»: das Datum des Inhalts zählt (Protokoll, E-Mail, Angebot, Planindex mit Datum), nicht das des Hochladens; eine ältere Quelle überschreibt nie eine neuere (sie erscheint höchstens als früherer Stand); ein Widerspruch nur bei gleichem Alter oder unklarer Reihenfolge; ist das Datum nicht zu erkennen, steht die Aussage mit «Stand unklar» bei den offenen Fragen, und es wird nachgefragt.
- Archivos: `supabase/migrations/20261127161705_office_wissen_regeln_stand.sql`, `docs/PROJEKTWISSEN.md`; Tests: `tests/office-projektwissen.test.mjs`.
- Base de datos: migración `20261127161705_office_wissen_regeln_stand` (ergänzt nur den Text der Regeln) — aplicada en Supabase: sí (MCP, 27.11.; der erste Versuch kam wegen eines Fehlers der Verbindung nicht an, geprüft und wiederholt).
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` grün; die Migration läuft im CI auf einer frischen Datenbank nach allen anderen.
- Quedó pendiente o sin probar: Romys nächtliche Akte-Pflege (Motor aus Window) liest diese Regeln nicht; dort kommt dieselbe Regel mit der Arbeit am Motor.
- Riesgos o decisiones que necesitan a Gari: keine; wenn zu oft gefragt wird, sprechen wir neu darüber (Gari).
- PR: #213

### 2026-11-27 · Diktat in «Sie» · Claude
- Qué cambió y por qué: Gari (27.11.) fragte nach der Sprachfunktion von Romy («Höre zu …», «Live sprechen», «Antwort anhören», «Hier erscheint deine Transkription»). Das Diktatfenster stammt aus Window und sprach «du»: «Hier erscheint die Transkription.», «Sie können die Nachricht auch tippen.»; der Status heißt beim Öffnen überall «Höre zu …». Die Seite «Live sprechen» (`app/live/`) und ihre Funktion `isabella-live-session` gehören zum Motor aus Window (Manifest) und bleiben unverändert; was dort fehlt, steht im Plan «Voz en tiempo real» (Projekt-Dokument `claude/isabella-plan-continuidad-voz.md`, Punkte 6e–6h: mit Kontext starten, ohne Knopf fragen, Gesprochenes in den Chat).
- Archivos: `app/shell.js` (`?v=office64`), `app/app.js` (`?v=office60`), `app/index.html`; Tests: `tests/office-heute.test.mjs`, Versionsangaben.
- Base de datos: ninguna migración.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` grün.
- Quedó pendiente o sin probar: Live im Office (Motor in Window).
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #212

### 2026-11-27 · Terminplan lesbar: Namen, Kärtchen, «Heute ± 4 Wochen», Lesemodus · Claude
- Qué cambió y por qué: Gari (27.11.) gab die nächsten Schritte für die Lesbarkeit frei. (1) Passt ein Name nicht in seinen Balken, steht er rechts daneben (am Ende des Plans links davor); passt er, wandert er beim waagrechten Blättern mit, bis der Balken endet. (2) Beim Zeigen mit der Maus ein Kärtchen: Name, Zeitraum, Arbeitstage, Art, Fortschritt, Vorgänger mit Beziehung und Abstand, kritischer Weg; der Tooltip des Browsers entfällt. (3) «Heute ± 4 Wochen»: die Tage so breit, dass acht Wochen um heute ins Fenster passen; die Tageszeile zeigt bei schmalen Tagen nur die Zahl, bei sehr schmalen nur montags. (4) «Lesemodus»: auswählen ja, ziehen, Doppelklick und Kontextmenü nein, die Tabelle schmal auf PSP und Vorgang; beim Verlassen wieder so breit wie vorher (je Browser gemerkt). Dabei gefunden und behoben: der linke Griff jedes Balkens heißt «handle left» und bekam die Regel der Tabelle (`.left`): weiß und 430 px (seit #205 300 px) breit. Beim Zeigen auf einen Balken deckte dieser weiße Block den Namen zu, seit dem ersten Terminplan im Office. Die Regel gilt jetzt nur für `section.left`.
- Archivos: `terminplan.html`; Tests: `tests/terminplan-lesehilfen.test.mjs` (neu), `tests/terminplan-link-view.test.cjs` (Lesemodus nach der Prüfung der Rechte).
- Base de datos: ninguna migración.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` grün; in Chromium mit einem erfundenen Plan: Namen neben kurzen Balken, Name wandert beim Blättern mit (verschoben um 140 px), Kärtchen beim Zeigen, «Heute ± 4 Wochen», Lesemodus (Tabelle 360 px); der Griff misst wieder 7 px.
- Quedó pendiente o sin probar: auf dem iPad (kein Zeigen mit der Maus: dort kein Kärtchen, Antippen wählt aus).
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #211

### 2026-11-27 · Heute: ein Tag und ein Eingang · Claude
- Qué cambió y por qué: Gari (27.11.): «una sola bandeja para lo que necesita a una persona y una sola vista del día … tienes libertad, pero solo si lo piensas bien». Bestandsaufnahme: dieselben vorgeschlagenen Entscheidungen standen an drei Orten, im Bildschirm «Eingang» (in der Leiste verborgen, nur über die Zeile «N zu bestätigen» in Heute erreichbar), unter «Für dich» im Panorama und als Zahl in Heute. Dazu galten zwei Regeln: der Eingang bestätigte direkt in der Tabelle, für jede Person und ohne Protokoll; das Panorama über die Funktion des Wissens, nur für Projektleitung und Admins, mit Protokoll, «Stimmt etwas nicht?» und Grund beim Verwerfen. Vorbilder: Things zeigt den Eingang in «Heute», damit er im Tagesablauf erledigt wird; Asana und Linear trennen Benachrichtigungen (entscheiden, ablegen) von der Arbeit des Tages. Daraus: Heute ist die eine Tagesansicht und trägt oben den einen Eingang, «Braucht Sie»: nur was diese Person entscheiden darf (Projektleitung oder Admin), mit derselben Karte und denselben Regeln wie im Panorama (`MINDS_WORK.fuerDich`, aus `work.js` herausgelöst); die ersten drei, «Alle N anzeigen». Wer den alten Eingang öffnet (Links, Mitteilungen), landet dort; `bandeja.js` hält nur noch Daten und Zahl. Das Panorama bleibt der Blick auf ein Projekt mit denselben Karten. Darunter, wie mit Gari besprochen: der Tag (Termine und Fristen, «Heute erledigen», «Aufgabe hinzufügen»), «Bald fällig» (bis zu drei Aufgaben der nächsten fünf Tage), «Überfällig» zugeklappt mit «Aufräumen» (Erledigt, Auf heute, Nächste Woche; Aufgaben aus einem Terminplan bekommen ihr Datum nur vom Terminplan, Gari: «el terminplan solo quiero que se cambie desde el terminplan»), «Demnächst» über fünf Tage. Oben rechts das Wetter in Augsburg wie in Window (Open-Meteo, ohne Schlüssel, höchstens alle 30 Minuten, mit Quelle).
- Archivos: `app/ahora.js` (`?v=office5`), `app/bandeja.js` (`?v=office2`), `app/work.js` (`?v=office67`), `app/app.js` (`?v=office59`), `app/shell.js` (`?v=office63`), `app/ahora-bandeja.css` (`?v=4`), `app/index.html`; Tests: `tests/office-eingang.test.mjs` (neu geschrieben), `tests/office-heute.test.mjs` (neu), Versionsangaben in elf Tests.
- Base de datos: ninguna migración.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` grün; Heute in Chromium mit erfundenen Daten angesehen (zwei Entscheidungen, Aufgaben heute, bald, überfällig, eine davon aus dem Terminplan, Wetter); «Auf heute» legt die Aufgabe in den Tag.
- Quedó pendiente o sin probar: Romys Vorschläge aus dem Chat (Aufgabe, Termin) stehen weiter nur im Chat; ob sie in «Braucht Sie» gehören, entscheidet Gari. Der Bildschirm «Eingang» steht noch im Code, ohne Weg dorthin.
- Riesgos o decisiones que necesitan a Gari: keine; der Aufbau folgt seinem Auftrag.
- PR: #210

### 2026-11-27 · KI-Nutzung: Monatslimit statt Guthaben · Claude
- Qué cambió y por qué: Gari (27.11.): «Sobre el Monatslimit, sí prepáralo como propones». Das OpenAI-Konto des Büros arbeitet mit einem Limit je Monat, nicht mit Guthaben; die eingetragenen 7,92 $ waren der Verbrauch des Monats. Die KI-Nutzung zeigt jetzt «Monatslimit bei OpenAI»: diesen Monat ausgegeben, ein Balken mit «warnen ab» und Hochrechnung, die Hochrechnung bis Monatsende, was bleibt, und eine Stufe (Im Rahmen, Wird knapp, Fast erreicht, Reicht nicht bis Monatsende, Limit erreicht). «Ausgegeben» kommt aus drei Quellen, die beste zuerst: (1) tatsächlich bei OpenAI über die Costs-API, wenn ein Admin-Schlüssel nur zum Lesen als Secret `OPENAI_ADMIN_KEY` hinterlegt ist (neue Funktion `office-ki-kosten`, nur für Administratoren, speichert nichts; zeigt auch die Summen je OpenAI-Projekt, etwa Office und Window); (2) die Ablesung dieses Monats («Diesen Monat laut OpenAI») plus die Schätzung des Office seitdem; (3) nur die Schätzung des Office seit Monatsbeginn, mit dem Hinweis, dass Window und anderes fehlt. Die Tagesrate der Hochrechnung kommt aus den vollen Tagen bei OpenAI, aus der Ablesung (abgelesene Summe je vergangenem Tag, mindestens der Durchschnitt des Office) oder aus dem Durchschnitt des Office. Der Systemstatus prüft das Monatslimit statt des Guthabens. `office_ki_guthaben` bleibt mit seinem Verlauf, die Seite zeigt es nicht mehr.
- Archivos: `supabase/migrations/20261127152755_office_ki_monatslimit.sql` (Tabelle `office_ki_monatslimit`, `office_ki_monatslimit_eintragen`, `office_ki_nutzung` mit `monatslimit` und `monat_beginn`), `supabase/functions/office-ki-kosten/` (`index.ts`, `core.mjs`), `supabase/config.toml`, `office-uebersicht.js` (`?v=3`), `style.css` (`?v=office29`), `index.html`, `.github/workflows/verify.yml`; Tests: `tests/office-uebersicht.test.mjs`, `tests/office-ki-kosten.test.mjs` (neu), `tests/sql/office-ki-monatslimit-acceptance.sql` (neu), Versionsangaben in zwei Tests.
- Base de datos: migración `20261127152755_office_ki_monatslimit` — aplicada en Supabase: sí (MCP, 27.11.). Danach als Startwert eine Zeile eingetragen: Limit 100 $, «warnen ab» 80 %, und die 7,92 $, die Gari um 14:25 Uhr als Guthaben eingetragen hatte, als Ablesung dieses Monats zu derselben Uhrzeit.
- Deploy de funciones: `office-ki-kosten` (Workflow).
- Cómo se probó: `node --test` grün; die Karte mit Ablesung und mit tatsächlichen Kosten als Bildschirmfoto angesehen; SQL-Abnahme im CI.
- Quedó pendiente o sin probar: der Admin-Schlüssel. Nur die Inhaberin oder der Inhaber der OpenAI-Organisation legt ihn an (OpenAI → Settings → Admin keys, Rechte «Read only»), danach als Secret `OPENAI_ADMIN_KEY` in Supabase → Edge Functions → Secrets; nie in einen Chat. Bis dahin rechnet die Seite mit der Ablesung.
- Riesgos o decisiones que necesitan a Gari: der Admin-Schlüssel (oben).
- PR: #209

### 2026-11-27 · Neue Modelle für alle: GPT-6.1 Terra, GPT-6.2 Sol, GPT-6 Luna · Claude
- Qué cambió y por qué: Gari (27.11., zum Vorschlag der Modelle): «sí hazlo como lo propones. pero no solo conmigo, haz el cambio para todos». Im Code des Office: Romy in den Threads (`office-assistant`) beantwortet alltägliche Züge mit `gpt-6.1-terra` (vorher `gpt-5.6-luna`), gründliche Züge und das Lesen von Dokumenten mit `gpt-6.2-sol` (vorher `gpt-5.6-terra`); das Einordnen eines Zugs bleibt beim kleinen Modell `gpt-6-luna` und hängt nicht mehr am alltäglichen Modell. Romys Fähigkeiten (Dateien, Auswertungen) und der Hintergrund-Läufer der Aufträge arbeiten mit `gpt-6.2-sol` statt `gpt-6-astra` (ein Fünftel des Preises). Die Werkzeuge (Terminplan, Kosten, Produkte, Dokumente) bleiben bei `gpt-6.1-terra`. Die Preisliste der KI-Nutzung kennt `gpt-6.2-sol` (2 / 0,10 / 10 $), `gpt-6.2-astra` (8 / 0,40 / 40 $) und `gpt-6-luna` (0,10 / 0,01 / 0,50 $ je 1 Mio. Tokens), Stand der Preisseite von OpenAI am 27.11.2026.
- Archivos: `supabase/functions/office-assistant/chat-model-routing.mjs`, `supabase/functions/office-assistant/index.ts`, `supabase/functions/office-assistant/romy-capability-runtime.ts`, `supabase/functions/office-romy-mission-runner/index.ts`, `office-uebersicht.js` (`?v=2` in `index.html`); Tests: `tests/office-romy-runtime.test.mjs`, `tests/office-assistant.test.mjs`, `tests/office-romy-general-execution.test.mjs`, `tests/office-uebersicht.test.mjs`.
- Base de datos: ninguna migración.
- Deploy de funciones: `office-assistant`, `office-romy-mission-runner` (Workflow «Deploy Supabase Edge Functions»).
- Cómo se probó: `node --test` grün; die Modellnamen, Werkzeuge und Stufen des Nachdenkens (`low`, `medium`, `high`) auf den Modellseiten von OpenAI geprüft: alle drei Modelle können Websuche, Code Interpreter und Funktionsaufrufe in der Responses API; `gpt-6.2-sol` lehnt nur `none` ab, das das Office nicht verwendet.
- Quedó pendiente o sin probar: Romys Motor (Romy-Tab über `isabella-chat`, Präsenz, Traum, nächtliche Pflege) liest seine Modelle aus Secrets, und der Token des Workflows darf keine Secrets setzen. Gari trägt sie in Supabase → Edge Functions → Secrets ein, zuerst die des Hintergrunds: `OPENAI_UTILITY_MODEL`, `OPENAI_PRESENCE_MODEL`, `OPENAI_DREAM_MODEL`, `OPENAI_AKTE_MODEL` = `gpt-6-luna`, danach `OPENAI_MODEL` = `gpt-6.1-terra` und `OPENAI_DEEP_MODEL` = `gpt-6.2-sol`. Ohne `OPENAI_DREAM_MODEL` liefe der Traum mit dem gründlichen Modell, ohne die übrigen der Hintergrund mit dem alltäglichen. Routinen, Aufträge und das Auslesen von Quellen im Motor lesen nur `OPENAI_MODEL` und laufen danach mit Terra (heute fallen dort keine Aufrufe an). Die Fähigkeiten des Motors (`isabella-capability-runner`) haben `gpt-6-astra` fest im Code; das gehört zur Entkopplung des Motors.
- Riesgos o decisiones que necesitan a Gari: die sechs Secrets (oben).
- PR: #208

### 2026-11-27 · Keine alte Projektseite mehr; Werkzeuge nebeneinander · Claude
- Qué cambió y por qué: Gari: «algo se está colando, una página de Work vieja». Die Startseite des ersten Office (`index.html`, heute nur noch Anmeldung, Passwort und die Seiten der Administration: Mitglieder, KI-Nutzung, Systemstatus) hatte in ihrer Leiste noch «Work · Projekte verwalten» und «Tools» als eigene Ansichten; wer von KI-Nutzung oder Systemstatus aus auf «Work» klickte, sah die alte Projektseite. Jetzt führen «Work» und «Tools» in die App (`./app/#section=work`, `#section=tools`), alte Adressen (`#work`, `#project`, `#plans`, `#tools`) ebenso, und `switchView` leitet diese Ansichten immer in die App (`zurApp`). In der App heißt die Seite unter Tools jetzt «Projekte verwalten» («Projekte anlegen, Mitglieder, Nummer und Name ändern, archivieren. Gearbeitet wird in Work.»), damit sie nicht wie Work aussieht. Werkzeuge: die Karten stehen nebeneinander (so viele Spalten wie Platz ist, je mindestens 400 px), statt alle untereinander.
- Archivos: `index.html` (`app.js?v=9`), `app.js`, `app/shell.js` (`?v=office62`), `app/office.css` (`?v=office49`), `app/index.html`; Tests: `tests/office-planner.test.mjs`, `tests/office-core.test.mjs`, `tests/office-35-integration.test.mjs`, Versionsangaben in neun Tests.
- Base de datos: ninguna migración.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` grün (561); Werkzeuge bei 1500 px als Bildschirmfoto angesehen (drei Spalten).
- Quedó pendiente o sin probar: keine.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #207

### 2026-11-27 · Terminplan Bernried: Bemusterung am 07.12. · Claude
- Qué cambió y por qué: Auf Garis Wunsch (Termin mit den Bauherren, Jour fixe Mo 07.12.2026, 14:00) und nach seinen Antworten: «Bemusterungsunterlagen vorbereiten · Qualitäten, Materialien und Themenpläne» endet am Fr 04.12. statt 27.11.; der Meilenstein «Bemusterungsunterlagen an Bauherren übergeben» liegt auf dem 07.12. (Verknüpfung EA +1 AT statt +0); «Qualitätsfestlegungen und kostenrelevante Bemusterung abstimmen» läuft vom 08.12. bis 18.12. (wie bisher 9 AT, EA +1). M06 (28.01.2027) und alles danach bleiben, dort ist Puffer. Planner wie «Termine aus Terminplan», nur für die Aufgaben dieser drei Vorgänge, die noch auf dem alten Stand waren: sechs offene Aufgaben (Themenpakete und Konzept) fällig 04.12. statt 27.11., «Bemusterungsunterlagen zusammenstellen, prüfen und dem Auftraggeber übergeben» 07.12., «Bemusterung durchführen und Qualitätsentscheidungen dokumentieren (M06)» beginnt am 08.12.; erledigte bleiben. Der Stand des Plans (15.11.) bleibt, wie er war.
- Archivos: ninguno (Daten in Supabase).
- Base de datos: Datenänderung in einer Transaktion: vorher eine Sicherung in `office_terminplan_versions` («Vor Verschiebung … · Revision 16»), dann `office_terminplan_instances` (Revision 16 → 17, mit Prüfung der Revision) und acht Zeilen in `isabella_tasks` (Datum, `updated_at`).
- Deploy de funciones: ninguno.
- Cómo se probó: Abfrage vorher (welche Aufgaben sich ändern) und danach (Vorgänge, Sicherung, Aufgaben).
- Quedó pendiente o sin probar: keine.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #207

---

### 2026-11-27 · Aufräumen mit Garis OK: KI-Anfragen ohne Person, Verlauf der Zeitpläne 7 Tage · Claude
- Qué cambió y por qué: Gari hat beide Vorschläge bestätigt (27.11.2026). **KI-Anfragen ohne Person:** die vier Werkzeuge mit KI speicherten jede Anfrage mit der Person (`office_*_ai_requests`), für ein Tageslimit, das es seit dem 22.11. nicht mehr gibt; den Verbrauch zählt seit heute `office_ki_verbrauch` ohne Person. Die vier Funktionen `office_*_consume_request` prüfen weiter Anmeldung, Mitgliedschaft und Sichtbarkeit, speichern aber nichts mehr; die 8 gespeicherten Anfragen (alle Terminplan) sind gelöscht, die Tabellen bleiben leer stehen. **Verlauf der Zeitpläne:** `cron.job_run_details` hatte 114 693 Läufe seit dem 05.11. (115 MB, rund 5 MB am Tag, vor allem vier Läufe von Romy jede Minute). `private.office_cron_verlauf_aufraeumen()` löscht, was vor mehr als 7 Tagen begann; Cron `office_cron_verlauf_aufraeumen_v1` täglich 03:23 UTC, einmal sofort (danach 43 497 Läufe ab 20.11.). Der Platz wird wiederverwendet, die Datenbank wächst dadurch nicht weiter; der Systemstatus liest ohnehin nur 7 Tage.
- Archivos: `supabase/migrations/20261127145319_office_ki_anfragen_ohne_person.sql`, `supabase/migrations/20261127145327_office_cron_verlauf_aufbewahrung.sql`, `tests/office-aufraeumen.test.mjs` (neu), Erwartungen in `tests/sql/office-kosten-ai-rls-acceptance.sql`, `tests/sql/office-produktbibliothek-acceptance.sql`, `tests/sql/office-terminplan-ai-ohne-limit-acceptance.sql` und `tests/office-kosten-assistent.test.mjs` (gespeichert: 0).
- Base de datos: beide Migrationen — aplicadas en Supabase: sí (`apply_migration` am 27.11.2026 nach Garis Bestätigung; der erste Versuch um 14:3x bekam keine Antwort auf die Rückfrage und lief nicht; Dateien auf die registrierten Versionen umbenannt). Geprüft: keine Anfrage gespeichert, Funktion ohne `insert`, Cron-Job aktiv.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` grün; SQL-Abnahmen in der flüchtigen Datenbank der CI.
- Quedó pendiente o sin probar: keine.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #206

---

### 2026-11-27 · Rückmeldungen von Gari: Mustermappe, Terminplan, Panorama · Claude
- Qué cambió y por qué:
  - **Mustermappe: Eigenschaften zu Beginn aus** (Gari): die Ansicht beginnt ohne Eigenschaften; wer sie einschaltet, behält sie (gespeichert mit `v:2`). Ansichten von vor dem 27.11. beginnen einmal ohne, Zoom und Seitenleiste bleiben. Eine neue Position zeigt die Eigenschaften (Reiter «Position»), damit man sie ausfüllt; «1 Übersatz» zeigt sie wie bisher.
  - **Terminplan: Tabelle schmal** (Gari: die Balken waren kaum lesbar, die Tabelle ließ sich nicht schmaler als 853 px ziehen): jetzt bis 300 px. Je schmaler, desto weniger Spalten (Stufen über `html[data-tp-spalten]`): zuerst Fortschritt (unter 860 px), dann Verantwortlich (730), dann Dauer (620), zuletzt Anfang und Ende (550); PSP und Vorgang bleiben, der Rest steht im Dialog des Vorgangs. Doppelklick auf den Trenner: nur PSP und Vorgang (360 px), noch einmal: so breit wie vorher. Die Breite bleibt je Person gespeichert.
  - **Panorama: Rückmeldung an einer Entscheidung** (Gari: was, wenn etwas nicht stimmt; geht beim Verwerfen Wissen verloren?): unter «Warum» steht «Stimmt etwas nicht?»; der Text geht als Hinweis (`korrektur`) an die Seite der Entscheidung, sie bleibt offen, die Karte zeigt «Hinweis gesendet · wird eingearbeitet». «Verwerfen …» fragt nach dem Grund (freiwillig), verwirft über `office_wissen_entscheidung_pruefen` und hält den Grund als Hinweis fest («Verworfen: «…»»). Gelöscht wird nie etwas; verworfene Entscheidungen stehen im Wissen unter «Ersetzt oder verworfen». Eine Stelle für Beiträge im Modul (`beitragTeilen`), neu `rueckmeldung`.
- Archivos: `projektdokumente.js` (`?v=office17`), `projektdokumente.html`, `terminplan.html`, `app/work.js` (`?v=office66`), `app/office-wissen.js` (`?v=office6`), `app/office.css` (`?v=office48`), `app/index.html`; Tests: `tests/office-mustermappe.test.mjs`, `tests/browser/office-mustermappe.chromium.mjs` (Eigenschaften zu Beginn aus; die übrigen Abläufe mit eingeschalteten Eigenschaften), `tests/browser/office-terminplan-reiter.chromium.mjs` (schmal ziehen, Spalten, Doppelklick, nach dem Neuladen), `tests/browser/office-wissen.chromium.mjs` (Hinweis und Verwerfen mit Grund), Versionsangaben in zehn Tests.
- Base de datos: ninguna migración.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` grün (561); Browserprüfungen Mustermappe (12), Terminplan im Reiter (4), Wissen (11) lokal mit Chrome grün; Karte, Formular und schmale Tabelle als Bildschirmfoto angesehen.
- Quedó pendiente o sin probar: Hinweise und Gründe arbeitet die KI beim nächsten Mal ein (Claude über den Konnektor oder auf «Wissen pflegen»); noch nicht automatisch über Nacht.
- Riesgos o decisiones que necesitan a Gari: die neuen Texte.
- PR: #205

### 2026-11-27 · Projektwissen Bernried: Lichtplanungsmappe keine Projektentscheidung; zweite Testmitteilung · Claude
- Qué cambió y por qué: Gari: «Lichtplanungsmappe LPH 3 als finale Lichtabgabe … Teil der Bemusterungsmappe» ist eine Arbeitsweise der Abgabe, keine Entscheidung des Projekts. Am 26.11. war nur die Formulierungsregel herausgenommen worden, die Entscheidung blieb. Jetzt wie die beiden Arbeitsweisen vom 26.11.: Status `superseded` mit Grund («Arbeitsweise der Abgabe …, keine Projektentscheidung; steht auf der Seite»), `auf_seite` «Lichtkonzept», Eintrag `entscheidung_ersetzt` im Protokoll des Wissens. Nichts gelöscht; die Seite «Lichtkonzept» nennt die Mappe weiter im Text. Außerdem eine zweite Testmitteilung an Garis iPhone (14:38, APNs 200), um zu sehen, ob der Text entschlüsselt erscheint.
- Archivos: ninguno (Daten in Supabase).
- Base de datos: Datenänderung in `minds_work_memory` und `office_wissen_protokoll` (eine Zeile je); Testzeile in `office_push_nachrichten`.
- Deploy de funciones: ninguno.
- Cómo se probó: Abfrage danach: Status `superseded`, Grund gesetzt; Mitteilung `gesendet`.
- Quedó pendiente o sin probar: Garis Rückmeldung, was die Mitteilung zeigt.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #205

---

### 2026-11-27 · Work: die Fassung am Anfang der Werkzeugzeile, wenn die Leiste reduziert ist · Claude
- Qué cambió y por qué: Letzter offener Punkt aus dem Entwurf B2. Aufgeklappt steht die Wahl der Fassung (Terminpläne LPH 3/5, Kostenberechnungen, Mappen) unter dem Abschnitt in der Seitenleiste (#196); auf Symbole reduziert stand sie bisher in einer eigenen Zeile über dem Werkzeug. Jetzt steht sie wie im Entwurf am Anfang der Werkzeugzeile der Seite als «Name ▾» mit einem Strich dahinter («LPH 3 ▾», «Bodenbeläge ▾»), das Menü wie «•••» (gewählte blau, «+ Neue Mustermappe» unten, Esc oder ein Klick daneben schließt); die Zeile über dem Werkzeug entfällt. Liste und Wahl bleiben bei Work: `app/work-lens.js` stellt `window.TBA_WORK_FASSUNG` bereit (`ort`, `lage`, `waehlen`, `anlegen`; gelesen und geklickt wird die Leiste über dem Werkzeug, wie schon die Seitenleiste) und meldet den Seiten jede Änderung (Leiste, Fassung, auf- und zuklappen). `shared/reiter-fassung.js` in der Seite füllt den Ort (`data-reiter-fassung`), nur im Reiter und nur, wenn Work es will; hat die Seite keinen Ort, bleibt die Zeile über dem Werkzeug. Auf dem iPhone und aufgeklappt ändert sich nichts.
- Archivos: `shared/reiter-fassung.js` und `shared/reiter-fassung.css` (neu, `?v=1`), `app/work-lens.js` und `app/work-lens.css` (`?v=4`), `app/index.html`, `terminplan.html` (Ort am Anfang der Leiste), `kostenberechnung.js` (`?v=office15`, Ort in `.kb-zeile`), `kostenberechnung.html`, `projektdokumente.js` (`?v=office16`, Ort in der Zeile der Mappe), `projektdokumente.html`; Tests: `tests/office-reiter-fassung.test.mjs` (neu), `tests/browser/office-work-seitenleiste.chromium.mjs` (reduziert: «LPH 3 ▾», Menü, LPH 5 wählen, aufgeklappt wieder in der Seitenleiste), Versionsangaben in `tests/office-mustermappe.test.mjs`, `tests/office-work-reiter.test.mjs`, `tests/office-kostenberechnung.test.mjs`.
- Base de datos: ninguna migración.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` grün (561); Browserprüfungen Work-Seitenleiste lokal mit Chrome grün; Terminplan in Work, Mappe und Kostenberechnung im Reiter als Bildschirmfoto angesehen (eine Zeile, 41 und 45 px hoch).
- Quedó pendiente o sin probar: keine.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #204

---

### 2026-11-27 · Mustermappe: «Mit Romy kürzen» beim Übersatz · Claude
- Qué cambió y por qué: Letzter Teil des Übersatz-Hinweises aus dem Entwurf B2. Unter «Passt nicht ganz in den Rahmen» steht jetzt je Rahmen, wie viel zu viel ist («Kopf · Der Text passt nicht: etwa zwei Zeilen zu viel.», bei Kennwerten wie bisher, wie viele nicht auf der Seite stehen), darunter «Rahmen vergrößern» (statt ««Name» vergrößern») und, wenn Romy erreichbar ist und der Rahmen einen längeren Text hat (ab 40 Zeichen), «Mit Romy kürzen». Der Client misst am Rahmen Zeilenhöhe, Höhe des Texts und Überstand und rechnet, wie viele Zeichen passen (mit 8 % Luft); ist das weniger als 20, rät er zum Vergrößern. Romy (`office-dokumente-ai`, neue Aktion `kuerzen`) kürzt auf diese Länge, Inhalt, Zahlen, Maße und Namen bleiben; der Vorschlag erscheint in einem Dialog («Mit Romy kürzen · «Kopf»»: wie viele Zeichen passen, der Vorschlag zum Ändern mit Zähler, Romys Begründung, «Bisher» zum Vergleich), «Übernehmen» setzt ihn wie getippt (ein Schritt im Verlauf, «Text «Kopf» gekürzt»), «Verwerfen» lässt alles. Die Funktion liest dafür nur die eine Mappe (ohne Inhalt) unter RLS bei den Entscheidungsvorlagen, zählt die Anfrage wie jede andere und schreibt nur den Verbrauch (ohne Person); nur ein kürzerer Text zählt; steht im Vorschlag eine Zahl, die im bisherigen Text nicht steht, sagt es ein Hinweis im Dialog; länger als verlangt heißt «Noch etwas zu lang für den Rahmen».
- Archivos: `supabase/functions/office-dokumente-ai/core.mjs` (`KUERZEN`, Anweisung `kuerzen`, `pruefeKuerzung`, Version `office-dokumente-ai-v3`), `supabase/functions/office-dokumente-ai/index.ts` (Aktion `kuerzen`), `projektdokumente.js` (`?v=office15`: `uebersatzPruefen`, `kuerzText`, `kuerzMass`, `mitRomyKuerzen`, `kuerzDialog`, `kuerzUebernehmen`, zwei Fehlermeldungen), `projektdokumente.css` (`?v=office15`), `projektdokumente.html`, `tests/office-dokumente-ai.test.mjs`, `tests/office-mustermappe.test.mjs`, `tests/browser/office-mustermappe.chromium.mjs` (neu: vorschlagen, verwerfen, übernehmen, rückgängig), `tests/browser/fixtures/fake-supabase-dokumente.js`.
- Base de datos: ninguna migración.
- Deploy de funciones: `office-dokumente-ai` über den Workflow nach dem Merge.
- Cómo se probó: `node --test` grün (558); Browserprüfungen Mustermappe lokal mit Chrome grün; Übersatz-Hinweis und Dialog als Bildschirmfoto angesehen.
- Quedó pendiente o sin probar: mit dem echten Modell erst nach dem Deploy.
- Riesgos o decisiones que necesitan a Gari: die neuen Texte (siehe oben).
- PR: #203

---

### 2026-11-27 · Mustermappe: «Rahmen vergrößern» beim Übersatz · Claude
- Qué cambió y por qué: Wie im Entwurf (B2, Reiter «Seite»): Passt ein Text nicht in seinen Rahmen, steht unter «Passt nicht ganz in den Rahmen» je Rahmen ««Name» vergrößern». Der Rahmen wächst um so viele Felder nach unten, wie der Text braucht (ein Feld und sein Abstand sind 32 mm), höchstens bis zum Ende des Rasters; ein Schritt im Verlauf (Rückgängig). Ist darunter kein Platz, sagt eine Meldung, dass der Rahmen verschoben oder der Text gekürzt werden muss. «Mit Romy kürzen» aus dem Entwurf folgt später (braucht eine Aufgabe in der Funktion der Dokumente).
- Archivos: `projektdokumente.js` (`?v=office14`), `projektdokumente.html`, `tests/office-mustermappe.test.mjs`, `tests/browser/office-mustermappe.chromium.mjs` (neu: vergrößern und rückgängig; im Reiter: kein Platz am Ende des Rasters).
- Base de datos: ninguna migración.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` grün; Browserprüfungen Mustermappe (10) lokal mit Chrome grün.
- Quedó pendiente o sin probar: «Mit Romy kürzen».
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #202

---

### 2026-11-27 · Abläufe: «Besprechung nachbereiten» · Claude
- Qué cambió y por qué: Gari (27.11.2026) zu den «Abläufen»: so umsetzen, wie vorgeschlagen. Ein Ablauf führt durch wiederkehrende Arbeit des Büros und benutzt die vorhandenen Werkzeuge. Erster Ablauf im Projektstart (Abschnitt «Abläufe», im Panorama unter «Abläufe» verlinkt): Romy liest das Protokoll einer Besprechung einmal für die Klärungsliste und einmal für die Entscheidungsliste (`office-dokumente-ai`, Aktion `vorschlaege`, wie «Romy fragen»). Danach zeigt der Projektstart den Ablauf in vier Schritten: 1. Vorschläge prüfen (offene je Liste; nichts ohne «Übernehmen»), 2. Aufgaben im Planner für neue Klärungen mit Verantwortlichem und Frist, 3. Fristen gegen den Terminplan (Romy, `fristen_terminplan`, nur die Klärungen dieser Besprechung, auch die, deren Frist sie geändert hat), 4. Ins Projektwissen (eine Notiz mit Romys Zusammenfassung und den übernommenen Zeilen über `office_wissen_beitrag_teilen`; die KI arbeitet sie in die Seiten ein). Was zur Besprechung gehört, merkt sich der Ablauf beim «Übernehmen» (auch wenn die Zeile danach von Hand weiter bearbeitet wird). Der Stand bleibt in diesem Fenster, je Projekt; «Ablauf beenden» schließt ihn. `?ablauf=besprechung` öffnet den Dialog einmal (wartet, bis Romy bereit ist).
- Archivos: `projektdokumente.js` (`?v=office13`), `projektdokumente.css` (`?v=office14`), `projektdokumente.html`, `app/work.js` (`?v=office65`, Panorama «Abläufe»), `app/office.css` (`?v=office47`), `app/index.html`, Versionsangaben in zehn Tests, `tests/office-projektwissen.test.mjs`, `tests/browser/office-projektdokumente.chromium.mjs` (neu: der ganze Ablauf), `tests/browser/fixtures/fake-supabase-dokumente.js` (merkt sich Aufrufe von Funktionen der Datenbank).
- Base de datos: ninguna migración.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` grün; Browserprüfungen Projektstart (9), Wissen (10), Seitenleiste (6), Mustermappe (9) lokal mit Chrome grün; Bildschirmfotos von Karte, Dialog und Ablauf.
- Quedó pendiente o sin probar: der zweite Ablauf «Phasenwechsel» (Schritte an Gari vorgeschlagen, wartet auf sein OK); mit einem echten Protokoll in Produktion noch nicht gelaufen.
- Riesgos o decisiones que necesitan a Gari: die Schritte des Phasenwechsels.
- PR: #201

---

### 2026-11-27 · Work B2, Schritt 5: Panorama mit «Für dich», Themen, Entscheidungen und «Neu im Desktop» · Claude
- Qué cambió y por qué: Das Panorama im Office zeigte nur Kopf, die nächsten 14 Tage, Terminpläne und «Neu im Projektwissen». Jetzt, wie in Window, aber mit den Daten des Office und in «Sie»: «Für dich» (der Projektleitung die Entscheidungen des Wissens zur Bestätigung, mit «Warum», «Bestätigen» und «Verwerfen» über die Funktion des Wissens `office_wissen_entscheidung_pruefen`; dazu die überfälligen Aufgaben des Projekts mit «Aufgabe öffnen» und «Erledigt»), «Themen» (die Threads des Projekts mit Themenblatt, «In Claude fortsetzen»), «Entscheidungen» (die beschlossenen, mit Datum und Herkunft; «Alle im Wissen») und «Neu im Desktop» (die letzten fünf Dokumente des Projekts). Ein Teammitglied ohne Projektleitung sieht keine Knöpfe zum Bestätigen. `TBA_OFFICE_WISSEN.panorama` meldet dafür, ob die Person bestätigen darf; die Datenbank prüft es noch einmal.
- Archivos: `app/work.js` (`?v=office63`), `app/office-wissen.js` (`?v=office5`, `entscheiden`), `app/index.html`, Versionsangaben in neun Tests, `tests/browser/office-wissen.chromium.mjs` (neu: Panorama «Für dich», mit und ohne Projektleitung).
- Base de datos: ninguna migración (liest `minds_work_files`, `minds_work_memory` und `minds_work_threads` mit den bestehenden Regeln des Teams).
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` grün; Browserprüfungen Wissen (10) lokal mit Chrome grün; Bildschirmfoto des Panoramas mit Beispieldaten.
- Quedó pendiente o sin probar: die Abläufe «Besprechung nachbereiten» und «Phasenwechsel».
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #200

---

### 2026-11-27 · Work B2, Schritt 4: Wissen mit Kontextspalte, die Seiten in der Leiste · Claude
- Qué cambió y por qué: Wie im Entwurf (Variante B: «Text 680 · Kontext 300, die Seitenliste wandert in die Leiste links»). Oben eine Werkzeugzeile statt Überschrift und Einleitung: Suche, «zuletzt eingearbeitet heute, 07:12» (aus dem Verlauf), «Hinweis zu dieser Seite», «Notiz teilen» und «?» mit der Erklärung, die vorher über dem Wissen stand. Der Text der Seite bleibt höchstens 760 px breit; daneben (300 px) was zu ihr gehört: «Auf dieser Seite» (die Überschriften, ab zwei; Knöpfe statt Anker, die Adresse gehört der App), die Entscheidungen der Seite mit «Beschlossen» oder «Wartet auf Bestätigung», offene Hinweise, Herkunft, Verweise hierher, frühere Fassungen und «Hinweis geben». Reicht die Breite des Wissens nicht (gemessen am Wissen, nicht am Fenster), steht der Kontext unter dem Text. «Neu» zeigt die Zahl der Beiträge, die auf die KI warten. Am Desktop mit offener Leiste stehen Neu, Entscheidungen und die Seiten unter «Wissen» in der Seitenleiste (gespiegelt wie die Fassungen) und die Liste im Wissen entfällt; reduziert steht sie wieder im Wissen.
- Archivos: `app/office-wissen.js` (`?v=office4`), `app/office-wissen.css` (`?v=office2`, Container-Abfrage), `app/work-lens.js` und `.css` (`?v=3`), `app/index.html`, `tests/office-projektwissen.test.mjs`, `tests/browser/office-wissen.chromium.mjs` (Kontext, Zeile, schmal und breit), `tests/browser/office-work-seitenleiste.chromium.mjs` (neu: Seiten in der Leiste, reduziert im Wissen).
- Base de datos: ninguna migración.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` grün; Browserprüfungen Wissen (9) und Seitenleiste (6) lokal mit Chrome grün; Bildschirmfotos mit offener und reduzierter Leiste.
- Quedó pendiente o sin probar: Panorama vervollständigen (Für dich, Register, Themen, Neu im Desktop).
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #199

---

### 2026-11-27 · Work B2, Schritt 3: Mustermappe mit Seiten als Bildern und Eigenschaften in Reitern · Claude
- Qué cambió y por qué: Wie im Entwurf (Variante B, «Seiten als Bilder, Eigenschaften in Reitern»; die Seite wird größer). Links ein Streifen mit kleinen Seiten (wie im PDF gesetzt, ohne Eingabefelder; Bilder laden erst beim Hinsehen) statt der Liste in Worten; «Seiten · n» mit «+» (Position hinzufügen …, Freie Seite, Übersicht, Deckblatt, Vergleich und Material je Position); «neuer Stand» auf Seiten, deren Produkt in der Bibliothek neuer ist. Die kleine offene Seite folgt der Bühne nach jedem Schritt. Rechts die Eigenschaften in drei Reitern: «Seite» (Hinweise, Übersatz, Rahmen, die Seite), «Position» (die Position der Seite; sonst ein Satz, wo die Positionen stehen) und «Mappe» (Positionen, Angaben, Termin, Stände); gemerkt je Gerät wie Zoom und Raster. Ein angeklickter Rahmen und der Hinweis «Übersatz» zeigen «Seite», eine neue Position zeigt «Position»; Schreiben im Text wechselt nichts. Spalten 168 | Bühne | 300 px (bis 1180 px 148 | Bühne | 280), unter 760 px läuft der Streifen quer. Im Reiter schweben Meldungen oben über der Bühne und gehen nach 6 s (Warnungen nach 12 s), statt die Mappe zu verschieben.
- Archivos: `projektdokumente.js` (`?v=office12`), `projektdokumente.css` (`?v=office13`), `projektdokumente.html`, `tests/office-mustermappe.test.mjs`, `tests/browser/office-mustermappe.chromium.mjs` (Streifen, Reiter, «+», Marke «neuer Stand»; Hilfen `teil` und `hinzufuegen`).
- Base de datos: ninguna migración.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` grün; Browserprüfungen Mustermappe (9) lokal mit Chrome grün; Bildschirmfotos im Reiter bei 1180 und 1376 px.
- Quedó pendiente o sin probar: «Rahmen vergrößern» und «Mit Romy kürzen» beim Übersatz; die Wahl der Mappe in der Zeile, wenn die Leiste von Work eingeklappt ist (heute eine eigene Zeile darüber).
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #198

---

### 2026-11-27 · Work B2, Schritt 2: eine Werkzeugzeile in Terminplan, Kostenberechnung, Controlling, Produkten, Herstellern und Mustermappe · Claude
- Qué cambió y por qué: Im Entwurf vereinbart: «Eine Werkzeugzeile je Reiter. Überschrift, Einleitung und zweite Leiste der Werkzeugseiten entfallen im Reiter. Erklärungen stehen hinter «?», seltene Befehle unter «•••».» Neu `shared/werkzeugleiste.js` und `.css`: im Reiter von Work (`html.im-reiter`) verschiebt die Werkzeugzeile seltene Befehle in ein Menü «•••» (verschoben, nicht kopiert: Kennungen und Ereignisse bleiben), rückt Modus und Speicherstand an das Ende der Leiste und macht die Statuszeile zur knappen Info in derselben Zeile (voller Text im Tooltip); was die Seite später einfügt, wandert nach. Erstes Werkzeug: der Terminplan. In der Leiste bleiben «+ Aufgabe», «◆ Meilenstein», Tag/Woche/Monat/Heute, die Suche und die Info (Projektzeitraum, Vorgänge, Netzprüfung zuerst); unter «•••»: Sammelvorgang, Wochenenden ausblenden, Verbindungen, Auswertung · Netzplan, Basisplan sichern, CSV, JSON exportieren/importieren, Drucken / PDF, PDF-Verbindungen, Jetzt speichern, Legende; die Anleitung steht als «?» vor «•••» (Option `hilfe` der Werkzeugzeile). Die Kopfzeile entfällt im Reiter. Der Gantt beginnt so gut 170 px höher. Kostenberechnung: weil die Seite sich bei jeder Änderung neu zeichnet, baut sie die Zeile selbst: Ansichten (Übersicht, Positionen, Quellen, Vergleich, Bericht), knappe Angaben (LPH, Norm, Kostenstand; voll im Tooltip), Speicherstand, «Mengen aus Archicad» und «?» für die Anleitung; Kopfzeile und Knopf «Bericht für die Kostenbesprechung» entfallen im Reiter (der Bericht hat seinen Reiter). Produkte und Hersteller im Projekt: Suche, Filter, Kategorien, kurze Zahl («1 Eintrag», der volle Satz im Tooltip), «… öffnen» und «?» in einer Zeile (CSS-Raster, die Gruppen der Filterkarte fließen in die Zeile); Einleitung und Hinweis zur Herkunft der Preise stehen hinter «?». Controlling im Projekt: Projektname, Einleitung und Kicker entfallen; Honorarpakete, «Neues Honorarpaket» und «?» (die Erklärung) in einer Zeile. Mustermappe: eine Zeile über der ganzen Mappe statt Überschrift, Unterzeile und Leiste über der Bühne (welche Mappe offen ist, zeigt die Leiste von Work): Seiten, Rückgängig/Wiederholen, Seite oder gewählter Rahmen (voll im Tooltip), Zoom, Eigenschaften, «gespeichert» (Entwurf oder vorgelegt im Tooltip), «Präsentieren», «PDF», «Vorlegen» und «•••» mit dem Raster; ab 1000 px bricht die Zeile nicht um, unter 1100 px entfallen «−» und «+» (Zoom über die Auswahl). Neu auch auf der eigenen Seite: der Hinweis «1 Übersatz» in der Leiste, sobald ein Text nicht in seinen Rahmen passt (ein Klick zeigt die Eigenschaften und wählt den Rahmen), und Seiten, Bühne und Eigenschaften stehen schon ab 1000 px nebeneinander (bis 1180 px mit schmaleren Spalten; vorher rutschten die Eigenschaften unter die Bühne). Sonst bleibt außerhalb von Work (eigene Seite) alles wie bisher.
- Archivos: `produktbibliothek.js` (`?v=office10`), `herstellerkatalog.js` (`?v=office3`), `produktbibliothek.css` (`?v=office6`, auch in `herstellerkatalog.html` und `controlling.html`), `controlling.js` (`?v=office9`), `controlling.css` (`?v=office8`), `tests/browser/office-controlling.chromium.mjs`, `shared/werkzeugleiste.js` (neu, `?v=2`), `shared/werkzeugleiste.css` (neu, nur Tokens, `?v=2`), `terminplan.html`, `kostenberechnung.js` (`?v=office14`), `kostenberechnung.css` (`?v=office12`), `kostenberechnung.html`, `tests/browser/office-kostenberechnung.chromium.mjs`, Versionsangaben in zwei Tests, `tests/office-werkzeugleiste.test.mjs` (neu), `tests/browser/office-terminplan-reiter.chromium.mjs` (Kopfzeile ausgeblendet; neue Prüfung: eine Zeile, Befehle im Menü, Schalter wirken, Escape schließt), `projektdokumente.js` (`?v=office11`), `projektdokumente.css` (`?v=office12`), `projektdokumente.html`, `tests/office-mustermappe.test.mjs`, `tests/browser/office-mustermappe.chromium.mjs` (Reiter ohne Überschrift; neue Prüfung bei 1040 px: eine Zeile, «•••», Übersatz).
- Base de datos: ninguna migración.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` grün; Browserprüfungen Terminplan im Reiter, Muster-Planner, Planner–Terminplan und Mustermappe (9 Prüfungen) lokal mit Chrome grün.
- Quedó pendiente o sin probar: in der Mustermappe Filmstreifen, Inspektor mit Reitern und «Mit Romy kürzen». Lokal schlug «Datenblatt: Romy liest …» fehl, weil das Chrome hier kein PDF im Popup öffnet (nicht durch diese Änderung).
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #197

---

### 2026-11-27 · Work B2, Schritt 1: Projekt und Abschnitte in der Seitenleiste, Planner in einer Leiste · Claude
- Qué cambió y por qué: Gari hat am 27.11. die Variante B des Entwurfs gewählt, «con la barra reducida a iconos»: am Desktop stehen Projektwahl und Abschnitte des Projekts (Panorama, Wissen, Desktop, Planner, Terminplan, Kostenberechnung, Controlling, Mustermappe, Produkte, Hersteller, Threads, «+ Abschnitt») unter «Work» in den Ansichten links; die Projektzeile und die Reiterzeile oben entfallen, das Werkzeug beginnt gut 150 px höher. Auf Symbole reduziert (wie bisher beim Start) zeigt die Leiste das Kürzel des Projekts (z. B. «WL») und die Symbole der Abschnitte, die Namen im Tooltip. Die Projektwahl öffnet ein Menü neben der Leiste; «+ Abschnitt» öffnet das bekannte Menü der Abschnitte neben der Leiste. Hat ein Werkzeug mehrere Fassungen (Terminpläne LPH 3 und 5, mehrere Mappen, Kostenberechnungen), steht die Wahl unter dem Abschnitt in der Seitenleiste und die Leiste über dem Werkzeug entfällt; reduziert bleibt sie über dem Werkzeug. Die Logik bleibt in `work.js`: `work-lens.js` spiegelt Reiter und Projektwahl und klickt sie an (MutationObserver). Planner: Titel, Filter und Knöpfe stehen in einer Leiste (bricht um, wenn es eng wird). Auf dem iPhone (unter 950 px) bleibt alles wie bisher.
- Archivos: `app/work-lens.js` (neu), `app/work-lens.css` (neu, nur Tokens), `app/work.js` (`TBA_WORK_ABSCHNITTE`, Menü der Abschnitte neben der Seitenleiste, Filter in der Leiste des Boards), `app/index.html` (`work.js?v=office62`, neue Dateien), `tests/office-work-seitenleiste.test.mjs` (neu), `tests/browser/office-work-seitenleiste.chromium.mjs` (neu), `.github/workflows/verify-romy-browser.yml`, Versionsangaben in neun Tests.
- Base de datos: ninguna migración.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` grün; in Chromium (Attrappe der Tests): Abschnitte und Reiter gleich, Klick wählt den Abschnitt, Projektwahl, «+»-Menü neben der Leiste, im Kalender keine Abschnitte, reduziert nur Kürzel und Symbole, Planner in einer Zeile, iPhone unverändert; die bestehenden Browserprüfungen für Planner, Start und Terminplan-Reiter grün.
- Quedó pendiente o sin probar: die nächsten Schritte von B2: eine Leiste auch in Terminplan, Kostenberechnung, Mustermappe und den übrigen Werkzeugen im Reiter; Mustermappe (Filmstreifen, Inspektor); Kontextspalte im Wissen; Panorama vervollständigen.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #196

---

### 2026-11-27 · Administration: KI-Nutzung mit Guthaben und Systemstatus · Claude
- Qué cambió y por qué: Gari will das OpenAI-Guthaben täglich im Office kontrollieren und auf einen Blick sehen, ob im Hintergrund alles läuft (wie «Uso IA» und «Estado» in Window, aber für das Büro und nur für Administratoren). Zwei neue Seiten in der Administration (Kontomenü und «Mehr» der App, nur für Administratoren): **KI-Nutzung**: geschätztes Guthaben (Betrag, den eine Administratorin oder ein Administrator bei OpenAI abliest, minus geschätzter Verbrauch seitdem), Stufe «Reicht / Wird knapp / Fast aufgebraucht / Aufgebraucht» mit «warnen ab» (Tage), Kosten heute, Ø der sieben vollen Tage, 30 Tage; Balken pro Tag (Tooltip, Tabelle); Tabellen «Nach Funktion» und «Nach Projekt». Geschätzt nach den Listenpreisen von OpenAI (Stand 27.11.2026: `gpt-6.1-terra` 1 / 0,05 / 5 $ je 1 Mio., die Modelle des Motors wie in `credit-model.mjs`, per Test gleich), mit langen Anfragen (über 272 000 Eingabe-Tokens), Websuchen (0,01 $) und Containern (0,03 $). Nie je Person: `office_ki_verbrauch` hat keine Person, und aus `minds_ai_usage` gehen nur Summen hinaus. **Systemstatus**: Romys Heartbeat, nächtliche Pflege, Zeitpläne der Datenbank (Cron), Aufrufe der Datenbank (`pg_net`), Mitteilungen aufs iPhone, Fehler im Browser (nur Meldung, Seite, Ort, Zahlen), KI-Verbrauch gegen den Median, Guthaben.
- Archivos: `supabase/migrations/20261127102635_office_admin_uebersicht.sql` (Tabelle `office_ki_guthaben`, Funktionen `office_ki_guthaben_eintragen`, `office_ki_nutzung`, `office_systemstatus`, alle nur für Administratoren), `office-uebersicht.js` (neu), `index.html` (zwei Seiten, Kontomenü, Skript; `style.css?v=office28`, `office-core.js?v=6`, `app.js?v=8`), `app.js` (`ADMIN_VIEWS`), `office-core.js` (`VIEWS`), `style.css` (nur Tokens), `app/shell.js` (zwei Links in «Mehr», `?v=office61`), `app/index.html` (`office-core.js?v=office38`), `tests/office-uebersicht.test.mjs` (neu), `tests/sql/office-admin-uebersicht-acceptance.sql` (neu), `.github/workflows/verify.yml`, Versionsangaben in sechs Tests.
- Base de datos: migración `20261127102635_office_admin_uebersicht` — aplicada en Supabase: sí (angekündigt, `apply_migration` am 27.11.2026, Datei auf die registrierte Version umbenannt). Geprüft mit Garis Sitzung (nur lesend): alle Prüfungen des Systemstatus liefern Werte, die KI-Nutzung 49 Summenzeilen.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` grün; SQL-Abnahme in der flüchtigen Datenbank der CI (Mitarbeiter und nicht mehr aktive Administratoren abgewiesen, Guthaben geprüft und gerundet, vor/nach dem Guthaben getrennt, keine Person in der Antwort); beide Seiten in Chrome mit Testdaten angesehen (Desktop und 390 px, Tooltip, kein Überlauf).
- Quedó pendiente o sin probar: Office und Window nutzen dasselbe OpenAI-Konto (Gari, 27.11.); die Seite sieht nur den Verbrauch des Office, deshalb soll das Guthaben regelmäßig neu eingetragen werden. Genaue Kosten für das ganze Konto gäbe es über die Costs API von OpenAI mit einem Admin-Schlüssel nur zum Lesen (Vorschlag an Gari). Der Preis von `gpt-5.6-sol` ist bis 30.11.2026 ein Aktionspreis.
- Riesgos o decisiones que necesitan a Gari: ob ein Admin-Schlüssel (nur lesen) für genaue Kosten angelegt werden soll.
- PR: #195

---

### 2026-11-27 · KI-Verbrauch der Office-Funktionen, ohne Person · Claude
- Qué cambió y por qué: Gari will das OpenAI-Guthaben täglich im Office im Blick haben, auch wenn das Team die Werkzeuge nutzt. Bisher schrieb nur Romys Motor (`minds_ai_usage`) seinen Verbrauch; die eigenen KI-Funktionen des Office nicht. Jetzt schreibt jeder Aufruf an OpenAI seinen Verbrauch (Modell, Tokens, davon zwischengespeichert, Websuchen) in die neue Tabelle `office_ki_verbrauch`, je Funktion und Projekt, **ohne Person** (die Tabelle hat keine Spalte dafür): `kosten` (Kostenberechnung), `dokumente`, `produkte`, `terminplan` (Einordnen und Antwort), `romy_chat` (Romy in Threads und im Assistenten, jeder Modellaufruf einzeln mit seinem Modell), `romy_faehigkeit` (Dokumente erzeugen, einmal je Lauf), `romy_gedaechtnis` (Embeddings), `romy_auftrag` (Aufträge). Gemeinsamer Helfer `supabase/functions/_office/ki-verbrauch.mjs` (eigener Ordner, weil `_shared` die Dateien des Motors aus Window enthält); er schreibt mit dem Dienst und hält nie eine Antwort auf.
- Archivos: `supabase/migrations/20261127101547_office_ki_verbrauch.sql`, `supabase/functions/_office/ki-verbrauch.mjs` (neu), `office-kosten-ai`, `office-dokumente-ai`, `office-produkt-ai`, `office-terminplan-ai`, `office-romy-mission-runner` (`index.ts`), `office-assistant` (`index.ts`, `romy-router.mjs`, `romy-capability-runtime.ts`, `romy-semantic-memory.mjs`); `tests/office-ki-verbrauch.test.mjs` (neu, auch: jede Office-Datei, die OpenAI ruft, zählt), `tests/sql/office-ki-verbrauch-acceptance.sql` (neu), `.github/workflows/verify.yml`, Muster in `tests/office-threads.test.mjs` und `tests/office-romy-like-isabella.test.mjs`.
- Base de datos: migración `20261127101547_office_ki_verbrauch` — aplicada en Supabase: sí (angekündigt, `apply_migration` am 27.11.2026, Datei auf die registrierte Version umbenannt). Geprüft: RLS an, keine Policy, `authenticated` und `anon` dürfen weder lesen noch schreiben, der Dienst schreibt.
- Deploy de funciones: `office-kosten-ai office-dokumente-ai office-produkt-ai office-terminplan-ai office-assistant office-romy-mission-runner` über den Workflow nach dem Merge.
- Cómo se probó: `node --test` grün; SQL-Abnahme in der flüchtigen Datenbank der CI.
- Quedó pendiente o sin probar: die Übersicht für Administratoren (Guthaben, Verbrauch je Tag, Funktion und Projekt) folgt im nächsten PR. Die vier Werkzeuge speichern außerdem seit ihrem Anfang jede Anfrage mit der Person (`office_*_ai_requests`, gedacht für ein Tageslimit, das es nicht mehr gibt); Vorschlag an Gari, das zu beenden.
- Riesgos o decisiones que necesitan a Gari: ob die Zähler der Anfragen je Person (`office_*_ai_requests`) entfallen sollen (löscht Daten, braucht sein OK).
- PR: #194

---

### 2026-11-27 · Fehler aus dem Browser: 30 Tage Aufbewahrung; Push in Betrieb · Claude
- Qué cambió y por qué: Gari hat die Aufbewahrungsfrist bestätigt (30 Tage). `private.office_client_fehler_aufraeumen()` löscht Zeilen, deren letztes Auftreten mehr als 30 Tage zurückliegt; Cron `office_client_fehler_aufraeumen_v1` täglich 03:17 UTC (04:17 Winterzeit). Jede Zeile gilt für einen Tag, ein Fehler, der weiter auftritt, bleibt also sichtbar. Aufrufen darf die Funktion nur die Datenbank selbst. Außerdem Push in Betrieb: Gari hat `APNS_KEY_P8` und `APNS_KEY_ID` angelegt; ein Aufruf von `office-push` hat das Anbieter-Token signiert, eine Testmitteilung (`office_push_test`) ging um 11:00 an Garis iPhone (APNs 200, «zugestellt»).
- Archivos: `supabase/migrations/20261127100440_office_client_fehler_aufbewahrung.sql`, `tests/sql/office-client-fehler-acceptance.sql` (zweiter Block: löscht nur Älteres als 30 Tage, die App darf nicht aufrufen, Cron-Job einmal), `docs/ESTADO.md`, `docs/BITACORA.md`.
- Base de datos: migración `20261127100440_office_client_fehler_aufbewahrung` — aplicada en Supabase: sí (angekündigt, `apply_migration` am 27.11.2026, Datei auf die registrierte Version umbenannt). Geprüft: Cron-Job aktiv, weder `authenticated` noch `anon` noch der Dienst dürfen die Funktion aufrufen.
- Deploy de funciones: ninguno.
- Cómo se probó: SQL-Abnahme in der flüchtigen Datenbank der CI; Push: Antwort von APNs in `office_push_nachrichten.ergebnis` (200, mit `apns-id`).
- Quedó pendiente o sin probar: ob die Testmitteilung den entschlüsselten Text zeigte oder nur «Neue Mitteilung» (sieht nur Gari auf dem iPhone).
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #193

---

### 2026-11-27 · Geplante Aufgaben: Codeprüfung, Radar, Office-Prüfung erweitert · Claude
- Qué cambió y por qué: Gari wollte, dass Claude den Code täglich prüft (zuerst alles Bestehende, bevor Window weiter wächst) und zweimal pro Woche nach Neuem sucht, das Office und Window hilft. Neu in Claude: **Codeprüfung** (Mo–Fr 04:47): erster Durchgang über 20 Bereiche beider Repos, nach Risiko geordnet (Sicherheit zuerst), danach täglich die Änderungen der letzten 24 Stunden plus ein Bereich im Wechsel; liest die Fehler aus dem Browser (`office_client_fehler`); meldet nur Belegtes (Test, Reproduktion oder Spur mit Datei:Zeile); kleine Korrekturen als Entwurfs-PR nach den Regeln des Repos, nie mergen; Sicherheitsfunde nie öffentlich (beide Repos sind öffentlich), nur an Gari. **Radar** (Mo und Do 06:52): Neuigkeiten von Anthropic, OpenAI, Apple, Supabase, GitHub und ähnlichen Werkzeugen mit konkretem Nutzen, dazu Fristen und Abkündigungen der nächsten sechs Monate. **Office-Prüfung** (täglich) prüft zusätzlich Spitzen im KI-Verbrauch (`minds_ai_usage`, nur Summen je Funktion, nie wer) und Fehler aus dem Browser, die zwei oder mehr Personen treffen oder 20-mal auftreten; `office_client_fehler` steht in der Liste der akzeptierten Hinweise (Tabelle nur für den Dienst).
- Archivos: `docs/ESTADO.md`, `docs/BITACORA.md`.
- Base de datos: ninguna migración.
- Deploy de funciones: ninguno.
- Cómo se probó: die neuen Abfragen der Office-Prüfung von Hand gelaufen (KI-Verbrauch je Funktion mit Median, Fehler aus dem Browser: noch leer).
- Quedó pendiente o sin probar: der erste Lauf (Codeprüfung und Radar am 30.11.); die KI-Funktionen des Office (Kosten, Produkte, Terminplan, Dokumente, Assistent) schreiben noch nicht in `minds_ai_usage`, die Prüfung sieht nur Romys Motor.
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #192

---

### 2026-11-27 · Fehler aus dem Browser für die Codeprüfung · Claude
- Qué cambió y por qué: Gari wollte eine tägliche Codeprüfung durch Claude; damit sie mit echten Fehlern arbeitet statt mit Vermutungen, melden die Seiten des Office jetzt, was im Browser schiefgeht. `shared/fehler-melden.js` hört auf Skriptfehler und abgelehnte Versprechen und schickt sie an `office_client_fehler_melden`: Meldung, Ort im Code (mit Version), Seite ohne Parameter, Browser in Kurzform. Nicht gemeldet: Rauschen (fremde Skripte, Erweiterungen, ResizeObserver, abgebrochene Anfragen), Wiederholungen, mehr als acht je Seitenaufruf. E-Mail-Adressen, Tokens und Parameter in fremden Adressen entfernt schon das Skript, die Datenbank noch einmal. In der Datenbank: nur aktive Mitglieder, höchstens 50 verschiedene Fehler je Person und Tag, derselbe Fehler zählt hoch. Lesen kann über die App niemand (keine Policy); die geplanten Prüfungen fragen die Tabelle direkt ab.
- Archivos: `supabase/migrations/20261127093042_office_client_fehler.sql` (Tabelle `office_client_fehler`, `private.office_fehler_saeubern`, `office_client_fehler_melden`), `shared/fehler-melden.js` (neu), eingebunden direkt nach dem Supabase-Client in `index.html`, `app/index.html`, `terminplan.html`, `kostenberechnung.html`, `controlling.html`, `projektdokumente.html`, `produktbibliothek.html`, `herstellerkatalog.html`; `tests/office-client-fehler.test.mjs`, `tests/sql/office-client-fehler-acceptance.sql`, Schritt in `.github/workflows/verify.yml`.
- Base de datos: migración `20261127093042_office_client_fehler` — aplicada en Supabase: sí (angekündigt, `apply_migration` am 27.11.2026, Datei auf die registrierte Version umbenannt). Geprüft: RLS an, keine Policy, `authenticated` darf nicht lesen, aber melden; `anon` darf nicht melden; Bereinigung entfernt Parameter, E-Mail und Token.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` grün (Skript in einer VM: bereinigt, meldet mit Ort und Version, lässt Rauschen weg, höchstens acht); SQL-Abnahme in der flüchtigen Datenbank der CI.
- Quedó pendiente o sin probar: Aufbewahrung (Vorschlag: Zeilen älter als 30 Tage löschen, als Cron) braucht Garis OK, weil sie löscht.
- Riesgos o decisiones que necesitan a Gari: die Aufbewahrungsfrist.
- PR: #191

---

### 2026-11-27 · Kalender öffnet auf heute, «+» der Reiter mittig · Claude
- Qué cambió y por qué: Gari: der Kalender zeigte nach jedem Öffnen den zuletzt angesehenen Tag; er soll immer auf heute stehen. Und das «+» am Ende der Reiter saß nicht in der Mitte des blauen Kreises. Kalender: der Schreibtisch (`dashboard.js`) und der Kalender der App (`app.js`) bringen den gespeicherten Tag nicht mehr mit, jeder Start beginnt mit heute; innerhalb der Sitzung bleibt der gewählte Tag. Bleibt die Seite über Mitternacht offen und stand sie auf «heute», rückt sie beim nächsten Hinsehen auf den neuen Tag; ein bewusst gewählter anderer Tag bleibt. «+»: statt des Schriftzeichens (sitzt je nach Schrift tiefer) ein gezeichnetes Kreuz; der Kreis wird ausdrücklich mittig gesetzt (`inset:0;margin:auto`), statt sich auf die statische Lage im Grid zu verlassen.
- Archivos: `app/dashboard.js`, `app/app.js`, `app/shell.js`, `app/work-polish.css`, `app/index.html` (Versionen), `tests/office-kalender-heute.test.mjs` (neu), `tests/office-work-reiter.test.mjs`, `tests/browser/office-planner-karten.chromium.mjs` (misst, dass Kreuz und Kreis dieselbe Mitte haben), Versionsangaben in vier weiteren Tests.
- Base de datos: ninguna migración.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` grün (532); die Browserprüfung läuft in CI.
- Quedó pendiente o sin probar: dieselbe Kalenderänderung in Window (eigener PR im Window-Repo).
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #190

---

### 2026-11-27 · Romys Mitteilungen auf das iPhone (Push über APNs, verschlüsselt) · Claude
- Qué cambió y por qué: Gari wollte, dass Romy ihm aufs iPhone schreiben kann, wenn sie ihm etwas zu sagen hat (in Window ging das über Web-Push der Web-App auf dem Home-Bildschirm; in der Window-App kann die Web-Ansicht kein Push empfangen, und im Office war Push im Motor bewusst aus). Umgesetzt wie am 25.11. entschieden: natives Push über APNs, und Apple sieht nur «Romy · Neue Mitteilung». Die Window-App erzeugt je iPhone einen Schlüssel (32 Byte) und meldet ihn mit dem APNs-Token an; der Versand verschlüsselt den Text mit AES-256-GCM, die Mitteilungserweiterung der App entschlüsselt ihn auf dem iPhone. In die Warteschlange kommt, was Romy von sich aus in den Chat schreibt (eigene Nachricht, nicht beim Öffnen der App) und dringende Hinweise (Route «interrupt»; Ruhezeiten und Budget wendet die Aufmerksamkeitssteuerung schon an), nur mit angemeldetem Gerät. Der Motor bleibt unverändert (byte-gleich mit Window).
- Archivos: `supabase/migrations/20261127064446_office_push.sql` (Tabellen `office_push_geraete`, `office_push_nachrichten`, Funktionen `office_push_geraet_anmelden`, `_abmelden`, `office_push_test`, `office_push_holen` (nur Dienst), Auslöser auf `conversation_messages`, Geheimnis und Cron `office_push_v1`), `supabase/functions/office-push/` (`core.mjs`, `index.ts`), `supabase/config.toml`, `tests/office-push.test.mjs`, `tests/sql/office-push-acceptance.sql`, `.github/workflows/verify.yml`, `tests/office-romy-vorschlaege.test.mjs` (Begründung bei Web-Push angepasst), `docs/ESTADO.md`, `docs/BITACORA.md`.
- Base de datos: migración `20261127064446_office_push` — aplicada en Supabase: sí (angekündigt, `apply_migration` am 27.11.2026; Datei auf die registrierte Version umbenannt). Tabellen mit RLS, Auslöser, fünf Funktionen, Cron `office_push_v1` und Geheimnis geprüft; Security Advisor ohne neuen Befund außer dem bekannten für `office_*`-Funktionen. Team ID und Bundle ID in `isabella_runtime_secrets` eingetragen.
- Deploy de funciones: `office-push` über den Workflow nach dem Merge. `APNS_KEY_P8` und `APNS_KEY_ID` legt Gari selbst als Secrets an (Push-Schlüssel von Apple), nie im Chat; Team ID und Bundle ID (öffentlich) trägt Claude in `isabella_runtime_secrets` ein, nicht ins Repo.
- Cómo se probó: `node --test` grün; Anbieter-Token gegen einen erzeugten P-256-Schlüssel geprüft, Verschlüsselung mit WebCrypto wieder geöffnet (Format wie CryptoKit «combined»), kein Klartext in der Anfrage an Apple, Antworten von APNs eingeordnet; `deno check` der Funktion ohne Fehler; Abnahme der Rechte in CI gegen eine leere Supabase.
- Quedó pendiente o sin probar: die App-Seite (Window-Repo: Registrierung, Mitteilungserweiterung, Tippen öffnet Romy, vierter Target in der Signatur) und der erste echte Versand an Garis iPhone.
- Riesgos o decisiones que necesitan a Gari: den Push-Schlüssel bei Apple anlegen und in Supabase speichern.
- PR: #189

---

### 2026-11-26 · Geplante Aufgaben: Office-Prüfung, Projektwissen-Pflege, Projektübersicht, Quellen-Wächter · Claude
- Qué cambió y por qué: Gari wählte vier geplante Aufgaben in Claude, zusätzlich zum Baupreisindex. **Office-Prüfung** (diaria 06:23): Heartbeat, Akte-Pflege, Cron-Jobs, `pg_net`, Edge Functions mit 5xx, Sicherheitshinweise gegen eine Liste der bekannten, Workflows auf `main`, Seite erreichbar; nur lesen, bei einem Fehler einmal neu prüfen, sonst still (Anlass: der Heartbeat fiel vom 14. bis 23.11.2026 aus, ohne dass es jemand merkte). **Projektwissen pflegen** (Mo–Fr 22:54): offene Beiträge einarbeiten, freitags alle Seiten (vergangene Termine, Doppeltes, Widersprüche); Entscheidungen nur «vorgeschlagen». **Projektübersicht** (Mo 07:21): Woche, nächste Woche (Fristen), Überfälliges, was auf Gari wartet, Widersprüche. **Quellen-Wächter** (am 3. jedes Monats 08:50): HOAI, BayBO, DIN 276, Graphisoft-Richtlinie gegen einen Stand, den die Aufgabe selbst fortschreibt.
- Archivos: `docs/PROJEKTWISSEN.md` (nächtliche Pflege; nächster Schritt: Projekte ohne Gari im Team), `docs/ESTADO.md`, `docs/BITACORA.md`.
- Base de datos: ninguna migración.
- Deploy de funciones: ninguno.
- Cómo se probó: die Abfragen der Office-Prüfung von Hand gelaufen (Heartbeat 96/0 in 24 h, alle sechs aktiven Cron-Jobs alle 1, 5 oder 15 Minuten ohne Fehler, Workflows auf `main` grün, Seite 200, GitHub-API auch ohne Anmeldung erreichbar); Werkzeuge und Felder des Connectors im Code geprüft (`write_page` mit `grund`; ein vorgeschlagener Ersatz löst eine Entscheidung erst ab, wenn er bestätigt ist).
- Quedó pendiente o sin probar: der erste echte Lauf jeder Aufgabe (Office-Prüfung 27.11. früh, Pflege 27.11. abends, Übersicht 30.11., Quellen 03.12.).
- Riesgos o decisiones que necesitan a Gari: die Pflege schreibt mit seinem Konto (Verlauf zeigt ihn als Autor, Grund «Nächtliche Pflege»).
- PR: #188

---

### 2026-11-26 · Panorama-Karte «Neu im Projektwissen» · Claude
- Qué cambió y por qué: Gari wollte eine Karte «Neu im Projektwissen» im Panorama. Sie steht in der rechten Spalte unter den Terminplänen und zeigt nur dem Projektteam (Mitgliedschaft über `office_project_members`; sonst keine Karte): die Zahl der Seiten, die Entscheidungen zur Bestätigung, die Beiträge, die auf die KI warten, und die letzten drei Änderungen mit Titel, Art und Tag (heute, gestern oder Datum). Ohne Projektwissen ein Satz, wie es entsteht. Ein Klick merkt die Ansicht oder die Seite vor (`TBA_OFFICE_WISSEN.vormerken`) und öffnet den Reiter «Wissen» dort. Die erste Fassung schnitt in der schmalen Spalte die Zeilen ab; nach dem Bildschirmfoto: Titel zuerst, Art und Tag klein, «Öffnen» statt «Wissen öffnen».
- Archivos: `app/office-wissen.js` (`panorama`, `panoramaHtml`, `vormerken`; `office3`), `app/work.js` (`office61`), `app/index.html`, `tests/office-projektwissen.test.mjs`, `tests/browser/office-wissen.chromium.mjs` (Panorama mit Team, ohne Team, leer), Versionsstände in den Tests, `docs/PROJEKTWISSEN.md`, `docs/ESTADO.md`, `docs/BITACORA.md`.
- Base de datos: ninguna migración.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (518); Chromium `office-wissen` (9) und die Work-Tests (21) grün; Bildschirmfotos angesehen.
- Quedó pendiente o sin probar: nichts Bekanntes.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: #187

---

### 2026-11-26 · Romy liest das Projektwissen (Threads) · Claude
- Qué cambió y por qué: Gari wollte, dass Romy die Seiten in ihrem Chat suchen und lesen kann. Beim Prüfen: Der Chat mit Romy läuft im Office über Windows Motor (`isabella-chat`), und dessen `search_work` liest die Projektakte mit Titel, Text und Status, findet also Seiten und Entscheidungen schon; meine frühere Aussage (#183), Romy lese die Projektakte nicht, stimmte nur für die Threads (`office-assistant`). Dort jetzt zwei lesende Werkzeuge: `search_project_knowledge` (Seiten mit Kurzfassung und Stand, Entscheidungen als «beschlossen»/«vorgeschlagen», mit Suchbegriff ein Auszug; Filterzeichen neutralisiert) und `read_project_knowledge_page` (Seite ganz bis 60.000 Zeichen, Verweise, Entscheidungen der Seite; eine zusammengeführte Seite führt zur neuen; ohne Treffer die Liste der Seiten). Beide mit dem JWT der Person, also RLS: nur das Projektteam. Anweisung und Thread-Hinweis ergänzt. Den Motor selbst nicht angefasst: er ist byte-gleich mit Window (`docs/sync-window-engine-manifest.json`, Test `romy-engine-parity`); eine Kennzeichnung der Seiten in `search_work` ginge nur über Window.
- Archivos: `supabase/functions/office-assistant/romy-tools.mjs`, `supabase/functions/office-assistant/index.ts`, `tests/office-romy-projektwissen.test.mjs` (neu), `docs/PROJEKTWISSEN.md`, `docs/ESTADO.md`, `docs/BITACORA.md`.
- Base de datos: ninguna migración.
- Deploy de funciones: `office-assistant` über den Workflow nach dem Merge.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (517); `deno check` von `office-assistant` mit denselben 100 alten Typfehlern wie auf `main` (keiner neu; die Funktion war so schon deployt).
- Quedó pendiente o sin probar: ein echter Thread mit einer Frage zum Projektwissen.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: #186

---

### 2026-11-26 · Projektwissen: schärfere Regel für Entscheidungen · Claude
- Qué cambió y por qué: Erster echter Einsatz am Abend des 26.11.2026 (drei Beiträge, 8 Seiten, 17 Entscheidungen). Das Register füllte sich mit Arbeitsregeln des Teams (wie mit Herstellern gearbeitet und formuliert wird), und eine Empfehlung an die Bauherrschaft stand als «beschlossen», obwohl ihr eigener Text sagt, dass die Bauherrschaft sie erst noch bestätigt. Mit Garis OK: Regel geschärft (nur, was das Projekt bindet; «beschlossen» nur, wenn entschieden hat, wer es zu entscheiden hat; Empfehlungen bleiben vorgeschlagen; Arbeitsregeln auf die Seite) und die drei Einträge korrigiert.
- Archivos: `supabase/migrations/20261126215655_office_projektwissen_entscheidungen.sql`, `supabase/functions/office-mcp/index.ts` (Anweisungen, `record_decision`), `app/office-wissen.js` (`office2`: «Ersetzt durch …», «Keine Projektentscheidung, sondern Arbeitsweise des Teams: steht auf der Seite …», Korrekturvermerk), `app/index.html`, `tests/office-projektwissen.test.mjs`, `tests/browser/office-wissen.chromium.mjs`, `docs/PROJEKTWISSEN.md`, `docs/OFFICE-CONNECTOR.md`, `docs/ESTADO.md`, `docs/BITACORA.md`.
- Base de datos: migración `20261126215655_office_projektwissen_entscheidungen.sql` (ändert nur den Abschnitt «Entscheidungen» der Regeln und bricht ab, wenn der Text nicht mehr der ursprüngliche ist) — aplicada en Supabase: sí (26.11.2026, `apply_migration` nach grünem CI und vor dem Merge; Regeltext danach per md5 gleich dem der Datei). Datenkorrektur in einem Projekt (nicht im Repo, mit Garis OK, per SQL, nichts gelöscht): eine Empfehlung von «beschlossen» auf «vorgeschlagen» (`confirmed_at` leer, Vermerk `korrektur`), zwei Arbeitsregeln auf «ersetzt» mit Verweis auf die Seite, auf der sie schon standen (`auf_seite`, `grund`); je ein Eintrag im Protokoll.
- Deploy de funciones: `office-mcp` über den Workflow nach dem Merge.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün; `deno check` grün; Chromium `tests/browser/office-wissen.chromium.mjs` grün (alte Entscheidungen mit «Ersetzt durch» und Verweis auf die Seite, Link führt zur Seite); Migration in PGlite nach der ersten (neuer Text, zweiter Lauf bricht ab, Abnahme weiter grün).
- Quedó pendiente o sin probar: Grenzfall im selben Projekt gelassen, wie er ist (Entscheidung zur Lichtabgabe mit eingebetteten Formulierungsregeln); ein Werkzeug, mit dem die KI bei der Pflege falsch eingeordnete Entscheidungen selbst umstellt, erst wenn es wieder vorkommt.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: #185

---

### 2026-11-26 · Projektwissen: «pásalo al Office» auch mitten im Chat und mehrmals · Claude
- Qué cambió y por qué: Gari (26.11.2026, nach #183): Er schreibt in seinen Chats weiter; «am Ende eines Chats» passt nicht. Jetzt ausdrücklich: jederzeit und mehrmals im selben Chat; ab dem zweiten Mal teilt Claude nur, was seitdem neu ist oder sich geändert hat (als Fortsetzung, dieselbe Herkunft), nie den ganzen Chat noch einmal. Bisher stand das nirgends; ein zweites Teilen hätte einen fast gleichen Beitrag erzeugt.
- Archivos: `supabase/functions/office-mcp/index.ts` (Anweisungen, Beschreibung von `share_knowledge`), `tests/office-projektwissen.test.mjs`, `docs/PROJEKTWISSEN.md`, `docs/OFFICE-CONNECTOR.md`, `docs/ESTADO.md`, `docs/BITACORA.md`.
- Base de datos: ninguna migración.
- Deploy de funciones: `office-mcp` über den Workflow nach dem Merge.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün; `deno check supabase/functions/office-mcp/index.ts` grün.
- Quedó pendiente o sin probar: der erste echte Durchgang mit einem Chat von Gari.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: #184

---

### 2026-11-26 · Projektwissen: gemeinsamer Wissenspool je Projekt (Reiter «Wissen», Connector) · Claude
- Qué cambió y por qué: Gari (26.11.2026): Was er mit Claude zu einem Projekt erarbeitet, ist Wissen des Projekts und soll für das Team gemeinsam sein, ohne starre Struktur und ohne den Desktop. Nach einer Recherche (von einer KI gepflegtes Wiki, Garten statt Strom, Evergreen Notes, ISO 19650, Entscheidungsprotokolle) ein Pool je Projekt: Beiträge (unverändert, mit Herkunft) → Seiten, die die KI anlegt, zusammenführt, fortschreibt, verknüpft und bei Widersprüchen benennt → Entscheidungen (vorgeschlagen, bis die Projektleitung bestätigt). «Pásalo al Office» genügt; das Team liest, fragt und korrigiert (Notiz, Hinweis). Konzept: `docs/PROJEKTWISSEN.md`.
- Archivos: `supabase/migrations/20261126193119_office_projektwissen.sql`, `tests/sql/office-projektwissen-acceptance.sql`, `.github/workflows/verify.yml` (Abnahme), `supabase/functions/office-mcp/office-wissen.mjs` (neu), `supabase/functions/office-mcp/index.ts` (Werkzeuge `share_knowledge`, `read_page`, `write_page`, `record_decision`, `search_knowledge`, `read_contribution`; `open_project` mit Projektwissen; Ablauf in den Anweisungen), `app/office-wissen.js` und `app/office-wissen.css` (neu), `app/work.js`, `app/shell.js`, `app/index.html`, `tests/office-projektwissen.test.mjs`, `tests/browser/office-wissen.chromium.mjs`, `.github/workflows/verify-romy-browser.yml`, angepasste Versionsstände in den Tests, `docs/PROJEKTWISSEN.md`, `docs/OFFICE-CONNECTOR.md`, `docs/ESTADO.md`, `docs/BITACORA.md`.
- Base de datos: migración `20261126193119_office_projektwissen.sql` — aplicada en Supabase: sí (26.11.2026, `apply_migration` nach grünem CI und vor dem Merge; Funktionstexte und Regeltext per md5 gleich der Datei; RLS an, `authenticated` nur `select` und auf die Regeln `update` einzelner Spalten, `execute` nur `authenticated`; Security Advisor: nur der erwartete Hinweis zu `security definer`-Funktionen, wie bei den übrigen Office-Funktionen).
- Deploy de funciones: `office-mcp` über den Workflow nach dem Merge.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (512); `deno check supabase/functions/office-mcp/index.ts` grün; Migration und Abnahme lokal gegen PGlite; Chromium `tests/browser/office-wissen.chromium.mjs` (7 Fälle: Seite mit sicherem Markdown, Herkunft, Fassungen, Verweisen und Hinweisen; Hinweis, Notiz und Bestätigen nur über die Funktionen; Suche; Teammitglied ohne Leitung; außerhalb des Teams; leer; iPhone) und die Work-Tests in Chromium grün; Bildschirmfotos angesehen.
- Quedó pendiente o sin probar: der erste echte «pásalo al Office» aus einem Chat von Gari; Romy liest das Projektwissen noch nicht (ein Werkzeug dafür wäre der nächste Schritt); Karte im Panorama; regelmäßige Pflege.
- Riesgos o decisiones que necesitan a Gari: Wer zum Team eines Projekts gehört, sieht dessen Projektwissen; wer nicht dazugehört (auch Admins), nicht. Direkt in `minds_work_memory` darf die Person, die eine Seite angelegt hat, sie weiterhin ändern (bestehende Regel der Projektakte, nicht angetastet); Löschen kann niemand.
- PR: #183

---

### 2026-11-26 · Office-Connector: Ablage im Desktop wieder entfernt · Claude
- Qué cambió y por qué: Gari (26.11.2026): Das Wissen aus seinen Claude-Chats soll gemeinsames Wissen des Projektteams werden, aber nicht im Desktop: der Desktop bleibt wie der Server eines Büros, auf dem alle sehen, was drin ist; PDFs legt jede Person selbst ab. Stattdessen ein Wissenspool je Projekt, den die KI schreibt und pflegt (das Team liest, fragt und korrigiert). Bis der Pool steht, sind `close_session` und `file_document` (#180) aus dem Connector entfernt; benutzt wurden sie nicht (der Desktop von Bernried hat keine Dateien von Claude).
- Archivos: `supabase/functions/office-mcp/index.ts` (Stand vor #180), `supabase/functions/office-mcp/office-ablage.mjs` und `tests/office-mcp-ablage.test.mjs` entfernt; `docs/OFFICE-CONNECTOR.md`, `docs/BITACORA.md`, `docs/ESTADO.md`.
- Base de datos: ninguna migración.
- Deploy de funciones: `office-mcp` über den Workflow nach dem Merge.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün; `deno check supabase/functions/office-mcp/index.ts` grün.
- Quedó pendiente o sin probar: das Projektwissen (nächster Schritt).
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: #182

---

### 2026-11-26 · Office-Connector verbunden: OAuth-Server an · Claude
- Qué cambió y por qué: Gari hat im Supabase-Dashboard des Office (Authentication → OAuth Server) den OAuth-Server eingeschaltet, den Authorization Path `/oauth-consent.html` gesetzt und «Allow Dynamic OAuth Apps» erlaubt; danach in Claude den benutzerdefinierten Connector «TBA Office» hinzugefügt (vom Handy). Damit gilt «pásalo al Office» aus seinen Claude-Chats (#180).
- Archivos: `docs/OFFICE-CONNECTOR.md` (Stand der Einrichtung), `docs/ESTADO.md`, `docs/BITACORA.md`.
- Base de datos: ninguna migración; nur die Einstellung im Dashboard (keine Änderung über Code).
- Deploy de funciones: ninguno.
- Cómo se probó: Discovery `/.well-known/oauth-authorization-server/auth/v1` antwortet mit `registration_endpoint`; die Einwilligungsseite lädt auch unter `…github.io//oauth-consent.html` (die Site URL endet mit «/»); `open_project` «Bernried» über den Connector mit Garis Login: Projekt 2401, noch keine Themen im Desktop.
- Quedó pendiente o sin probar: der erste echte Ablagevorgang (`close_session`, `file_document`) aus einem Chat von Gari.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: #181

---

### 2026-11-26 · Office-Connector: aus Claude-Chats ins Projekt ablegen (Thema festhalten, Dokument ablegen) · Claude
- Qué cambió y por qué: Gari (26.11.2026): Mit dem Window-Connector sagt er einem Claude-Chat «pásalo a Window». Dasselbe will er fürs Office, um das, was er mit Claude zu einem Projekt erarbeitet hat, ins Projekt zu bringen, sichtbar für das Projektteam (seine Wahl). Der Office-Connector (`office-mcp`, #49) konnte bisher nur lesen und Aufgaben anlegen.
  - **Wohin:** Das Panorama des Office zeigt die Projektakte noch nicht (siehe Hoja de ruta: erst nach der rechtlichen Klärung); deshalb in den gemeinsamen Desktop des Projekts, den das Team nutzt und die KI des Office liest.
  - **`close_session` (Thema festhalten):** je Thema ein Ordner (ein vorhandener Ordner gleichen Namens wird genutzt, gleich wer ihn angelegt hat), darin datierte Stände «JJMMTT Stand <Thema>.md» mit Stand, Entscheidungen (fortgeschrieben; nicht ausdrücklich Entschiedenes «vorgeschlagen»), Offene Fragen, Nächste Schritte, Fristen und Quellen; die Felder stehen zusätzlich in `metadata.themenblatt`, damit der nächste Stand darauf aufbaut. Ein neues Thema nur mit `neues_thema`; ähnliche Namen («Lichtplanung 3. BA») gehen zum bekannten Thema (`matchTopic` wie in Window). Ein gleicher Stand wird nicht noch einmal abgelegt; am selben Tag bekommt der Name die Uhrzeit.
  - **`file_document` (Dokument ablegen):** Markdown mit Kopf (Art, Datum, bei E-Mails Von, An, Betreff); Ordner: der angegebene, der des Themas oder nach Art (Dokumente, Recherchen, Notizen, Protokolle, Briefe, E-Mails); gleicher Inhalt im Projekt nur einmal, gleich wer ihn abgelegt hat.
  - **Lesen:** `open_project` nennt die Themen im Desktop mit dem jüngsten Stand, `open_topic` gibt den letzten Stand zurück (zum Weiterarbeiten in einem neuen Chat).
  - **Grenzen:** nur mit Mitgliedschaft im Projektteam (dieselbe Prüfung wie die Projektakte; Storage und RLS verlangen sie ebenfalls); nichts wird überschrieben oder gelöscht (`upsert:false`, keine Änderungen an vorhandenen Dateien). In den Anweisungen: alles deutsch, die Regeln des Leitfadens «Was darf ins TBA Office?», Fristen nur auf Wunsch als Aufgaben, danach in 3–5 Zeilen sagen, was wo liegt.
- Archivos: `supabase/functions/office-mcp/office-ablage.mjs` (neu), `supabase/functions/office-mcp/index.ts`; Tests `tests/office-mcp-ablage.test.mjs` (neu, 6); `docs/OFFICE-CONNECTOR.md`, `docs/BITACORA.md`, `docs/ESTADO.md`.
- Base de datos: ninguna migración (vorhandene Tabellen `minds_work_folders`, `minds_work_files` und Bucket `minds-work` mit ihrer RLS).
- Deploy de funciones: `office-mcp` über den Workflow nach dem Merge.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (504); `deno check supabase/functions/office-mcp/index.ts` grün. Mit einer Datenbank im Speicher: Pfad und Zeile wie beim Hochladen im Desktop (Person / Projekt / Ordner), ein neues Thema erst nach Rückfrage, der zweite Stand baut auf dem ersten auf, nichts doppelt, ohne Mitgliedschaft wird nichts geschrieben.
- Quedó pendiente o sin probar: **Der OAuth-Server des Supabase-Projekts ist aus** («OAuth server is disabled»): bis er eingeschaltet ist (Authentication → OAuth Server, Authorization Path `/oauth-consent.html`, dynamische Registrierung erlauben), kann Claude den Connector nicht verbinden; danach in Claude als benutzerdefinierten Connector hinzufügen. Mit echter Anmeldung noch nicht geprobt. Das Panorama zeigt die Themen nicht (nur der Desktop).
- Riesgos o decisiones que necesitan a Gari: den OAuth-Server einschalten (nur im Dashboard).
- PR: #180

---

### 2026-11-26 · Controlling: der Gewinn vorn, fürs Team als Stufe; «Ergebnis» heißt «Gegenüber Kalkulation» · Claude
- Qué cambió y por qué: Gari (26.11.2026): «Ergebnis am Ende netto» auf der Karte liest sich wie das Ergebnis des Projekts, vergleicht aber nur die Stunden zum Kalkulationssatz mit dem Honorar; was zählt, ist der Gewinn nach Gehältern und Bürokosten. Wer im Projekt arbeitet, soll wissen, ob es Geld verdient oder verliert, ohne daraus Gehälter ausrechnen zu können.
  - **Karte:** oben unverändert (Nummer, Name, LPH, Chips, Balken für Stunden und Honorar). Die Zahlenzeile: **Gewinn (am Ende)**, mit vollem Zugang als Betrag mit «vertraulich» (oder der Grund, warum er fehlt, etwa «Gehälter unvollständig»), für das Team als Stufe «im Plus» / «knapp» / «im Minus» mit Zeichen und ohne Betrag; **Gegenüber Kalkulation (am Ende) netto** (der bisherige Wert «Ergebnis», nur umbenannt); **Erarbeitet, nicht bezahlt netto**. «Honorar je Stunde netto» steht nur noch im Projektblatt. Die drei Zahlen stehen auf einer Höhe (Subgrid).
  - **Stufe:** über +5 % des Honorars im Plus, unter −5 % im Minus, dazwischen knapp (`gewinnStufe`, `GEWINN_GRENZE = 0.05` im Kern). «vorläufig», solange unter «Annahmen» kein «Bestätigt am» steht.
  - **Projektblatt:** erste Kachel der Gewinn (voll: Betrag; Team: Stufe mit «nach Gehältern und Bürokosten; der Betrag ist vertraulich»), dann «Gegenüber Kalkulation am Ende netto»; Einleitung, Kennzahlen, Tabelle der Stände und «So wird gerechnet» (neue Zeile «Gewinn» mit den Grenzen) mit denselben Begriffen; Bericht und Übersicht als PDF ebenso (Team: Stufe statt Betrag). «Die Lage» bleibt der Vergleich mit der Kalkulation.
  - **Datenbank:** neue Funktion `office_controlling_gewinn_stufen(p_project)` (security definer; lesen darf, wer das Projekt im Controlling sieht, `private.office_controlling_lesen`). Sie rechnet wie das Projektblatt (Personalkosten je Stand wie `office_controlling_summen`, Selbstkosten = Personalkosten × Faktor ÷ (1 + Arbeitgeberanteil), Gewinn am Ende = Honorar − Selbstkosten ÷ Leistungsstand) und gibt nur `paket_id`, `stufe` und `vorlaeufig` zurück: keine Beträge, keine Gehälter, keine Stunden je Person. Die Seite fragt sie nur ohne vollen Zugang ab; fehlt sie, bleibt die Stufe leer.
- Archivos: `controlling.js` (`?v=office8`), `controlling-kern.js` (`office7`), `controlling.css` (`office7`), `controlling.html`; `supabase/migrations/20261126162036_office_controlling_gewinn_stufen.sql` (neu); Tests `tests/office-controlling.test.mjs` (Stufe und Grenzen, derselbe Fall wie in der Abnahme, Migration, Versionen), `tests/sql/office-controlling-acceptance.sql` (für B ohne Gehalt leer, dann plus, knapp, minus; C nichts, anon abgewiesen), `tests/browser/office-controlling.chromium.mjs`, `tests/browser/fixtures/fake-supabase-controlling.js`; `docs/BITACORA.md`, `docs/ESTADO.md`.
- Base de datos: migración `20261126162036_office_controlling_gewinn_stufen` aplicada (antes avisado): eine neue Funktion, nichts entfernt oder geändert. Vorher nur lesend mit den echten Daten geprüft: ein laufendes Paket mit vollständigen Gehältern ergibt denselben Gewinn wie das Projektblatt (Stufe «plus», vorläufig). Danach als Teammitglied ohne vollen Zugang: dieselbe Stufe; ohne Anmeldung keine Zeile; `anon` darf sie nicht ausführen.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (498); Chromium Controlling grün (9: Karte mit vollem Zugang mit Betrag und «vertraulich», Karte des Teams mit «im Plus» und ohne €, Zahlen auf einer Höhe, Kacheln in der neuen Reihenfolge, «So wird gerechnet», Bericht des Teams ohne Beträge); Bildschirmfotos angesehen. Die Abnahme der Datenbank läuft im isolierten Supabase der CI.
- Quedó pendiente o sin probar: Fürs Team bleibt die Stufe «vorläufig», bis die Annahmen bestätigt sind, und leer («—»), solange in einem Paket Gehälter fehlen oder Stunden nur fürs Team stehen.
- Riesgos o decisiones que necesitan a Gari: ninguno; die Grenze von ±5 % steht im Kern und in der Funktion (bei einer Änderung beide).
- PR: #179

---

### 2026-11-26 · Mustermappe Etappe 2: Rahmen auf dem Raster, Zuschneiden auf der Seite, Fotos ziehen, Rückgängig · Claude
- Qué cambió y por qué: Gari (26.11.2026): nach der Arbeitsfläche (Etappe 1) die Etappe 2 des Editors: Rahmen Feld für Feld verschieben und in der Größe ändern, mit Doppelklick zuschneiden, Fotos aus der Bibliothek auf die Seite ziehen und rückgängig machen. Die Vorlagen bleiben das Layout zum Anfangen.
  - **Layout der Seite (Kern):** Jeder Rahmen einer Vorlage hat einen Schlüssel (`kopf`, `zonen`, `foto-1`, `text-1` …, `beschreibung`, `kennwerte`, `bild`, `tabelle` …). Was abweicht, steht in `seite.layout`, getrennt nach der Form der Seite (`layoutBasis`: `vergleich-1/2/3`, `material`, `deckblatt`, `uebersicht`, `frei`): mit einer anderen Zahl Varianten gilt wieder die Vorlage, das Angepasste kommt zurück, wenn die Zahl zurückgeht. `{c,r,w,h}` in ganzen Feldern (12 × 8, geprüft), `{aus:true}` blendet aus. Rahmen dürfen sich überlappen, Texte liegen über Fotos. Gilt auch im PDF, beim Präsentieren und in den Ständen. Die Spalten der Übersicht sind jetzt Anteile der Breite (in einem schmaleren Rahmen bleiben die Verhältnisse). `rahmenMass` nennt Felder, Millimeter und Seitenverhältnis (3:2, 4:3, A-Format, 16:9 …).
  - **Rahmen bearbeiten:** Unter dem Zeiger Umriss und Griff mit dem Namen; Klick wählt (acht Anfasser, in der Leiste z. B. «Foto A · 6 × 4 Felder · 188 × 124 mm · 3:2», rechts die Karte «Layout» mit Stelle, Überlappung, «Wie die Vorlage», «Ausblenden», ausgeblendete Rahmen und «Ganze Seite wie die Vorlage»). Ziehen am Griff verschiebt, an den Anfassern ändert die Größe; ein Foto lässt sich an sich selbst ziehen (ab 4 px). Es rastet am nächsten Feld ein (32 mm je Feld), beim Ziehen erscheinen die Felder. Pfeiltasten verschieben um ein Feld, mit Umschalt ändern sie die Größe. Texte bleiben mit einem Klick zu schreiben; solange man in einem Rahmen schreibt, hat er keine Anfasser (dort beginnt der Text), Esc verlässt den Text und zeigt sie.
  - **Zuschneiden auf der Seite:** Doppelklick auf ein Foto einer Variante: Ziehen verschiebt das Bild (es folgt dem Zeiger), Rad oder Regler vergrößert bis dreifach, hell um den Rahmen das ganze Bild; die Leiste schwebt unten über der Bühne (die Seite springt nicht). Enter oder «Fertig» übernimmt, ein Klick daneben auch, Esc bricht ab. Gespeichert wie im Dialog (`ausschnitt` am Foto, gilt auf allen Seiten).
  - **Fotos auf die Seite ziehen:** die Vorschaubilder rechts auf ein Foto derselben Variante (ersetzt) oder auf der Materialseite auf den Platz für Bild 2 und 3 (erscheint nur beim Ziehen); eigene Bilder oder ein PDF vom Schreibtisch auf jedes Foto, das Bild einer freien Seite oder das Titelbild (bleiben in der Mappe). Eine Datei neben die Fotos öffnet der Browser nicht.
  - **Rückgängig und Wiederholen:** Knöpfe in der Leiste, Strg+Z / Strg+Y (Mac ⌘Z / ⇧⌘Z) außerhalb der Textfelder; im Textfeld gilt das Rückgängig des Browsers, nach dem Verlassen ist die Eingabe ein Schritt. Ein Schritt hält nur die geänderten Felder (Seiten und Varianten je id), so bleibt, was inzwischen anderswo geändert wurde; Rückgängig zeigt die Seite, auf der es geschah. Im Verlauf: Rahmen, Fotos, Ausschnitt, Bilder der Seiten, Texte, Seiten hinzufügen, verschieben und entfernen, Anzeige und Kandidaten der Seite, Angaben der Position, Kandidaten hinzufügen und entfernen, Positionen. Mehrere Pfeiltasten kurz hintereinander sind ein Schritt. Der Verlauf gilt bis zum Neuladen.
- Archivos: `mustermappe-kern.js` (`?v=office5`), `projektdokumente.js` (`office10`), `projektdokumente.css` (`office11`), `projektdokumente.html`; Tests `tests/office-mustermappe.test.mjs` (neuer Test zum Layout, Spalten der Übersicht, Versionen), `tests/browser/office-mustermappe.chromium.mjs` (neuer Test Etappe 2); `docs/BITACORA.md`, `docs/ESTADO.md`.
- Base de datos: ninguna migración (`seite.layout` steht in `daten` der Mappe).
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (496); Chromium Mustermappe grün (8, darunter: Anfasser eine Zeile tiefer, Foto eine Spalte weiter, Pfeiltasten, PDF mit dem Layout, Rückgängig und Wiederholen mit Tasten und Knopf, Griff, «Wie die Vorlage», ausblenden und einblenden auch im PDF, Text als Schritt, Zuschneiden mit Enter und Esc ohne Sprung der Seite, eigenes Bild und Foto der Bibliothek auf die Materialseite gezogen), Projektdokumente (8), Zahlen (1), Musterplaner (5). Bildschirmfotos angesehen, das helle Bild beim Zuschneiden mit einem gestreiften Testbild geprüft (läuft genau weiter).
- Quedó pendiente o sin probar: Auf iPad und iPhone wählt ein Tippen den Rahmen, danach lässt er sich ziehen; Ziehen aus der Bibliothek geht dort nicht (dafür «Bild ändern»), am echten Gerät nicht geprobt. Bilder freier Seiten und das Titelbild werden ganz gezeigt und nicht zugeschnitten. Aus Etappe 2 noch offen: die Ansicht aller Seiten als Raster und ein Foto bewusst bis zum Blattrand. Etappe 3 (eigene Layouts speichern, Stile des Büros) und 4 (Pläne mit Positionen) folgen.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: #178

---

### 2026-11-26 · Leitfaden «Was darf ins TBA Office?» statt «Was darf auf den Desktop?» · Claude
- Qué cambió y por qué: Gari (26.11.2026): Hochladen und Teilen geht nicht nur auf dem Desktop, sondern auch in Threads und im Gespräch mit den Assistenten; die KI liest, was ins Office kommt. Der Leitfaden gilt deshalb allgemein, ohne jeden Ort aufzuzählen. Titel «Was darf ins TBA Office?»; «Kurz gesagt»: «Was wir ins TBA Office hochladen oder dort schreiben, kann eine KI lesen …», «Die Daten liegen auf einem Server in Frankfurt. Was zu einem Projekt gehört, sieht nur dessen Team.», «Was ins Office kommt, kann die KI lesen, Dateien automatisch nach wenigen Minuten.»; Grün und Gelb «ins Office» statt «auf den Desktop»; Rot «… auch nicht kurz oder in einer Nachricht: Die KI würde sie lesen, und der Text ginge an OpenAI.» Dazu, wie in der Fassung für die Büroleitung: den Vertrag nach Art. 28 DSGVO muss niemand aushandeln, OpenAI und Supabase haben ihn fest in ihren Bedingungen, er gilt mit dem Konto des Büros (Quelle Supabase ergänzt). Neuer Stand 2026-11-26 (der alte Text ist entfernt: niemand hatte ihn bestätigt, der Leitfaden ist noch ausgeschaltet). Der Link im Desktop jedes Projekts und die Überschrift in «Mitglieder» heißen jetzt auch so; der interne Schlüssel `desktop` bleibt.
- Archivos: `app/office-leitfaden.js` (`?v=office2`), `app/work.js` (`office59`), `app/index.html`, `index.html`; `supabase/migrations/20261126133400_office_leitfaden_ins_office.sql` (neu); Tests `tests/office-leitfaden.test.mjs` (Stand, Titel, kein «Desktop» im Text, die neue Migration), `tests/browser/office-leitfaden.chromium.mjs` (Stand, Titel) und die Versionen von `work.js` in sieben weiteren Tests; `docs/BITACORA.md`, `docs/ESTADO.md`.
- Base de datos: migración `20261126133400_office_leitfaden_ins_office` aplicada (antes avisado): `office_leitfaeden.version` von `2026-11-25` auf `2026-11-26`; nada borrado, `aktiv` sigue `false`.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (495); Chromium `office-leitfaden` grün (6).
- Quedó pendiente o sin probar: Freischalten bleibt bei Gari, wenn die Büroleitung unterschrieben hat und das OpenAI-Konto auf das Büro läuft. Die Fassungen für die Büroleitung (Leitfaden mit Namen, «Freigabe und Vollmacht») liegen außerhalb des Repositorys.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: #177

---

### 2026-11-26 · Controlling: drei offene Fragen, Sätze korrigieren statt neu anlegen, offene Seiten rechnen neu · Claude
- Qué cambió y por qué: Gari hat die Fragen unter «Zu klären» mit der Buchhaltung durchgesprochen (26.11.2026, vor dem Gespräch mit der Büroleitung). Gestrichen, weil geklärt: der Faktor gilt auf das Bruttogehalt allein; 21 % Arbeitgeberanteil vorerst für alle; die Jahresstunden sind hergeleitet; Wochenstunden und Urlaub stehen je Person bei den Sätzen; Sonderzahlungen (13. Gehalt, Urlaubsgeld, Boni, Jobticket) gibt es keine. Offen für die Büroleitung bleiben drei: was der Faktor deckt, woher er stammt, was der Kalkulationssatz deckt.
  - **Was die beiden gesehen haben:** Nach einer Änderung (Urlaubstage laut Vertrag) änderten sich die Sätze der Person, das Ergebnis im vertraulichen Teil des Projektblatts aber nicht. Grund: Der Dialog kannte nur «Neuer Eintrag» mit «gültig ab» heute; die Stunden bis zum letzten Stand (Stichtag davor) bewertet weiter der alte Eintrag. Dazu rechnete ein schon offener Reiter erst nach dem Neuladen.
  - **Sätze:** Wer schon Einträge hat, wählt beim Eintragen ausdrücklich «Korrektur des Eintrags ab …» (ändert ihn, die Stunden ab diesem Tag werden neu bewertet) oder «Neu ab einem Datum» (etwa eine Gehaltserhöhung; Stunden davor behalten den bisherigen Satz). Ohne Wahl wird nichts gespeichert. Vorbelegt mit dem Eintrag, der heute gilt; «Ändern» in der Liste wählt einen anderen und markiert ihn. Ein Datum, für das es schon einen Eintrag gibt, verweist auf «Korrektur». Die Liste passt in die Breite des Dialogs (Überschriften mit weichen Trennstrichen).
  - **Projektblatt:** Gilt ein neuerer Eintrag erst nach dem letzten Stand, nennt der vertrauliche Teil Person und Datum und rät, eine Angabe, die schon vorher galt, als Korrektur einzutragen (auch bei zugeklapptem «So gerechnet»).
  - **Offene Seiten:** Nach jeder Änderung meldet die Seite das über `BroadcastChannel('tba-office-controlling')`; Übersicht und Projektblatt (auch der Reiter in Work) laden dann neu, mit offenem Formular erst nach dem Schließen. «Sätze und Gehälter» selbst lädt so nicht neu, damit ein halb ausgefülltes Formular der Annahmen bleibt.
- Archivos: `controlling.js` (`?v=office7`), `controlling.css` (`office6`), `controlling-kern.js` (`office6`, nur ein Kommentar), `controlling.html`; Tests `tests/office-controlling.test.mjs` (Versionen), `tests/browser/office-controlling.chromium.mjs` (drei Fragen; neuer Test: Korrektur oder neu ab Datum, Hinweis im Blatt, ein zweiter Rahmen rechnet von selbst neu), `tests/browser/fixtures/fake-supabase-controlling.js` (jede Abfrage liest den Stand aus dem sessionStorage, damit zwei Rahmen im selben Tab dieselben Daten sehen); `docs/BITACORA.md`, `docs/ESTADO.md`.
- Base de datos: ninguna migración (ändern in `office_controlling_saetze` erlaubt die Policy für vollen Zugang schon).
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (494); Chromium `office-controlling` grün (9). Bildschirmfotos des Dialogs und der zwei Rahmen angesehen.
- Quedó pendiente o sin probar: Einträge, die eine Korrektur hätten sein sollen, ändert Gari selbst unter «Sätze und Gehälter» (Korrektur am bisherigen Eintrag, den neuen entfernen). `BroadcastChannel` im Rahmen der iPhone-App ungetestet. Die Hochrechnung «am Ende» rechnet die bisherigen Kosten je Stunde weiter, auch wenn für die restlichen Stunden schon ein neuer Satz gilt.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: #176

### 2026-11-26 · Mustermappe: Arbeitsfläche und TBA-Raster (Text auf der Seite, Kopf- und Fußzeile wie im Archicad-Master) · Claude
- Qué cambió y por qué: Gari (26.11.2026, 09:10, 10:01 und 11:59): zu viel verschenkter Platz, die Seiten in der Ansicht zu klein zum Bearbeiten; wird das Werkzeug gut, macht das Büro die Mappen nicht mehr in Archicad. Dazu ein Raster nach den Rastersystemen des Grafikdesigns statt des einfachen Rasters aus Archicad, damit Teile immer im selben Raster stehen. Recherche (Programa, Claude Design, Canva, Figma Slides, Beautiful.ai, Pitch; Raster in InDesign, Figma und Affinity; Müller-Brockmann, Gerstner, Samara), Vorschlag im Chat, Gari: «sí, me convence así … adelante con los cambios».
  - **Arbeitsfläche:** die Mappe nutzt die ganze Breite: links «Seiten», in der Mitte die Bühne, rechts «Eigenschaften» (zuerst «Nur im Büro sichtbar» und der Übersatz, dann Seite, Position, Angaben); beide Leisten lassen sich ausblenden. Am Rechner (ab 1181 px) füllt die Mappe die Höhe des Fensters, die Leisten rollen für sich. Zoom: «Einpassen» (Standard), «Seitenbreite», 25 bis 300 % der Originalgröße A3, − und +, Strg/⌘ + Mausrad am Zeiger (auch Zusammenziehen auf dem Trackpad); das Gerät merkt sich Zoom, Raster und Leisten.
  - **Text auf der Seite:** Titel, Frage, Name, «Hersteller · Serie», Beschreibung, Begründung, Deckblatt-Text sowie Titel und Text der freien Seite werden direkt auf der Seite geschrieben (`contenteditable="plaintext-only"`, dieselbe Schrift an derselben Stelle wie im PDF; Einfügen nur als Text). Kennwerte als Tabelle mit Feld und Wert je Zeile, «+ Kennwert», Enter springt zum Wert und zur nächsten Zeile. Geändertes ist innen blau umrandet. Was nicht in seinen Rahmen passt, ist rot markiert und rechts unter «Passt nicht ganz in den Rahmen» genannt (wie der Übersatz in InDesign); im PDF endet der Rahmen an der letzten ganzen Zeile. Das ersetzt die gestrichelten Felder auf der Bühne (#174) und den Umschalter «Lesegröße».
  - **TBA-Raster A3 quer:** Ränder 20 / 24 / 21 mm, Satzspiegel 380 × 252 mm, 12 × 8 quadratische Felder von 28 mm, Abstand 4 mm = Grundlinie, großes Raster 6 × 4. Rahmen aus 6 × 4 Feldern sind 3:2, aus 4 × 3 4:3, aus 7 × 5 fast A-Format (220 × 156 mm, 0,4 mm daneben). Schrift Arial: 9 pt auf 4 mm, klein 7,5 pt, Titel 20 pt auf 8 mm, mittel 14 pt, Deckblatt 40 pt auf 16 mm; jede Zeile ein Vielfaches von 4 mm. Das Blatt rechnet in seinen Millimetern (`--mm` aus der Breite, Container-Einheiten): Bühne, Präsentieren, Stand und PDF sehen gleich aus. «Raster» blendet Felder, großes Raster und Grundlinien ein (nur beim Bearbeiten).
  - **Vorlagen auf dem Raster:** Deckblatt (Titelbild 12 × 5, optional; Titel 8 × 2; Text 4 × 3), Übersicht (Tabelle 12 × 7, Spalten auf den Feldern), Vergleich (je Variante 6 oder 4 Felder breit, eine Variante 8 + 4; die Zonen über der Spalte der letzten Variante; unten Empfehlung, Kosten, Zu beachten), Material (Foto 6 × 8; rechts Kopf, kleine Fotos 3 × 2, Beschreibung, Kennwerte, Kosten, Zu beachten), freie Seite (Bild 10 × 8, Titel und Text 2 × 8).
  - **Kopf- und Fußzeile wie im Archicad-Master:** oben «Projekt | Phase | Untertitel», das Datum des Stands und «Titus Bernhard **Architekten** BDA» auf der Grundlinie 16 mm; unten «Seite/Seiten» und der Name der Seite auf 284 mm. Projekt, Phase und Untertitel stehen rechts unter Angaben › Kopfzeile (`kopf_projekt`, `kopf_phase`, `kopf_untertitel`; leer: Projektnummer und Name, keine Phase, Titel der Mappe). Ein Stand von vor dem Raster bekommt die Kopfzeile aus Projekt und Titel.
  - **Titelbild des Deckblatts** (optional, etwa ein Rendering), hochgeladen wie das Bild der freien Seite (Bild oder PDF-Seite, Speicher der Mappe).
  - Die Überschriften und Absätze der App (`.pd h2`, `.pd h3`, `.pd-druck p`) gelten nicht mehr auf dem Blatt (sonst Titel mit 19 px statt 20 pt und 6 pt Abstand unter jedem Absatz im Druck).
- Archivos: `mustermappe-kern.js` (`?v=office4`), `projektdokumente.js` (`office9`), `projektdokumente.css` (`office10`), `projektdokumente.html`; Tests `tests/office-mustermappe.test.mjs` (TBA-Raster, Rahmen je Vorlage, Kopf- und Fußzeile, Titelbild, Arbeitsfläche), `tests/browser/office-mustermappe.chromium.mjs` (Texte und Kennwerte auf der Seite, «+ Kennwert», Schrift in Millimetern auf der Bühne und im Druck, Absätze ohne Abstand); `docs/BITACORA.md`, `docs/ESTADO.md`.
- Base de datos: ninguna migración (Kopfzeile und Titelbild in `daten` der Mappe).
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (494); Chromium `office-mustermappe` (7), `office-projektdokumente` (8), `office-projektdokumente-zahlen` (1) und `office-planner-karten` (7) grün. Bildschirmfotos angesehen: 2560 × 1400 (Einpassen 97 %; alle Vorlagen, Raster, ohne Leisten, 100 %), 1440 × 1000 (47 %), iPhone, Präsentieren; das PDF A3 quer (Titel 20 pt, Deckblatt 40 pt, alles auf der Grundlinie).
- Quedó pendiente o sin probar: Etapa 2 (Rahmen auf dem Raster verschieben und in der Größe ändern, Ausschnitt per Doppelklick, Bilder aus der Bibliothek auf die Seite ziehen, Rückgängig), Etapa 3 (Master und Erscheinungsbild des Büros), Etapa 4 (Pläne mit Markierungen). Die Versalhöhe an der Oberkante des Rahmens (`text-box`) setzen Chrome und Safari; Firefox setzt den Titel etwa 1 mm tiefer. Am Laptop mit beiden Leisten erscheint die Seite mit etwa 47 %; zum Schreiben die Leisten ausblenden oder zoomen.
- Riesgos o decisiones que necesitan a Gari: Ältere Stände erscheinen im neuen Raster (die Inhalte bleiben, die Anordnung ist neu). Die Kopfzeile je Mappe ausfüllen (Adresse und Phase wie im Archicad-Master); sie steht nur in der Datenbank, nicht im Repository.
- PR: #175

### 2026-11-26 · Mustermappe: Seiten nach dem Erzeugen anpassen (Texte für diese Mappe, Bild ändern, Ausschnitt) · Claude
- Qué cambió y por qué: Gari (25.11.2026, 23:53 und 23:57): Die Seiten entstehen aus der Produktbibliothek; danach will er sie anpassen, Texte ändern und Bilder austauschen, ohne freies Verschieben (das Raster der Seitenvorlagen bleibt fest).
  - **Texte für diese Mappe:** Name, «Hersteller · Serie» und Kennwerte einer Variante stehen auf der Bühne jetzt als gestrichelte Felder (bisher fest), die Beschreibung wie bisher. Was man ändert, gilt nur für diese Mappe und steht in der Variante (`muster_name`, `muster_herkunft`, `muster_merkmale`, `muster_text`); die Produktbibliothek und der übernommene Auszug (`muster_produkt`) bleiben, wie sie sind. Ein geändertes Feld ist durchgezogen umrandet (`--m-information`, Titel «In dieser Mappe geändert»); unter der Seite steht «A: in dieser Mappe geändert. Die Produktbibliothek bleibt, wie sie ist.» mit «… zurücksetzen» je Text, den die Seite zeigt (der Vergleich zeigt keine Beschreibung). Gleich wie in der Bibliothek heißt nicht geändert; ein leerer Name auch; «Hersteller · Serie» darf leer sein (dann fehlt die Zeile im PDF). Kennwerte als Text, je Zeile «Feld: Wert»; die Seite zeigt wie bisher die ersten 5 (Vergleich) bzw. 10 (Material), das Feld sagt es, wenn es mehr sind. «Übernehmen» eines neuen Stands der Bibliothek lässt Geändertes stehen. Im PDF und im Präsentieren steht der Text ohne Felder.
  - **Bild ändern:** auf jedem Foto einer Variante (Vergleich: das Foto; Material: das große und die kleinen) beim Darüberfahren «Bild ändern», auf dem großen Foto «+ Bild», solange die Variante weniger als drei hat, auf einem leeren Platz «Bild wählen»; ohne Maus (Telefon, Tablet) stehen die Knöpfe immer da. Rechts unter «Fotos A» zusätzlich «Eigenes Bild oder Ausschnitt …». Der Dialog: links «Ausschnitt, wie im PDF» (ziehen, Pfeiltasten, + und −, Regler «Vergrößern» bis dreifach, «Ausschnitt zurücksetzen», «Als großes Bild», «Bild entfernen»), rechts die anderen Fotos aus der Produktbibliothek und «Eigenes Bild hochladen» (JPG, PNG, WebP bis 15 MB oder eine Seite aus einem PDF). Ein eigenes Bild liegt im Speicher der Mappe (`office-projektdokumente`, Pfad Dokument/Person/Datei wie bei der freien Seite), nie in der Bibliothek; es landet an seiner Stelle, auch wenn der Dialog beim Hochladen schon zu ist.
  - **Ausschnitt** je Foto `ausschnitt {x, y, z}` (Punkt in Prozent, der stehen bleibt, und Vergrößerung 1 bis 3): `object-position` und `transform: scale()` in einem Rahmen fester Größe, gleich auf der Bühne, im Präsentieren und im PDF. Die Vorschau im Dialog hat das Seitenverhältnis des Rahmens im PDF: die Seite wird dazu einmal unsichtbar wie im Druck gesetzt und gemessen (auf der Bühne sind die Felder etwas höher als der gedruckte Text, die Fotos dort flacher). Der Ausschnitt gehört zum Bild und gilt auf allen Seiten der Mappe; ein anderes Bild beginnt ohne.
  - Ohne gewähltes Foto zeigt eine Variante wie bisher das erste der Bibliothek; das lässt sich ersetzen, nicht entfernen (der Dialog sagt es). Wird das letzte gewählte Bild entfernt, steht wieder das erste der Bibliothek da, und die Meldung sagt es.
- Archivos: `mustermappe-kern.js` (`?v=office3`), `projektdokumente.js` (`office8`), `projektdokumente.css` (`office9`), `projektdokumente.html`; Tests: `tests/office-mustermappe.test.mjs` (Texte anpassen und zurücksetzen, Darstellung in Druck und Bühne, Fotos und Ausschnitt, was eine Seite zum Zurücksetzen zeigt, Seite), `tests/browser/office-mustermappe.chromium.mjs` (neuer Durchlauf «Bearbeiten nach dem Erzeugen»; Name und Kennwerte in den bestehenden Durchläufen jetzt als Felder geprüft); `docs/BITACORA.md`, `docs/ESTADO.md`.
- Base de datos: ninguna migración (alles in `daten` der Zeilen; eigene Bilder im vorhandenen Bucket mit der Policy von `20261124223855`).
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (490); Chromium `office-mustermappe` (7, darunter der neue Durchlauf: Name und Kennwerte ändern, PDF ohne Felder, zurücksetzen, eigenes Bild hochladen in den Speicher der Mappe, Vorschau im Seitenverhältnis des PDF, vergrößern und ziehen, Foto der Bibliothek, «+ Bild», entfernen bis zum Foto der Bibliothek, Bibliothek unverändert), `office-projektdokumente` (8), `office-projektdokumente-zahlen` und `office-planner-karten` grün. Bildschirmfotos angesehen (Vergleich mit geändertem Namen und Kennwerten, Dialog mit Ausschnitt am Rechner und am Telefon, Materialseite, Präsentieren) und das PDF mit Ausschnitt.
- Quedó pendiente o sin probar: eine PDF-Seite als eigenes Bild einer Variante läuft über denselben Weg wie bei der freien Seite (pdf.js; lokal ohne pdf.js, in der CI mit); Ziehen mit dem Finger auf einem echten iPhone. Die Entscheidungsliste zeigt weiter den Namen aus der Bibliothek (die Anpassung gilt nur für die Mappe).
- Riesgos o decisiones que necesitan a Gari: Der Ausschnitt gilt je Bild auf allen Seiten (Vergleich und Material haben verschieden geformte Rahmen; der gewählte Punkt bleibt in beiden stehen). Ersetzte oder entfernte eigene Bilder bleiben im Speicher der Mappe, wie bei der freien Seite; ein vorgelegter Stand zeigt sie weiter.
- PR: #174

### 2026-11-25 · Leitfaden «Was darf auf den Desktop?» mit «Gelesen» · Claude
- Qué cambió y por qué: Gari (25.11.2026, 23:20): Wer ins Office kommt, bekommt den Leitfaden beim ersten Öffnen und bestätigt mit «Gelesen»; so steht fest, dass alle im Büro die Regeln kennen, ohne eigene Einweisung (das Büro ist klein, Gari bespricht ihn mit allen, die er aufnimmt).
  - **Beim ersten Öffnen** (`app/office-leitfaden.js`): nach der Mitgliedsprüfung (`office:member`) liest das Office `office_leitfaeden`; ist der Leitfaden freigeschaltet und sein Stand noch nicht bestätigt, öffnet er sich als Dialog. «Weiter» erst nach «Gelesen», Escape schließt ihn nicht; gespeichert werden nur Person, Leitfaden und Stand, die Zeit setzt die Datenbank; schon bestätigt (23505) gilt; bei einem Fehler erscheint «Später». Am Telefon über die ganze Fläche, die Tabellen als Karten.
  - **Text** je Stand im Modul (Stand 25.11.2026 = die Fassung, die die Büroleitung bekommt): Kurz gesagt, Grün, Gelb, Rot, Gut zu wissen, Im Zweifel, Quellen. Ohne Namen, weil das Repository öffentlich ist («Die Konten bei OpenAI und Supabase laufen auf das Büro»; die Fassung für die Büroleitung nennt die Person). Unbekannter Stand oder fehlende Tabelle: nichts erscheint, nichts sperrt.
  - **Im Desktop** jedes Projekts der Link «Was darf auf den Desktop?» (nur wenn freigeschaltet), zum Nachlesen mit «Schließen» und «Gelesen am …».
  - **Mitglieder** (nur Admins): Abschnitt «Leitfaden «Was darf auf den Desktop?»» mit Stand und «Freischalten» / «Ausschalten»; bei jedem aktiven Zugang «Leitfaden gelesen am …» oder «Leitfaden noch nicht bestätigt».
  - Er beginnt **ausgeschaltet**: Gari schaltet ihn frei, wenn die Büroleitung zugestimmt hat und die Konten auf das Büro laufen (vorher stimmte der Satz über die Konten noch nicht).
- Archivos: `app/office-leitfaden.js` (neu, `?v=office1`), `app/office.css` (`office46`), `app/work.js` (`office58`), `app/index.html`; `index.html`, `app.js` (`?v=7`), `style.css` (`office27`); Migration `supabase/migrations/20261125223754_office_leitfaden.sql`; Tests: `tests/office-leitfaden.test.mjs` (neu), `tests/sql/office-leitfaden-acceptance.sql` (neu, in `verify.yml`), `tests/browser/office-leitfaden.chromium.mjs` (neu, in `verify-romy-browser.yml`), `tests/browser/fixtures/fake-supabase.js` (zusätzliche Tabellen über `window.__fakeRows`), Versionen in zehn Tests; `docs/BITACORA.md`, `docs/ESTADO.md`.
- Base de datos: migración `office_leitfaden` (zwei neue Tabellen `office_leitfaeden` und `office_leitfaden_bestaetigungen` mit RLS; Spaltenrechte: Admins ändern nur `aktiv`, eine Bestätigung trägt nur Person, Leitfaden und Stand; Triggerfunktion `private.office_leitfaeden_geaendert` setzt Zeit und Person; eine Zeile «desktop», Stand 2026-11-25, ausgeschaltet; nichts Destruktives) — aplicada en Supabase: sí, 25.11.2026 über den Supabase-Connector (`apply_migration`, Version `20261125223754`, nach Ankündigung an Gari). In Produktion geprüft: RLS an, vier Policies, Schreibrechte nur `UPDATE(aktiv)` und `INSERT(user_id, leitfaden, version)`; Rechte in einer zurückgerollten Transaktion mit dem Admin-Konto (lesen ja; bestätigen vor dem Freischalten nein; freischalten ja, die Person setzt die Datenbank; bestätigen ja, ein zweites Mal nein; Stand ändern nein; löschen nein; anon nein); danach unverändert ausgeschaltet und ohne Bestätigung. Security-Advisor: keine neuen Befunde.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (486); Chromium `office-leitfaden` (6), `office-app-boot`, `office-planner-board` und `office-planner-karten` grün; Bildschirmfotos angesehen (Dialog am Rechner und am Telefon, Desktop mit Link, Mitglieder ein- und ausgeschaltet).
- Quedó pendiente o sin probar: Freischalten in «Mitglieder», sobald die Büroleitung zugestimmt hat und das OpenAI-Konto auf das Büro läuft; der erste echte Durchlauf mit einer Kollegin oder einem Kollegen. Die Abnahme im isolierten Supabase (`office-leitfaden-acceptance.sql`) läuft in der CI.
- Riesgos o decisiones que necesitan a Gari: Ein geänderter Text braucht einen neuen Stand (Migration und Text im Modul); dann bestätigen alle noch einmal.
- PR: #173

### 2026-11-25 · Controlling: Urlaub je Person, Übersicht nach Projektnummer; Desktop des Projektteams · Claude
- Qué cambió y por qué: Rückmeldung von Gari (25.11.2026, 16:40).
  - **Urlaub je Person** (Gari: nicht alle im Büro haben gleich viele Urlaubstage): an den Sätzen zwei neue Angaben, «Urlaubstage im Jahr laut Vertrag» und «Arbeitstage je Woche» (leer: wie das Büro, anteilig, und 5 Tage). Jahresstunden der Person = Jahresstunden × Wochenstunden ÷ Vollzeit-Wochenstunden + (Urlaubstage des Büros × Wochenstunden ÷ 5 − eigene Urlaubstage × Wochenstunden ÷ Arbeitstage je Woche) × Projektanteil. Das wirkt erst, wenn unter «Annahmen» die Urlaubstage des Büros (Vollzeit) stehen; bis dahin rechnet alles wie bisher, und ein Hinweis unter der Tabelle sagt es. Gleiche Rechnung im Kern (`jahresstundenPerson`, `gehaltSatz`, `selbstkostenSatz`, `bewertung`) und in `office_controlling_summen`. Sätze-Tabelle mit den Spalten «Urlaub (Tage im Jahr)» und «Jahresstunden (der Person)»; der Dialog «Sätze» nimmt beide Angaben auf (Urlaub 0–60, Arbeitstage über 0 bis 6), übernimmt sie aus dem letzten Satz und zeigt die Jahresstunden der Person vorab. In der Herleitung heißt das Feld jetzt «Urlaubstage des Büros (Vollzeit)».
  - **Übersicht nach Projektnummer** (Gari): aufsteigend und natürlich sortiert (T-9 vor T-10), im selben Projekt nach Bezeichnung (LPH 3 vor LPH 4), dann nach Anlage; Pakete ohne Nummer am Ende. Gilt auch für die Übersicht als PDF.
  - **Desktop des Projektteams** (Gari: es wirkt, als hätte jede Person ihren eigenen Desktop): geprüft, der Desktop ist schon gemeinsam. Dateien und Ordner hängen am Projekt, lesen dürfen alle im Projektteam (RLS auf `minds_work_files` und `minds_work_folders`, Speicher `minds-work`), das sichert der Abnahmetest «project teammate must read P files regardless of uploader»; in Produktion liegt noch keine Datei. Neu: über den Kacheln «Gemeinsamer Desktop des Projektteams: …» mit den Namen des Teams, auf jeder Datei eine Zeile «von …» (wenn das Team mehr als eine Person hat). Wirklich je Person war nur das Löschen: der Speicher lässt nur die Person löschen, die hochgeladen hat (erstes Pfadstück); löschte jemand anderes, verschwand der Eintrag, die Datei blieb im Speicher liegen. Jetzt bietet der Desktop «Löschen» nur für eigene Dateien an (Ordner weiter für alle), die Duplikat-Prüfung löscht nur eigene Kopien; umbenennen und verschieben weiter alle im Team. Rot ist nur noch «Löschen» (vorher der jeweils letzte Knopf, ohne «Löschen» also «Verschieben»).
- Archivos: `controlling-kern.js` (`?v=office5`), `controlling.js` (`office6`), `controlling.html`; `app/work.js` (`office57`), `app/office-desktop-ops.js` (`office39`), `app/office.css` (`office45`), `app/index.html`; Migration `supabase/migrations/20261125160013_office_controlling_urlaub.sql`; Tests: `tests/office-controlling.test.mjs` (Reihenfolge, Urlaub je Person, Migration), `tests/office-desktop.test.mjs` (Team, «von …», Löschen), Versionsprüfungen in acht Tests, `tests/sql/office-controlling-acceptance.sql` (Urlaub je Person in `office_controlling_summen`), `tests/browser/office-controlling.chromium.mjs` und `fixtures/fake-supabase-controlling.js`; `docs/BITACORA.md`, `docs/ESTADO.md`.
- Base de datos: migración `office_controlling_urlaub` (zwei leere Spalten `urlaubstage` und `arbeitstage_woche` an `office_controlling_saetze`, begrenzt, ohne Standard; `office_controlling_summen` mit gleicher Signatur neu; nichts entfernt) — aplicada en Supabase: sí, 25.11.2026 über den Supabase-Connector (`apply_migration`, Version `20261125160013`, nach Ankündigung an Gari); in Produktion geprüft: zwei Spalten, leer, ohne Standard; `office_controlling_summen` mit der Korrektur, Rechte unverändert (authenticated).
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (478); Chromium `office-controlling`, `office-app-boot`, `office-planner-board`, `office-planner-karten`, `office-terminplan-reiter` grün (24); Desktop mit zwei Personen gerendert und angesehen (Team-Zeile, «von …» auf eigener Zeile, «Löschen» nur an der eigenen Datei, keine Fehler).
- Quedó pendiente o sin probar: Urlaubstage des Büros unter «Annahmen» und je Person an den Sätzen eintragen (Büroleitung, Buchhaltung). Desktop mit echten Personen und Dateien nicht geprüft (noch keine Datei in Produktion).
- Riesgos o decisiones que necesitan a Gari: Sollen alle im Team auch Dateien anderer löschen dürfen? Das bräuchte eine geänderte Speicher-Policy und damit Garis ausdrückliches OK; bis dahin bleibt es beim Löschen der eigenen Dateien.
- PR: #172

### 2026-11-25 · Controlling: «So gerechnet» auf Knopfdruck, Stunden grün/orange/rot, Jahresstunden aus dem Kalender, PDF · Claude
- Qué cambió y por qué: Rückmeldung von Gari (25.11.2026, 15:53) in vier Punkten.
  - **«So gerechnet» auf Knopfdruck** (Gari: braucht so zu viel Platz): im vertraulichen Teil eine Taste «So gerechnet» (blau, `aria-expanded`); zu ist die Tabelle schmal (nur bis jetzt und am Ende), offen kommt die Rechnung je Wert dazu und ein Satz, dass alles beim Öffnen der Seite aus den aktuellen Stunden, Sätzen und Annahmen gerechnet wird und nach jeder Änderung neu (gespeichert wird nur, was eingetragen ist). Der Zustand bleibt beim Neuzeichnen.
  - **Stunden grün, orange, rot** (Gari: das Braun gegen Orange, grün, wenn es gut läuft): drei neue Füllfarben in `shared/minds-design-tokens.css` (`--m-success-fill`, `--m-attention-fill`, `--m-error-fill`), nur für Balken; auf Weiß und auf der Spur mindestens 3:1 und für Farbenschwache unterscheidbar (mit dem Palettenprüfer des Dataviz-Skills gerechnet; Orange und das bisherige Rot lagen zu nah beieinander, daher ein kühleres Rot). Im Projektblatt und auf den Karten folgen die Stunden der Lage; Leistung und Bezahltes bleiben grau; das Zeichen in der Lage trägt dieselbe Farbe, die Schrift bleibt in den Statusfarben. Token-Datei überall auf `?v=3`.
  - **Jahresstunden aus dem Kalender** (Gari: zählen die 1.600 h die Feiertage 2026? braucht es den Urlaub je Person?): die 1.600 h sind eine Annahme und zählten nichts. Unter «Annahmen» jetzt «Jahresstunden aus dem Kalender herleiten»: Werktage des Jahres minus die Feiertage am Sitz des Büros (Augsburg: 14 gesetzliche, mit Mariä Himmelfahrt und dem Friedensfest; 2026 fallen 9 auf Werktage, 2025 waren es 13, 2027 sind es 8) minus Urlaub, Krankheit und weitere Tage, mal Wochenstunden ÷ 5, mal Projektanteil; «In Jahresstunden übernehmen» setzt das Ergebnis, «Speichern» hält die Angaben fest. Urlaub je Person nicht: in Teilzeit ist er anteilig, und das decken die Wochenstunden schon ab; nur wer mehr oder weniger Urlaub hat als anteilig, bräuchte einen eigenen Wert. Ostern, Feiertage, Werktage und die Herleitung rechnet der Kern (`ostern`, `feiertage`, `werktage`, `jahresstundenAusKalender`). Die Fragen «Zu klären» zu Jahresstunden und Wochenstunden nennen das jetzt.
  - **PDF** (Gari: die Zahlungen als PDF, und was sonst?): wie in Projektdokumente und Kostenberechnung über den Druckdialog («Als PDF sichern»), der Titel wird zum Dateinamen. Drei Ausgaben: **Zahlungsübersicht** (Reiter Zahlungen, «Als PDF»: Tabelle wie auf der Rechnung mit Summe, dazu Honorar, erarbeitet, bezahlt, gestellt und erarbeitet, nicht bezahlt), **Controlling-Bericht** je Paket (wählbar: Lage und Kennzahlen, Stände, Zahlungen und – nur mit vollem Zugang und nur auf Wunsch – «Zum Gehalt und Gewinn», dann als vertraulich markiert) und **Übersicht** aller Pakete quer (mit vollem Zugang auf Wunsch mit dem Gewinn).
- Archivos: `controlling.js` (`?v=office5`), `controlling-kern.js` (`office4`), `controlling.css` (`office5`), `controlling.html`, `shared/minds-design-tokens.css` (drei Füllfarben) und `?v=3` in allen Seiten, die sie laden; Migration `supabase/migrations/20261125150907_office_controlling_jahresstunden.sql`; Tests: `tests/office-controlling.test.mjs` (vier neue), `tests/office-herstellerkatalog.test.mjs` (Token-Version), `tests/sql/office-controlling-acceptance.sql` (Angaben der Herleitung, Grenze), `tests/browser/office-controlling.chromium.mjs` (Farben, Knopf, PDF, Herleitung) und `fixtures/fake-supabase-controlling.js`; `docs/BITACORA.md`, `docs/ESTADO.md`.
- Base de datos: migración `office_controlling_jahresstunden` (vier leere Spalten in `office_controlling_einstellungen`, begrenzt, ohne Standard; nichts entfernt) — aplicada en Supabase: sí, 25.11.2026 über den Supabase-Connector (`apply_migration`, Version `20261125150907`, nach Ankündigung an Gari); in Produktion geprüft: vier Spalten, leer, ohne Standard.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (475); Chromium `office-controlling` grün (8); Bildschirmfotos (Lage grün, Tabelle zu, Herleitung) und die drei Druckfassungen als PDF gerendert und angesehen.
- Quedó pendiente o sin probar: Urlaub, Krankheit, weitere Tage und Projektanteil mit der Büroleitung festlegen; ob der Druckdialog in der Window-App am iPhone aufgeht, ist nicht geprüft (im Browser ja).
- Riesgos o decisiones que necesitan a Gari: drei neue Füllfarben im gemeinsamen Gestaltungssystem (nur für Balken); kein Urlaub je Person.
- PR: #171

### 2026-11-25 · Controlling: Lage auf einen Blick, Wochenstunden, Selbstkosten und Gewinn, Annahmen mit «Zu klären» · Claude
- Qué cambió y por qué: Rückmeldung von Gari (25.11.2026, 14:58) in sechs Punkten.
  - **Lage auf einen Blick** (Gari: das Projektblatt öffnen und sofort sehen, wie das Projekt läuft): oben im Projektblatt eine Stufe aus der Hochrechnung gegenüber der Kalkulation, gemessen am Honorar – im Budget (am Ende nicht im Minus), leicht über Budget (bis 10 % des Honorars im Minus), deutlich über Budget, noch offen (ohne Leistungsstand) –, immer mit Zeichen und Wort, nie nur als Farbe; ein Satz dazu; Leistung, Stunden (vom Budget) und Bezahltes (vom Honorar) als Balken auf derselben Skala, der Leistungsstand als Strich; Kacheln: Ergebnis am Ende, Stunden für den Rest (mit dem, was im bisherigen Takt nötig ist), Erarbeitet, nicht bezahlt, und – vertraulich – Gewinn am Ende. Auf den Karten der Übersicht dieselbe Stufe als erster Chip, der Stundenbalken rot, wenn sie deutlich über Budget ist. Die zwei Balken im Projektblatt ersetzt die Lage.
  - **Neben jedem vertraulichen Wert, wie er gerechnet ist** (Gari): «Zum Gehalt» ist eine Tabelle mit «bis jetzt», «am Ende» und «So gerechnet» (je Person Stunden × Satz; Erarbeitet − Kosten; am Ende ÷ Leistungsstand), darunter die Annahmen und ob sie bestätigt sind.
  - **Wochenstunden je Person** (Gari: sonst stimmt der Stundensatz aus dem Gehalt für Teilzeit nicht): Spalte `wochenstunden` an den Sätzen (leer = Vollzeit). Jahresstunden der Person = Jahresstunden × Wochenstunden ÷ Vollzeit-Wochenstunden (neu, Standard 40); `office_controlling_summen` rechnet ebenso. Bisher war der Satz bei 20 von 40 h nur halb so hoch, wie er ist.
  - **Gemeinkostenfaktor auf das Bruttogehalt allein** (Gari): Selbstkosten je Stunde = Bruttogehalt × 12 × Faktor ÷ Jahresstunden der Person; daraus je Paket Selbstkosten und **Gewinn nach Bürokosten**, bis jetzt und hochgerechnet. Der Faktor steht nur in der Datenbank (`gemeinkostenfaktor`, ohne Standardwert), nicht im Repo; ein Test prüft das mit einer Prüfsumme.
  - **Annahmen mit Erklärung und «Zu klären»** unter «Sätze und Gehälter»: was die beiden Sätze rechnen (mit einem Beispiel, das den Eingaben folgt), je Annahme eine Erklärung, «Bestätigt am» und eine Notiz; dazu acht Fragen für das Gespräch mit der Büroleitung – Basis und Inhalt des Faktors, Herkunft und Jahr, Arbeitgeberanteil je Person (Werkstudenten und Übergangsbereich weichen ab), Jahresstunden, Wochenstunden und Überstunden, Sonderzahlungen, was der Kalkulationssatz deckt –, je mit «Warum» und «Jetzt angenommen». Bis «Bestätigt am» gesetzt ist, heißt der Gewinn «Annahmen vorläufig». Sätze-Tabelle mit Wochenstunden und Selbstkostensatz; der Dialog «Sätze» nimmt die Wochenstunden auf.
  - **Gleiche Begriffe** in Übersicht und Projektblatt: «Ergebnis am Ende netto» (statt «Prognose netto» und «Ergebnis netto» in der Prognose), «Erarbeitet, nicht bezahlt netto» (statt «Offen netto»), «Stunden am Ende».
  - **Nebenknöpfe blau** (Gari: «Paket bearbeiten» sollte blau sein): im Controlling alle Knöpfe außer den gedämpften mit blauer Schrift und blauem Rand, wie in den Projektdokumenten.
  - Mit vollem Zugang bewertet die Seite die Stunden je Person selbst (`bewertung()` im Kern, wie die Datenbank: Fortschreibung, Zuwachs zum Satz am Stichtag, nur vollständig), daher Personalkosten, Selbstkosten und die Erklärung je Person aus einer Rechnung.
  - Nachtrag zu #169: der Eintrag nannte den Gemeinkostenfaktor des Büros; jetzt nicht mehr (in der Git-Geschichte steht er noch).
- Archivos: `controlling.js` (`?v=office4`), `controlling-kern.js` (`office3`: `annahmen`, `jahresstundenPerson`, `selbstkostenSatz`, `deckungBisGehalt`, `gehaltAm`, `bewertung`, `lage`), `controlling.css` (`office4`), `controlling.html`; Migration `supabase/migrations/20261125142547_office_controlling_annahmen.sql`; Tests: `tests/office-controlling.test.mjs` (fünf neue, Prüfsumme gegen den Faktor), `tests/sql/office-controlling-acceptance.sql` (Teilzeit, Faktor, Grenzen), `tests/browser/office-controlling.chromium.mjs` und `fixtures/fake-supabase-controlling.js` (Teilzeit, erfundener Faktor); `docs/BITACORA.md`, `docs/ESTADO.md`.
- Base de datos: migración `office_controlling_annahmen` (neue Spalten, `office_controlling_summen` mit neuem Körper bei gleicher Signatur; nichts entfernt) — aplicada en Supabase: sí, 25.11.2026 über den Supabase-Connector (`apply_migration`, Version `20261125142547`, nach Ankündigung an Gari). Danach als Daten (angekündigt): die Wochenstunden der drei Einträge mit Gehalt und der Gemeinkostenfaktor des Büros, beide nach Garis Angabe, mit einer Notiz, dass sie noch zu klären sind. In Produktion geprüft: `office_controlling_summen` rechnet die Personalkosten mit den Wochenstunden und stimmt mit der Rechnung je Person überein; «Bestätigt am» bleibt leer.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (471); Chromium `office-controlling` grün (7); Bildschirmfotos von Projektblatt (Rechner und Telefon), Übersicht, abgeschlossenem Paket und «Sätze und Gehälter» angesehen.
- Quedó pendiente o sin probar: die Annahmen mit der Büroleitung klären und «Bestätigt am» setzen; den Chef auf die Liste setzen, sobald er im Office ist; Arbeitgeberkosten je Person, falls die Lohnabrechnung sie hergibt.
- Riesgos o decisiones que necesitan a Gari: die Schwellen der Lage (0 % und −10 % des Honorars) sind ein Vorschlag; die Lage misst gegen die Kalkulation, der Gewinn gegen die Selbstkosten – beide können auseinanderlaufen (etwa: über Budget und trotzdem Gewinn).
- PR: #170

### 2026-11-25 · Controlling: Gehälter nur für die Liste, Zahlungen wie die Rechnung, netto überall, «So wird gerechnet» · Claude
- Qué cambió y por qué: Rückmeldung von Gari nach der ersten Arbeit mit der Buchhaltung (25.11.2026, 13:19).
  - **Sätze und Gehälter nur für die Liste:** Gari: sehen sollen sie nur er und die Buchhaltung, später der Chef. Bisher hatte jeder Admin vollen Zugang (und wer später Admin würde, sähe die Gehälter von selbst). Jetzt zählt nur `office_controlling_zugang`: die heutigen Admins kamen beim Einspielen auf die Liste, `private.office_controlling_voll()` prüft nur noch sie, und **einschränkende** Policies (AND) halten Sätze mit Gehältern, Stunden je Person und die Annahmen auch vor Admins ohne Eintrag zurück. Die Liste ändern nur Admins, die selbst darauf stehen; sich selbst setzt niemand darauf, und in der Seite entfernt sich niemand selbst. Den Chef nimmt Gari (oder Claude auf Garis Wort) auf, sobald er im Office ist.
  - **Zahlung wie die Rechnung des Büros:** Abschlag (AZ, Honorar netto) zzgl. Nebenkosten = Netto, zzgl. 19 % MwSt = Brutto, untereinander wie auf der Rechnung. Eingetragen wird, was zur Hand ist – Abschlag, Netto oder Brutto –, der Rest rechnet sich mit; die MwSt folgt jeder Änderung (vorher musste Gari sie von Hand setzen) und lässt sich danach noch ändern. `rechnung()` in `controlling-kern.js` rundet jeden Schritt auf den Cent und trifft die Rechnung des Büros genau; vom Netto zurück zum Abschlag stimmt der Cent (geprüft über 8.000 Beträge).
  - **Tabelle der Zahlungen** in der Reihenfolge der Rechnung: Abschlag (AZ) · zzgl. 5 % Nebenkosten · Netto inkl. Nebenkosten · MwSt · Brutto. Gari schrieb «Anzahl» für die erste Spalte; auf der Rechnung steht «AZ» (Abschlagszahlung, wie im Vertrag), daher «Abschlag (AZ)».
  - **Netto bei jedem Betrag** (Gari: viele Werte sagten nicht, ob netto oder brutto): jede Kennzahl, die Balken und die Spalten nennen «netto»; ein Satz über den Kennzahlen sagt, dass alles netto ist und das Honorar ohne Nebenkosten; «zum Gehalt» heißt jetzt «Personalkosten».
  - **«So wird gerechnet»** (Gari und die Buchhaltung suchten, woher die Zahlen kommen): Knopf im Projektblatt und in der Übersicht; der Dialog nennt je Wert die Herkunft und rechnet ihn mit den Zahlen des Pakets vor (etwa Honorar × Leistungsstand = Erarbeitet).
  - Kennzahl «bezahlt»: je Zahlung ihr Abschlag, dann die Summe, damit sie auf den Cent mit der Tabelle übereinstimmt.
  - Nachtrag zu #167: der Test gegen Namen in den Dateien des Controllings nannte die Namen selbst; jetzt prüft er gegen Prüfsummen (sha256), die Namen stehen nicht mehr im Repo.
- Archivos: `controlling.js` (`?v=office3`), `controlling-kern.js` (`office2`), `controlling.css` (`office3`), `controlling.html`; Migration `supabase/migrations/20261125123652_office_controlling_nur_liste.sql`; Tests: `tests/office-controlling.test.mjs` (drei neue), `tests/sql/office-controlling-acceptance.sql` (Admin ohne Eintrag), `tests/browser/office-controlling.chromium.mjs` (Rechnung, Rechenweg, Admin ohne Eintrag) und `fixtures/fake-supabase-controlling.js`; `docs/BITACORA.md`, `docs/ESTADO.md`.
- Base de datos: migración `office_controlling_nur_liste` (Zeilen nur in `office_controlling_zugang`, `office_controlling_voll()` mit neuem Körper, nur neue, einschränkende Policies; keine entfernt) — aplicada en Supabase: sí, 25.11.2026 über den Supabase-Connector (`apply_migration`, Version `20261125123652`, nach Ankündigung an Gari). In Produktion geprüft: voller Zugang nur für die beiden Konten auf der Liste (Gari, Buchhaltung), die übrigen Mitglieder ohne. Dazu in der Notiz des laufenden Pakets LPH 3 der überholte Satz zum vorläufigen Betrag gestrichen (der Betrag steht inzwischen im Paket).
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (466); Chromium `office-controlling` grün (7); Bildschirmfotos von Projektblatt, Rechenweg, Zahlungsdialog (Rechner und Telefon) und Tabelle angesehen.
- Quedó pendiente o sin probar: den Chef auf die Liste setzen, sobald er im Office ist; der Gemeinkostenfaktor des Büros als dritte Annahme, falls Gari ihn will.
- Riesgos o decisiones que necesitan a Gari: «Abschlag (AZ)» statt «Anzahl».
- PR: #169

### 2026-11-25 · Controlling: ganze Karte, voller Zugang für die Buchhaltung; Work: Abschnitte je Projekt mit «+» · Claude
- Qué cambió y por qué: Rückmeldung von Gari zum ersten Tag mit dem Controlling (25.11.2026).
  - **Karten der Übersicht:** Gari fand nicht, wo man sie öffnet (nur der Titel war ein Link). Jetzt öffnet die ganze Karte das Projektblatt (der Link im Titel spannt sich über die Karte, Hover mit blauem Rand); fett steht das **Projekt**, darüber die Nummer, darunter das Paket.
  - **Voller Zugang zum Controlling** (Gari: die Kollegin, die die Buchhaltung macht, soll alles sehen): neue Tabelle `office_controlling_zugang` und `private.office_controlling_voll()` (Admin oder aktives Mitglied mit Eintrag). Wer dort steht, sieht alle Projekte, Stunden je Person, Sätze, Gehälter und das Ergebnis zum Gehalt und trägt ein, wird aber nicht Admin des Office. Den Zugang vergeben nur Admins, in «Sätze und Gehälter» (Abschnitt «Voller Zugang zum Controlling»). Die Seite sagt «vertraulich» statt «nur Admins».
  - **Work: Abschnitte je Projekt** (Gari: eine Machbarkeitsstudie braucht weder Kostenberechnung noch Mustermappe): Terminplan, Kostenberechnung, Mustermappe, Produkte und Hersteller nimmt jedes Projekt über **«+»** auf; immer da bleiben Panorama, Desktop, Planner, Controlling und Threads. Das «+» steht am Ende der Reiter (wie in Teams; Garis Vorschlag war links von Panorama), am Telefon klebt es am rechten Rand. Das Menü zeigt je Abschnitt «Hinzufügen» oder «Ausblenden»; die Wahl gilt für das ganze Projektteam (`office_project_abschnitte`), Ausblenden löscht nichts, und ein Link auf einen ausgeblendeten Abschnitt (Panorama, «Neuer Terminplan») nimmt ihn wieder auf. Was schon Daten hat, bekommt seine Abschnitte gleich mit. Ohne Tabelle oder bei einem Fehler steht alles da wie bisher.
- Archivos: `controlling.js` (`?v=office2`), `controlling.css` (`office2`), `controlling.html`; `app/work.js` (`?v=office56`), `app/shell.js` (`?v=office58`), `app/work-polish.css` (`?v=7`), `app/index.html`; Migrationen `supabase/migrations/20261125094004_office_controlling_zugang.sql` und `20261125094015_office_project_abschnitte.sql`; Tests: `tests/office-controlling.test.mjs`, `tests/office-work-reiter.test.mjs`, `tests/sql/office-controlling-acceptance.sql` (Buchhaltung D), `tests/browser/office-controlling.chromium.mjs` und `fixtures/fake-supabase-controlling.js` (Rolle «buchhaltung»), `tests/browser/office-planner-karten.chromium.mjs` (neuer Test «+»), Versionen in zehn weiteren Tests; `docs/BITACORA.md`, `docs/ESTADO.md`.
- Base de datos: migraciones `office_controlling_zugang` (neue Tabelle, neue Funktion, nur zusätzliche Policies; `office_controlling_lesen` und `office_controlling_summen` mit neuem Körper bei gleicher Signatur) und `office_project_abschnitte` (neue Tabelle mit Policies und Zeilen aus vorhandenen Daten) — aplicadas en Supabase: sí, 25.11.2026 über den Supabase-Connector (`apply_migration`, Versionen `20261125094004` und `20261125094015`, nach Ankündigung an Gari); danach die Buchhaltung in `office_controlling_zugang` eingetragen. In Produktion geprüft: mit ihrem Konto `office_controlling_voll()` wahr und die Summen aller Projekte sichtbar; die Abschnitte wie aus den Daten erwartet (laufendes Projekt mit allen fünf, die neuen Projekte ohne, das Archiv mit Kostenberechnung).
- Datos (nur in der Datenbank, mit Garis OK): im laufenden Paket LPH 3 Leistungsstand 60 % und in der Notiz die Grundlage aus der 2. Ergänzungsvereinbarung (sie nennt keinen festen Betrag, sondern HOAI, Honorarzone und den Anteil wiederholter Grundleistungen); im abgeschlossenen Paket eine Zahlung «Gesamt», bezahlt (Honorar und 5 % Nebenkosten).
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (463); Chromium grün: `office-controlling` (6 Tests, neu: Buchhaltung, Zugang geben und entfernen, Klick auf die Karte), `office-planner-karten` (7, neu: «+», ausblenden, wieder aufnehmen, Escape), `office-app-boot`, `office-planner-board`, `office-musterplanner`, `office-planner-terminplan-sync`; Bildschirmfotos angesehen.
- Quedó pendiente o sin probar: Gari und die Buchhaltung tragen Honorar und Gehälter ein; ob «+» am Ende so gefällt.
- Riesgos o decisiones que necesitan a Gari: —
- PR: #168

### 2026-11-25 · Controlling: Honorar, Stunden, Zahlungen und Prognose je Projekt · Claude
- Qué cambió y por qué: Gari (25.11.2026): Der Chef legt im Vertrag das Honorar fest und kalkuliert mit 85 €/h, je Mitarbeiter änderbar; daraus folgen die vorgesehenen Stunden, und am Ende soll man sehen, was gegenüber der Kalkulation gewonnen wurde. Auf das Honorar kommen 5 % Nebenkosten, die Auftraggeber zahlen in Abschlägen (Netto + MwSt, in einem eigenen Reiter). Gestalt nach Garis Wahl (Vorschläge B und C, Begriffe wie die Projektübersicht von untermStrich):
  - **Werkzeuge › Controlling** (`controlling.html`): je Honorarpaket eine Karte mit zwei Balken: Stunden gegen das Stundenbudget (Honorar ÷ Kalkulationssatz) mit der Marke «Soll beim Leistungsstand», bernsteinfarben, wenn darüber; Honorar mit bezahlt (Honoraranteil) und erarbeitet (Honorar × Leistungsstand). Darunter Prognose am Ende (bzw. Ergebnis), Honorar je Stunde, offen. Laufende Pakete zuerst, die schlechteste Prognose oben.
  - **Projektblatt** (`?projekt=`, auch als Reiter «Controlling» jedes Projekts in Work, nach der Kostenberechnung): Kennzahlen in Gruppen (Vertrag, Stand, Prognose am Ende, Zahlungen; für Admins «Zum Gehalt»), Reiter **Stände und Stunden** (Stichtag, Leistungsstand, Stunden seit Beginn, Wert zum Kalkulationssatz, erarbeitet, Ergebnis; für Admins die Stunden je Person und der Wert zum Gehalt) und **Zahlungen** (Datum, Bezeichnung, netto mit Nebenkosten, davon Honorar und Nebenkosten, MwSt, brutto, bezahlt oder gestellt, vorläufig). Eine Zahlung lässt sich aus dem Bruttobetrag eintragen (teilt zu 19 %).
  - **Sätze und Gehälter** (`?ansicht=saetze`, nur Admins): je Person Kalkulationssatz und Monatsgehalt ab einem Datum, Stundensatz aus dem Gehalt (× 12 × (1 + Arbeitgeberanteil) ÷ Jahresstunden; Annahmen 21 % und 1.600 h änderbar). Ein neuer Satz bewertet frühere Stunden nicht neu.
  - **Sichtbarkeit** (Gari): Alle im Projekt sehen Honorar, Zahlungen, Stunden und Ergebnis; Stunden je Person, Sätze, Gehälter und das Ergebnis zum Gehalt nur Admins. Eintragen und ändern nur Admins.
- Archivos: `controlling.html`, `controlling.js` (`?v=office1`), `controlling-kern.js` (`office1`), `controlling.css` (`office1`); `app/shell.js` (`?v=office57`, Karte und Reiter), `app/work.js` (`?v=office55`), `app/office-projects.js` (`?v=office62`), `app/index.html`; Migration `supabase/migrations/20261125085053_office_controlling_v1.sql`; Tests: `tests/office-controlling.test.mjs` (neu), `tests/sql/office-controlling-acceptance.sql` (neu, in `verify.yml`), `tests/browser/office-controlling.chromium.mjs` und `fixtures/fake-supabase-controlling.js` (neu, in `verify-romy-browser.yml`), `office-planner-karten.chromium.mjs`, `office-work-reiter`, `office-gestaltung`, Versionen in acht weiteren Tests; `docs/BITACORA.md`, `docs/ESTADO.md`.
- Base de datos: migración `20261125085053_office_controlling_v1` (nur neue Tabellen `office_controlling_pakete`, `_staende`, `_stunden`, `_zahlungen`, `_saetze`, `_einstellungen`, Trigger, Hilfsfunktionen, Policies und `office_controlling_summen`; nichts Destruktives) — aplicada en Supabase: sí, 25.11.2026 über den Supabase-Connector (`apply_migration`, Version `20261125085053`, nach Ankündigung an Gari).
- Deploy de funciones: ninguno.
- Cómo se probó: Abnahme im isolierten Supabase grün (Rechte von Admin, Team, Nicht-Team und anon; Bewertung des Zuwachses zum Satz am Stichtag; Gehalt nur für Admins und nur vollständig; Schutz von Urheber, Projekt und Paket); `node --test tests/*.test.cjs tests/*.test.mjs` grün (461); Chromium grün: `office-controlling` (Übersicht, Projektblatt, Stand mit Personen, Zahlung aus brutto, Paket ändern, Mitglied ohne Personen und Sätze, Sätze und Gehälter, im Rahmen, iPhone) und `office-planner-karten` (Reiter «Controlling»); Bildschirmfotos angesehen. In Produktion: `office_controlling_summen` als Mitglied eines Teams aufgerufen (Summen wie erwartet, ohne Gehalt); Sicherheits-Advisor ohne neue Befunde außer dem erwarteten Hinweis auf die security-definer-Funktion `office_controlling_summen` (gewollt: sie prüft den Zugang selbst und gibt nur Summen heraus).
- Erste Daten (25.11., nur in der Datenbank, mit Garis OK): drei Honorarpakete in drei Projekten, zwei Projekte dafür neu angelegt (vorläufige Nummern, Team wie im laufenden Projekt); Honorar und Zahlungen teils «vorläufig», Stunden zunächst als «Team» ohne Aufteilung.
- Quedó pendiente o sin probar: echte Zahlen von Gari (Aufteilung der Stunden je Person, genaues Honorar, Bestätigung der Zahlungen, Leistungsstand, Projektnummern); Gehälter trägt Gari selbst ein. Der Chef wird Mitglied und Admin.
- Riesgos o decisiones que necesitan a Gari: 85 €/h ist ein Kalkulationssatz (Preis), kein Gehalt; das Ergebnis «zum Gehalt» ist nur so gut wie die Annahmen (Arbeitgeberanteil, Jahresstunden).
- PR: #167

### 2026-11-25 · Projekte: Nummer und Name bearbeiten · Claude
- Qué cambió y por qué: Gari (25.11.2026): Projektnummer und -name müssen änderbar sein (die neuen Projekte bekommen zuerst eine vorläufige Nummer). In Werkzeuge › Projekte hat jede Projektkarte «Bearbeiten» (Nummer und Name), sichtbar für Admins und die Projektleitung des Projekts, wie es die Datenbank erlaubt (`office_projects_lead_update`). Eine schon vergebene Nummer meldet «Diese Projektnummer ist bereits vergeben.». Work, Planner und die Werkzeuge lesen Nummer und Name aus dem Projekt; Terminpläne und Kostenberechnungen tragen ihre Kopfzeile selbst und behalten sie (Hinweis im Dialog, wenn es Terminpläne gibt).
- Archivos: `app/office-projects.js` (`?v=office61`), `app/index.html`, `tests/browser/office-app-boot.chromium.mjs` (neuer Test), `tests/browser/fixtures/fake-supabase.js` (Projekt und Schreibprotokoll), `tests/office-work-reiter.test.mjs`, Versionen in zwei weiteren Tests, `docs/BITACORA.md`, `docs/ESTADO.md`.
- Base de datos: ninguna migración.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (450); Chromium `office-app-boot` grün (Dialog, Werte, gespeicherte Änderung).
- Quedó pendiente o sin probar: —
- Riesgos o decisiones que necesitan a Gari: —
- PR: #166

### 2026-11-25 · Romy: ein direkt angelegter Termin steht nicht mehr doppelt im Kalender · Claude
- Qué cambió y por qué: Gari (25.11.2026): Ein Termin, den Romy angelegt hatte, stand zweimal im Kalender, einmal unter «Arbeit», einmal unter «Persönlich». Ursache: Romy legt Termine und Aufgaben direkt an (Schlüssel «direct:<request_id>»), der Server speichert für die Office aber zusätzlich die Karte desselben Zugs mit den Vorschlägen («Anlage freigegeben, Bestätigung steht noch aus.») und «Vorschlag prüfen». Wer dort bestätigte, legte über den alten lokalen Weg eine zweite Kopie an, und zwar ohne Kategorie, also «Persönlich».
  - Eine Karte, deren Einträge Romy schon angelegt hat, ist erledigt: kein «Vorschlag prüfen», der Text lautet «Eingetragen.»; sie wird gleich nach der direkten Anlage so markiert und auch, wenn sie erst später aus dem Verlauf kommt.
  - Bestätigen legt nie eine zweite Kopie an, auch wenn der Dialog schon offen war («Steht schon im Kalender.»).
  - Was in der Office über eine Karte bestätigt wird, steht unter «Arbeit» (wie von Hand angelegte und synchronisierte Einträge).
  - Die kurzen Quittungen dieses Wegs («Eingetragen.», «Aktualisiert.», «Gelöscht.», «Archiviert.») entstehen deutsch an ihrer Quelle (die Übersetzungstabelle wächst nicht).
- Archivos: `app/app.js` (`?v=office57`), `app/index.html`, `tests/browser/office-app-boot.chromium.mjs` (neuer Test), `tests/office-assistant.test.mjs`, Versionen in sechs weiteren Tests, `docs/BITACORA.md`, `docs/ESTADO.md`.
- Base de datos: ninguna migración. Die vorhandene Kopie vom 24.11. (unter «Persönlich») löscht Gari im Kalender selbst, damit es auf allen Geräten ankommt.
- Deploy de funciones: ninguno.
- Cómo se probó: Ursache in den Daten bestätigt (zwei Zeilen im Abstand von 17 s, eine mit Beleg der direkten Anlage, eine ohne, mit Kategorie «Persönlich»). `node --test tests/*.test.cjs tests/*.test.mjs` grün (449); Chromium `office-app-boot` mit neuem Test grün (ohne die Korrektur rot), `romy-chat` und `romy-live` grün.
- Quedó pendiente o sin probar: Der Server könnte die Karte bei direkter Anlage gleich ohne Vorschläge speichern; nicht nötig, solange die App sie als erledigt erkennt.
- Riesgos o decisiones que necesitan a Gari: —
- PR: #165

### 2026-11-25 · Mustermappe als Werkzeug; Reiter Mustermappe, Produkte und Hersteller in Work · Claude
- Qué cambió y por qué: Gari (25.11.2026): Die Mustermappe gehört unter Werkzeuge wie die anderen Werkzeuge und im Projekt als Reiter in Work, wie Terminplan und Kostenberechnung; dazu in Work je Projekt die Produkte, die in der Produktbibliothek dafür ausgewählt sind, und ebenso die Hersteller.
  - **Werkzeuge › Mustermappe** (neue Karte): `projektdokumente.html?werkzeug=mustermappe` – Projekt wählen (oder das zuletzt geöffnete), dann die Mappen des Projekts als Karten mit Positionen, Seiten, Bemusterungstermin und Stand; «Neue Mustermappe». Die Mappe führt mit «‹ Mustermappen» zurück. Die Karte «Mustermappen» im Projektstart entfällt.
  - **Work, Reiter «Mustermappe»:** die Mappen des Projekts (Zeilen der Entscheidungsvorlagen mit `form` «mustermappe») zur Wahl, nach Themenpaket benannt; die Wahl steht schon bei einer Mappe, daneben «Neue Mustermappe» (die offene Mappe speichert vorher; der Dialog bleibt beim Wechsel der Reiter offen; Abbrechen führt zur Mappe zurück). Ohne Mappe: «Mustermappe anlegen». Die Seite meldet Work Revision, Ausstehendes und Speichern (`TBA_OFFICE_TOOL`), Abbrechen per Nachricht; eine neue Mappe öffnet sie über ihre Adresse. «Präsentieren» darf im Rahmen den ganzen Bildschirm nehmen.
  - **Work, Reiter «Produkte» und «Hersteller»:** je Projekt eine Seite, `produktbibliothek.html?projekt=` und `herstellerkatalog.html?projekt=`. Produkte: nur Ausgewähltes (nicht verworfen), nach Code, Karte mit Code und Stand im Projekt, ohne «Zu Projekt»; Kategorien zählen nur das Projekt. Hersteller: Firmen mit Kontakt in diesem Projekt oder Hersteller eines dafür ausgewählten Produkts, mit diesen Produkten auf der Karte. Links zwischen Bibliothek und Katalog behalten das Projekt; ein neuer Kontakt, «Zu Projekt» oder ein Preis haben das Projekt vorbelegt. Im Rahmen: ohne Rücksprung und ohne zweite Überschrift; «Produktbibliothek öffnen» bzw. «Herstellerkatalog öffnen» als ganze Seite.
  - Alle drei Seiten springen im Rahmen nie in die App oder zur Startseite (ohne Anmeldung eine Meldung).
- Archivos: `app/shell.js` (`?v=office56`), `app/work.js` (`?v=office54`), `app/office-projects.js` (`?v=office60`), `app/work-polish.css` (`?v=6`), `app/index.html`, `projektdokumente.js` (`?v=office7`), `projektdokumente.css` (`?v=office8`), `projektdokumente.html`, `produktbibliothek.js` (`?v=office9`), `produktbibliothek.css` (`?v=office5`), `produktbibliothek.html`, `herstellerkatalog.js` (`?v=office2`), `herstellerkatalog.css` (`?v=office2`), `herstellerkatalog.html`; Tests: `tests/office-work-reiter.test.mjs`, `tests/office-mustermappe.test.mjs`, Versionen in zehn weiteren Tests, `tests/browser/office-planner-karten.chromium.mjs`, `office-mustermappe.chromium.mjs`, `office-herstellerkatalog.chromium.mjs`; `docs/BITACORA.md`, `docs/ESTADO.md`.
- Base de datos: ninguna migración.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (448); Chromium grün: `office-planner-karten` (neuer Test: Mappen wählen, weitere anlegen, Abbrechen, Produkte und Hersteller je Projekt), `office-mustermappe` (Einstieg über das Werkzeug, Liste der Mappen, Projektstart ohne Mappen, Mappe im Rahmen), `office-herstellerkatalog` (Produkte und Hersteller im Projekt, im Rahmen), `office-produktbibliothek`, `office-projektdokumente`, `-zahlen`, `office-terminplan-reiter`; Bildschirmfotos der Liste, der Mappe im Rahmen, der Reiter und der beiden Seiten im Projekt angesehen.
- Quedó pendiente o sin probar: im echten Work mit echten Daten nach dem Deploy ansehen; Bezeichnung der Reiter («Produkte», «Hersteller») ist ein Vorschlag.
- Riesgos o decisiones que necesitan a Gari: —
- PR: #164

### 2026-11-25 · Mustermappe: Position ohne Produkt im PDF, Fotos gleich hoch · Claude
- Qué cambió y por qué: Beim Anlegen der ersten echten Mappe (Auftrag Gari, 25.11.2026) zeigte sich zweierlei: Eine Position ohne Produkt aus der Bibliothek (etwa geschliffener Zementestrich als Leistung) trug im PDF den Hinweis fürs Büro «Noch kein Kandidat. Rechts einen aus der Bibliothek wählen.»; und auf der Vergleichsseite standen die Fotos ungleich hoch, wenn ein Kandidat einen längeren Namen oder mehr Kennwerte hatte.
  - Ohne Kandidat zeigt die Seite im PDF und im Stand nur Kopf, Frage, Kostenrahmen und Hinweise; der Hinweis zum Wählen bleibt beim Bearbeiten.
  - Foto und Text je Kandidat stehen in zwei Zeilen eines Rasters: die Fotos sind auf einer Seite gleich hoch.
- Archivos: `mustermappe-kern.js` (`?v=office2`), `projektdokumente.css` (`?v=office7`), `projektdokumente.html`, `tests/office-mustermappe.test.mjs`, `docs/BITACORA.md`, `docs/ESTADO.md`.
- Base de datos: ninguna migración.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (445); Chromium `office-mustermappe` und `office-projektdokumente` grün; neun Seiten A3 mit langen echten Texten als PDF gesetzt: kein Überlauf, Fotos gleich hoch.
- Quedó pendiente o sin probar: —
- Riesgos o decisiones que necesitan a Gari: —
- PR: #163

### 2026-11-24 · Mustermappe: Präsentieren und Entscheidung im Bemusterungstermin (Schritt 2) · Claude
- Qué cambió y por qué: Gari (24.11.2026): Die Mustermappe wird mit dem Bemusterungstermin vorgestellt und dort entschieden; der Bauherr unterschreibt nicht jedes Blatt. Schritt 2 des Konzepts (OK «Avanza con todos los pasos»).
  - **«Präsentieren»** in der Mappe: die Seiten groß auf dunkler Fläche (Vollbild, wo der Browser es erlaubt), blättern mit Pfeiltasten oder Knöpfen, ohne Eingabefelder auf der Seite; oben «Entschieden: n von m».
  - **«Entscheidung erfassen»** je Position: gewählte Variante (die Empfehlung ist vorgewählt) oder «Vertagt», Entscheider (vorbelegt mit dem Bauherrn der Mappe), Datum (der Termin), Bemerkung. Eingetragen wird in der Entscheidungsliste wie mit «Entscheidung eintragen»: «A: Produkt – Bemerkung», Datum, Entscheider, der Termin als Fundstelle; die Datenbank prüft wie bisher Datum, Entscheider und Entscheidung. «Vertagt» entfernt eine frühere Entscheidung, die Bemerkung wird zur Annahme für die Weiterplanung. Die Seiten zeigen danach «Entschieden am … von …», die Übersicht die gewählte Variante.
  - **Nach dem Termin:** die Karte «Entscheidungen der Bemusterung» listet Entschiedenes und Vertagtes; «In der Produktbibliothek freigeben (n)» setzt die gewählten Produkte im Projekt auf «freigegeben» und die übrigen Kandidaten auf «verworfen» (dieselbe Funktion wie in der Entscheidungsvorlage).
- Archivos: `projektdokumente.js`, `projektdokumente.css`, `projektdokumente.html` (`?v=office6`), `tests/browser/office-mustermappe.chromium.mjs` (Test 5), `docs/BITACORA.md`, `docs/ESTADO.md`.
- Base de datos: ninguna migración.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (444); Chromium `office-mustermappe` (5: Termin mit Pfeiltaste, Entscheidung, «Vertagt» und zurück, Freigabe mit «freigegeben» und «verworfen»), `office-projektdokumente`, `-zahlen` grün; Bildschirmfoto des Präsentierens angesehen.
- Quedó pendiente o sin probar: Romy schlägt die Entscheidungen aus dem Protokoll des Termins vor (mit Fundstelle); Schritt 3 (Anforderungen gegen die Merkmale) und 4 (Kostenberechnung aus dem Entschiedenen); mit echten Daten noch nicht benutzt.
- Riesgos o decisiones que necesitan a Gari: —
- PR: #162

### 2026-11-24 · Mustermappe: Seiten A3 aus Positionen und Produktbibliothek (Schritt 1) · Claude
- Qué cambió y por qué: Gari (24.11.2026): für jedes Muster ein bearbeitbares Blatt in einer bearbeitbaren Mustermappe; eine Entscheidung soll mehreren Dokumenten derselben Leistungsphase dienen (Bibliothek → Mappe → Entscheidung → Kostenberechnung), wie Terminplan und Planner. Entscheidungen von Gari: ein Musterblatt je Position, nicht je Produkt; Strategie A und B in einer Mappe; entschieden wird im Bemusterungstermin, nicht auf dem Blatt (keine Unterschrift); eigener Dokumenttyp mit Seitenvorlagen und lebenden Daten wie Programa, die freie Leinwand später. Boceto vom 24.11. mit OK («Avanza con todos los pasos»).
  - **Projektstart › Mustermappen (L3.MAP.1):** eine Mappe je Themenpaket (Bodenbeläge, Bäder, Treppen, Fassade, Licht, weitere). Technisch eine Entscheidungsvorlage in Seitenform (`daten.form = 'mustermappe'`): Stände, Vorlegen, Fundstelle und Beleg wie in der Vorlage; in der Übersicht eine eigene Karte, nicht unter den Entscheidungsvorlagen.
  - **Position** = Entscheidung der Entscheidungsliste mit Feld `muster` (Code aus dem Plan, Bezeichnung, Strategie, Zonen, Fläche, Anforderungen, Zu beachten, Kostenrahmen mit Beleg); Thema «B2 · Holz – Eiche», Herkunft «Mustermappe …». **Kandidaten** = Varianten mit Produkt aus der Produktbibliothek; ohne Verwendung im Projekt entsteht eine «vorgeschlagen» (Musterliste).
  - **Seitenvorlagen A3 quer** (`mustermappe-kern.js`): Deckblatt, Übersicht (bei Strategie A und B getrennt), Vergleich (bis drei Kandidaten mit Foto, Kennwerten, Kosten, Empfehlung), Material (eine Variante groß, bis drei Fotos), freie Seite (Bild, oder eine Seite aus einem PDF, die der Browser mit pdf.js vom CDN zu einem Bild macht). Texte werden gestrichelt auf der Seite bearbeitet; Maße in cqw, damit Bildschirm, PDF und Stand gleich aussehen; «Lesegröße» zum Bearbeiten.
  - **Stand der Bibliothek:** die Seite zeigt den Auszug des Produkts vom «Übernehmen» (Merkmale mit Seite, Stand); ist die Bibliothek neuer, steht daneben «neuer Stand in der Bibliothek · Übernehmen». Aus dem Projekt ändert sich die Bibliothek nie.
  - **PDF** über Drucken, A3 quer nur für die Mappe (die Vorlage bleibt A4): je Zahl nur der Beleg, nie die Fundstelle mit anderen Projekten; keine Unterschrift. **Vorlegen** setzt die Positionen auf «vorgelegt» und hält den Inhalt als Stand fest; ein Stand wird immer aus diesem Inhalt gezeigt (maskiert), nie aus HTML.
  - Nur im Büro sichtbar, neben der Seite: neuer Stand in der Bibliothek, was im Datenblatt fehlt.
- Archivos: `mustermappe-kern.js` (neu), `projektdokumente.js`, `projektdokumente.css`, `projektdokumente.html` (`?v=`), `supabase/migrations/20261124223855_office_projektdokumente_bilder.sql` (neu), `tests/office-mustermappe.test.mjs`, `tests/browser/office-mustermappe.chromium.mjs`, `tests/browser/fixtures/fake-supabase-dokumente.js` (Storage, Fotos, Merkmale), `tests/sql/office-projektdokumente-bilder-acceptance.sql`, `.github/workflows/verify.yml`, `.github/workflows/verify-romy-browser.yml` (pdfjs-dist für den PDF-Teil), `docs/BITACORA.md`, `docs/ESTADO.md`.
- Base de datos: migración `20261124223855_office_projektdokumente_bilder` (privater Bucket `office-projektdokumente`, Bilder bis 15 MB; Pfad Dokument/Person/Datei; lesen mit Zugang zum Dokument, hochladen nur unter dem eigenen Pfad, entfernen nur, wer hochgeladen hat, oder ein Admin; keine Update-Policy; nichts Bestehendes geändert) — aplicada en Supabase: sí, nach der grünen Abnahme im CI über den Supabase-Connector (`apply_migration`, Version `20261124223855`, Datei so umbenannt); geprüft: Bucket privat, 15 MB, drei Policies, noch keine Datei.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (444); SQL-Abnahme der Bilder im CI auf der frisch migrierten Datenbank grün; Chromium mit synthetischem Supabase: `office-mustermappe` (4, mit PDF-Seite über pdf.js in der «legacy»-Fassung, die auch das ältere Chromium des CI liest), `office-projektdokumente`, `-zahlen`, `office-produktbibliothek` grün; das PDF der Mappe als A3 quer angesehen (Deckblatt, Übersicht, Vergleich, Material).
- Quedó pendiente o sin probar: Schritt 2 (Präsentieren und Entscheidung im Termin), 3 (Anforderungen gegen die Merkmale prüfen), 4 (Kostenberechnung nimmt nur Entschiedenes); Positionen aus einem anderen Projekt übernehmen; Muster «angefragt/da». Safari nimmt das Papierformat aus dem Druckdialog (dort A3 quer wählen). Mit echten Daten noch nicht benutzt.
- Riesgos o decisiones que necesitan a Gari: —
- PR: #161

### 2026-11-24 · Produktbibliothek: echte Produktfotos, Unterlagen eingeordnet, Migration umbenannt · Claude
- Qué cambió y por qué: Gari (24.11.2026): Die Karten der Produktbibliothek sollen echte Produktfotos zeigen statt der bisherigen Flächen; die Fotos aus den gelieferten Unterlagen nehmen oder im Netz suchen.
  - **Daten (nur in der Datenbank, nicht im Repo):** 30 Fotos als Dokumentart «Bild» an allen 24 Produkten des ersten Pakets; das neueste Foto ist die Musterfläche der Karte. Bilder aus den Datenblättern, wo diese welche enthalten, sonst Produktbilder von Hersteller- oder Händlerseiten (5 Produkte); auf 16:9 zugeschnitten, freigestellte Produkte auf weißem Grund.
  - Wie in #159 angekündigt: zwei Richtpreise als «Angebot», zwei Sicherheitsdatenblätter als «Sicherheitsdatenblatt» (vorher «Sonstiges»; nur die Art geändert, nichts gelöscht).
  - Einem Beschichtungssystem fehlten Brandklasse und Rutschhemmung: eine Seite der Herstellerbroschüre liegt jetzt als zweites Datenblatt dabei, die neuen Merkmale verweisen mit Seite darauf. Bei einer Trennwand steht «Eignung für Nassreinigung» als offener Punkt.
  - Hochgeladen über `office-produkt-import` mit einem einmaligen Schlüssel, danach geschlossen.
  - Migration in `20261124174523_office_produkte_licht_dokumentarten.sql` umbenannt (die Version, die Supabase registriert hat); Test und SQL-Abnahme lesen den neuen Namen.
- Archivos: `supabase/migrations/20261124174523_office_produkte_licht_dokumentarten.sql` (umbenannt), `tests/office-herstellerkatalog.test.mjs`, `tests/sql/office-herstellerkatalog-acceptance.sql`, `docs/BITACORA.md`, `docs/ESTADO.md`.
- Base de datos: keine neue Migration; die umbenannte ist seit #159 angewandt (Version `20261124174523`). Daten wie oben über den Import und den Connector.
- Deploy de funciones: ninguno (`office-produkt-ai` und `office-produkt-import` laufen seit dem Deploy nach #159).
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün; in Produktion: alle 24 Produkte haben ein Foto, 44 Unterlagen, kein offener Import-Schlüssel.
- Quedó pendiente o sin probar: —
- Riesgos o decisiones que necesitan a Gari: Die Fotos von Hersteller- und Händlerseiten sind für die interne Bibliothek gedacht; vor einer Weitergabe nach außen die Rechte prüfen.
- PR: #160

### 2026-11-24 · Produktbibliothek: Kategorie «Licht», Dokumentarten «Angebot» und «Sicherheitsdatenblatt» · Claude
- Qué cambió y por qué: Gari (24.11.2026, OK für genau diese Änderung): Vor dem Paket Licht braucht die Bibliothek die Kategorie «Licht» (der Herstellerkatalog kennt sie seit #157); Angebote und Sicherheitsdatenblätter lagen bisher als «Sonstiges» bei den Produkten.
  - **Datenbank:** die zwei Prüfregeln `office_produkte_kategorie_check` und `office_produkt_dokumente_art_check` werden ersetzt (alte entfernt, erweitert neu angelegt). Keine Zeile wird geändert oder gelöscht; alle bisherigen Werte bleiben gültig.
  - **Seite:** Kategorie «Licht» mit dem Kürzel LI (Codes wie LI-01) und die zwei Dokumentarten in Auswahl und Liste; im Projektstart vergibt «In die Musterliste» für Licht das Kürzel LI.
  - **Romy liest Datenblätter** (`office-produkt-ai`): Kategorie `licht`, Dokumentarten `angebot` und `sicherheitsdatenblatt` in Schema und Anweisung; die Version bleibt `office-produkt-ai-v1` (nur neue Werte, abwärtskompatibel).
  - **Import** (`office-produkt-import`): dieselben zwei Arten.
- Archivos: `supabase/migrations/20261124190000_office_produkte_licht_dokumentarten.sql` (neu), `produktbibliothek.js` (`office8`), `produktbibliothek.html`, `projektdokumente-zahlen.js` (`office2`), `projektdokumente.html`, `supabase/functions/office-produkt-ai/core.mjs`, `supabase/functions/office-produkt-import/core.mjs`; Tests: `tests/office-herstellerkatalog.test.mjs` (neu 1, angepasst 1), `tests/sql/office-herstellerkatalog-acceptance.sql` (Licht, Angebot, Sicherheitsdatenblatt erlaubt, unbekannte Art verweigert), Versionen in `office-produktbibliothek`.
- Base de datos: Migration `20261124190000_office_produkte_licht_dokumentarten.sql` — aplicada en Supabase: nach dem Merge über den Connector; danach die vorhandenen Richtpreise als «Angebot» und die Sicherheitsdatenblätter als «Sicherheitsdatenblatt» (nur die Art geändert, nichts gelöscht).
- Deploy de funciones: `office-produkt-ai` und `office-produkt-import` nach dem Merge über den Workflow.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (434); Chromium lokal grün: Produktbibliothek (6), Herstellerkatalog (5), Zahlen im Projektstart (1); SQL-Abnahme in CI.
- Quedó pendiente o sin probar: —
- Riesgos o decisiones que necesitan a Gari: —
- PR: #159

### 2026-11-24 · Herstellerkatalog und Produktbibliothek: erste Daten, Import geschlossen, Verknüpfung bleibt beim Bearbeiten · Claude
- Qué cambió y por qué: Gari (24.11.2026) gab die Unterlagen einer Kollegin zu Bodenbelägen und Sanitär (Datenblätter, Richtpreise, eine Preisliste) und eine Herstellerrecherche: sichten, ordnen, Produktkarten anlegen, für das laufende Projekt vormerken und daraus den Herstellerkatalog füllen.
  - **Daten (nur in der Datenbank, nicht im Repo):** 58 Firmen mit Typ, Angebot, Kategorien und Kontakt (was die Recherche nicht belegt, steht als «n. v.»; zusammengefasste Einträge einzeln, ohne Kontakt, Notiz «nachrecherchieren»). 65 Kontakte in Projekten: Recherche mit Belag und Marke («Muster zuerst anfordern», «zweite Runde»), Unterlagen der Kollegin, ein Richtpreis. 24 Produkte (11 Bodenbeläge, 13 Sanitär) als «Entwurf», jede Angabe mit Seite und Dokument, Fehlendes als «Nicht im Datenblatt». 43 Unterlagen: Datenblätter, Richtpreise, Preisliste, Verlege- und Pflegehinweise, Sicherheitsdatenblätter (Angebote und Sicherheitsdatenblätter als «Sonstiges»). 3 Preise netto: 2 Richtpreise eingebaut mit Position und Seite, 1 Listenpreis aus der Preisliste (UVP inkl. MwSt. umgerechnet). 24 Verwendungen im laufenden Projekt «vorgeschlagen», ohne Code, mit dem Belag in der Notiz.
  - Nicht übernommen: ein doppeltes Farbblatt; die Recherche selbst (sie steckt im Katalog); die Planunterlagen der Anfrage (Projektdokumente, kein Produkt).
  - **Import:** einmaliger Schlüssel für 90 Minuten, nach dem Hochladen geschlossen (`gueltig_bis` auf jetzt) und lokal gelöscht; ohne Schlüssel antwortet die Funktion 401.
  - **Produktbibliothek:** beim Bearbeiten bleibt die Verknüpfung mit der Firma, solange der Herstellername gleich bleibt, auch wenn kein Name eindeutig passt; vorher wurde sie dann geleert.
  - Migration in `20261124162311_office_herstellerkatalog_v1.sql` umbenannt (die Version, die Supabase registriert hat).
- Archivos: `produktbibliothek.js` (`office7`), `produktbibliothek.html`, `supabase/migrations/20261124162311_office_herstellerkatalog_v1.sql` (umbenannt), `tests/office-herstellerkatalog.test.mjs`, `tests/office-produktbibliothek.test.mjs`, `tests/sql/office-herstellerkatalog-acceptance.sql`, `docs/ESTADO.md`.
- Base de datos: Migration aus #157 angewendet (Connector, Version `20261124162311`): RLS auf allen drei Tabellen, 7 Policies, `office_import_tokens` ohne Rechte für anon und authenticated; der Security Advisor meldet für diese Tabelle «RLS ohne Policy», das ist gewollt. Daten per SQL eingefügt, nichts gelöscht.
- Deploy de funciones: `office-produkt-import` über den Workflow (grün); anonym 401 `import_closed`.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (433); Chromium lokal grün: Herstellerkatalog (5), Produktbibliothek (6); Zählung in Produktion (58 Firmen, 65 Kontakte, 24 Produkte, 43 Unterlagen im Bucket, 3 Preise mit Dokument, 24 Verwendungen; jede Angabe mit Seite hat ihr Dokument); Bildschirmfotos von Katalog, Firmenblatt, Bibliothek und Produktblatt mit diesen Daten in der Attrappe (lokal, nicht im Repo).
- Quedó pendiente o sin probar: mit Garis Sitzung ansehen; Produkte prüfen («Entwurf» → «geprüft»); Codes, wenn die Musterliste entsteht.
- Riesgos o decisiones que necesitan a Gari: Kategorie «Licht» in der Bibliothek (nächstes Paket) und eigene Dokumentarten «Angebot» und «Sicherheitsdatenblatt»: je eine neue Prüfregel (die alte wird ersetzt, keine Daten betroffen), nur mit seinem OK.
- PR: #158

### 2026-11-24 · Herstellerkatalog: Firmen mit Kontakt und Projekten, Kontakt auf den Produktkarten · Claude
- Qué cambió y por qué: Gari (24.11.2026): Das Büro hat keinen Herstellerkatalog, man fragt sich immer gegenseitig nach den Kontakten. Eigene Seite wie die Produktbibliothek, in derselben Gestalt; auf den Produktkarten der Kontakt des Herstellers. Je Firma nur Firma, Produkt, Typ (optional), Kontakt und Projekte: in welchem Projekt wer im Büro Kontakt hatte, damit man zuerst mit der Kollegin oder dem Kollegen spricht.
  - **Werkzeuge · Herstellerkatalog** (`herstellerkatalog.html`, neu): Karte je Firma mit Typ (Hersteller, Systemhersteller, Ausführender, Vertrieb, Verband), Angebot, Kontakt (Telefon und E-Mail anklickbar, Website, Ansprechpartner), «Projekt · Person» und «N Produkte in der Bibliothek». Suche (auch in Angebot und Ansprechpartnern), Filter nach Typ und nach Projekt («Kontakt in»), Kategorien mit Anzahl, Archiv. **Firmenblatt** (`?id=`): Kontakt, Notiz, Angebot, Produkte der Bibliothek, Tabelle «Kontakt in Projekten»; «Kontakt eintragen» (Projekt des Office oder freier Name, Person, Art von Recherche bis Auftrag, Datum, Notiz), «Bearbeiten», «Archivieren». Dieselbe Firma geht nicht zweimal (Schreibweise egal).
  - **Produktbibliothek:** Karte mit Telefon, E-Mail und Link «Kontakt» der Firma; Produktblatt mit dem Kasten «Hersteller» (oder dem Hinweis, dass die Firma nicht verknüpft ist). Beim Anlegen (Datenblatt lesen oder von Hand) wird die Firma aus dem Katalog verknüpft: Auswahlliste der Firmen; gleicher Name ohne Rechtsform oder eindeutiges erstes Wort. `?hersteller=<id>` zeigt die Produkte einer Firma.
  - **Unterlagen ablegen ohne Sitzung** (Edge Function `office-produkt-import`, neu): damit Claude Unterlagen, die Gari ihm gibt, in die Bibliothek legen kann. Ohne JWT, aber nur mit einem einmaligen Schlüssel; in der Datenbank steht nur sein SHA-256 mit Ablaufzeit (`office_import_tokens`, ohne Rechte für anon und authenticated). Geprüft werden Produkt (vorhanden, nicht archiviert), Art (die neun der Bibliothek), Name, Seitenzahl, Typ (PDF, JPEG, PNG, WebP) und die ersten Bytes, höchstens 25 MB. Abgelegt wie aus der Seite (Bucket `office-produkte`, Pfad und Urheber des Produkts); misslingt der Eintrag, wird die Datei entfernt. Kein Protokoll des Inhalts.
  - Kachel «Herstellerkatalog» in den Werkzeugen der App.
- Archivos: neu `herstellerkatalog.html`, `herstellerkatalog.js` (`office1`), `herstellerkatalog.css` (`office1`), `supabase/functions/office-produkt-import/` (`core.mjs`, `index.ts`), Migration `supabase/migrations/20261124180000_office_herstellerkatalog_v1.sql`; geändert `produktbibliothek.js` (`office6`), `produktbibliothek.css` (`office4`), `produktbibliothek.html`, `app/shell.js` (`office55`), `app/office-projects.js` (`office59`), `app/index.html`, `supabase/config.toml` (`verify_jwt=false` für den Import); Tests: neu `tests/office-herstellerkatalog.test.mjs` (4), `tests/browser/office-herstellerkatalog.chromium.mjs` (5), `tests/sql/office-herstellerkatalog-acceptance.sql` (Schritt in `verify.yml`), Attrappe `fake-supabase-produkte.js` mit Firmen und Kontakten, Versionen in `office-gestaltung`, `office-kostenberechnung`, `office-produktbibliothek`, `office-window-app`, `office-work-reiter`; `verify-romy-browser.yml` führt den neuen Browsertest aus.
- Base de datos: Migration `20261124180000_office_herstellerkatalog_v1.sql`: Tabellen `office_hersteller`, `office_hersteller_kontakte`, `office_import_tokens`, Spalte `office_produkte.hersteller_id`; RLS über `private.office_is_member` und `private.office_is_admin`; nichts Destruktives — aplicada en Supabase: nach dem Merge über den Connector.
- Deploy de funciones: `office-produkt-import` nach dem Merge über den Workflow (ohne Schlüssel 401).
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (433); Chromium lokal grün: Herstellerkatalog (5: Katalog mit Filtern und Archiv, Firmenblatt mit Kontakt eintragen und bearbeiten, Firma doppelt, Kontakt auf Karte und Produktblatt der Bibliothek, iPhone ohne Querscrollen) und Produktbibliothek (6); SQL-Abnahme in CI (Mitglieder, Nichtmitglied, anon, Schlüssel nur für den Server).
- Quedó pendiente o sin probar: Die Daten (Firmen, Kontakte, Produkte, Preise, Unterlagen) kommen nach dem Merge direkt in die Datenbank, nicht ins Repo; Bericht im nächsten Eintrag. Produkte der Kategorie «Licht» kennt die Bibliothek noch nicht (Prüfregel der Kategorie); der Katalog schon.
- Riesgos o decisiones que necesitan a Gari: Der Import ist eine Tür ohne Anmeldung, offen nur, solange ein Schlüssel gilt (Ablauf in der Datenbank, nach jedem Import geschlossen). «Licht» in der Bibliothek braucht eine neue Prüfregel der Kategorie (alte Regel ersetzen, keine Daten betroffen): erst mit Garis OK.
- PR: #157

### 2026-11-24 · Gemeinsame Gestaltung: eine Datei für Farben und Schrift, Blau für alles Klickbare · Claude
- Qué cambió y por qué: Gari (24.11.2026): mal schwarze, mal blaue Knöpfe, im Projektstart-Muster sogar Grün. Entscheidung: eine Datei für Farben und Formen, die alle Seiten laden, damit sie nicht wieder auseinanderlaufen; **Option B: Blau für alles, was man anklicken kann.**
  - **Eine Datei:** `shared/minds-design-tokens.css` (v0.2; bisher nur in der App) laden jetzt alle Seiten zuerst: Anmeldung, App, Romy Live, Terminplan, Kostenberechnung, Projektdokumente, Produktbibliothek, Projektstart-Muster, beide Anleitungen, OAuth-Zustimmung. Neu darin: das eine Blau `#0062cc` mit Hover, Tönung, Linie und Ring; Statusfarben mit Tönung (ok, Achtung, Fehler, Entscheidungspunkt); Flächen, Linien, Feldrand; `accent-color` für Häkchen und Optionsfelder. Die Seiten-Variablen (`--kb-*`, `--pd-*`, `--pb-*`, `--a-*`, Terminplan, Assistent) verweisen nur noch darauf; `style.css` legt keine eigenen Farben mehr fest.
  - **Blau = klickbar:** Hauptaktionen in Kostenberechnung, Projektdokumenten und Produktbibliothek, «+ Neues Projekt», Romy Live und die Grundregeln der App (`.primary`, Senden, abgehakte Aufgabe, gewählter Tag, aktive Umschalter) waren schwarz und sind blau; ebenso gewählte Chips und Pillen, der aktive Reiter der Kostenberechnung, Häkchen und die Zurück-Links. Die schwarze Auswahl-Leiste in Projektdokumenten ist hellblau.
  - **Ein Blau statt vier:** `#007aff` (App), `#355d99` (Links der Werkzeuge), `#1769d4`/`#0067d8` (Assistenten) und ihre Tönungen sind `#0062cc`; Hinweise (Quellen, Info-Banner, «In Bearbeitung») tragen ein dunkleres Blau derselben Familie.
  - **Kein Grün als Dekor:** `projektstart.html` ist neutral mit blauen Links und hellblauen Knöpfen zum Herunterladen; Romys Vorschläge in Projektdokumenten sind blau getönt wie in den Assistenten (Hinweistext «blau markiert»). Grün bleibt nur für «erledigt» und für Eingefügtes im Vergleich (Gestrichenes rot).
  - Schrift: überall die Systemschrift aus der Datei (Projektstart, Romy Live und OAuth hatten eigene Listen); der Terminplan druckt weiter in Arial.
  - Romy Live: `app/live/live.css` ist die gepinnte Kopie aus Window und bleibt unverändert; das Office färbt in `app/live/live-office.css` darüber.
  - Regel in `AGENTS.md`; `tests/office-gestaltung.test.mjs` prüft: Tokens zuerst auf jeder Seite, keine eigenen Grundfarben, kein altes Blau, keine schwarze Aktion oder Auswahl, Häkchen blau, Projektstart ohne Grün.
- Archivos: `shared/minds-design-tokens.css` (`v=2`), `style.css` (`office26`), `kostenberechnung.css` (`office11`), `projektdokumente.css` (`office4`), `projektdokumente.js` (`office4`, nur der Hinweistext), `produktbibliothek.css` (`office3`), `anleitung.css` (`office6`), `assistant-surface.css` (`office39`), `window-editor.css` (`v=2`), `terminplan.html`, `projektstart.html`, `oauth-consent.html`, `app/live/index.html`, `app/live/live-office.css` (neu), in `app/`: `app.css` (`71`), `design-system.css` (`9`), `office.css` (`office44`), `work-polish.css` (`5`), `work-apple.css`, `minds-unified-surface.css`, `minds-calendar-shell.css`, `minds-sections-parity.css`, `minds-detail-parity.css`, `chat-apple-finish.css`, `daily-controls.css`, `mobile-refinement.css`, `ahora-bandeja.css`, `task-detail.css`, `time-plan.css`, `voice-output.css` (je eine Version höher), `AGENTS.md`; Tests angepasst (Farben und Versionen) und neu `tests/office-gestaltung.test.mjs`.
- Base de datos: keine Änderung.
- Deploy de funciones: keiner.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (429); Chromium lokal grün (alle 14 Dateien, 61 Tests); Bildschirmfotos aller Seiten mit Attrappen vorher und nachher verglichen (Planner, Kalender, Werkzeuge, Projekte, Kostenberechnung, Projektdokumente mit Auswahl, Produktbibliothek, Projektstart, Anleitungen, Anmeldung).
- Quedó pendiente o sin probar: **Formen nur zum Teil:** die Datei enthält die Radien, viele Bauteile haben ihren Radius aber noch von Hand (8–18 px); sichtbar ist das kaum, eine zweite Runde nur, wenn Gari es will. In der iPhone-App nicht angesehen.
- Riesgos o decisiones que necesitan a Gari: Statusfarben bleiben getönt (grün erledigt, bernstein Achtung, rot Fehler, violett Entscheidungspunkt des Auftraggebers); Zahlenkreise in Anleitungen und Projektstart sind dunkel, weil man sie nicht anklickt.
- PR: #156

### 2026-11-24 · Kostenberechnung: Kostenstand bis heute, Vollständigkeit ohne Vorbelegung, Reiter ohne doppelten Titel · Claude
- Qué cambió y por qué: Garis Rückmeldung zur Kostenberechnung von Bernried (24.11.2026):
  - **Kostenstand:** die Auswahl bot Quartale bis Ende des nächsten Jahres. Jetzt höchstens das laufende Quartal (auch für den Index und den Kostenstand eines Kennwerts); ein schon gespeicherter Wert bleibt wählbar. Das laufende Quartal bleibt, auch wenn Destatis den Index dafür noch nicht veröffentlicht hat: der Kostenstand ist nach DIN 276 der Zeitpunkt der Ermittlung, und die Kostenberechnung schreibt bis zum letzten Wert fort (wie seit #144). In der Liste steht dann «Index noch nicht veröffentlicht», darunter ein Hinweis.
  - **Vollständigkeit:** eine neue Kostenberechnung zeigte 14 % (34 von 239 geklärt), ohne dass etwas geklärt war: das waren die vom Muster als «entfällt» vorbelegten Kostengruppen (KG 100, 800 und acht im Hochbau seltene). Unverändert zählen sie nicht mehr mit, weder geklärt noch zu klären; die Karte sagt, wie viele vorbelegt sind. «Für dieses Projekt bestätigen» (an der Kostengruppe und in «Quellen») oder eine geänderte Begründung macht sie zur Entscheidung des Projekts; dann zählen sie. Marke `vorbelegt` ab dem Anlegen; ältere Kostenberechnungen bekommen sie beim Laden, wo der Eintrag noch genau dem Muster entspricht (nichts in der Datenbank geändert).
  - **Im Reiter von Work:** ohne «Office · Kostenberechnung» und ohne den Projektnamen als zweite Überschrift; die Zeile mit LPH, Norm und Kostenstand bleibt. Der Terminplan nennt im Reiter in seiner Kopfzeile nur die Phase.
  - Formulare: ein Feld neben einem mit Hinweis wurde in die Höhe gezogen; jetzt nicht mehr.
- Archivos: `kosten-rechnen.js` (`office6`) und die Kopie in `supabase/functions/office-kosten-ai/`, `kostenberechnung.js` (`office13`), `kostenberechnung.css` (`office10`), `kostenberechnung.html`, `projektdokumente.html` (Version des Rechenkerns), `kostenberechnung-hilfe.html`, `terminplan.html`; Tests: `tests/office-kostenberechnung.test.mjs` (2 neu), `tests/browser/office-kostenberechnung.chromium.mjs` (neuer Ablauf: 0 %, ältere ohne Marke, Kostenstand, bestätigen), Anpassungen in `office-work-reiter`, `office-terminplan-reiter`; die Attrappe `fake-supabase-kosten.js` liest `alias:spalte->schlüssel` wie PostgREST.
- Base de datos: keine Änderung (nur gelesen: das Muster markiert 10 Kostengruppen, die Kostenberechnung von Bernried entspricht ihm noch, Revision 1).
- Deploy de funciones: `office-kosten-ai` (gleicher Rechenkern wie die Seite; nach dem Merge über den Workflow).
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (425); Chromium lokal grün: Kostenberechnung (13), Terminplan im Rahmen (2), Fenster der Assistenten (3), Kostenarchiv (5), Projektstart-Dokumente (8 + 1); Bildschirmfotos von Übersicht, Quellen und Reiter.
- Quedó pendiente o sin probar: mit Garis Sitzung in Bernried.
- Riesgos o decisiones que necesitan a Gari: —
- PR: #155

### 2026-11-24 · Ein Fenster für alle Assistenten (Terminplan, Kostenberechnung) · Claude
- Qué cambió y por qué: Gari (24.11.2026): «sí a una sola apariencia para los dos y los que vengan. Me gusta más como está en Terminplan … debería de poder moverse también y no estar siempre estable en la esquina».
  - **Gemeinsames Fenster** `assistant-window.js` (neu) mit `assistant-surface.css` v0.8: zu ein Reiter unten rechts, offen ein schwebendes Fenster über der Seite, ⤢ vergrößert. Neu: **offen und zu am Kopf verschiebbar** (erst ab einigen Pixeln, ein Klick öffnet weiter; nach dem Ziehen öffnet der Reiter nicht), **Größe an der freien Ecke** (die gemerkte Ecke bleibt stehen). Gemerkt wird je Werkzeug und Gerät die nächste Bildschirmecke mit Abstand: das Fenster öffnet aus seinem Reiter zur Bildschirmmitte und schließt wieder in den Reiter; passt es nicht ganz, rückt es so wenig wie nötig ein. Am Telefon bleibt es unten über die Breite, ohne Verschieben. Escape schließt wie bisher.
  - **Terminplan:** das eigene Verschieben (nur offen, links oben gemerkt), `resize:both` und `office-plan-assistant-window-v1` entfallen; Inhalt, Gespräch und «↗ eigenes Fenster» bleiben.
  - **Kostenberechnung:** das Gespräch steht im selben Fenster («Kosten Assistent», «Kostenberechnung Gespräch»), in den Farben und Formen des Terminplan-Gesprächs (Blasen, Eingabe, «Senden», Vorschlagskarte); die Tabelle rückt nicht mehr zur Seite. Der Knopf «Assistent» im Kopf entfällt (der Reiter öffnet). Offene Details gehen weiter vor: das Fenster tritt zurück und kommt danach im selben Zustand wieder. Nicht im Muster und nicht im Archiv.
  - Anleitungen: Kostenberechnung (Teil VI) und Terminplan (Kapitel 8) beschreiben das Fenster; die schematische Abbildung des Gesprächs in den neuen Farben.
- Archivos: `assistant-window.js` (neu, `v=1`), `assistant-surface.css` (`office38`), `terminplan.html`, `kosten-assistent.js` (`office4`), `kostenberechnung.js` (`office12`), `kostenberechnung.css` (`office9`), `kostenberechnung.html`, `kostenberechnung-hilfe.html`, `terminplan-hilfe.html`, `anleitung.css` (`office5`); Tests: `tests/office-assistent-fenster.test.mjs` (neu, 3), `tests/browser/office-assistent-fenster.chromium.mjs` (neu, 3: Terminplan verschieben zu und offen, Größe, gemerkt; Kostenberechnung im selben Fenster, je Werkzeug gemerkt, Details gehen vor; iPhone), angepasst: `office-kostenberechnung.chromium.mjs` (Reiter statt Knopf), `office-kosten-assistent`, `office-37-acceptance`, `terminplan-assistant-v06`, `office-kostenberechnung`, `office-work-reiter`; `.github/workflows/verify-romy-browser.yml` führt den neuen Test aus.
- Base de datos: keine Änderung.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (423); Chromium lokal grün: Fenster der Assistenten (3), Kostenberechnung (12), Terminplan im Rahmen (2), Planner-Karten (5), Start, Muster-Planner, Terminplan-Abgleich, Planner-Board, Kostenarchiv; Bildschirmfotos von Reiter und offenem Fenster beider Werkzeuge.
- Quedó pendiente o sin probar: auf dem iPhone und dem iPad in der App (Ziehen mit dem Finger ist nur am Desktop geprüft; am Telefon ist es abgeschaltet). Eine vorher im Terminplan gemerkte Stelle gilt nicht mehr (der Reiter beginnt wieder unten rechts).
- Riesgos o decisiones que necesitan a Gari: —
- PR: #154

### 2026-11-24 · Reiter Terminplan und Kostenberechnung in Work, Status als Etikett, Bucket-Info · Claude
- Qué cambió y por qué: Garis Rückmeldung zu #152 (24.11.2026):
  - **Reiter wie Planner und Desktop:** «Terminplan» und «Kostenberechnung» verließen Work; zurück zum Planner ging es nur über Kostenberechnungen → Werkzeuge → Work. Jetzt sind beide Ansichten von Work (`data-work-view`): die Werkzeugseite läuft in einem Rahmen unter den Reitern (`#workToolHost` neben `#workBody`) und bleibt beim Wechsel offen, samt Stelle und offenem Reiter in der Seite. Mehrere Fassungen (z. B. Terminplan LPH 3 und LPH 5): Wahl über der Seite, je Projekt und Gerät gemerkt. Ohne Kostenberechnung: «Kostenberechnung anlegen» im Reiter (die Seite mit `?neu=`; im Rahmen ohne die Liste aller Projekte dahinter, Abbrechen führt zurück); ohne Terminplan: der Dialog «Neuer Terminplan», danach öffnet der Plan im Reiter (`openNewPlan(id,{onCreated})`). Die Terminpläne im Panorama öffnen ebenfalls den Reiter (mit gedrückter Taste bleibt es ein Link).
  - **Sicher beim Wechsel:** Bevor Work einen Rahmen schließt (anderes Projekt) oder eine andere Fassung lädt, speichert die Seite, was aussteht (`window.TBA_OFFICE_TOOL.flush`, neu in `terminplan.html` und `kostenberechnung.js`, mit `revision` und `pending`). Hat inzwischen jemand anderes gespeichert, lädt der Reiter beim nächsten Öffnen neu, wenn nichts aussteht und niemand in der Seite arbeitet; sonst gilt das bisherige Speichern auf die erwartete Revision.
  - **Im Rahmen:** kein Rücksprung-Link («‹ Terminpläne», «‹ Werkzeuge», «‹ Kostenberechnungen»); ohne Anmeldung oder ohne gewählten Plan eine Meldung statt eines Sprungs zur Startseite oder in die App (sonst stünde die App im Rahmen). In der iPhone-App nimmt die Brücke nur Nachrichten des Hauptrahmens an (`WindowNativeBridge.swift`: `frame.isMainFrame`); die Seite im Rahmen leiht deshalb die Brücke der App (`shared/supabase-client.js`, `office4`); die App bleibt die einzige Besitzerin der Sitzung.
  - **«In Bearbeitung»:** Gari wählt Vorschlag A. Der Status steht als Etikett neben dem Datum (blau «In Bearbeitung», bernsteinfarben «Wartet»); der Kreis ist wieder nur zum Erledigen, ohne Halbfüllung und Pausezeichen.
  - **Beschreibung der Buckets:** nahm unter jedem Titel viel Platz. Jetzt beim Zeigen auf den Titel als schwebender Hinweis (die Karten bleiben stehen) oder über «Info» im Menü «•••» fest unter dem Titel, bis man sie ausblendet (auch nach dem Neuzeichnen; auf dem Telefon ohne Zeiger). Im Muster-Planner bleibt sie sichtbar.
- Archivos: `app/work.js` (`office53`), `app/shell.js` (`office54`), `app/office-projects.js` (`office58`), `app/work-polish.css` (`v=4`), `app/work-buckets.css` (`v=4`), `app/index.html`, `terminplan.html`, `kostenberechnung.js` (`office11`), `kostenberechnung.css` (`office8`), `kostenberechnung.html`, `shared/supabase-client.js` (`office4`, Version in allen sieben Seiten); Tests: `tests/office-work-reiter.test.mjs` (neu, 5), `tests/browser/office-terminplan-reiter.chromium.mjs` (neu, 2: echte Terminplan-Seite im Rahmen, Sitzung über die Brücke der App), `tests/browser/office-kostenberechnung.chromium.mjs` (neuer Ablauf im Rahmen), `tests/browser/office-planner-karten.chromium.mjs` (Etikett, Reiter, Bucket-Info), Texte und Versionen in Node-Tests; `.github/workflows/verify-romy-browser.yml` führt den neuen Terminplan-Test aus.
- Base de datos: keine Änderung.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (420); Chromium lokal grün: Planner-Karten (5: Etikett, Checkliste, Filter, Reiter mit Wechsel, Fassungswahl, Speichern vor dem Wechsel, Neuladen nach fremdem Speichern, Anlegen und Abbrechen; Bucket-Info), Kostenberechnung (12, davon neu: im Rahmen mit geliehener Brücke, ohne Rücksprung, Abbrechen gemeldet, Speichern auf Zuruf), Terminplan im Rahmen (2), Start, Muster-Planner, Terminplan-Abgleich, Planner-Board; Bildschirmfotos am Desktop und in iPhone-Breite.
- Quedó pendiente o sin probar: auf dem iPhone in der App (die geliehene Brücke ist nur mit einer Attrappe geprüft). Die Assistenten bekommen eine gemeinsame Oberfläche (eigener PR).
- Riesgos o decisiones que necesitan a Gari: —
- PR: #153

### 2026-11-24 · Planner-Filter, Reiter Terminplan und Kostenberechnung, kleine Anpassungen · Claude
- Qué cambió y por qué: Garis OK zum Vorschlag (24.11.2026, «sí construye el filtro») und drei Anpassungen aus derselben Nachricht:
  - **Filter im Planner:** über den Buckets «Alle / Nur meine», «Person», «Status», «Fällig» (überfällig, diese Woche, ohne Datum). Persönlich: er ändert nur, was man selbst sieht, je Projekt und Gerät gemerkt, und schreibt nichts. «Nur meine» folgt der Regel von Heute (Gari, 23.11.2026): verantwortlich, oder ohne Verantwortliche und selbst angelegt; dafür lädt der Planner den Ersteller (`user_id`) mit. Nicht passende Karten bleiben ausgeblendet im Bucket, damit Ziehen die Reihenfolge des ganzen Buckets behält; der Bucket zeigt «3 / 5», ein leerer Bucket «Keine passenden Aufgaben», die Leiste «3 von 5 Aufgaben» und «Filter zurücksetzen». Eine gemerkte Person, die nicht mehr im Team ist, fällt auf «Alle» zurück.
  - **Reiter Terminplan und Kostenberechnung** in Work neben Planner (nur bei Projekten): öffnen direkt die des Projekts; bei mehreren eine kurze Wahl (Phase, Stand); ohne Kostenberechnung öffnet sich «Kostenberechnung anlegen» mit dem Projekt vorgewählt (`kostenberechnung.html?neu=<Projekt>`, einmalig), ohne Terminplan der Dialog «+ Terminplan».
  - **«Kostenberechnung anlegen»:** der graue Hinweis, wer sie sieht und fortschreibt, steht nicht mehr im Dialog (die Anleitung erklärt es weiter).
  - **Assistent der Kostenberechnung:** «auf Deutsch oder Spanisch» steht nicht mehr im Einstieg und nicht mehr in der Anleitung; er versteht weiter beide Sprachen.
  - Für das Zeichen «In Bearbeitung» (Gari gefällt der halb gefüllte Kreis nicht) gingen vier Vorschläge an Gari (Etikett, Punkt mit Wort, Farbkante, Ring), nach Jira, Notion, Trello, Linear und GitLab; noch nichts geändert.
- Archivos: `app/work.js` (`office52`), `app/shell.js` (`office53`), `app/work-polish.css` (`v=3`), `app/index.html`, `kostenberechnung.js` (`office10`), `kosten-assistent.js` (`office3`), `kostenberechnung.html`, `kostenberechnung-hilfe.html`; Tests: `tests/browser/office-planner-karten.chromium.mjs` (Filter, Reiter), `tests/browser/office-kostenberechnung.chromium.mjs` (`?neu=`), Texte und Versionen in Node-Tests.
- Base de datos: keine Änderung.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (415); Chromium lokal grün: Planner-Karten mit Filter und Reitern (4), Kostenberechnung mit `?neu=` (11), Start, Muster-Planner, Terminplan-Abgleich, Planner-Board; Bildschirmfotos der Filterleiste am Desktop und in iPhone-Breite.
- Quedó pendiente o sin probar: auf dem iPhone in der App. Zeichen für «In Bearbeitung»: Gari wählt. Die beiden Assistenten (Terminplan, Kostenberechnung) sehen verschieden aus, weil sie getrennt entstanden sind; eine gemeinsame Oberfläche ist als Vorschlag offen.
- Riesgos o decisiones que necesitan a Gari: Zeichen für «In Bearbeitung»; ob die Assistenten eine gemeinsame Oberfläche bekommen.
- PR: #152

### 2026-11-24 · Planner-Karten: alle Verantwortlichen, Status, Checkliste · Claude
- Qué cambió y por qué: Garis Wünsche zu den Karten (24.11.2026), mit Recherche (Microsoft Planner, Avatargruppe im Fluent-Design, Linear, GitLab):
  - **Alle Verantwortlichen:** die Karte bildete die Initialen aus dem ganzen Namensstring, bei zwei Personen also nur den Kreis der ersten. Jetzt ein Kreis je Person, überlappend und farblich unterschieden, die erste vorn; ab fünf Personen drei Kreise und «+N», wie die Avatargruppe von Microsoft. Die Initialen kommen aus dem Namen im Team (ein Name aus einem Wort ergibt einen Buchstaben).
  - **Status auf der Karte:** «In Bearbeitung» als halb gefüllter Kreis wie in Microsoft Planner, «Warten» als Pausezeichen (der vierte Status des Office); Titel und Bildschirmleser nennen den Status. Ein Klick erledigt weiterhin.
  - **Checkliste in den Details:** lange Punkte brechen um, das Feld wächst mit dem Text (vorher einzeilig abgeschnitten); Punkte lassen sich am Griff ziehen (Maus und Finger) oder mit Alt + Pfeil nach oben/unten verschieben; Enter legt den nächsten Schritt darunter an; Zeilenumbrüche werden beim Speichern zu Leerzeichen. Auf der Karte steht der Kreis langer Punkte an der ersten Zeile.
- Archivos: `app/work.js` (`office51`), `app/task-detail.js` (`office5`), `app/task-detail.css` (`v=4`), `app/work-polish.css` (`v=2`), `app/index.html`; Test `tests/browser/office-planner-karten.chromium.mjs` (neu, 2 Abläufe); `.github/workflows/verify-romy-browser.yml` führt jetzt auch `office-planner-board` und `office-planner-karten` aus; Versionen in sieben Tests.
- Base de datos: keine Änderung.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (415); Chromium lokal grün (Start, Muster-Planner, Terminplan-Abgleich, Planner-Board, die neuen Karten-Abläufe, Projektstart: 21); dazu das Ziehen mit dem Finger (emulierter Touch, iPhone-Breite) und Bildschirmfotos von Karten und Checkliste.
- Quedó pendiente o sin probar: auf dem iPhone in der App. Steht eine Person nur mit dem Vornamen im Office, zeigt ihr Kreis einen Buchstaben. Weitere Ansichten des Boards (Filter nach Person und Status, Gruppieren nach Verantwortlich oder Status) sind als Vorschlag an Gari gegangen, nicht gebaut.
- Riesgos o decisiones que necesitan a Gari: welche Ansichten das Board bekommt.
- PR: #151

### 2026-11-24 · Abgleich: Gelöschtes verschwindet für alle · Claude
- Qué cambió y por qué: Garis OK (24.11.2026, «sí, corrígelo») zum Befund aus #149. `mergeRemoteEntities` in `app/sync.js` behielt jeden lokalen Eintrag, den der Server nicht mehr lieferte. Folgen: (1) eine gelöschte Projektaufgabe blieb im Kalender des Teams stehen, denn Grabsteine gelten nur für die eigene Person; (2) löschte man im Planner (direkt auf dem Server, ohne lokalen Grabstein) oder löschte die Projektleitung die Aufgabe einer Kollegin, behielt die lokale Kopie der Autorin sie, und der nächste Push legte sie neu an (ohne Bucket). Jetzt bleibt ein Eintrag, den der Server nicht mehr liefert, nur, wenn er nie auf dem Server war (ohne `ownerId`: hier angelegt, noch nicht übertragen) oder gerade gespeichert wird; für Aufgaben und Termine. Eine Antwort mit 1000 Zeilen oder mehr kann abgeschnitten sein: dann wird nichts verworfen. «Duplizieren» nimmt `ownerId` und `mine` nicht mehr mit: die Kopie ist ein neuer eigener Eintrag (die Kopie einer fremden Aufgabe wurde bisher nie übertragen).
- Archivos: `app/sync.js` (`office8`), `app/app.js` (`office56`, `duplicateItem`), `app/index.html`; Tests: `tests/office-sync-geloeschte-eintraege.test.mjs` (neu, 6: die echten Funktionen aus `sync.js` an Beispielzeilen), `tests/browser/office-app-boot.chromium.mjs` (neuer Ablauf: lokale Kopie mit gelöschter eigener und fremder Aufgabe, fremdem Termin und neuer Aufgabe; nach dem ersten Abgleich bleiben die Aufgabe vom Server und die neue), Versionen in sechs Tests.
- Base de datos: keine Änderung. Nur gelesen: 70 Aufgaben und 9 Termine im Office; ein Planner-Eintrag ohne Bucket ist ein Test, keine zurückgekehrte Karte. Löschen dürfen Autorin und Projektleitung; einen Grabstein schreibt jede Person nur für sich.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün (415); Chromium lokal grün (Start mit dem neuen Ablauf, Muster-Planner, Planner-Board, Terminplan-Abgleich, Romy: 18). Gegenprobe mit dem alten `sync.js`: 5 der 6 neuen Tests und der neue Chromium-Ablauf schlagen fehl.
- Quedó pendiente o sin probar: mit echten Konten (die Projektleitung löscht die Aufgabe einer Kollegin, die Kollegin öffnet danach das Office). Ein Push, der genau während des Löschens im Planner läuft, kann die Aufgabe noch einmal anlegen (selten; dann erneut löschen). Ab 1000 Zeilen je Abruf fehlt ein seitenweiser Abruf.
- Riesgos o decisiones que necesitan a Gari: —
- PR: #150

### 2026-11-24 · Planner des laufenden Projekts: A5 auf v0.3.5 · Claude
- Qué cambió y por qué: Garis Auftrag (24.11.2026), nach der Bibliothek auch den Planner des laufenden Projekts umzustellen; `L3.MAT.1` und `L3.MUS.1` gelöscht mit seinem OK. Neun A5-Karten tragen jetzt Titel, Prüfpunkte und Bibliotheksangaben von v0.3.5 (`template_version` 0.3.5-draft): `L3.QUA.1`, `L3.MAP.1`, die fünf Themenpakete (Bäder, Treppen, Fassade, Licht, Bodenbeläge), `L3.A5.AUS` und `L3.A5.ABS`. «Fertig, wenn» wurde nur ersetzt, wo noch der Text der Vorlage stand; eine im Projekt geänderte Notiz blieb. `L3.WEI.1` wurde nicht angelegt (kein weiteres Entscheidungsfeld im Projekt), Verantwortliche wurden keine gesetzt: die Projektleitung trägt sie in den Karten ein.
- Archivos: nur `docs/BITACORA.md` und `docs/ESTADO.md`. Das Skript enthält Projektdaten und liegt nicht im Repo.
- Base de datos: keine Migration. Datenänderung in einem einzigen Block mit Vorprüfung (11 Karten vorhanden, keine seit dem Lesen bearbeitet oder abgehakt, `L3.MAT.1`/`L3.MUS.1` ohne Verantwortliche), sonst Abbruch ohne Änderung. Für die zwei gelöschten Karten zuerst Grabsteine in `isabella_deleted_items`. Termine, Terminplan-Verknüpfungen (`executes`), Status, Reihenfolge und Bucket unverändert. Vorher ein Probelauf, der sich selbst zurückrollte; beide Läufe hat Gari im Supabase-Konnektor bestätigt.
- Deploy de funciones: ninguno.
- Cómo se probó: Probelauf mit Zusammenfassung (9 Karten, Prüfpunkte 10/5/10/10/10/10/10/7/7, Verknüpfungen gleich, 2 Grabsteine). Nach dem Lauf je Karte Prüfsummen von Titel, Prüfpunkten, Bibliotheksangaben, Arbeitsergebnis, Anwendbarkeit, fachlichem Kontext und Notiz gegen das aus `app/data/muster-planner-lph3-v0.3.json` erzeugte Skript: 9 von 9 gleich; nichts abgehakt, keine Verantwortlichen; `L3.MAT.1`/`L3.MUS.1` weg.
- Quedó pendiente o sin probar: Ein Grabstein gilt nur für die Person, der die Karte gehört. Wer aus dem Team die beiden Karten schon im Kalender hatte, sieht sie dort womöglich weiter: `mergeRemoteEntities` in `app/sync.js` behält lokale Einträge, die der Server nicht mehr liefert, auch fremde (gilt für jede gelöschte Projektaufgabe, nicht nur hier). Der Planner selbst liest vom Server und zeigt den neuen Stand.
- Riesgos o decisiones que necesitan a Gari: ob `sync.js` fremde Einträge, die der Server nicht mehr liefert, lokal verwerfen soll (kleine Korrektur mit Test).
- PR: #149

### 2026-11-24 · Projektstart: Zahlen der Varianten aus Produktbibliothek, Datenpool und Kostenberechnung · Claude
- Qué cambió y por qué: siguiente paso del plan aprobado por Gari (boceto, 24.11. 06:45; «Continúa como lo has propuesto», 08:30): die Varianten der Entscheidungsvorlage mit Produktbibliothek und Kostenberechnung verbinden; Romy holt Mengen und Beträge mit Fundstelle, wie im Entwurf.
  - **«Zahlen aus dem Office …» je Variante** (Dialog): Produkt suchen und wählen (Stand des Datenblatts, Code im Projekt, Preise), Preis als Kennwert (eingebaute vor Materialpreisen; Materialpreis mit Hinweis), Kennwert aus dem Datenpool (Werte einer Einheit, Spanne, Median, «gleich in N Kostenberechnungen») oder aus einer Position der Kostenberechnung des Projekts, Menge aus der Kostenberechnung des Projekts; «Gewählt» zeigt Kennwert × Menge mit Fundstellen. «In die Musterliste des Projekts» legt die Verwendung in der Produktbibliothek an («vorgeschlagen», nächster Code wie BO-01).
  - **Baupreisindex:** fortgeschrieben auf den Kostenstand der Kostenberechnung des Projekts, ohne sie auf das Quartal von heute mit dem Index des Musters; die Fundstelle nennt die Indexwerte («118,9 → 141,7»), ein noch nicht veröffentlichtes Quartal wie im Rechenkern.
  - **Fundstelle und Beleg:** jede Zahl hat beides. Die Fundstelle (Projekt, Zeile, Stand) bleibt im Büro; das Dokument an den Auftraggeber (Word, PDF, Stand) nennt nur den Beleg, zum Beispiel «Kennwert aus Kostenberechnungen des Büros (Kostenstand 3. Quartal 2022, fortgeschrieben auf 4. Quartal 2026)» – nie ein anderes Projekt. Eine von Hand geänderte Zahl verliert ihre Fundstelle; der Kostenbezug wird beim ersten Wert vorgeschlagen, nie überschrieben.
  - **Romy «Zahlen holen»** (`office-dokumente-ai` v2, Aktion `zahlen`): der Client baut Kandidaten (Produkte mit Preisen, Gruppen des Datenpools, Positionen der Kostenberechnung) mit kurzen Verweisen und ohne Namen anderer Projekte; Romy antwortet nur mit Verweisen, nie mit Zahlen; die Funktion verwirft unbekannte Verweise und Mengen, die keine Position sind; die Varianten liest sie aus der Datenbank. Der Client macht daraus einen Vorschlag mit den geänderten Varianten; erst «Übernehmen» ändert die Zeile.
  - **Korrektur:** ein Vorschlag mit Varianten ersetzte bisher alle Varianten der Zeile (Zahlen gingen verloren); jetzt wird je Variante zusammengeführt (`K.optionenZusammen`), und der Text der Änderung nennt die Felder je Variante.
  - **Nach der Entscheidung:** «In der Produktbibliothek freigeben» setzt das Produkt der gewählten Variante im Projekt auf «freigegeben» (legt die Verwendung an, wenn sie fehlt) und auf Wunsch die übrigen auf «verworfen».
  - Vorlage: Stand des Datenblatts am Bildschirm in der Variantentabelle; «Zahlen und Quellen» mit Fundstellen, offenen Vorschlägen und «Romy: Zahlen für E-… holen».
- Archivos: `projektdokumente-zahlen.js` (neu, rein), `projektdokumente-kern.js` (`office3`: Felder der Varianten, `optionenZusammen`, `optionenAenderung`, `belegText`, `fundstellenText`), `projektdokumente.js` (`office3`), `projektdokumente.css` (`office3`), `projektdokumente.html` (lädt `kosten-rechnen.js`, `kosten-pool.js`, `projektdokumente-zahlen.js`), `supabase/functions/office-dokumente-ai/{core.mjs,index.ts}` (v2), `.github/workflows/verify-romy-browser.yml`; Tests: `office-projektdokumente-zahlen` (neu, 9), `office-dokumente-ai` (Zahlen holen), `office-projektdokumente` (Dateien, Versionen), Chromium `office-projektdokumente-zahlen` (neu) mit erweiterter Fixture.
- Base de datos: keine Migration. Gelesen wird unter der vorhandenen RLS (Produktbibliothek und Kostenberechnungen für das ganze Office); Verwendungen schreibt das Projektteam.
- Deploy de funciones: `office-dokumente-ai` v2 über den Workflow nach dem Merge.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` grün; Chromium lokal: neuer Ablauf (Produkt, Preis fortgeschrieben 185,00 → 189,69 €/m², Menge aus der Kostenberechnung, Musterliste BO-01, Romy für B mit einem erfundenen Verweis für A, der wegfällt, Mehrkosten 10.218,60 € netto, Dokument ohne andere Projekte, Freigabe) und die bisherigen 8 Abläufe.
- Quedó pendiente o sin probar: mit echten Daten. Die Produktbibliothek hat 33 Einträge ohne Datenblatt; das laufende Projekt hat noch keine Kostenberechnung, Mengen kommen also erst mit ihr. Dass die Kostenberechnung danach mit der entschiedenen Variante rechnet (Rückschreiben), ist noch nicht gebaut. Briefkopf für Word und PDF (kommt von Gari).
- Riesgos o decisiones que necesitan a Gari: An Romy gehen Bezeichnungen aus alten Kostenberechnungen (ohne Projektnamen) und Produktnamen.
- PR: #148

### 2026-11-24 · Aufgabenbibliothek LPH 3 v0.3.5: Themenpakete von einer Person · Claude
- Qué cambió y por qué: Garis Beobachtung (24.11.2026): Im Büro macht eine Person ein Paket komplett – die Bäder samt «Materialien und Produkte recherchieren und Varianten bewerten» und «Muster beschaffen, prüfen und dokumentieren» für die Bäder, ebenso die Treppen. A5 schnitt dieselbe Matrix zweimal (Themenkarten als Zeilen, `L3.MAT.1` und `L3.MUS.1` als Spalten); jede Zelle stand in zwei Karten, und `L3.MUS.1` wartete auf alle Themen. Vorschlag am 24.11. an Gari, von ihm bestätigt («OK»; «weitere» nach meinem Kriterium):
  - Jedes **Themenpaket gehört einer Person**, vom Plan bis zur Entscheidungsvorlage: Umfang und Grenzen zu den Nachbarpaketen, Pläne des Themas, mindestens zwei Varianten je Entscheidungsfeld, Vergleich mit Empfehlung und Preis mit Quelle und Datum, Muster angefragt, Muster geprüft und mit Referenzcode in der Musterliste, Schnittstellen, Codes und Kostenwirkung, Entscheidungsvorlage des Pakets (je 10 Prüfpunkte; Baustein THEMA erweitert). Titel kurz: «Themenpaket Bäder», «… Treppen», «… Fassade», «… Licht», «… Bodenbeläge».
  - **`L3.MAT.1` und `L3.MUS.1` entfallen** (Codes werden nicht neu vergeben). `L3.QUA.1` ordnet jedes Entscheidungsfeld genau einem Paket zu, je Paket eine Person (von der Projektleitung benannt), und setzt die gemeinsamen Regeln (Referenzcodes und Musterliste, Vergleichskriterien, Preis mit Quelle und Datum, Form der Vorlage, produktneutral bei öffentlichem Auftraggeber). `L3.A5.AUS` gleicht die Pakete untereinander ab und beurteilt die Muster gemeinsam.
  - **Neu `L3.WEI.1` «Themenpaket weitere Entscheidungsfelder»:** ohne `L3.MAT.1` hätten Felder ohne eigenes Thema (Wände und Decken, Türen, Einbauten, Küche) niemanden; die Karte wird im Projekt nach dem Thema benannt (P-THE «weitere»).
  - `L3.MAP.1` führt die Codes der Pakete zusammen (der Boden kommt aus dem Belagsplan) und braucht deshalb die Pakete. Nebenbei: `BOD.1` fehlte im Lieferumfang von A5.
- Archivos: `scripts/lph3-bibliothek/lib.py` (A5, Ergebnisregister ohne MAT/MUS mit WEI, Baustein THEMA, P-THE, P-MUS, P-AGT), `scripts/lph3-bibliothek/build.py` (v0.3.5, Stand 24.11.), `app/data/muster-planner-lph3-v0.3.json` (neu erzeugt: 52 Aufgaben, 366 Prüfpunkte, A5 10), `docs/LPH3-AUFGABENBIBLIOTHEK-v0.3.md`, `app/office-projects.js` (Kartentext v0.3.5 · 52), `app/index.html` (`office-projects.js?v=office57`), `terminplan-hilfe.html` (Teil IV: v0.3.5, 52/366, A5 mit 10, Text zur Bemusterung), `projektstart.html` (v0.3.5); Tests: beide Muster-Planner-Tests (Pakete mit Varianten, Muster, Musterliste, Vorlage und LPH 5; keine MAT/MUS; QUA.1 verteilt, A5.AUS gleicht ab), `office-kostenberechnung`, `office-produktbibliothek` (Version), Chromium `office-musterplanner` (52 Karten, Bäder mit 10 Prüfpunkten).
- Base de datos: keine Migration. Der Planner des laufenden Projekts wird in einem eigenen Schritt umgestellt (neun Karten auf den neuen Text, MAT.1 und MUS.1 gelöscht mit Garis OK, Verknüpfungen und Termine bleiben); der erste Probelauf wartete auf die Bestätigung im Supabase-Konnektor und lief nicht.
- Deploy de funciones: ninguno.
- Cómo se probó: `build.py` alle Prüfungen OK (52 Codes, jeder Stand genau einmal erzeugt, zyklenfrei, zeitlich konsistent, Konkordanz vollständig: BEM-03 bis -06 jetzt in den Paketen); `node --test tests/*.test.cjs tests/*.test.mjs` grün.
- Quedó pendiente o sin probar: Planner des Projekts (siehe oben); Prüfpunkte, die nur unter einem Parameter gelten (Muster bei P-MUS = nein), stehen weiter im Text statt als Bedingung.
- Riesgos o decisiones que necesitan a Gari: Die Zuweisungen der Pakete macht Gari selbst in den Karten.
- PR: #147

### 2026-11-24 · Projektstart: Romy propone en las listas y en la Entscheidungsvorlage · Claude
- Qué cambió y por qué: segunda parte de lo aprobado por Gari (24.11., 06:45): Romy como en los programas de IA investigados (propuestas con Fundstelle, nada cambia sin «Übernehmen», historial de quién propuso y quién aceptó).
  - **«Romy fragen»** en la Klärungsliste y la Entscheidungsliste: lee un protocolo, una mail o un plano (PDF, imagen o texto pegado) y propone filas nuevas y cambios a filas existentes, cada uno con Fundstelle. Quedan en verde en la lista para todo el equipo hasta que alguien pulsa «Übernehmen» o «Verwerfen» (uno a uno o todos). Lo aceptado lleva «R» y el historial dice «Vorschlag von Romy (Fundstelle), übernommen von …».
  - **Sobre filas seleccionadas:** formular la pregunta a los Fachplaner (texto para copiar o abrir como mail), comprobar plazos con el Terminplan (propuestas con Fundstelle «Terminplan: …»), redactar la confirmación en Textform de una decisión, hacer una pregunta.
  - **Entscheidungsvorlage:** Romy reformula un apartado según un encargo; se ve verde lo añadido y rojo lo quitado, con «Übernehmen» o «Verwerfen».
  - **Nunca una decisión:** los esquemas de la función no tienen los campos de decisión, la comprobación los quita, el cliente también y la base de datos rechaza una propuesta con ellos.
  - La migración del PR #145 se renombró a la versión que registró Supabase (`20261124065338`), como pide la convención de `supabase/migrations/`.
- Archivos: `supabase/functions/office-dokumente-ai/index.ts` y `core.mjs` (nuevos), `supabase/config.toml`, `projektdokumente.js`, `projektdokumente-kern.js` (`office2`, comparación por palabras y resumen de cambios), `projektdokumente.css` (`office2`), `projektdokumente.html`, `supabase/migrations/20261124065338_office_projektdokumente_v1.sql` (renombrada), `tests/office-dokumente-ai.test.mjs` (nuevo), `tests/office-projektdokumente.test.mjs`, `tests/sql/office-projektdokumente-rls-acceptance.sql`, `tests/browser/office-projektdokumente.chromium.mjs`, `tests/browser/fixtures/fake-supabase-dokumente.js`, `docs/ESTADO.md`.
- Base de datos: ninguna nueva (las tablas de propuestas y la cuota están desde el #145).
- Deploy de funciones: `office-dokumente-ai` con el workflow «Deploy Supabase Edge Functions» tras el merge (usa el secreto `TBA_OFFICE_OPENAI_API_KEY` que ya existe).
- Cómo se probó: 5 tests nuevos de la función (esquemas estrictos y sin campos de decisión, Fundstelle obligatoria, sin duplicados, solo campos cambiados, fechas y siglas válidas, lee bajo RLS, cuenta cada consulta y no escribe); recorrido en Chromium 8/8 con un Romy sintético (propuestas, aceptar, descartar, historial con Fundstelle, Terminplan, pregunta a los Fachplaner, Entscheidungsliste sin decisión, apartado de la Vorlage en verde y rojo); 399 tests unitarios.
- Quedó pendiente o sin probar: la respuesta del modelo real con un protocolo de verdad (se prueba en producción con el primer protocolo); los importes de la Kostenberechnung y los productos de la Produktbibliothek en las variantes de la Vorlage (siguiente paso); el Briefkopf.
- Riesgos o decisiones que necesitan a Gari: las propuestas de Romy las ve todo el equipo del proyecto (como sugerencias en un documento compartido), no solo quien preguntó.
- PR: #146

### 2026-11-24 · Projektstart: Klärungsliste, Entscheidungsliste y Entscheidungsvorlage como documentos del proyecto · Claude
- Qué cambió y por qué: Gari (24.11., 06:45) aprobó el boceto «Projektstart im Office» y pidió avanzar como se propuso: las Bürovorlagen como documentos del proyecto, editables en la página, a la manera de los programas de IA (columnas con tipo, propuestas con Fundstelle que solo cuentan con «Übernehmen», historial por fila; investigación en el doc del proyecto `claude/tba-office-projektstart-editable.md`). Primer paso:
  - **Listas:** Klärungsliste y Entscheidungsliste con las 16 y 17 columnas de `LPH3_3_Koordination.xlsx`, cada una con su tipo; vista compacta (8) o todas; filtros con contador, disciplina, Runde y búsqueda; edición en la celda (Enter y Tab saltan a la siguiente); panel de detalles con todos los campos, enlaces e historial por campo (lo escribe la base de datos, no el navegador).
  - **Enlaces:** una Klärung pasa a tarea del Planner; un Entscheidungspunkt pasa a la Entscheidungsliste (aviso «wartet» con «Als E-0x übernehmen»); una o varias Entscheidungen forman una Entscheidungsvorlage.
  - **Entscheidungsvorlage:** secciones 1–7 como la plantilla Word, textos editables dentro del documento, variantes con producto, Kennwert × Menge o importe y fuente, Mehrkosten neto y bruto; «Als vorgelegt markieren» pone las Entscheidungen en «vorgelegt» y guarda un Stand inmutable.
  - **Regla:** «entschieden» solo con fecha, quién decide y la decisión (diálogo); la base de datos lo exige y rechaza que una propuesta de Romy toque esos campos.
  - **Salida:** Excel con la estructura de la Bürovorlage (fórmula «überfällig», listas, filtro, A3 apaisado), Word A4 con pie y número de página, PDF imprimiendo; sin librerías.
  - La tarjeta «Projektstart» de Werkzeuge abre ahora los documentos; el Muster con las cinco plantillas sigue en `projektstart.html` («Muster ansehen»), que enlaza a los documentos.
- Archivos: `projektdokumente.html`, `projektdokumente.js`, `projektdokumente.css`, `projektdokumente-kern.js`, `projektdokumente-export.js` (todos `office1`), `projektstart.html`, `app/office-projects.js` (`office56`), `app/shell.js` (`office52`), `app/index.html`, `supabase/migrations/20261124090000_office_projektdokumente_v1.sql`, `tests/office-projektdokumente.test.mjs`, `tests/sql/office-projektdokumente-rls-acceptance.sql`, `tests/browser/office-projektdokumente.chromium.mjs`, `tests/browser/fixtures/fake-supabase-dokumente.js`, `tests/office-projektstart.test.mjs`, `tests/office-window-app.test.mjs`, `tests/office-kostenberechnung.test.mjs`, `tests/office-produktbibliothek.test.mjs` (versiones), `.github/workflows/verify.yml`, `.github/workflows/verify-romy-browser.yml`, `docs/ESTADO.md`.
- Base de datos: migración `20261124065338_office_projektdokumente_v1` (seis tablas nuevas con RLS, triggers de número, historial y reglas; nada destructivo) — aplicada en Supabase: sí, tras el merge con el conector (Supabase registró la versión 20261124065338; el archivo se renombró en el PR siguiente), con la prueba RLS en producción dentro de una transacción revertida: igual al resultado esperado, nada quedó.
- Deploy de funciones: ninguno.
- Cómo se probó: prueba RLS nueva (acceso por equipo, numeración, historial, revisión del servidor, «entschieden», propuestas de Romy, Stände inmutables, cuota) en un Postgres local con las migraciones base y en CI; 11 tests unitarios nuevos (columnas y listas leídas de `build_xlsx.py`, fechas, filtros, fusión de cambios simultáneos, Mehrkosten, estructura de la Vorlage, Excel y Word leídos de vuelta); recorrido en Chromium 7/7 (lista en la celda, conflicto fusionado, Planner, Entscheidungspunkt, «entschieden», Vorlage con Word y Stand, Excel, iPhone sin scroll lateral); el Word pasa la validación XSD y el Excel recalcula sin errores en LibreOffice; 394 tests unitarios.
- Quedó pendiente o sin probar: Romy (función `office-dokumente-ai` e interfaz de propuestas) en el siguiente PR; el Briefkopf de la oficina para Word y PDF; imprimir a PDF dentro de la app de Window no se probó; Planliste, Fachplanerbedarf, Projektstartvermerk y Kick-off después.
- Riesgos o decisiones que necesitan a Gari: los documentos los ven el equipo del proyecto, la dirección del proyecto y los admins (como la Kostenberechnung antes del 23.11.); si toda la oficina debe leerlos, es una política más.
- PR: #145

### 2026-11-24 · Kostenberechnung: Baupreisindex de Destatis en el Muster y valor provisional para el trimestre sin publicar · Claude
- Qué cambió y por qué (Gari, 24.11., 05:43: «Baupreisindex, sí agrégalo»): el pool y la Kostenberechnung dejaban los valores antiguos «ohne Baupreisindex unverändert» porque ninguna Kostenberechnung tenía la serie. Además, una Kostenberechnung nueva tiene como Kostenstand el trimestre actual, y Destatis publica unas seis semanas después del mes de referencia: aunque se cargara la serie, el 4.º trimestre de 2026 seguiría «sin índice» hasta enero.
  - **Datos:** en el Muster, la serie oficial Wohngebäude (Neubau, konventionelle Bauart, inkl. USt, 2021 = 100) del 1.er trimestre de 2021 al 3.er trimestre de 2026, 23 valores (Destatis, Konjunkturindikatoren bpr110, Stand 9.10.2026; meses de referencia febrero, mayo, agosto y noviembre como trimestres 1 a 4), y el nombre de la serie corregido (61261-0002, por trimestres; decía 61261-0001, que es por años).
  - **Cálculo:** si un Kostenstand cae después del último valor de la serie, se usa ese último valor, como se hace en la práctica, y la Herkunftskette lo dice («4. Quartal 2026 noch nicht veröffentlicht: gerechnet mit dem letzten Wert, 3. Quartal 2026 (141,7)»). En «Was noch fehlt» sale una sola vez como aviso (no como punto abierto) y el Bericht dice hasta qué trimestre se actualizó. Un hueco en la serie o un trimestre anterior a su inicio sigue siendo «index_fehlt», sin valor sustituto.
  - El pool dice «(Index bis 3. Quartal 2026)» junto al valor actualizado; la Anleitung lo explica.
- Archivos: `kosten-rechnen.js` (`office5`) y su copia `supabase/functions/office-kosten-ai/kosten-rechnen.js`, `kosten-pool.js` (`office3`), `kostenberechnung.js` (`office9`), `kostenberechnung.html`, `kostenberechnung-hilfe.html`, `tests/office-kostenberechnung.test.mjs`, `tests/office-kosten-pool.test.mjs`, `tests/browser/office-kostenarchiv.chromium.mjs`.
- Base de datos: solo datos, sin migración (conector de Supabase): `state.indizes` e `indexReihe` del Muster.
- Deploy de funciones: `office-kosten-ai` (lleva la misma copia del Rechenkern).
- Cómo se probó: test nuevo del cálculo (trimestre sin publicar, los dos trimestres detrás de la serie, hueco, antes del inicio, valor publicado con prioridad, aviso único como «info»); test del pool; recorrido nuevo en Chromium (pool, Herkunftskette, Übersicht, Bericht); 383 tests unitarios; Chromium Kostenarchiv 5/5, Kostenberechnung 10/10, Produktbibliothek 6/6.
- Quedó pendiente o sin probar: los valores nuevos se añaden a mano cada trimestre (el siguiente, noviembre 2026, a principios de enero de 2027). Antes de 2021 no hay valores en el Muster; si una fuente es más antigua, se añaden desde GENESIS 61261-0002.
- Riesgos o decisiones que necesitan a Gari: ninguna; la serie es la de Wohngebäude (para un Bürobau Destatis tiene otra).
- PR: #144

### 2026-11-23 · Kostenarchiv: «Auffällig» señala la fila que no estaba en la suma · Claude
- Qué cambió y por qué: al revisar los datos reales para el informe, 8 de los 9 casos de «Auffällig, bitte prüfen» comparan con una fila que el original no sumaba. En un par, la que se marcaba dependía del orden de la lista, y así la tarjeta podía señalar el valor bueno (un 110 €/m² que sí cuenta, frente a un 11 €/m² fuera de la suma). Además, dos filas iguales de una misma Kostenberechnung hacían que un par saliera dos veces.
  - En un par se marca la fila que no está en la suma; dos filas iguales de una Kostenberechnung cuentan como un valor.
  - La tarjeta dice cuántos casos son filas fuera de la suma, pone primero los casos en que las dos filas cuentan y añade «(dort nicht in der Summe)» cuando lo que no cuenta es la comparación.
- Archivos: `kosten-pool.js` (`office2`), `kostenberechnung.js` (`office8`), `kostenberechnung.html`, `tests/office-kosten-pool.test.mjs`, `tests/office-kostenberechnung.test.mjs`, `tests/browser/office-kostenarchiv.chromium.mjs`.
- Base de datos: ninguna.
- Deploy de funciones: ninguno (Pages al hacer merge).
- Cómo se probó: test nuevo (par en los dos órdenes, dos filas iguales fuera de la suma); falla con el módulo anterior y pasa con el nuevo; 382 tests unitarios; Chromium Kostenarchiv 4/4 y Kostenberechnung 10/10; en local, con los datos reales: 9 casos, 8 con una fila fuera de la suma.
- Quedó pendiente o sin probar: nada nuevo.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: #143

### 2026-11-23 · Kostenberechnung: Kostenarchiv y Datenpool «Kennwert aus eigenen Projekten» · Claude
- Qué cambió y por qué (Gari, 23.11., 21:41: «Tienes mi OK. Antes de hacerlo has de nuevo una investigación…»):
  - **Investigación antes de construir** (AVA con Kennwerte propios, BauKoDat, werk-material/CRB, BCIS, BKI, DESTINI, AACE): todos guardan proyectos terminados y sacan Kennwerte, pero casi ninguno dice de dónde sale cada precio ni si un valor es copia de otro. De ahí las reglas: origen en cada valor; el mismo Ansatz copiado en varias Kostenberechnungen cuenta una vez y su Kostenstand es el más antiguo; Reifegrad del documento (Kostenschätzung, Kostenberechnung, Fortschreibung); valores atípicos marcados, nunca quitados (≥ 2,5× o ≤ 1/2,5 de la mediana desde tres valores); Spanne y mediana, sin cuartiles con tan pocos datos; normalizar con el Baupreisindex de la Kostenberechnung de destino; KG emparentadas; Bestand aparte.
  - **Kostenarchiv** al final de Werkzeuge · Kostenberechnungen (`#kostenarchiv`): una fila por Kostenberechnung antigua con Gebäude, Stand, KG 300 netto, je m² BGF, Positionen («n in der Summe») y una barra con la Herkunft der Preise; tres tarjetas: KG 300 je m² BGF, «Übernommen statt neu ermittelt» (Ansätze copiados de una Kostenberechnung a otra) y «Auffällig, bitte prüfen» (misma Leistung, valores muy distintos).
  - **Archiv nur lesen:** una Kostenberechnung archivada se abre con un aviso (documento original, Stand, Reifegrad, notas de la importación), sin edición ni Assistent; las KG sin valor salen como «ohne Ansatz» y las filas que el original no sumaba como «nicht in der Summe».
  - **Datenpool en el Inspektor de cada posición:** «Kennwert aus eigenen Projekten» busca por título en las demás Kostenberechnungen (archivadas y activas) con filtros misma KG / KG emparentadas / todas, Einheit, solo Angebote y solo Neubau; agrupa los valores iguales como una fuente y enseña Spanne, mediana, Kostenstand y dónde está cada valor (Kostenberechnung, fila, «dort: Angebot»). «Als Kennwert übernehmen» pone el valor como «Eigenes Projekt» con su Fundstelle y el Kostenstand del origen, así la cadena del Baupreisindex sigue funcionando. Enlace a la Produktbibliothek con la búsqueda hecha (`produktbibliothek.html?suche=`). Lo que solo se calcula (Putz, Anstrich, Gipskarton, Abdichtung; #141) ya se encuentra aquí.
  - **App · Projekte:** los proyectos archivados van juntos y plegados en «Archiv · N abgeschlossene Projekte», con enlace al Kostenarchiv en vez de «In Work öffnen».
- Archivos: `kosten-pool.js` (nuevo, `office1`), `kostenberechnung.js` y `kostenberechnung.css` (`office7`), `kostenberechnung.html`, `produktbibliothek.js` (`office5`), `produktbibliothek.html`, `app/office-projects.js` (`office55`), `app/office.css` (`office43`), `app/index.html`, `tests/office-kosten-pool.test.mjs` (nuevo), `tests/browser/office-kostenarchiv.chromium.mjs` (nuevo), `tests/office-kostenberechnung.test.mjs`, `tests/office-produktbibliothek.test.mjs`, `tests/office-planner-layout.test.mjs`, `.github/workflows/verify-romy-browser.yml`.
- Base de datos: solo datos, sin migración (conector de Supabase): cuatro proyectos con estado «archiviert» y una Kostenberechnung archivada en cada uno (1.252 posiciones). Tres vienen de los Excel originales siguiendo sus fórmulas de suma (lo que el Excel no sumaba queda «nicht in der Summe»; las sumas de cabecera escritas a mano, como Pauschale) y una del PDF, porque el programa que la hizo ya no está. Las sumas coinciden al céntimo con los documentos (una con +0,02 € de redondeo). Los datos están solo en la base, nada en el repositorio.
- Deploy de funciones: ninguno (Pages al hacer merge).
- Cómo se probó: 381 tests unitarios, 7 nuevos del Datenpool con Kostenberechnungen sintéticas (las copias cuentan una vez, Kostenstand del origen, atípicos, Bestand, BKI brutto → netto, Übernahme con Fundstelle); cuatro recorridos nuevos en Chromium (Kostenarchiv, buscar y übernehmen, Archiv solo lectura, iPhone); el estado de cada Kostenberechnung importada comparado por md5 con la referencia local; el Datenpool probado en local con los datos reales.
- Quedó pendiente o sin probar:
  - importar más Kostenberechnungen antiguas desde el navegador (por ahora a través de Claude);
  - el Muster no trae valores del Baupreisindex: los valores del pool salen «ohne Baupreisindex unverändert» hasta meter los índices de Destatis;
  - a una de las cuatro le falta la BGF (sin «je m² BGF»);
  - probar con sesión real en el iPhone.
- Riesgos o decisiones que necesitan a Gari: los nombres de los cuatro proyectos archivados (se pueden cambiar); revisar los «Auffällig» (varios son filas fuera de la suma del original). En los datos no se borró ni se corrigió nada.
- PR: #142

### 2026-11-23 · Produktbibliothek: Fassade, Wand, Decke und Holzdeck aus den alten Kostenberechnungen · Claude
- Qué cambió y por qué (Gari, 23.11., 20:11: «Avanza como lo has planteado»): criterio acordado — en la Bibliothek va lo que se elige y se enseña al Bauherr; lo que solo se calcula (Putz, Anstrich, Gipskarton, Abdichtung, Gerüst, Zulagen, el Aufbau del Dach) espera al Datenpool. Fenster und Türen, no. Cargadas en la base, desde los Excel originales y la lectura del PDF del edificio existente: Fassade (Außenputz, Putz auf Holzfaser, hinterlüftetes Putzsystem, Metallbekleidung, Fassadenbekleidung de un edificio de oficinas, Lüftungslamellen), Wand (Naturstein, Fliesen, Glaswand, Sauna), Decke (Akustik-, Raster- y Streckmetalldecke) y el Holzdeck exterior en Bodenbeläge (KG 363). Mismas reglas: fila y texto original en la Quelle, Stand, KG, cantidades de una misma Kostenberechnung sumadas, notas donde falta la unidad.
- De paso: la muestra de la tarjeta ya no pinta madera para «Holzfaser» o «Holzwolle», que son aislantes.
- Archivos: `produktbibliothek.js` (`office4`), `produktbibliothek.html`, `tests/office-produktbibliothek.test.mjs`.
- Base de datos: solo datos, sin migración: 14 Leistungen nuevas con 23 Ansätze (ahora 33 entradas y 67 precios); comprobado por categoría.
- Deploy de funciones: ninguno.
- Cómo se probó: tests unitarios; carga en una transacción con comprobación del número de precios.
- Quedó pendiente o sin probar: nada nuevo.
- Riesgos o decisiones que necesitan a Gari: los Bodenaufbau ya cargados (Estrich, Dämmung, Abdichtung, Trockenschüttung) pasan al Datenpool cuando exista.
- PR: #141

### 2026-11-23 · Produktbibliothek: Herkunft beim Namen, KG auf der Karte, Auswahl im Projekt, Foto · Claude
- Qué cambió y por qué (Gari, 23.11., 19:35, con capturas del iPhone):
  - «in keinem laufenden Projekt» se leía como si el precio no viniera de ningún proyecto; hablaba del uso. Ahora la tarjeta dice de qué Kostenberechnungen sale el Ansatz («Ansatz der Kostenberechnung … (2022) · kein Angebot») y, aparte, si está elegido en un proyecto («Noch in keinem Projekt ausgewählt» / «Ausgewählt in …»).
  - **KG en la tarjeta y en el Produktblatt** («KG 324/353»), tomada de los Ansätze; la búsqueda también encuentra «kg 353».
  - **Zu Projekt solo elige:** proyecto, código y nota. Menge y Räume salen del diálogo, porque viven en la Kostenberechnung (y más adelante en Archicad, unidos por el código); el estado de la Bemusterung se cambia en el Produktblatt. Las columnas de la base siguen ahí, sin tocar.
  - **Filtro «Projekt»** en la Bibliothek: enseña solo lo elegido para ese proyecto, ordenado por código, como primera lista de materiales del proyecto.
  - **«Foto hinzufügen»** en el Produktblatt (en el iPhone, cámara o fotos): la foto pasa a ser la muestra de la tarjeta.
- Archivos: `produktbibliothek.js` (`office3`), `produktbibliothek.css` (`office2`), `produktbibliothek.html`, `tests/office-produktbibliothek.test.mjs`, `tests/browser/office-produktbibliothek.chromium.mjs`.
- Base de datos: ninguna.
- Deploy de funciones: ninguno (Pages al hacer merge).
- Cómo se probó: tests unitarios (el diálogo Zu Projekt no pide Menge, Räume ni estado) y los seis recorridos en Chromium (origen con nombres, KG, búsqueda por KG, filtro por proyecto, foto como muestra, Zu Projekt con nota).
- Quedó pendiente o sin probar: subir una foto desde el iPhone real.
- Riesgos o decisiones que necesitan a Gari: ninguno; cargar más categorías desde las KoBes espera su respuesta.
- PR: #140

### 2026-11-23 · Produktbibliothek: Kostenberechnungen zählen, nicht Positionen · Claude
- Qué cambió y por qué: con los datos reales, una tarjeta decía «Ansatz in 5 Kostenberechnungen» para Parkett, que sale de tres: contaba filas, y una Kostenberechnung con el mismo belag sobre la Bodenplatte y sobre los forjados tiene dos. Ahora cuenta Kostenberechnungen distintas. De paso, la muestra de la tarjeta mira solo nombre y familia (una descripción con «vergleichen» daba textura de madera por «eiche»).
- Archivos: `produktbibliothek.js` (`office2`), `produktbibliothek.html`, `tests/office-produktbibliothek.test.mjs`, `tests/browser/fixtures/fake-supabase-produkte.js` (una Kostenberechnung con dos filas), `tests/browser/office-produktbibliothek.chromium.mjs`.
- Base de datos: ninguna.
- Deploy de funciones: ninguno (Pages al hacer merge).
- Cómo se probó: tests unitarios y los seis recorridos en Chromium; la Bibliothek dibujada en local con la forma de los datos cargados (19 tarjetas, sin errores).
- Quedó pendiente o sin probar: nada nuevo.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: #139

### 2026-11-23 · Produktbibliothek (Phase 1): Bibliothek, Datenblatt-Leser, Preise mit Herkunft, Verwendung im Projekt · Claude
- Qué cambió y por qué (Gari, 23.11.: «sí, apruebo el boceto»): herramienta nueva en Werkzeuge, como Programa pero para materiales, empezando por Bodenbeläge. Un producto se registra una vez y se usa en cada proyecto.
  - **Bibliothek** (`produktbibliothek.html`): tarjetas con muestra, precio y su origen (Listenpreis = solo material; Ansatz de una Kostenberechnung = estimación; Angebot o Abrechnung = precio de mercado). Avisos: el mismo Ansatz en varias Kostenberechnungen cuenta como una fuente («seit 2022 unverändert übernommen»), «Spanne × n: Umfang prüfen» desde ×2, «1 Quelle», «Datenblatt geprüft/fehlt», «Bestand». Buscar también en las Merkmale (R10, Cfl-s1), filtrar por origen del precio, ordenar, Archiv. La KG de un Bodenbelag sale del uso: sobre la Bodenplatte KG 324, sobre Decken KG 353.
  - **Datenblatt prüfen und übernehmen:** Romy (Edge Function nueva `office-produkt-ai`, mismo modelo que la Kostenberechnung, `store:false`, sin búsqueda web, sin derechos de escritura) lee un PDF o una imagen de hasta 8 MB y propone producto, Merkmale con su página, lo que el documento no dice («fehlend», nunca adivinado) y los precios que trae. Nada se guarda hasta «Prüfen und übernehmen»; «S. 4» abre el PDF en esa página. Sin lectura se puede tomar a mano, y un documento ya guardado se puede hacer leer después.
  - **Produktblatt:** Technische Daten con página, Dokumente (bucket privado `office-produkte`, ruta persona/entrada/archivo), Preise con Stand, Art, Quelle, KG, proyecto y cantidad, precios de la familia (= Element de la Kostenberechnung) para comparar, y «Verwendet in» con Code por proyecto (BO-01, único en el proyecto) y estado de la Bemusterung.
  - **Permisos:** la Bibliothek es del Office: todo miembro lee, crea y mejora (catálogo común); nada se borra, se archiva. Documentos y precios los cambia o quita quien los puso, o un Admin. El uso en un proyecto lo ve todo el Office y lo cambian Team y Projektleitung.
  - **Projektwissen colectivo (decisión de Gari, 23.11.):** lo que aporta cualquiera del Team de un proyecto lo ve y revisa todo el Team; se queda así (cierra el riesgo anotado en #135).
- Archivos: nuevos `produktbibliothek.html`, `produktbibliothek.js` (`office1`), `produktbibliothek.css` (`office1`), `supabase/functions/office-produkt-ai/` (`core.mjs`, `index.ts`), `supabase/migrations/20261123180000_office_produktbibliothek_v1.sql`, `tests/sql/office-produktbibliothek-acceptance.sql`, `tests/office-produktbibliothek.test.mjs`, `tests/browser/office-produktbibliothek.chromium.mjs`, `tests/browser/fixtures/fake-supabase-produkte.js`; cambiados `app/shell.js` (`office51`, tarjeta y símbolo), `app/office-projects.js` (`office54`), `app/index.html`, `supabase/config.toml`, `.github/workflows/verify.yml`, `.github/workflows/verify-romy-browser.yml`, `tests/office-window-app.test.mjs`, `tests/office-kostenberechnung.test.mjs` (versiones).
- Base de datos: migración `20261123180000_office_produktbibliothek_v1.sql`: cinco tablas nuevas con RLS de los helpers `private.office_*`, un trigger (autor, archivo y proyecto fijos; «geprüft» lo sella la base), una función invoker que cuenta las lecturas, bucket privado de 25 MB con tres policies; nada destructivo — aplicada en Supabase: sí, tras la CI verde y el merge (pg_net desde el commit `697d2db`, md5 `8608eb74…` igual al del repo, registrada en `schema_migrations`). Comprobado en producción: 5 tablas con RLS, 17 policies, 3 policies de Storage, bucket privado de 25 MB, función invoker, anon sin acceso, nadie puede borrar entradas.
- Deploy de funciones: `office-produkt-ai` con el workflow manual (run 45232458418): tests, deploy y la comprobación de que sin sesión responde 401.
- Datos (solo en la base, no en el repo): 19 Leistungen de Bodenbeläge con 44 Ansätze de cuatro Kostenberechnungen antiguas (tres viviendas y un edificio existente), cada uno con Stand, Quelle (fila y texto original), KG, cantidad y comentario; posiciones iguales de una misma Kostenberechnung juntas, con la suma de las cantidades. Lo que una Kostenberechnung tenía en KG 325 sobre la Bodenplatte va en KG 324 con una nota.
- Cómo se probó: 374 tests unitarios (8 nuevos: schema estricto, prueba de cada respuesta del modelo, Edge Function, migración, página y tarjeta, repo sin títulos DIN ni datos de proyecto). Chromium con Supabase sintético, 6 recorridos: Bibliothek con origen de precios, búsqueda, filtro y Archiv; leer, revisar y solo entonces guardar (Merkmal descartado, código siguiente BO-02, la página aparece una sola vez); Zu Projekt con código repetido rechazado; precio con número alemán; Esc tras un «sí» anterior no borra nada; a mano; lector caído con mensaje claro y lectura posterior; iPhone sin scroll lateral. Abnahme SQL nueva (27 comprobaciones: D y anon sin nada, nada se borra, ruta ajena rechazada, precio ajeno intocable, uso solo Team y Projektleitung, código único, la lectura se cuenta) y las 73 migraciones reproducidas en un PostgreSQL 16 local.
- Quedó pendiente o sin probar: leer un datasheet real con una sesión del Office (el recorrido completo solo se probó con el Supabase sintético). «Link einfügen» del boceto queda para la fase 2 (Kostenarchiv y Datenpool), igual que llevar un producto a la Kostenberechnung; la Bemusterung es la fase 3.
- Riesgos o decisiones que necesitan a Gari: cualquier miembro puede corregir una entrada ajena de la Bibliothek (como en Programa); si prefiere solo autor o Admin, es un cambio pequeño. Los Ansätze antiguos son estimaciones: la tarjeta lo dice hasta que llegue un Angebot o una Abrechnung.
- PR: #137

### 2026-11-23 · Planner behält seine Stelle; Romys Vorschläge speicherbar; Heartbeat wieder in Gang; Prüfung des ganzen Office · Claude
- Qué cambió y por qué (Gari, 23.11.):
  - **El Planner saltaba a la izquierda:** cada cambio redibuja el board (`renderPlanner` reemplaza `#workBody`) y el board nuevo empezaba a la izquierda. Ahora recuerda su posición lateral, la de cada bucket y qué «Erledigte Aufgaben» estaban abiertas, y las restaura al redibujar. El board lleva su proyecto (`data-work-board-project`): otro proyecto o el Muster empiezan a la izquierda. Nada se guarda ni va a la base.
  - **Revisión completa (pedido de Gari):** cada función, tabla y columna que llaman la app y las funciones del servidor, contra la base del Office. Faltaban ocho funciones (solo existían en Window; la migración de fase 1 `20261108211200` portó a propósito solo los helpers privados): `minds_create_prospective_memory`, `minds_ack_standing_intents`, `minds_cancel_prospective_memory`, `minds_create_expectation`, `minds_review_expectation`, `minds_create_commitment`, `minds_save_work_claim` (la de «Wissen») y `minds_apply_personal_skill`. Efecto: confirmar en el chat una propuesta de Romy (recordatorio, Erwartung, Ziel, Projektwissen, Fähigkeit) devolvía «función no encontrada» y la propuesta se perdía. Migración `20261123120000_office_romy_vorschlaege_v1.sql`: las ocho, adaptadas al Office — security definer con search_path vacío; cada una comprueba sesión, miembro activo y filas propias; lo personal puede referirse a cualquier proyecto activo (como todos ven todos los proyectos); Projektwissen solo lo guarda y revisa el Team de un proyecto activo (la misma regla con la que lo lee), una revisión guarda la versión anterior y quién revisó, y las evidencias son archivos del mismo proyecto; Fähigkeiten solo para Romy; mensajes en alemán porque la app los muestra tal cual. El helper `minds_private.create_expectation` comprobaba el proyecto como proyecto personal de Window (`isabella_projects.user_id`); ahora `office_projects` activo.
  - **Heartbeat caído desde el 14.11. por la noche:** `isabella-heartbeat` fallaba cada 15 minutos (96 veces al día, en `minds_agent_runs`) porque la huella de «tareas vencidas» encadena los ids de todas las vencidas (18 → ~680 caracteres) y atención y continuidad admiten 500. Como esa huella se publica primero, caía la ronda entera: avisos de Termine próximos y de Erwartungen vencidas, el cierre de avisos resueltos y el mantenimiento del contexto de conversación. Ahora la huella se acorta a inicio + md5 solo para atención y continuidad; la tabla del heartbeat guarda la completa (`resolveAbsent` sigue igual).
  - **No tocado, porque en el Office no se alcanza:** doce llamadas y ocho tablas solo de Window (operating model, contrafactual, permisos, push, Window-Code, revisión de mejoras, feed/ideas/lecturas/Sofía) están en paneles ocultos o detrás de `if(OFFICE)return`. Test nuevo `tests/office-romy-vorschlaege.test.mjs`: toda función y tabla que usa el código tiene que nacer en una migración; lo que solo tiene Window está en una lista con el lugar que lo oculta, y si algo se porta tiene que salir de ella.
- Archivos: `app/work.js` (`office50`), `app/index.html`, nueva migración `supabase/migrations/20261123120000_office_romy_vorschlaege_v1.sql`, nueva `tests/sql/office-romy-vorschlaege-acceptance.sql`, `.github/workflows/verify.yml`, nuevos `tests/office-romy-vorschlaege.test.mjs`, `tests/office-planner-board.test.mjs` y `tests/browser/office-planner-board.chromium.mjs`; versión de `work.js` en cinco tests.
- Base de datos: migración `20261123120000_office_romy_vorschlaege_v1.sql`, sin nada destructivo (funciones nuevas, `minds_private.create_expectation` y `minds_publish_heartbeat` con `create or replace`) — aplicada en Supabase: sí, tras la CI verde y el merge (pg_net desde el commit `5608e74`, md5 comparado antes del `execute`, registrada en `schema_migrations`). Comprobado: las ocho funciones con anon sin ejecución y authenticated con ella, `minds_publish_heartbeat` sigue solo para service_role; el heartbeat de las 16:45 corrió con éxito por primera vez desde el 14.11 (1 candidato, clave de 127 caracteres, aviso en el briefing, contexto al día).
- Deploy de funciones: ninguno.
- Cómo se probó: 366 tests unitarios. Navegador: board con ocho buckets, desplazado a la derecha, se marca una tarea — sin el arreglo «vorher 1718, nachher 0», con él se queda; `office-planner-terminplan-sync` sigue verde. Las 72 migraciones reproducidas en un PostgreSQL 16 local desechable (nunca producción) con las diez abnahmen SQL en verde. La abnahme nueva: cada propuesta se guarda una vez por Anfrage-Kennung; archivado, sin confirmar, no miembro y anon no; B no puede cerrar recordatorios de A; T (Team) revisa el Projektwissen de A (sigue siendo de A, versión anterior y quittung de T); B sin Team y archivos de otro proyecto no; Fähigkeit «sofia» queda en Romy; huella de 18 tareas: completa en el heartbeat, clave corta y estable en atención y continuidad, un solo aviso. Control negativo: sin la migración las funciones no existen; sin el parche del heartbeat sale exactamente el error de producción.
- Quedó pendiente o sin probar: «Wissen» sigue oculto en Work (su vista aún dice «Conocimiento de …»); tiene sentido activarlo cuando suban documentos. Una prueba real de Gari: confirmar una propuesta de Romy en el chat.
- Riesgos o decisiones que necesitan a Gari: Projektwissen de un proyecto lo puede revisar cualquiera del Team, no solo quien lo propuso (todo el Team lo lee). Si prefiere solo autor o Projektleitung, es un cambio pequeño.
- PR: #135

### 2026-11-23 · Buckets entfernen, menú «Mehr», Aufgaben por Verantwortlich, Kostenberechnung para todo el Office · Claude
- Qué cambió y por qué (Gari, 23.11.):
  - **«Bucket entfernen» no hacía nada:** el Planner llama a `minds_work_bucket_archive`, `_restore` y `_reorder`, que solo existían en Window, nunca en la base del Office (la llamada fallaba). Migración `20261123100000_office_work_buckets_v1.sql`: las tres funciones, tomadas de Window y adaptadas a buckets de proyecto (puede quien lo creó, la Projektleitung o el Projektteam, igual que la policy de update); security invoker, bloqueo por proyecto; las tareas abiertas pasan a «Ohne Bucket», las terminadas quedan en el bucket archivado; nada se borra. Si una tarea abierta no se puede mover, se cancela todo. Así también funcionan ordenar y restaurar buckets.
  - **Menú «Mehr»:** fuera «Meine Gespräche», «Neues Gespräch», «Vorherige Romy-Version» y «Terminplan-Muster» (está en Werkzeuge). Romy es una sola conversación en el chat; los temas tienen sus Threads en Work. La versión anterior ya no se puede elegir: `index.html` fija `APP_CHAT_RUNTIME="window"` y borra la elección guardada en el navegador.
  - **Heute, Plan y Aufgaben solo con las propias** (propuesta aceptada en el chat): una tarea con Verantwortliche es solo de ellos; sin Verantwortliche sigue siendo de quien la creó. El Planner de cada proyecto y el Kalender (con «Nur meine») siguen mostrando todo. Antes el panel Heute del escritorio y la lista de Aufgaben no filtraban.
  - **Kostenberechnung visible para todo el Office**, como el Terminplan y las carpetas del servidor (decisión de Gari). Migración `20261123100100_office_kosten_lesen_office.sql`: solo añade policies (lectura para miembros; preguntar al asistente; el Verlauf sigue privado). Escribir, Stände, crear y borrar siguen en quien la creó, la Projektleitung y el Team.
- Archivos: `app/index.html`, `app/office-engine-chat.js` (`romy5`), `app/shell.js` (`office50`), `app/sync.js` (`office7`), `app/dashboard.js` (`office41`), `app/app.js` (`office55`), `kostenberechnung.js` (`office6`), `kostenberechnung.html`, `kostenberechnung-hilfe.html`, dos migraciones, `tests/sql/office-work-buckets-acceptance.sql` (nueva), `tests/sql/office-kostenberechnung-rls-acceptance.sql`, `tests/sql/office-kosten-ai-rls-acceptance.sql`, `.github/workflows/verify.yml`, tests unitarios y de navegador, `docs/ESTADO.md`, `docs/BITACORA.md`.
- Base de datos: dos migraciones, sin nada destructivo (funciones nuevas y policies añadidas); aplicadas con el conector de Supabase (#116) tras la CI verde, y comprobadas: tres funciones invoker, anon sin ejecución, cinco policies nuevas.
- Deploy de funciones: ninguno.
- Cómo se probó: 357 tests unitarios; navegador 26 (una elección «legacy» antigua se borra al arrancar; el menú ya no ofrece las cuatro entradas); abnahmen SQL en la CI: buckets (C sin relación no puede, B del Team quita un bucket de A, tareas abiertas a «Ohne Bucket», terminadas quedan, nada borrado, ordenar, restaurar al final, no miembros y anon no), Kostenberechnung (C lee, no cambia), asistente (C pregunta, lee solo lo suyo).
- Quedó pendiente o sin probar: `minds_save_work_claim` (revisar entradas de «Wissen» en Work) tampoco existe en el Office; no tocado.
- Riesgos o decisiones que necesitan a Gari: las tareas creadas por él sin Verantwortliche siguen en su Heute hasta que las asigne.
- PR: #134

### 2026-11-22 · Eine Anleitung für Archicad: Teil III der Kostenberechnung, eigene Schemata, Klassifizierung aus dem Werkzeug · Claude
- Qué cambió y por qué: Gari (22.11., 12:24) no quiere dos Anleitungen («debe ser solo una Guía … tan bien hecha y estructurada que sea solo una Guía y no dos») y pidió una solución para publicar lo de Graphisoft en vez de dejarlo interno. Hecho:
  - **Teil III «Archicad»** de `kostenberechnung-hilfe.html` reúne todo lo del Doc privado y lo que ya había: drei Regeln; tabla Bauteil → Werkzeug · Klassifizierung (Graphisoft) → KG → Menge → Seite (32 filas); modelar según las BIM-Modellierungsrichtlinien (Wand/Decke/Fußbodenaufbau, Sohlplatte/Fundamente, Öffnungen, Dächer); Flächen nach DIN 277; Einrichten in Archicad 26 y Teamwork (7 pasos); las dos Auswertungen con los Spaltenköpfe que reconoce el import; Einlesen; Rezepte; Erster Test en 30 minutos; Grenzen. Sprungmarken arriba del capítulo.
  - **Publicar sin copiar:** las reglas en palabras propias con la página citada «(S. 12)» y el PDF público de Graphisoft enlazado (Stand 09/2023, GRA223294; las páginas coinciden con la edición que Gari pasó). En lugar de los recortes, **seis esquemas propios** en SVG (Abbildungen 3–8) con los números de KG encima: marca llena = elemento propio con su clasificación, marca discontinua = capa del Aufbau que llega por el Rezept, gris = sin KG. Ninguna imagen de Graphisoft en la página; la licencia CC BY-NC-SA 4.0 se nombra en «Nachlesen». En el iPhone los esquemas se desplazan en su marco (no se encogen ilegibles).
  - **Klassifizierung für Archicad (.xml)** en la tarjeta «Mengen aus Archicad»: la Kostenberechnung genera el XML desde `st.katalog` (Muster en la BD), KG 200–600 hasta la 3.ª Ebene (258 Items con el Muster 1.1), formato del Klassifizierungs-Manager como el XML anterior (los 101 Items antiguos salen idénticos). También en modo solo lectura y en el Muster. Así el XML con títulos DIN no entra al repo.
- Archivos: `kostenberechnung-hilfe.html`, `anleitung.css` (`office4`, también en `terminplan-hilfe.html`), `kosten-import.js` (`office3`, `klassifizierungXml`, `SYSTEM_NAME`), `kostenberechnung.js` (`office5`), `kostenberechnung.css` (`office6`), `kostenberechnung.html`, `tests/office-kostenberechnung.test.mjs`, `tests/browser/office-kostenberechnung.chromium.mjs`, `docs/ESTADO.md`, `docs/BITACORA.md`.
- Base de datos: ninguna.
- Deploy de funciones: ninguno (Pages al hacer merge).
- Cómo se probó: Tests unitarios (XML: formato, anidado, escape, solo 200–600; Spaltenköpfe de la Anleitung reconocidos por `erkenneSpalten`; Teil III: secciones, Sprungmarken, 6 esquemas SVG, ninguna imagen embebida, numeración de Abbildungen 1–11, cita y enlace de Graphisoft, cada KG de la tabla válida; guardia de títulos DIN). Chromium: descarga del XML desde el Muster sin escribir nada; Anleitung en iPhone sin scroll lateral de la página. Esquemas revisados como imagen en escritorio y iPhone.
- Quedó pendiente o sin probar: importar el XML generado en Archicad 26 real (el formato es el mismo que el XML anterior); confirmar en el despacho la columna KG (Vorschlag, p. ej. Ringanker y Attika en 331). El Doc privado «Archicad 26 · Klassifizierung für die Kostenberechnung» queda superado: borrarlo o dejar un enlace solo con el OK de Gari.
- Riesgos o decisiones que necesitan a Gari: si quiere usar los dibujos originales de Graphisoft, haría falta su permiso (CC BY-NC-SA; uso comercial dudoso); la solución actual no los necesita.
- PR: #128

### 2026-11-22 · KI-Assistenten: Kosten-Assistent freier, kein Tageslimit für Terminplan und Kosten · Claude
- Qué cambió y por qué: Gari (22.11., 07:23) preguntó por qué el asistente de costes tenía reglas, límite y nada de internet, «¿No sería mejor un asistente más libre?». Respuesta honesta: el límite de 25 lo copié del Terminplan sin preguntar (y el 04.11 se le quitó a Romy un límite no aprobado), la falta de búsqueda web lo hacía más estricto que el Terminplan, y el tono era seco. Propuesta aceptada a las 10:16: «Sí cámbialo así», y «quita la regla en Terminplan de solo 25 consultas por persona al día. Sin límite para ambos.»
  - **Kein Tageslimit** für den Terminplan-Assistenten und den Kosten-Assistenten: `office_ai_consume_request` und `office_kosten_ai_consume_request` prüfen weiter Anmeldung, Office-Mitgliedschaft und Sichtbarkeit und zählen jede Anfrage, begrenzen aber nicht mehr (wie Romy seit dem 04.11). Die Edge Function des Terminplans bleibt unverändert; ihr 429-Zweig wird damit nicht mehr erreicht.
  - **Kosten-Assistent v2** (`office-kosten-ai-v2`): freies Gespräch wie mit einem Kollegen, in der Sprache der Nachricht (Deutsch oder Spanisch), über die Kostenberechnung hinaus; **Websuche** wie beim Terminplan (ohne Anhänge; allgemeine Suchbegriffe, nie Projektname oder -nummer), Quellen als Links unter der Antwort (vom Modell und aus den Zitaten der Suche). «Keine Rechtsberatung» und «knapp» sind weg.
  - **Preise mit Herkunft statt Verwerfen:** im Gespräch frei; im Vorschlag mit Quelle und Fundstelle (auch eine Webadresse) oder als **«Annahme KI»**. Ein Preis ohne Quelle oder mit behaupteter Quelle ohne Fundstelle wird nicht mehr verworfen, sondern «Annahme KI» (die behauptete Quelle steht im Kommentar); ein geänderter Preis ohne neue Fundstelle ebenso, weil die alte Fundstelle ihn nicht belegt.
  - Zwei neue Quellen im Rechenkern (`R.ARTEN`): **Internet** (Hersteller, Händler, Index; Fundstelle = Adresse) und **Annahme KI (Assistent)**; sie erscheinen in der Auswahl, in der Tabelle, im Bericht und in «Herkunft der Beträge».
  - Was bleibt: der Assistent schreibt nie selbst (Vorschlag, «Prüfen und übernehmen», «Rückgängig»), nur KG aus der Gliederung, Elemente nur in der 3. Ebene, «entfällt» nie über Positionen, höchstens 80 Positionen je Vorschlag (Laufzeit), nur Ansicht ohne Vorschläge.
- Archivos: `supabase/migrations/20261122100000_office_ki_ohne_tageslimit.sql` (neu), `supabase/functions/office-kosten-ai/` (`core.mjs`, `index.ts`, Kopie des Rechenkerns), `kosten-rechnen.js` (`office4`), `kosten-assistent.js` (`office2`), `kostenberechnung.css` (`office5`), `kostenberechnung.html`, `kostenberechnung-hilfe.html` (Teil IV: zwei Quellen; Teil VI neu), `tests/sql/office-kosten-ai-rls-acceptance.sql`, `tests/sql/office-terminplan-ai-ohne-limit-acceptance.sql` (neu, in `verify.yml`), `tests/office-kosten-assistent.test.mjs`, `tests/office-kostenberechnung.test.mjs`, `tests/browser/office-kostenberechnung.chromium.mjs`, `tests/browser/fixtures/fake-supabase-kosten.js`.
- Base de datos: migración `20261122100000_office_ki_ohne_tageslimit.sql` (ersetzt nur die beiden Funktionen; Tabellen, Zeilen, Rechte und Policies bleiben; nichts Destruktives) — aplicada en Supabase el 22.11 über den Supabase-Connector als `office_ki_ohne_tageslimit` (der Workflow bekommt 403, #116). Danach geprüft: beide Funktionen ohne Zähler und ohne Grenze, sie zählen jede Anfrage, `security invoker`, `anon` darf sie nicht aufrufen.
- Deploy de funciones: `office-kosten-ai` am 22.11 mit dem Workflow (Version 2); Preflight von tbarchitekten.github.io 204, fremde Herkunft 403, ohne Anmeldung 401. `office-terminplan-ai` unverändert (Version 10). Die Dateien auf Pages sind byte-gleich mit `main`.
- Cómo se probó: 353 Tests; Chromium 10 Tests der Kostenberechnung (Quellen-Links, neuer Fehlerfall); Edge Function lokal mit Deno gegen Ersatz von Supabase und OpenAI (Websuche nur ohne Anhänge, Zitate als Links, Preise als «Annahme KI», 403 statt 429); RLS-Abnahmen in der CI: 31 Anfragen an die Kosten und 30 an den Terminplan an einem Tag, alle gezählt.
- Quedó pendiente o sin probar: ein echter Lauf gegen das Modell mit Websuche, angemeldet.
- Riesgos o decisiones que necesitan a Gari: ohne Tageslimit hängen die Kosten des KI-Anbieters nur noch an der Nutzung; jede Anfrage bleibt in `office_terminplan_ai_requests` bzw. `office_kosten_ai_requests` gezählt.
- PR: #126

---

### 2026-11-21 · Kostenberechnung: KI-Assistent für die Kosten · Claude
- Qué cambió y por qué: Gari (21.11., 17:00, punto 5): «Falta agregar el asistente (de Inteligencia artificial, como en el Terminplan pero este asistente sería para los costos)». Umgesetzt wie beim Terminplan (Edge Function, Tageskontingent, Verlauf je Person, Vorschlag erst nach «Prüfen und übernehmen»):
  - Knopf «Assistent» im Kopf der Kostenberechnung; das Gespräch steht rechts an der Stelle der Details (Details gehen vor), auf dem iPhone von unten;
  - Aufträge: Fragen zur Berechnung («Was fehlt noch?», Abweichung zur Kostenschätzung), **altes Büro-Excel übernehmen** (.xlsx oder CSV; das Blatt mit den meisten KG; Zeilennummern wie im Blatt als Fundstelle), **Angebote und Kostenbeiträge** als PDF oder Foto (bis drei, je 8 MB), Elemente für eine KG vorschlagen;
  - Vorschlag als Karte (Änderung der Summe, Positionen mit Rechnung und Quelle, Elemente, Änderungen, «entfällt»); «Prüfen und übernehmen» gleicht mit dem aktuellen Stand ab, trägt ein und speichert über `geaendert()` (bedingt auf die Revision); «Rückgängig», solange nichts anderes geändert wurde; Positionen tragen `assistent` (Tag der Übernahme), die Details sagen es;
  - Regeln in der Edge Function (`core.mjs`, jede Antwort wird geprüft): kein Preis ohne Quelle und Fundstelle (nur ausdrücklich gewünschte Annahmen, als «Annahme KI:»), nur KG aus der Gliederung, Elemente nur in der 3. Ebene, Betrag für eine KG der 2. Ebene als Pauschale, «entfällt» nie über vorhandene Positionen, Änderungen nur an vorhandenen Positionen, höchstens 80 Positionen je Vorschlag, nur Ansicht ohne Vorschläge; keine Websuche; Text in Anhängen ist Quellmaterial, keine Anweisung;
  - Rechenkern als Kopie in der Funktion (`supabase/functions/office-kosten-ai/kosten-rechnen.js`, per Test byte-gleich), damit Kontext und Prüfung genauso rechnen wie das Werkzeug.
  - Nebenbei: `kosten-import.js` liest leere Excel-Zeilen mit Format (`<row …/>`) richtig (vorher konnten sie die nächste Zeile verschlucken) und liefert die Zeilennummer (`nr`) sowie alle sichtbaren Blätter (`leseXlsxBlaetter`); Escape schließt die Details jetzt auch, wenn der Fokus nach dem Neuzeichnen auf der Seite steht.
- Archivos: `kosten-assistent.js` (neu, `office1`), `kostenberechnung.js` und `kostenberechnung.css` (`office4`), `kosten-import.js` (`office2`), `kostenberechnung.html`, `kostenberechnung-hilfe.html` (Teil VI · Assistent) und `anleitung.css` (`office3`, auch in `terminplan-hilfe.html`), `supabase/functions/office-kosten-ai/` (`index.ts`, `core.mjs`, Kopie des Rechenkerns), `supabase/config.toml`, Migration `supabase/migrations/20261121180000_office_kosten_ai_v1.sql`, Abnahme `tests/sql/office-kosten-ai-rls-acceptance.sql` (in `verify.yml`), `tests/office-kosten-assistent.test.mjs` (neu), `tests/office-kostenberechnung.test.mjs`, `tests/browser/office-kostenberechnung.chromium.mjs`, `tests/browser/fixtures/fake-supabase-kosten.js`.
- Base de datos: migración `20261121180000_office_kosten_ai_v1.sql` (Tabellen `office_kosten_dialogue_messages` und `office_kosten_ai_requests` mit RLS, Funktion `office_kosten_ai_consume_request`, 25 Anfragen je Person und UTC-Tag; nichts Destruktives) — aplicada en Supabase el 21.11 über den Supabase-Connector als `office_kosten_ai_v1` (dieselbe Datei, die die CI abgenommen hat): der Workflow «apply-migration» bekam vom Management-API 403, weil das Token keine Migrationen schreiben darf (Office #116). Danach geprüft: RLS an beiden Tabellen mit je zwei Policies, `anon` ohne Zugriff, `authenticated` ohne UPDATE und DELETE, die Funktion ist `security invoker`; die Security-Advisors melden dazu nichts.
- Deploy de funciones: `office-kosten-ai` am 21.11 mit dem Workflow «Deploy Supabase Edge Functions» (ausgeliefert: `index.ts`, `core.mjs`, die Kopie des Rechenkerns und `office-terminplan-ai/attachments.mjs`); ohne Anmeldung 401, ein Preflight von tbarchitekten.github.io 204 mit den eigenen CORS-Kopfzeilen, eine fremde Herkunft 403 (die Funktion startet und prüft selbst). Nutzt das vorhandene Secret `TBA_OFFICE_OPENAI_API_KEY` und dasselbe Modell wie der Terminplan. Die Dateien auf Pages sind byte-gleich mit `main`.
- Cómo se probó: 353 Tests (neu 9: Schema streng, Anweisungen, Kontext kompakt und gekürzt, Prüfung der Antworten, Tabelle mit Zeilennummern, Übernahme und Vorschau rechnen wie das Werkzeug, Edge Function ohne Schreiben und mit Kontingent vor dem Modell, Migration mit RLS, Einbindung). Chromium 10 Tests der Kostenberechnung (neu: Vorschlag aus einem Angebot prüfen, übernehmen, rückgängig; Details gehen vor; Büro-Excel als Tabelle; Fehler der KI ändern nichts; iPhone). Edge Function lokal mit Deno gegen einen Ersatz von Supabase und OpenAI (Herkunft, Anmeldung, Revision, Anhänge, Kontingent, Prüfung, kein Schreibzugriff). Abnahme der RLS in der CI.
- Quedó pendiente o sin probar: ein echter Lauf gegen das Modell, angemeldet, mit einem echten Büro-Excel oder Angebot (das Excel liegt nicht im Repository; Gari hängt es im Assistenten an); Sichtprüfung angemeldet auf Pages.
- Riesgos o decisiones que necesitan a Gari: wie beim Terminplan gehen Stand und Anhänge an den KI-Anbieter des Office; Tageskontingent 25 je Person; die Kürzel der Gewerke bleiben seine Entscheidung.
- PR: #124

---

### 2026-11-21 · Kostenberechnung: Tabelle wie im Büro-Excel, Elemente, Gewerke, volle Breite · Claude
- Qué cambió y por qué: Gari (21.11., 17:00, mit Bildschirmfoto und dem Büro-Excel): (1) kein Leerraum an den Seiten; (2) Zeilen aufziehen wie in Excel, Produktnamen sind lang; (3) Spalten wie im Büro-Excel (KG · GW · Bezeichnung · Menge · EH · EP netto · Netto · Brutto · Kommentar), verglichen mit Phase0 und California; (4) unter jeder KG mehrere Elemente (Beispiel 335/336). Umgesetzt:
  - volle Breite (`.kb-wrap` bis 2400 px statt 1240 px);
  - «Positionen» als Tabelle mit KG · GW · Bezeichnung · Ort · Menge · EH · EP netto · Netto · Brutto · Quelle · Kommentar; Eingabe direkt in der Zeile, Enter springt wie in Excel in dieselbe Spalte der nächsten Zeile; Pauschalen als «1 psch»;
  - **Elemente**: Gruppe von Positionen in einer KG der 3. Ebene, Summe am Element; «+ Position» und «+ Element» an jeder KG, «+ Position» im Element; auflösen oder mit Positionen löschen; Positionen duplizieren und verschieben;
  - «Einzeilig» / «Ganzer Text» und ziehbare Breite von Bezeichnung und Kommentar (je Browser gemerkt);
  - **Gewerke**: Spalte GW und eine zweite Sicht nach Gewerken mit Summen, Namen der Gewerke in «Quellen». Vorbild: Phase0 (jederzeit zwischen DIN 276 und Gewerken wechseln), ORCA (kostengruppen- und gewerkeorientiert, Vergabeeinheiten), California (Kostengruppen, Leistungsbereiche, Lokalitäten → Spalte Ort). Beide Sichten ergeben dieselbe Summe;
  - Details rechts als Inspektor (die Tabelle rückt zur Seite), auf dem iPhone von unten;
  - Übersicht mit Netto und Brutto nebeneinander, Anteil und €/m² BGF; der Umschalter netto/brutto entfällt;
  - Bericht: Positionen wie im Excel mit Elementen und Brutto, Zusammenstellung nach Gewerken, Druck im Querformat.
- Archivos: `kostenberechnung.js`, `kostenberechnung.css`, `kosten-rechnen.js` (Summen je Element und Gewerk, `gewerkKurz`), `kostenberechnung.html` (`office3`), `kostenberechnung-hilfe.html` und `anleitung.css` (`office2`, Teil II neu), `terminplan-hilfe.html` (nur Version des Stils), `tests/office-kostenberechnung.test.mjs`, `tests/browser/office-kostenberechnung.chromium.mjs`.
- Base de datos: keine Migration. Der Stand bekommt die Felder `elemente`, `gewerke` und an der Position `gewerk`, `ort`, `element` (gleiches Schema v1; bestehende Stände bleiben gültig).
- Deploy de funciones: ninguno.
- Cómo se probó: 344 Tests (neu: Summen je Element und Gewerk, beide Sichten gleich; Spalten, Zeilenhöhe, volle Breite, Querformat). Chromium 7 Tests der Kostenberechnung (neu: Element mit zwei Positionen direkt in der Zeile, Enter, Details mit Quelle, Escape, Gewerke, einzeilig gemerkt, Bericht). Bildschirmfotos bei 1900 px, mit Details, nach Gewerken, einzeilig und auf dem iPhone, ohne Querscrollen.
- Quedó pendiente o sin probar: KI-Assistent der Kostenberechnung (nächster PR). Sichtprüfung angemeldet auf Pages.
- Riesgos o decisiones que necesitan a Gari: die Kürzel der Gewerke (GW) und ihre Namen im Büro; im Muster ist keine Liste vorgegeben, damit nichts Falsches drinsteht.
- PR: #123

---

### 2026-11-21 · Kostenberechnung bis zur 3. Ebene, Anleitung zur Kostenberechnung, Anleitung zum Terminplan überarbeitet · Claude
- Qué cambió y por qué: Gari (21.11., 12:23): die Kostenberechnung muss bis zur 3. Ebene gehen und alle Positionen zeigen («für die KG 330 … 331 bis 339, und so für alle KG»); eine Anleitung zur Kostenberechnung im Office wie beim Terminplan, im Stil der Seite; die Anleitung zum Terminplan in Stil und Inhalt korrigieren. DIN 276:2018-12 verlangt für die Kostenberechnung die 3. Ebene (Bauprofessor, FORUM Verlag; die Regel «mindestens 2. Ebene» stammt aus der Fassung 2008).
- Werkzeug: Jede KG des Musters ohne Unter-KG ist ein Blatt mit Stand (vollständig, offen, ohne Ansatz, entfällt, in Pauschale, optional). «Positionen» zeigt die ganze Gliederung: Köpfe der 2. Ebene mit Zwischensumme, darunter jede KG der 3. Ebene, auch leer. An der KG: Position anlegen (mit den Vorgaben des Musters), Entfällt mit Begründung, Pauschale für die ganze KG, «Übrige … ohne Ansatz: entfällt», Wieder aufnehmen. Vollständigkeit = geklärt / (geklärt + zu klären); «vorläufig», bis alles geklärt ist. «Was noch fehlt» meldet leere KG je Gruppe und mögliche Doppelzählung (Pauschale und Position darunter). Bericht mit «Kostenberechnung bis zur 3. Ebene».
- Muster 1.1 (nur Datenbank): Gliederung DIN 276:2018-12 gegen Tabelle 1 der Norm geprüft (Abdruck der Tabelle 1 bei der AKBW, Formblatt RLBau E 3.4): 326 KG (8/52/266), 277 Blätter. Gegenüber 1.0 korrigiert u. a. 190 (gibt es nicht), 121–129, 251/252, 52x und 56x; «Sonstiges zur KG …» optional; vorbelegt «entfällt»: 100 und 800 (trägt der Bauherr) sowie 314, 370, 385, 447, 458, 514, 537, 538 (im Hochbau in der Regel nicht); Vorgaben und kurze Hinweise je KG in eigenen Worten (230 korrigiert: Anlagen auf dem eigenen Grundstück gehören zu KG 500).
- Anleitungen: neu `kostenberechnung-hilfe.html` (Ablauf, Kostengruppen klären, Archicad, Kennwerte und Quellen, Vergleich und Bericht; Abbildungen als Nachbildungen mit Beispieldaten, ohne DIN-Titel), verlinkt im Kopf der Kostenberechnung und unter der Liste. `terminplan-hilfe.html` neu gesetzt mit dem gemeinsamen `anleitung.css` (Stil der Werkzeuge statt der grünen Palette, Grafiken in den Farben des Terminplans) und inhaltlich korrigiert: Teil «Masterplanner» → Muster-Planner im Office Planner, v0.3.4 (7 Buckets, 53 Aufgaben, 355 Prüfpunkte) statt v0.2 mit Review im Browser; «Termine aus Terminplan»; neuer Abschnitt Terminplan-Assistent; Feiertage (beim Anlegen sechs Jahre Bayern im Projektkalender); «keine Notizen»; BPH-Bauteilkatalog und Bemusterung 04.03–04.05 in LPH 3; PSP 06 mit M08/M08A, 3. Ebene und Weg zur Kostenberechnung; Karte für LPH 5 im Menü; Sprache geglättet.
- Terminplan: Der Hinweis zur Regelprüfung sagte «ohne Feiertage»; gerechnet wird aber mit den arbeitsfreien Tagen des Projektkalenders (`terminplan-engine.js`). Texte in `terminplan.html` korrigiert (Regelprüfung, Projektkalender, Fußzeile beim Drucken). Office: der Link heißt «Anleitung zum Terminplan · Werkzeug, Assistent, LPH 3 und LPH 5»; Tooltip des Muster-Planners ohne «lokale Review-Notizen».
- Archivos: `kosten-rechnen.js`, `kostenberechnung.js`, `kostenberechnung.css`, `kostenberechnung.html` (`office2`), neu `kostenberechnung-hilfe.html` und `anleitung.css`, `terminplan-hilfe.html`, `terminplan.html`, `app/office-projects.js` (`office53`), `app/index.html`, `tests/office-kostenberechnung.test.mjs`, `tests/browser/office-kostenberechnung.chromium.mjs`, `tests/browser/fixtures/fake-supabase-kosten.js`.
- Base de datos: keine Migration. Muster «Kostenberechnung LPH 3» auf Version 1.1 gesetzt (21.11.2026, `update` der Musterzeile in `office_kosten_templates` über den Supabase-Connector, nur solange noch keine Kostenberechnung daraus angelegt war; md5 des Stands `dd565eefad74395d362c99b08c52e0ff`). Keine Projektdaten berührt.
- Deploy de funciones: ninguno.
- Cómo se probó: 342 Tests (neu: 3. Ebene mit Ständen, Vollständigkeit und Doppelzählung; die Seite zeigt jede KG; Anleitungen: Deutsch, Stil, Inhalt, nichts Veraltetes, keine DIN-Titel, keine Projekte). Chromium 22 Tests, davon Kostenberechnung 6 (u. a. jede KG bis zur 3. Ebene in Liste und Bericht; Kostengruppen klären mit Entfällt, Pauschale, «Übrige … entfällt», Wieder aufnehmen; iPhone ohne Querscrollen). Beide Anleitungen auf Desktop und iPhone angesehen.
- Quedó pendiente o sin probar: Sichtprüfung angemeldet auf Pages. Die private Archicad-Klassifizierung für 200/400/500/600 bis zur 3. Ebene ergänzen. KI-Assistent der Kostenberechnung.
- Riesgos o decisiones que necesitan a Gari: die im Muster vorbelegten «entfällt» prüfen (100, 800 und acht im Hochbau seltene KG; lassen sich wieder aufnehmen); das Muster freigeben (Status «Entwurf»).
- PR: #122

---

### 2026-11-21 · Kostenberechnung LPH 3 als Werkzeug · Claude
- Qué cambió y por qué: Gari (21.11.): den Entwurf der Oberfläche als Werkzeug im Office umsetzen. Bisher rechnet das Büro die Kostenberechnung in Excel; v1 soll für das laufende Projekt rechtzeitig vor der Kostenberechnung im Terminplan stehen. Neue Seite `kostenberechnung.html`, vierte Karte in den Werkzeugen, gebaut nach dem Entwurf vom 21.11.: oben die Antwort (Summe, Kostenschätzung, Kostenvorgabe, Vollständigkeit), darunter die Gliederung nach DIN 276 zum Aufklappen, daneben «Was noch fehlt», «Mengen aus Archicad» und «Herkunft der Beträge». Fünf Ansichten: **Übersicht**, **Positionen** (Menge × Kennwert oder Betrag; jede Zahl zeigt ihre Herkunft als Kette brutto → Baupreisindex → Regionalfaktor → Zuschlag), **Quellen** (Kostenstand, USt, Bezugsgrößen DIN 277, Kostenvorgabe, Regionalfaktor, Zuschlag, Baupreisindex Destatis, Bauteiltypen und Rezepte, entfallende Gruppen, Quellenverzeichnis), **Vergleich** (Kostenschätzung je 1. Ebene, Abweichung, Ursache), **Bericht** (drucken oder PDF; Stände festhalten).
- Rechnen: eigener Kern `kosten-rechnen.js` mit denselben Regeln wie #107 (Cent als BigInt, kaufmännisch gerundet, fehlend ist nicht 0, «vorläufig», solange etwas offen ist), damit beide austauschbar bleiben; #107 bleibt getrennt. Zahlen: gespeicherte Werte mit Punkt (`dezimal`), Eingaben deutsch (`eingabe`). Vor dem Merge gefunden und behoben: ein gespeicherter Regionalfaktor «1.045» wäre als 1045 gelesen worden, ebenso Archicad-Mengen mit drei Nachkommastellen.
- Archicad: `kosten-import.js` liest die Interaktive Auswertung «TBA Kosten · Mengen» als .xlsx (ohne Bibliothek) oder CSV (deutsche Zahlen werden erkannt), fasst je KG und Bauteiltyp zusammen und vergleicht mit dem letzten Import. Ein **Rezept** verteilt die Menge eines Bauteiltyps auf mehrere KG (Außenwand auf 331/335/336). Kennwerte bleiben beim Neu-Einlesen stehen; was nicht mehr im Modell ist, wird markiert, nicht gelöscht. Schlüssel ist die Klassifizierung DIN 276 plus Eigenschaft «TBA Bauteiltyp» (Anleitung für Archicad 26 als Doc für Gari, nicht im Repository).
- Archivos: neu `kostenberechnung.html`, `kostenberechnung.js`, `kostenberechnung.css`, `kosten-rechnen.js`, `kosten-import.js`, `supabase/migrations/20261121100000_office_kostenberechnung_v1.sql`, `tests/sql/office-kostenberechnung-rls-acceptance.sql`, `tests/office-kostenberechnung.test.mjs`, `tests/fixtures/kosten-archicad-beispiel.xlsx` (synthetisch), `tests/browser/office-kostenberechnung.chromium.mjs`, `tests/browser/fixtures/fake-supabase-kosten.js`; geändert `app/shell.js` (`office49`, Karte und Symbol), `app/office-projects.js` (`office52`), `app/index.html`, `tests/office-window-app.test.mjs` (Pin), `.github/workflows/verify-romy-browser.yml` (neuer Schritt für den Chromium-Test), `.github/workflows/verify.yml` (neuer Schritt für die RLS-Abnahme).
- Base de datos: migración `20261121100000_office_kostenberechnung_v1.sql` — aplicada en Supabase: sí (21.11.2026, `apply_migration` über den Supabase-Connector vor dem Merge; in der Historie als `20261121093612 office_kostenberechnung_v1`, wie schon bei LPH 5 v0.2). Drei neue Tabellen (`office_kosten_templates`, `office_kosten_instances` mit `server_revision`, `office_kosten_versions`) mit RLS über die `private.office_*`-Helfer; Lesen enger als beim Terminplan: wer angelegt hat, Projektleitung oder Admin, Projektteam. Projekt und Ersteller sind nach dem Anlegen unveränderlich. RLS-Abnahme `tests/sql/office-kostenberechnung-rls-acceptance.sql` in einer zurückgerollten Transaktion: prüft ihr Ergebnis selbst, lief am 21.11. gegen die Datenbank (nichts geblieben) und läuft jetzt in jedem PR im CI (`verify.yml`) auf der frisch migrierten Datenbank. Das **Muster** «Kostenberechnung LPH 3» 1.0 (Entwurf) ist per SQL in der Datenbank angelegt, **nicht im Repository** (öffentlich): Gliederung nach DIN 276:2018-12 mit 120 Kostengruppen (3. Ebene bei KG 300), 17 Startpositionen, KG 100 und 800 entfallen. Keine bestehende Tabelle geändert.
- Deploy de funciones: ninguno.
- Cómo se probó: 339 Tests (13 neu: Herkunftskette auf den Cent nachgerechnet, Zahlen lesen, Rundung und fehlend ≠ 0, Entfallen, was noch fehlt, Archicad-Import als xlsx und CSV, Werkzeugkarte, Seite, Speichern nur auf die erwartete Revision, Migration, keine DIN-Titel und keine Projekte im Repository, Deutsch). Chromium mit synthetischem Supabase, 5 Tests: Ablauf Anlegen → Import → Kennwert → Tippfehler beim Regionalfaktor → Rezept → Vergleich → Bericht und Stand; Positionen von Hand; Muster nur Ansicht; Konflikt (ein neuerer Stand wird nicht überschrieben); iPhone 390 px ohne Querscrollen. Dabei zwei echte Fehler gefunden und behoben: Änderungen an Positionen gingen verloren (die Kennung enthält Doppelpunkte), und der Bericht war am iPhone zu breit. Bestehende Chromium-Tests 9/9.
- Quedó pendiente o sin probar: Sichtprüfung angemeldet auf Pages und in der App. **KI-Assistent** für die Kostenberechnung wie beim Terminplan (nächster Schritt). Titel der Gliederung mit Garis DIN 276 und BKI abgleichen; welche BKI-Bände; Bezugsflächen DIN 277 aus Archicad; Zuschlag für Heinze-Orientierungspreise an eigenen Angeboten kalibrieren.
- Riesgos o decisiones que necesitan a Gari: wer eine Kostenberechnung sehen und anlegen darf (jetzt: Ersteller, Projektleitung/Admin, Projektteam); das Muster freigeben (Status «Entwurf»); ob und wann #107 den Rechenkern ersetzt.
- PR: #121

---

### 2026-11-21 · Bürovorlagen LPH 3 in Word und Excel, mit Fundstellen; Projektstart neu gefasst · Claude
- Qué cambió y por qué: Gari hat die vier Muster aus #119 zu Recht verworfen: ohne Recherche geschrieben und an seiner Aufgabenbibliothek vorbei (die Schnittstellenmatrix war «Von × An» statt Themen/Bauteile × Disziplinen, die Rückfragen ohne Grundlage). Sein Auftrag: gründlich recherchieren, **editierbare Dokumente** bauen, lösen statt zurückziehen. Jetzt gibt es fünf **Bürovorlagen** in `muster/lph3/` — genau die Vorlagen, auf die die Karten selbst verweisen («Bürovorlage Schnittstellenmatrix verwendet», L3.SSM.1-01; «Planliste aus der Bürovorlage angelegt», L3.PLI.1-01): (1) `LPH3_1_Projektstartvermerk.docx` — L3.PSV.1-01…-09 mit Protokoll M00, Grundleistungen a)–g) und Besondere Leistungen nach HOAI Anl. 10, die neun Projektparameter der Bibliothek, was danach ins Office gehört. (2) `LPH3_2_Planliste.xlsx` — L3.PLI.1-01, -02, -04…-06 (Plankopf im CAD bleibt Handarbeit): Planliste mit Planschlüssel-Formel und Ausgabe-Spalten, Dokumente aus dem Ergebnisregister der Bibliothek, Ausgaben mit Versandnachweis (L3.A1.AUS-04), Verteiler, Austausch, Ablage mit Spalte «ins Office». (3) `LPH3_3_Koordination.xlsx` — Projekt (Prüfpflichten nach Art. 62a/62b BayBO, Koordinator nach § 3 BaustellV und Mindesttiefe der Kostenberechnung werden abgeleitet), Fachplanerbedarf (L3.FPB.1), Schnittstellenmatrix (L3.SSM.1, Legende V/G/B/K/M/F der ByAK, Prüfung «genau eine planende Stelle je Thema», Liefertermine an M01/M03/M07 gekoppelt), Fragenliste mit 85 Fragen in beide Richtungen, jede mit Grund und Fundstelle (L3.PGF.1-06, L3.A1.ABS-06), Eingang (L3.KLA.1-01, L3.KLA.2-02), Klärungsliste (L3.KLA.1/.2/.3), Entscheidungsliste (L3.ENV.1, L3.A3.ABS). (4) `LPH3_4_Kickoff_Fachplanung.docx` — L3.A1.ABS-01…-08: Einladung, Tagesordnung, Protokoll mit Lieferumfang, Kostenbeitrag, Schnittstellen v1 und Widerspruchsfrist. (5) `LPH3_5_Entscheidungsvorlage.docx` — L3.ENV.1-01…-06 und L3.A3.ABS-01…-05, Prüfkasten L3.A3.AUS, Ausfüllbeispiel Schallschutzniveau. `projektstart.html` neu gefasst: Kapitel 1 bleibt, Kapitel 2 sind die Vorlagen mit Zeitleiste (welche Vorlage bei welchem Meilenstein), Kapitel 3 die Grundlagen mit 21 Fundstellen und fünf Befunden, die man leicht übersieht. Werkzeug-Karte sagt jetzt «fünf Bürovorlagen».
- Recherche (abgerufen 20.11.2026): HOAI 2021 Anl. 10, 14, 15, 1 und § 4; BayBO Art. 62a, 62b, 31–34, 37, 38; Übersicht Bautechnische Nachweise des Bauministeriums (25.11.2024); LHM Bautechnische Nachweise; BaustellV § 3; ByAK M13 (Schnittstellenkatalog nach DIN 276), Leistungskatalog mit Schnittstellen, M08 (Koordination ist keine fachliche Kontrolle), M01 (Kostenberechnung); DAB 01/2019 (DIN 276:2018-12 gilt für die HOAI nicht von selbst); AHO-Heft 17 nur als Verweis (nicht frei lesbar); Stand der HOAI-Novelle. Liste: `scripts/muster-lph3/quellen.json`.
- Archivos: neu `muster/lph3/` (5 Dateien), `scripts/muster-lph3/build_xlsx.py`, `build_docx.cjs`, `quellen.json`; `projektstart.html`; `app/shell.js` (`office48`, Kartentext), `app/index.html`, `app/office-projects.js` (nur Kommentar); `tests/office-projektstart.test.mjs` (neu gefasst), `tests/office-window-app.test.mjs` (Pin `office48`).
- Neu bauen, wenn sich Bibliothek oder Inhalt ändern: `python3 scripts/muster-lph3/build_xlsx.py`, danach die Formeln mit LibreOffice berechnen (`recalc.py` des xlsx-Skills), damit Vorschau und Romy Werte sehen; `node scripts/muster-lph3/build_docx.cjs` (npm-Paket `docx`). Die Dateien nie von Hand ändern.
- Base de datos: keine Migration. Deploy de funciones: keiner.
- Cómo se probó: 326 Tests (9 im neu gefassten `office-projektstart`): jede Vorlage verlinkt und als Office-Datei vorhanden; **jeder Bibliotheks-Code**, den Blatt und Generatoren nennen, existiert als Aufgabe oder Prüfpunkt; jede Fundstelle steht im Blatt; jede Frage hat Grund, Fundstelle und gültigen Meilenstein, und die Zahl im Blatt stimmt; die Prüfpflicht-Logik ist festgenagelt; keine Projektnamen und Adressen in den Generatoren. Excel: Neuberechnung mit LibreOffice ohne Fehler (388 und 71 Formeln), Formeln mit Testwerten geprüft (GK 4 ohne Sonderbau → Bescheinigung durch Prüfsachverständigen; Aufzug → «offen – im Kick-off klären»; Licht → «mehrere planende Stellen»). Word: Schema-Validierung bestanden, als PDF gerendert und durchgesehen. Blatt: Desktop und 390 px ohne seitliches Scrollen — die Tabellen aus Kapitel 1 liefen auf dem Telefon schon vorher über, behoben.
- Quedó pendiente o sin probar: fachliche Durchsicht durch Gari und die Kolleginnen; Bürostandard (Planschlüssel, Ablage, Briefkopf) einsetzen, wo die Vorlagen Vorschläge machen; Öffnen in Excel und Word unter Windows (gerendert nur mit LibreOffice). Vorschlag an Gari, nicht umgesetzt, weil es sein Text ist: in L3.SSM.1 die Rollen «plant / wirkt mit / liefert Angaben» um die ByAK-Legende ergänzen.
- Riesgos o decisiones que necesitan a Gari: rechtliche Hinweise sind Arbeitshilfen, keine Rechtsberatung; tritt die HOAI-Novelle in Kraft (Ziel Anfang 2027), Fundstellen prüfen. Das Repository ist öffentlich: die Vorlagen enthalten keine Projekt- oder Personendaten, und das bleibt so.
- PR: #120

---

### 2026-11-20 · Projektstart: was ein Projekt braucht, und vier Muster · Claude
- Qué cambió y por qué: Gari teilt Bernried nächste Woche mit zwei Kolleginnen und füllt es mit Projektinformation. Seine Vorgabe: **nicht einfach vorbereiten, sondern sagen, welche Information gebraucht wird**, damit Romy ihr Potenzial erreicht. Neues Blatt `projektstart.html`, erreichbar über eine dritte Karte in den Werkzeugen. Kapitel 1 ist die Antwort darauf: drei Stufen, geordnet nach dem, **was jede freischaltet**, nicht nach Aufwand — Stufe 1 Dokumente / Beteiligte / Projektsteckbrief, Stufe 2 Entscheidungen mit Begründung / Verantwortliche / echte Fristen / gepflegter Terminplan, Stufe 3 Protokolle / Angebote / Planliste mit Indizes. Jede Zeile sagt auch, **wohin im Office** es gehört, und am Ende steht die Grenze: was Romy nicht bekommen soll.
- Die vier Muster: **Schnittstellenmatrix LPH 3** (wer liefert wem was, wofür — die letzte Spalte ist die, die sonst fehlt), **Rückfragenkatalog** an alle Fachplanungen einzeln (TWP, HLS, ELT, BPH, BRS), **Entscheidungspunkt** in fünf Angaben, **Planliste und Dokumentenstruktur**. Sie sind als Muster geschrieben, nicht für Bernried: sie entsprechen den acht Vorgängen der LPH-3-Vorlage, die sich ohne Projektunterlagen vorbereiten lassen (`t-source-0003`, `0004`, `0005`, `0017`, `0023`, `0024`, `0026`, `0046`), fast alle im Bucket A3. Von den 57 Vorgängen haben 23 nichts vorzubereiten und 26 brauchen Unterlagen, die es im Office noch nicht gibt.
- Archivos: neu `projektstart.html`, `app/shell.js` (`office47`, dritte Werkzeug-Karte), `app/office-projects.js` (`office51`), `app/index.html`, neu `tests/office-projektstart.test.mjs`.
- Base de datos: keine Migration. Deploy de funciones: keiner.
- Cómo se probó: 322 Tests, davon 5 neue — die Karte führt hin und zurück, das Blatt bleibt Muster statt Bernried-Dokument (höchstens zwei Erwähnungen), die drei Stufen sagen alle, wohin es im Office gehört, der Rückfragenkatalog deckt jede Fachplanung der Matrix ab, und es ist kein spanisches Wort übrig. 7 Chromium-Tests lokal grün.
- Quedó pendiente o sin probar: fachliche Durchsicht durch Gari — das Blatt ist ein Vorschlag und sagt das auch von sich. Und der nächste Schritt, den es nur vorbereitet: dass **Romy selbst** sagt, was einem Projekt fehlt, statt dass man das Blatt liest (Issue #118).
- Riesgos o decisiones que necesitan a Gari: ob die Muster fachlich so stehenbleiben. Sie sind bewusst knapp und ersetzen keine Bürostandards.
- Stand 21.11.2026: die vier Muster dieses Eintrags sind durch die Bürovorlagen LPH 3 ersetzt (Eintrag darüber).
- PR: #119

---

### 2026-11-15 · Terminplan ohne Notizen: Editor, CSV, Neuaufbau, Projektanlage und Muster LPH 5 v0.3 · Claude
- Qué cambió y por qué: Entscheidung Gari (15.11.2026), Folge von „ein Terminplan enthält keine Notizen“: (1) `terminplan.html`: Feld „Notiz / Lieferergebnis“ im Vorgangsdialog entfernt, Speichern setzt `note:''`, die Suche durchsucht keine Notizen mehr, CSV-Export ohne Spalte „Notiz“. (2) `terminplan-rebuild.js` (PDF-/KI-Neuaufbau und Planänderung) übernimmt keine Notizen mehr – weder aus der Quelle noch aus dem bisherigen Stand; eine alte Notiz erscheint im Vorschlag als Änderung, bevor bestätigt wird. (3) `office-core.js`: neue Projektpläne bekommen keine versteckte Projektnotiz mehr (`planningAssumptions.note`). (4) **Muster LPH 5 v0.3** ohne die 24 Vorgangsnotizen und `planningNotes`; Hinweise erhalten in `docs/LPH5-MUSTER-TERMINPLAN-HINWEISE.md`. Das Datenfeld `note` bleibt im Modell (leer), damit ältere Dateien und Importe weiter lesbar sind.
- Archivos: `terminplan.html` (`terminplan-rebuild.js?v=office40`), `terminplan-rebuild.js`, `office-core.js` (`index.html` `?v=5`, `app/index.html` `?v=office37`), `supabase/seed/terminplan-templates.json`, `supabase/migrations/20261115200000_office_lph5_template_v03.sql` (neu), `docs/LPH5-MUSTER-TERMINPLAN-HINWEISE.md` (neu); Tests: `office-37-acceptance` (Neuaufbau ohne Notizen, neuer Test), `office-38-window-parity` (neuer Test: kein Notizfeld, keine CSV-Spalte), `office-core` (neuer Projektplan ohne Notizen), `office-lph5-v02` (v0.3; v0.2 historisch = v0.3 mit Notizen; Hinweise vollständig im Dokument).
- Base de datos: migración `20261115200000_office_lph5_template_v03.sql` — aplicada en Supabase: sí (15.11.2026, `net.http_get` der Datei auf Merge-Commit `73342fa`, SHA-256 geprüft, eingetragen in `supabase_migrations.schema_migrations`); LPH 5 v0.3 aktiv mit 0 Notizen, v0.2 inaktiv.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` 317/317; Chromium lokal 9/9 (App-Start, Muster-Planner, Termin-Abgleich).
- Quedó pendiente o sin probar: Vorgangsdialog im echten Terminplan mit Anmeldung (Gari). Der KI-Assistent fragt im Antwortschema weiterhin ein Feld `note` ab; es wird jetzt verworfen.
- Riesgos o decisiones que necesitan a Gari: —
- PR: #104

---

### 2026-11-15 · Muster LPH 3 v1.6 ohne Notizen; Bernried: Übergabe Planstand 02 nach der Koordination Runde 02 · Claude
- Qué cambió y por qué: Entscheidungen Gari (15.11.2026). (1) **Ein Terminplan enthält keine Notizen:** Vorlage LPH 3 v1.6 ohne die 33 Vorgangsnotizen und ohne `planningNotes`; Vorgänge, Termine und Verknüpfungen unverändert. Die Hinweise sind als Planungswissen erhalten in `docs/LPH3-MUSTER-TERMINPLAN-HINWEISE.md` (je PSP/ID). (2) **Bernried, Option 2:** Der Meilenstein „Integrierter Planstand 02 an Bauherren übergeben“ wartet jetzt auch auf die Koordination Runde 02 (03.05) → Übergabe 21.01.2027, Prüfphase 22.–28.01., M06 28.01.; 13 Vorgänge rücken eine Woche, M10 25.02.2027 (vorher 18.02.). Planner: 15 Aufgaben per Termin-Abgleich nachgeführt.
- Archivos: `supabase/seed/terminplan-templates.json`, `supabase/migrations/20261115190000_office_lph3_template_v16.sql` (neu), `docs/LPH3-MUSTER-TERMINPLAN-HINWEISE.md` (neu), `scripts/lph3-bibliothek/build.py` (Vorlage 1.6), `app/data/muster-planner-lph3-v0.3.json` (nur Verweis auf v1.6), `docs/LPH3-AUFGABENBIBLIOTHEK-v0.3.md`; Tests: `office-core` (neu: Vorlage ohne Notizen), `terminplan-planning` (v1.5 historisch, v1.6 = v1.5 ohne Notizen, Hinweise vollständig im Dokument; v1.6-Migration = Seed), `office-lph5-v02`, beide Muster-Planner-Tests.
- Base de datos: (1) migración `20261115190000_office_lph3_template_v16.sql` — aplicada en Supabase: sí (15.11.2026, `net.http_get` der Datei auf Merge-Commit `9ce6e9e`, SHA-256 geprüft, eingetragen in `supabase_migrations.schema_migrations`); v1.6 aktiv mit 0 Notizen, v1.5 inaktiv. (2) Bernried: ein `DO`-Block (eine Transaktion): Sicherung „Vor Planänderung · 2026-11-15 · Revision 15“, Revision 15 → 16, 15 Zeilen `isabella_tasks` (Termine, PSP-Text). Nichts gelöscht.
- Deploy de funciones: ninguno.
- Cómo se probó: Bernried mit der Engine gerechnet (gültig, Kaskaden danach ruhig) und als Trockenlauf (md5 identisch, 47 PDF-Belege, Basisplan gleich); danach md5 von Plan und Planner = Erwartung, keine Karte abgehakt berührt. `node --test` 314/314; `build.py` alle Prüfungen OK.
- Quedó pendiente o sin probar: Muster LPH 5 v0.2 hat noch 24 Notizen (Entscheidung Gari). Der Terminplan-Editor hat weiterhin das Feld „Notiz / Lieferergebnis“ und der CSV-Export eine Spalte „Notiz“.
- Riesgos o decisiones que necesitan a Gari: siehe oben (LPH 5, Editorfeld).
- PR: #102

---

### 2026-11-15 · Bernried: Bauphysik im Terminplan, Planner-Karten auf v0.3.4, keine Notizen; BTK.1 vor PGF.1 · Claude
- Qué cambió y por qué: (1) Bibliothek v0.3.4: `L3.BTK.1` steht in A1 jetzt vor `L3.PGF.1` statt hinter den Abgabe-Karten (Reihenfolge folgte der Definition in `lib.py`); Inhalt unverändert. (2) Garis Entscheidungen (15.11.2026) für Bernried: Bauphysik ist noch nicht beauftragt (Angebotsanfragen versandt) → M00A nennt jetzt „HLS, ELT, BPH; BRS sofern erforderlich“; zwei BPH-Vorgänge wie bei HLS (Arbeitsstand 01 · Bauteilkatalog, PSP 02.08; abgestimmter Beitrag · Endstand, PSP 05.06, nicht vor M06), an M03, Koordination 01, M07 und Mengenermittlung gebunden – ohne Terminverschiebung. „In einem Terminplan stehen keine Notizen“: alle 8 Notizen entfernt. Die 8 von v0.3.3 auf v0.3.4 geänderten Planner-Karten (`BTK.1` nach A1, `BTK.2`, `KLA.1`, `KLA.3`, `A5.ABS`, `A1.AUS`, `SCH.1`, `OBJ.1`) auf den neuen Text gebracht und neu verknüpft; `A5.AUS` behält den Bernried-Text.
- Archivos: `scripts/lph3-bibliothek/lib.py` (nur Reihenfolge), `app/data/muster-planner-lph3-v0.3.json` (neu erzeugt), Bitácora/Estado.
- Base de datos: keine Migration. Ein `DO`-Block (eine Transaktion) gegen das Live-Projekt: Sicherung „Vor Planänderung · 2026-11-15 · Revision 14“, Terminplan-Instanz Revision 14 → 15, 8 Zeilen `isabella_tasks` (Titel, Prüfpunkte, Notiz, Metadaten, Termine; `BTK.1` auch Bucket/Reihenfolge). Abbruch, falls eine Karte schon bearbeitet oder abgehakt war. Nichts gelöscht.
- Deploy de funciones: ninguno.
- Cómo se probó: Engine (`analyze` gültig, keine Terminänderung, Kaskaden ab den neuen Vorgängen ruhig); Trockenlauf gegen die Datenbank (md5 identisch, 0 Notizen, 47 PDF-Belege, Basisplan unverändert); danach md5 von Plan und Planner = Erwartung, Termin-Abgleich 53 verknüpft / 0 Änderungen; `build.py` alle Prüfungen OK; `node --test` grün.
- Quedó pendiente o sin probar: Ansicht mit Anmeldung (Gari).
- Riesgos o decisiones que necesitan a Gari: Die Vorlage (Muster v1.5) enthält noch Notizen; ob sie dort auch entfallen, entscheidet Gari.
- PR: #101

---

### 2026-11-15 · Der Eingang ist keine Sackgasse mehr · Claude
- Qué cambió y por qué: `bandeja.js` wurde beim Port aus Window ausgelassen — mit einem Test, der die Auslassung festhielt. `app.js`, `ahora.js` und `work.js` rufen aber `window.MINDS_BANDEJA`: ohne die Datei blieb der Eingang auf seiner Ladezeile stehen, und die Zeile «N zu bestätigen» in Heute erschien nie, weil `lastCount()` `undefined` zurückgab statt einer Zahl. Jetzt portiert, auf Deutsch, **nur mit dem Tab «Zu bestätigen»**: `isabella-feed` und `isabella-ideas` gibt es im Office nicht, die beiden anderen Tabs bleiben verborgen und ihr Code kam nicht mit. Der Navigationseintrag bleibt ebenfalls verborgen — der Eingang ist im Office kein ständiges Ziel, sondern taucht über die Zeile in Heute auf, sobald etwas darin liegt. Nebenbei: in `cockpitParaTi` stand eine überfällige Aufgabe noch als «Vencida ·» da; jetzt «Überfällig ·».
- Was der Eingang heute zeigt: nichts, und das ist richtig so. `minds_work_memory` hat null Zeilen, weil das Office **null Dokumente** hat (`office_project_files` = 0). Die nächtliche Akte-Pflege läuft und meldet `nothing_new` — sie hat nichts zu lesen. Der Bildschirm ist damit leer statt kaputt; gefüllt wird er, sobald Unterlagen im Office liegen.
- Archivos: neu `app/bandeja.js` (`office1`), `app/index.html`, `app/work.js` (`office49`), neu `tests/office-eingang.test.mjs`, `tests/office-app.test.mjs` (die Auslassung ist jetzt eine Ladung, mit Begründung).
- Base de datos: keine Migration.
- Deploy de funciones: keiner.
- Cómo se probó: 313 Tests, davon 5 neue, die prüfen, dass `bandeja.js` **jedes** Mitglied setzt, das die drei Aufrufer tatsächlich rufen (aus deren Quelltext gelesen, nicht aus Windows Export), dass die Zahl in Heute eine Zahl bekommt, dass keine spanische Zeile übrig ist und dass die beiden fremden Ansichten nicht mitkamen; 10 Chromium-Tests lokal grün.
- Quedó pendiente o sin probar: ein echter Blick von Gari, sobald es etwas zu bestätigen gibt — heute lässt sich nur die leere Fassung sehen. `turn-integrity.js` steht **nicht** mehr auf der Liste: die spanische Fassung dort ist kein Rest, sondern Windows lebender Text; `summary()` verzweigt nach Profil auf `officeSummary()`. Es gab nichts aufzuräumen.
- Riesgos o decisiones que necesitan a Gari: dass das Office keine Dokumente hat, ist die eigentliche Lücke — ohne sie bleibt die Akte-Pflege ohne Arbeit und Romy ohne Material.
- PR: #100

### 2026-11-15 · Bauteilkatalog durch die Bauphysik: Muster LPH 3 v1.5 und Bibliothek v0.3.4 · Claude
- Qué cambió y por qué: Gari wies darauf hin (15.11.2026), dass den Bauteilkatalog im Büro immer die Bauphysik erstellt; die HOAI führt ihn dort (Anlage 1 Nr. 1.2.2: LPH 2 Besondere Leistung „Erstellen eines fachübergreifenden Bauteilkatalogs“, LPH 3 c) „Bemessen der Bauteile des Gebäudes“). Die Bibliothek hatte ihn als Architektenleistung geführt (interne Annahme). Entscheidungen: (1) `L3.BTK.1` → **„Aufbauvorgaben für die Bauphysik festlegen“** (Architektur), von A2 nach A1, fällig mit M01 und Teil der Planungsgrundlagen (`L3.A1.AUS`). (2) Der Katalog kommt als Fachplanungsbeitrag Arbeitsstand 01 der Bauphysik vor M03 und wird in `L3.KLA.1` geprüft. (3) `L3.BTK.2` → **„Bauteilkatalog der Bauphysik prüfen und übernehmen“**; `L3.A5.ABS` gibt die Entscheidungen der Bemusterung an die Bauphysik, ihr Endstand wird in `L3.KLA.3` geprüft (erzeugt jetzt `BTK.3`). (4) **Muster-Terminplan v1.5:** `t060` BPH Arbeitsstand 01 · Bauteilkatalog (parallel zu ELT/HLS/TWP, vor M03, Koordination 01 beginnt wie bei den anderen) und `t061` BPH abgestimmter Beitrag · Bauteilkatalog Endstand (vor M07, nicht vor M06; Mengenermittlung wie bei den anderen). Kein Termin verschiebt sich, Musterende unverändert; PSP M03 jetzt 02.08, M07 05.06. Nebenbei: Kartentext `L3.A5.AUS` nennt keine interne Vorgangs-ID („t059“) mehr.
- Archivos: `supabase/seed/terminplan-templates.json`, `supabase/migrations/20261115120000_office_lph3_template_v15.sql` (neu), `scripts/lph3-bibliothek/{lib.py,build.py}` (v0.3.4, Vorlage 1.5, BPH als Dritter), `app/data/muster-planner-lph3-v0.3.json` (53 Aufgaben, 355 Prüfpunkte; A1 8, A2 9), `app/office-projects.js` (Kartentext v0.3.4), `app/index.html` (`office-projects.js?v=office50`), `docs/LPH3-AUFGABENBIBLIOTHEK-v0.3.md`; Tests: `office-core`, `terminplan-planning` (historische Kette v1.2→v1.3→v1.4 jetzt gegen die Migrationen; neu: v1.5 = v1.4 + Bauphysik; v1.5-Migration = Seed), `terminplan-link-view`, `terminplan-uebersicht` (107 Verknüpfungen, Übersicht 60), `office-lph5-v02`, beide Muster-Planner-Tests (neuer Test zur Rollenverteilung beim Bauteilkatalog).
- Base de datos: migración `20261115120000_office_lph3_template_v15.sql` — aplicada en Supabase: sí (15.11.2026, `net.http_get` der Datei auf Merge-Commit `ebce2f0`, SHA-256 geprüft, eingetragen in `supabase_migrations.schema_migrations`); v1.5 aktiv (61 Vorgänge, 107 Verknüpfungen), v1.4 inaktiv. Die einzige Projektinstanz ist unverändert.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` 308/308; Chromium lokal 6/6; `build.py` alle Prüfungen OK (61 Vorgänge zugeordnet, zeitlich konsistent); Vorlage mit beiden Engines gültig, Kaskade ab jedem neuen Vorgang ohne Folgeverschiebung, Projektkopie (auch „Fachplaner bereits beauftragt“) fehlerfrei.
- Quedó pendiente o sin probar: Laufende Projekte ändern sich durch die Vorlage nicht; Bernried bekommt die Bauphysik erst nach Garis OK (Vorschlag an Gari).
- Riesgos o decisiones que necesitan a Gari: —
- PR: #98

### 2026-11-14 · Terminplan Bernried: Meilenstein integrierter Planstand 02, Bemusterung zwei Wochen früher · Claude
- Qué cambió y por qué: Garis Entscheidungen (14.11.2026). (1) Neuer Meilenstein „Integrierter Planstand 02 an Bauherren übergeben“ (PSP 03.06, nach dem integrierten Arbeitsstand 02) und Prüfphase der Bauherren (03.07, 5 AT wie im Muster); M06 wartet auf deren Ende. Grund: der Vorabzug 02 (01.08) enthielt nur die Architektur; die Abgabe A4 im Planner hing deshalb an einem zu frühen Termin. (2) Bemusterungsblock (Vorbereitung 20 AT, Übergabe, Bemusterung) um 10 AT vorgezogen, weil die Vorbereitung bereits läuft. Kein anderer Termin bewegt sich; M06 und M10 bleiben.
- Archivos: nur Bitácora/Estado (Datenänderung, kein Code).
- Base de datos: keine Migration. Ein `DO`-Block (eine Transaktion): Sicherung „Vor Planänderung · 2026-11-14 · Revision 13“ in `office_terminplan_versions`, Terminplan-Instanz Revision 13 → 14 (2 Vorgänge neu, 4 geändert, PDF-Belege und Basisplan unverändert), 13 Planner-Aufgaben (Termine; bei `L3.A4.AUS`/`L3.A4.ABS` auch Verknüpfung und Notiz) und PSP-Referenz des Buckets A4. Nichts gelöscht.
- Deploy de funciones: ninguno.
- Cómo se probó: vorher mit der Engine gerechnet (`analyze` gültig, Kaskade ab jedem geänderten Vorgang ohne Folgeverschiebung) und als Trockenlauf gegen die Datenbank (md5 identisch, 47 PDF-Belege erhalten); danach md5 des Plans und der Planner-Aufgaben = Erwartung; Termin-Abgleich 53 verknüpft, 0 Änderungen; keine abgehakte oder erledigte Aufgabe berührt.
- Quedó pendiente o sin probar: Sicht im echten Terminplan und Planner mit Anmeldung (Gari).
- Riesgos o decisiones que necesitan a Gari: —
- PR: #97

### 2026-11-14 · Planner Bernried aus der Aufgabenbibliothek v0.3.3 angelegt und mit dem Terminplan verknüpft · Claude
- Qué cambió y por qué: Auf Garis Wunsch (14.11.2026) hat der Planner des Projekts Bernried jetzt die 7 Abgabe-Buckets und alle 53 Aufgaben der Bibliothek v0.3.3 – auch die, deren Termine schon vorbei sind, **keine als erledigt markiert** (Gari prüft sie einzeln). Jede Aufgabe ist über `metadata.office_planner.terminplan` mit den Vorgängen der Terminplan-Instanz des Projekts verknüpft; Start/Fällig kommen aus dem Terminplan (Regel wie im Knopf „Termine aus Terminplan“). Wo der Projekt-Terminplan einen Muster-Vorgang nicht hat, steht der Ersatzvorgang in der Notiz der Aufgabe.
- Archivos: nur Bitácora/Estado (Datenänderung, kein Code).
- Base de datos: keine Migration. Ein `DO`-Block (eine Transaktion) gegen das Live-Projekt: Bibliothek per `net.http_get` vom veröffentlichten JSON, SHA-256 geprüft; Abbruch, falls die Terminplan-Revision nicht der erwarteten entspricht oder schon Bibliotheksaufgaben existieren. Eingefügt: 7 Zeilen `minds_work_buckets`, 53 Zeilen `isabella_tasks` (`client_key` `lph3-bibliothek:<Projekt>:<Kennung>`). Nichts gelöscht oder geändert; bestehende Buckets und Aufgaben unberührt.
- Deploy de funciones: ninguno.
- Cómo se probó: Zählung danach 9 Buckets / 66 Aufgaben (vorher 2 / 13); 350 Prüfpunkte, keiner abgehakt, keine Aufgabe erledigt; md5 über Kennung, Termine, PSP, Notiz und Verknüpfung identisch mit der vorab berechneten Erwartung; `TBAPlannerTerminplanSync.plan` mit dem gespeicherten Terminplan: 53 verknüpft, 0 Änderungen, 0 fehlende Vorgänge.
- Quedó pendiente o sin probar: Sicht im echten Planner mit Anmeldung (Gari). Aufgaben mit vergangener Fälligkeit erscheinen als überfällig, bis Gari sie abhakt.
- Riesgos o decisiones que necesitan a Gari: Rückbau wäre ein `DELETE` über `client_key like 'lph3-bibliothek:%'` und die 7 Bucket-IDs – nur mit Garis OK.
- PR: #96

### 2026-11-14 · Themenpaket Bodenbeläge (Bibliothek v0.3.3) und Planner-Knopf „Termine aus Terminplan“ · Claude
- Qué cambió y por qué: Garis Entscheidungen (14.11.2026). (1) **Aufgabenbibliothek v0.3.3:** neues Themenpaket `L3.BOD.1` Bodenbeläge; jede Themenkarte (Bäder, Treppen, Fassade, Licht, Bodenbeläge) enthält jetzt „Optionen ausgearbeitet“ und „Muster je Option angefordert; Optionen mit Mustern als Entscheidungsblatt für den Auftraggeber aufbereitet“; `L3.MUS.1` braucht alle Themen, `L3.A5.ABS` hält je Thema die gewählte Option fest. 53 Aufgaben, 350 Prüfpunkte; alle Prüfungen OK. (2) **Planner ↔ Terminplan:** Aufgaben eines Projekts können über `metadata.office_planner.terminplan` (Vorgangs-IDs des Projekt-Terminplans) verknüpft sein. Neuer Knopf „Termine aus Terminplan“ (nur bei verknüpften Aufgaben, nie im Muster): rechnet Start/Fällig aus den Vorgängen, zeigt die Änderungen, speichert erst nach „Übernehmen“; erledigte Aufgaben bleiben; übrige Metadaten bleiben erhalten. Grundlage dafür, den Planner eines Projekts mit seinem Terminplan zu verbinden.
- Archivos: `scripts/lph3-bibliothek/{lib.py,build.py}`, `app/data/muster-planner-lph3-v0.3.json`, `app/planner-terminplan-sync.js` (neu, rein), `app/work.js` (Knopf, Vorschau, Speichern; Planner lädt `metadata`), `app/work-buckets.css`, `app/index.html` (`planner-terminplan-sync.js?v=office1`, `work.js?v=office48`, `work-buckets.css?v=3`), `app/office-projects.js` (Kartentext v0.3.3 · 53), `docs/LPH3-AUFGABENBIBLIOTHEK-v0.3.md`, `.github/workflows/verify-romy-browser.yml`; Tests: `tests/planner-terminplan-sync.test.cjs` (neu), `tests/browser/office-planner-terminplan-sync.chromium.mjs` (neu: echter Planner mit lokaler Fake-Datenbank – Knopf, Vorschau, Schreiben erst nach Bestätigung, Metadaten erhalten), Muster-Planner-Tests (53/350, Themen mit Optionen und Muster), fünf Tests mit `work.js?v=`.
- Base de datos: keine Migration (vorhandene Spalten `metadata`, `start_date`, `due_date`).
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` 306/306; Chromium lokal 6/6 (Muster-Planner 5, Termin-Abgleich 1); `build.py` alle Prüfungen OK.
- Quedó pendiente o sin probar: der Knopf mit echter Anmeldung (nur mit lokaler Fake-Datenbank geprüft). Die Verknüpfung eines laufenden Projekt-Planners mit seinem Terminplan erfolgt separat in der Datenbank (Details in der Projektakte, nicht hier).
- Riesgos o decisiones que necesitan a Gari: BOD.1 ist ein Vorschlag (fachlich prüfen).
- PR: #95

### 2026-11-14 · Muster LPH 3 v1.4: Bemusterungsvorbereitung 20 AT; Muster-Planner v0.3.2 · Claude
- Qué cambió y por qué: Entscheidung Gari (14.11.2026): Vorbereitung der Bemusterungsunterlagen 20 statt 15 AT. Vorlage LPH3 **v1.4**: nur `t058` (20 AT, 03.02.–02.03.2027) und Übergabe `t059` (02.03.) verschieben sich; Abstimmung `t030` (04.03.), alle übrigen Termine und das Musterende bleiben. Muster-Planner (Aufgabenbibliothek) **v0.3.2** aus v1.4 neu erzeugt: Inhalt unverändert, A5-Vorbereitungskarten enden am 02.03.; alle Prüfungen OK (zeitliche Konsistenz: Vorbereitung endet vor M05). Excel-Dateiname folgt jetzt der Version.
- Archivos: `supabase/seed/terminplan-templates.json`, `supabase/migrations/20261114200000_office_lph3_template_v14.sql` (neu), `app/data/muster-planner-lph3-v0.3.json`, `scripts/lph3-bibliothek/build.py`, `app/office-projects.js` (Kartentext v0.3.2), `app/index.html` (`office-projects.js?v=office49`), `docs/LPH3-AUFGABENBIBLIOTHEK-v0.3.md`; Tests: `office-core`, `terminplan-planning` (v1.3-Migration bleibt geprüft: v1.4 ändert nur t058/t059; neue Prüfung v1.4-Migration = Seed), `office-lph5-v02`, beide Muster-Planner-Tests.
- Base de datos: migración `20261114200000_office_lph3_template_v14.sql` — aplicada en Supabase: sí (14.11.2026, `net.http_get` der Datei auf Commit `4ad194a`, SHA-256 geprüft, eingetragen in `supabase_migrations.schema_migrations`); v1.4 aktiv, v1.3 inaktiv.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` 300/300; `build.py` alle Prüfungen OK; v1.3-Termine vor der Änderung exakt reproduziert.
- Quedó pendiente o sin probar: —. Eine laufende Projektinstanz wurde auf Garis Wunsch separat fortgeschrieben (Details in der Projektakte, nicht hier).
- Riesgos o decisiones que necesitan a Gari: 20 AT Vorbereitung laufen im Muster parallel zu `t011` (Vorabzug 02 fortschreiben) – Personalbedarf.
- PR: #94

### 2026-11-14 · Muster-Planner-Link aus der Terminplan-Karte, Kartentext v0.3.1, «Listenansicht» · Claude
- Qué cambió y por qué: (1) In der Karte «Muster-Terminplan LPH 3» führte «Muster-Planner ansehen» in der iPhone-App zu Work mit dem zuletzt gewählten Projekt (Bernried). Seit #85 (13.11.) war der Link ein reiner #-Wechsel (`./#section=work&muster=LPH3`); die Tab-Leiste der App fängt ihn ab. Vorher und in der separaten Muster-Planner-Karte (funktioniert) ist es eine volle Navigation über `../muster-planner.html` – jetzt wieder beide so. (2) Die Muster-Planner-Karte nannte noch «v0.2.1 · 57 TBA-Aufgaben» → «v0.3.1 · 7 Abgabe-Buckets · 52 TBA-Aufgaben»; ein Test prüft den Text gegen das JSON. (3) Gari sah die Buckets hochkant untereinander: Die Listenansicht ist auf seinem iPhone eingeschaltet (pro Gerät gespeichert, `minds-work-mobile-planner-layout-v1`); Isabella hat denselben Schalter («Vista lista») mit derselben Voreinstellung (Spalten). Gemessen: hochkant mit Spalten nebeneinander (300 px), mit Liste untereinander ohne Überlappung. Der Knopf hieß nur «Liste» (neben «‹ Terminpläne» leicht als Navigation zu lesen) → «Listenansicht», wie Windows «Vista lista».
- Archivos: `app/office-projects.js`, `app/work.js` (Knopftext), `app/index.html` (`work.js?v=office47`, `office-projects.js?v=office48`), Tests: beide Muster-Planner-Tests (Link über `muster-planner.html`; neuer Test Kartentext = JSON), fünf Tests mit `work.js?v=`.
- Base de datos: keine.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` 299/299; Chromium-Test des Muster-Planners 5/5 lokal; Toolbar hochkant gerendert.
- Quedó pendiente o sin probar: der Link in der iPhone-App selbst (nicht automatisierbar hier); er nutzt jetzt denselben Weg wie die Karte, die bei Gari funktioniert.
- Riesgos o decisiones que necesitan a Gari: Listenansicht am iPhone einmal antippen, um wieder Spalten zu sehen (Einstellung bleibt auf dem Gerät).
- PR: #93

### 2026-11-14 · Planner wieder wie bei Isabella: «Liste» ohne überlappende Buckets, quer alle Karten · Claude
- Qué cambió y por qué: Gari meldete am iPhone (Muster LPH 3 und Planner Bernried) übereinanderliegende Buckets in «Liste» und im Querformat unsichtbare Karten; im Planner von Isabella (Window) funktioniert es. Vergleich mit Window (`gari01234/minds@d45775c`): alle Planner-Stylesheets sind identisch, nur Office lädt zusätzlich `office.css`. Fünf Regeln von Office #38 (05.11.) überschrieben Windows Layout: `.work-bucket{flex:0 0 328px}` / `flex-basis:300px` (in der Liste wird die Breite zur Höhe → 300 px hohe Buckets, Karten laufen über den nächsten), `.work-bucket-scroll{max-height:calc(100dvh - 260/250px)}` (quer ~130 px Kartenbereich) und `.work-board{…align-items:stretch…}`. Diese fünf Regeln sind entfernt; es gilt wieder Windows Layout. Gerendert mit Window-CSS, Office alt und Office neu bei 390×844 (Spalten und Liste), 844×390 und 1440×900: Office neu = Window in allen Fällen. «Liste» wird pro Gerät gespeichert (`minds-work-mobile-planner-layout-v1`), daher betraf es Muster und Projekte zugleich.
- Archivos: `app/office.css` (fünf Regeln entfernt, Kommentar), `app/index.html` (`office.css?v=office42`), `tests/office-planner-layout.test.mjs` (neu: office.css darf Board/Bucket/Kartenbereich nicht dimensionieren; Windows Listen-/Desktopregeln vorhanden), `tests/browser/office-musterplanner.chromium.mjs` (neuer Harness mit allen Stylesheets der echten Seite; Liste ohne Überlappung, quer keine versteckten Karten, Desktop in einer Reihe).
- Base de datos: keine.
- Deploy de funciones: ninguno.
- Cómo se probó: die neuen Tests schlagen mit dem alten `office.css` fehl (Bucket 300 px bei 756 px Inhalt; quer 130 von 3587 px) und bestehen jetzt; Chromium 5/5 lokal; `node --test tests/*.test.cjs tests/*.test.mjs` 298/298.
- Quedó pendiente o sin probar: Prüfung auf Garis iPhone; ggf. Seite neu laden, bis `office.css?v=office42` aktiv ist.
- Riesgos o decisiones que necesitan a Gari: keine. Lehre: Office soll Windows Planner-Layout nicht überschreiben; der alte Test-Harness lud nur 5 Stylesheets und konnte das nicht sehen.
- PR: #92

### 2026-11-14 · Muster-Terminplan LPH 3 v1.3 und Aufgabenbibliothek v0.3.1 im Muster-Planner · Claude
- Qué cambió y por qué: Garis Entscheidungen vom 13. und 14.11.2026. (1) **Muster-Terminplan LPH 3 v1.3:** Die Vorbereitung der Bemusterung hatte keinen Vorgang (04.03/`t030` war nur die Abstimmung). Neu in PSP 04: `t058` „Bemusterungsunterlagen vorbereiten · Qualitäten, Materialien und Themenpläne“ (ARC, 15 AT als Orientierungswert, nach `t010`) und Meilenstein `t059` „Bemusterungsunterlagen an Auftraggeber übergeben“; `t030` wartet zusätzlich auf `t059`. 59 Vorgänge, 99 Beziehungen; kein bestehender Termin und nicht das Musterende verschiebt sich; `t030` ist jetzt PSP 04.05, M06 04.06. v1.2 bleibt inaktiv referenzierbar. (2) **Muster-Planner = Aufgabenbibliothek v0.3.1** statt v0.2.1: 7 Abgabe-Buckets, 52 Aufgaben, 334 Prüfpunkte (4–10 je Karte statt fest 4), Kodierung `L3.<Objekt>.<Zustand>`, je Abgabe genau eine Ausgabe-Karte (Label „Abgabe“) und eine Abschluss-Karte, Bemusterungskarten nach Thema zusammengeführt (14 → 10), Pläne nach Planart und Thema geteilt, jede Aufgabe über die Vorgangs-ID verknüpft und mit `produces`/`requires` ins Ergebnisregister eingebunden. Beschreibung: `docs/LPH3-AUFGABENBIBLIOTHEK-v0.3.md`.
- Archivos: `supabase/seed/terminplan-templates.json`, `supabase/migrations/20261114170000_office_lph3_template_v13.sql` (neu), `app/data/muster-planner-lph3-v0.3.json` (neu; v0.2.json bleibt als Konkordanzreferenz), `app/work.js` (lädt v0.3, übernimmt Labels), `app/index.html` (`work.js?v=office46`), `scripts/lph3-bibliothek/{lib.py,build.py}` (neu: Inhalt + Prüfung + Erzeugung), `docs/LPH3-AUFGABENBIBLIOTHEK-v0.3.md` (neu), Hinweis in `docs/LPH3-MUSTERPLANNER-BEMUSTERUNG-v01.md`; Tests: `office-core`, `terminplan-planning` (v1.2-Migration bleibt geprüft: v1.3 = v1.2 + genau diese Änderung; neue Prüfung v1.3-Migration = Seed), `terminplan-uebersicht`/`terminplan-link-view` (99 Beziehungen, Übersicht 58), `office-lph5-v02`, beide Muster-Planner-Tests (neu u. a. Ergebnisregister in der Zeit konsistent, alle 59 Vorgänge verknüpft, Konkordanz zu v0.2.1 vollständig), Chromium-Test des Muster-Planners, vier Tests mit `work.js?v=`.
- Base de datos: migración `20261114170000_office_lph3_template_v13.sql` — aplicada en Supabase: sí (14.11.2026, von innen über `net.http_get` der Datei auf Commit `8123b9e`, SHA-256 geprüft, eingetragen in `supabase_migrations.schema_migrations`). Ergebnis: LPH3 v1.3 aktiv (59 Vorgänge, 99 Beziehungen, Inhalt = Seed geprüft), v1.2 und v1.0 inaktiv. Keine Projektinstanz berührt.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (296/296 nach Rebase auf `main` mit #89/#90); `tests/browser/office-musterplanner.chromium.mjs` lokal mit Chrome grün (52 Karten, Detail L3.BAD.1, keine Datenbankzugriffe); `scripts/lph3-bibliothek/build.py` mit allen Prüfungen OK und Negativprobe (eine zu früh gebrauchte Voraussetzung wird als FEHLER gemeldet); v1.2-Termine mit `cloneStateForProject` exakt reproduziert, bevor v1.3 daraus gerechnet wurde.
- Quedó pendiente o sin probar: fachliche Prüfung der 52 Karten durch das Büro; die Bibliothek ist weiterhin nur Ansicht (keine Übernahme in Projekt-Buckets). Bestehende Projekt-Terminpläne ändern sich durch die Vorlage nicht; eine laufende Projektinstanz wurde auf Garis Wunsch separat in der Datenbank fortgeschrieben (Vorstand als Version gesichert; Details in der Projektakte, nicht im öffentlichen Repo).
- Riesgos o decisiones que necesitan a Gari: 15 AT Vorbereitung laufen im Muster parallel zu „Vorabzug 02 fortschreiben“ (`t011`) – Personalbedarf prüfen. PSP von Abstimmung/M06 ändert sich (04.03/04.04 → 04.05/04.06); Verknüpfung läuft über IDs, Texte mit alten PSP-Nummern sind historisch.
- PR: #91

### 2026-11-14 · Ein Projektname kostet keine Bestätigung; ein Hinweis trägt seinen Titel · Claude
- Qué cambió y por qué: Dos Fehler, die Gari an einem echten Zug gesehen hat. **(1)** Romy schlug ihm ein Commitment für «Schwarz» vor. Er bestätigte es — und die App verwarf die Bestätigung mit «Das Projekt wurde nicht erkannt», weil der Office-Katalog genau **ein** Projekt hat: Bernried (`isabella_projects` und `office_projects` je eine Zeile, dieselbe). Das Ziel war weg. Ein Name ist der Verweis, nicht der Grund, etwas Bestätigtes wegzuwerfen: Erinnerung, Erwartung und Commitment werden jetzt **ohne Projektbezug gespeichert**, und die Quittung sagt «… «Schwarz» ist kein Projekt im Office, deshalb ohne Projektbezug gespeichert.» Nebenher behoben: `scope` kam ungeprüft aus dem Vorschlag und hätte als freier Text `minds_commitments_scope_check` verletzt; `commitmentScope()` normalisiert ihn. Streng bleibt nur Projektwissen — ein Claim ohne Projekt hat keinen Ort —, und dort nennt die Meldung jetzt die Projekte, die es gibt, und den Weg über «Anpassen». Warum sie überhaupt «Schwarz» schrieb: die Werkzeugbeschreibungen nannten «Bernried oder Schwarz» als Beispiel (Window-Repo, PR #331). **(2)** Die Hinweise im Gespräch lasen sich als «Beginnt um 14:00.», ohne zu sagen, was beginnt. Der Heartbeat baut sie aus `title` («Demnächst: …») und `body`; `minds_publish_attention` schrieb nur den `body` in die Nachricht. Window fällt das weniger auf, weil dort der Feed beides zeigt; das Office hat keinen Feed.
- Archivos: `app/app.js` (neu `resolveProposalProject`, `commitmentScope`), `app/index.html` (app `office54`), neu `supabase/migrations/20261114120000_office_attention_notice_keeps_its_title.sql`, neu `tests/office-proposal-project.test.mjs` und `tests/sql/office-attention-notice-title-acceptance.sql`, `.github/workflows/verify.yml`, `tests/office-german-surface.test.mjs`.
- Base de datos: migración `20261114120000_office_attention_notice_keeps_its_title.sql` — aplicada en Supabase: sí (pg_net, wie die v03-Migration; Prüfsumme vor dem `execute` verglichen).
- Deploy de funciones: `isabella-chat isabella-live-session isabella-routine-runner` (Motor aus Window neu synchronisiert).
- Cómo se probó: 292 Tests, davon 4 neue, die genau den Fall von Gari festhalten (unbekanntes Projekt verwirft nichts mehr, `scope` wird nie zu freiem Text, jede Quittung trägt den Hinweis). Die SQL-Abnahme prüft auf der echten migrierten Schema-Kopie, dass Titel und Text zusammen in der Nachricht stehen, ein Titel, der schon im Text steckt (`watch_fired` schreibt beide gleich), nicht gedoppelt wird, und dass Routing und Zustellstatus unverändert sind.
- Quedó pendiente o sin probar: ein echter Zug durch Gari — eine Vorschlagskarte mit einem Projekt, das es nicht gibt, bestätigen und die Quittung lesen; und der nächste Termin-Hinweis mit Titel. **Window hat denselben Hinweis-Fehler** (`minds_publish_attention` dort schreibt ebenfalls nur `v_event.body`); dort fällt er weniger auf, behoben ist er noch nicht.
- Riesgos o decisiones que necesitan a Gari: ob «Schwarz» als Office-Projekt angelegt werden soll. Solange es das nicht ist, speichert Romy solche Ziele ohne Projektbezug.
- PR: #90

### 2026-11-14 · Was ein Mitglied liest, steht auf Deutsch · Claude
- Qué cambió y por qué: Die App des Office ist eine Portierung von Window, und an einigen Stellen, die ein Mitglied **tatsächlich** liest, stand noch Spanisch. Zuerst gezählt, statt blind zu übersetzen: 437 Kandidaten in den eigenen Dateien, davon **305 in Code, den niemand erreichen kann** — die geerbten Isabella-Panels (Berechtigungen, Routinen, Fähigkeiten, Doctor, Kontinuität, Push, KI-Nutzung, Artefakte, Absichten, Gedächtnis, Prüf-Ökonomie) liegen in `<div class="office-hidden-actions" hidden>` mit leeren Beschriftungen, nur damit die Verdrahtung in `app.js` nicht bricht; dazu Ideen, der Vorschlags-Feed, Lecturas/Sofía, Thoughts, die Selbstprüfung von Window (`settings = project && !OFFICE ? … : null`) und die verborgene Wissen-Ansicht. Erreichbar und übersetzt sind: die **Etikette jedes Vorschlags** im Gespräch (bisher «Agregar · tarea · …», jetzt «Anlegen · Aufgabe · …»), die sechs **Formulare zum Prüfen** eines Vorschlags (künftige Erinnerung, Erwartung, Kontinuität, Projektwissen, neue Fähigkeit, Verbesserung von Romy), die **Quittungen** nach dem Speichern samt Fehlerzeilen, **Romys Arbeitsraum**, die Cockpit-Zeilen und die Thread-Antwort in Work, `sync.js` und der **Eingang** in `shell.js`. Wo im Text «Isabella» stand, steht jetzt «Romy».
- Nebenbei gefunden, nicht Sprache: (1) Der **Eingang ist im Office eine Sackgasse** — `bandeja.js` wurde nie aus Window portiert, also existiert `window.MINDS_BANDEJA` nicht; deshalb erscheint die Zeile «N zu bestätigen im Eingang» in Heute nie und der Navigationseintrag bleibt `hidden`. Der Text ist trotzdem übersetzt, damit er bei einer späteren Portierung nicht auf Spanisch zurückkommt. (2) Die Tabs **«Vorschläge»** und **«Ideen»** dieses Eingangs rufen `isabella-feed` und `isabella-ideas` — Funktionen, die es im Office nicht gibt; sie sind jetzt `hidden`. (3) `OFFICE_NOTICE_DE` in `app.js` übersetzte spanische Meldungen zur Laufzeit per Regex-Tabelle. Jede ihrer Zeilen ist inzwischen an der Quelle deutsch (hier an der Aufrufstelle, in `turn-integrity.js` über `officeSummary`, im Motor über `assistant-voice.mjs`). Die Tabelle bleibt **nur als Leser für den Verlauf** — Zeilen, die vor heute auf Spanisch gespeichert wurden —, mit der Regel im Kommentar und einem Test: keine neue Zeile; eine spanische Meldung gehört an ihrer Quelle korrigiert.
- Archivos: `app/app.js`, `app/work.js`, `app/shell.js`, `app/sync.js`, `app/index.html` (shell `office45`, app `office53`, work `office45`, sync `office6`), neu `tests/office-german-surface.test.mjs`, acht Tests mit angezogenen Versionsnummern.
- Base de datos: keine Migration.
- Deploy de funciones: keiner (nur die App).
- Cómo se probó: 288 Tests (`node --test tests/*.test.cjs tests/*.test.mjs`), davon 6 neue, die genau diese Stellen auf Deutsch festhalten; 7 Chromium-Tests (`romy-chat`, `romy-live`, `office-app-boot`) und 2 Musterplanner-Tests lokal grün. Die Reichweite wurde nicht geraten: Aufrufgraph von `app/app.js` und `app/work.js` mit `acorn` gebaut und von den Einstiegspunkten aus gelaufen, die ein Mitglied hat (sichtbare Navigation, sichtbare Schubladen-Knöpfe, die über `window.ISABELLA_APP` aufgerufene API, der Vorschlagsweg im Gespräch).
- Quedó pendiente o sin probar: ein echter Zug im Browser durch Gari (Vorschlagskarte ansehen, bestätigen, Quittung lesen). In `turn-integrity.js` (Window-Datei, synchronisiert) steht die spanische Fassung weiter neben der deutschen — im Office läuft nur `officeSummary`, aber aufräumen lässt sich das nur in Window. Das Spanische in den unerreichbaren Panels bleibt stehen; sie aus der Office-Kopie zu entfernen wäre eine eigene, größere Vereinfachung.
- Riesgos o decisiones que necesitan a Gari: ob die beiden toten Eingang-Tabs verborgen bleiben oder `bandeja.js` nach Office portiert wird, damit der Eingang wirklich etwas zeigt.
- PR: #89

### 2026-11-13 · Romy: eine Autorin, kurze Notizen statt langer Blöcke · Claude
- Qué cambió y por qué: Zweiter Teil von Garis Auftrag «dass Isabella und Romy wie Claude funktionieren». Bisher las **ein zweites Modell jede Nachricht, bevor Romy sie las**, und entschied Art des Zuges, Projekt, Denktiefe, Anweisungen und Kontext; in 127 echten Zügen kostete das im Schnitt 3,5 s von 8,8 s, und bei falscher Einordnung antwortete sie mit weniger, als sie gebraucht hätte. Jetzt liest sie selbst, mit einem festen Prompt, allen Werkzeugen und einem kompakten Kontext. Vorher entschieden wird nur Strukturelles: ein Work-Thread bleibt in seinem Thread, und eine Nachricht, die **genau ein** Projekt beim Namen nennt, gehört zu diesem Projekt. **Nichts wird vorgeladen**: ein genanntes Projekt ist ein Zeiger, sie liest es mit `search_work`, wenn die Antwort es braucht (in 24 echten Zügen mit vorgeladenem Projekt — 275.000–380.000 Zeichen je Zug — betrafen 22 nur den Kalender). **Die Denktiefe fordert sie selbst an** (`think_deeper`) statt dass ein Router sie errät. Ihr Gesprächsfenster sind die letzten 24 Züge, aus welchem Projekt auch immer. Die geerbten langen Blöcke (33.000 Zeichen) werden zu kurzen Zwecknotizen; die Mechanik steht in der Beschreibung des jeweiligen Werkzeugs. Ein Standardzug fällt von ~32.000 auf ~23.000 Zeichen und ist **in jedem Zug derselbe Text**, den der Anbieter aus seinem Cache wiederverwendet.
- Archivos: Motor aus Window synchronisiert (`99013ab`, 101 Engine-Dateien, neu `_shared/isabella-turn.mjs`), `tests/romy-engine-parity.test.mjs`.
- Base de datos: keine Migration.
- Deploy de funciones: `isabella-chat isabella-live-session isabella-routine-runner` über `deploy-functions.yml` mit `profile_set_in_dashboard=true`.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (282) und die Chromium-Tests lokal grün. Entscheidend ist der Fähigkeits-Vergleich in Window (`Isabella bench (capability)`, Lauf 43517908330): 31 erfundene Gesprächsmomente, je dreimal gespielt, einmal über den alten Weg (mit immer richtigem Router, langen Blöcken und ganz vorgeladenem Projekt: sein bester Fall) und einmal über den neuen. **Neuer Weg 100 % (31/31), alter Weg 87 % (27/31); verloren geht nichts.** Besser werden vier Momente, darunter der schwere Angebotsvergleich (3/3 statt 1/3) und Romys Deutsch. Einer der Momente deckte eine echte Lücke in **beiden** Wegen auf: auf «das Morgenresümee bitte um 7:30» legte sie eine **zweite** Routine an, statt die vorhandene zu ändern; die Notiz zu Routinen sagt das jetzt, und der Moment besteht 3/3.
- Quedó pendiente o sin probar: ein echter Zug von Gari in Romy. Rückweg ohne Codeänderung: `ISABELLA_ROUTER=on` (alter Weg), `ISABELLA_DETAILS=legacy` (lange Blöcke).
- Riesgos o decisiones que necesitan a Gari: keine.
- PR: #88

---

### 2026-11-13 · Romy: Rückgängig statt Bestätigen, Motor spricht Deutsch, keine Wortlisten · Claude
- Qué cambió y por qué: Erste Veröffentlichung von Garis Auftrag «dass Isabella und Romy wie Claude funktionieren» (11.11.2026). Drei Dinge: (1) **Rückgängig statt Bestätigen** — eine eigene Aufgabe oder ein eigener Termin, um den das Mitglied in diesem Zug bittet (beliebig formuliert, auch ein «ja» auf Romys eigenen Vorschlag), wird sofort angelegt und bleibt 10 Minuten rückgängig zu machen; Titel, Tag und Uhrzeit dürfen aus einem Screenshot, aus dem Gespräch oder aus Romys Lesart kommen. Bisher musste alles wörtlich in der Nachricht stehen, deshalb brauchte «Trag diesen Termin ein» mit einem Screenshot weiterhin eine Karte. Eine Überschneidung blockiert nicht mehr: Romy sagt sie und man kann rückgängig machen. Ändern, Verschieben, Löschen, Serien- und Ganztagstermine bleiben bei der Karte. (2) **Der Motor schreibt seine festen Zeilen auf Deutsch** (`_shared/assistant-voice.mjs`): bisher schrieb er Spanisch und die App übersetzte am Bildschirm, sodass das gespeicherte Gespräch etwas anderes sagte als der Bildschirm. Die alte Übersetzungstabelle bleibt für bereits gespeicherte Zeilen und liefert denselben Wortlaut. (3) **Keine Wortlisten mehr in der App**: der Chat entscheidet nicht mehr anhand von Verben («agrega», «erstelle»), wohin eine Nachricht geht — alles geht an Romy selbst, mit allen ihren Werkzeugen.
- Archivos: Motor aus Window synchronisiert (`7d767ca`, 100 Engine-Dateien, neu `_shared/assistant-voice.mjs` und `_shared/isabella-tools.mjs`); `app/ai.js`, `app/turn-integrity.js` (synchronisiert), `app/app.js` (Berechtigungsfenster jetzt auf Deutsch und mit «Rückgängig» als Normalfall), `app/index.html` (`app.js?v=office52`, `ai.js?v=romy4`, `turn-integrity.js?v=romy4`), `tests/sql/office-direct-create-v03-acceptance.sql` (neu), `tests/sql/office-romy-phase1-fixture.sql` (fehlende Spalten von `isabella_tasks` und Tabelle `isabella_deleted_items` ergänzt), `tests/romy-engine-parity.test.mjs`, `.github/workflows/verify-romy-schema.yml`, `.github/workflows/verify.yml`.
- Base de datos: migración `20261113170000_office_direct_create_owner_request_v03.sql` — Wort für Wort dieselbe wie in Window; gleiche Funktionsnamen und Signaturen, nichts gelöscht, keine Zeile angefasst; neu `minds_direct_event_overlap_v01` (nur Lesen). Aplicada en Supabase: sí (von innen über `net.http_get` des Blobs auf main, SHA-256 geprüft, eingetragen in `supabase_migrations.schema_migrations`).
- Deploy de funciones: `isabella-chat isabella-dream isabella-heartbeat isabella-live-session isabella-presence isabella-routine-runner` über `deploy-functions.yml` mit `profile_set_in_dashboard=true`.
- Cómo se probó: `node --test tests/*.test.cjs tests/*.test.mjs` (282) und die vier Chromium-Tests lokal grün; die neue SQL-Abnahme läuft auf einer flüchtigen PostgreSQL-Instanz gegen das synthetische Schema **und** in `verify.yml` gegen die echten Migrationen: Screenshot-Fall angelegt, «ja» als Bitte akzeptiert, ein erfundener Satz und ein Zitat aus einem anderen Zug abgelehnt, Serie/Ganztag/Ändern/fremder Text/Hintergrund/Dauer/Zeitzone gesperrt, zweimal gesendet = ein Termin, Rückgängig innerhalb von 10 Minuten und danach nicht mehr, «review» weiter respektiert, kein Zugriff auf fremde Entscheidungen oder Kalender. In Window ist dieselbe Änderung seit heute live (PR #328).
- Quedó pendiente o sin probar: ein echter Zug von Gari in Romy mit einem Screenshot (bisher nur automatisiert). Zweite Veröffentlichung (kein Router-Modell vor Isabella, kurze Notizen statt der langen Blöcke) steht noch aus.
- Riesgos o decisiones que necesitan a Gari: keine. Wer lieber vorher bestätigt, stellt es in «Berechtigungen» um.
- PR: #87

---

### 2026-11-13 · Muster-Planner LPH 3 auf bestehende Office Planner-Oberfläche umgestellt · ChatGPT
- Qué cambió y por qué: Das bisherige separate `muster-planner.html/.js/.css`-Board mit eigenen Karten und Detaildialogen wurde auf ausdrücklichen Wunsch ersetzt. **Nur eine Planner-Oberfläche:** `app/work.js` rendert Muster und echte Projekte mit demselben `taskCard`, `work-bucket` und mobiler Listenansicht; `app/task-detail.js` ist in beiden Fällen der kanonische Aufgabendialog. Ehemalige Muster-URL leitet zu `/app/#section=work&muster=LPH3` weiter; Office → Terminpläne → Muster LPH3 öffnet direkt diese Ansicht. Altes redundantes Muster-JS/CSS gelöscht.
- Übernommene Merkmale: Header mit `Abgabe / Planungspaket · A2`, Zähler `9 / 9` (nur Muster), kurzer Beschreibung unter Bucket-Titel und optionaler `Terminplan Abgabe/PSP`-Referenz. Echte Buckets können Beschreibung und PSP im vorhandenen Bucket-Editor ergänzen/ändern. Der bestehende Aufgabendialog enthält nun zusätzlich optionale `Aufgabe/Kennung`, `Terminplan PSP`, `Prüfbares Arbeitsergebnis` und `Fachliche Einordnung` (Office-spezifisch); Speicherung im vorhandenen Task-`metadata.office_planner`, mit serialisiertem autosave zur Vermeidung verlorener paralleler Felder.
- Bestehende Funktionen **nicht ersetzt**: Verantwortliche, Teamstunden, Beginn, Fälligkeit, Status, Priorität, Labels, Notizen, Checklist, Anhänge, Links, Zeitreservierungen, Archiv, Löschen, Bucket-Reihenfolge/Archiv und abgeschlossene Aufgaben. Es wurde kein anderes Projekt mit Musterkarten befüllt.
- Muster: unverändert **7 mit LPH3-Terminen verknüpfte Abgabe-Buckets, 57 Aufgaben, 228 Checks, 14 Bemusterung-Aufgaben**. Neue Ansicht ist read-only: keine Datenbankzugriffe oder Writes an Tasks/Buckets/Terminplänen; native Dialogfelder und Aktionsbuttons deaktiviert, native Bearbeitungs-Events nicht registriert. Der alte lokale Behalten/Ändern/Review-Sonderdialog wurde mit der doppelten Oberfläche entfernt; fachliche Prüfung folgt über die tatsächlichen Karten, Änderungen am Template erst nach gemeinsamer Freigabe.
- Base de datos: additive Migration `20261113131000_office_planner_bucket_explanation_v1.sql` mit `minds_work_buckets.description text not null default ''` und `terminplan_ref text not null default ''` in Office-Supabase `ynzsbemisjvfgbqcqliq` **erfolgreich angewandt** und beide Spalten im Liveschema rückgelesen; bestehendes RLS ist aktiv und unverändert. Keine Schemaänderung für `isabella_tasks`; vorhandenes JSONB `metadata` genutzt.
- Qué se probó: PR #85 HEAD `85da6c4c199dc8b4bf5c70c26528989a28ce74bb` **4/4 PASS**: Terminplan-Audit/Node-Tests, Chromium realer nativer Work-Kartendarstellung und Task-Detail in Desktop/Mobil mit synthetischem auth/Supabase-Double (0 DB-Writes), isoliertes Office-Schema PostgreSQL und isolierter Romy Engine-Schema-Lauf. PR #85 in main squash-gemergt als `fea03ee0c75d0e2771209f9d3cd9b8fc6b15b3de`; Quelltext-Readback aus main geprüft.
- Riesgos/Pendientes: Browser-Visual-Acceptance der GitHub-Pages-CDN-Version mit echter Office-Anmeldung, sowie manuelle Prüfung der optionalen Feld-Autosaves in einem Testprojekt; letzteres nicht mit einem realen Bernried-Task durchgeführt. Kein automatisches Instanziieren der Musteraufgaben bei Projektanlage implementiert (bleibt abhängig von gemeinsamer Freigabe). Kein Terminplan/Bemusterung-Modell geändert.
- PR: #85 gemergt; Dokumentationsnachtrag separat.

### 2026-11-12 · LPH3 Muster-Planner v0.2.1 als read-only Review veröffentlicht · ChatGPT
- Qué cambió y por qué: Auf Basis des echten Muster-Terminplans LPH3 v1.2, der gemeinsamen Claude/TBA-Aufgabenforschung und zusätzlicher deutscher HOAI-Recherche ein **Muster-Planner** zum visuellen, gemeinsamen Review veröffentlicht. Keine automatische Projektinstanziierung.
- Abgabe-Logik: 7 **ausschließlich mit bestehenden Terminplan-Abgaben/Entscheidungspaketen verbundene Buckets A1–A7**, 57 TBA-Aufgaben, 228 Checklistenpunkte. Kein freier/transversaler Projektorganisations-Bucket; Startarbeit bei A1, Abschlussarbeit A7. Keine als TBA-Arbeit verkleideten Lieferungen von TWP/HLS/ELT/BRS oder Entscheidungen des Bauherrn.
- Bemusterung geprüft: Bestand **PSP 04.03/t030 „Qualitätsfestlegungen und kostenrelevante Bemusterung abstimmen“** (Muster: 04.–17.03.2027) und **PSP 04.04/M06/t031** (17.03.2027) bestätigt; Kostenbesprechung PSP 06.03/M08/t039 erst 19.04.2027. A5 ist daher ein legitimer verknüpfter Bucket mit 14 Aufgaben zur Recherche, Vergleichen, Musteranfragen, Übersichtplänen, Badgrundrissen/Ansichten, Treppen-, Fassadenprinzipplänen, Mustermappe, Bemusterungsprotokoll und kostenfähiger Qualitätsliste. Die 10 AT von t030 sind **keine** Abschätzung des internen Gesamtaufwands; Vorlauf ist noch zu planen. Vertragsabhängige Vertiefungen bleiben bedingt; keine pauschalen LPH5-Ausführungsdetails als LPH3 Pflicht.
- Oberfläche: `muster-planner.html` (über Office → Terminpläne → LPH3-Muster verlinkt), `muster-planner.css`, `muster-planner.js`; Aufgabenkarte mit Ergebnis, Rolle, Checklist, PSP und Review (Behalten/Ändern/Streichen/Bedingt/Notiz); Review nur im Browser gespeichert und JSON-Export möglich. Quelle `app/data/muster-planner-lph3-v0.2.json` versioniert und read-only.
- Normative Grundlage und Abgrenzung dokumentiert in `docs/LPH3-MUSTERPLANNER-BEMUSTERUNG-v01.md` mit HOAI Anlage 10, HOAI §2(11), Deutsches Architektenblatt, BauNetz Wissen. Templates/Muster bleiben fachlich unfreigegeben.
- Archivos: zusätzlich `app/office-projects.js`, `app/index.html` (Cache-Pin), `tests/office-lph3-musterplanner.test.cjs`.
- Base de datos / Deploy de funciones: **keine Änderungen** an Supabase, vorhandenen Planner-Buckets, isabella_tasks, office_terminplan_instances oder Vorlagen-Tabellen; keine Migration und keine Edge-Neuveröffentlichung.
- Cómo se probó: PR #83 nach Tests auf Head `c2560fb52c114be8c68518e2edd7d9ec8eaed042` mit **3/3 GitHub Checks PASS** (Terminplan-Audit inklusive 7 Buckets/57 Cards/228 Checks, reale PSP 04.03/M06, Chromium, isoliertes Office-Schema). Squash merge in main `178c7193f404e6a271ad01ff4baa6eb239f70a3c`; Main-Dateien und App-Link per GitHub-Readback vorhanden.
- Quedó pendiente o sin probar: öffentliche GitHub-Pages-Auslieferung und visuelle Interaktion im echten Browser mit den lokalen Review-Notizen; keine authentifizierte Annahme. Fachlicher Review pro Bucket, Prüfung der Vorbereitungsdauer Bemusterung und tatsächliche Aufgabeninstanziierung bleiben ausdrücklich offen.
- PR: #83 merged; diese Dokumentationsnachführung separat.

### 2026-11-12 · Terminplan „Übersicht“ als vierter Standard-Verbindungsmodus · ChatGPT
- Qué cambió y por qué: Der Gantt-Editor bietet nun **Aus / Übersicht (Default) / Auswahl / Alle**. „Übersicht“ zeigt maximal eine tatsächlich vorhandene, zeitlich am stärksten einschränkende Vorgängerbeziehung je Vorgang nach EA/AA/EE/AE, AT-Lag und Projekt-Arbeitskalender; bei Gleichstand sind PSP-übergreifende Übergaben, Vorgänger-Meilensteine und deterministische Kennung nachrangige Kriterien. Im vollständigen Muster LPH3 v1.2 reduziert sich die Anzeige von 96 auf 56 Kanten, in LPH5 v0.2 von 95 auf 44. Die Pflichtbeziehungen **bleiben alle in den gespeicherten Mustern**.
- Interaktion: Im Modus Übersicht ergänzt ein Klick auf einen Vorgang alle direkten Vorgänger (ocker) und Nachfolger (grün) des Vorgangs. Auswahl zeigt ausschließlich die direkten Kanten; Aus keine; Alle alle. Bei Suche/Collapse bleibt die Repräsentantenauswahl aus dem **vollständigen Plan** stabil, sie wird nicht anhand der gerade sichtbaren Teilmenge ausgetauscht. Diese Auswahl ist keine CPM- oder Kritischer-Pfad-Berechnung.
- Druck: Unabhängige PDF-Verbindungswahl bleibt ohne Pfeile (Standard) oder alle (technisch); unverändert.
- Preference: Unversionierte bisherige Auswahl-Standardeinstellung wird lokal auf Übersicht migriert. Gespeicherte Aus/Alle bleiben bestehen; danach werden explizite Nutzerwahlen als UI-Version 2 gespeichert. Kein Projekt-/Server-Write.
- Archivos: `terminplan-link-view.js`, `terminplan.html`, `terminplan-hilfe.html`, `tests/terminplan-link-view.test.cjs`, `tests/terminplan-uebersicht.test.cjs`, `tests/terminplan-editor-v02.test.cjs`.
- Base de datos: keine Migration und keine Veränderung der Office-Projektinstanzen. Kein Edge-Deploy.
- Cómo se probó: PR #81 HEAD `b1a3acef14faf4c5279778daa609b5c542b4c3b5` **3/3 CI grün** (Terminplan-Audit mit realen 96/56- und 95/44-Gates, Chromium, isoliertes Office-Schema). Merge in main: `fc08391fe2d930199a10f1cf57186d74346dfa7d`. Handbuch enthält Bedeutung und Grenzen aller vier Ansichten.
- Quedó pendiente o sin probar: authentifizierte visuelle GitHub-Pages-Abnahme mit scrollbaren Gruppen und direkter Auswahl im realen Browser; GitHub-Merge/CI allein bestätigt nicht den CDN-Live-Stand.
- Riesgos: Übersicht zeigt bewusste Repräsentanten, nicht sämtliche für das Erreichen einer Abgabe notwendigen Fachplanungsbeiträge. Bei kritischen Entscheidungen immer Auswahl oder Alle nutzen. Deadline-begrenzte Kritisch-Markierungen bleiben unverändert.
- PR: #81 gemergt; dieser Dokumentationsnachtrag separat.

### 2026-11-12 · Bugfix: Gantt-Auswahl in schreibgeschützten Mustern · ChatGPT
- Qué cambió y por qué: Aus Live-Screenshot und aktuellem Code nachgewiesen: CSS `body.read-only .bar, body.read-only .milestone {pointer-events:none!important}` blockierte den Klick auf LPH3-/LPH5-Muster, obwohl die JS-Auswahl schon vor dem Bearbeitungs-Guard lag. Daher erschien im Standardmodus „Verbindungen → Auswahl“ beim Klick auf die Balken kein Pfeil. Read-only-Balken und Meilensteine sind jetzt selektierbar; Sammelbalken, Dauerfeld und Resize-Handles bleiben nicht interaktiv. Drag/Resize bleibt über `canEdit` ausgeschlossen. Netz-/Kalenderdaten unverändert.
- Warum rote Rahmen: `terminplan-planning.css` setzt `.tp-computed-critical` mit roter Kontur für berechnete `totalFloatAT ≤ 0`. Die Anzeige „33 kritisch · 0 Deadline-Warnungen“ im bereitgestellten Muster bedeutet **nicht**, dass 33 Aufgaben verspätet oder fehlerhaft seien. Definitive Trennung zwischen rein projektendbestimmendem Weg und Deadline-bedingter Kritikalität fachlich noch ausstehend.
- Archivos: `terminplan.html`, `tests/terminplan-link-view.test.cjs`; reine CSS-/Interaktion-Regressionskorrektur.
- Base de datos / Deploy de funciones: keine Migration, keine Edge-Deploys, keine Terminplan-, Planner- oder Projektinstanz geändert.
- Cómo se probó: PR #79 Head `28ca83a619c0ce34c24664125b202dcf674c3f86`, **3/3** GitHub-Checks PASS (Terminplan-Audit, Chromium offline, Office-Schema PostgreSQL isoliert). Neuer Regressionstest schützt lesbaren Muster-Klick und Bearbeitungsverbot. PR #79 squash-merged in `main` als `c6943cf1e274097731f3026ad42d6d006a3d1f60`.
- Quedó pendiente o sin probar: Benutzerbestätigung in echtem authentifiziertem GitHub-Pages-Browser; das veröffentlichte CDN wurde nicht zusätzlich interaktiv getestet.
- Risiken: Kritisch-Indikator bleibt vorerst unverändert; keine implizite Interpretation der rot umrandeten Vorgänge als Störung.
- PR: #79 merged; Dokumentationsnachtrag separat.

### 2026-11-12 · Gantt-Verbindungen gezielt anzeigen und PDF standardmäßig ohne Pfeile · ChatGPT
- Qué cambió y por qué: Auf der gemeinsamen Terminplan-Oberfläche Gantt-Verbindungen auf **Aus / Auswahl / Alle** umgestellt; Default **Auswahl** ohne ausgewählten Vorgang = keine Pfeile. Klick auf Task/Meilenstein im Gantt (auch beim nur lesbaren Muster) oder auf PSP-Zeile zeigt nur direkte eingehende Vorgänger (ocker) und ausgehende Nachfolger (grün). Eingeklappte/weggefilterte Vorgänge erhalten keine irreführenden, ins Leere führenden Pfeile. Technischer Vollnetzmodus bleibt verfügbar.
- Drucken/PDF: Separater `PDF-Verbindungen`-Schalter, Standard **Ohne**, technische Option **Alle**. Die Druckwahl folgt absichtlich **nicht** automatisch dem Gantt-Modus. Projekt-DAG mit sämtlichen EA/AA/EE/AE-Beziehungen, CPM, Plan-Daten, JSON/CSV und Assistent bleiben unverändert. Nur der Browser speichert die Anzeigepräferenz in `tba_office_terminplan_ui_v1`; keine Projektinstanz wird aktualisiert.
- Archivos: `terminplan-link-view.js` (reiner Sichtbarkeitsfilter), `terminplan.html`, `terminplan-hilfe.html`, `tests/terminplan-link-view.test.cjs`, `tests/terminplan-editor-v02.test.cjs`, `.github/workflows/terminplan-audit.yml`.
- Base de datos: keine neue Migration, keine Schema- oder State-Änderung.
- Deploy de funciones: keine.
- Cómo se probó: PR #77 head `add3c5d63c3773d63d3b792bf561c9ca0a2f085b`: **3/3 GitHub-Checks PASS**, darunter Terminplan-Audit mit 96/95 unveränderten Kanten der LPH3/LPH5-Muster, read-only-Auswahl, Filter-/Druckmodus und Browser-JavaScript-Prüfung; Chromium und isoliertes Office-Schema ebenfalls grün. Merge in main: `a01c6e432ff439293ea9a56982a59cfa2608314a`.
- Quedó pendiente o sin probar: Authentifizierter visueller E2E in GitHub Pages (Modi im echten Projektplan prüfen, PDF-Vorschau beim Browser-Druck); externes Abrufen der GitHub-Pages-URLs war mit dem verfügbaren Webzugang nicht möglich. CI-Erfolg beweist nicht die CDN-Auslieferung.
- Risiken: Anzeigepräferenz ist geräte- und browserlokal; das ist beabsichtigt und nicht Teil von Team-/Projektfreigaben. Die technische PDF-Variante bleibt trotz voller Kantenmenge möglicherweise dicht; die normale Ausgabe ist bereinigt.
- PR: #77 gemergt; Dokumentationsnachtrag separat.

### 2026-11-11 · Terminplan-Assistent: deterministischer Was-wäre-wenn-Dialog live · ChatGPT
- Qué cambió y por qué: Bestehenden Gantt-Terminplan-Assistenten um typisierten, rein lesenden `simulate`-Intent ergänzt. Bei eindeutiger Aufgabe und 1–130 zusätzlichen AT prüft der lokale deterministische Netzplanrechner ein späteres Lieferende (gleicher Anfang) bzw. einen späteren Meilensteintermin; Nachfolger EA/AA/EE/AE, neues Vorgangsende, float nach bisheriger deadline-begrenzter Definition, neue Fristüberschreitungen und Kritisch-Indikator werden als **Simulation** erklärt. Keine zweite Assistenzoberfläche, kein Schreibvorschlag oder automatisches Speichern. Unbekannte, doppelte oder fehlerhafte Referenzen werden nicht geraten.
- Archivos: `terminplan-planning.js`, `terminplan-dialogue.js`, `terminplan.html`, `supabase/functions/office-terminplan-ai/core.mjs`, `tests/terminplan-assistant-whatif.test.mjs`, `docs/TERMINPLAN-ASSISTENT-v0.7.md`.
- PR/Release: PR #74 als `756dfb41a7e04979d437881e8d611130bba6d41c` nach erfolgreicher fokussierter Terminplan-Node-Suite in main gemergt; Office-Supabase-Edge Function `office-terminplan-ai` vollständig aus main erneut deployed, **aktive Version 10, verify_jwt=true**, readback von `core.mjs` stimmt mit main exakt überein.
- Base de datos: keine Schemanänderung, keine produktive Terminplan- oder Planner-Aufgabe geschrieben. Planner↔Abgabe-Verknüpfung bleibt ausschließlich Gegenstand der fachlichen Diskussion.
- Cómo se probó: `Verify Terminplan dependency audit` für genauen PR-HEAD PASS, inkl. read-only- und Meilenstein-Szenarien. `Verify Romy Office schema` **nicht bestanden**, weil GitHub-Runner beim Installieren von postgresql-client die Ubuntu-Paketserver wegen DNS nicht auflösen konnte (Exit 100); kein Schema-Testlauf erreicht, kein Codebefund. `Verify Romy chat in Chromium` beim Release noch im Setup; späteren Check separat ermitteln.
- Quedó pendiente o sin probar: echte authentifizierte Browserabnahme im GitHub-Pages-Terminplan mit deutscher und spanischer Hypothese sowie Ambiguitätsfall; kein gültiger E2E-Beleg aus dem Deployment allein. Eventuelle verbleibende Infrastruktur-CI prüfen und gegebenenfalls wiederholen.
- Riesgos: Kritisch-Marker verwendet derzeit weiterhin auch Deadline-Caps, nicht nur die reine Projektendkritikalität. Diese Definition ist ausdrücklich noch nicht fachlich entschieden. Die Simulation kennt nur explizit eingetragene Vorgänger und keine Mitarbeiterkapazitäten.
- PR: #74 gemergt; Nachtrag separat.
### 2026-11-11 · Muster LPH 5 v0.2 und Handbuch: Merge und Datenmigration verifiziert · ChatGPT
- Qué cambió y por qué: PR #72 mit fachlich erweiterter LPH5-Vorlage (8 PSP-Gruppen, 45 Vorgänge und 95 Mehrfachbeziehungen) in main als `49fa81b93b0ced3d035c3f6eba98ef27d96b4a5d` integriert. Die Kopie für neue Projektterminpläne umfasst standardmäßig 40 Vorgänge bis zum ersten koordinierten Ausgabemeilenstein M07; fünf spätere, von konkreten Vergabe-/Baudaten abhängige Aktivitäten werden nur nach explicit Opt-in übernommen. Die LPH5-Fachleitung des bestehenden Handbuchs enthält nun ein fünftes Diagramm; die Projektbibliothek verweist auf beide Phasen.
- Archivos: diese Nachführung `docs/BITACORA.md` und `docs/ESTADO.md`, Quelländerungen in PR #72. Separater Studienstand `docs/TERMINPLAN-PLANNER-INTEGRATION-v0.1.md` im Repo, ohne Integration in produktive Planner-Tabellen.
- Base de datos: additive Migration `20261111110000_office_lph5_template_v02.sql` auf TBA Office Supabase `ynzsbemisjvfgbqcqliq` mit apply_migration **erfolgreich**. Nachprüfung: LPH5 v0.2 aktiv 45/95; LPH5 v0.1 inaktiv und historisch erhalten; LPH3 v1.2 unverändert aktiv 57/96.
- Projektzustand: Vor und nach der Migration 1 Office-Terminplan-Instanz und gleiche schreibgeschützte Gesamtsignatur `1e60485eab19054eb2f87e3ad479f965`. Keine Bernried-Aufgaben, Buckets oder Terminplaninstanzen geändert.
- Cómo se probó: 4/4 CI-Workflows PASS auf exakt gemergtem PR-Head `3e307b47b49c44508bb4dd7adf2322cab17a50b7`; Testquellen für deterministisches Startdatum, Standard-/Optionalvarianten, 95 Abhängigkeiten, Handbuch, SQL-/Seed-Parität. DB nach Migration gelesen und unveränderte Projektinstanz geprüft.
- Quedó pendiente o sin probar: authentifizierte E2E-Anlage mit echter Browser-Interaktion; GitHub-Pages-/CDN-Auslieferung war via externe Leseschnittstelle nicht bestätigbar. Fachliche Richtdauern und BRS-/TWP-/TGA-Leistungsumfang bleiben vor konkreter Projektübernahme ausdrücklich abzustimmen.
- Risiken: Kritischer Pfad und Puffer sind nur bei konsistenter Netzlogik verlässlich; kein unbestätigter Ressourcenabgleich und keine automatisch verpflichtenden optionalen LPH5-Baunachläufe.
- PR: #72 merged; Dokumentationsnachtrag separat.

### 2026-11-11 · LPH5 Muster v0.2, Handbuch und Terminplan/Planner-Integrationsstudie · ChatGPT
- Qué cambió y por qué: LPH5-Referenz aus der 20-Vorgang-Vorlage v0.1 zu einem versionierten v0.2 mit 8 PSP-Gruppen (00–07), 45 Vorgängen/Meilensteinen und 95 expliziten EA/AA/EE-Mehrfachverknüpfungen erweitert. Für neue Projektpläne gilt M07 als erste koordinierte Ausgabe: die fünf spekulativen Nachlauf-Elemente aus PSP 07 sind default **nicht** Bestandteil der Kopie, können aber per bewusster Checkbox als 45er-Variante übernommen werden; der Muster enthält sie weiterhin als optionale Vorlagen. Schnittstellen ARC–TWP–HLS–ELT, Schlitz-/Durchbruchplanung, zwei Planläufe, interner Qualitätsschritt, Bauherrenprüfung (Richtwert 5 AT) und koordinierte Ausgabe (M07) sind getrennt dargestellt. BRS und Fortschreibung bei Vergabe/Ausführung als optionale, vor Nutzung ausdrücklich zu konkretisierende Mustervorgänge. Keine HOAI-Vorgabedauer oder pauschale Leistungsbeauftragung behauptet.
- Terminplan Assistent: Bereits bestehenden Gesprächs-/Vorschlags-/Readback-Workflow geprüft (office-terminplan-ai v0.6, terminplan-dialogue.js, Editor). Kein zusätzlicher Assistent und keine neue Simulation implementiert. Belastbarer Puffer-/Deadline-Was-wäre-wenn-Dialog bleibt spätere Integration mit vorhandener Konversation, nicht separate Oberfläche.
- Handbuch: Zweiter LPH5-Fachabschnitt in bestehendem `terminplan-hilfe.html`, fünfte schematische SVG-Grafik und primäre HOAI Anlage 10, 14, 15 als Quellen. Bibliothekslink aktualisiert.
- Studie: `docs/TERMINPLAN-PLANNER-INTEGRATION-v0.1.md` dokumentiert das aktuelle kanonische Work-Modell (`minds_work_buckets`, `isabella_tasks`, nicht die alten Office-Tabellen), die bestehenden Daten von Bernried als read-only Momentaufnahme und ein reversibles, erst zu prüfendes Milestone↔Task-Linkmodell mit virtueller Abgabe-Ansicht; kein Write in Planner.
- Archivos: `supabase/seed/terminplan-templates.json`, `supabase/migrations/20261111110000_office_lph5_template_v02.sql`, `terminplan-hilfe.html`, `app/office-projects.js`, `app/index.html`, `tests/office-lph5-v02.test.mjs`, Integrationsstudie, `docs/BITACORA.md`, `docs/ESTADO.md`.
- Base de datos: additive LPH5-v0.2-Vorlagenmigration vorbereitet; keine bestehenden `office_terminplan_instances` oder Planner-Tabellen geändert. Beim Schreiben dieses Branchprotokolls **noch nicht angewendet**.
- Deploy de funciones: keine.
- Cómo se probó: Strukturerzeugung überprüfte 45 Tasks, 95 Vorgänger, gültige UUID-freie Template-IDs, achsengerechte Arbeitstagsberechnung und getrenntes Ausgabedatum M07. Neue Tests für Graph, ursprüngliche LPH3-Unverändertheit, Startdatum, M07 vs optionalen Folgelauf, SQL-Seed-Parität und erweitertes Handbuch. PR/CI noch zu verifizieren.
- Quedó pendiente o sin probar: authentifizierte Musteranlage/Visualisierung in Pages, fachliche Dauerabstimmung bei wirklichem LPH5-Projekt, finale CI, Merge/Migration. Terminplan/Planner-Linkstudie enthält **keinen Integrationscode** und erfordert separaten Pilot.
- Risiken: Optionaler Nachlauf nach M07 verlängert den Mustergesamtzeitraum; sein Umfang ist nicht pauschal Teil eines jeden Projekts, muss bei Übernahme geprüft/gelöscht/terminiert werden. Die Vorlage setzt voraus, dass tatsächlich benötigte Fachplaner beauftragt sind.
- PR: in Vorbereitung.

### 2026-11-11 · Núcleo v5: Romy lee adjuntos como una persona · Claude
- Qué cambió y por qué: segundo paso de «menos reglas, más interpretación». Motor sincronizado desde minds `c5d2338` (minds #327): sección nueva en las instrucciones sobre fotos, capturas y documentos (sacar asunto, día, hora, personas y proyecto; resolver lo que una persona atenta resolvería; preguntar solo ante ambigüedad real; mirar un paso más allá) y nota de agenda alineada con la regla de fechas relajada. En Office las palabras propias de Romy se guardan con la tarjeta de propuesta (`metadata.assistant_prose`) y el chat las muestra antes de la línea fija; antes se perdían al reconstruirse el chat.
- Archivos: `app/app.js` (v=office51), `app/index.html`, `supabase/functions/_shared/isabella-core.mjs`, `supabase/functions/isabella-chat/index.ts`, manifiestos, pins de versión.
- Base de datos: ninguna.
- Deploy de funciones: `isabella-chat isabella-routine-runner isabella-live-session`.
- Cómo se probó: `node --test` 238/238 aquí; minds 1233/1233. Sin prueba con turno real.
- Quedó pendiente o sin probar: los bloques de detalle heredados del prompt (memoria, ajustes, continuidad, especialistas) siguen sin reescribir.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: este.

### 2026-11-11 · Menos reglas: el modelo interpreta las fechas · Claude
- Qué cambió y por qué: decisión de Gari: Romy e Isabella deben interpretar como un asistente normal; las comprobaciones duras se quedan solo donde algo se ejecuta sin que la persona lo vea. Motor sincronizado desde minds `2782327` (minds #326): una propuesta con tarjeta de revisión ya no necesita una cita literal de la fecha en el mensaje (foto, turno anterior o inferencia valen); siguen día válido, día de la semana y aritmética relativa; la creación directa sigue exigiendo la cita en el turno propio. Si una propuesta no se puede registrar, Romy lo explica con sus palabras (salvo que afirmen que el cambio está hecho).
- Archivos: `supabase/functions/isabella-chat/index.ts`, `supabase/functions/_shared/calendar-semantic-boundary.mjs`, manifiestos de sync.
- Base de datos: ninguna.
- Deploy de funciones: `isabella-chat`.
- Cómo se probó: `node --test` 238/238 aquí; minds 1232/1232 y `deno check`. No probado con un turno real.
- Quedó pendiente o sin probar: revisión del resto de reglas (memoria personal, instrucciones del prompt, rutas del cliente).
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: este.

### 2026-11-11 · Cita desde una foto · tarjetas y avisos en alemán · Claude
- Qué cambió y por qué: tras el arreglo del bucket, Romy ya leía la foto (y la foto se queda en el chat), pero la propuesta de cita se rechazaba con «No pude registrar una propuesta…». Causa: el motor exigía que la cita literal de la fecha estuviera en las palabras del propietario (`date_evidence_not_in_owner_turn`); con «agrega este Termin» + foto, la fecha solo está en la imagen. Cambio en el motor (minds #325, sincronizado aquí): con adjuntos en el turno la cita puede venir del adjunto; el servidor no puede verificarla, la base lo marca (`*_from_attachment`), siguen las comprobaciones de día de la semana y aritmética, y la creación directa sigue excluida con adjuntos (siempre tarjeta de revisión). Textos: tarjeta de propuesta y editores (tarea, cita, rutina, recordatorio), errores de confirmación, vista Work/Akte y Wissen, y las frases fijas que el motor escribe en español («Propuesta: evento…», «No pude registrar…») se muestran ahora en alemán.
- Archivos: `app/app.js` (v=office50), `app/work.js` (v=office43), `app/index.html`, motor sincronizado desde minds `72c1128` (`isabella-chat/index.ts`, `_shared/calendar-semantic-boundary.mjs`) y manifiestos, pins de versión en tests.
- Base de datos: ninguna.
- Deploy de funciones: `isabella-chat` (deploy-functions, con `profile_set_in_dashboard`).
- Cómo se probó: `node --test` 238/238 aquí; en minds 1232/1232 con prueba nueva del validador y `deno check`. No probado con una foto real.
- Quedó pendiente o sin probar: unas 250 cadenas en español en `app.js`, casi todas de paneles heredados de Window (Feed, Ideas, permisos, avisos, proactividad, habilidades, expectativas, Commitments); las frases libres que el motor genera en español fuera de las fijas.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: este.

### 2026-11-11 · Romy no recibía las fotos del chat · Claude
- Qué cambió y por qué: Gari le mandó a Romy una captura de un correo y Romy respondió que no veía ninguna imagen; además la foto desaparecía del chat. Causa: la app de Office subía los adjuntos al bucket del runtime anterior (`office-romy-uploads`) y el motor compartido los lee de `isabella-uploads` (comprobado en producción: 4 subidas recientes en el primero, 0 en el segundo). Ahora la app usa `isabella-uploads` con el motor nuevo (el runtime anterior conserva el suyo). La foto desaparecía porque el servidor guarda el turno del usuario sin la referencia al adjunto y el chat se reconstruye desde el servidor: la app añade ahora la referencia a los metadatos de su propio turno (permitido por la política `owner_turn_metadata`) y el chat la muestra al reconstruirse. Mensajes de error de adjuntos en alemán.
- Archivos: `app/app.js` (v=office49), `app/index.html`, `tests/office-romy-attachments.test.mjs`, pins de versión.
- Base de datos: ninguna.
- Deploy de funciones: ninguno.
- Cómo se probó: `node --test` 238/238; consulta de solo lectura en producción para confirmar la causa. No probado con una foto real desde el iPhone.
- Quedó pendiente o sin probar: las fotos ya enviadas quedaron en el bucket anterior y no se muestran en esos mensajes.
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: este.

### 2026-11-09 · Terminplan Netzplanfunktionen und Muster LPH 3 v1.2 publiziert · ChatGPT
- Qué cambió y por qué: PR #66 als Squash-Commit `6d0eff8dd8bbe22ac034a50fc0c20d0a659eff0c` nach vier erfolgreichen CI-Workflows zusammengeführt. Gemeinsame Planungsfunktionen für alle LPH3/LPH5- und bestehenden Projektpläne, bebilderte Anleitung `terminplan-hilfe.html`, versionierte Muster-Vorlage LPH3 v1.2.
- Archivos: in PR #66 erfasste Editor-, Test-, Muster- und Anleitungsdateien; dieser Nachtrag aktualisiert nur `docs/BITACORA.md` und `docs/ESTADO.md`.
- Base de datos: Migration `20261109131000_office_lph3_template_v12.sql` auf **TBA Office** `ynzsbemisjvfgbqcqliq` mit Supabase-Apply-Migration erfolgreich angewendet. LPH3 v1.2 aktiv, 57 Vorgänge, 96 Verknüpfungen; LPH3 v1.0 inaktiv aber erhalten; LPH5 v0.1 unverändert aktiv.
- Deploy de funciones: keiner; Browser-Code per Merge in GitHub Pages veröffentlicht. Die tatsächliche GitHub-Pages-Auslieferung und authentifizierte Bedienung im Browser wurden durch dieses SQL-/GitHub-Review nicht end-to-end verifiziert.
- Cómo se probó: vier GitHub CI-Workflows PASS am genau gemergten PR-HEAD `ee779de2c3607663329504770e23b30e95c99dca`; Supabase nach der Migration explizit gelesen. Es existiert weiterhin genau eine bestehende Projektterminplan-Instanz; ihre Revisionsnummer blieb 11 und der vor/nach der Migration gelesene JSONB-MD5 blieb `a9a97dfbe691863262d3e2f31dad7700` (nur diagnostischer Prüffingerabdruck).
- Quedó pendiente o sin probar: authentifizierte End-to-End-Bedienprüfung des Gantt-Editors (Baseline-Schreiben, Netzplanauswertung, CSV und Anleitung), visuelle Abnahme und GitHub-Pages-CDN-Zustellung. Keine automatische Ressourcenplanung.
- Riesgos o decisiones que necesitan a Gari: Basispläne sind versionierte Snapshots im Projekt-JSON, kein zusätzlich unveränderlicher Server-Audittrail. CPM nur bei konsistentem Netzplan; kein automatisches Re-Leveling; EA+0 ist bewusst eine tagesgenaue Office-Konvention.
- PR: #66 gemergt; diese Dokumentationsnachführung als eigener Nachtrag.

### 2026-11-09 · Terminplan gemeinsame Planungsfunktionen und zweiteilige Anleitung · ChatGPT
- Qué cambió y por qué: Die PSP-Kennziffern folgen ab jetzt der stabilen Reihenfolge in `state.tasks` innerhalb jeder Gruppe, statt Anfangsterminen oder dem gerade aktiven Suchfilter. Gantt, Druck und CSV verwenden denselben strukturellen PSP-Index.
- Qué cambió y por qué: Alle Terminpläne (neue LPH3/LPH5 sowie bereits bestehende Projektpläne) erhalten eine gemeinsame, reine Netzplan- und Auswertungsbibliothek. Mehrfach-Vorgänger EA/AA/EE/AE mit Lag, Zyklus- und Abhängigkeitsprüfung, tagesgenaue CPM-Auswertung mit Gesamt-/freiem Puffer, rechnerisch kritische Vorgänge und eine echte, nur auf ausdrückliche Freigabe anwendbare Nachfolger-Verschiebungsvorschau. Kalender-Ausnahmen gelten für Prüfung und Vorschau. Bei inkonsistentem Plan wird kein falscher kritischer Pfad ausgewiesen. Kein vollwertiges Ressourcen-Leveling oder Microsoft-Project-Autoscheduling behauptet.
- Solldaten: Bis zu 10 benannte Basisplan-Snapshots innerhalb des vorhandenen revisionierten JSON-States; Vergleich aktueller Plantermine gegenüber dem gewählten Snapshot in KT; separate manuell erfasste Ist-Anfang-/Ist-Ende-Felder. Basislinie im Gantt als gestrichelte Linie, Analysefenster mit Netzwerk-Puffern, Abweichungen und Pflichttermin-Warnungen. Alte Snapshots können über die UI nicht überschrieben werden; es ist keine separat unveränderliche DB-Tabelle.
- Fristen/Leistung: Neue weiche Deadline (nur Warnung, keine automatische Verschiebung), bisheriger geschützter Abgabetermin behält Bestätigungsregel. Geplanter Aufwand in Stunden wird unabhängig von der Dauer in Arbeitstagen erfasst; keine automatische Mitarbeiterauslastung, Kapazitätsbestätigung oder Personalverteilung. CSV-Export enthält nun Puffer, Zieltermine, Ist-Zeiten, Aufwand und Basisplanabweichungen; JSON enthält die unveränderte Gesamthistorie.
- Fachdokumentation: Neue `terminplan-hilfe.html` in Deutsch mit zwei Kapiteln (Werkzeug und fachliche LPH3-Planungslogik), 4 schematischen SVG-Abbildungen, PSP-Ablauf, Beauftragung, Fachplanung, Qualität, Kosten und Freigaben sowie offizieller HOAI-/Microsoft-Dokumentation. Link direkt in der Gantt-Werkzeugleiste.
- Archivos: `terminplan-planning.js`, `terminplan-features.js`, `terminplan-planning.css`, `terminplan.html`, `terminplan-engine.js`, `terminplan-hilfe.html`, `tests/terminplan-planning.test.cjs`, `docs/ESTADO.md`, `docs/BITACORA.md`. Der vorherige LPH3-v1.2-Entwurf und seine Migration verbleiben im selben Review-PR.
- Base de datos: keine neue Schema-Migration für die Funktionen; Basispläne und Zusatzfelder werden im vorhandenen `office_terminplan_instances.state` JSONB mit server_revision gespeichert. Die LPH3-Muster-Migration `20261109131000_office_lph3_template_v12.sql` war beim Schreiben dieser Notiz noch **nicht angewendet**.
- Deploy de funciones: keiner. Die Änderung betrifft Browser-Editor/Template-SQL, nicht den Romy-Function-Runtime.
- Cómo se probó: zusätzliche Node-Tests mit synthetischen, nicht-produktiven Plänen zu vier Abhängigkeitstypen, parallelen Vorgängern, Puffer/Deadline, Wochenendfrist, Baseline-/Ist-Abweichung, Vorschau, fehlenden/zyklischen Vorgängern, LPH3/LPH5 und syntaxgeprüftem Browser-UI. Vollständige GitHub-CI ist am finalen PR-HEAD zu prüfen.
- Quedó pendiente o sin probar: reale authentifizierte Browserabnahme für Baseline-Speicherung, Bearbeitung, Gantt-Overlay und CSV; Deploy-Gate und produktiver Schema-/Musterstatus nach Merge. Langfristig separat: Kapazitäts- und Ressourcenmodelle, automatisches Leveling, vollständiger Stunden-CPM und ein serverseitig besonders geschützter Baseline-Audittrail.
- Riesgos o decisiones que necesitan a Gari: Kein stilles Kaskadieren; vergangene Startdaten implizieren keinen Ist-Fortschritt. Fachliche Abnahme der Zeitrichtwerte erforderlich. Bestehende Projektpläne bleiben fachlich unverändert, alle bekommen aber die neuen UI-Werkzeuge.
- PR: #66.

### 2026-11-09 · Muster LPH 3 v1.2, Fachplaner-Gates und Kalender · ChatGPT
- Qué cambió y por qué: Vor dem Merge des ersten Entwurfs (#66) vollständige fachliche Prüfung des LPH-3-Terminplans vorgenommen. Der neue **Muster v1.2** enthält 10 PSP-Gruppen **00–09**, 57 Vorgänge/Meilensteine und **96** explizite, zyklusfrei geprüfte Verknüpfungen. Fachplanerbedarf, Angebote, Beauftragungsentscheidung und Beauftragungsmeilenstein sind eigene Vorgänge. Auftraggeberrückmeldungen 01.04/01.09 werden mit 5 AT geplant, ebenso Schlussprüfung, Korrekturreserve und abschließende Bauherrenprüfung; 15 AT dienen als Richtwert für Fachplanungsbeiträge/Kostenberechnung. Kostenentscheidung, Behördenabstimmung, vollständige Mehrfachvorgänger für Fachplaner- und Abschlussmeilensteine sowie vorläufige LPH-3-Freigabe sind ausdrücklich modelliert. BRS bleibt optional, wenn projektspezifisch nicht erforderlich. Provenance und Ist-Daten aus Referenzprojekt wurden nicht übernommen.
- Datumslogik: Das Planformular erlaubt einen **explizit** angegebenen bereits erfolgten Fachplanerauftrag (nur für LPH3). Dann entfallen ausschließlich die beiden noch ausstehenden Angebots-/Beauftragungsschritte; keine Aufgabe wird als tatsächlich erledigt behauptet. Der initiale Netzplan wird deterministisch nach Vorgängertyp EA/AA/EE/AE, Arbeitstagen und Sperrtagen geplant, ohne spätere manuelle Änderungen automatisch zu kaskadieren. Landesweite BY-Feiertage einschließlich beweglicher Feiertage werden berechnet; kommunale Sonderregelungen bleiben explizit zu ergänzen. Als vorläufige Erstplanung ist der Plan unabhängig vom echten Projektfortschritt.
- Archivos: `office-core.js`, `app/office-projects.js`, `app/index.html`, `index.html`, `supabase/seed/terminplan-templates.json`, `supabase/migrations/20261109131000_office_lph3_template_v12.sql`, `tests/office-core.test.mjs`, `docs/BITACORA.md`, `docs/ESTADO.md`. Die noch nicht ausgerollte v1.1-Migration wurde vor Review durch v1.2 ersetzt.
- Base de datos: Migration `20261109131000_office_lph3_template_v12.sql` — aplicada en Supabase: **nein**, noch nicht ausgeführt; alte Projektinstanzen werden nicht verändert. Nicht-destruktives Versions-Insert; ältere Muster bleiben referenzierbar, aber werden bei erfolgreicher Migration inaktiv.
- Deploy de funciones: keiner.
- Cómo se probó: strukturelle Netzgenerierung (57/96, Mehrfachvorgänger), Node/Terminplan-Audit CI für den überprüften Commit PASS; negative Tests zu ungültigem Feiertagsbeginn, zwei Beauftragungsvarianten und unveränderter Vorlage ergänzt. Weitere CI-Ergebnisse für den abschließenden SHA separat prüfen.
- Quedó pendiente o sin probar: produktive Datenbankmigration, authentifizierte End-to-End-Anlage in Office, manuelle Fachprüfung der Projekt-Richtdauern sowie visuelle Gantt-Kontrolle; kein automatischer kritischer Pfad, kein permanenter MS-Project-Autoscheduler.
- Riesgos o decisiones que necesitan a Gari: Die Zeiträume sind Richtwerte, keine HOAI-Fristen. Private Direktbeauftragung ist nicht mit öffentlicher Vergabe nach VgV gleichzusetzen. EA 0 erlaubt im bestehenden Office-Editor eine Übergabe am selben Kalendertag; das ist nicht in jeder Hinsicht identisch mit dem zeitbasierten Microsoft-Project-Verhalten. Nicht automatisch aus Projektfortschritt ableiten.
- PR: #66 (Draft; kein Merge, keine Migration).


### 2026-11-09 · Pantalla en blanco al abrir, botón Live y textos del chat · Claude
- Qué cambió y por qué: Gari vio la sección Heute en blanco al abrir la app (aparecía tras ir al chat y volver) y un botón «Live» que Isabella no tiene. Causa del blanco: al fusionar `app.js` con Window entró `$('#focusLiveLink').onclick=…`; Office no tenía ese enlace, la llamada fallaba en `bind()` y `init()` se cortaba antes de pintar la primera pantalla (pasaba con los dos runtimes). Arreglo: el enlace Live va ahora donde lo tiene Window (dentro del dictado, «Live sprechen»), con la opción «Antwort anhören» y el CSS de Window; la llamada está protegida si falta el elemento; se quitó el botón Live del compositor (`office-live-entry.js`). Además: con el motor nuevo, una respuesta informativa (ejecución durable) se quedaba en «Romy arbeitet noch…» hasta cambiar de pestaña porque Office no consultaba los trabajos durables cada 7 s; ahora sí, como Window. Textos del chat que seguían en español, en alemán (respuesta interrumpida, sin respuesta de texto, continuar respuesta, aviso sin conexión, cinco avisos de guardado).
- Archivos: `app/app.js` (v=office48), `app/shell.js` (v=office44), `app/index.html`, `app/office.css` (v=office41), `app/voice-output.css` (nuevo, copia de Window), `app/office-live-entry.js` (borrado), `tests/browser/office-app-boot.chromium.mjs` y `tests/browser/fixtures/fake-supabase.js` (nuevos), `.github/workflows/verify-romy-browser.yml` (también en PRs a main), pins de versión en tests.
- Base de datos: ninguna.
- Deploy de funciones: ninguno.
- Cómo se probó: la app entera arrancada en Chromium con un Supabase sintético: en el código publicado salía `TypeError … focusLiveLink` y la prueba nueva falla; con el arreglo, sin errores y Heute visible al abrir, con motor nuevo y con el runtime anterior. `node --test` 221/221.
- Quedó pendiente o sin probar: unas 80 cadenas en español en paneles avanzados heredados de Window (permisos, avisos, proactividad…); el historial anterior de Romy no se pasó al motor nuevo (sigue guardado).
- Riesgos o decisiones que necesitan a Gari: ninguno.
- PR: este.

### 2026-11-09 · Romy en el motor nuevo · responsables de tareas · Claude
- Qué cambió y por qué: Gari puso `ASSISTANT_PROFILE=office` en Supabase; desplegadas las 17 funciones del motor y `office-mcp`; el chat de Office vuelve a usar el motor por defecto (respaldo: `tba_office_chat_backend=legacy`). Además, asignar responsables desde la ficha de una tarea fallaba desde siempre porque `minds_work_set_task_assignees` (copiada de Window en `task-detail.js`/`task-team.js`) nunca se creó en Office: nueva función con el mismo contrato que Window (atómica, control de revisión, máx. 16, primera persona en `assignee_person_id`, sin perder días planificados), adaptada al equipo del proyecto (`office_project_members`, miembros activos) y con `security invoker` para que decida la RLS existente.
- Además: el primer latido de Romy en Office falló (`function public.minds_continuity_terms(text) does not exist`): la fase 1 no copió esa función auxiliar. Copiada tal cual de Window en `20261109001000_office_continuity_terms_v1.sql`. Revisión completa de las funciones de Office: era la única llamada a una función inexistente.
- Archivos: `app/index.html`, `supabase/migrations/20261109000000_office_task_assignees_rpc_v1.sql`, `tests/sql/office-task-assignees-acceptance.sql`, `.github/workflows/verify.yml`, `tests/office-app.test.mjs`, `docs/ESTADO.md`, `docs/BITACORA.md`.
- Base de datos: migraciones `20261109000000_office_task_assignees_rpc_v1.sql` y `20261109001000_office_continuity_terms_v1.sql` — aplicadas en Supabase: sí, tras el merge, desde la base con el archivo fijado al commit y SHA-256 comprobado (el token no tiene permiso de migraciones).
- Deploy de funciones: `isabella-chat isabella-chat-runner isabella-heartbeat isabella-routine-runner isabella-mission-runner isabella-capability-runner isabella-capability-runtime isabella-artifact isabella-artifact-intake isabella-dream isabella-presence isabella-delivery-runner isabella-live-session isabella-transcribe isabella-work-ingest-runner window-akte-pflege office-mcp` (deploy-functions, con `profile_set_in_dashboard`).
- Cómo se probó: `node --test` 221/221; prueba SQL nueva en Supabase local efímero (orden sin duplicados, revisión desfasada rechazada, persona fuera del equipo rechazada, vaciar, ajeno al equipo sin permiso); runners en producción responden 200 cada minuto.
- Quedó pendiente o sin probar: un turno real de Romy en el navegador y en el iPhone; voz Live con micrófono real.
- Riesgos o decisiones que necesitan a Gari: dar al token `secrets_write` y `database_migrations_write` (opcional).
- PR: este.

### 2026-11-08 · Romy = Isabella · revisión de las 6 fases y correcciones · Claude
- Qué cambió y por qué: revisión completa del trabajo de ChatGPT antes de publicarlo. Correcciones: (1) el motor compartido escribe con el JWT del miembro filas que la fase 1 dejó solo en lectura (memoria que aprende, seguimientos, uso, ejecuciones, artefactos, panel de skills/rutinas, decisiones propias de la Akte): nueva migración con permisos mínimos y una política por cada llamada real; siguen solo de servidor las filas de Romy, recibos, autoridad D1, claims, grants y secretos. (2) Los avisos de la app («Gespeichert.», recibos de confirmación) ahora quedan en la conversación por una función estrecha (`office_romy_append_notice`), marcados como aviso del sistema, nunca como Romy. (3) `app/app.js` de Office era una copia antigua: fusionado a tres vías con el de Window (Deshacer, avisos, recuperación) conservando lo de Office y todo el texto visible en alemán. (4) Romy usa el mismo contrato de relación que Isabella (decisión de Gari: iguales). (5) Clave de OpenAI con alternativa `TBA_OFFICE_OPENAI_API_KEY`. (6) Workflow manual `apply-migration.yml` como en Window. (7) Sin runner, una pregunta informativa (que el motor manda a ejecución durable) nunca recibía respuesta: nueva migración que programa chat-runner, rutinas, misiones, documentos generados y lectura de documentos con secretos aleatorios creados dentro de la base. (8) `deploy-functions.yml` fija `ASSISTANT_PROFILE=office` antes de cada deploy y acepta 4xx de los runners que validan su propio secreto.
- Archivos: `app/app.js`, `app/index.html` (app.js v=office47), motor sincronizado desde minds `68d8856` y manifiestos, `supabase/migrations/20261108220000_office_window_engine_owner_writes_v1.sql`, `supabase/migrations/20261108221000_office_romy_append_notice_v1.sql`, `tests/sql/office-romy-review-acceptance.sql`, `.github/workflows/verify-romy-schema.yml`, `.github/workflows/apply-migration.yml`, tests con textos alemanes.
- Base de datos: las 19 migraciones de las fases + estas 3 (`…220000`, `…221000`, `…222000`) — aplicadas en Supabase: **sí**, las 22 en orden el 08.11.2026. `apply-migration.yml` dio 403 (al token le falta `database_migrations_write`); se aplicaron desde la base con pg_net, cada archivo fijado al commit `20919b7` y con su SHA-256 comprobado, y quedaron en el historial de migraciones. Después: RLS en todas las tablas públicas, ningún aviso de seguridad de nivel ERROR.
- Deploy de funciones: Window, sí (26 funciones, 08.11.2026). Office, **no todavía**: el paso que fija `ASSISTANT_PROFILE=office` falló porque el token no tiene permiso de secretos; el workflow ahora no despliega funciones del motor sin ese perfil (o la confirmación `profile_set_in_dashboard`). Hasta entonces el chat usa por defecto el runtime probado de Romy (`office-assistant`).
- Cómo se probó: `node --test` 221/221, Chromium 7/7, `deno check` de todas las funciones del perfil Office, las 21 migraciones y las 5 pruebas de aceptación en PostgreSQL efímero (dos miembros ficticios, un externo; todo revertido). Comprobado contra producción, solo lectura: ninguna tabla, función o política nueva choca con lo existente; 0 archivos en `minds-work`.
- Quedó pendiente o sin probar: prueba real con el móvil (voz Live, micrófono en Safari); algunos paneles avanzados heredados de Window llaman RPC que Office no tiene (modelo operativo, expectativas, push, conocimiento con `minds_save_work_claim`) — ya fallaban antes; asignar responsables desde la ficha de tarea llama `minds_work_set_task_assignees`, que no existe en Office (fallo previo, no de estas fases). Docling necesita `DOCLING_SERVE_URL`/`DOCLING_SERVE_API_KEY` en los secretos de Office.
- Riesgos o decisiones que necesitan a Gari: ninguno nuevo; nada destructivo.
- PR: cadena Romy #56–#62.

### 2026-11-08 · Romy = Isabella · Phase 6 · Live und MCP · ChatGPT
- Änderung und Zweck: Romy Live als separate deutsche WebRTC-Oberfläche, dieselben gepinnten Window-Clientmodule, individuelle Office-JWT-Prüfung; neue read-only Projektakte/Themenblatt/Quellen-/Diagnose-Werkzeuge mit OAuth und expliziter Projektmitgliedschaft. Diktiermikrofon bleibt unverändert.
- Dateien: `app/live/*`, `app/office-live-entry.js`, `app/index.html`, gemeinsame Engine und Sync-Manifeste, `supabase/functions/office-mcp/index.ts`, `office-akte.mjs`, Tests unter `tests/browser/` und `tests/office-romy-phase6-mcp.test.mjs`, `AGENTS.md`, `docs/ESTADO.md`, `docs/BITACORA.md`.
- Datenbank: keine neue Phase-6-Migration — in Supabase angewendet: **nein**.
- Deploy: keiner; später nach Review `isabella-live-session` und `office-mcp` gemäß Office-Konfiguration.
- Prüfung: Chromium mit synthetischen WebRTC-, Audio- und OAuth-Doubles; nur Owner-Transkript wird gespeichert, Agenten-Sprachausgaben nicht, kanonische Aktionen benötigen Bestätigung; OAuth-Projektakte nur im berechtigten Team. Office Engine/Chromium/PG17 und minds-Regressionen erfolgreich am verifizierten Code-Stand; finaler PR-HEAD in CI erneut prüfen.
- Ausstehend: reale Sprachqualität, Mikrofonberechtigungen auf iPhone/Safari, echte OAuth-Anmeldung und Provider-Integration; keine Produktions-E2E-Behauptung.
- Risiko/Entscheidung: keine original persönliche Isabella-Stimme in Office, kein Office-Mobile-Push, keine Akten-Schreibrechte über MCP. Kein Secret-Wert im Repository.
- PR: Phase 6 (apilado sobre Phase 5), ohne Merge, Migration oder Deploy.


### 2026-11-08 · Romy = Isabella · Phase 5 · Projektakte und Docling · ChatGPT
- Was geändert wurde: eine gemeinsame Projektakte nur für Projektmitglieder; Quellenzitate und Versionen als Zulassungsbedingung, neue Inhalte ausschließlich als Vorschläge. Tägliches serverseitiges Projekt-Leasing verhindert doppelte Nachtläufe.
- Dateien: Engine `_shared/akte-pflege.mjs`, `_shared/office-akte-access.mjs`, `isabella-work-ingest-runner`, `window-akte-pflege`, Quellcode-Manifest, SQL-Migration, SQL- und Node-Tests, `.github/workflows/romy-akte-pflege.yml`, ESTADO und BITACORA.
- Datenbank: `20261108215000_office_romy_akte_maintenance_state_v1.sql` – in Supabase angewendet: **nein**.
- Deploy: keiner. Erst nach Review kommen `window-akte-pflege` und `isabella-work-ingest-runner` in Frage.
- Tests: zwei fiktive Projekte, RLS-Teamgrenze, Admin ohne Projektzuordnung, einmaliger Tages-Claim und source-first Projekt-Werkzeuge; CI-Status muss auf finalem Branch-HEAD bestätigt werden.
- Noch offen: vollständige produktive E2E-Ingesta von PDF, DOCX und XLSX mit Docling sowie die menschliche Bestätigung der Aktenvorschläge.
- Risiken und Entscheidung: bestehendes Mitglieds-UUID nur als technische Speicherung, niemals als menschliche Urheberschaft; `author_kind='system'`, ausschließlich vorgeschlagene Einträge.
- PR: Phase-5-Branches auf Phase 4, ungeprüft von Claude, nicht gemergt.

### 2026-11-08 · Romy = Isabella · Phase 4, persönliche Kontinuität · ChatGPT
- Änderung und Begründung: nächtliches Gedächtnis und proaktive Präsenz verwenden ausschließlich den aktiven Office-Kontoinhaber, mit eigenem Tagesbudget. Neuer persönlicher Speicher-/Präsenzdialog aus der gemeinsamen Window-Quelle; keine mobile Office-Push-Benachrichtigung.
- Dateien: `app/office-personal.js`, aktualisierte Engine-Module, `app/index.html`, Quellcode-Manifeste, SQL-Migration und isolierte Tests, sowie diese Dokumentation.
- Datenbank: `20261108214000_office_romy_owner_forget_v1.sql` vorbereitet — in Supabase angewendet: **nein**.
- Funktionen: keine deployed; später `isabella-heartbeat`, `isabella-dream`, `isabella-presence`, `isabella-routine-runner` nur mit geprüftem Office-Profil.
- Tests: Testpersonen und Projektbezeichnungen sind erfunden; Node/Deno, SQL A/B in transaktionaler Einweg-Datenbank und Offline-Chromium. CI-Ergebnis ist vor dem Merge anhand des finalen HEAD zu bestätigen.
- Noch offen: echte Anmeldesitzung und End-to-End-Überprüfung der Erinnerung, Besuch im Browser und Abnahme durch Claude.
- Risiko / gewählte Option: Vergessen invalidiert persönliche Erinnerungen mit Provenienz statt destruktiver Löschung; ältere Chat-Historie bleibt unangetastet.
- PR: Phase-4-Branch auf Phase 3, nicht gemergt.

### 2026-11-08 · Romy = Isabella · fase 3: chat común y Chromium · ChatGPT
- Qué cambió y por qué: el chat de Office usa el cliente de Window y respuestas canónicas del motor Office, sin mezclar identidades. El chat heredado queda accesible únicamente mediante elección manual.
- Archivos: `app/office-engine-chat.js`, `app/index.html`, `app/ai.js` y otros cinco módulos compartidos, `docs/sync-window-app-manifest.json`, `tests/office-app.test.mjs`, `tests/browser/romy-chat.chromium.mjs`, workflow de Chromium y documentación.
- Base de datos: ninguna migración nueva en fase 3 — aplicada en Supabase: no.
- Deploy de funciones: ninguno. El backend nuevo no está activado en producción.
- Cómo se probó: CI de Node/Edge Deno y tests aislados de Chromium para streaming, propuestas, recibos y aislamiento entre dos cuentas ficticias. E2E con sesión real pendiente.
- Quedó pendiente o sin probar: enlace de voz real, revisión del chat integrado en Safari, verificación de Deshacer con Office desplegado y sincronización de historial anterior (deliberadamente no automática).
- Riesgos y preguntas: se conserva `office-assistant` como respaldo elegible, sin fallbacks silenciosos ni importación de su historial.
- PR: apilado sobre #58, todavía sin fusionar.

### 2026-11-08 · Romy = Isabella · fase 2, motor sincronizado sin activar · ChatGPT
- Qué cambió y por qué: se copiaron desde minds `30451152a0a5` los 95 archivos del motor habilitado, todos verificados por SHA; se añadió sincronización reproducible y workflow que solo abre PR, perfil Office del motor y adaptador team-scoped de Terminpläne.
- Archivos: `supabase/functions/_shared`, 20 Edge Functions de `supabase/functions`, `supabase/config.toml`, `scripts/sync-window.mjs`, `.github/workflows/sync-window-engine.yml`, `verify-romy-engine.yml`, tests, y manifiesto `docs/sync-window-engine-manifest.json`.
- Base de datos: `20261108213000_office_window_direct_create_default_v1.sql` D1, con opt-out `review` preservado — aplicada en Supabase: no.
- Deploy de funciones: ninguno. Se conservará `office-assistant` hasta aceptación.
- Cómo se probó: 95 hashes de blob iguales; CI Offline Node 176/176; Deno check de 20 funciones; PG17 efímero con D1 y pruebas de aislamiento de dos personas.
- Quedó pendiente o sin probar: Origin/OAuth/credenciales de runner, integración PWA común de chat y voz, rutinas, Proyectoakte y aceptación E2E. Los endpoints sin adaptaciones no se activan.
- Riesgos o decisiones que necesitan revisión: Office no tendrá push iPhone; D1 sí, D2 no; las modificaciones de Terminplan deben seguir propuesta + confirmación.
- PR: rama `romy-isabella/phase-2-engine-sync` apilada en fase 1, pendiente de revisión.

### 2026-11-08 · Romy = Isabella · fase 1 · aceptación estructural con RPC · ChatGPT
- Qué cambió y por qué: se completó la compatibilidad estructural del motor con 90 tablas y RPCs auditadas; se activó RLS en todas las nuevas tablas y se verificaron denegaciones de acceso entre miembros/proyectos. Se añadió el contrato de rutinas/Watch con ejecución exclusivamente de worker y sin VAPID de Office.
- Archivos: 16 migraciones `2026110820…`–`20261108212700`, workflows `.github/workflows/verify.yml` y `verify-romy-schema.yml`, pruebas SQL sintéticas, `docs/ESTADO.md` y este registro.
- Base de datos: nuevas migraciones no destructivas — aplicada en Supabase: **no**.
- Deploy de funciones: ninguno.
- Cómo se probó: PostgreSQL 17 efímero y Supabase local; verificaciones SQL de propietario, equipo, administrador no miembro, inserción falsificada y permisos de RPC; Node tests y `pg_dump --schema-only` sin contenido. CI verde en los SHA previos; el SHA final debe verificarse antes de iniciar fase 2.
- Quedó pendiente o sin probar: acceso de una persona real, herramientas del motor desplegadas, rendimiento, uso real de la Projektakte y cualquier integración de voz.
- Riesgos o decisiones que necesitan revisión: los dominios de Window que no existen en Office quedan excluidos; `minds_store_vapid_pair_if_absent` no se copia; futuras migraciones de producción deben revisarse en orden por Claude.
- PR: Office #57 / minds #319, ambos apilados y sin fusionar.


### 2026-11-08 · Romy = Isabella · fase 1, propuesta de esquema (no aplicada) · ChatGPT
- Qué cambió y por qué: migraciones estructurales basadas exclusivamente en metadatos del esquema de Window; owner RLS personal y lectura por `office_project_members` en Projektakte; Storage privado y cron sin valores activos.
- Archivos: seis migraciones `20261108200000` a `20261108205000`, `tests/sql/office-romy-phase1-acceptance.sql`, `.github/workflows/verify.yml`, `docs/ESTADO.md`, `docs/BITACORA.md`.
- Base de datos: migraciones nuevas y no destructivas — aplicada en Supabase: no.
- Deploy de funciones: ninguno.
- Cómo se probó: se ha preparado prueba transaccional SQL ficticia sobre PostgreSQL efímero; pendiente resultado de CI y verificación de RPC del motor.
- Quedó pendiente o sin probar: aplicar todas las migraciones en CI, resolver posibles dependencias, revisar RPC/autoridad, Storage y aceptación antes de fase 2.
- Riesgos o decisiones que necesitan a Gari: las dependencias de Ideas/Lecturas/Thoughts de Window se excluyen por ausencia de esos dominios en Office. Opción prudente: documentar referencias externas omitidas sin crear tablas de contenido que no pertenezca a Office.
- PR: rama `romy-isabella/phase-1-office-schema`, apilada sobre fase 0. No fusionar ni desplegar.

### 2026-11-08 · Validación de fase 0 · ChatGPT
- Qué cambió y por qué: se comprobó el perfil de servidor de Office por usuario, el diccionario alemán compartido y el orden explícito de inicialización en la PWA. Una prueba de carga se corrigió para aceptar nombres de módulos con dígitos sin perder la aserción de dependencia.
- Archivos: app/assistant-i18n.js, app/index.html, tests/office-app.test.mjs, docs/ESTADO.md y docs/BITACORA.md; la implementación del perfil reside en el PR de fase 0 de minds.
- Base de datos: ninguna migración — aplicada en Supabase: no.
- Deploy de funciones: ninguno; office-assistant sigue siendo el respaldo actual.
- Cómo se probó: CI de Office y de minds correctas. En minds, 1211 tests aprobados y Deno check correcto, con `promptComponentSizes()` en fixture sintético.
- Quedó pendiente o sin probar: compatibilidad SQL y datos multiusuario de fase 1, sincronización, runtime, PWA y aceptación operativa de Office de fases 2–6.
- Riesgos o decisiones que necesitan a Gari: procesos proactivos de Office sin activar hasta confirmar aislamiento por miembro; sin push móvil para Office.
- PR: #56 (Office) y #318 (minds), sin fusionar.

### 2026-11-08 · Romy = Isabella · fase 0 (borrador, sin activación) · ChatGPT
- Qué cambió y por qué: se alinea la regla D1/D2 de AGENTS.md con el encargo del 08.11. Se documenta el estado de la preparación de perfil en el repositorio minds. La fase 0 no está aceptada ni activada.
- Archivos: AGENTS.md, docs/ESTADO.md, docs/BITACORA.md.
- Base de datos: ninguna migración — aplicada en Supabase: no.
- Deploy de funciones: ninguno; office-assistant sigue siendo el respaldo actual.
- Cómo se probó: lectura de AGENTS, ESTADO y las entradas recientes de BITACORA; CI Office 200/200 tests PASS, comprobación de scripts del navegador PASS. No hay todavía aceptación funcional completa de la fase.
- Quedó pendiente o sin probar: procesos nocturnos, localización integral del chat, prueba byte a byte de Window, CI de ambos repositorios y PRs de las fases 1–6.
- Riesgos o decisiones que necesitan a Gari: el runtime Office no se puede activar con prompts de background aún no adaptados; opción prudente: dejar esas rutas desconectadas hasta verificar aislamiento.
- PR: rama romy-isabella/phase-0-office-contract (borrador).

### 2026-11-08 · Romy: los turnos ligeros llevan menos · Claude
- **Qué cambió y por qué:**
  - En Window, un «¡Gracias!» costó ~370k caracteres porque se precargó un proyecto entero. Gari: «esto no puede pasar», también en Office.
  - Romy no precarga proyectos: sus mensajes cortos rondan los 13k tokens, sobre todo instrucciones y herramientas, que la caché reutiliza.
  - Aun así, un turno que el clasificador marca como `light` (sin adjuntos) ahora:
    - lleva solo los últimos 10 mensajes, en lugar de 24;
    - va sin el ARBEITSRADAR.
- **Archivos:** `supabase/functions/office-assistant/index.ts` (`LIGHT_HISTORY`), test en `tests/office-romy-like-isabella.test.mjs`.
- **Base de datos:** ninguna. **Deploy:** `office-assistant`.
- **Cómo se probó:** 197 tests en verde; `deno check` sin errores nuevos (100 heredados).
- **PR:** (este)

### 2026-11-08 · Romy como Isabella: sin silencios, avisos del sistema, streaming robusto, historial, radar · Claude
- **Qué cambió y por qué:**
  - Gari pidió pasar a Romy cinco puntos de Isabella (Window). Lo personal no se pasa.
    - **Sin silencios:** aviso honesto en la conversación si no hay respuesta y un reintento si llega vacía.
    - **Avisos de la app como línea de sistema.**
    - **Streaming que sobrevive a cerrar la app.**
    - **Historial como diálogo:** con hora local y los avisos marcados.
    - **Radar de Fristen y Threads con iniciativa.**
  - Además, dos fallos que Gari vio hoy en Isabella:
    - `list_tasks` no decía quién lleva cada tarea (ahora `responsable`).
    - Tras confirmar un vorschlag, el asistente no lo sabía. Ahora queda un «Bestätigt: …» en la conversación.
- **Archivos:**
  - `supabase/functions/office-assistant/romy-continuity.mjs` (nuevo), `index.ts`, `romy-tools.mjs`.
  - App:
    - `app/app.js` (office46): `isEventMessage` y la clase `is-event`;
    - `app/app.css` (v70);
    - `app/office-assistant.js` (office37): recarga tras revisar;
    - `app/work.js` (office42): líneas de sistema en los Threads.
  - Tests: `tests/office-romy-like-isabella.test.mjs` (nuevo), más los pins de versión y tres pins de estructura.
- **Base de datos:** ninguna. Las filas usan `office_assistant_messages`: rol `assistant`, `metadata.author:"system"` y, para los recibos, un `request_id` nuevo.
- **Deploy de funciones:** `office-assistant` (workflow «Deploy Supabase Edge Functions»).
- **Cómo se probó:**
  - 196 tests en verde.
  - `deno check` de `office-assistant`: 100 errores de tipos heredados (106 en `main`), ninguno nuevo.
- **Quedó pendiente o sin probar:** el comportamiento real del radar en el chat de Office (cuánto menciona y cuándo).
- **Riesgos o decisiones que necesitan a Gari:** ninguno. Lo personal de Isabella se quedó fuera, como decidió.
- **PR:** (este)

### 2026-11-07 · Romy y «mañana», sin Kategorie en Office, formulario completo al crear · Claude
- **Qué cambió y por qué (tres peticiones de Gari):**
  - **Romy para mañana:** a la pregunta «¿tengo algo pendiente para mañana?» contestó que nada, aunque «Test» (fällig 04.11) seguía abierta.
    - No era por el campo «Verantwortlich»: la tarea es suya porque la creó él.
    - La causa: para otro día que no fuera hoy, Romy buscaba solo lo que vencía exactamente ese día.
    - Ahora `list_tasks` acepta `day:"YYYY-MM-DD"`: todo lo que vence hasta ese día y sigue abierto (lo vencido marcado contra el hoy real) y las tareas de varios días en curso. La instrucción de Romy lo pide para mañana u otro día.
    - Lo mismo en el conector de Claude (`office-mcp`, `list_tasks` con `day`).
  - **Sin Kategorie en Office** (todo es trabajo). Se quitó:
    - del editor de tareas, del de Termine y de «Neu anlegen»;
    - de las filas de Heute;
    - del menú «Mehr» (Kategorien).
    - Las listas de Aufgaben van ahora por proyecto. Lo nuevo se guarda como «Arbeit», y al sincronizar lo que no tiene categoría también.
    - En Persönlich (Window) la categoría se queda: allí separa Casa, MINDS, Architectures, etc.
  - **«Neu anlegen» con todos los campos** (Office y Persönlich):
    - Una tarea abre directamente el editor completo con el día ya puesto.
    - Arriba hay un cambio «Aufgabe | Termin» que conserva lo escrito.
    - El Termin tiene ahora todos sus campos: Dauer y Notizen.
    - Al elegir un proyecto en una tarea nueva ya no se borran el título ni las fechas escritas.
    - Crear desde el editor completo usa una clave fija y lee de vuelta: un segundo toque o un reintento no duplica la tarea, como antes el formulario corto.
- **Archivos:**
  - Romy y conector: `supabase/functions/office-assistant/romy-tools.mjs`, `index.ts`, `supabase/functions/office-mcp/office-tools.mjs`, `index.ts`.
  - App: `app/app.js` (office45), `app/task-detail.js` (office3), `app/task-detail.css` (v2), `app/ahora.js` (office4), `app/sync.js` (office5), `app/shell.js` (office43).
  - Tests: `tests/office-day-and-forms.test.mjs` (nuevo) y pins.
  - Window: PR aparte con el mismo formulario completo.
- **Base de datos:** ninguna.
- **Deploy de funciones:** `office-assistant` y `office-mcp` (workflow «Deploy Supabase functions»).
- **Cómo se probó:** 188 tests en verde. En Chromium (Office y Window):
  - «+» abre el editor completo con la fecha, sin Kategorie en Office;
  - el proyecto conserva lo escrito;
  - Aufgabe ↔ Termin conserva título, fecha, proyecto y notas;
  - la tarea se crea con «Arbeit»;
  - el Termin se guarda con Dauer y Notizen;
  - las listas van por proyecto y no hay «Kategorien» en el menú.
- **PR:** #53

### 2026-11-07 · Terminpläne dentro de la app sin segundo login · Claude
- **Qué cambió y por qué:** Gari: en la app de Window, al abrir un Terminplan pedía login otra vez, volvía a la lista y al tocar el plan otra vez pedía login.
  - **Causa:** `terminplan.html` creaba su propio cliente con la sesión guardada en el navegador. Dentro de la app esa sesión no existe (la app la presta por el puente y `./app/` borra la guardada), así que el plan mandaba a la página raíz y su login.
  - **Arreglo:** `terminplan.html` carga `shared/supabase-client.js` y usa `window.MINDS_SUPABASE`: dentro de la app, la sesión de la app; en el navegador, la de siempre.
    - Sin sesión en la app: login nativo (`session.signIn`). En el navegador: la página raíz, como antes.
    - Startpasswort pendiente en la app: aviso de cambiarlo en el navegador. Sin `id`: vuelve a `./app/#section=plans`.
  - **Mismo fallo en «Mitglieder» y «Passwort ändern»** (menú «Mehr», van a la página raíz): la página raíz también usa el cliente compartido.
    - Sin sesión en la app: vuelve a `./app/` y pide el login de la app.
    - «Abmelden» ahí cierra la sesión de la app.
  - El cliente del puente gana `auth.updateUser` (solo contraseña, `PUT /auth/v1/user` con el token prestado).
- **Archivos:** `terminplan.html`, `index.html`, `app.js` (v6), `shared/supabase-client.js` (v=office3 en `app/index.html`, `terminplan.html`, `index.html`), `tests/office-terminplan-in-app.test.mjs` (nuevo), pins en `tests/office-app`, `office-core`, `office-navigation-parity`, `office-window-app`.
- **Base de datos:** ninguna.
- **Deploy de funciones:** ninguno.
- **Cómo se probó:** 183 tests en verde.
  - En Chromium con el puente simulado:
    - plan abierto con la sesión de la app, sin navegar fuera y sin errores;
    - sin sesión en la app → login nativo y se queda en el plan;
    - en el navegador sin sesión → página raíz;
    - `#password` en la app → `PUT /auth/v1/user` con el token prestado y vuelta a `./app/`;
    - `#members` en la app → `office-admin` con el token prestado.
- **Quedó pendiente o sin probar:** probarlo en el iPhone real (no hace falta un build nuevo: la app ya confía en todo el sitio de Office).
- **PR:** #52

### 2026-11-07 · El Kalender es el calendario de tus proyectos · Claude
- **Qué cambió y por qué:** decisión de Gari: el calendario es el de los proyectos, no el de la persona.
  - **Kalender:** de cada proyecto en cuyo equipo estás, todas las tareas con fecha (las haya creado quien sea), todas las Fristen de sus Terminpläne y los Termine con proyecto. Además, tus tareas personales y tus Termine.
  - **Iniciales visibles** (fondo oscuro, no tenue) en las tareas y Termine de colegas: las de la persona responsable o, si no hay, las de quien lo creó.
  - **Filtro «Nur meine»** en la barra del calendario.
  - Los Termine de colegas se pueden ver, pero no cambiar: al tocarlos se abre un aviso de solo lectura y no se pueden arrastrar.
  - **Heute sigue siendo tuyo:** solo lo que creaste o tienes asignado, y tus Termine.
  - **Fristen** en Heute y Kalender: solo las de tus proyectos (antes salían las de todos).
  - Proyectos en los que no estás: nada en tu calendario; en Work se siguen pudiendo abrir.
- **Corrección de paso:** al sincronizar, solo se suben en bloque las filas propias. Al editar una tarea de un colega, se conserva su categoría (antes se le ponía la tuya); el autor ya lo protegía un trigger.
- **Archivos:**
  - `app/{app.js,sync.js,ahora.js,office-fristen.js,calendar-plan.js,minds-calendar-shell.css,index.html}`;
  - `supabase/migrations/20261107163056_office_project_calendar_v1.sql`;
  - `tests/office-project-calendar.test.mjs` y versiones en tests.
- **Base de datos:** migración `20261107163056_office_project_calendar_v1`, **aplicada**. Es una política nueva de lectura en `isabella_events` para el equipo de los Termine con proyecto; no se quitó ninguna.
  - Probada antes en una transacción revertida: el equipo ve el Termin del proyecto (1), no ve el privado (0), no puede editarlo (0), y alguien de fuera del equipo no lo ve (0).
- **Cómo se probó:**
  - 180/180 pruebas.
  - Recorrido en Chromium con dos colegas simulados (Yvonne y Antonia):
    - en Woche y Tag se ven sus tareas y su Jour fixe con iniciales YB y AK;
    - salen las Fristen de Bernried y no las de Schwarz;
    - «Nur meine» deja solo lo propio;
    - Heute no incluye lo de los colegas;
    - el Termin de Yvonne abre el aviso de solo lectura;
    - solo se suben filas propias.
- **Quedó pendiente:** nada.
- **Riesgos o decisiones que necesitan a Gari:** ninguno.
- **PR:** #51

### 2026-11-07 · Threads privados en Work (paso 4, parte 2) · Claude
- **Qué cambió y por qué:** decisión de Gari: en Office, los Threads son privados, como en Window.
  - Un Thread es una conversación con Romy ligada a un proyecto, y solo la ve quien la abre.
  - Romy recibe en cada turno de qué proyecto y Thread se trata (nota de desarrollador desde el servidor) y puede usar las tareas, los archivos y los Terminpläne de ese proyecto.
  - Los Threads no aparecen en la lista de chats de Romy.
  - Los vorschläge de Romy (tarea, Termin, recuerdo) se confirman o descartan dentro del Thread.
- **Archivos:**
  - `supabase/migrations/20261107130516_office_work_threads_v1.sql`;
  - `supabase/functions/office-assistant/index.ts` (`threadNote`);
  - `app/{work.js,shell.js,office-assistant.js,index.html}`;
  - `tests/office-threads.test.mjs` y versiones en tests.
- **Base de datos:** migración `20261107130516_office_work_threads_v1`, **aplicada** con el MCP de Supabase.
  - Crea la tabla `minds_work_threads`, con RLS solo para su dueño; ningún admin la lee.
  - Añade la columna `office_assistant_conversations.work_thread`.
  - Crea tres RPC como invocador (crear la conversación, renombrar, archivar).
  - Antes se ensayó en una transacción revertida: misma conversación al repetir, nombre duplicado rechazado, se renombra también la conversación, y se puede reusar el nombre después de archivar.
- **Deploy de funciones:** `office-assistant`, con el workflow después del merge.
- **Cómo se probó:**
  - 176/176 pruebas.
  - Recorrido en Chromium con Supabase y Romy simulados: crear el Thread, abrirlo, preguntar, ver la respuesta en streaming y el vorschlag con Bestätigen/Verwerfen.
  - Romy recibió el `conversation_id` del Thread y no hubo errores de página.
- **Quedó pendiente:** que Gari lo pruebe de verdad. Las Akten (Themenblatt) siguen para después.
- **Riesgos o decisiones que necesitan a Gari:** ninguno.
- **PR:** #50

### 2026-11-07 · Conector de Claude para Office (paso 4, parte 1) · Claude
- **Qué cambió y por qué:** decisiones de Gari del 07.11: Office recibe el conector de Claude como Window, y puede leer todo, documentos incluidos; los Threads serán privados, como en Window (llegan en la parte 2).
  - Nueva función `office-mcp`: servidor MCP remoto con OAuth 2.1 de Supabase.
    - Herramientas: overview, proyectos, contexto de proyecto, Fristen, búsqueda de documentos, lectura de PDF/Word/Excel/texto, tareas (leer, crear, cambiar) y calendario propio.
    - Corre con el JWT de la persona y bajo la RLS de la oficina; solo entran miembros activos.
  - Nueva página `oauth-consent.html`, en alemán, con correo y contraseña de la oficina.
  - Guía: `docs/OFFICE-CONNECTOR.md`.
- **Archivos:** `supabase/functions/office-mcp/{index.ts,office-tools.mjs}`, `supabase/config.toml`, `oauth-consent.{html,js}`, `tests/office-mcp.test.mjs`, docs.
- **Base de datos:** ninguna.
- **Deploy de funciones:** `office-mcp` con el workflow después del merge.
- **Cómo se probó:**
  - 173/173 pruebas, con pruebas de comportamiento de las herramientas contra un cliente simulado;
  - `deno check` del servidor sin errores;
  - extracción de PDF, Word y Excel probada en Deno con archivos generados;
  - página de consentimiento en Chromium sin errores.
- **Quedó pendiente:** Gari tiene que activar el OAuth Server en el panel de Supabase (Authentication → OAuth Server, ruta `/oauth-consent.html`) y añadir el conector en Claude. Después: Threads privados en Work (parte 2).
- **Riesgos o decisiones que necesitan a Gari:** el conector entrega a Claude (Anthropic) el contenido de los documentos que se lean. Gari lo decidió así; conviene contárselo a Titus junto con el tema de datos de clientes.
- **PR:** #49

### 2026-11-07 · Kalender: eventos de día completo de Persönlich como pastillas · Claude
- **Qué cambió y por qué:** en la vista Tag, los eventos de día completo del otro calendario salían como texto suelto; ahora son pastillas rayadas, como el resto. Si solo hay eventos del otro calendario, ya no aparece "Keine Aufgaben".
- **Archivos:** `app/{app.js,minds-calendar-shell.css,index.html}` y versiones en los tests.
- **Base de datos / funciones:** ninguna.
- **Cómo se probó:** 167/167 pruebas y captura en Chromium con puente simulado.
- **PR:** #48

### 2026-11-07 · Kalender con los dos calendarios (paso 3) · Claude
- **Qué cambió y por qué:** decisión de Gari: dos calendarios, Persönlich y Office, y los dos se ven en cualquiera de las cuentas.
  - Dentro de la app de Window, el Kalender de Office muestra los eventos de Persönlich rayados en gris y solo para leer, en las vistas Monat, Woche y Tag.
  - La app los lee con su propia sesión de Window (mensaje `calendar.other`) y solo entrega título y horas.
  - Nunca entran en el estado de la página: no se guardan, no se sincronizan con la base de la oficina y Romy no los ve.
  - En el navegador no aparece nada de Persönlich.
  - Window hace lo mismo al revés: Tiempo muestra Office.
- **Archivos:** `app/{app.js,minds-calendar-shell.css,index.html}`, `tests/office-window-app.test.mjs` y versiones en tests.
- **Base de datos / funciones:** ninguna.
- **Cómo se probó:**
  - 167/167 pruebas.
  - En Chromium con un puente simulado, que devolvió tres eventos personales de prueba:
    - salen en Monat (puntos grises y agenda), Woche y Tag;
    - al tocarlos no se abre el editor;
    - no están en el estado ni en localStorage;
    - no hubo escrituras de eventos.
- **Quedó pendiente:** que Gari lo vea en el iPhone cuando salga la build de TestFlight con el paso 3.
- **Riesgos o decisiones que necesitan a Gari:** ninguno.
- **PR:** #47

### 2026-11-07 · Office lista para la app de Window (paso 1) · Claude
- **Qué cambió y por qué:** Gari quiere entrar a Office desde la app del iPhone de Window, cambiando de cuenta como en GitHub (Persönlich / Office). Este paso prepara la web de Office; el cambio de cuenta en la app va en el repo de Window.
  - `shared/supabase-client.js`: si la página corre dentro de la app (`window.webkit.messageHandlers.windowNative`), usa el mismo contrato v1 que Window.
    - Pide el access token a la app y no guarda sesión propia (borra `tba-office-auth-v2`).
    - El inicio y el cierre de sesión los hace la app.
    - En el navegador no cambia nada.
  - `app/sync.js` y `app/shell.js`: dentro de la app, sin sesión, se pide a la app que muestre su inicio de sesión, en lugar de ir a la página raíz; "Abmelden" cierra la sesión de la app.
  - Pestañas de Office en la app: Romy · Heute · Kalender · Work · Tools. Projekte y Terminplan-Muster se abren en Tools.
  - En el menú "•••" aparece "Zu Persönlich wechseln" si la app anuncia `account.switch`.
  - Tools tiene ahora su propio "•••", porque en la app no hay barra lateral.
- **Archivos:** `shared/supabase-client.js`, `app/{sync.js,shell.js,app.js,office.css,index.html}`, `tests/office-window-app.test.mjs` (nuevo) y referencias de versión en otros tests.
- **Base de datos / funciones:** ninguna.
- **Cómo se probó:**
  - 166/166 pruebas.
  - Recorrido en Chromium con un puente simulado y Supabase respondido localmente, en tres casos:
    - con sesión: modo app activo, sin barra propia, nada guardado en localStorage, las peticiones llevan el token de la app, sin errores de página;
    - sin sesión: pide `session.signIn` y no sale de la página;
    - navegador sin puente: va a la página raíz como antes.
- **Quedó pendiente:**
  - Los enlaces "Mitglieder" y "Passwort ändern" llevan a la página raíz, que dentro de la app pide su propio inicio de sesión: es una sesión aparte y funciona, pero no es la de la app.
  - Si una cuenta todavía tiene el Startpasswort, en la app se muestra un aviso para cambiarlo primero en el navegador.
- **Riesgos o decisiones que necesitan a Gari:** ninguno.
- **PR:** #46

### 2026-11-07 · Romy: "heute" incluye lo vencido · Claude
- **Qué cambió y por qué:** Gari preguntó a Romy "¿Tengo algo pendiente para hoy?" y le respondió que nada, aunque tenía abierta una tarea vencida el 04.11. `list_tasks` solo filtraba por fecha exacta.
  - Ahora acepta `range:"today"` y `range:"week"`, con la misma lógica que `listTasks` de Window: tareas abiertas que vencen ese día o antes, más las de varios días ya empezadas.
  - Cada tarea lleva `overdue`, `in_progress` y `mine` (creada por la persona o asignada a ella).
  - Las instrucciones de Romy piden nombrar lo vencido con su fecha.
- **Archivos:** `supabase/functions/office-assistant/{romy-tools.mjs,index.ts}`, `tests/office-review-1107.test.mjs`, docs.
- **Base de datos:** ninguna.
- **Deploy de funciones:** `office-assistant`, con el workflow, después del merge.
- **Cómo se probó:** 163/163 pruebas, incluida una de comportamiento con el caso del 07.11 (vencida, de hoy, de varios días, futura, hecha).
- **Quedó pendiente:** que Gari lo pruebe en Romy.
- **Riesgos o decisiones que necesitan a Gari:** ninguno.
- **PR:** #45

### 2026-11-07 · Token de deploy y Romy v14 desde GitHub · Claude
- **Qué cambió y por qué:** Gari creó el token para el workflow de deploy y no quiso esperar a tener acceso a la cuenta de la oficina.
  - El token sale de su cuenta de Supabase (gari).
  - Es **de proyecto**: solo TBA Office, solo Edge Functions en escritura y todo lo demás en None, así que no llega a Window.
  - Está guardado como `SUPABASE_ACCESS_TOKEN` en el entorno `supabase` del repo.
  - Con él se publicó `office-assistant` v14 desde `main`, con los archivos normales. Reemplaza la v13 con envoltorio.
- **Archivos:** solo docs.
- **Base de datos:** ninguna.
- **Deploy de funciones:** `office-assistant` v14, con el workflow `Deploy Supabase Edge Functions` (run 42368817570): pruebas en verde, 14 archivos subidos y 401 sin sesión.
- **Cómo se probó:** la versión 14 está activa, y con la clave anónima la función responde `{"error":"invalid_session"}`, lo que confirma que arrancó.
- **Quedó pendiente:**
  - aceptar la invitación de TBArchitekten (Developer) cuando Gari tenga su correo de la oficina; es opcional, como segundo acceso;
  - opcional: limitar el entorno `supabase` a la rama `main` (ahora está en "No restriction"; el workflow ya solo corre desde `main`).
- **Riesgos o decisiones que necesitan a Gari:** ninguno.
- **PR:** #44

### 2026-11-07 · Romy v13 publicada y permisos del equipo probados · Claude
- **Qué cambió y por qué:**
  - Se publicó `office-assistant` v13 con los cambios del PR #41: historial de 24 mensajes, hora fuera del prompt fijo, misiones ocultas y arreglo de `uuid()`.
  - Gari no pudo entrar a la cuenta de Supabase de la oficina para crear el token: falló el inicio de sesión con GitHub (TBArchitekten) y con el correo.
  - Un token de su cuenta personal también daría acceso a Window, así que no se usó.
- **Cómo se publicó:**
  - Con el conector de Supabase, que tiene acceso a la cuenta de la oficina.
  - El `index.ts` publicado es un envoltorio de una línea. Importa `supabase/functions/office-assistant/index.ts` desde raw.githubusercontent.com en el commit fijo `dfddc193c18b44e098dc5183c82a5acda3f53416`.
  - El paquete se arma al publicar; en ejecución no depende de GitHub.
  - El próximo deploy con el workflow lo reemplaza por los archivos normales.
- **Archivos:** solo docs (`docs/ESTADO.md` y `docs/BITACORA.md`).
- **Base de datos:** ninguna migración. Prueba de RLS con dos miembros simulados en una transacción revertida (`raise exception` al final):
  - el miembro del equipo cambia la tarea (1), se asigna (1), los buckets (2) y las carpetas (1);
  - el miembro activo fuera del equipo no cambia la tarea (0) ni los buckets (0), pero sí las carpetas (1), según la regla de Gari;
  - asignar a alguien de fuera del equipo lo rechaza la clave foránea.
- **Deploy de funciones:** `office-assistant` v13, con el conector de Supabase (Gari dio el OK).
- **Cómo se probó:**
  - los 14 archivos que sirve GitHub en ese commit son idénticos byte a byte a los del repo (`cmp`);
  - sin sesión, la pasarela responde 401;
  - con la clave anónima, la función arranca y responde `{"error":"invalid_session"}` con CORS de la página, lo que confirma que cargó todos los módulos.
- **Quedó pendiente:**
  - el token de la cuenta de la oficina, que necesita recuperar el acceso a esa cuenta;
  - probar Romy con una conversación real (Gari);
  - el presupuesto de Romy.
- **Riesgos o decisiones que necesitan a Gari:** ninguno nuevo.
- **PR:** #43

### 2026-11-07 · Un solo modelo de datos (el de Window) · Claude
- **Qué cambió y por qué:** Gari decidió unificar Office con el modelo de Window. Antes había dos sistemas de tareas, dos Desktops y dos equipos.
  - Work vuelve a ser el `work.js` de Window, sobre `isabella_tasks`, `minds_work_buckets`, `minds_work_task_assignees`, `minds_work_folders` y `minds_work_files`.
  - El único equipo es `office_project_members`, y el botón "Team" del Planner abre el diálogo de Projekte.
  - Se encontró y corrigió el fallo que rompía Work desde el PR #16: `$` en lugar de `$$` en la línea 93 de `work.js`. Muy probablemente por eso se cambió Work en el PR #37.
  - "+ Terminplan" abre el diálogo de Projekte sin salir de Work.
  - Estado vacío con enlace a Projekte.
  - Selector Büro oculto.
- **Archivos:**
  - `app/work.js`, `app/work-team.js`, `app/office-projects.js`, `app/index.html`;
  - borrados `app/office-work.js` y `app/office-window-work-surface.js`;
  - `supabase/migrations/20261107064831_office_unify_window_model_v1.sql`;
  - `tests/office-{app,desktop,37-acceptance,38-window-parity,review-1107}.test.mjs`;
  - docs.
- **Base de datos:** migración `20261107064831_office_unify_window_model_v1`, **aplicada** con el MCP de Supabase tras un ensayo en una transacción revertida. Hace tres cosas:
  1. Las claves foráneas de responsables apuntan a `office_project_members`: al salir del equipo, se borra el responsable.
  2. Crea `private.office_in_project_team` y la añade a la edición de tareas y buckets.
  3. Copia con los mismos ids los datos de las tablas solo de Office (2 buckets, 1 tarea, 1 carpeta) y marca esas tablas como obsoletas. **No se borró nada.**
- **Deploy de funciones:** ninguno nuevo. `office-assistant` sigue esperando el secreto del entorno `supabase`, como en el PR #41.
- **Cómo se probó:**
  - 162/162 pruebas;
  - recorrido simulado Romy → Work → Planner → Desktop → Romy → Work → Tools: una sola navegación, sin errores de página, y Panorama, Planner y Desktop se ven bien;
  - después de aplicar, se comprobaron las copias, las claves nuevas y que el cron de misiones sigue pausado.
- **Quedó pendiente o sin probar:**
  - la prueba de RLS con un segundo miembro simulado se corrió después (ver la entrada de arriba, PR #43);
  - la prueba real con un colega;
  - borrar las tablas obsoletas (necesita OK de Gari);
  - el presupuesto de Romy.
- **Riesgos o decisiones que necesitan a Gari:** ninguno nuevo. Hoy solo Gari es miembro activo, así que los permisos de equipo todavía no afectan a nadie más.
- **PR:** #42

### 2026-11-07 · Correcciones de la revisión · Claude
- **Qué cambió y por qué:** correcciones acordadas con Gari tras la revisión:
  - el historial de Romy se acota a 24 mensajes como en Window, y el prompt queda listo para la caché (la hora va en el turno);
  - misiones ocultas (flag y cron pausado);
  - RLS de `office_task_assignees` corregida;
  - `uuid()` que faltaba en las entradas de archivos de Romy;
  - migraciones renombradas a las versiones de Supabase y las de 20261028 movidas a `legacy-migrations`;
  - textos del chat y la voz de Romy en alemán;
  - workflow de deploy manual y `supabase/config.toml`.
- **Archivos:**
  - `supabase/functions/office-assistant/{index.ts,romy-tools.mjs,romy-capability-inputs.ts}`;
  - `supabase/migrations/*` (renombradas y 2 nuevas), `supabase/legacy-migrations/`, `supabase/config.toml`;
  - `.github/workflows/deploy-functions.yml`;
  - `app/{app.js,shell.js,dashboard.js,index.html}`;
  - `tests/*` (referencias y tests nuevos en `office-review-1107.test.mjs`);
  - docs.
- **Base de datos:** `20261107062242_office_task_assignees_project_check` y `20261107062251_office_romy_missions_paused`, ambas **aplicadas** con el MCP de Supabase. El arreglo de RLS se probó antes y después en una transacción revertida: antes se aceptaba una asignación de otro proyecto; después se rechaza.
- **Deploy de funciones:** **pendiente.** `office-assistant` debe desplegarse con el nuevo workflow cuando Gari añada `SUPABASE_ACCESS_TOKEN` al entorno `supabase` del repo. Mientras tanto sigue en producción la v12 (sin el límite de 24 mensajes y con las herramientas de misión visibles; el cron ya está pausado).
- **Cómo se probó:** 165/165 pruebas; comprobador de tipos de TypeScript sin nombres indefinidos.
- **Quedó pendiente:** la unificación del modelo de datos (Gari decide tras conocer qué pasa con Tools); la regla de permisos de archivos de proyecto (todos o el equipo); el presupuesto de Romy.
- **PR:** #41

### 2026-11-07 · Revisión de PR #16–#39 y decisiones de Gari · Claude
- **Qué cambió y por qué:** Gari pidió revisar a fondo lo hecho con ChatGPT del 04 al 05.11. Se revisaron:
  - el código y las migraciones;
  - las políticas RLS y de Storage en vivo;
  - las funciones Edge, el cron y los advisors;
  - las pruebas y la CI;
  - un recorrido simulado de la app.

  Además se anotaron las decisiones de Gari del 07.11: Window con dos cuentas (Persönlich/Office), Kalender con dos calendarios, Threads y conector de Claude para Office, Akten más adelante, y Bernried y Schwarz se quedan en Window.
- **Archivos:** `docs/ESTADO.md` (sección "Revisión de Claude · 07.11.2026" y corrección de la §4) y `docs/BITACORA.md`.
- **Base de datos / deploy:** ninguno. Solo consultas de lectura.
- **Cómo se probó:** 159/159 pruebas, CI de `main` en verde, Security Advisor sin hallazgos, recorrido simulado sin errores de página.
- **Hallazgos principales:**
  - dos sistemas de tareas (Planner `office_tasks` frente a Heute, Kalender y Romy en `isabella_tasks`);
  - dos Desktops (Romy lee `minds_work_files`, que está vacía);
  - dos tablas de equipo;
  - una sombra de nombre en la RLS de `office_task_assignees`;
  - el costo de Romy (historial completo en cada turno, sin presupuesto);
  - misiones sin datos;
  - los PR #37–#39 sin documentar;
  - timestamps de migración duplicados.
- **Riesgos o decisiones que necesitan a Gari:** elegir un solo modelo de datos (opción A recomendada, ver ESTADO); presupuesto mensual de Romy; qué hacer con las misiones.
- **PR:** #40

### 2026-11-05 · Publicación de PR #35 y verificación de Pages · ChatGPT
- Cambio: PR #35 «Office: Projekte unificados, Terminplan Terra/PDF y Romy con memoria + misiones» fusionado por squash merge en `main`, SHA `369dab63038cb49fabd7523ddc295472492e15e3`.
- GitHub Actions: suite de «Verify Terminplan dependency audit» de `main` aprobada y «pages build and deployment» con build, report-build-status y deploy concluidos en verde.
- Supabase TBA Office: `office-assistant` v12 JWT, `office-terminplan-ai` v5 JWT, `office-romy-mission-runner` v2 con secreto privado. pgvector y misiones aplicadas. Un ciclo real del cron responde HTTP 200 (`ok:true`, 0 trabajos reclamados).
- Corrección final: validación UUID de Romy ahora reconoce los cinco grupos del identificador; test de regresión incluido en el PR.
- Estado de aceptación: frontend y backend publicados, pero no se ha realizado prueba E2E autenticada con empleado real, archivo de Bernried, dos empleados, salida XLSX/PPTX ni un ciclo multidiario completo de misión. Tampoco existe todavía paridad completa de Workspace/Expectation/Attention Economy entre Romy y Window. Estos límites no se deben presentar como completados.
- Riesgos: la base de datos es la fuente de verdad; mantener RLS, confirmación humana y segregación TBA/Window. Al iniciar la revisión conjunta, usar archivo de prueba no confidencial y contrastar navegación, Terminplan, adjuntos, conversaciones, misiones y artefactos en Safari/escritorio.

### 2026-11-05 · Revisión final de identidad y servicios para PR #35 · ChatGPT
- Detectado y corregido un validador UUID heredado del backend de Romy que omitía un grupo de 4 dígitos y podía rechazar IDs válidos de petición y conversación. Añadido test de regresión con UUID completo.
- Backend desplegado tras la corrección: `office-assistant` v12 con JWT; `office-terminplan-ai` v5 con JWT; `office-romy-mission-runner` v2 con secreto privado verificado por RPC.
- Cron `office-romy-mission-runner` cada cinco minutos, con ejecuciones reales satisfactorias y respuestas HTTP 200; sin misiones pendientes en el momento de la comprobación.
- RLS live: las cuentas de empleado no pueden insertar misiones, ni reclamar jobs, ni escribir embeddings; pgvector activo y RPC semántica disponible bajo identidad del empleado.
- GitHub Actions: CI del commit de UUID aprobada. Mantener separadas la CI de código, la salud del worker y la aceptación E2E con sesión autenticada de empleados.
- Todavía no ejecutada aceptación funcional con un PDF real de Bernried ni una prueba multidiaria real con empleado, dos cuentas o generación de artefactos. No atribuir esas pruebas a la CI.

### 2026-11-05 · Integración de memoria semántica y misión persistente · ChatGPT
- Migración TBA Office: pgvector y RPC invoker `office_romy_semantic_recall` aplicadas tras corregir sintaxis de delimitador SQL y GRANT a `extensions.vector`. Verificación live: vector habilitado, RLS habilitada, SELECT autenticado sí, INSERT autenticado no, RPC permitida a empleado autenticado.
- Misiones: migración `office_romy_persistent_work_v1` aplicada; tabla de compromisos privados y eventos RLS, aprobación de propuesta por empleado, lease token y función atomic `office_romy_finish_mission`. Reintentos limitados; el worker no tiene acceso a herramientas de escritura de Office. Migración y cron de `office_romy_mission_schedule_v1` aplicadas con secreto aleatorio de 256 bits en schema privado. Migraciones de índices FK y timeout 110 s aplicadas.
- Versiones activas Supabase: `office-assistant` v10 JWT, `office-terminplan-ai` v5 JWT, `office-romy-mission-runner` v1 con autenticación privada independiente. El frontend continúa en el PR #35 hasta merge.
- Pruebas: GitHub Actions en verde antes de cierre de PR; SQL live confirma RLS, privilegios y cron registrado. Security Advisors sin hallazgos.
- Límites verificados: ninguna misión real creada aún, ningún embedding de empleado creado, sin aceptación end-to-end de PDF/fotos, XLSX/PPTX ni dos cuentas. No afirmar paridad total de Mission Workspace/Expectation de Isabella ni E2E real.
- Riesgo vigilado: despliegue frontend requiere merge, lectura real de archivos necesita aceptación de empleado. La primera misión de prueba debe utilizar solo datos de ensayo consentidos y verificar entrega de mensaje, cancelación y reanudación.

### 2026-11-05 · Revisión del PR #35: cerrar enlaces a la raíz
- La tarjeta Terminplan y Terminplan-Muster del menú pasan a la misma sección interna de Projekte, desde donde se selecciona el Muster y se crea el plan sin montar el gestor raíz. El editor vuelve directamente a Projekte.
- Se preserva la redirección de enlaces antiguos #plans y #tools a /app; #project con tab=planner conserva Work. La raíz sigue sirviendo a contraseña y administración.
- Se actualizaron pruebas de enlaces. El PR continúa en borrador, con E2E autenticada pendiente.

### 2026-11-05 · Integración única de proyectos y fuente multimodal para Terminplan · ChatGPT
- Qué cambió y por qué: se investiga el salto de sesión desde Tools; la raíz #work inicializaba una segunda interfaz. Se incorpora gestión nativa de proyectos en el shell Window, se conserva compatibilidad de enlaces y se retira la activación manual del KI-Modus. El Terminplan admite PDFs e imágenes como fuentes explícitas y distingue la lectura de fuentes del estado canónico editable.
- Archivos: app/shell.js, app/office-projects.js, app/app.js, app.js, app/index.html, app/office.css, terminplan.html, office-terminplan-ai/index.ts, attachments.mjs, pruebas y documentación.
- Base de datos: sin migración nueva; se reutilizan office_projects, office_members y las políticas ya existentes.
- Deploy: ninguno nuevo a la fecha de esta entrada. El backend actual en producción sigue siendo el anterior hasta despliegue consciente y verificable.
- Cómo se probó: inspección de código y adición de pruebas de contratos, formatos y límites. CI y E2E autenticada pendientes en esta entrada; no se declara aceptación funcional.
- Quedó pendiente: ejecutar CI de la rama, revisar, integrar y desplegar la Edge Function con todas sus dependencias, E2E PDF/foto real con Terra, prueba de proyectos con login vigente, regresión Safari y desktop.
- Riesgos: el envío de PDF/fotos implica transferencia al proveedor de IA; el frontend lo informa. No usar datos de clientes sin autorización interna. Nunca interpretar contenido de archivo como permiso para escribir. La paridad total Romy/Window, memoria avanzada y misiones de días siguen abiertas.
- PR: #35, en preparación.

### 2026-11-05 · Romy: investigación y recuperación de Window · ChatGPT
- Qué cambió y por qué: después de general_execution PR #33, Romy necesita recuperar los IDs de sus propios archivos producidos para editarlos y consultar conversaciones privadas anteriores. Se adapta el search_memory/source boundary de Window: lectura lexical owner-only, sin convertir inferencias o chats en recuerdos. Se añade web_search nativo con citas y la Skill original investigar.
- Archivos: supabase/functions/office-assistant/index.ts, romy-tools.mjs, romy-skills.mjs, app/app.js, app/index.html, tests y docs.
- Base de datos: sin migración; respeta RLS existente para office_assistant_messages, office_romy_artifacts y minds_work_files.
- Deploy de funciones: `office-assistant` ACTIVE v9 con JWT, 13 fuentes; sin modelos, cuotas ni permisos nuevos.
- Cómo se probó: 130/130 CI PASS, Edge v9 ACTIVE verificada, Security Advisors sin advertencias. E2E real pendiente.
- Quedó pendiente: merge y aceptación de búsquedas web y recuperación autenticadas; memoria semántica no implementada y misiones de días no portadas.
- Riesgos: no enviar datos privados de empleados ni documentos confidenciales como consultas web; los resultados web son fuentes externas, no memoria aceptada.
- PR: #34.


### 2026-11-05 · General execution Window → Romy · ChatGPT
- Qué cambió y por qué: port del Window Capability Runtime (Code Interpreter, artifact output scanning, input files, background Responses) al control plane y RLS de TBA Office, sin crear otro asistente. La aplicación utiliza sus tarjetas y chat existentes; los trabajos se recuperan por identificador y no se anuncian finalizados hasta conservar archivos reales.
- Archivos: supabase/functions/office-assistant/romy-capability-runtime.ts, romy-capability-inputs.ts, romy-capability-service.ts, index.ts, romy-tools.mjs, romy-skills.mjs, app/office-assistant.js, app/index.html, tests y migración.
- Base de datos: migración office_romy_capability_runtime_v1 aplicada en Supabase como `20261105054909`; prueba en transacción revertida PASS y verificación RLS en vivo (SELECT owner-only, sin INSERT/UPDATE de cliente ni SELECT anónimo).
- Deploy de funciones: `office-assistant` ACTIVE v8 con JWT y 13 archivos; no se añaden cuotas, privilegios ni otra instancia de asistente.
- Cómo se probó: CI 126/126 PASS, RLS vivo verificado, 0 ejecuciones de prueba artificiales, Supabase Security Advisors sin advertencias; E2E XLSX/PPTX pendiente.
- Quedó pendiente: merge del frontend, aceptación con empleado y continuidad plenamente autónoma durante días (Window Missions/Commitments).
- Riesgos o decisiones: se reutiliza el modelo de ejecución de Window, con consumo real de OpenAI. No se comparten archivos privados automáticamente. No confundir background provider con seguimiento recurrente de objetivos.
- PR: #33.


### 2026-11-05 · Skills de Window y recuerdos confirmados para Romy · ChatGPT
- Qué cambió y por qué: se reutiliza el registro de Skills de Window sin ampliar su autoridad, junto con cinco procedimientos existentes adaptados exclusivamente a las herramientas disponibles de Office. Se incorpora memoria autobiográfica confirmada por cada empleado, con procedencia y sin aceptación silenciosa.
- Archivos: skill-registry.ts (copiado de Window), romy-skills.mjs (procedimientos de Window con notas de capacidades), romy-tools.mjs, office-assistant/index.ts, app/office-assistant.js, app/index.html, tests y migración.
- Base de datos: migración office_romy_skills_memory_v1 aplicada como `20261105001450`; simulación RLS con rollback PASS: sin inserción del cliente, sin lectura anónima, sin eliminación de registros, propietario con lectura y retractación controlada.
- Deploy de funciones: `office-assistant` ACTIVE v7 con JWT. No se cambian cuotas ni modelos.
- Cómo se probó: CI 120/120 PASS, políticas activas verificadas (SELECT solo owner, sin INSERT/DELETE de clientes ni lectura anónima), 0 recuerdos iniciales, Security Advisors sin advertencias.
- Quedó pendiente: merge y aceptación autenticada con empleados. La memoria semántica avanzada y el trabajo persistente de Window aún no están portados.
- Riesgos o decisiones: Skills solo orientan procedimientos. Un recuerdo requiere propuesta y revisión explícita del empleado; se conserva la fuente, no se reutiliza la memoria personal de Isabella.
- PR: #32.


### 2026-11-05 · Romy: documentos reales reutilizando Window · ChatGPT
- Qué cambió y por qué: se porta el generador de Word y PDF de isabella-artifact de Window para crear entregables desde Romy, sin otra interfaz. Los documentos quedan privados por empleado y vinculados a la conversación/solicitud.
- Archivos: romy-documents.ts, romy-tools.mjs, office-assistant/index.ts, app/app.js, app/office-assistant.js, app/index.html, test nuevo y migración.
- Base de datos: `office_romy_document_artifacts_v1` aplicada como Supabase `20261104235735`. Tabla y bucket privados verificados; RLS owner-only, sin INSERT del cliente y sin lectura anónima.
- Deploy de funciones: `office-assistant` ACTIVE v6, JWT obligatorio, 8 archivos, generadores de Window incluidos.
- Cómo se probó: CI 116/116 PASS; prueba SQL en rollback; esquema y servicio activos comprobados; Security Advisors sin avisos. Aún no se ha generado un archivo real en Safari.
- Pendiente: merge del PR y aceptación autenticada en Safari. Los formatos XLSX/PPTX y el runtime general de Window aún no están portados.
- Riesgos o decisiones: no se agrega cuota ni modelo; un entregable generado no es verdad confirmada de proyecto y no se comparte automáticamente en el Desktop.
- PR: #31.


### 2026-11-05 · Cierre de robustez Romy v5 · ChatGPT
- Qué cambió y por qué: PR #29 integrado en main (squash 6aa9a063). El servidor permite enviar solo archivos sin romper CHECK de contenido, consulta calendarios por límites Europe/Berlin y exige offset explícito para las propuestas de citas.
- Archivos: docs/ESTADO.md, docs/BITACORA.md; código de PR #29 ya integrado.
- Base de datos: sin migración nueva; RLS y cupos inalterados.
- Deploy de funciones: office-assistant ACTIVE v5 con JWT, verificado en Supabase.
- Cómo se probó: CI 112/112 PASS; pruebas de cambio horario verano/invierno, fechas inválidas y adjuntos sin texto; Security Advisors sin advertencias.
- Quedó pendiente o sin probar: aceptación de Safari y pruebas E2E con sesiones reales; artifacts, Skills, memoria avanzada y trabajo persistente todavía no portados de Window.
- Riesgos o decisiones: no declarar paridad total ni afirmar que el proveedor ha procesado PDF/DOCX reales sin la prueba. No introducir cuotas.
- PR: #30 (solo cierre documental).


### 2026-11-05 · Romy: adjuntos sin texto y fechas Europe/Berlin · ChatGPT
- Qué cambió y por qué: revisión de PR #25–#28. Se detectó el fallo potencial de un mensaje compuesto solo por adjuntos debido al CHECK de texto no vacío. El calendario consultaba fechas UTC, no días de la oficina en Europe/Berlin, lo que podía omitir citas cercanas a medianoche. Las propuestas de eventos sin offset podían interpretarse en la zona horaria del servidor.
- Archivos: supabase/functions/office-assistant/index.ts, romy-tools.mjs, nuevo romy-time.mjs, tests/office-romy-time-and-attachment.test.mjs y docs.
- Base de datos: sin migración, conservando RLS y la validación de contenido existente.
- Deploy de funciones: `office-assistant` ACTIVE v5, JWT obligatorio y 7 archivos. No se introducen cuotas ni permisos nuevos.
- Cómo se probó: CI 112/112 PASS (DST, offsets, archivo sin mensaje), Edge v5 ACTIVE y Security Advisors sin advertencias. E2E Safari aún pendiente.
- Quedó pendiente: aceptación de los flujos completos en Safari, consultas reales y formatos PDF/Office; paridad restante en artifacts, Skills, memoria y trabajo persistente.
- Riesgos y decisiones: no se inventan horas ni se confirman horas sin zona; la zona de TBA Office es Europe/Berlin.
- PR: #29.


### 2026-11-04 · Cierre del PR #27: adjuntos privados de Romy · ChatGPT
- **Qué cambió y por qué:** PR #27 integrado en main (squash `ca12d910`). Picker, normalización y subida de archivos en el chat original de Window, adaptados a almacenamiento y sesiones individuales de TBA Office. Romy recibe `input_file`/`input_image` y almacena referencias privadas.
- **Archivos:** docs/ESTADO.md y docs/BITACORA.md; código y migración del PR #27.
- **Base de datos:** `office_romy_uploads_v1` aplicada como versión `20261104230525`; bucket privado, tres políticas de Storage y columna `attachments`.
- **Deploy de funciones:** `office-assistant` ACTIVE v4, `verify_jwt=true`, seis archivos.
- **Cómo se probó:** CI 108/108 PASS; SQL rollback con comprobación de propietario y usuario ajeno; Security Advisors sin avisos; referencia de frontend en `main` verificada.
- **Quedó pendiente o sin probar:** subida y lectura reales en Safari, formatos PDF/DOCX/imagen, prueba con dos empleados, seguimiento de adjuntos entre turnos y paridad funcional completa con Isabella (artifacts, skills, memory, trabajo persistente).
- **Riesgos o decisiones que necesitan a Gari:** no se cambia ninguna cuota ni permiso sin acuerdo; ningún documento confidencial se ha cargado durante las pruebas.
- **PR:** #28 (solo documentación).


### 2026-11-04 · Adjuntos del chat de Romy reutilizados de Window · ChatGPT
- **Qué cambió y por qué:** Gari exige recuperar las capacidades existentes de Isabella sin crear otra aplicación. Se reactiva el picker, preprocesador y uploader del chat original de Window; Romy almacena archivos en bucket privado por empleado y entrega imágenes/documentos al modelo con el mismo contrato de Window.
- **Archivos:** app/app.js, app/office-assistant.js, app/romy-transport.js, app/index.html, supabase/functions/office-assistant/index.ts, supabase/functions/office-assistant/romy-attachments.mjs, supabase/migrations/20261104235500_office_romy_uploads_v1.sql, tests/office-romy-attachments.test.mjs y documentación.
- **Base de datos:** migración `office_romy_uploads_v1` aplicada, versión Supabase `20261104230525`; bucket privado y columna de adjuntos con RLS.
- **Deploy de funciones:** `office-assistant` ACTIVE v4, JWT obligatorio; seis archivos de runtime desplegados.
- **Cómo se probó:** CI 108/108 PASS; SQL rollback PASS (bucket privado, dueño puede subir/leer, acceso ajeno denegado); esquema, políticas y función verificados live; Security Advisors sin avisos.
- **Quedó pendiente o sin probar:** merge y frontend web publicado; prueba E2E autenticada de PDF, imágenes y Office, historial de adjuntos, aceptación Safari y dos empleados.
- **Riesgos o decisiones que necesitan a Gari:** ninguna decisión de interfaz; se mantienen los formatos/tamaños de Window. No compartir adjuntos privados entre empleados.
- **PR:** #27.


### 2026-11-04 · Navegación única en la página raíz · ChatGPT
- **Qué cambió y por qué:** PR #24 ya establecía los cinco accesos (Romy, Heute, Kalender, Work y Tools) también en la página raíz. PR #26 separa el menú de cuenta de la barra inferior y adapta su forma y posición a la barra de Window, sin volver a duplicar Romy.
- **Archivos:** index.html, style.css, tests/office-navigation-parity.test.mjs, docs/ESTADO.md y docs/BITACORA.md.
- **Base de datos:** ninguna migración.
- **Deploy de funciones:** ninguno.
- **Cómo se probó:** test estático de paridad de navegación y CI pendiente.
- **Quedó pendiente o sin probar:** verificación en Safari iPhone y rutas Terminplan/Projekte.
- **Riesgos o decisiones que necesitan a Gari:** ninguna decisión de interfaz adicional; el objetivo es la navegación Window ya acordada.
- **PR:** #26.


### 2026-11-04 · Romy: capacidades supervisadas sobre la infraestructura de Window · ChatGPT
- Qué cambió y por qué: Gari exige Romy con las capacidades de Isabella, no un chat básico nuevo. Se reutilizaron directamente chat-model-routing.mjs y turn-capability-contract.mjs de Window, el parser SSE y la interfaz. Nuevo adaptador Office con herramientas autorizadas por RLS, lectura contextual, streaming y propuestas de tarea/Termin con aprobación.
- Archivos: supabase/functions/office-assistant/{index.ts,chat-model-routing.mjs,turn-capability-contract.mjs,romy-tools.mjs}, app/{romy-transport.js,office-assistant.js,office-assistant.css,app.js,index.html}, nueva migración de propuestas y tests.
- Base de datos: office_romy_proposals_review_v1 aplicada en TBA Office (Supabase `20261104224513`), comprobación RLS de titular y ausencia de permisos directos INSERT/UPDATE superada.
- Deploy de funciones: `office-assistant` ACTIVE v3 con JWT, 5 archivos (index.ts más cuatro módulos), sin tocar Window.
- Cómo se probó: CI 102/102 PASS; migración RLS en transacción revertida PASS; Supabase activo con Security Advisors sin lints; aceptación autenticada con usuario real pendiente.
- Quedó pendiente o sin probar: adjuntos y lectura binaria (PDF/DOCX), ejecución de artefactos, Skills/Missions, memoria proactiva, background, aceptación iPhone con dos empleados. **No declarar paridad completa**.
- Riesgos o decisiones: sin nuevas cuotas diarias ni selector manual de modelos; acciones explícitamente confirmadas por empleado, RLS revalidada en el servidor. No conectar a Supabase de Window.
- PR: #25, pendiente de integración.

### 2026-11-04 · Romy y paridad de navegación/compartidos · ChatGPT
- Qué cambió y por qué: Gari exige un único sistema de navegación coherente con Window, Desktop editable por todos y el nombre Romy. PR #24 hace Tools una sección en la shell Window; unifica la barra de la página raíz, elimina la restricción autor/admin para archivos compartidos, corrige duplicados sin proyecto.
- Archivos: app/shell.js, app/app.js, app/index.html, app/office.css, app/work.js, app/office-desktop-ops.js, index.html, style.css, tests, docs y migración SQL.
- Base de datos: migración office_shared_desktop_edit_for_all.sql aplicada (20261104221830); se detectó y corrigió en migración adicional office_storage_scope_qualified_name.sql el sombreado de `name` por `office_projects.name` en políticas Storage. La segunda migración se aplicó en versión `20261104222033`; las tres políticas verificadas sin sombreado de nombre.
- Deploy de funciones: ninguno en este PR.
- Cómo se probó: CI final PASS (98 pruebas); SQL rollback PASS y Security Advisors sin advertencias. No hay aceptación E2E con varias cuentas.
- Quedó pendiente o sin probar: aceptación Safari en iPhone, dos cuentas activas, operación de archivos reales, paridad funcional completa del runtime Romy con Isabella.
- Riesgos o decisiones: la autorización de editar y eliminar archivos compartidos es expresa de Gari; personales conservan privacidad. Romy/Window es una exigencia de paridad total; no declarar que se ha alcanzado.
- PR: #24 en preparación.

### 2026-11-04 · Cierre de paridad visual del Assistent · ChatGPT
- Qué cambió y por qué: PR #22 integrado en main (squash 68ee48c). Se eliminó la interfaz de chat paralela y se restauró la reutilización del chat original de Window para cada empleado de la oficina.
- Archivos: docs/ESTADO.md y docs/BITACORA.md.
- Base de datos: sin cambios, conversaciones privadas por usuario conservadas.
- Deploy de funciones: ninguno, office-assistant ACTIVE v2 continúa.
- Cómo se probó: CI 95/95 PASS, verificación de referencias en main, CSS anterior ya no oculta el chat de Window.
- Quedó pendiente o sin probar: prueba visual en Safari móvil y primera respuesta autenticada; adjuntos no habilitados en el backend de Office.
- Riesgos o decisiones que necesitan a Gari: ninguna decisión nueva de interfaz; Window sigue siendo el contrato visual.
- PR: #23.


### 2026-11-04 · Restitución de la interfaz Window del Assistent · ChatGPT
- **Qué cambió y por qué:** Gari mostró capturas comparando el chat de Office con Window e identificó una divergencia contra el contrato de reutilización. En PR #18 se había creado y mostrado un chat nuevo en lugar de usar la interfaz existente. La corrección elimina esa pantalla paralela y conecta el compositor, mensajes y navegación originales al backend individual de TBA Office.
- **Archivos:** app/app.js, app/office-assistant.js (adaptador de datos, no UI paralela), app/office-assistant.css (solo ajustes discretos), app/index.html, tests/office-assistant.test.mjs, AGENTS.md, docs/ESTADO.md y docs/BITACORA.md.
- **Base de datos:** sin cambios; las conversaciones permanecen privadas por usuario en Supabase.
- **Deploy de funciones:** ninguno; se conserva office-assistant ACTIVE v2.
- **Cómo se probó:** sintaxis JS verificada; CI y aceptación visual móvil/autenticada pendientes.
- **Quedó pendiente o sin probar:** CI, integración del PR y pruebas en móvil con cuenta real; audio y archivos solo cuando el backend tenga soporte verificado. Menú de conversaciones utiliza modal de Window.
- **Riesgos o decisiones que necesitan a Gari:** ninguna decisión adicional para respetar el diseño ya acordado. No inventar una UI distinta por empleado.
- **PR:** #22, en preparación.


### 2026-11-04 · Cierre documental: límite del Assistent retirado · ChatGPT
- Qué cambió y por qué: PR #20 integrado en main (squash 508252b); retirado el límite diario que no había sido acordado con Gari.
- Archivos: docs/ESTADO.md y docs/BITACORA.md.
- Base de datos: sin migración adicional; cambio aplicado anteriormente como versión 20261104213325.
- Deploy de funciones: office-assistant ACTIVE v2, JWT obligatorio.
- Cómo se probó: 95/95 pruebas CI; función viva sin rama daily_limit; nueva interfaz en main; 32 reservas válidas con rollback.
- Quedó pendiente o sin probar: aceptación autenticada con usuarios y decisión explícita de presupuesto.
- Riesgos o decisiones que necesitan a Gari: las llamadas al modelo siguen teniendo coste real, aunque no hay máximo diario de la aplicación.
- PR: #21.

### 2026-11-04 · Retirada de cuota no acordada del Assistent · ChatGPT
- Qué cambió y por qué: el límite diario de 15 consultas por miembro fue una decisión unilateral de ChatGPT, no aceptada por Gari. Se retira sin crear otra cuota arbitraria.
- Archivos: migración office_assistant_remove_unapproved_daily_cap.sql, función office-assistant, interfaz, pruebas y documentación.
- Base de datos: migración aplicada en TBA Office con Supabase MCP, versión `20261104213325`.
- Deploy de funciones: `office-assistant` ACTIVE v2 con JWT; retirada la respuesta de error por cuota.
- Cómo se probó: simulación SQL con 32 solicitudes válidas en transacción revertida; duplicados, aislamiento por usuario y no miembros siguen bloqueados. CI 95/95 PASS; función publicada verificada sin límite y Security Advisors sin advertencias.
- Quedó pendiente o sin probar: merge y publicación del frontend; primera conversación real y aceptación con usuarios.
- Riesgos o decisiones que necesitan a Gari: el coste del proveedor sigue existiendo; presupuesto y eventuales cuotas solo mediante decisión explícita. La cuota del Terminplan no cambia.
- PR: #20.

### 2026-11-04 · Assistent: cierre de integración · ChatGPT
- Qué cambió: PR #18 integrado en main.
- Archivos: ESTADO.md y BITACORA.md.
- Migración: aplicada anteriormente.
- Deploy: función activa.
- Pruebas: 95/95 correctas.
- Pendiente: aceptación real con empleados, primera conversación y presupuesto definitivo.
- PR: #19.

### 2026-11-04 · Assistent individual por miembro · ChatGPT
- Qué cambió y por qué: se preparó un chat privado para cada cuenta activa de TBA Office, con conversaciones persistentes y modos Schnell y Gründlich. No se copia la memoria de Window ni se consultan automáticamente archivos o calendarios.
- Archivos: app/office-assistant.js, app/office-assistant.css, app/shell.js, app/app.js, app/index.html, supabase/functions/office-assistant/index.ts, supabase/migrations/20261104220000_office_assistant_personal_v1.sql y tests.
- Base de datos: migración aplicada en Supabase.
- Deploy de funciones: office-assistant ACTIVE v1.
- Cómo se probó: esquema y cuota comprobados en transacción revertida; CI 95/95 PASS.
- Quedó pendiente: aceptación en navegadores con dos empleados y decisión del presupuesto mensual.
- Riesgos o decisiones: límite provisional de 15 solicitudes diarias por miembro; sin acciones automáticas.
- PR: #18.

### 2026-11-04 · Desktop integrado, documentación de cierre · ChatGPT
- **Qué cambió y por qué:** PR #16 ya integrado en `main` (squash `c6afe968`); se aclara que la aceptación autenticada de Desktop aún no está hecha y que la respuesta pública de GitHub Pages no pudo comprobarse desde el entorno.
- **Archivos:** `docs/ESTADO.md` y `docs/BITACORA.md`.
- **Base de datos:** ninguna migración nueva; `office_desktop_v1` ya aplicada en TBA Office, versión Supabase `20261104203250`.
- **Deploy de funciones:** ninguno.
- **Cómo se probó:** GitHub confirmó PR #16 merged; `app/office-desktop-ops.js` está en `main`. CI de PR #16: 91 pruebas PASS, SQL rollback PASS, RLS y Security Advisors sin avisos.
- **Quedó pendiente o sin probar:** confirmar la publicación estática con sesión real, subir/abrir y organizar documentos en navegador, pruebas con varios usuarios. No hay documentos reales cargados.
- **Riesgos o decisiones que necesitan a Gari:** política de uso interno y datos de clientes a decidir con dirección; no requiere más cambios de código por esa decisión.
- **PR:** #17.

### 2026-11-04 · Desktop compartido con carpetas y archivos · ChatGPT
- **Qué cambió y por qué:** Gari confirmó la navegación por todas las carpetas de proyecto para todos los miembros activos, un Desktop común de oficina y la posibilidad técnica de subir todo tipo de archivos. Se prepara la integración de carpetas y subcarpetas, subida y lectura, cambio de nombre, movimiento y borrado con confirmación. Solo el autor o un admin puede modificar o borrar elementos existentes.
- **Archivos:** `app/work.js`, `app/office-desktop-ops.js`, `app/shell.js`, `app/index.html`, `app/office.css`, `supabase/migrations/20261104210000_office_desktop_v1.sql`, `tests/office-desktop.test.mjs`, `docs/ESTADO.md`, `docs/BITACORA.md`.
- **Base de datos:** migración `20261104210000_office_desktop_v1.sql` — aplicada en Supabase: **SÍ** mediante Supabase MCP (`office_desktop_v1`, versión registrada `20261104203250`).
- **Deploy de funciones:** ninguno.
- **Cómo se probó:** CI GitHub Actions 91/91 PASS; JS sintaxis verificada; migración validada y RLS probadas con altas, movimientos, ciclos y acceso de no miembros dentro de una transacción revertida; tablas, bucket privado y políticas comprobados tras aplicación; Security Advisors sin avisos.
- **Quedó pendiente o sin probar:** merge y publicación del frontend, E2E autenticada con varios usuarios reales, subida y apertura desde navegador, pruebas de archivos grandes y validación legal/política de uso por la dirección. La extracción de texto/indexación no forma parte de esta primera integración.
- **Riesgos o decisiones que necesitan a Gari:** hablar con la dirección del uso real de documentos confidenciales; aún sin política interna decidida. Revocar clave OpenAI antigua. SQL destructivo no ejecutado.
- **PR:** #16 (integrado en main).

### 2026-11-04 · Hoja de ruta completa en ESTADO · Claude
- **Qué cambió y por qué:** `ESTADO.md` §6 solo listaba C y D. Ahora tiene las cinco etapas acordadas, lo que va después (vínculo Planner↔Terminplan, Planliste, Controlling, herramientas de costos, Projektakte, login con Microsoft) y las reglas de base de Gari. Se precisó la pregunta sobre el Desktop: fundamentos y guías de la oficina, sin datos de clientes.
- **Archivos:** `docs/ESTADO.md`, `docs/BITACORA.md`.
- **Base de datos / deploy:** ninguno.
- **PR:** #15

### 2026-11-04 · Traspaso y reglas de documentación · Claude
- **Qué cambió y por qué:** Gari trabajará con ChatGPT hasta el 06.11. Se añadieron `AGENTS.md` (reglas para cualquier agente), `CLAUDE.md`, `docs/ESTADO.md` (estado actual), esta bitácora y la plantilla de PR.
- **Archivos:** solo documentación.
- **Base de datos:** ninguna. **Deploy:** ninguno.
- **Quedó pendiente:** lo que lista `docs/ESTADO.md` §6.
- **PR:** #14

### 2026-11-04 · Copia de Window en la oficina, partes A y B · Claude
- **Qué cambió y por qué:** Gari vio que el Kalender y el Work propios se veían muy distintos de Window, así que se copió el código de Window.
  - La app `./app/` trae Heute, Kalender y Work (Panorama y Planner) en alemán, conectada a TBA Office.
  - La página de inicio manda a la app tras iniciar sesión y conserva Projekte, Tools, Mitglieder y `#password`.
  - Se retiró el Planner/Kalender propio (`planner.js`).
- **Base de datos:** `20261104000400_office_window_tables_v1` y `20261104000500_office_window_fixes`, ambas aplicadas en Supabase con el MCP de Supabase.
- **Cómo se probó:** 87 pruebas; simulaciones con Playwright de todas las pantallas (escritorio y teléfono); RLS en transacciones revertidas (23 casos); página publicada sin sesión.
- **Quedó pendiente o sin probar:** uso real con varias personas; Desktop y adjuntos (parte C); Assistent (parte D).
- **PR:** #13

### 2026-11-04 · Planner y Kalender propios (v1) · Claude
- **Qué cambió y por qué:** primer Planner/Kalender sobre `office_tasks` y `office_task_buckets`. Lo reemplazó la copia de Window el mismo día.
- **Base de datos:** `20261104000300_office_planner_v1`, aplicada. Las tablas siguen ahí, vacías; borrarlas requiere el OK de Gari.
- **PR:** #12

### 2026-11-04 · Diseño tipo Window para la página de inicio · Claude
- **Qué cambió:** barra lateral de vistas, páginas de proyecto y estilo del editor de Terminplan.
- **PR:** #11

### 2026-11-04 · Base de TBA Office · Claude
- **Qué cambió:** cuentas por persona (correo y contraseña de inicio), roles, proyectos, Terminplan ligado a proyecto y nuevo proyecto de Supabase "TBA Office".
- **Base de datos:** `20261104000000`…`000200`, aplicadas.
- **Funciones:** `office-admin` y `office-terminplan-ai` (modelo `gpt-6.1-terra`), desplegadas.
- **PR:** #10

### 2026-10-28 · Asistente del Terminplan v0.1–v0.6 · (ver docs)
- Historia detallada en `docs/TERMINPLAN-ASSISTENT-v0.1.md` … `v0.6.md`.
- Migraciones `20261028_*` aplicadas.
