// Kalender → «Aufgaben» (Gari, 06.12.2026): meine Aufgaben aller Projekte als Woche, Last je Tag, eigener Arbeitstag.
// Synthetische Aufgaben; das Aussehen und das Ziehen prüft tests/browser/office-aufgaben-woche.chromium.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const M=createRequire(import.meta.url)('../app/aufgaben-woche.js');
const MO='2026-12-07',HEUTE='2026-12-09'; // Mittwoch
const est=m=>({planning:{estimated_minutes:m}});
const woche=(tasks,extra={})=>M.build({tasks,weekStart:MO,today:HEUTE,...extra});
const spalte=(m,date)=>m.days.find(d=>d.date===date);
const keys=liste=>liste.map(k=>k.key);

test('Tag einer Karte: eintägig am Datum, mehrtägig nur im Band, ohne Datum unter «Ohne Tag», vergangen überfällig',()=>{
  const m=woche([
    {id:'do',title:'Plan prüfen',date:'2026-12-10',metadata:est(120)},
    {id:'lang',title:'Werkplanung',startDate:'2026-12-07',date:'2026-12-11',metadata:est(600)},
    {id:'ohne',title:'Ohne Datum'},
    {id:'alt',title:'Vergessen',date:'2026-12-07'},
    {id:'kollege',title:'Nicht meine',date:'2026-12-10',mine:false},
    {id:'archiv',title:'Archiviert',date:'2026-12-10',archivedAt:'2026-12-01T10:00:00Z'},
  ]);
  assert.deepEqual(keys(spalte(m,'2026-12-10').cards),['do']);
  assert.deepEqual(m.band.items.map(s=>[s.key,s.col,s.length]),[['lang',1,5]]);
  assert.equal(m.days.some(d=>d.cards.some(k=>k.key==='lang')),false,'mehrtägig zählt erst in einem Tag');
  assert.deepEqual(keys(m.ohneTag),['ohne']);
  assert.deepEqual(keys(m.ueberfaellig),['alt']);
  assert.equal(m.ueberfaellig[0].faellig,'2026-12-07');
  assert.equal(spalte(m,'2026-12-07').cards.length,0,'vergangene Tage der laufenden Woche: nur Erledigtes');
  assert.equal(m.showWeekend,false);assert.equal(m.columns.length,5);
});

test('Eigene Arbeitstage gehen vor; die Schätzung teilt sich auf die Tage; Kollegen und Archiv bleiben draußen',()=>{
  const tage=[{id:'1',task_client_key:'lang',tag:'2026-12-10'},{id:'2',task_client_key:'lang',tag:'2026-12-11'},
    {id:'3',task_client_key:'do',tag:'2026-12-11'},{id:'4',task_client_key:'kollege',tag:'2026-12-10'}];
  const m=woche([
    {id:'do',title:'Plan prüfen',date:'2026-12-10',metadata:est(120)},
    {id:'lang',title:'Werkplanung',startDate:'2026-12-07',date:'2026-12-11',metadata:est(600)},
    {id:'kollege',title:'Nicht meine',date:'2026-12-10',mine:false},
  ],{tage});
  assert.deepEqual(keys(spalte(m,'2026-12-10').cards),['lang']);
  assert.deepEqual(keys(spalte(m,'2026-12-11').cards).sort(),['do','lang']);
  assert.equal(spalte(m,'2026-12-10').cards[0].minutes,300,'600 min auf zwei Tage');
  assert.equal(spalte(m,'2026-12-11').load.minutes,300+120);
  assert.equal(m.band.items.length,1,'das Band zeigt den Zeitraum des Projekts weiter');
});

test('Geplant und nicht erledigt: steht heute, «offen seit», nicht mehr am vergangenen Tag',()=>{
  const m=woche([{id:'e',title:'Rückmeldung',date:'2026-12-18',metadata:est(90)}],{tage:[{id:'1',task_client_key:'e',tag:'2026-12-07'}]});
  const heute=spalte(m,HEUTE);
  assert.deepEqual(heute.cards.map(k=>[k.key,k.art,k.seit]),[['e','rest','2026-12-07']]);
  assert.equal(spalte(m,'2026-12-07').cards.length,0);
  assert.equal(heute.load.minutes,90);
  // Eine Woche später ist sie nicht doppelt da; in der vergangenen Woche steht sie, wie sie geplant war.
  assert.equal(M.build({tasks:[{id:'e',title:'x',date:'2026-12-18'}],tage:[{id:'1',task_client_key:'e',tag:'2026-12-07'}],weekStart:'2026-12-14',today:HEUTE})
    .days.some(d=>d.cards.length),false);
  const vorher=M.build({tasks:[{id:'e',title:'x',date:'2026-12-18'}],tage:[{id:'1',task_client_key:'e',tag:'2026-11-30'}],weekStart:'2026-11-30',today:HEUTE});
  assert.deepEqual(keys(vorher.days[0].cards),['e']);
  assert.equal(vorher.live,false);assert.deepEqual([vorher.ueberfaellig.length,vorher.ohneTag.length],[0,0]);
});

