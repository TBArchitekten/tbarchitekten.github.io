'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const planner=JSON.parse(read('app/data/muster-planner-lph3-v0.3.json'));
const previous=JSON.parse(read('app/data/muster-planner-lph3-v0.2.json'));
const templates=JSON.parse(read('supabase/seed/terminplan-templates.json'));
const schedule=templates.find(x=>x.phase==='LPH3'&&x.version==='1.7').state;
const taskById=new Map(schedule.tasks.map(t=>[t.id,t]));
const all=planner.buckets.flatMap(b=>b.tasks.map(t=>({bucket:b,task:t})));
const pspOf=(()=>{const wbs=new Map(schedule.groups.map(g=>[g.id,g.wbs])),n={},m=new Map();
  for(const t of schedule.tasks){n[t.group]=(n[t.group]||0)+1;m.set(t.id,wbs.get(t.group)+'.'+String(n[t.group]).padStart(2,'0'))}
  return id=>m.get(id)})();
const origin=key=>{const m=new Map();for(const {bucket,task} of all)for(const o of task.origin[key])m.set(o,[...(m.get(o)||[]),{bucket:bucket.id,id:task.id}]);return m};

test('LPH3 Musterplanner is draft only, with exactly seven delivery-linked Buckets and no transversal bucket',()=>{
  assert.equal(planner.phase,'LPH3');
  assert.equal(planner.draft,true);
  assert.equal(planner.version,'0.3.6-draft');
  assert.equal(planner.buckets.length,7);
  assert.ok(planner.buckets.every(b=>b.kind==='Abgabe'&&b.gate&&b.tasks.length>0));
  assert.deepEqual(planner.buckets.map(b=>b.id),['A1','A2','A3','A4','A5','A6','A7']);
  assert.ok(!planner.buckets.some(b=>/ORG|Organisation/i.test(b.id)));
  assert.equal(all.length,52);
  assert.equal(new Set(all.map(x=>x.task.id)).size,52);
  assert.equal(all.reduce((sum,x)=>sum+x.task.checks.length,0),365);
});

test('Every card has an assignable TBA role, documented result and checklist, and no invented effort hours',()=>{
  for(const {bucket,task} of all){
    assert.ok(task.id&&task.title&&task.result&&task.basis&&task.owner&&task.scope,bucket.id+' missing field');
    assert.match(task.id,/^L3\.([A-Z]{3}\.[1-3]|A[1-7]\.(PRF|AUS|ABS))$/,'stable code L3.<Objekt>.<Zustand>');
    assert.ok(task.checks.length<=10,task.id+' checklist as long as needed, at most 10');
    assert.ok(task.checks.every(s=>typeof s==='string'&&s.trim()));
    // Prüfpunkt-Codes: <Aufgabe>-NN, aufsteigend; eine Lücke ist immer ein gestrichener Prüfpunkt (Codes werden nie neu vergeben).
    assert.equal(task.checkCodes.length,task.checks.length,task.id);
    const nr=task.checkCodes.map(c=>{const m=/^(L3\.[A-Z0-9]+\.[A-Z0-9]+)-(\d{2})$/.exec(c);assert.ok(m&&m[1]===task.id,c);return Number(m[2])});
    assert.ok(nr.every((n,i)=>i===0||n>nr[i-1]),task.id+' Codes aufsteigend');
    for(let n=1;n<nr.at(-1);n++)if(!nr.includes(n))
      assert.ok(planner.retired.pruefpunkte[task.id+'-'+String(n).padStart(2,'0')],task.id+'-'+n+': Lücke ohne gestrichenen Prüfpunkt');
    assert.ok(task.checkCodes.every(c=>!(c in planner.retired.pruefpunkte)),task.id+': gestrichener Code neu vergeben'); 
    assert.ok(Array.isArray(task.psp)&&task.psp.length);
    assert.equal(task.effortHours,null,task.id+' must not assert unsupported hours');
    assert.ok(!/^(Auftraggeber|Bauherr|TWP|HLS|ELT|BRS|BPH|Fachplaner)$/.test(task.owner),
      task.id+' incorrectly makes a third-party delivery an internal TBA task');
  }
});

