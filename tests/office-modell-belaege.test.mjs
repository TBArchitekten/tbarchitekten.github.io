// Beläge am Modell (29.12.2026): Die Muster der Entscheidungsliste nennen ihre Zonen in Worten, das Modell kennt die Räume. Erfundene Räume, Texte und Preise.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const B=createRequire(import.meta.url)('../modell-belaege.js');
const raum=(nr,name,geschoss,flaeche,mehr={})=>({key:'k'+nr,nr,name,geschoss,flaeche,kategorie:'',zonen:[],aussen:false,...mehr});
const HAUS=[raum('0.01','Empfang','Erdgeschoss',52.4,{kategorie:'Patienten'}),raum('0.02','Warten/Garderobe','Erdgeschoss',26.2,{kategorie:'Patienten'}),raum('0.03','Praxisraum 1','Erdgeschoss',17.3),raum('0.04','Praxisraum 2','Erdgeschoss',19.1),raum('0.05','Archiv','Erdgeschoss',24),raum('0.06','WC Gäste','Erdgeschoss',5.4,{kategorie:'Patienten'}),raum('0.07','WC Personal','Erdgeschoss',4.8),raum('0.08','Gang','Erdgeschoss',14.2),
  raum('1.01','Saal','1. Obergeschoss',96.5,{kategorie:'Patienten'}),raum('1.02','Labor','1. Obergeschoss',22),raum('1.03','Gang','1. Obergeschoss',7.5),raum('1.04','Dachterrasse','1. Obergeschoss',30,{aussen:true})];
const muster=(nr,code,name,strategie,zonen,flaeche,mehr={},optionen=[{id:'A',produkt_id:'p'+nr}])=>({id:'m'+nr,nr,daten:{thema:code+' · '+name,status:'vorbereitet',empfehlung:'A',optionen,muster:{code,bezeichnung:name,strategie,zonen,flaeche,kosten:'70–110 €/m²',...mehr}}});
const LISTE=[muster(1,'F1','Naturstein','A','Patienten EG 70 · Warten/Garderobe 26 m²; dazu die Treppen (12 m²)','79 m² ohne Treppen (V02)'),muster(2,'F1','Kautschuk','B','Patienten EG · Saal · Warten/Garderobe','175 m²'),muster(3,'F2','Esche','A','Saal 85 m² (Patienten OG)','85 m²'),muster(4,'F3','Teppich','B','Praxisraum 36 · Gang 14 m²','50 m²'),muster(5,'F4','Vinyl','A','Praxisraum 36 · Gang 22 · Archiv 24 m²','82 m²',{},[]),
  muster(6,'F5','Fliesen','AB','WC Gäste 5 · WC Personal 5 m²','10 m²'),muster(7,'F6','Sichtestrich','AB','Labor OG 22 m²; in Strategie B auch Archiv 24 m²','22 m², in Strategie B 46 m²'),muster(8,'W1','Wandleuchte','','Empfang','',{},[{id:'A',produkt_id:'licht'}])];
const PRODUKTE=[...[1,2,3,4,6,7].map(n=>({id:'p'+n,kategorie:'bodenbelag'})),{id:'licht',kategorie:'licht'}],M=B.belaege(LISTE,PRODUKTE),wer=(st,h=HAUS,m=M)=>Object.fromEntries([...B.ordne(h,m,st)].map(([k,x])=>[k.slice(1),x.m.code+' '+x.m.name]));
// Die Liste nach dem Speichern: je Muster ein Stück, wie es die Seite schreibt
const nach=(l,liste=LISTE)=>liste.map(q=>{const x=l.find(y=>y.id===q.id);if(!x)return q;const {id,...patch}=x;return {...q,daten:{...q.daten,muster:{...q.daten.muster,...patch}}}}),lies=l=>B.belaege(l,PRODUKTE);