test('Erledigtes steht einmal, am Tag der Erledigung; mehrtägig ohne eigene Tage nur abgehakt im Band',()=>{
  const m=woche([
    {id:'f',title:'Früher fällig',date:'2026-12-04',done:true,completedAt:'2026-12-09T09:00:00',metadata:est(60)},
    {id:'g',title:'Mehrtägig erledigt',startDate:'2026-12-07',date:'2026-12-10',done:true,completedAt:'2026-12-08T09:00:00'},
    {id:'h',title:'Geplant Do, heute erledigt',date:'2026-12-11',done:true,completedAt:'2026-12-09T15:00:00'},
  ],{tage:[{id:'1',task_client_key:'h',tag:'2026-12-10'}]});
  assert.deepEqual(keys(spalte(m,HEUTE).cards).sort(),['f','h']);
  assert.ok(spalte(m,HEUTE).cards.every(k=>k.art==='erledigt'));
  assert.equal(spalte(m,'2026-12-10').cards.length,0);
  assert.deepEqual(m.band.items.map(s=>[s.key,s.done]),[['g',true]]);
  assert.equal(spalte(m,HEUTE).load.ohneSchaetzung,0,'Erledigtes ohne Schätzung zählt nicht als offen');
});

test('Last: eigene Termine mit Uhrzeit plus Schätzungen; Arbeitszeiten, Kollegen und Ganztägiges zählen nicht',()=>{
  const events=[{id:'a',title:'Baubesprechung',date:'2026-12-10',start:'10:00',duration:90},
    {id:'b',title:'Reservierte Zeit',date:'2026-12-10',start:'14:00',duration:60,metadata:{kind:'task_work_session_v1'}},
    {id:'c',title:'Termin einer Kollegin',date:'2026-12-10',start:'09:00',duration:60,mine:false},
    {id:'d',title:'Messe',date:'2026-12-10',allDay:true}];
  const other=[{id:'other:1',title:'Arzt',date:'2026-12-10',start:'08:00',duration:30,otherAccount:true}];
  const m=woche([{id:'x',title:'Lange Aufgabe',date:'2026-12-10',metadata:est(420)},{id:'y',title:'Ohne Schätzung',date:'2026-12-10'}],{events,other});
  const d=spalte(m,'2026-12-10');
  assert.deepEqual(d.termine.map(e=>e.id),['other:1','a']);
  assert.deepEqual(d.ganztags.map(e=>e.id),['d']);
  assert.equal(d.load.minutes,420+90+30);
  assert.equal(d.load.capacity,480);assert.equal(d.load.voll,true);assert.equal(d.load.ohneSchaetzung,1);
  assert.deepEqual([0,45,60,330,480,545].map(M.dauerText),['0 h','45 min','1 h','5 h 30','8 h','9 h 05']);
});

test('Wochenende nur, wenn dort etwas liegt oder heute Wochenende ist; Bänder enden sonst am Freitag',()=>{
  const lang={id:'lang',title:'Über das Wochenende',startDate:'2026-12-10',date:'2026-12-15'};
  const m=woche([lang]);
  assert.equal(m.showWeekend,false);
  assert.deepEqual(m.band.items.map(s=>[s.col,s.length,s.continuesAfter]),[[4,2,true]]);
  const sa=woche([{id:'s',title:'Samstag',date:'2026-12-12'}]);
  assert.equal(sa.showWeekend,true);assert.equal(sa.columns.length,7);
  assert.equal(sa.days[5].load.capacity,0,'am Wochenende keine 8 Stunden');
  assert.equal(M.build({tasks:[],weekStart:MO,today:'2026-12-12'}).showWeekend,true);
  assert.equal(woche([{id:'w',title:'Nur Wochenende',startDate:'2026-12-12',date:'2026-12-16'}]).showWeekend,true);
  const zwei=woche([{id:'a',title:'A',startDate:'2026-12-07',date:'2026-12-09'},{id:'b',title:'B',startDate:'2026-12-08',date:'2026-12-11'},
    {id:'c',title:'C',startDate:'2026-12-10',date:'2026-12-11'}]);
  assert.deepEqual(zwei.band.items.map(s=>[s.key,s.lane]),[['a',0],['b',1],['c',0]]);
  assert.equal(zwei.band.lanes,2);
});

