// Das Modell aus Archicad (26.12.2026): lesen, messen, prüfen, zählen, vergleichen, zurückgeben. An einem erfundenen Haus, das als IFC-Datei und als Dreiecke dieselben
// Maße hat (fixtures/ifc-haus.mjs); die Körper aus web-ifc prüft der Browsertest.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {haus,koerper,kennung} from './fixtures/ifc-haus.mjs';
const require=createRequire(import.meta.url),lies=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const I=require('../ifc-lesen.js'),M=require('../modell-masse.js'),G=require('../modell-gestalt.js'),K=require('../modell-kern.js'),B=require('../modell-bcf.js'),EX=require('../projektdokumente-export.js'),IMPORT=require('../kosten-import.js'),P=require('../vorschriften-pruefen.js'),A=require('../projektangaben-kern.js');
const bytes=t=>new TextEncoder().encode(t),nah=(a,b,e=.005)=>assert.ok(Math.abs(a-b)<=e,a+' statt '+b);
const lade=o=>{const h=haus(o),modell=I.modell(I.lies(bytes(h.ifc))),c=K.umfeld(modell,h.netze);return {h,modell,c,teil:n=>modell.teile.find(t=>t.name===n),raum:n=>modell.raeume.find(r=>r.nr===n)}};
const GUT=lade({}),SCHLECHT=lade({fehler:true}),REGELN={hoehe:{wert:2.4,ref:'Art. 45 Abs. 1 BayBO'},dach:{wert:2.2,ref:'Art. 45 Abs. 1 BayBO'},fenster:{teil:8,ref:'Art. 45 Abs. 2 BayBO'}};

test('Die Datei: Kopf, Einheiten, Umlaute, Geschosse, Bauteile mit Klassifizierung, Bauteiltyp, Aufbau und Kennung',()=>{
  const {modell,teil,raum}=GUT;assert.deepEqual([modell.datei.name,modell.datei.erstellt,modell.datei.schema,modell.datei.programm,modell.datei.sprache,modell.massstab],['Haus am Hang.ifc','2026-12-20T16:20:00','IFC4','Archicad 26.0.0','GER',.001]);
  assert.deepEqual(modell.geschosse.map(g=>[g.name,g.hoehe]),[['Erdgeschoss',0],['1. Obergeschoss',3],['Dach',6]]);assert.equal(modell.teile.length,31);assert.equal(modell.raeume.length,5);assert.equal(modell.projekt.guid.length,22);
  const w=teil('AW EG Süd');assert.deepEqual([w.art,w.kg,w.kgAus,w.bauteiltyp,w.aufbau,w.aussen,w.tragend,w.kennung,w.oeffnungen,w.umbau],['Wand','331','Klassifizierung «DIN 276:2018-12 (TBA)»','AW-01','Ziegel 36,5',true,true,kennung(101),2,'Neubau']);assert.deepEqual(w.schichten.map(s=>[s.stoff,s.dicke]),[['Außenputz',.02],['Ziegel',.365],['Innenputz',.015]]);
  const f=teil('Fenster EG Süd 1');assert.deepEqual([f.art,f.in,f.breite,f.hoehe,f.kg],['Fenster',w.id,2.4,1.4,'334']);assert.equal(teil('Bodenplatte').art,'Bodenplatte');assert.equal(teil('Decke OG').art,'Dach');
  assert.deepEqual([raum('0.02').name,raum('0.02').kennung,raum('0.02').zonen],['Küche',kennung(8002),['Wohnung 1']]);assert.equal(modell.eigenschaften(w.id).Bauteil.Bauteiltyp,'AW-01');
  // Archicad schreibt die Kennung mit einem Strich zu viel; in der Auswertung steht sie ohne.
  assert.equal(I.kennungVon('7E3B4C2A-1D5F-4A60-9B-00-000000000101'),kennung(101));assert.equal(I.klar('K\\X2\\00FC\\X0\\che, D\\X\\E4mmung'),'Küche, Dämmung');
  for(const x of ['','PK etwas','ISO-10303-21;\nHEADER;'])assert.throws(()=>I.lies(bytes(x)),/kein_ifc/);assert.throws(()=>I.lies(bytes('ISO-10303-21;\nHEADER;\nENDSEC;\nDATA;\nENDSEC;')),/leeres_ifc/);
  // Mengen aus der Datei gelten in ihren Einheiten; ohne sie wird gemessen.
  nah(lade({mengen:true}).raum('0.01').flaeche,33.12);assert.equal(raum('0.01').flaeche,null);
});