test('Every Abgabe has one Ausgabe card (label Abgabe) and one Abschluss card, linked to real Vorgänge',()=>{
  for(const b of planner.buckets){
    const aus=b.tasks.filter(t=>t.step==='Ausgeben'),abs=b.tasks.filter(t=>t.step==='Abschließen');
    assert.equal(aus.length,1,b.id+' Ausgabe');
    assert.equal(abs.length,1,b.id+' Abschluss');
    assert.deepEqual(aus[0].labels,['Abgabe']);
    assert.ok(b.tasks.filter(t=>t.step!=='Ausgeben').every(t=>!t.labels.includes('Abgabe')));
    const out=b.scheduleReferences.find(r=>r.role==='Ausgabe'),done=b.scheduleReferences.find(r=>r.role==='Abschluss');
    assert.ok(aus[0].schedule.executes.includes(out.taskId),b.id+' Ausgabe executes its Vorgang');
    const absRefs=[...abs[0].schedule.executes,...abs[0].schedule.waitsFor,abs[0].schedule.anchor?.taskId];
    assert.ok(absRefs.includes(done.taskId),b.id+' Abschluss bound to its Vorgang');
    for(const r of b.scheduleReferences){
      const v=taskById.get(r.taskId);
      assert.ok(v,r.taskId+' exists in Muster-Terminplan v1.7');
      assert.equal(r.name,v.name);assert.equal(r.psp,pspOf(r.taskId));
      if(v.type==='milestone')assert.equal(r.date,v.end);else assert.equal(r.dateEnd,v.end);
      assert.ok(b.gate.includes(pspOf(r.taskId)),b.id+' gate shows PSP '+pspOf(r.taskId));
    }
  }
});

test('Results are linked as one system: every requirement is produced once and in time by the Muster-Terminplan',()=>{
  const producer=new Map();
  for(const {task} of all)for(const e of task.produces){assert.ok(!producer.has(e),e+' produced twice');producer.set(e,task)}
  for(const {task} of all){
    for(const id of [...task.schedule.executes,...task.schedule.waitsFor])assert.ok(taskById.has(id),task.id+' → '+id);
    assert.equal(task.schedule.noOwnActivity,false,task.id+' has its own Vorgang or anchor');
    for(const need of task.requires){
      const p=producer.get(need);
      assert.ok(p,task.id+' requires unknown result '+need);
      assert.ok(p.schedule.templateEnd<=task.schedule.templateEnd,
        task.id+' ('+task.schedule.templateEnd+') needs '+need+' from '+p.id+' ('+p.schedule.templateEnd+')');
    }
  }
  const linked=new Set(all.flatMap(({task})=>[...task.schedule.executes,...task.schedule.waitsFor,task.schedule.anchor?.taskId].filter(Boolean)));
  assert.deepEqual(schedule.tasks.map(t=>t.id).filter(id=>!linked.has(id)),[],'every Vorgang is executed, awaited or anchors a card');
  assert.ok(planner.validation.every(v=>v.result!=='FEHLER'));
});

test('Bemusterung Bucket uses the REAL v1.7 preparation, handover, Abstimmung and M06',()=>{
  const bm=planner.buckets.find(x=>x.id==='A5');
  assert.ok(bm);
  assert.equal(bm.tasks.length,10);
  assert.deepEqual(bm.scheduleReferences.map(r=>[r.taskId,r.role]),[['t059','Ausgabe'],['t030','Weiterer Vorgang'],['t031','Abschluss']]);
  assert.equal(taskById.get('t058').name,'Bemusterungsunterlagen vorbereiten · Qualitäten, Materialien und Themenpläne');
  assert.equal(taskById.get('t059').name,'Bemusterungsunterlagen an Auftraggeber übergeben');
  assert.equal(taskById.get('t030').name,'Qualitätsfestlegungen und kostenrelevante Bemusterung abstimmen');
  assert.match(taskById.get('t031').name,/M06.*Abstimmung Entwurfsstand LPH 3/);
  assert.equal(taskById.get('t058').type,'task');
  assert.equal(taskById.get('t059').type,'milestone');
  assert.equal(taskById.get('t030').type,'task');
  assert.equal(taskById.get('t031').type,'milestone');
  assert.ok(bm.gate.includes('M06'));
  const prep=bm.tasks.filter(t=>t.step==='Erarbeiten');
  assert.equal(prep.length,8);
  assert.ok(prep.every(t=>t.schedule.executes.length===1&&t.schedule.executes[0]==='t058'),'preparation executes t058');
  assert.ok(prep.every(t=>t.schedule.templateEnd===taskById.get('t058').end));
  assert.deepEqual(bm.tasks.find(t=>t.id==='L3.A5.AUS').schedule.executes,['t059']);
  assert.deepEqual(bm.tasks.find(t=>t.id==='L3.A5.ABS').schedule.executes,['t030','t031']);
  assert.match(bm.tasks.find(t=>t.id==='L3.A5.ABS').checks[0],/Bemusterungstermin/);
  const costs=taskById.get('t039'); // M08 Kostenbesprechung
  assert.ok(costs.name.includes('M08'));
  assert.ok(taskById.get('t030').end<costs.start,'Bemusterung precedes Muster Kostenbesprechung');
});

