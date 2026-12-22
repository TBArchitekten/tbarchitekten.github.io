# Machbarkeit

Seit 22.12.2026. Was passt auf dieses Grundstück? Vom Lageplan bis zu den A3-Blättern für den Auftraggeber, alles im Office. Öffnen: im Projekt über «+» den Reiter **Machbarkeit** aufnehmen, oder Werkzeuge → **Machbarkeit** und das Projekt wählen. Ein Projekt kann mehrere Studien haben.

## 1 Grundstück

- **Unterlage:** Lageplan oder Bebauungsplan (PDF oder Bild) vom Desktop des Projekts wählen oder hochladen. Danach **Maßstab setzen**: zwei Punkte anklicken, deren Entfernung bekannt ist, möglichst weit auseinander.
- **Oder DXF einlesen:** Geschlossene Linienzüge kommen als Flächen, nach ihrer Ebene erkannt (Grundstück, Baugrenze, Straße, Nachbar, Zone). Die Koordinaten bleiben für die Ausgabe erhalten.
- **Flächen:** Grundstück, Baufenster, Zone mit eigener Höhe, Straße, Wasser, Grün, Nachbarhaus, Weg, Höhenpunkt. Rechtecke lassen sich danach auf den Zentimeter eintragen; die erste Ecke bleibt stehen.
- **Kein Bebauungsplan?** «Baufenster aus dem Grundstück» rückt drei Meter ein.
- **Gefälle:** Höhenpunkte setzen. Für die Abstandsflächen zählt das Gelände in der Mitte des Hauses.
- **Norden:** den Nordpfeil im Plan nachziehen.

Leere Fläche ziehen verschiebt den Plan, Mausrad oder zwei Finger vergrößern, Umschalttaste zeichnet rechtwinklig, Alt schaltet das Fangen ab, ⌘Z nimmt zurück.

## 2 Festsetzungen

**Lesen lassen:** Das Office liest Bebauungsplan, Textteil und örtliche Bauvorschriften und nennt jede Festsetzung mit Ziffer, Seite und wörtlichem Zitat. Was es nicht belegen kann, lässt es weg. Aus gescannten Plänen liest es das Bild; dann steht dabei, dass man hinsehen soll. «Stelle ansehen» öffnet die Seite.

**Gerechnet wird nur, was mit «Stimmt» bestätigt ist.** Höhen, Wohnungszahl und Zonen gehören zu einem Baufenster; die Zuordnung lässt sich ändern. Eigene Zeilen gehen immer, etwa bei einer Umgebung nach § 34.

Höhen stehen in m ü. NN. Sind sie «über Straße» festgesetzt, gehört die Bezugshöhe zu «Lage und Recht».

## 3 Varianten

**Was zählt hier?** Fläche, Blick, Licht zwischen den Häusern, Sonne, Freiraum, Kompaktheit, jeweils von «egal» bis «sehr wichtig». Für den Blick zeigt man im Plan, wohin das Haus schauen soll.

**Varianten suchen** prüft einige Zehntausend: Länge, Breite, Lage im Baufenster, Dachneigung, Firstrichtung, auf Wunsch Vorbauten; die Traufe so hoch, wie Baurecht und Abstandsflächen es zulassen. Übrig bleiben bis zu fünf: je die beste mit mindestens 100, 95, 90, 85 und 80 % der größten Fläche. Unter jeder steht, was der Schritt kostet und was er bringt.

**Behalten und ändern:** Wer an einem Vorschlag etwas ändert oder ein Haus im Plan zieht, arbeitet an einer eigenen Variante weiter. Rechts steht sofort, welche Regel nicht mehr passt und um wie viel; «So hoch wie möglich» setzt die Traufe neu. Eine Fläche über einer niedrigeren Zone steht als Befreiung da.

**Sonne und Schatten** zeigen den 21. März, den 21. Juni und den 21. Dezember zu jeder Stunde.

## 4 Blatt

A3 quer: Baurecht, Varianten im Vergleich, Empfehlung, Zeit und Kosten. Der Satz zur Empfehlung entsteht aus den Zahlen und lässt sich überschreiben; die Leitidee steht auf Wunsch dabei. Die Zeit kommt aus den Terminplänen des Büros, die Kosten aus Kennwerten eigener Projekte (KG 300 und 400 je m² BGF, netto).

**Mitnehmen:** PDF über «Drucken» (A3, ohne Ränder), DXF mit Ebenen und 3D-Flächen, IFC4 mit Geschossen und Volumen für Archicad. «In die Angaben übernehmen» trägt Fläche und Wohnungen im Projekt ein, als angenommen.

## Wie gerechnet wird

- **BGF:** Außenmaß je Ebene, im Dach dort, wo 2,30 m lichte Höhe stehen. GRZ und GFZ gelten je Grundstück; mehrere Flurstücke zählen nur mit Baulast zusammen.
- **Abstandsflächen:** Baden-Württemberg nach § 5 LBO (Fassung 16.03.2026): 0,4 der Wandhöhe, mindestens 2,50 m, Giebel zu einem Viertel, Dächer über 45° zu einem Viertel. Bayern nach Art. 6 BayBO (geltend ab 01.05.2026): 0,4 H, mindestens 3 m, Dächer bis 70° zu einem Drittel, auch am Giebel. Andere Länder nach der Musterbauordnung, zur Prüfung.
- **Verbauung:** Winkel vom Fenster im EG zur Oberkante der Wand gegenüber.
- **Sonne:** Sonnenstand ab 7° Höhe, mindestens 10° zur Wand, mit Nachbarhäusern.

An einer eigenen Studie des Büros abgeglichen: Die Flächen von fünf Varianten stimmen auf ein Prozent, die Verbauung auf ein Grad, die Sonne auf rund eine halbe Stunde. Es ist eine erste Antwort und ersetzt keine Prüfung des Baurechts.

## Technik

`machbarkeit-kern.js` (Geometrie, Recht, Suche, ohne DOM), `machbarkeit-bild.js` (Lageplan, Ansicht, Punktbild, DXF, IFC), `machbarkeit-zeichnen.js`, `machbarkeit-blatt.js`, `machbarkeit.js`; Funktion `office-machbarkeit-ai` (liest, schreibt nichts); Tabelle `office_machbarkeiten` mit Revision. Der Assistent kennt die jüngste Studie beim Terminplan.
