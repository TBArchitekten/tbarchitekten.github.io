// Vergabe im Projekt → Kostenvergleich und Entscheidungsliste (19.12.2026, vergabe-bruecken.js). Der Kostenvergleich
// rechnet aus dem Preisspiegel dieselben Summen je Bieter; ein zweites Übernehmen behält, was das Büro dort ergänzt hat.
// Der Vorschlag für die Entscheidungsliste ist nie eine Entscheidung und rechnet in der Liste die Mehrkosten richtig.
// Ohne Netz; erfundene Bieter und Preise.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const L=require('../lv-kern.js'),P=require('../preisspiegel-kern.js'),K=require('../kostenvergleich-kern.js'),R=require('../kosten-rechnen.js');
const B=require('../vergabe-bruecken.js'),D=require('../vergabe-dokumente.js'),PD=require('../projektdokumente-kern.js');
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const MUSTER=JSON.parse(read('app/data/lv-muster-v0.1.json'));
const INDEX=JSON.parse(read('app/data/lv-muster-angebote/index.json'));
const lv05=()=>JSON.parse(JSON.stringify(MUSTER.lvs.find(x=>x.ve==='05')));
const angebote05=()=>INDEX.angebote.filter(a=>a.ve==='05').map(a=>({datei:a.datei,gaeb:L.gaebLesen(read('app/data/lv-muster-angebote/'+a.datei)),warnungen:[]}));
const PLAN05=MUSTER.vergabeplan.find(e=>e.ve==='05');
const fall=(lv,ps,an,vorschlagDatei,begruendung='')=>({vorschlagDatei,begruendung,termine:D.termine(PLAN05)});