test('Bauteilkatalog: the architect gives Aufbauvorgaben, the Bauphysik delivers and updates the catalog (Gari, 15.11.2026)',()=>{
  const card=id=>all.find(x=>x.task.id===id);
  const b1=card('L3.BTK.1'),b2=card('L3.BTK.2'),k1=card('L3.KLA.1'),k3=card('L3.KLA.3'),abs=card('L3.A5.ABS'),aus1=card('L3.A1.AUS');
  assert.equal(b1.bucket.id,'A1');
  assert.equal(b1.task.title,'Aufbauvorgaben für die Bauphysik festlegen');
  assert.deepEqual(b1.task.schedule.anchor,{taskId:'t012',edge:'end'},'ready with the Planungsgrundlagen (M01)');
  assert.ok(b1.bucket.deliverables.includes('BTK.1')&&aus1.task.requires.includes('BTK.1'));
  assert.match(b1.task.basis,/fachübergreifenden Bauteilkatalogs/);
  assert.equal(taskById.get('t060').owner,'BPH');
  assert.ok(k1.task.schedule.waitsFor.includes('t060'),'KLA.1 reviews the Bauphysik catalog');
  assert.ok(k1.task.checks.some(c=>/^Bauphysik: Bauteilkatalog Arbeitsstand 01/.test(c)));
  assert.equal(b2.task.title,'Bauteilkatalog der Bauphysik prüfen und übernehmen');
  assert.ok(!abs.task.produces.includes('BTK.3'));
  assert.ok(abs.task.checks.some(c=>/an die Bauphysik/.test(c)),'Bemusterung decisions go back to the Bauphysik');
  assert.ok(k3.task.produces.includes('BTK.3')&&k3.task.schedule.waitsFor.includes('t061'));
  assert.ok(!card('L3.A5.AUS').task.doneWhen.includes('t059'),'no internal Vorgangs-ID in card text');
});

test('Freigegebene Änderungen vom 30.11.2026: Fachplanerbedarf, Liefermatrix, Aufbauvorgaben, M01',()=>{
  const card=id=>all.find(x=>x.task.id===id).task;
  const check=code=>{const t=card(code.replace(/-\d{2}$/,''));return t.checks[t.checkCodes.indexOf(code)]};
  // Wir fragen an, prüfen nebeneinander und fordern die Beauftragung vor dem Kick-off an – entscheiden tut der Auftraggeber.
  assert.match(check('L3.FPB.1-02'),/^Je Disziplin Umfang angefragt/);
  assert.match(check('L3.FPB.1-03'),/wer Standsicherheits- und Brandschutznachweis erstellt und ob sie geprüft werden/);
  assert.match(check('L3.FPB.1-04'),/^Angebote nebeneinander/);
  assert.match(check('L3.FPB.1-06'),/Beauftragung vor dem Kick-off Fachplaner \(M02\)/);
  // Termine und Formate sind vor dem Kick-off ein Vorschlag, verbindlich erst mit den Fachplanern.
  assert.match(check('L3.SSM.1-05'),/als Vorschlag.*verbindlich nach dem Kick-off \(M02\)/);
  assert.match(check('L3.PLI.1-06'),/vorgeschlagen.*verbindlich im Kick-off/);
  assert.match(check('L3.A1.ABS-03'),/Liefertermine/);
  assert.match(check('L3.A1.ABS-07'),/Austauschformate/);
  // Aufbauvorgaben: Annahmen des Entwurfs; Dicken bemisst die Bauphysik; Details nur, wo der Entwurf davon abhängt.
  assert.match(check('L3.BTK.1-01'),/^Regelaufbauten als Annahme vorgegeben.*bemessen werden sie von der Bauphysik$/);
  assert.match(check('L3.BTK.1-02'),/„offen – Bemusterung“ mit Varianten/);
  assert.match(check('L3.BTK.1-03'),/^Bekannte Zielvorgaben/);
  assert.match(check('L3.BTK.1-05'),/^Kritische Anschlüsse benannt/);
  assert.match(check('L3.BTK.1-07'),/Fragenliste \(L3\.PGF\.1\)/);
  assert.equal(check('L3.BTK.1-06'),undefined,'L3.BTK.1-06 gestrichen');
  assert.match(planner.retired.pruefpunkte['L3.BTK.1-06'],/Klassifizierung/);
  assert.ok(!card('L3.BTK.1').checks.some(c=>/Kostengruppe/.test(c)),'keine Kostengruppen im Bauteilkatalog (Gari, 21.11.2026)');
  // M01 liegt im Muster vor M00A: das Paket geht an beauftragte und angefragte Fachplaner.
  assert.equal(taskById.get('t012').name,'M01 · Vorläufige Planungsgrundlagen an die Fachplaner übermittelt (beauftragte und angefragte)');
  assert.ok(taskById.get('t012').end<taskById.get('t053').end,'M01 vor M00A');
});

