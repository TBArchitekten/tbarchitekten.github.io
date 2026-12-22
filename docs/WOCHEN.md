# Das Büro nach Wochen

Seit 22.12.2026. Werkzeuge → **Das Büro nach Wochen**. Alle aktiven Projekte stehen untereinander, die Kalenderwochen nebeneinander. Gezählt wird aus den Terminplänen; hier trägt niemand etwas ein.

## Was die Tafel zeigt

- **Säulen:** wie viele Vorgänge in der Woche laufen. Dunkel ist, was das Büro tut (ARC, Projektleitung, Büroleitung, Bauleitung, Projektteam), hell ist, was bei anderen liegt: Auftraggeber, Fachplaner, Behörden, Firmen.
- **Schwarze Raute:** eine Abgabe. Etwas verlässt das Büro, oder eine Besprechung braucht fertige Unterlagen. Was Fachplaner liefern, zählt nicht dazu.
- **Violette Raute:** eine Entscheidung des Auftraggebers, auch eine Freigabe oder die Beauftragung eines Fachplaners.
- **Schraffierte Woche:** Betriebsferien. Die laufende Woche ist blau hinterlegt.
- «Quartal», «Halbjahr» und «Jahr» ändern den Zeitraum; «Meine» zeigt die Projekte, in deren Team man ist.

Gezählt werden Vorgänge, nie Stunden und nie Personen. Zwei Projekte in derselben Phase zur selben Zeit sind normal: Das Office zeigt es und warnt nicht.

## Eine Woche ansehen

Ein Klick auf eine Woche zeigt darunter je Projekt, was fällig ist, was im Büro läuft und worauf das Projekt wartet. Mit ‹ und › geht es Woche für Woche weiter.

## Entscheidungen der Auftraggeber

Je Projekt, zuerst, was nicht warten kann. «Kann 3 Arbeitstage warten» heißt: So lange verschiebt sich das Ende nicht. **Als Text kopieren** gibt die Liste nach Datum für eine Nachricht an den Auftraggeber; der Puffer bleibt im Büro.

## Beim Anlegen eines Projekts

Der Projektbeginn zeigt neben der Vorschau, was zur gleichen Zeit in anderen Projekten läuft und welche Abgaben in dieselbe Woche fallen.

## Technik

- `wochen.html` mit `wochen.js`, die Tafel in `wochen-bild.js` (auch im Projektbeginn), gerechnet in `wochen-kern.js` ohne DOM und Netz. Was eine Abgabe oder eine Entscheidung ist, sagt `projekt-check-kern.js`; den Puffer rechnet `terminplan-planning.js`.
- Erledigte Vorgänge zählen nicht. Ein Bauzeitenplan im Entwurf zeigt seine Meilensteine, seine Vorgänge zählen erst nach der Freigabe.
- Liest nur `office_projects` und `office_terminplan_instances`.
