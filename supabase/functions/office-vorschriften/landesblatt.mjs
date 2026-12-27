// TBA Office · Die Gesetzblätter der Länder mitlesen (27.12.2026, Claude). Wo ein Land Maschinen von seinem Portal ausschließt, steht das Gesetz hier so, wie es
// das Office einmal aus dem Gesetzblatt zusammengesetzt hat (Ablage). Ändert es sich, sagt das nur das Gesetzblatt selbst. Acht Länder geben es für Maschinen
// frei: Das Office liest dort jede Nacht weiter, wo es aufgehört hat, und schreibt an das Gesetz, was verkündet und hier noch nicht eingearbeitet ist.
// Rein und ohne Netz: Wie eine Seite geholt wird, sagt h in index.ts. Gelesen wird nur, was die robots.txt des Hauses erlaubt.
import {VORSCHRIFTEN} from './quellen.mjs';

export const JE_ABRUF=4,PAUSE=1500;
/* Unsere Gesetze je Land, wie ein Änderungsgesetz sie nennt (in jedem Fall: «der Hessischen Bauordnung», «des Denkmalschutzgesetzes»). */
export const NAMEN=Object.freeze({
  BW:{'bw-lbo':'Landesbauordnung','bw-lbovvo':'LBO-Verfahrensverordnung|Verfahrensverordnung zur Landesbauordnung','bw-gavo':'Garagenverordnung','bw-vstaettvo':'Versammlungsstättenverordnung','bw-vkvo':'Verkaufsstättenverordnung','bw-tpqg':'Teilhabe- und Pflegequalitätsgesetz','bw-nrg':'Nachbarrechtsgesetz|Gesetz(?:es)? über das Nachbarrecht','bw-dschg':'Denkmalschutzgesetz|Gesetz(?:es)? zum Schutz der Kulturdenkmale'},
  BE:{'be-bauobln':'Bauordnung für Berlin','be-bauvorlv':'Bauvorlagenverordnung','be-betrvo':'Betriebs-Verordnung','be-wtg':'Wohnteilhabegesetz','be-dschg':'Denkmalschutzgesetz','be-nachbg':'Nachbarrechtsgesetz'},
  HE:{'he-hbo':'Hessische[nr]? Bauordnung','he-dschg':'Denkmalschutzgesetz','he-gav':'Garagenverordnung','he-nachbrg':'Nachbarrechtsgesetz','he-hgbp':'Gesetz(?:es)? über Betreuungs- und Pflegeleistungen'},
  HH:{'hh-hbauo':'Hamburgische[nr]? Bauordnung','hh-bauvorlvo':'Bauvorlagenverordnung','hh-garvo':'Garagenverordnung','hh-vstaettvo':'Versammlungsstättenverordnung','hh-bevo':'Beherbergungsstättenverordnung','hh-vkvo':'Verkaufsstättenverordnung','hh-wbg':'Wohn- und Betreuungsqualitätsgesetz','hh-dschg':'Denkmalschutzgesetz'},
  NI:{'ni-nbauo':'Niedersächsische[nr]? Bauordnung','ni-dvonbauo':'Durchführungsverordnung zur Niedersächsischen Bauordnung','ni-nbauvorlvo':'Bauvorlagenverordnung','ni-nvstaettvo':'Versammlungsstättenverordnung','ni-nbestaettvo':'Beherbergungsstättenverordnung','ni-nuwg':'Gesetz(?:es)? über unterstützende Wohnformen','ni-nnachbg':'Nachbarrechtsgesetz','ni-dschg':'Denkmalschutzgesetz'},
  RP:{'rp-lbauo':'Landesbauordnung(?: Rheinland-Pfalz)?','rp-bauuntpruefvo':'Landesverordnung über Bauunterlagen und die bautechnische Prüfung','rp-garstellvo':'Garagenverordnung|Garagen- und Stellplatzanlagenverordnung|Landesverordnung über den Bau und Betrieb von Garagen','rp-vstaettvo':'Versammlungsstättenverordnung','rp-vkvo':'Verkaufsstättenverordnung','rp-lwtg':'Landesgesetz(?:es)? über Wohnformen und Teilhabe','rp-lnrg':'Landesnachbarrechtsgesetz|Nachbarrechtsgesetz','rp-dschg':'Denkmalschutzgesetz'},
  TH:{'th-thuerbo':'Thüringer Bauordnung','th-bauvorlvo':'Bauvorlagenverordnung','th-garvo':'Garagenverordnung','th-vkvo':'Verkaufsstättenverordnung','th-wtg':'Wohn- und Teilhabegesetz','th-nrg':'Nachbarrechtsgesetz','th-dschg':'Denkmalschutzgesetz'},
  // Der Landtag führt nur die Hefte, in denen ein Gesetz steht; eine Verordnung (GarVO) erschiene dort nur zufällig.
  MV:{'mv-lbauo':'Landesbauordnung(?: Mecklenburg-Vorpommern)?','mv-wotg':'Wohnformen- und Teilhabegesetz','mv-dschg':'Denkmalschutzgesetz'}
});
/* Bis zu dieser Nummer sind die Blätter von Hand durchgesehen und eingearbeitet; ist ein Gesetz weiter, steht es bei ihm (bis in quellen.mjs). */
export const ANFANG=Object.freeze({BW:{jahr:2026,nr:127,am:'2026-12-23'},BE:{jahr:2026,nr:41,am:'2026-12-23'},HE:{jahr:2026,nr:106,am:'2026-12-22'},HH:{jahr:2026,nr:41,am:'2026-12-22'},NI:{jahr:2026,nr:136,am:'2026-12-22'},RP:{jahr:2026,nr:51,am:'2026-12-23'},TH:{jahr:2026,nr:12,am:'2026-12-23'},MV:{jahr:2026,nr:21,am:'2026-07-21'}});
/* Wo die Blätter liegen: für Leute, und für die erste Zeile eines Landes */
export const QUELLE=Object.freeze({BW:'https://www.landtag-bw.de/',BE:'https://www.berlin.de/sen/justiz/service/gesetze-und-verordnungen/',HE:'https://starweb.hessen.de/',HH:'https://www.luewu.de/gvbl/',NI:'https://www.verkuendung-niedersachsen.de/',RP:'https://verkuendung.rlp.de/de/gesetz-und-verordnungsblatt',TH:'https://parldok.thueringer-landtag.de/ParlDok/',MV:'https://www.dokumentation.landtag-mv.de/parldok/'});
const KURZ={BW:'GBl.',BE:'GVBl. Berlin',HE:'GVBl. Hessen',HH:'HmbGVBl.',NI:'Nds. GVBl.',RP:'GVBl. Rheinland-Pfalz',TH:'GVBl. Thüringen',MV:'GVOBl. M-V'};
export const fundstelle=(land,jahr,nr)=>KURZ[land]+' '+jahr+' Nr. '+nr;
export const spaeter=(a,b)=>a.jahr>b.jahr||a.jahr===b.jahr&&a.nr>b.nr;

