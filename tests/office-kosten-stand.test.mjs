// Kostenberechnung: Art der Kostenermittlung, Stände vergleichen, worauf die Summe beruht (kosten-stand.js, 23.12.2026). Erfundene Zahlen.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),R=require('../kosten-rechnen.js'),S=require('../kosten-stand.js');

const katalog=[['300','Bauwerk'],['330','Außenwände'],['331','Tragende Außenwände'],['334','Fenster'],['350','Decken'],['353','Deckenbeläge'],['400','Technik'],['410','Wasser'],['420','Heizung']].map(([kg,titel])=>({kg,titel}));
const pos=(id,kg,titel,menge,ep,mehr={})=>({id,kg,titel,modus:'menge',menge:String(menge),einheit:'m²',mengenquelle:{art:'manuell'},kennwert:{art:'angebot',wert:String(ep),fundstelle:'Angebot A',...(mehr.kennwert||{})},...Object.fromEntries(Object.entries(mehr).filter(([k])=>k!=='kennwert'))});
const pausch=(id,kg,titel,betrag,mehr={})=>({id,kg,titel,modus:'betrag',betrag:String(betrag),kennwert:{art:'fachplanung',fundstelle:'Kostenbeitrag'},...mehr});
const stand=(positionen,mehr={})=>({schema:R.SCHEMA,norm:'DIN 276',ustProzent:'19',kostenstand:'2026-Q4',katalog,gruppen:{},positionen,indizes:[],...mehr});
const satz=(z,r)=>S.satz(z,r).replace(/\u202f/g,' ');
const summe=liste=>liste.reduce((x,z)=>x+z,0n),kopie=x=>structuredClone(x);

test('Art der Kostenermittlung: ohne Eintrag wie bisher die Kostenberechnung der LPH 3',()=>{
  assert.equal(S.stufe({}).name,'Kostenberechnung');assert.equal(S.stufe({}).phase,'Leistungsphase 3');assert.equal(S.stufe(null).key,'berechnung');
  assert.equal(S.stufe({stufe:'fortschreibung'}).name,'Kostenfortschreibung');assert.equal(S.stufe({stufe:'quatsch'}).key,'berechnung');
  assert.equal(new Set(S.STUFEN.map(x=>x.key)).size,S.STUFEN.length);
});

test('Mengen und Preise: jede Ursache für sich, zusammen der ganze Unterschied',()=>{
  const alt=stand([pos('f','334','Fenster',120,1150),pos('w','331','Wand',400,210),pausch('h','420','Heizung',60000)]),neu=kopie(alt);
  neu.positionen[0].menge='132';neu.positionen[0].kennwert.wert='1210';neu.positionen[1].menge='410';neu.positionen[2].betrag='66000';
  const v=S.vergleiche(alt,neu,{R}),u=Object.fromEntries(v.ursachen.map(x=>[x.key,x.cent]));
  assert.equal(u.menge,(12n*1150n+10n*210n)*100n);assert.equal(u.preis,(132n*60n+6000n)*100n);assert.equal(u.neu,undefined);
  assert.equal(v.deltaCent,summe(v.ursachen.map(x=>x.cent)));assert.equal(v.deltaCent,summe(v.positionen.map(x=>x.deltaCent)));
  assert.deepEqual(v.positionen.map(z=>[z.id,z.art]),[['f','beides'],['h','pauschale'],['w','menge']],'die größte Änderung zuerst');
  assert.equal(satz(v.positionen[0],R),'Menge 120 → 132 m² (+13.800 €), Preis 1.150,00 → 1.210,00 €/m² (+7.920 €)');
  assert.equal(satz(v.positionen[1],R),'Pauschale 60.000 € → 66.000 €');assert.equal(satz(v.positionen[2],R),'Menge 400 → 410 m²');
  assert.deepEqual(v.gruppen.filter(g=>g.ebene===1).map(g=>[g.kg,g.deltaCent]),[['300',(13800n+7920n+2100n)*100n],['400',600000n]]);
  assert.equal(v.prozent,Number(R.teile(v.deltaCent*10000n,v.alt.cent))/100);
});

test('Neu, entfallen, wieder dabei, erstmals mit Betrag; Unverändertes wird nur gezählt',()=>{
  const alt=stand([pos('a','331','Wand',100,200),pos('b','353','Parkett',80,180),pos('c','334','Rollladen',1,5000,{status:'entfaellt'}),pos('d','410','Bad',1,'')]);
  const neu=stand([pos('a','331','Wand',100,200),pos('c','334','Rollladen',1,5000),pos('d','410','Bad',1,9000),pos('e','353','Fliesen',20,110)]);
  const v=S.vergleiche(alt,neu,{R}),art=Object.fromEntries(v.positionen.map(z=>[z.id,z.art]));
  assert.deepEqual(art,{b:'weg',d:'ansatz',c:'wieder',e:'neu'});assert.equal(v.gleich,1);
  assert.deepEqual(v.ursachen,[{key:'neu',titel:'Neu oder erstmals mit Betrag',cent:(5000n+9000n+2200n)*100n},{key:'weg',titel:'Entfallen',cent:-1440000n}]);
  assert.deepEqual(['b','c','d','e'].map(id=>satz(v.positionen.find(z=>z.id===id),R)),['entfallen','wieder dabei','erstmals mit Betrag','neu']);
  // Entfällt die ganze Kostengruppe, entfallen auch ihre Positionen.
  const weg=kopie(alt);weg.gruppen={'300':{status:'entfaellt'}};
  assert.equal(S.vergleiche(alt,weg,{R}).ursachen[0].cent,-(20000n+14400n)*100n);
});

