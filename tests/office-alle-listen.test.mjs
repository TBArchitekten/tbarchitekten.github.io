// Alle Listen des Projekts über den Spezialisten (Gari, 29.11.2026: «las demás listas con sus especialistas»). Der
// Spezialist der Projektdokumente (office-dokumente-ai) schlägt jetzt für jede Liste Zeilen vor, mit den Spalten,
// Auswahlwerten und dem benennenden Feld aus dem Kern des Werkzeugs; Samantha gibt ihm das Material aus dem Gespräch,
// und in der Liste selbst bietet «KI fragen» dasselbe an. Eine Entscheidung schlägt die KI nie vor.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import * as C from '../supabase/functions/office-dokumente-ai/core.mjs';

const require=createRequire(import.meta.url);
const K=require('../projektdokumente-kern.js');
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('der Spezialist kennt jede Liste wie das Werkzeug (Kopie des Kerns gleich, alle zwölf Listen)',()=>{
  assert.equal(read('supabase/functions/office-dokumente-ai/projektdokumente-kern.js'),read('projektdokumente-kern.js'),'die Kopie des Kerns weicht ab');
  assert.deepEqual([...C.LISTEN],['klaerungsliste','entscheidungsliste',...K.WEITERE]);
  for(const art of C.LISTEN)assert.ok(C.KERNFELD[art],art+' braucht ein benennendes Feld');
  for(const art of C.WEITERE_LISTEN){
    const felder=C.feldListe(art),keys=felder.map(f=>f.key);
    assert.ok(keys.includes(C.KERNFELD[art]),art);
    // Nie die Nummer, Berechnetes, die Ausgaben oder was nur das Team einträgt.
    for(const sp of K.SPALTEN[art].filter(sp=>['nr','berechnet','ausgabe','plannummer'].includes(sp.typ)))assert.ok(!keys.includes(sp.key),art+'.'+sp.key);
    for(const k of K.NUR_VON_HAND)assert.ok(!keys.includes(k));
    // Strenges Schema: jedes Feld ist da, Auswahlwerte nur aus der Liste.
    const schema=C.schemaVorschlaege(art).properties.vorschlaege.items.properties.felder;
    assert.deepEqual(schema.required,keys);
    assert.equal(schema.additionalProperties,false);
    for(const f of felder.filter(f=>f.werte&&f.typ!=='mehrfach'))assert.deepEqual(schema.properties[f.key].enum,['',...f.werte],art+'.'+f.key);
  }
  // Wo die Liste das benennende Feld in der Nummernspalte zeigt (Eingang, Verteiler, Austausch, Ablage), steht es vorn.
  assert.deepEqual(['eingang','verteiler','austausch','ablage'].map(a=>C.feldListe(a)[0].key),['disziplin','empfaenger','fachplanung','ordner']);
});

