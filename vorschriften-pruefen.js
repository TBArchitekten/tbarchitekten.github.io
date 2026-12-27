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
const kz=n=>s(n).replace('.',','),und=l=>l.length<2?l[0]||'':l.slice(0,-1).join(', ')+' und '+l[l.length-1];

// ---------- Angaben ----------
const NUTZUNG=Object.freeze([['wohnen','Wohnen'],['buero','Büro, Verwaltung'],['gewerbe','Praxis, Werkstatt, Gewerbe'],['laden','Laden'],['gast','Gaststätte'],['beherbergung','Hotel, Pension'],['kita','Kindertagesstätte'],['schule','Schule'],['versammlung','Versammlungsstätte'],['ausstellung','Museum, Ausstellung']]);
// Was außer der Hauptnutzung im Haus sein kann, und wonach es zählt: [Frage, Einheit]
const MENGE=Object.freeze({buero:['Größter Büroraum','m²'],laden:['Verkaufsfläche','m²'],gast:['Gastplätze',''],beherbergung:['Betten',''],kita:['Kinder',''],versammlung:['Personen im größten Raum',''],ausstellung:['Personen im größten Raum','']});
const GEBIETE=Object.freeze([['','nicht festgesetzt'],['WR','WR'],['WA','WA'],['WB','WB'],['MD','MD'],['MDW','MDW'],['MI','MI'],['MU','MU'],['MK','MK'],['GE','GE'],['GI','GI'],['SO','SO']]);
const PLAN=Object.freeze([['ja','ja, ohne Befreiung'],['befreiung','ja, mit Befreiung oder Ausnahme'],['nein','nein'],['34','es gibt keinen: im Ort, § 34 BauGB'],['35','es gibt keinen: Außenbereich, § 35 BauGB']]),PLAN_TEXT=Object.freeze({ja:'Bebauungsplan ohne Befreiung eingehalten',befreiung:'Bebauungsplan mit Befreiung eingehalten',nein:'Bebauungsplan nicht eingehalten','34':'kein Bebauungsplan (§ 34 BauGB)','35':'kein Bebauungsplan, Außenbereich (§ 35 BauGB)'}),ohnePlan=a=>['34','35'].includes(a.plan);
/* Jede Angabe: [Schlüssel, Art, kleinster, größter Wert]. Alles andere fällt weg. */
const FELDER=Object.freeze([['hoehe','zahl',0,400],['geschosse','ganz',1,120],['einheiten','ganz',1,2000],['wohnungen','ganz',0,2000],['groesste','zahl',1,200000],['summe','zahl',1,900000],['geschoss','zahl',1,200000],['bauhoehe','zahl',0,500],['bruestung','zahl',0,400],['garage','zahl',0,200000],['menge','zahl',0,1e6],['gastraum','zahl',0,1e5],['saal','zahl',0,1e5],['weit','zahl',0,2000],['keller','ganz',0,20],
  ['frei','wahr'],['gross','wahr'],['umgebung','wahr'],['tief','wahr'],['nutzung','wahl',NUTZUNG.map(x=>x[0])],['dazu','wahl',Object.keys(MENGE)],['plan','wahl',PLAN.map(x=>x[0])],['gebiet','wahl',GEBIETE.map(x=>x[0])]]);
function angaben(x){
  const a={};for(const [k,art,von,bis] of FELDER){const v=x?.[k];
    if(art==='wahr')a[k]=v===true||v==='ja'||v==='1'?true:v===false||v==='nein'||v==='0'?false:null;else if(art==='wahl')a[k]=von.includes(s(v))?s(v):'';
    else{const n=zahl(v);a[k]=n===null||n<von||n>bis?null:art==='ganz'?Math.round(n):n}}
  if(!a.nutzung)a.nutzung='wohnen';
  // Aus einzelnen Räumen zusammengezählt: Der wahre Wert ist größer. Er entscheidet, wenn er über einer Grenze liegt, nie, wenn er darunter bleibt.
  a.mindestens=(Array.isArray(x?.mindestens)?x.mindestens:[]).filter(k=>k in FLAECHEN&&a[k]!==null);
  // hoechstens: Die Pläne nennen keine Fußbodenhöhen, mehr kann es aber nicht sein. ab_eg: über dem Erdgeschoss gemessen, weil das Gelände nirgends steht.
  a.hoechstens=a.hoehe!==null&&Array.isArray(x?.hoechstens)&&x.hoechstens.includes('hoehe');a.ab_eg=a.hoehe!==null&&!a.hoechstens&&x?.ab_eg===true;
  // hang: Am Gartengeschoss reicht das Gelände so viel tiefer als das Erdgeschoss; im Mittel liegt es irgendwo dazwischen.
  a.hang=a.ab_eg?Math.max(0,zahl(x?.hang)||0):0;
  // Eine Galerie zeigt Kunst, ist aber kein Museum: Dessen Ausnahme in der Versammlungsstättenverordnung gilt für sie nicht.
  a.galerie=x?.galerie===true;
  a.gemeinde=s(x?.gemeinde).trim().slice(0,80);
  /* nutzungen: alles, was außer der Hauptnutzung im Haus ist; mengen: die Zahl dazu, je Nutzung; unten: was nur im Erdgeschoss liegt. So liest sie das Office
     aus den Unterlagen eines Projekts; im Formular gibt es statt dessen «dazu» und «menge». */
  const menge=k=>{const n=zahl(x?.mengen?.[k]);return n===null||n<0||n>1e6?null:n},arten=NUTZUNG.map(y=>y[0]);
  a.unten=(Array.isArray(x?.unten)?x.unten:[]).filter(k=>arten.includes(k));if(a.menge===null)a.menge=menge(a.dazu||a.nutzung);
  a.weitere=[...new Set(Array.isArray(x?.nutzungen)?x.nutzungen:[])].filter(k=>arten.includes(k)&&k!=='wohnen'&&k!==a.nutzung&&k!==a.dazu).map(art=>({art,menge:menge(art)}));
  // In einem Wohnhaus ist jede Wohnung eine Nutzungseinheit; steht nur eine von beiden Zahlen da, gilt sie für beide.
  if(a.nutzung==='wohnen'&&!a.dazu&&!a.weitere.length){if(a.einheiten===null&&a.wohnungen!==null)a.einheiten=Math.max(1,a.wohnungen);if(a.wohnungen===null&&a.einheiten!==null)a.wohnungen=a.einheiten}
  if(a.nutzung!=='wohnen'&&a.wohnungen===null)a.wohnungen=0;
  // Mehrere Wohnungen, im Schnitt unter 250 m²: Dass eine davon über 400 m² hat, wüsste das Büro. Danach fragt niemand; der Satz nennt es. Fehlt die Summe, sagen es
  // das größte Geschoss mal ihre Zahl oder die Räume der Grundrisse (netto), mit reichlich für Wände und was dort nicht beschriftet ist.
  a.netto=zahl(x?.netto);const zusammen=a.summe!==null&&!a.mindestens.includes('summe')?a.summe:a.geschoss!==null&&a.geschosse!==null&&!a.mindestens.includes('geschoss')?a.geschoss*a.geschosse:a.netto>0?a.netto*1.6:0;
  a.kleinteilig=a.nutzung==='wohnen'&&!a.dazu&&!a.weitere.length&&a.wohnungen>1&&a.groesste===null&&zusammen>0&&zusammen/a.wohnungen<=250;
  if(a.einheiten===1){const von=a.summe===null?'groesste':a.groesste===null?'summe':'';a.summe??=a.groesste;a.groesste??=a.summe;if(von&&a.mindestens.includes(von))a.mindestens=[...new Set([...a.mindestens,'summe','groesste'])]}
  return a;
}
/* Ein Wohnhaus mit einer einzigen Wohnung, Einfamilienhaus oder Villa: Nichts, was zwischen Wohnungen gilt, betrifft es. */
const eineWohnung=a=>a.nutzung==='wohnen'&&!a.dazu&&!a.weitere.length&&a.wohnungen===1;
const hoeheText=a=>(a.hoechstens?'höchstens ':'')+m(a.hoehe)+(a.ab_eg?' über dem Erdgeschoss, die Höhe des Geländes fehlt':' über dem Gelände');
// Die Angaben als Satz, für Antworten und Übersichten
function inWorten(x){
  const a=angaben(x),l=[],name=(liste,k)=>liste.find(y=>y[0]===k)?.[1]||'',ab=k=>a.mindestens.includes(k)?'mehr als ':'',z=(k,t)=>{if(a[k]!==null)l.push(t(a[k]))};if(a.nutzung!=='wohnen')l.push(name(NUTZUNG,a.nutzung));
  z('hoehe',n=>'oberster Fußboden '+hoeheText(a));z('geschosse',n=>anz(n,'Geschoss','Geschosse'));if(a.wohnungen)z('wohnungen',n=>eineWohnung(a)?'Einfamilienhaus mit einer Wohnung':anz(n,'Wohnung','Wohnungen'));if(a.einheiten!==null&&a.einheiten!==a.wohnungen)z('einheiten',n=>anz(n,'Nutzungseinheit','Nutzungseinheiten'));
  if(eineWohnung(a)&&a.summe!==null)l.push('Brutto-Grundfläche ohne Keller '+ab('summe')+qm(a.summe));else{z('groesste',n=>'größte Einheit '+ab('groesste')+qm(n));z('summe',n=>'zusammen '+ab('summe')+qm(n))}if(a.dazu)l.push('dazu '+name(NUTZUNG,a.dazu));if(a.menge!==null&&MENGE[a.dazu||a.nutzung])l.push(MENGE[a.dazu||a.nutzung][0]+' '+de(a.menge,0)+(MENGE[a.dazu||a.nutzung][1]?' m²':''));for(const w of a.weitere)l.push('dazu '+name(NUTZUNG,w.art)+(w.menge!==null&&MENGE[w.art]?' ('+MENGE[w.art][0]+' '+de(w.menge,0)+(MENGE[w.art][1]?' m²':'')+')':''));if([a.nutzung,a.dazu,...a.weitere.map(w=>w.art)].includes('gast'))z('gastraum',n=>'Gasträume '+qm(n));
  z('saal',n=>'größter Raum für Veranstaltungen '+qm(n));z('garage',n=>(a.tief?'Tiefgarage ':'Garage ')+qm(n));z('bruestung',n=>'oberste Brüstung '+m(n));if(a.frei===true)l.push('steht frei');if(a.plan)l.push(PLAN_TEXT[a.plan]);if(a.gebiet)l.push('Baugebiet '+a.gebiet);
  return gross1(l.join(', '));
}
/* Die Maße einer Machbarkeit (state.masse, aus machbarkeit-projekt.js) als Angaben; ohne i das Haus mit der höchsten Klasse, bei gleicher das höchste. */
const strengstes=m=>{const l=m?.haeuser||[];let i=0;l.forEach((x,j)=>{if((x.klasse||0)>(l[i].klasse||0)||(x.klasse||0)===(l[i].klasse||0)&&x.hoehe>l[i].hoehe)i=j});return i};
function ausStudie(m,i=strengstes(m)){
  const x=m?.haeuser?.[i];if(!x)return {};const a={nutzung:'wohnen',plan:m.plan==='nein'?'34':m.plan,gebiet:m.gebiet,gross:m.gross===true?true:'',frei:x.frei};for(const k of ['hoehe','geschosse','wohnungen','groesste','summe','geschoss','bauhoehe'])a[k]=x[k];
  return Object.fromEntries(Object.entries(a).filter(([,v])=>v!==undefined&&v!==null&&v!==''));
}
/* Was die anderen Angaben zum Projekt über das Haus sagen (office_projekt_angaben: «Was wird gebaut?», «Was gilt am Grundstück?»). Ein Einfamilienhaus hat eine
   Wohnung, ohne Bebauungsplan gilt § 34 oder § 35 BauGB; Flächen und Höhen stehen dort nicht so, wie die Bauordnung sie misst. */
function ausProjekt({aufgabe,baurecht}={}){
  const a={},n=s(aufgabe?.nutzung),e=Number(aufgabe?.einheiten),wohnen=['villa','efh','mfh'].includes(n);if(wohnen||n==='buero')a.nutzung=wohnen?'wohnen':n;
  if(wohnen){if(e>=1)a.wohnungen=Math.round(e);else if(n!=='mfh')a.wohnungen=1}if(['34','35'].includes(s(baurecht?.art)))a.plan=s(baurecht.art);return a;
}
/* Was ein Projekt über sein Haus weiß, Feld für Feld und mit seiner Herkunft. Zuerst zählt, was jemand eingetragen hat (haus), dann, was im Modell gemessen ist
   (modell, aus modell-kern.js), dann, was das Office in den Unterlagen gelesen hat (gelesen, aus _office/haus-lesen.mjs), ohne Plan mit Höhen die Machbarkeit,
   zuletzt die anderen Angaben zum Projekt.
   Hat das Projekt mehrere Häuser, steht das Eingetragene je Haus unter haus.je[Name]; Bebauungsplan, Baugebiet, Gemeinde und Tag gelten für alle.
   → {werte, belege: {feld: {aus, name, stelle, id, art, zitat, rechnung, hinweis, mindestens}}, nur: {feld: {wert, beleg}} (gelesen als «mindestens»: Damit wird nicht
   gerechnet), haeuser: [{name, kurz}], i, name, kurz, massnahme, namen, raeume: [{name, flaeche, geschoss, beleg}], projekt}
   aus: 'person' | 'modell' | 'gelesen' | 'studie' | 'angabe'. Mengen heißen in belege «mengen.gast», Nutzungen «nutzung.gast». */
/* In Bayern hängen die Abstandsflächen an der Größe der Gemeinde: Über 250 000 Einwohner haben dort nur drei Städte. ortVon: Postleitzahl und Ort einer Adresse */
const ortVon=adresse=>{const x=/(?<!\d)(\d{5})\s+(\p{Lu}[\p{L} .\/-]*)/u.exec(s(adresse));return x?{plz:x[1],ort:x[2].trim()}:null},grosseGemeinde=adresse=>{const x=ortVon(adresse);return !!x&&/^(?:8[01]\d{3} München|904\d\d Nürnberg|861\d\d Augsburg)(?!\p{L})/u.test(x.plz+' '+x.ort)};
/* Die Gemeinde aus einer Adresse, auch ohne Postleitzahl: «Am Hang 3, Musterstadt» */
const gemeindeAus=adresse=>{const x=ortVon(adresse);if(x)return x.ort;const l=s(adresse).split(/[,;·\n]/).map(t=>t.trim()).filter(t=>t&&!/^(?:deutschland|germany|baden-württemberg|bayern)$/i.test(t)).at(-1)||'';return /\d/.test(l)?/\d\s*[a-z]?\s+(\p{Lu}[\p{L} .()\/-]{2,})$/u.exec(l)?.[1]?.trim()||'':l};
/* Baden-Württemberg nennt in der Anlage zur LBOVVO die Gemeinden, in denen die Statik auch bei kleinen Häusern geprüft wird, manche nur mit einzelnen Gemarkungen. Ob der Ort
   dabei ist, sieht das Office selbst nach. → {art:'ganz'|'teil'|'nicht', name, rest} oder null, wenn der Ort oder die Liste fehlt. */
