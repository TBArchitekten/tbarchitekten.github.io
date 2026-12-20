# TBA Office · Stand des Systems

**Stand 20.12.2026 · Claude:** Kurzfassung des aktuellen Stands. Das Detail je Datum steht in `docs/ESTADO-HISTORIAL.md` (bis 07.12.2026, wird nicht mehr fortgeschrieben), was in jedem Schritt geschah in `docs/BITACORA.md`.

TBA Office ist die interne Seite von Titus Bernhard Architekten (GitHub Pages, öffentliches Repo) mit Supabase «TBA Office» (Frankfurt) als Backend. Die Oberfläche ist deutsch. Heute, Kalender, Work und der Chat sind eine Kopie der App Window (`gari01234/minds`, getrennte Daten); der Motor des Assistenten kommt byte-gleich aus Window (`scripts/sync-window.mjs`, Manifeste in `docs/`).

## Was es gibt

**Anmeldung und App**
- `index.html` / `app.js`: nur Anmeldung und erstes eigenes Passwort; danach sofort `app/`. Alte Adressen (`#members`, `#work`, `#project=…` usw.) führen in die App.
- `app/`: Heute, Kalender, Work, Werkzeuge, Nachrichten und der Chat mit dem eigenen Assistenten (Seitenleiste am Desktop, Leiste am Telefon). Läuft auch in der iPhone-App von Window (Konto «Office», Sitzung über die Brücke, `shared/supabase-client.js`).
- Verwaltung in der App (nur Admin): Mitglieder (mit sichtbarer «Funktion», ohne Rechte), Kosten (bis 07.12.2026 «KI-Nutzung»), Systemstatus (`app/office-verwaltung.js`). «Passwort ändern» ist ein Dialog.
- Gestaltung: alle Farben, Schrift und Formen aus `shared/minds-design-tokens.css`; Blau = klickbar.

**Heute und Kalender**
- Heute am Telefon (auch iPhone-App): «Braucht Sie» (Entscheidungen, Anfragen von Kolleginnen und Kollegen), Tag, bald fällig, überfällig, demnächst, Wetter.
- Desktop: Heute ist Teil des Schreibtischs (`app/dashboard.js`): Panels «Braucht Sie» (`MINDS_AHORA.inbox`), Kalender, Heute («N überfällig» → Kalender «Aufgaben»), Arbeitsplan; «Heute» und der Eingang führen dorthin.
- Kalender: Tag, Woche, Monat und «Aufgaben» (meine Aufgaben aus allen Projekten als Woche mit Last je Tag; Ziehen ändert nur den eigenen Arbeitstag, `office_aufgaben_arbeitstage`; Regeln `docs/OFFICE-AUFGABEN-WOCHE.md`). Zeigt die Projekte, in deren Team man ist, plus Eigenes; Fristen = Meilensteine der Terminpläne.

**Work (je Projekt)**
- Immer da: Panorama («Für dich», Themen, Entscheidungen, Neu im Desktop, Neu im Projektwissen), Desktop (gemeinsam fürs Projektteam), Planner, Listen, Controlling, Wissen, Threads. Über «+» je Projekt: Terminplan, Kostenberechnung, Kostenvergleich, Vergabe (seit 20.12.2026; wer eine Vergabe anlegt, nimmt den Reiter auf, Projekte mit Vergaben haben ihn), Mustermappe, Produkte, Hersteller (`office_project_abschnitte`).
- Planner: Window-Modell (`isabella_tasks`, `minds_work_buckets`, `minds_work_task_assignees`); Filter je Person/Status/Fällig; «Termine aus Terminplan» übernimmt Verschiebungen verknüpfter Vorgänge.
- Desktop: `minds_work_folders`/`minds_work_files`, privater Speicher. Die KI liest Dateien einmal beim Einlesen (PDF und Bilder bis 48 MB, HEIC → JPEG, IFC über einen Modellauszug).
- Threads: Gespräch mit dem Assistenten zu einem Projekt, privat; nehmen die letzten Nachrichten des Hauptchats als Kontext.
- Werkzeugseiten laufen im Reiter als Rahmen (`#workToolHost`), mit Werkzeugleiste (`shared/werkzeugleiste.js`); als eigene Seite bleiben sie erreichbar.

