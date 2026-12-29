/* TBA Office · Kostenberechnung · Datenpool (23.11.2026, Claude, Auftrag Gari).
   Rein und ohne DOM. Die Positionen aller Kostenberechnungen des Büros, laufend und archiviert, sind der Datenpool:
   jeder Einheitspreis mit Herkunft (Projekt, Zeile oder Seite, Quelle im Original, Kostenstand, Reifegrad).
   Gelernt von vergleichbaren Werkzeugen (Recherche vom 23.11.2026):
   - NOVA AVA, werk-material.online: eigene Projekte als Vergleich, Preisstand mit Datum, über den Baupreisindex fortgeschrieben;
   - BauKoDat: viele Werte zu einer Leistung zusammenfassen und Ausreißer erkennen; hier markiert, nie entfernt;
   - BCIS: Spanne und Lage statt eines einzigen Werts; bei wenigen Werten keine Quartile, nur Spanne und Median;
   - BKI: der Reifegrad zählt, eine Kostenberechnung ist keine Abrechnung.
   Darüber hinaus: derselbe Wert in mehreren Kostenberechnungen gilt als übernommen und zählt einmal. Sein Kostenstand ist
   der des ältesten Vorkommens, denn dort wurde er ermittelt; fortgeschrieben wird von dort aus.
   23.11.2026, abends: Bei einem auffälligen Paar wird die Zeile markiert, die im Original nicht in der Summe steht
   (an den vier Archiv-Ständen 8 von 9 Fällen); vorher entschied die Reihenfolge der Liste. Gleiche Zeilen einer
   Kostenberechnung zählen dabei als ein Wert, damit ein Paar nicht zweimal erscheint.
   24.11.2026: normiere sagt, wenn der Index des Ziels noch nicht veröffentlicht ist (vorlaeufig = letztes Quartal der Reihe).
   30.11.2026: Archiv und laufende Kostenberechnung desselben Projekts: jede unveränderte Position zählt einmal. Im Datenpool
   einer Kostenberechnung zählt das eigene Projekt nicht mit, auch nicht sein Stand im Kostenarchiv.
   23.12.2026: Auch die Angebote der Vergaben gehören dazu (vergabe-preise.js): ein Eintrag je Position, mit vergabe = Kennung der Vergabe.
   Steht ein Wert in einer Kostenberechnung und in einer Vergabe, gilt der Stand der Vergabe: Dort hat ihn der Markt bestätigt.
   29.12.2026: anteile: wie sich Kostengruppen in den eigenen Projekten zueinander verhalten, zum Aufteilen einer Pauschale oder eines Werts der 2. Ebene. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.TBA_KOSTEN_POOL=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
'use strict';

const REIFEGRAD=Object.freeze({schaetzung:'Kostenschätzung',berechnung:'Kostenberechnung',fortschreibung:'Kostenfortschreibung',
  anschlag:'Kostenanschlag',feststellung:'Kostenfeststellung',laufend:'laufende Kostenberechnung',vergabe:'Vergabe'});
// Herkunft eines Preises im Original; «geschätzt» und «ohne Angabe» unterscheiden sich nur im Archiv (Kommentar ja oder nein).
const HERKUNFT=Object.freeze({angebot:'Angebot',bki:'BKI',fachplanung:'Fachplanung',eigen:'anderes Projekt',abgerechnet:'abgerechnet',
  geschaetzt:'geschätzt',ohne:'ohne Angabe',annahme:'Annahme',heinze:'Heinze',internet:'Internet',ki:'Annahme KI'});
// Dieselbe Leistung steht je nach Bauteil in der einen oder der anderen Kostengruppe.
const VERWANDT=Object.freeze({'324':['353'],'353':['324'],'336':['345'],'345':['336'],'354':['364'],'364':['354'],
  '331':['341'],'341':['331'],'332':['342'],'342':['332'],'351':['361'],'361':['351'],'335':['336'],'363':['353']});
const FUELL=new Set(['und','mit','inkl','ink','der','die','das','den','dem','des','für','von','auf','aus','bis','zur','zum','als',
  'ohne','oder','bei','nach','pos','stk','teilw','ggf','bzw','ca']);

// ---------- Text ----------
function normText(t){return String(t||'').toLowerCase().replace(/ß/g,'ss').replace(/[^a-z0-9äöü]+/g,' ').trim()}
function trigramme(t){const s=' '+normText(t)+' ',g=new Set();for(let i=0;i+3<=s.length;i++)g.add(s.slice(i,i+3));return g}
function woerter(t){return normText(t).split(' ').filter(w=>w.length>=3&&!FUELL.has(w)&&!/^\d+$/.test(w))}
function dice(a,b){if(!a.size||!b.size)return 0;let n=0;for(const x of a)if(b.has(x))n++;return 2*n/(a.size+b.size)}
function enthalten(a,b){if(!a.size||!b.size)return 0;let n=0;for(const x of a)if(b.has(x))n++;return n/a.size}
// Frage einmal vorbereiten, dann gegen viele Einträge messen.
function frage(text){const w=woerter(text);return {text:normText(text),tri:trigramme(text),woerter:w,kurz:w.length<=2}}
// 0 … 1. Kurze Suchwörter (die jemand tippt) dürfen in einem langen Text stecken; lange Bezeichnungen müssen ähnlich sein.
// Die Bezeichnung zählt voll; Element und Kommentar (etwa «Abwasserleitungen» unter «Abwasseranlagen») nur zum Teil.
function aehnlich(f,e){
  if(!f.tri.size)return 0;
  const anteil=t=>f.woerter.length?f.woerter.filter(x=>t.includes(x)).length/f.woerter.length:0;
  const d=dice(f.tri,e.triTitel),wt=anteil(e.titelText),wa=anteil(e.text);
  const k=f.kurz?0.9*enthalten(f.tri,e.triTitel):0;
  return Math.max(d,f.kurz?wt:0.9*wt,0.6*wa,k);
}
// Ein gemeinsames Wort (auch als Teil eines zusammengesetzten: «Fliesen» in «Wandfliesen»).
function gemeinsamesWort(a,b){return a.woerterTitel.some(x=>x.length>=4&&b.woerterTitel.some(y=>y.includes(x)||x.includes(y)&&y.length>=4))}
function gleicheLeistung(a,b,schwelle){return dice(a.triTitel,b.triTitel)>=schwelle&&gemeinsamesWort(a,b)}
function kgNah(a,b){const x=a.kg.slice(0,2),y=b.kg.slice(0,2);return x===y||(VERWANDT[a.kg]||[]).some(k=>k.slice(0,2)===y)}

// ---------- Zahlen ----------
const MIKRO=1000000n;
function centText(c){const x=BigInt(c),neg=x<0n,a=neg?-x:x;return (neg?'-':'')+(a/100n)+'.'+String(a%100n).padStart(2,'0')}
function wertText(c,R){return R.dezimal(centText(c))}
function euroText(c){const x=BigInt(c),neg=x<0n,a=neg?-x:x;return (neg?'−':'')+String(a/100n).replace(/\B(?=(\d{3})+(?!\d))/g,'.')+','+String(a%100n).padStart(2,'0')+' €'}
function medianCent(werte){
  const s=[...werte].sort((a,b)=>(a<b?-1:a>b?1:0));if(!s.length)return null;
  const m=Math.floor(s.length/2);return s.length%2?s[m]:(s[m-1]+s[m])/2n;
}
// Einen Wert vom Kostenstand «von» auf den der Ziel-Kostenberechnung bringen, mit deren Baupreisindex (Rechenkern, gleiche Rundung).
function normiere(cent,von,ziel,R){
  if(!ziel||!ziel.kostenstand||!von||von===ziel.kostenstand)return {cent:BigInt(cent),faktor:null,fehlt:false,gleich:true};
  const k=R.kennwertKette({art:'eigen',wert:wertText(cent,R),kostenstand:von},ziel);
  const schritt=(k.schritte||[]).find(s=>s.art==='index');
  if(!schritt||k.nettoCent===null)return {cent:BigInt(cent),faktor:null,fehlt:true,gleich:false};
  return {cent:k.nettoCent,faktor:Number(R.textAusMikro(schritt.faktor,4)),fehlt:false,gleich:false,vorlaeufig:schritt.vorlaeufig||null};
}

// ---------- Einträge ----------
function herkunftVon(p,archiv){
  const art=p?.kennwert?.art||'';
  if(p?.archivAbgerechnet)return 'abgerechnet';
  if(art==='annahme')return archiv?(String(p.archivKommentar??'').trim()?'geschaetzt':'ohne'):'annahme';
  return HERKUNFT[art]?art:'ohne';
}
function quelleKurz(p,archiv){
  if(p?.archivZeile)return 'Zeile '+p.archivZeile;
  if(p?.archivSeite)return 'PDF S. '+p.archivSeite;
  return archiv?'':'laufend';
}
// Steht ein Projekt im Kostenarchiv und zugleich als laufende Kostenberechnung im Office (30.11.2026: die laufende wurde
// aus dem Archiv übernommen und wird dort weitergeführt), zählt jede unveränderte Position einmal: die Fassung des Archivs,
// sie trägt Dokument, Stand und Reifegrad. Verglichen wird der Wert der Quelle, nicht der fortgeschriebene: rückt der
// Kostenstand der laufenden vor, bleibt es derselbe Wert. Ändert das Team Preis oder Bezeichnung, ist es ein eigener Wert
// und bleibt. Gleiche Werte innerhalb einer Kostenberechnung und zwischen archivierten Ständen bleiben, wie sie waren.
const schluesselImProjekt=e=>[e.nr,e.kg,e.titel,e.einheit,e.quellwert].join('|');
function ohneDoppelte(out){
  const imArchiv=new Set(out.filter(e=>e.archiv&&e.nr).map(schluesselImProjekt));
  if(!imArchiv.size)return out;
  return out.filter(e=>e.archiv||!e.nr||!imArchiv.has(schluesselImProjekt(e)));
}
// Im Datenpool einer Kostenberechnung zählen die anderen Projekte. Dasselbe Projekt, auch mit einem Stand im Kostenarchiv,
// ist kein Vergleich: es bestätigte nur den eigenen Wert (30.11.2026). Ohne Projektnummer fällt nur die eigene weg.
function andereProjekte(instanzen,doc){
  const id=doc?.id,nr=String(doc?.project_number??'').trim();
  return (instanzen||[]).filter(i=>i&&i.id!==id&&!(nr&&String(i.project_number??'').trim()===nr));
}
// Ein Eintrag mit dem, was die Suche braucht; bez ist die Bezeichnung, die die Leistung beschreibt.
function eintrag(x){
  return {...x,text:normText([x.titel,x.element,x.kommentar].filter(Boolean).join(' ')),titelText:normText(x.bez),triTitel:trigramme(x.bez),woerterTitel:woerter(x.bez)};
}
// Alle Einheitspreise (Menge × EP) mit gültiger Einheit; Pauschalen und Beträge ohne Einheit sind keine Kennwerte.
function eintraege(instanzen,R){
  const out=[];
  for(const i of instanzen||[]){
    const st=i?.state;if(!st||st.schema!==R.SCHEMA)continue;
    const archiv=!!i.is_archived,a=st.archiv||{};
    const elemente=new Map((st.elemente||[]).map(e=>[e.id,e]));
    for(const p of st.positionen||[]){
      if(p?.modus==='betrag'||!R.EINHEITEN.includes(p?.einheit))continue;
      const kw=p.kennwert||{};
      let kette;try{kette=R.kennwertKette(kw,st)}catch{continue}
      if(kette.nettoCent===null||kette.nettoCent<=0n)continue;
      const indexiert=(kette.schritte||[]).some(s=>s.art==='index');
      const element=elemente.get(p.element)?.titel||'';
      const kommentar=String(p.archivKommentar??(archiv?'':p.notiz)??'');
      // Steht nur der Titel der Kostengruppe da (Vorlagezeile), beschreibt der Kommentar die Leistung.
      const titel=String(p.titel||'').trim(),kt=R.katalogTitel(st,p.kg);
      const generisch=!titel||(kt&&(normText(titel).startsWith(normText(kt))||dice(trigramme(titel),trigramme(kt))>=0.7));
      const bez=generisch&&kommentar.trim()?kommentar:(titel||element);
      out.push(eintrag({instanz:i.id,position:p.id,nr:String(i.project_number||''),projekt:String(i.project_name||''),archiv,
        kg:String(p.kg||''),titel,element,kommentar,einheit:p.einheit,epCent:kette.nettoCent,menge:R.dezimal(p.menge),
        kostenstand:indexiert?String(st.kostenstand||''):String(kw.kostenstand||st.kostenstand||''),
        herkunft:herkunftVon(p,archiv),quelle:quelleKurz(p,archiv),fundstelle:String(kw.fundstelle||''),
        quellwert:[kw.art||'',String(kw.wert??'').trim(),String(kw.kostenstand||'').trim()].join('~'),
        nichtInSumme:p.status==='entfaellt',abgerechnet:!!p.archivAbgerechnet,
        reifegrad:p.archivAbgerechnet?'feststellung':(a.reifegrad||(archiv?'berechnung':'laufend')),
        dokument:String(a.dokumentKurz||''),stand:String(a.stand||''),massnahme:String(a.massnahme||''),gebaeude:String(a.gebaeude||''),
        bez}));
    }
  }
  return ohneDoppelte(out);
}

// ---------- Suche ----------
// opt: {text, kg, verwandt, alleKg, einheit, andereEinheiten, nurAngebote, nurNeubau, ohneInstanz}
function suche(liste,opt={}){
  const f=frage(opt.text||'');
  const kgs=opt.alleKg||!opt.kg?null:new Set([opt.kg,...(opt.verwandt?VERWANDT[opt.kg]||[]:[])]);
  const out=[];
  for(const e of liste){
    if(opt.ohneInstanz&&e.instanz===opt.ohneInstanz)continue;
    if(kgs&&!kgs.has(e.kg))continue;
    if(opt.nurAngebote&&e.herkunft!=='angebot')continue;
    if(opt.nurNeubau&&e.massnahme==='Bestand')continue;
    const passt=!opt.einheit||e.einheit===opt.einheit;
    if(!passt&&!opt.andereEinheiten)continue;
    const s=f.tri.size?aehnlich(f,e):0.5;
    if(f.tri.size&&s<0.34)continue;
    out.push({e,score:s+(opt.kg&&e.kg===opt.kg?0.1:0),passt});
  }
  return out.sort((a,b)=>b.score-a.score||(b.e.kostenstand>a.e.kostenstand?1:-1));
}
// Gleicher Wert in gleicher Einheit ist ein Ansatz; in mehreren Kostenberechnungen gilt er als übernommen.
function gruppiere(treffer){
  const map=new Map();
  for(const t of treffer){
    const key=t.e.einheit+'|'+t.e.epCent;
    if(!map.has(key))map.set(key,{key,epCent:t.e.epCent,einheit:t.e.einheit,vorkommen:[],score:0,passt:t.passt});
    const g=map.get(key);g.vorkommen.push(t.e);g.score=Math.max(g.score,t.score);
  }
  const gruppen=[...map.values()];
  for(const g of gruppen){
    g.vorkommen.sort((a,b)=>(a.kostenstand<b.kostenstand?-1:a.kostenstand>b.kostenstand?1:0)||(a.stand<b.stand?-1:1));
    // Ein Angebot bestätigt den Wert zu seinem Datum; sonst gilt das älteste Vorkommen.
    g.ursprung=g.vorkommen.filter(e=>e.vergabe).pop()||g.vorkommen[0];
    g.projekte=[...new Set(g.vorkommen.map(e=>e.instanz))].map(id=>g.vorkommen.find(e=>e.instanz===id));
    g.vergaben=g.projekte.filter(e=>e.vergabe).length;g.kostenberechnungen=g.projekte.length-g.vergaben;
    g.kopie=g.kostenberechnungen>1;
    g.nichtInSumme=g.vorkommen.every(e=>e.nichtInSumme);
    g.abgerechnet=g.vorkommen.some(e=>e.abgerechnet);
    g.bestand=g.vorkommen.every(e=>e.massnahme==='Bestand');
  }
  return gruppen.sort((a,b)=>b.score-a.score||Number(b.vergaben>0)-Number(a.vergaben>0)||Number(b.kopie)-Number(a.kopie)||(a.epCent<b.epCent?-1:1));
}
// Spanne und Median über die unabhängigen Werte (je Gruppe einer), fortgeschrieben, wenn der Index für alle da ist.
function statistik(gruppen,ziel,R){
  const nutzbar=gruppen.filter(g=>g.passt!==false);
  const norm=nutzbar.map(g=>({g,n:normiere(g.epCent,g.ursprung.kostenstand,ziel,R)}));
  // stand: «gleich» (alle schon auf dem Kostenstand), «fortgeschrieben» (Index für alle da), sonst «ohneIndex» (Werte wie eingetragen)
  const fehlt=norm.some(x=>x.n.fehlt),stand=fehlt?'ohneIndex':norm.some(x=>!x.n.gleich)?'fortgeschrieben':'gleich';
  const werte=norm.map(x=>fehlt?x.g.epCent:x.n.cent);
  const n=werte.length,median=medianCent(werte);
  const auffaellig=new Set();
  if(n>=3&&median>0n)for(const [i,x] of norm.entries()){const v=werte[i];if(v*10n>=median*25n||v*25n<=median*10n)auffaellig.add(x.g.key)}
  const quellen=ja=>new Set(nutzbar.flatMap(g=>g.vorkommen.filter(e=>!!e.vergabe===ja).map(e=>e.instanz))).size,kostenberechnungen=quellen(false),vergaben=quellen(true);
  return {n,minCent:n?werte.reduce((a,b)=>a<b?a:b):null,maxCent:n?werte.reduce((a,b)=>a>b?a:b):null,medianCent:median,
    stand,auffaellig,projekte:kostenberechnungen+vergaben,kostenberechnungen,vergaben};
}
// «3 Kostenberechnungen und 1 Vergabe» (im Dativ: «aus 1 Vergabe», «in 2 Vergaben»).
function quellenText({kostenberechnungen=0,vergaben=0}={}){
  const k=kostenberechnungen+(kostenberechnungen===1?' Kostenberechnung':' Kostenberechnungen'),v=vergaben+(vergaben===1?' Vergabe':' Vergaben');
  return !vergaben?k:!kostenberechnungen?v:k+' und '+v;
}
// Kennwert «Eigenes Projekt» aus einer Gruppe: Wert, Fundstelle mit Zeile und Stand, Kostenstand des Ursprungs.
function uebernahme(g,R){
  const u=g.ursprung;
  // Aus einer Vergabe: Projekt, Vergabeeinheit und Position, wie viele Angebote und ihre Spanne; nie der Name einer Firma.
  if(u.vergabe)return {art:'eigen',wert:wertText(g.epCent,R),fundstelle:('Vergabe '+[u.nr,u.projekt].filter(Boolean).join(' ')+', '+u.quelle+' · '+u.detail).slice(0,240),
    kostenstand:u.kostenstand,pool:{instanz:u.instanz,position:u.position}};
  // Andere Projekte, jedes einmal; ein zweiter Stand desselben Projekts ist kein «auch in».
  const andere=[...new Set(g.projekte.filter(e=>e.instanz!==u.instanz).map(e=>e.nr))].filter(nr=>nr&&nr!==u.nr);
  const dort=u.herkunft&&!['ohne','geschaetzt','annahme'].includes(u.herkunft)?' · dort: '+HERKUNFT[u.herkunft]:'';
  const fund=('Kostenberechnung '+[u.nr,u.projekt].filter(Boolean).join(' ')+(u.quelle&&u.quelle!=='laufend'?', '+u.quelle:'')+
    (u.dokument?' ('+u.dokument+')':'')+(andere.length?' · gleicher Wert auch in '+andere.join(', '):'')+dort).slice(0,240);
  return {art:'eigen',wert:wertText(g.epCent,R),fundstelle:fund,kostenstand:u.kostenstand,pool:{instanz:u.instanz,position:u.position}};
}

// ---------- Anteile ----------
/* Wie sich diese Kostengruppen in den eigenen Kostenberechnungen verteilen: je Projekt eine, die laufende vor dem jüngsten Stand im Archiv. Es zählt, wer in
   mindestens zwei von ihnen einen Betrag hat, ohne Pauschale darüber (sie verdeckte, was dazugehört).
   → [{instanz, name, stand, offen, summeCent, teile:[{kg, cent, prozent}]}] */
