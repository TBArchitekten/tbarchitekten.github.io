// «Prüfen» am eigenen Haus und die «Zahlen» der Länder (25.12.2026): vorschriften-werte.js und vorschriften-pruefen.js. Erfundene Häuser. Der Wortlaut ist
// ein Auszug des amtlichen, gemeinfrei: genau die Absätze, auf denen eine Zahl ruht (tests/browser/fixtures/vorschriften-zahlen.json). Nichts ruft Produktion auf.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {VORSCHRIFTEN} from '../supabase/functions/office-vorschriften/quellen.mjs';
import {tagAus,vorschriftenLesen} from '../supabase/functions/_office/vorschriften-lesen.mjs';
const require=createRequire(import.meta.url),lies=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const K=require('../vorschriften-kern.js'),W=require('../vorschriften-werte.js'),P=require('../vorschriften-pruefen.js'),L=require('../vorschriften-laender.js'),MB=require('../machbarkeit-projekt.js');
const TEXTE=JSON.parse(lies('tests/browser/fixtures/vorschriften-zahlen.json')),HEUTE='2026-12-25';
const wortlaut=()=>({teile:new Map(TEXTE.flatMap(v=>v.teile.map(t=>[v.id+' '+t.schluessel,structuredClone(t)]))),koepfe:new Map(TEXTE.map(v=>[v.id,v]))}),da=wortlaut();
const o=(land,x={})=>({land,tag:HEUTE,heute:HEUTE,...da,...x}),pruefe=(a,land='BY',x={})=>{const r=P.pruefen(a,o(land,x));return {...r,e:Object.fromEntries(r.ergebnisse.map(e=>[e.id,e])),gk:P.klassenText(r.klasse)}},wert=(a,land,id)=>pruefe(a,land).e[id]?.wert;
// Die Länder, die zuerst da waren; die Erwartungen unten stehen in dieser Reihenfolge.
const ACHT=['BY','BW','NW','HE','BE','BB','SN','MV'],DAZU=['HB','HH','NI','RP','SL','ST','SH','TH'];
const HAUS={hoehe:9.8,geschosse:4,wohnungen:8,groesste:140,plan:'ja'};

test('Jede Zahl ruht auf dem Wortlaut: Ihr Anker steht dort; ändert sich der Satz, rechnet sie nicht mehr und sagt es',()=>{
  const alle=P.alleZellen();assert.ok(alle.length>=350);for(const z of alle){assert.ok(z.anker.length,z.v+' '+z.s+' hat keinen Anker');assert.ok(['gilt','ab','neu','vorbei'].includes(K.pruefe(z,da.teile,HEUTE,da.koepfe.get(z.v)||'')),[z.zeile,z.v,z.s,z.a,z.anker].join(' '))}
  assert.equal(P.anzahl,W.WERTE.reduce((n,w)=>n+Object.keys(w.je).length,0));
  // Der Aufzug in Bayern, wenn die 13 m im Gesetz nicht mehr stünden
  const x=wortlaut(),t=x.teile.get('by-baybo 37');t.inhalt=JSON.parse(JSON.stringify(t.inhalt).replaceAll('mehr als 13 m','mehr als 16 m'));const r=pruefe({...HAUS,hoehe:14,geschosse:5},'BY',x);
  assert.equal(r.e.aufzug,undefined,'mit einer Zahl ohne Halt wird nicht gerechnet');assert.ok(r.geaendert.includes('Aufzug nötig'));assert.equal(wert({...HAUS,hoehe:14,geschosse:5},'BY','aufzug'),'nötig');
});

// Zahlen eines Satzes, die im Absatz weder als Ziffer noch als Wort stehen
const WORT={ein:1,eine:1,einem:1,eines:1,einer:1,einen:1,erste:1,ersten:1,zwei:2,zweiten:2,drei:3,dritten:3,dreiviertel:3,vier:4,viertel:4,sechs:6,sieben:7,acht:8,achtel:8,zehn:10,zehntel:10,'zwölf':12};
const ziffern=t=>[...t.replace(/(\d)[ \u00a0\u202f.](?=\d{3}(?!\d))/g,'$1').matchAll(/\d+(?:,\d+)?/g)].map(m=>Number(m[0].replace(',','.')));
const ohneBeleg=(z,teile)=>{const text=K.text(K.absatz(teile.get(z.v+' '+z.s),z.a)),kennt=new Set([...ziffern(text),...text.toLowerCase().split(/[^a-zäöüß]+/).map(w=>WORT[w]).filter(Boolean)]);return ziffern(z.satz).filter(q=>!kennt.has(q))};
test('Jede Zahl, die ein Satz der Tabelle nennt, steht im selben Absatz des Gesetzes, als Ziffer oder als Wort',()=>{
  const l=P.alleZellen().filter(z=>z.zeile!=='fest'&&!z.ab),offen=l.filter(z=>ohneBeleg(z,da.teile).length).map(z=>z.zeile+' '+z.land+' '+ohneBeleg(z,da.teile));
  // Mecklenburg-Vorpommern: Die Klassen folgen aus § 66 Abs. 3, auf den § 63 verweist.
  assert.deepEqual(offen,['vereinfacht MV 4','voll MV 5']);const n=l.reduce((n,z)=>n+ziffern(z.satz).length,0);assert.ok(n>500,String(n));
});

// Wie ein Satz und das Gesetz eine Grenze ziehen: «ab 50 m» ist nicht «mehr als 50 m».
const WERTWORT={...WORT,'fünf':5,neun:9,elf:11},GRENZE=[['bis',/(?:nicht (?:mehr|höher|länger|größer|breiter) als|höchstens|bis zu|bis|bis einschließlich)$/i],['ab',/(?:mindestens|wenigstens|ab)$/i],['über',/(?:mehr als|über)$/i],['unter',/(?:weniger als|unter)$/i]];
const grenzen=t=>[...t.replace(/(\d)[ \u00a0\u202f.](?=\d{3}(?!\d))/g,'$1').matchAll(/(\d+(?:,\d+)?|(?<![a-zäöüß])(?:zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf)(?![a-zäöüß]))/gi)].map(m=>[GRENZE.find(([,re])=>re.test(m.input.slice(0,m.index).trimEnd()))?.[0]||'',WERTWORT[m[0].toLowerCase()]??Number(m[0].replace(',','.'))]);
const schief=(satz,text)=>grenzen(satz).filter(([art,n])=>{const dort=grenzen(text).filter(g=>g[1]===n&&g[0]).map(g=>g[0]);return art&&dort.length&&!dort.includes(art)&&dort.includes({ab:'über','über':'ab',bis:'unter',unter:'bis'}[art])}).map(g=>g.join(' '));
test('Grenzen und Soll: «ab» heißt mindestens, «über» heißt mehr als, und wo das Gesetz «soll» schreibt, sagt es der Satz',()=>{
  assert.deepEqual(schief('ab 50 m Zufahrt','Gebäude, die mehr als 50 m entfernt sind'),['ab 50']);assert.deepEqual(schief('über 50 m','Gebäude, die mehr als 50 m entfernt sind'),[]);assert.deepEqual(schief('höchstens zwei Einheiten','weniger als zwei Einheiten'),['bis 2']);
  for(const z of P.alleZellen().filter(z=>z.zeile!=='fest'&&!z.ab)){
    const text=K.text(K.absatz(da.teile.get(z.v+' '+z.s),z.a)).replace(/\s+/g,' ');assert.deepEqual(schief(z.satz,text),[],z.zeile+' '+z.land+': '+z.satz);
    for(const a of z.anker)if(/\bsoll(?:en)? (?:\S+ ){0,2}$/.test(text.slice(0,Math.max(0,text.indexOf(a)))))assert.match(z.satz,/\bsoll\b|in der Regel|Richtwert/,z.zeile+' '+z.land+': '+z.satz);
  }
});

test('Die Tabelle: Gruppen, Themen, Länder und Sätze, die in eine Spalte passen; «fehlt» nur, wo wirklich keine Zelle steht',()=>{
  const ids=W.WERTE.map(w=>w.id),gruppen=new Set(W.GRUPPEN.map(g=>g[0])),kennt=new Set(VORSCHRIFTEN.map(v=>v.id));assert.equal(new Set(ids).size,ids.length);assert.deepEqual([...P.LAENDER].sort(),Object.keys(L.LAENDER).sort(),'alle sechzehn');assert.deepEqual(P.LAENDER.slice(0,8),ACHT);
  for(const w of W.WERTE){assert.ok(gruppen.has(w.gruppe),w.id);assert.ok(K.THEMA.has(w.thema),w.id+' '+w.thema);assert.ok(!/^…/.test(w.name),w.name);for(const l of Object.keys(w.je))assert.ok(P.LAENDER.includes(l));for(const l of Object.keys(w.fehlt||{}))assert.ok(!w.je[l],w.id+' '+l)}
  for(const z of P.alleZellen()){assert.ok(kennt.has(z.v),z.v);if(z.zeile!=='fest'){assert.ok(z.satz&&z.satz.length<=175,z.satz);assert.doesNotMatch(z.satz,/\.$/,z.satz)}}
  // Jedes Land hat zu den Fragen, die jedes Haus stellt, eine Zahl.
  for(const id of ['klasse','hochhaus','weg','rettfenster','umwehrung','tragwerk','treppenraum','raum','fenster','aufzug','barriere','abstand','vereinfacht','fiktion','geltung','vorbescheid','statik','brandschutz'])assert.deepEqual(Object.keys(W.WERTE.find(w=>w.id===id).je).sort(),[...P.LAENDER].sort(),id);
  // Niedersachsen nennt dem Amt keine Frist, nur wann der Antrag als genehmigt gilt.
  assert.deepEqual(P.LAENDER.filter(l=>!W.WERTE.find(w=>w.id==='entscheidung').je[l]),['NI']);
});

test('Gebäudeklasse: an den Grenzen, über Geschoss und Einheit, und offen, solange etwas fehlt',()=>{
  const k=(a,l='BY')=>pruefe(a,l).gk;assert.equal(k({hoehe:7,wohnungen:3,groesste:100}),'3');assert.equal(k({hoehe:7.01,wohnungen:3,groesste:100}),'4');assert.equal(k({hoehe:13,wohnungen:9,groesste:400}),'4');assert.equal(k({hoehe:13,wohnungen:9,groesste:401}),'5');assert.equal(k({hoehe:13.01,wohnungen:9,groesste:90}),'5');
  assert.equal(k({hoehe:5,wohnungen:1,groesste:220,frei:true}),'1');assert.equal(k({hoehe:5,wohnungen:1,groesste:220,frei:false}),'2');assert.equal(k({hoehe:5,wohnungen:1,groesste:220}),'1 oder 2');assert.equal(k({hoehe:5,wohnungen:2,summe:420}),'3');assert.equal(k({}),'1 bis 5');
  const r=pruefe({hoehe:9,geschosse:3,wohnungen:4});assert.equal(r.gk,'4 oder 5');assert.equal(r.e.klasse.stand,'offen');assert.deepEqual(r.e.klasse.fehlt,['groesste']);assert.match(r.e.klasse.satz,/größte/);
  // Nur Bayern lässt die große Einheit teilen.
  assert.match(pruefe({nutzung:'buero',hoehe:10,einheiten:2,groesste:600}).e.klasse.satz,/Gebäudeklasse 4, wenn die Einheit in Teile bis 400 m² mit eigenen Rettungswegen getrennt ist/);assert.doesNotMatch(pruefe({nutzung:'buero',hoehe:10,einheiten:2,groesste:600},'NW').e.klasse.satz,/Teile/);
  // Wenige Zentimeter an einer Grenze: Es steht da, was auf der anderen Seite gälte; wo sich dort nichts ändert, nicht.
  const kn=(a,l)=>pruefe(a,l).e.klasse.knapp;assert.equal(kn({...HAUS,hoehe:7.2}),'0,20 m über der Grenze von 7 m; bis 7 m wäre es Klasse 3. Das Gelände im Mittel genau bestimmen.');assert.equal(kn({hoehe:7.1,wohnungen:1,summe:900},'BW'),'0,10 m über der Grenze von 7 m; bis 7 m wäre es Klasse 3. Das Gelände im Mittel genau bestimmen.');
  assert.equal(kn({hoehe:6.9,wohnungen:1,summe:900},'BW'),'Nur 0,10 m unter der Grenze von 7 m, darüber wäre es Klasse 5: Das Gelände im Mittel genau bestimmen.');assert.equal(kn({...HAUS,hoehe:9.8}),undefined);assert.equal(kn({hoehe:13.1,wohnungen:9,groesste:600}),undefined,'in beiden Fällen Klasse 5');
  // Ein Geschoss, das deutlich mehr als 400 m² hat, sagt es auch ohne die Zahl der Einheiten; knapp darüber nicht: Treppen und Technik gehören zu keiner.
  const gr=pruefe({nutzung:'ausstellung',hoehe:3.5,geschosse:2,geschoss:537});assert.equal(gr.gk,'3');assert.match(gr.e.klasse.satz,/^Oberster Fußboden 3,50 m über dem Gelände, ein Geschoss mit 537 m²\. Eine oder zwei Einheiten hätten zusammen mehr als 400 m²; mehr als zwei sind nie Klasse 1 oder 2\.$/);
  assert.equal(k({nutzung:'buero',hoehe:3.5,geschoss:450}),'1 bis 3');assert.equal(k({nutzung:'buero',geschoss:537}),'3 bis 5');assert.doesNotMatch(pruefe({nutzung:'buero',hoehe:3.5,einheiten:4,geschoss:537}).e.klasse.satz,/Geschoss mit/);
});

test('Die Versammlungsstättenverordnung: In Bayern zählt die Fläche, anderswo die Zahl in den Bauvorlagen; der Gastraum zählt mit, und wo sie gilt, gelten ihre Bauteile',()=>{
  const v=(a,l='BY')=>pruefe({nutzung:'ausstellung',nutzungen:['versammlung'],hoehe:3.5,geschosse:2,geschoss:537,...a},l).e,x=(a,l)=>{const e=v(a,l).vstaettv;return e&&[e.stand,e.wert]};
  // Höchstens 200 Besucher eingeladen: In Bayern genügt das nicht, in Sachsen, Brandenburg und Nordrhein-Westfalen schon.
  assert.deepEqual(x({mengen:{versammlung:200}}),['offen','die Raumgröße entscheidet']);assert.deepEqual(v({mengen:{versammlung:200}}).vstaettv.fehlt,['saal']);assert.match(v({mengen:{versammlung:200}}).vstaettv.satz,/^Geplant sind höchstens 200 Besucher\. Hier zählt aber die Fläche: an Tischen ein Besucher je m², in Reihen und im Stehen zwei\. Ab mehr als 200 m² gilt sie, mit Stuhlreihen schon ab 100 m²\. Dann müssen tragende Bauteile feuerbeständig sein\.$/);
  for(const l of ['SN','BB','NW'])assert.deepEqual(x({mengen:{versammlung:200}},l),['nein','gilt nicht'],l);assert.match(v({mengen:{versammlung:200}},'SN').vstaettv.satz,/das muss in den Bauvorlagen stehen/);
  for(const l of ['BY','SN'])assert.deepEqual(x({mengen:{versammlung:201}},l),['ja','gilt'],l);
  // Der Raum ist bekannt: an Tischen, in Reihen, gar nicht
  assert.deepEqual([x({saal:435}),x({saal:130}),x({saal:100}),x({saal:80,mengen:{versammlung:60}})],[['ja','gilt'],['offen','gilt mit Stuhlreihen'],['nein','gilt nicht'],['nein','gilt nicht']]);assert.match(v({saal:435,mengen:{versammlung:200}}).vstaettv.satz,/an Tischen 435 Besucher, in Reihen 870\. .*Dass höchstens 200 erwartet werden, ändert daran nichts/);
  assert.deepEqual(x({saal:435,mengen:{versammlung:180}},'SN'),['nein','gilt nicht'],'dort steht die Zahl in den Bauvorlagen');
  // Mit dem Café zusammen über 200, wenn beide gemeinsame Rettungswege haben
  assert.deepEqual(x({saal:80,nutzungen:['versammlung','gast'],gastraum:96}),['offen','die Rettungswege entscheiden']);assert.match(v({saal:80,nutzungen:['versammlung','gast'],gastraum:96}).vstaettv.satz,/fasst höchstens 160 Besucher\. Mit dem Gastraum \(96 Besucher\) zusammen sind es mehr als 200: Haben beide gemeinsame Rettungswege, gilt sie trotzdem\./);
  assert.deepEqual(x({mengen:{versammlung:150,gast:48}},'SN'),['nein','gilt nicht']);
  // Ein Museum ohne Veranstaltungen ist ausgenommen, eine große Gaststätte nicht, ein Wohnhaus betrifft es nicht.
  assert.deepEqual(x({nutzungen:[]}),['nein','gilt nicht für die Ausstellung']);assert.ok(v({nutzungen:[]}).vstaettv.z.some(z=>z.s==='1'&&z.a==='3'));assert.deepEqual(x({nutzung:'gast',nutzungen:[],gastraum:240}),['ja','gilt']);assert.deepEqual(x({nutzung:'gast',nutzungen:[],mengen:{gast:70}}),['nein','gilt nicht']);
  assert.equal(pruefe(HAUS).e.vstaettv,undefined);assert.deepEqual(x({mengen:{versammlung:300}},'MV'),['offen','gilt wohl'],'die Verordnung dieses Landes ist nicht im Office');
  // Hessen hat eine Richtlinie statt einer Verordnung.
  const h=v({mengen:{versammlung:300}},'HE');assert.deepEqual([h.vstaettv.name,h.vstaettv.wert,h.tragwerk.satz],['Versammlungsstättenrichtlinie','gilt','Weil die Versammlungsstättenrichtlinie gilt.']);assert.ok(h.vstaettv.z.some(z=>z.v==='he-hvstaettr'&&z.s==='1'&&z.a==='1'));
  // Baden-Württemberg zählt wie Bayern nach der Fläche.
  assert.deepEqual([x({mengen:{versammlung:200}},'BW'),x({saal:100},'BW'),x({saal:435},'BW')],[['offen','die Raumgröße entscheidet'],['nein','gilt nicht'],['ja','gilt']]);
  // Gilt sie, sind die Bauteile die ihren, auch wenn das Haus Klasse 3 ist; eingeschossig genügt feuerhemmend.
  const e=v({saal:435});assert.deepEqual([e.tragwerk.wert,e.keller.wert,e.treppenraum.wert],['feuerbeständig','feuerbeständig','eigener Treppenraum']);assert.equal(e.tragwerk.satz,'Weil die Versammlungsstättenverordnung gilt.');assert.ok(e.tragwerk.z.some(z=>z.v==='by-vstaettv'&&z.s==='4'));assert.equal(v({saal:80}).tragwerk.wert,'feuerhemmend');
  assert.equal(v({saal:435,hoehe:0,geschosse:1}).tragwerk.wert,'feuerhemmend');assert.match(v({saal:435,hoehe:0,geschosse:1}).vstaettv.satz,/Dann müssen tragende Bauteile feuerhemmend sein\.$/);
  // In Worten
  assert.equal(P.ausWorten('Museum, Veranstaltungsraum 180 m², oberster Fußboden 3,50 m').werte.saal,180);assert.match(P.inWorten({nutzung:'ausstellung',saal:180}),/größter Raum für Veranstaltungen 180 m²/);
});

