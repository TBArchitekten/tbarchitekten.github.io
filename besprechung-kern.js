/* TBA Office · Gespräch: Besprechung oder Anruf (22.12.2026, Claude; Edgar Martínez zu «Entregar, recibir, reunirse»: «ligado como tú
   propones a todo el sistema de Office»). Die Tagesordnung schreibt sich aus dem, was offen ist: Entscheidungen, Klärungen, Fragen, fehlende
   Beiträge, die nächsten Termine, nur was die Anwesenden betrifft. Danach erzählt jemand, was besprochen wurde; daraus werden Ergebnisse
   je Punkt, Aufgaben, das Protokoll, die Nachricht und die Einträge in den Listen. Entschieden ist nur, was jemand gesagt hat und die
   Projektleitung festhält. Kein Termin wird erfunden. Ohne DOM und ohne Netz: window.TBA_BESPRECHUNG, module.exports. */
(function(root){
'use strict';
const hol=(n,d)=>root[n]||(typeof require==='function'?require(d):null),A=()=>hol('TBA_AUSGABE','./ausgabe-kern.js'),E=()=>hol('TBA_EINGANG','./eingang-kern.js'),ET=()=>hol('TBA_ENTSCHEIDUNG_TERMIN','./entscheidung-termin-kern.js');
const freigegeben=plaene=>(plaene||[]).filter(p=>p.state?.project?.entwurf!==true);
const s=v=>v===undefined||v===null?'':String(v),ISO=/^\d{4}-\d{2}-\d{2}$/,iso=v=>ISO.test(s(v).slice(0,10))?s(v).slice(0,10):'',tag=i=>A().tag(i),auf=(l,n)=>A().aufzaehlen(l,n),wahr=(n,e,m)=>n+' '+(n===1?e:m),zitat=t=>'«'+s(t)+'»',plus=(i,n)=>{const x=new Date(i+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
const kurz=(t,n=140)=>{const x=s(t).replace(/\s+/g,' ').trim();return x.length<=n?x:x.slice(0,x.lastIndexOf(' ',n)>n*.6?x.lastIndexOf(' ',n):n)+' …'},glatt=t=>s(t).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const gross=t=>s(t).charAt(0).toUpperCase()+s(t).slice(1);
const TAGE=['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'],wochentag=i=>TAGE[new Date(i+'T12:00:00Z').getUTCDay()];

/* ---------- Welche Gespräche der Terminplan vorsieht ---------- */
const GESPRAECH=/besprechung|kick-?off|projektauftakt|planungskoordination \d|^planlauf \d\d · |jour fixe/i,KEINES=/vorbereiten|unterlagen|einarbeiten|auswerten|korrektur/i,PRAESENTATION=/^(zwischen|schluss|abschluss)?pr(ä|ae)sentation(?!\p{L})/iu,ohneCode=n=>s(n).replace(/^M\d{2}[A-Z]?\s*·\s*/,'');
// Dieselbe Regel steht in projekt-check-kern.js (ohne diese Datei); ein Test vergleicht beide.
const istGespraech=t=>t?.type==='milestone'&&PRAESENTATION.test(ohneCode(t.name))||GESPRAECH.test(ohneCode(t?.name))&&!KEINES.test(ohneCode(t?.name));
const titelAus=n=>ohneCode(n).replace(/\s+(?:mit\s+(?:dem\s+)?|beim?\s+(?:dem\s+)?)?Auftraggeber(?=\s*·|$)/i,'').replace(/^(\p{L}*präsentation)\s+und\s.*$/iu,'$1').replace(/^(Planungskoordination \d\d|Planlauf \d\d)\s*·.*$/i,'$1').replace(/^(Kostenbesprechung|Abschlussbesprechung)\s*·.*$/i,'$1').trim();
// Mit wem: Fachplaner oder Auftraggeber; Kick-off, Koordination und Planlauf sind immer mit den Fachplanern.
const artAus=t=>/fachplan|kick-?off|koordination|planlauf/i.test(s(t.name)+' '+s(t.owner))?'fachplaner':/baubesprechung|jour fixe/i.test(s(t.name))?'baustelle':'auftraggeber';
// Ein Gespräch steht bis zehn Tage nach seinem Tag da; was länger her ist, schreibt niemand mehr auf (den Stand trägt man im Terminplan nach).
// ausgegeben: Vorgänge, die eine Ausgabe geschlossen hat (Unterlagen vorab); besprochen ist damit noch nichts.
function geplant(plaene=[],{heute='',ausgegeben=new Set()}={}){
  return plaene.filter(p=>p.state?.project?.entwurf!==true).flatMap(p=>(p.state?.tasks||[]).filter(t=>t&&iso(t.start)&&istGespraech(t)&&(t.status!=='Abgeschlossen'&&!t.actualEnd||ausgegeben.has(s(t.id)))&&(!heute||iso(t.start)>=plus(heute,-10))).map(t=>({plan:p.id,vorgang:s(t.id),datum:iso(t.start),titel:titelAus(t.name),art:artAus(t)}))).sort((a,b)=>a.datum.localeCompare(b.datum));
}

/* ---------- Wer dabei ist ---------- */
// → [{name,rolle:'team'|'auftraggeber'|'fachplaner'|…,disziplin,person}]; person: Konto im Office, nur beim Team
function runde({art='auftraggeber',kreis=[],team=[],ich=''}={}){
  const l=team.filter(m=>m.id===ich).map(m=>({name:m.name,rolle:'team',person:m.id}));
  for(const e of kreis){const d=E().code(e.disziplin);if(art==='auftraggeber'?e.rolle==='auftraggeber':art==='fachplaner'?e.rolle==='fachplaner'&&e.beauftragt!==false:false)l.push({name:e.name,rolle:e.rolle,...(d?{disziplin:d}:{})})}
  return l;
}
// Von Hand dazugenommen: «Haustechnik Lang» ist die Haustechnik, und was mit ihr offen ist, steht gleich da.
function alsGast(name){const n=s(name).trim(),d=E().disziplinAus([[n,1]]);return /^(auftraggeber|bauherr)/i.test(n)?{name:n,rolle:'auftraggeber'}:d&&d!=='AG'?{name:n,rolle:'fachplaner',disziplin:d}:{name:n,rolle:'sonstige'}}
const codes=mit=>new Set(mit.map(p=>E().code(p.disziplin)).filter(Boolean)),mitAG=mit=>mit.some(p=>p.rolle==='auftraggeber');

/* ---------- Die Tagesordnung ---------- */
const REIHE={rueckmeldung:1,entscheidung:2,projekt:2.5,klaerung:3,fehlt:4,frage:5,eigen:6,aufgabe:7,termine:9},NAME={rueckmeldung:'Rückmeldung',entscheidung:'Entscheidung',projekt:'Zum Projekt',klaerung:'Klärung',fehlt:'Beitrag',frage:'Frage',aufgabe:'Aus dem letzten Gespräch',eigen:'Punkt',termine:'Termine'};
// Was vom Projektbeginn offen ist («Braucht Sie»), in Worten für den Auftraggeber. Was nur das Büro angeht, steht nicht hier und kommt nicht vor.
const ZUM_PROJEKT={'angabe:aufgabe':'Aufgabe und Raumprogramm','angabe:kostenvorgabe':'Kostenvorgabe, und was sie enthält','angabe:kostenvorgabe:basis':'Kostenvorgabe: netto oder brutto','angabe:kostenvorgabe:umfang':'Kostenvorgabe: was sie enthält','angabe:termine':'Terminwünsche und feste Tage',
  'angabe:ort':'Grundstück: Adresse und Flurstück','angabe:baurecht':'Baurecht: was zum Grundstück bekannt ist','angabe:entscheidung':'Wer entscheidet, und wie oft wir uns treffen','angabe:fachplaner':'Fachplaner: wer schon beauftragt ist','angabe:leitidee':'Was Ihnen an diesem Haus wichtig ist',
  'voraus:vermessung':'Lage- und Höhenplan: ob es einen aktuellen gibt','voraus:baugrund':'Baugrund: ob es ein Gutachten gibt','voraus:dienstbarkeiten':'Grundbuch, Baulasten und Leitungen auf dem Grundstück','voraus:schadstoffe':'Bestand: ob er auf Schadstoffe untersucht ist','voraus:netzanschluss':'Stromanschluss und die nötige Leistung',
  'voraus:foerderung':'Förderung: ob eine gewünscht ist','voraus:baumschutz':'Bäume auf dem Grundstück'};
/* Die beiden ersten Gespräche der LPH 3 haben im Büro eine feste Tagesordnung: den Projektauftakt (Projektstartvermerk, TOP zu M00) und das Kick-off
   (Teil A). Hier stehen ihre Punkte, wie sie in einer Einladung stehen können, ohne Codes. top: die Nummer dort; offen: Fragen zum Projekt, die
   darin aufgehen. «Nächste Schritte» sind die nächsten Termine. Ein Test vergleicht beides mit der Bürovorlage. */
const STANDARD={auftakt:[{top:'1',titel:'Ziele der Entwurfsplanung, Ergebnis der Vorplanung',offen:['angabe:aufgabe','angabe:leitidee']},{top:'2',titel:'Freigabe der Vorplanung, Änderungswünsche'},{top:'3',titel:'Leistungsumfang: was vereinbart ist und was nicht'},
    {top:'4',titel:'Kostenvorgabe und Kostenschätzung',offen:['angabe:kostenvorgabe','angabe:kostenvorgabe:basis','angabe:kostenvorgabe:umfang']},{top:'5',titel:'Terminplan: Meilensteine und Ihre Prüffristen',offen:['angabe:termine']},{top:'6',titel:'Fachplaner: wer gebraucht wird und wer schon beauftragt ist',offen:['angabe:fachplaner']},
    {top:'7',titel:'Entscheidungswege: wer entscheidet, in welcher Form, mit welchen Fristen',offen:['angabe:entscheidung']},{top:'8',titel:'Bemusterung und Qualitäten'}],
  kickoff:[{top:'1',titel:'Projekt, Entwurf und Planungsziele'},{top:'2',titel:'Kostenvorgabe und Terminplan',beitraege:true},{top:'3',titel:'Lieferumfang je Disziplin: Pläne, Schemata, Berechnungen, Kosten, Texte'},{top:'4',titel:'Kostenbeitrag je Disziplin: Kostengruppen, Gliederungstiefe, Preisstand'},{top:'5',titel:'Schnittstellen Punkt für Punkt: offene Zuständigkeiten entscheiden'},
    {top:'6',titel:'Ihre Rückfragen zu den Planungsgrundlagen'},{top:'7',titel:'Austausch: Dateiformate, Nullpunkt, Planstände und Index'},{top:'8',titel:'Abstimmungen mit Behörden'},{top:'9',titel:'Wie oft wir uns abstimmen, und auf welchem Weg'}]};
/* mit: die Runde; listen: {entscheidungsliste,klaerungsliste,fragenliste} mit [{id,nr,daten}]; erwartet: eingang-kern.js; veraltet:
   [{disziplin,text}]; offen: offene Fragen zum Projekt (office_projekt_fragen), im Auftaktgespräch vorn; ausgaben: office_ausgaben; plaene: Terminpläne; aufgaben: offene Aufgaben früherer Gespräche; termin: Meilenstein → Datum.
   → {punkte:[…], weitere:[…]}: vorn, was fällig ist oder vorliegt; der Rest steht bereit. */
function tagesordnung({mit=[],listen={},datum='',heute='',termin=v=>iso(v),erwartet=[],veraltet=[],ausgaben=[],plaene=[],aufgaben=[],letzte='',vorgang='',offen=[]}={}){
  const d0=datum||heute,wie=vorgang?plaene.flatMap(p=>p.state?.tasks||[]).filter(t=>s(t?.id)===vorgang).map(t=>s(t.name)).join(' '):'',fest=mitAG(mit)&&/projektauftakt/i.test(wie)?'auftakt':/kick-?off/i.test(wie)&&codes(mit).size?'kickoff':'',ag=mitAG(mit),da=codes(mit),l=[],dazu=(id,art,gewicht,x)=>l.push({id,art,gewicht,...x}),frist=b=>!b?null:(Date.parse(b)-Date.parse(d0))/864e5,namen=new Set(mit.map(p=>p.name));
  const letzteAusgabe=ausgaben.filter(a=>a.status==='ausgegeben'&&iso(a.datum)<=d0&&iso(a.datum)>=plus(d0,-60)&&(!letzte||iso(a.datum)>=letzte)&&(a.empfaenger||[]).some(e=>namen.has(e.name)||ag&&e.rolle==='auftraggeber')).sort((x,y)=>s(y.datum).localeCompare(s(x.datum)))[0];
  if(letzteAusgabe)dazu('r:'+letzteAusgabe.id,'rueckmeldung',92,{titel:'Rückmeldung zu '+zitat(A().kurzTitel(letzteAusgabe.titel))+' vom '+tag(letzteAusgabe.datum),text:''});
  if(ag)for(const z of listen.entscheidungsliste||[]){const d=z.daten||{};if(!/^(vorgelegt|vorbereitet|vertagt|)$/.test(s(d.status))||!s(d.thema||d.frage).trim())continue;const am=ET()?.vorgangZu({termin:d.termin},freigegeben(plaene)),b=termin(d.bis)||(am?iso(am.t.end||am.t.start):''),n=frist(b);
    dazu('e:'+z.id,'entscheidung',n!==null&&n<=14?90:d.status==='vorgelegt'?84:n!==null&&n<=35?60:42,{titel:s(d.thema).trim()||kurz(d.frage),text:s(d.thema).trim()?kurz(d.frage,300):'',bis:b,optionen:(Array.isArray(d.optionen)?d.optionen:[]).filter(o=>s(o?.text||o?.produkt).trim()).map(o=>({id:s(o.id),text:kurz(o.text||o.produkt,160)})),empfehlung:s(d.empfehlung),...(am?{code:s(d.termin).trim()}:/^M\d{2}[A-Z]?$/.test(s(d.bis).trim())?{code:s(d.bis).trim()}:{}),nr:z.nr})}
  for(const z of listen.klaerungsliste||[]){const d=z.daten||{};if(!/^(offen|in Klärung|Vorbehalt|Entscheidungspunkt|)$/.test(s(d.status))||!s(d.sachverhalt).trim())continue;const dabei=Array.isArray(d.disziplinen)?d.disziplinen:[],betrifft=[d.verantwortlich,...dabei].map(E().code);
    if(!(betrifft.some(x=>x&&da.has(x))||ag&&(d.ag==='ja'||d.verantwortlich==='AG'||dabei.includes('AG')||d.status==='Entscheidungspunkt')))continue;const b=iso(d.frist),n=frist(b);dazu('k:'+z.id,'klaerung',n!==null&&n<=14?80:n===null?56:46,{titel:s(d.ort).trim()&&!glatt(d.sachverhalt).startsWith(glatt(d.ort))?kurz(d.ort,60)+': '+kurz(d.sachverhalt,120):kurz(d.sachverhalt,170),text:s(d.loesung).trim()?'Vorschlag: '+kurz(d.loesung,240):'',bis:b,disziplin:E().code(d.verantwortlich),nr:z.nr})}
  // Die feste Tagesordnung des Büros, und was vom Projektbeginn offen ist: im Auftakt vorn, später bei den weiteren Punkten.
  const darin=new Set();(STANDARD[fest]||[]).forEach((x,i)=>{const q=offen.filter(f=>(x.offen||[]).includes(f.schluessel)),a=x.beitraege?iso(termin('M03')):'',e=x.beitraege?iso(termin('M07')):'';q.forEach(f=>darin.add(f.id));
    dazu('s:'+fest+':'+x.top,'projekt',75-i/10,{titel:x.titel+(a?'; Ihre Beiträge zum Arbeitsstand 01 bis '+tag(a)+(e?', abgestimmt bis '+tag(e):''):''),text:q.map(f=>s(f.titel)).join(' ')})});
  if(ag)for(const x of offen)if(ZUM_PROJEKT[x.schluessel]&&!darin.has(x.id))dazu('p:'+x.id,'projekt',(fest==='auftakt'?60:30)+(Number(x.gewicht)||0)/10,{titel:ZUM_PROJEKT[x.schluessel],text:s(x.titel)});
  for(const x of erwartet){if(!da.has(x.disziplin))continue;const n=frist(x.datum);if(!x.fehlt&&(n===null||n>10))continue;dazu('x:'+x.disziplin+':'+x.stand,'fehlt',76,{titel:(E().NAME[x.disziplin]||x.disziplin)+': '+(x.fehlt?'es fehlt noch '+s(x.fehlt).replace(/\s*·\s*angemahnt.*$/i,''):x.stand==='endstand'?'abgestimmter Beitrag':'Beitrag zum Arbeitsstand 01'),text:x.fehlt||!x.datum?'':'vereinbart zum '+tag(x.datum),bis:x.datum,disziplin:x.disziplin})}
  for(const x of veraltet)if(da.has(x.disziplin))dazu('v:'+x.disziplin,'fehlt',78,{titel:(E().NAME[x.disziplin]||x.disziplin)+' zeichnet auf einem alten Stand',text:s(x.text),disziplin:x.disziplin});
  for(const z of listen.fragenliste||[]){const d=z.daten||{},c=E().code(d.disziplin);if(!/^(offen|Termin vereinbart|)$/.test(s(d.status))||!s(d.frage).trim()||!(c&&da.has(c)))continue;const b=termin(d.bis),n=frist(b);dazu('f:'+z.id,'frage',n!==null&&n<=7?66:36,{titel:kurz(d.frage,200),text:'',bis:b,disziplin:c,nr:z.nr})}
  // Allein spricht niemand: Eigenes und die nächsten Termine kommen erst, wenn jemand dabei ist.
  const jemand=mit.length>1;if(jemand)for(const t of aufgaben)dazu('a:'+t.id,'aufgabe',62,{titel:kurz(t.title,170),text:'',bis:iso(t.due_date)});
  const naechste=plaene.filter(p=>p.state?.project?.entwurf!==true).flatMap(p=>p.state?.tasks||[]).filter(t=>t&&t.type==='milestone'&&s(t.id)!==vorgang&&iso(t.start)>d0&&iso(t.start)<=plus(d0,42)&&t.status!=='Abgeschlossen').sort((x,y)=>s(x.start).localeCompare(s(y.start))).slice(0,6);
  if(jemand&&naechste.length)dazu('t','termine',58,{titel:'Nächste Termine',text:naechste.map(t=>tag(iso(t.start)).slice(0,6)+' '+gross(kurz(s(t.name).replace(/^M\d{2}[A-Z]?\s*·\s*/,''),90))).join('; ')});
  const nach=(x,y)=>REIHE[x.art]-REIHE[y.art]||(x.bis?0:1)-(y.bis?0:1)||s(x.bis).localeCompare(s(y.bis))||y.gewicht-x.gewicht,vorn=l.filter(p=>p.gewicht>=56).sort((x,y)=>y.gewicht-x.gewicht).slice(0,fest?18:14);
  return {punkte:vorn.sort(nach),weitere:l.filter(p=>!vorn.includes(p)).sort(nach)};
}

/* ---------- Was ein späterer Tag für den Terminplan heißt ----------
   Nur, wenn die Entscheidung im Terminplan an einem Vorgang hängt: verknüpft («<Terminplan>/<Vorgang>») oder über einen Meilenstein («M05»). Gerechnet wird mit dem Netzplan des Terminplans (planung:
   terminplan-planning.js), nur lesend. Ist er in sich nicht stimmig, steht nichts da. */
function amMeilenstein(plaene,code){
  if(s(code).includes('/')){const v=ET()?.vorgangZu({termin:code},freigegeben(plaene));return v?{state:v.plan.state,t:v.t}:null}
  for(const p of plaene)if(p.state?.project?.entwurf!==true)for(const t of p.state?.tasks||[])if(t?.type==='milestone'&&code&&new RegExp('^'+code+'(?![A-Za-z0-9])').test(s(t.name).trim())&&iso(t.end||t.start))return {state:p.state,t};return null}
function verschoben(m,tage,planung){
  const r=planung?.simulateFinishDelay?.(m.state,m.t.id,tage);if(!r?.valid)return null;const art=new Map(m.state.tasks.map(t=>[t.id,t.type])),l=r.changedSuccessors.filter(x=>art.get(x.id)==='milestone').map(x=>({name:A().kurzTitel(ohneCode(x.name)),vorher:x.before.end,nachher:x.after.end})).sort((a,b)=>a.vorher.localeCompare(b.vorher));
  // Was nur vielleicht kommt («Optionaler Folgeplanlauf»), ist nicht das Ende.
  return {erste:l[0]||null,letzte:l.filter(x=>!/^optional/i.test(x.name)).at(-1)||l.at(-1)||null,ende:r.projectFinishDeltaAT>0};
}
/* Wie viele Arbeitstage ein Vorgang warten kann, bevor etwas nachrückt; null, wenn im Terminplan nichts an ihm hängt: Dieselbe Regel steht in
   projekt-check-kern.js, mit Begründung; ein Test vergleicht beide. */
function wartezeit(state,t,netz){
  const n=netz?.valid?netz.byId[t.id]?.totalFloatAT??null:null,alle=Array.isArray(state?.tasks)?state.tasks:[];if(n===null||n<=0)return n;
  if(iso(t.deadline)||iso(t.protectedDate)||alle.some(x=>(Array.isArray(x?.dependencies)?x.dependencies:[]).some(a=>s(a?.pred)===s(t.id))))return n;
  if(t.schritt!=='strategie_freigabe')return null;
  const lv=alle.filter(x=>x?.schritt==='lv'&&iso(x.start)).map(x=>iso(x.start)).sort()[0],tage=netz.calendar?.index,a=tage?.get(iso(t.end||t.start)),b=tage?.get(lv);
  return a===undefined||b===undefined?null:Math.max(0,Math.min(n,b-a-1));
}
// Vorher: wie lange die Entscheidung warten kann, und was als Erstes von ihr abhängt → {puffer,haengtAb}|null
function spielraum({plaene=[],code='',planung=null}={}){
  const m=amMeilenstein(plaene,code);if(!m||m.t.status==='Abgeschlossen'||m.t.actualEnd)return null;let n=null;try{n=wartezeit(m.state,m.t,planung?.analyze?.(m.state))}catch{}
  return n===null?null:{puffer:Math.max(0,n),haengtAb:n>0?null:verschoben(m,1,planung)?.erste||null};
}
/* Danach: Die Entscheidung kommt erst am Tag «bis». Der Terminplan bleibt, wie er freigegeben ist (Edgar Martínez, 22.12.2026: «se trabaja
   sobre ese terminplan y ya no se mueve»); gesagt wird, was daraus folgt, wenn es sich nicht aufholen lässt.
   → {text,protokoll}|null; protokoll ist leer, wenn es nur das Büro angeht: Puffer nennt das Office niemandem draußen. */
function folge({plaene=[],code='',bis='',planung=null}={}){
  const m=amMeilenstein(plaene,code),von=m&&iso(m.t.end||m.t.start);if(!m||!iso(bis)||bis<=von)return null;let frei;try{frei=planung.calendarOf(m.state)}catch{return null}
  const werktag=i=>{const w=new Date(i+'T12:00:00Z').getUTCDay();return w>0&&w<6&&!frei.has(i)};let n=0,i=von;while(i<bis&&n<131){i=plus(i,1);if(werktag(i))n++}while(!werktag(i)){i=plus(i,1);if(werktag(i))n++}if(!n)return null;
  const r=verschoben(m,n,planung);if(!r)return null;const satz=x=>'Lässt sich das nicht aufholen, kommt '+zitat(x.name)+' am '+tag(x.nachher)+' statt am '+tag(x.vorher),beide=t=>({text:t,protokoll:t});
  if(r.ende)return beide(r.letzte?satz(r.letzte)+'.':'Lässt sich das nicht aufholen, endet der Terminplan am '+tag(i)+' statt am '+tag(von)+'.');
  return r.erste?{text:satz(r.erste)+'; das Ende hält.',protokoll:satz(r.erste)+'.'}:{text:'Der Terminplan fängt das auf.',protokoll:''};
}

/* ---------- Einladung ---------- */
const anrede=mit=>{const n=mit.length===1?s(mit[0].ansprechpartner||mit[0].name).trim():'';return /^(Herr|Frau|Familie)\s/.test(n)?'Guten Tag '+n+',':'Guten Tag,'},gaeste=mit=>mit.filter(p=>p.rolle!=='team'),gruss=ich=>['','Mit freundlichen Grüßen',s(ich),'Titus Bernhard Architekten'];
const wannText=b=>{const o=s(b.ort).trim();return 'Am '+wochentag(b.datum)+', '+tag(b.datum)+(s(b.zeit)?', um '+s(b.zeit).slice(0,5)+' Uhr':'')+(o?' ('+o+')':s(b.zeit)?'':',')};
/* b: {titel,datum,zeit,ort,mit,punkte,projekt,ich} */
// Mehrere Entscheidungen, aber nur an einer hängt es: Dann steht ihre Nummer dabei.
const haengt=(h,l,en)=>h?(en.length===1?' Davon':' Von Punkt '+(l.findIndex(p=>p.id===h.punkt)+1))+' hängt '+zitat(h.name)+' am '+tag(h.vorher)+' ab.':'';
function einladung(b){
  // Was nur das Büro betrifft (eigene Aufgaben, unsere Termine), steht nicht in der Einladung.
  const g=gaeste(b.mit||[]),l=(b.punkte||[]).filter(p=>!/^(aufgabe|termine)$/.test(p.art)),en=l.filter(p=>p.art==='entscheidung'),z=[anrede(g),'',wannText(b)+' sprechen wir über '+zitat(b.projekt)+'.'+(l.length?' Das möchten wir mit Ihnen klären:':''),''];
  l.forEach((p,i)=>z.push((i+1)+'. '+(p.art==='rueckmeldung'?'Ihre ':'')+p.titel+(p.art!=='entscheidung'?'':/\?$/.test(p.text)&&p.text.length<120?': '+p.text:p.optionen?.length>1?': '+p.optionen.map(o=>o.text).join(' / '):'')));
  if(en.length&&mitAG(g))z.push('','Bitte bringen Sie '+(en.length===1?'zu Punkt '+(l.indexOf(en[0])+1)+' Ihre Entscheidung mit':'zu den Punkten '+auf(en.map(p=>String(l.indexOf(p)+1)),12)+' Ihre Entscheidungen mit')+'.'+haengt(b.haengtAb,l,en)+' Fehlt Ihnen dafür etwas, sagen Sie uns bitte vorher Bescheid.');
  else if(!l.length)z.push('Was möchten Sie besprechen? Schreiben Sie es uns bitte kurz, dann bereiten wir es vor.');
  else z.push('',(l.some(p=>/^s:kickoff/.test(p.id))?'Bitte bringen Sie Ihre Rückfragen, den Lieferumfang, den Sie vorsehen, und Ihre Terminzusagen mit. ':l.some(p=>/^p:/.test(p.id))?'Was Sie zum Grundstück und zum Bestand schon haben (Pläne, Gutachten, Bescheide), bringen Sie bitte mit oder schicken es vorab. ':'')+'Fehlt etwas? Schreiben Sie uns bitte kurz, dann nehmen wir es dazu.');
  z.push(...gruss(b.ich));
  return {betreff:[b.projekt,b.titel,wochentag(b.datum).slice(0,2)+' '+tag(b.datum)+(s(b.zeit)?', '+s(b.zeit).slice(0,5)+' Uhr':'')].filter(Boolean).join(' · '),text:z.join('\n')};
}
// Der Termin als Kalenderdatei; von und bis als Zeitpunkte (Date), damit die Zeitzone stimmt
function kalender(b,{von,bis,id=''}){
  const t=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d+/,''),f=x=>s(x).replace(/\\/g,'\\\\').replace(/([,;])/g,'\\$1').replace(/\n/g,'\\n'),falte=z=>{const o=[];let r=z;while(new TextEncoder().encode(r).length>74){let n=60;while(new TextEncoder().encode(r.slice(0,n)).length>72)n--;o.push(r.slice(0,n));r=' '+r.slice(n)}o.push(r);return o.join('\r\n')};
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//TBA Office//DE','METHOD:PUBLISH','BEGIN:VEVENT','UID:'+id+'@tba-office','DTSTAMP:'+t(new Date(von)),'DTSTART:'+t(von),'DTEND:'+t(bis),'SUMMARY:'+f([b.titel,b.projekt].filter(Boolean).join(' · ')),...(s(b.ort).trim()?['LOCATION:'+f(b.ort)]:[]),'DESCRIPTION:'+f((b.punkte||[]).map((p,i)=>(i+1)+'. '+p.titel).join('\n')),'END:VEVENT','END:VCALENDAR',''].map(falte).join('\r\n');
}

/* ---------- Ergebnisse ---------- */
const STATUS={entschieden:'entschieden',geklaert:'geklärt',offen:'offen',vertagt:'vertagt',besprochen:'besprochen'};
// Welche Ergebnisse zu einem Punkt passen; nur zu einer Entscheidung lässt sich etwas entscheiden.
const wahl=p=>p.art==='entscheidung'?['entschieden','vertagt','offen']:p.art==='termine'||p.art==='rueckmeldung'||p.art==='eigen'||/^s:/.test(s(p.id))?['besprochen','offen']:['geklaert','offen'];
/* Die Antwort der KI in die Punkte legen: nur bekannte Punkte, nur passende Ergebnisse. Was jemand von Hand eingetragen hat, bleibt.
   → {punkte, neu, unklar, zusammenfassung} */
function uebernehme(b,a={}){
  const je=new Map((a.punkte||[]).map(x=>[x.id,x])),punkte=(b.punkte||[]).map(p=>{const x=je.get(p.id);if(!x||p.erg?.hand)return p;const st=wahl(p).includes(x.status)?x.status:wahl(p).includes('besprochen')?'besprochen':'offen',o=p.optionen?.find(q=>q.id===x.option);return {...p,erg:{status:st,text:s(x.ergebnis).trim(),option:st==='entschieden'&&o?o.id:'',wer:s(x.wer),bis:iso(x.bis),beleg:s(x.beleg),...(x.von_ihnen?{vonIhnen:s(x.von_ihnen)}:{}),...(x.ohne_beleg?{ohneBeleg:true}:{})}}});
  const alt=(b.neu||[]).filter(n=>n.hand),neu=[...alt,...(a.neu||[]).filter(n=>s(n.titel).trim()&&!alt.some(q=>glatt(q.titel)===glatt(n.titel))).map((n,i)=>({id:'n'+(b.lauf||0)+'-'+i,art:n.art,titel:s(n.titel).trim(),text:s(n.text).trim(),wer:s(n.wer),disziplin:s(n.disziplin),bis:iso(n.bis),beleg:s(n.beleg),...(n.von_ihnen?{vonIhnen:s(n.von_ihnen)}:{}),...(n.ohne_beleg?{ohneBeleg:true}:{})}))];
  return {punkte,neu,unklar:(a.unklar||[]).map(s).filter(Boolean).slice(0,12),zusammenfassung:s(a.zusammenfassung).trim()};
}
const optionText=p=>{const o=p.optionen?.find(q=>q.id===p.erg?.option);return o?o.id+': '+o.text:''};
const satz=t=>t?punktSatz(gross(t)):'';
// Was der Text über die Variante hinaus sagt; steht alles schon in ihr, nichts
const mehrAls=(t,o)=>{const da=new Set(glatt(o).split(' '));return glatt(t).split(' ').some(w=>w&&!da.has(w))?s(t).trim():''};
const ergebnisText=p=>{const g=p.erg;if(!g)return '';const o=optionText(p).replace(/^([A-H]): (.*)$/,'$2 (Variante $1)');return g.status==='entschieden'?'Entschieden: '+[o&&punktSatz(o),satz(mehrAls(g.text,o))].filter(Boolean).join(' '):g.status==='vertagt'?'Vertagt'+(g.bis?' bis '+tag(g.bis):'')+'.'+(g.text?' '+satz(g.text):''):satz(g.text)||(g.status==='geklaert'?'Geklärt.':g.status==='offen'?'Offen.':'')};
// Entschieden, aber es steht nicht da, was: so nimmt es die Entscheidungsliste nicht an.
const unfertig=b=>(b.punkte||[]).filter(p=>p.erg?.status==='entschieden'&&!optionText(p)&&!s(p.erg.text).trim());
const hat=p=>!!p.erg&&(!!ergebnisText(p)||p.erg.status==='entschieden');

/* ---------- Protokoll ---------- */
const NEU={aufgabe:'Aufgabe',klaerung:'Zu klären',entscheidung:'Zu entscheiden',frage:'Frage',festlegung:'Festgelegt'},punktSatz=t=>/[.!?:]$/.test(s(t).trim())?s(t).trim():s(t).trim()+'.';
function kapitel(b){
  const l=(b.punkte||[]).filter(hat).map((p,i)=>({nr:String(i+1),thema:p.titel,ergebnis:ergebnisText(p),wer:s(p.erg.wer),bis:p.erg.status==='entschieden'?'':iso(p.erg.bis)})),ohne=(b.punkte||[]).filter(p=>!hat(p)&&p.art!=='termine');
  for(const n of b.neu||[])l.push({nr:String(l.length+1),thema:(NEU[n.art]||'')+': '+n.titel,ergebnis:s(n.text),wer:s(n.wer)||(n.disziplin?E().NAME[E().code(n.disziplin)]||'':''),bis:iso(n.bis)});return {zeilen:l,ohne};
}
/* A4 hoch: Kopf, wer dabei war, die Punkte als Tabelle. PB: pdf-blatt.js. → Bytes */
function protokollBlatt(b,PB){
  const {zeilen,ohne}=kapitel(b),B=595.28,H=841.89,R=48,innen=B-2*R,xs=[R,R+26,R+26+314,R+26+314+66],br=[20,304,60,innen-26-314-66],g=9.5,zh=12.6,seiten=[];let p,y;const T=(x,yy,t,o={})=>p.teile.push({art:'text',x,y:yy,s:t,g,...o}),L=(yy,o={})=>p.teile.push({art:'linie',x1:R,y1:yy,x2:B-R,y2:yy,dick:.4,farbe:.8,...o});
  const kopfzeile=()=>{T(xs[0],y,'Nr',{g:7.5,farbe:.42});T(xs[1],y,'Thema und Ergebnis',{g:7.5,farbe:.42});T(xs[2],y,'Wer',{g:7.5,farbe:.42});T(xs[3],y,'Bis',{g:7.5,farbe:.42});y+=6;L(y,{dick:.8,farbe:0});y+=15},seite=erste=>{p={breite:B,hoehe:H,teile:[]};seiten.push(p);y=R+4;T(R,y,'Titus Bernhard Architekten',{g:10,fett:true});const r=s(b.projekt);T(B-R-PB.weite(r,10),y,r,{g:10});if(!erste){y+=30;kopfzeile()}};
  seite(true);y+=44;T(R,y,s(b.titel)||'Protokoll',{g:19,fett:true});y+=20;T(R,y,'Protokoll vom '+tag(b.datum)+(s(b.zeit)?', '+s(b.zeit).slice(0,5)+' Uhr':'')+(s(b.ort).trim()?' · '+s(b.ort).trim():''),{g:10.5,farbe:.3});y+=26;
  for(const [k,v] of [['Dabei',(b.mit||[]).map(q=>q.name).join(', ')],['Aufgestellt',s(b.ich)]])if(v){T(R,y,k,{g:8.5,farbe:.42});for(const z of PB.umbruch(v,innen-80,g)){T(R+80,y,z);y+=zh}y+=3}
  if(s(b.zusammenfassung).trim()){y+=8;for(const z of PB.umbruch(b.zusammenfassung,innen,10)){T(R,y,z,{g:10});y+=13.6}}y+=22;kopfzeile();
  for(const z of zeilen){const t=PB.umbruch(z.thema,br[1],g,true),e=z.ergebnis?PB.umbruch(z.ergebnis,br[1],g):[],w=PB.umbruch(z.wer,br[2],8.5),hoch=Math.max(t.length+e.length,w.length)*zh;if(y+Math.min(hoch,300)>H-R-34)seite(false);T(xs[0],y,z.nr);w.forEach((q,i)=>q&&T(xs[2],y+i*zh,q,{g:8.5}));if(z.bis)T(xs[3],y,tag(z.bis),{g:8.5});for(const [i,q] of [...t.map(q=>[1,q]),...e.map(q=>[0,q])]){if(y>H-R-24){seite(false)}T(xs[1],y,q,{fett:!!i});y+=zh}y=Math.max(y,y+(w.length-t.length-e.length)*zh);y+=-zh+6;L(y);y+=15}
  const plan=b.angekuendigt!==false,te=plan&&(b.punkte||[]).find(q=>q.art==='termine'&&!hat(q)),schluss=[te&&'Nächste Termine: '+te.text+'.',plan&&ohne.length&&'Nicht besprochen: '+auf(ohne.map(q=>q.titel),12)+'.',iso(b.einwaende)&&'Einwände bitte bis zum '+tag(b.einwaende)+'. Danach gilt das Protokoll als bestätigt.'].filter(Boolean);
  for(const t of schluss){y+=4;for(const z of PB.umbruch(t,innen,9)){if(y>H-R-10)seite(false);T(R,y,z,{g:9,farbe:.3});y+=12}}
  seiten.forEach((q,i)=>{const t='Seite '+(i+1)+' von '+seiten.length;q.teile.push({art:'text',x:B-R-PB.weite(t,8),y:H-R+12,s:t,g:8,farbe:.42})});return PB.pdf(seiten,{titel:['Protokoll',b.titel,tag(b.datum)].filter(Boolean).join(' · ')});
}
// Die Nachricht dazu: das Wichtigste in ein paar Zeilen, das Protokoll liegt bei. Nach Empfänger geordnet: was wir von ihnen brauchen, was
// wir übernehmen (auch, was wir mit jemandem klären, der nicht dabei war), was offen ist.
function nachricht(b){
  const g=gaeste(b.mit||[]),ag=mitAG(g),namen=new Set(g.map(p=>glatt(p.name))),da=codes(g),ihre=n=>s(n.wer).trim()?namen.has(glatt(n.wer))||ag&&/^(ag|bauherr\p{L}*|auftraggeber\p{L}*)$/iu.test(s(n.wer).trim()):!!E().code(n.disziplin)&&(da.has(E().code(n.disziplin))||ag&&E().code(n.disziplin)==='AG');
  const pu=b.punkte||[],neu=b.neu||[],en=pu.filter(p=>p.erg?.status==='entschieden'),of=pu.filter(p=>['offen','vertagt'].includes(p.erg?.status)&&(p.erg.text||p.erg.bis||p.erg.wer)),dran=of.filter(p=>s(p.erg.wer).trim()&&ihre(p.erg)),tun=neu.filter(n=>/^(aufgabe|klaerung|frage)$/.test(n.art)),bis=x=>iso(x)?', bis '+tag(x):'',satzOhne=t=>kurz(t,170).replace(/\.$/,''),dazu=t=>/[?!.]$/.test(t)?t+' ':t.includes(': ')?t+'. ':t+': ';
  const alsPunkt=p=>(p.erg.text?dazu(p.titel)+satzOhne(p.erg.text):p.titel)+bis(p.erg.bis),alsNeu=n=>n.titel+bis(n.bis),z=[anrede(g),'',b.optionen?.vorlage?.nachricht?'vielen Dank für Ihre E-Mail vom '+tag(b.datum)+'. So halten wir es fest:':'vielen Dank für das Gespräch vom '+tag(b.datum)+'. Das Protokoll liegt bei; das Wichtigste daraus:'],block=(k,l)=>{if(l.length)z.push('',k,...l.map(t=>'– '+t))};
  block(en.length===1?'Entschieden ist:':'Entschieden sind:',en.map(p=>dazu(p.titel)+(optionText(p).replace(/^[A-H]: /,'')||satzOhne(p.erg.text))));
  // Was im Auftakt zum Projekt gesagt wurde (Kostenvorgabe, Freigabe der Vorplanung), gehört zum Wichtigsten.
  block('Besprochen haben wir:',pu.filter(p=>p.art==='projekt'&&/^(besprochen|geklaert)$/.test(p.erg?.status)&&s(p.erg.text).trim()).map(p=>dazu(p.titel)+satzOhne(p.erg.text)));block('Festgelegt:',neu.filter(n=>n.art==='festlegung').map(n=>n.titel));
  const ihrTeil=p=>p.erg.vonIhnen?p.erg.vonIhnen+bis(p.erg.bis):p.art==='entscheidung'?dazu(p.titel)+'Ihre Entscheidung'+(iso(p.erg.bis)?' bis '+tag(p.erg.bis):'')+(p.erg.text?'. '+gross(satzOhne(p.erg.text)):''):alsPunkt(p);
  // Geht sie an mehrere Büros, steht vor jeder Zeile, wen sie meint; an eines allein wäre das doppelt.
  const partei=(name,disziplin)=>{const p=g.find(q=>s(name).trim()&&glatt(q.name)===glatt(name)),c=E().code(p?p.disziplin:disziplin);return p?.rolle==='auftraggeber'||c==='AG'||!p&&ag&&/^(ag|bauherr\p{L}*|auftraggeber\p{L}*)$/iu.test(s(name).trim())?'Auftraggeber':E().NAME[c]||p?.name||s(name).trim()};
  const mehrere=new Set(g.map(p=>partei(p.name,p.disziplin))).size>1,fuer=(name,disziplin,t)=>mehrere&&partei(name,disziplin)?partei(name,disziplin)+': '+t:t;
  block('Von Ihnen brauchen wir:',[...dran.map(p=>fuer(p.erg.wer,p.disziplin,ihrTeil(p))),...tun.filter(ihre).map(n=>(n.vonIhnen||fuer(n.wer,n.disziplin,n.titel))+bis(n.bis))]);block('Wir kümmern uns um:',tun.filter(n=>!ihre(n)).map(alsNeu));
  block('Noch zu entscheiden:',neu.filter(n=>n.art==='entscheidung').map(n=>(n.text?dazu(n.titel)+satzOhne(n.text):n.titel)+bis(n.bis)));block('Offen geblieben:',of.filter(p=>!dran.includes(p)).map(alsPunkt));
  z.push('',iso(b.einwaende)?'Haben wir etwas falsch verstanden, sagen Sie es uns bitte bis zum '+tag(b.einwaende)+'.':'Haben wir etwas falsch verstanden, sagen Sie es uns bitte.',...gruss(b.ich));
  const v=b.optionen?.vorlage,alt=s(v?.name).trim();return {betreff:v?.nachricht&&alt?/^(aw|re|antwort):/i.test(alt)?alt:'AW: '+alt:[b.projekt,s(b.titel)||'Gespräch',tag(b.datum)].filter(Boolean).join(' · '),text:z.join('\n')};
}

/* ---------- Ein Protokoll, das jemand anderes geschrieben hat ---------- */
// Text einer PDF-Seite, Zeile für Zeile; texte: [{s,x,y,w,h}] mit dem Ursprung oben. Weite Lücken (Spalten einer Tabelle) werden « | ».
function zeilenAus(texte=[]){
  const z=[];for(const i of [...texte].sort((a,b)=>a.y-b.y||a.x-b.x)){const l=z.at(-1);if(l&&Math.abs(i.y-l.y)<=Math.max(2,(i.h||8)*.45))l.t.push(i);else z.push({y:i.y,t:[i]})}
  return z.map(({t})=>{let r='',vor=null;for(const i of t.sort((a,b)=>a.x-b.x)){const h=i.h||8,l=vor?i.x-(vor.x+(vor.w||0)):0;r+=(!vor?'':l>1.6*h?' | ':l>.12*h?' ':'')+i.s;vor=i}return r.replace(/\s+/g,' ').trim()}).filter(Boolean);
}
// Text aus dem XML eines Word-Dokuments: je Absatz eine Zeile, je Tabellenzeile eine Zeile; Gestrichenes und Feldbefehle nicht
const ZEICHEN={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"},wordText=x=>s(x).replace(/<w:(del|instrText|moveFrom)[ >][\s\S]*?<\/w:\1>/g,'').replace(/<w:tr[ >][\s\S]*?<\/w:tr>/g,r=>r.replace(/<\/w:p>/g,' ').replace(/<\/w:tc>(?=[\s\S]*<w:tc[ >])/g,' | ')+'\n').replace(/<\/w:p>|<w:br[^>]*>/g,'\n').replace(/<w:tab\/>/g,' ').replace(/<[^>]+>/g,'').replace(/&(?:#(\d+)|#x([0-9a-f]+)|(\w+));/gi,(m,d,h,n)=>d?String.fromCodePoint(+d):h?String.fromCodePoint(parseInt(h,16)):ZEICHEN[n]??m).split('\n').map(z=>z.replace(/[ \t\u00a0]+/g,' ').trim()).filter(Boolean).join('\n');
// Was das Schriftstück selbst sagt: ob es ein Protokoll ist, von welchem Tag, wer dabei war. Nichts davon wird geraten.
// Sieht aus wie das Protokoll eines Gesprächs, nicht wie das einer Messung, Prüfung oder Abnahme
const istProtokoll=n=>/niederschrift|aktennotiz|(?:gespr(?:ä|ae)chs|besprechungs|telefon)notiz|(?<!pr(?:ü|ue)f|mess|bohr|druck|sp(?:ü|ue)l|ramm|sondier|abnahme|(?:ü|ue)bergabe|inbetriebnahme|einbau|beton(?:ier)?)protokoll/i.test(s(n))&&/\.(pdf|docx)$/i.test(s(n).trim());
function schriftstueck(name,text,{heute='',kreis=[]}={}){
  const k=s(text).slice(0,2500),g=' '+glatt(k)+' ',p=n=>String(n).padStart(2,'0'),m=[...k.matchAll(/(?<!\d)(\d{1,2})\.\s?(\d{1,2})\.\s?(20\d{2})(?!\d)/g)].map(x=>x[3]+'-'+p(x[2])+'-'+p(x[1])).filter(x=>+x.slice(5,7)>=1&&+x.slice(5,7)<=12&&+x.slice(8)>=1&&+x.slice(8)<=31);
  return {protokoll:/protokoll|niederschrift|aktennotiz|gesprächsnotiz/i.test(s(name)+' '+k.slice(0,700)),datum:m.find(x=>!heute||x<=heute)||'',mit:kreis.filter(e=>glatt(e.name).length>3&&e.name!=='Auftraggeber'&&g.includes(' '+glatt(e.name)+' ')),titel:kurz(s(name).replace(/\.[a-z0-9]{2,5}$/i,'').replace(/[_]+/g,' '),120)};
}

/* ---------- Was beim Festhalten in die Register kommt ---------- */
/* b: Gespräch mit Ergebnissen; team: [{id,name}]; zeilen: Map id → Zeile der Listen; vorgang {plan,vorgang}|null; karten: Prüfpunkte.
   → die Aufträge für office_besprechung_festhalten */
function register(b,{team=[],zeilen=new Map(),karten=[]}={}){
  const quelle=kurz((s(b.titel)||'Gespräch')+' vom '+tag(b.datum),190),aus={datum:b.datum,entscheidungen:[],klaerungen:[],fragen:[],aufgaben:[],erledigt:[],termin:b.vorgang?{plan:b.vorgang.plan,vorgang:b.vorgang.vorgang}:null,punkte:[]},person=n=>team.find(m=>glatt(m.name)===glatt(n))||team.find(m=>glatt(n)&&glatt(m.name).split(' ').includes(glatt(n))),ag=(b.mit||[]).filter(p=>p.rolle==='auftraggeber').map(p=>p.name),wer=n=>{const c=(b.mit||[]).find(p=>glatt(p.name)===glatt(n));return c?.rolle==='auftraggeber'?'AG':E().code(c?.disziplin)||E().disziplinAus([[n,1]])};
  const klaerung=(titel,text,c,bis,eigene=false)=>aus.klaerungen.push({neu:true,daten:{runde:'',erfasst_am:b.datum,disziplinen:c?[c]:[],ort:'',plan:'',sachverhalt:[titel,s(text)].filter(Boolean).join('. ').slice(0,1500),loesung:'',verantwortlich:c||(eigene?'ARCH':''),frist:iso(bis),status:'offen',ag:c==='AG'?'ja':'nein',folgen:'',erledigt_am:'',protokoll:quelle}});
  const aufgabe=(titel,text,name,bis)=>{const m=person(name);aus.aufgaben.push({titel:kurz(titel,190),notiz:[text,'Aus: '+quelle+'.'].filter(Boolean).join('\n').slice(0,3900),bis:iso(bis)||null,wer:m?.id||null})};
  for(const p of b.punkte||[]){const g=p.erg;if(!hat(p))continue;const id=p.id.slice(2);
    if(p.art==='entscheidung'){const d=g.status==='entschieden'?{status:'entschieden',entschieden_am:b.datum,entscheidung:[optionText(p),mehrAls(g.text,optionText(p))].filter(Boolean).join(' – ').slice(0,1500),entscheider:auf(ag,4)||auf(gaeste(b.mit||[]).map(q=>q.name),3)}:g.status==='vertagt'?{status:'vertagt',...(iso(g.bis)?{bis:g.bis}:{})}:iso(g.bis)?{bis:g.bis}:null;if(d)aus.entscheidungen.push({zeile:id,daten:d})}
    else if(p.art==='klaerung'){const alt=s(zeilen.get(id)?.daten?.loesung).trim();aus.klaerungen.push({zeile:id,daten:g.status==='geklaert'?{status:'gelöst',erledigt_am:b.datum,loesung:g.text||alt,protokoll:quelle}:{status:'in Klärung',protokoll:quelle,...(iso(g.bis)?{frist:g.bis}:{}),...(g.text&&!alt?{loesung:g.text}:{})}})}
    else if(p.art==='frage')aus.fragen.push({zeile:id,daten:g.status==='geklaert'?{status:'beantwortet',antwort:g.text,beantwortet_am:b.datum,beantwortet_von:s(g.wer)||E().NAME[p.disziplin]||''}:{...(iso(g.bis)?{status:'Termin vereinbart',bis:g.bis}:{status:'offen'})}});
    else if(p.art==='aufgabe'&&g.status==='geklaert')aus.erledigt.push(id);
    // Offen zum Projekt, und jemand anderes kümmert sich darum: So bleibt es in der Klärungsliste stehen. Geklärtes liest das Office aus dem Protokoll.
    else if(p.art==='projekt'&&g.status==='offen'&&!person(g.wer)&&(wer(g.wer)||iso(g.bis)))klaerung(p.titel,g.text,wer(g.wer),g.bis);
    if(g.wer&&person(g.wer)&&p.art!=='aufgabe'&&g.status!=='entschieden'&&g.status!=='geklaert')aufgabe(p.titel,g.text,g.wer,g.bis)}
  for(const n of b.neu||[]){const c=wer(n.wer)||E().code(n.disziplin),t=s(n.titel);
    if(n.art==='aufgabe'&&(person(n.wer)||!c))aufgabe(t,s(n.text),n.wer,n.bis);
    else if(n.art==='aufgabe'||n.art==='klaerung')klaerung(t,n.text,c,n.bis,!!person(n.wer));
    else if(n.art==='entscheidung')aus.entscheidungen.push({neu:true,daten:{herkunft:quelle,thema:kurz(t,190),frage:s(n.text)||t,optionen:[{id:'A',text:''},{id:'B',text:''}],empfehlung:'',begruendung:'',festliegt:'',bis:iso(n.bis),status:'vorbereitet'}});
    else if(n.art==='frage')aus.fragen.push({neu:true,daten:{disziplin:c||'ALLE',wer:'Architektur → Fachplanung',thema:'',frage:[t,s(n.text)].filter(Boolean).join('. ').slice(0,1500),bis:iso(n.bis),status:'offen',bemerkung:quelle}})}
  // Prüfpunkte der Karte zu diesem Termin, die vom Protokoll sprechen: der Beleg steht dabei, den Haken setzt das Team.
  for(const k of karten)for(const q of k.checklist||[])if(!q.done&&/protokoll|festgehalten|dokumentiert/i.test(s(q.text)))aus.punkte.push({karte:k.id,id:q.id,done:false,beleg:('Protokoll vom '+tag(b.datum)+' im Desktop: '+[aus.entscheidungen.filter(x=>x.daten.status==='entschieden').length&&wahr(aus.entscheidungen.filter(x=>x.daten.status==='entschieden').length,'Entscheidung','Entscheidungen'),aus.aufgaben.length&&wahr(aus.aufgaben.length,'Aufgabe','Aufgaben'),(b.punkte||[]).filter(hat).length&&wahr((b.punkte||[]).filter(hat).length,'Punkt','Punkte')+' besprochen'].filter(Boolean).join(', ')+'.').slice(0,390)});
  return aus;
}
const entscheidet=r=>(r.entscheidungen||[]).some(x=>x.daten?.status==='entschieden');
function titelFuer(mit=[],datum='',heute=''){const g=gaeste(mit);return (datum&&datum>heute?'Besprechung':'Gespräch')+(g.length?' mit '+auf(g.map(p=>p.name.replace(/^Auftraggeber$/,'dem Auftraggeber')),3):'')}
const api={ZUM_PROJEKT,STANDARD,istGespraech,geplant,titelAus,artAus,runde,alsGast,tagesordnung,REIHE,NAME,STATUS,NEU,wahl,einladung,kalender,uebernehme,ergebnisText,optionText,hat,unfertig,kapitel,protokollBlatt,nachricht,register,entscheidet,titelFuer,wartezeit,spielraum,folge,zeilenAus,wordText,istProtokoll,schriftstueck,gaeste,mitAG,codes,kurz,wochentag,punktSatz};
root.TBA_BESPRECHUNG=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
