/* TBA Office · Kostenberechnung · Import der Archicad-Mengen (21.11.2026, Claude).
   Liest die Interaktive Auswertung «TBA Kosten · Mengen» als Excel (.xlsx) oder CSV, erkennt die Spalten
   (KG nach DIN 276, Bauteiltyp, Aufbau, Anzahl, Fläche, Länge, Volumen), fasst je KG und Bauteiltyp
   zusammen, vergleicht mit dem letzten Import und schreibt die Mengen in die Positionen.
   Kennwerte bleiben unberührt; was nicht mehr im Modell ist, wird markiert, nicht gelöscht.
   Seit 23.12.2026 (Issue #129) auch Bauteil für Bauteil: bauteile() behält jede Zeile, wie sie gelesen wurde (aufbewahrt in
   office_kosten_importe), vergleicheBauteile() vergleicht zwei Stände des Modells über die eindeutige ID.
   Ohne Bibliothek: .xlsx ist ein ZIP mit XML; entpackt wird mit DecompressionStream des Browsers. */
(function(root,factory){
  const api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.TBA_KOSTEN_IMPORT=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(root){
'use strict';
const R=(typeof module==='object'&&module.exports&&typeof require==='function')?require('./kosten-rechnen.js'):root.TBA_KOSTEN_RECHNEN;

// ---------- ZIP (nur Lesen) ----------
async function entpacke(bytes,methode){
  if(methode===0)return bytes;
  if(methode!==8)throw new Error('Unbekannte Kompression in der Excel-Datei');
  let ds;
  try{ds=new DecompressionStream('deflate-raw')}
  catch{throw new Error('Dieser Browser kann die Excel-Datei nicht öffnen. Bitte die Auswertung als CSV speichern und diese wählen.')}
  const strom=new Blob([bytes]).stream().pipeThrough(ds);
  return new Uint8Array(await new Response(strom).arrayBuffer());
}
async function zipDateien(buffer){
  const b=new Uint8Array(buffer),v=new DataView(b.buffer,b.byteOffset,b.byteLength);
  let ende=-1;
  for(let i=b.length-22;i>=Math.max(0,b.length-65557);i--){if(v.getUint32(i,true)===0x06054b50){ende=i;break}}
  if(ende<0)throw new Error('Keine Excel-Datei (.xlsx)');
  const anzahl=v.getUint16(ende+10,true);let pos=v.getUint32(ende+16,true);
  const dateien=new Map();const dec=new TextDecoder();
  for(let n=0;n<anzahl;n++){
    if(v.getUint32(pos,true)!==0x02014b50)throw new Error('Beschädigte Excel-Datei');
    const methode=v.getUint16(pos+10,true),groesse=v.getUint32(pos+20,true);
    const nameLen=v.getUint16(pos+28,true),extraLen=v.getUint16(pos+30,true),kommLen=v.getUint16(pos+32,true);
    const lokal=v.getUint32(pos+42,true);
    const name=dec.decode(b.subarray(pos+46,pos+46+nameLen));
    dateien.set(name,{methode,groesse,lokal});
    pos+=46+nameLen+extraLen+kommLen;
  }
  return {
    namen:[...dateien.keys()],
    async text(name){
      const d=dateien.get(name);if(!d)return null;
      const l=d.lokal;
      if(v.getUint32(l,true)!==0x04034b50)throw new Error('Beschädigte Excel-Datei');
      const start=l+30+v.getUint16(l+26,true)+v.getUint16(l+28,true);
      return dec.decode(await entpacke(b.subarray(start,start+d.groesse),d.methode));
    }
  };
}

// ---------- XML der Tabellenblätter ----------
const ENT={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"};
const xmlText=s=>String(s).replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi,(m,e)=>
  e[0]==='#'?String.fromCodePoint(e[1]==='x'||e[1]==='X'?parseInt(e.slice(2),16):parseInt(e.slice(1),10)):ENT[e.toLowerCase()]);
function geteilteTexte(xml){
  if(!xml)return [];
  return [...xml.matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m=>[...m[1].matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(t=>xmlText(t[1])).join(''));
}
function spalteIndex(ref){let n=0;for(const c of String(ref).replace(/\d+$/,''))n=n*26+(c.charCodeAt(0)-64);return n-1}
// Jede Zeile trägt ihre Nummer im Blatt (nr), damit eine Fundstelle «Zeile 12» im Excel wiederzufinden ist.
// Leere Zeilen stehen oft als <row …/> im Blatt (nur Höhe oder Format); sie zählen mit, haben aber keine Zellen.
function zeilenAusBlatt(xml,texte){
  const zeilen=[];
  for(const z of xml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)){
    if(z[2]===undefined)continue;
    const nr=Number(/\br="(\d+)"/.exec(z[1])?.[1])||zeilen.length+1;
    const zeile=[];
    for(const c of z[2].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){
      const attr=c[1],inhalt=c[2]||'';
      const ref=/\br="([A-Z]+\d+)"/.exec(attr)?.[1];const typ=/\bt="(\w+)"/.exec(attr)?.[1]||'n';
      let wert='';
      const vv=/<v>([\s\S]*?)<\/v>/.exec(inhalt);
      if(typ==='s')wert=texte[Number(vv?.[1])]??'';
      else if(typ==='inlineStr')wert=[...inhalt.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(t=>xmlText(t[1])).join('');
      else wert=vv?xmlText(vv[1]):'';
      const i=ref?spalteIndex(ref):zeile.length;
      zeile[i]=String(wert);
    }
    const fertig=Array.from(zeile,x=>x??'');fertig.nr=nr;
    zeilen.push(fertig);
  }
  return zeilen;
}
async function leseXlsx(buffer){
  const zip=await zipDateien(buffer);
  const texte=geteilteTexte(await zip.text('xl/sharedStrings.xml'));
  let blatt='xl/worksheets/sheet1.xml';
  const wb=await zip.text('xl/workbook.xml'),rels=await zip.text('xl/_rels/workbook.xml.rels');
  const rid=wb&&/<sheet\b[^>]*\br:id="([^"]+)"/.exec(wb)?.[1];
  if(rid&&rels){
    const rel=[...rels.matchAll(/<Relationship\b([^>]*)\/?>/g)].map(m=>m[1]).find(a=>a.includes('Id="'+rid+'"'));
    const ziel=rel&&/Target="([^"]+)"/.exec(rel)?.[1];
    if(ziel)blatt=ziel.startsWith('/')?ziel.slice(1):'xl/'+ziel.replace(/^\.\//,'');
  }
  const xml=await zip.text(blatt);
  if(!xml)throw new Error('Das erste Tabellenblatt fehlt');
  return zeilenAusBlatt(xml,texte);
}
// Alle sichtbaren Blätter einer Mappe mit Namen (für den Assistenten: das alte Büro-Excel hat oft mehrere).
async function leseXlsxBlaetter(buffer,{max=12}={}){
  const zip=await zipDateien(buffer);
  const texte=geteilteTexte(await zip.text('xl/sharedStrings.xml'));
  const wb=await zip.text('xl/workbook.xml')||'',rels=await zip.text('xl/_rels/workbook.xml.rels')||'';
  const ziele=new Map([...rels.matchAll(/<Relationship\b([^>]*)\/?>/g)].map(m=>[/\bId="([^"]+)"/.exec(m[1])?.[1],/\bTarget="([^"]+)"/.exec(m[1])?.[1]]));
  const blaetter=[];
  for(const m of wb.matchAll(/<sheet\b([^>]*)\/?>/g)){
    if(blaetter.length>=max)break;
    if(/\bstate="(hidden|veryHidden)"/.test(m[1]))continue;
    const ziel=ziele.get(/\br:id="([^"]+)"/.exec(m[1])?.[1]);if(!ziel)continue;
    const xml=await zip.text(ziel.startsWith('/')?ziel.slice(1):'xl/'+ziel.replace(/^\.\//,''));if(!xml)continue;
    blaetter.push({name:xmlText(/\bname="([^"]*)"/.exec(m[1])?.[1]||''),zeilen:zeilenAusBlatt(xml,texte)});
  }
  if(!blaetter.length)blaetter.push({name:'',zeilen:await leseXlsx(buffer)});
  return blaetter;
}
function leseCsv(text){
  const t=String(text).replace(/^﻿/,'');
  const erste=t.split(/\r?\n/,1)[0]||'';
  const trenner=[';','\t',','].map(z=>[z,erste.split(z).length]).sort((a,b)=>b[1]-a[1])[0][0];
  const zeilen=[];let zeile=[],feld='',zitat=false;
  const fertig=()=>{zeile.nr=zeilen.length+1;zeilen.push(zeile);zeile=[]};
  for(let i=0;i<t.length;i++){
    const c=t[i];
    if(zitat){if(c==='"'){if(t[i+1]==='"'){feld+='"';i++}else zitat=false}else feld+=c;continue}
    if(c==='"')zitat=true;
    else if(c===trenner){zeile.push(feld);feld=''}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i+1]==='\n')i++;zeile.push(feld);fertig();feld=''}
    else feld+=c;
  }
  if(feld!==''||zeile.length){zeile.push(feld);fertig()}
  return zeilen.filter(z=>z.some(x=>String(x).trim()!==''));
}
async function leseDatei(datei){
  const name=String(datei?.name||'').toLowerCase();
  if(name.endsWith('.xlsx'))return leseXlsx(await datei.arrayBuffer());
  if(/\.(csv|txt|tsv)$/.test(name))return leseCsv(await datei.text());
  throw new Error('Bitte die Auswertung als Excel (.xlsx) oder CSV speichern');
}

