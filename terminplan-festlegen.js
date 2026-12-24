/* TBA Office · Terminplan festlegen (22.12.2026, Claude; Edgar Martínez: der Terminplan funktioniert, wenn er fest bleibt;
   die Architekten stellen ihn auf, stimmen ihn mit den Fachplanern ab, geben ihn frei und teilen ihn dem Bauherrn mit).
   Für die Pläne der Planung (LPH 1 bis 5): zuerst ein Vorschlag; «Festlegen …» hält die Termine als Fassung fest (Basisplan).
   Danach ändern sich Termine nur mit einer neuen Fassung und einem Grund; Stand, Ist-Termine und Texte bleiben frei. Der
   Bauzeitenplan und der Vergabeterminplan haben ihre eigene Freigabe. Die reinen Teile sind ohne DOM testbar. */
(function(root){
'use strict';
const PLANUNG=new Set(['LPH2','LPH3','LPH4','LPH5']);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const de=s=>/^\d{4}-\d{2}-\d{2}/.test(String(s||''))?s.slice(8,10)+'.'+s.slice(5,7)+'.'+s.slice(0,4):'';
const phase=d=>String(d?.project?.phase||'').replace(/\s/g,'');
const betrifft=d=>PLANUNG.has(phase(d))&&!d?.project?.entwurf&&!d?.project?.planArt;
const stand=d=>d?.project?.freigabe?.stand||'vorschlag';
// Was an einem festen Plan nicht still anders werden darf: welche Vorgänge es gibt, wann sie liegen, woran sie hängen.
const termine=d=>JSON.stringify((d?.tasks||[]).map(t=>[t.id,t.start,t.end,t.type||'task',(t.dependencies||[]).map(x=>[x.pred,x.rel||'EA',x.lagDays||0])]));
const gesperrt=(alt,neu)=>betrifft(alt)&&stand(alt)==='festgelegt'&&stand(neu)==='festgelegt'&&termine(alt)!==termine(neu);
const aufzaehlen=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' und '+l.at(-1);

// Hält die Termine als Fassung fest. planung: terminplan-planning.js (Basisplan; höchstens zehn, dann ohne).
function festlegen(state,{heute,zeit,abgestimmt=[],mitgeteilt='',von=''},planung){
  const f=state.project.freigabe||{},fassung=(Number(f.fassung)||0)+1,label='Festgelegt · Fassung '+fassung;
  let s=JSON.parse(JSON.stringify(state)),basis='';
  try{const r=planung?.captureBaseline(s,label,zeit||heute+'T12:00:00.000Z');if(r){s=r.state;basis=r.baseline.id}}catch{}
  const ende=(s.tasks||[]).reduce((e,t)=>t.end>e?t.end:e,'');
  s.project={...s.project,standLabel:label,standDate:heute,freigabe:{stand:'festgelegt',fassung,am:heute,...(von?{von}:{}),abgestimmt,...(mitgeteilt?{mitgeteilt}:{}),...(basis?{basis}:{}),
    verlauf:[...(f.verlauf||[]),{fassung,am:heute,ende,...(f.neu?.grund?{grund:f.neu.grund}:{})}].slice(-20)}};
  return s;
}
function neueFassung(state,{heute,grund}){const s=JSON.parse(JSON.stringify(state));s.project.freigabe={...s.project.freigabe,stand:'in_arbeit',neu:{seit:heute,grund}};return s}
// Zurück auf die festgelegten Termine; Stand, Ist-Termine und Texte bleiben, neue Vorgänge der Arbeitsfassung entfallen.
function verwerfen(state,planung){
  const s=JSON.parse(JSON.stringify(state)),b=(s.project.baselines||[]).find(x=>x.id===s.project.freigabe?.basis)||planung?.selectedBaseline?.(s);
  if(!b)return null;
  const alt=new Map((b.tasks||[]).map(t=>[t.id,t]));
  s.tasks=s.tasks.filter(t=>alt.has(t.id)).map(t=>({...t,start:alt.get(t.id).start,end:alt.get(t.id).end}));
  const {neu,...f}=s.project.freigabe;s.project.freigabe={...f,stand:'festgelegt'};
  const daten=s.tasks.flatMap(t=>[t.start,t.end]).sort();if(daten.length){s.project.start=daten[0];s.project.end=daten.at(-1)}
  return s;
}
// Welche Meilensteine liegen anders als festgelegt?
function abweichungen(state,planung){
  const b=(state.project.baselines||[]).find(x=>x.id===state.project.freigabe?.basis)||null;if(!b)return [];
  const alt=new Map((b.tasks||[]).map(t=>[t.id,t]));
  return (state.tasks||[]).filter(t=>t.type==='milestone'&&alt.has(t.id)&&alt.get(t.id).start!==t.start).map(t=>({id:t.id,name:String(t.name||'').replace(/^M\d{2}[A-Z]?\s*·\s*/,''),von:alt.get(t.id).start,auf:t.start}));
}

// ---------- Leiste und Dialoge ----------
const DISZ=[['TWP','Tragwerk'],['HLS','Heizung, Lüftung, Sanitär'],['ELT','Elektro'],['BPH','Bauphysik'],['BRS','Brandschutz'],['FRA','Freianlagen'],['VER','Vermessung']];
let b=null,host=null,dlg=null,beauftragt=null,fragt=false;
function mount(bridge){b=bridge;host=document.getElementById('fsLeiste');if(host)host.addEventListener('click',klick)}
function refresh(){
  if(!host||!b)return;const d=b.read();
  if(b.istMuster?.()||!betrifft(d)||!d.tasks?.length){host.hidden=true;host.innerHTML='';return}
  host.hidden=false;const f=d.project.freigabe||{},st=stand(d),darf=b.canEdit()&&b.darfFestlegen(),t=[];
  if(st==='vorschlag')t.push('<span class="bz-chip bz-entwurf">Vorschlag</span><span class="bz-text">Noch nicht festgelegt. Zuerst mit den Fachplanern abstimmen, dann bleibt er.</span>',darf?'<button type="button" class="btn" data-fs="festlegen">Festlegen …</button>':'');
  else if(st==='festgelegt')t.push('<span class="bz-chip fs-fest">Festgelegt</span><span class="bz-text">Fassung '+esc(f.fassung)+' vom '+de(f.am)+(f.abgestimmt?.length?' · abgestimmt mit '+esc(aufzaehlen(f.abgestimmt.map(k=>(DISZ.find(x=>x[0]===k)||[k,k])[1]))):'')+(f.mitgeteilt?' · dem Auftraggeber mitgeteilt am '+de(f.mitgeteilt):'')+'</span>',
    darf&&!f.mitgeteilt?'<button type="button" class="btn btn-quiet" data-fs="mitgeteilt">Dem Auftraggeber mitgeteilt</button>':'',darf?'<button type="button" class="btn btn-quiet" data-fs="neu">Neue Fassung …</button>':'');
  else{
    const a=abweichungen(d);
    t.push('<span class="bz-chip bz-entwurf">Fassung '+(Number(f.fassung||0)+1)+' in Arbeit</span><span class="bz-text">'+esc(f.neu?.grund||'')+(a.length?' · '+esc(a.slice(0,2).map(x=>'«'+x.name+'» '+de(x.von)+' → '+de(x.auf)).join(', '))+(a.length>2?' und '+(a.length-2)+' weitere':''):' · noch kein Meilenstein verschoben')+'</span>',
      darf?'<button type="button" class="btn" data-fs="festlegen">Fassung '+(Number(f.fassung||0)+1)+' festlegen …</button><button type="button" class="btn btn-quiet" data-fs="verwerfen">Verwerfen</button>':'');
  }
  host.innerHTML='<div class="bz-zeile">'+t.join('')+'</div>';
}
function dialog(html){
  if(!dlg){dlg=document.createElement('dialog');dlg.className='fs-dialog';document.body.append(dlg);dlg.addEventListener('close',()=>{fragt=false})}
  dlg.innerHTML=html;dlg.querySelectorAll('[data-zu]').forEach(x=>x.onclick=()=>dlg.close());if(!dlg.open)dlg.showModal();return dlg;
}
async function ladeBeauftragt(){
  if(beauftragt)return beauftragt;beauftragt=[];
  try{const {data}=await b.sb.from('office_projekt_angaben').select('wert').eq('project_id',b.projekt()).eq('schluessel','fachplaner').maybeSingle();beauftragt=Object.entries(data?.wert||{}).filter(([,v])=>v==='beauftragt').map(([k])=>k)}catch{}
  return beauftragt;
}
async function frageFestlegen(){
  const d=b.read(),n=(Number(d.project.freigabe?.fassung)||0)+1,vor=new Set(d.project.freigabe?.abgestimmt||await ladeBeauftragt());
  const x=dialog('<form method="dialog"><h2>Terminplan festlegen'+(n>1?' · Fassung '+n:'')+'</h2><p>Die Termine werden festgehalten. Danach ändern sie sich nur mit einer neuen Fassung und einem Grund; Stand und Ist-Termine lassen sich weiter eintragen.</p>'+
    '<fieldset><legend>Abgestimmt mit</legend><div class="fs-wahl">'+DISZ.map(([k,name])=>'<label><input type="checkbox" value="'+k+'"'+(vor.has(k)?' checked':'')+'> '+esc(name)+'</label>').join('')+'</div></fieldset>'+
    '<label class="fs-feld">Dem Auftraggeber mitgeteilt am (falls schon geschehen)<input type="date" name="mitgeteilt"></label><p class="fs-hinweis" data-hinweis></p>'+
    '<div class="fs-knoepfe"><button type="button" class="btn btn-quiet" data-zu>Abbrechen</button><button type="submit" class="btn btn-primary">Festlegen</button></div></form>');
  const wahl=()=>[...x.querySelectorAll('.fs-wahl input:checked')].map(i=>i.value),hinweis=()=>{x.querySelector('[data-hinweis]').textContent=wahl().length?'':'Ohne Fachplaner geht es auch, zum Beispiel in LPH 1 und 2. Kommen später welche dazu, prüfen sie ihre Termine.'};
  x.querySelector('.fs-wahl').onchange=hinweis;hinweis();
  x.querySelector('form').onsubmit=()=>{b.write(festlegen(b.read(),{heute:b.heute(),abgestimmt:wahl(),mitgeteilt:x.querySelector('[name="mitgeteilt"]').value},root.TBATerminplanPlanning));b.toast('Terminplan festgelegt, Fassung '+n+'.')};
}
function frageNeu(vorher=''){
  const x=dialog('<form method="dialog"><h2>'+(vorher||'Neue Fassung')+'</h2><p>'+(vorher?'Die Änderung wurde nicht übernommen. Termine ändern sich nur mit einer neuen Fassung.':'Solange die neue Fassung in Arbeit ist, lassen sich die Termine ändern.')+' Die festgelegten Termine bleiben zum Vergleich erhalten.</p>'+
    (b.canEdit()&&b.darfFestlegen()?'<label class="fs-feld">Warum ändert er sich?<textarea name="grund" rows="2" maxlength="300" required placeholder="z. B. Die Genehmigung kommt sechs Wochen später"></textarea></label>':'<p class="fs-hinweis">Eine neue Fassung beginnt die Projektleitung.</p>')+
    '<div class="fs-knoepfe"><button type="button" class="btn btn-quiet" data-zu>'+(vorher?'Bei den Terminen bleiben':'Abbrechen')+'</button>'+(b.canEdit()&&b.darfFestlegen()?'<button type="submit" class="btn btn-primary">Neue Fassung beginnen</button>':'')+'</div></form>');
  x.querySelector('form').onsubmit=e=>{const g=x.querySelector('[name="grund"]')?.value.trim();if(!g){e.preventDefault();return}b.write(neueFassung(b.read(),{heute:b.heute(),grund:g}));b.toast('Neue Fassung begonnen. Die Termine lassen sich jetzt ändern.')};
}
async function klick(e){
  const a=e.target.closest('[data-fs]')?.dataset.fs;if(!a||!b.canEdit()||!b.darfFestlegen())return;
  if(a==='festlegen')void frageFestlegen();
  if(a==='neu')frageNeu();
  if(a==='mitgeteilt'){const d=JSON.parse(JSON.stringify(b.read()));d.project.freigabe={...d.project.freigabe,mitgeteilt:b.heute()};b.write(d);b.toast('Notiert: dem Auftraggeber am '+de(b.heute())+' mitgeteilt.')}
  if(a==='verwerfen'){const d=verwerfen(b.read(),root.TBATerminplanPlanning);if(!d){b.toast('Die festgelegten Termine sind nicht mehr da.');return}if(await root.TBA_FENSTER.ja('Zurück auf die festgelegten Termine der Fassung '+b.read().project.freigabe.fassung+'?',{text:'Was seitdem verschoben wurde, fällt weg.',knopf:'Verwerfen',gefahr:true})){b.write(verwerfen(b.read(),root.TBATerminplanPlanning)||d);b.toast('Es gelten wieder die festgelegten Termine.')}}
}
// Der Editor ruft das, wenn er eine Terminänderung an einem festen Plan zurückgenommen hat.
function fragen(){if(fragt||!host)return;fragt=true;frageNeu('Der Terminplan ist festgelegt')}
const api={mount,refresh,fragen,gesperrt,betrifft,stand,festlegen,neueFassung,verwerfen,abweichungen,termine};
root.TBATerminplanFestlegen=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