const listeIn=x=>!Array.isArray(x)?[]:x.length===2&&x[0]==='–'&&Array.isArray(x[1])?x[1].flatMap(y=>y?.[0]==='p'?[s(y[1])]:[]):x.flatMap(listeIn);
function erdbeben(gemeinde,teil){
  const o=s(gemeinde),l=listeIn(teil?.inhalt);if(!o||l.length<40)return null;const steht=n=>new RegExp('(?<![\\p{L}-])'+n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?!\\p{L})','iu').test(o);
  for(const z of l){const x=/^(.+?)(?: ((?:nur|ohne) .+))?$/.exec(z),name=x[1].replace(/ \(.*\)$/,'');if(steht(name))return {art:x[2]?'teil':'ganz',name,rest:x[2]||''}}
  const z=l.find(z=>/ nur die Gemarkung/.test(z)&&z.replace(/^.* nur die Gemarkung(?:en)? /,'').split(/, | und /).some(steht));return z?{art:'ganz',name:o,rest:''}:{art:'nicht',name:o,rest:''};
}
/* In einem Wohnhaus ist die Brutto-Grundfläche mindestens ein Zehntel größer als die Summe der Räume (üblich sind 15 bis 25 %). */
const WAENDE=1.1,MIT_WAENDEN='Gelesen sind Nettoflächen; mit den Wänden, mindestens einem Zehntel mehr, liegt die Brutto-Grundfläche über 400 m²',rund2=n=>Math.round(n*100)/100;
const FLAECHEN=Object.freeze({groesste:400,summe:400,geschoss:400}),GEMEINSAM=Object.freeze(['plan','gebiet','gross','umgebung','tag']);
const eigene=(haus,name,mehrere,vorgabe)=>{const {je={},...flach}=haus&&typeof haus==='object'?haus:{};return !mehrere?{...flach,...(je[name]||{})}:{...(vorgabe?flach:Object.fromEntries(Object.entries(flach).filter(([k])=>GEMEINSAM.includes(k)))),...(je[name]||{})}};
/* Räume, die über der Erde liegen und zu einer Nutzungseinheit gehören. Zusammen sind sie kleiner als die Grundfläche der Einheiten, nach der die Klasse geht. */
const OBEN=/^(?:\d{1,2}\. ?)?(?:EG|OG|DG|ZG)(?![a-zäöü])|erdgeschoss|obergeschoss|dachgeschoss|staffelgeschoss|zwischengeschoss/i,KEINE_EINHEIT=/garage|stellpl|carport|technik|hausanschluss|heizung|lüftung|treppe|aufzug|fahrrad|kinderwagen|müll|keller|laubengang|loggia|terrasse|balkon|hof(?![a-zäöü])/i;
const ausRaeumen=l=>{const r=l.filter(x=>x.flaeche>0&&OBEN.test(x.geschoss)&&!KEINE_EINHEIT.test(x.name));return r.length?{wert:Math.round(r.reduce((n,x)=>n+x.flaeche,0)*100)/100,raeume:r}:null};
const AUS_MODELL=Object.freeze(['hoehe','bruestung','geschosse','geschoss','bauhoehe','garage','wohnungen','einheiten']);
function vomProjekt({haus,modell,gelesen,studie,aufgabe,baurecht,ort}={},wahl=null){
  const g=(Array.isArray(gelesen?.haeuser)?gelesen.haeuser:[]).filter(x=>x?.werte&&Object.keys(x.werte).length),st=studie?.masse?.haeuser||[],orte=gelesen?.stellen||{},werte={},belege={},nur={},unter=new Set();
  // Mit Höhen aus Plänen zählen die Pläne; sonst sind die Maße der Machbarkeit genauer als ein Satz darüber.
  const nimmStudie=st.length>0&&!g.some(x=>x.werte.hoehe!==undefined),liste=nimmStudie?st.map((x,j)=>({name:s(x.name)||'Haus '+(j+1),kurz:''})):g.map((x,j)=>({name:s(x.name)||'Haus '+(j+1),kurz:s(x.kurz)}));
  // Mehrere Häuser: zuerst das strengste, also das höchste; am Hang zählt mit, wie tief das Gelände reicht. Sind sie gleich hoch, das größere.
  const streng=x=>[(x?.werte.hoehe??-1)+(x?.belege?.hoehe?.u===1&&x.belege.hoehe.t>0?x.belege.hoehe.t:0),x?.werte.summe??x?.werte.geschoss??0],strenger=(x,y)=>{const [a,b]=streng(x),[c,d]=streng(y);return a>c+EPS||Math.abs(a-c)<=EPS&&b>d};
  const vorgabe=nimmStudie?strengstes(studie.masse):g.reduce((b,x,j)=>strenger(x,g[b])?j:b,0),i=Number.isInteger(wahl)&&wahl>=0&&wahl<liste.length?wahl:vorgabe;
  const h=nimmStudie?(g.length===1?g[0]:null):g[i],wohnt=(h?.werte.nutzung||'wohnen')==='wohnen'&&!(h?.werte.nutzungen||[]).some(k=>k!=='wohnen'),von=b=>b?{aus:'gelesen',...(orte[b.s]||{}),zitat:s(b.z),rechnung:s(b.r),hinweis:s(b.h),mindestens:b.m===1,...(b.x===1?{hoechstens:true}:{}),...(b.u===1?{ab_eg:true}:{})}:null;
  if(h){
    for(const [k,v] of Object.entries(h.werte)){
      const b=h.belege?.[k];if(['nutzungen','mengen','unten'].includes(k)){werte[k]=v;continue}
      // Aus Nettoflächen gelesen: Der wahre Wert ist größer. Das hilft nur, wenn schon er über der Grenze liegt.
      if(b?.m===1&&(!(k in FLAECHEN)||v*(k in FLAECHEN&&wohnt?WAENDE:1)<=FLAECHEN[k])||b?.x===1&&k==='hoehe'&&v>7){nur[k]={wert:v,beleg:von(b)};continue}
      if(b?.m===1&&v<=FLAECHEN[k]){werte[k]=rund2(v*WAENDE);unter.add(k);belege[k]={...von(b),hinweis:MIT_WAENDEN};continue}werte[k]=v;if(k==='hoehe'){if(b?.x===1)werte.hoechstens=['hoehe'];if(b?.u===1){werte.ab_eg=true;if(b.t>0)werte.hang=b.t}}if(k!=='nutzung')belege[k]=von(b);if(b?.m===1)unter.add(k);
    }
    for(const k of Object.keys(h.belege||{}))if(/^(?:nutzung|mengen)\./.test(k))belege[k]=von(h.belege[k]);if(werte.nutzung)belege.nutzung=belege['nutzung.'+werte.nutzung]||null;
  }
  // Das Modell zeigt bei mehreren Häusern nur eines; welches, steht an ihm.
  const mo=modell?.werte&&(liste.length<2||s(modell.haus)===s(liste[i]?.name))?modell:null,vomModell=k=>({aus:'modell',art:'modell',id:s(mo.id),name:s(mo.name),zitat:'',rechnung:s(mo.belege?.[k])});
  const raeume=mo?.raeume?.length>2?mo.raeume.map(r=>({name:s(r.n),flaeche:Number(r.q),geschoss:s(r.g),beleg:vomModell('')})):(Array.isArray(h?.raeume)?h.raeume:[]).map(r=>({name:s(r.n),flaeche:Number(r.q),geschoss:s(r.g),beleg:von({s:r.s})}));
  // Steht nirgends, wie groß die Einheiten zusammen sind, sagen es oft schon die Räume: ein Ausstellungsraum mit 435 m² genügt. In einem Haus mit einer Wohnung
  // zählt das Office die Räume jedes Grundrisses über der Erde (hoehen.netto); die Wände kommen dazu.
  const eine=wohnt&&(werte.einheiten??werte.wohnungen)===1,netto=(Array.isArray(h?.hoehen?.netto)?h.hoehen.netto:[]).filter(x=>x.q>0),ausPlaenen=eine&&werte.summe===undefined&&werte.groesste===undefined&&!nimmStudie&&netto.length?rund2(netto.reduce((n,x)=>n+x.q,0)):0;
  const zusammen=werte.summe===undefined&&!nimmStudie&&!ausPlaenen?ausRaeumen(raeume):null,zahlwort=n=>n<13?['','','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn','elf','zwölf'][n]:s(n);
  if(zusammen?.wert>FLAECHEN.summe){const n=zusammen.raeume.length;werte.summe=zusammen.wert;unter.add('summe');belege.summe={...zusammen.raeume[0].beleg,mindestens:true,hinweis:n===1?zusammen.raeume[0].name+' allein hat so viel.':'Zusammengezählt sind '+zahlwort(n)+' Räume aus den Grundrissen, Netto.'}}
  if(ausPlaenen){
    const b={...von({s:netto[0].s}),mindestens:true,rechnung:netto.map(x=>x.g+' '+de(x.q)).join(' + ')+' m²'},n=netto.reduce((k,x)=>k+x.n,0),mitWand=ausPlaenen*WAENDE;
    // Unter der Grenze sagt die Summe der Räume nichts Sicheres: Die Wände könnten das Haus noch darüber bringen.
    if(mitWand>FLAECHEN.summe){werte.summe=rund2(mitWand);unter.add('summe');belege.summe={...b,hinweis:zahlwort(n)+' Räume in den Grundrissen über der Erde haben zusammen '+qm(ausPlaenen)+' Netto; mit den Wänden, mindestens einem Zehntel mehr, sind es über '+qm(FLAECHEN.summe)}}
    else nur.summe={wert:ausPlaenen,beleg:b}
  }
  if(wohnt&&(werte.wohnungen??werte.einheiten)>1&&!nimmStudie&&netto.length&&(h.hoehen.geschosse||[]).filter(x=>x.e>=0&&x.a!==0).every(x=>netto.some(y=>y.g===x.n)))werte.netto=rund2(netto.reduce((n,x)=>n+x.q,0));
  if(h?.hoehen?.keller>0&&werte.keller===undefined)werte.keller=h.hoehen.keller;
  // Eine Tiefgarage liegt unter der Erde und ist damit eine geschlossene Garage.
  if(werte.garage>0&&/tiefgarage|(?<!\p{L})TG(?!\p{L})/iu.test(s(h?.belege?.garage?.z)))werte.tief=true;
  {const g=gemeindeAus(s(ort)||s(gelesen?.ort?.adresse));if(g)werte.gemeinde=g}
  if(grosseGemeinde(s(ort)||s(gelesen?.ort?.adresse))){werte.gross=true;belege.gross={aus:'angabe',art:'angabe',name:'Adresse des Projekts'}}
  {const heisst=[h?.name,h?.kurz,h?.namen?.ausstellung,h?.namen?.versammlung].map(s).join(' ');if([werte.nutzung,...(werte.nutzungen||[])].includes('ausstellung')&&/galerie|kunstraum|showroom/i.test(heisst)&&!/muse(?:um|en)/i.test(heisst))werte.galerie=true}
  if(nimmStudie)for(const [k,v] of Object.entries(ausStudie(studie.masse,i))){werte[k]=v;belege[k]={aus:'studie',art:'studie',id:s(studie.id),name:s(studie.masse.name)||'Machbarkeit'}}
  if(mo)for(const k of AUS_MODELL){const v=mo.werte[k];if(typeof v!=='number'||!isFinite(v))continue;werte[k]=v;delete nur[k];unter.delete(k);belege[k]=vomModell(k);if(k==='hoehe'){delete werte.hoechstens;delete werte.ab_eg;delete werte.hang}}
  for(const [k,v] of Object.entries(ausProjekt({aufgabe,baurecht})))if(werte[k]===undefined&&(!['wohnungen','nutzung'].includes(k)||(werte.nutzung||'wohnen')==='wohnen')&&(k!=='wohnungen'||liste.length<2)){werte[k]=v;belege[k]={aus:'angabe',art:'angabe',name:'Angaben zum Projekt'}}
  for(const [k,v] of Object.entries(eigene(haus,liste[i]?.name||'',liste.length>1,i===vorgabe))){
    if(v===null||v===undefined||v==='')continue;
    if(k==='mengen'){werte.mengen={...werte.mengen,...v};for(const a of Object.keys(v))belege['mengen.'+a]={aus:'person'}}else{werte[k]=v;belege[k]={aus:'person'};unter.delete(k);if(k==='hoehe'){delete werte.hoechstens;delete werte.ab_eg;delete werte.hang}if(k==='wohnungen'&&werte.einheiten===undefined)delete nur.einheiten}
  }
  // Ein Haus mit einer einzigen Einheit: Sie ist nicht größer als alles, was über der Erde liegt.
  if(mo?.werte.oberirdisch>0&&werte.groesste===undefined&&(werte.einheiten??werte.wohnungen)===1){werte.groesste=mo.werte.oberirdisch;delete nur.groesste;belege.groesste=vomModell('oberirdisch')}
  // Die Hauptnutzung steht nicht noch einmal unter den weiteren.
  if(werte.nutzungen){werte.nutzungen=werte.nutzungen.filter(k=>k!==(werte.nutzung||'wohnen'));if(!werte.nutzungen.length)delete werte.nutzungen}
  for(const k of Object.keys(nur))if(werte[k]!==undefined)delete nur[k];if(unter.size)werte.mindestens=[...unter];
  return {werte,belege,nur,haeuser:liste,i,vorgabe,name:liste[i]?.name||'',kurz:s(h?.kurz),massnahme:s(h?.massnahme),namen:h?.namen||{},raeume,hoehen:h?.hoehen||null,projekt:(Array.isArray(gelesen?.projekt)?gelesen.projekt:[]).map(x=>({...x,beleg:von(x)}))};
}
/* Woher eine Angabe stammt, für Menschen: «SN_AA_001 Schnitt A-A, Seite 1», «Projektwissen, Festlegungen», «im Büro eingetragen» */
const ohneEndung=n=>s(n).replace(/\.(?:pdf|docx?|xlsx?|pptx?|png|jpe?g|txt|eml|msg)$/i,'');
function herkunft(b){
  if(!b)return '';if(b.aus==='person')return 'im Büro eingetragen';if(b.aus==='modell')return 'Modell «'+s(b.name).replace(/\.ifc(?:zip)?$/i,'')+'»';if(b.aus==='angabe'||b.art==='angabe')return 'Angaben zum Projekt';if(b.art==='entscheidung')return 'Entscheidung'+(b.am?', Stand '+K.datum(b.am):'');if(b.aus==='studie'||b.art==='studie')return /^machbarkeit/i.test(s(b.name))?s(b.name):'Machbarkeit «'+s(b.name)+'»';
  return ohneEndung(b.name).replace(/^Projektwissen · /,'Projektwissen, ')+(b.stelle?', '+b.stelle:'');
}
/* Was das Projekt selbst zum Baurecht festhält (projekt aus der Lesung), und zu welchen Themen es gehört */
const SACHE=Object.freeze({gebaeudeklasse:['Gebäudeklasse','gebaeudeklasse'],sonderbau:['Sonderbau','sonderbau'],versammlung:['Versammlungsstätte','sonderbau versammlung'],verfahren:['Verfahren','verfahren verfahrensfrei'],statik:['Tragwerk','nachweise tragwerk'],brandschutz:['Brandschutz','nachweise sonderbau rettungsweg'],rettungsweg:['Rettungswege','rettungsweg treppe treppenraum flur'],
  aufzug:['Aufzug','aufzug'],barrierefrei:['Barrierefreiheit','barrierefrei aufzug'],stellplatz:['Stellplätze','stellplatz garage'],abstand:['Abstandsflächen','abstand'],bebauungsplan:['Bebauungsplan','zulaessig befreiung mass vollgeschoss'],denkmal:['Denkmalschutz','denkmal'],nachbar:['Nachbarn','nachbar'],energie:['Energie','energie solar laden'],andere:['Außerdem','']});
const zurSache=(sache,thema)=>(' '+(SACHE[sache]?.[1]||'')+' ').includes(' '+thema+' ');
/* Das Haus für die Assistenten: was es ist, womit gerechnet wird, woher das kommt und was das Projekt dazu schon festhält */
function inKuerze(q,themen=null){
  const ohne=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==''&&!(Array.isArray(v)&&!v.length)));
  return ohne({was:q.kurz,name:q.haeuser.length>1?q.name:'',weitere_haeuser:q.haeuser.length>1?q.haeuser.filter((x,i)=>i!==q.i).map(x=>x.name):[],masse:inWorten(q.werte),aus:[...new Set(Object.values(q.belege).map(herkunft).filter(Boolean))].slice(0,8).join('; '),
    festgehalten:q.projekt.filter(x=>!themen||[...themen].some(t=>zurSache(x.thema,t))).map(x=>({zu:SACHE[x.thema]?.[0]||'Außerdem',stand:x.stand,satz:x.satz,quelle:herkunft(x.beleg)}))});
}
// Für die Adresse: «hoehe:9.8,wohnungen:8,plan:ja» und zurück
const alsText=x=>{const a=angaben(x);return FELDER.map(([k])=>[k,x?.[k]===undefined||x?.[k]===null||x?.[k]===''?null:a[k]]).filter(([k,v])=>v!==null&&v!==''&&!(k==='nutzung'&&v==='wohnen')).map(([k,v])=>k+':'+(v===true?'ja':v===false?'nein':v)).join(',')};
const ausText=t=>Object.fromEntries(s(t).split(',').map(p=>{const i=p.indexOf(':');return [p.slice(0,i).trim(),p.slice(i+1).trim()]}).filter(([k,v])=>FELDER.some(f=>f[0]===k)&&v));
/* Maße, wie jemand sie schreibt oder diktiert: «Viergeschossiges Wohnhaus, 8 Wohnungen, oberster Fußboden 9,60 m, größte Wohnung 140 m², WA, ohne Befreiung».
   Gelesen wird von links nach rechts, auch ohne Kommas: Eine Zahl gehört zu dem Wort davor («Garage 45 m²») oder, steht dort keines, zu dem dahinter
   («45 m² Garage»), und jedes Wort zu einer Zahl. Genommen wird nur, was eindeutig ist; was zwei Dinge heißen kann, steht in unklar. offen: was noch
   dasteht und zu keiner Angabe gehört; hinweise: beides zusammen, sobald der Text fertig ist (beim Tippen nur unklar). rest: der Text ohne die Maße;
   allgemein: Er beschreibt nur ein Haus oder fragt dazu nach nichts Bestimmtem. */
const IN_ZAHL=Object.freeze({ein:1,zwei:2,drei:3,vier:4,'fünf':5,sechs:6,sieben:7,acht:8,neun:9,zehn:10,elf:11,'zwölf':12}),ZAHLEN_AB_2=Object.keys(IN_ZAHL).slice(1).join('|')+'|(?:drei|vier|fünf|sech|sieb|acht|neun)zehn|(?:(?:ein|zwei|drei|vier|fünf|sechs|sieben|acht|neun)und)?(?:zwanzig|drei(?:ß|ss)ig|vierzig|fünfzig|sechzig|siebzig|achtzig|neunzig)',re=(x,f='iu')=>new RegExp(x,f);
// «ein Geschoss mehr» ist keine Angabe zum Haus, «eingeschossig» schon
const ANZ='(?<![\\p{L}\\d.,])(\\d{1,4}|'+ZAHLEN_AB_2+')',AUCH_EIN='(?<![\\p{L}\\d.,])(\\d{1,3}|ein|'+ZAHLEN_AB_2+')[- ]?',GROSS='(\\d{1,3}(?:\\.\\d{3})+|\\d+(?:[.,]\\d+)?)\\s*',ENDE='(?!\\p{L})',ETWA='(?:(?:ca|etwa|rund)\\s*)?',wieviel=x=>wortzahl(x)??Number(x);
const IN_STUECK=[['geschosse',ANZ+'\\s*(?:oberirdische[rn]?\\s+)?(?:geschosse?n?|etagen|stockwerken?)'+ENDE],['geschosse',AUCH_EIN+'geschossig(?:e[mnrs]?)?'+ENDE],['wohnungen',ANZ+'\\s*(?:wohnungen|wohnung|wohneinheiten?|whg|we)'+ENDE],['wohnungen',AUCH_EIN+'familienhaus(?:es)?'+ENDE],['einheiten',ANZ+'\\s*(?:nutzungseinheiten?|einheiten|ne)'+ENDE]];
// Die Worte zu einem Maß: [Feld, Einheit, Worte]. Was kein Feld ist (gf, wf, laden), wird genannt mit dem, was gebraucht wird.
const IN_MASS=[['garage','m²','(?:tief|mittel|gro(?:ß|ss)|klein)?garagen?','(?:tief|mittel|gro(?:ß|ss)|klein)?garagen?(?:[^\\d,;]{0,12}?(?:bgf|fläche))?'],['groesste','m²','(?:größte|groesste)[rnms]?\\s+(?:wohnung|wohneinheit|nutzungseinheit|einheit|(?:we|ne)(?!\\p{L}))'],['summe','m²','bgf|brutto-?grundfläche|zusammen|insgesamt|gesamtfläche'],['geschoss','m²','(?<!brutto-?)grundfläche|größte[sn]?\\s+geschoss|(?:je|pro)\\s+geschoss'],['gf','m²','geschossfläche'],['wf','m²','(?:wohn|nutz|netto-?raum)fläche|(?:wfl?|nuf|nrf)(?!\\p{L})'],
  ['gastraum','m²','gast(?:raum|räumen?)'],['saal','m²','(?:veranstaltungs|versammlungs|mehrzweck)(?:raum|räumen?|saal)|(?<!\\p{L})saal(?!\\p{L})'],['verkauf','m²','verkaufsfläche'],['laden','m²','(?:laden|läden|supermarkt)(?!\\p{L})'],['bueroraum','m²','größte[rn]?\\s+büro(?:raum)?'],['bauhoehe','m','(?:first|gebäude|gesamt|bau)höhe|höhe der (?:ganzen )?anlage'],['bruestung','m','oberste[rn]?\\s+(?:fenster)?brüstung']]
  .map(([k,e,wort,vorn=wort])=>[k,e,re('(?<!\\p{L})(?:'+vorn+')','giu'),re('^\\s*(?:(?:gro(?:ß|ss)e[rnms]?|in\\s+der|für(?:\\s+die)?|als|die|der)\\s+)?(?:'+wort+')')]);
const IN_MENGE=[['gast',ANZ+'\\s*(?:gast|sitz)plätze'],['beherbergung',ANZ+'\\s*(?:gäste)?betten'],['kita',ANZ+'\\s*kindern?'+ENDE],['versammlung',ANZ+'\\s*(?:besucher|personen)']];
const IN_NUTZUNG=[['wohnen','wohn(?:haus|gebäude|ung|en(?!\\p{L})|einheit)|familienhaus|(?<!\\p{L})(?:efh|mfh|zfh|dhh)(?!\\p{L})|doppelhaus|reihenhaus'],['kita','(?<!\\p{L})kita|kindergarten|kindertages'],['schule','(?<!\\p{L})schul(?:e|haus|gebäude)(?!\\p{L})'],['beherbergung','hotel|(?<!\\p{L})pension(?!\\p{L})|beherbergung'],['gast','gaststätte|gastr[aä]um|restaurant|wirtshaus|(?<!\\p{L})café'],['laden','(?<!\\p{L})(?:laden|läden|supermarkt)(?!\\p{L})|verkaufs(?:stätte|fläche)|einzelhandel'],
  ['versammlung','versammlungsstätte|(?<!\\p{L})(?:konzert|veranstaltungs)saal|(?:veranstaltungs|versammlungs)raum'],['buero','(?<!\\p{L})büro|verwaltungsgebäude'],['gewerbe','(?<!\\p{L})(?:arzt)?praxis|werkstatt|gewerbe(?!gebiet)']].map(([k,x])=>[k,re(x)]);
const IN_GEBIET=[['WA','allgemeine[snm]? wohngebiet'],['WR','reine[snm]? wohngebiet'],['MDW','dörfliche[snm]? wohngebiet'],['MD','dorfgebiet'],['MI','mischgebiet'],['MU','urbane[snm]? gebiet'],['MK','kerngebiet'],['GE','gewerbegebiet'],['GI','industriegebiet']].map(([k,x])=>[k,re(x)]);
// Diktiert: «neun Meter sechzig», «neun Komma sechs Meter»
const ZEHNER={zwanzig:20,'dreißig':30,vierzig:40,'fünfzig':50,sechzig:60,siebzig:70,achtzig:80,neunzig:90},wortzahl=w=>{w=s(w).toLowerCase().replace('dreissig','dreißig');if(w==='eins')return 1;const h=/^(\p{L}*?)(tausend|hundert)(?:und)?(\p{L}*)$/u.exec(w);if(h){const v=h[1]?wortzahl(h[1]):1,r=h[3]?wortzahl(h[3]):0,f=h[2]==='tausend'?1000:100;return v===null||r===null||v>99||r>=f?null:v*f+r}if(IN_ZAHL[w]||ZEHNER[w])return IN_ZAHL[w]||ZEHNER[w];const z=/^(drei|vier|fünf|sech|sieb|acht|neun)zehn$/.exec(w),u=/^(ein|zwei|drei|vier|fünf|sechs|sieben|acht|neun)und(\p{L}+)$/u.exec(w);
  return z?10+{drei:3,vier:4,'fünf':5,sech:6,sieb:7,acht:8,neun:9}[z[1]]:u&&ZEHNER[u[2]]?IN_ZAHL[u[1]]+ZEHNER[u[2]]:/^\d{1,3}$/.test(w)?Number(w):null},zwei=n=>String(n).padStart(2,'0');
