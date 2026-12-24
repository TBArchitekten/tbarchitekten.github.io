# Skizzenbuch: Technik

Für die, die das Office bauen. Die Anleitung für das Team ist `docs/SKIZZENBUCH.md`.

**Dateien**
- `skizzenbuch.html` mit `skizzenbuch.js` (Übersicht, Papierkorb, Weg in eine Skizze) und `skizzenbuch.css`.
- `skizzen-kern.js`: rechnen ohne DOM (auch in Node): Punkte packen, Schritte anwenden und umkehren, Radieren, Formen erkennen, Maßstab.
- `skizzen-malen.js`: malt eine Skizze auf ein Canvas; `maler()` malt in Scheiben, damit der Stift auch bei tausend Strichen nicht wartet.
- `skizzen-tafel.js`: die Zeichenfläche (Stift, Finger, Maus, Zoom, Auswahl), ohne Datenbank und Knöpfe.
- `skizzen-leiste.js`: die Leiste. Ein Stift ist `z.stifte[k]={w: Art, c: Farbe, g: mm, o: Deckkraft}`, `z.reihe` ihre Reihenfolge; `male()` zieht die Linie mit `skizzen-malen.js`, `REIHE` sind die Stärken der Tuschefüller. Dazu der Regler am Rand, das Ziehen auf einer Linie und der Ring der Pipette. `satz()` und `nimm()`: was davon zur Person gehört und auf jedem Gerät gleich ist (`office_einstellungen`, Schlüssel `skizzen_stifte`); auf dem Gerät liegt es unter `tba-skizze-stifte`.
- `skizzen-tisch.js`: die offene Skizze mit Stiften, Blättern, Maßstab, Menüs; `ganz` lässt den Rahmen der App über das ganze Fenster wachsen.
- `skizzen-unterlage.js` (Fotos, PDF, Nachschärfen), `skizzen-auswahl.js` (Pläne und Dateien wählen), `skizzen-schablonen.js`, `skizzen-ausgabe.js` (PDF, Bild, Entstehung), `skizzen-speicher.js` (sichern).
- `skizzen-raum.js`: Baukörper rechnen, ohne DOM (auch in Node): Lageplan aus der Studie, was die Hand meint (`gemeint`), was aus alten Strichen wird (`ausStrichen`), Papier ↔ Meter, Haus in der Schreibweise von `machbarkeit-kern.js`.
- `skizzen-bauteile.js`: malt Lageplan und Baukörper; `skizzen-bauen.js`: die Hand mit dem Werkzeug und die Leiste am Haus; `skizzen-raumfeld.js`: das Modell daneben mit Zahlen, Regeln, Varianten und der Übergabe an die Studie.
- `skizzen-grundriss.js`: Wände rechnen, ohne DOM: aus einem Zug gerade Wände (`ausZug`), Anschlüsse und Umrisse, Räume, Sitz der Öffnungen, Verschieben mit den Nachbarn (`bewege`), Mengen, Körper für das Modell, vom Baukörper zu seinen Außenwänden (`vereint`, `ausUmriss`). `aufbauten-kern.js`: was ein Aufbau ist (Vorlagen, Schichten, Dicke, Schnitt, Kürzel, Produkte mit Mengen), ohne DOM; `aufbauten-dialog.js` und `aufbauten.css`: laden, sichern, Dialog, Auswahl aus der Produktbibliothek. `skizzen-waende.js`: die Hand für Wand, Decke, Fenster, Tür, ihre Leisten, Räume und Geschosse; `skizzen-bauen.js` ruft sie auf.
- `skizzen-marken.js`: die Marken. `skizzen-fassung.js`: ein neuerer Index unter der Skizze (rechnen ohne Datenbank).
- `skizzen-schrift.js`: die Handschrift für die Suche, bis auf das Bild und den Aufruf ohne DOM.
- `skizzen-laden.js` lädt dasselbe auf einer anderen Seite nach (Leitidee). Liste und Fassungen wie in `skizzenbuch.html`; der Test vergleicht beide.

