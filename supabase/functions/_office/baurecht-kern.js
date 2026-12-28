/* TBA Office · Das Baurecht eines Hauses, zusammengefasst (26.12.2026, Claude, auf Wunsch von Edgar Martínez: «que el mismo Office las lea y, sabiendo de lo
   que trata el proyecto, que diga lo que es necesario saber»). Niemand soll in einem Projekt Themen aufschlagen und Gesetze lesen: Das Office ordnet jede Regel,
   die für das Haus gelten kann, genau einmal ein (_office/baurecht-regeln.mjs und baurecht-pruefen.mjs, Ergebnis in office_baurecht). Hier steht, was Seite
   und Server gemeinsam brauchen: die Pakete, in denen gelesen wird, und wie aus ihren Ergebnissen eine Antwort wird, die man an einem Bildschirm liest.
     ansicht()   was jetzt zu klären ist, was einzuhalten ist, was später kommt, was das Haus nicht betrifft; dazu die Fragen, dieselbe nur einmal
     regelVon()  zu einer Regel ihre Fundstelle und ihr Beleg, für den Wortlaut
   Rein, ohne DOM und Netz (Browser: window.TBA_BAURECHT, Node: module.exports). */
(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory(require('./vorschriften-kern.js'));else root.TBA_BAURECHT=factory(root.TBA_VORSCHRIFTEN)})(typeof globalThis!=='undefined'?globalThis:this,function(K){
'use strict';
// Liest das Office genauer als zuvor, steigt die Nummer: Dann geht es jedes Haus noch einmal durch.
const VERSION='baurecht-4';
const s=v=>v===null||v===undefined?'':String(v),norm=t=>s(t).toLowerCase().replace(/\s+/gu,' ').trim();

// ---------- Pakete ----------
/* In der Reihenfolge der Arbeit. Jedes Thema außer denen zu Vertrag und Vergabe gehört zu genau einem (Test). */
const PAKETE=Object.freeze([['planung','Planungsrecht','zulaessig befreiung nutzung mass vollgeschoss baufenster'],
  ['grundstueck','Grundstück und Nachbarn','abstand zufahrt gruen stellplatz garage nachbar'],
  ['umgebung','Denkmal, Natur, Wasser und Bestand','denkmal natur hochwasser umbau ortsrecht'],
  ['rettung','Einordnung und Rettungswege','gebaeudeklasse sonderbau rettungsweg treppenraum flur'],
  ['bauteile','Bauteile und Brandschutz','tragwerk aussenwand holzbau trennwand dach'],
  ['treppen','Treppen, Aufzug, Barrierefreiheit','treppe umwehrung aufzug barrierefrei'],
  ['raeume','Räume, Schall und Energie','aufenthalt wohnung wohnflaeche arbeitsstaette schall energie'],
  ['technik','Haustechnik','leitungen lueftung feuerstaette muell technikpruefung solar laden'],
  ['nutzung','Besondere Nutzung','versammlung beherbergung verkauf schule hochhaus industrie'],
  ['verfahren','Genehmigung und Nachweise','verfahren verfahrensfrei bauvorlagen nachweise entwurfsverfasser abweichung nachbarn fristen'],
  ['baustelle','Baustelle und Fertigstellung','baubeginn baustelle fertig']].map(([id,name,themen])=>Object.freeze({id,name,themen:Object.freeze(themen.split(' '))})));
const PAKET_ZU=new Map(PAKETE.flatMap(p=>p.themen.map(t=>[t,p.id]))),stamm=id=>s(id).split('-')[0];
const WER=Object.freeze({buero:'Büro',brandschutz:'Brandschutzplanung',tragwerk:'Tragwerksplanung',bauphysik:'Bauphysik',haustechnik:'Haustechnik',freianlagen:'Freianlagenplanung',vermessung:'Vermessung',bauherr:'Bauherrschaft',gemeinde:'Gemeinde',amt:'Bauaufsichtsbehörde'});
const PHASEN=Object.freeze(['LPH2','LPH3','LPH4','LPH5','LPH8']),STAENDE=Object.freeze(['eingehalten','widerspricht','offen','beachten']),GEWICHTE=Object.freeze(['hoch','mittel','niedrig']);
// LPH 1 zählt zur LPH 2, die Vergabe zur Ausführungsplanung.
const phaseVon=p=>{const n=Number(/[1-9]/u.exec(s(p))?.[0])||0;return !n?'LPH3':n<=2?'LPH2':n===3?'LPH3':n===4?'LPH4':n<=7?'LPH5':'LPH8'};

// ---------- Die Ansicht ----------
const RANG={widerspricht:0,offen:1,beachten:2,eingehalten:3},GEW={hoch:0,mittel:1,niedrig:2},vereine=l=>[...new Set(l)];
// Derselbe Grund, in jedem Bereich etwas anders gesagt, steht einmal da.
const GRUND=[[/^(?:Das Haus|Das Gebäude|Die Villa|Es) ist ein Neubau(?!\p{L})/u,'Das Haus ist ein Neubau'],[/^Versteht sich von selbst/u,'Versteht sich von selbst'],[/^Allgemeiner? (?:Grundsatz|Grundsätze)/u,'Allgemeiner Grundsatz ohne eigene Folge für dieses Haus']],grundVon=g=>GRUND.find(([r])=>r.test(s(g)))?.[1]||s(g).replace(/[.]+$/u,'');
// Was erst noch gilt, gilt «ab» seinem Tag, nicht «seit» ihm: Gelesen wird mit dem Recht, das beim Bauantrag gilt.
const heuteHier=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'}),abDann=(t,heute)=>s(t).replace(/(?<!\p{L})([Ss])eit ((?:dem )?)(\d{1,2})\.(\d{1,2})\.(20\d\d)/gu,(alles,g,dem,t1,m1,j)=>j+'-'+m1.padStart(2,'0')+'-'+t1.padStart(2,'0')>heute?(g==='S'?'Ab ':'ab ')+dem+t1+'.'+m1+'.'+j:alles);
/** pakete: [{paket, ergebnis}] aus der Datenbank; gesamt: das Ergebnis der Zeile «gesamt» (was der letzte Blick über alle Pakete zusammengefasst hat; fehlt es
    oder passt es nicht mehr ganz, ordnet diese Funktion selbst); entscheide: Map Regel → {stand,bei}; vorab: [{grund,refs}], was vor dem Lesen feststand
    → {satz, jetzt, fragen, gruppen:[{id,name,punkte}], spaeter:[{phase,punkte}], bedingt, erledigt, nicht:[{grund,refs}], zahlen} */
function ansicht({pakete=[],gesamt=null,entscheide=new Map(),phase='LPH3',vorab=[],anzahl=0,heute=heuteHier()}){
  const tt=t=>abDann(t,heute),hier=PHASEN.indexOf(phaseVon(phase)),reihe=new Map(PAKETE.map((p,i)=>[p.id,i])),nicht=new Map(),dazu=(grund,refs)=>{const g=grundVon(grund);nicht.set(g,[...(nicht.get(g)||[]),...refs])};
  let alle=pakete.flatMap(p=>(p.ergebnis?.punkte||[]).map(x=>({...x,t:tt(x.t),h:tt(x.h),...(x.w?{w:tt(x.w)}:{}),paket:stamm(p.paket),belege:(x.b||[]).map(y=>({z:y.z,q:p.ergebnis.stellen?.[y.s]||null}))})));
  // Was der letzte Blick zusammengefasst hat: dieselbe Sache aus mehreren Bereichen einmal, das Wichtigste zuerst; was sich von selbst ergibt, ist nicht mehr offen.
  const da=new Map(alle.map(x=>[x.r[0],x]));for(const k of gesamt?.einfach||[]){const x=da.get(k);if(x?.st==='offen'){x.st='beachten';delete x.sch}}
  (gesamt?.klaeren||[]).forEach((e,i)=>{const l=(e.p||[]).map(k=>da.get(k)).filter(x=>x&&alle.includes(x)),aus=e.e?['rechnung/'+e.e]:[];if(!l.length&&!aus.length)return;
    // Nur aus der Rechnung: Das Projekt geht von etwas aus, dem sie entgegensteht. Der Schlüssel «rechnung/…» hält fest, was jemand dazu entscheidet.
    if(!l.length){alle.push({r:aus,e:e.e,t:tt(e.t),h:tt(e.h),...(e.sch?{sch:e.sch}:{}),wer:e.wer||'buero',st:e.st||'offen',ph:'LPH3',g:'hoch',vorn:i,paket:'rettung',belege:[]});return}
    const x={...l[0],r:vereine([...l.flatMap(y=>y.r),...aus]),...(e.e?{e:e.e}:{}),t:tt(e.t),h:tt(e.h),...(e.sch?{sch:e.sch}:{}),wer:e.wer||l[0].wer,st:e.st||(l.some(y=>y.st==='widerspricht')?'widerspricht':'offen'),ph:PHASEN[Math.min(...l.map(y=>PHASEN.indexOf(y.ph)))],g:'hoch',vorn:i,belege:l.flatMap(y=>y.belege).filter((y,n,a)=>a.findIndex(z=>z.z===y.z)===n).slice(0,4)};
    if(l.length>1)delete x.w;alle=alle.filter(y=>!l.includes(y));alle.push(x)});
  // Entschieden ist ein Punkt, wenn es alle seine Regeln sind. Zeigen die Unterlagen danach das Gegenteil, ist er wieder offen.
  const fest=r=>{const e=entscheide.get(r);return ['erledigt','nicht'].includes(e?.stand)?e:null},wie=x=>{const l=x.r.map(fest);if(!l.length||!l.every(Boolean))return '';if(l.every(e=>e.stand==='nicht'))return 'nicht';return x.st==='widerspricht'&&l.some(e=>e.stand==='erledigt'&&e.bei!=='widerspricht')?'':'erledigt'};
  const bed=pakete.flatMap(p=>(p.ergebnis?.bedingt||[]).map(x=>({r:x.r,t:tt(x.w),h:tt(x.d),st:'beachten',ph:'LPH3',g:'niedrig',wer:'buero',paket:stamm(p.paket),belege:[]}))),offen=[],erledigt=[],bedingt=[];
  for(const x of alle){const e=wie(x);if(e)erledigt.push({...x,entschieden:e});else offen.push(x)}for(const x of bed){const e=wie(x);if(e)erledigt.push({...x,entschieden:e});else bedingt.push(x)}
  const dran=x=>PHASEN.indexOf(x.ph)<=hier,klaeren=x=>x.vorn!==undefined||['widerspricht','offen'].includes(x.st)&&(dran(x)||x.g==='hoch'),ordne=(a,b)=>RANG[a.st]-RANG[b.st]||GEW[a.g]-GEW[b.g],platz=x=>x.vorn===undefined?99:x.vorn;
  const jetzt=offen.filter(klaeren).sort((a,b)=>platz(a)-platz(b)||GEW[a.g]-GEW[b.g]||RANG[a.st]-RANG[b.st]),rest=offen.filter(x=>!klaeren(x)),nach=l=>PAKETE.map(p=>({id:p.id,name:p.name,punkte:l.filter(x=>x.paket===p.id).sort(ordne)})).filter(g=>g.punkte.length);
  for(const p of pakete)for(const x of p.ergebnis?.nicht||[])dazu(x.g,x.r);for(const x of vorab)dazu(x.grund,x.refs);
  // Dieselbe Angabe wird einmal gefragt, auch wenn mehrere Bereiche daran hängen; die mit den meisten Regeln zuerst. Hat der letzte Blick sie geordnet, gilt seine Folge.
  const roh=pakete.flatMap(p=>(p.ergebnis?.fraglich||[]).filter(x=>!x.r.every(fest)).map(x=>({...x,paket:stamm(p.paket)}))),fk=new Map(roh.map(x=>[x.r[0],x])),fragen=new Map(),weg=new Set();
  const frage=(x,wv,vorn)=>{const k=x.a!=='andere'?x.a:norm(x.f),y=fragen.get(k);if(y){y.r=vereine([...y.r,...x.r]);for(const w of wv)if(!y.wv.includes(w))y.wv.push(w)}else fragen.set(k,{...x,k,r:[...x.r],wv:[...wv],vorn})};
  (gesamt?.fragen||[]).forEach((e,i)=>{const l=(e.q||[]).map(k=>fk.get(k)).filter(x=>x&&!weg.has(x));if(!l.length)return;for(const x of l)weg.add(x);frage({...l[0],...e,r:vereine(l.flatMap(x=>x.r)),...(l.some(x=>x.ges)?{ges:1}:{})},e.wv?[e.wv]:[],i)});
  for(const k of gesamt?.neben||[]){const x=fk.get(k);if(x&&!weg.has(x)){weg.add(x);bedingt.push({r:x.r,t:x.f,h:x.wv?'Davon hängt ab: '+x.wv.replace(/[.]?$/u,'.'):'',st:'beachten',ph:'LPH3',g:'niedrig',wer:'buero',paket:x.paket,belege:[]})}}
  for(const x of roh)if(!weg.has(x))frage(x,x.wv?[x.wv]:[],99);
  const zaehle=l=>l.reduce((n,x)=>n+x.r.filter(r=>!r.startsWith('rechnung/')).length,0),gilt=zaehle(alle)+pakete.reduce((n,p)=>n+zaehle(p.ergebnis?.gerechnet||[]),0),fraglich=zaehle([...fragen.values()]),anBedingung=zaehle(bedingt)+zaehle(erledigt.filter(x=>bed.some(y=>y.r===x.r))),betrifftNicht=[...nicht.values()].reduce((n,l)=>n+l.length,0);
  return {satz:tt(gesamt?.satz),jetzt,fragen:[...fragen.values()].sort((a,b)=>a.vorn-b.vorn||b.r.length-a.r.length||reihe.get(a.paket)-reihe.get(b.paket)),gruppen:nach(rest.filter(dran)),spaeter:PHASEN.slice(hier+1).map(ph=>({phase:ph,punkte:rest.filter(x=>x.ph===ph).sort(ordne)})).filter(x=>x.punkte.length),
    bedingt:bedingt.sort((a,b)=>reihe.get(a.paket)-reihe.get(b.paket)),erledigt,nicht:[...nicht].map(([grund,refs])=>({grund,refs})).sort((a,b)=>b.refs.length-a.refs.length),zahlen:{alle:Math.max(anzahl,gilt+fraglich+anBedingung+betrifftNicht),gilt,fraglich,bedingt:anBedingung,nicht:betrifftNicht}};
}
/* Zu einer Regel ihre Fundstelle und Anker, für den Wortlaut auf der Seite. ref: 'treppe/by-baybo:32/6' */
function regelVon(ref,land){
  const m=/^([a-z]+)\/([a-z]+-[a-z0-9]+):([a-z0-9-]+)\/([0-9a-z.]*)(?:\/(\d+))?$/u.exec(s(ref));if(!m)return null;const [,thema,v,x,a,k]=m,t=K.THEMA.get(thema);
  const l=t?[land,'BUND'].flatMap(y=>K.zeilen(t,y)).filter(z=>z.v===v&&z.s===x&&z.a===a):[],z=l[Number(k||0)];return {thema:t?thema:'',v,s:x,a,anker:z?.anker||[],satz:z?.satz||''};
}
/* Unter welchem Schlüssel ein Widerspruch in «Braucht Sie» steht (office_projekt_fragen): Wer ihn hier erledigt, hat ihn auch dort erledigt. x: ein Punkt */
const merkmal=x=>x.r.find(r=>r.startsWith('rechnung/'))||x.r[0],frageSchluessel=x=>'baurecht:w:'+merkmal(x).replace(/[^a-z0-9]+/gu,'-').slice(0,120);
return Object.freeze({merkmal,frageSchluessel,abDann,VERSION,PAKETE,PAKET_ZU,WER,PHASEN,STAENDE,GEWICHTE,phaseVon,stamm,ansicht,regelVon});
});
