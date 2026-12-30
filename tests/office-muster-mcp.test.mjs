// Muster-Zugang (02.12.2026, Gari): ein Connector nur zum Lesen dessen, was das Büro als Muster nutzt, für einen
// Assistenten außerhalb des Office (Dot in ChatGPT). Diese Tests füttern ihn mit erfundenen Zeilen, in denen alles steht,
// was nie hinaus darf (Projekte, Personen, Angebote, Kontakte, Notizen), und prüfen, dass davon nichts herauskommt.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createMusterTools,ToolError,SPALTEN,DOKUMENT_ARTEN,OEFFENTLICHE_SEITEN,istListenpreis,projektSchwaerzer,vorschlagFuerDb} from '../supabase/functions/office-muster-mcp/office-muster.mjs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const BIBLIOTHEK=require('../supabase/functions/office-muster-mcp/muster-planner-lph3.json');
const LPH5=require('../supabase/functions/office-muster-mcp/muster-planner-lph5.json'),LPH67=require('../supabase/functions/office-muster-mcp/muster-planner-lph67.json');
const PROJEKTSTART={listen:require('../supabase/functions/office-muster-mcp/projektdokumente-vorlagen.js'),texte:require('../supabase/functions/office-muster-mcp/projektdokumente-texte.js')};
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

const ID=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const P=ID(900),PERSON=ID(901);
// Alles, was in einer Antwort nie auftauchen darf.
const GEHEIM=['2490','2491','Geheimhaus','Testweg','PERSON-GEHEIM','ANGEBOT-GEHEIM','PROJEKT-GEHEIM','Projekt Geheimhaus','KOMMENTAR-GEHEIM','Frau Kontakt','kontakt@firma.invalid',
  '+49 000 000','Musterweg 1','NOTIZ-GEHEIM','VERWENDUNG-GEHEIM','KONTAKTPROTOKOLL-GEHEIM','geheim/pfad','Angebot Geheimhaus.pdf','Preisliste intern.pdf',PERSON,P];