**Eine Skizze ist eine Folge von Schritten**
- Gespeichert wird nie ein Bild, sondern jeder Schritt: `['+',ding]`, `['-',id]`, `['~',id,{…}]`, `['b',{…}]` (Blatt), `['x',id]`, `['s',{…}]` (Papier, Maßstab). Rückgängig ist ein neuer Schritt.
- Maße in Millimetern auf dem Papier. Ein Strich ist ein kurzer Text (`packe`, rund vier Zeichen je Punkt); Versetztes bekommt eine Matrix (`m`) statt neuer Punkte.
- Es gilt je Eigenschaft der Schritt mit der höheren Nummer (`nr`), auch bei Blättern: `d.stand` merkt sich für jedes Ding, welche Nummer welche Eigenschaft gesetzt hat. Mehrere Schritte einer Zeile ordnet `nummer(nr,k)`. Eigenes trägt bis zur Antwort der Datenbank eine vorläufige Nummer über allen anderen, in seiner Reihenfolge; `bestaetigt()` setzt die echte ein. So sehen alle am Ende dasselbe, gleich in welcher Reihenfolge etwas ankommt (`tests/office-skizzen-zu-zweit.test.mjs`).
- Was die Hand gerade bewegt, ist kein Schritt: `vorschau()` legt es über das Geltende und nimmt es wieder weg, `beiseite()` und `legeZurueck()` heben ein Ding auf, solange jemand daran arbeitet (Radieren, Text). Ein Schritt entsteht beim Loslassen.
- Wie hoch ein Ding liegt, trägt es selbst (`z`), eins über allem, was beim Zeichnen da war.

**Baukörper und Modell**
- Erst wählen, dann zeichnen: Ein Haus entsteht nur mit dem Werkzeug oder auf Wunsch («Als Baukörper»), nie von selbst aus Strichen.
- Ding `{a:'e',e:'haus',x,y,w,v (mm, ungedreht), d (Bogenmaß), g Geschosse, dach, n Neigung, first 'l'|'b', t Name, hg Geschosshöhe von Hand, gr Teile eines Winkels}`. `e` ist die Art des Bauteils. Bauteile liegen über Unterlagen und Flächen, unter allem Gezeichneten (`RANG`).
- Unterlage `{a:'u',art:'lage',studie,geo:[x links, y oben, Breite, Höhe in m, Norden],f:[[Art, Name, bleibt frei, Punkte in cm]]}`: eine Zeichnung vom Tag, an dem sie auf das Blatt kam. Gerechnet wird mit der Studie, wie sie jetzt ist; weichen beide ab, fragt `lageAlt`, und `lageplanHolen()` bringt die Unterlage auf den neuen Stand, ohne dass sich etwas verschiebt. `grund()` nimmt den Lageplan, sonst den Maßstab (`art:'frei'`, ohne Baurecht).
- Das Baurecht rechnet `machbarkeit-kern.js` (`pruefe`, `kennzahlen`). Was sich berührt, bekommt dieselbe `gruppe` und hält zu sich keinen Abstand. Liegt die zulässige Traufe knapp unter den gewünschten Geschossen, werden sie niedriger, nie unter 2,75 m.
- `skizzen-raumfeld.js` lädt nach: `machbarkeit-kern.js`, `machbarkeit-kosten.js`, `kosten-rechnen.js` beim ersten Baukörper oder Lageplan, `machbarkeit-3d.js` und `machbarkeit-3d.css` erst mit dem Feld. Die Fassungen stehen in der Datei; der Test vergleicht sie mit `machbarkeit.html`.
- Das Modell bekommt die Skizze als Bild auf den Boden (`ueber`); `karte()` malt nur dieses Bild neu. Griffe im Modell rufen `bauen.imRaum()` und ändern dieselben Dinge.
- Die Leisten richten sich nach der Breite des Tischs (`@container tisch`), nicht des Bildschirms. Ist er niedrig (Telefon quer), steht das Modell rechts statt unten.
- Geht das Modell auf, wird der Tisch schmaler. Liegt ein Haus noch so da, wie `zeigeBau()` es hingelegt hat (`nochGezeigt()`), passt es sich der neuen Breite an; hat jemand seither verschoben oder gezoomt, bleibt sein Ausschnitt, und nur ein gewähltes Haus rückt unter den Leisten hervor (`legeFrei()`).
- Übergabe: `state.varianten` der Studie, Kennung aus Skizze und Blatt, mit `server_revision` geschützt; zweimal übernommen bleibt es eine Variante. Offen in `machbarkeit.html`, holt sie den neuen Stand, sobald sie wieder zu sehen ist.