test('Aufzug: Wo Besucher ins Obergeschoss kommen, verlangt ihn nicht die Höhe, sondern der Zugang ohne Stufen',()=>{
  for(const l of W.LAENDER){const e=pruefe({nutzung:'ausstellung',hoehe:3.5,geschosse:2},l).e.aufzug;assert.deepEqual([e.stand,e.wert],['ja','nötig für Besucher'],l);assert.match(e.satz,/Räume für Besucher müssen aber barrierefrei erreichbar sein/,l);assert.ok(e.z.length===2,l)}
  assert.match(pruefe({nutzung:'ausstellung',hoehe:3.5,geschosse:2}).e.aufzug.satz,/^Die Bauordnung verlangt ihn erst über 13 m\. /);assert.match(pruefe({nutzung:'gast',hoehe:3.5,geschosse:2},'NW').e.aufzug.satz,/^Die Bauordnung verlangt ihn erst bei mehr als drei\. /);
  // Der Laden nur im Erdgeschoss, ein Büro, ein Wohnhaus: Es bleibt bei der Höhe. Über 13 m ist er ohnehin nötig.
  assert.equal(wert({nutzung:'wohnen',nutzungen:['laden'],unten:['laden'],mengen:{laden:80},hoehe:6,geschosse:3,wohnungen:4},'BY','aufzug'),'nicht nötig');assert.equal(wert({nutzung:'buero',hoehe:6,geschosse:3},'BY','aufzug'),'nicht nötig');assert.equal(wert({nutzung:'laden',hoehe:14,geschosse:5},'BY','aufzug'),'nötig');assert.equal(wert({nutzung:'laden',hoehe:0,geschosse:1},'BY','aufzug'),undefined);
});

test('Dasselbe Haus in den ersten acht Ländern: Verfahren, Nachweise, Aufzug, barrierefreie Wohnungen, Spielplatz',()=>{
  const je=id=>ACHT.map(l=>wert(HAUS,l,id));
  assert.deepEqual(je('verfahren'),['Genehmigungsfreistellung möglich','Kenntnisgabeverfahren möglich','Genehmigungsfreistellung möglich','Genehmigungsfreistellung möglich','Genehmigungsfreistellung möglich','Baugenehmigungsverfahren','Genehmigungsfreistellung möglich','Genehmigungsfreistellung möglich']);
  assert.deepEqual(je('aufzug'),['nicht nötig','nicht nötig','nötig','nicht nötig','nicht nötig','nicht nötig','nicht nötig','nötig']);assert.deepEqual(je('barriere'),['die eines Geschosses','so viel Fläche wie das Erdgeschoss','alle 8','mindestens 2 von 8','die eines Geschosses','die eines Geschosses','die eines Geschosses','die eines Geschosses']);
  assert.deepEqual(je('brandschutz'),['wird nicht geprüft','gibt es hier nicht','durch Prüfsachverständige bescheinigt','durch Nachweisberechtigte erstellt','wird geprüft','wird nicht geprüft','wird nicht geprüft','wird nicht geprüft']);assert.deepEqual(je('spiel'),['wenn die Gemeinde ihn verlangt','mindestens 30 m²','nötig',undefined,'mindestens 50 m²',undefined,'nötig','nötig']);
  assert.deepEqual(je('leiter'),Array(8).fill('Drehleiter oder zweite Treppe'));assert.deepEqual(je('raum'),['2,40 m hoch','2,30 m hoch','2,40 m hoch','2,40 m hoch','2,40 m hoch','2,30 m hoch','2,40 m hoch','2,40 m hoch']);
  // Jede Aussage nennt ihre Stelle, und jede Stelle steht im Auszug.
  for(const l of P.LAENDER)for(const e of pruefe(HAUS,l).ergebnisse){assert.ok(e.z.length,l+' '+e.id);for(const z of e.z)assert.ok(da.teile.has(z.v+' '+z.s),l+' '+e.id+' '+z.v+' '+z.s);assert.ok(P.GRUPPEN.some(([g])=>g===e.gruppe)&&K.THEMA.has(e.thema),e.id)}
});

test('Dasselbe Haus in den anderen acht Ländern, jedes nach seinem eigenen Wortlaut',()=>{
  const je=(id,h=HAUS)=>Object.fromEntries(DAZU.map(l=>[l,wert(h,l,id)])),G='die eines Geschosses',W0='wenn die Gemeinde sie verlangt';
  assert.deepEqual(je('verfahren'),{HB:'Genehmigungsfreistellung möglich',HH:'Vereinfachtes Verfahren',NI:'offen',RP:'Baugenehmigungsverfahren',SL:'Genehmigungsfreistellung möglich',ST:'Baugenehmigungsverfahren',SH:'Genehmigungsfreistellung möglich',TH:'Vereinfachtes Verfahren'});
  assert.deepEqual(je('barriere'),{HB:G,HH:G,NI:'alle 8',RP:'mindestens 1 von 8',SL:G,ST:G,SH:G,TH:G});assert.deepEqual(je('spiel'),{HB:'nötig',HH:'mindestens 100 m²',NI:'nötig',RP:'nötig',SL:'nötig',ST:'nötig',SH:undefined,TH:'nötig'});
  assert.deepEqual(je('brandschutz'),{HB:'Es zählt, wer ihn erstellt',HH:'wird geprüft',NI:'wird geprüft',RP:'gibt es hier nicht',SL:'wird nicht geprüft',ST:'wird nicht geprüft',SH:'wird nicht geprüft',TH:'wird nicht geprüft'});
  assert.deepEqual(je('stellplatz'),{HB:W0,HH:'keine verlangt',NI:'keine verlangt',RP:'nötig',SL:W0,ST:W0,SH:'nötig',TH:'nötig'});assert.deepEqual(new Set(Object.values(je('statik'))),new Set(['wird geprüft']));assert.deepEqual(new Set(Object.values(je('aufzug'))),new Set(['nicht nötig']));
  assert.deepEqual(DAZU.filter(l=>wert(HAUS,l,'raum')==='2,30 m hoch'),['SL','SH']);assert.deepEqual(new Set(Object.values(je('leiter'))),new Set(['Drehleiter oder zweite Treppe']));
  // Höher und größer: Aufzug, und was mit ihm kommt
  const hoch={...HAUS,hoehe:14.2,geschosse:5,wohnungen:22};assert.deepEqual(new Set(Object.values(je('aufzug',hoch))),new Set(['nötig']));assert.deepEqual(je('barriere',hoch),{HB:'alle 22',HH:'mindestens 8 von 22',NI:'alle 22',RP:'mindestens 3 von 22',SL:'alle 22',ST:G,SH:G,TH:'die von zwei Geschossen'});assert.match(pruefe(hoch,'HB').e.barriere.satz,/Mindestens 2 davon rollstuhlgerecht/);assert.match(pruefe({...HAUS,wohnungen:9},'HB').e.barriere.satz,/Mindestens eine davon rollstuhlgerecht/);
  // Wo die Grenze keine ganze Zahl ist, steht sie mit Komma da.
  assert.match(pruefe(HAUS,'HB').e.aufzug.satz,/nötig erst über 10,25 m\.$/);assert.match(pruefe(HAUS,'NI').e.aufzug.satz,/erst über 12,25 m\. Gemessen wird von der Eingangsebene, nicht vom Gelände\.$/);assert.equal(wert({...HAUS,hoehe:10.3},'HB','aufzug'),'nötig');
});

test('Rheinland-Pfalz zählt Wohnungen statt Flächen, und jede Gaststätte ist dort ein Sonderbau',()=>{
  const k=a=>pruefe(a,'RP').gk,villa={hoehe:5,wohnungen:1,geschosse:2,groesste:640,frei:true};assert.deepEqual([villa,{...villa,geschosse:3},{...villa,frei:false},{...villa,frei:null},{...villa,geschosse:null},{...villa,wohnungen:2},{...villa,wohnungen:3}].map(k),['1','2','2','1 oder 2','1 oder 2','2','3']);
  assert.deepEqual([{hoehe:10,wohnungen:9,groesste:900},{hoehe:13.01,wohnungen:2},{wohnungen:3},{hoehe:6}].map(k),['4','5','3 bis 5','1 bis 3']);assert.deepEqual([{nutzung:'buero',hoehe:4,einheiten:2,summe:380},{nutzung:'buero',hoehe:4,einheiten:2,summe:420},{nutzung:'buero',hoehe:4,einheiten:2}].map(k),['2','3','1 bis 3']);
  assert.match(pruefe(villa,'RP').e.klasse.satz,/^Oberster Fußboden 5,00 m über dem Gelände, 1 Wohnung, freistehend\./);assert.equal(wert({...villa,plan:'ja'},'RP','verfahren'),'Freistellungsverfahren möglich');assert.match(pruefe({...villa,plan:'34'},'RP').e.verfahren.satz,/^Ohne Bebauungsplan gibt es kein Freistellungsverfahren\.$/);
  // Ein Bürogebäude, nicht ein Büro in einem Wohnhaus
  assert.equal(wert({nutzung:'buero',hoehe:4,einheiten:2,summe:200},'RP','sonderbau'),'ja');assert.equal(wert({...HAUS,dazu:'buero',menge:60},'RP','sonderbau'),'nein');assert.equal(wert({...HAUS,dazu:'gast',menge:12},'RP','sonderbau'),'ja');
  assert.deepEqual([6,9].map(hoehe=>wert({...HAUS,hoehe,geschosse:3},'RP','leiter')),['ohne Drehleiter möglich','Drehleiter oder zweite Treppe']);assert.equal(wert({nutzung:'gast',gastraum:300,hoehe:4,geschosse:2,einheiten:1,summe:350},'RP','vstaettv'),'gilt nicht');assert.equal(wert({nutzung:'gast',gastraum:300,hoehe:4,geschosse:2,einheiten:1,summe:350},'SL','vstaettv'),'gilt');
});

test('Hamburg: ob das Haus freisteht und ob eine Garage darunter liegt; Niedersachsen: in welchem Baugebiet es steht',()=>{
  const h={hoehe:6,geschosse:2,wohnungen:3,groesste:120,plan:'ja'},v=(x,l,id)=>{const e=pruefe({...h,...x},l).e[id];return [e.stand,e.wert]};
  assert.deepEqual(v({frei:true},'HH','verfahren'),['ist','Genehmigungsfreistellung möglich']);assert.deepEqual(v({frei:false},'HH','verfahren'),['ist','Vereinfachtes Verfahren']);const e=pruefe(h,'HH').e.verfahren;assert.equal(e.stand,'offen');assert.deepEqual(e.fehlt,['frei']);
  assert.deepEqual([v({frei:true},'HH','statik')[1],v({frei:false},'HH','statik')[1],v({},'HH','statik')[1],v({frei:true,garage:60},'HH','statik')[1]],['wird nicht geprüft','wird geprüft','nur geprüft, wenn das Haus nicht freisteht','wird geprüft, wenn die Garage unter dem Haus liegt']);
  assert.deepEqual([v({frei:true},'HH','brandschutz')[1],v({frei:false},'HH','brandschutz')[1],v({},'HH','brandschutz')[1]],['wird nicht geprüft','wird geprüft','nur geprüft, wenn das Haus nicht freisteht']);
  // Überwiegt das Wohnen, bleibt es beim vereinfachten Verfahren, solange das Übrige klein ist: Das weiß hier niemand.
  assert.match(pruefe({...HAUS,dazu:'laden',menge:90},'HH').e.verfahren.satz,/vereinfachte Verfahren ist möglich, wenn die anderen Einheiten zusammen höchstens 400 m² haben/);assert.equal(wert({nutzung:'buero',hoehe:6,einheiten:1,summe:150,menge:40,plan:'ja'},'HH','verfahren'),'Baugenehmigungsverfahren');
  const n=x=>pruefe({...HAUS,...x},'NI').e.verfahren;assert.deepEqual([n({gebiet:'WA'}).wert,n({gebiet:'MI'}).wert,n({plan:'befreiung',gebiet:'WR'}).wert],['Genehmigungsfreistellung möglich','Vereinfachtes Verfahren','Genehmigungsfreistellung möglich']);assert.deepEqual([n({}).stand,n({}).fehlt],['offen',['gebiet']]);assert.match(n({}).satz,/das Baugebiet im Bebauungsplan/);
  const b={nutzung:'buero',hoehe:3,geschosse:2,einheiten:1,summe:300,menge:60,plan:'ja'};assert.equal(wert({...b,gebiet:'GE'},'NI','verfahren'),'Genehmigungsfreistellung möglich');assert.equal(wert({...b,gebiet:'WA'},'NI','verfahren'),'Vereinfachtes Verfahren');
  // Ohne eigenen Treppenraum nur Wohngebäude der Klassen 1 und 2; der Handlauf überall sonst auf beiden Seiten
  assert.equal(wert({...b,frei:true},'NI','treppenraum'),'eigener Treppenraum');assert.equal(wert({hoehe:3,geschosse:2,wohnungen:1,summe:200},'NI','treppenraum'),'kein eigener nötig');assert.equal(wert(HAUS,'NI','handlauf'),'auf beiden Seiten');assert.equal(wert({hoehe:3,geschosse:2,wohnungen:1,summe:200},'NI','handlauf'),undefined);
  assert.equal(wert({nutzung:'buero',hoehe:5,einheiten:3,summe:500,menge:60},'NI','brandschutz'),'wird geprüft');assert.equal(wert({hoehe:5,wohnungen:3,groesste:100,plan:'ja'},'NI','brandschutz'),'wird nicht geprüft');assert.equal(wert({hoehe:5,wohnungen:3,groesste:100,plan:'ja',garage:140},'NI','statik'),'wird geprüft, wenn die Garage unter dem Haus liegt');
});

