/* TBA Office · Leitidee (22.12.2026, Claude; Edgar Martínez: eine Seite je Projekt, drei bis fünf Sätze, jeder durch Hinsehen
   prüfbar, dazu ein Notizbuch mit Theorie, Referenzen, Bildern und Skizzen, «en esto tienes razón que no deberíamos perderlo
   de vista»). Das Office urteilt nie; es zeigt die Sätze vor jeder Abgabe, neben jeder Entscheidung und vor dem Sparen und
   fragt: Ist sie noch da? Ohne DOM und ohne Netz: im Browser window.TBA_LEITIDEE_KERN, in Node module.exports (Tests).
   Daten: office_leitideen (Satz und Sätze), office_leitidee_eintraege (Notizbuch), office_leitidee_pruefungen (Antworten). */
(function(root){
'use strict';
const s=v=>v===null||v===undefined?'':String(v);
const iso=v=>/^\d{4}-\d{2}-\d{2}/.test(s(v))?s(v).slice(0,10):'';
const tag=v=>{const i=iso(v);return i?i.slice(8,10)+'.'+i.slice(5,7)+'.'+i.slice(0,4):''};
const kurz=(t,n)=>s(t).replace(/\s+/g,' ').trim().slice(0,n);
const ARTEN=[['notiz','Notiz','Notizen'],['bild','Bild','Bilder'],['skizze','Skizze','Skizzen'],['referenz','Referenz','Referenzen'],['theorie','Theorie','Theorie'],['modell','Modell','Modelle']];
const ART=new Map(ARTEN.map(a=>[a[0],a]));
const IST=[['ja','Ja','da'],['schwaecher','Schwächer','schwächer'],['nein','Nicht mehr','nicht mehr da']];
const MAX=7;
const ORDNER='Leitidee';
const BEISPIELE=[
  {satz:'Zur Straße verschlossen, zum See ganz offen.',saetze:[['Von der Haustür sieht man durch das Haus bis zum Wasser.','Grundriss EG'],['Die Straßenseite hat eine einzige Öffnung: die Tür.','Nordansicht'],['Kein Zimmer liegt ohne Blick auf den See.','Grundrisse']]},
  {satz:'Drei Generationen unter einem Dach, jede mit eigener Tür.',saetze:[['Jede Wohnung hat einen eigenen Eingang von außen.','Lageplan'],['Alle treffen sich im Hof, niemand muss durch eine fremde Wohnung.','Grundriss EG']]}
];

// Gespeichert wird [{id,text,wo}]; leere Sätze zählen nicht.
function saetze(v){
  const out=[],ids=new Set();
  for(const x of Array.isArray(v)?v:[]){
    const text=kurz(x?.text,300);if(!text)continue;
    let id=/^s\d{1,3}$/.test(s(x?.id))&&!ids.has(x.id)?x.id:'';if(!id)id=freieId([...ids,...(Array.isArray(v)?v:[]).map(y=>s(y?.id))]);
    ids.add(id);out.push({id,text,...(kurz(x?.wo,160)?{wo:kurz(x.wo,160)}:{})});if(out.length>=MAX)break;
  }
  return out;
}
const freieId=ids=>{let n=1;while(ids.includes('s'+n))n++;return 's'+n};
// Was geprüft wird: die Sätze; gibt es noch keine, der Leitsatz selbst.
function fragen(leitidee){const l=saetze(leitidee?.saetze),t=kurz(leitidee?.satz,600);return l.length?l:t?[{id:'satz',text:t}]:[]}
const vorhanden=leitidee=>!!fragen(leitidee).length;

// Antworten {satzId:{ist,notiz}} → Zeile für office_leitidee_pruefungen; der Wortlaut des Satzes bleibt dabei.
function antwortZeile(leitidee,antworten){
  const l=fragen(leitidee),fehlt=l.filter(x=>!IST.some(([k])=>k===antworten?.[x.id]?.ist)).map(x=>x.id);
  return {fehlt,antworten:l.filter(x=>!fehlt.includes(x.id)).map(x=>{const a=antworten[x.id],n=a.ist==='ja'?'':kurz(a.notiz,600);return {satz:x.id,text:x.text,ist:a.ist,...(n?{notiz:n}:{})}})};
}
const istName=k=>(IST.find(x=>x[0]===k)||[])[2]||'';
function zusammen(antworten){
  const n=k=>(antworten||[]).filter(a=>a?.ist===k).length;
  return [[n('ja'),'da'],[n('schwaecher'),'schwächer'],[n('nein'),'nicht mehr da']].filter(([z])=>z).map(([z,t])=>z+' '+t).join(', ');
}
// Je Satz seine Antworten, die älteste zuerst; eine Prüfung ohne den Satz zählt nicht.
function verlauf(pruefungen,id){
  return [...(pruefungen||[])].sort((a,b)=>s(a.created_at).localeCompare(s(b.created_at))).map(p=>{const a=(Array.isArray(p.antworten)?p.antworten:[]).find(x=>x?.satz===id);return a&&istName(a.ist)?{ist:a.ist,notiz:s(a.notiz),anlass:s(p.anlass),am:iso(p.created_at)}:null}).filter(Boolean);
}
// «Schlusspräsentation am 04.03.2027» trägt ihren Tag schon; «Sparrunde» bekommt ihn.
const anlassMitTag=(anlass,am)=>/\d{2}\.\d{2}\.\d{4}/.test(s(anlass))?s(anlass):s(anlass)+' am '+tag(am);
const punktText=v=>anlassMitTag(v.anlass,v.am)+': '+istName(v.ist)+(v.notiz?'. '+v.notiz:'');

// Wozu man sie gerade ansieht: die nächsten Abgaben des Terminplans, sonst Entscheidung, Sparen oder etwas anderes.
function anlaesse(plaene,heute,{abgabe,ohneCode}={}){
  const l=[];
  for(const p of plaene||[]){if(p?.state?.project?.entwurf===true)continue;for(const t of p?.state?.tasks||[])if(t?.type==='milestone'&&iso(t.start)&&(!abgabe||abgabe.test(s(t.name))))l.push({text:(ohneCode?ohneCode(t.name):s(t.name))+' am '+tag(t.start),am:iso(t.start),bezug:{terminplan:p.id,vorgang:t.id}})}
  const kommend=l.filter(x=>x.am>=heute).sort((a,b)=>a.am.localeCompare(b.am)).slice(0,3),eben=l.filter(x=>x.am<heute).sort((a,b)=>b.am.localeCompare(a.am)).slice(0,1);
  return [...kommend,...eben,{text:'Entscheidung des Auftraggebers',bezug:{}},{text:'Sparrunde',bezug:{}},{text:'Zwischendurch',bezug:{}}];
}

// ---------- Notizbuch ----------
function eintrag(v){
  const art=ART.has(v?.art)?v.art:'notiz',url=/^https?:\/\/\S+$/i.test(s(v?.url).trim())?s(v.url).trim().slice(0,1000):null;
  return {art,titel:kurz(v?.titel,240),text:s(v?.text).trim().slice(0,8000),quelle:kurz(v?.quelle,400)||null,url,satz_ids:[...new Set((Array.isArray(v?.satz_ids)?v.satz_ids:[]).filter(x=>/^s\d{1,3}$/.test(s(x))))]};
}
const leer=e=>!e.titel&&!e.text&&!e.quelle&&!e.url&&!e.file_id;
function filtern(eintraege,{art='',satz=''}={}){return (eintraege||[]).filter(e=>!e.archiviert&&(!art||e.art===art)&&(!satz||(e.satz_ids||[]).includes(satz)))}
function ordnen(eintraege){return [...(eintraege||[])].sort((a,b)=>(b.sort_order||0)-(a.sort_order||0)||s(b.created_at).localeCompare(s(a.created_at)))}
const zaehlen=eintraege=>Object.fromEntries(ARTEN.map(([k])=>[k,(eintraege||[]).filter(e=>!e.archiviert&&e.art===k).length]));

// Für den Assistenten und das Projektwissen: Leitsatz, Sätze und was die letzte Prüfung ergab.
function text(leitidee,pruefungen=[]){
  if(!vorhanden(leitidee))return '';
  const l=saetze(leitidee.saetze),p=[...(pruefungen||[])].sort((a,b)=>s(b.created_at).localeCompare(s(a.created_at)))[0];
  return [kurz(leitidee.satz,600)&&'Leitidee: '+kurz(leitidee.satz,600),...l.map((x,i)=>(i+1)+'. '+x.text+(x.wo?' (zu sehen: '+x.wo+')':'')),p&&'Zuletzt geprüft: '+anlassMitTag(p.anlass,p.created_at)+': '+zusammen(p.antworten)+'.'].filter(Boolean).join('\n');
}
const api={ARTEN,ART,IST,MAX,ORDNER,BEISPIELE,saetze,freieId,fragen,vorhanden,antwortZeile,istName,zusammen,verlauf,punktText,anlassMitTag,anlaesse,eintrag,leer,filtern,ordnen,zaehlen,text,tag,iso};
root.TBA_LEITIDEE_KERN=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
