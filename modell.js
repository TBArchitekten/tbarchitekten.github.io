/* TBA Office · Modell (26.12.2026, Claude). Das Haus aus Archicad als IFC-Datei: ansehen, nach den Modellierregeln des Büros prüfen, messen, was «Baurecht» braucht,
   Räume und Mengen lesen, zwei Stände vergleichen. Gelesen und gerechnet wird auf dem Gerät (modell-arbeiter.js); ins Projekt kommt die Datei erst mit «Im Projekt
   ablegen». Dann stehen die Maße unter den Angaben zum Projekt (Schlüssel «haus_modell»), und «Baurecht», die Kostenberechnung und die Assistenten nehmen sie dort.
   Rechnen: ifc-lesen.js, modell-masse.js, modell-gestalt.js, modell-kern.js · Bild: modell-3d.js · zurück nach Archicad: modell-bcf.js */
(()=>{
'use strict';
const K=window.TBA_MODELL,L=window.TBA_MODELL_LESER,D3=window.TBA_MODELL_3D,BCF=window.TBA_MODELL_BCF,EX=window.TBA_PROJEKTDOKUMENTE_EXPORT,FE=window.TBA_FENSTER,BT=window.TBA_MODELL_BAUTEILE,RA=window.TBA_MODELL_RAEUME,PA=window.TBA_MODELL_PAGES,BA=window.TBA_MODELL_BAUABLAUF,PL=window.TBA_MODELL_PLAN,sb=window.MINDS_SUPABASE;
const root=document.getElementById('mo'),inApp=!!window.WINDOW_NATIVE?.available,params=new URLSearchParams(location.search),UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PROJEKT=UUID.test(params.get('projekt')||'')?params.get('projekt'):null,IM_REITER=window.self!==window.top&&window.name!=='tba-werkzeug',BUCKET='minds-work',GRENZE=50*1024*1024,VORRAT='tba-modelle';
const s=v=>v===null||v===undefined?'':String(v),esc=t=>s(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),$=q=>root.querySelector(q),$$=q=>[...root.querySelectorAll(q)];
const de=(n,k=2)=>Number(n).toLocaleString('de-DE',{minimumFractionDigits:k,maximumFractionDigits:k}).replace(/^-/,'−'),ton=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim(),heute=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'});
const muss=r=>{if(r?.error)throw Error(r.error.message||s(r.error));return r?.data},safeName=n=>s(n||'modell').normalize('NFKD').replace(/[^a-zA-Z0-9._-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,120)||'modell',ohneEndung=n=>s(n).replace(/\.ifc(?:zip)?$/i,'');
const tag=t=>{const d=new Date(t);return isNaN(d)?'':d.toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Europe/Berlin'})},geschrieben=t=>{const x=/^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d):(\d\d))?/.exec(s(t));return x?x[3]+'.'+x[2]+'.'+x[1]+(x[4]?', '+x[4]+':'+x[5]:''):''};
const viele=(n,e,p)=>n.toLocaleString('de-DE')+' '+(n===1?e:p),ANLEITUNG='./anleitung.html?id=modell';
const REITER=[['pruefen','Prüfen'],['baurecht','Baurecht'],['raeume','Räume'],['bauteile','Bauteile'],['ablauf','Bauablauf'],['staende','Stände']],STUFE={fehler:['Fehler','--m-error-fill'],pruefen:['Ansehen','--m-attention-fill'],hinweis:['Hinweise','--m-blue']};
let ich='',mail='',projekt=null,darf=false,imTeam=false,leitet=false,bauplan=false,dateien=[],angaben={},recht=null,regeln={},m=null,alt=null,bild=null,reiter='pruefen',geschoss='',lauf=0,nr=0,gewaehlt=null,vergleich=null,uhr=0;
const benannt=t=>!t.name||t.name.startsWith(t.art)?t.name||t.art:t.art+' '+t.name;
const mengen=new Map(),merke=ids=>{const k='t'+(mengen.size+1);mengen.set(k,ids);return k};

const zurueck='./app/#section=work&project='+PROJEKT;
function fehler(text){root.className='pb';root.innerHTML='<div class="pb-wrap">'+(IM_REITER?'':'<a class="pb-back" href="'+(PROJEKT?zurueck:'./app/#section=tools')+'">‹ '+(PROJEKT?'Zum Projekt':'Werkzeuge')+'</a>')+'<div class="pb-banner warn">'+esc(text)+'</div></div>'}
function melde(text,schlecht=false){const e=$('[data-melde]');if(!e)return;clearTimeout(uhr);e.textContent=text;e.classList.toggle('schlecht',schlecht);if(text)uhr=setTimeout(()=>{if(e.isConnected)e.textContent=''},schlecht?12000:4500)}
const oeffneWerkzeug=(kind,adresse,mehr={})=>{if(IM_REITER)window.parent.postMessage({tbaOfficeTool:'oeffnen',kind,...mehr},location.origin);else location.href=adresse};
/* Der Reiter «Bauteile»: Kosten, Aufbau, Produkte und Entscheidungen an jedem Bauteil (modell-bauteile.js) */
const bt=BT.einrichten({sb,projekt:PROJEKT,vergabe:()=>ba.vergabe,vergabeLaden:()=>ba.lade(),stand:()=>m,bild:()=>bild,geschoss:()=>geschoss,ton,tabelle:(was,blatt)=>tabelle(was,blatt),merke:ids=>merke(ids),neu:()=>{if(m&&['bauteile','raeume','ablauf'].includes(reiter))wechsle();if(m&&gewaehlt!==null)waehle(gewaehlt)},oeffne:(kind,mehr)=>oeffneWerkzeug(kind,{kosten:'./kostenberechnung.html?id='+encodeURIComponent(mehr.id||'')+'#'+new URLSearchParams({tab:'positionen',position:mehr.position||''}),listen:'./projektdokumente.html?'+new URLSearchParams({projekt:PROJEKT,liste:'entscheidungsliste',zeile:mehr.id||''}),produkte:'./produktbibliothek.html?'+new URLSearchParams({projekt:PROJEKT,id:mehr.id||''})}[kind],mehr)});
/* Der Reiter «Räume»: Nutzung und Beläge im Grundriss (modell-raeume.js) */
const ra=RA.einrichten({sb,stand:()=>m,bild:()=>bild,geschoss:()=>geschoss,schnitt:id=>schnitt(id),ton,kennung:id=>kennung(id),daten:bt.daten,farben:bt.farben,farbe:bt.farbe,darf:()=>darf,team:()=>insTeam(),tabelle:(was,blatt)=>tabelle(was,blatt),melde,sage:()=>kanal?.postMessage({projekt:PROJEKT})});
/* Der Reiter «Bauablauf»: der Bauzeitenplan am Haus (modell-bauablauf.js); ihn gibt es, sobald das Projekt einen hat. */
const ba=BA.einrichten({sb,projekt:PROJEKT,stand:()=>m,bild:()=>bild,ton,verbund:()=>bt.verbund(),heute:()=>heute(),neu:()=>{if(m&&reiter==='ablauf')wechsle();if(m&&gewaehlt!==null)waehle(gewaehlt)},oeffne:id=>oeffneWerkzeug('terminplan','./terminplan.html?id='+encodeURIComponent(id),{id})});
/* Das Haus für die Bauherrschaft, unter «Stände» (modell-pages.js) */
const pg=PA.einrichten({sb,projekt:PROJEKT,ich:()=>ich,stand:()=>m,abgelegt:()=>staende().find(f=>f.id===m?.datei?.id)||null,raeume:()=>ra.raeume(),darf:()=>leitet,team:()=>insTeam(),melde,neu:()=>{if(m&&reiter==='staende')wechsle()},oeffne:()=>oeffneWerkzeug('pages','./pages/?projekt='+encodeURIComponent(PROJEKT)+'#modell',{ansicht:'modell'})});
// Die Entscheidungsliste steht oft in einem zweiten Reiter offen; was dort gespeichert wird, gilt gleich auch hier, und umgekehrt.
const kanal=typeof BroadcastChannel==='function'?new BroadcastChannel('tba-office-listen'):null;let kanalUhr=null;
if(kanal)kanal.onmessage=e=>{if(e.data?.projekt!==PROJEKT||!bt.daten())return;clearTimeout(kanalUhr);kanalUhr=setTimeout(()=>void bt.nochmal(),300)};
/* Aus einem anderen Werkzeug: #position=, #typ=, #entscheidung=, #produkt=, #vorgang= und #gewerk= zeigen ihre Bauteile, ein Maß seine Stelle am Haus */
let ziel=(()=>{const q=new URLSearchParams(location.hash.slice(1)),z={position:q.get('position'),typ:q.get('typ'),entscheidung:q.get('entscheidung'),produkt:q.get('produkt'),vorgang:q.get('vorgang'),gewerk:q.get('gewerk'),mass:params.get('mass')},k=Object.keys(z).find(x=>z[x]);return k?{[k]:z[k]}:null})();
function hin(z){
  if(!m){ziel=z;return}ziel=null;if(z.mass){const t=m.e.haus.belege[z.mass]?.teile;if(!t)return;reiter='baurecht';wechsle();if(t.length)leuchte(t,'--m-blue');return}
  if(z.vorgang&&bauplan){if(gewaehlt!==null)waehle(null);if(geschoss){geschoss='';geschossKnopf();bild?.schneide(null)}reiter='ablauf';ba.hin(z.vorgang);wechsle();$('[data-inhalt]').scrollTop=0;return}
  if(z.gewerk&&!ba.daten()){void ba.lade().then(()=>hin(z));return}
  // Eine Entscheidung oder ein Produkt kann ein Bodenbelag sein: Dann geht es um Räume. Das weiß erst, wer die Liste kennt.
  if((z.entscheidung||z.produkt)&&!bt.daten()){void bt.lade().then(()=>hin(z));return}if(gewaehlt!==null)waehle(null);const raum=ra.hin(z);
  if(raum){reiter='raeume';wechsle();schnitt(raum.geschoss)}else{if(geschoss){geschoss='';geschossKnopf();bild?.schneide(null)}reiter='bauteile';bt.hin(z);wechsle()}$('[data-inhalt]').scrollTop=0;
}

async function start(){
  if(!sb)return fehler('Office-Verbindung nicht verfügbar.');
  if(!PROJEKT)return fehler('Das Modell gehört zu einem Projekt. Bitte dort öffnen: Work, dann «Modell».');
  const {data,error}=await sb.auth.getSession(),session=data?.session;
  if(error||!session){void globalThis.caches?.delete(VORRAT);if(inApp){void window.WINDOW_NATIVE.call('session.signIn');return fehler('Bitte in der App anmelden.')}if(IM_REITER)return fehler('Bitte in TBA Office neu anmelden.');location.href='./';return}
  ich=session.user.id;mail=s(session.user.email);
  try{
    const [mi,pr,te,an,da,bz]=await Promise.all([
      sb.from('office_members').select('user_id,display_name,role,is_active').eq('user_id',ich).maybeSingle(),
      sb.from('office_projects').select('id,number,name,status,projektleiter_id').eq('id',PROJEKT).maybeSingle(),
      sb.from('office_project_members').select('user_id').eq('project_id',PROJEKT).eq('user_id',ich).limit(1),
      sb.from('office_projekt_angaben').select('schluessel,wert').eq('project_id',PROJEKT).in('schluessel',['ort','haus','haus_gelesen','haus_modell','modell_gewollt','aufgabe','baurecht']),
      sb.from('minds_work_files').select('id,name,mime_type,size_bytes,storage_path,created_at,metadata').eq('project_id',PROJEKT).order('created_at',{ascending:false}).limit(1000),
      sb.from('office_terminplan_instances').select('id').eq('project_id',PROJEKT).eq('phase','LPH8').eq('is_archived',false).limit(1)
    ]);
    if(!mi.data?.is_active)return fehler('Kein Zugriff auf TBA Office.');projekt=pr.data;if(!projekt)return fehler('Dieses Projekt gibt es nicht, oder es fehlt der Zugriff.');
    imTeam=!!te.data?.length;leitet=mi.data.role==='admin'||projekt.projektleiter_id===ich;darf=imTeam||leitet;bauplan=!!bz.data?.length;angaben=Object.fromEntries((an.data||[]).map(a=>[a.schluessel,a.wert]));dateien=(da.data||[]).filter(f=>/\.ifc(?:zip)?$/i.test(f.name));
    rahmen();const f=dateien.find(x=>x.id===params.get('datei'))||staende()[0];
    // Unterwegs lädt ein großes Modell erst auf Wunsch.
    if(f&&(params.get('datei')||f.size_bytes<12e6||!matchMedia('(pointer:coarse)').matches&&!navigator.connection?.saveData))await lade({datei:f});else leer(f);
  }catch(e){console.error('Modell',e);fehler(e?.message||'Das Modell ist nicht erreichbar.')}
}
const staende=()=>dateien.filter(f=>f.metadata?.modell===true),andere=()=>dateien.filter(f=>f.metadata?.modell!==true),standVom=f=>geschrieben(f.metadata?.geschrieben)||tag(f.created_at);

// ---------- Die Datei ----------
async function holeDatei(f){
  const wo=new URL('./modell-datei/'+f.id,location.href).href;try{const r=await(await caches.open(VORRAT)).match(wo);if(r)return await r.arrayBuffer()}catch{/* ohne Vorrat aus dem Projekt */}
  const {data,error}=await sb.storage.from(BUCKET).download(f.storage_path);if(error||!data)throw Error('Die Datei lässt sich nicht laden.');const b=await data.arrayBuffer();
  try{const c=await caches.open(VORRAT),l=await c.keys();for(const x of l.slice(0,Math.max(0,l.length-3)))await c.delete(x);await c.put(wo,new Response(b.slice(0)))}catch{/* voll oder gesperrt: nur langsamer */}return b;
}
const WORTE={holen:'Datei wird geholt',lesen:'Datei wird gelesen',koerper:'Bauteile werden gemessen',pruefen:'Das Modell wird geprüft'};
function warten(stufe,anteil=null){const e=$('[data-warten]');if(!e)return;e.hidden=!stufe;if(stufe)e.innerHTML='<p>'+WORTE[stufe]+' …</p><progress max="1"'+(anteil===null?'':' value="'+Math.min(1,anteil||0).toFixed(3)+'"')+'></progress>'}
async function eines({datei,file},schluessel){
  warten('holen');const bytes=datei?await holeDatei(datei):await file.arrayBuffer(),e=await L.lies(bytes,{schluessel,bild:true,fortschritt:(st,x)=>warten(st,st==='pruefen'?null:x)});
  const netze=new Map(e.netze.map(([id,d,glas,kanten])=>[id,{d,glas,kanten}]));delete e.netze;return {schluessel,datei:datei||null,file:file||null,name:datei?.name||file.name,e,netze,teil:new Map(e.modell.teile.map(t=>[t.id,t])),raum:new Map(e.haus.raeume.map(r=>[r.id,r]))};
}
async function lade(quelle){
  const mein=++lauf,name=quelle.datei?.name||quelle.file.name;gewaehlt=null;vergleich=null;$('[data-leer]')?.remove();$('.mo')?.classList.remove('ohne');
  try{
    const neu=await eines(quelle,'m'+(++nr));if(mein!==lauf){void L.vergiss(neu.schluessel);return}for(const x of [m,alt])if(x)void L.vergiss(x.schluessel);m=neu;alt=null;geschoss='';
    await regelnHolen();if(mein!==lauf)return;warten('');rahmen();await zeigeBild();if(mein!==lauf)return;
    if(ziel)hin(ziel);
    // Ein abgelegter Stand, den eine ältere Fassung gemessen hat oder noch niemand: seine Maße gehören zum Projekt.
    if(m.datei&&m.datei.id===staende()[0]?.id&&darf&&(angaben.haus_modell?.id!==m.datei.id||angaben.haus_modell?.version!==K.VERSION))await schreibe(true);
    if(m.datei&&m.datei.id===staende()[0]?.id)void zeichneAb();
  }catch(e){if(mein!==lauf)return;console.warn('Modell',name,e?.message);warten('');if(m){rahmen();await zeigeBild()}else leer(null);melde(e?.message?.startsWith('Die Datei')?e.message:L.grund(e),true)}
}

// ---------- Die Regeln des Landes ----------
async function regelnHolen(){
  if(recht)return einordnen();
  try{
    recht=await window.TBA_VORSCHRIFTEN_BLATT.zahlenVon(l=>{const a=[angaben.ort,angaben.haus_gelesen?.ort];return a.map(o=>s(o?.land)).find(Boolean)||a.map(o=>l?.landAus(o?.adresse)).find(Boolean)||''});einordnen();
  }catch(e){console.warn('Vorschriften',e?.message);recht=null}
}
/* Mit den Maßen des Modells und allem, was das Projekt sonst weiß: die Gebäudeklasse, und danach, was an den Räumen zu prüfen ist */
function einordnen(){
  regeln={};if(!recht||!m)return;const {P,w,buch}=recht,q=P.vomProjekt({haus:angaben.haus,modell:{id:'hier',name:m.name,haus:hausName(),werte:m.e.haus.werte,belege:{}},gelesen:angaben.haus_gelesen,aufgabe:angaben.aufgabe,baurecht:angaben.baurecht,ort:angaben.ort?.adresse}),k=P.klasse(P.angaben(q.werte),buch);recht.klasse=k;recht.haeuser=q.haeuser.map(x=>x.name);
  const wohnen=(q.werte.nutzung||'wohnen')==='wohnen'&&!q.werte.nutzungen?.length,klein=wohnen&&k?.bis<=2,h=w('raum'),d=w('dach'),f=w('fenster'),frei=klein&&h?.zahlen.klein===0;
  if(h&&!frei)regeln.hoehe={wert:klein&&h.zahlen.klein?h.zahlen.klein:h.zahlen.hoehe,ref:h.stelle[0],stelle:h.stelle[1]};if(d&&!frei)regeln.dach={wert:d.zahlen.hoehe,ref:d.stelle[0],stelle:d.stelle[1]};if(f)regeln.fenster={teil:f.zahlen.teil,ref:f.stelle[0],stelle:f.stelle[1]};
}
const hausName=()=>{const l=(angaben.haus_gelesen?.haeuser||[]).filter(x=>x?.werte&&Object.keys(x.werte).length).map(x=>s(x.name));return l.length<2?s(l[0]):l.includes(s(angaben.haus_modell?.haus))?s(angaben.haus_modell.haus):''};

// ---------- Der Rahmen ----------
const kurzG=n=>{const t=s(n).trim();for(const [r,f] of [[/^(\d+)?\.?\s*(?:obergeschoss|og)(?![a-zäöü])/i,x=>(x[1]?x[1]+'. ':'')+'OG'],[/^(\d+)?\.?\s*(?:untergeschoss|ug)(?![a-zäöü])/i,x=>(x[1]?x[1]+'. ':'')+'UG'],[/^(?:erdgeschoss|eg)(?![a-zäöü])/i,()=>'EG'],[/^(?:keller(?:geschoss)?|kg)(?![a-zäöü])/i,()=>'KG'],[/^(?:dachgeschoss|dg)(?![a-zäöü])/i,()=>'DG'],[/^dach(?![a-zäöü])/i,()=>'Dach']]){const x=r.exec(t);if(x)return f(x)}return t.length>9?t.slice(0,8)+'…':t};
function kopf(){
  const l=staende(),jetzt=m?.datei?.id,hier=m&&!l.some(f=>f.id===jetzt);
  return '<header class="mo-kopf">'+(IM_REITER?'':'<a class="pb-back" href="'+zurueck+'">‹ '+esc(projekt.number?projekt.number+' '+projekt.name:projekt.name)+'</a>')+'<h1>Modell</h1><div class="mo-stand">'+
    (l.length+(hier?1:0)>1?'<label><span class="mo-vh">Stand</span><select data-mo-stand>'+(hier?'<option value="" selected>'+esc(ohneEndung(m.name))+(m.datei?' · vom Desktop':' · nur hier')+'</option>':'')+l.map(f=>'<option value="'+f.id+'"'+(f.id===jetzt?' selected':'')+'>'+esc(ohneEndung(f.name))+' · '+esc(standVom(f))+'</option>').join('')+'</select></label>':m?'<strong>'+esc(ohneEndung(m.name))+'</strong>':'')+
    (m?'<small>'+esc([geschrieben(m.e.modell.datei.erstellt)&&'gesichert '+geschrieben(m.e.modell.datei.erstellt),viele(m.e.modell.teile.length,'Bauteil','Bauteile')].filter(Boolean).join(' · '))+'</small>':'')+'</div><div class="mo-tun">'+
    (m||l.length?'<button type="button" class="btn" data-mo="waehlen">Neuer Stand</button>':'')+(hier?'<button type="button" class="btn btn-primary" data-mo="ablegen">Im Projekt ablegen</button>':'')+'<input type="file" accept=".ifc,.ifczip" data-mo-datei hidden></div></header>';
}
function rahmen(){
  bild?.ende();bild=null;mengen.clear();root.className='pb ist-offen';
  root.innerHTML='<div class="mo">'+kopf()+'<div class="mo-platz"><section class="mo-bild" aria-label="Das Haus"><div class="mo-geschosse" role="group" aria-label="Geschosse"></div><div class="mo-blick"></div><div class="mo-warten" data-warten role="status" hidden></div><article class="mo-karte" data-karte hidden></article></section>'+
    '<aside class="mo-seite"><nav class="mo-reiter" aria-label="Was das Modell sagt"></nav><div class="mo-inhalt" data-inhalt tabindex="-1"></div></aside></div><p class="mo-melde" data-melde role="status"></p></div>';
  if(!m)return;
  const da=new Set([...m.e.modell.teile.map(t=>t.geschoss),...m.e.modell.raeume.map(r=>r.geschoss)]),g=m.e.modell.geschosse.filter(x=>da.has(x.id)&&(x.bgf||m.e.modell.raeume.some(r=>r.geschoss===x.id)));
  if(g.length)$('.mo-geschosse').innerHTML='<button type="button" data-mo="geschoss" data-wert="" aria-pressed="true">Ganz</button>'+[...g].reverse().map(x=>'<button type="button" data-mo="geschoss" data-wert="'+x.id+'" aria-pressed="false" aria-label="'+esc(x.name)+'" title="'+esc(x.name)+'">'+esc(kurzG(x.name))+'</button>').join('');
  $('.mo-blick').innerHTML='<button type="button" data-mo="oben">Von oben</button><button type="button" data-mo="ganz">Ganzes Haus</button>';wechsle();
}
function wechsle(){
  const f=befunde().filter(b=>!b.gewollt&&b.stufe!=='hinweis').length;$('.mo-reiter').innerHTML=REITER.filter(([k])=>k!=='ablauf'||bauplan).map(([k,n])=>'<button type="button" data-mo="reiter" data-wert="'+k+'"'+(k===reiter?' aria-current="true"':'')+'>'+n+(k==='pruefen'&&f?' <span class="mo-zahl">'+f+'</span>':'')+'</button>').join('');
  $('[data-inhalt]').innerHTML={pruefen:seitePruefen,baurecht:seiteBaurecht,raeume:ra.seite,bauteile:bt.seite,ablauf:ba.seite,staende:seiteStaende}[reiter]();if(reiter!=='ablauf')ba.weg();bild?.raeume([]);bild?.hervor([]);if(reiter==='ablauf'){void bt.lade();ba.zeige()}else if(reiter==='raeume'){void bt.lade();ra.zeige()}else if(reiter==='bauteile')bt.zeige();else if(reiter==='staende'&&vergleich)unterschiedZeigen('');
}
function leer(f){
  rahmen();$('.mo').classList.add('ohne');const l=andere(),e=document.createElement('div');e.className='mo-leer';e.dataset.leer='';
  e.innerHTML='<h2>'+(f?esc(ohneEndung(f.name)):'Das Haus aus Archicad')+'</h2>'+(f?'<p>Stand '+esc(standVom(f))+', '+de(f.size_bytes/1048576,0)+' MB</p><p><button type="button" class="btn btn-primary" data-mo="oeffne" data-wert="'+f.id+'">Modell öffnen</button></p>':
    '<ul><li><b>Prüfen</b> was nach den Modellierregeln des Büros fehlt oder falsch ist, mit einer Liste für Archicad</li><li><b>Baurecht</b> Höhen, Geschosse und Flächen, am Modell gemessen</li><li><b>Mengen</b> je Kostengruppe, für die Kostenberechnung</li></ul>'+
    '<p class="mo-los"><button type="button" class="btn btn-primary" data-mo="waehlen">IFC-Datei wählen</button><span>oder hierher ziehen</span></p><p class="meta">Gelesen wird auf Ihrem Gerät. Erst mit «Im Projekt ablegen» sehen es die anderen. <a href="'+ANLEITUNG+'#export-aus-archicad" target="_blank" rel="noopener">So exportiert Archicad</a></p>')+
    (l.length?'<p class="meta">Auf dem Desktop des Projekts: '+l.slice(0,5).map(x=>'<button type="button" class="mo-link" data-mo="oeffne" data-wert="'+x.id+'">'+esc(x.name)+'</button>').join(', ')+'</p>':'');$('.mo-platz').append(e);
}
async function zeigeBild(){
  const e=m.e;if(!e.box)return;const wo=$('.mo-bild');
  try{bild=await D3.einrichten(wo,{gewaehlt:id=>waehle(id),verloren:()=>melde('Das Bild ist abgestürzt. Bitte die Seite neu laden.',true)})}catch(x){console.warn('3D',x?.message);wo.classList.add('ohne-bild');wo.insertAdjacentHTML('beforeend','<p class="mo-kein">'+esc(/kein 3D/.test(x?.message)?x.message:'Das Bild lädt nicht.')+' Geprüft und gemessen ist trotzdem.</p>');return}
  const land=new Set([e.modell.grundstueck?.id,...(e.modell.gelaende||[])]);bild.zeige({netze:m.netze,koerper:e.koerper,box:e.box,art:id=>{const t=m.teil.get(id);return land.has(id)?'Gelaende':!t||m.raum.has(id)?null:!K.istHilfe(t)?t.art:/gelände|gelaende|terrain|freifläche/i.test(t.name)?'Gelaende':null}});wechsle();
}

// ---------- Im Bild ----------
function leuchte(ids,farbe,{hin=true,geister=true}={}){if(!bild)return;if(geschoss&&hin){geschoss='';bild.schneide(null);geschossKnopf()}bild.hervor(ids.length?[{ids,farbe:ton(farbe)}]:[],{geister});if(hin&&ids.length)bild.hin(ids)}
const geschossKnopf=()=>$$('[data-mo=geschoss]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.wert===s(geschoss))));
function schnitt(id){
  geschoss=id;geschossKnopf();const g=m.e.modell.geschosse.find(x=>String(x.id)===s(id));if(!bild)return;if(!g){bild.schneide(null);bild.zuhause()}else{bild.schneide(g.hoehe+Math.min(1.2,g.naechstes?(g.naechstes-g.hoehe)*.45:1.2));bild.geschoss(g.hoehe-.3,g.hoehe+2)}if(reiter==='raeume')ra.zeige();else if(reiter==='bauteile')bt.frisch();
}
const schichten=t=>(t.schichten||[]).filter(x=>x.stoff).map(x=>'<li><span>'+esc(x.stoff)+'</span>'+(x.dicke===null?'':'<b>'+de(x.dicke*100,1).replace(/,0$/,'')+' cm</b>')+'</li>').join('');
function waehle(id){
  const e=$('[data-karte]'),t=id===null?null:m.teil.get(id);gewaehlt=t?id:null;if(!t){if(!e.hidden){e.hidden=true;if(reiter==='bauteile')bt.zeige();else if(reiter==='ablauf')ba.zeige();else bild.hervor([])}return}
  const x=t.mengen||{},b=m.e.koerper.get(id),zeile=(n,v)=>v?'<div><dt>'+n+'</dt><dd>'+v+'</dd></div>':'',g=m.e.modell.geschosse.find(q=>q.id===t.geschoss),i=m.e.mengen.teile.indexOf(id),z=i<0?null:m.e.mengen.zeilen[i+1],vor=m.e.mengen.geraten.includes(id),wo=befunde().filter(q=>!q.gewollt&&q.teile.includes(id));
  const mass=t.breite&&t.hoehe?de(t.breite)+' × '+de(t.hoehe)+' m':[x.laenge&&'L '+de(x.laenge)+' m',x.hoehe&&'H '+de(x.hoehe)+' m',x.dicke&&'D '+de(x.dicke,3).replace(/0$/,'')+' m'].filter(Boolean).join(', ')||(b?[0,1,2].map(q=>de(b[q+3]-b[q])).join(' × ')+' m':'');
  const kurz=reiter==='bauteile',bau=reiter==='ablauf';e.innerHTML='<header><h2>'+(t.name&&!t.name.startsWith(t.art)?esc(t.art)+' <small>'+esc(t.name)+'</small>':esc(t.name||t.art))+'</h2><button type="button" class="mo-zu" data-mo="zu" aria-label="Schließen">×</button></header><div class="mo-rollt"><dl>'+(kurz||bau?'':zeile('Kostengruppe',t.kg?esc(t.kg):vor?esc(z[0])+' <small>nach der Tabelle des Büros, im Modell steht keine</small>':'<small>keine</small>')+zeile('Bauteiltyp',esc(t.bauteiltyp))+zeile('Aufbau',t.schichten?.length>1?'<ul class="mo-schichten">'+schichten(t)+'</ul>':esc(t.aufbau)))+(bau?zeile('Bauteiltyp',esc(t.bauteiltyp)):zeile('Maße',mass))+
    zeile('Menge',z?[z[8]&&de(z[8])+' m²',z[9]&&de(z[9])+' m',z[10]&&!t.in&&de(z[10])+' m³'].filter(Boolean).join(' · '):'')+zeile('Geschoss',esc(g?.name))+(bau?'':bt.karte(id,{kurz}))+ba.karte(id,{lang:bau})+'</dl>'+(wo.length?'<ul class="mo-dazu">'+wo.map(q=>'<li><button type="button" class="mo-link" data-mo="zum-befund" data-wert="'+esc(q.id)+'">'+esc(q.titel)+'</button></li>').join('')+'</ul>':'')+
    '<p class="mo-wege">'+(t.kennung?'<button type="button" class="mo-link" data-mo="kopiere" data-wert="'+esc(t.kennung)+'">Eindeutige ID kopieren</button>':'')+'<button type="button" class="mo-link" data-mo="alles" data-wert="'+id+'">Alle Eigenschaften</button></p><div data-alles hidden></div></div>';
  e.hidden=false;if(reiter==='bauteile')bt.gewaehlt(id);else bild.hervor([{ids:[id],farbe:ton('--m-blue')}],{geister:false});
}
async function alles(id){
  const e=$('[data-alles]');if(!e.hidden){e.hidden=true;return}e.hidden=false;e.innerHTML='<p class="meta">Wird gelesen …</p>';const x=await L.eigenschaften(m.schluessel,id).catch(()=>({})),wert=v=>v===true?'Ja':v===false?'Nein':typeof v==='number'?v.toLocaleString('de-DE',{maximumFractionDigits:4}):s(v);
  e.innerHTML=Object.entries(x).map(([g,l])=>'<h3>'+esc(g)+'</h3><dl>'+Object.entries(l||{}).filter(([,v])=>v!==null&&v!=='').map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(Array.isArray(v)?v.map(wert).join(', '):wert(v))+'</dd></div>').join('')+'</dl>').join('')||'<p class="meta">Die Datei gibt keine Eigenschaften mit.</p>';
}

// ---------- Prüfen ----------
const kennung=id=>K.kurz(m.teil.get(id)||m.e.modell.raeume.find(r=>r.id===id));
/* Alle Befunde dieses Stands; gewollt: Jemand hat gesagt, dass es so sein soll, und seither kam kein Bauteil dazu. */
function befunde(){
  if(!m)return [];if(m.befunde)return m.befunde;const g=angaben.modell_gewollt||{};
  return m.befunde=K.reihe([...m.e.befunde,...K.raumPruefung(m.e.haus.raeume,regeln)]).map(b=>{const l=g[b.id];if(!l)return b;const t=b.teile.map(kennung),neu=t.filter(x=>!l.includes(x)).length;return {...b,gewollt:t.length?!neu:l.includes('*'),neu:t.length>neu?neu:0}});
}
const befundZeile=b=>'<li class="mo-befund '+b.stufe+'" data-befund="'+esc(b.id)+'"><button type="button" data-mo="befund" aria-expanded="false"><i aria-hidden="true"></i><span>'+esc(b.titel)+(b.neu?' <small>'+viele(b.neu,'davon neu','davon neu')+'</small>':'')+'</span></button><div class="mo-mehr" hidden><p>'+esc(b.satz)+'</p>'+
  (b.je.length>1||b.je.length&&!b.satz.includes(b.je[0].text)?'<ul>'+b.je.map(q=>'<li>'+(q.teile.length?'<button type="button" class="mo-link" data-mo="teile" data-teile="'+merke(q.teile)+'">'+esc(q.text)+'</button>':esc(q.text))+'</li>').join('')+'</ul>':'')+
  '<p class="mo-wege">'+(b.hilfe?'<a href="./'+esc(b.hilfe)+'" target="_blank" rel="noopener">Regel des Büros</a>':b.gruppe==='Baurecht'?stellen(b):'')+(darf?'<button type="button" class="mo-link" data-mo="gewollt" data-wert="'+esc(b.id)+'">'+(b.gewollt?'Doch wieder zeigen':'Ist so gewollt')+'</button>':'')+'</p></div></li>';
const stellen=b=>{const r={'raum-hoehe':regeln.hoehe,'raum-dach':regeln.dach,'raum-licht':regeln.fenster}[b.id];return r?.stelle?'<a href="./vorschriften.html?stelle='+esc(r.stelle)+'" data-vorschrift="'+esc(r.stelle)+'">'+esc(r.ref)+'</a>':''};
function seitePruefen(){
  const l=befunde(),da=l.filter(b=>!b.gewollt),gut=l.filter(b=>b.gewollt);
  return (da.length?Object.entries(STUFE).map(([st,[name]])=>{const x=da.filter(b=>b.stufe===st);return x.length?'<h2>'+name+'</h2><ul class="mo-liste">'+x.map(befundZeile).join('')+'</ul>':''}).join('')+'<p class="mo-los"><button type="button" class="btn" data-mo="bcf">Liste für Archicad</button><span>BCF-Datei, die in Archicad die Stellen öffnet. <a href="'+ANLEITUNG+'#zuruck-nach-archicad" target="_blank" rel="noopener">So geht es</a></span></p>':
    '<h2>Nichts gefunden</h2><p>Kostengruppen, Bauteiltypen, Überdeckungen, Geschosse und Räume passen zu den Modellierregeln des Büros.</p>')+
    (gut.length?'<details class="mo-gewollt"><summary>So gewollt ('+gut.length+')</summary><ul class="mo-liste">'+gut.map(befundZeile).join('')+'</ul></details>':'')+
    (recht?'':'<p class="meta">Raumhöhen und Fenster sind nicht geprüft: Das Land des Projekts steht noch nicht fest. <button type="button" class="mo-link" data-mo="werkzeug" data-wert="baurecht">Im Baurecht eintragen</button></p>');
}
function klappe(li,auf=null){
  const k=li.querySelector('[data-mo=befund]'),an=auf??k.getAttribute('aria-expanded')!=='true',b=befunde().find(x=>x.id===li.dataset.befund);
  $$('[data-befund] [data-mo=befund][aria-expanded=true]').forEach(x=>{x.setAttribute('aria-expanded','false');x.nextElementSibling.hidden=true});k.setAttribute('aria-expanded',String(an));k.nextElementSibling.hidden=!an;leuchte(an?b.teile:[],STUFE[b.stufe][1]);
}
async function gewollt(id){
  const b=befunde().find(x=>x.id===id),wert={...(angaben.modell_gewollt||{})};if(b.gewollt)delete wert[id];else wert[id]=b.teile.length?[...new Set(b.teile.map(kennung))]:['*'];
  if(K.platz(wert)>K.PLATZ)return melde('So viele Bauteile lassen sich nicht einzeln merken. Bitte im Modell beheben.',true);
  if(await speichereAngabe('modell_gewollt',wert,'')){m.befunde=null;wechsle();melde(b.gewollt?'Steht wieder in der Liste.':'Gemerkt, auch für den nächsten Stand.')}
}
async function speichereAngabe(schluessel,wert,fundstelle){
  if(!await insTeam())return false;const r=await sb.from('office_projekt_angaben').upsert([{project_id:PROJEKT,schluessel,wert,stand:'angegeben',quelle:fundstelle?'dokument':'person',fundstelle:fundstelle||null}],{onConflict:'project_id,schluessel'}).select('wert');
  if(r.error||!r.data?.length){console.warn('Angaben',r.error?.message);melde('Nicht gespeichert. Das kann nur, wer im Projektteam ist.',true);return false}angaben[schluessel]=r.data[0].wert||wert;return true;
}
async function insTeam(){if(imTeam)return true;if(!window.TBA_PROJEKTTEAM||!await window.TBA_PROJEKTTEAM.sicher({sb,projekt,ich}))return false;return imTeam=true}
const lade_=(daten,name,typ)=>{const u=URL.createObjectURL(daten instanceof Blob?daten:new Blob([daten],{type:typ})),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)};
const dateiName=(was,endung)=>[was,projekt.number,heute()].filter(Boolean).join(' ')+endung;
const tabelle=(was,blatt)=>lade_(EX.xlsx({untertitel:[projekt.number,projekt.name].filter(Boolean).join(' ')+' · '+ohneEndung(m.name)+(m.e.modell.datei.erstellt?', gesichert '+geschrieben(m.e.modell.datei.erstellt):''),name:was,...blatt}),dateiName(was,'.xlsx'),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
async function bcf(knopf){
  const l=befunde().filter(b=>!b.gewollt);knopf.disabled=true;const text=knopf.textContent;knopf.textContent='Wird geschrieben …';
  try{
    const out=[],guid=id=>m.teil.get(id)?.guid||m.e.modell.raeume.find(r=>r.id===id)?.guid||'';
    for(const b of l){let kamera=null,png=null;if(bild){if(b.teile.length){leuchte(b.teile,STUFE[b.stufe][1],{hin:false});bild.schneide(null);bild.hin(b.teile,true)}else{bild.hervor([]);bild.zuhause(true)}kamera=bild.kamera();const p=await bild.bild();png=p?new Uint8Array(await p.arrayBuffer()):null}out.push({...b,teile:b.teile.map(guid),kamera,bild:png})}
    const d=m.e.modell.datei;lade_(EX.zip(BCF.dateien({projekt:[projekt.number,projekt.name].filter(Boolean).join(' '),datei:d.name||m.name,geschrieben:d.erstellt,ifcProjekt:m.e.modell.projekt?.guid,autor:mail||'TBA Office',befunde:out})),dateiName('Modellprüfung','.bcf'),'application/octet-stream');
    melde('Gespeichert. In Archicad: Dokumentation, Issue-Organisator, Importieren.');
  }catch(e){console.warn('BCF',e?.message);melde('Die Datei ließ sich nicht schreiben.',true)}
  knopf.disabled=false;knopf.textContent=text;geschoss='';geschossKnopf();bild?.hervor([]);bild?.zuhause();
}

// ---------- Baurecht ----------
const MASSE=[['hoehe','Oberster Fußboden über dem Gelände',v=>de(v)+' m'],['bruestung','Fensterbrüstung im obersten Geschoss',v=>de(v)+' m'],['geschosse','Geschosse über der Erde',v=>s(v)],['geschoss','Größtes Geschoss',v=>de(v,0)+' m²'],['oberirdisch','Alle Geschosse über der Erde',v=>de(v,0)+' m²'],['bauhoehe','Höhe des Hauses',v=>de(v)+' m'],['garage','Garage',v=>de(v,1)+' m²'],['wohnungen','Wohnungen',v=>s(v)]];
function seiteBaurecht(){
  const {werte:w,belege:b,offen}=m.e.haus,k=recht?.klasse,mehrere=recht?.haeuser?.length>1,abgelegt=angaben.haus_modell?.id===m.datei?.id&&!!m.datei;
  return '<h2>Am Modell gemessen</h2><ul class="mo-masse">'+MASSE.filter(([f])=>w[f]!==undefined).map(([f,name,wert])=>'<li>'+(b[f]?.teile.length?'<button type="button" class="mo-link" data-mo="teile" data-teile="'+merke(b[f].teile)+'">'+name+'</button>':'<span>'+name+'</span>')+'<b>'+wert(w[f])+'</b>'+(b[f]?'<small>'+esc([b[f].satz,b[f].hinweis].filter(Boolean).join(' '))+'</small>':'')+'</li>').join('')+'</ul>'+
    offen.map(x=>'<p class="meta">'+esc(x)+'</p>').join('')+(k?'<p class="mo-klasse"><b>Gebäudeklasse '+esc(recht.P.klassenText(k))+'</b><small>mit allem, was das Projekt über das Haus weiß</small></p>':'')+
    (mehrere&&darf?'<p><label>Das Modell zeigt <select data-mo-haus><option value="">bitte wählen</option>'+recht.haeuser.map(n=>'<option'+(n===hausName()?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label></p>':'')+
    '<p class="mo-los"><button type="button" class="btn'+(abgelegt?' btn-primary':'')+'" data-mo="werkzeug" data-wert="baurecht">Baurecht öffnen</button><span>'+(abgelegt?mehrere&&!hausName()?'Rechnet mit diesen Maßen, sobald feststeht, welches Haus das Modell zeigt.':'Rechnet mit diesen Maßen.':'Rechnet mit diesen Maßen, sobald der Stand im Projekt liegt.')+'</span></p>';
}

// ---------- Mengen ----------
// Je Kostengruppe zusammengefasst, für den Vergleich zweier Stände
const jeKg=x=>{const o=new Map();for(const g of K.gruppen(x)){const e=o.get(g.kg)||{kg:g.kg,n:0,f:0,l:0,v:0};for(const k of ['n','f','l','v'])e[k]+=g[k];o.set(g.kg,e)}return [...o.values()]};
// ---------- Stände ----------
function seiteStaende(){
  const l=staende(),q=andere();
  return (vergleich?unterschied():'')+(l.length?'<h2>Im Projekt</h2><ul class="mo-staende">'+l.map(f=>{const hier=f.id===m.datei?.id,z=f.metadata||{};return '<li><b>'+esc(ohneEndung(f.name))+'</b><small>'+esc([standVom(f),z.bauteile&&viele(z.bauteile,'Bauteil','Bauteile'),z.fehler?viele(z.fehler,'Fehler','Fehler'):''].filter(Boolean).join(' · '))+'</small><span>'+(hier?'geöffnet':'<button type="button" class="mo-link" data-mo="oeffne" data-wert="'+f.id+'">Öffnen</button><button type="button" class="mo-link" data-mo="vergleiche" data-wert="'+f.id+'">Vergleichen</button>')+'</span></li>'}).join('')+'</ul>':'<h2>Noch kein Stand im Projekt</h2><p>Mit «Im Projekt ablegen» bleibt dieser Stand erhalten. Der nächste lässt sich dann damit vergleichen.</p>')+pg.seite()+
    (q.length?'<h2>Auf dem Desktop</h2><ul class="mo-staende">'+q.slice(0,12).map(f=>'<li><b>'+esc(f.name)+'</b><small>'+tag(f.created_at)+'</small><span>'+(f.id===m.datei?.id?'geöffnet':'<button type="button" class="mo-link" data-mo="oeffne" data-wert="'+f.id+'">Öffnen</button>')+'</span></li>').join('')+'</ul>':'');
}
function unterschied(){
  const v=vergleich,vor=new Map(jeKg(alt.e.mengen).map(g=>[g.kg,g])),neu=new Map(jeKg(m.e.mengen).map(g=>[g.kg,g])),kg=[...new Set([...vor.keys(),...neu.keys()])].sort(),mass=(a,b)=>a?.f||b?.f?['f',' m²',1]:a?.l||b?.l?['l',' m',1]:a?.v||b?.v?['v',' m³',1]:['n',' St.',0],teile=x=>merke(x.map(t=>t.id));
  const zeilen=kg.map(k=>{const a=vor.get(k),b=neu.get(k),[f,e,n]=mass(a,b),x=a?.[f]||0,y=b?.[f]||0;return Math.abs(y-x)<Math.max(.05,x*.002)?'':'<tr><th scope="row">'+esc(k)+'</th><td>'+de(x,n)+'</td><td>'+de(y,n)+'</td><td>'+(y>x?'+':'−')+de(Math.abs(y-x),n)+e+'</td></tr>'}).join('');
  return '<h2>Gegenüber '+esc(ohneEndung(alt.name))+(alt.datei?', '+esc(standVom(alt.datei)):'')+'</h2><p class="mo-farben"><button type="button" class="mo-link neu" data-mo="unterschied" data-wert="neu">'+v.neu.length+' neu</button><button type="button" class="mo-link anders" data-mo="unterschied" data-wert="anders">'+v.anders.length+' geändert</button><button type="button" class="mo-link weg" data-mo="unterschied" data-wert="weg">'+v.weg.length+' entfallen</button><span>'+viele(v.gleich,'gleich','gleich')+'</span></p>'+
    (v.anders.length?'<ul class="mo-anders">'+v.anders.slice(0,40).map(x=>'<li><button type="button" class="mo-link" data-mo="teile" data-farbe="--m-attention-fill" data-teile="'+teile([x.neu])+'">'+esc(benannt(x.neu))+'</button><small>'+esc(x.was.join(', '))+'</small></li>').join('')+(v.anders.length>40?'<li><small>und '+(v.anders.length-40)+' weitere</small></li>':'')+'</ul>':'')+
    (v.raeume.anders.length||v.raeume.neu.length||v.raeume.weg.length?'<h3>Räume</h3><ul class="mo-anders">'+[...v.raeume.anders.map(x=>[x.alt.name,x.was.join(', ')]),...v.raeume.neu.map(r=>[r.name,'neu']),...v.raeume.weg.map(r=>[r.name,'entfallen'])].slice(0,40).map(([n,w])=>'<li>'+esc(n)+'<small>'+esc(w)+'</small></li>').join('')+'</ul>':'')+
    (zeilen?'<table class="mo-tafel mo-kg"><caption>Mengen je Kostengruppe</caption><thead><tr><th>KG</th><th>vorher</th><th>jetzt</th><th>Unterschied</th></tr></thead><tbody>'+zeilen+'</tbody></table>':'<p class="meta">Die Mengen je Kostengruppe sind gleich.</p>')+'<p><button type="button" class="mo-link" data-mo="vergleich-zu">Vergleich schließen</button></p>';
}
function unterschiedZeigen(nur){
  if(!bild||!vergleich)return;const v=vergleich,g=[['neu','--m-success-fill',{ids:v.neu.map(t=>t.id)}],['anders','--m-attention-fill',{ids:v.anders.map(x=>x.neu.id)}],['weg','--m-error-fill',{netze:v.weg.map(t=>alt.netze.get(t.id)).filter(Boolean)}]].filter(x=>!nur||x[0]===nur);bild.hervor(g.map(([,f,x])=>({...x,farbe:ton(f)})));
}
async function vergleiche(id){
  const f=dateien.find(x=>x.id===id);if(!f)return;const mein=++lauf;
  try{const x=await eines({datei:f},'v'+(++nr));if(mein!==lauf)return;if(alt)void L.vergiss(alt.schluessel);alt=x;vergleich=await L.vergleiche(alt.schluessel,m.schluessel);warten('');wechsle();$('[data-inhalt]').scrollTop=0}catch(e){warten('');melde(L.grund(e),true)}
}

// ---------- Ablegen ----------
let ablage=null;
const ablegen=knopf=>{if(!ablage)ablage=legeAb(knopf).finally(()=>{ablage=null});return ablage};
async function legeAb(knopf){
  if(!m||!await insTeam())return;knopf.disabled=true;const text=knopf.textContent;knopf.textContent='Wird abgelegt …';
  try{
    let f=m.datei;const erstellt=s(m.e.modell.datei.erstellt).slice(0,19),dazu={modell:true,geschrieben:erstellt,bauteile:m.e.modell.teile.length,fehler:befunde().filter(b=>b.stufe==='fehler'&&!b.gewollt).length};
    if(f){muss(await sb.from('minds_work_files').update({metadata:{...(f.metadata||{}),...dazu}}).eq('id',f.id).select('id'));f.metadata={...(f.metadata||{}),...dazu}}
    else{
      const fertig=/\.ifczip$/i.test(m.name),name=ohneEndung(m.name)+'.ifczip',b=fertig?new Uint8Array(await m.file.arrayBuffer()):await L.packe(m.file,ohneEndung(m.name)+'.ifc');if(b.length>GRENZE)throw Error('Gepackt hat die Datei '+de(b.length/1048576,0)+' MB; ins Projekt passen 50 MB. In Archicad ohne «Elementparameter» exportieren.');
      const da=staende().find(x=>x.name===name&&x.metadata?.geschrieben===erstellt&&Number(x.size_bytes)===b.length);
      if(da)f=da;else{
        const o=muss(await sb.from('minds_work_folders').select('id,name').eq('project_id',PROJEKT).limit(200))||[],ordner=o.find(x=>/modell|ifc|bim/i.test(x.name))?.id||null,pfad=ich+'/'+PROJEKT+'/'+(ordner||'root')+'/'+Date.now()+'-'+Math.random().toString(36).slice(2,8)+'-'+safeName(name);
        const u=await sb.storage.from(BUCKET).upload(pfad,new Blob([b],{type:'application/zip'}),{contentType:'application/zip',upsert:false});if(u.error)throw Error(u.error.message);
        const r=await sb.from('minds_work_files').insert({project_id:PROJEKT,folder_id:ordner,name,mime_type:'application/zip',size_bytes:b.length,storage_path:pfad,source_kind:'file',metadata:dazu}).select('id,name,mime_type,size_bytes,storage_path,created_at,metadata').single();if(r.error){await sb.storage.from(BUCKET).remove([pfad]);throw Error(r.error.message)}f=r.data;
      }
    }
    dateien=[f,...dateien.filter(x=>x.id!==f.id)];m.datei=f;
    if(recht?.haeuser?.length>1&&!hausName()){const n=await FE.waehle('Welches Haus zeigt das Modell?',recht.haeuser.map(x=>({id:x,name:x})),{knopf:'Übernehmen'});if(n?.id)angaben.haus_modell={...(angaben.haus_modell||{}),haus:n.id}}
    const gut=await schreibe(false);void zeichneAb();$('.mo-kopf').outerHTML=kopf();if(['baurecht','staende'].includes(reiter))wechsle();if(gut)melde('Liegt im Projekt. «Baurecht» rechnet mit diesen Maßen.');
  }catch(e){console.warn('Ablegen',e?.message);knopf.disabled=false;knopf.textContent=text;melde(/passen 50 MB/.test(e?.message)?e.message:'Nicht abgelegt. Bitte noch einmal versuchen.',true)}
}
/* Die Grundrisse des abgelegten Stands, für den Belagsplan der Mustermappe (modell-plan.js). Fehlen sie, fehlt nur dieser Plan; beim nächsten Öffnen kommen sie nach. */
const GRUNDRISSE='office_modell_grundrisse';
async function zeichneAb(){
  const f=m?.datei,schluessel=m?.schluessel;if(!f||!imTeam)return;
  try{
    const da=await sb.from(GRUNDRISSE).select('nr,version').eq('datei_id',f.id).limit(100);if(da.error)throw Error(da.error.message);if(da.data?.length&&da.data.every(x=>x.version===PL.VERSION))return;
    const l=await L.grundrisse(schluessel),stand=/^\d{4}-\d\d-\d\d/.exec(s(m?.e.modell.datei.erstellt))?.[0]||null;if(!l.length||m?.datei?.id!==f.id)return;
    const r=await sb.from(GRUNDRISSE).upsert(l.map(g=>({datei_id:f.id,nr:g.nr,project_id:PROJEKT,name:g.name,hoehe:g.hoehe,stand,version:PL.VERSION,daten:g.daten})),{onConflict:'datei_id,nr'}).select('nr');if(r.error)throw Error(r.error.message);
  }catch(e){console.warn('Grundrisse',e?.message)}
}
/* Die Maße, Räume und Mengen des Stands zum Projekt */
async function schreibe(leise){const w=K.steckbrief({id:m.datei.id,name:m.name,ergebnis:{...m.e,befunde:befunde()},heute:heute(),haus:hausName()});if(leise&&!imTeam)return false;return speichereAngabe('haus_modell',w,m.name.slice(0,400))}

// ---------- Hand ----------
const nimmDatei=f=>{if(!f)return;if(!/\.ifc(?:zip)?$/i.test(f.name))return melde('Gebraucht wird eine IFC-Datei (.ifc oder .ifczip).',true);ziel=null;void lade({file:f})};
const TUN={...bt.TUN,...ra.TUN,...ba.TUN,...pg.TUN,
  waehlen:()=>$('[data-mo-datei]').click(),ablegen:k=>void ablegen(k),bcf:k=>void bcf(k),zu:()=>waehle(null),ganz:()=>schnitt(''),oben:()=>bild?.vonOben(),
  reiter:k=>{reiter=k.dataset.wert;const war=k.dataset.wert;if(war!=='raeume'&&geschoss){geschoss='';geschossKnopf();bild?.schneide(null);bild?.zuhause()}wechsle();$('[data-inhalt]').scrollTop=0;$('.mo-reiter [aria-current]')?.focus()},
  geschoss:k=>schnitt(k.dataset.wert),befund:k=>klappe(k.closest('[data-befund]')),teile:k=>leuchte(mengen.get(k.dataset.teile)||[],k.dataset.farbe||'--m-blue'),
  'zum-befund':k=>{reiter='pruefen';wechsle();const li=$('[data-befund="'+CSS.escape(k.dataset.wert)+'"]');if(li){klappe(li,true);li.scrollIntoView({block:'nearest'})}},gewollt:k=>void gewollt(k.dataset.wert),alles:k=>void alles(Number(k.dataset.wert)),
  kopiere:async k=>{try{await navigator.clipboard.writeText(k.dataset.wert);melde('Kopiert. In Archicad mit «Suchen & Aktivieren» nach der eindeutigen ID suchen.')}catch{melde(k.dataset.wert)}},
  raum:k=>{const id=Number(k.dataset.wert);leuchte([id],'--m-blue')},
  werkzeug:k=>{const w=k.dataset.wert;oeffneWerkzeug(w,w==='kosten'?zurueck:'./vorschriften.html?projekt='+PROJEKT+'&pruefen=1')},
  oeffne:k=>{const f=dateien.find(x=>x.id===k.dataset.wert);if(f)void lade({datei:f})},vergleiche:k=>void vergleiche(k.dataset.wert),unterschied:k=>unterschiedZeigen(k.dataset.wert),'vergleich-zu':()=>{vergleich=null;wechsle()}
};
root.addEventListener('click',e=>{const k=e.target.closest('[data-mo]');if(k&&TUN[k.dataset.mo]&&!k.disabled)TUN[k.dataset.mo](k)});
root.addEventListener('change',e=>{const t=e.target;if(ra.waehle(e))return;if(t.matches('[data-mo-datei]')){nimmDatei(t.files?.[0]);t.value=''}else if(t.matches('[data-mo-stand]')){const f=dateien.find(x=>x.id===t.value);if(f)void lade({datei:f})}else if(t.matches('[data-mo-haus]')){angaben.haus_modell={...(angaben.haus_modell||{}),haus:t.value};einordnen();m.befunde=null;if(m.datei)void schreibe(false).then(ok=>{if(ok)melde('Gespeichert, für das ganze Team.')});wechsle()}});
root.addEventListener('input',e=>{if(!ba.zieht(e))bt.tippt(e)});
root.addEventListener('keydown',e=>{if(e.key==='Escape'&&gewaehlt!==null){e.preventDefault();waehle(null)}});
for(const n of ['dragover','drop'])document.addEventListener(n,e=>{if(![...(e.dataTransfer?.types||[])].includes('Files'))return;e.preventDefault();root.classList.toggle('zieht',n==='dragover');if(n==='drop')nimmDatei(e.dataTransfer.files[0])});document.addEventListener('dragleave',e=>{if(!e.relatedTarget)root.classList.remove('zieht')});
// Solange ein Stand ins Projekt geht, wartet die App mit dem Schließen.
window.TBA_OFFICE_TOOL=Object.freeze({kind:'modell',revision:()=>0,pending:()=>!!ablage||!!pg.lauf(),flush:()=>Promise.all([ablage,pg.lauf()]),ziel:z=>hin(z||{})});
void start();
})();