test('Zonen aus dem Text eines Musters: Namen, Flächen, Geschoss, Strategie und was daneben steht, wie sie im Büro geschrieben werden',()=>{
  const z=t=>B.zonen(t).map(x=>[x.name,x.flaeche,x.geschoss,x.strategie,x.dazu?'dazu':'',x.ohne?'ohne':''].map(v=>v??'').join('|').replace(/\|+$/,''));
  assert.deepEqual(z('Empfang EG 1.340 · Warten/Garderobe 26,5 m²; dazu die Treppen (12 m²)'),['Empfang|1340|eg','Warten/Garderobe|26.5','Treppen|12|||dazu']);assert.deepEqual(z('Labor 1. OG 22 m²; in Strategie B auch Archiv 24 · Praxisraum 17 m²'),['Labor|22|1og','Archiv|24||B','Praxisraum|17||B'],'die Strategie gilt für ihren ganzen Abschnitt');
  assert.deepEqual(z('Saal 96,5 · Studio 31 m² (Patienten OG)'),['Saal|96.5|og','Studio|31|og'],'das Geschoss am Ende gilt für alle davor');assert.deepEqual(z('Labor 22 · Archiv 24 m²; in Strategie B ohne Archiv'),['Labor|22','Archiv|24','Archiv|||B||ohne']);
  assert.deepEqual(z('Zimmer 1 · Zimmer 2'),['Zimmer 1','Zimmer 2'],'ohne Quadratmeter gehört die Zahl zum Namen');assert.deepEqual(z('Zimmer 1 12 · Zimmer 2 14 m²'),['Zimmer 1|12','Zimmer 2|14']);assert.deepEqual(z('Wohnen, Essen und Küche im EG'),['Wohnen','Essen','Küche||eg']);assert.deepEqual(z(''),[]);
  assert.deepEqual([B.flaecheAus('1.340 m² ohne Treppen'),B.flaecheAus('22 m², in Strategie B 46 m²','A'),B.flaecheAus('22 m², in Strategie B 46 m²','B'),B.flaecheAus('offen')],[1340,22,46,null]);assert.deepEqual([B.preisAus('70–110 €/m²'),B.preisAus('ab 80,50 €/m²'),B.preisAus('auf Anfrage')],[[70,110],[80.5,80.5],null]);
});

test('Jeder Raum findet seinen Belag: der Name vor der Kategorie, das Geschoss zählt, je Strategie; was niemand nennt, bleibt ohne',()=>{
  assert.deepEqual(M.map(m=>m.code),['F1','F1','F2','F3','F4','F5','F6'],'die Leuchte ist kein Belag; Vinyl ohne Produkt ist einer');assert.deepEqual(B.strategien(M),['A','B']);
  assert.deepEqual(wer('A'),{'0.01':'F1 Naturstein','0.02':'F1 Naturstein','0.03':'F4 Vinyl','0.04':'F4 Vinyl','0.05':'F4 Vinyl','0.06':'F5 Fliesen','0.07':'F5 Fliesen','0.08':'F4 Vinyl','1.01':'F2 Esche','1.02':'F6 Sichtestrich','1.03':'F4 Vinyl'});
  const b=wer('B');assert.equal(b['1.01'],'F1 Kautschuk');assert.equal(b['0.05'],'F6 Sichtestrich','nur in B');assert.equal(b['0.03'],'F3 Teppich');assert.equal(b['1.04'],undefined,'die Terrasse ist kein Innenraum');
  assert.deepEqual(B.bilanz(HAUS,M,'A').ohne,[]);assert.deepEqual(B.bilanz([...HAUS,raum('0.09','Windfang','Erdgeschoss',4)],M,'A').ohne.map(r=>r.name),['Windfang']);
  // Mehrzahl, Raumnummern, zusammengesetzte Namen; genauer geht vor
  const h=[raum('2.01','Bad','2. Obergeschoss',8),raum('2.02','Archiv','2. Obergeschoss',15),raum('2.03','Teeküche','2. Obergeschoss',6),raum('2.04','Küche','2. Obergeschoss',12)],eins=lies([muster(1,'F1','Fliesen','','Bäder · 2.02 · Küche','')]),zwei=lies([muster(1,'F1','Fliesen','','Bäder · Küche',''),muster(2,'F2','Lino','','Teeküche','')]);
  assert.deepEqual(Object.keys(wer('',h,eins)),['2.01','2.02','2.03','2.04']);assert.deepEqual(B.strategien(eins),['']);assert.deepEqual(wer('',h,zwei),{'2.01':'F1 Fliesen','2.03':'F2 Lino','2.04':'F1 Fliesen'});
  // Nennen zwei Muster denselben Raum, steht es da; «in Strategie B ohne» nimmt ihn heraus.
  const doppelt=lies([...LISTE,muster(9,'F7','Parkett','A','Praxisraum','')]);assert.deepEqual(B.bilanz(HAUS,doppelt,'A').doppelt.map(r=>r.name),['Praxisraum 1','Praxisraum 2']);assert.deepEqual(B.bilanz(HAUS,M,'A').doppelt,[]);
  const ohne=lies([muster(1,'F1','Lino','AB','Praxisraum · Archiv; in Strategie B ohne Archiv','')]);assert.deepEqual([wer('A',HAUS,ohne)['0.05'],wer('B',HAUS,ohne)['0.05']],['F1 Lino',undefined]);
});

