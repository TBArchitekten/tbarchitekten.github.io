// TBA Office · Die Gesetzblätter der Länder mitlesen (27.12.2026, Claude). Wo ein Land Maschinen von seinem Portal ausschließt, steht das Gesetz hier so, wie es
// das Office einmal aus dem Gesetzblatt zusammengesetzt hat (Ablage). Ändert es sich, sagt das nur das Gesetzblatt selbst. Zehn Länder geben es für Maschinen
// frei: Das Office liest dort jede Nacht weiter, wo es aufgehört hat, und schreibt an das Gesetz, was verkündet und hier noch nicht eingearbeitet ist.
// Ohne Netz: Wie eine Seite geholt wird, sagt haus in index.ts. Gelesen wird nur, was die robots.txt des Hauses erlaubt.
import {VORSCHRIFTEN} from './quellen.mjs';

export const JE_ABRUF=4,PAUSE=1500;
/* Unsere Gesetze je Land, wie ein Änderungsgesetz sie nennt (in jedem Fall: «der Hessischen Bauordnung», «des Denkmalschutzgesetzes»). */
export const NAMEN=Object.freeze({
  BW:{'bw-lbo':'Landesbauordnung','bw-lbovvo':'LBO-Verfahrensverordnung|Verfahrensverordnung zur Landesbauordnung','bw-gavo':'Garagenverordnung','bw-vstaettvo':'Versammlungsstättenverordnung','bw-vkvo':'Verkaufsstättenverordnung','bw-tpqg':'Teilhabe- und Pflegequalitätsgesetz','bw-nrg':'Nachbarrechtsgesetz|Gesetz(?:es)? über das Nachbarrecht','bw-dschg':'Denkmalschutzgesetz|Gesetz(?:es)? zum Schutz der Kulturdenkmale','bw-feuvo':'Feuerungsverordnung','bw-klimag':'Klimagesetz|Klimaschutz- und Klimawandelanpassungsgesetz','bw-pvpfvo':'Photovoltaik-Pflicht-Verordnung','bw-lkreiwig':'Landes-Kreislaufwirtschaftsgesetz','bw-wg':'Wassergesetz','bw-natschg':'Naturschutzgesetz','bw-zwewg':'Zweckentfremdungsverbotsgesetz'},
  BE:{'be-bauobln':'Bauordnung für Berlin','be-bauvorlv':'Bauvorlagenverordnung','be-betrvo':'Betriebs-Verordnung','be-wtg':'Wohnteilhabegesetz','be-dschg':'Denkmalschutzgesetz','be-nachbg':'Nachbarrechtsgesetz'},
  HE:{'he-hbo':'Hessische[nr]? Bauordnung','he-dschg':'Denkmalschutzgesetz','he-gav':'Garagenverordnung','he-nachbrg':'Nachbarrechtsgesetz','he-hgbp':'Gesetz(?:es)? über Betreuungs- und Pflegeleistungen'},
  HH:{'hh-hbauo':'Hamburgische[nr]? Bauordnung','hh-bauvorlvo':'Bauvorlagenverordnung','hh-garvo':'Garagenverordnung','hh-vstaettvo':'Versammlungsstättenverordnung','hh-bevo':'Beherbergungsstättenverordnung','hh-vkvo':'Verkaufsstättenverordnung','hh-wbg':'Wohn- und Betreuungsqualitätsgesetz','hh-dschg':'Denkmalschutzgesetz'},
  NI:{'ni-nbauo':'Niedersächsische[nr]? Bauordnung','ni-dvonbauo':'Durchführungsverordnung zur Niedersächsischen Bauordnung','ni-nbauvorlvo':'Bauvorlagenverordnung','ni-nvstaettvo':'Versammlungsstättenverordnung','ni-nbestaettvo':'Beherbergungsstättenverordnung','ni-nuwg':'Gesetz(?:es)? über unterstützende Wohnformen','ni-nnachbg':'Nachbarrechtsgesetz','ni-dschg':'Denkmalschutzgesetz'},
  RP:{'rp-lbauo':'Landesbauordnung(?: Rheinland-Pfalz)?','rp-bauuntpruefvo':'Landesverordnung über Bauunterlagen und die bautechnische Prüfung','rp-garstellvo':'Garagenverordnung|Garagen- und Stellplatzanlagenverordnung|Landesverordnung über den Bau und Betrieb von Garagen','rp-vstaettvo':'Versammlungsstättenverordnung','rp-vkvo':'Verkaufsstättenverordnung','rp-lwtg':'Landesgesetz(?:es)? über Wohnformen und Teilhabe','rp-lnrg':'Landesnachbarrechtsgesetz|Nachbarrechtsgesetz','rp-dschg':'Denkmalschutzgesetz'},
  TH:{'th-thuerbo':'Thüringer Bauordnung','th-bauvorlvo':'Bauvorlagenverordnung','th-garvo':'Garagenverordnung','th-vkvo':'Verkaufsstättenverordnung','th-wtg':'Wohn- und Teilhabegesetz','th-nrg':'Nachbarrechtsgesetz','th-dschg':'Denkmalschutzgesetz'},
  SH:{'sh-lbo':'Landesbauordnung','sh-bauvorlvo':'Bauvorlagenverordnung|Landesverordnung über Bauvorlagen','sh-garvo':'Garagenverordnung|Garagen- und Stellplatzverordnung|Landesverordnung über den Bau und Betrieb von Garagen','sh-feuvo':'Feuerungsverordnung','sh-eltbauvo':'(?:Landesv|V)erordnung über den Bau von Betriebsräumen für elektrische Anlagen','sh-vstaettvo':'Versammlungsstättenverordnung','sh-vkvo':'Verkaufsstättenverordnung','sh-bevo':'Beherbergungsstättenverordnung','sh-nachbg':'Nachbarrechtsgesetz','sh-dschg':'Denkmalschutzgesetz','sh-sbstg':'Selbstbestimmungsstärkungsgesetz'},
  SL:{'sl-lbo':'Landesbauordnung','sl-bauvorlvo':'Bauvorlagenverordnung','sl-vstaettvo':'Versammlungsstättenverordnung','sl-hochhvo':'Hochhausverordnung','sl-nachbg':'Nachbarrechtsgesetz','sl-dschg':'Denkmalschutzgesetz'},
  // Der Landtag führt nur die Hefte, in denen ein Gesetz steht; eine Verordnung (GarVO) erschiene dort nur zufällig.
  MV:{'mv-lbauo':'Landesbauordnung(?: Mecklenburg-Vorpommern)?','mv-wotg':'Wohnformen- und Teilhabegesetz','mv-dschg':'Denkmalschutzgesetz'}
});
/* Bis zu dieser Nummer sind die Blätter von Hand durchgesehen und eingearbeitet; ist ein Gesetz weiter, steht es bei ihm (bis in quellen.mjs). */
export const ANFANG=Object.freeze({BW:{jahr:2026,nr:127,am:'2026-12-23'},BE:{jahr:2026,nr:41,am:'2026-12-23'},HE:{jahr:2026,nr:106,am:'2026-12-22'},HH:{jahr:2026,nr:41,am:'2026-12-22'},NI:{jahr:2026,nr:136,am:'2026-12-22'},RP:{jahr:2026,nr:51,am:'2026-12-23'},TH:{jahr:2026,nr:12,am:'2026-12-23'},MV:{jahr:2026,nr:21,am:'2026-07-21'},SH:{jahr:2026,nr:112,am:'2026-12-22'},SL:{jahr:2026,nr:492,am:'2026-12-18'}});
/* Wo die Blätter liegen: für Leute, und für die erste Zeile eines Landes */
export const QUELLE=Object.freeze({BW:'https://www.landtag-bw.de/',BE:'https://www.berlin.de/sen/justiz/service/gesetze-und-verordnungen/',HE:'https://starweb.hessen.de/',HH:'https://www.luewu.de/gvbl/',NI:'https://www.verkuendung-niedersachsen.de/',RP:'https://verkuendung.rlp.de/de/gesetz-und-verordnungsblatt',TH:'https://parldok.thueringer-landtag.de/ParlDok/',MV:'https://www.dokumentation.landtag-mv.de/parldok/',SH:'https://verkuendungsportal.schleswig-holstein.de/home/gvobl',SL:'https://www.amtsblatt.saarland.de/'});
/* Kiel vergibt die Nummern, bevor verkündet wird: 2026/144 erschien vor 2026/112. Dort zählt der Tag. Im Saarland gibt es Hefte mit Buchstaben: «49B» steht als 492. */
export const NACH_TAG=Object.freeze(new Set(['SH'])),MIT_LISTE=Object.freeze(new Set(['SH','SL']));
export const heftNr=(land,nr)=>land==='SL'?Math.floor(nr/10)+' ABCDEFGHI'.charAt(nr%10).trim():String(nr);
const KURZ={BW:'GBl.',BE:'GVBl. Berlin',HE:'GVBl. Hessen',HH:'HmbGVBl.',NI:'Nds. GVBl.',RP:'GVBl. Rheinland-Pfalz',TH:'GVBl. Thüringen',MV:'GVOBl. M-V',SH:'GVOBl. Schl.-H.',SL:'Amtsbl. I'};
export const fundstelle=(land,jahr,nr)=>KURZ[land]+' '+jahr+(land==='SH'?'/':' Nr. ')+heftNr(land,nr);
export const spaeter=(a,b,land='')=>NACH_TAG.has(land)?a.am>b.am:a.jahr>b.jahr||a.jahr===b.jahr&&a.nr>b.nr;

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
/* Ein Heft lesen. h.pdf(adresse, ab) gibt {text, seite, ganz}, so weit, wie die Zeit eines Laufs reicht (oder nur den Text), null, wenn es die Datei nicht gibt. ab: Bis zu dieser Seite
   ist es schon gelesen. Was nicht ganz gelesen ist, bleibt offen; der nächste Lauf liest ab dieser Seite weiter. Niedersachsen nennt die Datei erst auf Nachfrage. */
