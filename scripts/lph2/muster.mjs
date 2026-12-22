// TBA Office · Muster-Terminplan LPH 1 und 2 v0.1 (22.12.2026, Claude; Edgar Martínez: «en proyectos nuevos es importante
// también preparar LPH1-2, así como un paquete. Es decir musterplanner y también terminplan … Es más interno para poder
// cumplir»). Quelle des Musters: aus dieser Datei entstehen der Eintrag in supabase/seed/terminplan-templates.json und die
// Migration, nie von Hand:
//   node scripts/lph2/muster.mjs [ziel.sql]
// Hinweise und Grenzen: docs/LPH2-MUSTER-TERMINPLAN-HINWEISE.md.
//
// Ein Paket: Grundlagenermittlung (LPH 1) und Vorplanung (LPH 2) in einem Plan unter der Phase «LPH2». Rechnung in
// Arbeitstagen (AT): 8 Wochen bis zur Schlusspräsentation. Jeder Vorgang trägt seine Spanne (minAT, maxAT): beim Anlegen
// passt office-core.js die Dauern an das zugesagte Datum der Schlusspräsentation an, nie unter die Mindestdauer.
// EA+1 = am nächsten Arbeitstag; EA+0 ist Übergabe am selben Tag (Konvention des Office).
import {createRequire} from 'node:module';

const ea=(pred,lag=1)=>({pred,rel:'EA',lagDays:lag}),ms=pred=>({pred,rel:'EA',lagDays:0});
const aa=(pred,lag=0)=>({pred,rel:'AA',lagDays:lag}),ee=(pred,lag=0)=>({pred,rel:'EE',lagDays:lag});
const v=(id,group,category,owner,name,[min,at,max],dependencies,mehr={})=>({id,group,type:'task',name,owner,category,durationAT:at,minAT:min,maxAT:max,dependencies,...mehr});
const m=(id,group,category,owner,name,dependencies,mehr={})=>({id,group,type:'milestone',name,owner,category,durationAT:0,dependencies,...mehr});

