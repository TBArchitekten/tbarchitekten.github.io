// TBA Office · Pages (17.12.2026, Claude; Gari, 17.12.2026: «hazlo como tú propones» zum Konzept «eine Tür» und «Adelante
// con pages»). Eine Seite je Projekt. Die Inhalte liegen im Office (Desktop und Tabellen office_pages_*); gelesen wird über
// die Funktion pages-tuer, die je Konto nur Freigegebenes ausgibt. Das Büro meldet sich mit dem Konto des Office an
// (gleiche Sitzung wie im Office) und bearbeitet direkt; Bauherrschaft und Fachplanung mit ihrem Zugang zu Pages.
(()=>{'use strict';
const CFG=window.TBA_OFFICE_CONFIG;
const PAGES_URL='https://mmrteayudgywutghpdev.supabase.co',PAGES_KEY='sb_publishable_P4lOIuijwNF7oleGDoeAuQ_7OLJOaGV';
const TUER=CFG.url+'/functions/v1/pages-tuer';
const auth=k=>({storageKey:k,persistSession:true,autoRefreshToken:true,detectSessionInUrl:false});
// Das Büro nimmt den Client des Office (shared/supabase-client.js; Gari, 17.12.2026: «ya estoy dentro de Office»): im
// Browser dieselbe Sitzung wie im Office, in der iPhone-App die Sitzung der App über ihre Brücke. Die App bleibt dort
// einzige Besitzerin: Pages meldet sie nie ab (BRUECKE).
const office=window.MINDS_SUPABASE||window.supabase.createClient(CFG.url,CFG.key,{auth:auth(CFG.storageKey)});
const BRUECKE=!!window.WINDOW_NATIVE?.available;
const pages=window.supabase.createClient(PAGES_URL,PAGES_KEY,{auth:auth('tba-hub-auth-v1')});
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const datum=d=>{if(!d)return'';const t=new Date(String(d).length===10?d+'T12:00:00':d);return isNaN(t)?'':t.toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'})};
const euro=n=>n===null||n===undefined||n===''?'':Number(n).toLocaleString('de-DE',{style:'currency',currency:'EUR',minimumFractionDigits:Number(n)%1?2:0,maximumFractionDigits:2});
const groesse=b=>!b?'':b>1048576?(b/1048576).toLocaleString('de-DE',{maximumFractionDigits:1})+' MB':Math.max(1,Math.round(b/1024))+' KB';
const heute=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`};
const norm=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();

const VIEWS=[['start','Start'],['plaene','Pläne'],['modell','Modell'],['termine','Termine'],['entscheidungen','Entscheidungen'],['fragen','Fragen'],['planlauf','Planlauf'],['kosten','Kosten'],['verlauf','Verlauf'],['dokumente','Dokumente'],['bilder','Bilder'],['kontakt','Kontakt'],['zugaenge','Zugänge']];
const GRUPPEN={lage:'Lage',grundrisse:'Grundrisse',ansichten:'Ansichten',schnitte:'Schnitte',details:'Details',nachweise:'Nachweise',konzept:'Konzept',sonstige:'Weitere'};
const STAND_ART={praesentation:'Präsentation',vorabzug:'Vorabzug',freigabe:'Freigabe'};
const KR=window.TBA_KOSTEN_RECHNEN||null;
// Kern der Projektdokumente (Betrag und Mehrkosten einer Variante wie in der Entscheidungsvorlage).
const PK=window.TBA_PROJEKTDOKUMENTE||null;
// Kosten, Entscheidungen, ihr Spielraum und Fragen erscheinen nur, wenn sie ausdrücklich eingeschaltet sind (wie in der Tür, logik.mjs).
const NUR_EIN=['kosten','entscheidungen','spielraum','fragen','planlauf'];
const STUFE={kostenrahmen:'Kostenrahmen',kostenschaetzung:'Kostenschätzung',kostenberechnung:'Kostenberechnung',kostenanschlag:'Kostenanschlag',kostenfeststellung:'Kostenfeststellung'};
const VART={planstand:'Planstand',termin:'Termin',entscheidung:'Entscheidung',besuch:'Besuch',meilenstein:'Meilenstein',sonstiges:'Projekt'};
const BEREICHE=[['plaene','Pläne'],['termine','Termine'],['entscheidungen','Entscheidungen'],['spielraum','Entscheidungen: wie lange sie warten können'],['fragen','Fragen'],['planlauf','Planlauf der Fachplanung (ab LPH 3)'],['kosten','Kosten'],['verlauf','Verlauf'],['dokumente','Dokumente'],['bilder','Bilder'],['modell','Modell'],['kontakt','Kontakt']];

// Symbole im Strich des Office (app/shell.js, app/work-lens.js), damit Pages und Office ein System bleiben.
const svg=p=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+p+'</svg>';
const ICON={
  start:svg('<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
  plaene:svg('<path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z"/><path d="M9 4v13.5M15 6.5V20"/>'),
  modell:svg('<path d="m12 2 9 5v10l-9 5-9-5V7z"/><path d="m3 7 9 5 9-5M12 12v10"/>'),
  termine:svg('<path d="M3 3v18h18"/><path d="M7 8h6M10 12h7M8 16h5"/>'),
  entscheidungen:svg('<path d="m9 11 3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>'),
  fragen:svg('<path d="M21 12a8 8 0 0 1-8 8H4l2.2-2.9A8 8 0 1 1 21 12z"/><path d="M10.5 9.8a2 2 0 1 1 2.6 2.1c-.5.2-.8.6-.8 1.1v.3M12.3 16h.01"/>'),
  kosten:svg('<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8"/><path d="M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01"/>'),
  verlauf:svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  planlauf:svg('<path d="M4 7h11l-3-3M20 17H9l3 3"/><path d="M15 7h1a4 4 0 0 1 4 4M9 17H8a4 4 0 0 1-4-4"/>'),
  dokumente:svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>'),
  bilder:svg('<path d="M18 22H4a2 2 0 0 1-2-2V6"/><path d="m22 13-1.3-1.3a2.4 2.4 0 0 0-3.4 0L11 18"/><circle cx="12" cy="8" r="2"/><rect width="16" height="16" x="6" y="2" rx="2"/>'),
  kontakt:svg('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="11" r="2.5"/><path d="M5.5 17a3.5 3.5 0 0 1 7 0"/><path d="M15 9h3"/><path d="M15 13h3"/>'),
  zugaenge:svg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>')
};
// Kürzel wie in der Seitenleiste des Office: Anfangsbuchstaben der ersten zwei großgeschriebenen Wörter.
function kuerzel(name){
  const woerter=String(name||'').split(/[\s·\-–]+/).filter(w=>/\p{L}/u.test(w));
  const gross=woerter.filter(w=>/^\p{Lu}/u.test(w)),wahl=gross.length>1?gross:woerter;
  const k=wahl.length>1?wahl[0].match(/\p{L}/u)[0]+wahl[1].match(/\p{L}/u)[0]:(wahl[0]||'').replace(/[^\p{L}\p{N}]/gu,'').slice(0,2);
  return k.toLocaleUpperCase('de-DE')||'·';
}

let konto=null,projekte=[],ohneSeite=0,projektId=null,P=null,ROH=null,bearb=false,ansichtAls='buero';
// Im Office (Gari, 17.12.2026: «Pensé que podía entrar directo desde office … sin salir de office»): Work → Pages zeigt
// diese Seite im Reiter (?im=office). Das Office wählt das Projekt, angemeldet ist man mit dem Office, und die Bereiche
// stehen als Reiterzeile oben wie in Work; «Eigenes Fenster» öffnet die Seite für sich.
const EINGEBETTET=new URLSearchParams(location.search).get('im')==='office';
if(EINGEBETTET)document.body.classList.add('eingebettet');
// Darstellung der Pläne (Übersicht, Liste wie Planfred, Einzeln) und der Bilder (Galerie, Index), gemerkt je Browser.
const gemerkt=(k,erlaubt,std)=>{try{const v=localStorage.getItem(k);return erlaubt.includes(v)?v:std}catch{return std}};
const merken=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const Z={stand:null,plan:null,gruppe:'alle',vgl:false,album:'alle',
  plaeneSicht:gemerkt('tba-pages-plansicht',['uebersicht','liste','einzeln'],'uebersicht'),bilderSicht:gemerkt('tba-pages-bildsicht',['galerie','index'],'galerie')};

/* ---------- Meldung, Dialoge ---------- */
function meldung(t){const e=$('#meldung');e.textContent=t;e.classList.add('an');clearTimeout(meldung.t);meldung.t=setTimeout(()=>e.classList.remove('an'),4200)}
function dlg(titel,html,knoepfe){
  const d=$('#dlg');$('#dlgTitel').textContent=titel;$('#dlgInhalt').innerHTML=html;
  const m=$('#dlgKnoepfe');m.innerHTML='';
  for(const [t,primaer,fn] of knoepfe){
    const b=document.createElement('button');b.type=fn?'button':'submit';b.textContent=t;if(primaer)b.className='b';
    if(fn)b.onclick=async()=>{$$('#dlgKnoepfe button').forEach(x=>x.disabled=true);
      try{if(await fn(d)!==false)d.close()}catch(e){console.error(e);schritt(d,'Das hat nicht geklappt: '+(e.message||e))}
      finally{$$('#dlgKnoepfe button').forEach(x=>x.disabled=false)}};
    m.append(b);
  }
  d.showModal();return d;
}
const schritt=(d,t)=>{const f=d.querySelector('.fortschritt');if(f)f.textContent=t};
function gross(titel,html,knoepfe=[]){
  $('#grossTitel').textContent=titel;$('#grossInhalt').innerHTML=html;
  const k=$('#grossKnoepfe');k.innerHTML='';
  for(const [t,fn] of [...knoepfe,['Schließen',null]]){const b=document.createElement('button');b.type=fn?'button':'submit';b.textContent=t;if(fn)b.onclick=fn;k.append(b)}
  $('#gross').showModal();
}
$('#gross').addEventListener('close',()=>{$('#grossInhalt').innerHTML=''});

/* ---------- Anmeldung und Tür ---------- */
async function sitzung(){
  const o=(await office.auth.getSession()).data.session;if(o)return {art:'office',client:office,session:o};
  const p=(await pages.auth.getSession()).data.session;if(p)return {art:'pages',client:pages,session:p};
  return null;
}
async function token(){const {data}=await konto.client.auth.getSession();return data.session?.access_token||''}
async function tuer(aktion,extra={}){
  const r=await fetch(TUER,{method:'POST',headers:{'Content-Type':'application/json',apikey:CFG.key,Authorization:'Bearer '+await token()},body:JSON.stringify({aktion,...extra})});
  const j=await r.json().catch(()=>({}));
  if(!r.ok){const e=new Error(j.error||('HTTP '+r.status));e.status=r.status;e.body=j;throw e}
  return j;
}
function zeigeAnmeldung(pw=false){$('#app').classList.add('hidden');$('#laden').classList.add('hidden');$('#anmeldung').classList.remove('hidden');$('#anmFormular').classList.toggle('hidden',pw);$('#pwFormular').classList.toggle('hidden',!pw)}
$('#anmFormular').addEventListener('submit',async e=>{
  e.preventDefault();const mail=$('#anmMail').value.trim().toLowerCase(),pw=$('#anmPasswort').value;$('#anmFehler').textContent='';
  if(!mail||!pw){$('#anmFehler').textContent='Bitte E-Mail und Passwort eingeben.';return}
  const c=mail.endsWith('@'+CFG.emailDomain)?office:pages;
  const {error}=await c.auth.signInWithPassword({email:mail,password:pw});
  if(error){$('#anmFehler').textContent='Die Anmeldung hat nicht geklappt. Bitte E-Mail und Passwort prüfen.';return}
  $('#anmPasswort').value='';start();
});
$('#pwFormular').addEventListener('submit',async e=>{
  e.preventDefault();const a=$('#pw1').value,b=$('#pw2').value;$('#pwFehler').textContent='';
  if(a.length<(CFG.minPasswordLength||10)){$('#pwFehler').textContent='Mindestens 10 Zeichen, bitte.';return}
  if(a!==b){$('#pwFehler').textContent='Die beiden Eingaben stimmen nicht überein.';return}
  const {error}=await pages.auth.updateUser({password:a,data:{must_change_password:false}});
  if(error){$('#pwFehler').textContent='Das Passwort konnte nicht gespeichert werden.';return}
  $('#pw1').value=$('#pw2').value='';start();
});
$('#abmelden').addEventListener('click',async()=>{if(BRUECKE&&konto?.art==='office')return;try{await konto?.client.auth.signOut({scope:'local'})}catch{}konto=null;P=null;zeigeAnmeldung()});

async function start(){
  $('#anmeldung').classList.add('hidden');$('#laden').classList.remove('hidden');
  konto=await sitzung();
  if(!konto)return zeigeAnmeldung();
  if(konto.art==='pages'&&konto.session.user?.user_metadata?.must_change_password)return zeigeAnmeldung(true);
  let r;
  try{r=await tuer('projekte')}catch(e){
    // in der iPhone-App gehört die Sitzung der App: nicht abmelden, einmal frisch von der App holen
    if(e.status===401&&BRUECKE&&konto.art==='office'){await office.auth.refreshSession().catch(()=>{});r=await tuer('projekte').catch(()=>null);
      if(!r){$('#laden').textContent='Die Anmeldung der App ist abgelaufen. Bitte die App neu öffnen.';return}}
    else if(e.status===401){try{await konto.client.auth.signOut({scope:'local'})}catch{}return zeigeAnmeldung()}
    else{$('#laden').textContent='Pages ist gerade nicht erreichbar. Bitte später neu laden.';return}
  }
  projekte=r.projekte||[];ohneSeite=r.ohne_seite||0;
  // Projekte, deren Seite noch auf der bisherigen Seite liegt (Bernried bis zur Übernahme): gleich dorthin, gleiche Anmeldung.
  if(!projekte.length&&ohneSeite&&konto.art==='pages'){location.replace('alt.html'+location.search+location.hash);return}
  const q=new URLSearchParams(location.search).get('projekt');let zuletzt=null;try{zuletzt=localStorage.getItem('tba-pages-projekt')}catch{}
  if(konto.art==='office'&&EINGEBETTET&&/^[0-9a-f-]{36}$/i.test(q||'')&&!projekte.some(p=>p.id===q))return ohneSeiteImOffice(q);
  if(!projekte.length){$('#laden').innerHTML=ohneSeite?'Ihre Projektseite ist noch auf der bisherigen Seite: <a class="lnk" href="alt.html">zur bisherigen Seite</a>.':'Für Ihren Zugang ist noch keine Projektseite freigegeben.';return}
  projektId=(projekte.find(p=>p.id===q)||projekte.find(p=>p.id===zuletzt)||projekte[0]).id;
  projektMenue();
  await laden();
}
// Ein Projekt im Office ohne Seite: die Projektleitung legt sie mit einem Klick an (Titel = Projektname, Kontakt des
// Büros wie bei den anderen Seiten); alles Weitere geschieht dann auf der Seite.
async function ohneSeiteImOffice(pid){
  let name='',darf=false,leitung='',dabei=true;
  // Anlegen darf, wer das Projekt leitet, und die Büroleitung; allen anderen sagt die Seite, wer es ist.
  try{
    const ich=konto.session.user.id,{data}=await office.from('office_projects').select('number,name,projektleiter_id').eq('id',pid).maybeSingle();name=data?.name||'';
    const {data:m}=await office.from('office_members').select('user_id,display_name,role').in('user_id',[ich,data?.projektleiter_id].filter(Boolean));
    // Ist das Projekt nicht zu lesen, bleibt der Knopf; ob es geht, entscheidet die Datenbank.
    darf=!data||data.projektleiter_id===ich||(m||[]).find(x=>x.user_id===ich)?.role==='admin';leitung=(m||[]).find(x=>x.user_id===data?.projektleiter_id)?.display_name||'';
    // Wer nicht im Team ist, sieht auch eine Seite nicht, die es gibt.
    if(!darf){const {data:t,error}=await office.from('office_project_members').select('user_id').eq('project_id',pid).eq('user_id',ich).limit(1);dabei=!!error||!!(t||[]).length}
  }catch{darf=true}
  if(!dabei){$('#laden').innerHTML=`<div class="card lesbar"><h2>${esc(name||'Pages')}</h2><p class="meta" style="margin-top:6px">Pages sieht das Projektteam. Die Projektleitung nimmt Sie ins Team auf${leitung?': '+esc(leitung):''}.</p></div>`;return}
  $('#laden').innerHTML=`<div class="card lesbar"><h2>Noch keine Seite in Pages</h2><p class="meta" style="margin-top:6px">${esc(name?name+': ':'')}Die Seite für Bauherrschaft und Fachplanung entsteht hier aus dem Office: Pläne, Bilder, Dokumente, Verlauf und Kontakt; Zugänge danach unter «Zugänge».</p>${darf?'<div class="row" style="margin-top:14px"><button type="button" class="b" id="seiteAnlegen">Seite anlegen</button></div><p class="fehler" id="seiteFehler"></p>':`<p class="meta" style="margin-top:10px">Die Seite legt die Projektleitung an${leitung?': '+esc(leitung):''}.</p>`}</div>`;
  if(!darf)return;
  $('#seiteAnlegen').onclick=async()=>{
    $('#seiteAnlegen').disabled=true;
    const vorlage=projekte[0]?await office.from('office_pages_seiten').select('kontakt').eq('project_id',projekte[0].id).maybeSingle().then(r=>r.data?.kontakt||{},()=>({})):{};
    const {error}=await office.from('office_pages_seiten').insert({project_id:pid,titel:name||'Projekt',kontakt:vorlage?.buero?{buero:vorlage.buero,personen:[]}:{}});
    if(error){$('#seiteAnlegen').disabled=false;$('#seiteFehler').textContent='Die Seite legt die Projektleitung an.';return}
    location.reload();
  };
}
// Mehrere Projekte nur, wenn die Person mehrere Zugänge hat; dann wählt man sie wie im Office oben in der Leiste.
const mehrereProjekte=()=>projekte.length+(ohneSeite?1:0)>1;
function projektMenue(){
  const m=mehrereProjekte();$('#projektKnopf').classList.toggle('wahl',m);$('#projektPfeil').classList.toggle('hidden',!m);
  $('#projektMenue').innerHTML=projekte.map(p=>`<button type="button" data-projekt="${esc(p.id)}" aria-current="${p.id===projektId}"><span class="projekt-chip" aria-hidden="true">${esc(kuerzel(p.titel))}</span><span>${esc(p.titel)}${p.ort||p.phase?`<br><span class="meta">${esc([p.ort,p.phase].filter(Boolean).join(' · '))}</span>`:''}</span></button>`).join('')+(ohneSeite?'<a href="alt.html">Weitere Projekte (bisherige Seite)</a>':'');
}
function menueZu(){$('#projektMenue').classList.add('hidden');$('#projektKnopf').setAttribute('aria-expanded','false');$('#leiste').classList.remove('mehr-offen');$('#mehrKnopf').setAttribute('aria-expanded','false')}
$('#projektKnopf').addEventListener('click',e=>{e.stopPropagation();if(!mehrereProjekte())return;const zu=$('#projektMenue').classList.toggle('hidden');$('#projektKnopf').setAttribute('aria-expanded',String(!zu))});
$('#mehrKnopf').addEventListener('click',e=>{e.stopPropagation();const auf=$('#leiste').classList.toggle('mehr-offen');$('#mehrKnopf').setAttribute('aria-expanded',String(auf))});
document.addEventListener('click',e=>{if(!e.target.closest('#projekt,#leisteUnten,#mehrKnopf'))menueZu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menueZu()});
async function laden(){
  // Wer inzwischen ein anderes Projekt gewählt hat, bekommt dessen Seite, nicht die spätere Antwort des vorigen (23.12.2026).
  const fuer=projektId;let neu=null;try{neu=await tuer('seite',{projekt:fuer})}catch(e){if(projektId!==fuer)return;$('#laden').classList.remove('hidden');$('#laden').textContent='Die Projektseite konnte nicht geladen werden.';return}
  if(projektId!==fuer)return;P=neu;
  try{localStorage.setItem('tba-pages-projekt',projektId)}catch{}
  ROH=P;if(!P.bearbeiten)bearb=false;anwenden();
  $('#laden').classList.add('hidden');$('#app').classList.remove('hidden');
  zeigen();void hausWo();
}

/* ---------- Vorschau: das Büro sieht die Seite so, wie Bauherrschaft oder Fachplanung sie sehen ---------- */
// Gleiche Regeln wie die Tür (supabase/functions/pages-tuer/logik.mjs), hier nur zum Ansehen; ausgeliefert wird nach den Regeln der Tür.
function alsSicht(roh,sicht){
  if(sicht==='buero')return roh;
  const b=roh.seite.bereiche||{},an=k=>NUR_EIN.includes(k)?b[k]===true:b[k]!==false;
  const frei=e=>e&&e.veroeffentlicht&&(sicht==='bauherr'?e.fuer_bauherr:e.fuer_fachplanung);
  const st=an('plaene')?roh.staende.filter(frei):[],ids=new Set(st.map(x=>x.id));
  const bereichVon=m=>m.art==='dokument'?'dokumente':m.art==='modell'?'modell':'bilder';
  return {...roh,sicht,bearbeiten:false,staende:st,
    plaene:roh.plaene.map(p=>({...p,indizes:p.indizes.filter(i=>ids.has(i.stand_id))})).filter(p=>p.indizes.length),
    medien:roh.medien.filter(m=>frei(m)&&an(bereichVon(m))&&(!m.stand_id||ids.has(m.stand_id))),
    verlauf:an('verlauf')?roh.verlauf.filter(frei):[],kosten:an('kosten')?roh.kosten.filter(frei):[],
    // Entscheidungen nur für die Bauherrschaft (die Fachplanung sieht keine), wie die Tür.
    entscheidungen:sicht==='bauherr'&&an('entscheidungen')?(roh.entscheidungen||[]).map(e=>an('spielraum')?e:{...e,spielraum:''}):[],
    // Fragen ebenso: die eigenen und die des Büros, ohne die zurückgenommenen; was noch nicht gestellt ist, bleibt im Büro.
    fragen:sicht==='bauherr'&&an('fragen')?(roh.fragen||[]).filter(f=>!f.zurueck_am):[],fragen_offen:[],
    // Den Planlauf sieht nur die Fachplanung, jede Disziplin ihren eigenen; die Vorschau zeigt alle.
    planlauf:sicht==='fachplanung'&&an('planlauf')?roh.planlauf||null:null,
    termine:an('termine')?termineFuer(roh.termine,sicht):null,terminplan:an('termine')?terminplanFuer(roh.terminplan,sicht):null,
    seite:{...roh.seite,kontakt:an('kontakt')?roh.seite.kontakt:{},startbilder:(roh.seite.startbilder||[]).filter(b=>frei(b)&&(!b.stand_id||ids.has(b.stand_id)))}};
}
// Wie termineAus in der Tür: Bauherrschaft Vorgänge «ag» und «bau», Fachplanung dazu «fach» und «arch»; Meilensteine immer.
const KATEGORIEN={bauherr:['ag','bau'],fachplanung:['fach','arch','ag','bau']};
function termineFuer(t,sicht){
  if(!t)return null;const v=(t.vorgaenge||[]).filter(x=>x.typ==='meilenstein'||(KATEGORIEN[sicht]||[]).includes(x.kategorie));
  return {...t,vorgaenge:v,gruppen:(t.gruppen||[]).filter(g=>v.some(x=>x.gruppe===g.id))};
}
// Derselbe Plan im Format des Office (terminplanAus in der Tür), für die Ansicht als Bauherrschaft oder Fachplanung gefiltert.
function terminplanFuer(t,sicht){
  if(!t)return null;const erlaubt=KATEGORIEN[sicht]||[];
  const tasks=(t.tasks||[]).filter(x=>x.type==='milestone'||erlaubt.includes(x.category)),ids=new Set(tasks.map(x=>String(x.id)));
  return {...t,tasks:tasks.map(x=>({...x,dependencies:(x.dependencies||[]).filter(d=>ids.has(String(d.pred)))})),groups:(t.groups||[]).filter(g=>tasks.some(x=>x.group===g.id))};
}
function anwenden(){P=alsSicht(ROH,ansichtAls);$('#alsBox').classList.toggle('hidden',ROH?.sicht!=='buero');$('#alsWahl').value=ansichtAls}
$('#alsWahl').addEventListener('change',e=>{ansichtAls=e.target.value;if(ansichtAls!=='buero')bearb=false;anwenden();zeigen()});

/* ---------- Ansichten ---------- */
const buero=()=>P?.sicht==='buero';
const edit=()=>bearb&&ansichtAls==='buero'&&P?.bearbeiten&&konto?.art==='office';
const medien=art=>(P?.medien||[]).filter(m=>art.includes(m.art));
function hat(v){
  if(!P)return false;const b=P.seite.bereiche||{};
  switch(v){
    case 'start':return true;
    case 'plaene':return P.plaene.length>0||edit();
    case 'modell':return medien(['modell']).length>0;
    case 'termine':return !!(P.terminplan?.tasks?.length||P.termine?.vorgaenge?.length);
    case 'entscheidungen':return (P.entscheidungen||[]).length>0||edit()&&b.entscheidungen===true;
    // Fragen kann die Bauherrschaft immer stellen, sobald der Bereich an ist; das Büro sieht ihn auch, um ihn vorzubereiten.
    case 'fragen':return P.sicht==='bauherr'?b.fragen===true:buero()?b.fragen===true||edit()||(P.fragen||[]).length>0:P.sicht!=='fachplanung'&&(P.fragen||[]).length>0;
    case 'planlauf':return !!P.planlauf&&(P.sicht==='fachplanung'||b.planlauf===true||edit()||P.planlauf.beitraege.length>0);
    case 'kosten':return P.kosten.length>0||edit()&&b.kosten===true;
    case 'verlauf':return P.verlauf.length>0||edit();
    case 'dokumente':return medien(['dokument']).length>0||edit();
    case 'bilder':return medien(['bild','video']).length>0||(P.seite.links||[]).length>0||edit();
    case 'kontakt':return !!(P.seite.kontakt?.buero||(P.seite.kontakt?.personen||[]).length);
    case 'zugaenge':return konto?.art==='office'&&ansichtAls==='buero';
  }
  return false;
}
// Was auf jemanden wartet: bei der Bauherrschaft Fragen des Büros und Entscheidungen ohne Wahl, beim Büro Fragen der Bauherrschaft.
function offen(v){
  if(v==='fragen')return (P.fragen||[]).filter(f=>!f.antwort&&!f.zurueck_am&&f.an===(P.sicht==='bauherr'?'bauherr':'buero')).length;
  // Beim Büro, was im Austausch wartet; bei der Fachplanung, was in zwei Wochen fällig oder schon überfällig ist, und ein Planstand ohne ihr Urteil.
  if(v==='planlauf'){const x=P.planlauf;if(!x)return 0;if(buero())return x.beitraege.filter(b=>b.status==='da').length;const bald=new Date(Date.now()+14*864e5).toISOString().slice(0,10);return x.offen.filter(o=>!o.da&&!o.geschickt&&o.bis&&o.bis<=bald).length+(x.pruefen?1:0)}
  return v==='entscheidungen'&&P.sicht==='bauherr'?(P.entscheidungen||[]).filter(e=>!e.wahl?.aktuell).length:0;
}
function aktuell(){const h=location.hash.slice(1);return VIEWS.some(v=>v[0]===h)&&hat(h)?h:'start'}
function zeigen(){
  if(!P)return;const cur=aktuell();
  const s=P.seite,zeile=[s.ort,s.phase].filter(Boolean).join(' · ');
  $('#projektName').textContent=s.titel;$('#projektZeile').textContent=zeile;$('#projektChip').textContent=kuerzel(s.titel);$('#projektKnopf').title=s.titel;
  $('#untenProjekt').innerHTML=`<b>${esc(s.titel)}</b>${esc(zeile)}`;
  document.title=s.titel+' · Pages';
  $('#bearbBtn').classList.toggle('hidden',!(P.bearbeiten&&konto?.art==='office'&&ansichtAls==='buero'));$('#bearbBtn').setAttribute('aria-pressed',String(bearb));
  $('#neuFenster').classList.toggle('hidden',!EINGEBETTET||BRUECKE);$('#neuFenster').href='./?projekt='+encodeURIComponent(projektId);
  $('#abmelden').classList.toggle('hidden',EINGEBETTET||(BRUECKE&&konto?.art==='office'));
  document.body.classList.toggle('auf-start',cur==='start');document.body.classList.toggle('buero-konto',konto?.art==='office');
  $('#tabs').innerHTML=VIEWS.filter(v=>hat(v[0])).map(v=>{const n=offen(v[0]);return `<a class="nav-item" href="#${v[0]}" title="${v[1]}${n?', '+n+' offen':''}" ${v[0]===cur?'aria-current="page"':''}><span class="nav-icon">${ICON[v[0]]||''}</span><span class="nav-label">${v[1]}</span>${n?`<span class="nav-zahl" aria-label="${n} offen">${n}</span>`:''}</a>`}).join('');
  VIEWS.forEach(v=>$('#v-'+v[0]).classList.toggle('hidden',v[0]!==cur));
  if(cur!=='start'){LAUF?.stop();LAUF=null}
  navPasst();
  R[cur]?.();
}
// Reicht der Platz in der Kopfleiste nicht, weichen zuerst Ort und Phase neben dem Projekt (sie stehen im Menü der Projekte): Wörter sind im
// Menü mehr wert (23.12.2026). Reicht es dann immer noch nicht (das Büro hat mehr Bereiche und Werkzeuge), zeigt sie nur die Symbole; der
// Name steht im Titel jedes Bereichs. Am Telefon wischt man durch die Bereiche wie bisher.
function navPasst(){
  const n=$('#tabs');if(!n)return;const l=n.closest('.leiste');n.classList.remove('kompakt');l?.classList.remove('eng','kurz');
  if(matchMedia('(max-width:949px)').matches){
    // Der gewählte Bereich steht ganz im Bild, nicht halb hinter dem Rand; daneben ist zu sehen, dass es weitergeht.
    const a=n.querySelector('[aria-current=page]');if(a&&n.scrollWidth>n.clientWidth+1){const r=a.getBoundingClientRect(),w=n.getBoundingClientRect();n.scrollLeft+=r.left-w.left-(w.width-r.width)/2}
    return;
  }
  if(n.scrollWidth>n.clientWidth+1)l?.classList.add('kurz');
  if(n.scrollWidth>n.clientWidth+1){n.classList.add('kompakt');l?.classList.remove('kurz')}
  // Reichen auch die Symbole nicht (Büro bei rund 1000 px: Bilder, Kontakt und Zugänge lagen unerreichbar hinter dem Rand),
  // wird das Projekt links schmaler; Ort und Phase stehen im Menü der Projekte (21.12.2026).
  if(n.scrollWidth>n.clientWidth+1)l?.classList.add('eng');
}
addEventListener('resize',()=>{clearTimeout(navPasst.t);navPasst.t=setTimeout(navPasst,120)});
addEventListener('hashchange',()=>{menueZu();zeigen();scrollTo(0,0)});
$('#bearbBtn').addEventListener('click',()=>{bearb=!bearb;zeigen()});

const R={};
const schalter=(tab,e)=>edit()?`<div class="schalter"><label><input type="checkbox" data-s="${tab}|${e.id}|veroeffentlicht" ${e.veroeffentlicht?'checked':''}> veröffentlicht</label><label><input type="checkbox" data-s="${tab}|${e.id}|fuer_bauherr" ${e.fuer_bauherr?'checked':''}> Bauherrschaft</label><label><input type="checkbox" data-s="${tab}|${e.id}|fuer_fachplanung" ${e.fuer_fachplanung?'checked':''}> Fachplanung</label></div>`:'';
const nichtVeroeffentlicht=e=>edit()&&e.veroeffentlicht===false?' <span class="chip at">nicht veröffentlicht</span>':'';

// Kopf eines Bereichs (Gari, 21.12.2026: «no quiero espacio desperdiciado … con el título de arriba basta. Hazlo todo más
// minimalista»): der Name steht nur oben im Menü; hier höchstens eine Zeile mit Hinweis und Werkzeugen. Die Überschrift bleibt
// für Vorleseprogramme. «hinweis» und «rechts» kommen schon als HTML.
function kopf(v,titel,hinweis='',rechts=''){
  return `<h1 class="nur-vorlesen">${esc(titel)}</h1>`+(hinweis||rechts?`<div class="werkzeuge">${hinweis?`<p class="hinweis">${hinweis}</p>`:''}${rechts?`<div class="sk-rechts">${rechts}</div>`:''}</div>`:'');
}

/* Bildwand wie die Vorlage «Vernissage» (Gari, 21.12.2026: «puede ser hasta un Landingpage muy cool mezclando imágenes y
   planos e inclusive video»): Bilder, Filme und Pläne nebeneinander an einer Wand, ohne Verzerrung, nummeriert [01], seitwärts
   mit Mausrad, Ziehen oder Pfeiltasten; unten der Titel des Stücks und der Fortschritt. Am Telefon untereinander. */
// Läuft diese Wand seitwärts? Am großen Bildschirm jede; am Telefon nur der Start (Bildstrecke), die Bilder stehen untereinander.
const bahnQuer=bahn=>!!bahn&&getComputedStyle(bahn).flexDirection!=='column';
function wand(l,id){
  if(!l.length)return '';
  return `<div class="wand" id="${id}"><div class="wand-bahn" tabindex="0" role="region" aria-label="Seitwärts blättern mit Mausrad, Ziehen oder Pfeiltasten">${l.map((e,i)=>{
    const nr='['+String(i+1).padStart(2,'0')+']';
    return `<figure class="wand-stueck art-${e.art}" data-titel="${esc(nr+' '+e.titel+(e.unter?' · '+e.unter:''))}"><button type="button" class="wand-bild" ${e.attr} aria-label="${esc(e.titel)}">${e.art==='video'&&e.film?`<video class="folie" muted playsinline preload="${i===0?'auto':'metadata'}" poster="${esc(e.bild)}" src="${esc(e.film)}" aria-hidden="true"></video>`:`<img${e.folie?' class="folie"':''} src="${esc(e.bild)}" alt="" loading="${i<5?'eager':'lazy'}" draggable="false">`}${e.art==='video'?'<span class="play"><span></span></span>':''}</button><figcaption><span class="nr">${nr}</span> ${esc(e.titel)}${e.unter?` <span class="meta">· ${esc(e.unter)}</span>`:''}</figcaption></figure>`}).join('')}</div>
    <div class="wand-fuss"><span class="wand-titel" aria-hidden="true"></span><span class="wand-fortschritt" aria-hidden="true"><span class="wand-balken"></span></span><span class="wand-zaehler" aria-hidden="true"></span></div></div>`;
}
function wandBinden(w){
  const bahn=w?.querySelector('.wand-bahn');if(!bahn)return;
  const stuecke=[...bahn.querySelectorAll('.wand-stueck')],titel=w.querySelector('.wand-titel'),zaehler=w.querySelector('.wand-zaehler'),balken=w.querySelector('.wand-balken');
  const melden=()=>{
    const r=bahn.getBoundingClientRect();let best=0,bd=Infinity;
    stuecke.forEach((x,i)=>{const b=x.getBoundingClientRect();if(b.right<r.left+40)return;const d=Math.abs(b.left-r.left);if(d<bd){bd=d;best=i}});
    if(titel)titel.textContent=stuecke[best]?.dataset.titel||'';
    if(zaehler)zaehler.textContent=String(best+1).padStart(2,'0')+' / '+String(stuecke.length).padStart(2,'0');
    const max=bahn.scrollWidth-bahn.clientWidth;if(balken)balken.style.transform=`scaleX(${max>0?Math.max(.04,bahn.scrollLeft/max).toFixed(3):1})`;
  };
  let raf=0;bahn.addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;melden()})},{passive:true});
  // Mausrad senkrecht → seitwärts, solange die Wand noch weiter kann; dann scrollt die Seite.
  bahn.addEventListener('wheel',e=>{if(!bahnQuer(bahn)||Math.abs(e.deltaY)<=Math.abs(e.deltaX))return;const max=bahn.scrollWidth-bahn.clientWidth,v=bahn.scrollLeft;
    if((e.deltaY>0&&v>=max-1)||(e.deltaY<0&&v<=0))return;e.preventDefault();bahn.scrollLeft+=e.deltaY},{passive:false});
  // Ziehen mit der Maus; ein Klick ohne Ziehen öffnet das Stück.
  let zug=null,gezogen=false;
  bahn.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0||!bahnQuer(bahn))return;zug={x:e.clientX,s:bahn.scrollLeft,id:e.pointerId};gezogen=false});
  bahn.addEventListener('pointermove',e=>{if(!zug||e.pointerId!==zug.id)return;const dx=e.clientX-zug.x;
    if(!gezogen&&Math.abs(dx)>5){gezogen=true;bahn.setPointerCapture(e.pointerId);bahn.classList.add('zieht')}if(gezogen)bahn.scrollLeft=zug.s-dx});
  const los=()=>{zug=null;bahn.classList.remove('zieht')};bahn.addEventListener('pointerup',los);bahn.addEventListener('pointercancel',los);
  bahn.addEventListener('click',e=>{if(gezogen){gezogen=false;e.stopPropagation();e.preventDefault()}},true);
  bahn.addEventListener('keydown',e=>{if(!bahnQuer(bahn)||(e.key!=='ArrowRight'&&e.key!=='ArrowLeft'))return;e.preventDefault();e.stopPropagation();
    bahn.scrollBy({left:(e.key==='ArrowRight'?1:-1)*bahn.clientWidth*.6,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})});
  // Wie in der Vorlage: jedes Stück erscheint, sobald es geladen ist.
  const format=i=>i.classList.toggle('hoch',i.naturalHeight>i.naturalWidth);
  bahn.querySelectorAll('img').forEach(i=>{if(i.complete&&i.naturalWidth){i.classList.add('da');format(i)}else i.addEventListener('load',()=>{i.classList.add('da');format(i);melden()},{once:true});
    i.addEventListener('error',()=>i.classList.add('da'),{once:true})});
  bahn.querySelectorAll('video').forEach(v=>{const da=()=>{v.classList.add('da');melden()};if(v.readyState>=2)da();else{v.addEventListener('loadeddata',da,{once:true});v.addEventListener('error',da,{once:true})}});
  melden();
}

/* Der Start läuft von selbst (Gari, 21.12.2026: «que cada cierta cantidad de segundos se vayan cambiando … lo puede dejar
   correr»; «que no le tenga que picar al botón de play, sino que esté corriendo por default el film»): der Film läuft stumm bis
   zum Ende, danach jedes Bild 6 Sekunden, am Ende wieder von vorn. Ziehen, Rad, Tasten oder ein Klick halten an; nach
   12 Sekunden ohne Bedienung läuft es weiter. «Pause» hält an, bis man «Abspielen» drückt. Bei «Bewegung reduzieren», im
   Datensparmodus und im Bearbeiten läuft nichts von selbst. Am Telefon stehen die Stücke untereinander: dort läuft nur der
   Film, stumm und in Schleife, solange er zu sehen ist. Mit Ton: Klick auf den Film. */
const LAUF_BILD=6000,LAUF_RUHE=12000;
let LAUF=null;
function startLauf(w){
  LAUF?.stop();LAUF=null;
  const bahn=w?.querySelector('.wand-bahn');if(!bahn)return;
  const stuecke=[...bahn.querySelectorAll('.wand-stueck')],filme=[...bahn.querySelectorAll('video')];
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches||navigator.connection?.saveData===true||edit();
  const quer=bahnQuer(bahn),glatt=still?'auto':'smooth';
  let idx=0,timer=0,ruheTimer=0,angehalten=false,ruht=false,aus=false,imBild=true;
  const offen=()=>!!document.querySelector('dialog[open]');
  const zuSehen=()=>w.isConnected&&!$('#v-start').classList.contains('hidden')&&!document.hidden;
  const laeuft=()=>!aus&&quer&&!still&&!angehalten&&!ruht&&imBild&&zuSehen()&&!offen()&&stuecke.length>0;
  // blockiert: der Browser spielt nicht von selbst ab (Safari «Nie automatisch abspielen», iPad im Stromsparmodus)
  const spiel=(v,blockiert)=>{v.muted=true;const p=v.play();if(p?.catch)p.catch(()=>blockiert?.())};
  const anzeigen=v=>v.closest('.wand-stueck')?.classList.toggle('laeuft',!v.paused);
  filme.forEach(v=>{v.addEventListener('playing',()=>anzeigen(v));v.addEventListener('pause',()=>anzeigen(v));
    v.addEventListener('ended',()=>{if(laeuft()&&stuecke[idx]?.contains(v))weiter()});
    v.addEventListener('error',()=>{if(laeuft()&&stuecke[idx]?.contains(v))alsBild()})});
  // Am Telefon und bei nur einem Stück: der Film in Schleife, solange er zu sehen ist.
  const schleife=!quer||stuecke.length===1;
  filme.forEach(v=>{v.loop=schleife});
  const io=new IntersectionObserver(es=>{for(const e of es){const v=e.target;
    if(!e.isIntersecting){v.pause();continue}
    if(still)continue;
    if(schleife&&zuSehen()&&!offen())spiel(v)}},{threshold:.5});
  filme.forEach(v=>io.observe(v));
  // Am Telefon kann man die Strecke nach oben aus dem Bild scrollen (zum Menü): dann ruht der Lauf und geht weiter, sobald
  // sie wieder zu sehen ist.
  const imBildIo=new IntersectionObserver(es=>{const e=es[es.length-1];const vorher=imBild;imBild=e.isIntersecting;
    if(!imBild){clearTimeout(timer);filme.forEach(v=>v.pause())}else if(!vorher){idx=sichtbar();takt()}},{threshold:.35});
  imBildIo.observe(bahn);
  const sichtbar=()=>{const r=bahn.getBoundingClientRect();let best=0,bd=Infinity;
    stuecke.forEach((x,i)=>{const b=x.getBoundingClientRect();const d=Math.abs(b.left-r.left);if(d<bd){bd=d;best=i}});return best};
  const geheZu=i=>{idx=i;const max=bahn.scrollWidth-bahn.clientWidth;
    bahn.scrollTo({left:Math.max(0,Math.min(stuecke[i].offsetLeft-stuecke[0].offsetLeft,max)),behavior:glatt})};
  function takt(){
    clearTimeout(timer);if(!laeuft()||schleife)return;
    const v=stuecke[idx]?.querySelector('video');
    filme.forEach(f=>{if(f!==v&&!f.paused)f.pause()});
    if(v){if(v.ended||v.currentTime>0&&v.paused)v.currentTime=0;spiel(v,alsBild);
      // Sicherung, falls «ended» ausbleibt (Netz): höchstens Länge des Films und eine Minute.
      const d=Number.isFinite(v.duration)&&v.duration>0?v.duration:120;timer=setTimeout(weiter,(d+60)*1000)}
    else timer=setTimeout(weiter,LAUF_BILD);
  }
  function weiter(){if(!laeuft())return;geheZu((idx+1)%stuecke.length);takt()}
  // Spielt der Film nicht (blockiert oder Fehler), steht er wie ein Bild da: das Standbild, nach 6 Sekunden das nächste Stück.
  function alsBild(){if(!laeuft())return;clearTimeout(timer);timer=setTimeout(weiter,LAUF_BILD)}
  const bedient=()=>{if(aus||!quer||still)return;ruht=true;clearTimeout(timer);clearTimeout(ruheTimer);
    ruheTimer=setTimeout(()=>{ruht=false;idx=sichtbar();takt()},LAUF_RUHE)};
  const evt=['pointerdown','wheel','keydown','touchstart'];
  evt.forEach(t=>bahn.addEventListener(t,bedient,{passive:true}));
  const sichtWechsel=()=>{if(document.hidden){clearTimeout(timer);filme.forEach(v=>v.pause())}else takt()};
  document.addEventListener('visibilitychange',sichtWechsel);
  const dialogZu=()=>{if(!aus)setTimeout(takt,300)};
  document.querySelectorAll('dialog').forEach(d=>d.addEventListener('close',dialogZu));
  // Knopf «Pause» / «Abspielen» (nur am großen Bildschirm, wo es läuft)
  let knopf=null;
  if(quer&&!still&&stuecke.length>1){
    knopf=document.createElement('button');knopf.type='button';knopf.className='wand-lauf';knopf.setAttribute('aria-pressed','false');knopf.textContent='Pause';
    knopf.addEventListener('click',()=>{angehalten=!angehalten;knopf.textContent=angehalten?'Abspielen':'Pause';knopf.setAttribute('aria-pressed',String(angehalten));
      if(angehalten){clearTimeout(timer);clearTimeout(ruheTimer);ruht=false;filme.forEach(v=>v.pause())}else{idx=sichtbar();takt()}});
    w.querySelector('.wand-fuss')?.append(knopf);
  }
  LAUF={stop(){aus=true;clearTimeout(timer);clearTimeout(ruheTimer);io.disconnect();imBildIo.disconnect();filme.forEach(v=>v.pause());
    evt.forEach(t=>bahn.removeEventListener(t,bedient));document.removeEventListener('visibilitychange',sichtWechsel);
    document.querySelectorAll('dialog').forEach(d=>d.removeEventListener('close',dialogZu));knopf?.remove()},
    weiter:()=>takt()};
  takt();
}

// Start (Gari, 21.12.2026, nach der Vorlage «Vernissage»: «solo las imágenes en limpio»): nur die Wand. Zuerst der Film,
// der von selbst und stumm läuft, dann die Startbilder (im Bearbeiten gewählt). Keine Pläne (Gari, 21.12.2026: «en el
// Landing solo quiero Visualisierungen (y el vídeo) pero no quiero Grundrisse ni planos de ningún tipo»). Was die Person
// sehen darf, entscheidet wie bisher die Tür; hier wird nur angeordnet.
let START=[];
function startStuecke(){
  const s=P.seite,l=[];
  if(hat('bilder'))for(const m of medien(['video']))if(m.vorschau||m.klein)l.push({art:'video',id:m.id,bild:m.vorschau||m.klein,film:m.url||'',titel:m.titel,unter:'Film'});
  const sb=(s.startbilder||[]).filter(x=>x.bild);
  if(!sb.length&&!l.length&&s.titelbild)sb.push({id:'titelbild',titel:s.titel,bild:s.titelbild});
  for(const b of sb)l.push({art:'bild',id:b.id,bild:b.bild,titel:b.titel||s.titel,unter:'',folie:true});
  return l.slice(0,30).map((e,i)=>({...e,attr:`data-stueck="${i}"`}));
}
R.start=()=>{
  const s=P.seite,b=$('#buehne');
  $('#startWerkzeug').classList.toggle('hidden',!edit());
  // Am Telefon (Gari, 17.12.2026: «el Landing no se ve bien para el cel»; 21.12.2026: «solo aparece una imagen arriba y
  // después la lista del menú y abajo de esa lista las demás imágenes, no está tan chic así»): oben eine Bildstrecke mit allen
  // Stücken, die wie am großen Bildschirm von selbst läuft, darunter der Name des Projekts und das Menü als Liste.
  // Mit mehreren Projekten (eine Bauherrschaft mit zwei Seiten, 18.12.2026) stehen die anderen darunter, zum Wechseln.
  // Nur für Zugänge von Pages: das Büro sieht alle Seiten, das gehört weder in die «Ansicht» als Bauherrschaft noch in den
  // Reiter des Office (Gari, 18.12.2026: «con vista tipo Bauherren … me aparece también … Bernried, ¿por qué?»).
  const andere=konto?.art==='pages'?projekte.filter(p=>p.id!==projektId):[];
  const zeile=[s.ort,s.phase].filter(Boolean).join(' · ');
  $('#startInfo').innerHTML=`<h1>${esc(s.titel)}</h1>${zeile?`<p class="meta">${esc(zeile)}</p>`:''}
    <nav class="start-menue" aria-label="Bereiche">${VIEWS.filter(v=>v[0]!=='start'&&hat(v[0])).map(v=>`<a href="#${v[0]}"><span class="nav-icon">${ICON[v[0]]||''}</span><span>${v[1]}</span><span class="pfeil" aria-hidden="true">›</span></a>`).join('')}</nav>
    ${andere.length?`<p class="start-weitere">Weitere Projekte</p><div class="start-menue">${andere.map(p=>`<button type="button" data-projekt="${esc(p.id)}"><span class="projekt-chip" aria-hidden="true">${esc(kuerzel(p.titel))}</span><span class="start-projekt"><b>${esc(p.titel)}</b><span class="meta">${esc([p.ort,p.phase].filter(Boolean).join(' · '))}</span></span><span class="pfeil" aria-hidden="true">›</span></button>`).join('')}</div>`:''}`;
  START=startStuecke();
  if(!START.length){b.className='buehne leer';
    b.innerHTML=`<div><b>${esc(s.titel)}</b>${edit()?'<p class="meta" style="margin-top:12px">Noch kein Startbild. Mit «Startbilder wählen» die Visualisierungen aus «Bilder» wählen; ein Film steht von selbst am Anfang.</p>':''}</div>`;return}
  b.className='buehne';b.innerHTML=wand(START,'startWand');wandBinden($('#startWand'));startLauf($('#startWand'));
};
function startStueck(i){
  const e=START[i];if(!e)return;
  if(e.art==='video'){const v=$('#startWand')?.querySelector(`[data-stueck="${i}"] video`);const ab=v?.currentTime||0;v?.pause();return zeigeFilm(e.id,ab)}
  const l=START.filter(x=>x.art!=='video');
  vollbild(l.map(x=>({titel:x.titel,meta:'',bild:x.bild,knoepfe:x.id!=='titelbild'?[['Original laden',()=>datei('medium',x.id,'laden')]]:[]})),Math.max(0,l.indexOf(e)));
}

/* Pläne */
function standVon(id){return P.staende.find(s=>s.id===id)}
const standZeit=s=>s?.datum?Date.parse(s.datum):0;
function fassung(plan,stand){
  // die neueste Fassung bis zu diesem Planstand (Pläne, die sich nicht geändert haben, bleiben in ihrer letzten Fassung)
  const bis=standZeit(stand);let beste=null;
  for(const i of plan.indizes){const s=standVon(i.stand_id);if(!s)continue;if(standZeit(s)<=bis&&(!beste||standZeit(s)>=standZeit(standVon(beste.stand_id))))beste=i}
  return beste;
}
let planSicht=[];
R.plaene=()=>{
  if(!Z.stand||!standVon(Z.stand))Z.stand=P.staende[0]?.id||null;
  const stand=standVon(Z.stand);
  $('#standWahl').innerHTML=P.staende.map(s=>`<option value="${s.id}">${esc(s.titel)} · ${esc(STAND_ART[s.art]||'')}${s.datum?' · '+datum(s.datum):''}</option>`).join('')||'<option>Noch kein Planstand</option>';
  if(stand)$('#standWahl').value=stand.id;
  $('#standInfo').innerHTML=(stand?.notiz?`<p class="meta">${esc(stand.notiz)}</p>`:'')+(stand&&edit()?`<div class="bearbeiten stand-leiste"><b>${esc(stand.titel)}</b>${nichtVeroeffentlicht(stand)}${schalter('office_pages_staende',stand)}<span class="row"><button data-aktion="austausch">Neuen Stand ausgeben</button><button data-aktion="plaene-hoch">Pläne hochladen</button><button data-aktion="stand-ausgabe">In die Liste «Ausgaben»</button><button data-aktion="stand-neu">Planstand ohne Ausgabe</button><button data-loeschen="office_pages_staende|${stand.id}">Planstand löschen</button></span></div>`:'')+(!stand&&edit()?`<div class="bearbeiten"><span class="row"><button class="b" data-aktion="austausch">Ersten Stand ausgeben</button><button data-aktion="stand-neu">Planstand ohne Ausgabe</button></span></div>`:'');
  const q=norm($('#planSuche').value);
  const zeilen=P.plaene.map(p=>({p,f:stand?fassung(p,stand):null})).filter(x=>x.f&&(!q||norm((x.p.nummer||'')+' '+x.p.titel).includes(q)));
  const gr=Object.keys(GRUPPEN).filter(g=>zeilen.some(x=>x.p.gruppe===g));
  if(Z.gruppe!=='alle'&&!gr.includes(Z.gruppe))Z.gruppe='alle';
  // Gruppen als Pillen mit Anzahl (statt einer Auswahlliste)
  $('#gruppeWahl').innerHTML=[['alle','Alle Pläne',zeilen.length],...gr.map(g=>[g,GRUPPEN[g],zeilen.filter(x=>x.p.gruppe===g).length])].map(([g,t,n])=>`<button type="button" data-gruppe="${g}" aria-pressed="${g===Z.gruppe}">${esc(t)}<span class="anz">${n}</span></button>`).join('');
  $('#gruppeWahl').classList.toggle('hidden',gr.length<2);
  // Gruppen hintereinander wie in der Übersicht, sonst stand «Lage» in der Liste zweimal (21.12.2026, mit echten Plänen).
  const gi=g=>{const i=gr.indexOf(g);return i<0?gr.length:i};
  planSicht=zeilen.filter(x=>Z.gruppe==='alle'||x.p.gruppe===Z.gruppe).map((x,i)=>({x,i})).sort((a,b)=>gi(a.x.p.gruppe)-gi(b.x.p.gruppe)||a.i-b.i).map(o=>o.x);
  if(!planSicht.some(x=>x.p.id===Z.plan))Z.plan=planSicht[0]?.p.id||null;
  const s=Z.plaeneSicht;
  $$('[data-plansicht]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.plansicht===s)));
  $('#v-plaene').classList.toggle('einzeln',s==='einzeln');
  $('#planUebersicht').classList.toggle('hidden',s!=='uebersicht');$('#planTabelle').classList.toggle('hidden',s!=='liste');$('#planEinzeln').classList.toggle('hidden',s!=='einzeln');
  const gruppiert=Z.gruppe==='alle'&&gr.length>1;
  if(s==='uebersicht')planUebersicht(gr,gruppiert);else if(s==='liste')planTabelle(gruppiert);else{planListe(gr);planDetail()}
};
const planMeta=(p,f)=>{const alt=f.stand_id!==Z.stand;return [p.massstab,f.index_bez?'Index '+f.index_bez:'',alt?'unverändert seit '+datum(standVon(f.stand_id)?.datum):''].filter(Boolean)};
// Übersicht (Gari, 21.12.2026: wie früher in Bernried alle Pläne untereinander, nicht nur ein Plan wie in einer Präsentation):
// je Gruppe ein Raster, jeder Plan auf hellem Grund; ein Klick öffnet ihn einzeln.
function planUebersicht(gr,gruppiert){
  const karte=({p,f})=>`<button type="button" class="pl-karte" data-plan-oeffnen="${p.id}"><span class="pl-matte"><img src="${esc(f.vorschau||f.klein||'')}" alt="" loading="lazy"></span><span class="pl-unter">${p.nummer?`<span class="nr">${esc(p.nummer)}</span>`:''}<b>${esc(p.titel)}</b><span class="meta">${planMeta(p,f).map(esc).join(' · ')}</span></span></button>`;
  let h='';
  if(!planSicht.length)h='<p class="leer">Keine Pläne in diesem Planstand.</p>';
  else if(gruppiert)for(const g of gr){const l=planSicht.filter(x=>x.p.gruppe===g);h+=`<section class="abschnitt"><h2>${esc(GRUPPEN[g])}<span class="anz">${l.length}</span></h2><div class="pl-raster">${l.map(karte).join('')}</div></section>`}
  else h=`<div class="pl-raster">${planSicht.map(karte).join('')}</div>`;
  $('#planUebersicht').innerHTML=h;
}
// Liste wie Planfred (Gari, 21.12.2026: «se me hace práctica»): Nummer, Plan, Maßstab, Index, Stand, Datum, Fassungen; rechts
// die Vorschau mit der Indexfolge des Plans. Ein Klick wählt, ein Doppelklick (am Telefon ein Klick) öffnet einzeln.
function planTabelle(gruppiert){
  if(!planSicht.length){$('#planTabelle').innerHTML='<p class="leer">Keine Pläne in diesem Planstand.</p>';return}
  // Spalten ohne Inhalt fallen weg: eine Präsentation hat weder Plannummern noch Index (21.12.2026, mit echten Plänen).
  const mitNr=planSicht.some(x=>x.p.nummer),mitIdx=planSicht.some(x=>x.f.index_bez),spalten=6+mitNr+mitIdx;
  let rows='',letzte=null;
  for(const {p,f} of planSicht){
    if(gruppiert&&p.gruppe!==letzte){rows+=`<tr class="gr"><td colspan="${spalten}">${esc(GRUPPEN[p.gruppe]||'')}</td></tr>`;letzte=p.gruppe}
    const st=standVon(f.stand_id),alt=f.stand_id!==Z.stand;
    rows+=`<tr data-plan-wahl="${p.id}" aria-selected="${p.id===Z.plan}" tabindex="0">${mitNr?`<td class="nr">${esc(p.nummer||'–')}</td>`:''}<td class="ti">${esc(p.titel)}</td><td class="mst z">${esc(p.massstab||'')}</td>${mitIdx?`<td class="z"><span class="idx${f.index_bez?'':' leer'}">${esc(f.index_bez||'–')}</span></td>`:''}<td class="stand">${esc(STAND_ART[st?.art]||'')}${alt?'<br><span class="meta">unverändert</span>':''}</td><td class="z">${st?.datum?datum(st.datum):''}</td><td class="fs z">${p.indizes.length}</td><td class="akt"><button type="button" data-datei="plan|${f.id}|oeffnen">PDF</button></td></tr>`;
  }
  const x=planSicht.find(x=>x.p.id===Z.plan)||planSicht[0];
  $('#planTabelle').innerHTML=`<div class="scroll"><table class="pl-tab"><thead><tr>${mitNr?'<th>Nr.</th>':''}<th>Plan</th><th class="mst">Maßstab</th>${mitIdx?'<th>Index</th>':''}<th class="stand">Stand</th><th>Datum</th><th class="fs">Fassungen</th><th></th></tr></thead><tbody>${rows}</tbody></table></div><div class="pl-vorschau" id="planVorschau">${x?vorschauHtml(x):''}</div>`;
}
function vorschauHtml({p,f}){
  const folge=[...p.indizes].sort((a,b)=>standZeit(standVon(b.stand_id))-standZeit(standVon(a.stand_id)));
  return `<button type="button" class="pl-karte" data-plan-oeffnen="${p.id}" title="Einzeln ansehen"><span class="pl-matte"><img src="${esc(f.vorschau||f.klein||'')}" alt="${esc(p.titel)}"></span></button>
    <div><span class="zeile-klein">${esc(p.nummer||GRUPPEN[p.gruppe]||'')}</span><h3>${esc(p.titel)}</h3><p class="meta">${planMeta(p,f).map(esc).join(' · ')}</p></div>
    <ol class="pl-folge" aria-label="Indexfolge">${folge.map(j=>{const s=standVon(j.stand_id);return `<li aria-current="${j.id===f.id}"><span class="idx">${esc(j.index_bez||'–')}</span><span>${esc([STAND_ART[s?.art],s?.titel].filter(Boolean).join(' · '))}</span><span class="meta">${s?.datum?datum(s.datum):''}</span></li>`}).join('')}</ol>
    <div class="row"><button type="button" class="b" data-datei="plan|${f.id}|oeffnen">PDF öffnen</button><button type="button" data-datei="plan|${f.id}|laden">PDF laden</button><button type="button" data-plan-oeffnen="${p.id}">Einzeln ansehen</button></div>`;
}
function planWaehlen(id){
  Z.plan=id;Z.vgl=false;
  if(!matchMedia('(min-width:1100px)').matches){planOeffnen(id);return}
  $$('#planTabelle tr[data-plan-wahl]').forEach(r=>r.setAttribute('aria-selected',String(r.dataset.planWahl===id)));
  const x=planSicht.find(x=>x.p.id===id),v=$('#planVorschau');if(v&&x)v.innerHTML=vorschauHtml(x);
}
function planOeffnen(id){Z.plan=id;Z.vgl=false;Z.plaeneSicht='einzeln';merken('tba-pages-plansicht','einzeln');R.plaene();$('#v-plaene').scrollIntoView({block:'start'})}
// Einzeln: wie die Mustermappe, schmale Leiste der Pläne, der Plan groß.
function planListe(gr){
  let html='',letzte='';
  for(const {p,f} of planSicht){
    if(p.gruppe!==letzte&&Z.gruppe==='alle'&&gr.length>1){html+=`<p class="pl-gruppe">${GRUPPEN[p.gruppe]||''}</p>`;letzte=p.gruppe}
    html+=`<button class="pl-eintrag" type="button" data-plan="${p.id}" aria-current="${p.id===Z.plan}"><img src="${esc(f.klein||f.vorschau||'')}" alt="" loading="lazy"><span class="ti">${esc(p.titel)}</span><span class="meta">${planMeta(p,f).map(esc).join(' · ')}</span></button>`;
  }
  $('#planListe').innerHTML=html||'<p class="meta" style="padding:8px">Keine Pläne in diesem Planstand.</p>';
}
function planDetail(){
  const box=$('#planDetail'),i=planSicht.findIndex(x=>x.p.id===Z.plan),x=planSicht[i];
  if(!x){box.innerHTML='';return}
  const {p,f}=x,st=standVon(f.stand_id);
  const mitBild=p.indizes.filter(j=>j.vorschau),vergleichbar=mitBild.length>1;
  const angaben=[p.nummer,p.massstab,f.index_bez?'Index '+f.index_bez:'',[STAND_ART[st?.art]||'',st?.datum?datum(st.datum):''].filter(Boolean).join(' vom ')].filter(Boolean);
  let buehne=`<div class="pl-buehne"><img src="${esc(f.vorschau||f.klein||'')}" alt="${esc(p.titel)}" data-vollbild title="Vollbild mit Zoom"></div>`,regler='';
  if(Z.vgl&&vergleichbar){
    const neu=f.vorschau?f:mitBild[mitBild.length-1],alt=[...mitBild].reverse().find(j=>j.id!==neu.id&&standZeit(standVon(j.stand_id))<=standZeit(standVon(neu.stand_id)))||mitBild[0];
    buehne=`<div class="pl-buehne"><div class="vgl"><img src="${esc(alt.vorschau)}" alt="Ältere Fassung"><img id="vglOben" src="${esc(neu.vorschau)}" alt="Neuere Fassung" style="mix-blend-mode:difference;opacity:1"></div></div>`;
    regler=`<div class="row" style="margin-top:10px"><label class="meta row" style="gap:8px">Überblenden <input type="range" id="vglRegler" min="0" max="100" value="100"></label><label class="meta row" style="gap:6px"><input type="checkbox" id="vglDiff" checked> Unterschiede hervorheben</label><span class="meta">${esc(alt.index_bez||standVon(alt.stand_id)?.titel||'')} (${datum(standVon(alt.stand_id)?.datum)}) gegen ${esc(neu.index_bez||standVon(neu.stand_id)?.titel||'')} (${datum(standVon(neu.stand_id)?.datum)}); hell bleibt, was sich geändert hat.</span></div>`;
  }
  const fassungen=p.indizes.length>1||edit()?`<div class="pl-fassungen"><span class="meta">Fassungen:</span>${[...p.indizes].reverse().map(j=>{const s=standVon(j.stand_id);return `<button type="button" data-fassung-stand="${j.stand_id}" aria-pressed="${j.id===f.id}" title="${esc(s?.titel||'')}">${esc([j.index_bez||STAND_ART[s?.art]||'',s?.datum?datum(s.datum):''].filter(Boolean).join(' · '))}</button>${edit()?`<button type="button" class="lnk" data-loeschen="office_pages_plan_indizes|${j.id}">löschen</button>`:''}`}).join('')}</div>`:'';
  box.innerHTML=`<div class="pl-leiste"><span class="pl-schritt"><button type="button" data-planschritt="-1" aria-label="Vorheriger Plan" ${i<=0?'disabled':''}>‹</button><span class="meta">${i+1} / ${planSicht.length}</span><button type="button" data-planschritt="1" aria-label="Nächster Plan" ${i>=planSicht.length-1?'disabled':''}>›</button></span>
    <div class="pl-titel"><b>${esc(p.titel)}</b><span class="meta">${angaben.map(esc).join(' · ')}</span></div>
    <span class="row">${vergleichbar?`<button type="button" data-vgl aria-pressed="${Z.vgl}">${Z.vgl?'Vergleich beenden':'Vergleichen'}</button>`:''}<button type="button" data-vollbild>Vollbild</button><button type="button" class="b" data-datei="plan|${f.id}|oeffnen">PDF öffnen</button><button type="button" data-datei="plan|${f.id}|laden">PDF laden</button></span></div>
  ${buehne}${regler}${fassungen}`;
  const r=$('#vglRegler'),d=$('#vglDiff');
  if(r)r.oninput=()=>{$('#vglOben').style.opacity=r.value/100};
  if(d)d.onchange=()=>{$('#vglOben').style.mixBlendMode=d.checked?'difference':'normal'};
}
function planSchritt(n){const i=planSicht.findIndex(x=>x.p.id===Z.plan),j=i+n;if(j<0||j>=planSicht.length)return;Z.plan=planSicht[j].p.id;Z.vgl=false;R.plaene();
  $('#planListe [aria-current=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})}
document.addEventListener('dblclick',e=>{const r=e.target.closest('#planTabelle [data-plan-wahl]');if(r)planOeffnen(r.dataset.planWahl)});
// Vollbild der Pläne: alle Pläne der Liste, ‹ › blättert, PDF öffnen und laden wie in der Ansicht.
function planVollbild(){
  const i=Math.max(0,planSicht.findIndex(x=>x.p.id===Z.plan));
  vollbild(planSicht.map(({p,f})=>({titel:p.titel,meta:[p.nummer,p.massstab,f.index_bez?'Index '+f.index_bez:''].filter(Boolean).join(' · '),bild:f.vorschau||f.klein||'',
    knoepfe:[['PDF öffnen',()=>datei('plan',f.id,'oeffnen'),true],['PDF laden',()=>datei('plan',f.id,'laden')]],plan:p.id})),i);
}
$('#standWahl').addEventListener('change',e=>{Z.stand=e.target.value;Z.vgl=false;R.plaene()});
$('#planSuche').addEventListener('input',()=>R.plaene());
// Pfeiltasten blättern in den Plänen, solange kein Feld und kein Fenster offen ist.
document.addEventListener('keydown',e=>{
  if(aktuell()!=='plaene'||$('#vollbild').open||$('#dlg').open||e.target.closest('input,select,textarea'))return;
  if(Z.plaeneSicht==='einzeln'){if(e.key==='ArrowRight'){e.preventDefault();planSchritt(1)}else if(e.key==='ArrowLeft'){e.preventDefault();planSchritt(-1)}}
  else if(Z.plaeneSicht==='liste'&&(e.key==='ArrowDown'||e.key==='ArrowUp')){
    const i=planSicht.findIndex(x=>x.p.id===Z.plan),j=Math.min(planSicht.length-1,Math.max(0,i+(e.key==='ArrowDown'?1:-1)));
    if(planSicht[j]&&j!==i){e.preventDefault();planWaehlen(planSicht[j].p.id);$(`#planTabelle tr[data-plan-wahl="${planSicht[j].p.id}"]`)?.focus()}}
  else if(Z.plaeneSicht==='liste'&&e.key==='Enter'&&e.target.closest('[data-plan-wahl]')){e.preventDefault();planOeffnen(e.target.closest('[data-plan-wahl]').dataset.planWahl)}
});

/* Termine */
// Termine wie im Office (Gari, 21.12.2026: «es más difícil hacer que aparezca algo diferente a reproducir el mismo que ya
// tenemos en Office»): Pages zeigt terminplan.html selbst, nur lesen. Den Stand bekommt der Rahmen von hier (gleicher
// Ursprung, nur an diesen Rahmen), schon von der Tür für die Person gefiltert.
function tpSenden(){const f=$('#tpRahmen');if(f?.contentWindow&&P?.terminplan)f.contentWindow.postMessage({typ:'tba-pages-terminplan',state:P.terminplan},location.origin)}
addEventListener('message',e=>{if(e.origin!==location.origin||e.data?.typ!=='tba-pages-terminplan-bereit')return;const f=$('#tpRahmen');if(f&&e.source===f.contentWindow)tpSenden()});
R.termine=()=>{
  if(P.terminplan){
    if($('#tpRahmen'))tpSenden();
    else $('#termine').innerHTML=kopf('termine','Termine')+'<iframe class="tp-rahmen" id="tpRahmen" name="tba-werkzeug" title="Terminplan" src="../terminplan.html?pages=1"></iframe>';
    return;
  }
  const t=P.termine;if(!t){$('#termine').innerHTML=kopf('termine','Termine')+'<p class="leer">Noch kein Terminplan freigegeben.</p>';return}
  const v=t.vorgaenge;const a=Date.parse((t.start||v[0].start)+'T00:00:00'),e=Date.parse((t.ende||v[v.length-1].end)+'T00:00:00')+864e5;
  const pos=d=>Math.max(0,Math.min(100,(Date.parse(d+'T00:00:00')-a)/(e-a)*100));
  const h=pos(heute()),hl=h>0&&h<100?`<span class="heute" style="left:${h}%" title="Heute"></span>`:'';
  const jahre=[];for(let y=new Date(a).getFullYear();y<=new Date(e).getFullYear();y++){const d=`${y}-01-01`;if(Date.parse(d)>=a)jahre.push([String(y),d])}
  let s=`<div class="ghead"><span></span><div class="jahre">${jahre.map(([j,d])=>`<span style="left:${pos(d)}%">${j}</span>`).join('')}</div></div>`;
  const gruppen=t.gruppen.length?t.gruppen:[{id:'',name:''}];
  for(const g of gruppen){
    const zeilen=v.filter(x=>(x.gruppe||'')===g.id);if(!zeilen.length)continue;
    if(g.name)s+=`<div class="grow gr"><span class="lb">${esc(g.name)}</span><span></span></div>`;
    s+=zeilen.map(x=>`<div class="grow"><span class="lb">${esc(x.name)}<br><span class="meta">${datum(x.start)}${x.end!==x.start?' – '+datum(x.end):''}</span></span><div class="track">${hl}${x.typ==='meilenstein'?`<span class="dia" style="left:${pos(x.start)}%"></span>`:`<span class="bar ${x.kategorie==='bau'?'bau':x.kategorie==='ag'?'ag':''}" style="left:${pos(x.start)}%;width:${Math.max(.6,pos(x.end)-pos(x.start)+.2)}%"></span>`}</div></div>`).join('');
  }
  $('#termine').innerHTML=kopf('termine','Termine')+`<div class="card scroll"><div class="gantt">${s}</div></div>`;
};

/* Entscheidungen (Gari, 21.12.2026, 06:04): nur vom Büro vorgelegte, mit Frage, Varianten und Belegen, Empfehlung und
   Frist. Die Bauherrschaft meldet ihre Wahl («Bauherr wählt B am …»); «entschieden» trägt nur die Projektleitung in der
   Entscheidungsliste ein. Beträge wie in der Entscheidungsvorlage: Kennwert × Menge oder Betrag, netto und brutto (19 %). */
const UST=19n;
const brutto=c=>(c*(100n+UST)+(c<0n?-50n:50n))/100n;
const mitZeichen=c=>(c>0n?'+':'')+PK.euro(c);
function betragHtml(o){
  if(!PK)return '';
  const b=PK.betragVon(o);if(b.cent===null)return '';
  return `<p class="ev-betrag">${b.berechnet?esc(o.kennwert)+' × '+esc(o.menge)+' = ':''}<b>${esc(PK.euro(b.cent))}</b> netto · ${esc(PK.euro(brutto(b.cent)))} brutto</p>`;
}
const FOLGEN=[['kosten','Kosten'],['termine','Termine'],['qualitaet','Qualität'],['genehmigung','Genehmigung']];
function entscheidungKarte(e,kunde,vorschau){
  const mk=new Map(PK?PK.mehrkosten(e).map(m=>[m.id,m]):[]);
  // Eine Wahl gilt nur für die Fassung, die vorgelegt war (Befund von Dot, 21.12.2026): hat das Büro die gewählte Variante
  // seitdem geändert, ist sie eine frühere Rückmeldung, und die Variante ist wieder wählbar.
  const emp=e.optionen.some(o=>o.id===e.empfehlung)?e.empfehlung:'',w=e.wahl,aktuell=!!w?.aktuell;
  // Hat eine Variante ein Foto, steht bei jeder ein Feld: das Foto, sonst die Farbe ihres Produkts. So bleiben sie nebeneinander vergleichbar.
  const bilder=e.optionen.some(o=>o.bild);
  const varianten=e.optionen.map(o=>{
    const m=mk.get(o.id),gewaehlt=aktuell&&w.variante===o.id;
    const folgen=FOLGEN.filter(([k])=>o[k]).map(([k,t])=>`<li><span class="meta">${t}</span> ${esc(o[k])}</li>`).join('');
    return `<div class="ev-variante${gewaehlt?' gewaehlt':''}">${bilder?`<span class="ev-bild"${o.farbe?` style="background-color:${esc(o.farbe)}"`:''} aria-hidden="true">${o.bild?`<img src="${esc(o.bild)}" alt="" loading="lazy">`:''}</span>`:''}<div class="row"><b>Variante ${esc(o.id)}</b>${o.id===emp?'<span class="chip bl">Empfehlung des Büros</span>':''}${gewaehlt?`<span class="chip ok">${kunde?'Ihre Wahl':'gewählt'}</span>`:''}</div>`+
      (o.text?`<p>${esc(o.text)}</p>`:'')+(o.produkt?`<p class="meta">Produkt: ${esc(o.produkt)}</p>`:'')+betragHtml(o)+
      (m?`<p class="meta">${m.netto>=0n?'Mehrkosten':'Minderkosten'} gegenüber Variante ${esc(m.gegenueber)}: ${esc(mitZeichen(m.netto))} netto · ${esc(mitZeichen(m.brutto))} brutto</p>`:'')+
      (folgen?`<ul class="ev-folgen">${folgen}</ul>`:'')+(o.beleg?`<p class="meta ev-beleg">Beleg: ${esc(o.beleg)}</p>`:'')+
      (kunde?`<button type="button"${gewaehlt?'':' class="b"'} data-wahl="${esc(e.id)}|${esc(o.id)}|${esc(o.fassung||'')}"${vorschau||gewaehlt?' disabled':''}>${gewaehlt?'Gewählt':'Variante '+esc(o.id)+' wählen'}</button>`:'')+'</div>';
  }).join('');
  return `<article class="card ev" id="ev-${esc(e.id)}" tabindex="-1"><div class="row"><span class="chip">${esc(e.nr)}</span>${e.bis?`<span class="chip ${e.bis<heute()?'at':'dc'}">Entscheidung bis ${esc(datum(e.bis))}</span>`:''}<span data-am-haus-platz="${esc(e.id)}">${amHausKnopf(e.id)}</span></div>`+
    `<h3>${esc(e.thema||e.frage)}</h3>${e.thema&&e.frage?`<p class="ev-frage">${esc(e.frage)}</p>`:''}<div class="ev-varianten">${varianten}</div>`+
    (e.festliegt?`<p class="ev-fest"><b>Was danach festliegt</b> ${esc(e.festliegt)}</p>`:'')+
    (e.spielraum?`<p class="ev-raum">${esc(e.spielraum)}<span class="meta">Gerechnet nach dem Terminplan, wenn nur diese Entscheidung später kommt.${!kunde&&P.seite.bereiche?.spielraum!==true?' Die Bauherrschaft sieht diesen Satz nicht; einschalten unter «Seite bearbeiten».':''}</span></p>`:'')+
    (emp||e.begruendung?`<div class="ev-empfehlung"><b>Empfehlung des Büros${emp?': Variante '+esc(emp):''}</b>${e.begruendung?`<p>${esc(e.begruendung)}</p>`:''}</div>`:'')+
    (w&&aktuell?`<p class="ev-wahl">${kunde?'Ihre Wahl':'Bauherr wählt'} ${esc(w.variante)} am ${esc(datum(w.am))}${w.wer?' · '+esc(w.wer):''}</p>`:'')+
    (w&&!aktuell?`<p class="ev-wahl alt">${kunde
      ?`Ihre frühere Wahl: Variante ${esc(w.variante)} am ${esc(datum(w.am))}${w.text?' ('+esc(w.text)+')':''}. Diese Variante hat das Büro seitdem geändert. Bitte sehen Sie sie sich noch einmal an und wählen Sie erneut.`
      :`Frühere Wahl der Bauherrschaft: ${esc(w.variante)} am ${esc(datum(w.am))}${w.wer?' · '+esc(w.wer):''}. Die Variante wurde danach geändert; die Wahl gilt nicht mehr, bis die Bauherrschaft neu wählt.`}</p>`:'')+'</article>';
}
R.entscheidungen=()=>{
  const l=P.entscheidungen||[],b=P.seite.bereiche||{},kunde=P.sicht==='bauherr',vorschau=kunde&&konto?.art==='office';
  const oben=kopf('entscheidungen','Entscheidungen',esc(kunde
    ?'Diese Entscheidungen legt Ihnen das Büro vor. Ihre Wahl geht an das Büro; verbindlich wird sie, wenn die Projektleitung die Entscheidung einträgt und Ihnen bestätigt.'
    :'Was die Bauherrschaft hier sieht: die Entscheidungen der Entscheidungsliste mit Status «vorgelegt», mit Belegen, ohne Fundstellen. Entschieden wird nur in der Entscheidungsliste.'+(b.entscheidungen===true?'':' Für die Bauherrschaft ist der Bereich noch ausgeschaltet (Seite bearbeiten → Entscheidungen).')));
  $('#entscheidungen').innerHTML=oben+(vorschau&&l.length?'<p class="meta">Vorschau: wählen kann nur die Bauherrschaft mit ihrem Zugang.</p>':'')+
    (l.length?l.map(e=>entscheidungKarte(e,kunde,vorschau)).join(''):`<p class="leer">${kunde?'Zurzeit liegt keine Entscheidung vor.':'Keine Entscheidung mit Status «vorgelegt».'}</p>`);
  // Der Weg vom Haus zur Entscheidung, nachdem die Seite nach oben gerollt ist
  if(Z.entscheidung){const a=$('#ev-'+CSS.escape(Z.entscheidung));Z.entscheidung='';if(a)requestAnimationFrame(()=>{a.scrollIntoView({block:'start'});a.focus({preventScroll:true})})}
};
// Die Seite schickt die Fassung mit, die sie zeigt. Hat das Büro die Variante inzwischen geändert (auch während die Seite
// offen war), speichert die Tür nichts; die Seite lädt neu und bittet, die Variante noch einmal anzusehen.
function waehle(zid,vid,fassung){
  const e=(P.entscheidungen||[]).find(x=>x.id===zid),o=e?.optionen.find(x=>x.id===vid);if(!e||!o)return;
  dlg('Variante '+vid+' wählen?',`<p><b>${esc(e.thema||e.frage)}</b></p><p>Variante ${esc(vid)}${o.text?': '+esc(o.text):''}</p><p class="meta">Ihre Wahl geht an das Büro. Verbindlich wird die Entscheidung, wenn die Projektleitung sie einträgt und Ihnen bestätigt. Bis dahin können Sie Ihre Wahl ändern.</p><p class="fortschritt"></p>`,
    [['Abbrechen'],['Variante '+vid+' wählen',true,async()=>{
      try{await tuer('waehlen',{projekt:projektId,zeile:zid,variante:vid,fassung:fassung||''})}
      catch(err){
        if(err.message!=='fassung_geaendert'&&err.message!=='not_open'&&err.message!=='invalid_option')throw err;
        await laden();
        meldung(err.message==='not_open'?'Diese Entscheidung liegt nicht mehr zur Wahl vor.':'Diese Variante hat das Büro inzwischen geändert. Bitte sehen Sie sie sich noch einmal an.');
        return;
      }
      await laden();meldung('Danke. Ihre Wahl ist beim Büro.')}]]);
}

/* Fragen (23.12.2026; Edgar Martínez: «hazlo así»): in beide Richtungen, kurz und nachlesbar. Die Bauherrschaft fragt das Büro (daraus wird eine
   Klärung, und die Projektleitung erfährt es), oder sie beantwortet, was das Büro sie fragt. Eine Antwort des Büros sieht sie, sobald es sie
   zeigt; «gelöst» setzt das Büro. Was jemand tippt, bleibt stehen, bis es angekommen ist. */
const FR={text:{},bis:{},geloest:{},kennung:''};
const frVon=(f,feld)=>[f[feld],datum(f[feld==='von'?'am':'antwort_am'])].filter(Boolean).join(', ');
const frFeld=(k,platz,label,wert='')=>`<textarea data-fr-text="${esc(k)}" rows="3" maxlength="${k==='neu'||k.startsWith('s:')?2000:4000}" placeholder="${esc(platz)}" aria-label="${esc(label)}">${esc(FR.text[k]??wert)}</textarea>`;
const frFuss=(k,knoepfe)=>`<div class="row fr-fuss">${knoepfe}</div><p class="fortschritt" role="status" data-fr-melde="${esc(k)}"></p>`;
const frNr=f=>f.zeile_id?`<button type="button" class="lnk" data-fr="klaerung|${esc(f.zeile_id)}">Klärung${f.nr?' Nr '+f.nr:''}</button>${f.status?' · '+esc(f.status):''}`:'';
function frBeantwortet(l,kunde){
  return l.length?`<section class="fr-teil"><h2>Beantwortet</h2>${[...l].sort((a,b)=>String(b.antwort_am).localeCompare(String(a.antwort_am))).map(f=>{
    const vonIhnen=f.an==='buero',aendern=!kunde&&P.bearbeiten&&vonIhnen;
    return `<article class="fr"><p class="meta">${esc((kunde?(vonIhnen?'Ihre Frage':'Frage des Büros'):(vonIhnen?'Frage der Bauherrschaft':'Frage des Büros'))+' · '+frVon(f,'von'))}${!kunde&&f.zeile_id?' · '+frNr(f):''}</p><p class="fr-frage">${esc(f.frage)}</p>`+
      (aendern&&FR.text['a:'+f.id]!==undefined?frFeld('a:'+f.id,'','Antwort',f.antwort)+frFuss('a:'+f.id,`<button type="button" class="b" data-fr="beantworten|${esc(f.id)}">Antwort zeigen</button><button type="button" data-fr="lassen|${esc(f.id)}">Abbrechen</button>`)
        :`<div class="fr-antwort"><p class="meta">${esc((vonIhnen?'Antwort des Büros':kunde?'Ihre Antwort':'Antwort der Bauherrschaft')+' · '+frVon(f,'antwort_von'))}</p><p>${esc(f.antwort)}</p>${aendern?`<button type="button" class="lnk" data-fr="aendern|${esc(f.id)}">Antwort ändern</button>`:''}</div>`)+'</article>'}).join('')}</section>`:'';
}
R.fragen=()=>{
  const kunde=P.sicht==='bauherr',l=(P.fragen||[]).filter(f=>!f.zurueck_am),darf=kunde&&konto?.art==='pages',leitung=buero()&&P.bearbeiten,offenAn=an=>l.filter(f=>!f.antwort&&f.an===an),fertig=l.filter(f=>f.antwort),an=P.seite.bereiche?.fragen===true;
  let html=kopf('fragen','Fragen',esc(kunde?'Kurze Fragen zwischen Ihnen und dem Büro. Was hier steht, lesen alle mit einem Zugang der Bauherrschaft und das Projektteam.':'Kurze Fragen zwischen Bauherrschaft und Büro. Eine Frage der Bauherrschaft wird eine Klärung und steht in «Braucht Sie»; die Antwort sieht sie, sobald Sie sie zeigen.'+(an?'':' Für die Bauherrschaft ist der Bereich noch ausgeschaltet (Seite bearbeiten → Fragen).')));
  if(kunde){
    const sie=offenAn('bauherr'),wir=offenAn('buero'),aus=darf?'':' disabled';
    if(!darf)html+='<p class="meta">Vorschau: fragen und antworten kann nur die Bauherrschaft mit ihrem Zugang.</p>';
    if(sie.length)html+=`<section class="fr-teil"><h2>Das Büro fragt Sie</h2>${sie.map(f=>`<article class="fr"><p class="meta">${esc(frVon(f,'von'))}${f.bis?` · <span class="chip ${f.bis<heute()?'at':'dc'}">Antwort bis ${esc(datum(f.bis))}</span>`:''}</p><p class="fr-frage">${esc(f.frage)}</p>${frFeld(f.id,'Ihre Antwort','Ihre Antwort auf: '+f.frage)}${frFuss(f.id,`<button type="button" class="b" data-fr="antworten|${esc(f.id)}"${aus}>Antwort senden</button>`)}</article>`).join('')}</section>`;
    html+=`<section class="fr-teil"><h2>Ihre Frage an uns</h2>${frFeld('neu','Was möchten Sie wissen?','Ihre Frage an das Büro')}${frFuss('neu',`<button type="button" class="b" data-fr="fragen"${aus}>Frage senden</button><span class="meta">Die Antwort steht danach hier.</span>`)}${wir.map(f=>`<article class="fr"><p class="meta">${esc(frVon(f,'von'))} · <span class="chip">beim Büro</span></p><p class="fr-frage">${esc(f.frage)}</p></article>`).join('')}</section>`;
  }else{
    const fragt=offenAn('buero'),gestellt=offenAn('bauherr'),vor=P.fragen_offen||[];
    if(fragt.length)html+=`<section class="fr-teil"><h2>Die Bauherrschaft fragt</h2>${fragt.map(f=>`<article class="fr"><p class="meta">${esc(frVon(f,'von'))}${f.zeile_id?' · '+frNr(f):''}</p><p class="fr-frage">${esc(f.frage)}</p>${leitung?frFeld('a:'+f.id,'Ihre Antwort; die Bauherrschaft liest sie so','Antwort auf: '+f.frage,f.loesung||'')+(f.loesung?'<p class="meta">Vorgeschlagen ist die Lösung aus der Klärungsliste; die Bauherrschaft liest sie so.</p>':'')+frFuss('a:'+f.id,`<button type="button" class="b" data-fr="beantworten|${esc(f.id)}">Antwort zeigen</button><label class="fr-haken"><input type="checkbox" data-fr-geloest="${esc(f.id)}"${FR.geloest[f.id]===false?'':' checked'}> Die Klärung ist damit gelöst</label>`):'<p class="meta">Es antwortet die Projektleitung.</p>'}</article>`).join('')}</section>`;
    if(vor.length)html+=`<section class="fr-teil"><h2>Noch nicht gestellt</h2><p class="meta">Diese Klärungen hängen an der Bauherrschaft («verantwortlich: AG»). Sie sieht eine erst, wenn sie gestellt ist, und liest dann diesen Text.</p>${vor.map(o=>`<article class="fr"><p class="meta">${frNr({zeile_id:o.zeile,nr:o.nr})}</p>${leitung?frFeld('s:'+o.zeile,'','Frage an die Bauherrschaft',o.frage)+frFuss('s:'+o.zeile,`<button type="button" data-fr="stellen|${esc(o.zeile)}">Stellen</button><label class="fr-bis">Antwort bis <input type="date" data-fr-bis="${esc(o.zeile)}" value="${esc(FR.bis[o.zeile]??o.bis)}"></label>`):`<p class="fr-frage">${esc(o.frage)}</p>`}</article>`).join('')}${leitung&&vor.length>1?`<div class="row fr-fuss"><button type="button" class="b" data-fr="alle">Alle ${vor.length} stellen</button></div>`:''}</section>`;
    if(leitung)html+=`<section class="fr-teil"><h2>Frage an die Bauherrschaft</h2>${frFeld('neu','So liest sie die Bauherrschaft','Neue Frage an die Bauherrschaft')}${frFuss('neu',`<button type="button" class="b" data-fr="stellen|">Stellen</button><label class="fr-bis">Antwort bis <input type="date" data-fr-bis="neu" value="${esc(FR.bis.neu||'')}"></label>`)}</section>`;
    if(gestellt.length)html+=`<section class="fr-teil"><h2>Gestellt, noch ohne Antwort</h2>${gestellt.map(f=>`<article class="fr"><p class="meta">${esc(frVon(f,'von'))}${f.bis?` · <span class="chip ${f.bis<heute()?'at':'dc'}">Antwort bis ${esc(datum(f.bis))}</span>`:''}${f.zeile_id?' · '+frNr(f):''}</p><p class="fr-frage">${esc(f.frage)}</p>${leitung?`<button type="button" class="lnk" data-fr="zurueck|${esc(f.id)}">Zurücknehmen</button>`:''}</article>`).join('')}</section>`;
  }
  $('#fragen').innerHTML=html+frBeantwortet(fertig,kunde)+(!kunde&&!leitung&&!l.length&&!(P.fragen_offen||[]).length?'<p class="leer">Noch keine Frage.</p>':'');
};
const FR_FEHLER={zu_viele:'Heute sind schon zwanzig Fragen beim Büro. Bitte rufen Sie uns an.',schon_beantwortet:'Diese Frage hat inzwischen jemand beantwortet.',frage_fehlt:'Diese Frage hat das Büro zurückgenommen.',bereich_aus:'Fragen nimmt diese Seite gerade nicht an.'};
async function frage(was,id='',knopf=null){
  const k=was==='fragen'||was==='stellen'&&!id?'neu':was==='stellen'?'s:'+id:was==='beantworten'?'a:'+id:id,feld=k=>$(`[data-fr-text="${CSS.escape(k)}"]`),melde=t=>{const m=$(`[data-fr-melde="${CSS.escape(k)}"]`);if(m)m.textContent=t;else if(t)meldung(t)};
  if(was==='klaerung'){
    if(EINGEBETTET&&window.parent!==window)window.parent.postMessage({tbaOfficeTool:'oeffnen',kind:'listen',liste:'klaerungsliste',id},location.origin);
    else location.href='../projektdokumente.html?projekt='+encodeURIComponent(projektId)+'&liste=klaerungsliste&zeile='+encodeURIComponent(id);
    return;
  }
  if(was==='aendern'||was==='lassen'){if(was==='aendern')FR.text['a:'+id]=(P.fragen||[]).find(f=>f.id===id)?.antwort||'';else delete FR.text['a:'+id];R.fragen();feld('a:'+id)?.focus();return}
  const alle=was==='alle'?(P.fragen_offen||[]).map(o=>o.zeile):null,text=x=>(feld(x)?.value||'').trim(),t=alle?'':text(k);
  if(!alle&&was!=='zurueck'&&!t){melde(was==='beantworten'||was==='antworten'?'Die Antwort fehlt noch.':'Die Frage fehlt noch.');feld(k)?.focus();return}
  const vorher=knopf?.textContent;if(knopf){knopf.disabled=true;knopf.textContent='Wird gesendet …'}melde('');
  const nein=e=>{if(e)throw e};
  try{
    if(was==='fragen'){FR.kennung=FR.kennung||window.TBA_NETZ.neueId();await tuer('fragen',{projekt:projektId,kennung:FR.kennung,frage:t});FR.kennung=''}
    else if(was==='antworten')await tuer('antworten',{projekt:projektId,id,antwort:t});
    else if(was==='beantworten')nein((await office.rpc('office_pages_frage_beantworten',{p_frage:id,p_antwort:t,p_geloest:FR.geloest[id]!==false&&!(P.fragen||[]).find(f=>f.id===id)?.antwort})).error);
    else if(was==='zurueck')nein((await office.rpc('office_pages_frage_zurueck',{p_frage:id})).error);
    else{const eine=z=>({zeile:z||null,frage:text(z?'s:'+z:'neu'),bis:$(`[data-fr-bis="${CSS.escape(z||'neu')}"]`)?.value||null}),l=(alle||[id]).map(eine).filter(x=>x.frage);nein((await office.rpc('office_pages_frage_stellen',{p_projekt:projektId,p:l})).error);for(const x of l)for(const [m,s] of [[FR.text,x.zeile?'s:'+x.zeile:'neu'],[FR.bis,x.zeile||'neu']])delete m[s]}
    delete FR.text[k];await laden();
    meldung({fragen:'Danke. Ihre Frage ist beim Büro.',antworten:'Danke. Ihre Antwort ist beim Büro.',beantworten:'Die Bauherrschaft sieht die Antwort jetzt.',zurueck:'Zurückgenommen. Die Klärung bleibt.'}[was]||(alle?'Alle Fragen sind gestellt.':'Die Frage ist gestellt.')+(P.seite.bereiche?.fragen===true?'':' Die Bauherrschaft sieht sie, sobald «Fragen» eingeschaltet ist.'));
  }catch(e){
    console.warn('Fragen',e);if(knopf){knopf.disabled=false;knopf.textContent=vorher}
    const grund=FR_FEHLER[e?.message];if(grund&&e.message!=='zu_viele'){await laden();meldung(grund);return}
    melde(grund||'Das ging gerade nicht. Ihr Text steht noch hier; bitte versuchen Sie es noch einmal.');
  }
}
document.addEventListener('input',e=>{const d=e.target.dataset||{};if(d.frText!==undefined)FR.text[d.frText]=e.target.value;else if(d.frBis!==undefined)FR.bis[d.frBis]=e.target.value;else if(d.frGeloest!==undefined)FR.geloest[d.frGeloest]=e.target.checked});

/* Planlauf der Fachplanung (23.12.2026; Edgar Martínez, 17.12.2026: ab der LPH 3). Sie sieht, was wir von ihr brauchen und bis wann, legt ihre
   Dateien hier ab statt in eine E-Mail und sagt zu unserem Planstand «stimmt überein» oder «Vorbehalt». Im Büro wartet es im Austausch; dort liest
   das Office die Pläne, vergleicht und trägt ein. Danach steht hier, dass es da ist und was noch fehlt. */
const PL={disziplin:'',art:'',text:'',vorbehalt:'',dateien:[],anlagen:[],ids:{},offen:false},PL_ART={arbeitsstand:'Arbeitsstand 01',endstand:'Endstand',zwischenstand:'Zwischenstand'};
const plGroesse=n=>n>1e6?(n/1e6).toLocaleString('de-DE',{maximumFractionDigits:1})+' MB':Math.max(1,Math.round(n/1e3))+' kB',plName=c=>(P.planlauf?.disziplinen||[]).find(d=>d.code===c)?.name||c;
const plDateien=(k,l,aus)=>`<label class="drop"${aus?' aria-disabled="true"':''}>Dateien hierher ziehen oder <b>auswählen</b><input type="file" multiple data-pl-dateien="${k}"${aus}></label>${l.length?`<ul class="pl-dateien">${l.map((f,i)=>`<li><span>${esc(f.name)}</span><small>${esc(plGroesse(f.size))}</small><button type="button" class="lnk" data-pl="weg|${k}:${i}" aria-label="${esc(f.name)} nicht schicken">entfernen</button></li>`).join('')}</ul>`:''}`;
const plStand=b=>b.status==='verworfen'?'<span class="chip at">nicht übernommen, wir melden uns</span>':b.eingetragen?`<span class="chip ok">eingetragen am ${esc(datum(b.eingetragen))}</span>`:b.status==='uebernommen'?(b.art==='rueckmeldung'?'<span class="chip ok">beim Projekt vermerkt</span>':'<span class="chip bl">wird geprüft</span>'):'<span class="chip">beim Büro</span>';
R.planlauf=()=>{
  const x=P.planlauf||{offen:[],beitraege:[],disziplinen:[]},fp=P.sicht==='fachplanung',darf=fp&&konto?.art==='pages',aus=darf?'':' disabled',ich=PL.disziplin||x.meine||(fp&&x.beitraege[0]?.disziplin)||'',an=P.seite.bereiche?.planlauf===true,mehrere=!fp||!x.meine;
  let html=kopf('planlauf','Planlauf',esc(fp?'Was wir von Ihnen brauchen, und was Sie uns schicken. Legen Sie Ihre Dateien hier ab statt in eine E-Mail: Sie sehen, dass sie da sind und ob noch etwas fehlt.':'So liefert die Fachplanung über Pages. Was sie schickt, wartet im Austausch, bis jemand aus dem Projektteam es übernimmt.'+(an?'':' Für die Fachplanung ist der Bereich noch ausgeschaltet (Seite bearbeiten → Planlauf).')),
    fp?'':'<button type="button" data-pl="austausch">Zum Austausch</button>');
  if(fp&&!darf)html+='<p class="meta">Vorschau: Jede Fachplanung sieht nur ihre eigene Disziplin; schicken kann nur sie mit ihrem Zugang.</p>';
  const offen=x.offen.filter(o=>!o.da),da=x.offen.filter(o=>o.da),zeile=o=>`<article class="fr"><p class="meta">${[mehrere?esc(plName(o.disziplin)):'',o.da?`<span class="chip ok">angekommen am ${esc(datum(o.da))}</span>`:o.geschickt?'<span class="chip bl">geschickt, wird geprüft</span>':o.bis?`<span class="chip ${o.bis<heute()?'at':'dc'}">bis ${esc(datum(o.bis))}</span>`:'<span class="chip">Tag noch offen</span>'].filter(Boolean).join(' · ')}</p><p class="fr-frage"><b>${esc(PL_ART[o.art])}</b>${o.umfang?'\n'+esc(o.umfang):''}</p></article>`;
  if(offen.length)html+=`<section class="fr-teil"><h2>Das brauchen wir</h2>${offen.map(zeile).join('')}</section>`;
  if(x.pruefen){const p=x.pruefen;html+=`<section class="fr-teil"><h2>Bitte prüfen</h2><article class="fr"><p class="fr-frage"><b>${esc(p.titel)}</b>${p.datum?' vom '+esc(datum(p.datum)):''}</p><p class="meta">Stimmt dieser Stand mit Ihrer Planung überein? ${P.plaene.length?'<a class="lnk" href="#plaene">Zu den Plänen</a>':''}</p>${PL.offen?`<textarea data-pl-text="vorbehalt" rows="4" maxlength="4000" placeholder="Was stimmt nicht überein?" aria-label="Ihr Vorbehalt">${esc(PL.vorbehalt)}</textarea>${plDateien('anlagen',PL.anlagen,aus)}<div class="row fr-fuss"><button type="button" class="b" data-pl="vorbehalt"${aus}>Vorbehalt senden</button><button type="button" data-pl="zu">Abbrechen</button></div>`:`<div class="row fr-fuss"><button type="button" class="b" data-pl="stimmt"${aus}>Stimmt überein</button><button type="button" data-pl="auf"${aus}>Vorbehalt …</button></div>`}<p class="fortschritt" role="status" data-pl-melde="pruefen"></p></article></section>`}
  if(fp){
    if(!PL.art)PL.art=offen.find(o=>!o.geschickt)?.art||'zwischenstand';
    html+=`<section class="fr-teil"><h2>Dateien schicken</h2>${x.meine?'':`<label class="f" for="plDisziplin">Ihre Disziplin</label><select id="plDisziplin" data-pl-disziplin${aus}><option value="">Bitte wählen</option>${x.disziplinen.map(d=>`<option value="${esc(d.code)}"${d.code===ich?' selected':''}>${esc(d.name)}</option>`).join('')}</select>`}
      <div class="chips pl-art" role="group" aria-label="Wozu gehört es?">${Object.entries(PL_ART).map(([k,n])=>`<button type="button" data-pl="art|${k}" aria-pressed="${k===PL.art}"${aus}>${esc(n)}</button>`).join('')}</div>
      ${plDateien('dateien',PL.dateien,aus)}<p class="meta">Pläne als PDF, dazu DWG oder IFC; auch ein ZIP. Je Datei höchstens 49 MB.</p>
      <textarea data-pl-text="text" rows="3" maxlength="4000" placeholder="Nachricht (wenn nötig)" aria-label="Nachricht an das Büro">${esc(PL.text)}</textarea>
      <div class="row fr-fuss"><button type="button" class="b" data-pl="senden"${aus}>Senden</button></div><p class="fortschritt" role="status" data-pl-melde="senden"></p></section>`;
  }
  if(da.length&&fp)html+=`<section class="fr-teil"><h2>Schon da</h2>${da.map(zeile).join('')}</section>`;
  if(x.beitraege.length)html+=`<section class="fr-teil"><h2>${fp?'Geschickt':'Von der Fachplanung'}</h2>${x.beitraege.map(b=>`<article class="fr"><p class="meta">${esc([mehrere?plName(b.disziplin):'',datum(b.am),b.von].filter(Boolean).join(' · '))} · ${plStand(b)}</p><p class="fr-frage"><b>${esc(b.art==='rueckmeldung'?(b.ergebnis==='vorbehalt'?'Vorbehalt zu '+(b.stand||'unserem Planstand'):(b.stand||'Unser Planstand')+' stimmt überein'):PL_ART[b.art])}</b>${b.nachricht?'\n'+esc(b.nachricht):''}</p>${b.dateien.length?`<p class="meta">${b.dateien.map(esc).join(', ')}</p>`:''}${b.fehlt.length?`<p class="fr-antwort">Es fehlt noch: ${b.fehlt.map(esc).join(', ')}</p>`:''}</article>`).join('')}</section>`;
  $('#planlauf').innerHTML=html+(!fp&&!x.offen.length&&!x.beitraege.length?'<p class="leer">Noch nichts gekommen. Was die Fachplanung liefern soll, steht in der Liste «Eingang».</p>':'');
};
const PL_FEHLER={bereich_aus:'Der Planlauf ist gerade ausgeschaltet. Bitte schicken Sie uns eine E-Mail.',zu_viele:'Heute ist schon sehr viel angekommen. Bitte rufen Sie uns kurz an.',zu_viele_dateien:'Höchstens vierzig Dateien auf einmal; ein ZIP zählt als eine.',dateiart:'Eine dieser Dateien hat eine Endung, die wir nicht annehmen. Pläne bitte als PDF, DWG oder IFC, anderes im ZIP.',zu_gross:'Eine Datei ist größer als 49 MB, oder alle zusammen sind größer als 300 MB. Bitte teilen Sie sie auf.',unvollstaendig:'Nicht alles ist angekommen. Bitte noch einmal auf «Senden»; was schon oben ist, geht schnell.'};
function plHoch(url,f,anteil,laufend){return new Promise((ja,nein)=>{const r=new XMLHttpRequest();laufend.add(r);r.onloadend=()=>laufend.delete(r);r.open('PUT',url);r.setRequestHeader('Content-Type',f.type||'application/octet-stream');r.setRequestHeader('x-upsert','true');r.upload.onprogress=e=>anteil(e.loaded);r.onload=()=>r.status<300?ja():nein(new Error('hochladen'));r.onerror=r.onabort=()=>nein(new Error('hochladen'));r.send(f)})}
async function planlauf(was,knopf){
  const [w,k='']=was.split('|'),x=P.planlauf;
  if(w==='austausch'){if(EINGEBETTET&&window.parent!==window)window.parent.postMessage({tbaOfficeTool:'oeffnen',kind:'austausch'},location.origin);else location.href='../austausch.html?projekt='+encodeURIComponent(projektId);return}
  if(w==='art'){PL.art=k;R.planlauf();return}if(w==='auf'||w==='zu'){PL.offen=w==='auf';if(w==='zu'){PL.vorbehalt='';PL.anlagen=[]}R.planlauf();$('[data-pl-text="vorbehalt"]')?.focus();return}
  if(w==='weg'){const [l,i]=k.split(':');PL[l].splice(Number(i),1);R.planlauf();return}
  const urteil=w!=='senden',feld=urteil?'pruefen':'senden',melde=t=>{const m=$(`[data-pl-melde="${feld}"]`);if(m)m.textContent=t},disziplin=PL.disziplin||x.meine||(P.sicht==='fachplanung'&&x.beitraege[0]?.disziplin)||'',dateien=w==='stimmt'?[]:urteil?PL.anlagen:PL.dateien,nachricht=w==='stimmt'?'':(urteil?PL.vorbehalt:PL.text).trim();
  if(!disziplin){melde('Bitte wählen Sie unten zuerst Ihre Disziplin.');$('#plDisziplin')?.focus();return}
  if(w==='senden'&&!dateien.length){melde('Es ist noch keine Datei dabei.');return}if(w==='vorbehalt'&&!nachricht&&!dateien.length){melde('Was stimmt nicht überein?');$('[data-pl-text="vorbehalt"]')?.focus();return}
  $$('#planlauf button,#planlauf input').forEach(b=>b.disabled=true);const alle=dateien.reduce((s,f)=>s+f.size,0),oben=new Map(),laufend=new Set();let aus=false;const zeig=()=>{if(!aus)melde(alle?'Wird hochgeladen … '+Math.min(99,Math.round([...oben.values()].reduce((a,b)=>a+b,0)/alle*100))+' %':'Wird gesendet …')};zeig();
  try{
    // Dieselbe Kennung, bis alles da ist: Nach einem Abriss geht es mit demselben Beitrag weiter.
    const id=PL.ids[feld]=PL.ids[feld]||window.TBA_NETZ.neueId();
    const r=await tuer('beitrag',{projekt:projektId,id,disziplin,art:urteil?'rueckmeldung':PL.art,ergebnis:urteil?w:'',stand:urteil?x.pruefen.stand_id:'',nachricht,dateien:dateien.map(f=>({name:f.name,groesse:f.size}))});
    const warte=(r.dateien||[]).map((d,i)=>[d.url,dateien[i]]);await Promise.all([1,2,3].map(async()=>{for(let n;n=warte.shift();){const [url,f]=n;await plHoch(url,f,b=>{oben.set(f,b);zeig()},laufend);oben.set(f,f.size);zeig()}}));
    if(!r.schon)await tuer('beitrag_da',{projekt:projektId,id});
    PL.ids[feld]='';if(urteil){PL.vorbehalt='';PL.anlagen=[];PL.offen=false}else{PL.text='';PL.dateien=[];PL.art=''}
    await laden();meldung(urteil?'Danke. Ihre Rückmeldung ist beim Büro.':'Danke. Ihre Dateien sind beim Büro.');
  }catch(e){aus=true;for(const r of laufend)r.abort();console.warn('Planlauf',e);R.planlauf();melde(PL_FEHLER[e?.message]||'Das ging gerade nicht. Ihre Dateien und Ihr Text stehen noch hier; bitte versuchen Sie es noch einmal.')}
}
document.addEventListener('input',e=>{const d=e.target.dataset||{};if(d.plText)PL[d.plText]=e.target.value;else if(d.plDisziplin!==undefined)PL.disziplin=e.target.value});
document.addEventListener('change',e=>{const k=e.target.dataset?.plDateien;if(k){PL[k].push(...e.target.files);R.planlauf()}});
for(const n of ['dragover','drop'])document.addEventListener(n,e=>{const l=e.target.closest?.('#planlauf .drop'),k=l?.querySelector('input:not([disabled])')?.dataset.plDateien;if(!k)return;e.preventDefault();if(n==='drop'){PL[k].push(...e.dataTransfer.files);R.planlauf()}});

/* Kosten */
R.kosten=()=>{
  const l=P.kosten;
  $('#kosten').innerHTML=kopf('kosten','Kosten','Freigegebene Kostenstände nach DIN 276. Was im Office noch in Arbeit ist, erscheint hier erst nach der Freigabe.',edit()?'<button data-aktion="kosten-kb">Aus der Kostenberechnung</button><button data-aktion="kosten-hoch">Kostenstand als PDF</button>':'')+
  (l.length?l.map(k=>`<div class="card" style="margin-bottom:16px"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><span class="chip bl">${esc(STUFE[k.stufe]||'')}</span><h2 style="margin-top:6px">${esc(k.titel)}</h2><p class="meta">${k.datum?'Stand '+datum(k.datum):''}${k.freigegeben_am?' · freigegeben am '+datum(k.freigegeben_am):''}</p></div>${nichtVeroeffentlicht(k)}</div>
   ${(k.summen||[]).length?`<div class="scroll"><table class="ktab"><thead><tr><th>KG</th><th>Kostengruppe</th><th class="z n">netto</th><th class="z">brutto</th></tr></thead><tbody>${k.summen.map(z=>`<tr><td>${esc(z.kg)}</td><td>${esc(z.titel)}</td><td class="z n">${euro(z.netto)}</td><td class="z">${euro(z.brutto)}</td></tr>`).join('')}<tr class="summe"><td></td><td>Gesamt</td><td class="z n">${euro(k.gesamt_netto)}</td><td class="z">${euro(k.gesamt_brutto)}</td></tr></tbody></table></div>${k.datei?'<p class="meta ktab-hinweis">Netto-Werte im PDF.</p>':''}`:(k.gesamt_brutto??k.gesamt_netto)!=null?`<p class="k-gesamt">${euro(k.gesamt_brutto??k.gesamt_netto)} <span class="meta">${k.gesamt_brutto!=null?'brutto':'netto'}</span></p>`:''}
   ${k.notiz?`<p class="meta" style="margin-top:10px">${esc(k.notiz)}</p>`:''}
   ${k.datei?`<div class="row" style="margin-top:12px"><button class="b" data-datei="kosten|${k.id}|oeffnen">PDF öffnen</button><button data-datei="kosten|${k.id}|laden">PDF laden</button></div>`:''}
   ${edit()?`<div class="bearbeiten">${schalter('office_pages_kosten',k)}<div class="row" style="margin-top:8px"><button data-loeschen="office_pages_kosten|${k.id}">Von der Seite nehmen</button></div></div>`:''}</div>`).join(''):'<p class="leer">Noch kein Kostenstand freigegeben.</p>');
};

/* Verlauf */
// Zum Planstand auch die Präsentation oder Studie desselben Stands (Gari, 21.12.2026: «no me llevó a la presentación de ese
// día»); sie öffnet in der Seite.
function standDokumente(sid){
  const art=a=>a==='Präsentationen'?'Präsentation':a==='Studien'?'Studie':'Dokument';
  return medien(['dokument']).filter(m=>m.stand_id===sid&&dateiInfo('medium',m.id).pdf).map(m=>
    `<button type="button" class="lnk" data-datei="medium|${esc(m.id)}|oeffnen" title="${esc(m.titel)}">${art(m.album)} ansehen →</button>`).join('');
}
R.verlauf=()=>{
  $('#verlauf').innerHTML=kopf('verlauf','Verlauf','',edit()?'<button data-aktion="verlauf-office">Vorschläge aus dem Office</button><button data-aktion="verlauf-neu">Eintrag hinzufügen</button>':'')+`<div class="card"><ul class="tl">${P.verlauf.map(v=>`<li><span class="meta">${datum(v.datum)}</span><span><span class="chip">${esc(VART[v.art]||'')}</span>${nichtVeroeffentlicht(v)}<b style="display:block;margin-top:4px">${esc(v.titel)}</b>${v.text?`<span class="meta">${esc(v.text)}</span>`:''}${v.stand_id&&standVon(v.stand_id)?`<br><a class="lnk" href="#plaene" data-standlink="${v.stand_id}">Zum Planstand →</a>${standDokumente(v.stand_id)}`:''}${edit()?schalter('office_pages_verlauf',v)+`<button class="lnk" data-loeschen="office_pages_verlauf|${v.id}">Eintrag löschen</button>`:''}</span></li>`).join('')||'<li><span></span><span class="meta">Noch keine Einträge.</span></li>'}</ul></div>`;
};

/* Dokumente */
// Ohne Vorschau (Tabellen, Texte) zeigt die Zeile die Dateiart statt eines leeren Bildes.
const dateityp=m=>{const e=String(m.datei?.name||'').split('.').pop();return `<span class="dtyp" aria-hidden="true">${esc(e&&e.length<=5?e.toUpperCase():'DATEI')}</span>`};
R.dokumente=()=>{
  const l=medien(['dokument']);const alben=[...new Set(l.map(m=>m.album||'Dokumente'))];
  $('#dokumente').innerHTML=kopf('dokumente','Dokumente','',edit()?'<button data-aktion="hoch|dokument">Dokumente hochladen</button>':'')+(alben.map(a=>`<div class="card dl" style="margin-bottom:14px"><h3>${esc(a)}</h3>${l.filter(m=>(m.album||'Dokumente')===a).map(m=>`<div class="dr">${(m.klein||m.vorschau)?`<img src="${esc(m.klein||m.vorschau)}" alt="" loading="lazy">`:dateityp(m)}<span><b style="font-weight:600">${esc(m.titel)}</b>${nichtVeroeffentlicht(m)}<br><span class="meta">${[datum(m.datum),groesse(m.datei?.groesse)].filter(Boolean).join(' · ')}</span>${edit()?schalter('office_pages_medien',m):''}</span><span class="row"><button class="b" data-datei="medium|${m.id}|oeffnen">Öffnen</button><button data-datei="medium|${m.id}|laden">Laden</button>${edit()?`<button data-loeschen="office_pages_medien|${m.id}">Von der Seite nehmen</button>`:''}</span></div>`).join('')}</div>`).join('')||'<p class="leer">Noch keine Dokumente.</p>');
};

/* Bilder */
R.bilder=()=>{
  const alle=medien(['bild','video']);const alben=[...new Set(alle.map(m=>m.album||'Bilder'))];
  if(Z.album!=='alle'&&!alben.includes(Z.album))Z.album='alle';
  const links=P.seite.links||[],l=alle.filter(m=>Z.album==='alle'||(m.album||'Bilder')===Z.album);
  // Galerie wie die Vorlage «Vernissage» (Gari, 21.12.2026), Übersicht als Raster; im Bearbeiten immer das Raster mit den
  // Schaltern. «Übersicht» statt «Index» (Gari, 21.12.2026: «index me suena a los planos»); «Alle» ist schon der erste Filter.
  const sicht=edit()?'index':Z.bilderSicht;
  const rechts=(alle.length&&!edit()?`<div class="umschalter" role="group" aria-label="Darstellung der Bilder"><button type="button" data-bildsicht="galerie" aria-pressed="${sicht==='galerie'}">Galerie</button><button type="button" data-bildsicht="index" aria-pressed="${sicht==='index'}">Übersicht</button></div>`:'')+
    (edit()?'<button data-aktion="hoch|bild">Bilder hochladen</button><button data-aktion="hoch|video">Film hochladen</button>':'');
  // Eine Zeile: Alben links, Darstellung rechts (kein Titel, der steht oben im Menü).
  const chips=alben.length>1?`<div class="chips">${[['alle','Alle',alle.length],...alben.map(a=>[a,a,alle.filter(m=>(m.album||'Bilder')===a).length])].map(([k,t,n])=>`<button data-album="${esc(k)}" aria-pressed="${k===Z.album}">${esc(t)}<span class="anz">${n}</span></button>`).join('')}</div>`:'';
  let html=`<h1 class="nur-vorlesen">Bilder</h1>`+(chips||rechts?`<div class="werkzeuge">${chips}${rechts?`<div class="sk-rechts">${rechts}</div>`:''}</div>`:'');
  if(sicht==='galerie')html+=wand(l.map(m=>({art:m.art==='video'?'video':'bild',attr:m.art==='video'?`data-video="${esc(m.id)}"`:`data-bild="${esc(m.id)}"`,
    bild:m.vorschau||m.klein||m.url||'',titel:m.titel,unter:m.art==='video'?'Film':(Z.album==='alle'&&alben.length>1?m.album||'':'')})),'bilderWand');
  else for(const a of alben.filter(a=>Z.album==='alle'||a===Z.album)){
    const it=alle.filter(m=>(m.album||'Bilder')===a);
    html+=`<h3 class="album">${esc(a)}<span class="anz">${it.length}</span></h3><div class="bg">${it.map(m=>`<div><button class="bild" type="button" ${m.art==='video'?`data-video="${m.id}"`:`data-bild="${m.id}"`} aria-label="${esc(m.titel)}"><img src="${esc(m.klein||m.vorschau||m.url||'')}" alt="" loading="lazy">${edit()&&istStartbild(m.id)?'<span class="chip bl start-marke">Startbild</span>':''}${m.art==='video'?'<span class="play"><span></span></span>':''}<span class="t">${esc(m.titel)}</span></button>${nichtVeroeffentlicht(m)}${edit()?`<div class="bearbeiten">${schalter('office_pages_medien',m)}<div class="row" style="margin-top:6px">${m.art==='bild'?`<button data-startbild="${m.id}" aria-pressed="${istStartbild(m.id)}">${istStartbild(m.id)?'Startbild ✓':'Als Startbild'}</button>`:''}<button data-loeschen="office_pages_medien|${m.id}">Von der Seite nehmen</button></div></div>`:''}</div>`).join('')}</div>`;
  }
  if(links.length)html+=`<h3 class="album">Rundgänge und Links</h3><div class="kg">${links.map(x=>`<a class="card lnk" style="display:block" href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.titel||x.url)} →</a>`).join('')}</div>`;
  if(!alle.length&&!links.length)html+='<p class="leer">Noch keine Bilder.</p>';
  $('#bilder').innerHTML=html;$('#v-bilder').classList.toggle('galerie',sicht==='galerie'&&!!alle.length);
  if(sicht==='galerie')wandBinden($('#bilderWand'));
};
const istStartbild=id=>(ROH?.seite?.startbilder||[]).some(b=>b.id===id);
function zeigeBild(id){
  const l=medien(['bild']).filter(m=>Z.album==='alle'||(m.album||'Bilder')===Z.album),i=l.findIndex(m=>m.id===id);if(i<0)return;
  vollbild(l.map(m=>({titel:m.titel,meta:m.album||'',bild:m.vorschau||m.url||m.klein||'',knoepfe:[['Original laden',()=>datei('medium',m.id,'laden')]]})),i);
}

