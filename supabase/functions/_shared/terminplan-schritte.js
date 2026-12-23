/*
 * TBA Office · Terminplan-Schritte v1 (07.12.2026).
 * Gari: «Tiene que ser el asistente tan inteligente … o poder hacer los cambios que tú y como tú los haces».
 * Der Assistent rechnet Termine nicht selbst. Er beschreibt Schritte (arbeitsfreie Tage, verschieben, Dauer,
 * Beziehungen, anlegen …); dieser Motor wendet sie auf eine Kopie an und plant nach den Regeln des Netzplans neu
 * (Office-Konvention: EA+0 = Übergabe am selben Tag, Dauer in Arbeitstagen, Samstag/Sonntag immer frei).
 * Rein und deterministisch, ohne Schreiben. Dieselbe Datei läuft im Editor und, als gleiche Kopie in
 * supabase/functions/_shared/, in der KI des Terminplans (tests/terminplan-schritte.test.mjs prüft die Gleichheit).
 *
 * Planungsregel: Jeder Vorgang behält seine Dauer in Arbeitstagen und seinen Anfang, außer ein Schritt ändert sie
 * oder ein Vorgänger verlangt einen späteren Anfang (dann rückt er nach). Liegt der Anfang auf einem neuen freien
 * Tag, beginnt er am nächsten Arbeitstag. Früher wird nur, was «nachziehen» oder «verschieben» ausdrücklich sagt.
 */