test('Kostenvergleich aus dem Preisspiegel: je Titel eine Teilleistung, Bedarf getrennt, dieselben Summen je Bieter', ()=>{
  const lv=lv05(),an=angebote05(),ps=P.preisspiegel(lv,an.map(a=>a.gaeb));
  const {state,hinweise,neu}=B.kostenvergleich({lv,ps,angebote:an,vergabe:fall(lv,ps,an,'VE05_Muster-Bieter-C.x84','Preise aufgeklärt.'),heute:'2027-09-01'});
  assert.equal(neu,true);
  assert.deepEqual(hinweise,['«Muster-Bieter D» ist im Preisspiegel unvollständig (1 ohne Preis, nur bei Bedarfspositionen) und hat dort keinen Rang; der Kostenvergleich wertet nur die vergleichbaren Leistungen.']);
  assert.equal(state.schema,'tba.office.kostenvergleich.v1');
  assert.equal(state.titel,'VE 05 · Fenster und Außentüren');
  assert.equal(state.stand,'2027-09-01');
  assert.deepEqual(state.bieter.map(b=>[b.name,b.brutto,b.art]),[['Muster-Bieter A',false,'angebot'],['Muster-Bieter B',false,'angebot'],
    ['Muster-Bieter C',false,'angebot'],['Muster-Bieter D',false,'angebot']]);
  assert.ok(state.bieter.every(b=>/^\d{4}-\d{2}-\d{2}$/.test(b.angebot)),'Datum des Angebots');
  assert.equal(state.bieter.find(b=>b.name==='Muster-Bieter B').nachlass,'2');
  assert.match(state.bieter.find(b=>b.name==='Muster-Bieter D').notiz,/unvollständig/);
  assert.deepEqual(state.zeilen.map(z=>[z.id,z.gruppe]),[['lv01','vergleichbar'],['lv02','vergleichbar'],['lv03','vergleichbar'],['lv04','vergleichbar'],
    ['lv05','vergleichbar'],['lv06b','weitere'],['lv07b','weitere']]);
  assert.equal(state.zeilen[0].titel,'01 Allgemeine Leistungen');
  assert.equal(state.zeilen[0].notiz,'KG 334, 391 · aus dem LV der Vergabe VE 05');
  assert.deepEqual(state.zeilen[0].kobe,{positionen:[],kgs:[],betrag:'',notiz:''},'verknüpft wird im Kostenvergleich');
  assert.equal(state.vergabe.bieter,state.bieter.find(b=>b.name==='Muster-Bieter C').id);
  assert.equal(state.vergabe.text,'Preise aufgeklärt.');
  // Der Kostenvergleich rechnet je Bieter dieselben Summen wie der Preisspiegel (vergleichbar = geprüft, weitere = Bedarf).
  const r=K.rechne(state,{R});
  ps.bieter.forEach((b,j)=>{
    const s=r.bieter[state.bieter[j].id];
    assert.ok(s,'Summen für '+b.name);
    if(!b.vollstaendig)return;
    assert.equal(s.vergleichbar.netto,b.geprueftCent,b.name+': vergleichbar');
    assert.equal(s.weitere.netto,b.bedarfCent,b.name+': Bedarf');
    assert.equal(s.vollstaendig,true);
  });
  // Rang im Kostenvergleich wie im Preisspiegel: C, A, B. D fehlt nur der Preis einer Bedarfsposition: im Kostenvergleich
  // (nur vergleichbare Leistungen) Rang 4, im Preisspiegel ohne Rang; das sagt der Hinweis oben.
  const rang=Object.fromEntries(state.bieter.map(b=>[b.name,r.rang[b.id].netto]));
  assert.deepEqual(rang,{'Muster-Bieter A':2,'Muster-Bieter B':3,'Muster-Bieter C':1,'Muster-Bieter D':4});
  // D: wo Preise fehlen, bleibt der Betrag leer («nachfragen» mit Teilsumme und OZ); nie 0 € für «nicht angeboten».
  const d=state.bieter.find(b=>b.name==='Muster-Bieter D').id,jD=ps.bieter.findIndex(b=>b.name==='Muster-Bieter D');
  const nachfragen=state.zeilen.filter(z=>z.werte[d].status==='nachfragen');
  assert.deepEqual(nachfragen.map(z=>z.id),['lv06b']);
  assert.equal(nachfragen[0].werte[d].betrag,'');
  assert.match(nachfragen[0].werte[d].umfang,/^Teilsumme \d[\d.]*,\d{2} € netto; ohne Preis: 06\.0020/);
  assert.equal(r.bieter[d].vergleichbar.netto,ps.bieter[jD].geprueftCent,'vergleichbar vollständig');
  // Prüfhinweise des Preisspiegels stehen kurz im Umfang der Zelle (D: Menge in 05.0030).
  assert.match(state.zeilen.find(z=>z.id==='lv05').werte[d].umfang,/^Prüfhinweise: 05\.0030 \(Menge\)/);
  // Fehlt ein Preis in einer vergleichbaren Leistung, ist das Angebot auch im Kostenvergleich unvollständig.
  const lvx=lv05(),anx=angebote05();
  const gx=anx.find(a=>/Bieter-A/.test(a.datei)).gaeb;
  const px=gx.lv.bereiche[1].positionen[0];delete px.ep;delete px.gp;
  const psx=P.preisspiegel(lvx,anx.map(a=>a.gaeb));
  const sx=B.kostenvergleich({lv:lvx,ps:psx,angebote:anx,heute:'2027-09-01'});
  const ax=sx.state.bieter.find(b=>b.name==='Muster-Bieter A').id;
  assert.equal(sx.state.zeilen.find(z=>z.id==='lv02').werte[ax].status,'nachfragen');
  assert.equal(K.rechne(sx.state,{R}).bieter[ax].vollstaendig,false);
  assert.equal(K.rechne(sx.state,{R}).rang[ax].netto,null);
  assert.ok(!sx.hinweise.some(h=>h.includes('Muster-Bieter A')),'kein Hinweis, wenn beide übereinstimmen');
  for(const z of state.zeilen)for(const w of Object.values(z.werte))if(w.status==='nicht_angeboten')assert.equal(w.betrag,'');
});

