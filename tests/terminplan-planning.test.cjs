'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const P=require('../terminplan-planning.js');
const E=require('../terminplan-engine.js');
const read=path=>fs.readFileSync(new URL('../'+path,'file://'+__filename),'utf8');
const make=(tasks,calendar={nonWorkingDates:[]})=>({project:{start:'2026-11-02',end:'2026-11-30',calendar},tasks});
const task=(id,start,end,deps=[],extra={})=>({id,start,end,dependencies:deps,...extra});
const dep=(pred,rel='EA',lagDays=1)=>({pred,rel,lagDays});

test('four relation types allow parallelism and multi-predecessor gate',()=>{
  const state=make([
    task('a','2026-11-02','2026-11-04'),
    task('b','2026-11-02','2026-11-06',[dep('a','AA',0)]),
    task('c','2026-11-04','2026-11-06',[dep('a','EE',2)]),
    task('d','2026-11-02','2026-11-06',[dep('b','AE',0)]),
    task('m','2026-11-06','2026-11-06',[dep('b','EA',0),dep('c','EA',0),dep('d','EA',0)],{type:'milestone'})
  ]);
  const result=P.analyze(state);
  assert.equal(result.valid,true,result.reason);
  assert.equal(result.byId.m.critical,true,'final handover is on the critical path');
  assert.ok(result.criticalCount>=1);
  assert.equal(Object.keys(result.byId).length,5);
});

test('critical path has zero total float, parallel branch has positive float',()=>{
  const state=make([
    task('a','2026-11-02','2026-11-04'),
    task('b','2026-11-05','2026-11-06',[dep('a','EA',1)]),
    task('c','2026-11-02','2026-11-02'),
    task('m','2026-11-06','2026-11-06',[dep('b','EA',0)],{type:'milestone'})
  ]);
  const result=P.analyze(state);
  assert.equal(result.valid,true,result.reason);
  for(const id of ['a','b','m'])assert.equal(result.byId[id].totalFloatAT,0);
  assert.equal(result.byId.c.totalFloatAT,4);
  assert.equal(result.byId.c.freeFloatAT,4);
});

test('deadline warns without moving date and can make a task critical',()=>{
  const state=make([
    task('a','2026-11-02','2026-11-05',[],{deadline:'2026-11-05'}),
    task('b','2026-11-02','2026-11-06')
  ]);
  const before=JSON.stringify(state);
  const result=P.analyze(state);
  assert.equal(result.valid,true,result.reason);
  assert.equal(result.byId.a.totalFloatAT,0);
  assert.equal(result.byId.a.critical,true);
  assert.equal(E.analyze(state).issues.filter(x=>x.code==='deadline_overrun').length,0);
  state.tasks[0].deadline='2026-11-04';
  assert.ok(E.analyze(state).issues.some(x=>x.code==='deadline_overrun'&&x.severity==='warning'));
  assert.equal(P.analyze(state).byId.a.deadlineMiss,true);
  assert.equal(JSON.stringify(state).includes('2026-11-06'),true);
  assert.notEqual(JSON.stringify(state),before,'only the test changed the deadline');
});

test('weekend deadline uses prior workday and calendar exceptions shorten remaining buffer',()=>{
  const state=make([
    task('a','2026-11-02','2026-11-04',[],{deadline:'2026-11-07'}),
    task('b','2026-11-06','2026-11-06')
  ],{nonWorkingDates:['2026-11-05']});
  const result=P.analyze(state);
  assert.equal(result.valid,true,result.reason);
  assert.equal(result.byId.a.totalFloatAT,1);
});

test('cycle, missing predecessors and calendar mistakes reject CPM instead of fake critical path',()=>{
  const broken=make([
    task('a','2026-11-02','2026-11-03',[dep('b')]),
    task('b','2026-11-04','2026-11-05',[dep('a')])
  ]);
  assert.equal(P.analyze(broken).valid,false);
  broken.tasks[0].dependencies=[dep('unknown')];
  assert.equal(P.analyze(broken).valid,false);
  broken.tasks[0].dependencies=[];
  broken.tasks[1].dependencies=[];
  broken.tasks[0].start='2026-11-07';
  assert.equal(P.analyze(broken).valid,false);
});

