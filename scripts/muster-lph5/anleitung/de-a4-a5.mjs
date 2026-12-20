// Anleitung Planner LPH 5 · Abgaben A4 und A5 (Deutsch). Siehe de.mjs.
export default {
'L5.GRU.2':{
  zweck:'Im Arbeitsstand 02 kommen die Ergebnisse des Planlaufs 01 und der Ausbau in die Grundrisse. Damit sind sie die Grundlage für die abgestimmten Fachbeiträge und für die Prüfung durch den Auftraggeber.',
  pp:{
    '01':'Jeder Punkt der Klärungsliste, der unsere Grundrisse betrifft, ist eingearbeitet (L5.KOL.2). Die Liste zeigt, welcher Punkt in welchem Plan gelöst ist.',
    '02':'Schächte, Vorwände, Schlitze und Durchbrüche nach dem abgestimmten Stand (L5.SDP.1). Ab hier zählt jeder Zentimeter: Was jetzt nicht stimmt, wird betoniert.',
    '03':'Der Grundriss zeigt den Ausbau: Bodenbeläge, Wandbekleidungen, abgehängte Decken – mit Verweis auf die Ausbaupläne (L5.INA.1).',
    '04':'Küche, Einbauschränke und Sanitärgegenstände lagerichtig. Ihre Anschlüsse planen die Fachplaner danach; eine verschobene Küche verschiebt Leitungen.',
    '05':'Barrierefreiheit, wo die BayBO sie verlangt oder sie vereinbart ist (für Wohnungen DIN 18040-2): Bewegungsflächen, Türbreiten, schwellenlose Übergänge.'
  }
},
'L5.SCH.2':{
  zweck:'Im Arbeitsstand 02 zeigen die Schnitte das Tragwerk nach den Plänen der Tragwerksplanung, die Aufbauten nach den Leitdetails und die Trassen der Technik. Hier zeigt sich, ob alles in die Höhe passt.',
  pp:{
    '01':'Decken, Unterzüge und Wände nach den Positions- und Schalplänen der Tragwerksplanung – nicht mehr nach unserer Annahme aus dem Arbeitsstand 01.',
    '02':'Die Aufbauten folgen den Leitdetails (L5.LDT.1) und den Lösungen des Planlaufs 01. Eine Änderung im Aufbau ändert die Höhe; sie wird in allen Schnitten nachgeführt.',
    '03':'Lüftungskanäle, Leitungstrassen und abgehängte Decken mit ihren Höhen. Ob die lichte Raumhöhe reicht, sieht man nur hier.',
    '04':'Treppen mit Steigungen, Podesten, Geländer- und Durchgangshöhen – geprüft gegen das Tragwerk, etwa gegen Deckenrand und Unterzug.'
  }
},
'L5.ANS.2':{
  zweck:'Die Ansichten im Arbeitsstand 02 übernehmen die Elementplanung der Fenster und alles, was die Technik an der Fassade und auf dem Dach braucht.',
  pp:{
    '01':'Die Fassadenteilung folgt der Fenster- und Außentürliste (L5.FEN.1): gleiche Nummern, gleiche Maße.',
    '02':'Lüftung, Abgas und Entwässerung brauchen Öffnungen in Fassade und Dach. Wir zeichnen sie ein und stimmen ihre Lage gestalterisch ab – sonst bestimmt die Technik die Fassade.',
    '03':'Sonnenschutz, Absturzsicherungen und Geländer sind in der Ansicht sichtbar und prägen sie. Sie gehören in den Arbeitsstand 02, nicht erst in den Endstand.'
  }
},
'L5.FEN.1':{
  zweck:'Die Fenster- und Außentürliste beschreibt jedes Element: Maß, Öffnungsart, Material und alle Anforderungen. Sie ist die Grundlage des Leistungsverzeichnisses Fenster – meist eines der ersten, weil Fenster lange Lieferzeiten haben.',
  pp:{
    '01':'Jede Position aus den Grundrissen steht in der Liste: Nummer, Rohbaumaß, Öffnungsart, Material, Profil. Liste und Plan müssen übereinstimmen; das prüft L5.A4.PRF.',
    '02':['Je Element: Wärmeschutz nach dem Energienachweis, Schallschutz, wo gefordert, Einbruchhemmung als Widerstandsklasse nach DIN EN 1627, wenn vereinbart, dazu Absturzsicherung und Barrierefreiheit. Fehlt eine Anforderung, bietet der Fensterbauer seinen Standard an.','Terrassentür im Erdgeschoss: Widerstandsklasse RC 2 vereinbart, schwellenlos. Fenster im Dachgeschoss mit Brüstung unter der Mindesthöhe: absturzsichernde Verglasung oder Geländer.'],
    '03':'Sicherheitsglas, wo Menschen anprallen oder abstürzen können (DIN 18008); Sonnenschutzglas, wo der Nachweis zum sommerlichen Wärmeschutz es verlangt. Beides steht in der Liste, nicht nur im Kopf.',
    '04':'In der LPH 3 wurde der Sonnenschutz im Themenpaket Fassade vorgeschlagen und zur Entscheidung vorgelegt (L3.FAS.1). Jetzt wird er ausführungsreif: Art, Kasten, Führung, Antrieb – abgestimmt mit der Elektroplanung, die Antrieb und Steuerung plant.',
    '05':'Wie das Element in der Wand sitzt, zeigt das Leitdetail: Lage, Anschlussfugen, Abdichtung. Grundsatz der Montage: innen dichter als außen (RAL-Leitfaden zur Montage von Fenstern und Haustüren).',
    '06':'Farben und Beschläge entscheidet oft erst die Bemusterung. Sie stehen mit Termin in der Entscheidungsliste – vor dem Versand des Leistungsverzeichnisses Fenster.'
  }
},
'L5.HUE.1':{
  zweck:'Die Gebäudehülle hält Wasser, Wind, Kälte und Lärm draußen; die teuersten Bauschäden entstehen an ihren Anschlüssen. Im Detailpaket Hülle zeichnen wir jeden Punkt der Hülle aus der Detailliste ausführungsreif – oder ordnen ihn eindeutig einer Fachplanung oder der Werkplanung einer Firma zu.',
  pp:{
    '01':'Alle Punkte der Hülle aus der Detailliste (L5.KAP.1) im Maßstab, den sie brauchen: 1:10 für das Prinzip, 1:5 bis 1:1 für Anschlüsse mit Abdichtung oder Befestigung.',
    '02':'Erdberührte Bauteile nach der Entscheidung aus L5.LDT.1-04: Abdichtung nach DIN 18533 oder WU-Konzept. Dazu Sockel, Lichtschächte und Perimeterdämmung – und der Übergang zur Abdichtung oberhalb des Geländes.',
    '03':'Dach: Abdichtung (DIN 18531, Flachdachrichtlinie des Dachdeckerhandwerks), Gefälle, Entwässerung mit Notüberlauf, Aufkantungen und Anschlusshöhen. An Türen zu Dachterrassen sind niedrige Anschlüsse nur mit zusätzlichen Maßnahmen möglich, etwa einer Entwässerungsrinne; das gehört ins Detail.',
    '04':'Fenster und Türen in der Hülle: Dämmung bis an den Rahmen, innen eine luftdichte Ebene, außen eine schlagregendichte. Schwellen nach Barrierefreiheit und Abdichtung.',
    '05':'Bewegungs-, Gebäudetrenn- und Anschlussfugen mit Breite und Material. Eine Fuge ohne Angabe wird auf der Baustelle zugeschmiert – und reißt.',
    '06':'Die Bauphysik prüft die Wärmebrücken der Details (DIN 4108 Beiblatt 2). Wir zeichnen so, dass sie es kann: mit Materialien und Dicken.',
    '07':'Spenglerarbeiten (Abdeckungen, Anschlussbleche), Absturzsicherungen und Befestigungen durch die Dämmung hindurch: Jedes Teil, das die Hülle durchdringt, ist ein Detail.'
  }
},
'L5.INA.1':{
  zweck:'Der Innenausbau ist das, was der Auftraggeber jeden Tag sieht und anfasst. In der LPH 3 wurden Bäder, Böden, Licht und Treppen in Themenpaketen entschieden; jetzt werden sie ausführungsreif. Das Detailpaket zeigt dazu jede Stelle, an der der Ausbau auf die Technik trifft.',
  pp:{
    '01':['Der Deckenspiegel zeigt alles an der Decke: Leuchten aus dem Lichtkonzept (L3.LIC.1), Revisionsöffnungen, Lüftungsauslässe, Lautsprecher, Rauchwarnmelder. Was an der Decke kollidiert, sieht man nur hier.','Einbauleuchte über dem Esstisch, Lüftungsauslass daneben, Revisionsöffnung für eine Klappe in derselben Achse: Im Deckenspiegel passt es – oder eben nicht.'],
    '02':'Aus dem Belagsplan der LPH 3 (L3.BOD.1) wird der Verlegeplan: Verlegerichtung, Fugenbild, Übergänge zwischen Belägen, Schwellen. Ohne Verlegeplan entscheidet der Fliesenleger über die Optik.',
    '03':'Die Wandabwicklungen der Bäder (aus L3.BAD.1) zeigen jede Wand mit Fliesenraster, Armaturen, Nischen und Einbauten. Die Sanitärplanung legt ihre Anschlüsse danach.',
    '04':'Je Boden: Estrichart und -dicke (DIN 18560), Fußbodenheizung, Trittschalldämmung und die Höhen an den Türen. Die Summe muss zu den Höhen der Grundrisse passen (L5.GRU.1-03).',
    '05':'Nassräume werden nach DIN 18534 abgedichtet; die Wassereinwirkungsklasse richtet sich nach der Nutzung, etwa einer bodengleichen Dusche. Bodengleiche Duschen brauchen Gefälle und Platz für den Ablauf, oft eine abgesenkte Rohdecke – das muss mit dem Tragwerk geklärt sein.',
    '06':'Die Treppe aus dem Themenpaket Treppen (L3.TRE.1) wird ausführungsreif: Steigung, Auftritt, Belag, Handlauf, Geländer und Befestigung (DIN 18065). Bei Sonderformen braucht die Firma unsere Maße und Vorgaben für ihre Werkplanung.',
    '07':'Einbauten von Schreiner und Küche mit den Anschlüssen der Technik: Strom, Wasser, Abluft. Die Schreinerpläne zeichnet die Firma; unsere Vorgaben müssen vorher stehen.'
  }
},
'L5.TUE.1':{
  zweck:'Die Innentürliste beschreibt jede Tür mit Maßen und Anforderungen. Sie ist die Grundlage des Leistungsverzeichnisses Innentüren und der Abstimmung mit Brandschutz, Lüftung und Elektro.',
  pp:{
    '01':'Jede Tür aus den Grundrissen: Nummer, lichter Durchgang, Rohbaumaß, Öffnungsrichtung. Liste und Plan stimmen überein.',
    '02':'Je Tür die Anforderungen: Brand- und Rauchschutz nach dem Brandschutznachweis, Schallschutz, wo vereinbart, Barrierefreiheit und Einbruchhemmung, etwa zur Garage.',
    '03':'Zarge, Türblatt, Oberfläche, Beschläge und Schließung, soweit entschieden; offene Punkte gehen in die Entscheidungsliste.',
    '04':'Ob eine Tür eine Schwelle oder einen Unterschnitt hat, ist keine Geschmacksfrage: Das Lüftungskonzept (DIN 1946-6) braucht oft Überströmöffnungen, und Schwellen widersprechen der Barrierefreiheit.',
    '05':'Türöffner, Kontakte, Zutrittskontrolle: Was elektrisch ist, stimmt die Elektroplanung ab; die Tür braucht die passende Vorbereitung.'
  }
},
'L5.LDT.2':{
  zweck:'Die Leitdetails des Arbeitsstands 01 waren unsere Lösung. Jetzt gleichen wir sie mit den Fachplanern ab: Tragwerk, Technik und Bauphysik bestätigen sie, bevor sie in die Ausschreibung gehen.',
  pp:{
    '01':'Mit der Tragwerksplanung: Auflager, Bewehrungsführung, Konsolen, thermische Trennung etwa an Balkonen. Sie bemisst; wir übernehmen ihre Maße ins Detail.',
    '02':'Mit der Technischen Ausrüstung: Durchführungen, Lüftungsauslässe, Leerrohre, Einbauleuchten. Jede Durchführung durch die Hülle ist eine Frage der Abdichtung.',
    '03':'Die Bauphysik bestätigt Wärmebrücken, Luftdichtheit, Schall- und Feuchteschutz der Details. Ohne Bestätigung gehen die Details nicht in die Ausschreibung (vereinbart in L5.FPL.1-07).',
    '04':'An Durchdringungen und Fugen mit Brandschutzanforderung legen wir die Lösung fest – Abschottung, Fugenmaterial – nach dem Brandschutznachweis.',
    '05':'Widersprüche zwischen Detail und Fachplan kommen in die Klärungsliste und werden hier gelöst, nicht erst im Planlauf 02.'
  }
},
'L5.A4.PRF':{
  zweck:'Der Arbeitsstand 02 ist die Grundlage für die abgestimmten Fachbeiträge und für die Prüfung durch den Auftraggeber. Eine zweite Person prüft ihn vollständig, bevor er hinausgeht.',
  pp:{
    '01':'Gegen Planliste und Detailliste: Sind alle Pläne, Details und Listen des Arbeitsstands 02 da?',
    '02':'Positionsnummern, Maße und Aufbauten müssen in Plänen, Details und Listen gleich sein. Ein Fenster mit zwei verschiedenen Maßen wird zweimal bestellt – oder falsch.',
    '03':'Jeder Punkt der Klärungsliste aus dem Planlauf 01 ist eingearbeitet oder hat einen Termin. Die Prüfung geht die Liste Punkt für Punkt durch.',
    '04':'Hat sich gegenüber der Genehmigung etwas geändert, ist geklärt, ob es eine Genehmigung braucht (L5.GRL.1-03) – vor der Ausschreibung, nicht danach.',
    '05':'Kann das so gebaut werden? Toleranzen, Montagefolge, Zugänglichkeit für die Wartung. Eine Revisionsöffnung hinter dem Einbauschrank nützt niemandem.'
  }
},
'L5.A4.AUS':{
  zweck:'Mit M05 ist der Arbeitsstand 02 der Architektur prüffähig. Er geht an die Fachplaner als Grundlage ihrer abgestimmten Beiträge (M06) und ist zusammen mit ihnen der Stand, den der Auftraggeber prüft (L5.A5.AUS).',
  pp:{
    '01':'Das Paket: Pläne, Details, Fenster- und Türlisten, Detailliste und Schnittstellenliste – alles mit dem gleichen Stand.',
    '02':'Die Fachplaner arbeiten seit M04 an ihren abgestimmten Beiträgen. Im Anschreiben steht, dass dieser Stand ihre Grundlage bis M06 ist; ältere Stände gelten nicht mehr.'
  }
},
'L5.KOL.3':{
  zweck:'Im Planlauf 02 kommen die abgestimmten Beiträge aller Fachplaner zusammen. Wir prüfen sie gegen unsere Pläne und integrieren sie. Danach soll keine Kollision mehr offen sein, die die Ausschreibung aufhält. Auf den Brandschutz warten wir nur, wenn er beteiligt ist (P-BRS).',
  pp:{
    '01':'Wie im Planlauf 01: Eingang mit Datum (Liste «Eingang»), Prüfung gegen den Lieferumfang, Nachforderung dessen, was fehlt.',
    '02':'Die Schalpläne der Tragwerksplanung ergänzen unsere Ausführungspläne (HOAI Anlage 14 LPH 5 b). Wir prüfen, ob Maße, Öffnungen und Höhen zu unseren Plänen passen – gebaut wird der Rohbau nach den Schalplänen.',
    '03':'Die Ausführungspläne der Technik gegen unsere Schächte, Decken und Wände: Passt jeder Kanal, jede Leitung, jedes Gerät?',
    '04':'Zuerst die alten Punkte: Ist jede Kollision aus dem Planlauf 01 erledigt? Dann die neuen: Was ist mit den abgestimmten Beiträgen hinzugekommen?',
    '05':'Die Koordinationsbesprechung schließt den Planlauf: Jeder offene Punkt hat danach eine Person und einen Termin vor der Ausgabe.'
  }
},
'L5.SDP.2':{
  zweck:'Am Ende des Planlaufs 02 sind Schlitze, Durchbrüche und Öffnungen abgeschlossen. Was danach noch fehlt, wird nachträglich gebohrt – teuer und riskant. Darum gleichen wir den Endstand noch einmal mit allen Plänen ab.',
  pp:{
    '01':'Die Schlitz- und Durchbruchspläne der Technik im Endstand gegen unsere Ausführungspläne und die Schalpläne: dieselbe Lage, dieselbe Größe.',
    '02':'Wird trotzdem etwas nachträglich gebohrt, dann nur mit Freigabe der Tragwerksplanung. Das gehört auch in die Vorbemerkungen der Leistungsverzeichnisse.',
    '03':'An jeder Durchdringung ist festgelegt, wie sie verschlossen wird: Abschottung für den Brandschutz, Abdichtung gegen Wasser, Entkopplung für den Schall. Jede Lösung braucht eine Position im Leistungsverzeichnis.',
    '04':'Die Punkte der Schnittstellenliste zu Durchbrüchen sind erledigt – oder haben einen Termin in der Ausführung, etwa für Durchbrüche, die erst mit der Vergabe feststehen.'
  }
},
'L5.LDT.3':{
  zweck:'Die Leitdetails gehen im Endstand in die Ausschreibung. Jedes ist von den betroffenen Fachplanern bestätigt und einer künftigen Vergabeeinheit zugeordnet.',
  pp:{
    '01':'Zu jedem Leitdetail liegt die Bestätigung der betroffenen Fachplaner vor, als Mail oder im Protokoll. Ohne Bestätigung bleibt das Detail «zur Abstimmung».',
    '02':'Jedes Detail gehört zu einem oder mehreren Leistungsverzeichnissen. Ein Sockel betrifft Rohbau, Abdichtung, Putz und Spengler – jedes dieser Verzeichnisse muss auf das Detail verweisen.',
    '03':'Manche Details plant die Firma in ihrer Werkplanung, etwa die Befestigung der Fassade oder den Stahlbau. Wir benennen sie und geben die Vorgaben mit: Maße, Anforderungen, Anschlüsse.'
  }
},
'L5.A5.AUS':{
  zweck:'Wenn die Pflichtbeiträge vollständig sind (M06) und der Arbeitsstand 02 prüffähig ist (M05), prüft der Auftraggeber den koordinierten Stand (Muster-Terminplan 06.01). Wir geben ihm ein Paket, das er prüfen kann – mit Frist und mit den Entscheidungen, die noch offen sind. Im Muster-Terminplan hat diese Ausgabe keinen eigenen Vorgang; die Karte ist mit M06 fällig. Vorschlag für die nächste Fassung des Musters: einen Meilenstein «Prüfstand an den Auftraggeber» ergänzen.',
  pp:{
    '01':'Das Prüfpaket: Pläne, Details, Listen und die offenen Entscheidungen mit Termin. Der Auftraggeber prüft nicht jedes Maß; er prüft, ob das Haus so wird, wie er es will.',
    '02':'Was hat sich seit der Entwurfsplanung geändert, und warum? Mit der Kostenwirkung. Eine kurze Übersicht spart lange Besprechungen.',
    '03':'Prüffrist und Form der Rückmeldung (etwa: Anmerkungen im PDF, gesammelt bis zu einem Datum) stehen im Anschreiben. Das Muster rechnet mit fünf Arbeitstagen (06.01) – eine interne Regelfrist, keine Vorgabe der HOAI oder des Vertrags.'
  }
},
'L5.A5.ABS':{
  zweck:'Nach der Prüfung (Muster-Terminplan 06.01) halten wir fest, was der Auftraggeber anmerkt und entscheidet (06.02). Daraus entsteht der Endstand der Ausführungsplanung.',
  pp:{
    '01':'Jeder Hinweis einzeln, nummeriert, mit Bewertung und Person. Ein Hinweis, der nur im Protokoll steht, wird leicht übersehen.',
    '02':'Nicht jeder Hinweis ist eine Korrektur. Was über den freigegebenen Entwurf hinausgeht, ist eine Planungsänderung – mit Mehraufwand, Kosten und Terminfolge, die wir benennen, bevor wir sie umsetzen.',
    '03':'Was der Auftraggeber entscheidet, steht mit Datum in der Entscheidungsliste. Was dort «entschieden» ist, gilt im Projektwissen als beschlossen.',
    '04':'Offene Qualitätsentscheidungen der LPH 5 – etwa Fliesen, Armaturen, Beläge – bereiten wir in der Mustermappe vor: Jede Position ist eine Entscheidung der Entscheidungsliste, ihre Varianten zeigen Produkte der Produktbibliothek. Entschieden wird im Bemusterungstermin. Jede Entscheidung hat einen spätesten Termin: den Versand des Leistungsverzeichnisses, das sie braucht.',
    '05':'Jede Entscheidung mit ihrer Kostenwirkung. In der LPH 6 wird das bepreiste Leistungsverzeichnis mit der Kostenberechnung verglichen; ohne diese Notiz lässt sich eine Abweichung später nicht erklären.',
    '06':'Das Protokoll geht in Textform an den Auftraggeber zur Bestätigung. So kann er Missverständnisse korrigieren, bevor wir sie zeichnen.'
  }
}
};