test('geprüft wird wie bei der Klärungsliste: Werte nach Typ, keine Dubletten, Änderungen nur, was neu ist',()=>{
  const zeilen=[{id:'z1',nr:1,daten:{thema:'Dachaufbau',kg:'363',z_arch:'V',status:'v0 Vorschlag'}}];
  const r=C.pruefeVorschlaege({text:'Aus dem Kick-off.',hinweise:['  Lieferung 2 offen  '],vorschlaege:[
    {art:'neu',nr:0,felder:{thema:'Aufzugsschacht',kg:'461',z_arch:'K',z_twp:'G',z_hls:'falsch',liefert:'Schachtmaße',lieferung1:'M03',lieferung2:'übermorgen',status:'v1 abgestimmt'},fundstelle:'Protokoll Kick-off, TOP 5',begruendung:'Neu besprochen.'},
    {art:'neu',nr:0,felder:{thema:'  dachaufbau ',z_arch:'V'},fundstelle:'Protokoll Kick-off, TOP 2',begruendung:''},
    {art:'neu',nr:0,felder:{thema:'Ohne Fundstelle'},fundstelle:'',begruendung:''},
    {art:'neu',nr:0,felder:{kg:'300'},fundstelle:'Protokoll',begruendung:'ohne Thema'},
    {art:'aenderung',nr:1,felder:{thema:'Dachaufbau',z_arch:'V',z_twp:'G',lieferung1:'2026-12-04',status:'v1 abgestimmt'},fundstelle:'Protokoll Kick-off, TOP 2',begruendung:'abgestimmt'},
    {art:'aenderung',nr:9,felder:{status:'geändert'},fundstelle:'x',begruendung:''}
  ]},{art:'schnittstellen',zeilen});
  assert.deepEqual(r.vorschlaege,[
    {art:'neu',zeile_id:null,nr:null,daten:{thema:'Aufzugsschacht',kg:'461',z_arch:'K',z_twp:'G',liefert:'Schachtmaße',lieferung1:'M03',status:'v1 abgestimmt'},fundstelle:'Protokoll Kick-off, TOP 5',begruendung:'Neu besprochen.'},
    {art:'aenderung',zeile_id:'z1',nr:1,daten:{z_twp:'G',lieferung1:'2026-12-04',status:'v1 abgestimmt'},fundstelle:'Protokoll Kick-off, TOP 2',begruendung:'abgestimmt'}
  ]);
  assert.deepEqual(r.hinweise,['Schon in der Liste: «dachaufbau».','Lieferung 2 offen']);
  // Fragenliste: Mehrfachwahl gibt es dort nicht; Auswahl nur aus der Liste, Datum nur gültig.
  const f=C.pruefeVorschlaege({text:'',hinweise:[],vorschlaege:[{art:'neu',nr:0,felder:{disziplin:'TWP',wer:'Fachplanung → Architektur',frage:'Lasten der Haustechnik auf dem Dach?',
    beantwortet_am:'2026-02-30',status:'beantwortet',entscheidung:'x'},fundstelle:'Mail TWP vom 27.11.',begruendung:''}]},{art:'fragenliste',zeilen:[]});
  assert.deepEqual(f.vorschlaege[0].daten,{disziplin:'TWP',wer:'Fachplanung → Architektur',frage:'Lasten der Haustechnik auf dem Dach?',status:'beantwortet'});
  assert.throws(()=>C.pruefeVorschlaege({vorschlaege:[]},{art:'entscheidungsvorlagen'}),/invalid_art/);
});

test('die Anweisungen nennen die Liste, ihre Spalten mit den Werten und das benennende Feld',()=>{
  const a=C.anweisungen('vorschlaege','fachplanerbedarf');
  assert.match(a,/Zeilen für die Liste «Fachplanerbedarf und Beauftragungsempfehlung» \(L3\.FPB\.1\)/);
  assert.match(a,/erforderlich = erforderlich\? \(eine von: ja, nein, prüfen\)/);
  assert.match(a,/bis = Entscheidung AG bis \(Meilenstein M00 bis M11 oder ein Datum JJJJ-MM-TT\)/);
  assert.match(a,/«disziplin» benennt sie und ist nie leer/);
  assert.match(a,/Eine Entscheidung des Auftraggebers trägst du nie ein/);
  assert.match(a,/Ohne Fundstelle kein Vorschlag/);
  // Klärungs- und Entscheidungsliste unverändert.
  assert.match(C.anweisungen('vorschlaege','klaerungsliste'),/Vorschläge für die Klärungsliste|Zeilen für die Klärungsliste/);
});

