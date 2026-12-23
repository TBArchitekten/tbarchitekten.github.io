/* TBA Office · Jede Karte ist der Arbeitsplatz ihrer Aufgabe (23.12.2026, Claude). Womit eine Aufgabe erledigt wird, wie weit das Werkzeug schon ist,
   was das Office an einem Prüfpunkt selbst belegen kann und wer ihn trägt: das Office, das Office mit der Person zusammen oder die Person allein.
   Aus derselben Zuordnung entsteht die Ansicht «Leistungen» (je Grundleistung der HOAI) und auf jeder Liste und jedem Werkzeug der Weg zurück
   zu den Aufgaben. Rein und ohne DOM (Browser: window.TBA_KARTEN_WERKZEUGE, Node: module.exports). Lesen und Zeigen: app/karten-platz.js.

   Grad eines Prüfpunkts: o  das Office tut es, die Person bestätigt
                          v  das Office bereitet vor, die Person entscheidet
                          s  Arbeit der Person; ein Werkzeug dabei ist nur der Ort, an dem man sie tut
   Ein Beleg sagt nur, was in den Daten steht. voll: Der ganze Satz des Prüfpunkts ist belegt; sonst steht der Beleg da, und der Haken bleibt offen. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TBA_KARTEN_WERKZEUGE=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const s=v=>v===null||v===undefined?'':String(v),ISO=/^\d{4}-\d{2}-\d{2}/,voll=v=>!!s(v).trim(),ja=v=>s(v).trim()==='ja';
const tag=i=>ISO.test(s(i))?s(i).slice(8,10)+'.'+s(i).slice(5,7)+'.'+s(i).slice(0,4):'';
const wahr=(n,e,m)=>n+' '+(n===1?e:m),liste=x=>Array.isArray(x)?x:[];
const auf=(l,n=4)=>{l=l.filter(Boolean);const r=l.length-n;return r>0?l.slice(0,n).join(', ')+' und '+r+' weitere':l.length>1?l.slice(0,-1).join(', ')+' und '+l.at(-1):l[0]||''};

// ---------- Die Werkzeuge ----------
// liste: eine Liste des Projekts (projektdokumente.html); sonst ein Reiter in Work. braucht: was app/karten-platz.js dafür liest.
const WERKZEUGE={
  vermerk:{name:'Projektstartvermerk',liste:'projektstartvermerk',braucht:['listen']},
  kickoff:{name:'Kick-off Fachplanung',liste:'kickoff',braucht:['listen']},
  planliste:{name:'Planliste',liste:'planliste',braucht:['listen']},
  verteiler:{name:'Verteiler',liste:'verteiler',braucht:['listen']},
  formate:{name:'Austauschformate',liste:'austausch',braucht:['listen']},
  bedarf:{name:'Fachplanerbedarf',liste:'fachplanerbedarf',braucht:['listen']},
  schnittstellen:{name:'Schnittstellen',liste:'schnittstellen',braucht:['listen']},
  fragen:{name:'Fragenliste',liste:'fragenliste',braucht:['listen']},
  beitraege:{name:'Eingang der Fachplanung',liste:'eingang',braucht:['listen']},
  klaerung:{name:'Klärungsliste',liste:'klaerungsliste',braucht:['listen']},
  entscheidungen:{name:'Entscheidungsliste',liste:'entscheidungsliste',braucht:['listen']},
  vorlagen:{name:'Entscheidungsvorlagen',liste:'entscheidungsvorlagen',braucht:['listen']},
  dokumente:{name:'Dokumente der Phase',liste:'dokumente',braucht:['listen']},
  wechsel:{name:'Phasenwechsel',reiter:'listen',ablauf:'phasenwechsel',braucht:[]},
  ausgabe:{name:'Ausgabe',reiter:'austausch',braucht:['ausgaben']},
  eingang:{name:'Eingang',reiter:'austausch',braucht:['eingaenge']},
  gespraech:{name:'Gespräch',reiter:'austausch',braucht:['gespraeche']},
  terminplan:{name:'Terminplan',reiter:'terminplan',braucht:['terminplan']},
  kosten:{name:'Kostenberechnung',reiter:'kosten',braucht:['kosten']},
  mappe:{name:'Mustermappe',reiter:'mustermappe',braucht:['listen']},
  produkte:{name:'Produkte',reiter:'produkte',braucht:['produkte']},
  hersteller:{name:'Hersteller',reiter:'hersteller',braucht:[]},
  skizzen:{name:'Skizzenbuch',reiter:'skizzen',braucht:['skizzen']},
  leitidee:{name:'Leitidee',reiter:'leitidee',braucht:['leitidee']},
  machbarkeit:{name:'Machbarkeit',reiter:'machbarkeit',braucht:['machbarkeit']},
  desktop:{name:'Desktop',reiter:'desktop',braucht:['desktop']},
  wissen:{name:'Wissen',reiter:'knowledge',braucht:[]},
  controlling:{name:'Controlling',reiter:'controlling',braucht:[]}
};

// ---------- LPH 3: womit, und wer trägt jeden Prüfpunkt ----------
/* w: [[Werkzeug, was man dort tut]]; p: Nummer → «Grad Werkzeug Beleg Angabe»; g und a: woran Gespräch und Ausgabe der Karte zu erkennen sind,
   wenn sie nicht über den Vorgang des Terminplans verbunden sind; paket: Themenpaket der Mustermappe */
const PAKET=(paket,fach,name)=>({w:[['mappe','Mappe des Pakets'],['produkte','Varianten finden'],['hersteller','Muster anfragen'],['skizzen',name],['fragen','Fachplaner fragen'],['entscheidungen','Entscheidung vorlegen']],paket,
  p:{'01':'v mappe mappe:da','02':'s skizzen','03':'s skizzen','04':'v mappe mappe:varianten','05':'v mappe mappe:empfehlung','06':'s hersteller','07':'v mappe mappe:fotos','08':'v fragen fragen:'+fach,'09':'v mappe mappe:kosten','10':'v mappe mappe:vorgelegt'}});
