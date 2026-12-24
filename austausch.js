/* TBA Office · Austausch: was das Büro verlässt und was ankommt (22.12.2026, Claude; Edgar Martínez zu «Entregar, recibir, reunirse»: «como por
   ejemplo en Planfred (pero 10 veces mejor) y ligado como tú propones a todo el sistema de Office»).
   Pläne auf die Seite ziehen: Das Office liest jeden Plankopf, vergleicht mit der Planliste und der letzten Fassung, sagt, was neu ist,
   was fehlt und was jemand ansehen sollte, schreibt die Nachricht und legt die Planliste bei. Vorbereiten kann das ganze Team,
   ausgeben die Projektleitung. Danach steht in allen Registern, was hinausging, an wen und mit welchem Index.
   Die andere Richtung, der Eingang, ist austausch-eingang.js, das Gespräch austausch-besprechung.js; beide bekommen von hier den Rahmen
   (rahmenFuer).
   Rechnen: ausgabe-kern.js, plankopf-kern.js, plan-vergleich.js · Dateien: austausch-dateien.js · Blatt: pdf-blatt.js.
   Gespeichert wird in office_ausgaben; das Ausgeben selbst macht office_ausgabe_ausgeben in einem Zug. */
(()=>{
'use strict';
const A=window.TBA_AUSGABE,K=window.TBA_PROJEKTDOKUMENTE,D=window.TBA_AUSTAUSCH_DATEIEN,PN=window.TBA_PLANNAME,PB=window.TBA_PDF_BLATT,X=window.TBA_PROJEKTDOKUMENTE_EXPORT,N=window.TBA_NETZ,G=window.TBA_GEMEINSAM,sb=window.MINDS_SUPABASE,root=document.getElementById('aw');
const params=new URLSearchParams(location.search),UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,PROJEKT=UUID.test(params.get('projekt')||'')?params.get('projekt'):null,IM_REITER=window.self!==window.top&&window.name!=='tba-werkzeug',inApp=!!window.WINDOW_NATIVE?.available;
const s=v=>v===undefined||v===null?'':String(v),esc=v=>s(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),$=q=>root.querySelector(q),tag=A.tag,wahr=(n,e,m)=>n+' '+(n===1?e:m),muss=r=>{if(r?.error)throw Error(r.error.message||s(r.error));return r?.data};
const heute=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())},neueId=()=>Math.random().toString(36).slice(2,10),PAGES='https://tbarchitekten.github.io/pages/';
const BIB={LPH2:'./app/data/muster-planner-lph2-v0.1.json?v=lph2-01',LPH3:'./app/data/muster-planner-lph3-v0.3.json?v=lph3-038',LPH5:'./app/data/muster-planner-lph5-v0.1.json?v=lph5-02'};
const PHASE={LPH2:'Vorplanung',LPH3:'Entwurfsplanung',LPH4:'Genehmigungsplanung',LPH5:'Ausführungsplanung',LPH8:'Bauausführung'};
let ich='',ichName='',meineMail='',leitet=false,projekt=null,angaben={},docs={},listen={},plaene=[],karten=[],ausgaben=[],pages={seite:null,plaene:[]},bibs={},a=null,uhr=0,dirty=false,speichert=null,adr=new Map(),auf='',blick=null,geht=null;

function fehler(t){root.innerHTML='<div class="pb-wrap">'+zurueckLink()+'<div class="pb-banner warn">'+esc(t)+'</div></div>'}
const zurueckLink=()=>IM_REITER?'':'<a class="pb-back" href="./app/#section=work'+(PROJEKT?'&project='+PROJEKT:'')+'">‹ Zum Projekt</a>';
let meldeUhr=0;function melde(t,{schlecht=false,bleibt=false}={}){const e=$('[data-melde]');if(!e)return;clearTimeout(meldeUhr);e.classList.toggle('schlecht',schlecht);e.textContent=t;if(t&&!bleibt)meldeUhr=setTimeout(()=>{const n=$('[data-melde]');if(n?.textContent===t)n.textContent=''},schlecht?12000:4500)}
const knopf=(t,attr,k='btn')=>'<button type="button" class="'+k+'" '+attr+'>'+t+'</button>';
// Solange niemand das Projekt leitet, liegt Vorgelegtes bei der Büroleitung.
const beiWem=()=>projekt?.projektleiter_id?'der Projektleitung':'der Büroleitung',werDarf=()=>projekt?.projektleiter_id?'die Projektleitung':'die Büroleitung';

// ---------- Im Team? ----------
// Wer leitet und nicht im Team ist, sieht keine Dateien und kann keine ablegen: Bevor es darauf ankommt, fragt shared/projekt-team.js.
let imTeam=true;
async function insTeam(){
  if(imTeam)return true;if(!await window.TBA_PROJEKTTEAM.sicher({sb,projekt,ich}))return false;
  imTeam=true;document.querySelectorAll('[data-teamhinweis]').forEach(x=>x.remove());return true;
}
const teamHinweis=()=>imTeam?'':'<p class="aw-team" data-teamhinweis>Vorschau und Dateien sieht nur das Projektteam. '+knopf('Ins Team aufnehmen','data-insteam','btn aw-klein')+'</p>';

// ---------- Laden ----------
async function start(){
  if(!sb)return fehler('Office-Verbindung nicht verfügbar.');const {data,error}=await sb.auth.getSession(),session=data?.session;
  if(error||!session){if(inApp){void window.WINDOW_NATIVE.call('session.signIn');return fehler('Bitte in der App anmelden.')}if(IM_REITER)return fehler('Bitte in TBA Office neu anmelden.');location.href='./';return}
  ich=session.user.id;meineMail=s(session.user.email).toLowerCase();
  if(!PROJEKT)return fehler('Der Austausch gehört zu einem Projekt. Bitte aus dem Projekt öffnen.');
  try{
    const [mi,pr,te]=await Promise.all([sb.from('office_members').select('user_id,role,display_name,is_active').eq('user_id',ich).maybeSingle(),sb.from('office_projects').select('id,number,name,status,projektleiter_id').eq('id',PROJEKT).maybeSingle(),sb.from('office_project_members').select('user_id').eq('project_id',PROJEKT).eq('user_id',ich).limit(1)]);
    if(!mi.data?.is_active)return fehler('Kein Zugriff auf TBA Office.');projekt=pr.data;if(!projekt)return fehler('Dieses Projekt gibt es nicht, oder es fehlt der Zugriff.');
    ichName=s(mi.data.display_name);leitet=mi.data.role==='admin'||projekt.projektleiter_id===ich;imTeam=!!te.data?.length;if(!leitet&&!imTeam)return fehler('Den Austausch sieht das Projektteam. Die Projektleitung nimmt Sie ins Team auf.');
    await laden();
    await zumZiel(Object.fromEntries(params));
  }catch(e){console.error('Austausch',e);fehler(e?.message||'Der Austausch ist gerade nicht erreichbar.')}
}
// Von außen gemeint (Adresse, «Braucht Sie», Listen): eine Ausgabe, ein Eingang, ein Gespräch, eine Zeile der Liste oder ein Vorgang; sonst die Übersicht
async function zumZiel({ausgabe:w,zeile:z,vorgang:t,eingang:g,gespraech:b,dateien:f,titel}={}){
  if(f&&await mitDateien(s(f).split(','),s(titel)))return;
  if(g&&ein.gibtEs(g))return ein.oeffne(g);if(b&&await be.ziel(b))return;if(w&&ausgaben.some(x=>x.id===w))return oeffne(w);if(z&&zeile('ausgaben',z))return vorbereiten(z);
  const r=t&&geplant().find(x=>x.vorgang===t);if(r)return vorbereiten(r.zeile||r.vorgang);uebersicht();
}
// Wohin jemand geht, während hier noch etwas offen ist: zuerst sichern
async function verlasse(){await speichern();await ein.schliesse();await be.schliesse()}
async function laden(){
  const [au,dk,an,tp,ta,se]=await Promise.all([
    sb.from('office_ausgaben').select('*').eq('project_id',PROJEKT).order('created_at',{ascending:false}).limit(300),
    sb.from('office_projektdokumente').select('id,art,meta').eq('project_id',PROJEKT),
    sb.from('office_projekt_angaben').select('schluessel,wert,stand').eq('project_id',PROJEKT),
    sb.from('office_terminplan_instances').select('id,phase,updated_at,state').eq('project_id',PROJEKT).eq('is_archived',false).order('updated_at',{ascending:false}).limit(10),
    sb.from('isabella_tasks').select('id,title,checklist,completed_at,metadata').eq('project_id',PROJEKT).is('archived_at',null).like('metadata->office_planner->>task_code','%.AUS').limit(60),
    sb.from('office_pages_seiten').select('project_id,titel,bereiche').eq('project_id',PROJEKT).maybeSingle(),ein.laden(),be.laden()]);
  ausgaben=muss(au)||[];docs=Object.fromEntries((muss(dk)||[]).map(d=>[d.art,d]));angaben=Object.fromEntries((an.data||[]).map(x=>[x.schluessel,x]));plaene=tp.data||[];karten=ta.data||[];pages={seite:se.data||null,plaene:[]};
  const ids=Object.values(docs).filter(d=>['ausgaben','planliste','verteiler','fachplanerbedarf','entscheidungsliste','eingang','fragenliste','klaerungsliste','projektstartvermerk','kickoff'].includes(d.art)).map(d=>d.id),zl=ids.length?muss(await N.alle(()=>sb.from('office_projektdokument_zeilen').select('id,nr,dokument_id,daten').in('dokument_id',ids).order('nr').order('id')))||[]:[];
  listen={};for(const [art,d] of Object.entries(docs))listen[art]=zl.filter(z=>z.dokument_id===d.id);
  // Meilensteine des Terminplans und Planschlüssel wie in den Listen (projektdokumente.js)
  const ms=[],codes={};for(const p of [...plaene].sort((x,y)=>Number(y.phase==='LPH3')-Number(x.phase==='LPH3')))for(const t of p.state?.tasks||[]){if(t?.type!=='milestone'||!/^\d{4}-\d{2}-\d{2}/.test(s(t.start)))continue;const d=t.start.slice(0,10),m=/^(M\d{2}[A-Z]?)(?![A-Za-z0-9])/.exec(s(t.name).trim());if(m&&!(m[1] in codes))codes[m[1]]=d;ms.push({id:s(t.id),name:s(t.name),datum:d,phase:s(p.phase),ist:s(t.actualEnd).slice(0,10),abgeschlossen:t.status==='Abgeschlossen',plan:p.id,entwurf:p.state?.project?.entwurf===true})}
  K.setzeTermine(codes);K.setzeTerminplan(ms);
  const m=docs.planliste?.meta||{};K.setzePlanschluessel({...m,kuerzel:s(m.kuerzel).trim()||s(projekt.number).trim(),lph:s(m.lph).trim()||lphJetzt()});
  if(pages.seite){
    const [st,pl,ix]=await Promise.all([sb.from('office_pages_staende').select('id,titel,datum').eq('project_id',PROJEKT),sb.from('office_pages_plaene').select('id,nummer,titel,planliste_zeile_id').eq('project_id',PROJEKT),sb.from('office_pages_plan_indizes').select('plan_id,stand_id,index_bez,datei_id').eq('project_id',PROJEKT)]);
    const sm=new Map((st.data||[]).map(x=>[x.id,x]));pages.staende=st.data||[];pages.plaene=(pl.data||[]).map(p=>({zeile:p.planliste_zeile_id,nummer:p.nummer,titel:p.titel,indizes:(ix.data||[]).filter(i=>i.plan_id===p.id).map(i=>({index:i.index_bez,datum:sm.get(i.stand_id)?.datum,stand:sm.get(i.stand_id)?.titel,stand_id:i.stand_id,datei_id:i.datei_id}))}));
  }
}
const planungsplan=()=>plaene.find(p=>/^LPH[1-5]$/.test(s(p.phase))&&p.state?.project?.entwurf!==true)||null,lphJetzt=()=>{const p=planungsplan();return p?s(p.phase).slice(3):''},phase=()=>K.phaseVon(K.planschluessel().lph);
const kreis=()=>A.kreis({angaben,bedarf:listen.fachplanerbedarf,verteiler:listen.verteiler,ausgaben});
const zeile=(art,id)=>(listen[art]||[]).find(z=>z.id===id)||null,nummerVon=d=>K.plannummer(d),kennungen=()=>[projekt.number,docs.planliste?.meta?.kuerzel].filter(Boolean);
// Dieselbe Kennung kann in zwei Terminplänen stehen (LPH 2 und 5): dann zählt der, dessen Vorgang so heißt.
const vorgangZu=d=>{const n=K.ausgabeTermin(d).name,id=s(d?.termin).trim(),l=[];for(const p of plaene)for(const t of p.state?.tasks||[])if(id?t.id===id:n&&t.name===n)l.push({plan:p,vorgang:t});const w=A.kurzTitel(d?.anlass);return l.find(x=>A.kurzTitel(x.vorgang.name)===w)||l[0]||null};
// Die Ausgaben, die noch nicht hinaus sind, mit ihrem Termin aus dem Terminplan: aus der Liste, und was dort noch fehlt, aus dem Terminplan.
function geplant(){
  const da=new Set((listen.ausgaben||[]).map(z=>vorgangZu(z.daten)?.vorgang.id).filter(Boolean)),neu=[];
  for(const ph of new Set(plaene.filter(p=>/^LPH[2-5]$/.test(s(p.phase))&&p.state?.project?.entwurf!==true).map(p=>p.phase)))for(const d of K.ausgabenAusTerminplan(ph,[])){
    const v=d.termin&&!da.has(d.termin)?vorgangZu(d):null;if(!v||v.vorgang.status==='Abgeschlossen'||v.vorgang.actualEnd)continue;da.add(d.termin);
    neu.push({zeile:'',daten:d,titel:d.anlass,an:d.empfaenger,datum:s(v.vorgang.start).slice(0,10),vorgang:v.vorgang.id,entwurf:null})}
  return (listen.ausgaben||[]).filter(z=>s(z.daten?.anlass).trim()&&!K.istAusgegeben(z.daten)&&!ausgaben.some(x=>x.zeile_id===z.id&&x.status==='ausgegeben')).map(z=>{const t=K.ausgabeTermin(z.daten),v=vorgangZu(z.daten),e=ausgaben.find(x=>x.zeile_id===z.id&&x.status!=='ausgegeben');return {zeile:z.id,titel:s(z.daten.anlass),an:s(z.daten.empfaenger),datum:t.datum,vorgang:v?.vorgang.id||'',entwurf:e||null}}).concat(neu)
    .sort((x,y)=>(x.datum?0:1)-(y.datum?0:1)||x.datum.localeCompare(y.datum));
}
const inTagen=d=>{const n=Math.round((Date.parse(d+'T12:00:00Z')-Date.parse(heute()+'T12:00:00Z'))/864e5);return n===0?'heute':n===1?'morgen':n===-1?'gestern':n<0?'vor '+wahr(-n,'Tag','Tagen'):n<14?'in '+n+' Tagen':n<70?'in '+Math.round(n/7)+' Wochen':'in '+Math.round(n/30.4)+' Monaten'};
const wt=d=>['So','Mo','Di','Mi','Do','Fr','Sa'][new Date(d+'T12:00:00Z').getUTCDay()];

