/* TBA Office · Produktbibliothek · ein ganzes Paket aufnehmen (30.12.2026, Claude; Vorschlag von Gari am 30.12.2026 freigegeben).
   Wer im Netz recherchiert, ein Mensch oder ein anderer Assistent, liefert oft zehn Produkte auf einmal: je Produkt das Datenblatt
   und zwei Fotos, dazu eine Tabelle mit Preisen und dem Kontakt der Hersteller. Hier wird daraus je Zeile ein Produkt.
   Rein und ohne DOM (im Browser window.TBA_PRODUKT_PAKET, in Node module.exports):
   - was eine Datei wirklich ist, steht in ihren ersten Bytes, nicht im Namen: Beim automatischen Laden wird aus einem Datenblatt
     leicht eine Fehlerseite, die «.pdf» heißt;
   - die Tabelle darf mit Semikolon, Komma oder Tab getrennt sein, Spalten dürfen fehlen und anders heißen;
   - welche Datei zu welchem Produkt gehört, sagt die Nummer vorn im Namen, sonst der Ordner, sonst der Name des Produkts;
   - die Bibliothek rechnet netto: ein Preis mit Mehrwertsteuer wird umgerechnet, einer ohne Angabe wird gefragt, nie geraten;
   - ein Händler ist nicht der Hersteller: Sein Preis heißt Händlerpreis, und sein Kontakt steht als «Vertrieb in Deutschland» bei der Firma;
   - was im Herstellerkatalog steht, bleibt; ergänzt werden nur leere Felder. */
