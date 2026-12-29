/* TBA Office · Kostenvergleich (30.11.2026, Claude; Auftrag Gari, Entwurf am 30.11. freigegeben). Die Tabelle
   «Kostenvergleich» des Büros als Werkzeug: Teilleistungen in Zeilen, je Bieter Betrag, Stand und Umfang, rechts die
   Kostenberechnung des Projekts live; darunter die Summen (vergleichbar, Nachlass, Wertung, weitere, gesamt, Skonto)
   mit Rang und Abweichungen, der Vergabevorschlag und die Stände. Rechnen: kostenvergleich-kern.js (mit dem Rechenkern
   der Kostenberechnung). Speichern wie die Kostenberechnung: nur auf die erwartete Revision. Der Assistent steht im
   gemeinsamen Fenster (kostenvergleich-assistent.js). */
(()=>{
'use strict';
const R=window.TBA_KOSTEN_RECHNEN,K=window.TBA_KOSTENVERGLEICH,X=window.TBA_PROJEKTDOKUMENTE_EXPORT,OFFICE=window.TBA_OFFICE_CONFIG;
const sb=window.MINDS_SUPABASE||(window.supabase&&OFFICE?window.supabase.createClient(OFFICE.url,OFFICE.key,
  {auth:{storageKey:OFFICE.storageKey,persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}}):null);
const inApp=!!window.WINDOW_NATIVE?.available;
// Als Reiter in Work (Rahmen): ohne Rücksprung-Link, und die Seite springt nie zur Startseite oder in die App.
const IM_REITER=window.self!==window.top&&window.name!=='tba-werkzeug';
const params=new URLSearchParams(location.search);
const ID=params.get('id');
// ?neu=<Projekt-ID>: aus dem Reiter «Kostenvergleich» eines Projekts (Work), mit diesem Projekt.
const NEU=params.get('neu');
const root=document.getElementById('kv'),dialog=document.getElementById('kvDialog');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const datum=iso=>{const d=new Date(iso);return Number.isFinite(d.getTime())?d.toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'}):''};
const heuteIso=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'});
const ANLEITUNG='./kostenberechnung-hilfe.html#kostenvergleich';
const ICON_PLUS='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14"/><path d="M5 12h14"/></svg>';
const PREFS_KEY='tba.office.kostenvergleich.ansicht';
const PREFS=(()=>{try{return JSON.parse(localStorage.getItem(PREFS_KEY)||'{}')||{}}catch{return {}}})();

let nutzer=null,mitglied=null,doc=null,projekt=null,st=null,rechnung=null,kannBearbeiten=false,assistent=null;
// Kostenberechnungen des Projekts (nur die laufenden) und die verknüpfte mit ihrem Stand.
let kobeListe=[],kobe=null;
let serverRevision=0,speichernTimer=null,laeuft=false,ausstehend=false,konflikt=false,speicherText='',renderPlan=0,kiStand=null;
// Ansicht oder Bearbeiten (Gari, 30.11.2026: «batallo para entender a primera vista qué estoy comparando con qué»): gelesen wird
// eine ruhige Tabelle, alle Beträge in derselben Sicht; die Felder zum Eintragen gibt es erst mit «Bearbeiten».
const ui={sicht:PREFS.sicht==='netto'?'netto':'brutto',panel:null,meldung:'',staende:null,suche:'',uebernahme:'',bearbeiten:false,notizOffen:new Set()};
const bearbeiten=()=>kannBearbeiten&&ui.bearbeiten;
const euro=c=>c===null||c===undefined?'–':R.euro(c,{nachkomma:true});
const prozent=p=>R.prozent(p,{vorzeichen:true});
const fmtEingabe=t=>{const d=K.betragText(t);return d?new Intl.NumberFormat('de-DE',{minimumFractionDigits:2,maximumFractionDigits:4}).format(Number(d)):''};
const fmtProzent=t=>t?String(t).replace('.',','):'';
const sichtText=()=>ui.sicht==='brutto'?'brutto':'netto';
const bieterName=b=>b?.name||'Bieter '+((st?.bieter||[]).indexOf(b)+1);

// ---------- Start ----------
function fehler(text){root.innerHTML='<div class="kb-wrap"><a class="kb-back" href="./app/#section=tools">‹ Werkzeuge</a><div class="kb-banner warn">'+esc(text)+'</div></div>'}
async function start(){
  if(!sb||!R||!K){fehler('Office-Verbindung nicht verfügbar.');return}
  const {data,error}=await sb.auth.getSession();
  const session=data?.session;
  if(error||!session){if(inApp){void window.WINDOW_NATIVE.call('session.signIn');fehler('Bitte in der App anmelden.');return}
    if(IM_REITER){fehler('Bitte in TBA Office neu anmelden.');return}
    location.href='./';return}
  nutzer=session.user;
  const {data:m,error:me}=await sb.from('office_members').select('role,display_name,is_active,must_change_password')
    .eq('user_id',nutzer.id).eq('is_active',true).maybeSingle();
  if(me||!m){fehler('Kein Zugriff auf TBA Office.');return}
  if(m.must_change_password){if(inApp||IM_REITER){fehler('Bitte zuerst im Browser auf tbarchitekten.github.io das Startpasswort ändern.');return}location.href='./';return}
  mitglied=m;
  try{
    if(ID)await ladeVergleich(ID);
    else if(NEU&&IM_REITER){await ladeListe();history.replaceState(null,'',location.pathname);root.innerHTML='<div class="kb-wrap"><p class="meta">Neuer Kostenvergleich …</p></div>';dialogNeu(NEU)}
    else{await zeigeListe();if(NEU){history.replaceState(null,'',location.pathname);dialogNeu(NEU)}}
  }catch(e){console.error('Kostenvergleich',e);fehler(e?.message||'Kostenvergleich nicht erreichbar.')}
}

// ---------- Liste ----------
let listeDaten=null;
async function ladeListe(){
  const [kv,pr,pm]=await Promise.all([
    sb.from('office_kostenvergleiche').select('id,project_id,titel,updated_at,state').eq('is_archived',false).order('updated_at',{ascending:false}).limit(200),
    sb.from('office_projects').select('id,number,name,status,projektleiter_id').order('number').limit(250),
    sb.from('office_project_members').select('project_id').eq('user_id',nutzer.id).limit(500)]);
  const err=kv.error||pr.error||pm.error;if(err)throw err;
  const team=new Set((pm.data||[]).map(x=>x.project_id));
  const alle=pr.data||[];
  listeDaten={vergleiche:kv.data||[],projekte:alle,
    anlegbar:alle.filter(p=>p.status==='aktiv'&&(mitglied.role==='admin'||p.projektleiter_id===nutzer.id||team.has(p.id)))};
}
async function zeigeListe(){
  await ladeListe();
  const proj=new Map(listeDaten.projekte.map(p=>[p.id,p]));
  const gruppen=new Map();
  for(const v of listeDaten.vergleiche){if(!gruppen.has(v.project_id))gruppen.set(v.project_id,[]);gruppen.get(v.project_id).push(v)}
  const karten=[...gruppen.entries()].sort((a,b)=>String(proj.get(a[0])?.number||'').localeCompare(String(proj.get(b[0])?.number||''),'de')).map(([pid,liste])=>{
    const p=proj.get(pid);
    return '<h2 class="lib">'+esc([p?.number,p?.name].filter(Boolean).join(' · ')||'Projekt')+'</h2><div class="liste">'+liste.map(v=>{
      let info='';
      try{const r=K.rechne(v.state,{R});const st0=r.stand;const voll=st0.bieter.filter(b=>r.bieter[b.id].vollstaendig);
        const best=voll.sort((a,b)=>r.bieter[a.id].wertung.brutto<r.bieter[b.id].wertung.brutto?-1:1)[0];
        info=st0.bieter.length+(st0.bieter.length===1?' Bieter':' Bieter')+' · '+st0.zeilen.length+(st0.zeilen.length===1?' Teilleistung':' Teilleistungen')+
          (best?' · günstigster vergleichbar: '+bieterName(best)+', '+euro(r.bieter[best.id].wertung.brutto)+' brutto':'');}catch{info='Stand nicht lesbar'}
      return '<article class="card"><span class="nr">Kostenvergleich</span><h2>'+esc(v.titel)+'</h2><p class="meta">'+esc(info)+'</p>'+
        '<p class="meta">Zuletzt geändert: '+esc(datum(v.updated_at))+'</p><div class="acts"><a class="btn btn-primary" href="./kostenvergleich.html?id='+encodeURIComponent(v.id)+'">Öffnen</a></div></article>';
    }).join('')+'</div>';
  }).join('')||'<p class="meta">Noch kein Kostenvergleich angelegt.</p>';
  root.innerHTML='<div class="kb-wrap"><a class="kb-back" href="./app/#section=tools">‹ Werkzeuge</a>'+
    '<header class="kb-head"><div class="kb-head-text"><p class="kicker">Office · Kostenvergleich</p><h1>Kostenvergleiche</h1>'+
    '<p class="kb-intro">Angebote mehrerer Bieter je Teilleistung nebeneinander, mit Umfang und Stand je Betrag, und daneben die Kostenberechnung des Projekts live.</p></div>'+
    '<div class="kb-actions"><a class="btn btn-quiet" href="'+ANLEITUNG+'" target="_blank" rel="noopener noreferrer">Anleitung</a>'+
    (listeDaten.anlegbar.length?'<button type="button" class="btn btn-primary" data-act="neu">'+ICON_PLUS+'Kostenvergleich anlegen</button>':'')+'</div></header>'+karten+'</div>';
}
function dialogNeu(vorwahl){
  const d=listeDaten;
  if(!d?.anlegbar.length){if(IM_REITER)abgebrochen();ui.meldung='Anlegen kann die Projektleitung oder das Projektteam.';return}
  dialog.innerHTML='<form class="dlg" method="dialog"><h2>Kostenvergleich anlegen</h2>'+
    '<label class="feld">Projekt<select name="projekt" required>'+d.anlegbar.map(p=>'<option value="'+esc(p.id)+'"'+(p.id===vorwahl?' selected':'')+'>'+esc(p.number+' · '+p.name)+'</option>').join('')+'</select></label>'+
    '<label class="feld">Titel<input name="titel" required maxlength="160" placeholder="z. B. Holzbau, Fenster, Rohbau"></label>'+
    '<p class="meta">Je Vergabeeinheit ein Kostenvergleich. Bieter und Teilleistungen tragen Sie danach ein, oder der Assistent übernimmt sie aus einem Angebot oder einer Tabelle.</p>'+
    '<p class="meta att" id="kvNeuFehler" hidden></p>'+
    '<div class="dlg-actions"><button type="button" class="btn" data-dlg="abbrechen">Abbrechen</button><button type="submit" class="btn btn-primary">Anlegen</button></div></form>';
  const f=dialog.querySelector('form');
  f.querySelector('[data-dlg="abbrechen"]').onclick=()=>{dialog.close();if(IM_REITER)abgebrochen()};
  f.onsubmit=async ev=>{
    ev.preventDefault();
    const pid=f.elements.projekt.value,titel=f.elements.titel.value.trim();
    if(!titel)return;
    const knopf=f.querySelector('[type="submit"]');knopf.disabled=true;
    const {data,error}=await sb.from('office_kostenvergleiche').insert({project_id:pid,titel,owner_id:nutzer.id,state:K.leer({titel,heute:heuteIso()})}).select('id').single();
    if(error||!data?.id){const x=f.querySelector('#kvNeuFehler');x.hidden=false;x.textContent='Nicht angelegt'+(error?.message?': '+error.message:'.');knopf.disabled=false;return}
    // Der Abschnitt «Kostenvergleich» in Work, damit das Team ihn dort findet (gibt es ihn schon, ist nichts zu tun).
    try{await sb.from('office_project_abschnitte').insert({project_id:pid,abschnitt:'kostenvergleich',created_by:nutzer.id})}catch{}
    dialog.close();
    location.replace('./kostenvergleich.html?id='+encodeURIComponent(data.id));
  };
  dialog.showModal();setTimeout(()=>f.elements.titel.focus(),0);
}
// Anlegen abgebrochen (aus Work): der Reiter zeigt wieder, dass es noch keinen Kostenvergleich gibt.
function abgebrochen(){try{window.parent.postMessage({tbaOfficeTool:'abgebrochen'},location.origin)}catch{}}

// ---------- Laden ----------
async function ladeVergleich(id){
  const {data:row,error}=await sb.from('office_kostenvergleiche').select('id,project_id,titel,owner_id,state,server_revision,updated_at,is_archived').eq('id',id).maybeSingle();
  if(error)throw error;
  if(!row)throw Error('Kostenvergleich nicht gefunden.');
  doc=row;st=K.normalisiere(row.state);if(!st.titel)st.titel=row.titel;
  serverRevision=Number(row.server_revision);
  const [p,t,k]=await Promise.all([
    sb.from('office_projects').select('id,number,name,projektleiter_id').eq('id',row.project_id).maybeSingle(),
    sb.from('office_project_members').select('user_id').eq('project_id',row.project_id).eq('user_id',nutzer.id).maybeSingle(),
    sb.from('office_kosten_instances').select('id,phase,updated_at,server_revision').eq('project_id',row.project_id).eq('is_archived',false).order('updated_at',{ascending:false}).limit(10)]);
  projekt=p.data||null;
  kannBearbeiten=!row.is_archived&&(mitglied.role==='admin'||row.owner_id===nutzer.id||projekt?.projektleiter_id===nutzer.id||!!t.data);
  kobeListe=k.data||[];
  speicherText=kannBearbeiten?'gespeichert · Revision '+serverRevision:'';
  // Ein neuer, noch leerer Vergleich beginnt gleich mit dem Eintragen.
  ui.bearbeiten=kannBearbeiten&&!st.bieter.length&&!st.zeilen.length;
  await ladeKobe();
  render();
  void ladeStaende();
  if(window.TBA_KOSTENVERGLEICH_ASSISTENT&&!assistent)assistent=window.TBA_KOSTENVERGLEICH_ASSISTENT.init(bruecke());
  setInterval(()=>{void kobeAktualisieren()},45000);
}
// Die verknüpfte Kostenberechnung: die im Stand gemerkte, sonst die zuletzt geänderte des Projekts.
async function ladeKobe(){
  const id=kobeListe.some(x=>x.id===st.kostenberechnung)?st.kostenberechnung:kobeListe[0]?.id||'';
  if(!id){kobe=null;return}
  const {data,error}=await sb.from('office_kosten_instances').select('id,phase,updated_at,server_revision,owner_id,project_number,project_name,state').eq('id',id).maybeSingle();
  kobe=error||!data?null:data;
}
// Live: hat sich die Kostenberechnung geändert, rechnet der Vergleich mit ihrem neuen Stand (nicht während der Eingabe).
async function kobeAktualisieren(){
  if(!kobe||document.hidden)return;
  const {data}=await sb.from('office_kosten_instances').select('server_revision').eq('id',kobe.id).maybeSingle();
  if(!data||Number(data.server_revision)===Number(kobe.server_revision))return;
  await ladeKobe();
  if(!root.contains(document.activeElement)||!document.activeElement?.matches?.('input,textarea,select'))render();
}
async function ladeStaende(){
  if(!doc)return;
  const {data,error}=await sb.from('office_kostenvergleich_versions').select('id,label,created_at,server_revision').eq('vergleich_id',doc.id).order('created_at',{ascending:false}).limit(20);
  ui.staende=error?[]:(data||[]);
  planeRender();
}

// ---------- Speichern (nur auf die erwartete Revision) ----------
function geaendert(){
  if(!kannBearbeiten)return;
  ausstehend=true;speicherText='Änderungen werden gespeichert …';zeigeSpeicherstatus();
  clearTimeout(speichernTimer);speichernTimer=setTimeout(()=>{void speichern()},700);
}
async function speichern(){
  if(laeuft||!ausstehend||konflikt)return;
  laeuft=true;ausstehend=false;
  const stand=JSON.parse(JSON.stringify(st));
  // Wie in der Kostenberechnung: ein übernommener Vorschlag des Assistenten, ohne etwas dazu, geht über
  // office_kostenvergleich_ki_speichern (dieselbe Revisionsprüfung); das Projekt-Ereignis nennt dann den Assistenten und
  // die Anfrage. Alles andere als Änderung der Person.
  const ki=kiStand&&kiStand.json===JSON.stringify(stand)?kiStand:null;
  try{
    const einfach=()=>sb.from('office_kostenvergleiche').update({state:stand,titel:stand.titel||doc.titel})
      .eq('id',doc.id).eq('server_revision',serverRevision).select('id,server_revision,updated_at');
    let {data,error}=ki
      ?await sb.rpc('office_kostenvergleich_ki_speichern',{p_vergleich:doc.id,p_state:stand,p_revision:serverRevision,p_anfrage:ki.anfrage||null})
      :await einfach();
    if(ki&&error&&['PGRST202','42883'].includes(String(error.code||'')))({data,error}=await einfach());
    if(error)throw error;
    if(!data||data.length!==1)throw Object.assign(Error('Revision'),{code:'REVISION'});
    serverRevision=Number(data[0].server_revision);doc.updated_at=data[0].updated_at;doc.titel=stand.titel||doc.titel;kiStand=null;
    speicherText='gespeichert · Revision '+serverRevision;
  }catch(e){
    console.error('Kostenvergleich speichern',e);
    konflikt=true;speicherText='';render();
  }finally{
    laeuft=false;zeigeSpeicherstatus();
    if(ausstehend&&!konflikt)void speichern();
  }
}
async function speichernJetzt(){clearTimeout(speichernTimer);while(laeuft)await new Promise(r=>setTimeout(r,80));if(ausstehend)await speichern()}
function zeigeSpeicherstatus(){const el=document.getElementById('kvSave');if(el)el.textContent=speicherText}
window.addEventListener('beforeunload',e=>{if(ausstehend||laeuft){e.preventDefault();e.returnValue=''}});
// Am Tablet verschwindet eine Seite ohne Rückfrage, wenn jemand die App wechselt: dann gleich speichern, nicht erst nach der Pause (23.12.2026).
document.addEventListener('visibilitychange',()=>{if(document.hidden)void speichernJetzt()});
// Für Work (Reiter): Revision und ausstehende Speicherung abfragen; vor dem Schließen des Rahmens speichern.
window.TBA_OFFICE_TOOL=Object.freeze({kind:'kostenvergleich',revision:()=>serverRevision,pending:()=>ausstehend||laeuft,flush:()=>speichernJetzt()});
function sichernAlsDatei(){
  const blob=new Blob([JSON.stringify({kostenvergleich:doc?.id,revision:serverRevision,state:st},null,2)],{type:'application/json'});
  laden(blob,'Kostenvergleich-'+(projekt?.number||'')+'-'+heuteIso()+'.json');
}
function laden(blob,name){
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;
  document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);
}

// ---------- Anzeigen ----------
function planeRender(){if(renderPlan)return;renderPlan=setTimeout(()=>{renderPlan=0;if(doc)render()},0)}
function merkeFokus(){
  const el=document.activeElement;
  if(!el?.dataset?.k||!root.contains(el))return null;
  return {k:el.dataset.k,a:el.selectionStart,e:el.selectionEnd};
}
function fokusZurueck(f){
  if(!f)return;
  const el=root.querySelector('[data-k="'+CSS.escape(f.k)+'"]');if(!el)return;
  el.focus({preventScroll:true});
  try{if(typeof f.a==='number'&&el.setSelectionRange)el.setSelectionRange(f.a,f.e)}catch{}
}
function render(){
  if(!doc)return;
  const f=merkeFokus();
  rechnung=K.rechne(st,{R,kobe:kobe?.state||null});
  root.classList.toggle('mit-inspektor',!!ui.panel);
  root.classList.toggle('kv-bearbeiten',bearbeiten());
  root.innerHTML='<div class="kb-wrap">'+kopf()+werkzeuge()+banner()+ergebnis()+tabelle()+unten()+'</div>'+panel();
  root.querySelectorAll('textarea').forEach(hoehe);
  fokusZurueck(f);
  assistent?.sync?.();
}
function hoehe(t){t.style.height='auto';t.style.height=Math.max(30,t.scrollHeight+2)+'px'}

function kopf(){
  const pr=[projekt?.number,projekt?.name].filter(Boolean).join(' · ');
  const k=kobe?'Kostenberechnung '+esc(String(kobe.phase||'').replace('LPH','LPH '))+' live, Stand '+esc(datum(kobe.updated_at)):
    'ohne Kostenberechnung im Office';
  return '<a class="kb-back" href="./kostenvergleich.html">‹ Kostenvergleiche</a>'+
    '<header class="kb-head"><div class="kb-head-text"><p class="kicker">Kostenvergleich · '+esc(pr)+'</p>'+
    (kannBearbeiten?'<input class="kv-titel-eingabe" data-k="titel" data-feld="titel" value="'+esc(st.titel||doc.titel)+'" maxlength="160" aria-label="Titel des Kostenvergleichs">':
      '<h1>'+esc(st.titel||doc.titel)+'</h1>')+
    '<div class="kv-kopf-meta"><span class="meta">'+st.bieter.length+' Bieter · '+st.zeilen.length+(st.zeilen.length===1?' Teilleistung':' Teilleistungen')+' · '+k+'</span></div></div></header>';
}
function werkzeuge(){
  const seg='<div class="seg" role="group" aria-label="Beträge"><button type="button" data-act="sicht" data-sicht="brutto" aria-pressed="'+(ui.sicht==='brutto')+'">brutto</button>'+
    '<button type="button" data-act="sicht" data-sicht="netto" aria-pressed="'+(ui.sicht==='netto')+'">netto</button></div>';
  const edit=bearbeiten();
  return '<div class="kv-werkzeuge">'+seg+
    (kannBearbeiten?'<button type="button" class="btn'+(edit?' btn-primary':'')+'" data-act="bearbeiten" aria-pressed="'+edit+'">'+(edit?'Fertig':'Bearbeiten')+'</button>':'')+
    (edit?'<button type="button" class="btn" data-act="bieter-neu">'+ICON_PLUS+'Bieter</button><button type="button" class="btn" data-act="zeile-neu" data-gruppe="vergleichbar">'+ICON_PLUS+'Teilleistung</button>':'')+
    '<button type="button" class="btn" data-act="excel">Preisspiegel (Excel)</button><button type="button" class="btn" data-act="drucken">Drucken</button>'+
    (kannBearbeiten?'<button type="button" class="btn" data-act="stand">Stand festhalten</button>':'')+
    '<span class="kb-save" id="kvSave">'+esc(speicherText)+'</span>'+
    '<a class="kb-hilfe" href="'+ANLEITUNG+'" target="_blank" rel="noopener noreferrer" aria-label="Anleitung" title="Anleitung">?</a></div>';
}
function banner(){
  // Wie in der Kostenberechnung: wer nur ansieht, liest oben, wer fortschreiben kann.
  let h=kannBearbeiten?'':'<div class="kb-banner info">Nur Ansicht: Fortschreiben können das Projektteam, die Projektleitung und wer den Kostenvergleich angelegt hat.</div>';
  if(konflikt)h+='<div class="kb-banner warn"><strong>Nicht gespeichert:</strong> Der Kostenvergleich wurde inzwischen an anderer Stelle geändert. Bitte neu laden; Ihre letzte Eingabe können Sie vorher als Datei sichern.'+
    '<div class="kb-banner-actions"><button type="button" class="btn" data-act="neu-laden">Neu laden</button><button type="button" class="btn" data-act="sichern">Als Datei sichern</button></div></div>';
  if(ui.meldung)h+='<div class="kb-banner info" role="status">'+esc(ui.meldung)+' <button type="button" class="link" data-act="meldung-weg">Ausblenden</button></div>';
  if(rechnung.kobe.fehlt.length)h+='<div class="kb-banner warn">'+rechnung.kobe.fehlt.length+(rechnung.kobe.fehlt.length===1?' Verknüpfung zeigt':' Verknüpfungen zeigen')+
    ' auf eine Position, die es in der Kostenberechnung nicht mehr gibt. Bitte in der Zeile neu verknüpfen.</div>';
  return h;
}

// ---------- Ergebnis: wer am günstigsten ist, um wie viel, und wo die Kostenberechnung liegt ----------
// Oben auf einen Blick (Gari, 30.11.2026): je Bieter die Wertung der vergleichbaren Leistungen in der gewählten Sicht, nach
// Rang, als Balken; die Kostenberechnung als Bezug. Unvollständige Summen stehen hinten und sagen, was fehlt.
const prozentZu=(wert,basis)=>basis>0n?Number((wert-basis)*1000000n/basis)/10000:null;
function ergebnis(){
  const vgl=st.zeilen.filter(z=>z.gruppe==='vergleichbar').length;
  if(!st.bieter.length||!vgl)return '';
  const s=ui.sicht,mehrere=st.bieter.length>1,nachlass=st.bieter.some(b=>b.nachlass);
  const rk=rechnung.kobe,kobeWert=rk.vergleichbar[s]>0n?rk.vergleichbar[s]:null;
  const liste=[...st.bieter].sort((a,b)=>{const x=rechnung.bieter[a.id],y=rechnung.bieter[b.id];
    if(x.vollstaendig!==y.vollstaendig)return x.vollstaendig?-1:1;
    const u=x.wertung[s],v=y.wertung[s];return u<v?-1:u>v?1:0});
  const max=[...liste.map(b=>rechnung.bieter[b.id].wertung[s]),...(kobeWert?[kobeWert]:[])].reduce((m,v)=>v>m?v:m,0n);
  const breite=v=>max>0n&&v>0n?Math.max(.8,Number(v*1000n/max)/10):0;
  const zeile=b=>{
    const x=rechnung.bieter[b.id],r=rechnung.rang[b.id]?.[s],a=rechnung.abweichung[b.id]?.[s];
    const erster=mehrere&&x.vollstaendig&&r===1;
    const info=[];
    if(!x.vollstaendig)info.push('<span class="att">unvollständig: '+x.fehltVergleichbar+(x.fehltVergleichbar===1?' Teilleistung':' Teilleistungen')+' ohne Betrag</span>');
    else if(mehrere&&a?.zumGuenstigsten)info.push(erster?'<span class="gut">günstigster</span>':esc(prozent(a.zumGuenstigsten.prozent))+' ('+esc(R.euro(a.zumGuenstigsten.cent,{vorzeichen:true}))+') zum günstigsten');
    // Ein Teilangebot zählt in der Summe; damit niemand sie für die ganze Leistung hält, steht es dabei.
    const teil=rechnung.zeilen.filter(z=>z.gruppe==='vergleichbar'&&z.werte[b.id]?.status==='teilweise'&&z.werte[b.id]?.wert).length;
    if(teil)info.push('<span class="att">'+teil+(teil===1?' Teilleistung':' Teilleistungen')+' nur teilweise angeboten</span>');
    // Gegen eine unvollständige Kostenberechnung wäre die Abweichung irreführend: dann nur in der Zeile der Kostenberechnung.
    if(a?.zurKobe&&rk.vollstaendig)info.push(esc(prozent(a.zurKobe.prozent))+' zur Kostenberechnung');
    const titel=bieterName(b)+': '+euro(x.wertung[s])+' '+sichtText()+(info.length?' · '+info.join(' · ').replace(/<[^>]+>/g,''):'');
    return '<div class="kv-erg-zeile'+(erster?' ist-erster':'')+(x.vollstaendig?'':' ist-unvollstaendig')+'" role="listitem" title="'+esc(titel)+'">'+
      '<span class="kv-erg-rang">'+(mehrere&&x.vollstaendig&&r?esc(r):'')+'</span>'+
      '<span class="kv-erg-name"><button type="button" data-act="bieter" data-b="'+esc(b.id)+'">'+esc(bieterName(b))+'</button>'+
        (b.produkt?'<span class="meta">'+esc(b.produkt)+'</span>':'')+'</span>'+
      '<span class="kv-erg-spur" aria-hidden="true"><span style="width:'+breite(x.wertung[s])+'%"></span></span>'+
      '<span class="kv-erg-betrag">'+euro(x.wertung[s])+'</span>'+
      '<span class="kv-erg-info">'+info.join('<br>')+'</span></div>';
  };
  const kobeZeile=kobeWert?'<div class="kv-erg-zeile ist-kobe" role="listitem"><span class="kv-erg-rang"></span>'+
    '<span class="kv-erg-name"><strong>Kostenberechnung</strong><span class="meta">'+(rk.vollstaendig?'Bezug':'Bezug, '+rk.fehltVergleichbar+(rk.fehltVergleichbar===1?' Teilleistung':' Teilleistungen')+' ohne Wert')+'</span></span>'+
    '<span class="kv-erg-spur" aria-hidden="true"><span style="width:'+breite(kobeWert)+'%"></span></span>'+
    '<span class="kv-erg-betrag">'+euro(kobeWert)+'</span><span class="kv-erg-info"></span></div>':'';
  const weitere=st.zeilen.some(z=>z.gruppe==='weitere')?'<p class="kv-erg-fuss">Mit den weiteren Leistungen: '+
    liste.map(b=>esc(bieterName(b))+' '+euro(rechnung.bieter[b.id].gesamtNach[s])).join(' · ')+'</p>':'';
  return '<section class="card kv-ergebnis" aria-label="Ergebnis"><div class="kv-erg-kopf"><h2>Summe der vergleichbaren Leistungen'+(nachlass?' nach Nachlass':'')+'</h2>'+
    '<span class="meta">Beträge '+sichtText()+' · '+vgl+(vgl===1?' Teilleistung':' Teilleistungen')+'</span></div>'+
    '<div class="kv-erg-liste" role="list">'+liste.map(zeile).join('')+kobeZeile+'</div>'+weitere+'</section>';
}

// ---------- Tabelle ----------
function leerKarte(){
  return '<section class="card kv-leer"><h2>Noch leer</h2><p class="meta">Trag die Bieter und Teilleistungen ein, oder lass den Assistenten ein Angebot (PDF) oder eine Tabelle (Excel) auswerten.</p>'+
    (kannBearbeiten?'<div class="acts"><button type="button" class="btn" data-act="bieter-neu">'+ICON_PLUS+'Bieter</button><button type="button" class="btn" data-act="zeile-neu" data-gruppe="vergleichbar">'+ICON_PLUS+'Teilleistung</button>'+
      '<button type="button" class="btn btn-primary" data-act="assistent">Mit dem Assistenten beginnen</button></div>':'')+'</section>';
}
const GRUPPE_HINWEIS={vergleichbar:'zählen in die Wertung',weitere:'nicht in der Wertung'};
function tabelle(){
  if(!st.bieter.length&&!st.zeilen.length)return leerKarte();
  const edit=bearbeiten();
  const kopfZeile='<tr><th class="kv-erste">Teilleistung</th>'+st.bieter.map(bieterKopf).join('')+'<th class="kv-kobe">'+kobeKopf()+'</th></tr>';
  let body='';
  for(const gruppe of ['vergleichbar','weitere']){
    const zeilen=rechnung.zeilen.filter(z=>z.gruppe===gruppe);
    // Zum Lesen nur Gruppen mit Zeilen: ein Vergleich nur aus weiteren Leistungen (etwa je Raum) hat keine leere Wertung.
    if(!zeilen.length&&!edit)continue;
    body+='<tr class="kv-gruppe"><td class="kv-erste">'+esc(K.GRUPPEN[gruppe])+'<span class="kv-gruppe-hinweis">'+esc(GRUPPE_HINWEIS[gruppe])+'</span></td><td colspan="'+(st.bieter.length+1)+'">'+
      (edit?'<button type="button" class="link kv-noprint" data-act="zeile-neu" data-gruppe="'+gruppe+'">+ Teilleistung</button>':'')+'</td></tr>';
    body+=zeilen.map(zeileHtml).join('');
  }
  const legende=edit?'<p class="kv-legende">Beträge wie im Angebot; darunter umgerechnet '+sichtText()+'.</p>':
    '<p class="kv-legende">Beträge '+sichtText()+' · <span class="kv-leg-gut">günstigster Betrag der Zeile</span> · <span class="kv-leg-att">auffällig</span>: weniger als die Hälfte oder mehr als das Doppelte der übrigen</p>';
  return '<section class="card kv-karte">'+legende+'<div class="kv-scroll"><table class="kv-tab"><thead>'+kopfZeile+'</thead><tbody>'+body+'</tbody><tfoot>'+summen()+'</tfoot></table></div></section>';
}
function bieterKopf(b){
  const art=K.ARTEN[b.art]||'Angebot',d=K.deDatum(b.angebot),edit=bearbeiten();
  const zusatz=[b.nachlass?'Nachlass '+fmtProzent(b.nachlass)+' %':'',b.skonto?'Skonto '+fmtProzent(b.skonto)+' %':''].filter(Boolean).join(' · ');
  return '<th class="kv-b"><div class="kv-bieter-kopf"><button type="button" data-act="bieter" data-b="'+esc(b.id)+'" aria-label="Angaben zu '+esc(bieterName(b))+'">'+esc(bieterName(b))+'</button>'+
    (b.produkt?'<span class="kv-produkt">'+esc(b.produkt)+'</span>':'')+
    '<span class="meta">'+esc(art+(d?' vom '+d:''))+(edit?' · im Angebot '+(b.brutto?'brutto':'netto'):'')+'</span>'+
    (zusatz?'<span class="meta">'+esc(zusatz)+'</span>':'')+'</div></th>';
}
function kobeKopf(){
  if(!kobe)return '<div class="kv-bieter-kopf"><strong>Kostenberechnung</strong><span class="meta">'+(kobeListe.length?'nicht geladen':'keine im Office; Werte von Hand, netto')+'</span></div>';
  return '<div class="kv-bieter-kopf"><a href="./kostenberechnung.html?id='+encodeURIComponent(kobe.id)+'" target="_blank" rel="noopener noreferrer"><strong>Kostenberechnung</strong></a>'+
    '<span class="meta">'+esc(String(kobe.phase||'').replace('LPH','LPH '))+' · live · Bezug</span></div>';
}
function zeileHtml(z){
  const q=st.zeilen.find(x=>x.id===z.id),edit=bearbeiten();
  const titel=edit?'<textarea rows="1" data-k="z:'+esc(z.id)+':titel" data-feld="ztitel" data-z="'+esc(z.id)+'" aria-label="Teilleistung" placeholder="Teilleistung">'+esc(q.titel)+'</textarea>':
    '<span class="kv-titel">'+esc(q.titel||'Teilleistung')+'</span>';
  // Lange Notizen (etwa die Prüfung vom 30.11.) zuerst in zwei Zeilen; «mehr» zeigt sie ganz.
  const lang=String(q.notiz||'').length>150,offen=edit||ui.notizOffen.has(z.id);
  const notiz=q.notiz?'<p class="kv-notiz'+(offen?' offen':'')+'">'+esc(q.notiz)+'</p>'+
    (lang&&!edit?'<button type="button" class="link kv-notiz-mehr kv-noprint" data-act="notiz" data-z="'+esc(z.id)+'" aria-expanded="'+offen+'">'+(offen?'weniger':'mehr')+'</button>':''):'';
  return '<tr><td class="kv-erste"><div class="kv-zeile-titel">'+titel+'<button type="button" class="btn btn-quiet kv-mehr" data-act="zeile" data-z="'+esc(z.id)+'" aria-label="Details zu '+esc(q.titel||'Teilleistung')+'" title="Details, Kostenberechnung, übernehmen">⋯</button></div>'+
    notiz+(q.uebernommen?'<p class="meta"><span class="chip chip-src">übernommen: '+esc(bieterName(st.bieter.find(b=>b.id===q.uebernommen.bieter)))+'</span></p>':'')+'</td>'+
    st.bieter.map(b=>edit?zelleBearbeiten(z,q,b):zelleLesen(z,q,b)).join('')+'<td class="kv-kobe">'+kobeZelle(z,q)+'</td></tr>';
}
// Lesen: ein Betrag je Zelle, für alle Bieter in derselben Sicht (netto oder brutto); der günstigste der Zeile farbig
// hinterlegt und fett, darunter die Abweichung zur Kostenberechnung, der Stand (wenn nicht «angeboten») und der Umfang.
function zelleLesen(z,q,b){
  const w=z.werte[b.id],s=ui.sicht,st0=w.status;
  const guenstig=z.guenstigster===b.id,auff=z.auffaellig.includes(b.id),aus=st0==='nicht_angeboten'||st0==='nicht_vergleichbar';
  let haupt;
  if(st0==='nicht_angeboten')haupt='<span class="kv-ohne">nicht angeboten</span>';
  else if(w.wert)haupt='<span class="kv-betrag">'+euro(w.wert[s])+'</span>';
  else if(st0==='nicht_vergleichbar'&&w.eingegeben!==null)haupt='<span class="kv-betrag">'+euro(w.eingegeben)+'</span>';
  else haupt='<span class="kv-ohne">'+(st0==='nachfragen'?'kein Betrag':'offen')+'</span>';
  const marken=[auff?'<span class="kv-m kv-m-att" title="weniger als die Hälfte oder mehr als das Doppelte der übrigen Werte">auffällig</span>':'',
    st0==='teilweise'?'<span class="kv-m">teilweise</span>':'',st0==='nachfragen'?'<span class="kv-m kv-m-frage">nachfragen</span>':'',
    st0==='nicht_vergleichbar'?'<span class="kv-m">nicht vergleichbar</span>':''].join('');
  // Ein Teilangebot (etwa nur Mehrkosten) wird nicht gegen die ganze Leistung der Kostenberechnung gerechnet.
  const k=z.kobe.wert?.[s],p=w.wert&&!aus&&st0!=='teilweise'&&k&&k>0n?prozentZu(w.wert[s],k):null;
  const delta=p===null?'':'<span class="kv-delta">'+esc(prozent(p))+' zur Kostenberechnung</span>';
  const titel=bieterName(b)+(b.brutto!==(s==='brutto')&&w.eingegeben!==null?' · im Angebot '+euro(w.eingegeben)+' '+(b.brutto?'brutto':'netto'):'');
  return '<td class="kv-z'+(guenstig?' ist-guenstig':'')+(auff?' ist-auffaellig':'')+(aus?' ist-aus':'')+'" title="'+esc(titel)+'"><div class="kv-lese">'+haupt+
    (guenstig?'<span class="vh">günstigster Betrag der Zeile</span>':'')+(marken?'<span class="kv-marken">'+marken+'</span>':'')+delta+
    (w.umfang?'<span class="kv-umfang">'+esc(w.umfang)+'</span>':'')+'</div></td>';
}
function zelleBearbeiten(z,q,b){
  const w=z.werte[b.id],roh=q.werte[b.id]||{betrag:'',umfang:'',status:''};
  const guenstig=z.guenstigster===b.id,auff=z.auffaellig.includes(b.id),aus=w.status==='nicht_angeboten'||w.status==='nicht_vergleichbar';
  const cls='kv-zelle'+(guenstig?' ist-guenstig':'')+(auff?' ist-auffaellig':'')+(aus?' ist-aus':'');
  const eigen=b.brutto?'brutto':'netto';
  const umgerechnet=w.wert&&eigen!==ui.sicht?'<div class="kv-umgerechnet">'+euro(w.wert[ui.sicht])+' '+sichtText()+'</div>':'';
  const chips=[guenstig?'<span class="chip chip-guenstig">günstigster</span>':'',auff?'<span class="chip chip-att" title="weniger als die Hälfte oder mehr als das Doppelte der übrigen Werte">auffällig</span>':'',
    w.status==='nachfragen'?'<span class="chip chip-frage">nachfragen</span>':'',w.offen&&roh.status===''?'<span class="chip chip-mute">offen</span>':''].join('');
  const key='w:'+z.id+':'+b.id+':';
  const status='<select data-k="'+key+'status" data-feld="status" data-z="'+esc(z.id)+'" data-b="'+esc(b.id)+'" aria-label="Stand">'+
    Object.entries(K.STATUS).map(([v,l])=>'<option value="'+v+'"'+(roh.status===v?' selected':'')+'>'+esc(l)+'</option>').join('')+'</select>';
  return '<td><div class="'+cls+'"><input type="text" inputmode="decimal" autocomplete="off" data-k="'+key+'betrag" data-feld="betrag" data-z="'+esc(z.id)+'" data-b="'+esc(b.id)+'"'+
    ' value="'+esc(fmtEingabe(roh.betrag))+'" placeholder="€ '+eigen+'" aria-label="'+esc(bieterName(b)+', '+(q.titel||'Teilleistung')+', Betrag '+eigen)+'">'+umgerechnet+status+
    '<textarea rows="1" data-k="'+key+'umfang" data-feld="umfang" data-z="'+esc(z.id)+'" data-b="'+esc(b.id)+'" placeholder="Umfang, Hinweis" aria-label="Umfang">'+esc(roh.umfang)+'</textarea>'+
    '<div class="kv-chips">'+chips+'</div></div></td>';
}
function kobeZelle(z,q){
  const k=z.kobe,verkn=q.kobe.positionen.length+q.kobe.kgs.length,edit=bearbeiten();
  const was=q.kobe.kgs.length?'KG '+q.kobe.kgs.join(', '):'';
  const pos=q.kobe.positionen.length?q.kobe.positionen.length+(q.kobe.positionen.length===1?' Position':' Positionen'):'';
  let wert,info;
  if(k.wert){wert='<span class="big-num">'+euro(k.wert[ui.sicht])+'</span>';info=k.quelle==='manuell'?'von Hand, netto eingetragen':[was,pos].filter(Boolean).join(' · ')}
  else if(verkn&&!kobe){wert='<span class="meta">–</span>';info='Kostenberechnung nicht geladen'}
  // Verknüpft, aber ohne Betrag dort: sagen, warum (statt 0,00 €).
  else if(verkn){wert='<span class="meta">–</span>';info=[was,pos].filter(Boolean).join(' · ')+' · '+(k.entfaellt?'entfällt in der Kostenberechnung':'dort noch ohne Betrag')}
  else{wert='<span class="meta">–</span>';info='nicht verknüpft'}
  return '<div class="kv-kobe-wert">'+wert+'<span class="meta">'+esc(info)+(k.fehlt?.length?' · '+k.fehlt.length+' fehlt':'')+'</span>'+
    (edit?'<button type="button" class="link kv-noprint" data-act="zeile" data-z="'+esc(z.id)+'">'+(verkn||k.quelle==='manuell'?'Verknüpfung':'Verknüpfen')+'</button>':'')+'</div>';
}
function summen(){
  const s=ui.sicht,nachlass=st.bieter.some(b=>b.nachlass),skonto=st.bieter.some(b=>b.skonto),hatWeitere=st.zeilen.some(z=>z.gruppe==='weitere');
  const zelle=inhalt=>'<td><div class="kv-summe">'+inhalt+'</div></td>';
  const rk=rechnung.kobe;
  // Ohne einen einzigen Wert der Kostenberechnung steht dort ein Strich, nicht 0,00 €.
  const kobeLeer=!rechnung.zeilen.some(z=>z.kobe?.wert);
  const kobeZ=inhalt=>'<td class="kv-kobe"><div class="kv-summe">'+(kobeLeer?'<span class="meta">–</span>':inhalt)+'</div></td>';
  const vergleichbar='<tr'+(nachlass?'':' class="kv-wertung"')+'><td class="kv-erste">'+(nachlass?'Vergleichbare Leistungen':'Vergleichbare Leistungen · Wertung')+'</td>'+
    st.bieter.map(b=>{const x=rechnung.bieter[b.id];
      return zelle('<span class="num">'+euro(x.vergleichbar[s])+'</span>'+(x.vollstaendig?'':'<span class="meta att">unvollständig: '+x.fehltVergleichbar+(x.fehltVergleichbar===1?' Zeile':' Zeilen')+' ohne Betrag</span>')+
        (nachlass?'':abweichungHtml(b)))}).join('')+
    kobeZ('<span class="num">'+euro(rk.vergleichbar[s])+'</span>'+(rk.vollstaendig||!st.zeilen.some(z=>z.gruppe==='vergleichbar')?'':'<span class="meta">'+rk.fehltVergleichbar+(rk.fehltVergleichbar===1?' Zeile':' Zeilen')+' ohne Wert</span>'))+'</tr>';
  // Ohne vergleichbare Zeilen (etwa ein Vergleich je Raum) gibt es keine Wertung: nur weitere Leistungen und die Gesamtsumme.
  const hatVgl=st.zeilen.some(z=>z.gruppe==='vergleichbar');
  let h=hatVgl?vergleichbar:'';
  if(nachlass&&hatVgl){
    h+='<tr><td class="kv-erste">Nachlass</td>'+st.bieter.map(b=>{const x=rechnung.bieter[b.id];
      return zelle(b.nachlass?'<span class="num">− '+euro(x.nachlassVgl[s])+'</span><span class="meta">'+esc(fmtProzent(b.nachlass))+' %</span>':'<span class="meta">–</span>')}).join('')+'<td class="kv-kobe"></td></tr>';
    h+='<tr class="kv-wertung"><td class="kv-erste">Wertung (vergleichbar, nach Nachlass)</td>'+st.bieter.map(b=>{const x=rechnung.bieter[b.id];
      return zelle('<span class="num">'+euro(x.wertung[s])+'</span>'+abweichungHtml(b))}).join('')+kobeZ('<span class="num">'+euro(rk.vergleichbar[s])+'</span>')+'</tr>';
  }
  // Wer keine der weiteren Leistungen anbietet, hat dort einen Strich (0,00 € sähe nach «kostenlos» aus).
  const bietetWeitere=b=>rechnung.zeilen.some(z=>z.gruppe==='weitere'&&z.werte[b.id]?.wert);
  const kobeWeitere=rechnung.zeilen.some(z=>z.gruppe==='weitere'&&z.kobe?.wert);
  if(hatWeitere)h+='<tr><td class="kv-erste">Weitere Leistungen</td>'+st.bieter.map(b=>zelle(bietetWeitere(b)?'<span class="num">'+euro(rechnung.bieter[b.id].weitere[s])+'</span>':'<span class="meta">–</span>')).join('')+
    kobeZ(kobeWeitere?'<span class="num">'+euro(rk.weitere[s])+'</span>':'<span class="meta">–</span>')+'</tr>';
  h+='<tr class="kv-gesamt"><td class="kv-erste">Gesamtsumme'+(nachlass?' nach Nachlass':'')+'</td>'+st.bieter.map(b=>{const x=rechnung.bieter[b.id];
    return zelle('<span class="num">'+euro(x.gesamtNach[s])+'</span><span class="meta">'+x.angeboten+' von '+st.zeilen.length+' Teilleistungen angeboten</span>')}).join('')+
    kobeZ('<span class="num">'+euro(rk.gesamt[s])+'</span>')+'</tr>';
  if(skonto)h+='<tr><td class="kv-erste">Mit Skonto</td>'+st.bieter.map(b=>{const x=rechnung.bieter[b.id];
    return zelle(b.skonto?'<span class="num">'+euro(x.gesamtNach[s]-x.skonto[s])+'</span><span class="meta">'+esc(fmtProzent(b.skonto))+' % Skonto, wenn fristgerecht gezahlt</span>':'<span class="meta">–</span>')}).join('')+'<td class="kv-kobe"></td></tr>';
  return h;
}
function abweichungHtml(b){
  const a=rechnung.abweichung[b.id]?.[ui.sicht];if(!a)return '';
  const teile=[];
  if(a.zumGuenstigsten&&st.bieter.length>1)teile.push(a.zumGuenstigsten.cent===0n?'<span class="chip chip-guenstig">günstigster</span>':
    '<span class="meta">'+esc(prozent(a.zumGuenstigsten.prozent))+' ('+esc(R.euro(a.zumGuenstigsten.cent,{vorzeichen:true}))+') zum günstigsten</span>');
  if(a.zurKobe)teile.push('<span class="meta">'+esc(prozent(a.zurKobe.prozent))+' zur Kostenberechnung'+(a.zurKobe.kobeVollstaendig?'':' (unvollständig)')+'</span>');
  return teile.join('');
}

// ---------- Unter der Tabelle: Vergabevorschlag und Stände ----------
function unten(){
  const v=st.vergabe;
  const bieter='<select data-feld="vergabe-bieter" data-k="vergabe-bieter"'+(kannBearbeiten?'':' disabled')+' aria-label="Empfohlener Bieter"><option value="">Noch offen</option>'+
    st.bieter.map(b=>'<option value="'+esc(b.id)+'"'+(v.bieter===b.id?' selected':'')+'>'+esc(bieterName(b))+'</option>').join('')+'</select>';
  const vergabe='<section class="card kv-vergabe"><h2>Vergabevorschlag</h2><div class="kv-vergabe-kopf"><span class="meta">Empfehlung</span>'+bieter+
    (kannBearbeiten?'<button type="button" class="btn kv-noprint" data-act="assistent-vergabe">Mit dem Assistenten entwerfen</button>':'')+'</div>'+
    (kannBearbeiten?'<textarea data-k="vergabe-text" data-feld="vergabe-text" placeholder="Begründung: vergleichbare Leistungen, Abweichungen im Umfang, offene Fragen, Empfehlung.">'+esc(v.text)+'</textarea>':
      '<p class="meta">'+(v.text?esc(v.text).replace(/\n/g,'<br>'):'Noch kein Vergabevorschlag.')+'</p>')+'</section>';
  const staende='<section class="card kv-staende-karte"><h2>Stände</h2>'+(ui.staende===null?'<p class="meta">Wird geladen …</p>':
    ui.staende.length?'<ul class="kv-staende">'+ui.staende.map(x=>'<li><span>'+esc(x.label)+'<br><span class="meta">'+esc(datum(x.created_at))+' · Revision '+esc(x.server_revision)+'</span></span>'+
      (kannBearbeiten?'<button type="button" class="link" data-act="stand-zurueck" data-id="'+esc(x.id)+'">Wiederherstellen</button>':'')+'</li>').join('')+'</ul>':
    '<p class="meta">Noch kein Stand festgehalten. Ein Stand vor dem Bietergespräch und einer vor der Vergabe machen später nachvollziehbar, was sich geändert hat.</p>')+'</section>';
  return '<div class="kv-unten">'+vergabe+staende+'</div>';
}

// ---------- Seitenleiste ----------
function panel(){
  if(!ui.panel)return '';
  const inhalt=ui.panel.art==='bieter'?bieterPanel(st.bieter.find(b=>b.id===ui.panel.id)):zeilePanel(st.zeilen.find(z=>z.id===ui.panel.id));
  if(!inhalt){ui.panel=null;return ''}
  return '<aside class="inspektor" aria-label="Details"><div class="inspektor-kopf"><strong>'+(ui.panel.art==='bieter'?'Bieter':'Teilleistung')+'</strong>'+
    '<button type="button" class="inspektor-zu" data-act="panel-zu" aria-label="Schließen">×</button></div><div class="panel">'+inhalt+'</div></aside>';
}
function bieterPanel(b){
  if(!b)return '';
  const dis=kannBearbeiten?'':' disabled';
  return '<h2>'+esc(bieterName(b))+'</h2><div class="form">'+
    '<label class="feld">Firma<input data-k="b:'+esc(b.id)+':name" data-feld="b-name" data-b="'+esc(b.id)+'" value="'+esc(b.name)+'" maxlength="120"'+dis+'></label>'+
    '<label class="feld">Produkt, Fabrikat<input data-k="b:'+esc(b.id)+':produkt" data-feld="b-produkt" data-b="'+esc(b.id)+'" value="'+esc(b.produkt)+'" maxlength="120" placeholder="z. B. Fabrikat der Fenster, wenn der Bieter es nicht selbst herstellt"'+dis+'></label>'+
    '<div class="two"><label class="feld">Datum des Angebots<input type="date" data-k="b:'+esc(b.id)+':angebot" data-feld="b-angebot" data-b="'+esc(b.id)+'" value="'+esc(b.angebot)+'"'+dis+'></label>'+
    '<label class="feld">Art<select data-k="b:'+esc(b.id)+':art" data-feld="b-art" data-b="'+esc(b.id)+'"'+dis+'>'+Object.entries(K.ARTEN).map(([v,l])=>'<option value="'+v+'"'+(b.art===v?' selected':'')+'>'+esc(l)+'</option>').join('')+'</select></label></div>'+
    '<label class="check"><input type="checkbox" data-feld="b-brutto" data-b="'+esc(b.id)+'"'+(b.brutto?' checked':'')+dis+'> Beträge enthalten die Umsatzsteuer (wie im Angebot)</label>'+
    '<div class="two"><label class="feld">Nachlass in %<input inputmode="decimal" data-k="b:'+esc(b.id)+':nachlass" data-feld="b-nachlass" data-b="'+esc(b.id)+'" value="'+esc(fmtProzent(b.nachlass))+'" placeholder="0"'+dis+'></label>'+
    '<label class="feld">Skonto in %<input inputmode="decimal" data-k="b:'+esc(b.id)+':skonto" data-feld="b-skonto" data-b="'+esc(b.id)+'" value="'+esc(fmtProzent(b.skonto))+'" placeholder="0"'+dis+'></label></div>'+
    '<label class="feld">Notiz<textarea data-k="b:'+esc(b.id)+':notiz" data-feld="b-notiz" data-b="'+esc(b.id)+'" placeholder="Ansprechpartner, Gültigkeit, Bedingungen"'+dis+'>'+esc(b.notiz)+'</textarea></label>'+
    '<p class="meta">Der Nachlass gilt für alle Beträge des Bieters und zählt in der Wertung; Skonto steht nur als Hinweis darunter, weil er von der Zahlung abhängt.</p>'+
    (kannBearbeiten?'<p class="sec"><button type="button" class="btn btn-danger" data-act="bieter-weg" data-b="'+esc(b.id)+'">Bieter entfernen</button></p>':'')+'</div>';
}
function zeilePanel(z){
  if(!z)return '';
  const r=rechnung.zeilen.find(x=>x.id===z.id),dis=kannBearbeiten?'':' disabled';
  const gruppe='<div class="seg" role="group" aria-label="Gruppe">'+Object.entries(K.GRUPPEN).map(([v,l])=>'<button type="button" data-act="gruppe" data-z="'+esc(z.id)+'" data-gruppe="'+v+'" aria-pressed="'+(z.gruppe===v)+'"'+dis+'>'+(v==='vergleichbar'?'vergleichbar':'weitere')+'</button>').join('')+'</div>';
  let h='<h2>'+esc(z.titel||'Teilleistung')+'</h2><div class="form">'+gruppe+
    '<p class="meta">«Vergleichbar» zählt in die Wertung; was nicht alle Bieter anbieten oder im Umfang verschieden ist, gehört zu «weitere».</p>'+
    '<label class="feld">Notiz<textarea data-k="zn:'+esc(z.id)+'" data-feld="znotiz" data-z="'+esc(z.id)+'" placeholder="Was zur Teilleistung gehört"'+dis+'>'+esc(z.notiz)+'</textarea></label></div>';
  h+='<div class="kv-abschnitt"><h3 class="lib">Kostenberechnung</h3>'+verknuepfung(z,r)+'</div>';
  h+='<div class="kv-abschnitt"><h3 class="lib">In die Kostenberechnung übernehmen</h3>'+uebernahmeHtml(z,r)+'</div>';
  if(kannBearbeiten)h+='<div class="kv-abschnitt kv-knoepfe"><button type="button" class="btn" data-act="hoch" data-z="'+esc(z.id)+'">Nach oben</button>'+
    '<button type="button" class="btn" data-act="runter" data-z="'+esc(z.id)+'">Nach unten</button><button type="button" class="btn btn-danger" data-act="zeile-weg" data-z="'+esc(z.id)+'">Teilleistung löschen</button></div>';
  return h;
}
function verknuepfung(z,r){
  if(!kobe){
    return (kobeListe.length?'<p class="meta">Die Kostenberechnung ist gerade nicht lesbar.</p>':'<p class="meta">Für dieses Projekt gibt es keine Kostenberechnung im Office. Den Wert können Sie von Hand eintragen (netto):</p>')+
      '<label class="feld">Kostenberechnung netto<input inputmode="decimal" data-k="zk:'+esc(z.id)+'" data-feld="kobe-betrag" data-z="'+esc(z.id)+'" value="'+esc(fmtEingabe(z.kobe.betrag))+'"'+(kannBearbeiten?'':' disabled')+'></label>';
  }
  const calc=(()=>{try{return R.berechne(kobe.state)}catch{return null}})();
  if(!calc)return '<p class="meta att">Die Kostenberechnung ist nicht lesbar.</p>';
  const ergebnis=new Map(calc.positionen.map(x=>[x.id,x]));
  const filter=ui.suche.trim().toLowerCase();
  const kgs=new Set(z.kobe.kgs),pos=new Set(z.kobe.positionen);
  const katalog=(kobe.state.katalog||[]).filter(k=>R.ebene(String(k.kg))>=2);
  const posJe=new Map();
  for(const p of kobe.state.positionen||[]){const kg=String(p.kg||'');if(!posJe.has(kg))posJe.set(kg,[]);posJe.get(kg).push(p)}
  const dis=kannBearbeiten?'':' disabled';
  let liste='';
  for(const k of katalog){
    const kg=String(k.kg),n=calc.knoten.get(kg),eigene=posJe.get(kg)||[];
    const treffer=!filter||(kg+' '+(k.titel||'')).toLowerCase().includes(filter)||eigene.some(p=>String(p.titel||'').toLowerCase().includes(filter));
    if(!treffer||!(n&&(n.bekanntCent>0n||n.anzahl>0))&&!kgs.has(kg))continue;
    liste+='<label class="'+(R.ebene(kg)===2?'kg2':'kg3')+'"><input type="checkbox" data-feld="link-kg" data-z="'+esc(z.id)+'" value="'+esc(kg)+'"'+(kgs.has(kg)?' checked':'')+dis+'>'+
      '<span>KG '+esc(kg)+' '+esc(k.titel||'')+'</span><span class="num">'+euro(n?.bekanntCent??0n)+'</span></label>';
    if(R.ebene(kg)===3&&(filter||kgs.has(kg)||eigene.some(p=>pos.has(p.id))||eigene.length<=6))for(const p of eigene){
      if(filter&&!String(p.titel||'').toLowerCase().includes(filter)&&!(kg+' '+(k.titel||'')).toLowerCase().includes(filter))continue;
      const e=ergebnis.get(p.id),aus=p.status==='entfaellt',a=R.aufteilungVon(kobe.state,p.id),erster=a&&R.ersterTeil(kobe.state,a)?.id===p.id;
      // Aufgeteilt auf mehrere Kostengruppen: Der erste Teil steht für das Ganze, die anderen für sich.
      const summe=erster?a.teile.reduce((x,t)=>{const y=ergebnis.get(t.position);return x+(y&&!y.ausgeschlossen&&y.status!=='entfaellt'?y.betragCent??0n:0n)},0n):e?.betragCent;
      liste+='<label class="pos'+(aus?' aus':'')+'"><input type="checkbox" data-feld="link-pos" data-z="'+esc(z.id)+'" value="'+esc(p.id)+'"'+(pos.has(p.id)?' checked':'')+(kgs.has(kg)?' disabled':dis)+'>'+
        '<span>'+esc(p.titel||'Position')+(a?esc(erster?' (ganz, auch KG '+a.teile.slice(1).map(t=>(kobe.state.positionen||[]).find(x=>x.id===t.position)?.kg).filter(Boolean).join(', ')+')':' (nur dieser Teil)'):'')+'</span><span class="num">'+(summe!==null&&summe!==undefined?euro(summe):'–')+'</span></label>';
    }
  }
  const wahl=kobeListe.length>1?'<label class="feld">Kostenberechnung<select data-feld="kobe-wahl"'+dis+'>'+kobeListe.map(x=>'<option value="'+esc(x.id)+'"'+(x.id===kobe.id?' selected':'')+'>'+
    esc(String(x.phase||'').replace('LPH','LPH ')+' · Stand '+datum(x.updated_at))+'</option>').join('')+'</select></label>':'';
  return wahl+'<p class="meta">Netto, mit dem aktuellen Stand der Kostenberechnung: <strong>'+(r?.kobe?.wert?euro(r.kobe.wert.netto):'–')+'</strong>. Eine Kostengruppe zählt mit allem darunter; einzelne Positionen, wenn nur ein Teil passt.</p>'+
    '<label class="feld">Suchen<input type="search" data-k="suche" data-feld="suche" value="'+esc(ui.suche)+'" placeholder="z. B. Außenwand, 331, Gerüst" autocomplete="off"></label>'+
    '<div class="kv-baum">'+(liste||'<p class="meta" style="padding:10px">Nichts gefunden.</p>')+'</div>';
}
function uebernahmeHtml(z,r){
  if(!kobe)return '<p class="meta">Erst mit einer Kostenberechnung des Projekts möglich.</p>';
  const verkn=z.kobe.kgs.length+z.kobe.positionen.length>0;
  if(z.uebernommen){const b=st.bieter.find(x=>x.id===z.uebernommen.bieter);
    return '<p class="meta"><span class="chip chip-src">übernommen</span> '+esc(bieterName(b))+' am '+esc(K.deDatum(z.uebernommen.am))+', '+euro(K.betragText(z.uebernommen.betrag)?R.centAusMikro(R.mikro(z.uebernommen.betrag)):null)+' netto. Rückgängig über die Stände der Kostenberechnung.</p>';}
  const kandidaten=st.bieter.filter(b=>r?.werte[b.id]?.nutzbar);
  if(!verkn)return '<p class="meta">Erst die Teilleistung oben mit der Kostenberechnung verknüpfen.</p>';
  if(!kandidaten.length)return '<p class="meta">Kein Bieter hat für diese Teilleistung einen Betrag.</p>';
  if(!kandidaten.some(b=>b.id===ui.uebernahme))ui.uebernahme=r.guenstigster&&kandidaten.some(b=>b.id===r.guenstigster)?r.guenstigster:kandidaten[0].id;
  return '<p class="meta">Der Betrag wird in der Kostenberechnung eine Position mit Herkunft «Angebot» (Firma und Datum), netto; was bisher verknüpft war, bleibt sichtbar, zählt aber nicht mehr.</p>'+
    '<div class="kv-uebernahme" role="radiogroup" aria-label="Bieter">'+kandidaten.map(b=>'<label><span><input type="radio" name="kvUebernahme" data-feld="uebernahme" value="'+esc(b.id)+'"'+(ui.uebernahme===b.id?' checked':'')+'> '+esc(bieterName(b))+'</span>'+
      '<span class="num">'+euro(r.werte[b.id].wert.netto)+' netto</span></label>').join('')+'</div>'+
    (kannBearbeiten?'<p><button type="button" class="btn btn-primary" data-act="uebernehmen" data-z="'+esc(z.id)+'">In die Kostenberechnung übernehmen</button></p>':'');
}

// ---------- Ereignisse ----------
root.addEventListener('click',ev=>{
  const el=ev.target.closest('[data-act]');if(!el||!root.contains(el))return;
  const a=el.dataset.act,z=el.dataset.z,b=el.dataset.b;
  if(a==='neu'){dialogNeu(null);return}
  if(a==='sicht'){ui.sicht=el.dataset.sicht==='netto'?'netto':'brutto';try{localStorage.setItem(PREFS_KEY,JSON.stringify({sicht:ui.sicht}))}catch{}render();return}
  if(a==='meldung-weg'){ui.meldung='';render();return}
  if(a==='neu-laden'){location.reload();return}
  if(a==='sichern'){sichernAlsDatei();return}
  if(a==='excel'){exportExcel();return}
  if(a==='drucken'){window.print();return}
  if(a==='panel-zu'){ui.panel=null;ui.suche='';render();return}
  if(a==='notiz'){ui.notizOffen.has(z)?ui.notizOffen.delete(z):ui.notizOffen.add(z);render();return}
  if(a==='bieter'){ui.panel={art:'bieter',id:b};render();return}
  // Je Zeile neu: vorgewählt ist dort der günstigste Bieter, nicht der der zuletzt geöffneten Zeile.
  if(a==='zeile'){ui.panel={art:'zeile',id:z};ui.suche='';ui.uebernahme='';render();return}
  if(a==='assistent'||a==='assistent-vergabe'){assistent?.oeffnen?.(a==='assistent-vergabe'?'vergabe':'');return}
  if(!kannBearbeiten)return;
  if(a==='bearbeiten'){ui.bearbeiten=!ui.bearbeiten;render();return}
  if(a==='bieter-neu'){ui.bearbeiten=true;try{const id=K.bieterHinzu(st,{});ui.panel={art:'bieter',id};geaendert();render();setTimeout(()=>root.querySelector('[data-feld="b-name"]')?.focus(),0)}catch(e){ui.meldung=e.message;render()}return}
  if(a==='zeile-neu'){ui.bearbeiten=true;try{const id=K.zeileHinzu(st,{gruppe:el.dataset.gruppe||'vergleichbar'});geaendert();render();setTimeout(()=>root.querySelector('[data-k="z:'+CSS.escape(id)+':titel"]')?.focus(),0)}catch(e){ui.meldung=e.message;render()}return}
  if(a==='gruppe'){const q=st.zeilen.find(x=>x.id===z);if(q){q.gruppe=el.dataset.gruppe;geaendert();render()}return}
  if(a==='hoch'||a==='runter'){if(K.zeileVerschieben(st,z,a==='hoch'?-1:1)){geaendert();render()}return}
  if(a==='zeile-weg'){bestaetigen('Teilleistung löschen?','Die Zeile mit allen Beträgen und Notizen wird entfernt. Ein festgehaltener Stand bleibt, wie er war.','Löschen',()=>{K.zeileEntfernen(st,z);ui.panel=null;geaendert();render()});return}
  if(a==='bieter-weg'){const x=st.bieter.find(y=>y.id===b);bestaetigen(bieterName(x)+' entfernen?','Alle Beträge dieses Bieters werden entfernt. Ein festgehaltener Stand bleibt, wie er war.','Entfernen',()=>{K.bieterEntfernen(st,b);ui.panel=null;geaendert();render()});return}
  if(a==='uebernehmen'){void uebernehmen(z,ui.uebernahme);return}
  if(a==='stand'){dialogStand();return}
  if(a==='stand-zurueck'){standZurueck(el.dataset.id);return}
});
// Zahlen, Texte und Auswahl: in den Stand, gespeichert verzögert; neu gezeichnet erst, wenn der Fokus weitergegangen ist.
root.addEventListener('change',ev=>{
  const el=ev.target,f=el.dataset?.feld;if(!f)return;
  if(f==='suche')return;
  if(f==='uebernahme'){ui.uebernahme=el.value;return}
  if(f==='kobe-wahl'){st.kostenberechnung=el.value;geaendert();void ladeKobe().then(render);return}
  if(!kannBearbeiten)return;
  const z=st.zeilen.find(x=>x.id===el.dataset.z),b=st.bieter.find(x=>x.id===el.dataset.b);
  const w=()=>{if(!z.werte[b.id])z.werte[b.id]={betrag:'',umfang:'',status:''};return z.werte[b.id]};
  if(f==='titel'){const t=el.value.trim();if(t){st.titel=t.slice(0,160)}else el.value=st.titel}
  else if(f==='ztitel'&&z)z.titel=el.value.trim().slice(0,160);
  else if(f==='znotiz'&&z)z.notiz=el.value.trim().slice(0,2000);
  else if(f==='betrag'&&z&&b){
    const d=K.eingabe(el.value,R);
    if(d===null){ui.meldung='«'+el.value+'» ist kein Betrag. Bitte deutsch schreiben, etwa 12.345,67.';el.value=fmtEingabe(w().betrag);planeRender();return}
    w().betrag=d;
    // Ein Betrag zu «nicht angeboten» macht die Zelle wieder zu einem Angebot.
    if(d&&w().status==='nicht_angeboten')w().status='';
  }
  else if(f==='status'&&z&&b)w().status=K.STATUS[el.value]!==undefined?el.value:'';
  else if(f==='umfang'&&z&&b)w().umfang=el.value.trim().slice(0,600);
  else if(f==='kobe-betrag'&&z){const d=K.eingabe(el.value,R);if(d===null){ui.meldung='Bitte einen Betrag in Euro eingeben.';planeRender();return}z.kobe.betrag=d}
  else if(f==='link-kg'&&z){const s=new Set(z.kobe.kgs);if(el.checked)s.add(el.value);else s.delete(el.value);z.kobe.kgs=[...s].sort();
    // Positionen unter einer verknüpften Kostengruppe zählen schon mit.
    z.kobe.positionen=z.kobe.positionen.filter(id=>{const p=(kobe?.state?.positionen||[]).find(x=>x.id===id);return !p||!z.kobe.kgs.some(kg=>String(p.kg)===kg||R.liegtUnter(String(p.kg),kg))})}
  else if(f==='link-pos'&&z){const s=new Set(z.kobe.positionen);if(el.checked)s.add(el.value);else s.delete(el.value);z.kobe.positionen=[...s]}
  else if(f==='b-name'&&b)b.name=el.value.trim().slice(0,120);
  else if(f==='b-produkt'&&b)b.produkt=el.value.trim().slice(0,120);
  else if(f==='b-angebot'&&b)b.angebot=/^\d{4}-\d{2}-\d{2}$/.test(el.value)?el.value:'';
  else if(f==='b-art'&&b)b.art=K.ARTEN[el.value]?el.value:'angebot';
  else if(f==='b-brutto'&&b)b.brutto=el.checked;
  else if((f==='b-nachlass'||f==='b-skonto')&&b){
    const d=K.eingabe(el.value,R),p=d?K.prozentText(d):'';
    if(d===null||(d&&!p)){ui.meldung='Bitte einen Prozentwert zwischen 0 und 99 eingeben, etwa 3 oder 2,5.';planeRender();return}
    b[f==='b-nachlass'?'nachlass':'skonto']=p;
  }
  else if(f==='b-notiz'&&b)b.notiz=el.value.trim().slice(0,2000);
  else if(f==='vergabe-bieter')st.vergabe.bieter=st.bieter.some(x=>x.id===el.value)?el.value:'';
  else if(f==='vergabe-text')st.vergabe.text=el.value.slice(0,8000);
  else return;
  geaendert();planeRender();
});
root.addEventListener('input',ev=>{
  const el=ev.target;
  if(el.matches?.('textarea'))hoehe(el);
  if(el.dataset?.feld==='suche'){ui.suche=el.value;planeRender()}
});
document.addEventListener('keydown',ev=>{
  if(ev.key==='Escape'&&ui.panel&&!dialog.open&&!ev.isComposing){ui.panel=null;render()}
  // Enter im Betrag springt zum Betrag darunter (wie in einer Tabelle).
  if(ev.key==='Enter'&&ev.target?.dataset?.feld==='betrag'){ev.preventDefault();
    const alle=[...root.querySelectorAll('[data-feld="betrag"][data-b="'+CSS.escape(ev.target.dataset.b)+'"]')];
    const i=alle.indexOf(ev.target);(alle[i+1]||ev.target).focus();if(!alle[i+1])ev.target.blur()}
});

// ---------- Dialoge ----------
function bestaetigen(titel,text,knopf,weiter){
  dialog.innerHTML='<form class="dlg" method="dialog"><h2>'+esc(titel)+'</h2><p class="meta">'+esc(text)+'</p>'+
    '<div class="dlg-actions"><button type="button" class="btn" data-dlg="nein">Abbrechen</button><button type="submit" class="btn btn-primary">'+esc(knopf)+'</button></div></form>';
  const f=dialog.querySelector('form');
  f.querySelector('[data-dlg="nein"]').onclick=()=>dialog.close();
  f.onsubmit=ev=>{ev.preventDefault();dialog.close();weiter()};
  dialog.showModal();
}
function dialogStand(){
  dialog.innerHTML='<form class="dlg" method="dialog"><h2>Stand festhalten</h2><label class="feld">Bezeichnung<input name="label" maxlength="160" required value="Stand '+esc(datum(new Date().toISOString()))+'"></label>'+
    '<p class="meta">Etwa «vor dem Bietergespräch» oder «Vergabevorschlag an den Bauherrn». Der Stand bleibt, wie er ist; wiederherstellen geht jederzeit.</p>'+
    '<div class="dlg-actions"><button type="button" class="btn" data-dlg="nein">Abbrechen</button><button type="submit" class="btn btn-primary">Festhalten</button></div></form>';
  const f=dialog.querySelector('form');
  f.querySelector('[data-dlg="nein"]').onclick=()=>dialog.close();
  f.onsubmit=async ev=>{ev.preventDefault();const label=f.elements.label.value.trim();if(!label)return;dialog.close();
    await speichernJetzt();if(konflikt)return;
    const {error}=await sb.from('office_kostenvergleich_versions').insert({vergleich_id:doc.id,label:label.slice(0,160),state:st,server_revision:serverRevision,created_by:nutzer.id});
    ui.meldung=error?'Der Stand konnte nicht festgehalten werden.':'Stand «'+label+'» festgehalten.';
    await ladeStaende();render()};
  dialog.showModal();
}
function standZurueck(id){
  const v=(ui.staende||[]).find(x=>x.id===id);if(!v)return;
  bestaetigen('Stand «'+v.label+'» wiederherstellen?','Der Kostenvergleich steht danach wieder so da wie damals. Halten Sie vorher einen Stand fest, wenn Sie den jetzigen behalten wollen.','Wiederherstellen',async()=>{
    const {data,error}=await sb.from('office_kostenvergleich_versions').select('state').eq('id',id).maybeSingle();
    if(error||!data){ui.meldung='Der Stand ist nicht lesbar.';render();return}
    st=K.normalisiere(data.state);ui.panel=null;ui.meldung='Stand «'+v.label+'» wiederhergestellt.';geaendert();render();
  });
}

// ---------- In die Kostenberechnung übernehmen ----------
async function uebernehmen(zeileId,bieterId){
  if(!kobe||!zeileId||!bieterId)return;
  const z=st.zeilen.find(x=>x.id===zeileId),b=st.bieter.find(x=>x.id===bieterId);if(!z||!b)return;
  const anteile=K.verteilung(z,kobe.state,R),wie=anteile?' Der Betrag wird aufgeteilt wie die Kosten, die er ersetzt: '+anteile.map(x=>'KG '+x.kg+' '+R.prozent(x.prozent)).join(', ')+'. In der Kostenberechnung lassen sich die Anteile ändern.':'';
  bestaetigen('Betrag von '+bieterName(b)+' übernehmen?','«'+(z.titel||'Teilleistung')+'» wird in der Kostenberechnung eine Position mit Herkunft «Angebot» ('+bieterName(b)+
    (b.angebot?', '+K.deDatum(b.angebot):'')+'), netto.'+wie+' Die bisher verknüpften Positionen bleiben stehen, zählen aber nicht mehr. Vorher hält die Kostenberechnung ihren Stand fest.','Übernehmen',async()=>{
    await speichernJetzt();if(konflikt)return;
    try{
      const {data:aktuell,error}=await sb.from('office_kosten_instances').select('id,state,server_revision').eq('id',kobe.id).maybeSingle();
      if(error||!aktuell)throw Error('Die Kostenberechnung ist nicht lesbar.');
      const u=K.uebernahme(st,{zeileId,bieterId,kobe:aktuell.state,R,heute:heuteIso(),neueId:()=>'kv'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)});
      const {error:ve}=await sb.from('office_kosten_versions').insert({instance_id:aktuell.id,label:('Vor Übernahme aus dem Kostenvergleich «'+(st.titel||'')+'» · '+K.deDatum(heuteIso())).slice(0,160),
        state:aktuell.state,server_revision:aktuell.server_revision,created_by:nutzer.id});
      if(ve)throw Error('Die Kostenberechnung kann hier nicht geändert werden (fortschreiben darf das Projektteam).');
      const {data:neu,error:ue}=await sb.from('office_kosten_instances').update({state:u.kobe}).eq('id',aktuell.id).eq('server_revision',aktuell.server_revision).select('server_revision');
      if(ue||!neu?.length)throw Error('Die Kostenberechnung wurde gerade geändert. Bitte noch einmal übernehmen.');
      const q=st.zeilen.find(x=>x.id===zeileId);q.uebernommen=u.zeile.uebernommen;q.kobe={...q.kobe,...u.zeile.kobe};
      await ladeKobe();
      ui.meldung='Übernommen: '+bieterName(b)+', '+euro(u.nettoCent)+' netto in KG '+(u.anteile?u.anteile.map(x=>x.kg).join(', '):u.kg)+'. '+u.ersetzt.length+(u.ersetzt.length===1?' Position zählt':' Positionen zählen')+' dort nicht mehr.';
      geaendert();render();
    }catch(e){ui.meldung=e?.message||'Nicht übernommen.';render()}
  });
}

// ---------- Preisspiegel ----------
function exportExcel(){
  if(!X?.xlsx){ui.meldung='Der Export ist gerade nicht verfügbar.';render();return}
  const blatt=K.preisspiegel(rechnung,{sicht:ui.sicht,projekt:[projekt?.number,projekt?.name].filter(Boolean).join(' · ')});
  const bytes=X.xlsx(blatt);
  // Umlaute umschreiben (19.12.2026): Chromium ohne Fenster nennt einen Download mit Umlauten im Namen «download».
  const name=('Kostenvergleich_'+(projekt?.number||'')+'_'+(st.titel||'')+'_'+heuteIso())
    .replace(/[ÄÖÜäöüß]/g,c=>({Ä:'Ae',Ö:'Oe',Ü:'Ue',ä:'ae',ö:'oe',ü:'ue',ß:'ss'}[c])).replace(/[^\w.-]+/g,'_')+'.xlsx';
  laden(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),name);
}

// ---------- Brücke für den Assistenten ----------
function bruecke(){
  return {root,sb,R,K,
    doc:()=>doc,projekt:()=>projekt,stand:()=>st,rechnung:()=>rechnung,kobe:()=>kobe,nutzerId:()=>nutzer?.id||'',
    revision:()=>serverRevision,konflikt:()=>konflikt,darfBearbeiten:()=>kannBearbeiten,heute:heuteIso,
    auswahl:()=>ui.panel?.art==='zeile'?{zeile:ui.panel.id}:ui.panel?.art==='bieter'?{bieter:ui.panel.id}:{},
    setzeStand:neu=>{st=K.normalisiere(neu)},geaendert,speichernJetzt,render,
    alsKi:anfrage=>{kiStand={anfrage:String(anfrage||'').replace(/\s+/g,' ').trim().slice(0,300),json:JSON.stringify(st)}}};
}

window.TBA_KOSTENVERGLEICH_SEITE=Object.freeze({render:()=>render()});
void start();
})();
