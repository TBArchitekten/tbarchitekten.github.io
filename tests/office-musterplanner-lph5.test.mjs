// TBA Office · Aufgabenbibliothek LPH 5 im Muster-Planner (20.12.2026): Daten aus dem Skript, Codes, Prüfpunkte, jede
// Grundleistung a) bis f) und jeder Vorgang des Muster-Terminplans LPH 5 mit einer Karte, Ansicht im Planner von Work.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {bibliothek,pruefen,vorgaenge,KARTEN,ABGABEN,ERGEBNISSE,PARAMETER,TERMINPLAN,ZIEL}=await import('../scripts/lph5-bibliothek/bibliothek.mjs');
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const vorlage=JSON.parse(read('supabase/seed/terminplan-templates.json')).find(x=>x.phase==='LPH5'&&x.version===TERMINPLAN);
const lph3=JSON.parse(read('app/data/muster-planner-lph3-v0.3.json'));
const daten=JSON.parse(read(ZIEL));
const karten=daten.buckets.flatMap(b=>b.tasks);

test('Daten des Muster-Planners gleich dem Skript (nie von Hand); alle Prüfungen der Bibliothek bestanden',()=>{
  assert.equal(ZIEL,'app/data/muster-planner-lph5-v0.1.json');
  assert.equal(read(ZIEL),JSON.stringify(bibliothek({vorlage,lph3}),null,1)+'\n','neu bauen: node scripts/lph5-bibliothek/bibliothek.mjs');
  assert.equal(daten.phase,'LPH5');assert.equal(daten.draft,true);assert.match(daten.version,/^0\.1/);
  assert.ok(daten.validation.length>=16);
  for(const v of daten.validation)assert.notEqual(v.result,'FEHLER',v.check+': '+v.detail);
  // Seit dem Muster-Terminplan v0.4 (20.12.2026) hat jede Karte ihren Vorgang: kein Hinweis mehr. Die Ausgabe des
  // Prüfstands an den Auftraggeber führt den Meilenstein M06A aus und wartet auf M06.
  assert.deepEqual(daten.validation.filter(v=>v.result==='Hinweis').map(v=>v.detail),[]);
  const aus=karten.find(t=>t.id==='L5.A5.AUS');
  assert.deepEqual([aus.schedule.executes,aus.schedule.waitsFor,aus.schedule.anchor,aus.schedule.noOwnActivity],[['m55'],['m50'],null,false]);
  assert.match(vorlage.state.tasks.find(t=>t.id==='m55').name,/^M06A · Prüfstand an den Auftraggeber übergeben$/);
  assert.equal(daten.buckets.length,7);assert.equal(karten.length,45);
  assert.equal(karten.reduce((n,t)=>n+t.checks.length,0),242);
  // So nimmt die Ansicht in Work das Muster an (renderPlanner: Phase, Entwurf, Art und Gate jedes Buckets).
  for(const b of daten.buckets){assert.equal(b.kind,'Abgabe');assert.ok(b.gate&&b.summary&&b.plannerDescription&&b.recipient,b.id)}
});

