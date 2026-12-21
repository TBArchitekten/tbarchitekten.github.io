/* TBA Office · Anforderungen einer Position gegen die Kennwerte der Varianten (Mustermappe, Schritt 3;
   20.12.2026, Claude, Auftrag Edgar: «Anforderungen prüfen»).
   Rein und ohne DOM, im Browser, in Node und in Deno (Kopie in supabase/functions/office-werkzeug-lesen/, gleich
   gehalten durch einen Test). Geprüft wird nur, was die Kennwerte der Variante sagen (Merkmale aus dem Datenblatt in
   der Produktbibliothek, in der Mappe gegebenenfalls angepasst), nach festen Regeln und ohne KI:
   - Klassen: Rutschhemmung R 9 bis R 13, Barfußbereich A, B, C, Brandverhalten (DIN EN 13501-1 mit s und d, auch «fl»;
     DIN 4102 A1 bis B3), Nutzungsklasse 21 bis 43, Abriebklasse AC 1 bis 6, PEI 0 bis 5;
   - Zahlen mit Einheit: ≤, <, ≥, >, = (auch «max.», «mindestens», «bis», «ab»); mm, cm und m werden umgerechnet;
   - Eignungen wie «für Fußbodenheizung geeignet»;
   - sonst: steht etwas dazu in den Kennwerten (dann von Hand prüfen) oder nicht.
   Ergebnis je Anforderung und Variante: ja (erfüllt), nein (nicht erfüllt), pruefen (eine Angabe ist da, aber nicht
   eindeutig) oder fehlt (die Kennwerte sagen nichts dazu). Keine Normtexte; eine Arbeitshilfe, keine Zusicherung. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.TBA_ANFORDERUNGEN=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
'use strict';
const s=v=>v===null||v===undefined?'':String(v);
const MAX=12;
const STATUS=Object.freeze({ja:'erfüllt',nein:'nicht erfüllt',pruefen:'von Hand prüfen',fehlt:'keine Angabe'});
const ZEICHEN=Object.freeze({ja:'✓',nein:'✗',pruefen:'?',fehlt:'–'});
const falte=t=>s(t).toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss');
// «1.200» mit Tausenderpunkt, «0,15» mit Dezimalkomma, «1.5» mit Dezimalpunkt.
const zahl=t=>{let x=s(t).replace(/\s/g,'');if(/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(x))x=x.replace(/\./g,'');const n=Number(x.replace(',','.'));return Number.isFinite(n)?n:null};

// ---------- Anforderungen aus dem Text ----------
// Je Zeile, «·» oder «;» eine Anforderung; ein Komma mit Leerzeichen nur vor einem neuen Begriff (nicht in «A2-s1, d0»
// und nicht im Dezimalkomma «0,15»).
function teile(text){
  return s(text).split(/\s*[\n·;•]\s*|,\s+(?!d\s?[012]\b)(?=[A-Za-zÄÖÜäöü≤≥<>])/).map(x=>x.trim().replace(/^[-–]\s*/,'')).filter(Boolean).slice(0,MAX);
}

// ---------- Kennwerte ----------
function merkmaleVon(liste){
  return (Array.isArray(liste)?liste:[]).filter(m=>m&&(s(m.feld).trim()||s(m.wert).trim())).slice(0,40)
    .map(m=>({feld:s(m.feld).trim().slice(0,80),wert:s(m.wert).trim().slice(0,240)}));
}
const text=m=>m.feld?m.feld+': '+m.wert:m.wert;
// Das Merkmal zu einem Begriff: zuerst im Feldnamen, sonst im Wert.
function finde(merkmale,feldRe,wertRe){
  return merkmale.find(m=>feldRe.test(falte(m.feld)))||(wertRe?merkmale.find(m=>wertRe.test(m.wert)):null)||null;
}