const LPH3={
  'L3.PSV.1':{w:[['vermerk','Vermerk ausfüllen'],['gespraech','Projektauftakt führen'],['bedarf','Stand der Fachplaner'],['terminplan','Termine der Phase']],g:/projektauftakt|auftakt|M00\b/i,
    p:{'01':'v vermerk vermerk:1.1','02':'v vermerk vermerk:leistungen','03':'v vermerk vermerk:1.2','04':'v vermerk vermerk:1.3','05':'v vermerk vermerk:grundlagen','06':'v vermerk vermerk:fachplaner','07':'v vermerk vermerk:parameter','08':'v vermerk vermerk:rollen','09':'o gespraech gespraech'}},
  'L3.PLI.1':{w:[['planliste','Planliste führen'],['verteiler','Verteiler festlegen'],['formate','Formate vorschlagen'],['dokumente','Register anlegen'],['desktop','Ordner des Projekts']],
    p:{'01':'o planliste planliste:arten','02':'o planliste planliste:nummern','03':'s','04':'o desktop ordner','05':'v verteiler verteiler','06':'v formate formate:vorschlag'}},
  'L3.FPB.1':{w:[['bedarf','Bedarf beurteilen'],['machbarkeit','Gebäudeklasse nachsehen'],['ausgabe','Empfehlung ausgeben']],a:/fachplanerbedarf|beauftragung/i,
    p:{'01':'v bedarf bedarf:beurteilt','02':'v bedarf bedarf:angebot_am','03':'v machbarkeit gebaeudeklasse','04':'v bedarf bedarf:abgrenzung','05':'v bedarf bedarf:bewertung','06':'v bedarf bedarf:empfohlen'}},
  'L3.SSM.1':{w:[['schnittstellen','Matrix aufstellen'],['kickoff','Für das Kick-off vormerken']],
    p:{'01':'o schnittstellen schnittstellen:da','02':'o schnittstellen schnittstellen:da','03':'v schnittstellen schnittstellen:eindeutig','04':'v schnittstellen schnittstellen:liefert','05':'v schnittstellen schnittstellen:termine','06':'v schnittstellen schnittstellen:offen'}},
  'L3.BTK.1':{w:[['fragen','Fragen an die Bauphysik'],['skizzen','Anschlüsse skizzieren'],['produkte','Materialien nachsehen']],
    p:{'01':'s','02':'s produkte','03':'v fragen fragen:BPH','04':'s','05':'s skizzen','07':'v fragen fragen:BPH'}},
  'L3.PGF.1':{w:[['planliste','Teilstand eintragen'],['fragen','Fragen je Disziplin'],['formate','Austauschstandard nachsehen'],['ausgabe','Paket vorbereiten']],a:/planungsgrundlagen|M01\b/i,
    p:{'01':'v planliste planliste:Teilstand (vorläufig)','02':'s','03':'s','04':'s formate','05':'v ausgabe ausgabe:paket','06':'v fragen fragen:alle'}},
  'L3.A1.AUS':{w:[['ausgabe','Ausgabe zusammenstellen'],['schnittstellen','Matrix v0 beilegen'],['fragen','Fragenliste beilegen'],['terminplan','Liefertermine nachsehen']],a:/planungsgrundlagen|M01\b/i,
    p:{'01':'v ausgabe ausgabe:paket','02':'o ausgabe ausgabe:kopf','03':'v terminplan ausgabe:frist','04':'o ausgabe ausgabe:versand'}},
  'L3.A1.ABS':{w:[['gespraech','Kick-off führen'],['kickoff','Einladung und Protokoll'],['schnittstellen','Matrix abstimmen'],['fragen','Rückfragen beantworten'],['beitraege','Lieferumfang eintragen']],g:/kick-?off|M02\b/i,
    p:{'01':'v gespraech gespraech:geplant','02':'s','03':'v kickoff kickoff:lieferumfang','04':'v kickoff kickoff:kostenbeitrag','05':'v schnittstellen schnittstellen:eindeutig','06':'v fragen fragen:beantwortet','07':'v kickoff kickoff:rhythmus','08':'o gespraech gespraech'}},
  'L3.GRU.1':{w:[['planliste','Grundrisse der Phase'],['skizzen','Auf dem Plan skizzieren'],['leitidee','Leitidee vor Augen']],
    p:{'01':'s','02':'s','03':'s','04':'s','05':'s','06':'s','07':'s','08':'o planliste planliste:index GR'}},
  'L3.SCH.1':{w:[['planliste','Schnitte der Phase'],['skizzen','Auf dem Plan skizzieren'],['leitidee','Leitidee vor Augen']],
    p:{'01':'s','02':'s','03':'s','04':'s','05':'s','06':'s','07':'o planliste planliste:index SC'}},
  'L3.ANS.1':{w:[['planliste','Ansichten der Phase'],['skizzen','Auf dem Plan skizzieren'],['leitidee','Leitidee vor Augen']],
    p:{'01':'v planliste planliste:zahl AN','02':'s','03':'s','04':'s','05':'s','06':'o planliste planliste:index AN'}},
  'L3.LAG.1':{w:[['machbarkeit','Grundstück und Abstandsflächen'],['planliste','Lageplan der Phase'],['skizzen','Auf dem Plan skizzieren']],
    p:{'01':'v machbarkeit grundstueck','02':'s','03':'v machbarkeit abstand','04':'s','05':'s','06':'s','07':'o planliste planliste:index LP'}},
  'L3.FLA.1':{w:[['kosten','BGF und BRI eintragen'],['machbarkeit','Flächen der Variante']],
    p:{'01':'s','02':'v kosten bezug:BGF BRI','03':'s','04':'s','05':'s','06':'s','07':'s'}},
  'L3.GEN.1':{w:[['machbarkeit','Baurecht nachrechnen'],['gespraech','Termin mit der Behörde'],['klaerung','Offene Punkte führen'],['entscheidungen','Abweichungen vorlegen']],g:/bauaufsicht|landratsamt|gemeinde|behörde|bauamt/i,
    p:{'01':'v machbarkeit baurecht','02':'v machbarkeit gebaeudeklasse','03':'v machbarkeit abstand','04':'v machbarkeit stellplaetze','05':'s','06':'s','07':'v machbarkeit gebaeudeklasse','08':'v machbarkeit umgebung','09':'v gespraech gespraech','10':'s entscheidungen'}},
  'L3.OBJ.1':{w:[['leitidee','Entwurfsgedanken übernehmen'],['wissen','Entscheidungen nachlesen']],
    p:{'01':'s','02':'s leitidee','03':'s','04':'s','05':'s','06':'s'}},
  'L3.A2.AUS':{w:[['ausgabe','Ausgabe zusammenstellen'],['planliste','Lieferumfang prüfen'],['terminplan','Stand beilegen'],['entscheidungen','Offene Entscheidungen']],a:/arbeitsstand 0?1\b/i,
    p:{'01':'v ausgabe ausgabe:paket','02':'v ausgabe ausgabe:kopf','03':'s','04':'v ausgabe ausgabe:aenderungen','05':'v entscheidungen entscheidung:offen','06':'o terminplan ausgabe:terminplan','07':'v ausgabe ausgabe:freigabe','08':'v ausgabe ausgabe:frist','09':'o ausgabe ausgabe:versand'}},
  'L3.A2.ABS':{w:[['eingang','Rückmeldung eintragen'],['klaerung','Anmerkungen führen'],['gespraech','Besprechen und festhalten'],['entscheidungen','Entscheidungspunkte übergeben']],g:/arbeitsstand 0?1\b|rückmeldung/i,
    p:{'01':'v eingang eingang:AG','02':'s klaerung','03':'s klaerung','04':'v klaerung klaerung:zugewiesen','05':'v entscheidungen entscheidung:uebernommen','06':'v eingang'}},
  'L3.KLA.1':{w:[['eingang','Beiträge eintragen und ansehen'],['beitraege','Wer hat geliefert'],['klaerung','Konflikte erfassen'],['skizzen','Auf dem Plan zeigen'],['gespraech','Koordinationsrunde führen']],g:/koordination.*\b0?1\b|koordinationsrunde|M03\b/i,
    p:{'01':'o beitraege beitraege:01','02':'v eingang eingang:TWP','03':'v eingang eingang:HLS','04':'s eingang eingang:BPH','05':'s eingang eingang:BRS','06':'s klaerung','07':'v klaerung klaerung:vollstaendig','08':'v klaerung klaerung:ag','09':'o gespraech gespraech'}},
  'L3.ENV.1':{w:[['entscheidungen','Punkte zusammenführen'],['vorlagen','Vorlage schreiben'],['kosten','Kosten je Option'],['skizzen','Skizze je Option'],['terminplan','Frist nachsehen']],
    p:{'01':'v entscheidungen entscheidung:uebernommen','02':'v entscheidungen entscheidung:optionen','03':'v kosten entscheidung:kosten','04':'v entscheidungen entscheidung:folgen','05':'v entscheidungen entscheidung:empfehlung','06':'v entscheidungen entscheidung:bis'}},
  'L3.A3.AUS':{w:[['vorlagen','Vorlage prüfen'],['ausgabe','Bereitstellen'],['terminplan','Stand beilegen'],['gespraech','Besprechung vorbereiten']],a:/entscheidungsvorlage|M04\b/i,g:/entscheidungsbesprechung|M05\b/i,
    p:{'01':'s vorlagen','02':'s kosten','03':'o terminplan ausgabe:terminplan','04':'v ausgabe ausgabe:freigabe','05':'o vorlagen vorlagen:vorgelegt'}},
  'L3.A3.ABS':{w:[['gespraech','Besprechung führen'],['entscheidungen','Entscheidungen festhalten'],['ausgabe','Protokoll senden']],g:/entscheidungsbesprechung|M05\b/i,
    p:{'01':'o entscheidungen entscheidung:entschieden','02':'v entscheidungen entscheidung:annahme','03':'v entscheidungen','04':'v entscheidungen entscheidung:bestaetigt','05':'o gespraech gespraech'}},
  'L3.GRU.2':{w:[['planliste','Grundrisse der Phase'],['klaerung','Punkte zeichnerisch lösen'],['eingang','Beiträge der Fachplaner'],['entscheidungen','Was entschieden ist'],['skizzen','Auf dem Plan skizzieren']],
    p:{'01':'s klaerung','02':'s eingang eingang:TWP','03':'s eingang eingang:HLS','04':'s eingang eingang:BRS','05':'v entscheidungen entscheidung:entschieden','06':'v klaerung klaerung:geloest','07':'s','08':'v kosten bezug:BGF BRI','09':'o planliste planliste:index GR'}},
  'L3.SCH.2':{w:[['planliste','Schnitte der Phase'],['eingang','Beiträge der Fachplaner'],['klaerung','Punkte zeichnerisch lösen'],['skizzen','Auf dem Plan skizzieren']],
    p:{'01':'s eingang eingang:TWP','02':'s eingang eingang:BPH','03':'s','04':'s','05':'o planliste planliste:index SC'}},
  'L3.ANS.2':{w:[['planliste','Ansichten der Phase'],['klaerung','Anmerkungen nachsehen'],['skizzen','Auf dem Plan skizzieren'],['leitidee','Leitidee vor Augen']],
    p:{'01':'s','02':'s klaerung','03':'s','04':'s','05':'o planliste planliste:index AN'}},
  'L3.BTK.2':{w:[['eingang','Bauteilkatalog ansehen'],['klaerung','Abweichungen führen'],['entscheidungen','Was entschieden ist']],
    p:{'01':'v klaerung klaerung:BPH','02':'s klaerung','03':'s','04':'s','05':'v entscheidungen entscheidung:entschieden','06':'v mappe mappe:offen','07':'s'}},
  'L3.KLA.2':{w:[['ausgabe','Stand 02 verteilen'],['beitraege','Rückmeldung je Disziplin'],['klaerung','Konflikte lösen'],['gespraech','Koordinationsrunde führen']],a:/stand 0?2\b|integriert|koordination/i,g:/koordination.*\b0?2\b|koordinationsrunde/i,
    p:{'01':'o ausgabe ausgabe:fachplaner','02':'v beitraege beitraege:rueckmeldung','03':'v klaerung klaerung:vorbehalt','04':'s klaerung','05':'v planliste planliste:Stand 02','06':'o gespraech gespraech'}},
  'L3.GEN.2':{w:[['gespraech','Mit der Behörde klären'],['machbarkeit','Änderungen nachrechnen'],['klaerung','Offene Punkte führen'],['ausgabe','Risiken mitteilen']],g:/bauaufsicht|landratsamt|gemeinde|behörde|bauamt/i,
    p:{'01':'v gespraech gespraech','02':'v machbarkeit baurecht','03':'s','04':'s','05':'s entscheidungen','06':'s ausgabe','07':'s'}},
  'L3.OBJ.2':{w:[['eingang','Textbeiträge ansehen'],['entscheidungen','Was entschieden ist'],['wissen','Stand nachlesen']],
    p:{'01':'v beitraege beitraege:01','02':'s eingang','03':'s','04':'v entscheidungen entscheidung:entschieden','05':'s'}},
  'L3.A4.AUS':{w:[['ausgabe','Ausgabe zusammenstellen'],['planliste','Lieferumfang prüfen'],['klaerung','Anmerkungen beantworten'],['terminplan','Stand beilegen']],a:/stand 0?2\b|integriert/i,
    p:{'01':'v ausgabe ausgabe:paket','02':'v ausgabe ausgabe:kopf','03':'s klaerung','04':'v ausgabe ausgabe:aenderungen','05':'o ausgabe ausgabe:keinefreigabe','06':'o terminplan ausgabe:terminplan','07':'v ausgabe ausgabe:freigabe','08':'o ausgabe ausgabe:versand'}},
  'L3.A4.ABS':{w:[['eingang','Rückmeldung eintragen'],['klaerung','Korrekturen zuweisen'],['gespraech','Besprechen und festhalten'],['entscheidungen','Entscheidungen festhalten']],g:/stand 0?2\b|rückmeldung/i,
    p:{'01':'v eingang eingang:AG','02':'s klaerung','03':'v klaerung klaerung:zugewiesen','04':'v planliste planliste:Stand 02','05':'v entscheidungen entscheidung:bestaetigt'}},
  'L3.QUA.1':{w:[['mappe','Pakete anlegen'],['produkte','Produkte vorschlagen'],['leitidee','Leitidee vor Augen'],['terminplan','Termin der Bemusterung']],
    p:{'01':'v vermerk vermerk:bemusterung','02':'s','03':'s','04':'s','05':'s','06':'v mappe mappe:positionen','07':'v mappe mappe:pakete','08':'o mappe mappe:codes','09':'s','10':'v terminplan termin:bemuster'}},
  'L3.MAP.1':{w:[['mappe','Codes und Zonen'],['planliste','Übersichtspläne eintragen'],['skizzen','Flächen einzeichnen']],
    p:{'01':'v mappe mappe:zonen','02':'s','03':'s','04':'v mappe mappe:offen','05':'s planliste'}},
  'L3.BAD.1':PAKET('bäder','HLS','Badtypen skizzieren'),
  'L3.TRE.1':PAKET('treppen','TWP','Treppe skizzieren'),
  'L3.FAS.1':PAKET('fassade','BPH TWP','Fassadenschnitt skizzieren'),
  'L3.LIC.1':PAKET('licht','ELT','Leuchten einzeichnen'),
  'L3.BOD.1':PAKET('boden','HLS TWP','Belagsplan skizzieren'),
  'L3.WEI.1':{w:PAKET('','','Auf dem Plan skizzieren').w,paket:'',
    p:{'01':'v mappe mappe:da','02':'s skizzen','03':'v mappe mappe:varianten','04':'v mappe mappe:empfehlung','05':'s hersteller','06':'v mappe mappe:fotos','07':'v fragen fragen:beantwortet','08':'v mappe mappe:kosten','09':'v mappe mappe:vorgelegt'}},
  'L3.A5.AUS':{w:[['mappe','Mappen prüfen und zeigen'],['ausgabe','Unterlagen übergeben'],['terminplan','Stand beilegen'],['entscheidungen','Was zur Wahl steht']],a:/bemusterung|M06\b/i,
    p:{'01':'v mappe mappe:pakete','02':'s mappe','03':'o mappe mappe:codes','04':'v mappe mappe:kosten','05':'v ausgabe ausgabe:freigabe','06':'o terminplan ausgabe:terminplan','07':'o ausgabe ausgabe:versand'}},
  'L3.A5.ABS':{w:[['gespraech','Bemusterung führen'],['mappe','Auswahl festhalten'],['entscheidungen','Bestätigung nachhalten'],['kosten','In die Kosten übernehmen']],g:/bemusterung|M06\b/i,
    p:{'01':'v mappe mappe:entschieden','02':'o gespraech gespraech','03':'v mappe mappe:offen','04':'v mappe mappe:kosten','05':'v entscheidungen entscheidung:bestaetigt','06':'s','07':'v kosten mappe:uebernommen'}},
  'L3.KLA.3':{w:[['eingang','Endbeiträge eintragen'],['beitraege','Wer hat geliefert'],['klaerung','Liste schließen'],['kosten','Kostenbeiträge prüfen']],
    p:{'01':'o beitraege beitraege:end','02':'v eingang eingang:stand','03':'s eingang','04':'s kosten','05':'s','06':'v klaerung klaerung:geschlossen'}},
  'L3.MEN.1':{w:[['kosten','Mengen übernehmen'],['planliste','Maßgeblicher Stand'],['mappe','Bemusterte Qualitäten']],
    p:{'01':'s planliste','02':'v kosten kosten:mengen','03':'o kosten kosten:zugeordnet','04':'s mappe','05':'v kosten bezug:BGF BRI NUF','06':'v kosten','07':'s','08':'s'}},
  'L3.KOB.1':{w:[['kosten','Kostenberechnung führen'],['mappe','Bemusterte Qualitäten'],['schnittstellen','Lücken und Doppelungen'],['beitraege','Kostenbeiträge der Fachplaner']],
    p:{'01':'v kosten kosten:kopf','02':'v kosten kosten:vollstaendig','03':'v kosten kosten:quellen','04':'v kosten mappe:uebernommen','05':'s kosten','06':'s schnittstellen','07':'v kosten kosten:offen','08':'v kosten kosten:vergleich','09':'v kosten kosten:vorgabe'}},
  'L3.A6.AUS':{w:[['kosten','Stand festhalten'],['ausgabe','Unterlagen versenden'],['gespraech','Kostenbesprechung führen'],['terminplan','Stand beilegen']],a:/kostenberechnung|kostenbesprechung|M08\b/i,g:/kostenbesprechung|M08\b/i,
    p:{'01':'s kosten','02':'v ausgabe ausgabe:freigabe','03':'v kosten kosten:vergleich','04':'o terminplan ausgabe:terminplan','05':'o ausgabe ausgabe:versand','06':'o gespraech gespraech','07':'s gespraech'}},
  'L3.A6.ABS':{w:[['kosten','Korrekturen und Endstand'],['entscheidungen','Kostenentscheidung festhalten'],['eingang','Rückmeldung eintragen'],['controlling','Anrechenbare Kosten']],
    p:{'01':'v eingang eingang:AG','02':'v kosten kosten:staende','03':'s','04':'v entscheidungen entscheidung:kostenentscheidung','05':'o kosten kosten:abgegeben','06':'s controlling'}},
  'L3.PLA.3':{w:[['planliste','Endstand eintragen'],['klaerung','Korrekturen nachsehen'],['mappe','Bestätigte Qualitäten'],['skizzen','Auf dem Plan skizzieren']],
    p:{'01':'s klaerung','02':'s eingang','03':'v mappe mappe:entschieden','04':'s','05':'v kosten bezug:BGF BRI','06':'o planliste planliste:Endstand LPH 3'}},
  'L3.OBJ.3':{w:[['eingang','Endbeiträge ansehen'],['mappe','Bestätigte Qualitäten'],['wissen','Stand nachlesen']],
    p:{'01':'s eingang','02':'v mappe mappe:entschieden','03':'s','04':'s','05':'s'}},
  'L3.DOK.1':{w:[['dokumente','Register vervollständigen'],['planliste','Indizes prüfen'],['kosten','Endstand einfügen'],['desktop','Ablage prüfen'],['terminplan','Ausblick auf LPH 4']],
    p:{'01':'s','02':'v dokumente dokumente','03':'v kosten kosten:vergleich','04':'v terminplan','05':'s','06':'s eingang','07':'v planliste planliste:index','08':'v desktop ordner'}},
  'L3.A7.PRF':{w:[['dokumente','Vollständigkeit prüfen'],['planliste','Gleicher Stand'],['klaerung','Offene Punkte für LPH 4'],['entscheidungen','Kostenentscheidung']],
    p:{'01':'v dokumente dokumente','02':'s','03':'v beitraege beitraege:end','04':'v entscheidungen entscheidung:kostenentscheidung','05':'v klaerung klaerung:offen','06':'s','07':'s'}},
  'L3.A7.AUS':{w:[['ausgabe','Ergebnisse übergeben'],['gespraech','Abschlussbesprechung führen'],['dokumente','Abgabeverzeichnis']],a:/abschluss|entwurfsdokumentation|schlussübergabe|endstand|M10\b/i,g:/abschlussbesprechung|M10\b/i,
    p:{'01':'s','02':'o ausgabe ausgabe:versand','03':'o gespraech gespraech','04':'o gespraech gespraech','05':'v ausgabe ausgabe:frist'}},
  'L3.A7.ABS':{w:[['eingang','Freigabe eintragen'],['entscheidungen','Liste abschließen'],['wechsel','In die LPH 4 wechseln']],
    p:{'01':'s eingang','02':'v eingang eingang:AG','03':'s','04':'s','05':'v entscheidungen entscheidung:offen'}},
  'L3.PAB.1':{w:[['wechsel','Phase abschließen'],['controlling','Stunden und Honorar'],['kosten','Freigegebene Kosten']],
    p:{'01':'v controlling','02':'s','03':'s','04':'s','05':'v controlling kosten:abgegeben','06':'s'}}
};
const KARTEN=LPH3;