// ---------- Übersicht ----------
function kopf(k,titel,rechts=''){return zurueckLink()+'<header class="aw-kopf"><div><p class="kicker">'+esc(k)+'</p><h1>'+titel+'</h1></div><div class="aw-knoepfe">'+rechts+'</div></header><p class="aw-melde" data-melde role="status" aria-live="polite"></p>'}
let alleGeplant=false;
const nurUebersicht=()=>!a&&!ein.offen()&&!be.offen()&&!!$('.aw-wrap');
function uebersicht(){
  a=null;ein.vergiss();be.vergiss();adresse();const g=geplant(),frei=ausgaben.filter(x=>x.status!=='ausgegeben'&&!g.some(y=>y.entwurf?.id===x.id)),fertig=ausgaben.filter(x=>x.status==='ausgegeben').sort((x,y)=>s(y.datum).localeCompare(s(x.datum))||s(y.ausgegeben_am).localeCompare(s(x.ausgegeben_am))),alt=(pages.staende||[]).filter(x=>x.datum&&!fertig.some(f=>f.nachweis?.stand===x.id)).sort((x,y)=>y.datum.localeCompare(x.datum));
  const kn=e=>!e?['Vorbereiten','']:e.status==='vorgelegt'?[leitet?'Ansehen und ausgeben':'Ansehen','liegt '+beiWem()+' vor']:['Weiter vorbereiten',entwurfText(e)||'Entwurf'];
  const raus=g.map(x=>{const [t,st]=kn(x.entwurf),spaet=x.datum&&x.datum<heute();return {datum:x.datum,tun:true,html:'<li class="aw-zeile"><div class="aw-tag"><b>'+(x.datum?tag(x.datum).slice(0,6):'offen')+'</b><span'+(spaet?' class="spaet"':'')+'>'+(x.datum?wt(x.datum)+' · '+inTagen(x.datum):'ohne Termin')+'</span></div><div class="aw-was"><b>'+esc(A.kurzTitel(x.titel))+'</b><span>'+esc([x.an&&'an '+x.an.replace(/^Auftraggeber$/,'den Auftraggeber'),st].filter(Boolean).join(' · '))+'</span></div>'+knopf(t,'data-vor="'+esc(x.zeile||x.vorgang)+'"')+'</li>'}});
  // Oben, was angefangen ist; danach, was hinausgeht, was kommen soll und was zu besprechen ist, nach Tagen. Bei gleichem Tag zuerst, was
  // ankommt. Blau ist, was als Nächstes zu tun ist.
  const offen=[...ein.entwuerfe().map(x=>x.html),...frei.map(x=>'<li class="aw-zeile"><div class="aw-tag"><b>'+(x.datum?tag(x.datum).slice(0,6):'Entwurf')+'</b><span>'+(x.status==='vorgelegt'?'liegt vor':'in Arbeit')+'</span></div><div class="aw-was"><b>'+esc(x.titel)+'</b><span>'+esc(entwurfText(x)||'noch leer')+'</span></div>'+knopf('Weiter','data-oeffnen="'+x.id+'"')+'</li>')];
  let blau=false;const zl=[...ein.erwartetes(),...raus,...be.naechste()].map((x,i)=>({...x,i})).sort((x,y)=>(x.sofort?0:1)-(y.sofort?0:1)||(x.datum?0:1)-(y.datum?0:1)||s(x.datum).localeCompare(s(y.datum))||x.i-y.i).map(x=>x.tun&&!blau&&(blau=true)?x.html.replace('class="btn"','class="btn btn-primary"'):x.html),kurz=alleGeplant?zl:zl.slice(0,7);
  root.innerHTML='<div class="pb-wrap aw-wrap">'+kopf(projekt.name,'Austausch',knopf('Gespräch festhalten','data-b-neugespraech')+knopf('Etwas anderes ausgeben','data-neu'))+ein.wurf()+
    '<section class="aw-karte"><h2>Als Nächstes</h2>'+(zl.length||offen.length?'<ul class="aw-liste">'+offen.join('')+kurz.join('')+'</ul>'+(zl.length>7?knopf(alleGeplant?'Nur die nächsten':(zl.length-7)+' weitere','data-alle','btn btn-quiet'):''):'<p class="aw-leer">Im Terminplan steht nichts mehr an.</p>')+'</section>'+ein.listeHtml()+be.listeHtml()+
    (fertig.length||alt.length?'<section class="aw-karte"><h2>Ausgegeben</h2><ul class="aw-liste">'+fertig.map(x=>'<li><button type="button" class="aw-zeile" data-oeffnen="'+x.id+'"><span class="aw-tag"><b>'+tag(x.datum)+'</b><span>'+esc(x.nachtrag_zu?'Nachlieferung':'')+'</span></span><span class="aw-was"><b>'+esc(A.kurzTitel(x.titel))+'</b><span>'+esc([inhaltText(x.inhalt),'an '+(x.empfaenger||[]).map(e=>e.name).join(', ')].filter(Boolean).join(' · '))+'</span></span><span class="aw-pfeil" aria-hidden="true">›</span></button></li>').join('')+
      alt.map(x=>'<li class="aw-zeile leise"><div class="aw-tag"><b>'+tag(x.datum)+'</b><span></span></div><div class="aw-was"><b>'+esc(x.titel)+'</b><span>'+wahr(pages.plaene.filter(p=>p.indizes.some(i=>i.stand_id===x.id)).length,'Plan','Pläne')+' in Pages, vor dem Austausch</span></div></li>').join('')+'</ul></section>':'')+wer(fertig)+'</div>';
}
const inhaltText=i=>[i?.plaene?.length&&wahr(i.plaene.length,'Plan','Pläne'),i?.unterlagen?.length&&wahr(i.unterlagen.length,'Unterlage','Unterlagen')].filter(Boolean).join(', ');
// Ein Entwurf, dessen Dateien noch ankommen oder von dem eine fehlt, sagt es schon hier.
const liestNoch=z=>z?z.inhalt.plaene.filter(p=>p.liest).length+(z.arbeit||0):0,werdenGelesen=n=>(n===1?'eine Datei wird':n+' Dateien werden')+' gelesen …',ohneSie=l=>(l||[]).length?wahr(l.length,'Datei','Dateien')+' nicht aufgenommen':'';
const entwurfText=x=>{const n=liestNoch(laeufe.von(x.id));return [inhaltText(x.inhalt),n&&werdenGelesen(n),ohneSie(x.optionen?.fehlte)].filter(Boolean).join(', ')};
// Wer arbeitet mit welchem Stand? Nur, wer Pläne bekommen hat; Überholtes steht vorn.
function wer(fertig){
  const w=A.werHatWas(fertig,kreis());if(!w.leute.length)return '';
  return '<section class="aw-karte"><h2>Wer hat welchen Stand</h2><ul class="aw-liste">'+w.leute.map(l=>{const u=l.plaene.filter(p=>p.ueberholt),z=ein.zeichnetAuf(l);return '<li class="aw-wer"><b>'+esc(l.name)+'</b>'+(z.length?'<p><span class="chip chip-att">zeichnet auf altem Stand</span> '+esc(A.aufzaehlen(z,4))+'</p>':'')+(u.length?'<p><span class="chip chip-att">'+wahr(u.length,'Plan überholt','Pläne überholt')+'</span> '+esc(A.aufzaehlen(u.map(p=>p.titel+' ('+(p.index||'–')+' statt '+p.gueltig+')'),5))+'</p>':'<p>'+wahr(l.plaene.length,'Plan','Pläne')+', alle aktuell</p>')+'</li>'}).join('')+'</ul></section>';
}

