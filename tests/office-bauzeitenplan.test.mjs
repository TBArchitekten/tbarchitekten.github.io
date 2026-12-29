// TBA Office · Bauzeitenplan (LPH 8, 08.12.2026): Muster, Zuschnitt aus der Kostenberechnung, «so spät wie möglich»,
// Prüfungen des Bauablaufs, Bauherren-Ansicht mit Mittelabfluss, Fristen und Pages. Gari: «Integra el Bauzeitplan tal
// como lo propones … tiene que ser mejor que las otras herramientas». Alle Daten sind erfunden.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const R=require('../kosten-rechnen.js'),G=require('../gewerke.js'),B=require('../bauzeit.js'),C=require('../office-core.js');
const E=require('../terminplan-engine.js'),A=require('../bauablauf.js'),K=require('../projekt-hub-kern.js');
const {MUSTER,VORGAENGE}=await import('../scripts/bauzeitenplan/muster.mjs');
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const migrationen=fs.readdirSync(new URL('../supabase/migrations/',import.meta.url));

// Eine erfundene Villa: KG und Bezeichnung, Beträge nur, damit die Gewerke «da» sind.
const kb=(pos,bgf=400)=>({schema:R.SCHEMA,ustProzent:'19',bezug:{BGF:String(bgf)},
  katalog:[...new Set(pos.flatMap(([kg])=>[kg[0]+'00',kg.slice(0,2)+'0',kg]))].map(kg=>({kg,titel:'KG '+kg})),
  positionen:pos.map(([kg,titel,betrag=10000],i)=>({id:'p'+i,kg,titel,modus:'betrag',betrag:String(betrag)}))});
const VILLA=[['311','Baugrube'],['322','Bodenplatte'],['325','Bauwerksabdichtung'],['331','Außenwände UG Stahlbeton'],['331','Außenwände EG und OG Mauerwerk'],
  ['351','Decken Stahlbeton'],['361','Dachstuhl Holz, Sparren'],['363','Ziegeldeckung'],['334','Fenster Holz-Alu'],['335','Außenputz WDVS'],['345','Innenputz'],
  ['342','Trockenbauwand GK'],['353','Heizestrich'],['353','Parkett Eiche'],['353','Fliesen Bad'],['345','Malerarbeiten'],['344','Innentür'],['359','Geländer Stahl'],
  ['411','Abwasser'],['423','Fußbodenheizung'],['440','Elektro'],['533','Terrasse'],['573','Pflanzung'],['610','Küche'],['222','Hausanschluss Wasser']];
const HOLZVILLA=[...VILLA.filter(([kg,t])=>!(kg==='331'&&/EG/.test(t))&&kg!=='351'),['331','Holzrahmen-Außenwand KVH'],['351','Decke über UG Stahlbeton'],
  ['351','Decke über EG Brettsperrholz'],['341','Stahlbeton-Innenwand Kern (UG+EG+OG)'],['429','Sauna'],['559','Whirlpool'],['461','Aufzug']];
function plan(posten,{baubeginn='2027-04-12',bgf=400,vergaben=new Map()}={}){
  const k=G.index(null),m=B.merkmale(kb(posten,bgf),{R,G,katalog:k});
  const frei=C.parseNonWorkingDates(B.weihnachtspause(2026,2028)).dates;
  const {state:st,bericht}=B.erzeugen({muster:MUSTER,merkmale:m,vergaben,katalog:k,baubeginn,frei,core:C,projekt:{number:'T-1',name:'Testvilla'},heute:'2026-12-08'});
  return {m,z:{bericht},st,by:new Map(st.tasks.map(t=>[t.id,t]))};
}

test('Muster: eindeutig, vollständig verknüpft, ohne Zyklus; Gewerke aus dem Katalog; Vorläufe so spät wie möglich',()=>{
  const ids=new Set(MUSTER.tasks.map(t=>t.id));
  assert.equal(ids.size,MUSTER.tasks.length);
  for(const t of MUSTER.tasks)for(const d of t.dependencies)assert.ok(ids.has(d.pred),t.id+' → '+d.pred);
  assert.equal(E.analyze(MUSTER).issues.filter(i=>i.code==='cycle').length,0);
  const codes=new Set(G.STANDARD.map(g=>g.code));
  for(const t of MUSTER.tasks){
    if(t.gewerk)assert.ok(codes.has(t.gewerk),t.id+' '+t.gewerk);
    for(const c of t.fuer||[])assert.ok(codes.has(c),t.id+' '+c);
  }
  for(const t of MUSTER.tasks.filter(t=>t.id.startsWith('e_'))){assert.equal(t.category,'ag');assert.equal(t.alap,true);assert.equal(t.type,'milestone')}
  for(const t of MUSTER.tasks.filter(t=>t.id.startsWith('l_'))){assert.equal(t.lieferzeit,true);assert.equal(t.alap,true)}
  for(const t of MUSTER.tasks.filter(t=>t.id.startsWith('v_')))assert.equal(t.alap,true);
  assert.equal(MUSTER.tasks.find(t=>t.id==='m101').earliestOffsetAT,40);
  assert.deepEqual(MUSTER.tasks.filter(t=>t.bauherr).map(t=>t.id).sort(),['m101','m102','m201','m501','m601','m602']);
  assert.equal(MUSTER.groups.find(g=>g.id==='g00').collapsed,true,'Vergabe und Lieferzeiten zugeklappt');
  assert.ok(MUSTER.tasks.every(t=>t.note===''),'ein Terminplan enthält keine Notizen (15.11.2026)');
  // Gewerke mit langem Vorlauf haben ihre Kette: Vergabe und Lieferzeit.
  // (HA ist selbst der Antrag beim Versorger; AU, die lose Ausstattung, kommt nach der Übergabe.)
  for(const g of G.STANDARD.filter(g=>g.vorlauf>=6&&!['HA','AU'].includes(g.code)))
    assert.ok(MUSTER.tasks.some(t=>t.id==='l_'+g.code),'Lieferzeit fehlt: '+g.code);
});

