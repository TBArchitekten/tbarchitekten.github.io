// Office · office_anleitung (07.12.2026): Agnes reads the Office's own guides on demand (engine from Window).
// Here: every guide the tool reads exists in this repo, and the real guides answer the questions it is meant for.
// If a guide is renamed or restructured, this test says so before the assistant stops finding it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {OFFICE_ANLEITUNGEN,anleitungAbschnitte,anleitungSuchen,anleitungenAusListe} from '../supabase/functions/_shared/office-tools.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('every guide the assistant reads is published from this repo',()=>{
  assert.ok(OFFICE_ANLEITUNGEN.length>=9);
  for(const s of OFFICE_ANLEITUNGEN)assert.ok(existsSync(new URL('../'+s.pfad,import.meta.url)),s.pfad);
});

test('the real guides answer: the coding of the Planner, a Prüfpunkt by its code, the Terminplan',()=>{
  const alle=OFFICE_ANLEITUNGEN.flatMap(s=>anleitungAbschnitte(read(s.pfad),s));
  const titel=(frage,n=3)=>anleitungSuchen(alle,frage,{max:n}).map(x=>x.titel);
  assert.ok(titel('Was bedeutet die Codierung im Planner?').includes('Codes lesen'));
  assert.ok(titel('¿Qué significa la codificación del Planner?').includes('Codes lesen'));
  const pp=anleitungSuchen(alle,'Hilf mir mit L3.PSV.1-02',{max:2});
  assert.deepEqual(pp.map(x=>x.titel),['L3.PSV.1-02','L3.PSV.1']);
  assert.equal(pp[0].link,'https://tbarchitekten.github.io/planner-lph3-hilfe.html#L3.PSV.1-02');
  assert.ok(anleitungSuchen(alle,'Meilenstein im Terminplan verschieben',{max:3}).every(x=>x.seite==='Anleitung Terminplan'));
});

