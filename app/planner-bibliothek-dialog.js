/*
 * TBA Office · Planner: der Dialog «Karten aus der Bibliothek» (22.12.2026, Claude). Eine Phase wählen, das Ergebnis ansehen,
 * einmal klicken: Buckets, Karten, Prüfpunkte und die Verbindung mit dem Terminplan entstehen zusammen. Was nicht eindeutig
 * ist, steht oben und lässt sich hier entscheiden. Gerechnet wird in planner-bibliothek.js; geschrieben nur nach dem Klick.
 */
(()=>{
'use strict';
const B=()=>window.TBAPlannerBibliothek,S=()=>window.TBAPlannerTerminplanSync,sb=()=>window.MINDS_SUPABASE;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const d=v=>v?v.slice(8,10)+'.'+v.slice(5,7)+'.'+v.slice(0,4):'';
const spanne=(a,b)=>!b?'ohne Termin':(a&&a!==b?d(a)+' – ':'')+d(b);
const heute=()=>{const x=new Date();return [x.getFullYear(),String(x.getMonth()+1).padStart(2,'0'),String(x.getDate()).padStart(2,'0')].join('-')};
const n=(k,ein,mehr)=>k+' '+(k===1?ein:mehr);
// Die Daten liegen neben diesem Skript: auch eine Seite außerhalb von app/ (Projektbeginn) lädt sie von dort.
const BASIS=document.currentScript?.src||location.href;
let st=null;
function modal(titel,html){window.ISABELLA_APP?.openModal?.(titel,html)}
function zu(){window.ISABELLA_APP?.closeModal?.()}

async function daten(projekt){
  const [plaene,muster,karten,buckets,pr]=await Promise.all([
    sb().from('office_terminplan_instances').select('id,phase,state,updated_at').eq('project_id',projekt.id).eq('is_archived',false).order('updated_at',{ascending:false}).limit(50),
    sb().from('office_terminplan_templates').select('phase,version,state,updated_at').eq('is_active',true).order('updated_at',{ascending:false}).limit(50),
    sb().from('isabella_tasks').select('id,client_key,title,completed_at,archived_at,metadata,updated_at').eq('project_id',projekt.id).limit(2000),
    sb().from('minds_work_buckets').select('id,name,sort_order,archived').eq('project_id',projekt.id),
    sb().from('office_projects').select('projektleiter_id').eq('id',projekt.id).maybeSingle()
  ]);
  for(const r of [plaene,muster,karten,buckets])if(r.error)throw r.error;
  const lid=pr.data?.projektleiter_id||null;
  const {data:team}=lid?await sb().from('office_project_members').select('user_id').eq('project_id',projekt.id).eq('user_id',lid).maybeSingle():{data:null};
  const {data:person}=team?await sb().from('isabella_people').select('id,name').eq('id',lid).maybeSingle():{data:null};
  return {plaene:(plaene.data||[]).filter(p=>p.state?.project?.entwurf!==true&&Array.isArray(p.state?.tasks)),muster:muster.data||[],karten:karten.data||[],
    buckets:buckets.data||[],leitung:person||null,entwuerfe:new Set((plaene.data||[]).filter(p=>p.state?.project?.entwurf===true).map(p=>p.phase))};
}
async function bibliothek(phase){
  const r=await fetch(new URL(B().BIBLIOTHEKEN[phase].daten,BASIS),{cache:'no-store'});
  if(!r.ok)throw Error('Die Aufgabenbibliothek konnte nicht geladen werden.');
  const b=await r.json();
  if(!Array.isArray(b?.buckets)||!b.buckets.length)throw Error('Die Aufgabenbibliothek ist fehlerhaft.');
  return b;
}
// Welche Phase zuerst: die des jüngsten Terminplans, dessen Karten noch fehlen; sonst die erste ohne Karten.
function vorschlag(x){
  const P=Object.keys(B().BIBLIOTHEKEN),hat=p=>x.karten.some(t=>!t.archived_at&&String(t.client_key).startsWith(B().BIBLIOTHEKEN[p].schluessel+':'));
  return x.plaene.map(p=>p.phase).find(p=>P.includes(p)&&!hat(p))||P.find(p=>!hat(p))||P[0];
}
async function oeffnen({projekt,status=()=>{},fertig=async()=>{},phase=null}){
  if(!B()||!S()){status('Die Aufgabenbibliothek ist nicht geladen. Bitte die Seite neu laden.');return}
  status('Lese Terminplan und Bibliothek …');
  try{
    const x=await daten(projekt);
    st={projekt,fertig,status,x,phase:phase||vorschlag(x),wahl:new Map(),plan:null,bib:null,erg:null,leitung:false};
    status('');
    modal('Karten aus der Bibliothek','<div class="form pb" id="pbDialog"><p class="small">Die Prüfpunkte des Büros als Karten im Planner, mit ihren Terminen aus dem Terminplan des Projekts. Nichts entsteht vor dem Klick unten.</p>'+
      '<div class="pb-phasen" role="group" aria-label="Leistungsphase">'+Object.entries(B().BIBLIOTHEKEN).map(([k,b])=>'<button type="button" data-pb-phase="'+k+'" aria-pressed="false">'+esc(b.titel)+'</button>').join('')+'</div>'+
      '<div id="pbErgebnis" aria-live="polite"></div>'+
      '<div class="confirm-actions"><button type="button" class="secondary" id="pbAbbrechen">Abbrechen</button><button type="button" class="primary" id="pbAnlegen" disabled>Karten anlegen</button></div></div>');
    $('#pbAbbrechen').onclick=zu;$('#pbAnlegen').onclick=()=>void anlegen();
    $$('[data-pb-phase]').forEach(b=>b.onclick=()=>void waehle(b.dataset.pbPhase));
    $('#pbDialog').addEventListener('change',aendern);$('#pbDialog').addEventListener('click',e=>{
      const a=e.target.closest('[data-pb-alle]');if(!a)return;
      const an=!$$('[data-pb-fertig]').every(c=>c.checked);$$('[data-pb-fertig]').forEach(c=>{if(c.checked!==an){c.checked=an;c.dispatchEvent(new Event('change',{bubbles:true}))}});
    });
    await waehle(st.phase);
  }catch(e){status('Die Karten konnten nicht vorbereitet werden: '+(e?.message||e))}
}
async function waehle(phase){
  st.phase=phase;st.wahl=new Map();
  $$('[data-pb-phase]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pbPhase===phase)));
  $('#pbErgebnis').innerHTML='<p class="small">Lese …</p>';$('#pbAnlegen').disabled=true;
  try{
    const roh=await bibliothek(phase);if(st.phase!==phase)return;
    const plaene=st.x.plaene.filter(p=>p.phase===phase);
    st.plan=plaene.find(p=>p.id===st.plan?.id)||plaene[0]||null;st.roh=roh;st.ve=null;
    rechne();zeige();
  }catch(e){$('#pbErgebnis').innerHTML='<p class="small">'+esc(e?.message||e)+'</p>'}
}
function rechne(){
  const je=B().BIBLIOTHEKEN[st.phase].jeVergabe;
  if(je&&!st.ve){
    // Vorgewählt ist, was in den nächsten acht Wochen beginnt oder läuft; ist nichts so nah, die nächste Vergabe.
    const alle=B().einheiten(st.plan,{vorhanden:st.x.karten,heute:heute()}).filter(e=>!e.fertig),frei=alle.filter(e=>!e.da),bald=frei.filter(e=>e.bald);
    st.ve={alle,wahl:new Set((bald.length?bald:frei.slice(0,1)).map(e=>e.id))};
  }
  st.bib=je?B().jeVergabe(st.roh,st.ve.alle.filter(e=>st.ve.wahl.has(e.id))):st.roh;
  const muster=je?st.plan?.state||null:st.x.muster.find(m=>m.phase===st.phase)?.state||null;
  st.erg=B().pruefen({bib:st.bib,muster,plan:st.plan,vorhanden:st.x.karten,heute:heute()});
  // Bedingte Karten («Bedingt: …») sind abgewählt, bis jemand sagt, dass sie zutreffen.
  for(const k of st.erg.karten)if(k.bedingt)st.wahl.set(k.code,{weg:true});
}
function gewaehlt(){return st.erg.karten.filter(k=>!st.wahl.get(k.code)?.weg)}
// LPH 6 und 7: für welche Vergaben? Die übrigen kommen später dazu, wenn sie dran sind.
function vergabeWahl(){
  const {alle,wahl}=st.ve,zeile=e=>'<li class="pb-zeile"><label class="pb-haken"><input type="checkbox" data-pb-ve="'+esc(e.id)+'"'+(e.da||wahl.has(e.id)?' checked':'')+(e.da?' disabled':'')+'> <span><strong>'+esc((e.ve==='00'?'':e.id+' · ')+e.titel)+'</strong><span class="pb-meta">'+(e.da?'schon im Planner':'ab '+d(e.beginn)+', bis '+d(e.ende))+'</span></span></label></li>',nah=alle.filter(e=>e.da||wahl.has(e.id)||e.bald),fern=alle.filter(e=>!nah.includes(e));
  return '<h4>Für welche Vergaben?</h4><p class="small">Je Vergabe ein Bucket mit fünf Karten, vom Leistungsverzeichnis bis zum Auftrag. Vorgewählt ist, was bald beginnt; die anderen lassen sich später dazunehmen.</p><ul class="pb-liste">'+nah.map(zeile).join('')+'</ul>'+(fern.length?'<details'+(st.ve.offen?' open':'')+' data-pb-fern><summary>Später ('+fern.length+')</summary><ul class="pb-liste">'+fern.map(zeile).join('')+'</ul></details>':'');
}
function zeige(){
  if(st.ve&&!st.ve.alle.length){
    st.erg={karten:[],verbinden:[],schon:[],zahlen:{}};$('#pbErgebnis').innerHTML='<p>'+(st.plan?'Im Vergabeterminplan ist alles vergeben.':st.x.entwuerfe.has('LPH6')?'Der Vergabeterminplan ist noch ein Entwurf. Nach «Freigeben» im Terminplan bekommen die Karten von dort ihre Termine.':'Die Karten hängen am Vergabeterminplan. Er entsteht in Work unter «Terminplan» aus dem Bauzeitenplan des Projekts.')+'</p>';knopf();return;
  }
  const E=st.erg,z=E.zahlen,aufg=st.plan?.state?.tasks||[],name=new Map(aufg.map(t=>[t.id,t.name]));
  const opt=(id,k,zusatz='')=>'<option value="'+esc(id)+'"'+(k?' selected':'')+'>'+esc((name.get(id)||id)+zusatz)+'</option>';
  const zeile=(k,rest)=>'<li class="pb-zeile"><div><strong>'+esc(k.titel)+'</strong><span class="pb-meta">'+esc(k.code)+rest+'</span></div>';
  const pruefen=E.karten.filter(k=>k.gruppe==='pruefen'&&!k.bedingt),bedingt=E.karten.filter(k=>k.bedingt),vorbei=E.karten.filter(k=>k.vergangen&&!k.bedingt),
    sicher=E.karten.filter(k=>k.gruppe==='sicher'&&!k.bedingt),ohne=E.karten.filter(k=>k.gruppe==='ohne'&&!k.bedingt);
  const plaene=st.x.plaene.filter(p=>p.phase===st.phase);
  const wahlFeld=k=>{
    const kand=[...new Set(k.refs.flatMap(r=>[r.id,...r.kandidaten]).filter(Boolean))],vor=k.refs.find(r=>r.id)?.id||'';
    const w=st.wahl.get(k.code)?.vorgang;const jetzt=w===undefined?vor:w;
    if(w===undefined)st.wahl.set(k.code,{...st.wahl.get(k.code),vorgang:vor});
    return '<span class="pb-wahl"><select data-pb-vorgang="'+esc(k.code)+'" aria-label="Vorgang für '+esc(k.titel)+'">'+kand.map(id=>opt(id,id===jetzt)).join('')+
      '<option value=""'+(jetzt?'':' selected')+'>ohne Termin</option><optgroup label="Alle Vorgänge">'+aufg.filter(t=>!kand.includes(t.id)).map(t=>opt(t.id,t.id===jetzt)).join('')+'</optgroup></select></span>';
  };
  const stand=!st.plan?'<p>Für diese Phase gibt es im Projekt noch keinen Terminplan. Die Karten entstehen ohne Termine; gibt es ihn später, bekommen sie die Termine über denselben Weg.</p>':
    '<p>'+(plaene.length>1?'<label class="pb-plan">Terminplan <select id="pbPlan">'+plaene.map(p=>'<option value="'+p.id+'"'+(p.id===st.plan.id?' selected':'')+'>'+esc((p.state?.project?.name||(p.phase==='LPH2'?'LPH 1 und 2':p.phase.replace('LPH','LPH ')))+' · '+d(String(p.updated_at).slice(0,10)))+'</option>').join('')+'</select></label> ':'')+
    '<b>'+n(z.sicher,'Karte','Karten')+'</b> mit Termin aus dem Terminplan vom '+d(String(st.plan.updated_at).slice(0,10))+(z.pruefen?' · <b>'+z.pruefen+'</b> bitte prüfen':'')+(z.ohne?' · <b>'+z.ohne+'</b> ohne Termin':'')+'.</p>';
  $('#pbErgebnis').innerHTML=(st.ve?vergabeWahl():'')+(E.schon.length&&!st.ve?'<p class="small">'+n(E.schon.length,'Karte','Karten')+' dieser Bibliothek gibt es im Projekt schon, auch archivierte zählen dazu. Sie bleiben, wie sie sind.</p>':'')+
    (E.karten.length?stand:st.ve?'':'<p>Alle Karten dieser Phase gibt es schon.</p>')+
    (E.verbinden.length?'<label class="pb-haken"><input type="checkbox" id="pbVerbinden" checked> '+n(E.verbinden.length,'vorhandene Karte','vorhandene Karten')+' ohne Termin jetzt mit dem Terminplan verbinden</label>':'')+
    (pruefen.length?'<h4>Bitte prüfen</h4><p class="small">Im Terminplan des Projekts heißt der Vorgang anders als im Muster. Passt der Vorschlag?</p><ul class="pb-liste">'+pruefen.map(k=>zeile(k,' · im Muster: '+esc(k.refs[0]?.name||''))+wahlFeld(k)+'</li>').join('')+'</ul>':'')+
    (vorbei.length?'<h4>Termin schon vorbei</h4><p class="small">Was fertig ist, hier abhaken: die Karte entsteht als erledigt. <button type="button" class="pb-link" data-pb-alle>Alle</button></p><ul class="pb-liste">'+vorbei.map(k=>zeile(k,' · '+esc(spanne(k.start,k.faellig)))+
      '<label class="pb-haken"><input type="checkbox" data-pb-fertig="'+esc(k.code)+'"> erledigt</label></li>').join('')+'</ul>':'')+
    (bedingt.length?'<h4>Nur, wenn es zutrifft</h4><ul class="pb-liste">'+bedingt.map(k=>zeile(k,' · '+esc(k.umfang.replace(/^Bedingt:\s*/i,'')))+
      '<label class="pb-haken"><input type="checkbox" data-pb-dazu="'+esc(k.code)+'"> dazu</label></li>').join('')+'</ul>':'')+
    (sicher.length?'<details><summary>Mit Termin ('+sicher.length+')</summary><ul class="pb-liste">'+sicher.map(k=>zeile(k,' · '+esc(spanne(k.start,k.faellig)))+'</li>').join('')+'</ul></details>':'')+
    (ohne.length?'<details><summary>Ohne Termin ('+ohne.length+')</summary><ul class="pb-liste">'+ohne.map(k=>zeile(k,'')+'</li>').join('')+'</ul></details>':'')+
    (st.x.leitung&&E.karten.length?'<label class="pb-haken"><input type="checkbox" id="pbLeitung"> Karten der Projektleitung gleich '+esc(st.x.leitung.name)+' zuweisen</label>':'');
  knopf();
}
function knopf(){
  const k=gewaehlt().length,v=$('#pbVerbinden')?.checked?st.erg.verbinden.length:0,b=$('#pbAnlegen');
  b.disabled=!k&&!v;b.textContent=k?n(k,'Karte','Karten')+' anlegen':v?n(v,'Karte','Karten')+' verbinden':'Karten anlegen';
}
function aendern(e){
  const t=e.target,w=c=>st.wahl.get(c)||{};
  if(t.id==='pbPlan'){st.plan=st.x.plaene.find(p=>p.id===t.value)||null;st.wahl=new Map();st.ve=null;rechne();zeige();return}
  if(t.dataset.pbVe){const id=t.dataset.pbVe,fern=!!t.closest('[data-pb-fern]');st.ve.wahl[t.checked?'add':'delete'](id);st.ve.offen=fern;rechne();zeige();$('[data-pb-ve="'+id+'"]')?.focus();return}
  if(t.dataset.pbVorgang)st.wahl.set(t.dataset.pbVorgang,{...w(t.dataset.pbVorgang),vorgang:t.value});
  if(t.dataset.pbFertig)st.wahl.set(t.dataset.pbFertig,{...w(t.dataset.pbFertig),fertig:t.checked});
  if(t.dataset.pbDazu)st.wahl.set(t.dataset.pbDazu,{...w(t.dataset.pbDazu),weg:!t.checked});
  if(t.id==='pbLeitung')st.leitung=t.checked;
  knopf();
}
/*
 * Schreiben, auch ohne Dialog benutzt (Projektbeginn): Buckets, Karten, Verbindungen. Geht etwas schief, wird das eben
 * Angelegte wieder entfernt, damit kein halbes Board entsteht.
 */
async function schreiben({projekt,phase,bib,plan,ergebnis,wahl,buckets:alte,verbinden=false,leitung=null,belege=new Map()}){
  const psp=plan?S().pspMap(plan.state):null;
  const z=B().zeilen({phase,bib,plan,projekt:projekt.id,ergebnis,wahl,vorhandeneBuckets:alte.filter(b=>!b.archived),psp,belege});
  const neu=z.buckets.filter(b=>b.neu),ids=new Map(z.buckets.filter(b=>!b.neu).map(b=>[b.schluessel,b.id])),angelegt={buckets:[],karten:[]},neueId=()=>window.TBA_NETZ?.neueId()||crypto.randomUUID();
  // Die Kennungen stehen vorher fest: Zurückgenommen wird genau, was hier entstanden ist, auch wenn eine Antwort verloren ging.
  try{
    if(neu.length&&z.karten.length){
      for(const b of neu)ids.set(b.schluessel,neueId());angelegt.buckets=neu.map(b=>ids.get(b.schluessel));
      const r=await sb().from('minds_work_buckets').insert(neu.map(b=>({...b.zeile,id:ids.get(b.schluessel)}))).select('id,name');if(r.error)throw r.error;
      if((r.data||[]).length<neu.length)throw Error('Ein Bucket wurde nicht angelegt.');
    }
    if(z.karten.length){
      const l=z.karten.map(k=>({...k.zeile,id:neueId(),work_bucket_id:ids.get(k.bucket)||null}));angelegt.karten=l.map(k=>({id:k.id}));
      const r=await sb().from('isabella_tasks').insert(l).select('id,updated_at,metadata');
      if(r.error)throw r.error;angelegt.karten=(r.data||[]).map(k=>({id:k.id,code:k.metadata?.office_planner?.task_code,updated_at:k.updated_at}));
    }
  }catch(e){await zurueck(angelegt).catch(()=>{});throw /23505|duplicate/i.test(String(e?.code)+e?.message)?Error('Einige dieser Karten gibt es schon. Bitte den Dialog neu öffnen.'):e}
  let verbunden=0,ohne=[];
  if(verbinden)for(const v of ergebnis.verbinden){
    const meta=v.task.metadata,nr=[...new Set([...v.link.executes,...(v.link.anchor?[v.link.anchor.id]:[])])].map(i=>psp?.get(i)).filter(Boolean).join(', ');
    const r=await sb().from('isabella_tasks').update({start_date:v.start,due_date:v.faellig,metadata:{...meta,office_planner:{...meta.office_planner,terminplan:v.link,terminplan_psp:nr}},updated_at:new Date().toISOString()})
      .eq('id',v.task.id).eq('updated_at',v.task.updated_at).select('id');
    if(!r.error&&r.data?.length)verbunden++;
  }
  // Zuständig: die Projektleitung für die Karten, die ihr die Bibliothek gibt (eine nach der anderen, je sechs zugleich).
  if(leitung){
    const codes=new Set(ergebnis.karten.filter(k=>/^(Projektleitung|Kostenplanung \/ Projektleitung)$/.test(k.zustaendig)).map(k=>k.code)),liste=angelegt.karten.filter(k=>codes.has(k.code));
    const setze=async l=>{const offen=[];for(let i=0;i<l.length;i+=6)await Promise.all(l.slice(i,i+6).map(async k=>{const r=await sb().rpc('minds_work_set_task_assignees',{p_task_id:k.id,p_person_ids:[leitung.id],p_expected_updated_at:k.updated_at});if(r.error)offen.push(k)}));return offen};
    ohne=await setze(liste);
    // Riss dabei die Verbindung ab: nachsehen, bei welchen es nicht ankam, und nur diese noch einmal.
    for(let n=0;ohne.length&&n<2;n++){
      await (window.TBA_NETZ?.pause(800*(n+1))||null);const nr=ohne.map(k=>k.id),[da,st]=await Promise.all([sb().from('minds_work_task_assignees').select('task_id').in('task_id',nr),sb().from('isabella_tasks').select('id,updated_at').in('id',nr)]);if(da.error||st.error)continue;
      const fertig=new Set((da.data||[]).map(x=>x.task_id)),fassung=new Map((st.data||[]).map(x=>[x.id,x.updated_at]));ohne=await setze(ohne.filter(k=>!fertig.has(k.id)&&fassung.has(k.id)).map(k=>({...k,updated_at:fassung.get(k.id)})));
    }
  }
  return {...angelegt,verbunden,zahl:z.karten.length,ohne:ohne.length};
}
async function zurueck({karten,buckets}){
  if(karten.length){const r=await sb().from('isabella_tasks').delete().in('id',karten.map(k=>k.id));if(r.error)throw r.error}
  if(buckets.length){const r=await sb().from('minds_work_buckets').delete().in('id',buckets);if(r.error)throw r.error}
}
async function anlegen(){
  const b=$('#pbAnlegen');b.disabled=true;b.textContent='Lege an …';
  const lage={...st},verbinden=!!$('#pbVerbinden')?.checked;
  try{
    const r=await schreiben({projekt:lage.projekt,phase:lage.phase,bib:lage.bib,plan:lage.plan,ergebnis:lage.erg,wahl:lage.wahl,buckets:lage.x.buckets,verbinden,leitung:lage.leitung?lage.x.leitung:null});
    await lage.fertig(r);
    const text=[r.zahl?n(r.zahl,'Karte','Karten')+' angelegt'+(r.buckets.length?' in '+n(r.buckets.length,'Bucket','Buckets'):''):'',r.verbunden?n(r.verbunden,'Karte','Karten')+' mit dem Terminplan verbunden':''].filter(Boolean).join(', ')+'.';
    modal('Karten aus der Bibliothek','<div class="form pb"><p>'+esc(text)+'</p><p class="small">Ändert sich der Terminplan, steht die neue Frist an der Karte; ein Klick übernimmt sie.</p><p class="small" id="pbStand" aria-live="polite"></p>'+
      '<div class="confirm-actions">'+(r.zahl?'<button type="button" class="secondary" id="pbZurueck">Rückgängig</button>':'')+'<button type="button" class="primary" id="pbFertig">Fertig</button></div></div>');
    $('#pbFertig').onclick=zu;
    if($('#pbZurueck'))$('#pbZurueck').onclick=async()=>{
      $('#pbZurueck').disabled=true;$('#pbStand').textContent='Entferne die neuen Karten …';
      try{await zurueck(r);await lage.fertig(null);zu();lage.status('Die neuen Karten sind wieder entfernt.')}
      catch(e){$('#pbStand').textContent='Nicht alles ließ sich entfernen: '+(e?.message||e)}
    };
  }catch(e){
    b.disabled=false;knopf();
    const p=document.createElement('p');p.className='small pb-fehler';p.setAttribute('role','alert');p.textContent='Nicht angelegt: '+(e?.message||e);
    $('.pb-fehler')?.remove();b.closest('.confirm-actions').before(p);
  }
}
// ---------- Eine Karte mit offenen Prüfpunkten schließen ----------
// → undefined: nichts zu fragen; null: abgebrochen; sonst die Checkliste, in der das Offene als «nicht gemacht» steht.
function frageOffene(task){
  const liste=Array.isArray(task?.checklist)?task.checklist:[],offen=liste.filter(c=>!c.done&&!c.nicht_gemacht);
  if(!task?.metadata?.office_planner?.library||!offen.length)return Promise.resolve(undefined);
  return new Promise(ok=>{
    modal('Karte schließen','<div class="form pb"><p><b>'+esc(task.title)+'</b></p><p class="small">'+(offen.length===1?'Ein Prüfpunkt ist':offen.length+' Prüfpunkte sind')+
      ' noch offen. Was gemacht ist, abhaken; der Rest steht danach als «nicht gemacht» in der Karte.</p><ul class="pb-liste pb-punkte">'+offen.map((c,i)=>'<li class="pb-zeile"><label class="pb-haken"><input type="checkbox" data-pb-punkt="'+i+'"> '+esc(c.text)+'</label></li>').join('')+'</ul>'+
      '<div class="confirm-actions"><button type="button" class="secondary" id="pbNicht">Noch nicht</button><button type="button" class="primary" id="pbSchliessen">Karte schließen</button></div></div>');
    let fertig=false;const ende=v=>{if(fertig)return;fertig=true;zu();ok(v)};
    $('#pbNicht').onclick=()=>ende(null);$('#closeModal')?.addEventListener('click',()=>ende(null),{once:true});$('#modalBackdrop')?.addEventListener('click',()=>ende(null),{once:true});
    $('#pbSchliessen').onclick=()=>{
      const ja=new Set($$('[data-pb-punkt]').filter(x=>x.checked).map(x=>offen[+x.dataset.pbPunkt]));
      ende(liste.map(c=>ja.has(c)?{...c,done:true}:offen.includes(c)?{...c,nicht_gemacht:true}:c));
    };
  });
}
// ---------- Rückweg: Vorgänge, deren Karten alle erledigt sind ----------
let hinweisLauf=0;
async function hinweis({body,tasks,projekt,status=()=>{},fertig=async()=>{}}){
  const lauf=++hinweisLauf;body.querySelector('.work-abschluss')?.remove();
  const je=new Map();
  for(const t of tasks){const l=S()?.linkOf(t);if(!l?.instance_id)continue;for(const id of l.executes||[]){const k=l.instance_id+'|'+id;je.set(k,(je.get(k)??true)&&!!t.completed_at)}}
  const plaene=[...new Set([...je].filter(([,alle])=>alle).map(([k])=>k.split('|')[0]))];
  if(!plaene.length)return;
  const {data,error}=await sb().from('office_terminplan_instances').select('id,phase,state,server_revision').in('id',plaene).eq('is_archived',false);
  if(error||lauf!==hinweisLauf||!body.isConnected)return;
  const liste=(data||[]).map(p=>({plan:p,vorgaenge:B().abschliessbar(tasks,p)})).filter(x=>x.vorgaenge.length);
  const zahl=liste.reduce((s,x)=>s+x.vorgaenge.length,0),merk='tba-abschluss-spaeter:'+projekt.id,zeichen=liste.flatMap(x=>x.vorgaenge.map(v=>x.plan.id+v.id)).sort().join(',');
  let spaeter='';try{spaeter=sessionStorage.getItem(merk)||''}catch{}
  if(!zahl||spaeter===zeichen)return;
  const el=document.createElement('div');el.className='work-abschluss';
  el.innerHTML='<span>'+(zahl===1?'Alle Karten zu «'+esc(liste[0].vorgaenge[0].name)+'» sind erledigt.':'Bei '+zahl+' Vorgängen des Terminplans sind alle Karten erledigt.')+'</span>'+
    '<button type="button" data-abschluss-ja>Im Terminplan abschließen …</button><button type="button" data-abschluss-spaeter>Später</button>';
  body.querySelector('.work-planner-toolbar')?.after(el);
  el.querySelector('[data-abschluss-spaeter]').onclick=()=>{try{sessionStorage.setItem(merk,zeichen)}catch{}el.remove()};
  el.querySelector('[data-abschluss-ja]').onclick=()=>abschliessen(liste,{status,fertig});
}
function abschliessen(liste,{status,fertig}){
  const alle=liste.flatMap(x=>x.vorgaenge.map(v=>({...v,plan:x.plan})));
  modal('Vorgänge abschließen','<div class="form pb"><p class="small">Der Terminplan bekommt den Stand «Abgeschlossen» und das Ist-Ende. Geplante Termine ändern sich nicht.</p><ul class="pb-liste">'+alle.map((v,i)=>
    '<li class="pb-zeile"><label class="pb-haken"><input type="checkbox" data-ab="'+i+'" checked> <span><strong>'+esc(v.name)+'</strong><span class="pb-meta">'+esc(v.plan.phase==='LPH2'?'LPH 1 und 2':v.plan.phase.replace('LPH','LPH '))+' · '+n(v.karten,'Karte','Karten')+'</span></span></label>'+
    '<label class="pb-datum">Ist-Ende <input type="date" data-ab-datum="'+i+'" value="'+esc(v.ist)+'"></label></li>').join('')+'</ul>'+
    '<div class="confirm-actions"><button type="button" class="secondary" id="abNein">Abbrechen</button><button type="button" class="primary" id="abJa">Abschließen</button></div></div>');
  $('#abNein').onclick=zu;
  $('#abJa').onclick=async()=>{
    $('#abJa').disabled=true;const wahl=$$('[data-ab]').filter(x=>x.checked).map(x=>({...alle[+x.dataset.ab],ist:$('[data-ab-datum="'+x.dataset.ab+'"]').value||alle[+x.dataset.ab].ist}));
    let ok=0,fehler=0;
    for(const x of liste){
      const seine=wahl.filter(v=>v.plan.id===x.plan.id);if(!seine.length)continue;
      const r=await sb().from('office_terminplan_instances').update({state:B().mitAbschluss(x.plan.state,seine),updated_at:new Date().toISOString()}).eq('id',x.plan.id).eq('server_revision',x.plan.server_revision).select('id');
      if(r.error||!r.data?.length)fehler+=seine.length;else ok+=seine.length;
    }
    zu();await fertig();
    status(fehler?'Der Terminplan wurde inzwischen geändert; '+n(fehler,'Vorgang','Vorgänge')+' bitte noch einmal abschließen.':n(ok,'Vorgang','Vorgänge')+' im Terminplan abgeschlossen.');
  };
}
// «Was ist davon fertig?» (Braucht Sie): vergangene Vorgänge eines Plans in einem Zug abschließen; nichts ist vorher angekreuzt.
function standNachtragen({plan,ids,status=()=>{},fertig=async()=>{}}){
  const alle=(plan.state?.tasks||[]).filter(t=>ids.includes(t.id)).sort((a,b)=>a.end.localeCompare(b.end));
  modal('Was ist davon fertig?','<div class="form pb"><p class="small">Ankreuzen, was abgeschlossen ist. Der Terminplan bekommt den Stand «Abgeschlossen» und das Ist-Ende; geplante Termine ändern sich nicht.</p><button type="button" class="pb-alle" id="stAlle">Alle ankreuzen</button><ul class="pb-liste">'+alle.map((t,i)=>
    '<li class="pb-zeile"><label class="pb-haken"><input type="checkbox" data-st="'+i+'"> <span><strong>'+esc(t.name)+'</strong><span class="pb-meta">geplant bis '+d(t.end)+'</span></span></label>'+
    '<label class="pb-datum">Ist-Ende <input type="date" data-st-datum="'+i+'" value="'+esc(t.end)+'"></label></li>').join('')+'</ul>'+
    '<div class="confirm-actions"><button type="button" class="secondary" id="stNein">Abbrechen</button><button type="button" class="primary" id="stJa" disabled>Stand speichern</button></div></div>');
  const boxen=()=>$$('[data-st]'),zaehle=()=>{const k=boxen().filter(x=>x.checked).length;$('#stJa').disabled=!k;$('#stJa').textContent=k?n(k,'Vorgang','Vorgänge')+' abschließen':'Stand speichern';$('#stAlle').textContent=k===alle.length?'Keinen ankreuzen':'Alle ankreuzen'};
  boxen().forEach(x=>x.onchange=zaehle);$('#stNein').onclick=zu;$('#stAlle').onclick=()=>{const an=!boxen().every(x=>x.checked);boxen().forEach(x=>{x.checked=an});zaehle()};
  $('#stJa').onclick=async()=>{
    $('#stJa').disabled=true;const wahl=boxen().filter(x=>x.checked).map(x=>({id:alle[+x.dataset.st].id,ist:$('[data-st-datum="'+x.dataset.st+'"]').value||alle[+x.dataset.st].end}));
    const f=await istEintragen(plan.id,wahl);zu();await fertig(!f);status(f||n(wahl.length,'Vorgang','Vorgänge')+' im Terminplan abgeschlossen.');
  };
}
// Liest den Plan frisch, trägt Stand und Ist-Ende ein; → '' oder was dazwischen kam.
async function istEintragen(id,vorgaenge){
  const g=await sb().from('office_terminplan_instances').select('id,state,server_revision').eq('id',id).maybeSingle();if(g.error||!g.data)return 'Der Terminplan ist gerade nicht erreichbar.';
  const r=await sb().from('office_terminplan_instances').update({state:B().mitAbschluss(g.data.state,vorgaenge),updated_at:new Date().toISOString()}).eq('id',id).eq('server_revision',g.data.server_revision).select('id');
  return r.error||!r.data?.length?'Der Terminplan wurde inzwischen geändert; bitte noch einmal versuchen.':'';
}
window.TBA_PLANNER_BIBLIOTHEK={oeffnen,schreiben,zurueck,bibliothek,daten,frageOffene,hinweis,standNachtragen,istEintragen};
})();