const DB={
  // Nur zum Schwärzen gelesen: Nummern und Namen der Projekte gehen nie hinaus.
  office_projects:[{id:P,number:'2490',name:'Geheimhaus',status:'aktiv'},{id:ID(902),number:'2491',name:'Schwarz Testweg',status:'archiviert'}],
  office_hersteller:[
    {id:ID(1),firma:'Steinwerk Beispiel',typ:'hersteller',kategorien:['bodenbelag','wandbelag'],produkte:'Naturstein, Platten',website:'https://steinwerk.example',
      adresse:'Musterweg 1',telefon:'+49 000 000',email:'kontakt@firma.invalid',ansprechpartner:'Frau Kontakt',notiz:'NOTIZ-GEHEIM',archiviert:false,created_by:PERSON,updated_at:'2026-11-20T10:00:00Z'},
    {id:ID(2),firma:'Leuchten Beispiel',typ:'systemhersteller',kategorien:['licht'],produkte:'Strahler, Stromschienen',website:'https://licht.example',archiviert:false,updated_at:'2026-11-21T10:00:00Z'},
    {id:ID(3),firma:'Alte Firma',typ:'hersteller',kategorien:['decke'],archiviert:true}
  ],
  office_hersteller_kontakte:[{id:ID(50),hersteller_id:ID(1),projekt_id:P,person_id:PERSON,art:'angebot',notiz:'KONTAKTPROTOKOLL-GEHEIM'}],
  office_produkte:[
    {id:ID(10),typ:'produkt',kategorie:'bodenbelag',name:'Kalkstein, geschliffen',hersteller:'Steinwerk',hersteller_id:ID(1),serie:'Jura',familie:'Kalkstein',
      beschreibung:'Bodenplatte aus Kalkstein. Der Ansatz von 2490 enthält den ganzen Aufbau, in Geheimhaus nur das Deck. Farbe schwarz wie bei Schwarz Testweg.',merkmale:[{feld:'Format',wert:'60 × 60 cm',seite:2},{feld:'Rutschhemmung',wert:'R10',seite:3},{feld:'',wert:'leer'}],
      fehlend:['Abriebklasse'],farbe:'#d9d3c5',quelle_url:'https://steinwerk.example/jura',bestand:false,status:'geprueft',geprueft_von:PERSON,geprueft_am:'2026-11-22T09:00:00Z',
      archiviert:false,created_by:PERSON,updated_at:'2026-11-22T09:00:00Z'},
    {id:ID(11),typ:'produkt',kategorie:'licht',name:'Strahler 3000 K',hersteller:null,hersteller_id:ID(2),beschreibung:'Stromschienenstrahler',merkmale:[],fehlend:[],
      status:'entwurf',archiviert:false,created_by:PERSON,updated_at:'2026-11-23T09:00:00Z'},
    {id:ID(12),typ:'produkt',kategorie:'decke',name:'Archiviertes Produkt',archiviert:true,created_by:PERSON}
  ],
  office_produkt_preise:[
    {id:ID(20),produkt_id:ID(10),art:'listenpreis_material',betrag:89.5,einheit:'m²',stand:'2026-10-01',quelle:'Preisliste 2026, S. 12',kg:'352',gewerk:'NAT',
      projekt_id:null,projekt_bezeichnung:null,kommentar:'KOMMENTAR-GEHEIM',created_by:PERSON},
    {id:ID(21),produkt_id:ID(10),art:'angebot_material',betrag:61.2,einheit:'m²',quelle:'ANGEBOT-GEHEIM',projekt_id:P,created_by:PERSON},
    {id:ID(22),produkt_id:ID(10),art:'abrechnung',betrag:70,einheit:'m²',quelle:'ANGEBOT-GEHEIM',projekt_id:P},
    {id:ID(23),produkt_id:ID(10),art:'listenpreis_material',betrag:95,einheit:'m²',quelle:'PROJEKT-GEHEIM',projekt_id:P},
    {id:ID(24),produkt_id:ID(10),art:'listenpreis_material',betrag:97,einheit:'m²',quelle:'PROJEKT-GEHEIM',projekt_id:null,projekt_bezeichnung:'Projekt Geheimhaus'},
    {id:ID(25),produkt_id:ID(10),art:'ansatz_kobe',betrag:120,einheit:'m²',quelle:'ANGEBOT-GEHEIM'}
  ],
  office_produkt_verwendungen:[{id:ID(30),produkt_id:ID(10),projekt_id:P,code:'BO-01',notiz:'VERWENDUNG-GEHEIM'}],
  office_produkt_dokumente:[
    {id:ID(40),produkt_id:ID(10),art:'datenblatt',name:'Datenblatt Jura.pdf',mime_type:'application/pdf',seiten:4,storage_path:'geheim/pfad/datenblatt.pdf',created_at:'2026-11-20T08:00:00Z',created_by:PERSON},
    {id:ID(41),produkt_id:ID(10),art:'angebot',name:'Angebot Geheimhaus.pdf',mime_type:'application/pdf',storage_path:'geheim/pfad/angebot.pdf'},
    {id:ID(42),produkt_id:ID(10),art:'preisliste',name:'Preisliste intern.pdf',mime_type:'application/pdf',storage_path:'geheim/pfad/preisliste.pdf'},
    {id:ID(43),produkt_id:ID(10),art:'epd',name:'EPD Jura.pdf',mime_type:'application/pdf',seiten:20,storage_path:'geheim/pfad/epd.pdf',created_at:'2026-11-21T08:00:00Z'},
    {id:ID(44),produkt_id:ID(12),art:'datenblatt',name:'Archiv.pdf',mime_type:'application/pdf',storage_path:'geheim/pfad/archiv.pdf'},
    {id:ID(45),produkt_id:ID(11),art:'zertifikat',name:'Foto.jpg',mime_type:'image/jpeg',storage_path:'geheim/pfad/foto.jpg'}
  ],
  office_terminplan_templates:[
    {phase:'LPH3',title:'Muster-Terminplan LPH 3',description:'Referenzterminplan',version:'1.7',status:'Office Standard',is_active:true,created_by:PERSON,updated_at:'2026-12-01T08:00:00Z',
      state:{project:{name:'Muster LPH 3'},groups:[{id:'g01',wbs:'1',name:'Grundlagen'}],tasks:[
        {id:'t001',name:'Planungsgrundlagen sichten',group:'g01',type:'task',durationAT:5,dependencies:[],owner:'ARC',progress:0},
        {id:'t002',name:'Freigabe',group:'g01',type:'milestone',durationAT:0,dependencies:[{rel:'EA',pred:'t001',lagDays:2},{rel:'AA',pred:'t001',lagDays:0}],owner:'Auftraggeber + ARC',note:'Hinweis'},
        {id:'t003',name:'Alt',group:'g01',type:'task',durationAT:3,pred:'t002',rel:'EA',optional:true}]}},
    {phase:'LPH5',title:'Muster-Terminplan LPH 5',version:'0.3',status:'Office Standard',is_active:true,state:{groups:[],tasks:[]}},
    {phase:'LPH2',title:'Inaktiv',version:'0.1',is_active:false,state:{}}
  ],
  // Die Muster-Kostenberechnung ist eine leere Vorlage; was ein Projekt einträgt (Positionen, Bezugsgrößen, Importe), geht nie hinaus.
  office_kosten_templates:[
    {id:ID(60),title:'Kostenberechnung LPH 3',norm:'DIN 276:2018-12',version:'1.1',status:'Entwurf',is_active:true,created_by:PERSON,updated_at:'2026-11-24T04:51:51Z',
      description:'DIN 276 bis zur 3. Ebene',
      state:{katalog:[{kg:'100',titel:'Grundstück'},{kg:'300',titel:'Bauwerk – Baukonstruktionen'},{kg:'330',titel:'Außenwände/Vertikale Baukonstruktionen, außen'},
          {kg:'331',titel:'Tragende Außenwände'},{kg:'339',titel:'Sonstiges zur KG 330',optional:true},{kg:'400',titel:'Bauwerk – Technische Anlagen'}],
        gruppen:{'100':{status:'entfaellt',notiz:'Grundstück trägt der Bauherr'}},
        vorlagen:{'300':{modus:'menge',einheit:'m²'},'331':{einheit:'m²',hinweis:'Fläche aus Archicad'},'400':{modus:'betrag'}},
        indizes:[{quartal:'2026-Q2',wert:'140.9'},{quartal:'2026-Q3',wert:'141.7'},{quartal:'kaputt',wert:'x'}],
        indexReihe:'Destatis 61261-0002',ustProzent:'19',zuschlag:{wert:'',notiz:'An eigenen Angeboten kalibrieren'},
        positionen:[{text:'PROJEKT-GEHEIM',betrag:2490}],bezug:{BGF:'2490'},importe:[{datei:'Angebot Geheimhaus.pdf'}],kostenvorgabe:'ANGEBOT-GEHEIM'}},
    {id:ID(61),title:'Alt',is_active:false,state:{}}
  ],
  // Eigene Vorabzüge (die Zeilen, die RLS der Person zeigt): «vorher», «anzeige», «titel» und «felder» tragen Wissen des
  // Büros und gehen nie hinaus, nur «eingabe» (was der Assistent selbst geschickt hat) und die Entscheidung.
  office_muster_vorschlaege:[
    {id:ID(70),user_id:PERSON,absender:'Dot',art:'produkt_aendern',produkt_id:ID(10),hersteller_id:null,titel:'Kalkstein Geheimhaus',status:'erledigt',erledigt_grund:'ueberholt',
      felder:{beschreibung:'Neu',merkmale:[{feld:'PROJEKT-GEHEIM',wert:'2490'}]},vorher:{beschreibung:'Der Ansatz von 2490 in Geheimhaus'},anzeige:{felder:[{feld:'beschreibung',alt:'NOTIZ-GEHEIM'}]},
      eingabe:{art:'produkt_aendern',produkt_id:ID(10),felder:{beschreibung:'Neu'},begruendung:'Datenblatt 2026',quellen:[{url:'https://steinwerk.example/db.pdf',seite:2}]},
      created_at:'2026-12-05T10:00:00Z',erledigt_am:'2026-12-05T11:00:00Z',ergebnis_id:null},
    {id:ID(71),user_id:PERSON,absender:'Dot',art:'hersteller_neu',titel:'Neue Firma',status:'offen',felder:{firma:'Neue Firma'},vorher:{},anzeige:{},
      eingabe:{art:'hersteller_neu',felder:{firma:'Neue Firma'},begruendung:'Web',quellen:[{url:'https://neu.example'}]},created_at:'2026-12-05T12:00:00Z'}
  ]
};

