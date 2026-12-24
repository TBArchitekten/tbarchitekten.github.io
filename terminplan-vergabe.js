/*
 * TBA Office · Vergabeterminplan im Terminplan (19.12.2026, Claude; Gari: «Empieza a construir todo lo que propones para
 * el LPH6 y LPH7. Como Tools»). Eine Leiste über dem Gantt, nur bei einem Vergabeterminplan (project.planArt
 * «vergabeterminplan» oder Phase LPH6):
 *  - Baubeginn laut Bauzeitenplan und Zahl der Vergabeeinheiten;
 *  - «Vergabeübersicht»: je Vergabeeinheit Versand, Angebotsabgabe, Vergabevorschlag, Auftrag und Bedarf laut
 *    Bauzeitenplan, Angebots- und Bindefrist in Kalendertagen, Puffer in Arbeitstagen (vergabe.js, uebersicht);
 *  - Hinweise (vergabe.js, pruefen): Angebotsfrist, Bindefrist, Bedarf, Feiertage, LV-Spitzen, Überfälliges; je Zeile
 *    «Zeigen» (öffnet die Vergabeeinheit im Gantt).
 * Nur lesend: geändert wird im Gantt. Im Muster ohne «überfällig» (die Termine sind die der Muster-Villa).
 * Im Projekt (20.12.2026, Lücke 3): der Plan entsteht als Entwurf aus dem Bauzeitenplan des Projekts; «Freigeben» nimmt
 * seine Meilensteine in die Fristen des Teams auf (wie beim Bauzeitenplan). Die Leiste nennt, aus welchem Stand des
 * Bauzeitenplans er gerechnet ist, und meldet, wenn der Bauzeitenplan seitdem geändert wurde.
 * Seit 23.12.2026 sagt sie dann, welche Vergaben es betrifft, und zieht den Plan auf Wunsch nach (vergabe.js, nachziehen).
 */
