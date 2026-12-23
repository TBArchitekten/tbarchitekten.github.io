# Projektwissen

Was im Projekt erarbeitet wird, gehört dem Projekt und nicht der Person, die es erarbeitet hat. Das Projektwissen (Work → **Wissen**) sammelt es in Seiten je Sache: Bäder, Bodenbeläge, Brandschutz. Die KI schreibt und pflegt die Seiten; das Team liest, fragt und korrigiert. Niemand muss etwas ordnen.

Es ersetzt weder den Desktop (dort liegen die Dateien) noch die Threads (sie bleiben private Gespräche mit dem Assistenten).

## Lesen

- Links stehen die **Seiten**, die zuletzt geänderte oben, dazu **«Neu»** und **«Entscheidungen»**. Die Suche findet Seiten und Beiträge.
- Jede Seite beginnt mit dem heutigen Stand in wenigen Sätzen. Darunter stehen die Einzelheiten, die offenen Fragen und woher jede Angabe kommt.
- Jede frühere Fassung bleibt im Verlauf. Gelöscht wird nichts.
- Im Panorama zeigt «Neu im Projektwissen» die letzten Änderungen.

## Etwas beitragen

Das Team schreibt nicht in die Seiten, sondern gibt der KI Beiträge. So bleibt jede Seite ein Text aus einem Guss.

- **«Notiz teilen»** (oben) für etwas Neues, **«Hinweis geben»** auf einer Seite für eine Korrektur.
- **Dem Assistenten sagen: «Ins Projektwissen damit».** Er schlägt einen Beitrag als Karte vor; erst «Bestätigen» teilt ihn.
- **In Claude: «Übernimm das ins Office».** Claude arbeitet das Ergebnis sofort in die Seiten ein (`docs/OFFICE-CONNECTOR.md`).

## Was nachts von selbst geschieht

Zwischen 23 und 6 Uhr arbeitet die **Wissenspflege** in jedem aktiven Projekt:

- **Aus dem Desktop:** Jedes neue oder geänderte Dokument wird ein Beitrag, mit dem Datum seines Inhalts, nicht dem des Hochladens. Ist es nicht zu erkennen, steht «Stand unklar» bei den offenen Fragen.
- **Aus den Listen:** Was in Klärungsliste, Fragenliste, Fachplanerbedarf, Schnittstellen und Eingang geklärt wurde, kommt mit seiner Fundstelle dazu.
- **In die Seiten:** Offene Beiträge werden eingearbeitet, nicht angehängt. Widersprechen sich zwei Quellen, stehen beide da.
- **In der Nacht auf Samstag** sieht sie alle Seiten durch: offene Entscheidungen, vergangene Termine ohne Ergebnis, Widersprüche, doppelte Seiten.

Dokumente, deren Name oder Ordner «privat», «persönlich» oder «vertraulich» sagt, liest sie nicht.

## Entscheidungen

- **Was die Bauherrschaft entscheidet, wird an einem Ort entschieden: in der Entscheidungsliste.** Was dort «entschieden» ist, steht hier von selbst als beschlossen, mit Verweis auf die Zeile. Ändert sich die Zeile, ändert sich der Eintrag.
- Findet die KI eine offene Entscheidung der Bauherrschaft, schlägt sie eine Zeile vor. Die Projektleitung sieht sie unter «Braucht Sie» und übernimmt, ergänzt oder verwirft sie.
- **Was die Projektleitung zur eigenen Planung entscheidet**, schlägt die KI im Wissen vor; die Projektleitung bestätigt.
- Eine Entscheidung wird ersetzt, nie gelöscht. Die alte bleibt sichtbar.

## Was nicht hineingehört

Es gilt der Leitfaden «Was darf ins TBA Office?»: keine Gehälter und Personaldaten, keine Ausweis-, Bank- und Gesundheitsdaten, keine Passwörter, keine Normtexte, nichts, was die Bauherrschaft nur auf Papier möchte, keine Urteile über Personen.