const NACH_ZAHL='\\s*(?:%|°|(?:m²?|cm|we|ne|whg)(?!\\p{L})|geschossen?(?!\\p{L})|wohnung|wohneinheit|nutzungseinheit|einheit|oberirdisch|etagen|stockwerk|(?:gäste)?betten|kinder|personen|besucher|(?:gast|sitz|stell)?plätz|zimmer|garagen)';
// «neun Meter sechzig»; «13 m ein Treppenraum» und «9 m zehn Wohnungen» sind keine Zentimeter
const diktiert=t=>t.replace(re('(?<![\\p{L}\\d.,])(\\p{L}+|\\d{1,3})\\s+m\\s+(?:und\\s+)?(\\p{L}+|\\d{1,2})(?:(\\s*(?:cm|zentimetern?))(?!\\p{L})|(?!\\p{L}|\\d|'+NACH_ZAHL+'))','giu'),(x,a,b,cm)=>{const n=wortzahl(a),c=wortzahl(b);return n===null||c===null||c>99||!cm&&(c<10||/^\d+$/.test(a)&&/^\d+$/.test(b))?x:n+','+zwei(c)+' m'})
  .replace(/(?<![\p{L}\d.,])(\p{L}+|\d{1,4})\s+komma\s+(\p{L}+|\d{1,2})(?!\p{L}|\d)/giu,(x,a,b)=>{const n=wortzahl(a),c=wortzahl(b);return n===null||c===null?x:n+','+c})
  .replace(/(?<![\p{L}\d.,-])(\p{L}{3,})(\s+(m²|m(?!\p{L}))?)/giu,(x,a,b,e)=>{const n=wortzahl(a);return n===null||!e&&n<100?x:n+b});
// Ein Fußboden mit dem Geschoss, zu dem er gehört: «OKFF DG +9,60», «Fußboden im 3. OG 9,60 m»
const BODEN=re('(?<!\\p{L})(?:ok\\s?(?:fertig)?(?:ff?b?|rfb|fu(?:ß|ss)b[oö]den)|ff?b|fu(?:ß|ss)b[oö]den(?:s|höhe|oberkante)?)(?!\\p{L})(?:[^\\d,;]{0,15}?(?<!\\p{L})(dg|dachgeschoss(?:es)?|sg|staffelgeschoss(?:es)?|\\d\\.?\\s*(?:og|obergeschoss(?:es)?)(?!\\p{L})))?'),UNTEN=/(?<!\p{L})(?:eg|erdgeschoss|ug|keller|untergeschoss)/iu;
// Was zwischen dem Wort und seiner Zahl stehen darf: «größte Wohnung im Dachgeschoss mit 140 m²». Steht ein anderes Ding dazwischen, gehört die Zahl zu ihm.
const BINDET='(?:und|mit|sowie|bei|von|zu|auf|in|im|am|ab|für|dazu|plus|ist|hat|sind|ca|etwa|rund)',DAZWISCHEN=re('^(?:'+BINDET+'|der|die|das|dem|den|des|eine[rmn]?|gr(?:oß|öße)e?|(?:nutz|brutto)?fläche|bgf|brutto|grundfläche|liegt|liegen|beträgt|misst|soll|wird|werden|kommt|max|maximal|höchstens|genau|gut|knapp|circa|ungefähr|jeweils|über|gelände|ok|höhe|eg|og|dg|(?:erd|ober|dach|staffel)geschoss|geschoss|oben|gesamt|haus|hauses|gebäudes?|wohnung|einheit)$'),dichtDran=x=>(x.match(/\p{L}+/gu)||[]).every(y=>DAZWISCHEN.test(y));
// Der oberste Fußboden: beide Worte, in welcher Reihenfolge auch immer
const OBERST=/(?<!\p{L})(?:oberste|höchste|letzte)[rnms]?(?!\p{L})/iu,FLUR=/(?<!\p{L})(?:ok\s?ff\p{L}*|(?:ok\s?)?ff?b(?!\p{L})|fu(?:ß|ss)b[oö]den\p{L}*|geschoss(?:es)?(?!\p{L})|ebene)/giu;
const oberster=x=>{const o=OBERST.exec(x),f=[...x.matchAll(FLUR)].pop();if(!o||!f)return null;let a=Math.min(o.index,f.index);a-=/(?:ok\s?ff\p{L}*|oberkante|höhe)\s+(?:des\s+|der\s+)?$/iu.exec(x.slice(0,a))?.[0].length||0;const b=Math.max(o.index+o[0].length,f.index+f[0].length);return dichtDran(x.slice(b))?{k:'hoehe',a,b}:null};
// Geschosse als Liste: «EG + 2 OG + DG», «Erdgeschoss, Obergeschoss und Dachgeschoss»
const ORDNUNG={erste:1,zweite:2,dritte:3,vierte:4,'fünfte':5},WIE='(?:(?:\\d|ein|'+ZAHLEN_AB_2+'|(?:erste|zweite|dritte|vierte|fünfte)[smnr]?)\\.?\\s*)?',OBERE='(?:og|obergeschosse?n?|dg|dachgeschoss|sg|staffelgeschoss)(?!\\p{L})',LISTE='(?<!\\p{L})(?:eg|erdgeschoss)((?:\\s*(?:[,/+&]|und|plus|sowie|mit)\\s*(?:einem?\\s+)?(?:ausgebaute[mns]?\\s+)?(?:(?:\\d\\.|(?:erste|zweite|dritte|vierte)[smnr]?)\\s*(?:,|und|bis|/|\\+)\\s*)*'+WIE+OBERE+')+)';
function geschosseAus(liste){
  let og=0,dach=0;
  for(const m of liste.matchAll(re('('+WIE+')('+OBERE+')','giu'))){const w=m[1].replace(/[.\s]/g,'').toLowerCase(),n=w?Number(w)||IN_ZAHL[w]||ORDNUNG[w.replace(/[smnr]$/,'')]||1:1;if(/^(?:og|ober)/i.test(m[2]))og=Math.max(og,n);else dach=1}
  return 1+og+dach;
}
// Worte, die eine Beschreibung des Hauses ausmachen; steht etwas anderes da, ist es eine Frage zu einer Sache.
const BESCHREIBT=re('^(?:\\p{L}|ca|etwa|rund|jeweils|je|zu|zum|der|die|das|den|dem|des|ein(?:e[rnms]?)?|im|in|am|an|auf|bei|für|von|vom|bis|über|unter|mit|und|sowie|plus|auch|ohne|kein(?:en)?|nach|hat|haben|ist|sind|liegt|wird|oben|unten|darüber|darunter|davon|inkl|inklusive|einschließlich|keller|neue[rs]?|unser(?:e[mnrs]?)?|diese[mnrs]?|bitte|prüfen?|'+ZAHLEN_AB_2+
  '|\\p{L}*(?:haus|hauses|häuser|gebäudes?|geschoss(?:e[ns]?|ige[mnrs]?|ig)?|wohnung(?:en)?|einheit(?:en)?|garage|garagen|brüstung|höhe|fläche|gebiets?|stätte|büro|raum|räumen?|hälfte|villa|villen)|neubaus?|anbaus?|entwurfs?|projekte?s?|variante|oberirdische?[rn]?|oberste[mnrs]?|höchste[mnrs]?|letzte[mnrs]?|größte[mnrs]?|groesste[mnrs]?|fu(?:ß|ss)b[oö]dens?|okff|ok|ff|gelände[s]?|etagen|stockwerken?|bgf|brutto|zusammen|insgesamt|whg|we|ne|efh|mfh|zfh|dhh|dg|sg|st|laden|läden|supermarkt|einzelhandel|kita|kindergarten|hotel|pension|restaurant|café|schule|praxis|werkstatt|gewerbe|betten|kindern?|gastplätze|sitzplätze|plätzen?|zimmern?|stellplätzen?|eg|og|ug|ebene|ebenerdig(?:e[mnrs]?)?|\\p{L}*dach|komma|gr?fz|grz|besucher|personen|bebauungsplan|bplan|plan|befreiung|ausnahme|eingehalten|freistehend(?:e[mnrs]?)?|allgemeine[mns]?|reine[mns]?|dörfliche[mns]?|urbane[mns]?|w[rab]|m[idku]|mdw|g[ei]|so)$');
// Fragen nach nichts Bestimmtem: «Was gilt für unser Haus?», «Worauf müssen wir achten?»
const HAUSWORT='haus|hauses|gebäudes?|entwurfs?|projekte?s?|bauvorhabens?',HIER=re('(?<!\\p{L})(?:'+HAUSWORT+')(?!\\p{L})'),BEIWORT=re('^(?:'+HAUSWORT+'|der|die|das|den|dem|des|ein(?:e[rnms]?)?|im|in|am|an|auf|bei|für|von|vom|zu|zum|mit|und|auch|nach|hat|ist|sind|wird|neue[rs]?|unser(?:e[mnrs]?)?|diese[mnrs]?|bitte|prüfen?)$');
const ALLGEMEIN=re('^(?:was|welche[mnrs]?|worauf|woran|wie|gilt|gelten|(?:be)?achten|anforderung(?:en)?|vorgaben?|vorschrift(?:en)?|regeln?|pflichten?|bauordnung|landesbauordnung|muss|müssen|sollen?|darf|dürfen|kann|können|möchten?|wollen|brauch(?:e|en|t)|haben|ich|wir|uns|man|es|zeige?|planen?|plant|geplant|bauen|baue|dafür|dabei|hier|da|daraus|folgt|alles|wichtig|nötig|notwendig|erforderlich|bayern|baden|württemberg|nordrhein|westfalen|nrw|hessen|berlin|brandenburg|sachsen|mecklenburg|vorpommern)$');
const fragtAllgemein=t=>{const w=s(t).match(/\p{L}+/gu)||[];return w.length>0&&w.every(x=>BEIWORT.test(x)||ALLGEMEIN.test(x))},meintHaus=t=>HIER.test(s(t))&&fragtAllgemein(t);
const TRENNT=/[;\n]|,(?!\d)|(?<!\d)[.!?](?=\s|$)/gu;
// «Traufhöhe 9,20 m oberster Fußboden 6,40 m»: Die erste Zahl hat schon ihr Wort, auch wenn es hier nicht zählt; das nächste gehört ihr nicht.
const HAUSART=/^(?:\p{L}*(?:villa|bau|haus|gebäude|anlage|hof|hotel|markt|halle|praxis|werkstatt|laden|büro|schule|kita|restaurant|café|pension|garten|saal|stätte)|objekt|projekt|entwurf|variante|\p{L})$/iu,DING=/(?:.höhe|.fläche|neigung|breite|länge|tiefe|abstand|weg|terrasse|balkon|grundstück|zufahrt|treppe|fenster|keller|raum|grenze|brüstung)$/iu;
const eigenesWort=x=>{const l=(x.match(/\p{L}+/gu)||[]).filter(y=>!DAZWISCHEN.test(y)).pop();return !!l&&(DING.test(l)||/^\p{Lu}/u.test(l)&&!BESCHREIBT.test(l)&&!HAUSART.test(l)&&K.hatSache(l))};
// Ein Rest mit mehreren Zahlen, geteilt: jede mit den Worten davor und ihrer Einheit («Traufhöhe 9,20 m», «14 Stellplätze», «0,90 x 1,20 m»)
const JE_ZAHL=/[^\d]*(?:\d+[.,]\d[\d.,]*|\d+(?=\s*(?:m²|m|cm|%|°)(?!\p{L})|\.)|\d+\s*(?:\p{Ll}+\s+\p{Lu}\p{L}*|\p{L}+)|\d+)\.?(?:\s*(?:m²|m|cm|%|°)(?!\p{L})|\s*\p{L}*geschoss\p{L}*|\s*OG(?!\p{L}))?(?:\s*x\s*\d[\d.,]*(?:\s*(?:m|cm)(?!\p{L}))?)?/gu,
  jeZahl=x=>{const l=x.match(JE_ZAHL);if(!l)return [x];const i=l.length-1,nach=/^\s*(?:\p{Ll}+\s+)?\p{L}+/u.exec(x.slice(l.join('').length));if(nach&&!/\p{L}/u.test(l[i].replace(/m²?/g,'')))l[i]+=nach[0];return l};