test('Karten: Codes, Prüfpunkte mit Codes und Bausteinen, Vorgänge des Muster-Terminplans, HOAI a) bis f)',()=>{
  const {V,ORDER}=vorgaenge(vorlage);
  for(const t of karten){
    assert.match(t.id,/^L5\.([A-Z]{3}\.[1-3]|A[1-7]\.(PRF|AUS|ABS))$/);
    assert.equal(t.checkCodes.length,t.checks.length);assert.equal(t.checkBlocks.length,t.checks.length);
    t.checkCodes.forEach((c,i)=>assert.equal(c,t.id+'-'+String(i+1).padStart(2,'0')));
    for(const b of t.checkBlocks)assert.ok(b===null||Object.hasOwn(daten.blocks,b),t.id+': '+b);
    const s=t.schedule;
    for(const x of [...s.executes,...s.waitsFor,...(s.anchor?[s.anchor.taskId]:[])])assert.ok(V.has(x),t.id+' → '+x);
    // Vorgänge Dritter (Fachplaner, Auftraggeber, Projektteam) führt keine Karte aus.
    for(const x of s.executes)assert.match(V.get(x).owner,/\b(ARC|Projektleitung)\b/,t.id+' führt '+x+' aus');
    assert.ok(t.templateEnd===undefined);assert.ok(s.templateEnd,t.id+': fällig im Muster');
    assert.equal(t.labels.includes('Abgabe'),t.step==='Ausgeben');
    for(const h of t.hoai)assert.ok('abcdef'.includes(h)&&h.length===1,t.id+': '+h);
  }
  // Jeder Vorgang des Musters gehört zu einer Karte (Arbeit, Wartezeit oder Fälligkeit); jede Grundleistung kommt vor.
  const genutzt=new Set(karten.flatMap(t=>[...t.schedule.executes,...t.schedule.waitsFor,...(t.schedule.anchor?[t.schedule.anchor.taskId]:[])]));
  assert.deepEqual(ORDER.filter(x=>!genutzt.has(x)),[]);
  assert.deepEqual([...new Set(karten.flatMap(t=>t.hoai))].sort(),['a','b','c','d','e','f']);
  // Die Abgabe A7 ist bedingt; die Prüfung der Montagepläne gilt, sobald Firmen sie vorlegen.
  for(const t of daten.buckets.find(b=>b.id==='A7').tasks)assert.match(t.scope,/^Bedingt/,t.id);
  assert.deepEqual(karten.filter(t=>t.condition).map(t=>t.id),['L5.FOR.1','L5.A7.AUS','L5.FOR.2','L5.A7.ABS']);
  // Verweise auf die Bibliothek der LPH 3 führen auf Codes, die es dort gibt.
  const C3=require('../shared/codes-lph3.js');
  const l3=[...new Set(JSON.stringify(karten).match(/\bL3\.[A-Z0-9]{2,3}(?:\.[A-Z0-9]{1,3})?(?:-\d{2})?\b/g)||[])];
  assert.ok(l3.length>=8);for(const c of l3)assert.ok(C3.bedeutung(c),c);
  // Register, Parameter, Ergebnisse: jede Stufe von genau einer Karte erzeugt.
  assert.equal(daten.results.length,ERGEBNISSE.length);
  for(const r of daten.results)for(const [s,k] of Object.entries(r.producedBy))assert.ok(karten.some(t=>t.id===k&&t.produces.includes(r.code+'.'+s)),r.code+'.'+s);
  assert.deepEqual(daten.parameters.map(p=>p.code),PARAMETER.map(p=>p[0]));
  // Keine Beträge, keine Stundenwerte.
  const text=JSON.stringify(daten);
  assert.doesNotMatch(text,/\d+[.,]\d{2}\s*€|EUR\s*\d/);
  assert.ok(karten.every(t=>t.effortHours===null));
});

test('Prüfungen der Bibliothek erkennen Fehler',()=>{
  const VO=vorgaenge(vorlage);
  const kopie=()=>KARTEN.map(k=>({...k,checks:k.checks.map(c=>[...c]),vorgang:[...k.vorgang],wartet:[...k.wartet],braucht:[...k.braucht],hoai:[...k.hoai]}));
  const fehler=k=>pruefen(k,VO).P.filter(v=>v.result==='FEHLER').map(v=>v.check);
  assert.deepEqual(fehler(kopie()),[]);
  let k=kopie();k.find(x=>x.id==='L5.SDP.1').vorgang.push('t021');
  assert.ok(fehler(k).some(f=>/Vorgänge Dritter/.test(f)),'TWP-Vorgang als Büroarbeit');
  k=kopie();k.find(x=>x.id==='L5.SST.1').braucht.push('KOL.2');
  assert.ok(fehler(k).some(f=>/Zeitliche Konsistenz/.test(f)),'Ergebnis zu spät');
  k=kopie();k.find(x=>x.id==='L5.GRU.1').braucht.push('XYZ.1');
  assert.ok(fehler(k).some(f=>/Voraussetzung/.test(f)));
  k=kopie();k.find(x=>x.id==='L5.MWP.1').hoai=[];
  assert.ok(fehler(k).some(f=>/Grundleistung/.test(f)),'f) fehlt ohne L5.MWP.1');
  k=kopie();k.find(x=>x.id==='L5.A2.ABS').checks.push(['Vollständig gegen die Planliste: alle Pläne und Listen des Arbeitsstands 01',null]);
  assert.ok(fehler(k).some(f=>/doppelt/.test(f)));
  k=kopie();k.find(x=>x.id==='L5.A2.PRF').vorgang=['t012'];
  assert.ok(fehler(k).some(f=>/Prüf-/.test(f)),'Prüf-Karte ohne den Vorgang der internen Prüfung');
  assert.equal(ABGABEN.length,7);
});

