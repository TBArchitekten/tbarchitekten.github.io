// Office · office_anleitung (07.12.2026): Agnes reads the Office's own guides on demand (engine from Window).
// Here: every guide the tool reads exists in this repo, and the real guides answer the questions it is meant for.
// If a guide is renamed or restructured, this test says so before the assistant stops finding it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {OFFICE_ANLEITUNGEN,anleitungAbschnitte,anleitungSuchen} from '../supabase/functions/_shared/office-tools.mjs';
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

// Die Anleitung Vergabe LPH 6 und 7 (19.12.2026) ist so gebaut, dass der Assistent sie lesen kann. In seine Liste
// (OFFICE_ANLEITUNGEN, Motor aus Window) kommt sie zuerst in Window; bis dahin prüft dieser Test sie mit demselben Leser.
test('die Anleitung Vergabe LPH 6 und 7 beantwortet Fragen zu Preisspiegel, Bindefrist und Schnittstellen',()=>{
  const s=OFFICE_ANLEITUNGEN.find(x=>x.id==='vergabe')||{id:'vergabe',titel:'Anleitung Vergabe LPH 6 und 7',pfad:'vergabe-hilfe.html'};
  assert.equal(s.pfad,'vergabe-hilfe.html');
  const teile=anleitungAbschnitte(read(s.pfad),s);
  const frage=(q,n=3)=>anleitungSuchen(teile,q,{max:n});
  assert.ok(frage('Was bedeutet Mischkalkulation im Preisspiegel?').some(x=>/#(preisspiegel|ps-hinweise|begriffe)$/.test(x.link)&&x.text.includes('Mischkalkulation')));
  assert.ok(frage('Wie lang ist die Bindefrist?').some(x=>x.text.includes('Bindefrist')));
  assert.ok(frage('Schnittstellen der LVs mit der Fachplanung prüfen').some(x=>/#lv-schnittstellen$/.test(x.link)));
  assert.ok(frage('Ein Angebot wird abgelehnt: passt nicht zu diesem LV').some(x=>x.text.includes('Ordnungszahlen')));
  assert.equal(teile[0].link.startsWith('https://tbarchitekten.github.io/vergabe-hilfe.html'),true);
});