**Projektwissen** (`docs/PROJEKTWISSEN.md`)
- Je Projekt Seiten, Entscheidungen und Beiträge, geschrieben von der KI, gelesen vom Projektteam (Reiter «Wissen»). Beiträge kommen über den Claude-Connector («pásalo al Office»), aus dem Chat, als Notiz/Hinweis des Teams und aus den Listen. Was in der Entscheidungsliste «entschieden» ist, gilt als beschlossen. Keine Fassung geht verloren.
- Entscheidungen der Bauherrschaft an einem Ort (07.12.2026): die KI schlägt sie in der Entscheidungsliste vor (Herkunft «Projektwissen», mit Fundstelle; `propose_decision`, `office_entscheidung_vorschlagen`), nie im Wissen; die Projektleitung sieht sie unter «Braucht Sie». Im Wissen bleiben nur Entscheidungen der Projektleitung zur eigenen Planung. Filter «Thema» in der Entscheidungsliste.
- «Fristen prüfen»: Hinweise, wenn eine Seite einer Frist der nächsten drei Wochen widerspricht (`office_abgleich_hinweise`).

**Listen und Projektstart** (`projektdokumente.html`, Reiter «Listen»)
- Zwölf Listen nach den Bürovorlagen LPH 3 (Klärung, Entscheidung, Fachplanerbedarf, Schnittstellen, Fragen, Eingang, Planliste, Dokumente, Ausgaben, Verteiler, Austausch, Ablage) plus die Texte Projektstartvermerk und Kick-off; Entscheidungsvorlagen mit Ständen. Rückgängig/Wiederholen, Spalten anpassen, Excel und PDF mit Briefkopf, festgehaltene Stände.
- Abläufe «Besprechung nachbereiten» und «Phasenwechsel» (`phasenwechsel-kern.js`).
- Assistent der Liste (`listen-assistent.js`, `office-dokumente-ai` v4): Gespräch je Person und Liste (privat); schlägt Zeilen, Änderungen und Löschen vor, «Alle übernehmen» mit Rückgängig; Entschiedenes löscht er nie.
- Muster: `projektstart.html` mit den fünf Bürovorlagen in `muster/lph3/` (erzeugt aus `scripts/muster-lph3/`, nie von Hand). Seit 20.12.2026 neutral «Energienachweis» statt «GEG» (Fragenliste HLS-01, HLS-13, BPH-01; Fachplanerbedarf Bauphysik; Schnittstelle «Wärmeschutz und Energiekonzept»); Listen, die ein Projekt schon angelegt hat, behalten ihren Text.

**Terminplan** (`terminplan.html`, Anleitung `terminplan-hilfe.html`)
- Gantt je Projekt und Phase mit Netzplan (EA/AA/EE/AE, Puffer, kritischer Weg berechnet), Basisplan, Druck/PDF (eine Seite ohne Verkleinern: A2 quer, ein vollständiger Bauzeitenplan A1 quer, A0 nur bei sehr vielen Zeilen; Spalten nach den Texten, Namen neben den Balken; Verbindungen wählbar), Assistent `office-terminplan-ai` v0.8 als Planer: rechnet Änderungen und Varianten mit dem Netzplan (`terminplan-schritte.js`, auch Betriebsferien, Staffelung, Termin halten; vorgezogene Vorgänge ziehen den Projektbeginn mit, seit 16.12.2026), schlägt mit Annahmen vor, schreibt nur nach Freigabe (`docs/TERMINPLAN-ASSISTENT-v0.8.md`).
- Muster-Terminplan **LPH 3 v1.7**, **LPH 5 v0.4** (seit 20.12.2026 mit M06A «Prüfstand an den Auftraggeber übergeben» als 06.01; Projekte behalten ihren Plan) (Hinweise in `docs/LPH3-MUSTER-TERMINPLAN-HINWEISE.md`, `docs/LPH5-MUSTER-TERMINPLAN-HINWEISE.md`).
- **Bauzeitenplan (LPH 8, seit 08.12.2026)**: Muster v0.1 (aus `scripts/bauzeitenplan/muster.mjs`, Hinweise `docs/BAUZEITENPLAN-MUSTER-HINWEISE.md`), beim Anlegen aus der Kostenberechnung zugeschnitten (`bauzeit.js`: Gewerke, Varianten, Größe, laufende Vergaben), Baubeginn als Datum oder nach Meilenstein (vorgeschlagen + 40 AT), Entscheidungen, Vergaben und Lieferzeiten «so spät wie möglich» (`office-core.js`), Außenanlagen nicht im Winter, Pflanzung im Pflanzfenster. Entsteht als Entwurf: erst nach «Freigeben» in Fristen, Abgleich, Connector und Pages. Leiste mit Hinweisen zum Bauablauf (`terminplan-bauzeit.js`), Bauherren-Ansicht mit Mittelabfluss (`bauablauf.html`). Terminentwicklung (Meilenstein-Trendanalyse aus den Basisplänen) in der Bauherren-Ansicht; die Leiste gleicht den Plan mit der aktuellen Kostenberechnung ab (neue oder entfallene Gewerke, andere BGF). Anleitung: Teil V von `terminplan-hilfe.html` (Abbildungen 9 bis 12 aus `scripts/bauzeitenplan/anleitung.mjs`, ein Test prüft, dass sie aktuell sind); Stand 09.12.2026, als Anleitung des Büros geschrieben.
- **Vergabeterminplan (LPH 6 und 7, seit 19.12.2026)**: Muster v0.1 «Muster-Vergabeterminplan LPH 6 und 7» (aus `scripts/vergabe/muster.mjs`, Hinweise `docs/VERGABETERMINPLAN-MUSTER-HINWEISE.md`): erfundene Villa mit 750 m² BGF, 24 Vergabeeinheiten, je Einheit Entscheidung der Bauherrschaft, LV, Kostenkontrolle, Freigabe, Versand, Angebotsfrist, Prüfung und Wertung, Vorschlag, Vergabeentscheidung, Auftrag; so spät wie möglich vor dem Bedarf laut Muster-Bauzeitenplan (Deadline am Auftrag). `vergabe.js` (netz, terminieren, uebersicht, pruefen), Leiste im Terminplan `terminplan-vergabe.js` (Vergabeübersicht, Hinweise zu Angebots- und Bindefrist, Bedarf, Feiertagen, LV-Spitzen). Vorerst nur als Muster: der Dialog «Neuer Terminplan» bietet es nicht an; für ein Projekt entsteht der Plan mit dem Pilot aus dem Bauzeitenplan des Projekts.
- Bearbeiten: Projektteam, Projektleitung, Admins, wer ihn angelegt hat.