function anteile(instanzen,kgs,R){
  const gefragt=[...new Set((kgs||[]).map(String))],darueber=new Set(gefragt.flatMap(kg=>R.kette(kg).filter(x=>x!==kg))),je=new Map();
  for(const i of instanzen||[]){
    const st=i?.state;if(!st||st.schema!==R.SCHEMA)continue;let e;try{e=R.berechne(st)}catch{continue}
    if([...darueber].some(kg=>(e.knoten.get(kg)?.direkt||0)>0))continue;
    const teile=gefragt.map(kg=>({kg,cent:e.knoten.get(kg)?.bekanntCent||0n})).filter(x=>x.cent>0n);if(teile.length<2)continue;
    const summe=teile.reduce((s,x)=>s+x.cent,0n),a=st.archiv||{},nr=String(i.project_number||'').trim(),stand=String(a.stand||''),neu=!i.is_archived,k=nr||i.id,da=je.get(k);
    if(da&&(da.neu||!neu&&da.tag>=stand))continue;
    je.set(k,{neu,tag:stand,instanz:i.id,name:[nr,String(i.project_name||'')].filter(Boolean).join(' '),stand:neu?'laufende Kostenberechnung':String(a.dokumentKurz||a.dokument||stand||'Kostenarchiv'),
      offen:gefragt.some(kg=>(e.knoten.get(kg)?.offen||0)>0),summeCent:summe,teile:teile.map(x=>({...x,prozent:Number(x.cent*100000n/summe)/1000}))});
  }
  return [...je.values()].sort((a,b)=>b.teile.length-a.teile.length||Number(b.neu)-Number(a.neu)||(a.tag<b.tag?1:-1)).map(({neu,tag,...x})=>x);
}
// Das Mittel über die Projekte; jedes zählt gleich viel. Erst ab zwei.
function anteileMittel(liste,kgs){
  if(!liste||liste.length<2)return null;
  const teile=[...new Set((kgs||[]).map(String))].map(kg=>({kg,prozent:liste.reduce((s,x)=>s+(x.teile.find(t=>t.kg===kg)?.prozent||0),0)/liste.length})).filter(x=>x.prozent>=0.05);
  return teile.length<2?null:{instanz:'',name:'Mittel aus '+liste.length+' Kostenberechnungen',stand:'',offen:liste.some(x=>x.offen),teile};
}

