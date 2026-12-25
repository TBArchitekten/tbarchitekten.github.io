/* TBA Office · Vorschriften am eigenen Haus prüfen (25.12.2026, Claude). Aus wenigen Angaben (Höhe des obersten Fußbodens, Wohnungen, Größen, Lage im
   Bebauungsplan) folgt, was die Bauordnung verlangt: Gebäudeklasse, Sonderbau, Verfahren, Nachweise, Rettungswege, Aufzug, Barrierefreiheit … Dazu
   einzelne Maße (Raum, Rettungsfenster, Geländer, Abstandsfläche, Feuerwehrzufahrt, Stellplatz) und Fristen. Jede Zahl kommt aus vorschriften-werte.js und
   zählt nur, solange ihr Anker im geltenden Wortlaut steht. Was fehlt, wird nicht angenommen: Dann steht da, wovon das Ergebnis abhängt.
   Rein, ohne DOM und Netz (Browser: window.TBA_VORSCHRIFTEN_PRUEFEN, Node: module.exports). Gebraucht von der Seite «Vorschriften», der Machbarkeit und den
   Assistenten.

   Ein Ergebnis: {id, gruppe, name, stand, wert, satz, z:[Zelle …], thema, fehlt:[Angabe …]}
     stand  'ist' festgestellt · 'ja' nötig · 'nein' nicht nötig · 'gut' eingehalten · 'schlecht' nicht eingehalten · 'offen' hängt von einer Angabe ab */
