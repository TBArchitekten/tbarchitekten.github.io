/* TBA Office · Angaben zum Projekt und Projektbeginn (22.12.2026, Claude; Edgar Martínez: das Projekt beginnt vollständig,
   die Fragen lassen sich später beantworten und ändern und sind im Projekt zu finden).
   Ohne ?projekt: ein neues Projekt. Alle Fragen auf einer Seite, rechts, was daraus entsteht; nichts wird geschrieben vor
   «Projekt einrichten» (projektbeginn-einrichten.js). Mit ?projekt=<id>: dieselben Fragen des Projekts, jede Antwort
   speichert für sich; fehlt etwas, das zum Projekt gehört, ergänzt es ein Klick. Daten: office_projekt_angaben. */
(()=>{
'use strict';
const A=window.TBA_PROJEKTANGABEN,E=window.TBA_PROJEKTBEGINN,core=window.TBA_OFFICE_CORE,K=window.TBA_PROJEKTDOKUMENTE,V=window.TBA_PD_VORLAGEN||{};
const P=window.TBA_PLANNER_BIBLIOTHEK,B=window.TBAPlannerBibliothek,sb=window.MINDS_SUPABASE;
const M={core,A,K,B,V,P,VOR:window.MINDS_DATEI_VORBEREITUNG};
const root=document.getElementById('pa'),inApp=!!window.WINDOW_NATIVE?.available;
const params=new URLSearchParams(location.search),UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PROJEKT=UUID.test(params.get('projekt')||'')?params.get('projekt'):null;
const IM_REITER=window.self!==window.top&&window.name!=='tba-werkzeug';
const s=v=>v===null||v===undefined?'':String(v);
const esc=t=>s(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tag=i=>/^\d{4}-\d{2}-\d{2}/.test(s(i))?i.slice(8,10)+'.'+i.slice(5,7)+'.'+i.slice(0,4):'';
const heute=()=>core.todayKey();
const zahl=(n,ein,mehr)=>n+' '+(n===1?ein:mehr);
const $=q=>root.querySelector(q),$$=q=>[...root.querySelectorAll(q)];
const zurueck=PROJEKT?'./app/#section=work&project='+PROJEKT:'./app/#section=projects';

let ich='',rolle='member',personen=[],projekt={nummer:'',name:'',leitung:'',team:new Set()},angaben={},dateien=[],vorlagen=[],bibs=new Map(),lage=null,bestand=null,laeuft=false;
const ENTWURF='tba-projektbeginn-entwurf';
const merken=()=>{if(PROJEKT)return;try{sessionStorage.setItem(ENTWURF,JSON.stringify({projekt:{...projekt,team:[...projekt.team]},angaben}))}catch{}};
const vergessen=()=>{try{sessionStorage.removeItem(ENTWURF)}catch{}};

function kopf(titel,einleitung){
  return (IM_REITER?'':'<a class="pb-back" href="'+zurueck+'">‹ '+(PROJEKT?'Zum Projekt':'Projekte')+'</a>')+
    '<div class="pb-head"><div class="pb-head-text"><p class="kicker">'+(PROJEKT?esc(projekt.nummer+' · '+projekt.name):'Projekt')+'</p><h1>'+esc(titel)+'</h1><p class="pb-intro">'+esc(einleitung)+'</p></div></div>';
}
function fehler(text){root.innerHTML='<div class="pb-wrap"><a class="pb-back" href="'+zurueck+'">‹ '+(PROJEKT?'Zum Projekt':'Projekte')+'</a><div class="pb-banner warn">'+esc(text)+'</div></div>'}

async function start(){
  if(!sb){fehler('Office-Verbindung nicht verfügbar.');return}
  const {data,error}=await sb.auth.getSession(),session=data?.session;
  if(error||!session){if(inApp){void window.WINDOW_NATIVE.call('session.signIn');fehler('Bitte in der App anmelden.');return}
    if(IM_REITER){fehler('Bitte in TBA Office neu anmelden.');return}location.href='./';return}
  ich=session.user.id;
  try{
    const [mi,tv,pr]=await Promise.all([
      sb.from('office_members').select('user_id,display_name,role,funktion,is_active,must_change_password').eq('is_active',true).order('display_name').limit(250),
      sb.from('office_terminplan_templates').select('id,phase,version,state,title').eq('is_active',true).limit(50),
      PROJEKT?sb.from('office_projects').select('id,number,name,status,projektleiter_id').eq('id',PROJEKT).maybeSingle():Promise.resolve({data:null})
    ]);
    if(!PROJEKT)void ladeBuero();
    if(mi.error)throw mi.error;
    const selbst=(mi.data||[]).find(m=>m.user_id===ich);
    if(!selbst){fehler('Kein Zugriff auf TBA Office.');return}
    if(selbst.must_change_password){if(inApp||IM_REITER){fehler('Bitte zuerst im Browser das Startpasswort ändern.');return}location.href='./';return}
    rolle=selbst.role;personen=(mi.data||[]).filter(m=>!m.must_change_password);vorlagen=tv.data||[];
    if(PROJEKT){
      if(!pr.data){fehler('Dieses Projekt gibt es nicht, oder es fehlt der Zugriff.');return}
      // Wer nicht im Team ist, liest die Antworten nicht: Leere Felder sähen aus, als fehlten sie.
      if(rolle!=='admin'&&pr.data.projektleiter_id!==ich){const te=await sb.from('office_project_members').select('user_id').eq('project_id',PROJEKT).eq('user_id',ich).limit(1);if(!te.error&&!te.data?.length){fehler('Die Angaben zum Projekt sieht das Projektteam. Die Projektleitung nimmt Sie ins Team auf.');return}}
      projekt={id:PROJEKT,nummer:pr.data.number,name:pr.data.name,leitung:pr.data.projektleiter_id||'',team:new Set(),status:pr.data.status};
      await Promise.all([ladeAngaben(),ladeBestand()]);
    }else{
      projekt.team=new Set([ich]);
      try{const e=JSON.parse(sessionStorage.getItem(ENTWURF)||'null');if(e?.angaben){angaben=e.angaben;projekt={...e.projekt,team:new Set(e.projekt?.team||[ich])}}}catch{}
      if(!angaben.termine)angaben.termine={wert:{ferien:E.ferienFuer(heute())},stand:'angenommen',quelle:'muster',leer:true};
    }
    zeige();await rechne();
  }catch(e){console.error('Angaben zum Projekt',e);fehler(e?.message||'Die Angaben sind nicht erreichbar.')}
}
async function ladeAngaben(){
  const {data,error}=await sb.from('office_projekt_angaben').select('schluessel,wert,stand,quelle,fundstelle,verlauf,updated_at').eq('project_id',PROJEKT);
  if(error)throw /not find the table|does not exist|PGRST205/i.test(s(error.code)+s(error.message))?Error('Die Angaben zum Projekt sind im Office noch nicht eingerichtet.'):error;
  angaben=Object.fromEntries((data||[]).map(a=>[a.schluessel,a]));
}
// Die anderen Projekte des Büros, nur lesend: wohin das neue fällt (22.12.2026). Ohne sie fehlt nur dieser Teil.
let buero=null;
async function ladeBuero(){
  if(!window.TBA_WOCHEN)return;
  const [p,t]=await Promise.all([sb.from('office_projects').select('id,number,name,status').eq('status','aktiv').order('number').limit(200),sb.from('office_terminplan_instances').select('id,project_id,phase,state').eq('is_archived',false).limit(400)]);
  if(p.error||t.error)return;buero={projekte:p.data||[],plaene:t.data||[]};ergebnis();
}
function bueroTeil(){
  const W=window.TBA_WOCHEN,C=window.TBA_PROJEKT_CHECK,state=lage?.terminplan?.state;if(!buero||!W||!C||!state||lage.terminplan.vorhanden)return '';
  const von=state.tasks.reduce((e,t)=>t.start<e?t.start:e,'9'),bis=state.tasks.reduce((e,t)=>t.end>e?t.end:e,''),n=Math.max(8,Math.min(26,Math.ceil((Date.parse(bis)-Date.parse(W.montag(von)))/6048e5)+1)),liste=W.wochen(von,n);
  const regel={check:C},neu=W.zeile({id:'neu',number:projekt.nummer.trim()||'neu',name:projekt.name.trim()||'Dieses Projekt'},[{id:'neu',phase:lage.phase,state}],liste,regel);
  const andere=buero.projekte.map(p=>W.zeile(p,buero.plaene.filter(x=>x.project_id===p.id&&x.state?.project?.entwurf!==true),liste,regel)).filter(z=>z.phasen.length&&z.wochen.some(w=>w.buero+w.andere+w.ereignisse.length));
  if(!andere.length)return teil('Zur gleichen Zeit im Büro','In diesen Wochen läuft kein anderer Terminplan.');
  const auch=W.gleichzeitig(neu,andere).filter(x=>x.auch.length).slice(0,3);
  return '<div class="pa-teil pa-buero"><b>Zur gleichen Zeit im Büro</b>'+window.TBA_WOCHEN_BILD.tabelle({zeilen:[neu,...andere],liste,neu:'neu',klein:true})+window.TBA_WOCHEN_BILD.legende(true)+
    (auch.length?'<ul class="pa-ms">'+auch.map(x=>'<li><time>KW '+liste[x.woche].kw+'</time><span>'+esc(x.was)+'. In derselben Woche: '+esc(x.auch.map(a=>a.name+', '+a.was).join('; '))+'.</span></li>').join('')+'</ul>':'<p>Keine Abgabe fällt in dieselbe Woche wie eine andere.</p>')+'</div>';
}
async function ladeBestand(){
  const [tp,ka,li,da,fr]=await Promise.all([
    sb.from('office_terminplan_instances').select('id,phase,state,updated_at').eq('project_id',PROJEKT).eq('is_archived',false).order('updated_at',{ascending:false}).limit(20),
    sb.from('isabella_tasks').select('id,client_key,metadata,completed_at,archived_at').eq('project_id',PROJEKT).limit(2000),
    sb.from('office_projektdokumente').select('id,art').eq('project_id',PROJEKT),
    sb.from('minds_work_files').select('id',{count:'exact',head:true}).eq('project_id',PROJEKT),
    sb.from('office_projekt_fragen').select('id,schluessel,status').eq('project_id',PROJEKT)
  ]);
  bestand={plaene:tp.data||[],karten:ka.data||[],listen:li.data||[],dateien:da.count||0,fragen:fr.data||[]};
}

// ---------- Felder ----------
const wert=k=>angaben[k]?.wert||{};
const feld=(key,f,label,{typ='text',klasse='',platz='',werte=null,attr=''}={})=>{
  const v=wert(key)[f],id='pa-'+key+'-'+f;
  const inneres=werte?'<select id="'+id+'" data-f="'+key+'.'+f+'"><option value="">–</option>'+werte.map(([k,n])=>'<option value="'+k+'"'+(s(v)===k?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select>':
    '<input id="'+id+'" data-f="'+key+'.'+f+'" data-typ="'+typ+'" type="'+(typ==='date'?'date':'text')+'"'+(typ==='zahl'||typ==='betrag'?' inputmode="numeric"':'')+' value="'+esc(typ==='betrag'&&v?A.betrag(v).replace(' €',''):v)+'" placeholder="'+esc(platz)+'" autocomplete="off" '+attr+'>';
  return '<label class="pa-feld '+klasse+'" for="'+id+'"><span>'+esc(label)+'</span>'+inneres+'</label>';
};
const wahl=(key,f,label,werte,{mehr=false}={})=>{
  const v=wert(key)[f],an=k=>mehr?(v||[]).includes(k):s(v)===k;
  return '<div class="pa-gruppe" role="group" aria-label="'+esc(label)+'"><span>'+esc(label)+'</span><div class="pa-wahl">'+werte.map(([k,n])=>'<button type="button" data-w="'+key+'.'+f+'" data-k="'+k+'"'+(mehr?' data-mehr="1"':'')+' aria-pressed="'+an(k)+'">'+esc(n)+'</button>').join('')+'</div></div>';
};
const haken=(key,f,label)=>'<label class="pa-haken"><input type="checkbox" data-h="'+key+'.'+f+'"'+(wert(key)[f]?' checked':'')+'><span>'+esc(label)+'</span></label>';
const INHALT={
  auftraggeber:()=>feld('auftraggeber','name','Name',{platz:'Familie Muster'})+wahl('auftraggeber','art','Art',A.AUFTRAGGEBER),
  entscheidung:()=>{
    const ab=A.abgeleitet(angaben).entscheidung,eigen=angaben.entscheidung&&angaben.entscheidung.quelle!=='abgeleitet'&&s(wert('entscheidung').wer).trim();
    return (ab&&!eigen&&!wert('entscheidung').offen?'<p class="pa-folgt" style="flex:1 1 100%">Es entscheidet '+esc(ab.wert.wer)+(/\.$/.test(s(ab.wert.wer).trim())?'':'.')+' <button type="button" class="pa-link" data-anders>Jemand anders</button></p>':feld('entscheidung','wer','Wer entscheidet',{platz:'z. B. beide Eheleute, Projektsteuerung'}))+
      feld('entscheidung','rhythmus','Treffen',{platz:'z. B. alle zwei Wochen, dienstags'});
  },
  ort:()=>'<div data-adresse>'+feld('ort','adresse','Adresse oder Gemarkung und Flurstück',{platz:'Hauptstraße 1, 86150 Augsburg',klasse:'breit'})+'</div>'+feld('ort','land','Bundesland',{werte:A.LAENDER}),
  aufgabe:()=>wahl('aufgabe','massnahme','Maßnahme',A.MASSNAHME)+wahl('aufgabe','nutzung','Nutzung',A.NUTZUNG)+
    feld('aufgabe','bgf','BGF in m²',{typ:'zahl',klasse:'schmal',platz:'650'})+feld('aufgabe','einheiten','Wohnungen',{typ:'zahl',klasse:'schmal',platz:'1'}),
  phase:()=>wahl('phase','beginn','Beginnt mit',A.PHASEN.map(([k,n])=>[k,n.split(' · ')[0]]))+wahl('phase','beauftragt','Schon beauftragt',A.PHASEN.map(([k,n])=>[k,n.split(' · ')[0]]),{mehr:true}),
  termine:()=>feld('termine','start','Beginn',{typ:'date',klasse:'schmal'})+(wert('phase').beginn==='LPH2'?feld('termine','zugesagt','Schlusspräsentation zugesagt am',{typ:'date'}):feld('termine','zugesagt','Zugesagtes Ende',{typ:'date'}))+
    feld('termine','ferien','Arbeitsfreie Tage des Büros',{platz:'24.12.2027–06.01.2028',klasse:'breit'})+(wert('phase').beginn==='LPH2'?haken('termine','arbeitsmodell','Arbeitsmodell 1:100 vereinbart'):''),
  kostenvorgabe:()=>feld('kostenvorgabe','betrag','Betrag in Euro',{typ:'betrag',klasse:'schmal',platz:'1.200.000'})+wahl('kostenvorgabe','basis','Der Betrag ist',[['netto','netto'],['brutto','brutto, mit Mehrwertsteuer']])+wahl('kostenvorgabe','umfang','Er enthält',A.KOSTENUMFANG),
  baurecht:()=>wahl('baurecht','art','Grundlage',A.BAURECHT)+feld('baurecht','name','Name des Bebauungsplans oder der Gemeinde',{platz:'«Obere Straße», 2. Änderung',klasse:'breit'}),
  fachplaner:()=>'<div class="pa-tafel">'+A.DISZIPLINEN.map(([k,n])=>'<label><span>'+esc(n)+'</span><select data-f="fachplaner.'+k+'"><option value="">offen</option>'+A.FACHSTAND.map(([x,t])=>'<option value="'+x+'"'+(wert('fachplaner')[k]===x?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>').join('')+'</div>',
  leitidee:()=>'<label class="pa-feld breit" for="pa-leitidee-satz"><span class="sr">Was muss dieses Haus können?</span><textarea id="pa-leitidee-satz" data-f="leitidee.satz" maxlength="600" placeholder="'+esc('Zum Beispiel:\n«'+A.FRAGE.get('leitidee').beispiele.slice(0,2).join('»\n«')+'»')+'">'+esc(wert('leitidee').satz)+'</textarea></label>'
};
const notiz=new Map();
const MIT_ANNAHME=new Set(['aufgabe','termine','kostenvorgabe','baurecht','fachplaner']);
function fuss(key){
  const a=angaben[key],hat=!!A.text(key,a?.wert)&&!a?.leer,folgt=!hat&&!!A.text(key,A.mitAbgeleitet(angaben)[key]?.wert),teile=[];
  if(hat&&MIT_ANNAHME.has(key)&&a.stand!=='belegt')teile.push('<label class="pa-haken"><input type="checkbox" data-annahme="'+key+'"'+(a.stand==='angenommen'?' checked':'')+'><span>noch nicht vereinbart, nur angenommen</span></label>');
  if(a?.stand==='belegt'&&a.fundstelle)teile.push('<span>'+esc(a.fundstelle)+'</span>');
  if(!hat&&!folgt&&!a?.leer){const f=A.FRAGE.get(key);if(f.spaeter)teile.push('<span>'+esc(f.spaeter)+'</span>')}
  const alt=PROJEKT&&Array.isArray(a?.verlauf)?a.verlauf.at(-1):null,alttext=alt?A.text(key,alt.wert):'';
  if(notiz.get(key))teile.push('<span class="pa-notiz '+notiz.get(key)[1]+'" role="status">'+esc(notiz.get(key)[0])+'</span>');
  if(alttext&&alttext!==A.text(key,a.wert))teile.push('<span>vorher: '+esc(alttext)+(alt.am?' ('+tag(alt.am)+')':'')+'</span>');
  return teile.join('');
}
function standText(key){
  const a=A.mitAbgeleitet(angaben)[key],hat=!!A.text(key,a?.wert)&&!angaben[key]?.leer;
  return !hat?(PROJEKT?'offen':''):a.stand==='belegt'?'belegt':a.stand==='angenommen'&&angaben[key]?.quelle!=='abgeleitet'&&angaben[key]?'angenommen':'';
}
function karte(f){
  const st=standText(f.key);
  return '<section class="pa-karte" id="frage-'+f.key+'" data-karte="'+f.key+'"><header><h2>'+esc(f.titel)+'</h2><span class="pa-stand '+st+'" data-stand="'+f.key+'"'+(st?'':' hidden')+'>'+esc(st)+'</span></header>'+
    (f.hilfe?'<p class="pa-hilfe">'+esc(f.hilfe)+'</p>':'')+'<div class="pa-felder" data-felder="'+f.key+'">'+INHALT[f.key]()+'</div><div class="pa-fuss" data-fuss="'+f.key+'">'+fuss(f.key)+'</div></section>';
}
function projektKarte(){
  const lead=rolle==='admin'||rolle==='projektleiter';
  return '<section class="pa-karte" id="frage-projekt"><header><h2>Wie heißt das Projekt, und wer arbeitet daran?</h2></header><p class="pa-hilfe">Die Nummer steht später vorn in jeder Plannummer.</p><div class="pa-felder">'+
    '<label class="pa-feld schmal"><span>Projektnummer</span><input data-p="nummer" maxlength="20" autocomplete="off" placeholder="2701" value="'+esc(projekt.nummer)+'"></label>'+
    '<label class="pa-feld"><span>Projektname</span><input data-p="name" maxlength="120" autocomplete="off" placeholder="Haus am Hang" value="'+esc(projekt.name)+'"></label>'+
    (lead?'<label class="pa-feld"><span>Projektleitung</span><select data-p="leitung"><option value="">noch offen</option>'+personen.map(m=>'<option value="'+m.user_id+'"'+(projekt.leitung===m.user_id?' selected':'')+'>'+esc(m.display_name)+'</option>').join('')+'</select></label>':'')+
    '<div class="pa-gruppe" role="group" aria-label="Team"><span>Team</span><div class="pa-personen">'+personen.map(m=>'<label><input type="checkbox" data-team="'+m.user_id+'"'+(projekt.team.has(m.user_id)?' checked':'')+(m.user_id===ich?' disabled':'')+'><span>'+esc(m.display_name)+'</span></label>').join('')+'</div></div></div></section>';
}
function dateienKarte(){
  return '<section class="pa-karte" id="frage-unterlagen"><header><h2>Welche Unterlagen gibt es?</h2></header><p class="pa-hilfe">Vertrag, Bebauungsplan, Vermessung, Fotos: einfach alles zusammen ablegen. Das Office sortiert sie in Ordner; später geht es genauso über den Desktop des Projekts.</p>'+
    '<div class="pa-ablage" data-ablage><button type="button" class="btn" data-dateien>Dateien wählen …</button><span>oder hierher ziehen</span><input type="file" multiple hidden data-dateiwahl></div><ul class="pa-dateien" data-dateiliste></ul></section>';
}
function zeigeDateien(){
  const h=$('[data-dateiliste]');if(!h)return;
  h.innerHTML=dateien.map((d,i)=>'<li><span>'+esc(d.file.name)+'</span><select data-ordner="'+i+'" aria-label="Ordner für '+esc(d.file.name)+'"><option value="">Schreibtisch (kein Ordner)</option>'+A.ORDNER.map(([k,n])=>'<option value="'+k+'"'+(d.ordner===k?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select><button type="button" data-datei-weg="'+i+'" aria-label="'+esc(d.file.name)+' entfernen">×</button></li>').join('');
}
function zeige(){
  root.innerHTML='<div class="pb-wrap">'+kopf(PROJEKT?'Angaben zum Projekt':'Neues Projekt',PROJEKT?'Hier stehen die Antworten vom Projektbeginn. Jede lässt sich ergänzen oder ändern; frühere Werte bleiben erhalten.':'Was bekannt ist, jetzt eintragen. Was offen bleibt, fragt das Office später; jede Antwort lässt sich im Projekt jederzeit ändern.')+
    '<div class="pa-spalten"><form class="pa-fragen" data-fragen novalidate>'+(PROJEKT?'':projektKarte())+A.FRAGEN.filter(f=>f.key!=='leitidee').map(karte).join('')+dateienKarte()+karte(A.FRAGE.get('leitidee'))+'</form>'+
    '<aside class="pa-ergebnis" data-ergebnis aria-live="polite"><h2>'+(PROJEKT?'Im Projekt':'Was daraus entsteht')+'</h2></aside></div></div>';
  const f=$('[data-fragen]');
  f.addEventListener('submit',e=>e.preventDefault());f.addEventListener('input',eingabe);f.addEventListener('change',geaendert);f.addEventListener('click',klick);
  const ab=$('[data-ablage]');
  for(const t of ['dragenter','dragover'])ab.addEventListener(t,e=>{e.preventDefault();ab.classList.add('ueber')});
  for(const t of ['dragleave','drop'])ab.addEventListener(t,e=>{e.preventDefault();ab.classList.remove('ueber')});
  ab.addEventListener('drop',e=>neueDateien(e.dataTransfer?.files));
  zeigeDateien();adresse();
  const ziel=params.get('frage');if(ziel)setTimeout(()=>{const k=document.getElementById('frage-'+ziel);k?.scrollIntoView({block:'start'});k?.querySelector('input,select,textarea,button')?.focus({preventScroll:true})},60);
}
function neueDateien(liste){
  for(const file of liste||[])if(file?.name&&!dateien.some(d=>d.file.name===file.name&&d.file.size===file.size))dateien.push({file,ordner:A.ordnerFuer(file.name)});
  zeigeDateien();ergebnis();
}

// ---------- Eingaben ----------
function setze(key,f,v){
  const alt=angaben[key],w={...(alt?.wert||{})};if(v===''||v===null||v===undefined||(Array.isArray(v)&&!v.length))delete w[f];else w[f]=v;
  if(key==='entscheidung'&&f==='wer')delete w.offen;
  angaben[key]={...(alt||{}),wert:w,stand:alt?.stand==='angenommen'&&!alt?.leer?'angenommen':'angegeben',quelle:'person',fundstelle:null,leer:false};
}
let takt=null;
function eingabe(e){
  const t=e.target,x=t.dataset;
  if(x.p){projekt[x.p]=t.value;merken();spaeter();return}
  if(!x.f||t.tagName==='SELECT')return;
  const [key,f]=x.f.split('.');let v=t.value;
  const box=t.closest('.pa-feld');box?.classList.remove('falsch');box?.querySelector('small')?.remove();
  if(x.typ==='betrag'){v=A.leseBetrag(v);if(v===null){if(box){box.classList.add('falsch');box.insertAdjacentHTML('beforeend','<small>z. B. 1.200.000 oder 1,2 Mio.</small>')}return}}
  if(x.typ==='zahl'){v=Number(v.replace(/[^\d]/g,''))||''}
  setze(key,f,v);nachher(key);spaeter();
}
function geaendert(e){
  const t=e.target,x=t.dataset;
  if(x.p){projekt[x.p]=t.value;if(x.p==='leitung'&&t.value){projekt.team.add(t.value);const c=$('[data-team="'+t.value+'"]');if(c)c.checked=true}merken();spaeter();return}
  if(x.team){t.checked?projekt.team.add(x.team):projekt.team.delete(x.team);merken();return}
  if(x.dateiwahl!==undefined){neueDateien(t.files);t.value='';return}
  if(x.ordner!==undefined){dateien[Number(x.ordner)].ordner=t.value;return}
  if(x.annahme){angaben[x.annahme].stand=t.checked?'angenommen':'angegeben';nachher(x.annahme);speichere(x.annahme);return}
  if(x.h){const [key,f]=x.h.split('.');setze(key,f,t.checked||'');nachher(key);speichere(key);spaeter();return}
  if(x.f){const [key,f]=x.f.split('.');if(t.tagName==='SELECT'){setze(key,f,t.value);nachher(key);spaeter()}if(x.typ==='betrag'&&wert(key)[f])t.value=A.betrag(wert(key)[f]).replace(' €','');speichere(key)}
}
function klick(e){
  const b=e.target.closest('button');if(!b)return;const x=b.dataset;
  if(x.w){
    const [key,f]=x.w.split('.'),v=wert(key)[f];
    if(x.mehr){const n=new Set(v||[]);n.has(x.k)?n.delete(x.k):n.add(x.k);setze(key,f,A.PHASEN.map(p=>p[0]).filter(p=>n.has(p)))}
    else setze(key,f,s(v)===x.k?'':x.k);
    // Womit es beginnt, ist beauftragt; das Ende heißt je Phase anders.
    if(x.w==='phase.beginn'&&wert('phase').beginn){const p=new Set(wert('phase').beauftragt||[]);if(!p.size)setze('phase','beauftragt',[wert('phase').beginn])}
    felderNeu(key);if(key==='phase')felderNeu('termine');if(key==='auftraggeber')felderNeu('entscheidung');
    nachher(key);speichere(key);spaeter();return;
  }
  if(x.anders!==undefined){angaben.entscheidung={...(angaben.entscheidung||{}),wert:{...wert('entscheidung'),offen:true},stand:'offen',quelle:'person'};felderNeu('entscheidung');$('[data-f="entscheidung.wer"]')?.focus();return}
  if(x.dateien!==undefined){$('[data-dateiwahl]').click();return}
  if(x.dateiWeg!==undefined){dateien.splice(Number(x.dateiWeg),1);zeigeDateien();ergebnis()}
}
function felderNeu(key){const h=$('[data-felder="'+key+'"]');if(h)h.innerHTML=INHALT[key]();if(key==='ort')adresse()}
/* Die Adresse auswählen statt nur tippen (Edgar Martínez, 22.12.2026): Postleitzahl, Ort, Bundesland und der Punkt auf der Karte kommen mit. */
function adresse(){
  const AD=window.TBA_ADRESSE,host=$('[data-adresse]');if(!AD||!host||host.classList.contains('ad'))return;const w=wert('ort'),p=Array.isArray(w.punkt)&&w.punkt.length===2&&w.punkt.every(Number.isFinite)?w.punkt:null;
  const nimm=t=>{setze('ort','adresse',t.text);setze('ort','punkt',[Number(t.lat.toFixed(6)),Number(t.lon.toFixed(6))]);if(t.land){setze('ort','land',t.land);const l=$('[data-f="ort.land"]');if(l)l.value=t.land}host.querySelector('.ad-fund')?.remove();nachher('ort');speichere('ort');spaeter()};
  const feldA=AD.anbinden(host,{ziel:p&&s(w.adresse).trim()?{text:s(w.adresse).trim(),lat:p[0],lon:p[1],land:s(w.land),bundesland:''}:null,gewaehlt:nimm,geloest:()=>setze('ort','punkt','')});
  // Eine Adresse, die schon dasteht, aber noch nicht verknüpft ist: Das Office zeigt, was es gefunden hat; übernehmen tut es die Person.
  if(!p&&s(w.adresse).trim())void feldA.pruefe().then(t=>{if(!t||!host.isConnected||feldA.ziel())return;const e=document.createElement('p');e.className='ad-fund';e.append('Auf der Karte: '+t.text+'. ');const b=document.createElement('button');b.type='button';b.textContent='Übernehmen';b.onclick=()=>feldA.nimm(t);e.append(b);host.append(e)});
}
function nachher(key){
  const st=standText(key),c=$('[data-stand="'+key+'"]');if(c){c.textContent=st;c.hidden=!st;c.className='pa-stand '+st}
  const f=$('[data-fuss="'+key+'"]');if(f){const h=fuss(key);if(f.innerHTML!==h&&!f.contains(document.activeElement))f.innerHTML=h}
  if(key==='auftraggeber'&&!$('[data-felder="entscheidung"]')?.contains(document.activeElement))felderNeu('entscheidung');
  merken();
}
function spaeter(){clearTimeout(takt);takt=setTimeout(()=>void rechne(),250)}

// ---------- Speichern im Projekt: jede Antwort für sich ----------
const warten=new Map();
function melde(key,text,art='',ms=0){if(text)notiz.set(key,[text,art]);else notiz.delete(key);const f=$('[data-fuss="'+key+'"]');if(f)f.innerHTML=fuss(key);clearTimeout(melde[key]);if(ms)melde[key]=setTimeout(()=>melde(key,''),ms)}
function speichere(key){
  if(!PROJEKT)return;
  clearTimeout(warten.get(key));warten.set(key,setTimeout(()=>void schreibe(key),250));
}
async function schreibe(key){
  warten.delete(key);const a=angaben[key];if(!a||a.leer)return;
  const w={...a.wert};delete w.offen;
  const zeile={wert:w,stand:A.text(key,w)?a.stand==='offen'?'angegeben':a.stand:'offen',quelle:a.quelle||'person',fundstelle:a.fundstelle||null};
  const r=a.updated_at?await sb.from('office_projekt_angaben').update(zeile).eq('project_id',PROJEKT).eq('schluessel',key).eq('updated_at',a.updated_at).select('wert,stand,quelle,fundstelle,verlauf,updated_at')
    :await sb.from('office_projekt_angaben').insert({...zeile,project_id:PROJEKT,schluessel:key}).select('wert,stand,quelle,fundstelle,verlauf,updated_at');
  const neu=r.data?.[0];
  if(r.error||!neu){
    if(!r.error||/23505/.test(s(r.error.code))){await ladeAngaben();felderNeu(key);nachher(key);melde(key,'Diese Antwort hat inzwischen jemand anders geändert. Hier steht jetzt der neueste Stand.','warn');return}
    melde(key,'Nicht gespeichert: '+(r.error.message||r.error),'warn');return;
  }
  angaben[key]={...neu,wert:{...neu.wert}};nachher(key);
  // Beantwortet eine Angabe eine offene Frage, ist die Frage damit erledigt.
  const offen=new Set(A.fragenZeilen(angaben).map(f=>f.schluessel)),fertig=(bestand?.fragen||[]).filter(f=>f.status==='offen'&&f.schluessel.startsWith('angabe:'+key)&&!offen.has(f.schluessel));
  for(const f of fertig){const u=await sb.from('office_projekt_fragen').update({status:'beantwortet',antwort:A.text(key,neu.wert).slice(0,4000),antwort_quelle:'person',beantwortet_von:ich,beantwortet_am:new Date().toISOString()}).eq('id',f.id).select('id');if(!u.error)f.status='beantwortet'}
  melde(key,'gespeichert','',2200);ergebnis();
}

// ---------- Was daraus entsteht ----------
async function rechne(){
  const phase=wert('phase').beginn;
  if(phase&&P&&B?.BIBLIOTHEKEN?.[phase]&&!bibs.has(phase)){bibs.set(phase,null);try{bibs.set(phase,await P.bibliothek(phase))}catch{bibs.delete(phase)}}
  const plan=PROJEKT?bestand.plaene.find(p=>p.phase===phase)||null:null;
  try{lage=E.berechne({angaben,vorlagen,bib:bibs.get(phase)||null,nummer:projekt.nummer,name:projekt.name,heute:heute(),plan,vorhandeneKarten:PROJEKT?bestand.karten:[]},M)}catch(e){console.error(e);lage=null}
  ergebnis();
}
const teil=(titel,text,klasse='')=>'<div class="pa-teil"><b>'+esc(titel)+'</b>'+(text?'<p class="'+klasse+'">'+text+'</p>':'')+'</div>';
function planTeil(t){
  if(!t)return teil('Terminplan','Erst wählen, womit das Projekt beginnt.');
  const titel='Terminplan '+(E.PHASE_NAME[t.phase]||'');
  if(t.grund)return teil(titel,esc(t.grund));
  if(t.fehler)return teil(titel,esc(t.fehler),'warn');
  const z=t.ziel;
  return '<div class="pa-teil"><b>'+esc(titel)+'</b>'+(t.verschoben?'<p>Beginnt am '+tag(t.start)+': Am '+tag(t.verschoben)+' ist arbeitsfrei.</p>':'')+
    (z&&!z.erreichbar?'<p class="warn">Bis '+tag(z.datum)+' reicht die Zeit nicht. Mit den kürzesten Dauern des Büros ist die Schlusspräsentation frühestens am '+tag(z.fruehestens)+' möglich.</p>':z?.puffer?'<p>Davor bleiben '+zahl(z.puffer,'Arbeitstag','Arbeitstage')+' Puffer.</p>':'')+
    '<ul class="pa-ms">'+t.meilensteine.filter((m,i,a)=>a.length<=10||m.code).slice(0,12).map(m=>'<li class="'+(m.ziel?'ziel':'')+'"><time>'+tag(m.datum)+'</time><span>'+esc(m.name)+'</span></li>').join('')+'</ul></div>';
}
function ergebnis(){
  const h=$('[data-ergebnis]');if(!h||laeuft)return;
  if(PROJEKT){h.innerHTML=imProjekt();const b=h.querySelector('[data-ergaenzen]');if(b)b.onclick=()=>void einrichten();return}
  const l=lage,k=l?.karten,li=l?.listen,bereit=projekt.nummer.trim()&&projekt.name.trim()&&!l?.terminplan?.fehler;
  h.innerHTML='<h2>Was daraus entsteht</h2>'+planTeil(l?.terminplan)+bueroTeil()+
    (k?teil('Planner',zahl(k.zahl,'Karte','Karten')+' mit '+k.punkte+' Prüfpunkten'+(k.bedingt?', '+k.bedingt+' weitere bei Bedarf':'')+'.'):'')+
    (li?.planliste.length?teil('Planliste',zahl(li.planliste.length,'Plan','Pläne')+(projekt.nummer.trim()?', zum Beispiel '+esc(li.beispiel):'')+'.'):'')+
    teil('Desktop',zahl(A.ORDNER.length,'Ordner','Ordner')+(dateien.length?', '+zahl(dateien.length,'Datei','Dateien')+' einsortiert':'')+'.')+
    teil('Offen',l?.fragen.length?zahl(l.fragen.length,'Frage','Fragen')+' für später, unter «Braucht Sie».':'Alles beantwortet.')+
    '<button type="button" class="btn btn-primary" data-einrichten'+(bereit?'':' disabled')+'>Projekt einrichten</button>'+(bereit?'':'<p class="meta">'+(l?.terminplan?.fehler?'Der Terminplan lässt sich so noch nicht rechnen.':'Nummer und Name fehlen noch.')+'</p>');
  h.querySelector('[data-einrichten]').onclick=()=>void einrichten();
}
function imProjekt(){
  const l=lage,phase=wert('phase').beginn,fehlt=[];
  if(l?.terminplan&&!l.terminplan.vorhanden&&l.terminplan.state)fehlt.push('Terminplan '+E.PHASE_NAME[l.phase]);
  if(l?.karten?.zahl&&!l.karten.schon)fehlt.push(zahl(l.karten.zahl,'Karte','Karten')+' aus der Bibliothek');
  if(l?.listen?.planliste.length&&!bestand.listen.some(x=>x.art==='planliste'))fehlt.push('Planliste');
  if(dateien.length)fehlt.push(zahl(dateien.length,'Datei','Dateien')+' in die Ordner');
  const offen=bestand.fragen.filter(f=>f.status==='offen').length;
  return '<h2>Im Projekt</h2>'+
    '<div class="pa-teil"><b>Terminpläne</b>'+(bestand.plaene.length?bestand.plaene.map(p=>'<p><a href="./terminplan.html?id='+p.id+'">'+esc(E.PHASE_NAME[p.phase]||(p.phase==='LPH8'?'Bauzeitenplan':p.phase))+'</a> · Stand '+tag(s(p.updated_at).slice(0,10))+'</p>').join(''):'<p>noch keiner</p>')+'</div>'+
    teil('Planner',zahl(bestand.karten.filter(t=>!t.archived_at).length,'Karte','Karten')+'.')+teil('Desktop',zahl(bestand.dateien,'Datei','Dateien')+'.')+
    teil('Offene Fragen',offen?zahl(offen,'Frage','Fragen')+' unter «Braucht Sie».':'keine.')+
    (fehlt.length?'<div class="pa-teil"><b>Lässt sich ergänzen</b><p>'+esc(fehlt.join(', '))+'.</p></div><button type="button" class="btn btn-primary" data-ergaenzen>Ergänzen</button><p class="meta">Was es schon gibt, bleibt, wie es ist.</p>':phase?'':'<p class="meta">Womit das Projekt im Office beginnt, ist noch nicht gewählt.</p>');
}

// ---------- Einrichten ----------
const ZEICHEN={läuft:'…',fertig:'✓',da:'✓',fehler:'!'};
function schritteHtml(liste){return '<ul class="pa-schritte">'+liste.map(x=>'<li class="'+x.stand+'"><span class="pa-zeichen" aria-hidden="true">'+ZEICHEN[x.stand]+'</span><span>'+(x.href&&x.stand!=='fehler'?'<a href="'+esc(x.href)+'">'+esc(x.titel)+'</a>':esc(x.titel))+(x.text?'<small>'+esc(x.text)+'</small>':'')+'</span></li>').join('')+'</ul>'}
async function einrichten(){
  // Ergänzt ein laufendes Projekt jemand, der es leitet und nicht im Team ist, gehört er zuerst hinein: Ordner und Dateien legt nur das Team an.
  if(laeuft||PROJEKT&&!await window.TBA_PROJEKTTEAM.sicher({sb,projekt:{id:PROJEKT,name:projekt.name},ich})||laeuft)return;laeuft=true;
  const h=$('[data-ergebnis]'),mal=l=>{h.innerHTML='<h2>'+(PROJEKT?'Wird ergänzt …':'Projekt wird eingerichtet …')+'</h2>'+schritteHtml(l)};
  $$('[data-fragen] input,[data-fragen] select,[data-fragen] textarea,[data-fragen] button').forEach(e=>e.disabled=true);
  const sauber=Object.fromEntries(Object.entries(angaben).filter(([,a])=>!a.leer).map(([k,a])=>{const w={...a.wert};delete w.offen;return [k,{...a,wert:w}]}));
  // Beginn und Ferien gelten auch, wenn sie niemand geändert hat: als Annahme.
  if(!sauber.termine&&wert('phase').beginn)sauber.termine={wert:{...wert('termine'),start:lage?.terminplan?.start||heute()},stand:'angenommen',quelle:'muster'};
  let r;
  try{r=await E.einrichten({sb,ich,projekt:{id:projekt.id,neu:projekt.neu,nummer:projekt.nummer.trim(),name:projekt.name.trim()},leitung:projekt.leitung||null,team:[...projekt.team],angaben:sauber,vorlagen,bib:bibs.get(wert('phase').beginn)||null,dateien,heute:heute(),stand:mal},M)}
  catch(e){r={schritte:[{titel:'Einrichten',stand:'fehler',text:e?.message||s(e)}],abbruch:'x',projekt}}
  laeuft=false;if(r.projekt?.neu)projekt.neu=r.projekt.neu;
  if(r.abbruch){
    $$('[data-fragen] :disabled').forEach(e=>{if(e.dataset.team!==ich)e.disabled=false});ergebnis();
    h.insertAdjacentHTML('afterbegin','<div class="pb-banner warn" role="alert">'+esc(r.schritte.at(-1).text)+'</div>');h.scrollIntoView({block:'nearest'});return;
  }
  vergessen();
  const f=r.schritte.filter(x=>x.stand==='fehler'),plan=r.plan;
  root.innerHTML='<div class="pb-wrap"><div class="pa-fertig"><div><p class="kicker">'+esc(projekt.nummer+' · '+projekt.name)+'</p><h1>'+(PROJEKT?'Ergänzt':'Das Projekt steht')+'</h1><p class="pb-intro">'+
    (f.length?zahl(f.length,'Schritt ist','Schritte sind')+' offen geblieben. «Noch einmal» ergänzt nur, was fehlt.':plan?'Als Nächstes: den Terminplan ansehen und festlegen. Alle Karten und Hinweise folgen ihm.':'Alles Weitere steht im Projekt.')+'</p></div>'+
    '<div class="pa-karte">'+schritteHtml(r.schritte)+'</div><div class="pb-actions">'+(f.length?'<button type="button" class="btn btn-primary" data-nochmal>Noch einmal</button>':plan?'<a class="btn btn-primary" href="./terminplan.html?id='+plan.id+'">Terminplan ansehen</a>':'')+
    '<a class="btn" href="./app/#section=work&project='+r.projekt.id+'">Zum Projekt</a><a class="btn btn-quiet" href="./projektbeginn.html?projekt='+r.projekt.id+'">Angaben ändern</a></div></div></div>';
  const n=$('[data-nochmal]');if(n)n.onclick=async()=>{projekt.id=r.projekt.id;n.disabled=true;root.insertAdjacentHTML('beforeend','');
    root.innerHTML='<div class="pb-wrap"><div class="pa-ergebnis" data-ergebnis></div></div>';await einrichten()};
  window.scrollTo(0,0);
}
// Wer schließt, während das Projekt eingerichtet wird, ließe es halb fertig stehen: Dann fragt der Browser nach.
addEventListener('beforeunload',e=>{if(laeuft){e.preventDefault();e.returnValue=''}});
window.TBA_OFFICE_TOOL=Object.freeze({kind:'projektbeginn',arbeitet:()=>laeuft,revision:()=>0,pending:()=>warten.size>0,flush:async()=>{const k=[...warten.keys()];for(const x of k){clearTimeout(warten.get(x));await schreibe(x)}}});
void start();
})();