test('Die Bilanz: Fläche im Modell gegen die Liste, was sie daneben nennt für sich, Kosten von bis',()=>{
  const z=(c,h=HAUS)=>B.bilanz(h,M,'A').zeilen.find(x=>x.m.code===c);assert.deepEqual([z('F1').flaeche,z('F1').liste,z('F1').anders,z('F1').kosten],[78.6,79,false,[5502,8646]]);assert.deepEqual([z('F2').flaeche,z('F2').liste,z('F2').anders],[96.5,85,true]);assert.equal(z('F5').anders,false);
  const mit=z('F1',[...HAUS,raum('0.10','Treppenhaus','Erdgeschoss',14)]);assert.deepEqual([mit.flaeche,mit.dazu,mit.anders,mit.raeume.map(r=>r.name)],[78.6,14,false,['Empfang','Warten/Garderobe','Treppenhaus']],'die Liste rechnet die Treppen für sich');
});

test('Einen Raum am Modell umziehen: gemerkt wird nur, was der Text nicht sagt, je Strategie; zurück heißt vergessen',()=>{
  const l=B.setze(HAUS,M,'A','k0.05','m7');assert.deepEqual(l,[{id:'m7',raeume:{A:{mit:['k0.05|0.05 Archiv']}}}]);const n1=nach(l),neu=lies(n1);
  assert.equal(wer('A',HAUS,neu)['0.05'],'F6 Sichtestrich');assert.equal(B.ordne(HAUS,neu,'A').get('k0.05').wie,'hand');assert.deepEqual({...wer('A',HAUS,neu),'0.05':''},{...wer('A'),'0.05':''},'alles andere bleibt');assert.deepEqual(wer('B',HAUS,neu),wer('B'),'die andere Strategie auch');
  // Bekommt ein Raum in Archicad eine neue Kennung, helfen seine Nummer und sein Name; ein neuer Raum folgt weiter dem Text.
  assert.equal(wer('A',HAUS.map(r=>r.nr==='0.05'?{...r,key:'kneu'}:r),neu).neu,'F6 Sichtestrich');assert.equal(wer('A',[...HAUS,raum('0.11','Archiv Ost','Erdgeschoss',7)],neu)['0.11'],'F4 Vinyl');
  assert.deepEqual(B.setze(HAUS,neu,'A','k0.05','m5'),[{id:'m7',raeume:{}}],'zurück, wie der Text es sagt');assert.deepEqual(B.setze(HAUS,M,'A','k0.05','m5'),[],'nichts geändert');
  // Ohne Belag: jedes Muster, dessen Text ihn nennt, lässt ihn aus.
  const weg=lies(nach(B.setze(HAUS,M,'A','k0.05','')));assert.equal(wer('A',HAUS,weg)['0.05'],undefined);assert.deepEqual(B.bilanz(HAUS,weg,'A').ohne.map(r=>r.name),['Archiv']);assert.deepEqual(B.setze(HAUS,weg,'A','k0.05','m5'),[{id:'m5',raeume:{}}]);
  // Ein Raum außen bekommt einen, wenn man ihn wählt.
  assert.equal(wer('A',HAUS,lies(nach(B.setze(HAUS,M,'A','k1.04','m7'))))['1.04'],'F6 Sichtestrich');
});