// ---------- Was eine Nummer ändert ----------
const s=x=>String(x??'');
/* Der Text ohne die Trennung am Zeilenende */
export const fliess=t=>s(t).replace(/\u00ad\s*/g,'').replace(/([a-zäöüß])[-‐]\s*\n\s*([a-zäöüß])/g,'$1$2').replace(/([A-Za-zÄÖÜäöüß])-\s*\n\s*(?=[A-ZÄÖÜ])/g,'$1-').replace(/\s+/g,' ').trim();
const ENDE='(?![\\wäöüß-])',FREI='(?<![A-Za-zÄÖÜäöüß-])',FORT='[^:„“”»«]';
/* Genannt wird ein Gesetz oft nur: «nach der Landesbauordnung vom …», «Verordnung zur Durchführung der …». */
const NUR_GENANNT='(?<!(?:zur|zum|zu der|zu dem|nach der|nach dem|Durchführung der|Durchführung des|Ausführung der|Ausführung des|auf Grund der|auf Grund des|aufgrund der|aufgrund des) (?:[A-ZÄÖÜ][\\wäöüß-]* ){0,2})';
const ZITAT='(?: (?:für|des|Landes|das|Land|Rheinland-Pfalz|Baden-Württemberg|Berlin|Hessen|Mecklenburg-Vorpommern)){0,4}(?: ?\\([^()]{1,60}\\))?,? (?:in der Fassung|vom \\d{1,2}\\. ?(?:[A-ZÄÖÜ]|\\d))';
/* Fünf Formen: die Überschrift «Änderung der …», «Neuerlass der …»; der Satz «Die … vom … wird wie folgt geändert»; «In § 3 der … vom …, die zuletzt … geändert worden ist, wird …»;
   «tritt die … vom … außer Kraft»; und die Verordnung selbst, neu erlassen: «(Garagenverordnung) Vom …» */