// ---------- Spalten erkennen ----------
const KG_IN_TEXT=/(?:^|[^\d])([1-8]\d\d)(?![\d.,])/;
const MUSTER={
  kennung:/guid|eindeutig\w*\s*(?:element-?\s*)?id\b|global\w*\s*-?\s*id\b|\bifc\s*-?\s*id\b|unique\s*id/i,
  elementid:/^\s*id\s*$|element\s*-?\s*id\b|haupt-?\s*id\b/i,
  kg:/din\s*276|kostengruppe|^\s*kg\b|klassifizierung/i,
  bauteiltyp:/bauteiltyp/i,
  aufbau:/aufbau|baustoff|profil|mehrschicht/i,
  elementtyp:/elementtyp|element-typ|^\s*typ\s*$|werkzeug/i,
  geschoss:/geschoss/i,
  anzahl:/anzahl|stück|stk/i,
  flaeche:/fläche|flaeche|area/i,
  laenge:/länge|laenge|length/i,
  volumen:/volumen|rauminhalt|volume/i
};
function erkenneSpalten(zeilen){
  for(let k=0;k<Math.min(zeilen.length,15);k++){
    const kopf=zeilen[k].map(x=>String(x||'').trim());
    if(!kopf.some(x=>MUSTER.kg.test(x)))continue;
    const s={kopfzeile:k,kg:-1,bauteiltyp:-1,aufbau:-1,elementtyp:-1,geschoss:-1,anzahl:-1,laenge:-1,volumen:-1,kennung:-1,elementid:-1,flaeche:[]};
    const daten=zeilen.slice(k+1,k+40);
    const kgKandidaten=kopf.map((x,i)=>MUSTER.kg.test(x)?i:-1).filter(i=>i>=0);
    s.kg=kgKandidaten.sort((a,b)=>treffer(daten,b)-treffer(daten,a))[0];
    kopf.forEach((x,i)=>{
      if(i===s.kg)return;
      if(MUSTER.kennung.test(x)){if(s.kennung<0)s.kennung=i}
      else if(MUSTER.elementid.test(x)){if(s.elementid<0)s.elementid=i}
      else if(MUSTER.bauteiltyp.test(x)&&s.bauteiltyp<0)s.bauteiltyp=i;
      else if(MUSTER.flaeche.test(x))s.flaeche.push(i);
      else if(MUSTER.laenge.test(x)&&s.laenge<0)s.laenge=i;
      else if(MUSTER.volumen.test(x)&&s.volumen<0)s.volumen=i;
      else if(MUSTER.anzahl.test(x)&&s.anzahl<0)s.anzahl=i;
      else if(MUSTER.geschoss.test(x)&&s.geschoss<0)s.geschoss=i;
      else if(MUSTER.elementtyp.test(x)&&s.elementtyp<0)s.elementtyp=i;
      else if(MUSTER.aufbau.test(x)&&s.aufbau<0)s.aufbau=i;
    });
    s.kopf=kopf;
    return s;
  }
  return null;
}
function treffer(daten,i){return daten.filter(z=>KG_IN_TEXT.test(String(z[i]||''))).length}