(function(root,factory){
  const api=factory(typeof module==='object'&&module.exports?require('./produktbibliothek-import.js'):root.TBA_PRODUKT_IMPORT);
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.TBA_PRODUKT_PAKET=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(IMP){
'use strict';

const MAX_PRODUKTE=40,MAX_LESEN=2,MAX_FOTOS=6,MWST=19;
const falten=IMP.falten,s=(t,n)=>String(t??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').replace(/\s+/g,' ').trim().slice(0,n);
// Wer nichts findet, schreibt das oft hin. Ein «nicht gefunden» ist keine Angabe.
const NICHTS=/^(?:[-–—.?/\\]+|n ?a|k ?a|keine?(?: angaben?| preis)?|nicht (?:gefunden|bekannt|angegeben|verfuegbar)|unbekannt|leer|no (?:encontrado|disponible|data)|none|null|sin (?:datos|precio)|not (?:found|available))$/;
const wert=(t,n)=>{const v=s(t,n);return NICHTS.test(falten(v)||v)?'':v};

// ---------- Was eine Datei ist ----------
const PDF='application/pdf',BILD_ENDUNG={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
/** Der Typ nach den ersten Bytes: pdf, Bild, ZIP, Webseite …; '' = unbekannt. */
function typVon(b){
  if(!b||!b.length)return '';
  const kopf=String.fromCharCode(...b.subarray(0,Math.min(b.length,1024)));
  if(kopf.includes('%PDF-'))return PDF;
  if(b[0]===0xff&&b[1]===0xd8&&b[2]===0xff)return 'image/jpeg';
  if(kopf.startsWith('\u0089PNG'))return 'image/png';
  if(kopf.startsWith('RIFF')&&kopf.slice(8,12)==='WEBP')return 'image/webp';
  if(kopf.startsWith('GIF8'))return 'image/gif';
  if(kopf.slice(4,8)==='ftyp'){const m=kopf.slice(8,12);if(/^avi/.test(m))return 'image/avif';if(/^(hei|hev|mif|msf)/.test(m))return 'image/heic'}
  if(kopf.startsWith('PK\u0003\u0004'))return 'application/zip';
  if(/^[\s\u00ef\u00bb\u00bf]*(?:<!--[\s\S]*?-->\s*)?<(?:!doctype html|html|head|body)/i.test(kopf))return 'text/html';
  if(/^[\s\u00ef\u00bb\u00bf]*(?:<\?xml[\s\S]*?\?>\s*)?(?:<!--[\s\S]*?-->\s*)?<svg/i.test(kopf))return 'image/svg+xml';
  return '';
}
const endung=n=>(/\.([a-z0-9]{2,5})$/i.exec(String(n||''))?.[1]||'').toLowerCase();
/**
 * Ob die Bibliothek eine Datei nehmen kann: {typ,umwandeln} oder {grund}. Ein Bild in einem anderen Format (AVIF, GIF, HEIC)
 * wandelt der Browser um, wenn er es öffnen kann.
 */
function brauchbar(name,bytes){
  const typ=typVon(bytes),e=endung(name);
  if(!bytes?.length)return {grund:'Die Datei ist leer.'};
  if(typ===PDF||BILD_ENDUNG[typ])return {typ,umwandeln:false};
  if(/^image\/(avif|gif|heic)$/.test(typ))return {typ,umwandeln:true};
  if(typ==='text/html')return {grund:e==='pdf'?'Das ist kein PDF, sondern eine Webseite. Das Datenblatt wurde nicht geladen.':'Das ist eine Webseite, kein Dokument.'};
  if(e==='pdf')return {grund:'Das PDF ist beschädigt oder unvollständig geladen.'};
  return {grund:'Nur PDF, JPG, PNG oder WebP.'};
}
/** Der Name passt zum Inhalt: ein WebP, das «.jpg» heißt, bekommt seine Endung. */
function nameZum(name,typ){
  const e=typ===PDF?'pdf':BILD_ENDUNG[typ],da=endung(name);
  if(!e||da===e||(e==='jpg'&&da==='jpeg'))return name;
  return String(name).replace(/\.(pdf|jpe?g|png|webp|avif|gif|heic|heif|bin|html?)$/i,'')+'.'+e;
}

// ---------- Tabelle ----------
/** Text einer Tabelle: UTF-8, sonst wie Excel unter Windows schreibt; UTF-16 mit seinem Zeichen am Anfang. */
function textAus(bytes){
  if(typeof bytes==='string')return bytes.replace(/^\ufeff/,'');
  if(bytes[0]===0xff&&bytes[1]===0xfe)return new TextDecoder('utf-16le').decode(bytes).replace(/^\ufeff/,'');
  try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes).replace(/^\ufeff/,'')}catch{return new TextDecoder('windows-1252').decode(bytes)}
}
function mitTrenner(text,t){
  const zeilen=[];let zeile=[],feld='',offen=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(offen){if(c==='"'){if(text[i+1]==='"'){feld+='"';i++}else offen=false}else feld+=c;continue}
    if(c==='"'&&!feld.trim()){offen=true;feld='';continue}
    if(c===t){zeile.push(feld);feld='';continue}
    if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;zeile.push(feld);feld='';if(zeile.some(x=>x.trim()))zeilen.push(zeile);zeile=[];continue}
    feld+=c;
  }
  zeile.push(feld);if(zeile.some(x=>x.trim()))zeilen.push(zeile);
  return zeilen.map(z=>z.map(x=>x.trim()));
}
// Spalten, wie sie heißen dürfen (gefaltet). «gilt» steht vor «preis», damit «Preis gilt für» nicht als Preis zählt.
const SPALTEN=[
  ['nr',/^(?:nr|no|nummer|num|numero|pos|position|lfd nr|id|n)$/],
  ['gilt',/^(?:preis )?(?:gilt fuer|groesse|variante|ausfuehrung|gueltig fuer)(?: .*)?$|^preis (?:gilt|groesse|fuer)/],
  ['stand',/^(?:preis ?)?(?:stand|datum|fecha|date|gueltig ab)$/],
  ['quelle',/^(?:preis ?)?(?:quelle|quellen|fuente|source)(?: .*)?$/],
  ['einheit',/^(?:preis ?)?(?:einheit|unidad|unit)$/],
  ['preis',/^(?:listen ?)?(?:preis|precio|price|listenpreis|bruttopreis|nettopreis)(?: .*)?$/],
  ['seite',/^(?:produkt ?(?:seite|link|url)|link(?: zum produkt)?|url|enlace|offizielle seite|herstellerseite|webseite des produkts)$/],
  ['name',/^(?:name|produkt|produktname|modell|bezeichnung|nombre|producto|product|product name)$/],
  ['hersteller',/^(?:hersteller|marke|firma|fabricante|manufacturer|brand|hersteller firma)$/],
  ['kategorie',/^(?:kategorie|art|typ|produktart|categoria|category|type)$/],
  ['kontakt',/^(?:kontakt|kontakt deutschland|ansprechpartner(?: deutschland)?|vertrieb|vertrieb deutschland|haendler|contacto|contact)$/],
  ['adresse',/^(?:adresse|anschrift|direccion|address)$/],
  ['telefon',/^(?:telefon|tel|telefonnummer|telefono|phone)$/],
  ['email',/^(?:e ?mail|mail|e mail adresse|correo|correo electronico)$/],
  ['website',/^(?:website|webseite|homepage|web|internet|pagina web)$/],
  ['hinweis',/^(?:hinweis|hinweise|bemerkung|bemerkungen|notiz|notizen|nota|notas|note|notes|anmerkung|kommentar)$/]];
function spalten(kopf){
  const raus={};
  kopf.forEach((t,i)=>{const f=falten(t);if(!f)return;const s=SPALTEN.find(([k,re])=>raus[k]===undefined&&re.test(f));if(s)raus[s[0]]=i});
  return raus;
}
// «Rohr 7 (Warmwasser)», «Marke (Gruppe Süd)»: Der Name steht vor der Klammer. Was darin steht, hilft beim Lesen des Datenblatts.
function ohneKlammer(t){const m=/^(.*?\S)\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)\s*$/.exec(t);return m&&falten(m[1]).length>1?[m[1],m[2].trim()]:[t,'']}
// Zu sehen war das Produkt, gefunden nur seine Marke: Die Zeile sagt, was noch zu suchen ist. Ihr Name ist kein Name.
const GESUCHT='Modell nicht gefunden',sucht=t=>/(?:modell|model|modelo) (?:nicht gefunden|nicht bekannt|unbekannt|not found|unknown|no encontrado|desconocido)/.test(falten(t));
const zahlVorn=t=>{const m=/(\d{1,3})/.exec(String(t??''));return m?Number(m[1]):null};
/**
 * Die Produkte einer Tabelle, oder null, wenn es keine Produkttabelle ist (ohne eine Spalte für den Namen).
 * @param {string} text @returns {null|Array<Record<string,any>>}
 */