function ausWorten(text){
  const t=diktiert(s(text).replace(/[\u00a0\u202f]/g,' ').replace(/(?<!\p{L})(?:qm|m2|quadratmetern?)(?!\p{L})/giu,'m²').replace(/(?<!\p{L})metern?(?!\p{L})/giu,'m').replace(/(?<!\p{L})(ca|inkl|max|min|mind)\./giu,'$1')).replace(re('(\\d+)\\s*m\\s+(\\d{2})(?!\\d|[.,]\\d|'+NACH_ZAHL+')','giu'),'$1,$2 m');
  const w={},unklar=[],offen=[],mengen=[],setz=(k,v)=>{if(w[k]===undefined&&v!==null&&v!==''&&!Number.isNaN(v))w[k]=v};
  // weg: Stellen, die gelesen sind; raus: was davon auch in der Frage nicht mehr steht. Eine Stelle zählt nur einmal.
  const weg=[],raus=[],nimm=(a,b,c=a,d=b)=>{weg.push([a,b]);raus.push([c,d])},frei=(a,b)=>!weg.some(([x,y])=>a<y&&b>x),alle=x=>[...t.matchAll(typeof x==='string'?re(x,'giu'):x)].map(m=>Object.assign(m,{a:m.index,b:m.index+m[0].length})).filter(m=>frei(m.a,m.b)),lies=x=>{const m=alle(x)[0];if(m)nimm(m.a,m.b);return m},sag=(l,m,satz)=>l.push('«'+(typeof m==='string'?m:m[0]).trim()+'»: '+satz);

  // ---- Fertige Wendungen ----
  const roh=lies(/(?<=^|[\s(])(?:[a-z]+:[^,\s]+)(?:,\s?[a-z]+:[^,\s]+)*/gu);if(roh)Object.assign(w,angabenRoh(ausText(roh[0])));
  // «3 Einheiten zu je 380 m²»: jede so groß, zusammen das Dreifache; «8 Wohnungen von 60 bis 140 m²»: die größte zählt
  const EINE='(wohnungen|wohneinheiten|we|nutzungseinheiten|einheiten|ne)',je=lies(ANZ+'\\s*'+EINE+'\\s*,?\\s*(?:mit|zu|von)?\\s*(?:je|jeweils|à)\\s*'+ETWA+GROSS+'m²');
  if(je){setz(/^w/i.test(je[2])?'wohnungen':'einheiten',wieviel(je[1]));setz('groesste',zahl(je[3]));setz('summe',Math.round(wieviel(je[1])*zahl(je[3])*100)/100)}
  const spanne=/(?<!\p{L})(?:wohnungen|wohneinheiten|we|nutzungseinheiten|einheiten|ne)(\s*,?\s*(?:mit\s+|von\s+|zwischen\s+)?\d+(?:[.,]\d+)?\s*(?:m²\s*)?(?:bis(?:\s+zu)?|(?<=zwischen\s[^–-]*)und|-|–)\s*(\d+(?:[.,]\d+)?)\s*m²)/giu.exec(t);if(spanne){setz('groesste',zahl(spanne[2]));const b=spanne.index+spanne[0].length;nimm(b-spanne[1].length,b)}
  const eine=lies('(?<![\\p{L}\\d.,])(?:eine|1)\\s+(wohnung|wohneinheit|nutzungseinheit|einheit)\\s*(?:mit|von|à|zu)?\\s*'+ETWA+GROSS+'m²');if(eine){setz(/^w/i.test(eine[1])?'wohnungen':'einheiten',1);setz('groesste',zahl(eine[2]));setz('summe',zahl(eine[2]))}
  else if(lies(/(?<![\p{L}\d.,])(?<!(?:je|pro|für|in|als)\s)eine\s+wohnung(?=\s*(?:$|[,;.:?]|und(?!\p{L})))/giu))setz('wohnungen',1);

  // ---- Was sich zählen lässt ----
  // «E+1+D», wie es in Plänen steht; «3 Vollgeschosse und Staffelgeschoss»; «EG + 2 OG + DG»
  const e=lies(/(?<![\p{L}\d+])E\s?\+\s?(\d)(\s?\+\s?(?:DG|D|SG|St|S)(?!\p{L}))?/gu),dach=lies(ANZ+'\\s*(?:geschossen?|vollgeschossen?(?:\\s+mit)?)\\s*(?:und|\\+|plus|(?<=mit))\\s*(?:einem?\\s+|ein\\s+)?(?:ausgebaute[mns]?\\s+)?(?:(?:staffel|dach|terrassen)geschoss|(?:dg|sg)(?!\\p{L}))'),liste=lies(LISTE);
  if(e)setz('geschosse',1+Number(e[1])+(e[2]?1:0));if(dach)setz('geschosse',wieviel(dach[1])+1);if(liste)setz('geschosse',geschosseAus(liste[1]));
  const nurDach=w.geschosse===undefined?lies(ANZ+'\\s*geschossen?\\s*(?:und|\\+|plus|mit)\\s*(?:einem?\\s+)?(?:sattel|walm|mansard)?dach'+ENDE):null;if(nurDach)sag(offen,nurDach,'Ein Dachgeschoss, in dem Aufenthaltsräume möglich sind, zählt als Geschoss mit.');
  const jeGeschoss=lies(ANZ+'\\s*(?:wohnungen|wohneinheiten|we)\\s+(?:je|pro)\\s+geschoss'+ENDE);
  for(const [k,x] of IN_STUECK)for(const m of alle(x)){
    // Die Geschosse einer Garage sind nicht die des Hauses.
    if(k==='geschosse'&&(nurDach||/garage\s+(?:mit|auf|über|in)\s+$/iu.test(t.slice(0,m.a))||/^\s+(?:tief)?garage(?!\s*(?:mit\s+)?\d)/iu.test(t.slice(m.b))))continue;
    if(frei(m.a,m.b)&&(w[k]===undefined||w[k]===wieviel(m[1]))){setz(k,wieviel(m[1]));nimm(m.a,m.b)}
  }
  if(w.geschosse&&!e&&!dach&&!liste){const m=alle(/(?<!\p{L})(?:ein|dazu|darüber|oben|zusätzlich)\s+(?:ein\s+)?(?:ausgebautes\s+|zurückgesetztes\s+)?(?:staffel|dach|terrassen)geschoss(?!\p{L})/giu)[0];if(m){sag(offen,m,'Es zählt mit. Ist es in den '+w.geschosse+' Geschossen enthalten?');nimm(m.a,m.b,0,0)}}
  // «Wohnungen: 8, Geschosse: 4»
  for(const [k,x] of [['geschosse','geschosse|etagen|stockwerke'],['wohnungen','wohnungen|wohneinheiten|we'],['einheiten','nutzungseinheiten|einheiten']])if(w[k]===undefined&&!(nurDach&&k==='geschosse')){const m=lies('(?<![\\p{L}\\d]\\s?|\\p{L})(?:'+x+')\\s*[:=]?\\s*(\\d{1,4}|'+ZAHLEN_AB_2+')(?=\\s*(?:$|[;.]|,(?!\\d)))');if(m)setz(k,wieviel(m[1]))}
  // «5 Geschosse, davon ein Kellergeschoss»: Gezählt werden die oberirdischen.
  const unten=w.geschosse>1?lies('(?<!\\p{L})(?:davon|inkl(?:usive)?|einschließlich)\\s+(?:(?:mit\\s+)?(\\d|eine?[mnrs]?|zwei|drei)\\s+)?(?:keller|untergeschoss|ug(?!\\p{L}))\\p{L}*'):null;if(unten){const n=Number(unten[1])||{zwei:2,drei:3}[s(unten[1]).toLowerCase()]||1;if(w.geschosse>n)w.geschosse-=n}
  if(jeGeschoss){if(w.geschosse)setz('wohnungen',wieviel(jeGeschoss[1])*w.geschosse);else sag(offen,jeGeschoss,'Gebraucht wird die Zahl aller Wohnungen.')}
  if(/einliegerwohnung/i.test(t)&&(w.wohnungen===undefined||w.wohnungen===1))w.wohnungen=2;if(/(?<!\p{L})(?:efh|dhh)(?!\p{L})|doppelhaushälfte/iu.test(t))setz('wohnungen',1);if(/(?<!\p{L})zfh(?!\p{L})/iu.test(t))setz('wohnungen',2);
  for(const [k,x] of IN_MENGE){const m=lies(x);if(m)mengen.push([k,wieviel(m[1])])}

  // ---- Maße mit Einheit, jedes mit seinem Wort ----
  const grenzen=[...t.matchAll(TRENNT)].map(m=>m.index),masse=alle('(?<![\\p{L}\\d.,])'+GROSS+'(m²|m(?![²\\p{L}]))').map(m=>({a:m.a,b:m.b,n:zahl(m[1]),e:m[2].toLowerCase()})),ziffern=[...t.matchAll(/(?<![\p{L}\d.,])\d+(?:[.,]\d+)*(?!\d|[.,]\d|\.?\s*(?:og|obergeschoss))\s*(?:°|%|cm(?!\p{L}))?/giu)].map(m=>[m.index,m.index+m[0].length]);
  // Der Text bis zur Zahl davor und bis zur Zahl danach, höchstens bis zum nächsten Satzzeichen
  const links=x=>{const a=Math.max(0,...grenzen.filter(p=>p<x.a).map(p=>p+1),...[...weg,...ziffern,...masse.map(y=>[y.a,y.b])].map(y=>y[1]).filter(y=>y<=x.a));return [a,t.slice(a,x.a)]},rechts=x=>t.slice(x.b,Math.min(t.length,...grenzen.filter(p=>p>=x.b),...[...weg,...ziffern].map(y=>y[0]).filter(y=>y>=x.b)));
  const davor=(x,einheit)=>{let best=einheit==='m'?oberster(x):null;for(const [k,u,g] of IN_MASS)if(u===einheit)for(const m of x.matchAll(g)){const b=m.index+m[0].length;if((!best||b>best.b)&&dichtDran(x.slice(b)))best={k,a:m.index,b}}return best};
  const danach=(x,einheit)=>{for(const [k,u,,g] of IN_MASS)if(u===einheit){const m=g.exec(x);if(m)return {k,b:m[0].length}}const m=einheit==='m'?/^\s*(?:(?:der|die|am|im)\s+)?(?:oberste[rnms]?|höchste[rnms]?|letzte[rnms]?|ok\s?ff\p{L}*)\s+\p{L}+(?:\s+geschoss(?:es)?)?/iu.exec(x):null;return m&&oberster(m[0])?{k:'hoehe',b:m[0].length}:null};
  let hoch=null;const boden=(vor,x,zeig)=>{
    // Ohne «oberster»: Unter dem Dach ist es der oberste, im 3. OG nur, wenn es vier Geschosse sind; allein genannt, wenn er hoch genug liegt.
    const m=UNTEN.test(vor)?null:BODEN.exec(vor);if(!m||!dichtDran(vor.slice(m.index+m[0].length)))return false;const og=/^\d/.test(s(m[1]))?parseInt(m[1])+1:0;
    if(og&&og!==w.geschosse||!m[1]&&w.geschosse>1&&x.n<(w.geschosse-1)*2.2)sag(offen,zeig,'Gebraucht wird der Fußboden des obersten Geschosses.');else if(m[1]||x.n>=2.5||w.geschosse===1)setz('hoehe',x.n);else return false;return true;
  };
  masse.forEach((x,i)=>{
    const [von,vor]=links(x);if(/^\s*x\s*$/i.test(vor))return;const d=davor(vor,x.e);let k=d?.k,a=d?von+d.a:x.a,b=x.b;
    if(!k){
      const nach=rechts(x),r=eigenesWort(vor)?null:danach(nach,x.e),y=masse[i+1];
      // «380 m² Garage 45 m²»: Das Wort dazwischen gehört zur zweiten Zahl, wenn sie kein eigenes hat.
      if(r&&!(y&&y.a===x.b+nach.length&&y.e===x.e&&/^\s*(?:(?:mit|von|ca|etwa|rund|[:=])\s*)*$/iu.test(nach.slice(r.b))&&!danach(rechts(y),y.e))){k=r.k;b=x.b+r.b}
    }
    if(k==='laden'){const r=danach(rechts(x),x.e);if(r?.k==='verkauf'){k='verkauf';b=x.b+r.b}}
    if(k==='hoehe'&&!/fu(?:ß|ss)b|ok\s?ff|ebene/iu.test(t.slice(a,b))&&/^\s*hoch/iu.test(t.slice(b)))k='';
    if(k==='hoehe'){const g=/^\s*über\s+(?:dem\s+)?(?:gelände|ok\s?g\p{L}*|terrain)/iu.exec(t.slice(b));if(g)b+=g[0].length}
    const zeig=t.slice(a,b);
    if(k==='gf'){if(w.geschosse===1)setz('geschoss',x.n);else sag(offen,zeig,'Gebraucht wird die Fläche des größten Geschosses, oder die aller Einheiten zusammen.')}
    else if(k==='wf')sag(offen,zeig,'Gezählt wird die Brutto-Grundfläche.');else if(k==='laden')sag(offen,zeig,'Gezählt wird die Verkaufsfläche.');
    else if(k==='verkauf')mengen.push(['laden',x.n]);else if(k==='bueroraum')mengen.push(['buero',x.n]);
    else if(k){if(w[k]!==undefined&&w[k]!==x.n)return;setz(k,x.n)}
    else if(x.e==='m'&&w.hoehe===undefined&&boden(vor,x,t.slice(von+vor.search(BODEN),x.b)))a=von+vor.search(BODEN);
    else{
      // «Höhe 9,80 m», oder ein Maß, bei dem gar nichts steht: Es könnte auch der First sein.
      const h=x.e==='m'?/(?<!\p{L}|lichte[rn]? )höhe(?!\p{L})[^,;]*$/iu.exec(vor):null,worte=(vor+' '+rechts(x)).match(/\p{L}+/gu)||[];
      if(h)hoch||={a:von+h.index,b:x.b};else if(x.e==='m'&&x.n>=2.5&&worte.every(y=>BESCHREIBT.test(y)&&!/brüstung|garage|.höhe$/iu.test(y)||/^(?:hoch|gelände)$/iu.test(y)))hoch||={a:x.a,b:x.b};return;
    }
    if(k==='garage')nimm(a,b,x.a,x.b);else nimm(a,b);
  });
  // «OKFF DG +9,60», «Höhe des obersten Fußbodens: 6,85»: ohne Einheit nur hinter dem Wort
  if(w.hoehe===undefined)for(const m of alle(/(?<![\p{L}\d.,])[+±]?\s?(\d{1,3}[.,]\d{1,2})(?=\s*(?:$|[;,.](?!\d)))/gu)){const x={a:m.a,b:m.b,n:zahl(m[1])},[von,vor]=links(x),o=oberster(vor);if(o)setz('hoehe',x.n);else if(!boden(vor,x,t.slice(von+vor.search(BODEN),x.b)))continue;nimm(von+(o?o.a:vor.search(BODEN)),x.b);break}

  // ---- Nutzung, Plan, Gebiet ----
  // Steht neben den Wohnungen noch etwas anderes da, ist es ein Wohnhaus mit etwas dazu.
  const arten=new Set([...IN_NUTZUNG.filter(([,r])=>r.test(t)).map(x=>x[0]),...mengen.map(x=>x[0]),...(w.wohnungen?['wohnen']:[])]),andere=[...arten].filter(k=>k!=='wohnen'),mit=andere.find(k=>mengen.some(x=>x[0]===k))||andere[0];
  if(arten.has('wohnen')){setz('nutzung','wohnen');if(MENGE[mit]&&mit!=='versammlung')setz('dazu',mit)}else setz('nutzung',mit||'');
  const art=w.dazu||w.nutzung;setz('menge',mengen.find(([k])=>k===art)?.[1]??null);
  if(w.menge===undefined&&art==='gast'){const m=lies(ANZ+'\\s*(?:plätzen?|sitzen?)'+ENDE);if(m)setz('menge',wieviel(m[1]))}
  if(w.menge===undefined&&art==='beherbergung'){const m=lies(ANZ+'\\s*(?:gäste)?zimmern?'+ENDE);if(m)sag(offen,m,'Gezählt werden die Betten.')}
  if(w.garage!==undefined)lies('(?<=garagen?\\s+(?:mit|für)\\s+)'+ANZ+'\\s*(?:ein)?stellplätzen?');else if(/garage/i.test(t)){const m=lies(ANZ+'\\s*(?:garagen)?(?:ein)?stellplätzen?');if(m)sag(offen,m,'Für die Garage zählt ihre Nutzfläche in m².')}
  if(w.plan===undefined){
    if(/unbeplant|innenbereich|§ ?34(?!\d)/i.test(t)||lies(/(?:kein|ohne)(?:en)? (?:gültigen )?(?:bebauungsplan|b-?plan)/giu))setz('plan',/§ ?35(?!\d)|außenbereich/i.test(t)?'35':'34');
    else if(lies(/mit (?:einer )?(?:befreiung|ausnahme)(?:\s+vom\s+(?:bebauungsplan|b-?plan))?|befreiung(?:en)? (?:nötig|erforderlich|beantragt)/giu))setz('plan','befreiung');else if(lies(/ohne (?:befreiung|ausnahme)|(?:(?<!\p{L})(?:der|im)\s+)?(?:bebauungsplan|b-?plan) (?:ist |wird )?eingehalten/giu))setz('plan','ja');
    else{const m=alle(/(?:(?<!\p{L})(?:mit|im|in einem)\s+(?:gültigen\s+|rechtskräftigen\s+)?)?(?:bebauungsplan|b-?plan)(?:es|s)?(?:\s+(?:vorhanden|liegt vor))?/giu)[0];if(m){sag(offen,m,'Wird er ohne Befreiung eingehalten?');if(/^mit/i.test(m[0]))nimm(m.a,m.b)}}
    if(w.plan&&!['34','35'].includes(w.plan))lies(/mit\s+(?:bebauungsplan|b-?plan)(?!\p{L})/giu);
  }
  const gk=alle(/(?<!\p{L})(?:gebäudeklasse|gk)\s*[1-5](?!\d)/giu)[0];if(gk){sag(offen,gk,'Die Klasse folgt hier aus den Maßen.');nimm(gk.a,gk.b,0,0)}
  const stehtDa=(r,wert)=>{const m=r.exec(t);if(m)nimm(m.index,m.index+m[0].length,0,0);return m?wert||m[0]:''};setz('gebiet',stehtDa(/(?<![\p{L}\d-])(?:WR|WA|WB|MDW|MD|MI|MU|MK|GE|GI|SO)(?![\p{L}\d])/u)||IN_GEBIET.map(([k,r])=>stehtDa(r,k)).find(Boolean)||'');if(stehtDa(/frei ?stehende?[mnrs]?|steht frei(?!\p{L})/iu))setz('frei',true);else if(/reihenhaus|doppelhaus|baulücke/i.test(t))setz('frei',false);

  // ---- Was übrig ist ----
  if(hoch&&w.hoehe===undefined&&w.bauhoehe===undefined&&w.bruestung===undefined){sag(unklar,t.slice(hoch.a,hoch.b),'Gebraucht wird die Höhe des obersten Fußbodens über dem Gelände, nicht die von First oder Traufe.');nimm(hoch.a,hoch.b,0,0)}
  const voll=w.geschosse===undefined?alle(ANZ+'\\s*vollgeschosse?n?')[0]:null;if(voll){sag(unklar,voll,'Gezählt werden alle oberirdischen Geschosse, auch Dach- und Staffelgeschoss.');nimm(voll.a,voll.b,0,0)}
  // Zahlen, die zu keiner Angabe geworden sind: genannt, damit niemand glaubt, sie zählten.
  const uebrig=[];{const schnitt=[0,...grenzen.flatMap(p=>[p,p+1]),...weg.flat(),t.length].sort((a,b)=>a-b);
    for(let i=1;i<schnitt.length;i++){const a=schnitt[i-1],b=schnitt[i];if(b<=a||!frei(a,b))continue;
      for(const y of t.slice(a,b).split(/(?<!\p{L})(?:und|sowie|mit)(?!\p{L})/iu).flatMap(jeZahl)){const x=y.replace(re('^(?:[\\s:+=–-]|'+BINDET+'(?!\\p{L}))+','iu'),'').replace(re('(?:[\\s:+–-]|(?<!\\p{L})'+BINDET+')+$','iu'),'');
      if(!/(?<![\p{L}\d])\d/u.test(x.replace(/\d\.?\s*(?:og|obergeschoss)\p{L}*/giu,' '))||/§|(?<!\p{L})(?:art|abs|nr|satz|anlage|lph)\.?\s*\d|\d\.\d+\.|(?<!\p{L})h(?!\p{L})/iu.test(x))continue;
      // «Villa mit 800 m²»: Es fehlt nur, welche Fläche das ist.
      const f=/^(.*?)(\d[\d.,]*\s*m²)$/u.exec(x);if(f&&(f[1].match(/\p{L}+/gu)||[]).every(y=>BESCHREIBT.test(y)||/^(?:\p{L}*villa|neubau|anbau|objekt|anlage)$/iu.test(y)))offen.push('«'+f[2]+'»: Welche Fläche ist das? «BGF '+f[2]+'»'+(/garage/i.test(t)&&w.garage===undefined?', «Garage '+f[2]+'»':'')+' oder «größte '+((w.nutzung||'wohnen')==='wohnen'?'Wohnung ':'Einheit ')+f[2]+'» sagt es.');
      else uebrig.push('«'+(x.length>44?x.slice(0,42).trim()+' …':x)+'»')}}
    if(uebrig.length)offen.push('Nicht zugeordnet: '+[...new Set(uebrig)].slice(0,4).join(', ')+'.')}
  const rest=raus.filter(([a,b])=>b>a).sort((a,b)=>b[0]-a[0]).reduce((x,[a,b])=>x.slice(0,a)+' '.repeat(b-a)+x.slice(b),t).replace(re('(?<![\\p{L}\\d.,])'+GROSS+'(?:m²|m(?!\\p{L}))','giu'),' ').replace(/\s+/g,' ').replace(/ ?[,;](?: ?[,;])*/g,',').replace(/(?:[\s,]|(?<!\p{L})(?:bei|mit|und|ab|von|für|im|in|ein|einem|dem|der))+$/iu,'').replace(/^[\s,]+/,'');
  // «… 8 Wohnungen: Garage?» fragt nach der Garage.
  const frage=/[:.;]\s*([^:.;?]*\p{L}[^:.;?]*)\?\s*$/u.exec(t)?.[1]||'',werte=angabenRoh(w),worte=t.replace(/[a-z]+:\S+/g,' ').match(/\p{L}+/gu)||[],da=Object.keys(werte).length>0;
  return {werte,unklar,offen,hinweise:[...unklar,...offen],rest,allgemein:da&&(!K.hatSache(rest)||worte.every(x=>BESCHREIBT.test(x)||ALLGEMEIN.test(x))&&(!frage||fragtAllgemein(frage)))};
}
// Zu diesen Nutzungen gibt es ein eigenes Thema.
const EIGENES_THEMA=Object.freeze({buero:'arbeitsstaette',laden:'verkauf',beherbergung:'beherbergung',kita:'schule',schule:'schule',versammlung:'versammlung',ausstellung:'versammlung'}),eigeneThemen=w=>[...new Set([w?.nutzung,w?.dazu,...(Array.isArray(w?.nutzungen)?w.nutzungen:[])].map(k=>EIGENES_THEMA[k]).filter(Boolean))];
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
/* Wo die Verordnung eines Landes nicht im Office ist (fehlt), rechnet das Muster der Länder, und das Ergebnis bleibt offen und sagt es. Die Zellen sind die
   Bremens: Dort gelten die Muster selbst. */
const MUSTERLAND='HB',ohneText=(id,land)=>ZEILE.get(id)?.fehlt?.[land]||'',mitMuster=name=>' Gerechnet nach dem Muster der Länder; '+(/VVTB$/.test(name)?'ob das Land es anwendet, sagt die '+name+'. Sie':'die '+name)+' ist nicht im Office, bitte dort nachsehen.';
const musterZellen=laender=>W.WERTE.filter(w=>['vstaettv','vszahl','vstragwerk','vsklasse','vsmuseum','garage','rampe'].includes(w.id)&&laender.some(l=>w.fehlt?.[l])).flatMap(w=>zellen(w,MUSTERLAND));
const gebraucht=(laender=LAENDER)=>{const r=new Map();for(const z of [...alleZellen(laender),...musterZellen(laender)]){if(!r.has(z.v))r.set(z.v,new Set());r.get(z.v).add(z.s)}
  // Listen von Gemeinden, in denen das Office nachsieht
  if(laender.includes('BW')&&r.has('bw-lbovvo'))r.get('bw-lbovvo').add('anlage');return r};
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
const weit=(a,g)=>a.geschoss>g.einheit*1.25+EPS;
/* Gebäudeklasse → {von, bis, fehlt}; von===bis: sicher; oder: nur diese beiden. Am Hang ohne Höhe des Geländes: was zwischen dem Erdgeschoss und dem Garten möglich ist. */
function klasse(a,w){
  const k=einteilen(a,w);if(!k||!a.hang)return k;const t=einteilen({...a,hoehe:a.hoehe+a.hang},w);
  return k.von===t.von&&k.bis===t.bis?k:{von:Math.min(k.von,t.von),bis:Math.max(k.bis,t.bis),...(k.von===k.bis&&t.von===t.bis?{oder:[k.von,t.von]}:{}),fehlt:[...new Set(['hoehe',...k.fehlt,...t.fehlt])]};
}
function einteilen(a,w){
  const g=w('klasse')?.zahlen;if(!g)return null;const h=a.hoehe,r=(von,bis,...fehlt)=>({von,bis,fehlt});
  // Rheinland-Pfalz zählt Wohnungen statt Flächen: eine, freistehend und in höchstens zwei Geschossen, ist Klasse 1, zwei sind Klasse 2. Über 7 m entscheidet nur die Höhe.
  if(g.wohnungen){
    const wohnen=istWohnhaus(a),n=wohnen?a.wohnungen??a.einheiten:a.einheiten,mehr=n>g.wohnungen||!wohnen&&(a.summe>g.einheit+EPS||a.groesste>g.einheit+EPS);
    if(h===null)return r(mehr?3:1,5,'hoehe');if(h>g.mittel+EPS)return r(5,5);if(h>g.klein+EPS)return r(4,4);if(mehr)return r(3,3);
    if(n===null)return r(1,3,wohnen?'wohnungen':'einheiten');if(!wohnen&&a.summe===null&&!(a.groesste!==null&&a.groesste*n<=g.einheit+EPS))return r(1,3,'summe');
    if(n>1||a.geschosse>g.ebenen||a.frei===false)return r(2,2);return a.geschosse===null?r(1,2,'geschosse'):a.frei===null?r(1,2,'frei'):r(1,1);
  }
  // Ohne die Höhe steht nur die Untergrenze: Mehr als zwei Einheiten oder 400 m² sind nie Klasse 1 oder 2. Ein Geschoss, das deutlich größer ist, sagt es auch:
  // Entweder sind es mehr als zwei Einheiten, oder sie haben zusammen mehr als 400 m². Der Abstand ist für Treppen und Technik, die zu keiner Einheit gehören.
  const viel=a.einheiten>g.einheiten||a.groesste>g.einheit+EPS||a.summe>g.einheit+EPS||weit(a,g);if(h===null)return r(viel?3:1,5,'hoehe');if(h>g.mittel+EPS)return r(5,5);
  if(h>g.klein+EPS){
    if(a.groesste!==null&&a.groesste<=g.einheit+EPS||a.kleinteilig||a.summe!==null&&a.summe<=g.einheit+EPS||g.geschoss&&a.geschoss!==null&&a.geschoss<=g.einheit+EPS)return r(4,4);
    // Nordrhein-Westfalen zählt die Fläche einer Einheit in einem Geschoss: Eine über zwei Ebenen kann größer sein.
    return a.groesste===null?r(4,5,'groesste'):g.geschoss&&a.geschosse!==1?r(4,5,'geschoss'):r(5,5);
  }
  if(viel)return r(3,3);
  const klein=a.summe!==null||a.groesste!==null&&a.einheiten!==null&&a.groesste*a.einheiten<=g.einheit+EPS;
  if(a.einheiten===null)return r(1,3,'einheiten');if(!klein)return r(1,3,'summe');
  return a.frei===null?r(1,2,'frei'):a.frei?r(1,1):r(2,2);
}
/* Ändert sich der Satz, auf dem die Klassen ruhen, gibt es bis zur Prüfung keine. */
const klassenText=k=>!k?'offen':k.oder?k.oder.join(' oder '):k.von===k.bis?s(k.von):k.bis-k.von===1?k.von+' oder '+k.bis:k.von+' bis '+k.bis;
// Alle Klassen, die nach den Angaben noch möglich sind
const moeglich=k=>k?.oder?k.oder:k?Array.from({length:k.bis-k.von+1},(_,i)=>k.von+i):[1,2,3,4,5];
const istWohnhaus=a=>a.nutzung==='wohnen'&&!a.dazu&&!a.weitere.length;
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
  const jeAnders=a.weitere.map(w=>[w.art,true,w.menge]),unbekannt=[];
  for(const [art,neben,eigene] of [[a.nutzung,false],[a.dazu,true],...jeAnders]){
    if(!art||art==='wohnen')continue;const id=ZEILE_ZU[art],c=w(id),z=c?.zahlen;if(!c)continue;gesehen.push(c);if(!z)continue;
    const menge=eigene!==undefined?eigene:neben||!a.dazu?a.menge:null,ganz=neben?null:a.summe,mehr=eigene!==undefined;
    // Ein Museum ist nicht überall eine Versammlungsstätte: Es zählt der Raum für mehr als 100 Personen, wo das Land ihn nennt.
    if(art==='ausstellung'&&!z.personen){offen??=['Ob die Ausstellungsräume hier als Versammlungsstätte zählen, sagt das Bauamt.',c];continue}
    // Rheinland-Pfalz nennt Bürogebäude, nicht Büroräume in einem anderen Haus.
    if(z.immer){if(!(z.haupt&&neben))gruende.push([c.name,c]);continue}
    if(z.alle){if(neben)continue;if(ganz!==null&&ganz>z.alle+EPS)gruende.push([c.name+' über '+qm(z.alle),c]);else if(ganz===null||a.mindestens.includes('summe'))fehlt.push('summe');continue}
    // Hessen: Es zählt nur, was außerhalb des Erdgeschosses liegt; bei Gaststätten die Fläche der Gasträume, auch unten.
    if(z.oben){
      const eg=a.geschosse===1;if(eg&&id!=='gast')continue;if(id==='kita'){offen??=['Sonderbau, wenn sich Kinder auch außerhalb des Erdgeschosses aufhalten.',c];continue}
      const n=id==='gast'?a.gastraum:menge;if(n===null)fehlt.push(id==='gast'?'gastraum':'menge');
      else if(id==='gast'?n>z.flaeche+EPS:false)gruende.push(['Gasträume über '+qm(z.flaeche),c]);
      else if(!eg&&n>(id==='gast'?z.oben:z.raum)+EPS)offen??=[id==='gast'?'Sonderbau, wenn die Gasträume außerhalb des Erdgeschosses zusammen mehr als '+qm(z.oben)+' haben.':'Sonderbau, wenn der Raum über '+qm(z.raum)+' nicht im Erdgeschoss liegt.',c];continue;
    }
    const grenze=z.eben&&(a.geschosse===1||a.unten.includes(art))?z.eben:z.raum??z.flaeche??z.plaetze??z.betten??z.kinder??z.personen??z.besucher;
    // Wie viele Plätze ein Café neben der Hauptnutzung hat, entscheidet nur, wenn nichts anderes das Haus schon zum Sonderbau macht.
    if(menge===null)mehr?unbekannt.push('menge.'+art):fehlt.push('menge');else if(menge>grenze+EPS)gruende.push([({buero:'ein Büroraum über '+qm(grenze),laden:'mehr als '+qm(grenze)+' Verkaufsfläche',gast:'mehr als '+grenze+' Gastplätze',betten:'mehr als '+grenze+' Betten',kita:'mehr als '+grenze+' Kinder',versammlung:'ein Raum für mehr als '+grenze+(z.personen?' Personen':' Besucher')})[id],c]);
  }
  if(!gruende.length)fehlt.push(...unbekannt);const ist=gruende.length?true:fehlt.length||offen?null:false;return {ist,gruende,fehlt:ist===true?[]:[...new Set(fehlt)],zellen:gesehen,offen:ist===null?offen:null,klein:ist!==true&&!wohnhaus?w('kleinsonder'):null};
}
/* Verfahren → {art:'frei'|'vereinfacht'|'voll'|null, moeglich, fehlt, klein, garage}. Die Freistellung setzt voraus, dass der Plan ohne Befreiung eingehalten ist. */
function verfahren(a,w,kl,so){
  const frei=w('frei')?.zahlen,ver=w('vereinfacht')?.zahlen,l=moeglich(kl),wohnen=istWohnhaus(a);
  if(!frei||!ver)return null;if(so.ist===true)return {art:'voll',fehlt:[]};
  // Mecklenburg-Vorpommern: Wird der Brandschutznachweis geprüft, und das wird er bei einer Mittelgarage, bleibt nur das volle Verfahren.
  if(ver.garage&&a.garage>ver.garage+EPS)return {art:'voll',fehlt:[],garage:true};
  if(!a.plan)return {art:null,fehlt:['plan']};
  /* Welche Klassen eine Regel für dieses Haus nennt (undefined: alle). wohnklassen: für Wohngebäude, sonst: für andere; nur und wohnen: nur für Wohngebäude;
     freisteht: dazu die freistehenden Wohngebäude dieser Klassen; ob es freisteht, muss man dafür wissen. */
  const klassenFuer=(z,vielleicht)=>{const q=wohnen?z.wohnklassen||z.nur||z.klassen:z.nur||z.wohnen?[]:z.sonst||z.klassen;return q&&wohnen&&z.freisteht&&(a.frei===true||vielleicht&&a.frei===null)?[...q,...z.freisteht]:q};
  const alle=z=>{const q=klassenFuer(z,false);return !q||l.every(k=>q.includes(k))},einige=z=>{const q=klassenFuer(z,true);return !q||l.some(k=>q.includes(k))};
  // Niedersachsen stellt nur in bestimmten Baugebieten frei.
  const gebiete=frei.gebiete?.[wohnen?'wohnen':'sonst'],passt=f=>f(frei)&&(!gebiete||(f===alle?gebiete.includes(a.gebiet):!a.gebiet||gebiete.includes(a.gebiet)))&&!(frei.ohne||[]).some(n=>n===a.nutzung||n===a.dazu||a.weitere.some(w=>w.art===n)),dann=f=>f(ver)&&(!ver.plan||a.plan==='ja');
  const offen=so.ist===null?so.fehlt:kl&&kl.von!==kl.bis?kl.fehlt:[],nochFrei=[...new Set([...offen,...(wohnen&&a.frei===null&&(frei.freisteht||[]).some(k=>l.includes(k))?['frei']:[]),...(gebiete&&!a.gebiet?['gebiet']:[])])];
  // Hessen bis Ende 2030 und Brandenburg ab 2027 stellen auch im Innenbereich frei (§ 34 BauGB); ob das Grundstück dort liegt und das Haus sich einfügt, weiß hier niemand.
  // Berlin tut es nach einem planungsrechtlichen Bescheid (§ 75 Abs. 2): Ohne ihn bleibt es beim vereinfachten Verfahren.
  const innen=w('innen');if(a.plan==='34'&&innen?.zahlen&&!innen.zahlen.bescheid&&(!innen.zahlen.wohnen||wohnen)&&so.ist!==true&&passt(einige))return {art:null,moeglich:'frei',innen,fehlt:offen};
  if(a.plan==='ja'||a.plan==='befreiung'&&frei.befreiung){if(so.klein&&passt(einige))return {art:null,moeglich:'frei',klein:so.klein,fehlt:nochFrei};if(so.ist===false&&passt(alle))return {art:'frei',fehlt:[]};if(passt(einige))return {art:null,moeglich:'frei',fehlt:nochFrei}}
  if(so.ist===false&&dann(alle))return {art:'vereinfacht',fehlt:[],klein:so.klein,bescheid:ohnePlan(a)&&innen?.zahlen?.bescheid?innen:null};if(dann(einige))return {art:null,moeglich:'vereinfacht',fehlt:offen};
  // Hamburg: auch ein Haus, das überwiegend Wohnungen hat, wenn das Übrige klein bleibt.
  if(ver.neben&&a.nutzung==='wohnen')return {art:null,moeglich:'vereinfacht',neben:ver.neben,fehlt:offen};return {art:'voll',fehlt:[]};
}
/* Gilt die Versammlungsstättenverordnung? → {stand, wert, satz, zellen, fehlt, klasse} oder null, wo es keine Räume für Besucher gibt oder das Office die
   Verordnung des Landes nicht im Wortlaut hat. Es zählt der größte Raum für Veranstaltungen und danach alle Räume mit gemeinsamen Rettungswegen, auch der
   Gastraum. Wo die Zahl der Besucher aus der Fläche folgt (fest), genügt es nicht, weniger einzuladen. */