test('Messen: Rauminhalt, Flächen und Dicke aus den Dreiecken; Fenster sind abgezogen; der Umriss eines Geschosses auf 10 cm',()=>{
  const {c,teil}=GUT,k=n=>c.masse.get(teil(n).id),w=k('AW EG Süd');nah(w.seite,10*2.75-2.4*1.4-1.6*1.4);nah(w.volumen,w.seite*.4,.01);nah(w.dicke,.4);nah(w.laenge,10);assert.equal(w.geschlossen,true);
  const d=k('Decke EG');nah(d.oben,80);nah(d.volumen,20);nah(k('Fußboden EG West').oben,4.6*7.2);
  // Weit weg vom Nullpunkt, wie in Landeskoordinaten, bleibt es genau.
  const fern=koerper([4467000,5333000,500,4467010,5333000.4,502.75]);assert.ok(Math.abs(M.koerper(Float64Array.from(fern)).seite-27.5)<.6);
  assert.deepEqual(c.geschosse.map(g=>g.bgf),[80,80,null]);assert.deepEqual([c.gelaende.mittel,c.gelaende.tief,c.gelaende.hoch],[-.269,-.403,-.136]);
  // Fehlt eine Wand, schließen die Räume den Umriss; fehlen auch sie, gilt der Rand der Decke.
  const ohne={...GUT.modell,raeume:[],teile:GUT.modell.teile.filter(t=>t.name!=='AW EG West')},e=K.umfeld(ohne,GUT.h.netze).geschosse[0];nah(e.bgf,80,1.5);assert.equal(e.ausDecke,true);nah(K.umfeld({...ohne,raeume:GUT.modell.raeume},GUT.h.netze).geschosse[0].bgf,80-.4*7.2,.3);
  const u=M.ueberdeckt([{id:1,d:koerper([0,0,0,4,4,.2])},{id:2,d:koerper([4,0,0,8,4,.2])},{id:3,d:koerper([7,0,0,9,2,.2])}],[0,0,0,9,4,.2]);assert.deepEqual(u.map(x=>[x.a,x.b]),[[2,3]],'was sich nur berührt, überdeckt sich nicht');nah(u[0].flaeche,2,.1);
});

test('Die Maße für «Baurecht»: oberster Fußboden, Brüstung, Geschosse und Flächen über dem gemittelten Gelände, jedes mit seinem Satz',()=>{
  const h=K.haus(GUT.c);assert.deepEqual(h.werte,{hoehe:3.27,bruestung:4.17,geschosse:2,geschoss:80,bauhoehe:6.39,oberirdisch:160,einheiten:1,wohnungen:1});assert.deepEqual(h.offen,[]);
  assert.equal(h.belege.hoehe.satz,'Fußboden «1.01 Schlafen» (1. Obergeschoss) auf 3,00 m, Gelände rundum im Mittel −0,27 m (−0,40 m bis −0,14 m).');assert.equal(h.belege.hoehe.hinweis,'','der Fußbodenaufbau ist modelliert');assert.match(h.belege.geschosse.satz,/^Erdgeschoss und 1\. Obergeschoss\. Gezählt sind Geschosse, deren Decke mehr als 1,40 m/);
  assert.deepEqual(h.raeume.map(r=>[r.nr,r.name,r.flaeche,r.hoehe,r.aufenthalt,r.schraeg]),[['0.01','Wohnen',33.12,2.63,true,false],['0.02','Küche',15.05,2.63,true,false],['0.03','Flur',16.31,2.63,false,false],['1.01','Schlafen',33.12,2.63,true,false],['1.02','Kind',31.86,2.63,true,false]]);
  // Räume stehen nach der Anleitung auf der Rohdecke; gemessen wird bis zur Oberkante des Fußbodenaufbaus darin.
  const tief=new Map(GUT.h.netze);for(const r of GUT.modell.raeume){const b=GUT.c.masse.get(r.id).box;tief.set(r.id,koerper([b[0],b[1],b[2]-.12,b[3],b[4],b[5]]))}const z=K.haus(K.umfeld(GUT.modell,tief));assert.equal(z.werte.hoehe,3.27);assert.deepEqual(z.raeume.map(r=>r.hoehe),[2.63,2.63,2.63,2.63,2.63]);
  // Ohne Gelände wird keine Höhe behauptet.
  const flach=new Map(GUT.h.netze);flach.delete(GUT.modell.grundstueck.id);const o=K.haus(K.umfeld(GUT.modell,flach));assert.equal(o.werte.hoehe,undefined);assert.equal(o.werte.bauhoehe,undefined);assert.match(o.offen[0],/^Der oberste Fußboden liegt auf 3,00 m über dem Nullpunkt\./);
  // Ein Geschoss ohne Räume über dem obersten Raum zählt nicht, wird aber genannt.
  const unten={...GUT.modell,raeume:GUT.modell.raeume.filter(r=>r.nr<'1')},u=K.haus(K.umfeld(unten,GUT.h.netze));assert.equal(u.werte.geschosse,1);assert.equal(u.belege.geschosse.hinweis,'Ohne Räume im Modell und darum nicht mitgezählt: 1. Obergeschoss.');
});

