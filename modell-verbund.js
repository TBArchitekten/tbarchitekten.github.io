/* TBA Office · Modell: womit ein Bauteil zusammenhängt (29.12.2026, Claude, Auftrag Gari). Der Bauteiltyp («AW-01») ist der Faden: Er steht im Modell an jedem Bauteil,
   in der Kostenberechnung an der Position, in den Aufbauten des Projekts als Kürzel und am Muster als Code. Daraus folgt je Bauteil, was es kostet und woher der Preis
   kommt, sein Aufbau, seine Produkte und was daran entschieden ist; und umgekehrt zu jeder Position, jedem Produkt und jeder Entscheidung, wo sie im Haus steckt.
   Von selbst gehört nur zusammen, was denselben Code oder dieselbe Kostengruppe hat; was sich nicht zuordnen lässt, wird genannt, nie geschätzt.
     verbinde    alles eines Projekts zu den Bauteilen eines Stands
     auswahl     dieselben Gruppen für einen Teil der Bauteile (ein Geschoss, eine Suche)
     variante    was eine andere Variante einer Entscheidung an den Kosten ändert
     ziel        der Weg zurück: wo eine Position, ein Typ, ein Produkt oder eine Entscheidung im Haus steckt
   Rein, ohne DOM und Netz (Browser: window.TBA_MODELL_VERBUND, Node: module.exports). Beträge netto, in Cent als BigInt; der Anteil eines einzelnen Bauteils ist gerundet. */
