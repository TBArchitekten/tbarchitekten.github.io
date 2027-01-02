/* TBA Office · Vorschriften: Fundstellen, Sätze und Wortlaut (25.12.2026, Claude). Was die Seite, die Karten und die Tests gemeinsam brauchen: eine
   Zeile aus vorschriften-themen.js lesen, prüfen, ob sie im geltenden Text noch steht, Themen und Paragrafen finden, den Wortlaut zeigen und zwei
   Fassungen vergleichen. Rein, ohne DOM und Netz (Browser: window.TBA_VORSCHRIFTEN, Node: module.exports).
   Der Wortlaut kommt als Knoten aus der Datenbank; ihre Form steht in supabase/functions/office-vorschriften/lesen.mjs. */
(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory(require('./vorschriften-themen.js'),require('./vorschriften-verweis.js'));else root.TBA_VORSCHRIFTEN=factory(root.TBA_VORSCHRIFTEN_THEMEN,root.TBA_VORSCHRIFTEN_VERWEIS)})(typeof globalThis!=='undefined'?globalThis:this,function(T,V){
'use strict';
const {verweise,finde}=V;
const s=v=>v===null||v===undefined?'':String(v),esc=t=>s(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eins=t=>s(t).replace(/\s+/g,' ').trim(),datum=i=>/^\d{4}-\d{2}-\d{2}/.test(s(i))?s(i).slice(8,10)+'.'+s(i).slice(5,7)+'.'+s(i).slice(0,4):'';
const FELD={BUND:'bund',BY:'by',BW:'bw'};
// Die Liste der Gesetze nach Sachen (office_vorschriften.gruppe, quellen.mjs)
const FACH=Object.freeze([['planung','Planungsrecht'],['bauordnung','Bauordnung und Verfahren'],['sonderbau','Sonderbauten'],['technik','Technische Baubestimmungen und Richtlinien'],['energie','Energie'],['pflege','Wohnen mit Pflege'],['nachbar','Nachbarrecht'],['denkmal','Denkmalschutz'],['umwelt','Natur, Wasser, Boden, Straßen'],['wohnen','Wohnfläche und Eigentum'],['arbeit','Arbeitsstätten und Baustelle'],['vertrag','Vertrag, Honorar, Datenschutz'],['vergabe','Vergabe und VOB'],['muster','Muster der Bauministerkonferenz']]);
/* Richtlinien und Technische Baubestimmungen zählen «Nr. 5.2.1» statt §; in der Datenbank steht bei ihnen «§». kopf(v): der Kopf mit der richtigen Einheit. */
const REGELWERK=new Set(V.GESETZE.filter(l=>l.einheit==='Nr.').map(l=>l.id)),kopf=v=>v&&REGELWERK.has(v.id)?{...v,einheit:'Nr.'}:v;
/* Vom Office zusammengesetzt, weil das Portal des Landes Maschinen ausschließt (scripts/vorschriften/laender.py): die Fassung im Gesetzblatt und jede spätere
   Änderung. Beim Denkmalschutz ist der Anfang bei fünf Ländern eine Textsammlung von 2023. */
const GESETZBLATT='bw-lbovvo bw-gavo bw-vstaettvo bw-vkvo bw-nrg bw-feuvo bw-klimag bw-pvpfvo bw-lkreiwig bw-wg bw-natschg bw-zwewg hh-hbauo hh-garvo hh-vstaettvo hh-bevo hh-vkvo hh-wbg hh-dschg ni-nbauo ni-dvonbauo ni-nbauvorlvo ni-nvstaettvo ni-nbestaettvo ni-nuwg th-thuerbo th-bauvorlvo th-garvo th-vkvo th-wtg th-nrg rp-garstellvo rp-vstaettvo rp-vkvo rp-lwtg he-gav he-hgbp be-bauvorlv be-betrvo be-wtg be-nachbg mv-wotg sh-bauvorlvo sh-garvo sh-feuvo sh-eltbauvo sh-vstaettvo sh-vkvo sh-bevo sh-nachbg'.split(' '),SAMMLUNG='bw-dschg be-dschg mv-dschg ni-dschg th-dschg'.split(' ');
// Aus dem amtlichen PDF gelesen (quellen.mjs, art 'ablage'): einmal in der Woche, nicht jede Nacht mit der Quelle verglichen. Sachsens Liste liest das Office von der Seite des Landes.
const ABLAGE=new Set([...[...REGELWERK].filter(v=>v!=='sn-vwvtb'),...GESETZBLATT,...SAMMLUNG,...'bund-dsgvo bund-voba bund-vobb mv-lbauo he-hbo he-dschg be-bauobln bw-tpqg hh-bauvorlvo rp-dschg rp-lbauo rp-bauuntpruefvo rp-lnrg he-nachbrg he-hber he-hvkr he-hvstaettr hb-bremlbo hb-dschg hb-wobeg ni-nnachbg sh-lbo sh-dschg sh-sbstg sl-lbo sl-bauvorlvo sl-vstaettvo sl-hochhvo sl-nachbg sl-dschg st-bauo st-nbg mv-garvo bund-mbo bund-mbauvorlv bund-mgarvo bund-mvstaettvo bund-mvkvo bund-mbevo bund-mfeuv bund-meltbauvo'.split(' ')]);
// Eine Richtlinie der Bauministerkonferenz, die jedes Land mit seinen Technischen Baubestimmungen einführt; und ob ein Thema auf eine zurückgreift
const richtlinie=v=>REGELWERK.has(v)&&s(v).startsWith('bund-'),mitRichtlinie=t=>(t.by||[]).some(z=>richtlinie(s(z[0]).split(':')[0]));
const stueckName=(v,mehrere=false)=>v?.einheit==='Art.'?'Artikel':v?.einheit==='Nr.'?mehrere?'Abschnitte':'Abschnitt':mehrere?'Paragrafen':'Paragraf';
const THEMA=new Map(T.THEMEN.map(t=>[t.id,t]));

// ---------- Zeilen ----------
/* Beschlossen, aber noch nicht verkündet: Den Tag kennt noch niemand. '?' liegt nach jedem Datum. */
const OFFEN='?';
/* '36/1' → {v:'by-baybo', s:'36', a:'1', ab:'', bis:''}; ab: gilt erst ab diesem Tag, bis: gilt nur bis zum Tag davor; beide auch OFFEN.
   'bund-mlar:4-1/4.1.2': eine Richtlinie des Bundes der Länder, die das Land eingeführt hat */
function stelle(ref,land){
  const m=/^(?:([a-z][a-z0-9]*(?:-[a-z0-9]+)?):)?([a-z0-9-]+)\/([0-9a-z.]*)(?:([@~])(\d{4}-\d{2}-\d{2}|\?))?$/.exec(s(ref));if(!m)return null;
  const v=m[1]?m[1].includes('-')?m[1]:land.toLowerCase()+'-'+m[1]:T.BAUORDNUNG[land];return v?{v,s:m[2],a:m[3],ab:m[4]==='@'?m[5]:'',bis:m[4]==='~'?m[5]:''}:null;
}
// «GK 4», «GK 2 und 3», «GK 1 bis 3» am Anfang eines Satzes → [4], [2,3], [1,2,3]
function klassen(satz){
  const m=/^GK (\d)(?: (und|bis) (\d))?/.exec(s(satz));if(!m)return null;const a=+m[1],b=+(m[3]||m[1]);return m[2]==='und'?[a,b]:Array.from({length:b-a+1},(_,i)=>a+i);
}
function zeilen(thema,land){
  const t=typeof thema==='string'?THEMA.get(thema):thema;
  return (t?.[FELD[land]]||[]).map(([ref,satz,...rest])=>{const gk=t.alle?null:klassen(satz),ab=rest.find(x=>typeof x==='object');return {satz,gk,anker:rest.filter(x=>typeof x==='string'),...(ab||{}),...stelle(ref,land)}});
}
/* Was für Themen und Länder zu laden ist: Map Vorschrift → Set der Schlüssel. */
function gebraucht(themen,laender){const m=new Map();for(const t of themen)for(const l of laender)for(const z of zeilen(t,l)){if(!m.has(z.v))m.set(z.v,new Set());m.get(z.v).add(z.s)}return m}

const ohneMarken=t=>s(t).replace(/⟨\d+[a-z]?⟩/g,'');
function text(k,{saetze=false}={}){
  const satz=t=>saetze?t:ohneMarken(t),r=[];
  const geh=l=>{for(const x of l||[]){
    if(x[0]==='a'){const vor=r.length;geh(x[2]);if(x[1]){const nr=/\./.test(x[1])?x[1]:'('+x[1]+')';if(r.length>vor)r[vor]=nr+' '+r[vor];else r.push(nr)}}
    else if(x[0]==='p')r.push(satz(x[1]));
    else if(x[0]==='l')for(const [z,n] of x[1]){const vor=r.length;geh(n);if(r.length>vor)r[vor]=z+' '+r[vor];else r.push(z)}
    else if(x[0]==='t')for(const z of [...x[1],...x[2]])r.push(z.map(c=>satz(c[0]).replace(/\n/g,' ')).join(' | '));
    else if(x[0]==='b')r.push('['+(x.length>2?'Bild: '+[x[2],x[3]].filter(Boolean).join('. '):'Abbildung: '+x[1])+']');else if(x[0]==='f')r.push(satz(x[1]))}};
  geh(k);return r.join('\n');
}
/* Eine Leistungsphase der HOAI ist ein Ziel für sich, obwohl sie in einer Tabelle steht: a = 'lph3', mit den Buchstaben der Grundleistungen 'lph3.ab', in der
   Anlage 1 mit ihrem Abschnitt '1.2.2lph3'. → {nr, n, l} oder null */
const phaseVon=a=>{const m=/^(\d+(?:\.\d+)*)?lph([1-9])(?:\.([a-k]+))?$/.exec(s(a));return m?{nr:m[1]||'',n:m[2],l:m[3]||''}:null},PHASE=/^LPH ([1-9])\b/;
const tabellen=k=>(k||[]).flatMap(x=>x[0]==='a'?tabellen(x[2]):x[0]==='l'?x[1].flatMap(([,n])=>tabellen(n)):x[0]==='t'?[x]:[]);
/* Die Leistungsphasen einer Anlage: [{a:'lph3', name:'Entwurfsplanung'}]; leer, wenn sie keine hat. In der Anlage 1 je Abschnitt. */
function phasen(teil){
  const von=(k,nr)=>tabellen(k).flatMap(t=>t[2].map(r=>/^LPH ([1-9]) (.+)$/.exec(eins(r[0]?.[0]))).filter(Boolean).map(m=>({a:nr+'lph'+m[1],n:m[1],name:m[2].replace(/ \(.*$/,'')})));
  return (teil?.inhalt||[]).flatMap(x=>x[0]==='a'?von(x[2],/\./.test(x[1])?x[1]:''):von([x],''));
}
/* Ein Absatz eines Paragrafen; bei einer Richtlinie die Nummer mit allem, was unter ihr steht: «5.2.1» ist oft nur eine Überschrift über 5.2.1.1 und 5.2.1.2. */
function absatz(teil,a){
  const k=teil?.inhalt||[],p=phaseVon(a);if(!a)return k;if(!p)return k.filter(x=>x[0]==='a'&&(x[1]===a||s(x[1]).startsWith(a+'.')));
  for(const t of tabellen(p.nr?k.filter(x=>x[0]==='a'&&x[1]===p.nr):k)){const ab=t[2].findIndex(r=>PHASE.exec(s(r[0]?.[0]))?.[1]===p.n);if(ab<0)continue;let bis=ab+1;while(bis<t[2].length&&!PHASE.test(s(t[2][bis][0]?.[0])))bis++;return [['t',t[1],t[2].slice(ab,bis)]]}
  return [];
}
/* Was in einer Leistungsphase gemeint ist, zum Markieren: die Zeilen «a) …» der genannten Buchstaben */
const gemeint=(teil,a)=>{const p=phaseVon(a);return !p?.l?[]:tabellen(absatz(teil,a)).flatMap(t=>t[2].flatMap(r=>s(r[0]?.[0]).split(/\n(?=[a-k]\))/).filter(z=>p.l.includes(z[0])&&z[1]===')').flatMap(z=>z.split('\n'))))};
/* Steht der Satz noch im geltenden Text? 'gilt'; 'ab': erst später, ab z.ab; 'vorbei': galt nur bis z.bis; 'weg': der Text hat sich geändert, ohne dass das
   Office es vorher wusste; 'neu': gilt seit z.ab, aber der Wortlaut hier ist noch der alte (kopf: der Kopf der Vorschrift oder seit(kopf)); 'fehlt': der
   Artikel ist nicht geladen. Ohne Tag (OFFEN) zählt der nach der Verkündung, sobald sie gelesen ist (abWann); ist die neue Fassung da (ankunft), der Text.
   teile: Map 'by-baybo 36' → {inhalt, …}; null, wenn die Datenbank ihn nicht (mehr) hat. */
function pruefe(z,teile,heute,kopf=''){
  const w=offeneVon(z),da=!!w&&!!ankunft(w,kopf),{ab,bis}=wann(z,kopf);if(bis&&s(heute)>=bis)return 'vorbei';
  const spaeter=!!ab&&!da&&s(heute)<ab,teil=teile.get(z.v+' '+z.s),hierSeit=typeof kopf==='string'?kopf:seit(kopf);
  if(teil===undefined&&!z.ab)return 'fehlt';
  const t=teil?eins(text(absatz(teil,z.a))):'';if(t&&z.anker.length&&z.anker.every(a=>t.includes(eins(a))))return 'gilt';
  return spaeter?'ab':da&&z.bis?'vorbei':z.ab&&(w?!da:hierSeit&&s(hierSeit)<z.ab)?'neu':teil===undefined?'fehlt':'weg';
}
/* Die Tage eines Satzes, wie sie heute bekannt sind: {ab, bis}, OFFEN nur, solange niemand den Tag kennt; ist die neue Fassung da, endet nichts mehr nach Tag. */
const offeneVon=z=>z.ab===OFFEN||z.bis===OFFEN?T.WECHSEL.find(w=>w.v===z.v&&w.ab===OFFEN)||null:null;
function wann(z,kopf){const w=offeneVon(z),tag=w?abWann(w,kopf):'';return {ab:w&&z.ab?tag:z.ab,bis:w&&z.bis?ankunft(w,kopf)?'':tag:z.bis}}
const gkPasst=(z,gk)=>!gk||!z.gk||z.gk.includes(Number(gk));
/* {we:3}: gilt erst ab drei Wohnungen, {ne:2}: ab zwei Nutzungseinheiten. → '' oder der Grund, warum der Satz ein Haus mit so vielen nicht betrifft */
const ZAHLWORT=['','einer','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn'],zuWenige=(z,{wohnungen=null,einheiten=null}={})=>z.we&&wohnungen!==null&&wohnungen<z.we?'Gilt erst ab '+(ZAHLWORT[z.we]||z.we)+' Wohnungen.':z.ne&&einheiten!==null&&einheiten<z.ne?'Im Haus gibt es nur eine Nutzungseinheit.':'';

/* Von einem langen Absatz nur, was die Anker trägt: die Punkte der Aufzählung und Zeilen der Tabelle, mit dem Satz davor; ['…'] steht für das Übrige. */
function ausschnitt(k,anker,grenze=700){
  if(text(k).length<=grenze||!anker?.length)return k;
  const q=anker.map(eins),hat=x=>{const t=eins(text([x]));return q.some(a=>t.includes(a))},punkt=x=>hat(['l',[x]]);
  const mitLuecken=(l,da)=>{const r=[];l.forEach((x,i)=>{if(da[i])r.push(x);else if(r[r.length-1]!==null)r.push(null)});return r};
  const geh=l=>{
    const da=l.map(hat);if(!da.some(Boolean))return l;
    return mitLuecken(l,l.map((x,i)=>da[i]||x[0]==='p'&&!!da[i+1])).map(x=>x===null?['…']:x[0]==='a'?['a',x[1],geh(x[2])]:x[0]==='l'?['l',x[1].some(punkt)?mitLuecken(x[1],x[1].map(punkt)).map(y=>y===null?['',[['…']]]:[y[0],geh(y[1])]):x[1]]
      :x[0]==='t'?['t',x[1],x[2].filter(r=>{const t=eins(r.map(c=>ohneMarken(c[0]).replace(/\n/g,' ')).join(' | '));return q.some(a=>t.includes(a))})]:x);
  };
  const r=geh(k);return text(r).length<text(k).length*.85?r:k;
}

// ---------- Fundstellen in Worten ----------
// «Art. 36 Abs. 2», «Nr. 5.2.1», «Anhang 6 Nr. 4.6»: In einer Richtlinie ist ein Absatz mit Punkt eine eigene Nummer.
/* «(zu § 34 Absatz 4) Grundleistungen im Leistungsbild …»: Im amtlichen Titel einer Anlage steht der Bezug vorn, gelesen wird zuerst, worum es geht. → [Titel, Bezug] */
const titelVon=t=>{const m=/^\((zu [^()]*(?:\([^()]*\)[^()]*)*)\)\s*(\S.*)$/.exec(eins(t?.titel));return m?[m[2],m[1]]:[s(t?.titel),'']};
const phaseKurz=p=>(p.nr?' Nr. '+p.nr:'')+' LPH '+p.n+(p.l?' '+[...p.l].map(x=>x+')').join(', '):'');
const kurz=(v,teil,a='')=>phaseVon(a)?eins(s(teil?.nr)+phaseKurz(phaseVon(a))):/\./.test(s(a))?(/^(?:Anhang|Anlage) (?:\d+|[A-D] \S+)/.exec(s(teil?.nr))?.[0]||'').concat(' Nr. '+a).trim():eins([teil?.nr||'',a?(v?.einheit==='Nr.'?'Nr. ':'Abs. ')+a:''].join(' '));
/* «Art. 36 Abs. 2 BayBO», «§ 19 Abs. 1 der 1. BImSchV» */
const beim=v=>(/^\d/.test(s(v?.kuerzel))?'der ':'')+s(v?.kuerzel),zitat=(v,teil,a='')=>eins(kurz(v,teil,a)+' '+beim(v));
const AUSGABE=/^(?:Fassung|Ausgabe|Stand|Beschluss|Abschnitt) /;
/* In welcher Fassung: Bayern nennt den Tag, der Bund die letzte Änderung; wer nichts nennt, bekommt den Tag, an dem das Office zuletzt gelesen hat. */
function fassung(v,teil=null){
  if(!v)return '';if(teil?.gilt_bis)return 'Fassung bis '+datum(teil.gilt_bis);if(v.gilt_ab)return 'Fassung ab '+datum(v.gilt_ab);
  // Richtlinien, Muster und die VOB nennen ihre Ausgabe selbst.
  if(AUSGABE.test(s(v.stand)))return eins(v.stand);
  // Bayern schreibt die Änderung mitten in den Satz: «…, das zuletzt durch Gesetz vom 8. Juli 2025 (GVBl. S. 219) geändert worden ist».
  const m=/, (?:das|die|der) (?:zuletzt )?durch (.+) ge(?:ändert|aendert) worden (?:ist|sind)/i.exec(s(v.stand))||/ge(?:ändert|aendert) (?:durch )?(.*)$/i.exec(s(v.stand));return m?'geändert durch '+m[1].trim():eins(v.stand)||(v.geprueft_am?'gelesen am '+datum(v.geprueft_am):'');
}
// Dieselbe Angabe über einem Artikel oder Gesetz; die LBO folgt dem Gesetzblatt nicht von selbst.
/* «Erster Teil Allgemeine Vorschriften» steht in der Quelle in zwei Zeilen: «Erster Teil · Allgemeine Vorschriften». */
const EBENE='(?:Teil|Hauptteil|Kapitel|Abschnitt|Unterabschnitt|Titel|Untertitel|Buch)',ABSCHNITT=new RegExp('^((?:[A-ZÄÖÜ][a-zäöüß]{2,12}t(?:er|e|es)|[IVX]+\\.|\\d+[a-z]?\\.) '+EBENE+'|'+EBENE+' (?:[IVX]+|\\d+)[a-z]?)[.:]? +(?=[^\\s·])');
const abschnitt=g=>s(g).replace(ABSCHNITT,'$1 · ');
// Woher der Text kommt, wenn es nicht das Portal oder das Gesetzblatt ist
const HVV='aus der Hessischen Verwaltungsvorschrift Technische Baubestimmungen',HERKUNFT={'he-hbo':'aus der Broschüre des Ministeriums','bund-mlar':'abgedruckt in der Hessischen Verwaltungsvorschrift Technische Baubestimmungen','mv-garvo':'aus dem Sonderdruck des Ministeriums','st-nbg':'aus der Broschüre des Ministeriums der Justiz','he-nachbrg':'aus der Broschüre des Ministeriums der Justiz','sl-nachbg':'aus der Broschüre des Ministeriums der Justiz','sl-vvtb':'die beiden Seiten des Amtsblatts mit allen Abweichungen (S. 1029 und 1031); zwei weitere fehlen','sl-dschg':'vom Office aus einer Textsammlung von 2023 und dem Amtsblatt zusammengestellt','sl-lbo':'vom Office aus der Ausgabe der Ingenieurkammer des Saarlandes und dem Amtsblatt zusammengestellt','rp-lnrg':'vom Office aus der Broschüre des Ministeriums der Justiz und dem Gesetzblatt zusammengestellt','he-hber':HVV,'he-hvkr':HVV,'he-hvstaettr':HVV,'he-hhhr':HVV,'he-mschulbaur':HVV,'he-bverl':'aus der Anlage 2 des Erlasses','nw-vvtb':'Runderlass und Anlage aus dem Ministerialblatt','hh-vvtb':'ohne die Stellen, die Hamburg im Original durchstreicht','sh-vvtb':'Erlass aus dem Amtsblatt, Text von der Seite des Ministeriums','rp-beherbergung':'aus dem Schreiben des Ministeriums der Finanzen','hb-bremlbo':'vom Office aus den Drucksachen der Bürgerschaft zusammengestellt',...Object.fromEntries(['lbo','dschg','sbstg'].map(k=>['sh-'+k,'vom Office aus den Drucksachen des Landtags zusammengestellt'])),'ni-nnachbg':'aus der Ausgabe der Stadt Munster, die Änderungen am Gesetzblatt geprüft',...Object.fromEntries(['schulbaur','feuerwehr','lar','sysboer','luear'].map(k=>['ni-'+k,'aus dem Ministerialblatt'])),'st-bauo':'aus einer nicht amtlichen Abschrift, geprüft an der amtlichen Ausgabe von 2019',...Object.fromEntries(['bauvorlvo','vstaettvo','hochhvo'].map(v=>['sl-'+v,'aus der Ausgabe der Ingenieurkammer des Saarlandes'])),'be-bauobln':'aus der Gegenüberstellung der Senatsverwaltung, einer unverbindlichen Arbeitshilfe','rp-dschg':'aus der Ausgabe der Generaldirektion Kulturelles Erbe','rp-lbauo':'vom Office aus einer Gegenüberstellung des Ministeriums und dem Gesetzblatt zusammengestellt','rp-bauuntpruefvo':'vom Office aus einer Gegenüberstellung des Ministeriums und dem Gesetzblatt zusammengestellt',
  ...Object.fromEntries(GESETZBLATT.map(v=>[v,'vom Office aus dem Gesetzblatt zusammengestellt'])),...Object.fromEntries(SAMMLUNG.map(v=>[v,'vom Office aus einer Textsammlung von 2023 und dem Gesetzblatt zusammengestellt']))};
// Ob spätere Änderungen erst ankommen, wenn sie jemand einarbeitet: Landesrecht, dessen Quelle das Office nicht jede Nacht liest
const vonHand=v=>v?.id==='bw-lbo'||!['BUND','BY'].includes(v?.land)&&ABLAGE.has(v?.id);
/* Länder, deren Gesetz- und Verordnungsblatt das Office jede Nacht weiterliest (office-vorschriften/landesblatt.mjs): Dort steht am Gesetz, was verkündet und hier noch nicht
   eingearbeitet ist. blattgesetz(v): eines der Gesetze, für die das gilt; Richtlinien stehen im Ministerialblatt, und Schwerin führt nur Hefte mit Gesetzen. */
const MITGELESEN=new Set('BW BE HE HH NI RP TH MV SH SL'.split(' ')),NICHT_IM_BLATT=new Set('he-hber he-hvkr he-hvstaettr mv-garvo'.split(' ')),blattgesetz=v=>MITGELESEN.has(v?.land)&&vonHand(v)&&!REGELWERK.has(v?.id)&&!NICHT_IM_BLATT.has(v?.id);
/* Die Nummer eines Heftes: Das Saarland hat Hefte mit Buchstaben («49B», abgelegt als 492); Kiel vergibt Nummern, bevor verkündet wird, dort sagt nur der Tag etwas. */
const heftNr=(land,nr)=>land==='SL'?Math.floor(nr/10)+' ABCDEFGHI'.charAt(nr%10).trim():String(nr);
/* Bis wohin das Blatt eines Landes gelesen ist. zeilen: seine jüngsten in office_landesblatt. Steht eines aus (offen), nur bis zu dem davor. */
function blattStand(land,zeilen){
  const l=(zeilen||[]).filter(z=>z.land===undefined||z.land===land),offen=l.filter(z=>z.offen).map(z=>z.am).sort()[0]||'',nachTag=land==='SH'||land==='SL',da=l.filter(z=>!z.offen&&(!offen||z.am<offen)).sort((a,b)=>nachTag?b.am.localeCompare(a.am)||b.nr-a.nr:b.jahr-a.jahr||b.nr-a.nr);
  return da[0]?{am:da[0].am,nr:land==='SH'?'':heftNr(land,da[0].nr)}:null;
}
/* Warum «Prüfen» in einem Land nicht rechnet. da: Die Bauordnung steht hier im Wortlaut, nur ihre Zahlen fehlen. */
const ohneWortlaut=land=>'Für '+land+' hat das Office die Bauordnung gerade nicht im Wortlaut, deshalb rechnet es dort nicht.';
const fassungLang=v=>v?.id==='bw-lbo'?'Neufassung vom 16.03.2026':fassung(v)+(HERKUNFT[v?.id]?', '+HERKUNFT[v.id]:'');
/* Seit wann der Text hier steht: Bayern nennt den Tag, beim Bund ist es der Tag, an dem das Office die letzte Änderung gelesen hat. Ganz ohne Tag: von früher. */
const seit=v=>!v?'':s(v.gilt_ab)||(v.fassungen||[]).map(f=>s(f.ab)).sort().pop()||'0001-01-01';
/* Seit wann eine Änderung ohne Tag hier steht: der Tag, an dem das Office eine Fassung gelesen hat, die mehrere ihrer Paragrafen ändert; sonst ''. */
function ankunft(w,v){
  const l=(v?.fassungen||[]).filter(f=>s(f.ab)>=s(w.beschlossen)&&[...(f.geaendert||[]),...(f.neu||[]),...(f.entfallen||[])].filter(x=>w.artikel.includes(x.s)).length>=Math.min(5,w.artikel.length));
  return w.ab===OFFEN&&l.length?l.map(f=>s(f.ab)).sort()[0]:'';
}
const plusTage=(i,n)=>new Date(Date.parse(i+'T12:00:00Z')+n*864e5).toISOString().slice(0,10);
/* Eine Änderung ohne Tag ist verkündet, sobald das Office sie im Bundesgesetzblatt gelesen hat: ihr Eintrag im Kopf der Vorschrift
   (angekuendigt: [{titel, am, fundstelle, url, da}], office-vorschriften/gesetzblatt.mjs), sonst null. */
const verkuendung=(w,v)=>w.ab===OFFEN&&(v?.angekuendigt||[]).find(x=>x.am&&eins(x.titel).toLowerCase()===eins(w.titel).toLowerCase())||null;
/* Ab wann eine Änderung gilt: ihr eingetragener Tag; ohne ihn w.nach Tage nach der Verkündung; hat die niemand gelesen, der Tag, an dem die neue Fassung hier
   ankam; sonst OFFEN. */
function abWann(w,v){const b=verkuendung(w,v);return w.ab!==OFFEN?w.ab:b?plusTage(b.am,w.nach||1):ankunft(w,v)||OFFEN}
/* Wo eine Änderung steht: im Gesetzblatt, sobald es sie hat, vorher in der Drucksache. */
const quelle=(w,v)=>{const b=verkuendung(w,v);return {titel:w.titel,fundstelle:b?.fundstelle||w.fundstelle,url:b?.url||w.url}};
/* Beschlossene Änderungen einer Vorschrift, solange die neue Fassung noch nicht hier steht; mit einem Artikel nur, wenn sie ihn betreffen. */
const wechsel=(v,heute,schluessel='')=>T.WECHSEL.filter(w=>w.v===v?.id&&(w.ab===OFFEN?!ankunft(w,v):s(heute)<w.ab||seit(v)<w.ab)&&(!schluessel||w.artikel.includes(schluessel)));
/* Was die amtliche Seite selbst mit Tag ankündigt (Brandenburg: {ab, was, vom, fundstelle}); mit einem Paragrafen nur, wenn er dabei ist. was: «Inhaltsübersicht,
   §§ 59, 60, 61 bis 64 und 86». Solange die Ankündigung dort steht, ist der Wortlaut hier der bisherige, auch wenn der Tag schon vorbei ist (tagWort: Ab, Seit). */
const steckt=(was,x)=>{const n=Number.parseInt(x),b=/[a-z]*$/.exec(s(x))[0];for(const m of s(was).matchAll(/(\d+)([a-z]?)(?:\s*bis\s*(\d+)[a-z]?)?/g))if(m[3]?n>=Number(m[1])&&n<=Number(m[3]):n===Number(m[1])&&b===m[2])return true;return false};
const kommend=(v,schluessel='')=>(v?.angekuendigt||[]).filter(x=>x.ab&&!x.da&&(!schluessel||steckt(x.was,schluessel))).sort((a,b)=>a.ab.localeCompare(b.ab)),NOCH=' Der Wortlaut hier ist noch der bisherige.',tagWort=(ab,heute)=>(s(heute)<ab?'Ab ':'Seit ')+datum(ab),nochAlt=(ab,heute)=>s(heute)<ab?'':NOCH;
/* Derselbe Hinweis in Worten: für die Seite, das Blatt, den Assistenten und den Connector. v: der Kopf der Vorschrift, die sich ändert; was: «dieser Artikel»,
   «die BayBO» … (ohne Tag im vierten Fall: «für diesen Artikel»). → [Tag, Satz, Rest] */
const ansage=(w,heute,was,v,wen=was)=>{const ab=abWann(w,v);return ab===OFFEN?['Beschlossen, noch nicht verkündet:',' eine neue Fassung für '+wen,'. Sie gilt ab dem Tag nach der Verkündung.']:[tagWort(ab,heute),' gilt '+was+' in neuer Fassung','.'+nochAlt(ab,heute)]};
const wechselHtml=(v,heute,schluessel)=>kommend(v,schluessel).map(x=>'<p class="vs-wechsel"><b>'+tagWort(x.ab,heute)+'</b> gilt dieser '+stueckName(v)+' in neuer Fassung ('+esc(x.fundstelle)+(x.vom?' vom '+datum(x.vom):'')+').'+nochAlt(x.ab,heute)+'</p>').join('')+wechsel(v,heute,schluessel).map(w=>{const art=stueckName(v),[vorn,mitte,ende]=ansage(w,heute,'dieser '+art,v,'diesen '+art+(art==='Paragraf'?'en':'')),q=quelle(w,v);return '<p class="vs-wechsel"><b>'+vorn+'</b>'+mitte+' ('+esc(q.titel)+', <a href="'+esc(q.url)+'" target="_blank" rel="noopener">'+esc(q.fundstelle)+'</a>)'+ende+(w.tag?' '+esc(w.tag):'')+'</p>'}).join('');
/* Was sich für ein Land ändert oder gerade geändert hat und das Entwerfen betrifft: [{id, ab, gesetze:[{v, name, kuerzel, worum}], mitTag, hinweise}]. id ist der Tag,
   bei einer Änderung ohne Tag ihr Name (WECHSEL.id): Sie bleibt dieselbe, wenn der Tag später bekannt wird. Angekündigtes kommt aus WECHSEL; sonst zählt eine neue
   Fassung nur, wenn sich ein Artikel ändert, auf dem ein Satz beruht. Beim Bund ist ihr Tag der, an dem das Office sie gelesen hat.
   koepfe: [{id, land, kuerzel, fassungen:[{ab, genau, geaendert:[{s}], entfallen}]}]; vorher, danach: so viele Tage um diesen Tag. */
/* Dasselbe mit allen Sätzen, für jemanden, der danach fragt: je Anlass die Gesetze und was in ihren Sätzen wegfällt oder dazukommt, solange es bevorsteht und
   sechzig Tage danach. koepfe: die Köpfe des Landes; themen: nur diese (sonst alle). → [{id, ab (OFFEN, solange ihn niemand kennt), gesetze:[{v, w, saetze:[{thema, z}]}]}] */
function wasSichAendert(koepfe,heute,themen=[]){
  const je=new Map();
  for(const w of T.WECHSEL){
    const v=(koepfe||[]).find(v=>v.id===w.v);if(!v)continue;const ab=abWann(w,v);if(ab!==OFFEN&&s(heute)>plusTage(ab,60))continue;
    const da=new Set(),saetze=(themen.length?themen:T.THEMEN).flatMap(t=>zeilen(t,v.land).filter(z=>z.v===v.id&&(z.ab===w.ab||z.bis===w.ab)).map(z=>({thema:t,z}))).filter(({z})=>{const k=z.s+'/'+z.a+' '+z.satz;return !da.has(k)&&da.add(k)});
    if(themen.length&&!saetze.length)continue;const id=w.id||w.ab,e=je.get(id)||{id,ab,gesetze:[]};je.set(id,e);if(ab<e.ab)e.ab=ab;e.gesetze.push({v,w,saetze});
  }
  return [...je.values()].sort((a,b)=>a.ab<b.ab?-1:a.ab>b.ab?1:0);
}
const ENTWURF=new Set(['grundstueck','gebaeude','raeume','genehmigung','nutzung']);
function aenderungen(land,koepfe,heute,{vorher=28,danach=60}={}){
  const l=laender(land),da=ab=>s(heute)>=plusTage(ab,-vorher)&&s(heute)<=plusTage(ab,danach),je=new Map();
  // Die Gesetze immer in derselben Folge, gleich wie die Köpfe aus der Datenbank kommen
  const neu=(id,ab,g,w)=>{const e=je.get(id)||{id,ab,liste:[]};je.set(id,e);if(ab<e.ab)e.ab=ab;e.liste.push({g,w,rang:w?T.WECHSEL.indexOf(w):999})};
  for(const v of (koepfe||[]).filter(v=>l.includes(v.land))){
    const w=T.WECHSEL.filter(w=>w.v===v.id);for(const x of w){const ab=abWann(x,v);if(ab===OFFEN||da(ab))neu(x.id||ab,ab,{v:v.id,name:x.name,kuerzel:v.kuerzel,worum:x.worum},x)}
    for(const f of v.fassungen||[]){
      if(!da(f.ab)||w.some(x=>{const ab=abWann(x,v);return ab!==OFFEN&&f.ab>=ab&&f.ab<=plusTage(ab,21)}))continue;const anders=new Set([...(f.geaendert||[]),...(f.entfallen||[])].map(x=>x.s));
      const themen=T.THEMEN.filter(t=>ENTWURF.has(t.gruppe)&&l.some(q=>zeilen(t,q).some(z=>z.v===v.id&&anders.has(z.s))));if(themen.length)neu(f.ab,f.ab,{v:v.id,name:v.kuerzel,kuerzel:v.kuerzel,worum:themen.slice(0,4).map(t=>t.name).join(', ')});
    }
  }
  return [...je.values()].sort((a,b)=>a.ab<b.ab?-1:a.ab>b.ab?1:0).map(({id,ab,liste})=>{
    const l=liste.sort((a,b)=>a.rang-b.rang);return {id,ab,gesetze:l.map(x=>x.g),mitTag:l.filter(x=>x.w?.antrag).map(x=>x.g.kuerzel),hinweise:l.filter(x=>x.w?.tag&&!x.w.antrag).map(x=>x.w.tag)};
  });
}
/* Welche Vorschriften für ein Land gelten oder ihm helfen: die eigenen, die des Bundes, die eingeführten Richtlinien. Ein Muster steht nur da, wo das Office die
   Verordnung des Landes zur selben Sache nicht im Wortlaut hat (fehlt: Set der Muster, aus vorschriften-laender.js). */
const hierher=(v,land,fehlt=null)=>v.land==='BUND'?v.gruppe!=='muster'||!!fehlt?.has(v.id):v.land===land;
// Die Fundstelle, wie man sie in ein Schreiben setzt: mit der Fassung, wenn sie einen Tag oder eine Ausgabe hat
const fundstelle=(v,teil,a='')=>zitat(v,teil,a)+(v?.gilt_ab||AUSGABE.test(s(v?.stand))?' ('+fassung(v,teil)+')':'');
const amtlich=(v,teil)=>!v?'':v.muster&&/^\d+[a-z]*$/.test(s(teil?.schluessel))?v.muster.replace('{nr}',teil.schluessel):v.url;

// ---------- Finden ----------
const falte=t=>s(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss');
const SUCHTEXT=new Map(T.THEMEN.map(t=>[t.id,{name:falte(t.name),worte:falte(t.worte).split(/\s+/),satz:falte(['bund','by','bw'].flatMap(f=>(t[f]||[]).map(z=>z[1])).join(' '))}]));
const FUELL=new Set('hier regel regeln gelten gelte werden reicht reichen liegt liegen steht stehen anforderung anforderungen ab neu neue neuer neues neuen bauen baue gebaut zwei drei vier funf sechs sieben acht neun zehn aber als am an auf aus bei bin bis brauche braucht darf das dem den der des die dies ein eine einem einen einer es fur gibt gilt haben hat ich im in ist je kann man mein meine mit mussen muss nach nicht noch nur ob oder ohne sein sich sie sind so soll um und viel viele vom von vor wann warum was welche welcher welches wenn wer wie wird wo wohl zu zum zur hoch breit gross'.split(' '));
/* Themen zu einer Frage, die besten zuerst. Ein Wort zählt im Namen am meisten, dann in den Stichworten, dann in den Sätzen. Füllwörter zählen nicht;
   von mehreren Wörtern muss mindestens die Hälfte passen oder eines genau im Namen oder in den Stichworten stehen («Umbau Scheune zu Wohnung»). Was nur nebenbei
   vorkommt, steht nicht da, wenn es ein eigenes Thema gibt. */
/* Fragt jemand, was sich ändert, und nicht nach einer Regel («Was ändert sich 2027?», «Novelle BauGB», «neue BayBO»)? → null oder {v: die Vorschriften, die er
   nennt, rest: die Frage ohne diese Wörter; steht darin noch etwas, meint er ein Thema; haus: «für unser Haus»}. «Neu» allein genügt nicht: Eine neue Treppe ist kein neues Gesetz. */
const WANDEL=/^(andert|andern|anderung|anderungen|geandert|gesetzesanderung(en)?|novell(e|en|ierung)|reform(en|iert)?|jahreswechsel|inkrafttreten|verkundet|beschlossen|kunftig|20(2[7-9]|[3-9]\d))$/,
  GESETZ=/^(gesetz|gesetze|gesetzes|gesetzgebung|baurecht|bauordnung|stadtebaurecht|vorschrift|vorschriften|fassung|fassungen|recht|rechtslage)$/,IHR_HAUS=/^(haus(es)?|gebaudes?|projekt(e?s)?|entwurfs?|bauvorhabens?)$/,BEIWERK=/^(unser(e[mnrs]?)?|diese[mnrs]?|neu(e[snrm]?|igkeiten)?|januar|kraft|tritt|treten|kommt|kommen|demnachst|aktuell(e[nrs]?)?|bayern|bayerische[nrs]?|deutschland|bund|jahr)$/;
function wandel(frage){
  const name=q=>V.GESETZE.find(l=>falte(l.kuerzel)===q)?.id||NAMEN_GLATT[q]||'',w=falte(frage).split(/[^a-z0-9]+/).filter(Boolean),v=w.map(name).filter(Boolean),neu=w.some(q=>/^neu(e[snrm]?|igkeiten)?$/.test(q)),gesetz=w.some(q=>GESETZ.test(q));
  // Beim Namen genannt: «Bauturbo-Gesetz», «neues Städtebaurecht»
  const kennt=T.WECHSEL.filter(x=>gesetz&&falte(x.titel+' '+(x.anlass||'')).split(/[^a-z0-9]+/).some(q=>q.length>7&&!/^(bayerisches|anderung|modernisierung)$/.test(q)&&w.includes(q))).map(x=>x.v);
  if(!w.some(q=>WANDEL.test(q))&&!(neu&&(v.length||gesetz))&&!kennt.length)return null;
  return {v:[...new Set([...v,...kennt])],rest:w.filter(q=>!WANDEL.test(q)&&!GESETZ.test(q)&&!BEIWERK.test(q)&&!IHR_HAUS.test(q)&&!FUELL.has(q)&&!name(q)&&!(kennt.length&&T.WECHSEL.some(x=>falte(x.titel+' '+(x.anlass||'')).includes(q)))).join(' '),haus:w.some(q=>IHR_HAUS.test(q))};
}
// Ein Komma gehört nur in eine Zahl («0,4 H»), nicht ans Ende eines Wortes («Aufzug, wenn …»).
const fragworte=t=>falte(t).split(/[^a-z0-9,]+/).map(x=>x.replace(/^,+|,+$/g,'')).filter(x=>x.length>1),hatSache=t=>fragworte(t).some(x=>!FUELL.has(x));
function themen(frage){
  const alle=fragworte(frage),kern=alle.filter(x=>!FUELL.has(x)),w=kern.length?kern:alle;if(!w.length)return [];
  const l=T.THEMEN.map(t=>{const x=SUCHTEXT.get(t.id),namen=new Set();let p=0,da=0,genau=false;
    for(const q of w){const stamm=q.length>5?q.replace(/(en|er|e|n|s)$/,''):q,name=x.name.split(/[^a-z0-9]+/);
      const n=name.some(y=>y===q)?10:name.some(y=>y.startsWith(stamm))?9:x.worte.some(y=>y===q)?8:x.name.includes(stamm)?6:x.worte.some(y=>y.startsWith(stamm))?5:x.worte.some(y=>y.includes(stamm))?3:q.length>7&&x.worte.some(y=>y.length>4&&q.startsWith(y))?4:x.satz.includes(q)?1:0;if(n){da++;p+=n;genau||=n>=8;if(n>=9)namen.add(q)}}
    return da&&(genau||da*2>=w.length)?{t,p:p*da/w.length,stark:p>da,genau,namen}:null}).filter(Boolean).sort((a,b)=>b.p-a.p||T.THEMEN.indexOf(a.t)-T.THEMEN.indexOf(b.t));
  const gut=l.some(x=>x.stark)?l.filter(x=>x.stark&&(x.genau||x.p>=l[0].p/4)):l;
  // Nach dem besten kommt für jedes übrige Wort das Thema, das so heißt: «Treppenraum ohne Aufzug» fragt nach beidem.
  const vorn=gut.slice(0,1),da=new Set(vorn[0]?.namen);for(const x of gut.slice(1))if([...x.namen].some(q=>!da.has(q))){vorn.push(x);for(const q of x.namen)da.add(q)}
  return [...vorn,...gut.filter(x=>!vorn.includes(x))].map(x=>x.t);
}
/* Wie man es sagt, und wie es im Gesetz steht. Die Suche nimmt beides; mit = nur das Wort des Gesetzes («Geländer» fände sonst jedes Gelände). */
const GLEICH={gelander:'=umwehrung',brustung:'umwehrung',absturzsicherung:'umwehrung',fluchtweg:'rettungsweg',notausgang:'rettungsweg',lift:'aufzug',fahrstuhl:'aufzug',treppenhaus:'treppenraum',kamin:'feuerstätte|schornstein|abgasanlage',schornstein:'abgasanlage',ofen:'feuerstätte',
  parkplatz:'stellplatz',tiefgarage:'garage',carport:'garage|stellplatz',wc:'toilette',pv:'solaranlage|solarenergie',photovoltaik:'solaranlage|solarenergie',zaun:'einfriedung',statik:'standsicherheit',statiker:'standsicherheit',architekt:'entwurfsverfasser',grenzbebauung:'abstandsfläche',grenzabstand:'abstandsfläche',
  wdvs:'wärmedämmung|dämmstoff',brandabschnitt:'brandwand',holzbau:'brennbaren',raumhohe:'lichte',wallbox:'ladepunkt',warmepumpe:'wärmepumpe',rauchmelder:'rauchwarnmelder',rolltreppe:'fahrtreppe',baugenehmigung:'genehmigung',laubengang:'gänge',nachtrag:'anordnung',regenwasser:'niederschlagswasser',mull:'abfallstoffe',mullraum:'=abfallstoffe',mulltonnen:'=abfallstoffe',schwarzbau:'=nutzungsuntersagung',drehleiter:'hubrettungsfahrzeug',sprinkler:'=feuerlöschanlage',sprinkleranlage:'=feuerlöschanlage',rwa:'=rauchabzug',brandschott:'abschottung',bma:'=brandmeldeanlage',gewahrleistung:'mängelansprüche|mängel'};
const suchfrage=q=>eins(q).split(' ').map(w=>{const g=GLEICH[falte(w).replace(/[^a-z0-9]/g,'')];return g?g[0]==='='?g.slice(1):w+'|'+g:w}).join(' ');
const NAMEN={baugesetzbuch:'bund-baugb',baunutzungsverordnung:'bund-baunvo',planzeichenverordnung:'bund-planzv',bauordnung:'by-baybo',landesbauordnung:'bw-lbo',bauo:'nw-bauo',geg:'bund-gmodg',gebäudeenergiegesetz:'bund-gmodg',gebäudemodernisierungsgesetz:'bund-gmodg',honorarordnung:'bund-hoai',baybo:'by-baybo',
  musterbauordnung:'bund-mbo',datenschutzgrundverordnung:'bund-dsgvo','datenschutz-grundverordnung':'bund-dsgvo',voba:'bund-voba',vobb:'bund-vobb',lar:'bund-mlar',mlar:'bund-mlar',leitungsanlagenrichtlinie:'bund-mlar','leitungsanlagen-richtlinie':'bund-mlar',lüar:'bund-mluear',mlüar:'bund-mluear',lüftungsanlagenrichtlinie:'bund-mluear','lüftungsanlagen-richtlinie':'bund-mluear',
  holzbaurl:'bund-mholzbaurl',mholzbaurl:'bund-mholzbaurl',holzbaurichtlinie:'bund-mholzbaurl',indbaurl:'bund-mindbaurl',mindbaurl:'bund-mindbaurl',industriebaurichtlinie:'bund-mindbaurl','industriebau-richtlinie':'bund-mindbaurl',sysbör:'bund-msysboer',msysbör:'bund-msysboer',systembödenrichtlinie:'bund-msysboer','systemböden-richtlinie':'bund-msysboer',feuerwehrflächen:'bund-mrflfw',
  hochhausrichtlinie:'by-hhr','hochhaus-richtlinie':'by-hhr',mvvtb:'bund-mvvtb',mgarvo:'bund-mgarvo','m-garvo':'bund-mgarvo'};
/* Hat ein Land eine eigene Fassung der Richtlinie, meint der Name dort sie. */
const EIGENE=Object.freeze({BW:{'bund-mlar':'bw-lar','bund-mluear':'bw-luear','bund-mholzbaurl':'bw-holzbaurl','bund-mindbaurl':'bw-indbaurl','bund-msysboer':'bw-sysboer','bund-mrflfw':'bw-feuerwehr'},NI:{'bund-mholzbaurl':'ni-holzbaurl','bund-mschulbaur':'ni-schulbaur','bund-mlar':'ni-lar','bund-mluear':'ni-luear','bund-msysboer':'ni-sysboer','bund-mrflfw':'ni-feuerwehr'},
  RP:{'bund-mlar':'rp-lar','bund-mluear':'rp-luear','bund-mindbaurl':'rp-indbaurl','bund-msysboer':'rp-sysboer','bund-mrflfw':'rp-feuerwehr','bund-mschulbaur':'rp-schulbaur','bund-mdba':'rp-dba'}});
const nameVon=g=>NAMEN[g]||NAMEN_GLATT[falte(g)],NAMEN_GLATT=Object.fromEntries(Object.entries(NAMEN).map(([k,v])=>[falte(k),v]));
/* «HOAI LPH 3», «Grundleistungen Leistungsphase 5», «LPH 3 Tragwerksplanung»: die Phase in der Anlage ihres Leistungsbilds. Steht noch etwas anderes da
   («Brandschutz in LPH 3»), ist es eine Frage. */
const LEISTUNGSBILD=[[/^(tragwerk\w*|statik|twp)$/,'14'],[/^(tga|haustechnik|technische|ausrustung|hls|hlse|elektro|elt|heizung|sanitar|luftung)$/,'15'],[/^(freianlagen?|freiraum\w*|landschaft\w*|garten)$/,'11'],[/^ingenieurbau\w*$/,'12'],[/^verkehrs\w*$/,'13'],[/^(bauphysik\w*|bph)$/,'1'],[/^(gebaude\w*|innenraume?|objektplan\w*|architekt\w*|architektur)$/,'10']];
// Dieselbe Phase in den Leistungsbildern, mit denen ein Büro arbeitet: [Anlage, Abschnitt, Name]
const LEISTUNGSBILDER=Object.freeze([['10','','Gebäude und Innenräume'],['14','','Tragwerksplanung'],['15','','Technische Ausrüstung'],['11','','Freianlagen'],['1','1.2.2','Bauphysik']]);
function phaseGesucht(frage){
  const t=' '+falte(frage).replace(/[^a-z0-9).]+/g,' ')+' ',m=/ (?:lph|leistungsphasen?) ?([1-9])(?!\d)(?: ([a-k])\)?(?= ))?/.exec(t);if(!m)return null;
  const nr=/ anlage ?(\d{1,2})(?:\.\d)? /.exec(t),rest=t.replace(m[0],' ').replace(nr?.[0]||'',' ').split(/[ ).]+/).filter(w=>w&&!/^(hoai|grundleistung(en)?|besondere[nr]?|leistungen|leistungsbild|leistungsbilder|der|die|das|des|den|in|im|zu|zur|fur|was|gehort|gehoren|welche|umfasst|und|planung|nr|\d)$/.test(w));
  const bild=rest.map(w=>LEISTUNGSBILD.find(([re])=>re.test(w))?.[1]);if(bild.some(x=>!x)||new Set(bild).size>1)return null;const n=nr?.[1]||bild[0]||'10';
  return {s:'anlage-'+n,a:(n==='1'?'1.2.2':'')+'lph'+m[1]+(m[2]?'.'+m[2]:''),v:['bund-hoai']};
}
/* «Art. 6 BayBO», «§ 34», «baunvo 19 abs 4», «BauGB 34» → {s, a, v:[Kandidaten]}; sonst null. */
function direkt(frage,liste,land='BY'){
  const lph=phaseGesucht(frage);if(lph&&liste.some(l=>l.id==='bund-hoai'))return lph;
  // Kürzel mit einem Leerzeichen («BauO NRW») zuerst, das längste vor dem kürzeren; «Bauordnung» ohne Land meint die des Landes
  let v=null,t=' '+eins(frage).toLowerCase().replace(/[,;]/g,' ')+' ';const klein=l=>' '+l.kuerzel.toLowerCase()+' ',lang=liste.filter(l=>l.kuerzel.includes(' ')&&t.includes(klein(l))).sort((a,b)=>b.kuerzel.length-a.kuerzel.length)[0];
  if(lang){v=lang;t=t.replace(klein(lang),' ')}const worte=t.trim().split(/\s+/),name=g=>/^(landes)?bauordnung$/.test(g)&&T.BAUORDNUNG[land]||!/^m/.test(g)&&EIGENE[land]?.[nameVon(g)]||nameVon(g);
  const ohneGesetz=worte.filter(w=>{const g=w.replace(/[.()]/g,''),x=liste.find(l=>l.kuerzel.toLowerCase()===g&&(l.land===land||!EIGENE[l.land]||!Object.values(EIGENE[l.land]).includes(l.id)))||liste.find(l=>l.id===name(g));if(x&&!v){v=x;return false}return true}),rest=(v?ohneGesetz.filter(w=>!/^(?:de[rsm]|nach|gemäß)$/.test(w)):ohneGesetz).join(' ');
  // «LüAR 5.2.1», «BayTB A 2.2.1», «Anlage A 4.2/3Bay»: die Nummern einer Richtlinie
  if(v?.einheit==='Nr.'||REGELWERK.has(v?.id)){
    const n=/^(?:nr\.?|abschnitt|kapitel|lfd\.?|nummer|ziffer|\s)*((?:[a-d] ?)?\d{1,2}(?:\.\d{1,2})*)$/.exec(rest),l=/^anlagen? ([a-d] ?\d+(?:\.\d+)*\/(?:bw ?)?\d+ ?(?:bay)?)$/.exec(rest),h=/^anhang (\d{1,2})(?:\s(?:nr\.?|abschnitt)?\s*(\d{1,2}(?:\.\d{1,2})*))?$/.exec(rest),k=x=>x.replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
    if(l||h)return {s:l?'anlage-'+k(l[1]):'anhang-'+h[1]+(h[2]?'-'+k(h[2]):''),a:'',v:[v.id]};
    if(n){const z=n[1].split('.');return {s:/^[a-d]/.test(n[1])?k(n[1]):z.slice(0,2).join('-'),a:!/^[a-d]/.test(n[1])&&z.length>2?n[1]:'',v:[v.id]}}
    return null;
  }
  const eu=v?.id==='bund-voba'?/^(?:§+|paragra[fp]h?)?\s*(\d+[a-z]?)\s+(eu|vs)\s*(?:(?:abs(?:atz|\.)?)?\s*\(?(\d+[a-z]?)\)?)?$/.exec(rest):null;if(eu)return {s:eu[1]+'-'+eu[2],a:eu[3]||'',v:[v.id]};
  const m=/^(art(?:ikel|\.)?|§+|paragra[fp]h?)?\s*(anlage|anhang)?\s*(\d+[a-z]?)?\s*(?:(?:abs(?:atz|\.)?)?\s*\(?(\d+[a-z]?)\)?)?$/.exec(rest);
  if(!m||(!m[3]&&!m[2])||(!v&&!m[1]))return null;
  const schluessel=m[2]?m[2]+(m[3]?'-'+m[3]:''):m[3],einheit=m[1]?(m[1].startsWith('a')?'Art.':'§'):'';
  const v0=v?[v.id]:liste.filter(l=>(l.land==='BUND'||l.land===land)&&l.gruppe!=='muster'&&!REGELWERK.has(l.id)&&(!einheit||l.einheit===einheit)).map(l=>l.id);
  // «§ 34» ohne Gesetz: zuerst die Bauordnung des Landes, wenn sie Paragrafen hat
  const lbo=T.BAUORDNUNG[land];if(!v&&einheit==='§'&&v0.includes(lbo))v0.sort((a,b)=>(b===lbo)-(a===lbo));
  return {s:schluessel,a:m[4]||'',v:v0};
}
/* Ein Gesetz beim Namen, ohne Paragraf: «BayBO», «Denkmalschutzgesetz», «Garagen»; zuerst, was genau so heißt. */
function gesetzeZu(frage,liste){
  const q=falte(eins(frage)).trim();if(q.length<3||/^\d+$/.test(q))return [];const id=NAMEN_GLATT[q];
  return liste.map(v=>{const k=falte(v.kuerzel),t=falte(v.titel);return {v,p:k===q||v.id===id?3:t===q||t.replace(/ \(.*\)$/,'')===q?3:k.startsWith(q)?2:q.length>3&&(t.includes(q)||q.length>9&&t.includes(q.replace(/(en|n|s)$/,'')))?1:0}}).filter(x=>x.p).sort((a,b)=>b.p-a.p||a.v.sortierung-b.v.sortierung).map(x=>x.v);
}
/* Fragt jemand nach Urteilen und nicht nach einer Regel («Was sagt der VGH zu Abstandsflächen?»)? → {norm:'by-baybo:6'|'', worte, neu} oder null */
const URTEIL=/\b(urteile?n?s?|rechtsprechung|gerichts?entscheidung(?:en)?|gerichte?n?|(?:bundes)?verwaltungsger\w+|bundesgerichtshof\w*|vgh|ovg|bverwg|bgh|beschl[uü]sse?n?|entschieden)\b/gi,
  URTEIL_BEI=/\b(was|sagt|sagen|hat|haben|gibt|es|zu|zum|zur|über|bayerische[rnms]?|neue(?:ste)?[rnms]?|aktuelle[rnms]?|der|die|das|den|dem|des|ein|eine|von|vom|in|im|dazu|welche[rs]?|letzte[rnms]?)\b/gi,URTEIL_NORM=/^[a-z]{2,4}-[a-z0-9]{2,24}:\d{1,4}[a-z]{0,2}$/;
function urteilsfrage(frage,liste,land='BY'){
  const f=eins(frage).slice(0,200);URTEIL.lastIndex=0;if(!URTEIL.test(f))return null;const ohne=eins(f.replace(URTEIL,' ').replace(URTEIL_BEI,' ').replace(/[?!.,;]+/g,' '));
  const d=direkt(ohne,liste,land),ref=d?{v:d.v[0],s:d.s}:verweise(f,'',liste).map(x=>x[1]).find(Boolean);if(ref&&URTEIL_NORM.test(ref.v+':'+ref.s))return {norm:ref.v+':'+ref.s,worte:'',neu:false};
  if(ohne.length<3||/^(öffentliche\w* )?(baurecht|bauen|bauordnung|bauplanungsrecht|bausachen)$/i.test(ohne))return {norm:'',worte:'',neu:true};
  // Ein einziges Wort, nach dem ein Thema heißt («Abstandsflächen»): der Artikel dazu; alles andere sucht man als Worte.
  const stamm=falte(ohne).replace(/(en|er|e|n|s)$/,''),t=ohne.includes(' ')?null:themen(ohne).find(x=>falte(x.name).includes(stamm)),z=t&&[...zeilen(t,'BY'),...zeilen(t,'BUND')].find(x=>URTEIL_NORM.test(x.v+':'+x.s)&&!x.v.includes('agbgb'));
  return z?{norm:z.v+':'+z.s,worte:'',neu:false}:{norm:'',worte:ohne,neu:false};
}
// «GK 4; kein Sonderbau», «Gebäudeklasse 3» → 4, 3
const klasseAus=t=>{const m=/(?:GK|Gebäudeklasse)\s*([1-5])(?!\d)/i.exec(s(t));return m?Number(m[1]):null};

// ---------- Zeigen ----------
const marke=n=>'<sup class="vs-satz">'+esc(n)+'</sup>';
/* Ein Textstück: Satznummern hochgestellt, Verweise als Knöpfe, belegte Stellen markiert. o: {eigen, liste, marken:[…]} */
/* Ein Verweis im Text ist ein Link (er bricht um wie Text und lässt sich in einem neuen Fenster öffnen); Seite und Blatt nehmen den Klick selbst. */
const link=(o,art,[v,x='',a=''],text)=>'<a class="vs-verweis" href="'+esc((o.wo||'./vorschriften.html')+'?'+(art==='gesetz'?'gesetz='+v:'stelle='+[v,x,a].filter(Boolean).join(':')))+'" data-'+art+'="'+esc(art==='gesetz'?v:[v,x,a].join(' ').trim())+'">'+text+'</a>';
// «A 2.2.1», «Nr. 5», «§ 34», «40 dB(A)» bleiben in einer Zeile.
const zusammen=t=>t.replace(/(?<![\wÄÖÜäöüß])([A-D]|§§?|Art\.|Nr\.|Nrn\.|Abs\.) (?=\d)/g,'$1\u00a0').replace(/(?<=\d) (?=dB\(A\))/g,'\u00a0');
/* Formelzeichen: «q_k», «Q_max,k», «A2_fl» stehen im Text mit einem Strich vor dem, was tiefer sitzt, «f_ck^(2/3)» mit einem Dach vor dem, was höher sitzt.
   «10^(0,1·(L_r−L_V))» darf im Hochgestellten eine Klammer haben. Dateinamen («Plan_V1») und Adressen bleiben, wie sie sind. h: schon maskiert */
const TIEFER=/(?<![A-Za-z0-9ÄÖÜäöüß\u0370-\u03ff_])([A-Za-z\u0370-\u03ffℓ]{1,5}\d?(?:['’′]|&#39;)?)_([A-Za-z0-9ÄÖÜäöüß]{1,9}(?:[,;][A-Za-z0-9ÄÖÜäöüß]{1,9})*)(?![A-Za-z0-9ÄÖÜäöüß_])/g;
const formel=h=>/[_^]/.test(h)?h.replace(/\S*[_^]\S*/g,w=>/:\/\/|www\.|__|\.(?:pdf|html?|docx?|xlsx?)\b/.test(w)?w:w.replace(/\^\(((?:[^()\s]|\([^()\s]*\)){1,60})\)/g,'<sup>$1</sup>').replace(TIEFER,'$1<sub>$2</sub>')):h;
const zeichen=t=>formel(esc(t));
function stueck(t,o){
  t=s(t);if(o.anders)return nurHier(t,o.anders);const stellen=[];
  if(o.marken?.length){const ort=[];let glatt='';for(let i=0;i<t.length;i++){if(t[i]==='⟨'){const e=t.indexOf('⟩',i);if(e>0){i=e;continue}}const z=/\s/.test(t[i])?' ':t[i];if(z===' '&&glatt.endsWith(' '))continue;glatt+=z;ort.push(i)}
    for(const a of o.marken){const q=eins(a);let i=glatt.indexOf(q);if(i>=0)stellen.push([ort[i],ort[i+q.length-1]+1])}}
  stellen.sort((a,b)=>a[0]-b[0]);const flach=[];for(const x of stellen){const l=flach[flach.length-1];if(l&&x[0]<=l[1])l[1]=Math.max(l[1],x[1]);else flach.push([...x])}
  const roh=x=>formel(zusammen(esc(x))).replace(/⟨(\d+[a-z]?)⟩/g,(g,n)=>marke(n)).replace(/\n/g,'<br>'),mitVerweis=x=>!o.liste?roh(x):verweise(x,o.eigen,o.liste,o.hier).map(([q,z])=>z?link(o,'stelle',[z.v,z.s,z.a],roh(q)):roh(q)).join('');
  if(!flach.length&&o.liste&&/-(?:baytb|vwvtb|m?vvtb(?:26)?)$/.test(o.eigen)){const n=beimNamen(t,o);if(n.length){let r='',ab=0;for(const [a,b,v] of n){r+=mitVerweis(t.slice(ab,a))+link(o,'gesetz',[v],roh(t.slice(a,b)));ab=b}return r+mitVerweis(t.slice(ab))}}
  if(!flach.length)return mitVerweis(t);
  let r='',ab=0;for(const [a,b] of flach){r+=mitVerweis(t.slice(ab,a))+'<mark>'+roh(t.slice(a,b))+'</mark>';ab=b}return r+mitVerweis(t.slice(ab));
}
// o.anders: {i, l:[…]} aus gegenueber(); zusammenhängende Wörter, die der andere Text nicht hat, stehen in einem <ins>.
function nurHier(t,a){
  let r='',auf=false;const zu=()=>{if(auf){r+='</ins>';auf=false}};
  for(const w of t.split(/(\s+)/)){
    if(!w)continue;if(/^\s+$/.test(w)){r+=w.includes('\n')?'<br>':' ';continue}
    const rein=ohneMarken(w),da=rein?!!a.l[a.i++]:false,h=formel(esc(w)).replace(/⟨(\d+[a-z]?)⟩/g,(g,n)=>marke(n));
    if(da&&!auf){r+='<ins>';auf=true}else if(!da)zu();r+=h;
  }
  zu();return r.replace(/ <\/ins>/g,'</ins> ');
}
function html(k,o={}){
  return (k||[]).map(x=>x[0]==='a'?'<div class="vs-abs"'+(x[1]?' data-abs="'+esc(x[1])+'"':'')+'>'+(x[1]?'<span class="vs-abs-nr'+(/\./.test(x[1])?' ist-nr">'+esc(x[1]):'">('+esc(x[1])+')')+'</span>':'')+'<div>'+html(x[2],/\./.test(x[1])?{...o,abschnitt:x[1]}:o)+'</div></div>'
    :x[0]==='p'?'<p>'+stueck(x[1],o)+'</p>'
    :x[0]==='l'?'<ol class="vs-liste'+(x[1].some(([z])=>s(z).length>4)?' ist-weit':x[1].some(([z])=>s(z).length>3)?' ist-breit':'')+'">'+x[1].map(([z,n])=>'<li><span>'+esc(z)+'</span><div>'+html(n,o)+'</div></li>').join('')+'</ol>'
    :x[0]==='t'?'<div class="vs-tab'+(x[2].some(r=>PHASE.test(s(r[0]?.[0])))?' vs-lph':'')+'"><table>'+(x[1].length?'<thead>'+x[1].map(r=>reihe(r,'th',o)).join('')+'</thead>':'')+'<tbody>'+zeilenVon(x[2],o)+'</tbody></table></div>'
    :x[0]==='b'&&x.length>2?'<figure class="vs-figur"><a href="'+esc((o.bilder||'./vorschriften-bilder/')+x[1]+'.png')+'" target="_blank" rel="noopener" aria-label="'+esc((x[2]||'Bild')+', groß öffnen')+'"><img src="'+esc((o.bilder||'./vorschriften-bilder/')+x[1]+'.png')+'" alt="'+esc([x[2],x[3]].filter(Boolean).join('. ').slice(0,400)||'Zeichnung im amtlichen Text')+'" loading="lazy"></a>'+(x[2]&&!/^Tabelle/.test(x[2])?'<figcaption>'+esc(x[2])+'</figcaption>':'')+'</figure>'
    :x[0]==='b'?'<p class="vs-bild">Abbildung im amtlichen Text'+(x[1]&&x[1]!=='Abbildung'?': '+esc(x[1]):'')+'</p>'
    :x[0]==='…'?'<p class="vs-luecke" aria-label="gekürzt">…</p>':x[0]==='f'?'<p class="vs-fuss">'+stueck(x[1],{})+'</p>':'').join('');
}
/* Die Technischen Baubestimmungen führen in einer Tabelle ein, was hier im Wortlaut steht: Der Name der Richtlinie oder Verordnung öffnet sie. */
const EINGEFUEHRT=[[/Richtlinien? über Flächen für die Feuerwehr/,'bund-mrflfw'],[/(?:Muster-)?Richtlinie über brandschutztechnische Anforderungen an Bauteile und Außenwandbekleidungen in Holzbauweise/,'bund-mholzbaurl'],[/(?:Muster-)?Richtlinie über brandschutztechnische Anforderungen an Leitungsanlagen/,'bund-mlar'],[/(?:Muster-)?Richtlinie über brandschutztechnische Anforderungen an Systemböden/,'bund-msysboer'],
  [/(?:Muster-)?Richtlinie über brandschutztechnische Anforderungen an Lüftungsanlagen/,'bund-mluear'],[/(?:Muster-)?Richtlinie über den baulichen Brandschutz im Industriebau/,'bund-mindbaurl'],[/[Bb]auaufsichtliche Richtlinie über die Lüftung fensterloser Küchen, Bäder und Toilettenräume in Wohnungen/,'bund-mlueftung'],[/\bHHR\b/,'by-hhr'],[/\bGaStellV\b/,'by-gastellv'],[/\bB[sS]tättV\b/,'by-bstaettv'],[/\bBayVkV\b/,'by-vkv'],[/(?<![A-Za-z])V[sS]tättV\b/,'by-vstaettv'],[/\bEltBauV\b/,'by-eltbauv'],[/\bFeuV\b/,'by-feuv'],
  [/\bM-?GarVO\b/,'bund-mgarvo'],[/\bMVStättVO\b/,'bund-mvstaettvo'],[/\bMVK?k?VO\b/,'bund-mvkvo'],[/\bMSchulbauR\b/,'bund-mschulbaur'],[/\bMWR\b/,'bund-mwr'],[/\bMHHR\b/,'bund-mhhr'],[/\bM-?EltBauVO\b/,'bund-meltbauvo'],[/\bMFeuV\b/,'bund-mfeuv']];
// Verordnungen, die die VwV TB Baden-Württemberg mit ihrem Namen nennt
const EINGEFUEHRT_LAND={
  BB:[[/Brandenburgische Feuerungsverordnung/,'bb-feuv'],[/Verordnung über den Bau von Betriebsräumen für elektrische Anlagen im Land Brandenburg/,'bb-eltbauv'],[/Brandenburgische Garagen- und Stellplatzverordnung/,'bb-gstv'],[/Brandenburgische Beherbergungsstättenbau-Verordnung/,'bb-bebauv'],[/Brandenburgische Verkaufsstätten-Bauverordnung/,'bb-vbauv'],[/Brandenburgische Versammlungsstättenverordnung/,'bb-vstaettv']],
  NI:[[/Richtlinie über bauaufsichtliche Anforderungen an Schulen/,'ni-schulbaur']],
  NW:[[/Sonderbauverordnung(?: \(SBauVO\))?/,'nw-sbauvo'],[/Feuerungsverordnung(?: \(FeuVO NRW\))?/,'nw-feuvo']],
  HE:[[/\bH-BeR\b/,'he-hber'],[/\bH-VkR\b/,'he-hvkr'],[/\bH-VStättR\b/,'he-hvstaettr'],[/\bH-HHR\b/,'he-hhhr'],[/\bGaV\b/,'he-gav'],[/Muster-Richtlinie über bauaufsichtliche Anforderungen an Schulen/,'he-mschulbaur']],
  SH:[[/Muster-Richtlinie über bauaufsichtliche Anforderungen an Schulen/,'bund-mschulbaur'],[/\bGarVO\b/,'sh-garvo'],[/\bFeuVO\b/,'sh-feuvo'],[/\bEltBauVO\b/,'sh-eltbauvo'],[/\bBeVO\b/,'sh-bevo'],[/\bVkVO\b/,'sh-vkvo'],[/(?<![A-Za-z])VStättVO\b/,'sh-vstaettvo']],
  SL:[[/(?<![A-Za-z])VStättVO\b/,'sl-vstaettvo'],[/\bHochhVO\b/,'sl-hochhvo']],
  SN:[[/\bSächsFeuVO\b/,'sn-feuvo'],[/\bSächsGarStellplVO\b/,'sn-garstellplvo'],[/\bSächsVStättVO\b/,'sn-vstaettvo']]};
const EINGEFUEHRT_BW=[[/über Flächen für Rettungsgeräte der Feuerwehr/,'bund-mrflfw'],...EINGEFUEHRT.filter(([,v])=>EIGENE.BW[v]||v==='bund-mlueftung'),[/\bGaVO\b/,'bw-gavo'],[/\bVkVO\b/,'bw-vkvo'],[/(?<![A-Za-z])VStättVO\b/,'bw-vstaettvo']];
function beimNamen(t,o){
  // In der Liste eines Landes meint ein Kürzel die Verordnung dieses Landes, nie die eines anderen. Niedersachsen führt eigene Fassungen ein; vom Muster gilt dort nur die Lüftung fensterloser Räume.
  const land=s(o.eigen).slice(0,2).toUpperCase(),eigene=EIGENE[land]||{},ni=o.eigen==='ni-vvtb',treffer=[];for(const [re,muster] of o.eigen==='bw-vwvtb'?EINGEFUEHRT_BW:[...(EINGEFUEHRT_LAND[land]||[]),...EINGEFUEHRT]){const v=eigene[muster]||muster;if(v===o.eigen||!v.startsWith('bund-')&&!v.startsWith(land.toLowerCase()+'-')||ni&&!v.startsWith('ni-')&&v!=='bund-mlueftung'||v.startsWith('bund-m')&&o.eigen==='by-baytb'&&!REGELWERK.has(v)||!o.liste.some(l=>l.id===v))continue;const m=re.exec(t);if(m&&!treffer.some(x=>m.index<x[1]&&m.index+m[0].length>x[0]))treffer.push([m.index,m.index+m[0].length,v])}
  return treffer.sort((a,b)=>a[0]-b[0]);
}
// Jede Zeile einer Leistungsphase kennt ihre Phase: So findet sie die Seite und hebt sie hervor.
function zeilenVon(l,o){let p='';return l.map(r=>{const m=PHASE.exec(s(r[0]?.[0]));if(m)p=(o.abschnitt||'')+'lph'+m[1];return reihe(r,'td',o,p,!!m)}).join('')}
const reihe=(r,z,o,phase='',kopf=false)=>{
  const mit={...o,liste:REGELWERK.has(o.eigen)?o.liste:null,anders:null},zelle=t=>phase&&!kopf&&s(t).includes('\n')?s(t).split('\n').map(q=>'<p class="vs-punkt">'+stueck(q,mit)+'</p>').join(''):stueck(t,mit);
  // Die Überschrift einer Phase steht über beiden Spalten.
  if(kopf&&r.slice(1).every(c=>!s(c[0]).trim()))r=[[r[0][0],r.reduce((n,c)=>n+Number(c[1]||1),0),1]];
  return '<tr'+(phase?' data-abs="'+esc(phase)+'"'+(kopf?' class="vs-phase"':''):'')+'>'+r.map(([t,c,w])=>'<'+z+(c>1?' colspan="'+Number(c)+'"':'')+(w>1?' rowspan="'+Number(w)+'"':'')+'>'+zelle(t)+'</'+z+'>').join('')+'</tr>';
};
// Maße, Zahlen und Fristen in einem Satz fett: Sie sucht man zuerst.
const betone=satz=>esc(satz).replace(/(^|[\s(])((?:\d[\d ]*(?:,\d+)?\s?[×:]\s?)?\d+(?: \d{3})*(?:,\d+)?\s?(?:m²|m³|cm|mm|m|%|kW|°|H)(?![\wäöüß]))/g,(g,vor,mass)=>vor+'<b>'+mass.replace(/ /g,'\u00a0')+'</b>');
// Auszug der Suche: ⟪Treffer⟫
const auszug=t=>esc(t).replace(/⟪/g,'<mark>').replace(/⟫/g,'</mark>').replace(/\n/g,' ');

// ---------- Zwei Länder ----------
/* Der Paragraf eines anderen Landes zur selben Sache: Die Bauordnungen folgen einem Muster, ihre Überschriften gleichen sich. verz: [{schluessel, nr, titel,
   gliederung}]; teil: nur dieser Teil («Teil 5» der Sonderbauverordnung). → der Eintrag, dessen Überschrift am meisten Wörter teilt, oder null. */
const UEBERSCHRIFT=new Set('und oder der die das des den dem von vom fur mit zur zum bei auf an im in ein eine sowie allgemeine besondere sonstige an anforderungen'.split(' '));
const titelWorte=t=>new Set(falte(t).split(/[^a-z0-9]+/).filter(w=>w.length>2&&!UEBERSCHRIFT.has(w)).map(w=>w.length>5?w.replace(/(en|er|es|e|n|s)$/,''):w));
function verwandt(titel,verz,teil=''){
  const a=titelWorte(titel),l=(verz||[]).filter(x=>!teil||(x.gliederung||[]).some(g=>s(g).startsWith(teil+' '))),genau=l.find(x=>eins(titel)&&falte(x.titel)===falte(titel));let beste=null,punkte=0;if(genau||!a.size)return genau||null;
  for(const x of l){
    const b=titelWorte(x.titel);if(!b.size)continue;let n=0;for(const w of a)if(b.has(w))n++;
    const p=2*n/(a.size+b.size);if(p>punkte){punkte=p;beste=x}
  }
  return punkte>=.5?beste:null;
}
/* Welche Wörter nur in einem der beiden Texte stehen: [[…], […]], je Wort true, wenn der andere es an dieser Stelle nicht hat. Zeichen und Großschreibung
   zählen nicht. gleich: Anteil der gemeinsamen Wörter; null, wenn die Texte zu lang sind, um sie Wort für Wort zu vergleichen. */
function worteVon(k){const r=[],geh=l=>{for(const x of l||[])if(x[0]==='a')geh(x[2]);else if(x[0]==='p')r.push(...(ohneMarken(x[1]).match(/\S+/g)||[]));else if(x[0]==='l')for(const [,n] of x[1])geh(n)};geh(k);return r}
// Dieselbe Sache, anders geschrieben: «Art. 33 Abs. 1 Nr. 2» und «§ 35 Absatz 1 Nummer 2». Die Nummer eines Paragrafen ist in jedem Land eine andere.
const SCHREIBT={abs:'absatz',absatze:'absatz',absatzen:'absatz',nr:'nummer',nrn:'nummer',nummern:'nummer',buchst:'buchstabe',art:'§',artikel:'§','§§':'§',qm:'m2',quadratmeter:'m2',meter:'m',metern:'m',dies:'das',dass:'das'};
const grundform=l=>{const w=l.map(q=>{const z=falte(q).replace(/²/g,'2').replace(/³/g,'3').replace(/[^a-z0-9§]/g,'');return SCHREIBT[z]||z});return w.map((q,i)=>/^\d+[a-z]?$/.test(q)&&(w[i-1]==='§'||/^(und|oder|bis)$/.test(w[i-1]||'')&&/^\d+[a-z]?$/.test(w[i-2]||'')&&w[i-3]==='§')?'#':q)};
function gegenueber(ka,kb){
  const a=worteVon(ka),b=worteVon(kb),x=grundform(a),y=grundform(b),n=x.length,m=y.length;if(!n||!m||n*m>9e6)return {anders:[[],[]],gleich:null};
  const L=Array.from({length:n+1},()=>new Uint16Array(m+1));for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)L[i][j]=x[i]===y[j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
  const da=new Array(n).fill(true),db=new Array(m).fill(true);let i=0,j=0;while(i<n&&j<m){if(x[i]===y[j]){da[i++]=false;db[j++]=false}else if(L[i+1][j]>=L[i][j+1])i++;else j++}
  // Ein Komma oder Strich allein ist kein Unterschied; ein einzelnes gleiches Füllwort zwischen lauter anderen auch keine Gemeinsamkeit.
  for(const [d,w] of [[da,x],[db,y]]){for(let k=0;k<d.length;k++)if(!w[k])d[k]=false;for(let k=1;k<d.length-1;k++)if(!d[k]&&d[k-1]&&d[k+1]&&w[k].length<4)d[k]=true}
  return {anders:[da,db],gleich:2*L[0][0]/(n+m)};
}

// ---------- Vergleichen ----------
/* Zwei Fassungen Wort für Wort: [['=',Text],['-',Text],['+',Text],…]. Gleiches am Anfang und Ende zuerst weg, dann die längste gemeinsame Folge. */
function unterschied(alt,neu){
  const w=t=>s(t).match(/\S+|\n/g)||[],a=w(alt),b=w(neu);let v=0;while(v<a.length&&v<b.length&&a[v]===b[v])v++;let h=0;while(h<a.length-v&&h<b.length-v&&a[a.length-1-h]===b[b.length-1-h])h++;
  const x=a.slice(v,a.length-h),y=b.slice(v,b.length-h),out=[],auf=(art,t)=>{const l=out[out.length-1];if(l&&l[0]===art)l[1].push(t);else out.push([art,[t]])};
  for(const t of a.slice(0,v))auf('=',t);
  if(x.length*y.length>6e6){for(const t of x)auf('-',t);for(const t of y)auf('+',t)}
  else{const n=x.length,m=y.length,L=Array.from({length:n+1},()=>new Uint16Array(m+1));for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)L[i][j]=x[i]===y[j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
    let i=0,j=0;while(i<n||j<m){if(i<n&&j<m&&x[i]===y[j]){auf('=',x[i]);i++;j++}else if(j<m&&(i===n||L[i][j+1]>L[i+1][j]))auf('+',y[j++]);else auf('-',x[i++])}}
  for(const t of a.slice(a.length-h))auf('=',t);
  // Kaum etwas ist gleich geblieben: Dann stehen beide Texte für sich, statt Wort für Wort verschränkt.
  const gleich=out.reduce((n,[z,l])=>n+(z==='='?l.length:0),0);if(a.length&&b.length&&gleich<Math.min(a.length,b.length)*.45)return [['-',s(alt)],['+',s(neu)]];
  return out.map(([z,l])=>[z,l.join(' ').replace(/ ?\n ?/g,'\n')]);
}
// Die Themen einer Karte («rettungsweg,treppe») in ihren Namen
const kuerzel=id=>V.GESETZE.find(l=>l.id===id)?.kuerzel||'';
const namen=liste=>(Array.isArray(liste)?liste:s(liste).split(',')).map(x=>THEMA.get(x)).filter(Boolean);
/* Welche Länder ein Projekt betreffen: das eigene und der Bund. Ein Land, dessen Wortlaut das Office nicht hat, gibt nur den Bund. */
const laender=land=>[T.BAUORDNUNG[land]?land:null,'BUND'].filter(Boolean);
return Object.freeze({falte,zeichen,kopf,beim,ABLAGE,REGELWERK,richtlinie,mitRichtlinie,stueckName,hierher,finde,GRUPPEN:T.GRUPPEN,THEMEN:T.THEMEN,THEMA,FACH,verwandt,gegenueber,BAUORDNUNG:T.BAUORDNUNG,PORTAL:T.PORTAL,WECHSEL:T.WECHSEL,PHASEN:T.PHASEN,stelle,klassen,zeilen,gebraucht,text,absatz,phaseVon,phasen,gemeint,titelVon,LEISTUNGSBILDER,ausschnitt,OFFEN,pruefe,gkPasst,zuWenige,kurz,zitat,fundstelle,fassung,fassungLang,ohneWortlaut,abschnitt,seit,kommend,tagWort,nochAlt,ankunft,abWann,wann,quelle,wechsel,wechselHtml,ansage,vonHand,MITGELESEN,blattgesetz,blattStand,heftNr,aenderungen,wasSichAendert,amtlich,datum,themen,hatSache,wandel,direkt,gesetzeZu,urteilsfrage,verweise,klasseAus,html,betone,auszug,suchfrage,unterschied,kuerzel,namen,laender,esc});
});
