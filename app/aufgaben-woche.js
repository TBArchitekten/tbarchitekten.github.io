/* Kalender → «Aufgaben» (Gari, 06.12.2026): meine Aufgaben aus allen Projekten als Wochenbrett, wie bei Sunsama.
 * Reines Modell ohne DOM; app.js zeichnet es. Es sind dieselben Aufgaben wie im Planner, keine Kopien.
 *
 * Der Tag einer Karte:
 *  - Hat die Aufgabe eigene Arbeitstage (office_aufgaben_arbeitstage, nur die Person selbst sieht sie), liegt sie an
 *    diesen Tagen. Beginn und Fälligkeit des Projekts (Terminplan) bleiben dabei, wie sie sind.
 *  - Sonst liegt eine eintägige Aufgabe an ihrem Datum; eine mehrtägige steht nur im Band über den Tagen und zählt
 *    erst mit, wenn man sie in einen Tag zieht; eine ohne Datum steht unter «Ohne Tag».
 *  - In der laufenden Woche zeigen vergangene Tage nur Erledigtes. Was ich für einen vergangenen Tag geplant und nicht
 *    erledigt habe, steht heute («offen seit …»). Was nur fällig war, steht unter «Überfällig».
 *  - Erledigtes steht einmal, am Tag, an dem es erledigt wurde (mehrtägige ohne eigene Tage nur abgehakt im Band).
 * Die Last eines Tages: Termine mit Uhrzeit plus die Schätzung der Aufgaben, geteilt durch die Zahl ihrer Arbeitstage;
 * ein Arbeitstag hat 8 Stunden. Aufgaben ohne Schätzung werden gezählt, nicht geraten. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.MINDS_AUFGABEN_WOCHE=api;
})(typeof window==='undefined'?null:window,function(){
'use strict';
const ARBEITSTAG_MIN=480;
const SITZUNG='task_work_session_v1';
const valid=key=>{
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(key)))return false;
  const d=new Date(key+'T12:00:00');
  return Number.isFinite(d.getTime())&&d.getFullYear()===Number(key.slice(0,4))
    &&d.getMonth()+1===Number(key.slice(5,7))&&d.getDate()===Number(key.slice(8,10));
};
const pad=n=>String(n).padStart(2,'0');
const dateKey=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const addDays=(key,n)=>{const d=new Date(key+'T12:00:00');d.setDate(d.getDate()+n);return dateKey(d)};
const monday=key=>{const d=new Date(key+'T12:00:00');return addDays(key,-((d.getDay()+6)%7))};
// Wie MINDS_CALENDAR_PLAN.interval: Beginn bis Fälligkeit; ein Beginn nach der Fälligkeit gilt als Fälligkeitstag.
const interval=task=>{
  const start=valid(task.startDate)?task.startDate:null,due=valid(task.date)?task.date:null;
  if(!start&&!due)return null;
  if(start&&due&&start>due)return {start:due,end:due};
  return {start:start||due,end:due||start};
};
// Wie das Dashboard: nur ganze Minuten von 1 bis 30 Tagen zählen als Schätzung.
const schaetzung=task=>{const n=Number(task?.metadata?.planning?.estimated_minutes);return Number.isInteger(n)&&n>0&&n<=43200?n:0};
const erledigtAm=task=>{
  if(!task.done)return null;
  const d=new Date(task.completedAt||'');
  return Number.isFinite(d.getTime())?dateKey(d):null;
};
const uhr=v=>{const m=/^(\d{1,2}):(\d{2})$/.exec(String(v||''));return m?Number(m[1])*60+Number(m[2]):null};
const istSitzung=e=>e?.metadata?.kind===SITZUNG;

// «5 h 30», «45 min», «8 h», «0 h».
function dauerText(min){
  const m=Math.max(0,Math.round(Number(min)||0));
  if(m<60)return m?m+' min':'0 h';
  const h=Math.floor(m/60),r=m%60;
  return r?h+' h '+pad(r):h+' h';
}

function build({tasks=[],events=[],other=[],fristen=[],tage=[],weekStart,today}={}){
  const start=monday(valid(weekStart)?weekStart:today),heute=valid(today)?today:start;
  const days=Array.from({length:7},(_,i)=>addDays(start,i)),end=days[6];
  const laufend=heute>=start&&heute<=end,vergangen=end<heute,live=end>=heute;
  const meine=new Map();
  for(const t of tasks)if(t&&t.id&&t.mine!==false&&!t.archivedAt&&!meine.has(t.id))meine.set(t.id,t);
  const tageJe=new Map();
  for(const r of tage){
    if(!r||!meine.has(r.task_client_key)||!valid(r.tag))continue;
    if(!tageJe.has(r.task_client_key))tageJe.set(r.task_client_key,[]);
    const liste=tageJe.get(r.task_client_key);
    if(!liste.some(x=>x.tag===r.tag))liste.push({id:r.id,tag:r.tag});
  }
  for(const liste of tageJe.values())liste.sort((a,b)=>a.tag.localeCompare(b.tag));
  const spalten=new Map(days.map(d=>[d,[]])),band=[],ueberfaellig=[],ohneTag=[];
  const karte=(task,art,tag,extra={})=>{
    const est=schaetzung(task),wd=tageJe.get(task.id)||[];
    const teile=wd.length||1;
    return {task,key:task.id,art,tag,estimate:est,minutes:est?Math.round(est/teile):0,arbeitstage:wd.map(x=>x.tag),...extra};
  };
  const legen=(tag,k)=>{if(spalten.has(tag))spalten.get(tag).push(k)};
  for(const task of meine.values()){
    const wd=(tageJe.get(task.id)||[]).map(x=>x.tag),span=interval(task);
    const mehrtaegig=!!(span&&span.start<span.end);
    if(task.done){
      if(mehrtaegig&&!wd.length){
        if(span.start<=end&&span.end>=start)band.push({task,span});
        continue;
      }
      const tag=erledigtAm(task)||wd[wd.length-1]||span?.end||null;
      if(tag)legen(tag,karte(task,'erledigt',tag));
      if(mehrtaegig&&span.start<=end&&span.end>=start)band.push({task,span});
      continue;
    }
    if(mehrtaegig&&span.start<=end&&span.end>=start&&(vergangen||span.end>=heute||wd.some(d=>d>=heute)))band.push({task,span});
    if(wd.length){
      const kuenftig=wd.filter(d=>d>=heute);
      if(vergangen){for(const d of wd)legen(d,karte(task,'tag',d));continue}
      if(kuenftig.length){for(const d of kuenftig)legen(d,karte(task,'tag',d));continue}
      // Geplant, aber nicht erledigt: liegt heute, mit dem letzten geplanten Tag.
      if(laufend)legen(heute,karte(task,'rest',heute,{seit:wd[wd.length-1]}));
      continue;
    }
    if(!span){if(live)ohneTag.push(karte(task,'ohne',null));continue}
    if(!mehrtaegig){
      if(span.end<heute&&!vergangen){ueberfaellig.push(karte(task,'ueberfaellig',null,{faellig:span.end}));continue}
      legen(span.end,karte(task,'faellig',span.end));
      continue;
    }
    if(span.end<heute&&!vergangen)ueberfaellig.push(karte(task,'ueberfaellig',null,{faellig:span.end}));
  }
  const due=k=>valid(k.task.date)?k.task.date:'9999-12-31';
  const titel=(a,b)=>String(a.task.title||'').localeCompare(String(b.task.title||''),'de');
  const ordnung=(a,b)=>Number(a.art==='erledigt')-Number(b.art==='erledigt')||Number(b.art==='rest')-Number(a.art==='rest')
    ||due(a).localeCompare(due(b))||titel(a,b);
  ueberfaellig.sort((a,b)=>a.faellig.localeCompare(b.faellig)||titel(a,b));
  ohneTag.sort(titel);
  const meinTermin=e=>e&&e.mine!==false&&!istSitzung(e);
  const tagesListe=days.map((date,i)=>{
    const cards=spalten.get(date).sort(ordnung);
    const ev=[...events.filter(e=>meinTermin(e)&&e.date===date),...other.filter(e=>e&&e.date===date)];
    const termine=ev.filter(e=>!e.allDay&&uhr(e.start)!==null&&Number(e.duration)>0).sort((a,b)=>uhr(a.start)-uhr(b.start));
    const ganztags=ev.filter(e=>!termine.includes(e));
    const fr=fristen.filter(f=>f&&f.date===date);
    const minuten=cards.reduce((n,k)=>n+k.minutes,0)+termine.reduce((n,e)=>n+Math.max(0,Math.round(Number(e.duration)||0)),0);
    const weekend=i>4;
    return {date,weekend,isToday:date===heute,isPast:date<heute,cards,termine,ganztags,fristen:fr,
      load:{minutes:minuten,capacity:weekend?0:ARBEITSTAG_MIN,ohneSchaetzung:cards.filter(k=>k.art!=='erledigt'&&!k.estimate).length,
        voll:!weekend&&minuten>ARBEITSTAG_MIN}};
  });
  // Ein Band, das in dieser Woche erst am Samstag beginnt, wäre ohne Wochenende unsichtbar.
  const nurWochenende=band.some(b=>(b.span.start<start?start:b.span.start)>=days[5]);
  const showWeekend=(laufend&&days.indexOf(heute)>4)||nurWochenende||
    tagesListe.slice(5).some(d=>d.cards.length||d.termine.length||d.ganztags.length||d.fristen.length);
  const columns=showWeekend?tagesListe:tagesListe.slice(0,5),sichtbarBis=columns[columns.length-1].date;
  // Band: Bahnen von links nach rechts füllen; was ganz im ausgeblendeten Wochenende liegt, fällt weg.
  const segmente=[],bahnen=[];
  band.sort((a,b)=>a.span.start.localeCompare(b.span.start)||a.span.end.localeCompare(b.span.end)||String(a.task.id).localeCompare(String(b.task.id)));
  for(const {task,span} of band){
    const von=span.start<start?start:span.start,bis=span.end>sichtbarBis?sichtbarBis:span.end;
    if(von>bis)continue;
    let lane=bahnen.findIndex(e=>e<von);
    if(lane<0){lane=bahnen.length;bahnen.push(bis)}else bahnen[lane]=bis;
    segmente.push({task,key:task.id,lane,col:days.indexOf(von)+1,length:days.indexOf(bis)-days.indexOf(von)+1,
      von:span.start,bis:span.end,continuesBefore:span.start<start,continuesAfter:span.end>sichtbarBis,done:!!task.done,
      arbeitstage:(tageJe.get(task.id)||[]).map(x=>x.tag)});
  }
  return {start,end,today:heute,laufend,vergangen,live,days:tagesListe,columns,showWeekend,
    band:{lanes:bahnen.length,items:segmente},ueberfaellig,ohneTag,capacity:ARBEITSTAG_MIN};
}

// Was ein Verschieben in der Datenbank ändert: welche eigenen Tage wegfallen, welche dazukommen.
// art: wie die Karte gerade liegt ('tag', 'rest', 'faellig', 'ueberfaellig', 'ohne', 'band'); nach: Datum oder 'none'.
function plan({tage=[],key,art,von=null,nach,today}={}){
  const eigene=tage.filter(r=>r&&r.task_client_key===key);
  const remove=[],add=[];
  if(nach!=='none'&&!valid(nach))return {remove,add};
  if(art==='tag'){
    if(nach===von)return {remove,add};
    remove.push(...eigene.filter(r=>r.tag===von).map(r=>r.id));
  }else if(art==='rest'){
    remove.push(...eigene.filter(r=>r.tag<today).map(r=>r.id));
  }
  if(nach!=='none'&&!eigene.some(r=>r.tag===nach&&!remove.includes(r.id)))add.push(nach);
  return {remove,add};
}

return {ARBEITSTAG_MIN,valid,addDays,monday,interval,schaetzung,dauerText,build,plan};
});
