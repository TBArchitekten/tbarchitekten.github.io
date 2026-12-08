// Projektstartvermerk und Kick-off Fachplanung als Dokumente des Projekts (29.11.2026, Gari: dritter Teil der Listen).
// Geprüft wird der Kern projektdokumente-texte.js (Abschnitte der Bürovorlage, Anlegen mit den Daten des Projekts,
// Word-Blöcke, Abgleich mit Eingang und Fragenliste) und wie die Seite ihn einbindet. Erfundene Daten.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const T=require('../projektdokumente-texte.js');
const K=require('../projektdokumente-kern.js');
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const nummeriert=l=>l.map((daten,i)=>({id:'z'+(i+1),nr:i+1,daten}));
const CTX={projekt:{number:'T-01',name:'Testhaus'},leitung:'Test Leitung',heute:'2026-11-29',termine:{M00:'2026-12-01',M02:'2026-12-11'},
  fachplaner:[{kuerzel:'TWP',disziplin:'Tragwerksplanung',buero:'Statik Test GmbH',beauftragt:'ja',erforderlich:'ja',lph:'1–4'},
    {kuerzel:'AUF',disziplin:'Förderanlagen (Aufzug)',beauftragt:'angefragt',erforderlich:'ja'},{kuerzel:'HLS',beauftragt:'nein',erforderlich:'ja'},
    {kuerzel:'GEO',erforderlich:'nein'}]};

test('Aufbau: beide Dokumente, Blöcke eindeutig, Spalten mit bekannten Typen, die Art erlaubt die Datenbank',()=>{
  assert.deepEqual(T.ARTEN,['projektstartvermerk','kickoff']);
  for(const art of T.ARTEN){
    const ids=T.gespeichert(art).map(b=>b.id);
    assert.equal(new Set(ids).size,ids.length,'Blöcke eindeutig in '+art);
    for(const b of T.gespeichert(art)){
      const sp=T.spalten(art,b.id);
      assert.ok(sp.length,'Spalten für '+b.id);
      for(const x of sp)assert.ok(['nr','text','lang','datum','haken','janein'].includes(x.typ),art+'.'+b.id+'.'+x.key+': '+x.typ);
      if(b.neu)assert.ok(sp.some(x=>x.key===T.neuFeld(b)),'das Feld der neuen Zeile ist eine Spalte: '+b.id);
      if(['felder','absatz'].includes(b.typ))assert.ok(b.titel,'Abschnitt mit Namen: '+b.id);
      for(const z of b.zeilen||[])for(const k of Object.keys(z.platz||{}))assert.ok(sp.some(x=>x.key===k),'Hinweis für eine Spalte: '+b.id+'.'+k);
    }
    // Kein Projekt, keine Person, keine Adresse im öffentlichen Repository.
    assert.ok(!/Bernried|Schwarz/.test(JSON.stringify(T.BLOECKE[art])));
  }
  const sql=read('supabase/migrations/20261128074445_office_projektdokumente_weitere_listen.sql');
  assert.match(sql,/'projektstartvermerk','kickoff'/);
  // Die Projekt-Ereignisse nennen eine Zeile nach thema, titel, frage, disziplin, ergebnis …: jede Zeile hat eines davon.
  const ereignis=read('supabase/migrations/20261128231728_office_projekt_ereignisse.sql');
  assert.match(ereignis,/when 'projektstartvermerk' then 'Projektstartvermerk' when 'kickoff' then 'Kick-off'/);
  const NAME=['thema','sachverhalt','titel','frage','disziplin','ergebnis','inhalt','anlass','buero','dateiformat','ort'];
  for(const art of T.ARTEN)for(const b of T.gespeichert(art)){
    const keys=['felder','absatz'].includes(b.typ)?['titel']:T.spalten(art,b.id).map(x=>x.key);
    if(b.id==='austausch')continue;
    assert.ok(keys.some(k=>NAME.includes(k)),'Ereignis nennt die Zeile: '+art+'.'+b.id);
  }
});