// ---------- Eine Ausgabe öffnen ----------
async function vorbereiten(zid){
  if(!zeile('ausgaben',zid)){const g=geplant().find(x=>!x.zeile&&x.vorgang===zid);if(!g)return uebersicht();zid=await zeileAnlegen(g.daten)}
  const da=ausgaben.find(x=>x.zeile_id===zid&&x.status!=='ausgegeben');if(da)return oeffne(da.id);
  const z=zeile('ausgaben',zid),fertig=ausgaben.find(x=>x.zeile_id===zid&&x.status==='ausgegeben');if(fertig)return oeffne(fertig.id);
  if(!z)return uebersicht();const leute=kreis();
  await anlegen({zeile_id:zid,titel:A.kurzTitel(z.daten.anlass).slice(0,200),empfaenger:A.gemeint(s(z.daten.empfaenger)+' '+s(z.daten.anlass),leute)});
}
// Steht die Ausgabe erst im Terminplan, bekommt sie jetzt ihre Zeile in der Liste «Ausgaben».
async function zeileAnlegen(d){
  if(!docs.ausgaben){const r=await sb.from('office_projektdokumente').insert({project_id:PROJEKT,art:'ausgaben',owner_id:ich,meta:{}}).select('id,art,meta').single();if(r.error&&/23505/.test(s(r.error.code))){await laden();return zeileDa(d)||zeileAnlegen(d)}docs.ausgaben=muss(r);listen.ausgaben=[]}
  const z=muss(await sb.from('office_projektdokument_zeilen').insert({dokument_id:docs.ausgaben.id,daten:d}).select('id,nr,dokument_id,daten').single());listen.ausgaben.push(z);return z.id;
}
const zeileDa=d=>(listen.ausgaben||[]).find(z=>s(z.daten.termin)===d.termin&&z.daten.anlass===d.anlass)?.id||'';
// Etwas aus dem Desktop hinausgeben (eine Skizze, 23.12.2026): eine neue Ausgabe, in der die Dateien schon liegen; an wen, wählt man hier.
async function mitDateien(ids,titel){
  const {data}=await sb.from('minds_work_files').select('id,name').eq('project_id',PROJEKT).in('id',ids.filter(i=>UUID.test(i)).slice(0,20));if(!data?.length)return false;
  await anlegen({titel:(titel.trim()||data[0].name.replace(/\.[^.]+$/,'')).slice(0,200),empfaenger:[],inhalt:{plaene:[],unterlagen:data.map(f=>({id:neueId(),name:f.name,datei_id:f.id,fremd:true})),weg:[]}});return true;
}
async function anlegen(w){
  const r=await sb.from('office_ausgaben').insert({project_id:PROJEKT,status:'entwurf',inhalt:{plaene:[],unterlagen:[],weg:[]},...w}).select('*').single();
  // Jemand hat sie im selben Moment angelegt: dann ihre öffnen.
  if(r.error&&/23505/.test(s(r.error.code))){await laden();return vorbereiten(w.zeile_id)}
  ausgaben.unshift(muss(r));await oeffne(r.data.id);
}
// Der Entwurf, wie die Seite ihn führt: fassung und basis sagen, auf welchem gemeinsamen Stand sie weiterschreibt (gemeinsam-kern.js).
const bereit=r=>{const z={...r,inhalt:{plaene:[],unterlagen:[],weg:[],...r.inhalt},optionen:{...r.optionen},nachricht:{...r.nachricht},fassung:s(r.updated_at)};z.basis=G.kopie(G.nur(r,zuSpeichern(z)));return z};
const holeBilder=async()=>{adr=await D.adressen(sb,a.inhalt.plaene.map(p=>p.vorschau_pfad&&p.vorschau_pfad.slice(0,-4)+'_k.jpg')).catch(()=>new Map())};
function adresse(){const q=new URLSearchParams({projekt:PROJEKT});if(a)q.set('ausgabe',a.id);try{history.replaceState(null,'','?'+q)}catch{}}
async function oeffne(id){
  const r=muss(await sb.from('office_ausgaben').select('*').eq('id',id).maybeSingle());if(!r)return uebersicht();ein.vergiss();be.vergiss();const i=ausgaben.findIndex(x=>x.id===id);if(i<0)ausgaben.unshift(r);else ausgaben[i]=r;
  // Kommen seine Dateien noch an, ist es derselbe Entwurf wie eben.
  const l=laeufe.von(id);a=l&&r.status!=='ausgegeben'?l:bereit(r);if(a===l){dirty=true;clearTimeout(uhr);uhr=setTimeout(()=>void speichern(),700)}auf='';adresse();

  await holeBilder();
  if(a.status==='ausgegeben')return beleg();
  await bib(phase());zeige();void vergleicheAlle();void gibtEsNoch(a);
}
async function bib(p){if(BIB[p]&&!bibs[p])try{bibs[p]=await(await fetch(BIB[p])).json()}catch{bibs[p]=null}return bibs[p]||null}
// Die Karte, die zu einem Meilenstein gehört: sein Abschluss oder seine Ausgabe in der Aufgabenbibliothek («L3.A3.ABS»), sonst keine
async function karteZu({plan:p,vorgang:v}){
  const ph=s(plaene.find(x=>x.id===p)?.phase),l=(await bib(ph))?.buckets||[];
  for(const b of l)for(const r of b.scheduleReferences||[])if(/^(Abschluss|Ausgabe)$/.test(r.role)&&K.findeAufgabe({task:r.taskId,name:r.name},ph)?.id===v)return b.code+(r.role==='Abschluss'?'.ABS':'.AUS');
  return '';
}
// Was das Office zu dieser Ausgabe weiß: Vorgang, Abgabe der Bibliothek, Karte, Umfang, Fristen
function wissen(){
  const z=a.zeile_id?zeile('ausgaben',a.zeile_id):null,v=z?vorgangZu(z.daten):null,ph=v?.plan.phase||phase(),ab=(K.ABGABEN[ph]||[]).find(r=>{const t=K.findeAufgabe(r,ph);return v&&t?.id===v.vorgang.id||z&&new RegExp('(?:^|·\\s*)'+r.psp.replace('.','\\.')+'(?!\\d)').test(s(z.daten.meilenstein))}),code=ab?'L'+(ph==='LPH2'&&ab.code==='A1'?'1':ph.slice(3))+'.'+ab.code+'.AUS':'';
  const karte=karten.find(k=>k.metadata?.office_planner?.task_code===code)||null,plan=v?.plan||planungsplan(),dat=a.datum||heute();
  return {zeile:z,vorgang:v?.vorgang||null,plan,phase:ph,code,karte,umfang:code?A.umfang(bibs[ph],code):[],fristen:A.fristen(plan?.state?.tasks||[],v&&!v.vorgang.actualEnd?[s(v.vorgang.start).slice(0,10),dat].sort()[0]:dat,dat),termin:z?K.ausgabeTermin(z.daten).datum:''};
}
// Alles neu rechnen: Zuordnung, Zweifel, was fehlt, Nachricht
function stand(){
  const w=wissen(),st=A.letzteStaende(ausgaben.filter(x=>x.id!==a.id),pages.plaene);
  const pl=A.zuordnen(a.inhalt.plaene.filter(p=>!p.liest),{zeilen:listen.planliste||[],nummerVon,staende:st}).map(p=>({...p,aenderung:p.eigen?.aenderung??s(p.vergleich?.vermerk)})),weg=new Set(a.inhalt.weg||[]);
  // In der Reihenfolge der Planliste, nicht in der, in der die Dateien fertig wurden
  const platz=new Map((listen.planliste||[]).map((z,i)=>[z.id,i]));pl.sort((p,q)=>(platz.get(p.zeile)??1e6)-(platz.get(q.zeile)??1e6)||s(p.nummer).localeCompare(s(q.nummer),'de',{numeric:true})||s(p.titel).localeCompare(s(q.titel),'de',{numeric:true}));
  const alle=pl.length&&!a.nachtrag_zu?A.fehlende(pl,listen.planliste||[],{umfang:w.umfang,staende:st}):[],gueltig=A.weiterGueltig(alle,st),offen=alle.filter(z=>!gueltig.some(g=>g.zeile===z.id)),fehlt=offen.filter(z=>!weg.has(z.id)),un=a.inhalt.unterlagen||[],leute=kreis();
  const ph=w.phase,opt=a.optionen,pg={bauherr:pages.seite?opt.bauherr??a.empfaenger.some(e=>e.rolle==='auftraggeber'):false,fachplanung:pages.seite?opt.fachplanung??a.empfaenger.some(e=>e.rolle==='fachplaner'):false,link:PAGES};
  const en=(listen.entscheidungsliste||[]).map(z=>z.daten).filter(d=>d.status==='vorgelegt').map(d=>({thema:d.thema||d.frage,bis:K.faelligAm('entscheidungsliste',d)})),frei=(w.karte?.checklist||[]).some(c=>/nicht die freigabe/i.test(s(c.text)));
  const basis={titel:a.titel,datum:a.datum||heute(),phase:ph,plaene:pl,unterlagen:un,fehlt:fehlt.map(z=>({zeile:z.id,titel:z.daten.titel})),gueltig,empfaenger:a.empfaenger,fristen:w.fristen,pages:pg,terminplan:un.some(u=>/terminplan/i.test(u.name)),keineFreigabe:frei,projekt:projekt.name,absender:ichName,entscheidungen:en};
  return {...basis,w,offen,weg,leute,neu:A.nachricht(basis),hinweise:A.pruefe(pl,{heute:heute(),lph:s(K.planschluessel().lph),titel:a.titel,projektnummer:projekt.number,fristen:w.fristen,ag:a.empfaenger.some(e=>e.rolle==='auftraggeber')}).filter(h=>!(a.optionen.gesehen||[]).includes(h.art+':'+h.plaene.join(','))),unterlagenOffen:A.unterlagenOffen(w.umfang,un)};
}

