// Vorschriften im Projekt (26.12.2026): «Baurecht» ist ein Abschnitt jedes Projekts, was fehlt, steht mit seinem Ort da, die Themen einer Phase kommen aus
// ihren Karten, und was die anderen Angaben zum Projekt schon sagen, fragt die Seite nicht noch einmal. Das Verhalten prüfen office-vorschriften-pruefen
// und office-braucht-sie im Browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),lies=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const T=require('../vorschriften-themen.js'),K=require('../vorschriften-kern.js'),P=require('../vorschriften-pruefen.js'),Z=require('../karten-zuordnung.js'),A=require('../projektangaben-kern.js');

test('Die Themen einer Phase sind die ihrer Karten im Planner, in der Reihenfolge der Arbeit',()=>{
  const je={LPH2:new Set(),LPH3:new Set(),LPH5:new Set(),LPH6:new Set()};
  for(const [code,k] of Object.entries(Z.KARTEN)){if(!k.v)continue;const n=/^L(\d)/.exec(code)?.[1],p=!n||n==='6'||n==='7'?'LPH6':n==='1'?'LPH2':'LPH'+n;for(const t of k.v.split(/\s+/))je[p].add(t)}
  const phasen=new Map(T.PHASEN.map(([k,,t])=>[k,t.split(' ')]));assert.equal(K.PHASEN,T.PHASEN);assert.deepEqual([...phasen.keys()],['LPH2','LPH3','LPH4','LPH5','LPH6','LPH8']);
  for(const [p,themen] of Object.entries(je))assert.deepEqual(phasen.get(p),T.THEMEN.filter(t=>themen.has(t.id)).map(t=>t.id),p+': in vorschriften-themen.js nachtragen, was die Karten nennen');
  // Dieselben Phasen, die ein Terminplan haben kann, und nur Themen, die es gibt.
  for(const [p,l] of phasen){assert.ok(A.PHASEN.some(([k])=>k===p),p);assert.equal(new Set(l).size,l.length);for(const id of l)assert.ok(K.THEMA.get(id),p+': '+id)}
});

test('Was die anderen Angaben zum Projekt über das Haus sagen: Nutzung, Wohnungen, kein Bebauungsplan; nie eine Höhe oder Fläche',()=>{
  assert.deepEqual(P.ausProjekt({aufgabe:{massnahme:'neubau',nutzung:'mfh',einheiten:8,bgf:1200},baurecht:{art:'34'}}),{nutzung:'wohnen',wohnungen:8,plan:'nein'});
  assert.deepEqual(P.ausProjekt({aufgabe:{nutzung:'efh'}}),{nutzung:'wohnen',wohnungen:1});assert.deepEqual(P.ausProjekt({aufgabe:{nutzung:'mfh'}}),{nutzung:'wohnen'},'ein Mehrfamilienhaus ohne Zahl bleibt offen');
  assert.deepEqual(P.ausProjekt({aufgabe:{nutzung:'buero',einheiten:3},baurecht:{art:'bplan',name:'Nr. 12'}}),{nutzung:'buero'},'ob ein Bebauungsplan eingehalten ist, sagt seine Angabe nicht');
  assert.deepEqual(P.ausProjekt({aufgabe:{nutzung:'anderes'}}),{});assert.deepEqual(P.ausProjekt(),{});
});

test('Panorama: das Haus in einer Zeile, sonst der Weg zum Prüfen; keine Frage mehr beim Projektbeginn',()=>{
  assert.equal(A.hausText({hoehe:9.8,geschosse:4,wohnungen:8}),'4 Geschosse · 8 Wohnungen · oberster Fußboden 9,80 m');assert.equal(A.hausText({nutzung:'buero',geschosse:1,hoehe:'0,3'}),'Büro · 1 Geschoss · oberster Fußboden 0,30 m');assert.equal(A.hausText(null),'');assert.equal(A.hausText({}),'');
  for(const [k] of P.NUTZUNG)if(k!=='wohnen')assert.ok(A.hausText({nutzung:k}),'ohne Namen: '+k);
  assert.equal(A.FRAGEN.length,10);assert.ok(!A.FRAGE.has('haus'));
  assert.match(lies('app/braucht-sie.js'),/pruefen=1" data-work-open-tool="baurecht">'\+esc\(K\.hausText\(a\.haus\?\.wert,a\.haus_gelesen\?\.wert,a\.haus_modell\?\.wert\)\|\|'Prüfen, was für das Haus gilt'\)/);
});

test('«Baurecht» steht in jedem Projekt, nach dem Austausch und vor dem Modell, und lässt sich nicht ausblenden',()=>{
  const work=lies('app/work.js'),shell=lies('app/shell.js');
  assert.match(shell,/<button data-work-view="austausch" hidden>Austausch<\/button>\s*<button data-work-view="baurecht" hidden>Baurecht<\/button>\s*<button data-work-view="modell" hidden>Modell<\/button>\s*<button data-work-view="machbarkeit" hidden>/);
  assert.match(work,/baurecht:\{page:'\.\.\/vorschriften\.html',name:'Baurecht',single:true,\n\s*src:pid=>'\.\.\/vorschriften\.html\?'\+new URLSearchParams\(\{projekt:pid,pruefen:'1'\}\)\}/);
  assert.doesNotMatch(/const OPTIONALE_ABSCHNITTE=\[[\s\S]*?\];/.exec(work)[0],/baurecht/);assert.match(lies('app/work-lens.js'),/baurecht:svg\(/);
});
