/* Eingang · was eine Person entscheiden muss (Office).
   Portiert aus Window (apps/isabella/bandeja.js) am 15.11.2026. Seit 27.11.2026 (Gari: «una sola bandeja para lo que
   necesita a una persona y una sola vista del día») hat der Eingang keinen eigenen Bildschirm mehr: Heute zeigt ihn oben
   als «Braucht Sie», das Panorama denselben Inhalt je Projekt unter «Für dich». Diese Datei hält nur die Daten und die Zahl.

   Was eine Person braucht: die Vorschläge im Projektwissen, die sie entscheiden darf, also in den Projekten, deren
   Projektleitung sie ist, oder in allen als Admin. Vorgeschlagene Entscheidungen bestätigt oder verwirft sie über die
   Funktion des Wissens (dieselbe Karte wie im Panorama, mit Protokoll); Fristen, Aufgaben und Widersprüche aus der
   nächtlichen Pflege über die Karte der Akte. Die Datenbank prüft die Rechte noch einmal.
   Anfragen (29.11.2026): was Kolleginnen und Kollegen von dieser Person wollen (office_anfragen, offen, an sie), mit
   Absender und Projekt; beantwortet wird direkt auf der Karte. Sie zählen mit.
   Für die Entscheidungsliste (07.12.2026, Gari: «y en «Braucht Sie» de la Projektleitung»): was die KI aus dem
   Projektwissen in der Entscheidungsliste vorschlägt (Herkunft «Projektwissen», offen), in den Projekten, die diese
   Person leitet (oder allen als Admin). Angesehen und übernommen wird in der Liste; verworfen auch hier.
   Fragen des Projekts (22.12.2026): je Projekt, das diese Person leitet, die eine, die am meisten wiegt (office_projekt_fragen,
   aus dem nächtlichen Projekt-Check); beantwortet wird im Panorama des Projekts, wo auch der Rest steht. */