// ---------- Vorbereiten ----------
function rahmen(x){
  const w=x.w,n=x.plaene.length+x.unterlagen.length;
  root.innerHTML='<div class="pb-wrap aw-wrap"><button type="button" class="pb-back aw-zurueck" data-uebersicht>‹ Austausch</button><header class="aw-kopf"><div><p class="kicker">'+(a.nachtrag_zu?'Nachlieferung':'Ausgabe')+' · '+esc(projekt.name)+'</p><h1 class="aw-titel"><input data-titel value="'+esc(a.titel)+'" maxlength="200" aria-label="Titel der Ausgabe"></h1><p class="aw-unter">'+esc([w.termin&&'laut Terminplan am '+tag(w.termin)+', '+inTagen(w.termin),a.status==='vorgelegt'&&'liegt '+beiWem()+' vor'].filter(Boolean).join(' · '))+'</p></div><div class="aw-knoepfe">'+knopf('Verwerfen','data-verwerfen','btn btn-quiet')+'</div></header><p class="aw-melde" data-melde role="status" aria-live="polite"></p>'+teamHinweis()+
    '<div class="aw-spalten"><div class="aw-links"><label class="aw-wurf'+(n?' klein':'')+'" data-wurf><input type="file" multiple data-dateien><b>'+(n?'Weitere Dateien':'Pläne hierher ziehen')+'</b><span>'+(n?'hierher ziehen oder auswählen; gleiche Pläne werden ersetzt':'alle auf einmal, auch DWG, IFC und Unterlagen, oder auswählen')+'</span></label><div data-lauf></div><div data-hinweise></div><div data-plaene></div><div data-fehlt></div><div data-unterlagen></div></div>'+
    '<div class="aw-rechts"><div data-leute></div><div data-nachricht></div><div data-schluss></div></div></div></div>';
}
function zeige(){
  const x=stand();if(!$('[data-wurf]')||$('[data-wurf]').classList.contains('klein')!==(x.plaene.length+x.unterlagen.length>0)){
    // Was gerade gemeldet ist, bleibt stehen, auch wenn der Rahmen neu entsteht.
    const m=$('[data-wurf]')&&$('[data-melde]'),t=m?.textContent||'',rot=!!m?.classList.contains('schlecht');rahmen(x);if(t){const n=$('[data-melde]');n.textContent=t;n.classList.toggle('schlecht',rot)}
  }
  male(x);
}
function male(x=stand()){
  const f=document.activeElement?.closest?.('[data-aenderung],[data-text],[data-betreff]');
  teil('[data-lauf]',laufHtml());teil('[data-hinweise]',hinweiseHtml(x));if(!f?.matches('[data-aenderung]'))teil('[data-plaene]',plaeneHtml(x));teil('[data-fehlt]',fehltHtml(x));teil('[data-unterlagen]',unterlagenHtml(x));teil('[data-leute]',leuteHtml(x));if(!f?.matches('[data-text],[data-betreff]'))teil('[data-nachricht]',nachrichtHtml(x));teil('[data-schluss]',schlussHtml(x));
}
// Wer mit der Tastatur arbeitet, behält seine Stelle: Nach dem Neumalen bekommt derselbe Knopf den Fokus zurück.
function teil(q,h){
  const e=$(q);if(!e||e.dataset.h===h)return;const f=document.activeElement,k=f&&f!==e&&e.contains(f)?[...f.attributes].filter(x=>x.name.startsWith('data-')).map(x=>'['+x.name+'="'+CSS.escape(x.value)+'"]').join(''):'';
  e.innerHTML=h;e.dataset.h=h;e.querySelectorAll('textarea').forEach(hoch);if(k)e.querySelector(k)?.focus({preventScroll:true});
}
function hoch(t){t.style.height='auto';t.style.height=Math.min(900,t.scrollHeight+2)+'px'}
function laufHtml(){const l=liestNoch(a);return (l?'<div class="aw-lauf"><progress></progress><span>'+(l===1?'Eine Datei wird':l+' Dateien werden')+' gelesen und abgelegt …</span></div>':'')+nichtDabeiHtml()}
const plan=id=>a.inhalt.plaene.find(p=>p.id===id);
// Dateien, die nicht im Paket gelandet sind, stehen da, bis sie es sind oder jemand auf sie verzichtet: Eine Meldung, die nach Sekunden verschwindet, übersieht man.
// Sie stehen am Entwurf selbst: auch morgen noch, dann ohne «Noch einmal», weil die Datei nur bis zum Neuladen da ist.
const behalten=new Map(),nichtDabei=(z=a)=>z.optionen.fehlte||[],grund=e=>s(e?.message||e).replace(/[.\s]+$/,'');
function fehlt(z,f,e,fest=false){const id=neueId();behalten.set(id,f);z.optionen.fehlte=[...nichtDabei(z).filter(x=>x.name!==f.name),{id,name:f.name,grund:grund(e),...(fest?{fest}:{})}].slice(-60)}
function wiederDa(z,namen){const l=nichtDabei(z).filter(x=>!namen.has(x.name));if(l.length)z.optionen.fehlte=l;else delete z.optionen.fehlte}
function nichtDabeiHtml(){const l=nichtDabei();return l.length?'<section class="aw-karte aw-ansehen"><h2>Nicht aufgenommen</h2><ul>'+l.map(x=>'<li><p>«'+esc(x.name)+'»: '+esc(x.grund)+'.'+(x.fest||behalten.has(x.id)?'':' Bitte noch einmal hierher ziehen.')+'</p><div>'+(x.fest||!behalten.has(x.id)?'':knopf('Noch einmal','data-nochmal="'+x.id+'"','btn aw-klein'))+knopf('Ohne diese Datei','data-ohne="'+x.id+'"','btn btn-quiet aw-klein')+'</div></li>').join('')+'</ul></section>':''}
function hinweiseHtml(x){
  if(!x.hinweise.length)return '';
  return '<section class="aw-karte aw-ansehen"><h2>Bitte ansehen</h2><ul>'+x.hinweise.map((h,i)=>'<li><p>'+esc(h.text)+'</p><div>'+(h.knoepfe||[]).map(([v,t])=>knopf(esc(t),'data-setze="'+esc(v)+'" data-plan="'+h.plaene[0]+'"','btn aw-klein')).join('')+(h.art==='ohne_index'&&h.plaene.length===1?'<label class="aw-index">Index <input data-index="'+h.plaene[0]+'" maxlength="6" size="5"></label>':'')+(['gleicher_index','doppelt'].includes(h.art)?knopf('Ansehen','data-blick="'+h.plaene.at(-1)+'"','btn aw-klein'):'')+knopf('Ist in Ordnung','data-gesehen="'+i+'"','btn btn-quiet aw-klein')+'</div></li>').join('')+'</ul></section>';
}
const LAGE={neu:['neu',''],neuer_index:['neuer Index','blau'],gleich:['unverändert','leise'],zurueck:['älter als ausgegeben','warn'],ohne_index:['Index fehlt','warn']};
function plaeneHtml(x){
  if(!x.plaene.length)return '';const erste=x.plaene.every(p=>!p.vorher);
  return '<section class="aw-karte"><h2>'+wahr(x.plaene.length,'Plan','Pläne')+(erste?'':'<small>'+esc([x.plaene.filter(p=>p.lage==='neuer_index').length&&x.plaene.filter(p=>p.lage==='neuer_index').length+' mit neuem Index',x.plaene.filter(p=>p.lage==='neu').length&&x.plaene.filter(p=>p.lage==='neu').length+' erstmals',x.plaene.filter(p=>p.lage==='gleich'&&!p.vergleich?.anders).length&&x.plaene.filter(p=>p.lage==='gleich'&&!p.vergleich?.anders).length+' unverändert'].filter(Boolean).join(', '))+'</small>')+'</h2><ul class="aw-plaene">'+x.plaene.map(p=>{
    const [lt,lk]=p.lage==='gleich'&&p.vergleich?.anders?['geändert, gleicher Index','warn']:LAGE[p.lage],b=adr.get(s(p.vorschau_pfad).slice(0,-4)+'_k.jpg')||p.klein||'';
    return '<li class="aw-plan"><button type="button" class="aw-bild" data-blick="'+p.id+'" aria-label="'+esc(p.titel)+' ansehen">'+(b?'<img src="'+esc(b)+'" alt="" loading="lazy">':'')+'</button><div class="aw-plantext"><b>'+esc(p.titel)+'</b><span>'+esc([p.nummer,p.massstab,p.format,p.datum&&tag(p.datum),(p.austausch||[]).map(d=>A.endung(d.name).toUpperCase()).join(', ')].filter(Boolean).join(' · '))+'</span></div><div class="aw-ix"><b>'+(p.vorher?.index&&p.lage!=='gleich'?'<s>'+esc(p.vorher.index)+'</s> ':'')+esc(p.index||'–')+'</b>'+(erste&&p.lage==='neu'?'':'<span class="aw-lage '+lk+'">'+lt+'</span>')+'</div>'+
      (p.vorher&&p.lage!=='zurueck'?'<label class="aw-aend"><span class="sr">Änderung zum letzten Index</span><textarea rows="1" data-aenderung="'+p.id+'" placeholder="'+(p.vergleich?'keine Änderung gefunden':geht===p.id?'wird verglichen …':'Änderung zum letzten Index')+'">'+esc(p.aenderung)+'</textarea></label>':'')+'<button type="button" class="aw-weg" data-heraus="'+p.id+'" aria-label="'+esc(p.titel)+' aus dem Paket nehmen" title="Aus dem Paket nehmen">×</button></li>'}).join('')+'</ul></section>';
}
function fehltHtml(x){
  const g=x.gueltig.length?'<p class="meta">Weiter gültig bleibt '+esc(A.aufzaehlen(x.gueltig.map(v=>v.titel+' ('+(v.index||'ohne Index')+')'),8))+'.</p>':'';if(!x.offen.length)return g&&'<section class="aw-karte">'+g+'</section>';
  return '<section class="aw-karte"><h2>Nicht im Paket<small>'+(x.fehlt.length?'Was blau ist, kündigt die Nachricht als «folgt» an.':'Davon steht nichts in der Nachricht.')+'</small></h2><div class="aw-pillen">'+x.offen.map(z=>knopf(esc(z.daten.titel),'data-folgt="'+z.id+'" aria-pressed="'+!x.weg.has(z.id)+'"','pill')).join('')+'</div>'+(x.offen.length>3?knopf(x.fehlt.length?'Nichts davon ankündigen':'Alle ankündigen','data-folgt-alle="'+(x.fehlt.length?'0':'1')+'"','btn btn-quiet aw-klein'):'')+g+'</section>';
}
const LISTEN_DAZU=['klaerungsliste','entscheidungsliste','fragenliste','schnittstellen','austausch','verteiler'];
function unterlagenHtml(x){
  const l=LISTEN_DAZU.filter(k=>docs[k]&&!x.unterlagen.some(u=>u.liste===k)),off=x.unterlagenOffen;
  if(!x.plaene.length&&!x.unterlagen.length&&!off.length)return '';
  return '<section class="aw-karte"><h2>Unterlagen'+(off.length?'<small>Zum Standard gehören auch: '+esc(off.map(o=>o.name.replace(/\s*\(.*\)$/,'')).join(', '))+'</small>':'')+'</h2>'+(x.plaene.length?'<ul class="aw-unterlagen"><li><span>Planliste</span><small>legt das Office bei</small></li>':'<ul class="aw-unterlagen">')+x.unterlagen.map(u=>'<li><span>'+esc(u.titel||u.name)+'</span><small>'+(u.liste?'aus den Listen, Stand '+tag(u.stand):'')+'</small><button type="button" class="aw-weg" data-heraus-u="'+u.id+'" aria-label="'+esc(u.name)+' herausnehmen">×</button></li>').join('')+'</ul>'+
    ((vorschlaege.length||l.length)?'<div class="aw-dazu">'+vorschlaege.map(f=>knopf('+ '+esc(f.name),'data-desktop="'+f.id+'"','pill')).join('')+l.map(k=>knopf('+ '+esc(K.DOKUMENTE[k].kurz),'data-liste="'+k+'"','pill')).join('')+'</div>':'')+'</section>';
}
function leuteHtml(x){
  const an=new Set(a.empfaenger.map(e=>e.name)),alle=[...x.leute,...a.empfaenger.filter(e=>!x.leute.some(l=>l.name===e.name))];
  return '<section class="aw-karte"><h2>An</h2><div class="aw-pillen">'+alle.map(e=>knopf(esc(e.name)+(e.disziplin&&e.buero?' <small>'+esc(e.disziplin)+'</small>':''),'data-wer="'+esc(e.name)+'" aria-pressed="'+an.has(e.name)+'"','pill')).join('')+'</div><form class="aw-person" data-person><input class="pb-input" name="name" placeholder="Name oder Büro" maxlength="120" aria-label="Weitere Person oder Büro"><select class="pb-input" name="rolle" aria-label="Rolle"><option value="fachplaner">Fachplanung</option><option value="auftraggeber">Bauherrschaft</option><option value="behoerde">Behörde</option><option value="firma">Firma</option></select><button class="btn">Dazu</button></form></section>';
}
const text=x=>a.nachricht.eigen?{betreff:s(a.nachricht.betreff),text:s(a.nachricht.text)}:x.neu;
function nachrichtHtml(x){
  if(!x.plaene.length&&!x.unterlagen.length)return '';const t=text(x);
  return '<section class="aw-karte"><h2>Nachricht'+(a.nachricht.eigen?knopf('Neu schreiben','data-neutext','btn btn-quiet aw-klein'):'')+'</h2><input class="pb-input aw-betreff" data-betreff value="'+esc(t.betreff)+'" aria-label="Betreff"><textarea class="pb-input aw-text" data-text aria-label="Text der Nachricht">'+esc(t.text)+'</textarea></section>';
}
function schlussHtml(x){
  const leer=!x.plaene.length&&!x.unterlagen.length,laeuft=liestNoch(a)>0,grund=leer?'Noch nichts im Paket.':laeuft?'Die Dateien werden noch gelesen.':!a.empfaenger.length?'An wen geht es?':'';
  const pg=pages.seite?'<fieldset class="aw-pages"><legend>In Pages zeigen</legend><label><input type="checkbox" data-pg="bauherr"'+(x.pages.bauherr?' checked':'')+'> der Bauherrschaft</label><label><input type="checkbox" data-pg="fachplanung"'+(x.pages.fachplanung?' checked':'')+'> der Fachplanung</label></fieldset>':'';
  const reg=[...(x.plaene.length?['Planliste']:[]),'Ausgaben',...(x.pages.bauherr||x.pages.fachplanung?['Pages']:[]),...(x.w.vorgang&&x.w.vorgang.status!=='Abgeschlossen'?['Terminplan']:[]),...(x.w.karte?['Karte im Planner']:[])];
  return '<section class="aw-karte aw-schluss"><label class="aw-datum">Ausgegeben am <input type="date" class="pb-input" data-datum value="'+esc(a.datum||heute())+'" max="'+heute()+'"></label>'+(x.plaene.length?pg:'')+(leitet?knopf('Ausgeben','data-ausgeben'+(grund?' disabled':''),'btn btn-primary'):knopf(a.status==='vorgelegt'?'Liegt '+beiWem()+' vor':beiWem().replace('d','D')+' vorlegen','data-vorlegen'+(grund||a.status==='vorgelegt'?' disabled':''),'btn btn-primary'))+'<p class="meta">'+(grund||(leitet?'Schreibt in '+A.aufzaehlen(reg)+'. Danach ist die Ausgabe fest; Änderungen sind eine Nachlieferung.':'Ausgeben kann '+werDarf()+'.'))+'</p></section>';
}

