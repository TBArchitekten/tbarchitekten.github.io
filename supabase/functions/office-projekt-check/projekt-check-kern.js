/* TBA Office · Projekt-Check (22.12.2026, Claude; Edgar Martínez: «El Office no te pide llenar listas. Te hace tres preguntas,
   las que más pesan», und die Hinweise folgen dem Terminplan). Vergleicht, was geplant ist, was notiert ist und was geschah,
   nach festen Regeln, ohne KI, und gibt Fragen, Hinweise und Termine für «Braucht Sie» zurück: je Anlass eine, nach Gewicht
   geordnet. Nie eine Aussage über eine Person. Ohne DOM und ohne Netz; dieselbe Datei läuft im Browser (window.TBA_PROJEKT_CHECK),
   nachts in office-projekt-check und in den Tests. */
(function(root){
'use strict';
const s=v=>v===null||v===undefined?'':String(v),ISO=/^\d{4}-\d{2}-\d{2}$/;
const iso=v=>ISO.test(s(v).slice(0,10))?s(v).slice(0,10):'';
const d=i=>iso(i)?i.slice(8,10)+'.'+i.slice(5,7)+'.'+i.slice(0,4):'';
const TAGE=['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
const wochentag=i=>TAGE[new Date(i+'T12:00:00Z').getUTCDay()];
const plus=(i,n)=>{const x=new Date(i+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
const kt=(a,b)=>Math.round((Date.parse(b+'T12:00:00Z')-Date.parse(a+'T12:00:00Z'))/864e5);
const zahl=(n,ein,mehr)=>n+' '+(n===1?ein:mehr);
const aufzaehlen=(l,max=4)=>{const a=l.slice(0,max);return a.length<2?(a[0]||'')+(l.length>max?' und '+(l.length-max)+' weitere':''):l.length>max?a.join(', ')+' und '+(l.length-max)+' weitere':a.slice(0,-1).join(', ')+' und '+a.at(-1)};
const ohneCode=n=>s(n).replace(/^M\d{2}[A-Z]?\s*·\s*/,'').replace(/^Planpaket\s*·\s*/,'').trim();
const PHASE={LPH2:'LPH 1 und 2',LPH3:'LPH 3',LPH4:'LPH 4',LPH5:'LPH 5',LPH6:'LPH 6 und 7',LPH8:'Bauzeitenplan'};
const phase=p=>PHASE[s(p)]||s(p);
const PLANUNG=new Set(['LPH2','LPH3','LPH4','LPH5']);
// «Fachplanerbeauftragung laut Eingabe bereits erfolgt» (LPH 3) steht so im Plan, ohne erfundenen Fortschritt; danach fragt niemand.
const fertig=t=>t?.status==='Abgeschlossen'||!!iso(t?.actualEnd)||/laut Eingabe bereits erfolgt$/.test(s(t?.name));
// Arbeitstage zwischen zwei Tagen, nach dem Kalender des Plans.
function arbeitstage(von,bis,frei=new Set()){
  if(!iso(von)||!iso(bis))return null;
  const dir=von<=bis?1:-1;let n=0,i=von;
  for(let k=0;k<800&&i!==bis;k++){i=plus(i,dir);const w=new Date(i+'T12:00:00Z').getUTCDay();if(w>0&&w<6&&!frei.has(i))n++}
  return n*dir;
}
// Ein kurzes Kennzeichen für einen langen Inhalt: Der Schlüssel einer Karte hat höchstens 160 Zeichen.
const kennung=t=>{let h=0x811c9dc5;for(const c of s(t)){h^=c.codePointAt(0);h=Math.imul(h,0x01000193)>>>0}return h.toString(36)};
// n zählt Arbeitstage, «heute» und «morgen» sind Kalendertage: Freitags ist der nächste Arbeitstag der Montag, nicht morgen.
const inTagen=(n,am,heute)=>am===heute?'heute':am===plus(heute,1)?'morgen':n>1?'in '+n+' Arbeitstagen':'';
const wannAm=(n,am,heute)=>[inTagen(n,am,heute),'am '+wochentag(am)+', '+d(am)].filter(Boolean).join(', ');
// Womit etwas das Büro verlässt oder ein Gespräch mit dem Auftraggeber ansteht.
const ABGABE=/pr(ä|ae)sentation|abgabe|übergeben|übergabe|übermittelt|versandt|versendet|vorlegen|vorgelegt|bereitstellen|bereitgestellt|ausgabe|ausgegeben|entscheidungsbesprechung|kostenbesprechung|abschlussbesprechung|kick-?off|projektauftakt/i;
// «Konzept … intern freigegeben» verlässt das Büro nicht, auch wenn eine Präsentation darin vorkommt.
// Und was Fachplaner oder Firmen liefern, ist keine Abgabe des Büros.
const BUERO=/(^|[\s+,/(])(ARC|TBA|Projektleitung|Projektteam|Büroleitung|Bauleitung|Kostenplanung|Architekt\w*)(?=$|[\s+,/)])/i;
const istAbgabe=t=>ABGABE.test(s(t?.name))&&!/\bintern\w*\s+freigegeben/i.test(s(t?.name))&&(!s(t?.owner).trim()||BUERO.test(s(t.owner)));
// Geht dabei etwas hinaus (Pläne, Unterlagen), lässt es sich im Austausch vorbereiten; ein Gespräch allein nicht.
const AUSGABE=/pr(ä|ae)sentation|planpaket|übergeben|übergabe|übermittelt|versandt|versendet|vorlegen|vorgelegt|bereitstellen|bereitgestellt|\bausgabe\b|ausgegeben/i;
const istAusgabe=t=>istAbgabe(t)&&AUSGABE.test(s(t?.name))&&!/\bintern/i.test(s(t?.name));
// Zeigt sie den Entwurf? Grundlagen und Stände an die Fachplaner tun es nicht, ein Auftaktgespräch auch nicht.
const zeigtEntwurf=t=>istAusgabe(t)&&!/fachplaner|planungsgrundlagen/i.test(s(t?.name));
const ENTSCHEIDET=/entscheid|freigabe|freigegeben|gewählt|bestätigt|festleg|\bbeauftragt\b/i;
// Gespräche des Terminplans: vorher Tagesordnung und Einladung, danach das Protokoll (Austausch). Dieselbe Regel wie in besprechung-kern.js.
const GESPRAECH=/besprechung|kick-?off|projektauftakt|planungskoordination \d|^planlauf \d\d · |jour fixe/i,KEIN_GESPRAECH=/vorbereiten|unterlagen|einarbeiten|auswerten|korrektur/i,PRAESENTATION=/^(zwischen|schluss|abschluss)?pr(ä|ae)sentation(?!\p{L})/iu,nurName=n=>s(n).replace(/^M\d{2}[A-Z]?\s*·\s*/,'');
// Verteilt ist es schon, es fehlt nur das Festhalten (g.verteilt: die Zusammenfassung im Entwurf)
const steht=g=>s(g?.verteilt).trim()?'Die Ergebnisse stehen schon da. In die Listen kommen sie erst mit «Festhalten».':'';
const istGespraech=t=>t?.type==='milestone'&&PRAESENTATION.test(nurName(t.name))||GESPRAECH.test(nurName(t?.name))&&!KEIN_GESPRAECH.test(nurName(t?.name));
const FREMD=/^(auftraggeber|bauherr|bauherren|bauherrschaft|beh(ö|oe)rde|fachplaner|twp|hls|elt|bph|brs|vermess|baugrund|versorger)/i;
// Auf wen gewartet wird, ohne das Büro selbst («Auftraggeber + ARC»)
const andere=t=>{const l=s(t?.owner).split(/\s*[+,/&]\s*/).filter(x=>x&&!BUERO.test(x));return l.length?l:[s(t?.owner).trim()]};
const FOLGE=['TWP','HLS','ELT','BPH','BRS','FRA','VER','BGR','GEO'],einBuero=t=>FOLGE.indexOf(s(t?.owner).trim().toUpperCase()),BEDINGT=/\s*\((?:sofern|falls)[^)]*\)/i;

/* Was man früh wissen muss: lange Wege, die nicht im Terminplan der Planung stehen. ab: Phasen, in denen die Frage zählt;
   wenn: nur, falls es zum Projekt passt; such: woran man die Antwort in Unterlagen und Wissen erkennt. */
const VORAUS=[
  {key:'vermessung',ab:['LPH2','LPH3'],gewicht:66,titel:'Gibt es einen aktuellen Lage- und Höhenplan?',warum:'Ohne Höhen und Grenzen steht das Haus auf einer Annahme; die Vermessung braucht oft drei bis sechs Wochen.',such:['vermess','lage- und höhenplan','höhenplan','geländeaufnahme'],fach:'VER'},
  {key:'baugrund',ab:['LPH2','LPH3'],gewicht:62,titel:'Ist der Baugrund untersucht?',warum:'Gründung, Grundwasser und Abdichtung hängen davon ab; ein Gutachten braucht mit Bohrung einige Wochen.',such:['baugrund','bodengutachten','geotechn','grundwasser'],fach:'BGR'},
  {key:'dienstbarkeiten',ab:['LPH2','LPH3'],gewicht:52,titel:'Sind Grundbuch, Baulasten und Leitungen auf dem Grundstück geprüft?',warum:'Ein Leitungsrecht oder eine Baulast kann das Baufenster verschieben.',such:['grundbuch','baulast','dienstbarkeit','leitungsrecht','spartenauskunft','leitungsauskunft']},
  {key:'schadstoffe',ab:['LPH2','LPH3'],gewicht:58,wenn:a=>/umbau|erweiterung|sanierung/.test(s(a?.aufgabe?.wert?.massnahme)),titel:'Ist der Bestand auf Schadstoffe untersucht?',warum:'Funde nach dem Entwurf kosten Zeit und Geld; vor dem Rückbau ist die Untersuchung ohnehin nötig.',such:['schadstoff','asbest','pcb','altlast']},
  {key:'netzanschluss',vorgang:'v_HA',ab:['LPH3','LPH4','LPH5'],gewicht:68,titel:'Ist der Netzanschluss für Strom angefragt?',warum:'Versorger nennen für einen neuen Anschluss mitunter neun Monate; Wärmepumpe und Ladepunkt brauchen eine Zusage zur Leistung.',such:['netzanschluss','stromanschluss','hausanschluss','anschlussleistung','netzbetreiber','versorger']},
  {key:'foerderung',ab:['LPH2','LPH3','LPH4'],gewicht:50,titel:'Soll das Projekt gefördert werden?',warum:'Förderanträge müssen in der Regel vor dem Vorhabenbeginn gestellt sein.',such:['förder','kfw','bafa','effizienzhaus']},
  {key:'brandschutz',ab:['LPH3','LPH4'],gewicht:54,wenn:a=>/mfh|buero|oeffentlich/.test(s(a?.aufgabe?.wert?.nutzung))||Number(a?.aufgabe?.wert?.einheiten)>2,titel:'Ist geklärt, ob ein Brandschutznachweis mit Prüfung nötig ist?',warum:'Die Gebäudeklasse entscheidet über Rettungswege, Bauteile und eine Prüfung durch Dritte.',such:['brandschutz','gebäudeklasse','rettungsweg'],fach:'BRS'},
  {key:'baumschutz',ab:['LPH2','LPH3'],gewicht:44,titel:'Stehen geschützte Bäume auf dem Grundstück?',warum:'Eine Fällung braucht oft eine Genehmigung und ist nur von Oktober bis Februar möglich.',such:['baumschutz','baumbestand','fällung','rodung']}
];
/* Wie viele Arbeitstage ein Vorgang warten kann, bevor etwas nachrückt. null: Es lässt sich nicht sagen, denn im Terminplan hängt nichts an ihm; der
   rechnerische Puffer reicht dann bis zum letzten Tag des Plans und sagt über die Sache nichts. Die Freigabe der Vergabestrategie ist mit keinem Vorgang
   verknüpft und trägt doch jedes Leistungsverzeichnis: Sie kann warten, bis das erste beginnt. Dieselbe Regel steht in besprechung-kern.js (Test). */
function wartezeit(state,t,netz){
  const n=netz?.valid?netz.byId[t.id]?.totalFloatAT??null:null,alle=Array.isArray(state?.tasks)?state.tasks:[];if(n===null||n<=0)return n;
  if(iso(t.deadline)||iso(t.protectedDate)||alle.some(x=>(Array.isArray(x?.dependencies)?x.dependencies:[]).some(a=>s(a?.pred)===s(t.id))))return n;
  if(t.schritt!=='strategie_freigabe')return null;
  const lv=alle.filter(x=>x?.schritt==='lv'&&iso(x.start)).map(x=>iso(x.start)).sort()[0],tage=netz.calendar?.index,a=tage?.get(iso(t.end||t.start)),b=tage?.get(lv);
  return a===undefined||b===undefined?null:Math.max(0,Math.min(n,b-a-1));
}
const ANTWORT_VORAUS=[['geklaert','Geklärt'],['nicht_noetig','Nicht nötig'],['niemand','Noch niemand']];

function planCheck({p,heute,karten,angaben,leitidee,gespraeche=[],eingang=[]},m,out){
  const st=p.state||{},alle=Array.isArray(st.tasks)?st.tasks:[],pr=st.project||{};
  if(!alle.length||pr.entwurf===true)return;
  const frei=new Set(pr.calendar?.nonWorkingDates||[]),ph=phase(p.phase),link={terminplan:p.id};
  const planung=PLANUNG.has(p.phase),netz=m?.planung?.analyze?m.planung.analyze(st):null;
  const puffer=t=>wartezeit(st,t,netz);
  // Sind alle Karten eines Vorgangs erledigt, ist er es auch: danach fragt das Office nicht.
  const jeVorgang=new Map();for(const k of karten){const l=k.metadata?.office_planner?.terminplan;if(l?.instance_id===p.id)for(const id of l.executes||[])jeVorgang.set(id,(jeVorgang.get(id)??true)&&!!k.completed_at)}
  const vorbei=alle.filter(t=>!fertig(t)&&iso(t.end)&&t.end<heute&&!jeVorgang.get(t.id));
  // 1 · Der Stand fehlt: einmal fragen, nicht je Vorgang.
  if(vorbei.length>3){
    const ms=vorbei.filter(t=>t.type==='milestone'),erledigt=alle.filter(fertig).length;
    out.push({schluessel:'stand:'+p.id,art:'frage',titel:'Terminplan '+ph+': Was ist davon fertig?',
      text:zahl(vorbei.length,'Vorgang lag','Vorgänge lagen')+' vor heute'+(ms.length?', darunter '+aufzaehlen(ms.slice(-3).map(t=>'«'+ohneCode(t.name)+'»'),3):'')+(erledigt?'':'; abgeschlossen ist noch keiner')+'. Der Stand lässt sich in einem Zug nachtragen.',
      warum:'Ohne Stand rechnet jeder Hinweis mit dem Plan statt mit dem Projekt.',gewicht:86,bezug:{...link,vorgaenge:vorbei.map(t=>t.id)},antworten:[['stand','Stand nachtragen …']]});
  }else for(const t of vorbei.filter(t=>t.type==='milestone').slice(-2)){
    const n=Math.abs(arbeitstage(t.end,heute,frei)||0);if(n<1)continue;
    out.push({schluessel:'geschehen:'+p.id+':'+t.id,art:'frage',titel:'«'+ohneCode(t.name)+'»: am '+d(t.start)+' geschehen?',text:istGespraech(t)?steht(gespraeche.find(g=>g.vorgang?.vorgang===t.id&&g.status!=='festgehalten'))||'Erzählen Sie kurz, was besprochen wurde; Protokoll, Listen und Aufgaben schreibt das Office.':'Im Terminplan '+ph+' steht noch kein Ist-Termin.',warum:'Was danach kommt, rechnet mit diesem Tag.',gewicht:84,faellig:t.start,
      bezug:{...link,vorgang:t.id,datum:t.start},antworten:[...(istGespraech(t)?[['gespraech','Festhalten, was war']]:[]),['ja','Ja, am '+d(t.start)],['anders','An einem anderen Tag …'],['noch_nicht','Noch nicht']]});
  }
  if(!planung)return;
  // 2 · Die nächste Abgabe in den nächsten zehn Arbeitstagen, mit dem, was dafür noch offen ist und was Standard ist.
  const bis=(()=>{let i=heute,n=0;while(n<10){i=plus(i,1);const w=new Date(i+'T12:00:00Z').getUTCDay();if(w>0&&w<6&&!frei.has(i))n++}return i})();
  const kommend=alle.filter(t=>t.type==='milestone'&&!fertig(t)&&iso(t.start)&&t.start>=heute&&t.start<=bis).sort((a,b)=>a.start.localeCompare(b.start));
  const naechste=kommend.find(istAbgabe);
  if(naechste){
    const n=arbeitstage(heute,naechste.start,frei),vor=alle.filter(t=>t.type==='milestone'&&istAbgabe(t)&&iso(t.start)&&t.start<naechste.start).sort((a,b)=>b.start.localeCompare(a.start))[0];
    const meine=karten.filter(k=>k.metadata?.office_planner?.terminplan?.instance_id===p.id&&iso(k.due_date)&&k.due_date.slice(0,10)<=naechste.start&&(!vor||k.due_date.slice(0,10)>vor.start));
    const offen=meine.filter(k=>!k.completed_at),erledigt=meine.filter(k=>k.completed_at),nenne=(l,n)=>aufzaehlen(l.map(k=>'«'+s(k.title).replace(/^[A-Z]\d?\s*·\s*/,'').replace(/\s*\(M\d{2}[A-Z]?\)\s*$/,'')+'»'),n);
    out.push({schluessel:'abgabe:'+p.id+':'+naechste.id+':'+naechste.start,art:'termin',titel:ohneCode(naechste.name)+' '+wannAm(n,naechste.start,heute),
      text:(offen.length?'Dafür noch offen: '+nenne(offen,4)+'.':'')+(erledigt.length?(offen.length?' Erledigt: ':'Alles dafür ist erledigt: ')+nenne(erledigt,offen.length?3:4)+'.':''),
      warum:meine.length?'So ist es Standard im Büro. Braucht dieses Projekt etwas anderes?':'Der Tag steht im Terminplan '+ph+'.',gewicht:n<=5?92:78,faellig:naechste.start,
      bezug:{...link,vorgang:naechste.id,karten:offen.map(k=>k.id)},antworten:[...(istAusgabe(naechste)?[['ausgabe','Ausgabe vorbereiten']]:[]),...(istGespraech(naechste)?[['gespraech','Tagesordnung und Einladung']]:[]),...(meine.length?[['standard','Bleibt beim Standard'],['anders','Etwas ist anders …']]:[])]});
  }
  // Die Leitidee: einmal hinsehen, bevor der Entwurf das Büro verlässt. Das Office urteilt nicht; es fragt, solange für diese Abgabe niemand
  // geantwortet hat, und nicht öfter als alle drei Wochen.
  const satz=satzVon(leitidee),geprueft=leitidee?.pruefungen||[],zuletzt=geprueft.map(x=>iso(x.created_at)).filter(Boolean).sort().at(-1),entwurf=kommend.find(zeigtEntwurf);
  if(satz&&entwurf&&arbeitstage(heute,entwurf.start,frei)<=5&&!(zuletzt&&kt(zuletzt,heute)<21)&&!geprueft.some(x=>x.bezug?.vorgang===entwurf.id&&(!x.bezug.terminplan||x.bezug.terminplan===p.id)))
    out.push({schluessel:'leitidee:'+p.id+':'+entwurf.id+':'+entwurf.start,art:'frage',titel:'Ist die Leitidee noch da?',text:'«'+satz+'»',warum:'Einmal hinsehen vor «'+ohneCode(entwurf.name)+'» am '+d(entwurf.start)+'.',gewicht:81,faellig:entwurf.start,bezug:{...link,vorgang:entwurf.id},antworten:[['leitidee','Ansehen und antworten']]});
  // Ohne Leitidee fragt es einmal: wenn der Entwurfsansatz stehen sollte, spätestens in der Entwurfsplanung.
  if(leitidee&&!satz&&['LPH2','LPH3'].includes(p.phase)&&!out.some(x=>x.schluessel==='leitidee:fehlt')&&alle.some(t=>iso(t.end)&&t.end>=heute)){
    const ansatz=alle.find(t=>/leitidee/i.test(s(t.name)));
    if(p.phase==='LPH3'||ansatz&&iso(ansatz.start)&&ansatz.start<=heute)out.push({schluessel:'leitidee:fehlt',art:'frage',titel:'Welche Idee trägt dieses Haus?',text:'Ein Satz genügt, dazu, was dem Projekt als Vorbild dient: ein Foto, eine Skizze, ein Gedanke.',warum:'Der Satz steht später neben jeder Entscheidung und vor jedem Sparen.',gewicht:57,bezug:{},antworten:[['leitidee','Notizbuch öffnen']]});
  }
  // 3 · Eine Entscheidung, die der Terminplan verlangt: mit dem, was sie warten kann.
  for(const t of kommend.filter(t=>t!==naechste&&ENTSCHEIDET.test(t.name)).slice(0,2)){
    // «Projektstart: Auftrag bestätigt, bis Donnerstag …»: nie zwei Doppelpunkte in einem Titel.
    const f=puffer(t),g=istGespraech(t),name=ohneCode(t.name);
    out.push({schluessel:'entscheidet:'+p.id+':'+t.id+':'+t.start,art:'termin',titel:name+(name.includes(':')?', ':': ')+(g?'am ':'bis ')+wochentag(t.start)+', '+d(t.start),text:f===null?'':f>0?'Kann '+zahl(f,'Arbeitstag','Arbeitstage')+' warten, ohne dass sich das Ende verschiebt.':'Kein Puffer: Jeder Tag später verschiebt das Ende.',
      warum:'',gewicht:f!==null&&f<=0?82:64,faellig:t.start,bezug:{...link,vorgang:t.id,puffer:f},antworten:[g?['gespraech','Tagesordnung und Einladung']:['gefallen','Ist entschieden …']]});
  }
  // Jedes andere Gespräch der nächsten zehn Arbeitstage, solange es niemand vorbereitet
  for(const t of alle.filter(t=>istGespraech(t)&&!fertig(t)&&iso(t.start)&&t.start>=heute&&t.start<=bis&&t!==naechste&&!(t.type==='milestone'&&ENTSCHEIDET.test(t.name))&&!gespraeche.some(g=>g.vorgang?.vorgang===t.id&&g.vorgang.plan===p.id)).sort((a,b)=>a.start.localeCompare(b.start)).slice(0,1)){
    const n=arbeitstage(heute,t.start,frei);
    out.push({schluessel:'gespraech:'+p.id+':'+t.id+':'+t.start,art:'termin',titel:ohneCode(t.name)+' '+wannAm(n,t.start,heute),text:'Die Tagesordnung steht schon da, aus dem, was mit diesen Leuten offen ist.',warum:'',gewicht:n<=5?73:59,faellig:t.start,bezug:{...link,vorgang:t.id},antworten:[['gespraech','Vorbereiten und einladen']]});
  }
  // 4 · Der Terminplan ist noch ein Vorschlag.
  const alt=iso(p.created_at||p.updated_at);
  if(pr.freigabe?.stand!=='festgelegt'&&alle.some(t=>iso(t.end)&&t.end>heute))
    out.push({schluessel:'beginn:terminplan:'+p.id,art:'frage',titel:pr.freigabe?.stand==='in_arbeit'?'Neue Fassung des Terminplans '+ph+' festlegen':'Terminplan '+ph+' prüfen und festlegen',
      text:'Er steht als Vorschlag. Ist er mit den Fachplanern abgestimmt, legt ihn die Projektleitung fest; danach bleibt er.',warum:'Alle Karten, Fristen und Hinweise folgen dem Terminplan.',gewicht:alt&&kt(alt,heute)>=0&&kt(alt,heute)<=14?96:58,bezug:link,antworten:[['oeffnen','Terminplan öffnen']]});
  if(pr.freigabe?.stand==='festgelegt'&&!pr.freigabe.mitgeteilt&&iso(pr.freigabe.am)&&pr.freigabe.am<heute)
    out.push({schluessel:'mitteilen:'+p.id+':'+pr.freigabe.fassung,art:'frage',titel:'Kennt der Auftraggeber den Terminplan '+ph+(pr.freigabe.fassung>1?', Fassung '+pr.freigabe.fassung:'')+'?',text:'Festgelegt am '+d(pr.freigabe.am)+'.',warum:'Seine Entscheidungen stehen darin mit Datum.',gewicht:pr.freigabe.fassung>1?79:61,bezug:link,antworten:[['mitgeteilt','Ist mitgeteilt'],['oeffnen','Terminplan öffnen']]});
  // 5 · Was zugesagt ist, steht anders im Plan.
  const zu=iso(angaben?.termine?.wert?.zugesagt),ziel=alle.find(t=>t.id===pr.zielMeilensteinId);
  if(p.phase==='LPH2'&&zu&&ziel&&ziel.start>zu)out.push({schluessel:'zusage:'+p.id+':'+zu+':'+ziel.start,art:'abweichung',titel:'Zugesagt ist der '+d(zu)+', im Terminplan steht der '+d(ziel.start),text:'«'+ohneCode(ziel.name)+'» liegt '+zahl(kt(zu,ziel.start),'Kalendertag','Kalendertage')+' später als zugesagt.',
    warum:'Entweder der Plan wird kürzer, oder der Auftraggeber erfährt es früh.',gewicht:89,faellig:zu,bezug:{...link,vorgang:ziel.id},antworten:[['oeffnen','Terminplan öffnen'],['gesagt','Der Auftraggeber weiß es']]});
  // 6 · Eine Wartezeit auf andere endet bald: nachfragen, bevor der Tag da ist, aber nicht schon in der ersten Hälfte. «Sofern beauftragt»
  //     zählt nur, wer im Projekt dabei ist (Angaben, Liste «Eingang»); was mehrere Fachplaner schulden, steht in einer Karte.
  const dabei=t=>{const k=s(t.owner).trim().toUpperCase();return eingang.some(z=>s(z.daten?.disziplin).toUpperCase().includes(k))||/^(beauftragt|angefragt)$/.test(s(angaben.fachplaner?.wert?.[k]))};
  const laeuft=alle.filter(t=>t.type!=='milestone'&&!fertig(t)&&FREMD.test(s(t.owner))&&!/\breserve\b|\bpuffer\b/i.test(s(t.name))&&iso(t.start)&&iso(t.end)&&t.start<=heute&&t.end>=heute&&
    (!BEDINGT.test(s(t.name))||dabei(t)||!eingang.length&&s(angaben.fachplaner?.wert?.[s(t.owner).trim().toUpperCase()])!=='nicht')).sort((a,b)=>a.end.localeCompare(b.end)),bald=t=>arbeitstage(heute,t.end,frei)<=Math.min(5,Math.max(1,Math.floor((arbeitstage(t.start,t.end,frei)+1)/2)));
  const alleBueros=laeuft.filter(t=>einBuero(t)>=0),buero=alleBueros.some(bald)?alleBueros:[],sonst=laeuft.filter(t=>einBuero(t)<0&&bald(t)),noch=n=>n===0?'Der Tag ist heute.':'Noch '+zahl(n,'Arbeitstag','Arbeitstage')+'.',warum='Eine kurze Nachfrage jetzt spart eine Woche danach.';
  if(buero.length>1){
    const tage=[...new Set(buero.map(t=>t.end))],am=e=>aufzaehlen(buero.filter(t=>t.end===e).sort((a,b)=>einBuero(a)-einBuero(b)).map(t=>s(t.owner).trim()),6)+' bis '+d(e),n=arbeitstage(heute,tage[0],frei);
    out.push({schluessel:'wartet:'+p.id+':fachplaner:'+tage[0],art:'hinweis',titel:'Wartet auf die Beiträge von '+tage.slice(0,3).map(am).join('; '),text:tage.length===1?noch(n):'Der erste Tag ist '+(inTagen(n,tage[0],heute)||'der nächste Arbeitstag')+'.',warum,gewicht:60,faellig:tage[0],bezug:{...link,vorgaenge:buero.map(t=>t.id)},antworten:[['austausch','Zum Austausch']]});
  }
  for(const t of [...(buero.length===1?buero:[]),...sonst.slice(0,1)]){
    const auf=andere(t);let name=ohneCode(t.name);if(auf.length===1&&name.startsWith(auf[0]+' · '))name=name.slice(auf[0].length+3);if(dabei(t))name=name.replace(BEDINGT,'');
    out.push({schluessel:'wartet:'+p.id+':'+t.id+':'+t.end,art:'hinweis',titel:'Wartet auf '+aufzaehlen(auf,6)+': «'+name.replace(/^./,c=>c.toUpperCase())+'» bis '+d(t.end),text:noch(arbeitstage(heute,t.end,frei)),warum,gewicht:60,faellig:t.end,bezug:{...link,vorgang:t.id},antworten:[...(einBuero(t)>=0?[['austausch','Zum Austausch']]:[]),['kommt','Kommt rechtzeitig'],['spaeter_da','Kommt später …']]});
  }
}

/* Die Bauzeit steht oft zweimal: als Übersicht im Terminplan der Planung und als Bauzeitenplan. Wird nur einer geändert, planen Firmen und
   Auftraggeber mit verschiedenen Tagen, und niemand merkt es. Verglichen werden die Meilensteine, die beide nennen; auch ein Entwurf zählt,
   denn gerade dann wird an ihm gearbeitet. Bis zu einer Woche Unterschied gilt als gleich. Der Vergabeterminplan ist aus dem Bauzeitenplan
   gerechnet; für ihn gibt es vergabeFolgt(). */
const BAUTAGE=[['Baubeginn','m101',/\b(baubeginn|baustellenbeginn|maßnahmenbeginn)\b/i],['Richtfest','m102',/\brichtfest\b/i],['Gebäude dicht','m201',/\bgebäude dicht\b/i],
  ['Bezugsfertigkeit','m602',/\bbezugsfertig/i],['Freianlagen fertig','m501',/(fertigstellung|fertig)\b.{0,20}(freianlagen|außenanlagen)|(freianlagen|außenanlagen)\b.{0,12}\bfertig/i]];
const istBauplan=p=>p?.phase==='LPH8'||p?.state?.project?.planArt==='bauzeitenplan';
function bautag(p,[,id,muster]){
  const l=(p.state?.tasks||[]).filter(t=>t.type==='milestone'&&iso(t.start)&&!/angezeigt|genehmigung/i.test(s(t.name)));
  return iso((istBauplan(p)&&l.find(t=>t.id===id)||l.find(t=>muster.test(s(t.name))))?.start);
}
function bauzeitVergleich(plaene,out){
  for(const b of plaene.filter(istBauplan))for(const p of plaene.filter(x=>!istBauplan(x)&&x.state?.project?.entwurf!==true&&!x.state?.project?.ausBauzeitenplan)){
    const l=BAUTAGE.map(x=>({name:x[0],bau:bautag(b,x),plan:bautag(p,x)})).filter(x=>x.bau&&x.plan&&Math.abs(kt(x.bau,x.plan))>7);if(!l.length)continue;
    const [e,...r]=l,neu=[p,b].map(x=>[x===b?'der Bauzeitenplan':'der Terminplan '+phase(x.phase),iso(x.updated_at)]).filter(x=>x[1]).sort((x,y)=>y[1].localeCompare(x[1]));
    out.push({schluessel:'bauzeit:'+b.id+':'+p.id+':'+kennung(l.map(x=>x.plan+x.bau).join(',')),art:'abweichung',titel:'Zwei Terminpläne nennen verschiedene Tage: '+e.name+' am '+d(e.plan)+' oder am '+d(e.bau),
      text:'Der Terminplan '+phase(p.phase)+' sagt '+d(e.plan)+', der Bauzeitenplan '+d(e.bau)+'.'+(r.length?' Auch '+aufzaehlen(r.map(x=>'«'+x.name+'»'),4)+(r.length===1?' geht':' gehen')+' auseinander.':'')+(neu.length>1&&neu[0][1]!==neu[1][1]?' Zuletzt geändert: '+neu[0][0]+', am '+d(neu[0][1])+'.':''),
      warum:'Firmen und Auftraggeber planen sonst mit verschiedenen Tagen.',gewicht:87,faellig:null,bezug:{terminplan:b.id,anderer:p.id},antworten:[['oeffnen','Bauzeitenplan öffnen']]});
  }
}

/* Der Vergabeterminplan ist aus dem Bauzeitenplan gerechnet. Ändert sich der, gehen sonst Unterlagen mit alten Terminen an die Firmen. Was es heißt,
   rechnet vergabe.js (nachziehen); übernehmen muss es ein Mensch, im Vergabeterminplan. */
const vergabeQuellen=plaene=>(plaene||[]).flatMap(p=>{const q=p.state?.project?.ausBauzeitenplan,b=q?.id&&plaene.find(x=>x.id===q.id);return b&&Date.parse(b.updated_at)>Date.parse(q.zeit)?[[p,b]]:[]});
function vergabeFolgt(plaene,heute,V,out){
  if(typeof V?.nachziehen!=='function')return;
  for(const [p,b] of vergabeQuellen(plaene)){
    let l=[];try{l=V.nachziehen(p.state,{bauzeitenplan:b,heute}).zeilen}catch{continue}
    // Was vergeben ist oder bei den Bietern liegt und noch reicht, verlangt nichts.
    l=l.filter(z=>z.bewegt||z.grund==='entfallen'||z.grund==='beimBieter'&&z.pufferAT<0);if(!l.length)continue;
    const spaet=l.filter(z=>z.pufferAT!==null&&z.pufferAT<0),weg=l.filter(z=>z.grund==='entfallen'),neu=l.filter(z=>z.bewegt).sort((x,y)=>s(x.auftrag.neu).localeCompare(s(y.auftrag.neu)))[0],name=z=>'«'+z.titel+'»';
    out.push({schluessel:'vergabe:'+p.id+':'+kennung(l.map(z=>z.ve+s(z.bedarf.neu)+s(z.auftrag.neu)).join(',')),art:'abweichung',titel:'Der Bauzeitenplan hat sich geändert: '+(l.length===1?'eine Vergabe braucht':l.length+' Vergaben brauchen')+' neue Termine',
      text:[neu?name(neu)+': Auftrag am '+d(neu.auftrag.neu)+' statt am '+d(neu.auftrag.alt)+'.':'',spaet.length?'Nicht mehr rechtzeitig: '+aufzaehlen(spaet.map(name),3)+'.':'',weg.length?'Nicht mehr im Bauzeitenplan: '+aufzaehlen(weg.map(name),3)+'.':''].filter(Boolean).join(' '),
      warum:'Im Vergabeterminplan ansehen und übernehmen; sonst gehen Unterlagen mit alten Terminen an die Firmen.',gewicht:spaet.length?89:86,faellig:null,bezug:{terminplan:p.id},antworten:[['oeffnen','Vergabeterminplan öffnen']]});
  }
}

/* Karten je Vergabe entstehen erst, wenn sie dran ist (Planner, «Aus der Bibliothek …»). Wer damit arbeitet, erfährt drei Wochen vorher, welche als
   Nächste beginnt; wer es nicht tut, wird nicht gefragt. */
function vergabeKarten(plaene,karten,heute,out){
  const da=new Set(karten.map(k=>/^VE(\d{2})\.S\d$/.exec(s(k?.metadata?.office_planner?.task_code))?.[1]).filter(n=>n&&n!=='00'));if(!da.size)return;
  for(const p of plaene.filter(p=>p.phase==='LPH6'&&p.state?.project?.entwurf!==true)){
    const je=new Map(),namen=new Map((p.state?.groups||[]).map(g=>[g.id,g.name]));for(const t of p.state?.tasks||[])if(t.ve&&!da.has(t.ve)&&iso(t.start))je.set(t.ve,[...(je.get(t.ve)||[]),t]);
    const l=[...je].filter(([,x])=>!x.some(fertig)).map(([ve,x])=>({ve,name:'«'+s(namen.get(x[0].group)||'VE '+ve)+'»',beginn:x.map(t=>iso(t.start)).sort()[0]})).filter(x=>x.beginn<=plus(heute,21)).sort((a,b)=>a.beginn.localeCompare(b.beginn)||a.ve.localeCompare(b.ve));if(!l.length)continue;
    out.push({schluessel:'karten:'+p.id+':'+kennung(l.map(x=>x.ve).join()),art:'hinweis',titel:l.length===1?'Die Vergabe '+l[0].name+(l[0].beginn<heute?' läuft seit dem ':' beginnt am ')+d(l[0].beginn):l.length+' Vergaben beginnen: '+aufzaehlen(l.map(x=>x.name),3),
      text:'Im Planner gibt es dafür noch keine Karten.',warum:'',gewicht:64,faellig:l[0].beginn>=heute?l[0].beginn:null,bezug:{karten:'LPH6'},antworten:[['karten','Karten anlegen …']]});
  }
}

/* Ein Gesetz ändert sich, nach dem dieses Projekt plant (25.12.2026): je Tag eine Karte, vier Wochen vorher bis zwei Monate danach, solange geplant wird und
   nichts genehmigt ist. Wer schon ausführt, plant nicht mehr um. recht: [{id,ab,gesetze:[{v,name,worum}],mitTag,hinweise}] (vorschriften-kern.js, aenderungen);
   ab '?': beschlossen, der Tag steht noch nicht fest. */
const gross=x=>x.charAt(0).toUpperCase()+x.slice(1);
const GENEHMIGT=/\bbaugenehmigung (liegt vor|erteilt|erhalten)|\bgenehmigung erteilt/i;
function rechtAendertSich(recht,plaene,heute,out){
  const an=plaene.filter(p=>p.state?.project?.entwurf!==true),v=p=>p.state?.tasks||[];if(!recht?.length||!an.some(p=>['LPH2','LPH3','LPH4'].includes(p.phase)&&v(p).some(t=>iso(t.end)&&t.end>=heute)))return;
  if(an.some(p=>['LPH5','LPH6','LPH8'].includes(p.phase)&&v(p).some(t=>iso(t.start)&&t.start<=heute))||an.some(p=>v(p).some(t=>GENEHMIGT.test(s(t.name))&&fertig(t))))return;
  for(const r of recht){
    const offen=r.ab==='?',kommt=r.ab>heute,l=r.gesetze.map(g=>s(g.name)),und=x=>x.length<2?x.join(''):x.slice(0,-1).join(', ')+' und '+x.at(-1);
    out.push({schluessel:'recht:'+(r.id||r.ab)+':'+kennung(r.gesetze.map(g=>s(g.v)).sort().join()),art:'hinweis',titel:offen?gross(und(l))+(l.length>1?' ändern sich':' ändert sich')+' demnächst':(kommt?'Ab ':'Seit ')+d(r.ab)+(l.length>1?' gelten ':' gilt ')+und(l)+' in neuer Fassung',
      text:r.gesetze.map(g=>(l.length>1?s(g.kuerzel)+': ':'')+s(g.worum)+'.').join(' '),warum:[offen&&'Beschlossen, noch nicht verkündet; es gilt ab dem Tag nach der Verkündung.',r.mitTag?.length&&(l.length>1?'Bei '+und(r.mitTag)+' zählt':'Es zählt')+' der Tag des Bauantrags.',...(r.hinweise||[])].filter(Boolean).join(' '),gewicht:offen?52:kommt&&kt(heute,r.ab)>14?56:72,faellig:kommt&&!offen?r.ab:null,
      bezug:{recht:(r.gesetze.length>1?'alle':s(r.gesetze[0]?.v))+':'+(r.id||r.ab)},antworten:[['recht','Was sich ändert'],['gesehen','Ist berücksichtigt']]});
  }
}

/* Das Office ist das Baurecht des Hauses durchgegangen (26.12.2026). Was einer Festlegung oder einem Plan widerspricht, bekommt je eine Karte, höchstens zwei; der Rest
   steht in einer, mit den Titeln. Mehr gehört nicht hierher: Gelesen und entschieden wird im Reiter «Baurecht» des Projekts. b: {klaeren:[{k,schluessel,t,h,sch,st}]}, von baurecht-ansicht.mjs */
function baurechtKlaeren(b,out){
  const l=b?.klaeren||[],w=l.filter(x=>x.st==='widerspricht').slice(0,2),rest=l.filter(x=>!w.includes(x)),zu=[['baurecht','Im Baurecht öffnen']];
  for(const x of w)out.push({schluessel:s(x.schluessel),art:'abweichung',titel:'Baurecht: '+s(x.t),text:s(x.h),warum:x.sch?'Nächster Schritt: '+s(x.sch):'',gewicht:84,faellig:null,bezug:{baurecht:s(x.k)},antworten:zu});
  if(rest.length)out.push({schluessel:'baurecht:offen',art:'hinweis',titel:'Baurecht: '+zahl(rest.length,'Punkt ist','Punkte sind')+' jetzt zu klären',text:aufzaehlen(rest.map(x=>s(x.t)),4)+'.',warum:'',gewicht:57,faellig:null,bezug:{baurecht:''},antworten:zu});
}

/* Eine Rechnung wartet (30.12.2026; Gari: ja auf «que «Braucht Sie» avise cuando se acerca el Skonto o el vencimiento de una factura»). Zu prüfen ist sie, bevor das
   Skonto verfällt oder sie fällig ist, denn der Auftraggeber braucht danach noch Tage zum Zahlen. Ist sie geprüft, zählen nur noch das Skonto und der Tag, an dem sie
   bezahlt sein sollte. Die zwei dringendsten bekommen je eine Karte, die übrigen stehen in einer.
   r: {auftraege, rechnungen} aus office_auftraege und office_rechnungen, je Auftrag alle Rechnungen; KV: kostenverfolgung-kern.js (Tage und Beträge). */
const RECHNUNG_VOR={abschlag:5,schluss:10,skonto:3};   // so viele Arbeitstage vorher
function rechnungenWarten(r,heute,frei,KV,out){
  if(!r?.rechnungen?.length||!KV)return;const l=[];
  for(const a of r.auftraege||[])for(const z of KV.reihe(r.rechnungen.filter(x=>x.auftrag_id===a.id)).zeilen){
    const offen=z.r.stand==='offen';if(!offen&&z.r.stand!=='geprueft')continue;
    const f=KV.fristen(z.r,a.bedingungen),skonto=f.skonto&&f.skonto>=heute?f.skonto:'',am=skonto||f.faellig;if(!iso(am))continue;
    const n=arbeitstage(heute,am,frei),vorbei=am<heute,vor=offen?RECHNUNG_VOR[z.r.art==='schluss'?'schluss':'abschlag']:skonto?RECHNUNG_VOR.skonto:-1;if(!vorbei&&n>vor)continue;
    const nachlass=!skonto?0:Number(offen?KV.zahlung({leistung:z.leistung,vor:z.vor,art:z.r.art,bedingungen:a.bedingungen}).skonto:KV.cent(z.r.skonto_cent)??0n)/100;
    l.push({id:z.r.id,offen,am,vorbei,name:KV.rechnungName(z.r)+' «'+s(a.titel)+'»',gewicht:offen?vorbei?93:n<=2?90:80:vorbei?85:77,verzug:f.verzug,
      wann:skonto?'Skonto bis '+wochentag(am)+', '+d(am):vorbei?'war fällig am '+d(am):'fällig am '+wochentag(am)+', '+d(am),
      text:skonto?(nachlass>=1?'Mit Skonto zahlt der Auftraggeber rund '+euro(nachlass)+' weniger; ohne':'Ohne Skonto')+' ist sie am '+d(f.faellig)+' fällig.':''});
  }
  l.sort((a,b)=>b.gewicht-a.gewicht||a.am.localeCompare(b.am)||a.id.localeCompare(b.id));
  for(const x of l.slice(0,2))out.push({schluessel:'rechnung:'+x.id+':'+(x.offen?'offen':'geprueft')+':'+x.am,art:x.vorbei?'frage':'termin',gewicht:x.gewicht,faellig:x.am,bezug:{rechnung:x.id},text:x.text,
    titel:x.offen?x.name+' prüfen: '+x.wann:x.vorbei?'Schon bezahlt? '+x.name+', fällig am '+d(x.am):x.name+' ist geprüft: '+x.wann,
    warum:x.offen?x.vorbei?'Ungeprüft kann der Auftraggeber sie nicht zahlen.':'Geprüft geht sie an den Auftraggeber; zum Zahlen braucht er danach noch ein paar Tage.':x.vorbei?iso(x.verzug)>=heute?'Spätestens am '+d(x.verzug)+' gerät der Auftraggeber in Verzug.':'':'Weiß der Auftraggeber, bis wann er zahlen muss?',
    antworten:[['rechnung','Rechnung öffnen'],...(x.offen?[]:[['gesagt','Der Auftraggeber weiß es']])]});
  const rest=l.slice(2);if(!rest.length)return;
  out.push({schluessel:'rechnung:weitere:'+kennung(rest.map(x=>x.id+x.offen+x.am).sort().join()),art:'termin',gewicht:Math.min(76,rest[0].gewicht),faellig:rest.map(x=>x.am).sort()[0],bezug:rest.length===1?{rechnung:rest[0].id}:{},warum:'',
    titel:rest.length===1?'Noch eine Rechnung wartet: '+rest[0].name:rest.length+' weitere Rechnungen warten',text:rest.slice(0,3).map(x=>(rest.length===1?'':x.name+': ')+(x.offen?'zu prüfen, ':'geprüft, ')+x.wann).join('; ')+(rest.length>3?'; und '+(rest.length-3)+' weitere':'')+'.',antworten:[['rechnung',rest.length===1?'Rechnung öffnen':'Ansehen']]});
}

/* daten: {heute,plaene:[{id,phase,state,created_at,updated_at}],karten:[isabella_tasks],listen:{entscheidungsliste:[{id,nr,daten}],eingang:[…]},
   angaben:{key:{wert,…}},kosten:{id,summe,basis,umfang}|null,abgabe:{id,kosten,am,an,summe,heute}|null (letzter abgegebener Kostenstand, netto),eingerechnet:{kosten,offen:[{id,nr,thema,euro}]}|null (entschieden, noch nicht in der Kostenberechnung),leitidee:{satz,saetze,pruefungen:[{bezug}]}|null,gespraeche:[{id,titel,datum,vorgang,status}] (noch nicht festgehalten),recht:[…]|undefined (rechtAendertSich),rechnungen:{auftraege,rechnungen}|null (rechnungenWarten)}; m: {planung (terminplan-planning.js, für den Puffer), vergabe (vergabe.js), verfolgung (kostenverfolgung-kern.js)}. → [{schluessel,art,titel,text,warum,gewicht,faellig,bezug,antworten}] */
function pruefe(daten,m={}){
  const heute=iso(daten?.heute),out=[],angaben=daten?.angaben||{};if(!heute)return out;
  // «M03» in einer Liste meint den Meilenstein im Terminplan (LPH 3 zuerst), sonst steht dort ein Datum.
  const codes=new Map();for(const p of [...(daten.plaene||[])].sort((a,b)=>Number(b.phase==='LPH3')-Number(a.phase==='LPH3')))for(const t of p.state?.tasks||[]){const c=/^(M\d{2}[A-Z]?)(?![A-Za-z0-9])/.exec(s(t.name));if(c&&t.type==='milestone'&&iso(t.start)&&!codes.has(c[1]))codes.set(c[1],iso(t.start))}
  const terminVon=v=>iso(v)||codes.get(s(v).trim().toUpperCase())||'';
  const karten=(daten.karten||[]).filter(k=>!k.archived_at);
  for(const p of daten.plaene||[])planCheck({p,heute,karten,angaben,leitidee:daten.leitidee,gespraeche:daten.gespraeche||[],eingang:daten.listen?.eingang||[]},m,out);
  bauzeitVergleich(daten.plaene||[],out);vergabeFolgt(daten.plaene||[],heute,m.vergabe,out);vergabeKarten(daten.plaene||[],daten.karten||[],heute,out);rechtAendertSich(daten.recht,daten.plaene||[],heute,out);baurechtKlaeren(daten.baurecht,out);
  rechnungenWarten(daten.rechnungen,heute,new Set((daten.plaene||[]).flatMap(p=>p.state?.project?.calendar?.nonWorkingDates||[])),m.verfolgung,out);
  // Ein Projekt ohne Projektleitung (ein Mitglied hat es begonnen): Vorgelegtes liegt so lange bei der Büroleitung.
  if(daten.leitung==='')out.push({schluessel:'beginn:leitung',art:'frage',titel:'Wer leitet das Projekt?',text:'Eintragen kann es die Büroleitung. Bis dahin gibt sie aus, legt den Terminplan fest und hält Entscheidungen fest.',warum:'',gewicht:94,bezug:{},antworten:[['leitung','Projektleitung eintragen …']]});
  // Ein laufendes Projekt, dessen Fachplaner das Office nicht kennt (begonnen, bevor es danach fragte): Dann ist in Ausgabe, Eingang und Gespräch
  // niemand zur Wahl, und «Wartet auf …» kann nur raten.
  const mitFachplanung=(daten.plaene||[]).some(p=>['LPH3','LPH4','LPH5'].includes(p.phase)&&p.state?.project?.entwurf!==true&&(p.state?.tasks||[]).some(t=>!fertig(t)&&iso(t.end)>=heute&&einBuero(t)>=0)),
    bekannt=Object.keys(angaben.fachplaner?.wert||{}).length>0||(daten.listen?.fachplanerbedarf||[]).some(z=>/^(ja|angefragt)$/.test(s(z.daten?.beauftragt)))||(daten.listen?.eingang||[]).some(z=>s(z.daten?.buero).trim()||iso(z.daten?.eingang01));
  if(daten.angaben&&mitFachplanung&&!bekannt)out.push({schluessel:'angabe:fachplaner',art:'frage',titel:'Welche Fachplaner gibt es schon?',text:'Das Office kennt sie noch nicht. Danach stehen sie bei Ausgaben, Eingang und Gesprächen zur Wahl, und gewartet wird nur auf die, die es gibt.',warum:'',gewicht:74,bezug:{angabe:'fachplaner'},antworten:[['angabe','Eintragen']]});
  // Vorbereitet, der Tag ist vorbei, und niemand hat aufgeschrieben, was war (nur Gespräche außerhalb des Terminplans; die anderen fragt «geschehen»).
  for(const g of (daten.gespraeche||[]).filter(g=>!g.vorgang&&g.status!=='festgehalten'&&iso(g.datum)&&g.datum<heute&&g.datum>=plus(heute,-14)).sort((a,b)=>b.datum.localeCompare(a.datum)).slice(0,1))
    out.push({schluessel:'gespraech:offen:'+g.id,art:'frage',titel:'«'+s(g.titel)+'» vom '+d(g.datum)+(steht(g)?' ist noch nicht festgehalten':': Was ist herausgekommen?'),text:steht(g)||'Erzählen Sie es kurz; Protokoll, Listen und Aufgaben schreibt das Office.',warum:steht(g)?'':'Nach einer Woche weiß es niemand mehr genau.',gewicht:76,faellig:g.datum,bezug:{besprechung:g.id},antworten:[['gespraech','Festhalten']]});
  // Entscheidungen der Liste. Was am selben Tag fällig ist (etwa eine ganze Bemusterung), steht in einer Karte.
  // Ohne eigenen Tag folgt eine verknüpfte Entscheidung ihrem Vorgang («<Terminplan>/<Vorgang>», wie entscheidung-termin-kern.js).
  const vomPlan=v=>{const m=/^([^/]{8,60})\/(.{1,120})$/.exec(s(v)),p=m&&(daten.plaene||[]).find(p=>p.id===m[1]&&p.state?.project?.entwurf!==true),t=p&&(p.state?.tasks||[]).find(t=>s(t?.id)===m[2]);return t&&!fertig(t)?iso(t.end||t.start):''};
  const faelligAm=new Map();
  for(const z of daten.listen?.entscheidungsliste||[]){
    const x=z.daten||{},f=terminVon(x.bis)||vomPlan(x.termin);
    if(!f||['entschieden','entfällt'].includes(s(x.status))||f>plus(heute,14))continue;
    if(!faelligAm.has(f))faelligAm.set(f,[]);faelligAm.get(f).push(z);
  }
  for(const [f,l] of faelligAm){
    const n=kt(heute,f),eine=l.length===1,x=l[0].daten||{};
    out.push({schluessel:'entscheidung:'+(eine?l[0].id:'am')+':'+f,art:n<0?'frage':'termin',titel:eine?(s(x.thema)||'Entscheidung')+': '+(n<0?'seit '+zahl(-n,'Tag','Tagen')+' offen':'bis '+d(f)):l.length+' Entscheidungen '+(n<0?'sind seit '+zahl(-n,'Tag','Tagen')+' offen':'bis '+d(f)),text:eine?s(x.frage):aufzaehlen(l.map(z=>s(z.daten?.thema)||s(z.daten?.frage)),4)+'.',
      warum:n<0?eine?'Ist sie gefallen? Dann bitte eintragen.':'Sind sie gefallen? Dann bitte eintragen.':'',gewicht:n<0?83:n<=5?80:66,faellig:f,bezug:{liste:'entscheidungsliste',zeile:l[0].id},antworten:[['oeffnen',eine?'In der Liste öffnen':'Liste öffnen']]});
  }
  // Beiträge der Fachplaner: eine Frage für alle, die überfällig sind, nicht je Zeile
  const erwartet=new Map();
  for(const z of daten.listen?.eingang||[]){
    const x=z.daten||{};if(!s(x.disziplin).trim())continue;
    // erst der Beitrag zum Arbeitsstand, dann der abgestimmte
    const f1=!iso(x.eingang01)?terminVon(x.erwartet01):s(x.vollstaendig)!=='nein'&&!iso(x.eingang_end)?terminVon(x.erwartet_end):'';
    if(f1&&f1<heute){const l=erwartet.get(f1)||[];l.push(z);erwartet.set(f1,l)}
  }
  const tage=[...erwartet].sort((a,b)=>a[0].localeCompare(b[0])),fehlen=tage.flatMap(([,l])=>l),namen=l=>aufzaehlen(l.map(z=>s(z.daten.disziplin)),6);
  if(fehlen.length)out.push({schluessel:'eingang:'+tage.at(-1)[0]+':'+fehlen.map(z=>z.id).sort().join(',').slice(0,100),art:'frage',titel:'Sind die Beiträge der Fachplaner '+(tage.length===1?'zum '+d(tage[0][0])+' ':'')+'da?',
    text:(tage.length===1?namen(fehlen):aufzaehlen(tage.map(([f,l])=>namen(l)+' (zum '+d(f)+')'),4))+' '+(fehlen.length===1?'steht':'stehen')+' in der Liste «Eingang» noch ohne Datum. Was da ist, im Austausch eintragen; was fehlt, dort nachfragen.',
    warum:'Ohne ihre Beiträge arbeitet der Entwurf mit Annahmen.',gewicht:70,faellig:tage.at(-1)[0],bezug:{liste:'eingang',zeilen:fehlen.map(z=>z.id)},antworten:[['austausch','Zum Austausch']]});
  // Kosten gegen Vorgabe, nur bei gleicher Basis
  const v=angaben.kostenvorgabe?.wert,k=daten.kosten;
  if(Number(v?.betrag)>0&&v.basis&&Number(k?.summe)>0){
    const ist=v.basis===k.basis?k.summe:v.basis==='brutto'?k.summe*1.19:k.summe/1.19,mehr=ist/v.betrag-1;
    if(mehr>.03)out.push({schluessel:'kosten:'+(k.id||'')+':'+Math.round(mehr*20)*5,art:'abweichung',titel:'Die Kosten liegen '+Math.round(mehr*100)+' % über der Vorgabe',text:'Vorgabe '+euro(v.betrag)+' '+v.basis+(k.umfang?' ('+k.umfang+')':'')+', nach der Kostenberechnung '+euro(ist)+' '+v.basis+'.',warum:'Je früher der Auftraggeber es weiß, desto mehr lässt sich noch entscheiden.'+(satzVon(daten.leitidee)?' Vor dem Sparen: «'+satzVon(daten.leitidee)+'»':''),gewicht:88,faellig:null,bezug:{kosten:k.id||''},antworten:[['kosten','Kostenberechnung öffnen'],['gesagt','Der Auftraggeber weiß es']]});
  }
  // Kosten seit der letzten Abgabe (23.12.2026): Wer eine Zahl bekommen hat, rechnet mit ihr, bis jemand etwas sagt.
  const g=daten.abgabe,seit=Number(g?.heute)-Number(g?.summe);
  if(Number(g?.summe)>0&&seit>=10000&&seit/g.summe>.05)out.push({schluessel:'kosten:abgabe:'+s(g.id)+':'+Math.round(seit/g.summe*20)*5,art:'abweichung',titel:'Seit der Abgabe sind die Kosten um '+Math.round(seit/g.summe*100)+' % gestiegen',
    text:'Am '+d(g.am)+' gingen '+euro(g.summe)+' netto an '+s(g.an)+', heute sind es '+euro(g.heute)+'. Woher der Unterschied kommt, zeigt die Kostenberechnung unter «Vergleich».',warum:'Wer die Zahl von damals kennt, plant mit ihr.',gewicht:87,faellig:null,bezug:{kosten:s(g.kosten),seit:s(g.id)},antworten:[['kosten','Vergleich öffnen'],['gesagt','Der Auftraggeber weiß es']]});
  // Entschieden, aber noch nicht eingerechnet (24.12.2026): Sonst geht die nächste Zahl an den Auftraggeber von der alten Annahme aus.
  const nd=daten.eingerechnet?.offen||[];
  if(nd.length)out.push({schluessel:'kosten:entscheidung:'+s(daten.eingerechnet.kosten)+':'+kennung(nd.map(x=>s(x.id)).sort().join()),art:'hinweis',titel:nd.length===1?s(nd[0].nr)+' «'+s(nd[0].thema)+'» ist entschieden, aber noch nicht eingerechnet':nd.length+' Entscheidungen mit Kosten sind noch nicht eingerechnet',
    text:(nd.length===1?Number(nd[0].euro)?euro(nd[0].euro)+' netto laut Entscheidungsliste.':'':aufzaehlen(nd.map(x=>s(x.nr)+' '+s(x.thema)+(Number(x.euro)?' ('+euro(x.euro)+' netto)':'')),4)+'.')+(nd.length===1&&!Number(nd[0].euro)?'Die Folgen für die Kosten stehen in der Entscheidungsliste.':''),
    warum:'Die Kostenberechnung geht sonst weiter von der alten Annahme aus.',gewicht:71,faellig:null,bezug:{kosten:s(daten.eingerechnet.kosten)},antworten:[['kosten','Kostenberechnung öffnen']]});
  return ordnen(out);
}
const satzVon=l=>l?s(l.satz).trim()||s(l.saetze?.[0]?.text).trim():'';
const euro=n=>Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g,'.')+' €';
const ordnen=l=>[...l].sort((a,b)=>b.gewicht-a.gewicht||s(a.faellig||'9').localeCompare(s(b.faellig||'9'))||a.schluessel.localeCompare(b.schluessel));

// Fragen, die in dieser Phase früh zu klären sind. Beantwortet durch die Angabe «Fachplaner», wenn dort jemand beauftragt ist.
function voraus({plaene=[],angaben={},heute}){
  const aktiv=new Set(plaene.filter(p=>p.state?.project?.entwurf!==true&&(p.state?.tasks||[]).some(t=>iso(t.end)&&t.end>=s(heute))).map(p=>p.phase));
  const b=angaben.phase?.wert?.beginn;if(!aktiv.size&&b)aktiv.add(b);
  return VORAUS.filter(v=>v.ab.some(p=>aktiv.has(p))&&(!v.wenn||v.wenn(angaben))&&!(v.fach&&['beauftragt','nicht'].includes(s(angaben.fachplaner?.wert?.[v.fach]))))
    .map(v=>({schluessel:'voraus:'+v.key,art:'frage',titel:v.titel,text:'',warum:v.warum,gewicht:v.gewicht,faellig:null,bezug:{voraus:v.key},antworten:ANTWORT_VORAUS}));
}

/* Zusammenführen: live gerechnete Hinweise mit den gespeicherten Zeilen (office_projekt_fragen). Was jemand beantwortet,
   aufgeschoben oder als nicht nötig abgelegt hat, erscheint nicht wieder; gespeicherte Fragen ohne Regel (Angaben, KI) bleiben. */
// Was im Browser live gerechnet wird; der Vergleich der Kosten (kosten:) und neue Fassungen eines Gesetzes (recht:) entstehen nur auf dem Server und werden gespeichert.
const REGEL=/^(stand|geschehen|abgabe|leitidee|entscheidet|beginn|mitteilen|zusage|wartet|entscheidung|eingang|gespraech|bauzeit|vergabe|karten|rechnung):/,REGEL_SERVER=/^(kosten|recht|baurecht):/;
function zusammen(live,gespeichert,heute){
  const da=new Map(gespeichert.map(f=>[f.schluessel,f])),out=[];
  for(const x of live){
    const f=da.get(x.schluessel);
    if(f&&(['beantwortet','nicht_noetig','erledigt'].includes(f.status)&&f.antwort_quelle!=='system'||f.status==='spaeter'&&s(f.spaeter_bis)>heute))continue;
    out.push({...x,id:f?.id||null,updated_at:f?.updated_at||null});
  }
  // Zu diesem Vorgang gibt es schon einen genaueren Hinweis (eine genannte Dauer): dann fragt das Office nicht noch einmal allgemein.
  const genauer=new Set(gespeichert.filter(f=>/^(lang|dauer):/.test(f.schluessel)&&f.antwort_quelle!=='system').map(f=>f.bezug?.vorgang)),schonDa=f=>f.schluessel.startsWith('voraus:')&&genauer.has(VORAUS.find(v=>'voraus:'+v.key===f.schluessel)?.vorgang);
  const lebt=new Set(live.map(x=>x.schluessel));
  for(const f of gespeichert)if(!lebt.has(f.schluessel)&&!schonDa(f)&&!REGEL.test(f.schluessel)&&(f.status==='offen'||f.status==='spaeter'&&s(f.spaeter_bis)<=heute))
    out.push({...f,antworten:f.bezug?.antworten||(f.schluessel.startsWith('voraus:')?ANTWORT_VORAUS:f.schluessel.startsWith('angabe:')?[['angabe','Eintragen']]:[])});
  return ordnen(out);
}
// «Später» heißt in einer Woche, aber nicht erst, wenn der Tag vorbei ist, um den es geht: dann am Tag davor (30.12.2026).
function spaeterBis(x,heute){
  const woche=plus(heute,7),f=iso(x?.faellig);if(!f||f<=heute||f>woche)return woche;
  const davor=plus(f,-1);return davor>heute?davor:plus(heute,1);
}
// Vom Office beantwortet: die letzten, damit jemand widersprechen kann.
const beantwortet=(gespeichert,heute,tage=14)=>gespeichert.filter(f=>f.status==='beantwortet'&&['dokument','wissen'].includes(f.antwort_quelle)&&iso(f.beantwortet_am)&&kt(iso(f.beantwortet_am),heute)<=tage&&!f.bezug?.bestaetigt).sort((a,b)=>s(b.beantwortet_am).localeCompare(s(a.beantwortet_am)));

const api={spaeterBis,baurechtKlaeren,VORAUS,ANTWORT_VORAUS,REGEL,REGEL_SERVER,ENTSCHEIDET,vergabeQuellen,pruefe,voraus,zusammen,beantwortet,ordnen,arbeitstage,wartezeit,ohneCode,phase,ABGABE,BUERO,istAbgabe,istAusgabe,zeigtEntwurf,istGespraech,fertig};
root.TBA_PROJEKT_CHECK=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