const formen=n=>{const N='(?:'+n+')(?:es|s)?'+ENDE,v=/ zur /.test(n)?FREI:FREI+NUR_GENANNT;return [
  '(?:Änderung|Neufassung|Neuerlass|Aufhebung) (?:der|des|von)(?: [A-ZÄÖÜa-zäöüß.,-]+){0,3}? '+v+N+'(?!(?: Rheinland-Pfalz| Mecklenburg-Vorpommern| für [A-Z][\\wäöüß-]+)? ?(?:vom \\d|\\((?:GVBl|GBl|HmbGVBl|GVOBl|Nds)))',
  v+N+ZITAT+FORT+'{0,600}? (?:wird|werden)(?: wie folgt)? (?:geändert|gefasst|neu gefasst|aufgehoben)',
  '(?:In|Dem|Der|§ \\d+[a-z]?)[^.:]{0,160} (?:der|des|zur) '+v+N+ZITAT+FORT+'{0,500}? geändert worden ist, (?:wird|werden) ',
  v+N+ZITAT+FORT+'{0,300}?außer Kraft',
  '\\((?:[A-ZÄÖÜ][\\wäöüß-]* ){0,2}'+N+'[^()]{0,30}\\) ?\\*?\\)? ?(?:Vom \\d|Auf ?[Gg]rund|INHALT|Inhalt)'].map(x=>new RegExp(x))};
const FORMEN=new Map(Object.entries(NAMEN).map(([l,g])=>[l,Object.entries(g).map(([id,n])=>[id,formen(n)])]));
/* → [{id, stelle}]: welche unserer Gesetze die Nummer ändert, und an welchen Worten das zu sehen ist */
export function betroffen(land,text){
  const t=fliess(text),r=[];
  for(const [id,l] of FORMEN.get(land)||[])for(const x of l){const m=x.exec(t);if(m&&!/jeweils geltenden Fassung/.test(m[0])){r.push({id,stelle:m[0].slice(0,300)});break}}
  return r;
}

