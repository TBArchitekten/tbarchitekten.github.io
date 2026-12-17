// TBA Office · Pages (17.12.2026, Claude; Gari, 17.12.2026: «hazlo como tú propones» zum Konzept «eine Tür» und «Adelante
// con pages»). Eine Seite je Projekt. Die Inhalte liegen im Office (Desktop und Tabellen office_pages_*); gelesen wird über
// die Funktion pages-tuer, die je Konto nur Freigegebenes ausgibt. Das Büro meldet sich mit dem Konto des Office an
// (gleiche Sitzung wie im Office) und bearbeitet direkt; Bauherrschaft und Fachplanung mit ihrem Zugang zu Pages.
(()=>{'use strict';
const CFG=window.TBA_OFFICE_CONFIG;
const PAGES_URL='https://mmrteayudgywutghpdev.supabase.co',PAGES_KEY='sb_publishable_P4lOIuijwNF7oleGDoeAuQ_7OLJOaGV';
const TUER=CFG.url+'/functions/v1/pages-tuer';
const auth=k=>({storageKey:k,persistSession:true,autoRefreshToken:true,detectSessionInUrl:false});
const office=window.supabase.createClient(CFG.url,CFG.key,{auth:auth(CFG.storageKey)});
const pages=window.supabase.createClient(PAGES_URL,PAGES_KEY,{auth:auth('tba-hub-auth-v1')});
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const datum=d=>{if(!d)return'';const t=new Date(String(d).length===10?d+'T12:00:00':d);return isNaN(t)?'':t.toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'})};
const euro=n=>n===null||n===undefined||n===''?'':Number(n).toLocaleString('de-DE',{style:'currency',currency:'EUR',minimumFractionDigits:Number(n)%1?2:0,maximumFractionDigits:2});
const groesse=b=>!b?'':b>1048576?(b/1048576).toLocaleString('de-DE',{maximumFractionDigits:1})+' MB':Math.max(1,Math.round(b/1024))+' KB';
const heute=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`};
const norm=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();

const VIEWS=[['start','Start'],['plaene','Pläne'],['modell','Modell'],['termine','Termine'],['kosten','Kosten'],['verlauf','Verlauf'],['dokumente','Dokumente'],['bilder','Bilder'],['kontakt','Kontakt']];
const GRUPPEN={lage:'Lage',grundrisse:'Grundrisse',ansichten:'Ansichten',schnitte:'Schnitte',details:'Details',nachweise:'Nachweise',konzept:'Konzept',sonstige:'Weitere'};
const STAND_ART={praesentation:'Präsentation',vorabzug:'Vorabzug',freigabe:'Freigabe'};
const STUFE={kostenrahmen:'Kostenrahmen',kostenschaetzung:'Kostenschätzung',kostenberechnung:'Kostenberechnung',kostenanschlag:'Kostenanschlag',kostenfeststellung:'Kostenfeststellung'};
const VART={planstand:'Planstand',termin:'Termin',entscheidung:'Entscheidung',besuch:'Besuch',meilenstein:'Meilenstein',sonstiges:'Projekt'};
const BEREICHE=[['plaene','Pläne'],['termine','Termine'],['kosten','Kosten'],['verlauf','Verlauf'],['dokumente','Dokumente'],['bilder','Bilder'],['modell','Modell'],['kontakt','Kontakt']];

let konto=null,projekte=[],ohneSeite=0,projektId=null,P=null,ROH=null,bearb=false,ansichtAls='buero';
const Z={stand:null,plan:null,gruppe:'alle',vgl:false,album:'alle'};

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
$('#abmelden').addEventListener('click',async()=>{try{await konto?.client.auth.signOut({scope:'local'})}catch{}konto=null;P=null;zeigeAnmeldung()});

async function start(){
  $('#anmeldung').classList.add('hidden');$('#laden').classList.remove('hidden');
  konto=await sitzung();
  if(!konto)return zeigeAnmeldung();
  if(konto.art==='pages'&&konto.session.user?.user_metadata?.must_change_password)return zeigeAnmeldung(true);
  let r;
  try{r=await tuer('projekte')}catch(e){if(e.status===401){try{await konto.client.auth.signOut({scope:'local'})}catch{}return zeigeAnmeldung()}$('#laden').textContent='Pages ist gerade nicht erreichbar. Bitte später neu laden.';return}
  projekte=r.projekte||[];ohneSeite=r.ohne_seite||0;
  // Projekte, deren Seite noch auf der bisherigen Seite liegt (Bernried bis zur Übernahme): gleich dorthin, gleiche Anmeldung.
  if(!projekte.length&&ohneSeite&&konto.art==='pages'){location.replace('alt.html'+location.search+location.hash);return}
  if(!projekte.length){$('#laden').innerHTML=ohneSeite?'Ihre Projektseite ist noch auf der bisherigen Seite: <a class="lnk" href="alt.html">zur bisherigen Seite</a>.':'Für Ihren Zugang ist noch keine Projektseite freigegeben.';return}
  const q=new URLSearchParams(location.search).get('projekt');let zuletzt=null;try{zuletzt=localStorage.getItem('tba-pages-projekt')}catch{}
  projektId=(projekte.find(p=>p.id===q)||projekte.find(p=>p.id===zuletzt)||projekte[0]).id;
  const w=$('#projektWahl');w.innerHTML=projekte.map(p=>`<option value="${p.id}">${esc(p.titel)}</option>`).join('')+(ohneSeite?'<option value="alt">Weitere Projekte (bisherige Seite)</option>':'');
  w.value=projektId;w.classList.toggle('hidden',projekte.length+(ohneSeite?1:0)<2);
  await laden();
}
$('#projektWahl').addEventListener('change',async e=>{if(e.target.value==='alt'){location.href='alt.html';return}projektId=e.target.value;Object.assign(Z,{stand:null,plan:null,gruppe:'alle',vgl:false,album:'alle'});await laden();location.hash='start'});
async function laden(){
  try{P=await tuer('seite',{projekt:projektId})}catch(e){$('#laden').classList.remove('hidden');$('#laden').textContent='Die Projektseite konnte nicht geladen werden.';return}
  try{localStorage.setItem('tba-pages-projekt',projektId)}catch{}
  ROH=P;if(!P.bearbeiten)bearb=false;anwenden();
  $('#laden').classList.add('hidden');$('#app').classList.remove('hidden');
  zeigen();
}

/* ---------- Vorschau: das Büro sieht die Seite so, wie Bauherrschaft oder Fachplanung sie sehen ---------- */
// Gleiche Regeln wie die Tür (supabase/functions/pages-tuer/logik.mjs), hier nur zum Ansehen; ausgeliefert wird nach den Regeln der Tür.
function alsSicht(roh,sicht){
  if(sicht==='buero')return roh;
  const b=roh.seite.bereiche||{},an=k=>k==='kosten'?b.kosten===true:b[k]!==false;
  const frei=e=>e&&e.veroeffentlicht&&(sicht==='bauherr'?e.fuer_bauherr:e.fuer_fachplanung);
  const st=an('plaene')?roh.staende.filter(frei):[],ids=new Set(st.map(x=>x.id));
  const bereichVon=m=>m.art==='dokument'?'dokumente':m.art==='modell'?'modell':'bilder';
  return {...roh,sicht,bearbeiten:false,staende:st,
    plaene:roh.plaene.map(p=>({...p,indizes:p.indizes.filter(i=>ids.has(i.stand_id))})).filter(p=>p.indizes.length),
    medien:roh.medien.filter(m=>frei(m)&&an(bereichVon(m))&&(!m.stand_id||ids.has(m.stand_id))),
    verlauf:an('verlauf')?roh.verlauf.filter(frei):[],kosten:an('kosten')?roh.kosten.filter(frei):[],
    termine:an('termine')?termineFuer(roh.termine,sicht):null,seite:{...roh.seite,kontakt:an('kontakt')?roh.seite.kontakt:{}}};
}
// Wie termineAus in der Tür: Bauherrschaft Vorgänge «ag» und «bau», Fachplanung dazu «fach» und «arch»; Meilensteine immer.
const KATEGORIEN={bauherr:['ag','bau'],fachplanung:['fach','arch','ag','bau']};
function termineFuer(t,sicht){
  if(!t)return null;const v=(t.vorgaenge||[]).filter(x=>x.typ==='meilenstein'||(KATEGORIEN[sicht]||[]).includes(x.kategorie));
  return {...t,vorgaenge:v,gruppen:(t.gruppen||[]).filter(g=>v.some(x=>x.gruppe===g.id))};
}
function anwenden(){P=alsSicht(ROH,ansichtAls);$('#alsWahl').classList.toggle('hidden',ROH?.sicht!=='buero');$('#alsWahl').value=ansichtAls}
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
    case 'termine':return !!P.termine?.vorgaenge?.length;
    case 'kosten':return P.kosten.length>0||edit()&&b.kosten===true;
    case 'verlauf':return P.verlauf.length>0||edit();
    case 'dokumente':return medien(['dokument']).length>0||edit();
    case 'bilder':return medien(['bild','video']).length>0||(P.seite.links||[]).length>0||edit();
    case 'kontakt':return !!(P.seite.kontakt?.buero||(P.seite.kontakt?.personen||[]).length);
  }
  return false;
}
function aktuell(){const h=location.hash.slice(1);return VIEWS.some(v=>v[0]===h)&&hat(h)?h:'start'}
function zeigen(){
  if(!P)return;const cur=aktuell();
  $('#kopfTitel').textContent=P.seite.titel;$('#kopfZeile').textContent=[P.seite.phase,P.seite.ort].filter(Boolean).join(' · ');
  document.title=P.seite.titel+' · Pages';
  $('#bearbBtn').classList.toggle('hidden',!(P.bearbeiten&&konto?.art==='office'&&ansichtAls==='buero'));$('#bearbBtn').setAttribute('aria-pressed',String(bearb));
  $('#tabs').innerHTML=VIEWS.filter(v=>hat(v[0])).map(v=>`<a href="#${v[0]}" ${v[0]===cur?'aria-current="page"':''}>${v[1]}</a>`).join('');
  VIEWS.forEach(v=>$('#v-'+v[0]).classList.toggle('hidden',v[0]!==cur));
  R[cur]?.();
}
addEventListener('hashchange',()=>{zeigen();scrollTo(0,0)});
$('#bearbBtn').addEventListener('click',()=>{bearb=!bearb;zeigen()});

const R={};
const schalter=(tab,e)=>edit()?`<div class="schalter"><label><input type="checkbox" data-s="${tab}|${e.id}|veroeffentlicht" ${e.veroeffentlicht?'checked':''}> veröffentlicht</label><label><input type="checkbox" data-s="${tab}|${e.id}|fuer_bauherr" ${e.fuer_bauherr?'checked':''}> Bauherrschaft</label><label><input type="checkbox" data-s="${tab}|${e.id}|fuer_fachplanung" ${e.fuer_fachplanung?'checked':''}> Fachplanung</label></div>`:'';
const nichtVeroeffentlicht=e=>edit()&&e.veroeffentlicht===false?' <span class="chip at">nicht veröffentlicht</span>':'';

R.start=()=>{
  const s=P.seite;
  $('#heroBild').src=s.titelbild||'';$('#heroBild').classList.toggle('hidden',!s.titelbild);
  $('#heroTitel').textContent=s.titel;$('#heroOrt').textContent=s.ort||'';$('#heroPhase').textContent=s.phase||P.projekt.name;$('#heroPhase').classList.toggle('hidden',!(s.phase||P.projekt.name));
  $('#titelbildBtn').classList.toggle('hidden',!edit());
  const k=[];
  const st=P.staende[0];
  if(st){const n=P.plaene.filter(p=>p.indizes.some(i=>i.stand_id===st.id)).length;
    k.push(`<div class="card"><h2>Aktueller Planstand</h2><p style="margin-top:6px"><b>${esc(st.titel)}</b></p><p class="meta">${esc(STAND_ART[st.art]||'')}${st.datum?' · '+datum(st.datum):''} · ${n} ${n===1?'Plan':'Pläne'}</p><p style="margin-top:10px"><a class="lnk" href="#plaene">Pläne ansehen →</a></p></div>`)}
  const film=medien(['video'])[0],vis=medien(['bild'])[0];
  if(film)k.push(`<div class="card"><h2>${esc(film.titel)}</h2><button class="teaser" style="margin-top:10px" data-video="${film.id}" aria-label="Film abspielen"><img src="${esc(film.klein||film.vorschau||'')}" alt=""><span class="play"><span></span></span></button></div>`);
  else if(vis)k.push(`<div class="card"><h2>Bilder</h2><a class="teaser" style="margin-top:10px" href="#bilder"><img src="${esc(vis.klein||vis.vorschau||vis.url||'')}" alt=""></a></div>`);
  const ko=P.kosten[0];
  if(ko)k.push(`<div class="card"><h2>${esc(STUFE[ko.stufe]||'Kosten')}</h2><p style="margin-top:6px;font-size:26px;font-weight:700">${euro(ko.gesamt_brutto??ko.gesamt_netto)}</p><p class="meta">${ko.gesamt_brutto!=null?'brutto':'netto'}${ko.datum?' · Stand '+datum(ko.datum):''}${ko.freigegeben_am?' · freigegeben '+datum(ko.freigegeben_am):''}</p><p style="margin-top:10px"><a class="lnk" href="#kosten">Zu den Kosten →</a></p></div>`);
  if(P.verlauf.length)k.push(`<div class="card"><h2>Neu</h2>${P.verlauf.slice(0,3).map(v=>{const d=v.datum?new Date(v.datum+'T12:00:00'):null;return `<div class="li"><span class="dt"><b>${d?String(d.getDate()).padStart(2,'0'):''}</b>${d?d.toLocaleDateString('de-DE',{month:'short'}):''}</span><span><b style="font-weight:600">${esc(v.titel)}</b><br><span class="meta">${esc(VART[v.art]||'')}</span></span></div>`}).join('')}<p style="margin-top:6px"><a class="lnk" href="#verlauf">Ganzer Verlauf →</a></p></div>`);
  const t=(P.termine?.vorgaenge||[]).filter(v=>v.end>=heute()).slice(0,3);
  if(t.length)k.push(`<div class="card"><h2>Als Nächstes</h2>${t.map(v=>{const d=new Date(v.start+'T12:00:00');return `<div class="li"><span class="dt"><b>${String(d.getDate()).padStart(2,'0')}</b>${d.toLocaleDateString('de-DE',{month:'short'})}</span><span><b style="font-weight:600">${esc(v.name)}</b><br><span class="meta">${datum(v.start)}${v.end!==v.start?' bis '+datum(v.end):''}</span></span></div>`}).join('')}</div>`);
  const pl=(s.kontakt?.personen||[])[0];
  if(pl)k.push(`<div class="card"><h2>Ihr Kontakt</h2><p style="margin-top:6px"><b>${esc(pl.name)}</b></p><p class="meta">${esc(pl.rolle||'')}</p>${pl.mail?`<p style="margin-top:6px"><a class="lnk" href="mailto:${esc(pl.mail)}">${esc(pl.mail)}</a></p>`:''}</div>`);
  if(edit())k.push(`<div class="card bearbeiten"><h2>Seite</h2><p class="meta" style="margin-top:4px">Titel, Ort, Phase und welche Bereiche die Bauherrschaft sieht.</p><div class="row" style="margin-top:10px"><button data-aktion="seite">Seite bearbeiten</button></div></div>`);
  $('#startKarten').innerHTML=k.join('')||'<p class="leer">Noch nichts veröffentlicht.</p>';
};

/* Pläne */
function standVon(id){return P.staende.find(s=>s.id===id)}
const standZeit=s=>s?.datum?Date.parse(s.datum):0;
function fassung(plan,stand){
  // die neueste Fassung bis zu diesem Planstand (Pläne, die sich nicht geändert haben, bleiben in ihrer letzten Fassung)
  const bis=standZeit(stand);let beste=null;
  for(const i of plan.indizes){const s=standVon(i.stand_id);if(!s)continue;if(standZeit(s)<=bis&&(!beste||standZeit(s)>=standZeit(standVon(beste.stand_id))))beste=i}
  return beste;
}
R.plaene=()=>{
  if(!Z.stand||!standVon(Z.stand))Z.stand=P.staende[0]?.id||null;
  const stand=standVon(Z.stand);
  $('#standWahl').innerHTML=P.staende.map(s=>`<option value="${s.id}">${esc(s.titel)} · ${esc(STAND_ART[s.art]||'')}${s.datum?' · '+datum(s.datum):''}</option>`).join('')||'<option>Noch kein Planstand</option>';
  if(stand)$('#standWahl').value=stand.id;
  $('#standInfo').innerHTML=(stand?.notiz?`<p class="meta" style="margin-bottom:10px">${esc(stand.notiz)}</p>`:'')+(stand&&edit()?`<div class="bearbeiten" style="margin:0 0 12px"><div class="row" style="justify-content:space-between"><b>${esc(stand.titel)}</b>${nichtVeroeffentlicht(stand)}</div>${schalter('office_pages_staende',stand)}<div class="row" style="margin-top:8px"><button data-aktion="plaene-hoch">Pläne in diesen Stand hochladen</button><button data-aktion="stand-neu">Neuer Planstand</button><button data-loeschen="office_pages_staende|${stand.id}">Planstand löschen</button></div></div>`:'')+(!stand&&edit()?`<div class="bearbeiten" style="margin:0 0 12px"><button class="b" data-aktion="stand-neu">Ersten Planstand anlegen</button></div>`:'');
  const q=norm($('#planSuche').value);
  const zeilen=P.plaene.map(p=>({p,f:stand?fassung(p,stand):null})).filter(x=>x.f&&(!q||norm((x.p.nummer||'')+' '+x.p.titel).includes(q)));
  const gr=Object.keys(GRUPPEN).filter(g=>zeilen.some(x=>x.p.gruppe===g));
  if(Z.gruppe!=='alle'&&!gr.includes(Z.gruppe))Z.gruppe='alle';
  $('#planFilter').innerHTML=gr.length>1?[['alle','Alle'],...gr.map(g=>[g,GRUPPEN[g]])].map(([g,t])=>`<button data-gruppe="${g}" aria-pressed="${g===Z.gruppe}">${t}</button>`).join(''):'';
  const sicht=zeilen.filter(x=>Z.gruppe==='alle'||x.p.gruppe===Z.gruppe);
  if(!sicht.some(x=>x.p.id===Z.plan))Z.plan=sicht[0]?.p.id||null;
  let html='',letzte='';
  for(const {p,f} of sicht){
    if(p.gruppe!==letzte&&Z.gruppe==='alle'&&gr.length>1){html+=`<p class="pgruppe">${GRUPPEN[p.gruppe]||''}</p>`;letzte=p.gruppe}
    const alt=f.stand_id!==Z.stand;
    html+=`<button class="pitem" data-plan="${p.id}" aria-current="${p.id===Z.plan}"><img src="${esc(f.klein||f.vorschau||'')}" alt="" loading="lazy"><span><span class="ti">${esc(p.titel)}</span><span class="meta">${[p.nummer,p.massstab,f.index_bez?'Index '+f.index_bez:''].filter(Boolean).map(esc).join(' · ')}${alt?' · unverändert seit '+datum(standVon(f.stand_id)?.datum):''}</span></span></button>`;
  }
  $('#planListe').innerHTML=html||'<p class="leer">Keine Pläne in diesem Planstand.</p>';
  planDetail(sicht.find(x=>x.p.id===Z.plan));
};
function planDetail(x){
  const box=$('#planDetail');
  if(!x){box.innerHTML='<p class="meta">Plan wählen.</p>';return}
  const {p,f}=x;const st=standVon(f.stand_id);
  const mitBild=p.indizes.filter(i=>i.vorschau);
  const vergleichbar=mitBild.length>1;
  let bild=`<div class="pv"><img src="${esc(f.vorschau||f.klein||'')}" alt="${esc(p.titel)}" data-zoom="${f.id}"></div>`;
  if(Z.vgl&&vergleichbar){
    const neu=f.vorschau?f:mitBild[mitBild.length-1],alt=[...mitBild].reverse().find(i=>i.id!==neu.id&&standZeit(standVon(i.stand_id))<=standZeit(standVon(neu.stand_id)))||mitBild[0];
    bild=`<div class="pv vgl"><img src="${esc(alt.vorschau)}" alt="Ältere Fassung"><img id="vglOben" src="${esc(neu.vorschau)}" alt="Neuere Fassung" style="mix-blend-mode:difference;opacity:1"></div>
    <div class="row"><label class="meta row" style="gap:8px">Überblenden <input type="range" id="vglRegler" min="0" max="100" value="100"></label><label class="meta row" style="gap:6px"><input type="checkbox" id="vglDiff" checked> Unterschiede hervorheben</label></div>
    <p class="meta" style="margin-top:6px">${esc(alt.index_bez||standVon(alt.stand_id)?.titel||'')} (${datum(standVon(alt.stand_id)?.datum)}) gegen ${esc(neu.index_bez||standVon(neu.stand_id)?.titel||'')} (${datum(standVon(neu.stand_id)?.datum)}). Mit «Unterschiede hervorheben» bleibt nur hell, was sich geändert hat.</p>`;
  }
  box.innerHTML=`<div class="row" style="justify-content:space-between;align-items:flex-start"><div><p class="meta">${[p.nummer,p.massstab].filter(Boolean).map(esc).join(' · ')||esc(GRUPPEN[p.gruppe]||'')}</p><h2>${esc(p.titel)}</h2></div><span class="chip ${st?.art==='freigabe'?'ok':st?.art==='vorabzug'?'at':'bl'}">${esc([f.index_bez?'Index '+f.index_bez:'',STAND_ART[st?.art]||''].filter(Boolean).join(' · '))}</span></div>
  ${vergleichbar?`<div class="row" style="margin-top:10px"><button data-vgl aria-pressed="${Z.vgl}">${Z.vgl?'Vergleich beenden':'Mit früherer Fassung vergleichen'}</button></div>`:''}
  ${bild}
  <div class="row"><button class="b" data-datei="plan|${f.id}|oeffnen">PDF öffnen</button><button data-datei="plan|${f.id}|laden">PDF laden</button><span class="meta">${esc(groesse(f.datei?.groesse))}</span></div>
  <h3 style="margin-top:16px">Fassungen</h3><ol class="hist">${[...p.indizes].reverse().map(i=>{const s=standVon(i.stand_id);return `<li><span class="chip ${i.id===f.id?'bl':''}">${esc(i.index_bez||'–')}</span><span><b style="font-weight:600">${esc(s?.titel||'')}</b>${i.aenderung?`<br>${esc(i.aenderung)}`:''}<br><span class="meta">${esc(STAND_ART[s?.art]||'')}${s?.datum?' · '+datum(s.datum):''}</span>${edit()?` <button class="lnk" data-loeschen="office_pages_plan_indizes|${i.id}">Fassung löschen</button>`:''}</span></li>`}).join('')}</ol>`;
  const r=$('#vglRegler'),d=$('#vglDiff');
  if(r)r.oninput=()=>{$('#vglOben').style.opacity=r.value/100};
  if(d)d.onchange=()=>{$('#vglOben').style.mixBlendMode=d.checked?'difference':'normal'};
}
$('#standWahl').addEventListener('change',e=>{Z.stand=e.target.value;Z.vgl=false;R.plaene()});
$('#planSuche').addEventListener('input',()=>R.plaene());

/* Termine */
R.termine=()=>{
  const t=P.termine;if(!t){$('#termine').innerHTML='<p class="leer">Noch kein Terminplan freigegeben.</p>';return}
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
  $('#termine').innerHTML=`<div class="kopfzeile"><div><h2>Termine</h2><p class="meta">Aus dem Terminplan des Office${t.phase?' · '+esc(t.phase):''}</p></div></div><div class="card scroll"><div class="gantt">${s}</div></div>`;
};

/* Kosten */
R.kosten=()=>{
  const l=P.kosten;
  $('#kosten').innerHTML=`<div class="kopfzeile"><div><h2>Kosten</h2><p class="meta">Freigegebene Kostenstände nach DIN 276. Was im Office noch in Arbeit ist, erscheint hier erst nach der Freigabe.</p></div>${edit()?'<button data-aktion="kosten-hoch">Kostenstand hinzufügen</button>':''}</div>`+
  (l.length?l.map(k=>`<div class="card" style="margin-bottom:16px"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><span class="chip bl">${esc(STUFE[k.stufe]||'')}</span><h2 style="margin-top:6px">${esc(k.titel)}</h2><p class="meta">${k.datum?'Stand '+datum(k.datum):''}${k.freigegeben_am?' · freigegeben am '+datum(k.freigegeben_am):''}</p></div>${nichtVeroeffentlicht(k)}</div>
   ${(k.summen||[]).length?`<div class="scroll"><table class="ktab"><thead><tr><th>KG</th><th>Kostengruppe</th><th class="z n">netto</th><th class="z">brutto</th></tr></thead><tbody>${k.summen.map(z=>`<tr><td>${esc(z.kg)}</td><td>${esc(z.titel)}</td><td class="z n">${euro(z.netto)}</td><td class="z">${euro(z.brutto)}</td></tr>`).join('')}<tr class="summe"><td></td><td>Gesamt</td><td class="z n">${euro(k.gesamt_netto)}</td><td class="z">${euro(k.gesamt_brutto)}</td></tr></tbody></table></div><p class="meta ktab-hinweis">Netto-Werte im PDF.</p>`:(k.gesamt_brutto??k.gesamt_netto)!=null?`<p style="margin-top:10px;font-size:22px;font-weight:700">${euro(k.gesamt_brutto??k.gesamt_netto)} <span class="meta">${k.gesamt_brutto!=null?'brutto':'netto'}</span></p>`:''}
   ${k.notiz?`<p class="meta" style="margin-top:10px">${esc(k.notiz)}</p>`:''}
   ${k.datei?`<div class="row" style="margin-top:12px"><button class="b" data-datei="kosten|${k.id}|oeffnen">PDF öffnen</button><button data-datei="kosten|${k.id}|laden">PDF laden</button></div>`:''}
   ${edit()?`<div class="bearbeiten">${schalter('office_pages_kosten',k)}<div class="row" style="margin-top:8px"><button data-loeschen="office_pages_kosten|${k.id}">Von der Seite nehmen</button></div></div>`:''}</div>`).join(''):'<p class="leer">Noch kein Kostenstand freigegeben.</p>');
};

/* Verlauf */
R.verlauf=()=>{
  $('#verlauf').innerHTML=`<div class="kopfzeile"><h2>Verlauf</h2>${edit()?'<button data-aktion="verlauf-neu">Eintrag hinzufügen</button>':''}</div><div class="card"><ul class="tl">${P.verlauf.map(v=>`<li><span class="meta">${datum(v.datum)}</span><span><span class="chip">${esc(VART[v.art]||'')}</span>${nichtVeroeffentlicht(v)}<b style="display:block;margin-top:4px">${esc(v.titel)}</b>${v.text?`<span class="meta">${esc(v.text)}</span>`:''}${v.stand_id&&standVon(v.stand_id)?`<br><a class="lnk" href="#plaene" data-standlink="${v.stand_id}">Zum Planstand →</a>`:''}${edit()?schalter('office_pages_verlauf',v)+`<button class="lnk" data-loeschen="office_pages_verlauf|${v.id}">Eintrag löschen</button>`:''}</span></li>`).join('')||'<li><span></span><span class="meta">Noch keine Einträge.</span></li>'}</ul></div>`;
};

/* Dokumente */
// Ohne Vorschau (Tabellen, Texte) zeigt die Zeile die Dateiart statt eines leeren Bildes.
const dateityp=m=>{const e=String(m.datei?.name||'').split('.').pop();return `<span class="dtyp" aria-hidden="true">${esc(e&&e.length<=5?e.toUpperCase():'DATEI')}</span>`};
R.dokumente=()=>{
  const l=medien(['dokument']);const alben=[...new Set(l.map(m=>m.album||'Dokumente'))];
  $('#dokumente').innerHTML=`<div class="kopfzeile"><h2>Dokumente</h2>${edit()?'<button data-aktion="hoch|dokument">Dokumente hochladen</button>':''}</div>`+(alben.map(a=>`<div class="card dl" style="margin-bottom:14px"><h3>${esc(a)}</h3>${l.filter(m=>(m.album||'Dokumente')===a).map(m=>`<div class="dr">${(m.klein||m.vorschau)?`<img src="${esc(m.klein||m.vorschau)}" alt="" loading="lazy">`:dateityp(m)}<span><b style="font-weight:600">${esc(m.titel)}</b>${nichtVeroeffentlicht(m)}<br><span class="meta">${[datum(m.datum),groesse(m.datei?.groesse)].filter(Boolean).join(' · ')}</span>${edit()?schalter('office_pages_medien',m):''}</span><span class="row"><button class="b" data-datei="medium|${m.id}|oeffnen">Öffnen</button><button data-datei="medium|${m.id}|laden">Laden</button>${edit()?`<button data-loeschen="office_pages_medien|${m.id}">Von der Seite nehmen</button>`:''}</span></div>`).join('')}</div>`).join('')||'<p class="leer">Noch keine Dokumente.</p>');
};

/* Bilder */
R.bilder=()=>{
  const l=medien(['bild','video']);const alben=[...new Set(l.map(m=>m.album||'Bilder'))];
  if(Z.album!=='alle'&&!alben.includes(Z.album))Z.album='alle';
  const links=P.seite.links||[];
  let html=`<div class="kopfzeile"><h2>Bilder</h2>${edit()?'<span class="row"><button data-aktion="hoch|bild">Bilder hochladen</button><button data-aktion="hoch|video">Film hochladen</button></span>':''}</div>`;
  if(alben.length>1)html+=`<div class="chips">${[['alle','Alle'],...alben.map(a=>[a,a])].map(([k,t])=>`<button data-album="${esc(k)}" aria-pressed="${k===Z.album}">${esc(t)}</button>`).join('')}</div>`;
  for(const a of alben.filter(a=>Z.album==='alle'||a===Z.album)){
    const it=l.filter(m=>(m.album||'Bilder')===a);
    html+=`<h3 class="album">${esc(a)}</h3><div class="bg">${it.map(m=>`<div><button class="bild" ${m.art==='video'?`data-video="${m.id}"`:`data-bild="${m.id}"`} aria-label="${esc(m.titel)}"><img src="${esc(m.klein||m.vorschau||m.url||'')}" alt="" loading="lazy">${m.art==='video'?'<span class="play"><span></span></span>':''}<span class="t">${esc(m.titel)}</span></button>${nichtVeroeffentlicht(m)}${edit()?`<div class="bearbeiten">${schalter('office_pages_medien',m)}<div class="row" style="margin-top:6px">${m.art==='bild'?`<button data-titelbild="${m.id}">Als Titelbild</button>`:''}<button data-loeschen="office_pages_medien|${m.id}">Von der Seite nehmen</button></div></div>`:''}</div>`).join('')}</div>`;
  }
  if(links.length)html+=`<h3 class="album">Rundgänge und Links</h3><div class="kg">${links.map(x=>`<a class="card lnk" style="display:block" href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.titel||x.url)} →</a>`).join('')}</div>`;
  if(!l.length&&!links.length)html+='<p class="leer">Noch keine Bilder.</p>';
  $('#bilder').innerHTML=html;
};
function zeigeBild(id){
  const l=medien(['bild']).filter(m=>Z.album==='alle'||(m.album||'Bilder')===Z.album);let i=l.findIndex(m=>m.id===id);if(i<0)return;
  const male=()=>{const m=l[i];$('#grossInhalt').innerHTML=`<img src="${esc(m.vorschau||m.url||m.klein||'')}" alt="${esc(m.titel)}">`;$('#grossTitel').textContent=`${m.titel} (${i+1}/${l.length})`};
  gross('',``,[['‹',()=>{i=(i-1+l.length)%l.length;male()}],['›',()=>{i=(i+1)%l.length;male()}],['Original laden',()=>datei('medium',l[i].id,'laden')]]);male();
}
function zeigeFilm(id){
  const m=medien(['video']).find(x=>x.id===id);if(!m)return;
  gross(m.titel,`<video controls autoplay playsinline preload="metadata" ${m.vorschau?`poster="${esc(m.vorschau)}"`:''} src="${esc(m.url||'')}"></video>`,[['Film laden',()=>datei('medium',m.id,'laden')]]);
}

/* Kontakt und Modell */
R.kontakt=()=>{
  const k=P.seite.kontakt||{},b=k.buero;
  $('#kontakt').innerHTML=`<h2>Kontakt</h2><div class="kg" style="margin-top:12px">${b?`<div class="card"><span class="meta">Architektur</span><h2 style="margin-top:4px">${esc(b.name||'')}</h2>${b.adresse?`<p class="meta" style="margin-top:4px">${esc(b.adresse)}</p>`:''}${b.telefon?`<p style="margin-top:6px"><a class="lnk" href="tel:${esc(String(b.telefon).replace(/[^+0-9]/g,''))}">${esc(b.telefon)}</a></p>`:''}</div>`:''}${(k.personen||[]).map(x=>`<div class="card"><span class="meta">${esc(x.rolle||'')}</span><h2 style="margin-top:4px">${esc(x.name||'')}</h2>${x.mail?`<p style="margin-top:6px"><a class="lnk" href="mailto:${esc(x.mail)}">${esc(x.mail)}</a></p>`:''}${x.telefon?`<p class="meta">${esc(x.telefon)}</p>`:''}</div>`).join('')}</div>`;
};
R.modell=()=>{
  const l=medien(['modell']);
  $('#modell').innerHTML=`<h2>Modell</h2><p class="meta" style="margin:6px 0 12px">Das Modell (IFC) aus Archicad. Die Ansicht im Browser kommt als Nächstes.</p>${l.map(m=>`<div class="card" style="margin-bottom:12px"><b>${esc(m.titel)}</b><p class="meta">${[datum(m.datum),groesse(m.datei?.groesse)].filter(Boolean).join(' · ')}</p><div class="row" style="margin-top:8px"><button data-datei="medium|${m.id}|laden">IFC laden</button></div></div>`).join('')}`;
};

/* ---------- Dateien öffnen und laden ---------- */
async function datei(art,id,zweck){
  const fenster=zweck==='oeffnen'?window.open('about:blank','_blank'):null;
  try{const r=await tuer('datei',{projekt:projektId,art,id,zweck});if(fenster)fenster.location.href=r.url;else location.href=r.url}
  catch(e){if(fenster)fenster.close();meldung('Die Datei konnte nicht geöffnet werden.')}
}

/* ---------- Bearbeiten (nur Büro mit Konto des Office) ---------- */
let pdfjsP=null;
const pdfJs=()=>pdfjsP||(pdfjsP=import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs').then(m=>{m.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';return m}));
const sicherName=n=>String(n||'datei').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9._-]+/g,'-').replace(/^[-.]+|[-.]+$/g,'').slice(0,120)||'datei';
const zufall=()=>`${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
const uid=()=>konto.session.user.id;
async function ordner(name){
  const q=office.from('minds_work_folders').select('id').eq('project_id',projektId);
  let {data:w}=await q.is('parent_id',null).eq('name','Pages').limit(1).maybeSingle();
  if(!w){const r=await office.from('minds_work_folders').insert({user_id:uid(),project_id:projektId,parent_id:null,name:'Pages',sort_order:0}).select('id').single();if(r.error)throw r.error;w=r.data}
  if(!name)return w.id;
  let {data:u}=await office.from('minds_work_folders').select('id').eq('project_id',projektId).eq('parent_id',w.id).eq('name',name).limit(1).maybeSingle();
  if(!u){const r=await office.from('minds_work_folders').insert({user_id:uid(),project_id:projektId,parent_id:w.id,name,sort_order:0}).select('id').single();if(r.error)throw r.error;u=r.data}
  return u.id;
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
  if(!g)return null;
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

function ausDateiname(name){
  let n=name.replace(/\.pdf$/i,'');let index=null;
  const va=n.match(/(?:^|[_\s-])(VA\s?\d{1,2})(?=$|[_\s-])/i);if(va){index=va[1].replace(/\s/,'').toUpperCase();n=n.replace(va[0],' ')}
  const ix=n.match(/(?:^|[_\s-])(?:index|idx)[_\s-]?([a-z])(?=$|[_\s-])/i);if(!index&&ix){index=ix[1].toLowerCase();n=n.replace(ix[0],' ')}
  const ms=n.match(/1\s?[:-]\s?(\d{1,4})/);const massstab=ms?'1:'+ms[1]:null;if(ms)n=n.replace(ms[0],' ');
  return {titel:n.replace(/_+/g,' ').replace(/\s+-\s*$/,'').replace(/\s{2,}/g,' ').trim()||name,index,massstab};
}
const gruppeAus=t=>{const s=norm(t);return /grundriss/.test(s)?'grundrisse':/ansicht/.test(s)?'ansichten':/schnitt/.test(s)?'schnitte':/lageplan|schwarzplan/.test(s)?'lage':/detail/.test(s)?'details':/nachweis|grz|gfz/.test(s)?'nachweise':'sonstige'};
function naechsterIndex(plan,art){
  const ix=(plan?.indizes||[]).map(i=>i.index_bez);
  if(art==='vorabzug'){const n=Math.max(0,...ix.map(x=>+((/^VA(\d+)$/i.exec(x)||[])[1]||0)));return 'VA'+String(n+1).padStart(2,'0')}
  if(art==='freigabe'){const l=ix.filter(x=>/^[a-z]$/.test(x)).sort().pop();return l?String.fromCharCode(l.charCodeAt(0)+1):'a'}
  return '';
}

const AKTION={
  'seite':async()=>{const s=P.seite,b=s.bereiche||{};
    // Terminpläne des Projekts aus dem Office; Bauherrschaft und Fachplanung sehen daraus nur ihre Vorgänge und die Meilensteine.
    let tps=[];try{const r=await office.from('office_terminplan_instances').select('id,phase,updated_at').eq('project_id',projektId).eq('is_archived',false).order('updated_at',{ascending:false});tps=r.data||[]}catch{}
    dlg('Seite bearbeiten',`<label class="f" for="fTitel">Titel</label><input type="text" id="fTitel" value="${esc(s.titel)}"><label class="f" for="fOrt">Ort</label><input type="text" id="fOrt" value="${esc(s.ort||'')}"><label class="f" for="fPhase">Phase</label><input type="text" id="fPhase" value="${esc(s.phase||'')}"><label class="f" for="fTp">Terminplan</label><select id="fTp"><option value="">Kein Terminplan</option>${tps.map(t=>`<option value="${esc(t.id)}" ${t.id===s.terminplan_id?'selected':''}>${esc(t.phase||'Terminplan')} · Stand ${datum(t.updated_at)}</option>`).join('')}</select><p class="meta">Bauherrschaft und Fachplanung sehen daraus nur ihre Vorgänge und die Meilensteine, ohne Notizen und Verantwortliche.</p><p class="f">Bereiche für Bauherrschaft und Fachplanung</p><div class="schalter">${BEREICHE.map(([k,t])=>`<label><input type="checkbox" data-bereich="${k}" ${k==='kosten'?(b.kosten===true?'checked':''):(b[k]!==false?'checked':'')}> ${t}</label>`).join('')}</div>`,
    [['Abbrechen'],['Speichern',true,async()=>{const bereiche={};$$('[data-bereich]').forEach(x=>bereiche[x.dataset.bereich]=x.checked);
      const {error}=await office.from('office_pages_seiten').update({titel:$('#fTitel').value.trim()||s.titel,ort:$('#fOrt').value.trim()||null,phase:$('#fPhase').value.trim()||null,terminplan_id:$('#fTp').value||null,bereiche}).eq('project_id',projektId);if(error)throw error;await laden();meldung('Gespeichert.')}]])},
  'titelbild':()=>dlg('Titelbild ändern',dateiFeld('image/*',false)+'<p class="meta">Das Bild kommt in den Desktop des Projekts (Ordner Pages).</p><p class="fortschritt"></p>',
    [['Abbrechen'],['Übernehmen',true,async d=>{const f=$('#fDateien').files[0];if(!f){schritt(d,'Bitte ein Bild wählen.');return false}schritt(d,'Wird hochgeladen …');
      const b=await createImageBitmap(f);const g=await skaliert(b,2560,.86);const id=await ablegen(f,null,g,f.name.replace(/\.[^.]+$/,'')+'.jpg');
      const {error}=await office.from('office_pages_seiten').update({titelbild_datei_id:id}).eq('project_id',projektId);if(error)throw error;await laden();meldung('Titelbild übernommen.')}]]),
  'stand-neu':()=>dlg('Neuer Planstand',`<label class="f" for="fTitel">Titel</label><input type="text" id="fTitel" placeholder="z. B. Entwurf · Abgabe"><label class="f" for="fArt">Art</label><select class="feld" id="fArt"><option value="praesentation">Präsentation (ohne Index)</option><option value="vorabzug">Vorabzug (VA01, VA02 …)</option><option value="freigabe">Freigabe (Index a, b …)</option></select><label class="f" for="fDatum">Datum</label><input type="date" id="fDatum" value="${heute()}"><label class="f" for="fPhase">Phase</label><input type="text" id="fPhase" value="${esc(P.seite.phase||'')}"><label class="f" for="fNotiz">Notiz (sichtbar)</label><input type="text" id="fNotiz">${sichtFelder(true,true,false)}`,
    [['Abbrechen'],['Anlegen',true,async()=>{const t=$('#fTitel').value.trim();if(!t)return false;
      const r=await office.from('office_pages_staende').insert({project_id:projektId,titel:t,art:$('#fArt').value,datum:$('#fDatum').value||null,phase:$('#fPhase').value.trim()||null,notiz:$('#fNotiz').value.trim()||null,...sichtWerte()}).select('id').single();if(r.error)throw r.error;Z.stand=r.data.id;await laden();location.hash='plaene';meldung('Planstand angelegt. Jetzt die Pläne hochladen.')}]]),
  'plaene-hoch':()=>{const st=standVon(Z.stand);if(!st)return;dlg('Pläne hochladen',`<p class="meta">In «${esc(st.titel)}». Je PDF ein Plan; gleiche Titel werden zur neuen Fassung desselben Plans. Index aus dem Dateinamen (VA01, Index b) oder als nächster der Reihe.</p>${dateiFeld('application/pdf')}<p class="fortschritt"></p>`,
    [['Abbrechen'],['Hochladen',true,async d=>{const fs=[...$('#fDateien').files];if(!fs.length){schritt(d,'Bitte PDFs wählen.');return false}
      let sort=Math.max(0,...P.plaene.map(p=>p.sortierung||0));let n=0;
      for(const f of fs){schritt(d,`${++n}/${fs.length}: ${f.name} …`);const info=ausDateiname(f.name);
        let plan=P.plaene.find(p=>norm(p.titel)===norm(info.titel));
        if(!plan){const r=await office.from('office_pages_plaene').insert({project_id:projektId,titel:info.titel,gruppe:gruppeAus(info.titel),massstab:info.massstab,sortierung:sort+=10}).select('id').single();if(r.error)throw r.error;plan={id:r.data.id,indizes:[]}}
        const id=await ablegen(f,'Pläne');const v=await vorschauAblegen(await pdfVorschau(f).catch(()=>[null,null]),f.name);
        const r=await office.from('office_pages_plan_indizes').insert({project_id:projektId,plan_id:plan.id,stand_id:st.id,index_bez:info.index??naechsterIndex(plan,st.art),datei_id:id,vorschau_pfad:v});if(r.error)throw r.error;
      }
      await laden();meldung(`${fs.length} ${fs.length===1?'Plan':'Pläne'} hochgeladen.`)}]])},
  'hoch':art=>{const alben=[...new Set(medien([art==='video'?'video':art]).map(m=>m.album).filter(Boolean))];
    dlg(art==='dokument'?'Dokumente hochladen':art==='video'?'Film hochladen':'Bilder hochladen',`${dateiFeld(art==='dokument'?'application/pdf,.pdf':art==='video'?'video/mp4,video/webm':'image/jpeg,image/png,image/webp',art!=='video')}<label class="f" for="fAlbum">${art==='dokument'?'Gruppe':'Album'}</label><input type="text" id="fAlbum" list="fAlben" value="${esc(alben[0]||(art==='video'?'Film':art==='dokument'?'Dokumente':'Bilder'))}"><datalist id="fAlben">${alben.map(a=>`<option value="${esc(a)}">`).join('')}</datalist>${sichtFelder()}<p class="meta">Die Dateien kommen in den Desktop des Projekts (Ordner Pages).${art==='video'?' Filme bitte als MP4 bis 50 MB.':''}</p><p class="fortschritt"></p>`,
    [['Abbrechen'],['Hochladen',true,async d=>{const fs=[...$('#fDateien').files];if(!fs.length){schritt(d,'Bitte Dateien wählen.');return false}const sw=sichtWerte(),album=$('#fAlbum').value.trim()||null;let n=0;
      for(const f of fs){schritt(d,`${++n}/${fs.length}: ${f.name} …`);
        const v=await vorschauAblegen(art==='bild'?await bildVorschau(f):art==='video'?await filmVorschau(f):await pdfVorschau(f).catch(()=>[null,null]),f.name);
        const id=await ablegen(f,art==='dokument'?'Dokumente':art==='video'?'Film':'Bilder');
        const r=await office.from('office_pages_medien').insert({project_id:projektId,art,album,titel:f.name.replace(/\.[^.]+$/,'').replace(/[_]+/g,' '),datei_id:id,vorschau_pfad:v,datum:heute(),...sw});if(r.error)throw r.error;
      }
      await laden();meldung('Hochgeladen.')}]])},
  'verlauf-neu':()=>dlg('Eintrag im Verlauf',`<label class="f" for="fDatum">Datum</label><input type="date" id="fDatum" value="${heute()}"><label class="f" for="fArt">Art</label><select class="feld" id="fArt">${Object.entries(VART).map(([k,t])=>`<option value="${k}">${t}</option>`).join('')}</select><label class="f" for="fTitel">Titel</label><input type="text" id="fTitel"><label class="f" for="fText">Text</label><textarea id="fText" rows="3"></textarea>${sichtFelder()}`,
    [['Abbrechen'],['Speichern',true,async()=>{const t=$('#fTitel').value.trim();if(!t)return false;const r=await office.from('office_pages_verlauf').insert({project_id:projektId,datum:$('#fDatum').value||heute(),art:$('#fArt').value,titel:t,text:$('#fText').value.trim()||null,...sichtWerte()});if(r.error)throw r.error;await laden();meldung('Eintrag gespeichert.')}]]),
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
  const t=e.target.closest('button,a,img[data-zoom]');if(!t)return;const d=t.dataset;
  if(d.plan){Z.plan=d.plan;Z.vgl=false;R.plaene();if(innerWidth<900)$('#planDetail').scrollIntoView({behavior:'smooth'})}
  else if(d.gruppe){Z.gruppe=d.gruppe;R.plaene()}
  else if('vgl' in d){Z.vgl=!Z.vgl;R.plaene()}
  else if(d.zoom){const p=P.plaene.find(x=>x.indizes.some(i=>i.id===d.zoom)),f=p?.indizes.find(i=>i.id===d.zoom);if(f)gross(p.titel,`<img src="${esc(f.vorschau)}" alt="${esc(p.titel)}">`,[['PDF öffnen',()=>datei('plan',f.id,'oeffnen')]])}
  else if(d.datei){const [art,id,zweck]=d.datei.split('|');datei(art,id,zweck)}
  else if(d.album){Z.album=d.album;R.bilder()}
  else if(d.bild)zeigeBild(d.bild);
  else if(d.video)zeigeFilm(d.video);
  else if(d.standlink){Z.stand=d.standlink}
  else if(d.aktion){const [a,arg]=d.aktion.split('|');AKTION[a]?.(arg)}
  else if(t.id==='titelbildBtn')AKTION.titelbild();
  else if(d.loeschen){const [tab,id]=d.loeschen.split('|');loeschen(tab,id)}
  else if(d.titelbild){(async()=>{const m=P.medien.find(x=>x.id===d.titelbild);try{const {data,error}=await office.from('office_pages_medien').select('datei_id').eq('id',m.id).single();if(error)throw error;const r=await office.from('office_pages_seiten').update({titelbild_datei_id:data.datei_id}).eq('project_id',projektId);if(r.error)throw r.error;await laden();meldung('Titelbild übernommen.')}catch{meldung('Das hat nicht geklappt.')}})()}
});
document.addEventListener('change',async e=>{
  const s=e.target.dataset?.s;if(!s)return;const [tab,id,feld]=s.split('|');
  try{await setze(tab,id,{[feld]:e.target.checked});const quelle=tab==='office_pages_staende'?P.staende:tab==='office_pages_kosten'?P.kosten:tab==='office_pages_verlauf'?P.verlauf:P.medien;const x=quelle.find(y=>y.id===id);if(x)x[feld]=e.target.checked;meldung('Gespeichert.')}
  catch{e.target.checked=!e.target.checked;meldung('Das hat nicht geklappt.')}
});

start();
})();