/* ---------- Zugänge (für das Büro) ---------- */
// Konten für Bauherrschaft und Fachplanung liegen im Projekt von Pages; angelegt werden sie über dessen Funktion
// hub-office, die die Anmeldung des Office prüft und Verwalten nur der Projektleitung oder einem Admin erlaubt (wie im
// bisherigen Werkzeug projekt-hub.html, Texte aus projekt-hub-kern.js).
const HUB='https://mmrteayudgywutghpdev.supabase.co/functions/v1/hub-office',HK=window.TBA_PROJEKT_HUB;
let ZG={projekt:null,stand:null,ergebnis:null,fehler:''};
async function hub(action,body={}){
  let r;
  try{r=await fetch(HUB,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await token()},body:JSON.stringify({action,projekt:projektId,...body})})}
  catch{throw new Error('Pages ist gerade nicht erreichbar.')}
  const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.message||'Pages ist gerade nicht erreichbar.');return j;
}
R.zugaenge=async()=>{
  const box=$('#zugaenge');
  if(ZG.projekt!==projektId){ZG={projekt:projektId,stand:null,ergebnis:null,fehler:''};box.innerHTML='<p class="meta">Zugänge werden geladen …</p>';
    try{ZG.stand=await hub('status')}catch(e){ZG.fehler=e.message}}
  const st=ZG.stand,darf=!!st?.darf_verwalten,rolle=z=>HK?.ROLLE?.[z.rolle]||z.rolle||'';
  let h=kopf('zugaenge','Zugänge','Bauherrschaft und Fachplanung melden sich mit eigenem Zugang an und sehen nur dieses Projekt; das Büro kommt mit dem Konto des Office hinein.');
  if(ZG.fehler)h+=`<div class="card"><p class="fehler">${esc(ZG.fehler)}</p></div>`;
  else if(!st?.hub)h+=`<div class="card"><p>Für dieses Projekt gibt es noch keine Zugänge.</p>${darf?'<div class="row" style="margin-top:12px"><button type="button" class="b" data-zg="einrichten">Zugänge einrichten</button></div>':'<p class="meta">Das richtet die Projektleitung ein.</p>'}</div>`;
  else{
    const liste=(st.zugaenge||[]).filter(z=>!z.entfernt_am);
    h+=`<div class="card">${liste.length?`<div class="scroll"><table class="ktab zg"><thead><tr><th>Person</th><th>Rolle</th>${darf?'<th>Stand</th><th></th>':''}</tr></thead><tbody>${liste.map(z=>`<tr><td><b>${esc(z.name||'')}</b>${z.email?`<br><span class="meta">${esc(z.email)}</span>`:''}</td><td>${esc(rolle(z))}</td>${darf?`<td class="meta">${esc(HK?.zugangStand?HK.zugangStand(z):'')}</td><td class="row" style="justify-content:flex-end">${z.email?`<button type="button" data-zg="passwort" data-id="${esc(z.user_id)}">Neues Startpasswort</button>`:''}<button type="button" data-zg="entfernen" data-id="${esc(z.user_id)}" data-name="${esc(z.name||'')}">Entfernen</button></td>`:''}</tr>`).join('')}</tbody></table></div>`:'<p class="meta">Noch kein Zugang.</p>'}</div>`;
    if(darf)h+=`<form class="card" id="zgForm" style="margin-top:14px"><h3>Zugang anlegen</h3><div class="zg-felder"><label class="f">Name<input type="text" name="name" maxlength="120" required autocomplete="off"></label><label class="f">E-Mail<input type="email" name="email" maxlength="254" required autocomplete="off"></label><label class="f">Rolle<select class="feld" name="rolle"><option value="bauherr">Bauherrschaft</option><option value="fachplaner">Fachplanung</option></select></label></div><div class="row" style="margin-top:14px"><button type="submit" class="b">Zugang anlegen</button></div><p class="meta" style="margin-top:8px">Pages erzeugt ein Startpasswort; beim ersten Anmelden legt die Person ein eigenes fest. Es geht keine E-Mail hinaus: Link und Startpasswort geben Sie selbst weiter.</p></form>`;
    if(ZG.ergebnis&&HK?.zugangText){const e=ZG.ergebnis;h+=`<div class="card" style="margin-top:14px" role="status"><b>Zugang für ${esc(e.name||e.email||'')}${e.startpasswort?' · Startpasswort nur jetzt sichtbar':''}</b>${e.startpasswort?'':'<p class="meta">Diese Person hat schon einen Zugang und meldet sich mit ihrem Passwort an.</p>'}<pre class="zg-text" id="zgText">${esc(HK.zugangText({projekt:P.seite.titel,name:e.name,email:e.email,startpasswort:e.startpasswort,seite:e.seite||st.seite}))}</pre><div class="row"><button type="button" class="b" data-zg="kopieren">Text kopieren</button><button type="button" data-zg="ausblenden">Ausblenden</button></div></div>`}
  }
  box.innerHTML=h;
  const f=$('#zgForm');if(f)f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('button[type=submit]');b.disabled=true;
    try{ZG.ergebnis=await hub('zugang_anlegen',{name:f.name.value.trim(),email:f.email.value.trim(),rolle:f.rolle.value});ZG.stand=await hub('status');R.zugaenge()}
    catch(err){b.disabled=false;meldung(err.message||'Das hat nicht geklappt.')}};
};
$('#zugaenge').addEventListener('click',async e=>{
  const b=e.target.closest('[data-zg]');if(!b)return;const a=b.dataset.zg;
  try{
    if(a==='einrichten'){b.disabled=true;await hub('anlegen');ZG.stand=await hub('status');R.zugaenge();meldung('Zugänge eingerichtet. Jetzt den ersten Zugang anlegen.')}
    else if(a==='passwort'){if(!await window.TBA_FENSTER.ja('Ein neues Startpasswort setzen?',{text:'Das bisherige Passwort gilt dann nicht mehr.',knopf:'Neu setzen'}))return;
      const r=await hub('passwort_neu',{user_id:b.dataset.id}),z=(ZG.stand.zugaenge||[]).find(x=>x.user_id===b.dataset.id);ZG.ergebnis={...r,name:z?.name||''};ZG.stand=await hub('status');R.zugaenge()}
    else if(a==='entfernen'){if(!await window.TBA_FENSTER.ja('Den Zugang von '+(b.dataset.name||'dieser Person')+' entfernen?',{text:'Die Person sieht die Seite danach nicht mehr.',knopf:'Entfernen',gefahr:true}))return;
      await hub('zugang_entfernen',{user_id:b.dataset.id});ZG.stand=await hub('status');R.zugaenge();meldung('Zugang entfernt.')}
    else if(a==='kopieren'){try{await navigator.clipboard.writeText($('#zgText')?.textContent||'');meldung('Kopiert. Bitte persönlich weitergeben.')}catch{meldung('Kopieren ging nicht; bitte den Text markieren.')}}
    else if(a==='ausblenden'){ZG.ergebnis=null;R.zugaenge()}
  }catch(err){b.disabled=false;meldung(err.message||'Das hat nicht geklappt.')}
});