// ---------- Speichern ----------
const zuSpeichern=(z=a)=>({titel:s(z.titel).trim()||'Ausgabe',datum:z.datum||null,status:z.status,inhalt:{plaene:z.inhalt.plaene.filter(p=>!p.liest).map(({klein,liest,datei,...p})=>p),unterlagen:z.inhalt.unterlagen,weg:z.inhalt.weg||[]},empfaenger:z.empfaenger,nachricht:z.nachricht,optionen:z.optionen});
// Was vorgelegt ist und dann geändert wird, liegt nicht mehr vor.
function beruehrt(z){if(z.status==='vorgelegt'&&!leitet){z.status='entwurf';void frageZu(z.id)}}
function geaendert({neu=true}={}){beruehrt(a);dirty=true;clearTimeout(uhr);uhr=setTimeout(()=>void speichern(),700);if(neu)zeige()}
async function speichern(){
  clearTimeout(uhr);if(speichert)await speichert;if(!dirty||!a||a.status==='ausgegeben')return true;dirty=false;
  speichert=sichere(a);const g=await speichert;speichert=null;return g;
}
/* Schreibt einen Entwurf, ob er gerade offen ist oder nicht, eins nach dem anderen. Hat ihn inzwischen jemand anderes geändert, steht danach
   beides darin, hier wie dort; was währenddessen getippt wurde, auch. */
const sichere=z=>z.kette=(z.kette||Promise.resolve()).then(()=>schreibe(z)).catch(e=>{console.error('Speichern',e);return false});
async function schreibe(z){
  if(z.weg)return true;const w=G.kopie(zuSpeichern(z)),r=await G.speichere(sb,'office_ausgaben',z,w,'ausgegeben');
  if(r.fehler){if(a===z){dirty=true;melde('Nicht gespeichert: '+s(r.fehler.message),{schlecht:true})}return false}
  if(r.weg||r.zu){z.weg=!!r.weg;if(a===z){dirty=false;await oeffne(z.id);melde(r.weg?'Diesen Entwurf hat jemand verworfen.':'Diese Ausgabe ist inzwischen ausgegeben.',{schlecht:true,bleibt:true})}return true}
  const i=ausgaben.findIndex(x=>x.id===z.id);if(i>=0)ausgaben[i]={...ausgaben[i],...r.felder};if(nurUebersicht())uebersicht();
  if(r.anders){uebernimm(z,G.drei(w,zuSpeichern(z),r.felder));if(a===z){await holeBilder();if(a===z){zeige();void vergleicheAlle();melde('Jemand hat diesen Entwurf inzwischen auch geändert. Jetzt steht beides hier.',{bleibt:true})}}return 'anders'}return true;
}
function uebernimm(z,w){const alt=new Map(z.inhalt.plaene.map(p=>[p.id,p]));Object.assign(z,w,{inhalt:{...w.inhalt,plaene:[...w.inhalt.plaene.map(p=>({...p,...(alt.get(p.id)?.klein?{klein:alt.get(p.id).klein}:{})})),...z.inhalt.plaene.filter(p=>p.liest)]}})}
// Was im Desktop inzwischen gelöscht ist, kann nicht hinausgehen: Es steht dann unter «nicht dabei» → true, wenn etwas fehlt.
async function gibtEsNoch(z){
  if(!imTeam||z.status==='ausgegeben'||laeufe.von(z.id))return false;const v=await D.verschwunden(sb,z.inhalt).catch(()=>null);if(!v||a!==z)return false;
  z.inhalt.plaene=v.plaene;z.inhalt.unterlagen=v.unterlagen;z.optionen.fehlte=[...nichtDabei(z).filter(x=>!v.namen.includes(x.name)),...v.namen.map(name=>({id:neueId(),name,grund:'liegt nicht mehr im Desktop'}))].slice(-60);geaendert();return true;
}
// Zurück auf der Seite, oder bevor etwas hinausgeht: Hat jemand den Entwurf inzwischen geändert, steht zuerst der neue Stand da (dann false).
async function frisch(dann=''){
  const z=a;if(!z||dirty||speichert||geschieht||z.status==='ausgegeben'||laeufe.von(z.id))return true;const {data:r,error}=await sb.from('office_ausgaben').select('updated_at').eq('id',z.id).maybeSingle();
  if(error||a!==z||dirty||r&&s(r.updated_at)===z.fassung)return true;await oeffne(z.id);melde(!r?'Diesen Entwurf hat jemand verworfen.':a?.status==='ausgegeben'?'Diese Ausgabe ist inzwischen ausgegeben.':'Jemand hat diesen Entwurf inzwischen geändert. Hier steht jetzt der neue Stand.'+dann,{bleibt:true});return false;
}
// Bevor etwas hinausgeht: gesichert und auf dem neuesten Stand. Sonst steht jetzt da, was neu ist, und wer ausgibt, sieht es zuerst an.
async function neuester(z){
  const dann=' Bitte ansehen, dann ausgeben.',g=await speichern();if(g==='anders'&&a===z)melde('Jemand hat diesen Entwurf inzwischen auch geändert. Jetzt steht beides hier.'+dann,{bleibt:true});if(g!==true||!await frisch(dann)||a!==z)return false;
  if(await gibtEsNoch(z)){melde('Eine Datei liegt nicht mehr im Desktop.'+dann,{schlecht:true,bleibt:true});return false}return a===z;
}
const laeufe=D.unterwegs(z=>sichere(z));
// Eine Datei ist da (oder nicht aufgenommen): In der offenen Ausgabe sieht man es, sonst wird sie im Hintergrund gesichert.
function angekommen(z){if(z.weg)return;if(a===z)geaendert();else{beruehrt(z);void laeufe.sichern(z)}}
const alles=()=>{void speichern();void ein.speichern();void be.speichern()};
addEventListener('pagehide',alles);document.addEventListener('visibilitychange',()=>{if(document.hidden)alles();else{void frisch();void ein.frisch();void be.frisch()}});

// ---------- Dateien ----------
const ordnerName=(z,tag='')=>(tag?tag+' ':'')+s(z.titel).slice(0,80).trim()+(tag?'':' (in Vorbereitung)'),ordnerLauf=new Map();
function ordnerDerAusgabe(z=a){
  if(!ordnerLauf.has(z.id))ordnerLauf.set(z.id,(async()=>{
    const pfad=await D.hatOrdner(sb,PROJEKT,'03 Pläne')?['03 Pläne','Ausgaben']:['Ausgaben'],id=await D.eigenerOrdner(sb,PROJEKT,{da:z.optionen.ordner,pfad,name:ordnerName(z),belegt:async o=>!!muss(await sb.from('office_ausgaben').select('id').eq('project_id',PROJEKT).neq('id',z.id).eq('optionen->>ordner',o).limit(1))?.length});
    if(z.optionen.ordner!==id){z.optionen.ordner=id;if(a===z)dirty=true}return id;
  })().catch(x=>{ordnerLauf.delete(z.id);throw x}));
  return ordnerLauf.get(z.id);
}
const warte=[];let laufende=0;
const nacheinander=fn=>new Promise((ok,nein)=>{warte.push(async()=>{try{ok(await fn())}catch(e){nein(e)}});weiter()});
function weiter(){while(laufende<2&&warte.length){laufende++;void warte.shift()().finally(()=>{laufende--;weiter()})}}
async function nimm(dateien){
  const l=[...dateien].filter(f=>f.size>0),z=a;if(l.length&&z&&await insTeam())await nimmFuer(z,l);
}
async function nimmFuer(z,l){
  wiederDa(z,new Set(l.map(f=>f.name)));for(const f of l.filter(f=>f.size>49e6))fehlt(z,f,'größer als 49 MB, das geht noch nicht',true);
  const gut=l.filter(f=>f.size<=49e6),pdf=gut.filter(f=>A.endung(f.name)==='pdf').map(f=>[f,{id:neueId(),name:f.name,liest:true}]),rest=gut.filter(f=>A.endung(f.name)!=='pdf');
  z.inhalt.plaene.push(...pdf.map(([,p])=>p));z.arbeit=(z.arbeit||0)+rest.length;if(a===z)zeige();
  await laeufe.tun(z,()=>a===z,async()=>{
    const ohne=(f,e)=>{console.error(f.name,e);fehlt(z,f,e)};
    let ord;try{ord=await ordnerDerAusgabe(z)}catch(e){z.inhalt.plaene=z.inhalt.plaene.filter(p=>!pdf.some(([,q])=>q===p));z.arbeit-=rest.length;for(const f of gut)ohne(f,e);angekommen(z);return}
    await Promise.all(pdf.map(([f,p])=>nacheinander(()=>liesPdf(z,p,f,ord)).catch(e=>{z.inhalt.plaene=z.inhalt.plaene.filter(x=>x!==p);ohne(f,e)}).finally(()=>angekommen(z))));
    for(const f of rest){try{const d=await D.ablegen({sb,ich,projekt:PROJEKT,ordnerId:ord,blob:f,name:f.name,meta:{ausgabe:z.id}});einordnen(z,{id:neueId(),name:f.name,datei_id:d.id,pfad:d.pfad,groesse:f.size})}catch(e){ohne(f,e)}finally{z.arbeit--;angekommen(z)}}
  });
  // Verworfen, während noch etwas ankam: Dann kommt auch das wieder weg.
  if(z.weg)return raeumeWeg(z);if(a===z){void vergleicheAlle();void sucheUnterlagen()}
}
// Eine Austauschdatei gehört zu ihrem Plan (gleiche Nummer), sonst zu den Unterlagen. Dieselbe noch einmal ersetzt die alte, auch im Desktop.
function einordnen(z,x){
  const ersetzt=l=>{for(const d of l)if(d.datei_id!==x.datei_id&&!d.fremd)void D.entfernen(sb,d).catch(()=>{})};
  if(A.artDerDatei(x.name)==='austausch'){const g=PN.lesen(x.name,{kennungen:kennungen()}),p=z.inhalt.plaene.find(p=>!p.liest&&(window.TBA_PLANKOPF.gleicheNummer(p.kopf?.nummer,g.nummer)||s(p.name).replace(/\.[^.]+$/,'')===x.name.replace(/\.[^.]+$/,'')));if(p){const l=p.austausch||[],alt=l.filter(d=>A.endung(d.name)===A.endung(x.name));p.austausch=[...l.filter(d=>!alt.includes(d)),x];ersetzt(alt);return}}
  const alt=z.inhalt.unterlagen.filter(u=>u.name===x.name);z.inhalt.unterlagen=[...z.inhalt.unterlagen.filter(u=>!alt.includes(u)),x];ersetzt(alt);
}
async function liesPdf(z,p,f,ord){
  const r=await D.lies(f,{kennungen:kennungen()});
  if(A.artDerDatei(f.name,r.kopf)!=='plan'){
    const d=await D.ablegen({sb,ich,projekt:PROJEKT,ordnerId:ord,blob:f,name:f.name,meta:{ausgabe:z.id}});z.inhalt.plaene=z.inhalt.plaene.filter(x=>x!==p);einordnen(z,{id:p.id,name:f.name,datei_id:d.id,pfad:d.pfad,groesse:f.size,seiten:r.seiten});return;
  }
  const [gross,klein]=await D.vorschau(r.bild);p.klein=URL.createObjectURL(klein);
  const d=await D.ablegen({sb,ich,projekt:PROJEKT,ordnerId:ord,blob:f,name:f.name,meta:{ausgabe:z.id,plan:r.kopf.nummer||null}}),v=await D.vorschauAblegen({sb,ich,projekt:PROJEKT,gross,klein,name:f.name});
  // Derselbe Plan noch einmal (im CAD korrigiert): Der neue ersetzt den alten, ein eigener Vermerk bleibt.
  const alt=z.inhalt.plaene.find(x=>x!==p&&!x.liest&&(x.name===f.name||r.kopf.nummer&&x.kopf?.nummer===r.kopf.nummer&&PN.titelSchluessel(PN.lesen(x.name).titel)===PN.titelSchluessel(PN.lesen(f.name).titel)));
  Object.assign(p,{datei_id:d.id,pfad:d.pfad,vorschau_pfad:v,kopf:r.kopf,groesse:f.size,seiten:r.seiten,eigen:alt?.eigen?.aenderung?{aenderung:alt.eigen.aenderung}:{},austausch:alt?.austausch||[]});delete p.liest;
  if(alt){z.inhalt.plaene=z.inhalt.plaene.filter(x=>x!==alt);void D.entfernen(sb,alt).catch(()=>{})}
}
// Jeder Plan, von dem es eine ältere Fassung gibt, wird mit ihr verglichen: im Hintergrund, einer nach dem anderen.
let vergleicht=false;
async function vergleicheAlle(){
  if(vergleicht||!a)return;vergleicht=true;const z=a;
  try{for(;;){
    if(a!==z)break;const x=stand().plaene.find(p=>p.vorher?.datei_id&&p.lage!=='zurueck'&&p.vergleich?.mit!==p.vorher.datei_id&&!p.ohneVergleich);if(!x)break;const p=plan(x.id);if(!p)break;geht=p.id;male();
    try{const [alt,neu]=await Promise.all([D.laden(sb,x.vorher.datei_id),D.laden(sb,p.datei_id)]),[ra,rn]=[await D.lies(alt.blob,{}),await D.lies(neu.blob,{})];const v=D.vergleiche({bild:ra.bild,raeume:ra.raeume},{bild:rn.bild,raeume:rn.raeume,breite:rn.breite});p.vergleich={mit:x.vorher.datei_id,anders:v.anders,anteil:v.anteil,boxen:v.boxen.slice(0,30),vermerk:v.vermerk}}
    catch(e){console.warn('Vergleich',e);p.ohneVergleich=true}
    geht=null;if(a===z)geaendert();
  }}finally{vergleicht=false;geht=null}
}
// Unterlagen aus dem Desktop, die zu dieser Abgabe passen könnten
let vorschlaege=[];
async function sucheUnterlagen(){
  const z=a;if(!z)return;const x=stand();if(!x.unterlagenOffen.length){vorschlaege=[];return}
  const {data}=await sb.from('minds_work_files').select('id,name,created_at,metadata').eq('project_id',PROJEKT).order('created_at',{ascending:false}).limit(1000),l=[];if(a!==z)return;
  for(const o of x.unterlagenOffen){const f=(data||[]).find(f=>!f.metadata?.ausgabe&&/\.(pdf|docx?|xlsx?)$/i.test(f.name)&&A.passtZu(f.name,o.name)&&!a.inhalt.unterlagen.some(u=>u.datei_id===f.id)&&!l.includes(f));if(f)l.push(f)}
  vorschlaege=l.slice(0,5);male();
}