(function(root,factory){
  const node=typeof module==='object'&&module.exports,api=factory(node?require('./kosten-rechnen.js'):root.TBA_KOSTEN_RECHNEN,node?require('./kosten-entscheidungen.js'):root.TBA_KOSTEN_ENTSCHEIDUNGEN);
  if(node)module.exports=api;else root.TBA_MODELL_VERBUND=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(R,E){
'use strict';
const s=v=>v===null||v===undefined?'':String(v).trim();
/* Ein Code, wie ihn das Büro schreibt: «AW 1», «aw-1» und «AW-01» sind derselbe */
function code(t){const m=/^([A-Za-zÄÖÜäöü]{1,4})[\s._-]*0*(\d{1,3})\s*([a-z]?)$/i.exec(s(t));return m?m[1].toLocaleUpperCase('de')+'-'+m[2].padStart(2,'0')+m[3].toLowerCase():s(t).toLocaleUpperCase('de')}

// Der Code, mit dem eine Bezeichnung beginnt, wie der Name eines Aufbaus in Archicad: «AW-01 Ziegel 36,5»
const codeAus=t=>{const m=/^\s*([A-Za-zÄÖÜäöü]{1,4})[\s._-]*(\d{1,3}[a-z]?)(?![\d.,]|\s*(?:mm|cm|m²|m³|m)\b)(?=$|[\s·:,;–-])/.exec(s(t));return m?code(m[1]+m[2]):''};
// Welche Bauteile eine Bezeichnung nennt, wenn eine Kostengruppe mehrere Arten hat: «Haustür» meint die Tür, «Fenster Holz-Alu» die Fenster.
const ART=Object.freeze([['Fenster',/fenster|verglas/i],['Tür',/tür(?!k)|\btor(?:e)?\b/i],['Treppe',/trepp/i],['Treppenlauf',/trepp/i],['Geländer',/geländer|handlauf|absturz/i],['Stütze',/stütze/i],['Träger',/träger|unterzug|unterzüge|balken/i],['Wand',/wand|wände|mauer/i],['Decke',/decke/i],['Dach',/dach/i]]);
function nachArt(titel,l){const arten=[...new Set(l.map(e=>e.art))];if(arten.length<2)return l;const da=arten.filter(a=>ART.some(([k,re])=>k===a&&re.test(titel)));return da.length&&da.length<arten.length?l.filter(e=>da.includes(e.art)):l}

/* ---------- Wie sicher ein Preis ist ---------- */
const PREIS=Object.freeze({angebot:'Angebot',kennwert:'Kennwert',annahme:'Annahme',ohne:'ohne Preis'}),PREISE=Object.freeze(Object.keys(PREIS));
const HERKUNFT=Object.freeze({angebot:'angebot',bki:'kennwert',heinze:'kennwert',eigen:'kennwert',fachplanung:'kennwert',internet:'kennwert',annahme:'annahme',ki:'annahme'});
// Der Faktor, mit dem das Rezept die Menge des Bauteiltyps in diese Position bringt (wie beim Einlesen)
function faktor(p,st){const l=st.rezepte?.[s(p.bauteiltyp)]?.zeilen||[],nr=/^ac:.*:\d{3}:(\d+)$/.exec(s(p.id))?.[1],z=nr!==undefined?l[Number(nr)]:l.find(x=>s(x?.kg)===s(p.kg));return Number(R.dezimal(z?.faktor))||1}
// Ein Betrag ohne Quelle ist eine Annahme; ohne Betrag gibt es keinen Preis.
const preisVon=(p,r)=>r.betragCent===null||r.betragCent===undefined?'ohne':HERKUNFT[p?.kennwert?.art]||'annahme';
/* ---------- Wie weit eine Entscheidung ist ---------- */
const WEG=Object.freeze({entschieden:'entschieden',vorgelegt:'beim Bauherrn',offen:'noch offen'}),WEGE=Object.freeze(Object.keys(WEG)),wegVon=d=>s(d?.status)==='entschieden'?'entschieden':s(d?.status)==='vorgelegt'?'vorgelegt':'offen';

/* ---------- Mengen ---------- */
const MASS=Object.freeze({'m²':'f',m:'l','m³':'v',St:'n'});
// Das Maß, nach dem sich ein Betrag verteilt: das der Einheit; hat kein Bauteil dieses Maß, die Fläche, der Inhalt, die Länge, die Anzahl
function massFuer(teile,einheit){for(const k of [MASS[einheit],'f','v','l','n'])if(k&&teile.some(t=>t[k]>0))return k;return 'n'}
const summe=(l,k)=>l.reduce((a,t)=>a+(t[k]||0),0),r2=x=>Math.round(x*100)/100;
/* Einen Betrag in Cent nach Gewichten teilen; die Teile ergeben zusammen genau den Betrag */
function teileAuf(cent,gewichte){
  const g=gewichte.map(x=>BigInt(Math.max(0,Math.round(x*1e4)))),alle=g.reduce((a,b)=>a+b,0n);if(!g.length)return [];if(alle===0n)return g.map((_,i)=>i?0n:cent);
  const out=[];let bis=0n,war=0n;for(const x of g){bis+=x;const jetzt=R.teile(cent*bis,alle);out.push(jetzt-war);war=jetzt}return out;
}

/* ---------- Alles zusammen ---------- */
/* mengen: auswertung() aus modell-kern.js; teile: Map(id → Bauteil); kobe: {id, phase, state} oder null; aufbauten: Zeilen aus office_aufbauten;
   entscheidungen: [{id, nr, daten}]; verwendungen: [{produkt_id, code, status, raeume}]; produkte: [{id, name, hersteller, farbe, …}]
   → {gruppen, nachTeil, positionen, entscheidungen, summe, ohneBauteil, andereMenge, nurModell, kobe} */
function verbinde({mengen,teile=new Map(),kobe=null,aufbauten=[],entscheidungen=[],verwendungen=[],produkte=[],geschosse=[]}={}){
  const zahl=x=>Number(x)||0,etage=new Map(geschosse.map(g=>[g.id,g.name])),geraten=new Set(mengen?.geraten||[]),gruppen=new Map(),nachTeil=new Map(),reihen=[];
  (mengen?.zeilen||[]).slice(1).forEach((z,i)=>{
    const id=mengen.teile[i],t=teile.get(id)||{},[kg,typ,aufbau,art,geschoss,name]=z,c=code(typ),e={id,kg:s(kg),code:c,art:s(art),n:zahl(z[7])||1,f:zahl(z[8]),l:zahl(z[9]),v:zahl(z[10]),name:s(name||t.name),geschoss:s(geschoss||etage.get(t.geschoss)),aufbau:s(aufbau),cent:null,preis:'ohne'};
    const k=e.kg+'|'+(c||e.art);let g=gruppen.get(k);if(!g)gruppen.set(k,g={id:k,kg:e.kg,code:c,typ:s(typ),arten:[],aufbauten:[],teile:[],geraten:0,positionen:[],entscheidungen:[],produkte:[],aufbau:null,cent:null,preis:'ohne'});
    g.teile.push(e);if(!g.arten.includes(e.art))g.arten.push(e.art);if(e.aufbau&&!g.aufbauten.includes(e.aufbau))g.aufbauten.push(e.aufbau);if(geraten.has(id))g.geraten++;nachTeil.set(id,g);reihen.push(e);
  });
  const alle=[...gruppen.values()];for(const g of alle)for(const k of ['n','f','l','v'])g[k]=r2(summe(g.teile,k));

  // ---------- Kostenberechnung ----------
  const st=kobe?.state?.schema===R.SCHEMA?kobe.state:null,positionen=new Map(),ohneBauteil=[],andereMenge=[],calc=st?R.berechne(st):null;let gesamt=0n;
  if(st){
    const nach=new Map(calc.positionen.map(r=>[r.id,r])),jeCode=new Map(),rest=[];for(const e of reihen)if(e.code){if(!jeCode.has(e.code))jeCode.set(e.code,[]);jeCode.get(e.code).push(e)}
    // Auf mehrere Kostengruppen aufgeteilt: Was die Leistung im Ganzen kostet, steht bei jedem ihrer Teile.
    const ganze=new Map(),ganzVon=p=>{const a=R.aufteilungVon(st,p.id);if(!a)return null;if(!ganze.has(a.id))ganze.set(a.id,{id:a.id,teile:a.teile.map(t=>s(t.position)),cent:R.position(R.ganzes(st,p.id),st).betragCent});return ganze.get(a.id)};
    const gilt=(p,wer,wie)=>{const r=nach.get(p.id);positionen.set(p.id,{id:p.id,p,cent:r.betragCent,kennwertCent:r.kennwertCent,preis:preisVon(p,r),titel:s(p.titel)||R.katalogTitel(st,p.kg)||'KG '+p.kg,wie,teile:wer,ganz:ganzVon(p)})};
    const genau=new Set(),kgMitTyp=new Set();
    for(const p of Array.isArray(st.positionen)?st.positionen:[]){
      const r=nach.get(p?.id);if(!r||r.status==='entfaellt'||r.ausgeschlossen||!r.kg)continue;gesamt+=r.betragCent||0n;
      const eigen=code(p.bauteiltyp),aus=eigen?'':codeAus(p.titel),c=eigen||(jeCode.has(aus)?aus:''),l=c?jeCode.get(c):null,ohne=/^ac:ohne-(\d{3})(?::|$)/.exec(s(p.id))?.[1];
      if(l){
        // Mit Rezept gehört der ganze Typ dazu; sonst die Bauteile seiner Kostengruppe, und steht die Position in einer anderen (Putz, Dämmung), wieder alle.
        const rezept=st.rezepte?.[s(p.bauteiltyp)]?.zeilen?.length,kgs=[s(p.kg),/^ac:.*:(\d{3})(?::\d+)?$/.exec(s(p.id))?.[1]],wer=rezept?l:kgs.map(k=>l.filter(e=>e.kg===k)).find(x=>x.length)||l;
        gilt(p,wer,'typ');for(const e of wer){genau.add(e);kgMitTyp.add(e.kg)}continue;
      }
      if(c){gilt(p,[],'fehlt');continue}
      const o=ohne?reihen.filter(e=>e.kg===ohne&&!e.code):[];if(o.length){gilt(p,o,'typ');for(const e of o)genau.add(e);continue}
      rest.push(p);
    }
    // Ohne Bauteiltyp: Die Position gilt für die Bauteile ihrer Kostengruppe, die nicht schon genauer gerechnet sind; erst die 3. Ebene, dann die 2.
    for(const stufe of [3,2]){
      const neu=new Set();
      for(const p of rest.filter(x=>R.ebene(x.kg)===stufe)){
        const kg=s(p.kg),wer=nachArt(s(p.titel),reihen.filter(e=>!genau.has(e)&&(stufe===3?e.kg===kg&&!(e.code&&kgMitTyp.has(kg)):e.kg.slice(0,2)===kg.slice(0,2))));
        gilt(p,wer,wer.length?'kg':'ohne');for(const e of wer)neu.add(e);
      }
      for(const e of neu)genau.add(e);
    }
    for(const p of rest.filter(x=>R.ebene(x.kg)===1))gilt(p,[],'ohne');
    // Der Betrag einer Position verteilt sich nach dem Maß ihrer Einheit auf ihre Bauteile.
    for(const x of positionen.values()){
      if(!x.teile.length){ohneBauteil.push(x);continue}
      const k=massFuer(x.teile,s(x.p.einheit)),je=new Map();for(const e of x.teile){const g=nachTeil.get(e.id);if(!je.has(g))je.set(g,[]);je.get(g).push(e)}
      const g=[...je.keys()],betrag=x.cent===null?null:teileAuf(x.cent,g.map(y=>summe(je.get(y),k)));x.mass=k;x.gruppen=g;
      g.forEach((y,i)=>{y.positionen.push({pos:x,cent:betrag?betrag[i]:null,ganz:g.length===1,mass:k,teile:je.get(y)})});
      // Rechnet die Kostenberechnung mit einer anderen Menge als dieses Modell?
      // Die Teile einer Aufteilung haben eine gemeinsame Menge: Verglichen wird sie einmal, am ersten.
      if(x.wie==='typ'&&x.p.modus!=='betrag'&&MASS[s(x.p.einheit)]&&(!x.ganz||x.ganz.teile[0]===x.id)){
        const modell=summe(x.teile,MASS[s(x.p.einheit)])*faktor(x.p,st),da=R.dezimal(x.p.menge),weit=(a,b)=>Math.abs(a-b)>Math.max(.06,b*.005);
        // Wer die Menge von Hand geändert hat, weiß es; gemeldet wird, was sich seit dem Einlesen am Haus geändert hat.
        if(modell>0&&da!==null&&da!==undefined&&weit(Number(da),modell)){x.andereMenge={kobe:Number(da),modell:r2(modell),einheit:s(x.p.einheit)};const kennt=R.dezimal(x.p.modell?.menge);if(kennt===null||kennt===undefined||weit(Number(kennt),modell))andereMenge.push(x)}
      }
    }
    for(const g of alle){
      if(!g.positionen.length)continue;const je={};let sum=0n,offen=false;
      for(const q of g.positionen){if(q.cent===null){offen=true;continue}sum+=q.cent;je[q.pos.preis]=(je[q.pos.preis]||0n)+q.cent}
      g.cent=g.positionen.some(q=>q.cent!==null)?sum:null;g.offen=offen;g.je=je;
      // Fehlt ein Preis, ist das Bauteil ohne vollständigen Preis; sonst gilt, woher der größte Teil des Betrags kommt.
      g.preis=offen||g.cent===null?'ohne':PREISE.filter(k=>je[k]!==undefined).sort((a,b)=>je[b]>je[a]?1:je[b]<je[a]?-1:PREISE.indexOf(b)-PREISE.indexOf(a))[0]||'ohne';
      for(const q of g.positionen){if(q.cent===null)continue;const t=summe(q.teile,q.mass),c=Number(q.cent);for(const e of q.teile)e.cent=(e.cent||0)+(t>0?c*(e[q.mass]||0)/t:c/q.teile.length)}
      for(const e of g.teile)e.preis=g.preis;
    }
  }

  // ---------- Aufbau ----------
  const dick=l=>l.reduce((a,x)=>a+(Number(x?.d)||0),0)/1000,ab=new Map(aufbauten.filter(a=>!a.archiviert).map(a=>[code(a.kuerzel),a]));
  for(const g of alle){
    const a=g.code?ab.get(g.code):null;if(!a)continue;const schichten=Array.isArray(a.schichten)?a.schichten:[],t=teile.get(g.teile[0].id),imModell=(t?.schichten||[]).reduce((n,x)=>n+(x.dicke||0),0)||t?.mengen?.dicke||0,da=dick(schichten);
    g.aufbau={id:a.id,kuerzel:s(a.kuerzel),name:s(a.name),stand:s(a.stand),schichten,dicke:da,...(imModell>0&&da>0&&Math.abs(imModell-da)>.004?{imModell}:{})};
  }

  // ---------- Entscheidungen und Produkte ----------
  const prod=new Map(produkte.map(p=>[s(p.id),p])),dazu=(g,id,wie,mehr={})=>{const p=prod.get(s(id));if(!p)return;const da=g.produkte.find(x=>x.id===s(id));if(!da){g.produkte.push({id:s(id),produkt:p,wie:[wie],...mehr});return}if(!da.wie.includes(wie))da.wie.push(wie);Object.assign(da,Object.fromEntries(Object.entries(mehr).filter(([k,v])=>v&&!da[k])))},liste=[];
  for(const z of entscheidungen){
    const d=z?.daten||{};if(s(d.status)==='entfällt')continue;const optionen=(Array.isArray(d.optionen)?d.optionen:[]).filter(o=>o&&s(o.id)),wo=new Map(),muster=code(d.muster?.code),trifft=(g,wie,pos)=>{const x=wo.get(g);if(!x)wo.set(g,{wie,pos:pos||null});else if(pos&&!x.pos)Object.assign(x,{wie,pos})};
    if(muster)for(const g of alle)if(g.code===muster)trifft(g,'code');
    for(const o of optionen){const [k,p]=R.bezug(o.kobe_ref);if(!k||k!==s(kobe?.id))continue;const x=positionen.get(p),l=x?.ganz?x.ganz.teile.map(t=>positionen.get(t)).filter(Boolean):x?[x]:[];for(const y of l)for(const g of y.gruppen||[])trifft(g,'position',y)}
    // Die Kostengruppe allein sagt nur, dass es dieses Bauteil sein kann; sie gilt, wenn nichts Genaueres da ist.
    if(!wo.size){const kg=/\bKG\s*(\d{3})\b/.exec(s(d.kostenbezug))?.[1];if(kg&&R.ebene(kg)===3)for(const g of alle)if(g.kg===kg||g.positionen.some(q=>s(q.pos.p.kg)===kg))trifft(g,'kg')}
    if(!wo.size)continue;
    const wahl=E.gewaehlt(d),e={id:z.id,nr:z.nr,thema:s(d.thema)||s(d.frage),frage:s(d.frage),status:s(d.status)||'vorbereitet',weg:wegVon(d),bis:/^(?:\d{4}-\d\d-\d\d|M\d\d[A-Z]?)$/.test(s(d.bis))?s(d.bis):'',am:s(d.entschieden_am),optionen,wahl:s(wahl?.id),empfehlung:s(d.empfehlung),gruppen:[...wo.keys()],positionen:[]};liste.push(e);
    // Gemeint ist die verknüpfte Position; trägt ein Bauteil denselben Code und hat genau eine Position, auch die. Eine Aufteilung zählt als eine, mit allen Teilen.
    for(const [g,{wie,pos}] of wo){const erste=g.positionen[0]?.pos,eine=erste&&(g.positionen.length===1||erste.ganz&&g.positionen.every(q=>q.pos.ganz===erste.ganz)),p=pos||(wie==='code'&&eine?erste:null);
      for(const x of p?.ganz?p.ganz.teile.map(t=>positionen.get(t)):[p])if(x&&!e.positionen.includes(x))e.positionen.push(x)}
    for(const [g,{wie}] of wo){g.entscheidungen.push({e,wie});for(const o of optionen)if(s(o.produkt_id)&&(!e.wahl||e.wahl===s(o.id)))dazu(g,o.produkt_id,'entscheidung',{variante:s(o.id),nr:e.nr})}
  }
  for(const g of alle){
    if(g.code)for(const v of verwendungen)if(code(v.code)===g.code&&s(v.status)!=='verworfen')dazu(g,v.produkt_id,'code',{status:s(v.status)});
    for(const x of g.aufbau?.schichten||[])if(x.produkt)dazu(g,x.produkt,'aufbau',{schicht:s(x.n)});
    for(const x of g.produkte)if(!x.status)x.status=s(verwendungen.find(v=>s(v.produkt_id)===x.id&&s(v.status)!=='verworfen')?.status);
    g.weg=g.entscheidungen.length?WEGE.filter(w=>g.entscheidungen.some(x=>x.e.weg===w)).at(-1):'';
  }

  alle.sort((a,b)=>a.kg<b.kg?-1:a.kg>b.kg?1:Number((b.cent||0n)-(a.cent||0n))||b.f-a.f);
  return {gruppen:alle,nachTeil,positionen,entscheidungen:liste,ohneBauteil,andereMenge,nurModell:st?alle.filter(g=>!g.positionen.length):[],summe:stand(alle),kobe:st?{id:kobe.id,phase:s(kobe.phase),cent:gesamt,katalog:st.katalog||[]}:null};
}
/* Was die Gruppen zusammen kosten, und wie viel davon wie sicher ist → {cent, je:{angebot, kennwert, annahme}, ohne: Gruppen ohne vollständigen Preis} */
function stand(gruppen){const je={angebot:0n,kennwert:0n,annahme:0n};let cent=0n;for(const g of gruppen){cent+=g.cent||0n;for(const [k,v] of Object.entries(g.je||{}))je[k]+=v}return {cent,je,ohne:gruppen.filter(g=>g.preis==='ohne').length}}

/* ---------- Ein Teil des Hauses ---------- */
/* Die Gruppen, von denen passt(bauteil, gruppe) mindestens eines nimmt, mit Menge und Betrag dieser Bauteile */
function auswahl(v,passt){
  const out=[];for(const g of v.gruppen){const l=g.teile.filter(e=>passt(e,g));if(!l.length)continue;if(l.length===g.teile.length){out.push(g);continue}
    const c=g.cent===null?null:BigInt(Math.round(l.reduce((a,e)=>a+(e.cent||0),0))),x={...g,teile:l,cent:c,voll:g};for(const k of ['n','f','l','v'])x[k]=r2(summe(l,k));
    if(g.je&&g.cent){const art=Object.keys(g.je),w=teileAuf(c,art.map(k=>Number(g.je[k])));x.je=Object.fromEntries(art.map((k,i)=>[k,w[i]]))}out.push(x)}
  return out;
}
const GESCHOSS=/^(?:\d*\.?[ou]g|eg|kg|dg)$/,kurz=n=>s(n).toLocaleLowerCase('de').replace(/^(\d+)?\.?\s*obergeschoss.*/,(_,z)=>(z?z+'.':'')+'og').replace(/^(\d+)?\.?\s*untergeschoss.*/,(_,z)=>(z?z+'.':'')+'ug').replace(/^erdgeschoss.*/,'eg').replace(/^keller.*/,'kg').replace(/^dachgeschoss.*/,'dg').replace(/^(\d+)\.?\s+(?=[ou]g)/,'$1.');
/* Eine Suche in Worten: Jedes Wort muss am Bauteil vorkommen («aw eg», «334 obergeschoss», «putz»). «KG 331» meint die Kostengruppe, «KG» allein das Kellergeschoss. */
function suche(text){
  const w=s(text).toLocaleLowerCase('de').replace(/\bkg\s*(?=\d)/g,'').split(/\s+/).filter(Boolean);if(!w.length)return ()=>true;const je=new Map();
  return (e,g)=>{
    const etage=kurz(e.geschoss);let von=je.get(g.id);if(von===undefined)je.set(g.id,von=[g.kg,g.typ,g.code,g.code.replace('-',''),g.aufbau?.name,...g.positionen.map(q=>q.pos.titel),...g.produkte.map(x=>s(x.produkt.hersteller)+' '+s(x.produkt.name)),...g.entscheidungen.map(x=>x.e.thema)].filter(Boolean).join(' · ').toLocaleLowerCase('de'));
    const t=von+' · '+[e.art,e.name,e.aufbau,e.geschoss].join(' · ').toLocaleLowerCase('de');return w.every(x=>GESCHOSS.test(x)?etage===x||etage.replace(/^\d+\./,'')===x||etage.replace('.','')===x:t.includes(x));
  };
}

/* ---------- Was wäre, wenn ---------- */
const NUR_MATERIAL=/Listenpreis Material|Angebot Material/;
/* Eine Variante statt dessen, was heute in der Kostenberechnung steht → {mehr, je:[{pos, mehr}]} oder {grund}. Ein Preis nur für das Material lässt sich mit einem
   eingebauten nicht vergleichen; dann bleibt der Unterschied offen. */
function variante(e,id){
  const o=e.optionen.find(x=>s(x.id)===s(id));if(!o)return {grund:'Diese Variante gibt es nicht.'};
  const k=E.zahl(o.kennwert,R),b=E.zahl(o.betrag,R),cent=w=>R.teile(R.mikro(w),10000n),l=e.positionen.filter(x=>x.cent!==null);
  if(!k&&!b)return {grund:'ohne Preis'};if(!e.positionen.length)return {grund:'nicht verknüpft'};if(!l.length)return {grund:'heute ohne Preis'};
  // Die Teile einer Aufteilung sind eine Leistung: Verglichen wird ihr ganzer Preis, und der Unterschied verteilt sich auf sie wie der Preis.
  const nach=new Map();for(const x of l){const q=x.ganz||x;if(!nach.has(q))nach.set(q,[]);nach.get(q).push(x)}
  const summe=t=>t.reduce((a,x)=>a+x.cent,0n),alle=[...nach].map(([q,teile])=>({cent:q.cent??summe(teile),teile})),groesse=c=>Math.abs(Number(c));
  const auf=(q,mehr)=>{const da=summe(q.teile),w=teileAuf(q.cent>0n&&da!==q.cent?R.teile(mehr*da,q.cent):mehr,q.teile.map(x=>groesse(x.cent)));return q.teile.map((pos,i)=>({pos,mehr:w[i]}))},fertig=je=>({mehr:je.reduce((a,x)=>a+x.mehr,0n),je});
  if(b){const w=teileAuf(cent(b.wert)-summe(alle),alle.map(q=>groesse(q.cent)));return fertig(alle.flatMap((q,i)=>auf(q,w[i])))}
  if(NUR_MATERIAL.test(s(o.kennwert_quelle)))return {grund:'nur Material'};
  const je=alle.flatMap(q=>{const p=q.teile[0].p,m=R.dezimal(p.menge),passt=p.modus!=='betrag'&&(!k.einheit||!s(p.einheit)||k.einheit===s(p.einheit));return passt&&m!==null&&m!==undefined?auf(q,R.teile(R.mikro(m)*cent(k.wert),1000000n)-q.cent):[]});
  if(je.length)return fertig(je);
  // Die Position ist ein Betrag: Dann zählt Kennwert mal Menge der Variante.
  const z=alle.length===1?E.kosten(o,R):null;return z?fertig(auf(alle[0],z.cent-alle[0].cent)):{grund:'andere Einheit'};
}
/* Was eine Gruppe mit den Varianten kostet, die man gerade ansieht; wahl: Map(Entscheidung → Variante) */
function betrag(g,wahl=new Map()){
  if(g.cent===null||!wahl.size)return g.cent;let c=g.cent;const teil=g.voll&&g.voll.cent?Number(g.cent)/Number(g.voll.cent):1;
  for(const {e} of g.entscheidungen){const w=wahl.get(e.id);if(!w)continue;for(const {pos,mehr} of variante(e,w).je||[]){const q=g.positionen.find(x=>x.pos===pos);if(q?.cent&&pos.cent)c+=BigInt(Math.round(Number(mehr)*Number(q.cent)/Number(pos.cent)*teil))}}
  return c;
}

/* ---------- Der Weg zurück ---------- */
/* z: {position | typ | kg | entscheidung | produkt} → {titel, gruppen:[Kennungen]} oder {titel, gruppen:[], grund} */
function ziel(v,z){
  const gibt=(titel,l,grund)=>({titel,gruppen:l.map(g=>g.id),...(l.length?{}:{grund})});
  if(z.position){const x=v.positionen.get(s(z.position));return x?gibt('KG '+x.p.kg+' '+x.titel,x.gruppen||[],x.wie==='fehlt'?s(x.p.bauteiltyp)+' gibt es in diesem Modell nicht.':'Diese Position hat im Modell kein Bauteil.'):gibt('Position',[],'Diese Position gibt es in der Kostenberechnung nicht mehr.')}
  if(z.typ){const c=code(z.typ);return gibt(s(z.typ),v.gruppen.filter(g=>g.code===c),s(z.typ)+' gibt es in diesem Modell nicht.')}
  if(z.kg){const k=s(z.kg),stamm=R.ebene(k)===3?k:k.slice(0,R.ebene(k)===2?2:1);return gibt('KG '+k,v.gruppen.filter(g=>g.kg.startsWith(stamm)),'In diesem Modell hat kein Bauteil die Kostengruppe '+k+'.')}
  if(z.entscheidung){const e=v.entscheidungen.find(x=>x.id===s(z.entscheidung));return gibt(e?.thema||'Entscheidung',e?.gruppen||[],'Diese Entscheidung hängt an keinem Bauteil des Modells. Der Weg dorthin ist die Position der Kostenberechnung bei einer Variante oder ihr Code.')}
  if(z.produkt){const l=v.gruppen.filter(g=>g.produkte.some(x=>x.id===s(z.produkt)));return gibt(l[0]?.produkte.find(x=>x.id===s(z.produkt))?.produkt.name||'Produkt',l,'Dieses Produkt steckt in keinem Bauteil des Modells. Der Weg dorthin ist sein Code im Projekt, ein Aufbau oder eine Entscheidung.')}
  return null;
}
return Object.freeze({PREIS,PREISE,WEG,WEGE,code,verbinde,stand,auswahl,suche,variante,betrag,ziel,teileAuf,massFuer});
});
