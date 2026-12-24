/* TBA Office · Pages (früher Projekt-Hub; Name seit 08.12.2026, Gari) (08.12.2026, Claude; Gari, 07.12.2026: «Tienes mi
   OK hazlo como propones»). Das Werkzeug pflegt die Seite des Projekts für die Bauherrschaft
   (tbarchitekten.github.io/pages/): Seite anlegen, festlegen, was die Bauherrschaft sieht, Zugänge anlegen und entfernen,
   einen Planstand aus PDF des Desktops veröffentlichen und Meilensteine des Terminplans «für den Bauherrn» zeigen;
   «Vorschau» zeigt die Seite so, wie die Bauherrschaft sie sieht, ohne eigenen Zugang. Pages ist ein eigenes
   Supabase-Projekt; seine Funktion hub-office prüft die Anmeldung im Office und lässt Verwalten nur der Projektleitung
   oder einem Admin zu. Nach einem Planstand notiert das Werkzeug die Ausgabe in der Liste «Ausgaben» des Projekts (die
   Planliste liest sie dort). Seite: ?projekt=<id>, auch als Reiter «Pages» eines Projekts in Work. Regeln:
   projekt-hub-kern.js. */
(()=>{
'use strict';
const K=window.TBA_PROJEKT_HUB,OFFICE=window.TBA_OFFICE_CONFIG;
const sb=window.MINDS_SUPABASE||(window.supabase&&OFFICE?window.supabase.createClient(OFFICE.url,OFFICE.key,
  {auth:{storageKey:OFFICE.storageKey,persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}}):null);
const HUB_FUNKTION='https://mmrteayudgywutghpdev.supabase.co/functions/v1/hub-office';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const params=new URLSearchParams(location.search);
const PROJEKT=UUID.test(params.get('projekt')||'')?params.get('projekt'):null;
const IM_REITER=window.self!==window.top&&window.name!=='tba-werkzeug';
const root=document.getElementById('ph');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let projekt=null,stand=null,dateien=[],meilensteine=[],ergebnis=null,laeuft=false,meldung={text:'',art:'info'};

async function hubAufruf(action,body={}){
  const {data}=await sb.auth.getSession();
  const token=data?.session?.access_token;
  if(!token)throw new Error('Bitte im Office anmelden.');
  let r;
  try{r=await fetch(HUB_FUNKTION,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({action,projekt:PROJEKT,...body})})}
  catch{throw new Error('Pages ist gerade nicht erreichbar.')}
  const j=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(j.message||'Pages ist gerade nicht erreichbar.');
  return j;
}
function setzeMeldung(text,art='info'){meldung={text,art};const el=root.querySelector('[data-meldung]');if(el)el.innerHTML=meldungHtml()}
const meldungHtml=()=>meldung.text?'<div class="pb-banner '+esc(meldung.art)+'" role="status">'+esc(meldung.text)+'</div>':'';

async function start(){
  if(!sb){root.innerHTML='<div class="pb-wrap"><div class="pb-banner warn">Das Office ist gerade nicht erreichbar.</div></div>';return}
  if(!PROJEKT){root.innerHTML='<div class="pb-wrap"><div class="pb-banner info">Pages öffnet man in einem Projekt: Work → Pages.</div></div>';return}
  const {data}=await sb.auth.getSession();
  if(!data?.session){root.innerHTML='<div class="pb-wrap"><div class="pb-banner warn">Bitte im Office anmelden.</div></div>';return}
  await laden();
}
async function laden(){
  try{
    const [p,s,f,t]=await Promise.all([
      sb.from('office_projects').select('id,number,name,status').eq('id',PROJEKT).maybeSingle(),
      hubAufruf('status'),
      sb.from('minds_work_files').select('id,name,mime_type,size_bytes,created_at').eq('project_id',PROJEKT).order('created_at',{ascending:false}).limit(500),
      sb.from('office_terminplan_instances').select('id,phase,state,is_archived').eq('project_id',PROJEKT).eq('is_archived',false)
    ]);
    if(p.error||!p.data)throw new Error('Dieses Projekt ist für dieses Konto nicht sichtbar.');
    projekt=p.data;stand=s;dateien=K.pdfs(f.data||[]);meilensteine=K.meilensteine(t.data||[]);
  }catch(e){root.innerHTML='<div class="pb-wrap"><div class="pb-banner warn">'+esc(e.message||e)+'</div></div>';return}
  zeichne();
}

function kopf(){
  return (IM_REITER?'':'<a class="pb-back" href="./app/#section=work">‹ Work</a>')+
    '<header class="pb-head"><div class="pb-head-text"><p class="kicker">Pages</p><h1>'+esc([projekt.number,projekt.name].filter(Boolean).join(' · '))+'</h1>'+
    '<p class="pb-intro">Die Seite des Projekts für die Bauherrschaft: Pläne, Termine und Zugänge, gepflegt aus dem Office. Was hier nicht veröffentlicht ist, sieht dort niemand.</p></div></header>'+
    '<div data-meldung>'+meldungHtml()+'</div>';
}
function zeichne(){
  const h=stand?.hub,darf=!!stand?.darf_verwalten;
  let html='<div class="pb-wrap">'+kopf();
  if(!h){
    html+='<section class="card pb-box"><h2 class="pb-h2">Noch keine Seite in Pages</h2><p class="meta">Pages ist eine eigene Seite mit eigenen Zugängen für die Bauherrschaft, getrennt von der Datenbank des Office.</p>'+
      (darf?'<div class="pb-actions"><button type="button" class="btn btn-primary" data-act="anlegen">Seite anlegen</button></div>':'<p class="meta">Die Seite legt die Projektleitung an.</p>')+'</section>';
  }else{
    html+=hubKarte(h,darf)+zugaengeKarte(darf)+plaeneKarte(darf)+termineKarte(darf);
  }
  root.innerHTML=html+'</div>';
}
function hubKarte(h,darf){
  const b=h.bereiche||{};
  return '<section class="card pb-box"><div class="pb-box-kopf"><h2 class="pb-h2">Was die Bauherrschaft sieht</h2>'+
      '<div class="pb-actions"><a class="btn btn-primary" href="./pages/?vorschau='+esc(PROJEKT)+'" data-vorschau>Vorschau</a>'+
      '<a class="btn" href="'+esc(stand.seite)+'" target="_blank" rel="noopener">Pages öffnen</a></div></div>'+
    '<p class="meta">«Vorschau» zeigt die Seite so, wie die Bauherrschaft sie sieht, mit Ihrer Anmeldung im Office. Ein eigener Zugang ist dafür nicht nötig. '+
      'Pläne, Dokumente, Images und Timeline laden Sie direkt auf der Seite hoch: mit einem Zugang der Rolle «Büro».</p>'+
    '<p class="meta">Adresse für alle Projekte: <strong>'+esc(stand.seite)+'</strong>. Jede Person sieht dort nur die Projekte, für die sie einen Zugang hat.</p>'+
    '<form class="ph-bereiche" data-form="bereiche">'+K.BEREICHE.map(([k,name,text])=>'<label class="pb-check"><input type="checkbox" name="'+k+'"'+(b[k]!==false?' checked':'')+(darf?'':' disabled')+'> <span><strong>'+esc(name)+'</strong> <small>'+esc(text)+'</small></span></label>').join('')+
    (darf?'<div class="pb-actions"><button type="submit" class="btn">Speichern</button></div>':'')+'</form></section>';
}
function zugaengeKarte(darf){
  const liste=stand.zugaenge||[];
  const zeilen=liste.map(z=>'<tr'+(z.entfernt_am?' class="ph-weg"':'')+'><td>'+esc(z.name||'')+(z.email?'<small>'+esc(z.email)+'</small>':'')+'</td><td>'+esc(K.ROLLE[z.rolle]||z.rolle||'')+'</td>'+
      (darf?'<td>'+esc(K.zugangStand(z))+'</td><td class="ph-knoepfe">'+(z.entfernt_am?'':(z.email?'<button type="button" class="btn btn-quiet" data-act="passwort" data-id="'+esc(z.user_id)+'">Neues Startpasswort</button>':'')+
        '<button type="button" class="btn btn-quiet btn-danger" data-act="entfernen" data-id="'+esc(z.user_id)+'" data-name="'+esc(z.name||'')+'">Entfernen</button>')+'</td>':'')+'</tr>').join('');
  return '<section class="card pb-box"><h2 class="pb-h2">Zugänge</h2>'+
    (zeilen?'<table class="pb-tabelle ph-tabelle"><thead><tr><th>Person</th><th>Rolle</th>'+(darf?'<th>Stand</th><th></th>':'')+'</tr></thead><tbody>'+zeilen+'</tbody></table>':'<p class="meta">Noch kein Zugang.</p>')+
    (darf?'<form class="pb-form ph-zugang" data-form="zugang"><div class="pb-felder">'+
      '<label>Name<input class="pb-input" name="name" maxlength="120" required autocomplete="off"></label>'+
      '<label>E-Mail<input class="pb-input" name="email" type="email" maxlength="254" required autocomplete="off"></label>'+
      '<label>Rolle<select class="pb-input" name="rolle"><option value="bauherr">Bauherrschaft</option><option value="fachplaner">Fachplanung</option><option value="buero">Büro (bearbeitet die Seite)</option></select></label></div>'+
      '<div class="pb-actions"><button type="submit" class="btn btn-primary">Zugang anlegen</button></div>'+
      '<p class="meta">Pages erzeugt ein Startpasswort; beim ersten Anmelden legt die Person ein eigenes fest. Das Office verschickt keine E-Mail: Sie geben Link und Startpasswort selbst weiter.</p></form>'+
      ergebnisHtml():'')+'</section>';
}
function ergebnisHtml(){
  if(!ergebnis)return '';
  const text=K.zugangText({projekt:projekt.name,name:ergebnis.name,email:ergebnis.email,startpasswort:ergebnis.startpasswort,seite:ergebnis.seite});
  return '<div class="ph-ergebnis" role="status"><p><strong>'+esc(ergebnis.startpasswort?'Zugang für '+(ergebnis.name||ergebnis.email)+' · Startpasswort nur jetzt sichtbar':'Zugang für '+(ergebnis.name||ergebnis.email)+' angelegt')+'</strong></p>'+
    (ergebnis.startpasswort?'':'<p class="meta">Diese Person hat schon einen Zugang zu Pages und meldet sich mit ihrem Passwort an.</p>')+
    '<pre class="ph-text" data-zugang-text>'+esc(text)+'</pre><div class="pb-actions"><button type="button" class="btn btn-primary" data-act="kopieren">Text kopieren</button><button type="button" class="btn btn-quiet" data-act="ausblenden">Ausblenden</button></div></div>';
}
function plaeneKarte(darf){
  const ps=stand.planstand;
  const liste=dateien.map(f=>'<label class="pb-check ph-datei"><input type="checkbox" name="datei" value="'+esc(f.id)+'"> <span>'+esc(f.name)+' <small>'+esc(K.groesse(f.size_bytes))+' · '+esc(K.datumLang(f.created_at))+'</small></span></label>').join('');
  return '<section class="card pb-box"><h2 class="pb-h2">Pläne</h2>'+
    '<p class="meta">'+(ps?'In Pages: <strong>'+esc(ps.label)+'</strong>'+(String(ps.label||'').includes(K.datumLang(ps.datum))?'':' vom '+esc(K.datumLang(ps.datum)))+' mit '+esc(ps.plaene)+(ps.plaene===1?' Plan':' Plänen')+'.':'Noch kein Planstand in Pages.')+'</p>'+
    (darf?'<form class="pb-form" data-form="planstand"><div class="pb-felder">'+
      '<label>Bezeichnung<input class="pb-input" name="bezeichnung" maxlength="120" value="'+esc(K.standardBezeichnung(K.heute()))+'" required></label>'+
      '<label>Datum<input class="pb-input" name="datum" type="date" value="'+esc(K.heute())+'" required></label></div>'+
      (dateien.length?'<p class="meta">PDF aus dem Desktop des Projekts wählen; der neue Planstand ersetzt den bisherigen in Pages (der bleibt im Verlauf).</p>'+
        '<input class="pb-input ph-filter" type="search" placeholder="PDF suchen" data-filter aria-label="PDF suchen"><div class="ph-dateien">'+liste+'</div>'+
        '<div class="pb-actions"><button type="submit" class="btn btn-primary"'+(laeuft?' disabled':'')+'>Planstand veröffentlichen</button></div>'
        :'<p class="meta">Im Desktop des Projekts liegt noch kein PDF.</p>')+
      '<div class="ph-fortschritt" data-fortschritt aria-live="polite"></div></form>':'')+'</section>';
}
function termineKarte(darf){
  const gewaehlt=new Set((stand.termine||[]).map(t=>t.office_vorgang_id));
  const liste=meilensteine.map(m=>'<label class="pb-check"><input type="checkbox" name="termin" value="'+esc(m.id)+'"'+(gewaehlt.has(m.id)?' checked':'')+(darf?'':' disabled')+'> <span>'+esc(K.datumLang(m.datum))+' · '+esc(m.titel)+'</span></label>').join('');
  return '<section class="card pb-box"><h2 class="pb-h2">Termine für den Bauherrn</h2>'+
    (meilensteine.length?'<form class="pb-form" data-form="termine"><p class="meta">Meilensteine aus dem Terminplan des Projekts. Was hier angehakt ist, steht in Pages mit dem Datum aus dem Terminplan; nach einer Änderung im Terminplan hier erneut veröffentlichen.</p>'+
      '<div class="ph-termine">'+liste+'</div>'+(darf?'<div class="pb-actions"><button type="submit" class="btn btn-primary">Termine veröffentlichen</button></div>':'')+'</form>'
      :'<p class="meta">Im Terminplan des Projekts gibt es noch keine Meilensteine.</p>')+'</section>';
}

// Nach dem Planstand: die Ausgabe in der Liste «Ausgaben» des Projekts (fehlt die Liste, entsteht sie leer).
async function ausgabeNotieren(planstand,titel){
  const {data:session}=await sb.auth.getSession();
  let {data:dok}=await sb.from('office_projektdokumente').select('id').eq('project_id',PROJEKT).eq('art','ausgaben').maybeSingle();
  if(!dok){
    const neu=await sb.from('office_projektdokumente').insert({project_id:PROJEKT,art:'ausgaben',owner_id:session?.session?.user?.id,meta:{}}).select('id').single();
    dok=neu.data||(await sb.from('office_projektdokumente').select('id').eq('project_id',PROJEKT).eq('art','ausgaben').maybeSingle()).data;
  }
  if(!dok)throw new Error('liste');
  const {error}=await sb.from('office_projektdokument_zeilen').insert({dokument_id:dok.id,daten:K.ausgabeZeile({label:planstand.label,datum:planstand.datum,titel})});
  if(error)throw error;
}
async function planstandVeroeffentlichen(form){
  const ids=[...form.querySelectorAll('input[name="datei"]:checked')].map(i=>i.value);
  if(!ids.length){setzeMeldung('Bitte mindestens ein PDF wählen.','warn');return}
  const bezeichnung=form.bezeichnung.value.trim(),datum=form.datum.value;
  const fort=form.querySelector('[data-fortschritt]'),zeige=t=>{if(fort)fort.textContent=t};
  laeuft=true;form.querySelectorAll('button,input').forEach(el=>el.disabled=true);
  try{
    const {stand_id}=await hubAufruf('planstand_anlegen',{bezeichnung,datum});
    for(const [i,id] of ids.entries()){zeige('Lade '+(i+1)+' von '+ids.length+' nach Pages …');await hubAufruf('plan_uebernehmen',{stand_id,datei_id:id})}
    zeige('Gebe den Planstand frei …');
    const r=await hubAufruf('planstand_freigeben',{stand_id});
    let notiz='';
    try{await ausgabeNotieren(r.planstand,r.titel)}catch{notiz=' Die Ausgabe konnte nicht in der Liste «Ausgaben» notiert werden; bitte dort von Hand eintragen.'}
    laeuft=false;stand=await hubAufruf('status');zeichne();
    setzeMeldung(r.planstand.label+' ist in Pages: '+r.planstand.plaene+(r.planstand.plaene===1?' Plan.':' Pläne.')+(notiz||' Die Ausgabe steht in der Liste «Ausgaben».'),notiz?'warn':'info');
  }catch(e){laeuft=false;form.querySelectorAll('button,input').forEach(el=>el.disabled=false);zeige('');setzeMeldung(e.message||String(e),'warn')}
}

root.addEventListener('submit',async e=>{
  const form=e.target.closest('form[data-form]');if(!form)return;
  e.preventDefault();
  const art=form.dataset.form;
  try{
    if(art==='bereiche'){
      const b=Object.fromEntries(K.BEREICHE.map(([k])=>[k,!!form.querySelector('input[name="'+k+'"]')?.checked]));
      await hubAufruf('bereiche',{bereiche:b});stand=await hubAufruf('status');zeichne();setzeMeldung('Gespeichert: so sieht die Bauherrschaft die Seite.');
    }else if(art==='zugang'){
      form.querySelector('button[type="submit"]').disabled=true;
      ergebnis=await hubAufruf('zugang_anlegen',{name:form.name.value.trim(),email:form.email.value.trim(),rolle:form.rolle.value});
      stand=await hubAufruf('status');zeichne();setzeMeldung('');
    }else if(art==='planstand'){await planstandVeroeffentlichen(form)}
    else if(art==='termine'){
      const ids=new Set([...form.querySelectorAll('input[name="termin"]:checked')].map(i=>i.value));
      const r=await hubAufruf('termine',{termine:meilensteine.filter(m=>ids.has(m.id))});
      stand=await hubAufruf('status');zeichne();setzeMeldung(r.termine?r.termine+(r.termine===1?' Termin steht':' Termine stehen')+' in Pages.':'In Pages stehen keine Termine mehr.');
    }
  }catch(err){form.querySelectorAll('button').forEach(b=>b.disabled=false);setzeMeldung(err.message||String(err),'warn')}
});
root.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act]');if(!b)return;
  const act=b.dataset.act;
  try{
    if(act==='anlegen'){b.disabled=true;await hubAufruf('anlegen');stand=await hubAufruf('status');zeichne();setzeMeldung('Die Seite ist angelegt. Legen Sie jetzt die Zugänge für die Bauherrschaft an.')}
    else if(act==='passwort'){
      if(!await window.TBA_FENSTER.ja('Ein neues Startpasswort setzen?',{text:'Das bisherige Passwort gilt dann nicht mehr.',knopf:'Neu setzen'}))return;
      const r=await hubAufruf('passwort_neu',{user_id:b.dataset.id});
      const z=(stand.zugaenge||[]).find(x=>x.user_id===b.dataset.id);
      ergebnis={...r,name:z?.name||''};stand=await hubAufruf('status');zeichne();
    }else if(act==='entfernen'){
      if(!await window.TBA_FENSTER.ja('Den Zugang von '+(b.dataset.name||'dieser Person')+' entfernen?',{text:'Die Person sieht die Seite dieses Projekts danach nicht mehr.',knopf:'Entfernen',gefahr:true}))return;
      await hubAufruf('zugang_entfernen',{user_id:b.dataset.id});stand=await hubAufruf('status');zeichne();setzeMeldung('Zugang entfernt.');
    }else if(act==='kopieren'){
      const text=root.querySelector('[data-zugang-text]')?.textContent||'';
      try{await navigator.clipboard.writeText(text);setzeMeldung('Kopiert. Bitte persönlich weitergeben.')}catch{setzeMeldung('Kopieren ging nicht; bitte den Text markieren und kopieren.','warn')}
    }else if(act==='ausblenden'){ergebnis=null;zeichne()}
  }catch(err){b.disabled=false;setzeMeldung(err.message||String(err),'warn')}
});
root.addEventListener('input',e=>{
  if(!e.target.matches('[data-filter]'))return;
  const q=e.target.value.trim().toLowerCase();
  root.querySelectorAll('.ph-datei').forEach(l=>{l.hidden=!!q&&!l.textContent.toLowerCase().includes(q)});
});

void start();
})();
