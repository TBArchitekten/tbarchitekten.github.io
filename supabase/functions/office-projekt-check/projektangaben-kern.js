/* TBA Office · Angaben zum Projekt (22.12.2026, Claude; Edgar Martínez: «hagámoslo así», ein Projekt beginnt vollständig,
   fast alles angenommen, und die Arbeit macht daraus Tatsachen). Die Fragen vom Projektbeginn, was sich aus einer Antwort
   schon ergibt, was offen bleibt und welche Ordner und Unterlagen dazugehören. Ohne DOM und ohne Netz: im Browser
   window.TBA_PROJEKTANGABEN, in Node module.exports (Tests). Gespeichert wird in office_projekt_angaben. */
(function(root){
'use strict';
const s=v=>v===null||v===undefined?'':String(v);
const ISO=/^\d{4}-\d{2}-\d{2}$/;
const tag=i=>ISO.test(s(i))?i.slice(8,10)+'.'+i.slice(5,7)+'.'+i.slice(0,4):'';
const AUFTRAGGEBER=[['privat','Privatperson oder Familie'],['firma','Unternehmen'],['bautraeger','Bauträger oder Investor'],['oeffentlich','Öffentliche Hand']];
const MASSNAHME=[['neubau','Neubau'],['umbau','Umbau'],['erweiterung','Erweiterung'],['sanierung','Sanierung']];
const NUTZUNG=[['villa','Villa'],['efh','Einfamilienhaus'],['mfh','Mehrfamilienhaus'],['buero','Büro und Gewerbe'],['oeffentlich','Öffentliches Gebäude'],['anderes','Anderes']];
const PHASEN=[['LPH2','LPH 1 und 2 · Grundlagen und Vorplanung'],['LPH3','LPH 3 · Entwurfsplanung'],['LPH4','LPH 4 · Genehmigungsplanung'],['LPH5','LPH 5 · Ausführungsplanung'],
  ['LPH6','LPH 6 und 7 · Vergabe'],['LPH8','LPH 8 · Objektüberwachung']];
const LAENDER=[['BY','Bayern'],['BW','Baden-Württemberg'],['BE','Berlin'],['BB','Brandenburg'],['HB','Bremen'],['HH','Hamburg'],['HE','Hessen'],['MV','Mecklenburg-Vorpommern'],['NI','Niedersachsen'],
  ['NW','Nordrhein-Westfalen'],['RP','Rheinland-Pfalz'],['SL','Saarland'],['SN','Sachsen'],['ST','Sachsen-Anhalt'],['SH','Schleswig-Holstein'],['TH','Thüringen'],['AT','Österreich'],['XX','Anderes Land']];
const KOSTENUMFANG=[['300_400','nur Bauwerk (KG 300 und 400)'],['200_700','Bauwerk, Außenanlagen und Nebenkosten (KG 200 bis 700)'],['gesamt','alles, auch das Grundstück']];
const BAURECHT=[['bplan','Bebauungsplan'],['34','Kein Bebauungsplan, Innenbereich (§ 34)'],['35','Außenbereich (§ 35)']];
const DISZIPLINEN=[['VER','Vermessung'],['BGR','Baugrund'],['TWP','Tragwerk'],['HLS','Heizung, Lüftung, Sanitär'],['ELT','Elektro'],['BPH','Bauphysik'],['BRS','Brandschutz'],['FRA','Freianlagen']];
const FACHSTAND=[['beauftragt','beauftragt'],['angefragt','angefragt'],['spaeter','später'],['nicht','nicht nötig']];
const name=(liste,k)=>(liste.find(x=>x[0]===s(k))||[])[1]||'';
const betrag=n=>Math.round(Number(n)||0).toString().replace(/\B(?=(\d{3})+(?!\d))/g,'.')+' €';
// «1.200.000», «1,2 Mio.», «850 T€» → Zahl in Euro; '' ist leer, null ungültig.
function leseBetrag(t){
  let x=s(t).trim().toLowerCase();if(!x)return '';
  const f=/mio|million/.test(x)?1e6:/\bt ?€|tsd|tausend/.test(x)?1e3:1;
  x=x.replace(/[^0-9.,]/g,'');if(!x)return null;
  x=/,\d{1,2}$/.test(x)||(f>1&&x.includes(','))?x.replace(/\./g,'').replace(',','.'):f>1&&/^\d+\.\d+$/.test(x)?x:x.replace(/[.,]/g,'');
  const n=Number(x)*f;return Number.isFinite(n)&&n>0?Math.round(n):null;
}

/* Eine Frage je Karte. text: was eine Antwort heißt (für Übersicht, Assistent, Wissen); leer = nicht beantwortet.
   warum: wozu das Office sie braucht; spaeter: was das Office bis dahin annimmt. gewicht: Reihenfolge in «Braucht Sie». */
const FRAGEN=[
  {key:'auftraggeber',titel:'Wer ist der Auftraggeber?',hilfe:'Daraus ergibt sich, wer entscheidet und wie viel Zeit Entscheidungen brauchen.',gewicht:70,
    warum:'Davon hängen Entscheidungswege und Fristen ab.',spaeter:'Bis dahin rechnet das Office mit einem privaten Auftraggeber.',
    text:w=>[s(w?.name).trim(),name(AUFTRAGGEBER,w?.art)].filter(Boolean).join(' · ')},
  {key:'entscheidung',titel:'Wer entscheidet, und wie oft trifft man sich?',hilfe:'',gewicht:55,abhaengig:'auftraggeber',
    warum:'Jede Entscheidung im Terminplan braucht eine Person und einen Termin.',spaeter:'Bis dahin steht dort der Auftraggeber.',
    text:w=>[s(w?.wer).trim(),s(w?.rhythmus).trim()].filter(Boolean).join(' · ')},
  {key:'ort',titel:'Wo steht das Haus?',hilfe:'Adresse oder Gemarkung und Flurstück. Das Bundesland bestimmt Bauordnung und Feiertage.',gewicht:80,
    warum:'Ohne Ort gibt es keine Prüfung des Baurechts und keine Machbarkeit.',spaeter:'Bis dahin gelten Bayern und seine Feiertage.',
    text:w=>[s(w?.adresse).trim(),name(LAENDER,w?.land)].filter(Boolean).join(' · ')},
  {key:'aufgabe',titel:'Was wird gebaut?',hilfe:'Grob genügt; die Fläche darf geschätzt sein.',gewicht:75,
    warum:'Größe und Nutzung bestimmen Fachplaner, Kostenrahmen und Dauer.',spaeter:'',
    text:w=>[name(MASSNAHME,w?.massnahme),name(NUTZUNG,w?.nutzung),Number(w?.einheiten)>1?w.einheiten+' Wohnungen':'',Number(w?.bgf)>0?'rund '+Math.round(w.bgf)+' m² BGF':''].filter(Boolean).join(' · ')},
  {key:'phase',titel:'Womit beginnt das Projekt im Office?',hilfe:'Dafür legt das Office Terminplan, Karten und Listen an.',gewicht:95,
    warum:'Ohne Leistungsphase gibt es keinen Terminplan und keine Karten.',spaeter:'',
    text:w=>[name(PHASEN,w?.beginn).split(' · ')[0],w?.beauftragt?.length?'beauftragt: '+w.beauftragt.map(p=>p==='LPH2'?'LPH 1 und 2':p==='LPH6'?'LPH 6 und 7':p.replace('LPH','LPH ')).join(', '):''].filter(Boolean).join(' · ')},
  {key:'termine',titel:'Wann geht es los, und was ist zugesagt?',hilfe:'Der zugesagte Tag bestimmt den Terminplan: das Office passt die Dauern daran an.',gewicht:90,
    warum:'Der Terminplan ist das Erste, was die Projektleitung festlegt.',spaeter:'Bis dahin beginnt der Terminplan am nächsten Arbeitstag, mit den Dauern des Musters.',
    text:w=>[ISO.test(s(w?.start))?'Beginn '+tag(w.start):'',ISO.test(s(w?.zugesagt))?'zugesagt '+tag(w.zugesagt):'',w?.ferien?'arbeitsfrei '+s(w.ferien).trim():''].filter(Boolean).join(' · ')},
  {key:'kostenvorgabe',titel:'Welche Kostenvorgabe gibt es?',hilfe:'Die Zahl, die der Auftraggeber genannt hat, und was sie enthält.',gewicht:85,
    warum:'Jede Variante und jede Kostenermittlung wird mit ihr verglichen.',spaeter:'Bis dahin vergleicht das Office mit Richtwerten und sagt, dass die Vorgabe fehlt.',
    text:w=>Number(w?.betrag)>0?betrag(w.betrag)+' '+(w.basis==='brutto'?'brutto':w.basis==='netto'?'netto':'(netto oder brutto offen)')+(w.umfang?', '+name(KOSTENUMFANG,w.umfang):''):''},
  {key:'baurecht',titel:'Was gilt am Grundstück?',hilfe:'Der Name des Bebauungsplans hilft, ihn zu finden.',gewicht:78,
    warum:'Das Baurecht legt fest, was überhaupt möglich ist.',spaeter:'Bis dahin steht die Prüfung des Baurechts als erste Karte im Planner.',
    text:w=>[name(BAURECHT,w?.art),s(w?.name).trim()].filter(Boolean).join(' · ')},
  {key:'fachplaner',titel:'Welche Fachplaner gibt es schon?',hilfe:'Sie beauftragt der Auftraggeber. Wer fehlt, steht im Terminplan als Wartezeit.',gewicht:60,
    warum:'Fachplaner, die zum Entwurf fehlen, halten ihn auf.',spaeter:'Bis dahin gilt: noch niemand beauftragt.',
    text:w=>DISZIPLINEN.filter(([k])=>s(w?.[k])).map(([k,n])=>n+' '+name(FACHSTAND,w[k])).join(', ')},
  {key:'leitidee',titel:'Was muss dieses Haus können?',hilfe:'Ein oder zwei Sätze, in Alltagssprache. Daraus wird später die Leitidee.',gewicht:50,
    warum:'Der Satz steht später neben jeder Entscheidung.',spaeter:'',
    beispiele:['Drei Generationen unter einem Dach, jede mit eigener Tür.','Zur Straße verschlossen, zum See ganz offen.','Im Sommer lebt die Familie draußen: Die Küche liegt zwischen Haus und Garten.'],
    text:w=>s(w?.satz).trim()}
];
const FRAGE=new Map(FRAGEN.map(f=>[f.key,f]));
/* Das Haus, mit dem «Baurecht» rechnet, kurz fürs Panorama: was das Office in den Unterlagen gelesen hat (Schlüssel «haus_gelesen»), darüber, was im Modell
   gemessen ist («haus_modell»), darüber, was jemand eingetragen hat («haus»). Keine Frage vom Projektbeginn; die Felder kennt vorschriften-pruefen.js, dort
   kommen sie genauer zusammen (vomProjekt). */
const HAUS_NUTZUNG={buero:'Büro',gewerbe:'Gewerbe',laden:'Laden',gast:'Gaststätte',beherbergung:'Hotel',kita:'Kindertagesstätte',schule:'Schule',versammlung:'Versammlungsstätte',ausstellung:'Museum, Ausstellung'};
const hausText=(eigen,gelesen=null,modell=null)=>{
  const l=(Array.isArray(gelesen?.haeuser)?gelesen.haeuser:[]).filter(x=>x?.werte),haupt=l.reduce((b,x)=>!b||(x.werte.hoehe??-1)>(b.werte.hoehe??-1)?x:b,null),w={...haupt?.werte,...(modell?.werte&&(l.length<2||s(modell.haus)===s(haupt?.name))?modell.werte:{}),...(eigen||{})};
  const n=(k,e,p)=>Number(w[k])>0?Number(w[k])+' '+(Number(w[k])===1?e:p):'',h=w.hoehe,z=h!==undefined&&h!==null&&s(h)!==''&&Number.isFinite(Number(s(h).replace(',','.')))?'oberster Fußboden '+Number(s(h).replace(',','.')).toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2})+' m':'';
  return [s(haupt?.kurz)||HAUS_NUTZUNG[w.nutzung]||'',l.length>1?l.length+' Häuser':'',n('geschosse','Geschoss','Geschosse'),n('wohnungen','Wohnung','Wohnungen'),z].filter(Boolean).join(' · ')};