**Muster-Planner und Aufgabenbibliotheken (LPH 3, LPH 5, LPH 6 und 7)**
- **Aufgabenbibliothek LPH 3 v0.3.6** (Entwurf, Stand 20.12.2026: «Energienachweis» in L3.FPB.1-04; 7 Abgabe-Buckets, 52 Karten, 365 Prüfpunkte; Codes `L3.<Objekt>.<Zustand>`; Daten `app/data/muster-planner-lph3-v0.3.json`, erzeugt aus `scripts/lph3-bibliothek/`, nie von Hand). Beschreibung `docs/LPH3-AUFGABENBIBLIOTHEK-v0.3.md`.
- Muster-Planner als eigenes Werkzeug (nur Ansicht) unter Werkzeuge.
- **Aufgabenbibliothek LPH 6 und 7 v0.1** (seit 19.12.2026, Entwurf): 6 Schritte der Vergabe als Buckets, 24 Karten, 110 Prüfpunkte, Codes `L6.`/`L7.<Objekt>.<Nr>`; jede der 14 Grundleistungen und jeder Vorgang des Büros im Muster-Vergabeterminplan hat eine Karte. Daten `app/data/muster-planner-lph67-v0.1.json` aus `scripts/lph67-bibliothek/bibliothek.mjs` (nie von Hand), Hinweise `docs/LPH67-AUFGABENBIBLIOTHEK.md`. Werkzeug «Muster-Planner LPH 6 und 7» (`muster-planner-lph67.html` → Work, `muster=LPH6`), nur Ansicht.
- **Anleitung zum Planner LPH 3** `planner-lph3-hilfe.html` (gebaut mit `scripts/muster-lph3/build_anleitung.mjs`), mit Tabelle «Alle Codes» (`#alle-codes`); `shared/codes-lph3.js` erklärt und verlinkt jeden Code in Karten und Listen.
- **Aufgabenbibliothek LPH 5 v0.1** (seit 20.12.2026, Entwurf): 7 Abgabe-Buckets nach dem Muster-Terminplan LPH 5 v0.4, 45 Karten, 242 Prüfpunkte, Codes `L5.<Objekt>.<Zustand>`; jede Grundleistung a) bis f) der HOAI Anlage 10 und jeder der 46 Vorgänge des Musters hat eine Karte (Arbeit, Wartezeit oder Fälligkeit). Daten `app/data/muster-planner-lph5-v0.1.json` aus `scripts/lph5-bibliothek/bibliothek.mjs` (nie von Hand), Hinweise `docs/LPH5-AUFGABENBIBLIOTHEK.md`. Werkzeug «Muster-Planner LPH 5» (`muster-planner-lph5.html` → Work, `muster=LPH5`), nur Ansicht.
- **Anleitung zum Planner LPH 5** `planner-lph5-hilfe.html` (gebaut mit `scripts/muster-lph5/build_anleitung.mjs`): was die LPH 5 nach HOAI ist, Planläufe, jede Karte und jeder Prüfpunkt erklärt, «Alle Codes»; `shared/codes-lph5.js` verlinkt die Codes der LPH 5 in den Karten (die der LPH 3 führen in die Anleitung LPH 3). Der Phasenwechsel kennt die Bibliotheken der LPH 3, 5 und 6 und 7.
- Musterabgleich: neue Fassungen eines Prüfpunkts schlägt die Nacht der Projektleitung laufender Projekte vor (`docs/OFFICE-MUSTERABGLEICH.md`).

