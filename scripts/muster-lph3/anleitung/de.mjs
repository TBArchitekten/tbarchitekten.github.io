// Anleitung Planner LPH 3 · Erklärungen auf Deutsch (Office). Karten- und Prüfpunkttexte stehen in der Bibliothek;
// hier steht nur, was sie bedeuten. Schlüssel der Prüfpunkte: Nummer ohne Kartencode ("01", "02" …).
// Wert: Erklärung, [Erklärung, Beispiel] oder "=SCHRITT" (Verweis auf einen Schritt im Themenpaket).
// Keine Projekt-, Kunden- oder Personennamen: Das Repository ist öffentlich.
import a1a2 from './de-a1-a2.mjs';
import a3a4 from './de-a3-a4.mjs';
import a5 from './de-a5.mjs';
import a6a7 from './de-a6-a7.mjs';

export default {
  sprache:'de',
  stand:'01.12.2026',
  titel:'Planner LPH 3 · Anleitung | TBA Office',
  beschreibung:'TBA Office Planner LPH 3: alle Karten und Prüfpunkte der Aufgabenbibliothek einfach erklärt, mit Beispielen und dem Bezug zum Muster-Terminplan.',
  ui:{
    marke:'TBA Office · Anleitung',zurueck:'‹ Zum Muster-Planner',muster:'Muster',beispiel:'Beispiel:',
    ergebnis:'Ergebnis',wer:'Wer',pruefung:'Prüfung',beteiligte:'Beteiligte',anwendbar:'Anwendbar',wann:'Wann',braucht:'Braucht',
    fertig:'Fertig, wenn',grundlage:'Grundlage',abgabe:'Abgabe',bedingt:'bedingt',an:'an',abgaben:'Abgaben',
    baustein:'Baustein',gestrichen:'Gestrichen – die Nummer bleibt frei',wieJedesPaket:'Wie in jedem Themenpaket – erklärt im Abschnitt',
    fuehrtAus:'Führt aus',faelligMit:'Fällig mit',wartetAuf:'Wartet auf',
    schritte:{Erarbeiten:'Erarbeiten',Prüfen:'Prüfen',Ausgeben:'Ausgeben',Abschließen:'Abschließen'},
    rollen:{'Ausgabe':'Ausgabe','Abschluss':'Abschluss','Interne Prüfung':'Interne Prüfung','Weiterer Meilenstein':'Weiterer Meilenstein','Weiterer Vorgang':'Weiterer Vorgang'},
    empfaenger:{},
    teil2kicker:'Teil II · Die Karten',teil2titel:'Alle Karten und Prüfpunkte, Abgabe für Abgabe',
    codes:{code:'Code',bedeutung:'Bedeutung',staende:'Stände oder Schritte · Karte',durch:'→',disziplinen:'Disziplinen',
      zustaendigkeit:'Zuständigkeit in der Schnittstellen- und Liefermatrix',planarten:'Planarten in der Planliste'},
    spalten:{abgabe:'Abgabe (Bucket)',an:'geht an',ausgabe:'Ausgabe',abschluss:'Abschluss',karten:'Karten',parameter:'Parameter',werte:'Werte',wirkung:'Wirkung',ms:'Meilenstein',muster:'im Muster',bedeutung:'Bedeutung'}
  },
  einleitung:`<div class="a-hero">
  <p class="kicker">Anleitung · Planner LPH 3</p>
  <h1>Jede Aufgabe. Jeder Prüfpunkt. Einfach erklärt.</h1>
  <p class="lead">Der Terminplan sagt, <em>wann</em> etwas fertig sein muss. Der Planner sagt, <em>was das Büro dafür tut</em> und woran man erkennt, dass es fertig ist. Diese Anleitung erklärt den Muster-Planner LPH 3 Karte für Karte und Prüfpunkt für Prüfpunkt – mit Beispielen, mit den Grenzen zu Fachplanern und Auftraggeber und mit dem Bezug zum Muster-Terminplan. Wie der Terminplan selbst funktioniert, erklärt die <a href="./terminplan-hilfe.html">Anleitung zum Terminplan</a>.</p>
  <nav class="a-menu" aria-label="Kapitel" style="--a-spalten:4">
    {{WOCHEN_MENUE}}
    <a href="#aufbau"><span class="kicker">Teil I · Aufbau</span><strong>So arbeitet der Planner</strong><small>Abgaben, Karten, Prüfpunkte, Codes, Bausteine, Parameter und Meilensteine.</small></a>
    <a href="#karten"><span class="kicker">Teil II · Karten</span><strong>Alle {{KARTEN}} Karten erklärt</strong><small>Abgabe für Abgabe, jeder der {{PRUEFPUNKTE}} Prüfpunkte mit Erklärung.</small></a>
    <a href="#nachschlagen"><span class="kicker">Teil III · Nachschlagen</span><strong>Begriffe und Quellen</strong><small>Kurzes Glossar, Änderungen dieser Fassung, Fundstellen.</small></a>
  </nav>
  <div class="hinweis warm"><strong>Entwurf v{{VERSION}}.</strong> Die Aufgabenbibliothek ist ein Entwurf zur gemeinsamen Prüfung und noch nicht freigegeben. Termine des Musters sind Beispielwerte, keine Vertragsfristen. Was im Projekt geschuldet ist, sagt der Vertrag.</div>
</div>`,
  teil1:`<section class="kap" id="aufbau">
  <p class="kicker">Teil I · Aufbau</p>
  <h2>So arbeitet der Planner LPH 3</h2>
  <h3 id="wozu">Wozu der Planner da ist</h3>
  <p>In der Entwurfsplanung arbeiten viele gleichzeitig: wir, die Fachplaner, der Auftraggeber, die Behörden. Der Muster-Terminplan LPH 3 ordnet die Termine. Der Planner ordnet die <strong>Arbeit des Büros</strong>: Für jede Lieferung des Terminplans gibt es einen Bereich mit Karten, und jede Karte hat eine Checkliste, an der man sieht, ob die Arbeit wirklich fertig ist.</p>
  <p>Der <strong>Muster-Planner</strong> ist die Vorlage: schreibgeschützt, für alle Projekte gleich. In einem Projekt werden die Karten in den Planner des Projekts übernommen und angepasst – Karten, die nicht zutreffen, entfallen, Termine kommen aus dem Projektterminplan, Personen werden zugewiesen.</p>
  <h3 id="kette">Abgabe, Bucket, Karte, Prüfpunkt</h3>
  <div class="pl-kette">
    <div><strong>Abgabe</strong>eine Lieferung im Terminplan<br><code>M01</code></div>
    <div><strong>Bucket</strong>der Arbeitsbereich dieser Abgabe<br><code>A1</code></div>
    <div><strong>Karte</strong>eine Aufgabe des Büros mit prüfbarem Ergebnis<br><code>L3.BTK.1</code></div>
    <div><strong>Prüfpunkt</strong>eine Kontrolle auf der Checkliste<br><code>L3.BTK.1-05</code></div>
  </div>
  <p>Eine <strong>Abgabe</strong> ist etwas, das das Büro verlässt oder intern freigegeben wird: die Planungsgrundlagen an die Fachplaner, ein Planpaket an den Auftraggeber, die Kostenberechnung. Jede Abgabe ist ein <strong>Bucket</strong>. Darin liegen die <strong>Karten</strong> – je eine Arbeit, die eine Person übernimmt. Jede Karte hat eine <strong>Checkliste</strong>; jeder Punkt darauf ist ein <strong>Prüfpunkt</strong>.</p>
  <h3 id="abgaben">Die sieben Abgaben</h3>
  {{ABGABEN}}
  <h3 id="form">Jede Abgabe hat dieselbe Form</h3>
  <div class="schritte">
    <div class="schritt"><span class="nr">1</span><div><h4>Erarbeiten</h4><p>Mehrere Karten erzeugen den Inhalt der Abgabe: Pläne, Listen, Texte.</p></div></div>
    <div class="schritt"><span class="nr">2</span><div><h4>Ausgeben</h4><p>Genau eine Karte mit dem Label «Abgabe»: prüfen, freigeben, verschicken, Versand dokumentieren. Sie endet mit dem Versand.</p></div></div>
    <div class="schritt"><span class="nr">3</span><div><h4>Abschließen</h4><p>Genau eine Karte: Rückmeldung oder Entscheidung erfassen, bewerten, verteilen. Damit ist die Abgabe erledigt.</p></div></div>
  </div>
  <p>Die Abgabe A7 hat davor noch einen Schritt <strong>Prüfen</strong> (interne Abschlussprüfung, M09). Zwischen Ausgeben und Abschließen liegt meist die Prüfzeit des Auftraggebers. Sie ist <strong>Wartezeit</strong>, keine Aufgabe des Büros: Im Planner steht sie als «wartet auf» bei der folgenden Karte.</p>
  <div class="hinweis"><strong>Nur Arbeit des Büros.</strong> Was Fachplaner erstellen oder der Auftraggeber entscheidet, ist keine Karte. Unsere Karten sind das Vorbereiten, Koordinieren, Prüfen und Übernehmen. Beispiel: Den Bauteilkatalog erstellt die Bauphysik; unsere Karten sind die Aufbauvorgaben vorher (L3.BTK.1) und das Prüfen und Übernehmen danach (L3.KLA.1, L3.BTK.2).</div>
  <h3 id="felder">Was auf einer Karte steht</h3>
  <p>In jedem Projekt zeigt die Karte unter «Fachliche Einordnung» dieselben Angaben, die hier in Teil II bei jeder Karte stehen:</p>
  <div class="a-tab-wrap"><table class="a-tab a-begriffe"><tbody>
    <tr><td>Kennung</td><td>Der Code der Karte, z. B. <code>L3.GRU.2</code> (siehe unten). In einem Projekt führt der Link «Anleitung zu dieser Karte» direkt zur Erklärung hier.</td></tr>
    <tr><td>Terminplan PSP</td><td>Die Vorgänge des Muster-Terminplans, zu denen die Karte gehört.</td></tr>
    <tr><td>Ergebnis</td><td>Was am Ende vorliegt – so konkret, dass man es prüfen kann.</td></tr>
    <tr><td>Wer</td><td>Verantwortlich, wer prüft oder freigibt, und wer beteiligt ist.</td></tr>
    <tr><td>Anwendbar</td><td>Regelfall oder bedingt – und unter welcher Bedingung.</td></tr>
    <tr><td>Fertig, wenn</td><td>Woran man erkennt, dass die Karte erledigt ist. Wichtig dort, wo eine Karte mit dem Versand endet und die Prüfzeit danach nicht mehr dazugehört.</td></tr>
    <tr><td>Grundlage</td><td>Woher die Aufgabe kommt. <strong>H</strong> HOAI, <strong>R</strong> Recht (z. B. BayBO, BauGB, BGB), <strong>V</strong> Vertrag – nur geschuldet, wenn vereinbart, <strong>E</strong> Empfehlung oder Norm (Architektenkammer, DIN), <strong>I</strong> interner Bürostandard.</td></tr>
  </tbody></table></div>
  <h3 id="codes">Codes lesen</h3>
  <p>Ein Code hat die Form <code>L3.&lt;Objekt&gt;.&lt;Zustand&gt;</code>. <code>L3</code> ist die Leistungsphase. Das Objekt ist ein Arbeitsergebnis mit drei Buchstaben (GRU Grundrisse, BTK Bauteilkatalog, QUA Qualitätsliste …; alle in der Tabelle <a href="#alle-codes">Alle Codes</a>) oder eine Abgabe (A1 bis A7). Der Zustand ist der Stand des Ergebnisses – <strong>1</strong> Arbeitsstand 01, <strong>2</strong> Stand 02, <strong>3</strong> Endstand – oder der Schritt der Abgabe: <strong>PRF</strong> prüfen, <strong>AUS</strong> ausgeben, <strong>ABS</strong> abschließen.</p>
  <div class="beispiele"><div class="beispiel"><strong>L3.GRU.2</strong>Die Karte «Grundrisse auf Stand 02 fortschreiben» – und zugleich ihr Ergebnis, die Grundrisse Stand 02.</div><div class="beispiel"><strong>L3.A4.AUS</strong>Die Ausgabe-Karte der Abgabe A4. Ihr dritter Prüfpunkt heißt <code>L3.A4.AUS-03</code>.</div></div>
  <p>Codes sind stabil: Sie hängen nicht an Reihenfolge, Bucket oder PSP-Nummer und werden <strong>nie neu vergeben</strong>. Wird ein Prüfpunkt gestrichen, bleibt seine Nummer frei – so wie <code>L3.BTK.1-06</code> seit v0.3.6. Wer in einem Protokoll oder einer Liste auf einen Prüfpunkt verweist, meint damit auch später noch dasselbe.</p>
  <h3 id="alle-codes">Alle Codes auf einen Blick</h3>
  <p>Jede Zeile ist ein Objekt: ein Arbeitsergebnis mit seinen Ständen oder eine Abgabe mit ihren Schritten. Daneben steht die Karte, die den Stand erzeugt; ein Klick führt zu ihrer Erklärung in Teil II. Die Codes in den Karten eines Projekts und in den Listen verlinken hierher: Diese Tabelle ist die eine Stelle, an der alle Codes erklärt sind. Sie wird aus der Aufgabenbibliothek gebaut und ist darum immer auf ihrem Stand.</p>
  {{CODES}}
  <p>Die übrigen Kürzel stehen je an einer Stelle: die Meilensteine <code>M00</code> bis <code>M11</code> unter <a href="#meilensteine">Meilensteine</a>, die Projektparameter <code>P-…</code> unter <a href="#parameter">Projektparameter</a>, die Bausteine PLAN, AUS, F, ABS und THEMA unter <a href="#bausteine">Bausteine</a> und die Grundlage einer Karte (H, R, V, E) unter <a href="#felder">Was auf einer Karte steht</a>.</p>
  <h3 id="kuerzel-listen">Kürzel und Nummern in den Listen</h3>
  <p>Jede Liste des Projekts (Projektstart → Listen) trägt den Code der Karte, die sie führt: die Klärungsliste <code>L3.KLA</code>, die Entscheidungsliste <code>L3.ENV · L3.A3</code>, die Planliste <code>L3.PLI.1</code>. In den Zeilen stehen dazu die Nummer eines Punkts (<strong>Nr 3</strong>), die Nummer einer Entscheidung (<strong>E-03</strong>), der Code einer Frage aus Disziplin und laufender Nummer (<strong>TWP-02</strong>), die Runde der Klärungsliste (<strong>01</strong>, <strong>02</strong>, <strong>03</strong>) und der Index eines Plans je Ausgabe. Die Kürzel kommen aus den Listen selbst:</p>
  {{KUERZEL_LISTEN}}
  <h3 id="staende">Arbeitsstand 01, Stand 02, Endstand</h3>
  <p>Die Pläne entstehen in drei Ständen. <strong>Arbeitsstand 01</strong> ist unser erster vollständiger Entwurf, noch ohne die Beiträge der Fachplaner (Abgabe A2). <strong>Stand 02</strong> ist der integrierte Stand: Rückmeldung des Auftraggebers, seine Entscheidungen und die Beiträge der Fachplaner sind eingearbeitet (Abgabe A4). Der <strong>Endstand</strong> ist der abgestimmte Stand am Ende der Phase (Abgabe A7). Jede Karte zeigt bei «Braucht», welche Ergebnisse anderer Karten sie voraussetzt; so sieht man, was zuerst fertig sein muss.</p>
  <h3 id="bausteine">Bausteine: wiederkehrende Prüfpunkte</h3>
  <p>Manche Prüfpunkte kommen in vielen Karten vor. Sie sind als Baustein markiert und hier einmal erklärt; in Teil II steht bei ihnen nur das, was in der jeweiligen Karte besonders ist.</p>
  {{BAUSTEINE}}
  <h3 id="parameter">Projektparameter und bedingte Karten</h3>
  <p>Nicht jedes Projekt braucht jede Karte. Die Projektparameter werden zu Beginn im Projektstartvermerk festgelegt (L3.PSV.1-07). Sie bestimmen, welche Karten entfallen und welche Themenpakete es gibt. Karten mit dem Hinweis <span class="pl-tag pl-tag-b">bedingt</span> gibt es nur, wenn ihre Bedingung zutrifft.</p>
  {{PARAMETER}}
  <h3 id="rollen">Wer macht was</h3>
  <div class="a-tab-wrap"><table class="a-tab a-begriffe"><tbody>
    <tr><td>Projektleitung</td><td>Verantwortet Organisation, Koordination, Ausgaben und Abschlüsse; benennt die Bearbeitenden.</td></tr>
    <tr><td>Mitarbeiter/in Architektur</td><td>Erarbeitet Pläne, Listen und Texte; ein Themenpaket bearbeitet eine Person vollständig.</td></tr>
    <tr><td>Kostenplanung</td><td>Mengen, Kostenberechnung, Vergleich mit Schätzung und Budget – im Büro oder durch die Projektleitung.</td></tr>
    <tr><td>Büroleitung</td><td>Gibt gestalterisch und fachlich frei, bevor etwas das Büro verlässt.</td></tr>
    <tr><td>Auftraggeber</td><td>Stellt Grundlagen, entscheidet, beauftragt die Fachplaner, gibt frei. Seine Prüfzeiten sind Wartezeit.</td></tr>
    <tr><td>Fachplaner</td><td>Planen ihr Fach, liefern Beiträge, Texte und Kostenbeiträge. Für das Zusammenpassen aller Fachplanungen bleibt der Entwurfsverfasser verantwortlich (BayBO Art. 51 Abs. 2).</td></tr>
  </tbody></table></div>
  <h3 id="termine">Termine aus dem Terminplan</h3>
  <p>Jede Karte ist über die Vorgänge des Terminplans verknüpft, nicht über PSP-Nummer oder Titel. Es gibt drei Arten: <strong>führt aus</strong> – die Karte ist die Arbeit für diesen Vorgang, sie beginnt mit dem frühesten und ist mit dem spätesten fällig; <strong>fällig mit</strong> – die Karte hat keinen eigenen Vorgang, muss aber zu einem Meilenstein fertig sein; <strong>wartet auf</strong> – ein Vorgang Dritter, etwa die Prüffrist des Auftraggebers, muss vorher enden. In einem Projekt übernimmt «Termine aus Terminplan» im Planner die Daten aus dem Projektterminplan.</p>
  <h3 id="meilensteine">Die Meilensteine M00 bis M11</h3>
  <p>Die Daten sind die des Muster-Terminplans v{{TERMINPLAN}} (ein Beispielprojekt ab 04.01.2027).</p>
  {{MEILENSTEINE}}
  <h3 id="erledigt">Wann ist eine Karte erledigt?</h3>
  <p>Wenn das Ergebnis vorliegt und «Fertig, wenn» erfüllt ist. Die Prüfpunkte helfen dabei: Jeder abgehakte Punkt ist eine erledigte Kontrolle. Passt ein Prüfpunkt im Projekt nicht, wird er angepasst oder gestrichen – mit einem kurzen Satz in den Notizen der Karte, warum. Beim Phasenabschluss (L3.PAB.1) fließen solche Änderungen als Vorschlag zurück in die Bibliothek; die Vorlage selbst ändert nur die Bibliothekspflege.</p>
</section>`,
  teil2:`<p>Jede Karte zeigt oben, was auch im Planner steht: Code, Schritt, Ergebnis, Verantwortliche, Termine und Voraussetzungen. Darunter folgt jeder Prüfpunkt im Wortlaut der Bibliothek, mit einer Erklärung und, wo es hilft, einem Beispiel. Die Beispiele sind erfunden und zeigen den Gedanken, keine Projektdaten.</p>`,
  bausteine:{
    PLAN:{titel:'Planroutine',kurz:'Planroutine: Plankopf, Index, Datum und Planliste sind aktuell.',
      text:'Bei jedem Plan, der neu entsteht oder sich ändert: Plankopf, Index und Datum stimmen, und die Planliste ist nachgeführt. Bei Stand 02 und Endstand sind die Änderungen gegenüber dem vorigen Stand markiert. So verschickt niemand einen alten Stand, und jeder Empfänger sieht, was neu ist.'},
    AUS:{titel:'Ausgaberoutine',kurz:'Ausgaberoutine: vollständig, geprüft, freigegeben, verschickt, dokumentiert.',
      text:'Bevor etwas das Büro verlässt: vollständig gegen die Planliste, von einer zweiten Person geprüft (Vier-Augen-Prinzip), von der Büroleitung freigegeben, mit Anschreiben und Frist verschickt, und der Versand ist dokumentiert – Datum, Verteiler, Index. Nur so lässt sich später belegen, wer wann welchen Stand bekommen hat.'},
    F:{titel:'Terminplan fortschreiben',kurz:'Terminplan und Entscheidungsliste werden aktualisiert und mitgeschickt.',
      text:'Das Fortschreiben des Terminplans ist eine Grundleistung der LPH 3 (HOAI Anlage 10 LPH 3 f). Bei jeder Ausgabe werden Terminplan und Entscheidungsliste auf den aktuellen Stand gebracht und mitgeschickt. So sieht der Empfänger bei jeder Abgabe, wo das Projekt steht und welche Entscheidungen offen sind.'},
    ABS:{titel:'Abschlussroutine',kurz:'Abschlussroutine: Rückmeldung erfassen, bewerten, zuweisen; Entscheidungsliste aktualisieren.',
      text:'Nach jeder Abgabe: die Rückmeldung vollständig erfassen (jede Anmerkung einzeln), bewerten, einer Person zuweisen und die Entscheidungsliste aktualisieren. Eine Rückmeldung ist noch keine Freigabe – sie wird verarbeitet.'},
    THEMA:{titel:'Themenpaket',kurz:'Themenpaket-Routine – siehe Abgabe A5.',
      text:'Die Schritte eines Themenpakets (Bäder, Treppen, Fassade, Licht, Bodenbeläge, weitere): Grenzen klären, Pläne im vertieften Maßstab, Varianten, Muster, Abstimmung mit den Fachplanern, Codes und Mengen, Entscheidungsvorlage. Eine Person bearbeitet das ganze Paket. Erklärt im Abschnitt <a href="#themenpaket">So arbeitet ein Themenpaket</a>.'}
  },
  parameter:{
    'P-FPL':'Bei «ja» entfällt die Karte L3.FPB.1, und das Kick-off kann direkt auf M01 folgen. Im Terminplan gibt es dafür beim Anlegen die Angabe «Erforderliche Fachplaner sind bereits beauftragt».',
    'P-DIS':'Bestimmt die Prüfpunkte je Disziplin in Matrix, Paket, Kick-off, Koordination, Objektbeschreibung und Kostenberechnung. Ohne Fachplaner entfallen SSM, PGF, A1.AUS, A1.ABS und KLA.',
    'P-GKL':'Bestimmt die Prüfpflichten für Standsicherheits- und Brandschutznachweis (FPB.1, GEN.1). Zu Beginn vorläufig aus der Vorplanung, bestätigt in L3.GEN.1.',
    'P-AGT':'Bei öffentlichem Auftraggeber wird produktneutral bemustert; die Vergabe der Fachplaner ist dann ein eigenes Verfahren mit eigenen Fristen.',
    'P-KOT':'Bestimmt, wie fein Mengen und Kostenberechnung sind (2. oder 3. Ebene der DIN 276).',
    'P-THE':'Je aktivem Thema eine Themenkarte. Felder ohne eigenes Thema kommen in L3.WEI.1, die im Projekt umbenannt wird.',
    'P-MUS':'Bei «nein» entfallen in den Themenpaketen die Prüfpunkte zu Mustern; entschieden wird mit Datenblättern und Bildern.',
    'P-BES':'Bauen im Bestand braucht zusätzliche Grundlagen (Bestandsaufnahme, Schadstoffe, Tragfähigkeit) – im Muster noch nicht ausgearbeitet.',
    'P-GRO':'Bei kleinen Projekten werden Planarten gebündelt und die Koordinationsrunden 01 und 02 zusammengelegt.'
  },
  meilensteine:{
    M00:'Startet die Phase mit dem Auftraggeber.',
    M00A:'Sache des Auftraggebers; Voraussetzung für das Kick-off.',
    M01:'Seit v1.7 auch an die angefragten Fachplaner: Im Muster liegt M01 vor M00A.',
    M02:'Aus Vorschlägen werden Vereinbarungen.',
    M03:'Danach Koordinationsrunde 01.',
    M04:'Entscheidungsvorlage beim Auftraggeber.',
    M05:'Der Auftraggeber entscheidet.',
    M06:'Erreicht mit der Bestätigung der Qualitätsliste.',
    M07:'Grundlage der Kostenberechnung.',
    M08:'Vorlage, noch keine Entscheidung.',
    M08A:'Die Entscheidung über Kosten und Budget.',
    M09:'Das Büro prüft sich selbst.',
    M10:'Übergabe und Erläuterung.',
    M11:'Projektbezogene Freigabe, keine Abnahme.'
  },
  themenpaket:{
    schritte:{
      VARIANTEN:{titel:'Varianten'},VERGLEICH:{titel:'Vergleich und Empfehlung'},MUSTER_AN:{titel:'Muster anfragen'},
      MUSTER_GEPRUEFT:{titel:'Muster prüfen'},VORLAGE:{titel:'Entscheidungsvorlage des Pakets'}
    }
  },
  buckets:{
    A1:{einleitung:'<p>In der ersten Abgabe bereiten wir alles vor, damit die Fachplaner anfangen können: Projektstart, Planliste, Bedarf an Fachplanern, die Schnittstellenmatrix, die Aufbauvorgaben für die Bauphysik und ein Paket mit vorläufigen Plänen. Sie endet mit dem Kick-off und der abgestimmten Schnittstellenliste. Im Muster gehen die Planungsgrundlagen (M01, 13.01.) noch vor der Beauftragung der Fachplaner (M00A, 26.01.) hinaus – deshalb an beauftragte <em>und</em> angefragte Fachplaner.</p>'},
    A2:{einleitung:'<p>Der erste vollständige Entwurfsstand an den Auftraggeber. Er wird parallel zur Arbeit der Fachplaner fertig; ihre Beiträge kommen erst in Stand 02. Die Abgabe endet, wenn die Rückmeldung des Auftraggebers ausgewertet ist.</p>'},
    A3:{einleitung:'<p>Die Fachplaner liefern ihren Arbeitsstand 01. Wir koordinieren, sammeln Konflikte und bereiten auf, was der Auftraggeber entscheiden muss. Die Abgabe endet mit seinen protokollierten Entscheidungen (M05).</p>'},
    A4:{einleitung:'<p>Stand 02: Rückmeldung, Entscheidungen und Fachplanung sind eingearbeitet. Mit der Abstimmung dieses Stands steht fest, auf welchem Planstand die Kostenberechnung aufbaut.</p>'},
    A5:{einleitung:`<p>Die Bemusterung klärt die Qualitäten, bevor die Kosten berechnet werden: Ohne entschiedene oder angenommene Qualitäten wäre jede Kostenberechnung Raten. Die Entscheidungsfelder werden auf Themenpakete verteilt, und jedes Paket bearbeitet <strong>eine Person</strong> vollständig.</p>
<h3 id="themenpaket">So arbeitet ein Themenpaket</h3>
<p>Bäder, Treppen, Fassade, Licht, Bodenbeläge und weitere Themen folgen derselben Routine. Die Prüfpunkte, die in allen Paketen gleich lauten, sind hier einmal erklärt:</p>
<div class="a-tab-wrap"><table class="a-tab a-begriffe"><tbody>
<tr><td>Grenzen klären</td><td>Welche Entscheidungsfelder der Qualitätsliste gehören zum Paket, und wo endet es? Ohne klare Grenzen bearbeiten zwei Pakete dasselbe – oder keines.</td></tr>
<tr><td>Pläne</td><td>Im vertieften Maßstab (bei Innenräumen etwa 1:50 bis 1:20, HOAI Anlage 10 LPH 3 a), ausdrücklich als Entwurf. Verlege- und Ausführungspläne sind LPH 5.</td></tr>
<tr><td>Varianten</td><td>Je Entscheidungsfeld mindestens zwei echte Alternativen, geprüft auf Format, technische Kennwerte, Pflege und Lieferbarkeit; die Herstellerdaten werden abgelegt (Produktbibliothek). Zwei Varianten zeigen dem Auftraggeber, dass es eine Wahl gibt – und was sie kostet.</td></tr>
<tr><td>Vergleich und Empfehlung</td><td>Die Varianten werden nach Gestaltung, Funktion, Unterhalt und Kosten verglichen, und wir empfehlen eine. Jeder Preis mit Quelle und Datum; Herstellerangaben, die wir nicht prüfen konnten, sind gekennzeichnet. <em>Beispiel:</em> Fliese A 85 €/m² (Händlerangebot vom 12.02.), Fliese B 140 €/m² (Listenpreis, ungeprüft).</td></tr>
<tr><td>Muster anfragen</td><td>Früh anfragen: Lieferzeiten sind Wartezeit. Den Eingang nachhalten; was fehlt, wird als Vorbehalt markiert. Ohne vereinbarte Muster (P-MUS = nein) entfallen diese Punkte.</td></tr>
<tr><td>Muster prüfen</td><td>Stimmt das Muster mit dem Datenblatt überein? Im Zusammenhang beurteilen – neben den anderen Materialien, bei Tageslicht –, fotografieren und mit Referenzcode in die Musterliste.</td></tr>
<tr><td>Fachplaner</td><td>Was das Paket technisch berührt, mit dem zuständigen Fachplaner abstimmen und offene Fragen stellen.</td></tr>
<tr><td>Codes und Mengen</td><td>Codes in Plänen und Liste, Mengen ableitbar, Kostenwirkung je Variante genannt. Gehört eine Position zur KG 400 (Sanitärobjekte, Leuchten), rechnet sie der Fachplaner in seinem Kostenbeitrag.</td></tr>
<tr><td>Entscheidungsvorlage des Pakets</td><td>Varianten mit Mustern, Empfehlung, Kostenwirkung und Folgen – an die Projektleitung, die alle Pakete zusammenführt (L3.A5.AUS).</td></tr>
</tbody></table></div>`},
    A6:{einleitung:'<p>Mit den abgestimmten Beiträgen der Fachplaner (M07) und der Qualitätsliste (M06) entsteht die Kostenberechnung. Die Abgabe trennt bewusst die Vorlage (M08) von der Entscheidung des Auftraggebers über Kosten und Budget (M08A). Das Werkzeug ist die <a href="./kostenberechnung.html">Kostenberechnung im Office</a>, erklärt in der <a href="./kostenberechnung-hilfe.html">Anleitung zur Kostenberechnung</a>.</p>'},
    A7:{einleitung:'<p>Endstände, Dokumentation, interne Prüfung, Übergabe und Freigabe – und der Blick zurück: Was hat die Phase gekostet, was soll die Bibliothek beim nächsten Mal anders machen?</p>'}
  },
  karten:{...a1a2,...a3a4,...a5,...a6a7},
  teil3:`<section class="kap" id="nachschlagen">
  <p class="kicker">Teil III · Nachschlagen</p>
  <h2>Begriffe, Änderungen und Quellen</h2>
  <h3 id="begriffe">Begriffe</h3>
  <div class="a-tab-wrap"><table class="a-tab a-begriffe"><tbody>
    <tr><td>Aufbauvorgaben</td><td>Unsere Entwurfsannahmen zu den Regelbauteilen (Konstruktion, Schichten, Materialien, angenommene Dicken) als Grundlage für den Bauteilkatalog der Bauphysik (L3.BTK.1).</td></tr>
    <tr><td>Bauteilkatalog</td><td>Die Bauteile mit bemessenen Schichten und Kennwerten; erstellt von der Bauphysik (HOAI Anlage 1 Nr. 1.2.2, Besondere Leistung). Arbeitsstand 01 zu M03, Endstand zu M07.</td></tr>
    <tr><td>Besondere Leistung</td><td>Eine Leistung außerhalb der Grundleistungen der HOAI; geschuldet nur, wenn vereinbart.</td></tr>
    <tr><td>Entscheidungsliste</td><td>Alle Entscheidungen des Projekts mit Status, Frist und Entscheider; wird bei jeder Ausgabe fortgeschrieben.</td></tr>
    <tr><td>Entscheidungsvorlage</td><td>Aufbereitung eines Entscheidungspunkts: Sachverhalt, Optionen, Folgen, Empfehlung, Frist.</td></tr>
    <tr><td>Gebäudeklasse</td><td>Einteilung nach BayBO Art. 2 Abs. 3 nach Höhe sowie Zahl und Größe der Nutzungseinheiten (GK 1 bis 5). Daraus folgen Brandschutzanforderungen und Prüfpflichten.</td></tr>
    <tr><td>Klärungsliste</td><td>Die Konflikte aus der Koordination mit Ort, Beteiligten, Lösungsvorschlag, Verantwortlichem und Frist.</td></tr>
    <tr><td>Kostenbeitrag</td><td>Die Kosten eines Fachplaners für sein Fach (z. B. KG 400 von HLS und ELT), die in unsere Kostenberechnung einfließen.</td></tr>
    <tr><td>KG 300 / KG 400</td><td>Kostengruppen der DIN 276: Baukonstruktionen und Technische Anlagen. Das Büro rechnet die KG 300, die KG 400 liefern die Fachplaner.</td></tr>
    <tr><td>Prüfpflicht</td><td>Ob Standsicherheits- oder Brandschutznachweis von Prüfsachverständigen bescheinigt oder von der Behörde geprüft werden müssen (BayBO Art. 62a, 62b).</td></tr>
    <tr><td>Qualitäts- und Ausstattungsliste</td><td>Alle Entscheidungsfelder der Bemusterung mit Qualität, Referenzcode und Status – nach der Bemusterung die Kostenbasis.</td></tr>
    <tr><td>Rückmeldeliste</td><td>Die Anmerkungen des Auftraggebers zu einem Planstand, einzeln nummeriert, bewertet und zugewiesen.</td></tr>
    <tr><td>Schnittstellenmatrix / -liste</td><td>Wer plant, wer wirkt mit, wer liefert Angaben – je Thema und Disziplin. v0 ist unser Vorschlag, v1 die im Kick-off abgestimmte Liste.</td></tr>
    <tr><td>Themenpaket</td><td>Ein Bemusterungsthema (z. B. Bäder), das eine Person vollständig bearbeitet: Pläne, Varianten, Muster, Entscheidungsvorlage.</td></tr>
    <tr><td>Wartezeit</td><td>Zeit, in der Dritte arbeiten oder prüfen (Fachplaner, Auftraggeber, Behörden). Sie steht im Terminplan, aber nicht als Karte im Planner.</td></tr>
  </tbody></table></div>
  <h3 id="neu">Änderungen in v{{VERSION}}</h3>
  <ul class="a-liste">
    <li><strong>Fachplanerbedarf (L3.FPB.1):</strong> Wir fragen Umfang an, prüfen Angebote nebeneinander auf Lücken und Doppelungen und fordern die Beauftragung vor dem Kick-off an; aus der Gebäudeklasse folgt, wer die Nachweise erstellt und ob sie geprüft werden.</li>
    <li><strong>Vorschlag vor dem Kick-off:</strong> Liefertermine (L3.SSM.1-05) und Austauschformate (L3.PLI.1-06) sind ein Vorschlag und werden im Kick-off verbindlich (L3.A1.ABS-03, -07).</li>
    <li><strong>Aufbauvorgaben (L3.BTK.1):</strong> als Annahme, bemessen von der Bauphysik; Offenes als «offen – Bemusterung»; nur kritische Anschlüsse; keine Kostengruppen mehr (Prüfpunkt 06 gestrichen).</li>
    <li><strong>Keine Fachleistung, keine Doppelung:</strong> Den Katalog der Bauphysik gleichen wir ab, statt ihre Nachweise nachzurechnen (L3.KLA.1-04); die Abstimmung zwischen Technik und Tragwerk halten wir nach (L3.KLA.1-06). Doppelte Prüfpunkte in BTK.2, QUA.1/A5.AUS und GEN.1/FPB.1 sind aufgelöst.</li>
    <li><strong>Zeitfolge und Kosten:</strong> Der Bauteilkatalog der Bauphysik kommt erst mit M03 (L3.QUA.1-04). Positionen der KG 400 gehen an die Fachplaner (L3.QUA.1-05, L3.KOB.1-02). Mengen kommen aus dem Modell über die Klassifizierung (L3.MEN.1-02).</li>
    <li><strong>Weitere Klarstellungen:</strong> GRZ/GFZ gehören zum Baurechts-Check; Fassade nur mit angenommenen Dicken und kritischen Anschlüssen; Stunden beim Phasenabschluss nur je Abgabe, nie je Person.</li>
    <li><strong>Korrektur vom 20.12.2026 (L3.FPB.1-04):</strong> «Energienachweis» statt «GEG-Nachweis», unabhängig davon, wie das Gesetz heißt, nach dem er geführt wird.</li>
    <li><strong>Muster-Terminplan v{{TERMINPLAN}}:</strong> M01 heißt «Vorläufige Planungsgrundlagen an die Fachplaner übermittelt (beauftragte und angefragte)».</li>
  </ul>
  <h3 id="quellen">Quellen</h3>
  <ul class="a-liste">
    <li><a href="https://www.gesetze-im-internet.de/hoai_2013/anlage_10.html">HOAI Anlage 10</a> – Objektplanung Gebäude und Innenräume, Grundleistungen und Besondere Leistungen der LPH 1 bis 3</li>
    <li><a href="https://www.gesetze-im-internet.de/hoai_2013/anlage_14.html">HOAI Anlage 14</a> – Tragwerksplanung · <a href="https://www.gesetze-im-internet.de/hoai_2013/anlage_15.html">HOAI Anlage 15</a> – Technische Ausrüstung · <a href="https://www.gesetze-im-internet.de/hoai_2013/anlage_1.html">HOAI Anlage 1</a> – Bauphysik (1.2)</li>
    <li><a href="https://www.gesetze-bayern.de/Content/Document/BayBO-2">BayBO Art. 2</a> – Gebäudeklassen · <a href="https://www.gesetze-bayern.de/Content/Document/BayBO-51">Art. 51</a> – Entwurfsverfasser · <a href="https://www.gesetze-bayern.de/Content/Document/BayBO-62a">Art. 62a</a> – Standsicherheitsnachweis · <a href="https://www.gesetze-bayern.de/Content/Document/BayBO-62b">Art. 62b</a> – Brandschutznachweis</li>
    <li><a href="https://www.gesetze-im-internet.de/bbaug/__34.html">BauGB § 34</a> – Einfügen in die Umgebung · <a href="https://www.gesetze-im-internet.de/bgb/__650p.html">BGB § 650p</a> – Pflichten aus dem Architektenvertrag</li>
    <li><a href="https://www.byak.de/data/Recht/Schnittstellenliste_Gebaeude_Innenraeume.pdf">Bayerische Architektenkammer: Leistungskatalog mit Definition der Schnittstellen</a> · <a href="https://www.byak.de/data/pdfs/Recht/Merkblaetter/M08_HOAI_Koordinations-und-Integrationspflicht_Januar_2021.pdf">Merkblatt M08: Koordinations- und Integrationspflicht</a></li>
    <li>DIN 276 (Kosten im Bauwesen) und DIN 277 (Grundflächen und Rauminhalte) – Normtexte nicht wiedergegeben.</li>
    <li>Im Office: <a href="./terminplan-hilfe.html">Anleitung zum Terminplan</a> · <a href="./kostenberechnung-hilfe.html">Anleitung zur Kostenberechnung</a> · <a href="./projektstart.html">Projektstart mit den Bürovorlagen LPH 3</a></li>
  </ul>
  <p class="meta">Keine Rechtsberatung. Gesetzestexte gelten in ihrer aktuellen Fassung; im Zweifel den Wortlaut nachlesen.</p>
</section>`,
  fuss:'TBA Office · Internes Arbeitsmittel · Aufgabenbibliothek LPH 3 v{{VERSION}} (Entwurf) · Muster-Terminplan LPH 3 v{{TERMINPLAN}} · Stand {{STAND}} · Siehe auch die <a href="./terminplan-hilfe.html">Anleitung zum Terminplan</a>.'
};