const text=(key,wert)=>{const f=FRAGE.get(key);return f&&wert?f.text(wert):''};
const wertVon=(angaben,key)=>angaben?.[key]?.wert??null;

// Was sich aus anderen Antworten ergibt; nur, solange niemand selbst geantwortet hat.
function abgeleitet(angaben){
  const out={},a=wertVon(angaben,'auftraggeber'),e=angaben?.entscheidung;
  if(a?.art==='privat'&&(!e||e.quelle==='abgeleitet'))out.entscheidung={wert:{wer:s(a.name).trim()||'der Auftraggeber selbst'},stand:'angenommen',quelle:'abgeleitet',grund:'Privater Auftraggeber: Er entscheidet selbst.'};
  const p=wertVon(angaben,'phase');
  if(p?.beginn&&!p.beauftragt?.length)out.phase={wert:{...p,beauftragt:[p.beginn]},stand:angaben.phase.stand,quelle:angaben.phase.quelle};
  return out;
}
function mitAbgeleitet(angaben){const out={...(angaben||{})};for(const [k,v] of Object.entries(abgeleitet(angaben)))out[k]={...(out[k]||{}),...v};return out}
// Fragen ohne Antwort. Die nach den Entscheidern entfällt, wenn die Antwort folgt.
function offene(angaben){
  const alle=mitAbgeleitet(angaben);
  return FRAGEN.filter(f=>!text(f.key,wertVon(alle,f.key))||alle[f.key]?.stand==='offen');
}
// Unvollständige Antworten: genau die Stelle, an der später gestritten wird.
function luecken(angaben){
  const out=[],k=wertVon(angaben,'kostenvorgabe');
  if(Number(k?.betrag)>0&&!k.basis)out.push({key:'kostenvorgabe',titel:'Ist die Kostenvorgabe netto oder brutto?',warum:'19 % Unterschied: Bei '+betrag(k.betrag)+' sind das rund '+betrag(k.betrag*.19)+'.'});
  if(Number(k?.betrag)>0&&!k.umfang)out.push({key:'kostenvorgabe',titel:'Was enthält die Kostenvorgabe?',warum:'Nur das Bauwerk oder auch Außenanlagen und Nebenkosten: Das sind schnell ein Viertel mehr.'});
  return out;
}
// Zeilen für office_projekt_fragen: was offen blieb, für «Braucht Sie».
function fragenZeilen(angaben){
  return [...offene(angaben).filter(f=>f.key!=='leitidee').map(f=>({schluessel:'angabe:'+f.key,art:'frage',titel:f.titel,text:f.spaeter||'',warum:f.warum,gewicht:f.gewicht,bezug:{angabe:f.key}})),
    ...luecken(angaben).map((l,i)=>({schluessel:'angabe:'+l.key+':'+(i===0&&/netto/.test(l.titel)?'basis':'umfang'),art:'frage',titel:l.titel,text:'',warum:l.warum,gewicht:72,bezug:{angabe:l.key}}))];
}