test('Ein Dach schräg über dem Raum: Es zählt, wie viel der Fläche über 1,50 m hoch genug ist',()=>{
  // Ein Raum von 8 m Breite; das Dach steigt von 1,00 m auf 3,40 m und liegt als eigene Fläche darüber.
  const flach=(a,b,c,d)=>[...a,...b,...c,...a,...c,...d],raum=koerper([0,0,0,8,5,3.4]),dach=Float32Array.from([...flach([0,0,1],[0,5,1],[8,5,3.4],[8,0,3.4]),...flach([0,0,1.3],[8,0,3.7],[8,5,3.7],[0,5,1.3])]);
  const modell={geschosse:[{id:1,name:'Dachgeschoss',hoehe:0}],raeume:[{id:10,nr:'2.01',name:'Studio',geschoss:1,grenzen:[],zonen:[],flaeche:null,hoehe:null}],teile:[{id:20,art:'Dach',name:'Dach',geschoss:1,schichten:[],aufbau:'',mengen:{}}],zonen:[],gebaeude:[],grundstueck:null},netze=new Map([[10,raum],[20,dach]]),c=K.umfeld(modell,netze),h=K.hoehen(c,modell.raeume[0]);
  assert.equal(h.schraeg,true);nah(h.ueber[2.2],.63,.03);const r=K.raumbuch(c),p=K.raumPruefung(r,REGELN);assert.deepEqual(p.map(x=>x.id),['raum-licht'],'mehr als die Hälfte ist 2,20 m hoch');
  assert.match(K.raumPruefung(r.map(x=>({...x,ueber:{...x.ueber,2.2:.4}})),REGELN)[0].titel,/^1 Raum mit schräger Decke ist zu niedrig$/);
});

test('Ein sauberes Modell bleibt ohne Befund; im anderen findet das Office jeden eingebauten Fehler und nichts dazu',()=>{
  assert.deepEqual(K.pruefe(GUT.c),[]);assert.deepEqual(K.raumPruefung(K.raumbuch(GUT.c),REGELN).map(b=>b.id),[]);
  const p=K.pruefe(SCHLECHT.c),b=id=>p.find(x=>x.id===id),namen=id=>b(id).teile.map(t=>SCHLECHT.modell.teile.find(x=>x.id===t)?.name).sort();assert.deepEqual(p.map(x=>[x.stufe,x.id]),[['fehler','kg-ohne'],['fehler','kg-falsch'],['fehler','typ-mehrere'],['fehler','doppelt'],['pruefen','knapp'],['pruefen','verirrt'],['pruefen','raum-nummer']]);
  assert.deepEqual(namen('kg-ohne'),['AW OG West']);assert.deepEqual([namen('kg-falsch'),b('kg-falsch').je[0].text],[['TW EG'],'1 Wand innen: KG 331, erwartet 342']);assert.deepEqual(namen('doppelt'),['IW OG','IW OG Kopie']);assert.deepEqual([namen('knapp'),b('knapp').je[0].text],[['AW OG Süd'],'1 Wand endet 3 cm unter der Unterkante der Decke']);assert.deepEqual(namen('verirrt'),['Stütze']);
  assert.ok(b('typ-mehrere').je.some(x=>/^AW-01: Stahlbeton 20,0 \(1\)$/.test(x.text)));assert.equal(b('raum-nummer').je[0].text,'0.02: Küche (Erdgeschoss), Flur (Erdgeschoss)');
  for(const x of p)if(x.hilfe){const [seite,anker]=x.hilfe.split('#');assert.equal(seite,'kostenberechnung-hilfe.html');assert.ok(lies(seite).includes('id="'+anker+'"'),x.id+': '+anker)}
  // Das kleine Fenster im Kinderzimmer
  const r=K.raumPruefung(K.raumbuch(SCHLECHT.c),REGELN);assert.deepEqual(r.map(x=>[x.id,x.titel]),[['raum-licht','1 Aufenthaltsraum hat weniger Fensterfläche als 1/8']]);assert.match(r[0].je[0].text,/^1\.02 Kind: 3,\d\d m² Fenster für 31,9 m²$/);assert.deepEqual(K.raumPruefung(K.raumbuch(SCHLECHT.c),{}),[],'ohne die Regeln des Landes keine Aussage');
  assert.equal(K.raumPruefung(K.raumbuch(GUT.c),{hoehe:{wert:2.7,ref:'x'}})[0].titel,'4 Aufenthaltsräume sind niedriger als 2,70 m');
});

