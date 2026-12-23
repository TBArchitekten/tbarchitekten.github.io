/* TBA Office · Der Projektstartvermerk schreibt sich mit (23.12.2026, Claude; Edgar Martínez, 23.12.: «Concuerdo con lo que tú propones»).
   Was beim Projektbeginn beantwortet, im Projektauftakt besprochen und in den Unterlagen des Projekts belegt ist, gehört in den Vermerk und
   in sein Protokoll (M00). Hier steht, welche Angabe in welches Feld kommt, und wie sie sich mit dem verträgt, was dort schon steht: Leeres
   wird gefüllt, Eingetragenes bleibt, außer jemand sagt «Ersetzen». Wie das geht, steht in werk(); das Kick-off nimmt dasselbe
   (kickoff-kern.js). Ohne DOM und ohne Netz: window.TBA_STARTVERMERK, module.exports. */
(function(root){
'use strict';
const hol=(n,d)=>root[n]||(typeof require==='function'?require(d):null),T=()=>hol('TBA_PD_TEXTE','./projektdokumente-texte.js'),P=()=>hol('TBA_PROJEKTANGABEN','./projektangaben-kern.js'),B=()=>hol('TBA_BESPRECHUNG','./besprechung-kern.js');
const ART='projektstartvermerk',s=v=>v===undefined||v===null?'':String(v),eins=t=>s(t).replace(/\s+/g,' ').trim(),glatt=t=>s(t).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim(),tag=i=>/^\d{4}-\d{2}-\d{2}/.test(s(i))?s(i).slice(8,10)+'.'+s(i).slice(5,7)+'.'+s(i).slice(0,4):'';

/* ---------- Die Felder, die sich füllen lassen ---------- */
// feld → {block, woran die Zeile zu erkennen ist, name}. Die KI nennt nur diese Felder (office-besprechung-ai, VERMERK; ein Test
// vergleicht beide und prüft, dass jede Zeile in der Bürovorlage steht).
const FELDER={
  auftraggeber:{block:'kopf',name:'Auftraggeber'},
  '1.1':{block:'grundlagen',name:'Freigabe der Vorplanung'},'1.2':{block:'grundlagen',name:'Kostenschätzung und Kostenvorgabe'},'1.3':{block:'grundlagen',name:'DIN 276 im Vertrag'},'1.4':{block:'grundlagen',name:'Vermessung'},
  '1.5':{block:'grundlagen',name:'Baugrund'},'1.6':{block:'grundlagen',name:'Bestandsunterlagen'},'1.7':{block:'grundlagen',name:'Bebauungsplan und Satzungen'},'1.8':{block:'grundlagen',name:'Raumprogramm'},'1.9':{block:'grundlagen',name:'Genehmigungsweg'},
  'leistung:a':{block:'grundleistungen',code:'a)',name:'Grundleistung a) Entwurfsplanung'},'leistung:b':{block:'grundleistungen',code:'b)',name:'Grundleistung b) Koordination und Integration'},'leistung:c':{block:'grundleistungen',code:'c)',name:'Grundleistung c) Objektbeschreibung'},
  'leistung:d':{block:'grundleistungen',code:'d)',name:'Grundleistung d) Genehmigungsfähigkeit'},'leistung:e':{block:'grundleistungen',code:'e)',name:'Grundleistung e) Kostenberechnung'},'leistung:f':{block:'grundleistungen',code:'f)',name:'Grundleistung f) Terminplan'},'leistung:g':{block:'grundleistungen',code:'g)',name:'Grundleistung g) Dokumentation'},
  besondere:{block:'besondere',name:'Besondere Leistung'},weitere:{block:'weitere',name:'Weitere Leistung'},ausschluesse:{block:'ausschluesse',name:'Ausschlüsse'},
  'fp:TWP':{block:'fachplaner',name:'Tragwerksplanung'},'fp:HLS':{block:'fachplaner',name:'HLS'},'fp:ELT':{block:'fachplaner',name:'Elektro'},'fp:BPH':{block:'fachplaner',name:'Bauphysik'},'fp:BRS':{block:'fachplaner',name:'Brandschutz'},'fp:GEO':{block:'fachplaner',name:'Geotechnik'},'fp:VER':{block:'fachplaner',name:'Vermessung (Büro)'},'fp:FRA':{block:'fachplaner',name:'Freianlagen'},
  'P-FPL':{block:'parameter',name:'Fachplaner bei Phasenbeginn beauftragt'},'P-DIS':{block:'parameter',name:'Beteiligte Disziplinen'},'P-GKL':{block:'parameter',name:'Gebäudeklasse und Sonderbau'},'P-AGT':{block:'parameter',name:'Art des Auftraggebers'},'P-KOT':{block:'parameter',name:'Kostenberechnung: Fassung und Tiefe'},
  'P-THE':{block:'parameter',name:'Themenpakete'},'P-MUS':{block:'parameter',name:'Muster und Mustermappe'},'P-BES':{block:'parameter',name:'Neubau oder Bestand'},'P-GRO':{block:'parameter',name:'Projektgröße'},
  'rolle:leitung':{block:'rollen',thema:'Projektleitung',name:'Projektleitung'},'rolle:plaene':{block:'rollen',thema:'Bearbeitung Grundrisse',name:'Bearbeitung der Pläne'},'rolle:themen':{block:'rollen',thema:'Themenpakete',name:'Themenpakete, wer'},'rolle:kosten':{block:'rollen',thema:'Kostenplanung',name:'Kostenplanung'},'rolle:planliste':{block:'rollen',thema:'Planliste und Ablage',name:'Planliste und Ablage'},'rolle:freigabe':{block:'rollen',thema:'Prüfung und Freigabe',name:'Prüfung und Freigabe'}
};
const GRUPPE={kopf:'Auftrag',grundlagen:'Grundlagen',grundleistungen:'Leistungsumfang',besondere:'Leistungsumfang',weitere:'Leistungsumfang',ausschluesse:'Leistungsumfang',fachplaner:'Fachplaner',parameter:'Parameter',rollen:'Rollen im Büro',m00:'Protokoll',top:'Protokoll',offene:'Offene Punkte'};
const REIHENFOLGE=['Auftrag','Grundlagen','Leistungsumfang','Fachplaner','Parameter','Rollen im Büro','Protokoll','Offene Punkte'];
// Honorare gehören nicht in den Vermerk, woher auch immer sie kommen.
const HONORAR=/honorar|stundensatz|stundens(ä|ae)tze|verg(ü|ue)tung/i;

// Woran sich ein Eintrag wiederfindet: am Feld; Leistungen, von denen es mehrere gibt, dazu an ihrem Namen.
const kennung=e=>s(e?.feld)+(/^(besondere|weitere)$/.test(s(e?.feld))?':'+glatt(e.wert).slice(0,80):'');
/* Ein Eintrag {feld,wert,ja,lph,fundstelle} → was in welche Spalte kommt: {key, block, woran, name, werte:{spalte:wert}, neu?} oder null */
function ziel(e){
  const f=FELDER[e?.feld];if(!f)return null;
  const w=eins(e.wert).slice(0,400),ja=e.ja==='ja'||e.ja==='nein'?e.ja:'',q=eins(e.fundstelle).slice(0,200),mitQ=[w,q&&'('+q+')'].filter(Boolean).join(' ');if(!w&&!ja&&!(f.block==='fachplaner'&&q)||HONORAR.test(w))return null;
  const x={key:kennung(e),block:f.block,name:f.name,werte:{}},v=x.werte;
  if(f.block==='kopf')v.auftraggeber=w;
  // Liegt es vor, steht der Stand da und der Haken; fehlt es, steht, was offen ist.
  else if(f.block==='grundlagen'){x.code=e.feld;if(ja==='nein')v.offen=mitQ||'fehlt';else{if(mitQ)v.stand=mitQ;if(ja==='ja')v.bestaetigt='ja'}}
  else if(f.block==='grundleistungen'){x.code=f.code;if(ja)v.beauftragt=ja;if(mitQ)v.bemerkung=mitQ}
  else if(f.block==='besondere'||f.block==='weitere'){if(!w||ja==='nein')return null;x.thema=w;x.sonst={thema:w};v.vereinbart='ja'}
  else if(f.block==='ausschluesse')v.ausschluesse=mitQ;
  else if(f.block==='fachplaner'){x.kuerzel=e.feld.slice(3);if(w)v.buero=w;if(ja)v.beauftragt=ja;if(eins(e.lph))v.lph=eins(e.lph).slice(0,60);if(q)v.bemerkung=q}
  else if(f.block==='parameter'){x.code=e.feld;v.festlegung=w||ja}
  else if(f.block==='rollen'){if(!w)return null;x.thema=f.thema;v.person=w}
  return Object.keys(v).length?x:null;
}
// Ein Satz dazu, wie er in der Liste steht: «Baugrund: Gutachten vom 12.10.2026»
function satz(e){
  const z=ziel(e);if(!z)return '';const v=z.werte,w=z.block==='grundlagen'?v.offen?'offen: '+v.offen:v.stand||'liegt vor':z.block==='grundleistungen'?[v.beauftragt==='nein'?'nicht beauftragt':v.beauftragt==='ja'?'beauftragt':'',v.bemerkung].filter(Boolean).join(', '):z.thema&&v.vereinbart?z.thema:
    z.block==='fachplaner'?[v.buero,v.beauftragt==='nein'?'noch nicht beauftragt':v.beauftragt==='ja'?'beauftragt':'',v.lph&&'LPH '+v.lph.replace(/^LPH\s*/i,'')].filter(Boolean).join(', '):Object.values(v)[0];
  return z.name+': '+w;
}

/* ---------- Aus den Antworten vom Projektbeginn ---------- */
// angaben: {schluessel:{wert,stand}}; Angenommenes und Offenes kommt nicht in den Vermerk.
const FP={BGR:'GEO',TWP:'TWP',HLS:'HLS',ELT:'ELT',BPH:'BPH',BRS:'BRS',VER:'VER',FRA:'FRA'};
function ausAngaben(angaben={}){
  const l=[],w=k=>{const a=angaben[k];return a&&a.stand!=='angenommen'&&a.stand!=='offen'?a.wert:null},t=k=>P().text(k,w(k)),dazu=(feld,wert,x={})=>{if(eins(wert)||x.ja)l.push({feld,wert:eins(wert),ja:'',lph:'',...x})};
  const ag=w('auftraggeber');if(ag){dazu('auftraggeber',ag.name);dazu('P-AGT',ag.art==='oeffentlich'?'öffentlich':ag.art?'privat'+(ag.art==='bautraeger'?' (Bauträger)':ag.art==='firma'?' (Unternehmen)':''):'')}
  const m=w('aufgabe')?.massnahme;dazu('P-BES',m==='neubau'?'Neubau':m?'Bestand ('+P().name(P().MASSNAHME,m)+')':'');
  if(t('kostenvorgabe'))dazu('1.2','Kostenvorgabe '+t('kostenvorgabe'));
  if(t('baurecht'))dazu('1.7',t('baurecht'));
  const f=Object.entries(w('fachplaner')||{}).filter(([k])=>FP[k]);for(const [k,v] of f)if(v==='beauftragt'||v==='angefragt')l.push({feld:'fp:'+FP[k],wert:'',ja:v==='beauftragt'?'ja':'',lph:'',...(v==='angefragt'?{fundstelle:'angefragt'}:{})});
  dazu('P-DIS',f.filter(([,v])=>v&&v!=='nicht').map(([k])=>FP[k]).join(', '));
  return l;
}

/* ---------- Aus dem Gespräch: das Protokoll zu M00 ---------- */
const istAuftakt=b=>(b?.punkte||[]).some(p=>/^s:auftakt:/.test(s(p?.id)));
const ROLLE=[['auftraggeber','Auftraggeber'],['team','Büro'],['fachplaner','Fachplanung'],['sonstige','Weitere']];
// b: Gespräch mit Ergebnissen (wie besprechung-kern.js register); ich: wer es aufschreibt → Ziele wie oben, dazu neue Zeilen {block,neu:{thema,…}}
function ausGespraech(b,{ich=''}={}){
  if(!istAuftakt(b))return [];
  const l=[],erg=p=>eins(B().ergebnisText(p)),wer=x=>eins(x?.wer),punkte=(b.punkte||[]).filter(p=>B().hat(p)),neu=b.neu||[];
  for(const [k,name,v] of [['datum_ort','Datum, Ort',[tag(b.datum),s(b.zeit)&&s(b.zeit).slice(0,5)+' Uhr',eins(b.ort)].filter(Boolean).join(', ')],['teilnehmende','Teilnehmende',ROLLE.map(([r,n])=>[n,(b.mit||[]).filter(p=>s(p.rolle)===r||r==='sonstige'&&!ROLLE.some(q=>q[0]===p.rolle)).map(p=>eins(p.name)).filter(x=>x&&x!==n)]).filter(([,n])=>n.length).map(([n,x])=>n+': '+x.join(', ')).join(' · ')],['protokoll','Protokoll',eins(ich)],['verteiler','Verteiler','alle Teilnehmenden']])if(v)l.push({key:'m00:'+k,block:'m00',name,werte:{[k]:v}});
  const zeile=(q,text)=>Object.fromEntries(Object.entries({ergebnis:text.slice(0,1500),wer:wer(q),bis:tag(q?.bis)}).filter(([,v])=>v));
  for(const p of punkte){
    const m=/^s:auftakt:(\d+)$/.exec(s(p.id)),text=p.erg.status==='offen'?eins(p.erg.text)?'offen: '+erg(p):'offen':erg(p);
    if(m)l.push({key:'top:'+m[1],block:'top',code:m[1],name:'TOP '+m[1],werte:zeile(p.erg,text)});
    // Was sonst besprochen wurde, bekommt eine eigene Zeile hinter den festen Punkten.
    else if(p.art!=='termine'&&p.art!=='rueckmeldung')l.push({key:'dazu:'+p.id,block:'top',name:'Weiterer Punkt',neu:{thema:eins(p.titel),...zeile(p.erg,text)}});
  }
  for(const n of neu.filter(n=>n.art==='festlegung'))l.push({key:'dazu:'+n.id,block:'top',name:'Weiterer Punkt',neu:{thema:eins(n.titel),...zeile(n,eins(n.text)||'festgelegt')}});
  const schritte=neu.filter(n=>n.art==='aufgabe').map(n=>{const x=[wer(n),n.bis&&'bis '+tag(n.bis)].filter(Boolean).join(', ');return '– '+eins(n.titel)+(x?' ('+x+')':'')});
  if(schritte.length)l.push({key:'top:9',block:'top',code:'9',name:'TOP 9',werte:{ergebnis:schritte.join('\n').slice(0,1500)}});
  const offen=[...punkte.filter(p=>p.art!=='termine'&&(p.erg.status==='offen'||p.erg.status==='vertagt')).map(p=>[p.titel,p.erg]),...neu.filter(n=>/^(klaerung|frage|entscheidung)$/.test(n.art)).map(n=>[n.titel,n])];
  for(const [titel,q] of offen)l.push({key:'offen:'+glatt(titel).slice(0,60),block:'offene',name:'Offener Punkt',neu:{thema:eins(titel),...Object.fromEntries(Object.entries({verantwortlich:wer(q),termin:tag(q.bis)}).filter(([,v])=>v))}});
  return l;
}

/* ---------- Mit dem abgleichen, was dort steht ---------- */
/* Ein Dokument mit festen Zeilen (projektdokumente-texte.js) füllen, ohne etwas zu verlieren. art: das Dokument; kennung, ziel, satz: was ein
   Eintrag ist und wohin er gehört. Ein Ziel: {key, block, name, werte:{spalte:wert}} für eine Zeile, die an code, kuerzel, thema oder an
   {spalte:wert} zu erkennen ist (gibt es sie nicht, entsteht sie aus «sonst»), oder {key, block, name, neu:{…}, woran} für eine neue. */
function werk({art:ART,gruppe:GRUPPE,reihenfolge:REIHENFOLGE,kennung,ziel,satz}){
/* Mehrere Quellen zum selben Feld: Die erste gilt, die zweite füllt, was sie offen lässt. Was so nicht im Text steht, kommt zuletzt. */
function zusammen(eintraege){
  const m=new Map();for(const e of [...eintraege.filter(x=>!x.ohne_beleg),...eintraege.filter(x=>x.ohne_beleg)]){const k=kennung(e),da=m.get(k);if(!da)m.set(k,{...e});else for(const f of ['wert','ja','lph','fundstelle'])if(!s(da[f]).trim()&&!e.ohne_beleg)da[f]=e[f]}
  return [...m.values()];
}
// zeilen: [{id,daten}] des Dokuments.
const passt=(d,z)=>d?.block===z.block&&(z.an?Object.entries(z.an).every(([k,v])=>glatt(d[k])===glatt(v)||k==='disziplin'&&T().kuerzelVon(d[k])===v):z.code?eins(d.code)===z.code:z.kuerzel?eins(d.kuerzel)===z.kuerzel:z.thema?glatt(d.thema).startsWith(glatt(z.thema))||z.block!=='rollen'&&(glatt(d.thema).includes(glatt(z.thema))||glatt(z.thema).includes(glatt(d.thema))):true);
/* → [{key,name,gruppe,zeile,alt,neu,art}]; art: 'leer' (dort steht nichts, oder das Neue führt es nur weiter: «11.01.2027» und
   «11.01.2027, 10:00 Uhr, im Büro»), 'anders' (dort steht etwas anderes), 'dazu' (neue Zeile).
   Was schon genau so dort steht, fehlt in der Liste. */
function vergleich(zeilen,ziele){
  const l=[];
  for(const z of ziele){
    if(z.neu){const w=z.woran||'thema';if(!zeilen.some(r=>r.daten?.block===z.block&&glatt(r.daten[w])===glatt(z.neu[w])))l.push({key:z.key,name:z.name,gruppe:GRUPPE[z.block],block:z.block,zeile:null,neu:z.neu,art:'dazu'});continue}
    const r=zeilen.find(q=>passt(q.daten,z));
    if(!r){if(z.sonst)l.push({key:z.key,name:z.name,gruppe:GRUPPE[z.block],block:z.block,zeile:null,neu:{...z.sonst,...z.werte},art:'dazu'});continue}
    const d=r.daten,alt={},neu={};for(const [k,v] of Object.entries(z.werte))if(glatt(d[k])!==glatt(v)){alt[k]=s(d[k]);neu[k]=v}
    if(Object.keys(neu).length)l.push({key:z.key,name:z.name,gruppe:GRUPPE[z.block],block:z.block,zeile:r.id,alt,neu,art:Object.entries(alt).some(([k,v])=>v.trim()&&!glatt(neu[k]).startsWith(glatt(v)))?'anders':'leer'});
  }
  return l;
}
/* Der Auftrag für office_besprechung_festhalten und die Seite des Dokuments. eintraege: von KI, Unterlagen oder Projektbeginn; ziele: aus dem
   Gespräch; weg: was niemand will; ersetzen: wo das Neue gilt (beides Kennungen). zeilen=null: Es gibt das Dokument noch nicht.
   → {art, anlegen:[daten]} oder {art, zeilen:[{zeile,alt,daten}],neu:[daten]}, dazu zahl: wie viele Angaben hineinkommen; null, wenn nichts zu tun ist. */
function auftrag({zeilen=null,eintraege=[],ziele=[],weg=new Set(),ersetzen=new Set(),ctx={}}={}){
  const alle=[...zusammen(eintraege).map(ziel).filter(Boolean),...ziele].filter(z=>!weg.has(z.key)),frisch=!zeilen,da=frisch?T().vorlage(ART,ctx).map((daten,i)=>({id:'v'+i,daten:{...daten}})):zeilen.map(r=>({id:r.id,daten:{...r.daten}}));
  const aend=new Map(),neu=[];let zahl=0;
  for(const v of vergleich(da,alle)){
    if(v.art==='dazu'){
      const nach=[...da,...neu.map(daten=>({id:null,daten}))],d={...T().neueZeile(ART,v.block,nach,v.neu[T().neuFeld(T().block(ART,v.block))]),...v.neu,block:v.block};neu.push(d);zahl++;continue;
    }
    // Was die Vorlage aus dem Projekt vorgibt, weicht dem, was gesagt oder belegt ist; was jemand eingetragen hat, nur auf Wunsch. Halb
    // übernommen wird nichts: «angefordert» und der Haken «bestätigt» daneben wären falsch.
    if(v.art==='anders'&&!frisch&&!ersetzen.has(v.key))continue;
    const r=da.find(q=>q.id===v.zeile);Object.assign(r.daten,v.neu);const a=aend.get(r.id)||{zeile:r.id,alt:{},daten:{}};for(const k of Object.keys(v.neu)){if(!(k in a.alt))a.alt[k]=v.alt[k];a.daten[k]=v.neu[k]}aend.set(r.id,a);zahl++;
  }
  if(!zahl&&!frisch)return null;
  if(!frisch)return {art:ART,zeilen:[...aend.values()],neu,zahl};
  // Neue Zeilen stehen gleich an ihrem Platz, hinter der letzten Zeile ihres Abschnitts.
  const l=da.map(r=>r.daten);for(const d of neu){let i=l.map(x=>x.block).lastIndexOf(d.block);if(i<0){const folge=T().gespeichert(ART).map(b=>b.id),vor=folge.slice(0,folge.indexOf(d.block));i=l.map(x=>vor.includes(x.block)).lastIndexOf(true)}l.splice(i+1,0,d)}
  return {art:ART,anlegen:l,zahl};
}
/* Was die Seite zum Ansehen zeigt: je Eintrag ein Satz, ob er hineinkommt, und was dort schon steht. an: {kennung:true|false}, was jemand
   angehakt oder abgehakt hat. Ohne das gilt: hinein, außer es stand so nicht im Text oder dort steht schon etwas anderes. */
function vorschau({zeilen=null,eintraege=[],ziele=[],an={}}={}){
  const l=[],zeigen=(key,text,v,gut,fundstelle='')=>{const anders=!!zeilen&&v.art==='anders',dort=anders?Object.values(v.alt).filter(x=>x.trim()).join(' · '):'';l.push({key,text,gruppe:v.gruppe,dort,...(fundstelle?{fundstelle}:{}),...(gut?{}:{ohneBeleg:true}),an:key in an?!!an[key]:gut&&!anders})};
  for(const e of zusammen(eintraege)){const z=ziel(e),v=z&&vergleich(zeilen||T().vorlage(ART).map((daten,i)=>({id:'v'+i,daten})),[z])[0];if(v)zeigen(z.key,satz({...e,fundstelle:''}),v,!e.ohne_beleg,eins(e.fundstelle))}
  // Das Protokoll kommt von selbst hinein; zu entscheiden ist nur, wo schon etwas anderes steht.
  if(zeilen)for(const z of ziele){const v=vergleich(zeilen,[z])[0];if(v?.art==='anders')zeigen(z.key,z.name+': '+Object.values(v.neu).join(' · '),v,true)}
  return l.sort((a,b)=>REIHENFOLGE.indexOf(a.gruppe)-REIHENFOLGE.indexOf(b.gruppe));
}
const auswahl=l=>({weg:new Set(l.filter(x=>!x.an).map(x=>x.key)),ersetzen:new Set(l.filter(x=>x.an&&x.dort).map(x=>x.key))});
return {ART,zusammen,vergleich,vorschau,auswahl,auftrag};
}
const {zusammen,vergleich,vorschau,auswahl,auftrag}=werk({art:ART,gruppe:GRUPPE,reihenfolge:REIHENFOLGE,kennung,ziel,satz});
const api={ART,TITEL:'Projektstartvermerk',FELDER,GRUPPE,REIHENFOLGE,HONORAR,werk,kennung,zusammen,ziel,satz,ausAngaben,istAuftakt,ausGespraech,vergleich,vorschau,auswahl,auftrag};
root.TBA_STARTVERMERK=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