**Grundriss**
- Dinge: Wand `{a:'e',e:'wand',ax:[x0,y0,x1,y1] (Achse, mm),s (Dicke, mm),typ}`; Öffnung `{a:'e',e:'oeffnung',an (Wand),art:'fenster'|'tuer',x,y,w,v,d,bh,hh (m),sp,au}`, gerechnet als Meter entlang ihrer Wand, sodass sie mit ihr wandert; Decke `{a:'e',e:'decke',pl:[x,y,…],s,typ}`; Raum `{a:'e',e:'raum',x,y,t}` trägt nur den Namen, Fläche und Form entstehen aus den Wänden. Ohne `typ` gilt die eigene Dicke.
- Gerechnet wird in Metern, x nach Osten, y nach Norden. Punkte unter 6 cm Abstand sind eine Ecke (`NAH`); endet eine Achse innerhalb der Dicke einer anderen Wand, ist es ein Stoß.
- `raeume()`: Ein Kern, der frei in einem Raum steht, ist ein Loch in ihm (`loecher`) und kein eigenes Haus. Ob ein Punkt im Raum liegt, sagt `imRaum()`, wo eine Wand ins Freie geht, `freieSeite()`; beides nie aus der Wandmitte raten.
- `bewege()` kennt drei Griffe: quer, eine Ecke, eine Länge. Nichts wird dabei schief: Eine neue Länge schiebt die Wand am Ende im Ganzen, anstoßende Wände werden in ihrer Richtung länger oder kürzer. Was danach aus den Öffnungen wird, sagt `mitWand()` (bleibt, rückt höchstens um seine Breite, oder fällt weg), was aus der Decke, `mitDecken()`. Hand und Worte nehmen dieselben Regeln.
- Eine Öffnung endet spätestens unter der Decke (`lichte()`), in der Eingabe wie in den Mengen.
- Wände malt das Blatt auf einmal (`grundriss` in `skizzen-bauteile.js`), deshalb plant die Tafel bei jeder Änderung an ihnen das ganze Bild neu. Ab 80 Bildpunkten je Meter und in 1:50 auf dem Papier stehen die Schichten da. Häuser, in denen Wände stehen, zeigen nur ihren Umriss (`huellen`).
- Geschoss ist eine Eigenschaft des Blatts: `ge` (0 = EG), `gh` Höhe von Boden zu Boden in Metern. `verdeckt()` in `skizzen-malen.js` legt Blätter über dem Geschoss des aktiven Blatts beiseite, ohne sie auszublenden; in der Ausgabe zählt `nurGeschoss`. `geschosse()` und `gebaut()` in `skizzen-raum.js` stapeln sie für Modell und Mengen; mehrere Blätter für ein Geschoss sind Varianten.
- Höhe einer Wand: Geschosshöhe weniger die Decke darüber, sonst 30 cm. Ohne gezeichnete Decke steht das Geschoss im Modell auf einer Platte, die in keiner Menge vorkommt.
- Aufbauten eines Projekts stehen in `office_aufbauten` (Projektteam; Kürzel je Projekt einmal, `server_revision`, die letzten 20 Fassungen in `verlauf`; gelöscht wird nicht, nur archiviert). `typ` eines Bauteils ist die Kennung des Aufbaus oder einer Vorlage. Beim Öffnen und nach dem Sichern gleicht `angleichen()` die Dicken an, als stiller Schritt ohne Rückgängig. Eigene Skizzen ohne Projekt kennen nur Vorlagen und eigene Dicken.
- Produkte: in einer Schicht `produkt` und `pn`, an einer Öffnung `pr` und `pn`, an einem Raum `bb` und `wb` als `{id,n,f}` (Name und Farbe vom Tag der Wahl). `produkte()` rechnet Mengen: Schichten in Wänden je Wandfläche, auf und unter Decken je Raumfläche, der eigene Boden eines Raums geht vor. `insProjekt()` legt sie in `office_produkt_verwendungen` als «vorgeschlagen», Ort und ungefähre Menge nur in der Notiz (Mengen und Räume stehen in der Kostenberechnung); was dort schon steht, bleibt unberührt.
- Was gewählt ist (Bauteil, Aufbauten, Maße), steht je Gerät in `tba-skizze-stifte` unter `bau`.