test('Was der Export nicht mitgibt, steht da; was die Regeln offen lassen, wird nicht bemängelt',()=>{
  const ohne=x=>({...GUT.modell,...x}),p=m=>K.pruefe(K.umfeld(m,GUT.h.netze)).map(b=>b.id);assert.deepEqual(p(ohne({teile:GUT.modell.teile.map(t=>({...t,kg:'',klassen:{'ARCHICAD Classification':['x','Wand']}}))})),['kg-keine']);assert.deepEqual(p(ohne({raeume:[]})),['raum-keine']);
  // Möbel und Technik brauchen keine Kostengruppe, ein Abbruchteil zählt nicht mit.
  const t=GUT.teil('TW EG'),neu=ohne({teile:[...GUT.modell.teile.filter(x=>x!==t),{...t,art:'Möbel',kg:''}]});assert.deepEqual(p(neu),[]);const ab=ohne({teile:GUT.modell.teile.map(x=>x===t?{...x,umbau:'Abzubrechen'}:x)}),c=K.umfeld(ab,GUT.h.netze);assert.deepEqual(K.pruefe(c).map(b=>b.id),['abbruch']);assert.ok(!K.auswertung(c).teile.includes(t.id));
  // Die Körper für BGF und BRI umschließen das ganze Haus: Sie sind kein Bauteil, verdoppeln nichts und stehen in keiner Menge.
  const id=9001,bgf={...t,id,name:'Regelfall EG',art:'Sonstiges',kg:'',klassen:{'DIN 277:2021-08':['BGF R','Regelfall']},guid:'0'.repeat(22),kennung:''},netze=new Map(GUT.h.netze);netze.set(id,koerper([0,0,0,10,8,3]));const mit=K.umfeld({...GUT.modell,teile:[...GUT.modell.teile,bgf]},netze);assert.deepEqual(K.pruefe(mit),[]);assert.deepEqual(K.haus(mit).werte,K.haus(GUT.c).werte);assert.ok(!K.auswertung(mit).teile.includes(id));
  // Außen angegeben, innen gelegen
  const l=k=>K.pruefe(K.umfeld(ohne({teile:GUT.modell.teile.map(x=>x===t?{...x,aussen:true,kg:k}:x)}),GUT.h.netze)).map(b=>[b.stufe,b.id]);assert.deepEqual(l('342'),[['hinweis','lage']],'mit eingetragener Kostengruppe nur ein Hinweis');assert.deepEqual(l(''),[['fehler','kg-ohne'],['pruefen','lage']]);
});