(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory(require('./vorschriften-kern.js'),require('./vorschriften-werte.js'));else root.TBA_VORSCHRIFTEN_PRUEFEN=factory(root.TBA_VORSCHRIFTEN,root.TBA_VORSCHRIFTEN_WERTE)})(typeof globalThis!=='undefined'?globalThis:this,function(K,W){
'use strict';
const s=v=>v===null||v===undefined?'':String(v),EPS=1e-6;
const zahl=v=>{if(typeof v==='number')return Number.isFinite(v)?v:null;const t=s(v).trim().replace(/\s/g,'').replace(/(?:m²|m2|m)$/i,'');if(!t)return null;const n=Number(/,/.test(t)?t.replace(/\./g,'').replace(',','.'):/^\d{1,3}(?:\.\d{3})+$/.test(t)?t.replace(/\./g,''):t);return Number.isFinite(n)?n:null};
const de=(n,k=2)=>Number(n).toLocaleString('de-DE',{minimumFractionDigits:k,maximumFractionDigits:k}),m=n=>de(n)+' m',qm=n=>(Math.abs(n-Math.round(n))<.05?Math.round(n).toLocaleString('de-DE').replace(/\./g,' '):de(n,1))+' m²',anz=(n,e,p)=>n+' '+(n===1?e:p);
const und=l=>l.length<2?l[0]||'':l.slice(0,-1).join(', ')+' und '+l[l.length-1];

// ---------- Angaben ----------
const NUTZUNG=Object.freeze([['wohnen','Wohnen'],['buero','Büro, Verwaltung'],['gewerbe','Praxis, Werkstatt, Gewerbe'],['laden','Laden'],['gast','Gaststätte'],['beherbergung','Hotel, Pension'],['kita','Kindertagesstätte'],['schule','Schule'],['versammlung','Versammlungsstätte']]);
// Was außer der Hauptnutzung im Haus sein kann, und wonach es zählt: [Frage, Einheit]
const MENGE=Object.freeze({buero:['Größter Büroraum','m²'],laden:['Verkaufsfläche','m²'],gast:['Gastplätze',''],beherbergung:['Betten',''],kita:['Kinder',''],versammlung:['Personen im größten Raum','']});
const GEBIETE=Object.freeze([['','nicht festgesetzt'],['WR','WR'],['WA','WA'],['WB','WB'],['MD','MD'],['MDW','MDW'],['MI','MI'],['MU','MU'],['MK','MK'],['GE','GE'],['GI','GI'],['SO','SO']]);
const PLAN=Object.freeze([['ja','ja, ohne Befreiung'],['befreiung','ja, mit Befreiung oder Ausnahme'],['nein','nein, oder es gibt keinen']]);
/* Jede Angabe: [Schlüssel, Art, kleinster, größter Wert]. Alles andere fällt weg. */
const FELDER=Object.freeze([['hoehe','zahl',0,400],['geschosse','ganz',1,120],['einheiten','ganz',1,2000],['wohnungen','ganz',0,2000],['groesste','zahl',1,200000],['summe','zahl',1,900000],['geschoss','zahl',1,200000],['bauhoehe','zahl',0,500],['bruestung','zahl',0,400],['garage','zahl',0,200000],['menge','zahl',0,1e6],['gastraum','zahl',0,1e5],['weit','zahl',0,2000],
  ['frei','wahr'],['gross','wahr'],['nutzung','wahl',NUTZUNG.map(x=>x[0])],['dazu','wahl',Object.keys(MENGE)],['plan','wahl',PLAN.map(x=>x[0])],['gebiet','wahl',GEBIETE.map(x=>x[0])]]);
function angaben(x){
  const a={};for(const [k,art,von,bis] of FELDER){const v=x?.[k];
    if(art==='wahr')a[k]=v===true||v==='ja'||v==='1'?true:v===false||v==='nein'||v==='0'?false:null;else if(art==='wahl')a[k]=von.includes(s(v))?s(v):'';
    else{const n=zahl(v);a[k]=n===null||n<von||n>bis?null:art==='ganz'?Math.round(n):n}}
  if(!a.nutzung)a.nutzung='wohnen';
  // In einem Wohnhaus ist jede Wohnung eine Nutzungseinheit; steht nur eine von beiden Zahlen da, gilt sie für beide.
  if(a.nutzung==='wohnen'&&!a.dazu){if(a.einheiten===null&&a.wohnungen!==null)a.einheiten=Math.max(1,a.wohnungen);if(a.wohnungen===null&&a.einheiten!==null)a.wohnungen=a.einheiten}
  if(a.nutzung!=='wohnen'&&a.wohnungen===null)a.wohnungen=0;
  if(a.einheiten===1){a.summe??=a.groesste;a.groesste??=a.summe}
  return a;
}
// Die Angaben als Satz, für Antworten und Übersichten
function inWorten(x){
  const a=angaben(x),l=[],name=(liste,k)=>liste.find(y=>y[0]===k)?.[1]||'',z=(k,t)=>{if(a[k]!==null)l.push(t(a[k]))};if(a.nutzung!=='wohnen')l.push(name(NUTZUNG,a.nutzung));
  z('hoehe',n=>'oberster Fußboden '+m(n)+' über dem Gelände');z('geschosse',n=>anz(n,'Geschoss','Geschosse'));if(a.wohnungen)z('wohnungen',n=>anz(n,'Wohnung','Wohnungen'));if(a.einheiten!==null&&a.einheiten!==a.wohnungen)z('einheiten',n=>anz(n,'Nutzungseinheit','Nutzungseinheiten'));
  z('groesste',n=>'größte Einheit '+qm(n));z('summe',n=>'zusammen '+qm(n));if(a.dazu)l.push('dazu '+name(NUTZUNG,a.dazu));if(a.menge!==null&&MENGE[a.dazu||a.nutzung])l.push(MENGE[a.dazu||a.nutzung][0]+' '+de(a.menge,0)+(MENGE[a.dazu||a.nutzung][1]?' m²':''));if([a.nutzung,a.dazu].includes('gast'))z('gastraum',n=>'Gasträume '+qm(n));
  z('garage',n=>'Garage '+qm(n));z('bruestung',n=>'oberste Brüstung '+m(n));if(a.frei===true)l.push('steht frei');if(a.plan)l.push(a.plan==='nein'?'kein Bebauungsplan oder nicht eingehalten':'Bebauungsplan '+(a.plan==='ja'?'ohne':'mit')+' Befreiung eingehalten');if(a.gebiet)l.push('Baugebiet '+a.gebiet);
  return gross1(l.join(', '));
}
/* Die Maße einer Machbarkeit (state.masse, aus machbarkeit-projekt.js) als Angaben; ohne i das Haus mit der höchsten Klasse, bei gleicher das höchste. */
const strengstes=m=>{const l=m?.haeuser||[];let i=0;l.forEach((x,j)=>{if((x.klasse||0)>(l[i].klasse||0)||(x.klasse||0)===(l[i].klasse||0)&&x.hoehe>l[i].hoehe)i=j});return i};
function ausStudie(m,i=strengstes(m)){
  const x=m?.haeuser?.[i];if(!x)return {};const a={nutzung:'wohnen',plan:m.plan,gebiet:m.gebiet,gross:m.gross===true?true:'',frei:x.frei};for(const k of ['hoehe','geschosse','wohnungen','groesste','summe','geschoss','bauhoehe'])a[k]=x[k];
  return Object.fromEntries(Object.entries(a).filter(([,v])=>v!==undefined&&v!==null&&v!==''));
}
// Für die Adresse: «hoehe:9.8,wohnungen:8,plan:ja» und zurück
const alsText=x=>{const a=angaben(x);return FELDER.map(([k])=>[k,x?.[k]===undefined||x?.[k]===null||x?.[k]===''?null:a[k]]).filter(([k,v])=>v!==null&&v!==''&&!(k==='nutzung'&&v==='wohnen')).map(([k,v])=>k+':'+(v===true?'ja':v===false?'nein':v)).join(',')};
const ausText=t=>Object.fromEntries(s(t).split(',').map(p=>{const i=p.indexOf(':');return [p.slice(0,i).trim(),p.slice(i+1).trim()]}).filter(([k,v])=>FELDER.some(f=>f[0]===k)&&v));
/* Maße, wie jemand sie schreibt oder diktiert: «Viergeschossiges Wohnhaus, 8 Wohnungen, oberster Fußboden 9,60 m, größte Wohnung 140 m², WA, ohne Befreiung».
   Genommen wird nur, was eindeutig ist; was zwei Dinge heißen kann, steht in unklar. nur: Der Text besteht aus nichts anderem; rest: der Text ohne die Maße. */
const IN_ZAHL=Object.freeze({ein:1,zwei:2,drei:3,vier:4,'fünf':5,sechs:6,sieben:7,acht:8,neun:9,zehn:10,elf:11,'zwölf':12}),ZAHLEN_AB_2=Object.keys(IN_ZAHL).slice(1).join('|'),re=x=>new RegExp(x,'iu');
// «ein Geschoss mehr» ist keine Angabe zum Haus, «eingeschossig» schon
const ANZ='(?<![\\p{L}\\d.,])(\\d{1,4}|'+ZAHLEN_AB_2+')',AUCH_EIN='(?<![\\p{L}\\d.,])(\\d{1,3}|ein|'+ZAHLEN_AB_2+')[- ]?',GROSS='(\\d{1,3}(?:\\.\\d{3})+|\\d+(?:[.,]\\d+)?)\\s*',ENDE='(?!\\p{L})',wieviel=x=>IN_ZAHL[s(x).toLowerCase()]??Number(x);
const IN_STUECK=[['geschosse',re(ANZ+'\\s*(?:oberirdische[rn]?\\s+)?(?:geschosse?n?|etagen|stockwerken?)'+ENDE)],['geschosse',re(AUCH_EIN+'geschossig')],['wohnungen',re(ANZ+'\\s*(?:wohnungen|wohnung|wohneinheiten?|whg|we)'+ENDE)],['wohnungen',re(AUCH_EIN+'familienhaus')],['einheiten',re(ANZ+'\\s*(?:nutzungseinheiten?|einheiten|ne)'+ENDE)]];
// [Feld, Einheit, Worte]: Das Maß steht hinter den Worten oder davor («Garage 45 m²», «45 m² Garage»).
const IN_MASS=[['hoehe','m','(?=.*(?:oberste|höchste|letzte)[rnms]?(?!\\p{L}))(?=.*(?:fu(?:ß|ss)b[oö]den|ok\\s?ff|geschoss))(?!.*brüstung).*?'],['bauhoehe','m','(?:first|gebäude|gesamt|bau)höhe|höhe der (?:ganzen )?anlage'],['bruestung','m','oberste[rn]? (?:fenster)?brüstung'],
  ['groesste','m²','(?:größte|groesste)[rnms]? (?:wohnung|wohneinheit|nutzungseinheit|einheit|we|ne)'],['summe','m²','bgf|brutto-?grundfläche|zusammen|insgesamt|gesamtfläche'],['geschoss','m²','(?<!brutto-?)grundfläche|größte[sn]? geschoss'],['garage','m²','(?:tief|mittel|gro(?:ß|ss)|klein)?garage']]
  .map(([k,e,wort])=>{const n=GROSS+(e==='m'?'m(?![²\\p{L}])':'m²');return [k,re('(?<!\\p{L})(?:'+wort+')[^\\d]{0,30}?'+n),k==='hoehe'?null:re('(?<![\\d.,])'+n+'\\s+(?:'+wort+')')]});
const IN_MENGE=[['laden',re('verkaufsfläche[^\\d]{0,20}?'+GROSS+'m²')],['laden',re('(?<![\\d.,])'+GROSS+'m²\\s+verkaufsfläche')],['gast',re(ANZ+'\\s*(?:gast|sitz)plätze')],['beherbergung',re(ANZ+'\\s*(?:gäste)?betten')],['kita',re(ANZ+'\\s*kindern?'+ENDE)],['versammlung',re(ANZ+'\\s*(?:besucher|personen)')],['buero',re('größte[rn]? büro(?:raum)?[^\\d]{0,20}?'+GROSS+'m²')]];
const IN_NUTZUNG=[['wohnen','wohn(?:haus|gebäude|ung|en(?!\\p{L})|einheit)|familienhaus|(?<!\\p{L})(?:efh|mfh|zfh|dhh)(?!\\p{L})|doppelhaus|reihenhaus'],['kita','(?<!\\p{L})kita|kindergarten|kindertages'],['schule','(?<!\\p{L})schul(?:e|haus|gebäude)(?!\\p{L})'],['beherbergung','hotel|(?<!\\p{L})pension(?!\\p{L})|beherbergung'],['gast','gaststätte|gastr[aä]um|restaurant|wirtshaus|(?<!\\p{L})café'],['laden','(?<!\\p{L})(?:laden|läden|supermarkt)(?!\\p{L})|verkaufs(?:stätte|fläche)|einzelhandel'],
  ['versammlung','versammlungsstätte|(?<!\\p{L})(?:konzert|veranstaltungs)saal'],['buero','(?<!\\p{L})büro|verwaltungsgebäude'],['gewerbe','(?<!\\p{L})(?:arzt)?praxis|werkstatt|gewerbe(?!gebiet)']].map(([k,x])=>[k,re(x)]);
const IN_GEBIET=[['WA','allgemeine[snm]? wohngebiet'],['WR','reine[snm]? wohngebiet'],['MDW','dörfliche[snm]? wohngebiet'],['MD','dorfgebiet'],['MI','mischgebiet'],['MU','urbane[snm]? gebiet'],['MK','kerngebiet'],['GE','gewerbegebiet'],['GI','industriegebiet']].map(([k,x])=>[k,re(x)]);
// Worte, die eine Beschreibung des Hauses ausmachen; steht etwas anderes da, ist es eine Frage zu einer Sache.
const BESCHREIBT=re('^(?:\\p{L}|ca|etwa|rund|jeweils|je|zu|zum|der|die|das|den|dem|des|ein(?:e[rnms]?)?|im|in|am|an|auf|bei|für|von|vom|bis|über|unter|mit|und|sowie|plus|auch|ohne|kein(?:en)?|nach|hat|haben|ist|sind|liegt|wird|neue[rs]?|unser(?:e[mnrs]?)?|dieses?|bitte|prüfen?|'+ZAHLEN_AB_2+
  '|\\p{L}*(?:haus|hauses|häuser|gebäudes?|geschoss(?:e[ns]?|ige[mnrs]?|ig)?|wohnung(?:en)?|einheit(?:en)?|garage|garagen|brüstung|höhe|fläche|gebiets?|stätte|büro|raum|räumen?|hälfte)|entwurf|projekt|oberirdische?[rn]?|oberste[mnrs]?|höchste[mnrs]?|letzte[mnrs]?|größte[mnrs]?|groesste[mnrs]?|fu(?:ß|ss)b[oö]dens?|okff|ok|ff|gelände[s]?|etagen|stockwerken?|bgf|brutto|zusammen|insgesamt|whg|we|ne|efh|mfh|zfh|dhh|dg|sg|st|laden|läden|supermarkt|einzelhandel|kita|kindergarten|hotel|pension|restaurant|café|schule|praxis|werkstatt|gewerbe|betten|kindern?|gastplätze|sitzplätze|besucher|personen|bebauungsplan|bplan|plan|befreiung|ausnahme|eingehalten|freistehend(?:e[mnrs]?)?|allgemeine[mns]?|reine[mns]?|dörfliche[mns]?|urbane[mns]?|w[rab]|m[idku]|mdw|g[ei]|so)$');
function ausWorten(text){
  const t=s(text).replace(/[\u00a0\u202f]/g,' ').replace(/(?<!\p{L})(?:qm|m2|quadratmetern?)(?!\p{L})/giu,'m²').replace(/(?<!\p{L})metern?(?!\p{L})/giu,'m').replace(/(\d+)\s*m\s+(\d{2})(?!\d|[.,]\d|\s*(?:m|%|°|cm|we|ne|wohn|nutz|einheit|geschoss|ober|etage|betten|kinder|personen|besucher|gast|sitz))/giu,'$1,$2 m'),w={},unklar=[],setz=(k,v)=>{if(w[k]===undefined&&v!==null&&v!==''&&!Number.isNaN(v))w[k]=v};
  const roh=/(?:^|[\s(])((?:[a-z]+:[^,\s]+)(?:,\s?[a-z]+:[^,\s]+)*)/.exec(t);if(roh)Object.assign(w,angabenRoh(ausText(roh[1])));
  // «3 Einheiten zu je 380 m²»: jede so groß, zusammen das Dreifache
  const je=re(ANZ+'\\s*(wohnungen|wohneinheiten|we|nutzungseinheiten|einheiten|ne)\\s*(?:mit|zu|von)?\\s*(?:je|jeweils|à)\\s*(?:ca\\.?\\s*|etwa\\s*|rund\\s*)?'+GROSS+'m²').exec(t);if(je){setz(/^w/i.test(je[2])?'wohnungen':'einheiten',wieviel(je[1]));setz('groesste',zahl(je[3]));setz('summe',Math.round(wieviel(je[1])*zahl(je[3])*100)/100)}
  // «E+1+D», wie es in Plänen steht; «3 Vollgeschosse und Staffelgeschoss»
  const e=/(?<![\p{L}\d+])E\s?\+\s?(\d)(\s?\+\s?(?:DG|D|SG|St|S)(?!\p{L}))?/u.exec(t),dach=re(ANZ+'\\s*(?:geschossen?|vollgeschossen?(?:\\s+mit)?)\\s*(?:und|\\+|plus|(?<=mit))\\s*(?:einem?\\s+|ein\\s+)?(?:ausgebaute[mns]?\\s+)?(?:staffel|dach|terrassen)geschoss').exec(t);
  if(e)setz('geschosse',1+Number(e[1])+(e[2]?1:0));if(dach)setz('geschosse',wieviel(dach[1])+1);if(/einliegerwohnung/i.test(t))setz('wohnungen',2);
  for(const x of t.replace(/(garage|fläche|einheit|wohnung|geschoss|bgf)\s+mit\s+(?=(?:ca\.?\s*|etwa\s*|rund\s*)?\d)/giu,'$1 ').split(/[;\n]|,(?!\d)|(?<!\p{L})(?:und|mit|sowie)(?!\p{L})/iu)){
    const vorn=/^\s*(?:ca\.?|etwa|rund)?\s*\d/i.test(x),einzeln=(x.match(/\d\s*m(?!\p{L})/gu)||[]).length<2;
    for(const [k,r] of IN_STUECK){const m=r.exec(x);if(m)setz(k,wieviel(m[1]))}
    for(const [k,nach,vor] of IN_MASS){const m=vorn&&vor?vor.exec(x)||(einzeln?nach.exec(x):null):nach.exec(x)||(einzeln&&vor?vor.exec(x):null);if(m)setz(k,zahl(m[1]))}
  }
  {const g=re('(?<!\\p{L})gast(?:raum|räumen?)[^\\d]{0,20}?'+GROSS+'m²').exec(t)||re('(?<![\\d.,])'+GROSS+'m²\\s+gast(?:raum|räume)').exec(t);if(g)setz('gastraum',zahl(g[1]))}
  if(/(?<!\p{L})(?:efh|dhh)(?!\p{L})|doppelhaushälfte/iu.test(t))setz('wohnungen',1);if(/(?<!\p{L})zfh(?!\p{L})/iu.test(t))setz('wohnungen',2);
  // Die Nutzung: Steht neben den Wohnungen noch etwas anderes da, ist es ein Wohnhaus mit etwas dazu.
  const mengen=IN_MENGE.map(([k,r])=>[k,r.exec(t)]).filter(x=>x[1]).map(([k,m])=>[k,/^\p{L}/u.test(m[1])?wieviel(m[1]):zahl(m[1])]),arten=new Set([...IN_NUTZUNG.filter(([,r])=>r.test(t)).map(x=>x[0]),...mengen.map(x=>x[0]),...(w.wohnungen?['wohnen']:[])]),andere=[...arten].filter(k=>k!=='wohnen'),mit=andere.find(k=>mengen.some(x=>x[0]===k))||andere[0];
  if(arten.has('wohnen')){setz('nutzung','wohnen');if(MENGE[mit]&&mit!=='versammlung')setz('dazu',mit)}else setz('nutzung',mit||'');const menge=mengen.find(([k])=>k===(w.dazu||w.nutzung));if(menge)setz('menge',menge[1]);
  setz('plan',/(?:kein|ohne)(?:en)? (?:gültigen )?(?:bebauungsplan|b-?plan)|unbeplant|innenbereich|§ ?34(?!\d)/i.test(t)?'nein':/mit (?:einer )?(?:befreiung|ausnahme)|befreiung(?:en)? (?:nötig|erforderlich|beantragt)/i.test(t)?'befreiung':/ohne (?:befreiung|ausnahme)|(?:bebauungsplan|b-?plan) (?:ist |wird )?eingehalten/i.test(t)?'ja':'');
  setz('gebiet',/(?<![\p{L}\d-])(WR|WA|WB|MDW|MD|MI|MU|MK|GE|GI|SO)(?![\p{L}\d])/u.exec(t)?.[1]||IN_GEBIET.find(([,r])=>r.test(t))?.[0]||'');if(/frei ?stehend|steht frei(?!\p{L})/iu.test(t))setz('frei',true);else if(/reihenhaus|doppelhaus|baulücke/i.test(t))setz('frei',false);
  // «Höhe 9,80 m», oder ein Maß, bei dem gar nichts steht: Es könnte auch der First sein.
  const hoch=/(?<!\p{L}|lichte[rn]? )(höhe[^\d,;]{0,20}?)(\d+(?:[.,]\d+)?)\s*m(?![²\p{L}])/iu.exec(t)||/(?:^|;|,(?!\d)|(?<!\p{L})bei)(\s*)(\d+(?:[.,]\d+)?)\s*m(?![²\p{L}])\s*(?=$|[;.,]|und(?!\p{L}))/iu.exec(t)||/(\s)(\d+(?:[.,]\d+)?)\s*m\s*$/u.exec(t),voll=re(ANZ+'\\s*vollgeschosse?').exec(t);
  if(hoch&&(hoch[1].trim()||zahl(hoch[2])>=2.5)&&w.hoehe===undefined&&w.bauhoehe===undefined&&w.bruestung===undefined)unklar.push('«'+hoch[0].replace(/^[,;\s]+/,'').trim()+'»: Gebraucht wird die Höhe des obersten Fußbodens über dem Gelände, nicht die von First oder Traufe.');
  if(voll&&w.geschosse===undefined)unklar.push('«'+voll[0]+'»: Gezählt werden alle oberirdischen Geschosse, auch Dach- und Staffelgeschoss.');
  const rest=[...IN_STUECK.map(x=>x[1]),re('(?<!\\p{L})(?:oberste|höchste|letzte)[rnms]?\\s+(?:fu(?:ß|ss)b[oö]dens?|geschoss(?:es)?)'+ENDE),re('(?<![\\p{L}\\d.,])'+GROSS+'(?:m²|m(?!\\p{L}))')].reduce((x,r)=>x.replace(new RegExp(r.source,'giu'),' '),t).replace(/\s+/g,' ').replace(/ ?,(?: ?,)*/g,',').replace(/(?:[\s,]|(?<!\p{L})(?:bei|mit|und|ab|von|für|im|in|ein|einem|dem|der))+$/iu,'').replace(/^[\s,]+/,'');
  const werte=angabenRoh(w);return {werte,unklar,rest,nur:Object.keys(werte).length>0&&(t.replace(/[a-z]+:\S+/g,' ').match(/\p{L}+/gu)||[]).every(x=>BESCHREIBT.test(x))};
}
// Genug für eine Antwort am Haus: die Höhe, oder zwei andere Maße
const genug=w=>w.hoehe!==undefined||Object.values(w).filter(v=>typeof v==='number').length>1;

// ---------- Die Zahlen eines Landes ----------
const ZEILE=new Map(W.WERTE.map(w=>[w.id,w])),LAENDER=W.LAENDER;
function zellen(w,land){
  const c=w?.je[land];if(!c)return [];return (Array.isArray(c[0])?c:[c]).map(([ref,satz,zahlen,...anker])=>({...K.stelle(ref,land),satz,zahlen,anker,land}));
}
/* Die Zahlen eines Landes zu einem Thema als Sätze («Aufzug: über drei oberirdische Geschosse …»), in der Form der Sätze aus vorschriften-themen.js: für
   Länder, zu denen es dort keine Kurzfassungen gibt. */
const hatThema=t=>W.WERTE.some(w=>w.thema===t),saetze=(thema,land)=>W.WERTE.filter(w=>w.thema===thema).flatMap(w=>zellen(w,land).map(z=>({...z,zeile:w.id,satz:w.name+': '+z.satz})));
/* Alle Zellen, wie die Zeilen der Themen: für den Lauf in der Nacht und zum Laden. */
const alleZellen=(laender=LAENDER)=>[...W.WERTE.flatMap(w=>laender.flatMap(l=>zellen(w,l).map(z=>({...z,zeile:w.id})))),...FEST.filter(z=>z.v.startsWith('bund-')||laender.includes(z.v.slice(0,2).toUpperCase())).map(z=>({...z,ab:'',bis:'',zeile:'fest'}))];
const gebraucht=(laender=LAENDER)=>{const r=new Map();for(const z of alleZellen(laender)){if(!r.has(z.v))r.set(z.v,new Set());r.get(z.v).add(z.s)}return r};
/* → id → {id, name, thema, z, stand, zahlen}; null: Dieses Land hat dazu keine Zelle. zahlen ist null, wenn der Anker nicht mehr im Wortlaut steht.
   teile: Map 'by-baybo 36' → Teil, wie K.pruefe sie braucht; ohne sie wird nicht am Wortlaut geprüft. tag: der Tag, für den gerechnet wird. */
function buch({land,tag,heute=tag,teile=null,koepfe=null}){
  const da=new Map();
  return id=>{
    if(da.has(id))return da.get(id);const w=ZEILE.get(id),l=zellen(w,land),z=l.find(z=>(!z.ab||z.ab<=tag)&&(!z.bis||tag<z.bis));let r=null;
    if(z){const p=teile?K.pruefe(z,teile,heute,koepfe?.get(z.v)||''):'gilt',tot=p==='weg'||p==='fehlt';r={id,name:w.name,thema:w.thema,z,stand:p,zahlen:tot?null:z.zahlen}}
    da.set(id,r);return r;
  };
}

// ---------- Einordnung ----------
/* Gebäudeklasse → {von, bis, fehlt}; von===bis: sicher. */
function klasse(a,w){
  const g=w('klasse')?.zahlen;if(!g)return null;const h=a.hoehe,r=(von,bis,...fehlt)=>({von,bis,fehlt});
  // Ohne die Höhe steht nur die Untergrenze: Mehr als zwei Einheiten oder 400 m² sind nie Klasse 1 oder 2.
  const viel=a.einheiten>g.einheiten||a.groesste>g.einheit+EPS||a.summe>g.einheit+EPS;if(h===null)return r(viel?3:1,5,'hoehe');if(h>g.mittel+EPS)return r(5,5);
  if(h>g.klein+EPS){
    if(a.groesste!==null&&a.groesste<=g.einheit+EPS||a.summe!==null&&a.summe<=g.einheit+EPS||g.geschoss&&a.geschoss!==null&&a.geschoss<=g.einheit+EPS)return r(4,4);
    // Nordrhein-Westfalen zählt die Fläche einer Einheit in einem Geschoss: Eine über zwei Ebenen kann größer sein.
    return a.groesste===null?r(4,5,'groesste'):g.geschoss&&a.geschosse!==1?r(4,5,'geschoss'):r(5,5);
  }
  if(viel)return r(3,3);
  const klein=a.summe!==null||a.groesste!==null&&a.einheiten!==null&&a.groesste*a.einheiten<=g.einheit+EPS;
  if(a.einheiten===null)return r(1,3,'einheiten');if(!klein)return r(1,3,'summe');
  return a.frei===null?r(1,2,'frei'):a.frei?r(1,1):r(2,2);
}
const klassenText=k=>k.von===k.bis?s(k.von):k.bis-k.von===1?k.von+' oder '+k.bis:k.von+' bis '+k.bis;
// Alle Klassen, die nach den Angaben noch möglich sind
const moeglich=k=>k?Array.from({length:k.bis-k.von+1},(_,i)=>k.von+i):[1,2,3,4,5];
const istWohnhaus=a=>a.nutzung==='wohnen'&&!a.dazu;
/* Sonderbau → {ist:true|false|null, gruende:[[Satz, Zelle]], fehlt, zellen, klein}. false heißt: nach diesen Angaben keiner; bei anderen Nutzungen gibt es
   weitere Fälle. klein (Nordrhein-Westfalen): Die Liste nennt nur die großen; ob dieses Haus einer der kleineren ist, weiß hier niemand. */
function sonderbau(a,w){
  const gruende=[],fehlt=[],gesehen=[],hoch=w('hochhaus'),hoehe=w('bauhoehe'),gr=w('geschoss'),gar=w('grossgarage'),wohnhaus=istWohnhaus(a);let offen=null;
  if(hoch?.zahlen){gesehen.push(hoch);if(a.hoehe===null)fehlt.push('hoehe');if(a.hoehe>hoch.zahlen.hoehe+EPS)gruende.push(['Hochhaus: Der oberste Fußboden liegt über '+hoch.zahlen.hoehe+' m',hoch])}
  if(hoehe?.zahlen&&a.bauhoehe>hoehe.zahlen.hoehe+EPS)gruende.push(['höher als '+hoehe.zahlen.hoehe+' m',hoehe]);
  if(gar?.zahlen&&a.garage>gar.zahlen.flaeche+EPS)gruende.push(['eine Garage über '+qm(gar.zahlen.flaeche),gar]);
  // Ab 2027 dürfen erdgeschossige Läden in Bayern größer sein als andere Geschosse.
  const ebene=gr?.zahlen?.laden&&a.nutzung==='laden'&&a.geschosse===1?gr.zahlen.laden:gr?.zahlen?.flaeche;
  if(ebene&&!wohnhaus&&a.geschoss>ebene+EPS){if(a.nutzung!=='wohnen')gruende.push(['ein Geschoss über '+qm(ebene),gr]);else offen=['Ein Geschoss hat mehr als '+qm(ebene)+': Sonderbau, wenn das Haus nicht mehr als Wohngebäude gilt.',gr]}
  for(const [art,neben] of [[a.nutzung,false],[a.dazu,true]]){
    if(!art||art==='wohnen')continue;const id=ZEILE_ZU[art],c=w(id),z=c?.zahlen;if(!c)continue;gesehen.push(c);if(!z)continue;
    const menge=neben||!a.dazu?a.menge:null,ganz=neben?null:a.summe;
    if(z.immer){gruende.push([c.name,c]);continue}
    if(z.alle){if(neben)continue;if(ganz===null)fehlt.push('summe');else if(ganz>z.alle+EPS)gruende.push([c.name+' über '+qm(z.alle),c]);continue}
    // Hessen: Es zählt nur, was außerhalb des Erdgeschosses liegt; bei Gaststätten die Fläche der Gasträume, auch unten.
    if(z.oben){
      const eg=a.geschosse===1;if(eg&&id!=='gast')continue;if(id==='kita'){offen??=['Sonderbau, wenn sich Kinder auch außerhalb des Erdgeschosses aufhalten.',c];continue}
      const n=id==='gast'?a.gastraum:menge;if(n===null)fehlt.push(id==='gast'?'gastraum':'menge');
      else if(id==='gast'?n>z.flaeche+EPS:false)gruende.push(['Gasträume über '+qm(z.flaeche),c]);
      else if(!eg&&n>(id==='gast'?z.oben:z.raum)+EPS)offen??=[id==='gast'?'Sonderbau, wenn die Gasträume außerhalb des Erdgeschosses zusammen mehr als '+qm(z.oben)+' haben.':'Sonderbau, wenn der Raum über '+qm(z.raum)+' nicht im Erdgeschoss liegt.',c];continue;
    }
    const grenze=z.eben&&a.geschosse===1?z.eben:z.raum??z.flaeche??z.plaetze??z.betten??z.kinder??z.personen??z.besucher;
    if(menge===null)fehlt.push('menge');else if(menge>grenze+EPS)gruende.push([({buero:'ein Büroraum über '+qm(grenze),laden:'mehr als '+qm(grenze)+' Verkaufsfläche',gast:'mehr als '+grenze+' Gastplätze',betten:'mehr als '+grenze+' Betten',kita:'mehr als '+grenze+' Kinder',versammlung:'ein Raum für mehr als '+grenze+(z.personen?' Personen':' Besucher')})[id],c]);
  }
  const ist=gruende.length?true:fehlt.length||offen?null:false;return {ist,gruende,fehlt:[...new Set(fehlt)],zellen:gesehen,offen:ist===null?offen:null,klein:ist!==true&&!wohnhaus?w('kleinsonder'):null};
}
/* Verfahren → {art:'frei'|'vereinfacht'|'voll'|null, moeglich, fehlt, klein, garage}. Die Freistellung setzt voraus, dass der Plan ohne Befreiung eingehalten ist. */
function verfahren(a,w,kl,so){
  const frei=w('frei')?.zahlen,ver=w('vereinfacht')?.zahlen,l=moeglich(kl),wohnen=istWohnhaus(a),alle=x=>!x||l.every(k=>x.includes(k)),einige=x=>!x||l.some(k=>x.includes(k));
  if(!frei||!ver)return null;if(so.ist===true)return {art:'voll',fehlt:[]};
  // Mecklenburg-Vorpommern: Wird der Brandschutznachweis geprüft, und das wird er bei einer Mittelgarage, bleibt nur das volle Verfahren.
  if(ver.garage&&a.garage>ver.garage+EPS)return {art:'voll',fehlt:[],garage:true};
  if(!a.plan)return {art:null,fehlt:['plan']};
  const passt=f=>f(frei.klassen)&&(!frei.nur||wohnen&&f(frei.nur))&&(!frei.sonst||wohnen||f(frei.sonst))&&!(frei.ohne||[]).some(n=>n===a.nutzung||n===a.dazu),dann=f=>f(ver.klassen)&&(!ver.plan||a.plan==='ja')&&(!ver.wohnen||wohnen);
  const offen=so.ist===null?so.fehlt:kl&&kl.von!==kl.bis?kl.fehlt:[];
  // Hessen bis Ende 2030 und Brandenburg ab 2027 stellen auch im Innenbereich frei (§ 34 BauGB); ob das Grundstück dort liegt und das Haus sich einfügt, weiß hier niemand.
  // Berlin tut es nach einem planungsrechtlichen Bescheid (§ 75 Abs. 2): Ohne ihn bleibt es beim vereinfachten Verfahren.
  const innen=w('innen');if(a.plan==='nein'&&innen?.zahlen&&!innen.zahlen.bescheid&&(!innen.zahlen.wohnen||wohnen)&&so.ist!==true&&passt(einige))return {art:null,moeglich:'frei',innen,fehlt:offen};
  if(a.plan==='ja'||a.plan==='befreiung'&&frei.befreiung){if(so.klein&&passt(einige))return {art:null,moeglich:'frei',klein:so.klein,fehlt:offen};if(so.ist===false&&passt(alle))return {art:'frei',fehlt:[]};if(passt(einige))return {art:null,moeglich:'frei',fehlt:offen}}
  if(so.ist===false&&dann(alle))return {art:'vereinfacht',fehlt:[],klein:so.klein,bescheid:a.plan==='nein'&&innen?.zahlen?.bescheid?innen:null};if(dann(einige))return {art:null,moeglich:'vereinfacht',fehlt:offen};return {art:'voll',fehlt:[]};
}
/* Wonach eine Nutzung hier zählt: [Frage, Einheit], oder null, wo das Land keine Zahl nennt oder eine andere Angabe nimmt (alle Büroflächen, die Gasträume). */
const ZEILE_ZU=Object.freeze({buero:'buero',laden:'laden',gast:'gast',beherbergung:'betten',kita:'kita',schule:'schule',versammlung:'versammlung',gewerbe:'gewerbebau'});
const zaehlt=(art,w)=>{const z=w(ZEILE_ZU[art])?.zahlen;return !MENGE[art]||z&&(z.alle||z.immer||art==='gast'&&z.flaeche||art==='kita'&&!z.kinder)?null:MENGE[art]};
const FRAGT=Object.freeze({hoehe:'die Höhe des obersten Fußbodens',groesste:'die Größe der größten Einheit',einheiten:'die Zahl der Nutzungseinheiten',summe:'die Fläche aller Einheiten',frei:'die Angabe, ob das Haus freisteht',plan:'die Angabe zum Bebauungsplan',geschosse:'die Zahl der Geschosse',wohnungen:'die Zahl der Wohnungen',geschoss:'die Fläche des größten Geschosses',gastraum:'die Fläche der Gasträume'});
const KLEIN='Auch kleinere Anlagen besonderer Nutzung sind Sonderbauten; eine Liste dafür nennt das Gesetz nicht.';
const FRAGTMENGE=Object.freeze({buero:'die Größe des größten Büroraums',laden:'die Verkaufsfläche',gast:'die Zahl der Gastplätze',beherbergung:'die Zahl der Betten',kita:'die Zahl der Kinder',versammlung:'die Zahl der Besucher'});
const fehltSatz=(l,a={})=>{const q=[...new Set(l)].map(k=>k==='menge'?FRAGTMENGE[a.dazu||a.nutzung]||'die Zahl zur Nutzung':FRAGT[k]||k);return q.length?(q.length>1?'Es fehlen ':'Es fehlt ')+und(q)+'.':''};

/* Alles, was aus den Angaben folgt. → {klasse, sonderbau, verfahren, ergebnisse, geaendert:[Namen der Zeilen, deren Wortlaut sich geändert hat]} */
function pruefen(x,o){
  const a=angaben(x),alle=buch(o),anders=new Set(),w=id=>{const c=alle(id);if(c&&!c.zahlen)anders.add(c.name);return c},out=[],neu=(id,gruppe,name,stand,wert,satz,z,mehr={})=>{const l=z.filter(Boolean);out.push({id,gruppe,name,stand,wert,satz:s(satz),z:l.map(c=>c.z),thema:mehr.thema||l[0]?.thema||'',fehlt:mehr.fehlt||[]})};
  const kc=w('klasse');if(!kc)return {klasse:null,sonderbau:null,verfahren:null,ergebnisse:[],geaendert:[],angaben:a};
  const kl=klasse(a,w),so=sonderbau(a,w),l=moeglich(kl),sicher=kl&&kl.von===kl.bis,wohnhaus=istWohnhaus(a),klein=l.every(k=>k<=2),gross=l.every(k=>k>=3),g=kc.zahlen||{};
  // ----- Einordnung
  if(!kl)neu('klasse','einordnung','Gebäudeklasse','offen','','Der Wortlaut hat sich geändert.',[kc]);
  else if(a.hoehe===null)neu('klasse','einordnung','Gebäudeklasse','offen','offen',fehltSatz(['hoehe']),[kc],{fehlt:kl.fehlt});
  else{
    const teile=['Oberster Fußboden '+m(a.hoehe)+' über dem Gelände'];
    if(a.hoehe<=g.mittel+EPS&&a.hoehe>g.klein+EPS&&a.groesste!==null)teile.push('größte Einheit '+qm(a.groesste));else if(a.hoehe<=g.klein+EPS&&a.einheiten!==null)teile.push(anz(a.einheiten,'Einheit','Einheiten')+(a.summe!==null&&a.einheiten<=g.einheiten?' mit zusammen '+qm(a.summe):''));if(sicher&&kl.von<=2)teile.push(kl.von===1?'freistehend':'nicht freistehend');
    const naechste=[g.klein,g.mittel].find(q=>Math.abs(a.hoehe-q)<=.3+EPS),d=naechste===undefined?0:Math.abs(naechste-a.hoehe);
    const knapp=naechste===undefined?'':d<EPS?' Genau an der Grenze von '+naechste+' m: Das Gelände im Mittel genau bestimmen.':a.hoehe<naechste?' Nur '+m(d)+' unter der Grenze von '+naechste+' m: Das Gelände im Mittel genau bestimmen.':' '+m(d)+' über der Grenze von '+naechste+' m.';
    const teilbar=g.teile&&sicher&&kl.von===5&&a.hoehe<=g.mittel+EPS?' Gebäudeklasse 4, wenn die Einheit in Teile bis '+qm(g.einheit)+' mit eigenen Rettungswegen getrennt ist.':'',jeEbene=kl.fehlt.includes('geschoss');
    const roh=g.roh&&naechste!==undefined?' Gemessen wird bis zum Rohfußboden: Er liegt um den Bodenaufbau tiefer als der fertige.':'';
    neu('klasse','einordnung','Gebäudeklasse',sicher?'ist':'offen',klassenText(kl),teile.join(', ')+'.'+teilbar+(sicher?'':jeEbene?' Gebäudeklasse 4, wenn keine Einheit in einem Geschoss mehr als '+qm(g.einheit)+' hat.':' '+fehltSatz(kl.fehlt,a))+knapp+roh,[kc],{fehlt:kl.fehlt});
  }
  {const z=so.gruende.length?so.gruende.map(x=>x[1]):[...so.zellen,so.offen?.[1],so.klein],nrw=w('kleinsonder'),raum=w('versammlung')?.zahlen,mehrere=[a.nutzung,a.dazu].includes('versammlung')&&raum?.besucher&&!so.gruende.length?' Mehrere Räume mit einem gemeinsamen Rettungsweg zählen zusammen: Sonderbau ab mehr als '+raum.besucher+' Besuchern.':'';
    neu('sonderbau','einordnung','Sonderbau',so.ist===true?'ja':so.ist===null||so.klein?'offen':'nein',so.ist===true?nrw?'großer Sonderbau':'ja':so.ist===null?'offen':so.klein?'kein großer':'nein',so.ist===true?gross1(und(so.gruende.map(x=>x[0])))+'.':so.ist===null?[so.offen?.[0],fehltSatz(so.fehlt,a)].filter(Boolean).join(' '):so.klein?KLEIN+mehrere:wohnhaus?'Wohngebäude bis '+(w('hochhaus')?.zahlen?.hoehe||22)+' m.':'Nach diesen Angaben. Die Liste der Vorschrift nennt weitere Fälle.'+mehrere,[...new Set(z.filter(Boolean))],{thema:'sonderbau',fehlt:so.fehlt})}
  const vf=verfahren(a,w,kl,so),name=s(w('frei')?.zahlen?.name),beginn=w('beginn');
  if(vf){
    const start=beginn?.zahlen?' Baubeginn nach '+beginn.z.satz+'.':'',keine=(/ung$/.test(name)?'keine ':'kein ')+name,f=w('frei'),v=w('vereinfacht'),e=w('entscheidung');
    if(vf.art==='frei')neu('verfahren','einordnung','Verfahren','ist',name+' möglich',(a.plan==='befreiung'?'Im Bebauungsplan, sobald die Befreiung erteilt ist. Die Erschließung muss gesichert sein.':s(f.zahlen.wenn))+start,[f,beginn],{thema:'verfahren'});
    else if(vf.art==='vereinfacht')neu('verfahren','einordnung','Verfahren','ist','Vereinfachtes Verfahren',(vf.bescheid?'Ohne Bebauungsplan wird das Haus nur freigestellt, wenn ein planungsrechtlicher Bescheid es vorher insgesamt für zulässig erklärt.':a.plan==='nein'?'Ohne Bebauungsplan gibt es '+keine+'.':a.plan==='befreiung'?'Mit einer Befreiung oder Ausnahme gibt es '+keine+'.':s(f?.zahlen?.grenze))+(vf.klein?' Ist das Haus ein kleinerer Sonderbau, prüft das Amt auch den Brandschutz.':''),[v,vf.bescheid,vf.klein],{thema:'verfahren'});
    else if(vf.art==='voll')neu('verfahren','einordnung','Verfahren','ist','Baugenehmigungsverfahren',so.ist?'Weil es ein Sonderbau ist: Das Amt prüft auch die Bauordnung.':vf.garage?'Weil bei dieser Garage der Brandschutznachweis geprüft wird: Das Amt prüft auch die Bauordnung.':(v?.zahlen?.grenze?v.zahlen.grenze+' ':'')+'Das Amt prüft auch die Bauordnung.',vf.garage?[v,w('brandschutz'),w('voll')]:so.ist?[w('voll')]:[w('voll'),v],{thema:'verfahren'});
    else if(vf.innen)neu('verfahren','einordnung','Verfahren','offen',name+' oder vereinfachtes Verfahren',['Im Innenbereich ist das Haus freigestellt, wenn es nach § 34 BauGB zulässig ist'+(vf.innen.zahlen.wohnen?' und keine Abweichung braucht':'')+'; sonst gilt das vereinfachte Verfahren.',so.offen?.[0],fehltSatz(vf.fehlt,a)].filter(Boolean).join(' '),[vf.innen,v],{thema:'verfahren',fehlt:vf.fehlt});
    else if(vf.klein)neu('verfahren','einordnung','Verfahren','offen',name+' oder vereinfachtes Verfahren','Freigestellt ist das Haus nur, wenn es kein Sonderbau ist. '+KLEIN+' Ist es einer, prüft das Amt im vereinfachten Verfahren auch den Brandschutz.'+(vf.fehlt.length?' '+fehltSatz(vf.fehlt,a):''),[f,vf.klein,v],{thema:'verfahren',fehlt:vf.fehlt});
    else neu('verfahren','einordnung','Verfahren','offen','offen',[vf.moeglich?(vf.moeglich==='frei'?name:'Das vereinfachte Verfahren')+' ist möglich'+(so.offen?', wenn das Haus kein Sonderbau ist':'')+'.':'',fehltSatz(vf.fehlt,a)].filter(Boolean).join(' '),[f,v],{thema:'verfahren',fehlt:vf.fehlt});
  }
  {
    const st=w('statik'),br=w('brandschutz');
    if(st?.zahlen){const z=st.zahlen,flach=!!z.eben&&a.geschosse===1,eben=flach&&a.geschoss!==null&&a.geschoss<=z.eben+EPS,nie=eben||wohnhaus&&l.every(k=>z.nie.includes(k)),sb=z.sonder&&so.ist===true,muss=sb||l.every(k=>z.geprueft.includes(k)&&!(wohnhaus&&z.nie.includes(k))),sonst=!muss&&z.sonst&&l.every(k=>!z.geprueft.includes(k)),kat=!muss&&l.every(k=>z.katalog?.includes(k));
      neu('statik','einordnung','Standsicherheitsnachweis',nie||sonst?'nein':muss?'ja':'offen',nie?'wird nicht geprüft':sonst?z.sonst:muss?(sb||so.ist&&z.sonderbau?'wird geprüft':st.z.satz.startsWith('bescheinigt')?'durch Prüfsachverständige bescheinigt':'wird geprüft'):kat?'nach dem Kriterienkatalog':'hängt von der Gebäudeklasse ab',nie?eben?'Eingeschossig, höchstens '+qm(z.eben)+' Grundfläche.':'Wohngebäude der Klassen 1 und 2.':sonst?'Gebäudeklasse '+klassenText(kl)+'. '+s(z.hinweis):sb?'Weil es ein Sonderbau ist, prüft ihn das Amt.':muss&&so.ist&&z.sonderbau?'Sonderbau: '+z.sonderbau+'.':muss?'Gebäudeklasse '+klassenText(kl)+'.'+(flach&&a.geschoss===null?' Eingeschossige Häuser bis '+qm(z.eben)+' Grundfläche brauchen es nicht.':''):kat?'Gebäudeklasse '+klassenText(kl)+': Die Tragwerksplanung füllt ihn aus. Nur wenn er es verlangt, wird der Nachweis '+(st.z.satz.startsWith('bescheinigt')?'bescheinigt':'geprüft')+'.':'',[st],{thema:'nachweise'})}
    if(br?.zahlen){const z=br.zahlen,garage=a.garage>z.garage,ja=so.ist===true||garage||l.every(k=>z.geprueft.includes(k)),nein=!ja&&so.ist===false&&!so.klein&&l.every(k=>!z.geprueft.includes(k)),wer=nein&&z.berechtigt&&(l.every(k=>z.berechtigt.includes(k))||a.garage>z.mittel),kann=nein&&!wer&&z.berechtigt&&l.some(k=>z.berechtigt.includes(k)),grund=[so.ist===true&&'Sonderbau',l.every(k=>z.geprueft.includes(k))&&'Gebäudeklasse '+klassenText(kl),garage&&(a.garage>1000?'Großgarage':'Mittelgarage')].filter(Boolean);
      neu('brandschutz','einordnung','Brandschutznachweis',ja?'ja':nein?'nein':'offen',ja?(br.z.satz.startsWith('bescheinigt')&&!so.ist&&(!(a.garage>1000)||z.berechtigt)?'durch Prüfsachverständige bescheinigt':br.z.satz.startsWith('geprüft oder')?'wird geprüft oder bescheinigt':'wird geprüft'):nein?wer?'durch Nachweisberechtigte erstellt':'wird nicht geprüft':'offen',ja?und(grund)+'.'+(so.klein?' Ist das Haus ein Sonderbau, prüft ihn das Amt.':''):nein?wer?(l.every(k=>z.berechtigt.includes(k))?'Gebäudeklasse '+klassenText(kl):'Mittelgarage')+', kein Sonderbau. Stattdessen kann ihn ein Prüfsachverständiger bescheinigen.':('Gebäudeklasse '+klassenText(kl)+', kein Sonderbau. '+(kann?'In Klasse '+und(z.berechtigt.map(s))+' erstellen ihn Nachweisberechtigte.':s(z.hinweis))).trim():so.ist===false&&so.klein?'Ist das Haus ein Sonderbau, prüft ihn das Amt; sonst genügt in den Klassen 1 bis 3 eine Erklärung der Entwurfsverfassenden.':[so.offen&&'Ist das Haus ein Sonderbau, wird er geprüft.',fehltSatz(so.ist===null?so.fehlt:kl?.fehlt||[],a)].filter(Boolean).join(' '),[br,so.klein],{thema:'nachweise'})}
  }
  // ----- Rettungswege und Feuerwehr
  const weg=w('weg'),lt=w('leiter'),fern=w('fern'),einG=a.geschosse===1||a.hoehe!==null&&a.hoehe<1;
  if(lt?.zahlen&&!einG){
    const q=lt.zahlen.hoehe,br=a.bruestung,h=a.hoehe,so2=so.ist===true?' Bei einem Sonderbau nur, wenn gegen die Rettung über die Leiter keine Bedenken bestehen.':'',hochhaus=w('hochhaus')?.zahlen&&h>w('hochhaus').zahlen.hoehe;
    if(hochhaus)neu('leiter','rettung','Zweiter Rettungsweg','ja','nicht über die Leiter','Ein Hochhaus braucht eine zweite notwendige Treppe oder einen Sicherheitstreppenraum.',[w('hochweg')||w('hochhaus')],{thema:'hochhaus'});
    else if(br===null&&h===null)neu('leiter','rettung','Zweiter Rettungsweg','offen','offen',fehltSatz(['hoehe']),[lt],{thema:'rettungsweg',fehlt:['hoehe']});
    else if(br!==null?br>q+EPS:h>q-EPS)neu('leiter','rettung','Zweiter Rettungsweg','ja','Drehleiter oder zweite Treppe','Die oberste Brüstung liegt '+(br!==null?m(br):'mehr als '+q+' m')+' über dem Gelände: Über Leitern der Feuerwehr nur mit Zufahrt und Aufstellfläche für die Drehleiter.'+so2,[lt],{thema:'rettungsweg'});
    else if(br!==null||h+1.2<=q+EPS)neu('leiter','rettung','Zweiter Rettungsweg','nein','ohne Drehleiter möglich','Die oberste Brüstung liegt höchstens '+m(br!==null?br:h+1.2)+' über dem Gelände. Führt er über Leitern, braucht die Feuerwehr einen geraden Zu- oder Durchgang.'+so2,[lt],{thema:'rettungsweg'});
    else neu('leiter','rettung','Zweiter Rettungsweg','offen','Brüstung entscheidet','Liegt sie im obersten Geschoss höher als '+m(q-h)+' über dem Fußboden, braucht die Rettung über Leitern eine Drehleiter mit Zufahrt und Aufstellfläche.'+so2,[lt],{thema:'rettungsweg',fehlt:['bruestung']});
  }
  if(weg?.zahlen)neu('weg','rettung','Weg bis zum Treppenraum','ist','höchstens '+weg.zahlen.weg+' m','Von jeder Stelle eines Aufenthaltsraums und des Kellers.',[weg]);
  if(fern?.zahlen&&a.weit!==null){const q=fern.zahlen,z=a.weit>q.weg+EPS;neu('fern','rettung','Entfernung zur Straße',z?'ja':'nein',z?'Zufahrt prüfen':'keine Zufahrt nötig',z?'Teile des Hauses liegen '+m(a.weit)+' von der Straße entfernt, mehr als '+q.weg+' m'+(q.bestand?' (auf bebauten Grundstücken '+q.bestand+' m)':'')+'. Ob die Feuerwehr Zufahrt und Bewegungsfläche braucht, sagt die Brandschutzdienststelle.':'Höchstens '+q.weg+' m.',[fern])}
  // ----- Bauteile
  const jeKlasse=(id,ohne='')=>{const c=w(id),t=c?.zahlen?.klasse;if(!t)return;const werte=[...new Set(l.map(k=>s(t[k])))];neu(id,'bauteile',c.name,werte.length>1?'offen':werte[0]?'ja':'nein',werte.length>1?'je nach Klasse':werte[0]||ohne,werte.length>1?gross1(c.z.satz)+'.':'',[c])};
  jeKlasse('tragwerk','ohne Anforderung');jeKlasse('keller');
  {const c=w('treppenraum'),q=w('raumwand');if(c?.zahlen&&!einG){if(klein)neu('treppenraum','bauteile','Treppenraum','nein','kein eigener nötig','Gebäudeklasse 1 und 2.',[c]);else if(gross){const t=[...new Set(l.map(k=>s(q?.zahlen?.klasse?.[k])))];neu('treppenraum','bauteile','Treppenraum','ja','eigener Treppenraum',(t.length===1&&t[0]?'Wände '+t[0]+'. ':q?.zahlen?'Wände: '+q.z.satz+'. ':'')+'Nicht für zwei Geschosse einer Einheit bis 200 m², wenn jedes einen anderen Rettungsweg hat.',[c,q])}else neu('treppenraum','bauteile','Treppenraum','offen','ab Gebäudeklasse 3','',[c])}}
  {const c=w('treppe'),z=c?.zahlen;if(z?.breite&&!einG)neu('treppe','bauteile','Breite notwendiger Treppen','ja',wohnhaus&&klein?m(z.klein):wohnhaus&&!gross?m(z.klein)+' oder '+m(z.breite):m(z.breite),wohnhaus&&klein?'Wohngebäude der Klassen 1 und 2.':'In Wohnungen frei.',[c]);
    const f=w('flur');if(f?.zahlen?.breite&&!(wohnhaus&&klein))neu('flur','bauteile','Breite notwendiger Flure','ja',m(f.zahlen.breite),'Nicht in Wohnungen und in Einheiten bis 200 m².',[f])}
  {const c=w('handlauf'),z=c?.zahlen;if(z?.wohnungen&&a.wohnungen!==null&&!einG){const z1=a.wohnungen>z.wohnungen;if(z1)neu('handlauf','bauteile','Handlauf','offen','auf beiden Seiten','Wenn mehr als '+z.wohnungen+' Wohnungen nicht stufenlos erreichbar sind.',[c])}}
  // ----- Räume und Wohnungen
  {const c=w('aufzug'),z=c?.zahlen,t=w('trage'),kb=w('kabine');if(z&&!einG){let ja=null,satz='',fehlt=[];
      if(z.hoehe){if(a.hoehe===null)fehlt=['hoehe'];else{ja=a.hoehe>z.hoehe+EPS;satz=ja?'Oberster Fußboden über '+z.hoehe+' m.':'Oberster Fußboden '+m(a.hoehe)+'; nötig erst über '+z.hoehe+' m.'}}
      else if(a.geschosse===null)fehlt=['geschosse'];else{const zwei=z.ab&&istWohnhaus(a)&&a.wohnungen!==null&&a.wohnungen<z.ab;ja=a.geschosse>z.geschosse&&!zwei;satz=anz(a.geschosse,'oberirdisches Geschoss','oberirdische Geschosse')+(ja?'.':zwei&&a.geschosse>z.geschosse?', aber höchstens zwei Wohnungen.':'; nötig erst bei mehr als '+ZAHLWORT[z.geschosse]+'.')}
      if(ja){const lang=t?.zahlen&&(!t.zahlen.geschosse||a.geschosse>t.zahlen.geschosse);if(lang&&kb?.zahlen)satz+=' Einer nimmt eine Krankentrage auf: Kabine '+de(kb.zahlen.breite)+' × '+m(kb.zahlen.tiefe)+', Tür '+m(kb.zahlen.tuer)+'.';if(z.hinweis)satz+=' '+z.hinweis}
      neu('aufzug','raeume','Aufzug',ja===null?'offen':ja?'ja':'nein',ja===null?'offen':ja?'nötig':'nicht nötig',ja===null?fehltSatz(fehlt):satz,ja?[c,t,kb]:[c],{fehlt})}}
  {const c=w('barriere'),z=c?.zahlen;if(z&&a.nutzung==='wohnen'){const n=a.wohnungen,auf=w('aufzug')?.zahlen,mitAufzug=auf?.hoehe?a.hoehe>auf.hoehe+EPS:auf?.geschosse?a.geschosse>auf.geschosse:false;
      if(z.klassen){const ja=l.every(k=>z.klassen.includes(k)),nein=l.every(k=>!z.klassen.includes(k));neu('barriere','raeume','Barrierefreie Wohnungen',ja?'ja':nein?'nein':'offen',ja?n>0?'alle '+n:'alle':nein?'nicht verlangt':'ab Gebäudeklasse 3',sicher?'Gebäudeklasse '+kl.von+'.':'',[c])}
      else if(n===null)neu('barriere','raeume','Barrierefreie Wohnungen','offen','offen',fehltSatz(['wohnungen']),[c],{fehlt:['wohnungen']});
      else if(n<z.ab)neu('barriere','raeume','Barrierefreie Wohnungen','nein','nicht verlangt',anz(n,'Wohnung','Wohnungen')+'; verlangt ab '+z.ab+'.',[c]);
      else if(z.erdgeschoss)neu('barriere','raeume','Barrierefreie Wohnungen','ja','so viel Fläche wie das Erdgeschoss','Gemessen an seiner Brutto-Grundfläche ohne Treppenräume und Flure. Erreichbar und mit dem Rollstuhl nutzbar.',[c]);
      else if(z.anteil)neu('barriere','raeume','Barrierefreie Wohnungen','ja','mindestens '+Math.min(z.hoechstens,Math.ceil(n*z.anteil-EPS))+' von '+n,'Ein Fünftel der Wohnungen, höchstens '+z.hoechstens+'. Von der Wohnung zum Freisitz ohne Schwelle.',[c]);
      else if(z.haelfte&&mitAufzug)neu('barriere','raeume','Barrierefreie Wohnungen','ja','mindestens '+Math.ceil(n/2-EPS)+' von '+n,'Weil ein Aufzug vorgeschrieben ist, die Hälfte; barrierefrei erreichbar sind mindestens '+Math.ceil(n*.75-EPS)+'.'+(n>100?' Je 100 Wohnungen ist eine davon rollstuhlgerecht.':''),[c]);
      else if(z.drittel&&mitAufzug)neu('barriere','raeume','Barrierefreie Wohnungen','ja','mindestens '+Math.ceil(n/3-EPS)+' von '+n,'Weil ein Aufzug vorgeschrieben ist, ein Drittel der Wohnungen.',[c]);
      else neu('barriere','raeume','Barrierefreie Wohnungen','ja','die eines Geschosses','Sie dürfen sich auf mehrere Geschosse verteilen.',[c])}}
  if(a.nutzung!=='wohnen'||a.dazu){const c=w('oeffentlich');if(c?.zahlen)neu('oeffentlich','raeume','Barrierefrei für Besucher','ja','öffentlich zugängliche Teile',gross1(c.z.satz)+'.',[c])}
  {const c=w('abstell'),z=c?.zahlen;if(z&&a.nutzung==='wohnen'){const ja=z.klassen?l.every(k=>z.klassen.includes(k)):a.wohnungen>=z.ab,offen=z.klassen?!ja&&l.some(k=>z.klassen.includes(k)):a.wohnungen===null;if(ja&&!(a.wohnungen===1))neu('abstell','raeume','Kinderwagen und Fahrräder','ja','Platz nötig',gross1(c.z.satz.replace(/^[^:]*: /,''))+'.',[c],{thema:'wohnung'});else if(offen)neu('abstell','raeume','Kinderwagen und Fahrräder','offen',z.klassen?'ab Gebäudeklasse 3':'ab '+z.ab+' Wohnungen','',[c],{thema:'wohnung'})}}
  {const c=w('raum'),d=w('dach'),f=w('fenster');if(c?.zahlen){const z=c.zahlen,frei=wohnhaus&&klein&&z.klein===0,h=wohnhaus&&klein&&z.klein?z.klein:z.hoehe;neu('raum','raeume','Aufenthaltsräume',frei?'nein':'ja',frei?'Höhe frei':m(h)+' hoch',(frei?'Wohngebäude der Klassen 1 und 2.':(wohnhaus&&klein&&z.gestattet?m(z.gestattet)+' können gestattet werden. ':'')+(d?.zahlen?'Unter dem Dach '+m(d.zahlen.hoehe)+' über der Hälfte der Fläche.':''))+(f?.zahlen?' Fenster mindestens 1/'+f.zahlen.teil+' der Grundfläche.':''),[c,frei?null:d,f],{thema:'aufenthalt'})}}
  // ----- Grundstück
  {const c=w('spiel'),z=c?.zahlen;if(z&&a.nutzung==='wohnen'&&a.wohnungen!==null&&a.wohnungen>=z.ab){const n=a.wohnungen,q=w('spielgroesse'),fl=q?.zahlen?q.zahlen.je?Math.max(q.zahlen.flaeche,q.zahlen.je*n):spielflaeche(n):0;neu('spiel','grundstueck','Spielplatz',z.satzung?'offen':'ja',z.satzung?'wenn die Gemeinde ihn verlangt':fl?(q.zahlen.je*n>q.zahlen.flaeche?'soll '+qm(fl)+' haben':'mindestens '+qm(fl)):'nötig',anz(n,'Wohnung','Wohnungen')+(z.satzung?'; verlangt nur durch Satzung.':'.')+(z.hinweis?' '+z.hinweis:''),[c,q])}}
  {const c=w('stellpflicht'),z=c?.zahlen,q=w('stellzahl')?.zahlen,sa=w('stellsatzung');if(z&&a.nutzung==='wohnen'&&a.wohnungen>0){const n=q?Math.ceil(q.je*a.wohnungen-EPS):0;if(z.keine)neu('stellplatz','grundstueck','Stellplätze','nein','keine verlangt',gross1(c.z.satz)+'.',[c],{thema:'stellplatz'});else neu('stellplatz','grundstueck','Stellplätze',z.satzung?'offen':'ja',z.satzung?(n?'bis zu '+n+', wenn die Gemeinde sie verlangt':'wenn die Gemeinde sie verlangt'):n?s(n):'nötig',(q?(q.je===1?'Einer':'Zwei')+' je Wohnung'+(q.gefoerdert?'; bei gefördertem Mietwohnungsbau 0,5':'')+'.'+(z.satzung?' Die Satzung kann weniger verlangen.':''):gross1(c.z.satz.replace(/^immer[;,]? /,''))+'.')+(sa?.zahlen?' '+gross1(sa.z.satz)+'.':''),[c,w('stellzahl'),sa?.zahlen?sa:null],{thema:'stellplatz'})}}
  // ----- Garage
  {const c=w('garage'),z=c?.zahlen;if(z&&a.garage>0){const n=a.garage>z.gross?'Großgarage':a.garage>z.mittel?'Mittelgarage':'Kleingarage',r=w('rampe');neu('garage','garage','Garage','ist',n,qm(a.garage)+' Nutzfläche.'+(n!=='Kleingarage'&&r?.zahlen?' Rampe höchstens '+r.zahlen.neigung+' %'+(r.zahlen.breite?', '+m(r.zahlen.breite)+' breit':'')+'.':''),[c,n==='Kleingarage'?null:r])}}
  return {klasse:kl,sonderbau:so.ist,verfahren:vf?.art||null,ergebnisse:out,geaendert:[...anders],angaben:a};
}
/* Was an diesem Haus bald anders entschieden wird: der nächste Tag, an dem eine Zahl des Landes wechselt und ein Ergebnis mit ihr. → {ab, anders:[Ergebnis …]}
   oder null. Ein neuer Absatz mit demselben Ergebnis zählt nicht. */
function bald(x,o,jetzt=pruefen(x,o)){
  const war=new Map(jetzt.ergebnisse.map(e=>[e.id,e]));
  for(const ab of [...new Set(W.WERTE.flatMap(w=>zellen(w,o.land).map(z=>z.ab)).filter(d=>/^\d{4}-/.test(s(d))&&d>o.tag))].sort()){
    const anders=pruefen(x,{...o,tag:ab}).ergebnisse.filter(e=>{const a=war.get(e.id);return !a||a.wert!==e.wert||a.stand!==e.stand});if(anders.length)return {ab,anders};
  }
  return null;
}
// Ein Mindestmaß, auf den ganzen Zentimeter aufgerundet
const auf=n=>Math.ceil(n*100-1e-4)/100;
const gross1=t=>t.charAt(0).toUpperCase()+t.slice(1);
/* Spielfläche in Baden-Württemberg, § 9 Abs. 3 LBO: 30 m², ab der 11. Wohnung 2 m², ab der 21. 1,5 m², ab der 31. 1 m² je weiterer Wohnung. */
const spielflaeche=n=>30+2*Math.max(0,Math.min(n,20)-10)+1.5*Math.max(0,Math.min(n,30)-20)+Math.max(0,n-30);

// ---------- Einzelne Maße ----------
/* Jede Messung: Felder und eine Rechnung → {stand, wert, satz, z} oder null, solange etwas fehlt. lage: {klasse, wohnhaus, gebiet, geschosse, gross} */
const mess=(stand,wert,satz,...z)=>({stand,wert,satz:s(satz),z:z.filter(Boolean).map(c=>c.z||c)});
const ZUFAHRT={v:'bund-mrflfw',s:'2',a:'',satz:'',anker:['mindestens 3 m, die lichte Höhe mindestens 3,50 m','mehr als 12 m beidseitig']},KURVE={v:'bund-mrflfw',s:'3',a:'',satz:'',anker:['10,5 bis 12 | 5,0','über 12 bis 15 | 4,5','über 15 bis 20 | 4,0','über 20 bis 40 | 3,5','über 40 bis 70 | 3,2','über 70 | 3,0','mindestens 11 m Übergangsbereiche']};
const RADIEN=[[12,5],[15,4.5],[20,4],[40,3.5],[70,3.2],[Infinity,3]];
const MESSEN=Object.freeze([
  {id:'aufenthalt',name:'Aufenthaltsraum',thema:'aufenthalt',zeilen:['raum','dach','fenster'],felder:[['flaeche','Grundfläche','m²'],['hoehe','Lichte Höhe','m'],['fenster','Fenster im Rohbau','m²'],['dach','unter dem Dach','ja']],
    rechne(x,w,lage){const f=w('fenster'),r=w('raum'),d=w('dach'),out=[];
      if(x.hoehe!==null&&r?.zahlen){const klein=lage.wohnhaus&&lage.klasse.every(k=>k<=2),c=x.dach?d:r,soll=x.dach?d?.zahlen?.hoehe:klein&&r.zahlen.klein!==undefined?r.zahlen.klein:r.zahlen.hoehe;
        if(soll===0)out.push(mess('gut','Höhe frei','Wohngebäude der Klassen 1 und 2.',r));else if(soll)out.push(mess(x.hoehe>=soll-EPS?'gut':'schlecht',m(x.hoehe)+' hoch',(x.hoehe>=soll-EPS?'Reicht':'Zu niedrig')+': mindestens '+m(soll)+(x.dach?' über der Hälfte der Fläche':'')+(!x.dach&&klein&&r.zahlen.gestattet?'; '+m(r.zahlen.gestattet)+' können gestattet werden':'')+'.',c))}
      if(x.flaeche>0&&f?.zahlen){const soll=auf(x.flaeche/f.zahlen.teil);out.push(mess(x.fenster===null?'ist':x.fenster>=soll-EPS?'gut':'schlecht','Fenster '+(x.fenster===null?'mindestens '+de(soll)+' m²':de(x.fenster)+' m²'),x.fenster===null?'1/'+f.zahlen.teil+' der Grundfläche, im Rohbau gemessen.':(x.fenster>=soll-EPS?'Reicht':'Zu wenig')+': mindestens '+de(soll)+' m², 1/'+f.zahlen.teil+' der Grundfläche.',f))}
      return out}},
  {id:'rettfenster',name:'Fenster als Rettungsweg',thema:'rettungsweg',zeilen:['rettfenster'],felder:[['breite','Lichte Breite','m'],['hoehe','Lichte Höhe','m'],['bruestung','Brüstung über dem Fußboden','m']],
    rechne(x,w){const c=w('rettfenster'),z=c?.zahlen;if(!z||x.breite===null||x.hoehe===null)return [];const gut=x.breite>=z.breite-EPS&&x.hoehe>=z.hoehe-EPS,klein=z.ausnahme||z.umnutzung,aus=!gut&&klein&&x.breite>=klein[0]-EPS&&x.hoehe>=klein[1]-EPS,hoch=x.bruestung!==null&&x.bruestung>z.bruestung+EPS;
      return [mess(hoch||!gut&&!aus?'schlecht':gut?'gut':'offen',de(x.breite)+' × '+m(x.hoehe),hoch?'Die Brüstung ist zu hoch: höchstens '+m(z.bruestung)+'.':gut?'Reicht: mindestens '+de(z.breite)+' × '+m(z.hoehe)+' im Lichten'+(x.bruestung===null?', Brüstung höchstens '+m(z.bruestung):'')+'.':aus?'Kleiner als '+de(z.breite)+' × '+m(z.hoehe)+': '+(z.umnutzung?'reicht nur, wenn eine Umnutzung neuen Wohnraum schafft.':'nur mit der Brandschutzdienststelle abgestimmt.'):'Zu klein: mindestens '+de(z.breite)+' × '+m(z.hoehe)+' im Lichten.',c)]}},
  {id:'weg',name:'Rettungsweg',thema:'rettungsweg',zeilen:['weg'],felder:[['laenge','Weg bis zum Treppenraum oder ins Freie','m']],
    rechne(x,w){const c=w('weg'),z=c?.zahlen;return !z||x.laenge===null?[]:[mess(x.laenge<=z.weg+EPS?'gut':'schlecht',m(x.laenge),x.laenge<=z.weg+EPS?'Reicht: höchstens '+z.weg+' m.':'Zu lang: höchstens '+z.weg+' m. Ein weiterer Treppenraum oder Ausgang verkürzt ihn.',c)]}},
  {id:'gelaender',name:'Geländer und Brüstung',thema:'umwehrung',zeilen:['umwehrung','gelaender','bruestung'],felder:[['absturz','Absturzhöhe','m'],['hoehe','Höhe','m'],['fenster','Fensterbrüstung','ja']],
    rechne(x,w){const u=w('umwehrung'),c=w(x.fenster?'bruestung':'gelaender'),z=c?.zahlen,out=[];if(x.absturz===null)return out;
      if(!x.fenster&&u?.zahlen){const muss=x.absturz>u.zahlen.ab+EPS;out.push(mess(muss?'ja':'nein',muss?'Umwehrung nötig':'keine Umwehrung nötig','Ab mehr als '+m(u.zahlen.ab)+' Absturzhöhe.',u));if(!muss)return out}
      if(!c)return [...out,mess('ist','kein eigenes Maß','Für Fensterbrüstungen nennt die Vorschrift keines; eine Umwehrung muss ausreichend hoch und fest sein.',w('gelaender'))];if(z&&!z.hoehe)out.push(mess('ist','kein Maß genannt','Sie muss ausreichend hoch und fest sein.',c));
      else if(z){const soll=z.ab&&x.absturz>z.ab+EPS?z.hoch:z.hoehe,arbeit=z.arbeit>soll?' Bei Arbeitsstätten '+m(z.arbeit)+'.':'';out.push(mess(x.hoehe===null?'ist':x.hoehe>=soll-EPS?'gut':z.tief&&x.hoehe>=z.tief-EPS?'offen':'schlecht',x.hoehe===null?'mindestens '+m(soll):m(x.hoehe),x.hoehe===null?z.tief?m(z.tief)+' genügen, wenn sie oben '+m(z.tiefe)+' tief ist.':arbeit:x.hoehe>=soll-EPS?'Reicht: mindestens '+m(soll)+'.'+(z.arbeit>x.hoehe+EPS?arbeit:''):z.tief&&x.hoehe>=z.tief-EPS?'Nur, wenn sie oben mindestens '+m(z.tiefe)+' tief ist; sonst '+m(soll)+'.':'Zu niedrig: mindestens '+m(soll)+'.',c))}
      return out}},
  {id:'abstand',name:'Abstandsfläche einer Wand',thema:'abstand',zeilen:['abstand','gewerbe','kern','kleinhaus','dachanteil','giebel'],felder:[['wand','Wandhöhe bis zur Dachhaut','m'],['dach','Höhe des Dachs darüber','m'],['neigung','Dachneigung','°'],['laenge','Länge der Wand','m'],['ist','Abstand zur Grenze','m'],['giebel','Giebelseite','ja']],
    rechne(x,w,lage){const e=abstand(x,w,lage);return e?[e]:[]}},
  {id:'zufahrt',name:'Feuerwehrzufahrt',thema:'zufahrt',zeilen:[],fest:[ZUFAHRT,KURVE],felder:[['breite','Lichte Breite','m'],['hoehe','Lichte Höhe','m'],['radius','Außenradius der Kurve','m'],['lang','über 12 m zwischen Wänden','ja']],
    rechne(x,w,lage,gilt){const out=[],soll=x.lang?3.5:3;if(gilt(ZUFAHRT)){if(x.breite!==null&&x.radius===null)out.push(mess(x.breite>=soll-EPS?'gut':'schlecht',m(x.breite)+' breit',(x.breite>=soll-EPS?'Reicht':'Zu schmal')+': mindestens '+m(soll)+(x.lang?', weil sie auf mehr als 12 m zwischen Wänden liegt':'')+'.',ZUFAHRT));if(x.hoehe!==null)out.push(mess(x.hoehe>=3.5-EPS?'gut':'schlecht',m(x.hoehe)+' hoch',(x.hoehe>=3.5-EPS?'Reicht':'Zu niedrig')+': mindestens 3,50 m.',ZUFAHRT))}
      if(x.radius!==null&&gilt(KURVE)){if(x.radius<10.5-EPS)out.push(mess('schlecht','Außenradius '+m(x.radius),'Zu eng: mindestens 10,50 m.',KURVE));else{const b=RADIEN.find(([r])=>x.radius<=r+EPS)[1];out.push(mess(x.breite===null?'ist':x.breite>=b-EPS?'gut':'schlecht','Kurve mindestens '+m(b)+' breit',(x.breite===null?'':x.breite>=b-EPS?'Die '+m(x.breite)+' reichen. ':m(x.breite)+' sind zu schmal. ')+'Davor und dahinter 11 m Übergang.',KURVE))}}
      return out}},
  {id:'platz',name:'Stellplatz und Fahrgasse',thema:'garage',zeilen:['platz','gasse'],felder:[['breite','Breite des Stellplatzes','m'],['waende','Wände oder Stützen daneben','0-2'],['gasse','Fahrgasse, Stellplätze im rechten Winkel','m']],
    rechne(x,w){const c=w('platz'),z=c?.zahlen,g=w('gasse'),t=g?.zahlen?.breite,out=[];if(!z)return out;
      if(x.breite!==null){const n=Math.min(2,Math.max(0,x.waende??0)),soll=z.breite[n];out.push(mess(x.breite>=soll-EPS?'gut':'schlecht',m(x.breite)+' breit',(x.breite>=soll-EPS?'Reicht':'Zu schmal')+': mindestens '+m(soll)+' '+['ohne Wand daneben','neben einer Wand oder Stütze','zwischen zweien'][n]+', '+m(z.laenge)+' lang.',c))}
      if(t&&x.breite>=t[0][0]-EPS){const i=t.findIndex(([b])=>x.breite<=b+EPS),soll=auf(i<0?t[t.length-1][1]:i===0?t[0][1]:t[i-1][1]+(t[i][1]-t[i-1][1])*(x.breite-t[i-1][0])/(t[i][0]-t[i-1][0]));out.push(mess(x.gasse===null?'ist':x.gasse>=soll-.005?'gut':'schlecht','Fahrgasse '+(x.gasse===null?'mindestens '+m(soll):m(x.gasse)),x.gasse===null?'Bei '+m(x.breite)+' breiten Stellplätzen im rechten Winkel.':(x.gasse>=soll-.005?'Reicht':'Zu schmal')+': mindestens '+m(soll)+' bei '+m(x.breite)+' breiten Stellplätzen.',g))}
      return out}},
  {id:'grenze',name:'Garage an der Grenze',thema:'abstand',zeilen:['grenze'],felder:[['hoehe','Wandhöhe im Mittel','m'],['laenge','Länge an dieser Grenze','m'],['alle','an allen Grenzen zusammen','m']],
    rechne(x,w){const c=w('grenze'),z=c?.zahlen;if(!z||x.hoehe===null&&x.laenge===null&&x.alle===null)return [];const f=[x.hoehe>z.hoehe+EPS&&'höchstens '+m(z.hoehe)+' hoch',x.laenge>z.je+EPS&&'höchstens '+m(z.je)+' an einer Grenze',x.alle>z.alle+EPS&&'höchstens '+m(z.alle)+' an allen Grenzen zusammen',z.wand&&x.hoehe!==null&&x.laenge!==null&&x.hoehe*x.laenge>z.wand+EPS&&'höchstens '+qm(z.wand)+' Wandfläche'].filter(Boolean);
      return [mess(f.length?'schlecht':'gut',f.length?'mit eigener Abstandsfläche':'ohne Abstandsfläche zulässig',f.length?'Erlaubt sind '+und(f)+'.':gross1(c.z.satz)+'. Ohne Aufenthaltsräume und Feuerstätten.',c)]}}
]);
/* Die Tiefe vor einer Wand: Wandhöhe, Anteil des Dachs, Faktor des Gebiets, Mindestmaß. Bei Giebeln, Gauben und Vorbauten rechnet die Machbarkeit genauer. */
function abstand(x,w,lage){
  const c=w('abstand'),z=c?.zahlen;if(!z||x.wand===null)return null;const g=lage.gebiet||'',ge=['GE','GI'].includes(g)||g==='SO'&&lage.land==='BW',kern=w('kern'),klein=w('kleinhaus'),da=w('dachanteil'),l=lage.klasse;
  const fall=ge&&w('gewerbe')?.zahlen?w('gewerbe'):kern?.zahlen?.gebiete.includes(g)?kern:c,q=fall.zahlen,ist=(t,rechnung,...zz)=>{const soll=auf(t);return x.ist===null?mess('ist',m(soll),rechnung,...zz):mess(x.ist>=soll-.005?'gut':'schlecht',m(x.ist)+' Abstand',(x.ist>=soll-.005?'Reicht':'Zu nah')+': '+m(soll)+' nötig. '+rechnung,...zz)};
  if(z.klassen&&fall===c){const t=[...new Set(l.map(k=>z.klassen[k]))];return t.length>1?mess('offen',und(t.map(m)),'Je nach Gebäudeklasse.',c):ist(t[0],'Gebäudeklasse '+und(l.map(s))+'.',c)}
  if(klein?.zahlen&&fall===c&&l.every(k=>k<=2)&&(!klein.zahlen.wohnen||lage.wohnhaus)&&lage.geschosse!==null&&lage.geschosse<=klein.zahlen.geschosse)return ist(klein.zahlen.tiefe,gross1(klein.z.satz.replace(/^3 m: /,''))+'.',klein);
  // Das Dach zählt an der Traufe nach seiner Neigung, am Giebel nach einer eigenen Regel; wo sie fehlt, hat die Fläche die Form des Giebels, am First am tiefsten.
  const hoch=x.dach>0,gi=hoch&&x.giebel?w('giebel'):null,stufen=da?.zahlen?.stufen,nach=l=>[...l].reverse().find(([ab])=>x.neigung>ab||ab===0)[1];if(hoch&&!gi&&stufen&&x.neigung===null)return mess('offen','Dachneigung fehlt','Sie entscheidet, wie viel vom Dach zählt.',da);
  const form=!!gi?.zahlen?.form,teil=gi?form?1:gi.zahlen?gi.zahlen.voll&&x.neigung>gi.zahlen.voll?1:gi.zahlen.teil:0:hoch&&stufen?nach(stufen):0,min=q.schmal&&x.laenge!==null&&x.laenge<=q.schmal[0]+EPS?q.schmal[1]:q.min;
  const bruch=n=>n===1?'':n===.5?'1/2 × ':n===.25?'1/4 × ':'1/3 × ',ab=n=>q.runden?Math.floor(n/q.runden+1e-6)*q.runden:n,rechne=(n,f,mi)=>{const H=x.wand+n*(x.dach||0),t=ab(f*H);return {H,t:Math.max(t,mi),satz:(n?'H = '+de(x.wand)+' + '+bruch(n)+de(x.dach)+' = '+m(H)+'; ':'')+de(f,f<.2?3:f===.25?2:1)+' × '+de(H)+' = '+m(f*H)+(t<f*H-.005?', abgerundet '+m(t):'')+(t<mi?', mindestens '+m(mi):'')+'.'}};
  const r=rechne(teil,q.faktor,min),unten=form?Math.max(ab(q.faktor*x.wand),min):0;
  // Große Gemeinden in Bayern: 1 H statt 0,4 H, wo kleine Häuser die Umgebung prägen, mit eigenen Anteilen für Dach und Giebel. Das weiß hier niemand; es steht dabei.
  const gs=w('grossstadt'),stadt=lage.gross&&gs?.zahlen&&!gs.zahlen.ohne.includes(g)?gs:null,sz=stadt?.zahlen,sr=stadt?rechne(hoch?gi?nach(sz.giebel):nach(sz.stufen):0,sz.faktor,sz.min):null;
  return ist(r.t,(form?'Am First: ':'')+r.satz+(form?' Die Fläche hat die Form des Giebels, an der Traufe '+m(auf(unten))+'.':'')+(hoch&&!gi&&da?.zahlen?.eigen?' Das Dach hat eine eigene Abstandsfläche.':'')+(sr?' Prägen Gebäude der Klassen 1 bis 3 die Umgebung, gilt hier 1 H: '+m(auf(sr.t))+'; vor zwei Wänden bis 16 m Länge die Hälfte.':''),fall,hoch?gi||da:null,stadt);
}
const felderVon=(def,x)=>Object.fromEntries(def.felder.map(([k,,art])=>[k,art==='ja'?x?.[k]===true||x?.[k]==='ja':zahl(x?.[k])]));
/* lage aus den Angaben des Hauses; gilt(z): steht der Anker einer festen Stelle (Richtlinie) noch im Wortlaut? */
function messen(id,x,o){
  const def=MESSEN.find(d=>d.id===id);if(!def)return [];const a=angaben(o.angaben||{}),w=buch(o),kl=klasse(a,w),lage={land:o.land,klasse:moeglich(kl),wohnhaus:istWohnhaus(a),gebiet:a.gebiet,geschosse:a.geschosse,gross:a.gross===true};
  const gilt=z=>!o.teile||K.pruefe(z,o.teile,o.heute||o.tag,o.koepfe?.get(z.v)||'')==='gilt';return def.rechne(felderVon(def,x),w,lage,gilt);
}
// Die Regel in einem Satz, solange niemand etwas eingetragen hat
function regelVon(def,o){const w=buch(o);const l=def.zeilen.map(w).filter(c=>c?.zahlen);return def.id==='zufahrt'?{satz:'3,00 m breit, 3,50 m hoch; in Kurven 5,00 m bei 10,50 m Außenradius',z:[ZUFAHRT,KURVE]}:l.length?{satz:l[0].z.satz,z:l.map(c=>c.z)}:null}

// ---------- Fristen ----------
const plus=(t,n)=>new Date(Date.parse(t+'T12:00:00Z')+n*864e5).toISOString().slice(0,10),wochentag=t=>new Date(t+'T12:00:00Z').getUTCDay();
/* Ein Monat endet an dem Tag, der dieselbe Zahl trägt; gibt es ihn nicht, am letzten des Monats (§ 188 Abs. 2 und 3 BGB). */
function plusMonate(t,n){const [j,mo,d]=t.split('-').map(Number),k=j*12+mo-1+n,jj=Math.floor(k/12),mm=k%12,letzter=new Date(Date.UTC(jj,mm+1,0)).getUTCDate();return jj+'-'+String(mm+1).padStart(2,'0')+'-'+String(Math.min(d,letzter)).padStart(2,'0')}
function ostern(j){const a=j%19,b=Math.floor(j/100),c=j%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,n=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*n+114)/31),t=(h+l-7*n+114)%31+1;return j+'-'+String(mo).padStart(2,'0')+'-'+String(t).padStart(2,'0')}
/* Gesetzliche Feiertage der Länder, mit denen das Office rechnet. Was nur in einem Teil des Landes gilt (Mariä Himmelfahrt, Friedensfest), zählt nicht mit: Dann
   endet die Frist hier eher einen Tag zu früh als zu spät. */
function feiertage(j,land){const o=ostern(j),t=(mo,d)=>j+'-'+mo+'-'+d,l=[t('01','01'),plus(o,-2),plus(o,1),t('05','01'),plus(o,39),plus(o,50),t('10','03'),t('12','25'),t('12','26')];
  if(['BY','BW'].includes(land))l.push(t('01','06'));if(['BY','BW','NW','HE'].includes(land))l.push(plus(o,60));if(['BY','BW','NW'].includes(land))l.push(t('11','01'));if(['MV','BE'].includes(land))l.push(t('03','08'));if(['BB','SN','MV'].includes(land))l.push(t('10','31'));if(land==='BB')l.push(o,plus(o,49));if(land==='SN'){const b=new Date(Date.UTC(j,10,22,12));while(b.getUTCDay()!==3)b.setUTCDate(b.getUTCDate()-1);l.push(b.toISOString().slice(0,10))}return new Set(l)}
/* Fällt das Ende auf einen Samstag, Sonntag oder Feiertag, endet die Frist am nächsten Werktag (§ 193 BGB, Art. 31 Abs. 3 BayVwVfG, § 57 VwGO). */
function werktag(t,land){while([0,6].includes(wochentag(t))||feiertage(Number(t.slice(0,4)),land).has(t))t=plus(t,1);return t}
const nach=(t,z)=>z.jahre?plusMonate(t,12*z.jahre):z.monate?plusMonate(t,z.monate):z.wochen?plus(t,7*z.wochen):t;
const ZAHLWORT={1:'ein',2:'zwei',3:'drei',4:'vier',5:'fünf',6:'sechs',7:'sieben'};
const DATUM=/^\d{4}-\d{2}-\d{2}$/,KLAGE={v:'bund-vwgo',s:'74',a:'1',satz:'',anker:['innerhalb eines Monats nach Bekanntgabe des Verwaltungsakts']},WIDERSPRUCH={v:'bund-vwgo',s:'70',a:'1',satz:'',anker:['innerhalb eines Monats, nachdem der Verwaltungsakt dem Beschwerten bekanntgegeben worden ist']},JAHR={v:'bund-vwgo',s:'58',a:'2',satz:'',anker:['innerhalb eines Jahres seit Zustellung']},OHNE={v:'by-agvwgo',s:'12',a:'2',satz:'',anker:['entfällt das Vorverfahren']},FIKTION={v:'by-vwvfg',s:'42a',a:'2',satz:'',anker:['beträgt drei Monate']},EINVERNEHMEN={v:'bund-baugb',s:'36',a:'2',satz:'',anker:['nicht binnen zwei Monaten']};
const STELLUNG={BW:{v:'bw-lbo',s:'54',a:'3',satz:'',anker:['sie darf höchstens einen Monat betragen']},NW:{v:'nw-bauo',s:'71',a:'3',satz:'',anker:['nicht innerhalb eines Monats nach Aufforderung zur Stellungnahme']},BB:{v:'bb-bbgbo',s:'69',a:'5',satz:'',anker:['innerhalb eines Monats nach Zugang des Ersuchens']},BE:{v:'be-bauobln',s:'69',a:'2',satz:'',anker:['nicht binnen eines Monats nach Eingang der vollständigen Unterlagen','kann die Stellungnahmefrist um einen Monat verlängern'],mehr:' Das Amt darf ihn um einen weiteren verlängern.'}};
const FEST=Object.freeze([ZUFAHRT,KURVE,KLAGE,WIDERSPRUCH,JAHR,OHNE,FIKTION,EINVERNEHMEN,...Object.values(STELLUNG)]);
const FRISTEN=Object.freeze([
  {id:'antrag',name:'Bauantrag im vereinfachten Verfahren',thema:'fristen',felder:[['tag','Vollständig eingereicht am','tag']],regel:w=>(Object.keys(w('entscheidung')?.zahlen||{}).length?w('entscheidung'):w('fiktion'))?.z.satz,
    rechne(x,w,lage){const e=w('entscheidung'),f=w('fiktion'),ze=e?.zahlen,zf=f?.zahlen,land=lage.land,out=[];if(!x.tag||!zf)return out;
      if(zf.vor&&!ze?.nach){const ab=nach(x.tag,zf.vor);return [{tag:ab,wert:'Die Frist beginnt',satz:'Drei Wochen nach dem Eingang. Verlangt das Amt vorher Unterlagen, drei Wochen nach diesen.',z:[f.z]},{tag:werktag(nach(ab,zf),land),wert:'Letzter Tag der Entscheidung',satz:'Danach gilt der Antrag als genehmigt. Nur für Wohngebäude und neuen Wohnraum; das Amt darf die Frist einmal verlängern.',z:[f.z,FIKTION]}]}
      if(!ze?.monate&&!ze?.wochen)return out;const um=ze.wochen?gross1(ZAHLWORT[ze.wochen]||s(ze.wochen))+' Wochen':ze.monate===1?'Ein Monat':gross1(ZAHLWORT[ze.monate]||s(ze.monate))+' Monate';
      // In Berlin ist die Gemeinde zugleich das Amt: Ein Einvernehmen, das zwei Monate dauern darf, gibt es dort nicht.
      if(ze.nach){const zwei=lage.plan!=='ja'&&land!=='BE',start=plusMonate(x.tag,zwei?2:1);out.push({tag:start,wert:'Stellungnahmen liegen vor',satz:zwei?'Spätestens dann: Das Einvernehmen der Gemeinde gilt nach zwei Monaten als erteilt.':'Spätestens nach einem Monat.'+s(STELLUNG[land]?.mehr),z:zwei?[EINVERNEHMEN]:[STELLUNG[land]||e.z]},{tag:werktag(nach(start,ze),land),wert:'Letzter Tag der Entscheidung',satz:um+' danach.'+(zf.zugleich?' Dann gilt die Genehmigung als erteilt, auch ohne Bescheid.':''),z:zf.zugleich?[e.z,f.z]:[e.z]});
        if(zf.vor)out.push({tag:werktag(nach(nach(x.tag,zf.vor),zf),land),wert:'Danach gilt er als genehmigt',satz:'Drei Monate, gezählt ab drei Wochen nach dem Eingang; verlangt das Amt vorher Unterlagen, ab deren Eingang. Auch ohne Bescheid.',z:[f.z]});
        else if(zf.monate)out.push({tag:werktag(nach(start,zf),land),wert:'Danach gilt er als genehmigt',satz:'Drei Monate nach den Stellungnahmen, auch ohne Bescheid; nicht, solange die Gemeinde ihr Einvernehmen versagt.',z:[f.z]})}
      else out.push({tag:werktag(nach(x.tag,ze),land),wert:'Letzter Tag der Entscheidung',satz:'Danach gilt der Antrag als genehmigt'+(zf.ausser?', '+zf.ausser:'')+'. Aus wichtigem Grund darf das Amt die Frist um bis zu '+(ze.mehr===1?'einen Monat':'zwei Monate')+' verlängern.',z:[e.z,f.z]});
      return out}},
  {id:'freistellung',name:'Ohne Baugenehmigung',thema:'verfahren',felder:[['tag','Vollständig vorgelegt am','tag']],regel:w=>w('beginn')&&'Baubeginn nach '+w('beginn').z.satz,
    rechne(x,w,lage){const c=w('beginn'),z=c?.zahlen;return !z||!x.tag?[]:[{tag:plus(nach(z.vor?nach(x.tag,z.vor):x.tag,z),1),wert:'Baubeginn '+(z.vor?'spätestens ':'')+'möglich',satz:'Nach '+c.z.satz+'.',z:[c.z]}]}},
  {id:'genehmigung',name:'Baugenehmigung',thema:'fristen',felder:[['tag','Bekannt gegeben am','tag']],regel:(w,lage)=>(lage.land==='BY'?'Klage':'Widerspruch oder Klage')+' binnen eines Monats'+(w('geltung')?'; Baubeginn binnen '+w('geltung').z.satz.replace(/ Jahre(?=$|;)/,' Jahren'):''),
    rechne(x,w,lage){const c=w('geltung'),z=c?.zahlen;if(!x.tag)return [];const out=[],by=lage.land==='BY';out.push({tag:werktag(plusMonate(x.tag,1),lage.land),wert:by?'Ende der Klagefrist':'Ende der Frist für Widerspruch oder Klage',satz:'Ein Monat nach der Bekanntgabe'+(by?'; einen Widerspruch gibt es dafür in Bayern nicht':'')+'. Ohne richtige Belehrung ein Jahr.',z:by?[KLAGE,OHNE,JAHR]:[WIDERSPRUCH,KLAGE,JAHR]});
      if(z)out.push({tag:nach(x.tag,z),wert:'Bis dahin mit dem Bau beginnen',satz:'Die Genehmigung gilt '+c.z.satz.split(';')[0]+'; die Frist lässt sich verlängern.',z:[c.z]});if(z?.fertig)out.push({tag:plusMonate(x.tag,12*z.fertig),wert:'Bis dahin fertig sein',satz:gross1(ZAHLWORT[z.fertig])+' Jahre nach der Genehmigung erlischt sie, wenn das Haus nicht fertig ist.',z:[c.z]});return out}},
  {id:'vorbescheid',name:'Vorbescheid',thema:'fristen',felder:[['tag','Bekannt gegeben am','tag']],regel:w=>w('vorbescheid')&&'gilt '+w('vorbescheid').z.satz,
    rechne(x,w){const c=w('vorbescheid'),z=c?.zahlen;return !z||!x.tag?[]:[{tag:nach(x.tag,z),wert:'Bis dahin den Bauantrag stellen',satz:'Der Vorbescheid gilt '+c.z.satz+'.',z:[c.z]}]}}
]);
function fristen(id,x,o){
  const def=FRISTEN.find(d=>d.id===id),a=angaben(o.angaben||{}),t=DATUM.test(s(x?.tag))&&s(x.tag)>'2000'&&s(x.tag)<'2100'?s(x.tag):'';if(!def)return [];
  const gilt=z=>!o.teile||K.pruefe(z,o.teile,o.heute||o.tag,o.koepfe?.get(z.v)||'')==='gilt';return def.rechne({tag:t},buch({...o,tag:t>s(o.tag)?t:o.tag}),{land:o.land,plan:a.plan},gilt).map(r=>({...r,z:r.z.filter(z=>z.zahlen||gilt(z))}));
}

// ---------- Vergleich der Länder ----------
/* Zeilen einer Gruppe oder alle: [{id, name, thema, je:{BY:{satz, z, stand, dann}}, gleich}]; gleich: In allen Ländern steht dasselbe; dann: {ab, satz, z}, was
   ab einem bekannten Tag dort steht; kommt: dasselbe für Länder, die heute dazu nichts haben. */
const folgt=(w,l,tag)=>{const z=zellen(w,l).filter(z=>/^\d{4}-/.test(s(z.ab))&&z.ab>tag).sort((a,b)=>a.ab<b.ab?-1:1)[0];return z?{ab:z.ab,satz:z.satz,z}:null};
function vergleich({tag,heute=tag,teile=null,koepfe=null,laender=LAENDER}){
  const b=Object.fromEntries(laender.map(l=>[l,buch({land:l,tag,heute,teile,koepfe})]));
  return W.GRUPPEN.map(([g,name])=>({gruppe:g,name,zeilen:W.WERTE.filter(w=>w.gruppe===g).map(w=>{const je=Object.fromEntries(laender.map(l=>[l,b[l](w.id)]).filter(x=>x[1]).map(([l,c])=>[l,{satz:c.z.satz,z:c.z,stand:c.stand,dann:folgt(w,l,tag)}])),saetze=new Set(Object.values(je).map(c=>c.satz));const kommt=Object.fromEntries(laender.filter(l=>!je[l]).map(l=>[l,folgt(w,l,tag)]).filter(x=>x[1]));return {id:w.id,name:w.name,thema:w.thema,fehlt:w.fehlt||{},je,kommt,gleich:Object.keys(je).length===laender.length&&saetze.size===1}}).filter(z=>Object.keys(z.je).length)}));
}
/* Zitat einer Zelle, auch ohne geladenen Teil: «Art. 2 Abs. 3 BayBO» */
const zitat=(z,kopf,teil=null)=>K.zitat(kopf,teil||{nr:(kopf?.einheit||'§')+' '+z.s},z.a);

// Aus der Adresse gelesen, nur mit Werten, die es gibt; Zahlen als Zahl, ja und nein als Wahrheit
const angabenRoh=x=>{const a=angaben(x);return Object.fromEntries(FELDER.map(([k])=>[k,x?.[k]===undefined?null:a[k]]).filter(([,v])=>v!==null&&v!==''))};
const anzahl=W.WERTE.reduce((n,w)=>n+Object.keys(w.je).length,0);
return Object.freeze({zaehlt,inWorten,hatThema,angabenRoh,strengstes,ausStudie,anzahl,saetze,NUTZUNG,MENGE,GEBIETE,PLAN,FELDER,LAENDER,GRUPPEN:W.GRUPPEN,MESSEN,FRISTEN,FEST,angaben,alsText,ausText,ausWorten,genug,zahl,zellen,alleZellen,gebraucht,buch,klasse,klassenText,sonderbau,verfahren,pruefen,bald,messen,regelVon,fristen,vergleich,spielflaeche,feiertage,werktag,plusMonate,zitat});
});
