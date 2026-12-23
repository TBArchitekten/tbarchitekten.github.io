/*
 * TBA Office · Vergabe LPH 6 und 7: Vergabeterminplan (19.12.2026, Claude; Gari: «Empieza a construir todo lo que
 * propones para el LPH6 y LPH7. Como Tools … solo Muster Tools Como el Terminplan, pero como si fueran para … una Villa
 * de esas dimensiones»).
 *
 * HOAI Anlage 10.1, LPH 6 a: «Aufstellen eines Vergabeterminplans». Der Plan entsteht aus dem Bauzeitenplan: je
 * Vergabeeinheit (VE) liegt der Auftrag so spät wie möglich, mit Puffer vor dem Tag, an dem der Bauzeitenplan ihn
 * braucht (Ende seines Vorgangs «Vergabe …» oder Beginn der Ausführung minus Vorlauf). Davor die Kette der LPH 6 und 7:
 * Entscheidung der Bauherrschaft (Bemusterung) → Leistungsverzeichnis → bepreisen, Kostenkontrolle, Vergabeunterlagen →
 * Freigabe der Bauherrschaft → Versand → Angebotsfrist → Angebotsabgabe → prüfen und werten (Preisspiegel,
 * Bietergespräche) → Vergabevorschlag → Vergabeentscheidung → Auftrag.
 *  - kette(ve) und netz({grundlagen, einheiten}): das Netz ohne Termine (Muster: scripts/vergabe/muster.mjs).
 *  - terminieren(netz, {bauzeitenplan, core, frei, …}): Bedarf je VE aus dem Bauzeitenplan (fehlt er, entfällt die
 *    VE), Beginn des Plans so, dass die erste Kette nach den Grundlagen beginnt. Die Termine rechnet office-core.js
 *    (cloneStateForProject, «so spät wie möglich»); der Bedarf steht als Deadline am Auftrag. frei: weitere
 *    arbeitsfreie Tage, im Muster die Weihnachtspause (24.12. bis 6.1.: Bieter, Bauherrschaft und Büro).
 *  - nachziehen(state, {bauzeitenplan, heute}) (23.12.2026): was eine Änderung des Bauzeitenplans für die Vergaben heißt.
 *  - uebersicht(state): je VE Versand, Angebotsabgabe, Vorschlag, Auftrag, Bedarf und die Fristen in Kalendertagen.
 *  - pruefen(state, {heute}): Hinweise zu Angebotsfrist, Bindefrist, Bedarf, Feiertagen, LV-Spitzen und Überfälligem.
 * Richtdauern sind Annahmen (docs/VERGABETERMINPLAN-MUSTER-HINWEISE.md). Rein und deterministisch, ohne Netz und ohne DOM.
 */
