/* Projekt-Hub · die Seite für die Bauherrschaft (08.12.2026, Claude; Gari, 07.12.2026: «Tienes mi OK hazlo como
   propones»). Ein Hub für alle Projekte: jede Person meldet sich mit ihrem eigenen Zugang an (E-Mail und Passwort, beim
   ersten Mal ein eigenes Passwort festlegen) und sieht nur die Projekte, für die die Projektleitung im TBA Office ihr
   einen Zugang angelegt hat. Was die Seite zeigt (Pläne, Dokumente, Termine, Projektverlauf), legt die Projektleitung
   fest; die Datenbank des Hub lässt nur Mitglieder lesen. Dateien öffnen über kurze, signierte Links. */
(()=>{
'use strict';
const H=window.TBA_HUB;
const HUB_URL='https://mmrteayudgywutghpdev.supabase.co';
const HUB_KEY='sb_publishable_P4lOIuijwNF7oleGDoeAuQ_7OLJOaGV';
const BUCKET='project-hub';
const root=document.getElementById('hub');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sb=window.supabase?window.supabase.createClient(HUB_URL,HUB_KEY,{auth:{storageKey:'tba-hub-auth-v1',persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}}):null;
let session=null,projekte=[],aktiv=null,daten=null;

function zeigeKonto(){
  const k=document.getElementById('hubKonto'),wer=document.getElementById('hubWer');
  if(k)k.hidden=!session;if(wer)wer.textContent=session?String(session.user?.email||''):'';
}
function anmeldung(text=''){
  zeigeKonto();
  root.innerHTML='<section class="hub-karte hub-anmeldung"><h1>Projekt-Hub</h1><p class="hub-meta">Pläne, Termine und Unterlagen Ihres Projekts. Bitte melden Sie sich mit Ihrem Zugang an.</p>'+
    '<form id="hubAnmelden"><label>E-Mail<input name="email" type="email" autocomplete="username" required></label>'+
    '<label>Passwort<input name="passwort" type="password" autocomplete="current-password" required></label>'+
    '<button class="hub-haupt" type="submit">Anmelden</button><p class="hub-meldung" role="alert">'+esc(text)+'</p>'+
    '<p class="hub-meta">Passwort vergessen? Bitte melden Sie sich bei Ihrer Projektleitung bei Titus Bernhard Architekten; Sie erhalten ein neues Startpasswort.</p></form></section>';
  const form=document.getElementById('hubAnmelden');
  form.onsubmit=async e=>{
    e.preventDefault();const knopf=form.querySelector('button');knopf.disabled=true;
    const {data,error}=await sb.auth.signInWithPassword({email:form.email.value.trim(),password:form.passwort.value});
    if(error||!data?.session){knopf.disabled=false;form.querySelector('.hub-meldung').textContent='E-Mail oder Passwort stimmt nicht.';return}
    session=data.session;await weiter();
  };
}
function eigenesPasswort(){
  zeigeKonto();
  root.innerHTML='<section class="hub-karte hub-anmeldung"><h1>Eigenes Passwort festlegen</h1><p class="hub-meta">Sie haben sich mit dem Startpasswort angemeldet. Bitte legen Sie jetzt Ihr eigenes Passwort fest (mindestens zehn Zeichen).</p>'+
    '<form id="hubPasswort"><label>Neues Passwort<input name="a" type="password" autocomplete="new-password" minlength="10" required></label>'+
    '<label>Noch einmal<input name="b" type="password" autocomplete="new-password" minlength="10" required></label>'+
    '<button class="hub-haupt" type="submit">Speichern</button><p class="hub-meldung" role="alert"></p></form></section>';
  const form=document.getElementById('hubPasswort');
  form.onsubmit=async e=>{
    e.preventDefault();
    const fehler=H.passwortFehler(form.a.value,form.b.value),m=form.querySelector('.hub-meldung');
    if(fehler){m.textContent=fehler;return}
    const knopf=form.querySelector('button');knopf.disabled=true;
    const {data,error}=await sb.auth.updateUser({password:form.a.value,data:{must_change_password:false}});
    if(error){knopf.disabled=false;m.textContent=/same|different/i.test(error.message||'')?'Bitte ein anderes Passwort als das Startpasswort wählen.':'Das Passwort konnte nicht gespeichert werden.';return}
    if(data?.user)session={...session,user:data.user};
    await weiter();
  };
}
async function weiter(){
  zeigeKonto();
  if(session?.user?.user_metadata?.must_change_password){eigenesPasswort();return}
  root.innerHTML='<p class="hub-meta">Lade Ihre Projekte …</p>';
  const {data:m,error}=await sb.from('project_members').select('project_id').is('entfernt_am',null);
  if(error){root.innerHTML='<section class="hub-karte"><p class="hub-meldung">Der Hub ist gerade nicht erreichbar. Bitte später noch einmal versuchen.</p></section>';return}
  const ids=[...new Set((m||[]).map(x=>x.project_id))];
  const {data:p}=ids.length?await sb.from('projects').select('id,slug,project_name,landing_path,d5_url,contact,bereiche,status').in('id',ids):{data:[]};
  projekte=(p||[]).filter(x=>x.status!=='archiviert').sort((a,b)=>String(a.project_name).localeCompare(String(b.project_name),'de'));
  if(!projekte.length){root.innerHTML='<section class="hub-karte"><h1>Kein Projekt freigegeben</h1><p class="hub-meta">Für diesen Zugang ist gerade kein Projekt freigegeben. Bitte wenden Sie sich an Ihre Projektleitung.</p></section>';return}
  const gemerkt=(()=>{try{return localStorage.getItem('tba-hub-projekt')}catch{return null}})();
  aktiv=projekte.find(x=>x.id===gemerkt)||projekte[0];
  await projektLaden();
}
async function projektLaden(){
  root.innerHTML='<p class="hub-meta">Lade '+esc(aktiv.project_name)+' …</p>';
  try{localStorage.setItem('tba-hub-projekt',aktiv.id)}catch{}
  const b=aktiv.bereiche||{};
  const [d,s,t,v,l]=await Promise.all([
    sb.from('documents').select('id,category,title,file_path,stand_id,sort_order,is_published,document_kind,document_date').eq('project_id',aktiv.id),
    sb.from('document_stands').select('id,category,label,stand_date,is_current').eq('project_id',aktiv.id),
    b.termine===false?Promise.resolve({data:[]}):sb.from('hub_termine').select('titel,datum,hinweis').eq('project_id',aktiv.id),
    b.verlauf===false?Promise.resolve({data:[]}):sb.from('timeline_events').select('id,event_date,category,title,description').eq('project_id',aktiv.id).order('event_date',{ascending:false}).limit(60),
    aktiv.landing_path?sb.storage.from(BUCKET).createSignedUrl(aktiv.landing_path,3600):Promise.resolve({data:null})
  ]);
  const o=H.ordnen(d.data||[],s.data||[]);
  daten={...o,termine:H.termineOrdnen(t.data||[]),verlauf:v.data||[],bild:l.data?.signedUrl||''};
  zeichne();
}
function dateiZeile(x){
  return '<li><button type="button" class="hub-datei" data-pfad="'+esc(x.file_path)+'"><span>'+esc(x.title||'Datei')+'</span>'+
    '<small>'+esc([H.ART[x.document_kind]||'',H.datumLang(x.document_date)].filter(Boolean).join(' · '))+'</small></button></li>';
}
function zeichne(){
  const b=aktiv.bereiche||{},teile=[];
  const wahl=projekte.length>1?'<nav class="hub-projekte" aria-label="Projekte">'+projekte.map(p=>'<button type="button" data-projekt="'+esc(p.id)+'" aria-current="'+(p.id===aktiv.id)+'">'+esc(p.project_name)+'</button>').join('')+'</nav>':'';
  const d5=H.sichererLink(aktiv.d5_url);
  teile.push('<section class="hub-titel">'+(daten.bild?'<img class="hub-bild" src="'+esc(daten.bild)+'" alt="">':'')+
    '<div><p class="hub-meta">Projekt</p><h1>'+esc(aktiv.project_name)+'</h1>'+(d5?'<a class="hub-leise" href="'+esc(d5)+'" target="_blank" rel="noopener noreferrer">3D-Ansicht öffnen</a>':'')+'</div></section>');
  if(b.plaene!==false)teile.push('<section class="hub-karte"><h2>Pläne</h2>'+(daten.stand?'<p class="hub-meta">'+esc(H.standZeile(daten.stand))+'</p>':'')+
    (daten.plaene.length?'<ul class="hub-liste">'+daten.plaene.map(dateiZeile).join('')+'</ul>':'<p class="hub-meta">Noch keine Pläne veröffentlicht.</p>')+'</section>');
  if(b.termine!==false){
    const {kommend,vorbei}=daten.termine;
    const zeile=(x,alt)=>'<li class="'+(alt?'hub-vorbei':'')+'"><span class="hub-datum">'+esc(H.datumLang(x.datum))+'</span><span>'+esc(x.titel)+(x.hinweis?'<small>'+esc(x.hinweis)+'</small>':'')+'</span></li>';
    teile.push('<section class="hub-karte"><h2>Termine</h2>'+(kommend.length||vorbei.length?'<ul class="hub-termine">'+kommend.map(x=>zeile(x,false)).join('')+vorbei.map(x=>zeile(x,true)).join('')+'</ul>':'<p class="hub-meta">Noch keine Termine veröffentlicht.</p>')+'</section>');
  }
  if(b.dokumente!==false&&daten.dokumente.length)teile.push('<section class="hub-karte"><h2>Dokumente</h2><ul class="hub-liste">'+daten.dokumente.map(dateiZeile).join('')+'</ul></section>');
  if(b.verlauf!==false&&daten.verlauf.length)teile.push('<section class="hub-karte"><h2>Projektverlauf</h2><ul class="hub-termine">'+daten.verlauf.map(e=>'<li><span class="hub-datum">'+esc(H.datumLang(e.event_date))+'</span><span>'+esc(e.title)+(e.description?'<small>'+esc(e.description)+'</small>':'')+'</span></li>').join('')+'</ul></section>');
  const kontakt=H.kontaktZeilen(aktiv.contact);
  if(kontakt.length)teile.push('<section class="hub-karte hub-kontakt"><h2>Kontakt</h2><dl>'+kontakt.map(([n,w,k])=>'<dt>'+esc(n)+'</dt><dd>'+
    (k==='email'?'<a href="mailto:'+esc(w)+'">'+esc(w)+'</a>':k==='website'&&H.sichererLink(w)?'<a href="'+esc(H.sichererLink(w))+'" target="_blank" rel="noopener noreferrer">'+esc(w)+'</a>':k==='phone'?'<a href="tel:'+esc(w.replace(/[^\d+]/g,''))+'">'+esc(w)+'</a>':esc(w))+'</dd>').join('')+'</dl></section>');
  root.innerHTML=wahl+teile.join('');
}
root.addEventListener('click',async e=>{
  const p=e.target.closest('[data-projekt]');
  if(p){const x=projekte.find(y=>y.id===p.dataset.projekt);if(x&&x.id!==aktiv.id){aktiv=x;await projektLaden()}return}
  const f=e.target.closest('[data-pfad]');
  if(f){
    // Ein Fenster gleich öffnen (sonst blockiert Safari es), dann den signierten Link setzen.
    const fenster=window.open('about:blank','_blank');
    const {data,error}=await sb.storage.from(BUCKET).createSignedUrl(f.dataset.pfad,300);
    if(error||!data?.signedUrl){if(fenster)fenster.close();alert('Die Datei konnte gerade nicht geöffnet werden.');return}
    if(fenster){try{fenster.opener=null}catch{}fenster.location.href=data.signedUrl}else location.href=data.signedUrl;
  }
});
document.getElementById('hubAbmelden')?.addEventListener('click',async()=>{await sb.auth.signOut();session=null;projekte=[];aktiv=null;anmeldung()});

(async()=>{
  if(!sb||!H){root.innerHTML='<section class="hub-karte"><p class="hub-meldung">Der Hub ist gerade nicht erreichbar.</p></section>';return}
  const {data}=await sb.auth.getSession();session=data?.session||null;
  if(!session){anmeldung();return}
  const {data:u}=await sb.auth.getUser();if(u?.user)session={...session,user:u.user};
  await weiter();
})();
})();