// ---------- Tag und Titel ----------
const MONATE=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'],zwei=n=>s(n).padStart(2,'0');
export const tag=t=>{let m=/(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/.exec(s(t));if(m)return m[3]+'-'+zwei(m[2])+'-'+zwei(m[1]);m=new RegExp('(\\d{1,2})\\.\\s*('+MONATE.join('|')+')\\s*(\\d{4})').exec(s(t));return m?m[3]+'-'+zwei(MONATE.indexOf(m[2])+1)+'-'+zwei(m[1]):''};
/* Der Kopf eines Blattes ist manchmal gesperrt gesetzt («1 9. N ov emb e r 2 02 6»): ohne Zwischenräume gelesen */
const tagImKopf=t=>{const k=s(t).slice(0,1500).replace(/\s+/g,''),m=new RegExp('(\\d{1,2})\\.('+MONATE.join('|')+')(\\d{4})Nr\\.').exec(k);return m?tag(m[1]+'. '+m[2]+' '+m[3]):''};
const titelIm=t=>{const m=/Nr\.? ?[\d ]{1,7}\s+((?:Gesetz|Verordnung|Bekanntmachung|Erste|Zweite|Dritte|Vierte|Hessische|Berichtigung|[A-ZÄÖÜ])[^§]{8,420}?)\s+Vom \d{1,2}\./.exec(fliess(s(t).slice(0,4000)));return m?m[1].replace(/^Der Landtag hat das folgende Gesetz beschlossen:\s*/,'').replace(/\*+\)?$/,'').trim().slice(0,600):''};
const ZEICHEN={amp:'&',lt:'<',gt:'>',quot:'"',nbsp:' ',shy:'',auml:'ä',ouml:'ö',uuml:'ü',Auml:'Ä',Ouml:'Ö',Uuml:'Ü',szlig:'ß',ndash:'–',mdash:'—',bdquo:'„',ldquo:'“',rdquo:'”',sect:'§'};
export const klar=h=>s(h).replace(/<br\s*\/?>/gi,'\n').replace(/<[^>]*>/g,' ').replace(/&#x([0-9a-f]+);/gi,(_,x)=>String.fromCodePoint(parseInt(x,16))).replace(/&#(\d+);/g,(_,x)=>String.fromCodePoint(Number(x))).replace(/&([a-zA-Z]+);/g,(m,n)=>ZEICHEN[n]??m);

// ---------- Die Blätter ----------
/* Jede Nummer ein PDF mit fester Adresse. Manche Nummer fehlt im Archiv: Erst wenn luecke Nummern nacheinander fehlen, kommt heute nichts mehr. */
const nummern=(adresse,luecke)=>async(l,heute,h)=>{
  const neu=[];let jahr=l.jahr,nr=l.nr;
  const weiter=async()=>{for(let leer=0;leer<luecke&&neu.length<JE_ABRUF;){await h.warte(PAUSE);const n=nr+leer+1,url=adresse(jahr,n),text=await h.pdf(url);if(text===null){leer++;continue}nr=n;leer=0;neu.push({jahr,nr,am:tagImKopf(text),titel:titelIm(text),url,text})}};
  await weiter();if(!neu.length&&Number(heute.slice(0,4))>jahr){jahr++;nr=0;await weiter()}
  return {neu,fertig:neu.length<JE_ABRUF};
};
/* Eine Liste mit Nummer und Tag; was neuer ist als die letzte, in der Reihenfolge des Erscheinens. Bei einer Liste, die nichts nennt, stimmt etwas nicht. */
const auswahl=(liste,l,wo)=>{if(!liste.length)throw Error('landesblatt_unlesbar: '+wo);const neu=[...new Map(liste.filter(x=>spaeter(x,l)).map(x=>[x.jahr+'/'+x.nr,x])).values()].sort((a,b)=>spaeter(a,b)?1:-1);return {neu:neu.slice(0,JE_ABRUF),fertig:neu.length<=JE_ABRUF}};
const BERLIN=QUELLE.BE,HAMBURG='https://www.luewu.de/wp-json/wp/v2/gvbl?per_page=12&_fields=link,title,content',NIEDERSACHSEN='https://www.verkuendung-niedersachsen.de',PFALZ=QUELLE.RP;
export function ausBerlin(html){return [...s(html).matchAll(/href="([^"]+?\.pdf)[^"]*"[^>]*?Heft Nr\.\s*(\d+)\s+vom\s+(\d{1,2}\.\d{1,2}\.\d{4})/g)].map(m=>({jahr:Number(tag(m[3]).slice(0,4)),nr:Number(m[2]),am:tag(m[3]),titel:'',url:new URL(klar(m[1]),BERLIN).href}))}
export function ausHamburg(json){return (Array.isArray(json)?json:[]).flatMap(x=>{const m=/Nr\.\s*(\d+)\s+vom\s+(\d{1,2}\.\d{1,2}\.\d{4})/.exec(klar(x?.title?.rendered));return m?[{jahr:Number(tag(m[2]).slice(0,4)),nr:Number(m[1]),am:tag(m[2]),titel:'',url:s(x.link),text:klar(x?.content?.rendered)}]:[]})}
/* Das Jahr steht nicht bei jeder Nummer in einem eigenen Feld, immer aber in der Fundstelle. */
export function ausNiedersachsen(json){return (json?.hits?.hits||[]).flatMap(x=>{const f=n=>x.fields?.['metaData.'+n]?.[0],am=s(f('proclamation_date')).slice(0,10),nr=Number(f('proclamation_nr')),jahr=Number(/-\s*(\d{4}),/.exec(s(f('fundstelle')))?.[1]||am.slice(0,4));return nr&&jahr?[{jahr,nr,am,titel:s(f('title')).trim().slice(0,600),url:NIEDERSACHSEN+'/ndsgvbl/'+jahr+'/'+nr}]:[]})}
/* Rheinland-Pfalz: Die Dateien liegen in einem Haus, das Maschinen ausschließt; gelesen wird, was die Liste sagt. */
export function ausPfalz(html){return s(html).split('ckan__result"').slice(1).flatMap(x=>{const t=klar(x).replace(/\s+/g,' '),m=/Jahrgang\s+(\d{4})\s+Nummer\s+(\d+)\s+Verkündungsdatum\s+(\d{2}\.\d{2}\.\d{4})/.exec(t),h=/<h2[^>]*>([\s\S]*?)<\/h2>/.exec(x),u=/href="([^"]+\.pdf[^"]*)"/.exec(x);return m&&h?[{jahr:Number(m[1]),nr:Number(m[2]),am:tag(m[3]),titel:klar(h[1]).replace(/\s+/g,' ').trim().slice(0,600),url:u?klar(u[1]):PFALZ,text:klar(h[1])}]:[]})}
/* Die Parlamentsdokumentation (ParlDok) in Thüringen und Mecklenburg-Vorpommern: ihre Suche, nur die Hefte des Gesetzblatts, das neueste zuerst. Schwerin verlangt mehr
   als eine Minute zwischen zwei Anfragen; dort ein Heft je Abruf. */