const BESUCHER=Object.freeze(['ausstellung','versammlung','gast','laden','beherbergung','schule','kita']);
function versammlung(a,w){
  const c=w('vstaettv'),z=c?.zahlen,cq=w('vszahl'),q=cq?.zahlen,b=w('vstragwerk'),bz=b?.zahlen,uebrige=w('vsklasse')?.zahlen,arten=[a.nutzung,a.dazu,...a.weitere.map(x=>x.art)],hat=k=>arten.includes(k);
  if(!z||!q||!['versammlung','ausstellung','gast'].some(hat))return null;
  const menge=k=>k===(a.dazu||a.nutzung)?a.menge:a.weitere.find(x=>x.art===k)?.menge??null,zahlen=['versammlung','ausstellung'].map(menge).filter(x=>x!==null),n=zahlen.length?Math.max(...zahlen):null;
  const gr=z.besucher,grGast=z.gast||gr,rund=x=>Math.round(x-EPS),klasse=uebrige?uebrige.ebenerdig&&a.geschosse===1?uebrige.ebenerdig:uebrige.klasse:0,trag=bz?a.geschosse===1?bz.eben:bz.mehr:'',folge=trag?' Dann müssen tragende Bauteile '+trag+' sein.':'';
  const r=(stand,wert,satz,mehr={})=>({stand,wert,satz:satz+(stand==='nein'?'':folge),zellen:[c,cq,...(stand==='nein'?[]:[b]),...(mehr.zellen||[])],fehlt:mehr.fehlt||[],klasse,trag});
  const flaeche=x=>'an Tischen '+de(rund(x*q.tisch),0)+' Besucher, in Reihen '+de(rund(x*q.reihe),0),gast=a.gastraum!==null?rund(a.gastraum*q.tisch):hat('gast')?menge('gast'):null,saal=a.saal;
  if(n===null&&saal===null&&!hat('versammlung')){
    if(hat('ausstellung')&&a.galerie)return r('offen','die Raumgröße entscheidet','Ausgenommen sind nur Ausstellungsräume in Museen, eine Galerie ist keines. Je m² zählt ein Besucher, bei einer Vernissage im Stehen zwei: Ab mehr als '+de(gr/q.tisch,0)+' m² gilt sie, mit Vernissagen schon ab '+de(gr/q.reihe,0)+' m².',{fehlt:['saal']});
    if(hat('ausstellung'))return r('nein','gilt nicht für die Ausstellung',s(w('vsmuseum')?.zahlen?.satz)||'Ausstellungsräume in Museen sind ausgenommen. Finden dort Veranstaltungen statt, zählt der Raum mit.',{zellen:[w('vsmuseum')]});
    return gast===null?null:gast>grGast?r('ja','gilt','Auch Gasträume zählen: '+(a.gastraum!==null?qm(a.gastraum)+' an Tischen sind ':'')+de(gast,0)+' Besucher, mehr als '+grGast+'.'):r('nein','gilt nicht','Die Gasträume fassen '+de(gast,0)+' Besucher; sie gilt ab mehr als '+grGast+'.');
  }
  // Der Raum allein
  let e;const zaehltFlaeche=saal!==null&&(q.fest||n===null);
  if(zaehltFlaeche){
    const erwartet=q.fest&&n!==null&&n<=gr?' Dass höchstens '+de(n,0)+' erwartet werden, ändert daran nichts: Die Zahl folgt hier aus der Fläche.':'';
    if(saal*q.tisch>gr+EPS)e=r('ja','gilt','Der größte Raum für Veranstaltungen hat '+qm(saal)+': '+flaeche(saal)+'. Die Grenze liegt bei '+gr+'.'+erwartet);
    else if(saal*q.reihe>gr+EPS)e=r('offen','gilt mit Stuhlreihen','Der größte Raum für Veranstaltungen hat '+qm(saal)+': '+flaeche(saal)+'. Die Grenze liegt bei '+gr+'.'+erwartet);
    else e=r('nein','gilt nicht','Der größte Raum für Veranstaltungen fasst höchstens '+de(rund(saal*q.reihe),0)+' Besucher; sie gilt ab mehr als '+gr+'.');
  }else if(n>gr)e=r('ja','gilt','Ein Raum für '+de(n,0)+' Besucher. Die Grenze liegt bei '+gr+'.');
  else if(q.fest)e=r('offen','die Raumgröße entscheidet',(n!==null?'Geplant sind höchstens '+de(n,0)+' Besucher. Hier zählt aber die Fläche':'Es zählt die Fläche')+': an Tischen ein Besucher je m², in Reihen und im Stehen zwei. Ab mehr als '+de(gr/q.tisch,0)+' m² gilt sie, mit Stuhlreihen schon ab '+de(gr/q.reihe,0)+' m².',{fehlt:['saal']});
  else if(n===null)e=r('offen','offen',fehltSatz(['saal'],a),{fehlt:['saal']});
  else e=r('nein','gilt nicht','Höchstens '+de(n,0)+' Besucher; das muss in den Bauvorlagen stehen. Sonst zählt die Fläche: an Tischen ein Besucher je m², in Reihen zwei.');
  // Mit dem Gastraum zusammen
  const eins=zaehltFlaeche?rund(saal*q.reihe):n;if(e.stand==='ja'||gast===null||eins===null||eins+gast<=gr)return e;
  const zusammen='Mit dem Gastraum ('+de(gast,0)+' Besucher) zusammen sind es mehr als '+gr+': Haben beide gemeinsame Rettungswege, gilt sie auch deshalb.';
  return e.stand==='offen'?{...e,satz:e.satz.replace(folge,'')+' '+zusammen+folge}:r('offen','die Rettungswege entscheiden',e.satz.replace(/; sie gilt ab mehr als \d+\.$/,'.')+' '+zusammen.replace('gilt sie auch deshalb','gilt sie trotzdem'));
}
/* Das Ergebnis nach dem Muster, wo die Verordnung des Landes nicht da ist: nie ein Urteil, nur ein Anhalt. Bauteile richten sich nicht danach. */
const nachMuster=(e,name)=>e&&{...e,stand:'offen',wert:e.stand==='ja'?'gilt wohl':e.stand==='nein'?'gilt wohl nicht':e.wert,satz:e.satz+mitMuster(name),klasse:0,trag:''};
/* Wonach eine Nutzung hier zählt: [Frage, Einheit], oder null, wo das Land keine Zahl nennt oder eine andere Angabe nimmt (alle Büroflächen, die Gasträume). */
const ZEILE_ZU=Object.freeze({buero:'buero',laden:'laden',gast:'gast',beherbergung:'betten',kita:'kita',schule:'schule',versammlung:'versammlung',ausstellung:'versammlung',gewerbe:'gewerbebau'});
const zaehlt=(art,w)=>{const z=w(ZEILE_ZU[art])?.zahlen;return !MENGE[art]||z&&(z.alle||z.immer||art==='gast'&&z.flaeche||art==='kita'&&!z.kinder)?null:MENGE[art]};
const FRAGT=Object.freeze({hoehe:'die Höhe des obersten Fußbodens',groesste:'die Größe der größten Einheit',einheiten:'die Zahl der Nutzungseinheiten',summe:'die Fläche aller Einheiten',frei:'die Angabe, ob das Haus freisteht',plan:'die Angabe zum Bebauungsplan',geschosse:'die Zahl der Geschosse',wohnungen:'die Zahl der Wohnungen',geschoss:'die Fläche des größten Geschosses',gastraum:'die Fläche der Gasträume',saal:'die Größe des größten Raums für Veranstaltungen',gebiet:'das Baugebiet im Bebauungsplan',umgebung:'die Angabe, was die Umgebung prägt'});
const KLEIN='Auch kleinere Anlagen besonderer Nutzung sind Sonderbauten; eine Liste dafür nennt das Gesetz nicht.';
const FRAGTMENGE=Object.freeze({buero:'die Größe des größten Büroraums',laden:'die Verkaufsfläche',gast:'die Zahl der Gastplätze',beherbergung:'die Zahl der Betten',kita:'die Zahl der Kinder',versammlung:'die Zahl der Besucher',ausstellung:'die Zahl der Personen im größten Raum'});
const fehltSatz=(l,a={})=>{const q=[...new Set(l)].map(k=>k==='menge'?FRAGTMENGE[a.dazu||a.nutzung]||'die Zahl zur Nutzung':k.startsWith('menge.')?FRAGTMENGE[k.slice(6)]||'die Zahl zur Nutzung':FRAGT[k]||k);return q.length?(q.length>1?'Es fehlen ':'Es fehlt ')+und(q)+'.':''};

