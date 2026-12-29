// TBA Office · Austausch, die Ausgabe (22.12.2026): Plankopf lesen, Fassungen vergleichen, Nachricht und Register, Datenbank und
// Anschlüsse. Pläne, Personen und Projekt sind erfunden; nichts ruft die Produktion auf.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {createRequire} from 'node:module';
import {ausgabenStand,projektStand} from '../supabase/functions/_office/werkzeug-lesen.mjs';
const require=createRequire(import.meta.url),read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const PK=require('../plankopf-kern.js'),PV=require('../plan-vergleich.js'),PB=require('../pdf-blatt.js'),A=require('../ausgabe-kern.js'),PN=require('../plan-dateiname.js'),K=require('../projektdokumente-kern.js'),C=require('../projekt-check-kern.js'),{gelesen,RAEUME}=require('./fixtures/plan-pdf.cjs');
const V=require('../projektdokumente-vorlagen.js'),vorlagen=V.VORLAGEN||V,MUSTER=JSON.parse(read('supabase/seed/terminplan-templates.json')),muster=ph=>MUSTER.find(t=>t.phase===ph).state.tasks,BIB3=JSON.parse(read('app/data/muster-planner-lph3-v0.3.json')),BIB5=JSON.parse(read('app/data/muster-planner-lph5-v0.1.json'));
const kopf=(o,datei='')=>PK.lesen({...gelesen(o),datei,kennungen:['2701']});

// ---------- Plankopf ----------
test('Plankopf: Nummer, Index, Titel, Maßstab, Datum und Format kommen vom Blatt, mit ihrer Herkunft',()=>{
  const k=kopf({raeume:RAEUME},'2701-3-GR-EG-01_VA01.pdf');
  assert.deepEqual([k.nummer,k.index,k.titel,k.massstab,k.datum,k.format,k.projekt,k.lph,k.gruppe,k.vorlaeufig],['2701-3-GR-EG-01','VA01','Grundriss Erdgeschoss','1:100','2027-02-01','A1','2701','3','grundrisse',true]);
  assert.deepEqual([k.woher.nummer,k.woher.index,k.woher.massstab,k.woher.datum],Array(4).fill('plankopf'));assert.deepEqual(k.widerspruch,[]);
});
test('Plankopf: Ein Index wird nie erfunden; fehlt er, bleibt er leer, steht er nur im Dateinamen, sagt es die Herkunft',()=>{
  assert.equal(kopf({kopf:{index:''}},'Schnitt.pdf').index,'');
  const d=kopf({kopf:{index:''}},'2701-3-GR-EG-01_VA02.pdf');assert.deepEqual([d.index,d.woher.index],['VA02','dateiname']);
  const w=kopf({kopf:{index:'VA01'}},'2701-3-GR-EG-01_VA02.pdf');assert.equal(w.index,'VA01','der Plankopf gilt');assert.deepEqual(w.widerspruch,[{was:'index',plankopf:'VA01',dateiname:'VA02'}]);
});
test('Plankopf: Platzhalter fallen auf, ein Scan ohne Text auch',()=>{
  assert.deepEqual(kopf({kopf:{zusatz:'Flur-Nr. XXX'}}).platzhalter,['Flur-Nr. XXX']);
  const s=kopf({scan:true},'2701-3-GR-EG-01_VA01.pdf');assert.equal(s.mitText,false);assert.deepEqual([s.nummer!=='',s.index],[true,'VA01'],'dann hilft der Dateiname');
});
test('Index: Vorabzüge vor Buchstaben, Schreibweisen gleich, anderes ist keiner',()=>{
  const r=['VA01','VA02','VA10','a','b'].map(PK.indexRang);assert.deepEqual([...r].sort((a,b)=>a-b),r);
  assert.deepEqual(['va 2','VA02','Index b','B','7','xx',''].map(PK.indexAus),['VA02','VA02','b','b','7','','']);assert.equal(PK.indexRang('–'),-1);
  assert.deepEqual(['01.02.2027','1.2.27','2027-02-01','31.02.2027',''].map(PK.datumAus),['2027-02-01','2027-02-01','2027-02-01','','']);
  assert.equal(PK.gleicheNummer('2701-3-GR-EG-01','2701-5-GR-EG-1'),true);assert.equal(PK.gleicheNummer('2701-3-GR-EG-01','2701-3-GR-1OG-01'),false);assert.equal(PK.gleicheNummer('Skizze','2701-3-GR-EG-01'),null);
});
test('Räume: Name über der Fläche, die kleine Zwei stört nicht, zwei Zeilen werden ein Name',()=>{
  assert.deepEqual(PK.raeume(gelesen({raeume:RAEUME}).texte).map(r=>[r.name,r.m2]),[['Bad',7.1],['Flur',9.8],['Küche',14.2],['Schlafen',18.6],['Wohnen',42.4]]);
  const z=(s,y)=>({s,x:100,y,w:60,h:8});assert.deepEqual(PK.raeume([z('Stuhl- und',80),z('Geschirrlager',90),z('12,50 m²',101)]).map(r=>[r.name,r.m2]),[['Stuhl- und Geschirrlager',12.5]]);
});