const NIEDERSACHSEN='https://www.verkuendung-niedersachsen.de',DATEI={NI:async(x,h)=>{const d=JSON.parse(await h.text(NIEDERSACHSEN+'/api/ndsgvbl/'+x.jahr+'/'+x.nr)||'null'),u=d?.mainDocument?.file?.downloadLink;if(u)await h.warte(PAUSE);return u?NIEDERSACHSEN+u:''}};
async function lesen(land,x,h,ab=0){
  const u=DATEI[land]?await DATEI[land](x,h):x.url,r=u?await h.pdf(u,ab):'';if(r===null)return null;const g=typeof r==='string'?{text:r,ganz:true}:r;
  return {...x,text:(x.titel?x.titel+'\n':'')+g.text,...(g.ganz?{}:{offen:true,seite:g.seite||0})};
}
const genug=(neu,h)=>neu.length>0&&!!h.voll?.();
/* Jede Nummer ein PDF mit fester Adresse. Manche Nummer fehlt im Archiv: Erst wenn luecke Nummern nacheinander fehlen, kommt heute nichts mehr. */
const nummern=(adresse,luecke)=>async(l,heute,h)=>{
  const neu=[];let jahr=l.jahr,nr=l.nr;
  const weiter=async()=>{for(let leer=0;leer<luecke&&neu.length<JE_ABRUF&&!genug(neu,h);){await h.warte(PAUSE);const n=nr+leer+1,x=await lesen('',{jahr,nr:n,url:adresse(jahr,n)},h);if(x===null){leer++;continue}nr=n;leer=0;neu.push({...x,am:tagImKopf(x.text),titel:titelIm(x.text)})}};
  await weiter();if(!neu.length&&Number(heute.slice(0,4))>jahr){jahr++;nr=0;await weiter()}
  return {neu,fertig:neu.length<JE_ABRUF&&!genug(neu,h)};
};
/* Eine Liste mit Nummer und Tag; was neuer ist als die letzte, in der Reihenfolge des Erscheinens. Bei einer Liste, die nichts nennt, stimmt etwas nicht. */
const auswahl=(liste,l,wo)=>{if(!liste.length)throw Error('landesblatt_unlesbar: '+wo);const neu=[...new Map(liste.filter(x=>spaeter(x,l)).map(x=>[x.jahr+'/'+x.nr,x])).values()].sort((a,b)=>spaeter(a,b)?1:-1);return {neu:neu.slice(0,JE_ABRUF),fertig:neu.length<=JE_ABRUF}};
/* Zu jeder Nummer einer Liste ihr Text. Was sich nicht holen lässt, bleibt offen und kommt am nächsten Tag wieder dran. */
const mitText=async(land,r,h,{pause=PAUSE,je=JE_ABRUF}={})=>{const neu=[];for(const x of r.neu.slice(0,je)){if(genug(neu,h))break;await h.warte(pause);neu.push(await lesen(land,x,h)||{...x,text:x.titel,offen:true,geprueft_am:new Date().toISOString()})}return {neu,fertig:r.fertig&&neu.length===r.neu.length}};
const BERLIN=QUELLE.BE,HAMBURG='https://www.luewu.de/wp-json/wp/v2/gvbl?per_page=12&_fields=link,title,content',PFALZ=QUELLE.RP;
export function ausBerlin(html){return [...s(html).matchAll(/href="([^"]+?\.pdf)[^"]*"[^>]*?Heft Nr\.\s*(\d+)\s+vom\s+(\d{1,2}\.\d{1,2}\.\d{4})/g)].map(m=>({jahr:Number(tag(m[3]).slice(0,4)),nr:Number(m[2]),am:tag(m[3]),titel:'',url:new URL(klar(m[1]),BERLIN).href}))}
export function ausHamburg(json){return (Array.isArray(json)?json:[]).flatMap(x=>{const m=/Nr\.\s*(\d+)\s+vom\s+(\d{1,2}\.\d{1,2}\.\d{4})/.exec(klar(x?.title?.rendered));return m?[{jahr:Number(tag(m[2]).slice(0,4)),nr:Number(m[1]),am:tag(m[2]),titel:'',url:s(x.link),text:klar(x?.content?.rendered)}]:[]})}
/* Das Jahr steht nicht bei jeder Nummer in einem eigenen Feld, immer aber in der Fundstelle. */
export function ausNiedersachsen(json){return (json?.hits?.hits||[]).flatMap(x=>{const f=n=>x.fields?.['metaData.'+n]?.[0],am=s(f('proclamation_date')).slice(0,10),nr=Number(f('proclamation_nr')),jahr=Number(/-\s*(\d{4}),/.exec(s(f('fundstelle')))?.[1]||am.slice(0,4));return nr&&jahr?[{jahr,nr,am,titel:s(f('title')).trim().slice(0,600),url:NIEDERSACHSEN+'/ndsgvbl/'+jahr+'/'+nr}]:[]})}
/* Rheinland-Pfalz: Die Dateien liegen in einem Haus, das Maschinen ausschließt; gelesen wird, was die Liste sagt. Unter dem Titel nennt sie nach «BS» die Nummern aller Vorschriften, die das
   Gesetz ändert, auch wenn der Titel nur von «weiteren Vorschriften» spricht. Es sind die Nummern der Sammlung des bereinigten Landesrechts. */