// ---------- Zusammenfassen ----------
const MASSE=['flaeche','laenge','volumen','anzahl'];
const EINHEIT_ZU_MASS={'m²':'flaeche','m':'laenge','m³':'volumen','St':'anzahl'};
const MASS_ZU_EINHEIT={flaeche:'m²',laenge:'m',volumen:'m³',anzahl:'St'};
function zahlAus(zelle,deutsch){const d=deutsch?R.eingabe(zelle):R.dezimal(zelle);return d===null||d===undefined?null:R.mikro(d)}
// Schreibweise der Datei: Excel speichert Zahlen mit Punkt; eine CSV aus deutschem Archicad schreibt «238,75».
// Steht in den Mengenspalten irgendwo ein Dezimalkomma, ist ein Punkt dort ein Tausenderpunkt.
function deutscheZahlen(zeilen,spalten){
  const idx=[...spalten.flaeche,spalten.laenge,spalten.volumen,spalten.anzahl].filter(i=>i>=0);
  return zeilen.slice(spalten.kopfzeile+1).some(z=>idx.some(i=>/^\s*-?[\d.\s\u00a0]*\d,\d+\s*$/.test(String(z[i]||''))));
}
function gruppiere(zeilen,spalten){
  if(!spalten)throw new Error('In der Datei steht keine Spalte mit der Kostengruppe (DIN 276)');
  const gruppen=new Map();let ohneKg=0,gelesen=0;
  const deutsch=deutscheZahlen(zeilen,spalten);
  for(const z of zeilen.slice(spalten.kopfzeile+1)){
    if(!z.some(x=>String(x).trim()))continue;
    const kg=KG_IN_TEXT.exec(String(z[spalten.kg]||''))?.[1];
    if(!kg){ohneKg++;continue}
    gelesen++;
    const typ=spalten.bauteiltyp>=0?String(z[spalten.bauteiltyp]||'').trim():'';
    const schluessel=kg+'|'+typ;
    if(!gruppen.has(schluessel))gruppen.set(schluessel,{schluessel,kg,bauteiltyp:typ,aufbau:'',elemente:0,summen:{flaeche:null,laenge:null,volumen:null,anzahl:null}});
    const g=gruppen.get(schluessel);g.elemente++;
    if(!g.aufbau&&spalten.aufbau>=0)g.aufbau=String(z[spalten.aufbau]||'').trim();
    const add=(mass,wert)=>{if(wert!==null)g.summen[mass]=(g.summen[mass]||0n)+wert};
    const flaeche=spalten.flaeche.map(i=>zahlAus(z[i],deutsch)).find(x=>x!==null&&x!==0n)??null;
    add('flaeche',flaeche);
    if(spalten.laenge>=0)add('laenge',zahlAus(z[spalten.laenge],deutsch));
    if(spalten.volumen>=0)add('volumen',zahlAus(z[spalten.volumen],deutsch));
    if(spalten.anzahl>=0){const a=zahlAus(z[spalten.anzahl],deutsch);add('anzahl',a===null?1000000n:a)}
    else add('anzahl',1000000n);
  }
  const liste=[...gruppen.values()].map(g=>({schluessel:g.schluessel,kg:g.kg,bauteiltyp:g.bauteiltyp,aufbau:g.aufbau,elemente:g.elemente,
    mengen:Object.fromEntries(MASSE.map(m=>[m,g.summen[m]===null?null:R.textAusMikro(g.summen[m],3)]))}))
    .sort((a,b)=>a.kg.localeCompare(b.kg)||a.bauteiltyp.localeCompare(b.bauteiltyp,'de'));
  return {gruppen:liste,gelesen,ohneKg,zahlformat:deutsch?'deutsch':'punkt'};
}
// ---------- Bauteil für Bauteil ----------
// kennung: die eindeutige ID des Elements in Archicad. id: die Element-ID, die das Büro vergibt («AW-014»); sie kann mehrfach vorkommen.
// regel: welche Flächenspalte der Auswertung galt (Index in kopf), zeile: die Zeile in der Datei.
const TEIL=['kg','typ','kennung','id','geschoss','art','aufbau','anzahl','flaeche','laenge','volumen','regel','zeile'];
function bauteile(zeilen,spalten){
  if(!spalten)return [];
  const deutsch=deutscheZahlen(zeilen,spalten),text=(z,i)=>i>=0?String(z[i]||'').trim():'',mass=(z,i)=>{const x=i>=0?zahlAus(z[i],deutsch):null;return x===null?'':R.textAusMikro(x,3)},out=[];
  for(const z of zeilen.slice(spalten.kopfzeile+1)){
    const kg=KG_IN_TEXT.exec(text(z,spalten.kg))?.[1];if(!kg)continue;
    const f=spalten.flaeche.find(i=>{const x=zahlAus(z[i],deutsch);return x!==null&&x!==0n});
    out.push({kg,typ:text(z,spalten.bauteiltyp),kennung:text(z,spalten.kennung),id:text(z,spalten.elementid),geschoss:text(z,spalten.geschoss),art:text(z,spalten.elementtyp),aufbau:text(z,spalten.aufbau),
      anzahl:mass(z,spalten.anzahl)||'1',flaeche:f===undefined?'':mass(z,f),laenge:mass(z,spalten.laenge),volumen:mass(z,spalten.volumen),regel:f===undefined?-1:f,zeile:z.nr||0});
  }
  return out;
}
const teileAlsListe=teile=>teile.map(t=>TEIL.map(f=>t[f])),teileAusListe=liste=>(Array.isArray(liste)?liste:[]).filter(Array.isArray).map(z=>Object.fromEntries(TEIL.map((f,i)=>[f,z[i]??''])));
// Von unten nach oben: Fundament, 2.UG, 1.UG, EG, 1.OG … Dach; was anders heißt, danach.
function geschossRang(name){
  const x=String(name||'').toUpperCase().replace(/\s+/g,''),n=Number(/\d+/.exec(x)?.[0]||1);if(!x)return 99;
  return /FUNDAMENT|GRÜNDUNG/.test(x)?-50:/UG|UNTERGESCHOSS|KELLER|TIEFGARAGE|^TG/.test(x)?-n:/^EG|ERDGESCHOSS/.test(x)?0:/OG|OBERGESCHOSS/.test(x)?n:/STAFFEL/.test(x)?80:/DG|DACH/.test(x)?90:95;
}
const gruppeVon=t=>t.kg+'|'+t.typ,ORDNUNG=(a,b)=>geschossRang(a.geschoss)-geschossRang(b.geschoss)||String(a.geschoss).localeCompare(String(b.geschoss),'de',{numeric:true})||String(a.id).localeCompare(String(b.id),'de',{numeric:true})||a.zeile-b.zeile;
/* Zwei Auswertungen Bauteil für Bauteil, nur über die Kennung: Was bloß gleich aussieht, heißt nicht gleich.
   → {kennungen, gruppen: Map(«331|AW-01» → {gleich, geaendert:[[alt,neu]], neu:[t], weg:[t], unsicher:[[alt,neu]], ohne})}
   unsicher: gleiche Element-ID und gleiche Mengen, aber eine andere Kennung (kopiert, neu eingesetzt). ohne: Zeilen ohne Kennung.
   Wechselt ein Bauteil die Kostengruppe oder den Typ, steht es dort als neu (von) und hier als weg (nach). */
