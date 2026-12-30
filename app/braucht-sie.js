/* TBA Office · «Braucht Sie» eines Projekts (22.12.2026, Claude; Edgar Martínez: drei Fragen, die am meisten wiegen; sie
   beantworten sich auch selbst, aus Unterlagen und Wissen). Gerechnet wird in projekt-check-kern.js, live beim Öffnen; was
   jemand beantwortet, aufschiebt oder nicht braucht, steht in office_projekt_fragen und kommt nicht wieder. Eine Antwort mit
   Inhalt geht zugleich ins Projektwissen, damit sie nicht in dieser Liste verschwindet. */
(()=>{
'use strict';
const C=()=>window.TBA_PROJEKT_CHECK,A=()=>window.TBA_PROJEKTANGABEN;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const d=i=>/^\d{4}-\d{2}-\d{2}/.test(String(i||''))?i.slice(8,10)+'.'+i.slice(5,7)+'.'+i.slice(0,4):'';
const plus=(i,n)=>{const x=new Date(i+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
const ART={frage:'Frage',hinweis:'Hinweis',termin:'Termin',abweichung:'Weicht ab'};
// Endet ein Name selbst mit einem Punkt («… e.V.»), steht am Satzende trotzdem nur einer.
const einPunkt=t=>String(t??'').replace(/([^.])\.\.(?!\.)/g,'$1.');
const offen=new Set();   // Projekte, die «Alle ansehen» offen haben

// vergabe.js kommt nur, wenn ein Vergabeterminplan aus einem älteren Stand des Bauzeitenplans stammt.
let holtVergabe=null;
function vergabe(plaene){
  if(window.TBA_VERGABE?.nachziehen)return window.TBA_VERGABE;if(!C().vergabeQuellen(plaene).length)return null;
  return holtVergabe||=new Promise(ja=>{const x=document.createElement('script');x.src='../vergabe.js?v=3';x.onload=()=>ja(window.TBA_VERGABE||null);x.onerror=()=>{x.remove();holtVergabe=null;ja(null)};document.head.append(x)});
}
// Rechnungen, die auf Prüfung oder Zahlung warten, mit allen ihres Auftrags (30.12.2026). Der Rechenkern der Kostenverfolgung kommt nur, wenn es welche gibt.
let holtVerfolgung=null;
const skript=src=>new Promise((ja,nein)=>{const x=document.createElement('script');x.src=src;x.onload=ja;x.onerror=()=>{x.remove();nein(Error(src))};document.head.append(x)});
const verfolgung=()=>window.TBA_KOSTENVERFOLGUNG?Promise.resolve(window.TBA_KOSTENVERFOLGUNG):holtVerfolgung||=(window.TBA_GEWERKE?Promise.resolve():skript('../gewerke.js?v=2')).then(()=>skript('../kostenverfolgung-kern.js?v=1')).then(()=>window.TBA_KOSTENVERFOLGUNG).catch(e=>{holtVerfolgung=null;throw e});
async function rechnungenVon(sb,pid){
  const o=await sb.from('office_rechnungen').select('auftrag_id').eq('project_id',pid).in('stand',['offen','geprueft']).limit(300),ids=[...new Set((o.data||[]).map(x=>x.auftrag_id))];if(o.error||!ids.length)return null;
  const [KV,a,r]=await Promise.all([verfolgung(),sb.from('office_auftraege').select('id,titel,bedingungen').in('id',ids).eq('is_archived',false).limit(300),sb.from('office_rechnungen').select('id,auftrag_id,art,nr,eingegangen_am,gefordert_cent,geprueft_cent,skonto_cent,stand').in('auftrag_id',ids).limit(1000)]);
  return a.error||r.error?null:{KV,auftraege:a.data||[],rechnungen:r.data||[]};
}
// Liest, was die Regeln brauchen; Terminpläne und Karten hat das Panorama schon.
async function laden(sb,projektId,{plaene=[],karten=[],heute}){
  if(!C())return null;
  const [fr,an,dok,li,lp,be,pr,re]=await Promise.all([
    sb.from('office_projekt_fragen').select('id,schluessel,art,titel,text,warum,gewicht,bezug,faellig,status,antwort,antwort_quelle,belege,spaeter_bis,beantwortet_am,updated_at').eq('project_id',projektId).limit(500),
    sb.from('office_projekt_angaben').select('schluessel,wert,stand,quelle,fundstelle').eq('project_id',projektId),
    sb.from('office_projektdokumente').select('id,art').eq('project_id',projektId).in('art',['entscheidungsliste','eingang','fachplanerbedarf']),
    sb.from('office_leitideen').select('satz,saetze').eq('project_id',projektId).maybeSingle(),
    sb.from('office_leitidee_pruefungen').select('bezug,created_at').eq('project_id',projektId).order('created_at',{ascending:false}).limit(20),
    sb.from('office_besprechungen').select('id,titel,datum,vorgang,status,verteilt:optionen->>zusammenfassung').eq('project_id',projektId).neq('status','festgehalten').eq('optionen->>beruehrt','true').limit(60),
    sb.from('office_projects').select('projektleiter_id').eq('id',projektId).maybeSingle(),
    rechnungenVon(sb,projektId).catch(e=>{console.warn('Rechnungen',e?.message||e);return null})
  ]);
  if(fr.error)return null;
  const ids=(dok.data||[]).map(x=>x.id),zeilen=ids.length?await sb.from('office_projektdokument_zeilen').select('id,nr,dokument_id,daten').in('dokument_id',ids).limit(1000):{data:[]};
  const listen={};for(const x of dok.data||[])listen[x.art]=(zeilen.data||[]).filter(z=>z.dokument_id===x.id);
  const angaben=Object.fromEntries((an.data||[]).map(a=>[a.schluessel,a])),gespeichert=fr.data||[];
  const leitidee=li.error?null:{...(li.data||{satz:'',saetze:[]}),pruefungen:lp.data||[]};
  const rechner=await vergabe(plaene);
  let live=[];try{live=C().pruefe({heute,plaene,karten,listen,angaben,leitidee,gespraeche:be.data||[],rechnungen:re,leitung:pr.data&&'projektleiter_id' in pr.data?pr.data.projektleiter_id||'':undefined},{planung:window.TBATerminplanPlanning,vergabe:rechner,verfolgung:re?.KV})}catch(e){console.warn('Projekt-Check',e)}
  return {fragen:C().zusammen(live,gespeichert,heute),beantwortet:C().beantwortet(gespeichert,heute),angaben,gespeichert,leitidee};
}
function karte(x){
  const kn=(x.antworten||[]).map(([w,t],i)=>'<button type="button" class="'+(i?'secondary':'')+'" data-bs-antwort="'+esc(w)+'">'+esc(t)+'</button>').join('');
  return '<article class="cockpit-card bs-karte'+(x.art==='abweichung'?' is-conflict':'')+'" data-bs="'+esc(x.schluessel)+'"><span class="cockpit-kind bs-'+esc(x.art)+'">'+esc(ART[x.art]||'Frage')+'</span><p>'+esc(x.titel)+'</p>'+(x.text?'<small>'+esc(einPunkt(x.text))+'</small>':'')+(x.warum?'<small class="bs-warum">'+esc(einPunkt(x.warum))+'</small>':'')+
    '<div class="cockpit-actions" data-bs-knoepfe>'+kn+(kn?'':'<button type="button" data-bs-antwort="frei">Antworten …</button>')+'</div><form data-bs-form hidden></form><div class="bs-fuss"><button type="button" data-bs-spaeter>Später</button>'+((x.art==='frage'||x.art==='hinweis')&&!x.bezug?.pages?'<button type="button" data-bs-weg>Nicht nötig</button>':'')+(kn&&x.art==='frage'&&!x.bezug?.pages?'<button type="button" data-bs-antwort="frei">Antworten …</button>':'')+'</div></article>';
}
function markup(m,projektId){
  if(!m)return '';
  const alle=m.fragen,zeigen=offen.has(projektId)?alle:alle.slice(0,3),mehr=alle.length-zeigen.length;
  return (alle.length?'<div class="cockpit-cards bs-karten">'+zeigen.map(karte).join('')+'</div>'+(mehr>0||offen.has(projektId)&&alle.length>3?'<button type="button" class="cockpit-more" data-bs-alle>'+(mehr>0?mehr+' weitere ansehen':'Nur die wichtigsten drei')+'</button>':''):'')+
    (m.beantwortet.length?'<div class="bs-selbst"><h3>Vom Office beantwortet</h3>'+m.beantwortet.slice(0,5).map(f=>'<div class="bs-selbst-zeile" data-bs-id="'+esc(f.id)+'"><div><b>'+esc(f.titel)+'</b><span>'+esc(f.antwort||'')+'</span>'+((f.belege||[])[0]?'<small>«'+esc(f.belege[0].zitat||'')+'» · '+esc([f.belege[0].name,f.belege[0].stelle].filter(Boolean).join(', '))+'</small>':'')+'</div><span class="bs-fuss"><button type="button" data-bs-stimmt>Stimmt</button><button type="button" data-bs-stimmt-nicht>Stimmt nicht</button></span></div>').join('')+'</div>':'');
}

/* ctx: {sb,ich,projekt:{id,name,key},heute,m,plaene,meldung(text),nachher(),oeffnePlan(id),oeffneListe(art,zeile),oeffneLeitidee(ziel),oeffneAustausch(ziel),oeffnePages(ansicht),oeffneBaurecht(),oeffneKosten(id),oeffneRechnung(id),oeffneTeam()} */
function binden(root,ctx){
  const {m}=ctx;if(!root||!m)return;const {sb}=ctx,pid=ctx.projekt.id;
  const finde=e=>m.fragen.find(x=>x.schluessel===e.closest('[data-bs]')?.dataset.bs);
  // Speichert eine Antwort an der Frage; gibt es ihre Zeile noch nicht, entsteht sie.
  async function sichern(x,w){
    const zeile={status:w.status,antwort:w.antwort||null,antwort_quelle:w.status==='spaeter'?null:'person',spaeter_bis:w.spaeter_bis||null,beantwortet_von:w.status==='spaeter'?null:ctx.ich,beantwortet_am:w.status==='spaeter'?null:new Date().toISOString()};
    let r=x.id?await sb.from('office_projekt_fragen').update(zeile).eq('id',x.id).select('id'):await sb.from('office_projekt_fragen').insert({project_id:pid,schluessel:x.schluessel,art:x.art,titel:x.titel.slice(0,240),text:(x.text||'').slice(0,1600),warum:(x.warum||'').slice(0,800),gewicht:x.gewicht,bezug:x.bezug||{},faellig:x.faellig||null,...zeile}).select('id');
    if(r.error&&/23505/.test(String(r.error.code)))r=await sb.from('office_projekt_fragen').update(zeile).eq('project_id',pid).eq('schluessel',x.schluessel).select('id');
    if(r.error||!r.data?.length){ctx.meldung('Nicht gespeichert'+(r.error?.message?': '+r.error.message:'. Bitte noch einmal versuchen.'));return false}
    x.id=r.data[0].id;
    if(w.antwort&&w.wissen)await sb.rpc('office_wissen_beitrag_teilen',{p_project:pid,p_titel:x.titel.slice(0,200),p_inhalt:w.antwort,p_art:'notiz',p_quelle:'Braucht Sie',p_seite:null});
    return true;
  }
  async function fertig(x,w,text){if(await sichern(x,w)){await ctx.nachher();ctx.meldung(text,{rueck:async()=>{await sb.from('office_projekt_fragen').update({status:'offen',antwort:null,antwort_quelle:null,spaeter_bis:null,beantwortet_am:null}).eq('id',x.id).select('id');await ctx.nachher()}})}}
  function formular(k,{label,typ='text',platz='',knopf='Speichern',wert=''},los){
    const f=k.querySelector('[data-bs-form]');k.querySelector('[data-bs-knoepfe]').hidden=true;f.hidden=false;
    f.innerHTML='<label>'+esc(label)+(typ==='date'?'<input type="date" required value="'+esc(wert)+'">':'<textarea required rows="3" maxlength="3000" placeholder="'+esc(platz)+'"></textarea>')+'</label><div class="cockpit-actions"><button type="submit">'+esc(knopf)+'</button><button type="button" class="secondary" data-bs-zu>Abbrechen</button></div>';
    const e=f.querySelector('textarea,input');e.focus();
    f.querySelector('[data-bs-zu]').onclick=()=>{f.hidden=true;f.innerHTML='';k.querySelector('[data-bs-knoepfe]').hidden=false};
    f.onsubmit=async ev=>{ev.preventDefault();const v=e.value.trim();if(!v)return;f.querySelectorAll('button').forEach(b=>b.disabled=true);await los(v);f.querySelectorAll('button').forEach(b=>b.disabled=false)};
  }
  async function ist(x,tag){
    const f=await window.TBA_PLANNER_BIBLIOTHEK.istEintragen(x.bezug.terminplan,[{id:x.bezug.vorgang,ist:tag}]);
    if(f){ctx.meldung(f);return}
    await fertig(x,{status:'beantwortet',antwort:'Geschehen am '+d(tag)+'.'},'Im Terminplan eingetragen: '+d(tag)+'.');
  }
  // «Noch niemand»: daraus wird eine Aufgabe im Planner, fällig in zwei Wochen.
  async function aufgabe(x){
    const bis=plus(ctx.heute,14),titel=x.bezug?.aufgabe||x.titel.replace(/\?$/,'').replace(/^(Ist|Sind|Gibt es|Soll|Stehen)\s+/,'').replace(/^./,c=>c.toUpperCase())+': klären';
    const r=await sb.from('isabella_tasks').insert({client_key:'frage:'+pid+':'+x.schluessel,project_id:pid,title:titel.slice(0,200),notes:[x.warum].filter(Boolean).join('\n'),due_date:bis,start_date:ctx.heute,work_status:'not_started',priority:'medium',metadata:{source:'projekt-check',frage:x.schluessel}}).select('id');
    if(r.error&&!/23505/.test(String(r.error.code))){ctx.meldung('Die Aufgabe ließ sich nicht anlegen: '+r.error.message);return}
    await fertig(x,{status:'beantwortet',antwort:(x.bezug?.aufgabe?'Als':'Noch niemand; als')+' Aufgabe angelegt, fällig am '+d(bis)+'.'},'Aufgabe «'+titel+'» angelegt, fällig am '+d(bis)+'.');
  }
  root.addEventListener('click',async e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.bsAlle!==undefined){offen.has(pid)?offen.delete(pid):offen.add(pid);await ctx.nachher();return}
    const selbst=b.closest('[data-bs-id]');
    if(selbst){
      const f=m.beantwortet.find(x=>x.id===selbst.dataset.bsId);if(!f)return;b.disabled=true;
      const ja=b.dataset.bsStimmt!==undefined,r=await sb.from('office_projekt_fragen').update(ja?{bezug:{...(f.bezug||{}),bestaetigt:true}}:{status:'offen',antwort:null,antwort_quelle:null,beantwortet_am:null,bezug:{...(f.bezug||{}),abgelehnt:[...((f.bezug||{}).abgelehnt||[]),String(f.antwort||'').slice(0,300)].slice(-5)}}).eq('id',f.id).select('id');
      if(r.error){ctx.meldung('Nicht gespeichert: '+r.error.message);b.disabled=false;return}
      // Eine Angabe, die aus einem Dokument kam und nicht stimmt, ist wieder offen.
      const key=(f.bezug||{}).angabe;if(!ja&&key)await sb.from('office_projekt_angaben').update({stand:'offen'}).eq('project_id',pid).eq('schluessel',key).eq('stand','belegt').select('schluessel');
      await ctx.nachher();ctx.meldung(ja?'Bestätigt.':'Die Frage ist wieder offen; diese Antwort kommt nicht noch einmal.');return;
    }
    const x=finde(b),k=b.closest('[data-bs]');if(!x)return;
    if(b.dataset.bsSpaeter!==undefined){const bis=C().spaeterBis(x,ctx.heute);await fertig(x,{status:'spaeter',spaeter_bis:bis},'Kommt am '+d(bis)+' wieder.');return}
    if(b.dataset.bsWeg!==undefined){await fertig(x,{status:'nicht_noetig'},'Abgelegt als «nicht nötig».');return}
    const w=b.dataset.bsAntwort;if(!w)return;
    const frei=(label,platz)=>formular(k,{label,platz},v=>fertig(x,{status:'beantwortet',antwort:v,wissen:true},'Gespeichert, auch im Projektwissen.'));
    if(w==='frei')return frei('Antwort','Was ist der Stand?');
    // Neue Fassungen von Gesetzen: was sich ändert, in «Vorschriften», für das Land dieses Projekts
    if(w==='recht'){const z='../vorschriften.html?projekt='+encodeURIComponent(pid)+'&aenderung='+encodeURIComponent(x.bezug?.recht||'').replace(/%3A/gi,':');if(window.TBA_OFFICE_WERKZEUG?.oeffnen)void window.TBA_OFFICE_WERKZEUG.oeffnen(z);else location.href=z;return}
    // Was das Office im Baurecht des Hauses gefunden hat: der Reiter; dort steht es unter «Jetzt klären» ganz oben.
    if(w==='baurecht'){ctx.oeffneBaurecht?.();return}
    if(w==='kosten'){ctx.oeffneKosten?.(x.bezug?.kosten||null,x.bezug?.seit||'');return}
    if(w==='rechnung'){ctx.oeffneRechnung?.(x.bezug?.rechnung||null);return}
    if(w==='karten'){void window.TBA_PLANNER_BIBLIOTHEK?.oeffnen({projekt:ctx.projekt,phase:x.bezug?.karten,status:t=>t&&ctx.meldung(t),fertig:async()=>ctx.nachher()});return}
    if(w==='oeffnen'){if(x.bezug?.terminplan)ctx.oeffnePlan(x.bezug.terminplan);else if(x.bezug?.liste)ctx.oeffneListe(x.bezug.liste,x.bezug.zeile);return}
    // Austausch: was kommen soll (die Übersicht), ein Gespräch, die vorbereitete Ausgabe oder die, die der Terminplan als Nächstes verlangt.
    if(w==='leitung'){ctx.oeffneTeam?.();return}
    if(w==='austausch'){ctx.oeffneAustausch?.();return}
    // Eine Frage der Bauherrschaft beantwortet man in Pages, dort, wo sie die Antwort liest.
    if(w==='pages'){ctx.oeffnePages?.(x.bezug?.pages||'fragen');return}
    if(w==='gespraech'){ctx.oeffneAustausch?.({gespraech:x.bezug?.besprechung||x.bezug?.vorgang});return}
    if(w==='ausgabe'){ctx.oeffneAustausch?.(x.bezug?.ausgabe?{ausgabe:x.bezug.ausgabe}:{vorgang:x.bezug?.vorgang});return}
    if(w==='leitidee'){ctx.oeffneLeitidee?.(x.bezug?.vorgang?{plan:x.bezug.terminplan,vorgang:x.bezug.vorgang}:null);return}
    if(w==='stand'){const p=ctx.plaene.find(p=>p.id===x.bezug.terminplan);if(p)window.TBA_PLANNER_BIBLIOTHEK.standNachtragen({plan:p,ids:x.bezug.vorgaenge,status:ctx.meldung,fertig:ctx.nachher});return}
    if(w==='ja')return ist(x,x.bezug.datum);
    if(w==='anders'&&x.schluessel.startsWith('geschehen:'))return formular(k,{label:'An welchem Tag?',typ:'date',wert:x.bezug.datum},v=>ist(x,v));
    if(w==='anders')return frei('Was ist in diesem Projekt anders?','z. B. drei Varianten statt zwei, dazu ein Modell');
    if(w==='noch_nicht'){const bis=plus(ctx.heute,3);await fertig(x,{status:'spaeter',spaeter_bis:bis},'Das Office fragt am '+d(bis)+' wieder.');return}
    if(w==='mitgeteilt'){
      const g=await sb.from('office_terminplan_instances').select('id,state,server_revision').eq('id',x.bezug.terminplan).maybeSingle(),st=g.data?.state;
      if(st?.project?.freigabe){st.project.freigabe.mitgeteilt=ctx.heute;await sb.from('office_terminplan_instances').update({state:st,updated_at:new Date().toISOString()}).eq('id',g.data.id).eq('server_revision',g.data.server_revision).select('id')}
      await fertig(x,{status:'beantwortet',antwort:'Mitgeteilt am '+d(ctx.heute)+'.'},'Notiert: mitgeteilt am '+d(ctx.heute)+'.');return;
    }
    if(w==='gefallen')return formular(k,{label:'Was ist entschieden?',platz:'z. B. Variante 2 mit Hof, ohne Tiefgarage'},async v=>{const f=await window.TBA_PLANNER_BIBLIOTHEK.istEintragen(x.bezug.terminplan,[{id:x.bezug.vorgang,ist:ctx.heute}]);if(f){ctx.meldung(f);return}
      await fertig(x,{status:'beantwortet',antwort:v,wissen:true},'Gespeichert, auch im Terminplan und im Projektwissen.')});
    if(w==='geklaert')return frei('Wie ist es geklärt?','z. B. angefragt am 12.12., Zusage bis Februar');
    if(w==='nicht_noetig'){await fertig(x,{status:'nicht_noetig'},'Abgelegt als «nicht nötig».');return}
    if(w==='niemand'){b.disabled=true;return aufgabe(x)}
    if(w==='spaeter_da')return formular(k,{label:'Wann kommt es?',typ:'date',wert:x.faellig||''},v=>fertig(x,{status:'beantwortet',antwort:'Kommt am '+d(v)+'.',wissen:true},'Gespeichert. Passt der Terminplan noch?'));
    if(w==='angabe'){location.href='../projektbeginn.html?projekt='+pid+(x.bezug?.angabe?'&frage='+x.bezug.angabe:'');return}
    await fertig(x,{status:'beantwortet',antwort:b.textContent.trim()},'Gespeichert.');
  });
}
// «Angaben zum Projekt» im Panorama: was zählt, in wenigen Zeilen; die letzte öffnet «Baurecht» mit den Maßen des Hauses.
function angabenPanel(m,pid){
  const a=m?.angaben||{},K=A();if(!K)return '';
  const haus='<div><dt>Haus</dt><dd><a class="bs-haus" href="../vorschriften.html?projekt='+esc(pid)+'&amp;pruefen=1" data-work-open-tool="baurecht">'+esc(K.hausText(a.haus?.wert,a.haus_gelesen?.wert,a.haus_modell?.wert)||'Prüfen, was für das Haus gilt')+'</a></dd></div>';
  const zeilen=['auftraggeber','aufgabe','kostenvorgabe','baurecht','termine'].map(k=>[K.FRAGE.get(k),K.text(k,a[k]?.wert),a[k]]).filter(x=>x[1]),NAME={auftraggeber:'Auftraggeber',aufgabe:'Aufgabe',kostenvorgabe:'Kostenvorgabe',baurecht:'Baurecht',termine:'Termine'};
  return '<section class="cockpit-panel" aria-labelledby="cockpitAngaben"><div class="cockpit-head"><h2 id="cockpitAngaben">Angaben zum Projekt</h2><a class="cockpit-link" href="../projektbeginn.html?projekt='+esc(pid)+'">'+(zeilen.length?'Alle ansehen':'Ausfüllen')+'</a></div>'+
    (zeilen.length?'<dl class="bs-angaben">'+zeilen.map(([f,t,x])=>'<div><dt>'+NAME[f.key]+'</dt><dd>'+esc(t)+(x.stand==='angenommen'?' <em>angenommen</em>':'')+'</dd></div>').join('')+haus+'</dl>':'<p class="cockpit-empty">Auftraggeber, Kostenvorgabe, Baurecht: Zehn kurze Fragen, und das Office fragt gezielter.</p><dl class="bs-angaben">'+haus+'</dl>')+'</section>';
}
// Aus einer Mitteilung: die Adresse nennt das Projekt, Work öffnet sein Panorama.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function adresse(versuch=0){
  const q=new URLSearchParams(String(location.hash||'').replace(/^#/,'')),id=q.get('projekt');if(q.get('section')!=='work'||q.get('braucht')!=='sie'||!UUID.test(id||''))return;
  if(!window.MINDS_WORK?.open){if(versuch<20)setTimeout(()=>adresse(versuch+1),300);return}
  history.replaceState(null,'','#section=work&project='+encodeURIComponent(id));window.MINDS_WORK.open(id,'overview');
}
window.addEventListener('hashchange',()=>adresse());setTimeout(()=>adresse(),0);
window.TBA_BRAUCHT_SIE={laden,markup,binden,angabenPanel,karte};
})();
