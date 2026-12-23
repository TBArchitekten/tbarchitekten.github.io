// TBA Office · Aufgabenbibliothek LPH 6 und 7 im Muster-Planner (19.12.2026): Daten aus dem Skript, Codes, Prüfpunkte,
// jede Grundleistung und jeder Vorgang des Vergabeterminplans mit einer Karte, Ansicht im Planner von Work.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const V=require('../vergabe.js');
const {bibliothek,BUCKETS,SCHRITTE_GRUNDLAGEN,pruefen}=await import('../scripts/lph67-bibliothek/bibliothek.mjs');
const {MUSTER}=await import('../scripts/vergabe/muster.mjs');
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const daten=JSON.parse(read('app/data/muster-planner-lph67-v0.1.json'));

test('Daten des Muster-Planners gleich dem Skript (nie von Hand); alle Prüfungen der Bibliothek bestanden',()=>{
  assert.deepEqual(daten,JSON.parse(JSON.stringify(bibliothek({schritteVergabe:V.SCHRITTE}))));
  assert.equal(daten.phase,'LPH6');assert.equal(daten.draft,true);assert.match(daten.version,/^0\.1/);
  assert.ok(daten.validation.length>=8);
  for(const v of daten.validation)assert.equal(v.result,'OK',v.check+': '+v.detail);
  assert.equal(daten.buckets.length,6);
  assert.equal(daten.buckets.reduce((n,b)=>n+b.tasks.length,0),24);
  for(const b of daten.buckets){assert.equal(b.kind,'Schritt');assert.ok(b.gate&&b.summary&&b.plannerDescription)}
});

test('Karten: Codes, Prüfpunkte mit Codes, HOAI als Label, Bezug zum Vergabeterminplan',()=>{
  const karten=daten.buckets.flatMap(b=>b.tasks);
  for(const t of karten){
    assert.match(t.id,/^L[67]\.[A-Z]{3}\.\d$/);
    assert.equal(t.checkCodes.length,t.checks.length);
    t.checkCodes.forEach((c,i)=>assert.equal(c,t.id+'-'+String(i+1).padStart(2,'0')));
    assert.deepEqual(t.labels,t.hoai.map(h=>'LPH '+h));
    assert.ok(t.psp.length===t.schritte.length&&t.psp.every(p=>/^(00\.0[1-5]|je VE: .+)$/.test(p)),t.id);
    assert.equal(t.schedule.jeVergabeeinheit,!t.schritte.every(s=>SCHRITTE_GRUNDLAGEN.includes(s)));
    // L6 ist die Vorbereitung, L7 die Mitwirkung: die HOAI-Angaben passen zur Phase des Codes (Fachplanung: 6 c und 7 a).
    if(t.id.startsWith('L7.'))assert.ok(t.hoai.every(h=>h.startsWith('7')),t.id);
  }
  // Jeder Vorgang des Büros, den der Muster-Vergabeterminplan kennt, hat eine Karte, und jede Karte nennt nur solche.
  const imPlan=new Set(MUSTER.tasks.map(t=>t.schritt).filter(Boolean));
  for(const t of karten)for(const s of t.schritte)assert.ok(imPlan.has(s),t.id+' → '+s);
  for(const s of imPlan)if(!['entscheidung','baubeginn','bezug'].includes(s))assert.ok(karten.some(t=>t.schritte.includes(s)),'ohne Karte: '+s);
  // Grundleistungen: alle 14, jede mindestens einmal.
  const hoai=new Set(karten.flatMap(t=>t.hoai));
  assert.equal(hoai.size,14);
  // Prüfpunkte ohne Namen von Firmen, Marken oder Projekten; keine Beträge.
  const text=JSON.stringify(daten);
  assert.doesNotMatch(text,/\d+[.,]\d{2}\s*€|EUR\s*\d/);
});

test('Prüfungen der Bibliothek erkennen Fehler',()=>{
  const kaputt=JSON.parse(JSON.stringify(BUCKETS));
  kaputt[0].tasks[0].id='L6.X.1';kaputt[1].tasks[0].schritte=['gibtsnicht'];kaputt[5].tasks=kaputt[5].tasks.filter(t=>t.id!=='L7.AUF.1');
  const v=pruefen(kaputt,{schritteVergabe:V.SCHRITTE});
  const fehler=v.filter(x=>x.result!=='OK').map(x=>x.check);
  assert.ok(fehler.some(f=>/formgerecht/.test(f)));
  assert.ok(fehler.some(f=>/bekannte Vorgänge/.test(f)));
  assert.ok(fehler.some(f=>/Grundleistung/.test(f)),'7 h fehlt ohne die Karte L7.AUF.1');
});

test('Ansicht im Planner von Work: eigene Seite, Werkzeugkarte, Phase LPH6, ohne Anleitung der LPH 3',()=>{
  const html=read('muster-planner-lph67.html'),work=read('app/work.js'),shell=read('app/shell.js'),op=read('app/office-projects.js');
  assert.match(html,/location\.replace\('\.\/app\/#section=work&muster=LPH6'\)/);
  assert.match(work,/LPH6:\{titel:'Muster-Planner · LPH 6 und 7',kurz:'Muster LPH 6 und 7',key:'__muster_lph67__',daten:'\.\/data\/muster-planner-lph67-v0\.1\.json\?v=lph67-01',art:'Schritt'\}/);
  assert.match(work,/source\.phase!==phase\|\|source\.draft!==true/);
  // Ohne Anleitung der LPH 3 (seit 20.12.2026: der Eintrag LPH6 hat keine «hilfe», musterHilfe() gibt dann nichts aus).
  assert.match(work,/function musterHilfe\(phase\)\{\n  const M=MUSTER_PLANNER\[phase\|\|'LPH3'\];if\(!M\?\.hilfe\)return '';/);
  assert.match(work,/\(musterHilfe\(musterPhase\(\)\)\)/);
  assert.match(work,/musterPhase\(\)==='LPH6'\?'Schritt der Vergabe':'Abgabe \/ Planungspaket'/);
  // Seit 22.12.2026 in der Liste hinter der einen Karte «Muster-Planner» (office-werkzeug.test.mjs prüft die Zahlen).
  assert.match(shell,/id="officeToolsMusterPlanner"/);assert.match(op,/phase:'LPH 6 und 7',seite:'muster-planner-lph67\.html'/);
  const doc=read('docs/LPH67-AUFGABENBIBLIOTHEK.md')+read('docs/technik/LPH67-AUFGABENBIBLIOTHEK.md');
  for(const s of ['scripts/lph67-bibliothek/bibliothek.mjs','L6.VTP.1','L7.KAN.1','HOAI','keine Rechtsberatung'])assert.ok(doc.includes(s),s);
});