// ---------- Vergleich zweier Fassungen ----------
const bild=(w,h,f)=>{const b=new Uint8Array(w*h).fill(255),l=(x0,y0,x1,y1)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(x>=0&&y>=0&&x<w&&y<h)b[y*w+x]=0};f(l);return b};
const haus=(l,dx=0,dy=0)=>{l(60+dx,60+dy,300+dx,62+dy);l(60+dx,200+dy,300+dx,202+dy);l(60+dx,60+dy,62+dx,202+dy);l(298+dx,60+dy,300+dx,202+dy)};
test('Vergleich: gleiche Pläne und ein verschobenes Blatt sind keine Änderung, eine neue Wand ist eine',()=>{
  const a=bild(420,300,l=>haus(l)),b=bild(420,300,l=>haus(l,9,5)),c=bild(420,300,l=>{haus(l);l(180,62,182,200)});
  assert.equal(PV.stellen(a,a,420,300).boxen.length,0);const v=PV.stellen(a,b,420,300);assert.deepEqual([v.dx,v.dy,v.boxen.length],[9,5,0]);
  const n=PV.stellen(a,c,420,300);assert.equal(n.boxen.length,1);assert.equal(n.boxen[0].art,'neu');assert.equal(PV.stellen(c,a,420,300).boxen[0].art,'entfallen');
  // Der Plankopf unten rechts zählt nicht: Index und Datum ändern sich immer.
  assert.equal(PV.stellen(a,bild(420,300,l=>{haus(l);l(350,250,400,270)}),420,300).boxen.length,0);
});
test('Vergleich: Räume mit anderer Fläche, neuem Namen, neu und entfallen; daraus der Änderungsvermerk',()=>{
  const r=(name,m2,x,y)=>({name,m2,x,y}),v=PV.raumVergleich([r('Küche',14.2,10,10),r('Bad',7.1,60,10),r('Flur',9.8,10,90),r('Büro',11,90,90)],[r('Küche',15.1,12,10),r('Bad',7.15,60,10),r('Bibliothek',9.8,10,91),r('Sauna',6,200,10)]);
  assert.deepEqual(v.geaendert.map(x=>[x.name,x.alt,x.neu]),[['Küche',14.2,15.1]]);assert.deepEqual(v.umbenannt,[{alt:'Flur',neu:'Bibliothek'}]);assert.deepEqual([v.neu[0].name,v.weg[0].name],['Sauna','Büro']);
  assert.equal(PV.vermerk({raeume:v,boxen:[],namen:[]}),'Küche 15,1 statt 14,2 m²; neu: Sauna (6,0 m²); entfallen: Büro; Flur heißt jetzt Bibliothek');
  assert.equal(PV.vermerk({boxen:[{}],namen:['Bad']}),'Zeichnung geändert bei Bad');assert.equal(PV.vermerk({boxen:[{},{}],namen:[]}),'2 Stellen geändert');assert.equal(PV.vermerk({}),'');
});

// ---------- Blatt ----------
test('PDF ohne Bibliothek: gültige Verweise, Umlaute, zu lange Wörter werden geteilt',()=>{
  const b=Buffer.from(PB.liste({titel:'Planliste',stand:'01.02.2027',buero:'Titus Bernhard Architekten',projekt:'2701 · Haus am Hang',spalten:[{kopf:'Nummer',breite:1,fett:true},{kopf:'Titel',breite:3}],zeilen:[{gruppe:'Grundrisse'},...Array.from({length:60},(_,i)=>({z:['2701-3-GR-EG-'+i,'Küche «groß», 15,1 m²']}))]})),t=b.toString('latin1');
  assert.ok(t.startsWith('%PDF-1.4'));assert.match(t,/\/Type\/Pages\/Count 3/);const ab=+/startxref\n(\d+)/.exec(t)[1];assert.equal(t.slice(ab,ab+4),'xref');
  const l=[...t.slice(ab).matchAll(/^(\d{10}) 00000 n/gm)].map(m=>+m[1]);l.forEach((o,i)=>assert.ok(t.slice(o).startsWith((i+1)+' 0 obj')));
  assert.match(t,/K\\374che \\253gro\\337\\273/);assert.ok(PB.umbruch('2701-3-GR-EG-01',30,9).length>1);assert.equal(PB.kette('(→)'),'(\\(>\\))');
});