**Treppe, Dach und Maßketten** (24.12.2026)
- Vier Dateien: `skizzen-treppen.js`, `skizzen-dach.js` und `skizzen-masse.js` rechnen ohne DOM, `skizzen-ausbau.js` ist die Hand dazu. `skizzen-bauen.js` hält beide Hände (`skizzen-waende.js` und diese) unter einer Leiste; was gewählt oder in der Leiste an der Reihe ist, entscheidet, welche zeichnet.
- Dinge: Treppe `{a:'e',e:'treppe',x,y,w,v,d (Kasten, mm),tf:'g'|'l'|'u'|'s',lb (m),tn,ta (nur wenn festgelegt),sp,ws}`; Dach `{a:'e',e:'dach',pl (Umriss der Außenwände),df:'flach'|'sattel'|'walm'|'pult',dn (Grad),ue (m),dr}`; Maßkette `{a:'e',e:'kette',ax}`. Ketten, die von selbst entstehen, sind eine Eigenschaft des Blatts: `mk` (1 außen, 2 innen).
- Keine Kette speichert eine Zahl. `gerechnet()` in `skizzen-bauteile.js` rechnet sie aus Wänden und Öffnungen, gemerkt, solange sich daran nichts ändert. Gerundet wird auf halbe Zentimeter; was übrig bleibt, trägt das längste Stück, nie eine Öffnung. `ueberstand()` sagt, wie weit Ketten und Dachrand über die Wände reichen; `inhalt()` und der Druck rechnen damit.
- Treppe: Steigungen aus der Geschosshöhe (Ziel 17,5 cm), Auftritt aus dem Schrittmaß 63 cm; nach 18 Steigungen ein Podest. Ändert sich `gh`, bleibt der Antritt liegen (`treppenNach()`). Die Decke darüber bekommt ein Loch (`treppenloch()`), das Blatt darüber zeigt die Treppe ganz.
- Dach: Jede Traufe trägt eine Ebene. Über einem Winkel ist das Dach das, was von den Dächern der Rechtecke oben liegt (`rechtecke()`, `oben()`); First, Grat und Kehle sind die Kanten zwischen verschiedenen Ebenen. Geht es nicht auf, ist das Ergebnis `null`, nie ein ungefähres Dach. `mitDecken()` nimmt es mit den Wänden mit; kommt ein Geschoss obendrauf, zieht es um (`geschossBlatt()`).
- Im Plan weichen Raumstempel und die Angabe am First den Linien aus (`stempelort()`, `dachangabe()`), Ketten im Haus den Öffnungen und Treppen (`innen()`). Eine Öffnung sitzt so, dass der Pfeiler zur Hausecke ein rundes Maß bekommt (`hausecke()`).
- Mit Worten: `treppe`, `dach` und `masse`. Wo eine Treppe steht, sucht `treppenplatz()`: an der Wand, frei von Türen, mit 90 cm vor der ersten Stufe und oben im Haus; ohne weitere Angaben über der Treppe des Geschosses darunter.

**Füllen, Symmetrie, Lineal, Spiegeln** (24.12.2026)
- `skizzen-hilfen.js` ist die Hand: der Griff der Achse, das Lineal, das Füllen. Achse und Lineal leben nur im Tisch; in die Schritte kommt, was damit gezeichnet ist. In `skizzen-tafel.js` greifen `achse` (Zwilling beim Zeichnen und Radieren, `mitZwilling()`) und `kante` (ein Strich läuft an der Kante des Lineals entlang, `uebernimm()` reicht den Zeiger weiter).
- `skizzen-fuellen.js` rechnet auf dem Bild, das man sieht: ohne Raster, Schrift und Maßketten (`nurLinien`). Ein 3-4-Abstand sagt, wie weit jeder Punkt von einer Linie ist; geflutet wird, wo mehr als die halbe Lückenbreite frei ist, danach wachsen die Fläche und alles andere aufeinander zu und treffen sich in einer Lücke in der Mitte. Dünne Linien zählen bis zu ihrer Mitte, voll gezeichnete Wände nicht. Läuft die Fläche aus, sucht `luecke()` auf dem breitesten Weg nach draußen die engste Stelle.
- Mit Maßstab gelten Öffnungen bis 1,25 m als geschlossen. Ein Ding `f` bekommt dafür `lo` (Löcher, gepackt wie `p`, andersherum gedreht), `fl` (gemessene Größe in mm²), `mu` (`s`, `x`), `ab` (Abstand der Schraffur) und `mw` (Winkel). Die Schraffur läuft durch das ganze Blatt, benachbarte Flächen stoßen ohne Versatz an.
- `skizzen-spiegel.js`: Striche, Formen und Flächen bekommen eine Matrix, Bauteile und Schablonen werden wirklich gespiegelt (`sp`, `s`, `au`, `dr`). Als Kopie: Eine Wand quer zur Achse, die an ihr endet, wird länger; was auf der Achse liegt oder drüben schon steht, gibt es nicht zweimal; Öffnungen finden ihre Wand auf der anderen Seite. Beim Bauen mit Symmetrie geht jeder Schritt durch dieselbe Rechnung (`beidseits()`).