// ---------- Ordner des Projekts und wohin eine Unterlage gehört ----------
const ORDNER=[['auftrag','01 Auftrag und Vertrag'],['grundstueck','02 Grundstück und Baurecht'],['plaene','03 Pläne'],['kosten','04 Kosten'],['termine','05 Termine und Protokolle'],
  ['fachplanung','06 Fachplanung'],['bilder','07 Fotos und Bilder'],['praesentation','08 Präsentationen'],['schriftverkehr','09 Schriftverkehr']];
const REGELN=[
  ['schriftverkehr',/\.(eml|msg)$/i],
  ['grundstueck',/bebauungsplan|b-?plan|satzung|festsetzung|kataster|flurst|flurkarte|lage-?\s?(und|u\.|&)\s?h(ö|oe)henplan|vermess|grundbuch|baugrund|bodengutachten|altlast|leitungsauskunft|spartenplan|bodenrichtwert|abstandsfl|bauvoranfrage|vorbescheid|baulast/i],
  ['auftrag',/vertrag|auftrag|beauftrag|angebot.*(lph|architekt|honorar)|honorar|vollmacht/i],
  ['termine',/terminplan|bauzeitenplan|protokoll|besprechung|jour\s?fixe|aktennotiz|zeitplan/i],
  ['fachplanung',/tragwerk|statik|\btwp\b|\bhls\b|\belt\b|heizung|l(ü|ue)ftung|sanit(ä|ae)r|elektro|bauphysik|energie|brandschutz|akustik|schallschutz|\btga\b/i],
  ['kosten',/kosten|budget|din\s?276|preis|rechnung|angebot|schätzung|schaetzung/i],
  ['praesentation',/pr(ä|ae)sentation|mappe|studie|moodboard|\.pptx?$/i],
  ['plaene',/grundriss|ansicht|schnitt|lageplan|detail|\bplan\b|\.(dwg|dxf|pln|ifc|pla)$|\b\d{4}-[1-9]-(lp|gr|sc|an|dt|th)-/i],
  ['bilder',/\.(jpe?g|png|heic|heif|webp|tiff?|gif|mp4|mov)$|rendering|visualisierung|foto/i]
];
function ordnerFuer(datei){const n=s(datei);return (REGELN.find(([,re])=>re.test(n))||[''])[0]}
const ordnerName=k=>name(ORDNER,k);