// Seit 07.12.2026 statt «KI fragen» der Assistent der Liste (listen-assistent.js), in jeder Liste des Projekts.
test('die Funktion nimmt jede Liste für Vorschläge an; in der Liste bietet der Assistent dasselbe; die Karte im Chat sagt, welche Liste',()=>{
  const ts=read('supabase/functions/office-dokumente-ai/index.ts');
  assert.match(ts,/action==="vorschlaege"\|\|action==="gespraech"\?LISTEN:\["klaerungsliste","entscheidungsliste"\]/);
  const pd=read('projektdokumente.js');
  assert.match(pd,/const MIT_ROMY=\['klaerungsliste','entscheidungsliste',\.\.\.K\.WEITERE\];/);
  assert.match(pd,/art:\(\)=>ui\.ansicht==='liste'&&MIT_ROMY\.includes\(ui\.art\)&&projekt&&darf\(projekt\)&&\(dokumente\[ui\.art\]\|\|!K\.WEITERE\.includes\(ui\.art\)\)\?ui\.art:''/,
    'eine weitere Liste legt der Assistent nicht nebenbei an');
  const app=read('app/app.js');
  const fn=new Function(app.slice(app.indexOf('function listeAkkusativ(p){'),app.indexOf('function listRowLine(v){'))+';return listeAkkusativ;')();
  assert.equal(fn({art:'klaerungsliste',liste:'Klärungsliste'}),'die Klärungsliste');
  assert.equal(fn({art:'fachplanerbedarf',liste:'Fachplanerbedarf'}),'den Fachplanerbedarf');
  assert.equal(fn({art:'schnittstellen',liste:'Schnittstellen'}),'die Schnittstellen');
  assert.equal(fn({art:'verteiler',liste:'Verteiler'}),'den Verteiler');
});

// Die Stände der Planliste heißen in jeder Phase anders (24.12.2026). Eine Funktion bedient mehrere Projekte zugleich: Die Phase geht als Angabe
// mit und steht in keinem gemeinsamen Zustand.
test('Planliste: Die KI wählt aus den Ständen der Phase, und was es dort nicht gibt, fällt weg',()=>{
  const status=lph=>C.feldListe('planliste',lph).find(f=>f.key==='status').werte;assert.ok(status('5').includes('zur Ausführung'));assert.ok(!status('5').includes('Endstand LPH 3'));assert.ok(status('').includes('Endstand LPH 3'),'ohne Angabe wie bisher');
  assert.deepEqual(C.schemaGespraech('planliste','5').properties.vorschlaege.items.properties.felder.properties.status.enum,['',...status('5')]);assert.match(C.anweisungen('gespraech','planliste','5'),/status = Status \(eine von: in Bearbeitung, Vorabzug, zur Abstimmung, zur Ausführung,/);
  const v=s=>({art:'neu',nr:0,fundstelle:'Mail',begruendung:'',felder:{...Object.fromEntries(C.feldListe('planliste','5').map(f=>[f.key,''])),titel:'Grundriss EG',status:s}}),d=(s,lph)=>C.pruefeVorschlaege({text:'',hinweise:[],vorschlaege:[v(s)]},{art:'planliste',zeilen:[],lph}).vorschlaege[0].daten.status;
  assert.equal(d('zur Ausführung','5'),'zur Ausführung');assert.equal(d('Endstand LPH 3','5'),undefined);assert.equal(d('Endstand LPH 3',''),'Endstand LPH 3');
  // Der Kern auf dem Server behält seinen Zustand: Die Angabe verstellt nichts für die nächste Anfrage.
  assert.ok(C.feldListe('planliste').find(f=>f.key==='status').werte.includes('Endstand LPH 3'));
  const ts=read('supabase/functions/office-dokumente-ai/index.ts');assert.match(ts,/const lph=\[dok\.meta\?\.lph,input\.lph\]/);assert.doesNotMatch(ts,/setzePlanschluessel/);
  for(const ruf of ['schemaGespraech(art,lph)','schemaVorschlaege(art,lph)','anweisungen(aufgabe,art,lph)','pruefeGespraech(a,{art,zeilen:alle,lph})','pruefeVorschlaege(a,{art,zeilen:alle,lph})'])assert.ok(ts.includes(ruf),ruf);
});