test('zweites Übernehmen: Verknüpfungen, Notizen, eigene Bieter und Zeilen bleiben; Fehlendes wird genannt', ()=>{
  const lv=lv05(),an=angebote05();
  const erst=B.kostenvergleich({lv,ps:P.preisspiegel(lv,an.map(a=>a.gaeb)),angebote:an,vergabe:null,heute:'2027-09-01'}).state;
  // Im Kostenvergleich ergänzt: Verknüpfung, Notiz, Gruppe, ein eigener Bieter (brutto) mit Wert, eine eigene Zeile.
  const z2=erst.zeilen.find(z=>z.id==='lv02');z2.kobe.kgs=['334'];z2.notiz='Fenster, Holz-Alu';
  erst.zeilen.find(z=>z.id==='lv07b').gruppe='vergleichbar';
  const eigen=K.bieterHinzu(erst,{name:'Richtpreis Schreiner',brutto:true});
  z2.werte[eigen]={betrag:'50000',umfang:'Richtpreis',status:''};
  K.zeileHinzu(erst,{titel:'Sonnenschutz (eigene Zeile)'});
  erst.vergabe.text='Text des Büros';
  // Jetzt ohne Bieter D und mit geändertem Titel 04 im LV.
  const lv2=lv05();lv2.bereiche[3].titel='Außentüren und Haustür';
  const an2=an.filter(a=>!/Bieter-D/.test(a.datei));
  const ps2=P.preisspiegel(lv2,an2.map(a=>a.gaeb));
  const {state,hinweise,neu}=B.kostenvergleich({lv:lv2,ps:ps2,angebote:an2,vergabe:{vorschlagDatei:an2[0].datei,begruendung:'neu'},vorhanden:JSON.parse(JSON.stringify(erst)),heute:'2027-09-10'});
  assert.equal(neu,false);
  assert.equal(state.titel,erst.titel);
  assert.equal(state.stand,'2027-09-10');
  const z=state.zeilen.find(x=>x.id==='lv02');
  assert.deepEqual(z.kobe.kgs,['334']);
  assert.equal(z.notiz,'Fenster, Holz-Alu');
  assert.equal(state.zeilen.find(x=>x.id==='lv07b').gruppe,'vergleichbar','Gruppe des Büros bleibt');
  assert.equal(state.zeilen.find(x=>x.id==='lv04').titel,'04 Außentüren und Haustür');
  assert.ok(state.zeilen.some(x=>x.titel==='Sonnenschutz (eigene Zeile)'));
  const sch=state.bieter.find(b=>b.name==='Richtpreis Schreiner');
  assert.equal(sch.brutto,true);
  assert.equal(z.werte[sch.id].betrag,'50000');
  assert.equal(state.bieter.filter(b=>/^Muster-Bieter/.test(b.name)).length,4,'D bleibt stehen');
  assert.deepEqual(hinweise,['«Muster-Bieter D» steht noch im Kostenvergleich, ist aber nicht mehr im Preisspiegel.']);
  assert.equal(state.vergabe.text,'Text des Büros','der Text des Büros bleibt');
  // Dieselben Bieter wie vorher (am Namen erkannt), keine doppelten.
  assert.deepEqual(state.bieter.map(b=>b.id).slice(0,4),erst.bieter.map(b=>b.id).slice(0,4));
  assert.equal(new Set(state.bieter.map(b=>b.id)).size,state.bieter.length);
  // Ein Titel weniger im LV: die alte Zeile bleibt und wird genannt.
  const lv3=lv05();lv3.bereiche.splice(6,1);
  const r3=B.kostenvergleich({lv:lv3,ps:P.preisspiegel(lv3,an2.map(a=>a.gaeb)),angebote:an2,vorhanden:state,heute:'2027-09-11'});
  assert.ok(r3.hinweise.includes('Teilleistung «07 Stundenlohnarbeiten» steht noch im Kostenvergleich, aber nicht mehr im LV.'));
  assert.ok(r3.state.zeilen.some(x=>x.id==='lv07b'));
});

