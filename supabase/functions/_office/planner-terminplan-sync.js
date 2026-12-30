/*
 * TBA Office · Planner ↔ Terminplan.
 * Pure and deterministic: computes the dates of Planner tasks from the project Terminplan.
 * Nothing is written here. Cards that carry the plan's date follow it in the database; the others the Planner shows, and saves only after confirmation.
 *
 * Link stored in task.metadata.office_planner.terminplan:
 *   { instance_id, executes:[Vorgang-ID], waits_for:[Vorgang-ID], anchor:{id, field:'start'|'end'} | null }
 * Rule: a task that executes Vorgänge starts with the earliest of them and is due with the latest;
 * a task without own Vorgang but with an anchor is due on the anchor date (its start stays).
 * Links use Vorgang-IDs, never PSP or titles; the PSP text is derived from the current order.
 * terminplan.eigen {start_date, due_date}: what the plan said when somebody kept another date on purpose («So lassen»); it holds until the plan says something else.
 * terminplan.gefolgt {um, fassung, start_date, due_date}: written by the database when the plan moved and the card moved with it (private.office_karten_folgen, 30.12.2026).
 * The database computes the same dates in SQL (private.office_plan_vorgaenge, private.office_plan_tage): change both, tests/local/office-projektbeginn.local.mjs compares them.
 */
(function(root,factory){
  'use strict';
  const api=factory();
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.TBAPlannerTerminplanSync=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
  'use strict';
  const iso=/^\d{4}-\d{2}-\d{2}$/;
  function linkOf(task){
    const link=task?.metadata?.office_planner?.terminplan;
    return link&&typeof link==='object'?link:null;
  }
  function pspMap(state){
    const wbs=new Map((state?.groups||[]).map(g=>[g.id,String(g.wbs??'')]));
    const count=new Map(),out=new Map();
    for(const t of state?.tasks||[]){
      const n=(count.get(t.group)||0)+1;count.set(t.group,n);
      if(wbs.has(t.group))out.set(t.id,wbs.get(t.group)+'.'+String(n).padStart(2,'0'));
    }
    return out;
  }
  function target(link,state,psp=pspMap(state)){
    const byId=new Map((state?.tasks||[]).map(t=>[t.id,t]));
    const ids=[...(link?.executes||[])];
    const missing=[...ids,...(link?.anchor?.id?[link.anchor.id]:[])].filter(id=>!byId.has(id));
    const ex=ids.map(id=>byId.get(id)).filter(t=>t&&iso.test(t.start)&&iso.test(t.end));
    let start,due;
    if(ex.length){
      start=ex.map(t=>t.start).sort()[0];
      due=ex.map(t=>t.end).sort().at(-1);
    }else if(link?.anchor?.id&&byId.has(link.anchor.id)){
      const a=byId.get(link.anchor.id);
      due=link.anchor.field==='start'?a.start:a.end;
    }
    const refs=[...new Set([...ids,...(link?.anchor?.id?[link.anchor.id]:[])])].filter(id=>psp.has(id)).map(id=>psp.get(id));
    return {start_date:start,due_date:due,terminplan_psp:refs.join(', '),missing};
  }
  const gleich=(a,b)=>(a?.start_date??null)===(b?.start_date??null)&&(a?.due_date??null)===(b?.due_date??null);
  /* tasks: [{id,title,start_date,due_date,completed_at,metadata}]; instance: {id,state}; heute: ISO, for «vorbei».
     changes: [{id,title,before,after, soll: the plan's own dates, frist: the due date differs, eigen: kept on purpose, vorbei: the plan's day is over, the card's is not, vorgaenge: [name]}] */
  function plan(tasks,instance,{heute=''}={}){
    const psp=pspMap(instance?.state),namen=new Map((instance?.state?.tasks||[]).map(t=>[t.id,String(t.name||'')]));
    const changes=[],missing=[];let linked=0,unchanged=0,done=0;
    for(const task of tasks||[]){
      const link=linkOf(task);
      if(!link||link.instance_id!==instance?.id)continue;
      linked++;
      if(task.completed_at){done++;continue}
      const next=target(link,instance.state,psp);
      if(next.missing.length){missing.push({id:task.id,title:task.title,vorgaenge:next.missing});continue}
      const before={start_date:task.start_date||null,due_date:task.due_date||null,terminplan_psp:task.metadata?.office_planner?.terminplan_psp||''};
      const after={
        start_date:next.start_date===undefined?before.start_date:next.start_date,
        due_date:next.due_date===undefined?before.due_date:next.due_date,
        terminplan_psp:next.terminplan_psp||before.terminplan_psp
      };
      if(after.start_date&&after.due_date&&after.start_date>after.due_date)after.start_date=after.due_date;
      if(before.start_date===after.start_date&&before.due_date===after.due_date&&before.terminplan_psp===after.terminplan_psp){unchanged++;continue}
      const soll={start_date:next.start_date??null,due_date:next.due_date??null},ids=link.executes?.length?link.executes:[link.anchor?.id];
      changes.push({id:task.id,title:task.title,before,after,soll,frist:before.due_date!==after.due_date,eigen:!!link.eigen&&gleich(link.eigen,soll),
        vorbei:!!heute&&!!after.due_date&&after.due_date<heute&&!!before.due_date&&before.due_date>=heute,vorgaenge:ids.map(id=>namen.get(id)).filter(Boolean)});
    }
    return {changes,missing,linked,unchanged,done};
  }
  // Metadata patch that keeps every other field of the task. Taking the plan's dates ends «So lassen».
  function metadataWith(task,psp){
    const meta=task?.metadata||{},office=meta.office_planner||{},{eigen:_,...link}=office.terminplan||{};
    return {...meta,office_planner:{...office,...(office.terminplan?{terminplan:link}:{}),terminplan_psp:psp}};
  }
  // «So lassen»: the card keeps its dates although the plan says soll.
  function metadataEigen(task,soll){
    const meta=task?.metadata||{},office=meta.office_planner||{};
    return {...meta,office_planner:{...office,terminplan:{...(office.terminplan||{}),eigen:{start_date:soll?.start_date??null,due_date:soll?.due_date??null}}}};
  }
  return {linkOf,pspMap,target,plan,metadataWith,metadataEigen};
});
