/* TBA Office · Woche für Woche (23.12.2026, Claude; Gari: «que un Mitarbeiter sepa, por ejemplo, en mi primera semana del LPH3 tengo que hacer
   estos Aufgaben, y así con las siguientes semanas, todo ligado al Terminplan y solo basado en los Musterterminplan y Musterplanner … dividirlo en
   pequeños grupos»). Teilt die Karten eines Planners auf Wochen auf: was fertig werden muss, was beginnt, was weiterläuft und zu welcher Abgabe
   die Woche führt. Für das Muster (Woche 1, 2, 3 …) und für ein Projekt (Kalenderwochen, mit den Terminen seines Terminplans). Erfindet nichts:
   Alle Daten kommen aus Karte und Terminplan. Rein, ohne DOM und Netz; im Browser window.TBA_PLANNER_WOCHEN_KERN, in Node module.exports. */
(function(root){
'use strict';
const W=typeof module!=='undefined'&&module.exports?require('./wochen-kern.js'):root.TBA_WOCHEN;
const s=v=>v===null||v===undefined?'':String(v),iso=v=>/^\d{4}-\d{2}-\d{2}/.test(s(v))?s(v).slice(0,10):'';
// Zwei Rollen genügen für den Überblick: wer führt und wer bearbeitet. Was die Bibliothek genauer sagt, steht auf der Karte.
const rolle=wer=>/^Mitarbeiter/.test(s(wer))?'mitarbeit':'leitung';
const ROLLEN={leitung:'Projektleitung',mitarbeit:'Mitarbeiter/in'};
const nachEnde=(a,b)=>s(a.ende||'9').localeCompare(s(b.ende||'9'))||s(a.start).localeCompare(s(b.start))||(a.ordnung||0)-(b.ordnung||0);

/* karten: [{id,titel,start,ende,…}], abgaben: [{am,name,art?}] (auch Entscheidungen, art 'entscheidung'; «führt zu» nennt nur Abgaben) → je Woche {nr,montag,freitag,kw,fertig,beginnen,laufen,abgaben,fuehrtZu}.
   Wer in derselben Woche beginnt und fertig wird, steht nur unter «fertig». von: die erste Woche (sonst die der frühesten Karte). */
function aufteilen(karten,{abgaben=[],von='',bis=''}={}){
  const k=(karten||[]).map(x=>{const e=iso(x.ende),a=iso(x.start);return {...x,start:a&&(!e||a<=e)?a:'',ende:e}}).filter(x=>x.start||x.ende),m=(abgaben||[]).filter(a=>iso(a.am)).sort((a,b)=>a.am.localeCompare(b.am));
  const tage=k.flatMap(x=>[x.start||x.ende,x.ende||x.start]);if(!tage.length)return [];
  const erster=W.montag(iso(von)||tage.reduce((a,b)=>a<b?a:b)),letzter=[...tage,iso(bis)].reduce((a,b)=>a>b?a:b),out=[];
  for(let mo=erster,nr=1;mo<=letzter&&nr<=260;mo=W.plus(mo,7),nr++){
    const so=W.plus(mo,6),in_=t=>t>=mo&&t<=so,w={nr,montag:mo,freitag:W.plus(mo,4),...W.kw(mo),fertig:[],beginnen:[],laufen:[],abgaben:m.filter(a=>in_(a.am)),fuehrtZu:m.find(a=>a.am>=mo&&a.art!=='entscheidung')||null};
    for(const x of k)if(x.ende&&in_(x.ende))w.fertig.push(x);else if(x.start&&in_(x.start))w.beginnen.push(x);else if(x.start&&x.ende&&x.start<mo&&x.ende>so)w.laufen.push(x);
    for(const l of [w.fertig,w.beginnen,w.laufen])l.sort(nachEnde);
    w.ruhig=!w.fertig.length&&!w.beginnen.length&&!w.abgaben.length;out.push(w);
  }
  return out;
}
// Aufeinanderfolgende Wochen, in denen nichts beginnt und nichts fertig wird, stehen zusammen («Woche 6 bis 7»).
function zusammen(wochen){
  const out=[];
  for(const w of wochen||[]){
    const v=out[out.length-1];
    if(w.ruhig&&v?.ruhig){v.bis=w.nr;v.freitag=w.freitag;v.kwBis=w.kw;v.laufen=[...new Map([...v.laufen,...w.laufen].map(x=>[x.id,x])).values()].sort(nachEnde)}
    else out.push({...w,bis:w.nr,kwBis:w.kw});
  }
  return out;
}
/* Ein Muster-Planner (app/data/muster-planner-*.json) → Karten und Abgaben mit den Tagen des Muster-Terminplans. Eine Karte ohne Beginn hängt an einem
   Meilenstein: Sie steht in der Woche, in der sie fertig sein muss. */
function ausMuster(bib){
  const karten=[],abgaben=[];let n=0;
  for(const b of bib?.buckets||[]){
    const a=(b.scheduleReferences||[]).find(r=>r.role==='Ausgabe'),am=iso(a?.date)||iso(a?.dateEnd);if(am)abgaben.push({id:b.id,name:s(b.title),am});
    for(const t of b.tasks||[]){const x=t.schedule||{};if(!iso(x.templateEnd))continue;
      karten.push({id:t.id,titel:s(t.title),start:iso(x.templateStart),ende:iso(x.templateEnd),rolle:rolle(t.owner),wer:s(t.owner),bedingt:/^Bedingt/.test(s(t.scope)),bucket:b.id,ordnung:n++})}
  }
  return {karten,abgaben};
}
/* Die Karten eines Projekts. Was schon hätte fertig sein müssen, steht zuerst; erledigte Karten bleiben in ihrer Woche stehen, damit man sieht, was
   geschafft ist; was vor dieser Woche erledigt wurde, zeigt das Board. */
function ausPlanner(tasks,{heute,abgaben=[]}={}){
  const mo=W.montag(heute),k=(tasks||[]).map((t,i)=>({id:t.id,titel:s(t.title),start:iso(t.start_date),ende:iso(t.due_date),erledigt:!!t.completed_at,ordnung:i,task:t}));
  const offen=k.filter(x=>!x.erledigt),ueberfaellig=offen.filter(x=>x.ende&&x.ende<mo).sort(nachEnde),ohne=offen.filter(x=>!x.ende&&!x.start);
  const da=k.filter(x=>(x.ende||x.start)>=mo||(x.start&&!x.ende&&!x.erledigt)).filter(x=>!x.erledigt||(x.ende||x.start)>=mo).map(x=>!x.ende&&x.start<mo?{...x,start:mo}:x);
  const wochen=da.length?aufteilen(da,{abgaben:abgaben.filter(a=>a.am>=mo),von:mo}):[];
  return {ueberfaellig,wochen:zusammen(wochen),ohne,fertigVorher:k.filter(x=>x.erledigt&&!((x.ende||x.start)>=mo)).length};
}
// «Woche 3», «Woche 6 bis 7»; «KW 2», «KW 2 bis 3»
const wocheText=w=>'Woche '+w.nr+(w.bis>w.nr?' bis '+w.bis:'');
const kwText=w=>'KW '+w.kw+(w.bis>w.nr?' bis '+w.kwBis:'');
const zahl=(n,eine,viele)=>n===1?eine:n+' '+viele;
// Was eine Woche in einer Zeile ist: «4 fertig · 6 beginnen» oder «3 laufen weiter»
const kurz=w=>w.ruhig?(w.laufen.length?zahl(w.laufen.length,'1 läuft weiter','laufen weiter'):'nichts Neues'):[w.fertig.length?w.fertig.length+' fertig':'',w.beginnen.length?zahl(w.beginnen.length,'1 beginnt','beginnen'):''].filter(Boolean).join(' · ')||'Abgabe';
const api=Object.freeze({ROLLEN,rolle,aufteilen,zusammen,ausMuster,ausPlanner,wocheText,kwText,kurz});
root.TBA_PLANNER_WOCHEN_KERN=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