test('append-only snapshots preserve unique id, named state and deviations without changing source',()=>{
  const s=make([task('a','2026-11-02','2026-11-06',[],{effortHours:12})]);
  const original=JSON.stringify(s);
  const first=P.captureBaseline(s,'Freigabe Entwurf','2026-11-09T12:00:00.000Z');
  assert.equal(JSON.stringify(s),original);
  assert.equal(first.state.project.baselines.length,1);
  assert.equal(first.baseline.id,'BL-001');
  assert.equal(first.baseline.tasks[0].effortHours,12);
  first.state.tasks[0].end='2026-11-10';
  const var1=P.baselineVariance(first.state,P.selectedBaseline(first.state));
  assert.equal(var1.a.finishDeltaKT,4);
  const second=P.captureBaseline(first.state,'Besprechung','2026-11-10T12:00:00.000Z');
  assert.equal(second.baseline.id,'BL-002');
  assert.equal(second.state.project.baselines[0].tasks[0].end,'2026-11-06');
  assert.equal(second.state.project.activeBaselineId,'BL-002');
});

test('successor preview moves all affected successors, respects multiple predecessors and never mutates input',()=>{
  const state=make([
    task('a','2026-11-02','2026-11-09'),
    task('b','2026-11-05','2026-11-06'),
    task('c','2026-11-09','2026-11-09',[dep('a','EA',0),dep('b','EA',0)],{type:'milestone'}),
    task('d','2026-11-10','2026-11-12',[dep('c','EA',1)])
  ]);
  const source=JSON.stringify(state);
  const r=P.previewSuccessors(state,'a');
  assert.equal(JSON.stringify(state),source,'preview is isolated');
  assert.equal(r.updates.length,0,'no shift when all successor dependencies already hold');
  state.tasks[0].end='2026-11-11';
  const changed=JSON.stringify(state);
  const next=P.previewSuccessors(state,'a');
  assert.equal(next.updates.length,2);
  assert.equal(JSON.stringify(state),changed);
  assert.equal(next.state.tasks.find(t=>t.id==='c').start,'2026-11-11');
  assert.equal(next.state.tasks.find(t=>t.id==='d').start,'2026-11-12');
  assert.equal(next.afterValid,true);
});

test('same generic analysis works for Office LPH3 and LPH5 and existing legacy pred/rel',()=>{
  const templates=JSON.parse(read('supabase/seed/terminplan-templates.json'));
  const C=require('../office-core.js');
  for(const tpl of templates){
    const plan=C.cloneStateForProject(tpl.state,{start:'2026-11-02',number:'2700',name:'Testprojekt',phase:tpl.phase,version:tpl.version,today:'2026-11-09'});
    assert.equal(P.analyze(plan).valid,true,tpl.phase+' '+P.analyze(plan).reason);
  }
  const legacy=make([
    task('p','2026-11-02','2026-11-03'),
    {...task('s','2026-11-04','2026-11-05'),pred:'p',rel:'EA'}
  ]);
  delete legacy.tasks[1].dependencies;
  assert.equal(P.analyze(legacy).valid,true,P.analyze(legacy).reason);
});

test('all plans load shared analytics UI and illustrated two-part help guide',()=>{
  const html=read('terminplan.html'),ui=read('terminplan-features.js'),guide=read('terminplan-hilfe.html');
  for(const name of ['terminplan-planning.js','terminplan-features.js','terminplan-planning.css'])
    assert.ok(html.includes(name),name+' attached');
  for(const id of ['taskDeadline','taskEffortHours','taskActualStart','taskActualEnd'])assert.ok(html.includes('id="'+id+'"'));
  assert.match(ui,/captureBaseline/);
  assert.match(ui,/previewSuccessors/);
  assert.match(ui,/totalFloatAT/);
  assert.match(guide,/id="werkzeug"/);
  assert.match(guide,/id="planung"/);
  assert.ok((guide.match(/<svg /g)||[]).length>=4);
});