// Auf dem Plan weiterzeichnen: im Skizzenbuch des Projekts, der Plan liegt darunter (23.12.2026)
function skizziere(datei){if(IM_REITER)window.parent.postMessage({tbaOfficeTool:'oeffnen',kind:'skizzen',datei},location.origin);else location.href='./skizzenbuch.html?'+new URLSearchParams({projekt:PROJEKT,datei})}
// ---------- Große Ansicht: Plan, vorige Fassung, beide übereinander ----------
async function zeigeBlick(x){
  if(!await insTeam())return;
  if(!x)return;const d=document.createElement('dialog');d.className='aw-blick';const hat=!!x.vorher?.datei_id;
  d.innerHTML='<header><b>'+esc(x.titel)+'</b><span class="aw-stufen">'+(hat?[['beide','Übereinander'],['neu','Neu '+x.index],['alt','Alt '+(x.vorher.index||tag(x.vorher.datum))]].map(([k,t],i)=>knopf(esc(t),'data-b="'+k+'" aria-pressed="'+(i===0)+'"')).join(''):'')+'</span><button type="button" class="btn" data-skizze>Skizzieren</button><button type="button" class="btn" data-zu>Schließen</button></header><div class="aw-flaeche" tabindex="0"><p>wird geladen …</p></div>'+(hat?'<footer><span><i class="alt"></i> nur im alten Plan</span><span><i class="neu"></i> nur im neuen Plan</span><span>'+esc(x.aenderung)+'</span></footer>':'');
  document.body.append(d);d.showModal();const fl=d.querySelector('.aw-flaeche'),b={};let art=hat?'beide':'neu';
  d.onclose=()=>d.remove();d.querySelector('[data-zu]').onclick=()=>d.close();d.querySelector('[data-skizze]').onclick=()=>{d.close();skizziere(x.datei_id)};
  const setze=()=>{const c=b[art]||b.neu;if(!c)return;fl.replaceChildren(c);einpassen(fl,c)};
  d.querySelectorAll('[data-b]').forEach(k=>k.onclick=()=>{art=k.dataset.b;d.querySelectorAll('[data-b]').forEach(q=>q.setAttribute('aria-pressed',String(q===k)));setze()});
  try{
    const bild=async fid=>{const f=await D.laden(sb,fid),p=await D.oeffne(f.blob);try{return await p.bild(1,2600)}finally{p.schliesse()}};
    b.neu=await bild(x.datei_id);if(!hat){setze();return}setze();b.alt=await bild(x.vorher.datei_id);b.beide=D.ueberlagert(b.alt,b.neu);setze();
  }catch(e){fl.innerHTML='<p>'+esc(e.message||e)+'</p>'}
}
// Ziehen verschiebt, Rad oder zwei Finger vergrößern, Doppelklick wechselt zwischen ganz und groß.
function einpassen(fl,c){
  const r=fl.getBoundingClientRect();let f=Math.min(r.width/c.width,r.height/c.height)*.98,v={k:f,x:(r.width-c.width*f)/2,y:(r.height-c.height*f)/2};const z=new Map();let abstand=0;
  const setze=()=>{c.style.transform='translate('+v.x+'px,'+v.y+'px) scale('+v.k+')'},zoom=(q,x,y)=>{const k=Math.min(Math.max(v.k*q,f*.6),Math.max(3,f*12));v={k,x:x-(x-v.x)*(k/v.k),y:y-(y-v.y)*(k/v.k)};setze()},ort=e=>{const b=fl.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]};
  c.style.transformOrigin='0 0';c.style.position='absolute';setze();
  fl.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0016),...ort(e))};fl.ondblclick=e=>{if(v.k>f*1.05){v={k:f,x:(r.width-c.width*f)/2,y:(r.height-c.height*f)/2};setze()}else zoom(3,...ort(e))};
  fl.onpointerdown=e=>{fl.setPointerCapture(e.pointerId);z.set(e.pointerId,ort(e));if(z.size===2){const [p,q]=[...z.values()];abstand=Math.hypot(p[0]-q[0],p[1]-q[1])}};
  fl.onpointermove=e=>{if(!z.has(e.pointerId))return;const p=z.get(e.pointerId),n=ort(e);z.set(e.pointerId,n);if(z.size===1){v.x+=n[0]-p[0];v.y+=n[1]-p[1];setze()}else{const [g,h]=[...z.values()],d=Math.hypot(g[0]-h[0],g[1]-h[1]);if(abstand)zoom(d/abstand,(g[0]+h[0])/2,(g[1]+h[1])/2);abstand=d}};
  fl.onpointerup=fl.onpointercancel=e=>{z.delete(e.pointerId);abstand=0};
}