(function(root,factory){
  'use strict';
  const planning=(root&&root.TBATerminplanPlanning)||
    (typeof require==='function'?require('./terminplan-planning.js'):null);
  const api=factory(planning);
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.TBATerminplanSchritte=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(P){
  'use strict';
  if(!P)throw Error('TBATerminplanPlanning fehlt.');
  const TYPEN=Object.freeze(['arbeitsfrei','arbeitstage','verschieben','dauer','ende','beziehung','beziehung_loeschen',
    'nachziehen','festhalten','anlegen','umbenennen','verantwortlich','loeschen']);
  const RELS=['EA','AA','EE','AE'];
  const GRENZEN=Object.freeze({schritte:40,vorgaenge:80,spanneTage:400,at:260,dauer:520,name:160,verantwortlich:100});
  const clone=x=>JSON.parse(JSON.stringify(x));
  const day=s=>new Date(s+'T00:00:00Z');
  const iso=d=>d.toISOString().slice(0,10);
  const valid=s=>P.validDate(s);
  const de=s=>valid(s)?s.slice(8,10)+'.'+s.slice(5,7)+'.'+s.slice(0,4):String(s||'');
  const text=(s,max)=>typeof s==='string'&&s.trim().length>0&&s.trim().length<=max;
  const ganz=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
  function stable(v){
    if(Array.isArray(v))return '['+v.map(stable).join(',')+']';
    if(v&&typeof v==='object')return '{'+Object.keys(v).filter(k=>v[k]!==undefined).sort()
      .map(k=>JSON.stringify(k)+':'+stable(v[k])).join(',')+'}';
    return JSON.stringify(v===undefined?null:v);
  }
  function addDays(s,n){const d=day(s);d.setUTCDate(d.getUTCDate()+n);return iso(d)}
  function kalender(frei,von,bis){
    const set=new Set(frei),days=[],index=new Map();
    for(let d=day(von);d<=day(bis);d.setUTCDate(d.getUTCDate()+1)){
      const s=iso(d),w=d.getUTCDay();
      if(w!==0&&w!==6&&!set.has(s)){index.set(s,days.length);days.push(s)}
    }
    return {set,days,index};
  }
  // Index des Tages oder des nächsten (bzw. vorigen) Arbeitstags.
  function ab(cal,s){
    if(cal.index.has(s))return cal.index.get(s);
    let lo=0,hi=cal.days.length;
    while(lo<hi){const m=(lo+hi)>>1;if(cal.days[m]<s)lo=m+1;else hi=m}
    return lo<cal.days.length?lo:undefined;
  }
  function bis(cal,s){
    if(cal.index.has(s))return cal.index.get(s);
    let lo=0,hi=cal.days.length;
    while(lo<hi){const m=(lo+hi)>>1;if(cal.days[m]<=s)lo=m+1;else hi=m}
    return lo>0?lo-1:undefined;
  }
  function offset(dep,predSpan,succSpan){
    const lag=dep.lagDays??0;
    switch(dep.rel||'EA'){
      case 'EA':return predSpan+lag;
      case 'AA':return lag;
      case 'EE':return predSpan+lag-succSpan;
      case 'AE':return lag-succSpan;
      default:throw Error('Unbekannte Anordnungsbeziehung.');
    }
  }
  const deps=t=>Array.isArray(t?.dependencies)?t.dependencies:(t?.pred?[{pred:t.pred,rel:t.rel||'EA',lagDays:0}]:[]);
  function syncLegacy(t){const first=t.dependencies[0];t.pred=first?.pred||'';t.rel=first?.rel||'EA'}
  function wochentage(von,bisDatum){
    const out=[];
    for(let d=day(von);d<=day(bisDatum);d.setUTCDate(d.getUTCDate()+1)){const w=d.getUTCDay();if(w!==0&&w!==6)out.push(iso(d))}
    return out;
  }
  function freieTage(state){
    const raw=state?.project?.calendar?.nonWorkingDates;
    return Array.isArray(raw)?raw.filter(valid):[];
  }
  function spanne(state,schritte){
    const dates=[state?.project?.start,state?.project?.end];
    for(const t of state?.tasks||[])dates.push(t.start,t.end,t.deadline,t.protectedDate);
    for(const s of schritte||[])dates.push(s?.von,s?.bis);
    const ok=dates.filter(valid).sort();
    if(!ok.length)throw Error('Der Terminplan hat keine gültigen Termine.');
    return {von:addDays(ok[0],-60),bis:addDays(ok[ok.length-1],900)};
  }
  const s=(x,k)=>x&&x[k]!==undefined&&x[k]!==null&&x[k]!==''?x[k]:null;

  /*
   * Wendet die Schritte an. Ergebnis {ok:true,state,bericht} oder {ok:false,fehler:[{schritt,grund}]}.
   * Ein Schritt: {typ, vorgaenge:[ids], von, bis, at, vorgaenger, art, abstand_at, name, gruppe,
   *   verantwortlich, neue_id, vorgangsart}; nicht benötigte Felder null.
   */
  function anwenden(state,schritte){
    const fehler=[];
    const f=(i,grund)=>{fehler.push({schritt:i+1,grund});};
    if(!state||!state.project||!Array.isArray(state.tasks))return {ok:false,fehler:[{schritt:0,grund:'Ungültiger Terminplan.'}]};
    if(!Array.isArray(schritte)||!schritte.length)return {ok:false,fehler:[{schritt:0,grund:'Keine Schritte.'}]};
    if(schritte.length>GRENZEN.schritte)return {ok:false,fehler:[{schritt:0,grund:'Höchstens '+GRENZEN.schritte+' Schritte.'}]};
    let range;
    try{range=spanne(state,schritte)}catch(e){return {ok:false,fehler:[{schritt:0,grund:e.message}]}}
    const altFrei=freieTage(state);
    const altKal=kalender(altFrei,range.von,range.bis);
    const groups=new Map((state.groups||[]).map(g=>[g.id,g]));
    const frei=new Set(altFrei),hinzu=[],weg=[],hinweise=[];
    const model=new Map(),order=[];
    for(const t of state.tasks){
      if(!t?.id||model.has(t.id))return {ok:false,fehler:[{schritt:0,grund:'Vorgang-ID fehlt oder ist doppelt.'}]};
      const a=altKal.index.get(t.start),e=altKal.index.get(t.end);
      const span=t.type==='milestone'?0:(a!==undefined&&e!==undefined&&e>=a?e-a:Math.max(0,(Number(t.durationAT)||1)-1));
      model.set(t.id,{t:clone(t),span,span0:span,boden:{datum:null,shift:0},nachziehen:false,endeBis:null,neu:false,
        start0:t.start,end0:t.end,deps0:stable(deps(t)),name0:t.name,owner0:t.owner??''});
      model.get(t.id).t.dependencies=clone(deps(t));
      order.push(t.id);
    }
    const ids=(i,x,{leerErlaubt=false,alle=false}={})=>{
      const list=Array.isArray(x?.vorgaenge)?x.vorgaenge:[];
      if(alle&&list.length===1&&list[0]==='alle')return [...model.keys()];
      if(!list.length&&!leerErlaubt){f(i,'Welche Vorgänge? (vorgaenge fehlt)');return null}
      if(list.length>GRENZEN.vorgaenge){f(i,'Zu viele Vorgänge in einem Schritt.');return null}
      const fehlend=list.filter(id=>typeof id!=='string'||!model.has(id));
      if(fehlend.length){f(i,'Unbekannte Vorgänge: '+fehlend.slice(0,6).join(', '));return null}
      return [...new Set(list)];
    };
    schritte.forEach((x,i)=>{
      const typ=x?.typ;
      if(!TYPEN.includes(typ)){f(i,'Unbekannter Schritt: '+String(typ));return}
      const von=s(x,'von'),bisD=s(x,'bis');
      if(von!==null&&!valid(von)){f(i,'Ungültiges Datum (von): '+von);return}
      if(bisD!==null&&!valid(bisD)){f(i,'Ungültiges Datum (bis): '+bisD);return}
      if(typ==='arbeitsfrei'||typ==='arbeitstage'){
        if(!von){f(i,'von fehlt.');return}
        const ende=bisD||von;
        if(ende<von||(day(ende)-day(von))/86400000>GRENZEN.spanneTage){f(i,'Zeitraum ungültig oder zu lang.');return}
        for(const d of wochentage(von,ende)){
          if(typ==='arbeitsfrei'&&!frei.has(d)){frei.add(d);hinzu.push(d)}
          if(typ==='arbeitstage'&&frei.has(d)){frei.delete(d);weg.push(d)}
        }
        return;
      }
      if(typ==='verschieben'){
        const list=ids(i,x);if(!list)return;
        const at=s(x,'at');
        if((von===null)===(at===null)){f(i,'verschieben braucht genau eines: von (neuer Anfang) oder at (um Arbeitstage).');return}
        if(at!==null&&!ganz(at,-GRENZEN.at,GRENZEN.at)){f(i,'at muss eine ganze Zahl zwischen -260 und 260 sein.');return}
        for(const id of list){const m=model.get(id);m.boden=von!==null?{datum:von,shift:0}:{datum:null,shift:m.boden.shift+at};m.nachziehen=false}
        return;
      }
      if(typ==='dauer'){
        const list=ids(i,x);if(!list)return;
        const at=s(x,'at');
        if(!ganz(at,1,GRENZEN.dauer)){f(i,'Dauer in Arbeitstagen (at) von 1 bis 520 angeben.');return}
        for(const id of list){const m=model.get(id);if(m.t.type==='milestone'){f(i,'Ein Meilenstein hat keine Dauer: '+id);return}m.span=at-1;m.endeBis=null}
        return;
      }
      if(typ==='ende'){
        const list=ids(i,x);if(!list)return;
        if(!bisD){f(i,'bis (neues Ende) fehlt.');return}
        for(const id of list){const m=model.get(id);if(m.t.type==='milestone'){m.boden={datum:bisD,shift:0};m.nachziehen=false}else m.endeBis=bisD}
        return;
      }
      if(typ==='beziehung'||typ==='beziehung_loeschen'){
        const list=ids(i,x);if(!list)return;
        const pred=s(x,'vorgaenger');
        if(!pred||!model.has(pred)){f(i,'Unbekannter Vorgänger: '+String(pred));return}
        const art=s(x,'art');
        if(art!==null&&!RELS.includes(art)){f(i,'art muss EA, AA, EE oder AE sein.');return}
        if(typ==='beziehung'){
          const lag=s(x,'abstand_at')??0;
          if(!ganz(lag,-GRENZEN.at,GRENZEN.at)){f(i,'abstand_at muss eine ganze Zahl zwischen -260 und 260 sein.');return}
          for(const id of list){
            if(id===pred){f(i,'Ein Vorgang kann nicht sein eigener Vorgänger sein.');return}
            const d=model.get(id).t.dependencies;
            const rel=art||'EA',hit=d.find(z=>z.pred===pred&&(z.rel||'EA')===rel);
            if(hit)hit.lagDays=lag;else d.push({rel,pred,lagDays:lag});
            if(d.length>15){f(i,'Höchstens 15 Vorgänger je Vorgang.');return}
          }
        }else{
          for(const id of list){
            const m=model.get(id),before=m.t.dependencies.length;
            m.t.dependencies=m.t.dependencies.filter(z=>!(z.pred===pred&&(art===null||(z.rel||'EA')===art)));
            if(m.t.dependencies.length===before){f(i,'Keine solche Beziehung: '+pred+' → '+id);return}
          }
        }
        return;
      }
      if(typ==='nachziehen'){
        const list=ids(i,x,{alle:true});if(!list)return;
        for(const id of list)model.get(id).nachziehen=true;
        return;
      }
      if(typ==='festhalten'){
        const list=ids(i,x);if(!list)return;
        for(const id of list)model.get(id).t.protectedDate=bisD||'';
        return;
      }
      if(typ==='umbenennen'){
        const list=ids(i,x);if(!list)return;
        const name=s(x,'name');
        if(list.length!==1||!text(name,GRENZEN.name)){f(i,'umbenennen: genau ein Vorgang und ein Name (bis 160 Zeichen).');return}
        model.get(list[0]).t.name=name.trim();
        return;
      }
      if(typ==='verantwortlich'){
        const list=ids(i,x);if(!list)return;
        const wer=s(x,'verantwortlich');
        if(typeof wer!=='string'||wer.length>GRENZEN.verantwortlich){f(i,'verantwortlich bis 100 Zeichen angeben.');return}
        for(const id of list)model.get(id).t.owner=wer.trim();
        return;
      }
      if(typ==='loeschen'){
        const list=ids(i,x);if(!list)return;
        for(const id of list){model.delete(id);order.splice(order.indexOf(id),1)}
        for(const m of model.values()){
          const before=m.t.dependencies.length;
          m.t.dependencies=m.t.dependencies.filter(z=>!list.includes(z.pred));
          if(m.t.dependencies.length!==before)hinweise.push('Beziehung zu gelöschtem Vorgang entfernt bei '+m.t.id+'.');
        }
        return;
      }
      if(typ==='anlegen'){
        const id=s(x,'neue_id'),name=s(x,'name'),art=s(x,'vorgangsart')||'task';
        if(typeof id!=='string'||!/^[A-Za-z0-9_-]{1,40}$/.test(id)||model.has(id)||state.tasks.some(t=>t.id===id)){f(i,'neue_id fehlt, ist ungültig oder schon vergeben.');return}
        if(!text(name,GRENZEN.name)){f(i,'Name des neuen Vorgangs fehlt.');return}
        if(!['task','milestone'].includes(art)){f(i,'vorgangsart muss task oder milestone sein.');return}
        const pred=s(x,'vorgaenger');
        if(pred!==null&&!model.has(pred)){f(i,'Unbekannter Vorgänger: '+pred);return}
        if(!von&&!pred){f(i,'Neuer Vorgang braucht einen Anfang (von) oder einen Vorgänger.');return}
        const at=art==='milestone'?1:s(x,'at');
        if(!ganz(at,1,GRENZEN.dauer)){f(i,'Dauer des neuen Vorgangs in Arbeitstagen (at) angeben.');return}
        const rel=s(x,'art')||'EA';
        if(!RELS.includes(rel)){f(i,'art muss EA, AA, EE oder AE sein.');return}
        const lag=s(x,'abstand_at')??(rel==='EA'?1:0);
        if(!ganz(lag,-GRENZEN.at,GRENZEN.at)){f(i,'abstand_at ungültig.');return}
        let gruppe=s(x,'gruppe');
        if(gruppe!==null&&!groups.has(gruppe)){f(i,'Unbekannte Gruppe: '+gruppe);return}
        if(gruppe===null)gruppe=pred?model.get(pred).t.group:(state.groups?.[0]?.id||'');
        const wer=s(x,'verantwortlich')||'';
        if(typeof wer!=='string'||wer.length>GRENZEN.verantwortlich){f(i,'verantwortlich bis 100 Zeichen.');return}
        const t={id,group:gruppe,name:name.trim(),type:art,start:von||'',end:von||'',owner:wer.trim(),progress:0,
          category:groups.get(gruppe)?.category||'qa',pred:'',rel:'EA',dependencies:pred?[{rel,pred,lagDays:lag}]:[],
          protectedDate:'',deadline:'',status:'Nicht begonnen',critical:false,note:'',durationAT:art==='milestone'?0:at};
        model.set(id,{t,span:art==='milestone'?0:at-1,boden:{datum:von,shift:0},nachziehen:!von,endeBis:null,neu:true,
          start0:null,end0:null,deps0:'[]',name0:null,owner0:null});
        // Neue Vorgänge stehen hinter dem letzten Vorgang ihrer Gruppe.
        let pos=-1;order.forEach((oid,k)=>{if(model.get(oid)?.t.group===gruppe)pos=k});
        order.splice(pos>=0?pos+1:order.length,0,id);
        return;
      }
    });
    if(fehler.length)return {ok:false,fehler};

    // Neu planen: Boden (bisheriger oder gewünschter Anfang), Vorgänger, Dauer.
    const kal=kalender([...frei],range.von,range.bis);
    const tasks=order.map(id=>model.get(id).t);
    try{P.topology(tasks)}catch(e){return {ok:false,fehler:[{schritt:0,grund:e.message}]}}
    const graph=P.topology(tasks);
    const r=new Map();
    for(const id of graph.order){
      const m=model.get(id);
      let boden;
      if(m.boden.datum)boden=ab(kal,m.boden.datum);
      else if(m.start0){const b=ab(kal,m.start0);boden=b===undefined?undefined:b+m.boden.shift}
      if(m.nachziehen&&m.t.dependencies.length)boden=-Infinity;
      if(boden===undefined)return {ok:false,fehler:[{schritt:0,grund:'Anfang außerhalb des Kalenders: '+id}]};
      if(m.endeBis!==null){
        const e=bis(kal,m.endeBis);
        const a=boden===-Infinity?undefined:boden;
        if(e===undefined||a===undefined||e<a)return {ok:false,fehler:[{schritt:0,grund:'Neues Ende liegt vor dem Anfang: '+id}]};
        m.span=e-a;
      }
      let start=boden;
      for(const d of m.t.dependencies){
        const p=r.get(d.pred);
        start=Math.max(start,p.start+offset(d,p.span,m.span));
      }
      if(start===-Infinity)start=m.start0?ab(kal,m.start0):0;
      if(start<0)start=0;
      if(start+m.span>=kal.days.length)return {ok:false,fehler:[{schritt:0,grund:'Termine laufen über den Kalender hinaus: '+id}]};
      r.set(id,{start,span:m.span});
      if(m.boden.datum&&!m.nachziehen&&start>ab(kal,m.boden.datum))
        hinweise.push((m.t.name||id)+' kann wegen seiner Vorgänger erst am '+de(kal.days[start])+' beginnen.');
      if(m.endeBis!==null&&kal.days[start+m.span]>m.endeBis)
        hinweise.push((m.t.name||id)+' endet wegen seiner Vorgänger erst am '+de(kal.days[start+m.span])+'.');
    }
    const cand=clone(state);
    cand.tasks=order.map(id=>{
      const m=model.get(id),x=r.get(id),t=m.t;
      t.start=kal.days[x.start];t.end=kal.days[x.start+x.span];
      if(t.type==='milestone')t.end=t.start;
      if(m.neu||t.start!==m.start0||t.end!==m.end0)t.durationAT=t.type==='milestone'?0:x.span+1;
      if(stable(t.dependencies)!==m.deps0)syncLegacy(t);
      return t;
    });
    cand.project={...cand.project,calendar:{...(cand.project.calendar||{}),nonWorkingDates:[...frei].sort()}};
    const latest=cand.tasks.reduce((a,t)=>t.end>a?t.end:a,'');
    if(!cand.project.end||latest>cand.project.end)cand.project.end=latest;
    // Vorgänge vor dem Projektbeginn ziehen den Projektbeginn mit (16.12.2026): Ansicht und Druck zeigen den Plan erst ab
    // project.start; ohne das fielen die vorgezogenen Vorgänge aus dem Bild («Start LPH 5 September»).
    const earliest=cand.tasks.reduce((a,t)=>!a||t.start<a?t.start:a,'');
    if(earliest&&(!cand.project.start||earliest<cand.project.start))cand.project.start=earliest;
    const nachher=P.analyze(cand);
    if(!nachher.valid)return {ok:false,fehler:[{schritt:0,grund:'Netzplan danach nicht gültig: '+nachher.reason}]};
    const dauer=new Map();
    for(const [id,m] of model)dauer.set(id,{vorher:m.neu||m.t.type==='milestone'?null:m.span0+1,nachher:m.t.type==='milestone'?null:r.get(id).span+1});
    return {ok:true,state:cand,bericht:bericht(state,cand,{hinzu,weg,hinweise,nachher,dauer})};
  }

  function bericht(alt,neu,{hinzu,weg,hinweise,nachher,dauer}){
    const vorher=new Map(alt.tasks.map(t=>[t.id,t])),jetzt=new Map(neu.tasks.map(t=>[t.id,t]));
    const nameVon=id=>(jetzt.get(id)||vorher.get(id))?.name||id;
    const ende=ts=>ts.reduce((a,t)=>t.end>a?t.end:a,'');
    const geaendert=[],neuListe=[],geloescht=[],sonst=[],beziehungen=[];
    for(const t of neu.tasks){
      const a=vorher.get(t.id);
      if(!a){neuListe.push({id:t.id,name:t.name,start:t.start,ende:t.end});continue}
      const d=dauer.get(t.id)||{};
      if(a.start!==t.start||a.end!==t.end)geaendert.push({id:t.id,name:t.name,art:t.type==='milestone'?'Meilenstein':'Vorgang',
        vorher:{start:a.start,ende:a.end},nachher:{start:t.start,ende:t.end},
        dauer_at:t.type==='milestone'?0:d.nachher,dauer_vorher_at:t.type==='milestone'?0:d.vorher});
      if(a.name!==t.name)sonst.push('«'+a.name+'» heißt jetzt «'+t.name+'»');
      if((a.owner??'')!==(t.owner??''))sonst.push(t.name+': verantwortlich '+(t.owner||'–'));
      if((a.protectedDate||'')!==(t.protectedDate||''))sonst.push(t.name+': geschützter Termin '+(t.protectedDate?de(t.protectedDate):'aufgehoben'));
      const alte=deps(a),neue=deps(t),schluessel=z=>z.pred+'|'+(z.rel||'EA');
      for(const z of neue){
        const war=alte.find(y=>schluessel(y)===schluessel(z));
        if(!war||(war.lagDays??0)!==(z.lagDays??0))beziehungen.push({id:t.id,name:t.name,vorgaenger:z.pred,vorgaenger_name:nameVon(z.pred),
          art:z.rel||'EA',vorher_abstand:war?(war.lagDays??0):null,nachher_abstand:z.lagDays??0});
      }
      for(const y of alte)if(!neue.some(z=>schluessel(z)===schluessel(y))&&jetzt.has(y.pred))
        beziehungen.push({id:t.id,name:t.name,vorgaenger:y.pred,vorgaenger_name:nameVon(y.pred),art:y.rel||'EA',vorher_abstand:y.lagDays??0,nachher_abstand:null});
    }
    for(const t of alt.tasks)if(!jetzt.has(t.id))geloescht.push({id:t.id,name:t.name});
    const rel=alt.project?.releaseMilestoneId;
    const freigabe=rel&&vorher.has(rel)&&jetzt.has(rel)?{id:rel,name:jetzt.get(rel).name,vorher:vorher.get(rel).end,nachher:jetzt.get(rel).end}:null;
    const meilensteine=neu.tasks.filter(t=>t.type==='milestone'&&vorher.has(t.id)&&vorher.get(t.id).end!==t.end)
      .map(t=>({id:t.id,name:t.name,vorher:vorher.get(t.id).end,nachher:t.end}));
    const verletzungen=[];
    for(const t of neu.tasks){
      for(const [feld,art] of [['deadline','Deadline'],['protectedDate','geschützter Termin']]){
        if(!t[feld]||!valid(t[feld])||t.end<=t[feld])continue;
        const war=vorher.get(t.id);
        verletzungen.push({id:t.id,name:t.name,art,grenze:t[feld],ende:t.end,neu:!war||!(war[feld]&&war.end>war[feld])});
      }
    }
    return {
      kalender:{hinzu,entfernt:weg},
      beginn:{vorher:alt.project?.start||'',nachher:neu.project?.start||''},
      ende:{vorher:ende(alt.tasks),nachher:ende(neu.tasks)},
      freigabe,meilensteine,geaendert,neu:neuListe,geloescht,beziehungen,sonst,verletzungen,
      hinweise:[...new Set(hinweise)].slice(0,20),
      kritisch:Object.entries(nachher.byId).filter(([,x])=>x.critical).map(([id])=>id)
    };
  }

  // Kurzfassung für Chat und Vorschlag (deutsch, Datum dd.mm.jjjj).
  function kurzfassung(b){
    const teile=[];
    const n=b.geaendert.length;
    teile.push(n?n+(n===1?' Termin ändert sich':' Termine ändern sich'):'Keine Termine ändern sich');
    if(b.kalender.hinzu.length)teile.push(b.kalender.hinzu.length+' arbeitsfreie Tage neu ('+b.kalender.hinzu.slice(0,6).map(de).join(', ')+(b.kalender.hinzu.length>6?' …':'')+')');
    if(b.kalender.entfernt.length)teile.push(b.kalender.entfernt.length+' Tage wieder Arbeitstage');
    if(b.neu.length)teile.push(b.neu.length+' neue Vorgänge');
    if(b.geloescht.length)teile.push(b.geloescht.length+' Vorgänge gelöscht');
    if(b.freigabe)teile.push(b.freigabe.vorher===b.freigabe.nachher
      ?'Freigabe-Meilenstein bleibt am '+de(b.freigabe.nachher)
      :'Freigabe-Meilenstein '+de(b.freigabe.vorher)+' → '+de(b.freigabe.nachher));
    else if(b.ende.vorher!==b.ende.nachher)teile.push('Planende '+de(b.ende.vorher)+' → '+de(b.ende.nachher));
    if(b.beginn&&b.beginn.vorher&&b.beginn.vorher!==b.beginn.nachher)teile.push('Projektbeginn '+de(b.beginn.vorher)+' → '+de(b.beginn.nachher));
    const neuVerletzt=b.verletzungen.filter(v=>v.neu);
    teile.push(neuVerletzt.length?'ACHTUNG: '+neuVerletzt.length+' Termingrenzen überschritten ('+neuVerletzt.slice(0,3).map(v=>v.name+' '+de(v.ende)+' statt '+de(v.grenze)).join('; ')+')':'keine Termingrenze neu überschritten');
    return 'Vorschau: '+teile.join(' · ')+'. Gespeichert wird erst mit «Übernehmen».';
  }
  // Ausführliche Liste für die Bestätigung: zuerst, was die Änderung ausmacht (Kalender, Dauer, Beziehungen,
  // Meilensteine), dann die übrigen verschobenen Termine.
  function liste(b,max=12){
    const z=[];
    if(b.kalender.hinzu.length)z.push('Neu arbeitsfrei: '+b.kalender.hinzu.map(de).join(', '));
    if(b.kalender.entfernt.length)z.push('Wieder Arbeitstage: '+b.kalender.entfernt.map(de).join(', '));
    if(b.beginn&&b.beginn.vorher&&b.beginn.vorher!==b.beginn.nachher)z.push('Projektbeginn: '+de(b.beginn.vorher)+' → '+de(b.beginn.nachher));
    const dauerAnders=b.geaendert.filter(g=>g.art==='Vorgang'&&g.dauer_vorher_at&&g.dauer_at&&g.dauer_vorher_at!==g.dauer_at);
    for(const g of dauerAnders)z.push(g.name+': '+g.dauer_vorher_at+' → '+g.dauer_at+' AT, neu '+de(g.nachher.start)+'–'+de(g.nachher.ende));
    for(const x of b.beziehungen.slice(0,10))z.push(x.name+': '+(x.nachher_abstand===null?'Beziehung '+x.art+' zu «'+x.vorgaenger_name+'» entfernt':
      x.vorher_abstand===null?'neue Beziehung '+x.art+(x.nachher_abstand?(x.nachher_abstand>0?'+':'')+x.nachher_abstand:'')+' zu «'+x.vorgaenger_name+'»':
      x.art+' zu «'+x.vorgaenger_name+'», Abstand '+x.vorher_abstand+' → '+x.nachher_abstand+' AT'));
    for(const m of b.meilensteine)z.push(m.name+': '+de(m.vorher)+' → '+de(m.nachher));
    const rest=b.geaendert.filter(g=>g.art==='Vorgang'&&!dauerAnders.includes(g));
    for(const g of rest.slice(0,max))z.push(g.name+': '+de(g.vorher.start)+'–'+de(g.vorher.ende)+' → '+de(g.nachher.start)+'–'+de(g.nachher.ende));
    if(rest.length>max)z.push('… und '+(rest.length-max)+' weitere Vorgänge verschoben');
    for(const t of b.neu)z.push('Neu: '+t.name+' ('+de(t.start)+'–'+de(t.ende)+')');
    for(const t of b.geloescht)z.push('Gelöscht: '+t.name);
    for(const x of b.sonst.slice(0,10))z.push(x);
    if(b.freigabe)z.push('Freigabe-Meilenstein: '+de(b.freigabe.vorher)+(b.freigabe.vorher===b.freigabe.nachher?' (bleibt)':' → '+de(b.freigabe.nachher)));
    for(const v of b.verletzungen.filter(v=>v.neu))z.push('ACHTUNG '+v.art+' '+de(v.grenze)+' überschritten: '+v.name+' endet '+de(v.ende));
    return z;
  }

  // Für die KI: das Ergebnis eines Rechenschritts kompakt (ohne Plan-Kopie).
  function rechnen(state,schritte){
    const r=anwenden(state,schritte);
    if(!r.ok)return {ok:false,fehler:r.fehler.slice(0,12)};
    const b=r.bericht;
    return {ok:true,kalender:b.kalender,planende:b.ende,freigabe:b.freigabe,meilensteine:b.meilensteine,
      geaendert:b.geaendert.slice(0,80).map(g=>({id:g.id,name:g.name,vorher:g.vorher.start+'..'+g.vorher.ende,nachher:g.nachher.start+'..'+g.nachher.ende,
        dauer_at:g.dauer_at,...(g.dauer_vorher_at!==g.dauer_at?{dauer_vorher_at:g.dauer_vorher_at}:{})})),
      weitere_geaendert:Math.max(0,b.geaendert.length-80),neu:b.neu,geloescht:b.geloescht,beziehungen:b.beziehungen.slice(0,40),sonst:b.sonst.slice(0,30),
      verletzungen:b.verletzungen,hinweise:b.hinweise,kritisch:b.kritisch.slice(0,120)};
  }

  // Der Plan, wie die KI ihn sieht: Vorgänge mit Dauer, Vorgängern, Puffer; Kalender; Freigabe-Meilenstein.
  function kontext(state,{heute=null,ausgewaehlt=null}={}){
    const a=P.analyze(state);
    const ts=state.tasks||[];
    const ende=ts.reduce((x,t)=>t.end>x?t.end:x,state.project?.end||'');
    const von=addDays(state.project?.start||ts[0]?.start||'2000-01-01',-30),bisD=addDays(ende||von,180);
    const rel=state.project?.releaseMilestoneId,relTask=ts.find(t=>t.id===rel);
    return {
      heute,ausgewaehlt,
      projekt:{name:String(state.project?.name||'').slice(0,160),phase:state.project?.phase||'',start:state.project?.start||'',ende:state.project?.end||'',
        freigabe_meilenstein:relTask?{id:relTask.id,name:relTask.name,datum:relTask.end}:null},
      kalender:{regel:'Samstag und Sonntag sind immer arbeitsfrei. Dazu diese arbeitsfreien Tage:',
        arbeitsfrei:freieTage(state).filter(d=>d>=von&&d<=bisD).sort()},
      netzplan:{gueltig:a.valid,grund:a.valid?null:a.reason},
      gruppen:(state.groups||[]).map(g=>({id:g.id,name:g.name})),
      // Ein großer Plan (Vergabeterminplan) kommt ohne die Felder, die nichts sagen; was ihr Fehlen heißt, steht dabei (23.12.2026).
      ...(ts.length>160?{kurzform:'Fehlt ein Feld: keine Deadline, nicht geschützt, nicht kritisch, Fortschritt 0, Status «Nicht begonnen», keine Vorgänger.'}:{}),
      vorgaenge:ts.map(t=>({id:t.id,gruppe:t.group||null,name:t.name,art:t.type==='milestone'?'Meilenstein':'Vorgang',
        start:t.start,ende:t.end,dauer_at:t.type==='milestone'?0:(a.valid?(a.calendar.index.get(t.end)-a.calendar.index.get(t.start)+1):(Number(t.durationAT)||null)),
        verantwortlich:t.owner||'',vorgaenger:deps(t).map(d=>({id:d.pred,art:d.rel||'EA',abstand_at:d.lagDays??0})),
        puffer_at:a.valid?a.byId[t.id]?.totalFloatAT??null:null,kritisch:a.valid?!!a.byId[t.id]?.critical:null,
        deadline:t.deadline||null,geschuetzt:t.protectedDate||null,fortschritt:Number(t.progress)||0,status:t.status||null}))
        .map(v=>ts.length>160?Object.fromEntries(Object.entries(v).filter(([k,x])=>x!==null&&!(k==='kritisch'&&!x)&&!(k==='fortschritt'&&!x)&&!(k==='status'&&x==='Nicht begonnen')&&!(k==='vorgaenger'&&!x.length))):v)
    };
  }

  function preview({state,schritte,revision,requestId,text:begleit=''}){
    if(!Number.isSafeInteger(revision)||revision<1)throw Error('revision_required');
    const r=anwenden(state,schritte);
    if(!r.ok)throw Error(r.fehler.map(x=>(x.schritt?'Schritt '+x.schritt+': ':'')+x.grund).join(' · '));
    const proposal={request_id:requestId,kind:'schritte',status:'proposed',source:'office_ai_planer',
      base_revision:revision,base_fingerprint:stable(state),candidate_fingerprint:stable(r.state),
      schritte:clone(schritte),bericht:r.bericht,requires_confirmation:true};
    const kurz=kurzfassung(r.bericht);
    return {kind:'proposal',proposal,preview:{state:r.state},
      text:(String(begleit||'').trim()?String(begleit).trim()+'\n\n':'')+kurz};
  }
  function review(proposal,state,revision){
    if(!proposal||proposal.kind!=='schritte'||proposal.status!=='proposed'||
       proposal.base_revision!==revision||stable(state)!==proposal.base_fingerprint)return {ok:false,reason:'stale_plan'};
    const r=anwenden(state,proposal.schritte);
    if(!r.ok)return {ok:false,reason:'invalid_steps'};
    if(stable(r.state)!==proposal.candidate_fingerprint)return {ok:false,reason:'candidate_changed'};
    return {ok:true,state:r.state,preview:{state:r.state}};
  }
  return Object.freeze({TYPEN,GRENZEN,anwenden,rechnen,kontext,preview,review,kurzfassung,liste,stable,de});
});