(function(root){
  'use strict';
  const V=root.TBA_VERGABE;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
  const de=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s||''))?s.slice(8,10)+'.'+s.slice(5,7)+'.'+s.slice(0,4):'—';
  const kurz=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s||''))?s.slice(8,10)+'.'+s.slice(5,7)+'.'+s.slice(2,4):'—';
  let bridge=null,host=null,offen='',bzStand=null,bzGeprueft='',geprueftUm=0,gerechnet={key:'',wert:null},dlg=null;
  const zahl=(n,ein,mehr)=>n+' '+(n===1?ein:mehr);
  const istVergabe=d=>!!V&&V.istVergabe(d);
  function mount(b){
    bridge=b;host=document.getElementById('vgLeiste');
    if(host)host.addEventListener('click',klick);
  }
  function tabelle(zeilen){
    const zahl=(n,e)=>n===null||n===undefined?'—':esc(String(n))+' '+e;
    const kopf=['VE','Vergabeeinheit','Versand','Angebotsabgabe','Angebotsfrist','Vorschlag','Auftrag','Bindefrist','Bedarf','Puffer',''];
    const zeile=z=>{
      const knapp=z.pufferAT!==null&&z.pufferAT<0;
      const ziel=(z.auftrag&&z.versand)?'ve'+z.ve+'_vs':'';
      return '<tr'+(knapp?' class="bz-att"':'')+'><td>'+esc(z.ve)+'</td><td>'+esc(z.titel)+'</td><td>'+kurz(z.versand)+'</td><td>'+kurz(z.angebotsabgabe)+'</td>'+
        '<td class="vg-zahl">'+zahl(z.angebotsfristKT,'KT')+'</td><td>'+kurz(z.vorschlag)+'</td><td>'+kurz(z.auftrag)+'</td>'+
        '<td class="vg-zahl">'+zahl(z.bindefristKT,'KT')+'</td><td>'+kurz(z.bedarf)+'</td><td class="vg-zahl">'+zahl(z.pufferAT,'AT')+'</td>'+
        '<td>'+(ziel?'<button type="button" class="btn btn-quiet" data-vg="zeigen" data-id="'+esc(ziel)+'">Zeigen</button>':'')+'</td></tr>';
    };
    return '<div class="vg-scroll"><table class="vg-tabelle"><caption>Vergabeübersicht: Termine je Vergabeeinheit. Angebotsfrist von Versand bis Angebotsabgabe, '+
      'Bindefrist von Angebotsabgabe bis Auftrag (Kalendertage); Puffer vom Auftrag bis zum Bedarf laut Bauzeitenplan (Arbeitstage).</caption>'+
      '<thead><tr>'+kopf.map(k=>'<th scope="col">'+esc(k)+'</th>').join('')+'</tr></thead><tbody>'+zeilen.map(zeile).join('')+'</tbody></table></div>';
  }
  function refresh(){
    if(!host||!bridge)return;
    const d=bridge.read();
    if(!istVergabe(d)){host.hidden=true;host.innerHTML='';return}
    host.hidden=false;
    let liste=[],zeilen=[];
    try{liste=V.pruefen(d,{heute:bridge.istMuster?.()?'':bridge.heute()})}catch{}
    try{zeilen=V.uebersicht(d)}catch{}
    const warn=liste.filter(h=>h.schwere==='warnung').length,p=d.project||{},darf=!!bridge.canEdit?.()&&!bridge.istMuster?.();
    const teile=['<strong class="bz-titel">Vergabeterminplan</strong>'];
    if(p.entwurf)teile.push('<span class="bz-chip bz-entwurf">Entwurf</span><span class="bz-text">Noch nicht in den Fristen des Teams.</span>'+
      (darf?'<button type="button" class="btn" data-vg="freigeben">Freigeben</button>':''));
    else if(p.freigegeben?.am)teile.push('<span class="bz-text">Freigegeben am '+esc(de(p.freigegeben.am))+'</span>');
    const quelle=p.ausBauzeitenplan;
    if(quelle?.id){
      // Beim Öffnen und, solange die Seite offen ist, höchstens jede Minute.
      if(bzGeprueft!==quelle.id||Date.now()-geprueftUm>6e4){bzGeprueft=quelle.id;geprueftUm=Date.now();void pruefeBauzeitenplan(quelle.id)}
      const geaendert=!!(bzStand&&bzStand.id===quelle.id&&bzStand.zeit&&quelle.zeit&&Date.parse(bzStand.zeit)>Date.parse(quelle.zeit));
      // Eine Änderung zählt erst, wenn sie die Vergaben betrifft: ein neuer Text im Bauzeitenplan tut es nicht.
      const folge=geaendert?nachzug(d):null,n=folge?.zeilen.length||0,trifft=!!folge&&(n>0||folge.baubeginn.alt!==folge.baubeginn.neu);
      teile.push('<span class="bz-text'+(trifft||bzStand?.fehlt||geaendert&&!folge&&bzStand.state?' bz-att':'')+'">Aus dem Bauzeitenplan'+(quelle.stand?' vom '+esc(de(quelle.stand)):'')+
        (bzStand?.fehlt?' · der Bauzeitenplan ist nicht mehr da':geaendert?' · seitdem geändert ('+esc(de(bzStand.stand))+')'+(trifft?n?': betrifft '+zahl(n,'Vergabe','Vergaben'):': Baubeginn':folge?', ohne Folgen für die Vergaben':bzStand.state?': Bedarf und Aufträge prüfen':''):'')+'</span>'+
        (trifft?'<button type="button" class="btn" data-vg="nachziehen">Ansehen …</button>':''));
    }
    if(p.baubeginn)teile.push('<span class="bz-text">Baubeginn laut Bauzeitenplan '+esc(de(p.baubeginn))+'</span>');
    teile.push('<span class="bz-text">'+zeilen.length+(zeilen.length===1?' Vergabeeinheit':' Vergabeeinheiten')+'</span>');
    teile.push('<button type="button" class="btn" data-vg="uebersicht" aria-expanded="'+(offen==='uebersicht')+'">Vergabeübersicht</button>');
    teile.push('<button type="button" class="btn bz-hinweise'+(warn?' bz-att':'')+'" data-vg="hinweise" aria-expanded="'+(offen==='hinweise')+'">'+
      (liste.length?'Vergabe: '+liste.length+(liste.length===1?' Hinweis':' Hinweise'):'Vergabe ohne Hinweise')+'</button>');
    host.innerHTML='<div class="bz-zeile">'+teile.join('')+'</div>'+
      (offen==='uebersicht'&&zeilen.length?tabelle(zeilen):'')+
      (offen==='hinweise'&&liste.length?'<ul class="bz-liste">'+liste.map(h=>'<li class="'+(h.schwere==='warnung'?'bz-att':'')+'"><span>'+esc(h.text)+'</span>'+
        (h.taskId?'<button type="button" class="btn btn-quiet" data-vg="zeigen" data-id="'+esc(h.taskId)+'">Zeigen</button>':'')+'</li>').join('')+'</ul>':'');
  }
  async function klick(ev){
    const b=ev.target.closest('[data-vg]');if(!b)return;
    const act=b.dataset.vg;
    if(act==='uebersicht'||act==='hinweise'){offen=offen===act?'':act;refresh();return}
    if(act==='zeigen'){bridge.focus(b.dataset.id);return}
    if(act==='nachziehen'){zeigeNachzug();return}
    if(act==='freigeben'&&bridge.canEdit?.()&&!bridge.istMuster?.()&&typeof bridge.write==='function'){
      if(!await root.TBA_FENSTER.ja('Den Vergabeterminplan freigeben?',{text:'Danach stehen seine Meilensteine in den Fristen des Teams: Entscheidungen der Bauherrschaft, Versand, Vergabevorschlag und Auftrag.',knopf:'Freigeben'}))return;
      const d=JSON.parse(JSON.stringify(bridge.read())),heute=bridge.heute();
      d.project.entwurf=false;d.project.freigegeben={am:heute};d.project.standLabel='Freigegeben';d.project.standDate=heute;
      bridge.write(d);bridge.toast?.('Vergabeterminplan freigegeben.');
    }
  }
  // ---------- Nachziehen ----------
  // Gerechnet wird nur neu, wenn sich hier oder im Bauzeitenplan etwas geändert hat, das zählt.
  function nachzug(d){
    if(!bzStand?.state)return null;
    const key=bzStand.zeit+'|'+bridge.heute()+'|'+(d.tasks||[]).filter(t=>t.ve||t.bezug).map(t=>[t.id,t.start,t.end,t.status,t.progress,t.actualStart,t.deadline].join()).join(';');
    if(gerechnet.key!==key){let wert=null;try{wert=V.nachziehen(d,{bauzeitenplan:{id:bzStand.id,updated_at:bzStand.zeit,state:bzStand.state},heute:bridge.heute()})}catch{}gerechnet={key,wert}}
    return gerechnet.wert;
  }
  const wechsel=x=>!x?.neu&&!x?.alt?'—':x.alt===x.neu?esc(kurz(x.neu)):esc(kurz(x.alt))+' → <strong>'+esc(x.neu?kurz(x.neu):'—')+'</strong>';
  function hinweis(z){
    const spaet=z.pufferAT!==null&&z.pufferAT<0?'Auftrag '+zahl(-z.pufferAT,'Arbeitstag','Arbeitstage')+' nach dem Bedarf':'';
    if(z.grund==='entfallen')return ['Im Bauzeitenplan nicht mehr enthalten: prüfen, ob die Vergabe entfällt',true];
    if(z.grund==='vergeben')return ['Auftrag erteilt, bleibt',false];
    if(z.grund==='beimBieter')return ['LV ist bei den Bietern, die Termine bleiben'+(spaet?'; '+spaet:''),!!spaet];
    return [[z.bewegt?zahl(Math.abs(z.at),'Arbeitstag','Arbeitstage')+(z.at>0?' später':' früher'):'Termine bleiben',spaet?'reicht nicht: '+spaet:'noch '+zahl(z.pufferAT,'Arbeitstag','Arbeitstage')+' Puffer'].join(' · '),!!spaet];
  }
  function zeigeNachzug(){
    const d=bridge.read(),n=nachzug(d);if(!n)return;const darf=!!bridge.canEdit?.()&&!bridge.istMuster?.(),frei=!d.project?.entwurf&&!!d.project?.freigegeben,m=n.zeilen.some(z=>z.entscheidung.neu);
    if(!dlg){dlg=document.createElement('dialog');dlg.className='fs-dialog vg-nachzug';document.body.append(dlg)}
    dlg.innerHTML='<form method="dialog"><h2>Der Bauzeitenplan hat sich geändert</h2><p>Was noch nicht begonnen hat, rückt zusammen mit, damit der Auftrag wieder mit seinem Puffer vor dem Bedarf liegt. Was bei den Bietern oder vergeben ist, bleibt.</p>'+
      (n.baubeginn.alt!==n.baubeginn.neu?'<p>Baubeginn '+wechsel(n.baubeginn)+'</p>':'')+
      (n.zeilen.length?'<div class="vg-scroll"><table class="vg-tabelle"><thead><tr>'+['VE','Vergabeeinheit','Bedarf',...(m?['Entscheidung']:[]),'Versand','Auftrag'].map(k=>'<th scope="col">'+k+'</th>').join('')+'</tr></thead><tbody>'+
        n.zeilen.map(z=>{const [t,att]=hinweis(z);return '<tr><td>'+esc(z.ve)+'</td><td>'+esc(z.titel)+'<br><span class="'+(att?'bz-att':'vg-leise')+'">'+esc(t)+'</span></td><td>'+wechsel(z.bedarf)+'</td>'+(m?'<td>'+wechsel(z.entscheidung)+'</td>':'')+'<td>'+wechsel(z.versand)+'</td><td>'+wechsel(z.auftrag)+'</td></tr>'}).join('')+'</tbody></table></div>':'')+
      (n.beziehungen.length?'<p class="bz-att">Danach stimmt nicht mehr: '+n.beziehungen.slice(0,3).map(x=>'«'+esc(x.nach)+'» nach «'+esc(x.von)+'»').join(', ')+(n.beziehungen.length>3?' und '+(n.beziehungen.length-3)+' weitere':'')+'. Bitte danach im Plan ansehen.</p>':'')+
      '<p class="fs-hinweis">'+(!darf?'Übernehmen kann es, wer den Plan bearbeiten darf.':frei?'Der Plan ist freigegeben: Die Fristen des Teams folgen sofort. Der bisherige Stand bleibt als Basisplan zum Vergleich.':'')+'</p>'+
      '<div class="fs-knoepfe"><button type="button" class="btn btn-quiet" data-zu>'+(darf?'Abbrechen':'Schließen')+'</button>'+(darf?'<button type="submit" class="btn btn-primary">Übernehmen</button>':'')+'</div></form>';
    dlg.querySelector('[data-zu]').onclick=()=>dlg.close();
    dlg.querySelector('form').onsubmit=()=>{
      // Hat inzwischen jemand am Plan gearbeitet, gilt, was jetzt da steht: noch einmal rechnen.
      const jetzt=bridge.read(),x=nachzug(jetzt);if(!darf||!x)return;const s=JSON.parse(JSON.stringify(x.state)),heute=bridge.heute();
      if(frei)try{const b=root.TBATerminplanPlanning?.captureBaseline(jetzt,'Vor dem Nachziehen am '+de(heute),new Date().toISOString());if(b){s.project.baselines=b.state.project.baselines;s.project.activeBaselineId=b.state.project.activeBaselineId}}catch{}
      s.project.nachgezogen=[...(s.project.nachgezogen||[]),{am:heute,stand:s.project.ausBauzeitenplan?.stand||'',einheiten:x.zeilen.filter(z=>z.bewegt).length}].slice(-20);
      bridge.write(s);bridge.toast?.('Vergabeterminplan nachgezogen'+(x.zeilen.length?': '+zahl(x.zeilen.filter(z=>z.bewegt).length,'Vergabe verschoben','Vergaben verschoben'):'')+'.');
    };
    dlg.showModal();
  }
  // Wann der Bauzeitenplan, aus dem der Plan gerechnet ist, zuletzt geändert wurde (nur lesen, mit der Sitzung der Person).
  async function pruefeBauzeitenplan(id){
    if(!bridge?.sb)return;
    try{
      const {data,error}=await bridge.sb.from('office_terminplan_instances').select('id,updated_at,is_archived').eq('id',id).maybeSingle();
      if(error)return;
      bzStand=!data||data.is_archived?{id,fehlt:true}:{id,stand:String(data.updated_at||'').slice(0,10),zeit:String(data.updated_at||'')};
      refresh();
      // Der ganze Plan kommt nur, wenn er jünger ist als der, aus dem gerechnet wurde.
      const quelle=bridge.read()?.project?.ausBauzeitenplan;if(bzStand.fehlt||!(Date.parse(bzStand.zeit)>Date.parse(quelle?.zeit||'')))return;
      const r=await bridge.sb.from('office_terminplan_instances').select('id,updated_at,state').eq('id',id).maybeSingle();
      if(r.error||!Array.isArray(r.data?.state?.tasks))return;
      bzStand={id,stand:String(r.data.updated_at||'').slice(0,10),zeit:String(r.data.updated_at||''),state:r.data.state};refresh();
    }catch{}
  }
  root.TBATerminplanVergabe=Object.freeze({mount,refresh,istVergabe});
})(typeof globalThis!=='undefined'?globalThis:window);
