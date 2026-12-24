/*
 * TBA Office · Bauzeitenplan im Terminplan (08.12.2026, Claude; Gari: «Integra el Bauzeitplan tal como lo propones»).
 * Eine Leiste über dem Gantt, nur bei einem Bauzeitenplan (project.planArt «bauzeitenplan» oder Phase LPH8):
 *  - Entwurf: «Freigeben» (erst dann stehen die Meilensteine in den Fristen des Teams und in Pages);
 *  - Baubeginn nach einem Meilenstein eines anderen Plans (project.anker): hat er sich verschoben,
 *    «Bauzeitenplan verschieben» schiebt den ganzen Plan um dieselben Arbeitstage;
 *  - Hinweise zum Bauablauf (bauzeit.js: Witterung, Pflanzzeit, Trocknung, Gebäude dicht, Vorlauf, Entscheidungen),
 *    je Hinweis «Zeigen»;
 *  - Bauherren-Ansicht (bauablauf.html: Gesamtablauf, Bauablauf nach Monaten, Entscheidungen, Terminentwicklung, Mittelabfluss);
 *  - Abgleich mit der Kostenberechnung (09.12.2026): neue oder entfallene Gewerke und eine andere BGF seit dem Anlegen
 *    erscheinen unter den Hinweisen; der Plan selbst ändert sich nicht.
 * Geschrieben wird nur über die Brücke des Editors (write → neu zeichnen → speichern mit Revision).
 */