test('Anlegen mit den Daten des Projekts: Kopf, Termine, Fachplaner, Rollen; Hinweise werden nicht gespeichert',()=>{
  const psv=T.vorlage('projektstartvermerk',CTX);
  assert.ok(psv.every(d=>d.block&&!('platz' in d)),'jede Zeile mit Block, ohne Hinweise');
  const kopf=psv.find(d=>d.block==='kopf');
  assert.deepEqual(kopf,{block:'kopf',titel:'Kopf',projekt:'Testhaus',projektnummer:'T-01',verfasser:'Test Leitung',datum:'2026-11-29',ablage:'05_Protokolle und Office · Schreibtisch des Projekts'});
  assert.equal(psv.find(d=>d.block==='m00').datum_ort,'01.12.2026');
  const fp=psv.filter(d=>d.block==='fachplaner');
  assert.deepEqual(fp.map(d=>d.kuerzel),['TWP','HLS','ELT','BPH','BRS','GEO','VER','FRA','AUF']);
  assert.deepEqual(fp.find(d=>d.kuerzel==='TWP'),{block:'fachplaner',kuerzel:'TWP',disziplin:'Tragwerksplanung (TWP)',buero:'Statik Test GmbH',lph:'1–4',beauftragt:'ja'});
  assert.equal(fp.find(d=>d.kuerzel==='HLS').beauftragt,'nein');
  assert.deepEqual(fp.find(d=>d.kuerzel==='AUF'),{block:'fachplaner',kuerzel:'AUF',disziplin:'Förderanlagen (Aufzug)',bemerkung:'angefragt'});
  assert.equal(psv.find(d=>d.code==='P-DIS').festlegung,'TWP, AUF, HLS');
  assert.equal(psv.find(d=>d.code==='P-FPL').festlegung,'nein');
  assert.equal(psv.find(d=>d.block==='rollen'&&d.thema==='Projektleitung').person,'Test Leitung');
  assert.equal(psv.filter(d=>d.block==='grundlagen').length,9); // 1.9 Genehmigungsweg (05.12.2026, Hinweis von Dot)
  assert.equal(psv.filter(d=>d.block==='grundleistungen').length,7);
  assert.equal(psv.filter(d=>d.block==='offene').length,0,'offene Punkte beginnen leer');
  assert.ok(psv.filter(d=>d.block==='nachher').every(d=>d.erledigt===undefined||d.erledigt===''));
  // Ohne Terminplan und ohne Fachplanerbedarf: nur, was das Projekt hergibt.
  const leer=T.vorlage('projektstartvermerk',{projekt:{number:'T-02',name:'Ohne'},heute:'2026-11-29'});
  assert.equal(leer.find(d=>d.block==='m00').datum_ort,undefined);
  assert.equal(leer.find(d=>d.code==='P-DIS').festlegung,undefined);
  const ko=T.vorlage('kickoff',CTX);
  assert.deepEqual(ko.find(d=>d.block==='einladung'),{block:'einladung',titel:'Einladung',projekt:'T-01 · Testhaus',termin:'11.12.2026',einladende:'Test Leitung',eingeladen:'TWP: Statik Test GmbH'});
  assert.equal(ko.find(d=>d.block==='protokoll').datum_ort,'11.12.2026');
  assert.equal(ko.find(d=>d.block==='teilnehmer'&&d.kuerzel==='ARCH').name,'Test Leitung');
  assert.equal(ko.find(d=>d.block==='teilnehmer'&&d.kuerzel==='TWP').firma,'Statik Test GmbH');
  assert.equal(ko.filter(d=>d.block==='tagesordnung').length,10);
  assert.match(ko.find(d=>d.block==='schluss').anlagen,/Terminplan LPH 3 \(Stand 29\.11\.2026\)/);
  assert.match(ko.find(d=>d.block==='schluss').einwaende,/innerhalb von 5 Arbeitstagen in Textform/);
  // Ein Abschnitt lässt sich einzeln aus der Vorlage ergänzen; fehlend sind nur Blöcke mit Angaben ohne Zeile.
  const ohneKopf=nummeriert(psv.filter(d=>d.block!=='kopf'));
  assert.deepEqual(T.fehlend('projektstartvermerk',ohneKopf),['kopf']);
  assert.equal(T.blockVorlage('projektstartvermerk','kopf',CTX)[0].projekt,'Testhaus');
});