// ---------- Klassen ----------
const R_KLASSE=/\bR\s?(9|1[0-3])\b(?!\s*(?:mm|cm|db|m²|m2|%|,\d|\.\d))/gi;
const R_KLASSE_EINZELN=/\bR\s?(9|1[0-3])\b/;
function rKlassen(t){return [...s(t).matchAll(R_KLASSE)].map(m=>Number(m[1]))}
// Mehrere Klassen im Datenblatt (je Oberfläche): erfüllt nur, wenn alle reichen; keine reicht: nicht erfüllt.
function vergleicheKlassen(werte,soll,{hoeherBesser=true}={}){
  if(!werte.length)return 'pruefen';
  const gut=w=>hoeherBesser?w>=soll:w<=soll;
  if(werte.every(gut))return 'ja';
  if(!werte.some(gut))return 'nein';
  return 'pruefen';
}
const BARFUSS=/barfu|bewertungsgruppe/;
function barfussKlassen(t){
  const x=s(t).replace(/bewertungsgruppe|barfu(ß|ss)\w*|bereich|klasse|gruppe/gi,' ');
  return [...x.matchAll(/(?:^|[\s:,+/(])([ABC])(?=$|[\s,+/)])/g)].map(m=>'ABC'.indexOf(m[1])+1);
}
// Brandverhalten nach DIN EN 13501-1 (A1, A2, B … F, für Böden «fl», Rauch s1–s3, Abtropfen d0–d2) oder DIN 4102.
const EN_KLASSE=/\b(A1|A2|[B-F])(fl)?(?:\s*-\s*s\s?([123]))?(?:\s*,\s*d\s?([012]))?(?![\w])/i;
function brandklasse(t,{mitDin=true}={}){
  const x=s(t);
  const din=mitDin?/\b(A1|A2|B1|B2|B3)\b/.exec(x):null;
  if(din&&/^B[123]$/.test(din[1]))return {system:'din',stufe:['A1','A2','B1','B2','B3'].indexOf(din[1]),text:din[1]};
  const m=EN_KLASSE.exec(x);if(!m)return null;
  const k=m[1].toUpperCase();
  return {system:'en',stufe:['A1','A2','B','C','D','E','F'].indexOf(k),boden:!!m[2],s:m[3]?Number(m[3]):null,d:m[4]?Number(m[4]):null,text:m[0]};
}
function vergleicheBrand(ist,soll){
  if(!ist)return 'pruefen';
  if(ist.system!==soll.system)return 'pruefen';
  if(ist.system==='en'&&ist.stufe>0&&ist.boden!==soll.boden)return 'pruefen';
  if(ist.stufe>soll.stufe)return 'nein';
  if(ist.system==='din'||ist.stufe===0)return 'ja';
  for(const k of ['s','d']){
    if(soll[k]===null)continue;
    if(ist[k]===null)return 'pruefen';
    if(ist[k]>soll[k])return 'nein';
  }
  return 'ja';
}
const NUTZUNG=[21,22,23,31,32,33,34,41,42,43];
function nutzungsklassen(t){return [...s(t).matchAll(/\b(2[1-3]|3[1-4]|4[1-3])\b/g)].map(m=>Number(m[1]))}
function acKlassen(t){return [...s(t).matchAll(/\bAC\s?([1-6])\b/gi)].map(m=>Number(m[1]))}
const ROEMISCH={I:1,II:2,III:3,IV:4,V:5};
function peiKlassen(t){return [...s(t).matchAll(/\bPEI\s*(?:klasse\s*)?([0-5]|IV|V|I{1,3})\b/gi)].map(m=>/\d/.test(m[1])?Number(m[1]):ROEMISCH[m[1].toUpperCase()])}