test('Mengen: die Spalten der Archicad-Auswertung, netto; die Kostenberechnung liest sie wie die Excel-Datei; ohne Kostengruppe gilt die Tabelle des Büros',()=>{
  const x=K.auswertung(GUT.c),sp=IMPORT.erkenneSpalten(x.zeilen),g=IMPORT.gruppiere(x.zeilen,sp).gruppen,je=k=>g.find(y=>y.kg===k);assert.deepEqual(x.zeilen[0],[...K.KOPF]);assert.equal(x.geraten.length,0);assert.equal(x.zeilen.length-1,x.teile.length);
  nah(Number(je('331').mengen.flaeche),165.204);assert.equal(je('331').bauteiltyp,'AW-01');assert.equal(Number(je('351').mengen.flaeche),80);nah(Number(je('334').mengen.flaeche),24,.01);assert.equal(je('334').mengen.anzahl,'10');assert.equal(IMPORT.bauteile(x.zeilen,sp)[0].kennung,kennung(101));
  // Dieselben Bauteile ohne Klassifizierung: Die Tabelle ordnet sie gleich zu, und es steht dabei.
  const roh={...GUT.modell,teile:GUT.modell.teile.map(t=>({...t,kg:''}))},r=K.auswertung(K.umfeld(roh,GUT.h.netze)),anders=r.zeilen.slice(1).filter((z,i)=>z[0]!==x.zeilen[i+1][0]).map(z=>z[5]+' '+z[0]);assert.deepEqual(anders,[]);assert.equal(r.geraten.length,r.gezaehlt);assert.equal(K.auswertung(K.umfeld(roh,GUT.h.netze),{vorschlag:false}).gezaehlt,0);
  const gr=K.gruppen(x);assert.deepEqual(gr.map(y=>y.kg),[...gr.map(y=>y.kg)].sort());assert.equal(gr.reduce((n,y)=>n+y.n,0),x.gezaehlt);
});

test('Zwei Stände: neu, entfallen und geändert über die Kennung der Bauteile, auch wenn die Datei neu geschrieben ist',()=>{
  const v=K.vergleiche(GUT.c,lade({stand:2}).c);assert.deepEqual([v.neu.length,v.weg.length],[0,0]);const was=n=>v.anders.find(x=>x.neu.name===n)?.was;assert.deepEqual(was('IW EG'),['verschoben um 20 cm']);assert.deepEqual(was('Fenster EG Ost 1'),['Maße']);assert.deepEqual(was('AW EG Ost'),['Maße']);assert.equal(was('AW EG Süd'),undefined);assert.ok(v.gleich>15);
  assert.deepEqual(v.raeume.anders.find(x=>x.neu.nr==='0.01').was,['heißt jetzt Wohnen und Essen']);const w=K.vergleiche(GUT.c,SCHLECHT.c);assert.deepEqual(w.neu.map(t=>t.name).sort(),['Attika','IW OG','IW OG Kopie','Stütze'].sort());assert.deepEqual(w.weg,[]);assert.ok(w.anders.some(x=>x.neu.name==='AW OG West'&&x.was.includes('Kostengruppe 331 → ohne')));
});

test('Beim Projekt steht ein Steckbrief: Maße, Räume, Mengen; er passt immer in seine Zeile',()=>{
  const e={modell:GUT.modell,haus:K.haus(GUT.c),mengen:K.auswertung(GUT.c),befunde:[{stufe:'fehler'},{stufe:'fehler',gewollt:true},{stufe:'pruefen'}]},w=K.steckbrief({id:'f1',name:'Haus am Hang.ifczip',ergebnis:e,heute:'2026-12-26'});
  assert.deepEqual([w.version,w.id,w.geschrieben,w.gemessen,w.werte.hoehe,w.zahlen.fehler,w.zahlen.pruefen,w.raeume.length],['modell-1','f1','2026-12-20T16:20:00','2026-12-26',3.27,1,1,5]);assert.match(w.belege.hoehe,/^Fußboden «1\.01 Schlafen»/);assert.deepEqual(w.mengen.find(x=>x.kg==='331'),{kg:'331',art:'Wand',typ:'AW-01',n:8,f:165.2,l:68.8,v:66.1});
  const gross={...e,haus:{...e.haus,raeume:Array.from({length:900},(_,i)=>({...e.haus.raeume[i%5],nr:String(i),name:'Ein Raum mit einem langen Namen '+i,flaeche:900-i}))}},g=K.steckbrief({id:'f1',name:'x.ifc',ergebnis:gross,heute:'2026-12-26'});assert.ok(K.platz(g)<=K.PLATZ&&K.platz(g)>K.PLATZ*.8,String(K.platz(g)));assert.equal(K.platz({a:[1,'ä'],b:null}),Buffer.byteLength('{"a": [1, "ä"], "b": null}'));assert.equal(g.raeume[0].q,900,'die größten bleiben');assert.equal(g.zahlen.raeume,5);
});

