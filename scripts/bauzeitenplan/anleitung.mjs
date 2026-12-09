// TBA Office · Abbildungen 9 bis 12 der Anleitung zum Terminplan (Teil VI, Bauzeitenplan, 08.12.2026; Gari: «agrega
// también un Anleitung como el de Terminplan LPH5»). Berechnet aus dem Muster (muster.mjs) und, für die Bauherren-Ansicht,
// aus einer erfundenen Kostenberechnung: Schemata ohne Kundendaten und ohne Bildschirmfotos.
// Aufruf: node scripts/bauzeitenplan/anleitung.mjs schreibt sie zwischen die Marken <!-- bz-abb-N --> … <!-- /bz-abb-N -->
// in terminplan-hilfe.html. Ein Test prüft, dass die Seite aktuell ist (nie von Hand ändern).
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {MUSTER} from './muster.mjs';
const require=createRequire(import.meta.url);
const R=require('../../kosten-rechnen.js'),G=require('../../gewerke.js'),B=require('../../bauzeit.js'),C=require('../../office-core.js'),A=require('../../bauablauf.js');

// Farben der Kategorien wie im Terminplan (Füllung hell, Rand kräftig) und die Schrift der übrigen Abbildungen.
const FARBE={arch:['#fbd2a8','#f28c28'],ag:['#e4dcf5','#7c5cc4'],bau:['#eadfcd','#8a6d3b'],qa:['#e5e7eb','#6b7280']};
const TINTE='#191919',GRAU='#626c78',TEXT='#2b3036',LINIE='#eceef0';
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const z=n=>Number(n).toFixed(1);
const tage=(a,b)=>(Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/864e5;
const raute=(x,y,r,fuellung,rand=TINTE)=>'<polygon points="'+z(x)+','+z(y-r)+' '+z(x+r)+','+z(y)+' '+z(x)+','+z(y+r)+' '+z(x-r)+','+z(y)+'" fill="'+fuellung+'" stroke="'+rand+'" stroke-width="1.5"/>';
const text=(x,y,s,{groesse=12.5,farbe=TEXT,fett=false,anker='start'}={})=>'<text x="'+z(x)+'" y="'+z(y)+'" font-size="'+groesse+'"'+(fett?' font-weight="700"':'')+' fill="'+farbe+'"'+(anker!=='start'?' text-anchor="'+anker+'"':'')+'>'+esc(s)+'</text>';
const de=d=>d.slice(8,10)+'.'+d.slice(5,7)+'.';
// Zeiträume eines Abschnitts: Vorgänge mit weniger als drei Wochen Abstand zusammen (wie die Bauherren-Ansicht).
function zeitraeume(tasks){
  const t=tasks.filter(x=>x.type!=='milestone').map(x=>({von:x.start,bis:x.end})).sort((a,b)=>a.von.localeCompare(b.von));
  const out=[];
  for(const s of t){const l=out.at(-1);if(l&&tage(l.bis,s.von)<=21){if(s.bis>l.bis)l.bis=s.bis}else out.push({...s})}
  return out;
}
const by=new Map(MUSTER.tasks.map(t=>[t.id,t]));
const frei=new Set(MUSTER.project.calendar.nonWorkingDates);
export function arbeitstage(von,bis){let n=0;for(let d=new Date(von+'T00:00:00Z');d<=new Date(bis+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+1)){const k=d.toISOString().slice(0,10),w=d.getUTCDay();if(w&&w<6&&!frei.has(k))n++}return n-1}

// ---------- Abbildung 9: das Muster im Zeitraster ----------
function zeitraster(){
  const bb=by.get('m101').start,woche=d=>tage(bb,d)/7,ende=d=>woche(d)+1/7;
  const W0=-10,W1=58,L=300,RR=1000,x=w=>L+(w-W0)/(W1-W0)*(RR-L);
  const oben=70,h=40,gruppen=MUSTER.groups;
  const hoehe=oben+gruppen.length*h+90;
  const t=['<svg viewBox="0 0 1040 '+hoehe+'" role="img" aria-label="Muster Bauzeitenplan im Zeitraster: sieben Abschnitte als Balken über rund 55 Wochen, Entscheidungen der Bauherrschaft als violette Rauten, Meilensteine von Baubeginn bis Übergabe">',
    '<rect width="1040" height="'+hoehe+'" fill="#fff"/>'];
  const striche=[];for(let w=-8;w<=56;w+=4)striche.push('<path d="M'+z(x(w))+' '+(oben-14)+'V'+(oben+gruppen.length*h)+'"/>');
  t.push('<g stroke="'+LINIE+'">'+striche.join('')+'</g>');
  t.push('<g font-size="11" fill="'+GRAU+'" text-anchor="middle">'+Array.from({length:17},(_,i)=>-8+4*i).map(w=>'<text x="'+z(x(w))+'" y="'+(oben-20)+'">'+(w<0?'−'+(-w):w)+'</text>').join('')+'</g>');
  t.push(text(RR,oben-36,'Wochen ab Baubeginn · gesetzliche Feiertage berücksichtigt, ohne Betriebsferien',{groesse:11,farbe:GRAU,anker:'end'}));
  const KURZ={m101:'Baubeginn',m102:'Richtfest',m201:'Gebäude dicht',m401:'belegreif',m501:'Außenanlagen fertig',m601:'Fertigstellung',m602:'Übergabe'};
  gruppen.forEach((g,i)=>{
    const y=oben+i*h,eigene=MUSTER.tasks.filter(x=>x.group===g.id);
    if(i%2===0)t.push('<rect x="20" y="'+y+'" width="1000" height="'+h+'" fill="#fafafa"/>');
    t.push('<text x="28" y="'+(y+25)+'" font-size="12.5" fill="'+TEXT+'"><tspan font-weight="700">'+esc(g.wbs)+'</tspan>  '+esc(g.name)+'</text>');
    const [fuellung,rand]=FARBE[g.category]||FARBE.bau;
    const teile=g.id==='g00'?[{von:eigene.map(x=>x.start).sort()[0],bis:eigene.map(x=>x.end).sort().at(-1)}]:zeitraeume(eigene);
    for(const s of teile)t.push('<rect x="'+z(x(woche(s.von)))+'" y="'+(y+10)+'" width="'+z(Math.max(3,x(ende(s.bis))-x(woche(s.von))))+'" height="20" rx="4" fill="'+fuellung+'" stroke="'+rand+'"'+(g.id==='g00'?' stroke-dasharray="6 4"':'')+'/>');
    if(g.id==='g00')for(const e of eigene.filter(x=>x.id.startsWith('e_')))t.push(raute(x(woche(e.start)),y+20,6,FARBE.ag[1],FARBE.ag[1]));
    for(const m of eigene.filter(x=>KURZ[x.id])){
      const mx=x(woche(m.start));t.push(raute(mx,y+20,9,m.frist===false?'#fff':TINTE));
      const anker=m.id==='m601'?'end':m.id==='m602'?'start':'middle',dx=m.id==='m601'?-6:m.id==='m602'?6:0;
      t.push(text(mx+dx,y+8,KURZ[m.id],{groesse:11,farbe:TINTE,fett:true,anker}));
    }
  });
  const fertig=by.get('m601').start,yU=oben+gruppen.length*h;
  for(const [d,s] of [[bb,'Baubeginn'],[fertig,'Fertigstellung']])t.push('<path d="M'+z(x(woche(d)))+' '+(oben-6)+'V'+(yU+6)+'" stroke="'+TINTE+'" stroke-width="1.5" stroke-dasharray="3 3"/>');
  const at=arbeitstage(bb,fertig);
  t.push(text(x(woche(fertig))-8,yU+26,'Fertigstellung '+at+' AT nach dem Baubeginn, rund '+Math.round(woche(fertig))+' Wochen',{groesse:12,farbe:TINTE,fett:true,anker:'end'}));
  t.push(text(28,hoehe-22,'Muster Bauzeitenplan v0.1, Referenz 400 m² BGF: Lage und Länge der Abschnitte aus der Vorlage berechnet. Violette Rauten: Entscheidungen der Bauherrschaft (spätester Tag);',{groesse:11,farbe:GRAU}));
  t.push(text(28,hoehe-8,'gestrichelt: Vergabe, Bemusterung und Lieferzeiten (im Plan zugeklappt); weiße Raute: Meilenstein nur im Plan, nicht in den Fristen.',{groesse:11,farbe:GRAU}));
  t.push('</svg>');
  return t.join('\n');
}

// ---------- Abbildung 10: die Kette «so spät wie möglich» am Beispiel Fenster ----------
function kette(){
  const e=by.get('e_FE'),v=by.get('v_FE'),l=by.get('l_FE'),m=by.get('t204'),rf=by.get('m102'),dicht=by.get('m201');
  const bezug=m.start,woche=d=>tage(bezug,d)/7,ende=d=>woche(d)+1/7;
  const W0=-21,W1=5,L=330,RR=1000,x=w=>L+(w-W0)/(W1-W0)*(RR-L);
  const oben=74,h=44,hoehe=oben+4*h+112;
  const t=['<svg viewBox="0 0 1040 '+hoehe+'" role="img" aria-label="Kette einer Entscheidung am Beispiel Fenster: Entscheidung der Bauherrschaft am spätesten Tag, Vergabe, Werkplanung, Fertigung und Lieferung, dann die Montage nach dem Richtfest">',
    '<rect width="1040" height="'+hoehe+'" fill="#fff"/>'];
  const striche=[];for(let w=-20;w<=4;w+=2)striche.push('<path d="M'+z(x(w))+' '+(oben-14)+'V'+(oben+4*h)+'"/>');
  t.push('<g stroke="'+LINIE+'">'+striche.join('')+'</g>');
  t.push('<g font-size="11" fill="'+GRAU+'" text-anchor="middle">'+Array.from({length:13},(_,i)=>-20+2*i).map(w=>'<text x="'+z(x(w))+'" y="'+(oben-20)+'">'+(w<0?'−'+(-w):w)+'</text>').join('')+'</g>');
  t.push(text(RR,oben-36,'Wochen bis zur Montage',{groesse:11,farbe:GRAU,anker:'end'}));
  const zeilen=[
    {label:'Entscheidung der Bauherrschaft · Fenster',sub:'Profil, Farbe, Glas, Sonnenschutz',ms:e,farbe:FARBE.ag},
    {label:'Vergabe Fenster und Außentüren',sub:v.durationAT+' AT: Angebote, Prüfung, Zuschlag',bar:v,farbe:FARBE.arch},
    {label:'Werkplanung, Fertigung und Lieferung',sub:l.durationAT+' AT nach dem Zuschlag',bar:l,farbe:FARBE.bau,leicht:true},
    {label:'Fenster montieren',sub:m.durationAT+' AT, nach dem Richtfest',bar:m,farbe:FARBE.bau}
  ];
  const mitte=[];
  zeilen.forEach((r,i)=>{
    const y=oben+i*h;
    if(i%2===0)t.push('<rect x="20" y="'+y+'" width="1000" height="'+h+'" fill="#fafafa"/>');
    t.push(text(28,y+19,r.label,{groesse:12.5,farbe:TEXT,fett:true}));
    t.push(text(28,y+35,r.sub,{groesse:11,farbe:GRAU}));
    if(r.ms){const mx=x(woche(r.ms.start));t.push(raute(mx,y+22,9,r.farbe[1],r.farbe[1]));
      t.push(text(mx+14,y+18,'spätester Tag',{groesse:11.5,farbe:r.farbe[1],fett:true}));mitte.push([mx,y+22]);return}
    const x0=x(woche(r.bar.start)),x1=x(ende(r.bar.end));
    t.push('<rect x="'+z(x0)+'" y="'+(y+12)+'" width="'+z(x1-x0)+'" height="20" rx="4" fill="'+r.farbe[0]+'" stroke="'+r.farbe[1]+'"'+(r.leicht?' stroke-dasharray="6 4"':'')+'/>');
    mitte.push([x0,y+22,x1]);
  });
  // Verbindungen: Ende → Anfang (EA), als Pfeile.
  for(let i=1;i<mitte.length;i++){
    const a=mitte[i-1],b=mitte[i],xa=a.length===3?a[2]:a[0]+9;
    t.push('<path d="M'+z(xa)+' '+z(a[1])+'H'+z(Math.max(xa+4,b[0]-8))+'V'+z(b[1]-12)+'" fill="none" stroke="#5c636d" stroke-width="1.5"/>');
    t.push('<polygon points="'+z(Math.max(xa+4,b[0]-8)-4)+','+z(b[1]-17)+' '+z(Math.max(xa+4,b[0]-8)+4)+','+z(b[1]-17)+' '+z(Math.max(xa+4,b[0]-8))+','+z(b[1]-11)+'" fill="#5c636d"/>');
  }
  // Richtfest und Gebäude dicht als Bezug der Montage.
  const yM=oben+3*h;
  t.push(raute(x(woche(rf.start)),yM+22,7,TINTE));t.push(text(x(woche(rf.start))-10,yM+10,'Richtfest',{groesse:11,farbe:TINTE,fett:true,anker:'end'}));
  t.push(raute(x(woche(dicht.start)),yM+22,7,TINTE));t.push(text(x(woche(dicht.start)),yM+10,'Gebäude dicht',{groesse:11,farbe:TINTE,fett:true,anker:'middle'}));
  // Spielraum: früher entscheiden.
  const xe=x(woche(e.start)),yE=oben+22;
  t.push('<path d="M'+z(xe-150)+' '+yE+'H'+z(xe-14)+'" stroke="'+FARBE.ag[1]+'" stroke-width="1.5" stroke-dasharray="4 4"/>');
  t.push(text(xe-16,yE+17,'früher entscheiden: Spielraum',{groesse:11,farbe:FARBE.ag[1],anker:'end'}));
  const wochen=Math.round(tage(e.start,m.start)/7);
  t.push(text(28,hoehe-62,'Die Kette liegt so spät wie möglich: Der Tag der Entscheidung ist der späteste, an dem die Fenster noch rechtzeitig zur Montage kommen, hier rund '+wochen+' Wochen vorher.',{groesse:12,farbe:TINTE}));
  t.push(text(28,hoehe-44,'Später entschieden heißt später montiert; mit den Fenstern rücken «Gebäude dicht» und der Innenausbau. Früher entschieden schafft Spielraum.',{groesse:12,farbe:TINTE}));
  t.push(text(28,hoehe-22,'Muster Bauzeitenplan v0.1: Dauern aus der Vorlage. Wo das Aufmaß auf der Baustelle nötig ist (Schreiner, Innentüren, Glas, Metallbau, Naturstein),',{groesse:11,farbe:GRAU}));
  t.push(text(28,hoehe-8,'wartet die Fertigung zusätzlich auf den Baufortschritt.',{groesse:11,farbe:GRAU}));
  t.push('</svg>');
  return t.join('\n');
}

// ---------- Abbildung 11: die Bauherren-Ansicht mit einer erfundenen Kostenberechnung ----------
// Eine erfundene Villa (600 m² BGF, Holzbau über dem Keller), Beträge netto in Euro.
export const BEISPIEL_KB={schema:R.SCHEMA,ustProzent:'19',bezug:{BGF:'600'},
  katalog:['300','310','311','320','322','330','331','334','335','340','342','344','350','351','353','360','361','363','400','410','411','420','423','440','500','530','533','540','541','570','573','600','610']
    .map(kg=>({kg,titel:'KG '+kg})),
  positionen:[['311','Aushub',40000],['322','Bodenplatte',60000],['331','Außenwände UG Stahlbeton',90000],['331','Holzrahmen-Außenwand KVH',180000],
    ['351','Decke über UG Stahlbeton',50000],['351','Decke über EG Brettsperrholz',80000],['361','Dach Sparren GL24h',70000],['363','Biberschwanzdeckung',60000],
    ['363','Dachrinnen und Verblechungen Zink',18000],['334','Fenster Aluminium',150000],['335','Hinterlüftetes Putzsystem',90000],['342','Trockenbauwand GK',40000],
    ['353','Heizestrich',30000],['353','Parkett Eiche',50000],['353','Naturstein Kalkstein',70000],['344','Innentür flächenbündig',30000],['411','Abwasser',20000],
    ['423','Fußbodenheizung',30000],['440','Elektro',90000],['533','Terrasse',30000],['541','Stützwand Stahlbeton',25000],['573','Pflanzung',15000],['610','Küche',60000]]
    .map(([kg,titel,b],i)=>({id:'p'+i,kg,titel,modus:'betrag',betrag:String(b)}))};
function inline(svg){
  // Klassen der Bauherren-Ansicht als feste Attribute: die Abbildung braucht kein Stylesheet.
  const ATTR={'ba-monat':'fill="#fff"','ba-monat-b':'fill="#f6f7f8"','ba-mtext':'font-size="11" fill="'+GRAU+'"','ba-jahr':'font-size="12" font-weight="700" fill="'+TINTE+'"',
    'ba-jahrlinie':'stroke="#d3d4d2" stroke-width="1"','ba-achse':'stroke="#d3d4d2" stroke-width="1"','ba-gitter':'stroke="'+LINIE+'" stroke-width="1"',
    'ba-abschnitt':'font-size="13" font-weight="700" fill="'+TINTE+'"','ba-label':'font-size="13" fill="'+TEXT+'"','ba-planung':'fill="#cfd3d8"','ba-vergabe':'fill="#a08bd8"',
    'ba-bau':'fill="#2f9a63"','ba-block':'fill="#2f9a63"','ba-ms':'fill="'+TINTE+'"','ba-mslinie':'stroke="#9ca3af" stroke-width="1" stroke-dasharray="2 3"',
    'ba-mslabel':'font-size="11" fill="'+TINTE+'"','ba-saeule':'fill="#2f9a63"'};
  return svg.replace(/ class="([^"]+)"/g,(_,k)=>{const a=k.split(/\s+/).map(c=>ATTR[c]).filter(Boolean);
    // Bei «ba-monat ba-monat-b» gilt die zweite Füllung.
    return a.length?' '+(a.length>1&&/^fill=/.test(a[0])&&/^fill=/.test(a.at(-1))?a.at(-1):a.join(' ')):''});
}
// Der Beispielplan der Abbildungen 11 und 12: die erfundene Villa, Baubeginn 12.04.2027.
function beispiel(){
  const k=G.index(null),m=B.merkmale(BEISPIEL_KB,{R,G,katalog:k});
  const frei=C.parseNonWorkingDates(B.weihnachtspause(2026,2028)).dates;
  const {state}=B.erzeugen({muster:MUSTER,merkmale:m,katalog:k,baubeginn:'2027-04-12',frei,core:C,projekt:{number:'B-1',name:'Beispielvilla'},heute:'2026-12-08'});
  return {m,state};
}
const innen=s=>{const vb=s.match(/viewBox="0 0 (\d+) ([\d.]+)"/);return {b:Number(vb[1]),h:Number(vb[2]),inhalt:inline(s.replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,''))}};
function bauherr(){
  const {m,state}=beispiel();
  const lph5={id:'p5',phase:'LPH5',is_archived:false,state:{tasks:[{id:'x',start:'2026-11-02',end:'2027-03-02'}]}};
  const modell=A.modell({id:'b',phase:'LPH8',state},{plaene:[lph5],gewerkeCent:new Map([...m.gewerke].map(([c,g])=>[c,g.cent])),ustProzent:'19'});
  const ablauf=innen(A.svg(modell)),geld=innen(A.svgMittelabfluss(modell.mittelabfluss));
  const breite=ablauf.b,yGeld=36+ablauf.h+46,hoehe=yGeld+geld.h+40;
  const summe=Number(modell.mittelabfluss.summeBrutto)/100;
  return ['<svg viewBox="0 0 '+breite+' '+hoehe+'" role="img" aria-label="Bauherren-Ansicht als Schema mit Beispieldaten: Ablauf nach Monaten mit Gesamtablauf, Abschnitten und Meilensteinen, darunter der voraussichtliche Mittelabfluss je Monat">',
    '<rect width="'+breite+'" height="'+hoehe+'" fill="#fff"/>',
    text(20,24,'Ablauf nach Monaten',{groesse:15,farbe:TINTE,fett:true}),
    '<g transform="translate(0,36)">'+ablauf.inhalt+'</g>',
    text(20,yGeld-14,'Voraussichtlicher Mittelabfluss, brutto je Monat (zusammen '+summe.toLocaleString('de-DE',{maximumFractionDigits:0})+' €)',{groesse:15,farbe:TINTE,fett:true}),
    '<g transform="translate(0,'+yGeld+')">'+geld.inhalt+'</g>',
    text(20,hoehe-12,'Schema mit Beispieldaten: Villa mit 600 m² BGF, Baubeginn 12.04.2027. Im Office stehen hier die Zahlen der Kostenberechnung des Projekts.',{groesse:11,farbe:GRAU}),
    '</svg>'].join('\n');
}