test('Wo die Verordnung des Landes nicht im Office steht, rechnet das Muster; das Ergebnis bleibt offen, nennt sie, und die Bauteile richten sich nicht danach',()=>{
  const gast={nutzung:'gast',gastraum:300,hoehe:4,geschosse:2,einheiten:1,summe:350,garage:300},e=(l,x={})=>pruefe({...gast,...x},l).e;
  for(const [l,name] of Object.entries({MV:'VStättVO M-V',ST:'VStättVO',TH:'ThürVVTB'})){const v=e(l).vstaettv;assert.deepEqual([v.stand,v.wert,v.fehlt],['offen','gilt wohl',[]],l);assert.ok(v.satz.includes('nach dem Muster der Länder')&&v.satz.includes(name+(l==='TH'?'. Sie ist nicht im Office':' ist nicht im Office')),v.satz);assert.ok(v.z.every(z=>z.v==='bund-mvstaettvo'));assert.doesNotMatch(e(l).tragwerk.satz,/Versammlungsst/)}
  assert.deepEqual([e('MV',{gastraum:80}).vstaettv.wert,e('MV',{gastraum:80}).vstaettv.stand],['gilt wohl nicht','offen']);assert.equal(e('MV',{nutzung:'wohnen',wohnungen:4}).vstaettv,undefined);assert.match(e('NI').tragwerk.satz,/Versammlungsst/,'hier steht sie im Wortlaut');
  for(const [l,name] of Object.entries({NI:'GaStplVO',SL:'GarVO',ST:'GaVO'})){const g=e(l).garage;assert.deepEqual([g.stand,g.wert],['offen','wohl eine Mittelgarage'],l);assert.match(g.satz,new RegExp('nach dem Muster der Länder; die '+name+' ist nicht im Office'));assert.ok(g.z.every(z=>z.v==='bund-mgarvo'))}
  // Schleswig-Holstein hat beide Verordnungen im Wortlaut: Dort ist das Ergebnis fest.
  {const {vstaettv:v,garage:g,tragwerk:t}=e('SH');assert.deepEqual([v.stand,v.wert,g.wert],['ja','gilt','Mittelgarage']);assert.ok(v.z.every(z=>z.v==='sh-vstaettvo')&&g.z.every(z=>z.v==='sh-garvo'));assert.match(t.satz,/Versammlungsst/);assert.ok(!P.gebraucht(['SH']).has('bund-mvstaettvo')&&!P.gebraucht(['SH']).has('bund-mgarvo'))}
  // Was dazu gebraucht wird, lädt mit; ein Land, das alles hat, lädt kein Muster.
  assert.ok(P.gebraucht(['MV']).has('bund-mvstaettvo')&&P.gebraucht(['NI']).has('bund-mgarvo'));assert.ok(!P.gebraucht(['BY']).has('bund-mvstaettvo')&&!P.gebraucht(['BY']).has('bund-mgarvo'));
});

test('Klassen je Nutzung in Sachsen-Anhalt und Thüringen; die Garage im Saarland; der Kriterienkatalog mit Tiefgarage',()=>{
  const wohnen=k=>({hoehe:k>3?9:5,geschosse:3,wohnungen:4,groesste:120,plan:'ja'}),buero=k=>({nutzung:'buero',menge:50,einheiten:k>2?3:1,groesste:120,summe:k>2?450:300,hoehe:5,frei:false,plan:'ja'}),v=(a,l)=>wert(a,l,'verfahren');
  assert.deepEqual(['ST','TH'].map(l=>[v(wohnen(3),l),v(wohnen(4),l),v(buero(2),l),v(buero(3),l)]),[['Genehmigungsfreistellung möglich','Baugenehmigungsverfahren','Genehmigungsfreistellung möglich','Baugenehmigungsverfahren'],['Genehmigungsfreistellung möglich','Vereinfachtes Verfahren','Genehmigungsfreistellung möglich','Genehmigungsfreistellung möglich']]);
  assert.equal(v({...wohnen(3),plan:'befreiung'},'ST'),'Genehmigungsfreistellung möglich');assert.equal(v({...wohnen(3),plan:'befreiung'},'TH'),'Vereinfachtes Verfahren');
  assert.deepEqual([90,300,1200].map(garage=>wert({...HAUS,garage},'SL','brandschutz')),['wird nicht geprüft','wird meist geprüft','wird geprüft oder bescheinigt']);
  assert.match(pruefe({...wohnen(3),garage:300},'TH').e.statik.satz,/^Die Garage hat mehr als 100 m²\. Liegt sie auch nur zum Teil unter dem Haus, wird der Nachweis geprüft; sonst entscheidet der Kriterienkatalog\.$/);
  assert.deepEqual(['TH','HB'].map(l=>wert({hoehe:3,geschosse:2,wohnungen:1,summe:200},l,'stellplatz')),['keine verlangt','wenn die Gemeinde sie verlangt']);assert.deepEqual([2,3].map(geschosse=>wert({...HAUS,hoehe:3*geschosse-3,geschosse},'RP','abstell')),[undefined,'Platz nötig']);
});

test('Bremen: Am 1. Januar 2027 wechselt das Recht. Bis dahin gelten Freistellung und vereinfachtes Verfahren nur für Wohngebäude',()=>{
  const b={nutzung:'buero',menge:60,hoehe:9,geschosse:3,einheiten:3,groesste:200,plan:'ja'},v=(a,tag)=>pruefe(a,'HB',{tag}).e.verfahren.wert;assert.deepEqual([v(b,'2026-12-31'),v(b,'2027-01-01'),v({...b,plan:'34'},'2027-01-01'),v(HAUS,'2026-12-31'),v(HAUS,'2027-01-01')],['Baugenehmigungsverfahren','Genehmigungsfreistellung möglich','Vereinfachtes Verfahren','Genehmigungsfreistellung möglich','Genehmigungsfreistellung möglich']);
  assert.match(pruefe(b,'HB').e.verfahren.satz,/bis Ende 2026 nur für Wohngebäude/);const s=tag=>pruefe(HAUS,'HB',{tag}).e.stellplatz.wert;assert.deepEqual([s('2026-12-31'),s('2027-01-01')],['wenn die Gemeinde sie verlangt','keine verlangt']);assert.deepEqual(P.bald(b,o('HB')).ab,'2027-01-01');
});

test('Fristen der anderen acht Länder: wie lange das Amt hat, und wann der Antrag als genehmigt gilt',()=>{
  const f=(l,tag='2027-02-01',id='antrag')=>P.fristen(id,{tag},o(l)).map(x=>[x.tag,x.wert]),L1='Letzter Tag der Entscheidung',B='Die Frist beginnt';
  assert.deepEqual(f('HH'),[['2027-04-01',L1]]);assert.deepEqual(f('RP'),[['2027-03-01',L1]]);assert.deepEqual(f('SL'),[['2027-04-12',L1]]);assert.deepEqual(f('TH'),[['2027-05-03',L1]]);
  assert.deepEqual(f('SH'),[['2027-02-22',B],['2027-05-24',L1]]);assert.deepEqual(f('ST'),f('SH'));assert.deepEqual(f('HB'),[['2027-02-22',B],['2027-05-18',L1]]);assert.deepEqual(f('NI'),[['2027-03-01',B],['2027-06-01',L1]]);
  const satz=(l,i=0)=>P.fristen('antrag',{tag:'2027-02-01'},o(l))[i].satz;assert.match(satz('HH'),/nur im Einvernehmen mit der Bauherrschaft/);assert.match(satz('RP'),/außer im Außenbereich\. Aus wichtigem Grund .* zwei Monate/);assert.match(satz('SL'),/bis zu einen Monat/);assert.match(satz('NI'),/^Spätestens vier Wochen nach dem Eingang/);assert.match(satz('NI',1),/Nur für Wohngebäude/);assert.doesNotMatch(satz('SH',1),/Nur für Wohngebäude/);
  // Eine Klagefrist der Bayern steht nirgends sonst, und wo der Baubeginn an einer Bestätigung hängt, gibt es keinen Tag.
  for(const l of DAZU)for(const id of ['antrag','freistellung','genehmigung','vorbescheid'])for(const x of P.fristen(id,{tag:'2027-02-01'},o(l)))for(const z of x.z)assert.ok(!z.v.startsWith('by-'),l+' '+id);
  assert.deepEqual(f('NI','2027-02-01','freistellung'),[]);assert.match(P.FRISTEN.find(x=>x.id==='freistellung').regel(P.buch(o('NI')),{land:'NI'}),/^Baubeginn nach der Bestätigung der Gemeinde/);assert.deepEqual(f('RP','2027-02-01','vorbescheid'),[['2031-02-01','Bis dahin den Bauantrag stellen']]);
  // Feiertage, die nur ein Teil der Länder hat
  assert.deepEqual([['ST','2027-01-06'],['SL','2028-08-15'],['TH','2027-09-20'],['HH','2028-10-31'],['RP','2027-11-01']].map(([l,t])=>P.werktag(t,l)>t),[true,true,true,true,true]);assert.equal(P.werktag('2028-10-31','RP'),'2028-10-31');
});

test('Baden-Württemberg: Den Standsicherheitsnachweis prüft bei Wohngebäuden bis Klasse 3 niemand, außer das Haus steht auf einer großen Garage; ein Brandschutznachweis kommt nicht vor',()=>{
  const st=(a,l='BW')=>{const e=pruefe({hoehe:6,geschosse:2,plan:'ja',...a},l).e.statik;return [e.stand,e.wert]},villa={nutzung:'wohnen',wohnungen:1,groesste:340,frei:true};
  assert.deepEqual(st(villa),['nein','wird nicht geprüft']);assert.match(pruefe({...villa,hoehe:6,geschosse:2},'BW').e.statik.satz,/^Wohngebäude der Klassen 1 bis 3\. Bei mehr als einem Untergeschoss oder mehr als 4 m einseitigem Erddruck wird er doch geprüft\. .* Ingenieurkammer\. In den Erdbebengebieten, die das Land in der Anlage nennt, wird er immer geprüft\.$/);
  assert.deepEqual(st({...villa,garage:232}),['offen','wird geprüft, wenn die Garage unter dem Haus liegt']);assert.deepEqual(st({...villa,garage:180}),['nein','wird nicht geprüft']);assert.deepEqual(st({...villa,hoehe:9}),['ja','wird geprüft']);
  // Ein Büro bis 250 m² Grundfläche auch nicht; eine Schule immer
  assert.deepEqual([st({nutzung:'buero',einheiten:1,groesste:300,geschoss:240}),st({nutzung:'buero',einheiten:1,groesste:300,geschoss:260}),st({nutzung:'schule',einheiten:1,groesste:300,geschoss:200})].map(x=>x[1]),['wird nicht geprüft','wird geprüft','wird geprüft']);
  assert.deepEqual(st({...villa,garage:232},'BY'),['nein','wird nicht geprüft'],'nur dort');assert.match(pruefe(HAUS,'BW').e.brandschutz.satz,/^Den Brandschutz prüft das Amt im Baugenehmigungsverfahren/);
  // Die Garage: Größe, Rampe, Stellplatz
  const g=pruefe({...HAUS,garage:232},'BW').e.garage;assert.deepEqual([g.wert,g.satz],['Mittelgarage','232 m² Nutzfläche. Rampe höchstens 15 %, 2,75 m breit.']);
});

