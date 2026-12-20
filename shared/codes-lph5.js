// TBA Office · Codes der Aufgabenbibliothek LPH 5 v0.1: Bedeutung und Anker in der Anleitung.
// Gebaut von scripts/muster-lph5/build_anleitung.mjs aus app/data/muster-planner-lph5-v0.1.json – nicht von Hand ändern
// (der Test prüft, dass die Datei aktuell ist). Karten (app/task-detail.js) verlinken so jeden Code auf seine Erklärung in
// planner-lph5-hilfe.html; die Tabelle «Alle Codes» dort ist die eine Stelle für alles.
(function(g){'use strict';
const ERGEBNISSE={"GRL":["Grundlagenvermerk LPH 5",{"1":"Planstand, Auflagen, Nachweise und offene Punkte"}],"FPL":["Leistungen und Liefertermine der Fachplaner",{"1":"für die LPH 5 bestätigt"}],"PLI":["Planliste und Planlaufplan LPH 5",{"1":"angelegt mit Planläufen und Prüfregeln","2":"Endstand mit Index und Ausgabestatus"}],"GRU":["Grundrisse 1:50",{"1":"Arbeitsstand 01","2":"Arbeitsstand 02","3":"Endstand zur Ausführung"}],"SCH":["Schnitte 1:50",{"1":"Arbeitsstand 01","2":"Arbeitsstand 02","3":"Endstand zur Ausführung"}],"ANS":["Ansichten 1:50",{"1":"Arbeitsstand 01","2":"Arbeitsstand 02","3":"Endstand zur Ausführung"}],"LDT":["Leitdetails und Bauteilaufbauten",{"1":"Arbeitsstand 01","2":"mit der Fachplanung abgeglichen","3":"Endstand, von den Fachplanern bestätigt"}],"KAP":["Detailliste (Konstruktions- und Anschlusspunkte)",{"1":"erfasst und priorisiert"}],"SDP":["Schlitz-, Durchbruchs- und Öffnungsplanung",{"1":"koordiniert (Planlauf 01)","2":"abschließend abgeglichen"}],"KOL":["Klärungsliste der Planläufe",{"1":"Planlauf 01 erfasst","2":"Planlauf 01 gelöst","3":"Planlauf 02 integriert"}],"SST":["Schnittstellenliste und offene Entscheidungen",{"1":"nach dem Planlauf 01 fortgeschrieben"}],"FEN":["Fenster- und Außentürliste",{"1":"mit Anforderungen je Element"}],"HUE":["Detailpaket Hülle, Fugen und Abdichtungen",{"1":"Details 1:10 bis 1:1"}],"INA":["Detailpaket Innenausbau und technische Schnittstellen",{"1":"Ausbaupläne und Details"}],"TUE":["Innentürliste",{"1":"mit Anforderungen je Tür"}],"TXT":["Textliche Ausführungsangaben",{"1":"Bauteil- und Materialbeschreibung je Gewerk"}],"PAB":["Phasenabschluss LPH 5",{"1":"Übergang in die Vergabe, Rückmeldung zur Bibliothek"}],"FOR":["Fortgeschriebene Ausführungsplanung",{"1":"an die Ergebnisse der Vergabe angepasst","2":"Rückläufe aus der Ausführung eingearbeitet"}],"MWP":["Prüfvermerke zu Montageplänen",{"1":"jeder vorgelegte Plan geprüft und vermerkt"}]};
const KARTEN={"L5.GRL.1":["Grundlagen der Ausführungsplanung prüfen: Entwurf, Genehmigung, Auflagen",9],"L5.FPL.1":["Leistungen und Liefertermine der Fachplaner für die LPH 5 bestätigen",7],"L5.PLI.1":["Planliste, Planläufe und Prüfregeln der LPH 5 festlegen",7],"L5.A1.AUS":["Bearbeitungsrahmen an Fachplaner und Auftraggeber ausgeben (M01)",5],"L5.GRU.1":["Grundrisse 1:50 · Arbeitsstand 01",9],"L5.SCH.1":["Schnitte 1:50 · Arbeitsstand 01",7],"L5.ANS.1":["Ansichten 1:50 · Arbeitsstand 01",6],"L5.LDT.1":["Leitdetails und Bauteilaufbauten · Arbeitsstand 01",8],"L5.KAP.1":["Konstruktions- und Anschlusspunkte erfassen und priorisieren (Detailliste)",6],"L5.A2.PRF":["Arbeitsstand 01 intern prüfen",6],"L5.A2.AUS":["Arbeitsstand 01 an die Fachplaner ausgeben (M02)",5],"L5.A2.ABS":["Rückfragen der Fachplaner zum Arbeitsstand 01 klären",4],"L5.SDP.1":["Schlitz-, Durchbruchs- und Öffnungsplanung koordinieren",6],"L5.KOL.1":["Planlauf 01: Fachbeiträge prüfen und Kollisionen erfassen",6],"L5.SST.1":["Schnittstellenliste und offene Entscheidungen fortschreiben",5],"L5.KOL.2":["Planlauf 01: Kollisionen lösen und Durchbrüche festlegen",5],"L5.A3.AUS":["Ergebnis des Planlaufs 01 an die Fachplaner ausgeben (M04)",4],"L5.GRU.2":["Grundrisse 1:50 · Arbeitsstand 02",6],"L5.SCH.2":["Schnitte 1:50 · Arbeitsstand 02",5],"L5.ANS.2":["Ansichten 1:50 · Arbeitsstand 02",4],"L5.FEN.1":["Fenster- und Außentürliste",6],"L5.HUE.1":["Detailpaket Hülle, Fugen und Abdichtungen",8],"L5.INA.1":["Detailpaket Innenausbau und technische Schnittstellen",8],"L5.TUE.1":["Innentürliste",5],"L5.LDT.2":["Leitdetails mit der Fachplanung abgleichen",5],"L5.A4.PRF":["Arbeitsstand 02 intern prüfen",6],"L5.A4.AUS":["Arbeitsstand 02 ausgeben (M05)",5],"L5.KOL.3":["Planlauf 02: abgestimmte Fachbeiträge prüfen und integrieren",5],"L5.SDP.2":["Schlitze und Durchbrüche abschließend abgleichen",4],"L5.LDT.3":["Leitdetails abschließend abgleichen",4],"L5.A5.AUS":["Koordinierten Ausführungsstand dem Auftraggeber zur Prüfung geben",5],"L5.A5.ABS":["Prüfhinweise des Auftraggebers erfassen und Entscheidungen protokollieren",6],"L5.GRU.3":["Grundrisse 1:50 · Endstand zur Ausführung",4],"L5.SCH.3":["Schnitte 1:50 · Endstand zur Ausführung",3],"L5.ANS.3":["Ansichten 1:50 · Endstand zur Ausführung",3],"L5.TXT.1":["Textliche Ausführungsangaben zusammenstellen",6],"L5.A6.PRF":["Vollständigkeit und Schnittstellen intern prüfen",6],"L5.PLI.2":["Planliste, Planindizes und Ausgabestatus final prüfen",4],"L5.A6.AUS":["Koordinierte Ausführungsplanung ausgeben (M07)",5],"L5.PAB.1":["Phasenabschluss LPH 5: Übergang in die Vergabe",4],"L5.FOR.1":["Ausführungsplanung an die Ergebnisse der Vergabe anpassen",4],"L5.A7.AUS":["Fortgeschriebenen Ausführungsstand an die Firmen übergeben (M08)",3],"L5.MWP.1":["Montagepläne der Firmen prüfen",5],"L5.FOR.2":["Rückläufe aus der Ausführung einarbeiten",4],"L5.A7.ABS":["Folgeplanlauf dokumentieren (M09)",4]};
const ABGABEN={"A1":"Grundlagen und Planläufe LPH 5","A2":"Arbeitsstand 01 an die Fachplaner","A3":"Planlauf 01 · Fachbeiträge koordinieren","A4":"Arbeitsstand 02 und Detailpakete","A5":"Planlauf 02 und Prüfung durch den Auftraggeber","A6":"Ausgabe der Ausführungsplanung","A7":"Fortschreibung während Vergabe und Ausführung"};
const SCHRITTE={"PRF":"Prüfen","AUS":"Ausgeben","ABS":"Abschließen"};
// L5.<Objekt>[.<Zustand>][-NN]: Objekt drei Buchstaben oder A1 … A7; Zustand 1–3 oder PRF, AUS, ABS; NN der Prüfpunkt.
const TEIL=/^L5\.([A-Z]{3}|A[1-7])(?:\.([1-3]|PRF|AUS|ABS))?(?:-(\d{2}))?$/;
const MUSTER=/\bL5\.(?:[A-Z]{3}|A[1-7])(?:\.(?:[1-3]|PRF|AUS|ABS))?(?:-\d{2})?(?![A-Za-z0-9]|[.-][A-Za-z0-9])/g;
function bedeutung(code){
  const m=TEIL.exec(String(code||''));if(!m)return '';
  const [,o,z,p]=m,k=z&&KARTEN['L5.'+o+'.'+z];
  let t=k?'Karte «'+k[0]+'»':/^A\d$/.test(o)?(ABGABEN[o]?'Abgabe '+o+' · '+ABGABEN[o]+(z?' · '+(SCHRITTE[z]||z):''):'')
    :ERGEBNISSE[o]?ERGEBNISSE[o][0]+(z&&ERGEBNISSE[o][1][z]?' · '+ERGEBNISSE[o][1][z]:''):'';
  if(!t)return '';
  if(p)t=k&&Number(p)<=k[1]?'Prüfpunkt '+p+' der '+t:'';
  return t;
}
// Karte und Prüfpunkt haben einen eigenen Anker, eine Abgabe ihr Kapitel, ein Ergebnis seine Zeile in «Alle Codes».
function anker(code){
  const m=TEIL.exec(String(code||''));if(!m)return 'alle-codes';
  const k='L5.'+m[1]+'.'+m[2];
  if(m[2]&&KARTEN[k])return m[3]&&Number(m[3])<=KARTEN[k][1]?code:k;
  return /^A\d$/.test(m[1])?m[1]:'code-'+m[1];
}
const attr=t=>String(t).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
function finde(text){return [...new Set(String(text||'').match(MUSTER)||[])].filter(bedeutung)}
// Nur für maskierten Text ohne Tags: jeder bekannte Code wird ein Link (neuer Tab) mit seiner Bedeutung als Titel.
function verlinke(html,basis='./'){
  return String(html??'').replace(MUSTER,c=>{const b=bedeutung(c);return b?'<a class="lph5-code" href="'+basis+'planner-lph5-hilfe.html#'+anker(c)+
    '" target="_blank" rel="noopener" title="'+attr(c+': '+b)+'">'+c+'</a>':c});
}
const api=Object.freeze({version:"0.1",ERGEBNISSE,KARTEN,ABGABEN,bedeutung,anker,finde,verlinke});
g.TBA_LPH5_CODES=api;
if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