test('Hinweise, Feldnamen, Nummern und neue Zeilen',()=>{
  assert.equal(T.platzhalter('projektstartvermerk',{block:'grundlagen',code:'1.2'},'stand'),'Betrag, Stand, brutto/netto, Kostengruppen');
  assert.equal(T.platzhalter('projektstartvermerk',{block:'kopf'},'auftraggeber'),'Firma bzw. Name; Ansprechpartner mit Rolle');
  assert.equal(T.platzhalter('projektstartvermerk',{block:'fachplaner',kuerzel:'BRS'},'bemerkung'),'Prüfpflicht: Art. 62b BayBO');
  assert.equal(T.platzhalter('kickoff',{block:'lieferumfang',disziplin:'HLS'},'umfang01'),'Anlagenkonzept, Technikflächen, Schächte, Schemata');
  assert.equal(T.platzhalter('kickoff',{block:'austausch'},'hoehe'),'±0,00 = … m ü. NHN');
  assert.equal(T.platzhalter('projektstartvermerk',{block:'grundlagen',code:'1.9'},'stand'),'Behörde; digital ja / nein; Bau-Turbo ja / nein');
  assert.equal(T.platzhalter('projektstartvermerk',{block:'grundlagen',code:'1.10'},'stand'),'');
  assert.equal(T.feldName('projektstartvermerk','bestaetigt',{block:'grundlagen'}),'bestätigt');
  assert.equal(T.feldName('kickoff','umfang_end',{block:'lieferumfang'}),'Endstand (M07)');
  assert.equal(T.feldName('kickoff','code'),'Nr');
  assert.equal(T.nummer('projektstartvermerk',{block:'grundlagen',code:'1.4'},4),'1.4');
  assert.equal(T.nummer('projektstartvermerk',{block:'m00'},2),'Protokoll Projektauftakt (M00)');
  assert.equal(T.nummer('kickoff',{block:'teilnehmer',disziplin:'HLS'},9),'HLS');
  const psv=nummeriert(T.vorlage('projektstartvermerk',CTX));
  assert.deepEqual(T.neueZeile('projektstartvermerk','grundlagen',psv,' Denkmalschutz geklärt '),{block:'grundlagen',thema:'Denkmalschutz geklärt',code:'1.10',gruppe:'Planungsgrundlagen (L3.PSV.1-05)'});
  assert.deepEqual(T.neueZeile('projektstartvermerk','offene',psv,'Vermessung anfordern'),{block:'offene',thema:'Vermessung anfordern',code:'1'});
  assert.deepEqual(T.neueZeile('projektstartvermerk','fachplaner',psv,'Aufzug (AUF)'),{block:'fachplaner',disziplin:'Aufzug (AUF)',kuerzel:'AUF'});
  assert.deepEqual(T.neueZeile('projektstartvermerk','besondere',psv,'Raumbuch'),{block:'besondere',thema:'Raumbuch',vereinbart:''});
  const ko=nummeriert([...T.vorlage('kickoff',CTX),{block:'top1',code:'1.1',ergebnis:'a'},{block:'top1',code:'1.3',ergebnis:'b'}]);
  assert.equal(T.naechsterCode('kickoff','top1',ko),'1.4');
  assert.equal(T.naechsterCode('kickoff','top10',ko),'10.1');
  assert.equal(T.naechsterCode('kickoff','tagesordnung',ko),'11');
  assert.equal(T.naechsterCode('kickoff','teilnehmer',ko),'');
  assert.deepEqual(['Tragwerksplanung (TWP)','hls','Bauphysik','Architektur','',' Freianlagen'].map(T.kuerzelVon),['TWP','HLS','BPH','ARCH','','FRA']);
});