**Kosten**
- Kostenberechnung LPH 3 (`kostenberechnung.html`): DIN 276 bis zur 3. Ebene, Mengen aus Archicad, Kennwerte mit Herkunft und Baupreisindex (Destatis-Reihe im Muster), «Zu klären», Gliederung klappbar, Kostenarchiv und Datenpool (`kosten-pool.js`), Assistent `office-kosten-ai`. Anleitung `kostenberechnung-hilfe.html` (Teil III Archicad, Teil IV Datenpool, Teil VII Kostenvergleich).
- **Gewerke des Büros** (seit 08.12.2026): Katalog `office_gewerke` (Kürzel GW nach STLB-Bau, Vorlauf, Witterung, alte Kürzel; pflegen Projektleitung und Admin) und die Regel `gewerke.js` (KG + Bezeichnung → Gewerk). In der Kostenberechnung steht ohne Eintrag in GW der Vorschlag grau («?» = prüfen); gespeichert wird nur Eingetragenes. Dieselbe Liste für Kostenvergleich und Bauzeitenplan.
- **Leistungsverzeichnis** (`lv.html`, Werkzeuge → Leistungsverzeichnis, seit 19.12.2026, v0.7, `docs/LV-WERKZEUG.md`, Anleitung `vergabe-hilfe.html`): Muster-LVs der Muster-Villa (VE 05 Fenster und Außentüren, VE 16 Innentüren; `app/data/lv-muster-v0.1.json` aus `scripts/lv-muster/muster.mjs`), Kostenkontrolle je KG, Prüfung, Export GAEB DA XML 3.3 (X83, X81), Druck mit oder ohne Preise; jede GAEB-Datei öffnen (X81–X86, auch Angebote X84) mit rechnerischer Prüfung. Kern `lv-kern.js`.
  - **Vergaben im Projekt** (v0.4): je Vergabeeinheit LV, Angebote und Angaben gespeichert (`office_vergaben`, Stände `office_vergabe_versions`, RLS wie der Kostenvergleich; Kern `vergabe-stand.js`); anlegen leer, aus einem Muster-LV oder einer GAEB-Datei; LV bearbeiten; Termine aus dem Vergabeterminplan des Projekts; in Work im Reiter «Vergabe»; Verlauf im eigenen Bereich «Vergabe» (seit 20.12.2026; ältere Einträge stehen unter Kosten). Aus der Vergabe in den Kostenvergleich (je Titel eine Teilleistung, netto) und als Zeile «vorbereitet» in die Entscheidungsliste (v0.5, `vergabe-bruecken.js`). LVs der Fachplanung (Herkunft) und «Schnittstellen prüfen» je Projekt (v0.6, `lv-schnittstellen.js`). Muster und geöffnete Dateien speichern nichts.
  - **Vergabe abschließen** (v0.3): Bürovorlagen als Word (Aufforderung, Bietergespräch je Bieter, Vergabevorschlag, Vergabevermerk, Auftragsschreiben, Absagen), nur vollständig; Kostenstand je KG, Auftrags-LV GAEB X86, Auftragspreise (Excel). Vergabeübersicht der Muster-Villa auf der Startseite. Kern `vergabe-dokumente.js`. Seit v0.7 (20.12.2026) gegen VOB/A, VOB/B, BGB § 150 und VHB-Formblätter geprüft: Wertung mit Nachlass in Prozent laut X84 (Zuschlagskriterium Preis), Aufforderung ohne Namen anderer Bieter, Vertragsbestandteile nach VOB/B § 1 Abs. 2 mit VOB/C, verspäteter Zuschlag; Schwellen 30 % zum Median und 10 % zum Nächsten von Gari festgelegt.
  - **Preisspiegel je Position** (v0.2): bis acht Angebote (X84) zum LV, Prüfhinweise je Position (fehlt, Null-/Minuspreis, Menge, Rechenfehler, ±30 % zum Median), Rang, Mischkalkulation, Nachlass laut Datei, Abstand zum Nächsten; Excel mit Formeln. Kern `preisspiegel-kern.js`; Muster-Angebote `app/data/lv-muster-angebote/` aus `scripts/lv-muster/angebote.mjs`.
- Kostenvergleich (`kostenvergleich.html`): Angebote je Vergabeeinheit neben der Kostenberechnung, Preisspiegel, Übernahme in die Kostenberechnung; Assistent `office-kostenvergleich-ai`.
- Controlling (`controlling.html`): Honorar je Paket gegen Stunden, Zahlungen, Lage. Voller Zugang (Sätze, Gehälter, Stunden je Person) nur über `office_controlling_zugang`; das Team sieht den Gewinn nur als Stufe.

