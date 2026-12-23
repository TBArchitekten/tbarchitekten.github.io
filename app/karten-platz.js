/* Office → Planner · Jede Karte ist der Arbeitsplatz ihrer Aufgabe (23.12.2026, Claude). In der Karte: womit man arbeitet, mit dem Stand im Projekt,
   und an jedem Prüfpunkt, was das Office schon belegen kann; bestätigt wird von einer Person. Im Planner die Ansicht «Leistungen»: dieselben Karten je
   Grundleistung der HOAI, mit dem, was getan ist, was fehlt und wer dran ist. Welche Werkzeuge und Belege zu welcher Aufgabe gehören, steht in
   karten-werkzeuge.js; hier wird nur gelesen und gezeigt. Geschrieben wird allein über die Karte (task-detail.js). */
(()=>{
'use strict';
const W=()=>window.TBA_KARTEN_WERKZEUGE,N=()=>window.TBA_NETZ;
const s=v=>v===null||v===undefined?'':String(v),esc=t=>s(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const heute=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const skripte=new Map();
function skript(src,fertig){if(fertig())return Promise.resolve(fertig());if(!skripte.has(src))skripte.set(src,new Promise(ok=>{const x=document.createElement('script');x.src=src;x.onload=()=>ok(fertig()||null);x.onerror=()=>{x.remove();skripte.delete(src);ok(null)};document.head.append(x)}));return skripte.get(src)}

// ---------- Lesen ----------
const rechnen=()=>skript('../kosten-rechnen.js?v=office7',()=>window.TBA_KOSTEN_RECHNEN||null);
/* Ob jemand den Stand des Projekts sehen darf. Listen, Austausch und Leitidee gibt die Datenbank nur dem Team, der Projektleitung und der Büroleitung,
   den Desktop nur dem Team: Wer nichts sieht, bekommt hier «nicht dabei», nicht «noch nicht angelegt». */
async function zugang(sb,pid){
  const {data}=await sb.auth.getSession(),ich=data?.session?.user?.id||'';if(!ich)return {ja:false,team:false};
  const [m,p,t]=await Promise.all([sb.from('office_members').select('role').eq('user_id',ich).maybeSingle(),sb.from('office_projects').select('projektleiter_id').eq('id',pid).maybeSingle(),sb.from('office_project_members').select('user_id').eq('project_id',pid).eq('user_id',ich).limit(1)]);
  const team=!t.error&&!!t.data?.length;return {ja:team||m.data?.role==='admin'||!!ich&&p.data?.projektleiter_id===ich,team};
}
function kostenKurz(zeile,staende,R){
  // Gerechnet wird wie in der Kostenberechnung selbst (kosten-rechnen.js); was sie als fehlend führt, fehlt auch hier.
  const st=zeile.state||{};let r=null;try{r=R?.berechne(st)}catch(e){console.warn('Karte: Kosten',e)}if(!r)return {id:zeile.id,netto:null,prozent:null,positionen:0,bezug:st.bezug||{}};
  const pos=r.positionen.filter(p=>!p.ausgeschlossen&&p.status!=='entfaellt'),ohne=k=>pos.filter(p=>(p.fehlt||[]).includes(k)).length,g=staende.filter(v=>v.abgegeben_am).sort((a,b)=>s(b.abgegeben_am).localeCompare(s(a.abgegeben_am)))[0],ab=r.vergleich.filter(v=>v.deltaCent!==null&&v.deltaCent!==0n&&!v.entfaellt),cent=c=>Number(c)/100;
  return {id:zeile.id,netto:cent(r.gesamt.bekanntCent),prozent:r.vollstaendigkeit.prozent,offen:r.gesamt.offen,positionen:pos.length,ohneKg:ohne('kg'),mitQuelle:pos.length-ohne('quelle'),ausModell:(st.positionen||[]).filter(p=>p?.mengenquelle?.art==='archicad').length,
    bezug:st.bezug||{},norm:s(st.norm),kostenstand:s(R.quartalText(st.kostenstand)),ust:s(st.ustProzent)?R.zahl(st.ustProzent)+' %':'',vergleich:r.ksSummeCent!==null,abweichungen:ab.length,ohneUrsache:ab.filter(v=>!v.ursache.trim()).length,
    vorgabe:r.vorgabe.cent===null?0:cent(r.vorgabe.cent),ueberVorgabe:r.vorgabe.cent===null?0:Math.max(0,cent(r.vorgabe.differenzCent)),staende:staende.length,abgegeben:g?{am:g.abgegeben_am,an:s(g.abgegeben_an),label:s(g.label)}:null};
}
const gemerkt=new Map();
/* Liest für ein Projekt, was die genannten Karten brauchen. Was sich nicht lesen lässt, fehlt im Ergebnis: Dann sagt die Karte nichts dazu. */
async function lade(sb,pid,codes,{frisch=false}={}){
  const {daten,listen}=W().braucht(codes),schluessel=pid+'|'+[...daten,...listen].sort().join(),alt=gemerkt.get(schluessel);
  if(!frisch&&alt&&Date.now()-alt.zeit<20000)return alt.d;
  const versprechen=(async()=>{
    const z=await zugang(sb,pid),d={heute:heute(),zugang:z},hat=k=>daten.includes(k),lies=async(k,frage,mach=x=>x)=>{try{const r=await frage;if(r.error)throw r.error;d[k]=mach(r.data??r.count??null,r)}catch(e){console.warn('Karte: '+k,e)}};
    const q=[];
    if(z.ja&&hat('listen'))q.push((async()=>{try{
      const dk=await sb.from('office_projektdokumente').select('id,art').eq('project_id',pid).in('art',listen);if(dk.error)throw dk.error;
      const ids=(dk.data||[]).map(x=>x.id),zl=ids.length?await N().alle(()=>sb.from('office_projektdokument_zeilen').select('id,nr,dokument_id,daten').in('dokument_id',ids).order('nr').order('id')):{data:[]};if(zl.error)throw zl.error;
      d.listen={};for(const x of dk.data||[])d.listen[x.art]=[...(d.listen[x.art]||[]),...(zl.data||[]).filter(r=>r.dokument_id===x.id)];
    }catch(e){console.warn('Karte: Listen',e)}})());
    if(z.ja&&hat('ausgaben'))q.push(lies('ausgaben',sb.from('office_ausgaben').select('id,titel,datum,status,empfaenger,inhalt,nachricht').eq('project_id',pid).order('created_at',{ascending:false}).limit(60)));
    if(z.ja&&hat('eingaenge'))q.push(lies('eingaenge',sb.from('office_eingaenge').select('id,titel,datum,status,disziplin,stand,plaene:inhalt->plaene').eq('project_id',pid).order('datum',{ascending:false}).limit(120),l=>(l||[]).map(e=>({...e,inhalt:{plaene:e.plaene||[]}}))));
    if(z.ja&&hat('gespraeche'))q.push(lies('gespraeche',sb.from('office_besprechungen').select('id,titel,datum,status,vorgang,punkte,optionen').eq('project_id',pid).order('datum',{ascending:false}).limit(60)));
    if(hat('terminplan'))q.push(lies('terminplan',sb.from('office_terminplan_instances').select('id,phase,state,updated_at').eq('project_id',pid).eq('is_archived',false)));
    if(hat('kosten'))q.push((async()=>{try{
      const k=await sb.from('office_kosten_instances').select('id,state,updated_at').eq('project_id',pid).eq('is_archived',false).order('updated_at',{ascending:false}).limit(1);if(k.error)throw k.error;if(!k.data?.length){d.kosten=null;return}
      const [v,R]=await Promise.all([sb.from('office_kosten_versions').select('id,label,abgegeben_am,abgegeben_an').eq('instance_id',k.data[0].id).limit(200),rechnen()]);d.kosten=kostenKurz(k.data[0],v.data||[],R);
    }catch(e){console.warn('Karte: Kosten',e)}})());
    if(hat('produkte'))q.push(lies('produkte',sb.from('office_produkt_verwendungen').select('id').eq('projekt_id',pid).neq('status','verworfen').limit(500),l=>(l||[]).length));
    if(z.ja&&hat('skizzen'))q.push((async()=>{await lies('skizzenListe',sb.from('office_skizzen').select('id,merkmale').eq('project_id',pid).eq('archiviert',false).limit(500),l=>l||[]);if(d.skizzenListe){d.skizzen=d.skizzenListe.length;d.skizzenZu=d.skizzenListe.reduce((m,x)=>{const a=x.merkmale?.aufgabe;if(a)m[a]=(m[a]||0)+1;return m},{});delete d.skizzenListe}})());
    if(z.ja&&hat('leitidee'))q.push(lies('leitidee',sb.from('office_leitideen').select('satz').eq('project_id',pid).maybeSingle(),x=>x||{satz:''}));
    if(z.ja&&hat('machbarkeit'))q.push(lies('machbarkeit',sb.from('office_machbarkeiten').select('titel,ort:state->ort,festsetzungen:state->festsetzungen,umgebung:state->umgebung,varianten:state->varianten').eq('project_id',pid).eq('archiviert',false).order('updated_at',{ascending:false}).limit(1),l=>{
      const m=l?.[0];if(!m)return null;const f=(Array.isArray(m.festsetzungen)?m.festsetzungen:[]).filter(x=>x&&x.stand!=='verworfen'&&x.gilt!=='?'),wert=a=>s(f.find(x=>x.art===a)?.wert);
      return {titel:s(m.titel),flurstuecke:(m.ort?.flst||[]).map(x=>x?.nr).filter(Boolean).slice(0,6).join(', '),festsetzungen:f.length,grz:wert('grz'),gfz:wert('gfz'),stellplaetze:wert('stellplaetze'),haeuser:(m.varianten||[]).some(v=>v?.haeuser?.length),umgebung:(m.umgebung?.punkte||[]).filter(p=>p?.stand==='achtung').map(p=>s(p.titel))};
    }));
    if(z.team&&hat('desktop'))q.push((async()=>{try{
      const [o,f]=await Promise.all([sb.from('minds_work_folders').select('name,parent_id').eq('project_id',pid).limit(500),sb.from('minds_work_files').select('id').eq('project_id',pid).limit(1000)]);if(o.error||f.error)throw o.error||f.error;
      d.desktop={ordner:(o.data||[]).filter(x=>!x.parent_id).map(x=>s(x.name)).sort((a,b)=>a.localeCompare(b,'de',{numeric:true})),dateien:(f.data||[]).length};
    }catch(e){console.warn('Karte: Desktop',e)}})());
    await Promise.all(q);return d;
  })();
  gemerkt.set(schluessel,{zeit:Date.now(),d:versprechen});try{return await versprechen}catch(e){gemerkt.delete(schluessel);throw e}
}
const vergiss=()=>gemerkt.clear();

// ---------- In der Karte ----------
const MARKE={o:'<i class="kp-grad kp-o" aria-hidden="true"></i>',v:'<i class="kp-grad kp-v" aria-hidden="true"></i>',s:'<i class="kp-grad kp-s" aria-hidden="true"></i>'};
const legende=()=>'<p class="kp-legende">'+Object.entries(W().GRAD).map(([g,[kurz,satz]])=>'<span title="'+esc(satz)+'">'+MARKE[g]+({o:'macht das Office',v:'bereitet das Office vor',s:'machen Sie'}[g]||esc(kurz))+'</span>').join('')+'</p>';
const kennt=code=>!!W()?.karte(code),ANLEITUNG={L3:'planner-lph3-hilfe.html'};
function kachel([k,tun],d,task,nurLesen){
  const w=W().WERKZEUGE[k],st=d?W().stand(k,d,task):{text:'',art:''},unter=[w.name,d&&st.text].filter(Boolean).join(' · ');
  return '<button type="button" class="kp-werkzeug'+(st.art?' ist-'+st.art:'')+'" data-kp-oeffne="'+k+'"'+(nurLesen?' disabled':'')+'><b>'+esc(tun)+'</b><span>'+esc(unter)+'</span></button>';
}
// Der Platz in der Karte, bevor etwas gelesen ist: Die Werkzeuge stehen sofort da, ihr Stand kommt nach.
function markup(code,{nurLesen=false,task=null}={}){
  const k=W()?.karte(code);if(!k)return '';
  return '<section class="kp" data-kp="'+esc(code)+'"><div class="minds-task-section-head"><strong>Womit</strong><span data-kp-hinweis></span>'+(ANLEITUNG[code.slice(0,2)]?'<a class="kp-anleitung" href="../'+ANLEITUNG[code.slice(0,2)]+'#'+esc(code)+'" target="_blank" rel="noopener">Anleitung zu dieser Karte ›</a>':'')+'</div><div class="kp-werkzeuge">'+k.w.map(x=>kachel(x,null,task,nurLesen)).join('')+'</div></section>';
}
function grade(ort,code){
  const l=ort.querySelectorAll('[data-task-check-id]');
  l.forEach(z=>{const p=W().punkt(z.dataset.taskCheckId);if(!p||z.querySelector('.kp-grad'))return;const m=document.createElement('span');m.className='kp-marke';m.innerHTML=MARKE[p.grad];m.title=W().GRAD[p.grad][1];m.setAttribute('role','img');m.setAttribute('aria-label',W().GRAD[p.grad][1]);z.querySelector('[data-task-check-text]').after(m)});
  if(l.length&&!ort.querySelector('.kp-legende')&&kennt(code))ort.querySelector('#taskDetailChecks')?.insertAdjacentHTML('beforebegin',legende());
}
/* o: {sb, ort, task, projekt, bestaetige(liste [{id,text}]), geschlossen()}. Liest den Stand und trägt ihn ein; was inzwischen neu gezeichnet ist, bleibt
   unberührt. */
async function zeige(o){
  const {sb,ort,task,projekt}=o,code=W()?.codeVon(task);if(!code||!kennt(code)||!ort?.isConnected)return;
  grade(ort,code);const platz=ort.querySelector('.kp'),hinweis=platz?.querySelector('[data-kp-hinweis]');if(!platz)return;
  platz.onclick=e=>{const b=e.target.closest('[data-kp-oeffne]');if(b)void oeffne(b.dataset.kpOeffne,{task,projekt,d:o.d})};
  if(!projekt)return;let d;try{d=await lade(sb,projekt,[code],{frisch:o.frisch})}catch(e){console.warn('Karte',e);return}
  if(!ort.isConnected||!platz.isConnected)return;o.d=d;
  if(!d.zugang.ja)hinweis.textContent='Den Stand sieht das Projektteam.';
  platz.querySelector('.kp-werkzeuge').innerHTML=W().karte(code).w.map(x=>kachel(x,d,task,false)).join('');
  const b=W().belege(task,d),belegt=[];
  for(const z of ort.querySelectorAll('[data-task-check-id]')){
    const x=b[z.dataset.taskCheckId],getan=z.querySelector('[data-task-check-done]')?.checked;z.querySelector('.kp-beleg')?.remove();if(!x||getan||z.dataset.taskCheckBeleg===x.text&&!x.voll)continue;
    if(x.voll)belegt.push({id:z.dataset.taskCheckId,text:x.text});z.querySelector('.minds-task-check-beleg')?.remove();
    const p=document.createElement('p');p.className='kp-beleg'+(x.voll?' ist-voll':'');p.innerHTML='<span>'+esc(x.text)+'</span>'+(x.voll?'<button type="button" data-kp-bestaetige="'+esc(z.dataset.taskCheckId)+'">Bestätigen</button>':'');z.querySelector('[data-task-check-remove]').after(p);
  }
  ort.querySelector('.kp-alle')?.remove();
  if(belegt.length>1)ort.querySelector('#taskDetailChecks').insertAdjacentHTML('beforebegin','<p class="kp-alle"><span>'+belegt.length+' Punkte sind belegt.</span><button type="button" data-kp-alle>Alle bestätigen</button></p>');
  const tu=e=>{const eins=e.target.closest('[data-kp-bestaetige]'),alle=e.target.closest('[data-kp-alle]');if(!eins&&!alle)return;(eins||alle).disabled=true;void o.bestaetige(eins?belegt.filter(x=>x.id===eins.dataset.kpBestaetige):belegt)};
  ort.querySelectorAll('[data-kp-bestaetige],[data-kp-alle]').forEach(x=>x.addEventListener('click',tu));
}

// ---------- Ein Werkzeug öffnen ----------
/* Gespräch und Ausgabe öffnen dort, wo diese Karte hingehört: beim eigenen Eintrag, sonst beim Vorgang des Terminplans, aus dem das Office ihn
   vorbereitet; ohne beides in der Übersicht. */
function zielIn(k,task,d){
  if(!task)return null;if(k==='skizzen')return {aufgabe:task.id};const ids=(task.metadata?.office_planner?.terminplan?.executes||[]).concat(task.metadata?.office_planner?.terminplan?.anchor?.id||[]).filter(Boolean),m=W().karte(W().codeVon(task));
  const alle=(d?.terminplan||[]).flatMap(p=>p.state?.tasks||[]),name=i=>s(alle.find(t=>t.id===i)?.name),passt=r=>ids.find(i=>r&&r.test(name(i)))||ids[0];
  if(k==='gespraech'){const g=d?W().gespraecheZu(task,d)[0]:null;return g?{gespraech:g.id}:ids.length?{gespraech:passt(m?.g)}:{gespraech:'neu'}}
  if(k==='ausgabe'){const a=d?W().ausgabenZu(task,d)[0]:null;return a?{ausgabe:a.id}:ids.length?{vorgang:passt(m?.a)}:null}
  if(k==='mappe'){const v=d?W().mappenZu(task,d)[0]:null,z=v&&(d.listen?.entscheidungsvorlagen||[]).find(x=>x.daten===v);return z?{id:z.id}:null}
  return null;
}
async function oeffne(k,{task=null,projekt,d=null}={}){
  const w=W().WERKZEUGE[k],M=window.MINDS_WORK;if(!w||!M||!projekt)return;
  window.ISABELLA_APP?.closeModal?.();window.ISABELLA_APP?.showSection?.('work');
  if(w.liste){M.openListe(projekt,w.liste);return}
  M.oeffneWerkzeug(projekt,w.reiter,zielIn(k,task,d)||(w.ablauf?{ablauf:w.ablauf}:null));
}

// ---------- Planner → «Leistungen» ----------
const da=(tasks,preview)=>preview||(tasks||[]).some(t=>/^L3\./.test(W()?.codeVon(t)||''));
const BIB={LPH3:'./data/muster-planner-lph3-v0.3.json?v=lph3-038'},bibs=new Map();
async function bibliothek(phase='LPH3'){if(!bibs.has(phase))bibs.set(phase,(async()=>{const r=await fetch(BIB[phase]);if(!r.ok)throw Error('Die Aufgabenbibliothek ist gerade nicht erreichbar.');return r.json()})().catch(e=>{bibs.delete(phase);throw e}));return bibs.get(phase)}
const TAGE=['So','Mo','Di','Mi','Do','Fr','Sa'],tag=i=>/^\d{4}-/.test(s(i))?TAGE[new Date(i.slice(0,10)+'T12:00:00Z').getUTCDay()]+' '+i.slice(8,10)+'.'+i.slice(5,7)+'.':'';
const wahr=(n,e,m)=>n+' '+(n===1?e:m),auf=new Map();
const gradZeile=g=>'<span class="kl-grade">'+['o','v','s'].map(x=>'<span title="'+esc(W().GRAD[x][1])+'"'+(g[x]?'':' class="ist-null"')+'>'+MARKE[x]+g[x]+'</span>').join('')+'</span>';
/* o: {bib,tasks,muster,projekt,heute,personen(task)→HTML} */
function leistungen(o){
  const L=W().leistungen(o.bib,o.muster?[]:o.tasks);if(!L)return '';const h=o.heute||heute();
  const zeile=k=>{
    const t=k.task,w=W().karte(k.code)?.w||[],womit=w.slice(0,3).map(([x])=>W().WERKZEUGE[x].name).join(', '),spaet=t&&!k.erledigt&&t.due_date&&t.due_date<h;
    const unter=o.muster?k.rolle:!t?'nicht im Planner':k.erledigt?'erledigt':[t.due_date?(spaet?'fällig war ':'bis ')+tag(t.due_date):'ohne Termin',k.getan?k.getan+' von '+k.punkte+' Punkten':wahr(k.punkte,'Punkt','Punkte')].filter(Boolean).join(' · ');
    return '<article class="kl-karte'+(k.erledigt?' is-done':'')+(!t&&!o.muster?' ist-weg':'')+'"'+(t||o.muster?' data-work-task="'+esc(t?t.id:k.code)+'" tabindex="0"':'')+'>'+
      (t?'<button type="button" class="work-task-toggle '+(k.erledigt?'is-checked':'')+'" data-work-toggle="'+esc(t.id)+'" aria-label="'+(k.erledigt?'Wieder öffnen':'Erledigen')+': '+esc(k.titel)+'" aria-pressed="'+k.erledigt+'">'+(k.erledigt?'✓':'')+'</button>':'<i class="kl-leer" aria-hidden="true"></i>')+
      '<div><strong>'+esc(k.titel)+'</strong><small'+(spaet?' class="ist-spaet"':'')+'>'+esc(unter)+'</small></div><small class="kl-womit">'+esc(womit)+'</small>'+gradZeile(k.grad)+(t?o.personen?.(t)||'':'')+'</article>';
  };
  // Wer als Nächstes dran ist: die offene Karte mit dem frühesten Termin
  const naechste=g=>g.karten.filter(k=>k.task&&!k.erledigt).sort((a,b)=>s(a.task.due_date||'9').localeCompare(s(b.task.due_date||'9')))[0];
  const gruppe=(g,i)=>{const n=naechste(g),schluessel=o.projekt+':'+(g.buchstabe||'buero'),offen=auf.get(schluessel)??(!o.muster&&!!n&&i===erste),z=g.zahlen,p=z.punkte?Math.round(z.getan*100/z.punkte):0;
    return '<details class="kl-leistung" data-kl="'+esc(g.buchstabe||'buero')+'"'+(offen?' open':'')+'><summary><b class="kl-buchstabe">'+(g.buchstabe?esc(g.buchstabe)+')':'')+'</b><span class="kl-name"><strong>'+esc(g.kurz)+'</strong><small>'+(o.muster?wahr(z.karten,'Karte','Karten'):!z.da?'keine Karte im Planner':z.erledigt===z.da?'alles erledigt':n?'Als Nächstes: '+esc(n.titel)+(n.task.due_date?', '+tag(n.task.due_date):'')+(o.personen&&!o.personen(n.task)?' · noch niemand eingeteilt':''):'')+'</small></span>'+
      (n?'<span class="kl-wer">'+(o.personen?.(n.task)||'')+'</span>':'')+'<span class="kl-stand" data-kl-zahl>'+(o.muster?gradZeile(z.grad):z.da?'<i class="kl-balken" style="--p:'+p+'%"></i>'+z.erledigt+' von '+z.da:'')+'</span></summary>'+
      '<p class="kl-text">'+esc(g.text)+(g.buchstabe?' <small>HOAI Anlage 10, LPH '+esc(s(o.bib.phase).replace(/\D/g,''))+'</small>':'')+'</p><div class="kl-karten">'+g.karten.map((k,j)=>(g.karten.length>6&&k.abgabe!==g.karten[j-1]?.abgabe?'<h4>'+esc(k.abgabe+' · '+k.abgabeName)+'</h4>':'')+zeile(k)).join('')+'</div></details>'};
  const erste=L.gruppen.findIndex(g=>naechste(g)),z=L.zahlen,p=z.grad;
  return '<div class="kl" data-kl-projekt="'+esc(o.projekt||'muster')+'"><header class="kl-kopf"><h3>'+esc(L.titel)+'</h3><p>'+(o.muster?wahr(z.karten,'Karte','Karten')+' je Grundleistung der HOAI.':z.erledigt+' von '+wahr(z.da,'Karte','Karten')+' erledigt'+(L.fehlen?'; '+(L.fehlen===1?'eine weitere der Bibliothek steht':L.fehlen+' weitere der Bibliothek stehen')+' nicht im Planner':'')+'.')+
    ' Von '+(p.o+p.v+p.s)+' Prüfpunkten macht das Office '+p.o+', '+p.v+' bereitet es vor, '+p.s+' sind Ihre Arbeit.</p>'+legende()+'</header>'+L.gruppen.map(gruppe).join('')+'</div>';
}
// Der Filter des Planners: Karten, die nicht passen, treten zurück; eine Leistung ohne passende Karte auch. → {gezeigt,alle} (jede Karte einmal)
function filtern(body,passt){
  const alle=new Set(),gezeigt=new Set();
  body.querySelectorAll('.kl-leistung').forEach(g=>{let n=0;g.querySelectorAll('.kl-karte').forEach(k=>{const id=k.dataset.workTask,ja=id?passt(id):passt.alles!==false&&!passt.filtert;if(id){alle.add(id);if(ja)gezeigt.add(id)}k.hidden=!ja;if(ja)n++});g.classList.toggle('ist-leer',!n)});
  return {gezeigt:gezeigt.size,alle:alle.size};
}
function binden(body){const p=body.querySelector('.kl')?.dataset.klProjekt;body.querySelectorAll('.kl-leistung').forEach(d=>d.addEventListener('toggle',()=>auf.set(p+':'+d.dataset.kl,d.open)))}
window.TBA_KARTEN_PLATZ=Object.freeze({kennt,markup,zeige,lade,vergiss,oeffne,leistungen,bibliothek,da,filtern,binden,grade});
})();
