/*
 * TBA Office · Planner: Karten aus der Aufgabenbibliothek, mit einem Klick (22.12.2026, Claude; Edgar Martínez: «eliges la
 * fase y el Office une cada tarjeta con su Vorgang. Antes de crear nada te muestra el resultado»).
 *
 * Reiner Teil (ohne DOM, in Tests und im Projektbeginn benutzt): ordnet die Vorgänge des Muster-Terminplans denen des
 * Projekts zu – nach ID UND Name, denn dieselbe ID kann in einem gewachsenen Plan etwas anderes heißen – und macht daraus
 * die Zeilen für Buckets und Karten. Was nicht eindeutig ist, entscheidet eine Person. Geschrieben wird erst nach Klick.
 */
(function(root,factory){
  'use strict';
  const api=factory();
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.TBAPlannerBibliothek=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
  'use strict';
  const BIBLIOTHEKEN={
    LPH2:{titel:'LPH 1 und 2 · Vorplanung',daten:'./data/muster-planner-lph2-v0.1.json?v=lph2-01',schluessel:'lph2-bibliothek',quelle:'lph2-aufgabenbibliothek'},
    LPH3:{titel:'LPH 3 · Entwurfsplanung',daten:'./data/muster-planner-lph3-v0.3.json?v=lph3-038',schluessel:'lph3-bibliothek',quelle:'lph3-aufgabenbibliothek'},
    LPH5:{titel:'LPH 5 · Ausführungsplanung',daten:'./data/muster-planner-lph5-v0.1.json?v=lph5-02',schluessel:'lph5-bibliothek',quelle:'lph5-aufgabenbibliothek'},
    // Je Vergabeeinheit, nicht je Projekt: Welche dran sind, wählt man im Dialog (jeVergabe).
    LPH6:{titel:'LPH 6 und 7 · Vergabe',daten:'./data/muster-planner-lph67-v0.1.json?v=lph67-01',schluessel:'lph67-bibliothek',quelle:'lph67-aufgabenbibliothek',jeVergabe:true}
  };
  const s=v=>v===undefined||v===null?'':String(v);
  const FUELL=new Set(['und','der','die','das','den','des','dem','für','mit','von','zum','zur','bis','auf','aus','bei','ein','eine','einer','eines','lph','oder','als','wie','auch','je']);
  function woerter(name){
    return new Set(s(name).normalize('NFC').toLowerCase().replace(/^m\d{2}[a-z]?\s*[·:.-]\s*/,'').replace(/bauherr(schaft|en|n)?/g,'auftraggeber')
      .split(/[^\p{L}\p{N}]+/u).filter(w=>w.length>=3&&!FUELL.has(w)).map(w=>w.length>6?w.replace(/(en|er|es|e|n|s)$/,''):w));
  }
  // Anteil gemeinsamer Wörter, gemessen am längeren Namen: 1 = gleich, 0 = nichts gemeinsam.
  function aehnlich(a,b){
    const x=woerter(a),y=woerter(b);if(!x.size||!y.size)return s(a).trim().toLowerCase()===s(b).trim().toLowerCase()&&s(a).trim()?1:0;
    let n=0;for(const w of x)if(y.has(w))n++;
    return n/Math.max(x.size,y.size);
  }
  const nummer=id=>{const m=/^t(?:-source)?-?0*(\d+)$/i.exec(s(id));return m?Number(m[1]):null};
  const code=name=>(/^\s*(M\d{2}[A-Z]?)(?![A-Za-z0-9])/.exec(s(name))||[])[1]||'';
  // Ein Vorgang des Musters im Plan des Projekts: {id, sicher, kandidaten}. Ohne Muster (Name unbekannt) gilt die ID als unsicher.
  function zuordnen(id,musterName,aufgaben){
    const liste=aufgaben||[],n=nummer(id),c=code(musterName);
    const nachName=liste.map(a=>({a,w:aehnlich(musterName,a.name)})).filter(x=>x.w>0).sort((p,q)=>q.w-p.w);
    const kandidaten=(...vor)=>[...new Set([...vor.filter(Boolean),...nachName.slice(0,5).map(x=>x.a)])].slice(0,6).map(a=>a.id);
    const gleich=liste.find(a=>a.id===id)||(n===null?null:liste.find(a=>nummer(a.id)===n))||null;
    if(gleich&&(aehnlich(musterName,gleich.name)>=.5||(c&&code(gleich.name)===c)))return {id:gleich.id,sicher:true,kandidaten:[]};
    if(c){const m=liste.filter(a=>code(a.name)===c);if(m.length===1&&aehnlich(musterName,m[0].name)>=.3)return {id:m[0].id,sicher:true,kandidaten:[]}}
    const [e,z]=nachName;
    if(e&&e.w>=.8&&(!z||z.w<e.w))return {id:e.a.id,sicher:true,kandidaten:[]};
    const vorschlag=e&&e.w>=.4&&(!z||z.w<e.w)?e.a:null;
    if(!gleich&&!vorschlag)return {id:null,sicher:false,kandidaten:kandidaten()};
    return {id:(vorschlag||gleich).id,sicher:false,kandidaten:kandidaten(vorschlag,gleich)};
  }
  const iso=/^\d{4}-\d{2}-\d{2}$/;
  // Spanne der Karte aus ihren Vorgängen (wie planner-terminplan-sync.js): Beginn des ersten, Ende des letzten; sonst der Anker.
  function spanne(ids,anker,plan){
    const m=new Map((plan?.state?.tasks||[]).map(t=>[t.id,t])),ex=ids.map(i=>m.get(i)).filter(t=>t&&iso.test(t.start)&&iso.test(t.end));
    if(ex.length)return {start:ex.map(t=>t.start).sort()[0],faellig:ex.map(t=>t.end).sort().at(-1)};
    const a=anker?.id&&m.get(anker.id);
    return a?{start:null,faellig:(anker.field==='start'?a.start:a.end)||null}:{start:null,faellig:null};
  }
  /*
   * bib: Daten der Bibliothek; muster: state des Muster-Terminplans (für die Namen); plan: {id,state} oder null;
   * vorhanden: Karten des Projekts (metadata.office_planner.task_code oder client_key); heute: ISO.
   * → {karten:[{code,titel,bucket,gruppe:'sicher'|'pruefen'|'ohne',vorgaenge,anker,wartet,start,faellig,vergangen,…}], schon, zahlen}
   */
  function pruefen({bib,muster,plan,vorhanden=[],heute=''}){
    const namen=new Map((muster?.tasks||[]).map(t=>[t.id,t.name])),aufgaben=plan?.state?.tasks||[];
    const da=new Set(vorhanden.flatMap(t=>[t?.metadata?.office_planner?.task_code,s(t?.client_key).split(':').pop()]).filter(Boolean));
    const cache=new Map(),zu=id=>{if(!cache.has(id))cache.set(id,zuordnen(id,namen.get(id)||'',aufgaben));return cache.get(id)};
    const karten=[],schon=[],verbinden=[];
    const alt=new Map(vorhanden.filter(t=>t?.metadata?.office_planner?.task_code).map(t=>[t.metadata.office_planner.task_code,t]));
    for(const b of bib?.buckets||[])for(const t of b.tasks||[]){
      const plaene=t.schedule||{},ex=plaene.executes||[],an=plaene.anchor||null,w=plaene.waitsFor||[];
      const refs=[...ex.map(id=>({art:'vorgang',muster:id})),...(an?.taskId?[{art:'anker',muster:an.taskId,feld:an.edge||an.field||'end'}]:[])]
        .map(r=>({...r,name:namen.get(r.muster)||'',...zu(r.muster)}));
      if(da.has(t.id)){
        schon.push(t.id);
        // Die Karte gab es vor dem Terminplan: mit eindeutigen Vorgängen kann sie ihren Termin nachträglich bekommen.
        const v=alt.get(t.id);
        if(v&&!v.completed_at&&!v.archived_at&&!v.metadata.office_planner.terminplan&&refs.length&&refs.every(r=>r.sicher&&r.id)){
          const a=refs.find(r=>r.art==='anker'),ids=[...new Set(refs.filter(r=>r.art==='vorgang').map(r=>r.id))],an2=a?{id:a.id,field:a.feld==='start'?'start':'end'}:null;
          verbinden.push({task:v,link:{instance_id:plan.id,executes:ids,waits_for:w.map(zu).filter(r=>r.sicher&&r.id).map(r=>r.id),anchor:an2},...spanne(ids,an2,plan)});
        }
        continue;
      }
      const gruppe=!refs.length||!aufgaben.length?'ohne':refs.every(r=>r.sicher)?'sicher':refs.some(r=>r.id)?'pruefen':'ohne';
      const anker=refs.find(r=>r.art==='anker'),eigene=refs.filter(r=>r.art==='vorgang');
      const z=spanne(eigene.map(r=>r.id).filter(Boolean),anker?.id?{id:anker.id,field:anker.feld==='start'?'start':'end'}:null,plan);
      karten.push({code:t.id,titel:t.title,bucket:b.id,gruppe,refs,wartet:w.map(zu).filter(r=>r.sicher&&r.id).map(r=>r.id),bedingt:/^\s*bedingt/i.test(s(t.scope)),umfang:t.scope||'',zustaendig:t.owner||'',
        start:z.start,faellig:z.faellig,vergangen:!!(heute&&z.faellig&&z.faellig<heute),punkte:(t.checks||[]).length,karte:t});
    }
    const zahl=g=>karten.filter(k=>k.gruppe===g).length;
    return {karten,schon,verbinden,zahlen:{verbinden:verbinden.length,karten:karten.length,sicher:zahl('sicher'),pruefen:zahl('pruefen'),ohne:zahl('ohne'),vergangen:karten.filter(k=>k.vergangen).length,punkte:karten.reduce((n,k)=>n+k.punkte,0)}};
  }
  // wahl: Map code → {weg:true} | {vorgang:id|''} | {fertig:true}. Liefert Buckets und Karten für die Datenbank.
  // belege: Map Prüfpunkt → {done, text}: was ein Werkzeug des Office schon nachweist (die Machbarkeit für LPH 1 und 2), mit seinem Satz.
  function zeilen({phase,bib,plan,projekt,ergebnis,wahl=new Map(),vorhandeneBuckets=[],psp=null,belege=new Map(),jetzt=new Date().toISOString()}){
    const B=BIBLIOTHEKEN[phase]||{schluessel:s(phase).toLowerCase()+'-bibliothek',quelle:s(phase).toLowerCase()+'-aufgabenbibliothek'};
    const start=vorhandeneBuckets.reduce((m,b)=>Math.max(m,Number(b.sort_order)||0),-10)+10;
    const buckets=[],karten=[];let k=0;
    for(const b of bib.buckets||[]){
      const meine=ergebnis.karten.filter(x=>x.bucket===b.id&&!wahl.get(x.code)?.weg);
      if(!meine.length)continue;
      const name=(b.id+' · '+b.title).slice(0,120),alt=vorhandeneBuckets.find(x=>s(x.name).trim()===name.trim());
      const bk={schluessel:b.id,id:alt?.id||null,neu:!alt,zeile:{project_id:projekt,name,description:b.plannerDescription||b.summary||'',terminplan_ref:b.gate||'',sort_order:start+10*k++}};
      buckets.push(bk);
      meine.forEach((x,i)=>{
        const w=wahl.get(x.code)||{},t=x.karte;
        let refs=x.refs;
        // Eine gewählte Zuordnung ersetzt die unsichere; «ohne Vorgang» lässt die Karte ohne Termin.
        if(w.vorgang!==undefined)refs=w.vorgang?[{art:'vorgang',id:w.vorgang}]:[];
        else if(x.gruppe!=='sicher')refs=refs.filter(r=>r.sicher);
        const ex=[...new Set(refs.filter(r=>r.art==='vorgang'&&r.id).map(r=>r.id))],a=refs.find(r=>r.art==='anker'&&r.id);
        const anker=a?{id:a.id,field:a.feld==='start'?'start':'end'}:null,z=spanne(ex,anker,plan);
        const link=plan&&(ex.length||anker)?{instance_id:plan.id,executes:ex,waits_for:x.wartet,anchor:anker}:null;
        const nr=psp?[...new Set([...ex,...(anker?[anker.id]:[])])].map(id=>psp.get(id)).filter(Boolean).join(', '):'';
        karten.push({bucket:b.id,code:x.code,zeile:{client_key:B.schluessel+':'+projekt+':'+x.code,project_id:projekt,title:s(t.title).slice(0,300),
          notes:t.doneWhen?'Fertig, wenn: '+t.doneWhen:'',start_date:z.start,due_date:z.faellig,priority:'normal',
          work_status:w.fertig?'completed':'not_started',completed_at:w.fertig?jetzt:null,labels:[],attachments:[],links:[],
          checklist:(t.checks||[]).map((text,j)=>{const id=(t.checkCodes||[])[j]||x.code+'-'+String(j+1).padStart(2,'0'),b=belege.get(id);return {id,text,done:!!b?.done,...(b?.text?{beleg:s(b.text).slice(0,400)}:{})}}),
          sort_order:i*10,work_sort_order:i*10,
          metadata:{source:B.quelle,office_planner:{task_code:x.code,template_version:s(bib.version),work_result:t.result||'',applicability:t.scope||'',professional_context:t.basis||'',
            terminplan_psp:nr,...(link?{terminplan:link}:{}),library:{step:t.step||'',produces:t.produces||[],requires:t.requires||[],muster_schedule:t.schedule||null}}}}});
      });
    }
    return {buckets,karten};
  }
  // ---------- LPH 6 und 7: je Vergabeeinheit (23.12.2026) ----------
  /* Die Bibliothek beschreibt eine Vergabe, ein Projekt hat viele. 21 Karten je Einheit wären bei 24 Einheiten ein Board, das niemand liest: Darum je
     Einheit ein Bucket mit einer Karte je Schritt (Leistungsverzeichnis, Kosten und Unterlagen, Angebotsphase, Prüfen und werten, Vorschlag und
     Auftrag); die Prüfpunkte der Bibliothek stehen darin. Und nur für die Einheiten, die dran sind. */
  const GRUND='VE 00',WOCHEN=8,fertigT=t=>t.status==='Abgeschlossen'||iso.test(s(t.actualEnd))||Number(t.progress)>=100;
  const tagePlus=(tag,n)=>{const x=new Date(tag+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
  // Die Vergabeeinheiten eines Vergabeterminplans: ab wann, bis wann, schon im Planner, und ob sie in den nächsten Wochen beginnen.
  function einheiten(plan,{vorhanden=[],heute=''}={}){
    const namen=new Map((plan?.state?.groups||[]).map(g=>[g.id,g.name])),da=new Set(vorhanden.map(t=>/^VE(\d{2})\.S\d$/.exec(s(t?.metadata?.office_planner?.task_code))?.[1]).filter(Boolean).map(n=>'VE '+n)),je=new Map();
    for(const t of plan?.state?.tasks||[]){const k=t.ve?'VE '+t.ve:t.bezug||!t.schritt?'':GRUND;if(!k)continue;if(!je.has(k))je.set(k,[]);je.get(k).push(t)}
    return [...je].map(([id,l])=>{
      const offen=l.filter(t=>!fertigT(t)&&iso.test(s(t.start))),beginn=offen.map(t=>t.start).sort()[0]||'';
      return {id,ve:id.slice(3),titel:id===GRUND?'Grundlagen der Vergabe':namen.get(l[0].group)||'',fach:l.some(t=>t.schritt==='koordination'),beginn,ende:l.map(t=>s(t.end)).sort().at(-1)||'',fertig:!offen.length,da:da.has(id),bald:!!beginn&&(!heute||beginn<=tagePlus(heute,7*WOCHEN)),vorgaenge:l};
    }).sort((a,b)=>(a.beginn||'9').localeCompare(b.beginn||'9')||a.id.localeCompare(b.id));
  }
  // Die Bibliothek für die gewählten Einheiten, in derselben Form wie die der anderen Phasen.
  function jeVergabe(bib,gewaehlt){
    const eindeutig=l=>[...new Set(l.filter(Boolean))],karte=(e,b,l)=>{
      const schritte=new Set(l.flatMap(t=>t.schritte||[])),ids=e.vorgaenge.filter(v=>schritte.has(v.schritt)).map(v=>v.id),lead=l.filter(t=>t.owner==='Projektleitung').length*2>=l.length;
      return {id:'VE'+e.ve+'.'+b.id,title:b.title+' · '+e.titel,checks:l.flatMap(t=>t.checks||[]),checkCodes:l.flatMap(t=>t.checkCodes||[]),result:eindeutig(l.map(t=>t.result)).join('; '),doneWhen:eindeutig(l.map(t=>t.doneWhen)).join(' '),
        owner:lead?'Projektleitung':l.find(t=>t.owner!=='Projektleitung')?.owner||'',scope:e.id===GRUND?'einmal je Projekt':e.id,basis:'HOAI Anlage 10.1: LPH '+eindeutig(l.flatMap(t=>t.hoai||[])).join(', '),step:b.title,schedule:{executes:ids}};
    };
    return {...bib,buckets:gewaehlt.map(e=>{
      const passt=t=>e.fach?!['L6.MEN.1','L6.LVB.1'].includes(t.id):t.id!=='L6.FPL.1',schritte=(bib?.buckets||[]).filter(b=>(b.id==='S1')===(e.id===GRUND));
      // Die Grundlagen sind drei verschiedene Arbeiten und bleiben drei Karten.
      const tasks=e.id===GRUND?schritte.flatMap(b=>(b.tasks||[]).map((t,i)=>({...karte(e,b,[t]),id:'VE00.S'+(i+1),title:t.title}))):schritte.map(b=>karte(e,b,(b.tasks||[]).filter(passt)));
      return {id:e.id,title:e.titel,gate:'',plannerDescription:e.id===GRUND?'Einmal je Projekt, vor dem ersten Leistungsverzeichnis.':'Vom Leistungsverzeichnis bis zum Auftrag.',tasks:tasks.filter(t=>t.checks.length&&t.schedule.executes.length)};
    })};
  }
  /*
   * Rückweg zum Terminplan: Sind alle Karten eines Vorgangs erledigt, lässt er sich abschließen. Vorschlag, nie von selbst.
   * tasks: Karten des Projekts; plan: {id,state}. → [{id,name,karten,ist}] mit ist = Tag der letzten erledigten Karte.
   */
  function abschliessbar(tasks,plan){
    const je=new Map();
    for(const t of tasks||[]){
      const l=t?.metadata?.office_planner?.terminplan;if(!l||l.instance_id!==plan?.id)continue;
      for(const id of l.executes||[]){if(!je.has(id))je.set(id,[]);je.get(id).push(t)}
    }
    const out=[];
    for(const v of plan?.state?.tasks||[]){
      const k=je.get(v.id);
      if(!k||v.status==='Abgeschlossen'||iso.test(s(v.actualEnd))||!k.every(t=>t.completed_at))continue;
      out.push({id:v.id,name:v.name,karten:k.length,ist:k.map(t=>s(t.completed_at).slice(0,10)).sort().at(-1)});
    }
    return out;
  }
  function mitAbschluss(state,liste){
    const m=new Map(liste.map(x=>[x.id,x]));
    return {...state,tasks:(state.tasks||[]).map(t=>m.has(t.id)?{...t,status:'Abgeschlossen',progress:100,actualEnd:m.get(t.id).ist}:t)};
  }
  return {BIBLIOTHEKEN,einheiten,jeVergabe,woerter,aehnlich,zuordnen,spanne,pruefen,zeilen,abschliessbar,mitAbschluss};
});