/* Die Grundleistungen der HOAI (Anlage 10, Nummer 10.1), je Phase in ihrem Wortlaut; kurz: die Überschrift in der Ansicht «Leistungen».
   Was keiner Grundleistung dient (Projektstart, Fachplanerbedarf, Phasenabschluss), steht unter «Büro». */
const LEISTUNGEN={LPH3:{titel:'LPH 3 · Entwurfsplanung',liste:[
  ['a','Entwurfsplanung','Erarbeiten der Entwurfsplanung auf der Grundlage der Vorplanung unter Verwendung der Beiträge anderer an der Planung fachlich Beteiligter'],
  ['b','Koordination der Fachplaner','Bereitstellen der Arbeitsergebnisse als Grundlage für die anderen an der Planung fachlich Beteiligten sowie Koordination und Integration von deren Leistungen'],
  ['c','Objektbeschreibung','Objektbeschreibung'],
  ['d','Genehmigungsfähigkeit','Verhandlungen über die Genehmigungsfähigkeit'],
  ['e','Kostenberechnung','Kostenberechnung nach DIN 276 und Vergleich mit der Kostenschätzung'],
  ['f','Terminplan','Fortschreiben des Terminplans'],
  ['g','Dokumentation','Zusammenfassen, Erläutern und Dokumentieren der Ergebnisse'],
  ['','Büro','Projektstart, Fachplanerbedarf und Phasenabschluss: Voraussetzung und Nachlauf, keine Grundleistung']]}};
const GRAD={o:['Office','Das Office tut es, Sie bestätigen.'],v:['vorbereitet','Das Office bereitet vor, Sie entscheiden.'],s:['Sie','Ihre Arbeit.']};

