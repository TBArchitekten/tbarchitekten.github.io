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
const VERSION='baurecht-1';
const s=v=>v===null||v===undefined?'':String(v),norm=t=>s(t).toLowerCase().replace(/\s+/gu,' ').trim();

// ---------- Pakete ----------
/* In der Reihenfolge der Arbeit. Jedes Thema außer denen zu Vertrag und Vergabe gehört zu genau einem (Test). */
const PAKETE=Object.freeze([['planung','Planungsrecht','zulaessig befreiung nutzung mass vollgeschoss baufenster'],
  ['grundstueck','Grundstück und Nachbarn','abstand zufahrt gruen stellplatz garage nachbar'],
  ['umgebung','Denkmal, Natur und Bestand','denkmal natur hochwasser umbau ortsrecht'],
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
const RANG={widerspricht:0,offen:1,beachten:2,eingehalten:3},GEW={hoch:0,mittel:1,niedrig:2};
/** pakete: [{paket, ergebnis}] aus der Datenbank; ergebnisse: P.pruefen(…).ergebnisse; entscheide: Map ref → {stand,…}; phase; vorab, anzahl aus katalog()
    → {jetzt, fragen, gruppen:[{id,name,punkte}], spaeter:[{phase,punkte}], erledigt, nicht:[{grund,refs}], zahlen} */
function ansicht({pakete=[],entscheide=new Map(),phase='LPH3',vorab=[],anzahl=0}){
  const hier=PHASEN.indexOf(phaseVon(phase)),alle=pakete.flatMap(p=>(p.ergebnis?.punkte||[]).map(x=>({...x,paket:stamm(p.paket),stellen:p.ergebnis.stellen||{}}))),nicht=new Map(),fragen=new Map();
  // Entschieden ist ein Punkt, wenn es alle seine Regeln sind. Zeigen die Unterlagen danach das Gegenteil, ist er wieder offen.
  const fest=r=>{const e=entscheide.get(r);return ['erledigt','nicht'].includes(e?.stand)?e:null},wie=x=>{const l=x.r.map(fest);if(!l.length||!l.every(Boolean))return '';if(l.every(e=>e.stand==='nicht'))return 'nicht';return x.st==='widerspricht'&&l.some(e=>e.stand==='erledigt'&&e.bei!=='widerspricht')?'':'erledigt'};
  const offen=[],erledigt=[];for(const x of alle){const e=wie(x);if(e)erledigt.push({...x,entschieden:e});else offen.push(x)}
  const dran=x=>PHASEN.indexOf(x.ph)<=hier,klaeren=x=>['widerspricht','offen'].includes(x.st)&&(dran(x)||x.g==='hoch'),ordne=(a,b)=>RANG[a.st]-RANG[b.st]||GEW[a.g]-GEW[b.g];
  const jetzt=offen.filter(klaeren).sort((a,b)=>GEW[a.g]-GEW[b.g]||RANG[a.st]-RANG[b.st]),rest=offen.filter(x=>!klaeren(x)),reihe=new Map(PAKETE.map((p,i)=>[p.id,i]));
  const nach=l=>PAKETE.map(p=>({id:p.id,name:p.name,punkte:l.filter(x=>x.paket===p.id).sort(ordne)})).filter(g=>g.punkte.length);
  for(const p of pakete)for(const x of p.ergebnis?.nicht||[]){if(!nicht.has(x.g))nicht.set(x.g,[]);nicht.get(x.g).push(...x.r)}for(const x of vorab)nicht.set(x.grund,[...(nicht.get(x.grund)||[]),...x.refs]);
  // Dieselbe Angabe wird einmal gefragt, auch wenn mehrere Pakete daran hängen; die mit den meisten Regeln zuerst.
  for(const p of pakete)for(const x of p.ergebnis?.fraglich||[]){if(x.r.every(fest))continue;const k=x.a!=='andere'?x.a:norm(x.f),da=fragen.get(k);if(da){da.r.push(...x.r);if(x.wv&&!da.wv.includes(x.wv))da.wv.push(x.wv)}else fragen.set(k,{...x,k,r:[...x.r],wv:x.wv?[x.wv]:[],paket:stamm(p.paket)})}
  const gilt=alle.reduce((n,x)=>n+x.r.length,0)+pakete.reduce((n,p)=>n+(p.ergebnis?.gerechnet||[]).reduce((m,x)=>m+x.r.length,0),0),fraglich=[...fragen.values()].reduce((n,x)=>n+x.r.length,0),weg=[...nicht.values()].reduce((n,l)=>n+l.length,0);
  return {jetzt,fragen:[...fragen.values()].sort((a,b)=>b.r.length-a.r.length||reihe.get(a.paket)-reihe.get(b.paket)),gruppen:nach(rest.filter(dran)),spaeter:PHASEN.slice(hier+1).map(ph=>({phase:ph,punkte:rest.filter(x=>x.ph===ph).sort(ordne)})).filter(x=>x.punkte.length),erledigt,
    nicht:[...nicht].map(([grund,refs])=>({grund,refs})).sort((a,b)=>b.refs.length-a.refs.length),zahlen:{alle:Math.max(anzahl,gilt+fraglich+weg),gilt,fraglich,nicht:weg}};
}
/* Zu einer Regel ihre Fundstelle und Anker, für den Wortlaut auf der Seite. ref: 'treppe/by-baybo:32/6' */
function regelVon(ref,land){
  const m=/^([a-z]+)\/([a-z]+-[a-z0-9]+):([a-z0-9-]+)\/([0-9a-z.]*)(?:\/(\d+))?$/u.exec(s(ref));if(!m)return null;const [,thema,v,x,a,k]=m,t=K.THEMA.get(thema);
  const l=t?[land,'BUND'].flatMap(y=>K.zeilen(t,y)).filter(z=>z.v===v&&z.s===x&&z.a===a):[],z=l[Number(k||0)];return {thema:t?thema:'',v,s:x,a,anker:z?.anker||[],satz:z?.satz||''};
}
return Object.freeze({VERSION,PAKETE,PAKET_ZU,WER,PHASEN,STAENDE,GEWICHTE,phaseVon,stamm,ansicht,regelVon});
});
