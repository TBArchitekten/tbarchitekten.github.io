/* TBA Office · Erkenntnisse für die Muster (22.12.2026, Claude; Edgar Martínez: die Muster ändern sich nicht von selbst, sie
   bekommen einen Abschnitt mit Hinweisen aus den Projekten, die er einzeln ansieht und entscheidet; so lernen die Muster dazu).
   Unter Werkzeuge → Terminplan, bei den Mustern. Der Projekt-Check legt hier Funde ab (office_muster_erkenntnisse), jedes
   Mitglied kann selbst etwas notieren; entscheiden darf nur ein Admin, und die Datenbank prüft das noch einmal. */
(()=>{
'use strict';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const d=i=>/^\d{4}-\d{2}-\d{2}/.test(String(i||''))?i.slice(8,10)+'.'+i.slice(5,7)+'.'+i.slice(0,4):'';
const PHASE={LPH2:'LPH 1 und 2',LPH3:'LPH 3',LPH4:'LPH 4',LPH5:'LPH 5',LPH6:'Vergabeterminplan',LPH8:'Bauzeitenplan'};
const MUSTER=[['terminplan','Terminplan'],['planner','Planner und Prüfpunkte'],['kosten','Kostenberechnung'],['listen','Listen'],['projektbeginn','Projektbeginn'],['sonstiges','Anderes']];
const STAND={uebernommen:'fürs Muster vorgemerkt',verworfen:'bleibt Einzelfall',spaeter:'später'};
let ctx=null,zeilen=[],fehlt=false,alte=false;
async function laden(c){
  ctx=c;const r=await c.sb.from('office_muster_erkenntnisse').select('id,muster,phase,bezug,titel,befund,vorschlag,project_id,quelle,fundstelle,status,notiz,entschieden_am,created_at').order('created_at',{ascending:false}).limit(300);
  fehlt=!!r.error;zeilen=r.data||[];return zeilen;
}
const offen=(muster=null,phase=null)=>zeilen.filter(z=>['offen','spaeter'].includes(z.status)&&(!muster||z.muster===muster)&&(!phase||z.phase===phase));
function zeile(z){
  const p=ctx.projekte.find(x=>x.id===z.project_id),zu=!['offen','spaeter'].includes(z.status);
  return '<li data-erk="'+esc(z.id)+'"><div><span class="erk-art">'+esc([MUSTER.find(m=>m[0]===z.muster)?.[1],PHASE[z.phase]||z.phase].filter(Boolean).join(' · '))+(z.status!=='offen'?' · '+esc(STAND[z.status])+(z.entschieden_am?' am '+d(z.entschieden_am):''):'')+'</span><b>'+esc(z.titel)+'</b><p>'+esc(z.befund)+'</p>'+
    (z.vorschlag&&!zu?'<p class="erk-vorschlag">'+esc(z.vorschlag)+'</p>':'')+(z.notiz?'<p class="erk-vorschlag">'+esc(z.notiz)+'</p>':'')+'<small>'+esc([p?p.number+' '+p.name:'',z.fundstelle,d(z.created_at)].filter(Boolean).join(' · '))+'</small></div>'+
    (ctx.admin&&!zu?'<div class="erk-knoepfe"><button type="button" data-erk-ja>Ins Muster</button><button type="button" data-erk-nein>Bleibt Einzelfall</button>'+(z.status==='offen'?'<button type="button" class="erk-leise" data-erk-spaeter>Später</button>':'')+'</div>':'')+'</li>';
}
function zeichnen(host){
  if(!host||!ctx)return;if(fehlt){host.innerHTML='';host.hidden=true;return}
  host.hidden=false;const o=offen(),zu=zeilen.filter(z=>!['offen','spaeter'].includes(z.status));
  host.innerHTML='<div class="erk-kopf"><div><h2 class="office-plan-library-heading">Erkenntnisse aus den Projekten</h2><p>Was ein Projekt anders zeigt als das Muster. Die Muster ändern sich nicht von selbst: Jede Erkenntnis wird einzeln entschieden.</p></div><button type="button" class="erk-neu" data-erk-neu>Notieren …</button></div>'+
    (o.length?'<ul class="erk-liste">'+o.map(zeile).join('')+'</ul>':'<p class="erk-leer">Nichts offen.</p>')+(zu.length?'<button type="button" class="erk-leise" data-erk-alte>'+(alte?'Entschiedene ausblenden':zu.length+' entschiedene ansehen')+'</button>'+(alte?'<ul class="erk-liste is-alt">'+zu.map(zeile).join('')+'</ul>':''):'')+'<p class="erk-stand" role="status" data-erk-stand></p>';
  host.onclick=e=>void klick(host,e);
}
function melde(host,t){const el=host.querySelector('[data-erk-stand]');if(el)el.textContent=t}
async function klick(host,e){
  const b=e.target.closest('button');if(!b)return;const x=b.dataset;
  if(x.erkAlte!==undefined){alte=!alte;zeichnen(host);return}
  if(x.erkNeu!==undefined){neu(host);return}
  const z=zeilen.find(z=>z.id===b.closest('[data-erk]')?.dataset.erk);if(!z)return;
  const status=x.erkJa!==undefined?'uebernommen':x.erkNein!==undefined?'verworfen':x.erkSpaeter!==undefined?'spaeter':'';if(!status)return;
  b.disabled=true;const r=await ctx.sb.from('office_muster_erkenntnisse').update({status,entschieden_von:status==='spaeter'?null:ctx.ich,entschieden_am:status==='spaeter'?null:new Date().toISOString()}).eq('id',z.id).select('id,status,entschieden_am');
  if(r.error||!r.data?.length){b.disabled=false;melde(host,'Nicht gespeichert'+(r.error?': '+r.error.message:': keine Berechtigung.'));return}
  Object.assign(z,r.data[0]);zeichnen(host);melde(host,status==='uebernommen'?'Vorgemerkt für die nächste Fassung des Musters.':status==='verworfen'?'Bleibt ein Einzelfall.':'Bleibt in der Liste.');ctx.geaendert?.();
}
function neu(host){
  window.ISABELLA_APP?.openModal?.('Erkenntnis notieren','<form id="erkForm" class="form"><p class="small">Was hat ein Projekt gezeigt, das im Muster anders steht?</p><label>Muster<select name="muster">'+MUSTER.map(([k,n])=>'<option value="'+k+'">'+esc(n)+'</option>').join('')+'</select></label>'+
    '<label>Phase<select name="phase"><option value="">–</option>'+Object.entries(PHASE).map(([k,n])=>'<option value="'+k+'">'+esc(n)+'</option>').join('')+'</select></label><label>Projekt<select name="projekt"><option value="">–</option>'+ctx.projekte.filter(p=>p.status==='aktiv').map(p=>'<option value="'+p.id+'">'+esc(p.number+' · '+p.name)+'</option>').join('')+'</select></label>'+
    '<label>In einem Satz<input name="titel" required minlength="3" maxlength="240" autocomplete="off"></label><label>Was war anders, und woher weiß man es?<textarea name="befund" rows="4" required minlength="3" maxlength="2400"></textarea></label><p id="erkFehler" class="small" role="alert"></p><button type="submit" class="primary">Notieren</button></form>');
  const f=document.getElementById('erkForm');if(!f)return;
  f.onsubmit=async e=>{
    e.preventDefault();const v=n=>f.elements[n].value.trim();f.querySelector('[type="submit"]').disabled=true;
    const r=await ctx.sb.from('office_muster_erkenntnisse').insert({schluessel:'notiz:'+crypto.randomUUID(),muster:v('muster'),phase:v('phase')||null,titel:v('titel'),befund:v('befund'),project_id:v('projekt')||null,quelle:'person'}).select('id').single();
    if(r.error){document.getElementById('erkFehler').textContent='Nicht gespeichert: '+r.error.message;f.querySelector('[type="submit"]').disabled=false;return}
    window.ISABELLA_APP?.closeModal?.();await laden(ctx);zeichnen(host);melde(host,'Notiert.');ctx.geaendert?.();
  };
}
window.TBA_MUSTER_ERKENNTNISSE={laden,zeichnen,offen};
})();