// ---------- Ausgabe: zuordnen, prüfen ----------
K.setzePlanschluessel({kuerzel:'2701',lph:'3'});
const ZL=vorlagen.planliste.map((daten,i)=>({id:'z'+(i+1),nr:i+1,daten})),nummerVon=d=>K.plannummer(d),zu=t=>ZL.find(z=>z.daten.titel===t).id;
const P=(id,o={},datei='')=>({id,name:datei||id+'.pdf',kopf:kopf(o,datei),datei_id:'f-'+id});
const EG=(o={})=>P('eg',{raeume:RAEUME,...o},'2701-3-GR-EG-01_'+(o.kopf?.index||'VA01')+'.pdf'),SC=(o={})=>P('sc',{kopf:{nummer:['2701','3','SC','AA','01'],titel:'Schnitt A-A',...o.kopf}});
const ERSTE={status:'ausgegeben',titel:'Arbeitsstand 01',datum:'2027-02-01',empfaenger:[{name:'Familie Beispiel',rolle:'auftraggeber'},{name:'Tragwerk Muster',rolle:'fachplaner'}],inhalt:{plaene:[{zeile:zu('Grundriss Erdgeschoss'),nummer:'2701-3-GR-EG-01',titel:'Grundriss Erdgeschoss',index:'VA01',datei_id:'alt-eg'},{zeile:zu('Ansicht Nord'),nummer:'2701-3-AN-N-01',titel:'Ansicht Nord',index:'VA01',datei_id:'alt-an'}]}};
test('Zuordnen: Zeile der Planliste, letzte Fassung und Lage; was jemand von Hand setzt, bleibt',()=>{
  const st=A.letzteStaende([ERSTE]),[a,b]=A.zuordnen([EG({kopf:{index:'VA02'}}),SC()],{zeilen:ZL,nummerVon,staende:st});
  assert.deepEqual([a.zeile,a.titel,a.lage,a.vorher.index,a.vorher.datei_id],[zu('Grundriss Erdgeschoss'),'Grundriss Erdgeschoss','neuer_index','VA01','alt-eg']);assert.deepEqual([b.zeile,b.lage,b.vorher],[zu('Schnitt A-A'),'neu',null]);
  const lage=(o,e)=>A.zuordnen([{...EG(o),eigen:e}],{zeilen:ZL,nummerVon,staende:st})[0];
  assert.equal(lage({}).lage,'gleich');assert.equal(lage({},{index:'VA03'}).lage,'neuer_index');assert.equal(A.zuordnen([P('x',{kopf:{index:''}})],{zeilen:ZL,nummerVon,staende:st})[0].lage,'ohne_index');
  const b2=A.letzteStaende([{...ERSTE,inhalt:{plaene:[{...ERSTE.inhalt.plaene[0],index:'b'}]}}]);assert.equal(A.zuordnen([EG()],{zeilen:ZL,nummerVon,staende:b2})[0].lage,'zurueck');
});
test('Zuordnen: Trägt eine Variante dieselbe Nummer, behält der Plan seine Zeile und die Variante ihren Namen',()=>{
  const v=P('var',{raeume:RAEUME},'2701-3-GR-EG-01-Grundriss EG Variante II_VA01.pdf'),[x,y]=A.zuordnen([v,EG()],{zeilen:ZL,nummerVon});
  assert.equal(y.zeile,zu('Grundriss Erdgeschoss'));assert.equal(x.zeile,null);assert.match(x.titel,/Variante II/);
  assert.match(A.pruefe([x,y],{lph:'3'}).find(h=>h.art==='doppelt').text,/tragen dieselbe Nummer: 2701-3-GR-EG-01\.$/);
});
test('Ansehen: nur Zweifel, mit den Knöpfen, die sie lösen; ein sauberes Paket hat keine',()=>{
  const st=A.letzteStaende([ERSTE]),z=l=>A.zuordnen(l,{zeilen:ZL,nummerVon,staende:st});
  assert.deepEqual(A.pruefe(z([EG({kopf:{index:'VA02',datum:'16.03.2027'}}),SC({kopf:{datum:'16.03.2027'}})]),{heute:'2027-03-16',lph:'3',projektnummer:'2701'}),[]);
  const w=z([{...EG(),kopf:kopf({kopf:{index:'VA01'}},'2701-3-GR-EG-01_VA02.pdf')}]),h=A.pruefe(w,{lph:'3',projektnummer:'2701'});
  assert.deepEqual(h.map(x=>x.art),['widerspruch']);assert.deepEqual(h[0].knoepfe,[['index:VA01','VA01'],['index:VA02','VA02']]);
  // Der teuerste Fehler: der Plan ist anders, der Index gleich.
  const g=z([{...EG(),vergleich:{anders:true}}]);assert.match(A.pruefe(g).find(x=>x.art==='gleicher_index').text,/hat sich seit dem 01\.02\.2027 geändert, trägt aber weiter den Index VA01\./);
  const n=z([{...EG({kopf:{index:'VA02'}}),vergleich:{anders:false}}]);assert.equal(A.pruefe(n).find(x=>x.art==='ohne_aenderung').plaene[0],'eg');
  const fremd=A.pruefe(z([P('f',{kopf:{nummer:['2608','3','GR','EG','01']}})]),{projektnummer:'2701'});assert.match(fremd.find(x=>x.art==='projekt').text,/gehört laut Plankopf zum Projekt 2608/);
  assert.match(A.pruefe(z([SC({kopf:{zusatz:'Flur-Nr. XXX'}})])).find(x=>x.art==='platzhalter').text,/steht noch «Flur-Nr\. XXX»/);
});
test('Was fehlt: nach der Aufgabenbibliothek; was schon ausgegeben ist und nicht im Paket liegt, gilt weiter',()=>{
  const u=A.umfang(BIB3,'L3.A2.AUS');assert.deepEqual(u.filter(x=>x.plan).map(x=>x.plan).sort(),['AN','GR','LP','SC']);assert.ok(!u.some(x=>['PLI','PGF','ZWI','DOK'].includes(x.code)),'das Paket selbst zählt nicht');
  const st=A.letzteStaende([ERSTE]),pl=A.zuordnen([EG()],{zeilen:ZL,nummerVon,staende:st}),f=A.fehlende(pl,ZL,{umfang:u,staende:st}),g=A.weiterGueltig(f,st);
  assert.ok(f.some(z=>z.daten.titel==='Schnitt A-A')&&!f.some(z=>z.daten.titel==='Grundriss Erdgeschoss'));assert.deepEqual(g.map(x=>[x.titel,x.index]),[['Ansicht Nord','VA01']]);
  assert.equal(A.fehlende(pl,ZL.map(z=>({...z,daten:{...z.daten,status:'entfällt'}})),{umfang:u}).length,0);
  assert.ok(A.umfang(BIB5,'L5.A2.AUS').length>0,'auch in der LPH 5');
});
test('Dateien: Pläne, Austauschdateien und Unterlagen auseinanderhalten',()=>{
  assert.equal(A.artDerDatei('a.pdf',kopf({raeume:RAEUME})),'plan');assert.equal(A.artDerDatei('a.pdf',kopf({breite:595,hoehe:842,scan:true},'Baubeschreibung.pdf')),'unterlage');
  assert.deepEqual(['x.dwg','x.IFC','x.docx','x.xlsx'].map(n=>A.artDerDatei(n)),['austausch','austausch','unterlage','unterlage']);
  assert.ok(A.passtZu('2701 Objektbeschreibung LPH 3.pdf','Objektbeschreibung'));assert.ok(!A.passtZu('Honorarvertrag.pdf','Objektbeschreibung'));
});

