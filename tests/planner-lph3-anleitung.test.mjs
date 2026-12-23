// Anleitung zum Planner LPH 3 (01.12.2026): jede Karte und jeder Prüfpunkt der Aufgabenbibliothek erklärt,
// verknüpft mit Muster-Planner, Karten im Projekt und der Anleitung zum Terminplan.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {baue,daten,ZIEL,codesModul,CODES_ZIEL} from '../scripts/muster-lph3/build_anleitung.mjs';
import {createRequire} from 'node:module';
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
  assert.match(seite,/<link rel="stylesheet" href="\.\/anleitung\.css\?v=office11">/);
  const stil=seite.slice(seite.indexOf('<style>'),seite.indexOf('</style>'));
  assert.doesNotMatch(stil,/#[0-9a-fA-F]{3,6}\b|rgb\(/,'Farben nur aus shared/minds-design-tokens.css');
  assert.match(seite,/<html lang="de">/);
});

test('Verknüpft: Muster-Planner, Karte im Projekt, Anleitung zum Terminplan und zurück',()=>{
  // Seit 07.12.2026 ein eigenes Werkzeug; die Anleitung steht in der Leiste des Musters und an jeder Karte.
  assert.match(read('app/shell.js'),/id="officeToolsMusterPlanner" aria-label="Muster-Planner öffnen"/);
  // Seit dem Muster LPH 5 (20.12.2026) steht die Anleitung je Phase in MUSTER_PLANNER (hilfe); die Leiste baut musterHilfe().
  assert.match(read('app/work.js'),/LPH3:\{[^}]*hilfe:'planner-lph3-hilfe\.html',codes:'L3'\}/);
  assert.match(read('app/work.js'),/'<a href="\.\.\/'\+M\.hilfe\+'" class="work-muster-return" title="Jede Karte und jeder Prüfpunkt erklärt">Anleitung<\/a>'/);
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

// Alle Codes (Gari, 06.12.2026): eine Tabelle in der Anleitung, aus der Bibliothek gebaut; Karten und Listen verlinken
// ihre Codes dorthin über shared/codes-lph3.js (aus derselben Bibliothek).
test('Alle Codes: Tabelle und shared/codes-lph3.js aus der Bibliothek, aktuell; jedes Objekt hat seine Zeile',()=>{
  assert.equal(read(CODES_ZIEL),codesModul(daten()),'shared/codes-lph3.js neu bauen (node scripts/muster-lph3/build_anleitung.mjs)');
  const ids=new Set([...seite.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]));
  for(const id of ['alle-codes','kuerzel-listen','kuerzel-disziplinen','kuerzel-zustaendigkeit','kuerzel-planarten'])assert.ok(ids.has(id),id);
  for(const r of bib.results)assert.ok(ids.has('code-'+r.code),'Zeile für '+r.code);
  assert.ok(ids.has('code-PLA'),'Karte ohne eigenes Ergebnis (L3.PLA.3)');
  for(const b of bib.buckets)assert.ok(seite.includes('<td><strong><a href="#'+b.id+'">'+b.id+'</a></strong></td>'),'Abgabe '+b.id);
  // Die Kürzel der Listen kommen aus projektdokumente-kern.js, nicht kopiert.
  assert.match(seite,/<dt>TWP<\/dt><dd lang="de">Tragwerksplanung<\/dd>/);
  assert.match(seite,/<dt>K<\/dt><dd lang="de">koordiniert und integriert<\/dd>/);
  assert.match(seite,/<dt>GR<\/dt><dd lang="de">Grundriss<\/dd>/);
});