test('Durchsicht v0.3.6: keine Fachleistung, keine Doppelung, Zeitfolge und Kostengruppen stimmen',()=>{
  const card=id=>all.find(x=>x.task.id===id).task;
  const check=code=>{const t=card(code.replace(/-\d{2}$/,''));return t.checks[t.checkCodes.indexOf(code)]};
  // Nachweise und Abstimmungen der Fachplaner rechnen wir nicht nach; wir gleichen ab und halten nach.
  assert.doesNotMatch(check('L3.KLA.1-04'),/Wärme-, Schall- und Feuchteschutz/);
  assert.match(check('L3.KLA.1-04'),/die Nachweise führt die Bauphysik/);
  assert.match(check('L3.KLA.1-06'),/^Abstimmung zwischen Technik und Tragwerk nachgehalten/);
  // Gebäudeklasse: vorläufig im Projektstart, am Entwurf bestätigt in GEN.1.
  assert.match(check('L3.PSV.1-07'),/vorläufig.*L3\.GEN\.1/);
  assert.match(check('L3.GEN.1-02'),/bestätigt oder korrigiert/);
  assert.match(check('L3.GEN.1-07'),/aus der bestätigten Gebäudeklasse abgeleitet/);
  // Doppelungen: Katalog-Abgleich nur in KLA.1; Einzeichnen nur in GRU.2/SCH.2; Bemusterungstermin früh vereinbart, später bestätigt.
  assert.match(check('L3.BTK.2-01'),/aus der Koordinationsrunde 01/);
  assert.match(check('L3.BTK.2-04'),/übergeben/);
  assert.match(check('L3.QUA.1-10'),/vorläufig vereinbart/);
  assert.match(check('L3.A5.AUS-07'),/bestätigt$/);
  // Zeitfolge: der Katalog der Bauphysik kommt erst mit M03.
  assert.match(check('L3.QUA.1-04'),/Aufbauvorgaben \(L3\.BTK\.1\).*sobald er vorliegt \(M03\)/);
  // KG 300 rechnet das Büro, KG 400 liefern die Fachplaner (Gari, 23.11.2026); Mengen über die Klassifizierung (21.11.2026).
  assert.match(check('L3.QUA.1-05'),/KG 400.*Fachplaner/);
  assert.match(check('L3.KOB.1-02'),/Kostenbeiträgen der Fachplaner übernommen \(KG 400\)/);
  assert.match(check('L3.MEN.1-02'),/Klassifizierung/);
  assert.doesNotMatch(check('L3.MEN.1-02'),/Bauteilkatalogs/);
  // GRZ/GFZ sind keine Zusatzleistung, wenn der Bebauungsplan sie festsetzt.
  assert.doesNotMatch(check('L3.FLA.1-07'),/z\. B\. Wohnfläche, GRZ/);
  assert.match(check('L3.GEN.1-01'),/GRZ\/GFZ/);
  // Keine Auswertung je Person.
  assert.match(check('L3.PAB.1-01'),/keine Auswertung je Person/);
  assert.ok(card('L3.SCH.1').requires.includes('BTK.1'),'SCH.1-03 nutzt die Aufbauvorgaben');
  for(const t of all.map(x=>x.task))assert.doesNotMatch(t.doneWhen,/Führt die Vorgänge|Schließt die Lücke/,t.id+': Pflegehinweis gehört in den Ursprung');
});

