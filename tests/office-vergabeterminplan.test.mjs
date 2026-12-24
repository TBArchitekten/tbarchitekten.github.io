// TBA Office · Muster-Vergabeterminplan LPH 6 und 7 (19.12.2026): Netz, Bedarf aus dem Bauzeitenplan, «so spät wie
// möglich», Angebots- und Bindefrist, Prüfungen, Leiste im Terminplan. Gari: «Empieza a construir todo lo que propones
// para el LPH6 y LPH7 … solo Muster Tools». Alle Daten sind erfunden.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const V=require('../vergabe.js'),B=require('../bauzeit.js'),C=require('../office-core.js'),G=require('../gewerke.js'),E=require('../terminplan-engine.js');
const {MUSTER,BERICHT,BAUZEITENPLAN,EINHEITEN,GRUNDLAGEN,BEZUG,BAUBEGINN,FREI}=await import('../scripts/vergabe/muster.mjs');
const {MUSTER:BZP}=await import('../scripts/bauzeitenplan/muster.mjs');
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const migrationen=fs.readdirSync(new URL('../supabase/migrations/',import.meta.url));
const clone=x=>JSON.parse(JSON.stringify(x));
const by=st=>new Map(st.tasks.map(t=>[t.id,t]));

test('Muster: eindeutig, vollständig verknüpft, gültig; 24 Vergabeeinheiten mit der ganzen Kette der LPH 6 und 7',()=>{
  const ids=new Set(MUSTER.tasks.map(t=>t.id));
  assert.equal(ids.size,MUSTER.tasks.length);
  for(const t of MUSTER.tasks)for(const d of t.dependencies)assert.ok(ids.has(d.pred),t.id+' → '+d.pred);
  const a=E.analyze(MUSTER);
  assert.equal(a.errors,0,JSON.stringify(a.issues.slice(0,3)));
  assert.equal(a.issues.filter(i=>i.code==='deadline_overrun').length,0,'kein Auftrag nach dem Bedarf');
  assert.equal(MUSTER.project.phase,'LPH6');assert.equal(MUSTER.project.planArt,'vergabeterminplan');
  assert.equal(MUSTER.project.referenzBGF,750);assert.equal(MUSTER.project.baubeginn,BAUBEGINN);
  assert.equal(EINHEITEN.length,24);assert.equal(BERICHT.einheiten,24);assert.deepEqual(BERICHT.entfallen,[]);
  const codes=new Set(G.STANDARD.map(g=>g.code));
  for(const ve of EINHEITEN)for(const c of ve.gewerke)assert.ok(codes.has(c),ve.nr+' '+c);
  const kategorien=new Set(['arch','fach','ag','cost','qa','bau']);
  for(const t of MUSTER.tasks){
    assert.ok(kategorien.has(t.category),t.id+' '+t.category);
    assert.equal(t.note,'','ein Terminplan enthält keine Notizen (15.11.2026)');
    assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(t.start)&&t.end>=t.start,t.id);
  }
  for(const ve of EINHEITEN){
    const k=MUSTER.tasks.filter(t=>t.ve===ve.nr);
    const schritte=k.map(t=>t.schritt);
    const soll=V.SCHRITTE.filter(s=>(s!=='entscheidung'||ve.entscheidung)&&(s!=='koordination'||ve.lv==='fach'));
    assert.deepEqual(schritte,soll,'Kette VE '+ve.nr);
    // Reihenfolge der Termine entlang der Kette; die Entscheidung liegt parallel zum LV, vor dem Bepreisen.
    const linie=k.filter(t=>t.schritt!=='entscheidung');
    for(let i=1;i<linie.length;i++)assert.ok(linie[i].start>=linie[i-1].end,linie[i].id+' nach '+linie[i-1].id);
    const e=k.find(t=>t.schritt==='entscheidung'),kk=k.find(t=>t.schritt==='kosten');
    if(e)assert.ok(e.start<kk.start&&e.start>=k.find(t=>t.schritt==='lv').start,e.id);
    for(const t of k)assert.equal(t.alap,t.schritt!=='auftrag',t.id+' so spät wie möglich');
    const au=k.find(t=>t.schritt==='auftrag');
    assert.ok(au.deadline&&au.bedarf?.datum===au.deadline&&Number.isInteger(au.earliestOffsetAT),au.id);
    assert.deepEqual(new Set(k.map(t=>t.group)),new Set(['g'+ve.nr]));
    for(const t of k)assert.equal(t.gewerk,ve.gewerke[0]);
    assert.deepEqual(au.fuer,ve.gewerke);
  }
  // Fachplanung schreibt Heizung, Lüftung, Sanitär und Elektro aus; das Büro koordiniert.
  for(const nr of ['09','10']){
    const b=by(MUSTER);
    assert.equal(b.get('ve'+nr+'_lv').category,'fach');assert.equal(b.get('ve'+nr+'_lk').category,'arch');
  }
  assert.deepEqual(MUSTER.groups.filter(g=>!g.collapsed).map(g=>g.id),['g00','g02','g99'],'Grundlagen, Rohbau und Bezug offen, die übrigen zugeklappt');
  assert.ok(MUSTER.tasks.filter(t=>t.type==='milestone'&&t.frist===false).every(t=>['angebotsabgabe','baubeginn','bezug'].includes(t.schritt)));
  // Termine aus dem Bauzeitenplan zur Orientierung, am selben Tag wie dort.
  const bzBy=by(BAUZEITENPLAN);
  for(const t of MUSTER.tasks.filter(t=>t.bezug))assert.equal(t.start,bzBy.get(t.bezug).start,t.id);
  assert.deepEqual(MUSTER.tasks.filter(t=>t.group==='g99').map(t=>t.id),BEZUG.map(t=>t.id));
  assert.equal(MUSTER.project.end,bzBy.get('m601').start,'der Plan reicht bis zur Fertigstellung');
  // Entscheidungen der Bauherrschaft heißen wie im Bauzeitenplan.
  const bz=new Set(BZP.tasks.filter(t=>t.id.startsWith('e_')).map(t=>t.name));
  for(const t of MUSTER.tasks.filter(t=>t.schritt==='entscheidung'))assert.ok(bz.has(t.name),t.name);
});