test('Verschieben ändert nur meine Tage: was wegfällt, was dazukommt',()=>{
  const tage=[{id:'1',task_client_key:'t',tag:'2026-12-07'},{id:'2',task_client_key:'t',tag:'2026-12-10'},{id:'3',task_client_key:'u',tag:'2026-12-10'}];
  const p=a=>M.plan({tage,today:HEUTE,...a});
  assert.deepEqual(p({key:'t',art:'tag',von:'2026-12-10',nach:'2026-12-11'}),{remove:['2'],add:['2026-12-11']});
  assert.deepEqual(p({key:'t',art:'tag',von:'2026-12-10',nach:'2026-12-10'}),{remove:[],add:[]});
  assert.deepEqual(p({key:'u',art:'tag',von:'2026-12-10',nach:'none'}),{remove:['3'],add:[]});
  assert.deepEqual(p({key:'t',art:'rest',von:HEUTE,nach:'2026-12-11'}),{remove:['1'],add:['2026-12-11']});
  assert.deepEqual(p({key:'t',art:'rest',von:HEUTE,nach:'none'}),{remove:['1'],add:[]});
  assert.deepEqual(p({key:'t',art:'band',nach:'2026-12-10'}),{remove:[],add:[]},'schon geplant: nichts doppelt');
  assert.deepEqual(p({key:'n',art:'faellig',von:'2026-12-10',nach:'2026-12-09'}),{remove:[],add:['2026-12-09']});
  assert.deepEqual(p({key:'n',art:'ueberfaellig',nach:'none'}),{remove:[],add:[]},'ohne eigene Tage gibt es nichts zu entfernen');
  assert.deepEqual(p({key:'n',art:'ohne',nach:'kein-datum'}),{remove:[],add:[]});
});

