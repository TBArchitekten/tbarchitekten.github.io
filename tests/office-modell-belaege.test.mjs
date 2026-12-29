// Beläge am Modell (29.12.2026): Die Muster der Entscheidungsliste nennen ihre Zonen in Worten, das Modell kennt die Räume. Erfundene Räume, Texte und Preise.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const B=createRequire(import.meta.url)('../modell-belaege.js');
const raum=(nr,name,geschoss,flaeche,mehr={})=>({key:'k'+nr,nr,name,geschoss,flaeche,kategorie:'',zonen:[],aussen:false,...mehr});
const HAUS=[raum('0.01','Foyer','Erdgeschoss',118.4,{kategorie:'Öffentlich'}),raum('0.02','Theke/Ausgabe','Erdgeschoss',28.2,{kategorie:'Öffentlich'}),raum('0.03','Büro 1','Erdgeschoss',21.3),raum('0.04','Büro 2','Erdgeschoss',22.1),raum('0.05','Lager','Erdgeschoss',61),raum('0.06','WC Damen','Erdgeschoss',12.4,{kategorie:'Öffentlich'}),raum('0.07','WC Herren','Erdgeschoss',11.8),raum('0.08','Flur','Erdgeschoss',18.2),
  raum('1.01','Halle','1. Obergeschoss',240.5,{kategorie:'Öffentlich'}),raum('1.02','Technik','1. Obergeschoss',34),raum('1.03','Flur','1. Obergeschoss',9.5),raum('1.04','Terrasse','1. Obergeschoss',40,{aussen:true})];
const muster=(nr,code,name,strategie,zonen,flaeche,mehr={},optionen=[{id:'A',produkt_id:'p'+nr}])=>({id:'m'+nr,nr,daten:{thema:code+' · '+name,status:'vorbereitet',empfehlung:'A',optionen,muster:{code,bezeichnung:name,strategie,zonen,flaeche,kosten:'60–150 €/m²',...mehr}}});
const LISTE=[muster(1,'B1','Terrazzo','A','Öffentlich EG 140 · Theke/Ausgabe 28 m²; dazu die Treppen (30 m²)','147 m² ohne Treppen (V02)'),muster(2,'B1','Kunstharz','B','Öffentlich EG · Halle · Theke/Ausgabe','388 m²'),muster(3,'B2','Eiche','A','Halle 220 m² (Öffentlich OG)','220 m²'),muster(4,'B3','Linoleum','B','Büro 43 · Flur 18 m²','61 m²'),muster(5,'B4','Estrich geschliffen','A','Büro 43 · Flur 28 · Lager 61 m²','132 m²',{},[]),
  muster(6,'B5','Feinsteinzeug','AB','WC Damen 12 · WC Herren 12 m²','24 m²'),muster(7,'B6','Beschichtung','AB','Technik OG 34 m²; in Strategie B auch Lager 61 m²','34 m², in Strategie B 95 m²'),muster(8,'L1','Pendelleuchte','','Foyer','',{},[{id:'A',produkt_id:'licht'}])];
const PRODUKTE=[...[1,2,3,4,6,7].map(n=>({id:'p'+n,kategorie:'bodenbelag'})),{id:'licht',kategorie:'licht'}],M=B.belaege(LISTE,PRODUKTE),wer=(st,h=HAUS,m=M)=>Object.fromEntries([...B.ordne(h,m,st)].map(([k,x])=>[k.slice(1),x.m.code+' '+x.m.name]));
// Die Liste nach dem Speichern: je Muster ein Stück, wie es die Seite schreibt
const nach=(l,liste=LISTE)=>liste.map(q=>{const x=l.find(y=>y.id===q.id);if(!x)return q;const {id,...patch}=x;return {...q,daten:{...q.daten,muster:{...q.daten.muster,...patch}}}}),lies=l=>B.belaege(l,PRODUKTE);

