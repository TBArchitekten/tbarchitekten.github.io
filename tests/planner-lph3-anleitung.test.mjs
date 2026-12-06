// Anleitung zum Planner LPH 3 (01.12.2026): jede Karte und jeder Prüfpunkt der Aufgabenbibliothek erklärt,
// verknüpft mit Muster-Planner, Karten im Projekt und der Anleitung zum Terminplan.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {baue,daten,ZIEL} from '../scripts/muster-lph3/build_anleitung.mjs';
import texte from '../scripts/muster-lph3/anleitung/de.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const seite=read(ZIEL);
const bib=JSON.parse(read('app/data/muster-planner-lph3-v0.3.json'));
const karten=bib.buckets.flatMap(b=>b.tasks);

test('Die Seite ist aus Bibliothek und Erklärungen gebaut und aktuell (sonst: node scripts/muster-lph3/build_anleitung.mjs)',()=>{
  assert.equal(seite,baue(texte,daten()),'planner-lph3-hilfe.html neu bauen');
});

test('Jede Karte und jeder Prüfpunkt steht mit Erklärung in der Anleitung; gestrichene Prüfpunkte bleiben sichtbar',()=>{
  assert.equal(karten.length,52);
  for(const k of karten){
    assert.ok(seite.includes('<article class="pl-karte" id="'+k.id+'">'),k.id);
    assert.ok(texte.karten[k.id]?.zweck,k.id+': Zweck fehlt');
    k.checkCodes.forEach((code,i)=>{
      assert.ok(seite.includes('<li id="'+code+'">'),code);
      const w=texte.karten[k.id].pp?.[code.slice(-2)];
      assert.ok(w!=null||k.checkBlocks[i],code+': Erklärung fehlt');
    });
    // Keine Erklärung für Prüfpunkte, die es nicht gibt.
    for(const nr of Object.keys(texte.karten[k.id].pp||{}))assert.ok(k.checkCodes.includes(k.id+'-'+nr),k.id+'-'+nr+' gibt es nicht');
  }
  for(const id of Object.keys(texte.karten))assert.ok(karten.some(k=>k.id===id),id+' gibt es nicht');
  for(const code of Object.keys(bib.retired.pruefpunkte))assert.ok(seite.includes('<li id="'+code+'" class="pl-weg">'),code);
});

test('Gestaltung wie die anderen Anleitungen: Tokens und anleitung.css, Farben nur aus Tokens',()=>{
  assert.match(seite,/<link rel="stylesheet" href="\.\/shared\/minds-design-tokens\.css\?v=5">/);
  assert.match(seite,/<link rel="stylesheet" href="\.\/anleitung\.css\?v=office8">/);
  const stil=seite.slice(seite.indexOf('<style>'),seite.indexOf('</style>'));
  assert.doesNotMatch(stil,/#[0-9a-fA-F]{3,6}\b|rgb\(/,'Farben nur aus shared/minds-design-tokens.css');
  assert.match(seite,/<html lang="de">/);
});

test('Verknüpft: Muster-Planner, Karte im Projekt, Anleitung zum Terminplan und zurück',()=>{
  // Seit 07.12.2026 ein eigenes Werkzeug; die Anleitung steht in der Leiste des Musters und an jeder Karte.
  assert.match(read('app/shell.js'),/id="officeToolsMusterPlanner" aria-label="Muster-Planner öffnen"/);
  assert.match(read('app/work.js'),/<a href="\.\.\/planner-lph3-hilfe\.html" class="work-muster-return"/);
  assert.match(read('app/task-detail.js'),/href="\.\.\/planner-lph3-hilfe\.html#'\+E\(officeInfo\.task_code\)\+'"/);
  assert.match(read('terminplan-hilfe.html'),/href="\.\/planner-lph3-hilfe\.html"/);
  assert.match(seite,/href="\.\/terminplan-hilfe\.html"/);
  assert.match(seite,/href="\.\/muster-planner\.html"/);
  // Die Muster-Vorschau trägt die echten Prüfpunkt-Codes, wie die Karten im Projekt.
  assert.match(read('app/work.js'),/id:\(t\.checkCodes\|\|\[\]\)\[j\]\|\|t\.id\+'-check-'\+j/);
});

test('Termine und Meilensteine kommen aus dem Muster-Terminplan; M01 mit dem neuen Namen',()=>{
  assert.match(seite,/<strong>M01<\/strong> Vorläufige Planungsgrundlagen an die Fachplaner übermittelt \(beauftragte und angefragte\)/);
  for(const ms of ['M00','M00A','M01','M02','M03','M04','M05','M06','M07','M08','M08A','M09','M10','M11'])
    assert.ok(seite.includes('<td><strong>'+ms+'</strong></td>'),ms);
  assert.doesNotMatch(seite,/\{\{[A-Z]+\}\}/,'kein Platzhalter übrig');
});

test('Öffentliches Repository: keine Projekt-, Kunden- oder Personennamen in der Anleitung',()=>{
  for(const name of ['Bernried','Nagy','Schönmeyer','Höhenweg','Reichenau','Nataliia','Yvonne','Antonia','Regina','Titus'])
    assert.ok(!seite.includes(name),'Name in der Anleitung: '+name);
});