test('Baupreisindex und Grundlagen stehen für sich: Das hat niemand entschieden',()=>{
  const indizes=[{quartal:'2026-Q2',wert:'140'},{quartal:'2026-Q4',wert:'147'}],bki=id=>pos(id,'331','Wand',100,200,{kennwert:{art:'bki',brutto:false,regional:false,kostenstand:'2026-Q2',fundstelle:'BKI'}});
  const alt=stand([bki('a'),pos('b','334','Fenster',10,1000)],{kostenstand:'2026-Q2',indizes}),neu=kopie(alt);neu.kostenstand='2026-Q4';neu.positionen[0].menge='110';
  const v=S.vergleiche(alt,neu,{R});
  assert.deepEqual(v.ursachen,[{key:'grundlage',titel:'Baupreisindex und Grundlagen',cent:100000n},{key:'menge',titel:'Mengen',cent:210000n}]);
  assert.equal(satz(v.positionen[0],R),'Menge 100 → 110 m² (+2.100 €), Index und Grundlagen (+1.000 €)');
  assert.equal(v.alt.kostenstand,'2026-Q2');assert.equal(v.neu.kostenstand,'2026-Q4');
});

test('Dieselbe Position unter neuer Kennung wird wiedererkannt, Zweideutiges nicht; ein Umzug in eine andere Kostengruppe steht da',()=>{
  const alt=stand([pos('x1','334','Fenster Holz',10,1000),pos('x2','331','Wand',5,100),pos('x3','331','Wand',7,100)]);
  const neu=stand([pos('y1','334','fenster  holz',12,1000),pos('y2','331','Wand',5,100),pos('y3','331','Wand',7,100)]);
  const v=S.vergleiche(alt,neu,{R});
  assert.equal(v.positionen.find(z=>z.kg==='334').art,'menge');assert.equal(v.deltaCent,200000n);
  assert.deepEqual(v.positionen.filter(z=>z.kg==='331').map(z=>z.art).sort(),['neu','neu','weg','weg']);assert.equal(summe(v.ursachen.map(x=>x.cent)),v.deltaCent);
  const um=kopie(alt);um.positionen[0].kg='353';const w=S.vergleiche(alt,um,{R});
  assert.equal(w.deltaCent,0n);assert.equal(satz(w.positionen[0],R),'aus KG 334');assert.deepEqual(w.gruppen.filter(g=>g.ebene===2).map(g=>[g.kg,g.deltaCent]),[['330',-1000000n],['350',1000000n]]);
});

test('Zufällige Stände: Ursachen, Positionen und Kostengruppen ergeben immer genau den Unterschied',()=>{
  let z=7;const w=n=>{z=(z*1103515245+12345)%2147483648;return z%n};
  const kgs=['331','334','353','410','420'],indizes=[{quartal:'2025-Q4',wert:'131.3'},{quartal:'2026-Q3',wert:'141.7'}];
  const zufall=()=>{const kg=kgs[w(5)],id='p'+w(14);const p=w(4)?pos(id,kg,'Teil '+w(6),(w(90000)/100).toFixed(2),(w(300000)/100).toFixed(2),{kennwert:{art:['bki','angebot','annahme','ki','heinze'][w(5)],kostenstand:['','2025-Q4','2026-Q3'][w(3)]}}):pausch(id,kg,'Teil '+w(6),(w(5000000)/100).toFixed(2));if(!w(9))p.status='entfaellt';if(!w(11))delete p.menge;return p};
  const einer=()=>{const m=new Map();for(let i=0;i<3+w(12);i++){const p=zufall();m.set(p.id,p)}return stand([...m.values()],{kostenstand:['2025-Q4','2026-Q3','2026-Q4'][w(3)],indizes,regionalfaktor:{wert:w(2)?'1.043':''},zuschlag:{wert:w(2)?'15':''},gruppen:w(6)?{}:{'410':{status:'entfaellt'}}})};
  for(let i=0;i<400;i++){
    const a=einer(),b=w(2)?einer():(()=>{const k=kopie(a);for(const p of k.positionen){if(!w(3))p.menge=(w(90000)/100).toFixed(2);if(!w(3)&&p.modus==='menge')p.kennwert.wert=(w(300000)/100).toFixed(2);if(!w(8))p.einheit='St';if(!w(9))p.modus=p.modus==='betrag'?'menge':'betrag'}k.kostenstand='2026-Q4';return k})();
    const v=S.vergleiche(a,b,{R}),e=R.berechne(a).gesamt.bekanntCent,f=R.berechne(b).gesamt.bekanntCent;
    assert.equal(v.deltaCent,f-e);assert.equal(summe(v.ursachen.map(x=>x.cent)),v.deltaCent,'Ursachen '+i);assert.equal(summe(v.positionen.map(x=>x.deltaCent)),v.deltaCent,'Positionen '+i);
    assert.equal(summe(v.gruppen.filter(g=>g.ebene===1).map(g=>g.deltaCent)),v.deltaCent,'Kostengruppen '+i);
    for(const p of v.positionen)assert.ok(satz(p,R),'jede Zeile sagt, was anders ist: '+JSON.stringify(p,(k,x)=>typeof x==='bigint'?String(x):x));
  }
});