function tabelle(text){
  const t=textAus(text);let best=null;
  for(const trenner of [';','\t',',','|']){
    const zeilen=mitTrenner(t,trenner);
    for(let i=0;i<Math.min(zeilen.length,8);i++){
      const sp=spalten(zeilen[i]),n=Object.keys(sp).length;
      if(sp.name!==undefined&&n>=2&&(!best||n>best.n))best={n,sp,kopf:zeilen[i].length,ueberPreis:zeilen[i][sp.preis]||'',zeilen:zeilen.slice(i+1)};
    }
  }
  if(!best)return null;
  const {sp,kopf}=best,raus=[],spalteMwst=preisAus('1 '+best.ueberPreis)?.mwst||'';
  for(const z0 of best.zeilen){
    // Steht im letzten Feld der Trenner im Text, gehören die Reste dazu.
    const z=z0.length>kopf?[...z0.slice(0,kopf-1),z0.slice(kopf-1).join('; ')]:z0;
    if(z.every(x=>/^[-:|\s]*$/.test(x)))continue;
    const f=k=>sp[k]===undefined?'':z[sp[k]];
    const [name,zusatz]=sucht(f('name'))?['','']:ohneKlammer(wert(f('name'),200)),[hersteller]=ohneKlammer(wert(f('hersteller'),160));
    if(!name&&!hersteller)continue;
    const hinweis=wert(f('hinweis'),2000),preis=preisAus(f('preis'));if(preis&&preis.mwst==='')preis.mwst=spalteMwst;
    raus.push({nr:zahlVorn(f('nr')),name,zusatz,hersteller,kategorie:wert(f('kategorie'),80),seite:adresse(f('seite')),
      preis,einheit:einheitAus(f('einheit'))||einheitAus(/(?:\/|pro |je )\s*([\p{L}²³0-9]+)/u.exec(f('preis'))?.[1]),gilt:wert(f('gilt'),160),stand:standAus(f('stand')),
      quelle:adresse(f('quelle'))||wert(f('quelle'),300),
      kontakt:{ansprechpartner:wert(f('kontakt'),600),adresse:wert(f('adresse'),300),telefon:/\d[\d\s/()-]{4,}/.test(f('telefon'))?wert(f('telefon'),300):'',
        email:(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.exec(f('email'))||[''])[0],website:adresse(f('website')).slice(0,300)},
      uvp:/\buvp\b|unverbindlich|\brrp\b/i.test(f('preis')+' '+f('gilt')),hinweis,gesucht:sucht(f('name')+' '+hinweis),unsicher:/unsicher|angenommen|nicht sicher|vermutlich|wahrscheinlich|moeglicherweise|uncertain|unsure|probable|no seguro|inseguro/.test(falten(hinweis))});
    if(raus.length>=MAX_PRODUKTE)break;
  }
  if(!raus.length)return null;
  // Fehlt eine Nummer oder steht sie doppelt, zählt die Reihenfolge.
  const nrn=raus.map(x=>x.nr),eindeutig=nrn.every(Boolean)&&new Set(nrn).size===nrn.length;
  if(!eindeutig)raus.forEach((x,i)=>{x.nr=i+1});
  return raus;
}
/** Eine https-Adresse aus einem Feld: auch aus «[Text](https://…)», mit http oder nur «www.firma.de/…». */
function adresse(t){
  const roh=String(t??'').trim();
  let a=/https?:\/\/[^\s<>"'\]]+/i.exec(roh)?.[0]||/(?:^|\s)((?:www\.)[^\s<>"'\]]+)/i.exec(roh)?.[1]||
    (/^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}(?:\/\S*)?$/i.test(roh)?roh:'');
  if(!a)return '';
  a=a.replace(/[).,;:!]+$/,'');
  if(!/^https?:/i.test(a))a='https://'+a;
  try{const u=new URL(a);if(!/\./.test(u.hostname)||u.username||u.password)return '';u.protocol='https:';return u.href.length<=600?u.href:u.origin+u.pathname.slice(0,300)}catch{return ''}
}
// ---------- Hersteller oder Händler ----------
const ZWEITE=new Set(['co','com','org','net','gv','ac','or']),POST=new Set(['gmail','googlemail','gmx','web','outlook','hotmail','icloud','yahoo','tonline','aol','mail']);
/** Wem eine Adresse gehört: aus «https://shop.firma.co.uk/…» und «info@firma.co.uk» wird {domain:'firma.co.uk',kern:'firma'}. */
function domainVon(t){
  const l=String(t||'').trim().toLowerCase().replace(/^.*@/,'').replace(/^https?:\/\//,'').replace(/[/?#:].*$/,'').split('.').filter(Boolean);
  if(l.length<2)return null;
  const d=l.slice(l.length>2&&l[l.length-1].length===2&&ZWEITE.has(l[l.length-2])?-3:-2);
  return {domain:d.join('.'),kern:d[0].replace(/[^a-z0-9]/g,'')};
}
/** Ob eine Domain nach der Firma heißt: «zehnder-systems.de» nach «Zehnder», «badladen.de» nicht. */
function heisstNach(d,firma){const w=IMP.woerter(firma)[0]||falten(firma).replace(/ /g,'');return !!d&&w.length>1&&(d.kern.includes(w)||(d.kern.length>3&&w.includes(d.kern)))}
/** Ob eine Adresse vom Hersteller selbst kommt: Sie heißt nach ihm, oder es ist die Domain seiner Produktseite. geteilt: Domains mehrerer Marken. */
function vomHersteller(adr,z,geteilt=new Set()){
  const d=domainVon(adr),s=domainVon(z.seite);
  return heisstNach(d,z.hersteller)||!!d&&!!s&&!geteilt.has(d.domain)&&(d.domain===s.domain||d.kern===s.kern);
}
const FIRMA=/\b(?:gmbh|ag|kg|ohg|gbr|ug|e\.? ?k\.?|ltd|inc|llc|s\.? ?r\.? ?l|s\.? ?p\.? ?a|sp\. ?z|b\.? ?v|shop|handel|studio)\b/i;
/** Ob der Kontakt einer Zeile der Hersteller ist. Ein Händler steht mit eigener Domain oder eigener Firma da; ein bloßer Name ist sein Ansprechpartner. */
function kontaktIstHersteller(z,geteilt){
  const k=z.kontakt,wege=[k.website,k.email].filter(x=>{const d=domainVon(x);return d&&!POST.has(d.kern)});
  if(IMP.gleicheFirma(k.ansprechpartner,z.hersteller)||wege.some(x=>vomHersteller(x,z,geteilt)))return true;
  return !wege.length&&!FIRMA.test(k.ansprechpartner);
}
const EINHEIT=[['m²',/^(?:m2|qm|quadratmeter|sqm)$/],['m³',/^(?:m3|cbm|kubikmeter)$/],['St',/^(?:st|stk|stck|stueck|stuck|piece|pieces|pcs|pc|pza|pieza|unidad|set|garnitur|paar|einheit)$/],
  ['m',/^(?:m|lfm|lfdm|lfd m|meter|laufmeter|laufender meter)$/],['psch',/^(?:psch|pauschal|pauschale)$/],['kg',/^(?:kg|kilo|kilogramm)$/],['t',/^(?:t|tonne|tonnen)$/],['h',/^(?:h|std|stunde|stunden)$/]];
function einheitAus(t){const f=falten(String(t??'').replace(/^(?:€|eur|euro)?\s*(?:\/|pro|je|por)\s*/i,''));return EINHEIT.find(([,re])=>re.test(f))?.[0]||''}
const MONATE=[/^jan|^ene/,/^feb/,/^mar|^mrz|^mae/,/^apr|^abr/,/^mai|^may/,/^jun/,/^jul/,/^aug|^ago/,/^sep/,/^okt|^oct/,/^nov/,/^dez|^dec|^dic/];
/** Der Stand eines Preises als Datum; «2026» ist der 1. Januar, «12/2026» der 1. Dezember. */
function standAus(t){
  const v=String(t??'').trim(),raus=(j,m,d)=>j>=1990&&j<=2100&&m>=1&&m<=12&&d>=1&&d<=31?`${j}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`:null;
  const m=(re,f)=>{const x=re.exec(v);return x?f(x):null},monat=t=>{const w=falten(t),n=MONATE.findIndex(re=>re.test(w));return n<0?0:n+1};
  return m(/(\d{4})-(\d{1,2})-(\d{1,2})/,x=>raus(+x[1],+x[2],+x[3]))||m(/(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4})/,x=>raus(+x[3],+x[2],+x[1]))||
    m(/(\d{4})[-/.](\d{1,2})(?!\d)/,x=>raus(+x[1],+x[2],1))||m(/(?:^|\D)(\d{1,2})[-/.](\d{4})/,x=>raus(+x[2],+x[1],1))||
    m(/([\p{L}]{3,})\.?\s+(?:de\s+)?(\d{4})/u,x=>raus(+x[2],monat(x[1]),1))||m(/(?:^|\D)(20\d{2})(?!\d)/,x=>raus(+x[1],1,1));
}
function dezimal(z){
  let v=String(z).replace(/[\s'’]/g,'');
  const gruppen=t=>{const l=v.split(t);return l.length>1&&l[0].length<=3&&l[0]!=='0'&&l.slice(1).every(x=>x.length===3)};
  if(v.includes('.')&&v.includes(','))v=v.lastIndexOf('.')>v.lastIndexOf(',')?v.replace(/,/g,''):v.replace(/\./g,'').replace(',','.');
  else if(v.includes(','))v=gruppen(',')?v.replace(/,/g,''):v.replace(',','.');
  else if(v.includes('.')&&gruppen('.'))v=v.replace(/\./g,'');
  const n=Number(v);return Number.isFinite(n)?n:null;
}
const ZAHL="\\d{1,3}(?:[ '’\\u00a0\\u202f]\\d{3})+(?:[.,]\\d{1,2})?|\\d[\\d.,]*\\d|\\d";
/**
 * Ein Preis, wie ihn jemand hinschreibt: «1.045,00 € netto», «ab 890 EUR», «1045.00 brutto (inkl. 19 % MwSt.)», «890–1.200 €».
 * mwst: 'netto', 'brutto' oder '' (steht nicht da). Eine andere Währung ist kein Preis für die Bibliothek.
 */
const STEUER='(?:\\d+(?:[.,]\\d+)?\\s*%|mwst|mehrwertst|ust\\b|umsatzst|steuer|vat\\b|tax|iva\\b)',DAZWISCHEN='\\.?\\s*(?:(?:der|die|von|gesetzl\\S*|geltend\\S*|jeweil\\S*|the)\\s+){0,3}';
const OHNE_STEUER=new RegExp('(?:zzgl|zuz(?:ü|ue)gl\\S*|exkl\\S*|excl\\S*|\\bex|ohne|plus|\\+|\\bsin|before)'+DAZWISCHEN+STEUER,'i');
const MIT_STEUER=new RegExp('(?:inkl\\S*|incl\\S*|einschl\\S*|mit|\\bcon|with)'+DAZWISCHEN+STEUER+'|'+STEUER+'\\s*(?:included|incl|inkl|incluido|enthalten)','i');
function preisAus(t){
  const roh=String(t??'').trim();if(!roh)return null;
  const waehrung=/(CHF|SFr|USD|GBP|SEK|DKK|NOK|PLN|£|\$)/i.exec(roh)?.[1];
  if(waehrung&&!/€|eur/i.test(roh))return {fremd:waehrung.toUpperCase()};
  // Der Satz der Mehrwertsteuer ist kein Preis.
  let text=roh.replace(/\d+(?:[.,]\d+)?\s*%/g,' ');
  // Das Wort selbst entscheidet. Sonst zählt «zzgl.» oder «inkl.» nur mit der Steuer dahinter: «zzgl. Versand» sagt darüber nichts.
  const wortNetto=/netto|\bnet\b/i.test(roh),wortBrutto=/brutto|\bgross\b/i.test(roh),ohneWort=!wortNetto&&!wortBrutto;
  const netto=wortNetto||ohneWort&&OHNE_STEUER.test(roh),brutto=wortBrutto||ohneWort&&MIT_STEUER.test(roh);
  if(netto&&brutto){const m=new RegExp('netto\\D{0,12}('+ZAHL+')|('+ZAHL+')\\D{0,12}netto','i').exec(text);if(m)text=m[1]||m[2]}
  const zahlen=[...text.matchAll(new RegExp(ZAHL,'g'))].map(m=>dezimal(m[0])).filter(n=>n!==null&&n>0&&n<1e9);
  if(!zahlen.length)return null;
  const spanne=/\d\s*(?:€|eur|euro)?\s*(?:-|–|—|bis)\s*(?:€|eur|euro)?\s*\d/i.test(text)&&zahlen[1]>zahlen[0];
  return {betrag:zahlen[0],bis:spanne?zahlen[1]:null,ab:/(?:^|\s)(?:ab|desde|from)\s/i.test(text),mwst:netto?'netto':brutto?'brutto':''};
}
/** Netto auf den Cent; die Bibliothek führt nur Nettopreise. */
const nettoVon=(betrag,mwst)=>mwst==='brutto'?Math.round(Number(betrag)/(1+MWST/100)*100)/100:Math.round(Number(betrag)*100)/100;

// ---------- Welche Datei zu welchem Produkt gehört ----------
const nummerIn=t=>{const m=/^\s*(?:nr|no|produkt|pos)?[\s._#-]*0*(\d{1,3})(?=$|[\s._–-]|(?=[a-z]))/i.exec(String(t||''));return m?Number(m[1]):null};
const ARTEN=[['preisliste',/preis ?liste|preise|price ?list|\bpreis\b/],['leistungserklaerung',/leistungserklaerung|\bdop\b|declaration of performance/],['epd',/\bepd\b|umweltdeklaration|umweltprodukt/],
  ['sicherheitsdatenblatt',/sicherheitsdatenblatt|\bsds\b|safety data/],['pflegeanleitung',/pflege|reinigung|\bcare\b|cleaning/],['verlegeanleitung',/montage|einbau|verlege|install|mounting/],
  ['zertifikat',/zertifi|certifi/]];
/** Welche Art Dokument der Dateiname nennt; ohne Hinweis ist ein PDF im Paket das Datenblatt. */
function dokumentArt(name){const f=falten(String(name||'').replace(/\.[a-z0-9]+$/i,'').replace(/([a-zäöü])([A-ZÄÖÜ][a-zäöü])/g,'$1 $2').replace(/_/g,' '));return ARTEN.find(([,re])=>re.test(f))?.[0]||'datenblatt'}
// «01_Post.jpg»: das Bild aus dem Beitrag, in dem jemand das Produkt gesehen hat. Es zeigt, welches gemeint ist; das Foto des Produkts kommt vom Hersteller.
const BEITRAG=/(?:^| )(?:post|reel|beitrag|insta(?:gram)?|pinterest|screenshot|bildschirmfoto|captura)(?: |\d|$)/;
const istBeitrag=name=>BEITRAG.test(falten(String(name||'').replace(/\.[a-z0-9]+$/i,'').replace(/_/g,' ')));
/**
 * Ordnet jede Datei einem Produkt zu. Ohne Tabelle sind die Nummern der Dateien die Produkte (der Name kommt dann aus dem Datenblatt).
 * @param {Array<{name:string,ordner?:string}>} dateien @param {null|Array<{nr:number,name:string,hersteller:string}>} zeilen
 */
function zuordnen(dateien,zeilen){
  let liste=zeilen;
  if(!liste){
    const nrn=[...new Set(dateien.map(d=>nummerVon(d,null)).filter(Boolean))].sort((a,b)=>a-b);
    // Zwei Nummern und fast alle Dateien nummeriert: ein Paket ohne Tabelle. Sonst sind es einzelne Unterlagen.
    if(nrn.length<2||nrn.length>MAX_PRODUKTE||dateien.filter(d=>nummerVon(d,null)).length<dateien.length*0.8)return null;
    liste=nrn.map(nr=>leereZeile(nr));
  }
  const da=new Map(liste.map(z=>[z.nr,z])),zu=dateien.map(d=>{
    const nr=nummerVon(d,da);if(nr)return nr;
    const text=' '+falten([d.ordner,d.name].filter(Boolean).join(' ').replace(/[_/]/g,' '))+' ';
    const treffer=liste.map(z=>{const w=IMP.woerter(z.name).filter(x=>!IMP.woerter(z.hersteller).includes(x));const n=w.filter(x=>text.includes(' '+x)).length;
      return {nr:z.nr,p:w.length?n/w.length:0}}).filter(x=>x.p>0.5).sort((a,b)=>b.p-a.p);
    return treffer.length&&(treffer.length===1||treffer[0].p>treffer[1].p)?treffer[0].nr:null;
  });
  return {zeilen:liste,zu};
}
function nummerVon(d,da){
  for(const t of [d.name,...String(d.ordner||'').split('/').reverse()]){const n=nummerIn(t);if(n&&(!da||da.has(n)))return n}
  return null;
}
const leereZeile=nr=>({nr,name:'',zusatz:'',hersteller:'',kategorie:'',seite:'',preis:null,einheit:'',gilt:'',stand:null,quelle:'',
  kontakt:{ansprechpartner:'',adresse:'',telefon:'',email:'',website:''},uvp:false,hinweis:'',unsicher:false});

// ---------- Gelesen: das richtige Produkt aus dem Datenblatt ----------
/** Welche Seiten eines langen PDFs die KI bekommt: die ersten zwei, und die, die das Produkt nennen, mit ihren Nachbarn. */
function seitenWahl(texte,zeile,max=24){
  if((texte||[]).length<=8)return (texte||[]).slice();
  const genannt=IMP.erwaehnungsSeiten(texte,{name:zeile.name,hersteller:zeile.hersteller},max),will=new Set([1,2]);
  for(const s of genannt)for(const n of [s,s+1,s-1])if(n>=1&&will.size<max)will.add(n);
  if(!genannt.length)return texte.slice(0,max);
  return texte.filter(x=>will.has(x.seite));
}
/**
 * Das Produkt der Zeile unter denen, die die KI in der Unterlage gefunden hat: {produkt,passt}. Beschreibt sie nur ein anderes,
 * kommt dieses mit passt=false: Die Karte sagt es, und das PDF bleibt draußen.
 */
function waehle(ergebnis,zeile){
  const liste=ergebnis?.produkte||[];if(!liste.length)return null;
  if(!zeile.name)return {produkt:liste[0],passt:true};
  // «Relief & Relief Falte»: Es genügt, wenn das Datenblatt eines von beiden beschreibt.
  const namen=[zeile.name,...zeile.name.split(/\s+(?:&|\/|\||und|oder|or)\s+/i)].filter((n,i,a)=>falten(n)&&a.indexOf(n)===i),marke=IMP.woerter(zeile.hersteller);
  const bewertet=liste.map(p=>{
    const text=' '+falten([p.name,p.serie,p.beschreibung].join(' '))+' ',firma=!zeile.hersteller||!p.hersteller||IMP.gleicheFirma(zeile.hersteller,p.hersteller);
    const punkte=namen.map(name=>{
      const w=IMP.woerter(name).filter(x=>!marke.includes(x));
      // «Serie T» hat kein einziges langes Wort und meint doch genau ein Produkt: Der ganze Name zählt auch.
      const alle=w.length?w.every(x=>text.includes(' '+x)):(' '+falten([p.name,p.serie].join(' '))+' ').includes(' '+falten(name)+' ');
      return Math.max(w.length?IMP.aehnlichkeit({name,hersteller:zeile.hersteller,serie:''},{name:p.name,hersteller:p.hersteller,serie:p.serie}):0,alle?(firma?0.8:0.5):0);
    });
    return {p,punkte:Math.max(...punkte)};
  }).sort((a,b)=>b.punkte-a.punkte);
  return {produkt:bewertet[0].p,passt:bewertet[0].punkte>=0.45};
}
/** Preis der Tabelle als Zeile der Karte. Ohne Angabe «netto» oder «brutto» ist er noch nicht angehakt. */
function preisZeile(z,kategorie){
  const p=z.preis;if(!p||p.fremd)return null;
  const haendler=/^https:/.test(z.quelle)&&!vomHersteller(z.quelle,z);
  const flaeche=['bodenbelag','wandbelag','decke','fassade'].includes(kategorie);
  return {art:'listenpreis_material',betrag:p.betrag,mwst:p.mwst,einheit:z.einheit||(flaeche?'m²':'St'),einheitAngenommen:!z.einheit,stand:z.stand,seite:null,datei:null,quelle:z.quelle||z.seite||'',haendler,
    bezug:s([haendler?z.uvp?'UVP beim Händler':'Händlerpreis':'',z.gilt,p.bis?'bis '+String(p.bis).replace('.',',')+' € je nach Ausführung':p.ab?'günstigste Ausführung':''].filter(Boolean).join('; '),300)};
}
/**
 * Aus einer Zeile der Tabelle und dem, was in ihren PDFs steht, wird eine Karte wie bei einzelnen Unterlagen: Jede Angabe behält
 * Datei und Seite. gelesen[i] gehört zu dateien[i]; eigene sind die Nummern der Dateien dieses Produkts.
 */
function karte(z,gelesen,eigene,{fotos=[]}={}){
  const quellen=[],fremde=[];let anderes='';
  for(const i of eigene){
    const r=gelesen[i]?.ergebnis;if(!r)continue;
    const w=waehle(r,z);if(!w)continue;
    if(w.passt){quellen.push({i,produkt:w.produkt,art:r.dokument_art});continue}
    fremde.push(i);if(!anderes)anderes=[w.produkt.name,w.produkt.hersteller].filter(Boolean).join(', ');
  }
  // Nur, was zum Produkt passt, geht in die Karte: je Datei höchstens ein Produkt.
  const nur=gelesen.map((g,i)=>{const q=quellen.find(x=>x.i===i);return q?{name:g.name,ergebnis:{...g.ergebnis,produkte:[q.produkt]}}:null});
  const basis=quellen.length?IMP.karte({quellen:quellen.map(q=>'D'+(q.i+1)+'P1'),dateien:[],name:z.name,hersteller:z.hersteller},nur):
    {quellen:[],vorhanden_id:null,grund:'',name:z.name,hersteller:z.hersteller,serie:'',kategorie:'',familie:'',beschreibung:'',farbe:'',merkmale:[],preise:[],fehlend:[],dateien:[],bildSeiten:{}};
  const preis=preisZeile(z,basis.kategorie);
  // Steht derselbe Preis im PDF, gilt er dort: mit Datei und Seite.
  const doppelt=preis&&basis.preise.some(x=>Math.abs(Number(x.betrag)-nettoVon(preis.betrag,preis.mwst))<0.005);
  const preise=preis&&!doppelt?[preis,...basis.preise]:basis.preise;
  return {...basis,preise,fehlend:basis.fehlend.filter(f=>falten(f)!=='preis'||!preise.length),dateien:[...new Set([...basis.dateien,...eigene])].sort((a,b)=>a-b),
    paket:{nr:z.nr,name:z.zusatz?z.name+' ('+z.zusatz+')':'',seite:z.seite,hinweis:z.hinweis,unsicher:z.unsicher,gesucht:!!z.gesucht,anderes:quellen.length?'':anderes,fremde,gelesen:quellen.length>0,pdf:eigene.length,fotos:fotos.length,fremd:z.preis?.fremd||'',kategorie:z.kategorie}};
}
// Im Post war nur die Marke zu sehen, das Modell hat jemand dazu ausgesucht: Das ist etwas anderes als ein schlecht erkanntes Produkt.
const GEWAEHLT=/(?:nur|only|solo) (?:die |the |la )?(?:marke|brand|marca)|(?:kein|ohne|no|sin) (?:exaktes |genaues |exact )?(?:modell|model)\b|angenommen|repraesentativ|flaggschiff/,ANGENOMMEN='Modell nur angenommen',angenommen=p=>GEWAEHLT.test(falten(p.hinweis));
/** Was an einer Karte auffällt: [['att'|'mute', Text] …]. */
function offen(k){
  const p=k.paket,l=[];if(p.gesucht&&!p.gelesen)return [['att',GESUCHT]];
  if(p.unsicher)l.push(['att',angenommen(p)?ANGENOMMEN:'Produkt unsicher']);
  if(p.anderes)l.push(['att','Das PDF beschreibt «'+p.anderes+'»']);else if(!p.gelesen)l.push(['att',p.pdf?'Datenblatt nicht gelesen':'ohne Datenblatt']);
  if(p.fremd)l.push(['mute','Preis nur in '+p.fremd]);else if(!k.preise.length)l.push(['mute','ohne Preis']);else if(k.preise.every(x=>x.haendler))l.push(['mute','Händlerpreis']);
  if(!p.fotos)l.push(['mute',k.foto>=0?'Foto aus dem PDF':'ohne Foto']);
  return l;
}

// ---------- Hersteller ----------
const KONTAKT=[['ansprechpartner','Kontakt'],['adresse','Adresse'],['telefon','Telefon'],['email','E-Mail'],['website','Website']];
const gleich=(a,b,feld)=>feld==='telefon'?String(a).replace(/\D/g,'').slice(-7)===String(b).replace(/\D/g,'').slice(-7):
  feld==='website'?String(a).replace(/^https?:\/\/(www\.)?/,'').replace(/\/.*$/,'')===String(b).replace(/^https?:\/\/(www\.)?/,'').replace(/\/.*$/,''):falten(a)===falten(b);
const gleicheMarke=(a,b)=>IMP.gleicheFirma(a,b)||falten(a)===falten(b);
/** Domains, die im Paket bei mehreren Marken stehen: Sie gehören einem Händler oder einem Konzern, nicht der einzelnen Marke. */
function geteilteDomains(zeilen){
  const bei=new Map();
  for(const z of zeilen)if(z.hersteller)for(const a of [z.seite,z.kontakt.website,z.kontakt.email]){
    const d=domainVon(a)?.domain;if(!d)continue;const l=bei.get(d)||[];if(!l.some(x=>gleicheMarke(x,z.hersteller)))l.push(z.hersteller);bei.set(d,l)}
  return new Set([...bei].filter(([,l])=>l.length>1).map(([d])=>d));
}
const startseite=a=>{try{return new URL(a).origin}catch{return ''}},ohneLand=t=>t.replace(/,?\s*(?:deutschland|germany|alemania)\s*$/i,'');
/**
 * Was von einer Zeile bei der Firma steht. Der Kontakt des Herstellers füllt die Felder der Firma. Der eines Händlers steht im Ganzen beim
 * Ansprechpartner: Adresse und Website der Firma sind die des Herstellers, nie die eines Ladens.
 */
function kontaktFelder(z,geteilt){
  const k=z.kontakt,d=domainVon(z.seite),seite=d&&(heisstNach(d,z.hersteller)||!geteilt.has(d.domain))?startseite(z.seite):'';
  if(!KONTAKT.some(([f])=>k[f]))return {website:seite};
  if(kontaktIstHersteller(z,geteilt)){
    // «Marke Deutschland GmbH» ist keine Person: Der Name gehört zur Adresse.
    const firma=!!k.adresse&&FIRMA.test(k.ansprechpartner)&&gleicheMarke(k.ansprechpartner,z.hersteller);
    return {ansprechpartner:firma?'':k.ansprechpartner,adresse:s([firma?k.ansprechpartner:'',ohneLand(k.adresse)].filter(Boolean).join(', '),300),telefon:k.telefon,email:k.email,website:k.website?startseite(k.website):seite};
  }
  const web=k.website.replace(/^https?:\/\/(www\.)?/,'').replace(/\/.*$/,'');
  return {ansprechpartner:s('Vertrieb in Deutschland: '+[k.ansprechpartner,ohneLand(k.adresse),k.telefon&&'Tel. '+k.telefon,k.email,web].filter(Boolean).join(', '),600),website:seite};
}
/**
 * Je Hersteller des Pakets, was der Katalog dazubekommt: eine neue Firma, oder die leeren Felder einer vorhandenen. Der Kontakt steht
 * im Paket oft nur bei ihrem ersten Produkt; er gilt für alle.
 * @param {Array<any>} zeilen @param {(firma:string,website?:string)=>any} suche die Firma im Katalog, oder null
 */
function firmen(zeilen,suche){
  const liste=[],geteilt=geteilteDomains(zeilen);
  for(const z of zeilen){
    if(!z.hersteller)continue;
    const felder=kontaktFelder(z,geteilt);let f=IMP.firmaZu(liste.map(x=>({firma:x.firma,website:x.felder.website,x})),z.hersteller,felder.website)?.x;
    if(!f)liste.push(f={firma:z.hersteller,nrn:[],felder:{}});
    f.nrn.push(z.nr);
    for(const [k] of KONTAKT)if(!f.felder[k]&&felder[k])f.felder[k]=felder[k];
  }
  return liste.map(f=>{
    const da=suche(f.firma,f.felder.website)||null,ergaenzt=[],anders=[];
    for(const [k,name] of KONTAKT){
      const neu=f.felder[k];if(!neu)continue;
      const alt=da?String(da[k]||'').trim():'';
      if(!alt)ergaenzt.push([k,name,neu]);else if(!gleich(alt,neu,k))anders.push([k,name,alt,neu]);
    }
    return {...f,id:da?.id||null,imKatalog:da?.firma||'',ergaenzt,anders,an:!da||ergaenzt.length>0};
  });
}

return Object.freeze({MAX_PRODUKTE,MAX_LESEN,MAX_FOTOS,MWST,PDF,typVon,brauchbar,nameZum,textAus,tabelle,adresse,einheitAus,standAus,preisAus,nettoVon,vomHersteller,dokumentArt,istBeitrag,zuordnen,seitenWahl,waehle,preisZeile,karte,offen,ANGENOMMEN,angenommen,GESUCHT,firmen});
});