test('Bemusterung includes distinct decisions, samples, bathroom plans, staircase, façade, light and cost inputs',()=>{
  const bm=planner.buckets.find(x=>x.id==='A5');
  const ids=bm.tasks.map(t=>t.id);
  for(const id of ['L3.QUA.1','L3.MAP.1','L3.BAD.1','L3.TRE.1','L3.FAS.1','L3.LIC.1','L3.BOD.1','L3.WEI.1'])
    assert.ok(ids.includes(id),'missing Bemusterung task '+id);
  // Seit v0.3.5 gehören Recherche und Muster zum Paket (Gari, 24.11.2026); die Codes werden nicht neu vergeben.
  assert.ok(!ids.includes('L3.MAT.1')&&!ids.includes('L3.MUS.1'));
  assert.ok(!planner.results.some(r=>['MAT','MUS'].includes(r.code)));
  const m=origin('muster_v021');
  for(const id of ['L3-BEM-03','L3-BEM-04','L3-BEM-05','L3-BEM-07','L3-BEM-08',
    'L3-BEM-09','L3-BEM-10','L3-BEM-11','L3-BEM-12','L3-BEM-13','L3-BEM-14'])
    assert.ok((m.get(id)||[]).some(x=>x.bucket==='A5'),'v0.2.1 Bemusterung task '+id+' merged into A5');
  const scope=bm.tasks.filter(t=>/^Bedingt/.test(t.scope));
  assert.ok(scope.length>=4,'variable special-plan scope must be explicit');
  assert.ok(planner.buckets.find(b=>b.id==='A6').tasks.some(t=>t.id==='L3.KOB.1'&&t.requires.includes('QUA.2')),
    'Kostenberechnung must consume quality selection, not duplicate Bemusterung');
});

test('Former Projektorganisation tasks are mapped to actual linked Abgabe buckets',()=>{
  const m=origin('muster_v021');
  for(const id of ['L3-ORG-01','L3-ORG-02','L3-ORG-03'])assert.ok(m.get(id).every(x=>x.bucket==='A1'),id);
  assert.ok(m.get('L3-ORG-05').every(x=>x.bucket==='A7'));
  assert.match(planner.retired.muster_v021['L3-ORG-04'],/Terminplan/,'recurring Terminplan update is a checkpoint, not a card');
  // HOAI LPH 3 f): fortgeschriebener Terminplan in jeder Ausgabe; in A7 als Teil der Entwurfsdokumentation L3.DOK.1.
  for(const b of planner.buckets){
    const holder=b.id==='A7'?b.tasks.find(t=>t.id==='L3.DOK.1'):b.tasks.find(t=>t.step==='Ausgeben');
    assert.ok(holder.checkBlocks.includes('F'),b.id+' updates Terminplan (HOAI LPH 3 f)');
  }
});

test('Concordance: every card of the previous Muster v0.2.1 is mapped or explicitly retired',()=>{
  const m=origin('muster_v021');
  for(const b of previous.buckets)for(const t of b.tasks)
    assert.ok(m.has(t.id)||planner.retired.muster_v021[t.id],t.id+' lost without reason');
});

