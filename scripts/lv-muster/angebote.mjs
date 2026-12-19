// TBA Office · Muster-Angebote (GAEB X84) zu den Muster-LVs (19.12.2026, Claude): erfundene Bieter für den Preisspiegel
// je Position. Jedes Angebot ist das bepreiste Muster-LV mal einem Faktor je Bieter und Position; dazu, mit Absicht, die
// Fälle, die der Preisspiegel finden soll:
//   VE 05 · Muster-Bieter A: vollständig und richtig gerechnet.
//           Muster-Bieter B: ein Rechenfehler (Gesamtbetrag einer Position mit 11 statt 12 Stück), Nachlass 2 % in der Datei.
//           Muster-Bieter C: Mischkalkulation (Baustelleneinrichtung, Schutz, Anschluss innen hoch; Festverglasung und
//                            Hebe-Schiebe-Tür niedrig), ein Nullpreis.
//           Muster-Bieter D: eine Menge geändert, eine Position ohne Preis (unvollständig).
//   VE 16 · Muster-Bieter E, F, G: vollständig; F liegt mehr als 10 % unter dem nächsten Angebot.
// Datum der Dateien: die Angebotsabgabe der VE im Muster-Vergabeterminplan. Bieter, Adressen und Preise sind erfunden.
// Aufruf von Hand: node scripts/lv-muster/angebote.mjs <ordner> (schreibt die .x84-Dateien und index.json; nie von Hand).
import {createRequire} from 'node:module';
import {MUSTER} from './muster.mjs';
import {MUSTER as VERGABE} from '../vergabe/muster.mjs';
const require=createRequire(import.meta.url);
const L=require('../../lv-kern.js'),V=require('../../vergabe.js');

const ADRESSE={strasse:'Beispielweg 1',plz:'00000',ort:'Musterstadt'};
// Abweichung je Position, damit nicht jede Position genau den Faktor hat (in Prozent, deterministisch).
const streuung=(i,a,m)=>(((i+1)*a)%m-Math.floor(m/2))/100;
const BIETER={
  '05':[
    {name:'Muster-Bieter A',faktor:0.97,a:37,m:11},
    {name:'Muster-Bieter B',faktor:1.04,a:53,m:9,rechenfehler:{oz:'02.0020',menge:'11'},nachlassProzent:'2'},
    {name:'Muster-Bieter C',faktor:0.95,a:29,m:7,je:{'01.0010':2.3,'01.0040':2.0,'05.0010':1.7,'02.0030':0.6,'03.0020':0.62,'06.0030':0}},
    {name:'Muster-Bieter D',faktor:1.09,a:41,m:9,menge:{oz:'05.0030',menge:'200'},ohnePreis:'06.0020'}
  ],
  '16':[
    {name:'Muster-Bieter E',faktor:1.03,a:31,m:7},
    {name:'Muster-Bieter F',faktor:0.86,a:43,m:7},
    {name:'Muster-Bieter G',faktor:1.11,a:47,m:9}
  ]
};
// Einheitspreise wie in Angeboten üblich: ab 100 € ganze Euro, ab 10 € auf 10 Cent, darunter auf Cent.
function preis(ep,f){
  const x=Number(ep)*f;
  const r=x>=100?Math.round(x):x>=10?Math.round(x*10)/10:Math.round(x*100)/100;
  return L.dezimal(r.toFixed(2));
}
const ersetze=(xml,alt,neu)=>{
  const n=xml.split(alt).length-1;
  if(n!==1)throw new Error('Muster-Angebot: «'+alt+'» kommt '+n+'-mal vor.');
  return xml.replace(alt,neu);
};