export function ausParldok(json,basis){const d=typeof json?.data==='string'?JSON.parse(json.data):json?.data;return (d?.docs||[]).flatMap(x=>{const m=/(\d+)\s*\/\s*(\d{4})\s*$/.exec(s(x.title));return m&&x.id?[{jahr:Number(m[2]),nr:Number(m[1]),am:tag(x.date),titel:'',url:basis+'dokument/'+Number(x.id)}]:[]})}
const parldok=(land,pause,je)=>async(l,_,h)=>{
  const frage={devicekey:'',max:20,withfilter:false,sort:2,topk:3,llm:0,newdocsearch:false,limit:{Length:14},tags:[{type:7,id:'4',label:'Dokumentart: Gesetz- und Verordnungsblatt',ored:true}]},r=auswahl(ausParldok(JSON.parse(await h.text(QUELLE[land]+'Fulltext/Search',{data:JSON.stringify(frage)},true)||'null'),QUELLE[land]),l,land);
  const neu=[];for(const x of r.neu.slice(0,je)){await h.warte(pause);x.text=await h.pdf(x.url)||'';neu.push(x)}return {neu,fertig:r.fertig&&r.neu.length<=je};
};
const mitText=async(r,h,text)=>{for(const x of r.neu){await h.warte(PAUSE);x.text=await text(x)||''}return r};
export const BLAETTER=Object.freeze({
  BW:nummern((j,n)=>'https://www.landtag-bw.de/files/live/sites/LTBW/files/dokumente/gesetzblaetter/'+j+'/GBl'+j+s(n).padStart(3,'0')+'.pdf',8),
  HE:nummern((j,n)=>'https://starweb.hessen.de/cache/GVBL/'+j+'/'+s(n).padStart(5,'0')+'.pdf',5),
  BE:async(l,heute,h)=>{const liste=[];for(let j=l.jahr;j<=Number(heute.slice(0,4));j++){const t=await h.text(BERLIN+j+'/');if(t!==null)liste.push(...ausBerlin(t));await h.warte(PAUSE)}return mitText(auswahl(liste,l,'BE'),h,x=>h.pdf(x.url))},
  HH:async(l,_,h)=>auswahl(ausHamburg(JSON.parse(await h.text(HAMBURG)||'null')),l,'HH'),
  NI:async(l,_,h)=>{const frage={bool:{must:[{match:{'metaData.proclamation_sheet.keyword':{query:'Nds. GVBl.'}}},{range:{'metaData.proclamation_date':{gte:l.am}}}]}};
    return mitText(auswahl(ausNiedersachsen(JSON.parse(await h.text(NIEDERSACHSEN+'/api/search',frage)||'null')),l,'NI'),h,async x=>{const d=JSON.parse(await h.text(NIEDERSACHSEN+'/api/ndsgvbl/'+x.jahr+'/'+x.nr)||'null'),u=d?.mainDocument?.file?.downloadLink;if(!u)return x.titel;await h.warte(PAUSE);return x.titel+'\n'+(await h.pdf(NIEDERSACHSEN+u)||'')})},
  RP:async(l,_,h)=>auswahl(ausPfalz(await h.text(PFALZ)),l,'RP'),
  TH:parldok('TH',4000,JE_ABRUF),
  MV:parldok('MV',75000,1)
});
export const LAENDER=Object.freeze(Object.keys(BLAETTER));