export const VERSION='0.1',ZIEL_MEILENSTEIN='m06';
export const GRUPPEN=[
  {id:'g00',wbs:'00',name:'Grundlagen und Aufgabenstellung (LPH 1)',category:'qa'},
  {id:'g01',wbs:'01',name:'Konzept und Varianten',category:'arch'},
  {id:'g02',wbs:'02',name:'Zwischenpräsentation und Wahl der Richtung',category:'ag'},
  {id:'g03',wbs:'03',name:'Vorentwurf 1:100',category:'arch'},
  {id:'g04',wbs:'04',name:'Kosten, Termine, Beschreibung und Bilder',category:'cost'},
  {id:'g05',wbs:'05',name:'Schlusspräsentation und Freigabe der Vorplanung',category:'ag'}
];
export const VORGAENGE=[
  // 00 · LPH 1
  m('m00','g00','ag','Projektleitung','M00 · Projektstart: Auftrag bestätigt',[]),
  v('t001','g00','arch','ARC + Projektleitung','Aufgabenstellung und Raumprogramm mit dem Auftraggeber klären',[3,4,6],[ea('m00')]),
  v('t002','g00','arch','ARC','Grundstück besichtigen und dokumentieren',[1,1,1],[ea('m00',2)]),
  v('t003','g00','qa','Projektleitung','Grundlagen beschaffen: Kataster, Vermessung, Leitungen, Baugrund',[3,4,5],[ea('m00')]),
  v('t004','g00','arch','ARC','Baurecht prüfen: Bebauungsplan oder § 34, Satzungen, Abstandsflächen',[3,4,6],[ea('m00')]),
  v('t005','g00','qa','Projektleitung','Leistungs- und Untersuchungsbedarf klären, Fachplaner empfehlen',[2,2,3],[aa('t001',1),aa('t004',1)]),
  m('m01','g00','ag','Projektleitung','M01 · Aufgabenstellung und Grundlagen mit dem Auftraggeber bestätigt',[ms('t001'),ms('t002'),ms('t003'),ms('t004'),ms('t005')]),
  v('t006','g00','fach','Vermesser','Vermessung: Lage- und Höhenplan',[10,15,20],[ea('t003')]),
  // 01 · Konzept und Varianten
  v('t010','g01','arch','ARC','Leitidee und Entwurfsansatz entwickeln',[4,5,7],[ea('m01')]),
  v('t011','g01','arch','ARC','3D-Grundmodell aufbauen: Gelände, Nachbarn, Volumen',[3,4,5],[ea('m01')]),
  v('t012','g01','arch','ARC','Varianten nach gleichen Anforderungen untersuchen',[5,7,12],[aa('t010',2),aa('t011',2)]),
  v('t013','g01','qa','ARC + Projektleitung','Varianten bewerten: Baurecht, Flächen, Kostenrahmen, Sonne, Aussicht',[1,2,3],[ea('t012')]),
  v('t014','g01','qa','Projektleitung','Genehmigungsfähigkeit mit Gemeinde und Bauaufsicht vorklären',[6,8,15],[aa('t012',3)]),
  m('m02','g01','qa','Projektleitung + Büroleitung','M02 · Konzept für die Zwischenpräsentation intern freigegeben',[ms('t013')]),
  // 02 · Zwischenpräsentation
  v('t020','g02','arch','ARC','Unterlagen der Zwischenpräsentation ausarbeiten',[3,4,5],[ea('m02')]),
  m('m03','g02','ag','Projektleitung','M03 · Zwischenpräsentation beim Auftraggeber',[ea('t020')]),
  v('t021','g02','ag','Auftraggeber','Auftraggeber prüft die Varianten und wählt die Richtung',[3,5,7],[ea('m03')]),
  m('m04','g02','ag','Auftraggeber','M04 · Richtung vom Auftraggeber gewählt',[ms('t021')]),
  // 03 · Vorentwurf: beginnt mit dem Sicheren, endet frühestens vier Arbeitstage nach der Wahl
  v('t030','g03','arch','ARC','Grundrisse, Schnitte und Ansichten 1:100 ausarbeiten',[7,9,16],[aa('t021',2),ee('m04',4)]),
  v('t031','g03','arch','ARC','Lageplan 1:200 und 1:500 mit Grobkonzept der Freiflächen',[4,5,8],[aa('t030',2),ee('t006',2)]),
  v('t032','g03','fach','ARC + Fachplaner','Haustechnische Grundberatung und Tragkonzept abstimmen',[3,5,8],[aa('t030',2)]),
  v('t033','g03','arch','ARC','Flächenbilanz und Baurechtswerte nachweisen',[2,2,3],[ee('t030'),ee('t031')]),
  m('m05','g03','qa','Projektleitung','M05 · Planstand Vorentwurf geschlossen',[ms('t030'),ms('t031'),ms('t032'),ms('t033'),ms('t014')]),
  // 04 · Kosten, Termine, Beschreibung, Bilder: alle aus demselben Planstand
  v('t040','g04','cost','ARC + Projektleitung','Kostenschätzung nach DIN 276 und Vergleich mit dem Budget',[3,4,6],[ea('m05')]),
  v('t041','g04','arch','ARC','Überschlägige Baubeschreibung',[2,3,4],[ea('m05')]),
  v('t042','g04','qa','Projektleitung','Terminrahmen für Planung und Bau',[1,2,3],[ea('m05')]),
  v('t043','g04','arch','ARC','Renderings und Modellbilder',[4,5,8],[ea('m05')]),
  v('t044','g04','arch','ARC','Arbeitsmodell 1:100 (wenn vereinbart)',[4,5,8],[ea('m05')],{optional:true,planningCondition:'arbeitsmodell'}),
  // 05 · Schlusspräsentation und Freigabe
  v('t050','g05','qa','Projektleitung','Vorplanung intern prüfen',[1,2,3],[ee('t040',1),ee('t041',1),ee('t042',1),ee('t043')]),
  v('t051','g05','arch','ARC','Planmappe und Präsentation zusammenstellen',[2,2,3],[ee('t050',1),ee('t044',1)]),
  m('m06','g05','ag','Projektleitung','M06 · Schlusspräsentation und Übergabe der Planunterlagen',[ea('t051')]),
  v('t052','g05','ag','Auftraggeber','Auftraggeber prüft Vorplanung und Kostenschätzung',[5,5,10],[ea('m06')]),
  v('t053','g05','qa','Projektleitung','Rückmeldung auswerten, Übergang in die Entwurfsplanung vorbereiten',[2,3,4],[ea('m06',3),ee('t052')]),
  m('m07','g05','ag','Auftraggeber','M07 · Vorplanung freigegeben',[ms('t052'),ms('t053')])
];