// Eine kleine Attrappe von supabase-js: wendet eq, in und is an, merkt sich jede Abfrage und gibt ganze Zeilen zurück
// (auch Spalten, die nicht genannt wurden): so prüfen die Tests die Liste der Felder, nicht nur die Abfrage.
function fakeSb(log=[]){
  const make=table=>{
    const q={table,select:null,filters:[]};log.push(q);
    const api={
      select(cols){q.select=cols;return api},
      eq(c,v){q.filters.push(r=>r[c]===v);return api},
      in(c,vs){q.filters.push(r=>vs.includes(r[c]));return api},
      is(c,v){q.filters.push(r=>(r[c]??null)===v);return api},
      order(){return api},limit(n){q.limit=n;return api},range(a,b){q.range=[a,b];return api},
      then(ok,bad){
        const data=(DB[table]||[]).filter(r=>q.filters.every(f=>f(r))).slice(...(q.range?[q.range[0],q.range[1]+1]:[0,q.limit||Infinity])).map(r=>({...r}));
        return Promise.resolve({data,error:null}).then(ok,bad);
      }
    };
    return api;
  };
  const storage={from:bucket=>({download:async path=>{log.push({storage:bucket,path});return {data:new Blob(['%PDF']),error:null}}})};
  // Vorabzüge gehen nur über die Datenbankfunktion; die Attrappe antwortet wie sie (nr, id, art bzw. nr, grund).
  const rpc=async(name,args)=>{log.push({rpc:name,args});
    if(RPC_FEHLER.wert)return {data:null,error:{message:RPC_FEHLER.wert}};
    const liste=args.p_vorschlaege||[];
    return {data:{eingereicht:liste.map((v,i)=>({nr:i+1,id:ID(80+i),art:v.art})).filter(x=>x.art!=='hersteller_aendern'),
      nicht_eingereicht:liste.map((v,i)=>({nr:i+1,grund:'Feld nicht erlaubt: telefon. Erlaubt: firma, typ, angebot, kategorien, website.',art:v.art})).filter(x=>x.art==='hersteller_aendern').map(({nr,grund})=>({nr,grund})),
      im_chat:true},error:null}};
  return {from:make,storage,rpc};
}
const RPC_FEHLER={wert:null};
const extractText=async()=>({text:'A'.repeat(25000)+'ENDE Geheimhaus, Länge 2490 mm'});
const werkzeuge=(log=[])=>createMusterTools({sb:fakeSb(log),extractText,bibliothek:BIBLIOTHEK,bibliotheken:{LPH5,LPH6:LPH67},projektstart:PROJEKTSTART});
const ERLAUBT=new Set(['office_produkte','office_produkt_preise','office_produkt_dokumente','office_hersteller','office_terminplan_templates','office_kosten_templates','office_projects','office_muster_vorschlaege']);
function sauber(wert,wo){
  const s=JSON.stringify(wert);
  for(const g of GEHEIM)assert.ok(!s.includes(g),`${wo}: «${g}» darf nie hinaus`);
  for(const k of ['storage_path','created_by','geprueft_von','projekt_id','projekt_bezeichnung','kommentar','ansprechpartner','telefon','email','adresse','notiz','"menge"'])
    assert.ok(!s.includes(k),`${wo}: Feld ${k} darf nie hinaus`);
}

test('Abfragen nennen ihre Spalten: keine Personen, Kontakte, Notizen; Projekte nur zum Schwärzen; sieben Tabellen',async()=>{
  for(const [name,cols] of Object.entries(SPALTEN)){
    assert.doesNotMatch(cols,/\*|created_by|geprueft_von|ansprechpartner|telefon|email|adresse|notiz|kommentar|menge|raeume|person/,name);
  }
  assert.match(SPALTEN.preise,/projekt_id,projekt_bezeichnung$/,'nur, um solche Zeilen zu verwerfen');
  assert.equal(SPALTEN.projekte,'number,name','nur, um Projekte in Freitexten zu schwärzen');
  const log=[],t=werkzeuge(log);
  await t.overview();await t.searchProducts({query:'kalkstein'});await t.readProduct({produkt_id:ID(10)});
  await t.readDocument({dokument_id:ID(40)});await t.searchManufacturers({});await t.readManufacturer({hersteller_id:ID(1)});
  await t.scheduleTemplates({phase:'LPH3'});await t.costTemplate({});await t.myProposals({});
  for(const q of log.filter(q=>q.table)){
    assert.ok(ERLAUBT.has(q.table),'nie '+q.table);
    assert.ok(q.select&&!q.select.includes('*'),q.table+' nennt seine Spalten');
  }
  assert.deepEqual(log.filter(q=>q.storage).map(q=>q.storage),['office-produkte']);
});