test('Grenzen: höchstens acht Bieter im Kostenvergleich; ohne Angebote oder Positionen nichts', ()=>{
  const lv=lv05(),an=angebote05(),ps=P.preisspiegel(lv,an.map(a=>a.gaeb));
  const voll=K.leer({titel:'Voll',heute:'2027-09-01'});
  for(let i=0;i<7;i++)K.bieterHinzu(voll,{name:'Eigener '+i});
  const {state,hinweise}=B.kostenvergleich({lv,ps,angebote:an,vorhanden:voll,heute:'2027-09-01'});
  assert.equal(state.bieter.length,8);
  assert.equal(hinweise.length,3);
  assert.match(hinweise[0],/nicht übernommen: der Kostenvergleich hat schon 8 Bieter/);
  assert.throws(()=>B.kostenvergleich({lv,ps:P.preisspiegel(lv,[]),angebote:[]}),/Noch keine Angebote/);
  const leer=L.leer({titel:'Leer',ve:'99'});
  assert.throws(()=>B.kostenvergleich({lv:leer,ps:{...P.preisspiegel(leer,[]),bieter:[{name:'X'}]},angebote:[{}]}),/keine Positionen/);
});

test('Entscheidungsliste: eine Zeile «vorbereitet», je vollständigem Angebot eine Option, Empfehlung, Mehrkosten in der Liste', ()=>{
  const lv=lv05(),an=angebote05(),ps=P.preisspiegel(lv,an.map(a=>a.gaeb));
  const jC=an.findIndex(a=>/Bieter-C/.test(a.datei)),jA=an.findIndex(a=>/Bieter-A/.test(a.datei)),jD=an.findIndex(a=>/Bieter-D/.test(a.datei));
  // C (Rang 1) hat Prüfhinweise: ohne Begründung kein Vorschlag, wie beim Vergabevorschlag.
  assert.equal(D.braucheBegruendung(ps,jC),true);
  assert.throws(()=>B.entscheidung({lv,ps,angebote:an,vergabe:fall(lv,ps,an,an[jC].datei),begruendungNoetig:true,heute:'2027-09-09'}),/Begründung/);
  const e=B.entscheidung({lv,ps,angebote:an,vergabe:fall(lv,ps,an,an[jC].datei,'Preise im Bietergespräch aufgeklärt.'),vergabeId:'7b0c7c0e-1111-4111-8111-111111111111',
    begruendungNoetig:true,heute:'2027-09-09'});
  const d=e.daten;
  assert.equal(d.status,'vorbereitet');
  for(const k of ['entschieden_am','entscheidung','entscheider','bestaetigt_am'])assert.equal(k in d,false,'nie eine Entscheidung: '+k);
  assert.equal(d.herkunft,'Vergabe VE 05');
  assert.deepEqual(d.herkunft_ref,{art:'vergabe',vergabe_id:'7b0c7c0e-1111-4111-8111-111111111111',ve:'05'});
  assert.equal(d.thema,'Vergabe VE 05 Fenster und Außentüren');
  assert.equal(d.frage,'Wer erhält den Auftrag für «Fenster und Außentüren» (VE 05)?');
  // Rang nach der Wertung, Betrag = Summe des Auftrags: B mit 2 % Nachlass laut GAEB-Datei (20.12.2026).
  assert.deepEqual(d.optionen.map(o=>[o.id,o.text,o.betrag]),[['A','Auftrag an Muster-Bieter C (Rang 1)','200.444,60'],
    ['B','Auftrag an Muster-Bieter A (Rang 2)','231.022,40'],['C','Auftrag an Muster-Bieter B (Rang 3)','242.205,43']],'D ist unvollständig: keine Option');
  assert.equal(d.optionen[2].kosten,'Geprüfte Summe 247.148,40 € netto, abzüglich 2 % Nachlass: 242.205,43 € netto, 288.224,46 € brutto');
  assert.match(d.optionen[0].kosten,/^Geprüfte Summe 200\.444,60 € netto, 238\.529,07 € brutto$/);
  assert.equal(d.empfehlung,'A');
  assert.equal(d.begruendung,'Preise im Bietergespräch aufgeklärt.');
  assert.equal(d.bis,PLAN05.vergabeentscheidung);
  assert.match(d.festliegt,/^Auftragnehmer und Auftragssumme der VE 05; Ausführung vom \d{2}\.\d{2}\.\d{4} bis \d{2}\.\d{2}\.\d{4}$/);
  assert.equal(d.kostenbezug,'Angebotsstand 09.09.2027, KG 334, 391');
  assert.equal(e.fundstelle,'Vergabe VE 05 «Fenster und Außentüren» · Vergabevorschlag vom 09.09.2027');
  // Wie eine Zeile der Liste: nur Felder der Entscheidungsliste, die Prüfung der Liste hat nichts einzuwenden.
  const zeile={...PD.leereZeile('entscheidungsliste'),...d,fundstelle:e.fundstelle};
  assert.deepEqual(Object.keys(zeile).filter(k=>!PD.FELDER.entscheidungsliste.includes(k)),[]);
  assert.equal(PD.pruefe('entscheidungsliste',zeile)||'',''); 
  // In der Liste: die Beträge der Optionen werden gelesen, Mehrkosten gegenüber der Empfehlung stimmen.
  assert.deepEqual(d.optionen.map(o=>PD.betragVon(o).cent),[ps.bieter[jC].geprueftCent,ps.bieter[jA].geprueftCent,
    D.auftragssumme(ps,an.findIndex(a=>/Bieter-B/.test(a.datei))).nettoCent]);
  const m=PD.mehrkosten(d);
  assert.equal(m.find(x=>x.id==='B').netto,ps.bieter[jA].geprueftCent-ps.bieter[jC].geprueftCent);
  // Vorschlag A (Rang 2): Empfehlung B; Begründung nötig.
  const e2=B.entscheidung({lv,ps,angebote:an,vergabe:fall(lv,ps,an,an[jA].datei,'Erfahrung mit dem Fabrikat.'),begruendungNoetig:D.braucheBegruendung(ps,jA),heute:'2027-09-09'});
  assert.equal(e2.daten.empfehlung,'B');
  // Ein unvollständiges Angebot und kein Vorschlag: nichts.
  assert.throws(()=>B.entscheidung({lv,ps,angebote:an,vergabe:fall(lv,ps,an,an[jD].datei,'x')}),/unvollständiges Angebot/);
  assert.throws(()=>B.entscheidung({lv,ps,angebote:an,vergabe:fall(lv,ps,an,'')}),/Vorschlag wählen/);
  // Die Liste vergleicht Fragen ohne Groß/klein und doppelte Leerzeichen.
  assert.equal(B.gleicheFrage(d.frage,'  wer erhält den  Auftrag für «Fenster und Außentüren» (VE 05)? '),true);
  assert.equal(B.gleicheFrage('',''),false);
});