const feld=t=>({id:t.id,group:t.group,type:t.type,name:t.name,owner:t.owner,category:t.category,optional:!!t.optional,note:'',durationAT:t.durationAT,
  ...(t.minAT?{minAT:t.minAT,maxAT:t.maxAT}:{}),...(t.planningCondition?{planningCondition:t.planningCondition}:{}),
  start:null,end:null,status:'Nicht begonnen',progress:0,critical:false,dependencies:t.dependencies,
  pred:t.dependencies[0]?.pred||'',rel:t.dependencies[0]?.rel||'EA',earliestOffsetAT:0});
export function muster(core){
  const roh={project:{name:'Muster LPH 1 und 2',phase:'LPH2',start:'2027-01-11',end:null,standDate:'2027-01-11',standLabel:'Muster v'+VERSION,scheduleModel:'network-v1',
    criticalPathState:'not_calculated',releaseMilestoneId:'m07',zielMeilensteinId:ZIEL_MEILENSTEIN,calendar:{region:'DE-BY',nonWorkingDates:[]}},groups:GRUPPEN,tasks:VORGAENGE.map(feld)};
  const g=core.cloneStateForProject(roh,{start:roh.project.start,number:'Muster',name:'LPH 1 und 2',phase:'LPH2',version:VERSION,today:roh.project.start,arbeitsmodell:true});
  const state={...roh,project:{...roh.project,end:g.project.end,calendar:{region:'DE-BY',nonWorkingDates:g.project.calendar.nonWorkingDates.filter(d=>d<'2029')}},
    tasks:roh.tasks.map(t=>{const x=g.tasks.find(y=>y.id===t.id);return {...t,start:x.start,end:x.end}})};
  const ms=state.tasks.filter(t=>t.type==='milestone').length;
  return {phase:'LPH2',title:'Muster-Terminplan LPH 1 und 2',
    description:'Grundlagenermittlung und Vorplanung als ein Paket: '+GRUPPEN.length+' PSP-Gruppen, '+state.tasks.length+' Vorgänge und Meilensteine ('+ms+'), Zwischenpräsentation und Schlusspräsentation; 8 Wochen bis zur Schlusspräsentation, beim Anlegen an das zugesagte Datum angepasst. Interner Plan des Büros.',
    version:VERSION,status:'Entwurf',is_active:true,state};
}

if(process.argv[1]&&import.meta.url===(await import('node:url')).pathToFileURL((await import('node:path')).resolve(process.argv[1])).href){
  const fs=await import('node:fs'),path=await import('node:path'),{fileURLToPath}=await import('node:url');
  const REPO=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..','..'),core=createRequire(import.meta.url)('../../office-core.js');
  const M=muster(core),datei=path.join(REPO,'supabase/seed/terminplan-templates.json');
  const alle=JSON.parse(fs.readFileSync(datei,'utf8')).filter(t=>t.phase!=='LPH2');
  fs.writeFileSync(datei,JSON.stringify([M,...alle],null,2)+'\n');
  for(const t of M.state.tasks)console.log(t.id.padEnd(5),t.start,t.end,String(t.durationAT).padStart(3),t.name);
  if(process.argv[2]){
    const q=s=>"'"+String(s).replace(/'/g,"''")+"'";
    fs.writeFileSync(process.argv[2],`-- TBA Office · Muster-Terminplan LPH 1 und 2 v${M.version} (22.12.2026, Claude; Edgar Martínez: LPH 1 und 2 als Paket für neue
-- Projekte). Erzeugt mit «node scripts/lph2/muster.mjs <ziel.sql>», nie von Hand. Nur eine neue Zeile in den Vorlagen;
-- Terminpläne von Projekten und die Muster LPH 3, 5, 6 und 8 bleiben, wie sie sind.
insert into public.office_terminplan_templates(phase, title, description, version, status, is_active, state)
select ${q(M.phase)}, ${q(M.title)}, ${q(M.description)}, ${q(M.version)}, ${q(M.status)}, true, $muster$${JSON.stringify(M.state)}$muster$::jsonb
where not exists (select 1 from public.office_terminplan_templates where phase = ${q(M.phase)} and version = ${q(M.version)});
`);console.log('geschrieben:',process.argv[2]);
  }
}