const BS=Object.freeze({'213-1':'rp-lbauo','213-1-1':'rp-bauuntpruefvo','213-1-6':'rp-garstellvo','213-1-9':'rp-vstaettvo','213-1-17':'rp-vkvo','217-1':'rp-lwtg','224-2':'rp-dschg','403-1':'rp-lnrg'});
export const ausRegister=t=>{const m=/\bBS (?:Anhang )?(?=[IVX\d])([\s\S]*)/.exec(s(t));return [...new Set((m?m[1].match(/(?<![\d-])\d{3,4}(?:-\d+)+(?![\d-])/g)||[]:[]).map(x=>BS[x]).filter(Boolean))]};
export function ausPfalz(html){return s(html).split('ckan__result"').slice(1).flatMap(x=>{const t=klar(x).replace(/\s+/g,' '),m=/Jahrgang\s+(\d{4})\s+Nummer\s+(\d+)\s+Verkündungsdatum\s+(\d{2}\.\d{2}\.\d{4})/.exec(t),h=/<h2[^>]*>([\s\S]*?)<\/h2>/.exec(x),u=/href="([^"]+\.pdf[^"]*)"/.exec(x);return m&&h?[{jahr:Number(m[1]),nr:Number(m[2]),am:tag(m[3]),titel:klar(h[1]).replace(/\s+/g,' ').trim().slice(0,600),url:u?klar(u[1]):PFALZ,text:klar(h[1]),auch:ausRegister(t.split(' Jahrgang ')[0])}]:[]})}
/* Die Parlamentsdokumentation (ParlDok) in Thüringen und Mecklenburg-Vorpommern: ihre Suche, nur die Hefte des Gesetzblatts, das neueste zuerst. Schwerin verlangt mehr
   als eine Minute zwischen zwei Anfragen; dort ein Heft je Abruf. */