// ---------- Was daraus entsteht ----------
const MIT_MUSTER=['LPH2','LPH3','LPH5'];
// Eingaben für den Terminplan aus dem Muster (office-core.js, cloneStateForProject).
function terminplanAus(angaben,{heute}={}){
  const p=wertVon(angaben,'phase'),t=wertVon(angaben,'termine')||{},f=wertVon(angaben,'fachplaner')||{};
  if(!p?.beginn)return null;
  if(!MIT_MUSTER.includes(p.beginn))return {phase:p.beginn,grund:p.beginn==='LPH8'?'Der Bauzeitenplan entsteht aus der Kostenberechnung, im Projekt unter «Terminplan».':p.beginn==='LPH6'?'Der Vergabeterminplan entsteht aus dem Bauzeitenplan.':'Für diese Phase gibt es noch kein Muster.'};
  return {phase:p.beginn,start:ISO.test(s(t.start))?t.start:heute,zieltermin:p.beginn==='LPH2'&&ISO.test(s(t.zugesagt))?t.zugesagt:null,arbeitsmodell:!!t.arbeitsmodell,ferien:s(t.ferien),
    fachplanerAlreadyCommissioned:p.beginn==='LPH3'&&['TWP','HLS','ELT'].every(k=>f[k]==='beauftragt')};
}
// Ein kurzer Text für den Assistenten und das Projektwissen: eine Zeile je Angabe, mit Herkunft, wenn sie zählt.
function zusammenfassung(angaben){
  const alle=mitAbgeleitet(angaben);
  return FRAGEN.map(f=>{const a=alle[f.key],t=text(f.key,a?.wert);if(!t||a?.stand==='offen')return '- '+f.titel+' offen';
    return '- '+f.titel+' '+t+(a.stand==='angenommen'?' (angenommen)':a.stand==='belegt'&&a.fundstelle?' ('+a.fundstelle+')':'')}).join('\n');
}
const api={FRAGEN,FRAGE,AUFTRAGGEBER,MASSNAHME,NUTZUNG,PHASEN,LAENDER,KOSTENUMFANG,BAURECHT,DISZIPLINEN,FACHSTAND,ORDNER,MIT_MUSTER,
  name,text,hausText,wertVon,leseBetrag,betrag,abgeleitet,mitAbgeleitet,offene,luecken,fragenZeilen,ordnerFuer,ordnerName,terminplanAus,zusammenfassung};
root.TBA_PROJEKTANGABEN=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