// ---------- Zahlen mit Einheit ----------
const OP=[[/^(≤|<=|max\.?|maximal|h(ö|oe)chstens|bis)$/i,'le'],[/^(<|unter)$/i,'lt'],[/^(≥|>=|min\.?|mind\.?|mindestens|ab)$/i,'ge'],[/^(>|über|ueber)$/i,'gt'],[/^=$/,'eq']];
const ZAHL_EINHEIT=/(≤|<=|≥|>=|<|>|=|\bmaximal|\bmax\.?|\bh(?:ö|oe)chstens|\bbis|\bmindestens|\bmind\.?|\bmin\.?|\bab|\bunter|\b(?:ü|ue)ber)?\s*(-?\d+(?:[.,]\d+)?)\s*(mm|cm|m²k\/w|m2k\/w|w\/\(?m²·?k\)?|w\/\(?m2·?k\)?|m²|m2|m³|m3|kg\/m²|kg\/m2|kg|g\/m²|g\/m2|db|µg\/m³|µg\/m3|%|°c|kn|n\/mm²|n\/mm2|m\b|h\b)/i;
function einheitNorm(e){
  const x=falte(e).replace(/\s/g,'').replace(/m2/g,'m²').replace(/m3/g,'m³').replace(/[()·]/g,'');
  return x==='w/m²k'?'w/m²k':x;
}
const LAENGE={mm:1,cm:10,m:1000};
function inGleicherEinheit(wert,von,nach){
  if(von===nach)return wert;
  if(LAENGE[von]&&LAENGE[nach])return wert*LAENGE[von]/LAENGE[nach];
  return null;
}
// Alle Zahlen eines Wertes in einer Einheit: «10 / 12 / 14 mm», «10–14 mm», «14 mm».
function zahlenIn(t,einheit){
  const x=s(t),out=[];
  const re=/(-?\d+(?:[.,]\d+)?)(?:\s*(?:mm|cm|m²k\/w|m2k\/w|w\/\(?m²·?k\)?|w\/\(?m2·?k\)?|m²|m2|m³|m3|kg\/m²|kg\/m2|kg|g\/m²|g\/m2|db|µg\/m³|µg\/m3|%|°c|kn|n\/mm²|n\/mm2|m\b|h\b))?/gi;
  const einheiten=[...x.matchAll(new RegExp(ZAHL_EINHEIT.source,'gi'))].map(m=>einheitNorm(m[3]));
  if(!einheiten.length)return [];
  const letzte=einheiten[einheiten.length-1];
  for(const m of x.matchAll(re)){
    const e=(m[0].match(/[a-zµ°%].*$/i)||[''])[0];
    const von=e?einheitNorm(e):letzte;
    const n=zahl(m[1]);if(n===null)continue;
    const w=inGleicherEinheit(n,von,einheit);
    if(w!==null)out.push(w);
  }
  return out;
}
const BEGRIFFE=[
  [/st(ae)rke|dicke|aufbau|bauhoehe|hoehe|gesamtstaerke/,/st(ae)rke|dicke|aufbau|hoehe/],
  [/nutzschicht|deckschicht|verschleissschicht/,/nutzschicht|deckschicht|verschleiss/],
  [/gewicht|flaechengewicht|masse/,/gewicht|masse/],
  [/\bu\s?w\b|uw-wert/,/^u\s?w\b|uw-wert/],
  [/\bu\s?g\b|ug-wert/,/^u\s?g\b|ug-wert/],
  [/\bg-?wert\b|energiedurchlass/,/^g-?wert|energiedurchlass/],
  [/schall|\br\s?w\b|trittschall|dl\s?w/,/schall|\br\s?w\b|trittschall/],
  [/waermedurchlass|waermeleit|r-?wert|r\s?lambda/,/waermedurchlass|waermewiderstand|r-?wert|r\s?lambda/],
  [/emission|tvoc|formaldehyd/,/emission|tvoc|formaldehyd/],
  [/druckfestigkeit|belastbar|punktlast|traglast/,/druck|belast|last/]
];
function zahlAnforderung(t){
  const m=ZAHL_EINHEIT.exec(s(t));if(!m)return null;
  const opText=s(m[1]).trim();
  const op=opText?(OP.find(([re])=>re.test(opText))?.[1]||'eq'):'eq';
  const wert=zahl(m[2]),einheit=einheitNorm(m[3]);
  if(wert===null)return null;
  const label=falte(s(t).replace(m[0],' ')).replace(/[^a-z0-9\s-]/g,' ').replace(/\s+/g,' ').trim();
  return {op,wert,einheit,label,ohneOperator:!opText};
}
function vergleicheZahl(werte,a){
  if(!werte.length)return 'pruefen';
  const min=Math.min(...werte),max=Math.max(...werte),e=1e-9;
  if(a.op==='le')return max<=a.wert+e?'ja':min>a.wert+e?'nein':'pruefen';
  if(a.op==='lt')return max<a.wert-e?'ja':min>=a.wert-e?'nein':'pruefen';
  if(a.op==='ge')return min>=a.wert-e?'ja':max<a.wert-e?'nein':'pruefen';
  if(a.op==='gt')return min>a.wert+e?'ja':max<=a.wert+e?'nein':'pruefen';
  if(werte.every(w=>Math.abs(w-a.wert)<1e-6))return 'ja';
  return a.ohneOperator?'pruefen':(min>a.wert+e||max<a.wert-e?'nein':'pruefen');
}