test('Ansicht im Planner von Work: eigene Seite, Werkzeugkarte, Anleitung und Codes, Terminplan und Phasenwechsel',()=>{
  const html=read('muster-planner-lph5.html'),work=read('app/work.js'),shell=read('app/shell.js'),op=read('app/office-projects.js');
  assert.match(html,/location\.replace\('\.\/app\/#section=work&muster=LPH5'\)/);
  assert.match(work,/LPH5:\{titel:'Muster-Planner · LPH 5',kurz:'Muster LPH 5',key:'__muster_lph5__',daten:'\.\/data\/muster-planner-lph5-v0\.1\.json\?v=lph5-01',art:'Abgabe',hilfe:'planner-lph5-hilfe\.html',codes:'L5'\}/);
  assert.match(shell,/id="officeToolsMusterPlannerLPH5" aria-label="Muster-Planner LPH 5 öffnen"/);
  assert.match(shell,/Entwurf v0\.1 · 7 Abgabe-Buckets · 45 TBA-Aufgaben · schreibgeschützte Vorlage/);
  assert.match(op,/getElementById\('officeToolsMusterPlannerLPH5'\)\?\.addEventListener\('click',\(\)=>\{window\.location\.href='\.\.\/muster-planner-lph5\.html'\}\)/);
  // Die Anleitung zum Terminplan verweist auf Muster-Planner und Anleitung und nennt ihre Zahlen.
  const th=read('terminplan-hilfe.html'),abschnitt=th.slice(th.indexOf('<h3 id="lph5-planner">'),th.indexOf('<section class="kap" id="masterplanner">'));
  assert.doesNotMatch(abschnitt,/keinen Muster-Planner/);
  assert.match(abschnitt,/href="\.\/app\/#section=work&amp;muster=LPH5"/);assert.match(abschnitt,/href="\.\/planner-lph5-hilfe\.html"/);
  assert.match(abschnitt,new RegExp(karten.length+' Aufgaben des Büros und '+karten.reduce((n,t)=>n+t.checks.length,0)+' Prüfpunkte'));
  // Der Phasenwechsel kennt die Bibliothek der LPH 5.
  const PW=require('../phasenwechsel-kern.js');
  assert.ok(PW.MIT_BIBLIOTHEK.includes('LPH5'));assert.equal(PW.musterVon('LPH5'),'LPH5');
  const doc=read('docs/LPH5-AUFGABENBIBLIOTHEK.md');
  for(const s of ['scripts/lph5-bibliothek/bibliothek.mjs','scripts/muster-lph5/build_anleitung.mjs','L5.GRL.1','L5.MWP.1','HOAI','keine Rechtsberatung'])assert.ok(doc.includes(s),s);
});

test('Öffentliches Repository: keine Projekt-, Kunden- oder Personennamen in Bibliothek und Skript',()=>{
  const texte=read(ZIEL)+read('scripts/lph5-bibliothek/bibliothek.mjs');
  for(const name of ['Bernried','Nagy','Schönmeyer','Höhenweg','Reichenau','Schwarz','Nataliia','Yvonne','Antonia','Regina','Titus'])
    assert.ok(!texte.includes(name),'Name: '+name);
});