(function(root,factory){
  'use strict';
  const api=factory();
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.TBA_VERGABE=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
  'use strict';
  const clone=x=>JSON.parse(JSON.stringify(x));
  const ea=(pred,lag=1)=>({pred,rel:'EA',lagDays:lag});
  const ms=pred=>({pred,rel:'EA',lagDays:0});

  // Richtdauern in Arbeitstagen (AT) nach dem Umfang der VE (Villa, Einzelvergabe nach Gewerken). angebot ist die
  // Angebotsfrist; puffer liegt zwischen Auftrag und Bedarf laut Bauzeitenplan.
  const UMFANG=Object.freeze({
    S:Object.freeze({lv:5,kosten:2,freigabe:3,angebot:10,wertung:3,entscheidung:3,puffer:5}),
    M:Object.freeze({lv:10,kosten:3,freigabe:5,angebot:15,wertung:5,entscheidung:5,puffer:5}),
    L:Object.freeze({lv:15,kosten:5,freigabe:5,angebot:15,wertung:8,entscheidung:5,puffer:10}),
    XL:Object.freeze({lv:20,kosten:5,freigabe:5,angebot:20,wertung:10,entscheidung:5,puffer:10})
  });
  const KOORDINATION_AT=3;
  // VOB/A § 10 Abs. 1: Angebotsfrist «auch bei Dringlichkeit nicht unter zehn Kalendertagen»; § 10 Abs. 4: Bindefrist
  // in der Regel höchstens 30 Kalendertage. Für öffentliche Auftraggeber verbindlich, für private Bauherren Richtwerte.
  const MIN_ANGEBOTSFRIST_KT=10,BINDEFRIST_KT=30,LV_PARALLEL=3;
  const SCHRITTE=['entscheidung','lv','koordination','kosten','freigabe','versand','angebotsfrist','angebotsabgabe','wertung',
    'vorschlag','vergabeentscheidung','auftrag'];

  // ---------- Kalender ----------
  const istDatum=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s||''));
  const tag=s=>new Date(s+'T00:00:00Z');
  const iso=d=>d.toISOString().slice(0,10);
  const plus=(s,n)=>{const d=tag(s);d.setUTCDate(d.getUTCDate()+n);return iso(d)};
  const kalendertage=(a,b)=>Math.round((tag(b)-tag(a))/864e5);
  const arbeitsfrei=(s,frei)=>{const w=tag(s).getUTCDay();return w===0||w===6||frei.has(s)};
  // n Arbeitstage nach (n > 0) oder vor (n < 0) dem Tag s; bei n = 0 der Tag selbst oder der Arbeitstag davor.
  function arbeitstag(s,n,frei){
    let x=s,rest=Math.abs(n);const schritt=n<0?-1:1;
    while(rest>0){x=plus(x,schritt);if(!arbeitsfrei(x,frei))rest--}
    while(arbeitsfrei(x,frei))x=plus(x,-1);
    return x;
  }
  // Arbeitstage von a bis b (a zählt nicht, b zählt); negativ, wenn b vor a liegt.
  function arbeitstageZwischen(a,b,frei){
    if(a===b)return 0;
    const vor=b>a;let x=a,n=0;
    while(x!==b){x=plus(x,vor?1:-1);if(!arbeitsfrei(x,frei))n++}
    return vor?n:-n;
  }
  const weihnachtszeit=s=>{const md=s.slice(5);return md>='12-24'||md<='01-06'};
  function tageIn(start,ende,test){
    const out=[];
    if(!istDatum(start)||!istDatum(ende)||ende<start)return out;
    for(let x=start;x<=ende;x=plus(x,1))if(test(x))out.push(x);
    return out;
  }
  const montagAmOderVor=s=>{let x=s;while(tag(x).getUTCDay()!==1)x=plus(x,-1);return x};
  const freiAus=state=>new Set(state?.project?.calendar?.nonWorkingDates||[]);

  // ---------- Netz ----------
  // ve: {nr:'05', titel, gewerke:['FE'], umfang:'S'|'M'|'L'|'XL', lv:'arch'|'fach', fachplanung:'HLS', entscheidung,
  // lvName, bedarf:{vergabe:['v_FE']} oder {beginn:['t418'], vorlaufAT:20}}.
  function kette(ve){
    const u=UMFANG[ve?.umfang];
    if(!u)throw Error('Umfang der Vergabeeinheit unbekannt: '+String(ve?.umfang));
    if(!/^\d{2}$/.test(String(ve.nr||'')))throw Error('Nummer der Vergabeeinheit zweistellig angeben.');
    if(!Array.isArray(ve.gewerke)||!ve.gewerke.length)throw Error('Vergabeeinheit '+ve.nr+' ohne Gewerk.');
    const b=ve.bedarf||{};
    if(!(b.vergabe||[]).length&&!(b.beginn||[]).length)throw Error('Vergabeeinheit '+ve.nr+' ohne Bedarf aus dem Bauzeitenplan.');
    const p='ve'+ve.nr+'_',fach=ve.lv==='fach',fp=fach?'Fachplanung '+(ve.fachplanung||''):'';
    // gewerk: Hauptgewerk (Kürzel im Gantt); alle Gewerke der VE (fuer) stehen am Auftrag.
    const basis={group:'g'+ve.nr,ve:ve.nr,gewerk:ve.gewerke[0],alap:true};
    const out=[];
    if(ve.entscheidung)out.push({...basis,id:p+'e',type:'milestone',schritt:'entscheidung',name:'Entscheidung Bauherrschaft: '+ve.entscheidung,
      category:'ag',owner:'Bauherrschaft',dependencies:[]});
    out.push({...basis,id:p+'lv',type:'task',schritt:'lv',
      name:ve.lvName||(fach?'LV erstellen (Fachplanung)':'LV erstellen: Leistungsbeschreibung, Mengen'),
      category:fach?'fach':'arch',owner:fach?fp:'ARC',durationAT:u.lv,dependencies:[]});
    let vor=p+'lv';
    if(fach){
      out.push({...basis,id:p+'lk',type:'task',schritt:'koordination',name:'LV der Fachplanung prüfen, Schnittstellen abstimmen',
        category:'arch',owner:'ARC',durationAT:KOORDINATION_AT,dependencies:[ea(vor)]});
      vor=p+'lk';
    }
    out.push({...basis,id:p+'kk',type:'task',schritt:'kosten',name:'LV bepreisen, Kostenkontrolle, Vergabeunterlagen',
      category:'cost',owner:fach?fp+' + ARC':'ARC',durationAT:u.kosten,dependencies:[ea(vor),...(ve.entscheidung?[ea(p+'e')]:[])]});
    out.push({...basis,id:p+'fr',type:'task',schritt:'freigabe',name:'Freigabe Vergabeunterlagen und Bieterliste',
      category:'ag',owner:'Bauherrschaft',durationAT:u.freigabe,regelAT:u.freigabe,dependencies:[ea(p+'kk')]});
    out.push({...basis,id:p+'vs',type:'milestone',schritt:'versand',name:'Versand: '+ve.titel,
      category:'arch',owner:fach?'ARC + '+fp:'ARC',dependencies:[ea(p+'fr')]});
    out.push({...basis,id:p+'af',type:'task',schritt:'angebotsfrist',name:'Angebotsfrist',category:'bau',owner:'Bieter',
      durationAT:u.angebot,regelAT:u.angebot,dependencies:[ea(p+'vs')]});
    out.push({...basis,id:p+'ab',type:'milestone',schritt:'angebotsabgabe',name:'Angebotsabgabe: '+ve.titel,
      category:'arch',owner:'ARC',frist:false,dependencies:[ms(p+'af')]});
    out.push({...basis,id:p+'pw',type:'task',schritt:'wertung',name:'Angebote prüfen und werten, Preisspiegel, Bietergespräche',
      category:'cost',owner:fach?fp+' + ARC':'ARC',durationAT:u.wertung,dependencies:[ea(p+'ab')]});
    out.push({...basis,id:p+'vv',type:'milestone',schritt:'vorschlag',name:'Vergabevorschlag: '+ve.titel,
      category:'arch',owner:'ARC',dependencies:[ms(p+'pw')]});
    out.push({...basis,id:p+'en',type:'task',schritt:'vergabeentscheidung',name:'Vergabeentscheidung',
      category:'ag',owner:'Bauherrschaft',durationAT:u.entscheidung,regelAT:u.entscheidung,dependencies:[ea(p+'vv')]});
    out.push({...basis,alap:false,id:p+'au',type:'milestone',schritt:'auftrag',name:'Auftrag: '+ve.titel,
      category:'ag',owner:'Bauherrschaft + ARC',fuer:[...ve.gewerke],bedarf:{...clone(b),puffer:u.puffer},dependencies:[ms(p+'en')]});
    return out;
  }
  const VORGABE={owner:'',note:'',status:'Nicht begonnen',progress:0};
  // bezug: Meilensteine aus dem Bauzeitenplan zur Orientierung (Feld bezug = Vorgang dort), in der Gruppe 99.
  function netz({grundlagen=[],einheiten=[],bezug=[],projekt={}}={}){
    const nummern=new Set();
    for(const ve of einheiten){if(nummern.has(ve.nr))throw Error('Vergabeeinheit doppelt: '+ve.nr);nummern.add(ve.nr)}
    const groups=[{id:'g00',wbs:'00',name:'Grundlagen und Steuerung der Vergabe',category:'arch',collapsed:false},
      ...einheiten.map(ve=>({id:'g'+ve.nr,wbs:ve.nr,name:ve.titel,category:'arch',collapsed:ve.zugeklappt!==false})),
      ...(bezug.length?[{id:'g99',wbs:'99',name:'Termine aus dem Bauzeitenplan',category:'bau',collapsed:false}]:[])];
    const roh=[...grundlagen.map(t=>({group:'g00',...t})),...einheiten.flatMap(kette),
      ...bezug.map(t=>({group:'g99',type:'milestone',category:'bau',owner:'Bauleitung',frist:false,dependencies:[],...t}))];
    const tasks=roh.map(t=>({...VORGABE,...t,durationAT:t.type==='milestone'?0:t.durationAT,start:'',end:'',
      pred:t.dependencies?.[0]?.pred||'',rel:t.dependencies?.[0]?.rel||'EA'}));
    const ids=new Set();
    for(const t of tasks){if(ids.has(t.id))throw Error('Vorgang doppelt: '+t.id);ids.add(t.id)}
    for(const t of tasks)for(const d of t.dependencies)if(!ids.has(d.pred))throw Error('Unbekannter Vorgänger: '+t.id+' → '+d.pred);
    return {project:{name:'Vergabeterminplan',phase:'LPH6',planArt:'vergabeterminplan',start:'',end:'',standDate:'',standLabel:'',
      scheduleModel:'network-v1',criticalPathState:'not_calculated',...projekt,calendar:{region:'DE-BY',nonWorkingDates:[]}},groups,tasks};
  }

  // ---------- Terminieren ----------
  // Bedarf einer VE im Bauzeitenplan: frühester Tag aus dem Ende der genannten Vergaben und dem Beginn der genannten
  // Ausführung minus Vorlauf (Arbeitstage des Bauzeitenplans).
  function bedarfAus(b,bzBy,bzFrei){
    let d=null;
    for(const id of b?.vergabe||[]){const t=bzBy.get(id);if(t&&istDatum(t.end)&&(!d||t.end<d))d=t.end}
    for(const id of b?.beginn||[]){
      const t=bzBy.get(id);if(!t||!istDatum(t.start))continue;
      const x=arbeitstag(t.start,-(Number(b.vorlaufAT)||0),bzFrei);if(!d||x<d)d=x;
    }
    return d;
  }
  function terminieren(netzState,{bauzeitenplan,core,frei=[],projekt={number:'Muster',name:'Vergabeterminplan'},version='0.1',heute='',baubeginnId='m101'}={}){
    if(!core?.cloneStateForProject||!core?.projectHolidayDates)throw Error('office-core.js fehlt.');
    const bz=bauzeitenplan;
    if(!Array.isArray(bz?.tasks)||!bz.tasks.length)throw Error('Bauzeitenplan ohne Vorgänge.');
    const bzBy=new Map(bz.tasks.map(t=>[t.id,t])),bzFrei=freiAus(bz);
    const baubeginn=bzBy.get(baubeginnId)?.start||bz.project?.baubeginn;
    if(!istDatum(baubeginn))throw Error('Der Bauzeitenplan hat keinen Baubeginn.');
    const st=clone(netzState);
    // 1. Bedarf je VE; ohne Bedarf entfällt die VE (Gewerk nicht im Bauzeitenplan).
    const bedarf=new Map(),entfallen=[];
    for(const au of st.tasks.filter(t=>t.schritt==='auftrag')){
      const d=bedarfAus(au.bedarf,bzBy,bzFrei);
      if(d)bedarf.set(au.ve,d);
      else entfallen.push({ve:au.ve,name:(st.groups.find(g=>g.id===au.group)||{}).name||au.ve});
    }
    const weg=new Set(entfallen.map(e=>e.ve));
    // Meilensteine zur Orientierung nur, wenn der Bauzeitenplan sie hat.
    st.tasks=st.tasks.filter(t=>(!t.ve||!weg.has(t.ve))&&(!t.bezug||istDatum(bzBy.get(t.bezug)?.start)));
    st.groups=st.groups.filter(g=>st.tasks.some(t=>t.group===g.id));
    // 2. Kalender des Vergabeterminplans: bayerische Feiertage und die weiteren freien Tage (nicht die Bauzeit-Pause).
    const y=Number(baubeginn.slice(0,4));
    const extra=(Array.isArray(frei)?frei:[]).filter(istDatum);
    const kal=new Set(core.projectHolidayDates(y-3,y+4,[...extra,...(st.project?.calendar?.nonWorkingDates||[])]));
    const ziel=new Map();
    for(const au of st.tasks.filter(t=>t.schritt==='auftrag')){
      const d=bedarf.get(au.ve);
      au.deadline=d;au.bedarf={...au.bedarf,datum:d};
      ziel.set(au.id,arbeitstag(d,-(Number(au.bedarf.puffer)||0),kal));
    }
    const strategie=st.tasks.find(t=>t.schritt==='strategie_freigabe');
    const index=(start,d)=>arbeitstageZwischen(start,d,kal);
    const opts=start=>({start,number:projekt.number,name:projekt.name,phase:'LPH6',version,today:heute||start,extraNonWorkingDates:extra});
    const setzen=start=>{
      for(const au of st.tasks.filter(t=>t.schritt==='auftrag'))au.earliestOffsetAT=index(start,ziel.get(au.id));
      for(const t of st.tasks.filter(t=>t.bezug))t.earliestOffsetAT=Math.max(0,index(start,arbeitstag(bzBy.get(t.bezug).start,0,kal)));
    };
    const ersterWerktag=s=>{let x=s;while(arbeitsfrei(x,kal))x=plus(x,1);return x};
    // 3. Vorläufiger Beginn weit vorn, dann der Beginn (ein Montag), an dem die erste Kette nach den Grundlagen anfängt.
    let start=ersterWerktag(montagAmOderVor(plus([...ziel.values()].sort()[0]||baubeginn,-400)));
    let state=null,runden=0;
    for(;runden<6;runden++){
      setzen(start);
      state=core.cloneStateForProject(st,opts(start));
      const ketten=state.tasks.filter(t=>t.ve&&t.schritt!=='auftrag');
      const frueh=ketten.map(t=>t.start).sort()[0];
      const nachGrundlagen=strategie?index(start,state.tasks.find(t=>t.id===strategie.id).end)+1:0;
      const soll=ersterWerktag(montagAmOderVor(arbeitstag(frueh,-nachGrundlagen,kal)));
      if(soll===start)break;
      start=soll;
    }
    if(runden>=6)throw Error('Vergabeterminplan: Termine kommen nicht zur Ruhe.');
    state.project={...state.project,name:projekt.number+' '+projekt.name+' · Vergabeterminplan',planArt:'vergabeterminplan',baubeginn};
    return {state,bericht:{start,baubeginn,einheiten:new Set(state.tasks.filter(t=>t.ve).map(t=>t.ve)).size,entfallen}};
  }

  // ---------- Übersicht ----------
  function einheitenAus(state){
    const nachVe=new Map();
    for(const t of Array.isArray(state?.tasks)?state.tasks:[]){
      if(!t?.ve)continue;
      if(!nachVe.has(t.ve))nachVe.set(t.ve,new Map());
      const s=nachVe.get(t.ve);if(!s.has(t.schritt))s.set(t.schritt,[]);s.get(t.schritt).push(t);
    }
    return [...nachVe.entries()].sort((a,b)=>a[0].localeCompare(b[0],undefined,{numeric:true}));
  }
  function uebersicht(state){
    const frei=freiAus(state),gruppen=new Map((state?.groups||[]).map(g=>[g.id,g]));
    return einheitenAus(state).map(([ve,s])=>{
      const eins=k=>s.get(k)?.[0]||null;
      const vs=eins('versand'),ab=eins('angebotsabgabe'),vv=eins('vorschlag'),au=eins('auftrag'),af=eins('angebotsfrist'),lv=eins('lv');
      const irgendein=au||vs||lv||af;
      const bedarfDatum=au?.deadline||au?.bedarf?.datum||null;
      return {ve,titel:gruppen.get(irgendein?.group)?.name||'',gewerke:au?.fuer||(irgendein?.gewerk?[irgendein.gewerk]:[]),
        lvBeginn:lv?.start||null,versand:vs?.start||null,angebotsabgabe:ab?.start||null,
        angebotsfristKT:vs&&ab?kalendertage(vs.start,ab.start):null,angebotsfristAT:af?Number(af.durationAT)||0:null,
        vorschlag:vv?.start||null,auftrag:au?.start||null,bindefristKT:ab&&au?kalendertage(ab.start,au.start):null,
        bedarf:bedarfDatum,pufferAT:au&&istDatum(bedarfDatum)?arbeitstageZwischen(au.start,bedarfDatum,frei):null,
        entscheidungen:(s.get('entscheidung')||[]).map(t=>({id:t.id,name:t.name,datum:t.start}))};
    });
  }

  // ---------- Prüfungen ----------
  const de=x=>istDatum(x)?x.slice(8,10)+'.'+x.slice(5,7)+'.'+x.slice(0,4):'';
  const erledigt=t=>Number(t?.progress)>=100||/^(erledigt|abgeschlossen)$/i.test(String(t?.status||''));
  function isoWoche(s){
    const d=tag(s),wd=(d.getUTCDay()+6)%7;d.setUTCDate(d.getUTCDate()-wd+3);
    const j=new Date(Date.UTC(d.getUTCFullYear(),0,4));
    return {jahr:d.getUTCFullYear(),kw:1+Math.round(((d-j)/864e5-3+((j.getUTCDay()+6)%7))/7)};
  }
  function pruefen(state,{heute=''}={}){
    const tasks=Array.isArray(state?.tasks)?state.tasks:[];
    const frei=freiAus(state),out=[];
    const titel=new Map((state?.groups||[]).map(g=>[g.id,g.name]));
    for(const [ve,s] of einheitenAus(state)){
      const eins=k=>s.get(k)?.[0]||null;
      const vs=eins('versand'),ab=eins('angebotsabgabe'),au=eins('auftrag'),af=eins('angebotsfrist');
      const name='VE '+ve+' '+(titel.get((au||vs||af)?.group)||'');
      if(vs&&ab&&istDatum(vs.start)&&istDatum(ab.start)){
        const kt=kalendertage(vs.start,ab.start);
        if(kt<MIN_ANGEBOTSFRIST_KT)out.push({art:'angebotsfrist',schwere:'warnung',taskId:af?.id||ab.id,
          text:name+': Angebotsfrist nur '+kt+' Kalendertage (Versand '+de(vs.start)+', Angebotsabgabe '+de(ab.start)+'). '+
            'VOB/A § 10: auch bei Dringlichkeit nicht unter zehn Kalendertagen; für private Bauherren ein Richtwert.'});
      }
      // Weihnachten und Neujahr (24.12. bis 6.1.) als Arbeitstage im Plan: Bieter und Bauherrschaft sind kaum erreichbar.
      for(const t of [af,eins('freigabe'),eins('vergabeentscheidung')]){
        if(!t||!istDatum(t.start)||!istDatum(t.end))continue;
        const n=tageIn(t.start,t.end,x=>weihnachtszeit(x)&&!arbeitsfrei(x,frei)).length,regel=Number(t.regelAT)||0;
        if(n&&(!regel||(Number(t.durationAT)||0)-n<regel))out.push({art:'feiertage',schwere:'hinweis',taskId:t.id,
          text:name+': '+(t===af?'Die Angebotsfrist':t.name)+' ('+de(t.start)+' bis '+de(t.end)+') liegt über Weihnachten und Neujahr ('+n+
            (n===1?' Arbeitstag':' Arbeitstage')+'). Um diese Tage verlängern oder die Weihnachtspause als arbeitsfreie Tage eintragen.'});
      }
      if(af&&istDatum(af.start)&&istDatum(af.end)){
        const aug=tageIn(af.start,af.end,x=>x.slice(5,7)==='08').length;
        if(aug>=10)out.push({art:'feiertage',schwere:'hinweis',taskId:af.id,
          text:name+': Die Angebotsfrist liegt '+aug+' Kalendertage im August (Betriebsurlaub vieler Firmen). Bieter vorab fragen oder Frist verlängern.'});
      }
      if(ab&&au&&istDatum(ab.start)&&istDatum(au.start)){
        const kt=kalendertage(ab.start,au.start);
        if(kt>BINDEFRIST_KT)out.push({art:'bindefrist',schwere:'hinweis',taskId:au.id,
          text:name+': Auftrag '+kt+' Kalendertage nach der Angebotsabgabe. Die Bindefrist in der Aufforderung so lang angeben '+
            '(öffentliche Auftraggeber in der Regel höchstens 30 Kalendertage, VOB/A § 10); lange Bindefristen verteuern Angebote.'});
      }
      if(au&&istDatum(au.deadline)&&istDatum(au.start)&&au.start>au.deadline&&!erledigt(au))out.push({art:'bedarf',schwere:'warnung',taskId:au.id,
        text:name+': Auftrag am '+de(au.start)+', der Bauzeitenplan braucht ihn bis '+de(au.deadline)+'. Vergabe straffen oder den Bauzeitenplan anpassen.'});
    }
    // Überfällig (nur mit heute): Entscheidungen, Freigaben, Versand, Vorschlag, Auftrag.
    if(istDatum(heute))for(const t of tasks){
      if(!['entscheidung','freigabe','versand','vorschlag','vergabeentscheidung','auftrag','strategie_freigabe'].includes(t?.schritt))continue;
      if(istDatum(t.end)&&t.end<heute&&!erledigt(t))out.push({art:'ueberfaellig',schwere:'warnung',taskId:t.id,
        text:(t.name||t.id)+': fällig '+de(t.end)+', noch nicht erledigt.'});
    }
    // LV-Spitzen: mehr als LV_PARALLEL Leistungsverzeichnisse des Büros in derselben Woche.
    const woche=new Map();
    for(const t of tasks.filter(t=>t?.schritt==='lv'&&t.category==='arch'&&istDatum(t.start)&&istDatum(t.end))){
      for(let x=montagAmOderVor(t.start);x<=t.end;x=plus(x,7)){if(!woche.has(x))woche.set(x,[]);woche.get(x).push(t)}
    }
    const spitzen=[...woche.entries()].filter(([,l])=>l.length>LV_PARALLEL).sort((a,b)=>b[1].length-a[1].length||a[0].localeCompare(b[0]));
    if(spitzen.length){
      const [mo,l]=spitzen[0],w=isoWoche(mo);
      out.push({art:'lv-spitze',schwere:'hinweis',taskId:l[0].id,
        text:'In KW '+w.kw+'/'+w.jahr+' laufen '+l.length+' Leistungsverzeichnisse des Büros gleichzeitig ('+
          l.map(t=>'VE '+t.ve).join(', ')+(spitzen.length>1?'; in '+(spitzen.length-1)+(spitzen.length===2?' weiteren Woche':' weiteren Wochen')+' ebenso':'')+
          '). Einzelne früher beginnen oder die Kapazität einplanen.'});
    }
    // Grundlagen: kein Leistungsverzeichnis vor der Freigabe der Vergabestrategie.
    const fr=tasks.find(t=>t?.schritt==='strategie_freigabe');
    if(fr&&istDatum(fr.end)){
      const vorher=tasks.filter(t=>t?.schritt==='lv'&&istDatum(t.start)&&t.start<=fr.end);
      if(vorher.length)out.push({art:'grundlagen',schwere:'hinweis',taskId:vorher[0].id,
        text:'Leistungsverzeichnisse beginnen vor der Freigabe der Vergabestrategie ('+de(fr.end)+'): '+vorher.map(t=>'VE '+t.ve).join(', ')+'.'});
    }
    // Baubeginn im Plan und laut Bauzeitenplan beim Anlegen.
    const bb=tasks.find(t=>t?.schritt==='baubeginn'),soll=state?.project?.baubeginn;
    if(bb&&istDatum(soll)&&istDatum(bb.start)&&bb.start!==soll)out.push({art:'baubeginn',schwere:'hinweis',taskId:bb.id,
      text:'Baubeginn im Plan '+de(bb.start)+', laut Bauzeitenplan beim Anlegen '+de(soll)+': die Bedarfstermine (Deadlines der Aufträge) prüfen.'});
    return out;
  }

  // ---------- Für ein Projekt (20.12.2026, Lücke 3 der Systemkarte; Edgar: «hay que hacerlos todos») ----------
  // Aus dem Muster (seine Vorgänge sind das Netz mit Schritt, VE und Bedarf) und dem Bauzeitenplan des Projekts. Ohne die
  // Kalendertage und die Bezugsgröße der Muster-Villa; arbeitsfrei sind die bayerischen Feiertage und «frei». Der Plan
  // entsteht als Entwurf: erst nach «Freigeben» stehen seine Meilensteine in den Fristen des Teams (wie der Bauzeitenplan).
  // bauzeitenplan: {id, updated_at, state} oder der Stand selbst.
  function fuerProjekt({muster,bauzeitenplan,core,frei=[],projekt,version='0.1',heute=''}={}){
    if(!Array.isArray(muster?.tasks)||!muster.tasks.some(t=>t?.schritt==='auftrag'))throw Error('Das Muster des Vergabeterminplans fehlt.');
    const bz=bauzeitenplan?.state||bauzeitenplan;
    const netz=clone(muster);
    const p=netz.project||{};
    delete p.referenzBGF;delete p.baubeginn;delete p.freigegeben;
    netz.project={...p,start:'',end:'',standDate:'',standLabel:'',calendar:{...(p.calendar||{}),nonWorkingDates:[]}};
    const r=terminieren(netz,{bauzeitenplan:bz,core,frei,projekt,version,heute});
    r.state.project.entwurf=true;
    r.state.project.standLabel='Entwurf';
    if(bauzeitenplan?.id)r.state.project.ausBauzeitenplan={id:String(bauzeitenplan.id),stand:String(bauzeitenplan.updated_at||heute||'').slice(0,10),
      zeit:String(bauzeitenplan.updated_at||'')};
    return r;
  }

  // ---------- Am Bauzeitenplan nachziehen (23.12.2026) ----------
  /* Der Bauzeitenplan hat sich geändert: Je Vergabeeinheit steht ein neuer Bedarf fest. Was noch nicht begonnen hat, rückt zusammen mit, um dieselben
     Arbeitstage, mit denselben Dauern und Abständen; danach liegt der Auftrag wieder mit seinem Puffer vor dem Bedarf. In die Vergangenheit rückt
     nichts: Dann wird der Puffer kleiner, und wenn er nicht reicht, steht es da. Ist das LV bei den Bietern oder der Auftrag erteilt, bleiben die
     Termine, und nur der Bedarf wird nachgetragen. Geändert wird eine Kopie; übernehmen muss sie ein Mensch.
     → {state, zeilen:[{ve, titel, grund, bewegt, at, bedarf, auftrag, versand, entscheidung (je {alt,neu}), pufferAT}], beziehungen, baubeginn}
     grund: '' | 'beimBieter' | 'vergeben' | 'entfallen'; nur Einheiten, deren Bedarf sich ändert. */
  const begonnen=t=>!!t&&(erledigt(t)||Number(t.progress)>0||istDatum(t.actualStart)||(!!t.status&&!/^nicht begonnen$/i.test(String(t.status))));
  const verletzt=(tasks,frei)=>{
    const by=new Map(tasks.map(t=>[t.id,t])),out=new Map();
    for(const t of tasks)for(const d of t.dependencies||[]){
      const p=by.get(d.pred);if(!p||(d.rel||'EA')!=='EA'||!istDatum(p.end)||!istDatum(t.start))continue;
      if(t.start<arbeitstag(p.end,Number(d.lagDays)||0,frei))out.set(d.pred+'>'+t.id,{von:p.name||p.id,nach:t.name||t.id});
    }
    return out;
  };
  function nachziehen(state,{bauzeitenplan,heute=''}={}){
    const bz=bauzeitenplan?.state||bauzeitenplan;
    if(!Array.isArray(bz?.tasks)||!bz.tasks.length)throw Error('Bauzeitenplan ohne Vorgänge.');
    const st=clone(state),kal=freiAus(st),bzBy=new Map(bz.tasks.map(t=>[t.id,t])),bzFrei=freiAus(bz),vorher=verletzt(st.tasks,kal),titel=new Map((st.groups||[]).map(g=>[g.id,g.name])),zeilen=[];
    const at=(a,b)=>arbeitstageZwischen(a,b,kal),plusAT=(s,n)=>n?arbeitstag(s,n,kal):s;
    let ab='';if(istDatum(heute)){ab=heute;while(arbeitsfrei(ab,kal))ab=plus(ab,1)}
    for(const [ve,s] of einheitenAus(st)){
      const eins=k=>s.get(k)?.[0]||null,au=eins('auftrag');if(!au?.bedarf||!istDatum(au.start))continue;
      const alt=au.deadline||au.bedarf.datum||null,neu=bedarfAus(au.bedarf,bzBy,bzFrei);if(neu===alt)continue;
      const von=k=>{const t=eins(k);return t?t.start:null},merke=k=>({alt:von(k),neu:von(k)}),z={ve,titel:titel.get(au.group)||'',grund:'',bewegt:false,at:0,bedarf:{alt,neu},auftrag:merke('auftrag'),versand:merke('versand'),entscheidung:merke('entscheidung'),pufferAT:null};
      zeilen.push(z);
      // Im Bauzeitenplan gibt es die Leistung nicht mehr: Ob die Vergabe entfällt, entscheidet das Büro.
      if(!neu){z.grund='entfallen';continue}
      const puffer=Number(au.bedarf.puffer)||0;au.deadline=neu;au.bedarf={...au.bedarf,datum:neu};
      if(erledigt(au))z.grund='vergeben';
      else if([eins('versand'),eins('angebotsfrist'),eins('angebotsabgabe')].some(begonnen))z.grund='beimBieter';
      else{
        const offen=[...s.values()].flat().filter(t=>!begonnen(t)&&istDatum(t.start)&&istDatum(t.end)),ids=new Set(offen.map(t=>t.id));
        // Hatte das Büro den Auftrag früher gelegt als nötig, bleibt dieser Vorsprung.
        const vorsprung=alt?Math.max(0,at(au.start,arbeitstag(alt,-puffer,kal))):0,wunsch=at(au.start,arbeitstag(neu,-puffer-vorsprung,kal));
        const mindestens=[...(ab?[at(offen.map(t=>t.start).sort()[0],ab)]:[]),...offen.flatMap(t=>(t.dependencies||[]).flatMap(d=>{const p=!ids.has(d.pred)&&st.tasks.find(x=>x.id===d.pred);
          return p&&p.ve===ve&&(d.rel||'EA')==='EA'&&istDatum(p.end)?[at(t.start,arbeitstag(p.end,Number(d.lagDays)||0,kal))]:[]}))];
        const n=Math.max(wunsch,...mindestens);
        if(n){for(const t of offen){t.start=plusAT(t.start,n);t.end=t.type==='milestone'?t.start:plusAT(t.end,n)}z.bewegt=true;z.at=n}
        for(const k of ['auftrag','versand','entscheidung'])z[k].neu=von(k);
      }
      z.pufferAT=at(au.start,neu);
    }
    // Meilensteine zur Orientierung (Gruppe 99) und der Baubeginn folgen dem Bauzeitenplan.
    for(const t of st.tasks.filter(t=>t.bezug&&!erledigt(t))){const x=bzBy.get(t.bezug)?.start;if(istDatum(x)){const d=arbeitstag(x,0,kal);t.start=d;t.end=d}}
    const alt=st.project?.baubeginn||'',bb=bzBy.get('m101')?.start||bz.project?.baubeginn||'';if(istDatum(bb))st.project.baubeginn=bb;
    if(bauzeitenplan?.id)st.project.ausBauzeitenplan={id:String(bauzeitenplan.id),stand:String(bauzeitenplan.updated_at||heute||'').slice(0,10),zeit:String(bauzeitenplan.updated_at||'')};
    const tage=st.tasks.flatMap(t=>[t.start,t.end]).filter(istDatum).sort();if(tage.length){st.project.start=tage[0];st.project.end=tage.at(-1)}
    return {state:st,zeilen,beziehungen:[...verletzt(st.tasks,kal)].filter(([k])=>!vorher.has(k)).map(([,x])=>x),baubeginn:{alt,neu:istDatum(bb)?bb:alt}};
  }

  return Object.freeze({UMFANG,SCHRITTE,MIN_ANGEBOTSFRIST_KT,BINDEFRIST_KT,LV_PARALLEL,kette,netz,terminieren,fuerProjekt,nachziehen,uebersicht,pruefen,
    kalendertage,arbeitstag,arbeitstageZwischen,istVergabe:d=>d?.project?.planArt==='vergabeterminplan'||d?.project?.phase==='LPH6'});
});