// ---------- Formate «60 × 60 cm», «1.200 × 190 × 14 mm» (in mm, der Größe nach) ----------
const FORMAT=/(\d+(?:[.,]\d+)?)\s*[×x]\s*(\d+(?:[.,]\d+)?)(?:\s*[×x]\s*(\d+(?:[.,]\d+)?))?\s*(mm|cm|m)\b/gi;
function formate(t){
  return [...s(t).matchAll(FORMAT)].map(m=>[m[1],m[2],m[3]].filter(Boolean).map(x=>inGleicherEinheit(zahl(x),einheitNorm(m[4]),'mm'))
    .filter(x=>x!==null).sort((a,b)=>b-a)).filter(f=>f.length>=2);
}
// Gleich, wenn die größten Maße übereinstimmen (eine Stärke als drittes Maß zählt nur, wenn verlangt).
const gleichesFormat=(ist,soll)=>soll.every((x,i)=>ist[i]!==undefined&&Math.abs(ist[i]-x)<0.5);

// ---------- Eine Anforderung gegen die Kennwerte einer Variante ----------
const POSITIV=/\b(geeignet|ja|moeglich|zugelassen|erlaubt|ok|freigegeben)\b|✓/;
const NEGATIV=/\b(nicht|nein|ungeeignet|kein|keine)\b|✗/;
const STOPP=new Set(['fuer','und','oder','mit','ohne','der','die','das','den','dem','des','ein','eine','einer','im','in','am','an','auf','bei','von','zu','zur','zum','als','wie','nach','sowie','nur','bis','ab']);
function ergebnis(status,merkmal,hinweis=''){
  return {status,merkmal:merkmal?{feld:merkmal.feld,wert:merkmal.wert}:null,hinweis};
}
function pruefe(anforderung,merkmaleRoh){
  const a=s(anforderung).trim(),f=falte(a),merkmale=merkmaleVon(merkmaleRoh);
  // Rutschhemmung
  const rSoll=rKlassen(a);
  if(rSoll.length||/rutsch/.test(f)){
    const m=finde(merkmale,/rutsch/,R_KLASSE_EINZELN);
    if(!m)return {art:'rutschhemmung',...ergebnis('fehlt',null)};
    if(!rSoll.length)return {art:'rutschhemmung',...ergebnis('pruefen',m)};
    const ist=rKlassen(m.wert);
    return {art:'rutschhemmung',...ergebnis(ist.length?vergleicheKlassen(ist,Math.max(...rSoll)):'pruefen',m,ist.length>1?'mehrere Klassen im Datenblatt':'')};
  }
  // Barfußbereich
  if(BARFUSS.test(f)){
    const soll=barfussKlassen(a);
    const m=finde(merkmale,/barfu|bewertungsgruppe/,/bewertungsgruppe|barfu/i);
    if(!m)return {art:'barfuss',...ergebnis('fehlt',null)};
    const ist=barfussKlassen(m.wert);
    if(!soll.length||!ist.length)return {art:'barfuss',...ergebnis('pruefen',m)};
    return {art:'barfuss',...ergebnis(Math.max(...ist)>=Math.max(...soll)?'ja':'nein',m)};
  }
  // Brandverhalten
  const brandWort=/brand|entflamm|baustoffklasse/.test(f);
  const brandSoll=brandklasse(a,{mitDin:brandWort});
  if(brandWort||(brandSoll&&(brandSoll.stufe<=1||brandSoll.boden||brandSoll.s!==null))){
    const m=finde(merkmale,/brand|entflamm|baustoffklasse/);
    if(!m)return {art:'brandverhalten',...ergebnis('fehlt',null)};
    if(!brandSoll)return {art:'brandverhalten',...ergebnis('pruefen',m)};
    return {art:'brandverhalten',...ergebnis(vergleicheBrand(brandklasse(m.wert),brandSoll),m)};
  }
  // Nutzungsklasse
  if(/nutzungsklasse|beanspruchungsklasse|\bnk\b/.test(f)){
    const soll=nutzungsklassen(a);
    const m=finde(merkmale,/nutzungsklasse|beanspruchung/);
    if(!m)return {art:'nutzungsklasse',...ergebnis('fehlt',null)};
    const ist=nutzungsklassen(m.wert);
    if(!soll.length||!ist.length)return {art:'nutzungsklasse',...ergebnis('pruefen',m)};
    // Die höchste genannte Klasse zählt (z. B. «23 / 33 / 42»).
    return {art:'nutzungsklasse',...ergebnis(NUTZUNG.indexOf(Math.max(...ist))>=NUTZUNG.indexOf(Math.max(...soll))?'ja':'nein',m)};
  }
  // Abriebklasse (Laminat) und PEI (glasierte Fliesen)
  const ac=acKlassen(a);
  if(ac.length||/abriebklasse/.test(f)){
    const m=finde(merkmale,/abrieb/,/\bAC\s?[1-6]\b/i);
    if(!m)return {art:'abrieb',...ergebnis('fehlt',null)};
    const ist=acKlassen(m.wert);
    if(!ac.length||!ist.length)return {art:'abrieb',...ergebnis('pruefen',m)};
    return {art:'abrieb',...ergebnis(Math.max(...ist)>=Math.max(...ac)?'ja':'nein',m)};
  }
  const pei=peiKlassen(a);
  if(pei.length){
    const m=finde(merkmale,/abrieb|pei/,/\bPEI\b/i);
    if(!m)return {art:'abrieb',...ergebnis('fehlt',null)};
    const ist=peiKlassen(m.wert);
    if(!ist.length)return {art:'abrieb',...ergebnis('pruefen',m)};
    return {art:'abrieb',...ergebnis(Math.max(...ist)>=Math.max(...pei)?'ja':'nein',m)};
  }
  // Format: verfügbar, wenn eines der Formate im Datenblatt passt.
  const fSoll=formate(a);
  if(fSoll.length){
    const m=finde(merkmale,/format|abmessung|masse|groesse/)||merkmale.find(x=>formate(x.wert).length)||null;
    if(!m)return {art:'format',...ergebnis('fehlt',null)};
    const ist=formate(m.wert);
    if(!ist.length)return {art:'format',...ergebnis('pruefen',m)};
    return {art:'format',...ergebnis(fSoll.every(f=>ist.some(i=>gleichesFormat(i,f)))?'ja':'nein',m,ist.length>1?'mehrere Formate im Datenblatt':'')};
  }
  // Zahlen mit Einheit: das Merkmal über den Begriff (Stärke, Uw …), sonst über ein Wort der Anforderung im Feldnamen;
  // nur bei einer eindeutigen Einheit (dB, m²K/W …) oder ohne jeden Begriff über die Einheit allein.
  const z=zahlAnforderung(a);
  if(z){
    const woerter=z.label.split(' ').filter(w=>w.length>3&&!STOPP.has(w));
    const begriff=BEGRIFFE.find(([re])=>re.test(z.label));
    const imFeld=begriff?merkmale.filter(m=>begriff[1].test(falte(m.feld))):woerter.length?merkmale.filter(m=>woerter.some(w=>falte(m.feld).includes(w))):[];
    const mitZahl=m=>zahlenIn(m.wert,z.einheit).length>0;
    let kandidaten=imFeld.filter(mitZahl);
    if(!kandidaten.length&&imFeld.length)return {art:'zahl',...ergebnis('pruefen',imFeld[0],'keine Zahl in '+z.einheit)};
    if(!kandidaten.length&&(!LAENGE[z.einheit]||(!begriff&&!woerter.length)))kandidaten=merkmale.filter(mitZahl);
    if(!kandidaten.length)return {art:'zahl',...ergebnis('fehlt',null)};
    if(kandidaten.length>1){
      const passend=kandidaten.filter(m=>woerter.some(w=>falte(m.feld).includes(w)));
      if(passend.length!==1)return {art:'zahl',...ergebnis('pruefen',kandidaten[0],'mehrere Kennwerte passen')};
      kandidaten=passend;
    }
    const m=kandidaten[0],werte=zahlenIn(m.wert,z.einheit);
    return {art:'zahl',...ergebnis(vergleicheZahl(werte,z),m,werte.length>1?'mehrere Werte im Datenblatt':'')};
  }
  // Eignung für Fußbodenheizung
  if(/fussbodenheiz|\bfbh\b/.test(f)){
    const m=finde(merkmale,/fussbodenheiz|\bfbh\b/,/fu(ß|ss)bodenheiz|\bFBH\b/i);
    if(!m)return {art:'eignung',...ergebnis('fehlt',null)};
    const w=falte(m.wert);
    if(/bedingt|eingeschraenkt|auf anfrage|mit einschraenkung/.test(w))return {art:'eignung',...ergebnis('pruefen',m)};
    if(NEGATIV.test(w))return {art:'eignung',...ergebnis('nein',m)};
    if(POSITIV.test(w))return {art:'eignung',...ergebnis('ja',m)};
    return {art:'eignung',...ergebnis('pruefen',m)};
  }
  // Sonst: steht etwas dazu in den Kennwerten?
  const woerter=f.replace(/[^a-z0-9\s-]/g,' ').split(/\s+/).filter(w=>w.length>=4&&!STOPP.has(w));
  const m=woerter.length?merkmale.find(x=>woerter.some(w=>falte(x.feld+' '+x.wert).includes(w))):null;
  return {art:'text',...ergebnis(m?'pruefen':'fehlt',m)};
}

