# Terminplan festlegen

Seit 22.12.2026, für die Terminpläne der Planung (LPH 1 bis 5). Ein Terminplan nützt, wenn er fest bleibt: Das Büro stellt ihn auf, stimmt ihn mit den Fachplanern ab, legt ihn fest und teilt ihn dem Auftraggeber mit. Danach wird nach ihm gearbeitet.

## Ablauf

1. **Vorschlag.** Ein neuer Terminplan ist ein Vorschlag aus dem Muster und lässt sich frei ändern.
2. **«Festlegen …»** (über dem Plan): mit wem er abgestimmt ist und, falls schon geschehen, wann ihn der Auftraggeber bekam. Das Office hält die Termine als Fassung 1 fest (Basisplan). Festlegen kann die Projektleitung oder ein Admin; hat das Projekt noch keine Leitung, das Team.
3. **Danach** lassen sich Stand, Ist-Termine und Texte weiter eintragen. Verschiebt jemand einen Termin, nimmt der Plan die Änderung zurück und fragt, warum er sich ändern soll.
4. **«Neue Fassung …»** nur mit einem Grund (Genehmigung später, andere Aufgabe). Solange sie in Arbeit ist, sind die Termine frei; die Leiste zeigt, welche Meilensteine sich gegenüber der festgelegten Fassung verschieben. «Fassung 2 festlegen …» hält sie fest, «Verwerfen» bringt die alten Termine zurück.

Eine einzelne Entscheidung oder ein verspäteter Beitrag verschiebt den Terminplan also nicht. Unter «Braucht Sie» steht, wie lange eine Entscheidung warten kann, ohne dass sich das Ende verschiebt.

## Was in Deutschland üblich ist

- HOAI Anlage 10: In der LPH 2 entsteht ein Terminplan mit den wesentlichen Vorgängen der Planung und des Baus, in LPH 3 und 5 wird er fortgeschrieben, in LPH 6 entsteht der Vergabeterminplan, in LPH 8 wird überwacht.
- Verglichen wird Soll mit Ist: die festgelegten Termine mit dem, was geschah. Darum bleibt die alte Fassung erhalten.
- Eigene Freigaben haben der Bauzeitenplan und der Vergabeterminplan («Freigeben»).

## Technik

`terminplan-festlegen.js`: Fassung und Verlauf in `state.project.freigabe`, die Termine im Basisplan (`terminplan-planning.js`). Der Editor prüft vor jedem Speichern, ob sich an einem festen Plan ein Termin, eine Verknüpfung oder die Liste der Vorgänge ändert.