// ---------- Nachricht ----------
const basis=(o={})=>({titel:'Planpaket Vorabzug 02 an den Auftraggeber',datum:'2027-03-16',phase:'LPH3',projekt:'Haus am Hang',absender:'Erika Beispiel',empfaenger:[{name:'Familie Beispiel',rolle:'auftraggeber'}],plaene:[],unterlagen:[],...o});
test('Nachricht an die Bauherrschaft: was neu ist, was weiter gilt, was folgt, bis wann; nur was stimmt',()=>{
  const st=A.letzteStaende([ERSTE]),pl=A.zuordnen([EG({kopf:{index:'VA02'}}),SC({kopf:{index:'VA01'}})],{zeilen:ZL,nummerVon,staende:st}).map((p,i)=>({...p,aenderung:i?'':'Küche 15,1 statt 14,2 m²'}));
  const n=A.nachricht(basis({plaene:pl,unterlagen:[{name:'Objektbeschreibung.pdf'}],gueltig:[{titel:'Ansicht Nord',index:'VA01'}],fehlt:[{titel:'Lageplan'}],fristen:{auftraggeber:{datum:'2027-03-23'}},keineFreigabe:true,pages:{bauherr:true,link:'https://beispiel.de/pages/'}}));
  assert.equal(n.betreff,'Haus am Hang · Vorabzug 02 · Stand 16.03.2027');
  assert.equal(n.text,['Guten Tag Familie Beispiel,','','hier ist der Vorabzug 02 für «Haus am Hang»: 2 Pläne, die Planliste und die Objektbeschreibung, Stand 16.03.2027.','','Neu gegenüber dem 01.02.2027:','– Grundriss Erdgeschoss (VA02): Küche 15,1 statt 14,2 m²','Erstmals dabei: Schnitt A-A (VA01).','Weiter gültig: Ansicht Nord (VA01).','','Noch nicht dabei: Lageplan. Dieser Plan folgt.','','Bitte geben Sie uns Ihre Rückmeldung bis zum 23.03.2027. Ihre Rückmeldung ist noch keine Freigabe der Entwurfsplanung.','','Alles steht auch auf Ihrer Projektseite: https://beispiel.de/pages/','','Mit freundlichen Grüßen','Erika Beispiel','Titus Bernhard Architekten'].join('\n'));
});
test('Nachricht an die Fachplaner: ab jetzt damit arbeiten, Fristen aus dem Terminplan, keine Freigabe und keine Entscheidungen',()=>{
  const st=A.letzteStaende([ERSTE]),pl=A.zuordnen([EG({kopf:{index:'VA02'}})],{zeilen:ZL,nummerVon,staende:st}).map(p=>({...p,austausch:[{name:'a.dwg'},{name:'a.ifc'}]}));
  const t=A.nachricht(basis({titel:'Arbeitsstand 02',empfaenger:[{name:'Tragwerk Muster',rolle:'fachplaner'}],plaene:pl,fristen:{rueckfragen:{datum:'2027-03-19'},beitrag:{datum:'2027-04-02'}},keineFreigabe:true,entscheidungen:[{thema:'Fassade'}]})).text;
  assert.match(t,/hier ist der Arbeitsstand 02 für «Haus am Hang» als Grundlage für Ihre Arbeit: 1 Plan als PDF, DWG und IFC und die Planliste, Stand 16\.03\.2027\. Bitte arbeiten Sie ab jetzt damit; die Pläne vom 01\.02\.2027 sind überholt\./);
  assert.match(t,/Rückfragen bitte bis zum 19\.03\.2027\. Ihren Beitrag zu diesem Stand brauchen wir bis zum 02\.04\.2027\./);assert.doesNotMatch(t,/Freigabe|Entscheidung/);
});
test('Titel: wie man die Ausgabe nennt, mit Artikel und richtiger Endung',()=>{
  const soll={'Aufgabenstellung und Grundlagen mit dem Auftraggeber bestätigt':'Aufgabenstellung und Grundlagen','Zwischenpräsentation beim Auftraggeber':'Zwischenpräsentation','Schlusspräsentation und Übergabe der Planunterlagen':'Schlusspräsentation','Vorläufige Planungsgrundlagen an die Fachplaner übermittelt (beauftragte und angefragte)':'Vorläufige Planungsgrundlagen','Planpaket · Arbeitsstand 01 an Auftraggeber versandt':'Arbeitsstand 01','Kostenbesprechung · Kostenberechnung mit Kostenschätzung vergleichen':'Kostenberechnung','Koordinierte Ausführungsplanung zur Ausgabe bereit':'Koordinierte Ausführungsplanung','Fortgeschriebenen Ausführungsstand an Unternehmen übergeben':'Fortgeschriebener Ausführungsstand','M10 · Abschlussbesprechung · Ergebnisse LPH 3 übergeben und erläutern':'Ergebnisse LPH 3'};
  for(const [a,b] of Object.entries(soll))assert.equal(A.kurzTitel(a),b);
  const satz=t=>A.nachricht(basis({titel:t,unterlagen:[{name:'Bericht.pdf'}]})).text.split('\n')[2].split(':')[0];
  assert.equal(satz('Vorläufige Planungsgrundlagen'),'hier sind die vorläufigen Planungsgrundlagen für «Haus am Hang»');assert.equal(satz('Integrierter Architekturarbeitsstand 02'),'hier ist der integrierte Architekturarbeitsstand 02 für «Haus am Hang»');
  assert.equal(satz('Abschlussbesprechung · Ergebnisse LPH 3 übergeben und erläutern'),'hier sind die Ergebnisse der Entwurfsplanung für «Haus am Hang»');assert.equal(satz('Planungsgrundlagen und Planläufe für LPH 5 geklärt'),'hier sind die Planungsgrundlagen und Planläufe für die Ausführungsplanung zu «Haus am Hang»');
  assert.doesNotMatch(A.nachricht(basis({keineFreigabe:true,unterlagen:[{name:'Bericht.pdf'}]})).text,/Rückmeldung|Freigabe/,'um keine Rückmeldung gebeten, also steht nichts über sie da');
  assert.equal(satz('Unterlagen für das Bauamt'),'hier sind die Unterlagen für das Bauamt zu «Haus am Hang»');assert.equal(satz('Skizzenbuch'),'hier ist «Skizzenbuch» für «Haus am Hang»');
});
test('Fristen: aus dem Terminplan, und keine, wenn die Zeit nach einer späten Ausgabe nicht mehr reicht',()=>{
  const t=muster('LPH3'),m=t.find(x=>x.id==='t008').start.slice(0,10),f=A.fristen(t,m,m);assert.ok(f.auftraggeber.datum>m);
  const spaet=A.fristen(t,m,f.auftraggeber.datum);assert.equal(spaet.auftraggeber,undefined);assert.equal(spaet.knapp.datum,f.auftraggeber.datum);
  const m2=muster('LPH5').find(x=>x.id==='m10').start.slice(0,10),g=A.fristen(muster('LPH5'),m2,m2);assert.ok(g.beitrag.datum>m2&&g.rueckfragen.datum>m2);
});
test('Empfänger: aus Angaben, Fachplanerbedarf und früheren Ausgaben; gemeint ist, wen die Liste nennt',()=>{
  const l=A.kreis({angaben:{auftraggeber:{wert:{name:'Familie Beispiel'}},fachplaner:{wert:{HLS:'angefragt',BPH:'nicht'}}},bedarf:[{daten:{kuerzel:'TWP',beauftragt:'ja',buero:'Tragwerk Muster'}}],ausgaben:[{empfaenger:[{name:'Bauamt',rolle:'behoerde'}]}]});
  assert.deepEqual(l.map(e=>e.name),['Familie Beispiel','Tragwerk Muster','Haustechnik','Bauamt']);
  assert.deepEqual(A.gemeint('Auftraggeber',l).map(e=>e.name),['Familie Beispiel']);assert.deepEqual(A.gemeint('Fachplaner',l).map(e=>e.name),['Tragwerk Muster'],'nur Beauftragte');
  assert.deepEqual(A.gemeint('alle beauftragten und angefragten Fachplaner',l).map(e=>e.name),['Tragwerk Muster','Haustechnik']);
});
test('Verteiler: Er ergänzt Büros und Namen; wer aus der Vorlage stammt oder schon da ist, steht nicht zweimal da',()=>{
  const V=require('../projektdokumente-vorlagen.js'),zeilen=(V.VORLAGEN||V).verteiler.map(d=>({daten:{...d}})),angaben={auftraggeber:{wert:{name:'Verein Muster'}},fachplaner:{wert:{TWP:'beauftragt',HLS:'beauftragt',BPH:'angefragt'}}},namen=l=>l.map(e=>[e.name,e.rolle,e.disziplin].join('/'));
  assert.deepEqual(namen(A.kreis({angaben,verteiler:zeilen})),['Verein Muster/auftraggeber/','Tragwerk/fachplaner/TWP','Haustechnik/fachplaner/HLS','Bauphysik/fachplaner/BPH'],'die unveränderte Vorlage bringt niemanden dazu');
  zeilen[1].daten.buero='Ingenieure Muster';zeilen[5].daten.buero='Büro Brandwand';zeilen[7].daten.buero='Bauamt Musterstadt';zeilen.push({daten:{empfaenger:'Zimmerei Beispiel',buero:''}});
  const l=A.kreis({angaben,verteiler:zeilen,ausgaben:[{empfaenger:[{name:'Tragwerk',rolle:'fachplaner',disziplin:'TWP'}]}]});assert.deepEqual(namen(l),['Verein Muster/auftraggeber/','Ingenieure Muster/fachplaner/TWP','Haustechnik/fachplaner/HLS','Bauphysik/fachplaner/BPH','Büro Brandwand/fachplaner/BRS','Bauamt Musterstadt/behoerde/','Zimmerei Beispiel/fachplaner/']);
  // Erst hieß es «Tragwerk», dann stand das Büro fest: Wer welchen Stand hat, bleibt eine Zeile.
  const a=(datum,index,e)=>({status:'ausgegeben',datum,empfaenger:[e],inhalt:{plaene:[{nummer:'2701-3-GR-EG-01',titel:'Grundriss EG',index}]}}),alt={name:'Tragwerk',rolle:'fachplaner',disziplin:'TWP'},neu={...alt,name:'Ingenieure Muster'};
  assert.deepEqual(A.werHatWas([a('2027-01-20','VA01',alt),a('2027-02-01','VA02',neu)]).leute.map(x=>[x.name,x.ueberholt]),[['Ingenieure Muster',0]]);assert.deepEqual(A.werHatWas([a('2027-01-20','VA01',alt)],l).leute.map(x=>x.name),['Ingenieure Muster']);assert.equal(A.werHatWas([a('2027-01-20','VA01',alt),a('2027-02-01','VA02',neu),a('2027-02-02','VA02',{...neu,name:'Zweites Büro'})]).leute.length,3,'zwei Büros für ein Fach: dann rät es nicht');
});