test('«Baurecht» nimmt die Maße des Modells vor dem Gelesenen, nach dem Eingetragenen; bei mehreren Häusern nur für das, das es zeigt',()=>{
  const e={modell:GUT.modell,haus:K.haus(GUT.c),mengen:K.auswertung(GUT.c),befunde:[]},modell=K.steckbrief({id:'f1',name:'Haus am Hang.ifczip',ergebnis:e,heute:'2026-12-26'}),gelesen={haeuser:[{name:'Haus am Hang',werte:{hoehe:3.5,geschosse:2,nutzung:'wohnen'},belege:{hoehe:{s:1,z:'+3,50'}},raeume:[{n:'Wohnen',q:33,g:'EG',s:1}]}],stellen:{1:{art:'dokument',id:'d',name:'Schnitt.pdf',stelle:'Seite 1'}}};
  const q=P.vomProjekt({modell,gelesen});assert.deepEqual([q.werte.hoehe,q.belege.hoehe.aus,P.herkunft(q.belege.hoehe)],[3.27,'modell','Modell «Haus am Hang»']);assert.match(q.belege.hoehe.rechnung,/Gelände rundum im Mittel −0,27 m/);assert.deepEqual([q.werte.groesste,q.belege.groesste.aus],[160,'modell'],'eine Wohnung: alles über der Erde ist ihre Fläche');assert.equal(q.raeume.length,5);
  assert.equal(P.klasse(P.angaben({...q.werte,frei:'ja'}),P.buch({land:'BY',tag:'2026-12-26'})).von,1);assert.deepEqual([P.vomProjekt({modell,gelesen,haus:{hoehe:3.1}}).werte.hoehe,P.vomProjekt({modell,gelesen,haus:{hoehe:3.1}}).belege.hoehe.aus],[3.1,'person']);
  const zwei={...gelesen,haeuser:[...gelesen.haeuser,{name:'Scheune',werte:{hoehe:6},belege:{}}]};assert.equal(P.vomProjekt({modell,gelesen:zwei},0).werte.hoehe,3.5,'welches Haus es zeigt, steht nicht fest');assert.equal(P.vomProjekt({modell:{...modell,haus:'Scheune'},gelesen:zwei},1).werte.hoehe,3.27);assert.equal(P.vomProjekt({modell:{...modell,haus:'Scheune'},gelesen:zwei},0).werte.hoehe,3.5);
  assert.equal(P.vomProjekt({modell}).werte.geschosse,2,'auch ohne Unterlagen');assert.equal(A.hausText(null,null,modell),'2 Geschosse · 1 Wohnung · oberster Fußboden 3,27 m');assert.equal(A.hausText({hoehe:3},gelesen,modell),'2 Geschosse · 1 Wohnung · oberster Fußboden 3,00 m');
});