test('browser feature scripts parse and preserve explicit write approval',()=>{
  const vm=require('node:vm');
  assert.doesNotThrow(()=>new vm.Script(read('terminplan-features.js')),'browser UI syntax');
  assert.doesNotThrow(()=>new vm.Script(read('terminplan-planning.js')),'network module syntax');
  const ui=read('terminplan-features.js');
  // Eine Vorschau gilt nur für den Stand, aus dem sie kommt: vor der Frage geprüft und noch einmal danach (das Fenster hält die Seite nicht an).
  assert.match(ui,/alt=\(\)=>v\.signature!==JSON\.stringify\(bridge\.read\(\)\)/,'stale previews rejected');
  assert.match(ui,/if\(alt\(\)\)return veraltet\(\);\s*if\(!await F\(\)\.ja\(v\.updates\.length[\s\S]{0,400}?\)\)return;\s*if\(alt\(\)\)return veraltet\(\);/,'cascade requires user confirmation');
  assert.match(ui,/bridge\.write\(state\)/,'only explicit confirmation enters revisioned save flow');
  assert.match(ui,/!bridge\.canEdit\(\)/,'write permission checked');
});

function migrationState(file){
  const match=/\$tpl\$([\s\S]*?)\$tpl\$::jsonb/.exec(read(file));
  if(!match)throw new Error(file+' has no JSONB template');
  return JSON.parse(match[1]);
}

test('LPH3 v1.2 migration stays the historic reference; v1.3/v1.4 differ only by the Bemusterung preparation',()=>{
  const sql=read('supabase/migrations/20261109131000_office_lph3_template_v12.sql');
  const tpl={state:migrationState('supabase/migrations/20261114200000_office_lph3_template_v14.sql')}; // historische Kette bis v1.4
  const match=/\$tpl\$([\s\S]*?)\$tpl\$::jsonb/.exec(sql);
  assert.ok(match,'versioned migration contains a JSONB template');
  const v12=JSON.parse(match[1]);
  assert.match(sql,/'1\.2','Office Standard'/);
  assert.equal(v12.tasks.length,57);
  assert.equal(v12.tasks.reduce((n,t)=>n+t.dependencies.length,0),96);
  assert.doesNotMatch(sql,/office_terminplan_instances|delete\s+from|truncate|drop\s+table/i,
    'existing project instances are not modified');
  // v1.3/v1.4 = v1.2 + t058/t059 + one predecessor of t030; every other Vorgang keeps name, dates and links.
  const now=new Map(tpl.state.tasks.map(t=>[t.id,t]));
  assert.deepEqual([...now.keys()].filter(id=>!v12.tasks.some(t=>t.id===id)).sort(),['t058','t059']);
  for(const old of v12.tasks){
    const cur=now.get(old.id);
    assert.ok(cur,old.id+' kept');
    assert.equal(cur.name,old.name,old.id);
    assert.equal(cur.start,old.start,old.id+' start unchanged');
    assert.equal(cur.end,old.end,old.id+' end unchanged');
    const extra=old.id==='t030'?[{pred:'t059',rel:'EA',lagDays:1}]:[];
    assert.deepEqual(cur.dependencies,[...old.dependencies,...extra],old.id+' links');
  }
  assert.equal(tpl.state.project.end,v12.project.end,'Bemusterung preparation does not extend the Muster');
});