function angebot(lv,b,datum){
  const st=JSON.parse(JSON.stringify(lv));
  let i=0;
  for(const {position:p,oz} of L.allePositionen(st)){
    const f=b.je&&oz in b.je?b.je[oz]:b.faktor*(1+streuung(i,b.a,b.m));
    p.ep=preis(p.ep,f);i++;
    if(b.rechenfehler?.oz===oz)p.menge=b.rechenfehler.menge;
    if(b.menge?.oz===oz)p.menge=b.menge.menge;
  }
  let xml=L.gaebSchreiben(st,{phase:'X84',datum,bieter:{name:b.name,...ADRESSE}});
  const q=t=>'<Qty>'+L.text(L.skaliert(L.dezimal(t),3),3)+'</Qty>';
  // Rechenfehler: die Summen sind mit dem falschen Gesamtbetrag gerechnet, die Menge in der Datei ist wieder die des LV.
  if(b.rechenfehler){
    const p=[...L.allePositionen(lv)].find(x=>x.oz===b.rechenfehler.oz).position;
    xml=ersetze(xml,q(b.rechenfehler.menge),q(p.menge));
  }
  if(b.ohnePreis){
    const p=[...L.allePositionen(st)].find(x=>x.oz===b.ohnePreis).position;
    const m=xml.match(new RegExp(q(p.menge).replace(/\./g,'\\.')+'<UP>[^<]*</UP><IT>[^<]*</IT>','g'))||[];
    if(m.length!==1)throw new Error('Muster-Angebot: Position '+b.ohnePreis+' nicht eindeutig.');
    xml=xml.replace(m[0],q(p.menge));
  }
  if(b.nachlassProzent){
    const m=xml.match(/(<BoQInfo>.*<Totals><Total>)([^<]+)(<\/Total>)(<\/Totals><\/BoQInfo>)/);
    if(!m)throw new Error('Muster-Angebot: Summe nicht gefunden.');
    const total=L.skaliert(m[2],2),nach=total-(total*BigInt(Math.round(Number(b.nachlassProzent)*100))*2n+10000n)/20000n;
    xml=xml.replace(m[0],m[1]+m[2]+m[3]+'<DiscountPcnt>'+b.nachlassProzent+'</DiscountPcnt><TotAfterDisc>'+L.text(nach)+'</TotAfterDisc>'+m[4]);
  }
  return xml;
}

const abgabe=Object.fromEntries(V.uebersicht(VERGABE).map(u=>[u.ve,u.angebotsabgabe]));
export const ANGEBOTE=MUSTER.lvs.flatMap(lv=>(BIETER[lv.ve]||[]).map(b=>{
  const datum=abgabe[lv.ve];
  if(!/^\d{4}-\d{2}-\d{2}$/.test(datum||''))throw new Error('Keine Angebotsabgabe für VE '+lv.ve+' im Muster-Vergabeterminplan.');
  return {ve:lv.ve,datei:'VE'+lv.ve+'_'+b.name.replace(/\s+/g,'-')+'.x84',bieter:b.name,datum,xml:angebot(lv,b,datum)};
}));
export const INDEX={id:'tba-lv-muster-angebote',version:'0.1',stand:'2026-12-19',
  hinweis:'Erfundene Angebote zu den Muster-LVs, mit Absicht mit Fehlern und Auffälligkeiten für den Preisspiegel. Bieter, Adressen und Preise sind erfunden.',
  angebote:ANGEBOTE.map(({ve,datei,bieter,datum})=>({ve,datei,bieter,datum}))};

if(process.argv[1]&&process.argv[2]&&import.meta.url===(await import('node:url')).pathToFileURL((await import('node:path')).resolve(process.argv[1])).href){
  const fs=await import('node:fs'),path=await import('node:path');
  const ziel=process.argv[2];fs.mkdirSync(ziel,{recursive:true});
  for(const a of ANGEBOTE)fs.writeFileSync(path.join(ziel,a.datei),a.xml);
  fs.writeFileSync(path.join(ziel,'index.json'),JSON.stringify(INDEX,null,1)+'\n');
  console.log(ANGEBOTE.length,'Angebote nach',ziel);
}