export function ausParldok(json,basis){const d=typeof json?.data==='string'?JSON.parse(json.data):json?.data;return (d?.docs||[]).flatMap(x=>{const m=/(\d+)\s*\/\s*(\d{4})\s*$/.exec(s(x.title));return m&&x.id?[{jahr:Number(m[2]),nr:Number(m[1]),am:tag(x.date),titel:'',url:basis+'dokument/'+Number(x.id)}]:[]})}
const parldok=(land,pause,je)=>async(l,_,h)=>{
  const frage={devicekey:'',max:20,withfilter:false,sort:2,topk:3,llm:0,newdocsearch:false,limit:{Length:14},tags:[{type:7,id:'4',label:'Dokumentart: Gesetz- und Verordnungsblatt',ored:true}]},r=auswahl(ausParldok(JSON.parse(await h.text(QUELLE[land]+'Fulltext/Search',{data:JSON.stringify(frage)},true)||'null'),QUELLE[land]),l,land);
  return mitText(land,r,h,{pause,je});
};
/* Schleswig-Holstein: die zehn neuesten Verkündungen, jede mit eigener Nummer, eigener Seite und eigenem PDF */
export function ausKiel(html){return s(html).split('c-announcement__item"').slice(1).flatMap(x=>{const m=/GVOBl\. Schl\.-H\. (\d{4})\/(\d+) vom (\d{1,2}\. \S+ \d{4})/.exec(klar(x).replace(/\s+/g,' ')),a=/c-announcement__title"[^>]*>\s*<a href="(https:[^"?]+)[^"]*"[^>]*>([\s\S]*?)<\/a>/.exec(x);return m&&a?[{jahr:Number(m[1]),nr:Number(m[2]),am:tag(m[3]),titel:klar(a[2]).replace(/\s+/g,' ').trim().slice(0,600),url:klar(a[1])+'.pdf?__blob=publicationFile&v=1'}]:[]})}
/* Saarland: die acht neuesten Hefte des Teils I auf der Startseite. Die Seiten dahinter schließen Maschinen aus, die Hefte selbst nicht; ihr Name folgt aus Nummer und Jahr. */
const saarHeft=(jahr,nr)=>QUELLE.SL+'jportal/docs/news_anlage/sl/pdf/VerkBl/ABl/ads_'+heftNr('SL',nr)+'-'+jahr+'_teil_I_signed.pdf';
export function ausSaar(html){return [...klar(html).replace(/\s+/g,' ').matchAll(/Ausgabe Nr\. (\d+)([A-I])? vom (\d{1,2}\. \S+ \d{4}) \/ Amtsblatt des Saarlandes Teil I(?![I\w])/g)].map(m=>{const am=tag(m[3]),jahr=Number(am.slice(0,4)),nr=Number(m[1])*10+(m[2]?m[2].charCodeAt(0)-64:0);return {jahr,nr,am,titel:'',url:saarHeft(jahr,nr)}})}
/* Eine Liste der neuesten Hefte: Neu ist, was darauf steht und hier noch nicht. l.zeilen: was das Office von diesem Land kennt. Ein Lauf merkt die neuen nur vor (offen), jeder folgende
   liest eines: Kiel verlangt drei Minuten zwischen zwei Anfragen, und im Saarland füllt ein Heft oft allein die Zeit eines Laufs. */
const TAG=864e5,nachTag=(a,b)=>a.am<b.am?-1:a.am>b.am?1:a.nr-b.nr;
const ausListe=(land,lies)=>async(l,_,h)=>{
  const kennt=new Set((l.zeilen||[]).map(z=>z.jahr+'/'+z.nr)),liste=lies(await h.text(QUELLE[land])||'');if(!liste.length)throw Error('landesblatt_unlesbar: '+land);
  const neu=liste.filter(x=>x.am>ANFANG[land].am&&!kennt.has(x.jahr+'/'+x.nr)).sort(nachTag);return {neu:neu.map(x=>({...x,offen:true,text:x.titel})),fertig:!neu.length};
};
/* Nachsehen, was vor ANFANG erschien (probe, l.ab): Heft für Heft nach der Nummer, mit seinen Buchstaben; manche Woche gibt es nur «49A» und «49B», keine «49». So weit zurück, wie das Amtsblatt sie hergibt. */
const saarNachNummer=async(l,h)=>{
  const neu=[];let ab=l.seite||0;
  for(let n=Math.floor(l.nr/10),leer=0;leer<3&&neu.length<JE_ABRUF&&!genug(neu,h);n++){let gab=false;
    for(let b=0;b<9&&neu.length<JE_ABRUF&&!genug(neu,h);b++){const nr=n*10+b;if(nr<=l.nr)continue;await h.warte(PAUSE);const x=await lesen('SL',{jahr:l.jahr,nr,titel:'',url:saarHeft(l.jahr,nr)},h,ab);if(x===null){if(!b)continue;break}gab=true;ab=0;neu.push({...x,am:tag(/Amtsblatt des Saarlandes Teil I vom (\d{1,2}\. \S+ \d{4})/.exec(fliess(x.text))?.[1]||x.text.slice(0,1500))})}
    leer=gab?0:leer+1}
  return {neu,fertig:neu.length<JE_ABRUF&&!genug(neu,h)};
};
export const BLAETTER=Object.freeze({
  BW:nummern((j,n)=>'https://www.landtag-bw.de/files/live/sites/LTBW/files/dokumente/gesetzblaetter/'+j+'/GBl'+j+s(n).padStart(3,'0')+'.pdf',8),
  HE:nummern((j,n)=>'https://starweb.hessen.de/cache/GVBL/'+j+'/'+s(n).padStart(5,'0')+'.pdf',5),
  BE:async(l,heute,h)=>{const liste=[];for(let j=l.jahr;j<=Number(heute.slice(0,4));j++){const t=await h.text(BERLIN+j+'/');if(t!==null)liste.push(...ausBerlin(t));await h.warte(PAUSE)}return mitText('BE',auswahl(liste,l,'BE'),h)},
  HH:async(l,_,h)=>auswahl(ausHamburg(JSON.parse(await h.text(HAMBURG)||'null')),l,'HH'),
  NI:async(l,_,h)=>{const frage={bool:{must:[{match:{'metaData.proclamation_sheet.keyword':{query:'Nds. GVBl.'}}},{range:{'metaData.proclamation_date':{gte:l.am}}}]}};
    return mitText('NI',auswahl(ausNiedersachsen(JSON.parse(await h.text(NIEDERSACHSEN+'/api/search',frage)||'null')),l,'NI'),h)},
  RP:async(l,_,h)=>auswahl(ausPfalz(await h.text(PFALZ)),l,'RP'),
  TH:parldok('TH',4000,JE_ABRUF),
  MV:parldok('MV',75000,1),
  SH:ausListe('SH',ausKiel),
  SL:(l,heute,h)=>l.ab?saarNachNummer(l,h):ausListe('SL',ausSaar)(l,heute,h)
});
export const LAENDER=Object.freeze(Object.keys(BLAETTER));

/* Weiterlesen nach der letzten bekannten Nummer eines Landes, höchstens JE_ABRUF; bei einer Liste (MIT_LISTE) mit letzte.zeilen, allem, was das Office davon kennt. h: {text(adresse, frage?, als Formular?) → Text oder null, wenn es die Adresse nicht
   gibt; pdf(adresse, ab Seite) (oben, lesen); warte(ms); voll(): Die Zeit dieses Laufs ist verbraucht}. → {neu:[{land, jahr, nr, am, titel, url, betrifft}], fertig: Danach kommt heute nichts mehr} */
export async function weiterlesen(land,letzte,heute,h){
  const r=await BLAETTER[land](letzte,heute,h);
  return {fertig:r.fertig,neu:r.neu.map(({text,auch=[],...x})=>{const b=betroffen(land,text);return {land,...x,am:x.am||heute,titel:(x.titel||b.map(y=>y.stelle).find(y=>/^(?:Änderung|Neufassung|Neuerlass|Aufhebung)/.test(y))||'').slice(0,600),betrifft:[...new Set([...b.map(y=>y.id),...auch])]}})};
}
/* Was an einem Gesetz steht: seine eigenen Ankündigungen (mit Tag) und was seit seiner Fassung verkündet ist. zeilen: office_landesblatt */
export function mitBlatt(v,eigene,zeilen){
  const ab=ANFANG[v.land];if(!ab)return eigene||[];const bis=v.bis?NACH_TAG.has(v.land)?{am:v.bis}:{jahr:Number(v.bis.split('/')[0]),nr:Number(v.bis.split('/')[1])}:ab;
  return [...(eigene||[]).filter(x=>x.ab),...(zeilen||[]).filter(z=>z.land===v.land&&(z.betrifft||[]).includes(v.id)&&spaeter(z,bis,v.land)).sort((a,b)=>spaeter(a,b,v.land)?-1:1)
    .map(z=>({titel:z.titel||'Änderung',vom:'',am:z.am,fundstelle:fundstelle(z.land,z.jahr,z.nr),url:z.url,da:false}))].slice(0,8);
}
// ---------- Die Tabelle office_landesblatt ----------
const RUHE=12*36e5,frage=async(q,wo)=>{const {data,error}=await q;if(error)throw Error('landesblatt_'+wo+': '+error.message);return data||[]},jetzt=(x=0)=>new Date(Date.now()+x).toISOString();
/* Was in den letzten anderthalb Jahren eines unserer Gesetze änderte */
export const landzeilen=sb=>frage(sb.from('office_landesblatt').select('land,jahr,nr,titel,am,betrifft,url').neq('betrifft','{}').gte('am',jetzt(-548*TAG).slice(0,10)).order('am',{ascending:false}).limit(400),'lesen');
/* Die jüngste bekannte Nummer eines Landes. Ihr geprueft_am sagt, wann zuletzt nichts mehr nach ihr kam. Bei einer Liste dazu alles, was von diesem Land in letzter Zeit bekannt ist;
   offen: alle vorgemerkten oder nicht ganz gelesenen Hefte. */
const SPALTEN='land,jahr,nr,am,titel,url,betrifft,offen,seite,geprueft_am';
async function standVon(sb,land,offen){
  const alle=sb.from('office_landesblatt').select(SPALTEN).eq('land',land);
  const zeilen=await frage(MIT_LISTE.has(land)?alle.order('am',{ascending:false}).order('nr',{ascending:false}).limit(80):alle.order('jahr',{ascending:false}).order('nr',{ascending:false}).limit(1),'stand');
  return {...(zeilen[0]||{land,...ANFANG[land],geprueft_am:null}),zeilen,wartet:offen.filter(z=>z.land===land).sort(nachTag)};
}
/* Vorgemerkt und noch nicht versucht: Dieses Land kommt gleich wieder an die Reihe. */
const wann=x=>!x.geprueft_am||x.wartet.some(z=>!z.geprueft_am)?0:Date.parse(x.geprueft_am),faellig=x=>x.wartet.find(z=>!z.geprueft_am||Date.parse(z.geprueft_am)<Date.now()-.8*TAG);
/* Ein vorgemerktes Heft lesen, oder eines ab der Seite, bis zu der es gelesen ist. Was es ändert, sammelt sich an. */
async function eines(land,z,h){
  const x=await lesen(land,{jahr:z.jahr,nr:z.nr,am:z.am,titel:z.titel||'',url:z.url},h,z.seite||0);if(!x)return {neu:[],fertig:false};
  const {text,...rest}=x,b=betroffen(land,text);
  return {neu:[{land,...rest,titel:(z.titel||b.map(y=>y.stelle).find(y=>/^(?:Änderung|Neufassung|Neuerlass|Aufhebung)/.test(y))||'').slice(0,600),betrifft:[...new Set([...(z.betrifft||[]),...b.map(y=>y.id)])],...(x.offen?{geprueft_am:x.seite>(z.seite||0)?null:jetzt()}:{offen:false,seite:0})}],fertig:false};
}
/* Ein Land je Aufruf: das, dessen Blatt am längsten nicht angesehen ist, höchstens zweimal am Tag. → null, wenn heute keines mehr dran ist */
export async function landesblatt(sb,{nur='',heute,haus}){
  const offen=await frage(sb.from('office_landesblatt').select(SPALTEN).eq('offen',true).limit(300),'stand'),stand=await Promise.all(LAENDER.filter(l=>!nur||l===nur).map(l=>standVon(sb,l,offen))),l=stand.filter(x=>nur||wann(x)<Date.now()-RUHE).sort((a,b)=>wann(a)-wann(b))[0];if(!l)return null;
  const tabelle=()=>sb.from('office_landesblatt'),lege=async z=>frage(tabelle().upsert(z,{onConflict:'land,jahr,nr'}),'ablegen'),merke=(wert,x)=>frage(tabelle().update({geprueft_am:wert}).eq('land',l.land).eq('jahr',x.jahr).eq('nr',x.nr),'ablegen'),erste={land:l.land,jahr:l.jahr,nr:l.nr,am:l.am,titel:'',url:QUELLE[l.land],betrifft:[]},spaet=jetzt(40*60e3-RUHE),heft=faellig(l);
  // Reicht die Rechenzeit nicht, bricht der Lauf ab, und danach geschieht hier nichts mehr. Deshalb steht vorher da: dieses Heft erst morgen wieder, dieses Land erst in vierzig Minuten.
  if(heft)await merke(jetzt(),heft);else if(!l.zeilen.length)await lege({...erste,geprueft_am:spaet});else if(!l.offen)await merke(spaet,l);
  try{
    const {neu,fertig}=heft?await eines(l.land,heft,haus):await weiterlesen(l.land,l,heute,haus),ende=neu.at(-1)||heft||l;
    for(const z of neu)await lege(z);
    // Danach kommt heute nichts mehr: Das weiß die jüngste Nummer, auch die, mit der ein Land beginnt.
    if(fertig){const jung=neu.reduce((a,b)=>spaeter(b,a,l.land)?b:a,l);if(!l.zeilen.length&&jung===l)await lege({...erste,geprueft_am:jetzt()});else await merke(jetzt(),jung)}
    const ids=[...new Set(neu.flatMap(b=>b.betrifft))];
    if(ids.length){const da=await landzeilen(sb),koepfe=await frage(sb.from('office_vorschriften').select('id,angekuendigt').in('id',ids),'kopf');for(const k of koepfe)await frage(sb.from('office_vorschriften').update({angekuendigt:mitBlatt(VORSCHRIFTEN.find(v=>v.id===k.id),k.angekuendigt,da)}).eq('id',k.id),'kopf')}
    return {land:l.land,bis:ende.jahr+'/'+ende.nr,gelesen:neu.filter(b=>!b.offen).map(b=>b.jahr+'/'+b.nr),offen:(neu.length?neu:heft?[heft]:[]).filter(b=>b.offen).map(b=>b.jahr+'/'+b.nr+(b.seite?' bis S. '+b.seite:'')),betrifft:ids,fertig};
  }catch(e){
    // Antwortet ein Haus nicht, kommen die anderen trotzdem an die Reihe: Dieses versucht es in vierzig Minuten wieder, ein vorgemerktes Heft am nächsten Tag.
    if(l.zeilen.length&&!l.offen)await merke(spaet,l);await frage(tabelle().update({geprueft_am:spaet}).eq('land',l.land).eq('offen',true).is('geprueft_am',null),'ablegen');
    throw Error(l.land+' '+String(e?.message||e));
  }
}
/* Ein Test hält fest, dass jedes dieser Gesetze aus der Ablage kommt und keines fehlt. */
export const WACHT=Object.freeze(VORSCHRIFTEN.filter(v=>BLAETTER[v.land]&&NAMEN[v.land][v.id]).map(v=>v.id));