// ---------- Register ----------
test('Register: Ausgaben, Planliste und Pages bekommen nur, was auf den Plänen steht',()=>{
  const pl=A.zuordnen([EG({kopf:{index:'VA01'}}),P('ak',{kopf:{nummer:['2701','3','TH','AKU','07'],titel:'Akustik im Saal'}})],{zeilen:ZL,nummerVon}).map(p=>({...p,aenderung:''}));
  const r=A.register({titel:'Arbeitsstand 01',datum:'2027-02-01',plaene:pl,unterlagen:[{name:'Bericht.pdf'}],empfaenger:[{name:'Familie Beispiel'}],versandweg:'E-Mail',phaseText:'Entwurfsplanung',pages:{bauherr:true}},{nummerVon,zeilen:ZL});
  assert.deepEqual(r.ausgabe,{datum:'2027-02-01',anlass:'Arbeitsstand 01',empfaenger:'Familie Beispiel',formate:'PDF',inhalt:'2701-3-GR-EG-01 (VA01), 2701-3-TH-AKU-07 (VA01), Planliste, Bericht.pdf',versandweg:'E-Mail',nachweis:'Ausgabe vom 01.02.2027 (Austausch)'});
  assert.deepEqual([r.planliste[0].zeile,r.planliste[0].daten.index,r.planliste[0].daten.status],[zu('Grundriss Erdgeschoss'),'VA01','Arbeitsstand 01']);assert.equal(r.planliste[1].neu,true);assert.equal(r.planliste[1].daten.titel,'Akustik im Saal');
  assert.deepEqual([r.pages.art,r.pages.fuer_bauherr,r.pages.fuer_fachplanung,r.pages.plaene.length],['vorabzug',true,false,2]);
  assert.equal(A.register({titel:'x',datum:'2027-02-01',plaene:[],unterlagen:[],empfaenger:[],pages:{bauherr:true}}).pages,null,'ohne Pläne kein Planstand');
});
test('Der Stand danach, in den Worten der Phase; ein Vorabzug wird nie «zur Ausführung», und das steht vorher da',()=>{
  const st=(titel,lph,index='a')=>A.register({titel,lph,datum:'2027-05-21',plaene:A.zuordnen([EG({kopf:{index}})],{zeilen:ZL,nummerVon}),empfaenger:[]},{nummerVon,zeilen:ZL}).planliste[0].daten.status;
  // Die Abgaben der Aufgabenbibliothek LPH 5, wie sie heißen und wie ihr Vorgang heißt
  const soll={A2:'zur Abstimmung',A3:'zur Abstimmung',A4:'zur Abstimmung',A5:'zur Abstimmung',A6:'zur Ausführung',A7:'zur Ausführung'};
  for(const x of K.ABGABEN.LPH5){assert.equal(st(x.titel,'5'),soll[x.code],x.titel);assert.equal(st(x.name,'5'),soll[x.code],x.name)}
  assert.equal(st('Vorabzug 02 an die Fachplaner','5'),'Vorabzug');assert.equal(st('Prüfung Ausführungsstand durch den Auftraggeber','5'),'zur Abstimmung');assert.equal(st('Geprüfte Ausführungsplanung','5'),'zur Ausführung');assert.equal(st('Pläne für die Baustelle','5'),undefined,'der Titel sagt nichts: der Stand bleibt');
  assert.equal(st('Ausgabe der Ausführungsplanung','5','VA02'),'Vorabzug');
  assert.equal(st('Planpaket Arbeitsstand 01','3'),'Arbeitsstand 01');assert.equal(st('Zwischenpräsentation','2'),'Zwischenstand');assert.equal(st('Schlusspräsentation und Übergabe','2'),'Vorentwurf');assert.equal(st('Bauantrag','4'),'eingereicht');
  const pl=A.zuordnen([EG({kopf:{index:'VA02'}})],{zeilen:ZL,nummerVon}),hin=(titel,lph)=>A.pruefe(pl,{lph,titel}).filter(h=>h.art==='vorabzug').map(h=>h.text);
  assert.match(hin('Ausgabe der Ausführungsplanung','5')[0],/trägt noch den Index eines Vorabzugs \(VA02\); in der Planliste steht er deshalb als «Vorabzug»/);assert.deepEqual(hin('Arbeitsstand 02','5'),[]);assert.deepEqual(hin('Schlussübergabe','3'),[]);
});
test('Prüfpunkte: ein Haken nur, wo der ganze Satz belegt ist; sonst steht der Beleg daneben',()=>{
  const aus=(id)=>{let r=null;(function w(o){if(Array.isArray(o))o.forEach(w);else if(o&&typeof o==='object'){if(o.id===id)r=o;Object.values(o).forEach(w)}})(BIB3);return r},k=aus('L3.A2.AUS'),karte={id:'k',checklist:k.checks.map((text,i)=>({id:k.checkCodes[i],text}))};
  const pl=A.zuordnen([EG(),SC()],{zeilen:ZL,nummerVon}),b=A.belege(karte,{titel:'Arbeitsstand 01',datum:'2027-02-01',plaene:pl,unterlagen:[],fehlt:[{titel:'Lageplan'}],empfaenger:[{name:'Familie Beispiel',rolle:'auftraggeber'}],kreis:[],text:'Bitte geben Sie uns Ihre Rückmeldung bis zum 08.02.2027.',fristen:{auftraggeber:{datum:'2027-02-08'}},terminplan:true,pages:{}});
  assert.deepEqual(b.map(x=>[x.id.slice(-2),x.done]),[['01',false],['06',false],['08',false],['09',true]]);for(const x of b){assert.equal(typeof x.done,'boolean');assert.ok(x.beleg.length>10&&x.beleg.length<=400)}
  const lief=b.find(x=>/fehlen/.test(x.beleg));assert.equal(lief.done,false,'fehlt etwas, bleibt der Haken beim Menschen');
  // Nicht angekündigt oder für diese Ausgabe nicht verlangt heißt nicht «alle»: Der Beleg nennt beide Zahlen.
  const satz=zeilen=>A.belege(karte,{titel:'Arbeitsstand 01',datum:'2027-02-01',plaene:pl,unterlagen:[],fehlt:[],empfaenger:[],kreis:[],text:'',fristen:{},pages:{},zeilen}).find(x=>x.id.endsWith('01')).beleg;assert.equal(satz(ZL),pl.length+' Pläne im Paket, in der Planliste stehen '+ZL.filter(z=>z.daten.titel&&!/ersetzt|entfällt/.test(z.daten.status||'')).length+'.');assert.match(satz(ZL.filter(z=>pl.some(p=>p.zeile===z.id))),/^Alle 2 Pläne der Planliste sind im Paket\.$/);
});
test('Wer hat welchen Stand: überholt ist, was seither mit neuem Index hinausging',()=>{
  const zwei={...ERSTE,titel:'Vorabzug 02',datum:'2027-03-16',empfaenger:[{name:'Familie Beispiel',rolle:'auftraggeber'}],inhalt:{plaene:[{...ERSTE.inhalt.plaene[0],index:'VA02'}]}},w=A.werHatWas([ERSTE,zwei]);
  assert.deepEqual(w.leute.map(l=>[l.name,l.ueberholt]),[['Tragwerk Muster',1],['Familie Beispiel',0]]);const u=w.leute[0].plaene.find(p=>p.ueberholt);assert.deepEqual([u.titel,u.index,u.gueltig],['Grundriss Erdgeschoss','VA01','VA02']);
  assert.equal(A.werHatWas([{...ERSTE,status:'entwurf'}]).leute.length,0,'ein Entwurf ist nicht ausgegeben');
});
test('Planliste als Blatt: alle Pläne des Projekts, die im Paket mit Index, die anderen leise mit «folgt»',()=>{
  const b=A.planlisteBlatt({plaene:A.zuordnen([EG()],{zeilen:ZL,nummerVon}),zeilen:ZL,nummerVon,titel:'Arbeitsstand 01',datum:'2027-02-01',projekt:'2701 · Haus am Hang'}),z=b.zeilen.filter(x=>x.z);
  assert.equal(z.length,ZL.length);assert.equal(z.filter(x=>!x.leise).length,1);assert.equal(z.find(x=>!x.leise).z[4],'VA01');assert.ok(z.filter(x=>x.leise).every(x=>x.z[4]==='folgt'));assert.ok(b.zeilen.some(x=>x.gruppe==='Grundrisse'));
});