/* Alles, was aus den Angaben folgt. → {klasse, sonderbau, verfahren, ergebnisse, geaendert:[Namen der Zeilen, deren Wortlaut sich geändert hat]} */
function pruefen(x,o){
  const a=angaben(x),alle=buch(o),muster=buch({...o,land:MUSTERLAND}),anders=new Set(),w=id=>{const c=alle(id);if(c&&!c.zahlen)anders.add(c.name);return c},out=[],neu=(id,gruppe,name,stand,wert,satz,z,mehr={})=>{const l=z.filter(Boolean);out.push({id,gruppe,name,stand,wert,satz:s(satz),z:l.map(c=>c.z),thema:mehr.thema||l[0]?.thema||'',fehlt:mehr.fehlt||[],...(mehr.knapp?{knapp:mehr.knapp}:{})})};
  const kc=w('klasse');if(!kc)return {klasse:null,sonderbau:null,verfahren:null,ergebnisse:[],geaendert:[],angaben:a};
  const kl=klasse(a,w),so=sonderbau(a,w),l=moeglich(kl),sicher=kl&&kl.von===kl.bis,wohnhaus=istWohnhaus(a),klein=l.every(k=>k<=2),gross=l.every(k=>k>=3),g=kc.zahlen||{};
  // ----- Einordnung
  if(!kl)neu('klasse','einordnung','Gebäudeklasse','offen','','Der Wortlaut hat sich geändert.',[kc]);
  else if(a.hoehe===null)neu('klasse','einordnung','Gebäudeklasse','offen','offen',fehltSatz(['hoehe']),[kc],{fehlt:kl.fehlt});
  else{
    const teile=['Oberster Fußboden '+hoeheText(a)],villa=eineWohnung(a);
    if(g.wohnungen){if(a.hoehe<=g.klein+EPS){const n=wohnhaus?a.wohnungen??a.einheiten:a.einheiten;if(n!==null)teile.push(wohnhaus?anz(n,'Wohnung','Wohnungen'):anz(n,'Einheit','Einheiten'));if(sicher&&kl.von<=2&&n===1&&a.frei!==null)teile.push(a.frei?'freistehend':'nicht freistehend')}}
    else if(a.hoehe<=g.mittel+EPS&&a.hoehe>g.klein+EPS&&a.groesste!==null)teile.push(villa?'Brutto-Grundfläche ohne Keller '+(a.mindestens.includes('summe')?'mehr als ':'')+qm(a.groesste):'größte Einheit '+qm(a.groesste));else if(a.hoehe<=g.mittel+EPS&&a.hoehe>g.klein+EPS&&sicher&&kl.von===4&&(a.summe!==null&&a.summe<=g.einheit+EPS||a.geschoss!==null&&!a.kleinteilig))teile.push(a.summe!==null&&a.summe<=g.einheit+EPS?'Brutto-Grundfläche ohne Keller '+qm(a.summe):'in jedem Geschoss höchstens '+qm(a.geschoss));else if(villa&&a.hoehe<=g.klein+EPS&&a.summe!==null)teile.push('Brutto-Grundfläche ohne Keller '+(a.mindestens.includes('summe')?'mehr als ':'')+qm(a.mindestens.includes('summe')&&a.summe>g.einheit?g.einheit:a.summe));else if(a.hoehe<=g.klein+EPS&&a.einheiten!==null)teile.push(anz(a.einheiten,'Einheit','Einheiten')+(a.summe!==null&&a.einheiten<=g.einheiten?' mit zusammen '+(a.mindestens.includes('summe')?'mehr als ':'')+qm(a.summe):''));else if(a.hoehe<=g.klein+EPS&&a.summe>g.einheit+EPS)teile.push('zusammen mehr als '+qm(a.mindestens.includes('summe')?Math.floor(a.summe):g.einheit));if(!g.wohnungen&&sicher&&kl.von<=2)teile.push(kl.von===1?'freistehend':'nicht freistehend');
    // Nur das große Geschoss sagt, dass es nicht Klasse 1 oder 2 ist.
    const nurGeschoss=!g.wohnungen&&sicher&&kl.von===3&&weit(a,g)&&klasse({...a,geschoss:null},w).von<3;if(nurGeschoss)teile.push('ein Geschoss mit '+qm(a.geschoss));
    const klein5=!g.wohnungen&&a.kleinteilig&&sicher&&kl.von===4&&a.hoehe<=g.mittel+EPS&&!(a.summe!==null&&a.summe<=g.einheit+EPS),geschossweise=a.geschoss!==null&&a.geschosse!==null;
    if(klein5)teile.push(anz(a.wohnungen,'Wohnung','Wohnungen')+(a.summe!==null&&!a.mindestens.includes('summe')?' mit zusammen '+qm(a.summe):geschossweise?', je Geschoss höchstens '+qm(a.geschoss):', in den Grundrissen Räume mit zusammen '+qm(Math.round(a.netto))));
    const naechste=a.hoechstens?undefined:[g.klein,g.mittel].find(q=>a.ab_eg?q-a.hoehe>=-EPS&&q-a.hoehe<=1.2+EPS:Math.abs(a.hoehe-q)<=.3+EPS),d=naechste===undefined?0:Math.abs(naechste-a.hoehe);
    // Wenige Zentimeter entscheiden über die Klasse und damit über Tragwerk, Treppenraum und Nachweis: Dann steht da, was auf der anderen Seite der Grenze gälte.
    const drueben=naechste===undefined?null:klasse({...a,hang:0,hoehe:a.hoehe>naechste+EPS?naechste:naechste+.01},w),andere=drueben&&klassenText(drueben)!==klassenText(kl)?klassenText(drueben):'',genau='Das Gelände im Mittel genau bestimmen.';
    // Am Hang: Das Gartengeschoss sagt, wie tief das Gelände auf einer Seite liegt. Entscheidet das über die Klasse, steht hier, ab wann.
    const hangGrenze=a.hang&&!sicher&&kl.fehlt[0]==='hoehe'?[g.klein,g.mittel].find(q=>q>a.hoehe-EPS&&q<a.hoehe+a.hang+EPS):undefined;
    const knapp=hangGrenze!==undefined?' Das Gartengeschoss liegt '+m(a.hang)+' tiefer als das Erdgeschoss, auf seiner Seite also auch das Gelände. Liegt es im Mittel mehr als '+m(hangGrenze-a.hoehe)+' unter dem Erdgeschoss, ist es Klasse '+klassenText(klasse({...a,hang:0,hoehe:hangGrenze+.01},w))+', sonst Klasse '+klassenText(klasse({...a,hang:0},w))+'.':naechste===undefined?'':a.ab_eg?andere?' Liegt das Gelände im Mittel mehr als '+m(d)+' unter dem Erdgeschoss, ist es Klasse '+andere+': Die Höhe des Geländes am Haus bestimmen.':'':d<EPS?' Genau an der Grenze von '+naechste+' m'+(andere?', darüber wäre es Klasse '+andere:'')+': '+genau:a.hoehe<naechste?' Nur '+m(d)+' unter der Grenze von '+naechste+' m'+(andere?', darüber wäre es Klasse '+andere:'')+': '+genau:' '+m(d)+' über der Grenze von '+naechste+' m'+(andere?'; bis '+naechste+' m wäre es Klasse '+andere+'. '+genau:'.');
    const teilbar=g.teile&&sicher&&kl.von===5&&a.hoehe<=g.mittel+EPS?' Gebäudeklasse 4, wenn die Einheit in Teile bis '+qm(g.einheit)+' mit eigenen Rettungswegen getrennt ist.':'',jeEbene=kl.fehlt.includes('geschoss');
    const warum=!villa||!sicher||kl.von<3?'':' Auch ein Einfamilienhaus ist Klasse '+kl.von+', wenn '+(kl.von===3?g.wohnungen?'es zu groß oder zu hoch für die Klassen 1 und 2 ist':'es mehr als '+qm(g.einheit)+' hat':kl.von===4?'sein oberster Fußboden höher als '+g.klein+' m liegt':a.hoehe>g.mittel+EPS?'sein oberster Fußboden höher als '+g.mittel+' m liegt':'sein oberster Fußboden höher als '+g.klein+' m liegt und es mehr als '+qm(g.einheit)+' hat')+'.';
    const roh=g.roh&&naechste!==undefined?' Gemessen wird bis zum Rohfußboden: Er liegt um den Bodenaufbau tiefer als der fertige.':g.stelle&&naechste!==undefined?' Führt ein Rettungsweg über Leitern der Feuerwehr, zählt die Höhe über der Stelle, an der sie stehen.':'';
    neu('klasse','einordnung','Gebäudeklasse',sicher?'ist':'offen',klassenText(kl),teile.join(', ')+'.'+(nurGeschoss?' Eine oder zwei Einheiten hätten zusammen mehr als '+qm(g.einheit)+'; mehr als zwei sind nie Klasse 1 oder 2.':'')+teilbar+(sicher?'':jeEbene?' Gebäudeklasse 4, wenn keine Einheit in einem Geschoss mehr als '+qm(g.einheit)+' hat.':hangGrenze!==undefined?'':' '+fehltSatz(kl.fehlt,a))+(klein5?' Klasse 5 wäre es nur mit einer Wohnung von mehr als '+qm(g.einheit)+(g.geschoss?' in einem Geschoss':'')+'.':'')+warum+knapp+roh,[kc],{fehlt:kl.fehlt,knapp:andere||hangGrenze!==undefined?knapp.trim():''});
  }
  {const z=so.gruende.length?so.gruende.map(x=>x[1]):[...so.zellen,so.offen?.[1],so.klein],nrw=w('kleinsonder'),raum=w('versammlung')?.zahlen,mehrere=[a.nutzung,a.dazu].includes('versammlung')&&raum?.besucher&&!so.gruende.length?' Mehrere Räume mit einem gemeinsamen Rettungsweg zählen zusammen: Sonderbau ab mehr als '+raum.besucher+' Besuchern.':'';
    neu('sonderbau','einordnung','Sonderbau',so.ist===true?'ja':so.ist===null||so.klein?'offen':'nein',so.ist===true?nrw?'großer Sonderbau':'ja':so.ist===null?'offen':so.klein?'kein großer':'nein',so.ist===true?gross1(und([...new Set(so.gruende.map(x=>x[0]))]))+'.':so.ist===null?[so.offen?.[0],fehltSatz(so.fehlt,a)].filter(Boolean).join(' '):so.klein?KLEIN+mehrere:wohnhaus?'Wohngebäude bis '+(w('hochhaus')?.zahlen?.hoehe||22)+' m.':'Nach diesen Angaben. Die Liste der Vorschrift nennt weitere Fälle.'+mehrere,[...new Set(z.filter(Boolean))],{thema:'sonderbau',fehlt:so.fehlt})}
  const vstOhne=ohneText('vstaettv',o.land),vst=vstOhne?nachMuster(versammlung(a,muster),vstOhne):versammlung(a,w),vstName=w('vstaettv')?.zahlen?.richtlinie?'Versammlungsstättenrichtlinie':'Versammlungsstättenverordnung';if(vst)neu('vstaettv','einordnung',vstName,vst.stand,vst.wert,vst.satz,vst.zellen,{thema:'versammlung',fehlt:vst.fehlt});
  // Gilt die Verordnung, richten sich die Bauteile nach ihr, nicht nach der Klasse des Hauses.
  const lb=vst?.stand==='ja'&&vst.klasse?[vst.klasse]:l,wegenVst=lb!==l?'Weil die '+vstName+' gilt.':'';
  const vf=verfahren(a,w,kl,so),name=s(w('frei')?.zahlen?.name),beginn=w('beginn');
  if(vf){
    const start=beginn?.zahlen?' Baubeginn nach '+beginn.z.satz+'.':'',keine=(/ung$/.test(name)?'keine ':'kein ')+name,f=w('frei'),v=w('vereinfacht'),e=w('entscheidung');
    if(vf.art==='frei')neu('verfahren','einordnung','Verfahren','ist',name+' möglich',(a.plan==='befreiung'?'Im Bebauungsplan, sobald die Befreiung erteilt ist. Die Erschließung muss gesichert sein.':s(f.zahlen.wenn))+start,[f,beginn],{thema:'verfahren'});
    else if(vf.art==='vereinfacht')neu('verfahren','einordnung','Verfahren','ist','Vereinfachtes Verfahren',(vf.bescheid?'Ohne Bebauungsplan wird das Haus nur freigestellt, wenn ein planungsrechtlicher Bescheid es vorher insgesamt für zulässig erklärt.':ohnePlan(a)?'Ohne Bebauungsplan gibt es '+keine+'.':a.plan==='nein'?'Hält der Entwurf den Bebauungsplan nicht ein, gibt es '+keine+'.':a.plan==='befreiung'?'Mit einer Befreiung oder Ausnahme gibt es '+keine+'.':s(f?.zahlen?.grenze))+(vf.klein?' Ist das Haus ein kleinerer Sonderbau, prüft das Amt auch den Brandschutz.':''),[v,vf.bescheid,vf.klein],{thema:'verfahren'});
    else if(vf.art==='voll')neu('verfahren','einordnung','Verfahren','ist','Baugenehmigungsverfahren',so.ist?'Weil es ein Sonderbau ist: Das Amt prüft auch die Bauordnung.':vf.garage?'Weil bei dieser Garage der Brandschutznachweis geprüft wird: Das Amt prüft auch die Bauordnung.':(v?.zahlen?.grenze?v.zahlen.grenze+' ':'')+'Das Amt prüft auch die Bauordnung.',vf.garage?[v,w('brandschutz'),w('voll')]:so.ist?[w('voll')]:[w('voll'),v],{thema:'verfahren'});
    else if(vf.innen)neu('verfahren','einordnung','Verfahren','offen',name+' oder vereinfachtes Verfahren',['Im Innenbereich ist das Haus freigestellt, wenn es nach § 34 BauGB zulässig ist'+(vf.innen.zahlen.wohnen?' und keine Abweichung braucht':'')+'; sonst gilt das vereinfachte Verfahren.',so.offen?.[0],fehltSatz(vf.fehlt,a)].filter(Boolean).join(' '),[vf.innen,v],{thema:'verfahren',fehlt:vf.fehlt});
    else if(vf.klein)neu('verfahren','einordnung','Verfahren','offen',name+' oder vereinfachtes Verfahren','Freigestellt ist das Haus nur, wenn es kein Sonderbau ist. '+KLEIN+' Ist es einer, prüft das Amt im vereinfachten Verfahren auch den Brandschutz.'+(vf.fehlt.length?' '+fehltSatz(vf.fehlt,a):''),[f,vf.klein,v],{thema:'verfahren',fehlt:vf.fehlt});
    else neu('verfahren','einordnung','Verfahren','offen','offen',[vf.moeglich?(vf.moeglich==='frei'?name:'Das vereinfachte Verfahren')+' ist möglich'+(vf.neben?', wenn die anderen Einheiten zusammen höchstens '+qm(vf.neben)+' haben':so.offen?', wenn das Haus kein Sonderbau ist':'')+'.':'',fehltSatz(vf.fehlt,a)].filter(Boolean).join(' '),[f,v],{thema:'verfahren',fehlt:vf.fehlt});
  }
  {
    const st=w('statik'),br=w('brandschutz');
    if(st?.zahlen){const z=st.zahlen,flach=!!z.eben&&a.geschosse===1,eben=flach&&a.geschoss!==null&&a.geschoss<=z.eben+EPS,tief=z.garage!==undefined&&a.garage>z.garage+EPS,viele=z.keller!==undefined&&a.keller>z.keller,dazu=wohnhaus&&z.freisteht?z.freisteht:[],ohneNachweis=[...z.nie,...(a.frei===true?dazu:[])],einzeln=!!z.einzeln&&!wohnhaus&&a.frei===true&&a.summe!==null&&a.summe<=z.einzeln+EPS,buero=!!z.klein&&[a.nutzung,a.dazu].filter(Boolean).every(n=>['wohnen','buero'].includes(n))&&!wohnhaus&&a.geschoss!==null&&a.geschoss<=z.klein+EPS&&l.every(k=>z.nie.includes(k)),ausgenommen=wohnhaus&&l.every(k=>ohneNachweis.includes(k))||buero||einzeln,beben=z.beben?erdbeben(a.gemeinde,o.teile?.get?.(z.beben)):null,imGebiet=beben?.art==='ganz',teils=beben?.art==='teil',nie=!viele&&!imGebiet&&!teils&&(eben||ausgenommen&&!tief),sb=z.sonder&&so.ist===true,frage=a.frei===null&&!tief&&l.some(k=>dazu.includes(k))&&l.every(k=>dazu.includes(k)||ohneNachweis.includes(k)),muss=sb||viele||imGebiet||!frage&&l.every(k=>z.geprueft.includes(k)&&!(wohnhaus&&ohneNachweis.includes(k))),unterm=tief&&!muss&&!eben,sonst=!muss&&z.sonst&&l.every(k=>!z.geprueft.includes(k)),kat=!muss&&l.every(k=>z.katalog?.includes(k)),gemarkung=teils&&!muss&&!unterm&&ausgenommen,ohnePruefung=wohnhaus?l.filter(k=>z.nie.includes(k)):[],
        dort=!z.beben?'':!beben?' In den Erdbebengebieten, die das Land in der Anlage nennt, wird er immer geprüft.':beben.art==='nicht'?' '+beben.name+' steht nicht auf der Liste der Erdbebengebiete, in denen er immer geprüft wird.':'';
      neu('statik','einordnung','Standsicherheitsnachweis',nie||sonst?'nein':unterm||gemarkung?'offen':muss?'ja':'offen',nie?'wird nicht geprüft':gemarkung?'hängt von der Gemarkung ab':unterm?'wird geprüft, wenn die Garage unter dem Haus liegt':frage?'nur geprüft, wenn das Haus nicht freisteht':sonst?z.sonst:muss?(sb||so.ist&&z.sonderbau?'wird geprüft':st.z.satz.startsWith('bescheinigt')?'durch Prüfsachverständige bescheinigt':'wird geprüft'):kat?'nach dem Kriterienkatalog':'hängt von der Gebäudeklasse ab',nie?eben?'Eingeschossig, höchstens '+qm(z.eben)+' Grundfläche.':(einzeln?'Freistehend, die Einheiten zusammen höchstens '+qm(z.einzeln)+'.':buero?'Büros und Praxen der Klassen 1 bis 3 bis '+qm(z.klein)+' Grundfläche.':l.some(k=>dazu.includes(k))?'Freistehendes Wohngebäude der Klasse '+klassenText(kl)+'.':'Wohngebäude der Klassen '+(z.nie.length>2?'1 bis '+z.nie.at(-1):und(z.nie.map(s)))+'.')+(z.hinweis&&!eben?' '+s(z.hinweis):'')+dort:gemarkung?beben.name+' steht auf der Liste der Erdbebengebiete, in denen er immer geprüft wird, aber '+beben.rest+'. Liegt das Grundstück außerhalb, wird er bei diesem Haus nicht geprüft.':unterm?(z.garage?'Die Garage hat mehr als '+qm(z.garage)+'. ':'')+'Liegt sie auch nur zum Teil unter dem Haus, wird der Nachweis geprüft; sonst '+(kat?'entscheidet der Kriterienkatalog':frage?'nur, wenn das Haus nicht freisteht':'nicht')+'.':frage?'Freistehende Wohngebäude der Klasse 3 brauchen es nicht.':sonst?'Gebäudeklasse '+klassenText(kl)+'. '+s(z.hinweis):viele&&!sb&&l.every(k=>k<=3)?'Das Haus hat mehr als ein Untergeschoss.':imGebiet&&!sb&&l.every(k=>k<=3)?beben.name+' liegt in einem Erdbebengebiet: Dort wird er auch bei Häusern geprüft, die es sonst nicht brauchen.':sb?'Weil es ein Sonderbau ist, prüft ihn das Amt.':muss&&so.ist&&z.sonderbau?'Sonderbau: '+z.sonderbau+'.':muss?'Gebäudeklasse '+klassenText(kl)+'.'+(flach&&a.geschoss===null?' Eingeschossige Häuser bis '+qm(z.eben)+' Grundfläche brauchen es nicht.':''):kat?'Gebäudeklasse '+klassenText(kl)+': Die Tragwerksplanung füllt ihn aus. Nur wenn er es verlangt, wird der Nachweis '+(st.z.satz.startsWith('bescheinigt')?'bescheinigt':'geprüft')+'.':ohnePruefung.length&&z.beben?'In Klasse '+und(ohnePruefung.map(s))+' wird er bei einem Wohnhaus nicht geprüft.'+dort:'',[st],{thema:'nachweise'})}
    if(br?.zahlen?.keiner)neu('brandschutz','einordnung','Brandschutznachweis','ist','gibt es hier nicht','Den Brandschutz prüft das Amt im Baugenehmigungsverfahren; in den anderen Verfahren verantwortet ihn die Planung.',[br],{thema:'nachweise'});
    else if(br?.zahlen){const z=br.zahlen,garage=a.garage>z.garage,einzeln=wohnhaus&&!(a.garage>0)&&z.freisteht||[],gepr=(!wohnhaus&&z.andere||z.geprueft).filter(k=>!(a.frei===true&&einzeln.includes(k))),unklar=a.frei===null&&l.some(k=>einzeln.includes(k)),halb=!garage&&a.garage>z.tief,erstellt=!!z.erstellt&&l.some(k=>z.erstellt.includes(k)),
      ja=so.ist===true||garage||!unklar&&l.every(k=>gepr.includes(k)),nein=!ja&&!unklar&&!halb&&!erstellt&&so.ist===false&&!so.klein&&l.every(k=>!gepr.includes(k)),wer=nein&&z.berechtigt&&(l.every(k=>z.berechtigt.includes(k))||a.garage>z.mittel),kann=nein&&!wer&&z.berechtigt&&l.some(k=>z.berechtigt.includes(k)),grund=[so.ist===true&&'Sonderbau',l.every(k=>gepr.includes(k))&&'Gebäudeklasse '+klassenText(kl),garage&&(a.garage>1000?'Großgarage':'Mittelgarage')].filter(Boolean);
      neu('brandschutz','einordnung','Brandschutznachweis',ja?'ja':nein?'nein':'offen',ja?(br.z.satz.startsWith('bescheinigt')&&!so.ist&&(!(a.garage>1000)||z.berechtigt)?'durch Prüfsachverständige bescheinigt':br.z.satz.startsWith('geprüft oder')?'wird geprüft oder bescheinigt':'wird geprüft'):nein?wer?'durch Nachweisberechtigte erstellt':'wird nicht geprüft':so.ist!==false?'offen':halb?'wird meist geprüft':unklar?'nur geprüft, wenn das Haus nicht freisteht':erstellt&&l.every(k=>z.erstellt.includes(k))?'Es zählt, wer ihn erstellt':'offen',ja?und(grund)+'.'+(so.klein?' Ist das Haus ein Sonderbau, prüft ihn das Amt.':''):nein?wer?(l.every(k=>z.berechtigt.includes(k))?'Gebäudeklasse '+klassenText(kl):'Mittelgarage')+', kein Sonderbau. Stattdessen kann ihn ein Prüfsachverständiger bescheinigen.':('Gebäudeklasse '+klassenText(kl)+', kein Sonderbau. '+(kann?'In Klasse '+und(z.berechtigt.map(s))+' erstellen ihn Nachweisberechtigte.':s(z.hinweis))).trim():so.ist===false&&halb?'Die Garage hat mehr als '+qm(z.tief)+'. Nur oberirdisch und eingeschossig bleibt es ohne Prüfung.':so.ist===false&&unklar?'Freistehende Wohngebäude der Klasse 3 ohne Tiefgarage brauchen es nicht.':so.ist===false&&erstellt&&l.every(k=>z.erstellt.includes(k))?'Gebäudeklasse '+klassenText(kl)+': Das Amt prüft ihn, außer jemand aus der Liste der Brandschutzplaner oder ein Prüfingenieur erstellt ihn.':so.ist===false&&so.klein?'Ist das Haus ein Sonderbau, prüft ihn das Amt; sonst genügt in den Klassen 1 bis 3 eine Erklärung der Entwurfsverfassenden.':[so.offen&&'Ist das Haus ein Sonderbau, wird er geprüft.',fehltSatz(so.ist===null?so.fehlt:kl?.fehlt||[],a)].filter(Boolean).join(' '),[br,so.klein],{thema:'nachweise'})}
  }
  // ----- Rettungswege und Feuerwehr
  const weg=w('weg'),lt=w('leiter'),fern=w('fern'),einG=a.geschosse===1||a.hoehe!==null&&a.hoehe<1;
  if(lt?.zahlen&&!einG){
    const q=lt.zahlen.hoehe,br=a.bruestung,h=a.hoehe,ueber=br===null&&a.ab_eg?' über dem Erdgeschoss':' über dem Gelände',reserve=br===null&&a.ab_eg?Math.max(1.2,a.hang):0,so2=so.ist===true?' Bei einem Sonderbau nur, wenn gegen die Rettung über die Leiter keine Bedenken bestehen.':'',hochhaus=w('hochhaus')?.zahlen&&h>w('hochhaus').zahlen.hoehe;
    if(hochhaus)neu('leiter','rettung','Zweiter Rettungsweg','ja','nicht über die Leiter','Ein Hochhaus braucht eine zweite notwendige Treppe oder einen Sicherheitstreppenraum.',[w('hochweg')||w('hochhaus')],{thema:'hochhaus'});
    // Rheinland-Pfalz fragt nach der Klasse, nicht nach der Brüstung.
    else if(lt.zahlen.klassen){const je=lt.zahlen.klassen,ja=l.every(k=>je.includes(k)),nein=l.every(k=>!je.includes(k));
      neu('leiter','rettung','Zweiter Rettungsweg',ja?'ja':nein?'nein':'offen',ja?'Drehleiter oder zweite Treppe':nein?'ohne Drehleiter möglich':'je nach Klasse',ja?'Gebäudeklasse '+klassenText(kl)+': Über Leitern der Feuerwehr nur mit 3 m breiter Zufahrt und Aufstellfläche.'+so2:nein?'Gebäudeklasse '+klassenText(kl)+'. Führt er über Leitern, braucht die Feuerwehr einen geraden Zu- oder Durchgang.'+so2:fehltSatz(kl?.fehlt||[],a),[lt],{thema:'rettungsweg',fehlt:ja||nein?[]:kl?.fehlt||[]})}
    else if(br===null&&h===null)neu('leiter','rettung','Zweiter Rettungsweg','offen','offen',fehltSatz(['hoehe']),[lt],{thema:'rettungsweg',fehlt:['hoehe']});
    else if(br!==null?br>q+EPS:h>q-EPS&&!a.hoechstens)neu('leiter','rettung','Zweiter Rettungsweg','ja','Drehleiter oder zweite Treppe','Die oberste Brüstung liegt '+(br!==null?m(br):'mehr als '+q+' m')+ueber+': Über Leitern der Feuerwehr nur mit Zufahrt und Aufstellfläche für die Drehleiter.'+so2,[lt],{thema:'rettungsweg'});
    else if(br!==null||h+1.2+reserve<=q+EPS)neu('leiter','rettung','Zweiter Rettungsweg','nein','ohne Drehleiter möglich','Die oberste Brüstung liegt höchstens '+m(br!==null?br:h+1.2)+ueber+'. Führt er über Leitern, braucht die Feuerwehr einen geraden Zu- oder Durchgang.'+so2,[lt],{thema:'rettungsweg'});
    else neu('leiter','rettung','Zweiter Rettungsweg','offen','Brüstung entscheidet',(a.ab_eg?'Liegt sie mehr als '+q+' m über dem Gelände, dessen Höhe noch fehlt':'Liegt sie im obersten Geschoss höher als '+m(q-h)+' über dem Fußboden')+', braucht die Rettung über Leitern eine Drehleiter mit Zufahrt und Aufstellfläche.'+so2,[lt],{thema:'rettungsweg',fehlt:['bruestung']});
  }
  if(weg?.zahlen)neu('weg','rettung',klein?'Weg ins Freie':'Weg bis zum Treppenraum','ist','höchstens '+weg.zahlen.weg+' m','Von jeder Stelle eines Aufenthaltsraums und des Kellers.',[weg]);
  if(fern?.zahlen&&a.weit!==null){const q=fern.zahlen,z=a.weit>q.weg+EPS;neu('fern','rettung','Entfernung zur Straße',z?'ja':'nein',z?'Zufahrt prüfen':'keine Zufahrt nötig',z?'Teile des Hauses liegen '+m(a.weit)+' von der Straße entfernt, mehr als '+q.weg+' m'+(q.bestand?' (auf bebauten Grundstücken '+q.bestand+' m)':'')+'. Ob die Feuerwehr Zufahrt und Bewegungsfläche braucht, sagt die Brandschutzdienststelle.':'Höchstens '+q.weg+' m.',[fern])}
  // ----- Bauteile
  const jeKlasse=(id,ohne='')=>{const c=w(id),t=c?.zahlen?.klasse;if(!t)return;const werte=wegenVst&&id==='tragwerk'&&vst.trag?[vst.trag]:[...new Set(lb.map(k=>s(t[k])))];neu(id,'bauteile',c.name,werte.length>1?'offen':werte[0]?'ja':'nein',werte.length>1?'je nach Klasse':werte[0]||ohne,werte.length>1?gross1(c.z.satz)+'.':wegenVst,[c,wegenVst?w(id==='tragwerk'?'vstragwerk':'vsklasse'):null])};
  jeKlasse('tragwerk','ohne Anforderung');jeKlasse('keller','ohne Anforderung');
  {const c=w('treppenraum'),q=w('raumwand');if(c?.zahlen&&!einG){const nurWohnen=!!c.zahlen.wohnen&&!wohnhaus;if(klein&&!wegenVst&&!nurWohnen)neu('treppenraum','bauteile','Treppenraum','nein','kein eigener nötig',c.zahlen.wohnen?'Wohngebäude der Klassen 1 und 2.':'Gebäudeklasse 1 und 2.',[c]);else if(gross||wegenVst||nurWohnen){const t=[...new Set(lb.map(k=>s(q?.zahlen?.klasse?.[k])))];neu('treppenraum','bauteile','Treppenraum','ja','eigener Treppenraum',(t.length===1&&t[0]?'Wände '+t[0]+'. ':q?.zahlen?'Wände: '+q.z.satz+'. ':'')+(eineWohnung(a)&&!wegenVst?'Das gilt auch im Einfamilienhaus: Ohne Treppenraum darf eine Treppe nur zwei Geschosse verbinden, und nur in einem Haus bis 200 m². Bleibt sie offen, braucht es eine Abweichung mit einem Brandschutzkonzept, das denselben Schutz anders erreicht.':'Nicht für zwei Geschosse einer Einheit bis 200 m², wenn jedes einen anderen Rettungsweg hat.'),[c,q,eineWohnung(a)?w('abweichung'):null])}else neu('treppenraum','bauteile','Treppenraum','offen','ab Gebäudeklasse 3','',[c])}}
  {const c=w('treppe'),z=c?.zahlen;if(z?.breite&&!einG)if(eineWohnung(a)&&!klein)neu('treppe','bauteile','Breite der Treppe',z.innen?'ja':'nein',z.innen?m(z.innen):'frei',z.innen?'So viel genügt innerhalb einer Wohnung.':'Innerhalb einer Wohnung nennt die Bauordnung keine Breite.',[c]);else neu('treppe','bauteile','Breite notwendiger Treppen','ja',wohnhaus&&klein?m(z.klein):wohnhaus&&!gross?m(z.klein)+' oder '+m(z.breite):m(z.breite),wohnhaus&&klein?'Wohngebäude der Klassen 1 und 2.':z.innen?'In Wohnungen genügen '+m(z.innen)+'.':'In Wohnungen frei.',[c]);
    const f=w('flur');if(f?.zahlen?.breite&&!(wohnhaus&&klein)&&!eineWohnung(a))neu('flur','bauteile','Breite notwendiger Flure','ja',m(f.zahlen.breite),'Nicht in Wohnungen und in Einheiten bis 200 m².',[f])}
  {const c=w('handlauf'),z=c?.zahlen;if(z?.beide&&!einG&&!(wohnhaus&&klein))neu('handlauf','bauteile','Handlauf','ja','auf beiden Seiten','An notwendigen Treppen, nicht in Wohnungen.',[c]);if(z?.wohnungen&&a.wohnungen!==null&&!einG){const z1=a.wohnungen>z.wohnungen;if(z1)neu('handlauf','bauteile','Handlauf','offen','auf beiden Seiten','Wenn mehr als '+z.wohnungen+' Wohnungen nicht stufenlos erreichbar sind.',[c])}}
  // ----- Räume und Wohnungen
  {const c=w('aufzug'),z=c?.zahlen,t=w('trage'),kb=w('kabine');if(z&&!einG){let ja=null,satz='',fehlt=[];
      if(z.hoehe){if(a.hoehe===null)fehlt=['hoehe'];else{ja=a.hoehe>z.hoehe+EPS;satz=ja?'Oberster Fußboden über '+kz(z.hoehe)+' m.':'Oberster Fußboden '+m(a.hoehe)+'; nötig erst über '+kz(z.hoehe)+' m.';if(z.ebene)satz+=' Gemessen wird von der Eingangsebene, nicht vom Gelände.'}}
      else if(a.geschosse===null)fehlt=['geschosse'];else{const zwei=z.ab&&istWohnhaus(a)&&a.wohnungen!==null&&a.wohnungen<z.ab;ja=a.geschosse>z.geschosse&&!zwei;satz=anz(a.geschosse,'oberirdisches Geschoss','oberirdische Geschosse')+(ja?'.':zwei&&a.geschosse>z.geschosse?', aber höchstens zwei Wohnungen.':'; nötig erst bei mehr als '+ZAHLWORT[z.geschosse]+'.')}
      if(ja){const lang=t?.zahlen&&(!t.zahlen.geschosse||a.geschosse>t.zahlen.geschosse);if(lang&&!kb?.zahlen)satz+=' Einer nimmt eine Krankentrage auf.';if(lang&&kb?.zahlen)satz+=' Einer nimmt eine Krankentrage auf: Kabine '+de(kb.zahlen.breite)+' × '+m(kb.zahlen.tiefe)+(kb.zahlen.tuer?', Tür '+m(kb.zahlen.tuer):'')+'.';if(z.hinweis)satz+=' '+z.hinweis}
      // Die Höhe ist nicht der einzige Grund: Was für Besucher bestimmt ist, muss ohne Stufen erreichbar sein.
      const oe=w('oeffentlich'),besuch=[a.nutzung,a.dazu,...a.weitere.map(x=>x.art)].filter(k=>BESUCHER.includes(k)&&!a.unten.includes(k));
      if(ja!==true&&besuch.length&&oe?.zahlen&&a.geschosse!==1)neu('aufzug','raeume','Aufzug','ja','nötig für Besucher',(ja===false?satz.replace(/^.*; nötig erst/,'Die Bauordnung verlangt ihn erst')+' ':'')+'Räume für Besucher müssen aber barrierefrei erreichbar sein: Ein Obergeschoss braucht einen Aufzug oder eine Rampe.',[oe,c]);
      else neu('aufzug','raeume','Aufzug',ja===null?'offen':ja?'ja':'nein',ja===null?'offen':ja?'nötig':'nicht nötig',ja===null?fehltSatz(fehlt):satz,ja?[c,t,kb]:[c],{fehlt})}}
  {const c=w('barriere'),z=c?.zahlen;if(z&&a.nutzung==='wohnen'){const n=a.wohnungen,auf=w('aufzug')?.zahlen,mitAufzug=auf?.hoehe?a.hoehe>auf.hoehe+EPS:auf?.geschosse?a.geschosse>auf.geschosse:false;
      if(z.klassen){const ja=l.every(k=>z.klassen.includes(k)),nein=l.every(k=>!z.klassen.includes(k));neu('barriere','raeume','Barrierefreie Wohnungen',ja?'ja':nein?'nein':'offen',ja?n>0?'alle '+n:'alle':nein?'nicht verlangt':'ab Gebäudeklasse 3',sicher?'Gebäudeklasse '+kl.von+'.':'',[c])}
      else if(n===null)neu('barriere','raeume','Barrierefreie Wohnungen','offen','offen',fehltSatz(['wohnungen']),[c],{fehlt:['wohnungen']});
      else if(n<z.ab)neu('barriere','raeume',eineWohnung(a)?'Barrierefrei':'Barrierefreie Wohnungen','nein','nicht verlangt',eineWohnung(a)?'Verlangt ist es erst ab '+z.ab+' Wohnungen.':anz(n,'Wohnung','Wohnungen')+'; verlangt ab '+z.ab+'.',[c]);
      else if(z.erdgeschoss)neu('barriere','raeume','Barrierefreie Wohnungen','ja','so viel Fläche wie das Erdgeschoss','Gemessen an seiner Brutto-Grundfläche ohne Treppenräume und Flure. Erreichbar und mit dem Rollstuhl nutzbar.',[c]);
      else if(z.anteil)neu('barriere','raeume','Barrierefreie Wohnungen','ja','mindestens '+Math.min(z.hoechstens,Math.ceil(n*z.anteil-EPS))+' von '+n,'Ein Fünftel der Wohnungen, höchstens '+z.hoechstens+'. Von der Wohnung zum Freisitz ohne Schwelle.',[c]);
      else if(z.weitere)neu('barriere','raeume','Barrierefreie Wohnungen','ja','mindestens '+(1+Math.floor((n-3)/z.weitere))+' von '+n,'Von den ersten drei Wohnungen eine, von je '+ZAHLWORT[z.weitere]+' weiteren noch eine: mit dem Rollstuhl nutzbar; sind es mehrere, genügt für einen Teil barrierefrei.',[c]);
      else if(z.alle||z.aufzug&&mitAufzug){const roll=z.achte?Math.floor(n/8):(z.roll||[]).find(([ab])=>n>ab)?.[1]||0;neu('barriere','raeume','Barrierefreie Wohnungen','ja','alle '+n,(z.alle?'Ab '+ZAHLWORT[z.ab]+' Wohnungen.':'Weil ein Aufzug vorgeschrieben ist.')+(roll?' Mindestens '+(roll===1?'eine':roll)+' davon rollstuhlgerecht.':''),[c])}
      else if(z.zwei&&mitAufzug)neu('barriere','raeume','Barrierefreie Wohnungen','ja','die von zwei Geschossen','Weil ein Aufzug vorgeschrieben ist. Sie dürfen sich auf mehrere Geschosse verteilen.',[c]);
      else if(z.haelfte&&mitAufzug)neu('barriere','raeume','Barrierefreie Wohnungen','ja','mindestens '+Math.ceil(n/2-EPS)+' von '+n,'Weil ein Aufzug vorgeschrieben ist, die Hälfte; barrierefrei erreichbar sind mindestens '+Math.ceil(n*.75-EPS)+'.'+(n>100?' Je 100 Wohnungen ist eine davon rollstuhlgerecht.':''),[c]);
      else if(z.drittel&&mitAufzug)neu('barriere','raeume','Barrierefreie Wohnungen','ja','mindestens '+Math.ceil(n/3-EPS)+' von '+n,'Weil ein Aufzug vorgeschrieben ist, ein Drittel der Wohnungen.',[c]);
      else{const roll=(z.roll||[]).find(([ab])=>n>ab)?.[1]||0;neu('barriere','raeume','Barrierefreie Wohnungen','ja','die eines Geschosses','Sie dürfen sich auf mehrere Geschosse verteilen.'+(roll?' Mindestens '+(roll===1?'eine':ZAHLWORT[roll])+' davon rollstuhlgerecht.':''),[c])}}}
  if(a.nutzung!=='wohnen'||a.dazu||a.weitere.length){const c=w('oeffentlich');if(c?.zahlen)neu('oeffentlich','raeume','Barrierefrei für Besucher','ja','öffentlich zugängliche Teile',gross1(c.z.satz)+'.',[c])}
  {const c=w('abstell'),z=c?.zahlen;if(z&&a.nutzung==='wohnen'){const ja=z.geschosse?a.geschosse>z.geschosse:z.klassen?l.every(k=>z.klassen.includes(k)):a.wohnungen>=z.ab,offen=z.geschosse?a.geschosse===null:z.klassen?!ja&&l.some(k=>z.klassen.includes(k)):a.wohnungen===null;if(ja&&!(a.wohnungen===1))neu('abstell','raeume','Kinderwagen und Fahrräder','ja','Platz nötig',gross1(c.z.satz.replace(/^[^:]*: /,''))+'.',[c],{thema:'wohnung'});else if(offen)neu('abstell','raeume','Kinderwagen und Fahrräder','offen',z.geschosse?'ab '+ZAHLWORT[z.geschosse+1]+' Geschossen':z.klassen?'ab Gebäudeklasse 3':'ab '+z.ab+' Wohnungen','',[c],{thema:'wohnung'})}}
  {const c=w('raum'),d=w('dach'),f=w('fenster');if(c?.zahlen){const z=c.zahlen,frei=wohnhaus&&klein&&z.klein===0,h=wohnhaus&&klein&&z.klein?z.klein:z.hoehe;neu('raum','raeume','Aufenthaltsräume',frei?'nein':'ja',frei?'Höhe frei':m(h)+' hoch',(frei?'Wohngebäude der Klassen 1 und 2.':(wohnhaus&&klein&&z.gestattet?m(z.gestattet)+' können gestattet werden. ':'')+(d?.zahlen?'Unter dem Dach '+m(d.zahlen.hoehe)+' über der Hälfte der Fläche.':''))+(f?.zahlen?' Fenster mindestens 1/'+f.zahlen.teil+' der Grundfläche.':''),[c,frei?null:d,f],{thema:'aufenthalt'})}}
  // ----- Grundstück
  // Die Tiefe hängt an der Höhe jeder Wand, und die steht in keiner Angabe: Hier steht, womit zu rechnen ist, und in einer großen Stadt Bayerns, wovon es abhängt.
  {const c=w('abstand'),z=c?.zahlen;if(z){const kl1=w('kleinhaus'),da=w('dachanteil'),gs=w('grossstadt'),kern=w('kern'),ge=['GE','GI'].includes(a.gebiet)||a.gebiet==='SO'&&o.land==='BW',stadt=a.gross===true&&gs?.zahlen&&!gs.zahlen.ohne.includes(a.gebiet)?gs:null;
    const nieder=kl1?.zahlen&&l.every(k=>k<=2)&&(!kl1.zahlen.wohnen||wohnhaus)&&a.geschosse!==null&&a.geschosse<=kl1.zahlen.geschosse,fall=ge&&w('gewerbe')?.zahlen?w('gewerbe'):kern?.zahlen?.gebiete.includes(a.gebiet)?kern:nieder?kl1:c,q=fall.zahlen;
    const je=q.klassen?[...new Set(l.map(k=>q.klassen[k]))]:null,mass=je?(je.length>1?kz(Math.min(...je))+' bis '+kz(Math.max(...je))+' m, je nach Klasse':kz(je[0])+' m'):fall===kl1?kz(q.tiefe)+' m':fall.z.satz.split(/;|: /)[0],anders='Bebauungsplan oder Satzung können anderes festlegen.';
    const H=dach=>(/ H/.test(mass)?'H ist':'Gemessen wird')+' die Höhe der Wand vom Gelände bis zur Dachhaut'+(dach?'; '+dach:'')+'.',vomDach=!da?.zahlen?'':da.zahlen.eigen?'das Dach hat eigene Abstandsflächen':'das Dach zählt '+da.z.satz.replace(/: .*/,'');
    if(!stadt||a.umgebung===false)neu('abstand','grundstueck','Abstandsflächen',je?.length>1?'offen':'ist',mass,[stadt&&'Größere Gebäude prägen die nähere Umgebung; sonst wäre es 1 H.',je?'Sie richten sich nach der Gebäudeklasse, nicht nach der Höhe der Wand.':fall===kl1?gross1(kl1.z.satz.replace(/^[^:]*: /,'').replace(/^GK /,'Gebäude der Klassen '))+'.':H(vomDach),q.schmal&&'Vor Wänden bis '+kz(q.schmal[0])+' m Breite genügen '+kz(q.schmal[1])+' m.',anders].filter(Boolean).join(' '),[fall,je||fall===kl1?null:da],{thema:'abstand'});
    else{const halb='vor bis zu zwei Wänden von höchstens '+stadt.zahlen.halb+' m Länge 0,5 H',voll='1 H, mindestens '+kz(stadt.zahlen.min)+' m',gross='Die Stadt hat mehr als 250 000 Einwohner';
      if(a.umgebung)neu('abstand','grundstueck','Abstandsflächen','ist',voll,gross+', und Gebäude der Klassen 1 bis 3 prägen die nähere Umgebung; '+halb+'. '+H('das Dach zählt über 45° zu einem Drittel, über 70° ganz')+' '+anders,[stadt],{thema:'abstand'});
      else neu('abstand','grundstueck','Abstandsflächen','offen','1 H oder '+(/^[\d,]+ H/.exec(mass)?.[0]||mass),gross+'. Prägen Gebäude der Klassen 1 bis 3 die nähere Umgebung, gilt '+voll+', '+halb+'; sonst '+mass+'. Vor einer 8 m hohen Wand sind das 8 m oder '+m(Math.max(q.faktor*8,q.min))+'. '+anders,[stadt,fall],{thema:'abstand',fehlt:['umgebung']})}}}
  {const c=w('spiel'),z=c?.zahlen;if(z&&a.nutzung==='wohnen'&&a.wohnungen!==null&&a.wohnungen>=z.ab){const n=a.wohnungen,q=w('spielgroesse'),fl=q?.zahlen?q.zahlen.je?Math.max(q.zahlen.flaeche,q.zahlen.je*n):spielflaeche(n):0;neu('spiel','grundstueck','Spielplatz',z.satzung?'offen':'ja',z.satzung?'wenn die Gemeinde ihn verlangt':fl?(!q.zahlen.muss&&q.zahlen.je*n>q.zahlen.flaeche?'soll '+qm(fl)+' haben':'mindestens '+qm(fl)):'nötig',anz(n,'Wohnung','Wohnungen')+(z.satzung?'; verlangt nur durch Satzung.':'.')+(z.hinweis?' '+z.hinweis:''),[c,q])}}
  {const c=w('stellpflicht'),z=c?.zahlen,q=w('stellzahl')?.zahlen,sa=w('stellsatzung');if(z&&a.nutzung==='wohnen'&&a.wohnungen>0){const n=q?Math.ceil(q.je*a.wohnungen-EPS):0;const ohne=wohnhaus&&z.ohne&&l.every(k=>z.ohne.includes(k))?'Wohngebäude der Klassen '+und(z.ohne.map(s))+'.':wohnhaus&&a.wohnungen<=z.frei?'Wohngebäude bis '+ZAHLWORT[z.frei]+' Wohnungen.':'';if(z.keine||ohne)neu('stellplatz','grundstueck','Stellplätze','nein','keine verlangt',ohne||gross1(c.z.satz)+'.',[c],{thema:'stellplatz'});else neu('stellplatz','grundstueck','Stellplätze',z.satzung?'offen':'ja',z.satzung?(n?'bis zu '+n+', wenn die Gemeinde sie verlangt':'wenn die Gemeinde sie verlangt'):n?s(n):'nötig',(q?(q.je===1?'Einer':'Zwei')+' je Wohnung'+(q.gefoerdert?'; bei gefördertem Mietwohnungsbau 0,5':'')+'.'+(z.satzung?' Die Satzung kann weniger verlangen.':''):gross1(c.z.satz.replace(/^immer[;,]? /,''))+'.')+(sa?.zahlen?' '+gross1(sa.z.satz)+'.':''),[c,w('stellzahl'),sa?.zahlen?sa:null],{thema:'stellplatz'})}}
  // ----- Garage
  {const ohne=ohneText('garage',o.land),wo=ohne?muster:w,c=wo('garage'),z=c?.zahlen;if(z&&a.garage>0){const n=a.garage>z.gross?'Großgarage':a.garage>z.mittel?'Mittelgarage':'Kleingarage',r=wo('rampe');neu('garage','garage','Garage',ohne?'offen':'ist',ohne?'wohl eine '+n:n,qm(a.garage)+' Nutzfläche.'+(a.tief?' Als Tiefgarage ist sie eine geschlossene Garage.':'')+(n!=='Kleingarage'&&r?.zahlen?' Rampe höchstens '+r.zahlen.neigung+' %'+(r.zahlen.breite?', '+m(r.zahlen.breite)+' breit':'')+'.':'')+(ohne?mitMuster(ohne):''),[c,n==='Kleingarage'?null:r])}}
  return {klasse:kl,sonderbau:so.ist,verfahren:vf?.art||null,ergebnisse:out,geaendert:[...anders],angaben:a};
}
/* Was eine niedrigere Klasse ändern würde: Liegt das Haus nicht weit über einer Grenze, steht hier, um wie viel, und welche Anforderungen dann andere wären.
   → [{klasse, um, wenn, anders:[{name, von, nach}]}], die nächste zuerst. Nur für ein Haus, dessen Klasse feststeht. */