(()=>{
'use strict';
const $$=s=>[...document.querySelectorAll(s)];
const SELECT='id,project_id,memory_type,title,body,status,occurred_at,metadata,created_at,updated_at';
let eintraege=null,anfragen=[],fehler='',laden=null,count=null,countAt=0;
const ANFRAGE='id,von,project_id,titel,text,bis,status,gelesen_am,created_at';

async function ich(){
  const sb=window.MINDS_SUPABASE;if(!sb)return null;
  try{const {data}=await sb.auth.getSession();return data?.session?.user?.id||null}catch{return null}
}
// Dieselbe Reihenfolge wie «Für dich»: Widersprüche, dann Fristen und Entscheidungen, dann vorgeschlagene Aufgaben.
// Die Vorschläge für die Entscheidungsliste stehen bei den Entscheidungen.
function offen(rows,listen=[]){
  const list=Array.isArray(rows)?rows:[];
  return [...list.filter(r=>r.memory_type==='open_question'&&r.metadata?.kind==='widerspruch'),
    ...list.filter(r=>r.memory_type==='decision'||r.memory_type==='deadline'),
    ...listen,
    // Die Vorschläge der nächtlichen Pflege tragen bis zum 24.12.2026 keine Art: ohne die zweite Bedingung sah sie niemand.
    ...list.filter(r=>r.memory_type==='commitment'&&(r.metadata?.kind==='aufgabe'||!!r.metadata?.proposal_origin))];
}
// Zu jedem Vorschlag gehört seine Quelle: fehlt der Dateiname im Eintrag, kommt er aus der Ablage.
async function mitQuelle(sb,rows){
  const ohne=rows.filter(r=>r.metadata?.source_file_id&&!r.metadata?.quelle),ids=[...new Set(ohne.map(r=>r.metadata.source_file_id))];if(!ids.length)return rows;
  const {data}=await sb.from('minds_work_files').select('id,name').in('id',ids);
  const namen=new Map((data||[]).map(f=>[f.id,f.name]));
  return rows.map(r=>ohne.includes(r)&&namen.has(r.metadata.source_file_id)?{...r,metadata:{...r.metadata,quelle:namen.get(r.metadata.source_file_id)}}:r);
}
// Offene Vorschläge aus dem Projektwissen für die Entscheidungslisten (die Datenbank zeigt nur die eigenen Projekte).
const LISTENVORSCHLAG='id,daten,fundstelle,begruendung,created_at,office_projektdokumente!inner(project_id,art)';
async function holenListenvorschlaege(sb){
  const {data,error}=await sb.from('office_projektdokument_vorschlaege').select(LISTENVORSCHLAG).eq('status','offen').eq('art','neu')
    .eq('daten->>herkunft','Projektwissen').eq('office_projektdokumente.art','entscheidungsliste').order('created_at',{ascending:true}).limit(50);
  if(error||!data?.length)return [];
  return data.map(v=>({id:v.id,art:'listenvorschlag',project_id:v.office_projektdokumente?.project_id||null,
    title:String(v.daten?.thema||v.daten?.frage||'Entscheidung'),daten:v.daten||{},fundstelle:v.fundstelle||'',begruendung:v.begruendung||'',
    created_at:v.created_at})).filter(v=>v.project_id);
}
// Je geleitetem Projekt die Frage mit dem größten Gewicht. Fehlt die Tabelle noch, bleibt es leer.
async function holenProjektfragen(sb,uid,projekte){
  const ids=[...projekte.values()].filter(p=>p.projektleiter_id===uid&&p.status!=='archiviert').map(p=>p.id);if(!ids.length)return [];
  const {data,error}=await sb.from('office_projekt_fragen').select('id,project_id,titel,text,warum,gewicht,faellig,created_at').in('project_id',ids).eq('status','offen').gte('gewicht',75).order('gewicht',{ascending:false}).limit(60);
  if(error||!data?.length)return [];
  const je=new Set();return data.filter(f=>!je.has(f.project_id)&&je.add(f.project_id)).slice(0,4).map(f=>({...f,art:'projektfrage',title:f.titel}));
}
// Offene Anfragen an diese Person, die älteste zuerst; mit Namen und Projekt. Fehlt die Tabelle noch, bleibt es leer.
async function holenAnfragen(sb,uid){
  const {data,error}=await sb.from('office_anfragen').select(ANFRAGE).eq('an',uid).eq('status','offen').order('created_at',{ascending:true}).limit(50);
  if(error||!data?.length)return [];
  const ids=[...new Set(data.map(a=>a.von))],pids=[...new Set(data.map(a=>a.project_id).filter(Boolean))];
  const [m,p]=await Promise.all([sb.from('office_members').select('user_id,display_name').in('user_id',ids),
    pids.length?sb.from('office_projects').select('id,number,name').in('id',pids):Promise.resolve({data:[]})]);
  const namen=new Map((m.data||[]).map(x=>[x.user_id,x.display_name])),projekte=new Map((p.data||[]).map(x=>[x.id,x]));
  return data.map(a=>({...a,von_name:namen.get(a.von)||'Jemand im Büro',projekt:projekte.get(a.project_id)||null}));
}
async function holen(){
  const sb=window.MINDS_SUPABASE,uid=await ich();
  if(!sb||!uid)return [];
  try{anfragen=await holenAnfragen(sb,uid)}catch{anfragen=[]}
  const [mem,proj,mitglied,listen]=await Promise.all([
    sb.from('minds_work_memory').select(SELECT).eq('status','proposed')
      .in('memory_type',['deadline','decision','commitment','open_question']).order('created_at',{ascending:false}).limit(200),
    sb.from('office_projects').select('id,number,name,projektleiter_id,status'),
    sb.from('office_members').select('role').eq('user_id',uid).maybeSingle(),
    holenListenvorschlaege(sb).catch(()=>[])
  ]);
  if(mem.error)throw mem.error;
  const admin=mitglied.data?.role==='admin',projekte=new Map((proj.data||[]).map(p=>[p.id,p]));
  const fragen=await holenProjektfragen(sb,uid,projekte).catch(()=>[]);
  const meine=offen(mem.data,listen).filter(r=>{const p=projekte.get(r.project_id);return !!p&&(admin||p.projektleiter_id===uid)});
  return [...fragen,...await mitQuelle(sb,meine).catch(()=>meine)]
    .map(r=>({...r,projekt:projekte.get(r.project_id)}));
}
function publish(n){
  count=n;countAt=Date.now();
  $$('[data-bandeja-badge]').forEach(b=>{b.textContent=n>99?'99+':String(n);b.classList.toggle('hidden',!(n>0))});
  try{window.dispatchEvent(new CustomEvent('minds:bandeja-count',{detail:{count:n}}))}catch{}
}
function load(force=false){
  if(laden)return laden;
  if(!force&&eintraege!==null&&Date.now()-countAt<60000)return Promise.resolve(eintraege);
  laden=(async()=>{
    try{eintraege=await holen();fehler='';publish(eintraege.length+anfragen.length)}
    catch{eintraege=eintraege||[];fehler='Was auf Sie wartet, konnte gerade nicht gelesen werden.'}
    return eintraege;
  })().finally(()=>{laden=null});
  return laden;
}
// Eine Anfrage beantworten, erledigen oder ablehnen; die Datenbank prüft, dass sie an diese Person geht und offen ist.
async function anfrageAntworten(id,status,antwort){
  const sb=window.MINDS_SUPABASE;if(!sb)return {ok:false,message:'Gerade keine Verbindung.'};
  const text=String(antwort||'').trim().slice(0,4000);
  if(status==='beantwortet'&&text.length<2)return {ok:false,message:'Bitte eine Antwort schreiben.'};
  const {data,error}=await sb.from('office_anfragen').update({status,antwort:text||null}).eq('id',id).select('id,von');
  if(error||!data?.length)return {ok:false,message:'Das konnte nicht gespeichert werden.'};
  const a=anfragen.find(x=>x.id===id);
  return {ok:true,message:(status==='abgelehnt'?'Abgelehnt':status==='erledigt'?'Als erledigt gemeldet':'Antwort gesendet')+(a?' an '+a.von_name.split(/\s+/)[0]:'')+'.'};
}
// Einen Vorschlag für die Entscheidungsliste verwerfen (wer und wann setzt die Datenbank). Übernommen wird in der Liste.
async function listenvorschlagVerwerfen(id){
  const sb=window.MINDS_SUPABASE;if(!sb)return {ok:false,message:'Gerade keine Verbindung.'};
  const {data,error}=await sb.from('office_projektdokument_vorschlaege').update({status:'verworfen'}).eq('id',id).eq('status','offen').select('id');
  if(error||!data?.length)return {ok:false,message:'Das konnte nicht gespeichert werden.'};
  return {ok:true,message:'Vorschlag verworfen.'};
}
// Eine Frage des Projekts um eine Woche aufschieben; beantwortet wird sie im Panorama.
async function projektfrageSpaeter(id){
  const sb=window.MINDS_SUPABASE;if(!sb)return {ok:false,message:'Gerade keine Verbindung.'};
  const x=new Date();x.setDate(x.getDate()+7);const bis=[x.getFullYear(),String(x.getMonth()+1).padStart(2,'0'),String(x.getDate()).padStart(2,'0')].join('-');
  const {data,error}=await sb.from('office_projekt_fragen').update({status:'spaeter',spaeter_bis:bis}).eq('id',id).eq('status','offen').select('id');
  if(error||!data?.length)return {ok:false,message:'Das konnte nicht gespeichert werden.'};
  return {ok:true,message:'Kommt am '+bis.split('-').reverse().join('.')+' wieder.'};
}
window.MINDS_BANDEJA={
  load,
  items:()=>eintraege||[],
  anfragen:()=>anfragen,
  anfrageAntworten,
  listenvorschlagVerwerfen,
  projektfrageSpaeter,
  error:()=>fehler,
  refreshCount:(force=false)=>load(force).then(()=>count),
  lastCount:()=>count,
  // Der Eingang lebt in Heute: wer ihn öffnet (alte Links, Mitteilungen), landet dort bei «Braucht Sie».
  show:()=>window.ISABELLA_APP?.show?.('feed',{inbox:true}),
  refresh:()=>load(true),
  // Eine Entscheidung hier oder im Panorama ändert die Liste und die Zahl überall.
  changed:()=>{eintraege=null;countAt=0;void load(true).then(()=>{try{window.dispatchEvent(new CustomEvent('minds:bandeja-changed'))}catch{}})}
};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void load()});
setTimeout(()=>{void load(true)},1500);
})();