test('Word und PDF: Aufbau der Vorlage mit dem, was eingetragen ist; Kick-off als Einladung oder Protokoll',()=>{
  const psv=nummeriert(T.vorlage('projektstartvermerk',CTX));
  const g=psv.find(z=>z.daten.code==='1.1');g.daten.stand='E-Mail vom 20.11.2026';g.daten.bestaetigt='ja';
  psv.find(z=>z.daten.code==='a)').daten.beauftragt='ja';
  psv.find(z=>z.daten.code==='b)').daten.beauftragt='nein';
  const a=T.ausgabe('projektstartvermerk',psv,{projekt:CTX.projekt,heute:'2026-11-29'});
  assert.equal(a.titel,'Projektstartvermerk LPH 3');
  assert.equal(a.datei,'T-01_Projektstartvermerk_2026-11-29');
  assert.equal(a.fusszeile,'T-01 · Testhaus · Projektstartvermerk · Stand 29.11.2026');
  const text=JSON.stringify(a.bloecke);
  assert.ok(!text.includes('Betrag, Stand, brutto/netto'),'Hinweise der Vorlage kommen nicht ins Word');
  assert.ok(!text.includes('Der Vermerk hält fest'),'Hinweise fürs Büro kommen nicht ins Word');
  const kopf=a.bloecke.find(b=>b.typ==='felder');
  assert.deepEqual(kopf.zeilen.slice(0,5),[['Projekt','Testhaus'],['Projektnummer','T-01'],['Auftraggeber',''],['Verfasser','Test Leitung'],['Datum','29.11.2026']]);
  const grund=a.bloecke.find(b=>b.typ==='tabelle'&&b.kopf.includes('bestätigt'));
  assert.deepEqual(grund.zeilen[0],['1.1','Vorplanung (LPH 2) vom Auftraggeber in Textform freigegeben oder Änderungswünsche dokumentiert (L3.PSV.1-01)','E-Mail vom 20.11.2026','☒','']);
  assert.deepEqual(grund.zeilen[3],['','Planungsgrundlagen (L3.PSV.1-05)','','',''],'Gruppe als eigene Zeile');
  const gl=a.bloecke.find(b=>b.typ==='tabelle'&&b.kopf.includes('Grundleistung'));
  assert.deepEqual(gl.zeilen.slice(0,3).map(z=>z[2]),['☒ ja  ☐ nein','☐ ja  ☒ nein','☐ ja  ☐ nein']);
  assert.ok(a.bloecke.some(b=>b.typ==='text'&&b.text.startsWith('☐  Analyse der Alternativen')));
  assert.ok(a.bloecke.some(b=>b.typ==='klein'&&b.text==='Keine offenen Punkte.'));
  assert.ok(a.bloecke.some(b=>b.typ==='klein'&&/^HOAI 2021, Anlage 10 .* – https:\/\/www\.gesetze-im-internet\.de\/hoai_2013\/anlage_10\.html$/.test(b.text)));
  assert.ok(a.bloecke.every(b=>b.typ!=='tabelle'||b.zeilen.every(z=>z.length===b.kopf.length&&b.breiten.length===b.kopf.length)));
  // Das Word entsteht mit dem Export der Bürovorlagen.
  const X=require('../projektdokumente-export.js');
  const bytes=X.docx({titel:a.titel,bloecke:a.bloecke,fusszeile:a.fusszeile},new Date('2026-11-29T10:00:00Z'));
  assert.ok(bytes.length>3000);
  // Kick-off: Einladung und Protokoll getrennt, das Ganze mit Seitenumbruch vor dem Protokoll.
  const ko=nummeriert([...T.vorlage('kickoff',CTX),{block:'rueckfragen',frage:'TWP-01',antwort:'bis M03',wer:'TWP'}]);
  const ea=T.ausgabe('kickoff',ko,{projekt:CTX.projekt,teil:'A',heute:'2026-11-29'});
  const eb=T.ausgabe('kickoff',ko,{projekt:CTX.projekt,teil:'B',heute:'2026-11-29'});
  const ganz=T.ausgabe('kickoff',ko,{projekt:CTX.projekt,heute:'2026-11-29'});
  assert.equal(ea.titel,'Kick-off Fachplanung LPH 3 (M02) · Einladung');
  assert.equal(eb.datei,'T-01_Kickoff_Fachplanung_Protokoll_2026-11-29');
  const ta=JSON.stringify(ea.bloecke),tb=JSON.stringify(eb.bloecke);
  assert.ok(ta.includes('Tagesordnung')&&ta.includes('Bitte bringen Sie mit')&&!ta.includes('TWP-01')&&!ta.includes('Teil A'));
  assert.ok(tb.includes('TWP-01')&&tb.includes('Anlagen: Schnittstellenliste v1')&&!tb.includes('Tagesordnung')&&!tb.includes('Nach dem Kick-off'));
  assert.ok(ganz.bloecke.some(b=>b.typ==='h1'&&b.text==='Teil B · Protokoll'&&b.seitenumbruch===true));
  assert.ok(ganz.bloecke.some(b=>b.typ==='h1'&&b.text==='Nach dem Kick-off'));
});

