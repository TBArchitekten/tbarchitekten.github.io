/* TBA Office · Eingang: was von anderen kommt (22.12.2026, Claude; Edgar Martínez zu «Entregar, recibir, reunirse»: «como por ejemplo
   en Planfred (pero 10 veces mejor) y ligado … a todo el sistema de Office»). Aus der E-Mail und den gelesenen Plänen wird: von wem es ist,
   wozu es gehört, was neu ist, was vom vereinbarten Umfang fehlt, auf welchem unserer Stände gezeichnet wurde, die Antwort und alles, was
   beim Eintragen in die Register geschrieben wird. Was dasteht, gilt; was nicht eindeutig ist, fragt die Seite. Kein Termin und kein
   Index wird erfunden. Ohne DOM und ohne Netz: window.TBA_EINGANG, module.exports. */
(function(root){
'use strict';
const hol=(n,d)=>root[n]||(typeof require==='function'?require(d):null);
const PN=()=>hol('TBA_PLANNAME','./plan-dateiname.js'),PK=()=>hol('TBA_PLANKOPF','./plankopf-kern.js'),A=()=>hol('TBA_AUSGABE','./ausgabe-kern.js');
const s=v=>v===undefined||v===null?'':String(v),ISO=/^\d{4}-\d{2}-\d{2}$/,tag=i=>A().tag(i),wahr=(n,e,m)=>n+' '+(n===1?e:m),zitat=t=>'«'+s(t)+'»',auf=(l,n)=>A().aufzaehlen(l,n),gross=t=>s(t).charAt(0).toUpperCase()+s(t).slice(1);
const glatt=t=>s(t).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();

/* ---------- Von wem ---------- */
const NAME={TWP:'Tragwerk',HLS:'Haustechnik',ELT:'Elektro',BPH:'Bauphysik',BRS:'Brandschutz',GEO:'Baugrund',VER:'Vermessung',FRA:'Freianlagen',AUF:'Aufzug',AG:'Auftraggeber',BEH:'Behörde',FIR:'Firma'};
const FACH=['TWP','HLS','ELT','BPH','BRS','GEO','VER','FRA','AUF'],ANDERS={BGR:'GEO',TGA:'HLS',HLSK:'HLS',ARC:'',ARCH:'',ALLE:''};
// «HLS», «hls», «Heizung, Lüftung, Sanitär» → HLS; in den Listen steht mal das Kürzel, mal der Name.
function code(c){const x=s(c).trim().toUpperCase();return x in ANDERS?ANDERS[x]:x in NAME?x:x.length>4?disziplinAus([[c,1]]):x}
const WORTE=[['TWP',/tragwerk|statik|\btwp\b|schalplan|bewehrung|positionsplan|deckenplan|fundamentplan/g],['HLS',/\bhlsk?\b|\btga\b|haustechnik|gebäudetechnik|lüftung|heizung|sanitär|klima|kälte|abwasser|entwässerung|trinkwasser|wärmepumpe|\brlt\b|strangschema/g],
  ['ELT',/\belt\b|elektro|beleuchtung|blitzschutz|photovoltaik|schwachstrom|starkstrom|\bknx\b|\bpv\b/g],['BPH',/\bbph\b|bauphysik|wärmeschutz|schallschutz|bauteilkatalog|\bgeg\b|energieberat|feuchteschutz|akustik|wärmebrücke/g],['BRS',/\bbrs\b|brandschutz|rettungsweg|fluchtweg/g],
  ['GEO',/baugrund|bodengutachten|geotechn|gründungsgutachten|geolog/g],['VER',/vermess|höhenplan|aufmaß|aufmass|absteck/g],['FRA',/freianlage|freiraum|landschaftsarch|außenanlage|pflanzplan/g],['AUF',/aufzug|förderanlage/g]];
// stuecke: [[Text, Gewicht]] → die Disziplin, von der die Wörter sprechen, oder '' (auch bei Gleichstand).
function disziplinAus(stuecke=[]){
  const w=new Map();for(const [t,g] of stuecke){const x=' '+s(t).normalize('NFC').toLowerCase().replace(/[_\-./]+/g,' ')+' ';for(const [k,r] of WORTE){const n=Math.min(3,(x.match(r)||[]).length);if(n)w.set(k,(w.get(k)||0)+n*g)}}
  const [a,b]=[...w].sort((p,q)=>q[1]-p[1]);return a&&(!b||a[1]>=b[1]*1.5)?a[0]:'';
}
const FREI=/@(gmail|googlemail|gmx|web|t-online|outlook|hotmail|live|icloud|me|yahoo|freenet|arcor|aol|posteo|mailbox)\./i,domain=m=>FREI.test(s(m))?'':s(m).toLowerCase().split('@')[1]||'';
const ZITAT=/^\s*(?:-{2,}\s*(?:ursprüngliche|original|weitergeleitete).*|_{10,}|(?:Von|From|De):\s.+|Am .{6,90} schrieb .*:|On .{6,90} wrote:)\s*$/im;
// Nur, was diesmal geschrieben ist: ohne den angehängten früheren Verkehr.
const nurOben=t=>{const x=s(t),m=ZITAT.exec(x);return (m?x.slice(0,m.index):x).trim()};
const MONAT=['januar','februar','märz','april','mai','juni','juli','august','september','oktober','november','dezember'];
function datumLang(t){const k=PK().datumAus(t);if(k)return k;const m=/(\d{1,2})\.?\s+([A-Za-zä]{3,9})\.?\s+(\d{4})/.exec(s(t)),n=m?MONAT.findIndex(x=>x.startsWith(m[2].toLowerCase().slice(0,3))):-1;return n<0?'':m[3]+'-'+String(n+1).padStart(2,'0')+'-'+m[1].padStart(2,'0')}
// Große Pläne kommen oft nur als Link. Welcher Dienst es ist, wenn einer in der Nachricht steht.
const DIENSTE=/https?:\/\/(?:[\w-]+\.)*(wetransfer\.com|we\.tl|dropbox\.com|1drv\.ms|onedrive\.live\.com|sharepoint\.com|drive\.google\.com|transfernow\.net|swisstransfer\.com|magentacloud\.de|hidrive\.strato\.com|box\.com|filemail\.com|planfred\.com|thinkproject\.com)\b/i,linkIn=t=>(DIENSTE.exec(nurOben(t))||[])[1]?.toLowerCase()||'';
// Weitergeleitet («WG:»): wer unten als «Von:» steht, hat es geschickt.
function darunter(text){
  const z=s(text).split('\n'),i=z.findIndex(x=>/^\s*(Von|From):\s*\S/i.test(x));if(i<0)return null;const feld=r=>{for(const x of z.slice(i,i+8)){const m=r.exec(x);if(m)return m[1].trim()}return ''},von=feld(/^\s*(?:Von|From):\s*(.+)$/i),email=(/[^\s<>\[\]();:,"]+@[^\s<>\[\]();:,"]+/.exec(von)||[''])[0].replace(/^mailto:/i,'').toLowerCase();
  let e=i;while(e<z.length&&e<i+10&&/^\s*(Von|From|Gesendet|Sent|Datum|Date|An|To|Cc|Betreff|Subject):/i.test(z[e]))e++;
  return {von:{name:von.replace(/[<\[(].*$/,'').replace(/["']/g,'').trim()||email,email},datum:datumLang(feld(/^\s*(?:Gesendet|Sent|Datum|Date):\s*(.+)$/i)),zeit:'',betreff:feld(/^\s*(?:Betreff|Subject):\s*(.+)$/i),text:nurOben(z.slice(e).join('\n').trim())};
}
const ALLGEMEIN=/^(ingenieur|büro|planung|gmbh|partner|gesellschaft|architekt|beratende|engineering|fachplan|technik|haustechnik|gebäudetechnik|elektro|tragwerk|statik|bauphysik|brandschutz|heizung|lüftung|sanitär|vermessung|herr|frau|familie|auftraggeber|deutschland|gruppe|consult|partg|bauherr)/;
const eigenname=t=>glatt(t).split(' ').filter(w=>w.length>3&&!ALLGEMEIN.test(w));
// Der Name des Büros aus der Unterschrift («Lang & Söhne TGA Planung GmbH»)
const bueroAus=t=>s(nurOben(t)).slice(-900).split('\n').map(x=>x.replace(/[|•·].*$/,'').trim()).find(x=>x.length>5&&x.length<80&&!/[.:!?]$|@|www\./.test(x)&&/\b(gmbh|partg|mbb|gbr|ohg|kg|ag|ingenieure?|ingenieurbüro|planungsbüro|sachverständigenbüro)\b/i.test(x)&&/\p{Lu}/u.test(x))||'';
/* mails: aus post-kern.js; dateien: [{name,ecke}] (ecke: Text des Plankopfs); kreis: ausgabe-kern.js; frueher: Eingänge des Projekts;
   eigene: Adresse der angemeldeten Person. → {mail,von:{name,email,buero},disziplin,rolle,sicher} */
function absender({mails=[],dateien=[],kreis=[],frueher=[],eigene=''}={}){
  const wir=domain(eigene),fremd=m=>!!m?.von?.email&&(!wir||domain(m.von.email)!==wir)&&m.von.email!==s(eigene).toLowerCase();
  let mail=mails.find(fremd)||null;if(!mail)for(const m of mails){const d=darunter(m.text);if(d&&fremd(d)){mail=d;break}}mail=mail||mails[0]||null;const aussen=mail&&fremd(mail);
  const von={name:aussen?s(mail.von.name):'',email:aussen?s(mail.von.email):'',buero:''},da=aussen&&(frueher.find(f=>f.von?.email&&f.von.email===von.email)||frueher.find(f=>domain(von.email)&&domain(f.von?.email)===domain(von.email)));
  if(da)return {mail,von:{...von,buero:s(da.von.buero)},disziplin:code(da.disziplin),rolle:s(da.von.rolle)||'fachplaner',sicher:true};
  // Ein Büro, das das Office kennt: Sein Name steht in der Adresse, unter der Nachricht oder im Plankopf.
  const ort=[[aussen?von.name+' '+von.email.replace(/[@.]/g,' '):'',3],[aussen?nurOben(mail.text).slice(-700):'',2],...dateien.map(d=>[s(d.ecke),1])].map(([t,g])=>[' '+glatt(t)+' ',g]),wert=e=>Math.max(0,...eigenname((e.buero||'')+' '+(e.ansprechpartner||'')+' '+(e.rolle==='auftraggeber'||e.buero?e.name:'')).flatMap(w=>ort.map(([t,g])=>t.includes(' '+w+' ')||w.length>5&&t.includes(w)?g:0)));
  const w=disziplinAus([[aussen?von.name+' '+von.email.replace(/@/g,' '):'',3],[mail?mail.betreff:'',2],[aussen?nurOben(mail.text):'',1],...dateien.flatMap(d=>[[d.name,2],[d.ecke,1]])]);
  // Heißt jemand aus einem Ingenieurbüro wie der Auftraggeber, ist er es trotzdem nicht.
  const firma=aussen?bueroAus(mail.text):'',beste=kreis.filter(e=>!(e.rolle==='auftraggeber'&&w&&firma)).map(e=>({e,n:wert(e)})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n),b=beste.length&&(beste.length<2||beste[0].n>beste[1].n||!w)?beste[0].e:beste.find(x=>code(x.e.disziplin)===w)?.e;
  if(b)return {mail,von:{...von,buero:s(b.buero)||(b.name!==A().DISZIPLIN[b.disziplin]?s(b.name):'')||firma},disziplin:b.rolle==='auftraggeber'?'AG':b.rolle==='behoerde'?'BEH':code(b.disziplin)||w,rolle:b.rolle||'fachplaner',sicher:true};
  const g=kreis.filter(e=>code(e.disziplin)===w&&w);return {mail,von:{...von,buero:s(g[0]?.buero)||firma},disziplin:w,rolle:w?'fachplaner':'',sicher:g.length===1&&g[0].beauftragt!==false};
}

/* ---------- Der Plan eines anderen Büros ---------- */
const flach=t=>s(t).normalize('NFC').replace(/_+/g,' '),GESCHOSS=[['FU',/fundament|bodenplatte|gründung|grundleitung/i],['UG',/\b\d?\.?\s?(UG|KG)\b|untergeschoss|kellergeschoss/i],['EG',/\bEG\b|erdgeschoss/i],['OG',/\b\d?\.?\s?OG\d?\b|obergeschoss/i],['DG',/\bDG\b|dachgeschoss/i],['DA',/dachaufsicht|\bdach\b/i]];
function geschossAus(t){const x=flach(t),l=GESCHOSS.filter(([,r])=>r.test(x)).map(([k])=>k);if(!l.length)return '';if(l[0]==='FU'&&l.length>1)return l[1];if(l[0]==='OG'){const m=/(\d)\s?\.?\s?(?:OG|obergeschoss)|OG\s?(\d)/i.exec(x);return m?(m[1]||m[2])+'OG':'OG'}return l[0]}
const planartAus=t=>{const x=flach(t).toLowerCase();return /schema|strang|liste|tabelle/.test(x)?'SO':/schnitt/.test(x)?'SC':/ansicht/.test(x)?'AN':/lageplan|außenanlage/.test(x)?'LP':/detail/.test(x)?'DT':/grundriss|schalplan|decke|positionsplan|installation|verlegeplan/.test(x)||geschossAus(t)?'GR':''};
// Index am Ende des Dateinamens, auch in fremder Schreibweise: «…_b.pdf», «…-Rev02», «…_Index c 2027-02-02»
function indexAusDatei(n){const x=s(n).replace(/\.[a-z0-9]{1,5}$/i,'').replace(/[-_ (]*\(?\d{4}-?\d{2}-?\d{2}\)?$|[-_ (]*\d{1,2}\.\d{1,2}\.\d{2,4}\)?$/,''),m=/(?:^|[-_ .(])(?:index|idx|ind|rev)[-_. ]?([a-z]|\d{1,2})\)?$/i.exec(x)||/[-_]([a-z])$/i.exec(x);return m?m[1].toLowerCase():''}
// Was vom Namen bleibt, wenn Index und Datum weg sind: daran erkennt man die nächste Fassung.
const stamm=n=>{let x=s(n).normalize('NFC').replace(/\.[a-z0-9]{1,5}$/i,'').toLowerCase();for(let i=0;i<3;i++)x=x.replace(/[-_ (]*\(?\d{4}-?\d{2}-?\d{2}\)?$|[-_ (]*\d{1,2}\.\d{1,2}\.\d{2,4}\)?$|[-_ .(]+(?:index|idx|ind|rev)[-_. ]?(?:[a-z]|\d{1,2})\)?$|[-_][a-z]$|\s?\(\d\)$/i,'');return glatt(x)};
const titelAusDatei=n=>s(n).replace(/\.[a-z0-9]{1,5}$/i,'').replace(/_+/g,' ').replace(/[- (]*\(?\d{4}-?\d{2}-?\d{2}\)?$|[- (]*\d{1,2}\.\d{1,2}\.\d{2,4}\)?$/,'').replace(/\s?\(\d\)$/,'').replace(/\s*(?:index|idx|rev)[-. ]?(?:[a-z]|\d{1,2})$/i,'').replace(/^\s*\d{4}[- ]/,'').replace(/[- ][a-z]$/,'').replace(/\s{2,}/g,' ').trim();
// Zeilen aus einzelnen Textstücken, von oben nach unten
function zeilen(texte=[]){const l=[];for(const t of [...texte].sort((a,b)=>a.y-b.y||a.x-b.x)){const z=l.find(q=>Math.abs(q.y-t.y)<=Math.max(2,(t.h||6)*.35)&&t.x-q.bis<Math.max(26,(t.h||6)*4)&&t.x>=q.x-1);if(z){z.t+=(t.x-z.bis>1?' ':'')+t.s;z.bis=t.x+(t.w||0)}else l.push({t:s(t.s),x:t.x,y:t.y,h:t.h||6,bis:t.x+(t.w||0)})}return l}
/* Worauf er laut eigener Angabe gezeichnet hat: «Grundlage: Architekturplan Grundriss EG, Index b vom 14.01.2027» → {index,datum,text} */
function grundlageAus(texte=[]){
  const l=zeilen(texte);
  for(const [i,z] of l.entries()){if(!/(plan)?grundlage|architektur-?\s?(plan|grundriss|stand|grundlage)|architektenpl|hintergrund|\bxref\b/i.test(z.t))continue;
    const n=l.slice(i+1).find(q=>q.y-z.y<z.h*2.4&&Math.abs(q.x-z.x)<40),t=z.t+(n?' '+n.t:''),ix=/\b(?:index|idx\.?|rev\.?)\s*:?\s*([a-z]|\d{1,2}|VA\s?\d{1,2})\b/i.exec(t),d=datumLang(t);
    if(ix||d)return {index:ix?PK().indexAus(ix[1]):'',datum:d,text:t.replace(/\s+/g,' ').trim().slice(0,160)}}
  return null;
}
// Die Änderungsliste über dem Plankopf: je Index Datum und Text; die jüngste Zeile sagt, was neu ist.
function aenderungen(texte=[]){
  const l=[];for(const z of zeilen(texte)){const m=/^(?:index\s*)?([a-z]|\d{1,2})\s+[-–|:]?\s*(\d{1,2}\.\d{1,2}\.\d{2,4})\s+(.{3,160})$/i.exec(z.t.trim())||(m=>m&&[m[0],m[1],m[3],m[2]])(/^(?:index\s*)?([a-z]|\d{1,2})\s+(\D.{3,150}?)\s+(\d{1,2}\.\d{1,2}\.\d{2,4})(?:\s+\S{1,4})?$/i.exec(z.t.trim()));if(m)l.push({index:PK().indexAus(m[1]),datum:PK().datumAus(m[2]),text:m[3].replace(/\s+[A-Za-zÄÖÜ]{1,3}$/,'').trim()})}
  return l.filter(x=>x.index).sort((a,b)=>PK().indexRang(a.index)-PK().indexRang(b.index));
}
/* gelesen: {kopf (plankopf-kern, fremd:true), texte, breite, hoehe} → was die Seite über den Plan weiß */
function fremdPlan({name='',kopf={},texte=[],breite=0,hoehe=0}={}){
  const ae=aenderungen(texte),letzte=ae.at(-1),dIx=indexAusDatei(name),ecke=texte.filter(t=>t.x>breite*.62&&t.y>hoehe*.45).map(t=>s(t.s)).join(' ').slice(0,1500),r=x=>PK().indexRang(x);
  let index=kopf.woher?.index==='plankopf'?s(kopf.index):'';if(letzte&&r(letzte.index)>r(index))index=letzte.index;const ausDatei=!index&&!!dIx;if(ausDatei)index=dIx;
  const titel=(kopf.woher?.titel==='plankopf'?s(kopf.titel).trim():'')||titelAusDatei(name),alles=titel+' '+flach(name)+' '+s(kopf.nummer);
  return {nummer:s(kopf.nummer),titel,index,datum:s(letzte?.datum&&letzte.index===index?letzte.datum:'')||s(kopf.datum),massstab:s(kopf.massstab),format:s(kopf.format),geschoss:geschossAus(titel)||geschossAus(alles),planart:planartAus(titel)||planartAus(alles),mitText:!!kopf.mitText,vorlaeufig:!!kopf.vorlaeufig,
    grundlage:grundlageAus(texte),notiz:letzte&&letzte.index===index?letzte.text:'',ausDatei,widerspruch:!!(dIx&&index&&!ausDatei&&r(dIx)!==r(index))?dIx:'',ecke};
}
// Ein Blatt ist ein Plan, wenn es mindestens A3 groß ist und ein Plankopf darauf steht; ein großes Blatt ohne Text ist ein eingescannter Plan.
const istPlan=({breite=0,hoehe=0,kopf={}}={},p={})=>Math.max(breite,hoehe)>=1180&&Math.min(breite,hoehe)>=820&&(kopf.woher?.massstab==='plankopf'||!!p.nummer||!!p.index&&!p.ausDatei||!kopf.mitText&&Math.max(breite,hoehe)>1600);
// Was dieser Absender früher geschickt hat: eingaenge → [{name,nummer,titel,index,datum,datei_id,eingang}], neueste zuerst
const frueherePlaene=(eingaenge=[],disziplin='')=>eingaenge.filter(e=>e.status==='eingegangen'&&(!disziplin||code(e.disziplin)===disziplin)).sort((a,b)=>s(b.datum).localeCompare(s(a.datum))||s(b.eingetragen_am).localeCompare(s(a.eingetragen_am))).flatMap(e=>(e.inhalt?.plaene||[]).map(p=>({name:s(p.name),nummer:s(p.nummer),titel:s(p.titel),index:s(p.index),datum:s(p.datum),datei_id:p.datei_id||null,seite:p.seite||1,eingegangen:s(e.datum),eingang:e.id})));
const nrGlatt=n=>glatt(n).replace(/ /g,'');
function vorherZu(p,frueher=[]){return frueher.find(v=>nrGlatt(p.nummer).length>3&&nrGlatt(v.nummer)===nrGlatt(p.nummer))||frueher.find(v=>stamm(p.name).length>3&&stamm(v.name)===stamm(p.name)&&(v.seite||1)===(p.seite||1)&&(!nrGlatt(p.nummer)||!nrGlatt(v.nummer)))||frueher.find(v=>glatt(p.titel).split(' ').length>1&&glatt(v.titel)===glatt(p.titel))||null}
// lage: neu · neuer_index · gleich · zurueck · neue_fassung (ohne Index, aber schon einmal gekommen) · aelter (in derselben Lieferung
// liegt eine jüngere Fassung; es gilt die jüngere)
function zuordnen(plaene=[],frueher=[]){const l=einzeln(plaene,frueher),derselbe=(a,b)=>nrGlatt(a.nummer).length>3||nrGlatt(b.nummer).length>3?nrGlatt(a.nummer)===nrGlatt(b.nummer):stamm(a.name).length>3&&stamm(a.name)===stamm(b.name)&&(a.seite||1)===(b.seite||1);return l.map(p=>l.some(q=>q!==p&&derselbe(p,q)&&PK().indexRang(q.index)>PK().indexRang(p.index)&&PK().indexRang(p.index)>=0)?{...p,lage:'aelter'}:p)}
function einzeln(plaene,frueher){return plaene.map(p0=>{const p={...p0,...(p0.eigen||{})},v=vorherZu(p,frueher),r=PK().indexRang(p.index),a=v?PK().indexRang(v.index):-1;return {...p,vorher:v,lage:!v?'neu':r<0||a<0?'neue_fassung':r>a?'neuer_index':r===a?'gleich':'zurueck'}})}

/* ---------- Unsere Pläne, auf denen gezeichnet wird ---------- */
/* staende: ausgabe-kern.js letzteStaende (neueste zuerst); notiz(v): was in dieser Fassung neu war. → je Plan seine Fassungen */
function unserePlaene(staende=[],planliste=[],notiz=()=>''){
  const m=new Map();for(const v of staende){if(!v.datei_id)continue;const g=PN().lesen(v.nummer),d=planliste.find(z=>z.id===v.zeile)?.daten||{},k=v.zeile||(g.nummer?[g.planart.replace('SN','SC'),g.geschoss,+g.lfd].join('|'):glatt(v.titel)),art=s(d.planart||g.planart||(/grundriss/i.test(v.titel)?'GR':'')).toUpperCase();
    if(!m.has(k))m.set(k,{zeile:v.zeile||null,titel:s(d.titel)||v.titel,nummer:v.nummer,planart:art,geschoss:s(d.geschoss||g.geschoss).toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/^X+$/,'')||geschossAus(v.titel),fassungen:[]});const f=m.get(k).fassungen;if(!f.some(x=>x.datei_id===v.datei_id||x.index&&x.index===v.index))f.push({index:v.index,datum:v.datum,datei_id:v.datei_id,notiz:s(notiz(v))})}
  return [...m.values()];
}
const gleichesGeschoss=(a,b)=>!!a&&!!b&&(a===b||a.replace(/^1(?=OG)/,'')===b.replace(/^1(?=OG)/,''));
// Welche unserer Grundrisse für seinen Plan in Frage kommen, die wahrscheinlichen zuerst
function kandidaten(p,unsere=[]){if(p.planart!=='GR'&&!(p.planart===''&&p.geschoss))return [];const g=unsere.filter(u=>u.planart==='GR'&&u.fassungen.length),l=g.filter(u=>gleichesGeschoss(u.geschoss,p.geschoss));return (l.length?l:p.geschoss?[]:g).slice(0,4)}
/* fund: {zeile,titel,stand,auf,fassungen} aus plan-lage.js; sonst gilt, was sein Plankopf sagt. → {stand:'aktuell'|'ueberholt'|'', …} */
function grundlageVon(p,unsere=[]){
  const u=unsere.find(x=>p.lage3?.schluessel?x.titel===p.lage3.schluessel:kandidaten(p,unsere)[0]===x),neu=u?.fassungen[0];if(!u)return {stand:''};const l=p.lage3||{};
  // Seit dem Lesen kann ein neuer Stand hinausgegangen sein: Die Fassung wird an ihrer Datei wiedergefunden, nicht an ihrer Stelle.
  const fertig=(i,woher)=>{const f=u.fassungen[i];return !f?{stand:''}:{stand:i===0?'aktuell':'ueberholt',woher,nr:i,titel:u.titel,auf:{index:f.index,datum:f.datum},gueltig:{index:neu.index,datum:neu.datum},neu:u.fassungen.slice(0,i).map(x=>x.notiz).filter(Boolean).join('; ')}};
  if(l.stand==='aktuell'||l.stand==='ueberholt')return fertig(l.datei?u.fassungen.findIndex(f=>f.datei_id===l.datei):l.auf,'zeichnung');
  if(l.stand==='gleich')return {...fertig(0,'zeichnung')};
  const g=p.grundlage;if(!g)return {stand:'',titel:u.titel};const i=u.fassungen.findIndex(f=>g.index?PK().indexRang(f.index)===PK().indexRang(g.index):f.datum===g.datum);return i<0?{stand:'',titel:u.titel}:fertig(i,'angabe');
}

/* ---------- Wofür: Arbeitsstand, Endstand, Zwischenstand ---------- */
const STAND={arbeitsstand:'Arbeitsstand 01',endstand:'Endstand',zwischenstand:'Zwischenstand'};
function standAus({zeile={},text='',datum=''}={},termin=()=>''){
  if(!zeile?.disziplin)return '';if(!ISO.test(s(zeile.eingang01)))return /endstand|abgestimmt/i.test(text)&&ISO.test(s(termin(zeile.erwartet01)))&&termin(zeile.erwartet01)<datum?'endstand':'arbeitsstand';
  if(zeile.vollstaendig==='nein')return 'arbeitsstand';if(ISO.test(s(zeile.eingang_end)))return 'zwischenstand';if(/endstand|abgestimmt|schlussstand|abgabe lph/i.test(text))return 'endstand';
  const e=s(termin(zeile.erwartet_end)),a=s(zeile.eingang01);if(!ISO.test(e)||!ISO.test(datum))return 'zwischenstand';return Date.parse(e)-Date.parse(datum)<(Date.parse(e)-Date.parse(a))*.35?'endstand':'zwischenstand';
}
const listeFuer=(l=[],d='')=>d?l.find(z=>code(z.daten?.disziplin)===d)||null:null;
// Der Vorgang im Terminplan, den dieser Beitrag abschließt
function vorgangZu(plaene=[],disziplin='',stand=''){
  if(!disziplin||!['arbeitsstand','endstand'].includes(stand))return null;const ende=/abgestimmt|teil 2|endstand|abschlie/i,l=[];
  for(const p of plaene)for(const t of p.state?.tasks||[]){if(t?.type==='milestone'||!t?.name||p.state?.project?.entwurf===true)continue;const o=code(s(t.owner).split(/[\s+/,]/)[0]),n=code((/^([A-ZÄÖÜ]{3})\b/.exec(s(t.name))||[])[1]);if(o!==disziplin&&n!==disziplin||/\+/.test(s(t.owner)))continue;if(!/beitrag|planung|gutachten|konzept|katalog|vermess|höhenplan/i.test(t.name)||ende.test(t.name)!==(stand==='endstand'))continue;l.push({plan:p,vorgang:t})}
  return l.sort((a,b)=>(a.vorgang.status==='Abgeschlossen')-(b.vorgang.status==='Abgeschlossen')||s(a.vorgang.start).localeCompare(s(b.vorgang.start)))[0]||null;
}
// Wie der Terminplan den Beitrag nennt, wenn es nicht der Arbeitsstand 01 der LPH 3 ist («Lage- und Höhenplan», «Schalplanung»)
const beitragName=v=>{const n=s(v?.vorgang?.name).replace(/^[A-ZÄÖÜ]{3}\s*·\s*/,'').replace(/^(vermess\S*|baugrund\S*|tragwerk\S*|brandschutz\S*|bauphysik\S*)\s*[:·]\s*/i,'').replace(/\s*\((sofern|falls)[^)]*\)\s*$/i,'').trim();return /arbeitsstand|fachplanungsbeitrag|abgestimmt/i.test(n)?'':n};
/* Was noch kommen soll: aus der Liste «Eingang», und wo sie nichts sagt, aus dem Terminplan. → [{disziplin,buero,stand,datum,fehlt,name}] */
// Zeilen der Liste «Eingang», deren Büro es gibt: Die Vorlage bringt sechs Disziplinen mit, dabei sind oft nur drei.
function gilt(liste=[],kreis=[]){const da=new Set(kreis.map(e=>code(e.disziplin)).filter(k=>FACH.includes(k)));return liste.filter(z=>{const d=z.daten||{};return !da.size||da.has(code(d.disziplin))||s(d.buero).trim()||ISO.test(s(d.eingang01))||ISO.test(s(d.eingang_end))})}
function erwartet({liste=[],plaene=[],kreis=[],termin=()=>''}={}){
  const out=[],da=new Set(),buero=d=>s(kreis.find(e=>code(e.disziplin)===d)?.buero);
  for(const z of gilt(liste,kreis)){const d=z.daten||{},k=code(d.disziplin);if(!k)continue;da.add(k);const n={disziplin:k,buero:s(d.buero)||buero(k),zeile:z.id};
    if(!ISO.test(s(d.eingang01)))out.push({...n,stand:'arbeitsstand',datum:s(termin(d.erwartet01))});else if(d.vollstaendig==='nein')out.push({...n,stand:'arbeitsstand',datum:'',fehlt:s(d.fehlt)});else if(!ISO.test(s(d.eingang_end)))out.push({...n,stand:'endstand',datum:s(termin(d.erwartet_end))})}
  for(const e of kreis){const k=code(e.disziplin);if(!FACH.includes(k)||da.has(k)||e.beauftragt===false)continue;for(const st of ['arbeitsstand','endstand']){const v=vorgangZu(plaene,k,st);if(v&&v.vorgang.status!=='Abgeschlossen'&&!v.vorgang.actualEnd){out.push({disziplin:k,buero:s(e.buero),stand:st,datum:s(v.vorgang.end).slice(0,10),name:beitragName(v)});da.add(k);break}}}
  return out.sort((a,b)=>(a.datum?0:1)-(b.datum?0:1)||a.datum.localeCompare(b.datum));
}

/* ---------- Der vereinbarte Umfang ---------- */
const teile=t=>s(t).replace(/\([^)]*\)/g,'').split(/[,;\n]+/).map(x=>x.replace(/^\s*(?:und\s+)?|[\s.]+$/g,'')).filter(x=>x.length>2).slice(0,14);
const kern=t=>glatt(t).split(' ').filter(w=>w.length>4&&!/^(arbeitsstand|endstand|entwurf|stand|ebene|bericht|abgestimmt|überschlägige)/.test(w)).map(w=>w.slice(0,Math.max(5,w.length-2)));
// Je Teil: in welcher Datei er steht, oder nichts. Gefunden heißt: Dateiname oder Titel nennt ihn.
function umfangStand(text,dateien=[]){return teile(text).map(teil=>{const w=kern(teil),d=w.length?dateien.find(x=>{const n=glatt(s(x.titel)+' '+flach(x.name));return w.some(q=>n.includes(q))}):null;return {teil,wo:d?s(d.titel||d.name):''}})}

/* ---------- Was jemand ansehen sollte ---------- */
// → [{art,text,plaene:[id],antwort}], Wichtiges zuerst; antwort: Es steht auch in der Antwort.
function pruefe(alle=[],unsere=[]){
  const plaene=alle.filter(p=>p.lage!=='aelter'),out=[],nenn=p=>zitat(p.titel||p.name),ix=f=>(f.index?'Index '+f.index+' ':'dem Stand ')+'vom '+tag(f.datum),je=(l,ein,mehr,x)=>{if(l.length)out.push({plaene:l.map(p=>p.id),text:l.length===1?ein(l[0]):mehr(l),...x})};
  const alt=plaene.map(p=>({p,g:grundlageVon(p,unsere)})).filter(x=>x.g.stand==='ueberholt');
  for(const {p,g} of alt)out.push({art:'grundlage',plaene:[p.id],text:nenn(p)+' liegt auf unserem '+zitat(g.titel)+' mit '+ix(g.auf)+(g.woher==='angabe'?', so steht es im Plan':'')+'. Gültig ist '+ix(g.gueltig)+'.'+(g.neu?' Neu darin: '+g.neu.replace(/\.$/,'')+'.':''),antwort:true});
  je(plaene.filter(p=>p.lage==='gleich'&&p.vergleich?.anders),p=>nenn(p)+' ist seit dem '+tag(p.vorher.eingegangen)+' geändert, trägt aber weiter den Index '+p.index+'.',l=>l.length+' Pläne sind geändert, tragen aber weiter ihren alten Index: '+auf(l.map(p=>p.titel+' ('+p.index+')'),5)+'.',{art:'gleicher_index',antwort:true});
  je(plaene.filter(p=>p.lage==='zurueck'),p=>nenn(p)+' trägt den Index '+p.index+'; am '+tag(p.vorher.eingegangen)+' kam schon '+p.vorher.index+'.',l=>l.length+' Pläne sind älter als das, was schon da ist: '+auf(l.map(p=>p.titel+' ('+p.index+' statt '+p.vorher.index+')'),5)+'.',{art:'zurueck',antwort:true});
  const nr=new Map();for(const p of plaene)if(nrGlatt(p.nummer).length>3)nr.set(nrGlatt(p.nummer),[...(nr.get(nrGlatt(p.nummer))||[]),p]);for(const l of nr.values())if(l.length>1&&new Set(l.map(p=>p.index)).size<2)out.push({art:'doppelt',plaene:l.map(p=>p.id),text:auf(l.map(nenn))+' tragen dieselbe Nummer: '+l[0].nummer+'.'});
  je(plaene.filter(p=>p.widerspruch&&!p.eigen?.index),p=>nenn(p)+': Im Plan steht der Index '+p.index+', im Dateinamen '+p.widerspruch+'.',l=>'Bei '+l.length+' Plänen nennt der Dateiname einen anderen Index als der Plan: '+auf(l.map(p=>p.titel+' ('+p.index+', im Namen '+p.widerspruch+')'),5)+'.',{art:'widerspruch'});
  je(plaene.filter(p=>p.lage==='neue_fassung'&&!p.index),p=>nenn(p)+' kam schon am '+tag(p.vorher.eingegangen)+'; der neue Plan trägt keinen Index.',l=>l.length+' Pläne kamen schon einmal; die neuen tragen keinen Index: '+auf(l.map(p=>p.titel),5)+'.',{art:'ohne_index',antwort:true});
  je(plaene.filter(p=>p.mitText===false),p=>nenn(p)+' hat keinen lesbaren Text (ein Scan oder in Kurven umgewandelt); Titel und Index bitte selbst ansehen.',l=>l.length+' Pläne haben keinen lesbaren Text; Titel und Index bitte selbst ansehen: '+auf(l.map(p=>p.titel),5)+'.',{art:'kein_text'});
  return out;
}

/* ---------- Offene Fragen an diese Disziplin ---------- */
// zeilen der Fragenliste; text: die E-Mail. vorschlag: der Absatz der E-Mail, der von derselben Sache spricht.
function fragenZu(disziplin,zeilen=[],text=''){
  const ab=nurOben(text).split(/\n\s*\n|\n(?=\s*(?:[-–•*]|\d+[.)])\s)/).map(x=>x.replace(/\s+/g,' ').trim()).filter(x=>x.length>25&&!/^(sehr geehrte|guten tag|hallo|liebe|mit freundlichen)/i.test(x));
  return zeilen.filter(z=>{const d=z.daten||{};return s(d.frage).trim()&&code(d.disziplin)===disziplin&&!/^(beantwortet|entfällt)$/.test(s(d.status))&&!/^fachplanung →/i.test(s(d.wer))}).map(z=>{
    const w=[...new Set(kern(s(z.daten.thema)+' '+s(z.daten.frage)))],b=ab.map(t=>({t,n:w.filter(q=>glatt(t).includes(q)).length})).sort((x,y)=>y.n-x.n)[0];return {id:z.id,frage:s(z.daten.frage),thema:s(z.daten.thema),bis:s(z.daten.bis),vorschlag:b&&b.n>=2?b.t.replace(/^[-–•*]\s*|^\d+[.)]\s*/,'').slice(0,600):''}})
    // Wozu die E-Mail etwas sagt, steht oben.
    .sort((x,y)=>!!y.vorschlag-!!x.vorschlag);
}

/* ---------- Titel, Antwort, Nachfrage ---------- */
const beitrag=a=>({arbeitsstand:beitragName(a.vorgang)||'Arbeitsstand 01',endstand:beitragName(a.vorgang)||'Endstand'})[a.stand]||'';
function titel(a){const w=NAME[a.disziplin]||s(a.von?.buero)||s(a.von?.name)||'Eingang';return [w,beitrag(a)||(a.stand==='zwischenstand'?'neuer Stand':FACH.includes(a.disziplin)?'Nachricht':'')].filter(Boolean).join(' · ')}
const gruss=a=>['','Mit freundlichen Grüßen',s(a.absender),'Titus Bernhard Architekten'],anrede=v=>{const n=s(v?.name).trim(),m=/^([^,]+),\s*(.+)$/.exec(n),x=m?m[2]+' '+m[1]:n;return /^[\p{Lu}][\p{L}.\-]+( [\p{L}.\-]+){1,3}$/u.test(x)&&!/gmbh|büro|info|partner|ingenieur/i.test(x)?'Guten Tag '+x+',':'Guten Tag,'};
/* a: {disziplin,stand,von,mail,datum,projekt,plaene,unterlagen,fehlt:[teil],alles,hinweise,unsere,offen:[frage],braucht:{datum,name},pruefen:{bis},pages,absender} */
function antwort(a){
  const pl=(a.plaene||[]).filter(p=>p.lage!=='aelter'),un=a.unterlagen||[],st=beitrag(a),nurText=!pl.length&&!un.length&&!st,z=[anrede(a.von),''],an=[pl.length&&wahr(pl.length,'Plan','Pläne')+' ('+auf(pl.map(p=>p.titel+(p.index?' '+p.index:'')),6)+')',un.length&&(un.length<4?auf(un.map(u=>zitat(s(u.titel||u.name).replace(/\.[^.]+$/,'')))):un.length+' weitere Unterlagen')].filter(Boolean);
  z.push('vielen Dank für '+(st&&beitragName(a.vorgang)?'Ihre Unterlagen zu '+zitat(st):st?'Ihren '+(a.stand==='endstand'?'abgestimmten Beitrag':'Beitrag zum '+st):nurText?'Ihre Nachricht':'Ihre Unterlagen')+(a.mail?.datum?' vom '+tag(a.mail.datum):'')+'.'+(an.length?' Bei uns angekommen: '+an.join(' und ')+'.':'')+(a.alles&&st?beitragName(a.vorgang)?' Damit ist alles da.':' Damit ist er vollständig.':''));
  if((a.fehlt||[]).length)z.push('','Zum vereinbarten Umfang fehlt noch: '+auf(a.fehlt,10)+'. '+'Bitte reichen Sie das nach'+(a.braucht?', am besten vor '+zitat(s(a.braucht.name).replace(/^M\d{2}[A-Z]?\s*·\s*/,''))+' am '+tag(a.braucht.datum):'')+'.');
  const h=(a.hinweise||[]).filter(x=>x.antwort),gr=pl.map(p=>({p,g:grundlageVon(p,a.unsere||[])})).filter(x=>x.g.stand==='ueberholt'&&h.some(q=>q.art==='grundlage'&&q.plaene.includes(x.p.id)));
  if(gr.length){z.push('',gr.length===1?'Ein Plan liegt noch auf einem älteren Stand unserer Pläne:':gr.length+' Pläne liegen noch auf einem älteren Stand unserer Pläne:');for(const {p,g} of gr)z.push('– '+p.titel+': gezeichnet auf '+g.titel+(g.auf.index?' '+g.auf.index:'')+' vom '+tag(g.auf.datum)+', gültig ist '+(g.gueltig.index?g.gueltig.index+' ':'der Stand ')+'vom '+tag(g.gueltig.datum)+(g.neu?'. Neu darin: '+g.neu.replace(/\.$/,''):'')+'.');z.push('Bitte legen Sie den gültigen Stand darunter.'+(a.pages?' Er steht auf Ihrer Projektseite: '+a.pages:' Wir schicken ihn Ihnen gern noch einmal.'))}
  const gi=pl.filter(p=>h.some(q=>q.art==='gleicher_index'&&q.plaene.includes(p.id))),zu=pl.filter(p=>h.some(q=>q.art==='zurueck'&&q.plaene.includes(p.id))),oi=pl.filter(p=>h.some(q=>q.art==='ohne_index'&&q.plaene.includes(p.id)));
  if(gi.length)z.push('',auf(gi.map(p=>zitat(p.titel)),5)+(gi.length===1?' ist geändert, trägt aber weiter den Index '+gi[0].index+'.':' sind geändert, tragen aber weiter ihren alten Index.')+' Bitte geben Sie geänderten Plänen einen neuen Index.');
  if(oi.length)z.push('',auf(oi.map(p=>zitat(p.titel)),5)+(oi.length===1?' trägt':' tragen')+' keinen Index. Bitte ergänzen Sie ihn, damit die Fassungen unterscheidbar sind.');
  if(zu.length)z.push('',auf(zu.map(p=>zitat(p.titel)+' ('+p.index+')'),5)+(zu.length===1?' ist':' sind')+' älter als das, was wir schon haben ('+auf([...new Set(zu.map(p=>p.vorher.index))])+'). Welcher Stand gilt?');
  // Wer nur schreibt, dass etwas später kommt, bekommt nicht alle offenen Fragen zurück; die stehen in «Nachfragen» und in der nächsten Antwort.
  if(!nurText&&(a.offen||[]).length){z.push('',a.offen.length===1?'Offen ist noch diese Frage:':'Offen sind noch diese Fragen:');for(const f of a.offen.slice(0,12))z.push('– '+s(f.frage).trim())}
  z.push('',nurText?'Wir melden uns dazu'+(a.pruefen?.bis?' bis zum '+tag(a.pruefen.bis):'')+'.':a.pruefen?.bis?'Wir prüfen die Unterlagen und melden uns bis zum '+tag(a.pruefen.bis)+'.':'Wir prüfen die Unterlagen und melden uns, wenn etwas unklar ist.',...gruss(a));
  return {betreff:a.mail?.betreff?(/^\s*(AW|RE|Antw)\s*:/i.test(a.mail.betreff)?a.mail.betreff:'AW: '+a.mail.betreff):[a.projekt,(NAME[a.disziplin]||'Ihre Unterlagen')+(st?', '+st:'')].filter(Boolean).join(' · '),text:z.join('\n')};
}
// Etwas ist nicht gekommen: freundlich, mit Grund und Termin.
function nachfrage(e,{projekt='',absender='',heute='',braucht=null,name=''}={}){
  const n=s(e.name).trim(),was=n?zitat(n):e.stand==='endstand'?'Ihr abgestimmter Beitrag':'Ihr Beitrag zum Arbeitsstand 01',z=[anrede({name}),''];
  if(e.fehlt)z.push('zum Arbeitsstand 01 fehlt uns noch: '+s(e.fehlt).replace(/\s*·\s*angemahnt.*$/i,'').replace(/\.$/,'')+'.');else z.push('für '+zitat(projekt)+' '+(e.datum&&e.datum<heute?'war '+was+' zum '+tag(e.datum)+' vereinbart. Bei uns ist '+(n?'noch nichts':'er noch nicht')+' angekommen.':'brauchen wir '+was.replace(/^Ihr abgestimmter/,'Ihren abgestimmten').replace(/^Ihr /,'Ihren ')+(e.datum?' bis zum '+tag(e.datum):'')+'.'));
  if(braucht)z.push((n?'Das':'Er')+' ist die Grundlage für '+zitat(s(braucht.name).replace(/^M\d{2}[A-Z]?\s*·\s*/,''))+' am '+tag(braucht.datum)+'.');
  z.push('',(e.fehlt||e.datum&&e.datum<heute?'Wann können wir damit rechnen?':'Schaffen Sie es bis dahin?')+' Wenn etwas von uns fehlt, sagen Sie bitte kurz Bescheid; auch ein Zwischenstand hilft uns weiter.',...gruss({absender}));return {betreff:[projekt,(NAME[e.disziplin]||'')+(e.fehlt?', fehlende Unterlagen':n?', '+n:e.stand==='endstand'?', abgestimmter Beitrag':', Arbeitsstand 01')].filter(Boolean).join(' · '),text:z.join('\n')};
}
// Der nächste Termin, für den der Beitrag gebraucht wird: Koordination, Planlauf, Integration
function braucht(plaene=[],heute=''){return plaene.filter(p=>p.state?.project?.entwurf!==true).flatMap(p=>p.state?.tasks||[]).filter(t=>t&&ISO.test(s(t.start).slice(0,10))&&s(t.start).slice(0,10)>heute&&t.status!=='Abgeschlossen'&&/koordinat|planlauf|kollision|integration der fachplan/i.test(s(t.name))).map(t=>({datum:s(t.start).slice(0,10),name:s(t.name).replace(/\s*·\s*Schnittstellen.*$/,'')})).sort((a,b)=>a.datum.localeCompare(b.datum))[0]||null}

/* ---------- Was beim Eintragen in die Register kommt ---------- */
function indexText(pl=[]){pl=pl.filter(p=>p.lage!=='aelter');const m=pl.filter(p=>p.index),e=new Set(m.map(p=>p.index));return !m.length?'':e.size===1&&m.length===pl.length?m[0].index:m.map(p=>p.titel+' '+p.index).join(', ').slice(0,300)}
/* karten: [{id,checklist,metadata}] der Koordination; andere: Zeilen der Liste der übrigen Disziplinen; kreis: beauftragte Fachplaner */
function belege(karten=[],a,{liste=[],kreis=[]}={}){
  if(!FACH.includes(a.disziplin)||!['arbeitsstand','endstand'].includes(a.stand))return [];const feld=a.stand==='arbeitsstand'?'eingang01':'eingang_end',je=new Map(liste.map(z=>[code(z.daten?.disziplin),{am:s(z.daten?.[feld]),ganz:s(z.daten?.vollstaendig)}]));je.set(a.disziplin,{am:a.datum,ganz:a.alles?'ja':(a.fehlt||[]).length?'nein':''});
  const soll=[...new Set([...kreis.filter(e=>FACH.includes(code(e.disziplin))&&e.beauftragt!==false).map(e=>code(e.disziplin)),...gilt(liste,kreis).map(z=>code(z.daten?.disziplin)),a.disziplin])].filter(Boolean),da=soll.filter(d=>ISO.test(s(je.get(d)?.am))),satz=da.map(d=>d+' '+tag(je.get(d).am)+(je.get(d).ganz==='nein'?', unvollständig':'')).join(', ')+(da.length<soll.length?'; es fehlt '+soll.filter(d=>!da.includes(d)).join(', '):''),out=[];
  for(const k of karten)for(const p of k.checklist||[]){const t=s(p.text),ersterStand=/arbeitsstand 01|index kontrolliert/i.test(t),end=/abgestimmt|vollständig: pläne/i.test(t);if(!/^Eingang\b|\bEingang (je|jedes)\b/i.test(t)||(a.stand==='arbeitsstand'?!ersterStand:!end))continue;out.push({karte:k.id,id:p.id,done:da.length===soll.length&&(a.stand==='endstand'||soll.every(d=>s(je.get(d).ganz))),beleg:('Eingegangen: '+satz+'. Steht in der Liste «Eingang».').slice(0,400)})}
  return out;
}
/* → die Aufträge für office_eingang_eintragen. a: wie bei antwort, dazu zeile (Liste «Eingang»), vorgang {plan,vorgang}, beantwortet
   [{id,antwort}], aufgabe {titel,notiz,bis,wer}|null, punkte */
function register(a){
  const z=a.zeile?.daten||{},fehlt=(a.fehlt||[]).length?auf(a.fehlt,12)+' · angemahnt am '+tag(a.datum):'',d={},fach=FACH.includes(a.disziplin);
  if(fach&&a.stand==='arbeitsstand'){if(!ISO.test(s(z.eingang01)))d.eingang01=a.datum;d.index01=indexText(a.plaene)||s(z.index01);if(a.alles||fehlt)d.vollstaendig=a.alles?'ja':'nein';if(fehlt||a.alles)d.fehlt=fehlt}
  else if(fach&&a.stand==='endstand'){if(!ISO.test(s(z.eingang_end)))d.eingang_end=a.datum;d.index_end=indexText(a.plaene)||s(z.index_end);if(!s(z.rueckmeldung))d.rueckmeldung='ausstehend';if(fehlt)d.fehlt=fehlt}
  if(Object.keys(d).length&&!s(z.buero)&&s(a.von?.buero))d.buero=s(a.von.buero);
  const v=a.vorgang;return {datum:a.datum,liste:Object.keys(d).length?(a.zeile?{zeile:a.zeile.id,daten:d}:{neu:true,daten:{disziplin:a.disziplin,buero:'',umfang01:'',erwartet01:'M03',umfang_end:'',erwartet_end:'M07',...d}}):null,
    termin:fach&&v&&v.vorgang.status!=='Abgeschlossen'&&!(a.fehlt||[]).length?{plan:v.plan.id,vorgang:v.vorgang.id}:null,fragen:(a.beantwortet||[]).map(f=>({zeile:f.id,daten:{antwort:s(f.antwort).slice(0,3000),beantwortet_von:s(a.von?.buero||a.von?.name||NAME[a.disziplin]).slice(0,120),beantwortet_am:a.datum,status:'beantwortet'}})),aufgabe:a.aufgabe||null,punkte:a.punkte||[]};
}
const api={NAME,FACH,STAND,code,istPlan,disziplinAus,nurOben,linkIn,darunter,datumLang,absender,geschossAus,planartAus,indexAusDatei,stamm,titelAusDatei,grundlageAus,aenderungen,fremdPlan,frueherePlaene,vorherZu,zuordnen,unserePlaene,kandidaten,grundlageVon,standAus,listeFuer,vorgangZu,beitragName,erwartet,teile,umfangStand,pruefe,fragenZu,titel,antwort,nachfrage,braucht,indexText,belege,register,gross};
root.TBA_EINGANG=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
