// TBA Office · Codes der Aufgabenbibliothek LPH 1 und 2 v0.1: Bedeutung und Anker in der Anleitung.
// Gebaut von scripts/lph2/anleitung.mjs – nicht von Hand ändern (der Test prüft, dass die Datei aktuell ist).
(function(g){'use strict';
const ERGEBNISSE={"AUF":["Aufgabenstellung und Raumprogramm",{"1":"vom Auftraggeber bestätigt"}],"ORT":["Ortsbesichtigung",{"1":"mit Fotos und Notiz dokumentiert"}],"GDL":["Grundlagen des Grundstücks",{"1":"beschafft oder mit Liefertermin beauftragt"}],"BAU":["Baurechtliche Vorgaben",{"1":"geprüft, jede Festsetzung mit Fundstelle"}],"BED":["Leistungs- und Untersuchungsbedarf",{"1":"geklärt, Fachplaner empfohlen"}],"LEI":["Leitidee",{"1":"in einem Satz, mit Skizzen"}],"MOD":["3D-Grundmodell",{"1":"Gelände, Nachbarn, Volumen"}],"VAR":["Varianten",{"1":"nach gleichen Anforderungen untersucht","2":"bewertet, mit Empfehlung"}],"GEN":["Genehmigungsfähigkeit",{"1":"mit Gemeinde und Bauaufsicht vorgeklärt"}],"ZWI":["Unterlagen der Zwischenpräsentation",{"1":"fertig"}],"GRU":["Grundrisse 1:100",{"1":"Vorentwurf"}],"SCH":["Schnitte 1:100",{"1":"Vorentwurf"}],"ANS":["Ansichten 1:100",{"1":"Vorentwurf"}],"LAG":["Lageplan 1:200 und 1:500, Freiflächen",{"1":"Vorentwurf"}],"TEC":["Haustechnische Grundberatung und Tragkonzept",{"1":"mit dem Auftraggeber abgestimmt"}],"FLA":["Flächenbilanz und Baurechtswerte",{"1":"Vorentwurf"}],"KSC":["Kostenschätzung nach DIN 276",{"1":"mit dem Budget verglichen"}],"OBJ":["Überschlägige Baubeschreibung",{"1":"zum Planstand Vorentwurf"}],"TER":["Terminrahmen für Planung und Bau",{"1":"wesentliche Vorgänge"}],"BIL":["Renderings und Modellbilder",{"1":"zum Planstand Vorentwurf"}],"ARM":["Arbeitsmodell 1:100",{"1":"wenn vereinbart"}],"PAB":["Phasenabschluss LPH 2",{"1":"Übergang in die Entwurfsplanung"}]};
const KARTEN={"L1.AUF.1":["Aufgabenstellung und Raumprogramm mit dem Auftraggeber klären",7],"L1.ORT.1":["Grundstück besichtigen und dokumentieren",5],"L1.GDL.1":["Grundlagen beschaffen: Kataster, Vermessung, Leitungen, Baugrund",7],"L1.BAU.1":["Baurecht prüfen: Bebauungsplan oder § 34, Satzungen, Abstandsflächen",8],"L1.BED.1":["Leistungs- und Untersuchungsbedarf klären, Fachplaner empfehlen",5],"L1.A1.AUS":["Grundlagen zusammenfassen und bestätigen lassen (M01)",7],"L2.LEI.1":["Leitidee und Entwurfsansatz entwickeln",5],"L2.MOD.1":["3D-Grundmodell aufbauen: Gelände, Nachbarn, Volumen",6],"L2.VAR.1":["Varianten nach gleichen Anforderungen untersuchen",5],"L2.VAR.2":["Varianten bewerten",5],"L2.GEN.1":["Genehmigungsfähigkeit mit Gemeinde und Bauaufsicht vorklären",5],"L2.A2.PRF":["Konzept intern freigeben (M02)",4],"L2.ZWI.1":["Unterlagen der Zwischenpräsentation ausarbeiten",5],"L2.A2.AUS":["Zwischenpräsentation beim Auftraggeber halten (M03)",6],"L2.A2.ABS":["Wahl der Richtung festhalten (M04)",4],"L2.GRU.1":["Grundrisse 1:100",7],"L2.SCH.1":["Schnitte 1:100",5],"L2.ANS.1":["Ansichten 1:100",5],"L2.LAG.1":["Lageplan 1:200 und 1:500 mit Grobkonzept der Freiflächen",6],"L2.TEC.1":["Haustechnische Grundberatung und Tragkonzept abstimmen",5],"L2.FLA.1":["Flächenbilanz und Baurechtswerte nachweisen",5],"L2.A3.AUS":["Planstand für Kosten, Bilder und Beschreibung schließen (M05)",5],"L2.KSC.1":["Kostenschätzung nach DIN 276 und Vergleich mit dem Budget",7],"L2.OBJ.1":["Überschlägige Baubeschreibung",4],"L2.TER.1":["Terminrahmen für Planung und Bau",5],"L2.BIL.1":["Renderings und Modellbilder",5],"L2.ARM.1":["Arbeitsmodell 1:100",4],"L2.A4.PRF":["Vorplanung intern prüfen",5],"L2.A4.AUS":["Schlusspräsentation halten und Planunterlagen übergeben (M06)",8],"L2.A4.ABS":["Freigabe der Vorplanung festhalten (M07)",4],"L2.PAB.1":["Übergang in die Entwurfsplanung vorbereiten",5]};
const ABGABEN={"A1":"Grundlagen und Aufgabenstellung (LPH 1)","A2":"Konzept und Zwischenpräsentation","A3":"Vorentwurf 1:100","A4":"Schlusspräsentation und Übergabe"};
const SCHRITTE={"E":"Erarbeiten","PRF":"Prüfen","AUS":"Ausgeben","ABS":"Abschließen"};
// L1.<Objekt>[.<Zustand>][-NN] und L2.…: Objekt drei Buchstaben oder A1 … A4; Zustand 1–3 oder PRF, AUS, ABS; NN der Prüfpunkt.
const TEIL=/^(L[12])\.([A-Z]{3}|A[1-4])(?:\.([1-3]|PRF|AUS|ABS))?(?:-(\d{2}))?$/;
const MUSTER=/\bL[12]\.(?:[A-Z]{3}|A[1-4])(?:\.(?:[1-3]|PRF|AUS|ABS))?(?:-\d{2})?(?![A-Za-z0-9]|[.-][A-Za-z0-9])/g;
function bedeutung(code){
  const m=TEIL.exec(String(code||''));if(!m)return '';
  const [,l,o,z,p]=m,k=z&&KARTEN[l+'.'+o+'.'+z];
  let t=k?'Karte «'+k[0]+'»':/^A\d$/.test(o)?(ABGABEN[o]?'Abgabe '+o+' · '+ABGABEN[o]+(z?' · '+(SCHRITTE[z]||z):''):'')
    :ERGEBNISSE[o]?ERGEBNISSE[o][0]+(z&&ERGEBNISSE[o][1][z]?' · '+ERGEBNISSE[o][1][z]:''):'';
  if(!t)return '';
  if(p)t=k&&Number(p)<=k[1]?'Prüfpunkt '+p+' der '+t:'';
  return t;
}
function anker(code){
  const m=TEIL.exec(String(code||''));if(!m)return 'alle-codes';
  const k=m[1]+'.'+m[2]+'.'+m[3];
  if(m[3]&&KARTEN[k])return m[4]&&Number(m[4])<=KARTEN[k][1]?code:k;
  return /^A\d$/.test(m[2])?m[2]:'code-'+m[2];
}
const attr=t=>String(t).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
function finde(text){return [...new Set(String(text||'').match(MUSTER)||[])].filter(bedeutung)}
// Nur für maskierten Text ohne Tags: jeder bekannte Code wird ein Link (neuer Tab) mit seiner Bedeutung als Titel.
function verlinke(html,basis='./'){
  return String(html??'').replace(MUSTER,c=>{const b=bedeutung(c);return b?'<a class="lph5-code" href="'+basis+'planner-lph2-hilfe.html#'+anker(c)+
    '" target="_blank" rel="noopener" title="'+attr(c+': '+b)+'">'+c+'</a>':c});
}
const api=Object.freeze({version:"0.1",ERGEBNISSE,KARTEN,ABGABEN,bedeutung,anker,finde,verlinke});
g.TBA_LPH2_CODES=api;
if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