**Bauen mit Worten**
- `skizzen-worte.js` übersetzt, ohne DOM: `beschreibe()` macht aus dem Blatt einen kurzen Stand in Metern (Kürzel W1, R1, O1, K1; im Grundriss am Haus ausgerichtet, im Lageplan nach der Himmelsrichtung, `nord` aus der Studie), `fuehreAus()` macht aus den Anweisungen wieder Bauteile, `unterschied()` sagt, was neu, anders oder weg ist. `TUN` sind alle Anweisungen; ein Test hält sie gleich mit dem Vertrag der Funktion.
- `skizzen-sagen.js`: die Zeile, das Mikrofon (`MediaRecorder` → `isabella-transcribe`, höchstens eine Minute), die Frage an `office-skizzen-ai` und das Zeichnen als ein Schritt. Gezeichnet wird auf dem Stand, der dann gilt; hat das Blatt gewechselt, geschieht nichts. Ein neues Geschoss oder der Grundriss zu einem Baukörper ist ein zweiter Schritt.
- `supabase/functions/office-skizzen-ai`: prüft Anmeldung, Mitgliedschaft und die Skizze unter RLS, zählt die Anfrage und fragt dann. `core.mjs` ist der Vertrag (Anweisungen, Grenzen, Anleitung für das Modell); nimmt der Anbieter das Schema nicht an, geht derselbe Vertrag als Text mit. Geprüft wird jede Antwort in `pruefeAntwort()`. Die Funktion schreibt nichts als den Verbrauch (`skizzen`).
- Das Modell rechnet keine Geometrie: Wo eine Tür sitzt, wie sich eine Wand verschiebt, ob ein Haus in das Baufenster passt (`platz()`), entscheidet der Browser. Was nicht aufgeht, kommt als Satz zurück; der Rest wird gezeichnet.

**Handschrift und Suche**
- `gruppen()` sucht je Blatt die geschriebenen Stellen. Gemessen wird in Bildpunkten beim Schreiben: Wie fein ein Strich gepackt ist, sagt den Zoom, bei dem er entstand (`feinheitVon`), deshalb ist dieselbe Handschrift auf einem Notizblatt und auf einem A0-Plan gleich groß. Lange gerade Striche, Schraffur, erkannte Formen und Marker fallen weg. Ob eine Stelle Schrift ist, entscheidet das Lesen.
- `bogen()` legt höchstens 60 Stellen auf ein Bild von 1536 × 1536 Punkten, jede mit Nummer und in gleicher Buchstabenhöhe; `lies()` schickt es an `office-skizzen-ai` (`lesen`). Zurück kommt je Nummer ein Text, leer bei Gezeichnetem.
- Eine Stelle erkennt man an den Kennungen ihrer Striche (`m`). Wandert sie, bleibt sie gelesen; kommt ein Strich dazu, wird nur sie neu gelesen. `packe()` schreibt `lesetext` (eine Zeile je Stelle) und in `merkmale` dazu `stellen` (Blatt, Kasten in mm, `m`) und `ohne` (angesehen, keine Schrift).
- Gelesen wird 40 Sekunden nach dem letzten Strich, beim Schließen, beim Suchen und beim Öffnen, wenn noch etwas offen ist. Ohne Netz oder Guthaben wird es beim nächsten Mal nachgeholt.
- `suche()` prüft eine Zeile der Übersicht und nennt die Stelle, `finde()` sucht in der offenen Skizze; `zeigeStelle()` führt hin.