test('Zonen aus dem Text eines Musters: Namen, Flächen, Geschoss, Strategie und was daneben steht, wie sie im Büro geschrieben werden',()=>{
  const z=t=>B.zonen(t).map(x=>[x.name,x.flaeche,x.geschoss,x.strategie,x.dazu?'dazu':'',x.ohne?'ohne':''].map(v=>v??'').join('|').replace(/\|+$/,''));
  assert.deepEqual(z('Foyer EG 1.211 · Theke/Ausgabe 28,5 m²; dazu die Treppen (95 m²)'),['Foyer|1211|eg','Theke/Ausgabe|28.5','Treppen|95|||dazu']);assert.deepEqual(z('Technik 1. OG 72 m²; in Strategie B auch Lager 134 · Büro 12 m²'),['Technik|72|1og','Lager|134||B','Büro|12||B'],'die Strategie gilt für ihren ganzen Abschnitt');
  assert.deepEqual(z('Halle 412,5 · Studio 48 m² (Öffentlich OG)'),['Halle|412.5|og','Studio|48|og'],'das Geschoss am Ende gilt für alle davor');assert.deepEqual(z('Technik 34 · Lager 61 m²; in Strategie B ohne Lager'),['Technik|34','Lager|61','Lager|||B||ohne']);
  assert.deepEqual(z('Zimmer 1 · Zimmer 2'),['Zimmer 1','Zimmer 2'],'ohne Quadratmeter gehört die Zahl zum Namen');assert.deepEqual(z('Zimmer 1 12 · Zimmer 2 14 m²'),['Zimmer 1|12','Zimmer 2|14']);assert.deepEqual(z('Wohnen, Essen und Küche im EG'),['Wohnen','Essen','Küche||eg']);assert.deepEqual(z(''),[]);
  assert.deepEqual([B.flaecheAus('1.166 m² ohne Treppen'),B.flaecheAus('78 m², in Strategie B 212 m²','A'),B.flaecheAus('78 m², in Strategie B 212 m²','B'),B.flaecheAus('offen')],[1166,78,212,null]);assert.deepEqual([B.preisAus('60–150 €/m²'),B.preisAus('ab 80,50 €/m²'),B.preisAus('auf Anfrage')],[[60,150],[80.5,80.5],null]);
});

test('Jeder Raum findet seinen Belag: der Name vor der Kategorie, das Geschoss zählt, je Strategie; was niemand nennt, bleibt ohne',()=>{
  assert.deepEqual(M.map(m=>m.code),['B1','B1','B2','B3','B4','B5','B6'],'die Leuchte ist kein Belag; Estrich ohne Produkt ist einer');assert.deepEqual(B.strategien(M),['A','B']);
  assert.deepEqual(wer('A'),{'0.01':'B1 Terrazzo','0.02':'B1 Terrazzo','0.03':'B4 Estrich geschliffen','0.04':'B4 Estrich geschliffen','0.05':'B4 Estrich geschliffen','0.06':'B5 Feinsteinzeug','0.07':'B5 Feinsteinzeug','0.08':'B4 Estrich geschliffen','1.01':'B2 Eiche','1.02':'B6 Beschichtung','1.03':'B4 Estrich geschliffen'});
  const b=wer('B');assert.equal(b['1.01'],'B1 Kunstharz');assert.equal(b['0.05'],'B6 Beschichtung','nur in B');assert.equal(b['0.03'],'B3 Linoleum');assert.equal(b['1.04'],undefined,'die Terrasse ist kein Innenraum');
  assert.deepEqual(B.bilanz(HAUS,M,'A').ohne,[]);assert.deepEqual(B.bilanz([...HAUS,raum('0.09','Garderobe','Erdgeschoss',9)],M,'A').ohne.map(r=>r.name),['Garderobe']);
  // Mehrzahl, Raumnummern, zusammengesetzte Namen; genauer geht vor
  const h=[raum('2.01','Bad','2. Obergeschoss',8),raum('2.02','Archiv','2. Obergeschoss',15),raum('2.03','Teeküche','2. Obergeschoss',6),raum('2.04','Küche','2. Obergeschoss',12)],eins=lies([muster(1,'B1','Fliesen','','Bäder · 2.02 · Küche','')]),zwei=lies([muster(1,'B1','Fliesen','','Bäder · Küche',''),muster(2,'B2','Lino','','Teeküche','')]);
  assert.deepEqual(Object.keys(wer('',h,eins)),['2.01','2.02','2.03','2.04']);assert.deepEqual(B.strategien(eins),['']);assert.deepEqual(wer('',h,zwei),{'2.01':'B1 Fliesen','2.03':'B2 Lino','2.04':'B1 Fliesen'});
  // Nennen zwei Muster denselben Raum, steht es da; «in Strategie B ohne» nimmt ihn heraus.
  const doppelt=lies([...LISTE,muster(9,'B7','Teppich','A','Büro','')]);assert.deepEqual(B.bilanz(HAUS,doppelt,'A').doppelt.map(r=>r.name),['Büro 1','Büro 2']);assert.deepEqual(B.bilanz(HAUS,M,'A').doppelt,[]);
  const ohne=lies([muster(1,'B1','Lino','AB','Büro · Lager; in Strategie B ohne Lager','')]);assert.deepEqual([wer('A',HAUS,ohne)['0.05'],wer('B',HAUS,ohne)['0.05']],['B1 Lino',undefined]);
});

