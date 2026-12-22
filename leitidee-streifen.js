/* TBA Office · Leitidee neben der Arbeit (22.12.2026, Claude). Ein Streifen mit dem Leitsatz für andere Werkzeuge (Listen,
   Entscheidungsvorlage, Kostenberechnung) und das Blatt «Ist sie noch da?», das auch das Notizbuch benutzt (leitidee.js).
   Gerechnet wird in leitidee-kern.js; gespeichert in office_leitidee_pruefungen. Das Office urteilt nicht, es fragt. */
(()=>{
'use strict';
const L=window.TBA_LEITIDEE_KERN;if(!L)return;
const IM_REITER=window.self!==window.top&&window.name!=='tba-werkzeug';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

async function laden(sb,projekt){
  const [i,p]=await Promise.all([
    sb.from('office_leitideen').select('satz,saetze,updated_at').eq('project_id',projekt).maybeSingle(),
    sb.from('office_leitidee_pruefungen').select('id,anlass,bezug,antworten,created_at').eq('project_id',projekt).order('created_at',{ascending:false}).limit(60)
  ]);
  if(i.error)return null;
  return {da:!!i.data,leitidee:i.data||{satz:'',saetze:[]},pruefungen:p.data||[]};
}

/* Das Blatt: je Satz Ja, Schwächer oder Nicht mehr. o: {sb,projekt,stand,anlaesse:[{text,bezug}],fertig(zeile),abbrechen()} */
function pruefen(el,o){
  const fragen=L.fragen(o.stand.leitidee),antw={},anlaesse=o.anlaesse?.length?o.anlaesse:[{text:'Zwischendurch',bezug:{}}];
  el.innerHTML='<form class="li-pruefen" aria-label="Ist die Leitidee noch da?"><div class="li-pruefen-kopf"><h2>Ist sie noch da?</h2>'+
    (anlaesse.length>1?'<label class="li-anlass"><span>Anlass</span><select>'+anlaesse.map((a,i)=>'<option value="'+i+'">'+esc(a.text)+'</option>').join('')+'</select></label>':'<span class="li-anlass">'+esc(anlaesse[0].text)+'</span>')+'</div>'+
    '<ol>'+fragen.map((f,i)=>'<li data-satz="'+esc(f.id)+'"><p>'+(fragen.length>1?'<b>'+(i+1)+'</b>':'')+'<span>'+esc(f.text)+(f.wo?'<small>'+esc(f.wo)+'</small>':'')+'</span></p><div class="li-wahl" role="radiogroup" aria-label="'+esc(f.text)+'">'+
      L.IST.map(([k,n])=>'<button type="button" role="radio" aria-checked="false" data-ist="'+k+'">'+esc(n)+'</button>').join('')+'</div><input type="text" class="li-notiz" maxlength="600" hidden aria-label="Was ist passiert?" placeholder="Was ist passiert? (freiwillig)"></li>').join('')+'</ol>'+
    '<div class="li-aktionen"><button type="submit" class="btn btn-primary" disabled>Festhalten</button><button type="button" class="btn btn-quiet" data-zu>Abbrechen</button><span class="li-melde" role="status"></span></div></form>';
  const f=el.querySelector('form'),knopf=f.querySelector('[type=submit]'),melde=f.querySelector('.li-melde');
  f.addEventListener('click',e=>{
    const b=e.target.closest('[data-ist]');if(!b)return;
    const li=b.closest('[data-satz]'),id=li.dataset.satz,n=li.querySelector('.li-notiz');antw[id]={...(antw[id]||{}),ist:b.dataset.ist};
    li.querySelectorAll('[data-ist]').forEach(x=>x.setAttribute('aria-checked',String(x===b)));n.hidden=b.dataset.ist==='ja';if(!n.hidden)n.focus();
    knopf.disabled=!!L.antwortZeile(o.stand.leitidee,antw).fehlt.length;
  });
  f.querySelector('[data-zu]').onclick=()=>o.abbrechen?.();
  f.onsubmit=async e=>{
    e.preventDefault();
    f.querySelectorAll('[data-satz]').forEach(li=>{const id=li.dataset.satz;if(antw[id])antw[id].notiz=li.querySelector('.li-notiz').value});
    const {fehlt,antworten}=L.antwortZeile(o.stand.leitidee,antw);if(fehlt.length)return;
    const a=anlaesse[Number(f.querySelector('select')?.value||0)]||anlaesse[0],zeile={project_id:o.projekt,anlass:String(a.text).slice(0,240),bezug:a.bezug||{},antworten};
    knopf.disabled=true;melde.textContent='Wird gespeichert …';
    const r=await o.sb.from('office_leitidee_pruefungen').insert(zeile).select('id,anlass,bezug,antworten,created_at').single();
    if(r.error){knopf.disabled=false;melde.textContent='Nicht gespeichert: '+(r.error.message||r.error);return}
    // Was jemand dazu schreibt, gehört auch ins Projektwissen; eine Prüfung ohne Worte nicht.
    if(antworten.some(x=>x.notiz))await o.sb.rpc('office_wissen_beitrag_teilen',{p_project:o.projekt,p_titel:('Leitidee geprüft: '+a.text).slice(0,200),p_inhalt:antworten.map(x=>'- «'+x.text+'»: '+L.istName(x.ist)+(x.notiz?'. '+x.notiz:'')).join('\n'),p_art:'notiz',p_quelle:'Leitidee',p_seite:null}).then(()=>{},()=>{});
    o.stand.pruefungen=[r.data,...o.stand.pruefungen];o.fertig?.(r.data);
  };
}
const punkte=(v,max=6)=>v.length?'<span class="li-punkte">'+v.slice(-max).map(x=>'<i class="li-punkt '+x.ist+'" role="img" aria-label="'+esc(L.punktText(x))+'" title="'+esc(L.punktText(x))+'"></i>').join('')+'</span>':'';

function oeffnen(projekt,extra=''){
  if(IM_REITER)window.parent.postMessage({tbaOfficeTool:'oeffnen',kind:'leitidee'},location.origin);
  else location.href='./leitidee.html?projekt='+encodeURIComponent(projekt)+extra;
}
/* Der Streifen. o: {sb,projekt,stand,anlass:{text,bezug},offen,merker}. Ohne Leitidee bleibt der Platz leer. merker ist ein
   Objekt der Seite; darin steht, ob der Streifen offen ist, wenn sie sich neu zeichnet. */
async function streifen(el,o){
  if(!el||!o?.projekt)return null;
  const stand=o.stand||await laden(o.sb,o.projekt).catch(()=>null);
  if(!stand||!L.vorhanden(stand.leitidee)){el.hidden=true;el.innerHTML='';return stand}
  const zeige=()=>{
    const l=L.saetze(stand.leitidee.saetze),satz=String(stand.leitidee.satz||'').trim()||l[0]?.text||'',offen=el.querySelector('details')?.open??o.merker?.offen??!!o.offen;
    el.hidden=false;el.classList.add('li-platz');
    el.innerHTML='<details class="li-streifen"'+(offen?' open':'')+'><summary><span>Leitidee</span><b>'+esc(satz)+'</b></summary><div class="li-streifen-innen">'+
      (l.length?'<ol>'+l.map(x=>'<li><span>'+esc(x.text)+'</span>'+punkte(L.verlauf(stand.pruefungen,x.id),4)+'</li>').join('')+'</ol>':'')+
      '<div class="li-aktionen"><button type="button" class="btn" data-li-pruefen>Ist sie noch da?</button><button type="button" class="btn btn-quiet" data-li-oeffnen>Notizbuch öffnen</button><span class="li-melde" role="status"></span></div><div data-li-blatt></div></div></details>';
    const d=el.querySelector('details');d.ontoggle=()=>{if(o.merker&&d.isConnected)o.merker.offen=d.open};
    el.querySelector('[data-li-oeffnen]').onclick=()=>oeffnen(o.projekt);
    el.querySelector('[data-li-pruefen]').onclick=()=>{
      const a=typeof o.anlass==='function'?o.anlass():o.anlass;
      el.querySelector('.li-aktionen').hidden=true;
      pruefen(el.querySelector('[data-li-blatt]'),{sb:o.sb,projekt:o.projekt,stand,anlaesse:[a||{text:'Zwischendurch',bezug:{}}],abbrechen:zeige,fertig:z=>{zeige();el.querySelector('.li-melde').textContent='Festgehalten: '+L.zusammen(z.antworten)+'.'}});
    };
  };
  zeige();return stand;
}
window.TBA_LEITIDEE={laden,pruefen,punkte,streifen,oeffnen};
})();