test('Zählen für Karte und Kopf',()=>{
  const psv=nummeriert(T.vorlage('projektstartvermerk',CTX));
  assert.equal(T.zusammenfassung('projektstartvermerk',psv),'0 von 9 Grundlagen bestätigt · 1 Fachplaner beauftragt · nach dem Vermerk 0 von 6 erledigt');
  psv.find(z=>z.daten.code==='1.1').daten.bestaetigt='ja';
  psv.find(z=>z.daten.block==='nachher').daten.erledigt='ja';
  psv.push({id:'x',nr:99,daten:{block:'offene',code:'1',thema:'a'}});
  assert.equal(T.zusammenfassung('projektstartvermerk',psv),'1 von 9 Grundlagen bestätigt · 1 Fachplaner beauftragt · 1 offener Punkt · nach dem Vermerk 1 von 6 erledigt');
  const ko=nummeriert(T.vorlage('kickoff',CTX));
  assert.equal(T.zusammenfassung('kickoff',ko),'Termin 11.12.2026 · 0 von 6 anwesend · nach dem Kick-off 0 von 3 erledigt');
  assert.equal(T.zusammenfassung('kickoff',[]),'');
});

test('Kick-off und Listen: Lieferumfang ↔ Eingang, Rückfragen → Fragenliste',()=>{
  const ko=nummeriert([...T.vorlage('kickoff',CTX)]);
  const twp=ko.find(z=>z.daten.block==='lieferumfang'&&z.daten.disziplin==='TWP');
  twp.daten.umfang01='Positionsplan Vorabzug';twp.daten.umfang_end='Bemessung, Mengen';
  ko.find(z=>z.daten.block==='lieferumfang'&&z.daten.disziplin==='BPH').daten.umfang01='Bauteilkatalog';
  ko.push({id:'neu',nr:200,daten:{block:'lieferumfang',disziplin:'Geotechnik',umfang01:'Bericht'}});
  const eingang=[{id:'e1',nr:1,daten:{disziplin:'TWP',umfang01:'alt',umfang_end:'Bemessung, Mengen'}},{id:'e2',nr:2,daten:{disziplin:'HLS',umfang01:'Anlagenkonzept aus dem Eingang'}}];
  const ab=T.eingangAbgleich(ko,eingang);
  assert.deepEqual(ab.map(x=>[x.disziplin,x.zeile?.id||null,x.patch]),[['TWP','e1',{umfang01:'Positionsplan Vorabzug'}],['BPH',null,{umfang01:'Bauteilkatalog'}],['GEO',null,{umfang01:'Bericht'}]]);
  assert.equal(T.ausEingang({block:'lieferumfang',disziplin:'HLS'},eingang,'umfang01'),'Anlagenkonzept aus dem Eingang');
  assert.equal(T.ausEingang({block:'lieferumfang',disziplin:'HLS'},eingang,'termin'),'');
  assert.equal(T.ausEingang({block:'top1',disziplin:'HLS'},eingang,'umfang01'),'');
  const fragen=[{id:'f1',nr:1,daten:{code:'TWP-01',frage:'Gründung?',antwort:'',status:'offen'}},{id:'f2',nr:2,daten:{code:'HLS-02',antwort:'schon da',beantwortet_von:'HLS'}}];
  const mit=[...ko,{id:'r1',nr:301,daten:{block:'rueckfragen',frage:'twp-01',antwort:'Bodenplatte',wer:'TWP'}},
    {id:'r2',nr:302,daten:{block:'rueckfragen',frage:'HLS-02',antwort:'schon da',wer:'HLS'}},{id:'r3',nr:303,daten:{block:'rueckfragen',frage:'ELT-09',antwort:'x'}}];
  const fr=T.fragenAbgleich(mit,fragen);
  assert.deepEqual(fr.map(x=>[x.code,x.zeile.id,x.patch]),[['TWP-01','f1',{antwort:'Bodenplatte',beantwortet_von:'TWP'}]]);
});