// ---------- Abbildung 12: Terminentwicklung (Meilenstein-Trendanalyse) des Beispielplans ----------
// Zwei gesicherte Basispläne (15.01. und 20.04.2027) und der Stand am 15.07.2027; Richtfest, Gebäude dicht und Übergabe
// haben sich nach hinten verschoben, der Baubeginn ist erreicht.
function trend(){
  const {state}=beispiel();
  const verschoben=tage=>state.tasks.map(t=>{const d=tage[t.id]||0;
    const x=v=>{const z=new Date(v+'T00:00:00Z');z.setUTCDate(z.getUTCDate()+d);return z.toISOString().slice(0,10)};
    return {id:t.id,name:t.name,start:x(t.start),end:x(t.end)}});
  const jetzt=new Map(verschoben({m102:14,m201:21,m602:14}).map(t=>[t.id,t]));
  const st={...state,project:{...state.project,baselines:[
      {id:'BL-001',label:'Abgestimmt mit Bauherrschaft',recordedAt:'2027-01-15T09:00:00Z',tasks:verschoben({})},
      {id:'BL-002',label:'Vergabe Rohbau',recordedAt:'2027-04-20T09:00:00Z',tasks:verschoben({m102:7,m201:14,m602:7})}]},
    tasks:state.tasks.map(t=>({...t,start:jetzt.get(t.id).start,end:jetzt.get(t.id).end}))};
  const m=A.mta({state:st},{heute:'2027-07-15'});
  const bild=innen(A.svgMta(m));
  const breite=bild.b,y=62,hoehe=y+bild.h+40;
  const legende=m.reihen.map((r,i)=>{const lx=20+i*130;return '<circle cx="'+(lx+5)+'" cy="44" r="5" fill="'+r.farbe+'"/>'+text(lx+15,48,r.name,{groesse:12.5,farbe:TEXT})}).join('');
  return ['<svg viewBox="0 0 '+breite+' '+hoehe+'" role="img" aria-label="Terminentwicklung als Schema mit Beispieldaten: vier Meilensteine über zwei Basispläne und den heutigen Stand">',
    '<rect width="'+breite+'" height="'+hoehe+'" fill="#fff"/>',
    text(20,24,'Terminentwicklung',{groesse:15,farbe:TINTE,fett:true}),legende,
    '<g transform="translate(0,'+y+')">'+bild.inhalt+'</g>',
    text(20,hoehe-14,'Schema mit Beispieldaten: Stände 15.01., 20.04. und 15.07.2027. Waagrecht hält der Termin, steigend verschiebt er sich; erreichte Meilensteine enden auf der Diagonale.',{groesse:11,farbe:GRAU}),
    '</svg>'].join('\n');
}

export function abbildungen(){return {9:zeitraster(),10:kette(),11:bauherr(),12:trend()}}
export function einsetzen(html,abb=abbildungen()){
  for(const [n,svg] of Object.entries(abb)){
    const re=new RegExp('<!-- bz-abb-'+n+' -->[\\s\\S]*?<!-- /bz-abb-'+n+' -->');
    if(!re.test(html))throw Error('Marke fehlt: bz-abb-'+n);
    html=html.replace(re,()=>'<!-- bz-abb-'+n+' -->'+svg+'<!-- /bz-abb-'+n+' -->');
  }
  return html;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const datei=new URL('../../terminplan-hilfe.html',import.meta.url);
  const vorher=fs.readFileSync(datei,'utf8'),nachher=einsetzen(vorher);
  fs.writeFileSync(datei,nachher);
  console.log(vorher===nachher?'unverändert':'Abbildungen 9 bis 12 geschrieben');
}