test('Die Bilanz: Fläche im Modell gegen die Liste, was sie daneben nennt für sich, Kosten von bis',()=>{
  const z=(c,h=HAUS)=>B.bilanz(h,M,'A').zeilen.find(x=>x.m.code===c);assert.deepEqual([z('B1').flaeche,z('B1').liste,z('B1').anders,z('B1').kosten],[146.6,147,false,[8796,21990]]);assert.deepEqual([z('B2').flaeche,z('B2').liste,z('B2').anders],[240.5,220,true]);assert.equal(z('B5').anders,false);
  const mit=z('B1',[...HAUS,raum('0.10','Treppenhaus','Erdgeschoss',14)]);assert.deepEqual([mit.flaeche,mit.dazu,mit.anders,mit.raeume.map(r=>r.name)],[146.6,14,false,['Foyer','Theke/Ausgabe','Treppenhaus']],'die Liste rechnet die Treppen für sich');
});

test('Einen Raum am Modell umziehen: gemerkt wird nur, was der Text nicht sagt, je Strategie; zurück heißt vergessen',()=>{
  const l=B.setze(HAUS,M,'A','k0.05','m7');assert.deepEqual(l,[{id:'m7',raeume:{A:{mit:['k0.05|0.05 Lager']}}}]);const n1=nach(l),neu=lies(n1);
  assert.equal(wer('A',HAUS,neu)['0.05'],'B6 Beschichtung');assert.equal(B.ordne(HAUS,neu,'A').get('k0.05').wie,'hand');assert.deepEqual({...wer('A',HAUS,neu),'0.05':''},{...wer('A'),'0.05':''},'alles andere bleibt');assert.deepEqual(wer('B',HAUS,neu),wer('B'),'die andere Strategie auch');
  // Bekommt ein Raum in Archicad eine neue Kennung, helfen seine Nummer und sein Name; ein neuer Raum folgt weiter dem Text.
  assert.equal(wer('A',HAUS.map(r=>r.nr==='0.05'?{...r,key:'kneu'}:r),neu).neu,'B6 Beschichtung');assert.equal(wer('A',[...HAUS,raum('0.11','Lager Ost','Erdgeschoss',7)],neu)['0.11'],'B4 Estrich geschliffen');
  assert.deepEqual(B.setze(HAUS,neu,'A','k0.05','m5'),[{id:'m7',raeume:{}}],'zurück, wie der Text es sagt');assert.deepEqual(B.setze(HAUS,M,'A','k0.05','m5'),[],'nichts geändert');
  // Ohne Belag: jedes Muster, dessen Text ihn nennt, lässt ihn aus.
  const weg=lies(nach(B.setze(HAUS,M,'A','k0.05','')));assert.equal(wer('A',HAUS,weg)['0.05'],undefined);assert.deepEqual(B.bilanz(HAUS,weg,'A').ohne.map(r=>r.name),['Lager']);assert.deepEqual(B.setze(HAUS,weg,'A','k0.05','m5'),[{id:'m5',raeume:{}}]);
  // Ein Raum außen bekommt einen, wenn man ihn wählt.
  assert.equal(wer('A',HAUS,lies(nach(B.setze(HAUS,M,'A','k1.04','m7'))))['1.04'],'B6 Beschichtung');
});