/* ---------- Vollbild mit Zoom (Pläne und Bilder) ---------- */
// Rad oder zwei Finger zoomen um den Punkt unter dem Zeiger, Ziehen verschiebt, Doppelklick wechselt zwischen eingepasst
// und vergrößert; ‹ › und die Pfeiltasten blättern, Esc schließt.
const VB={liste:[],i:0,s:1,x:0,y:0,fit:1,zeiger:new Map(),abstand:0};
// Erst den Inhalt, dann öffnen: sonst setzt der Browser den Fokus auf Knöpfe des vorigen Bildes, die gleich ersetzt werden,
// und die Pfeiltasten kommen nicht mehr an (gefunden am 21.12.2026, nach dem Vollbild aus der Galerie des Starts).
function vollbild(liste,i){VB.liste=liste;VB.i=i;const d=$('#vollbild');vbZeigen();if(!d.open)d.showModal()}
function vbZeigen(){
  const e=VB.liste[VB.i];if(!e)return;
  $('#vbTitel').textContent=e.titel||'';$('#vbMeta').textContent=e.meta||'';
  $('#vbZaehler').textContent=VB.liste.length>1?`${VB.i+1} von ${VB.liste.length}`:'';
  $('#vbZurueck').disabled=VB.i<=0;$('#vbWeiter').disabled=VB.i>=VB.liste.length-1;
  $('#vbZurueck').classList.toggle('hidden',VB.liste.length<2);$('#vbWeiter').classList.toggle('hidden',VB.liste.length<2);
  const a=$('#vbAktionen'),hatteFokus=a.contains(document.activeElement);a.innerHTML='';for(const [t,fn,primaer] of e.knoepfe||[]){const b=document.createElement('button');b.type='button';b.textContent=t;if(primaer)b.className='b';b.onclick=fn;a.append(b)}
  if(hatteFokus||($('#vollbild').open&&!$('#vollbild').contains(document.activeElement)))$('#vbZu').focus();
  const img=$('#vbBild');img.style.visibility='hidden';img.onload=()=>{img.style.width=img.naturalWidth+'px';img.style.height=img.naturalHeight+'px';vbEinpassen();img.style.visibility=''};
  img.alt=e.titel||'';img.src=e.bild;if(img.complete&&img.naturalWidth)img.onload();
}
function vbEinpassen(){
  const f=$('#vbFlaeche').getBoundingClientRect(),img=$('#vbBild'),w=img.naturalWidth,h=img.naturalHeight;if(!w||!f.width)return;
  VB.fit=Math.min(f.width/w,f.height/h)*.97;VB.s=VB.fit;VB.x=(f.width-w*VB.s)/2;VB.y=(f.height-h*VB.s)/2;vbSetzen();
}
function vbSetzen(){$('#vbBild').style.transform=`translate(${VB.x}px,${VB.y}px) scale(${VB.s})`}
function vbZoom(faktor,cx,cy){
  const f=$('#vbFlaeche').getBoundingClientRect();if(cx==null){cx=f.width/2;cy=f.height/2}
  const s=Math.min(Math.max(VB.s*faktor,VB.fit*.5),Math.max(VB.fit*12,2));
  VB.x=cx-(cx-VB.x)*(s/VB.s);VB.y=cy-(cy-VB.y)*(s/VB.s);VB.s=s;vbSetzen();
}
function vbBlaettern(n){const j=VB.i+n;if(j<0||j>=VB.liste.length)return;VB.i=j;vbZeigen();
  const p=VB.liste[j].plan;if(p&&aktuell()==='plaene'){Z.plan=p;Z.vgl=false;R.plaene()}}
{
  const fl=$('#vbFlaeche'),pos=e=>{const r=fl.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
  fl.addEventListener('wheel',e=>{e.preventDefault();const [x,y]=pos(e);vbZoom(Math.exp(-e.deltaY*.0015),x,y)},{passive:false});
  fl.addEventListener('pointerdown',e=>{fl.setPointerCapture(e.pointerId);VB.zeiger.set(e.pointerId,pos(e));fl.classList.add('zieht');
    if(VB.zeiger.size===2){const [a,b]=[...VB.zeiger.values()];VB.abstand=Math.hypot(a[0]-b[0],a[1]-b[1])}});
  fl.addEventListener('pointermove',e=>{if(!VB.zeiger.has(e.pointerId))return;const alt=VB.zeiger.get(e.pointerId),neu=pos(e);VB.zeiger.set(e.pointerId,neu);
    if(VB.zeiger.size===1){VB.x+=neu[0]-alt[0];VB.y+=neu[1]-alt[1];vbSetzen()}
    else if(VB.zeiger.size===2){const [a,b]=[...VB.zeiger.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(VB.abstand)vbZoom(d/VB.abstand,(a[0]+b[0])/2,(a[1]+b[1])/2);VB.abstand=d}});
  const los=e=>{VB.zeiger.delete(e.pointerId);if(!VB.zeiger.size)fl.classList.remove('zieht');VB.abstand=0};
  fl.addEventListener('pointerup',los);fl.addEventListener('pointercancel',los);
  fl.addEventListener('dblclick',e=>{const [x,y]=pos(e);if(VB.s>VB.fit*1.05)vbEinpassen();else vbZoom(2.5,x,y)});
  $('#vbZu').onclick=()=>$('#vollbild').close();$('#vbZurueck').onclick=()=>vbBlaettern(-1);$('#vbWeiter').onclick=()=>vbBlaettern(1);
  $('#vbGroesser').onclick=()=>vbZoom(1.5);$('#vbKleiner').onclick=()=>vbZoom(1/1.5);$('#vbEinpassen').onclick=vbEinpassen;
  $('#vollbild').addEventListener('keydown',e=>{if(e.key==='ArrowRight')vbBlaettern(1);else if(e.key==='ArrowLeft')vbBlaettern(-1);
    else if(e.key==='+'||e.key==='=')vbZoom(1.5);else if(e.key==='-')vbZoom(1/1.5);else if(e.key==='0')vbEinpassen()});
  $('#vollbild').addEventListener('close',()=>{$('#vbBild').removeAttribute('src');VB.zeiger.clear()});
  addEventListener('resize',()=>{if($('#vollbild').open)vbEinpassen()});
}
function zeigeFilm(id,ab=0){
  const m=medien(['video']).find(x=>x.id===id);if(!m)return;
  // Mit Ton weiter an der Stelle, an der der Film auf dem Start stumm lief.
  const src=(m.url||'')+(ab>1&&m.url?`#t=${ab.toFixed(1)}`:'');
  gross(m.titel,`<video controls autoplay playsinline preload="metadata" ${m.vorschau?`poster="${esc(m.vorschau)}"`:''} src="${esc(src)}"></video>`,[['Film laden',()=>datei('medium',m.id,'laden')]]);
}

/* Kontakt und Modell */
// Kontakt: das Büro, die Geschäftsführung des Büros (buero.leitung, steht mit dem Büro auf jeder Seite; Gari 17.12.2026),
// dann die Personen des Projekts.
R.kontakt=()=>{
  const k=P.seite.kontakt||{},b=k.buero;
  // Mail und Telefon zum Antippen (Gari, 21.12.2026: «agrega mi número de teléfono y el de Titus, no solo los emails»).
  const tel=t=>String(t||'').replace(/[^+0-9]/g,'');
  const wege=x=>{const w=[];
    if(x.mail)w.push(`<a class="k-weg" href="mailto:${esc(x.mail)}"><span class="k-art">E-Mail</span><span>${esc(x.mail)}</span></a>`);
    if(x.telefon)w.push(`<a class="k-weg" href="tel:${esc(tel(x.telefon))}"><span class="k-art">Telefon</span><span>${esc(x.telefon)}</span></a>`);
    return w.length?`<div class="k-wege">${w.join('')}</div>`:''};
  const person=x=>`<div class="card"><span class="meta">${esc(x.rolle||'')}</span><h2>${esc(x.name||'')}</h2>${wege(x)}</div>`;
  $('#kontakt').innerHTML=kopf('kontakt','Kontakt')+`<div class="kg">${b?`<div class="card"><span class="meta">Architektur</span><h2>${esc(b.name||'')}</h2>${b.adresse?`<p class="meta">${esc(b.adresse)}</p>`:''}${wege({mail:b.mail,telefon:b.telefon})}</div>`:''}${b?.leitung?.name?person({rolle:'Geschäftsführung',...b.leitung}):''}${(k.personen||[]).map(person).join('')}</div>`;
};
/* Modell (29.12.2026): das Haus im Browser (haus.js). Es bleibt stehen, wenn man den Bereich wechselt; ein neuer Stand oder ein anderes Projekt lädt es neu.
   Wo die vorgelegten Entscheidungen an ihm stecken, fragt die Seite die Tür nach dem Laden, damit sie darauf nicht wartet. */
let HAUS=null,HAUSWO=null;
const istHaus=m=>m.datei?.typ==='model/gltf-binary'||/\.glb$/i.test(m.datei?.name||'');
const hausMedium=()=>medien(['modell']).filter(istHaus).sort((a,b)=>String(b.datum||'').localeCompare(String(a.datum||'')))[0]||null;
const hausSchluessel=m=>[projektId,m.id,m.datum,m.datei?.groesse].join('|');
function hausWeg(){HAUS?.inst.ende();HAUS=null}
const amHaus=id=>HAUSWO?.projekt===projektId?HAUSWO.wo.entscheidungen?.[id]:null;
const amHausKnopf=id=>amHaus(id)?`<button type="button" class="lnk" data-am-haus="${esc(id)}">Am Haus ansehen</button>`:'';
async function hausWo(){
  const m=hausMedium(),fuer=projektId,k=m&&hausSchluessel(m);if(!m||!(P.entscheidungen||[]).length){HAUSWO=null;return}
  let wo=null;try{wo=await tuer('haus',{projekt:fuer,id:m.id})}catch(e){console.warn('Haus',e?.message)}
  if(!wo||projektId!==fuer)return;HAUSWO={projekt:fuer,schluessel:k,wo};
  for(const e of $$('[data-am-haus-platz]'))e.innerHTML=amHausKnopf(e.dataset.amHausPlatz);
  HAUS?.inst.setze({entscheidungen:P.entscheidungen||[],wo});
}
R.modell=()=>{
  const m=hausMedium(),box=$('#modell'),dateien=medien(['modell']).filter(x=>!istHaus(x)),k=m&&hausSchluessel(m);
  if(!m||HAUS&&HAUS.schluessel!==k)hausWeg();
  if(!$('#hausOben'))box.innerHTML='<div id="hausOben"></div><div id="haus"></div><div id="hausUnten"></div>';
  $('#hausOben').innerHTML=kopf('modell','Modell')+(m&&edit()?`<div class="card bearbeiten" style="margin-bottom:16px"><b>Das Haus vom ${esc(datum(m.datum))}</b>${nichtVeroeffentlicht(m)}${schalter('office_pages_medien',m)}<div class="row" style="margin-top:6px"><button data-loeschen="office_pages_medien|${m.id}">Von der Seite nehmen</button><span class="meta">Einen neueren Stand zeigt im Office der Reiter «Modell» unter «Stände».</span></div></div>`:'');
  $('#hausUnten').innerHTML=(m?`<p class="meta hs-stand">${m.datum?'Stand vom '+esc(datum(m.datum))+'. ':''}Ziehen dreht das Haus, zwei Finger oder das Mausrad holen es heran.</p>`:'')+dateien.map(x=>`<div class="card" style="margin-top:12px"><b>${esc(x.titel)}</b><p class="meta">${[datum(x.datum),groesse(x.datei?.groesse)].filter(Boolean).join(' · ')}</p><div class="row" style="margin-top:8px"><button data-datei="medium|${x.id}|laden">Laden</button></div></div>`).join('');
  if(!m)return;
  if(!HAUS)HAUS={schluessel:k,inst:window.TBA_PAGES_HAUS.einrichten($('#haus'),{datum,wahlText:P.sicht==='bauherr'?'Ihre Wahl':'gewählt',
    holeDatei:async()=>{const r=await tuer('datei',{projekt:projektId,art:'medium',id:m.id,zweck:'oeffnen'}),d=await fetch(r.url);if(!d.ok)throw new Error('HTTP '+d.status);return d.arrayBuffer()},
    zurEntscheidung:id=>{Z.entscheidung=id;location.hash='entscheidungen'}})};
  HAUS.inst.setze({entscheidungen:P.entscheidungen||[],wo:HAUSWO?.schluessel===k?HAUSWO.wo:null});
  if(Z.haus){const id=Z.haus;Z.haus='';HAUS.inst.hin(id)}
  HAUS.inst.male();
};

/* ---------- Dateien öffnen und laden ---------- */
// «Öffnen» zeigt PDFs in der Seite selbst (Gari, 21.12.2026: «no quiero que se abra en una nueva pestaña, sino en la misma
// página donde estoy»). Andere Dateien (Tabellen, Texte) kann der Browser nicht zeigen: die werden geladen.
function dateiInfo(art,id){
  if(art==='plan'){for(const p of P?.plaene||[]){const f=(p.indizes||[]).find(i=>i.id===id);if(f)return {titel:p.titel+(f.index_bez?' · Index '+f.index_bez:''),pdf:true}}return {titel:'Plan',pdf:true}}
  if(art==='kosten'){const k=(P?.kosten||[]).find(x=>x.id===id);return {titel:k?.titel||'Kosten',pdf:true}}
  const m=(P?.medien||[]).find(x=>x.id===id),n=String(m?.datei?.name||'').toLowerCase();
  return {titel:m?.titel||'Dokument',pdf:m?.datei?.typ==='application/pdf'||n.endsWith('.pdf')};
}
async function datei(art,id,zweck){
  if(zweck==='oeffnen'){const i=dateiInfo(art,id);if(i.pdf)return pdfAnsehen(art,id,i.titel);zweck='laden'}
  try{const r=await tuer('datei',{projekt:projektId,art,id,zweck});location.href=r.url}
  catch(e){meldung('Die Datei konnte nicht geladen werden.')}
}

/* PDF in der Seite: PDF.js (wie beim Hochladen) zeichnet nur die Seiten nahe am Bildschirm; die übrigen geben ihren Speicher
   wieder frei. «Einpassen»: eine Seite im Querformat (Präsentation, Studie) ganz auf dem Bildschirm, eine im Hochformat so
   breit, dass man liest (höchstens 1000 px); dann mal Zoom. Die Adresse der Tür gilt 10 Minuten; PDF.js lädt die Datei in
   dieser Zeit ganz. Jedes Öffnen steht wie bisher im Nachweis der Zugriffe. */
const PDFV={doc:null,art:'',id:'',zoom:1,format:1.414,gen:0,io:null,seiten:[],tasks:new Map(),warten:0};
const pdfBox=()=>$('#pdfSeiten');
function pdfBreite(){
  const b=pdfBox(),w=b.clientWidth-(innerWidth<950?12:32),h=b.clientHeight-32;
  const br=PDFV.format>1?Math.min(w,h*PDFV.format):Math.min(w,1000);
  return Math.max(200,Math.min(br,2400))*PDFV.zoom;
}
function pdfGroessen(){const br=pdfBreite();for(const el of PDFV.seiten)el.style.width=br+'px'}
function pdfLeeren(el){PDFV.tasks.get(el)?.cancel();PDFV.tasks.delete(el);const c=el.querySelector('canvas');if(c){c.width=0;c.height=0}delete el.dataset.breite}
async function pdfZeichnen(el){
  const doc=PDFV.doc,gen=PDFV.gen;if(!doc)return;
  const breite=Math.round(el.getBoundingClientRect().width);if(!breite||el.dataset.breite===String(breite))return;
  el.dataset.breite=String(breite);PDFV.tasks.get(el)?.cancel();
  try{
    const page=await doc.getPage(+el.dataset.s);if(gen!==PDFV.gen)return;
    const v1=page.getViewport({scale:1});el.style.aspectRatio=`${v1.width} / ${v1.height}`;
    // scharf auf dem Bildschirm, aber höchstens 16 Millionen Bildpunkte je Seite (Speicher am Telefon)
    let scale=breite/v1.width*Math.min(devicePixelRatio||1,2);const px=v1.width*v1.height*scale*scale;if(px>16e6)scale*=Math.sqrt(16e6/px);
    const vp=page.getViewport({scale}),c=el.querySelector('canvas');
    const t=page.render({canvasContext:(c.width=Math.floor(vp.width),c.height=Math.floor(vp.height),c.getContext('2d')),viewport:vp});
    PDFV.tasks.set(el,t);await t.promise;PDFV.tasks.delete(el);
  }catch(e){if(e?.name!=='RenderingCancelledException')delete el.dataset.breite}
}
function pdfZaehler(){
  const b=pdfBox(),r=b.getBoundingClientRect(),mitte=r.top+r.height/2;let n=1;
  for(const el of PDFV.seiten){const q=el.getBoundingClientRect();if(q.top<=mitte)n=+el.dataset.s;else break}
  if(PDFV.doc)$('#pdfZaehler').textContent=`Seite ${n} von ${PDFV.doc.numPages}`;
  return n;
}
function pdfNeuZeichnen(){
  const n=pdfZaehler(),el=PDFV.seiten[n-1],b=pdfBox(),vor=el?(el.getBoundingClientRect().top-b.getBoundingClientRect().top)/Math.max(1,el.getBoundingClientRect().height):0;
  const quer=(b.scrollLeft+b.clientWidth/2)/Math.max(1,b.scrollWidth);
  pdfGroessen();
  // die Seite, die man gerade liest, bleibt an ihrer Stelle, auch quer: der Zoom geht von der Mitte aus
  if(el)b.scrollTop+=el.getBoundingClientRect().top-b.getBoundingClientRect().top-vor*el.getBoundingClientRect().height;
  b.scrollLeft=Math.max(0,quer*b.scrollWidth-b.clientWidth/2);
  clearTimeout(PDFV.warten);PDFV.warten=setTimeout(()=>{const r=b.getBoundingClientRect();
    for(const s of PDFV.seiten){const q=s.getBoundingClientRect();if(q.bottom>r.top-r.height&&q.top<r.bottom+r.height)pdfZeichnen(s)}},120);
}
function pdfZu(){
  PDFV.gen++;PDFV.io?.disconnect();PDFV.io=null;PDFV.tasks.forEach(t=>t.cancel());PDFV.tasks.clear();
  try{PDFV.doc?.destroy()}catch{}PDFV.doc=null;PDFV.seiten=[];pdfBox().innerHTML='';
}
async function pdfAnsehen(art,id,titel){
  const d=$('#pdfAnsicht');pdfZu();const gen=++PDFV.gen;Object.assign(PDFV,{art,id,zoom:1});
  $('#pdfTitel').textContent=titel||'Dokument';$('#pdfMeta').textContent='wird geladen …';$('#pdfZaehler').textContent='';
  if(!d.open)d.showModal();
  try{
    const [r,lib]=await Promise.all([tuer('datei',{projekt:projektId,art,id,zweck:'oeffnen'}),pdfJs()]);if(gen!==PDFV.gen)return;
    const doc=await lib.getDocument({url:r.url,isEvalSupported:false}).promise;
    if(gen!==PDFV.gen){doc.destroy();return}
    PDFV.doc=doc;const v1=(await doc.getPage(1)).getViewport({scale:1});if(gen!==PDFV.gen)return;
    PDFV.format=v1.width/v1.height;const b=pdfBox();
    b.innerHTML=Array.from({length:doc.numPages},(_,i)=>`<div class="pdf-seite" data-s="${i+1}" style="aspect-ratio:${v1.width} / ${v1.height}"><canvas></canvas></div>`).join('');
    PDFV.seiten=[...b.querySelectorAll('.pdf-seite')];pdfGroessen();
    $('#pdfMeta').textContent=`${doc.numPages} ${doc.numPages===1?'Seite':'Seiten'}`;
    PDFV.io=new IntersectionObserver(es=>{for(const e of es){if(e.isIntersecting)pdfZeichnen(e.target);else pdfLeeren(e.target)}},{root:b,rootMargin:'120% 0px'});
    PDFV.seiten.forEach(s=>PDFV.io.observe(s));pdfZaehler();b.scrollTop=0;b.focus({preventScroll:true});
  }catch(e){if(gen===PDFV.gen)$('#pdfMeta').textContent='Das Dokument konnte nicht angezeigt werden. Mit «Laden» kommt die Datei.'}
}
$('#pdfZu').addEventListener('click',()=>$('#pdfAnsicht').close());
$('#pdfAnsicht').addEventListener('close',pdfZu);
$('#pdfLaden').addEventListener('click',()=>{if(PDFV.art)datei(PDFV.art,PDFV.id,'laden')});
pdfBox().addEventListener('scroll',()=>pdfZaehler(),{passive:true});
const pdfZoom=f=>{if(!PDFV.doc)return;PDFV.zoom=f===0?1:Math.min(4,Math.max(.5,PDFV.zoom*f));pdfNeuZeichnen()};
$('#pdfKleiner').addEventListener('click',()=>pdfZoom(1/1.25));$('#pdfGroesser').addEventListener('click',()=>pdfZoom(1.25));$('#pdfEinpassen').addEventListener('click',()=>pdfZoom(0));
$('#pdfAnsicht').addEventListener('keydown',e=>{if(e.target.closest('input,select,textarea'))return;
  if(e.key==='+'||e.key==='='){e.preventDefault();pdfZoom(1.25)}else if(e.key==='-'){e.preventDefault();pdfZoom(1/1.25)}else if(e.key==='0'){e.preventDefault();pdfZoom(0)}});
addEventListener('resize',()=>{if($('#pdfAnsicht').open)pdfNeuZeichnen()});

/* ---------- Bearbeiten (nur Büro mit Konto des Office) ---------- */
let pdfjsP=null;
const pdfJs=()=>pdfjsP||(pdfjsP=import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs').then(m=>{m.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';return m}));
const sicherName=n=>String(n||'datei').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9._-]+/g,'-').replace(/^[-.]+|[-.]+$/g,'').slice(0,120)||'datei';
const zufall=()=>`${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
const uid=()=>konto.session.user.id;
// Dateien des Projekts legt nur sein Team ab; wer die Seite führt und nicht dabei ist, nimmt sich hier auf (shared/projekt-team.js).
async function imTeam(){if(!await window.TBA_PROJEKTTEAM.sicher({sb:office,projekt:{id:projektId,name:projekte.find(p=>p.id===projektId)?.titel||'diesem Projekt'},ich:uid()}))throw Error('Dateien ablegen kann nur das Projektteam.')}
async function ordner(name){
  await imTeam();
  // Legt gerade jemand anderes denselben Ordner an, gilt der (eindeutig je Projekt, Ort und Name).
  const da=async(eltern,n)=>{const q=office.from('minds_work_folders').select('id').eq('project_id',projektId).eq('name',n);return (await(eltern?q.eq('parent_id',eltern):q.is('parent_id',null)).limit(1).maybeSingle()).data?.id||null};
  const hole=async(eltern,n)=>{const id=await da(eltern,n);if(id)return id;
    const r=await office.from('minds_work_folders').insert({user_id:uid(),project_id:projektId,parent_id:eltern,name:n,sort_order:0}).select('id').single();if(!r.error)return r.data.id;
    const doch=r.error.code==='23505'?await da(eltern,n):null;if(!doch)throw r.error;return doch};
  const w=await hole(null,'Pages');return name?hole(w,name):w;
}
async function ablegen(file,ordnerName,blob=file,name=file.name){
  const fid=await ordner(ordnerName);const typ=blob.type||file.type||'application/octet-stream';
  const pfad=`${uid()}/${projektId}/${fid}/${zufall()}-${sicherName(name)}`;
  const up=await office.storage.from('minds-work').upload(pfad,blob,{contentType:typ,upsert:false});if(up.error)throw up.error;
  const art=typ.startsWith('image/')?'image':typ==='application/pdf'?'document':'file';
  const r=await office.from('minds_work_files').insert({user_id:uid(),project_id:projektId,folder_id:fid,name,mime_type:typ,size_bytes:blob.size,storage_path:pfad,source_kind:art,metadata:{pages:true,last_modified:file.lastModified||null}}).select('id').single();
  if(r.error){await office.storage.from('minds-work').remove([pfad]).catch(()=>{});throw r.error}
  return r.data.id;
}
async function vorschauAblegen([g,k],name){
  if(!g)return null;await imTeam();
  const pfad=`${uid()}/${projektId}/vorschau/${zufall()}-${sicherName(name.replace(/\.[^.]+$/,''))}_v.jpg`;
  for(const [p,b] of [[pfad,g],[pfad.slice(0,-4)+'_k.jpg',k]]){if(!b)continue;const up=await office.storage.from('minds-work').upload(p,b,{contentType:'image/jpeg',upsert:false});if(up.error)throw up.error}
  return pfad;
}
const jpeg=(c,q)=>new Promise(r=>c.toBlob(r,'image/jpeg',q));
async function skaliert(src,max,q){const w=src.width||src.videoWidth,h=src.height||src.videoHeight,s=Math.min(1,max/Math.max(w,h));const c=document.createElement('canvas');c.width=Math.round(w*s);c.height=Math.round(h*s);c.getContext('2d').drawImage(src,0,0,c.width,c.height);return jpeg(c,q)}
async function bildVorschau(file){const b=await createImageBitmap(file);return [await skaliert(b,2560,.84),await skaliert(b,720,.78)]}
async function pdfVorschau(file){
  const m=await pdfJs();const doc=await m.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;const s=await doc.getPage(1);
  const v1=s.getViewport({scale:1}),vp=s.getViewport({scale:Math.min(4,2800/Math.max(v1.width,v1.height))});
  const c=document.createElement('canvas');c.width=Math.round(vp.width);c.height=Math.round(vp.height);
  await s.render({canvasContext:c.getContext('2d'),viewport:vp,background:'rgb(255,255,255)'}).promise;
  return [await jpeg(c,.84),await skaliert(c,720,.78)];
}
async function filmVorschau(file){
  try{const v=document.createElement('video');v.muted=true;v.preload='auto';v.src=URL.createObjectURL(file);
    await new Promise((ok,nein)=>{v.onloadeddata=ok;v.onerror=nein;setTimeout(nein,15000)});
    v.currentTime=Math.min(2,(v.duration||4)/2);await new Promise(ok=>{v.onseeked=ok;setTimeout(ok,4000)});
    return [await skaliert(v,1920,.84),await skaliert(v,720,.78)];
  }catch{return [null,null]}
}
async function setze(tab,id,werte){const {error}=await office.from(tab).update(werte).eq('id',id);if(error)throw error}

const sichtFelder=(bauherr=true,fach=true,pub=true)=>`<div class="schalter" style="margin-top:12px"><label><input type="checkbox" id="fPub" ${pub?'checked':''}> gleich veröffentlichen</label><label><input type="checkbox" id="fBh" ${bauherr?'checked':''}> Bauherrschaft</label><label><input type="checkbox" id="fFp" ${fach?'checked':''}> Fachplanung</label></div>`;
const sichtWerte=()=>({veroeffentlicht:$('#fPub').checked,fuer_bauherr:$('#fBh').checked,fuer_fachplanung:$('#fFp').checked});
const dateiFeld=(accept,mehr=true)=>`<label class="drop">Dateien hierher ziehen oder <b>auswählen</b><input type="file" id="fDateien" accept="${accept}" ${mehr?'multiple':''}></label><p class="meta" id="fGewaehlt"></p>`;
document.addEventListener('change',e=>{if(e.target.id==='fDateien'){const n=e.target.files.length;$('#fGewaehlt').textContent=n?`${n} ${n===1?'Datei':'Dateien'} gewählt`:''}});

// Pläne hochladen (22.12.2026): Nummer, Titel, Index und Maßstab kommen aus dem Dateinamen (plan-dateiname.js), Titel und
// Maßstab zuerst aus der Planliste des Office. Vor dem Hochladen steht je Datei, was daraus wird. Der Index gehört in den
// Plankopf: fehlt er im Namen, bleibt das Feld leer, Pages erfindet keinen.
const PN=window.TBA_PLANNAME;
let planZeilen=null;
async function planlisteDesProjekts(){
  if(planZeilen?.projekt===projektId)return planZeilen;
  const aus={projekt:projektId,zeilen:[],kennungen:[]};
  try{
    const [{data:pr},{data:dok}]=await Promise.all([office.from('office_projects').select('number').eq('id',projektId).maybeSingle(),
      office.from('office_projektdokumente').select('id,meta').eq('project_id',projektId).eq('art','planliste').maybeSingle()]);
    aus.kennungen=[pr?.number,dok?.meta?.kuerzel].filter(Boolean);aus.schluessel={kuerzel:dok?.meta?.kuerzel||pr?.number||'',lph:dok?.meta?.lph||'',trenn:dok?.meta?.trenn};
    if(dok){const {data:z}=await office.from('office_projektdokument_zeilen').select('id,nr,daten').eq('dokument_id',dok.id).order('nr').limit(1000);aus.zeilen=z||[]}
  }catch(e){console.warn('Planliste nicht erreichbar',e)}
  return planZeilen=aus;
}
function planAusDatei(name,liste){
  const g=PN.lesen(name,{kennungen:liste.kennungen});
  const nr=K_DOK()?.plannummer;if(nr)K_DOK().setzePlanschluessel(liste.schluessel||{});
  const zeile=nr?PN.zeileZu(g,liste.zeilen,nr):null,d=zeile?.daten||{};
  const titel=String(d.titel||'').trim()||g.titel||PN.titelAus(g)||name.replace(/\.[^.]+$/,'');
  // Derselbe Plan: über die Zeile der Planliste, sonst über den Titel (oder den Titel im Dateinamen).
  const k=[titel,g.titel].filter(Boolean).map(PN.titelSchluessel);
  const plan=(zeile&&P.plaene.find(p=>p.planliste_zeile_id===zeile.id))||P.plaene.find(p=>k.includes(PN.titelSchluessel(p.titel)))||
    (g.nummer&&P.plaene.find(p=>p.nummer&&p.nummer===g.nummer))||null;
  return {nummer:g.nummer,titel:plan?.titel||titel,dateiTitel:g.titel,index:g.index,massstab:String(d.massstab||'').trim()||g.massstab,gruppe:g.gruppe,zeile:zeile?.id||null,plan};
}
const K_DOK=()=>window.TBA_PROJEKTDOKUMENTE||null;
function hochladenTabelle(reihen,art){
  const mitIndex=art!=='praesentation',ohne=mitIndex?reihen.filter(r=>!r.index).length:0;
  $('#planTab').innerHTML=!reihen.length?'':`<table class="plantab"><thead><tr><th>Datei</th><th>Nummer</th><th>Titel</th><th>Index</th></tr></thead><tbody>${reihen.map((r,i)=>`<tr><td data-l="Datei"><span class="plantab-datei">${esc(r.datei.name)}</span><span class="meta">${r.plan?'neue Fassung':r.zeile?'aus der Planliste':'neuer Plan'}</span></td><td data-l="Nummer">${esc(r.nummer||r.plan?.nummer||'–')}</td><td data-l="Titel"><input type="text" data-pt="titel" data-i="${i}" value="${esc(r.titel)}" aria-label="Titel von ${esc(r.datei.name)}"></td><td data-l="Index"><input type="text" data-pt="index" data-i="${i}" value="${esc(r.index)}" maxlength="8" aria-label="Index von ${esc(r.datei.name)}"${mitIndex&&!r.index?' class="fehlt" placeholder="fehlt"':''}></td></tr>`).join('')}</tbody></table>${ohne?`<p class="meta plantab-hinweis">${ohne===1?'Bei einem Plan steht':'Bei '+ohne+' Plänen steht'} kein Index im Dateinamen. Er gehört in den Plankopf; hier kann er nachgetragen werden.</p>`:''}`;
}

const AKTION={
  'seite':async()=>{const s=P.seite,b=s.bereiche||{};
    // Terminpläne des Projekts aus dem Office; Bauherrschaft und Fachplanung sehen daraus nur ihre Vorgänge und die Meilensteine.
    let tps=[];try{const r=await office.from('office_terminplan_instances').select('id,phase,updated_at,plan:state->project').eq('project_id',projektId).eq('is_archived',false).order('updated_at',{ascending:false});tps=r.data||[]}catch{}
    dlg('Seite bearbeiten',`<label class="f" for="fTitel">Titel</label><input type="text" id="fTitel" value="${esc(s.titel)}"><label class="f" for="fOrt">Ort</label><input type="text" id="fOrt" value="${esc(s.ort||'')}"><label class="f" for="fPhase">Phase</label><input type="text" id="fPhase" value="${esc(s.phase||'')}"><label class="f" for="fTp">Terminplan</label><select id="fTp"><option value="">Kein Terminplan</option>${tps.map(t=>{const ew=t.plan?.entwurf===true;return `<option value="${esc(t.id)}" ${t.id===s.terminplan_id?'selected':''}${ew&&t.id!==s.terminplan_id?' disabled':''}>${esc(t.phase==='LPH6'?'Vergabeterminplan':t.phase==='LPH8'?'Bauzeitenplan':t.phase||'Terminplan')} · Stand ${datum(t.updated_at)}${ew?' · Entwurf, erst nach der Freigabe':''}</option>`}).join('')}</select><p class="meta">Bauherrschaft und Fachplanung sehen daraus nur ihre Vorgänge und die Meilensteine, ohne Notizen und Verantwortliche.</p><p class="f">Bereiche für Bauherrschaft und Fachplanung</p><div class="schalter">${BEREICHE.map(([k,t])=>`<label><input type="checkbox" data-bereich="${k}" ${NUR_EIN.includes(k)?(b[k]===true?'checked':''):(b[k]!==false?'checked':'')}> ${t}</label>`).join('')}</div><p class="meta">Kosten, Entscheidungen, wie lange sie warten können, und Fragen erscheinen erst, wenn sie hier eingeschaltet sind. Entscheidungen und Fragen sieht nur die Bauherrschaft, und Entscheidungen nur mit Status «vorgelegt».</p>`,
    [['Abbrechen'],['Speichern',true,async()=>{const bereiche={};$$('[data-bereich]').forEach(x=>bereiche[x.dataset.bereich]=x.checked);
      const {error}=await office.from('office_pages_seiten').update({titel:$('#fTitel').value.trim()||s.titel,ort:$('#fOrt').value.trim()||null,phase:$('#fPhase').value.trim()||null,terminplan_id:$('#fTp').value||null,bereiche}).eq('project_id',projektId);if(error)throw error;await laden();meldung('Gespeichert.')}]])},
  // Startbilder (Gari, 17.12.2026): Bilder aus «Bilder» wählen. Seit dem 21.12.2026 (Galerie wie «Vernissage») stehen sie in
  // der gewählten Reihenfolge am Anfang der Wand auf dem Start; danach folgen Filme und die Pläne des aktuellen Planstands.
  'startbilder':()=>{
    const alle=(ROH?.medien||[]).filter(m=>m.art==='bild');
    if(!alle.length){dlg('Startbilder wählen','<p>Es gibt noch keine Bilder. Bitte zuerst unter «Bilder» hochladen.</p>',[['Schließen']]);return}
    const wahl=(ROH.seite.startbilder||[]).map(b=>b.id).filter(id=>alle.some(m=>m.id===id));
    const male=()=>{$('#sbRaster').innerHTML=alle.map(m=>{const n=wahl.indexOf(m.id);return `<button type="button" class="sb-bild" data-sb="${m.id}" aria-pressed="${n>=0}"><img src="${esc(m.klein||m.vorschau||m.url||'')}" alt="" loading="lazy"><span class="sb-nr">${n>=0?n+1:''}</span><span class="t">${esc(m.titel)}</span>${m.veroeffentlicht===false||m.fuer_bauherr===false?'<span class="chip at">nicht für die Bauherrschaft</span>':''}</button>`}).join('')};
    dlg('Startbilder wählen',`<p class="meta">Diese Bilder stehen am Anfang der Galerie auf dem Start, ganz und in ihrer Proportion, in der gewählten Reihenfolge (Zahl im Bild). Danach folgen die Filme und die Pläne des aktuellen Planstands.</p><div class="sb-raster" id="sbRaster"></div><p class="fortschritt"></p>`,
      [['Abbrechen'],['Übernehmen',true,async()=>{const {error}=await office.from('office_pages_seiten').update({startbilder:wahl}).eq('project_id',projektId);if(error)throw error;await laden();meldung(wahl.length>1?'Startbilder übernommen.':wahl.length?'Startbild übernommen.':'Keine Startbilder mehr.')}]]);
    male();
    $('#sbRaster').onclick=e=>{const b=e.target.closest('[data-sb]');if(!b)return;const n=wahl.indexOf(b.dataset.sb);if(n>=0)wahl.splice(n,1);else if(wahl.length<12)wahl.push(b.dataset.sb);male()};
  },
  'stand-neu':()=>dlg('Neuer Planstand',`<label class="f" for="fTitel">Titel</label><input type="text" id="fTitel" placeholder="z. B. Entwurf · Abgabe"><label class="f" for="fArt">Art</label><select class="feld" id="fArt"><option value="praesentation">Präsentation (ohne Index)</option><option value="vorabzug">Vorabzug (VA01, VA02 …)</option><option value="freigabe">Freigabe (Index a, b …)</option></select><label class="f" for="fDatum">Datum</label><input type="date" id="fDatum" value="${heute()}"><label class="f" for="fPhase">Phase</label><input type="text" id="fPhase" value="${esc(P.seite.phase||'')}"><label class="f" for="fNotiz">Notiz (sichtbar)</label><input type="text" id="fNotiz">${sichtFelder(true,true,false)}`,
    [['Abbrechen'],['Anlegen',true,async()=>{const t=$('#fTitel').value.trim();if(!t)return false;
      const r=await office.from('office_pages_staende').insert({project_id:projektId,titel:t,art:$('#fArt').value,datum:$('#fDatum').value||null,phase:$('#fPhase').value.trim()||null,notiz:$('#fNotiz').value.trim()||null,...sichtWerte()}).select('id').single();if(r.error)throw r.error;Z.stand=r.data.id;await laden();location.hash='plaene';meldung('Planstand angelegt. Jetzt die Pläne hochladen.')}]]),
  'plaene-hoch':()=>{const st=standVon(Z.stand);if(!st)return;let reihen=[];const listeLaden=planlisteDesProjekts();
    dlg('Pläne hochladen',`<p class="meta">In «${esc(st.titel)}». Je PDF ein Plan, benannt wie im Plankopf (zum Beispiel 2701-2-GR-EG-01_VA01.pdf). Bitte ansehen, was daraus wird, dann hochladen.</p>${dateiFeld('application/pdf,.pdf')}<div id="planTab"></div><p class="fortschritt"></p>`,
    [['Abbrechen'],['Hochladen',true,async d=>{if(!reihen.length){schritt(d,'Bitte PDFs wählen.');return false}
      if(reihen.some(r=>!r.titel.trim())){schritt(d,'Bitte jedem Plan einen Titel geben.');return false}
      await imTeam();let sort=Math.max(0,...P.plaene.map(p=>p.sortierung||0));let n=0;const neu=new Map();
      for(const r of reihen){schritt(d,`${++n}/${reihen.length}: ${r.datei.name} …`);
        const k=PN.titelSchluessel(r.titel);
        // Ein geänderter Titel meint einen anderen Plan; zwei Dateien mit gleichem Titel sind Fassungen eines Plans.
        let plan=P.plaene.find(p=>PN.titelSchluessel(p.titel)===k)||(r.zeile&&P.plaene.find(p=>p.planliste_zeile_id===r.zeile))||neu.get(k);
        if(!plan){const x=await office.from('office_pages_plaene').insert({project_id:projektId,nummer:r.nummer||null,titel:r.titel.trim(),gruppe:r.gruppe||PN.gruppeAusTitel(r.titel),massstab:r.massstab||null,planliste_zeile_id:r.zeile,sortierung:sort+=10}).select('id').single();if(x.error)throw x.error;plan={id:x.data.id,indizes:[]};neu.set(k,plan)}
        else if(r.zeile&&!plan.planliste_zeile_id&&plan.titel){const x=await office.from('office_pages_plaene').update({planliste_zeile_id:r.zeile,...(plan.nummer?{}:{nummer:r.nummer||null})}).eq('id',plan.id);if(x.error)throw x.error}
        const id=await ablegen(r.datei,'Pläne');const v=await vorschauAblegen(await pdfVorschau(r.datei).catch(()=>[null,null]),r.datei.name);
        const x=await office.from('office_pages_plan_indizes').insert({project_id:projektId,plan_id:plan.id,stand_id:st.id,index_bez:r.index.trim(),datei_id:id,vorschau_pfad:v});if(x.error)throw x.error;
      }
      const m=reihen.length;planZeilen=null;await laden();meldung(`${m} ${m===1?'Plan':'Pläne'} hochgeladen.`)}]]);
    $('#fDateien').addEventListener('change',async e=>{const fs=[...e.target.files],liste=await listeLaden;
      reihen=fs.map(f=>({datei:f,...planAusDatei(f.name,liste)}));
      // Zwei Dateien mit derselben Plannummer (etwa eine Variante): dann unterscheidet der Titel im Dateinamen.
      for(const r of reihen)if(!r.plan&&r.dateiTitel&&reihen.some(x=>x!==r&&PN.titelSchluessel(x.titel)===PN.titelSchluessel(r.titel)&&x.index===r.index))r.eigen=r.dateiTitel;
      for(const r of reihen)if(r.eigen){r.titel=r.eigen;r.zeile=null}
      hochladenTabelle(reihen,st.art)});
    $('#planTab').addEventListener('input',e=>{const x=e.target.closest('[data-pt]');if(!x)return;reihen[+x.dataset.i][x.dataset.pt]=x.value;if(x.dataset.pt==='index')x.classList.toggle('fehlt',st.art!=='praesentation'&&!x.value.trim())});
  },
  'hoch':art=>{const alben=[...new Set(medien([art==='video'?'video':art]).map(m=>m.album).filter(Boolean))];
    dlg(art==='dokument'?'Dokumente hochladen':art==='video'?'Film hochladen':'Bilder hochladen',`${dateiFeld(art==='dokument'?'application/pdf,.pdf':art==='video'?'video/mp4,video/webm':'image/jpeg,image/png,image/webp',art!=='video')}<label class="f" for="fAlbum">${art==='dokument'?'Gruppe':'Album'}</label><input type="text" id="fAlbum" list="fAlben" value="${esc(alben[0]||(art==='video'?'Film':art==='dokument'?'Dokumente':'Bilder'))}"><datalist id="fAlben">${alben.map(a=>`<option value="${esc(a)}">`).join('')}</datalist>${sichtFelder()}<p class="meta">Die Dateien kommen in den Desktop des Projekts (Ordner Pages).${art==='video'?' Filme bitte als MP4 bis 50 MB.':''}</p><p class="fortschritt"></p>`,
    [['Abbrechen'],['Hochladen',true,async d=>{const fs=[...$('#fDateien').files];if(!fs.length){schritt(d,'Bitte Dateien wählen.');return false}const sw=sichtWerte(),album=$('#fAlbum').value.trim()||null;let n=0;
      for(const f of fs){schritt(d,`${++n}/${fs.length}: ${f.name} …`);
        const v=await vorschauAblegen(art==='bild'?await bildVorschau(f):art==='video'?await filmVorschau(f):await pdfVorschau(f).catch(()=>[null,null]),f.name);
        const id=await ablegen(f,art==='dokument'?'Dokumente':art==='video'?'Film':'Bilder');
        const r=await office.from('office_pages_medien').insert({project_id:projektId,art,album,titel:f.name.replace(/\.[^.]+$/,'').replace(/[_]+/g,' '),datei_id:id,vorschau_pfad:v,datum:heute(),...sw});if(r.error)throw r.error;
      }
      await laden();meldung('Hochgeladen.')}]])},
  // Lücke 6 (21.12.2026): Verlauf aus dem Office. Entscheidungen der Entscheidungsliste und Planstände dieser Seite, die
  // noch nicht im Verlauf stehen, als Vorschläge; nur Angehaktes kommt hinein, nicht veröffentlicht, bis man es einschaltet.
  'verlauf-office':async()=>{
    const schon=new Set(P.verlauf.map(v=>[v.art,String(v.titel||'').trim(),String(v.datum||'').slice(0,10)].join('|')));
    const vorschlaege=[];
    let {data:dok}=await office.from('office_projektdokumente').select('id').eq('project_id',projektId).eq('art','entscheidungsliste').maybeSingle();
    if(dok){
      const {data:z}=await office.from('office_projektdokument_zeilen').select('id,nr,daten').eq('dokument_id',dok.id).limit(1000);
      for(const r of z||[]){const d=r.daten||{};
        if(d.status!=='entschieden'||!d.entschieden_am)continue;
        vorschlaege.push({art:'entscheidung',titel:('Entschieden: '+String(d.thema||'E-'+String(r.nr).padStart(2,'0')).trim()).slice(0,200),
          text:String(d.entscheidung||'').trim().replace(/^[A-H]\s*[:·.)]\s*/,'').slice(0,2000)||null,datum:String(d.entschieden_am).slice(0,10)});
      }
    }
    const mitStand=new Set(P.verlauf.map(v=>v.stand_id).filter(Boolean));
    for(const s of P.staende)if(s.datum&&!mitStand.has(s.id))vorschlaege.push({art:'planstand',titel:String(s.titel).slice(0,200),text:null,datum:String(s.datum).slice(0,10),stand_id:s.id});
    const neu=vorschlaege.filter(v=>!schon.has([v.art,v.titel,v.datum].join('|'))).sort((a,b)=>b.datum.localeCompare(a.datum)).slice(0,40);
    if(!neu.length){meldung('Aus dem Office gibt es nichts Neues für den Verlauf.');return}
    dlg('Vorschläge aus dem Office',`<p class="meta">Entscheidungen aus der Entscheidungsliste und Planstände, die noch nicht im Verlauf stehen. Angehakte kommen in den Verlauf; veröffentlicht erst, wenn man es einschaltet.</p>
      <div class="vorschlaege">${neu.map((v,i)=>`<label class="vz"><input type="checkbox" data-vz="${i}"> <span><span class="chip">${esc(VART[v.art])}</span> ${datum(v.datum)} · <b>${esc(v.titel)}</b>${v.text?` <span class="meta">${esc(v.text)}</span>`:''}</span></label>`).join('')}</div>
      ${sichtFelder(true,false,false)}<p class="fortschritt"></p>`,
      [['Abbrechen'],['In den Verlauf',true,async d=>{
        const wahl=[...document.querySelectorAll('#dlg [data-vz]:checked')].map(x=>neu[Number(x.dataset.vz)]).filter(Boolean);
        if(!wahl.length){schritt(d,'Bitte mindestens einen Vorschlag anhaken.');return false}
        const sw=sichtWerte();
        const r=await office.from('office_pages_verlauf').insert(wahl.map(v=>({project_id:projektId,datum:v.datum,art:v.art,titel:v.titel,text:v.text,...(v.stand_id?{stand_id:v.stand_id}:{}),...sw})));
        if(r.error)throw r.error;
        await laden();meldung(wahl.length===1?'Ein Eintrag im Verlauf.':wahl.length+' Einträge im Verlauf.')}]]);
  },
  'verlauf-neu':()=>dlg('Eintrag im Verlauf',`<label class="f" for="fDatum">Datum</label><input type="date" id="fDatum" value="${heute()}"><label class="f" for="fArt">Art</label><select class="feld" id="fArt">${Object.entries(VART).map(([k,t])=>`<option value="${k}">${t}</option>`).join('')}</select><label class="f" for="fTitel">Titel</label><input type="text" id="fTitel"><label class="f" for="fText">Text</label><textarea id="fText" rows="3"></textarea>${sichtFelder()}`,
    [['Abbrechen'],['Speichern',true,async()=>{const t=$('#fTitel').value.trim();if(!t)return false;const r=await office.from('office_pages_verlauf').insert({project_id:projektId,datum:$('#fDatum').value||heute(),art:$('#fArt').value,titel:t,text:$('#fText').value.trim()||null,...sichtWerte()});if(r.error)throw r.error;await laden();meldung('Eintrag gespeichert.')}]]),
  // Lücke 6 (21.12.2026): ein Stand der Kostenberechnung des Office, eingefroren mit Summen je Kostengruppe der 1. Ebene;
  // «jetzt festhalten» legt dort zuerst eine Fassung an. Pages zeigt nie den Arbeitsstand.
  'kosten-kb':async()=>{
    if(!KR){meldung('Der Rechenkern der Kostenberechnung ist nicht geladen.');return}
    const {data:kbs,error}=await office.from('office_kosten_instances').select('id,phase,updated_at,state,server_revision').eq('project_id',projektId).eq('is_archived',false).order('updated_at',{ascending:false});
    if(error){meldung('Die Kostenberechnungen sind gerade nicht erreichbar.');return}
    if(!(kbs||[]).length){meldung('Das Projekt hat noch keine Kostenberechnung im Office.');return}
    let fassungen=[],gewaehlt=null;
    const d=dlg('Kostenstand aus der Kostenberechnung',`<p class="meta">Der gewählte Stand kommt eingefroren auf die Seite: Summen je Kostengruppe der 1. Ebene, netto und brutto. Spätere Arbeit in der Kostenberechnung ändert ihn nicht. Sieht ihn die Bauherrschaft, gilt er im Office als abgegeben.</p>
      <label class="f" for="fKb">Kostenberechnung</label><select class="feld" id="fKb">${kbs.map(k=>`<option value="${esc(k.id)}">${esc(k.phase||'Kostenberechnung')} · zuletzt geändert ${datum(k.updated_at)}</option>`).join('')}</select>
      <label class="f" for="fStandKb">Stand</label><select class="feld" id="fStandKb"></select>
      <p class="meta" id="fVorschau" aria-live="polite"></p>
      <label class="f" for="fTitel">Titel</label><input type="text" id="fTitel">
      <label class="f" for="fStufe">Stufe</label><select class="feld" id="fStufe">${Object.entries(STUFE).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>
      <label class="f" for="fNotiz">Notiz (sichtbar)</label><input type="text" id="fNotiz">${sichtFelder(true,false,false)}<p class="fortschritt"></p>`,
      [['Abbrechen'],['Auf die Seite',true,async d=>{
        const kb=kbs.find(k=>k.id===$('#fKb').value),wahl=$('#fStandKb').value,titel=$('#fTitel').value.trim();
        if(!kb||!titel){schritt(d,'Bitte Kostenberechnung und Titel angeben.');return false}
        let versionId=wahl,state=null,stand=heute();
        if(wahl==='jetzt'){
          schritt(d,'Der Stand wird in der Kostenberechnung festgehalten …');
          const {data:frisch,error:fe}=await office.from('office_kosten_instances').select('id,state,server_revision').eq('id',kb.id).maybeSingle();
          if(fe||!frisch)throw new Error('Die Kostenberechnung ist nicht lesbar.');
          const v=await office.from('office_kosten_versions').insert({instance_id:kb.id,label:('Freigabe für Pages · '+titel).slice(0,160),state:frisch.state,server_revision:frisch.server_revision,created_by:uid()}).select('id').single();
          if(v.error)throw new Error('Der Stand konnte nicht festgehalten werden (fortschreiben darf das Projektteam).');
          versionId=v.data.id;state=frisch.state;
        }else{
          const {data:fv,error:ve}=await office.from('office_kosten_versions').select('id,state,created_at').eq('id',wahl).maybeSingle();
          if(ve||!fv)throw new Error('Dieser Stand ist nicht lesbar.');
          state=fv.state;stand=String(fv.created_at||'').slice(0,10)||heute();
        }
        const s=HK.kostenSummen(state,KR);
        const r=await office.from('office_pages_kosten').insert({project_id:projektId,titel,stufe:$('#fStufe').value,datum:stand,kosten_version_id:versionId,
          summen:s.summen,gesamt_netto:s.gesamtNetto,gesamt_brutto:s.gesamtBrutto,notiz:$('#fNotiz').value.trim()||null,
          freigegeben_am:new Date().toISOString(),freigegeben_von:uid(),...sichtWerte()});
        if(r.error)throw r.error;
        await laden();meldung('Kostenstand aus der Kostenberechnung auf der Seite.')}]]);
    const vorschau=()=>{
      const kb=kbs.find(k=>k.id===$('#fKb').value),wahl=$('#fStandKb').value;
      const st=wahl==='jetzt'?kb?.state:gewaehlt?.state;
      if(!st){$('#fVorschau').textContent='';return}
      try{const s=HK.kostenSummen(st,KR);
        $('#fVorschau').textContent='Gesamt '+euro(s.gesamtNetto)+' netto · '+euro(s.gesamtBrutto)+' brutto · '+s.summen.length+' Kostengruppen'+
          (s.offen?' · offene Positionen: '+s.offen+' (zählen nicht mit)':'')+(s.ohneAnsatz?' · ohne Ansatz: '+s.ohneAnsatz+' Kostengruppen':'');
        if(s.offen&&!$('#fNotiz').value)$('#fNotiz').value='Ohne '+s.offen+(s.offen===1?' noch offene Position.':' noch offene Positionen.');
      }catch{$('#fVorschau').textContent='Dieser Stand lässt sich nicht rechnen.'}
    };
    const fassungenLaden=async()=>{
      const kb=kbs.find(k=>k.id===$('#fKb').value);if(!kb)return;
      {const f=HK.stufeDesStands(kb.state,kb.phase);$('#fStufe').value=f;$('#fTitel').value=(kb.state?.stufe==='fortschreibung'?'Kostenfortschreibung':STUFE[f])+' · '+datum(heute())}
      const {data}=await office.from('office_kosten_versions').select('id,label,created_at').eq('instance_id',kb.id).order('created_at',{ascending:false}).limit(30);
      fassungen=data||[];gewaehlt=null;
      $('#fStandKb').innerHTML='<option value="jetzt">Jetzt festhalten (heutiger Stand)</option>'+fassungen.map(f=>`<option value="${esc(f.id)}">${esc(f.label)} · ${datum(f.created_at)}</option>`).join('');
      vorschau();
    };
    $('#fKb').onchange=()=>void fassungenLaden();
    $('#fStandKb').onchange=async()=>{
      const wahl=$('#fStandKb').value;gewaehlt=null;
      if(wahl!=='jetzt'){const f=fassungen.find(x=>x.id===wahl);if(f)$('#fTitel').value=String(f.label||'').slice(0,200);
        const {data}=await office.from('office_kosten_versions').select('id,state,created_at').eq('id',wahl).maybeSingle();gewaehlt=data||null;
        if(gewaehlt)$('#fStufe').value=HK.stufeDesStands(gewaehlt.state,kbs.find(k=>k.id===$('#fKb').value)?.phase)}
      vorschau();
    };
    void fassungenLaden();
    return d;
  },
  // Lücke 6 (21.12.2026): der Planstand als Ausgabe in der Liste «Ausgaben» des Projekts (wie früher im Projekt-Hub).
  // Austausch (22.12.2026): Ein neuer Planstand geht mit seiner Planliste hinaus; Pages zeigt ihn danach von selbst.
  austausch:()=>{
    if(EINGEBETTET&&window.parent!==window)window.parent.postMessage({tbaOfficeTool:'oeffnen',kind:'austausch'},location.origin);
    else location.href='../austausch.html?projekt='+encodeURIComponent(projektId);
  },
  'stand-ausgabe':async()=>{
    const st=standVon(Z.stand);if(!st)return;
    const aus=await office.from('office_ausgaben').select('id').eq('project_id',projektId).eq('nachweis->>stand',st.id).limit(1);
    if(aus.data?.length){meldung('Dieser Planstand kommt aus dem Austausch und steht schon in der Liste «Ausgaben».');return}
    const titel=P.plaene.flatMap(p=>(p.indizes||[]).filter(i=>i.stand_id===st.id).map(i=>p.titel+(i.index_bez?' ('+i.index_bez+')':'')));
    if(!titel.length){meldung('In diesem Planstand sind noch keine Pläne.');return}
    const empfaenger=[st.fuer_bauherr&&'Bauherrschaft',st.fuer_fachplanung&&'Fachplanung'].filter(Boolean).join(' und ')||'Bauherrschaft';
    let {data:dok}=await office.from('office_projektdokumente').select('id').eq('project_id',projektId).eq('art','ausgaben').maybeSingle();
    if(!dok){
      const neu=await office.from('office_projektdokumente').insert({project_id:projektId,art:'ausgaben',owner_id:uid(),meta:{}}).select('id').single();
      dok=neu.data||(await office.from('office_projektdokumente').select('id').eq('project_id',projektId).eq('art','ausgaben').maybeSingle()).data;
    }
    if(!dok){meldung('Die Liste «Ausgaben» ist nicht erreichbar.');return}
    const zeile=HK.ausgabeZeile({label:st.titel,datum:st.datum,titel,empfaenger});
    const {data:da}=await office.from('office_projektdokument_zeilen').select('id,daten').eq('dokument_id',dok.id).limit(2000);
    if((da||[]).some(z=>z?.daten?.nachweis===zeile.nachweis&&String(z?.daten?.datum||'')===zeile.datum)){meldung('Dieser Planstand steht schon in der Liste «Ausgaben».');return}
    const {error}=await office.from('office_projektdokument_zeilen').insert({dokument_id:dok.id,daten:zeile});
    if(error)throw error;
    meldung('In der Liste «Ausgaben» vermerkt: '+st.titel+', '+titel.length+(titel.length===1?' Plan.':' Pläne.'));
  },
  'kosten-hoch':()=>dlg('Kostenstand hinzufügen',`<p class="meta">Ein freigegebener Stand als PDF. Er bleibt so, wie er jetzt ist, auch wenn im Office weitergearbeitet wird.</p>${dateiFeld('application/pdf,.pdf',false)}<label class="f" for="fTitel">Titel</label><input type="text" id="fTitel" placeholder="z. B. Kostenberechnung · Entwurf"><label class="f" for="fStufe">Stufe</label><select class="feld" id="fStufe">${Object.entries(STUFE).map(([k,t])=>`<option value="${k}">${t}</option>`).join('')}</select><label class="f" for="fDatum">Stand vom</label><input type="date" id="fDatum" value="${heute()}"><label class="f" for="fBrutto">Gesamt brutto (€)</label><input type="text" id="fBrutto" inputmode="decimal">${sichtFelder(true,false,true)}<p class="fortschritt"></p>`,
    [['Abbrechen'],['Hinzufügen',true,async d=>{const f=$('#fDateien').files[0],t=$('#fTitel').value.trim();if(!f||!t){schritt(d,'Bitte PDF und Titel angeben.');return false}schritt(d,'Wird hochgeladen …');
      const v=await vorschauAblegen(await pdfVorschau(f).catch(()=>[null,null]),f.name);const id=await ablegen(f,'Dokumente');
      const brutto=parseFloat(String($('#fBrutto').value).replace(/\./g,'').replace(',','.'));
      const r=await office.from('office_pages_kosten').insert({project_id:projektId,titel:t,stufe:$('#fStufe').value,datum:$('#fDatum').value||null,datei_id:id,vorschau_pfad:v,gesamt_brutto:isFinite(brutto)?brutto:null,freigegeben_am:new Date().toISOString(),freigegeben_von:uid(),...sichtWerte()});if(r.error)throw r.error;await laden();meldung('Kostenstand hinzugefügt.')}]]),
};
async function loeschen(tab,id){
  const was={office_pages_staende:'den Planstand mit allen seinen Fassungen',office_pages_plan_indizes:'diese Fassung',office_pages_medien:'diesen Eintrag',office_pages_verlauf:'diesen Eintrag',office_pages_kosten:'diesen Kostenstand'}[tab]||'diesen Eintrag';
  dlg('Von der Seite nehmen?',`<p>Möchten Sie ${was} von der Seite nehmen? Die Dateien bleiben im Desktop des Projekts.</p>`,[['Abbrechen'],['Von der Seite nehmen',true,async()=>{const {error}=await office.from(tab).delete().eq('id',id);if(error)throw error;await laden();meldung('Erledigt.')}]]);
}

document.addEventListener('click',e=>{
  const t=e.target.closest('button,a,img[data-vollbild],[data-plan-wahl]');if(!t||t.closest('#vollbild,#sbRaster'))return;const d=t.dataset;
  if(d.plan){Z.plan=d.plan;Z.vgl=false;R.plaene()}
  else if(d.plansicht){Z.plaeneSicht=d.plansicht;merken('tba-pages-plansicht',d.plansicht);Z.vgl=false;R.plaene()}
  else if(d.planOeffnen)planOeffnen(d.planOeffnen);
  else if(d.planWahl)planWaehlen(d.planWahl);
  else if(d.gruppe){Z.gruppe=d.gruppe;Z.plan=null;R.plaene()}
  else if(d.bildsicht){Z.bilderSicht=d.bildsicht;merken('tba-pages-bildsicht',d.bildsicht);R.bilder()}
  else if(d.stueck)startStueck(+d.stueck);
  else if(d.planschritt)planSchritt(+d.planschritt);
  else if('vollbild' in d)planVollbild();
  else if(d.fassungStand){Z.stand=d.fassungStand;Z.vgl=false;R.plaene()}
  else if('vgl' in d){Z.vgl=!Z.vgl;R.plaene()}
  else if(d.projekt){menueZu();if(d.projekt!==projektId){projektId=d.projekt;hausWeg();HAUSWO=null;Object.assign(Z,{stand:null,plan:null,gruppe:'alle',vgl:false,album:'alle'});Object.assign(FR,{text:{},bis:{},geloest:{},kennung:''});projektMenue();laden().then(()=>{location.hash='start'})}}
  else if(d.datei){const [art,id,zweck]=d.datei.split('|');datei(art,id,zweck)}
  else if(d.album){Z.album=d.album;R.bilder()}
  else if(d.bild)zeigeBild(d.bild);
  else if(d.video)zeigeFilm(d.video);
  else if(d.standlink){e.preventDefault();Object.assign(Z,{stand:d.standlink,plan:null,gruppe:'alle',vgl:false});if(location.hash==='#plaene')R.plaene();else location.hash='plaene';scrollTo(0,0)}
  else if(d.wahl){const [z,v,f]=d.wahl.split('|');waehle(z,v,f)}
  else if(d.amHaus){Z.haus=d.amHaus;location.hash='modell'}
  else if(d.fr){const [was,id]=d.fr.split('|');void frage(was,id,t)}
  else if(d.pl)void planlauf(d.pl,t)
  else if(d.aktion){const [a,arg]=d.aktion.split('|');AKTION[a]?.(arg)}
  else if(d.loeschen){const [tab,id]=d.loeschen.split('|');loeschen(tab,id)}
  else if(d.startbild){(async()=>{const ids=(ROH.seite.startbilder||[]).map(b=>b.id),n=ids.indexOf(d.startbild);if(n>=0)ids.splice(n,1);else ids.push(d.startbild);
    try{const {error}=await office.from('office_pages_seiten').update({startbilder:ids.slice(0,12)}).eq('project_id',projektId);if(error)throw error;await laden();meldung(n>=0?'Nicht mehr Startbild.':'Als Startbild übernommen.')}catch{meldung('Das hat nicht geklappt.')}})()}
});
document.addEventListener('change',async e=>{
  const s=e.target.dataset?.s;if(!s)return;const [tab,id,feld]=s.split('|');
  try{await setze(tab,id,{[feld]:e.target.checked});const quelle=tab==='office_pages_staende'?P.staende:tab==='office_pages_kosten'?P.kosten:tab==='office_pages_verlauf'?P.verlauf:P.medien;const x=quelle.find(y=>y.id===id);if(x)x[feld]=e.target.checked;meldung('Gespeichert.')}
  catch{e.target.checked=!e.target.checked;meldung('Das hat nicht geklappt.')}
});

start();
})();
