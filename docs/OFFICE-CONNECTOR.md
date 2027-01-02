# Claude und das Office

Mit dem Connector «TBA Office» arbeitet Claude (claude.ai, am Rechner und am Telefon) direkt im Office. Jede Person meldet sich mit ihrem eigenen Zugang an. Claude sieht dann genau das, was diese Person auch sieht, und nichts darüber hinaus.

## Verbinden

Einmal, etwa zwei Minuten:

1. In Claude: **Einstellungen → Connectors → eigenen Connector hinzufügen**. Name «TBA Office», Adresse `https://ynzsbemisjvfgbqcqliq.supabase.co/functions/v1/office-mcp`. Fragt Claude nach der Art der Anmeldung, «Register automatically» wählen.
2. **Connect**: Es öffnet sich die Anmeldung des Office. Mit E-Mail und Passwort des Büros anmelden, dann **Erlauben**.

Das eigene Passwort muss gesetzt sein; mit dem Startpasswort geht es nicht. Beim Trennen in Claude ist der Zugang weg.

## Was man Claude fragen kann

- **Der Tag:** Was ist heute fällig, was überfällig, welche Fristen kommen in den nächsten drei Wochen?
- **Ein Projekt:** Team, offene Aufgaben, Fristen, Ordner und Dateien.
- **Unterlagen:** Dateien suchen und lesen (PDF, Word, Excel, E-Mails). Claude nennt die Datei, aus der etwas stammt.
- **Projektwissen und Projektakte:** Seiten, Beschlüsse und Beiträge lesen und darin suchen, wenn man im Projektteam ist.
- **Baurecht:** «Welche Rettungswege braucht das Projekt?», «Prüfe das Haus», «Fristen, wenn wir am 11.01.2027 einreichen», «Was sagt Art. 6 Abs. 5 BayBO?». Claude antwortet mit den Sätzen und dem Wortlaut des Werkzeugs «Vorschriften», für Land und Gebäudeklasse des Projekts, mit Fundstelle und Fassung. Ist das Office die Regeln für das Haus schon durchgegangen, antwortet Claude mit diesem Ergebnis: was zu klären ist, was gilt und welche Angabe fehlt.
- **Urteile:** «Was sagt der VGH zu Abstandsflächen?», «Neue Urteile zu § 34 BauGB». Claude sucht in den amtlichen Datenbanken von Bayern und Bund und nennt Gericht, Datum, Aktenzeichen und Link.
- **Produktbibliothek:** «Welche Waschtischmischer haben wir?», «Haben wir einen Kaminofen unter 100 kg?». Claude nennt technische Daten, Nettopreise und den Link zum Produktblatt, auf Wunsch auch einen Link zum Foto.
- **Ihr Notizbuch:** «Was hatte ich bei Agnes Martin markiert?», «Welche Fotos von Treppen habe ich gesammelt?», «Lies mit mir «Ein Wald lenkt nicht ab» ab Absatz 7.», «Schreib eine Lektüre zu Peter Zumthor auf Deutsch und Spanisch, nur für mich.» Claude findet Markierungen, Kommentare, Gedanken, Bilder und Skizzen mit dem, was darauf zu sehen ist, Themen und Gespräche mit Sofia, liest die Texte mit ihren Absatznummern und nennt den Link. Das sieht es nur bei der Person, der es gehört.
- **Eigene Termine** und eigene Aufgaben.

## Was Claude im Office schreiben darf

- Aufgaben anlegen und ändern. Mit Projekt stehen sie im Planner des Teams, ohne Projekt sind sie persönlich.
- Seiten im Projektwissen schreiben. Jede frühere Fassung bleibt im Verlauf.
- Eine Entscheidung der Bauherrschaft **vorschlagen**: Sie steht dann als Vorschlag in der Entscheidungsliste, mit Fundstelle, und unter «Braucht Sie» bei der Projektleitung. Entscheiden kann Claude nicht.
- Einen Beschluss der Projektleitung zur eigenen Planung festhalten, wenn die Projektleitung ihn getroffen hat.
- Produkte in die Bibliothek aufnehmen, mit Datenblatt, Fotos, Preis und Hersteller: «Nimm das in die Produktbibliothek auf.» Sie kommen als «Entwurf»; geprüft wird im Office.
- Einen Gedanken oder einen Link ins eigene Notizbuch schreiben («Schreib das in mein Notizbuch») und einen Text zum Lesen hinzufügen: nur für die Person oder, wenn er frei von Rechten ist, für das Büro.

Gelöscht wird nichts.

## Ein Ergebnis aus Claude ins Projekt übernehmen

Im Chat genügt ein Satz: **«Übernimm das ins Office»**, sobald es ein Ergebnis gibt. Das geht mehrmals im selben Chat; ab dem zweiten Mal kommt nur das Neue dazu.

Claude öffnet das Projekt, legt das Erarbeitete als Beitrag ab, arbeitet es in die Seiten des Projektwissens ein, schlägt Entscheidungen vor und sagt in drei bis fünf Zeilen, was sich geändert hat. Widersprüche nennt es beim Namen. Das Team liest es unter Work → **Wissen** und kann dort Hinweise geben. Mehr dazu in `docs/PROJEKTWISSEN.md`.

## Produkte aus einem Chat aufnehmen

Ein Paket aus einer Recherche (Tabelle, Datenblätter, Fotos) oder ein paar Produkte aus dem Gespräch: **«Nimm das in die Produktbibliothek auf.»**