test('Migration des Musters gleich dem Skript (nie von Hand)',()=>{
  const f=migrationen.find(x=>/_office_lph8_bauzeitenplan_v01\.sql$/.test(x));
  assert.ok(f,'Migration fehlt');
  const sql=read('supabase/migrations/'+f);
  const json=JSON.parse(sql.match(/\$tpl\$(.*)\$tpl\$/s)[1]);
  assert.deepEqual(json,JSON.parse(JSON.stringify(MUSTER)));
  assert.match(sql,/values \('LPH8','Muster-Bauzeitenplan',/);
  assert.match(sql,/on conflict \(phase,version\) do nothing;/);
  assert.doesNotMatch(sql,/\bupdate\b|\bdelete\b/i,'additiv: kein anderes Muster und keine Instanz');
});

test('Zuschnitt: Villa massiv mit Keller; nur Gewerke der Kostenberechnung; Baubeginn am gewünschten Tag',()=>{
  const {m,z,st,by}=plan(VILLA);
  assert.equal(m.keller,true);assert.equal(m.holzbau,false);assert.equal(m.holzdach,true);assert.equal(m.innenputz,true);assert.equal(m.fbh,true);
  assert.equal(by.get('m101').start,'2027-04-12');
  assert.ok(by.has('t109')&&!by.has('t111')&&!by.has('t110'),'massiv: Rohbau EG/OG, kein Holzbau');
  assert.ok(!by.has('t416')&&!by.has('t505')&&!by.has('t304'),'ohne Sauna, Pool, Aufzug');
  assert.ok(!by.has('e_KA')&&!by.has('l_AZ'));
  assert.deepEqual(z.bericht.ohneVorgang,[]);
  // Kein Vorgang hängt an einem entfallenen; das Netz ist gültig.
  const ids=new Set(st.tasks.map(t=>t.id));
  for(const t of st.tasks)for(const d of t.dependencies)assert.ok(ids.has(d.pred),t.id+' → '+d.pred);
  assert.deepEqual(E.analyze(st).issues.filter(i=>i.severity==='error').map(i=>i.code+' '+i.taskId),[]);
  // Reihenfolge des Bauablaufs.
  const vor=(a,b)=>assert.ok(by.get(a).end<=by.get(b).start,a+' vor '+b);
  for(const [a,b] of [['m101','t104'],['t106','t109'],['m102','t201'],['m201','t302'],['t302','t403'],['t405','t406'],['m401','t410'],['t410','t414'],['t417','t601'],['m601','m602']])vor(a,b);
  // Ohne Gruppe bleibt keine leere Gruppe stehen.
  for(const g of st.groups)assert.ok(st.tasks.some(t=>t.group===g.id),g.id);
  // Entwurf mit Namen, Art und Baubeginn; die Pflanzung fiele in den Winter und rückt ins Frühjahr.
  assert.deepEqual([st.project.name,st.project.planArt,st.project.entwurf,st.project.baubeginn],['T-1 Testvilla · Bauzeitenplan','bauzeitenplan',true,'2027-04-12']);
  assert.equal(z.bericht.pflanzung,'2028-03-01');
  assert.equal(by.get('t506').start,'2028-03-01');
  assert.equal(B.pflanzfenster(st),null,'danach im Fenster');
});

test('Außenanlagen nicht im Winter: Beginn am 1. März, die Fertigstellung bleibt',()=>{
  // Fertigstellung und Übergabe hängen nicht an den Außenanlagen (Gruppe 05): die Verschiebung kostet keinen Tag.
  const byM=new Map(MUSTER.tasks.map(t=>[t.id,t])),vorher=new Set(),stapel=['m602'];
  while(stapel.length)for(const d of byM.get(stapel.pop()).dependencies)if(!vorher.has(d.pred)){vorher.add(d.pred);stapel.push(d.pred)}
  assert.ok([...vorher].every(id=>byM.get(id).group!=='g05'),'Übergabe ohne Außenanlagen');
  // Baubeginn im Juni: Gelände im Dezember, Beläge im Januar. Sie beginnen am 1. März, ohne Hinweis zur Witterung.
  const {by,st,z}=plan(VILLA,{baubeginn:'2027-06-07'});
  assert.equal(z.bericht.aussenanlagen,'2028-03-01');
  assert.equal(by.get('t502').start,'2028-03-01');
  assert.ok(by.get('t503').start>by.get('t502').end&&by.get('t506').start>by.get('t503').end);
  assert.equal(B.aussenanlagenFenster(st),null,'danach nicht im Winter');
  assert.ok(B.pruefen(st,{heute:'2026-12-08'}).every(h=>by.get(h.taskId)?.group!=='g05'),'kein Hinweis zu den Außenanlagen');
  // Im Herbst fertig: nichts verschoben.
  assert.equal(plan(VILLA).z.bericht.aussenanlagen,null);
});

test('So spät wie möglich: Entscheidung, Vergabe und Lieferzeit liegen direkt vor der Montage',()=>{
  const {by,st}=plan(VILLA);
  const cal=E.calendarOf(st);
  // Fenster: Entscheidung → Vergabe (20 AT) → Lieferzeit (50 AT) → Montage, jeweils am nächsten Arbeitstag.
  assert.equal(E.shiftWorkdays(by.get('e_FE').start,1,cal),by.get('v_FE').start);
  assert.equal(E.shiftWorkdays(by.get('v_FE').end,1,cal),by.get('l_FE').start);
  assert.ok(by.get('l_FE').end<by.get('t204').start);
  // Vergabe Rohbau endet zehn Arbeitstage vor dem Baubeginn; die Baugenehmigung eine Woche davor.
  assert.equal(E.shiftWorkdays(by.get('v_BM').end,10,cal),by.get('m101').start);
  assert.equal(E.shiftWorkdays(by.get('m100').start,5,cal),by.get('m101').start);
  // Ohne «alap» bleibt die Rechnung wie bisher (LPH-5-Muster).
  const lph5={project:{start:'2027-01-04',scheduleModel:'network-v1'},groups:[],tasks:[
    {id:'a',type:'milestone',durationAT:0,dependencies:[]},{id:'b',type:'task',durationAT:5,dependencies:[]},{id:'c',type:'task',durationAT:5,dependencies:[{pred:'b',rel:'EA',lagDays:10}]}]};
  const s=C.cloneStateForProject(lph5,{start:'2027-01-04',number:'T',name:'T',phase:'LPH5',version:'x',today:'2027-01-04'});
  assert.equal(s.tasks.find(t=>t.id==='a').start,'2027-01-04');
  assert.equal(s.tasks.find(t=>t.id==='b').start,'2027-01-04');
  // Mit «alap» rückt ein Vorgänger an seinen Nachfolger heran.
  const alap=JSON.parse(JSON.stringify(lph5));alap.tasks[1].alap=true;
  const t=C.cloneStateForProject(alap,{start:'2027-01-04',number:'T',name:'T',phase:'LPH8',version:'x',today:'2027-01-04'});
  assert.equal(t.tasks.find(x=>x.id==='b').start,'2027-01-04','Nachfolger hängt an b: b bleibt, wo es frühestens geht');
});

test('Holzbau-Villa: Varianten, Größe skaliert, laufende Vergaben aus den Kostenvergleichen',()=>{
  const vergaben=B.vergabeStand([{titel:'Holzbau',state:{bieter:[{},{}],vergabe:{bieter:''},stand:'2026-11-19'}},
    {titel:'Fenster',state:{bieter:[{}],vergabe:{bieter:'Firma A'}}},{titel:'Unbekannt',state:{bieter:[{}]}}],{G});
  assert.deepEqual([...vergaben.keys()],['ZI','FE']);
  const {m,z,by}=plan(HOLZVILLA,{bgf:900,vergaben});
  assert.equal(m.holzbau,true);assert.equal(m.massivteile,true);assert.equal(m.sauna,true);assert.equal(m.pool,true);
  assert.ok(by.has('t111')&&by.has('t110')&&!by.has('t109'),'Holzbau mit Kern, ohne Rohbau EG/OG massiv');
  assert.ok(by.has('t416')&&by.has('t505')&&by.has('t304'));
  assert.equal(z.bericht.faktor,1.5,'√(900/400)');
  assert.equal(by.get('t111').durationAT,15,'Ausführung skaliert');
  assert.equal(by.get('l_ZI').durationAT,40,'Lieferzeit nicht');
  assert.equal(by.get('t406').durationAT,30,'Trocknung nicht');
  assert.deepEqual([by.get('v_ZI').durationAT,by.get('v_ZI').status],[5,'In Bearbeitung']);
  assert.deepEqual([by.get('v_FE').durationAT,by.get('v_FE').status,by.get('v_FE').progress],[1,'Abgeschlossen',100]);
  assert.equal(B.faktor(100),0.75);assert.equal(B.faktor(5000),1.6);assert.equal(B.faktor(null),1);
});

test('Ohne Kostenberechnung: Standard-Villa; Weihnachtspause; Startdatum acht Wochen vor dem Baubeginn',()=>{
  const m=B.standardMerkmale(MUSTER);
  const z=B.zuschneiden(MUSTER,m,{katalog:G.index(null)});
  assert.ok(z.state.tasks.some(t=>t.id==='t109')&&!z.state.tasks.some(t=>t.id==='t111'));
  assert.equal(B.weihnachtspause(2026,2027),'24.12.2026–06.01.2027, 24.12.2027–06.01.2028');
  const frei=new Set(C.projectHolidayDates(2027,2027,[]));
  assert.equal(B.startVor('2027-04-12',5,frei),'2027-04-05');
  // Ostern 2027: Karfreitag 26.03. und Ostermontag 29.03. zählen nicht mit.
  assert.equal(B.startVor('2027-03-31',3,frei),'2027-03-24');
});

test('Prüfungen: Winter, Pflanzzeit, Trocknung, Gebäude dicht, fehlender Vorlauf, überfällige Entscheidung',()=>{
  const k=G.index(null);
  const st={project:{},tasks:[
    {id:'a',name:'Außenputz',gewerk:'PU',category:'bau',type:'task',start:'2027-12-20',end:'2028-01-20',witterung:true},
    {id:'b',name:'Pflanzung',gewerk:'AA',category:'bau',type:'task',start:'2027-07-01',end:'2027-07-10',pflanzzeit:true},
    {id:'c',name:'Estrich trocknen',gewerk:'ES',category:'bau',type:'task',start:'2027-10-01',end:'2027-11-10',wartezeit:true},
    {id:'d',name:'Parkett',gewerk:'BO',category:'bau',type:'task',start:'2027-11-05',end:'2027-11-15'},
    {id:'m201',name:'Gebäude dicht',type:'milestone',start:'2027-09-01',end:'2027-09-01'},
    {id:'e',name:'Trockenbau',gewerk:'TB',category:'bau',type:'task',start:'2027-08-20',end:'2027-08-30'},
    {id:'f',name:'Aufzug Montage',gewerk:'AZ',category:'bau',type:'task',start:'2027-10-01',end:'2027-10-10'},
    {id:'e_FE',name:'Entscheidung Bauherrschaft: Fenster',type:'milestone',start:'2026-12-01',end:'2026-12-01',status:'Nicht begonnen'}]};
  const arten=B.pruefen(st,{heute:'2026-12-08',katalog:k}).map(h=>h.art+':'+h.taskId).sort();
  assert.deepEqual(arten,['dicht:e','entscheidung:e_FE','pflanzzeit:b','trocknung:d','vorlauf:f','witterung:a']);
  assert.match(B.pruefen(st,{heute:'2026-12-08',katalog:k}).find(h=>h.art==='witterung').text,/nur über \+5 °C/);
  // Der zugeschnittene Plan einer Villa hat höchstens Hinweise zu Witterung und Pflanzzeit.
  const {st:echt}=plan(VILLA);
  assert.ok(B.pruefen(echt,{heute:'2026-12-08',katalog:k}).every(h=>['witterung','pflanzzeit'].includes(h.art)));
});

test('Bauherren-Ansicht: Gesamtablauf, Abschnitte, Meilensteine, Entscheidungen, Mittelabfluss ohne Rundungsverlust',()=>{
  const {st,m}=plan(VILLA);
  const lph5={id:'p5',phase:'LPH5',state:{tasks:[{id:'x',start:'2026-11-02',end:'2027-03-30'}]}};
  const cent=new Map([...m.gewerke].map(([c,g])=>[c,g.cent]));
  cent.set('MM',123456n);// ein Gewerk ohne Vorgang im Plan
  const v=A.modell({id:'b',phase:'LPH8',state:st},{plaene:[lph5],gewerkeCent:cent,heute:'2027-06-01'});
  assert.deepEqual(v.gesamt.map(g=>g.label),['Ausführungsplanung (LPH 5)','Vergabe und Bemusterung','Bauzeit']);
  assert.deepEqual(v.bloecke.map(b=>b.name),['Erdarbeiten und Rohbau','Dach und Gebäudehülle','Haustechnik','Innenausbau','Außenanlagen','Abnahme und Übergabe']);
  assert.deepEqual(v.meilensteine.map(x=>x.name),['Baubeginn','Richtfest','Gebäude dicht','Außenanlagen fertig','Fertigstellung','Übergabe an die Bauherrschaft']);
  assert.ok(v.entscheidungen.length>=8&&v.entscheidungen.every((e,i,a)=>!i||a[i-1].datum<=e.datum));
  assert.ok(v.entscheidungen.some(e=>e.name.startsWith('Fenster')));
  const ma=v.mittelabfluss;
  const verteilt=ma.monate.reduce((s,x)=>s+x.cent,0n);
  assert.equal(verteilt+ma.ohneTerminCent,ma.summeCent,'jeder Cent ist verteilt oder ohne Termin');
  assert.deepEqual(ma.ohneTermin.map(x=>x.gewerk),['MM']);
  assert.equal(ma.monate.at(-1).kumuliert,verteilt);
  for(let i=1;i<ma.monate.length;i++){const [y0,m0]=ma.monate[i-1].monat.split('-').map(Number),[y1,m1]=ma.monate[i].monat.split('-').map(Number);assert.equal((y1-y0)*12+m1-m0,1,'Monate lückenlos')}
  assert.equal(ma.monate[0].brutto,ma.monate[0].cent+(ma.monate[0].cent*1900n+5000n)/10000n);
  const svg=A.svg(v);
  assert.match(svg,/^<svg class="ba-svg"/);assert.match(svg,/Baubeginn/);assert.match(svg,/class="ba-heute"/);
  // Ein Abschnitt mit langer Pause zeigt zwei Balken: Stützwände im Herbst, Außenanlagen nach dem Winter.
  const mitPause=plan([...VILLA,['541','Stützwand Stahlbeton']],{baubeginn:'2027-06-07'});
  const aussen=A.modell({id:'b',phase:'LPH8',state:mitPause.st}).bloecke.find(b=>b.id==='g05');
  assert.equal(aussen.teile.length,2,JSON.stringify(aussen.teile));
  assert.ok(aussen.teile[0].bis<'2027-12-15'&&aussen.teile[1].von==='2028-03-01');
  assert.deepEqual([aussen.von,aussen.bis],[aussen.teile[0].von,aussen.teile[1].bis]);
  assert.equal((A.svg(A.modell({id:'b',phase:'LPH8',state:mitPause.st})).match(/<title>Außenanlagen: /g)||[]).length,2);
  // Die Weihnachtspause trennt keinen Abschnitt.
  assert.ok(v.bloecke.every(b=>b.teile.every((z,i,a)=>!i||(Date.parse(z.von)-Date.parse(a[i-1].bis))/864e5>21)));
  assert.match(A.svgMittelabfluss(ma),/class="ba-saeule"/);
});

test('Entwurf: nicht in den Fristen, nicht in Pages, nicht im Abgleich; frist:false nur im Plan; Name «Bauzeitenplan»',async()=>{
  const fristen=read('app/office-fristen.js');
  assert.match(fristen,/if\(p\.state\?\.project\?\.entwurf===true\)continue;/);
  assert.match(fristen,/t\.type!=='milestone'\|\|t\.frist===false/);
  const plaene=[{id:'b',phase:'LPH8',state:{project:{entwurf:true},tasks:[{id:'m101',type:'milestone',name:'Baubeginn',start:'2027-04-12'}]}},
    {id:'c',phase:'LPH8',state:{project:{entwurf:false},tasks:[{id:'m101',type:'milestone',name:'Baubeginn',start:'2027-04-12'},
      {id:'m401',type:'milestone',name:'Estrich belegreif',start:'2028-01-13',frist:false}]}}];
  assert.deepEqual(K.meilensteine(plaene).map(x=>x.titel),['Bauzeit · Baubeginn']);
  const fw=await import('../supabase/functions/_office/fristen-wissen.mjs');
  assert.equal(fw.fristenAus(plaene[0].state,'2027-04-01').length,0);
  assert.deepEqual(fw.fristenAus(plaene[1].state,'2027-04-01',400).map(f=>f.id),['m101']);
  assert.match(read('supabase/functions/office-mcp/office-tools.mjs'),/if\(plan\?\.state\?\.project\?\.entwurf===true\)continue;/);
  // Seit 20.12.2026 heißt auch der Vergabeterminplan (LPH6) in Work so, mit «Entwurf» solange er nicht freigegeben ist.
  assert.match(read('app/work.js'),/kind==='terminplan'&&\(r\.phase==='LPH8'\|\|r\.phase==='LPH6'\)\?\(r\.phase==='LPH8'\?'Bauzeitenplan':'Vergabeterminplan'\)\+\(r\.state\?\.project\?\.entwurf\?' · Entwurf':''\)/);
  // Seit dem Vergabeterminplan (19.12.2026) heißt LPH 6 «Vergabeterminplan»; LPH 8 bleibt «Bauzeitenplan».
  assert.match(read('app/office-projects.js'),/function phasenText\(phase\)\{return phase==='LPH8'\?'Bauzeitenplan':phase==='LPH6'\?'Vergabeterminplan':window\.TBA_OFFICE_CORE\?\.phasenName\?\.\(phase\)\|\|String\(phase\|\|''\)\}/);
});

test('Anlegen im Office: Baubeginn, Zuschnitt aus der Kostenberechnung, Meilenstein als Anker, Entwurf',()=>{
  const js=read('app/office-projects.js');
  assert.match(js,/const BZ_SKRIPTE=\['\.\.\/kosten-rechnen\.js\?v=office10','\.\.\/gewerke\.js\?v=2','\.\.\/bauzeit\.js\?v=4'\];/);
  assert.match(js,/document\.getElementById\('officePlanStartLabel'\)\.textContent=bau\?'Baubeginn':vergabe\?'Beginn \(aus dem Bauzeitenplan gerechnet\)':'Projektstart';/);
  assert.match(read('bauzeit.js'),/planArt:'bauzeitenplan',entwurf:true,/);
  assert.match(js,/B\.erzeugen\(\{muster:template\.state,/);
  assert.match(js,/if\(a\)state\.project\.anker=a\.anker/);
  assert.match(js,/source:vergabe\?'bauzeitenplan':bau&&state\.project\.ausKostenberechnung\?'kostenberechnung':'template'/);
  assert.match(js,/form\.elements\.extraDays\.value=window\.TBA_BAUZEIT\.weihnachtspause\(y-1,y\+2\);/);
  // Baubeginn nach Meilenstein: 40 AT nach dem Meilenstein, dann beginnt der Bauzeitenplan mit ihm (Vergabe Erd- und Rohbau).
  assert.match(js,/name="ankerAT" min="0" max="260" step="1" value="40"/);
  // Die Module lädt der Dialog erst beim Bauzeitenplan; dieselben Versionen wie auf den Seiten.
  for(const f of ['bauablauf.html'])for(const s of ['kosten-rechnen.js?v=office10','gewerke.js?v=2','bauzeit.js?v=4','bauablauf.js?v=5'])assert.ok(read(f).includes(s),f+' '+s);
  const tp=read('terminplan.html');
  for(const s of ['kosten-rechnen.js?v=office10','gewerke.js?v=2','bauzeit.js?v=4','terminplan-bauzeit.js?v=4'])assert.ok(tp.includes(s),s);
  assert.ok(tp.indexOf('terminplan-engine.js')<tp.indexOf('terminplan-bauzeit.js'),'Motor vor der Leiste');
  assert.match(tp,/<div class="bz-leiste" id="bzLeiste" hidden><\/div>/);
  assert.match(tp,/bau:'#8a6d3b'/);
  assert.match(tp,/<option value="bau">Ausführung \(Firmen\)<\/option>/);
});

test('Assistent des Terminplans: Bauablauf als Linse, Gewerk je Vorgang, größerer Rahmen',async()=>{
  const ex=await import('../supabase/functions/office-terminplan-ai/expertise.mjs');
  assert.match(ex.domainLens('LPH8'),/LPH 8 Bauzeitenplan/);
  assert.doesNotMatch(ex.domainLens('LPH5'),/LPH 8 Bauzeitenplan/);
  const core=await import('../supabase/functions/office-terminplan-ai/core.mjs');
  const {st}=plan(VILLA);
  const c=core.toContext(st,'LPH8',null);
  assert.equal(c.tasks.find(t=>t.id==='t111')?.trade??c.tasks.find(t=>t.id==='t109').trade,'BM');
  assert.equal(c.tasks.find(t=>t.id==='e_FE').as_late_as_possible,true);
  assert.ok(JSON.stringify(c).length<48000,'ein Bauzeitenplan passt in den Rahmen');
});

// 09.12.2026, Gari: «hazlo como tú has propuesto»: Abgleich mit der Kostenberechnung in der Leiste und die
// Terminentwicklung (Meilenstein-Trendanalyse) in der Bauherren-Ansicht.
test('Abgleich mit der Kostenberechnung: neue und entfallene Gewerke, andere BGF; sonst still',()=>{
  const {st,m}=plan(VILLA,{bgf:400});
  const k=G.index(null);
  assert.deepEqual(B.kbAbgleich(st,m,{katalog:k}),[],'unverändert: keine Hinweise');
  // Die Kostenberechnung bekommt Spenglerarbeiten und eine größere BGF; Abbruch stand beim Anlegen darin und fehlt jetzt.
  const jetzt=B.merkmale(kb([...VILLA,['363','Spenglerarbeiten Zink']],743),{R,G,katalog:k});
  assert.ok(jetzt.gewerke.has('SP'));
  const st2={...st,project:{...st.project,ausKostenberechnung:{...st.project.ausKostenberechnung,gewerke:[...st.project.ausKostenberechnung.gewerke,'AR']}},
    tasks:[...st.tasks,{id:'t-ar',name:'Abbruch',type:'task',gewerk:'AR'}]};
  const h=B.kbAbgleich(st2,jetzt,{katalog:k});
  assert.deepEqual(h.map(x=>[x.gewerk||'',x.schwere,x.taskId||'']),[['SP','warnung',''],['AR','warnung','t-ar'],['','hinweis','']]);
  assert.equal(h[0].text,'Kostenberechnung: SP · '+k.name('SP')+' ist dort neu und hat im Plan noch keine Vorgänge.');
  assert.match(h[1].text,/^Kostenberechnung: AR · .+ ist dort nicht mehr enthalten; die Vorgänge des Gewerks prüfen\.$/);
  assert.equal(h[2].text,'Kostenberechnung: BGF jetzt 743 m², Faktor der Ausführung ×1,36 statt ×1; die Dauern der Ausführung prüfen.');
  assert.ok(h.every(x=>x.art==='kostenberechnung'));
  // Ohne gespeicherten Stand (Plan nicht aus der Kostenberechnung) kein Abgleich.
  assert.deepEqual(B.kbAbgleich({project:{},tasks:[]},jetzt,{katalog:k}),[]);
  // Die Leiste lädt die Kostenberechnung, aus der der Plan entstand, und zeigt die Hinweise zuerst.
  const js=read('terminplan-bauzeit.js');
  assert.match(js,/from\('office_kosten_instances'\)\.select\('id,state,is_archived'\)\.eq\('id',id\)\.maybeSingle\(\)/);
  assert.match(js,/return \[\.\.\.kbHinweise\(d\),\.\.\.liste\];/);
  assert.match(js,/' · seitdem geändert, siehe Hinweise'/);
});

test('Von der Entscheidung bis zum Einbau: Kette aus den Verknüpfungen, Stand aus der Entscheidungsliste',()=>{
  const {st}=plan(VILLA,{baubeginn:'2027-04-12'}),by=new Map(st.tasks.map(t=>[t.id,t])),k=A.kette(st.tasks,'e_FE');
  // Fenster: Werkplanung, dann Fertigung und Lieferung, dann der Einbau; jede Angabe steht so im Plan.
  assert.equal(k.liefer.von,by.get('l_FE').start);assert.equal(k.liefer.bis,by.get('l_FE').end);assert.equal(k.einbau,by.get('t204').start);assert.ok(k.vorher.von>by.get('e_FE').start&&k.vorher.bis<k.liefer.von);
  assert.deepEqual(A.kette(st.tasks,'gibt-es-nicht'),{vorher:null,liefer:null,einbau:'',davor:null});
  // Einbau ist der des eigenen Gewerks; was ein anderes früher braucht, steht dabei.
  const z=(id,gewerk,start,dependencies,rest={})=>({id,name:id,type:'task',category:'bau',group:'g01',gewerk,start,end:start,dependencies:dependencies.map(pred=>({pred})),...rest}),ks=[{id:'e',type:'milestone',gewerk:'AZ',group:'g00',start:'2027-03-01',end:'2027-03-01'},z('v','AZ','2027-03-05',['e'],{group:'g00',category:'arch'}),z('Unterfahrt','BM','2027-05-05',['v']),z('Fertigung und Lieferung','AZ','2027-09-01',['v'],{group:'g00',lieferzeit:true}),z('Montage','AZ','2028-01-10',['Fertigung und Lieferung'])];
  assert.deepEqual(A.kette(ks,'e'),{vorher:{von:'2027-03-05',bis:'2027-03-05'},liefer:{von:'2027-09-01',bis:'2027-09-01'},einbau:'2028-01-10',davor:{datum:'2027-05-05',name:'Unterfahrt'}});
  const p={id:'bz-1',phase:'LPH8',state:st},m=A.modell(p,{heute:'2027-01-10',liste:[{daten:{termin:'bz-1/e_FE',status:'entschieden',entschieden_am:'2027-01-08'}},{daten:{termin:'bz-1/e_AZ',status:'vorgelegt'}},{daten:{termin:'anderer-plan/e_ELT',status:'entschieden'}},{daten:{status:'entschieden'}}]}),je=id=>m.entscheidungen.find(e=>e.id===id);
  assert.deepEqual([je('e_FE').erledigt,je('e_FE').am,je('e_FE').liegtVor],[true,'2027-01-08',false]);if(je('e_AZ'))assert.deepEqual([je('e_AZ').erledigt,je('e_AZ').liegtVor],[false,true]);assert.equal(je('e_ELT').erledigt,false,'nur der eigene Plan zählt');
  // Jede Entscheidung liegt vor dem, was auf sie folgt; keine nennt einen Puffer.
  for(const e of m.entscheidungen)for(const d of [e.vorher?.von,e.liefer?.von,e.einbau].filter(Boolean))assert.ok(d>=e.datum,e.name);assert.ok(m.entscheidungen.filter(e=>e.einbau).length>=m.entscheidungen.length-1,'fast jede führt bis auf die Baustelle');
  // Im Terminplan erledigt heißt «Abgeschlossen»; auch dann ist nichts überfällig.
  const alt=structuredClone(st);Object.assign(alt.tasks.find(t=>t.id==='e_ELT'),{status:'Abgeschlossen',start:'2026-12-01',end:'2026-12-01'});const x=A.modell({id:'bz-1',state:alt},{heute:'2027-01-10'}).entscheidungen.find(e=>e.id==='e_ELT');assert.deepEqual([x.erledigt,x.ueberfaellig],[true,false]);
  const svg=A.svgEntscheidungen(m);assert.equal((svg.match(/class="ba-raute[ "]/g)||[]).length,m.entscheidungen.length);assert.match(svg,/ba-raute-leer/);assert.match(svg,/Fertigung und Lieferung: \d\d\.\d\d\.\d{4} bis/);assert.doesNotMatch(svg,/NaN|undefined/);assert.equal(A.svgEntscheidungen({entscheidungen:[]}),'');
});

test('Terminentwicklung (MTA): Linien über die Basispläne, erreicht auf der Diagonale, Farbe je Meilenstein',()=>{
  const {st}=plan(VILLA,{baubeginn:'2027-04-12'});
  assert.equal(A.mta({state:st},{heute:'2027-01-20'}),null,'ohne Basisplan keine Terminentwicklung');
  const kopie=(tage)=>st.tasks.map(t=>{const d=tage[t.id]||0;if(!d)return {id:t.id,name:t.name,start:t.start,end:t.end};
    const x=s=>{const z=new Date(s+'T00:00:00Z');z.setUTCDate(z.getUTCDate()+d);return z.toISOString().slice(0,10)};return {id:t.id,name:t.name,start:x(t.start),end:x(t.end)}});
  const bl=[{id:'BL-001',label:'Abgestimmt',recordedAt:'2027-01-15T09:00:00Z',tasks:kopie({})},
    {id:'BL-002',label:'Vergabe Rohbau',recordedAt:'2027-04-20T09:00:00Z',tasks:kopie({m102:7,m201:14,m602:7})}];
  const heute=kopie({m102:14,m201:21,m602:14});
  const state={...st,project:{...st.project,baselines:bl},tasks:st.tasks.map(t=>({...t,...heute.find(x=>x.id===t.id)}))};
  const m=A.mta({state},{heute:'2027-07-15'});
  assert.deepEqual(m.reihen.map(r=>[r.id,r.name,r.farbe,r.verschiebungKT,r.erreicht]),[
    ['m101','Baubeginn','#257de0',0,true],['m102','Richtfest','#f47230',14,false],['m201','Gebäude dicht','#00b894',21,false],['m602','Übergabe','#f2a600',14,false]]);
  // Der Baubeginn ist beim zweiten Stand erreicht: Der letzte Punkt liegt auf der Diagonale (Stand = Termin).
  const bb=m.reihen[0].punkte;
  assert.equal(bb.length,2);assert.equal(bb[1].stand,bb[1].termin);assert.equal(bb[1].termin,'2027-04-12');
  assert.deepEqual(m.staende.map(s=>[s.datum,s.label,s.heute]),[['2027-01-15','Abgestimmt',false],['2027-04-20','Vergabe Rohbau',false],['2027-07-15','heute',true]]);
  // Fehlt ein Meilenstein, behalten die anderen ihre Farbe.
  const ohne=A.mta({state:{...state,tasks:state.tasks.filter(t=>t.id!=='m102')}},{heute:'2027-07-15'});
  assert.deepEqual(ohne.reihen.map(r=>[r.id,r.farbe]),[['m101','#257de0'],['m201','#00b894'],['m602','#f2a600']]);
  const svg=A.svgMta(m);
  assert.match(svg,/^<svg class="ba-svg" viewBox="0 0 1120 320" role="img" aria-label="Terminentwicklung der Meilensteine/);
  assert.equal((svg.match(/<polyline /g)||[]).length,4);
  assert.equal((svg.match(/<circle /g)||[]).length,11);
  for(const s of ['Baubeginn · 12.04.27','Richtfest · ','Gebäude dicht · ','Übergabe · ','>erreicht<','15.01.27','20.04.27','15.07.27','Stand heute','Basisplan «Abgestimmt»'])
    assert.ok(svg.includes(s),s);
  // Die Bauherren-Ansicht zeigt die Terminentwicklung mit Legende und Tabelle; ohne Basisplan nur am Bildschirm einen Hinweis.
  const html=read('bauablauf.html');
  assert.match(html,/A\.mta\(plan,\{heute:heute\(\)\}\)/);
  assert.match(html,/<h2>Terminentwicklung<\/h2>/);
  assert.match(html,/Verschiebung seit dem ersten Basisplan/);
  assert.match(html,/ba-karte ba-drucken"><h2>Terminentwicklung<\/h2><p class="ba-hinweis">Erscheint, sobald im Bauzeitenplan ein Basisplan gesichert ist/);
});
test('Bauherren-Ansicht: eine Übersicht der Bauzeit im Terminplan der Planung verlängert die Zeile der Planung nicht (23.12.2026)',()=>{
  const v=(id,name,start,end,category)=>({id,name,type:'task',start,end,category}),st={project:{projectNumber:'2701',projectName:'Haus am Hang'},groups:[],tasks:[]};
  const lph5={id:'a',phase:'LPH5',state:{tasks:[v('t1','Ausführungspläne','2027-01-11','2027-03-30','arch'),v('t2','Rohbau','2027-04-01','2028-12-22','bau')]}};
  const g=A.modell({id:'b',phase:'LPH8',state:st},{plaene:[lph5]}).gesamt[0];
  assert.deepEqual([g.label,g.von,g.bis],['Ausführungsplanung (LPH 5)','2027-01-11','2027-03-30']);
  assert.equal(A.modell({id:'b',phase:'LPH8',state:st},{plaene:[{...lph5,state:{tasks:[lph5.state.tasks[1]]}}]}).gesamt[0].bis,'2028-12-22','gibt es nur Bauzeit, bleibt sie');
});