const HEBEL=Object.freeze(['tragwerk','keller','treppenraum','statik','brandschutz','leiter','abstand','abstell','raum']);
function hebel(x,o,jetzt=pruefen(x,o)){
  const a=jetzt.angaben,k=jetzt.klasse,g=buch(o)('klasse')?.zahlen;if(!k||k.von!==k.bis||k.von<3||!g||g.wohnungen||a.hoehe===null||a.hoechstens||jetzt.sonderbau===true)return [];
  const villa=eineWohnung(a),out=[],war=new Map(jetzt.ergebnisse.map(e=>[e.id,e])),neu=(werte,um,wenn)=>{const r=pruefen({...x,ab_eg:undefined,...(a.frei===null?{frei:'nein'}:{}),...werte},o),q=r.klasse;if(!q||q.von!==q.bis||q.von>=k.von||out.some(y=>y.klasse<=q.von))return;
    const anders=HEBEL.flatMap(id=>{const e=war.get(id),n=r.ergebnisse.find(y=>y.id===id);if(!e||!n||e.stand==='offen'||n.stand==='offen')return [];const wand=y=>/^(Wände [^.:]+)\./.exec(y.satz)?.[1]||'';return e.wert!==n.wert&&e.wert&&n.wert?[{name:e.name,von:e.wert,nach:n.wert}]:id==='treppenraum'&&wand(e)&&wand(n)&&wand(e)!==wand(n)?[{name:e.name,von:wand(e),nach:wand(n)}]:[]});out.push({klasse:q.von,um,wenn,anders,...(q.von===2&&a.frei===null&&a.nutzung==='wohnen'?{frei:1}:{})})};
  const fuss='der oberste Fußboden höchstens '+m(g.klein)+' über dem Gelände',flaeche=villa?'das Haus ohne Keller höchstens '+qm(g.einheit)+' Brutto-Grundfläche':'keine Einheit mehr als '+qm(g.einheit),gross=Math.max(a.groesste??0,villa?a.summe??0:0),weniger=n=>(a.mindestens.length?'mindestens '+qm(Math.floor(n)):qm(n))+' weniger Fläche';
  // Nur, was ein Entwurf noch ändern kann: bis zwei Meter in der Höhe, bis zu einem Drittel der Fläche.
  if(k.von===5&&a.hoehe<=g.mittel+EPS&&gross>g.einheit+EPS&&gross<=g.einheit*1.35)neu({groesste:g.einheit,summe:villa?g.einheit:a.summe,geschoss:a.geschoss===null?undefined:Math.min(a.geschoss,g.einheit),mindestens:[]},weniger(gross-g.einheit),flaeche+' hätte');
  if(a.hoehe>g.klein+EPS&&a.hoehe<=g.klein+2+EPS)neu({hoehe:g.klein},m(a.hoehe-g.klein)+' tiefer',fuss+' läge');
  if(k.von===3&&a.einheiten!==null&&a.einheiten<=g.einheiten&&a.summe>g.einheit+EPS&&a.summe<=g.einheit*1.35)neu({summe:g.einheit,groesste:villa?g.einheit:a.groesste===null?undefined:Math.min(a.groesste,g.einheit),geschoss:a.geschoss===null?undefined:Math.min(a.geschoss,g.einheit),mindestens:[]},weniger(a.summe-g.einheit),(villa?flaeche:'alle Einheiten zusammen höchstens '+qm(g.einheit))+' hätte'+(villa?'':'n'));
  return out;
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
/* Wo das Land die Flächen für die Feuerwehr selbst regelt, steht seine eigene Stelle dabei: Niedersachsen und Rheinland-Pfalz mit denselben Nummern, Baden-Württemberg
   die Zufahrt in der Bauordnung und die Kurven in seiner Verwaltungsvorschrift. */
const FEUERWEHR=Object.freeze({NI:[{...ZUFAHRT,v:'ni-feuerwehr'},{...KURVE,v:'ni-feuerwehr'}],RP:[{...ZUFAHRT,v:'rp-feuerwehr'},{...KURVE,v:'rp-feuerwehr'}],
  BW:[{v:'bw-lbo',s:'15',a:'6',satz:'',anker:['Durchfahrten müssen mindestens 3 m breit sein und eine lichte Höhe von mindestens 3,5 m haben','mehr als 12 m beidseitig durch Bauteile begrenzt']},{...KURVE,v:'bw-feuerwehr',s:'3-1'}]});
const feuerwehr=land=>FEUERWEHR[land]||[ZUFAHRT,KURVE];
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
    rechne(x,w,lage,gilt){const out=[],soll=x.lang?3.5:3,[ZU,KU]=feuerwehr(lage.land);if(gilt(ZU)){if(x.breite!==null&&x.radius===null)out.push(mess(x.breite>=soll-EPS?'gut':'schlecht',m(x.breite)+' breit',(x.breite>=soll-EPS?'Reicht':'Zu schmal')+': mindestens '+m(soll)+(x.lang?', weil sie auf mehr als 12 m zwischen Wänden liegt':'')+'.',ZU));if(x.hoehe!==null)out.push(mess(x.hoehe>=3.5-EPS?'gut':'schlecht',m(x.hoehe)+' hoch',(x.hoehe>=3.5-EPS?'Reicht':'Zu niedrig')+': mindestens 3,50 m.',ZU))}
      if(x.radius!==null&&gilt(KU)){if(x.radius<10.5-EPS)out.push(mess('schlecht','Außenradius '+m(x.radius),'Zu eng: mindestens 10,50 m.',KU));else{const b=RADIEN.find(([r])=>x.radius<=r+EPS)[1];out.push(mess(x.breite===null?'ist':x.breite>=b-EPS?'gut':'schlecht','Kurve mindestens '+m(b)+' breit',(x.breite===null?'':x.breite>=b-EPS?'Die '+m(x.breite)+' reichen. ':m(x.breite)+' sind zu schmal. ')+'Davor und dahinter 11 m Übergang.',KU))}}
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
function regelVon(def,o){const w=buch(o);const l=def.zeilen.map(w).filter(c=>c?.zahlen);return def.id==='zufahrt'?{satz:'3,00 m breit, 3,50 m hoch; in Kurven 5,00 m bei 10,50 m Außenradius',z:feuerwehr(o.land)}:l.length?{satz:l[0].z.satz,z:l.map(c=>c.z)}:null}

// ---------- Fristen ----------
const plus=(t,n)=>new Date(Date.parse(t+'T12:00:00Z')+n*864e5).toISOString().slice(0,10),wochentag=t=>new Date(t+'T12:00:00Z').getUTCDay();
/* Ein Monat endet an dem Tag, der dieselbe Zahl trägt; gibt es ihn nicht, am letzten des Monats (§ 188 Abs. 2 und 3 BGB). */
function plusMonate(t,n){const [j,mo,d]=t.split('-').map(Number),k=j*12+mo-1+n,jj=Math.floor(k/12),mm=k%12,letzter=new Date(Date.UTC(jj,mm+1,0)).getUTCDate();return jj+'-'+String(mm+1).padStart(2,'0')+'-'+String(Math.min(d,letzter)).padStart(2,'0')}
function ostern(j){const a=j%19,b=Math.floor(j/100),c=j%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,n=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*n+114)/31),t=(h+l-7*n+114)%31+1;return j+'-'+String(mo).padStart(2,'0')+'-'+String(t).padStart(2,'0')}
/* Gesetzliche Feiertage der Länder, mit denen das Office rechnet. Was nur in einem Teil des Landes gilt (Mariä Himmelfahrt, Friedensfest), zählt nicht mit: Dann
   endet die Frist hier eher einen Tag zu früh als zu spät. */