Claude liest die Datenblätter, legt Produkte und Hersteller an und lädt Unterlagen und Fotos hoch. Es gilt dasselbe wie auf der Seite: Alles kommt als «Entwurf», Preise sind netto und nennen ihre Quelle, jede Angabe zeigt auf ihre Seite im Datenblatt. Was schon in der Bibliothek steht, wird ergänzt, nie überschrieben. Zweimal dasselbe ergibt nichts doppelt.

Geprüft wird im Office: Produktblatt ansehen, mit dem Datenblatt vergleichen, «Mit dem Datenblatt verglichen: geprüft».

## Was Claude nicht sieht

Gespräche mit dem Assistenten des Office, was er sich gemerkt hat, und die Threads: Sie gehören der Person allein. Gehälter, Ausweise, Bankdaten und Normtexte gehören nicht ins Office, also auch nicht über Claude hinein.

Für einen Assistenten außerhalb des Büros, der nur die Muster sehen soll, gibt es einen eigenen Zugang: `docs/OFFICE-MUSTER-CONNECTOR.md`.

## Technik

- Server: `supabase/functions/office-mcp` (Streamable HTTP, ohne Sitzung), Werkzeuge in `office-tools.mjs`, `office-wissen.mjs`, `office-akte.mjs`, `office-produkte.mjs`, `office-notizbuch.mjs`. Claude liest, was die Person sieht, auch Dokumente.
- Anmeldung: OAuth 2.1 über Supabase Auth. Ohne Token antwortet die Funktion mit 401 und `WWW-Authenticate: Bearer resource_metadata="…/office-mcp/.well-known/oauth-protected-resource"`. Das Token ist das JWT der Person, alles läuft unter ihren Regeln (RLS). Nur aktive Mitglieder mit eigenem Passwort. Zustimmungsseite: `oauth-consent.html`.
- Lesen: `overview`, `list_projects`, `project_context`, `list_deadlines`, `search_files`, `read_file` (seitenweise: PDF, Word, Excel, E-Mails, Text; gespeichert wird nichts), `list_tasks` (`today`, `week`, `open`, `done_recent`; `mine`), `list_events` (höchstens 120 Tage), `open_project`, `open_topic`, `read_page`, `search_knowledge`, `read_contribution`, `search_akte`, `search_vorschriften`, `read_vorschrift` (Baurecht aus den Tabellen von «Vorschriften», `docs/technik/VORSCHRIFTEN.md`), `search_rechtsprechung` (Urteile, über die Funktion `office-rechtsprechung`), `search_products` (mit `bilder` je Treffer die Adresse des Fotos der Karte, eine Stunde gültig), `turn_diagnostics`.
- Schreiben: `create_task`, `update_task`, `share_knowledge`, `write_page` (mit `basis`: überschreibt nicht, was inzwischen jemand anderes geschrieben hat), `propose_decision` (eine Zeile in der Entscheidungsliste, dieselbe Frage nie zweimal; `wissen_entscheidung` holt einen falsch abgelegten Vorschlag dorthin), `record_decision` («beschlossen» nur, wenn die Projektleitung entschieden hat und die eintragende Person das Projekt führt).
- Produkte: `add_products` prüft das ganze Paket, legt an oder ergänzt (gleicher Name und Hersteller) und nennt je Datei eine signierte Adresse der Ablage `office-produkte` (zwei Stunden, nur diese Datei); welche Dateien erwartet werden, steht in `office_produkt_ablage`. Nach dem Hochladen trägt `add_product_files` ohne Angaben ein, was angekommen ist (`office_produkt_dateien_eintragen()`), und nennt, was fehlt. Bricht es ab, gibt derselbe Aufruf von `add_products` für den Rest neue Adressen. Was im Büro archiviert ist, legt es nicht noch einmal an (Stand «im Archiv»). Statt der Felder geht derselbe Inhalt als JSON in `text`.
- Mein Notizbuch: `search_notebook` und `read_notebook_text` lesen mit `_office/notizbuch-werkzeug.mjs`, demselben Kern wie der eigene Assistent; es kommt nur zurück, was der Person gehört, und die Texte. `add_notebook_thought` schreibt einen Gedanken oder einen Link, `add_notebook_text` einen Text; beides zweimal gerufen ergibt nichts doppelt.
- Der Desktop ist die Ablage der Personen; der Connector legt dort nichts ab.
- Ausliefern: GitHub → Actions → Deploy Supabase Edge Functions mit `office-mcp`; `verify_jwt = false`, weil die Funktion den 401 selbst gibt (der Lauf prüft ihn).
- Supabase: Site URL `https://tbarchitekten.github.io/`; OAuth Server aktiv, Authorization Path `/oauth-consent.html`, «Allow Dynamic OAuth Apps» an. Ohne dynamische Registrierung bräuchte es einen Client mit Redirect URI `https://claude.ai/api/mcp/auth_callback`.
- Zugang entziehen: in Claude trennen oder die Sitzungen der Person in Supabase schließen (Authentication → Users). Das Token hat die Rechte der Person; was Claude sieht und tut, begrenzt der Code des Connectors. Die Datenbank erkennt Claude an der hinterlegten Adresse (`claude.ai`, `claude.com`); jede andere verbundene App arbeitet nur über den Zugang zu den Mustern.