test('Muster: Bedarf aus dem Bauzeitenplan der Muster-Villa, Puffer, Angebots- und Bindefrist, Grundlagen zuerst',()=>{
  const bzBy=by(BAUZEITENPLAN),frei=new Set(BAUZEITENPLAN.project.calendar.nonWorkingDates);
  assert.equal(bzBy.get('m101').start,BAUBEGINN);
  assert.equal(by(MUSTER).get('bz_m101').start,BAUBEGINN,'Baubeginn laut Bauzeitenplan');
  const zeilen=V.uebersicht(MUSTER);
  assert.equal(zeilen.length,24);
  for(const z of zeilen){
    const ve=EINHEITEN.find(x=>x.nr===z.ve),u=V.UMFANG[ve.umfang];
    const soll=[...(ve.bedarf.vergabe||[]).map(id=>bzBy.get(id)?.end),
      ...(ve.bedarf.beginn||[]).map(id=>bzBy.get(id)&&V.arbeitstag(bzBy.get(id).start,-ve.bedarf.vorlaufAT,frei))].filter(Boolean).sort()[0];
    assert.equal(z.bedarf,soll,'Bedarf VE '+z.ve);
    assert.equal(z.pufferAT,u.puffer,'Puffer VE '+z.ve);
    assert.ok(z.angebotsfristKT>=V.MIN_ANGEBOTSFRIST_KT,'Angebotsfrist VE '+z.ve+': '+z.angebotsfristKT);
    assert.ok(z.bindefristKT<=V.BINDEFRIST_KT,'Bindefrist VE '+z.ve+': '+z.bindefristKT);
    assert.equal(z.angebotsfristAT,u.angebot);
  }
  const fr=by(MUSTER).get('g00_fr');
  assert.ok(MUSTER.tasks.filter(t=>t.schritt==='lv').every(t=>t.start>fr.end),'LV erst nach der Freigabe der Vergabestrategie');
  // Der Plan beginnt so, dass die erste Kette direkt nach den Grundlagen anfängt (Rohbau).
  const erstes=MUSTER.tasks.filter(t=>t.schritt==='lv').sort((a,b)=>a.start.localeCompare(b.start))[0];
  assert.equal(erstes.ve,'02');
  assert.ok(V.arbeitstageZwischen(fr.end,erstes.start,new Set(MUSTER.project.calendar.nonWorkingDates))<=5);
  // Weihnachtspause im Kalender: zwischen 24.12. und 6.1. liegt kein Arbeitstag des Plans.
  for(const t of MUSTER.tasks)for(const d of [t.start,t.end])assert.ok(!(d.slice(5)>='12-24'||d.slice(5)<='01-06'),t.id+' '+d);
  for(const d of FREI)assert.ok(MUSTER.project.calendar.nonWorkingDates.includes(d)||new Date(d+'T00:00:00Z').getUTCDay()%6===0,d);
  // Im Muster bleiben nur die Hinweise zum August (Fenster und Aufzug): sie zeigen, wie die Prüfung arbeitet.
  assert.deepEqual(V.pruefen(MUSTER,{}).map(h=>h.art+':'+h.taskId),['feiertage:ve05_af','feiertage:ve11_af']);
});