function vergleicheBauteile(alt,neu){
  const gruppen=new Map(),in_=k=>{if(!gruppen.has(k))gruppen.set(k,{gleich:0,geaendert:[],neu:[],weg:[],unsicher:[],ohne:0});return gruppen.get(k)};
  for(const t of neu)in_(gruppeVon(t));
  if(!alt.some(t=>t.kennung)||!neu.some(t=>t.kennung)){for(const t of neu)in_(gruppeVon(t)).ohne++;return {kennungen:false,gruppen}}
  // Ein Element kann mehrere Zeilen haben (je Kostengruppe, je Schicht); gleiche Zeilen zählen zusammen.
  const zeile=t=>t.kennung+'|'+gruppeVon(t)+'|'+t.aufbau,plus=(a,b)=>a===''?b:b===''?a:R.textAusMikro(R.mikro(a)+R.mikro(b),3);
  const je=l=>{const m=new Map();for(const t of l){if(!t.kennung)continue;const k=zeile(t),v=m.get(k);if(!v)m.set(k,{...t});else for(const x of MASSE)if(x!=='anzahl')v[x]=plus(v[x],t[x])}return m}; // es bleibt ein Bauteil, die Anzahl zählt nicht doppelt
  for(const t of neu)if(!t.kennung)in_(gruppeVon(t)).ohne++;
  const a=je(alt),n=je(neu),gleicheMengen=(x,y)=>MASSE.every(m=>x[m]===y[m]);
  for(const [k,t] of n){const v=a.get(k);if(!v)continue;const g=in_(gruppeVon(t));if(gleicheMengen(v,t))g.gleich++;else g.geaendert.push([v,t]);a.delete(k);n.delete(k)}
  const nachKennung=new Map();for(const [k,v] of a){if(!nachKennung.has(v.kennung))nachKennung.set(v.kennung,[]);nachKennung.get(v.kennung).push([k,v])}
  for(const [k,t] of n){
    const l=nachKennung.get(t.kennung)||[],hier=l.findIndex(([,v])=>gruppeVon(v)===gruppeVon(t));
    if(hier>=0){const [[ka,v]]=l.splice(hier,1);in_(gruppeVon(t)).geaendert.push([v,t]);a.delete(ka);n.delete(k)}
    else if(l.length){const [[ka,v]]=l.splice(0,1);in_(gruppeVon(t)).neu.push({...t,von:gruppeVon(v)});in_(gruppeVon(v)).weg.push({...v,nach:gruppeVon(t)});a.delete(ka);n.delete(k)}
  }
  // Gleiche Element-ID, gleiche Mengen, andere Kennung: vermutlich dasselbe Bauteil; behauptet wird es nicht.
  const jeId=m=>{const o=new Map();for(const [k,t] of m)if(t.id){const s=gruppeVon(t)+'|'+t.id;o.set(s,o.has(s)?null:[k,t])}return o},ia=jeId(a),inn=jeId(n);
  for(const [s,x] of inn){const v=ia.get(s);if(!x||!v||!gleicheMengen(v[1],x[1]))continue;in_(gruppeVon(x[1])).unsicher.push([v[1],x[1]]);a.delete(v[0]);n.delete(x[0])}
  for(const t of n.values())in_(gruppeVon(t)).neu.push(t);for(const t of a.values())in_(gruppeVon(t)).weg.push(t);
  for(const g of gruppen.values()){g.neu.sort(ORDNUNG);g.weg.sort(ORDNUNG);g.geaendert.sort((x,y)=>ORDNUNG(x[1],y[1]));g.unsicher.sort((x,y)=>ORDNUNG(x[1],y[1]))}
  return {kennungen:true,gruppen};
}
// «2 neu, 1 entfallen, 3 geändert, 1 nicht sicher zuzuordnen»; «alle gleich», wenn nichts anders ist; '' ohne Kennungen.
function bauteileSatz(g){
  if(!g||g.ohne&&!g.gleich&&!g.geaendert.length&&!g.neu.length&&!g.weg.length&&!g.unsicher.length)return '';
  const l=[[g.neu.length,'neu'],[g.weg.length,'entfallen'],[g.geaendert.length,'geändert'],[g.unsicher.length,'nicht sicher zuzuordnen'],[g.ohne,'ohne eindeutige ID']].filter(x=>x[0]).map(x=>x.join(' '));
  return l.join(', ')||'alle gleich';
}
// Woraus eine Position ihre Menge hat: mit Rezept alle Bauteile des Typs, sonst die ihrer Kostengruppe.
function bauteileFuer(teile,position,rezepte){
  const typ=String(position?.bauteiltyp||''),rezept=typ&&rezepte?.[typ]?.zeilen?.length;
  return teile.filter(t=>t.typ===typ&&(rezept||t.kg===String(position?.kg||''))).sort(ORDNUNG);
}
function hauptmass(gruppe,einheit){
  const gewuenscht=EINHEIT_ZU_MASS[einheit];
  if(gewuenscht)return gewuenscht;
  for(const m of MASSE)if(gruppe.mengen[m]!==null&&gruppe.mengen[m]!=='0')return m;
  return 'anzahl';
}
function vergleiche(alt,neu){
  const a=new Map((alt||[]).map(g=>[g.schluessel,g])),n=new Map((neu||[]).map(g=>[g.schluessel,g]));
  const aus=[];
  for(const [k,g] of n){
    const m=hauptmass(g);const vorher=a.get(k);
    if(!vorher){aus.push({schluessel:k,kg:g.kg,bauteiltyp:g.bauteiltyp,art:'neu',einheit:MASS_ZU_EINHEIT[m],neu:g.mengen[m],delta:g.mengen[m]});continue}
    const x=R.mikro(vorher.mengen[m]||'0'),y=R.mikro(g.mengen[m]||'0');
    aus.push({schluessel:k,kg:g.kg,bauteiltyp:g.bauteiltyp,art:x===y?'gleich':'geaendert',einheit:MASS_ZU_EINHEIT[m],
      alt:vorher.mengen[m],neu:g.mengen[m],delta:R.textAusMikro(y-x,3)});
  }
  for(const [k,g] of a)if(!n.has(k)){const m=hauptmass(g);aus.push({schluessel:k,kg:g.kg,bauteiltyp:g.bauteiltyp,art:'entfernt',einheit:MASS_ZU_EINHEIT[m],alt:g.mengen[m]})}
  return aus.sort((p,q)=>p.kg.localeCompare(q.kg)||String(p.bauteiltyp).localeCompare(String(q.bauteiltyp),'de'));
}