// ---------- Matrix: Anforderungen der Position × Varianten ----------
// varianten: [{id, merkmale}]; Ergebnis je Anforderung und Variante sowie gezählt je Variante.
function matrix(anforderungen,varianten){
  const liste=teile(anforderungen),vs=(Array.isArray(varianten)?varianten:[]).filter(v=>v&&s(v.id));
  const zeilen=liste.map(a=>({anforderung:a,je:Object.fromEntries(vs.map(v=>[s(v.id),pruefe(a,v.merkmale)]))}));
  const summe=Object.fromEntries(vs.map(v=>{
    const z={ja:0,nein:0,pruefen:0,fehlt:0};
    for(const r of zeilen)z[r.je[s(v.id)].status]++;
    return [s(v.id),z];
  }));
  return {zeilen,summe};
}
// Kurz für den Assistenten und die Übersicht: «2 von 3 erfüllt; nicht: R10; von Hand: Aufbau ≤ 15 mm».
function kurzText(m,id){
  const z=m?.summe?.[id];if(!z)return '';
  const n=m.zeilen.length;if(!n)return '';
  const was=st=>m.zeilen.filter(r=>r.je[id]?.status===st).map(r=>r.anforderung);
  return [z.ja+' von '+n+' erfüllt',was('nein').length?'nicht: '+was('nein').join(', '):'',was('pruefen').length?'von Hand: '+was('pruefen').join(', '):'',
    was('fehlt').length?'keine Angabe: '+was('fehlt').join(', '):''].filter(Boolean).join('; ');
}

return Object.freeze({STATUS,ZEICHEN,MAX,teile,merkmaleVon,pruefe,matrix,kurzText,brandklasse,rKlassen,zahlAnforderung,zahlenIn,formate});
});
