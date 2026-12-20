// Anleitung Planner LPH 5 · Abgaben A6 und A7 (Deutsch). Siehe de.mjs.
export default {
'L5.GRU.3':{
  zweck:'Im Endstand kommen die Hinweise des Auftraggebers und die Ergebnisse des Planlaufs 02 in die Grundrisse. Danach werden sie nur noch geprüft (L5.A6.PRF) und mit M07 ausgegeben.',
  pp:{
    '01':'Jeder Prüfhinweis (L5.A5.ABS) und jeder Punkt des Planlaufs 02 (L5.KOL.3), der die Grundrisse betrifft, ist eingearbeitet.',
    '02':'Raumstempel und Bodenbeläge zeigen, was der Auftraggeber entschieden hat. Ein alter Belag im Raumstempel landet sonst im Leistungsverzeichnis.',
    '03':'Den Status «zur Ausführung» bekommt der Plan erst mit der Ausgabe M07 (L5.PLI.1-04). Bis dahin ist er «zur Abstimmung».'
  }
},
'L5.SCH.3':{
  zweck:'Die Schnitte im Endstand: mit den Hinweisen des Auftraggebers und den Endständen der Fachplanung.',
  pp:{
    '01':'Was Prüfhinweise und Planlauf 02 an Höhen, Aufbauten oder Treppen ändern, wird in jedem betroffenen Schnitt nachgeführt.',
    '02':'Höhen und Aufbauten stimmen mit den Endständen von Tragwerk und Technik überein: Decke nach dem Schalplan, Kanal nach dem Plan der Lüftung.'
  }
},
'L5.ANS.3':{
  zweck:'Die Ansichten im Endstand: mit den Entscheidungen zu Materialien und Farben und den Endständen der Elemente.',
  pp:{
    '01':'Materialien und Farben so, wie der Auftraggeber entschieden hat (Entscheidungsliste, Mustermappe). Die Codes bleiben dieselben wie in den Details.',
    '02':'Fenster, Sonnenschutz und Spenglerarbeiten im Endstand: Die Ansicht zeigt, was ausgeschrieben wird.'
  }
},
'L5.TXT.1':{
  zweck:'Die HOAI verlangt die Ausführungsplanung «zeichnerisch und textlich» (LPH 5 a). Der textliche Teil beschreibt, was die Pläne nicht zeigen: Qualitäten, Materialien, Oberflächen, Toleranzen. Aus ihm entstehen in der LPH 6 die Leistungsbeschreibungen (HOAI LPH 6 b).',
  pp:{
    '01':'Je Gewerk: Qualität, Material, Oberfläche, Toleranz. Kurz und eindeutig, so dass der Text ins Leistungsverzeichnis übernommen werden kann.',
    '02':['Was entschieden ist, steht mit seinem Code aus Entscheidungsliste und Produktbibliothek. Was offen ist, beschreiben wir als Leitfabrikat «oder gleichwertig», mit den Kriterien, an denen sich die Gleichwertigkeit messen lässt.','Fliese «BO-02»: entschieden laut Entscheidungsliste, Produkt aus der Produktbibliothek. Armatur im Bad des Obergeschosses: offen, Leitfabrikat mit Kriterien wie Ausladung, Durchfluss und Oberfläche.'],
    '03':'Die Anforderungen an jedes Bauteil kommen aus Genehmigung, Energienachweis, Schall- und Brandschutz. Sie gehören in den Text, damit das Leistungsverzeichnis sie verlangt und die Bieter sie kalkulieren.',
    '04':'Wir ordnen die Angaben den künftigen Vergabeeinheiten zu. So beginnt die LPH 6 nicht mit dem Sortieren.',
    '05':'Ein öffentlicher Auftraggeber muss produktneutral ausschreiben; ein Leitfabrikat nennt er nur ausnahmsweise und mit dem Zusatz «oder gleichwertig» (vgl. VOB/A § 7 Abs. 2). Dann beschreiben wir Eigenschaften statt Produkte (Parameter P-AGT).',
    '06':'Ein Raumbuch in detaillierter Form fortzuschreiben ist eine Besondere Leistung der LPH 5 (HOAI Anlage 10). Nur wenn es beauftragt ist (P-RBU), schreiben wir es fort; sonst genügen Pläne und Bauteilbeschreibung.'
  }
},
'L5.A6.PRF':{
  zweck:'Die letzte Prüfung vor der Ausgabe: Ist die Ausführungsplanung vollständig, widerspruchsfrei und ausführungsreif? Die HOAI nennt das Ziel: «bis zur ausführungsreifen Lösung» (LPH 5 a).',
  pp:{
    '01':'Gegen Planliste, Detailliste und Elementlisten: Nichts fehlt, nichts ist doppelt.',
    '02':'Pläne, Fachpläne und Texte sagen dasselbe. Der Schnitt zeigt die Decke des Schalplans, der Text das Material des Details.',
    '03':'Ausführungsreif heißt: Für jede Leistung lässt sich ein Leistungsverzeichnis aufstellen, ohne dass der Bieter raten muss. Wo das nicht geht, ist die Planung nicht fertig.',
    '04':'Ein letzter Abgleich mit Genehmigung und Auflagen (L5.GRL.1). Was abweicht, ist genehmigt oder beantragt.',
    '05':'Was bleibt offen – für die LPH 6 (Leistungsverzeichnisse), 7 (Vergabe) und 8 (Ausführung)? Eine Liste mit Zuständigkeit; sie geht in den Phasenabschluss (L5.PAB.1).'
  }
},
'L5.PLI.2':{
  zweck:'Bevor die Pläne hinausgehen, wird die Planliste endgültig: jeder Plan mit gültigem Index, Datum und Status.',
  pp:{
    '01':'Jeder Plan steht mit dem Index, der ausgegeben wird, und seinem Datum in der Liste. Plan und Liste stimmen überein.',
    '02':'Nur geprüfte Pläne bekommen den Status «zur Ausführung» (L5.A6.PRF). Ein Plan, der noch «zur Abstimmung» ist, geht mit diesem Status hinaus – oder gar nicht.',
    '03':'Je Empfänger: welche Pläne, in welchem Format. Der Verteiler steht in den Listen des Projekts.',
    '04':'Ältere Stände werden als ungültig gekennzeichnet und archiviert. Auf der Baustelle darf nur der gültige Stand liegen.'
  }
},
'L5.A6.AUS':{
  zweck:'Mit M07 ist die koordinierte Ausführungsplanung zur Ausgabe bereit. Sie geht an Auftraggeber und Fachplaner und ist die Grundlage der Leistungsverzeichnisse (LPH 6). Das ist noch nicht das Ende der Ausführungsplanung: Während Vergabe und Ausführung wird sie fortgeschrieben (Abgabe A7).',
  pp:{
    '01':'Ausgabe an Auftraggeber und Fachplaner, mit der Planliste. Die Planliste ist das Inhaltsverzeichnis: Wer sie hat, weiß, was gilt.',
    '02':'Welcher Planstand Grundlage der Leistungsverzeichnisse ist, halten wir fest – Index je Plan. Ändert sich später ein Plan, sieht man, welches Leistungsverzeichnis betroffen ist. Für den Auftraggeber legen wir den Stand in Pages als Planstand an.'
  }
},
'L5.PAB.1':{
  zweck:'Nach der Ausgabe schließen wir die Phase im Office ab: offene Punkte übergeben, Phasenwechsel, Projektwissen. Und wir sagen der Bibliothek, was sich im Projekt nicht bewährt hat – so wird der Muster-Planner besser.',
  pp:{
    '01':'Was offen ist (L5.A6.PRF-05), geht an die, die es erledigen: Vergabe, Objektüberwachung, Fachplaner – jeweils mit Termin.',
    '02':'Der Phasenwechsel im Office führt Schritt für Schritt durch: Freigabe und Beauftragung, offene Punkte, Kosten festhalten, Honorar im Controlling, Terminplan und Aufgaben der nächsten Phase und den «Phasenabschluss» im Projektwissen. Jeder Schritt zeigt seinen Stand aus dem Werkzeug, in dem er erledigt wird.',
    '03':'Beschlüsse und Entscheidungen der LPH 5 stehen im Projektwissen. Wer in der LPH 8 fragt, warum etwas so geplant ist, findet dort die Antwort.',
    '04':'Hat ein Prüfpunkt nicht gepasst oder gefehlt? Dann geht ein Vorschlag an die Bibliothekspflege, mit dem Code des Prüfpunkts. Die Vorlage selbst ändert nur die Bibliothekspflege.'
  }
},
'L5.FOR.1':{
  zweck:'Nach der Vergabe stehen die Firmen und ihre Fabrikate fest. Die Ausführungsplanung wird darauf fortgeschrieben – eine Grundleistung der LPH 5 (e), die erst während der Ausführung anfällt. Im Muster-Terminplan ist sie optional; ob sie im Projekt ansteht, hält der Parameter P-FOR fest. Ist sie vertraglich ausgeschlossen oder nicht erforderlich, entfallen die Karten der Abgabe A7 bis auf L5.MWP.1.',
  pp:{
    '01':'Was hat die Vergabe ergeben? Auftrag, angebotene Fabrikate, zugelassene Nebenangebote. Die Vergabevermerke der LPH 7 sagen es.',
    '02':'Pläne und Details werden auf die beauftragten Systeme angepasst: das Fensterprofil des Auftragnehmers, das Dachsystem, die Befestigung der Fassade.',
    '03':'Jede Änderung bekommt einen Index und eine Begründung. Kostet sie etwas, halten wir die Kostenwirkung fest.',
    '04':'Die Fachplaner erfahren, was sich geändert hat – ein anderes Fenster kann einen anderen Anschluss für die Elektrik brauchen.'
  }
},
'L5.A7.AUS':{
  zweck:'Mit M08 bekommen die Firmen den fortgeschriebenen Ausführungsstand. Jede Firma bekommt, was für ihr Gewerk gilt – und nur das.',
  pp:{
    '01':'Nur die Pläne, die ihr Gewerk betreffen, mit dem gültigen Index. Zu viele Pläne sind fast so schlimm wie zu wenige: Die Firma sucht sich den falschen heraus.',
    '03':'Ungültige Stände holen wir zurück oder kennzeichnen sie als ungültig. Auf der Baustelle darf nur ein Stand liegen.'
  }
},
'L5.MWP.1':{
  zweck:'Firmen legen für manche Bauteile Montagepläne vor: Fenster, Fassade, Stahlbau, Treppen, Schreinerarbeiten. Die HOAI verlangt, dass wir erforderliche Montagepläne der von uns geplanten Baukonstruktionen und baukonstruktiven Einbauten auf Übereinstimmung mit der Ausführungsplanung überprüfen (LPH 5 f). Pläne Dritter für Anlagen, die nicht in den anrechenbaren Kosten erfasst sind – etwa Werkstatt- oder Aufstellungspläne nutzungsspezifischer Anlagen –, zu prüfen und anzuerkennen, ist dagegen eine Besondere Leistung.',
  pp:{
    '01':'Wir prüfen die Montagepläne der Bauteile, die wir geplant haben. Die Montage- und Werkstattpläne der Technischen Ausrüstung prüft deren Fachplanung (HOAI Anlage 15 LPH 5 f).',
    '02':'Stimmt der Plan mit unserer Ausführungsplanung überein: Maße, Anschlüsse, Materialien, Oberflächen? Wir prüfen nicht die Statik der Firma und nicht ihre Fertigung.',
    '03':'Jeder geprüfte Plan bekommt einen Vermerk mit Datum: freigegeben, freigegeben mit Anmerkungen oder nicht freigegeben. Ohne Vermerk weiß die Firma nicht, ob sie fertigen darf.',
    '04':'Im Anschreiben steht: Die Prüfung ersetzt nicht die Verantwortung der Firma für ihre Planung. Sonst glaubt die Firma, wir hätten ihre Konstruktion übernommen.',
    '05':'Die Prüffrist steht im Vertrag der Firma oder im Terminplan. Wer zu spät prüft, verschiebt die Fertigung – und den Bauablauf.'
  }
},
'L5.FOR.2':{
  zweck:'Während der Ausführung kommen Rückfragen und Änderungen von der Baustelle. Wir arbeiten sie in die Ausführungsplanung ein, damit die Pläne bis zuletzt stimmen.',
  pp:{
    '01':'Rückfragen der Objektüberwachung und der Firmen sammeln wir an einer Stelle (Fragenliste), mit Datum und Antwort.',
    '02':'Geänderte Pläne bekommen einen Index und gehen an die, die sie brauchen – nicht an alle.',
    '03':'Betrifft eine Änderung einen Fachplaner, wird er einbezogen, bevor der Plan hinausgeht.',
    '04':'Kostet eine Änderung Geld oder Zeit, erfährt es der Auftraggeber, bevor sie gebaut wird.'
  }
},
'L5.A7.ABS':{
  zweck:'Mit M09 ist der Folgeplanlauf dokumentiert. Was offen ist, übernimmt die Objektüberwachung.',
  pp:{
    '01':'Die Planliste zeigt jede Ausgabe an die Firmen: welcher Plan, welcher Index, wann, an wen.',
    '03':'Offene Punkte gehen an die Objektüberwachung (LPH 8), mit Zuständigkeit und Termin.'
  }
}
};
