// Anleitung zum Planner LPH 5 (20.12.2026): was die Ausführungsplanung ist und jede Karte und jeder Prüfpunkt der
// Aufgabenbibliothek erklärt, verknüpft mit Muster-Planner, Karten im Projekt, Anleitung LPH 3 und Anleitung zum Terminplan.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {baue,daten,ZIEL,codesModul,CODES_ZIEL} from '../scripts/muster-lph5/build_anleitung.mjs';
import texte from '../scripts/muster-lph5/anleitung/de.mjs';
import {anleitungAbschnitte,anleitungSuchen} from '../supabase/functions/_shared/office-tools.mjs';
const require=createRequire(import.meta.url);
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const seite=read(ZIEL);
const bib=JSON.parse(read('app/data/muster-planner-lph5-v0.1.json'));
const karten=bib.buckets.flatMap(b=>b.tasks);
const ids=html=>new Set([...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]));

test('Die Seite ist aus Bibliothek und Erklärungen gebaut und aktuell (sonst: node scripts/muster-lph5/build_anleitung.mjs)',()=>{
  assert.equal(ZIEL,'planner-lph5-hilfe.html');
  assert.equal(seite,baue(texte,daten()),'planner-lph5-hilfe.html neu bauen');
  assert.doesNotMatch(seite,/\{\{[A-Z_]+\}\}/,'kein Platzhalter übrig');
});

test('Jede Karte und jeder Prüfpunkt steht mit Erklärung in der Anleitung; keine Erklärung ohne Prüfpunkt',()=>{
  assert.equal(karten.length,45);
  for(const k of karten){
    assert.ok(seite.includes('<article class="pl-karte" id="'+k.id+'">'),k.id);
    assert.ok(texte.karten[k.id]?.zweck,k.id+': Zweck fehlt');
    k.checkCodes.forEach((code,i)=>{
      assert.ok(seite.includes('<li id="'+code+'">'),code);
      const w=texte.karten[k.id].pp?.[code.slice(-2)];
      assert.ok(w!=null||k.checkBlocks[i],code+': Erklärung fehlt');
    });
    for(const nr of Object.keys(texte.karten[k.id].pp||{}))assert.ok(k.checkCodes.includes(k.id+'-'+nr),k.id+'-'+nr+' gibt es nicht');
  }
  for(const id of Object.keys(texte.karten))assert.ok(karten.some(k=>k.id===id),id+' gibt es nicht');
  // Jeder Baustein, den die Karten nutzen, ist erklärt.
  for(const b of new Set(karten.flatMap(k=>k.checkBlocks).filter(Boolean)))assert.ok(texte.bausteine[b]?.text&&seite.includes('id="baustein-'+b.toLowerCase()+'"'),b);
});

test('Teil I erklärt die LPH 5: Grundleistungen a) bis f) mit ihren Karten, Planläufe, Meilensteine M00 bis M09',()=>{
  for(const g of ['a','b','c','d','e','f']){
    const zeile=seite.slice(seite.indexOf('<tr id="hoai-'+g+'">'),seite.indexOf('</tr>',seite.indexOf('<tr id="hoai-'+g+'">')));
    assert.ok(zeile.length>20,g);
    for(const k of karten.filter(k=>k.hoai.includes(g)))assert.ok(zeile.includes('<a href="#'+k.id+'">'),g+') '+k.id);
  }
  for(const id of ['wozu','lph5','kette','abgaben','planlaeufe','form','felder','codes','alle-codes','kuerzel-listen','staende','bausteine','parameter','rollen','termine','meilensteine','erledigt','anschluss','begriffe','neu','quellen'])
    assert.ok(ids(seite).has(id),id);
  for(const ms of ['M00','M01','M02','M03','M04','M05','M06','M07','M08','M09'])assert.ok(seite.includes('<td><strong>'+ms+'</strong></td>'),ms);
  assert.match(seite,/Gebäudemodernisierungsgesetz \(bis Juli 2026 Gebäudeenergiegesetz\)/);
});