test('Seite: Texte eingebunden, Ansicht «text», alle Arten mit Zeilen, Karten statt «Noch nicht gebaut»',()=>{
  const html=read('projektdokumente.html'),js=read('projektdokumente.js'),css=read('projektdokumente.css');
  assert.ok(html.indexOf('projektdokumente-texte.js?v=office4')>0&&html.indexOf('projektdokumente-texte.js?v=')<html.indexOf('projektdokumente.js?v='),'Texte vor der Seite');
  assert.match(html,/projektdokumente\.js\?v=office31/);assert.match(html,/projektdokumente\.css\?v=office23/);
  assert.match(js,/const ARTEN=\[\.\.\.K\.ARTEN,\.\.\.TEXTE\];/);
  assert.ok(!/for\(const a of K\.ARTEN\)|K\.ARTEN\.(some|flatMap|map)/.test(js),'Schleifen über alle Arten, auch die Texte');
  assert.match(js,/else if\(istText\(liste\)\)\{/);
  assert.match(js,/else if\(ui\.ansicht==='text'\)renderText\(\);/);
  assert.match(js,/if\(act\.startsWith\('tx-'\)\)\{textAktion\(act,el\);return\}/);
  assert.match(js,/const t=e\.target\.closest\('\.tx-c\[data-k\]'\);/);
  assert.doesNotMatch(js,/Noch nicht gebaut/);
  assert.match(css,/\.tx-wrap\.mit-detail \.tx-vorlage>\.pd-seite\{display:none\}/);
  // Neue Regeln ohne feste Farben, nur Tokens.
  const neu=css.slice(css.indexOf('/* Texte des Projektstarts'),css.indexOf('.tx-abgleich .meta'));
  assert.ok(neu.length>500&&!/#[0-9a-f]{3,6}\b|rgba?\(/i.test(neu),'Farben nur aus Tokens');
  const ci=read('.github/workflows/verify-romy-browser.yml');
  assert.ok(ci.includes('tests/browser/office-projektstart-texte.chromium.mjs'));
});

// Die Parameter des Projektstartvermerks folgen der Aufgabenbibliothek (07.12.2026: P-MUS angeglichen, Gari «sí,
// cámbialo»; 08.12.2026: P-AGT und P-THE angeglichen, Gari «Concuerdo con estas dos propuestas»). Keine Ausnahme mehr.
test('Projektstartvermerk: Parameter wie in der Aufgabenbibliothek',()=>{
  const lib=new Map(require('../app/data/muster-planner-lph3-v0.3.json').parameters.map(p=>[p.code,p]));
  const tabellen=[];
  (function suche(o){if(Array.isArray(o))o.forEach(suche);else if(o&&typeof o==='object'){if(o.typ==='tabelle'&&o.id==='parameter')tabellen.push(o);Object.values(o).forEach(suche)}})(T);
  assert.ok(tabellen.length>=1,'Parametertabelle gefunden');
  for(const z of tabellen[0].zeilen){
    const l=lib.get(z.code);assert.ok(l,'in der Bibliothek: '+z.code);
    assert.equal(z.thema,l.name,z.code);
    assert.equal(z.wirkung,l.effect,z.code);
  }
  assert.doesNotMatch(JSON.stringify(tabellen[0].zeilen),/MAT\.1/,'keine Karte, die es nicht mehr gibt');
  assert.equal(tabellen[0].zeilen.find(z=>z.code==='P-MUS').wirkung,'Bei „nein“ entfallen in den Themenpaketen die Prüfpunkte zu Mustern; die Entscheidung stützt sich auf Datenblätter und Abbildungen.');
});