// Lücke 4 der Systemkarte (20.12.2026): die Kostenvorgaben des LV aus der Kostenberechnung des Projekts.
const kbStand=positionen=>({schema:R.SCHEMA,ustProzent:'19',kostenstand:'2026-Q4',indizes:[],regionalfaktor:{wert:''},zuschlag:{wert:''},
  katalog:[{kg:'330',titel:'Außenwände'},{kg:'334',titel:'Außenfenster und -türen'},{kg:'335',titel:'Außenwandbekleidungen außen'},{kg:'391',titel:'Baustelleneinrichtung'}],
  positionen,elemente:[],gruppen:{}});
const pos=(id,kg,gewerk,menge,ep)=>({id,kg,gewerk,titel:id,modus:'menge',menge,einheit:'St',mengenquelle:{art:'manuell'},kennwert:{art:'angebot',wert:ep}});

test('Kostenvorgaben aus der Kostenberechnung: genaueste Kostengruppe, nur die Gewerke des LV, Positionen ohne Wert genannt',()=>{
  const kb=kbStand([pos('f1','334','FE','10','1000'),pos('f2','334','FE','2',''),pos('r1','334','SO','10','300'),pos('p1','335','PU','100','50'),
    pos('e1','391','FE','1','2500')]);
  const lv=lv05();
  const r=B.kostenvorgaben({lv,kb,R});
  assert.deepEqual(r.gewerke,['FE']);
  assert.equal(r.hinweis,'');
  assert.deepEqual(r.zeilen.map(z=>[z.kg,z.titel,z.positionen,z.ohneWert,String(z.cent),z.neu,z.alt,z.gewerke]),[
    ['334','Außenfenster und -türen',2,1,'1000000','10000','260000',['FE']],
    ['391','Baustelleneinrichtung',1,0,'250000','2500','4000',['FE']]]);
  // Ohne Gewerke im LV: die ganze Kostengruppe; mit 330 und 334 zählt eine Position in 334 nur dort.
  const breit={...lv05(),gewerke:[],kostenvorgaben:{'330':'1'}};
  const z=new Map(B.kostenvorgaben({lv:breit,kb,R}).zeilen.map(x=>[x.kg,x]));
  assert.equal(String(z.get('334').cent),'1300000');
  assert.equal(String(z.get('330').cent),'500000','nur 335 (Putz) fällt unter 330, nicht 334');
  assert.equal(z.get('330').alt,'1');
  // Eine Kostengruppe ohne Wert in der Kostenberechnung: kein Vorschlag, nie 0 €.
  const leer=B.kostenvorgaben({lv:{gewerke:[],kostenvorgaben:{},bereiche:[{id:'b',positionen:[{id:'x',kg:'338',menge:'1',einheit:'St',art:'normal'}],bereiche:[]}]},kb,R});
  assert.deepEqual(leer.zeilen.map(x=>[x.kg,x.positionen,x.neu]),[['338',0,null]]);
  // Ohne Kostengruppen im LV: ein Hinweis statt Zeilen.
  assert.match(B.kostenvorgaben({lv:{bereiche:[]},kb,R}).hinweis,/noch keine Kostengruppe/);
  assert.throws(()=>B.kostenvorgaben({lv,kb}),/kosten-rechnen/);
  assert.throws(()=>B.kostenvorgaben({lv,kb:{},R}),/nicht lesbar/);
  // Ändert nichts am LV.
  assert.deepEqual(lv.kostenvorgaben,lv05().kostenvorgaben);
});