test('Abstandsflächen stehen beim Haus, in jedem Land mit seinem Maß; in Bayerns drei großen Städten entscheidet, was die Umgebung prägt',()=>{
  const ab=(a,l)=>{const e=pruefe(a,l).e.abstand;return [e.stand,e.wert]},villa={nutzung:'wohnen',wohnungen:1,hoehe:3.1,geschosse:2,summe:236,frei:true};
  for(const l of [...ACHT,...DAZU]){const e=pruefe(HAUS,l).e.abstand;assert.ok(e?.wert&&e.stand!=='offen',l);assert.equal(e.gruppe,'grundstueck');assert.equal(e.thema,'abstand');assert.match(e.satz,/Bebauungsplan oder Satzung können anderes festlegen\.$/,l);assert.ok(e.z.length,l)}
  assert.deepEqual([ab(HAUS,'BY'),ab(HAUS,'BW'),ab(HAUS,'MV'),ab(villa,'MV'),ab(villa,'NW'),ab(HAUS,'NW')].map(x=>x[1]),['0,4 H, mindestens 3 m','0,4 der Wandhöhe, mindestens 2,50 m','4 m','3 m','3 m','0,4 H, mindestens 3 m']);
  assert.equal(ab({...HAUS,gebiet:'GE'},'BY')[1],'0,2 H, mindestens 3 m');assert.match(pruefe(HAUS,'BW').e.abstand.satz,/das Dach zählt über 45° zu einem Viertel, über 70° ganz\. Vor Wänden bis 5 m Breite genügen 2 m\./);assert.match(pruefe(HAUS,'BE').e.abstand.satz,/das Dach hat eigene Abstandsflächen/);
  // Eine Stadt über 250 000 Einwohner: Bis jemand sagt, was die Umgebung prägt, stehen beide Maße da.
  const stadt={...villa,hoehe:6.4,geschosse:3,summe:430,gross:true},offen=pruefe(stadt).e.abstand;assert.deepEqual([offen.stand,offen.wert,offen.fehlt],['offen','1 H oder 0,4 H',['umgebung']]);assert.match(offen.satz,/^Die Stadt hat mehr als 250 000 Einwohner\. Prägen Gebäude der Klassen 1 bis 3 die nähere Umgebung, gilt 1 H, mindestens 3 m, vor bis zu zwei Wänden von höchstens 16 m Länge 0,5 H; sonst 0,4 H, mindestens 3 m\. Vor einer 8 m hohen Wand sind das 8 m oder 3,20 m\./);
  assert.deepEqual([ab({...stadt,umgebung:true},'BY'),ab({...stadt,umgebung:false},'BY'),ab({...stadt,gebiet:'MU'},'BY')],[['ist','1 H, mindestens 3 m'],['ist','0,4 H, mindestens 3 m'],['ist','0,4 H, mindestens 3 m']]);assert.equal(ab(stadt,'BW')[1],'0,4 der Wandhöhe, mindestens 2,50 m','nur in Bayern');
  assert.deepEqual(['Am Markt 1, 80331 München','90402 Nürnberg','Am Platz 1, 86150 Augsburg','82319 Starnberg','30159 Hannover','','Augsburg'].map(P.grosseGemeinde),[true,true,true,false,false,false,false]);
  // Aus der Adresse des Projekts; wer etwas anderes einträgt, geht vor.
  const q=P.vomProjekt({ort:'Am Markt 1, 80331 München',aufgabe:{nutzung:'villa'}});assert.equal(q.werte.gross,true);assert.equal(P.vomProjekt({ort:'Seestraße 12, 82319 Starnberg'}).werte.gross,undefined);assert.equal(P.vomProjekt({ort:'80331 München',haus:{gross:false}}).werte.gross,false);
});
test('Was eine niedrigere Klasse ändern würde, steht auch da, wenn niemand weiß, ob das Haus frei steht, und wenn die Fläche nur eine Untergrenze ist',()=>{
  const x={nutzung:'wohnen',wohnungen:1,hoehe:6.46,ab_eg:true,geschosse:3,summe:425.63,mindestens:['summe'],plan:'34'},l=P.hebel(x,o('BY'));assert.deepEqual(l.map(y=>[y.klasse,y.frei,y.um,y.wenn]),[[2,1,'mindestens 25 m² weniger Fläche','das Haus ohne Keller höchstens 400 m² Brutto-Grundfläche hätte']]);
  assert.deepEqual(l[0].anders.find(y=>y.name==='Treppenraum'),{name:'Treppenraum',von:'eigener Treppenraum',nach:'kein eigener nötig'});assert.equal(P.hebel({...x,frei:true},o('BY'))[0].klasse,1);assert.deepEqual(P.hebel({...x,summe:640},o('BY')),[],'zu weit weg');
});
test('Am Hang ohne Höhe des Geländes: Die Klasse bleibt offen, wenn das Gartengeschoss über sie entscheidet, und der Satz sagt, ab wann',()=>{
  const haus={nutzung:'wohnen',wohnungen:4,summe:780,hoehe:5.9,ab_eg:true,hang:3.1,geschosse:3,plan:'ja'},r=pruefe(haus,'BW');assert.equal(r.gk,'3 oder 4');assert.deepEqual([r.e.klasse.stand,r.e.klasse.fehlt],['offen',['hoehe']]);
  assert.match(r.e.klasse.satz,/Das Gartengeschoss liegt 3,10 m tiefer als das Erdgeschoss, auf seiner Seite also auch das Gelände\. Liegt es im Mittel mehr als 1,10 m unter dem Erdgeschoss, ist es Klasse 4, sonst Klasse 3\.$/);assert.match(r.e.klasse.knapp,/^Das Gartengeschoss liegt/);
  assert.equal(pruefe({...haus,wohnungen:3,summe:610,hoehe:3,hang:2.95,geschosse:2},'BW').gk,'3','auf beiden Seiten dieselbe');assert.equal(pruefe({...haus,wohnungen:1,summe:640,hoehe:6,hang:3},'BY').gk,'3 oder 5');assert.equal(pruefe({...haus,ab_eg:undefined},'BW').gk,'3','ist das Gelände bekannt, zählt es nicht');
  // Aus dem Projekt; wer die Höhe selbst einträgt, geht vor.
  const g={haeuser:[{name:'Haus 1',werte:{nutzung:'wohnen',wohnungen:4,summe:780,hoehe:5.9},belege:{hoehe:{s:1,z:'+5,90',u:1,t:3.1}}}],stellen:{1:{art:'dokument',id:'d',name:'Schnitt.pdf'}}};assert.equal(P.vomProjekt({gelesen:g}).werte.hang,3.1);const q=P.vomProjekt({gelesen:g,haus:{hoehe:7.7}}).werte;assert.deepEqual([q.hoehe,q.hang,q.ab_eg],[7.7,undefined,undefined]);
});
test('Mehrere Wohnungen, im Schnitt unter 250 m²: Nach der größten fragt niemand, der Satz nennt, wann es Klasse 5 wäre',()=>{
  const haus={nutzung:'wohnen',wohnungen:4,summe:780,hoehe:7.6,geschosse:4,plan:'ja'},r=pruefe(haus,'BW').e.klasse;assert.deepEqual([r.wert,r.stand,r.fehlt],['4','ist',[]]);assert.match(r.satz,/^Oberster Fußboden 7,60 m über dem Gelände, 4 Wohnungen mit zusammen 780 m²\. Klasse 5 wäre es nur mit einer Wohnung von mehr als 400 m²\./);
  assert.match(pruefe(haus,'NW').e.klasse.satz,/von mehr als 400 m² in einem Geschoss\./);assert.deepEqual([pruefe({...haus,wohnungen:2,summe:900}).gk,pruefe({...haus,mindestens:['summe']}).gk,pruefe({...haus,wohnungen:1}).gk,pruefe({...haus,groesste:450}).gk],['4 oder 5','4 oder 5','5','5']);
});
test('Mehrere Wohnungen ohne Gesamtfläche: Das größte Geschoss oder die Räume der Grundrisse sagen, dass keine über 400 m² hat',()=>{
  // Ein Haus aus einer Studie: 5 Wohnungen, vier Geschosse mit höchstens 240 m²
  const studie={nutzung:'wohnen',wohnungen:5,hoehe:7.65,geschosse:4,geschoss:240,plan:'befreiung'},r=pruefe(studie,'BW').e.klasse;assert.deepEqual([r.wert,r.fehlt],['4',[]]);assert.match(r.satz,/^Oberster Fußboden 7,65 m über dem Gelände, 5 Wohnungen, je Geschoss höchstens 240 m²\. Klasse 5 wäre es nur mit einer Wohnung von mehr als 400 m²\./);
  assert.equal(pruefe({...studie,wohnungen:2},'BW').gk,'4 oder 5','zwei Wohnungen auf vier Geschossen: eine könnte es haben');assert.equal(pruefe({...studie,mindestens:['geschoss']},'BW').gk,'4 oder 5');
  // Ein Mietshaus am Hang: Nur die Räume sind beschriftet, das Gelände nicht.
  const g=q=>({haeuser:[{name:'Mietshaus',werte:{nutzung:'wohnen',wohnungen:5,einheiten:5,hoehe:5.9},belege:{hoehe:{s:1,z:'+5,90',u:1,t:2.95}},hoehen:{geschosse:[{n:'Gartengeschoss',e:-1,b:-2.95,h:1},{n:'EG',e:0,b:0},{n:'OG',e:1,b:2.95},{n:'DG',e:2,b:5.9}],netto:q}}],stellen:{1:{art:'dokument',id:'d',name:'Schnitt.pdf'}}});
  const alle=[{g:'EG',q:140.2,n:8,s:1},{g:'OG',q:98.8,n:6,s:1},{g:'DG',q:89.2,n:5,s:1}],w=P.vomProjekt({gelesen:g(alle)}).werte;assert.equal(w.netto,328.2);const k=pruefe({...w,plan:'ja'}).e.klasse;assert.deepEqual([k.wert,k.fehlt],['3 oder 4',['hoehe']]);
  assert.match(pruefe({...w,plan:'ja',hoehe:7.4,ab_eg:undefined,hang:undefined}).e.klasse.satz,/^Oberster Fußboden 7,40 m über dem Gelände, 5 Wohnungen, in den Grundrissen Räume mit zusammen 328 m²\. Klasse 5 wäre es nur mit einer Wohnung/);
  // Fehlt ein Geschoss in den Grundrissen, sagen die übrigen nichts. In einem Einfamilienhaus zählt weiter die Fläche selbst.
  assert.equal(P.vomProjekt({gelesen:g(alle.slice(1))}).werte.netto,undefined);const e=g(alle);Object.assign(e.haeuser[0].werte,{wohnungen:1,einheiten:1});assert.equal(P.vomProjekt({gelesen:e}).werte.netto,undefined);
});
test('Mehrere Häuser: Die Seite beginnt mit dem strengsten; am Hang zählt mit, wie tief das Gelände reicht, bei gleicher Höhe das größere',()=>{
  const haus=(name,hoehe,summe,t)=>({name,werte:{nutzung:'wohnen',wohnungen:4,hoehe,summe},belege:{hoehe:{s:1,z:'',...(t?{u:1,t}:{})}}}),erst=(...h)=>P.vomProjekt({gelesen:{haeuser:h,stellen:{}}}).name;
  assert.deepEqual([erst(haus('A',6,600),haus('B',9,500)),erst(haus('A',6,600,2.9),haus('B',6,500,3.1)),erst(haus('A',6,600,3),haus('B',6,800,3)),erst(haus('A',6,800),haus('B',6,600)),erst(haus('A',7.5,600),haus('B',6,600,3))],['B','B','B','A','B']);
});
test('Erdbebengebiet in Baden-Württemberg: Ob die Gemeinde in der Anlage steht, sieht das Office selbst nach und fragt nicht',()=>{
  const liste=da.teile.get('bw-lbovvo anlage');assert.ok(liste,'die Anlage wird mitgeladen');assert.ok(P.gebraucht(['BW']).get('bw-lbovvo').has('anlage'));
  assert.deepEqual(['Am Hang 3, Musterstadt','Am Hang 3, 72072 Tübingen','Am Hang 3 Albstadt','Seegasse 1, 88662 Überlingen, Deutschland','Seestraße 12'].map(P.gemeindeAus),['Musterstadt','Tübingen','Albstadt','Überlingen','']);
  const e=o=>{const x=P.erdbeben(o,liste);return x&&[x.art,x.name]};assert.deepEqual(['Tübingen','Überlingen','Reutlingen','Leibertingen-Kreenheinstetten','Tübingen-Hirschau','Bad Musterhausen',''].map(e),[['ganz','Tübingen'],['nicht','Überlingen'],['teil','Reutlingen'],['teil','Leibertingen'],['ganz','Tübingen'],['nicht','Bad Musterhausen'],null]);assert.equal(P.erdbeben('Tübingen',null),null);
  const haus={nutzung:'wohnen',wohnungen:3,summe:600,hoehe:5.5,geschosse:3,plan:'ja'},st=(g,x={})=>{const y=pruefe({...haus,...x,gemeinde:g},'BW').e.statik;return [y.stand,y.wert,y.satz]};
  assert.deepEqual(st('Überlingen'),['nein','wird nicht geprüft','Wohngebäude der Klassen 1 bis 3. Bei mehr als einem Untergeschoss oder mehr als 4 m einseitigem Erddruck wird er doch geprüft. Verfasst wird er von jemandem aus der Liste der Ingenieurkammer. Überlingen steht nicht auf der Liste der Erdbebengebiete, in denen er immer geprüft wird.']);
  assert.deepEqual(st('Tübingen'),['ja','wird geprüft','Tübingen liegt in einem Erdbebengebiet: Dort wird er auch bei Häusern geprüft, die es sonst nicht brauchen.']);
  const r=st('Reutlingen');assert.deepEqual(r.slice(0,2),['offen','hängt von der Gemarkung ab']);assert.match(r[2],/^Reutlingen steht auf der Liste der Erdbebengebiete, in denen er immer geprüft wird, aber nur die Gemarkungen Bronnweiler, .* Liegt das Grundstück außerhalb, wird er bei diesem Haus nicht geprüft\.$/);
  assert.match(st('')[2],/In den Erdbebengebieten, die das Land in der Anlage nennt, wird er immer geprüft\.$/);
  // Die Klasse steht noch nicht fest: Was in der kleineren gilt, steht schon da.
  assert.deepEqual(st('Überlingen',{hoehe:5.9,ab_eg:true,hang:3}),['offen','hängt von der Gebäudeklasse ab','In Klasse 3 wird er bei einem Wohnhaus nicht geprüft. Überlingen steht nicht auf der Liste der Erdbebengebiete, in denen er immer geprüft wird.']);
  assert.doesNotMatch(pruefe({...haus,gemeinde:'Tübingen'},'BY').e.statik.satz,/Erdbeben/);
  assert.equal(P.vomProjekt({ort:'Am Hang 3, Überlingen'}).werte.gemeinde,'Überlingen');
});
test('Eine Tiefgarage ist eine geschlossene Garage; dass es eine ist, sagt der Plan',()=>{
  const g={haeuser:[{name:'Villa',werte:{nutzung:'wohnen',wohnungen:1,hoehe:5,garage:232},belege:{garage:{s:1,z:'Tiefgarage 232,00 m2'}}}],stellen:{1:{art:'dokument',id:'d',name:'Grundriss UG.pdf'}}},q=P.vomProjekt({gelesen:g});assert.equal(q.werte.tief,true);
  assert.match(pruefe(q.werte,'BW').e.garage.satz,/^232 m² Nutzfläche\. Als Tiefgarage ist sie eine geschlossene Garage\./);assert.match(P.inWorten(q.werte),/Tiefgarage 232 m²/);g.haeuser[0].belege.garage.z='GARAGE 232,00 m2';assert.equal(P.vomProjekt({gelesen:g}).werte.tief,undefined);
});

test('Was am Verfahren hängt: Befreiung, Sonderbau, kein Plan; was fehlt, bleibt offen und wird nicht angenommen',()=>{
  assert.equal(wert({...HAUS,plan:'befreiung'},'BY','verfahren'),'Vereinfachtes Verfahren');assert.match(pruefe({...HAUS,plan:'befreiung'}).e.verfahren.satz,/Befreiung oder Ausnahme gibt es keine Genehmigungsfreistellung/);assert.match(pruefe({...HAUS,plan:'befreiung'},'MV').e.verfahren.satz,/sobald die Befreiung erteilt ist/);assert.equal(wert({...HAUS,plan:'34'},'BY','verfahren'),'Vereinfachtes Verfahren');
  const v=pruefe({...HAUS,plan:''}).e.verfahren;assert.equal(v.stand,'offen');assert.deepEqual(v.fehlt,['plan']);
  assert.deepEqual(ACHT.map(l=>wert({nutzung:'laden',hoehe:0,geschosse:1,einheiten:1,groesste:900,menge:850,plan:'ja'},l,'sonderbau')),['nein','ja','kein großer','nein','ja','ja','ja','ja']);assert.equal(wert({nutzung:'kita',hoehe:3,einheiten:1,groesste:300,menge:40},'BY','sonderbau'),'ja');assert.match(pruefe({nutzung:'gast',hoehe:3,einheiten:1,groesste:300}).e.sonderbau.satz,/Gastplätze/);
  const hoch=pruefe({...HAUS,hoehe:23,geschosse:8});assert.equal(hoch.e.sonderbau.wert,'ja');assert.equal(hoch.e.verfahren.wert,'Baugenehmigungsverfahren');
  assert.equal(wert({...HAUS,hoehe:14,geschosse:5,wohnungen:20},'BY','barriere'),'mindestens 7 von 20');assert.equal(wert({hoehe:3,geschosse:2,wohnungen:1,groesste:200,frei:true},'BY','barriere'),'nicht verlangt');
  // Ein eingeschossiges Haus braucht weder Treppe noch Treppenraum.
  const flach=pruefe({hoehe:.1,geschosse:1,wohnungen:3,groesste:90},'BW').e;assert.equal(flach.treppe,undefined);assert.equal(flach.treppenraum,undefined);
});