test('App: Ansicht «Aufgaben» im Kalender, eigene Klassen, schreibt nur die eigenen Tage',()=>{
  const app=read('app/app.js'),shell=read('app/shell.js'),html=read('app/index.html');
  assert.match(shell,/<button class="active" data-view="month">Monat<\/button><button data-view="aufgaben">Aufgaben<\/button>/);
  assert.match(app,/else if\(state\.view==='aufgaben'\)aufgabenWoche\(\);else day\(\)\}/);
  assert.match(app,/else if\(state\.view==='week'\|\|state\.view==='aufgaben'\)d=addDays\(d,dir\*7\);/);
  assert.match(app,/setCalendarView:\(view\)=>\{if\(!\['day','week','month','aufgaben'\]\.includes\(view\)\)return false;/);
  const block=app.slice(app.indexOf('const aufgabenTage='),app.indexOf('function day(){'));
  assert.ok(block.length>2000);
  // Nichts davon ändert Beginn oder Fälligkeit einer Aufgabe, und keine der Kalender-Ziehen-Klassen.
  assert.doesNotMatch(block,/isabella_tasks|mutation\(|\.date=(?!=)|startDate=(?!=)|task-item|calendar-entry|data-date=/);
  assert.match(block,/sb\.from\('office_aufgaben_arbeitstage'\)\.insert\(\{task_client_key:r\.task_client_key,tag:r\.tag\}\)/);
  assert.match(block,/sb\.from\('office_aufgaben_arbeitstage'\)\.delete\(\)\.in\('id',ids\)/);
  assert.match(block,/if\(error\)\{aufgabenTage\.fehlt=true;return\}/,'ohne Tabelle bleibt das Brett nutzbar');
  assert.match(block,/data-task-toggle=/);assert.match(block,/editItem\('task',b\.dataset\.awOpen\)/);
  assert.match(block,/aria-haspopup="menu"/);assert.match(block,/>Nicht mehr planen<\/button>/);
  const at=s=>html.indexOf(s);
  assert.ok(at('./calendar-plan.js?v=office3')<at('./aufgaben-woche.js?v=1')&&at('./aufgaben-woche.js?v=1')<at('./app.js?v=office104'));
  assert.ok(at('./minds-calendar-shell.css?v=6')<at('./kalender-aufgaben.css?v=3')&&at('./kalender-aufgaben.css?v=3')<at('./office.css?v='));
  assert.match(html,/\.\/shell\.js\?v=office103/);
  const css=read('app/kalender-aufgaben.css').replace(/\/\*[\s\S]*?\*\//g,'');
  assert.doesNotMatch(css,/#[0-9a-f]{3,8}\b|rgba?\(/i,'nur Farben aus den Tokens');
});

test('Migration: eigene Tage nur für die Person, nichts gelöscht; Kontaktzeiten geprüft und mit den Rechten der Person',()=>{
  const sql=read('supabase/migrations/20261206150000_office_arbeitstage_kontaktzeiten.sql');
  const ohne=sql.replace(/--.*$/gm,'');
  assert.doesNotMatch(ohne,/\bdrop\s|\btruncate\s+(table\s+)?public\b|\bdelete\s+from\b|alter\s+table\s+\S+\s+drop/i);
  assert.match(ohne,/create table public\.office_aufgaben_arbeitstage \(/);
  assert.match(ohne,/task_client_key text not null references public\.isabella_tasks\(client_key\) on delete cascade/);
  assert.match(ohne,/unique \(user_id, task_client_key, tag\)/);
  assert.match(ohne,/alter table public\.office_aufgaben_arbeitstage enable row level security;/);
  for(const cmd of ['select','insert','delete'])
    assert.match(ohne,new RegExp('for '+cmd+' to authenticated (using|with check) \\(\\(select private\\.office_is_member\\(\\)\\) and user_id = \\(select auth\\.uid\\(\\)\\)'),cmd);
  assert.match(ohne,/exists \(select 1 from public\.isabella_tasks t where t\.client_key = task_client_key and t\.archived_at is null\)/);
  assert.match(ohne,/revoke all on public\.office_aufgaben_arbeitstage from anon;/);
  assert.match(ohne,/revoke update, truncate on public\.office_aufgaben_arbeitstage from authenticated;/);
  assert.doesNotMatch(ohne,/for update to authenticated|for all to authenticated/);
  const fn=ohne.slice(ohne.indexOf('create or replace function public.office_assistent_kontaktzeiten_setzen'));
  assert.match(fn,/security invoker\nset search_path = ''/);
  assert.match(fn,/'\{"tage":\[1,2,3,4,5\],"von":"07:30","bis":"19:00","wie_oft":"normal"\}'::jsonb/);
  assert.match(fn,/v_minuten_von < 300 or v_minuten_bis > 1320 or v_minuten_bis - v_minuten_von < 60/);
  assert.match(fn,/not in \('selten', 'normal', 'oefter'\)/);
  assert.match(fn,/raise exception 'kontaktzeiten_ohne_tag'/);
  assert.match(fn,/update public\.isabella_preferences set value = value - 'kontaktzeiten'/);
  assert.match(fn,/revoke all on function public\.office_assistent_kontaktzeiten_setzen\(jsonb\) from public, anon;/);
  assert.match(fn,/grant execute on function public\.office_assistent_kontaktzeiten_setzen\(jsonb\) to authenticated;/);
});

test('Kontaktzeiten im Office-Chat: Karte, erst nach dem Speichern gemeldet, über «Mein Assistent»',()=>{
  const app=read('app/app.js');
  assert.match(app,/if\(p\.kind==='kontaktzeiten'\)return 'Kontaktzeiten ändern · '\+kontaktAenderung\(p\);/);
  assert.match(app,/if\(p\.kind==='kontaktzeiten'\)return applyKontaktzeitenProposal\(p\)/);
  assert.match(app,/const r=await personal\.saveKontaktzeiten\(neu\);/);
  assert.equal((app.match(/\|\|p\.kind==='muster_abgleich'\|\|p\.kind==='kontaktzeiten'\|\|p\.kind==='muster_vorschlag'\|\|/g)||[]).length,2,'Rückmeldung erst nach dem Schreiben');
  const personal=read('app/office-personal.js');
  assert.match(personal,/sb\.rpc\('office_assistent_kontaktzeiten_setzen',\{p_kontaktzeiten:/);
  assert.match(read('supabase/functions/_shared/office-tools.mjs'),/"propose_contact_schedule"/);
  assert.match(read('supabase/functions/isabella-chat/index.ts'),/propose_contact_schedule:"confirm"/);
});