test('LPH3 v1.3 migration stays historic; v1.4 only lengthens the Bemusterung preparation to 20 AT',()=>{
  const sql=read('supabase/migrations/20261114170000_office_lph3_template_v13.sql');
  const tpl={state:migrationState('supabase/migrations/20261114200000_office_lph3_template_v14.sql')};
  const match=/\$tpl\$([\s\S]*?)\$tpl\$::jsonb/.exec(sql);
  assert.ok(match,'versioned migration contains a JSONB template');
  const v13=JSON.parse(match[1]);
  assert.match(sql,/'1\.3','Office Standard'/);
  assert.equal(v13.tasks.find(t=>t.id==='t058').durationAT,15);
  assert.equal(tpl.state.tasks.find(t=>t.id==='t058').durationAT,20);
  assert.doesNotMatch(sql,/office_terminplan_instances|delete\s+from|truncate|drop\s+table/i);
  const now=new Map(tpl.state.tasks.map(t=>[t.id,t]));
  assert.equal(now.size,v13.tasks.length);
  for(const old of v13.tasks){
    const cur=now.get(old.id);
    assert.deepEqual(cur.dependencies,old.dependencies,old.id+' links unchanged');
    assert.equal(cur.name,old.name,old.id);
    if(old.id==='t058'||old.id==='t059')continue;
    assert.equal(cur.start,old.start,old.id+' start unchanged');
    assert.equal(cur.end,old.end,old.id+' end unchanged');
  }
  assert.equal(now.get('t059').end,'2027-03-02');
  assert.ok(now.get('t059').end<now.get('t030').start,'Unterlagen liegen vor der Abstimmung vor');
  assert.equal(tpl.state.project.end,v13.project.end);
});

test('LPH3 v1.4 migration stays historic; v1.5 only adds the Bauphysik with the Bauteilkatalog',()=>{
  const v14=migrationState('supabase/migrations/20261114200000_office_lph3_template_v14.sql');
  const tpl={state:migrationState('supabase/migrations/20261115120000_office_lph3_template_v15.sql')};
  const now=new Map(tpl.state.tasks.map(t=>[t.id,t]));
  assert.deepEqual([...now.keys()].filter(id=>!v14.tasks.some(t=>t.id===id)).sort(),['t060','t061']);
  const extra={t022:[{pred:'t060',rel:'EA',lagDays:0}],t023:[{pred:'t060',rel:'AA',lagDays:6}],
    t036:[{pred:'t061',rel:'EA',lagDays:0}],t037:[{pred:'t061',rel:'AA',lagDays:5}]};
  for(const old of v14.tasks){
    const cur=now.get(old.id);
    assert.ok(cur,old.id+' kept');
    assert.equal(cur.name,old.name,old.id);
    assert.equal(cur.start,old.start,old.id+' start unchanged');
    assert.equal(cur.end,old.end,old.id+' end unchanged');
    assert.deepEqual(cur.dependencies,[...old.dependencies,...(extra[old.id]||[])],old.id+' links');
  }
  assert.equal(now.get('t060').start,now.get('t019').start);assert.equal(now.get('t060').end,now.get('t019').end);
  assert.equal(now.get('t061').start,now.get('t033').start);assert.equal(now.get('t061').end,now.get('t033').end);
  assert.equal(tpl.state.project.end,v14.project.end,'Bauphysik does not extend the Muster');
});

test('LPH3 v1.5 migration stays historic; v1.6 only removes the notes',()=>{
  const v15=migrationState('supabase/migrations/20261115120000_office_lph3_template_v15.sql');
  const tpl={state:migrationState('supabase/migrations/20261115190000_office_lph3_template_v16.sql')};
  assert.ok(v15.tasks.some(t=>t.note),'v1.5 hatte Notizen');
  assert.equal(tpl.state.tasks.length,v15.tasks.length);
  const strip=t=>({...t,note:''});
  assert.deepEqual(tpl.state.tasks,v15.tasks.map(strip),'nur die Notizen entfallen');
  const {planningNotes,standLabel,...rest15}=v15.project;
  const {standLabel:label16,...rest16}=tpl.state.project;
  assert.ok(planningNotes&&!('planningNotes' in tpl.state.project));
  assert.equal(label16,'Muster v1.6');
  assert.deepEqual(rest16,rest15);
  assert.deepEqual(tpl.state.groups,v15.groups);
  const hints=read('docs/LPH3-MUSTER-TERMINPLAN-HINWEISE.md');
  for(const t of v15.tasks.filter(t=>t.note))assert.ok(hints.includes(t.note),t.id+' hint kept in docs');
});

