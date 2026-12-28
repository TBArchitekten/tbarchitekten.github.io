// TBA Office · Übersicht für Administratoren (27.11.2026, auf Wunsch von Gari): «KI-Nutzung» und «Systemstatus».
// Beides liest nur Summen über eigene Funktionen der Datenbank, die nur Administratoren aufrufen dürfen
// (office_ki_nutzung, office_ki_monatslimit_eintragen, office_systemstatus). Nie je Person.
// Die Kosten je Funktion und Projekt sind eine Schätzung aus den Tokens nach den Listenpreisen von OpenAI.
// Monatslimit (27.11.2026, Gari: «sí prepáralo como propones»): was diesen Monat ausgegeben ist, liest office-ki-kosten
// bei OpenAI, wenn ein Admin-Schlüssel (nur lesen) hinterlegt ist; sonst gilt, was eine Administratorin oder ein
// Administrator bei OpenAI abgelesen hat, plus die Schätzung seitdem, und ohne Ablesung nur die Schätzung des Office.
// Guthaben (27.11.2026, abends, Gari: «creo que solo tengo eso de créditos, aunque tenga un limit de 50?»): das Konto ist
// vorausbezahlt. Bei 0 $ hält OpenAI alle Anfragen an, solange die automatische Aufladung aus ist; das Monatslimit ist
// nur eine Obergrenze. Die Seite zeigt beides: wie lange das Guthaben reicht und wie nah das Limit des Monats ist.
// Kosten (07.12.2026, Gari: «Página «Kosten» en vez de «KI-Nutzung» … Supabase, OpenAI y Apple Developer»): die Seite
// heißt «Kosten» und zeigt oben, was das Office im Monat kostet: die festen Posten (office_kosten_posten, nur
// Administratoren; ein Jahresposten zählt mit einem Zwölftel) und OpenAI (gelesen oder geschätzt wie bisher). Darunter
// steht OpenAI im Detail wie bisher.
(function(root){
'use strict';

// ── Preise · USD je 1 Mio. Tokens, Standard. Modelle, die auch der Motor des Assistenten kennt (credit-model.mjs), hält ein Test gleich.
const PREISE_STAND='2026-11-27';
// Seit 27.11.2026 arbeitet das Office mit GPT-6.1 Terra (Chat, Werkzeuge), GPT-6.2 Sol (gründliche Züge, Fähigkeiten)
// und GPT-6 Luna (Hintergrund, Einordnen). Die älteren Modelle bleiben für die Summen der letzten Wochen.
const PREISE=[
  {id:'gpt-6.1-terra',input:1,cached:0.05,output:5},
  {id:'gpt-6.2-sol',input:2,cached:0.10,output:10},
  {id:'gpt-6.3-astra',input:8,cached:0.40,output:40},
  {id:'gpt-6.2-astra',input:8,cached:0.40,output:40},
  {id:'gpt-6-luna',input:0.10,cached:0.01,output:0.50},
  {id:'gpt-6-astra',input:10,cached:1,output:50},
  {id:'gpt-5.6-luna',input:0.20,cached:0.02,output:1.20},
  {id:'gpt-5.6-terra',input:2,cached:0.20,output:12},
  {id:'gpt-5.6-sol',input:4,cached:0.40,output:20},
  {id:'text-embedding-3-small',input:0.02,cached:0.02,output:0}
];
// Was das Office von sich aus liest, hat je Monat ein Budget in Dollar (supabase/functions/_office/ki-budget.mjs, Test).
const BUDGET={baurecht:3,wissen_pflege:3,projekt_check:1};
// Werkzeuge kosten je Aufruf: Websuche 10 $ je 1000, ein Container (Dateien des Assistenten) 0,03 $ je Sitzung.
const WEBSUCHE_USD=0.01,CONTAINER_USD=0.03;
// Seit GPT-5.6 merkt sich OpenAI für eine halbe Stunde, was es liest, und berechnet das mit dem 1,25-Fachen (Feld gemerkt).
const MERKEN=1.25;
// Über 272 000 Eingabe-Tokens berechnet OpenAI die ganze Anfrage mit doppelter Eingabe und 1,5-facher Ausgabe.
const LANG_INPUT=272000;
const NACH_LAENGE=PREISE.slice().sort((a,b)=>b.id.length-a.id.length);

function preisFuer(modell){
  const m=String(modell||'').trim().toLowerCase();
  if(!m)return null;
  // Das bloße gpt-5.6 und seine datierten Fassungen sind Sol.
  if(m==='gpt-5.6'||/^gpt-5\.6-\d{4}/.test(m))return PREISE.find(p=>p.id==='gpt-5.6-sol');
  return NACH_LAENGE.find(p=>m===p.id||m.startsWith(p.id+'-'))||null;
}
function zahl(v){const n=Number(v);return Number.isFinite(n)&&n>0?n:0}
// Kosten einer Summenzeile aus office_ki_nutzung. Lange Anfragen sind eigene Zeilen, der Aufschlag gilt also genau.
function kosten(z){
  const extra=zahl(z&&z.websuchen)*WEBSUCHE_USD+zahl(z&&z.container)*CONTAINER_USD;
  const p=preisFuer(z&&z.modell);
  if(!p)return {usd:extra,bepreist:false};
  let input=zahl(z.input);
  const output=zahl(z.output);
  if(!input&&!output)input=zahl(z.total);
  const cached=Math.min(input,zahl(z.cached)),gemerkt=p.output>0?Math.min(input-cached,zahl(z.gemerkt)):0;
  const lang=!!z.lang&&p.output>0,ein=lang?2:1,aus=lang?1.5:1;
  return {usd:((input-cached+gemerkt*(MERKEN-1))*p.input*ein+cached*p.cached*ein+output*p.output*aus)/1e6+extra,bepreist:true};
}
function tagPlus(tag,n){const d=new Date(tag+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}

function monatsTage(tag){const [j,m]=String(tag).split('-').map(Number);return new Date(Date.UTC(j,m,0)).getUTCDate()}
// Anteil des Tages, der in Berlin schon vergangen ist (0…1).
function tagesAnteil(iso){
  const d=new Date(iso);if(isNaN(d))return 0.5;
  const teile=new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',hour:'numeric',minute:'numeric',hourCycle:'h23'}).formatToParts(d);
  const wert=t=>Number((teile.find(x=>x.type===t)||{}).value)||0;
  return Math.min(1,(wert('hour')*60+wert('minute'))/1440);
}
const LIMIT_STUFE={ok:'Im Rahmen',knapp:'Wird knapp',nah:'Fast erreicht',ueber:'Reicht nicht bis Monatsende',erreicht:'Limit erreicht'};
const LIMIT_PILL={ok:'ok',knapp:'knapp',nah:'kritisch',ueber:'kritisch',erreicht:'leer'};
// Monatslimit: ausgegeben (tatsächlich, abgelesen plus Schätzung, oder nur geschätzt), Tagesrate, Hochrechnung, Stufe.
function monatslimitRechnen({m,ist,heute,stand,monatBeginn,monatOffice,seitAblesung,durchschnitt}){
  if(!m||!(Number(m.limit_usd)>0))return null;
  const limit=Number(m.limit_usd),warnen=Math.min(100,Math.max(10,Number(m.warnen_ab_prozent)||80));
  const tagImMonat=Number(String(heute).slice(8,10))||1,tage=monatsTage(heute),vorbei=tagImMonat-1+tagesAnteil(stand);
  const restTage=Math.max(0,tage-vorbei);
  let quelle,ausgegeben,rate=durchschnitt,abgelesen=null;
  if(ist&&ist.verfuegbar){
    quelle='openai';ausgegeben=zahl(ist.usd);
    // Tagesrate aus den vollen Tagen des Monats bei OpenAI (UTC); am ersten Tag die Schätzung des Office.
    const heuteUtc=String(ist.stand||stand||'').slice(0,10);
    const voll=(Array.isArray(ist.tage)?ist.tage:[]).filter(t=>String(t.tag)<heuteUtc);
    const n=Number(heuteUtc.slice(8,10))-1;
    if(n>=1)rate=voll.reduce((s,t)=>s+zahl(t.usd),0)/n;
  }else if(m.ausgegeben_usd!=null&&Number.isFinite(Number(m.ausgegeben_usd))){
    quelle='ablesung';abgelesen={usd:Number(m.ausgegeben_usd),am:m.abgelesen_am};
    ausgegeben=abgelesen.usd+seitAblesung;
    // Bis zur Ablesung lief der Monat so viele Tage: die abgelesene Summe zeigt das ganze Konto, auch außerhalb des Office.
    const bisAblesung=(new Date(m.abgelesen_am)-new Date(monatBeginn+'T00:00:00Z'))/864e5;
    if(bisAblesung>=1)rate=Math.max(durchschnitt,abgelesen.usd/bisAblesung);
  }else{quelle='schaetzung';ausgegeben=monatOffice}
  const hochrechnung=ausgegeben+rate*restTage,schwelle=limit*warnen/100;
  const stufe=ausgegeben>=limit?'erreicht':hochrechnung>=limit?'ueber':ausgegeben>=schwelle?'nah':hochrechnung>=schwelle?'knapp':'ok';
  return {limit,warnen,quelle,ausgegeben,abgelesen,seitAblesung,rate,restTage,hochrechnung,rest:limit-ausgegeben,stufe,
    monatsEnde:tagPlus(heute,tage-tagImMonat),gesetztAm:m.gesetzt_am,
    projekte:quelle==='openai'&&Array.isArray(ist.projekte)?ist.projekte:[]};
}

const GUTHABEN_STUFE={ok:'Reicht',knapp:'Wird knapp',kritisch:'Fast aufgebraucht',leer:'Aufgebraucht'};
const GUTHABEN_PILL={ok:'ok',knapp:'knapp',kritisch:'kritisch',leer:'leer'};
// Guthaben: abgelesener Betrag minus Verbrauch seitdem. Window läuft über dasselbe Konto und ist im Office nicht zu
// sehen; darum zählt der Verbrauch des ganzen Kontos nach der Tagesrate des Monatslimits, wenn er größer ist als die
// Schätzung des Office seit der Ablesung.
function guthabenRechnen({g,seitGuthaben,rate,stand,heute}){
  if(!g||g.betrag_usd==null||!Number.isFinite(Number(g.betrag_usd)))return null;
  const betrag=Number(g.betrag_usd),warnen=Math.min(60,Math.max(1,Number(g.warnen_ab_tage)||7));
  const tageSeit=Math.max(0,(new Date(stand)-new Date(g.stand_am))/864e5)||0;
  const kontoSeit=Math.max(0,rate)*tageSeit,seit=Math.max(zahl(seitGuthaben),kontoSeit);
  const rest=betrag-seit,tageRest=rate>0?Math.max(0,rest)/rate:Infinity;
  const stufe=rest<=0?'leer':(rest<1||tageRest<Math.min(3,warnen))?'kritisch':tageRest<warnen?'knapp':'ok';
  return {betrag,standAm:g.stand_am,seit,ausKonto:kontoSeit>zahl(seitGuthaben),rest,rate,tageRest,warnen,stufe,
    leerAm:Number.isFinite(tageRest)?tagPlus(heute,Math.floor(tageRest)):null};
}
function tageText(n){
  if(n===Infinity||n>90)return 'mehr als 90 Tage';
  const t=Math.max(0,Math.floor(n));
  return t===1?'etwa 1 Tag':t===0?'weniger als 1 Tag':'etwa '+t+' Tage';
}

// Alles, was die Seite zeigt, aus der Antwort von office_ki_nutzung und, wenn vorhanden, den Kosten bei OpenAI.
function zusammenfassen(daten,ist=null){
  const heute=String(daten&&daten.heute||new Date().toISOString().slice(0,10));
  const zeilen=Array.isArray(daten&&daten.zeilen)?daten.zeilen:[];
  const monatBeginn=String(daten&&daten.monat_beginn||heute.slice(0,8)+'01');
  const tage30=Array.from({length:30},(_,i)=>tagPlus(heute,i-29)),imFenster=new Set(tage30);
  const proTag=Object.fromEntries(tage30.map(t=>[t,0])),funktionen={},projekte={},budget=Object.fromEntries(Object.keys(BUDGET).map(f=>[f,0])),ohnePreisModelle=new Set();
  let ohnePreis=0,seitStand=0,seitGuthaben=0,monatOffice=0;
  for(const z of zeilen){
    const k=kosten(z),aufrufe=zahl(z.aufrufe);
    if(!k.bepreist){ohnePreis+=aufrufe;ohnePreisModelle.add(String(z.modell||'?'))}
    if(z.nach_stand)seitStand+=k.usd;
    if(z.nach_guthaben)seitGuthaben+=k.usd;
    if(String(z.tag)>=monatBeginn&&String(z.tag)<=heute){monatOffice+=k.usd;if(z.quelle==='office'&&z.funktion in budget)budget[z.funktion]+=k.usd}
    if(!imFenster.has(String(z.tag)))continue;
    proTag[z.tag]+=k.usd;
    const fk=String(z.quelle)+':'+String(z.funktion);
    const f=funktionen[fk]||(funktionen[fk]={schluessel:fk,usd:0,aufrufe:0,tokens:0});
    f.usd+=k.usd;f.aufrufe+=aufrufe;f.tokens+=zahl(z.total);
    if(z.quelle==='office'){
      const pk=z.projekt_id||'';
      const p=projekte[pk]||(projekte[pk]={projekt_id:z.projekt_id||null,usd:0,aufrufe:0});
      p.usd+=k.usd;p.aufrufe+=aufrufe;
    }
  }
  // Durchschnitt der sieben vollen Tage vor heute.
  const durchschnitt=tage30.slice(-8,-1).reduce((s,t)=>s+proTag[t],0)/7;
  const monatslimit=monatslimitRechnen({m:daten&&daten.monatslimit,ist,heute,stand:daten&&daten.stand,monatBeginn,
    monatOffice,seitAblesung:seitStand,durchschnitt});
  const guthaben=guthabenRechnen({g:daten&&daten.guthaben,seitGuthaben,rate:monatslimit?monatslimit.rate:durchschnitt,
    stand:daten&&daten.stand||new Date().toISOString(),heute});
  return {heute,monatBeginn,tage30,proTag:tage30.map(t=>({tag:t,usd:proTag[t]})),heuteUsd:proTag[heute]||0,durchschnitt,
    summe30:tage30.reduce((s,t)=>s+proTag[t],0),monatOffice,
    nachFunktion:Object.values(funktionen).sort((a,b)=>b.usd-a.usd||b.aufrufe-a.aufrufe),
    nachProjekt:Object.values(projekte).sort((a,b)=>b.usd-a.usd||b.aufrufe-a.aufrufe),
    monatslimit,guthaben,budget,ist:ist&&typeof ist==='object'?ist:null,
    ohnePreis:{aufrufe:ohnePreis,modelle:[...ohnePreisModelle].sort()},preiseStand:PREISE_STAND};
}

// ── Texte ──
const FUNKTIONEN={
  'office:kosten':'Kostenberechnung','office:kostenvergleich':'Kostenvergleich','office:dokumente':'Projektdokumente','office:produkte':'Produktbibliothek',
  'office:terminplan':'Terminplan','office:romy_chat':'Assistent in Threads','office:romy_faehigkeit':'Assistent · Dateien erzeugen',
  'office:romy_gedaechtnis':'Assistent · Suche im Gedächtnis','office:romy_auftrag':'Assistent · Aufträge',
  'romy:isabella_chat':'Assistent · Chat','romy:isabella_presence':'Assistent · meldet sich von selbst',
  'romy:isabella_dream':'Assistent · nächtliche Pflege','romy:decision_router':'Assistent · Einordnen',
  'romy:memory_flush':'Assistent · Gedächtnis sichern','romy:routine':'Assistent · Routinen','romy:akte_pflege':'Assistent · Akte-Pflege',
  'romy:isabella_embedding':'Assistent · Gedächtnis','romy:isabella_background':'Assistent · im Hintergrund',
  'romy:work_file_read':'Assistent · Dateien lesen','office:wissen_pflege':'Wissenspflege (Projektwissen)','office:projekt_check':'Projekt-Check',
  'office:machbarkeit':'Machbarkeit','office:skizzen':'Skizzenbuch','office:besprechung':'Gespräche','office:baurecht':'Baurecht','office:datei_lesen':'Dateien lesen',
  'romy:work_source_reading':'Dateien lesen (Server)','romy:work_source_extraction':'Aussagen aus Dateien'
};
function funktionName(schluessel){
  if(FUNKTIONEN[schluessel])return FUNKTIONEN[schluessel];
  const [quelle,name]=String(schluessel).split(':');
  return (quelle==='romy'?'Assistent · ':'')+String(name||schluessel).replace(/_/g,' ');
}
const ZEITPLAENE={
  office_push_v1:'Mitteilungen aufs iPhone',office_romy_capability_runner_v1:'Assistent · Dateien erzeugen',
  office_romy_chat_runner_v1:'Assistent · Chat im Hintergrund',office_romy_heartbeat_15m_v1:'Heartbeat des Assistenten',
  office_romy_mission_runner_v1:'Assistent · Aufträge',office_romy_routine_runner_v1:'Assistent · Routinen',
  office_romy_work_ingest_runner_v1:'Work · Dateien einlesen',office_client_fehler_aufraeumen_v1:'Fehler aus dem Browser aufräumen',office_cron_verlauf_aufraeumen_v1:'Verlauf der Zeitpläne aufräumen',office_projekt_ereignisse_aufraeumen_v1:'Protokoll der Projekte aufräumen',
  office_wissen_pflege_v1:'Wissenspflege des Projektwissens (nachts)',office_muster_abgleich_v1:'Musterabgleich (nachts)',office_abgleich_v1:'Fristen prüfen (werktags)',
  office_projekt_check_nacht_v1:'Projekt-Check (nachts)',office_projekt_check_eilig_v1:'Projekt-Check bei neuen Unterlagen (tagsüber)',
  office_vorschriften_nacht_v1:'Vorschriften mit der Quelle vergleichen (nachts)'
};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const geld=new Intl.NumberFormat('de-DE',{style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:2});
function usd(n){const v=Number(n)||0;return v>0&&v<0.005?'< '+geld.format(0.01):geld.format(v)}
// Feste Posten tragen ihre Währung (Apple berechnet in Euro, 08.12.2026); umgerechnet wird nicht.
const geldEur=new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR',minimumFractionDigits:2,maximumFractionDigits:2});
function betragText(n,waehrung){return waehrung==='EUR'?geldEur.format(Number(n)||0):usd(n)}
// Ein Betrag in Dollar und einer in Euro: «35,00 $ + 8,25 €»; ohne Euro nur der Dollarbetrag.
function summeText(dollar,euro){return usd(dollar)+(euro>0?' + '+geldEur.format(euro):'')}
const ganz=new Intl.NumberFormat('de-DE');
function zeit(iso){const d=new Date(iso);return isNaN(d)?'':d.toLocaleTimeString('de-DE',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit'})}
function datum(iso){const d=new Date(iso);return isNaN(d)?'':d.toLocaleDateString('de-DE',{timeZone:'Europe/Berlin',day:'2-digit',month:'2-digit'})}
function datumLang(tag){const [j,m,d]=String(tag).split('-');return d+'.'+m+'.'+j}
function tagKurz(tag){const [,m,d]=String(tag).split('-');return d+'.'+m+'.'}
function fehlerText(e){
  const code=String(e&&e.code||'');
  if(code==='42501')return 'Nur für Administratoren.';
  return String(e&&e.message||'')||'Das hat nicht geklappt. Bitte später noch einmal versuchen.';
}

// ── Balken pro Tag (eine Reihe, daher ohne Legende; Werte im Tooltip und in der Tabelle) ──
function obereGrenze(max){
  if(!(max>0))return 1;
  const stufe=Math.pow(10,Math.floor(Math.log10(max)));
  for(const f of [1,2,2.5,5,10])if(f*stufe>=max)return f*stufe;
  return 10*stufe;
}
function balkenSvg(proTag,breite=720){
  const W=Math.max(320,Math.round(breite)),H=210,PL=56,PR=8,PT=12,PB=28,n=proTag.length||1,slot=(W-PL-PR)/n,bw=Math.min(24,Math.max(4,slot-6));
  const max=obereGrenze(Math.max(0,...proTag.map(d=>d.usd))),hoehe=H-PT-PB,y=v=>PT+hoehe*(1-v/max),basis=PT+hoehe;
  const ticks=[0,max/2,max].map(v=>`<line class="ki-gitter" x1="${PL}" x2="${W-PR}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text class="ki-achse" x="${PL-8}" y="${(y(v)+4).toFixed(1)}" text-anchor="end">${esc(max>=10?ganz.format(Math.round(v))+' $':usd(v))}</text>`).join('');
  const balken=proTag.map((d,i)=>{
    const x=PL+i*slot+(slot-bw)/2,top=y(d.usd),h=basis-top,r=Math.min(4,bw/2,h);
    const pfad=h<=0?'':`<path class="ki-balken" d="M${x.toFixed(1)},${basis} L${x.toFixed(1)},${(top+r).toFixed(1)} Q${x.toFixed(1)},${top.toFixed(1)} ${(x+r).toFixed(1)},${top.toFixed(1)} L${(x+bw-r).toFixed(1)},${top.toFixed(1)} Q${(x+bw).toFixed(1)},${top.toFixed(1)} ${(x+bw).toFixed(1)},${(top+r).toFixed(1)} L${(x+bw).toFixed(1)},${basis} Z"/>`;
    const beschriftung=(n-1-i)%7===0?`<text class="ki-achse" x="${(x+bw/2).toFixed(1)}" y="${H-8}" text-anchor="middle">${esc(tagKurz(d.tag))}</text>`:'';
    return `<g class="ki-tag" data-ki-tag="${i}" tabindex="0" role="img" aria-label="${esc(tagKurz(d.tag)+': '+usd(d.usd))}"><rect class="ki-treffer" x="${(PL+i*slot).toFixed(1)}" y="${PT}" width="${slot.toFixed(1)}" height="${hoehe}"/>${pfad}</g>${beschriftung}`;
  }).join('');
  return `<svg class="ki-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" aria-label="Geschätzte Kosten pro Tag, 30 Tage">${ticks}<line class="ki-basis" x1="${PL}" x2="${W-PR}" y1="${basis}" y2="${basis}"/>${balken}</svg>`;
}
function tooltipVerbinden(figur,proTag){
  const tip=figur.querySelector('.ki-tooltip');
  const zeigen=g=>{
    const d=proTag[Number(g.dataset.kiTag)];if(!d)return;
    tip.querySelector('strong').textContent=usd(d.usd);
    tip.querySelector('span').textContent=tagKurz(d.tag);
    const box=figur.getBoundingClientRect(),r=g.getBoundingClientRect();
    tip.hidden=false;
    const links=Math.min(Math.max(8,r.left-box.left+r.width/2-tip.offsetWidth/2),box.width-tip.offsetWidth-8);
    tip.style.left=links+'px';
  };
  figur.querySelectorAll('[data-ki-tag]').forEach(g=>{
    g.addEventListener('pointerenter',()=>zeigen(g));g.addEventListener('focus',()=>zeigen(g));
    g.addEventListener('pointerleave',()=>{tip.hidden=true});g.addEventListener('blur',()=>{tip.hidden=true});
  });
}

// ── KI-Nutzung ──
// Woher «ausgegeben» kommt, in einem Satz.
function limitHerkunft(l,s){
  if(l.quelle==='openai')return 'Tatsächlich bei OpenAI seit '+tagKurz(s.monatBeginn)+', ganzes Konto · Stand '+zeit(s.ist&&s.ist.stand)+' Uhr';
  if(l.quelle==='ablesung')return 'Bei OpenAI abgelesen: '+usd(l.abgelesen.usd)+' am '+datum(l.abgelesen.am)+' um '+zeit(l.abgelesen.am)+' Uhr · seitdem im Office ≈ '+usd(l.seitAblesung);
  return 'Nur die Aufrufe des Office seit '+tagKurz(s.monatBeginn)+', geschätzt. Was sonst über dasselbe Konto läuft (etwa Window), fehlt; tragen Sie ein, was OpenAI für diesen Monat zeigt.';
}
// Balken bis zum Limit (rechtes Ende): ausgegeben kräftig, die Hochrechnung bis Monatsende als hellere Verlängerung,
// «warnen ab» als beschriftete Linie, 0 und das Limit an den Enden. Früher stand die Hochrechnung als schwarzer Strich
// direkt neben der Füllung und sah aus wie das Limit (Gari, 27.11.2026: «parece como si ya estuviéramos casi al límite»).
function limitBalken(l){
  const anteil=v=>Math.max(0,Math.min(100,v/l.limit*100)).toFixed(1)+'%';
  const pill=esc(LIMIT_PILL[l.stufe]),warnenUsd=l.limit*l.warnen/100;
  const hoch=Math.max(l.ausgegeben,Math.min(l.hochrechnung,l.limit));
  return `<div class="ki-limit" role="img" aria-label="${esc(usd(l.ausgegeben)+' von '+usd(l.limit)+' ausgegeben; Hochrechnung bis Monatsende '+usd(l.hochrechnung)+'; Warnung ab '+usd(warnenUsd))}">
      <span class="ki-limit-hoch ki-limit-${pill}" style="width:${anteil(hoch)}"></span>
      <span class="ki-limit-voll ki-limit-${pill}" style="width:${anteil(l.ausgegeben)}"></span>
      <span class="ki-limit-warnen" style="left:${anteil(warnenUsd)}"></span>
    </div>
    <div class="ki-limit-skala" aria-hidden="true"><span>0 $</span><span>Limit ${esc(usd(l.limit))}</span></div>
    <p class="ki-legende"><span class="ki-legende-voll ki-limit-${pill}"></span>ausgegeben ${l.quelle==='openai'?'':'≈ '}${esc(usd(l.ausgegeben))}<span class="ki-legende-hoch ki-limit-${pill}"></span>Hochrechnung bis ${esc(tagKurz(l.monatsEnde))} ≈ ${esc(usd(l.hochrechnung))}<span class="ki-legende-warnen"></span>Warnung ab ${esc(usd(warnenUsd))}</p>`;
}
function limitKarte(s){
  const l=s.monatslimit,ist=s.ist;
  const schluessel=ist&&ist.verfuegbar?'Die Kosten liest die Seite selbst bei OpenAI (Admin-Schlüssel, nur lesen).'
    :ist&&ist.grund==='schluessel_abgelehnt'?'OpenAI hat den Admin-Schlüssel abgelehnt; die Seite schätzt. Bitte den Schlüssel bei OpenAI prüfen.'
    :'Den Verbrauch des Monats zeigt OpenAI unter Usage, das Limit unter Limits. Genauer wird es mit einem Admin-Schlüssel von OpenAI, der nur lesen darf (Secret OPENAI_ADMIN_KEY in Supabase): dann liest die Seite die Kosten selbst.';
  const projekte=l&&l.projekte.length>1?`<p class="ki-sub">Nach OpenAI-Projekt: ${l.projekte.map(p=>esc((p.name||'Ohne Projekt')+' '+usd(p.usd))).join(' · ')}</p>`:'';
  const kopf=l
    ?`<p class="ki-zahl">${l.quelle==='openai'?'':'≈ '}${esc(usd(l.ausgegeben))} <span class="ki-von">von ${esc(usd(l.limit))}</span></p>
      ${limitBalken(l)}
      <p class="ki-reicht"><span class="pill ki-stufe-${esc(LIMIT_PILL[l.stufe])}">${esc(LIMIT_STUFE[l.stufe])}</span> ${l.stufe==='erreicht'?'Bitte das Limit bei OpenAI prüfen.':'bis zum Limit bleiben ≈ '+esc(usd(Math.max(0,l.rest)))}</p>
      <p class="ki-sub ki-regel">${esc(limitHerkunft(l,s))}</p>${projekte}`
    :`<p class="ki-zahl ki-leer">–</p><p class="ki-sub">Noch kein Monatslimit eingetragen. Tragen Sie das Limit ein, das bei OpenAI gilt; die Seite rechnet dann mit.</p>`;
  return `<section class="card ki-karte ki-limit-karte">
        <p class="eyebrow">Monatslimit bei OpenAI</p>
        ${kopf}
        <form class="ki-form" data-ki-form>
          <label>Monatslimit (USD)<input name="limit" type="number" min="1" step="1" inputmode="decimal" value="${l?esc(l.limit):''}" required></label>
          <label>Diesen Monat laut OpenAI (USD)<input name="ausgegeben" type="number" min="0" step="0.01" inputmode="decimal" placeholder="optional"></label>
          <label>Warnen ab (%)<input name="warnen" type="number" min="10" max="100" step="5" value="${esc(l?l.warnen:80)}"></label>
          <button class="primary" type="submit">Eintragen</button>
        </form>
        <p class="message" data-ki-meldung aria-live="polite"></p>
        <p class="muted ki-hinweis">${esc(schluessel)}</p>
      </section>`;
}
function guthabenKarte(s){
  const g=s.guthaben;
  const kopf=g
    ?`<p class="ki-zahl">≈ ${esc(usd(Math.max(0,g.rest)))}</p>
      <p class="ki-sub">Bei OpenAI abgelesen: ${esc(usd(g.betrag))} am ${esc(datum(g.standAm))} um ${esc(zeit(g.standAm))} Uhr · seitdem ≈ ${esc(usd(g.seit))}${g.ausKonto?' (ganzes Konto, nach dem Verbrauch des Monats)':' (Office, geschätzt)'}</p>
      <p class="ki-reicht"><span class="pill ki-stufe-${esc(GUTHABEN_PILL[g.stufe])}">${esc(GUTHABEN_STUFE[g.stufe])}</span> ${g.stufe==='leer'?'Bitte bei OpenAI Guthaben kaufen; sonst antwortet keine KI mehr.':esc(tageText(g.tageRest))+(g.leerAm&&g.tageRest<=90?', bis etwa '+esc(tagKurz(g.leerAm)):'')+(g.rate>0?' · bei ≈ '+esc(usd(g.rate))+' pro Tag':'')}</p>`
    :`<p class="ki-zahl ki-leer">–</p><p class="ki-sub">Noch kein Guthaben eingetragen. Tragen Sie ein, was bei OpenAI unter Billing steht; ab dann rechnet die Seite mit.</p>`;
  return `<section class="card ki-karte ki-guthaben">
        <p class="eyebrow">Guthaben bei OpenAI</p>
        ${kopf}
        <p class="ki-sub ki-regel">Bei 0 $ hält OpenAI alle Anfragen an, auch den Assistenten und Window, solange die automatische Aufladung aus ist. Das Monatslimit ist nur eine Obergrenze.</p>
        <form class="ki-form" data-ki-guthaben-form>
          <label>Guthaben laut OpenAI (USD)<input name="betrag" type="number" min="0" step="0.01" inputmode="decimal" required></label>
          <label>Warnen ab (Tage)<input name="warnen" type="number" min="1" max="60" step="1" value="${esc(g?g.warnen:7)}"></label>
          <button class="primary" type="submit">Eintragen</button>
        </form>
        <p class="message" data-ki-guthaben-meldung aria-live="polite"></p>
        <p class="muted ki-hinweis">Das Guthaben steht bei OpenAI unter Settings → Billing («Credit balance»).</p>
      </section>`;
}
// ── Kosten: feste Posten und OpenAI je Monat ──
function tageBis(tag,heute){
  const a=Date.parse(String(heute)+'T12:00:00Z'),b=Date.parse(String(tag)+'T12:00:00Z');
  return Number.isFinite(a)&&Number.isFinite(b)?Math.round((b-a)/864e5):null;
}
// Je Posten der Betrag im Monat und im Jahr; OpenAI: bis heute und hochgerechnet bis Monatsende (mit Monatslimit wie
// dort, sonst die Schätzung des Office mit dem Durchschnitt der letzten sieben Tage).
function kostenRechnen(posten,s){
  const liste=(Array.isArray(posten)?posten:[]).filter(p=>p&&p.aktiv!==false).map(p=>{
    const betrag=zahl(p.betrag??p.betrag_usd),jahr=p.rhythmus==='jahr',waehrung=p.waehrung==='EUR'?'EUR':'USD';
    return {...p,betrag,waehrung,jeMonat:jahr?betrag/12:betrag,jeJahr:jahr?betrag:betrag*12,
      tage:p.naechste_zahlung?tageBis(p.naechste_zahlung,s.heute):null};
  });
  const l=s.monatslimit,tagImMonat=Number(String(s.heute).slice(8,10))||1,restTage=Math.max(0,monatsTage(s.heute)-tagImMonat);
  const openai=l?{ausgegeben:l.ausgegeben,hochrechnung:l.hochrechnung,quelle:l.quelle}
    :{ausgegeben:s.monatOffice,hochrechnung:s.monatOffice+s.durchschnitt*restTage,quelle:'schaetzung'};
  const summe=(w,k)=>liste.filter(p=>p.waehrung===w).reduce((a,p)=>a+p[k],0);
  const festMonat=summe('USD','jeMonat'),festJahr=summe('USD','jeJahr'),festMonatEur=summe('EUR','jeMonat'),festJahrEur=summe('EUR','jeJahr');
  return {posten:liste,openai,festMonat,festMonatEur,festJahrEur,monat:festMonat+openai.hochrechnung,jahr:festJahr+openai.hochrechnung*12,
    naechste:liste.filter(p=>p.tage!==null&&p.tage>=0).sort((a,b)=>a.tage-b.tage)};
}
const RHYTHMUS={monat:'im Monat',jahr:'im Jahr'};
function faelligText(p){
  if(p.tage===null||p.tage===undefined)return '';
  if(p.tage<0)return 'war am '+datumLang(p.naechste_zahlung);
  return datumLang(p.naechste_zahlung)+(p.tage===0?' · heute':p.tage===1?' · morgen':p.tage<=60?' · in '+p.tage+' Tagen':'');
}
function postenForm(p=null){
  const id=p?p.id:'neu',wert=k=>p&&p[k]!=null?p[k]:'';
  return `<form class="ki-form kosten-form" data-kosten-form="${esc(id)}">
      <label>Anbieter<input name="anbieter" type="text" maxlength="80" value="${esc(wert('anbieter'))}" required></label>
      <label class="kosten-breit">Wofür<input name="bezeichnung" type="text" maxlength="200" value="${esc(wert('bezeichnung'))}"></label>
      <label>Betrag<input name="betrag" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(p?p.betrag:'')}" required></label>
      <label>Währung<select name="waehrung">${[['USD','US-Dollar ($)'],['EUR','Euro (€)']].map(([v,t])=>`<option value="${v}"${(p?p.waehrung:'USD')===v?' selected':''}>${t}</option>`).join('')}</select></label>
      <label>Rhythmus<select name="rhythmus">${Object.entries({monat:'monatlich',jahr:'jährlich'}).map(([v,t])=>`<option value="${v}"${(p?p.rhythmus:'monat')===v?' selected':''}>${t}</option>`).join('')}</select></label>
      <label>Nächste Zahlung<input name="naechste" type="date" value="${esc(wert('naechste_zahlung'))}"></label>
      <label class="kosten-breit">Notiz<input name="notiz" type="text" maxlength="500" value="${esc(wert('notiz'))}"></label>
      ${p?'<label class="kosten-weg"><input name="weg" type="checkbox"> fällt weg (ausblenden)</label>':''}
      <div class="kosten-knoepfe"><button class="primary" type="submit">${p?'Speichern':'Hinzufügen'}</button>${p?`<button type="button" data-kosten-abbrechen="${esc(id)}">Abbrechen</button>`:''}</div>
    </form>`;
}
function postenTabelle(k){
  const o=k.openai,ca=o.quelle==='openai'?'':'≈ ';
  const zeilen=k.posten.map(p=>`<tr data-kosten-posten="${esc(p.id)}"><td>${esc(p.anbieter)}</td><td>${esc(p.bezeichnung)}${p.notiz?`<small class="kosten-notiz">${esc(p.notiz)}</small>`:''}</td>
        <td class="zahl">${esc(betragText(p.betrag,p.waehrung))} <span class="muted">${esc(RHYTHMUS[p.rhythmus]||'')}</span></td><td class="zahl" data-label="je Monat">${esc(betragText(p.jeMonat,p.waehrung))}</td>
        <td data-label="${p.naechste_zahlung?'Nächste Zahlung':''}">${esc(faelligText(p))}</td><td><button type="button" class="kosten-aendern" data-kosten-aendern="${esc(p.id)}">Ändern</button></td></tr>
      <tr class="kosten-form-zeile" data-kosten-form-zeile="${esc(p.id)}" hidden><td colspan="6">${postenForm(p)}</td></tr>`).join('');
  const openai=`<tr class="kosten-openai"><td>OpenAI</td><td>KI im Office und in Window (ein Konto)<small class="kosten-notiz">${o.quelle==='schaetzung'?'Nur die Aufrufe des Office, geschätzt; Window fehlt.':'Bis heute '+ca+esc(usd(o.ausgegeben))+'; der Betrag rechts ist die Hochrechnung bis Monatsende.'} Einzelheiten unten.</small></td>
        <td class="zahl">${ca}${esc(usd(o.ausgegeben))} <span class="muted">bis heute</span></td><td class="zahl" data-label="je Monat">≈ ${esc(usd(o.hochrechnung))}</td><td>Guthaben, vorausbezahlt</td><td></td></tr>`;
  return `<table class="ki-liste kosten-liste"><thead><tr><th>Anbieter</th><th>Wofür</th><th class="zahl">Betrag</th><th class="zahl">je Monat</th><th>Nächste Zahlung</th><th aria-label="Ändern"></th></tr></thead>
      <tbody>${zeilen}${openai}</tbody><tfoot><tr><th colspan="3">Summe im Monat</th><th class="zahl">≈ ${esc(summeText(k.monat,k.festMonatEur))}</th><th colspan="2"></th></tr></tfoot></table>`;
}
function kostenOben(k){
  const o=k.openai,ca=o.quelle==='openai'?'':'≈ ';
  const naechste=k.naechste.slice(0,4).map(p=>`<li><span>${esc(p.anbieter)}${p.bezeichnung?' · '+esc(p.bezeichnung):''}</span><span class="zahl">${esc(betragText(p.betrag,p.waehrung))}</span><small>${esc(faelligText(p))}</small></li>`).join('');
  return `<div class="ki-oben kosten-oben">
      <section class="card ki-karte kosten-summe">
        <p class="eyebrow">Diesen Monat · Hochrechnung</p>
        <p class="ki-zahl">≈ ${esc(summeText(k.monat,k.festMonatEur))}</p>
        <p class="ki-sub">Feste Posten ${esc(summeText(k.festMonat,k.festMonatEur))} · OpenAI ≈ ${esc(usd(o.hochrechnung))} (bis heute ${ca}${esc(usd(o.ausgegeben))})</p>
        <p class="ki-sub">Im Jahr ≈ ${esc(summeText(k.jahr,k.festJahrEur))}</p>
      </section>
      <section class="card ki-karte kosten-naechste">
        <p class="eyebrow">Nächste Zahlungen</p>
        ${naechste?`<ul class="kosten-faellig">${naechste}</ul>`:'<p class="ki-sub">Kein Posten mit Datum.</p>'}
      </section>
    </div>`;
}
function kostenHtml(daten,ist=null,posten=null){
  const s=zusammenfassen(daten,ist),k=kostenRechnen(posten,s);
  return `
    <div class="page-head">
      <div>
        <p class="eyebrow">Administration</p>
        <h1>Kosten</h1>
        <p class="lead">Was das Office kostet: die festen Posten (Supabase, Apple Developer …) und OpenAI, das die Seite selbst liest oder schätzt. Feste Posten tragen Administratoren hier ein und ändern sie hier.</p>
      </div>
      <div class="page-actions"><button type="button" data-ki-neu>Aktualisieren</button></div>
    </div>
    ${kostenOben(k)}
    <section class="section">
      <div class="section-title"><h2>Posten</h2><span class="count">je Posten in seiner Währung</span></div>
      <div class="card">${Array.isArray(posten)?postenTabelle(k):'<p class="muted ki-leer-text">Die festen Posten konnten gerade nicht gelesen werden.</p>'}</div>
      ${Array.isArray(posten)?`<details class="card kosten-neu"><summary>Posten hinzufügen</summary>${postenForm()}</details>`:''}
      <p class="message" data-kosten-meldung aria-live="polite"></p>
      <p class="muted ki-hinweis">Kostenlos: GitHub mit GitHub Pages (öffentliches Repository) und die Mitteilungen im Browser. Die Mitteilungen aufs iPhone sind im Apple Developer Program enthalten.</p>
    </section>
    <section class="section kosten-openai">
      <div class="section-title"><h2>OpenAI im Detail</h2></div>
      <p class="muted kosten-openai-lead">Wie lange das Guthaben bei OpenAI reicht, wie nah das Monatslimit ist und was das Office verbraucht, geschätzt aus den Tokens jedes Aufrufs. Summen je Funktion und Projekt, nie je Person.</p>
    </section>
    ${openaiHtml(s,daten)}`;
}
// Was von selbst läuft und wie viel davon im Monat schon ausgegeben ist
function budgetText(s){
  const name={baurecht:'Baurecht',wissen_pflege:'Projektwissen',projekt_check:'Projekt-Check'},[j,m]=String(s.heute).split('-').map(Number),monat=n=>new Date(Date.UTC(j,n,1)).toLocaleDateString('de-DE',{timeZone:'UTC',month:'long'}),teile=Object.keys(BUDGET);
  return 'Von sich aus liest das Office im Monat für höchstens '+usd(teile.reduce((n,f)=>n+BUDGET[f],0))+': '+teile.map(f=>name[f]+' '+usd(BUDGET[f])).join(', ')+'. Im '+monat(m-1)+' bisher: '
    +teile.map(f=>name[f]+' '+usd(s.budget[f])+(s.budget[f]>=BUDGET[f]?' (aufgebraucht, weiter am 1. '+monat(m)+')':'')).join(', ')+'. Was Sie öffnen, fragen oder hochladen, läuft immer.';
}
function openaiHtml(s,daten){
  const projekte=Object.fromEntries((daten.projekte||[]).map(p=>[p.id,(p.nummer?p.nummer+' · ':'')+(p.name||'')]));
  const funktionZeilen=s.nachFunktion.map(f=>`<tr><td>${esc(funktionName(f.schluessel))}</td><td class="zahl">${esc(ganz.format(f.aufrufe))}</td><td class="zahl">${esc(usd(f.usd))}</td><td class="zahl">${s.summe30>0?esc(Math.round(f.usd/s.summe30*100)+' %'):'–'}</td></tr>`).join('');
  const projektZeilen=s.nachProjekt.map(p=>`<tr><td>${p.projekt_id?esc(projekte[p.projekt_id]||'Projekt'):'Ohne Projekt'}</td><td class="zahl">${esc(ganz.format(p.aufrufe))}</td><td class="zahl">${esc(usd(p.usd))}</td></tr>`).join('');
  const tabelle=s.proTag.slice().reverse().map(d=>`<tr><td>${esc(tagKurz(d.tag))}</td><td class="zahl">${esc(usd(d.usd))}</td></tr>`).join('');
  return `
    <div class="ki-oben">
      ${guthabenKarte(s)}
      ${limitKarte(s)}
      <section class="card ki-kennzahlen">
        <div><p class="eyebrow">Heute · Office</p><p class="ki-wert">${esc(usd(s.heuteUsd))}</p></div>
        <div><p class="eyebrow">Ø pro Tag · 7 Tage</p><p class="ki-wert">${esc(usd(s.durchschnitt))}</p></div>
        <div><p class="eyebrow">Diesen Monat · Office</p><p class="ki-wert">${esc(usd(s.monatOffice))}</p></div>
      </section>
    </div>
    <p class="muted ki-hinweis" data-ki-budget>${esc(budgetText(s))}</p>
    <section class="section">
      <div class="section-title"><h2>Geschätzte Kosten pro Tag</h2><span class="count">30 Tage</span></div>
      <figure class="card ki-chart">
        ${balkenSvg(s.proTag)}
        <div class="ki-tooltip" role="status" hidden><strong></strong><span></span></div>
        <details class="ki-tabelle"><summary>Als Tabelle</summary><table><thead><tr><th>Tag</th><th class="zahl">Kosten</th></tr></thead><tbody>${tabelle}</tbody></table></details>
      </figure>
    </section>
    <div class="ki-tabellen">
      <section class="section">
        <div class="section-title"><h2>Nach Funktion</h2><span class="count">30 Tage</span></div>
        <div class="card">${funktionZeilen?`<table class="ki-liste"><thead><tr><th>Funktion</th><th class="zahl">Aufrufe</th><th class="zahl">Kosten</th><th class="zahl">Anteil</th></tr></thead><tbody>${funktionZeilen}</tbody></table>`:'<p class="muted ki-leer-text">Noch kein Verbrauch.</p>'}</div>
      </section>
      <section class="section">
        <div class="section-title"><h2>Nach Projekt</h2><span class="count">30 Tage</span></div>
        <div class="card">${projektZeilen?`<table class="ki-liste"><thead><tr><th>Projekt</th><th class="zahl">Aufrufe</th><th class="zahl">Kosten</th></tr></thead><tbody>${projektZeilen}</tbody></table>`:'<p class="muted ki-leer-text">Noch kein Verbrauch der Werkzeuge.</p>'}</div>
      </section>
    </div>
    <p class="muted ki-fuss">Schätzung nach den Listenpreisen von OpenAI (Stand ${esc(datumLang(s.preiseStand))}), mit dem Aufschlag für Text, den OpenAI sich merkt (25 %), mit Websuchen (0,01 $ je Suche) und Containern für die Dateien des Assistenten (0,03 $). Chat, Präsenz und nächtliche Pflege des Assistenten gehören zu keinem Projekt. Was außerhalb des Office über dasselbe OpenAI-Konto läuft (Window), zählt im Guthaben und im Monatslimit nur über die Ablesungen oder den Admin-Schlüssel mit.${s.ohnePreis.aufrufe?' '+esc(ganz.format(s.ohnePreis.aufrufe))+' Aufrufe ohne bekannten Preis ('+esc(s.ohnePreis.modelle.join(', '))+') sind nur mit ihren Werkzeugen gezählt.':''}</p>`;
}
// Tatsächliche Kosten des Monats bei OpenAI; ohne Schlüssel oder bei einem Fehler null (die Seite schätzt dann).
async function istKosten(sb){
  try{
    if(!sb.functions||typeof sb.functions.invoke!=='function')return null;
    const {data,error}=await sb.functions.invoke('office-ki-kosten',{body:{}});
    return error||!data?null:data;
  }catch{return null}
}
// Die festen Posten; fehlt die Tabelle oder geht es schief: null (die Seite sagt es, der Rest bleibt).
async function postenLaden(sb){
  try{
    const {data,error}=await sb.from('office_kosten_posten').select('id,anbieter,bezeichnung,betrag,waehrung,rhythmus,naechste_zahlung,notiz,reihenfolge,aktiv,updated_at')
      .eq('aktiv',true).order('reihenfolge',{ascending:true});
    return error||!Array.isArray(data)?null:data;
  }catch{return null}
}
async function kiNutzung(host,sb){
  if(!host||!sb)return;
  host.innerHTML='<div class="empty">Lade die Kosten …</div>';
  let daten,ist=null,posten=null;
  try{
    const [nutzung,kostenIst,festePosten]=await Promise.all([sb.rpc('office_ki_nutzung',{p_tage:35}),istKosten(sb),postenLaden(sb)]);
    if(nutzung.error)throw nutzung.error;
    if(!nutzung.data)throw new Error('Die Datenbank hat keine Zahlen geliefert. Bitte später noch einmal versuchen.');
    daten=nutzung.data;ist=kostenIst;posten=festePosten;
  }catch(e){host.innerHTML=`<div class="empty">${esc(fehlerText(e))}</div>`;return}
  host.innerHTML=kostenHtml(daten,ist,posten);
  postenVerbinden(host,sb);
  const figur=host.querySelector('.ki-chart'),proTag=zusammenfassen(daten,ist).proTag;
  // Das Diagramm in seiner echten Breite zeichnen: so bleibt die Schrift der Achsen so groß wie der Text daneben.
  const svg=figur.querySelector('.ki-svg');
  if(svg&&figur.clientWidth>0)svg.outerHTML=balkenSvg(proTag,figur.clientWidth-32);
  tooltipVerbinden(figur,proTag);
  host.querySelector('[data-ki-neu]').onclick=()=>void kiNutzung(host,sb);
  const gform=host.querySelector('[data-ki-guthaben-form]');
  gform.onsubmit=async e=>{
    e.preventDefault();
    const knopf=gform.querySelector('button'),meldung=host.querySelector('[data-ki-guthaben-meldung]');
    const roh=String(gform.betrag.value).trim().replace(',','.'),betrag=roh?Number(roh):NaN,warnen=Number(gform.warnen.value)||null;
    if(!(betrag>=0)){meldung.textContent='Bitte das Guthaben in US-Dollar eingeben.';return}
    knopf.disabled=true;meldung.textContent='';
    try{
      const {error}=await sb.rpc('office_ki_guthaben_eintragen',{p_betrag:betrag,p_warnen_ab_tage:warnen});
      if(error)throw error;
      await kiNutzung(host,sb);
    }catch(err){meldung.textContent=fehlerText(err);knopf.disabled=false}
  };
  const form=host.querySelector('[data-ki-form]');
  form.onsubmit=async e=>{
    e.preventDefault();
    const knopf=form.querySelector('button'),meldung=host.querySelector('[data-ki-meldung]');
    const betrag=feld=>{const roh=String(form[feld].value).trim().replace(',','.');return roh?Number(roh):null};
    const limit=betrag('limit'),ausgegeben=betrag('ausgegeben'),warnen=Number(form.warnen.value)||null;
    if(!(limit>0)){meldung.textContent='Bitte das Monatslimit in US-Dollar eingeben.';return}
    if(ausgegeben!==null&&!(ausgegeben>=0)){meldung.textContent='Bitte den Verbrauch des Monats in US-Dollar eingeben.';return}
    knopf.disabled=true;meldung.textContent='';
    try{
      const {error}=await sb.rpc('office_ki_monatslimit_eintragen',{p_limit:limit,p_ausgegeben:ausgegeben,p_warnen_ab_prozent:warnen});
      if(error)throw error;
      await kiNutzung(host,sb);
    }catch(err){meldung.textContent=fehlerText(err);knopf.disabled=false}
  };
}

// Ändern, hinzufügen, ausblenden: nur Administratoren (die Datenbank prüft es noch einmal); danach neu laden.
function postenVerbinden(host,sb){
  const meldung=host.querySelector('[data-kosten-meldung]');
  host.querySelectorAll('[data-kosten-aendern]').forEach(b=>b.onclick=()=>{
    const zeile=host.querySelector(`[data-kosten-form-zeile="${CSS.escape(b.dataset.kostenAendern)}"]`);
    if(zeile){zeile.hidden=!zeile.hidden;if(!zeile.hidden)zeile.querySelector('input')?.focus()}
  });
  host.querySelectorAll('[data-kosten-abbrechen]').forEach(b=>b.onclick=()=>{
    const zeile=host.querySelector(`[data-kosten-form-zeile="${CSS.escape(b.dataset.kostenAbbrechen)}"]`);if(zeile)zeile.hidden=true;
  });
  host.querySelectorAll('[data-kosten-form]').forEach(form=>form.onsubmit=async e=>{
    e.preventDefault();
    const werte=postenWerte(form);
    if(werte.fehler){if(meldung)meldung.textContent=werte.fehler;return}
    const knopf=form.querySelector('button[type="submit"]');knopf.disabled=true;if(meldung)meldung.textContent='';
    try{
      const id=form.dataset.kostenForm;
      const {error}=id==='neu'?await sb.from('office_kosten_posten').insert(werte.zeile)
        :await sb.from('office_kosten_posten').update(werte.zeile).eq('id',id);
      if(error)throw error;
      await kiNutzung(host,sb);
    }catch(err){if(meldung)meldung.textContent=fehlerText(err);knopf.disabled=false}
  });
}
// Die Felder eines Postens, geprüft; Komma oder Punkt im Betrag.
function postenWerte(form){
  const anbieter=String(form.anbieter.value||'').trim(),roh=String(form.betrag.value||'').trim().replace(',','.'),betrag=roh?Number(roh):NaN;
  if(!anbieter)return {fehler:'Bitte den Anbieter eintragen.'};
  if(!(betrag>=0))return {fehler:'Bitte den Betrag eintragen.'};
  const naechste=String(form.naechste.value||'').trim();
  if(naechste&&!/^\d{4}-\d{2}-\d{2}$/.test(naechste))return {fehler:'Bitte das Datum der nächsten Zahlung prüfen.'};
  const zeile={anbieter:anbieter.slice(0,80),bezeichnung:String(form.bezeichnung.value||'').trim().slice(0,200),betrag:Math.round(betrag*100)/100,
    waehrung:form.waehrung&&form.waehrung.value==='EUR'?'EUR':'USD',
    rhythmus:form.rhythmus.value==='jahr'?'jahr':'monat',naechste_zahlung:naechste||null,notiz:String(form.notiz.value||'').trim().slice(0,500)};
  if(form.weg&&form.weg.checked)zeile.aktiv=false;
  return {zeile};
}

// ── Systemstatus ──
// Warum ein nächtlicher Lauf nicht gelungen ist (feste Wörter aus den Läufen, 24.12.2026).
const GRUND={model_credit:'das Guthaben bei OpenAI war aufgebraucht',model_busy:'OpenAI war überlastet',model_down:'OpenAI hat nicht geantwortet',model_failed:'OpenAI hat die Anfrage abgelehnt',
  model_incomplete:'die Antwort der KI war unvollständig',model_answer_unreadable:'die Antwort der KI war nicht brauchbar',timeout:'die Zeit ist abgelaufen',
  conflict:'jemand hat gleichzeitig geschrieben',database:'die Datenbank hat nicht geantwortet'};
function gruendeText(liste){
  const w=[...new Set((Array.isArray(liste)?liste:[]).map(x=>GRUND[x]||(/_unavailable$/.test(String(x))?GRUND.database:'')).filter(Boolean))];
  return w.length?' Grund: '+w.join('; ')+'.':'';
}
const STATUS={ok:'In Ordnung',warnung:'Ansehen',fehler:'Gestört',unbekannt:'Unbekannt',ausstehend:'Noch nicht gelaufen'};
function pruefungText(p){
  const s=p.status;
  switch(p.bereich){
    case 'heartbeat':return {titel:'Heartbeat des Assistenten',text:s==='fehler'
      ?(p.zuletzt_ok?'Kein erfolgreicher Lauf seit '+datum(p.zuletzt_ok)+', '+zeit(p.zuletzt_ok)+' Uhr.':'Kein erfolgreicher Lauf in 48 Stunden.')
      :s==='warnung'?ganz.format(p.fehler_24h||0)+' Fehler und '+ganz.format(p.ok_24h||0)+' erfolgreiche Läufe in 24 Stunden (normal sind 96).'
      :s==='ok'?'Zuletzt um '+zeit(p.zuletzt_ok)+' Uhr; '+ganz.format(p.ok_24h||0)+' erfolgreiche Läufe in 24 Stunden.':''};
    case 'pflege':return {titel:'Nächtliche Pflege des Assistenten',text:p.zuletzt_ok
      ?(s==='ok'?'Zuletzt am ':'Seit mehr als 30 Stunden nicht gelaufen; zuletzt am ')+datum(p.zuletzt_ok)+' um '+zeit(p.zuletzt_ok)+' Uhr.'
      :'Seit mehr als 30 Stunden nicht gelaufen.'};
    case 'akte':{
      const n=Number(p.projekte)||0,m=Number(p.gescheitert)||0,wann=p.zuletzt_ok?datum(p.zuletzt_ok)+' um '+zeit(p.zuletzt_ok)+' Uhr':'';
      return {titel:'Vorschläge für die Projektakten (nachts)',text:m
        ?(m===n?'In keinem Projekt gelungen':'In '+ganz.format(m)+' von '+ganz.format(n)+' Projekten nicht gelungen')+(wann?'; zuletzt gelungen am '+wann:'')+'.'+gruendeText(p.gruende)+' Die Unterlagen kommen in der nächsten Nacht noch einmal dran.'
        :s==='warnung'?(wann?'Seit '+wann+' nicht gelaufen.':'Noch nie gelungen.')
        :s==='ok'?'Zuletzt am '+wann+'; '+ganz.format(n)+(n===1?' Projekt':' Projekte')+' geprüft.':''};
    }
    case 'wissen':{
      const n=Number(p.laeufe)||0,m=Number(p.gescheitert)||0,k=Number(p.schritte_fehler)||0;
      return {titel:'Wissenspflege des Projektwissens (nachts)',text:s==='unbekannt'?'':!n?'In den letzten 30 Stunden nicht gelaufen.'
        :ganz.format(n)+(n===1?' Lauf':' Läufe')+' in der letzten Nacht'+(m?', '+ganz.format(m)+' davon nicht gelungen':'')+(k?', '+ganz.format(k)+(k===1?' Schritt':' Schritte')+' nicht gelungen':'')+(m||k?'.'+gruendeText(p.gruende):', alle gelungen.')};
    }
    case 'zeitplaene':{
      const jobs=Array.isArray(p.jobs)?p.jobs:[],schlecht=jobs.filter(j=>j.status==='fehler'||j.status==='warnung').length,
        neu=jobs.filter(j=>j.status==='ausstehend').length;
      return {titel:'Zeitpläne der Datenbank',text:jobs.length+' aktiv'+(schlecht?', '+schlecht+' davon ansehen.'
        :neu?', '+neu+' noch nicht gelaufen, die übrigen in Ordnung.':', alle in Ordnung.'),jobs};
    }
    case 'netz':return {titel:'Aufrufe der Datenbank an die Funktionen',
      text:ganz.format(p.gesamt_6h||0)+' in 6 Stunden, davon '+ganz.format(p.fehlgeschlagen_6h||0)+' fehlgeschlagen.'};
    case 'push':return {titel:'Mitteilungen aufs iPhone',text:[
      ganz.format(p.gesendet_24h||0)+' in 24 Stunden zugestellt',
      p.wartet?ganz.format(p.wartet)+' warten länger als 10 Minuten':'',
      p.fehlgeschlagen_24h?ganz.format(p.fehlgeschlagen_24h)+' fehlgeschlagen':'',
      ganz.format(p.geraete||0)+(Number(p.geraete)===1?' iPhone':' iPhones')+' angemeldet'].filter(Boolean).join(' · ')+'.'};
    case 'browserfehler':return {titel:'Fehler im Browser',text:p.meldungen_24h
      ?ganz.format(p.meldungen_24h)+' Meldungen, '+ganz.format(p.verschiedene_24h||0)+' verschiedene Fehler in 24 Stunden.'
      :'Keine Fehler in 24 Stunden.',fehler:Array.isArray(p.haeufigste)?p.haeufigste:[]};
    case 'ki':return {titel:'KI-Verbrauch',text:ganz.format(p.tokens_24h||0)+' Tokens in 24 Stunden (an einem üblichen Tag '+ganz.format(p.median_tag||0)+').',link:true};
    case 'monatslimit':return {titel:'Monatslimit bei OpenAI',text:p.text,link:true};
    case 'guthaben':return {titel:'Guthaben bei OpenAI',text:p.text,link:true};
    default:return {titel:String(p.bereich||''),text:''};
  }
}
function pruefungHtml(p){
  const t=pruefungText(p),status=STATUS[p.status]?p.status:'unbekannt';
  const jobs=t.jobs?`<ul class="status-details">${t.jobs.map(j=>`<li><span class="pill status-${esc(STATUS[j.status]?j.status:'unbekannt')}">${esc(STATUS[j.status]||STATUS.unbekannt)}</span> ${esc(ZEITPLAENE[j.name]||j.name)}${j.zuletzt?' · zuletzt '+esc(datum(j.zuletzt))+', '+esc(zeit(j.zuletzt))+' Uhr':''}${j.fehler_24h?' · '+esc(ganz.format(j.fehler_24h))+' Fehler in 24 Stunden':''}</li>`).join('')}</ul>`:'';
  const fehler=t.fehler&&t.fehler.length?`<ul class="status-details">${t.fehler.map(f=>`<li><code>${esc(f.nachricht)}</code> <span class="muted">${esc(f.seite||'')}${f.ort?' · '+esc(f.ort):''} · ${esc(ganz.format(f.anzahl||0))}-mal${Number(f.personen)>1?' · '+esc(ganz.format(f.personen))+' Personen':''}</span></li>`).join('')}</ul>`:'';
  const link=t.link?' <a href="#section=kinutzung">Kosten öffnen</a>':'';
  return `<div class="row status-row"><span class="pill status-${esc(status)}">${esc(STATUS[status])}</span><span class="status-inhalt"><span class="row-title">${esc(t.titel)}</span><span class="row-sub">${esc(t.text)}${link}</span>${jobs}${fehler}</span></div>`;
}
function systemstatusHtml(daten,nutzung,ist=null){
  const pruefungen=Array.isArray(daten&&daten.pruefungen)?daten.pruefungen.slice():[];
  if(nutzung){
    const g=zusammenfassen(nutzung,ist).guthaben;
    pruefungen.push(g
      ?{bereich:'guthaben',status:g.stufe==='ok'?'ok':g.stufe==='knapp'?'warnung':'fehler',
        text:g.stufe==='leer'?'Aufgebraucht: OpenAI hält die Anfragen an, bis Guthaben gekauft ist.'
          :'Reicht '+tageText(g.tageRest)+' (≈ '+usd(Math.max(0,g.rest))+', abgelesen am '+datum(g.standAm)+').'}
      :{bereich:'guthaben',status:'unbekannt',text:'Noch kein Guthaben eingetragen.'});
    const l=zusammenfassen(nutzung,ist).monatslimit;
    pruefungen.push(l
      ?{bereich:'monatslimit',status:l.stufe==='ok'?'ok':l.stufe==='erreicht'?'fehler':'warnung',
        text:LIMIT_STUFE[l.stufe]+': '+(l.quelle==='openai'?'':'≈ ')+usd(l.ausgegeben)+' von '+usd(l.limit)+' diesen Monat; Hochrechnung bis Monatsende ≈ '+usd(l.hochrechnung)+'.'}
      :{bereich:'monatslimit',status:'unbekannt',text:'Noch kein Monatslimit eingetragen.'});
  }
  const ansehen=pruefungen.filter(p=>p.status==='warnung'||p.status==='fehler').length;
  return `
    <div class="page-head">
      <div>
        <p class="eyebrow">Administration</p>
        <h1>Systemstatus</h1>
        <p class="lead">Was im Hintergrund des Office läuft, auf einen Blick. Edge Functions, Sicherheitshinweise und die Workflows sieht zusätzlich die tägliche Office-Prüfung an.</p>
      </div>
      <div class="page-actions"><button type="button" data-status-neu>Aktualisieren</button></div>
    </div>
    <p class="status-gesamt"><span class="pill status-${ansehen?'warnung':'ok'}">${ansehen?esc(ansehen+(ansehen===1?' Bereich ansehen':' Bereiche ansehen')):'Alles in Ordnung'}</span> <span class="muted">Stand ${esc(zeit(daten.stand))} Uhr</span></p>
    <div class="card row-list">${pruefungen.map(pruefungHtml).join('')}</div>`;
}
async function systemstatus(host,sb){
  if(!host||!sb)return;
  host.innerHTML='<div class="empty">Lade den Systemstatus …</div>';
  let daten,nutzung=null,ist=null;
  try{
    const [status,ki,kostenIst]=await Promise.all([sb.rpc('office_systemstatus'),sb.rpc('office_ki_nutzung',{p_tage:35}),istKosten(sb)]);
    if(status.error)throw status.error;
    if(!status.data)throw new Error('Die Datenbank hat keinen Status geliefert. Bitte später noch einmal versuchen.');
    daten=status.data;nutzung=ki.error?null:ki.data;ist=kostenIst;
  }catch(e){host.innerHTML=`<div class="empty">${esc(fehlerText(e))}</div>`;return}
  host.innerHTML=systemstatusHtml(daten,nutzung,ist);
  host.querySelector('[data-status-neu]').onclick=()=>void systemstatus(host,sb);
}

const API={kiNutzung,systemstatus,kostenHtml,systemstatusHtml,modell:{kostenRechnen,postenWerte,faelligText,budgetText,BUDGET,PREISE,PREISE_STAND,WEBSUCHE_USD,CONTAINER_USD,LANG_INPUT,preisFuer,kosten,zusammenfassen,monatslimitRechnen,guthabenRechnen,tageText,obereGrenze,funktionName,pruefungText,LIMIT_STUFE,GUTHABEN_STUFE}};
if(typeof module==='object'&&module.exports)module.exports=API;
root.TBA_OFFICE_UEBERSICHT=API;
})(typeof self!=='undefined'?self:globalThis);
