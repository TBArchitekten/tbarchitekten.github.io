/* TBA Office · Machbarkeit, Kosten, Honorar, Flächen und Termine (22.12.2026, Claude; Edgar Martínez: sie rechnen bei jeder Änderung
   neu). Die Kosten kommen aus den eigenen Kostenberechnungen des Büros, je Kostengruppe und Quadratmeter BGF, mit dem amtlichen
   Baupreisindex auf heute gebracht: So kostet ein Haus dieses Büros, nicht ein Durchschnitt über alle. Eine Spanne, kein Punkt; was
   eine Annahme ist, steht als Annahme da und lässt sich ändern. Honorar nach § 34 und § 35 HOAI 2021, anrechenbare Kosten nach § 33.
   Rechnet nur, ohne Netz. window.TBA_MB_KOSTEN, in Node module.exports (Tests). */
(function(root){
'use strict';
const K=root.TBA_MACHBARKEIT||(typeof require!=='undefined'?require('./machbarkeit-kern.js'):null),s=v=>v===null||v===undefined?'':String(v);
// Baupreisindex Wohngebäude, Bauleistungen am Bauwerk, 2021 = 100, Destatis (Stand August 2026, veröffentlicht am 09.10.2026).
const INDEX=Object.freeze({'2021-Q1':95,'2021-Q2':98.7,'2021-Q3':102.1,'2021-Q4':104.2,'2022-Q1':108.8,'2022-Q2':115.9,'2022-Q3':118.9,'2022-Q4':121.7,'2023-Q1':125,'2023-Q2':126,'2023-Q3':126.4,'2023-Q4':126.9,'2024-Q1':128.5,'2024-Q2':129.4,'2024-Q3':130.3,'2024-Q4':130.8,'2025-Q1':132.6,'2025-Q2':133.6,'2025-Q3':134.3,'2025-Q4':135,'2026-Q1':137,'2026-Q2':140.3,'2026-Q3':141.7}),QUARTALE=Object.keys(INDEX),LETZTES=QUARTALE.at(-1);
const quartal=t=>{const m=/^(\d{4})-Q([1-4])$/.exec(s(t));if(!m)return '';const q=m[0];return q>LETZTES?LETZTES:q<QUARTALE[0]?QUARTALE[0]:q},aufHeute=stand=>{const q=quartal(stand);return q?INDEX[LETZTES]/INDEX[q]:1};
const KGN=Object.freeze({200:'Vorbereitende Maßnahmen',300:'Baukonstruktion',400:'Technische Anlagen',500:'Außenanlagen und Freiflächen',600:'Ausstattung',700:'Baunebenkosten',310:'Baugrube, Erdbau',320:'Gründung, Unterbau',330:'Außenwände',340:'Innenwände',350:'Decken',360:'Dächer',370:'Infrastruktur',380:'Einbauten',390:'Sonstiges, Baustelle',410:'Abwasser, Wasser, Gas',420:'Wärme',430:'Lüftung',440:'Elektro',450:'Kommunikation, Sicherheit',460:'Förderanlagen',470:'Nutzungsspezifisches',480:'Gebäudeautomation',490:'Sonstiges, Technik'});
const EBENE2=['310','320','330','340','350','360','380','390','410','420','430','440','450','460','470','480','490'];
// Anteile am Bauwerk (KG 300 und 400), solange kein eigenes Projekt etwas anderes sagt: niedrig, Mitte, hoch.
const ANTEIL=Object.freeze({200:[.01,.03,.06],500:[.05,.09,.14],600:[.01,.03,.06],700:[.2,.25,.3]});
const STANDARD=Object.freeze({einfach:['einfacher als unsere Häuser',.8],buero:['wie unsere Häuser',1],gehoben:['aufwendiger',1.2]});
/* Kennwerte der eigenen Häuser. liste: [{nummer,name,archiviert,state}], R: kosten-rechnen.js. Eine laufende Kostenberechnung geht einer abgelegten
   desselben Projekts vor. Alles netto, auf den letzten Stand des Baupreisindex gebracht. */
function eigene(liste,R){
  const je=new Map();
  for(const x of liste||[]){try{
    const c=R.berechne(x.state),bgf=Number(R.dezimal(x.state?.bezug?.BGF)),euro=k=>Number(c.knoten.get(k)?.bekanntCent||0n)/100,b=euro('300')+euro('400');if(!(bgf>0)||!(b>0)||b/bgf<300||b/bgf>20000)continue;
    const f=aufHeute(x.state?.kostenstand),kg={};for(const k of ['300','400',...EBENE2]){const e=euro(k);if(e>0)kg[k]=e/bgf*f}const anteil={};for(const k of ['200','500','600','700']){const e=euro(k);if(e>0)anteil[k]=e/b}
    const w={nummer:s(x.nummer),name:s(x.name),bgf,bri:Number(R.dezimal(x.state?.bezug?.BRI))||0,stand:s(x.state?.kostenstand),faktor:f,kg,anteil,wert:b/bgf*f,archiviert:!!x.archiviert},alt=je.get(w.nummer);if(!alt||alt.archiviert&&!w.archiviert)je.set(w.nummer,w);
  }catch{/* eine Kostenberechnung ohne Bezug zählt nicht */}}
  return [...je.values()].sort((a,b)=>a.wert-b.wert);
}
const median=l=>{const x=[...l].sort((a,b)=>a-b),n=x.length;return n?n%2?x[(n-1)/2]:(x[n/2-1]+x[n/2])/2:0};
// Die Spanne reicht vom unteren bis zum oberen Viertel der eigenen Häuser, damit ein einzelnes besonders teures sie nicht aufreißt, und ist nie
// enger als 15 Prozent zu jeder Seite: Drei Häuser sind keine Statistik. Bei einem Haus 25 Prozent.
const viertel=(l,q)=>{const x=[...l].sort((a,b)=>a-b),i=(x.length-1)*q,a=Math.floor(i);return x[a]+((x[a+1]??x[a])-x[a])*(i-a)};
function spanne(l){const m=median(l),e=l.length>1?.15:.25;return [Math.min(m*(1-e),viertel(l,.25)),m,Math.max(m*(1+e),viertel(l,.75))]}
/* basis: eigene Häuser; o: {bgf, grund (m² Grundstück), standard, kennwert (€/m² BGF netto, von Hand), anteil:{200:…}, stellplaetze (in der Tiefgarage), tg (€ je Platz), boden (€/m²), ust, unvorhergesehen} */
function rahmen(basis,o){
  const bgf=Number(o.bgf)||0;if(!(bgf>0)||!(basis?.length||o.kennwert>0))return null;const st=o.kennwert>0?1:(STANDARD[o.standard]||STANDARD.buero)[1],hand=o.kennwert>0;
  const anteile=basis?.length?basis:null,summe=anteile?spanne(anteile.map(x=>x.wert)):[0,0,0],teil=k=>anteile?median(anteile.map(x=>(x.kg[k]||0)/x.wert)):k==='300'?.74:.26,w=hand?[o.kennwert*.85,o.kennwert,o.kennwert*1.15]:summe.map(x=>x*st);
  const a3=teil('300'),a4=teil('400'),q=a3+a4||1,zeile=(kg,werte,o2={})=>({kg,name:KGN[kg],von:werte[0],mitte:werte[1],bis:werte[2],...o2}),out=[],bw=w.map(x=>x*bgf),tg=(Number(o.stellplaetze)||0)*(Number(o.tg)||0),bauwerk=bw.map((x,i)=>x+tg*[.85,1,1.2][i]);
  const kinder=(haupt,anteilHaupt)=>{if(!anteile)return [];const l=EBENE2.filter(k=>k[0]===haupt[0]).map(k=>[k,teil(k)]).filter(x=>x[1]>0),su=l.reduce((a,x)=>a+x[1],0);return su>0?l.map(([k,t])=>({kg:k,name:KGN[k],mitte:bw[1]*(anteilHaupt/q)*t/su})):[]};
  const n=(k)=>{const e=o.anteil?.[k];if(e>=0&&e!==undefined&&e!==null&&e!=='')return {l:[e*.8,Number(e),e*1.2],von:'Hand'};const l=(basis||[]).map(x=>x.anteil[k]).filter(x=>x>0);if(l.length>1)return {l:spanne(l),von:'eigene'};return {l:ANTEIL[k],von:'Annahme'}};
  const vor=n('200'),aus=n('500'),aust=n('600'),neb=n('700');
  out.push(zeile('200',vor.l.map((x,i)=>x*bauwerk[i]),{quelle:vor.von,anteil:vor.l[1]}),zeile('300',bw.map(x=>x*a3/q),{quelle:hand?'Hand':'eigene',kinder:kinder('300',a3)}),zeile('400',bw.map(x=>x*a4/q),{quelle:hand?'Hand':'eigene',kinder:kinder('400',a4)}));
  if(tg)out.push({kg:'TG',name:'Tiefgarage, '+o.stellplaetze+(o.stellplaetze>1?' Plätze':' Platz'),von:tg*.85,mitte:tg,bis:tg*1.2,quelle:'Annahme'});
  out.push(zeile('500',aus.l.map((x,i)=>x*bauwerk[i]),{quelle:aus.von,anteil:aus.l[1]}),zeile('600',aust.l.map((x,i)=>x*bauwerk[i]),{quelle:aust.von,anteil:aust.l[1]}),zeile('700',neb.l.map((x,i)=>x*bauwerk[i]),{quelle:neb.von,anteil:neb.l[1]}));
  const mitte=out.reduce((a,x)=>a+x.mitte,0),streu=f=>Math.sqrt(out.reduce((a,x)=>a+(x.mitte-x[f])**2,0)+2*out.filter(x=>['300','400'].includes(x.kg)).reduce((a,x,i,l)=>i?a:a+(l[0].mitte-l[0][f])*((l[1]?.mitte||0)-(l[1]?.[f]||0)),0)),ust=1+(Number(o.ust)||19)/100,un=1+(Number(o.unvorhergesehen)||0)/100;
  const grund=(Number(o.boden)||0)*(Number(o.grund)||0);
  return {zeilen:out,netto:{von:(mitte-streu('von'))*un,mitte:mitte*un,bis:(mitte+streu('bis'))*un},brutto:{von:(mitte-streu('von'))*un*ust,mitte:mitte*un*ust,bis:(mitte+streu('bis'))*un*ust},bauwerk:bauwerk[1],jeBgf:mitte*un*ust/bgf,bauwerkJeBgf:bauwerk[1]/bgf,grundstueck:grund,index:LETZTES,basis:hand?'von Hand':(basis||[]).map(x=>x.nummer).join(', ')};
}
// Gerundet wie man es sagt: drei gültige Stellen, auf Fünftausender.
const sagen=n=>{const g=n>=1e7?1e5:n>=1e6?1e4:n>=1e5?5e3:n>=1e4?1e3:100;return Math.round(n/g)*g};

// ---------- Honorar Gebäude nach HOAI 2021 ----------
// Honorartafel § 35 Absatz 1: anrechenbare Kosten, dann die Grenzen der Zonen (I von, I bis = II von, …, V bis), netto in Euro.
const TAFEL=Object.freeze([[25e3,3120,3657,4339,5412,6094,6631],[35e3,4217,4942,5865,7315,8237,8962],[5e4,5804,6801,8071,10066,11336,12333],[75e3,8342,9776,11601,14469,16293,17727],[1e5,10790,12644,15005,18713,21074,22928],[15e4,15500,18164,21555,26883,30274,32938],[2e5,20037,23480,27863,34751,39134,42578],[3e5,28750,33692,39981,49864,56153,61095],[5e5,45232,53006,62900,78449,88343,96118],[75e4,64666,75781,89927,112156,126301,137416],[1e6,83182,97479,115675,144268,162464,176761],[15e5,119307,139813,165911,206923,233022,253527],[2e6,153965,180428,214108,267034,300714,327177],[3e6,220161,258002,306162,381843,430003,467843],[5e6,343879,402984,478207,596416,671640,730744],[75e5,493923,578816,686862,856648,964694,1049587],[1e7,638277,747981,887604,1107012,1246635,1356339],[15e6,915129,1072416,1272601,1587176,1787360,1944648],[2e7,1180414,1383298,1641513,2047281,2305496,2508380],[25e6,1436874,1683837,1998153,2492079,2806395,3053358]].map(Object.freeze));
const LPH=Object.freeze([[1,'Grundlagenermittlung',2],[2,'Vorplanung',7],[3,'Entwurfsplanung',15],[4,'Genehmigungsplanung',3],[5,'Ausführungsplanung',25],[6,'Vorbereitung der Vergabe',10],[7,'Mitwirkung bei der Vergabe',4],[8,'Objektüberwachung',32],[9,'Objektbetreuung',2]]);
// § 33: KG 300 ganz; Technik ganz bis zu einem Viertel der übrigen anrechenbaren Kosten, darüber zur Hälfte. Alles netto.
const anrechenbar=(kg300,kg400)=>kg300+Math.min(kg400,kg300*.25)+Math.max(0,kg400-kg300*.25)*.5;
function honorar(kosten,{zone=4,satz=0,lph=[1,2,3,4,5,6,7,8,9]}={}){
  const l=TAFEL,k=Number(kosten)||0;if(k<l[0][0]||k>l.at(-1)[0]||!(zone>=1&&zone<=5))return null;let i=l.findIndex(z=>z[0]>=k);if(i<1)i=1;const a=l[i-1],b=l[i],t=(k-a[0])/(b[0]-a[0]),an=j=>a[j]+(b[j]-a[j])*t,basis=an(zone),oben=an(zone+1),voll=basis+(oben-basis)*Math.max(0,Math.min(1,satz)),teile=LPH.map(([n,name,p])=>({lph:n,name,prozent:p,betrag:voll*p/100,an:lph.includes(n)}));
  return {kosten:k,basis,oben,voll,teile,summe:teile.filter(x=>x.an).reduce((x,y)=>x+y.betrag,0)};
}

// ---------- Flächen nach DIN 277, aus der Geometrie ----------
// Außenwand 42 cm, innen 4 % der BGF; je Geschoss eine Treppe, im Haus mit mehreren Wohnungen ein Treppenraum mit Flur; Technik 2,5 %.
function flaechen(haeuser,regeln={}){
  let bgf=0,kgf=0,vf=0,tf=0;for(const h of haeuser||[]){const e=K.ebenen(h,regeln),g=K.bgf(h,regeln),u=K.umfang(h);bgf+=g;const w=K.wohnungen(h,regeln);kgf+=e.reduce((a,x)=>a+(x.flaeche>0?Math.min(x.flaeche*.3,u*Math.sqrt(x.flaeche/K.standflaeche(h))*.42):0),0)+g*.04;vf+=e.length*(w>4?17:w>2?14:w===2?10:7)+g*.02;tf+=g*.025}
  const nrf=bgf-kgf;return {bgf,kgf,nrf,vf:Math.min(vf,nrf*.4),tf,nuf:Math.max(0,nrf-Math.min(vf,nrf*.4)-tf)};
}
const api={INDEX,LETZTES,aufHeute,KGN,ANTEIL,STANDARD,eigene,spanne,median,rahmen,sagen,TAFEL,LPH,anrechenbar,honorar,flaechen};
root.TBA_MB_KOSTEN=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