// ---------- Terminplan, «Braucht Sie» ----------
test('Jede Phase hat ihre Ausgaben aus dem Terminplan, auch ohne Liste «Ausgaben»',()=>{
  for(const [ph,n] of [['LPH2',4],['LPH3',7],['LPH5',7]]){K.setzeTerminplan(muster(ph).filter(t=>t.type==='milestone').map(t=>({id:t.id,name:t.name,datum:t.start.slice(0,10),phase:ph})));const l=K.ausgabenAusTerminplan(ph,[]);assert.equal(l.length,n,ph);assert.ok(l.every(d=>d.termin),ph+': jede mit ihrem Vorgang')}
  K.setzeTerminplan([]);const s=read('austausch.js');assert.match(s,/K\.ausgabenAusTerminplan\(ph,\[\]\)/);assert.match(s,/async function zeileAnlegen\(d\)/);
});
test('«Braucht Sie»: Geht etwas hinaus, steht «Ausgabe vorbereiten» vorn; ein Gespräch oder eine interne Abgabe nicht',()=>{
  const m=(name,owner='ARC')=>C.istAusgabe({name,owner});
  for(const n of ['Planpaket · Arbeitsstand 01 an Auftraggeber versandt','Zwischenpräsentation beim Auftraggeber','M07 · Koordinierte Ausführungsplanung zur Ausgabe bereit'])assert.equal(m(n),true,n);
  for(const n of ['Kick-off','Kostenbesprechung','M09 · Interne Abgabe und Abschlussprüfung LPH 3'])assert.equal(m(n),false,n);assert.equal(m('Beiträge der Fachplaner bereitgestellt','Fachplaner'),false,'was andere liefern, gibt das Büro nicht aus');
  const plan={id:'tp',phase:'LPH3',state:{project:{freigabe:{stand:'festgelegt',mitgeteilt:'2027-01-02'}},tasks:[{id:'t008',type:'milestone',name:'Planpaket · Arbeitsstand 01 an Auftraggeber versandt',owner:'ARC',start:'2027-02-01',end:'2027-02-01'}]}};
  const x=C.pruefe({heute:'2027-01-27',plaene:[plan],karten:[],listen:{},angaben:{}}).find(q=>q.schluessel.startsWith('abgabe:'));assert.deepEqual(x.antworten,[['ausgabe','Ausgabe vorbereiten']]);assert.equal(x.bezug.vorgang,'t008');
  const b=read('app/braucht-sie.js');assert.match(b,/w==='ausgabe'\)\{ctx\.oeffneAustausch\?\.\(x\.bezug\?\.ausgabe\?\{ausgabe:x\.bezug\.ausgabe\}:\{vorgang:x\.bezug\?\.vorgang\}\)/);assert.match(read('austausch.js'),/antworten:\[\['ausgabe','Ansehen und ausgeben'\]\]/);
});