(function(root){
  'use strict';
  const B=root.TBA_BAUZEIT,G=root.TBA_GEWERKE,E=root.TBATerminplanEngine,R=root.TBA_KOSTEN_RECHNEN;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
  const de=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s||''))?s.slice(8,10)+'.'+s.slice(5,7)+'.'+s.slice(0,4):'—';
  let bridge=null,host=null,offen=false,katalog=G?G.index(null):null,katalogGeladen=false,anker=null,ankerGeprueft='';
  // Kostenberechnung, aus der der Plan entstand: einmal geladen, abgeglichen bei jedem Zeichnen (kbHinweise).
  let kb={id:'',state:null,geladen:false},kbMerkmale=null,kbMerkmaleFuer=null;
  const istBauzeit=d=>d?.project?.planArt==='bauzeitenplan'||d?.project?.phase==='LPH8';
  function mount(b){
    bridge=b;host=document.getElementById('bzLeiste');
    if(!host)return;
    host.addEventListener('click',klick);
  }
  async function ladeKatalog(){
    if(!G||!bridge?.sb)return;
    try{
      const {data}=await bridge.sb.from('office_gewerke').select('code,name,stlb,block,reihenfolge,vorlauf_wochen,witterung,aliase,aktiv').order('reihenfolge');
      if(data?.length){katalog=G.index(data);kbMerkmale=null;refresh()}
    }catch{}
  }
  async function ladeKb(id){
    if(!id||kb.id===id||!bridge?.sb)return;
    kb={id,state:null,geladen:false};kbMerkmale=null;
    try{
      const {data}=await bridge.sb.from('office_kosten_instances').select('id,state,is_archived').eq('id',id).maybeSingle();
      if(kb.id!==id)return;
      kb={id,state:data&&!data.is_archived?data.state:null,geladen:true};
    }catch{kb={id,state:null,geladen:true}}
    refresh();
  }
  function kbHinweise(d){
    const aus=d?.project?.ausKostenberechnung;
    if(!aus?.id||!B?.kbAbgleich||!R||!G)return [];
    if(kb.id!==aus.id){void ladeKb(aus.id);return []}
    if(!kb.state)return [];
    try{
      if(!kbMerkmale||kbMerkmaleFuer!==kb.state){kbMerkmale=B.merkmale(kb.state,{R,G,katalog});kbMerkmaleFuer=kb.state}
      return B.kbAbgleich(d,kbMerkmale,{katalog});
    }catch{return []}
  }
  // Arbeitstage von a nach b im Kalender dieses Plans (negativ, wenn b vor a liegt).
  function arbeitstage(a,b,cal){
    if(a===b)return 0;
    const vor=b>a,d=new Date(a+'T00:00:00Z');let n=0;
    while(d.toISOString().slice(0,10)!==b){d.setUTCDate(d.getUTCDate()+(vor?1:-1));if(E.workday(d.toISOString().slice(0,10),cal))n++;if(Math.abs(n)>2000)break}
    return vor?n:-n;
  }
  async function pruefeAnker(){
    const d=bridge.read(),a=d?.project?.anker;
    const schluessel=a?.planId+':'+a?.taskId+':'+a?.lagAT;
    if(!a?.planId||ankerGeprueft===schluessel)return;
    ankerGeprueft=schluessel;
    try{
      const {data,error}=await bridge.sb.from('office_terminplan_instances').select('id,phase,is_archived,state').eq('id',a.planId).maybeSingle();
      if(error||!data){anker={fehlt:true,label:a.label};refresh();return}
      const m=(data.state?.tasks||[]).find(t=>t.id===a.taskId);
      if(!m?.start){anker={fehlt:true,label:a.label};refresh();return}
      const cal=E.calendarOf(bridge.read());
      let soll=E.shiftWorkdays(m.start,Number(a.lagAT)||0,cal);
      while(!E.workday(soll,cal))soll=E.shiftWorkdays(soll,1,cal);
      const ist=(bridge.read().tasks||[]).find(t=>t.id==='m101')?.start||bridge.read().project?.baubeginn||'';
      anker={label:String(data.phase||'').replace('LPH','LPH ')+' · '+(m.name||a.taskId),datum:m.start,lagAT:Number(a.lagAT)||0,soll,ist};
    }catch{anker=null}
    refresh();
  }
  function hinweise(d){
    let liste=[];
    try{liste=B?B.pruefen(d,{heute:bridge.heute(),katalog}):[]}catch{}
    return [...kbHinweise(d),...liste];
  }
  function refresh(){
    if(!host||!bridge)return;
    const d=bridge.read();
    if(!istBauzeit(d)){host.hidden=true;host.innerHTML='';return}
    host.hidden=false;
    if(!katalogGeladen){katalogGeladen=true;void ladeKatalog()}
    void pruefeAnker();
    const p=d.project||{},darf=bridge.canEdit(),liste=hinweise(d),warn=liste.filter(h=>h.schwere==='warnung').length;
    const teile=[];
    teile.push('<strong class="bz-titel">Bauzeitenplan</strong>');
    if(p.entwurf)teile.push('<span class="bz-chip bz-entwurf">Entwurf</span><span class="bz-text">Noch nicht in den Fristen des Teams und nicht in Pages.</span>'+
      (darf?'<button type="button" class="btn" data-bz="freigeben">Freigeben</button>':''));
    else if(p.freigegeben?.am)teile.push('<span class="bz-text">Freigegeben am '+esc(de(p.freigegeben.am))+'</span>');
    const kbGeaendert=liste.some(h=>h.art==='kostenberechnung');
    if(p.ausKostenberechnung?.id)teile.push('<span class="bz-text'+(kbGeaendert?' bz-att':'')+'" title="Gewerke: '+esc((p.ausKostenberechnung.gewerke||[]).join(', '))+'">Aus der Kostenberechnung'+
      (p.ausKostenberechnung.stand?' vom '+esc(de(p.ausKostenberechnung.stand)):'')+(p.ausKostenberechnung.faktor&&p.ausKostenberechnung.faktor!==1?' · Ausführung ×'+esc(String(p.ausKostenberechnung.faktor).replace('.',',')):'')+
      (kbGeaendert?' · seitdem geändert, siehe Hinweise':'')+'</span>');
    if(anker?.fehlt)teile.push('<span class="bz-text bz-att">Der Meilenstein für den Baubeginn ('+esc(anker.label||'')+') ist nicht mehr da.</span>');
    else if(anker)teile.push('<span class="bz-text'+(anker.soll!==anker.ist?' bz-att':'')+'" title="Baubeginn = '+esc(anker.label)+' + '+anker.lagAT+' AT">Baubeginn nach «'+esc(anker.label)+'» ('+esc(de(anker.datum))+') + '+anker.lagAT+' AT'+
      (anker.soll!==anker.ist?': jetzt '+esc(de(anker.soll))+', im Plan '+esc(de(anker.ist))+'</span>'+(darf?'<button type="button" class="btn" data-bz="anker">Bauzeitenplan verschieben</button>':''):'</span>'));
    teile.push('<button type="button" class="btn bz-hinweise'+(warn?' bz-att':'')+'" data-bz="hinweise" aria-expanded="'+offen+'">'+
      (liste.length?'Bauablauf: '+liste.length+(liste.length===1?' Hinweis':' Hinweise'):'Bauablauf ohne Hinweise')+'</button>');
    const id=bridge.planId();
    if(id)teile.push('<a class="btn" href="./bauablauf.html?id='+encodeURIComponent(id)+'" target="_blank" rel="noopener">Bauherren-Ansicht</a>');
    host.innerHTML='<div class="bz-zeile">'+teile.join('')+'</div>'+
      (offen&&liste.length?'<ul class="bz-liste">'+liste.map(h=>'<li class="'+(h.schwere==='warnung'?'bz-att':'')+'"><span>'+esc(h.text)+'</span>'+
        (h.taskId?'<button type="button" class="btn btn-quiet" data-bz="zeigen" data-id="'+esc(h.taskId)+'">Zeigen</button>':'')+'</li>').join('')+'</ul>':'');
  }
  async function klick(ev){
    const b=ev.target.closest('[data-bz]');if(!b)return;
    const act=b.dataset.bz;
    if(act==='hinweise'){offen=!offen;refresh();return}
    if(act==='zeigen'){bridge.focus(b.dataset.id);return}
    if(!bridge.canEdit())return;
    const lies=()=>JSON.parse(JSON.stringify(bridge.read()));
    if(act==='freigeben'){
      if(!await root.TBA_FENSTER.ja('Den Bauzeitenplan freigeben?',{text:'Danach stehen seine Meilensteine in den Fristen des Teams, und sie lassen sich in Pages veröffentlichen.',knopf:'Freigeben'}))return;
      const d=lies();d.project.entwurf=false;d.project.freigegeben={am:bridge.heute()};d.project.standLabel='Freigegeben';d.project.standDate=bridge.heute();
      bridge.write(d);bridge.toast('Bauzeitenplan freigegeben.');return;
    }
    if(act==='anker'&&anker?.soll&&anker?.ist){
      const n=arbeitstage(anker.ist,anker.soll,E.calendarOf(lies()));
      if(!n)return;
      if(!await root.TBA_FENSTER.ja('Den ganzen Bauzeitenplan um '+Math.abs(n)+(Math.abs(n)===1?' Arbeitstag ':' Arbeitstage ')+(n>0?'später':'früher')+' legen?',{text:'Baubeginn ist dann der '+de(anker.soll)+'.',knopf:'Verschieben'}))return;
      const d=lies(),cal=E.calendarOf(d);
      for(const t of d.tasks||[]){t.start=E.shiftWorkdays(t.start,n,cal);t.end=E.shiftWorkdays(t.end,n,cal)}
      const daten=(d.tasks||[]).flatMap(t=>[t.start,t.end]).sort();
      d.project.start=daten[0]||d.project.start;d.project.end=daten.at(-1)||d.project.end;d.project.baubeginn=anker.soll;
      anker={...anker,ist:anker.soll};
      bridge.write(d);bridge.toast('Bauzeitenplan verschoben: Baubeginn '+de(anker.soll)+'.');
    }
  }
  root.TBATerminplanBauzeit=Object.freeze({mount,refresh,istBauzeit});
})(typeof globalThis!=='undefined'?globalThis:window);
