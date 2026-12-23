/* TBA Office · Leitidee und Notizbuch eines Projekts (22.12.2026, Claude; Edgar Martínez: «es como si el arquitecto en sus
   notizen describe el concepto del proyecto … no deberíamos perderlo de vista», mit Theorie und Referenzfotos).
   Oben der Leitsatz und drei bis fünf Sätze, die man im Plan sieht; darunter das Notizbuch: Notizen, Bilder, Skizzen,
   Referenzen, Theorie. Bilder liegen als Dateien im Ordner «Leitidee» auf dem Desktop des Projekts. Rechnen: leitidee-kern.js,
   Prüfen und Streifen: leitidee-streifen.js. Gezeichnet wird im Skizzenbuch des Projekts (skizzen-laden.js). */
(()=>{
'use strict';
const L=window.TBA_LEITIDEE_KERN,T=window.TBA_LEITIDEE,CHECK=window.TBA_PROJEKT_CHECK,G=window.TBA_GEMEINSAM,sb=window.MINDS_SUPABASE;
const root=document.getElementById('li'),inApp=!!window.WINDOW_NATIVE?.available,params=new URLSearchParams(location.search),UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PROJEKT=UUID.test(params.get('projekt')||'')?params.get('projekt'):null,IM_REITER=window.self!==window.top&&window.name!=='tba-werkzeug';
const s=v=>v===null||v===undefined?'':String(v),esc=t=>s(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const heute=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const $=q=>root.querySelector(q),$$=q=>[...root.querySelectorAll(q)],BUCKET='minds-work';
const safeName=n=>s(n||'bild').normalize('NFKD').replace(/[^a-zA-Z0-9._-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,120)||'bild';
const host=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch{return ''}};
const FELDER={
  notiz:{titel:'Überschrift',text:'Notiz',platz:'Ein Gedanke, ein Satz aus dem Gespräch, eine Beobachtung am Grundstück.'},
  bild:{titel:'Was zeigt das Bild?',text:'Warum zählt es?',platz:'z. B. Das Licht kommt am Nachmittag flach über den Hof.'},
  skizze:{titel:'Was zeigt die Skizze?',text:'Notiz dazu',platz:''},
  modell:{titel:'Welches Modell?',text:'Notiz dazu',platz:''},
  referenz:{titel:'Haus, Ort, Architekt',text:'Was uns daran gefällt',platz:'z. B. Die Treppe ist zugleich der Platz am Fenster.',url:true},
  theorie:{titel:'Der Gedanke',text:'Was er für dieses Haus heißt',platz:'z. B. Die Wand trägt nicht nur, sie macht den Raum.',quelle:true}
};
let ich='',name='',projekt=null,darf=false,stand={da:false,leitidee:{satz:'',saetze:[]},pruefungen:[]},satz='',zeilen=[],eintraege=[],plaene=[],filter={art:'',satz:''},ordnerId=null;
const bilder=new Map();   // file_id → {name,pfad,url}

const zurueck='./app/#section=work&project='+PROJEKT;
function fehler(text){root.innerHTML='<div class="pb-wrap">'+(IM_REITER?'':'<a class="pb-back" href="'+(PROJEKT?zurueck:'./app/#section=tools')+'">‹ '+(PROJEKT?'Zum Projekt':'Werkzeuge')+'</a>')+'<div class="pb-banner warn">'+esc(text)+'</div></div>'}
let meldeUhr=0;
function melde(text,{schlecht=false,rueck=null}={}){
  const e=$('[data-melde]');if(!e)return;clearTimeout(meldeUhr);e.classList.toggle('schlecht',schlecht);e.textContent=text;
  if(rueck){const b=document.createElement('button');b.type='button';b.textContent='Rückgängig';b.onclick=async()=>{b.disabled=true;await rueck();melde('Rückgängig gemacht.')};e.append(' ',b)}
  if(text)meldeUhr=setTimeout(()=>{if(e.isConnected)e.textContent=''},rueck?9000:schlecht?12000:2600);
}
const muss=r=>{if(r?.error)throw Error(r.error.message||s(r.error));return r?.data};

async function start(){
  if(!sb)return fehler('Office-Verbindung nicht verfügbar.');
  if(!PROJEKT)return fehler('Die Leitidee gehört zu einem Projekt. Bitte dort öffnen: Work, dann «Leitidee».');
  const {data,error}=await sb.auth.getSession(),session=data?.session;
  if(error||!session){if(inApp){void window.WINDOW_NATIVE.call('session.signIn');return fehler('Bitte in der App anmelden.')}if(IM_REITER)return fehler('Bitte in TBA Office neu anmelden.');location.href='./';return}
  ich=session.user.id;
  try{
    const [mi,pr,te,st,ei,tp]=await Promise.all([
      sb.from('office_members').select('user_id,display_name,role,is_active').eq('user_id',ich).maybeSingle(),
      sb.from('office_projects').select('id,number,name,status,projektleiter_id').eq('id',PROJEKT).maybeSingle(),
      sb.from('office_project_members').select('user_id').eq('project_id',PROJEKT).eq('user_id',ich).limit(1),
      T.laden(sb,PROJEKT),
      sb.from('office_leitidee_eintraege').select('id,art,titel,text,quelle,url,file_id,satz_ids,sort_order,archiviert,created_by,created_at').eq('project_id',PROJEKT).eq('archiviert',false).order('created_at',{ascending:false}).limit(400),
      sb.from('office_terminplan_instances').select('id,phase,state').eq('project_id',PROJEKT).eq('is_archived',false).limit(20)
    ]);
    if(!mi.data?.is_active)return fehler('Kein Zugriff auf TBA Office.');name=s(mi.data.display_name);
    projekt=pr.data;if(!projekt)return fehler('Dieses Projekt gibt es nicht, oder es fehlt der Zugriff.');
    imTeam=!!te.data?.length;darf=mi.data.role==='admin'||projekt.projektleiter_id===ich||imTeam;
    if(!darf)return fehler('Die Leitidee sieht das Projektteam. Die Projektleitung nimmt Sie ins Team auf.');
    if(!st||ei.error)return fehler('Die Leitidee ist gerade nicht erreichbar. Bitte noch einmal öffnen.');
    stand=st;satz=s(st.leitidee.satz);zeilen=L.saetze(st.leitidee.saetze);gemeinsam={id:PROJEKT,fassung:s(st.leitidee.updated_at),basis:{satz,saetze:G.kopie(st.leitidee.saetze||[])}};if(!zeilen.length)zeilen=[{id:'s1',text:'',wo:''}];eintraege=ei.data||[];plaene=tp.data||[];
    zeige();await ladeBilder();
    if(params.get('pruefen')==='1')pruefen({terminplan:params.get('plan')||'',vorgang:params.get('vorgang')||''});
  }catch(e){console.error('Leitidee',e);fehler(e?.message||'Die Leitidee ist nicht erreichbar.')}
}

// ---------- Leitsatz und Sätze ----------
const wachsen=t=>{t.style.height='auto';t.style.height=t.scrollHeight+'px'};
function zeige(){
  const b=L.BEISPIELE[projekt.number?.charCodeAt?.(projekt.number.length-1)%2||0];
  root.innerHTML='<div class="pb-wrap li">'+(IM_REITER?'':'<a class="pb-back" href="'+zurueck+'">‹ Zum Projekt</a>')+
    '<section class="li-idee" aria-label="Leitidee"><div class="li-oben"><p class="kicker">Leitidee · '+esc(projekt.number+' '+projekt.name)+'</p><span class="li-melde" data-melde role="status"></span><div class="li-oben-knoepfe"><button type="button" class="btn" data-pruefen>Ist sie noch da?</button><button type="button" class="btn btn-quiet" data-drucken>Drucken</button></div></div>'+
    '<textarea class="li-satz" rows="1" maxlength="600" data-satz-haupt aria-label="Die Leitidee in einem Satz" placeholder="Was muss dieses Haus können?">'+esc(satz)+'</textarea><p class="li-beispiel" data-beispiel>Zum Beispiel: «'+esc(b.satz)+'»</p></section>'+
    '<div data-blatt></div>'+
    '<section class="li-saetze" aria-labelledby="liSaetze"><div class="li-kopf"><h2 id="liSaetze">Daran erkennt man sie</h2><p class="meta">Drei bis fünf Sätze, die man im Plan oder im Bild sieht.</p></div><ol data-saetze></ol><div class="li-aktionen"><button type="button" class="btn btn-quiet" data-satz-neu>+ Satz</button></div><div data-geprueft></div></section>'+
    '<section class="li-buch" aria-labelledby="liBuch"><div class="li-kopf"><h2 id="liBuch">Notizbuch</h2><div class="li-neu" role="group" aria-label="Ins Notizbuch"><button type="button" class="btn" data-neu="notiz">Notiz</button><button type="button" class="btn" data-neu="bild">Bild</button><button type="button" class="btn" data-neu="skizze">Skizze</button><button type="button" class="btn" data-neu="referenz">Referenz</button><button type="button" class="btn" data-neu="theorie">Theorie</button></div></div>'+
    '<div class="li-filter" data-filter></div><div class="li-wand" data-wand></div><input type="file" data-datei accept="image/*,.heic,.heif" multiple hidden></section></div>';
  zeigeSaetze();zeigeGeprueft();zeigeBuch();$$('textarea').forEach(wachsen);beispiel();
}
function beispiel(){const e=$('[data-beispiel]');if(e)e.hidden=!!satz.trim();const p=$('[data-pruefen]');if(p)p.disabled=!L.vorhanden({satz,saetze:zeilen})}
function zeigeSaetze(){
  const bsp=L.BEISPIELE[0].saetze;
  $('[data-saetze]').innerHTML=zeilen.map((x,i)=>'<li data-satz="'+x.id+'"><span class="li-nr" aria-hidden="true">'+(i+1)+'</span><div><textarea rows="1" maxlength="300" data-feld="text" aria-label="Satz '+(i+1)+'" placeholder="'+esc(bsp[i%bsp.length][0])+'">'+esc(x.text)+'</textarea><input type="text" maxlength="160" data-feld="wo" aria-label="Wo man es sieht" placeholder="Wo man es sieht: '+esc(bsp[i%bsp.length][1])+'" value="'+esc(x.wo||'')+'"></div><span>'+T.punkte(L.verlauf(stand.pruefungen,x.id))+'</span><button type="button" class="li-weg" data-satz-weg aria-label="Satz '+(i+1)+' entfernen" title="Entfernen">×</button></li>').join('');
  $('[data-satz-neu]').hidden=zeilen.length>=L.MAX;$$('[data-saetze] textarea').forEach(wachsen);
}
function zeigeGeprueft(){
  const p=stand.pruefungen,e=$('[data-geprueft]');if(!e)return;
  e.innerHTML=p.length?'<details class="li-geprueft"><summary>Zuletzt geprüft: '+esc(L.anlassMitTag(p[0].anlass,p[0].created_at))+': '+esc(L.zusammen(p[0].antworten))+'</summary><ul>'+p.slice(0,20).map(x=>'<li><b>'+esc(L.anlassMitTag(x.anlass,x.created_at))+'</b>'+(x.antworten||[]).map(a=>'<span><i class="li-punkt '+esc(a.ist)+'" aria-hidden="true"></i>'+esc(a.text)+' <em>'+esc(L.istName(a.ist))+(a.notiz?': '+esc(a.notiz):'')+'</em></span>').join('')+'</li>').join('')+'</ul></details>':'';
}
// Auf welchem gemeinsamen Stand diese Seite weiterschreibt; neuMalen: Während jemand in einem Satz schreibt, wird die Liste erst danach neu gemalt.
let uhr=0,offen=false,kette=Promise.resolve(),neuMalen=false,gemeinsam={id:PROJEKT,fassung:'',basis:{satz:'',saetze:[]}};
function sichern(){offen=true;clearTimeout(uhr);uhr=setTimeout(()=>void schreibe(),900)}
function schreibe(){
  clearTimeout(uhr);if(!offen)return kette;offen=false;
  const werte={satz:satz.trim().slice(0,600),saetze:L.saetze(zeilen)};
  kette=kette.then(async()=>{
    let r;const z=gemeinsam;
    if(!z.fassung){
      const n=await sb.from('office_leitideen').insert({project_id:PROJEKT,...werte}).select('updated_at');
      if(!n.error&&n.data?.length){z.fassung=s(n.data[0].updated_at);z.basis=G.kopie(werte);r={ok:true,felder:werte}}
      else if(s(n.error?.code)==='23505')z.fassung='1970-01-01T00:00:00Z';   // im selben Moment hat sie jemand anderes begonnen
      else r={fehler:n.error||{}};
    }
    // Hat inzwischen jemand anderes geschrieben, steht danach beides da (gemeinsam-kern.js).
    r=r||await G.speichere(sb,'office_leitideen',z,werte,'','project_id');
    if(!r.ok){offen=true;melde('Nicht gespeichert'+(r.fehler?.message?': '+r.fehler.message:'')+'. Ihr Text bleibt hier stehen.',{schlecht:true});return}
    stand.da=true;stand.leitidee={...stand.leitidee,...r.felder};if(!r.anders)return melde('Gespeichert');
    const jetzt=G.drei(werte,{satz:satz.trim().slice(0,600),saetze:L.saetze(zeilen)},r.felder);satz=s(jetzt.satz);zeilen=L.saetze(jetzt.saetze);if(!zeilen.length)zeilen=[{id:'s1',text:'',wo:''}];
    const h=$('[data-satz-haupt]');if(h&&h!==document.activeElement){h.value=satz;wachsen(h)}if(!document.activeElement?.closest?.('[data-saetze]'))zeigeSaetze();else neuMalen=true;zeigeBuch();beispiel();melde('Jemand hat die Leitidee inzwischen auch geändert. Jetzt steht beides hier.');
  }).catch(e=>{offen=true;melde('Nicht gespeichert: '+(e?.message||e),{schlecht:true})});
  return kette;
}
function pruefen(ziel){
  const blatt=$('[data-blatt]');if(!blatt||!L.vorhanden({satz,saetze:zeilen}))return;
  stand.leitidee={...stand.leitidee,satz:satz.trim(),saetze:L.saetze(zeilen)};
  let a=L.anlaesse(plaene,heute(),{abgabe:CHECK?.ABGABE,ohneCode:CHECK?.ohneCode});
  if(ziel?.vorgang)a=[...a.filter(x=>x.bezug.vorgang===ziel.vorgang&&(!ziel.terminplan||x.bezug.terminplan===ziel.terminplan)),...a.filter(x=>x.bezug.vorgang!==ziel.vorgang)];
  const liste=$('.li-saetze'),zu=()=>{blatt.innerHTML='';liste.hidden=false;$$('[data-saetze] textarea').forEach(wachsen);$('[data-pruefen]')?.focus()};
  void schreibe().then(()=>T.pruefen(blatt,{sb,projekt:PROJEKT,stand,anlaesse:a,abbrechen:zu,fertig:z=>{zu();zeigeSaetze();zeigeGeprueft();melde('Festgehalten: '+L.zusammen(z.antworten)+'.')}})).then(()=>{liste.hidden=true;blatt.scrollIntoView({block:'nearest',behavior:'smooth'})});
}

// ---------- Notizbuch ----------
async function ladeBilder(){
  const ids=[...new Set(eintraege.map(e=>e.file_id).filter(id=>id&&!bilder.has(id)))];if(!ids.length)return;
  const {data}=await sb.from('minds_work_files').select('id,name,storage_path,skizze:metadata->>skizze').in('id',ids);if(!data?.length)return;
  const {data:l}=await sb.storage.from(BUCKET).createSignedUrls(data.map(f=>f.storage_path),3600);
  data.forEach((f,i)=>bilder.set(f.id,{name:f.name,pfad:f.storage_path,url:l?.[i]?.signedUrl||'',skizze:f.skizze||''}));zeigeWand();
}
function zeigeBuch(){
  const n=L.zaehlen(eintraege),l=L.saetze(zeilen),e=$('[data-filter]'),k=(an,attr,text)=>'<button type="button" class="li-chip" aria-pressed="'+an+'" '+attr+'>'+text+'</button>';
  e.innerHTML=(eintraege.length?k(!filter.art&&!filter.satz,'data-f-alle','Alle '+eintraege.length)+L.ARTEN.filter(([a])=>n[a]).map(([a,,m])=>k(filter.art===a,'data-f-art="'+a+'"',esc(m)+' '+n[a])).join('')+
    (l.length&&eintraege.some(x=>(x.satz_ids||[]).length)?'<span class="li-filter-saetze" role="group" aria-label="Zu Satz">'+l.map((x,i)=>k(filter.satz===x.id,'data-f-satz="'+x.id+'" title="'+esc(x.text)+'"','Satz '+(i+1))).join('')+'</span>':''):'')+
    (!imTeam&&eintraege.some(x=>x.file_id)?'<button type="button" class="li-chip" data-insteam>Bilder sieht nur das Projektteam. Ins Team aufnehmen</button>':'')+'<button type="button" class="li-chip li-andere" data-andere>Aus anderen Projekten …</button>';
  zeigeWand();
}
function karte(e){
  const b=e.file_id?bilder.get(e.file_id):null,l=L.saetze(zeilen),nr=(e.satz_ids||[]).map(id=>l.findIndex(x=>x.id===id)+1).filter(Boolean).sort();
  return '<article class="li-karte '+esc(e.art)+(e.file_id?' mit-bild':'')+'"><button type="button" data-eintrag="'+esc(e.id)+'" aria-label="'+esc((L.ART.get(e.art)||[])[1]+(e.titel?': '+e.titel:''))+'">'+
    (e.file_id?'<span class="li-bild">'+(b?.url?'<img src="'+esc(b.url)+'" alt="'+esc(e.titel||b.name||'')+'" loading="lazy" decoding="async">':'')+'</span>':'')+
    (e.titel||e.text||e.quelle||e.url||nr.length?'<span class="li-worte">'+(e.titel?'<b>'+esc(e.titel)+'</b>':'')+(e.text?'<span class="li-text">'+esc(e.text)+'</span>':'')+(e.quelle?'<small>'+esc(e.quelle)+'</small>':'')+(e.url?'<small>'+esc(host(e.url))+'</small>':'')+(nr.length?'<span class="li-zu">'+nr.map(n=>'<i title="'+esc(l[n-1].text)+'">'+n+'</i>').join('')+'</span>':'')+'</span>':'')+'</button></article>';
}
function zeigeWand(){
  const w=$('[data-wand]');if(!w)return;const l=L.ordnen(L.filtern(eintraege,filter));
  w.innerHTML=l.length?l.map(karte).join(''):'<div class="li-leer"><p>'+(eintraege.length?'Hier gibt es noch nichts mit diesem Filter.':'Noch leer. Ein Foto, ein Satz oder eine Skizze genügt.')+'</p>'+(eintraege.length?'':'<p class="meta">Bilder lassen sich auch hierher ziehen oder mit Strg+V einfügen.</p>')+'</div>';
}
async function anlegen(werte){
  const e=L.eintrag(werte),r=muss(await sb.from('office_leitidee_eintraege').insert({project_id:PROJEKT,...e,file_id:werte.file_id||null,sort_order:Math.max(0,...eintraege.map(x=>x.sort_order||0))+1}).select('id,art,titel,text,quelle,url,file_id,satz_ids,sort_order,archiviert,created_by,created_at').single());
  eintraege.unshift(r);filter={art:'',satz:''};return r;
}

// Bilder: große Fotos werden für das Notizbuch kleiner, Zeichnungen bleiben, wie sie sind.
async function verkleinern(file){
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size<2.5e6)return file;
  try{
    const b=await createImageBitmap(file,{imageOrientation:'from-image'}),f=Math.min(1,2600/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.round(b.width*f);c.height=Math.round(b.height*f);c.getContext('2d').drawImage(b,0,0,c.width,c.height);b.close?.();
    const o=await new Promise(ja=>c.toBlob(ja,'image/jpeg',.86));return o&&o.size<file.size?new File([o],file.name.replace(/\.\w+$/,'')+'.jpg',{type:'image/jpeg',lastModified:file.lastModified}):file;
  }catch{return file}
}
async function ordner(){
  if(ordnerId)return ordnerId;
  const frage=()=>sb.from('minds_work_folders').select('id').eq('project_id',PROJEKT).is('parent_id',null).eq('name',L.ORDNER).maybeSingle();
  let d=muss(await frage());
  if(!d){const r=await sb.from('minds_work_folders').insert({project_id:PROJEKT,parent_id:null,name:L.ORDNER,sort_order:5}).select('id').single();d=r.error?muss(await frage()):r.data}
  if(!d)throw Error('Der Ordner «Leitidee» ließ sich nicht anlegen.');
  return ordnerId=d.id;
}
// Wer leitet und nicht im Team ist, kann keine Bilder sehen oder ablegen (shared/projekt-team.js).
let imTeam=true;
async function insTeam(){if(!imTeam)imTeam=await window.TBA_PROJEKTTEAM.sicher({sb,projekt,ich});return imTeam}
async function bildSpeichern(original,dazu={}){
  if(!await insTeam())throw Error('Bilder ablegen kann nur das Projektteam');
  const prep=await Promise.resolve(window.MINDS_DATEI_VORBEREITUNG?.vorbereiten?.(original)).catch(()=>null)||{file:original,metadata:{}},file=await verkleinern(prep.file||original);
  if(!/^image\//.test(file.type||'')&&!/\.(jpe?g|png|webp|gif|svg)$/i.test(file.name))throw Error('«'+original.name+'» ist kein Bild.');
  const o=await ordner(),pfad=ich+'/'+PROJEKT+'/'+o+'/'+Date.now()+'-'+Math.random().toString(36).slice(2,8)+'-'+safeName(file.name);
  muss(await sb.storage.from(BUCKET).upload(pfad,file,{contentType:file.type||'application/octet-stream',upsert:false}));
  const r=await sb.from('minds_work_files').insert({project_id:PROJEKT,folder_id:o,name:file.name.slice(0,250),mime_type:file.type||'application/octet-stream',size_bytes:file.size,storage_path:pfad,source_kind:'image',metadata:{last_modified:file.lastModified||null,leitidee:true,...(prep.metadata||{}),...dazu}}).select('id,name,storage_path').single();
  if(r.error){try{await sb.storage.from(BUCKET).remove([pfad])}catch{}throw Error(r.error.message)}
  bilder.set(r.data.id,{name:r.data.name,pfad,url:URL.createObjectURL(file),skizze:dazu.skizze||''});return r.data.id;
}
async function bilderAufnehmen(liste){
  const alle=[...liste].filter(f=>/^image\//.test(f.type)||/\.(heic|heif|jpe?g|png|webp|gif)$/i.test(f.name)),fehlt=[];if(!alle.length||!await insTeam())return;let n=0;
  for(const f of alle){melde(alle.length>1?'Bild '+(n+1)+' von '+alle.length+' wird gespeichert …':'Bild wird gespeichert …');try{await anlegen({art:'bild',file_id:await bildSpeichern(f)});n++;zeigeBuch()}catch(e){fehlt.push(f.name+' ('+(e?.message||e)+')')}}
  melde(fehlt.length?'Nicht gespeichert: '+fehlt.join(', '):n===1?'Bild gespeichert.':n+' Bilder gespeichert.',{schlecht:!!fehlt.length});
}
/* Gezeichnet wird im Skizzenbuch des Projekts: Dort bleibt jeder Strich änderbar. Ins Notizbuch kommt das Bild der Skizze; zeichnet jemand hier
   weiter, zeigt der Eintrag danach das neue. vorher: der Eintrag, auf dessen Bild gezeichnet wird. */
let zeichnet=false;
async function skizzieren(vorher=null){
  if(zeichnet)return;zeichnet=true;
  try{
    if(!await insTeam())return melde('Zeichnen kann nur das Projektteam.',{schlecht:true});melde('Das Skizzenbuch wird geöffnet …');
    const {tisch:T_,speicher:V}=await window.TBA_SKIZZEN_LADEN(),b=vorher?.file_id?bilder.get(vorher.file_id):null;let z=b?.skizze?await V.eine(sb,b.skizze).catch(()=>null):null;const weiter=!!z;
    if(z?.archiviert)z=await V.aendere(sb,z.id,{archiviert:false})||z;if(!z)z=await V.anlegen(sb,{projekt:PROJEKT,ich,titel:vorher?.titel?'Skizze zu «'+vorher.titel+'»':''});melde('');
    await new Promise(fertig=>{void T_.oeffne({ort:document.body,sb,ich,name,skizze:z,projekt,mitBild:true,neu:!weiter&&vorher?.file_id?t=>t.unterlage({datei_id:vorher.file_id,plan:{name:b?.name||'Bild'}}):null,zurueck:async({leer,geaendert,bild})=>{
      fertig();
      try{
        if(leer&&!weiter){await V.aendere(sb,z.id,{archiviert:true});await V.loesche(sb,z.id);return}
        if(!geaendert)return;const blob=await bild;if(!blob)return melde('Die Skizze liegt im Skizzenbuch; ihr Bild ließ sich nicht machen.',{schlecht:true});
        const id=await bildSpeichern(new File([blob],'Skizze '+heute()+'.png',{type:'image/png',lastModified:Date.now()}),{skizze:z.id});
        if(weiter){muss(await sb.from('office_leitidee_eintraege').update({file_id:id}).eq('id',vorher.id).select('id'));vorher.file_id=id;zeigeBuch();melde('Skizze erneuert.')}
        else{await anlegen({art:'skizze',file_id:id,titel:s(z.titel),satz_ids:vorher?.satz_ids||[]});zeigeBuch();melde('Skizze gespeichert, im Notizbuch und im Skizzenbuch.')}
      }catch(e){melde('Nicht gespeichert: '+(e?.message||e)+'. Die Skizze selbst liegt im Skizzenbuch.',{schlecht:true})}
    }})});
  }catch(e){console.warn('Skizze',e);melde(e?.message||'Das Skizzenbuch lässt sich gerade nicht öffnen.',{schlecht:true})}finally{zeichnet=false}
}

// ---------- Ein Eintrag: ansehen und ändern ----------
function eintragDialog(e,neu=false){
  const F=FELDER[e.art]||FELDER.notiz,l=L.saetze(zeilen),d=document.createElement('dialog'),b=e.file_id?bilder.get(e.file_id):null;let neuesBild=null;
  d.className='li-dialog'+(e.file_id?' mit-bild':'');d.setAttribute('aria-labelledby','liDialogTitel');
  d.innerHTML='<form method="dialog">'+(b?.url?'<div class="li-gross"><img src="'+esc(b.url)+'" alt="'+esc(e.titel||'')+'"></div>':'')+'<div class="li-dialog-innen"><div class="li-kopf"><h2 id="liDialogTitel">'+esc((L.ART.get(e.art)||[])[1])+'</h2><span>'+(e.file_id&&b?.url?'<button type="button" class="btn btn-quiet" data-zeichnen>'+(b.skizze?'Weiterzeichnen':'Darauf zeichnen')+'</button>':'')+(e.url?'<a class="btn btn-quiet" href="'+esc(e.url)+'" target="_blank" rel="noopener noreferrer">Link öffnen</a>':'')+'</span></div>'+
    (e.art==='notiz'&&neu?'':'<label class="li-feld"><span>'+esc(F.titel)+'</span><input class="pb-input" name="titel" maxlength="240" value="'+esc(e.titel||'')+'" autocomplete="off"></label>')+
    (F.quelle||e.quelle?'<label class="li-feld"><span>Quelle</span><input class="pb-input" name="quelle" maxlength="400" placeholder="Autor, Werk, Jahr" value="'+esc(e.quelle||'')+'" autocomplete="off"></label>':'')+
    '<label class="li-feld"><span>'+esc(F.text)+'</span><textarea class="pb-input" name="text" rows="'+(e.art==='notiz'?7:4)+'" maxlength="8000" placeholder="'+esc(F.platz)+'">'+esc(e.text||'')+'</textarea></label>'+
    (F.url||e.url?'<label class="li-feld"><span>Link</span><input class="pb-input" name="url" type="url" inputmode="url" maxlength="1000" placeholder="https://…" value="'+esc(e.url||'')+'"></label>':'')+
    (!e.file_id&&e.art!=='notiz'?'<label class="li-feld"><span>Bild</span><input type="file" name="bild" accept="image/*,.heic,.heif"></label>':'')+
    (l.length?'<div class="li-feld" role="group" aria-label="Gehört zu"><span>Gehört zu</span><div class="li-zuordnen">'+l.map((x,i)=>'<label><input type="checkbox" name="satz" value="'+x.id+'"'+((e.satz_ids||[]).includes(x.id)?' checked':'')+'><i>'+(i+1)+'</i><span>'+esc(x.text)+'</span></label>').join('')+'</div></div>':'')+
    '<p class="li-melde" role="status"></p><div class="li-aktionen"><button type="submit" class="btn btn-primary" value="sichern">'+(neu?'Ins Notizbuch':'Speichern')+'</button><button type="button" class="btn btn-quiet" data-zu>Abbrechen</button><span class="li-schub"></span>'+
    (neu?'':'<button type="button" class="btn btn-quiet btn-danger" data-entfernen>Entfernen</button>')+'</div></div></form>';
  document.body.append(d);d.showModal();const f=d.querySelector('form'),m=d.querySelector('.li-melde');
  (f.elements.namedItem(e.art==='notiz'?'text':'titel')||f.elements.text)?.focus();
  d.addEventListener('close',()=>d.remove());f.querySelector('[data-zu]').onclick=()=>d.close();
  f.querySelector('[data-zeichnen]')?.addEventListener('click',()=>{d.close();void skizzieren(e)});
  f.querySelector('[data-entfernen]')?.addEventListener('click',async()=>{
    const r=await sb.from('office_leitidee_eintraege').update({archiviert:true}).eq('id',e.id).select('id');if(r.error){m.textContent='Nicht entfernt: '+r.error.message;return}
    eintraege=eintraege.filter(x=>x!==e);d.close();zeigeBuch();
    melde('Entfernt.',{rueck:async()=>{const z=await sb.from('office_leitidee_eintraege').update({archiviert:false}).eq('id',e.id).select('id');if(!z.error){eintraege.push(e);zeigeBuch()}}});
  });
  f.onsubmit=async ev=>{
    ev.preventDefault();const v=n=>f.elements.namedItem(n)?.value??undefined,werte=L.eintrag({art:e.art,titel:v('titel')??e.titel,text:v('text'),quelle:v('quelle')??e.quelle,url:v('url')??e.url,satz_ids:[...f.querySelectorAll('[name=satz]:checked')].map(x=>x.value)}),datei=f.elements.namedItem('bild')?.files?.[0];
    if(s(v('url')).trim()&&!werte.url){m.textContent='Der Link beginnt mit https://.';return}
    if(L.leer({...werte,file_id:e.file_id})&&!datei){m.textContent='Noch steht nichts darin.';return}
    f.querySelectorAll('button').forEach(x=>x.disabled=true);m.textContent='Wird gespeichert …';
    try{
      if(datei&&!neuesBild)neuesBild=await bildSpeichern(datei);const file_id=neuesBild||e.file_id||null;
      if(neu)await anlegen({...werte,file_id});else{muss(await sb.from('office_leitidee_eintraege').update({...werte,file_id}).eq('id',e.id).select('id'));Object.assign(e,werte,{file_id})}
      d.close();zeigeBuch();melde('Gespeichert');
    }catch(x){f.querySelectorAll('button').forEach(y=>y.disabled=false);m.textContent='Nicht gespeichert: '+(x?.message||x)}
  };
}
// Was in anderen Projekten schon im Notizbuch steht: Referenzen, die einmal gefallen haben, gehören nicht nur einem Haus.
async function ausAnderen(){
  const d=document.createElement('dialog');d.className='li-dialog li-andere-dialog';d.setAttribute('aria-label','Aus anderen Projekten');d.innerHTML='<div class="li-dialog-innen"><div class="li-kopf"><h2>Aus anderen Projekten</h2><button type="button" class="btn btn-quiet" data-zu>Schließen</button></div><p class="meta">Referenzen, Theorie und Bilder aus Projekten, in deren Team Sie sind. Übernehmen legt eine Kopie an.</p><div class="li-wand klein" data-liste><p class="meta">Wird geladen …</p></div><p class="li-melde" role="status"></p></div>';
  document.body.append(d);d.showModal();d.addEventListener('close',()=>d.remove());d.querySelector('[data-zu]').onclick=()=>d.close();
  const liste=d.querySelector('[data-liste]'),m=d.querySelector('.li-melde');
  try{
    const r=(muss(await sb.from('office_leitidee_eintraege').select('id,project_id,art,titel,text,quelle,url,file_id,satz_ids,created_at').neq('project_id',PROJEKT).eq('archiviert',false).in('art',['referenz','theorie','bild']).order('created_at',{ascending:false}).limit(120))||[]).map(x=>({...x,satz_ids:[]}));
    if(!r.length){liste.innerHTML='<p class="meta">Dort steht noch nichts.</p>';return}
    const namen=new Map((muss(await sb.from('office_projects').select('id,number,name').in('id',[...new Set(r.map(x=>x.project_id))]))||[]).map(p=>[p.id,p.number+' '+p.name]));
    const ids=[...new Set(r.map(x=>x.file_id).filter(Boolean))],f=ids.length?muss(await sb.from('minds_work_files').select('id,name,storage_path').in('id',ids))||[]:[],u=f.length?(await sb.storage.from(BUCKET).createSignedUrls(f.map(x=>x.storage_path),900)).data||[]:[];
    f.forEach((x,i)=>bilder.set(x.id,{name:x.name,pfad:x.storage_path,url:u[i]?.signedUrl||''}));
    liste.innerHTML=r.map(x=>karte(x).replace('</article>','<footer>'+esc(namen.get(x.project_id)||'')+'</footer></article>')).join('');
    liste.addEventListener('click',async ev=>{
      const k=ev.target.closest('[data-eintrag]'),x=k&&r.find(y=>y.id===k.dataset.eintrag);if(!x||k.disabled)return;k.disabled=true;m.textContent='Wird übernommen …';
      try{
        let id=null;if(x.file_id){const b=bilder.get(x.file_id),g=muss(await sb.storage.from(BUCKET).download(b.pfad));id=await bildSpeichern(new File([g],b.name,{type:g.type||'image/jpeg'}))}
        await anlegen({...x,file_id:id,quelle:x.quelle||namen.get(x.project_id)||''});k.closest('article').classList.add('uebernommen');m.textContent='Übernommen.';zeigeBuch();
      }catch(y){k.disabled=false;m.textContent='Nicht übernommen: '+(y?.message||y)}
    });
  }catch(e){liste.innerHTML='';m.textContent='Nicht erreichbar: '+(e?.message||e)}
}

// ---------- Bedienung ----------
root.addEventListener('input',e=>{
  const t=e.target;if(t.tagName==='TEXTAREA')wachsen(t);
  if(t.dataset.satzHaupt!==undefined){satz=t.value;beispiel();sichern();return}
  const li=t.closest('[data-saetze] [data-satz]');if(li&&t.dataset.feld){const x=zeilen.find(z=>z.id===li.dataset.satz);if(x){x[t.dataset.feld]=t.value;beispiel();sichern()}}
});
root.addEventListener('focusout',e=>{if(e.target.closest('.li-idee,.li-saetze'))void schreibe();if(neuMalen&&!e.relatedTarget?.closest?.('[data-saetze]')){neuMalen=false;zeigeSaetze()}});
root.addEventListener('keydown',e=>{
  if(e.key!=='Enter'||e.shiftKey||!e.target.matches?.('[data-satz-haupt],[data-saetze] textarea,[data-saetze] input'))return;
  e.preventDefault();const li=e.target.closest('[data-satz]');if(e.target.dataset.feld==='text')li.querySelector('[data-feld=wo]').focus();else if(li&&li===li.parentElement.lastElementChild)satzNeu();else (li?.nextElementSibling||$('[data-saetze] li'))?.querySelector('textarea')?.focus()||(!li&&!zeilen.length&&satzNeu());
});
function satzNeu(){if(zeilen.length>=L.MAX)return;const letzter=zeilen.at(-1);if(letzter&&!s(letzter.text).trim()){$('[data-saetze] li:last-child textarea').focus();return}zeilen.push({id:L.freieId([...zeilen.map(z=>z.id),...stand.pruefungen.flatMap(p=>(p.antworten||[]).map(a=>a.satz))]),text:'',wo:''});zeigeSaetze();$('[data-saetze] li:last-child textarea').focus()}
root.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const x=b.dataset;
  if(x.satzNeu!==undefined)return satzNeu();
  if(x.satzWeg!==undefined){const id=b.closest('[data-satz]').dataset.satz,i=zeilen.findIndex(z=>z.id===id),weg=zeilen[i];zeilen.splice(i,1);zeigeSaetze();zeigeBuch();beispiel();sichern();if(s(weg.text).trim())melde('Satz entfernt.',{rueck:async()=>{zeilen.splice(i,0,weg);zeigeSaetze();zeigeBuch();beispiel();offen=true;await schreibe()}});return}
  if(x.pruefen!==undefined)return pruefen();
  if(x.drucken!==undefined)return void schreibe().then(()=>window.print());
  if(x.neu){if(x.neu==='bild')$('[data-datei]').click();else if(x.neu==='skizze')void skizzieren();else eintragDialog({art:x.neu,satz_ids:filter.satz?[filter.satz]:[]},true);return}
  if(x.fAlle!==undefined){filter={art:'',satz:''};return zeigeBuch()}
  if(x.fArt){filter.art=filter.art===x.fArt?'':x.fArt;return zeigeBuch()}
  if(x.fSatz){filter.satz=filter.satz===x.fSatz?'':x.fSatz;return zeigeBuch()}
  if(x.insteam!==undefined)return void insTeam().then(ja=>{if(ja){zeigeBuch();return ladeBilder()}}).catch(q=>melde(q?.message||String(q),{schlecht:true}));
  if(x.andere!==undefined)return void ausAnderen();
  if(x.eintrag){const y=eintraege.find(z=>z.id===x.eintrag);if(y)eintragDialog(y)}
});
root.addEventListener('change',e=>{if(e.target.matches('[data-datei]')){const l=[...e.target.files];e.target.value='';void bilderAufnehmen(l)}});
// Liegt ein Dialog oder die offene Skizze darüber, gehört Eingefügtes dorthin.
const besetzt=()=>!!document.querySelector('dialog[open]')||document.documentElement.classList.contains('sz-offen');
const mitDateien=e=>[...(e.dataTransfer?.types||[])].includes('Files');
document.addEventListener('dragover',e=>{if(!darf||!mitDateien(e)||besetzt())return;e.preventDefault();$('.li-buch')?.classList.add('ueber')});
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)$('.li-buch')?.classList.remove('ueber')});
document.addEventListener('drop',e=>{if(!darf||!mitDateien(e)||besetzt())return;e.preventDefault();$('.li-buch')?.classList.remove('ueber');void bilderAufnehmen(e.dataTransfer.files)});
document.addEventListener('paste',e=>{const f=[...(e.clipboardData?.files||[])].filter(x=>/^image\//.test(x.type));if(!darf||!f.length||besetzt())return;e.preventDefault();void bilderAufnehmen(f)});
window.addEventListener('beforeprint',()=>$$('textarea').forEach(wachsen));
window.TBA_OFFICE_TOOL=Object.freeze({kind:'leitidee',revision:()=>0,pending:()=>offen||zeichnet,flush:()=>schreibe()});
void start();
})();