test('Übersicht: Zahlen je Kategorie, aktive Muster-Terminpläne, öffentliche Seiten, was nie dabei ist',async()=>{
  const o=await werkzeuge().overview();
  sauber(o,'overview');
  assert.deepEqual(o.produktbibliothek,{produkte:2,geprueft:1,je_kategorie:{'Bodenbeläge':1,'Licht':1}});
  assert.equal(o.herstellerkatalog.firmen,2);
  assert.deepEqual(o.muster_terminplaene.map(t=>[t.phase,t.version,t.vorgaenge]),[['LPH3','1.7',3],['LPH5','0.3',0]]);
  assert.deepEqual(o.oeffentliche_seiten,OEFFENTLICHE_SEITEN);
  assert.match(o.inhalt,/Nie dabei: Projekte .*Kontaktprotokoll\./);
  assert.deepEqual(o.muster_kostenberechnung,{titel:'Kostenberechnung LPH 3',norm:'DIN 276:2018-12',version:'1.1',status:'Entwurf',stand:'2026-11-24',werkzeug:'cost_template'});
  assert.equal(o.aufgabenbibliothek.werkzeug,'task_library');
  assert.equal(o.aufgabenbibliothek.aufgaben,BIBLIOTHEK.buckets.reduce((n,b)=>n+b.tasks.length,0));
  assert.deepEqual(o.projektstart,{listen:Object.keys(PROJEKTSTART.listen).length,texte:2,werkzeug:'project_start_templates'});
});

test('Produkte suchen: Wörter, Kategorie, Hersteller; archivierte nie; kurz mit Listenpreis und Dokumentarten',async()=>{
  const t=werkzeuge();
  const alle=await t.searchProducts({});
  sauber(alle,'search_products');
  assert.deepEqual(alle.produkte.map(p=>p.name),['Kalkstein, geschliffen','Strahler 3000 K']);
  const k=alle.produkte[0];
  assert.deepEqual(k.listenpreis,{betrag:89.5,einheit:'m²',stand:'2026-10-01',quelle:'Preisliste 2026, S. 12',kg:'352',gewerk:'NAT'});
  assert.deepEqual(k.dokumente,['Datenblatt','EPD']);
  assert.equal(k.fehlende_angaben,1);
  assert.equal(k.hersteller,'Steinwerk Beispiel','der Name aus dem Herstellerkatalog');
  assert.deepEqual((await t.searchProducts({kategorie:'Licht'})).produkte.map(p=>p.name),['Strahler 3000 K']);
  assert.deepEqual((await t.searchProducts({query:'rutschhemmung R10'})).produkte.map(p=>p.name),['Kalkstein, geschliffen'],'auch in den Merkmalen');
  assert.deepEqual((await t.searchProducts({hersteller:'leuchten'})).produkte.map(p=>p.name),['Strahler 3000 K']);
  assert.equal((await t.searchProducts({query:'archiviertes'})).gesamt,0);
  await assert.rejects(()=>t.searchProducts({kategorie:'Möbel'}),e=>e instanceof ToolError&&/Unbekannte Kategorie/.test(e.message));
});

test('Produkt lesen: Merkmale mit Seite, fehlende Angaben, nur Listenpreise ohne Projekt, nur lesbare Dokumentarten',async()=>{
  const t=werkzeuge();
  const p=await t.readProduct({produkt_id:ID(10)});
  sauber(p,'read_product');
  assert.deepEqual(p.merkmale,[{feld:'Format',wert:'60 × 60 cm',seite:2},{feld:'Rutschhemmung',wert:'R10',seite:3}]);
  assert.deepEqual(p.fehlende_angaben,['Abriebklasse']);
  assert.equal(p.beschreibung,'Bodenplatte aus Kalkstein. Der Ansatz von [Projekt] enthält den ganzen Aufbau, in [Projekt] nur das Deck. Farbe schwarz wie bei [Projekt].',
    'Projektnummern und -namen werden geschwärzt, die Farbe bleibt'); 
  assert.deepEqual(p.listenpreise,[{betrag:89.5,einheit:'m²',stand:'2026-10-01',quelle:'Preisliste 2026, S. 12',kg:'352',gewerk:'NAT'}],
    'Angebote, Abrechnungen, Ansätze und Listenpreise mit Projekt bleiben drin');
  assert.deepEqual(p.dokumente.map(d=>[d.art,d.name,d.lesbar]),[['Datenblatt','Datenblatt Jura.pdf',true],['EPD','EPD Jura.pdf',true]]);
  assert.equal(p.geprueft,true);assert.equal(p.geprueft_am,'2026-11-22');
  assert.equal(p.quelle_url,'https://steinwerk.example/jura');
  await assert.rejects(()=>t.readProduct({produkt_id:ID(12)}),/nicht \(mehr\) in der Produktbibliothek/);
  await assert.rejects(()=>t.readProduct({produkt_id:'Kalkstein'}),/Unbekannte Produkt-ID/);
  for(const art of ['listenpreis_material','angebot_material','angebot_eingebaut','ansatz_kobe','abrechnung'])
    assert.equal(istListenpreis({art,projekt_id:null}),art==='listenpreis_material',art);
});