// Die Anleitung Vergabe LPH 6 und 7 (19.12.2026) liest der Assistent seit 20.12.2026 (anleitungen.json und die Liste
// des Motors); dieser Test prüft sie mit demselben Leser.
test('die Anleitung Vergabe LPH 6 und 7 beantwortet Fragen zu Preisspiegel, Bindefrist und Schnittstellen',()=>{
  const s=OFFICE_ANLEITUNGEN.find(x=>x.id==='vergabe');
  assert.equal(s.pfad,'vergabe-hilfe.html');
  const teile=anleitungAbschnitte(read(s.pfad),s);
  const frage=(q,n=3)=>anleitungSuchen(teile,q,{max:n});
  assert.ok(frage('Was bedeutet Mischkalkulation im Preisspiegel?').some(x=>/#(preisspiegel|ps-hinweise|begriffe)$/.test(x.link)&&x.text.includes('Mischkalkulation')));
  assert.ok(frage('Wie lang ist die Bindefrist?').some(x=>x.text.includes('Bindefrist')));
  assert.ok(frage('Schnittstellen der LVs mit der Fachplanung prüfen').some(x=>/#lv-schnittstellen$/.test(x.link)));
  assert.ok(frage('Ein Angebot wird abgelehnt: passt nicht zu diesem LV').some(x=>x.text.includes('Ordnungszahlen')));
  assert.equal(teile[0].link.startsWith('https://tbarchitekten.github.io/vergabe-hilfe.html'),true);
});

// 20.12.2026 (Gari: «Agnes debería (¡) poder leer todos los Anleitungen que hay»): die Liste der Anleitungen liegt im
// Office (anleitungen.json), der Motor liest sie. Wer eine Anleitung ins Repo legt und sie dort nicht einträgt, merkt es hier.
const LISTE=JSON.parse(read('anleitungen.json'));
// Was in docs/ keine Anleitung ist, steht hier mit Grund.
const KEINE_ANLEITUNG=new Map([
  ['docs/BITACORA.md','Verlauf der Änderungen'],
  ['docs/ESTADO.md','Stand für die Entwicklung'],
  ['docs/ESTADO-HISTORIAL.md','Stand für die Entwicklung bis 07.12.2026'],
  ['docs/ROMY-WINDOW-PARITY-ACCEPTANCE.md','Abnahme des Motors'],
  ['docs/TERMINPLAN-PLANNER-INTEGRATION-v0.1.md','Studie, so nicht gebaut'],
  ['docs/OFFICE-CONNECTOR.md','Zugang eines Assistenten außerhalb des Office, nicht Teil des Handbuchs'],
  ['docs/OFFICE-MUSTER-CONNECTOR.md','Zugang zu den Mustern von außen, nicht Teil des Handbuchs'],
  ...['0.1','0.2','0.3','0.4','0.5','0.6','0.7'].map(v=>['docs/TERMINPLAN-ASSISTENT-v'+v+'.md','ersetzt durch v0.8'])
]);

test('anleitungen.json: jede Anleitung des Repos steht darin, ist lesbar und besteht die Prüfung des Motors',()=>{
  const liste=anleitungenAusListe(LISTE);
  assert.equal(LISTE.version,1);
  assert.equal(liste.length,LISTE.anleitungen.length,'der Motor verwirft keinen Eintrag');
  assert.equal(liste[0].id,'system','«So arbeitet das Office» zuerst');
  const pfade=new Set(liste.map(s=>s.pfad));
  for(const s of liste){
    assert.ok(existsSync(new URL('../'+s.pfad,import.meta.url)),s.pfad);
    assert.ok(anleitungAbschnitte(read(s.pfad),s).length>=3,s.pfad+' hat Abschnitte');
  }
  const hilfe=readdirSync(new URL('../',import.meta.url)).filter(f=>f.endsWith('-hilfe.html'));
  assert.ok(hilfe.length>=5);
  for(const f of hilfe)assert.ok(pfade.has(f),f+' fehlt in anleitungen.json');
  for(const f of readdirSync(new URL('../docs/',import.meta.url)).filter(f=>f.endsWith('.md'))){
    const p='docs/'+f;
    assert.ok(pfade.has(p)||KEINE_ANLEITUNG.has(p),p+' fehlt in anleitungen.json (oder gehört mit Grund in KEINE_ANLEITUNG)');
    assert.ok(!(pfade.has(p)&&KEINE_ANLEITUNG.has(p)),p+' steht in beiden');
  }
  // Die Rückfall-Liste des Motors nennt noch die beiden Zugänge von außen; sie gilt nur, wenn sich anleitungen.json nicht lesen lässt.
  for(const s of OFFICE_ANLEITUNGEN)if(!KEINE_ANLEITUNG.has(s.pfad))assert.equal(liste.find(x=>x.id===s.id)?.pfad,s.pfad,'Rückfall-Liste des Motors: '+s.id);
});

test('die neuen Anleitungen antworten: wie das Office zusammenhängt, was der Assistent nicht liest, Codes der LPH 5, Pages',()=>{
  const alle=anleitungenAusListe(LISTE).flatMap(s=>anleitungAbschnitte(read(s.pfad),s));
  const such=(q,n=3)=>anleitungSuchen(alle,q,{max:n});
  assert.ok(such('Wie kommt etwas ins Projektwissen?').some(x=>x.titel==='Wege ins Projektwissen'));
  assert.ok(such('Was liest der Assistent nicht?').some(x=>x.titel==='Was der Assistent nicht liest'));
  // Seit dem 20.12.2026 liest er die Werkzeuge eines Projekts (read_project_werkzeug).
  assert.ok(such('Liest der Assistent die Vorgänge des Terminplans und die Kostenberechnung?').some(x=>x.titel==='Was der Assistent liest'));
  assert.ok(such('Was läuft im Office ohne Zutun, nachts?').some(x=>x.titel==='Was ohne Zutun läuft'));
  assert.ok(such('Was kann das Office nicht?').some(x=>x.titel==='Was das Office nicht abdeckt'));
  const l5=such('Hilf mir mit L5.GRL.1-02',2);
  assert.deepEqual(l5.map(x=>x.titel),['L5.GRL.1-02','L5.GRL.1']);
  assert.equal(l5[0].link,'https://tbarchitekten.github.io/planner-lph5-hilfe.html#L5.GRL.1-02');
  assert.equal(such('Was ist L5.A5.AUS?',1)[0].titel,'L5.A5.AUS');
  assert.ok(such('Was sieht die Bauherrschaft in Pages?',5).some(x=>/docs\/(PAGES|OFFICE-SYSTEM)\.md$/.test(x.link)));
  for(const t of anleitungAbschnitte(read('docs/OFFICE-SYSTEM.md'),liste0()))assert.ok(t.text.length<=1800,'Abschnitt «'+t.titel+'» passt in einen Treffer');
});
const liste0=()=>anleitungenAusListe(LISTE)[0];

// Lücke 8 der Systemkarte (20.12.2026, Edgar: «6 herramientas no tienen ninguna Anleitung»): Listen und Projektstart,
// Mustermappe, Produktbibliothek, Herstellerkatalog, Controlling und Phasenwechsel haben je eine Anleitung, die der
// Assistent findet, wenn jemand fragt, wie man damit arbeitet.
test('die sechs neuen Anleitungen: der Assistent findet sie mit den Fragen aus dem Büro',()=>{
  const alle=anleitungenAusListe(LISTE).flatMap(s=>anleitungAbschnitte(read(s.pfad),s));
  const quelle=(frage,n=3)=>anleitungSuchen(alle,frage,{max:n}).map(x=>x.link.replace(/^https:\/\/tbarchitekten\.github\.io\//,'').replace(/#.*$/,''));
  for(const [frage,pfad] of [
    ['Wie lege ich die Klärungsliste aus der Bürovorlage an?','docs/LISTEN-PROJEKTSTART.md'],
    ['Wer darf in der Entscheidungsliste «entschieden» setzen?','docs/LISTEN-PROJEKTSTART.md'],
    ['Wie füge ich in der Mustermappe eine Position hinzu?','docs/MUSTERMAPPE.md'],
    ['Wie nehme ich ein Datenblatt in die Produktbibliothek auf?','docs/PRODUKTBIBLIOTHEK.md'],
    ['Wie trage ich im Herstellerkatalog einen Kontakt ein?','docs/HERSTELLERKATALOG.md'],
    ['Wer sieht im Controlling die Gehälter?','docs/CONTROLLING.md'],
    ['Wie erfasse ich eine Zahlung im Controlling?','docs/CONTROLLING.md'],
    ['Welche Schritte hat der Phasenwechsel?','docs/PHASENWECHSEL.md']
  ])assert.ok(quelle(frage).includes(pfad),frage+' → '+quelle(frage).join(', '));
  for(const p of ['docs/LISTEN-PROJEKTSTART.md','docs/MUSTERMAPPE.md','docs/PRODUKTBIBLIOTHEK.md','docs/HERSTELLERKATALOG.md','docs/CONTROLLING.md','docs/PHASENWECHSEL.md']){
    const t=read(p);
    assert.doesNotMatch(t,/\bGari\b/,p+': im Büro heißt er Edgar');
    for(const a of anleitungAbschnitte(t,{id:'x',titel:'x',pfad:p}))assert.ok(a.text.length<=1800,p+' · «'+a.titel+'» passt in einen Treffer');
  }
});