Lesen darf nur das Projektteam, auch kein Admin außerhalb des Teams.

## Regeln, nach denen die KI schreibt

- Eine Seite je Sache, die man im Projekt nachschlägt. Titel ohne Datum und ohne Personen.
- Nichts erfinden; Unsicheres kennzeichnen; Zahlen mit Einheit und Stand.
- Eine ältere Quelle überschreibt nie eine neuere.
- Als Entscheidung gilt nur, was das Projekt bindet. Arbeitsregeln des Teams stehen auf den Seiten.
- «Beschlossen» heißt: Wer es zu entscheiden hat, hat ausdrücklich entschieden. Eine Empfehlung bleibt «vorgeschlagen».

## Technik

- Seit 26.11.2026. Beiträge `office_wissen_beitraege` (unverändert), Seiten und Entscheidungen `minds_work_memory` (`document_state` mit `metadata.kind 'wissensseite'`, `decision`), Fassungen `office_wissen_versionen`, Protokoll `office_wissen_protokoll`, Regeln für die KI `office_wissen_regeln` (eine Zeile, Admins; geht bei jedem Teilen mit). Lesen über `private.office_project_team_has_access`.
- Geschrieben wird nur über `office_wissen_beitrag_teilen`, `office_wissen_seite_schreiben`, `office_wissen_entscheidung`, `office_wissen_entscheidung_pruefen` (Projektleitung oder Admin im Team); wer schreibt, nimmt den gelesenen Stand mit (`basis`), sonst 40001. Je Projekt eine Seite je Titel; eine zusammengeführte leitet weiter.
- Wissenspflege seit 20.12.2026: `office-wissen-pflege`, Ablauf `_office/wissen-pflege.mjs`, eigene Funktionen `office_wissen_pflege_*` nur für den Dienst, Buch über Gelesenes `office_wissen_pflege_quellen`, Läufe `office_wissen_pflege_laeufe`. Höchstens 12 Dokumente je Projekt und Nacht und 400.000 Tokens in 24 Stunden für alle Projekte; der Rest folgt in der nächsten Nacht. Eine Seite wird nie viel kürzer als vorher; IBAN, Kartennummern und Passwörter fallen vor dem Speichern weg. Verlangt eine Spalte eine Person, steht die Projektleitung, sonst jemand aus dem Team.
- Entscheidungsliste: Migration `office_entscheidungsliste_ins_wissen` (29.11.2026) hält Beschlüsse und Liste gleich; Vorschläge über `office_entscheidung_vorschlagen` (07.12.2026), dieselbe Frage nie zweimal.
- Assistent: `search_work` liest Seiten und Entscheidungen, `share_to_wissen` schlägt einen Beitrag vor, `read_project_list` liest die Listen; Seiten schreibt er nicht.
- Vorbilder (Recherche 26.11.2026): das von einer KI gepflegte Wiki (Karpathy), Garten statt Strom (Caulfield), Evergreen Notes (Matuschak), gemeinsame Datenumgebung nach ISO 19650, Architecture Decision Records (Nygard).
- Oberfläche `app/office-wissen.js`, `app/office-wissen.css`; Connector `office-mcp/office-wissen.mjs`. Migrationen `20261126193119_office_projektwissen.sql`, `20261126215655_office_projektwissen_entscheidungen.sql`, `20261127161705_office_wissen_regeln_stand.sql`, `20261220230000_office_wissen_pflege.sql`. Tests `tests/office-projektwissen.test.mjs`, `tests/office-wissen-aus-listen.test.mjs`, `tests/office-wissen-pflege.test.mjs`, `tests/browser/office-wissen.chromium.mjs`, `tests/sql/office-projektwissen-acceptance.sql`, `tests/sql/office-entscheidungsliste-wissen-acceptance.sql`, `tests/sql/office-wissen-pflege-acceptance.sql`.
