// Anleitung Planner LPH 5 · Abgaben A1 bis A3 (Deutsch). Siehe de.mjs.
export default {
'L5.GRL.1':{
  zweck:'Die Ausführungsplanung baut auf zwei Ständen auf: dem freigegebenen Entwurf und dem, was die Behörde genehmigt hat. Bevor jemand einen Werkplan zeichnet, halten wir fest, welcher Stand gilt, was die Genehmigung verlangt und was aus der LPH 3 noch offen ist. Das Ergebnis ist der Grundlagenvermerk; an ihm messen die internen Prüfungen später jeden Plan (L5.A2.PRF, L5.A6.PRF).',
  pp:{
    '01':['Ausgeführt wird, was genehmigt und vom Auftraggeber freigegeben ist. Wir legen fest, welcher Plansatz gilt – mit Datum und Index –, damit niemand auf einem Zwischenstand weiterzeichnet. Liegen Entwurfsendstand und Genehmigung auseinander, stehen beide Stände und der Unterschied im Vermerk.','Genehmigt ist Index c, der Entwurf hat danach noch einen Index d mit geänderter Treppe bekommen: Beide Stände und der Unterschied gehören in den Vermerk.'],
    '02':['Eine Baugenehmigung enthält oft Nebenbestimmungen – Auflagen und Bedingungen – und dazu Hinweise. Jede kommt einzeln in eine Liste, mit der Person, die sie erledigt, und dem Termin. Manche betreffen die Planung (Brandschutz, Stellplätze, Begrünung), manche erst die Baustelle oder die Nutzung. Bei einer Genehmigungsfreistellung gibt es keinen Bescheid; dann gehören die Festsetzungen des Bebauungsplans und die eingereichten Unterlagen in die Liste.','Auflage «Flachdach extensiv begrünen»: geht in den Dachaufbau (L5.LDT.1) und mit Termin in die Liste für das Leistungsverzeichnis Dach.'],
    '03':'Zwischen Genehmigung und Ausführung ändert sich oft etwas: eine Treppe, ein Fenster, eine Höhe. Wir prüfen, ob eine Änderung genehmigungsrelevant ist. Wenn ja, braucht sie einen Änderungsantrag (Tektur) oder eine Abweichung, bevor so gebaut wird. Ob das so ist, beurteilt die Projektleitung, nicht die Person am Plan; den Antrag stellt der Bauherr.',
    '04':'Die bautechnischen Nachweise – Standsicherheit, Brand-, Schall- und Erschütterungsschutz – verlangt BayBO Art. 62; ob ein Nachweis geprüft oder von Prüfsachverständigen bescheinigt werden muss, regeln Art. 62a und 62b. Wird ein Nachweis weder geprüft noch bescheinigt, ist spätestens mit der Baubeginnsanzeige eine Erklärung des Nachweiserstellers vorzulegen (Bauvorlagenverordnung § 15). Dazu kommt der Energienachweis nach dem Gebäudemodernisierungsgesetz (bis Juli 2026 Gebäudeenergiegesetz). Wir halten fest, wer welchen Nachweis bis wann erstellt; die Werkpläne müssen zu diesen Nachweisen passen.',
    '05':['Für Werkpläne brauchen wir verlässliche Höhen und Böden: den Höhenbezug der Vermessung, das Baugrundgutachten mit Gründungsempfehlung und Bemessungswasserstand und die Leitungsauskünfte für Anschlüsse und Baugrube. Der Bemessungswasserstand bestimmt, wie erdberührte Bauteile gegen Wasser geschützt werden (L5.LDT.1-04).','Das Gutachten nennt einen Bemessungswasserstand über der Kellersohle: Die Kellerwände stehen im drückenden Wasser – das ist eine andere Lösung als bei Bodenfeuchte.'],
    '06':'Die LPH 3 hat vieles entschieden: Qualitäten und Ausstattung (Qualitäts- und Ausstattungsliste, L3.QUA.2), Regelaufbauten (Bauteilkatalog, L3.BTK.3) und die Punkte der Entscheidungsliste. Was entschieden ist, übernehmen wir; was offen ist, bekommt einen Platz im Planner der LPH 5 – sonst geht es zwischen den Phasen verloren.',
    '07':'Wir lesen im Vertrag nach, was wir in der LPH 5 schulden: die Grundleistungen a) bis f) der HOAI Anlage 10, vereinbarte Besondere Leistungen (etwa das Raumbuch in detaillierter Form) und Ausschlüsse. Daraus folgen die Projektparameter (siehe Teil I), etwa ob die Fortschreibung während der Ausführung ansteht oder ausgeschlossen ist (P-FOR).',
    '08':'Die LPH 5 hat keine eigene Kostenermittlung. Trotzdem kostet fast jede Entscheidung Geld. Damit wir Folgen benennen können, halten wir fest, welcher Kostenstand gilt (Kostenberechnung, Endstand der LPH 3) und welches Budget der Auftraggeber vorgibt. In der LPH 6 wird dann jedes bepreiste Leistungsverzeichnis mit der Kostenberechnung verglichen (HOAI LPH 6 e).',
    '09':'Der Projektstart der LPH 5 (M00) mit dem Auftraggeber klärt: Was wird bis wann ausführungsreif, wann entscheidet er was, wie lange prüft er. Das Protokoll hält offene Punkte mit Zuständigem und Termin fest; sie gehen in die Entscheidungsliste.'
  }
},
'L5.FPL.1':{
  zweck:'In der Ausführungsplanung arbeiten alle Fachplaner gleichzeitig an denselben Bauteilen. Das geht nur, wenn feststeht, wer was liefert, bis wann und in welchem Format. Wir bestätigen das zu Beginn mit jedem Fachplaner, ausgehend von der Schnittstellenmatrix der LPH 3. Für das Ineinandergreifen der Fachplanungen bleibt der Entwurfsverfasser verantwortlich (BayBO Art. 51 Abs. 2).',
  pp:{
    '01':'Ohne Auftrag keine Leistung. Wir fragen jede benötigte Disziplin, ob sie für die LPH 5 beauftragt ist. Fehlt ein Auftrag, schreiben wir dem Auftraggeber, was fehlt und was daraus folgt – etwa dass ohne Tragwerksplanung der LPH 5 keine Schalpläne kommen.',
    '02':['Wir gleichen die Leistungen der Fachplaner mit dem ab, was die Ausführung braucht. Typische Lücken: Die Schalpläne sind bei der Tragwerksplanung nicht beauftragt – sie ergänzen nach HOAI Anlage 14 LPH 5 b die Ausführungspläne des Objektplaners; die Schlitz- und Durchbruchspläne der Technischen Ausrüstung sind herausgenommen (HOAI § 55 Abs. 2 sieht dafür einen Abschlag vor); das Prüfen der Montage- und Werkstattpläne der Technischen Ausrüstung fehlt. Leistungen, die niemandem zugeordnet sind, fallen sonst erst in der Ausschreibung oder auf der Baustelle auf.','Die Tragwerksplanung ist ohne Schalpläne beauftragt (HOAI § 51 Abs. 2 bewertet ihre LPH 5 dann geringer). Dann muss geklärt werden, wer sie aufstellt – die Tragwerksplanung mit Zusatzauftrag, die Rohbaufirma in ihrer Werkplanung oder niemand, dann mit allen Rohbaumaßen in unseren Plänen. Bleibt es offen, fehlt es in der Ausschreibung des Rohbaus.'],
    '03':'Die Liefertermine der Fachbeiträge stehen im Muster-Terminplan: Arbeitsstand 01 zu M03, abgestimmter Beitrag zu M06. Jeder Fachplaner bestätigt sie für sein Fach; erst dann sind sie verbindlich. Wer nicht bestätigt, bekommt die Termine mit Frist zur Rückmeldung.',
    '04':'In der LPH 3 haben wir Format, Nullpunkt und Struktur vereinbart. In der LPH 5 kommen Einzelheiten hinzu: Planköpfe, Layer oder Modellklassen für Durchbrüche, Benennung der Dateien. Wir bestätigen, dass alle nach denselben Regeln arbeiten – Abweichungen kosten in jedem Planlauf Zeit.',
    '05':'Ein fester Jour fixe, eine Person je Fachplaner, ein Weg für Rückfragen (die Fragenliste in den Listen des Projekts) und vereinbarte Prüffristen je Planlauf. So weiß jeder, wann er liefern und wann er antworten muss.',
    '06':['Die Schnittstellen- und Liefermatrix der LPH 3 sagt, wer plant und wer liefert. In der Ausführungsplanung wird sie feiner: wer zeichnet welches Detail, in welchem Maßstab, wer liefert die Angaben dazu. Die Matrix steht in den Listen des Projekts (Schnittstellen).','Attika: Die Architektur zeichnet das Detail 1:5, das Tragwerk liefert Auflager und Bewehrung, die Bauphysik bestätigt die Wärmebrücke, der Dachdecker plant die Befestigung in seiner Werkplanung.'],
    '07':'Die Bauphysik bestätigt in der LPH 5 unsere Details: Wärmebrücken, Luftdichtheit, Schall- und Feuchteschutz. Wir vereinbaren, welche Details sie prüft und bis wann, damit die Leitdetails nicht ohne ihre Bestätigung in die Ausschreibung gehen (L5.LDT.2-03).'
  }
},
'L5.PLI.1':{
  zweck:'Die Planliste ist das Inhaltsverzeichnis der Ausführungsplanung, der Planlaufplan ihr Fahrplan. Beides wird zu Beginn angelegt und bis zur Ausgabe fortgeschrieben (L5.PLI.2). Wer einen Plan sucht, findet ihn dort mit Stand und Status.',
  pp:{
    '01':'Alle Pläne der LPH 5 werden eingetragen, auch die, die es noch nicht gibt: Grundrisse, Schnitte und Ansichten 1:50, Detailpläne, Ausbaupläne (Deckenspiegel, Verlegepläne für Böden und Fliesen), Fenster- und Türlisten. So sieht man bei jedem Planlauf, was fehlt.',
    '02':'Plannummern, Maßstäbe und Index folgen dem Bürostandard. In der LPH 5 kommt der Planstatus hinzu: Ein Plan ist erst «zur Ausführung», wenn er mit M07 ausgegeben ist; vorher ist er Vorabzug oder «zur Abstimmung». Wer auf der Baustelle einen Plan ohne diesen Status sieht, weiß: Danach wird nicht gebaut.',
    '03':'Der Planlaufplan legt für jeden Lauf fest, was dazugehört, wer es bekommt und bis wann: Arbeitsstand 01 an die Fachplaner (M02), Ergebnis Planlauf 01 (M04), Arbeitsstand 02 (M05), Planlauf 02 (M06) und Ausgabe (M07). Die Termine kommen aus dem Terminplan.',
    '04':'Vor jedem Planlauf prüft eine zweite Person (Vier-Augen-Prinzip), und die Projektleitung gibt frei. Den Status «zur Ausführung» bekommt ein Plan nur mit der Ausgabe M07.',
    '05':'Wer bekommt was in welchem Format: Fachplaner PDF und Austauschdatei, Auftraggeber PDF, später die Firmen nur die für ihr Gewerk gültigen Pläne. Der Verteiler steht in den Listen des Projekts (Verteiler).',
    '06':'Eingang und Ausgang, Fachbeiträge je Disziplin, Protokolle und Prüfvermerke bekommen im Desktop des Projekts ihren Ordner. Was ausgegeben wurde, liegt dort mit Datum; das belegt später, wer wann welchen Stand bekam.',
    '07':'Plankopf und Layouts werden einmal im CAD für die LPH 5 eingerichtet: mit Planstatus, Maßstab und Verweis auf die Detailliste. Dann tragen alle Pläne dieselben Angaben.'
  }
},
'L5.A1.AUS':{
  zweck:'Mit M01 steht der Rahmen der Ausführungsplanung: Planliste, Planlaufplan, Liefertermine, Schnittstellen und Auflagen. Wir geben ihn an Fachplaner und Auftraggeber, damit alle nach demselben Plan arbeiten. Danach beginnt der Arbeitsstand 01.',
  pp:{
    '01':'Der Rahmen besteht aus dem, was in dieser Abgabe erarbeitet wurde: Planliste und Planlaufplan (L5.PLI.1), bestätigte Liefertermine und Schnittstellen (L5.FPL.1), Auflagenliste und offene Punkte (L5.GRL.1). Fehlt ein Teil, bleibt er beim Empfänger eine offene Frage.',
    '02':'Der Terminplan der LPH 5 enthält jetzt die bestätigten Liefertermine der Fachplaner. Er geht mit, damit jeder seine Termine im Zusammenhang sieht.',
    '03':'Was der Auftraggeber bis wann entscheiden muss, steht mit dem spätesten Termin in der Entscheidungsliste – dem Tag, nach dem die Entscheidung den Ablauf aufhält. Er bekommt die Liste mit und sieht früh, wann er gefragt ist.',
    '04':'Versand mit kurzem Anschreiben an alle Fachplaner und den Auftraggeber; Datum und Verteiler stehen in der Liste «Ausgaben» des Projekts.',
    '05':'M01 wird im Terminplan des Projekts als erledigt gemeldet. Erst dann zeigen Fristen und Planner den nächsten Abschnitt richtig an.'
  }
},
'L5.GRU.1':{
  zweck:'Die Grundrisse 1:50 sind der Kern der Werkplanung. Im Arbeitsstand 01 übertragen wir den genehmigten Entwurf in den Ausführungsmaßstab: mit allen Maßen, Höhen, Wandarten, Öffnungen und den Flächen für die Technik. Mit diesem Stand beginnen die Fachplaner ihre Ausführungsplanung.',
  pp:{
    '01':'Grundlage ist der genehmigte Entwurf (L5.GRL.1-01), kein Zwischenstand. Die HOAI nennt als Beispiel für Gebäude die Maßstäbe 1:50 bis 1:1 (LPH 5 b). Auflagen der Genehmigung – etwa zum Brandschutz oder zur Barrierefreiheit – zeichnen wir gleich mit ein.',
    '02':['Ein Werkplan ist vollständig bemaßt: Achsen, äußere und innere Maßketten, Rohbaumaße aller Öffnungen, Brüstungs- und Sturzhöhen. Gebaut wird nach Maßen, nicht nach dem Maßstab; was nicht bemaßt ist, wird auf der Baustelle geschätzt.','Eine Fensteröffnung trägt Breite und Höhe im Rohbau und die Brüstungshöhe; der Rohbauer mauert danach, der Fensterbauer misst danach.'],
    '03':['Je Raum stehen die Höhen von Rohfußboden und Fertigfußboden. Ihre Differenz ist der Fußbodenaufbau – er entscheidet über Estrich, Dämmung und Türhöhen. Alle Höhen beziehen sich auf ±0,00, dessen Wert in Meter über Normalhöhennull aus der Vermessung kommt.','Erdgeschoss: Rohfußboden −0,16, Fertigfußboden ±0,00: 16 cm für den Bodenaufbau.'],
    '04':'Wandarten mit Material und Dicke (Schraffur oder Code) unterscheiden tragende von nichttragenden Wänden und Vorwänden. Die Bauteilaufbauten tragen den Code aus den Regelaufbauten (L5.LDT.1); so steht im Plan nicht jeder Aufbau ausgeschrieben, und eine Änderung wird an einer Stelle gemacht.',
    '05':'Jeder Raum trägt einen Raumstempel: Nummer, Bezeichnung, Fläche, Bodenbelag und lichte Höhe. Die Raumnummern bleiben über alle Phasen gleich; Listen und Leistungsverzeichnisse beziehen sich darauf.',
    '06':'Jedes Fenster und jede Tür bekommt eine Positionsnummer. Unter dieser Nummer stehen sie in der Fenster- und Außentürliste (L5.FEN.1) und in der Innentürliste (L5.TUE.1). Im Plan stehen Rohbaumaß und Öffnungsrichtung.',
    '07':'Schächte, Installationswände und Technikräume halten wir nach den Angaben der Fachplaner vor; die genaue Lage der Durchbrüche kommt im Planlauf 01 (L5.SDP.1). Sanitärgegenstände zeichnen wir lagerichtig, weil Vorwände und Leitungen davon abhängen.',
    '08':['Treppen mit Steigungsverhältnis, Lauflinie, Laufbreite und Durchgangshöhe (DIN 18065). Umwehrungen und Absturzsicherungen zeigen wir an Treppen, Galerien und Fenstern mit niedriger Brüstung; ihre Mindesthöhen regelt die BayBO.','16 Steigungen à 17,5 cm mit 27 cm Auftritt: 2 × 17,5 + 27 = 62 cm – das liegt in der Schrittmaßregel der DIN 18065 (59 bis 65 cm).']
  }
},
'L5.SCH.1':{
  zweck:'Die Schnitte zeigen, was die Grundrisse nicht zeigen: Höhen, Aufbauten, Gründung und den Anschluss an das Gelände. Im Arbeitsstand 01 legen wir die Schnittführung so, dass jede schwierige Stelle einmal geschnitten ist.',
  pp:{
    '01':'Geschnitten wird dort, wo es kompliziert ist: Treppen, Höhenversprünge, Dachränder, Hanglage, erdberührte Bauteile. Ein Schnitt durch einen einfachen Raum bringt keine zusätzliche Information.',
    '02':'Rohbau- und Fertighöhen, Geschosshöhen und lichte Raumhöhen. Die lichte Höhe von Aufenthaltsräumen regelt die BayBO; abgehängte Decken und Unterzüge verringern sie.',
    '03':'Jeder Aufbau – Bodenplatte, Decken, Dach, Wände – steht mit seinen Schichtdicken im Schnitt, nach den Regelaufbauten (L5.LDT.1). Die Summe der Schichten muss zur Höhe passen; hier liegt eine häufige Fehlerquelle.',
    '04':'Gründung nach dem Baugrundgutachten und den Annahmen der Tragwerksplanung: Bodenplatte, Fundamente, Dämmung unter der Bodenplatte, Frostschutz. Bis die Schalpläne da sind, ist das eine Annahme und als solche gekennzeichnet.',
    '05':'Gelände bestehend und geplant, mit Zugängen, Terrassen und Lichtschächten. Hier zeigt sich, ob der Sockel genug Abstand zum Gelände hat und wohin das Wasser läuft.',
    '06':'An jedem Anschlusspunkt steht die Nummer seines Details aus der Detailliste (L5.KAP.1). So kommt jeder vom Schnitt zum Detail, und kein Punkt bleibt ohne Lösung.'
  }
},
'L5.ANS.1':{
  zweck:'Die Ansichten zeigen die Fassade so, wie sie gebaut wird: Materialien, Teilungen, Öffnungen, Entwässerung. Sie sind die Grundlage für Fassade, Fenster, Spengler und Gerüst.',
  pp:{
    '01':'Alle Ansichten mit Gelände – bestehend und geplant – und den Höhen von First, Traufe oder Attika. Diese Höhen müssen mit der Genehmigung übereinstimmen (L5.ANS.1-05).',
    '02':['Jedes Fassadenmaterial bekommt einen Code; Fugenbild, Plattenraster und Teilungen werden bemaßt. Der Code verbindet Ansicht, Detail und Leistungsverzeichnis.','Putz «FA-01», Holzschalung «FA-02», Sockelplatten «FA-03»: dieselben Codes stehen in den Details und später im Leistungsverzeichnis.'],
    '03':'Fenster- und Türteilungen mit Öffnungsart (Dreh, Dreh-Kipp, fest, Schiebe) und der Sonnenschutz in seiner Lage. Abweichungen zu den Grundrissen fallen hier auf.',
    '04':'Rinnen, Fallrohre und Notüberläufe sind in der Ansicht sichtbar, ebenso Spenglerarbeiten und Durchdringungen. Flachdächer mit innenliegender Entwässerung oder Attika brauchen nach DIN 1986-100 eine Notentwässerung; sie wird oft vergessen.',
    '05':'Wir vergleichen mit den genehmigten Ansichten: Höhen, Öffnungen, Materialien. Was abweicht, geht in die Klärung zur Genehmigung (L5.GRL.1-03).'
  }
},
'L5.LDT.1':{
  zweck:'Bauteilaufbauten und Leitdetails legen fest, wie das Gebäude konstruiert ist: Schicht für Schicht und an den Stellen, an denen Bauteile zusammenkommen. Im Arbeitsstand 01 entstehen die Regelaufbauten und die Leitdetails der prägenden Anschlüsse. Sie bauen auf dem Bauteilkatalog der LPH 3 auf (L3.BTK.3) und gehen mit dem Arbeitsstand 01 an die Fachplaner.',
  pp:{
    '01':'Je Bauteil ein Regelaufbau mit allen Schichten, Dicken und Materialien: Bodenplatte, erdberührte Wand, Außenwand, Decke, Dach, Innenwände. Jeder Aufbau hat einen Code, den Pläne und Leistungsverzeichnisse verwenden.',
    '02':'Die Aufbauten müssen die Nachweise erfüllen: Wärmeschutz nach dem Energienachweis (Gebäudemodernisierungsgesetz, bis Juli 2026 Gebäudeenergiegesetz), Schallschutz (DIN 4109), Feuchte- und Brandschutz. Die Bauphysik bestätigt das; wir rechnen ihre Nachweise nicht nach.',
    '03':'Leitdetails 1:20 bis 1:5 zeigen die prägenden Anschlüsse: Sockel, Fenster, Dachrand oder Traufe, Terrasse, Übergang von innen nach außen. Sie legen das Prinzip fest; die Details aller übrigen Punkte folgen in den Detailpaketen (L5.HUE.1, L5.INA.1).',
    '04':['Wie erdberührte Bauteile gegen Wasser geschützt werden, hängt vom Wasser ab. Die DIN 18533 unterscheidet Wassereinwirkungsklassen, von Bodenfeuchte bis drückendem Wasser; welche gilt, folgt aus dem Bemessungswasserstand des Baugrundgutachtens. Die Alternative ist ein Bauwerk aus wasserundurchlässigem Beton nach der WU-Richtlinie des Deutschen Ausschusses für Stahlbeton – dann planen Tragwerk und Architektur Fugen, Durchführungen und die Nutzung der Räume gemeinsam.','Bemessungswasserstand über der Kellersohle, also drückendes Wasser: entweder Abdichtung nach DIN 18533 für diesen Fall oder ein WU-Konzept mit der Tragwerksplanung. Das muss vor dem Arbeitsstand 02 entschieden sein.'],
    '05':'In jedem Detail sind Dämmebene, Abdichtungsebene und Luftdichtheitsebene durchgehend gezeichnet und gekennzeichnet. Wo eine Ebene unterbrochen ist, entsteht ein Schaden: Wärmebrücke, Leck, Feuchte. Wärmebrücken benennen wir und geben sie an die Bauphysik; das Energierecht verlangt, ihren Einfluss so gering wie möglich zu halten.',
    '06':'Wo ein Detail eine statische Annahme braucht – Auflager, Konsole, Dämmung unter einer Last –, kennzeichnen wir sie als Annahme und geben sie der Tragwerksplanung. Bemessen tut das Tragwerk, nicht wir.',
    '07':'Ein Detail funktioniert nur, wenn es baubar ist: Wer baut zuerst, wer schließt an, welche Toleranzen gelten (DIN 18202)? Ein Fensteranschluss, der die Toleranz des Rohbaus nicht aufnehmen kann, wird auf der Baustelle improvisiert.'
  }
},
'L5.KAP.1':{
  zweck:'Kein Büro zeichnet jeden Punkt eines Hauses im Detail – aber jeder Punkt braucht eine Lösung. Die Detailliste erfasst alle Konstruktions- und Anschlusspunkte, ordnet sie nach Risiko und Bedarf und sagt, wer sie löst: wir, ein Fachplaner oder die Firma in ihrer Werkplanung. Die HOAI verlangt Details «im erforderlichen Umfang und Detaillierungsgrad» (LPH 5 b); die Liste macht diesen Umfang sichtbar.',
  pp:{
    '01':['Wir gehen Grundrisse und Schnitte durch und nummerieren jeden Punkt, an dem Bauteile zusammenkommen: Sockel, Fenster, Türen, Dachränder, Durchdringungen, Übergänge zwischen Materialien.','D-01 Sockel Nord, D-02 Fenster Regel, D-03 Hebe-Schiebe-Tür Terrasse, D-04 Attika, D-05 Dachfenster …'],
    '02':'Zuerst kommt, was Schaden anrichtet, wenn es falsch ist: Wasser, Wärme, Tragwerk, Schall, Brand. Und was die Vergabe früh braucht: Die Details zu Rohbau und Fenstern müssen vor deren Leistungsverzeichnissen fertig sein.',
    '03':'Jeder Punkt hat eine verantwortliche Stelle: Leitdetail der Architektur, Detail der Fachplanung (etwa Bewehrung oder Lüftungsauslass) oder Werkplanung der Firma nach unseren Vorgaben (etwa Befestigung der Fenster oder Stahlbau). So bleibt kein Punkt zwischen den Beteiligten liegen.',
    '04':'Wiederkehrende Punkte zeichnen wir einmal als Regeldetail; nur die Sonderfälle bekommen ein eigenes Detail. Das spart Arbeit und verhindert, dass dasselbe Detail in drei Varianten gebaut wird.',
    '05':'Der Termin eines Details richtet sich nach dem Leistungsverzeichnis, das es braucht. Was im Leistungsverzeichnis nicht beschrieben ist, kann der Bieter nicht kalkulieren; es kommt später als Nachtrag.',
    '06':'Die Detailliste gehört in Planliste und Planlaufplan: Jedes Detail ist ein Plan oder Teil eines Plans und hat einen Termin.'
  }
},
'L5.A2.PRF':{
  zweck:'Bevor der Arbeitsstand 01 an die Fachplaner geht, prüft eine zweite Person. Fehler, die hier auffallen, kosten eine Korrektur; Fehler, die erst die Fachplaner finden, kosten einen Planlauf.',
  pp:{
    '01':'Wir prüfen gegen die Planliste: Sind alle Pläne und Listen des Arbeitsstands 01 da? Was fehlt, geht nicht hinaus oder wird im Anschreiben ausdrücklich als folgend genannt.',
    '02':'Grundriss, Schnitt, Ansicht und Leitdetail müssen dasselbe zeigen: dieselbe Höhe, dieselbe Wanddicke, dasselbe Fenster. Widersprüche zwischen Plänen sind der häufigste Grund für Rückfragen.',
    '03':'Wir legen den Grundlagenvermerk daneben (L5.GRL.1): Sind die Auflagen eingearbeitet, stimmen Höhen und Abstände mit der Genehmigung? Was abweicht, ist markiert und geklärt, bevor es weitergeht.',
    '04':'Die prüfende Person rechnet Maßketten und Höhen stichprobenweise nach. Eine falsche Kette übernimmt sonst jeder Fachplaner in seine Pläne.',
    '05':'Was wir von den Fachplanern wissen müssen, sammeln wir in der Fragenliste (Listen des Projekts). Sie geht mit dem Arbeitsstand 01 hinaus (L5.A2.AUS-01).'
  }
},
'L5.A2.AUS':{
  zweck:'Mit M02 geht der Arbeitsstand 01 an die Fachplaner. Er ist die Grundlage ihrer Ausführungsplanung; die HOAI nennt das «Bereitstellen der Arbeitsergebnisse als Grundlage für die anderen an der Planung fachlich Beteiligten» (LPH 5 c). Wir geben ihn als Paket, mit einer klaren Bitte: was sie bis wann liefern.',
  pp:{
    '01':'Das Paket enthält die Pläne als PDF und als Austauschdatei (DWG oder IFC, wie vereinbart), die Leitdetails, die Detailliste und die Fragenliste. Fehlt die Austauschdatei, zeichnet jeder Fachplaner unsere Pläne nach; das kostet Zeit und führt zu Abweichungen.',
    '02':'Im Anschreiben steht, was die Fachplaner bis M03 liefern: ihren Arbeitsstand 01 mit den Angaben zu Schlitzen und Durchbrüchen. Der Termin gehört ins Anschreiben, damit er für den Empfänger verbindlich ist und nicht nur im Terminplan steht.',
    '03':'Die Büroleitung gibt gestalterisch frei, bevor Pläne das Büro verlassen; die Freigabe wird kurz dokumentiert.'
  }
},
'L5.A2.ABS':{
  zweck:'Nach dem Versand prüfen die Fachplaner unsere Grundlagen und stellen Fragen (Muster-Terminplan 02.01). Wir beantworten sie schnell, damit ihre Planung nicht stockt. Die Abgabe A2 endet, wenn jede Frage beantwortet ist oder einen Termin hat.',
  pp:{
    '01':'Jede Rückfrage kommt in die Fragenliste, je Disziplin nummeriert (TWP-01, HLS-03 …). Auch telefonische Fragen werden dort eingetragen.',
    '02':'Wir antworten in Textform. Ändert eine Antwort einen Plan, bekommt der Plan einen neuen Index, und der Fachplaner erhält ihn.',
    '03':'Manche Fragen kann nur der Auftraggeber beantworten: Ausstattung, Qualität, Kosten. Sie gehen mit spätestem Termin in die Entscheidungsliste.',
    '04':'Was offen bleibt, bekommt eine Person und kommt in den Planlauf 01 – dort wird es mit den Fachbeiträgen gelöst.'
  }
},
'L5.SDP.1':{
  zweck:'Fast jede Leitung muss irgendwo durch eine Wand oder Decke. Die Schlitz- und Durchbruchspläne erstellt die Technische Ausrüstung (HOAI Anlage 15 LPH 5 c); Durchbrüche in tragenden Bauteilen prüft die Tragwerksplanung, und sind Schalpläne beauftragt, stehen sie dort. Unsere Aufgabe ist die Koordination: Alle Angaben passen zu unseren Plänen, zueinander und zum Tragwerk.',
  pp:{
    '01':'Die Technische Ausrüstung liefert für jeden Schlitz und Durchbruch Lage, Größe, Höhe und Zweck. Ohne den Zweck lässt sich nicht beurteilen, ob ein Durchbruch verschoben werden kann.',
    '02':'Wir legen die Angaben auf unsere Grundrisse und Schnitte: Passen sie zu Schächten, Vorwänden und Raumhöhen? Was passt, übernehmen wir in unsere Pläne oder verweisen auf den Plan der Technik.',
    '03':'Ein Durchbruch in einer tragenden Wand oder Decke braucht die Zustimmung der Tragwerksplanung und gehört in ihre Schalpläne. Sonst wird er auf der Baustelle gebohrt – womöglich durch die Bewehrung.',
    '04':'In Mauerwerk sind Schlitze und Aussparungen ohne statischen Nachweis nur in engen Grenzen zulässig (Mauerwerksnorm DIN EN 1996 mit nationalem Anhang). Größere brauchen einen Nachweis oder eine andere Lösung, etwa eine Vorwand.',
    '05':'Wo Leitungen durch Wände oder Decken mit Feuerwiderstand geführt werden, verlangt die Leitungsanlagen-Richtlinie eine Abschottung oder eine der dort geregelten Erleichterungen. Wir kennzeichnen diese Stellen, damit sie in den Leistungsverzeichnissen stehen.',
    '06':'Was nicht zusammenpasst, wird ein Punkt der Klärungsliste: wo, wer, bis wann. Gelöst wird im Planlauf 01 (L5.KOL.2).'
  }
},
'L5.KOL.1':{
  zweck:'Der Planlauf 01 bringt die Arbeitsstände aller Beteiligten zusammen. Wir prüfen die Fachbeiträge, legen Pläne oder Modelle übereinander und schreiben jeden Widerspruch auf. Gelöst wird danach in L5.KOL.2; hier geht es darum, nichts zu übersehen. Auf den Brandschutz warten wir nur, wenn er in der LPH 5 beteiligt ist (P-BRS).',
  pp:{
    '01':'Jeder Fachbeitrag wird mit Datum erfasst (Liste «Eingang») und gegen den vereinbarten Lieferumfang geprüft. Fehlt etwas, fordern wir es sofort nach – nicht erst im Planlauf 02.',
    '02':'Wir überlagern die Pläne oder Modelle von Tragwerk, Technischer Ausrüstung und Architektur. Kollisionen sieht man nur so: ein Lüftungskanal im Unterzug, eine Leitung in der Fensterlaibung.',
    '03':'Jede Kollision bekommt eine Nummer und eine Zeile in der Klärungsliste (Listen des Projekts): wo, wer betroffen ist, welcher Lösungsvorschlag, wer sie löst, bis wann.',
    '04':'In der Koordinationsbesprechung gehen wir die Liste mit allen Fachplanern durch. Das Protokoll mit den Zuständigkeiten geht an alle.',
    '05':'Lösungen haben oft Folgen: Ein verlegter Kanal kann eine abgehängte Decke nötig machen, ein größerer Schacht kostet Fläche. Folgen für Kosten, Termine oder Gestaltung benennen wir; was der Auftraggeber entscheiden muss, geht in die Entscheidungsliste.',
    '06':'Manche Lösung ändert, was genehmigt ist: eine Höhe, eine Öffnung in der Fassade, ein Schacht über dem Dach. Diese Punkte markieren wir; sie gehen an die Projektleitung (L5.GRL.1-03).'
  }
},
'L5.SST.1':{
  zweck:'Während des Planlaufs schreibt die Projektleitung fort, wer was macht – und was der Auftraggeber noch entscheiden muss. Die Schnittstellenliste wird damit zur Grundlage der Vergabe: Jede Leistung gehört in genau ein Leistungsverzeichnis.',
  pp:{
    '01':['Je Gewerk: wer plant, wer liefert, wer montiert, wer schließt an. Die Liste steht in den Listen des Projekts (Schnittstellen- und Liefermatrix).','Sonnenschutz: Die Architektur plant die Lage, die Elektroplanung Antrieb und Steuerung; der Fensterbauer liefert und montiert die Kästen, der Elektriker schließt an.'],
    '02':'Für jeden Punkt der Detailliste (L5.KAP.1) wird bestätigt, wer ihn löst: wir, ein Fachplaner oder die Firma. Unklare Zuständigkeiten werden später zu Lücken im Leistungsverzeichnis.',
    '03':'Was der Auftraggeber entscheiden muss, steht mit dem spätesten Termin in der Entscheidungsliste – und mit der Folge, wenn er später entscheidet (etwa: Das Leistungsverzeichnis Fenster verschiebt sich um zwei Wochen).',
    '04':'Wir ordnen die Schnittstellen schon jetzt den künftigen Vergabeeinheiten zu. In der LPH 6 wird daraus die Abstimmung der Schnittstellen zu den Leistungsbeschreibungen der Fachplaner (HOAI LPH 6 c).',
    '05':'Beide Listen gehen an das Projektteam und die Fachplaner. So arbeiten alle Beteiligten mit demselben Stand.'
  }
},
'L5.KOL.2':{
  zweck:'Jetzt werden die Kollisionen des Planlaufs 01 gelöst. Das Ergebnis ist die Grundlage für den Arbeitsstand 02 der Architektur und für die abgestimmten Beiträge der Fachplaner. Was bis M04 nicht gelöst ist, bekommt einen Termin im Planlauf 02.',
  pp:{
    '01':'Jede Zeile der Klärungsliste bekommt eine Lösung, einen Status und ein Datum. «In Klärung» steht nie ohne Datum.',
    '02':'Die Lösung landet dort, wo sie hingehört: in unseren Plänen oder als Auftrag an den Fachplaner. Beides wird in der Liste vermerkt.',
    '03':'Wurde ein Durchbruch verschoben oder vergrößert, bestätigt die Tragwerksplanung die neue Lage und trägt sie in ihre Schalpläne ein.',
    '04':'Kostet eine Lösung spürbar Geld, entscheidet der Auftraggeber. Wir legen sie ihm über die Entscheidungsliste vor, mit Kosten und Alternativen.',
    '05':'Was offen bleibt, geht mit Termin in den Planlauf 02. Ohne Termin bleibt es offen bis zur Baustelle.'
  }
},
'L5.A3.AUS':{
  zweck:'Mit M04 ist der Planlauf 01 abgeschlossen. Wir geben das Ergebnis an alle Fachplaner: Protokoll, Klärungsliste, Schnittstellenliste und den Planstand, auf dem ihre abgestimmten Beiträge aufbauen.',
  pp:{
    '01':'Die Listen mit dem Status je Punkt: was gelöst ist, was offen ist und bis wann. So weiß jeder Fachplaner, worauf er seinen abgestimmten Beitrag aufbaut.',
    '02':'Wir nennen den Planstand (Index), auf dem die Fachplaner weiterarbeiten, und den Termin ihres abgestimmten Beitrags (M06). Arbeitet ein Fachplaner auf einem alten Stand, beginnt der Planlauf 02 mit denselben Kollisionen.'
  }
}
};