test('Zonen und Flächen für die Liste: in ihren Worten und ihrer Reihenfolge, mit den Maßen des Modells, und wieder genauso gelesen',()=>{
  const f=(c,m=M,o)=>B.fuerListe(HAUS,m,m.find(x=>x.code===c),o);assert.deepEqual(f('F1',M,{stand:'20.12.2026'}),{zonen:'Patienten EG 52 · Warten/Garderobe 26 m²; dazu Treppen (12 m²)',flaeche:'79 m² ohne Treppen (Modell 20.12.2026)',fehlt:[]});assert.deepEqual(f('F6'),{zonen:'Labor OG 22 m²; in Strategie B auch Archiv 24 m²',flaeche:'22 m², in Strategie B 46 m²',fehlt:[]});
  assert.deepEqual(B.abweichend(HAUS,M).map(x=>x.m.code),['F2','F3'],'nur, wo Fläche oder Räume andere sind');assert.deepEqual(B.abweichend(HAUS,M).map(x=>x.neu.zonen),['Saal 97 m²','Praxisraum 36 · Gang 22 m²'],'F3 hat den Gang im Obergeschoss vergessen');
  // Nach einem Umzug nennen beide Muster ihre Räume neu; danach stimmen Text und Modell überein.
  const neu=lies(nach(B.setze(HAUS,M,'A','k0.05','m7'))),l=B.abweichend(HAUS,neu);assert.deepEqual(l.map(x=>[x.m.code,x.neu.zonen,x.neu.flaeche]),[['F2','Saal 97 m²','97 m²'],['F3','Praxisraum 36 · Gang 22 m²','58 m²'],['F4','Praxisraum 36 · Gang 22 m²','58 m²'],['F6','Labor OG 22 · Archiv 24 m²','46 m²']]);
  const fertig=lies(nach(l.map(({m,neu})=>({id:m.id,zonen:neu.zonen,flaeche:neu.flaeche})),nach(B.setze(HAUS,M,'A','k0.05','m7'))));assert.deepEqual(B.abweichend(HAUS,fertig),[]);assert.deepEqual(wer('A',HAUS,fertig),wer('A',HAUS,neu));assert.deepEqual(wer('B',HAUS,fertig),wer('B',HAUS,neu));
  // Was die Liste nicht nennt, kommt mit seinem Namen dazu, gleiche Namen mit dem Geschoss; was es im Modell nicht gibt, wird genannt.
  const frei=lies([muster(1,'F1','Lino','','Schleuse 6 m²','6 m²')]),alles=['k0.08','k1.03','k0.05'].reduce((a,k)=>lies(nach(B.setze(HAUS,a.m,'',k,'m1'),a.l))&&{l:nach(B.setze(HAUS,a.m,'',k,'m1'),a.l),m:lies(nach(B.setze(HAUS,a.m,'',k,'m1'),a.l))},{l:[muster(1,'F1','Lino','','Schleuse 6 m²','6 m²')],m:frei});
  assert.deepEqual(B.fuerListe(HAUS,alles.m,alles.m[0]),{zonen:'Archiv 24 · Gang EG 14 · Gang 1. OG 8 m²',flaeche:'46 m²',fehlt:['Schleuse']});
  // Weniger Räume in der zweiten Strategie
  const ab=lies([muster(1,'F1','Lino','AB','Praxisraum · Archiv',''),muster(2,'F2','Estrich','B','','')]),b=lies(nach(B.setze(HAUS,ab,'B','k0.05','m2'),[muster(1,'F1','Lino','AB','Praxisraum · Archiv',''),muster(2,'F2','Estrich','B','','')]));assert.deepEqual([B.fuerListe(HAUS,b,b[0]).zonen,B.fuerListe(HAUS,b,b[0]).flaeche],['Praxisraum 36 · Archiv 24 m²; in Strategie B ohne Archiv','60 m², in Strategie B 36 m²']);
});