// ---------- In die Kostenberechnung übernehmen ----------
function klon(x){return typeof structuredClone==='function'?structuredClone(x):JSON.parse(JSON.stringify(x))}
function anwenden(state,gruppen,meta={}){
  const st=klon(state);st.positionen=st.positionen||[];
  const datum=meta.datum||new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'});
  const beruehrt=new Set();let neu=0,aktualisiert=0,vonHand=0;
  // Verteilt ein Rezept einen Bauteiltyp, zählt der ganze Typ, auch wenn ihn das Modell in zwei Kostengruppen führt; vorher galt nur die letzte.
  const jeTyp=new Map(),liste=[];
  for(const g of gruppen){
    const v=g.bauteiltyp&&st.rezepte?.[g.bauteiltyp]?.zeilen?.length?jeTyp.get(g.bauteiltyp):null;
    if(!v){const k={...g,mengen:{...g.mengen}};if(g.bauteiltyp)jeTyp.set(g.bauteiltyp,k);liste.push(k);continue}
    v.elemente+=g.elemente;for(const m of MASSE)if(g.mengen[m]!==null)v.mengen[m]=v.mengen[m]===null?g.mengen[m]:R.textAusMikro(R.mikro(v.mengen[m])+R.mikro(g.mengen[m]),3);
  }
  for(const g of liste){
    const rezept=g.bauteiltyp?st.rezepte?.[g.bauteiltyp]:null;
    const zeilen=rezept?.zeilen?.length?rezept.zeilen:[{kg:g.kg,faktor:'1'}];
    const einheit=rezept?.einheit||MASS_ZU_EINHEIT[hauptmass(g)];
    const mass=hauptmass(g,einheit);
    const basis=g.mengen[mass];
    zeilen.forEach((zeile,i)=>{
      const id='ac:'+(g.bauteiltyp||'ohne-'+g.kg)+':'+zeile.kg+(zeilen.filter(z=>z.kg===zeile.kg).length>1?':'+i:'');
      const faktor=R.dezimal(zeile.faktor)||'1';
      const menge=basis===null?null:R.textAusMikro(R.teile(R.mikro(basis)*R.mikro(faktor),1000000n),3);
      const quelle={art:'archicad',text:(g.bauteiltyp||'ohne Bauteiltyp')+' · '+g.elemente+' Elemente · Import '+datum+(meta.datei?' · '+meta.datei:'')+(meta.modellstand?' · Modell '+meta.modellstand:'')};
      beruehrt.add(id);
      const vorhanden=st.positionen.find(p=>p.id===id);
      if(vorhanden){
        // Die Kostengruppe steht in der Kennung; hat jemand die Position verschoben, bleibt sie, wo sie ist.
        Object.assign(vorhanden,{bauteiltyp:g.bauteiltyp,aufbau:g.aufbau||vorhanden.aufbau||'',ausImportEntfernt:false,import:true});
        // Von Hand geändert (29.12.2026): Die Menge bleibt, daneben steht, was im Modell steht. Sind beide gleich, folgt sie wieder dem Modell.
        if(vorhanden.modell||vorhanden.mengenquelle?.art!=='archicad'){
          vorhanden.modell={menge,einheit,text:quelle.text};
          if(!R.modellAnders(vorhanden)&&!vorhanden.rechenweg?.menge?.length)R.ausModell(vorhanden);
          if(vorhanden.modell){vonHand++;return}
        }else Object.assign(vorhanden,{menge,einheit,mengenquelle:quelle});
        aktualisiert++;
      }else{
        st.positionen.push({id,kg:zeile.kg,titel:zeile.titel||R.katalogTitel(st,zeile.kg),bauteiltyp:g.bauteiltyp,aufbau:g.aufbau||'',
          modus:'menge',menge,einheit,mengenquelle:quelle,kennwert:{},import:true});
        neu++;
      }
    });
  }
  // Teile einer Aufteilung: Der erste trägt die Kennung aus dem Modell, die anderen bekommen dieselbe Menge.
  for(const a of st.aufteilungen||[]){const p=R.ersterTeil(st,a);if(p)R.gleichziehen(st,p)}
  let entfernt=0;
  for(const p of st.positionen)if(p.import&&!beruehrt.has(p.id)&&!p.ausImportEntfernt){p.ausImportEntfernt=true;entfernt++}
  st.importe=[{datum,datei:meta.datei||'',zeilen:meta.zeilen||0,...(meta.id?{id:meta.id}:{}),...(meta.modellstand?{modellstand:meta.modellstand}:{}),gruppen},...(st.importe||[])].slice(0,5);
  return {state:st,bericht:{neu,aktualisiert,entfernt,vonHand}};
}