// ---------- Ausgeben ----------
function frage(titel,html,ja,anders=''){return new Promise(ok=>{const d=document.createElement('dialog');d.className='aw-frage';d.innerHTML='<h2>'+esc(titel)+'</h2>'+html+'<div class="aw-knoepfe">'+(anders?'<button type="button" class="btn btn-quiet" data-anders>'+esc(anders)+'</button>':'')+'<button type="button" class="btn" data-nein>Abbrechen</button><button type="button" class="btn btn-primary" data-ja>'+esc(ja)+'</button></div>';document.body.append(d);let w=false;if(anders)d.querySelector('[data-anders]').onclick=()=>{w='anders';d.close()};d.querySelector('[data-ja]').onclick=()=>{w=true;d.close()};d.querySelector('[data-nein]').onclick=()=>d.close();d.onclose=()=>{d.remove();ok(w)};d.showModal()})}
async function planlisteAblegen(x,datum,ord){
  if(!x.plaene.length)return null;const b=PB.liste(A.planlisteBlatt({plaene:x.plaene,zeilen:listen.planliste||[],nummerVon,titel:A.kurzTitel(a.titel),datum,projekt:projekt.number+' · '+projekt.name})),name='Planliste '+projekt.number+' '+datum+'.pdf',d=await D.erzeugtes({sb,ich,projekt:PROJEKT,ordnerId:ord,blob:new Blob([b],{type:'application/pdf'}),name,meta:{ausgabe:a.id,planliste:true}});
  return {id:neueId(),name,titel:'Planliste',datei_id:d.id,pfad:d.pfad,planliste:true};
}
// Solange etwas hinausgeht oder eingetragen wird, lässt sich auf der Seite nichts anderes anklicken.
let geschieht=0;
async function hinaus(tun){geschieht++;root.inert=true;try{return await tun()}finally{if(!--geschieht)root.inert=false}}
async function ausgeben(){
  if(!await insTeam())return;
  // Bei schlechter Verbindung dauert schon das Sichern: Der Knopf zeigt, dass etwas geschieht.
  const k0=$('[data-ausgeben]'),wieder=()=>{const k=$('[data-ausgeben]');if(k){k.disabled=false;k.textContent='Ausgeben'}};if(k0){k0.disabled=true;k0.textContent='Einen Moment …'}
  const z=a;if(!await neuester(z))return wieder();const x=stand(),datum=a.datum||heute(),namen=A.aufzaehlen(a.empfaenger.map(e=>e.name));
  const ja=await frage('Ausgeben an '+namen+'?','<p>'+esc([x.plaene.length&&wahr(x.plaene.length,'Plan','Pläne')+' mit Planliste',x.unterlagen.length&&wahr(x.unterlagen.length,'Unterlage','Unterlagen')].filter(Boolean).join(' und '))+', Datum '+tag(datum)+'.'+(x.pages.bauherr||x.pages.fachplanung?' In Pages sieht das '+[x.pages.bauherr&&'die Bauherrschaft',x.pages.fachplanung&&'die Fachplanung'].filter(Boolean).join(' und ')+' sofort.':'')+'</p>'+(nichtDabei().length?'<p class="aw-warn">'+esc(A.aufzaehlen(nichtDabei().map(q=>'«'+q.name+'»'),3))+(nichtDabei().length===1?' ist':' sind')+' nicht dabei.</p>':'')+(x.hinweise.length?'<p class="aw-warn">'+wahr(x.hinweise.length,'Hinweis ist','Hinweise sind')+' noch offen.</p>':'')+'<p class="meta">Die Nachricht schicken Sie danach selbst. Was ausgegeben ist, lässt sich nicht mehr ändern.</p>','Ausgeben');if(!ja)return wieder();
  // Während jemand die Frage liest, kann eine Kollegin noch etwas dazulegen.
  if(!await neuester(z))return wieder();
  const kn=$('[data-ausgeben]');if(kn){kn.disabled=true;kn.textContent='Wird ausgegeben …'}
  if(await hinaus(()=>ausgebenJetzt(x,datum))!=='unklar')wieder();
}
async function ausgebenJetzt(x,datum){
  // Scheitert ein Schritt, ist der Entwurf wieder, wie er war.
  const z=a,vorher={nachricht:a.nachricht,datum:a.datum};let pl=null,ord=null,gerufen=false;
  // Ob sie draußen ist, sagt die Datenbank, nicht die Verbindung.
  const draussen=async()=>(await sb.from('office_ausgaben').select('status').eq('id',z.id).maybeSingle()).data?.status==='ausgegeben',fertig=async()=>{await laden();await oeffne(z.id);melde('Ausgegeben. Jetzt die Nachricht schicken.',{bleibt:true})};
  try{
    const t=text(x);a.nachricht={...t,eigen:!!a.nachricht.eigen};a.datum=datum;ord=await ordnerDerAusgabe();pl=await planlisteAblegen(x,datum,ord);
    // Der Ordner trägt ab jetzt den Tag der Ausgabe.
    await D.benennen(sb,ord,ordnerName(z,datum));
    x=stand();const w=x.w,punkte=w.karte?A.belege(w.karte,{...x,text:t.text,kreis:x.leute,zeilen:listen.planliste||[]}):[],versand=x.pages.bauherr||x.pages.fachplanung?'Pages, E-Mail':'E-Mail';
    const p=A.register({...x,lph:s(K.planschluessel().lph),ausgabeNr:0,versandweg:versand,phaseText:PHASE[w.phase]||'',pages:x.pages,termin:w.vorgang&&w.vorgang.status!=='Abgeschlossen'&&w.plan?{plan:w.plan.id,vorgang:w.vorgang.id}:null,punkte},{nummerVon,zeilen:listen.planliste||[]});
    // Festgehalten wird, was gerechnet ist: Nummer, Titel, Index und Vermerk stehen danach in der Ausgabe selbst. Es geht erst mit dem Aufruf
    // hinaus: Reißt die Verbindung vorher ab, ist der Entwurf noch der Entwurf.
    const fest={titel:a.titel,empfaenger:a.empfaenger,nachricht:a.nachricht,optionen:(({fehlte,...o})=>o)(a.optionen),inhalt:{plaene:x.plaene.map(({klein,vorher,liest,ohneVergleich,vergleich,kopf,eigen,...q})=>({...q,vorher:vorher?{index:vorher.index,datum:vorher.datum,datei_id:vorher.datei_id}:null})),unterlagen:[...(pl?[pl]:[]),...a.inhalt.unterlagen],fehlt:x.fehlt}};
    dirty=false;gerufen=true;muss(await N.akt(()=>sb.rpc('office_ausgabe_ausgeben',{p_ausgabe:z.id,p:{...p,fest}}),draussen));
    // Was nach einem Abriss zweimal im Ordner liegt, liegt danach einmal darin.
    void D.reste(sb,PROJEKT,{ausgabe:z.id},[...fest.inhalt.plaene.flatMap(q=>[q,...(q.austausch||[])]),...fest.inhalt.unterlagen]).catch(()=>{});await fertig();
  }catch(e){
    console.error('Ausgeben',e);if(await draussen().catch(()=>false))return fertig().catch(()=>fehler('Ausgegeben. Bitte die Seite neu laden.'));
    if(gerufen&&N.riss({error:e})){melde('Keine Verbindung. Ob die Ausgabe schon eingetragen ist, zeigt die Seite, sobald sie wieder lädt. Bitte erst neu laden, dann weiter.',{schlecht:true,bleibt:true});return 'unklar'}
    if(pl)await D.entfernen(sb,pl).catch(()=>{});if(ord)await D.benennen(sb,ord,ordnerName(z)).catch(()=>{});Object.assign(z,vorher);dirty=true;await speichern();await laden().catch(()=>{});zeige();melde('Nicht ausgegeben: '+(e?.message||e),{schlecht:true,bleibt:true})}
}
// Wird die vorgelegte Ausgabe geändert oder verworfen, steht sie nicht länger unter «Braucht Sie».
async function frageZu(id){const r=await sb.from('office_projekt_fragen').update({status:'erledigt',antwort_quelle:'system'}).eq('project_id',PROJEKT).eq('schluessel','ausgabe:'+id).eq('status','offen').select('id');if(r.error)console.warn('Frage',r.error)}
async function vorlegen(){
  a.status='vorgelegt';dirty=true;if(!await speichern())return;const x=stand();
  const r=await sb.from('office_projekt_fragen').upsert({project_id:PROJEKT,schluessel:'ausgabe:'+a.id,art:'frage',titel:'Ausgabe «'+A.kurzTitel(a.titel).slice(0,120)+'» ist vorbereitet',text:[inhaltText(zuSpeichern().inhalt),'an '+A.aufzaehlen(a.empfaenger.map(e=>e.name))].filter(Boolean).join(' ')+'. '+(ichName?'Vorbereitet von '+ichName+'.':''),warum:x.hinweise.length?wahr(x.hinweise.length,'Hinweis ist','Hinweise sind')+' noch offen.':'Ausgeben kann '+werDarf()+'.',gewicht:97,status:'offen',antwort_quelle:null,bezug:{ausgabe:a.id,antworten:[['ausgabe','Ansehen und ausgeben']]}},{onConflict:'project_id,schluessel'}).select('id');
  if(r.error)console.warn('Frage',r.error);zeige();melde('Liegt '+beiWem()+' vor, unter «Braucht Sie».');
}

// ---------- Nach der Ausgabe ----------
function beleg(){
  const pl=a.inhalt.plaene||[],un=a.inhalt.unterlagen||[],n=a.nachweis||{},an=(a.empfaenger||[]).map(e=>e.name),nach=ausgaben.filter(x=>x.nachtrag_zu===a.id&&x.status==='ausgegeben');
  const reg=[n.liste_nr&&'Ausgaben Nr '+n.liste_nr,(n.planliste_geaendert||n.planliste_neu)&&'Planliste: '+[n.planliste_geaendert&&wahr(n.planliste_geaendert,'Zeile','Zeilen')+' fortgeschrieben',n.planliste_neu&&n.planliste_neu+' neu'].filter(Boolean).join(', '),n.pages==='gezeigt'&&'Pages: neuer Planstand',n.termin==='abgeschlossen'&&'Terminplan: Vorgang abgeschlossen',n.punkte&&'Planner: '+wahr(n.punkte,'Prüfpunkt','Prüfpunkte')+' belegt'].filter(Boolean);
  root.innerHTML='<div class="pb-wrap aw-wrap"><button type="button" class="pb-back aw-zurueck" data-uebersicht>‹ Austausch</button><header class="aw-kopf"><div><p class="kicker">'+(a.nachtrag_zu?'Nachlieferung':'Ausgabe')+' · '+esc(projekt.name)+'</p><h1>'+esc(a.titel)+'</h1><p class="aw-unter">Ausgegeben am '+tag(a.datum)+' an '+esc(A.aufzaehlen(an))+'</p></div><div class="aw-knoepfe">'+knopf('Nachliefern','data-nachliefern')+'</div></header><p class="aw-melde" data-melde role="status" aria-live="polite"></p>'+teamHinweis()+'<div class="aw-spalten"><div class="aw-links"><section class="aw-karte"><h2>'+(pl.length?wahr(pl.length,'Plan','Pläne'):'Unterlagen')+'</h2>'+(pl.length?'<ul class="aw-plaene fest">'+pl.map(p=>{const b=adr.get(s(p.vorschau_pfad).slice(0,-4)+'_k.jpg')||'';return '<li class="aw-plan"><button type="button" class="aw-bild" data-fest="'+p.id+'" aria-label="'+esc(p.titel)+' ansehen">'+(b?'<img src="'+esc(b)+'" alt="" loading="lazy">':'')+'</button><div class="aw-plantext"><b>'+esc(p.titel)+'</b><span>'+esc([p.nummer,p.massstab,p.aenderung].filter(Boolean).join(' · '))+'</span></div><div class="aw-ix"><b>'+esc(p.index||'–')+'</b></div></li>'}).join('')+'</ul>':'')+(un.length?'<ul class="aw-unterlagen">'+un.map(u=>'<li><span>'+esc(u.titel||u.name)+'</span></li>').join('')+'</ul>':'')+'</section></div>'+
    '<div class="aw-rechts"><section class="aw-karte aw-schluss"><h2>Verschicken</h2><div class="aw-knoepfe">'+knopf('E-Mail öffnen','data-mail','btn btn-primary')+knopf('Text kopieren','data-kopieren')+knopf('Paket laden (ZIP)','data-paket')+'</div><p class="aw-mail"><b>'+esc(a.nachricht?.betreff)+'</b></p><p class="aw-mail">'+esc(a.nachricht?.text)+'</p></section><section class="aw-karte"><h2>Eingetragen</h2><ul class="aw-reg">'+reg.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>'+(nach.length?'<h2>Nachgeliefert</h2><ul class="aw-reg">'+nach.map(x=>'<li><button type="button" class="aw-link" data-oeffnen="'+x.id+'">'+tag(x.datum)+' · '+esc(x.titel)+'</button></li>').join('')+'</ul>':'')+'</section></div></div></div>';
}
async function post({betreff='',text='',an=''}={}){
  const lang=encodeURIComponent(s(text)).length>1700;
  if(lang){try{await navigator.clipboard.writeText(s(text));melde('Der Text ist kopiert: in der E-Mail einfügen.',{bleibt:true})}catch{melde('Bitte den Text kopieren und in die E-Mail einfügen.',{bleibt:true})}}
  location.href='mailto:'+encodeURIComponent(an).replace('%40','@')+'?subject='+encodeURIComponent(s(betreff))+(lang?'':'&body='+encodeURIComponent(s(text)));
}
async function paketLaden(k){
  if(!await insTeam())return;
  k.disabled=true;const alt=k.textContent;try{
    const l=[...a.inhalt.unterlagen.map(u=>({...u,ordner:u.planliste?'':'Unterlagen'})),...a.inhalt.plaene.map(p=>({...p,ordner:''})),...a.inhalt.plaene.flatMap(p=>(p.austausch||[]).map(d=>({...d,ordner:'Austausch'})))],d=[];
    for(const [i,f] of l.entries()){k.textContent=(i+1)+' von '+l.length+' …';const x=await D.laden(sb,f.datei_id);d.push({name:f.name,blob:x.blob,ordner:f.ordner})}
    D.herunter(await D.paket(d),D.sicher(projekt.number+' '+a.datum+' '+A.kurzTitel(a.titel))+'.zip');
  }catch(e){melde(e.message,{schlecht:true})}finally{k.disabled=false;k.textContent=alt}
}