test('Gestaltung wie die anderen Anleitungen: Tokens und anleitung.css, Farben nur aus Tokens',()=>{
  assert.match(seite,/<link rel="stylesheet" href="\.\/shared\/minds-design-tokens\.css\?v=5">/);
  assert.match(seite,/<link rel="stylesheet" href="\.\/anleitung\.css\?v=office10">/);
  const stil=seite.slice(seite.indexOf('<style>'),seite.indexOf('</style>'));
  assert.doesNotMatch(stil,/#[0-9a-fA-F]{3,6}\b|rgb\(/,'Farben nur aus shared/minds-design-tokens.css');
  assert.match(seite,/<html lang="de">/);
});

test('Verknüpft: Muster-Planner, Karte im Projekt, Anleitung LPH 3 und Anleitung zum Terminplan, jeder Anker vorhanden',()=>{
  assert.match(seite,/<a class="a-back" href="\.\/muster-planner-lph5\.html">/);
  assert.match(read('app/task-detail.js'),/href="\.\.\/planner-lph5-hilfe\.html#'\+E\(officeInfo\.task_code\)\+'"/);
  assert.match(read('terminplan-hilfe.html'),/href="\.\/planner-lph5-hilfe\.html"/);
  const eigene=ids(seite),lph3=ids(read('planner-lph3-hilfe.html')),tp=ids(read('terminplan-hilfe.html'));
  for(const m of seite.matchAll(/href="#([^"]+)"/g))assert.ok(eigene.has(m[1]),'#'+m[1]);
  for(const m of seite.matchAll(/href="\.\/planner-lph3-hilfe\.html#([^"]+)"/g))assert.ok(lph3.has(m[1]),'LPH 3 #'+m[1]);
  for(const m of seite.matchAll(/href="\.\/terminplan-hilfe\.html#([^"]+)"/g))assert.ok(tp.has(m[1]),'Terminplan #'+m[1]);
  for(const f of ['vergabe-hilfe.html','planner-lph3-hilfe.html','terminplan-hilfe.html','muster-planner-lph5.html'])assert.ok(seite.includes('href="./'+f),f);
  // Codes in den Erklärungen sind Links: auf Karten hier, L3 in die Anleitung LPH 3.
  assert.match(seite,/<a href="#L5\.LDT\.1-04">L5\.LDT\.1-04<\/a>/);
  assert.match(seite,/<a href="\.\/planner-lph3-hilfe\.html#code-QUA">L3\.QUA\.2<\/a>/);
});

test('Öffentliches Repository: keine Projekt-, Kunden- oder Personennamen in der Anleitung',()=>{
  for(const name of ['Bernried','Nagy','Schönmeyer','Höhenweg','Reichenau','Schwarz','Nataliia','Yvonne','Antonia','Regina','Titus'])
    assert.ok(!seite.includes(name),'Name in der Anleitung: '+name);
});

test('Alle Codes: Tabelle und shared/codes-lph5.js aus der Bibliothek, aktuell; jeder Code in den Texten hat eine Bedeutung',()=>{
  assert.equal(CODES_ZIEL,'shared/codes-lph5.js');
  assert.equal(read(CODES_ZIEL),codesModul(daten()),'shared/codes-lph5.js neu bauen (node scripts/muster-lph5/build_anleitung.mjs)');
  const C=require('../shared/codes-lph5.js'),C3=require('../shared/codes-lph3.js'),I=ids(seite);
  for(const r of bib.results)assert.ok(I.has('code-'+r.code),'Zeile für '+r.code);
  for(const b of bib.buckets)assert.ok(seite.includes('<td><strong><a href="#'+b.id+'">'+b.id+'</a></strong></td>'),'Abgabe '+b.id);
  const alles=JSON.stringify(texte)+JSON.stringify(karten);
  for(const c of new Set(alles.match(/\bL5\.[A-Z0-9]{2,3}(?:\.[A-Z0-9]{1,3})?(?:-\d{2})?\b/g)||[]))assert.ok(C.bedeutung(c)&&I.has(C.anker(c)),c);
  for(const c of new Set(alles.match(/\bL3\.[A-Z0-9]{2,3}(?:\.[A-Z0-9]{1,3})?(?:-\d{2})?\b/g)||[]))assert.ok(C3.bedeutung(c),c);
  assert.equal(C.bedeutung('L5.GRU.1'),'Karte «Grundrisse 1:50 · Arbeitsstand 01»');
  assert.equal(C.bedeutung('L5.GRU.1-03'),'Prüfpunkt 03 der Karte «Grundrisse 1:50 · Arbeitsstand 01»');
  assert.equal(C.bedeutung('L5.GRU.1-40'),'','einen solchen Prüfpunkt gibt es nicht');
  assert.equal(C.bedeutung('L5.GRU'),'Grundrisse 1:50');assert.equal(C.anker('L5.GRU'),'code-GRU');
  assert.equal(C.bedeutung('L5.A5'),'Abgabe A5 · Planlauf 02 und Prüfung durch den Auftraggeber');assert.equal(C.anker('L5.A5'),'A5');
  assert.equal(C.anker('L5.A2.PRF-06'),'L5.A2.PRF-06');
  assert.deepEqual(C.finde('Leitdetails (L5.LDT.1); L5.A3 und L3.KLA. L5.LDT.12 xL5.LDT.1 L5.A1.AUS-03'),['L5.LDT.1','L5.A3','L5.A1.AUS-03']);
  assert.equal(C.verlinke('L5.A3','./'),'<a class="lph5-code" href="./planner-lph5-hilfe.html#A3" target="_blank" rel="noopener" title="L5.A3: Abgabe A3 · Planlauf 01 · Fachbeiträge koordinieren">L5.A3</a>');
});

test('Karten im Projekt laden die Codes der LPH 5 und verlinken jede Bibliothek auf ihre Anleitung',()=>{
  const index=read('app/index.html'),detail=read('app/task-detail.js');
  const c3=index.indexOf('../shared/codes-lph3.js?v=1'),c5=index.indexOf('../shared/codes-lph5.js?v=1'),karte=index.indexOf('./task-detail.js?v=office12');
  assert.ok(c3>0&&c5>c3&&c5<karte,'vor der Karte geladen');
  assert.match(detail,/\{vorsatz:'L5\.',modul:\(\)=>window\.TBA_LPH5_CODES,seite:'planner-lph5-hilfe\.html',/);
  assert.match(detail,/href="\.\.\/planner-lph5-hilfe\.html#alle-codes" target="_blank" rel="noopener">Alle Codes erklärt ›<\/a>/);
  assert.match(detail,/'<li><a href="\.\.\/'\+b\.seite\+'#'\+E\(b\.C\.anker\(c\)\)\+'" target="_blank" rel="noopener">'/);
});

// Der Assistent liest die Anleitungen mit anleitungAbschnitte und anleitungSuchen (Motor aus Window); die Anleitung LPH 5
// steht seit 20.12.2026 in seiner Liste (anleitungen.json). Dieser Test prüft sie mit demselben Leser.
test('Die Anleitung LPH 5 beantwortet Fragen zu einem Prüfpunkt und zu den Planläufen',()=>{
  const s={id:'planner-lph5',titel:'Anleitung Planner LPH 5 (Karten, Prüfpunkte, Codes)',pfad:'planner-lph5-hilfe.html'};
  const teile=anleitungAbschnitte(seite,s);
  const pp=anleitungSuchen(teile,'Hilf mir mit L5.GRU.1-03',{max:2});
  assert.deepEqual(pp.map(x=>x.titel),['L5.GRU.1-03','L5.GRU.1']);
  assert.equal(pp[0].link,'https://tbarchitekten.github.io/planner-lph5-hilfe.html#L5.GRU.1-03');
  assert.ok(anleitungSuchen(teile,'Planläufe der Ausführungsplanung',{max:5}).some(x=>/#planlaeufe$/.test(x.link)));
  const mwp=anleitungSuchen(teile,'Wer prüft die Montagepläne der Firmen?',{max:5});
  assert.equal(mwp[0].titel,'Montagepläne der Firmen prüfen');assert.ok(mwp.some(x=>x.link.endsWith('#L5.MWP.1')));
});