const karte=code=>KARTEN[s(code)]||null;
const zerlege=t=>{const m=/^([ovs])(?: ([a-z]+))?(?: ([a-z]+)(?::(.*))?)?$/.exec(s(t));return m?{grad:m[1],werkzeug:m[2]||'',regel:m[3]||'',angabe:m[4]||''}:null};
// Prüfpunkt «L3.PLI.1-02» → {grad,werkzeug,regel,angabe}, null, wenn die Karte oder der Punkt nicht bekannt ist (selbst hinzugefügte Schritte)
function punkt(id){const m=/^(.+)-(\d{2})$/.exec(s(id)),k=m&&karte(m[1]);return k&&k.p[m[2]]?zerlege(k.p[m[2]]):null}
const codeVon=t=>s(t?.metadata?.office_planner?.task_code);
// Zu welchen Aufgaben ein Werkzeug oder eine Liste gehört → [{code,tun}]
function aufgabenVon(schluessel){return Object.entries(KARTEN).flatMap(([code,k])=>{const w=k.w.find(x=>x[0]===schluessel);return w?[{code,tun:w[1]}]:[]})}
const werkzeugDerListe=art=>Object.keys(WERKZEUGE).find(k=>WERKZEUGE[k].liste===s(art))||'';
// Was für eine Karte zu lesen ist: ihre Werkzeuge und die ihrer Belege
function braucht(codes){const aus=new Set(),listen=new Set();for(const c of codes){const k=karte(c);if(!k)continue;for(const w of new Set([...k.w.map(x=>x[0]),...Object.values(k.p).map(t=>zerlege(t).werkzeug)])){const x=WERKZEUGE[w];if(!x)continue;x.braucht.forEach(b=>aus.add(b));if(x.liste)listen.add(x.liste);if(w==='mappe')['entscheidungsvorlagen','entscheidungsliste'].forEach(a=>listen.add(a))}
    if(k.g)aus.add('gespraeche');if(k.a)aus.add('ausgaben');if(/entscheidung:uebernommen/.test(JSON.stringify(k.p)))['klaerungsliste','entscheidungsliste'].forEach(a=>listen.add(a))}
  return {daten:[...aus],listen:[...listen]}}

// ---------- Was in den Daten steht ----------
/* d: {heute, listen:{art:[{id,nr,daten}]} (fehlt eine Liste, ist sie nicht angelegt), ausgaben, eingaenge, gespraeche, terminplan:[{id,phase,state,updated_at}],
   kosten:{…}|null, produkte:Zahl, skizzen:Zahl, leitidee:{satz}, machbarkeit:{…}|null, desktop:{ordner:[Name],dateien}} */
const zeilen=(d,art)=>liste(d?.listen?.[art]).map(z=>z.daten||{}),angelegt=(d,art)=>Array.isArray(d?.listen?.[art]);
const WEG=new Set(['ersetzt','entfällt']),plaene=(d,art='')=>zeilen(d,'planliste').filter(p=>voll(p.titel||p.plannummer)&&!WEG.has(p.status)&&(!art||s(p.planart)===art));
const block=(d,art,b)=>zeilen(d,art).filter(z=>z.block===b);
const offenK=x=>!['gelöst','entfällt'].includes(x.status),offenE=x=>!['entschieden','entfällt'].includes(x.status),spaet=(i,h)=>ISO.test(s(i))&&s(i).slice(0,10)<s(h);
const mappen=d=>zeilen(d,'entscheidungsvorlagen').filter(v=>v.form==='mustermappe'),punkteDer=(d,m)=>{const je=new Map(liste(d?.listen?.entscheidungsliste).map(z=>[z.id,z.daten||{}]));return liste(m.punkte).map(i=>je.get(i)).filter(Boolean)};
const varianten=x=>liste(x.optionen).filter(o=>o&&(voll(o.text)||voll(o.produkt_id)||voll(o.muster_name)));
const eigentlich=d=>zeilen(d,'entscheidungsliste').filter(x=>voll(x.thema)||voll(x.frage));
const euro=n=>Number.isFinite(n)?n>=1e6?(n/1e6).toFixed(2).replace('.',',')+' Mio. €':Math.round(n/1000)+' T€':'';

// Gespräch, Ausgabe und Vorgang einer Karte: zuerst über den Terminplan, sonst über den Namen
const vorgaenge=k=>{const t=k?.metadata?.office_planner?.terminplan;return new Set([...liste(t?.executes),t?.anchor?.id].filter(Boolean))};
function gespraecheZu(k,d){const m=karte(codeVon(k)),v=vorgaenge(k);return liste(d.gespraeche).filter(b=>b.vorgang?.vorgang&&v.has(b.vorgang.vorgang)||m?.g&&m.g.test(s(b.titel))).sort((a,b)=>(b.status==='festgehalten')-(a.status==='festgehalten')||s(b.datum).localeCompare(s(a.datum)))}
function ausgabenZu(k,d){const m=karte(codeVon(k));return m?.a?liste(d.ausgaben).filter(a=>m.a.test(s(a.titel))).sort((a,b)=>(b.status==='ausgegeben')-(a.status==='ausgegeben')||s(b.datum).localeCompare(s(a.datum))):[]}
// Die Mappe des Themenpakets; bei «weitere Entscheidungsfelder» jede, die in keinem der festen Pakete steht
const FESTE=/b[aä]d|sanit|trepp|fassad|licht|leucht|b[oö]den|belag/i,MUSTER={'bäder':/b[aä]d|sanit/i,treppen:/trepp/i,fassade:/fassad/i,licht:/licht|leucht/i,boden:/b[oö]den|belag/i};
function mappenZu(k,d){const m=karte(codeVon(k)),alle=mappen(d),name=v=>s(v.themenpaket)+' '+s(v.titel);return m?.paket===undefined?alle:m.paket?alle.filter(v=>MUSTER[m.paket].test(name(v))):alle.filter(v=>!FESTE.test(name(v)))}

/* Wie weit ein Werkzeug im Projekt ist, in einem Satz. → {text, art:'da'|'fehlt'|'achtung'|''} */
function stand(schluessel,d,k=null){
  const w=WERKZEUGE[schluessel];if(!w||!d)return {text:'',art:''};
  const h=s(d.heute),satz=(teile,art='da')=>({text:teile.filter(Boolean).join(' · '),art}),fehlt=(t='noch nicht angelegt')=>({text:t,art:'fehlt'});
  if(w.liste&&d.listen&&!angelegt(d,w.liste))return fehlt();
  if(w.liste&&!d.listen)return {text:'',art:''};
  const z=w.liste?zeilen(d,w.liste):[],n=f=>z.filter(f).length;
  switch(schluessel){
    case 'planliste':{const p=plaene(d),ohne=p.filter(x=>x.status&&x.status!=='in Bearbeitung'&&!voll(x.index)).length,nr=p.filter(x=>!voll(x.plannummer)&&!voll(x.lfd)).length;return satz([wahr(p.length,'Plan','Pläne'),ohne&&ohne+' ohne Index',!ohne&&nr&&nr+' ohne Nummer'],ohne?'achtung':'da')}
    case 'klaerung':{const o=z.filter(x=>offenK(x)&&voll(x.sachverhalt)),u=o.filter(x=>spaet(x.frist,h)).length;return satz([wahr(z.filter(x=>voll(x.sachverhalt)).length,'Punkt','Punkte'),o.length+' offen',u&&u+' überfällig'],u?'achtung':'da')}
    case 'entscheidungen':{const l=eigentlich(d),o=l.filter(offenE),u=o.filter(x=>spaet(x.bis,h)).length;return satz([wahr(l.length,'Entscheidung','Entscheidungen'),o.length+' offen',u&&u+' überfällig'],u?'achtung':'da')}
    case 'vorlagen':{const l=z.filter(x=>x.form!=='mustermappe');return l.length?satz([wahr(l.length,'Vorlage','Vorlagen'),l.filter(x=>x.status==='vorgelegt').length+' vorgelegt']):fehlt('noch keine')}
    case 'bedarf':{const e=n(x=>x.erforderlich==='ja'),o=n(x=>x.erforderlich==='ja'&&x.beauftragt!=='ja'),nb=n(x=>!voll(x.erforderlich));return satz([nb?nb+' noch nicht beurteilt':wahr(e,'Disziplin','Disziplinen')+' nötig',o&&o+' nicht beauftragt'],nb||o?'achtung':'da')}
    case 'schnittstellen':{const o=n(x=>!eindeutig(x));return satz([wahr(z.length,'Schnittstelle','Schnittstellen'),o?o+' zu klären':'alle zugeordnet'],o?'achtung':'da')}
    case 'fragen':{const o=n(x=>x.status==='offen');return satz([wahr(z.length,'Frage','Fragen'),o+' offen'])}
    case 'beitraege':{const e=n(x=>ISO.test(s(x.eingang01))),f=n(x=>ISO.test(s(x.eingang_end)));return satz([f?'Endstand von '+f+' von '+z.length:'Arbeitsstand von '+e+' von '+wahr(z.length,'Disziplin','Disziplinen')])}
    case 'dokumente':return satz([wahr(z.length,'Ergebnis','Ergebnisse'),n(x=>voll(x.stand))+' mit Stand']);
    case 'verteiler':return satz([wahr(z.length,'Empfänger','Empfänger')]);
    case 'formate':return satz([wahr(z.length,'Fachplanung','Fachplanungen'),n(x=>ISO.test(s(x.vereinbart_am)))+' vereinbart']);
    case 'vermerk':{const g=block(d,'projektstartvermerk','grundlagen');return satz([g.length?g.filter(x=>ja(x.bestaetigt)).length+' von '+g.length+' Grundlagen bestätigt':'angelegt'])}
    case 'kickoff':{const u=block(d,'kickoff','lieferumfang');return satz([u.some(x=>voll(x.umfang01))?'Lieferumfang für '+u.filter(x=>voll(x.umfang01)).length+' von '+u.length:'angelegt'])}
    case 'gespraech':{if(!d.gespraeche)return {text:'',art:''};const [b]=k?gespraecheZu(k,d):[];if(!b)return fehlt('noch nicht vorbereitet');return b.status==='festgehalten'?satz(['festgehalten am '+tag(b.datum)]):satz([(spaet(b.datum,h)?'war am ':'vorbereitet für ')+tag(b.datum)],spaet(b.datum,h)?'achtung':'da')}
    case 'ausgabe':{if(!d.ausgaben)return {text:'',art:''};const [a]=k?ausgabenZu(k,d):[],l=liste(d.ausgaben).filter(x=>x.status==='ausgegeben').sort((x,y)=>s(y.datum).localeCompare(s(x.datum)))[0];if(a)return satz([a.status==='ausgegeben'?'ausgegeben am '+tag(a.datum):a.status==='vorgelegt'?'liegt der Projektleitung vor':'in Vorbereitung']);return l?satz(['zuletzt am '+tag(l.datum)],''):fehlt('noch keine')}
    case 'eingang':{if(!d.eingaenge)return {text:'',art:''};const l=liste(d.eingaenge),o=l.filter(x=>x.status!=='eingegangen').length,e=l.filter(x=>x.status==='eingegangen').sort((x,y)=>s(y.datum).localeCompare(s(x.datum)))[0];return !l.length?fehlt('noch keiner'):satz([e&&'zuletzt am '+tag(e.datum),o&&o+' noch nicht eingetragen'],o?'achtung':'da')}
    case 'terminplan':{if(!d.terminplan)return {text:'',art:''};if(!d.terminplan.length)return fehlt();const o=offeneVorgaenge(d),u=o.filter(t=>spaet(t.end||t.start,h)).length,m=o.filter(t=>t.type==='milestone'&&!spaet(t.start,h)).sort((x,y)=>s(x.start).localeCompare(s(y.start)))[0];return satz([m&&'nächster Termin '+tag(m.start),u&&u+' überfällig'],u?'achtung':'da')}
    case 'kosten':{if(d.kosten===undefined)return {text:'',art:''};if(!d.kosten)return fehlt();return satz([d.kosten.netto?euro(d.kosten.netto)+' netto':'noch ohne Beträge',d.kosten.prozent!==null&&d.kosten.prozent!==undefined&&d.kosten.prozent+' % geklärt'])}
    case 'mappe':{if(!d.listen)return {text:'',art:''};const l=k?mappenZu(k,d):mappen(d);if(!l.length)return fehlt();const p=l.flatMap(m=>punkteDer(d,m));return satz([l.length>1?l.length+' Mappen':'',wahr(p.length,'Position','Positionen'),p.length&&p.filter(x=>x.status==='entschieden').length+' entschieden'])}
    case 'produkte':return d.produkte===undefined?{text:'',art:''}:d.produkte?satz([d.produkte+' ausgewählt']):fehlt('noch keine ausgewählt');
    case 'skizzen':{const n=d.skizzenZu?.[k?.id];return d.skizzen===undefined?{text:'',art:''}:n?satz([wahr(n,'Skizze','Skizzen')+' zu dieser Aufgabe']):d.skizzen?satz([wahr(d.skizzen,'Skizze','Skizzen')+' im Projekt']):fehlt('noch keine')}
    case 'leitidee':return d.leitidee===undefined?{text:'',art:''}:voll(d.leitidee?.satz)?satz(['«'+kurz(d.leitidee.satz,70)+'»']):fehlt('noch kein Leitsatz');
    case 'machbarkeit':return d.machbarkeit===undefined?{text:'',art:''}:d.machbarkeit?satz([kurz(d.machbarkeit.titel,50)]):fehlt('noch keine Studie');
    case 'desktop':return d.desktop===undefined?{text:'',art:''}:liste(d.desktop?.ordner).length?satz([wahr(d.desktop.ordner.length,'Ordner','Ordner'),d.desktop.dateien&&wahr(d.desktop.dateien,'Datei','Dateien')]):fehlt('noch keine Ordner');
    default:return {text:'',art:''};
  }
}
const kurz=(t,n)=>{const x=s(t).replace(/\s+/g,' ').trim();return x.length>n?x.slice(0,n-1).replace(/\s+\S*$/,'')+' …':x};
const offeneVorgaenge=d=>liste(d.terminplan).filter(p=>p.state?.project?.entwurf!==true).flatMap(p=>liste(p.state?.tasks)).filter(t=>t&&ISO.test(s(t.start))&&t.status!=='Abgeschlossen'&&!ISO.test(s(t.actualEnd)));
// Wie in der Liste (zustaendigkeit in projektdokumente-kern.js): genau eine planende Stelle (G oder B), nichts mit «?»; «–» braucht keine.
const eindeutig=x=>{if(s(x.eindeutig).trim()==='–')return true;const w=Object.entries(x).filter(([k])=>k.startsWith('z_')).map(e=>s(e[1])).join(' ').toUpperCase();return !w.includes('?')&&(w.match(/[GB]/g)||[]).length===1};