test('Dokument lesen: nur Datenblätter und Nachweise lebender Produkte, als Text und in Teilen',async()=>{
  const log=[],t=werkzeuge(log);
  const d=await t.readDocument({dokument_id:ID(40)});
  sauber(d,'read_document');
  assert.equal(d.dokument.name,'Datenblatt Jura.pdf');assert.equal(d.produkt.name,'Kalkstein, geschliffen');
  assert.equal(d.text.length,20000);assert.equal(d.next_offset,20000);assert.equal(d.zeichen,25029);
  const rest=await t.readDocument({dokument_id:ID(40),offset:20000});
  assert.match(rest.text,/ENDE \[Projekt\], Länge 2490 mm$/,'im Dokument nur die Namen; Zahlen sind dort Maße');assert.equal(rest.next_offset,undefined);
  for(const [doc,muster] of [[ID(41),/gibt es hier nicht/],[ID(42),/gibt es hier nicht/],[ID(44),/nicht mehr in der Produktbibliothek/],['../x',/Unbekannte Dokument-ID/]])
    await assert.rejects(()=>t.readDocument({dokument_id:doc}),e=>e instanceof ToolError&&muster.test(e.message),String(doc));
  assert.deepEqual(log.filter(q=>q.storage).map(q=>q.path),['geheim/pfad/datenblatt.pdf','geheim/pfad/datenblatt.pdf'],'nur das erlaubte Dokument wird geladen');
  const bild=await t.readDocument({dokument_id:ID(45)});
  assert.equal(bild.hinweis,'Ein Bild, kein Text.');
  assert.equal(DOKUMENT_ARTEN.includes('angebot')||DOKUMENT_ARTEN.includes('preisliste')||DOKUMENT_ARTEN.includes('sonstiges')||DOKUMENT_ARTEN.includes('bild'),false);
});

test('Hersteller: Firma, Typ, Kategorien, Angebot, Website, Produkte; nie Kontakte, Adresse, Notizen oder das Protokoll',async()=>{
  const log=[],t=werkzeuge(log);
  const s=await t.searchManufacturers({});
  sauber(s,'search_manufacturers');
  assert.deepEqual(s.hersteller.map(h=>[h.firma,h.typ,h.produkte_in_der_bibliothek]),[['Steinwerk Beispiel','Hersteller',1],['Leuchten Beispiel','Systemhersteller',1]]);
  assert.deepEqual((await t.searchManufacturers({kategorie:'licht'})).hersteller.map(h=>h.firma),['Leuchten Beispiel']);
  assert.deepEqual((await t.searchManufacturers({typ:'Systemhersteller'})).hersteller.map(h=>h.firma),['Leuchten Beispiel']);
  assert.deepEqual((await t.searchManufacturers({query:'naturstein'})).hersteller.map(h=>h.firma),['Steinwerk Beispiel']);
  const h=await t.readManufacturer({hersteller_id:ID(1)});
  sauber(h,'read_manufacturer');
  assert.deepEqual(h,{id:ID(1),firma:'Steinwerk Beispiel',typ:'Hersteller',kategorien:['Bodenbeläge','Wandbeläge'],angebot:'Naturstein, Platten',
    website:'https://steinwerk.example',stand:'2026-11-20',produkte_in_der_bibliothek:1,produkte:[{id:ID(10),name:'Kalkstein, geschliffen',kategorie:'Bodenbeläge',geprueft:true}]});
  await assert.rejects(()=>t.readManufacturer({hersteller_id:ID(3)}),/nicht \(mehr\) im Herstellerkatalog/);
  assert.ok(!log.some(q=>q.table==='office_hersteller_kontakte'||q.table==='office_produkt_verwendungen'));
});

test('Muster-Terminpläne: ohne Phase die Liste, mit Phase Gruppen und Vorgänge mit Abhängigkeiten und Rollen',async()=>{
  const t=werkzeuge();
  const liste=await t.scheduleTemplates({});
  assert.deepEqual(liste.muster_terminplaene.map(m=>m.titel),['Muster-Terminplan LPH 3','Muster-Terminplan LPH 5'],'nur aktive');
  const lph3=(await t.scheduleTemplates({phase:'lph 3'})).muster_terminplaene[0];
  sauber(lph3,'schedule_templates');
  assert.deepEqual(lph3.gruppen_liste,[{id:'g01',psp:'1',name:'Grundlagen'}]);
  assert.deepEqual(lph3.vorgaenge_liste,[
    {id:'t001',name:'Planungsgrundlagen sichten',gruppe:'Grundlagen',art:'Vorgang',dauer_at:5,zustaendig:'ARC'},
    {id:'t002',name:'Freigabe',gruppe:'Grundlagen',art:'Meilenstein',dauer_at:0,vorgaenger:[{id:'t001',art:'EA',versatz_at:2},{id:'t001',art:'AA'}],zustaendig:'Auftraggeber + ARC',hinweis:'Hinweis'},
    {id:'t003',name:'Alt',gruppe:'Grundlagen',art:'Vorgang',dauer_at:3,vorgaenger:[{id:'t002',art:'EA'}],optional:true}]);
  await assert.rejects(()=>t.scheduleTemplates({phase:'LPH0'}),/LPH 1 bis LPH 9/);
  await assert.rejects(()=>t.scheduleTemplates({phase:'LPH2'}),/keinen aktiven Muster-Terminplan/);
});