// ---------- Kostenarchiv ----------
function archivZeilen(instanzen,R){
  const out=[];
  for(const i of instanzen||[]){
    const st=i?.state;if(!st||st.schema!==R.SCHEMA)continue;
    let e=null;try{e=R.berechne(st)}catch{}
    const kg300=e?.knoten.get('300')?.bekanntCent??null;
    const bgf=R.dezimal(st.bezug?.BGF);
    const jeBgf=kg300!==null&&bgf&&R.mikro(bgf)>0n?R.teile(kg300*MIKRO,R.mikro(bgf)):null;
    const herkunft={};
    for(const p of st.positionen||[]){const h=herkunftVon(p,true);herkunft[h]=(herkunft[h]||0)+1}
    const a=st.archiv||{};
    out.push({id:i.id,nr:String(i.project_number||''),name:String(i.project_name||''),gebaeude:String(a.gebaeude||''),bauweise:String(a.bauweise||''),
      massnahme:String(a.massnahme||''),ort:String(a.ort||''),stand:String(a.stand||''),dokument:String(a.dokumentKurz||a.dokument||''),
      reifegrad:String(a.reifegrad||'berechnung'),quelle:String(a.quelle||''),kostenstand:String(st.kostenstand||''),
      kg300Cent:kg300,jeBgfCent:jeBgf,gesamtCent:e?.gesamt.bekanntCent??null,positionen:(st.positionen||[]).length,
      inSumme:(st.positionen||[]).filter(p=>p.status!=='entfaellt').length,herkunft});
  }
  return out.sort((a,b)=>(a.stand<b.stand?1:-1));
}
// Ähnliche Einträge aus anderen Kostenberechnungen: gleiche Einheit, gleiche oder verwandte KG der 2. Ebene, ähnliche Bezeichnung.
function eimer(liste){
  const m=new Map();
  for(const e of liste){const k=e.einheit+'|'+e.kg.slice(0,2);if(!m.has(k))m.set(k,[]);m.get(k).push(e)}
  return m;
}
function nachbarn(e,m,schwelle){
  const kgs=new Set([e.kg.slice(0,2),...(VERWANDT[e.kg]||[]).map(k=>k.slice(0,2))]);
  const out=[];
  for(const k of kgs)for(const x of m.get(e.einheit+'|'+k)||[])if(x.instanz!==e.instanz&&gleicheLeistung(e,x,schwelle))out.push(x);
  return out;
}
// Übernommen statt neu ermittelt: gleicher Preis, gleiche Einheit, gleiche Leistung in mindestens zwei Kostenberechnungen.
// Zusammenhängende Gruppen (auch mehrere Zeilen derselben Kostenberechnung) zählen als ein Ansatz.
function uebernommen(liste,{schwelle=0.65}={}){
  const eimerWert=new Map();
  for(const e of liste){if(e.einheit==='psch')continue;const k=e.einheit+'|'+e.epCent;if(!eimerWert.has(k))eimerWert.set(k,[]);eimerWert.get(k).push(e)}
  const out=[];
  for(const zeilen of eimerWert.values()){
    if(new Set(zeilen.map(e=>e.instanz)).size<2)continue;
    const chef=zeilen.map((_,i)=>i),finde=i=>chef[i]===i?i:(chef[i]=finde(chef[i]));
    for(let i=0;i<zeilen.length;i++)for(let j=i+1;j<zeilen.length;j++)
      if(kgNah(zeilen[i],zeilen[j])&&gleicheLeistung(zeilen[i],zeilen[j],schwelle))chef[finde(i)]=finde(j);
    const teile=new Map();zeilen.forEach((e,i)=>{const r=finde(i);if(!teile.has(r))teile.set(r,[]);teile.get(r).push(e)});
    for(const alle of teile.values()){
      const projekte=[...new Set(alle.map(x=>x.nr))];if(projekte.length<2)continue;
      const jahre=alle.map(x=>Number(String(x.kostenstand).slice(0,4))).filter(Boolean);
      const kurz=[...alle].sort((a,b)=>a.bez.length-b.bez.length)[0];
      out.push({titel:kurz.bez,epCent:alle[0].epCent,einheit:alle[0].einheit,projekte,vorkommen:alle,
        von:jahre.length?Math.min(...jahre):null,bis:jahre.length?Math.max(...jahre):null});
    }
  }
  return out.sort((a,b)=>b.projekte.length-a.projekte.length||b.vorkommen.length-a.vorkommen.length||(b.epCent>a.epCent?1:-1));
}
// Auffällig: mindestens dreimal so hoch oder ein Drittel so hoch wie dieselbe Leistung in anderen Kostenberechnungen.
function auffaellig(liste,{schwelle=0.6,faktor=3}={}){
  const m=eimer(liste.filter(e=>e.einheit!=='psch')),out=[],gesehen=new Set();
  // Gleiche Zeilen einer Kostenberechnung (Titel und Preis) sind ein Wert.
  const schluessel=e=>e.instanz+'|'+e.titelText+'|'+e.epCent;
  for(const e of liste){
    if(e.einheit==='psch')continue;
    const n=nachbarn(e,m,schwelle).filter(x=>x.epCent!==e.epCent);
    if(!n.length)continue;
    const med=medianCent(n.map(x=>x.epCent));if(!med||med<=0n)continue;
    const f=Number(e.epCent)/Number(med);
    if(f<faktor&&f>1/faktor)continue;
    const key=schluessel(e);if(gesehen.has(key))continue;gesehen.add(key);
    const vergleich=[...new Set(n.map(x=>x.nr))];
    out.push({e,n,medianCent:med,faktor:f,vergleich,minCent:n.reduce((a,x)=>x.epCent<a?x.epCent:a,n[0].epCent),
      maxCent:n.reduce((a,x)=>x.epCent>a?x.epCent:a,n[0].epCent)});
  }
  // Wer mehr Vergleichswerte hat, ist eher der Ausreißer; bei Gleichstand die Zeile außerhalb der Summe des Originals.
  // Ein Paar (A gegen B, B gegen A) erscheint nur einmal.
  out.sort((a,b)=>b.vergleich.length-a.vergleich.length||new Set(b.n.map(y=>y.epCent)).size-new Set(a.n.map(y=>y.epCent)).size||
    (b.e.nichtInSumme?1:0)-(a.e.nichtInSumme?1:0)||Math.abs(Math.log(b.faktor))-Math.abs(Math.log(a.faktor)));
  const belegt=new Set(),fall=[];
  for(const x of out){
    if(belegt.has(schluessel(x.e))&&x.n.every(y=>belegt.has(schluessel(y))))continue;
    belegt.add(schluessel(x.e));for(const y of x.n)belegt.add(schluessel(y));
    fall.push(x);
  }
  return fall;
}

return Object.freeze({REIFEGRAD,HERKUNFT,VERWANDT,normText,trigramme,frage,aehnlich,dice,gleicheLeistung,centText,euroText,medianCent,normiere,
  herkunftVon,eintrag,eintraege,andereProjekte,anteile,anteileMittel,suche,gruppiere,statistik,quellenText,uebernahme,archivZeilen,uebernommen,auffaellig});
});