function feiertage(j,land){const o=ostern(j),t=(mo,d)=>j+'-'+mo+'-'+d,l=[t('01','01'),plus(o,-2),plus(o,1),t('05','01'),plus(o,39),plus(o,50),t('10','03'),t('12','25'),t('12','26')];
  if(['BY','BW','ST'].includes(land))l.push(t('01','06'));if(['BY','BW','NW','HE','RP','SL'].includes(land))l.push(plus(o,60));if(['BY','BW','NW','RP','SL'].includes(land))l.push(t('11','01'));if(['MV','BE'].includes(land))l.push(t('03','08'));if(['BB','HB','HH','MV','NI','SN','ST','SH','TH'].includes(land))l.push(t('10','31'));if(land==='SL')l.push(t('08','15'));if(land==='TH')l.push(t('09','20'));if(land==='BB')l.push(o,plus(o,49));if(land==='SN'){const b=new Date(Date.UTC(j,10,22,12));while(b.getUTCDay()!==3)b.setUTCDate(b.getUTCDate()-1);l.push(b.toISOString().slice(0,10))}return new Set(l)}
/* Fällt das Ende auf einen Samstag, Sonntag oder Feiertag, endet die Frist am nächsten Werktag (§ 193 BGB, Art. 31 Abs. 3 BayVwVfG, § 57 VwGO). */
function werktag(t,land){while([0,6].includes(wochentag(t))||feiertage(Number(t.slice(0,4)),land).has(t))t=plus(t,1);return t}
const nach=(t,z)=>z.jahre?plusMonate(t,12*z.jahre):z.monate?plusMonate(t,z.monate):z.wochen?plus(t,7*z.wochen):t;
const ZAHLWORT={1:'ein',2:'zwei',3:'drei',4:'vier',5:'fünf',6:'sechs',7:'sieben',8:'acht',9:'neun',10:'zehn',11:'elf',12:'zwölf'};
const DATUM=/^\d{4}-\d{2}-\d{2}$/,KLAGE={v:'bund-vwgo',s:'74',a:'1',satz:'',anker:['innerhalb eines Monats nach Bekanntgabe des Verwaltungsakts']},WIDERSPRUCH={v:'bund-vwgo',s:'70',a:'1',satz:'',anker:['innerhalb eines Monats, nachdem der Verwaltungsakt dem Beschwerten bekanntgegeben worden ist']},JAHR={v:'bund-vwgo',s:'58',a:'2',satz:'',anker:['innerhalb eines Jahres seit Zustellung']},OHNE={v:'by-agvwgo',s:'12',a:'2',satz:'',anker:['entfällt das Vorverfahren']},FIKTION={v:'by-vwvfg',s:'42a',a:'2',satz:'',anker:['beträgt drei Monate']},EINVERNEHMEN={v:'bund-baugb',s:'36',a:'2',satz:'',anker:['nicht binnen zwei Monaten']};
const STELLUNG={BW:{v:'bw-lbo',s:'54',a:'3',satz:'',anker:['sie darf höchstens einen Monat betragen']},NW:{v:'nw-bauo',s:'71',a:'3',satz:'',anker:['nicht innerhalb eines Monats nach Aufforderung zur Stellungnahme']},BB:{v:'bb-bbgbo',s:'69',a:'5',satz:'',anker:['innerhalb eines Monats nach Zugang des Ersuchens']},BE:{v:'be-bauobln',s:'69',a:'2',satz:'',anker:['nicht binnen eines Monats nach Eingang der vollständigen Unterlagen','kann die Stellungnahmefrist um einen Monat verlängern'],mehr:' Das Amt darf ihn um einen weiteren verlängern.'}};
const FEST=Object.freeze([ZUFAHRT,KURVE,...Object.values(FEUERWEHR).flat(),KLAGE,WIDERSPRUCH,JAHR,OHNE,FIKTION,EINVERNEHMEN,...Object.values(STELLUNG)]);
const FRISTEN=Object.freeze([
  {id:'antrag',name:'Bauantrag im vereinfachten Verfahren',thema:'fristen',felder:[['tag','Vollständig eingereicht am','tag']],regel:w=>(Object.keys(w('entscheidung')?.zahlen||{}).length?w('entscheidung'):w('fiktion'))?.z.satz,
    rechne(x,w,lage){const e=w('entscheidung'),f=w('fiktion'),ze=e?.zahlen,zf=f?.zahlen,land=lage.land,out=[];if(!x.tag||!zf)return out;
      if(zf.vor&&!ze?.nach){const ab=nach(x.tag,zf.vor);return [{tag:ab,wert:'Die Frist beginnt',satz:zf.bestaetigt?'Spätestens vier Wochen nach dem Eingang. Vorher, wenn das Amt schon bestätigt hat, dass der Antrag vollständig ist.':'Drei Wochen nach dem Eingang. Verlangt das Amt vorher Unterlagen, drei Wochen nach diesen.',z:[f.z]},{tag:werktag(nach(ab,zf),land),wert:'Letzter Tag der Entscheidung',satz:'Danach gilt der Antrag als genehmigt'+(['BY','NI'].includes(land)?'. Nur für Wohngebäude und neuen Wohnraum; das Amt darf die Frist einmal verlängern.':'; das Amt darf die Frist einmal verlängern.'),z:land==='BY'?[f.z,FIKTION]:[f.z]}]}
      if(!ze?.monate&&!ze?.wochen)return out;const um=ze.wochen?gross1(ZAHLWORT[ze.wochen]||s(ze.wochen))+' Wochen':ze.monate===1?'Ein Monat':gross1(ZAHLWORT[ze.monate]||s(ze.monate))+' Monate';
      // In Berlin ist die Gemeinde zugleich das Amt: Ein Einvernehmen, das zwei Monate dauern darf, gibt es dort nicht.
      if(ze.nach){const zwei=lage.plan!=='ja'&&land!=='BE',start=plusMonate(x.tag,zwei?2:1);out.push({tag:start,wert:'Stellungnahmen liegen vor',satz:zwei?'Spätestens dann: Das Einvernehmen der Gemeinde gilt nach zwei Monaten als erteilt.':'Spätestens nach einem Monat.'+s(STELLUNG[land]?.mehr),z:zwei?[EINVERNEHMEN]:[STELLUNG[land]||e.z]},{tag:werktag(nach(start,ze),land),wert:'Letzter Tag der Entscheidung',satz:um+' danach.'+(zf.zugleich?' Dann gilt die Genehmigung als erteilt, auch ohne Bescheid.':''),z:zf.zugleich?[e.z,f.z]:[e.z]});
        if(zf.vor)out.push({tag:werktag(nach(nach(x.tag,zf.vor),zf),land),wert:'Danach gilt er als genehmigt',satz:'Drei Monate, gezählt ab drei Wochen nach dem Eingang; verlangt das Amt vorher Unterlagen, ab deren Eingang. Auch ohne Bescheid.',z:[f.z]});
        else if(zf.monate)out.push({tag:werktag(nach(start,zf),land),wert:'Danach gilt er als genehmigt',satz:'Drei Monate nach den Stellungnahmen, auch ohne Bescheid; nicht, solange die Gemeinde ihr Einvernehmen versagt.',z:[f.z]})}
      else out.push({tag:werktag(nach(x.tag,ze),land),wert:'Letzter Tag der Entscheidung',satz:'Danach gilt der Antrag als genehmigt'+(zf.ausser?', '+zf.ausser:'')+(ze.einvernehmen?'. Länger dauern darf es nur im Einvernehmen mit der Bauherrschaft.':'. Aus wichtigem Grund darf das Amt die Frist um bis zu '+(ze.mehr===1?'einen Monat':'zwei Monate')+' verlängern.'),z:[e.z,f.z]});
      return out}},
  {id:'freistellung',name:'Ohne Baugenehmigung',thema:'verfahren',felder:[['tag','Vollständig vorgelegt am','tag']],regel:w=>w('beginn')&&'Baubeginn nach '+w('beginn').z.satz,
    rechne(x,w,lage){const c=w('beginn'),z=c?.zahlen;return !z||!x.tag||!(z.monate||z.wochen)?[]:[{tag:plus(nach(z.vor?nach(x.tag,z.vor):x.tag,z),1),wert:'Baubeginn '+(z.vor?'spätestens ':'')+'möglich',satz:'Nach '+c.z.satz+'.',z:[c.z]}]}},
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
return Object.freeze({hebel,ortVon,gemeindeAus,erdbeben,grosseGemeinde,eineWohnung,hoeheText,PLAN_TEXT,vomProjekt,GEMEINSAM,herkunft,SACHE,zurSache,inKuerze,zaehlt,inWorten,hatThema,angabenRoh,strengstes,ausStudie,ausProjekt,anzahl,saetze,NUTZUNG,MENGE,GEBIETE,PLAN,FELDER,LAENDER,GRUPPEN:W.GRUPPEN,MESSEN,FRISTEN,FEST,angaben,alsText,ausText,ausWorten,fragtAllgemein,meintHaus,eigeneThemen,genug,zahl,zellen,alleZellen,gebraucht,buch,klasse,klassenText,sonderbau,verfahren,pruefen,bald,messen,regelVon,fristen,vergleich,spielflaeche,feiertage,werktag,plusMonate,zitat});
});