// ---------- Datenbank ----------
const SQL=read('supabase/migrations/20261222200000_office_ausgaben.sql'),ohneKommentar=SQL.replace(/--.*$/gm,'');
test('Datenbank: RLS, anon ohne Rechte, ausgeben mit den Rechten der Person und nur durch die Projektleitung',()=>{
  assert.match(SQL,/alter table public\.office_ausgaben enable row level security;/);for(const p of ['lesen','anlegen','aendern','verwerfen'])assert.match(SQL,new RegExp('create policy office_ausgaben_'+p+' on public\\.office_ausgaben'));
  assert.match(SQL,/revoke all on public\.office_ausgaben from anon;/);assert.match(SQL,/using \(status <> 'ausgegeben' and \(select private\.office_projekt_zugang\(project_id\)\)\)/);
  assert.match(SQL,/function public\.office_ausgabe_ausgeben\(p_ausgabe uuid, p jsonb\) returns jsonb\s+language plpgsql security invoker set search_path to ''/);assert.match(SQL,/if not \(select private\.office_leads_project\(a\.project_id\)\) then\s+raise exception 'Ausgeben darf die Projektleitung\.'/);
  assert.match(SQL,/revoke all on function public\.office_ausgabe_ausgeben\(uuid, jsonb\) from public, anon;/);
  for(const m of ohneKommentar.matchAll(/security definer(?! set search_path to ''|\s+set search_path = '')/g))assert.fail('ohne festen Suchpfad: '+ohneKommentar.slice(m.index-120,m.index+40));
  assert.doesNotMatch(ohneKommentar,/\b(drop table|drop column|truncate table|delete from|drop policy)\b/i,'nur Neues');
});
test('Datenbank: Was ausgegeben ist, bleibt; seine Dateien lassen sich nicht löschen, Verweise dürfen leer werden',()=>{
  assert.match(SQL,/Was ausgegeben ist, bleibt, wie es ist\. Was dazukommt, ist eine Nachlieferung\./);assert.match(SQL,/v_verweise constant text\[\] := array\['zeile_id', 'nachtrag_zu', 'ausgegeben_von', 'created_by', 'updated_by', 'updated_at'\]/);
  assert.match(SQL,/create trigger office_datei_ausgegeben before delete on public\.minds_work_files\s+for each row when \(old\.metadata \? 'ausgegeben'\)/);assert.match(SQL,/create policy office_ausgegeben_bleibt on storage\.objects as restrictive for delete to authenticated/);
  assert.match(SQL,/jsonb_build_object\('ausgegeben', a\.id\)/);assert.match(read('app/office-desktop-ops.js'),/if\(m\.ausgegeben\)\{setStatus\('Diese Datei ist ausgegeben und bleibt im Desktop\.'\);return\}/);assert.match(read('app/work.js'),/duplicateGroups\(\(data\|\|\[\]\)\.filter\(f=>!\['ausgabe','ausgegeben','eingang','eingegangen','besprechung','pages','leitidee','machbarkeit','skizzen','modell'\]\.some\(k=>f\.metadata\?\.\[k\]\)\)\)/);
});
test('Datenbank: ein Ereignis je Ausgabe, Entwürfe sind still, die Projektleitung erfährt, was vorgelegt ist',()=>{
  assert.match(SQL,/coalesce\(p_gruppe, ''\) not like 'ausgabe:%' then return; end if;/);assert.match(SQL,/if v_ausgabe is not null and not exists \(select 1 from public\.office_ausgaben a where a\.id::text = v_ausgabe and a\.status = 'ausgegeben'\) then return coalesce\(new, old\); end if;/);
  assert.match(SQL,/new\.quelle not in \('system', 'ki'\) and new\.schluessel not like 'ausgabe:%'/);assert.match(SQL,/v_an is not distinct from new\.created_by/,'wer selbst leitet, bekommt keine');
  // Die drei fortgeschriebenen Funktionen enthalten weiter alles, was sie vorher konnten.
  const alt=(f,name)=>{const t=read('supabase/migrations/'+f),i=t.indexOf('function private.'+name+'(');return t.slice(i,t.indexOf('$$;',i)>0?t.indexOf('$$;',i):undefined)},neu=name=>{const i=SQL.lastIndexOf('function private.'+name+'(');return SQL.slice(i,i+6500)};
  for(const [f,name,stellen] of [['20261128231728_office_projekt_ereignisse.sql','office_ereignis_desktop',["'desktop', 'geloescht'","'desktop', 'neu'","'desktop', 'geaendert'","'assistant' then 'ki'"]],['20261222160000_office_projekt_check_zeitplan.sql','office_projekt_frage_mitteilen',["like 'stand:%'","like 'dauer:%'",'office_push_hat_ziel','office_push_zeitpunkt',"' Hinweise. Zuletzt: '",'on conflict (dedupe) do nothing']]])
    for(const s of stellen){assert.ok(alt(f,name).includes(s),name+' alt: '+s);assert.ok(neu(name).includes(s),name+' neu: '+s)}
});