test('Muster is rendered inside EXISTING Office Work Planner (no second custom board or task modal)',()=>{
  const html=read('muster-planner.html'),work=read('app/work.js'),
    detail=read('app/task-detail.js'),office=read('app/office-projects.js'),index=read('app/index.html');
  assert.match(html,/location\.replace\('\.\/app\/#section=work&muster=LPH3'\)/);
  assert.doesNotMatch(html,/id="board"/);
  // Aus der Liste unter «Muster-Planner» lädt die Seite neu (iPhone-App: ein reiner #-Wechsel öffnete das letzte Projekt).
  assert.match(office,/phase:'LPH 3',seite:'muster-planner\.html'/);
  assert.doesNotMatch(office,/planner\.href='\.\/#section=work&muster=LPH3'/);
  assert.match(work,/function isMusterPlanner\(\)/);
  assert.match(work,/await waitForWork\(renderPlanner\(true\),'Muster-Planner'\)/);
  assert.match(work,/async function renderPlanner\(preview=false\)/);
  assert.match(work,/function taskCard\(t,preview=false\)/);
  assert.match(work,/if\(preview\)return; \/\/ The Muster shares the real Planner renderer, but NEVER its write handlers/);
  assert.match(work,/window\.MINDS_TASK_DETAIL\?\.preview\?\./);
  assert.match(detail,/function preview\(\{task,buckets=\[\],projectName='Muster LPH 3'/);
  assert.match(detail,/if\(ctx\.readOnly\)\{/);
  assert.match(detail,/return; \/\/ No autoguardado, Upload, Checklistenänderung, Archiv oder Zeitplanung/);
  assert.match(index,/work\.js\?v=office119/);
  // Seit dem Muster LPH 6 und 7 (19.12.2026) steht die Datei je Phase in MUSTER_PLANNER; geladen wird sie mit fetch(M.daten).
  assert.match(work,/LPH3:\{titel:'Muster-Planner · LPH 3',kurz:'Muster LPH 3',key:'__muster_lph3__',daten:'\.\/data\/muster-planner-lph3-v0\.3\.json\?v=lph3-038'/);
  assert.match(work,/const result=await fetch\(M\.daten,\{cache:'no-store'\}\)/);
  assert.match(index,/task-detail\.js\?v=office15/);
});

test('Original task editor gains only optional Office metadata and keeps its operational features',()=>{
  const detail=read('app/task-detail.js');
  for(const field of ['taskDetailTaskCode','taskDetailPSP','taskDetailWorkResult',
      'taskDetailProfessionalContext','Prüfbares Arbeitsergebnis','Fachliche Einordnung']){
    assert.ok(detail.includes(field),field);
  }
  for(const feature of ['taskDetailComplete','taskDetailStart','taskDetailDue',
    'taskDetailWorkStatus','taskDetailPriority','taskDetailAddCheck','taskDetailAddFile',
    'taskDetailAddLink','MINDS_TASK_TEAM.allocationsHtml','taskDetailPropose','taskDetailBook']){
    assert.ok(detail.includes(feature),'original task function lost: '+feature);
  }
  assert.match(detail,/metadata:\{\.\.\.current,office_planner:/,'metadata fields are additive');
  assert.match(detail,/ctx\.queue=ctx\.queue\.then\(async\(\)=>/,'updates are sequenced against newest row');
});

test('Existing Project Buckets persist optional description and PSP without touching tasks or Terminplan',()=>{
  const work=read('app/work.js'),migration=read('supabase/migrations/20261113131000_office_planner_bucket_explanation_v1.sql');
  assert.match(work,/id,name,description,terminplan_ref,sort_order,archived/);
  assert.match(work,/work-bucket-explanation/);
  assert.match(work,/workBucketDescription/);
  assert.match(work,/workBucketPlanRef/);
  assert.match(work,/update\(\{name,description,terminplan_ref,updated_at:/);
  assert.match(migration,/alter table public\.minds_work_buckets/);
  assert.doesNotMatch(migration,/drop table|drop column|security definer|disable row level security/i);
});

test('Obsolete second Muster board scripts and stylesheet are no longer used',()=>{
  const fs=require('node:fs');
  assert.equal(fs.existsSync(require('node:path').join(root,'muster-planner.js')),false);
  assert.equal(fs.existsSync(require('node:path').join(root,'muster-planner.css')),false);
});

// Seit 07.12.2026 ein eigenes Werkzeug: die Karte unter Werkzeuge nennt Fassung und Umfang.
test('Werkzeugkarte Muster-Planner names the published Muster version and counts (no stale text)',()=>{
  // Since 22.12.2026 the numbers stand in the list behind the one card (office-projects.js, MUSTER_PLANER).
  const office=read('app/office-projects.js');
  const version=planner.version.replace(/-draft$/,'');
  const text="fassung:'"+version+"',zahlen:'"+planner.buckets.length+' Abgaben · '+all.length+' Karten · ';
  assert.ok(office.includes(text),'office-projects.js must say: '+text);
});