test('Zonen und Flächen für die Liste: in ihren Worten und ihrer Reihenfolge, mit den Maßen des Modells, und wieder genauso gelesen',()=>{
  const f=(c,m=M,o)=>B.fuerListe(HAUS,m,m.find(x=>x.code===c),o);assert.deepEqual(f('B1',M,{stand:'20.12.2026'}),{zonen:'Öffentlich EG 118 · Theke/Ausgabe 28 m²; dazu Treppen (30 m²)',flaeche:'147 m² ohne Treppen (Modell 20.12.2026)',fehlt:[]});assert.deepEqual(f('B6'),{zonen:'Technik OG 34 m²; in Strategie B auch Lager 61 m²',flaeche:'34 m², in Strategie B 95 m²',fehlt:[]});
  assert.deepEqual(B.abweichend(HAUS,M).map(x=>x.m.code),['B2','B3'],'nur, wo Fläche oder Räume andere sind');assert.deepEqual(B.abweichend(HAUS,M).map(x=>x.neu.zonen),['Halle 241 m²','Büro 43 · Flur 28 m²'],'B3 hat den Flur im Obergeschoss vergessen');
  // Nach einem Umzug nennen beide Muster ihre Räume neu; danach stimmen Text und Modell überein.
  const neu=lies(nach(B.setze(HAUS,M,'A','k0.05','m7'))),l=B.abweichend(HAUS,neu);assert.deepEqual(l.map(x=>[x.m.code,x.neu.zonen,x.neu.flaeche]),[['B2','Halle 241 m²','241 m²'],['B3','Büro 43 · Flur 28 m²','71 m²'],['B4','Büro 43 · Flur 28 m²','71 m²'],['B6','Technik OG 34 · Lager 61 m²','95 m²']]);
  const fertig=lies(nach(l.map(({m,neu})=>({id:m.id,zonen:neu.zonen,flaeche:neu.flaeche})),nach(B.setze(HAUS,M,'A','k0.05','m7'))));assert.deepEqual(B.abweichend(HAUS,fertig),[]);assert.deepEqual(wer('A',HAUS,fertig),wer('A',HAUS,neu));assert.deepEqual(wer('B',HAUS,fertig),wer('B',HAUS,neu));
  // Was die Liste nicht nennt, kommt mit seinem Namen dazu, gleiche Namen mit dem Geschoss; was es im Modell nicht gibt, wird genannt.
  const frei=lies([muster(1,'B1','Lino','','Vorraum 3 m²','3 m²')]),alles=['k0.08','k1.03','k0.05'].reduce((a,k)=>lies(nach(B.setze(HAUS,a.m,'',k,'m1'),a.l))&&{l:nach(B.setze(HAUS,a.m,'',k,'m1'),a.l),m:lies(nach(B.setze(HAUS,a.m,'',k,'m1'),a.l))},{l:[muster(1,'B1','Lino','','Vorraum 3 m²','3 m²')],m:frei});
  assert.deepEqual(B.fuerListe(HAUS,alles.m,alles.m[0]),{zonen:'Lager 61 · Flur EG 18 · Flur 1. OG 10 m²',flaeche:'89 m²',fehlt:['Vorraum']});
  // Weniger Räume in der zweiten Strategie
  const ab=lies([muster(1,'B1','Lino','AB','Büro · Lager',''),muster(2,'B2','Estrich','B','','')]),b=lies(nach(B.setze(HAUS,ab,'B','k0.05','m2'),[muster(1,'B1','Lino','AB','Büro · Lager',''),muster(2,'B2','Estrich','B','','')]));assert.deepEqual([B.fuerListe(HAUS,b,b[0]).zonen,B.fuerListe(HAUS,b,b[0]).flaeche],['Büro 43 · Lager 61 m²; in Strategie B ohne Lager','104 m², in Strategie B 43 m²']);
});