test('Herkunft der Kostenvorgaben bleibt im gespeicherten LV; Unlesbares fällt weg',()=>{
  const V=require('../vergabe-stand.js');
  const q={kosten:'AAAAAAAA-AAAA-4AAA-8AAA-AAAAAAAAAAAA',phase:'LPH3',stand:'2026-12-01',am:'2026-12-21',gewerke:['FE'],fremd:'x'};
  const st=V.normalisiere({lv:{...lv05(),kostenvorgabenQuelle:q}});
  assert.deepEqual(st.lv.kostenvorgabenQuelle,{kosten:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',phase:'LPH3',stand:'2026-12-01',am:'2026-12-21',gewerke:['FE']});
  assert.equal(V.normalisiere({lv:{...lv05(),kostenvorgabenQuelle:{kosten:'kein-uuid'}}}).lv.kostenvorgabenQuelle,undefined);
  assert.equal(V.normalisiere({lv:lv05()}).lv.kostenvorgabenQuelle,undefined);
});

test('Positionen übernehmen: aus der Kostenberechnung mit Menge und Preis, aus einem anderen LV nur die Texte',()=>{
  const V=require('../vergabe-stand.js'),lv=lv05(),pos=(id,kg,gewerk,titel,rest={})=>({id,kg,gewerk,titel,modus:'menge',menge:'12.5',einheit:'Stk',mengenquelle:{art:'manuell'},kennwert:{art:'angebot',wert:'1100'},notiz:'nur fürs Büro',...rest});
  const kb={schema:R.SCHEMA,ustProzent:'19',kostenstand:'2026-Q4',indizes:[],regionalfaktor:{wert:''},zuschlag:{wert:''},katalog:[{kg:'334',titel:'Außenwandöffnungen'},{kg:'350',titel:'Decken'}],elemente:[],gruppen:{},positionen:[
    pos('a','334','FE','Oberlicht'),pos('b','334','FE','Öffnerantrieb',{modus:'betrag',betrag:'4200',menge:null,einheit:null}),pos('c','334','SO','Raffstore'),pos('d','350','EST','Estrich',{einheit:'qm'}),pos('e','334','FE',lv.bereiche[1].positionen[0].kurztext),pos('f','334','FE','Entfällt',{status:'entfaellt'}),pos('g','334','FE','Ohne Preis',{kennwert:{art:'angebot',wert:''}})]};
  const z=B.positionenAusKb({lv,kb,R}),je=id=>z.find(x=>x.id===id);
  assert.deepEqual(z.map(x=>[x.id,x.passt,x.schon]),[['a',true,false],['b',true,false],['c',false,false],['e',false,true],['g',true,false],['d',false,false]],'vorgewählt sind die Gewerke des LV; was schon da ist, nicht noch einmal');
  assert.deepEqual([je('a').menge,je('a').einheit,je('a').ep,je('a').gruppe,je('a').langtext],['12.5','St','1100','Außenwandöffnungen','']);assert.deepEqual([je('b').menge,je('b').einheit,je('b').ep,je('b').art],['1','psch','4200','pauschal']);assert.deepEqual([je('d').einheit,je('g').ep],['m²','']);
  assert.doesNotMatch(JSON.stringify(z),/fürs Büro/,'Notizen bleiben im Büro');assert.ok(B.positionenAusKb({lv:{...lv,gewerke:[]},kb,R}).find(x=>x.id==='c').passt,'ohne Gewerke zählen die Kostengruppen');
  // In einen Titel, mit Herkunft; die Kostenkontrolle rechnet sofort damit.
  const ziel=lv.bereiche[1],n=ziel.positionen.length,neu=V.positionenDazu(lv,[je('a'),je('b')],{bereich:ziel.id,herkunft:{art:'kostenberechnung',text:'Kostenberechnung LPH 3, Stand 01.12.2026'}});
  assert.equal(ziel.positionen.length,n+2);assert.deepEqual([neu[0].kg,neu[0].ep,neu[1].art,neu[0].herkunft.art],['334','1100','pauschal','kostenberechnung']);assert.deepEqual(L.pruefen(lv).filter(x=>x.schwere==='fehler'),[]);assert.equal(V.normalisiere({lv}).lv.bereiche[1].positionen.at(-2).herkunft.text,'Kostenberechnung LPH 3, Stand 01.12.2026');
  // Aus einem anderen LV: Texte und Titel, ohne Menge und Preis jenes Projekts.
  const leer=V.leer({titel:'Neu'}).lv,quelle=lv05(),a=B.positionenAusLv({lv:leer,quelle});assert.equal(a.length,22);assert.ok(a.every(x=>!x.ep&&!x.passt&&(x.art==='pauschal'?x.menge==='1':x.menge==='')));assert.ok(a.some(x=>x.langtext.length>40));
  const dazu=V.positionenDazu(leer,a.slice(0,6));assert.deepEqual(leer.bereiche.map(b=>[b.titel,b.oz,b.positionen.length]),[[quelle.bereiche[0].titel,'01',4],[quelle.bereiche[1].titel,'02',2]]);assert.equal(dazu.length,6);
  assert.deepEqual([...new Set(L.pruefen(leer).filter(x=>x.schwere==='fehler').map(x=>x.art))],['menge'],'fehlende Mengen nennt die Prüfung');assert.throws(()=>V.positionenDazu(leer,Array(3000).fill(a[0])),/höchstens 3000/);
});