// Ein geändertes Rezept gilt sofort: die zuletzt eingelesenen Mengen noch einmal verteilen, ohne die Datei. Ohne Import null.
function neuVerteilen(state){
  const [imp,...frueher]=state?.importe||[];if(!imp?.gruppen?.length)return null;
  const r=anwenden({...state,importe:frueher},imp.gruppen,imp),vorher=new Map((state.positionen||[]).map(p=>[p.id,p]));
  const anders=r.state.positionen.filter(p=>{if(!p.import)return false;const a=vorher.get(p.id);return !a||a.kg!==p.kg||a.menge!==p.menge||a.einheit!==p.einheit||!a.ausImportEntfernt!==!p.ausImportEntfernt}).length;
  return {...r,anders};
}

// ---------- Klassifizierung für Archicad ----------
// Datei für den Klassifizierungs-Manager von Archicad (Importieren …), im Format seines Exports:
// BuildingInformation › Classification › System › Items, je Kostengruppe ein Item mit ID, Name und Children.
// Nummern und Bezeichnungen kommen aus dem Katalog der Kostenberechnung (Muster in der Datenbank), nie aus
// diesem Code. Nur KG 200 bis 600: was als Bauteil, Objekt oder Abbruch im Modell vorkommen kann.
const SYSTEM_NAME='DIN 276:2018-12 (TBA)';
const XML_ZEICHEN={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'};
const xmlSchreiben=s=>String(s??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[&<>"']/g,c=>XML_ZEICHEN[c]);
function klassifizierungXml(katalog){
  const eintraege=new Map();
  for(const k of katalog||[]){const kg=String(k?.kg||'');if(/^[2-6]\d\d$/.test(kg)&&!eintraege.has(kg))eintraege.set(kg,String(k.titel||'').trim())}
  if(!eintraege.size)throw new Error('Die Kostenberechnung hat keine Gliederung für die Klassifizierung.');
  const kinder=new Map(),wurzeln=[];
  // Eltern ist die nächste vorhandene Ebene darüber; fehlt die 2. Ebene, hängt die 3. an der 1.
  for(const kg of [...eintraege.keys()].sort()){
    const e=R.ebene(kg),kette=[e===3?kg.slice(0,2)+'0':null,e>=2?kg[0]+'00':null].filter(x=>x&&x!==kg&&eintraege.has(x));
    if(!kette.length){wurzeln.push(kg);continue}
    if(!kinder.has(kette[0]))kinder.set(kette[0],[]);kinder.get(kette[0]).push(kg);
  }
  const item=(kg,tiefe)=>{
    const t='\t'.repeat(tiefe),unter=kinder.get(kg)||[];
    return [t+'<Item>',t+'\t<ID>'+kg+'</ID>',t+'\t<Name>'+xmlSchreiben(eintraege.get(kg)||'KG '+kg)+'</Name>',t+'\t<Description/>',
      t+'\t<Availability>ModelElement</Availability>',
      ...(unter.length?[t+'\t<Children>',...unter.flatMap(u=>item(u,tiefe+2)),t+'\t</Children>']:[t+'\t<Children/>']),t+'</Item>'];
  };
  return ['<?xml version="1.0" encoding="UTF-8" standalone="no" ?>','<BuildingInformation>','\t<Classification>','\t\t<System>',
    '\t\t\t<Name>'+SYSTEM_NAME+'</Name>','\t\t\t<EditionVersion>2018-12</EditionVersion>',
    '\t\t\t<EditionDate>','\t\t\t\t<Year>2018</Year>','\t\t\t\t<Month>12</Month>','\t\t\t\t<Day>1</Day>','\t\t\t</EditionDate>',
    '\t\t\t<Description>Kostengliederung für die Kostenberechnung in TBA Office. Jedes Bauteil in der 3. Ebene nach seiner tragenden bzw. Hauptschicht klassifizieren; Schichten des Aufbaus kommen über die Eigenschaft Bauteiltyp (Gruppe TBA Kosten) und das Rezept. Nur zur Verwendung im Büro.</Description>',
    '\t\t\t<Source>TBA Office</Source>','\t\t\t<Items>',...wurzeln.flatMap(kg=>item(kg,4)),'\t\t\t</Items>','\t\t</System>','\t</Classification>','</BuildingInformation>',''].join('\n');
}

return Object.freeze({zipDateien,leseXlsx,leseXlsxBlaetter,leseCsv,leseDatei,zeilenAusBlatt,geteilteTexte,erkenneSpalten,gruppiere,vergleiche,TEIL,bauteile,teileAlsListe,teileAusListe,gruppeVon,geschossRang,vergleicheBauteile,bauteileSatz,bauteileFuer,anwenden,neuVerteilen,hauptmass,klassifizierungXml,SYSTEM_NAME,EINHEIT_ZU_MASS,MASS_ZU_EINHEIT});
});