// ---------- Bedienung ----------
root.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  try{
    if('uebersicht' in d){await verlasse();await laden();uebersicht()}
    else if('alle' in d){alleGeplant=!alleGeplant;uebersicht()}
    else if(d.vor){b.disabled=true;await vorbereiten(d.vor)}
    else if(d.oeffnen)await oeffne(d.oeffnen);
    else if('neu' in d){b.disabled=true;await anlegen({titel:'Unterlagen',empfaenger:[]});$('[data-titel]')?.select()}
    else if('nachliefern' in d){b.disabled=true;await anlegen({nachtrag_zu:a.id,titel:('Nachlieferung zu '+a.titel).slice(0,200),empfaenger:a.empfaenger})}
    else if('insteam' in d){if(await insTeam())await(a?oeffne(a.id):ein.offen()?ein.neuOeffnen():be.offen()?be.neuOeffnen():null)}
    else if('verwerfen' in d)await verwerfen();
    else if(d.setze){const p=plan(d.plan),[k,...v]=d.setze.split(':');if(p){p.eigen={...p.eigen,[k]:v.join(':')};geaendert()}}
    else if(d.gesehen){const h=stand().hinweise[+d.gesehen];if(h){a.optionen.gesehen=[...(a.optionen.gesehen||[]),h.art+':'+h.plaene.join(',')].slice(-60);geaendert()}}
    else if(d.blick)await zeigeBlick(stand().plaene.find(p=>p.id===d.blick));
    else if(d.fest)await zeigeBlick(a.inhalt.plaene.find(x=>x.id===d.fest));
    else if(d.heraus){const p=plan(d.heraus);if(p){a.inhalt.plaene=a.inhalt.plaene.filter(x=>x!==p);geaendert();for(const q of [p,...(p.austausch||[])])void D.entfernen(sb,q).catch(()=>{})}}
    else if(d.nochmal){const f=behalten.get(d.nochmal);if(f){ordnerLauf.delete(a.id);await nimm([f])}}
    else if(d.ohne){const x=nichtDabei().find(q=>q.id===d.ohne);if(x){wiederDa(a,new Set([x.name]));geaendert()}}
    else if(d.herausU){const u=a.inhalt.unterlagen.find(x=>x.id===d.herausU);if(u){a.inhalt.unterlagen=a.inhalt.unterlagen.filter(x=>x!==u);geaendert();if(!u.fremd)void D.entfernen(sb,u).catch(()=>{})}}
    else if(d.folgt){const w=new Set(a.inhalt.weg||[]);w.has(d.folgt)?w.delete(d.folgt):w.add(d.folgt);a.inhalt.weg=[...w];geaendert()}
    else if(d.folgtAlle!==undefined){a.inhalt.weg=d.folgtAlle==='1'?[]:stand().offen.map(z=>z.id);geaendert()}
    else if(d.wer){const x=stand().leute.find(l=>l.name===d.wer);a.empfaenger=a.empfaenger.some(l=>l.name===d.wer)?a.empfaenger.filter(l=>l.name!==d.wer):[...a.empfaenger,x||{name:d.wer,rolle:'fachplaner'}];geaendert()}
    else if('neutext' in d){a.nachricht={};document.activeElement?.blur();geaendert()}
    else if(d.desktop){const f=vorschlaege.find(x=>x.id===d.desktop);if(f){a.inhalt.unterlagen.push({id:neueId(),name:f.name,datei_id:f.id,fremd:true});vorschlaege=vorschlaege.filter(x=>x!==f);geaendert()}}
    else if(d.liste){b.disabled=true;if(await listeDazu(d.liste)===false)b.disabled=false}
    else if('ausgeben' in d)await ausgeben();
    else if('vorlegen' in d)await vorlegen();
    else if('mail' in d)await post(a.nachricht||{});
    else if('kopieren' in d){await navigator.clipboard.writeText(s(a.nachricht?.betreff)+'\n\n'+s(a.nachricht?.text));melde('Kopiert.')}
    else if('paket' in d)await paketLaden(b);
  }catch(err){console.error(err);b.disabled=false;melde(err?.message||'Das hat nicht geklappt.',{schlecht:true})}
});
async function verwerfen(){
  if(!await insTeam())return;
  const n=a.inhalt.plaene.reduce((k,p)=>k+1+(p.austausch||[]).length,0)+a.inhalt.unterlagen.filter(u=>!u.fremd).length;
  if(!await frage('Diesen Entwurf verwerfen?','<p>'+(n?wahr(n,'Datei wird','Dateien werden')+' aus dem Desktop genommen. ':'')+'Die Ausgabe bleibt im Terminplan stehen und lässt sich neu vorbereiten.</p>','Verwerfen'))return;
  const z=a;clearTimeout(uhr);dirty=false;muss(await sb.from('office_ausgaben').delete().eq('id',z.id).select('id'));z.weg=true;if(z.status==='vorgelegt')await frageZu(z.id);await raeumeWeg(z);await laden();uebersicht();melde('Entwurf verworfen.');
}
// Was zu einem verworfenen Entwurf im Desktop liegt: seine Dateien, dann sein Ordner
async function raeumeWeg(z){
  for(const q of [...z.inhalt.plaene.filter(p=>!p.liest).flatMap(p=>[p,...(p.austausch||[])]),...z.inhalt.unterlagen.filter(u=>!u.fremd)])await D.entfernen(sb,q).catch(()=>{});
  if(z.optionen.ordner&&!liestNoch(z))await sb.from('minds_work_folders').delete().eq('id',z.optionen.ordner);
}
async function listeDazu(art){
  if(!await insTeam())return false;
  const z=a;await laeufe.tun(z,()=>a===z,async()=>{
  const zl=muss(await N.alle(()=>sb.from('office_projektdokument_zeilen').select('id,nr,daten').eq('dokument_id',docs[art].id).order('nr').order('id')))||[],n=projekt.number+' · '+projekt.name,b=X.xlsx({...X.listenBlatt(K,art,zl,{projekt:n,ausgaben:listen.ausgaben||[]}),kopfzeile:'Titus Bernhard Architekten',stand:tag(heute())}),name=K.DOKUMENTE[art].kurz+' '+projekt.number+' '+heute()+'.xlsx';
  const d=await D.ablegen({sb,ich,projekt:PROJEKT,ordnerId:await ordnerDerAusgabe(z),blob:new Blob([b],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),name,meta:{ausgabe:z.id}});z.inhalt.unterlagen.push({id:neueId(),name,titel:K.DOKUMENTE[art].titel,datei_id:d.id,pfad:d.pfad,liste:art,stand:heute()});angekommen(z);
  });
}
root.addEventListener('input',e=>{const t=e.target,d=t.dataset;if(!a)return;
  if('titel' in d){a.titel=t.value;geaendert({neu:false})}
  else if(d.aenderung){const p=plan(d.aenderung);if(p){p.eigen={...p.eigen,aenderung:t.value};hoch(t);geaendert({neu:false});clearTimeout(male.uhr);male.uhr=setTimeout(()=>male(),500)}}
  else if('text' in d||'betreff' in d){a.nachricht={eigen:true,betreff:$('[data-betreff]').value,text:$('[data-text]').value};if('text' in d)hoch(t);geaendert({neu:false})}
});
root.addEventListener('change',e=>{const t=e.target,d=t.dataset;if(!a&&!('dateien' in d))return;
  if('dateien' in d){void nimm(t.files).catch(x=>melde(x?.message||String(x),{schlecht:true}));t.value=''}
  else if('titel' in d){a.titel=t.value.trim()||'Ausgabe';geaendert()}
  else if(d.index){const p=plan(d.index);if(p&&t.value.trim()){p.eigen={...p.eigen,index:t.value.trim()};geaendert()}}
  else if('datum' in d){a.datum=t.value||null;geaendert()}
  else if(d.pg){a.optionen[d.pg]=t.checked;geaendert()}
});
root.addEventListener('submit',e=>{const f=e.target.closest('[data-person]');if(!f)return;e.preventDefault();const n=f.name.value.trim();if(!n)return;if(!a.empfaenger.some(x=>x.name===n)){const d=f.rolle.value==='fachplaner'?window.TBA_EINGANG.disziplinAus([[n,1]]):'';a.empfaenger=[...a.empfaenger,{name:n,rolle:f.rolle.value,...(d&&d!=='AG'?{disziplin:d}:{})}]}geaendert()});
// Was hier abgelegt wird: in einer Ausgabe gehört es zum Paket, sonst ist es angekommen. Auch ganze Ordner.
async function ausAblage(dt){
  const ein=[...(dt.items||[])].map(i=>i.webkitGetAsEntry?.()).filter(Boolean),flach=[...dt.files];if(!ein.some(x=>x.isDirectory))return flach;const l=[];
  const geh=async(x,weg)=>{if(l.length>400)return;if(x.isFile){const f=await new Promise((ok,nein)=>x.file(ok,nein)).catch(()=>null);if(f&&!/^(\.|Thumbs\.db$|desktop\.ini$)/i.test(f.name))l.push(f);return}const r=x.createReader();for(;;){const n=await new Promise((ok,nein)=>r.readEntries(ok,nein)).catch(()=>[]);if(!n.length)break;for(const y of n)await geh(y,weg+x.name+'/')}};
  for(const x of ein)await geh(x,'');return l;
}
const darf=()=>!!projekt&&(be.offen()?be.entwurfOffen():a?a.status!=='ausgegeben':ein.entwurfOffen()||!ein.offen());
let ziehtAn=0;const zieht=an=>$('[data-wurf],[data-e-wurf],[data-b-wurf]')?.classList.toggle('zieht',an);
addEventListener('dragover',e=>{if(!darf()||![...(e.dataTransfer?.types||[])].includes('Files'))return;e.preventDefault();clearTimeout(ziehtAn);zieht(true);ziehtAn=setTimeout(()=>zieht(false),200)});
addEventListener('drop',e=>{if(!darf()||![...(e.dataTransfer?.types||[])].includes('Files'))return;e.preventDefault();zieht(false);const raus=!!a,rede=be.offen();void ausAblage(e.dataTransfer).then(l=>rede?be.nimm(l):raus?nimm(l):ein.nimm(l)).catch(x=>melde(x?.message||String(x),{schlecht:true}))});
// arbeitet(): Es werden noch Dateien gelesen, oder etwas geht gerade hinaus; zuEnde(): bis das vorbei ist (app/work.js, wenn der Reiter schließt).
const teile=()=>[laeufe,ein,be],arbeitet=()=>geschieht>0||teile().some(t=>t.arbeitet());
window.TBA_OFFICE_TOOL={pending:()=>dirty||ein.pending()||be.pending(),flush:async()=>{const l=await Promise.all([speichern(),ein.speichern(),be.speichern()]);return l.every(Boolean)},ziel:async z=>{try{await verlasse();await laden();await zumZiel(z||{})}catch(x){console.error('Ziel',x);uebersicht()}},arbeitet,zuEnde:async()=>{while(arbeitet()){await Promise.all(teile().map(t=>t.zuEnde()));if(geschieht)await N.pause(300)}}};
// Wer die Seite schließt, während noch gelesen wird, würde Dateien verlieren: Dann fragt der Browser nach.
addEventListener('beforeunload',e=>{if(arbeitet()||be.diktatOffen()){e.preventDefault();e.returnValue=''}});
// Der Rahmen für Eingang und Gespräch: Verbindung, Projekt und Bausteine der Seite. Was sich ändert, wird bei jedem Zugriff gelesen.
const rahmenFuer={sb,root,PROJEKT,PAGES,s,esc,$,tag,wahr,muss,heute,neueId,knopf,melde,teil,frage,einpassen,skizziere,inTagen,wt,laden,uebersicht,nurUebersicht,hinaus,insTeam,teamHinweis,nacheinander,kennungen,kreis,post,karteZu,vorgangVon:x=>{const z=x.zeile_id&&zeile('ausgaben',x.zeile_id);return z?s(vorgangZu(z.daten)?.vorgang.id):''},schliesseAusgabe:()=>{a=null;ein.vergiss();be.vergiss()},
  // Eine Liste des Projekts: in Work ihr eigener Reiter, sonst ihre Seite
  oeffneListe:art=>{if(IM_REITER)window.parent.postMessage({tbaOfficeTool:'oeffnen',kind:'listen',liste:art},location.origin);else location.href='./projektdokumente.html?projekt='+PROJEKT+'&liste='+art},
  beiWem,werDarf,kommen:()=>ein.kommen(),zeichnetAuf:x=>ein.zeichnetAuf(x),gespraechAus:(id,datei)=>be.zuEingang(id,datei),auswerten:(x,datei)=>be.ausEingang(x,datei),
  get ich(){return ich},get ichName(){return ichName},get meineMail(){return meineMail},get leitet(){return leitet},get imTeam(){return imTeam},get projekt(){return projekt},get angaben(){return angaben},get docs(){return docs},get listen(){return listen},get plaene(){return plaene},get ausgaben(){return ausgaben},get pages(){return pages}};
const ein=window.TBA_EINGANG_SEITE(rahmenFuer),be=window.TBA_BESPRECHUNG_SEITE(rahmenFuer);
void start();
})();