test('Worauf die Summe beruht: Annahmen, davon Preise allein von der KI',()=>{
  const st=stand([pos('a','331','Wand',100,300),pos('b','334','Fenster',10,1000,{kennwert:{art:'annahme',fundstelle:''}}),pos('c','353','Parkett',50,200,{kennwert:{art:'ki',fundstelle:''}}),pos('d','353','Rest',1,100,{kennwert:{art:'ki'},status:'entfaellt'})]);
  const g=S.grundlage(st,{R});
  assert.equal(g.summeCent,5000000n);assert.deepEqual(g.teile.map(t=>[t.art,t.prozent]).sort(),[['angebot',60],['annahme',20],['ki',20]]);assert.equal(g.angenommen,40);assert.equal(g.kiAnzahl,1);assert.equal(g.kiCent,1000000n);
  assert.deepEqual(S.grundlage(stand([]),{R}),{summeCent:0n,teile:[],angenommenCent:0n,angenommen:0,uebernommenCent:0n,uebernommen:0,kiCent:0n,kiAnzahl:0});
  // Aus dem alten Büro-Excel: «Annahme TBA» steht dort nur, weil niemand mehr weiß, woher der Preis kam. Das heißt anders.
  const alt=S.grundlage(stand([pos('a','331','Wand',100,300,{kennwert:{art:'annahme',fundstelle:'Zeile 45'}}),pos('b','334','Fenster',10,1000,{kennwert:{art:'annahme',fundstelle:'Kosten alt.xlsx, Zeile 12: 3 St'}}),pos('c','353','Parkett',50,200,{kennwert:{art:'annahme',fundstelle:'Schätzung Büro'}}),pos('d','353','Rest',10,1000,{kennwert:{art:'angebot',fundstelle:'Zeile 9'}})]),{R});
  assert.equal(alt.uebernommen,66.7);assert.equal(alt.angenommen,16.7);assert.equal(alt.uebernommenCent+alt.angenommenCent,5000000n);
  assert.deepEqual(S.herkunftSaetze(alt,R).map(x=>x.replace(/\u202f/g,' ')),['66,7 % der Summe sind aus einer früheren Kostenberechnung übernommen; woher die Preise kommen, steht dort nicht.','16,7 % der Summe sind Annahmen.']);
});

test('Vor der Abgabe: rechnerisch vollständig heißt nicht geprüft; die KI bestätigt nichts',()=>{
  const st=stand([pos('a','331','Wand',100,300),pos('b','334','Fenster',10,1000,{kennwert:{art:'ki',fundstelle:''}}),pos('c','353','Parkett',10,100,{kennwert:{art:'bki',kostenstand:'2020-Q1',fundstelle:'BKI'}}),pausch('h','410','Wasser',9000),pausch('i','420','Heizung',9000)],
    {klaerungen:[{id:'k1',frage:'?',status:'offen'},{id:'k2',status:'geklaert'}]});
  const e=R.berechne(st),p=S.pruefung(st,{R});
  assert.equal(e.gesamt.vollstaendig,true,'alle Felder sind gefüllt');assert.equal(p.vorlaeufig,false);assert.equal(p.kiAnzahl,1);assert.equal(p.klaerungen,1);
  const t=S.saetze(p,R).map(x=>x.replace(/\u202f/g,' '));
  assert.ok(t.includes('1 Frage ist noch zu klären.'));assert.ok(t.some(x=>/^1 Preis stammt allein von der KI \(10\.000 €\); bestätigt hat ihn noch niemand\.$/.test(x)));assert.ok(t.some(x=>/Baupreisindex für einen Kostenstand fehlt: betrifft 1 Position\./.test(x)),t.join(' | '));
  assert.deepEqual(Object.keys(S.pruefungKurz(p)),['vorlaeufig','geklaert','kostengruppen','offen','klaerungen','annahmen_prozent','uebernommen_prozent','ki_preise']);
  assert.deepEqual(S.saetze(S.pruefung(stand([pos('a','331','Wand',1,1),pos('b','334','F',1,1),pos('c','353','P',1,1),pausch('h','410','W',1),pausch('i','420','H',1)]),{R}),R),[]);
});