test('Der Server: eigene OAuth-Metadaten, eigenes 401, nur aktive Mitglieder, nur Lesewerkzeuge; gelesen wird mit der Anmeldung der Person',()=>{
  const src=read('supabase/functions/office-muster-mcp/index.ts');
  assert.match(src,/const RESOURCE=SUPABASE_URL\+"\/functions\/v1\/office-muster-mcp";/);
  assert.match(src,/authorization_servers:\[SUPABASE_URL\+"\/auth\/v1"\]/);
  assert.match(src,/"WWW-Authenticate":`Bearer resource_metadata="\$\{METADATA_URL\}"/);
  assert.match(src,/if\(memberError\|\|!member\?\.is_active\)return json\(\{error:"not_an_active_member"/);
  assert.match(src,/if\(member\.must_change_password\)/);
  assert.doesNotMatch(src,/SERVICE_ROLE|service_role|WRITE/);
  // Der Dienst holt nur den Ausweis des Konnektors; alle Werkzeuge arbeiten mit der Anmeldung der Person.
  assert.equal((src.match(/dienst\b/g)||[]).length,3);assert.match(src,/const dienst=dienstFuer\(createClient\),schein=dienst\?await ausweis\(dienst\):"";/);
  assert.match(src,/headers:\{Authorization:"Bearer "\+token,\.\.\.ausweisKopf\(schein\)\}/);assert.match(src,/createMusterTools\(\{sb,/);
  const tools=[...src.matchAll(/server\.registerTool\("([a-z_]+)"/g)].map(m=>m[1]);
  assert.deepEqual(tools,['overview','search_products','read_product','read_document','search_manufacturers','read_manufacturer','schedule_templates',
    'cost_template','task_library','propose_changes','my_proposals','project_start_templates']);
  // Lesend alle außer propose_changes; das legt nur einen Vorabzug ab (nichts geändert, nichts gelöscht).
  assert.equal((src.match(/annotations:READ\}/g)||[]).length,tools.length-1,'alles andere nur lesend');
  assert.equal((src.match(/annotations:PROPOSE\}/g)||[]).length,1);
  assert.match(src,/const PROPOSE=\{readOnlyHint:false,destructiveHint:false,idempotentHint:false,openWorldHint:false\};/);
  assert.equal((src.match(/readOnlyHint:false/g)||[]).length,1,'nur der Vorabzug');
  // Das Modul schreibt nie in eine Tabelle: nur die eine Datenbankfunktion für Vorabzüge.
  const mod=read('supabase/functions/office-muster-mcp/office-muster.mjs');
  assert.doesNotMatch(mod,/\.(insert|update|upsert|delete)\(/,'kein direktes Schreiben');
  assert.deepEqual([...mod.matchAll(/sb\.rpc\('([a-z_]+)'/g)].map(m=>m[1]),['office_muster_vorschlaege_einreichen']);
  assert.doesNotMatch(src,/office-mcp\/|office-tools|office-wissen|office-akte/,'keine Werkzeuge des vollen Connectors');
  assert.match(read('supabase/config.toml'),/\[functions\.office-muster-mcp\]\nverify_jwt = false\nentrypoint = "\.\/functions\/office-muster-mcp\/index\.ts"/);
  assert.match(read('.github/workflows/verify-romy-engine.yml'),/run: deno check supabase\/functions\/office-muster-mcp\/index\.ts/);
});

test('Die öffentlichen Seiten gibt es im Repo und sie brauchen keine Anmeldung',()=>{
  for(const s of OEFFENTLICHE_SEITEN){
    const datei=new URL(s.url).pathname.slice(1);
    assert.ok(existsSync(new URL('../'+datei,import.meta.url)),datei);
    assert.doesNotMatch(read(datei),/supabase/i,datei+' lädt keine Daten des Office');
  }
});

test('Schwärzen: Nummern und Namen der Projekte als ganze Wörter; Alltagswörter und Teile anderer Wörter bleiben',()=>{
  const ohne=projektSchwaerzer([{number:'2490',name:'Geheimhaus'},{number:'2491',name:'Schwarz Testweg'},{number:'IHKS',name:'IHK Beispielstraße'},{number:'12',name:'Bau'}]);
  assert.equal(ohne('Ansatz 2490 und 24901 und A2490'),'Ansatz [Projekt] und 24901 und A2490');
  assert.equal(ohne('geheimhaus, GEHEIMHAUS und Geheimhauser'),'[Projekt], [Projekt] und Geheimhauser');
  assert.equal(ohne('Schwarz Testweg; Testweg; schwarz eloxiert; Schwarz'),'[Projekt]; [Projekt]; schwarz eloxiert; Schwarz');
  assert.equal(ohne('IHKS und IHK Beispielstraße und Beispielstraße'),'[Projekt] und [Projekt] und [Projekt]');
  assert.equal(ohne('Länge 2490 mm',{nummern:false}),'Länge 2490 mm');
  assert.equal(ohne('Bau 12'),'Bau 12','zu kurze Nummern und Namen bleiben');
  assert.equal(projektSchwaerzer([])('2490 Geheimhaus'),'2490 Geheimhaus');
  assert.equal(ohne(null),null);
});

// 04.12.2026 (Gari: «ábrele el Aufgabenbibliothek y el Projektstart», dazu die Kostenberechnung).
test('Muster-Kostenberechnung: Kostengruppen mit Vorbelegung und Baupreisindex; keine Beträge, nichts aus Projekten',async()=>{
  const k=await werkzeuge().costTemplate({});
  sauber(k,'cost_template');
  for(const g of ['positionen','bezug','importe','kostenvorgabe','betrag'])assert.ok(!JSON.stringify(k).includes(g),g+' gehört dem Projekt');
  assert.equal(k.titel,'Kostenberechnung LPH 3');assert.equal(k.umsatzsteuer_prozent,19);
  assert.deepEqual(k.baupreisindex,{reihe:'Destatis 61261-0002',werte:[{quartal:'2026-Q2',wert:140.9},{quartal:'2026-Q3',wert:141.7}]});
  assert.deepEqual(k.kostengruppen[0],{kg:'100',titel:'Grundstück',entfaellt:true,bemerkung:'Grundstück trägt der Bauherr'});
  assert.deepEqual(k.kostengruppen.find(z=>z.kg==='300'),{kg:'300',titel:'Bauwerk – Baukonstruktionen',eingabe:'Menge × Kennwert',einheit:'m²'});
  assert.equal(k.kostengruppen.find(z=>z.kg==='339').optional,true);
  assert.equal(k.zuschlag_hinweis,'An eigenen Angeboten kalibrieren');
  assert.deepEqual((await werkzeuge().costTemplate({kg:'300'})).kostengruppen.map(z=>z.kg),['300','330','331','339']);
  assert.deepEqual((await werkzeuge().costTemplate({kg:'330'})).kostengruppen.map(z=>z.kg),['330','331','339']);
  await assert.rejects(werkzeuge().costTemplate({kg:'Dach'}),ToolError);
});

test('Aufgabenbibliothek LPH 3: dieselbe Datei wie im Planner; Abgaben, Aufgaben, Prüfpunkte, Suche; keine Stundenwerte',async()=>{
  const datei=read('app/work.js').match(/\.\/data\/(muster-planner-lph3-v[0-9.]+\.json)/)[1];
  assert.equal(read('supabase/functions/office-muster-mcp/muster-planner-lph3.json'),read('app/data/'+datei),'die Kopie weicht von der Bibliothek des Planners ab');
  const t=werkzeuge();
  const u=await t.taskLibrary({});
  assert.equal(u.abgaben.length,BIBLIOTHEK.buckets.length);
  assert.ok(u.abgaben.every(a=>typeof a.aufgaben==='number'&&a.code));
  const a=await t.taskLibrary({aufgabe:'l3.psv.1'});
  assert.equal(a.aufgabe.id,'L3.PSV.1');
  assert.equal(a.aufgabe.pruefpunkte[0].code,'L3.PSV.1-01');
  assert.match(a.aufgabe.anleitung,/^https:\/\/tbarchitekten\.github\.io\/planner-lph3-hilfe\.html#L3\.PSV\.1$/);
  const code=BIBLIOTHEK.buckets[0].code;
  const b=await t.taskLibrary({abgabe:code});
  assert.equal(b.abgabe.aufgaben.length,BIBLIOTHEK.buckets[0].tasks.length);
  assert.ok((await t.taskLibrary({query:'Projektstart'})).gefunden>0);
  await assert.rejects(t.taskLibrary({aufgabe:'L9.XX.1'}),ToolError);
  await assert.rejects(t.taskLibrary({abgabe:'L9.ZZ'}),ToolError);
  for(const r of [u,a,b])assert.doesNotMatch(JSON.stringify(r),/effort|Stunden"/,'keine Stundenwerte');
  await assert.rejects(createMusterTools({sb:fakeSb()}).taskLibrary({}),ToolError,'ohne Datei eine klare Meldung');
});

// Lücke 9 der Systemkarte (21.12.2026): auch die Bibliotheken LPH 5 und LPH 6 und 7, dieselben Dateien wie im Planner.
test('Aufgabenbibliotheken LPH 5 und LPH 6 und 7: dieselben Dateien wie im Planner; Phase oder Code wählt die Bibliothek',async()=>{
  for(const [kopie,phase] of [['muster-planner-lph2.json','LPH2'],['muster-planner-lph5.json','LPH5'],['muster-planner-lph67.json','LPH6']]){
    const datei=read('app/work.js').match(new RegExp(phase+":\\{[^}]*daten:'\\./data/(muster-planner-lph[0-9]+-v[0-9.]+\\.json)"))[1];
    assert.equal(read('supabase/functions/office-muster-mcp/'+kopie),read('app/data/'+datei),'die Kopie '+kopie+' weicht von der Bibliothek des Planners ab');
  }
  const t=werkzeuge();
  const u5=await t.taskLibrary({phase:'LPH 5'});
  assert.equal(u5.phase,'LPH5');assert.equal(u5.titel,'Aufgabenbibliothek LPH 5 (Muster-Planner)');
  assert.equal(u5.abgaben.length,LPH5.buckets.length);
  assert.deepEqual(u5.weitere_bibliotheken.map(x=>x.phase),['LPH3','LPH6']);
  const code5=LPH5.buckets[0].tasks[0].id;
  const a5=await t.taskLibrary({aufgabe:code5.toLowerCase()});
  assert.equal(a5.phase,'LPH5','der Code wählt die Bibliothek');assert.equal(a5.aufgabe.id,code5);
  assert.equal(a5.aufgabe.anleitung,'https://tbarchitekten.github.io/planner-lph5-hilfe.html');
  for(const p of ['LPH6','LPH 6 und 7','7','lph7']){const u=await t.taskLibrary({phase:p});assert.equal(u.phase,'LPH6',p);assert.equal(u.abgaben.length,LPH67.buckets.length)}
  const code7=LPH67.buckets.flatMap(b=>b.tasks).map(x=>x.id).find(id=>/^L7\./.test(id));
  if(code7)assert.equal((await t.taskLibrary({aufgabe:code7})).phase,'LPH6','L7-Codes gehören zur LPH 6 und 7');
  assert.equal((await t.taskLibrary({phase:'LPH6',abgabe:LPH67.buckets[0].code||LPH67.buckets[0].id})).abgabe.aufgaben.length,LPH67.buckets[0].tasks.length);
  assert.ok((await t.taskLibrary({phase:'LPH5',query:'Ausführungsplanung'})).gefunden>0);
  await assert.rejects(t.taskLibrary({phase:'LPH 4'}),/LPH 3, LPH 5 und LPH 6 und 7/);
  assert.equal((await t.taskLibrary({})).phase,'LPH3','ohne Phase wie bisher die LPH 3');
  const o=await t.overview();
  assert.deepEqual(o.weitere_aufgabenbibliotheken.map(x=>[x.phase,x.abgaben]),[['LPH5',LPH5.buckets.length],['LPH6',LPH67.buckets.length]]);
  for(const r of [u5,a5])assert.doesNotMatch(JSON.stringify(r),/effort|Stunden"/,'keine Stundenwerte');
});

test('Bürovorlagen des Projektstarts: dieselben Dateien wie im Werkzeug; Listen, Texte, vorbelegte Punkte ohne Tagesdatum',async()=>{
  for(const f of ['projektdokumente-vorlagen.js','projektdokumente-texte.js'])
    assert.equal(read('supabase/functions/office-muster-mcp/'+f),read(f),'die Kopie von '+f+' weicht ab');
  const t=werkzeuge();
  const u=await t.projectStartTemplates({});
  assert.deepEqual(u.listen.map(l=>l.vorlage),Object.keys(PROJEKTSTART.listen));
  assert.deepEqual(u.texte.map(x=>x.vorlage),['projektstartvermerk','kickoff']);
  const l=await t.projectStartTemplates({vorlage:'Fragenliste'});
  assert.equal(l.zeilen.length,PROJEKTSTART.listen.fragenliste.length);
  const v=await t.projectStartTemplates({vorlage:'projektstartvermerk'});
  assert.ok(v.aufbau.length>5&&v.vorbelegt.length>5);
  assert.ok(v.vorbelegt.every(z=>!('datum' in z)),'das Datum des Tages gehört nicht zur Vorlage');
  assert.ok(v.aufbau.some(b=>Array.isArray(b.spalten)&&b.spalten.length));
  await assert.rejects(t.projectStartTemplates({vorlage:'gehaltsliste'}),ToolError);
});

test('Vorabzug einreichen: nur über die Datenbankfunktion; Namen werden Schlüssel; was nicht durchkam, mit Grund',async()=>{
  const log=[],t=werkzeuge(log);
  const r=await t.proposeChanges({absender:'Dot',vorschlaege:[
    {art:'hersteller_neu',felder:{firma:'Fliesen Beispiel',typ:'Ausführende Firma',kategorien:['Wandbeläge','licht']},begruendung:'Web',quellen:[{url:'https://fliesen.example'}]},
    {art:'produkt_neu',felder:{name:'Platte',kategorie:'Bodenbeläge',typ:'Leistung'},begruendung:'Datenblatt',quellen:[{url:'https://x.example/db.pdf',seite:1}]},
    {art:'hersteller_aendern',hersteller_id:ID(1),felder:{telefon:'+49 000 000'},begruendung:'x',quellen:[{titel:'x'}]}]});
  const aufruf=log.find(x=>x.rpc);
  assert.equal(aufruf.rpc,'office_muster_vorschlaege_einreichen');
  assert.equal(aufruf.args.p_absender,'Dot');
  assert.deepEqual(aufruf.args.p_vorschlaege[0].felder,{firma:'Fliesen Beispiel',typ:'ausfuehrender',kategorien:['wandbelag','licht']});
  assert.deepEqual(aufruf.args.p_vorschlaege[1].felder,{name:'Platte',kategorie:'bodenbelag',typ:'leistung'});
  assert.deepEqual(r.eingereicht,[{nr:1,id:ID(80),art:'hersteller_neu'},{nr:2,id:ID(81),art:'produkt_neu'}]);
  assert.match(r.nicht_eingereicht[0].grund,/^Feld nicht erlaubt: telefon/);
  assert.match(r.hinweis,/Liegt als Vorabzug im Chat des TBA Office\. Geändert wird erst, wenn die Person bestätigt/);
  assert.equal(log.filter(x=>x.table).length,0,'keine Tabelle direkt');
  // Unveränderte Eingaben bleiben, wie sie sind (die Datenbank prüft sie).
  assert.deepEqual(vorschlagFuerDb({art:'listenpreis',produkt_id:ID(10),preis:{betrag:1,einheit:'m²',quelle:'x'}}),{art:'listenpreis',produkt_id:ID(10),preis:{betrag:1,einheit:'m²',quelle:'x'}});
  await assert.rejects(t.proposeChanges({vorschlaege:[]}),ToolError);
  await assert.rejects(t.proposeChanges({vorschlaege:Array(21).fill({art:'produkt_neu'})}),ToolError);
  RPC_FEHLER.wert='kein_zugriff';
  try{await assert.rejects(t.proposeChanges({vorschlaege:[{art:'produkt_neu'}]}),e=>e instanceof ToolError&&/aktives Mitglied mit eigenem Passwort/.test(e.message))}
  finally{RPC_FEHLER.wert=null}
});

test('Meine Vorabzüge: nur was der Assistent geschickt hat und die Entscheidung; nie der Stand des Büros darin',async()=>{
  const log=[],t=werkzeuge(log);
  const r=await t.myProposals({});
  sauber(r,'my_proposals');
  for(const k of ['vorher','anzeige','titel','"felder":{"beschreibung":"Neu","merkmale"','user_id','absender'])assert.ok(!JSON.stringify(r).includes(k),k);
  assert.equal(log.find(q=>q.table==='office_muster_vorschlaege').select,SPALTEN.vorschlaege);
  const [a]=r.vorabzuege;
  assert.equal(a.status,'nicht übernommen');
  assert.match(a.grund,/inzwischen im Office geändert/);
  assert.equal(a.vorschlag.begruendung,'Datenblatt 2026');
  assert.equal(a.eingereicht,'2026-12-05');
  const offen=await t.myProposals({status:'offen'});
  assert.deepEqual(offen.vorabzuege.map(v=>v.id),[ID(71)]);
  await assert.rejects(t.myProposals({status:'irgendwas'}),ToolError);
});
