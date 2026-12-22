// Das Büro nach Wochen (22.12.2026): Wochen nach ISO, Säulen aus Rollen, Rauten für Abgaben und Entscheidungen, Entscheidungen
// nach Puffer, und was zu einem neuen Projekt in dieselbe Woche fällt. Es zählt Vorgänge, nie Stunden oder Personen.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const W=require('../wochen-kern.js'),C=require('../projekt-check-kern.js'),planung=require('../terminplan-planning.js'),core=require('../office-core.js');
const regel={check:C,planung},vorlagen=JSON.parse(read('supabase/seed/terminplan-templates.json'));
const plan=(phase,start,o={})=>({id:'p-'+phase+start,phase,state:core.cloneStateForProject(vorlagen.filter(v=>v.phase===phase).at(-1).state,{start,number:'2701',name:'x',phase,version:'1',today:start,...o})});
const t=(o)=>({id:'t',type:'task',name:'x',owner:'ARC',start:'2027-01-11',end:'2027-01-15',status:'Nicht begonnen',...o});

test('Kalenderwochen nach ISO 8601, auch über den Jahreswechsel; der Monat ist der des Donnerstags',()=>{
  assert.deepEqual([W.kw('2026-12-31'),W.kw('2027-01-01'),W.kw('2027-01-04'),W.kw('2024-12-30')].map(x=>x.jahr+'-'+x.kw),['2026-53','2026-53','2027-1','2025-1']);
  const l=W.wochen('2026-12-22',4);assert.deepEqual(l.map(x=>x.kw),[52,53,1,2]);assert.equal(l[0].von,'2026-12-21');assert.equal(l[1].monat,'Dezember 2026');assert.equal(l[2].freitag,'2027-01-08');
});
test('Säulen: Rollen des Büros und alle anderen; Erledigtes und Entwürfe zählen nicht; ein Vorgang über drei Wochen steht in dreien',()=>{
  const l=W.wochen('2027-01-11',6),st=tasks=>[{id:'a',phase:'LPH3',state:{project:{},tasks}}];
  for(const [wer,b] of [['ARC',1],['ARC + Fachplaner',1],['Projektleitung + Büroleitung',1],['Projektteam',1],['Bauleitung',1],['TWP',0],['Auftraggeber',0],['HLS + ELT',0],['Rohbau (Beton- und Maurerarbeiten)',0],['Garchitektur GmbH',0]])assert.deepEqual([W.zeile({id:'p'},st([t({owner:wer})]),l,regel).wochen[0].buero],[b],wer);
  const z=W.zeile({id:'p'},st([t({end:'2027-01-26'}),t({id:'f',status:'Abgeschlossen'}),t({id:'v',start:'2026-11-02',end:'2026-12-18'})]),l,regel);assert.deepEqual(z.wochen.map(w=>w.buero),[1,1,1,0,0,0],'Vergangenes ohne Stand zählt nicht in heutige Wochen');
  const e=W.zeile({id:'p'},[{id:'b',phase:'LPH8',state:{project:{entwurf:true},tasks:[t({owner:'Rohbau'}),{id:'m',type:'milestone',name:'Übergabe an den Auftraggeber',owner:'Bauleitung',start:'2027-01-20',end:'2027-01-20'}]}}],l,regel);assert.equal(e.wochen[0].andere,0);assert.equal(e.wochen[0].laufend[0].entwurf,true);assert.equal(e.wochen[1].ereignisse[0].entwurf,true);
});
test('Rauten: was hinausgeht, was der Auftraggeber entscheidet; Internes ist keins von beiden',()=>{
  const a=n=>W.artVon({name:n[0],owner:n[1],category:n[2]},C);
  assert.equal(a(['M06 · Schlusspräsentation und Übergabe der Planunterlagen','Projektleitung','ag']),'abgabe');assert.equal(a(['M04 · Richtung vom Auftraggeber gewählt','Auftraggeber','ag']),'entscheidung');assert.equal(a(['M07 · Vorplanung freigegeben','Auftraggeber','ag']),'entscheidung');
  assert.equal(a(['M02 · Konzept für die Zwischenpräsentation intern freigegeben','Projektleitung + Büroleitung','qa']),'stand');assert.equal(a(['M05 · Planstand Vorentwurf geschlossen','Projektleitung','qa']),'stand');assert.equal(a(['M04 · Planlauf 01 abgeschlossen und Schnittstellen geklärt','Projektleitung','qa']),'stand');
  assert.equal(a(['M07 · abgestimmte Beiträge der beauftragten Fachplaner bereitgestellt','Fachplaner','fach']),'stand','was andere liefern, ist keine Abgabe des Büros');assert.equal(a(['M00A · Erforderliche Fachplaner beauftragt','Auftraggeber','fach']),'entscheidung');assert.equal(a(['M01 · Vorläufige Planungsgrundlagen an die Fachplaner übermittelt (beauftragte und angefragte)','ARC','arch']),'abgabe');assert.equal(a(['M05 · Entscheidungsbesprechung Auftraggeber','Auftraggeber + ARC','ag']),'entscheidung');assert.equal(a(['M04 · Entscheidungspunkte an Auftraggeber bereitstellen','Projektleitung','ag']),'abgabe');
  // Dieselbe Regel nimmt der Projekt-Check: eine interne Freigabe ist keine Abgabe.
  const p=plan('LPH2','2027-01-11'),m2=p.state.tasks.find(x=>x.id==='m02').start,tag=n=>W.plus(m2,n);assert.ok(!C.pruefe({heute:tag(-1),plaene:[p],karten:[],listen:{},angaben:{}},{planung}).some(x=>x.schluessel.startsWith('abgabe:')&&x.bezug.vorgang==='m02'));
});
test('Entscheidungen: je Projekt, zuerst ohne Puffer; der Text für den Auftraggeber nach Datum und ohne Puffer',()=>{
  const l=W.wochen('2027-01-11',26),z=W.zeile({id:'p',number:'2701',name:'Haus am Hang'},[plan('LPH2','2027-01-11')],l,regel),e=W.entscheidungen([z],26);
  assert.equal(e.length,1);const f=e[0].liste.map(x=>x.puffer);assert.ok(f.length>=2);assert.deepEqual(f,[...f].sort((a,b)=>a-b));assert.equal(W.wartet({puffer:0}),'kann nicht warten');assert.equal(W.wartet({puffer:1}),'kann 1 Arbeitstag warten');assert.equal(W.wartet({puffer:null}),'');
  const text=W.alsText(e[0]);assert.match(text,/^Entscheidungen im Projekt Haus am Hang:\n- bis \d\d\.\d\d\.2027: /);assert.ok(!/warten/.test(text));const tage=[...text.matchAll(/bis (\d\d)\.(\d\d)\.(\d{4})/g)].map(m=>m[3]+m[2]+m[1]);assert.deepEqual(tage,[...tage].sort());
});
test('Betriebsferien: eine Woche ohne Arbeitstag in einem laufenden Plan; Gleichzeitiges ist eine Auskunft, keine Warnung',()=>{
  const ferien=['2026-12-24','2026-12-25','2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-04','2027-01-05','2027-01-06'],l=W.wochen('2026-12-21',12);
  assert.deepEqual(W.freieWochen([plan('LPH3','2026-12-07',{extraNonWorkingDates:ferien}),plan('LPH2','2027-01-11')],l).map((x,i)=>x?l[i].kw:0).filter(Boolean),[53]);
  const neu=W.zeile({id:'neu',number:'2702',name:'Neu'},[plan('LPH2','2027-01-11')],l,regel),alt=W.zeile({id:'alt',number:'2601',name:'Alt'},[plan('LPH2','2027-01-11')],l,regel),g=W.gleichzeitig(neu,[neu,alt]);assert.ok(g.length&&g.every(x=>x.auch.every(a=>a.name==='Alt')));assert.ok(g.some(x=>x.auch.length));
  assert.ok(!/warnung|achtung|überlast|konflikt/i.test(read('wochen.js').replace(/^\/\*[\s\S]*?\*\//,'')+read('wochen-bild.js').replace(/^\/\*[\s\S]*?\*\//,'')));
});
test('Einbindung: Karte unter Werkzeuge, erlaubt im Rahmen, Vorschau im Projektbeginn, Farben nur aus den Tokens',()=>{
  assert.match(read('app/shell.js'),/id="officeToolsWochen"/);assert.match(read('app/office-projects.js'),/officeToolsWochen'\)\?\.addEventListener\('click',\(\)=>werkzeugOeffnen\('\.\.\/wochen\.html'\)\)/);assert.match(read('app/office-werkzeug.js'),/'wochen\.html'/);
  const h=read('projektbeginn.html');assert.ok(h.indexOf('wochen-kern.js')<h.indexOf('wochen-bild.js')&&h.indexOf('wochen-bild.js')<h.indexOf('projektbeginn.js'));assert.match(read('projektbeginn.js'),/Zur gleichen Zeit im Büro/);
  assert.ok(!/#[0-9a-f]{3,8}\b/i.test(read('wochen.css')));for(const f of ['wochen.js','wochen-kern.js','wochen-bild.js','wochen.html'])assert.ok(!/bernried|höhenweg|reichenau|nagy|schönmeyer/i.test(read(f)),f);
});