test('Ausnahmen, die im Satz daneben stehen: kleinere Sonderbauten, Gaststätten, Garagen, Räume für viele, Einheiten über zwei Ebenen',()=>{
  const gast={nutzung:'gast',menge:60,hoehe:4,geschosse:2,einheiten:3,groesste:200,plan:'ja'};
  // Nordrhein-Westfalen: Die Liste nennt nur die großen Sonderbauten; die Freistellung gilt für keinen (§ 63 Abs. 1, § 50 Abs. 1).
  let r=pruefe(gast,'NW').e;assert.deepEqual([r.sonderbau.stand,r.sonderbau.wert],['offen','kein großer']);assert.deepEqual([r.verfahren.stand,r.verfahren.wert],['offen','Genehmigungsfreistellung oder vereinfachtes Verfahren']);assert.equal(r.brandschutz.stand,'offen');assert.ok(r.verfahren.z.some(z=>z.s==='50'&&z.a==='1'));
  assert.equal(wert({...gast,plan:'34'},'NW','verfahren'),'Vereinfachtes Verfahren');assert.equal(wert({...gast,menge:260},'NW','sonderbau'),'großer Sonderbau');assert.equal(pruefe({...HAUS,wohnungen:6,hoehe:5},'NW').e.verfahren.stand,'ist','ein Wohnhaus ist keiner');
  assert.equal(wert({...HAUS,garage:1200},'NW','verfahren'),'Baugenehmigungsverfahren','Garagen über 1 000 m² sind große Sonderbauten');assert.equal(wert({...HAUS,garage:1200},'BY','sonderbau'),'nein','in Bayern nicht');
  // Baden-Württemberg: kein Kenntnisgabeverfahren für Gaststätten; Brandenburg und Mecklenburg-Vorpommern sagen, für wen es gilt.
  r=pruefe({...gast,menge:30},'BW').e;assert.equal(r.verfahren.wert,'Vereinfachtes Verfahren');assert.match(r.verfahren.satz,/ohne Gaststätten/);assert.equal(wert({nutzung:'laden',menge:200,hoehe:4,geschosse:2,einheiten:3,groesste:150,plan:'ja'},'BW','verfahren'),'Kenntnisgabeverfahren möglich');
  assert.match(pruefe({...HAUS},'BB').e.verfahren.satz,/nur für Wohngebäude der Klassen 1 bis 3/);
  // Mecklenburg-Vorpommern: Mit einer Mittelgarage wird der Brandschutznachweis geprüft, dann bleibt nur das volle Verfahren (§ 63 Abs. 1, § 66 Abs. 3).
  r=pruefe({...HAUS,garage:320},'MV').e;assert.equal(r.verfahren.wert,'Baugenehmigungsverfahren');assert.match(r.verfahren.satz,/Garage/);assert.equal(wert({...HAUS,garage:90},'MV','verfahren'),'Genehmigungsfreistellung möglich');assert.equal(wert({...HAUS,garage:320},'BY','verfahren'),'Genehmigungsfreistellung möglich');
  // Ein Raum für mehr als 100 Personen genügt; gezählt wird der größte.
  const saal=n=>({nutzung:'versammlung',menge:n,hoehe:4,geschosse:2,einheiten:1,groesste:350,frei:true,plan:'ja'});assert.deepEqual(ACHT.map(l=>wert(saal(150),l,'sonderbau')),['ja','ja','kein großer','nein','ja','ja','ja','ja']);assert.match(pruefe(saal(80)).e.sonderbau.satz,/ab mehr als 200 Besuchern/);
  // Eine Einheit über zwei Ebenen: Nordrhein-Westfalen zählt je Geschoss.
  assert.equal(pruefe({...HAUS,groesste:600}).gk,'5');r=pruefe({...HAUS,groesste:600},'NW');assert.equal(r.gk,'4 oder 5');assert.match(r.e.klasse.satz,/in einem Geschoss/);assert.equal(pruefe({...HAUS,groesste:600,geschoss:380},'NW').gk,'4');assert.equal(pruefe({hoehe:8,geschosse:1,einheiten:1,groesste:600},'NW').gk,'5');
  // Mehr als 1 600 m² im Geschoss, unten ein Laden: Ob es noch ein Wohngebäude ist, entscheidet hier niemand.
  r=pruefe({...HAUS,dazu:'laden',menge:300,geschoss:1700}).e;assert.equal(r.sonderbau.stand,'offen');assert.equal(r.verfahren.stand,'offen');assert.doesNotMatch(JSON.stringify(Object.values(r).map(x=>x.satz)),/ "|\. \.|undefined/);
  // Nordrhein-Westfalen: eingeschossig bis 200 m² ohne Bescheinigung (§ 68 Abs. 3); ohne die Fläche steht die Ausnahme daneben.
  const flach=(geschoss,geschosse=1)=>pruefe({nutzung:'buero',menge:60,hoehe:geschosse>1?3:.2,geschosse,geschoss,einheiten:1,summe:150,groesste:150,frei:true,plan:'ja'},'NW').e.statik;
  assert.deepEqual([flach(180).wert,flach(200).wert,flach(260).wert,flach(180,2).wert],['wird nicht geprüft','wird nicht geprüft','durch Prüfsachverständige bescheinigt','durch Prüfsachverständige bescheinigt']);assert.match(flach(180).satz,/^Eingeschossig, höchstens 200/);assert.match(flach(null).satz,/Eingeschossige Häuser bis 200\sm² Grundfläche brauchen es nicht/);assert.doesNotMatch(flach(null,2).satz,/Eingeschossige/);
});

test('Saarland seit Dezember 2026: Wohngebäude auch im Innenbereich freigestellt, eine Abweichung steht nicht mehr im Weg, kein Raum für Kinderwagen verlangt',()=>{
  const h=a=>pruefe({...HAUS,...a},'SL').e;let v=h({plan:'34'}).verfahren;
  assert.deepEqual([v.stand,v.wert],['offen','Genehmigungsfreistellung oder vereinfachtes Verfahren']);assert.match(v.satz,/wenn es nach § 34 BauGB zulässig ist; sonst/);assert.ok(v.z.some(z=>z.s==='63'&&z.a==='3'));
  assert.equal(wert({nutzung:'buero',menge:90,hoehe:9,geschosse:3,einheiten:3,groesste:200,plan:'34'},'SL','verfahren'),'Vereinfachtes Verfahren','nur Wohngebäude');
  v=h({plan:'ja'}).verfahren;assert.equal(v.wert,'Genehmigungsfreistellung möglich');assert.match(v.satz,/ohne Befreiung\. .* Eine Abweichung von der Bauordnung ist gesondert zu beantragen\./);assert.equal(h({plan:'befreiung'}).verfahren.wert,'Vereinfachtes Verfahren');
  assert.equal(wert(HAUS,'SL','abstell'),undefined);assert.equal(wert(HAUS,'NI','abstell'),'Platz nötig');
  const z=new Map(P.vergleich({tag:HEUTE,...da}).flatMap(x=>x.zeilen).map(x=>[x.id,x.je.SL]));assert.deepEqual([z.get('geltung').satz,z.get('vorbescheid').satz,z.get('grenze').satz.slice(-13),z.get('abstell')],['fünf Jahre; höchstens ein Jahr unterbrochen','fünf Jahre','zusammen 18 m',undefined]);
});

test('Hessen: bis zum Rohfußboden gemessen, Nachweisberechtigte, Freistellung auch im Innenbereich, Gasträume nach Fläche, die Abstandsfläche abgerundet',()=>{
  const h=(a,x)=>pruefe({...HAUS,...a},'HE',x).e;
  // Klasse 4 zählt je Geschoss wie in Nordrhein-Westfalen; an der Grenze steht, dass der rohe Boden zählt (§ 2 Abs. 4 HBO).
  assert.match(h({hoehe:7.1}).klasse.satz,/0,10 m über der Grenze von 7 m; bis 7 m wäre es Klasse 3\. Das Gelände im Mittel genau bestimmen\. Gemessen wird bis zum Rohfußboden/);assert.doesNotMatch(h({}).klasse.satz,/Rohfußboden/);assert.equal(pruefe({...HAUS,groesste:600},'HE').gk,'4 oder 5');
  // § 68 HBO: Prüfsachverständige bescheinigen, Nachweisberechtigte erstellen; bei Sonderbauten prüft das Amt.
  assert.deepEqual([h({}).statik.wert,h({}).brandschutz.wert],['durch Prüfsachverständige bescheinigt','durch Nachweisberechtigte erstellt']);assert.deepEqual([h({hoehe:6.5}).statik.wert,h({hoehe:6.5}).brandschutz.wert],['durch Nachweisberechtigte erstellt','wird nicht geprüft']);
  assert.equal(h({hoehe:6.5,garage:300}).brandschutz.wert,'durch Nachweisberechtigte erstellt','Mittelgarage');assert.equal(h({hoehe:6.5,garage:1200}).brandschutz.wert,'durch Prüfsachverständige bescheinigt','Großgarage');assert.equal(h({hoehe:14,geschosse:5}).brandschutz.wert,'durch Prüfsachverständige bescheinigt');
  assert.deepEqual([h({hoehe:23,geschosse:8}).statik.wert,h({hoehe:23,geschosse:8}).brandschutz.wert],['wird geprüft','wird geprüft']);
  // § 64a HBO: bis Ende 2030 auch nach § 34 BauGB, aber nur Wohngebäude.
  let v=h({plan:'34'}).verfahren;assert.deepEqual([v.stand,v.wert],['offen','Genehmigungsfreistellung oder vereinfachtes Verfahren']);assert.match(v.satz,/§ 34 BauGB zulässig ist und keine Abweichung braucht/);assert.ok(v.z.some(z=>z.s==='64a'));assert.equal(wert({nutzung:'buero',menge:90,hoehe:9,geschosse:3,einheiten:3,groesste:200,plan:'34'},'HE','verfahren'),'Vereinfachtes Verfahren');assert.equal(h({plan:'befreiung'}).verfahren.wert,'Vereinfachtes Verfahren');
  // Sonderbau: Gasträume nach Fläche; Kinder und große Büros zählen nur außerhalb des Erdgeschosses (§ 2 Abs. 9 HBO).
  const g=(gastraum,geschosse=2)=>pruefe({nutzung:'gast',gastraum,hoehe:3,geschosse,einheiten:1,groesste:220,frei:true,plan:'ja'},'HE').e.sonderbau;assert.deepEqual([g(130).wert,g(90).stand,g(90,1).wert,g(60).wert],['ja','offen','nein','nein']);assert.match(g(90).satz,/außerhalb des Erdgeschosses zusammen mehr als 70 m²/);assert.match(g(null).satz,/Es fehlt die Fläche der Gasträume/);
  const kita=n=>pruefe({nutzung:'kita',menge:40,hoehe:n>1?3:.2,geschosse:n,einheiten:1,groesste:220,frei:true,plan:'ja'},'HE').e.sonderbau;assert.deepEqual([kita(2).stand,kita(1).wert],['offen','nein']);
  const buero=(menge,geschosse)=>pruefe({nutzung:'buero',menge,hoehe:geschosse>1?6:.2,geschosse,einheiten:2,groesste:500,plan:'ja'},'HE').e.sonderbau;assert.deepEqual([buero(450,3).stand,buero(450,1).wert,buero(300,3).wert],['offen','nein','nein']);
  // Wonach das Formular fragt: Gastplätze zählt Hessen nicht, Kinder auch nicht; Baden-Württemberg zählt alle Büroflächen.
  const fragt=(art,l)=>P.zaehlt(art,P.buch(o(l)))?.[0]||null;assert.deepEqual([fragt('gast','HE'),fragt('gast','BE'),fragt('kita','HE'),fragt('kita','BE'),fragt('buero','BW'),fragt('buero','HE'),fragt('schule','BY')],[null,'Gastplätze',null,'Kinder',null,'Größter Büroraum',null]);assert.deepEqual(P.ausWorten('Gaststätte, 2 Geschosse, Gasträume 95 m²').werte,{geschosse:2,gastraum:95,nutzung:'gast'});
  // Barrierefrei: ein Fünftel, höchstens 20; Spielplatz ab der dreizehnten Wohnung
  assert.deepEqual([3,8,16,240].map(n=>h({wohnungen:n}).barriere.wert),['mindestens 1 von 3','mindestens 2 von 8','mindestens 4 von 16','mindestens 20 von 240']);assert.deepEqual([h({wohnungen:12}).spiel,h({wohnungen:13}).spiel.wert],[undefined,'nötig']);assert.match(h({}).stellplatz.satz,/kreisfreien Städten bis Ende 2030: bis 14 Wohnungen keine/);
  // Abstandsfläche auf 0,10 m abgerundet, nie unter 2,50 m; Garage an der Grenze bis 25 m² Wand; Arbeitsstätten brauchen ein höheres Geländer.
  const m=(id,x,angaben=HAUS)=>P.messen(id,x,o('HE',{angaben})),a=x=>m('abstand',x)[0];assert.equal(a({wand:'9,6',dach:'3',neigung:'50',ist:'4,1'}).satz,'Zu nah: 4,20 m nötig. H = 9,60 + 1/3 × 3,00 = 10,60 m; 0,4 × 10,60 = 4,24 m, abgerundet 4,20 m.');assert.equal(a({wand:'9,6',dach:'4',neigung:'45',giebel:'ja'}).wert,'4,60 m');assert.equal(a({wand:'5'}).wert,'2,50 m');assert.equal(a({wand:'10'}).satz,'0,4 × 10,00 = 4,00 m.');
  assert.match(m('grenze',{hoehe:'2,9',laenge:'9'})[0].satz,/höchstens 25 m² Wandfläche/);assert.equal(m('grenze',{hoehe:'2,6',laenge:'9'})[0].stand,'gut');assert.match(m('gelaender',{absturz:'5',hoehe:'0,9'})[1].satz,/Reicht: mindestens 0,90 m\. Bei Arbeitsstätten 1,00 m\./);
});

test('Berlin: Aufzug ab dem fünften Geschoss und mit ihm die Hälfte barrierefrei, keine Stellplätze, Spielfläche je Wohnung, die Genehmigung mit zwei Fristen',()=>{
  const b=a=>pruefe({...HAUS,...a},'BE').e,hoch=b({hoehe:14,geschosse:5,wohnungen:20});
  assert.equal(hoch.aufzug.wert,'nötig');assert.match(b({}).aufzug.satz,/nötig erst bei mehr als vier/);assert.equal(hoch.barriere.wert,'mindestens 10 von 20');assert.match(hoch.barriere.satz,/barrierefrei erreichbar sind mindestens 15\./);assert.match(b({hoehe:14,geschosse:6,wohnungen:120}).barriere.satz,/Je 100 Wohnungen ist eine davon rollstuhlgerecht/);
  assert.deepEqual([hoch.stellplatz.stand,hoch.stellplatz.wert],['nein','keine verlangt']);assert.deepEqual([7,12,13,120].map(n=>b({wohnungen:n}).spiel.wert),['mindestens 50 m²','mindestens 50 m²','soll 52 m² haben','soll 480 m² haben']);assert.equal(b({wohnungen:6}).spiel,undefined);
  assert.match(b({plan:'befreiung'}).verfahren.satz,/sobald die Befreiung erteilt ist/);assert.equal(b({plan:'34'}).verfahren.wert,'Vereinfachtes Verfahren');assert.match(b({plan:'34'}).verfahren.satz,/nur freigestellt, wenn ein planungsrechtlicher Bescheid/);assert.deepEqual(b({plan:'34'}).verfahren.z.map(z=>z.s),['63','62']);assert.deepEqual([b({}).statik.wert,b({}).brandschutz.wert],['wird geprüft','wird geprüft']);assert.equal(b({hoehe:6,wohnungen:2,summe:280,groesste:null}).raum.wert,'Höhe frei');
  const m=(id,x,angaben=HAUS)=>P.messen(id,x,o('BE',{angaben}))[0];assert.match(m('abstand',{wand:'9,6',dach:'3',neigung:'50'}).satz,/^0,4 × 9,60 = 3,84 m\. Das Dach hat eine eigene Abstandsfläche\.$/);assert.equal(m('abstand',{wand:'8,5'},{hoehe:6,geschosse:3,wohnungen:2,summe:260}).wert,'3,00 m');
  const f=(id,tag,l,x={})=>P.fristen(id,{tag},o(l,x)).map(r=>r.tag+' '+r.wert);
  // Die Gemeinde ist zugleich das Amt: Auch ohne Bebauungsplan gelten für die Stellungnahmen keine zwei Monate.
  for(const plan of ['ja','34'])assert.deepEqual(f('antrag','2027-01-11','BE',{angaben:{plan}}),['2027-02-11 Stellungnahmen liegen vor','2027-03-11 Letzter Tag der Entscheidung'],plan);assert.match(P.fristen('antrag',{tag:'2027-01-11'},o('BE'))[1].satz,/Dann gilt die Genehmigung als erteilt/);
  assert.deepEqual(f('genehmigung','2027-01-11','BE').slice(1),['2029-01-11 Bis dahin mit dem Bau beginnen','2033-01-11 Bis dahin fertig sein']);assert.match(P.FRISTEN.find(x=>x.id==='genehmigung').regel(P.buch(o('BE')),{land:'BE'}),/Baubeginn binnen zwei Jahren; fertig binnen sechs$/);
  // Hessen: Die Frist der Gemeinde beginnt spätestens nach zwei Wochen; drei Monate ab dem vollständigen Antrag.
  assert.deepEqual(f('freistellung','2027-01-11','HE'),['2027-02-26 Baubeginn spätestens möglich']);assert.deepEqual(f('antrag','2027-01-11','HE'),['2027-04-12 Letzter Tag der Entscheidung']);assert.deepEqual(f('genehmigung','2027-01-11','HE')[1],'2032-01-11 Bis dahin mit dem Bau beginnen');
  // Frauentag in Berlin, Fronleichnam in Hessen, Allerheiligen in keinem von beiden
  assert.deepEqual([P.werktag('2027-03-08','BE'),P.werktag('2027-03-08','HE'),P.werktag('2027-05-27','HE'),P.werktag('2027-05-27','BE'),P.werktag('2027-11-01','HE')],['2027-03-09','2027-03-08','2027-05-28','2027-05-27','2027-11-01']);
});

test('Der 1. Januar 2027: Bayern und Brandenburg rechnen mit der neuen Fassung, im neuen Wortlaut hat jede Zahl Halt, und das Haus sagt vorher, was sich ändert',()=>{
  const NEU='2027-01-01',jan=wortlaut();for(const v of JSON.parse(lies('tests/browser/fixtures/vorschriften-januar.json')))for(const x of v.teile)jan.teile.set(v.id+' '+x.schluessel,{...jan.teile.get(v.id+' '+x.schluessel),...x,inhalt:[...x.inhalt,...(jan.teile.get(v.id+' '+x.schluessel)?.inhalt||[]).filter(a=>!x.inhalt.some(y=>y[1]===a[1]))]});
  for(const z of P.alleZellen(['BY','BB']))if(!(z.bis&&z.bis<=NEU)){assert.equal(K.pruefe(z,jan.teile,NEU,''),'gilt',[z.zeile,z.v,z.s,z.a,z.anker].join(' '));if(z.ab)assert.deepEqual(ohneBeleg(z,jan.teile),[],z.zeile+' '+z.land+': '+z.satz)}
  for(const z of P.alleZellen())if(z.bis)assert.ok(P.alleZellen().some(y=>y.zeile===z.zeile&&y.land===z.land&&y.ab===z.bis),'nach «bis» folgt ein «ab»: '+z.zeile+' '+z.land);
  // Was erst ab dem Tag gilt, darf im heutigen Wortlaut noch keinen Halt finden: Sonst stünde die alte Fassung als Beleg da. Ausnahme: § 69 Abs. 7 BbgBO gilt schon.
  assert.deepEqual(P.alleZellen().filter(z=>z.ab&&K.pruefe(z,da.teile,HEUTE,da.koepfe.get(z.v)||'')!=='ab').map(z=>z.zeile+' '+z.land),['entscheidung BB']);
  const am=(a,l,tag)=>{const r=P.pruefen(a,o(l,{tag,...(tag>=NEU?{...jan,heute:tag}:{})}));return Object.fromEntries(r.ergebnisse.map(e=>[e.id,e]))},b=(a,l)=>P.bald(a,o(l));
  // Brandenburg: Aus der Bauanzeige wird die Genehmigungsfreistellung, für alles außer Sonderbauten, auch im Innenbereich.
  assert.equal(am(HAUS,'BB',HEUTE).verfahren.wert,'Baugenehmigungsverfahren');let r=am(HAUS,'BB',NEU);assert.equal(r.verfahren.wert,'Genehmigungsfreistellung möglich');assert.match(r.verfahren.satz,/Baubeginn nach sechs Wochen/);assert.match(am({...HAUS,plan:'befreiung'},'BB',NEU).verfahren.satz,/sobald die Befreiung erteilt ist/);
  r=am({...HAUS,plan:'34'},'BB',NEU).verfahren;assert.deepEqual([r.stand,r.wert],['offen','Genehmigungsfreistellung oder vereinfachtes Verfahren']);assert.match(r.satz,/Innenbereich .* § 34 BauGB/);assert.equal(am({...HAUS,hoehe:23,geschosse:8},'BB',NEU).verfahren.wert,'Baugenehmigungsverfahren');
  assert.deepEqual([b(HAUS,'BB').ab,b(HAUS,'BB').anders.map(e=>e.name+': '+e.wert)],[NEU,['Verfahren: Genehmigungsfreistellung möglich']]);
  assert.deepEqual(P.fristen('antrag',{tag:'2027-01-11'},o('BB',{...jan,heute:NEU,tag:NEU,angaben:{plan:'ja'}})).map(x=>x.tag+' '+x.wert),['2027-02-11 Stellungnahmen liegen vor','2027-03-11 Letzter Tag der Entscheidung','2027-05-03 Danach gilt er als genehmigt']);assert.equal(P.fristen('freistellung',{tag:'2027-01-11'},o('BB',jan))[0].tag,'2027-02-23');
  // Bayern: Mittelgaragen brauchen keinen geprüften Brandschutznachweis mehr, erdgeschossige Läden bis 2 000 m² sind kein Sonderbau.
  assert.deepEqual([b({...HAUS,garage:320},'BY').ab,b({...HAUS,garage:320},'BY').anders.map(e=>e.name+': '+e.wert)],[NEU,['Brandschutznachweis: wird nicht geprüft']]);assert.equal(b(HAUS,'BY'),null,'ohne Garage bleibt alles, wie es ist');assert.equal(b(HAUS,'NW'),null);
  const laden={nutzung:'laden',menge:1500,hoehe:0,geschosse:1,einheiten:1,groesste:1800,geschoss:1800,plan:'ja'};assert.equal(am(laden,'BY',HEUTE).sonderbau.wert,'ja');assert.equal(am(laden,'BY',NEU).sonderbau.wert,'nein');assert.equal(am({...laden,geschoss:2100},'BY',NEU).sonderbau.wert,'ja');assert.equal(am({...laden,geschosse:2},'BY',NEU).sonderbau.wert,'ja');
});

test('Nachmessen: ein Raum, ein Rettungsfenster, ein Geländer, eine Abstandsfläche, jedes nach dem Recht des Landes',()=>{
  const m=(id,x,l='BY',mehr={})=>P.messen(id,x,o(l,mehr)).map(e=>[e.stand,e.wert]);
  assert.deepEqual(m('aufenthalt',{flaeche:'24',hoehe:'2,35',fenster:'2,9'}),[['schlecht','2,35 m hoch'],['schlecht','Fenster 2,90 m²']]);assert.deepEqual(m('aufenthalt',{flaeche:'24',hoehe:'2,35',fenster:'2,9'},'BW').map(x=>x[0]),['gut','gut']);
  assert.deepEqual(m('rettfenster',{breite:'0,9',hoehe:'1',bruestung:'1,1'}).map(x=>x[0]),['gut'],'Bayern: 0,60 × 1,00 m');assert.deepEqual(m('rettfenster',{breite:'0,9',hoehe:'1',bruestung:'1,1'},'SN').map(x=>x[0]),['schlecht']);assert.match(P.messen('rettfenster',{breite:'0,9',hoehe:'1',bruestung:'1,1'},o('NW'))[0].satz,/nur, wenn eine Umnutzung neuen Wohnraum schafft/);assert.equal(m('rettfenster',{breite:'1',hoehe:'1,2',bruestung:'1,3'},'NW')[0][0],'schlecht','Brüstung über 1,20 m');
  assert.deepEqual(m('gelaender',{absturz:'13',hoehe:'1'},'NW'),[['ja','Umwehrung nötig'],['schlecht','1,00 m']]);assert.equal(m('gelaender',{absturz:'0,6'})[0][0],'ja');assert.equal(m('gelaender',{absturz:'0,6'},'BW')[0][0],'nein');assert.deepEqual(m('weg',{laenge:'35'}),[['gut','35,00 m']]);assert.equal(m('weg',{laenge:'35,2'})[0][0],'schlecht');
  const a=P.messen('abstand',{wand:'9,2',dach:'3',neigung:'35',ist:'4'},o('BY'));assert.equal(a[0].satz,'Zu nah: 4,08 m nötig. H = 9,20 + 1/3 × 3,00 = 10,20 m; 0,4 × 10,20 = 4,08 m.');assert.equal(a[0].stand,'schlecht');assert.equal(m('abstand',{wand:'5'})[0][1],'3,00 m','nie unter dem Mindestmaß');
  // Vor dem Giebel zählt das Dach anders: in seiner Form, zu einem Viertel, zu einem Drittel. Wer ihn vergisst, baut zu nah.
  const g=l=>P.messen('abstand',{wand:'9,2',dach:'3',neigung:'35',giebel:'ja'},o(l,{angaben:{hoehe:9,groesste:100}}))[0];assert.deepEqual(ACHT.map(l=>g(l).wert),['4,88 m','3,98 m','4,08 m','4,20 m','4,88 m','4,88 m','4,88 m','4,00 m']);assert.match(g('BY').satz,/an der Traufe 3,68 m/);
  // Über 250 000 Einwohner in Bayern: ein flaches Dach zählt dort nicht mit, der Giebel zu einem Drittel (Art. 6 Abs. 5a).
  const stadt=x=>P.messen('abstand',{wand:'6',dach:'3',...x},o('BY',{angaben:{hoehe:5,groesste:100,gross:true}}))[0].satz;assert.match(stadt({neigung:'35'}),/1 H: 6,00 m/);assert.match(stadt({neigung:'50'}),/1 H: 7,00 m/);assert.match(stadt({neigung:'35',giebel:'ja'}),/1 H: 7,00 m/);
  for(const d of P.MESSEN)for(const l of P.LAENDER){assert.ok(K.THEMA.has(d.thema),d.id);assert.deepEqual(P.messen(d.id,{},o(l)),[],d.id+' '+l+': ohne Eingabe kein Ergebnis');const r=P.regelVon(d,o(l));if(r)assert.ok(r.satz&&r.z.length)}
});

test('Fristen: Monate, Wochenenden und Feiertage des Landes; was ohne Bescheid gilt, steht dabei',()=>{
  const f=(id,tag,l='BY',x={})=>P.fristen(id,{tag},o(l,x)).map(r=>r.tag+' '+r.wert);
  // 11.01. + drei Wochen, dann drei Monate: 1. Mai ist Samstag und Feiertag, also der 3.
  assert.deepEqual(f('antrag','2027-01-11'),['2027-02-01 Die Frist beginnt','2027-05-03 Letzter Tag der Entscheidung']);
  assert.deepEqual(f('antrag','2027-01-11','BW',{angaben:{plan:'ja'}}),['2027-02-11 Stellungnahmen liegen vor','2027-03-11 Letzter Tag der Entscheidung','2027-05-11 Danach gilt er als genehmigt']);assert.deepEqual(f('antrag','2027-01-11','BW'),['2027-03-11 Stellungnahmen liegen vor','2027-04-12 Letzter Tag der Entscheidung','2027-06-11 Danach gilt er als genehmigt'],'mit Befreiung zählt das Einvernehmen der Gemeinde');
  assert.deepEqual(f('antrag','2027-01-11','NW',{angaben:{plan:'ja'}})[1],'2027-03-25 Letzter Tag der Entscheidung');for(const l of ['SN','MV'])assert.deepEqual(f('antrag','2027-01-11',l),['2027-04-12 Letzter Tag der Entscheidung'],l);assert.deepEqual(f('antrag','2026-12-29','BB'),['2027-03-30 Letzter Tag der Entscheidung'],'Ostermontag; ab 2027 gilt in Brandenburg anderes');assert.match(P.fristen('antrag',{tag:'2027-01-11'},o('MV'))[0].satz,/außer wenn die Gemeinde ihr Einvernehmen versagt hat\. .*um bis zu einen Monat verlängern/);
  // Die Frist für die Stellungnahmen steht in einem anderen Absatz als die für die Entscheidung.
  assert.deepEqual(['BW','NW'].map(l=>P.fristen('antrag',{tag:'2027-01-11'},o(l,{angaben:{plan:'ja'}}))[0].z.map(z=>z.v+':'+z.s+':'+z.a)),[['bw-lbo:54:3'],['nw-bauo:71:3']]);
  assert.deepEqual(f('genehmigung','2027-01-31'),['2027-03-01 Ende der Klagefrist','2031-01-31 Bis dahin mit dem Bau beginnen'],'28.02. ist ein Sonntag');assert.match(P.fristen('genehmigung',{tag:'2027-01-31'},o('SN'))[0].wert,/Widerspruch oder Klage/);
  assert.deepEqual(f('freistellung','2027-01-11'),['2027-02-12 Baubeginn möglich']);assert.deepEqual(f('freistellung','2027-01-11','BW'),['2027-01-26 Baubeginn möglich']);assert.equal(P.werktag('2027-03-26','BY'),'2027-03-30','Karfreitag bis Ostermontag');assert.equal(P.werktag('2027-11-01','BY'),'2027-11-02');assert.equal(P.werktag('2027-11-01','SN'),'2027-11-01');assert.equal(P.werktag('2027-11-17','SN'),'2027-11-18','Buß- und Bettag');assert.equal(P.plusMonate('2027-01-31',1),'2027-02-28');
  assert.deepEqual(f('antrag',''),[]);assert.deepEqual(f('antrag','gestern'),[]);for(const d of P.FRISTEN)for(const l of P.LAENDER)assert.ok(d.regel(P.buch(o(l)),o(l)),d.id+' '+l);
});

test('Die Länder im Vergleich: gleiche Sätze fallen zusammen, fehlende Vorschriften sind genannt',()=>{
  const g=P.vergleich({tag:HEUTE,...da}),z=new Map(g.flatMap(x=>x.zeilen).map(x=>[x.id,x]));assert.deepEqual(g.map(x=>x.gruppe),W.GRUPPEN.map(x=>x[0]));assert.equal(z.get('hochhaus').gleich,true);assert.equal(z.get('laden').gleich,false);assert.equal(z.get('laden').je.BW.satz,'über 400 m² Verkaufsfläche');assert.equal(z.get('statik').fehlt.BW,undefined);assert.equal(z.get('vstaettv').fehlt.MV,'VStättVO M-V');assert.equal(z.get('gasse').je.BW.satz,z.get('gasse').je.SN.satz);assert.deepEqual([z.get('beginn').je.BB.satz,z.get('beginn').je.BB.dann.ab,z.get('beginn').je.BB.dann.satz],['einem Monat, wenn das Amt es nicht untersagt','2027-01-01','sechs Wochen, wenn die Gemeinde kein Verfahren verlangt']);assert.equal(z.get('beginn').je.NW.dann,null);assert.deepEqual([Object.keys(z.get('innen').je).sort(),z.get('innen').kommt.BB.ab],[['BE','HE','SL'],'2027-01-01'],'auch wo heute noch nichts steht');
  assert.ok(P.saetze('aufzug','NW').some(x=>x.satz==='Aufzug nötig: über drei oberirdische Geschosse, nicht bei Ein- und Zweifamilienhäusern'&&x.v==='nw-bauo'&&x.s==='39'));assert.deepEqual(P.saetze('holzbau','NW'),[]);assert.equal(P.hatThema('aufzug'),true);assert.equal(P.hatThema('holzbau'),false);
});

test('Angaben: deutsch getippt, in der Adresse und zurück; Unsinn fällt weg',()=>{
  assert.equal(P.zahl('9,80 m'),9.8);assert.equal(P.zahl('1.100'),1100);assert.equal(P.zahl('1.100,5 m²'),1100.5);assert.equal(P.zahl('12.5'),12.5);assert.equal(P.zahl('hoch'),null);assert.equal(P.zahl(''),null);
  const t='hoehe:9.8,geschosse:4,wohnungen:8,groesste:140,frei:nein,plan:ja';assert.equal(P.alsText(P.ausText(t)),t);assert.deepEqual(P.angabenRoh(P.ausText('hoehe:-3,plan:vielleicht,unfug:1,wohnungen:2')),{wohnungen:2});assert.equal(P.inWorten(HAUS),'Oberster Fußboden 9,80 m über dem Gelände, 4 Geschosse, 8 Wohnungen, größte Einheit 140 m², Bebauungsplan ohne Befreiung eingehalten');
});

test('In Worten, geschrieben oder diktiert: genommen wird nur, was eindeutig ist; das andere wird genannt',()=>{
  const lies1=t=>P.ausWorten(t).werte;
  for(const [text,soll] of [
    ['Viergeschossiges Wohnhaus, 8 Wohnungen, oberster Fußboden 9,60 m, größte Wohnung 140 m², WA, ohne Befreiung',{hoehe:9.6,geschosse:4,wohnungen:8,groesste:140,nutzung:'wohnen',plan:'ja',gebiet:'WA'}],
    ['Mehrfamilienhaus mit vier Geschossen und acht Wohnungen, der oberste Fußboden liegt 9 Meter 60 über dem Gelände',{hoehe:9.6,geschosse:4,wohnungen:8,nutzung:'wohnen'}],
    ['EFH E+1+D, 230 qm BGF, freistehend, kein Bebauungsplan',{geschosse:3,wohnungen:1,summe:230,frei:true,nutzung:'wohnen',plan:'34'}],
    ['Einfamilienhaus mit Einliegerwohnung, 3 Geschosse, 280 m² BGF, Garage 45 m²',{geschosse:3,wohnungen:2,summe:280,garage:45,nutzung:'wohnen'}],
    ['3 Vollgeschosse und Staffelgeschoss, 6 WE',{geschosse:4,wohnungen:6,nutzung:'wohnen'}],['Haus mit 2 Geschossen und ausgebautem Dachgeschoss',{geschosse:3}],
    ['Büro, 3 Geschosse, 3 Einheiten zu je 380 m²',{geschosse:3,einheiten:3,groesste:380,summe:1140,nutzung:'buero'}],['12 Wohnungen je 90 m² und Tiefgarage mit 400 m²',{wohnungen:12,groesste:90,summe:1080,garage:400,nutzung:'wohnen'}],
    ['Wohnhaus mit Laden im Erdgeschoss, 90 m² Verkaufsfläche, 5 Wohnungen, 4 Geschosse, oberster Fußboden 10,5 m',{hoehe:10.5,geschosse:4,wohnungen:5,menge:90,nutzung:'wohnen',dazu:'laden'}],
    ['Kita, eingeschossig, 75 Kinder, 900 m² Grundfläche',{geschosse:1,geschoss:900,menge:75,nutzung:'kita'}],['Hotel mit 40 Betten, 5 Geschosse, OK FF oberstes Geschoss 12,9 m',{hoehe:12.9,geschosse:5,menge:40,nutzung:'beherbergung'}],
    ['oberste Brüstung 11,4 m, oberster Fußboden 10,5 m, BGF 1.100 m²',{hoehe:10.5,summe:1100,bruestung:11.4}],['hoehe:9.8,geschosse:4,wohnungen:8',{hoehe:9.8,geschosse:4,wohnungen:8,nutzung:'wohnen'}]])assert.deepEqual(lies1(text),soll,text);
  // «Höhe» kann der First sein, Vollgeschosse sind nicht alle: Das wird gesagt, nicht geraten.
  const a=P.ausWorten('Haus prüfen: Höhe 9,8 m, 3 Vollgeschosse, 6 Wohnungen');assert.deepEqual([a.werte.hoehe,a.werte.geschosse,a.werte.wohnungen],[undefined,undefined,6]);assert.deepEqual(a.unklar.map(x=>x.split('»')[0]),['«Höhe 9,8 m','«3 Vollgeschosse']);assert.match(P.ausWorten('Wohnhaus, 12 WE, 4 Geschosse, 13,5 m').unklar[0],/^«13,5 m»: Gebraucht wird die Höhe des obersten Fußbodens/);
  // Fragen zu einer Sache beschreiben kein Haus.
  for(const q of ['Rettungswege','Höhe Geländer','Geländer ab 12 m Absturzhöhe','Treppe 1,20 m breit','Raumhöhe 2,40 m','§ 34 BauGB','Art. 6 Abs. 5 BayBO','Fristen Bauantrag 11.01.2027','Stellplätze Tiefgarage','ein Geschoss mehr','eine Wohnung im Keller','Abstandsflächen 0,4 H','100 m² Wohnung']){const r=P.ausWorten(q);assert.equal(P.genug(r.werte),false,q+' '+JSON.stringify(r.werte));assert.deepEqual(r.unklar,[],q)}
  // Nur eine Beschreibung, oder eine Frage, in der eine steckt
  assert.equal(P.ausWorten('4 Geschosse, 8 Wohnungen, oberster Fußboden 9,60 m').allgemein,true);assert.equal(P.ausWorten('Braucht ein Haus mit 5 Geschossen und 12 Wohnungen einen Aufzug?').allgemein,false);assert.equal(P.ausWorten('').allgemein,false);
  for(const [q,ja] of [['Was gilt für ein Bürohaus mit 5 Geschossen, oberster Fußboden 15,2 m?',true],['Wir planen ein Wohnhaus mit 4 Geschossen und 8 Wohnungen. Worauf müssen wir achten?',true],['4 Geschosse, 8 Wohnungen, Fußboden oben 9,6 m',true],['Haus mit 4 Geschossen, 8 Wohnungen: Garage?',false],['4 Geschosse, 8 Wohnungen. Welche Brüstung?',false],['Was gilt für ein Haus mit 4 Geschossen und 8 Wohnungen beim Schallschutz?',false],['Villa mit 800 m², zwei Geschosse, eine Wohnung: Was gilt?',true]])assert.equal(P.ausWorten(q).allgemein,ja,q);
  for(const [q,ja] of [['Was gilt für unser Haus?',true],['Haus prüfen',true],['Worauf müssen wir bei diesem Projekt achten?',true],['Was gilt?',false],['Haus mit Garage',false],['Was prüft das Bauamt am Gebäude?',false],['Welche Fristen gelten für unser Projekt?',false],['Wohnhaus',false]])assert.equal(P.meintHaus(q),ja,q);
});

test('In Worten, wie es in Plänen steht und wie man spricht: der Fußboden mit seinem Geschoss, Geschosse als Liste, Zahlen als Wort',()=>{
  const lies1=t=>P.ausWorten(t).werte;
  for(const [text,soll] of [
    // Der Fußboden ohne «oberster»: im Dachgeschoss, im letzten Obergeschoss, bei einem Geschoss oder allein genannt
    ['OKFF DG +9,60',{hoehe:9.6}],['4 Geschosse, OK FFB 3. OG 9,60 m',{hoehe:9.6,geschosse:4}],['Fußbodenhöhe 9,60 m',{hoehe:9.6}],['oberste Ebene auf 9,60 m',{hoehe:9.6}],['Höhe des obersten Fußbodens über Gelände: 6,85',{hoehe:6.85}],['Büro, 1 Geschoss, Fußboden 0,20 m',{hoehe:.2,geschosse:1,nutzung:'buero'}],
    ['vier Geschosse, acht Wohnungen, oberster Fußboden neun Meter sechzig',{hoehe:9.6,geschosse:4,wohnungen:8,nutzung:'wohnen'}],['oberster Fußboden zwölf Meter fünfundsiebzig',{hoehe:12.75}],['oberster Fußboden neun Komma sechs Meter',{hoehe:9.6}],['oberster Fußboden 9 Meter und 60 Zentimeter',{hoehe:9.6}],
    ['EG plus 2 OG plus DG, 6 WE',{geschosse:4,wohnungen:6,nutzung:'wohnen'}],['EG, 1. OG, 2. OG, DG',{geschosse:4}],['Erdgeschoss, erstes und zweites Obergeschoss',{geschosse:3}],['Erdgeschoss, Obergeschoss und Dachgeschoss, 2 Wohnungen',{geschosse:3,wohnungen:2,nutzung:'wohnen'}],['3 Vollgeschosse + DG',{geschosse:4}],
    ['5 Geschosse, davon ein Kellergeschoss',{geschosse:4}],['5 Geschosse inkl. Keller, 9 WE',{geschosse:4,wohnungen:9,nutzung:'wohnen'}],['zweigeschossige Tiefgarage, 5 Geschosse',{geschosse:5}],['Wohnungen: 8, Geschosse: 4',{geschosse:4,wohnungen:8,nutzung:'wohnen'}],
    ['8 Wohnungen von 60 bis 140 m²',{wohnungen:8,groesste:140,nutzung:'wohnen'}],['8 Wohnungen, 60–140 m²',{wohnungen:8,groesste:140,nutzung:'wohnen'}],['Büro, eine Einheit 150 m², 1 Geschoss, Geschossfläche 180 m²',{geschosse:1,einheiten:1,groesste:150,summe:150,geschoss:180,nutzung:'buero'}],['3 Geschosse, je Geschoss 240 m²',{geschosse:3,geschoss:240}],['Restaurant mit 80 Plätzen',{menge:80,nutzung:'gast'}],['2 Wohnungen je Geschoss, 4 Geschosse',{geschosse:4,wohnungen:8,nutzung:'wohnen'}],['Wohnen über Laden, 4 WE, Laden 120 m² Verkaufsfläche',{wohnungen:4,menge:120,nutzung:'wohnen',dazu:'laden'}],
    ['ein viergeschossiges mehrfamilienhaus mit acht wohnungen der oberste fußboden liegt neun meter sechzig über dem gelände die größte wohnung hat hundertvierzig quadratmeter',{hoehe:9.6,geschosse:4,wohnungen:8,groesste:140,nutzung:'wohnen'}]]){const r=P.ausWorten(text);assert.deepEqual(r.werte,soll,text);assert.deepEqual(r.hinweise,[],text)}
  // Was nicht der oberste Fußboden sein kann, wird es auch nicht.
  for(const [text,geschosse] of [['OK FFB 3. OG 9,60 m',undefined],['5 Geschosse, OKFF 3. OG 9,60 m',5],['3 Geschosse, Fußboden 3,00 m',3]]){const r=P.ausWorten(text);assert.deepEqual([r.werte.hoehe,r.werte.geschosse],[undefined,geschosse],text);assert.match(r.offen[0],/: Gebraucht wird der Fußboden des obersten Geschosses\.$/,text)}
  assert.deepEqual(lies1('Fußboden EG 0,30 m, 3 Geschosse'),{geschosse:3});assert.deepEqual(lies1('Tiefgarage mit 2 Geschossen'),{});
});

test('In Worten: Was dasteht und nicht zählt, wird gesagt, mit dem, was gebraucht wird',()=>{
  const h=t=>P.ausWorten(t).hinweise;
  for(const [text,hinweis] of [['Einfamilienhaus, 2 Geschosse, 220 m²','«220 m²»: Welche Fläche ist das? «BGF 220 m²» oder «größte Wohnung 220 m²» sagt es.'],['Büro, 2 Geschosse, 900 m²','«900 m²»: Welche Fläche ist das? «BGF 900 m²» oder «größte Einheit 900 m²» sagt es.'],['Wohnhaus mit Tiefgarage, 620 m²','«620 m²»: Welche Fläche ist das? «BGF 620 m²», «Garage 620 m²» oder «größte Wohnung 620 m²» sagt es.'],['Bürohaus, 5 Geschosse, Geschossfläche 3.200 m²','«Geschossfläche 3.200 m²»: Gebraucht wird die Fläche des größten Geschosses, oder die aller Einheiten zusammen.'],
    ['4 Geschosse, mit Bebauungsplan','«mit Bebauungsplan»: Wird er ohne Befreiung eingehalten?'],['Doppelhaus, zwei Geschosse und Dach','«zwei Geschosse und Dach»: Ein Dachgeschoss, in dem Aufenthaltsräume möglich sind, zählt als Geschoss mit.'],['Tiefgarage mit 14 Stellplätzen','«14 Stellplätzen»: Für die Garage zählt ihre Nutzfläche in m².'],
    ['Hotel mit 30 Zimmern','«30 Zimmern»: Gezählt werden die Betten.'],['Laden 900 qm','«Laden 900 m²»: Gezählt wird die Verkaufsfläche.'],['Gebäudeklasse 4','«Gebäudeklasse 4»: Die Klasse folgt hier aus den Maßen.'],['WA, GRZ 0,4','Nicht zugeordnet: «GRZ 0,4».'],['4 Geschosse, Geschosshöhe 3,00 m, 8 Wohnungen','Nicht zugeordnet: «Geschosshöhe 3,00 m».'],['Haus A 3 Geschosse, Haus B 4 Geschosse','Nicht zugeordnet: «Haus B 4 Geschosse».'],
    ['3 Geschosse, Abstand zur Grenze 3 m','Nicht zugeordnet: «Abstand zur Grenze 3 m».'],['3 Geschosse, oben ein Staffelgeschoss','«oben ein Staffelgeschoss»: Es zählt mit. Ist es in den 3 Geschossen enthalten?'],['4 Geschosse, Wohnfläche 640 m²','«Wohnfläche 640 m²»: Gezählt wird die Brutto-Grundfläche.'],['2 Wohnungen je Geschoss','«2 Wohnungen je Geschoss»: Gebraucht wird die Zahl aller Wohnungen.']])assert.deepEqual(h(text),[hinweis],text);
  // Eine Zahl am Ende einer Frage ist keine Zentimeterangabe, und «13 m ein Treppenraum» sind dreizehn Meter.
  assert.deepEqual(P.ausWorten('Reicht bei 5 Geschossen und oberstem Fußboden 13 m ein Treppenraum?').werte,{hoehe:13,geschosse:5});assert.deepEqual(P.ausWorten('oberster Fußboden 9 m zehn Wohnungen').werte,{hoehe:9,wohnungen:10,nutzung:'wohnen'});assert.deepEqual(P.ausWorten('fünfzehn Wohnungen, fünf Geschosse').werte,{geschosse:5,wohnungen:15,nutzung:'wohnen'});
  // Ist es gesagt, kommt keine Frage danach.
  for(const text of ['4 Geschosse, B-Plan eingehalten','Haus mit 4 Geschossen im Innenbereich nach § 34','Tiefgarage mit 14 Stellplätzen, 450 m² Tiefgarage','Viergeschossiges Wohnhaus, 8 Wohnungen, oberster Fußboden 9,60 m, größte Wohnung 140 m², WA, ohne Befreiung'])assert.deepEqual(h(text),[],text);
});

test('In Worten, gemischt: Aus Bausteinen in jeder Reihenfolge, mit Kommas oder am Stück diktiert, kommt nie ein falsches Maß, und nichts bleibt ungenannt',()=>{
  // Fester Zufall: derselbe Lauf bei jedem Mal
  let x=20261225;const z=()=>{x=(x+0x6D2B79F5)>>>0;let t=x;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296},wahl=l=>l[Math.floor(z()*l.length)],ganz=(a,b)=>a+Math.floor(z()*(b-a+1)),de=(n,k=2)=>n.toLocaleString('de-DE',{minimumFractionDigits:k,maximumFractionDigits:k}),METER=[['neun',9],['elf',11],['dreizehn',13]],CM=[['zehn',.1],['zwanzig',.2],['fünfundsiebzig',.75]],mass=(a,b)=>Math.round((a+z()*(b-a))*100)/100;
  const TEILE=[()=>{const n=ganz(3,9);return wahl([[n+' Geschosse',{geschosse:n}],[n+'-geschossig',{geschosse:n}],['EG + '+(n-1)+' OG',{geschosse:n}],['E+'+(n-2)+'+D',{geschosse:n}],[(n-1)+' Vollgeschosse und Dachgeschoss',{geschosse:n}]])},()=>{const n=ganz(13,40);return [n+wahl([' Wohnungen',' WE',' Wohneinheiten']),{wohnungen:n,nutzung:'wohnen'}]},
    ()=>{const n=mass(3,20),[a,m]=wahl(METER),[b,c]=wahl(CM);return wahl([[wahl(['oberster Fußboden ','oberster Fußboden bei ','OKFF oberstes Geschoss ','höchster Fußboden '])+de(n)+' m',{hoehe:n}],['oberster Fußboden '+a+' Meter '+b,{hoehe:m+c}],['oberster Fußboden '+m+' m '+Math.round(c*100),{hoehe:m+c}]])},()=>{const n=ganz(45,390);return wahl([['größte Wohnung '+n+' m²',{groesste:n,nutzung:'wohnen'}],['größte Einheit mit '+n+' qm',{groesste:n}]])},()=>{const n=ganz(400,6000);return [wahl(['BGF '+n+' m²',de(n,0)+' m² BGF','zusammen '+n+' m²']),{summe:n}]},
    ()=>{const n=ganz(20,1500);return [wahl(['Garage '+n+' m²',n+' m² Tiefgarage']),{garage:n}]},()=>{const n=mass(4,21);return ['oberste Brüstung '+de(n)+' m',{bruestung:n}]},()=>wahl([['ohne Befreiung',{plan:'ja'}],['kein Bebauungsplan',{plan:'34'}]]),()=>wahl([['WA',{gebiet:'WA'}],['Mischgebiet',{gebiet:'MI'}]]),()=>['freistehend',{frei:true}]],
    // Was dasteht und nicht zählt, mit der Zahl, die im Hinweis stehen muss
    BEIWERK=[()=>{const n=de(mass(6,13));return ['Traufhöhe '+n+' m',n]},()=>{const n=String(ganz(500,900));return ['Wohnfläche '+n+' m²',n]},()=>{const n=String(ganz(41,60));return [n+' Stellplätze',n]},()=>['Dachneigung 38°','38'],()=>{const n=String(ganz(7001,9000));return ['Grundstück '+n+' m²',n]},()=>['Abstand zur Grenze 3,11 m','3,11'],()=>['Fenster 0,93 x 1,27 m','0,93'],()=>['GRZ 0,37','0,37']];
  const sortiert=o=>JSON.stringify(Object.entries(o).sort());
  for(const am_stueck of [false,true])for(let i=0;i<1500;i++){
    const teile=TEILE.filter(()=>z()<.4).map(f=>f()),dazu=BEIWERK.filter(()=>z()<.15).slice(0,3).map(f=>f()),soll=Object.assign({},...teile.map(t=>t[1]));if(!teile.length)continue;
    const alle=[...teile,...dazu].map(t=>[z(),t[0]]).sort((a,b)=>a[0]-b[0]).map(t=>t[1]),text=alle.reduce((a,b)=>a+(am_stueck?' ':wahl([', ',', ','; ',' und ']))+b),r=P.ausWorten(text),h=r.hinweise.join(' ');
    assert.equal(sortiert(r.werte),sortiert(soll),text+' → '+h);for(const [t,n] of dazu)assert.ok(h.includes(n),text+': '+t+' bleibt ungenannt; '+h);if(!dazu.length)assert.equal(h,'',text);
  }
  // Zahlen als Wort
  for(const [w,n] of [['elf',11],['einundzwanzig',21],['siebenundachtzig',87],['hundertvierzig',140],['zweihundertfünf',205],['dreihundertzweiundsechzig',362],['tausendzweihundert',1200],['zweitausendachthundertfünfzig',2850]])assert.equal(P.ausWorten('BGF '+w+' Quadratmeter').werte.summe,n,w);
});

test('Aus der Machbarkeit: je Haus die Maße, geprüft wird das mit der höchsten Klasse; der Plan zählt nur, wenn er gelesen ist',()=>{
  const F=(art,von='ki',o={})=>({id:art,art,wert:'x',stand:'bestaetigt',von,gilt:'alle',...o}),flaechen=[{id:'b',art:'baufenster',von:'gezeichnet',p:[[0,0],[1,0],[1,1]]}],je=[{name:'Haus A',klasse:3,hoehe:6.149,we:4,flaeche:766.4,frei:true,geschosse:3,geschoss:300,oben:11.1},{name:'Haus B',klasse:4,hoehe:8.93,we:6,flaeche:920,frei:false,geschosse:4,geschoss:266,oben:13.38}];
  const m=(st,p=[])=>MB.masse({st:{festsetzungen:[],flaechen:[],ort:{land:'BY'},...st},titel:'Studie',regeln:{land:'BY',nutzung:'WA',gross:false},gk:{...je[1],je},p});
  const a=m({festsetzungen:[F('nutzung'),F('grz')],flaechen});assert.equal(a.plan,'ja');assert.deepEqual(a.haeuser[0],{name:'Haus A',klasse:3,hoehe:6.15,geschosse:3,wohnungen:4,groesste:192,summe:766,geschoss:300,bauhoehe:11.1,frei:true});
  assert.equal(m({festsetzungen:[F('nutzung'),F('grz')],flaechen},[{gut:false,art:'gh',text:'zu hoch'}]).plan,'befreiung');assert.equal(m({festsetzungen:[F('nutzung'),F('grz')],flaechen},[{gut:true,hinweis:true,text:'Balkone treten 1,50 m vor; das kann als geringfügiges Vortreten zugelassen werden (§ 23 Abs. 3 BauNVO)'}]).plan,'befreiung');
  assert.equal(m({festsetzungen:[F('gestaltung')]}).plan,'','eine Satzung ohne Maß und Baufenster ist kein Bebauungsplan nach § 30 Abs. 1 BauGB');assert.equal(m({festsetzungen:[F('gh','umgebung')]}).plan,'nein');assert.equal(m({}).plan,'');assert.equal(MB.masse({st:{},gk:null}),null);
  assert.equal(P.strengstes(a),1);const h=P.ausStudie(a);assert.equal(h.hoehe,8.93);assert.equal(h.gebiet,'WA');assert.equal(h.gross,undefined);assert.equal(P.ausStudie(a,0).wohnungen,4);assert.deepEqual(P.ausStudie(null),{});assert.equal(pruefe(h).gk,'4');
});

test('Machbarkeit und «Prüfen» rechnen mit demselben Recht: Gebäudeklasse und Abstandsflächen in allen sechzehn Ländern',()=>{
  const M=require('../machbarkeit-kern.js'),nah=(a,b,was)=>assert.ok(Math.abs(a-b)<1e-9,was+': '+a+' statt '+b);
  for(const l of P.LAENDER){const w=P.buch(o(l)),z=id=>w(id)?.zahlen,f=(nutzung,gross=false)=>{const x=M.recht({land:l,nutzung,gross});return x.faktorNutzung?.[nutzung]??x.faktor},R=M.recht({land:l,nutzung:'WA'});
    if(z('abstand').klassen){assert.deepEqual(z('abstand').klassen.slice(1),Object.values(R.fest),l);continue}
    nah(z('abstand').faktor,f('WA'),l+' WA');nah(z('abstand').min,R.min,l+' Mindestmaß');for(const g of ['GE','GI'])nah(z('gewerbe').faktor,f(g),l+' '+g);
    for(const g of ['MK','MU','MD','MDW','WB'])nah(z('kern')?.gebiete.includes(g)?z('kern').faktor:z('abstand').faktor,f(g),l+' '+g);if(z('grossstadt'))nah(z('grossstadt').faktor,f('WA',true),l+' große Gemeinde');
    // Welcher Teil des Dachs zur Wandhöhe zählt; Brandenburg gibt jedem Punkt der Dachhaut seine eigene Tiefe.
    if(!z('dachanteil').eigen)for(const n of [20,44,46,60,69,71,80])nah([...z('dachanteil').stufen].reverse().find(([ab])=>n>ab||ab===0)[1],R.dach(n,f('WA')),l+' Dach '+n+'°');assert.equal(!!z('kleinhaus'),!!R.klein,l+' kleine Häuser');
    // Der Giebel: in seiner Form, oder mit einem Anteil seiner Höhe
    const gi=z('giebel');assert.equal(!!gi.form,!R.giebel,l+' Giebel in seiner Form');if(R.giebel)for(const n of [20,44,60,80])nah(gi.voll&&n>gi.voll?1:gi.teil,R.giebel(n,11,3,{}),l+' Giebel '+n+'°');
    if(z('grossstadt')){const G=M.recht({land:l,nutzung:'WA',gross:true}),nach=(s,n)=>[...s].reverse().find(([ab])=>n>ab||ab===0)[1];for(const n of [20,44,46,60,69,71,80]){nah(nach(z('grossstadt').stufen,n),G.dach(n),l+' große Gemeinde, Dach '+n+'°');nah(nach(z('grossstadt').giebel,n),G.giebel(n),l+' große Gemeinde, Giebel '+n+'°')}}}
  const haus=(traufe,o={})=>({name:'H',x:0,y:0,l:14,b:11,dreh:0,gelaende:0,eg:.2,hoehe:3,gg:false,traufe,dach:{form:'flach',first:'l',neigung:0},...o});let n=0;
  for(const traufe of [3.4,6.4,9.4,12.4,15.4,18.4])for(const wohnungen of [1,2,3,9])for(const frei of [true,false]){const k=M.hausklasse(haus(traufe,{wohnungen}),{land:'BY'},{boden:0,frei});assert.equal(P.klassenText(P.pruefen({hoehe:k.hoehe,wohnungen:k.we,groesste:k.flaeche/k.we,summe:k.flaeche,frei},o('BY')).klasse),String(k.klasse),[traufe,wohnungen,frei].join(' '));n++}assert.equal(n,48);
});

// ---------- Was die Assistenten bekommen ----------
const PROJEKT='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
function fake(land,{haus=null,masse=null}={}){
  const d={office_vorschriften:TEXTE.map(({teile,...v})=>({...v,angekuendigt:[],fassungen:[],teile_anzahl:teile.length,geprueft_am:HEUTE,fehler:null})),office_vorschrift_teile:TEXTE.flatMap(v=>v.teile.map((t,i)=>({...t,vorschrift_id:v.id,reihenfolge:i,gilt_ab:null,gilt_bis:null}))),
    office_projekt_angaben:[{project_id:PROJEKT,schluessel:'ort',wert:{land}},...(haus?[{project_id:PROJEKT,schluessel:'haus',wert:haus,fundstelle:''}]:[])],office_projektdokumente:[],office_machbarkeiten:masse?[{project_id:PROJEKT,archiviert:false,ort:{land},belege:[],masse}]:[]};
  const from=t=>{const f=[];let ein=false,n=null;const q={select:()=>q,order:()=>q,eq(k,v){f.push(r=>String(r[k])===String(v));return q},is(k,v){f.push(r=>(r[k]??null)===v);return q},in(k,v){f.push(r=>v.includes(r[k]));return q},limit(x){n=x;return q},maybeSingle(){ein=true;return q},then(ok,nein){let l=(d[t]||[]).filter(r=>f.every(x=>x(r)));if(n)l=l.slice(0,n);return Promise.resolve({data:ein?l[0]??null:l,error:null}).then(ok,nein)}};return q};
  return {from,rpc:async()=>({data:[],error:null})};
}
const frag=(a,land='BY',x={})=>vorschriftenLesen(fake(land,x),a,{K,L,P,heute:HEUTE,projekt:{id:PROJEKT,name:'2701 · Haus am Hang'}});

test('Assistent: zum Thema gleich, was am Haus gilt, mit seinen Maßen; aus dem Projekt, aus der Machbarkeit oder aus der Frage',async()=>{
  const r=await frag({frage:'Braucht das Haus einen Aufzug?'},'NW',{haus:HAUS});assert.equal(r.gebaeudeklasse,4);assert.deepEqual(r.am_haus.ergebnisse.map(e=>[e.was,e.ergebnis,e.stelle]),[['Aufzug','nötig','§ 39 Abs. 4 BauO NRW; § 39 Abs. 5 BauO NRW'],['Barrierefreie Wohnungen','alle 8','§ 49 Abs. 1 BauO NRW']]);assert.match(r.am_haus.masse,/^Oberster Fußboden 9,80 m/);assert.equal(r.am_haus.masse_aus,'im Büro eingetragen');assert.equal(r.am_haus_fehlt,undefined);
  assert.ok(r.themen[0].regeln.some(x=>x.satz.startsWith('Aufzug nötig: über drei oberirdische Geschosse')&&x.stelle==='§ 39 Abs. 4 BauO NRW'),'die Zahlen des Landes als Regeln');assert.match(r.land_hinweis,/unter «regeln» die geprüften Zahlen/);assert.ok(r.fassungen.some(f=>f.startsWith('BauO NRW: Fassung')));
  const masse={name:'Machbarkeit Haus am Hang',land:'BY',plan:'ja',gebiet:'WA',haeuser:[{name:'Haus A',klasse:3,hoehe:6,geschosse:3,wohnungen:4,groesste:190,summe:760,frei:true},{name:'Haus B',klasse:4,hoehe:9.1,geschosse:4,wohnungen:6,groesste:150,summe:900,frei:true}]},s=await frag({frage:'Haus prüfen'},'BY',{masse});
  assert.match(s.am_haus.masse_aus,/^Machbarkeit Haus am Hang, Haus B \(das höchste von 2 Häusern\)$/);assert.ok(s.am_haus.ergebnisse.length>=14);assert.equal(s.themen,undefined);assert.match(s.am_haus.seite,/projekt=aaaaaaaa.*&pruefen=1$/);assert.ok(JSON.stringify(s).length<9000);
  const f=await frag({frage:'Prüfe den Entwurf',haus:'hoehe:5,wohnungen:1,groesste:210,frei:ja,plan:ja'},'BY',{masse});assert.equal(f.am_haus.gebaeudeklasse,'1');assert.equal(f.am_haus.masse_aus,'die Frage');assert.match(f.am_haus.seite,/pruefen=hoehe:5,/);assert.equal(f.am_haus.aendert_sich,undefined);
  // Mit einer Mittelgarage entscheidet Bayern ab dem 1. Januar anders; beim Thema steht es nur, wenn es dazugehört. Ein eingetragener Tag des Bauantrags zählt.
  const g=await frag({frage:'Haus prüfen'},'BY',{haus:{...HAUS,garage:320}});assert.deepEqual([g.am_haus.aendert_sich.ab,g.am_haus.aendert_sich.dann.map(e=>e.was+': '+e.ergebnis)],['01.01.2027',['Brandschutznachweis: wird nicht geprüft']]);
  assert.equal((await frag({frage:'Braucht das Haus einen Aufzug?'},'BY',{haus:{...HAUS,garage:320}})).am_haus.aendert_sich,undefined);const h=(await frag({frage:'Haus prüfen'},'BY',{haus:{...HAUS,garage:320,tag:'2027-02-01'}})).am_haus;assert.equal(h.bauantrag_am,'01.02.2027');assert.equal(h.ergebnisse.find(e=>e.was==='Brandschutznachweis').ergebnis,'wird nicht geprüft');
});

test('Assistent: die Maße in der Frage selbst; das Haus des Projekts geht vor, solange die Frage keine Höhe nennt',async()=>{
  const satz='4 Geschosse, 8 Wohnungen, oberster Fußboden 9,8 m, größte Wohnung 140 m², ohne Befreiung',a=await frag({frage:'Haus prüfen: '+satz}),b=await frag({frage:'Haus prüfen',haus:'hoehe:9.8,geschosse:4,wohnungen:8,groesste:140,plan:ja'});assert.deepEqual(a.am_haus,b.am_haus);assert.equal(a.am_haus.masse_aus,'die Frage');assert.deepEqual((await frag({frage:satz})).am_haus,a.am_haus,'auch ohne «Haus prüfen»');
  const nw=await frag({frage:'Braucht ein Haus mit 5 Geschossen und 12 Wohnungen einen Aufzug?'},'NW');assert.equal(nw.am_haus.ergebnisse.find(e=>e.was==='Aufzug').ergebnis,'nötig');assert.equal(nw.am_haus.gebaeudeklasse,'3 bis 5');assert.equal(nw.themen[0].thema,'Aufzüge');
  const eigen=await frag({frage:'Reicht bei 5 Geschossen ein Treppenraum ohne Aufzug?'},'BY',{haus:HAUS});assert.equal(eigen.am_haus.masse_aus,'im Büro eingetragen');assert.match(eigen.am_haus.masse,/4 Geschosse/);assert.deepEqual(eigen.themen.map(t=>t.thema).slice(0,2),['Aufzüge','Treppenräume']);
  const anderes=await frag({frage:'Aufzug, wenn der oberste Fußboden 13,4 m hoch liegt?'},'BY',{haus:HAUS});assert.equal(anderes.am_haus.masse_aus,'die Frage');assert.equal(anderes.am_haus.ergebnisse.find(e=>e.was==='Aufzug').ergebnis,'nötig');
  const gesagt=await frag({frage:'Bürohaus mit 5 Geschossen, oberster Fußboden 15,2 m, mit Bebauungsplan, Geschossfläche 3.200 m²: Was gilt?',land:'NW'});assert.match(gesagt.am_haus.masse,/^Büro, Verwaltung, oberster Fußboden 15,20 m/);assert.deepEqual(gesagt.am_haus.nicht_eindeutig.map(x=>x.split('»')[0]),['«Geschossfläche 3.200 m²','«mit Bebauungsplan']);
  const unklar=await frag({frage:'Haus prüfen: Höhe 9,8 m'});assert.equal(unklar.status,'masse_fehlen');assert.match(unklar.nicht_eindeutig[0],/^«Höhe 9,8 m»: Gebraucht wird die Höhe des obersten Fußbodens/);
});

test('Assistent: «Was gilt für unser Haus?» meint alles; ein beschriebenes Haus auch, mit den Regeln seiner Nutzung; unter «haus» darf ein Satz stehen',async()=>{
  const alles=(await frag({frage:'Haus prüfen'},'BY',{haus:HAUS})).am_haus;
  for(const frage of ['Was gilt für unser Haus?','Worauf müssen wir bei diesem Projekt achten?','Welche Anforderungen gelten für das Gebäude?'])assert.deepEqual((await frag({frage},'BY',{haus:HAUS})).am_haus,alles,frage);
  assert.equal((await frag({frage:'Was gilt für unser Haus?'},'BY')).status,'masse_fehlen');
  // Eine Frage mit einer Sache bleibt eine Frage dazu.
  assert.equal((await frag({frage:'Welche Fristen gelten für unser Projekt?'},'BY',{haus:HAUS})).themen[0].thema,'Fristen und Geltungsdauer');
  const wir=await frag({frage:'Wir planen ein Wohnhaus mit 4 Geschossen und 8 Wohnungen, oberster Fußboden 9,60 m. Worauf müssen wir achten?'},'NW');assert.equal(wir.am_haus.gebaeudeklasse,'4 oder 5','die größte Wohnung ist nicht genannt');assert.ok(wir.am_haus.ergebnisse.length>10);assert.equal(wir.themen,undefined);
  const hotel=await frag({frage:'Was gilt für ein Hotel mit 45 Betten, 4 Geschossen, oberster Fußboden 11 m?'},'BY');assert.match(hotel.am_haus.masse,/^Hotel, Pension, oberster Fußboden 11,00 m/);assert.deepEqual(hotel.themen.map(t=>t.thema),['Hotels und Beherbergung']);assert.equal(hotel.fundstellen,undefined);
  const worte={haus:'Wohnhaus, 5 Geschosse, 12 Wohnungen, OKFF 4. OG 13,4 m'},auf=await frag({frage:'Aufzug',...worte},'BY',{haus:HAUS});assert.equal(auf.am_haus.masse_aus,'die Frage');assert.equal(auf.am_haus.ergebnisse.find(e=>e.was==='Aufzug').ergebnis,'nötig');
  const nur=await frag(worte,'BY');assert.match(nur.am_haus.masse,/^Oberster Fußboden 13,40 m/);assert.ok(nur.am_haus.ergebnisse.length>10);assert.deepEqual((await frag({frage:'Was gilt?',...worte},'BY')).am_haus,nur.am_haus);
});

test('Assistent: «Was ändert sich 2027 für unser Haus?» nennt, was dann an diesem Haus anders entschieden wird; ein Restaurant ist nicht das Wohnhaus des Projekts',async()=>{
  const frage='Was ändert sich 2027 für unser Haus?',mit=await frag({frage},'BY',{haus:{...HAUS,garage:320}});assert.ok(mit.aenderungen.length>0);assert.equal(mit.am_haus.aendert_sich.ab,'01.01.2027');assert.deepEqual(mit.am_haus.aendert_sich.dann.map(x=>x.was),['Brandschutznachweis']);assert.equal(mit.am_haus.ergebnisse,undefined);
  assert.match((await frag({frage},'BW',{haus:HAUS})).am_haus.aendert_sich,/ändert sich nach heutigem Stand nicht/);assert.equal((await frag({frage},'BY')).am_haus,undefined,'ohne Maße nur die Gesetze');assert.equal(K.wandel('Was ändert sich 2027 beim Hochhaus?').rest,'beim hochhaus');
  for(const x of [{},{haus:HAUS}]){const r=await frag({frage:'Restaurant mit 80 Plätzen im Erdgeschoss, ist das ein Sonderbau?'},'BY',x),b=r.am_haus.ergebnisse.find(e=>e.was==='Sonderbau');assert.equal(r.am_haus.masse,'Gaststätte, Gastplätze 80');assert.deepEqual([b.ergebnis,b.stelle],['ja','Art. 2 Abs. 4 BayBO'])}
  assert.equal((await frag({frage:'Tiefgarage 1.200 m²: Welche Lüftung?'},'BY')).am_haus.ergebnisse[0].ergebnis,'Großgarage');
});

test('Assistent: ohne Maße wird nichts angenommen; «Was prüft das Bauamt?» bleibt eine Frage zum Verfahren',async()=>{
  const r=await frag({frage:'Haus prüfen'});assert.equal(r.status,'masse_fehlen');assert.match(r.hinweis,/Höhe des obersten Fußbodens.*pruefen=1$/);assert.equal(r.am_haus,undefined);
  const a=await frag({frage:'Aufzug'});assert.equal(a.am_haus,undefined);assert.match(a.am_haus_fehlt,/Maße des Hauses kennt das Office nicht/);const v=await frag({frage:'Was prüft das Bauamt am Gebäude?'},'BY',{haus:HAUS});assert.notEqual(v.status,'masse_fehlen');assert.ok(v.themen);
  {const n=(await frag({frage:'Aufzug',land:'Niedersachsen'},'BY',{haus:HAUS})).am_haus.ergebnisse.find(e=>e.was==='Aufzug');assert.deepEqual([n.ergebnis,n.stelle],['nicht nötig','§ 38 Abs. 2 NBauO'],'auch in einem anderen Land als dem des Projekts')}
});

test('Assistent: ein Tag in der Frage gibt ausgerechnete Termine; Vergleich der Länder mit allen Zahlen',async()=>{
  assert.deepEqual(tagAus('Fristen Bauantrag am 11.01.2027?'),['2027-01-11','Fristen Bauantrag']);assert.deepEqual(tagAus('Fristen ab 2027-01-11'),['2027-01-11','Fristen']);assert.deepEqual(tagAus('Fristen am 31.02.2027'),['','Fristen am 31.02.2027']);assert.deepEqual(tagAus('§ 34 BauGB'),['','§ 34 BauGB']);
  const r=await frag({frage:'Fristen Bauantrag 11.01.2027'});assert.deepEqual(r.termine.fristen[0].dann.map(x=>[x.am,x.was]),[['01.02.2027','Die Frist beginnt'],['03.05.2027','Letzter Tag der Entscheidung']]);assert.match(r.termine.fristen[0].dann[1].stelle,/Art\. 68 Abs\. 2 BayBO; Art\. 42a Abs\. 2 BayVwVfG/);assert.equal(r.themen[0].thema,'Fristen und Geltungsdauer');
  const n=await frag({frage:'11.01.2027'},'SN');assert.equal(n.themen[0].thema,'Fristen und Geltungsdauer');assert.equal(n.termine.fristen.length,4);
  const v=await frag({frage:'Geländer',vergleich:true}),z=v.themen.find(t=>t.thema==='Umwehrungen und Geländer').zahlen_der_laender[0];assert.equal(z.was,'Umwehrung nötig');assert.equal(z.Bayern,'ab mehr als 0,50 m Absturzhöhe (Art. 36 Abs. 1 BayBO)');assert.equal(Object.keys(z).length,17);assert.equal(z.Saarland,'ab mehr als 1 m Absturzhöhe (§ 38 Abs. 1 LBO)');assert.equal(z.Berlin,'ab mehr als 1 m Absturzhöhe (§ 38 Abs. 1 BauO Bln)');
});

test('Alle rechnen mit derselben Datei: Kopien der Assistenten, der Lauf der Nacht, die Seite und das Blatt',()=>{
  for(const n of ['themen','verweis','kern','laender','werte','pruefen'])assert.equal(lies('supabase/functions/_office/vorschriften-'+n+'.js'),lies('vorschriften-'+n+'.js'),n);
  for(const f of ['office-mcp','office-werkzeug-lesen','office-terminplan-ai','office-kosten-ai','office-dokumente-ai','office-vorschriften']){const t=lies('supabase/functions/'+f+'/index.ts'),r=['themen','verweis','kern','werte','pruefen'].map(n=>t.indexOf('import "../_office/vorschriften-'+n+'.js"'));assert.ok(r.every((x,i)=>x>0&&(!i||x>r[i-1])),f)}
  assert.match(lies('supabase/functions/office-vorschriften/index.ts'),/TBA_VORSCHRIFTEN_PRUEFEN\.alleZellen\(\)/,'die Nacht prüft auch die Zahlen');
  const seite=lies('vorschriften.html'),blatt=lies('vorschriften-blatt.js'),z=JSON.parse(/const ZAHLEN=(\[[^\]]+\])/.exec(blatt)[1].replace(/'/g,'"')),orte=z.map(n=>seite.indexOf('<script src="./'+n+'">'));assert.ok(orte.every((x,i)=>x>0&&(!i||x>orte[i-1])),'dieselbe Fassung wie auf der Seite');assert.ok(seite.indexOf('./vorschriften-haus.js')>orte.at(-1)&&seite.indexOf('./vorschriften.js?')>seite.indexOf('./vorschriften-haus.js'));
});