/* Weiterlesen nach der letzten bekannten Nummer eines Landes, höchstens JE_ABRUF. h: {text(adresse, frage?, als Formular?), pdf(adresse)} → Text oder null, wenn es die Adresse nicht
   gibt; warte(ms). → {neu:[{land, jahr, nr, am, titel, url, betrifft}], fertig: Danach kommt heute nichts mehr} */
export async function weiterlesen(land,letzte,heute,h){
  const r=await BLAETTER[land](letzte,heute,h);
  return {fertig:r.fertig,neu:r.neu.map(({text,...x})=>{const b=betroffen(land,text);return {land,...x,am:x.am||heute,titel:(x.titel||b.map(y=>y.stelle).find(y=>/^(?:Änderung|Neufassung|Neuerlass|Aufhebung)/.test(y))||'').slice(0,600),betrifft:b.map(y=>y.id)}})};
}
/* Was an einem Gesetz steht: seine eigenen Ankündigungen (mit Tag) und was seit seiner Fassung verkündet ist. zeilen: office_landesblatt */
export function mitBlatt(v,eigene,zeilen){
  const ab=ANFANG[v.land];if(!ab)return eigene||[];const bis=v.bis?{jahr:Number(v.bis.split('/')[0]),nr:Number(v.bis.split('/')[1])}:ab;
  return [...(eigene||[]).filter(x=>x.ab),...(zeilen||[]).filter(z=>z.land===v.land&&(z.betrifft||[]).includes(v.id)&&spaeter(z,bis)).sort((a,b)=>spaeter(a,b)?-1:1)
    .map(z=>({titel:z.titel||'Änderung',vom:'',am:z.am,fundstelle:fundstelle(z.land,z.jahr,z.nr),url:z.url,da:false}))].slice(0,8);
}
/* Ein Test hält fest, dass jedes dieser Gesetze aus der Ablage kommt und keines fehlt. */
export const WACHT=Object.freeze(VORSCHRIFTEN.filter(v=>BLAETTER[v.land]&&NAMEN[v.land][v.id]).map(v=>v.id));
