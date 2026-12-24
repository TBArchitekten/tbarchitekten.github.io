/* TBA Office · Ausgabe: etwas verlässt das Büro (22.12.2026, Claude; Edgar Martínez zu «Entregar, recibir, reunirse»: «como por
   ejemplo en Planfred (pero 10 veces mejor) y ligado … a todo el sistema de Office»). Aus den gelesenen Planköpfen, der
   Planliste, der letzten Ausgabe und dem Terminplan wird: was neu ist, was fehlt, was jemand ansehen sollte, der Text der
   Nachricht, die Planliste als Blatt und alles, was beim Ausgeben in die Register geschrieben wird. Was gelesen ist, gilt;
   gefragt wird nur bei Zweifeln. Ein Index wird nie erfunden. Ohne DOM und ohne Netz: window.TBA_AUSGABE, module.exports. */
(function(root){
'use strict';
const hol=(n,d)=>root[n]||(typeof require==='function'?require(d):null);
const PN=()=>hol('TBA_PLANNAME','./plan-dateiname.js'),PK=()=>hol('TBA_PLANKOPF','./plankopf-kern.js');
const s=v=>v===undefined||v===null?'':String(v),ISO=/^\d{4}-\d{2}-\d{2}$/;
const tag=i=>ISO.test(s(i).slice(0,10))?i.slice(8,10)+'.'+i.slice(5,7)+'.'+i.slice(0,4):'';
const plus=(i,n)=>{const x=new Date(i+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
const wahr=(n,ein,mehr)=>n+' '+(n===1?ein:mehr);
const zitat=t=>'«'+s(t)+'»';
// Nie «und 1 weitere»: Den einen nennt sie auch noch.
function aufzaehlen(l,hoechstens=6){const x=l.slice(0,l.length===hoechstens+1?l.length:hoechstens),m=l.length-x.length;if(m>0)x.push(m+' weitere');return x.length<2?x.join(''):x.slice(0,-1).join(', ')+' und '+x.at(-1)}
const endung=n=>(/\.([a-z0-9]{1,5})$/i.exec(s(n))||[])[1]?.toLowerCase()||'';
const AUSTAUSCH=new Set(['dwg','dxf','ifc','pln','pla','rvt','skp','3dm','stp','step']);
const WEG=new Set(['ersetzt','entfällt']);

/* ---------- Was ist die Datei? ---------- */
// plan: PDF mit Plannummer oder großes Blatt mit Plankopf; austausch: DWG, IFC …; unterlage: alles andere (Bericht, Liste, Bild).
function artDerDatei(name,kopf=null){
  if(AUSTAUSCH.has(endung(name)))return 'austausch';
  if(endung(name)!=='pdf')return 'unterlage';
  if(kopf?.nummer)return 'plan';
  return kopf&&/^A[0-3]$|mm$/.test(kopf.format)&&(kopf.woher?.massstab==='plankopf'||kopf.woher?.index==='plankopf')?'plan':'unterlage';
}
/* ---------- Letzter ausgegebener Stand je Plan ---------- */
// ausgaben: Zeilen aus office_ausgaben; pages: Pläne aus Pages (für Projekte, die vor dem Office begonnen haben). Neueste zuerst.
function letzteStaende(ausgaben=[],pages=[]){
  const aus=[];
  for(const a of ausgaben)if(a.status==='ausgegeben')for(const p of a.inhalt?.plaene||[])aus.push({zeile:p.zeile||null,nummer:s(p.nummer),titel:s(p.titel),index:s(p.index),datum:s(a.datum),datei_id:p.datei_id||null,quelle:'ausgabe',ausgabe:s(a.titel),an:(a.empfaenger||[]).map(e=>s(e.name))});
  for(const p of pages)for(const i of p.indizes||[])if(i.datum)aus.push({zeile:p.zeile||null,nummer:s(p.nummer),titel:s(p.titel),index:s(i.index),datum:s(i.datum).slice(0,10),datei_id:i.datei_id||null,quelle:'pages',ausgabe:s(i.stand),an:[]});
  return aus.sort((a,b)=>b.datum.localeCompare(a.datum)||PK().indexRang(b.index)-PK().indexRang(a.index));
}
const gleicherTitel=(a,b)=>!!s(a).trim()&&PN().titelSchluessel(a)===PN().titelSchluessel(b);
function vorherZu(plan,staende){
  const k=PK();
  return staende.find(v=>plan.zeile&&v.zeile===plan.zeile)||
    staende.find(v=>v.nummer&&plan.nummer&&k.gleicheNummer(v.nummer,plan.nummer)&&(!v.titel||!plan.titel||gleicherTitel(v.titel,plan.titel)))||
    staende.find(v=>gleicherTitel(v.titel,plan.titel))||
    staende.find(v=>v.nummer&&plan.nummer&&k.gleicheNummer(v.nummer,plan.nummer))||null;
}
/* Jeder Plan bekommt seine Zeile der Planliste, den letzten Stand und seine Lage. Was jemand von Hand gesetzt hat (eigen), bleibt.
   lage: neu · neuer_index · gleich · zurueck · ohne_index */
function zuordnen(plaene,{zeilen=[],nummerVon=()=>'',staende=[]}={}){
  const vergeben=new Set(),fertig=new Map(),dateiTitel=p=>s(PN().lesen(p.name).titel),variante=p=>/varian|\balternativ/.test(PN().titelSchluessel(dateiTitel(p)+' '+s(p.kopf?.titel)));
  // Tragen zwei Pläne dieselbe Nummer, gehört die Zeile dem mit vollständigem Plankopf, nicht der Variante.
  const reihe=[...plaene].sort((a,b)=>(a.eigen?.zeile?0:1)-(b.eigen?.zeile?0:1)||variante(a)-variante(b)||(a.kopf?.woher?.index==='plankopf'?0:1)-(b.kopf?.woher?.index==='plankopf'?0:1));
  for(const p of reihe){
    const g=p.kopf||{},e=p.eigen||{},n={...p};
    n.nummer=e.nummer??s(g.nummer);n.index=e.index??s(g.index);
    let z=zeilen.find(x=>x.id===e.zeile)||(n.nummer?PN().zeileZu({...PN().lesen(n.nummer),nummer:n.nummer},zeilen,nummerVon):null);
    if(!z&&g.titel)z=zeilen.find(x=>gleicherTitel(x.daten?.titel,g.titel))||null;
    const doppelt=!!z&&vergeben.has(z.id)||!z&&!!n.nummer&&[...fertig.values()].some(x=>x.nummer===n.nummer);
    if(z&&vergeben.has(z.id))z=null;
    if(z)vergeben.add(z.id);
    const d=z?.daten||{};
    n.zeile=z?.id||null;
    n.titel=e.titel??(s(d.titel).trim()||doppelt&&dateiTitel(p)||s(g.titel)||PN().titelAus(g)||s(p.name).replace(/\.[^.]+$/,''));
    n.massstab=s(g.massstab)||s(d.massstab);n.format=s(g.format)||s(d.format);n.datum=s(g.datum);n.gruppe=s(g.gruppe)||'sonstige';
    if(!n.nummer&&z)n.nummer=nummerVon(d);
    const v=vorherZu(n,staende),r=PK().indexRang(n.index),alt=v?PK().indexRang(v.index):-1;
    n.vorher=v;
    n.lage=r<0?'ohne_index':!v||alt<0?'neu':r>alt?'neuer_index':r===alt?'gleich':'zurueck';
    fertig.set(p,n);
  }
  return plaene.map(p=>fertig.get(p));
}
// Was zu einer Abgabe gehört, laut Aufgabenbibliothek: ihre Ergebnisse, auch die der internen Prüfung davor. code: «L3.A2.AUS».
// → [{code:'GRU',name:'Grundrisse',plan:'GR'}]; plan: die Planart, wenn das Ergebnis Pläne sind.
const PLANART_VON={GRU:'GR',SCH:'SC',ANS:'AN',LAG:'LP'};
// Die Planliste liegt immer bei; diese Ergebnisse sind das Paket selbst.
const PAKET=new Set(['PLI','PGF','ZWI','DOK']);
function umfang(bib,code){
  const karten=new Map(),lauf=o=>{if(Array.isArray(o))o.forEach(lauf);else if(o&&typeof o==='object'){if(typeof o.id==='string'&&Array.isArray(o.requires))karten.set(o.id.replace(/^L\d\./,''),o);Object.values(o).forEach(lauf)}};
  lauf(bib);
  const namen=new Map((bib?.results||[]).map(r=>[r.code,r.name])),aus=new Map(),gesehen=new Set();
  const hole=c=>{if(gesehen.has(c))return;gesehen.add(c);for(const q of karten.get(c)?.requires||[]){const k=s(q).split('.')[0];if(/^A\d$/.test(k)){hole(s(q));continue}if(!PAKET.has(k)&&!aus.has(k))aus.set(k,{code:k,name:s(namen.get(k)||k),plan:PLANART_VON[k]||''})}};
  hole(s(code).replace(/^L\d\./,''));
  return [...aus.values()];
}
// Pläne der Planliste, die im Paket fehlen: die zu dieser Abgabe gehören oder schon einmal ausgegeben sind. Ersetzte und
// entfallene zählen nicht. Ohne Umfang gelten Lagepläne, Grundrisse, Schnitte und Ansichten.
function fehlende(plaene,zeilen=[],{umfang:u=[],staende=[]}={}){
  const da=new Set(plaene.map(p=>p.zeile).filter(Boolean)),arten=new Set(u.map(x=>x.plan).filter(Boolean)),codes=u.map(x=>x.code),frueher=new Set(staende.map(v=>v.zeile).filter(Boolean));
  if(!u.length)for(const a of ['LP','GR','SC','AN'])arten.add(a);
  return zeilen.filter(z=>{const d=z.daten||{},c=/\(L\d\.([A-Z]{3})\.\d\)/.exec(s(d.titel))?.[1];return s(d.titel).trim()&&!WEG.has(d.status)&&!da.has(z.id)&&(frueher.has(z.id)||(c?codes.includes(c):arten.has(s(d.planart))))});
}
// Was früher ausgegeben ist und jetzt nicht im Paket liegt, gilt weiter: {titel,index,datum} je Zeile der Planliste.
function weiterGueltig(offen,staende=[]){return offen.map(z=>{const v=staende.find(x=>x.zeile===z.id);return v?{zeile:z.id,titel:s(z.daten?.titel),index:v.index,datum:v.datum}:null}).filter(Boolean)}
// Unterlagen, die zu dieser Abgabe gehören und noch nicht im Paket sind (Objektbeschreibung, Flächen …).
const worte=t=>PN().titelSchluessel(t).replace(/[^\p{L}\p{N}]+/gu,' ').split(' ').filter(w=>w.length>4);
const passtZu=(name,titel)=>{const n=worte(name),t=worte(titel).slice(0,2);return t.some(w=>n.some(x=>x.startsWith(w.slice(0,Math.max(6,w.length-3)))||w.startsWith(x.slice(0,Math.max(6,x.length-3)))))};
function unterlagenOffen(u=[],unterlagen=[]){return u.filter(x=>!x.plan&&!unterlagen.some(d=>passtZu(d.titel||d.name,x.name)))}

/* ---------- Was jemand ansehen sollte ---------- */
// → [{art,text,plaene:[id],knoepfe:[[wert,Text]]}], Wichtiges zuerst. Was in Ordnung ist, steht nicht da.
function pruefe(plaene,{heute='',lph='',titel='',projektnummer='',gelesen=true,fristen={},ag=true}={}){
  const out=[],nenn=p=>zitat(p.titel||p.name),wenn=(l,ein,mehr,extra={})=>{if(l.length)out.push({plaene:l.map(p=>p.id),text:l.length===1?ein(l[0]):mehr(l),...extra})};
  const zahlen=new Map();for(const p of plaene)if(p.nummer){const x=PN().lesen(p.nummer),n=x.nummer?[x.planart.replace('SN','SC'),x.geschoss.toUpperCase(),+x.lfd].join('|'):p.nummer;zahlen.set(n,[...(zahlen.get(n)||[]),p])}
  for(const l of zahlen.values())if(l.length>1)out.push({art:'doppelt',plaene:l.map(p=>p.id),text:aufzaehlen(l.map(nenn))+' tragen dieselbe Nummer: '+l[0].nummer+'.'});
  wenn(plaene.filter(p=>p.lage==='ohne_index'),p=>'Bei '+nenn(p)+' steht kein Index, weder im Plankopf noch im Dateinamen.',l=>'Bei '+wahr(l.length,'Plan','Plänen')+' steht kein Index: '+aufzaehlen(l.map(p=>p.titel),4)+'.',{art:'ohne_index'});
  for(const p of plaene)for(const w of p.kopf?.widerspruch||[])if(w.was==='index'&&p.eigen?.index===undefined)out.push({art:'widerspruch',plaene:[p.id],text:nenn(p)+': Im Plankopf steht '+w.plankopf+', im Dateinamen '+w.dateiname+'.',knoepfe:[['index:'+w.plankopf,w.plankopf],['index:'+w.dateiname,w.dateiname]]});
  wenn(plaene.filter(p=>p.index&&p.kopf?.woher?.index==='dateiname'&&p.kopf?.mitText&&p.eigen?.index===undefined),p=>nenn(p)+': Der Index '+p.index+' steht nur im Dateinamen, im Plankopf fehlt er.',l=>'Bei '+l.length+' Plänen steht der Index nur im Dateinamen, im Plankopf fehlt er: '+aufzaehlen(l.map(p=>p.titel),4)+'.',{art:'nur_dateiname'});
  wenn(plaene.filter(p=>p.lage==='zurueck'),p=>nenn(p)+' trägt '+p.index+'; ausgegeben ist schon '+p.vorher.index+' vom '+tag(p.vorher.datum)+'.',l=>l.length+' Pläne tragen einen älteren Index als die letzte Ausgabe: '+aufzaehlen(l.map(p=>p.titel+' ('+p.index+' statt '+p.vorher.index+')'),4)+'.',{art:'zurueck'});
  if(standAus(titel,lph)==='zur Ausführung')wenn(plaene.filter(vorabIndex),p=>nenn(p)+' trägt noch den Index eines Vorabzugs ('+p.index+'); in der Planliste steht er deshalb als «Vorabzug», nicht «zur Ausführung».',l=>l.length+' Pläne tragen noch den Index eines Vorabzugs und stehen in der Planliste deshalb nicht auf «zur Ausführung»: '+aufzaehlen(l.map(p=>p.titel+' ('+p.index+')'),4)+'.',{art:'vorabzug'});
  // Der teuerste Fehler: der Plan ist anders, der Index gleich. Zwei verschiedene Pläne mit demselben Namen.
  wenn(plaene.filter(p=>p.lage==='gleich'&&p.vergleich?.anders),p=>nenn(p)+' hat sich seit dem '+tag(p.vorher.datum)+' geändert, trägt aber weiter den Index '+p.index+'.',l=>l.length+' Pläne haben sich geändert und tragen noch den alten Index: '+aufzaehlen(l.map(p=>p.titel+' ('+p.index+')'),4)+'.',{art:'gleicher_index'});
  wenn(plaene.filter(p=>p.lage==='neuer_index'&&p.vergleich&&!p.vergleich.anders),p=>nenn(p)+' hat den neuen Index '+p.index+'; eine Änderung in der Zeichnung ist nicht zu finden.',l=>l.length+' Pläne haben einen neuen Index, aber keine Änderung in der Zeichnung: '+aufzaehlen(l.map(p=>p.titel),4)+'.',{art:'ohne_aenderung'});
  wenn(plaene.filter(p=>p.kopf?.projekt&&projektnummer&&/^\d+$/.test(p.kopf.projekt)&&p.kopf.projekt!==s(projektnummer)),p=>nenn(p)+' gehört laut Plankopf zum Projekt '+p.kopf.projekt+'.',l=>l.length+' Pläne gehören laut Plankopf zu einem anderen Projekt: '+aufzaehlen(l.map(p=>p.titel+' ('+p.kopf.projekt+')'),4)+'.',{art:'projekt'});
  const lphs=plaene.filter(p=>p.kopf?.lph&&lph&&p.kopf.lph!==s(lph));
  if(lphs.length&&lphs.length<plaene.length)wenn(lphs,p=>nenn(p)+': Im Plankopf steht LPH '+p.kopf.lph+', die anderen Pläne sind LPH '+lph+'.',l=>'Im Plankopf von '+l.length+' Plänen steht eine andere Leistungsphase als LPH '+lph+': '+aufzaehlen(l.map(p=>p.titel),4)+'.',{art:'lph'});
  // Ein Datum, das weit vor den anderen liegt, ist meist stehen geblieben.
  const daten=plaene.map(p=>p.datum).filter(Boolean).sort(),mitte=daten[Math.floor(daten.length/2)];
  wenn(plaene.filter(p=>p.datum&&(mitte&&p.datum<plus(mitte,-90)||heute&&p.datum>plus(heute,1)||p.vorher&&p.lage==='neuer_index'&&p.datum<p.vorher.datum)),p=>nenn(p)+': Im Plankopf steht der '+tag(p.datum)+'.',l=>'Bei '+l.length+' Plänen passt das Datum im Plankopf nicht: '+aufzaehlen(l.map(p=>p.titel+' ('+tag(p.datum)+')'),4)+'.',{art:'datum'});
  const pl=new Map();for(const p of plaene)for(const t of p.kopf?.platzhalter||[])pl.set(t,[...(pl.get(t)||[]),p]);
  for(const [t,l] of pl)out.push({art:'platzhalter',plaene:l.map(p=>p.id),text:'Im Plankopf '+(l.length===plaene.length&&l.length>1?'aller Pläne':l.length===1?'von '+nenn(l[0]):'von '+l.length+' Plänen')+' steht noch «'+t+'».'});
  wenn(plaene.filter(p=>gelesen&&p.kopf&&!p.kopf.mitText),p=>nenn(p)+' hat keinen lesbaren Text (ein Scan oder in Kurven umgewandelt); Nummer und Index bitte selbst ansehen.',l=>l.length+' Pläne haben keinen lesbaren Text; Nummer und Index bitte selbst ansehen: '+aufzaehlen(l.map(p=>p.titel),4)+'.',{art:'kein_text'});
  if(fristen.knapp&&ag&&plaene.length)out.push({art:'frist',plaene:[],text:'Im Terminplan endet die Prüfzeit des Auftraggebers am '+tag(fristen.knapp.datum)+'. Das ist zu knapp; die Nachricht nennt deshalb keine Frist.'});
  return out;
}

/* ---------- Termine: bis wann eine Antwort ---------- */
// Nach der Ausgabe: die Prüfzeit des Auftraggebers, der Zieltermin der Fachbeiträge, die Rückfragen der Fachplaner.
function fristen(tasks=[],datum='',jetzt=''){
  if(!ISO.test(datum))return {};
  const t=tasks.filter(x=>x&&ISO.test(s(x.start).slice(0,10))&&s(x.start)>=datum&&s(x.start)<=plus(datum,120)&&x.status!=='Abgeschlossen').sort((a,b)=>s(a.start).localeCompare(s(b.start)));
  const AG=/auftraggeber|bauherr/i,FP=/fachplan|\b(twp|hls|elt|bph|brs|fra)\b/i,aus={};
  const ag=t.find(x=>x.type!=='milestone'&&s(x.start)<=plus(datum,21)&&(AG.test(s(x.owner))||AG.test(s(x.name)))&&!/\barc\b|büro/i.test(s(x.owner))&&/prüf|rückmeld|stellungnahme|freigab/i.test(s(x.name)));
  // Ging die Ausgabe später hinaus als geplant, ist der geplante Tag keine Frist mehr: dann steht keiner in der Nachricht.
  if(ag)aus[s(ag.end).slice(0,10)>=plus(jetzt||datum,2)?'auftraggeber':'knapp']={datum:s(ag.end).slice(0,10),name:s(ag.name)};
  const be=t.find(x=>x.type==='milestone'&&/fachplanungsbeitr|fachbeitr|beiträge der .*fachplan/i.test(s(x.name)));
  if(be&&s(be.start).slice(0,10)>=plus(jetzt||datum,2))aus.beitrag={datum:s(be.start).slice(0,10),name:s(be.name)};
  const rf=t.find(x=>x.type!=='milestone'&&s(x.start)<=plus(datum,21)&&FP.test(s(x.owner)+' '+s(x.name))&&/rückfrag/i.test(s(x.name)));
  if(rf&&s(rf.end).slice(0,10)>=plus(jetzt||datum,2))aus.rueckfragen={datum:s(rf.end).slice(0,10),name:s(rf.name)};
  return aus;
}

/* ---------- Empfänger ---------- */
const DISZIPLIN={VER:'Vermessung',BGR:'Baugrund',TWP:'Tragwerk',HLS:'Haustechnik',ELT:'Elektro',BPH:'Bauphysik',BRS:'Brandschutz',FRA:'Freianlagen'};
// Wen das Office kennt: den Auftraggeber aus den Angaben, die Fachplaner aus dem Fachplanerbedarf oder den Angaben, frühere Empfänger.
// Erst steht nur das Fach fest («Tragwerk»), später das Büro: Es sind dieselben Leute, solange das Fach nur eines hat.
const nurFach=e=>!!e?.disziplin&&(e.name===DISZIPLIN[e.disziplin]||e.name===e.disziplin);
function nameJetzt(leute){const m=new Map();for(const e of leute)if(e?.disziplin&&!nurFach(e))m.set(e.disziplin,(m.get(e.disziplin)||new Set()).add(e.name));return e=>nurFach(e)&&m.get(e.disziplin)?.size===1?[...m.get(e.disziplin)][0]:e.name}
function kreis({angaben={},bedarf=[],verteiler=[],ausgaben=[]}={}){
  const aus=[],da=n=>aus.some(e=>e.name.toLowerCase()===s(n).trim().toLowerCase()),neu=e=>{if(s(e.name).trim()&&!da(e.name))aus.push({buero:'',disziplin:'',...e,name:s(e.name).trim()})};
  const a=angaben.auftraggeber?.wert,w=angaben.entscheidung?.wert;
  neu({name:s(a?.name).trim()||(s(w?.wer).trim()&&!/auftraggeber/i.test(w.wer)?w.wer:'Auftraggeber'),rolle:'auftraggeber'});
  for(const z of bedarf){const d=z.daten||z,k=s(d.kuerzel).trim().toUpperCase();if(!/^(ja|angefragt)$/.test(s(d.beauftragt)))continue;neu({name:s(d.buero).trim()||DISZIPLIN[k]||s(d.disziplin).trim()||k,rolle:'fachplaner',disziplin:k,buero:s(d.buero).trim(),beauftragt:d.beauftragt==='ja'})}
  for(const [k,v] of Object.entries(angaben.fachplaner?.wert||{}))if(/^(beauftragt|angefragt)$/.test(v)&&!aus.some(e=>e.disziplin===k))neu({name:DISZIPLIN[k]||k,rolle:'fachplaner',disziplin:k,beauftragt:v==='beauftragt'});
  // Der Verteiler ergänzt Namen und Büros. Seine Zeilen aus der Bürovorlage («Tragwerksplanung (TWP)», «Auftraggeber», «Intern (Ablage)»)
  // sind Rollen, keine Leute: Wer schon da ist, steht nicht zweimal da, und ohne Büro kommt niemand dazu.
  for(const z of verteiler){
    const d=z.daten||z,e=s(d.empfaenger).trim(),b=s(d.buero).trim(),k=(/\(([A-ZÄÖÜ]{3})\)\s*$/.exec(e)||/^([A-ZÄÖÜ]{3})$/.exec(e)||[])[1]||Object.keys(DISZIPLIN).find(q=>DISZIPLIN[q].toLowerCase()===e.toLowerCase())||'',vorlage=!!k||/^(auftraggeber\S*|bauherr\S*|behörde\S*|intern)(\s*\(.*\))?$/i.test(e);if(!e||/^intern\b/i.test(e))continue;
    if(k){const x=aus.find(q=>q.disziplin===k);if(x){if(b&&!x.buero){x.buero=b;if(x.name===(DISZIPLIN[k]||k))x.name=b}}else if(b)neu({name:b,rolle:'fachplaner',disziplin:k,buero:b});continue}
    if(vorlage&&!b)continue;const rolle=/auftraggeber|bauherr/i.test(e+' '+b)?'auftraggeber':/behörde|bauamt|gemeinde/i.test(e+' '+b)?'behoerde':'fachplaner';
    if(vorlage){const ag=rolle==='auftraggeber'&&aus.find(q=>q.rolle==='auftraggeber');if(ag){if(ag.name==='Auftraggeber')ag.name=b;else neu({name:b,rolle});continue}neu({name:b,rolle});continue}
    neu({name:e,rolle,buero:b});
  }
  for(const x of ausgaben)for(const e of x.empfaenger||[])if(!(nurFach(e)&&aus.some(q=>q.disziplin===e.disziplin)))neu(e);
  return aus;
}
// Wen die Ausgabe laut Liste erreichen soll («alle Fachplaner», «Auftraggeber»)
function gemeint(text,leute){
  const t=s(text).toLowerCase(),alle=/fachplan/.test(t),ag=/auftraggeber|bauherr/.test(t);
  return leute.filter(e=>e.rolle==='auftraggeber'&&ag||e.rolle==='fachplaner'&&alle&&(e.beauftragt!==false||/angefragt/.test(t)));
}

/* ---------- Titel und Nachricht ---------- */
// «Planpaket Arbeitsstand 01 an den Auftraggeber» → «Arbeitsstand 01»
// «Koordinierte Ausführungsplanung zur Ausgabe bereit» → «Koordinierte Ausführungsplanung»
const kurzTitel=t=>s(t).replace(/^M\d{2}[A-Z]?\s*·\s*/,'').replace(/^Planpaket\s*·?\s*/i,'').replace(/^\S*besprechung\s*·\s*/i,'').replace(/\s+mit\s+\S+\s+vergleichen$/i,'').replace(/^(Fortgeschrieben|Integriert|Vorläufig|Koordiniert)en\s/,'$1er ')
  .replace(/\s+(an|beim|mit)\s+((den|die|das|dem|alle\w*|beauftragte\w*|angefragte\w*|und)\s+)*(auftraggeber|bauherr\w*|fachplan\w*|firmen|unternehmen|twp\S*).*$/i,'').replace(/\s*(übermittelt|versandt|übergeben|vorlegen|bereitstellen|geklärt|geschlossen|abgeschlossen|prüffähig|bestätigt|zur ausgabe bereit)(?=\s|$).*$/i,'').replace(/\s+und\s+Übergabe\s.*$/i,'').trim()||s(t).trim();
const GENUS=[[/(beschreibung|aufstellung|ermittlung|übersicht|matrix)(\s.*)?$/i,'die'],[/(stand|vorabzug|entwurf|vorschlag|bericht|plan|nachweis)(\s\d+|\s[ivx]+)?$/i,'der'],[/(paket|konzept|protokoll|gutachten|modell)(\s\d+)?$/i,'das'],[/(unterlagen|grundlagen|pläne|varianten|details|muster|läufe|punkte|ergebnisse)(\s\(.*\)|\sLPH \d)?$/i,'die+'],[/(vorlage|berechnung|dokumentation|planung|studie|präsentation|liste|schätzung|mappe|lieferung)(\s.*)?$/i,'die']];
// Das Geschlecht steckt im Hauptwort vor «für», «zum» …; Eigenschaftswörter richten sich danach («die vorläufigen Planungsgrundlagen»).
const genus=t=>GENUS.find(([r])=>r.test(s(t).split(/\s+(?:für|zum|zur|zu|an|von|vom|der|des)\s/)[0]))?.[1]||'';
const gebeugt=(t,g)=>t.replace(/^(\p{Lu}[\p{Ll}]+(?:ig|iert|ieben|isch|lich))(?:e[rsn]?)\s/u,(m,a)=>a.toLowerCase()+(g==='die+'?'en ':'e '));
const mitArtikel=t=>{const g=genus(t);return g?g.replace('+','')+' '+gebeugt(t,g):zitat(t)};
function genannt(t){if(/lauf \d+$/i.test(t))return 'sind die Unterlagen zum '+t;const g=genus(t);return g?(g==='die+'?'sind die ':'ist '+g+' ')+gebeugt(t,g):'ist '+zitat(t)}
// Phase in Worten, wie sie der Auftraggeber kennt: «Ergebnisse LPH 3» sind die Ergebnisse der Entwurfsplanung.
const PHASE={LPH2:'Vorplanung',LPH3:'Entwurfsplanung',LPH4:'Genehmigungsplanung',LPH5:'Ausführungsplanung'};
const inWorten=t=>s(t).replace(/\b(für )?LPH (\d)\b/g,(m,f,n)=>PHASE['LPH'+n]?(f?'für die ':'der ')+PHASE['LPH'+n]:m);
function anrede(leute){const n=leute.length===1?s(leute[0].ansprechpartner||leute[0].name).trim():'';return /^(Herr|Frau|Familie)\s/.test(n)?'Guten Tag '+n+',':'Guten Tag,'}
const mitIndex=p=>p.titel+(p.index?' ('+p.index+')':'');
/* a: {titel,datum,phase,plaene,unterlagen,fehlt,empfaenger,fristen,pages:{bauherr,fachplanung,link},terminplan,keineFreigabe,projekt,absender,entscheidungen}
   → {betreff,text}. Sätze, wie man sie an einen Menschen schreibt; nur, was stimmt. */
function nachricht(a){
  const an=a.empfaenger||[],fp=an.length>0&&an.every(e=>e.rolle==='fachplaner'||e.rolle==='firma'),kurz=inWorten(kurzTitel(a.titel))||'Unterlagen',pl=a.plaene||[],un=a.unterlagen||[],alt=pl.filter(p=>p.vorher).map(p=>p.vorher.datum).sort().at(-1)||'';
  const formate=[...new Set(pl.flatMap(p=>(p.austausch||[]).map(x=>endung(x.name).toUpperCase())))].filter(Boolean),teile=[];
  if(pl.length)teile.push(wahr(pl.length,'Plan','Pläne')+(formate.length?' als '+aufzaehlen(['PDF',...formate]):''),'die Planliste');
  for(const u of un.slice(0,4))teile.push(mitArtikel(s(u.titel||u.name).replace(/\.[^.]+$/,'').replace(/_/g,' ')));
  if(un.length>4)teile.push((un.length-4)+' weitere Unterlagen');
  const z=[anrede(an),''];
  z.push('hier '+genannt(kurz)+(a.projekt?(/\sfür\s/i.test(kurz)?' zu ':' für ')+zitat(a.projekt):'')+(fp&&!/grundlage/i.test(kurz)?' als Grundlage für Ihre Arbeit':'')+(teile.length?': '+aufzaehlen(teile,9):'')+', Stand '+tag(a.datum)+'.'+(fp&&alt?' Bitte arbeiten Sie ab jetzt damit; die Pläne vom '+tag(alt)+' sind überholt.':''));
  const gea=pl.filter(p=>p.lage==='neuer_index'||p.lage==='gleich'&&p.vergleich?.anders),mit=gea.filter(p=>s(p.aenderung).trim()),ohne=gea.filter(p=>!s(p.aenderung).trim()),erst=alt?pl.filter(p=>!p.vorher):[];
  if(mit.length){z.push('','Neu gegenüber dem '+tag(alt)+':');for(const p of mit)z.push('– '+mitIndex(p)+': '+s(p.aenderung).trim().replace(/\.$/,''))}
  if(ohne.length)z.push(...(mit.length?[]:['']),(mit.length?'Ebenfalls':'Seit dem '+tag(alt))+' fortgeschrieben: '+aufzaehlen(ohne.map(mitIndex),12)+'.');
  if(erst.length)z.push(...(mit.length||ohne.length?[]:['']),'Erstmals dabei: '+aufzaehlen(erst.map(mitIndex),12)+'.');
  const gilt=a.gueltig||[];if(gilt.length)z.push(...(mit.length||ohne.length||erst.length?[]:['']),'Weiter gültig: '+aufzaehlen(gilt.map(mitIndex),12)+'.');
  const fehlt=(a.fehlt||[]).map(f=>s(f.titel||f.daten?.titel)).filter(Boolean);
  // Fehlt mehr als eine Handvoll, sagt die Planliste, welche: Dort steht bei jedem «folgt».
  if(fehlt.length)z.push('',fehlt.length>5?'Es folgen noch '+fehlt.length+' Pläne.':'Noch nicht dabei: '+aufzaehlen(fehlt)+'. '+(fehlt.length===1?'Dieser Plan folgt.':'Diese Pläne folgen.'));
  const en=(a.entscheidungen||[]).slice(0,5);
  if(en.length&&!fp){z.push('','Dazu brauchen wir Ihre Entscheidung:');for(const e of en)z.push('– '+s(e.thema)+(e.bis?' bis '+tag(e.bis):''))}
  const f=a.fristen||{},b=[];
  if(fp){if(f.rueckfragen)b.push('Rückfragen bitte bis zum '+tag(f.rueckfragen.datum)+'.');if(f.beitrag)b.push('Ihren Beitrag zu diesem Stand brauchen wir bis zum '+tag(f.beitrag.datum)+'.')}
  else if(f.auftraggeber)b.push('Bitte geben Sie uns Ihre Rückmeldung bis zum '+tag(f.auftraggeber.datum)+'.');
  if(a.keineFreigabe&&!fp&&f.auftraggeber)b.push('Ihre Rückmeldung ist noch keine Freigabe der '+(PHASE[a.phase]||'Planung')+'.');
  if(b.length)z.push('',b.join(' '));
  const pg=a.pages||{},zeigt=fp?pg.fachplanung:pg.bauherr,c=[];
  if(zeigt&&pg.link)c.push('Alles steht auch auf Ihrer Projektseite: '+pg.link);
  if(a.terminplan)c.push('Der aktuelle Terminplan liegt bei.');
  if(c.length)z.push('',c.join('\n'));
  z.push('','Mit freundlichen Grüßen',s(a.absender),'Titus Bernhard Architekten');
  return {betreff:[a.projekt,kurz,'Stand '+tag(a.datum)].filter(Boolean).join(' · '),text:z.join('\n')};
}

/* ---------- Prüfpunkte der Karte, die das Office belegen kann ---------- */
/* karte: {id,titel,checklist:[{id,text,done}]}; a wie bei nachricht, dazu geprueft: Hinweise, die offen blieben, text: die Nachricht.
   → [{karte,id,done,beleg}]. done nur, wenn der ganze Satz belegt ist; sonst steht der Beleg dabei, der Haken bleibt beim Menschen. */
function belege(karte,a){
  const out=[],pl=a.plaene||[],fehlt=a.fehlt||[],text=s(a.text),wer=aufzaehlen((a.empfaenger||[]).map(e=>s(e.name)),6),am=tag(a.datum),b=(p,done,beleg)=>out.push({karte:karte.id,id:p.id,done,beleg:beleg.slice(0,400)});
  const mitIx=pl.filter(p=>p.index).length,leer=!pl.length,dran=(a.zeilen||[]).filter(z=>s(z.daten?.titel).trim()&&!WEG.has(z.daten.status)).length,im=pl.filter(p=>p.zeile).length;
  for(const p of karte.checklist||[]){
    const t=s(p.text);
    if(/versand|versandt|übergabe dokumentiert|übergeben; verteiler/i.test(t)&&/dokumentiert/i.test(t)){
      const rest=t.replace(/versand an alle fachplaner/i,'Versand').split(/[;:]/).slice(1).join(';'),mehr=/bestätigt|vereinbart/i.test(rest),alleFp=/alle fachplaner/i.test(t),kennt=(a.kreis||[]).filter(e=>e.rolle==='fachplaner'&&e.beauftragt!==false),fehlen=alleFp?kennt.filter(e=>!(a.empfaenger||[]).some(x=>x.name===e.name)):[];
      b(p,!mehr&&!fehlen.length&&(leer||mitIx===pl.length),'Ausgegeben am '+am+' an '+(wer||'niemanden')+(leer?'':', '+wahr(pl.length,'Plan','Pläne')+' mit Index')+'; in «Ausgaben»'+(leer?'':' und in der Planliste')+' eingetragen.'+(fehlen.length?' Nicht dabei: '+aufzaehlen(fehlen.map(e=>e.name))+'.':''));
    }else if(/lieferumfang gegen die planliste|paket vollständig|planmappe vollständig/i.test(t)&&!leer)
      b(p,false,fehlt.length?wahr(pl.length,'Plan','Pläne')+' im Paket; aus der Planliste fehlen '+aufzaehlen(fehlt.map(f=>s(f.titel||f.daten?.titel)),5)+'.':(im<dran?wahr(pl.length,'Plan','Pläne')+' im Paket, in der Planliste stehen '+dran:'Alle '+pl.length+' Pläne der Planliste sind im Paket')+((a.unterlagen||[]).length?', dazu '+aufzaehlen(a.unterlagen.map(u=>s(u.titel||u.name)),4):'')+'.');
    else if(/index auf allen/i.test(t)&&!leer){const vor=pl.filter(x=>x.kopf?.vorlaeufig).length,ix=pl.filter(x=>x.kopf?.woher?.index==='plankopf').length;b(p,ix===pl.length&&vor===pl.length,'Im Plankopf gelesen: Index auf '+ix+' von '+pl.length+' Plänen, Kennzeichnung als Vorabzug oder Arbeitsstand auf '+vor+'.')}
    else if(/nicht die freigabe/i.test(t)){if(/keine freigabe/i.test(text))b(p,true,'Steht in der Nachricht vom '+am+'.')}
    else if(/pages/i.test(t)&&/freigegeben|planstand/i.test(t)){if(a.pages?.bauherr)b(p,/unterlagen in pages/i.test(t),'In Pages seit dem '+am+' für die Bauherrschaft.')}
    else if(/prüffrist|liefertermin/i.test(t)&&/anschreiben genannt/i.test(t)){const f=a.fristen||{},d=[f.auftraggeber,f.beitrag].filter(Boolean).map(x=>tag(x.datum)).filter(x=>text.includes(x));if(d.length)b(p,false,'In der Nachricht genannt: '+aufzaehlen(d)+'.')}
    else if(/beigefügt/i.test(t)&&/terminplan/i.test(t)){if(a.terminplan)b(p,false,'Terminplan vom '+am+' lag bei.')}
    else if(/index je plan/i.test(t)&&!leer)b(p,false,'Index je Plan am '+am+' festgehalten'+(a.pages?.bauherr?', als Planstand in Pages':'')+'.');
    else if(/ausgabe an auftraggeber und fachplaner mit der planliste/i.test(t)&&!leer){const r=new Set((a.empfaenger||[]).map(e=>e.rolle));b(p,r.has('auftraggeber')&&r.has('fachplaner'),'Ausgegeben am '+am+' mit Planliste an '+wer+'.')}
    else if(/abweichungen|änderungen|annahmen|vorbehalte/i.test(t)&&/anschreiben|erläutert/i.test(t)){if(/neu gegenüber/i.test(text))b(p,false,'Änderungen je Plan stehen in der Nachricht vom '+am+'.')}
  }
  return out;
}

/* ---------- Was beim Ausgeben in die Register kommt ---------- */
function formateVon(plaene,unterlagen=[]){const e=new Set([...plaene,...unterlagen].flatMap(p=>[endung(p.name),...(p.austausch||[]).map(x=>endung(x.name))])),d=e.has('dwg')||e.has('dxf'),i=e.has('ifc');return d&&i?'PDF + DWG + IFC':d?'PDF + DWG':i?'PDF + IFC':'PDF'}
/* Welchen Stand die Planliste danach nennt, in den Worten der Phase (STATUS_PLAN_LPH in projektdokumente-kern.js). Leer: Der Titel der Ausgabe sagt
   darüber nichts, dann bleibt der Stand, wie er ist. */
const STAND_AUS={
  2:t=>/zwischen(präsentation|stand)/i.test(t)?'Zwischenstand':/vorentwurf|schlusspräsentation/i.test(t)?'Vorentwurf':'',
  3:t=>/arbeitsstand 0?1\b/i.test(t)?'Arbeitsstand 01':/(stand|vorabzug) 0?2\b/i.test(t)?'Stand 02':/abschluss|entwurfsdokumentation|endstand|schlussübergabe/i.test(t)?'Endstand LPH 3':'',
  4:t=>/abstimm/i.test(t)?'zur Abstimmung':/bauantrag|eingabeplan|genehmigungsplanung/i.test(t)?'eingereicht':'',
  5:t=>/vorabzug/i.test(t)?'Vorabzug':/arbeitsstand|planlauf 0?\d|detailpaket|abstimm|(^|[^a-zäöü])prüf(ung|stand|paket)/i.test(t)?'zur Abstimmung':/ausführungs(planung|stand|pläne)|zur ausführung|fortschreibung/i.test(t)?'zur Ausführung':''
};
const standAus=(t,lph='3')=>{const n=Number(lph)||3;return STAND_AUS[n<=2?2:n>=5?5:n](s(t))};
// Ein Plan mit dem Index eines Vorabzugs (VA01) ist nie «zur Ausführung», wie auch immer die Ausgabe heißt.
const vorabIndex=p=>/^VA/i.test(s(p.index));
const artAus=plaene=>!plaene.length?'unterlagen':plaene.some(p=>/^VA/i.test(p.index))?'vorabzug':plaene.some(p=>p.index)?'freigabe':'praesentation';
/* a: {id,titel,datum,art,phase,lph (die der Planliste),plaene,unterlagen,empfaenger,versandweg,ausgabeNr,zeileAusgabe,pages,termin:{plan,vorgang}|null,punkte}
   nummerVon: rechnet die Plannummer einer Zeile. → die Aufträge für office_ausgabe_ausgeben. */
function register(a,{nummerVon=()=>'',zeilen=[],aenderungen=[]}={}){
  void aenderungen;
  const pl=a.plaene||[],un=a.unterlagen||[],n=Number(a.ausgabeNr)||0,sp=n>=1&&n<=10?'a'+n:'',jeder=standAus(a.titel,a.lph||s(a.phase).slice(3));
  const inhalt=[...pl.map(p=>[p.nummer||p.titel,p.index&&'('+p.index+')'].filter(Boolean).join(' ')),...(pl.length?['Planliste']:[]),...un.map(u=>s(u.titel||u.name))].join(', ');
  const zeile={datum:a.datum,anlass:s(a.titel),empfaenger:(a.empfaenger||[]).map(e=>s(e.name)).join(', '),formate:formateVon(pl,un),inhalt:inhalt.slice(0,3000),versandweg:s(a.versandweg),nachweis:'Ausgabe vom '+tag(a.datum)+' (Austausch)'};
  const planliste=pl.map(p=>{
    const stand=jeder==='zur Ausführung'&&vorabIndex(p)?'Vorabzug':jeder,g=PN().lesen(p.nummer),alt=zeilen.find(z=>z.id===p.zeile)?.daten||{},d={index:s(p.index),indexdatum:p.datum||a.datum,aenderung:s(p.aenderung).slice(0,1000)};
    if(stand)d.status=stand;if(sp&&p.index)d[sp]=s(p.index);
    if(!s(alt.massstab)&&p.massstab)d.massstab=p.massstab;if(!s(alt.format)&&/^A[0-4]$/.test(p.format))d.format=p.format;
    if(p.zeile)return {zeile:p.zeile,daten:d};
    const neu={planart:g.planart==='SN'?'SC':g.planart||'SO',geschoss:/^x+$/i.test(g.geschoss)?'–':g.geschoss||'–',lfd:s(g.lfd).replace(/^0+(?=\d)/,''),titel:p.titel,massstab:p.massstab,format:/^A[0-4]$/.test(p.format)?p.format:'Sonderformat',zustaendig:'',status:stand||'in Bearbeitung',...d};
    if(p.nummer&&nummerVon(neu)!==p.nummer)neu.plannummer=p.nummer;
    return {neu:true,daten:neu};
  });
  const pg=a.pages&&(a.pages.bauherr||a.pages.fachplanung)&&pl.length?{titel:kurzTitel(a.titel)||s(a.titel),art:artAus(pl)==='unterlagen'?'praesentation':artAus(pl),datum:a.datum,phase:s(a.phaseText),fuer_bauherr:!!a.pages.bauherr,fuer_fachplanung:!!a.pages.fachplanung,
    plaene:pl.map(p=>({zeile:p.zeile||null,nummer:s(p.nummer),titel:s(p.titel),gruppe:s(p.gruppe)||'sonstige',massstab:s(p.massstab),index:s(p.index),datei_id:p.datei_id||null,vorschau_pfad:p.vorschau_pfad||null,aenderung:s(p.aenderung).slice(0,1000)}))}:null;
  return {datum:a.datum,zeile:a.zeileAusgabe||null,ausgabe:zeile,planliste,pages:pg,termin:a.termin||null,punkte:a.punkte||[]};
}

/* ---------- Die Planliste als Blatt ---------- */
const GRUPPE={LP:'Lagepläne',GR:'Grundrisse',SC:'Schnitte',SN:'Schnitte',AN:'Ansichten',DT:'Details',TH:'Themenpläne',SO:'Weitere'};
function planlisteBlatt({plaene=[],zeilen=[],nummerVon=()=>'',titel='',datum='',projekt=''}){
  const je=new Map(plaene.filter(p=>p.zeile).map(p=>[p.zeile,p])),reihen=[];
  const nimm=(art,z)=>reihen.push({art,z});
  for(const z of zeilen){const d=z.daten||{};if(!s(d.titel).trim()||WEG.has(d.status))continue;const p=je.get(z.id);
    nimm(d.planart||'SO',p?{z:[p.nummer||nummerVon(d),p.titel,p.massstab,p.format,p.index,tag(p.datum||datum),s(p.aenderung)]}:{z:[nummerVon(d),s(d.titel),s(d.massstab),s(d.format),s(d.index)||'folgt',s(d.index)?tag(d.indexdatum):'',''],leise:true})}
  for(const p of plaene)if(!p.zeile)nimm(PN().lesen(p.nummer).planart||'SO',{z:[p.nummer,p.titel,p.massstab,p.format,p.index,tag(p.datum||datum),s(p.aenderung)]});
  const out=[];for(const g of [...new Set(['LP','GR','SC','AN','DT','TH','SO',...reihen.map(r=>r.art)])]){const l=reihen.filter(r=>(r.art==='SN'?'SC':r.art)===g);if(l.length)out.push({gruppe:GRUPPE[g]||g},...l.map(r=>r.z))}
  return {titel:'Planliste',stand:tag(datum),buero:'Titus Bernhard Architekten',projekt,zusatz:s(titel),
    spalten:[{kopf:'Plannummer',breite:18,fett:true},{kopf:'Plantitel',breite:28},{kopf:'Maßstab',breite:8},{kopf:'Format',breite:7},{kopf:'Index',breite:7,fett:true},{kopf:'Datum',breite:10},{kopf:'Änderung zum letzten Index',breite:36}],zeilen:out};
}

/* ---------- Wer hat welchen Stand? ---------- */
// → {leute:[{name,rolle,plaene:[{nummer,titel,index,datum,gueltig,ueberholt}],ueberholt}], gueltig:Map}. Aus dem, was wirklich ausgegeben ist.
function werHatWas(ausgaben=[],kreis=[]){
  const aus=[...ausgaben].filter(a=>a.status==='ausgegeben').sort((a,b)=>s(a.datum).localeCompare(s(b.datum))||s(a.ausgegeben_am).localeCompare(s(b.ausgegeben_am))),gueltig=new Map(),leute=new Map(),heisst=nameJetzt([...aus.flatMap(a=>a.empfaenger||[]),...kreis]);
  const key=p=>{const g=PN().lesen(p.nummer);return g.nummer?[g.planart.replace('SN','SC'),/^x+$/i.test(g.geschoss)?'':g.geschoss.toUpperCase(),+g.lfd,/varian/i.test(PN().titelSchluessel(p.titel))?PN().titelSchluessel(p.titel):''].join('|'):PN().titelSchluessel(p.titel)};
  for(const a of aus)for(const p of a.inhalt?.plaene||[]){
    const k=key(p);gueltig.set(k,{nummer:s(p.nummer),titel:s(p.titel),index:s(p.index),datum:s(a.datum)});
    for(const e of a.empfaenger||[]){const n=heisst(e);if(!leute.has(n))leute.set(n,{name:n,rolle:e.rolle||'',disziplin:e.disziplin||'',hat:new Map()});leute.get(n).hat.set(k,{nummer:s(p.nummer),titel:s(p.titel),index:s(p.index),datum:s(a.datum)})}
  }
  return {gueltig,leute:[...leute.values()].map(l=>{const p=[...l.hat].map(([k,x])=>{const g=gueltig.get(k);return {...x,gueltig:g.index,ueberholt:g.index!==x.index||g.datum>x.datum&&g.index!==x.index}}).sort((a,b)=>a.nummer.localeCompare(b.nummer,'de',{numeric:true}));return {name:l.name,rolle:l.rolle,disziplin:l.disziplin,plaene:p,ueberholt:p.filter(x=>x.ueberholt).length}}).sort((a,b)=>b.ueberholt-a.ueberholt||a.name.localeCompare(b.name,'de'))};
}
const api={artDerDatei,letzteStaende,vorherZu,zuordnen,umfang,fehlende,weiterGueltig,unterlagenOffen,passtZu,pruefe,fristen,kreis,gemeint,kurzTitel,nachricht,belege,register,planlisteBlatt,werHatWas,formateVon,artAus,aufzaehlen,tag,endung,DISZIPLIN};
root.TBA_AUSGABE=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