test('Jeder Code in Karten und Listen hat eine Bedeutung und führt an eine Stelle der Anleitung',()=>{
  const C=createRequire(import.meta.url)('../shared/codes-lph3.js');
  const ids=new Set([...seite.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]));
  const quellen={karten:JSON.stringify(karten),kern:read('projektdokumente-kern.js'),vorlagen:read('projektdokumente-vorlagen.js'),
    texte:read('projektdokumente-texte.js'),phasenwechsel:read('phasenwechsel-kern.js'),projektstart:read('projektstart.html'),listen:read('projektdokumente.js')};
  // Der Projektstartvermerk nennt bei P-MUS seit 07.12.2026 nicht mehr die frühere Karte L3.MUS.1 (Gari: «sí, cámbialo»).
  const BEKANNT=new Set();
  for(const [name,t] of Object.entries(quellen)){
    for(const c of C.finde(t))assert.ok(ids.has(C.anker(c)),name+': '+c+' → #'+C.anker(c));
    const roh=[...new Set(t.match(/\bL3\.[A-Z0-9]{2,3}(?:\.[A-Z0-9]{1,3})?(?:-\d{2})?\b/g)||[])];
    assert.deepEqual(roh.filter(c=>!C.bedeutung(c)&&!BEKANNT.has(c)),[],name+': Codes ohne Bedeutung');
  }
  assert.equal(C.bedeutung('L3.BTK.1'),'Karte «Aufbauvorgaben für die Bauphysik festlegen»');
  assert.equal(C.bedeutung('L3.BTK.1-07'),'Prüfpunkt 07 der Karte «Aufbauvorgaben für die Bauphysik festlegen»');
  assert.equal(C.anker('L3.BTK.1-06'),'L3.BTK.1-06','gestrichen: der Anker bleibt');
  assert.equal(C.bedeutung('L3.BTK.1-40'),'','einen solchen Prüfpunkt gibt es nicht');
  assert.equal(C.bedeutung('L3.KLA'),'Klärungsliste Koordination mit Protokollen');assert.equal(C.anker('L3.KLA'),'code-KLA');
  assert.equal(C.bedeutung('L3.GRU.3'),'Grundrisse · Endstand LPH 3');assert.equal(C.anker('L3.GRU.3'),'code-GRU');
  assert.equal(C.bedeutung('L3.A3'),'Abgabe A3 · Koordination & Entscheidungsvorlage');assert.equal(C.anker('L3.A3'),'A3');
  assert.deepEqual(C.finde('Aufbauvorgaben (L3.BTK.1); L3.ENV · L3.A3. L3.BTK.12 xL3.BTK.1 L3.GRU.2-3 L3.A1.AUS-03'),['L3.BTK.1','L3.ENV','L3.A3','L3.A1.AUS-03']);
  assert.equal(C.verlinke('L3.ENV · L3.A3','./'),'<a class="lph3-code" href="./planner-lph3-hilfe.html#code-ENV" target="_blank" rel="noopener" title="L3.ENV: Entscheidungsvorlage">L3.ENV</a> · '+
    '<a class="lph3-code" href="./planner-lph3-hilfe.html#A3" target="_blank" rel="noopener" title="L3.A3: Abgabe A3 · Koordination &amp; Entscheidungsvorlage">L3.A3</a>');
});

test('Karten und Listen laden die Codes und zeigen sie mit Bedeutung',()=>{
  const index=read('app/index.html'),detail=read('app/task-detail.js'),pd=read('projektdokumente.js'),pdh=read('projektdokumente.html');
  assert.ok(index.indexOf('../shared/codes-lph3.js?v=1')>0&&index.indexOf('../shared/codes-lph3.js?v=1')<index.indexOf('./task-detail.js?v=office12'),'vor der Karte geladen');
  assert.ok(pdh.indexOf('./shared/codes-lph3.js?v=1')>0&&pdh.indexOf('./shared/codes-lph3.js?v=1')<pdh.indexOf('./projektdokumente.js?v='),'vor den Listen geladen');
  assert.match(detail,/codeVerweise\(t,officeInfo,checklist\)\+/);
  assert.match(detail,/<strong>Codes in dieser Karte<\/strong>/);
  assert.match(detail,/href="\.\.\/planner-lph3-hilfe\.html#alle-codes" target="_blank" rel="noopener">Alle Codes erklärt ›<\/a>/);
  for(const s of ["codesLink(code)","codesLink(doc.code)","codesLink('L3.ENV.1')","codesLink('L3.MAP.1')","codesLink(b.text)","codesLink(projektName()+' · '+doc.untertitel)"])
    assert.ok(pd.includes(s),s);
  assert.match(pd,/const codesLink=t=>window\.TBA_LPH3_CODES\?window\.TBA_LPH3_CODES\.verlinke\(esc\(t\),'\.\/'\):esc\(t\);/);
  // Im Muster-Planner neben «Anleitung» der Sprung zur Tabelle (musterHilfe, für jede Phase mit Anleitung).
  assert.match(read('app/work.js'),/'<a href="\.\.\/'\+M\.hilfe\+'#alle-codes" class="work-muster-return" title="Alle Codes \('\+M\.codes\+'\.…\) mit Bedeutung und Karte">Codes<\/a>'/);
});