**Produkte und Hersteller**
- Produktbibliothek (`produktbibliothek.html`): Produkte mit Datenblättern, Preisen mit Herkunft, Verwendung im Projekt (Code), Kennwerte aus eigenen Projekten; «Unterlagen hochladen» (bis 12 Dateien, `office-produkt-ai`), erst «übernehmen» speichert.
- Herstellerkatalog (`herstellerkatalog.html`): Firmen, Kontakte in Projekten, verknüpft mit den Produkten.
- Mustermappe (`projektdokumente.html?werkzeug=mustermappe`, `mustermappe-kern.js`): je Themenpaket A3 quer auf dem TBA-Raster, Präsentieren im Bemusterungstermin, Freigabe in die Bibliothek.

**Assistent** (je Person, Motor aus Window, Profil `office`)
- Chat mit Avatar in 3D (Einstellungen in «Mein Assistent»: Name, Aussehen, Arbeitsweise, Kontaktzeiten, gemerkte Seiten; `docs/OFFICE-AVATAR.md`). Sprachgespräch im Chat (`app/live/voice-chat.js`).
- Legt eigene Aufgaben/Termine auf ausdrücklichen Wunsch direkt an (mit Rückgängig); alles Übrige als Karte zum Bestätigen: Planner-Aufgaben, Dateien in den Desktop, Listenzeilen, Wissensbeiträge, Anfragen an Kolleginnen und Kollegen (`office_anfragen`), Entwürfe für Mails.
- Kennt die Änderungen in den Projekten (`office_projekt_ereignisse`, 180 Tage) und schreibt von sich aus nur in den eigenen Kontaktzeiten.
- Denkt gründlich: jede Nachricht außer einem bloßen Gruß läuft im Modell «Terra» mit Denktiefe «high» (seit 07.12.2026; zurück ohne Deploy über das Secret `OFFICE_CHAT_TERRA=off`). `OPENAI_DEEP_MODEL` bleibt ungesetzt, der Motor nimmt sein Standard-Terra (Gari, 08.12.2026: gemessen braucht gpt-6.1-terra «high» bis zur ersten Zeile etwa dreimal so lange).
- Wartezeit sichtbar (08.12.2026): im Chat und in den Threads der Schritt von jetzt mit Emoji (aus dem Motor: gelesen, denkt nach, jedes Werkzeug mit Namen), darunter die erledigten Schritte (höchstens vier); «Gelesen» unter der eigenen Nachricht für einige Sekunden, nur beim Assistenten. Die Werkzeug-Assistenten (Terminplan, Kosten, Kostenvergleich, Listen) antworten in einem Stück und nennen darum nach der Zeit gestuft, was sie tun (`assistant-warten.js`).
- Erklärt das Office aus allen Anleitungen (`office_anleitung`) mit Link auf die Stelle. Seit 20.12.2026 liegt die Liste im Office (`anleitungen.json`, 30 Anleitungen; seit 20.12.2026 abends auch Listen und Projektstart, Mustermappe, Produktbibliothek, Herstellerkatalog, Controlling und Phasenwechsel, `docs/LISTEN-PROJEKTSTART.md`, `docs/MUSTERMAPPE.md`, `docs/PRODUKTBIBLIOTHEK.md`, `docs/HERSTELLERKATALOG.md`, `docs/CONTROLLING.md`, `docs/PHASENWECHSEL.md`); der Motor liest sie, ohne Liste gilt seine eigene. Dazu gehört «So arbeitet das Office» (`docs/OFFICE-SYSTEM.md`): wie die Werkzeuge zusammenhängen, was ohne Zutun läuft, was die KI liest und was das Office noch nicht kann. Die liest der Assistent, bevor er etwas über mehrere Werkzeuge vorschlägt. Bei einem Punkt der LPH 3, 5 oder 6 und 7 liest er Karte und Prüfpunkte und arbeitet ihn mit (`docs/ASISTENTE-OFFICE-TERRA-Y-ANLEITUNG.md` in Window).
- Liest nicht: Kostenberechnung, Kostenvergleich, Vergaben, Produkte und Hersteller, Mustermappe, Pages, Controlling, die einzelnen Vorgänge der Terminpläne (von Terminplänen, Kostenberechnung, Kostenvergleich, Vergaben und Produkten kennt er die Änderungen im Verlauf, von den Terminplänen auch die Meilensteine).
- Der alte Assistent `office-assistant` ist seit 08.12.2026 entfernt (Seite, Transport, Funktion und der Läufer seiner Missionen; Gari: «si, retíralo»). Der pausierte Zeitplan seines Läufers ist seit 08.12.2026 gelöscht (Gari: «Te doy el ok»). Seine Tabellen (`office_assistant_*`, `office_romy_*`) und Buckets bleiben unverändert; aus Supabase nimmt die Funktionen der Workflow `retire-functions.yml` (Liste `supabase/retired-functions.txt`).