test('LPH3 v1.6 migration stays historic; v1.7 only renames M01 (Gari, 30.11.2026)',()=>{
  const v16=migrationState('supabase/migrations/20261115190000_office_lph3_template_v16.sql');
  const tpl=JSON.parse(read('supabase/seed/terminplan-templates.json')).find(x=>x.phase==='LPH3');
  const m01=t=>t.id==='t012';
  assert.equal(v16.tasks.find(m01).name,'M01 · Vorläufige Planungsgrundlagen an beauftragte Fachplaner übermittelt');
  assert.equal(tpl.state.tasks.find(m01).name,'M01 · Vorläufige Planungsgrundlagen an die Fachplaner übermittelt (beauftragte und angefragte)');
  assert.deepEqual(tpl.state.tasks.map(t=>m01(t)?{...t,name:''}:t),v16.tasks.map(t=>m01(t)?{...t,name:''}:t),'sonst unverändert');
  const {standLabel:label17,...rest17}=tpl.state.project,{standLabel:label16,...rest16}=v16.project;
  assert.equal(label16,'Muster v1.6');assert.equal(label17,'Muster v1.7');
  assert.deepEqual(rest17,rest16);
  assert.deepEqual(tpl.state.groups,v16.groups);
});

test('LPH3 v1.7 migration is exactly the reviewed generic seed and never mutates project instances',()=>{
  const sql=read('supabase/migrations/20261201090000_office_lph3_template_v17.sql');
  const tpl=JSON.parse(read('supabase/seed/terminplan-templates.json')).find(x=>x.phase==='LPH3');
  const match=/\$tpl\$([\s\S]*?)\$tpl\$::jsonb/.exec(sql);
  assert.ok(match,'versioned migration contains a JSONB template');
  assert.deepEqual(JSON.parse(match[1]),tpl.state,'deployed migration must match reviewed seed');
  assert.equal(tpl.version,'1.7');
  assert.match(sql,/on conflict \(phase,version\) do nothing/);
  assert.match(sql,/set is_active=false\s+where phase='LPH3' and version<>'1\.7'/);
  assert.doesNotMatch(sql,/office_terminplan_instances|delete\s+from|truncate|drop\s+table/i,
    'existing project instances are not modified');
  assert.ok(tpl.state.tasks.every(t=>!('actualStart' in t)&&!('actualEnd' in t)));
  assert.ok(tpl.state.tasks.every(t=>!t.dependencies.some(d=>'sourceEvidence' in d)));
});

test('PSP identifiers follow structural order even when start dates change or search filters rows',()=>{
  const html=read('terminplan.html');
  const section=html.slice(html.indexOf('function rebuildRows(){'),html.indexOf('function render(){'));
  assert.match(section,/gt\.forEach\(\(t,i\)=>/);
  assert.match(section,/rows\.push\(\{kind:'task',wbs:g\.wbs\+'\.'\+String\(i\+1\)/);
  assert.doesNotMatch(section,/\.sort\(\(a,b\)=>a\.start/);
  const print=html.slice(html.indexOf('function buildPrintRows(){'),html.indexOf('function buildPrintSheet(){'));
  assert.doesNotMatch(print,/\.sort\(\(a,b\)=>a\.start/);
  const csv=html.slice(html.indexOf('function exportCsv(){'),html.indexOf('function download('));
  assert.doesNotMatch(csv,/\.sort\(\(a,b\)=>a\.start/);
});