**Stifte auf jedem Gerät**
- `holeSatz()` fragt beim Öffnen und wartet höchstens 0,9 Sekunden. Es gilt der jüngere Stand nach der Uhr der Datenbank (`updated_at`, vom Trigger); was hier inzwischen verstellt wurde, bleibt. Hatte ein Gerät schon einen eigenen Satz, holt ihn «Rückgängig» zurück. Gesichert wird zweieinhalb Sekunden nach einer Änderung und beim Schließen.

**Marken**
- Ding `{a:'m',x,y,nr,t,ref:{art:'aufgabe'|'klaerung'|'frage',id},erledigt}`. Was daraus geworden ist, steht im Planner und in den Listen; die Marke liest es beim Öffnen und beim Zurückkommen (`frisch`) und schreibt nur `erledigt`, als stiller Schritt ohne Rückgängig.
- Aufgabe: `isabella_tasks` mit `metadata.skizze={id,marke,nr}`, Person in `minds_work_task_assignees`, Ausschnitt als Anhang (`…/tasks/<Aufgabe>/…-marke-<nr>.jpg`). Listenzeile: `daten.skizze` mit demselben Inhalt; sonst nur Felder aus `projektdokumente-kern.js` (der Test vergleicht).
- Zurück: `skizzenbuch.html?projekt=…&skizze=…&marke=…`; in der App `postMessage({tbaOfficeTool:'oeffnen',kind:'skizzen',…})`. Weitere Adressen: `datei` (Datei als Unterlage), `plan` (Plannummer, letzter Index), `lageplan` (Studie der Machbarkeit). In der Karte einer Aufgabe, die aus einer Marke kommt: `app/aufgabe-skizzen.js` (Ausschnitt und Weg zurück). Sonst kennt keine Karte das Skizzenbuch: Es ist zum Denken und Sprechen da und ersetzt keinen Plan; `tests/office-karten-werkzeuge.test.mjs` hält das fest.

**Neuer Index**
- `neuere()` vergleicht Nummer und Index der Unterlagen mit den letzten Ständen (`skizzen-auswahl.js`), der Rang kommt aus `plankopf-kern.js`. `tausch()` hält Lage und Maß; ein anderes Blattformat wird im selben Verhältnis umgerechnet. Die gelben Felder kommen aus demselben Vergleich wie im Austausch (`plan-vergleich.js`).

**Daten**
- `office_skizzen`: eine Zeile je Skizze, entweder `project_id` (Projektteam) oder `eigen` (nur die Person, auch kein Admin). `vorschau` ist ein kleines JPEG für die Übersicht, `merkmale` nennt Striche, Blätter, Maßstab, Pläne und Dateien, `lesetext` alles Geschriebene, eine Zeile je Stelle. `updated_at` ändert sich, wenn jemand zeichnet, benennt, anheftet oder ablegt, nicht beim Auffrischen von Bild und Suchtext.
- `office_einstellungen`: was eine Person an einem Werkzeug eingestellt hat, je Schlüssel eine Zeile, die nur sie sieht.
- `office_skizze_schritte`: nur anfügen. `kennung` vergibt das Gerät; derselbe Stapel kommt nie doppelt an (`on conflict do nothing`).
- Stapel gehen nach knapp einer Sekunde hinaus und liegen bis zur Bestätigung in IndexedDB (`tba-skizzen`), neue Unterlagen ebenso. Fremdes kommt über Realtime, sonst alle 25 Sekunden und beim Zurückkommen.
- Unterlagen einer Projektskizze sind Dateien des Desktops (Ordner «Skizzen», `metadata.skizzen`), die einer eigenen liegen unter `<Person>/personal/skizzen/…`.

**PDF**
- `skizzen-ausgabe.js` gibt `skizzen-malen.js` eine Zeichenfläche, die PDF schreibt (`pdfFlaeche`): Striche als Flächen, das Korn des Bleistifts als Kachel. Der Plan darunter ist die eingebettete Originalseite (pdf-lib, erst beim Ausgeben geladen, mit Prüfsumme), auch bei gedrehten Seiten.

**Tests:** `tests/office-skizzen{,-raum,-grundriss,-worte,-schrift}.test.mjs`, `tests/browser/office-skizzen{,-raum,-grundriss,-sagen,-schrift}.chromium.mjs`, `tests/sql/office-{skizzen,einstellungen}-acceptance.sql`.