**Pages** (früher Projekt-Hub; `docs/PAGES.md`): Seite für Bauherrschaft und Fachplanung unter https://tbarchitekten.github.io/pages/. Seit 17.12.2026 «eine Tür»: Inhalte nur im Office (`office_pages_*`, Dateien im Desktop des Projekts, Ordner «Pages»); das Büro meldet sich mit dem Konto des Office an und bearbeitet auf der Seite (ändern: Projektleitung; Schalter veröffentlicht, Bauherrschaft, Fachplanung; «Ansicht» als Bauherrschaft oder Fachplanung). Menü oben wie eine Website (schmale Kopfleiste; seit 18.12.2026), Start nur mit den Startbildern (wählbar, mehrere im Wechsel; am Telefon darunter Name und Menüliste), Pläne wie die Mustermappe mit Vollbild und Zoom. Im Office zeigt der Reiter Work → Pages die Seite selbst (`?im=office`), mit «Zugänge» und «Seite anlegen»; in der iPhone-App mit der Sitzung der App (keine zweite Anmeldung). Konten der Bauherrschaft und Fachplanung bleiben im Projekt von Pages und lesen über die Funktion `pages-tuer` nur Freigegebenes. Inhalt: Planstände (Präsentation, Vorabzug mit VA, Freigabe mit a, b, c) mit Fassungen je Plan und Vergleich, Bilder und Film, Dokumente, Verlauf, Kontakt (Büro, Geschäftsführung, Projektleitung), freigegebene Kostenstände (Bereich nur, wenn eingeschaltet). Zugangsnachweis nur für Konten von Pages. Claude spielt Unterlagen über `pages-import` mit einmaligem Schlüssel ein. Seiten im Office: Bernried (aus der bisherigen Seite übernommen), 2608 (Vorentwurf, Zwischenstand) und 2612 (Machbarkeitsstudie). Auf dem Home-Bildschirm des iPhone als «TBA Pages». Die bisherige Seite bleibt unter `pages/alt.html`. Offen: IFC-Betrachter, «Für Pages freigeben» in der Kostenberechnung, Phase 2 (Entscheidungen, Fragen).

**Nachrichten** (`docs/NACHRICHTEN.md`): Chat je Projekt und Direktnachrichten, wie ein Chat (eigene Blasen blau, andere grau; Tippen: Reaktionen, Antworten mit Zitat, Kopieren; in der Window-App Knopf oben rechts), Fäden, Erwähnungen, Dateien; Mitteilungen über `office-push` (iPhone über APNs, Browser über Web Push) in den Zeiten der Person.

**Connectoren**
- `office-mcp`: Claude-Connector «TBA Office» (OAuth, Login der Person, Projektakte nur fürs Projektteam; `docs/OFFICE-CONNECTOR.md`).
- `office-muster-mcp`: liest für Dot (Assistent in ChatGPT) nur die Muster (Produktbibliothek, Herstellerkatalog ohne Kontakte, Muster-Terminpläne, Muster-Kostenberechnung ohne Beträge, Aufgabenbibliothek, Bürovorlagen) und nimmt Vorabzüge an, die die Person im Chat bestätigt (`docs/OFFICE-MUSTER-CONNECTOR.md`).

**Leitfaden «Was darf ins TBA Office?»** (`app/office-leitfaden.js`): gebaut, mit «Gelesen»-Bestätigung; ausgeschaltet (siehe unten).

## Betrieb