// ---------- Belege ----------
const B=(v,text)=>({voll:!!v,text}),alle=(l,f)=>l.length>0&&l.every(f),anteil=(l,f,was)=>l.filter(f).length+' von '+was;
const REGELN={
  vermerk(d,k,a){
    if(!angelegt(d,'projektstartvermerk'))return null;const g=block(d,'projektstartvermerk','grundlagen');
    if(/^\d\.\d$/.test(a)){const x=g.find(z=>s(z.code)===a);if(!x)return null;return ja(x.bestaetigt)?B(true,'Im Startvermerk bestätigt'+(voll(x.stand)?': '+kurz(x.stand,160):'')+'.'):voll(x.stand)?B(false,'Im Startvermerk eingetragen, noch nicht bestätigt: '+kurz(x.stand,160)+'.'):null}
    if(a==='grundlagen'){const l=g.filter(z=>/^1\.[4-8]$/.test(s(z.code))),o=l.filter(z=>!ja(z.bestaetigt));return !l.length||o.length===l.length?null:B(!o.length,o.length?'Im Startvermerk bestätigt: '+(l.length-o.length)+' von '+l.length+' Grundlagen; offen '+auf(o.map(z=>kurz(s(z.thema).split(':')[0],40)),3)+'.':'Im Startvermerk sind alle '+l.length+' Grundlagen bestätigt.')}
    if(a==='leistungen'){const l=block(d,'projektstartvermerk','grundleistungen'),b=l.filter(z=>voll(z.beauftragt)),n=b.filter(z=>s(z.beauftragt)==='nein');return !b.length?null:B(b.length===l.length,'Im Startvermerk beurteilt: '+b.length+' von '+l.length+' Grundleistungen'+(n.length?', nicht beauftragt '+n.map(z=>s(z.code)).join(' '):'')+'.')}
    if(a==='fachplaner'){const l=block(d,'projektstartvermerk','fachplaner'),b=l.filter(z=>voll(z.beauftragt));return !b.length?null:B(b.length===l.length,'Im Startvermerk erfasst: '+b.length+' von '+wahr(l.length,'Disziplin','Disziplinen')+', beauftragt '+b.filter(z=>ja(z.beauftragt)).length+'.')}
    if(a==='parameter'){const l=block(d,'projektstartvermerk','parameter'),b=l.filter(z=>voll(z.festlegung));return !b.length?null:B(b.length===l.length,'Im Startvermerk festgelegt: '+b.length+' von '+l.length+' Projektparametern.')}
    if(a==='rollen'){const l=block(d,'projektstartvermerk','rollen'),b=l.filter(z=>voll(z.person));return !b.length?null:B(b.length===l.length,'Im Startvermerk benannt: '+b.length+' von '+l.length+' Rollen.')}
    if(a==='bemusterung'){const x=block(d,'projektstartvermerk','weitere').find(z=>/bemusterung/i.test(s(z.thema)));return x&&voll(x.vereinbart)?B(false,'Im Startvermerk: Bemusterung '+(ja(x.vereinbart)?'vereinbart':'nicht vereinbart')+'.'):null}
    return null;
  },
  gespraech(d,k,a){
    const [b]=gespraecheZu(k,d);if(!b)return null;const f=b.status==='festgehalten',name='«'+kurz(b.titel,80)+'»';
    if(a==='geplant')return B(!!(f||b.optionen?.einladung?.am||b.optionen?.eingeladen_am),name+(f?' hat am '+tag(b.datum)+' stattgefunden.':' ist für den '+tag(b.datum)+' vorbereitet, mit '+wahr(liste(b.punkte).length,'Punkt','Punkten')+' auf der Tagesordnung.'));
    if(!f)return B(false,name+(spaet(b.datum,d.heute)?' war am '+tag(b.datum)+' angesetzt und ist noch nicht festgehalten.':' ist für den '+tag(b.datum)+' vorbereitet.'));
    const e=liste(b.punkte).filter(p=>p.erg?.status==='entschieden').length;return B(true,name+' vom '+tag(b.datum)+' ist festgehalten'+(e?', '+wahr(e,'Entscheidung','Entscheidungen'):'')+'; das Protokoll liegt im Desktop.');
  },
  planliste(d,k,a){
    if(!angelegt(d,'planliste'))return null;const p=plaene(d),NAME={LP:['Lageplan','Lagepläne'],GR:['Grundriss','Grundrisse'],SC:['Schnitt','Schnitte'],AN:['Ansicht','Ansichten']},[was,art='']=/^(index|zahl)/.test(a)?a.split(' '):[a];
    if(!p.length)return null;
    if(was==='arten'){const je=Object.entries(NAME).map(([c,n])=>[plaene(d,c).length,n]),f=je.filter(x=>!x[0]);return B(!f.length,'In der Planliste: '+wahr(p.length,'Plan','Pläne')+', davon '+auf(je.filter(x=>x[0]).map(x=>wahr(x[0],x[1][0],x[1][1])))+(f.length?'; es fehlt '+auf(f.map(x=>x[1][0])):'')+'.')}
    if(was==='nummern'){const n=p.filter(x=>voll(x.lfd)||voll(x.plannummer)),m=p.filter(x=>voll(x.massstab));return B(n.length===p.length&&m.length===p.length,'In der Planliste: Nummer bei '+n.length+', Maßstab bei '+m.length+' von '+wahr(p.length,'Plan','Plänen')+'.')}
    if(was==='zahl'){const n=plaene(d,art).length;return n?B(false,'In der Planliste: '+wahr(n,NAME[art][0],NAME[art][1])+'.'):null}
    if(was==='index'){const l=art?plaene(d,art):p,i=l.filter(x=>voll(x.index)&&voll(x.indexdatum));return !l.length?null:i.length?B(i.length===l.length,'In der Planliste: Index und Datum bei '+i.length+' von '+wahr(l.length,art?NAME[art][0]:'Plan',art==='GR'?'Grundrissen':art==='SC'?'Schnitten':art==='LP'?'Lageplänen':art?NAME[art][1]:'Plänen')+'.'):null}
    const l=p.filter(x=>x.status===was);return l.length?B(l.length===p.length,'In der Planliste stehen '+l.length+' von '+wahr(p.length,'Plan','Plänen')+' auf «'+was+'».'):null;
  },
  ordner(d){const o=liste(d.desktop?.ordner);return o.length>2?B(true,'Im Desktop liegen '+o.length+' Ordner: '+auf(o,4)+'.'):null},
  verteiler(d){const z=zeilen(d,'verteiler').filter(x=>Object.entries(x).some(([k,v])=>/^a\d+$/.test(k)&&voll(v)&&v!=='–'));return z.length?B(false,'Im Verteiler ist für '+wahr(z.length,'Empfänger','Empfänger')+' festgelegt, was in welchem Format hinausgeht.'):null},
  formate(d){const z=zeilen(d,'austausch'),f=z.filter(x=>voll(x.dateiformat)),v=z.filter(x=>ISO.test(s(x.vereinbart_am)));return f.length?B(f.length===z.length,'Austauschformate für '+f.length+' von '+wahr(z.length,'Fachplanung','Fachplanungen')+' vorgeschlagen'+(v.length?', '+v.length+' vereinbart':'')+'.'):null},
  bedarf(d,k,a){
    const z=zeilen(d,'fachplanerbedarf');if(!z.length)return null;const n=z.filter(x=>x.erforderlich==='ja');
    if(a==='beurteilt'){const b=z.filter(x=>voll(x.erforderlich)&&x.erforderlich!=='prüfen');return b.length?B(b.length===z.length,'Im Fachplanerbedarf beurteilt: '+b.length+' von '+wahr(z.length,'Disziplin','Disziplinen')+', nötig '+n.length+'.'):null}
    if(!n.length)return null;
    if(a==='empfohlen'){const b=n.filter(x=>x.beauftragt==='ja'||['empfohlen','beauftragt'].includes(x.status)),j=n.filter(x=>x.beauftragt==='ja').length;return b.length?B(b.length===n.length,'Empfohlen oder beauftragt: '+b.length+' von '+n.length+' nötigen Disziplinen, beauftragt '+j+'.'):null}
    const W={angebot_am:'Ein Angebot liegt vor bei ',abgrenzung:'Die Abgrenzung steht bei ',bewertung:'Bewertet ist '},b=n.filter(x=>voll(x[a])||x.beauftragt==='ja');return b.length?B(false,W[a]+b.length+' von '+n.length+' nötigen Disziplinen.'):null;
  },
  schnittstellen(d,k,a){
    const z=zeilen(d,'schnittstellen').filter(x=>voll(x.thema));if(!z.length)return null;const o=z.filter(x=>!eindeutig(x));
    if(a==='da')return B(false,'In der Matrix stehen '+wahr(z.length,'Schnittstelle','Schnittstellen')+' aus der Bürovorlage.');
    if(a==='eindeutig')return B(!o.length,o.length?'Zuständigkeit eindeutig bei '+(z.length-o.length)+' von '+z.length+' Schnittstellen; zu klären: '+auf(o.map(x=>kurz(x.thema,40)),3)+'.':'Bei allen '+z.length+' Schnittstellen ist die Zuständigkeit eindeutig.');
    if(a==='offen'){const m=z.filter(x=>x.status==='offen – Kick-off');return m.length?B(o.every(x=>x.status==='offen – Kick-off'),wahr(m.length,'Punkt ist','Punkte sind')+' für das Kick-off vorgemerkt.'):null}
    const f=z.filter(x=>a==='liefert'?voll(x.liefert):voll(x.lieferung1)||voll(x.lieferung2));return f.length?B(f.length===z.length,(a==='liefert'?'Was geliefert wird, steht bei ':'Ein Liefertermin steht bei ')+f.length+' von '+z.length+' Schnittstellen.'):null;
  },
  fragen(d,k,a){
    const z=zeilen(d,'fragenliste').filter(x=>voll(x.frage)&&x.status!=='entfällt'),f=a==='alle'||a==='beantwortet'?z:z.filter(x=>a.split(' ').includes(s(x.disziplin)));if(!f.length)return null;
    const o=f.filter(x=>x.status==='offen').length,wer=a==='alle'?' in '+wahr(new Set(f.map(x=>s(x.disziplin))).size,'Disziplin','Disziplinen'):a==='beantwortet'?'':' an '+a.split(' ').join(' und ');
    return a==='beantwortet'?B(!o,o?(f.length-o)+' von '+f.length+' Fragen beantwortet oder mit Termin; '+o+' offen.':'Alle '+f.length+' Fragen sind beantwortet oder haben einen Termin.'):B(false,'In der Fragenliste: '+wahr(f.length,'Frage','Fragen')+wer+', '+(o?o+' offen':'alle beantwortet')+'.');
  },
  kickoff(d,k,a){
    if(!angelegt(d,'kickoff'))return null;
    if(a==='rhythmus'){const x=block(d,'kickoff','rhythmus')[0]||{},f=['runden','kommunikation','planstaende'].filter(i=>voll(x[i])),y=block(d,'kickoff','austausch')[0]||{};return f.length?B(f.length===3&&voll(y.dateiformat),'Im Kick-off festgelegt: '+auf([voll(x.runden)&&'Koordinationsrunden',voll(x.kommunikation)&&'Kommunikationsweg',voll(x.planstaende)&&'Planstände',voll(y.dateiformat)&&'Austauschformat'])+'.'):null}
    const l=block(d,'kickoff',a),f=l.filter(x=>a==='lieferumfang'?voll(x.umfang01)&&voll(x.umfang_end):voll(x.kostengruppen)&&voll(x.tiefe));return f.length?B(f.length===l.length,(a==='lieferumfang'?'Lieferumfang':'Kostenbeitrag')+' vereinbart für '+f.length+' von '+wahr(l.length,'Disziplin','Disziplinen')+': '+auf(f.map(x=>s(x.disziplin)),6)+'.'):null;
  },
  ausgabe(d,k,a){
    const [x]=ausgabenZu(k,d);if(!x)return null;const aus=x.status==='ausgegeben',pl=liste(x.inhalt?.plaene),un=liste(x.inhalt?.unterlagen),an=liste(x.empfaenger).map(e=>s(e?.name)).filter(Boolean),text=s(x.nachricht?.text),name='«'+kurz(x.titel,80)+'»',am=tag(x.datum);
    if(a==='versand'||a==='fachplaner'){if(!aus)return B(false,name+(x.status==='vorgelegt'?' liegt der Projektleitung vor.':' ist in Vorbereitung.'));const fp=liste(x.empfaenger).filter(e=>e?.rolle==='fachplaner').length;return a==='fachplaner'?fp?B(false,'Ausgegeben am '+am+' an '+wahr(fp,'Fachplaner','Fachplaner')+': '+auf(an,5)+'.'):null:B(pl.every(p=>voll(p.index)),'Ausgegeben am '+am+' an '+auf(an,5)+(pl.length?', '+wahr(pl.length,'Plan','Pläne')+(pl.every(p=>voll(p.index))?' mit Index':', '+pl.filter(p=>!voll(p.index)).length+' ohne Index'):'')+'.')}
    if(a==='paket'){const f=liste(x.inhalt?.fehlt).map(e=>s(e?.titel));return B(false,'In der Ausgabe '+name+': '+auf([pl.length&&wahr(pl.length,'Plan','Pläne'),...un.map(u=>kurz(u.titel||u.name,50))],5)+(f.length?'; noch nicht dabei '+auf(f,4):'')+'.')}
    if(a==='kopf'){if(!pl.length)return null;const i=pl.filter(p=>voll(p.index)).length,g=pl.filter(p=>p.kopf?.woher?.index==='plankopf').length;return B(false,'Index bei '+i+' von '+wahr(pl.length,'Plan','Plänen')+(g?', '+g+' davon aus dem Plankopf gelesen':'')+'.')}
    if(a==='freigabe')return x.status==='vorgelegt'?B(false,name+' liegt der Projektleitung zur Freigabe vor.'):aus?B(false,'Am '+am+' von der Projektleitung ausgegeben; die gestalterische Freigabe steht nicht im Office.'):null;
    if(a==='terminplan'){const t=un.some(u=>/terminplan/i.test(s(u.titel||u.name))),e=un.some(u=>/entscheidungsliste/i.test(s(u.titel||u.name)));return t||e?B(aus&&t&&e,(t&&e?'Terminplan und Entscheidungsliste liegen':t?'Der Terminplan liegt':'Die Entscheidungsliste liegt')+' bei.'):null}
    if(!text)return null;
    if(a==='keinefreigabe')return /keine freigabe|nicht die freigabe/i.test(text)?B(aus,(aus?'Steht in der Nachricht vom '+am:'Steht im Entwurf der Nachricht')+'.'):null;
    if(a==='aenderungen')return /neu gegenüber|geändert|änderung/i.test(text)?B(false,'Die Änderungen stehen in der Nachricht'+(aus?' vom '+am:'')+'.'):null;
    if(a==='frist'){const t=[...new Set(text.match(/\b\d{1,2}\.\d{1,2}\.(?:20\d\d)?/g)||[])].filter(q=>q!==am);return t.length?B(false,'In der Nachricht genannt: '+auf(t,3)+'.'):null}
    return null;
  },
  eingang(d,k,a){
    const l=liste(d.eingaenge).filter(e=>e.status==='eingegangen').sort((x,y)=>s(y.datum).localeCompare(s(x.datum))),FACH={HLS:['HLS','ELT']},von=k?.start_date||'';
    if(a==='stand'){const p=l.filter(e=>e.stand==='endstand').flatMap(e=>liste(e.inhalt?.plaene)),u=p.filter(x=>x.grund?.stand==='ueberholt').length;return p.length?B(!u,u?wahr(u,'Plan ist','Pläne sind')+' auf einem überholten Stand gezeichnet.':'Kein Plan der Endbeiträge ist auf einem überholten Stand gezeichnet.'):null}
    const e=l.filter(x=>(FACH[a]||[a]).includes(x.disziplin)&&(a!=='AG'||!von||s(x.datum)>=s(von)));if(!e.length)return null;
    if(a==='AG')return B(false,'Eingetragen am '+tag(e[0].datum)+': «'+kurz(e[0].titel,90)+'».');
    const p=e.flatMap(x=>liste(x.inhalt?.plaene)),u=p.filter(x=>x.grund?.stand==='ueberholt').length;return B(false,'Beitrag vom '+tag(e[0].datum)+' ('+[...new Set(e.map(x=>x.disziplin))].join(', ')+')'+(p.length?': '+wahr(p.length,'Plan','Pläne'):'')+(u?', '+u+' auf überholtem Stand gezeichnet':'')+'.');
  },
  beitraege(d,k,a){
    const z=zeilen(d,'eingang').filter(x=>voll(x.disziplin));if(!z.length)return null;
    if(a==='rueckmeldung'){const r=z.filter(x=>voll(x.rueckmeldung)&&x.rueckmeldung!=='ausstehend');return r.length?B(r.length===z.length,'Rückmeldung von '+r.length+' von '+wahr(z.length,'Disziplin','Disziplinen')+': '+auf([r.filter(x=>x.rueckmeldung==='stimmt überein').length+' ohne Einwand',r.filter(x=>x.rueckmeldung==='Vorbehalt').length&&r.filter(x=>x.rueckmeldung==='Vorbehalt').length+' mit Vorbehalt'])+'.'):null}
    const f=a==='01'?'eingang01':'eingang_end',e=z.filter(x=>ISO.test(s(x[f]))),un=a==='01'?e.filter(x=>x.vollstaendig!=='ja'):[],o=z.filter(x=>!ISO.test(s(x[f])));
    return e.length?B(!o.length&&!un.length,(a==='01'?'Arbeitsstand 01':'Endstand')+' eingegangen von '+auf(e.map(x=>s(x.disziplin)+' am '+tag(x[f])),5)+(o.length?'; es fehlt '+auf(o.map(x=>s(x.disziplin)),5):'')+(un.length?'; Umfang noch nicht bestätigt bei '+auf(un.map(x=>s(x.disziplin)),4):'')+'.'):null;
  },
  klaerung(d,k,a){
    const z=zeilen(d,'klaerungsliste').filter(x=>voll(x.sachverhalt)&&x.status!=='entfällt');if(!z.length)return null;const o=z.filter(offenK);
    if(a==='vollstaendig'){const l=z.filter(x=>!voll(x.verantwortlich)||!ISO.test(s(x.frist))||!voll(x.ort)&&!voll(x.plan));return B(!l.length,l.length?wahr(z.length,'Punkt','Punkte')+' erfasst, bei '+l.length+' fehlt Ort, Verantwortlicher oder Frist.':'Alle '+z.length+' Punkte haben Ort, Verantwortlichen und Frist.')}
    if(a==='zugewiesen'){const l=o.filter(x=>!voll(x.verantwortlich));return o.length?B(!l.length,l.length?l.length+' von '+o.length+' offenen Punkten haben noch niemanden.':'Alle '+o.length+' offenen Punkte sind zugewiesen.'):null}
    if(a==='ag'){const l=z.filter(x=>x.ag==='ja'||x.status==='Entscheidungspunkt');return B(false,l.length?wahr(l.length,'Punkt','Punkte')+' für den Auftraggeber markiert.':'Kein Punkt ist für den Auftraggeber markiert.')}
    if(a==='geloest'){const g=z.length-o.length;return g?B(!o.length,g+' von '+z.length+' Punkten gelöst.'):null}
    if(a==='geschlossen'){const l=o.filter(x=>x.status!=='Vorbehalt');return B(!l.length,l.length?l.length+' von '+z.length+' Punkten sind noch offen.':'Alle '+z.length+' Punkte sind gelöst oder als Vorbehalt geführt.')}
    if(a==='vorbehalt'){const v=z.filter(x=>x.status==='Vorbehalt').length,r=o.length-v;return B(!r,r?wahr(r,'Konflikt ist','Konflikte sind')+' weder gelöst noch als Vorbehalt geführt.':'Jeder Konflikt ist gelöst oder als Vorbehalt geführt'+(v?' ('+v+')':'')+'.')}
    if(a==='offen')return o.length?B(false,wahr(o.length,'offener Punkt','offene Punkte')+' in der Klärungsliste.'):B(false,'In der Klärungsliste ist nichts mehr offen.');
    const l=z.filter(x=>liste(x.disziplinen).includes(a)||x.verantwortlich===a);return l.length?B(false,wahr(l.length,'Punkt','Punkte')+' mit '+a+' in der Klärungsliste, '+l.filter(offenK).length+' offen.'):null;
  },
  entscheidung(d,k,a){
    const l=eigentlich(d).filter(x=>x.status!=='entfällt'),o=l.filter(offenE),e=l.filter(x=>x.status==='entschieden');
    if(a==='uebernommen'){if(!angelegt(d,'klaerungsliste'))return null;const E=liste(d.listen.entscheidungsliste),ids=new Set(E.map(z=>z.id)),aus=new Set(E.map(z=>z.daten?.herkunft_ref?.zeile_id)),p=liste(d.listen.klaerungsliste).filter(z=>offenK(z.daten||{})&&(z.daten?.ag==='ja'||z.daten?.status==='Entscheidungspunkt')),q=p.filter(z=>!ids.has(z.daten.entscheidung_id)&&!aus.has(z.id));return p.length?B(!q.length,q.length?q.length+' von '+wahr(p.length,'Entscheidungspunkt','Entscheidungspunkten')+' der Klärungsliste stehen noch nicht in der Entscheidungsliste.':'Alle '+p.length+' Entscheidungspunkte der Klärungsliste stehen in der Entscheidungsliste.'):null}
    if(!l.length)return null;
    if(a==='offen')return B(false,o.length?wahr(o.length,'Entscheidung ist','Entscheidungen sind')+' offen: '+auf(o.map(x=>kurz(x.thema||x.frage,50)),3)+'.':'Keine Entscheidung ist mehr offen.');
    if(a==='entschieden'){if(!e.length)return null;const f=e.filter(x=>!ISO.test(s(x.entschieden_am))||!voll(x.entscheider));return B(!o.length&&!f.length,wahr(e.length,'Entscheidung','Entscheidungen')+' getroffen'+(f.length?', bei '+f.length+' fehlt Datum oder Entscheider':', mit Datum und Entscheider')+(o.length?'; '+o.length+' offen':'')+'.')}
    if(a==='bestaetigt'){if(!e.length)return null;const f=e.filter(x=>!ISO.test(s(x.bestaetigt_am)));return B(!f.length,f.length?f.length+' von '+wahr(e.length,'Entscheidung','Entscheidungen')+' sind noch nicht in Textform bestätigt.':'Alle '+e.length+' Entscheidungen sind in Textform bestätigt.')}
    if(a==='kostenentscheidung'){const x=e.find(y=>/kosten|budget/i.test(s(y.thema)+' '+s(y.frage)));return x?B(ISO.test(s(x.bestaetigt_am)),'Entschieden am '+tag(x.entschieden_am)+': «'+kurz(x.thema||x.frage,80)+'»'+(ISO.test(s(x.bestaetigt_am))?', bestätigt am '+tag(x.bestaetigt_am):', noch nicht in Textform bestätigt')+'.'):null}
    if(!o.length)return null;
    const F={optionen:[x=>varianten(x).length>1,'Zwei oder mehr Optionen stehen bei '],kosten:[x=>varianten(x).length>1&&varianten(x).every(y=>voll(y.betrag)||voll(y.kosten)||voll(y.kennwert)),'Kosten je Option stehen bei '],folgen:[x=>varianten(x).some(y=>voll(y.termine)||voll(y.genehmigung)),'Folgen für Termine oder Genehmigung stehen bei '],
      empfehlung:[x=>voll(x.empfehlung),'Eine Empfehlung steht bei '],bis:[x=>voll(x.bis)||voll(x.termin),'Eine Frist steht bei '],annahme:[x=>voll(x.annahme)&&(voll(x.bis)||voll(x.termin)),'Frist und Annahme für die Weiterplanung stehen bei ']}[a];
    if(!F)return null;const f=o.filter(F[0]);return f.length?B(f.length===o.length&&a!=='folgen',F[1]+(f.length===o.length?(o.length===1?'der offenen Entscheidung':'allen '+o.length+' offenen Entscheidungen'):f.length+' von '+o.length+' offenen Entscheidungen')+'.'):null;
  },
  vorlagen(d){const l=zeilen(d,'entscheidungsvorlagen').filter(x=>x.form!=='mustermappe'),v=l.filter(x=>x.status==='vorgelegt');return v.length?B(false,'«'+kurz(v[0].titel,80)+'» ist'+(ISO.test(s(v[0].vorgelegt_am))?' seit dem '+tag(v[0].vorgelegt_am):'')+' vorgelegt.'):null},
  mappe(d,k,a){
    const m=mappenZu(k,d);if(!m.length)return null;const p=m.flatMap(x=>punkteDer(d,x)),n=p.length,wie=m.length===1?'In der Mappe «'+kurz(m[0].themenpaket||m[0].titel,60)+'»':'In '+m.length+' Mustermappen',von=f=>p.filter(f).length;
    if(a==='pakete')return B(false,wahr(m.length,'Themenpaket','Themenpakete')+' angelegt: '+auf(m.map(x=>kurz(x.themenpaket||x.titel,40)),6)+'.');
    if(a==='da'||a==='positionen')return B(false,wie+' '+(n===1?'steht 1 Position':'stehen '+n+' Positionen')+'.');
    if(!n)return null;const W=(f,t,ganz=true)=>{const x=von(f);return x?B(ganz&&x===n,wie+' '+t+' '+x+' von '+wahr(n,'Position','Positionen')+'.'):null};
    if(a==='codes')return W(x=>voll(x.muster?.code),'haben einen Referenzcode');
    if(a==='zonen')return W(x=>voll(x.muster?.zonen),'nennen ihre Räume oder Zonen',false);
    if(a==='varianten')return W(x=>varianten(x).length>1,'haben mindestens zwei Varianten',false);
    if(a==='empfehlung')return W(x=>voll(x.empfehlung),'haben eine Empfehlung',false);
    if(a==='fotos')return W(x=>varianten(x).some(y=>liste(y.muster_fotos).length),'haben Fotos der Muster',false);
    if(a==='kosten')return W(x=>voll(x.muster?.kosten)||varianten(x).some(y=>voll(y.kennwert)||voll(y.betrag)),'nennen Kosten',false);
    if(a==='entschieden')return W(x=>x.status==='entschieden','sind entschieden');
    if(a==='uebernommen')return W(x=>!!x.kobe_uebernahme,'sind in die Kostenberechnung übernommen',false);
    if(a==='offen'){const o=n-von(x=>x.status==='entschieden');return B(!o,o?wie+' sind '+o+' von '+wahr(n,'Position','Positionen')+' offen.':'Alle '+n+' Positionen sind entschieden.')}
    if(a==='vorgelegt'){const v=m.filter(x=>x.status==='vorgelegt'||ISO.test(s(x.vorgelegt_am)));return v.length?B(v.length===m.length,'Die Mappe ist'+(ISO.test(s(v[0].vorgelegt_am))?' seit dem '+tag(v[0].vorgelegt_am):'')+' vorgelegt.'):null}
    return null;
  },
  dokumente(d){const z=zeilen(d,'dokumente').filter(x=>voll(x.ergebnis)),m=z.filter(x=>voll(x.stand));return m.length?B(false,'Im Register haben '+m.length+' von '+wahr(z.length,'Ergebnis','Ergebnissen')+' einen Stand.'):null},
  termin(d,k,a){const t=offeneVorgaenge(d).filter(x=>new RegExp(a,'i').test(s(x.name))).sort((x,y)=>s(x.start).localeCompare(s(y.start)))[0];return t?B(false,'Im Terminplan: «'+kurz(t.name,80)+'» am '+tag(t.start)+'.'):null},
  bezug(d,k,a){const b=d.kosten?.bezug;if(!b)return null;const l=a.split(' '),f=l.filter(x=>voll(b[x])),e={BGF:' m²',BRI:' m³',NUF:' m²'};return f.length?B(f.length===l.length&&codeVon(k)==='L3.MEN.1','In der Kostenberechnung: '+auf(f.map(x=>x+' '+Number(b[x]).toLocaleString('de-DE',{maximumFractionDigits:0})+e[x]))+(f.length<l.length?'; es fehlt '+auf(l.filter(x=>!f.includes(x))):'')+'.'):null},
  kosten(d,k,a){
    const x=d.kosten;if(!x)return null;const n=x.positionen||0;
    if(a==='mengen')return x.ausModell?B(false,x.ausModell+' von '+wahr(n,'Position','Positionen')+' haben ihre Menge aus dem Modell oder einer Auswertung.'):n?B(false,wahr(n,'Position','Positionen')+' mit Menge, keine davon aus dem Modell.'):null;
    if(a==='zugeordnet')return n?B(!x.ohneKg,x.ohneKg?wahr(x.ohneKg,'Position hat','Positionen haben')+' keine Kostengruppe.':'Alle '+n+' Positionen haben eine Kostengruppe.'):null;
    if(a==='kopf'){const f=[x.norm&&'Norm '+x.norm,x.kostenstand&&'Kostenstand '+x.kostenstand,x.ust&&'Umsatzsteuer '+x.ust].filter(Boolean);return f.length?B(f.length===3,'Auf dem Deckblatt: '+auf(f)+'.'):null}
    if(a==='vollstaendig')return x.prozent===null||x.prozent===undefined?null:B(x.prozent===100,x.prozent+' % der Kostengruppen sind geklärt'+(x.offen?'; '+wahr(x.offen,'Position ist','Positionen sind')+' offen':'')+'.');
    if(a==='offen')return B(false,x.offen?wahr(x.offen,'Position ist','Positionen sind')+' noch offen.':'Keine Position ist offen.');
    if(a==='quellen')return n?B(x.mitQuelle===n,'Eine Quelle steht bei '+x.mitQuelle+' von '+wahr(n,'Position','Positionen')+'.'):null;
    if(a==='vergleich')return x.vergleich?B(codeVon(k)==='L3.KOB.1'&&!x.ohneUrsache,'In der Kostenberechnung steht der Vergleich mit der Kostenschätzung'+(x.abweichungen?'; eine Ursache steht bei '+(x.abweichungen-x.ohneUrsache)+' von '+wahr(x.abweichungen,'Abweichung','Abweichungen'):'')+'.'):null;
    if(a==='vorgabe')return x.vorgabe?B(!(x.ueberVorgabe>0),'Kostenvorgabe '+euro(x.vorgabe)+(x.ueberVorgabe>0?', darüber um '+euro(x.ueberVorgabe):', eingehalten')+'.'):null;
    if(a==='staende')return x.staende?B(false,wahr(x.staende,'Stand ist','Stände sind')+' festgehalten; der Vergleich zeigt, was sich geändert hat.'):null;
    if(a==='abgegeben')return x.abgegeben?B(true,'Abgegeben am '+tag(x.abgegeben.am)+(x.abgegeben.an?' an '+x.abgegeben.an:'')+': «'+kurz(x.abgegeben.label,80)+'».'):null;
    return null;
  },
  gebaeudeklasse(d){const g=d.machbarkeit?.gk||block(d,'projektstartvermerk','parameter').find(z=>z.code==='P-GKL'&&voll(z.festlegung))?.festlegung;return g?B(false,(d.machbarkeit?.gk?'Aus der Machbarkeit: Gebäudeklasse '+g:'Im Startvermerk: '+kurz(g,80))+'.'):null},
  baurecht(d){const m=d.machbarkeit;return m&&(m.grz||m.gfz||m.festsetzungen)?B(false,'In der Machbarkeit: '+auf([m.festsetzungen&&wahr(m.festsetzungen,'Festsetzung','Festsetzungen')+' gelesen',m.grz&&'GRZ '+m.grz,m.gfz&&'GFZ '+m.gfz])+'.'):null},
  grundstueck(d){const m=d.machbarkeit;return m?.flurstuecke?B(false,'In der Machbarkeit: Flurstück '+kurz(m.flurstuecke,80)+' mit den Grenzen aus dem Kataster.'):null},
  abstand(d){const m=d.machbarkeit;return m?.haeuser?B(false,'Die Machbarkeit hält die Abstandsflächen ihrer Variante ein; für den Entwurf bitte nachrechnen.'):null},
  stellplaetze(d){const m=d.machbarkeit;return m?.stellplaetze?B(false,'In der Machbarkeit festgesetzt: '+kurz(m.stellplaetze,120)+'.'):null},
  umgebung(d){const l=liste(d.machbarkeit?.umgebung);return l.length?B(false,'In der Umgebung fällt auf: '+auf(l.map(x=>kurz(x,50)),4)+'.'):null}
};
/* Was das Office an einem Prüfpunkt sieht. karte: Zeile aus isabella_tasks; → {voll,text}|null. Ein Fehler in den Daten einer Liste nimmt nur
   diesen einen Beleg weg, nie die Karte. */