test('Zurück nach Archicad: eine BCF-Datei mit Titel, Bauteilen, Blick und Bild; derselbe Befund behält seine Kennung',()=>{
  const p=K.pruefe(SCHLECHT.c),guid=id=>[...SCHLECHT.modell.teile,...SCHLECHT.modell.raeume].find(t=>t.id===id).guid,b=p.map((x,i)=>({...x,teile:x.teile.map(guid),kamera:i?null:{punkt:[0,-20,0],richtung:[0,1,0],hoch:[0,0,1],winkel:20,weit:20},bild:i?null:new Uint8Array([137,80,78,71])}));
  const mach=()=>B.dateien({projekt:'2701 Haus am Hang',datei:'Haus am Hang.ifc',geschrieben:'2026-12-20T16:20:00',ifcProjekt:SCHLECHT.modell.projekt.guid,autor:'anna@example.org',jetzt:new Date('2026-12-26T15:00:00Z'),befunde:b}),d=mach(),text=n=>d.find(x=>x.name.endsWith(n)).daten;
  assert.equal(d[0].name,'bcf.version');assert.match(d[0].daten,/VersionId="2\.1"/);assert.equal(d.filter(x=>x.name.endsWith('/markup.bcf')).length,p.length);const m=text('markup.bcf');assert.match(m,/<Topic Guid="[0-9a-f-]{36}" TopicType="Fehler" TopicStatus="Offen"><Title>1 Bauteil ohne Kostengruppe<\/Title><Priority>Hoch<\/Priority><Index>1<\/Index>/);assert.match(m,/IfcProject="[0-3][\w$]{21}"/);
  const v=text('viewpoint.bcfv');assert.ok(v.includes('IfcGuid="'+guid(p[0].teile[0])+'"'));assert.match(v,/<FieldOfView>45<\/FieldOfView>/);nah(Number(/<Y>(-?[\d.]+)<\/Y>/.exec(v)[1]),-20*Math.tan(Math.PI/18)/Math.tan(Math.PI/8),.01);assert.deepEqual(mach().map(x=>x.name),d.map(x=>x.name));assert.match(B.uuid('x'),/^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  const z=EX.zip(d);assert.deepEqual([...z.slice(0,2)],[80,75]);assert.doesNotMatch(JSON.stringify(B.dateien({befunde:[{id:'a',titel:'<b>&"',satz:'',teile:[]}]}).map(x=>x.daten)),/<b>/);
});

test('Die Gestalt: Glas steht hinten im Netz, Kanten sind, wo Flächen abknicken, und ein Raum ohne Körper entsteht aus seinem Umriss',()=>{
  const k=G.kanten(koerper([0,0,0,4,3,2.5]));assert.equal(k.length/6,12,'ein Quader hat zwölf Kanten, keine Diagonalen');assert.equal(G.kanten(koerper([4467000,5333000,500,4467004,5333003,502.5])).length/6,12);
  const ecken=G.ohren([[0,0],[4,0],[4,2],[2,2],[2,5],[0,5]]);assert.equal(ecken.length,4,'ein L aus vier Dreiecken');
});

test('Die Seite: alle Teile sind da, web-ifc in einer festen Fassung, im Register der Werkzeuge und im Projekt',()=>{
  const h=lies('modell.html'),w=lies('modell-arbeiter.js'),s=lies('modell.js');for(const f of ['modell-kern','modell-bcf','modell-leser','modell-3d','modell'])assert.match(h,new RegExp('src="\\./'+f+'\\.js\\?v=\\w+"'));assert.match(w,/web-ifc@0\.0\.81\//);for(const f of ['ifc-lesen','modell-masse','modell-gestalt','modell-kern','modell-plan'])assert.match(w,new RegExp("'\\./"+f+"\\.js\\?v=\\w+'"));
  // Seite und Worker zeichnen mit derselben Fassung: Daran erkennt die Seite, ob ein abgelegter Grundriss noch gilt.
  for(const f of ['modell-masse','modell-kern','modell-plan']){const v=t=>new RegExp(f+'\\.js\\?v=(\\w+)').exec(t)?.[1];assert.equal(v(h),v(w),f)}
  // Der Worker und die Seite nehmen dieselbe Fassung des Kerns.
  for(const f of ['modell-masse.js','modell-kern.js'])assert.equal(new RegExp(f.replace('.','\\.')+'\\?v=(\\w+)').exec(h)[1],new RegExp(f.replace('.','\\.')+'\\?v=(\\w+)').exec(w)[1],f);assert.equal(/modell-leser\.js\?v=(\w+)/.exec(h)[1],/modell-leser\.js\?v=(\w+)/.exec(lies('kostenberechnung.js'))[1]);
  assert.match(lies('app/office-werkzeug.js'),/'modell\.html'/);assert.match(lies('app/work.js'),/modell:\{page:'\.\.\/modell\.html',name:'Modell',single:true/);assert.doesNotMatch(/const OPTIONALE_ABSCHNITTE=\[[\s\S]*?\];/.exec(lies('app/work.js'))[0],/modell/);assert.match(lies('app/work-lens.js'),/modell:svg\(/);
  assert.match(lies('app/work.js'),/ifc\(\?:zip\)\?\$\/i\.test\(f\.name\)\)\{oeffneModell\(\{datei:f\.id\}\)/);assert.match(lies('kostenberechnung.js'),/accept="\.xlsx,\.csv,\.txt,\.ifc,\.ifczip"/);for(const f of ['modell.js','modell-3d.js','modell-kern.js','modell.html'])assert.doesNotMatch(lies(f),/bernried|höhenweg|reichenau|nagy|schönmeyer|aßmann/i,f);
  for(const k of ['datei','mass','projekt'])assert.ok(s.includes("params.get('"+k+"')"),k);
});