- **Edge Functions** (`supabase/functions/`, Auslieferung über `.github/workflows/deploy-functions.yml`): Motor `isabella-*` und `window-akte-pflege` (aus Window), dazu `office-admin`, `office-terminplan-ai`, `office-kosten-ai`, `office-kostenvergleich-ai`, `office-dokumente-ai`, `office-produkt-ai`, `office-produkt-import`, `office-push`, `office-abgleich`, `office-muster-abgleich`, `office-ki-kosten`, `office-mcp`, `office-muster-mcp`, `pages-tuer`, `pages-import`.
- **pg_cron**: Heartbeat alle 15 Minuten; Läufer des Motors (Chat, Routinen, Aufträge, Dokumente) jede Minute; `office_push_v1` jede Minute; `office_abgleich_v1` (Fristen prüfen, werktags früh); `office_muster_abgleich_v1` (nachts); Aufräumen nachts: Projekt-Ereignisse nach 180 Tagen, Browser-Fehler nach 30 Tagen, Cron-Verlauf nach 7 Tagen. Romys Aufträge (Missionen) sind pausiert.
- **Nächtliche KI-Pflege**: Akte-Pflege des Motors (täglich 3:30 Winterzeit). Dienstags und freitags laufen drei geplante Aufgaben in Claude: 22:31 «Desktop ins Wissen», 22:41 «Listen ins Wissen», 22:54 «Projektwissen pflegen» (freitags alle Seiten). Die Zeiten sind am 20.12.2026 mit der Liste der geplanten Aufgaben geprüft.
- **Geplante Aufgaben in Claude** (Garis Konto, lesen nur):
  - Office-Prüfung Mo, Mi, Fr 6:23;
  - Projektübersicht montags 7:21;
  - Codeprüfung Di und Fr 4:47 (nur Entwurfs-PRs);
  - Radar montags 6:52;
  - Quellen-Wächter am 3. des Monats;
  - Baupreisindex am 12. Januar, April, Juli und Oktober.
- **Systemkarte** (Whiteboard in Claude, nur Gari): Werkzeuge, Projektwissen, Pages, KI, Abläufe und Lücken. Geprüft am Code am 20.12.2026. Dieselbe Beschreibung als Text: `docs/OFFICE-SYSTEM.md`.
- **Wo man den Zustand sieht**: in der App «Systemstatus» (Heartbeat, Pflege, Cron, `pg_net`, Push, Browser-Fehler, KI-Verbrauch) und «Kosten» (oben die festen Posten aus `office_kosten_posten` – Supabase Plan Pro und Rechenleistung, Apple Developer 98,99 € im Jahr mit Verlängerung am 26.10.2027; jeder Posten in seiner Währung, Summen je Währung ohne Umrechnung – plus OpenAI je Monat; darunter OpenAI im Detail: Monatslimit, Guthaben, Verbrauch je Funktion/Projekt, nie je Person; `office_ki_verbrauch`). Browser-Fehler sammelt `shared/fehler-melden.js`.
- **Modelle**: Werkzeuge (Terminplan, Kosten, Dokumente …) alltäglich `gpt-6.1-terra`, gründlich und Dokumente `gpt-6.2-sol`, Einordnen `gpt-6-luna`; Denktiefe der Assistenten in Terminplan, Kosten, Kostenvergleich und Dokumenten «high» (Produkte und Abgleich «low»). Assistent im Chat (Motor): Terra mit «high», Gruß in Luna.
- **Migrationen**: `supabase/migrations/` ist die vollständige Liste; ob eine angewendet ist, steht in der Bitácora.
- **CI**: `.github/workflows/` (verify, Terminplan-Audit, Motor, Schema, Browser).

## Offen und Vorsicht

- **Leitfaden ausgeschaltet**, bis die Büroleitung zugestimmt hat und das OpenAI-Konto auf das Büro läuft. Gari schaltet ihn frei.
- **Was real hochgeladen wird** (Kundendaten, vertrauliche Dokumente) ist mit der Büroleitung noch nicht vereinbart.
- **OpenAI-Konto**: Office und Window teilen dasselbe Konto; Monatsbudget des Assistenten nicht vereinbart. Den Admin-Schlüssel nur zum Lesen (`OPENAI_ADMIN_KEY`) für echte Kosten legt Gari an; bis dahin Ablesung plus Schätzung.
- **Modelle des Motors** (Hintergrund, Präsenz, Traum, Pflege) kommen aus Secrets `OPENAI_*_MODEL`, die nur Gari setzt: nicht gesetzt (geprüft am 08.12.2026, es gelten die Vorgaben des Motors); Vorschlag: so lassen. `OPENAI_DEEP_MODEL` bleibt ungesetzt (entschieden am 08.12.2026).
- **Migrations-Workflow** `apply-migration.yml`: dem Token fehlt das Recht für Migrationen; Migrationen werden bisher über den Supabase-Connector angewendet. Ein neues Token kann nur Gari anlegen.
- **Obsolete Tabellen** `office_tasks`, `office_task_buckets`, `office_task_assignees`, `office_project_folders`, `office_project_files`, `minds_work_project_people`: nicht gelöscht; löschen nur mit Garis OK.
- **Aufgabenbibliotheken LPH 3 und LPH 5** sind Entwürfe (nicht freigegeben); Aufgaben aus der Bibliothek mit einem Klick anlegen fehlt. Musterabgleich und Muster-Connector kennen nur die LPH 3. Die Parameter des Projektstartvermerks stehen wie in der Bibliothek (P-MUS seit 07.12., P-AGT und P-THE seit 08.12.2026); ein Test hält alle gleich.
- **Listen**: im Hauptchat schlägt der Assistent weiterhin nur neue Zeilen vor (Ändern/Löschen dort bräuchte den Motor, zuerst in Window); in der Liste selbst kann es der Assistent der Liste.
- **Desktop**: PDFs über 48 MB (Docling-Server oder Teilen im Browser) entscheidet Gari.
- **Controlling**: drei Fragen an die Büroleitung unter «Zu klären» (zu prüfen, ob beantwortet).
- **Kostenarchiv**: alte Kostenberechnungen im Browser einlesen fehlt (bis dahin über Claude). Nächster Baupreisindex Anfang Januar 2027.
- **Mustermappe**: Schritte 3 (Anforderungen prüfen) und 4 (Kostenberechnung aus dem Entschiedenen) nicht gebaut.
- **Produktbibliothek**: Licht folgt; Fotos aus Herstellerunterlagen nur intern, vor Weitergabe Rechte prüfen.
- **Projektakte**: eine eigene Spalte für den System-Autor statt technischer Mitglieds-ID ist offen (zu prüfen).
- **Window-Kopie ist ein Fork**: beim Übernehmen von Window-Code die Office-Anpassungen erneut anwenden (Flags `OFFICE`, `sync.js`, Texte deutsch, Schnellreaktionen, `office-fristen.js`, `work-team.js`, Menü in `shell.js`). Einige Window-Panels rufen RPC, die das Office nicht hat; sie sind verborgen.
- **Tests** prüfen oft exakte Muster im Code; wer eine geprüfte Zeile ändert, passt den Test bewusst an.
- **Viele Funktionen warten auf den ersten echten Lauf** mit Kolleginnen und Kollegen (Nachrichten zwischen zwei Personen, Mitteilungen am PC, Kostenvergleich mit echtem Angebot, Websuche im Kosten-Assistenten). Was davon geprüft ist, steht in der Bitácora.
- Später (Fahrplan): Anmeldung mit Microsoft 365.