function beleg(id,karteZeile,d){const p=punkt(id);if(!p||!p.regel||!d)return null;try{const b=REGELN[p.regel]?.(d,karteZeile,p.angabe);return b&&b.text?{voll:b.voll===true,text:b.text.slice(0,400)}:null}catch{return null}}
// Alle Belege einer Karte: {id: {voll,text}}
function belege(karteZeile,d){const aus={};for(const c of liste(karteZeile?.checklist)){const b=beleg(c.id,karteZeile,d);if(b)aus[c.id]=b}return aus}

// ---------- Leistungen: je Grundleistung, was getan ist, was fehlt und wer dran ist ----------
/* bib: die Bibliothek der Phase; tasks: Karten des Projekts. → {titel,gruppen:[{buchstabe,kurz,text,karten:[{code,titel,task,punkte,erledigt,grad:{o,v,s}}],zahlen}],zahlen,fehlen}
   Eine Karte, die zwei Leistungen dient, steht unter beiden und zählt im Ganzen einmal. */
function leistungen(bib,tasks=[]){
  const L=LEISTUNGEN[s(bib?.phase)];if(!L)return null;
  const je=new Map(tasks.filter(t=>codeVon(t)).map(t=>[codeVon(t),t])),karten=liste(bib.buckets).flatMap(b=>liste(b.tasks).map(t=>{
    const task=je.get(t.id)||null,c=task?liste(task.checklist):[],grad={o:0,v:0,s:0};for(const id of liste(t.checkCodes)){const p=punkt(id);if(p)grad[p.grad]++}
    return {code:t.id,titel:t.title,abgabe:b.id,abgabeName:s(b.title),hoai:liste(t.hoai),rolle:s(t.owner),task,punkte:c.length||liste(t.checks).length,getan:c.filter(x=>x.done).length,erledigt:!!task?.completed_at,grad};
  }));
  const zahlen=l=>{const da=l.filter(k=>k.task);return {karten:l.length,da:da.length,erledigt:da.filter(k=>k.erledigt).length,punkte:da.reduce((n,k)=>n+k.punkte,0),getan:da.reduce((n,k)=>n+(k.erledigt?k.punkte:k.getan),0),grad:l.reduce((g,k)=>({o:g.o+k.grad.o,v:g.v+k.grad.v,s:g.s+k.grad.s}),{o:0,v:0,s:0})}};
  return {titel:L.titel,gruppen:L.liste.map(([buchstabe,name,text])=>{const l=karten.filter(k=>buchstabe?k.hoai.includes(buchstabe):!k.hoai.length);return {buchstabe,kurz:name,text,karten:l,zahlen:zahlen(l)}}).filter(g=>g.karten.length),zahlen:zahlen(karten),fehlen:karten.filter(k=>!k.task).length};
}

return Object.freeze({WERKZEUGE,KARTEN,LEISTUNGEN,GRAD,REGELN:Object.freeze(Object.keys(REGELN)),karte,punkt,zerlege,codeVon,aufgabenVon,werkzeugDerListe,braucht,stand,beleg,belege,leistungen,gespraecheZu,ausgabenZu,mappenZu,tag,auf,wahr});
});
