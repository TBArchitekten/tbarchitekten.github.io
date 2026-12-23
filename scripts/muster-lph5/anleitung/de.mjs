// Anleitung Planner LPH 5 · Erklärungen auf Deutsch (Office). Karten- und Prüfpunkttexte stehen in der Bibliothek
// (scripts/lph5-bibliothek/bibliothek.mjs); hier steht nur, was sie bedeuten. Schlüssel der Prüfpunkte: Nummer ohne
// Kartencode ("01", "02" …). Wert: Erklärung oder [Erklärung, Beispiel]. Bei Bausteinen ersetzt eine eigene Erklärung
// den Kurztext des Bausteins. Keine Projekt-, Kunden- oder Personennamen: Das Repository ist öffentlich.
// Normen und Vorschriften nur mit ihrem Namen, nie mit ihrem Text.
import a1a3 from './de-a1-a3.mjs';
import a4a5 from './de-a4-a5.mjs';
import a6a7 from './de-a6-a7.mjs';

export default {
  sprache:'de',
  stand:'20.12.2026',
  titel:'Planner LPH 5 · Anleitung | TBA Office',
  beschreibung:'TBA Office Planner LPH 5: was die Ausführungsplanung ist und alle Karten und Prüfpunkte der Aufgabenbibliothek einfach erklärt, mit Beispielen und dem Bezug zum Muster-Terminplan.',
  ui:{
    marke:'TBA Office · Anleitung',zurueck:'‹ Zum Muster-Planner',muster:'Muster',beispiel:'Beispiel:',
    ergebnis:'Ergebnis',wer:'Wer',pruefung:'Prüfung',beteiligte:'Beteiligte',anwendbar:'Anwendbar',wann:'Wann',braucht:'Braucht',
    fertig:'Fertig, wenn',grundlage:'Grundlage',abgabe:'Abgabe',bedingt:'bedingt',an:'an',abgaben:'Abgaben',
    baustein:'Baustein',gestrichen:'Gestrichen – die Nummer bleibt frei',
    fuehrtAus:'Führt aus',faelligMit:'Fällig mit',wartetAuf:'Wartet auf',
    schritte:{Erarbeiten:'Erarbeiten',Prüfen:'Prüfen',Ausgeben:'Ausgeben',Abschließen:'Abschließen'},
    rollen:{'Ausgabe':'Ausgabe','Abschluss':'Abschluss','Interne Prüfung':'Interne Prüfung','Weiterer Meilenstein':'Weiterer Meilenstein','Weiterer Vorgang':'Weiterer Vorgang'},
    empfaenger:{},
    teil2kicker:'Teil II · Die Karten',teil2titel:'Alle Karten und Prüfpunkte, Abgabe für Abgabe',
    codes:{code:'Code',bedeutung:'Bedeutung',staende:'Stände oder Schritte · Karte',durch:'→',disziplinen:'Disziplinen',
      zustaendigkeit:'Zuständigkeit in der Schnittstellen- und Liefermatrix',planarten:'Planarten in der Planliste'},
    spalten:{abgabe:'Abgabe (Bucket)',an:'geht an',ausgabe:'Ausgabe',abschluss:'Abschluss',karten:'Karten',parameter:'Parameter',werte:'Werte',wirkung:'Wirkung',ms:'Meilenstein',muster:'im Muster',bedeutung:'Bedeutung',
      grundleistung:'Grundleistung (Kurzfassung)',heisst:'Was das heißt'}
  },
  einleitung:`<div class="a-hero">
  <p class="kicker">Anleitung · Planner LPH 5</p>
  <h1>Vom genehmigten Entwurf zum Plan, nach dem gebaut wird.</h1>
  <p class="lead">Die Ausführungsplanung (LPH 5) macht aus dem Entwurf die ausführungsreife Lösung: Werkpläne, Details und Texte, nach denen ausgeschrieben und gebaut wird – abgestimmt mit allen Fachplanern. Der Terminplan sagt, <em>wann</em> etwas fertig sein muss. Der Planner sagt, <em>was das Büro dafür tut</em> und woran man erkennt, dass es fertig ist. Diese Anleitung erklärt zuerst die Leistungsphase und den Planner, dann jede Karte und jeden Prüfpunkt – mit Beispielen, mit den Grenzen zu Fachplanern, Auftraggeber und Firmen und mit dem Bezug zum Muster-Terminplan. Wie der Terminplan selbst funktioniert, erklärt die <a href="./terminplan-hilfe.html#planung-lph5">Anleitung zum Terminplan</a>.</p>
  <nav class="a-menu" aria-label="Kapitel" style="--a-spalten:4">
    {{WOCHEN_MENUE}}
    <a href="#aufbau"><span class="kicker">Teil I · Aufbau</span><strong>Die LPH 5 und der Planner</strong><small>Grundleistungen, Abgaben, Planläufe, Karten, Codes, Bausteine, Parameter und Meilensteine.</small></a>
    <a href="#karten"><span class="kicker">Teil II · Karten</span><strong>Alle {{KARTEN}} Karten erklärt</strong><small>Abgabe für Abgabe, jeder der {{PRUEFPUNKTE}} Prüfpunkte mit Erklärung.</small></a>
    <a href="#nachschlagen"><span class="kicker">Teil III · Nachschlagen</span><strong>Begriffe und Quellen</strong><small>Kurzes Glossar, Stand dieser Fassung, Fundstellen.</small></a>
  </nav>
  <div class="hinweis warm"><strong>Entwurf v{{VERSION}}.</strong> Die Aufgabenbibliothek LPH 5 ist ein Entwurf zur gemeinsamen Prüfung und noch nicht freigegeben. Termine des Musters sind Beispielwerte, keine Vertragsfristen. Was im Projekt geschuldet ist, sagt der Vertrag. Prüfpunkte sind Arbeitshilfen des Büros, keine Rechtsberatung.</div>
</div>`,
  teil1:`<section class="kap" id="aufbau">
  <p class="kicker">Teil I · Aufbau</p>
  <h2>Die LPH 5 und der Planner</h2>
  <h3 id="wozu">Wozu der Planner da ist</h3>
  <p>In der Ausführungsplanung arbeiten viele gleichzeitig an denselben Bauteilen: wir, die Tragwerksplanung, die Technische Ausrüstung, Bauphysik und Brandschutz, später die Firmen. Der Muster-Terminplan LPH 5 ordnet die Termine. Der Planner ordnet die <strong>Arbeit des Büros</strong>: Für jede Abgabe des Terminplans gibt es einen Bereich mit Karten, und jede Karte hat eine Checkliste, an der man sieht, ob die Arbeit wirklich fertig ist.</p>
  <p>Der <strong>Muster-Planner</strong> ist die Vorlage: schreibgeschützt, für alle Projekte gleich. In einem Projekt werden die Karten, die zutreffen, in den Planner des Projekts übernommen – mit dem Code im Feld «Aufgabe / Kennung», mit Ergebnis, Einordnung und Checkliste aus dieser Vorlage. Termine kommen aus dem Projektterminplan, Personen werden zugewiesen. Über den Code führt jede Karte im Projekt zu ihrer Erklärung hier.</p>
  <h3 id="lph5">Was die LPH 5 ist</h3>
  <p>Die HOAI beschreibt die Ausführungsplanung in Anlage 10 (Gebäude und Innenräume) mit sechs Grundleistungen. Kurz gesagt: Aus der Entwurfs- und Genehmigungsplanung entsteht die <strong>ausführungsreife Lösung</strong>, zeichnerisch und textlich, als Grundlage für die Leistungsverzeichnisse (LPH 6) und für die Ausführung. Die Tabelle nennt jede Grundleistung und die Karten, die sie erarbeiten:</p>
  {{HOAI}}
  <p><strong>Besondere Leistungen</strong> der LPH 5 sind nur geschuldet, wenn sie vereinbart sind: eine detaillierte Objektbeschreibung als Grundlage einer Leistungsbeschreibung mit Leistungsprogramm, das Prüfen der Ausführungspläne, die ein Unternehmen auf dieser Grundlage ausarbeitet, das Fortschreiben von Raumbüchern in detaillierter Form, das Mitwirken beim Anlagenkennzeichnungssystem und das Prüfen und Anerkennen von Plänen Dritter für Anlagen, die nicht in den anrechenbaren Kosten erfasst sind. Bei einer Leistungsbeschreibung mit Leistungsprogramm werden die ersten beiden ganz oder teilweise Grundleistung; die entsprechenden Grundleistungen entfallen dann (Parameter P-LPR). Das Raumbuch steuert der Parameter P-RBU.</p>
  <div class="hinweis"><strong>Was nicht zur LPH 5 des Büros gehört.</strong> Die Leistungsverzeichnisse sind LPH 6. Bemessen, Schal- und Bewehrungspläne sind Sache der Tragwerksplanung, die Schlitz- und Durchbruchspläne Sache der Technischen Ausrüstung (HOAI Anlagen 14 und 15). Werkstatt- und Montagepläne zeichnen die Firmen; wir prüfen die Montagepläne der Bauteile, die wir geplant haben (L5.MWP.1). Unsere Karten sind das Planen, Koordinieren, Integrieren und Prüfen.</div>
  <h3 id="kette">Abgabe, Bucket, Karte, Prüfpunkt</h3>
  <div class="pl-kette">
    <div><strong>Abgabe</strong>eine Lieferung im Terminplan<br><code>M02</code></div>
    <div><strong>Bucket</strong>der Arbeitsbereich dieser Abgabe<br><code>A2</code></div>
    <div><strong>Karte</strong>eine Aufgabe des Büros mit prüfbarem Ergebnis<br><code>L5.GRU.1</code></div>
    <div><strong>Prüfpunkt</strong>eine Kontrolle auf der Checkliste<br><code>L5.GRU.1-03</code></div>
  </div>
  <p>Eine <strong>Abgabe</strong> ist etwas, das das Büro verlässt: der Bearbeitungsrahmen an alle Beteiligten, ein Arbeitsstand an die Fachplaner, der koordinierte Stand an den Auftraggeber, die Ausführungsplanung zur Ausgabe. Jede Abgabe ist ein <strong>Bucket</strong>. Darin liegen die <strong>Karten</strong> – je eine Arbeit, die eine Person übernimmt. Jede Karte hat eine <strong>Checkliste</strong>; jeder Punkt darauf ist ein <strong>Prüfpunkt</strong>.</p>
  <h3 id="abgaben">Die sieben Abgaben</h3>
  {{ABGABEN}}
  <h3 id="planlaeufe">Arbeitsstände und Planläufe</h3>
  <p>Die Ausführungsplanung entsteht im Wechsel zwischen uns und den Fachplanern. Der Muster-Terminplan sieht dafür zwei <strong>Planläufe</strong> vor – Runden, in denen die Pläne aller Beteiligten zusammenkommen, übereinandergelegt und abgestimmt werden:</p>
  <div class="schritte">
    <div class="schritt"><span class="nr">1</span><div><h4>Arbeitsstand 01 an die Fachplaner (M02)</h4><p>Unsere Werkpläne, Leitdetails und die Detailliste als Grundlage ihrer Ausführungsplanung (Abgabe A2).</p></div></div>
    <div class="schritt"><span class="nr">2</span><div><h4>Planlauf 01 (M04)</h4><p>Die Fachplaner liefern ihren Arbeitsstand 01 mit Schlitzen und Durchbrüchen (M03). Wir prüfen, legen übereinander, erfassen und lösen die Kollisionen (Abgabe A3).</p></div></div>
    <div class="schritt"><span class="nr">3</span><div><h4>Arbeitsstand 02 (M05)</h4><p>Die Ergebnisse des Planlaufs 01 und die Detailpakete sind eingearbeitet; Grundlage der abgestimmten Fachbeiträge (Abgabe A4).</p></div></div>
    <div class="schritt"><span class="nr">4</span><div><h4>Planlauf 02 und Prüfung durch den Auftraggeber (M06, M06A)</h4><p>Die abgestimmten Fachbeiträge werden integriert; der koordinierte Stand geht mit M06A zur Prüfung an den Auftraggeber (Abgabe A5).</p></div></div>
    <div class="schritt"><span class="nr">5</span><div><h4>Ausgabe zur Ausführung (M07)</h4><p>Endstand mit den Hinweisen des Auftraggebers, letzte interne Prüfung, Ausgabe als Grundlage der Leistungsverzeichnisse (Abgabe A6).</p></div></div>
    <div class="schritt"><span class="nr">6</span><div><h4>Fortschreibung (M08, M09)</h4><p>Nach der Vergabe auf die beauftragten Firmen anpassen, Montagepläne prüfen, Rückläufe der Baustelle einarbeiten (Abgabe A7, bedingt).</p></div></div>
  </div>
  <h3 id="form">Jede Abgabe hat dieselbe Form</h3>
  <div class="schritte">
    <div class="schritt"><span class="nr">1</span><div><h4>Erarbeiten</h4><p>Mehrere Karten erzeugen den Inhalt der Abgabe: Pläne, Details, Listen, Texte.</p></div></div>
    <div class="schritt"><span class="nr">2</span><div><h4>Prüfen</h4><p>Wo der Terminplan eine interne Prüfung vorsieht (Abgaben A2, A4 und A6), prüft eine zweite Person den ganzen Stand, bevor er hinausgeht.</p></div></div>
    <div class="schritt"><span class="nr">3</span><div><h4>Ausgeben</h4><p>Genau eine Karte mit dem Label «Abgabe»: freigeben, verschicken, Versand dokumentieren. Sie endet mit dem Versand.</p></div></div>
    <div class="schritt"><span class="nr">4</span><div><h4>Abschließen</h4><p>Wo danach eine Rückmeldung kommt (Rückfragen der Fachplaner in A2, Prüfhinweise des Auftraggebers in A5, Folgeplanlauf in A7): erfassen, bewerten, zuweisen. Damit ist die Abgabe erledigt.</p></div></div>
  </div>
  <p>Zwischen Ausgeben und Abschließen liegt die Arbeit oder Prüfzeit anderer. Sie ist <strong>Wartezeit</strong>, keine Aufgabe des Büros: Im Planner steht sie als «wartet auf» bei der folgenden Karte.</p>
  <div class="hinweis"><strong>Nur Arbeit des Büros.</strong> Was Fachplaner erstellen, der Auftraggeber prüft oder Firmen zeichnen, ist keine Karte. Unsere Karten sind das Vorbereiten, Koordinieren, Integrieren und Prüfen. Beispiel: Die Schlitz- und Durchbruchspläne erstellt die Technische Ausrüstung; unsere Karten sind das Koordinieren ihrer Angaben (L5.SDP.1) und der abschließende Abgleich (L5.SDP.2).</div>
  <h3 id="felder">Was auf einer Karte steht</h3>
  <p>In jedem Projekt zeigt die Karte unter «Fachliche Einordnung» dieselben Angaben, die hier in Teil II bei jeder Karte stehen:</p>
  <div class="a-tab-wrap"><table class="a-tab a-begriffe"><tbody>
    <tr><td>Kennung</td><td>Der Code der Karte, z. B. <code>L5.GRU.2</code> (siehe unten). In einem Projekt führt der Link «Anleitung zu dieser Karte» direkt zur Erklärung hier.</td></tr>
    <tr><td>Terminplan PSP</td><td>Die Vorgänge des Muster-Terminplans, zu denen die Karte gehört.</td></tr>
    <tr><td>Ergebnis</td><td>Was am Ende vorliegt – so konkret, dass man es prüfen kann.</td></tr>
    <tr><td>Wer</td><td>Verantwortlich, wer prüft oder freigibt, und wer beteiligt ist.</td></tr>
    <tr><td>Anwendbar</td><td>Regelfall oder bedingt – und unter welcher Bedingung.</td></tr>
    <tr><td>Fertig, wenn</td><td>Woran man erkennt, dass die Karte erledigt ist. Wichtig dort, wo eine Karte mit dem Versand endet und die Prüfzeit danach nicht mehr dazugehört.</td></tr>
    <tr><td>Grundlage</td><td>Woher die Aufgabe kommt. <strong>H</strong> HOAI, <strong>R</strong> Recht (z. B. BayBO), <strong>V</strong> Vertrag – nur geschuldet, wenn vereinbart, <strong>E</strong> Empfehlung oder Norm (DIN, Richtlinien), <strong>I</strong> interner Bürostandard.</td></tr>
  </tbody></table></div>
  <h3 id="codes">Codes lesen</h3>
  <p>Ein Code hat die Form <code>L5.&lt;Objekt&gt;.&lt;Zustand&gt;</code>. <code>L5</code> ist die Leistungsphase. Das Objekt ist ein Arbeitsergebnis mit drei Buchstaben (GRU Grundrisse, LDT Leitdetails, KOL Klärungsliste der Planläufe …; alle in der Tabelle <a href="#alle-codes">Alle Codes</a>) oder eine Abgabe (A1 bis A7). Der Zustand ist der Stand des Ergebnisses – <strong>1</strong>, <strong>2</strong>, <strong>3</strong>, bei den Plänen Arbeitsstand 01, Arbeitsstand 02 und Endstand – oder der Schritt der Abgabe: <strong>PRF</strong> prüfen, <strong>AUS</strong> ausgeben, <strong>ABS</strong> abschließen.</p>
  <div class="beispiele"><div class="beispiel"><strong>L5.GRU.2</strong>Die Karte «Grundrisse 1:50 · Arbeitsstand 02» – und zugleich ihr Ergebnis, die Grundrisse im Arbeitsstand 02.</div><div class="beispiel"><strong>L5.A4.AUS</strong>Die Ausgabe-Karte der Abgabe A4. Ihr zweiter Prüfpunkt heißt <code>L5.A4.AUS-02</code>.</div></div>
  <p>Codes sind stabil: Sie hängen nicht an Reihenfolge, Bucket oder PSP-Nummer und werden <strong>nie neu vergeben</strong>. Wird ein Prüfpunkt gestrichen, bleibt seine Nummer frei. Wer in einem Protokoll oder einer Liste auf einen Prüfpunkt verweist, meint damit auch später noch dasselbe. Codes, die mit <code>L3</code> beginnen, stammen aus der Entwurfsplanung; sie führen zur <a href="./planner-lph3-hilfe.html">Anleitung zum Planner LPH 3</a>.</p>
  <h3 id="alle-codes">Alle Codes auf einen Blick</h3>
  <p>Jede Zeile ist ein Objekt: ein Arbeitsergebnis mit seinen Ständen oder eine Abgabe mit ihren Schritten. Daneben steht die Karte, die den Stand erzeugt; ein Klick führt zu ihrer Erklärung in Teil II. Die Codes in den Karten eines Projekts verlinken hierher. Die Tabelle wird aus der Aufgabenbibliothek gebaut und ist darum immer auf ihrem Stand.</p>
  {{CODES}}
  <p>Die übrigen Kürzel stehen je an einer Stelle: die Meilensteine <code>M00</code> bis <code>M09</code> unter <a href="#meilensteine">Meilensteine</a>, die Projektparameter <code>P-…</code> unter <a href="#parameter">Projektparameter</a>, die Bausteine PLAN, PRF, AUS, F, KOO und ABS unter <a href="#bausteine">Bausteine</a> und die Grundlage einer Karte (H, R, V, E, I) unter <a href="#felder">Was auf einer Karte steht</a>.</p>
  <h3 id="kuerzel-listen">Die Listen des Projekts</h3>
  <p>Die Karten der LPH 5 schreiben in dieselben Listen des Projekts wie die LPH 3 (Projektstart → Listen): Klärungsliste, Entscheidungsliste, Schnittstellen- und Liefermatrix, Fragenliste, Eingang, Planliste, Ausgaben, Verteiler, Austausch und Ablage. Die Listen werden nicht neu angelegt, sondern fortgeschrieben; ihr Kopf trägt den Code der Karte der LPH 3, mit der sie entstanden sind (etwa <code>L3.KLA</code> für die Klärungsliste). In den Zeilen stehen die Nummer eines Punkts, die Nummer einer Entscheidung (<strong>E-03</strong>), der Code einer Frage aus Disziplin und laufender Nummer (<strong>TWP-02</strong>) und der Index eines Plans je Ausgabe. Die Kürzel kommen aus den Listen selbst:</p>
  {{KUERZEL_LISTEN}}
  <h3 id="staende">Arbeitsstand 01, Arbeitsstand 02, Endstand – und der Planstatus</h3>
  <p>Die Pläne entstehen in drei Ständen. <strong>Arbeitsstand 01</strong> ist unsere erste vollständige Ausführungsplanung, noch ohne die Beiträge der Fachplaner (Abgabe A2). <strong>Arbeitsstand 02</strong> enthält die Ergebnisse des Planlaufs 01 und die Detailpakete (Abgabe A4). Der <strong>Endstand</strong> enthält die Hinweise des Auftraggebers und den Planlauf 02 (Abgabe A6). Jede Karte zeigt bei «Braucht», welche Ergebnisse anderer Karten sie voraussetzt; so sieht man, was zuerst fertig sein muss.</p>
  <p>Unabhängig vom Stand trägt jeder Plan einen <strong>Planstatus</strong>: <em>Vorabzug</em>, <em>zur Abstimmung</em> oder <em>zur Ausführung</em>. Den Status «zur Ausführung» bekommt ein Plan erst mit der Ausgabe M07 (L5.PLI.1-04). Wer auf der Baustelle einen Plan ohne diesen Status sieht, weiß: Danach wird nicht gebaut.</p>
  <h3 id="bausteine">Bausteine: wiederkehrende Prüfpunkte</h3>
  <p>Manche Prüfpunkte kommen in vielen Karten vor. Sie sind als Baustein markiert und hier einmal erklärt; in Teil II steht bei ihnen nur das, was in der jeweiligen Karte besonders ist.</p>
  {{BAUSTEINE}}
  <h3 id="parameter">Projektparameter und bedingte Karten</h3>
  <p>Nicht jedes Projekt braucht jede Karte und jeden Prüfpunkt. Die Projektparameter werden zu Beginn im Grundlagenvermerk festgelegt (L5.GRL.1-07). Sie bestimmen, welche Karten entfallen und welche Prüfpunkte gelten. Karten mit dem Hinweis <span class="pl-tag pl-tag-b">bedingt</span> gibt es nur, wenn ihre Bedingung zutrifft.</p>
  {{PARAMETER}}
  <h3 id="rollen">Wer macht was</h3>
  <div class="a-tab-wrap"><table class="a-tab a-begriffe"><tbody>
    <tr><td>Projektleitung</td><td>Verantwortet Grundlagen, Koordination der Planläufe, Ausgaben und Abschlüsse; benennt die Bearbeitenden.</td></tr>
    <tr><td>Mitarbeiter/in Architektur</td><td>Erarbeitet Werkpläne, Details, Listen und Texte; prüft die Montagepläne der Firmen.</td></tr>
    <tr><td>Büroleitung</td><td>Gibt gestalterisch und fachlich frei, bevor etwas das Büro verlässt.</td></tr>
    <tr><td>Auftraggeber</td><td>Beauftragt die Fachplaner, prüft den koordinierten Stand, entscheidet offene Qualitäten. Seine Prüfzeiten sind Wartezeit.</td></tr>
    <tr><td>Fachplaner</td><td>Planen ihr Fach aus und liefern ihre Beiträge; die Technische Ausrüstung dazu die Schlitz- und Durchbruchspläne, und sie prüft die Montage- und Werkstattpläne ihres Fachs. Für das Ineinandergreifen aller Fachplanungen bleibt der Entwurfsverfasser verantwortlich (BayBO Art. 51 Abs. 2).</td></tr>
    <tr><td>Firmen</td><td>Bekommen nach der Vergabe die für sie gültigen Pläne, legen Montagepläne vor und melden Rückfragen aus der Ausführung.</td></tr>
  </tbody></table></div>
  <h3 id="termine">Termine aus dem Terminplan</h3>
  <p>Jede Karte ist über die Vorgänge des Terminplans verknüpft, nicht über PSP-Nummer oder Titel. Es gibt drei Arten: <strong>führt aus</strong> – die Karte ist die Arbeit für diesen Vorgang, sie beginnt mit dem frühesten und ist mit dem spätesten fällig; <strong>fällig mit</strong> – die Karte hat keinen eigenen Vorgang, muss aber zu einem Meilenstein oder Vorgang fertig sein; <strong>wartet auf</strong> – ein Vorgang Dritter, etwa die Beiträge der Fachplaner oder die Prüfung durch den Auftraggeber, muss vorher enden. Ist eine Karte im Projekt mit den Vorgängen des Projektterminplans verknüpft, übernimmt «Termine aus Terminplan» im Planner die Daten.</p>
  <p>Seit dem Muster-Terminplan v0.4 hat jede Karte ihren Vorgang: Die Ausgabe des Prüfstands an den Auftraggeber (L5.A5.AUS) führt den Meilenstein M06A aus (06.01).</p>
  <h3 id="meilensteine">Die Meilensteine M00 bis M09 und M06A</h3>
  <p>Die Daten sind die des Muster-Terminplans v{{TERMINPLAN}} (ein Beispielprojekt ab 04.01.2027).</p>
  {{MEILENSTEINE}}
  <h3 id="erledigt">Wann ist eine Karte erledigt?</h3>
  <p>Wenn das Ergebnis vorliegt und «Fertig, wenn» erfüllt ist. Die Prüfpunkte helfen dabei: Jeder abgehakte Punkt ist eine erledigte Kontrolle. Passt ein Prüfpunkt im Projekt nicht, wird er angepasst oder gestrichen – mit einem kurzen Satz in den Notizen der Karte, warum. Beim Phasenabschluss (L5.PAB.1) fließen solche Änderungen als Vorschlag zurück in die Bibliothek; die Vorlage selbst ändert nur die Bibliothekspflege.</p>
  <h3 id="anschluss">Woher die LPH 5 kommt und wohin sie führt</h3>
  <p>Die LPH 5 beginnt mit der Genehmigung (LPH 4) und mit dem, was die Entwurfsplanung entschieden hat: dem Endstand der LPH 3 (L3.A7), der Qualitäts- und Ausstattungsliste (L3.QUA.2), dem Bauteilkatalog (L3.BTK.3) und den Themenpaketen wie Bäder (L3.BAD.1) oder Fassade (L3.FAS.1). Sie endet mit dem Planstand, auf dem die Leistungsverzeichnisse der LPH 6 aufbauen. Die Werkzeuge im Office dazu:</p>
  <div class="a-tab-wrap"><table class="a-tab a-begriffe"><tbody>
    <tr><td>Terminplan</td><td>Muster-Terminplan LPH 5 als Vorlage; Fristen und Meilensteine des Projekts. <a href="./terminplan-hilfe.html#planung-lph5">Anleitung</a></td></tr>
    <tr><td>Listen des Projekts</td><td>Klärungsliste, Entscheidungsliste, Schnittstellen, Fragenliste, Eingang, Planliste, Ausgaben, Verteiler (Projektstart → Listen).</td></tr>
    <tr><td>Mustermappe und Produktbibliothek</td><td>Offene Qualitätsentscheidungen vorbereiten (L5.A5.ABS-04); entschiedene Produkte mit Code in den Texten (L5.TXT.1-02).</td></tr>
    <tr><td>Pages</td><td>Der ausgegebene Stand als Planstand für den Auftraggeber (L5.A6.AUS-02).</td></tr>
    <tr><td>Projektwissen und Phasenwechsel</td><td>Beschlüsse der Phase festhalten und die Phase abschließen (L5.PAB.1).</td></tr>
    <tr><td>Leistungsverzeichnis und Vergabe</td><td>Die LPH 6 und 7 im Office: <a href="./vergabe-hilfe.html">Anleitung Vergabe LPH 6 und 7</a>.</td></tr>
  </tbody></table></div>
</section>`,
  teil2:`<p>Jede Karte zeigt oben, was auch im Planner steht: Code, Schritt, Ergebnis, Verantwortliche, Termine und Voraussetzungen. Darunter folgt jeder Prüfpunkt im Wortlaut der Bibliothek, mit einer Erklärung und, wo es hilft, einem Beispiel. Die Beispiele sind erfunden und zeigen den Gedanken, keine Projektdaten.</p>`,
  hoai:{
    a:['Ausführungsplanung mit allen für die Ausführung notwendigen Einzelangaben, zeichnerisch und textlich, auf der Grundlage der Entwurfs- und Genehmigungsplanung bis zur ausführungsreifen Lösung','Aus dem genehmigten Entwurf wird, was die Firmen kalkulieren und bauen können: Pläne und Texte mit allen Angaben.'],
    b:['Ausführungs-, Detail- und Konstruktionszeichnungen im erforderlichen Umfang und Detaillierungsgrad, bei Gebäuden zum Beispiel 1:50 bis 1:1','Werkpläne 1:50 und Details bis 1:1 – so viele und so genau, wie das Objekt es verlangt (die Detailliste L5.KAP.1 legt das fest).'],
    c:['Bereitstellen der Arbeitsergebnisse als Grundlage für die anderen fachlich Beteiligten sowie Koordination und Integration von deren Leistungen','Wir geben unsere Pläne den Fachplanern, prüfen ihre Beiträge und bringen alles in einen widerspruchsfreien Stand – in den Planläufen.'],
    d:['Fortschreiben des Terminplans','Mit jeder Ausgabe wird der Terminplan aktualisiert und mitgeschickt (Baustein F).'],
    e:['Fortschreiben der Ausführungsplanung auf Grund der gewerkeorientierten Bearbeitung während der Objektausführung','Nach der Vergabe wird die Planung an die beauftragten Firmen und Fabrikate angepasst und während der Ausführung fortgeschrieben.'],
    f:['Überprüfen erforderlicher Montagepläne der vom Objektplaner geplanten Baukonstruktionen und baukonstruktiven Einbauten auf Übereinstimmung mit der Ausführungsplanung','Legen Firmen Montagepläne für Bauteile vor, die wir geplant haben, prüfen wir, ob sie zu unserer Ausführungsplanung passen.']
  },
  bausteine:{
    PLAN:{titel:'Planroutine',kurz:'Planroutine: Plankopf, Index, Datum und Planliste sind aktuell.',
      text:'Bei jedem Plan, der neu entsteht oder sich ändert: Plankopf, Index und Datum stimmen, und die Planliste ist nachgeführt. Ab dem Arbeitsstand 02 sind die Änderungen gegenüber dem vorigen Stand markiert. So verschickt niemand einen alten Stand, und jeder Empfänger sieht, was neu ist.'},
    PRF:{titel:'Prüfroutine',kurz:'Prüfroutine: Prüfung dokumentiert, Korrekturen eingearbeitet und bestätigt.',
      text:'Jede interne Prüfung macht eine zweite Person (Vier-Augen-Prinzip). Sie hält fest, wann sie was mit welchem Ergebnis geprüft hat; die Korrekturen werden eingearbeitet, und die prüfende Person bestätigt sie. Erst dann geht der Stand in die Ausgabe.'},
    AUS:{titel:'Ausgaberoutine',kurz:'Ausgaberoutine: freigegeben, verschickt, dokumentiert.',
      text:'Bevor etwas das Büro verlässt: vollständig gegen die Planliste, geprüft, von der Büroleitung freigegeben, mit Anschreiben und Frist verschickt, und der Versand ist dokumentiert – Datum, Verteiler, Index in der Liste «Ausgaben» des Projekts. Nur so lässt sich später belegen, wer wann welchen Stand bekommen hat.'},
    F:{titel:'Terminplan fortschreiben',kurz:'Terminplan wird aktualisiert und mitgeschickt.',
      text:'Das Fortschreiben des Terminplans ist eine Grundleistung der LPH 5 (HOAI Anlage 10 LPH 5 d). Bei jeder Ausgabe wird der Terminplan auf den aktuellen Stand gebracht und mitgeschickt. So sieht der Empfänger bei jeder Abgabe, wo das Projekt steht und wann er wieder gefragt ist.'},
    KOO:{titel:'Koordinationsroutine',kurz:'Koordinationsroutine: jede Klärung mit Nummer, Zuständigem und Termin in der Klärungsliste.',
      text:'Jeder Widerspruch und jede Kollision kommt als eigener Punkt in die Klärungsliste des Projekts: mit Nummer, Ort, Beteiligten, Lösungsvorschlag, Zuständigem und Termin. Was nur im Protokoll oder in einer Mail steht, geht verloren. Gelöst ist ein Punkt erst, wenn die Lösung in den Plänen steht.'},
    ABS:{titel:'Abschlussroutine',kurz:'Abschlussroutine: Rückmeldung erfassen, bewerten, zuweisen; Entscheidungsliste aktualisieren.',
      text:'Nach jeder Abgabe mit Rückmeldung: die Rückmeldung vollständig erfassen (jede Anmerkung einzeln), bewerten, einer Person zuweisen und die Entscheidungsliste aktualisieren. Eine Rückmeldung ist noch keine Freigabe – sie wird verarbeitet.'}
  },
  parameter:{
    'P-DIS':'Bestimmt, mit welchen Fachplanern die Planläufe laufen: Lieferumfang und Termine (L5.FPL.1), Schlitze und Durchbrüche (L5.SDP.1, L5.SDP.2), Kollisionen (L5.KOL.1 bis L5.KOL.3) und der Abgleich der Leitdetails (L5.LDT.2). Ohne Fachplaner entfallen Planläufe und Durchbruchsplanung.',
    'P-BRS':'Bei «ja» warten L5.KOL.1 und L5.KOL.3 auch auf die Beiträge des Brandschutzes (Muster-Terminplan 02.05 und 05.04, dort optional); bei «nein» entfallen diese Wartezeiten.',
    'P-FOR':'Die Fortschreibung während der Ausführung ist eine Grundleistung der LPH 5; im Muster-Terminplan ist sie optional. Bei «ja» gibt es die Karten L5.FOR.1, L5.A7.AUS, L5.FOR.2 und L5.A7.ABS; bei «nein» (vertraglich ausgeschlossen oder nicht erforderlich) entfallen sie. L5.MWP.1 gilt, sobald Firmen Montagepläne vorlegen.',
    'P-AGT':'Bei öffentlichem Auftraggeber werden Bauteile und Materialien produktneutral beschrieben (L5.TXT.1-05).',
    'P-RBU':'Ein Raumbuch in detaillierter Form fortzuschreiben ist eine Besondere Leistung; nur bei «ja» gilt L5.TXT.1-06.',
    'P-LPR':'Bei einer Leistungsbeschreibung mit Leistungsprogramm werden die detaillierte Objektbeschreibung und das Prüfen der Ausführungspläne des Unternehmens ganz oder teilweise Grundleistung; entsprechende Grundleistungen entfallen. Im Muster noch nicht ausgearbeitet.',
    'P-BES':'Bauen im Bestand braucht zusätzliche Grundlagen (Bestandsaufnahme, Schadstoffe, Bauteilöffnungen) – im Muster noch nicht ausgearbeitet.',
    'P-GRO':'Bei kleinen Projekten liegen Grundrisse, Schnitte und Ansichten in einer Hand; bei großen werden Planarten und Detailpakete auf mehrere Personen verteilt.'
  },
  meilensteine:{
    M00:'Startet die Phase mit dem Auftraggeber (L5.GRL.1-09).',
    M01:'Der Rahmen geht an alle Beteiligten.',
    M02:'Grundlage der Ausführungsplanung der Fachplaner.',
    M03:'Die Fachbeiträge Arbeitsstand 01 liegen vor; danach werden die Kollisionen gelöst (L5.KOL.2).',
    M04:'Kollisionen gelöst, Schnittstellen geklärt.',
    M05:'Ab hier die Grundlage der abgestimmten Fachbeiträge.',
    M06:'Die abgestimmten Pflichtbeiträge liegen vor; danach geht der koordinierte Stand an den Auftraggeber (M06A).',
    M06A:'Der koordinierte Stand geht zur Prüfung an den Auftraggeber (L5.A5.AUS); er prüft in 06.02.',
    M07:'Grundlage der Leistungsverzeichnisse.',
    M08:'Bedingt: nach der Vergabe.',
    M09:'Bedingt: Rückläufe aus der Ausführung.'
  },
  buckets:{
    A1:{einleitung:'<p>Bevor jemand einen Werkplan zeichnet, stehen die Grundlagen: welcher Planstand gilt, was die Genehmigung verlangt, wer welchen Nachweis erstellt, was die Fachplaner bis wann liefern und welche Pläne entstehen. Die Abgabe endet mit dem Bearbeitungsrahmen an alle Beteiligten (M01).</p>'},
    A2:{einleitung:'<p>Der erste vollständige Satz Werkpläne mit Leitdetails und Detailliste. Er wird intern geprüft und geht an die Fachplaner als Grundlage ihrer Ausführungsplanung. Die Abgabe endet, wenn ihre Rückfragen beantwortet sind.</p>'},
    A3:{einleitung:'<p>Die Fachplaner liefern ihren Arbeitsstand 01. Im Planlauf 01 legen wir alles übereinander, koordinieren Schlitze und Durchbrüche, erfassen und lösen die Kollisionen. Das Ergebnis geht mit M04 an die Fachplaner.</p>'},
    A4:{einleitung:'<p>Arbeitsstand 02: die Ergebnisse des Planlaufs 01, die Detailpakete für Hülle und Innenausbau, die Fenster- und Türlisten und die mit der Fachplanung abgeglichenen Leitdetails. Grundlage der abgestimmten Fachbeiträge bis M06.</p>'},
    A5:{einleitung:'<p>Die abgestimmten Fachbeiträge werden integriert; Schlitze, Durchbrüche und Leitdetails werden abschließend abgeglichen. Dann prüft der Auftraggeber den koordinierten Stand, und seine Hinweise und Entscheidungen werden protokolliert.</p>'},
    A6:{einleitung:'<p>Endstand, Texte, letzte Prüfung, Planliste, Ausgabe zur Ausführung mit M07 – und der Abschluss der Phase im Office.</p>'},
    A7:{einleitung:'<p>Bedingt: Diese Abgabe fällt erst während Vergabe und Ausführung an. Die Planung wird an die Aufträge angepasst, die Firmen bekommen ihre Pläne, Montagepläne werden geprüft und Rückläufe der Baustelle eingearbeitet.</p>'}
  },
  karten:{...a1a3,...a4a5,...a6a7},
  teil3:`<section class="kap" id="nachschlagen">
  <p class="kicker">Teil III · Nachschlagen</p>
  <h2>Begriffe, Stand und Quellen</h2>
  <h3 id="begriffe">Begriffe</h3>
  <div class="a-tab-wrap"><table class="a-tab a-begriffe"><tbody>
    <tr><td>Arbeitsstand</td><td>Ein vollständiger, geprüfter Stand der Pläne, der an andere geht, damit sie darauf weiterarbeiten (Arbeitsstand 01, Arbeitsstand 02).</td></tr>
    <tr><td>Ausführungsreif</td><td>So geplant, dass für jede Leistung ein Leistungsverzeichnis aufgestellt und danach gebaut werden kann, ohne dass jemand raten muss.</td></tr>
    <tr><td>Besondere Leistung</td><td>Eine Leistung außerhalb der Grundleistungen der HOAI; geschuldet nur, wenn vereinbart.</td></tr>
    <tr><td>Bemessungswasserstand</td><td>Der höchste zu erwartende Grundwasser- oder Hochwasserstand, nach dem erdberührte Bauteile abgedichtet werden; er steht im Baugrundgutachten.</td></tr>
    <tr><td>Detailliste</td><td>Alle Konstruktions- und Anschlusspunkte mit Nummer, Priorität, Zuständigkeit und Termin (L5.KAP.1).</td></tr>
    <tr><td>Entscheidungsliste</td><td>Alle Entscheidungen des Projekts mit Status, Frist und Entscheider; wird bei jeder Ausgabe fortgeschrieben.</td></tr>
    <tr><td>Klärungsliste</td><td>Die Kollisionen und Widersprüche aus den Planläufen mit Ort, Beteiligten, Lösungsvorschlag, Zuständigem und Termin.</td></tr>
    <tr><td>Kollision</td><td>Zwei Planungen beanspruchen denselben Ort: ein Kanal im Unterzug, eine Leitung in der Laibung.</td></tr>
    <tr><td>Leitdetail</td><td>Ein Detail, das das Prinzip eines prägenden Anschlusses festlegt; die übrigen Details folgen ihm.</td></tr>
    <tr><td>Montageplan</td><td>Plan einer Firma, wie sie ein Bauteil einbaut; Werkstattzeichnungen zeigen, wie sie es fertigt.</td></tr>
    <tr><td>Planlauf</td><td>Eine Runde, in der die Pläne aller Beteiligten zusammenkommen und abgestimmt werden.</td></tr>
    <tr><td>Planstatus</td><td>Vorabzug, zur Abstimmung oder zur Ausführung. Nach einem Plan «zur Ausführung» wird gebaut.</td></tr>
    <tr><td>Regelaufbau</td><td>Der Schichtaufbau eines Bauteils mit Code; Pläne und Leistungsverzeichnisse verweisen darauf.</td></tr>
    <tr><td>Schalplan</td><td>Plan der Tragwerksplanung für die Betonbauteile, in Ergänzung der Ausführungspläne des Objektplaners.</td></tr>
    <tr><td>Schlitz- und Durchbruchsplan</td><td>Plan der Technischen Ausrüstung mit Lage und Größe aller Öffnungen für Leitungen.</td></tr>
    <tr><td>WU-Konzept</td><td>Abdichtung durch wasserundurchlässigen Beton nach der Richtlinie des Deutschen Ausschusses für Stahlbeton, mit Fugen, Durchführungen und Nutzung abgestimmt.</td></tr>
    <tr><td>Wartezeit</td><td>Zeit, in der Dritte arbeiten oder prüfen (Fachplaner, Auftraggeber, Firmen). Sie steht im Terminplan, aber nicht als Karte im Planner.</td></tr>
  </tbody></table></div>
  <h3 id="neu">Stand v{{VERSION}}</h3>
  <ul class="a-liste">
    <li><strong>Erste Fassung:</strong> sieben Abgaben nach dem Muster-Terminplan LPH 5 v{{TERMINPLAN}}, {{KARTEN}} Karten, {{PRUEFPUNKTE}} Prüfpunkte. Jede Grundleistung a) bis f) der HOAI Anlage 10 ist mindestens einer Karte zugeordnet; alle Vorgänge des Muster-Terminplans sind einer Karte zugeordnet – als Arbeit des Büros, Wartezeit oder Fälligkeit.</li>
    <li><strong>Geprüft beim Bauen der Bibliothek:</strong> Codes eindeutig, keine Karte führt einen Vorgang Dritter aus, kein Ergebnis wird früher gebraucht, als es laut Muster-Terminplan fertig ist, keine Zirkelbezüge.</li>
    <li><strong>Muster-Terminplan v0.4 (20.12.2026):</strong> neuer Meilenstein M06A «Prüfstand an den Auftraggeber übergeben» als 06.01; L5.A5.AUS führt ihn aus, die übrigen Vorgänge der PSP 06 rücken um eine Nummer (06.02 bis 06.07). M08 heißt jetzt richtig «Fortgeschriebenen Ausführungsstand an Unternehmen übergeben».</li>
    <li><strong>Noch nicht ausgearbeitet:</strong> Leistungsbeschreibung mit Leistungsprogramm (P-LPR) und Bauen im Bestand (P-BES).</li>
    <li><strong>Energierecht:</strong> Das Gebäudeenergiegesetz heißt seit Juli 2026 Gebäudemodernisierungsgesetz; die Karten nennen es so.</li>
  </ul>
  <h3 id="quellen">Quellen</h3>
  <ul class="a-liste">
    <li><a href="https://www.gesetze-im-internet.de/hoai_2013/anlage_10.html">HOAI Anlage 10</a> – Objektplanung Gebäude und Innenräume, Grundleistungen und Besondere Leistungen der LPH 5 und 6</li>
    <li><a href="https://www.gesetze-im-internet.de/hoai_2013/anlage_14.html">HOAI Anlage 14</a> – Tragwerksplanung (Schalpläne) · <a href="https://www.gesetze-im-internet.de/hoai_2013/__51.html">§ 51</a> · <a href="https://www.gesetze-im-internet.de/hoai_2013/anlage_15.html">HOAI Anlage 15</a> – Technische Ausrüstung (Schlitz- und Durchbruchspläne, Montage- und Werkstattpläne) · <a href="https://www.gesetze-im-internet.de/hoai_2013/__55.html">§ 55</a></li>
    <li><a href="https://www.gesetze-bayern.de/Content/Document/BayBO-51">BayBO Art. 51</a> – Entwurfsverfasser · <a href="https://www.gesetze-bayern.de/Content/Document/BayBO-62">Art. 62</a> – Bautechnische Nachweise · <a href="https://www.gesetze-bayern.de/Content/Document/BayBO-62a">Art. 62a</a> – Standsicherheitsnachweis · <a href="https://www.gesetze-bayern.de/Content/Document/BayBO-62b">Art. 62b</a> – Brandschutznachweis · <a href="https://www.gesetze-bayern.de/Content/Document/BayBO-68">Art. 68</a> – Baugenehmigung und Baubeginn</li>
    <li><a href="https://www.gesetze-bayern.de/Content/Document/BayBauVorlV2008-15">Bauvorlagenverordnung § 15</a> – Baubeginnsanzeige, Erklärung des Nachweiserstellers</li>
    <li>Gebäudemodernisierungsgesetz (bis Juli 2026 Gebäudeenergiegesetz) – Wärmebrücken und Dichtheit der Gebäudehülle</li>
    <li>Normen und Richtlinien, nur mit ihrem Namen genannt: Abdichtungsnormen DIN 18531 bis 18535, Flachdachrichtlinie, WU-Richtlinie des Deutschen Ausschusses für Stahlbeton, DIN 4108 Beiblatt 2, DIN 4109, DIN 18202, DIN 18008, DIN EN 1627, DIN 18065, DIN 18040-2, DIN 1946-6, DIN 18560, DIN 1986-100, DIN EN 1996, Leitungsanlagen-Richtlinie, RAL-Leitfaden zur Montage von Fenstern und Haustüren, VOB/A § 7.</li>
    <li><a href="https://www.byak.de/data/Recht/Schnittstellenliste_Gebaeude_Innenraeume.pdf">Bayerische Architektenkammer: Leistungskatalog mit Definition der Schnittstellen</a> · <a href="https://www.byak.de/data/pdfs/Recht/Merkblaetter/M08_HOAI_Koordinations-und-Integrationspflicht_Januar_2021.pdf">Merkblatt M08: Koordinations- und Integrationspflicht</a></li>
    <li>Im Office: <a href="./terminplan-hilfe.html#planung-lph5">Anleitung zum Terminplan (LPH 5)</a> · <a href="./planner-lph3-hilfe.html">Anleitung zum Planner LPH 3</a> · <a href="./vergabe-hilfe.html">Anleitung Vergabe LPH 6 und 7</a></li>
  </ul>
  <p class="meta">Keine Rechtsberatung. Gesetzestexte gelten in ihrer aktuellen Fassung; im Zweifel den Wortlaut nachlesen.</p>
</section>`,
  fuss:'TBA Office · Internes Arbeitsmittel · Aufgabenbibliothek LPH 5 v{{VERSION}} (Entwurf) · Muster-Terminplan LPH 5 v{{TERMINPLAN}} · Stand {{STAND}} · Siehe auch die <a href="./terminplan-hilfe.html">Anleitung zum Terminplan</a> und die <a href="./planner-lph3-hilfe.html">Anleitung zum Planner LPH 3</a>.'
};