## Wo steht was

- Regeln für Agenten: `AGENTS.md`. Verlauf der Änderungen: `docs/BITACORA.md`. Stand je Datum bis 07.12.2026: `docs/ESTADO-HISTORIAL.md` (mit grep suchen).
- Anleitungen:
  - `terminplan-hilfe.html` (LPH 3, LPH 5, Bauzeitenplan);
  - `kostenberechnung-hilfe.html`;
  - `planner-lph3-hilfe.html`;
  - `planner-lph5-hilfe.html` (seit 20.12.2026);
  - `vergabe-hilfe.html` (LPH 6 und 7, seit 19.12.2026);
  - «So arbeitet das Office» `docs/OFFICE-SYSTEM.md` (seit 20.12.2026).
- Liste der Anleitungen, die der Assistent liest: `anleitungen.json`. Eine neue Anleitung dort eintragen; `tests/office-anleitung-seiten.test.mjs` verlangt es für jede `*-hilfe.html` und jedes Doc, das keine Ausnahme mit Grund ist.
- Docs: `docs/OFFICE-SYSTEM.md`, `docs/PAGES.md`, `docs/LV-WERKZEUG.md`, `docs/LPH67-AUFGABENBIBLIOTHEK.md`, `docs/VERGABETERMINPLAN-MUSTER-HINWEISE.md`, `docs/BAUZEITENPLAN-MUSTER-HINWEISE.md`, `docs/PROJEKTWISSEN.md`, `docs/NACHRICHTEN.md`, `docs/OFFICE-CONNECTOR.md`, `docs/OFFICE-MUSTER-CONNECTOR.md`, `docs/OFFICE-MUSTERABGLEICH.md`, `docs/OFFICE-AUFGABEN-WOCHE.md`, `docs/OFFICE-AVATAR.md`, `docs/LPH3-AUFGABENBIBLIOTHEK-v0.3.md`, `docs/LPH5-AUFGABENBIBLIOTHEK.md`, `docs/LPH3-MUSTERPLANNER-BEMUSTERUNG-v01.md`, `docs/LPH3-MUSTER-TERMINPLAN-HINWEISE.md`, `docs/LPH5-MUSTER-TERMINPLAN-HINWEISE.md`, `docs/TERMINPLAN-ASSISTENT-v0.1…v0.7.md`, `docs/TERMINPLAN-PLANNER-INTEGRATION-v0.1.md`, `docs/ROMY-WINDOW-PARITY-ACCEPTANCE.md`; Manifeste des Window-Syncs in `docs/sync-window-*.json`.
- Tests: `node --test tests/*.test.cjs tests/*.test.mjs`; Skripte prüfen: `for f in app/*.js shared/*.js app.js office-core.js; do node --check "$f"; done`. RLS von Hand nur in einer Transaktion, die zurückgerollt wird.