// ---------- Anschlüsse ----------
test('Austausch: Reiter im Projekt, Werkzeug im Rahmen, aus Listen und Pages erreichbar',()=>{
  assert.match(read('app/shell.js'),/<button data-work-view="listen" hidden>Listen<\/button>\s*<button data-work-view="austausch" hidden>Austausch<\/button>/);const w=read('app/work.js');
  assert.match(w,/austausch:\{page:'\.\.\/austausch\.html',name:'Austausch',single:true/);assert.match(w,/for\(const k of \['ausgabe','eingang','gespraech','zeile','vorgang'\]\)/);assert.match(w,/if\(\/\^\[\\w-\]\{1,60\}\(\?:,\[\\w-\]\{1,60\}\)\{0,11\}\$\/\.test\(austauschZiel\?\.dateien\|\|''\)\)p\.dateien=/,'auch mehrere, etwa Rechnung und Prüfvermerk');assert.match(w,/e\.data\.kind==='austausch'\)\{oeffneAustausch\(e\.data\.dateien\?\.length\?\{dateien:e\.data\.dateien\.slice\(0,12\)\.map\(String\)\.join\(','\),titel:String\(e\.data\.titel\|\|''\)\}:e\.data\.gespraech==='neu'\?\{gespraech:'neu'\}:id\?\{zeile:id\}:null\);return\}/);assert.doesNotMatch(w.slice(w.indexOf('const OPTIONALE_ABSCHNITTE'),w.indexOf('const OPTIONAL=')),/austausch/,'immer da');
  assert.match(read('app/work-lens.js'),/austausch:svg\(/);assert.match(read('app/office-werkzeug.js'),/'austausch\.html'/);
  assert.match(read('projektdokumente.js'),/data-act="austausch" data-z="'\+z\.id\+'">'\+\(K\.istAusgegeben\(d\)\?'Im Austausch ansehen':'Im Austausch vorbereiten'\)/);assert.match(read('pages/pages.js'),/data-aktion="austausch">Neuen Stand ausgeben<\/button>/);assert.match(read('pages/pages.js'),/eq\('nachweis->>stand',st\.id\)/,'derselbe Planstand steht nicht zweimal in «Ausgaben»');
  assert.equal(K.DOKUMENTE.austausch.kurz,'Austauschformate','die Liste der Formate heißt nicht wie der Reiter');
});
test('Austausch: Seite und Kerne sind sauber: Deutsch, keine Projekte und Namen, Farben aus den Tokens, Versionen da',()=>{
  const D=['austausch.html','austausch.js','austausch.css','austausch-dateien.js','ausgabe-kern.js','plankopf-kern.js','plan-vergleich.js','pdf-blatt.js','austausch-eingang.js','eingang-kern.js','post-kern.js','plan-lage.js','austausch-besprechung.js','besprechung-kern.js'];
  for(const f of D){const t=read(f);assert.doesNotMatch(t,/bernried|höhenweg|hoehenweg|reichenau|nagy|schönmeyer|aßmann/i,f);assert.doesNotMatch(t,/console\.log\(/,f)}
  const css=read('austausch.css').replace(/rgb\((205,40,40|0,96,205)\)|rgba\(23,23,23,\.42\)|background:#fff/g,'');assert.doesNotMatch(css,/#[0-9a-f]{3,8}\b|rgba?\(/i);for(const v of css.matchAll(/var\((--m-[a-z-]+)\)/g))assert.ok(read('shared/minds-design-tokens.css').includes(v[1]+':'),v[1]);
  const h=read('austausch.html');for(const s of ['projektdokumente-kern.js','projektdokumente-export.js','plan-dateiname.js','plankopf-kern.js','plan-vergleich.js','pdf-blatt.js','ausgabe-kern.js','austausch-dateien.js','post-kern.js','eingang-kern.js','austausch-eingang.js','austausch.js'])assert.match(h,new RegExp('src="\\./'+s.replaceAll('.','\\.')+'\\?v='));
  assert.ok(h.indexOf('ausgabe-kern.js')<h.indexOf('austausch-dateien.js')&&h.indexOf('austausch-dateien.js')<h.indexOf('austausch-eingang.js')&&h.indexOf('austausch-eingang.js')<h.indexOf('austausch.js?'));assert.match(read('austausch-dateien.js'),/pdfjs-dist@6\.2\.108/);
});
test('Assistent: weiß, was hinausging, was in Vorbereitung ist und wer noch ältere Pläne hat',async()=>{
  const zwei={...ERSTE,titel:'Vorabzug 02',datum:'2027-03-16',empfaenger:[{name:'Familie Beispiel'}],inhalt:{plaene:[{...ERSTE.inhalt.plaene[0],index:'VA02',aenderung:'Küche größer'}],unterlagen:[{name:'Bericht.pdf'}]}},s=ausgabenStand([zwei,ERSTE,{titel:'Kostenberechnung',status:'vorgelegt',inhalt:{plaene:[]}}]);
  assert.deepEqual(s.ausgegeben.map(a=>[a.am,a.titel,a.an,a.plaene_anzahl]),[['2027-03-16','Vorabzug 02','Familie Beispiel',1],['2027-02-01','Arbeitsstand 01','Familie Beispiel, Tragwerk Muster',2]]);assert.equal(s.ausgegeben[0].plaene[0],'2701-3-GR-EG-01 Grundriss Erdgeschoss Index VA02 (Küche größer)');
  assert.deepEqual(s.haben_aeltere_plaene,[{name:'Tragwerk Muster',plaene:['Grundriss Erdgeschoss: hat VA01, ausgegeben ist VA02']}]);assert.deepEqual(s.in_vorbereitung,[{titel:'Kostenberechnung',stand:'liegt der Projektleitung vor'}]);
  assert.deepEqual(ausgabenStand([zwei,ERSTE],{suche:'Tragwerk'}).ausgegeben.map(a=>a.titel),['Arbeitsstand 01']);
  // Erst «Tragwerk», dann steht das Büro fest: dieselben Leute, im Reiter wie beim Assistenten.
  const tw={name:'Tragwerk',rolle:'fachplaner',disziplin:'TWP'},neu={...tw,name:'Ingenieure Muster'},erst={...ERSTE,empfaenger:[tw]};assert.deepEqual(ausgabenStand([{...zwei,empfaenger:[{name:'Familie Beispiel'}]},erst]).haben_aeltere_plaene.map(x=>x.name),['Tragwerk']);assert.deepEqual(ausgabenStand([{...zwei,inhalt:{plaene:[...zwei.inhalt.plaene,...ERSTE.inhalt.plaene.slice(1)]},empfaenger:[neu]},erst]).haben_aeltere_plaene||[],[],'das Büro hat jetzt den neuen Stand');
  // Fehlt die Tabelle oder das Recht, fehlt nur dieser Teil.
  const leer={from:()=>{const q=new Proxy({},{get:(_,k)=>k==='then'?(ok=>ok({data:null,error:{message:'fehlt'}})):()=>q});return q}};assert.equal((await projektStand(leer,'p')).austausch,undefined);
});
void PN;