test('Migration des Musters gleich dem Skript (nie von Hand); additiv, Phase LPH6',()=>{
  const f=migrationen.find(x=>/_office_lph6_vergabeterminplan_v01\.sql$/.test(x));
  assert.ok(f,'Migration fehlt');
  const sql=read('supabase/migrations/'+f);
  const json=JSON.parse(sql.match(/\$tpl\$(.*)\$tpl\$/s)[1]);
  assert.deepEqual(json,JSON.parse(JSON.stringify(MUSTER)));
  assert.match(sql,/values \('LPH6','Muster-Vergabeterminplan LPH 6 und 7'/);
  assert.match(sql,/on conflict \(phase,version\) do nothing;/);
  assert.doesNotMatch(sql,/\b(drop|delete|truncate|alter)\b/i);
});

test('Terminieren für einen anderen Bauzeitenplan: Vergabeeinheiten ohne Gewerk entfallen, Bedarf und Fristen stimmen',()=>{
  const netz=V.netz({grundlagen:GRUNDLAGEN,einheiten:EINHEITEN,bezug:BEZUG});
  const frei=C.parseNonWorkingDates(B.weihnachtspause(2027,2030)).dates;
  const bz=B.erzeugen({muster:BZP,merkmale:B.standardMerkmale(BZP),baubeginn:'2028-03-06',frei,core:C,projekt:{number:'T-2',name:'Testvilla'},heute:'2027-01-04'}).state;
  const {state,bericht}=V.terminieren(netz,{bauzeitenplan:bz,core:C,frei,projekt:{number:'T-2',name:'Testvilla'},heute:'2027-01-04'});
  assert.deepEqual(bericht.entfallen.map(e=>e.ve).sort(),['01','03','07','11','20','21','22']);
  assert.equal(state.project.name,'T-2 Testvilla · Vergabeterminplan');
  assert.equal(state.project.planArt,'vergabeterminplan');assert.equal(state.project.baubeginn,'2028-03-06');
  assert.equal(new Date(bericht.start+'T00:00:00Z').getUTCDay()===1||!C.isWeekend(new Date(bericht.start+'T00:00:00Z')),true);
  const a=E.analyze(state);
  assert.equal(a.errors,0);assert.equal(a.issues.filter(i=>i.code==='deadline_overrun').length,0);
  for(const z of V.uebersicht(state)){
    assert.ok(z.angebotsfristKT>=10&&z.bindefristKT<=30,'VE '+z.ve);
    assert.ok(z.pufferAT>=5,'VE '+z.ve);
  }
  // Steildach: Dachdeckung und Spengler (v_DA) statt Dachabdichtung trägt den Bedarf der VE 04.
  const b=by(bz),au=by(state).get('ve04_au');
  assert.equal(au.deadline,b.get('v_DA').end);
  assert.ok(!state.groups.some(g=>g.id==='g01'),'Gruppe ohne Vorgänge entfällt');
  assert.throws(()=>V.terminieren(netz,{bauzeitenplan:{tasks:[]},core:C}),/ohne Vorgänge/);
  assert.throws(()=>V.terminieren(netz,{bauzeitenplan:bz}),/office-core/);
});

test('Prüfungen: kurze Angebotsfrist, lange Bindefrist, Bedarf, Weihnachten ohne Pause, Überfälliges, LV-Spitze, Baubeginn',()=>{
  const arten=st=>V.pruefen(st,{heute:''}).map(h=>h.art+':'+h.taskId);
  // Angebotsfrist nur sieben Kalendertage.
  let st=clone(MUSTER),b=by(st);
  b.get('ve05_ab').start=b.get('ve05_ab').end=V.arbeitstag(b.get('ve05_vs').start,5,new Set(st.project.calendar.nonWorkingDates));
  assert.ok(arten(st).includes('angebotsfrist:ve05_af'));
  // Auftrag erst 40 Kalendertage nach der Angebotsabgabe: Bindefrist und Bedarf.
  st=clone(MUSTER);b=by(st);
  const spaet=new Date(b.get('ve02_ab').start+'T00:00:00Z');spaet.setUTCDate(spaet.getUTCDate()+40);
  b.get('ve02_au').start=b.get('ve02_au').end=spaet.toISOString().slice(0,10);
  const h=V.pruefen(st,{});
  assert.ok(h.some(x=>x.art==='bindefrist'&&x.taskId==='ve02_au'&&x.schwere==='hinweis'));
  assert.ok(h.some(x=>x.art==='bedarf'&&x.taskId==='ve02_au'&&x.schwere==='warnung'&&/braucht ihn bis/.test(x.text)));
  // Ohne Weihnachtspause im Kalender: Angebotsfrist und Vergabeentscheidung über die Feiertage.
  st=clone(MUSTER);b=by(st);
  st.project.calendar.nonWorkingDates=C.projectHolidayDates(2026,2031);
  Object.assign(b.get('ve06_af'),{start:'2027-12-13',end:'2028-01-07',durationAT:15});
  Object.assign(b.get('ve06_en'),{start:'2027-12-27',end:'2027-12-31',durationAT:5});
  const w=V.pruefen(st,{}).filter(x=>x.art==='feiertage').map(x=>x.taskId);
  assert.ok(w.includes('ve06_af')&&w.includes('ve06_en'),w.join());
  // Mit verlängerter Frist (Richtdauer plus die Arbeitstage der Feiertage) kein Hinweis mehr.
  b.get('ve06_af').durationAT=25;
  assert.ok(!V.pruefen(st,{}).some(x=>x.taskId==='ve06_af'&&x.art==='feiertage'));
  // Überfällig nur mit «heute» (im Muster nicht).
  st=clone(MUSTER);
  const u=V.pruefen(st,{heute:'2027-09-01'}).filter(x=>x.art==='ueberfaellig').map(x=>x.taskId);
  assert.ok(u.includes('ve05_e')&&u.includes('ve02_au')&&!u.includes('ve05_au'));
  by(st).get('ve02_au').status='Erledigt';
  assert.ok(!V.pruefen(st,{heute:'2027-09-01'}).some(x=>x.taskId==='ve02_au'));
  // Vier Leistungsverzeichnisse des Büros in derselben Woche.
  st=clone(MUSTER);b=by(st);
  for(const nr of ['13','14','15','16'])Object.assign(b.get('ve'+nr+'_lv'),{start:'2028-03-06',end:'2028-03-17'});
  const s=V.pruefen(st,{}).find(x=>x.art==='lv-spitze');
  assert.ok(s&&/KW 10\/2028/.test(s.text)&&/VE 13, VE 14, VE 15, VE 16/.test(s.text),s?.text);
  // Baubeginn im Plan verschoben.
  st=clone(MUSTER);by(st).get('bz_m101').start='2027-07-05';
  assert.ok(arten(st).includes('baubeginn:bz_m101'));
  // Ein fremder Plan bleibt ohne Hinweise.
  assert.deepEqual(V.pruefen({project:{phase:'LPH3'},tasks:[]},{}),[]);
  assert.equal(V.istVergabe(MUSTER),true);assert.equal(V.istVergabe({project:{phase:'LPH8'}}),false);
});

test('Kette und Netz: Eingaben werden geprüft',()=>{
  assert.throws(()=>V.kette({nr:'1',umfang:'M',gewerke:['FE'],bedarf:{vergabe:['v_FE']}}),/zweistellig/);
  assert.throws(()=>V.kette({nr:'01',umfang:'XXL',gewerke:['FE'],bedarf:{vergabe:['v_FE']}}),/Umfang/);
  assert.throws(()=>V.kette({nr:'01',umfang:'M',gewerke:[],bedarf:{vergabe:['v_FE']}}),/ohne Gewerk/);
  assert.throws(()=>V.kette({nr:'01',umfang:'M',gewerke:['FE'],bedarf:{}}),/ohne Bedarf/);
  const ve={nr:'01',titel:'Test',umfang:'S',gewerke:['FE'],bedarf:{vergabe:['v_FE']}};
  assert.throws(()=>V.netz({einheiten:[ve,ve]}),/doppelt/);
  assert.equal(V.kalendertage('2027-12-20','2028-01-03'),14);
  const frei=new Set(['2027-12-24']);
  assert.equal(V.arbeitstag('2027-12-23',1,frei),'2027-12-27');
  assert.equal(V.arbeitstag('2027-12-27',-1,frei),'2027-12-23');
  assert.equal(V.arbeitstageZwischen('2027-12-23','2027-12-28',frei),2);
  assert.equal(V.arbeitstageZwischen('2027-12-28','2027-12-23',frei),-2);
});

test('Leiste im Terminplan: Vergabeübersicht und Hinweise; Muster auch im Dialog (seit 20.12.2026, aus dem Bauzeitenplan)',()=>{
  const tp=read('terminplan.html');
  const i=tp.indexOf('./terminplan-bauzeit.js?v=4'),j=tp.indexOf('./vergabe.js?v=3'),k=tp.indexOf('./terminplan-vergabe.js?v=4');
  assert.ok(i>0&&j>i&&k>j,'Skripte in dieser Reihenfolge');
  assert.match(tp,/<div class="bz-leiste" id="vgLeiste" hidden><\/div>/);
  assert.match(tp,/TBATerminplanVergabe\?\.mount\(\{sb,read:\(\)=>data,write:next=>\{data=next;render\(\)\},canEdit:\(\)=>canEdit&&!saveConflict,\n\s+focus:id=>selectAuditTask\(id\),heute:\(\)=>localIsoToday\(\),istMuster:\(\)=>!!TEMPLATE_ID,toast:m=>toast\(m\)\}\)/);
  assert.match(tp,/window\.TBATerminplanVergabe\?\.refresh\(\);/);
  assert.match(tp,/vergabe\?'Vergabeterminplan'/);
  assert.match(tp,/Vorbereitung der Vergabe \(LPH 6\) · Mitwirkung bei der Vergabe \(LPH 7\)/);
  const op=read('app/office-projects.js');
  assert.match(op,/phase==='LPH6'\?'Vergabeterminplan'/);
  assert.match(op,/const available=templates\.filter\(x=>x\.phase&&x\.state\);/);
  assert.match(op,/const VG_SKRIPT='\.\.\/vergabe\.js\?v=3';/);
  // Die Leiste in einem nachgebauten DOM.
  const host={hidden:true,innerHTML:'',addEventListener(_,f){this.klick=f}};
  globalThis.document={getElementById:id=>id==='vgLeiste'?host:null};
  globalThis.TBA_VERGABE=V;
  require('../terminplan-vergabe.js');
  const L=globalThis.TBATerminplanVergabe;
  let fokus='';
  L.mount({read:()=>MUSTER,focus:id=>{fokus=id},heute:()=>'2028-09-01',istMuster:()=>true});
  L.refresh();
  assert.equal(host.hidden,false);
  assert.match(host.innerHTML,/<strong class="bz-titel">Vergabeterminplan<\/strong>/);
  assert.match(host.innerHTML,/Baubeginn laut Bauzeitenplan 07\.06\.2027/);
  assert.match(host.innerHTML,/24 Vergabeeinheiten/);
  assert.match(host.innerHTML,/Vergabe: 2 Hinweise/,'im Muster ohne «überfällig»');
  const klick=vg=>host.klick({target:{closest:()=>({dataset:vg})}});
  klick({vg:'uebersicht'});
  assert.equal((host.innerHTML.match(/<tr/g)||[]).length,25,'Kopf und 24 Vergabeeinheiten');
  assert.match(host.innerHTML,/<th scope="col">Bindefrist<\/th>/);
  klick({vg:'hinweise'});
  assert.match(host.innerHTML,/class="bz-liste"/);assert.doesNotMatch(host.innerHTML,/vg-tabelle/);
  klick({vg:'zeigen',id:'ve05_af'});assert.equal(fokus,'ve05_af');
  L.mount({read:()=>({project:{phase:'LPH3'},tasks:[]}),focus(){},heute:()=>'',istMuster:()=>false});
  L.refresh();assert.equal(host.hidden,true);assert.equal(host.innerHTML,'');
  const js=read('terminplan-vergabe.js');
  assert.doesNotMatch(js,/#[0-9a-f]{3,6}\b|rgb\(/i,'Farben nur aus den Tokens');
  delete globalThis.document;
});

test('Hinweise zum Muster: Quellen und Annahmen dokumentiert',()=>{
  const doc=read('docs/VERGABETERMINPLAN-MUSTER-HINWEISE.md')+read('docs/technik/VERGABETERMINPLAN-MUSTER-HINWEISE.md');
  for(const s of ['HOAI','Anlage 10.1','VOB/A','§ 10','zehn Kalendertagen','30 Kalendertage','750 m²','Weihnachtspause','scripts/vergabe/muster.mjs'])
    assert.ok(doc.includes(s),s);
});

// Lücke 3 der Systemkarte (20.12.2026): der Vergabeterminplan für ein Projekt.
test('Für ein Projekt: aus dem Muster wie aus dem Netz gerechnet, ohne Kalender und Bezugsgröße der Muster-Villa, als Entwurf mit Herkunft',()=>{
  const frei=C.parseNonWorkingDates(B.weihnachtspause(2027,2030)).dates;
  const bz=B.erzeugen({muster:BZP,merkmale:B.standardMerkmale(BZP),baubeginn:'2028-03-06',frei,core:C,projekt:{number:'T-2',name:'Testvilla'},heute:'2027-01-04'}).state;
  const netz=V.netz({grundlagen:GRUNDLAGEN,einheiten:EINHEITEN,bezug:BEZUG});
  const ausNetz=V.terminieren(netz,{bauzeitenplan:bz,core:C,frei,projekt:{number:'T-2',name:'Testvilla'},heute:'2027-01-04'});
  const r=V.fuerProjekt({muster:MUSTER,bauzeitenplan:{id:'bz-9',updated_at:'2027-01-03T10:00:00Z',state:bz},core:C,frei,projekt:{number:'T-2',name:'Testvilla'},heute:'2027-01-04'});
  assert.deepEqual(r.state.tasks.map(t=>[t.id,t.start,t.end]),ausNetz.state.tasks.map(t=>[t.id,t.start,t.end]));
  assert.deepEqual(r.state.project.calendar,ausNetz.state.project.calendar);
  assert.deepEqual(r.bericht,ausNetz.bericht);
  const p=r.state.project;
  assert.deepEqual([p.entwurf,p.standLabel,p.planArt,p.baubeginn,p.referenzBGF],[true,'Entwurf','vergabeterminplan','2028-03-06',undefined]);
  assert.deepEqual(p.ausBauzeitenplan,{id:'bz-9',stand:'2027-01-03',zeit:'2027-01-03T10:00:00Z'});
  assert.equal(E.analyze(r.state).errors,0);
  assert.equal(MUSTER.project.referenzBGF,750,'das Muster selbst bleibt unverändert');
  // Ein Bauzeitenplan als Stand ohne Hülle geht auch; dann ohne Herkunft.
  assert.equal(V.fuerProjekt({muster:MUSTER,bauzeitenplan:bz,core:C,frei,projekt:{number:'T-2',name:'Testvilla'}}).state.project.ausBauzeitenplan,undefined);
  assert.throws(()=>V.fuerProjekt({muster:{tasks:[]},bauzeitenplan:bz,core:C}),/Muster des Vergabeterminplans fehlt/);
  assert.throws(()=>V.fuerProjekt({muster:MUSTER,bauzeitenplan:{state:{tasks:[]}},core:C}),/ohne Vorgänge/);
});

// Der Bauzeitenplan ändert sich fast immer noch einmal; der Vergabeterminplan soll dann folgen, ohne dass jemand ihn neu anlegt (23.12.2026).
const NZ=(()=>{
  const frei=C.parseNonWorkingDates(B.weihnachtspause(2027,2031)).dates,bz=bb=>B.erzeugen({muster:BZP,merkmale:B.standardMerkmale(BZP),baubeginn:bb,frei,core:C,projekt:{number:'T-2',name:'Testvilla'},heute:'2027-01-04'}).state;
  const huelle=(state,zeit='2027-01-05T10:00:00Z')=>({id:'bz-1',updated_at:zeit,state}),plan=b=>V.fuerProjekt({muster:MUSTER,bauzeitenplan:huelle(b,'2027-01-03T10:00:00Z'),core:C,frei,projekt:{number:'T-2',name:'Testvilla'},heute:'2027-01-04'}).state;
  return {bz,huelle,plan,alt:bz('2028-03-06')};
})();
test('Nachziehen: Hat noch nichts begonnen, stehen danach dieselben Termine da wie in einem neu gerechneten Plan',()=>{
  const p=NZ.plan(NZ.alt),kopie=JSON.stringify(p);
  for(const bb of ['2028-04-18','2028-02-07','2027-10-04']){
    const b=NZ.bz(bb),soll=by(NZ.plan(b)),n=V.nachziehen(p,{bauzeitenplan:NZ.huelle(b),heute:'2027-01-04'});
    for(const t of n.state.tasks.filter(t=>t.ve))assert.deepEqual([t.start,t.end,t.deadline],[soll.get(t.id).start,soll.get(t.id).end,soll.get(t.id).deadline],bb+' '+t.id);
    assert.ok(n.zeilen.length>=15&&n.zeilen.every(z=>z.bewegt&&z.pufferAT>=5),bb);assert.deepEqual(n.baubeginn,{alt:'2028-03-06',neu:bb});assert.deepEqual(n.beziehungen,[]);assert.equal(E.analyze(n.state).errors,0);
    assert.deepEqual(n.state.project.ausBauzeitenplan,{id:'bz-1',stand:'2027-01-05',zeit:'2027-01-05T10:00:00Z'});assert.equal(n.state.tasks.find(t=>t.bezug==='m101').start,bb,'der Baubeginn zur Orientierung');
  }
  assert.equal(JSON.stringify(p),kopie,'gerechnet wird auf einer Kopie');
  const b=clone(NZ.alt);b.tasks[0].name+=' (neu)';const n=V.nachziehen(p,{bauzeitenplan:NZ.huelle(b),heute:'2027-01-04'});assert.deepEqual([n.zeilen,n.baubeginn.alt===n.baubeginn.neu],[[],true],'ein neuer Text betrifft keine Vergabe');
});
test('Nachziehen mitten im Ablauf: Was bei den Bietern oder vergeben ist, bleibt; in die Vergangenheit rückt nichts',()=>{
  const p=NZ.plan(NZ.alt),k=ve=>s=>p.tasks.find(t=>t.ve===ve&&t.schritt===s),fertig=(ve,...l)=>{for(const s of l)Object.assign(k(ve)(s)||{},{status:'Abgeschlossen',progress:100})},alles=['entscheidung','lv','koordination','kosten','freigabe','versand','angebotsfrist','angebotsabgabe','wertung','vorschlag','vergabeentscheidung','auftrag'];
  fertig('02',...alles);fertig('05',...alles.slice(0,6));const heute=k('05')('versand').start,frueher=NZ.bz('2028-01-10'),n=V.nachziehen(p,{bauzeitenplan:NZ.huelle(frueher),heute}),z=ve=>n.zeilen.find(x=>x.ve===ve),neu=by(n.state);
  assert.deepEqual([z('02').grund,z('02').bewegt,z('05').grund,z('05').bewegt],['vergeben',false,'beimBieter',false]);for(const t of p.tasks.filter(t=>t.ve==='02'||t.ve==='05'))assert.deepEqual([neu.get(t.id).start,neu.get(t.id).end],[t.start,t.end],t.id);
  assert.equal(neu.get('ve05_au').deadline,z('05').bedarf.neu,'nur der Bedarf wird nachgetragen');assert.ok(z('05').pufferAT<0,'und es steht da, dass er nicht mehr reicht');
  for(const t of n.state.tasks)if(t.ve&&!/^(02|05)$/.test(t.ve))assert.ok(t.start>=heute,t.id+' '+t.start);
  // Reicht die Zeit nicht, wird der Puffer kleiner, bis der Auftrag nach dem Bedarf liegt; die Dauern bleiben.
  const eng=n.zeilen.filter(x=>x.bewegt&&x.pufferAT<5);assert.ok(eng.length>0);for(const x of eng)for(const s of ['lv','angebotsfrist'])assert.equal(V.arbeitstageZwischen(neu.get('ve'+x.ve+(s==='lv'?'_lv':'_af')).start,neu.get('ve'+x.ve+(s==='lv'?'_lv':'_af')).end,new Set(p.project.calendar.nonWorkingDates)),V.arbeitstageZwischen(k(x.ve)(s).start,k(x.ve)(s).end,new Set(p.project.calendar.nonWorkingDates)));
  assert.equal(E.analyze(n.state).errors,0);
});
test('Nachziehen achtet, was das Büro selbst entschieden hat: ein früher gelegter Auftrag bleibt früher; eine Vergabe ohne Bedarf wird nur genannt',()=>{
  const p=NZ.plan(NZ.alt),kal=new Set(p.project.calendar.nonWorkingDates);for(const t of p.tasks.filter(t=>t.ve==='16'))for(const f of ['start','end'])t[f]=V.arbeitstag(t[f],-10,kal);
  const b=NZ.bz('2028-04-18');b.tasks=b.tasks.filter(t=>!(p.tasks.find(x=>x.id==='ve19_au').bedarf.vergabe||[]).concat(p.tasks.find(x=>x.id==='ve19_au').bedarf.beginn||[]).includes(t.id));
  const n=V.nachziehen(p,{bauzeitenplan:NZ.huelle(b),heute:'2027-01-04'}),z=ve=>n.zeilen.find(x=>x.ve===ve);assert.equal(z('16').pufferAT,15,'fünf Tage Puffer und die zehn des Büros');
  assert.deepEqual([z('19').grund,z('19').bewegt,z('19').bedarf.neu],['entfallen',false,null]);assert.equal(n.state.tasks.find(t=>t.id==='ve19_au').start,p.tasks.find(t=>t.id==='ve19_au').start);
  // Hängt eine Vergabe an einer anderen und stimmt das danach nicht mehr, steht es da.
  const q=NZ.plan(NZ.alt);q.tasks.find(t=>t.id==='ve05_lv').dependencies=[{pred:'ve02_au',rel:'EA',lagDays:1}];q.tasks.filter(t=>t.ve==='02').forEach(t=>{t.status='Abgeschlossen';t.progress=100});q.tasks.find(t=>t.id==='ve02_au').start=q.tasks.find(t=>t.id==='ve02_au').end=V.arbeitstag(q.tasks.find(t=>t.id==='ve05_lv').start,-1,kal);
  assert.deepEqual(V.nachziehen(q,{bauzeitenplan:NZ.huelle(NZ.bz('2028-02-07')),heute:'2027-01-04'}).beziehungen.map(x=>x.nach),[q.tasks.find(t=>t.id==='ve05_lv').name]);assert.throws(()=>V.nachziehen(p,{bauzeitenplan:{state:{tasks:[]}}}),/ohne Vorgänge/);
});

test('Leiste im Projekt: Entwurf freigeben (dann in den Fristen), Herkunft und «seitdem geändert» aus dem Bauzeitenplan; im Muster nie',async()=>{
  const host={hidden:true,innerHTML:'',addEventListener(_,f){this.klick=f}};
  globalThis.document={getElementById:id=>id==='vgLeiste'?host:null};
  globalThis.TBA_VERGABE=V;
  require('../terminplan-vergabe.js');
  const L=globalThis.TBATerminplanVergabe;
  const plan=clone(MUSTER);
  plan.project={...plan.project,entwurf:true,standLabel:'Entwurf',ausBauzeitenplan:{id:'bz-1',stand:'2026-12-18',zeit:'2026-12-18T09:30:00Z'}};
  let geschrieben=null,toast='',bzZeit='2026-12-19T07:00:00Z';
  const sb={from:t=>{assert.equal(t,'office_terminplan_instances');const q={select:()=>q,eq:(k,v)=>{assert.deepEqual([k,v],['id','bz-1']);return q},
    maybeSingle:async()=>({data:bzZeit?{id:'bz-1',updated_at:bzZeit,is_archived:false}:null,error:null})};return q}};
  const gefragt=[];globalThis.TBA_FENSTER={ja:async(frage,{text}={})=>{gefragt.push(frage+' '+text);return true}};
  L.mount({sb,read:()=>plan,write:d=>{geschrieben=d},canEdit:()=>true,focus(){},heute:()=>'2026-12-21',istMuster:()=>false,toast:m=>{toast=m}});
  L.refresh();
  assert.match(host.innerHTML,/<span class="bz-chip bz-entwurf">Entwurf<\/span><span class="bz-text">Noch nicht in den Fristen des Teams\.<\/span><button type="button" class="btn" data-vg="freigeben">Freigeben<\/button>/);
  assert.match(host.innerHTML,/Aus dem Bauzeitenplan vom 18\.12\.2026<\/span>/);
  await new Promise(r=>setTimeout(r,0));
  assert.match(host.innerHTML,/<span class="bz-text">Aus dem Bauzeitenplan vom 18\.12\.2026 · seitdem geändert \(19\.12\.2026\)<\/span>/,'was es bedeutet, steht da, sobald der ganze Plan gelesen ist (tests/browser)');
  await host.klick({target:{closest:()=>({dataset:{vg:'freigeben'}})}});assert.match(gefragt[0],/^Den Vergabeterminplan freigeben\? Danach stehen seine Meilensteine in den Fristen des Teams/);
  assert.deepEqual([geschrieben.project.entwurf,geschrieben.project.freigegeben,geschrieben.project.standLabel,geschrieben.project.standDate],[false,{am:'2026-12-21'},'Freigegeben','2026-12-21']);
  assert.equal(toast,'Vergabeterminplan freigegeben.');
  assert.equal(plan.project.entwurf,true,'geschrieben wird eine Kopie');
  // Ohne Recht zum Bearbeiten und im Muster: kein Knopf, kein Schreiben.
  geschrieben=null;
  L.mount({sb,read:()=>plan,write:d=>{geschrieben=d},canEdit:()=>false,focus(){},heute:()=>'2026-12-21',istMuster:()=>false});
  L.refresh();assert.doesNotMatch(host.innerHTML,/data-vg="freigeben"/);
  await host.klick({target:{closest:()=>({dataset:{vg:'freigeben'}})}});assert.equal(geschrieben,null);assert.equal(gefragt.length,1,'gefragt wird nur, wo es auch geht');
  L.mount({sb,read:()=>plan,write:d=>{geschrieben=d},canEdit:()=>true,focus(){},heute:()=>'2026-12-21',istMuster:()=>true});
  L.refresh();assert.doesNotMatch(host.innerHTML,/data-vg="freigeben"/);
  const fertig=clone(plan);fertig.project.entwurf=false;fertig.project.freigegeben={am:'2026-12-21'};
  L.mount({sb,read:()=>fertig,write(){},canEdit:()=>true,focus(){},heute:()=>'2026-12-21',istMuster:()=>false});
  L.refresh();assert.match(host.innerHTML,/<span class="bz-text">Freigegeben am 21\.12\.2026<\/span>/);
  delete globalThis.document;delete globalThis.TBA_FENSTER;
});

// Ein Vergabeterminplan hat elf Vorgänge je Einheit. Bis 23.12.2026 nahm der Assistent des Terminplans höchstens 160 an und antwortete hier gar nicht.
test('Der Assistent des Terminplans bekommt auch einen großen Plan: alle Vorgänge, in knapper Form; kleine Pläne wie bisher',async()=>{
  const A=await import('../supabase/functions/office-terminplan-ai/core.mjs'),S=require('../terminplan-schritte.js'),x=A.toContext(MUSTER,'LPH6','ve05_vs');
  assert.ok(MUSTER.tasks.length>160);assert.deepEqual(x.tasks.map(t=>t.id),MUSTER.tasks.map(t=>t.id));assert.equal(x.selected_task_id,'ve05_vs');assert.ok(JSON.stringify(x).length<60000,String(JSON.stringify(x).length));assert.match(x.format,/relation and lag/);
  const vs=x.tasks.find(t=>t.id==='ve05_vs');assert.deepEqual([vs.start,vs.type,vs.predecessors],[by(MUSTER).get('ve05_vs').start,'milestone',['ve05_fr EA+1']]);assert.deepEqual(x.tasks.find(t=>t.id==='ve05_ab').predecessors,['ve05_af EA']);
  const klein=A.toContext(BZP,'LPH8',null);assert.equal(klein.format,undefined);assert.deepEqual(Object.keys(klein.tasks[0].predecessors[0]||{task_id:1,relation:1,lag_workdays:1}),['task_id','relation','lag_workdays']);
  const viele=n=>({project:{},groups:[],tasks:Array.from({length:n},(_,i)=>({id:'x'+i,name:'Vorgang',start:'2027-01-04',end:'2027-01-05'}))});assert.equal(A.toContext(viele(450),'LPH6',null).tasks.length,450);assert.throws(()=>A.toContext(viele(451),'LPH6',null),/plan_too_large/);
  // Der Planer rechnet mit seinem eigenen Bild des Plans; auch dort fehlt nur, was nichts sagt.
  const k=S.kontext(MUSTER,{heute:'2027-01-11'}),v=k.vorgaenge.find(t=>t.id==='ve05_vs');assert.equal(k.vorgaenge.length,MUSTER.tasks.length);assert.match(k.kurzform,/Fehlt ein Feld/);assert.deepEqual([v.deadline,v.status,v.kritisch,v.vorgaenger],[undefined,undefined,undefined,[{id:'ve05_fr',art:'EA',abstand_at:1}]]);assert.ok(k.vorgaenge.find(t=>t.id==='ve05_au').deadline);
  assert.equal(S.kontext(BZP,{heute:'2027-01-11'}).kurzform,undefined);
});
