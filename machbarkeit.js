/* TBA Office · Machbarkeit (22.12.2026, Claude; Edgar Martínez: «lo más conveniente sería que yo solo ponga la dirección y si tengo el
   B-plan que suba ese documento y listo, todo lo demás se hace solo. Después yo corrijo.»).
   Eine Adresse, dazu die Unterlagen, die es gibt. Das Office steht am Ort (amtliches Kataster, Nachbarhäuser, Gelände), findet in den
   Unterlagen die Planzeichnung, legt sie auf das Kataster, liest die Festsetzungen, sucht unter Tausenden die besten Varianten und rechnet
   Kosten, Zeit, Honorar und Umgebung. Nichts ist einzeln zu bestätigen: Gelesenes zählt, angezeigt wird nur, was zweifelhaft ist.
   Danach lässt sich alles ändern, am Modell oder in Zahlen, und alles rechnet mit.
   Rechnen: machbarkeit-kern.js mit machbarkeit-quer.js (Querhäuser) · Ort: machbarkeit-ort.js · Umgebung: machbarkeit-umgebung.js · Kosten: machbarkeit-kosten.js · Modell:
   machbarkeit-3d.js · Plan: machbarkeit-zeichnen.js · Unterlagen: machbarkeit-unterlage.js, machbarkeit-erkennen.js · Blätter:
   machbarkeit-blatt.js. Gespeichert wird in office_machbarkeiten (RLS: Projektteam), mit Revision. */
(()=>{
'use strict';
const K=window.TBA_MACHBARKEIT,B=window.TBA_MB_BILD,BL=window.TBA_MB_BLATT,C=window.TBA_MB_KOSTEN,U=window.TBA_MB_UMGEBUNG,O=window.TBA_MB_ORT,E=window.TBA_MB_ERKENNEN,UL=window.TBA_MB_UNTERLAGE,P=window.TBA_MB_PROJEKT,sb=window.MINDS_SUPABASE,root=document.getElementById('mb');
const params=new URLSearchParams(location.search),UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,PROJEKT=UUID.test(params.get('projekt')||'')?params.get('projekt'):null,IM_REITER=window.self!==window.top&&window.name!=='tba-werkzeug',inApp=!!window.WINDOW_NATIVE?.available;
const s=v=>v===null||v===undefined?'':String(v),esc=B.esc,$=q=>root.querySelector(q),de=(n,k=0)=>Number(n).toLocaleString('de-DE',{minimumFractionDigits:k,maximumFractionDigits:k}),z=K.zahlVon,BUCKET='minds-work',num=(n,k=2)=>n===null||n===undefined||n===''?'':de(n,k).replace(/\./g,'');
const neueId=v=>v+Math.random().toString(36).slice(2,9),heute=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'}),knopf=(t,a,k='btn')=>'<button type="button" class="'+k+'" '+a+'>'+t+'</button>',plural=(n,e,m)=>n===1?e:de(n)+' '+m,rund3=n=>Math.round(n*1000)/1000,warte=(ms=0)=>new Promise(r=>setTimeout(r,ms));
const REITER=[['entwurf','Entwurf'],['recht','Baurecht'],['kosten','Kosten'],['zeit','Zeit'],['umgebung','Umgebung'],['projekt','Projekt'],['grund','Grundlagen']],STUFEN=['egal','etwas','wichtig','sehr wichtig'],WEIT=112;
const safeName=n=>s(n||'datei').normalize('NFKD').replace(/[^a-zA-Z0-9._-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,120)||'datei',muss=r=>{if(r?.error)throw Error(r.error.message||s(r.error));return r?.data};
let ich='',projekt=null,leitsatz='',angaben={},dateien=[],studien=[],studie=null,st=K.LEER(),reiter='entwurf',auswahl='',aktiv=null,verlauf=[],zeichnen=null,modell=null,modellGeht=true,R=null,dirty=false,uhr=0,speichert=null,sucheLaeuft=null,lauf=null,muster=[],eigene=null,amt=null,sicht='modell',luft=false,ueber='',plan=null,wunsch='',sonne={an:false,tag:80,stunde:14},achseY='',neuDateien=[];

function fehler(t){root.innerHTML='<div class="pb-wrap">'+zurueckLink()+'<div class="pb-banner warn">'+esc(t)+'</div></div>'}
const zurueckLink=()=>IM_REITER?'':'<a class="pb-back" href="'+(PROJEKT?'./app/#section=work&project='+PROJEKT:'./app/#section=tools')+'">‹ '+(PROJEKT?'Zum Projekt':'Werkzeuge')+'</a>';
let meldeUhr=0;function melde(t,{schlecht=false,bleibt=false,html=''}={}){const e=$('[data-melde]');if(!e)return;clearTimeout(meldeUhr);e.classList.toggle('schlecht',schlecht);if(html)e.innerHTML=html;else e.textContent=t;if((t||html)&&!bleibt)meldeUhr=setTimeout(()=>{if(e.isConnected)e.textContent=''},schlecht?12000:4200)}

// ---------- Laden und Speichern ----------
async function start(){
  if(!sb)return fehler('Office-Verbindung nicht verfügbar.');const {data,error}=await sb.auth.getSession(),session=data?.session;
  if(error||!session){if(inApp){void window.WINDOW_NATIVE.call('session.signIn');return fehler('Bitte in der App anmelden.')}if(IM_REITER)return fehler('Bitte in TBA Office neu anmelden.');location.href='./';return}
  ich=session.user.id;
  try{
    const mi=await sb.from('office_members').select('user_id,role,is_active').eq('user_id',ich).maybeSingle();if(!mi.data?.is_active)return fehler('Kein Zugriff auf TBA Office.');
    if(!PROJEKT)return waehleProjekt(mi.data);
    const [pr,te,mb,da,an,li,mu]=await Promise.all([
      sb.from('office_projects').select('id,number,name,status,projektleiter_id').eq('id',PROJEKT).maybeSingle(),sb.from('office_project_members').select('user_id').eq('project_id',PROJEKT).eq('user_id',ich).limit(1),
      sb.from('office_machbarkeiten').select('id,titel,updated_at').eq('project_id',PROJEKT).eq('archiviert',false).order('updated_at',{ascending:false}).limit(50),
      sb.from('minds_work_files').select('id,name,mime_type,size_bytes,storage_path,created_at').eq('project_id',PROJEKT).order('created_at',{ascending:false}).limit(1000),
      sb.from('office_projekt_angaben').select('schluessel,wert,stand').eq('project_id',PROJEKT),sb.from('office_leitideen').select('satz').eq('project_id',PROJEKT).maybeSingle(),sb.from('office_terminplan_templates').select('phase,state').eq('is_active',true).limit(40)]);
    projekt=pr.data;if(!projekt)return fehler('Dieses Projekt gibt es nicht, oder es fehlt der Zugriff.');
    if(!(mi.data.role==='admin'||projekt.projektleiter_id===ich||te.data?.length))return fehler('Die Machbarkeit sieht das Projektteam. Die Projektleitung nimmt Sie ins Team auf.');imTeam=!!te.data?.length;
    if(mb.error)return fehler('Die Machbarkeit ist gerade nicht erreichbar. Bitte noch einmal öffnen.');
    studien=mb.data||[];dateien=da.data||[];angaben=Object.fromEntries((an.data||[]).map(a=>[a.schluessel,a]));leitsatz=s(li.data?.satz).trim();muster=mu.data||[];void holeEigene();
    const w=params.get('studie');if(studien.length)await oeffne(studien.find(x=>x.id===w)?.id||studien[0].id);else beginn();
  }catch(e){console.error('Machbarkeit',e);fehler(e?.message||'Die Machbarkeit ist nicht erreichbar.')}
}
async function waehleProjekt(ich0){
  const p=muss(await sb.from('office_projects').select('id,number,name,status,projektleiter_id').eq('status','aktiv').order('number').limit(200))||[],t=new Set((muss(await sb.from('office_project_members').select('project_id').eq('user_id',ich).limit(200))||[]).map(x=>x.project_id)),l=p.filter(x=>ich0.role==='admin'||x.projektleiter_id===ich||t.has(x.id));
  root.innerHTML='<div class="pb-wrap">'+zurueckLink()+'<header class="pb-head"><div class="pb-head-text"><p class="kicker">Werkzeuge · Entwurf</p><h1>Machbarkeit</h1><p class="pb-intro">Was passt auf dieses Grundstück? Die Studie gehört zu einem Projekt.</p></div></header><ul class="mb-projekte">'+(l.map(x=>'<li><a href="?projekt='+x.id+'"><b>'+esc(x.name)+'</b><span>'+esc(x.number)+'</span></a></li>').join('')||'<li><span>Noch kein Projekt.</span></li>')+'</ul></div>';
}
async function oeffne(id){
  await speichern();const r=muss(await sb.from('office_machbarkeiten').select('id,titel,state,server_revision').eq('id',id).maybeSingle());if(!r)return fehler('Diese Studie gibt es nicht mehr.');
  studie=r;st=K.normal(r.state);verlauf=[];auswahl='';aktiv=null;R=null;amt=null;plan=null;modell?.schliesse();modell=null;zeichnen=null;ueber='';luft=false;
  // Eine leere Studie beginnt mit der Adresse; eine ältere, gezeichnete öffnet im Plan.
  if(!st.ort&&!st.flaechen.length)return beginn();
  aktiv=st.varianten.length?{art:'variante',id:st.varianten[0].id}:st.ergebnis?.vorschlaege?.length?{art:'vorschlag',i:empfohlen()}:null;sicht=st.ort?'modell':'plan';reiter=aktiv?'entwurf':'grund';rahmen();if(st.ort)void holeAmt().then(()=>zeigeModell()).then(naeher);if(st.bild)void ladeBild();
}
const rechne=()=>R||(R=K.feldAus(st)),regelnVoll=()=>({...rechne().regeln,wohnung:Number(st.vorgaben.wohnung)||95});
function geaendert({neu=true}={}){R=null;dirty=true;clearTimeout(uhr);uhr=setTimeout(()=>void speichern(),900);if(neu)zeige()}
async function speichern(){
  clearTimeout(uhr);if(speichert)await speichert;if(!dirty||!studie)return true;dirty=false;const id=studie.id;
  // Was die Studie belegt, steht mit in ihrem Stand: Von dort lesen es die Karten der LPH 1 und 2 im Planner (karten-werkzeuge.js).
  // Ebenso die Maße des Entwurfs, mit denen «Vorschriften» und die Assistenten am Haus prüfen (vorschriften-pruefen.js).
  try{const a=auswertung();st.masse=a.masse;st.belege=st.ort||st.festsetzungen.length?a.belege.map(b=>({code:b.code,voll:b.voll,satz:s(b.satz).slice(0,400)})):[]}catch(e){console.warn('Belege der Studie',e.message)}
  speichert=(async()=>{try{const r=await sb.from('office_machbarkeiten').update({state:st,titel:studie.titel}).eq('id',id).eq('server_revision',studie.server_revision).select('server_revision');if(r.error)throw Error(r.error.message);
    if(!r.data?.length){melde('',{schlecht:true,bleibt:true,html:'Jemand hat diese Studie inzwischen geändert. '+knopf('Neuen Stand laden','data-neu-laden','btn btn-quiet')});return false}
    studie.server_revision=r.data[0].server_revision;const e=$('[data-stand]');if(e)e.textContent='Gespeichert';return true}catch(e){dirty=true;melde('Nicht gespeichert: '+e.message,{schlecht:true});return false}})();const g=await speichert;speichert=null;return g;
}
addEventListener('pagehide',()=>void speichern());document.addEventListener('visibilitychange',()=>{if(document.hidden)void speichern()});
const merke=()=>{verlauf.push(JSON.stringify({flaechen:st.flaechen,grundlage:st.grundlage,bild:st.bild,varianten:st.varianten,festsetzungen:st.festsetzungen,ort:st.ort}));if(verlauf.length>40)verlauf.shift()};
function zurueck(){const v=verlauf.pop();if(!v)return;Object.assign(st,JSON.parse(v));auswahl='';if(aktiv?.art==='variante'&&!st.varianten.some(x=>x.id===aktiv.id))aktiv=null;geaendert();zeigeModell()}

// ---------- Beginn: Adresse und Unterlagen ----------
const adresseAusProjekt=()=>{const w=angaben.ort?.wert;if(!w)return '';if(typeof w==='string')return w;return s(w.adresse||[[w.strasse,w.hausnummer].filter(Boolean).join(' '),[w.plz,w.ort||w.gemeinde].filter(Boolean).join(' ')].filter(Boolean).join(', ')||w.text).trim()};
const lesbar=f=>/pdf|image\/(png|jpe?g|webp|tiff?)/i.test(f.mime_type||'')||/\.(pdf|png|jpe?g|webp|tiff?)$/i.test(f.name),RECHT=/bebauungsplan|b-?plan|festsetz|satzung|bauvorschrift|(?:^|[^a-zäöü])(ö|oe)bv|fl(ä|ae)chennutzung|voranfrage|vorbescheid|lageplan|kataster|entwicklungskonzept/i,EIGEN=/machbarkeit|variante|entwurf\b|schwarzplan|grundriss|schnitt|ansicht|perspektive|familienh(ä|ae)us/i,passend=()=>dateien.filter(f=>lesbar(f)&&RECHT.test(f.name)&&!EIGEN.test(f.name));
const istPdf=f=>/pdf/i.test(f.mime_type||'')||/\.pdf$/i.test(f.name),herunter=async f=>{const {data,error}=await sb.storage.from(BUCKET).download(f.storage_path);if(error||!data)throw Error('Die Datei «'+f.name+'» lässt sich nicht laden.');return data};
function beginn(){
  const l=passend().slice(0,12);root.innerHTML='<div class="pb-wrap mb-wrap">'+zurueckLink()+'<section class="mb-start"><p class="kicker">Machbarkeit · '+esc(projekt.name)+'</p><h1>Was passt auf dieses Grundstück?</h1><form data-los><div data-adresse><label class="mb-adresse"><span>Adresse oder Flurstück</span><input class="pb-input" name="adresse" autocomplete="off" enterkeyhint="go" required placeholder="Musterstraße 12, 86199 Augsburg · oder Gemarkung und Flurstück" value="'+esc(st.ort?.text||adresseAusProjekt())+'"></label></div><div class="mb-ablage" data-ablage tabindex="0" role="button" aria-label="Unterlagen auswählen"><b>Unterlagen hierher ziehen oder auswählen</b><span>Was schon da ist: Bebauungsplan, Satzung, Bauvoranfrage, alles auf einmal. Sonst sucht das Office den Bebauungsplan selbst.</span><ul data-neu-dateien></ul></div>'+(l.length?'<fieldset class="mb-vorhanden"><legend>Liegt schon beim Projekt</legend>'+l.map(f=>'<label class="mb-haken"><input type="checkbox" data-nimm="'+f.id+'" checked> '+esc(f.name)+'</label>').join('')+'</fieldset>':'')+'<div class="mb-reihe"><button class="btn btn-primary mb-gross">Los</button>'+(studien.length>1?knopf('Andere Studie öffnen','data-andere','btn btn-quiet'):'')+'</div><p class="mb-melde" data-melde role="status"></p><div class="mb-treffer" data-treffer hidden></div></form></section></div>';
  zeigeNeu();
  // Vorschläge beim Tippen und die Karte dazu; ist die Adresse im Projekt schon verknüpft, steht die Karte gleich da.
  const w=angaben.ort?.wert||{},p=!st.ort&&Array.isArray(w.punkt)&&w.punkt.every(Number.isFinite)?w.punkt:null;adressfeld=window.TBA_ADRESSE?.anbinden($('[data-adresse]'),{ziel:p?{text:adresseAusProjekt(),lat:p[0],lon:p[1],land:s(w.land),bundesland:''}:null})||null;
}
let adressfeld=null;
function zeigeNeu(){const e=$('[data-neu-dateien]');if(e)e.innerHTML=neuDateien.map((d,i)=>'<li><span>'+esc(d.name)+'</span>'+knopf('Entfernen','data-neu-weg="'+i+'"','btn btn-quiet mb-klein')+'</li>').join('')}
async function los(text){
  adressfeld?.schliesse();melde('Der Ort wird gesucht …',{bleibt:true});const g=adressfeld?.ziel(),ziel=g&&g.text===text.trim()?{art:'adresse',osm:true,genau:g.haus!==false,land:O.LAENDER[g.land]?g.land:'andere',text:g.text,ort:g.ort||'',punkt:O.utm(g.lat,g.lon)}:null;let l;
  // Das Amt kennt die Hausnummern genauer; antwortet es nicht oder nur ungefähr, gilt der Punkt der gewählten Adresse.
  try{l=await O.suche(text)}catch(e){l=[];if(!ziel)return melde(e.message==='Failed to fetch'?'Die Adresssuche ist gerade nicht erreichbar.':e.message,{schlecht:true,bleibt:true})}
  if(ziel){const nah=l.filter(x=>x.genau!==false&&Math.hypot(x.punkt[0]-ziel.punkt[0],x.punkt[1]-ziel.punkt[1])<150);l=nah.length?[nah[0]]:[ziel]}
  if(!l.length)return melde('Diese Adresse hat das Office nicht gefunden. Bitte mit Ort eingeben, zum Beispiel «Hauptstraße 5, Gersthofen».',{schlecht:true,bleibt:true});
  if(l.length>1){const e=$('[data-treffer]');melde('Welcher Ort ist gemeint?',{bleibt:true});e.hidden=false;e.innerHTML=l.slice(0,6).map((t,i)=>knopf(esc(t.text),'data-ort="'+i+'"','btn')).join('');e._l=l;return}
  return ablauf(l[0]);
}

// ---------- Der Ablauf: alles in einem Zug ----------
const LAUF=[['ort','Kataster'],['modell','Nachbarhäuser und Gelände'],['plan','Bebauungsplan auf dem Kataster'],['regeln','Festsetzungen'],['entwurf','Varianten'],['umgebung','Umgebung']];
function stufe(k,zustand,info=''){if(!lauf)return;const x=lauf.z.get(k);if(x){x.s=zustand;if(info!==undefined)x.info=info}zeigeLauf()}
function zeigeLauf(){const e=$('[data-lauf]');if(!e)return;e.hidden=!lauf;if(!lauf)return;e.innerHTML='<h2>'+(lauf.fertig?'Fertig':'Das Office arbeitet')+'</h2><ol>'+[...lauf.z].map(([k,x])=>'<li class="'+x.s+'"><b>'+esc(x.t)+'</b><span>'+esc(x.info)+'</span></li>').join('')+'</ol>'+(lauf.fertig?'':knopf('Anhalten','data-halt','btn btn-quiet'))}
const zieheNeu=async()=>{const r=[];for(const d of neuDateien)r.push(await hochladen(d));neuDateien=[];return r};
async function ablauf(t){
  const nimm=new Set([...root.querySelectorAll('[data-nimm]:checked')].map(x=>x.dataset.nimm));melde('');teamNein=false;
  if(!studie||st.ort&&(st.festsetzungen.length||st.varianten.length||st.ort.flst.length)){const r=await neueStudie();if(!r)return}
  lauf={z:new Map(LAUF.map(([k,x])=>[k,{t:x,s:'wartet',info:''}])),halt:false,fertig:false};const dieser=lauf,halt=()=>dieser.halt||lauf!==dieser;
  const [E0,N0]=t.punkt.map(Math.floor),[la]=O.geo(...t.punkt);st.versatz=[E0,N0];st.grundlage={...st.grundlage,land:O.LAENDER[t.land]?t.land:'andere',nord:0,breite:Math.round(la*100)/100,gelaende:0};
  st.ort={text:t.text,land:t.land,ort:t.ort||'',gemarkung:t.gemarkung||'',punkt:[rund3(t.punkt[0]-E0),rund3(t.punkt[1]-N0)],flst:[],geholt:heute(),gelaende:null,osm:!!t.osm};st.flaechen=[];st.bild=null;st.festsetzungen=[];st.varianten=[];st.ergebnis=null;st.umgebung=null;st.unterlagen=[];st.verweise=[];st.gesehen=[];st.einpassung=null;st.planfund=null;amt=null;aktiv=null;sicht='modell';reiter='entwurf';R=null;dirty=true;rahmen();zeigeLauf();
  try{
    let neu=[];if(neuDateien.length){stufe('regeln','laeuft',plural(neuDateien.length,'Eine Unterlage wird abgelegt','Unterlagen werden abgelegt'));neu=await zieheNeu().catch(e=>{melde('Nicht abgelegt: '+e.message,{schlecht:true,bleibt:true});return []});stufe('regeln','wartet','')}
    stufe('ort','laeuft');stufe('modell','laeuft');await holeAmt();if(halt())return;
    stufe('ort',amt.flurstuecke.length||amt.karte?'fertig':'fehlt',amt.flurstuecke.length?de(amt.flurstuecke.length)+' Flurstücke'+(st.ort.gemarkung?', Gemarkung '+st.ort.gemarkung:''):amt.karte?st.ort.land==='BY'?'Amtliche Karte liegt darunter':'Das Kataster antwortet nicht; die Karte liegt darunter':'Der Dienst antwortet nicht');stufe('modell',amt.gebaeude.length||amt.raster?'fertig':'fehlt',[amt.gebaeude.length?de(amt.gebaeude.length)+' Häuser':'',amt.raster?'Gelände '+de(amt.raster.min)+' bis '+de(amt.raster.max)+' m ü. NN':''].filter(Boolean).join(', ')||'Der Dienst antwortet nicht');
    if(t.genau!==false)await grundstueckAmPunkt();blickAusHang();geaendert();zeigeModell();
    // Die Karten zu Wasser, Lärm, Boden und Schutzgebieten antworten, während das Office noch liest.
    const karten=st.flaechen.some(f=>f.art==='grundstueck')?umgebung().catch(e=>console.warn('Umgebung',e.message)):null;
    const liste=[...neu,...dateien.filter(f=>nimm.has(f.id)&&!neu.some(n=>n.id===f.id))];
    // Liegt kein Bebauungsplan dabei, sucht ihn das Office; liegt einer dabei, fragt es nur nach, was hier sonst noch gilt.
    if(st.flaechen.some(f=>f.art==='grundstueck')){if(liste.length)void fragePlaene().then(()=>{if(!halt())zeige()});else liste.push(...await suchePlan(halt));if(halt())return}
    if(liste.length)await unterlagen(liste,halt);if(halt())return;
    if(!st.flaechen.some(f=>f.art==='grundstueck')){
      // Das Office rät nicht, um welches Flurstück es geht: Es fragt, und nach dem Klick rechnet es weiter.
      for(const k of ['plan','regeln','entwurf','umgebung'])if(['wartet','laeuft'].includes(lauf.z.get(k).s))stufe(k,'wartet','');lauf=null;zeigeLauf();reiter='grund';sicht='modell';zeige();
      return melde(st.ort.land==='BY'||amt.flurstuecke.length?(t.genau===false?'Diese Hausnummer kennt die Karte nicht. ':'')+'Welches Flurstück ist es? Bitte im Modell anklicken.':'Das Kataster antwortet gerade nicht. Bitte das Grundstück im Plan zeichnen; die Karte liegt darunter.',{bleibt:true});
    }
    if(!st.flaechen.some(f=>f.art==='baufenster'))nachUmgebung(liste.length>0);else hoehenAnnehmen();
    if(!liste.length)stufe('regeln','fertig',K.planFehlt(st)?'Der Bebauungsplan fehlt noch; bis dahin nach der Umgebung':'Ohne Bebauungsplan nach der Umgebung, § 34 BauGB');geaendert();zeigeModell();
    stufe('entwurf','laeuft');await Promise.all([suche({leise:true}),karten]);if(halt())return;await umgebung({neu:false});if(halt())return;
    dieser.fertig=true;zeigeLauf();setTimeout(()=>{if(lauf===dieser){lauf=null;zeige()}},2600);geaendert();await zeigeModell();naeher();
  }catch(e){console.error('Ablauf',e);melde('Unterbrochen: '+e.message,{schlecht:true,bleibt:true})}finally{if(lauf===dieser&&!dieser.fertig){lauf=null;zeigeLauf()}void speichern();zeige()}
}
async function neueStudie(titel='Machbarkeit '+projekt.name+(studien.length?' '+(studien.length+1):'')){
  await speichern();try{const r=muss(await sb.from('office_machbarkeiten').insert({project_id:PROJEKT,titel,state:K.LEER()}).select('id,titel,updated_at,server_revision').single());studien=[r,...studien];studie=r;st=K.LEER();void sb.from('office_project_abschnitte').upsert({project_id:PROJEKT,abschnitt:'machbarkeit',created_by:ich},{onConflict:'project_id,abschnitt',ignoreDuplicates:true}).then(x=>{if(x.error)console.warn('Reiter',x.error.message)});return r}catch(e){melde('Nicht angelegt: '+e.message,{schlecht:true});return null}
}
// Wer leitet und nicht im Team ist, kann nichts ablegen (shared/projekt-team.js): Einmal wird gefragt; wer es lässt, wird im selben Ablauf nicht wieder gefragt.
let imTeam=true,teamNein=false;
async function insTeam(){
  if(imTeam)return true;if(teamNein)return false;if(!await window.TBA_PROJEKTTEAM.sicher({sb,projekt,ich})){teamNein=true;return false}
  imTeam=true;const r=await sb.from('minds_work_files').select('id,name,mime_type,size_bytes,storage_path,created_at').eq('project_id',PROJEKT).order('created_at',{ascending:false}).limit(1000);if(r.data)dateien=r.data;return true;
}
async function hochladen(d){
  if(!await insTeam())throw Error('Dateien ablegen kann nur das Projektteam');
  // Der Speicher nimmt nur <Person>/<Projekt>/<Ordner>/<Datei>, wie beim Hochladen auf dem Desktop des Projekts.
  const o=muss(await sb.from('minds_work_folders').select('id,name').eq('project_id',PROJEKT).limit(200))||[],ordner=o.find(x=>/grundst|baurecht/i.test(x.name))?.id||null,da=dateien.find(f=>f.name===d.name&&Number(f.size_bytes)===d.size);if(da)return da;
  const pfad=ich+'/'+PROJEKT+'/'+(ordner||'root')+'/'+Date.now()+'-'+Math.random().toString(36).slice(2,8)+'-'+safeName(d.name),u=await sb.storage.from(BUCKET).upload(pfad,d,{contentType:d.type||'application/octet-stream',upsert:false});if(u.error)throw Error(u.error.message);
  const r=await sb.from('minds_work_files').insert({project_id:PROJEKT,folder_id:ordner,name:d.name,mime_type:d.type||'application/octet-stream',size_bytes:d.size,storage_path:pfad,source_kind:/^image\//.test(d.type||'')?'image':/\.(pdf|docx?|xlsx?|txt)$/i.test(d.name)?'document':'file',metadata:{last_modified:d.lastModified||null,machbarkeit:true}}).select('id,name,mime_type,size_bytes,storage_path,created_at').single();if(r.error){await sb.storage.from(BUCKET).remove([pfad]);throw Error(r.error.message)}dateien=[r.data,...dateien];return r.data;
}

// ---------- Den Bebauungsplan finden ----------
const AMTFEHLER={service_unavailable:'Der amtliche Dienst antwortet nicht.',document_unavailable:'Die Unterlage ist unter ihrer Adresse nicht zu laden.',document_too_large:'Die Unterlage ist zu groß.',not_a_document:'Unter der Adresse liegt keine Datei, sondern eine Seite.',ai_quota_exhausted:'Bei OpenAI ist das Guthaben aufgebraucht.'};
async function amtFrage(body){const {data,error}=await sb.functions.invoke('office-amtsdaten',{body});if(error){let c='';try{c=(await error.context?.json())?.error||''}catch{/* ohne Grund */}throw Object.assign(Error(AMTFEHLER[c]||'Der Dienst antwortet nicht'+(c?' ('+c+')':'')+'.'),{code:c})}return body.action==='dokument'?data:data?.result||{}}
const laeuft=()=>!!lauf&&!lauf.fertig;
const ortsPunkt=()=>{const g=st.flaechen.find(f=>f.art==='grundstueck'),p=g?(c=>K.innen(c,g.p)?c:st.ort.punkt)(K.mitte(g.p)):st.ort.punkt,P=welt(p),[lat,lon]=O.geo(...P);return {lat:Math.round(lat*1e6)/1e6,lon:Math.round(lon*1e6)/1e6,mitte:(O.ZONE33.has(st.ort.land)?O.utm(lat,lon,33):P).map(v=>Math.round(v*10)/10)}};
// Was laut Verzeichnis des Landes hier gilt. null: nicht gefragt oder keine Antwort.
async function fragePlaene(){
  const wo=st.ort;if(!O.LAENDER[wo.land])return null;
  try{const r=await amtFrage({action:'plaene',land:wo.land,...ortsPunkt()});if(st.ort!==wo)return null;st.planfund={am:heute(),dienst:!!r.dienst,quelle:s(r.quelle),hinweis:s(r.hinweis),vollstaendig:!!r.vollstaendig,plaene:(r.plaene||[]).slice(0,12),netz:null};dirty=true;return st.planfund}catch(e){console.warn('Pläne',e.message);if(st.ort===wo){st.planfund={am:heute(),dienst:false,fehler:e.message,quelle:'',hinweis:'',vollstaendig:false,plaene:[],netz:null};dirty=true}return null}
}
const fundName=(t,art,endung)=>s(t).replace(/[\\/:*?"<>|«»]+/g,' ').replace(/\s+/g,' ').trim().slice(0,90)+({text:', Textteil',bauvorschriften:', Bauvorschriften',begruendung:', Begründung',legende:', Legende'}[art]||'')+'.'+endung;
/* Eine Unterlage holen: vom Amt oder von der Seite der Gemeinde, als Datei im Speicher. null, wenn sie sich nicht lesen lässt. */
async function holeUnterlage(d,titel){
  const roh=await amtFrage({action:'dokument',url:d.url,beleg:d.beleg}),da=roh instanceof Blob?roh:new Blob([roh]),blob=await UL.istTiff(da)?await UL.ausTiff(da):da,k=new Uint8Array(await blob.slice(0,1024).arrayBuffer()),t=String.fromCharCode(...k),art=/%PDF-/.test(t)?['pdf','application/pdf']:k[0]===255&&k[1]===216?['jpg','image/jpeg']:k[0]===137?['png','image/png']:null;
  return art?new File([blob],(/^bebauungsplan|satzung|vorschrift/i.test(titel)?'':'Bebauungsplan ')+fundName(titel,d.art,art[0]),{type:art[1]}):null;
}
/* Passt diese Zeichnung auf den Ort? Nur dann liegen ihre Nachbarhäuser auf denen des Katasters. Das prüft jeden Fund aus dem Netz. */
async function passtHierher(datei,halt){
  if((amt?.gebaeude||[]).length<4)return null;const doc=await UL.oeffne(datei,istPdf({mime_type:datei.type,name:datei.name}));
  try{
    const k=doc.pdf?await UL.planSeite(doc,{halt}):1;if(!k)return null;const r=await erkennePlan(doc,k,halt),q=r?.gut;if(!q?.t||q.sicher<2)return false;
    // Und das Grundstück liegt auf dem Blatt: Ein Plan des Nachbargebiets zeigt dieselben Häuser am Rand.
    const g=st.flaechen.find(f=>f.art==='grundstueck'),p=E.zurueck(q.t,g?K.mitte(g.p):st.ort.punkt),[x,y]=[p[0]/q.M,-p[1]/q.M];return x>0&&y>0&&x<r.px.width&&y<r.px.height;
  }finally{doc.schliesse()}
}
/* Ohne eigene Unterlage: erst das Verzeichnis des Landes, dann die Seiten der Gemeinde. Was gefunden ist, liegt danach im Desktop des
   Projekts und wird gelesen wie eine Unterlage, die jemand hingelegt hat. */
async function suchePlan(halt,{netz=true}={}){
  stufe('plan','laeuft','Das Office sucht den Bebauungsplan');const f=await fragePlaene();if(halt())return [];const gilt=(f?.plaene||[]).filter(p=>p.stand==='inkraft'),out=[];
  for(const p of gilt.slice(0,3)){for(const d of p.dokumente.filter(d=>['plan','text'].includes(d.art))){if(halt())return out;stufe('plan','laeuft','«'+p.name+'» wird geladen');try{const datei=await holeUnterlage(d,p.name);if(!datei){d.nur='seite';continue}const r=await hochladen(datei);d.datei=r.id;if(!out.some(x=>x.id===r.id))out.push(r)}catch(e){d.nur='seite';console.warn('Unterlage',e.message)}}dirty=true}
  if(!out.length&&netz&&st.ort.ort)out.push(...await sucheImNetz(gilt[0]||null,halt));
  if(!out.length)stufe('plan','laeuft',gilt.length?'«'+gilt[0].name+'» gilt hier, die Unterlage ist nicht online zu finden':'Kein Bebauungsplan gefunden');return out;
}
async function sucheImNetz(p,halt=()=>false){
  stufe('plan','laeuft',p?'Unterlage zu «'+p.name+'» wird gesucht':'Seiten der Gemeinde werden durchsucht');const strasse=s(st.ort.text).split(',')[0].replace(/\s+\d.*$/,'').trim(),out=[];st.planfund=st.planfund||{am:heute(),dienst:false,quelle:'',hinweis:'',vollstaendig:false,plaene:[],netz:null};
  try{
    const r=await amtFrage({action:'suche',machbarkeit_id:studie.id,land:st.ort.land,gemeinde:st.ort.ort,strasse,name:p?.name||'',nummer:p?.nummer||''}),l=(r.gefunden||[]).map(x=>({titel:x.titel,url:x.url,art:x.art,warum:x.warum,datei:x.datei,beleg:x.beleg,stand:x.rechtskraeftig===false?'entwurf':''}));st.planfund.netz={gefunden:l,seite:s(r.gemeinde_seite),hinweis:s(r.hinweis)};dirty=true;let sicher=false;
    const zuerst=d=>['alles','plan'].includes(d.art)?0:1;
    for(const d of l.filter(x=>x.datei&&x.stand!=='entwurf'&&x.art!=='begruendung').sort((a,b)=>zuerst(a)-zuerst(b)).slice(0,5)){
      if(halt())return out;stufe('plan','laeuft','«'+d.titel+'» wird geprüft');let datei;try{datei=await holeUnterlage({url:d.url,beleg:d.beleg,art:d.art},d.titel)}catch(e){console.warn('Unterlage',e.message)}if(!datei){d.passt=false;continue}
      // Die Zeichnung muss auf das Kataster passen; Text und Vorschriften gelten nur zusammen mit ihr.
      const passt=!zuerst(d)?await passtHierher(datei,halt).catch(()=>null):sicher?true:null;d.passt=passt;if(passt!==true)continue;sicher=true;const x=await hochladen(datei);d.abgelegt=x.id;out.push(x);
    }
  }catch(e){console.warn('Suche',e.message);st.planfund.netz={gefunden:[],seite:'',hinweis:e.message};dirty=true}return out;
}
// Von Hand nachgeholt: eine Unterlage aus dem Verzeichnis oder dem Netz ablegen und lesen.
async function nimmPlan(d,titel){
  if(laeuft())return;melde('«'+titel+'» wird geladen …',{bleibt:true});
  try{const datei=await holeUnterlage(d,titel);if(!datei)throw Error('Unter der Adresse liegt keine Datei, die sich lesen lässt. Bitte dort öffnen und den Plan hier ablegen.');const r=await hochladen(datei);d.datei!==undefined&&d.titel?d.abgelegt=r.id:d.datei=r.id;melde('');return nachlesen([r])}catch(e){melde(e.message,{schlecht:true,bleibt:true})}
}
/* Was hier gilt: die Pläne aus dem Verzeichnis, was davon gelesen ist, was im Netz lag und wen man sonst fragt. */
function anfrageBrief(gilt){
  const fl=st.ort.flst.map(x=>x.nr).filter(Boolean),wo=[st.ort.text,fl.length?(fl.length>1?'Flurstücke ':'Flurstück ')+fl.join(', '):'',st.ort.gemarkung?'Gemarkung '+st.ort.gemarkung:''].filter(Boolean).join(', ');
  return 'mailto:?subject='+encodeURIComponent('Bebauungsplan für '+st.ort.text)+'&body='+encodeURIComponent('Sehr geehrte Damen und Herren,\n\nwir prüfen, was auf diesem Grundstück gebaut werden kann: '+wo+'.\n\n'+(gilt?'Dort gilt nach dem Verzeichnis des Landes der Bebauungsplan «'+gilt.name+'». Bitte schicken Sie uns die Planzeichnung, den Textteil und die örtlichen Bauvorschriften als PDF, dazu spätere Änderungen.':'Gilt dort ein Bebauungsplan oder eine andere Satzung? Wenn ja, bitten wir um die Planzeichnung, den Textteil und die örtlichen Bauvorschriften als PDF. Wenn nicht, genügt uns die Auskunft, ob das Grundstück im Innenbereich nach § 34 BauGB liegt.')+'\n\nVielen Dank und freundliche Grüße\n');
}
function planKarte0(){
  const f=st.planfund;if(!f||!st.ort)return '';const gelesen=new Set((st.unterlagen||[]).filter(u=>u.gelesen).map(u=>u.id)),da=gelesen.size>0,offen=new Set(K.plaeneDazu(st)),gilt=f.plaene.filter(p=>p.stand==='inkraft'),kommt=f.plaene.filter(p=>p.stand!=='inkraft'),n=f.netz,netz=(n?.gefunden||[]).map((d,i)=>({d,i})).filter(({d})=>!d.abgelegt&&(!da||d.passt!==false)),vonDort=(n?.gefunden||[]).filter(d=>gelesen.has(d.abgelegt)),haus=u=>{try{return new URL(u).hostname}catch{return ''}},tag=d=>new Date(d+'T12:00:00').toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'}),
    link=(u,x)=>'<a class="mb-link" href="'+esc(u)+'" target="_blank" rel="noopener">'+x+'</a>',ART={plan:['Plan','ansehen'],text:['Textteil','ansehen'],begruendung:['Begründung',''],legende:['Legende','']},frei=!laeuft();
  const zeile=p=>'<li><b>'+esc(p.name)+'</b><span class="meta">'+esc([p.art!=='Bebauungsplan'?p.art:'',p.nummer?'Nr. '+p.nummer:'',p.stand!=='inkraft'?'im Verfahren':p.inkraft?'in Kraft seit '+tag(p.inkraft):'in Kraft'].filter(Boolean).join(' · '))+'</span>'+(offen.has(p)?'<span class="mb-fremd">Noch nicht gelesen</span>':'')+
    (p.dokumente.length?'<span class="mb-reihe">'+p.dokumente.map((d,j)=>{const [a,b]=ART[d.art];return d.datei&&gelesen.has(d.datei)?'<span class="meta">'+a+' gelesen</span>':link(d.url,(a+' '+b).trim())+(d.nur==='seite'?'<span class="meta">hier nicht lesbar</span>':d.art==='plan'&&frei?knopf('Ablegen und lesen','data-plan-nimm="'+f.plaene.indexOf(p)+'.'+j+'"','btn btn-quiet'):'')}).join('')+'</span>':'')+'</li>';
  let t='';
  if(gilt.length)t+='<ul class="mb-plaene">'+gilt.map(zeile).join('')+'</ul>';else t+='<p class="meta">'+esc(f.dienst?f.vollstaendig?'Hier gilt kein Bebauungsplan.':'Im Verzeichnis des Landes steht hier keiner.':f.fehler||f.hinweis||'Für dieses Land gibt es kein Verzeichnis.')+'</p>';
  if(vonDort.length)t+='<p class="meta">Gelesen: '+vonDort.map(d=>link(d.url,esc(d.titel))+', '+esc(haus(d.url))).join('; ')+'</p>';
  if(kommt.length)t+='<ul class="mb-plaene">'+kommt.map(zeile).join('')+'</ul>';
  if(netz.length)t+='<p class="meta">'+(da?'Auf Seiten der Gemeinde liegt noch:':'Auf Seiten der Gemeinde gefunden:')+'</p><ul class="mb-plaene">'+netz.map(({d,i})=>'<li>'+link(d.url,esc(d.titel))+(d.warum?'<span class="meta">'+esc(d.warum)+'</span>':'')+(d.passt===false?'<span class="mb-fremd">Die Zeichnung passt nicht auf dieses Kataster.</span>':'')+(d.datei&&frei?'<span class="mb-reihe">'+knopf('Ablegen und lesen','data-netz-nimm="'+i+'"','btn btn-quiet')+'</span>':'')+'</li>').join('')+'</ul>';
  if(!da&&frei)t+='<div class="mb-ablage klein" data-ablage tabindex="0" role="button"><b>Bebauungsplan hierher ziehen oder auswählen</b></div><div class="mb-reihe mb-knapp">'+(n?'':knopf('Im Netz suchen','data-plan-netz','btn btn-quiet'))+(n?.seite?link(n.seite,'Seite der Gemeinde'):'')+'<a class="btn btn-quiet" href="'+esc(anfrageBrief(gilt[0]))+'">'+(s(st.ort.ort)?'Gemeinde '+esc(st.ort.ort):'Gemeinde')+' anfragen</a></div>';
  return karte('Bebauungsplan',t+(f.quelle?'<p class="mb-quellen">'+esc(f.quelle)+(f.hinweis&&f.dienst&&!f.vollstaendig?'. '+esc(f.hinweis):'')+'</p>':''),f.am?'<span class="meta">gefragt am '+tag(f.am)+'</span>':'');
}

// ---------- Der Ort aus amtlichen Daten ----------
const lokal=p=>p.map(q=>[rund3(q[0]-st.versatz[0]),rund3(q[1]-st.versatz[1])]),welt=q=>[q[0]+st.versatz[0],q[1]+st.versatz[1]],noch=async f=>{try{return await f()}catch{await warte(500);return f()}};
async function holeAmt(){
  const P=welt(st.ort.punkt),land=st.ort.land,wo=st.ort;const [k,g,r]=await Promise.all([O.LAENDER[land]&&land!=='BY'?noch(()=>O.kataster(land,P,WEIT+20,amtFrage)).catch(e=>{console.warn('Kataster',e.message);return null}):null,noch(()=>O.gebaeude3d(P,WEIT)).catch(e=>{console.warn('LoD2',e.message);return []}),noch(()=>O.gelaende(P,WEIT+14,2.5)).catch(e=>{console.warn('Gelände',e.message);return null})]);
  if(st.ort!==wo)return;const [E0,N0]=st.versatz,um=t=>t.map(d=>d.map(q=>[q[0]-E0,q[1]-N0,q[2]])),fuss=new Map((k?.gebaeude||[]).map(x=>[x.id,x])),a={flurstuecke:land==='BY'?(st.ort.teile||[]).map(t=>({id:t.id,nr:'',buch:null,p:t.p})):(k?.flurstuecke||[]).map(f=>({...f,p:lokal(f.p)})),nutzung:(k?.nutzung||[]).map(f=>({...f,p:lokal(f.p)})),gebaeude:[],raster:null,karte:null,luftbild:null};
  for(const h of g){const x=fuss.get(h.kurz),p=x?lokal(x.p):lokal(O.umrissAus(h.dach));a.gebaeude.push({kurz:h.kurz,art:x?.art||'',dach:um(h.dach),wand:um(h.wand),boden:h.boden,traufe:h.traufe,first:h.first,p})}
  if(r){let lo=1e9,hi=-1e9;for(const v of r.z)if(Number.isFinite(v)){lo=Math.min(lo,v);hi=Math.max(hi,v)}a.raster={...r,x0:r.x0-E0,y0:r.y0-N0,min:lo,max:hi};
    if(!st.ort.gelaende){const sw=4,n=Math.ceil((WEIT+8)/sw),x0=st.ort.punkt[0]-n*sw,y0=st.ort.punkt[1]-n*sw,nx=2*n+1,h0=Math.floor(lo),zz=[];for(let j=0;j<nx;j++)for(let i=0;i<nx;i++)zz.push(Math.round((O.hoeheIm(a.raster,x0+i*sw,y0+j*sw)-h0)*100));st.ort.gelaende={x0:rund3(x0),y0:rund3(y0),s:sw,nx,ny:nx,h0,z:zz};R=null;dirty=true}}
  st.ort.quelle=k?.quelle||'';if(land==='BY'||!a.flurstuecke.length)a.karte=await bildVon(O.karte(land==='BY'?'parzellenfarbe_BY':'karte',kasten(),2048,2048)).then(i=>land==='BY'?O.ruhig(i):i).catch(()=>null);
  if(st.ort!==wo)return;amt=a;amtlicheFlaechen();   // inzwischen eine andere Studie offen: Ihre Umgebung holt sie selbst
}
// Was auf dem eigenen Grundstück steht, weicht dem Neuen, solange niemand sagt, dass es bleibt; auch ein Gebäude, das über die Grenze reicht.
const istBestand=(h,eigen=st.flaechen.filter(f=>f.art==='grundstueck'))=>h.p.length>2&&eigen.some(g=>K.ueberlapp(h.p,g.p)>12);
const kasten=(r=WEIT)=>{const [x,y]=welt(st.ort.punkt);return [x-r,y-r,x+r,y+r]},bildVon=u=>new Promise((ok,nein)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=()=>nein(Error('Karte nicht erreichbar'));i.src=u});
const gehoert=f=>st.ort.flst.some(x=>x.id===f.id),katasterZeilen=()=>(amt?.flurstuecke||[]).map(f=>({p:f.p,nr:f.nr}));
// Wo das Kataster nur ein Bild ist, liegt es unter dem Plan.
const planKarte=()=>{if(!amt?.karte)return null;if(!amt.kartenHref){const c=amt.karte.toDataURL?amt.karte:(i=>{const x=document.createElement('canvas');x.width=i.naturalWidth;x.height=i.naturalHeight;x.getContext('2d').drawImage(i,0,0);return x})(amt.karte);amt.kartenHref=c.toDataURL('image/jpeg',.86)}const [x,y]=st.ort.punkt;return {href:amt.kartenHref,x:x-WEIT,y:y+WEIT,b:2*WEIT}};
// Die Nachbarn mit ihren Dächern, ohne den Bestand auf dem eigenen Grundstück, der weicht.
const nachbarDaecher=()=>!amt?.gebaeude.length?undefined:st.ort.bestandBleibt?amt.gebaeude:amt.gebaeude.filter(h=>!istBestand(h));
/* Nachbarhäuser, Straßen und Grün gehen als Flächen in die Rechnung ein: Sonne, Verbauung, Abstandsflächen. Was jemand gezeichnet hat, bleibt. */
function amtlicheFlaechen(){
  if(!amt)return;const P=st.ort.punkt,eigen=st.flaechen.filter(f=>f.art==='grundstueck'),nah=p=>K.innen(P,p)||K.amRand(P,p)<95,alt=st.flaechen.filter(f=>f.von!=='amtlich'||f.art==='grundstueck'),l=[];
  if(!alt.some(f=>f.art==='strasse'))for(const f of amt.nutzung)if(nah(f.p))l.push({id:neueId('u'),art:f.art,name:'',von:'amtlich',p:f.p.map(q=>q.map(v=>Math.round(v*100)/100))});
  for(const h of amt.gebaeude){if(h.p.length<3||K.flaeche(h.p)<12||!nah(h.p)||istBestand(h,eigen))continue;l.push({id:neueId('n'),art:'nachbar',name:'',von:'amtlich',amt:h.kurz,h:num(h.first),p:h.p.map(q=>q.map(v=>Math.round(v*100)/100))})}
  st.flaechen=[...alt,...l.slice(0,330)];R=null;dirty=true;
}
async function grundstueckAmPunkt(){
  const P=st.ort.punkt,q=amt.flurstuecke.map(f=>({f,d:K.innen(P,f.p)?0:K.amRand(P,f.p)})).sort((a,b)=>a.d-b.d)[0];if(q&&q.d<25)return setzeFlst([q.f]);
  if(st.ort.land==='BY'){const p=await flurstueckAusKarte(P).catch(()=>null);if(p)setzeFlst([p])}
}
function setzeFlst(l){
  st.ort.flst=l.map(f=>({id:f.id,nr:f.nr||'',buch:f.buch||null}));
  // Aus der bayerischen Karte kommen Stücke ohne Nummer: Was aneinanderliegt, wird ein Grundstück.
  if(st.ort.land==='BY'&&l.length){st.ort.teile=l.map(f=>({id:f.id,p:f.p}));const nah=(a,b)=>Math.min(...a.map(q=>K.amRand(q,b)),...b.map(q=>K.amRand(q,a)))<.9,g=[];for(const f of l){const an=g.filter(x=>x.some(y=>nah(y.p,f.p)));for(const x of an)g.splice(g.indexOf(x),1);g.push([f,...an.flat()])}l=g.map(x=>x.length>1?{...x[0],p:E.vereine(x.map(y=>y.p),{zu:1})||x[0].p}:x[0])}
  st.flaechen=[...st.flaechen.filter(f=>f.art!=='grundstueck'),...l.map(f=>({id:'g'+s(f.id).replace(/\W/g,'').slice(-24),flst:f.id,art:'grundstueck',name:f.nr||'',buch:f.buch||null,von:'amtlich',p:f.p.map(q=>q.map(v=>Math.round(v*100)/100))}))];if(l[0]?.gemarkung)st.ort.gemarkung=l[0].gemarkung;amtlicheFlaechen();R=null;dirty=true;
}
// Der Hang sagt, wohin man schaut: Fällt das Gelände um mehr als vier Prozent, zählt der Blick ins Tal mit, bis jemand etwas anderes setzt.
function blickAusHang(){
  const g=st.flaechen.find(f=>f.art==='grundstueck');if(!g||st.grundlage.blick!==null)return;const F=rechne().feld,c=K.mitte(g.p),h=(x,y)=>K.gelaendeAn(F.gelaende,c[0]+x,c[1]+y),dx=(h(30,0)-h(-30,0))/60,dy=(h(0,30)-h(0,-30))/60;
  if(Math.hypot(dx,dy)<.04)return;st.grundlage.blick=(Math.round(Math.atan2(-dx,-dy)/Math.PI*36)*5+360)%360;if(!st.wichtig.blick)st.wichtig.blick=1;R=null;
}
/* Bayern gibt Flurstücke nur als Bild frei: die Fläche um den Punkt, von schwarzen Linien umschlossen. Ein Bild von 180 Metern reicht für die
   Umgebung; Punkte weiter außen bekommen ihr eigenes. Reicht die Fläche bis an den Bildrand oder ist sie auf der farbigen Karte weiß, ist
   es eine Straße. */
async function flaecheUm(P,strasse=false){
  const hole=async(M,r)=>{const [E0,N0]=welt(M),px=Math.round(r*40),i=await bildVon(O.karte('parzellen_BY',[E0-r,N0-r,E0+r,N0+r],px,px)),c=document.createElement('canvas');c.width=c.height=px;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,px,px);g.drawImage(i,0,0,px,px);return {M,r,px,bild:UL.punkte(c)}};
  const mitte=st.ort.punkt,nah=Math.max(Math.abs(P[0]-mitte[0]),Math.abs(P[1]-mitte[1]))<55;let q=nah&&amt.parzellen;if(!q){q=await hole(nah?mitte:P,nah?90:70);if(nah)amt.parzellen=q}
  const m=2*q.r/q.px,f=await UL.rechne('fuelle',{bild:q.bild,x:(P[0]-q.M[0]+q.r)/m,y:(q.M[1]+q.r-P[1])/m,opt:{mm:4,grenze:.5}});if(!f||f.length<3)return null;const p=f.map(([x,y])=>[rund3(q.M[0]-q.r+x*m),rund3(q.M[1]+q.r-y*m)]),fl=K.flaeche(p),R=q.r-1;if(fl<8||fl>12000||p.some(e=>Math.abs(e[0]-q.M[0])>R||Math.abs(e[1]-q.M[1])>R))return null;
  return !strasse&&amt.karte?.weiss&&amt.karte.weiss(p.map(welt),kasten())>.6?null:p;
}
// Punkte dicht vor den Wänden eines Hauses, je Wand etwa alle Meter einer.
const rundum=p=>{const q=K.linksherum(p),out=[];for(let i=0;i<q.length;i++){const w=K.wandAus(q,i),n=Math.max(1,Math.round(w.l/1.2));for(let j=0;j<n;j++){const t=(j+.5)/n;out.push([w.a[0]+(w.b[0]-w.a[0])*t+w.n[0]*.7,w.a[1]+(w.b[1]-w.a[1])*t+w.n[1]*.7])}}return out};
/* Auf dem Bild zerschneiden auch die Hauswände die Fläche. Darum gehört zum Hof jedes Haus, dessen Wände überwiegend an ihm liegen; und wer ein
   Haus trifft, meint den Hof, an den die meisten seiner Wände stoßen. */
async function flurstueckAusKarte(P,{strasse=false}={}){
  const hier=amt.gebaeude.find(h=>h.p.length>2&&K.innen(P,h.p));let hof=null;
  if(!hier)hof=await flaecheUm(P,strasse);else{const l=rundum(hier.p),wahl=[];for(const q of l.filter((_,i)=>i%Math.ceil(l.length/9)===0)){if(wahl.some(w=>K.innen(q,w)))continue;const p=await flaecheUm(q,strasse);if(p)wahl.push(p)}hof=wahl.map(p=>[p,l.filter(q=>K.innen(q,p)).length]).sort((a,b)=>b[1]-a[1])[0]?.[0]||null}
  if(!hof&&!hier)return null;const dazu=amt.gebaeude.filter(h=>h.p.length>2&&(h===hier||hof&&(l=>l.filter(q=>K.innen(q,hof)).length/l.length>.5)(rundum(h.p)))),p=E.vereine([hof,...dazu.map(h=>h.p)].filter(Boolean))?.map(q=>q.map(rund3));if(!p||K.flaeche(p)<40)return null;
  const da=amt.flurstuecke.find(x=>K.ueberlapp(x.p,p)>K.flaeche(p)*.85);if(da)return da;const [E0,N0]=welt(K.mitte(p)),neu={id:'by-'+Math.round(E0)+'-'+Math.round(N0),nr:'',buch:null,p};amt.flurstuecke.push(neu);return neu;
}
/* Ohne Bebauungsplan: das größte Baufenster mit drei Metern Abstand, und als Maß, was die Nachbarn vormachen. */
function nachUmgebung(mitPlan){
  const {feld}=rechne(),boden=(x,y)=>K.gelaendeAn(feld.gelaende,x,y),n=U.nachbarschaft((amt?.gebaeude||[]).filter(h=>!istBestand(h)),st.ort.punkt,boden),q={name:K.planFehlt(st)?'Umgebung, bis der Bebauungsplan vorliegt':'Umgebung, § 34 BauGB',ziffer:'aus '+n.n+' Nachbarhäusern'},l=[],neu=(art,wert,zahl,gilt,kurz,quelle=q)=>st.festsetzungen.push({id:neueId('r'),art,wert,zahl,gilt,quelle,stand:'gelesen',von:'umgebung',wirkung:'grenze',kurz});let i=0,grz=0;
  // Wie dicht: aus den bebauten Flurstücken ringsum; ohne Kataster überbaute Fläche im Umkreis von 60 Metern gegen das Land ohne Straßen, dazu
  // ein Viertel, weil die dichteren zählen.
  const dichte=(amt?.flurstuecke||[]).map(f=>{const h=amt.gebaeude.filter(x=>x.p.length>2&&K.innen(K.mitte(x.p),f.p)).reduce((a,x)=>a+K.flaeche(x.p),0);return h>50?h/K.flaeche(f.p):0}).filter(x=>x>.03&&x<.9).sort((a,b)=>a-b);
  if(dichte.length>4){grz=Math.round(dichte[Math.floor(dichte.length*.8)]*100)/100;neu('grz',num(grz),grz,'alle','So dicht wie die dichteren Nachbarn',{...q,ziffer:'aus '+dichte.length+' bebauten Flurstücken'})}
  else if(amt?.karte?.weiss&&n.n>4){const [cx,cy]=st.ort.punkt,kreis=Array.from({length:40},(_,k)=>[cx+60*Math.cos(k*Math.PI/20),cy+60*Math.sin(k*Math.PI/20)]),land=Math.PI*3600*(1-amt.karte.weiss(kreis.map(welt),kasten())),zu=amt.gebaeude.filter(h=>h.p.length>2&&Math.hypot(K.mitte(h.p)[0]-cx,K.mitte(h.p)[1]-cy)<60).reduce((a,h)=>a+K.flaeche(h.p),0),g=Math.round(Math.min(.8,zu/land*1.25)*100)/100;if(g>.05){grz=g;neu('grz',num(g),g,'alle','So dicht wie die Nachbarschaft',{...q,ziffer:'im Umkreis von 60 m'})}}
  // Wie tief hinter der Straße hier gebaut ist, gibt die Bebauungstiefe; wie lang die Häuser sind, die Länge der eigenen; die GRZ, wie viele es werden.
  const strassen=st.flaechen.filter(f=>f.art==='strasse').map(f=>f.p),fern=strassen.length?n.haeuser.map(h=>{const c=K.mitte(h.p),nah=[...strassen].sort((a,b)=>K.amRand(c,a)-K.amRand(c,b))[0];return Math.max(...h.p.map(e=>K.amRand(e,nah)))}).sort((a,b)=>a-b):[],T=Math.max(16,fern.length?fern[Math.floor(fern.length*.85)]-3:0);
  for(const g of st.flaechen.filter(f=>f.art==='grundstueck')){
    const c0=K.mitte(g.p),str=[...strassen].sort((a,b)=>K.amRand(c0,a)-K.amRand(c0,b))[0]||null,r=K.groesstesRechteck(g.p,3,str?{tief:T,vorn:str}:{});if(!r)continue;
    for(const p of K.teileFenster(r,{lang:n.lang||24,tief:Number(st.vorgaben.tief)||15,hoechstens:grz?Math.min(6,Math.max(1,Math.round(grz*K.flaeche(g.p)/(n.grund.mitte||120)))):6})){i++;l.push({id:neueId('f'),art:'baufenster',name:'BF '+i,haus:'Haus '+i,von:'gerechnet',p})}
  }
  st.flaechen.push(...l);
  if(n.n>2)for(const b of l){const c=K.mitte(b.p),h=boden(c[0],c[1]),z0=w=>Math.round((h+w)*100)/100;neu('gh',num(z0(n.first.hoch))+' m ü. NN',z0(n.first.hoch),b.id,'First wie die höheren Nachbarn, '+de(n.first.hoch,1)+' m über Gelände');neu('th',num(z0(n.traufe.hoch))+' m ü. NN',z0(n.traufe.hoch),b.id,'Traufe wie die höheren Nachbarn, '+de(n.traufe.hoch,1)+' m über Gelände')}
  if(mitPlan)for(const f of st.festsetzungen)if(f.von==='umgebung'&&['th','gh'].includes(f.art))f.hinweis='Im Bebauungsplan nicht gefunden; angenommen wie die höheren Nachbarn.';
  R=null;dirty=true;stufe('plan',l.length?'fertig':'fehlt',l.length?(mitPlan?'Keine Baugrenzen gefunden, ':'')+plural(l.length,'ein Baufenster','Baufenster')+' mit 3 m Abstand':'Kein Platz für ein Baufenster gefunden');
}

/* Ein Baufenster aus dem Plan, dessen Höhe sich nicht lesen ließ: bis jemand sie einträgt, so hoch wie die höheren Nachbarn. */
function hoehenAnnehmen(){
  const {feld,regeln}=rechne(),ohne=feld.baufenster.filter(b=>b.gh===null&&b.th===null);if(!ohne.length||regeln.vollgeschosse)return;const boden=(x,y)=>K.gelaendeAn(feld.gelaende,x,y),n=U.nachbarschaft((amt?.gebaeude||[]).filter(h=>!istBestand(h)),st.ort.punkt,boden);if(n.n<3)return;
  for(const b of ohne){const c=K.mitte(b.p),h=boden(c[0],c[1]);for(const [art,w] of [['gh',n.first.hoch],['th',n.traufe.hoch]]){const z0=Math.round((h+w)*100)/100;st.festsetzungen.push({id:neueId('r'),art,wert:num(z0)+' m ü. NN',zahl:z0,gilt:b.id,quelle:{name:'Umgebung',ziffer:'aus '+n.n+' Nachbarhäusern'},stand:'gelesen',von:'umgebung',wirkung:'grenze',hinweis:'Im Bebauungsplan nicht gefunden; angenommen wie die höheren Nachbarn.'})}}R=null;dirty=true;
}

// ---------- Unterlagen ----------
let blatt=null;function schliesseBlatt(){blatt?.doc?.schliesse();blatt=null}
/* Alle Unterlagen in einem Zug: die Planzeichnung finden und auf das Kataster legen, dann lesen, was gilt. */
async function unterlagen(alle,halt=()=>false){
  // Verbindliches zuerst. Übersichten, Konzepte und eigene Entwürfe stehen dabei, gelesen werden sie nur, wenn sonst nichts da ist.
  const art=f=>K.unterlageArt(f.name),fest=alle.filter(f=>!['ueberblick','entwurf'].includes(art(f))),liste=[...(fest.length?fest:alle)].sort((a,b)=>/b-?plan|bebauungsplan/i.test(b.name)-/b-?plan|bebauungsplan/i.test(a.name));
  st.unterlagen=[...(st.unterlagen||[]).filter(u=>!alle.some(f=>f.id===u.id)),...alle.map(f=>({id:f.id,name:f.name,gelesen:liste.includes(f),...(liste.includes(f)?{offen:true}:{})}))];const docs=new Map();
  try{
    stufe('plan','laeuft',plural(liste.length,'Eine Unterlage wird geöffnet','Unterlagen werden geöffnet'));const l=[],schonda=st.flaechen.some(f=>f.art==='baufenster'&&f.von!=='gerechnet');
    let liegt=schonda;
    for(const f of liste){
      if(halt())return;let x=null;try{const doc=await UL.oeffne(await herunter(f),istPdf(f));docs.set(f.id,doc);if(liegt)continue;const k=doc.pdf?await UL.planSeite(doc,{halt,fortschritt:(a,b)=>stufe('plan','laeuft',f.name+', Seite '+a+' von '+b)}):1,wert=k?E.planWert(UL.punkte(await doc.bild(k,440))):0;if(k&&wert>0)l.push(x={f,doc,k,b:wert+(/bebauungsplan|b-?plan/i.test(f.name)?2:0)})}catch(e){console.warn(f.name,e.message);melde('«'+f.name+'» lässt sich nicht öffnen.',{schlecht:true})}
      // Eine eindeutige Zeichnung probiert das Office gleich. Liegt sie auf dem Kataster, sucht es in den übrigen Unterlagen nicht weiter.
      if(x?.b>5){x.da=true;await legePlan(x,halt);if(halt())return;liegt=!!st.einpassung;x.fremd=!liegt}
    }
    if(!liegt){
      l.sort((a,b)=>b.b-a.b);for(const x of l.filter(x=>!x.da).slice(0,3)){await legePlan(x,halt);if(halt())return;if(liegt=!!st.einpassung)break;x.fremd=true}
      // Passt keine, bleibt die deutlichste liegen, damit jemand sie von Hand anlegt.
      if(!l.length)stufe('plan','fehlt','In den Unterlagen ist keine Planzeichnung');else if(!liegt&&st.bild?.file_id!==l[0].f.id)await legePlan(l[0],halt);
    }
    if(liegt&&!schonda)for(const u of st.unterlagen){delete u.fremd;if(l.some(x=>x.fremd&&x.f.id===u.id))u.fremd=true}
    if(halt())return;geaendert();zeigeModell();await lese(liste.filter(f=>docs.has(f.id)),docs,halt);
  }finally{for(const d of docs.values())if(d!==blatt?.doc)d.schliesse()}
}
// Baugrenzen und Nachbarhäuser auf der Zeichnung erkennen und auf das Kataster legen; schreibt noch nichts.
async function erkennePlan(doc,k,halt){
  const g=await doc.blatt(k),c=await doc.bild(k,2480),px=UL.punkte(c),mm=g?px.width/(g[0]/72*25.4):px.width/420,text=await doc.text(k).catch(()=>''),n0=g?UL.massstabAus(text):0,haeuser=(amt?.gebaeude||[]).map(h=>h.p).filter(p=>p.length>2);let gut=null;
  // Ohne lesbaren Maßstab probiert das Office die üblichen: Der richtige ist der, bei dem die Nachbarhäuser auf dem Kataster liegen.
  for(const n of n0?[n0]:[500,1000,250,2000]){if(halt())return null;const m=n/1000/mm,r=await UL.rechne('erkenne',{bild:px,opt:{m,mm}}).catch(()=>null);if(!r)continue;const M=m*r.faktor,um=p=>p.map(([x,y])=>[x*M,-y*M]),t=haeuser.length>2?E.passeEin(r.nachbarn.map(um),haeuser):null,wert=t?t.treffer/t.von-Math.min(.5,t.rest*.2):r.baufenster.length?.01:0;if(wert>(gut?.wert||0))gut={wert,r,t,n,m,M,um};if(t&&t.treffer>=5&&t.rest<.7)break}
  if(gut?.t)gut.sicher=E.sicherheit(gut.r.nachbarn.map(gut.um),haeuser,gut.t);return halt()?null:{g,px,gut};
}
async function legePlan({f,doc,k},halt){
  stufe('plan','laeuft','Seite '+k+' wird erkannt');const e=await erkennePlan(doc,k,halt);if(!e)return;const {g,px,gut}=e;
  st.bild={file_id:f.id,name:f.name,seite:k,seiten:doc.seiten,m:.05,px:0,x:0,y:0,dreh:0,an:true,geeicht:false,blatt:g?g[0]:0};blatt={id:f.id,doc};
  if(!gut?.sicher){st.einpassung=null;st.bild.m=(gut?.M||.1);st.bild.px=px.width;st.bild.geeicht=!!gut;st.bild.n=gut?.n||0;stufe('plan','fehlt',gut?.t?'Der Plan passt nicht sicher auf das Kataster':'Der Plan passt nicht von selbst auf das Kataster');return}
  const T=gut.t,setz=p=>gut.um(p).map(q=>E.lege(T,q).map(rund3)),neu=(art,p,o={})=>({id:neueId('f'),art,name:'',von:'erkannt',p:setz(p),...o}),
    // Der Ort kommt vom Kataster, die Maße aus dem Plan: um die Mitte des Baufensters auf dessen Meter zurück.
    genau=(p,c)=>setz(p).map(q=>[0,1].map(i=>rund3(c[i]+(q[i]-c[i])/T.faktor)));
  st.bild={...st.bild,m:gut.M*T.faktor,px:px.width,x:T.schieb[0],y:T.schieb[1],dreh:T.dreh,n:gut.n,geeicht:true};st.einpassung={treffer:T.treffer,von:T.von,rest:Math.round(T.rest*100)/100,massstab:gut.n};
  const mitten=gut.r.baufenster.map(b=>K.mitte(setz(b.p))),bf=gut.r.baufenster.map((b,i)=>neu('baufenster',b.p,{name:'BF '+(i+1),haus:'Haus '+(i+1),p:genau(b.p,mitten[i])})),zo=gut.r.baufenster.flatMap((b,i)=>b.zonen.map(q=>neu('zone',q.p,{p:genau(q.p,mitten[i])})));st.flaechen=[...st.flaechen.filter(x=>!['baufenster','zone'].includes(x.art)),...bf,...zo];
  await passendeFlst();R=null;dirty=true;
  stufe('plan',bf.length?'fertig':'fehlt',(bf.length?plural(bf.length,'Ein Baufenster','Baufenster'):'Keine Baugrenzen erkannt')+', 1:'+de(gut.n)+', auf '+de(Math.max(5,Math.round(T.rest*20)*5))+' cm genau');zeigeModell();
}
/* Welche Flurstücke gemeint sind: das an der Adresse, wenn ein Baufenster darauf liegt, sonst die unter den Baufenstern des Plans. */
async function passendeFlst(){
  const bf=st.flaechen.filter(f=>f.art==='baufenster'),auf=(b,g)=>K.ueberlapp(b.p,g.p)/K.flaeche(b.p),l=amt?.flurstuecke||[];if(!bf.length)return;let hier=l.filter(gehoert);
  if(st.ort.land==='BY'){const P=st.ort.punkt;for(const b of [...bf].sort((a,c)=>K.amRand(P,a.p)-K.amRand(P,c.p)).slice(0,12))if(!l.some(g=>auf(b,g)>.5))await flurstueckAusKarte(K.mitte(b.p)).catch(()=>null);hier=l.filter(gehoert)}
  if(l.length){if(!hier.some(g=>bf.some(b=>auf(b,g)>.3))){const P=st.ort.punkt,unter=l.filter(g=>bf.some(b=>auf(b,g)>.12)),nah=[...bf].sort((a,b)=>Math.hypot(...[0,1].map(i=>K.mitte(a.p)[i]-P[i]))-Math.hypot(...[0,1].map(i=>K.mitte(b.p)[i]-P[i])))[0],d=Math.hypot(...[0,1].map(i=>K.mitte(nah.p)[i]-P[i]));if(d<90)hier=unter}else hier=l.filter(g=>gehoert(g)||bf.some(b=>hier.some(h=>auf(b,h)>.12)&&auf(b,g)>.12));if(hier.length)setzeFlst(hier)}
  nurEigene();
}
// Baufenster auf fremdem Grund rechnen nicht mit, bleiben aber sichtbar.
function nurEigene(){const g=st.flaechen.filter(f=>f.art==='grundstueck');if(g.length)for(const b of st.flaechen.filter(f=>f.art==='baufenster'))if(!b.hand){const an=g.reduce((a,x)=>a+K.ueberlapp(b.p,x.p),0)/K.flaeche(b.p);b.aus=an<.5}R=null}
/* Baufenster des Plans, die auf anderen Flurstücken liegen: vielleicht gehören sie dazu. Das weiß nur die Person. */
function weitere(){
  if(!amt||st.ort?.nurDiese)return [];const je=new Map();for(const b of st.flaechen.filter(f=>f.art==='baufenster'&&f.von==='erkannt'&&f.aus&&!f.hand)){const g=amt.flurstuecke.map(q=>[q,gehoert(q)?0:K.ueberlapp(b.p,q.p)/K.flaeche(b.p)]).sort((x,y)=>y[1]-x[1])[0];if(g&&g[1]>.5)(je.get(g[0].id)||je.set(g[0].id,{f:g[0],bf:[]}).get(g[0].id)).bf.push(b.name)}
  return [...je.values()].slice(0,8);
}

const FEHLER={ai_quota_exhausted:'Bei OpenAI ist das Guthaben aufgebraucht.',ai_timeout_or_network:'Das Lesen hat zu lange gedauert. Bitte mit weniger Unterlagen noch einmal.'};
async function frage(body){const {data,error}=await sb.functions.invoke('office-machbarkeit-ai',{body:{machbarkeit_id:studie.id,...body}});if(error){let c='';try{c=(await error.context?.json())?.error||''}catch{/* ohne Grund */}throw Error(FEHLER[c]||'Das Office konnte die Unterlage gerade nicht lesen'+(c?' ('+c+')':'')+'.')}return data?.result||{}}
// Aus dem Bild des Plans in Anteile der Seite, für Ausschnitte um ein Baufenster.
const inBild=p=>{const b=st.bild,w=-(b.dreh||0)*Math.PI/180,x=p[0]-b.x,y=p[1]-b.y,u=(x*Math.cos(w)-y*Math.sin(w))/b.m/b.px,v=-(x*Math.sin(w)+y*Math.cos(w))/b.m/b.px;return [u,v]};
/* Text je Seite, wo die PDF welchen hat; gescannte Seiten als Bild. Zwei Spuren zugleich: Die Planzeichnung, die beim Auflegen gefunden wurde,
   liest das Office sofort, je Baufenster mit einem Ausschnitt. Daneben ordnet es viele gescannte Seiten nach ihren Köpfen und liest nur
   Festsetzungen, Zeichenerklärung und Bauvorschriften. Was im Plan als Höhe steht, liest es zweimal: Stimmen beide überein, ist es gut;
   sonst steht die Zeile unter «Bitte ansehen». */
async function lese(liste,docs,halt){
  if(!liste.length)return;await speichern();const bf=()=>st.flaechen.filter(f=>f.art==='baufenster'),namen=()=>new Map(bf().map(b=>[b.name.toLowerCase(),b.id])),kopf=x=>({name:x.f.name,seite:x.seite}),bild=async(x,lang)=>UL.jpeg(await x.doc.bild(x.seite,lang)),schnitte=[],spaeter=[];
  // frueher: die Zeilen dieser Unterlagen aus einer Lesung davor; da: was die neue bestätigt; dazu: was sie neu bringt.
  const frueher=new Set(st.festsetzungen.filter(f=>f.von==='ki'&&f.stand==='gelesen'&&liste.some(d=>d.id===f.quelle?.datei)).map(f=>f.id)),da0=new Set(),dazu=[];
  let neu=0,uebersprungen=0,gescheitert='',sagte=['',''];const sag=(i,t)=>{sagte[i]=t;stufe('regeln','laeuft',sagte.filter(Boolean).join(' · '))};
  const nimm=(x,p,wer)=>{
    const b=st.flaechen.find(f=>f.id===wer.get(s(x.gilt).toLowerCase())),zo=x.zone&&b?st.flaechen.filter(q=>q.art==='zone'&&K.gemeinsam(q.p,b.p)>1):[],allgemein=x.gilt==='alle'||!['th','gh','wohnungen'].includes(x.art),gilt=x.zone?zo.length===1?zo[0].id:'?':b?b.id:allgemein?'alle':'?';
    const verbot=q=>K.wirkungVon(q)==='verboten',alt=st.festsetzungen.find(y=>y.art===x.art&&(y.gilt===gilt||!K.RECHNET.includes(x.art)&&frueher.has(y.id)&&!da0.has(y.id))&&(K.dieselbe({...x,quelle:null},y)||x.art==='nutzung'&&!verbot(x)&&!verbot(y)&&K.nutzungAus(x.wert)&&K.nutzungAus(x.wert)===K.nutzungAus(y.wert)
      // Was jemand berichtigt hat, kommt mit dem alten Wert nicht zurück.
      ||y.stand==='bestaetigt'&&y.quelle?.name===x.quelle&&y.quelle.seite===x.seite&&K.deckt(y.quelle.zitat,x.zitat)>=.8));
    // Zweimal dasselbe: der Textteil mit seiner Ziffer geht dem Bild des Plans vor.
    if(alt){da0.add(alt.id);if(alt.quelle.bild&&/^\d/.test(s(x.ziffer))&&!/^\d/.test(s(alt.quelle.ziffer)))Object.assign(alt,{wert:x.wert,einheit:x.einheit,wirkung:x.wirkung||alt.wirkung,kurz:x.kurz||alt.kurz,quelle:{datei:p.find(q=>q.x.f.name===x.quelle)?.x.f.id||'',name:x.quelle,seite:x.seite,ziffer:x.ziffer,zitat:x.zitat,bild:x.bild}});return}
    const z0={id:neueId('r'),art:x.art,wert:x.wert,zahl:x.zahl,einheit:x.einheit,wirkung:x.wirkung||'',kurz:x.kurz||'',gilt,giltText:gilt==='?'||!b&&x.gilt!=='alle'?x.gilt+(x.zone?', niedrigere Zone':''):'',quelle:{datei:p.find(q=>q.x.f.name===x.quelle)?.x.f.id||'',name:x.quelle,seite:x.seite,ziffer:x.ziffer,zitat:x.zitat,bild:x.bild},stand:'gelesen',von:'ki',...(x.unbelegt?{unbelegt:true}:{})};st.festsetzungen.push(z0);dazu.push(z0);neu++;
  };
  const hole=async(p,textteil=false,{fehlend=[],offen=[]}={})=>{const seiten=[];for(const q of p){const o=await q.hole();if(o.text||o.bild)seiten.push(o)}if(!seiten.length||halt())return null;return frage({action:'festsetzungen',fenster:bf().map(b=>b.name),textteil,...(fehlend.length?{fehlend}:{}),...(offen.length?{offen}:{}),seiten}).catch(e=>{gescheitert=e.message;return null})};
  // Eine Planzeichnung als Pakete: das ganze Blatt, dazu je Baufenster ein Ausschnitt, höchstens acht Bilder je Anfrage.
  const planPakete=async x=>{
    const l=[{x,hole:async()=>({...kopf(x),bild:await bild(x,1800)})}],b=st.bild,out=[],g=await x.doc.blatt(x.seite),v=g?g[1]/g[0]:1,liegt=st.einpassung&&b?.geeicht&&b.file_id===x.f.id&&b.seite===x.seite;
    // Das Modell verkleinert große Bilder. Damit Nutzungsschablone und Zeichen lesbar bleiben, kommen vier Teile dazu: um das Baugebiet, sonst das ganze Blatt.
    let t={x:0,y:0,b:1,h:1};if(liegt){const q=bf().flatMap(w=>w.p.map(inBild)),xs=q.map(a=>a[0]),ys=q.map(a=>a[1]/v),rx=48/b.m/b.px,ry=rx/v,x0=Math.max(0,Math.min(...xs)-rx),y0=Math.max(0,Math.min(...ys)-ry);t={x:x0,y:y0,b:Math.min(1,Math.max(...xs)+rx)-x0,h:Math.min(1,Math.max(...ys)+ry)-y0}}
    if(g||liegt)for(const [i,j] of [[0,0],[1,0],[0,1],[1,1]]){const r={x:t.x+i*t.b*.47,y:t.y+j*t.h*.47,b:t.b*.53,h:t.h*.53};l.push({x,hole:async()=>({...kopf(x),bild:UL.jpeg(await x.doc.ausschnitt(x.seite,r,1400),1800000)})})}
    out.push(l.splice(0));
    if(liegt){for(const w of bf().slice(0,21)){const q=w.p.map(inBild),xs=q.map(a=>a[0]),ys=q.map(a=>a[1]/v),rx=2.6/b.m/b.px,ry=rx/v,r={x:Math.max(0,Math.min(...xs)-rx),y:Math.max(0,Math.min(...ys)-ry)};r.b=Math.min(1,Math.max(...xs)+rx)-r.x;r.h=Math.min(1,Math.max(...ys)+ry)-r.y;if(r.b>.005&&r.h>.005){const y={x,name:w.name,id:w.id,hole:async()=>({...kopf(x),fenster:w.name,bild:UL.jpeg(await x.doc.ausschnitt(x.seite,r,1000),1400000)})};l.push(y);schnitte.push({...y,r})}}}
    while(l.length)out.push(l.splice(0,8));return out;
  };
  const liesPlan=async x=>{const wer=namen(),pakete=await planPakete(x);if(halt())return;const l=await Promise.all(pakete.map(async p=>[p,await hole(p)]));if(halt())return;for(const [p,r] of l)for(const q of r?.festsetzungen||[])nimm(q,p,wer);for(const [,r] of l)if(r)nummeriere(r.fenster);geaendert({neu:false})};
  const da=st.bild&&docs.has(st.bild.file_id)?{f:liste.find(f=>f.id===st.bild.file_id),doc:docs.get(st.bild.file_id),seite:st.bild.seite}:null;
  const plan1=async()=>{if(!da?.f)return;sag(0,'Planzeichnung wird gelesen');await liesPlan(da);sag(0,'Planzeichnung gelesen');
    // Mit den Höhen aus der Planzeichnung steht schon ein erstes Haus da; der Textteil verfeinert es, sobald er gelesen ist.
    if(!halt()&&lauf?.z.get('entwurf')?.s==='wartet'&&K.bereit(rechne().feld)&&rechne().feld.baufenster.every(b=>b.gh!==null))await suche({leise:true,vorlaeufig:true})};
  const rest=async()=>{
    // Eine Schlange für alles, was zu lesen ist. Das Ansehen der Seiten füllt sie, acht Leser holen daraus, beides zugleich.
    const schlange=[],wecke=[],weitere=[],gesehen=new Set(st.gesehen||[]),verweise=[];let ende=false,laeuft=0,alle=0,fertig=0,schau='';
    const auf=()=>wecke.splice(0).forEach(f=>f()),zeig=()=>sag(1,[schau,alle?'Textteil, '+fertig+' von '+alle:''].filter(Boolean).join(' · ')),gib=(teile,nach=null)=>{alle++;schlange.push({teile,nach});auf();zeig()};
    const naechstes=async()=>{for(;;){if(halt())return null;if(schlange.length)return schlange.shift();if(ende&&!laeuft)return null;await new Promise(r=>wecke.push(r))}};
    const leser=async()=>{for(let p;(p=await naechstes());){
      const nach=p.nach;laeuft++;const r=await hole(p.teile,true,nach||{}),l=r?.festsetzungen||[];
      for(const x of l)if(!nach||K.fehlendeZiffern(nach.fehlend,[x]).length<nach.fehlend.length||nach.offen.some(q=>K.deckt(q,x.zitat)>=.7))spaeter.push([x,p.teile]);
      /* Vollständig ist eine Seite erst, wenn jede ihrer Nummern und jeder Satz, der etwas verlangt, eine Zeile hat. Was fehlt, liest das Office ein zweites
         Mal, nur das. Sätze zählen, wo die Seite Vorschriften enthält, nicht in der Begründung. */
      if(r&&!nach){verweise.push(...(r.verweise||[]));const f=[],o=[],t=p.teile.filter(q=>{const hier=x=>x.quelle===q.x.f.name&&x.seite===q.x.seite,da=l.filter(hier),w=K.fehlendeZiffern((r.ziffern||[]).filter(hier).map(x=>x.ziffer),da),a=q.x.text&&da.length>1?K.ohneZeile(q.x.text,da):[];f.push(...w);o.push(...a);return w.length||a.length});if(t.length)gib(t,{fehlend:[...new Set(f)].slice(0,40),offen:[...new Set(o)].slice(0,12)})}
      laeuft--;fertig++;auf();zeig();
    }};
    const lesen=Promise.all([0,1,2,3,4,5,6,7].map(leser)),scan=(f,doc,k,art)=>{const x={f,doc,seite:k,art};if(art==='planzeichnung'){if(da?.f!==f)weitere.push(x)}else gib([{x,hole:async()=>({...kopf(x),bild:await bild(x,art==='legende'?1600:1900)})}])};
    try{for(const f of liste){
      const doc=docs.get(f.id),scans=[],n=Math.min(150,doc.seiten);let pk=[],zeichen=0;const pack=()=>{if(pk.length)gib(pk);pk=[];zeichen=0};
      for(let k=1;k<=n;k++){if(halt())return;if(da?.f===f&&da.seite===k)continue;const t=await doc.text(k).catch(()=>'');if(t.length<220){scans.push(k);continue}
        // Kleine Pakete: Mehrere kurze Antworten zugleich sind schneller da als eine lange.
        if(/(ö|oe)rtliche bauvorschrift|gestaltungssatzung/i.test(t.slice(0,600)))gesehen.add('oebv');if(pk.length&&(zeichen+t.length>7000||pk.length>=3))pack();const x={f,seite:k,text:t.slice(0,9000)};pk.push({x,hole:async()=>({...kopf(x),text:x.text})});zeichen+=x.text.length}
      pack();if(scans.length<=8){for(const k of scans)scan(f,doc,k,doc.pdf?'festsetzungen':'planzeichnung');continue}
      const ordne=async t=>{const r=await frage({action:'seiten',boegen:t}).catch(e=>{gescheitert=e.message;return null});for(const x of r?.seiten||[]){if(x.art==='bauvorschriften')gesehen.add('oebv');if(['planzeichnung','legende','festsetzungen','bauvorschriften'].includes(x.art))scan(f,doc,x.nr,x.art);else uebersprungen++}},laeufe=[];let korb=[];
      await UL.boegen(doc,scans,{halt,fortschritt:(a,b)=>{schau=a<b?a+' von '+b+' Seiten angesehen':'';zeig()},fertig:b=>{korb.push(b);if(korb.length>=3)laeufe.push(ordne(korb.splice(0)))}});if(korb.length)laeufe.push(ordne(korb.splice(0)));await Promise.all(laeufe);
    }}finally{ende=true;auf()}
    await lesen;for(const x of weitere){if(halt())return;await liesPlan(x)}
    st.gesehen=[...gesehen];st.verweise=[...(st.verweise||[]),...verweise].slice(-40);
  };
  await Promise.all([plan1(),rest()]);if(halt())return;
  // Gelesen ist eine Unterlage erst jetzt: Wer vorher geht oder anhält, soll nicht «keine Festsetzungen» lesen, sondern «noch nicht gelesen».
  for(const u of st.unterlagen||[])if(liste.some(f=>f.id===u.id)){if(gescheitert)u.offen='teil';else{delete u.offen;u.lesung=K.LESUNG}}
  // Erst jetzt steht fest, wie die Baufenster im Plan heißen; «Baufenster Nr. 2» im Text meint diese Nummer.
  const wer=namen();for(const [x,p] of spaeter)nimm(x,p,wer);
  ordneZu();
  /* Noch einmal gelesen: Was die neue Lesung wiederholt, bleibt die alte Zeile, mit allem, was jemand daran geändert hat. Was sie in anderen Worten sagt,
     ersetzt sie; was sie nicht nennt, bleibt stehen. */
  if(frueher.size){
    const alt=f=>frueher.has(f.id)&&!da0.has(f.id);for(const n of dazu){const f=st.festsetzungen.find(y=>alt(y)&&y.gilt===n.gilt&&K.dieselbe(n,y));if(f){da0.add(f.id);st.festsetzungen=st.festsetzungen.filter(q=>q!==n);neu--}}
    if(!gescheitert)st.festsetzungen=st.festsetzungen.filter(f=>!alt(f)||!dazu.some(n=>n.art===f.art&&n.quelle.datei===f.quelle.datei&&n.quelle.seite===f.quelle.seite&&K.deckt(n.quelle.zitat,f.quelle.zitat)>=.8));
  }
  sagte=['',''];if(schnitte.length)await zweiteLesung(schnitte,halt);R=null;const bezug=st.festsetzungen.find(f=>['th','gh'].includes(f.art)&&z(f.zahl)<100);if(bezug&&st.grundlage.bezug===null&&st.ort){const str=st.flaechen.filter(f=>f.art==='strasse').flatMap(f=>f.p),b=bf().find(q=>!q.aus)||bf()[0],c=b&&K.mitte(b.p),q=c&&str.sort((a,b)=>Math.hypot(a[0]-c[0],a[1]-c[1])-Math.hypot(b[0]-c[0],b[1]-c[1]))[0];if(q)st.grundlage.bezug=Math.round(K.gelaendeAn(rechne().feld.gelaende,...q)*100)/100}
  const zw=K.zweifel(st).size,fu=K.fehlendeUnterlagen(st),gelesen=neu+[...frueher].filter(id=>da0.has(id)).length;stufe('regeln',gelesen?'fertig':'fehlt',(gelesen?plural(gelesen,'Eine Festsetzung','Festsetzungen')+(zw?', '+plural(zw,'eine bitte ansehen','bitte ansehen'):', alle eindeutig'):gescheitert||'Keine Festsetzungen gefunden')+(uebersprungen?'; '+uebersprungen+' Seiten Begründung und Gutachten übersprungen':'')+(fu.length?'; es fehlen noch: '+fu.map(v=>v.name).join(', '):''));if(gescheitert&&gelesen)melde('Ein Teil ließ sich nicht lesen: '+gescheitert,{schlecht:true,bleibt:true});geaendert();
}
// Steht im Text «Baufenster 2» und im Plan heißt eines so, gehören sie zusammen; steht «in jedem Baufenster», gilt es für alle.
function ordneZu(){
  const bf=st.flaechen.filter(f=>f.art==='baufenster');for(const f of [...st.festsetzungen]){if(f.gilt!=='?')continue;const t=s(f.giltText),n=(/(?:bf|baufenster|baufeld|nr\.?)\s*(?:nr\.?\s*)?(\d{1,2}|[a-z])\b/i.exec(t)||[])[1],b=n&&bf.find(q=>q.name.toLowerCase()==='bf '+n.toLowerCase()),zone=/zone|teil/i.test(t),zonen=q=>st.flaechen.filter(x=>x.art==='zone'&&K.gemeinsam(x.p,q.p)>1);
    if(b&&!zone)f.gilt=b.id;else if(b&&zone&&zonen(b).length===1)f.gilt=zonen(b)[0].id;else if(zone&&/jede[mns]?|alle/i.test(t)){const l=bf.flatMap(zonen);if(l.length){f.gilt=l[0].id;f.giltText='';st.festsetzungen.push(...l.slice(1).map(x=>({...f,id:neueId('r'),gilt:x.id})))}}else if(bf.length===1&&!zone)f.gilt=bf[0].id;if(f.gilt!=='?')f.giltText=''}
}
async function zweiteLesung(l,halt){
  stufe('regeln','laeuft','Höhen werden ein zweites Mal gelesen');for(let a=0;a<l.length;a+=8){if(halt())return;const teil=l.slice(a,a+8),seiten=[];for(const q of teil)seiten.push({name:q.x.f.name,seite:q.x.seite,fenster:st.flaechen.find(f=>f.id===q.id)?.name||q.name,bild:UL.jpeg(await q.x.doc.ausschnitt(q.x.seite,q.r,1300),1400000)});const r=await frage({action:'zweitlesung',seiten}).catch(()=>null);if(!r)return;
    for(const x of r.fenster||[]){const b=st.flaechen.find(f=>f.art==='baufenster'&&f.name.toLowerCase()===s(x.name).toLowerCase());if(!b)continue;for(const art of ['th','gh','wohnungen']){const w=x[art];if(!(w>0))continue;const f=st.festsetzungen.find(q=>q.art===art&&q.gilt===b.id&&q.von==='ki');if(!f){if(art!=='wohnungen')st.festsetzungen.push({id:neueId('r'),art,wert:num(w),zahl:w,gilt:b.id,quelle:{datei:teil[0].x.f.id,name:teil[0].x.f.name,seite:teil[0].x.seite,ziffer:'Planzeichnung',bild:true},stand:'gelesen',von:'ki',andere:'in der ersten Lesung nicht gefunden'});continue}if(Math.abs((z(f.zahl)??0)-w)>.011)f.andere=num(w);else f.zweimal=true}}}
}
// Die Baufenster heißen, wie sie im Plan nummeriert sind; das Haus darauf zieht mit, solange es seinen vorgegebenen Namen hat.
function nummeriere(l){
  const w=(l||[]).map(x=>({f:st.flaechen.find(q=>q.art==='baufenster'&&q.name.toLowerCase()===s(x.name).toLowerCase()),n:s(x.nummer).trim()})).filter(x=>x.f&&/^[A-Z\d]{1,3}$/i.test(x.n));if(!w.length||new Set(w.map(x=>x.n)).size!==w.length||st.flaechen.some(q=>q.art==='baufenster'&&!w.some(x=>x.f===q)&&w.some(x=>'bf '+x.n.toLowerCase()===q.name.toLowerCase())))return;
  for(const {f,n} of w){const alt=f.name.replace(/^BF /,'');if(f.haus==='Haus '+alt)f.haus='Haus '+n;f.name='BF '+n}
}
async function stelle(r){
  const f=dateien.find(x=>x.id===r.quelle?.datei);if(!f)return melde('Die Unterlage liegt nicht mehr auf dem Desktop des Projekts.',{schlecht:true});const w=window.open('','_blank');
  const {data,error}=await sb.storage.from(BUCKET).createSignedUrl(f.storage_path,600);if(error||!data?.signedUrl){w?.close();return melde('Die Unterlage lässt sich nicht öffnen.',{schlecht:true})}const u=data.signedUrl+(istPdf(f)?'#page='+(r.quelle.seite||1):'');if(w)w.location=u;else location.assign(u);
}
async function ladeBild(){
  const b=st.bild;if(!b){schliesseBlatt();plan=null;zeichnen?.setzeBild(null);return}const f=dateien.find(x=>x.id===b.file_id);if(!f)return;
  try{if(blatt?.id!==f.id){schliesseBlatt();blatt={id:f.id,doc:await UL.oeffne(await herunter(f),istPdf(f))}}const c=await blatt.doc.bild(b.seite,3400);const j=st.bild;if(j?.file_id!==b.file_id||j.seite!==b.seite)return;if(j.px&&j.px!==c.width)j.m*=j.px/c.width;j.px=c.width;j.py=c.height;plan=c;zeichnen?.setzeBild({href:UL.jpeg(c,9e6)||c.toDataURL('image/jpeg',.8),breite:c.width,hoehe:c.height});if(ueber==='plan')zeigeModell()}catch(e){console.warn('Plan',e.message)}
}

// ---------- Umgebung ----------
/* Was die Karten sagen, hängt nur am Grundstück; Wasser und Nachbarschaft auch am Haus. Mit neu:false fragt das Office die Dienste nicht noch
   einmal, solange es dasselbe Grundstück ist und alle geantwortet haben. */
async function umgebung({neu=true}={}){
  const g=st.flaechen.filter(f=>f.art==='grundstueck');if(!g.length||!amt){stufe('umgebung','fehlt','Ohne Flurstück nicht zu fragen');return}const fuer=g.map(f=>f.id).sort().join(' '),da=st.umgebung?.punkte||[],nurHier=!neu&&st.umgebung?.fuer===fuer&&!da.some(x=>x.stand==='fehlt'&&!x.nie);
  const groesst=[...g].sort((a,b)=>K.flaeche(b.p)-K.flaeche(a.p))[0],p=groesst.p.map(welt),r=st.ort.gelaende,F=rechne().feld,boden=(x,y)=>K.gelaendeAn(F.gelaende,x-st.versatz[0],y-st.versatz[1]),ras=r?{x0:r.x0+st.versatz[0],y0:r.y0+st.versatz[1],s:r.s,nx:r.nx,ny:r.ny,z:r.z.map(v=>r.h0+v/100)}:null,v=aktive();
  const fremd=amt.gebaeude.filter(h=>h.p.length>2&&!g.some(q=>K.innen(K.mitte(h.p),q.p))).map(h=>({...h,p:h.p.map(welt)}));let n=0;
  const l=await U.pruefe({land:st.ort.land,umriss:p,mitte:K.mitte(p),gelaende:ras,boden,gebaeude:fremd,haeuser:v?.haeuser||[],versatz:st.versatz,amt:amtFrage,nurHier},()=>{n++;stufe('umgebung','laeuft',n+' Punkte geprüft')});
  const punkte=U.REIHE.map(k=>l.find(x=>x.key===k)||nurHier&&da.find(x=>x.key===k)).filter(Boolean).map(({zahlen,...x})=>x);st.umgebung={am:nurHier?st.umgebung.am:new Date().toISOString(),fuer,punkte};dirty=true;const a=punkte.filter(x=>x.stand==='achtung').length,nie=punkte.filter(x=>x.nie).map(x=>x.titel);stufe('umgebung','fertig',(a?plural(a,'ein Punkt zu beachten','Punkte zu beachten'):'nichts Auffälliges')+(nie.length?'; hier nicht abzufragen: '+nie.join(', '):''));zeige();
}

// ---------- Varianten ----------
const kriterien=()=>K.KRITERIEN.filter(k=>(st.ergebnis?.kriterien||[]).includes(k.key)),aktive=()=>!aktiv?null:aktiv.art==='vorschlag'?st.ergebnis?.vorschlaege?.[aktiv.i]||null:st.varianten.find(v=>v.id===aktiv.id)||null,haeuser=()=>aktive()?.haeuser||[];
// Der Vorschlag mit dem besten Verhältnis: der letzte Schritt, der mehr gewinnt, als er an Fläche kostet; im Zweifel die größte Fläche.
const empfohlen=()=>{const l=st.ergebnis?.vorschlaege||[];if(l.length<2)return 0;const kr=kriterien();if(!kr.some(k=>k.key!=='bgf'))return 0;const f=K.werten(l,kr,st.wichtig),w=l.map(x=>f(x.k));return Math.max(0,w.indexOf(Math.max(...w)))};
// Gilt das Ergebnis noch? '' oder warum nicht: anders gerechnet als jetzt, oder seitdem etwas geändert
const veraltet=e=>e.rechnung!==K.RECHNUNG?'mit einer früheren Fassung gerechnet':e.spur!==K.spur(st)?'seitdem hat sich etwas geändert':'';
async function suche({leise=false,vorlaeufig=false}={}){
  // Eine neue Suche löst eine laufende ab: Sie kennt den neueren Stand.
  while(sucheLaeuft){if(vorlaeufig)return;sucheLaeuft.halt=true;await sucheLaeuft.ende}const {feld:F,regeln:G}=rechne();if(!K.bereit(F)){stufe('entwurf','fehlt',K.fehlt(st,rechne())[0]||'Es fehlt noch etwas');return}let fertig;const spur=K.spur(st),l=sucheLaeuft={halt:false,anteil:0,ende:new Promise(r=>{fertig=r})},v=K.vorgabenAus(st,F,G);if(F.baufenster.length>1&&leise&&v.schritt<1.5)v.schritt=1.5;zeige();
  try{
    const g=K.sucheSchritte(F,{...G,wohnung:Number(st.vorgaben.wohnung)||95},v,{wichtig:st.wichtig});let x,seit=performance.now();
    do{x=g.next();if(performance.now()-seit>30){if(x.value?.anteil){l.anteil=x.value.anteil;stufe('entwurf','laeuft',Math.round(l.anteil*100)+' %');const p=$('[data-such]');if(p)p.value=l.anteil}await warte();seit=performance.now();if(l.halt||lauf?.halt)return}}while(!x.done);
    const e=x.value,kurz=k=>Object.fromEntries(['bgf','balkon','blick','verbauung','sonnig','frei','av'].map(q=>[q,k[q]===null||k[q]===undefined?null:Math.round(k[q]*1000)/1000])),n=e.alle.length,punkte=(n>700?e.alle.filter((_,i)=>i%Math.ceil(n/700)===0):e.alle).map(q=>kurz(q.k));for(const q of e.linie.slice(0,120))punkte.push(kurz(q.k));
    st.ergebnis={am:new Date().toISOString(),geprueft:e.geprueft,zulaessig:e.zulaessig,kriterien:e.kriterien||[],groesste:Math.max(0,...e.alle.map(q=>q.k.bgf)),punkte,gauben:e.gauben||[],vorschlaege:e.vorschlaege.map(q=>({haeuser:q.haeuser.map(h=>K.laengs({...h,traufe:Math.floor(h.traufe*100)/100})),k:kurz(q.k),anteil:q.anteil})),rechnung:K.RECHNUNG,spur};
    // Wer schon an einer eigenen Variante arbeitet, bleibt dort.
    if(!(leise&&aktiv?.art==='variante'&&st.varianten.some(q=>q.id===aktiv.id))){aktiv=e.vorschlaege.length?{art:'vorschlag',i:empfohlen()}:st.varianten.length?{art:'variante',id:st.varianten[0].id}:null;auswahl=''}stufe('entwurf',vorlaeufig?'wartet':e.vorschlaege.length?'fertig':'fehlt',vorlaeufig?(e.vorschlaege.length?'Erstes Ergebnis nach der Planzeichnung':''):e.vorschlaege.length?de(e.geprueft)+' geprüft, '+de(e.zulaessig)+' zulässig':K.warumNicht(F,G,v)||'Keine Variante hält alle Regeln ein');
  }catch(e){console.error('Suche',e);stufe('entwurf','fehlt',e.message);melde('Die Suche ist abgebrochen: '+e.message,{schlecht:true})}finally{sucheLaeuft=null;fertig();geaendert();zeigeModell()}
}
function behalte(i){const x=st.ergebnis?.vorschlaege?.[i];if(!x)return null;merke();const v={id:neueId('v'),name:'Variante '+(st.varianten.length+1),nr:i+1,haeuser:JSON.parse(JSON.stringify(x.haeuser))};st.varianten.push(v);aktiv={art:'variante',id:v.id};return v}
// Wer an einem Vorschlag etwas ändert, arbeitet an einer eigenen Variante weiter; der Vorschlag bleibt, wie er war.
function zurVariante(vor=true){if(!aktiv)return null;if(aktiv.art==='vorschlag')return behalte(aktiv.i);if(vor)merke();return aktive()}
// Ein Vorschlag für Querhäuser an diesem Haus, zusammen mit den anderen der Variante geprüft
const querNeu=(v,h,seiten=null)=>{const {feld:F}=rechne();return K.querVorschlag(h,regelnVoll(),F,F.baufenster.find(b=>b.id===h.bf),{seiten,andere:v.haeuser.filter(x=>x!==h)})};
const nachGelaende=h=>{h.gelaende=K.gelaendeAn(rechne().feld.gelaende,h.x,h.y)};
function hausWert(i,k,w){
  const v=zurVariante(),h=v?.haeuser[i];if(!h)return;const n=z(w),dran=/^(gauben|balkone|quer)-(\d)-(\w+)$/.exec(k);
  if(dran){
    // Eine Reihe Querhäuser, Gauben oder Balkone auf einer Seite: Zahl, Maße oder Form; die übrigen Seiten bleiben.
    if(dran[1]==='quer'){
      const seite=Number(dran[2]),liste=h.quer||[],da=K.jeSeite(liste,seite)||{...querNeu(v,h,[seite])[0]||{b:4,t:1.5,s:0},n:0},neu={...da,[dran[3]]:Math.max(0,n??0)};if(dran[3]!=='n')neu.n=da.n||1;
      const zuerst=dran[3]==='b'?'b':'s',l=neu.n===da.n&&neu.n===1?[K.quer.passend(h,{...da,...neu},zuerst)].filter(Boolean):K.quer.reihe(h,seite,neu,zuerst);if(neu.n>=1&&!l.length)melde('So passt das Querhaus nicht an dieses Haus: Es wäre höher als der First oder stünde über die Ecke.',{bleibt:true});else Object.assign(h,K.raeumeQuer({...h,quer:[...liste.filter(x=>x.seite!==seite),...l]}));geaendert();return zeigeModell();
    }
    const [,was,s0,f]=dran,seite=Number(s0),G=regelnVoll(),liste=h[was]||[],da=K.jeSeite(liste,seite)||(was==='gauben'?{...(K.gaubenVorschlag(h,G,{seiten:[seite]})[0]||{art:'flach',b:2.4,s:1.4}),n:0}:{b:3.6,t:1.5,n:0}),neu={...da,[f]:f==='art'?w:Math.max(0,n??0)};
    if(was==='gauben'&&f==='art'){const p=K.gaubenVorschlag(h,G,{seiten:[seite],art:w})[0];if(p)neu.s=p.s;neu.n=da.n||1}
    h[was]=[...liste.filter(x=>x.seite!==seite),...(was==='gauben'?K.gaubenReihe:K.balkonReihe)(h,seite,neu,G)];geaendert();return zeigeModell();
  }
  if(['l','b'].includes(k)&&n>=3&&n<=200){if(h.um){const f=n/h[k],a=k==='l'?0:1;h.um=h.um.map(p=>p.map((v,j)=>j===a?Math.round(v*f*1000)/1000:v))}h[k]=n}else if(k==='neigung'&&n>=0&&n<=80){const o=K.first(h);h.dach.neigung=n;h.traufe=o-K.steigung(h)}else if(k==='form'&&K.DACH[w]){h.dach.form=w;if(w!=='flach'&&!(h.dach.neigung>0))h.dach.neigung=30}else if(k==='first')h.dach.first=w==='b'?'b':'l';else if(['traufe','eg','dreh'].includes(k)&&n!==null)h[k]=n;else if(k==='hoehe'&&n>=2.2&&n<=8)h.hoehe=n;else if(k==='geschoss')h.traufe=Math.max(h.eg+2.4,h.traufe+n*h.hoehe);else if(k==='gg')h.gg=!!n;else if(k==='wohnungen')h.wohnungen=n>0?Math.round(n):undefined;
  nachGelaende(h);K.nachziehen(h,regelnVoll());geaendert();zeigeModell();
}
// Steht das Haus neu, stehen auch seine Balkone neu, wenn die alten dort nicht mehr passen.
function richteBalkone(h,bf){const {feld:F}=rechne(),G=regelnVoll();K.nachziehen(h,G);if(!h.balkone?.length)return;const passt=q=>K.pruefe([q],F,G).every(x=>x.gut||x.offen||!['balkon','grenze','grz'].includes(x.art));if(!passt(h)){const neu={...h,balkone:K.balkonVorschlag({...h,balkone:[]},G,F,bf)};h.balkone=passt(neu)?neu.balkone:[]}}
/* Bestmöglich setzen: dasselbe Haus an die Stelle im Baufenster schieben, an der es am höchsten werden darf, und so hoch machen. */
function setzeBest(i){
  const v=zurVariante(),h=v?.haeuser[i],{feld:F,regeln:G}=rechne(),bf=F.baufenster.find(b=>b.id===h?.bf)||F.baufenster[0];if(!h||!bf)return;const r=K.alsRechteck(bf.p);let best=null;h.bf=bf.id;
  for(const dreh of [h.dreh,r.dreh,r.dreh+90>90?r.dreh-90:r.dreh+90]){for(let a=-10;a<=10;a++)for(let b=-10;b<=10;b++){const q={...h,dreh,x:r.x+a*r.l/22*Math.cos(r.dreh*Math.PI/180)-b*r.b/22*Math.sin(r.dreh*Math.PI/180),y:r.y+a*r.l/22*Math.sin(r.dreh*Math.PI/180)+b*r.b/22*Math.cos(r.dreh*Math.PI/180)};if(![K.ecken(q),...(q.quer||[]).map(k=>K.quer.grund(q,k)).filter(Boolean)].every(p=>K.liegtIn(p,bf.p,.02)))continue;q.gelaende=K.gelaendeAn(F.gelaende,q.x,q.y);const t=K.hoechsteTraufe(q,bf,F,G);if(t===null)continue;q.traufe=Math.floor(t*100)/100;const w=K.bgf(q,G)*1000-Math.hypot(q.x-h.x,q.y-h.y);if(!best||w>best.w)best={w,q}}}
  if(!best)return melde('In dieser Größe passt das Haus nirgends in '+bf.name+'. Bitte kleiner machen oder das Dach ändern.',{schlecht:true,bleibt:true});Object.assign(h,best.q);richteBalkone(h,bf);geaendert();zeigeModell();melde('Gesetzt: '+BL.ca(K.bgf(h,G))+' m² BGF.');
}

// ---------- Zahlen, die immer mitrechnen ----------
async function holeEigene(){
  try{await new Promise((ok,nein)=>{if(window.TBA_KOSTEN_RECHNEN)return ok();const x=document.createElement('script');x.src='./kosten-rechnen.js?v=office10';x.onload=ok;x.onerror=()=>nein(Error('Kostenrechnung'));document.head.append(x)});
    const r=muss(await sb.from('office_kosten_instances').select('project_number,project_name,is_archived,state').order('is_archived').limit(60))||[];eigene=C.eigene(r.map(x=>({nummer:x.project_number,name:x.project_name,archiviert:x.is_archived,state:x.state})),window.TBA_KOSTEN_RECHNEN);if(studie&&$('.mb-rechts'))zeige()}catch(e){console.warn('Kennwerte',e.message);eigene=[]}
}
const annahmen=()=>({standard:'buero',kennwert:null,boden:null,stellplaetze:0,tg:35000,unvorhergesehen:0,zone:4,satz:0,lph:[1,2,3,4,5,6,7,8,9],start:'',anteil:{},...(st.annahmen||{})});
const kostenFuer=bgf=>{const a=annahmen(),gf=rechne().feld.grundstuecke.reduce((x,g)=>x+K.flaeche(g),0);return C.rahmen(eigene||[],{bgf,grund:gf,standard:a.standard,kennwert:a.kennwert,boden:a.boden,stellplaetze:a.stellplaetze,tg:a.tg,unvorhergesehen:a.unvorhergesehen,anteil:a.anteil})},mioKurz=n=>n>=1e6?'ca. '+de(n/1e6,n<1e7?1:0)+' Mio. €':'ca. '+de(C.sagen(n))+' €';
function zahlen(v=aktive()){
  if(!v)return null;const {feld:F}=rechne(),G=regelnVoll(),k=K.kennzahlen(v.haeuser,F,G),p=K.pruefe(v.haeuser,F,G),a=annahmen(),gf=F.grundstuecke.reduce((x,g)=>x+K.flaeche(g),0),kosten=kostenFuer(k.bgf),start=/^\d{4}-\d\d-\d\d/.test(a.start)?a.start:/^\d{4}-/.test(s(angaben.termine?.wert?.start))?s(angaben.termine.wert.start).slice(0,10):heute();
  return {k,p,schlecht:p.filter(x=>!x.gut&&!x.offen),kosten,zeit:BL.zeit(muster,start,{bgf:k.bgf,befreiung:p.some(x=>!x.gut&&x.befreiung)}),flaechen:C.flaechen(v.haeuser,G),gf,a,we:k.haeuser.reduce((x,h)=>x+h.wohnungen,0),stell:K.stellplaetze(v.haeuser,G,K.stellplatzRegeln(st),F.baufenster)};
}

// ---------- Rahmen ----------
function rahmen(){
  modell?.schliesse();modell=null;
  root.innerHTML='<div class="pb-wrap mb-wrap">'+zurueckLink()+'<header class="mb-kopf"><div><p class="kicker">Machbarkeit</p><h1 class="mb-titel"><input data-titel aria-label="Titel der Studie" maxlength="120" value="'+esc(studie.titel)+'"></h1><p class="mb-wo" data-wo></p></div><div class="pb-actions"><span class="meta" data-stand></span>'+(studien.length>1?'<select class="pb-input" data-studie aria-label="Studie">'+studien.map(x=>'<option value="'+x.id+'"'+(x.id===studie.id?' selected':'')+'>'+esc(x.titel)+'</option>').join('')+'</select>':'')+knopf('Skizzieren','data-skizzieren title="Häuser von Hand auf den Lageplan zeichnen"')+knopf('Neue Studie','data-studie-neu')+knopf('DXF','data-dxf title="Lageplan als DXF"')+knopf('<span class="kurz">IFC</span><span class="lang">IFC für Archicad</span>','data-ifc title="Modell als IFC für Archicad"')+knopf('Bericht','data-bericht','btn btn-primary')+'</div></header><p class="mb-melde" data-melde role="status"></p>'+
    '<div class="mb-spalten"><div class="mb-links"><section class="mb-karte mb-buehne2"><div class="mb-leiste"><div class="mb-umschalter" role="group" aria-label="Darstellung"><button type="button" data-sicht="modell">Modell</button><button type="button" data-sicht="plan">Plan</button><button type="button" data-sicht="schnitt">Schnitt</button></div><div class="mb-werkzeuge" data-modellknoepfe></div></div><div class="mb-modell" data-modell></div><div class="mb-planfeld" data-plan hidden></div><div class="mb-schnitt" data-schnitt hidden></div><div class="mb-sonne" data-sonne-leiste hidden></div></section><div class="mb-vleiste" hidden></div></div><div class="mb-rechts"><section class="mb-karte mb-laeuft" data-lauf hidden></section><section class="mb-karte mb-ergebnis" data-ergebnis></section><nav class="mb-reiter" aria-label="Bereiche"></nav><div class="mb-tafel" data-tafel></div></div></div></div>';
  zeichnen=window.TBA_MB_ZEICHNEN.einrichten($('[data-plan]'),{
    stand:()=>st,feld:()=>rechne().feld,regeln:()=>rechne().regeln,haeuser,abstand:()=>true,kataster:katasterZeilen,karte:planKarte,auswahl:()=>auswahl,zeichnen:()=>true,kannZurueck:()=>verlauf.length>0,zurueck,
    beginne:w=>{const a=st.flaechen.find(f=>f.id===auswahl)?.art;zeichnen.werkzeug(w,{art:w==='hoehe'?'hoehe':wunsch||(a&&a!=='hoehe'?a:st.flaechen.some(f=>f.art==='grundstueck')?'baufenster':'grundstueck')})},
    neu:(f,o)=>neueFlaeche(f,o),ecke:(id,i,p,vor)=>{const f=st.flaechen.find(x=>x.id===id);if(!f)return;if(vor)merke();f.p[i]=[p[0],p[1]];f.von='gezeichnet';R=null},teilen,losgelassen:()=>{geaendert();zeigeModell()},loesche:id=>loesche(id),
    massstab:(k,a)=>{merke();if(st.bild){st.bild.m*=k;st.bild.x=a[0]+(st.bild.x-a[0])*k;st.bild.y=a[1]+(st.bild.y-a[1])*k;st.bild.geeicht=true}geaendert({neu:false});zeichnen.einpassen();zeige();melde('Maßstab gesetzt.')},
    norden:w=>{merke();st.grundlage.nord=w;geaendert();melde('Norden gesetzt.')},blick:a=>{st.grundlage.blick=a;if(!st.wichtig.blick)st.wichtig.blick=2;geaendert();melde('Blick nach '+K.richtungsName(a)+' gesetzt.')},
    waehle:x=>{wunsch='';auswahl=x?.flaeche||x?.haus||'';zeige()},hausZiehen:()=>!!aktiv,hausNach:(id,d,vor)=>{const h=zurVariante(vor)?.haeuser.find(q=>q.id===id);if(!h)return;h.x+=d[0];h.y+=d[1];nachGelaende(h);R=null;zeichnen.zeigePlan();zeigeErgebnis()}
  });
  zeige();zeigeModell();
}
let modellLaeuft=null;
async function zeigeModell(){
  if(!st.ort||sicht!=='modell'||!modellGeht)return;const el=$('[data-modell]');if(!el)return;
  if(!modell){if(modellLaeuft)return modellLaeuft.then(()=>zeigeModell());modellLaeuft=window.TBA_MB_3D.einrichten(el,{darf:()=>!!aktiv,haus:id=>{auswahl=auswahl===id?'':id;reiter='entwurf';zeige();zeigeVorhaben()},flaeche:p=>void tippeBoden(p),
      ziehen:(id,d,vor)=>{const h=zurVariante(vor)?.haeuser.find(q=>q.id===id);if(!h)return;h.x+=d[0];h.y+=d[1];nachGelaende(h);auswahl=id;R=null;zeigeVorhaben();zeigeErgebnis()},
      strecken:(id,seite,d,vor)=>{const h=zurVariante(vor)?.haeuser.find(q=>q.id===id);if(h){streckeHaus(h,seite,d);auswahl=id;R=null;zeigeVorhaben();zeigeErgebnis()}},hoehe:(id,d,vor)=>{const h=zurVariante(vor)?.haeuser.find(q=>q.id===id);if(h){h.traufe=Math.max(h.eg+2.2,Math.round((h.traufe+d)*100)/100);K.nachziehen(h,regelnVoll());R=null;zeigeVorhaben();zeigeErgebnis()}},
      schieben:(id,teil,i,d,vor,heraus)=>{const h=zurVariante(vor)?.haeuser.find(q=>q.id===id);if(h){K.schiebe(h,teil,i,d,regelnVoll(),heraus);auswahl=id;R=null;zeigeVorhaben();zeigeErgebnis()}},
      losgelassen:()=>geaendert(),verloren:()=>{modell?.schliesse();modell=null;setTimeout(()=>void zeigeModell(),400)}}).then(m=>{if(el.isConnected)modell=m;else m.schliesse()}).catch(e=>{console.warn('Modell',e.message);modellGeht=false;sicht='plan';zeige()}).finally(()=>{modellLaeuft=null});await modellLaeuft;if(!modell)return}
  if(!amt){modell.vorhaben(vorhabenDaten());return}
  const P=st.ort.punkt,F=rechne().feld,ueberbild=ueber==='plan'&&plan&&st.bild?{bild:plan,m:st.bild.m,x:st.bild.x,y:st.bild.y,dreh:st.bild.dreh||0,dicht:.85}:ueber&&ueber!=='plan'&&ueber.bild?{bild:ueber.bild,kasten:[P[0]-WEIT,P[1]-WEIT,2*WEIT],dicht:.7}:null;
  const weg=new Set(st.ort.bestandBleibt?[]:amt.gebaeude.filter(h=>istBestand(h)).map(h=>h.kurz));
  modell.ort({mitte:P,radius:WEIT-10,boden:(x,y)=>K.gelaendeAn(F.gelaende,x,y),flaechen:[...amt.nutzung,...st.flaechen.filter(f=>f.von==='gezeichnet'&&['strasse','weg','gruen','gewaesser'].includes(f.art))],flurstuecke:amt.flurstuecke,gebaeude:amt.gebaeude,umrisse:[],ohne:weg,karte:amt.karte?{bild:amt.karte,kasten:[P[0]-WEIT,P[1]-WEIT,2*WEIT]}:null,luft:luft&&amt.luftbild?{bild:amt.luftbild,kasten:[P[0]-WEIT,P[1]-WEIT,2*WEIT]}:null,ueber:ueberbild,breite:st.grundlage.breite,nord:st.grundlage.nord});
  zeigeVorhaben();
}
const vorhabenDaten=()=>{const v=aktive(),{feld,regeln}=rechne(),p=v?K.pruefe(v.haeuser,feld,regelnVoll()):[];return {flaechen:st.flaechen,feld,regeln:regelnVoll(),haeuser:v?.haeuser||[],auswahl,raum:st.raum!==false,abstand:st.zeigAbstand!==false,schlecht:new Set(p.filter(x=>!x.gut&&!x.offen).map(x=>x.haus).filter(Boolean))}};
function zeigeVorhaben(){modell?.vorhaben(vorhabenDaten())}
// Der Blick geht an das eigene Grundstück heran, die Nachbarn bleiben im Bild.
function naeher(){const p=st.flaechen.filter(f=>f.art==='grundstueck').flatMap(f=>f.p);if(!modell||p.length<3)return;const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),d=Math.hypot(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys));modell.zeigeAuf([(Math.max(...xs)+Math.min(...xs))/2,(Math.max(...ys)+Math.min(...ys))/2],Math.max(95,Math.min(WEIT*2.1,d*2.7)))}
// Eine Wand ziehen: die gegenüberliegende bleibt stehen.
// Mit schrägem Umriss (aus dem Skizzenbuch) geht nur diese Wand mit, die Nachbarn behalten ihre Richtung.
function streckeHaus(h,i,d){if(h.um){const U=window.TBA_UMRISS,neu=U.versetze(h.um,i,d);if(!neu)return;Object.assign(h,U.mit(h,neu,h.dreh*Math.PI/180));nachGelaende(h);return}const quer=i%2,f=quer?'l':'b',neu=Math.max(4,Math.round((h[f]+d)*20)/20),u=neu-h[f],w=h.dreh*Math.PI/180,n=[[0,-1],[1,0],[0,1],[-1,0]][i],x=n[0]*u/2,y=n[1]*u/2;h[f]=neu;h.x+=x*Math.cos(w)-y*Math.sin(w);h.y+=x*Math.sin(w)+y*Math.cos(w);nachGelaende(h);K.nachziehen(h,regelnVoll())}
async function tippeBoden(p){
  if(lauf||!amt)return;let f=amt.flurstuecke.find(q=>K.innen(p,q.p));const da=st.flaechen.find(q=>q.art==='grundstueck'&&K.innen(p,q.p));
  if(!f&&!da&&st.ort.land==='BY'){melde('Das Flurstück wird aus der amtlichen Karte gelesen …',{bleibt:true});f=await flurstueckAusKarte(p,{strasse:true}).catch(()=>null);if(!f)return melde('Hier umschließen die Grenzen kein Flurstück.',{schlecht:true})}
  if(!f&&!da)return melde('');if(!da&&f&&!st.flaechen.some(q=>q.art==='grundstueck'))return wechsleFlst(f.id);const id=da&&f&&gehoert(f)?f.id:da?.flst||f?.id,eigen=!!da,name=(da?.name||f?.nr)?'Flurstück '+(da?.name||f.nr):'Flurstück',fl=K.flaeche((da||f).p);melde('',{bleibt:true,html:esc(name)+' · '+de(fl)+' m² '+knopf(eigen?'Gehört nicht dazu':'Gehört dazu','data-flst="'+esc(id)+'"','btn btn-quiet')});
}
async function wechsleFlst(id,suchen=true){
  merke();const l=amt?.flurstuecke||[],jetzt=st.ort.flst.map(x=>x.id),neu=jetzt.includes(id)?jetzt.filter(x=>x!==id):[...jetzt,id],alt=st.flaechen.filter(f=>f.art==='grundstueck');setzeFlst(neu.map(x=>l.find(f=>f.id===x)||(q=>q&&{id:x,nr:q.name,buch:q.buch,p:q.p})(alt.find(q=>q.flst===x))).filter(Boolean));nurEigene();
  if(!st.flaechen.some(f=>f.art==='baufenster'&&f.von!=='gerechnet')){const w=new Set(st.flaechen.filter(f=>f.art==='baufenster').map(f=>f.id));st.flaechen=st.flaechen.filter(f=>!w.has(f.id));st.festsetzungen=st.festsetzungen.filter(f=>f.von!=='umgebung');R=null;nachUmgebung(false)}
  melde('');geaendert();await zeigeModell();if(suchen&&!sucheLaeuft&&st.ort.flst.length){await suche();if(!st.umgebung){await umgebung();geaendert()}}
}

// ---------- Anzeige rechts ----------
function zeige(){
  if(!$('.mb-rechts'))return;const wo=$('[data-wo]');if(wo)wo.textContent=st.ort?[st.ort.text,st.ort.flst.length?st.ort.flst.map(x=>x.nr).filter(Boolean).slice(0,6).join(', '):'',rechne().feld.grundstuecke.length?de(rechne().feld.grundstuecke.reduce((a,g)=>a+K.flaeche(g),0))+' m²':''].filter(Boolean).join(' · '):'';
  for(const b of root.querySelectorAll('[data-sicht]')){b.setAttribute('aria-pressed',String(b.dataset.sicht===sicht));b.hidden=b.dataset.sicht==='modell'&&(!st.ort||!modellGeht)||b.dataset.sicht==='schnitt'&&!aktiv}if(sicht==='schnitt'&&!aktiv)sicht=st.ort&&modellGeht?'modell':'plan';$('[data-modell]').hidden=sicht!=='modell';$('[data-plan]').hidden=sicht!=='plan';$('[data-schnitt]').hidden=sicht!=='schnitt';
  $('[data-modellknoepfe]').innerHTML=sicht!=='modell'?'':[['luft','Luftbild',luft,['BW','BY'].includes(st.ort?.land)],['bplan','B-Plan',ueber==='plan',!!st.bild],['raum','Erlaubter Raum',st.raum!==false,rechne().feld.baufenster.length>0],['abst','Abstandsflächen',st.zeigAbstand!==false,!!aktiv],['sonne','Sonne',sonne.an,true]].filter(x=>x[3]).map(([k,t,an])=>'<button type="button" data-schalte="'+k+'" aria-pressed="'+an+'">'+t+'</button>').join('')+'<button type="button" data-zurueck'+(verlauf.length?'':' disabled')+'>Rückgängig</button>';
  zeigeSonne();zeigeErgebnis();const zw=K.zweifel(st).size;$('.mb-reiter').innerHTML=REITER.map(([k,t])=>'<button type="button" data-reiter="'+k+'"'+(reiter===k?' aria-current="true"':'')+'>'+t+(k==='recht'&&zw?'<small>'+zw+'</small>':'')+'</button>').join('');
  // Wer gerade tippt, wenn ein Ergebnis von außen eintrifft, behält, was er geschrieben hat; übernommen wird es beim Verlassen des Felds.
  const e=$('[data-tafel]'),akt=document.activeElement?.closest?.('[data-tafel]')?document.activeElement:null,alt=akt?.dataset?.k||null,getippt=alt&&akt.matches('input:not([type=checkbox])')&&akt.value!==akt.defaultValue?akt.value:null,auf=[...e.querySelectorAll('details[data-auf]')].map(d=>[d.dataset.auf,d.open]);e.innerHTML=mitWortlaut({entwurf:tafelEntwurf,recht:tafelRecht,kosten:tafelKosten,zeit:tafelZeit,umgebung:tafelUmgebung,projekt:tafelProjekt,grund:tafelGrund}[reiter]());for(const [k,an] of auf){const d=e.querySelector('details[data-auf="'+k+'"]');if(d)d.open=an}const neu=alt&&e.querySelector('[data-k="'+alt+'"]');if(neu){neu.focus();if(getippt!==null&&neu.value!==getippt){neu.value=getippt;neu.addEventListener('blur',()=>{if(neu.isConnected&&neu.value!==neu.defaultValue)neu.dispatchEvent(new Event('change',{bubbles:true}))},{once:true})}}
  zeigeLeiste();if(sicht==='plan')zeichnen.zeige();if(sicht==='schnitt')zeigeSchnitt();zeigeLauf();
}
function zeigeSchnitt(){const v=aktive(),{feld:F}=rechne();$('[data-schnitt]').innerHTML=v?B.schnitt({haeuser:v.haeuser,feld:F,regeln:regelnVoll(),auswahl,gebaeude:nachbarDaecher()}):''}
const spanneText=x=>x.von>=1e6||x.bis>=1e6?de(x.von/1e6,2)+' bis '+de(x.bis/1e6,2)+' Mio. €':de(C.sagen(x.von))+' bis '+de(C.sagen(x.bis))+' €',monat=t=>new Date(t+'T12:00:00Z').toLocaleDateString('de-DE',{month:'long',year:'numeric'});
function zeigeErgebnis(){
  const e=$('[data-ergebnis]');if(!e)return;const x=zahlen();if(!x){e.innerHTML=lauf?'<p class="meta">Die Zahlen kommen, sobald ein Haus steht.</p>':'<p class="meta">'+esc(K.fehlt(st,rechne())[0]||'Noch keine Variante.')+'</p>'+(K.bereit(rechne().feld)&&!sucheLaeuft?knopf('Varianten suchen','data-suche','btn btn-primary'):'');return}
  const bef=x.schlecht.filter(q=>q.befreiung).length,nein=x.schlecht.length-bef,zu=x.zeit?.teile.at(-1),pf=K.planFehlt(st);
  e.innerHTML='<dl class="mb-kacheln"><div class="breit"><dt>Gesamtkosten, brutto, ohne Grundstück</dt><dd>'+(x.kosten?spanneText({von:C.sagen(x.kosten.brutto.von),bis:C.sagen(x.kosten.brutto.bis)}):eigene===null?'…':'Kennwert fehlt')+'</dd></div><div><dt>Fläche</dt><dd>'+BL.ca(x.k.bgf)+' m² BGF</dd><small>'+plural(x.we,'eine Wohnung','Wohnungen')+(x.stell?', '+plural(x.stell.zahl,'ein Stellplatz','Stellplätze')+' nötig':'')+', '+BL.ca(x.flaechen.nuf)+' m² Nutzfläche</small></div><div><dt>Fertig</dt><dd>'+(zu?monat(zu.bis):'offen')+'</dd><small>'+(x.zeit?'in '+de(Math.round(x.zeit.wochen/4.345))+' Monaten':'')+'</small></div><button type="button" class="'+(nein?'nein':bef||pf?'bef':'ja')+'" data-reiter="recht"><dt>Baurecht</dt><dd>'+(nein?plural(nein,'ein Punkt passt nicht','Punkte passen nicht'):pf?'vorläufig':bef?'mit Befreiung':'passt')+'</dd><small>'+esc(pf&&!nein?'Der Bebauungsplan «'+pf.name+'» gilt hier und fehlt noch':x.schlecht[0]?(x.schlecht[0].wer?x.schlecht[0].wer+': ':'')+x.schlecht[0].text:x.p.length+' Regeln eingehalten')+'</small></button></dl>';
}
const feld=(k,name,wert,{platz='',einheit='',art='text',hilfe='',mode='decimal'}={})=>'<label class="mb-feld"><span>'+name+'</span><span class="mb-ein"'+(einheit?' style="--e:'+einheit.length+'"':'')+'><input class="pb-input" data-k="'+k+'" type="'+art+'" inputmode="'+(art==='text'?mode:'')+'" value="'+esc(wert??'')+'" placeholder="'+esc(platz)+'">'+(einheit?'<i>'+einheit+'</i>':'')+'</span>'+(hilfe?'<small>'+hilfe+'</small>':'')+'</label>';
const wahl=(k,name,liste,wert)=>'<label class="mb-feld"><span>'+name+'</span><select class="pb-input" data-k="'+k+'">'+liste.map(([w,t])=>'<option value="'+esc(w)+'"'+(s(w)===s(wert)?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>',haken=(k,text,an)=>'<label class="mb-haken"><input type="checkbox" data-k="'+k+'"'+(an?' checked':'')+'> '+text+'</label>';
const karte=(titel,inhalt,neben='')=>'<section class="mb-karte"><header class="mb-kk"><h2>'+titel+'</h2>'+neben+'</header>'+inhalt+'</section>';

function zeigeLeiste(){
  const e=st.ergebnis,el=$('.mb-vleiste'),l=[...st.varianten.map(v=>({v,art:'variante',id:v.id,name:v.name})),...(e?.vorschlaege||[]).map((v,i)=>({v,art:'vorschlag',i,name:'Vorschlag '+(i+1)}))];el.hidden=!l.length;if(!l.length){el.innerHTML='';return}
  const {feld:F,regeln:G}=rechne(),bild={flaechen:st.flaechen,feld:F,regeln:G},r=B.ansichtsRahmen(l.slice(0,10).map(x=>({...bild,haeuser:x.v.haeuser,umgebung:false}))),emp=empfohlen(),rest=kriterien().filter(k=>k.key!=='bgf');
  el.innerHTML='<div class="mb-vkopf"><h2>Varianten</h2><p class="meta">'+(e?de(e.geprueft)+' geprüft, '+de(e.zulaessig)+' zulässig'+(veraltet(e)?', '+veraltet(e):''):'')+'</p>'+(sucheLaeuft?'<progress data-such max="1" value="'+sucheLaeuft.anteil+'"></progress>':knopf('Neu suchen','data-suche','btn'+(e&&veraltet(e)?' btn-primary':' btn-quiet')))+'</div><div class="mb-vorschlaege">'+l.map(x=>{const an=aktiv?.art===x.art&&(x.art==='variante'?aktiv.id===x.id:aktiv.i===x.i),k=x.art==='vorschlag'?x.v.k:K.kennzahlen(x.v.haeuser,F,regelnVoll());return '<article'+(an?' class="wahl"':'')+'><button type="button" class="mb-vk" '+(x.art==='variante'?'data-variante="'+x.id+'"':'data-vorschlag="'+x.i+'"')+' aria-pressed="'+an+'"><span><b>'+BL.ca(k.bgf)+' m²</b><small>'+esc(x.name)+'</small>'+(x.art==='vorschlag'&&x.i===emp&&e.vorschlaege.length>1?'<i>empfohlen</i>':'')+'</span>'+B.ansicht({...bild,haeuser:x.v.haeuser,umgebung:false,rahmen:r,namen:false})+'</button>'+(e1=>e1||rest.length?'<dl>'+(e1?'<div><dt>Kosten</dt><dd>'+mioKurz(e1.brutto.mitte)+'</dd></div>':'')+rest.slice(0,2).map(q=>'<div><dt>'+q.name+'</dt><dd>'+BL.WERT[q.key](k)+'</dd></div>').join('')+'</dl>':'')(kostenFuer(k.bgf))+'</article>'}).join('')+'</div>';
}

// Trägt das Grundstück die Variante noch, wenn dieses Haus so aussieht?
const haltMit=(h,G)=>x=>K.haltGrz(haeuser().map(q=>q.id===h.id?x:q),rechne().feld,G);
/* Querhäuser, Gauben und Balkone eines Hauses: je Seite eine Zeile mit Zahl und Maßen, dazu, was sie bringen. */
function tafelDran(h,i,G){
  if(h.um)return '';
  const e=K.ecken(h),name=s0=>K.richtungsName(K.azimut(K.wandAus(e,s0).n,G.nord||0)),zelle=(s0,k,wert,einheit,titel)=>'<span class="mb-ein"'+(einheit?' style="--e:'+einheit.length+'"':'')+'><input class="pb-input" data-k="h.'+i+'.'+k.replace('*',s0)+'" inputmode="decimal" aria-label="'+titel+' nach '+name(s0)+'" value="'+esc(wert)+'">'+(einheit?'<i>'+einheit+'</i>':'')+'</span>';
  const art=(s0,da)=>'<select class="pb-input" data-k="h.'+i+'.gauben-'+s0+'-art" aria-label="Form der Gauben nach '+name(s0)+'">'+Object.entries(K.GAUBE).map(([w,n])=>'<option value="'+w+'"'+(da?.art===w?' selected':'')+'>'+n+'</option>').join('')+'</select>';
  const plus=h.gauben?.length?K.bgf(h,G)-K.bgf({...h,gauben:[]},G):0,balkon=K.balkonFlaeche(h);let t='';
  if(h.dach.form!=='flach'){const grund=K.querGrund(h,G),da0=!!h.quer?.length,quer=da0?K.bgf(h,G)-K.bgf({...h,quer:[]},G):0;
    t+='<div class="mb-dran"><div class="mb-dran-k"><b>Querhäuser</b><span class="meta">'+(da0?'+'+de(Math.round(quer))+' m² BGF':'keine')+'</span>'+(grund?'':knopf('Vorschlagen','data-quer-v="'+i+'"','btn btn-quiet'))+(da0?knopf('Entfernen','data-quer-weg="'+i+'"','btn btn-quiet'):'')+'</div>'+(grund?'<p class="meta">'+esc(grund)+'</p>':'')+(da0?'<p class="meta">Mit 0 m Vorsprung ist es ein Zwerchhaus, bündig mit der Fassade.</p><div class="mb-seiten q">'+K.traufseiten(h).map(s0=>{const da=K.jeSeite(h.quer,s0);return '<div><span>'+name(s0)+'</span>'+zelle(s0,'quer-*-n',da?.n||0,'','Zahl der Querhäuser')+(da?zelle(s0,'quer-*-b',num(da.b),'m breit','Breite der Querhäuser')+zelle(s0,'quer-*-t',num(da.t),'m vor','Vorsprung vor der Fassade')+zelle(s0,'quer-*-s',num(da.s),'m über der Traufe','Traufe der Querhäuser über der Traufe des Hauses'):'')+'</div>'}).join('')+'</div>':'')+'</div>'}
  if(h.dach.form!=='flach'){const grund=h.gauben?.length?'':K.gaubenGrund(h,G,{halt:haltMit(h,G)});
    t+='<div class="mb-dran"><div class="mb-dran-k"><b>Gauben</b><span class="meta">'+(h.gauben?.length?'+'+de(Math.round(plus))+' m² BGF':'keine')+'</span>'+knopf('Vorschlagen','data-gauben-v="'+i+'"','btn btn-quiet')+(h.gauben?.length?knopf('Entfernen','data-gauben-weg="'+i+'"','btn btn-quiet'):'')+'</div>'+(grund?'<p class="meta">'+esc(grund)+'</p>':'')+(h.gauben?.length?'<div class="mb-seiten g">'+K.traufseiten(h).map(s0=>{const da=K.jeSeite(h.gauben,s0);return '<div><span>'+name(s0)+'</span>'+zelle(s0,'gauben-*-n',da?.n||0,'','Zahl der Gauben')+(da?art(s0,da)+zelle(s0,'gauben-*-b',num(da.b),'m breit','Breite der Gauben')+zelle(s0,'gauben-*-s',num(da.s),'m hoch','Stirnhöhe der Gauben'):'')+'</div>'}).join('')+'</div>':'')+'</div>'}
  t+='<div class="mb-dran"><div class="mb-dran-k"><b>Balkone</b><span class="meta">'+(balkon?de(Math.round(balkon))+' m²':'keine')+'</span>'+knopf('Vorschlagen','data-balkon-v="'+i+'"','btn btn-quiet')+(balkon?knopf('Entfernen','data-balkon-weg="'+i+'"','btn btn-quiet'):'')+'</div>'+(balkon?'<p class="meta">Als Wohnfläche zählt in der Regel ein Viertel, hier '+de(Math.round(balkon/4))+' m². Zur GFZ zählen sie nicht.</p><div class="mb-seiten b">'+[0,1,2,3].map(s0=>{const da=K.jeSeite(h.balkone,s0);return '<div><span>'+name(s0)+'</span>'+zelle(s0,'balkone-*-n',da?.n||0,'','Balkone nebeneinander')+(da?zelle(s0,'balkone-*-b',num(da.b),'m breit','Breite der Balkone')+zelle(s0,'balkone-*-t',num(da.t),'m tief','Tiefe der Balkone'):'')+'</div>'}).join('')+'</div>':'')+'</div>';
  return t;
}
// Warum die Suche ohne Gauben besser war: das beste Haus mit und ohne, in Zahlen.
function gaubenSatz(){
  const l=(st.ergebnis?.gauben||[]).filter(x=>x.ohne);if(!l.length||st.vorgaben.gauben===false)return '';const mit=l.filter(x=>x.mit);if(!mit.length)return 'Gauben geprüft: Kein zulässiges Haus trägt welche.';
  const x=mit.length===l.length&&l.length===1?mit[0]:null;if(!x)return mit.some(q=>q.mit>q.ohne)?'':'Gauben geprüft: In keinem Baufenster bringen sie mehr Fläche als ein Haus ohne.';
  return x.mit>x.ohne?'Mit Gauben passen '+BL.ca(x.mit)+' m² BGF, ohne '+BL.ca(x.ohne)+' m².':'Gauben geprüft: Das beste Haus mit Gauben hat '+BL.ca(x.mit)+' m² BGF ('+de(x.neigung,1)+'° Dach, '+de(x.tief,1)+' m tief), ohne sind es '+BL.ca(x.ohne)+' m².';
}
function tafelEntwurf(){
  const v=aktive(),{feld:F,regeln:G}=rechne(),fehlt=K.fehlt(st,rechne()),vo=st.vorgaben,vb=F.baufenster,an=K.KRITERIEN.filter(k=>k.key!=='verbauung'||vb.length>1);let t='';
  if(!v&&!K.bereit(F))return karte('Noch kein Haus','<ul class="mb-fehlt">'+fehlt.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>'+(st.ort?'<p class="meta">Im Plan zeichnen, oder im Modell das Flurstück anklicken.</p>'+knopf('Zum Plan','data-sicht="plan"'):knopf('Mit der Adresse beginnen','data-studie-neu','btn btn-primary')));
  const mehr=lauf?[]:weitere();if(mehr.length)t+='<section class="mb-karte mb-mehr"><h2>Im Bebauungsplan liegen noch mehr Baufenster</h2><p class="meta">'+mehr.map(x=>esc(x.bf.join(', '))+' auf Flurstück '+esc(x.f.nr)).join(', ')+'. Gehören sie dazu?</p><div class="mb-reihe">'+mehr.map(x=>knopf(esc(x.f.nr)+' dazunehmen','data-dazu="'+esc(x.f.id)+'"')).join('')+(mehr.length>1?knopf('Alle','data-dazu="alle"'):'')+knopf('Nein','data-nurdiese','btn btn-quiet')+'</div></section>';
  if(v){const eigen=aktiv.art==='variante';t+='<section class="mb-karte"><header class="mb-hk">'+(eigen?'<input class="pb-input" data-vname aria-label="Name der Variante" maxlength="60" value="'+esc(v.name)+'">':'<h2>Vorschlag '+(aktiv.i+1)+'</h2>')+(eigen?knopf('Verdoppeln','data-doppelt','btn btn-quiet')+knopf('Löschen','data-vweg','btn btn-quiet btn-danger'):'')+'</header>'+
    v.haeuser.map((h,i)=>{const n=K.ebenen(h,G).filter(e=>e.flaeche>0),auf=v.haeuser.length===1||auswahl===h.id,sat=h.dach.form!=='flach';return '<details class="mb-haus-t" data-auf="h'+i+'"'+(auf?' open':'')+'><summary><b>'+esc(h.name||'Haus '+(i+1))+'</b> <span class="meta">'+(h.um?'über alles ':'')+de(h.l,1)+' × '+de(h.b,1)+' m, '+BL.ca(K.bgf(h,G))+' m²</span></summary><div class="mb-reihe mb-stufer"><span>'+plural(n.length,'ein Geschoss','Geschosse')+'<small>'+esc(n.map(e=>e.name).join(', '))+'</small></span>'+knopf('−','data-hw="'+i+'.geschoss" data-w="-1" aria-label="Ein Geschoss weniger"')+knopf('+','data-hw="'+i+'.geschoss" data-w="1" aria-label="Ein Geschoss mehr"')+'</div><div class="mb-reihe">'+feld('h.'+i+'.l','Länge',num(h.l),{einheit:'m'})+feld('h.'+i+'.b','Breite',num(h.b),{einheit:'m'})+feld('h.'+i+'.dreh','Drehung',num(h.dreh,1),{einheit:'°'})+'</div>'+(h.um?'<p class="meta">Schräger Umriss aus dem Skizzenbuch, '+de(K.standflaeche(h),1)+' m² Grundfläche. Mit schrägen Seiten rechnet die Studie mit Flachdach, ohne Querhäuser, Gauben und Balkone.</p>':'')+'<div class="mb-reihe">'+(h.um?'':wahl('h.'+i+'.form','Dach',Object.entries(K.DACH),h.dach.form))+(sat?feld('h.'+i+'.neigung','Neigung',num(h.dach.neigung,1),{einheit:'°'})+wahl('h.'+i+'.first','First',[['l','längs'],['b','quer']],h.dach.first):'')+'</div><div class="mb-reihe">'+feld('h.'+i+'.traufe','Traufe ü. NN',num(h.traufe),{einheit:'m',hilfe:de(h.traufe-h.gelaende,1)+' m über Gelände'})+feld('h.'+i+'.eg','EG-Boden ü. NN',num(h.eg),{einheit:'m'})+feld('h.'+i+'.wohnungen','Wohnungen',h.wohnungen||'',{platz:s(K.wohnungen(h,regelnVoll(),vb.find(b=>b.id===h.bf)))})+'</div>'+tafelDran(h,i,G)+'<div class="mb-reihe">'+knopf('Bestmöglich setzen','data-best="'+i+'"')+knopf('So hoch wie möglich','data-hoch-wie="'+i+'"')+'</div></details>'}).join('')+'<p class="meta">Im Modell: das Haus ziehen, an den blauen Griffen Wände, Höhe, Querhäuser, Gauben und Balkone.</p></section>'}
  const zaehlt='<div class="mb-kriterien">'+an.map(k=>'<div class="mb-kr"><div><b>'+k.name+'</b><small>'+k.satz+'</small></div><div class="mb-stufen" role="group" aria-label="'+k.name+'">'+STUFEN.map((x,i)=>'<button type="button" data-wichtig="'+k.key+'" data-n="'+i+'" aria-pressed="'+((st.wichtig[k.key]||0)===i)+'">'+x+'</button>').join('')+'</div></div>').join('')+'</div>'+(st.wichtig.blick?'<div class="mb-reihe">'+feld('g.blick','Blick nach',G.blick===null?'':Math.round(G.blick),{einheit:'°',platz:'180 = Süden',hilfe:G.blick===null?'':K.richtungsName(G.blick)})+knopf('Im Plan zeigen','data-werkzeug="blick"')+'</div>':'');
  const haus='<div class="mb-reihe">'+feld('v.hoehe','Geschosshöhe',num(vo.hoehe),{einheit:'m'})+feld('v.tief','Haustiefe höchstens',num(vo.tief,1),{einheit:'m'})+feld('v.wohnung','Wohnung im Mittel',num(vo.wohnung,0),{einheit:'m²'})+feld('v.eg','EG-Boden',num(vo.eg),{einheit:'m ü. NN',platz:vb[0]?num(K.vorgabenAus({...st,vorgaben:{...vo,eg:null}},F,G).je[vb[0].id].eg):''})+'</div>'+haken('v.gg','Gartengeschoss unter dem EG, zum Hang offen',vo.gg)+(G.gauben?.erlaubt===false?'<p class="meta">Gauben sind nicht zulässig.</p>':haken('v.gauben','Mit Gauben, wo sie Fläche bringen',K.vorgabenAus(st,F,G).gauben))+(gaubenSatz()?'<p class="meta">'+gaubenSatz()+'</p>':'')+(G.quer?.erlaubt===false?'<p class="meta">Querhäuser und Zwerchgiebel sind nicht zulässig.</p>':haken('v.quer','Mit Querhäusern, wo sie an den Vorschlägen Fläche bringen',K.vorgabenAus(st,F,G).quer))+(G.balkone?.erlaubt===false?'<p class="meta">Balkone sind nicht zulässig.</p>':haken('v.balkone','Mit Balkonen',K.vorgabenAus(st,F,G).balkone))+(G.anbau?haken('v.anbau','Mit Vorbauten, höchstens '+de(G.anbau.tiefe,1)+' m tief',vo.anbau):'')+'<div class="mb-reihe">'+wahl('v.first','Firstrichtung',[['','beide'],['l','lange Seite des Baufensters'],['b','kurze Seite des Baufensters']],vo.first||'')+wahl('v.schritt','Schrittweite',[['1','1,0 m'],['0.5','0,5 m, dauert länger']],vo.schritt)+'</div>'+(vb.some(b=>b.zonen.length)?'<div class="mb-reihe">'+vb.filter(b=>b.zonen.length).map(b=>feld('bef.'+b.id,'Befreiung über der Zone in '+esc(b.name),num(vo.befreiung?.[b.id]??0,0),{einheit:'m²'})).join('')+'</div>':'');
  t+='<section class="mb-karte"><details data-auf="zaehlt"><summary><h2>Was zählt hier</h2><span class="meta">'+esc(an.filter(k=>st.wichtig[k.key]).map(k=>k.name).join(', ')||'nichts gewählt')+'</span></summary><div class="mb-innen">'+zaehlt+'</div></details><details data-auf="haus"><summary><h2>Vorgaben für die Suche</h2></summary><div class="mb-innen">'+haus+'</div></details>'+(st.ergebnis?diagramm(st.ergebnis):'')+(sucheLaeuft?'':knopf(st.ergebnis?'Neu suchen':'Varianten suchen','data-suche','btn'+(!st.ergebnis||veraltet(st.ergebnis)?' btn-primary':'')))+'</section>';
  return t;
}
function diagramm(e){
  const rest=kriterien().filter(k=>k.key!=='bgf'),y=rest.find(k=>k.key===achseY)||rest[0];if(!y||!e.punkte?.length)return '';
  return '<details data-auf="punkte"><summary><h2>Was Fläche kostet</h2></summary><div class="mb-diagramm">'+(rest.length>1?'<select class="pb-input" data-achse aria-label="Gegen die Fläche">'+rest.map(k=>'<option value="'+k.key+'"'+(k===y?' selected':'')+'>'+k.name+'</option>').join('')+'</select>':'')+B.punktbild({alle:e.punkte.map(p=>({k:p})),vorschlaege:e.vorschlaege,kriterium:y})+'<p class="meta">Jeder Punkt eine zulässige Variante; weiter oben ist besser ('+esc(y.einheit)+').</p></div></details>';
}

// ---------- Baurecht ----------
// Unterlagen, die das Office mit einer früheren Fassung gelesen hat und die noch beim Projekt liegen
const alteLesung=()=>(st.unterlagen||[]).filter(u=>u.gelesen!==false&&!u.offen&&(u.lesung||1)<K.LESUNG&&dateien.some(f=>f.id===u.id)&&st.festsetzungen.some(f=>f.von==='ki'&&f.quelle?.datei===u.id));
const zonenIn=b=>st.flaechen.filter(q=>q.art==='zone'&&K.gemeinsam(q.p,b.p)>1),nameVon=id=>{const f=st.flaechen.find(f=>f.id===id);return f?.art==='zone'?(st.flaechen.find(b=>b.art==='baufenster'&&K.gemeinsam(f.p,b.p)>1)?.name||'')+', niedrige Zone':f?.name||''};
function tafelRecht(){
  const x=zahlen(),{regeln:G,feld:F}=rechne(),zw=K.zweifel(st),bf=st.flaechen.filter(f=>f.art==='baufenster'),gilt0=st.festsetzungen.filter(f=>f.stand!=='verworfen'),l=gilt0.filter(f=>!K.fremd(st,f)),andere=gilt0.filter(f=>K.fremd(st,f)),weg=st.festsetzungen.length-gilt0.length;
  const quelle=q=>[q.name?s(q.name).replace(/\.(pdf|jpe?g|png)$/i,''):'',q.seite?'Seite '+q.seite:'',q.ziffer?(/^\d/.test(q.ziffer)?'Ziffer ':'')+q.ziffer:''].filter(Boolean).join(', ');
  const gilt=f=>'<select class="pb-input" data-fgilt aria-label="gilt für">'+(f.gilt==='?'?'<option value="?" selected>bitte zuordnen</option>':'')+'<option value="alle">alle Baufenster</option>'+bf.flatMap(b=>[[b.id,b.name],...zonenIn(b).map((q,i,a)=>[q.id,b.name+', niedrige Zone'+(a.length>1?' '+(i+1):'')])]).map(([w,n])=>'<option value="'+w+'"'+(w===f.gilt?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select>';
  const zeile=(f,offen=false)=>{const q=f.quelle||{},w=K.wirkungVon(f);return '<li data-f="'+f.id+'"><details data-auf="f'+f.id+'"'+(offen?' open':'')+'><summary><i class="mb-w '+w+'">'+K.WIRKUNG[w]+'</i><span><b>'+esc(f.kurz||K.ART.get(f.art))+'</b>'+(f.kurz&&(!/\d/.test(f.wert)||f.wert.length>40||s(f.kurz).toLowerCase().includes(s(f.wert).toLowerCase()))?'':' <span>'+esc(K.wertText(f))+'</span>')+(f.gilt!=='alle'&&f.gilt!=='?'?' <small>'+esc(nameVon(f.gilt))+'</small>':'')+'</span></summary><div class="mb-innen">'+(zw.has(f.id)?'<p class="mb-zweifel">'+esc(zw.get(f.id))+'</p>':'')+'<div class="mb-reihe"><label class="mb-feld"><span>'+esc(K.ART.get(f.art))+'</span><input class="pb-input" data-fwert value="'+esc(f.wert)+'"></label>'+(bf.length&&['th','gh','wohnungen'].includes(f.art)?'<label class="mb-feld"><span>gilt für</span>'+gilt(f)+'</label>':'')+'</div>'+(q.name||q.zitat?'<p class="mb-quelle">'+esc(quelle(q))+(q.zitat?'<q>'+esc(q.zitat)+'</q>':'')+'</p>':'')+'<div class="mb-reihe">'+(q.datei?knopf('Stelle ansehen','data-stelle','btn btn-quiet'):'')+(zw.has(f.id)?knopf('Stimmt so','data-stimmt'):'')+knopf('Entfernen','data-gilt-nicht','btn btn-quiet')+'</div></div></details></li>'};
  let t=planKarte0();
  const alt=laeuft()?[]:alteLesung();if(alt.length)t+='<section class="mb-karte"><h2>Noch einmal lesen</h2><p class="meta">'+(alt.length===1?'«'+esc(alt[0].name)+'» ist':alt.length+' Unterlagen sind')+' mit einer früheren Fassung gelesen. Dabei konnten Vorschriften fehlen. Was Sie geändert haben, bleibt; danach rechnet das Office neu.</p><div class="mb-reihe">'+knopf('Noch einmal lesen','data-lies-alt','btn btn-primary')+'</div></section>';
  const pruef=l.filter(f=>zw.has(f.id));if(pruef.length)t+='<section class="mb-karte mb-ansehen"><h2>Bitte ansehen: '+pruef.length+'</h2><ul class="mb-fest">'+pruef.map(f=>zeile(f,pruef.length<4)).join('')+'</ul></section>';
  // Worauf der Bebauungsplan verweist und was noch nicht dabei ist: liegt es schon beim Projekt, reicht ein Klick.
  for(const v of K.fehlendeUnterlagen(st)){const da=dateien.filter(f=>lesbar(f)&&v.muster.test(f.name)&&!(st.unterlagen||[]).some(u=>u.id===f.id)).slice(0,3);t+='<section class="mb-karte"><h2>Fehlt noch: '+esc(v.name)+'</h2><p class="meta">Der Bebauungsplan verweist darauf'+(v.seite?', Seite '+v.seite:'')+'.'+(da.length?' Beim Projekt liegt:':' Hier ablegen, das Office liest sie dazu.')+'</p>'+(da.length?'<div class="mb-reihe">'+da.map(f=>knopf(esc(f.name)+' lesen','data-lies="'+f.id+'"')).join('')+'</div>':'<div class="mb-ablage klein" data-ablage tabindex="0" role="button"><b>Unterlage auswählen</b></div>')+'</section>'}
  if(x){const gut=x.p.filter(q=>q.gut&&!q.offen);t+=karte(x.schlecht.length?'Der Entwurf weicht ab':K.planFehlt(st)?'Der Entwurf passt zur Umgebung':'Der Entwurf passt','<ul class="mb-pruef">'+x.schlecht.map(q=>'<li class="'+(q.befreiung?'bef':'nein')+'">'+esc((q.wer?q.wer+': ':'')+q.text)+(q.befreiung?' <em>Befreiung nötig</em>':'')+'</li>').join('')+'</ul>'+(x.schlecht.some(q=>q.befreiung)?'<p class="meta">Wann eine Befreiung möglich ist: § 31 Abs. 2 BauGB.</p>':'')+(gut.length?'<details data-auf="gut"'+(x.schlecht.length?'':' open')+'><summary>'+gut.length+' Regeln eingehalten</summary><ul class="mb-pruef">'+gut.map(q=>'<li class="ja">'+esc((q.wer?q.wer+': ':'')+q.text)+'</li>').join('')+'</ul></details>':'')+(x.stell?'<p class="mb-stell"><b>'+plural(x.stell.zahl,'Ein Stellplatz','Stellplätze')+' nötig:</b> '+esc(x.stell.teile.map(q=>(x.stell.teile.length>1?q.name+' ':'')+plural(q.we,'eine Wohnung','Wohnungen')+' mit im Mittel '+BL.ca(q.groesse)+' m² mal '+de(q.je,q.je%1?1:0)).join('; '))+'.</p>':'')+(gk=>gk?'<p class="mb-stell"><b>Gebäudeklasse '+gk.klasse+':</b> '+esc(gk.satz.charAt(0).toLowerCase()+gk.satz.slice(1)+(KLASSE_NACH[G.land]||''))+'</p>':'')(P.gebaeudeklasse(haeuser(),G,F)),masse(x,G,F))+karteHaus(x,G,F)}
  for(const [thema,arten] of K.THEMEN){const m=l.filter(f=>arten.includes(f.art)&&!zw.has(f.id)).sort((a,b)=>arten.indexOf(a.art)-arten.indexOf(b.art)),g=m.length>9?K.gruppen(m):{vorn:m,gruppen:[]};if(m.length)t+=karte(thema,(g.vorn.length?'<ul class="mb-fest">'+g.vorn.map(f=>zeile(f)).join('')+'</ul>':'')+g.gruppen.map((q,i)=>'<details class="mb-gruppe" data-auf="g-'+esc(arten[0]+'-'+q.name)+'"><summary><b>'+esc(q.name)+'</b><span class="meta">'+q.zeilen.length+'</span></summary><ul class="mb-fest">'+q.zeilen.map(f=>zeile(f)).join('')+'</ul></details>').join(''),'<span class="meta">'+m.length+'</span>')}
  if(andere.length)t+='<section class="mb-karte"><details data-auf="andere"><summary><h2>Für andere Baufenster</h2><span class="meta">'+andere.length+'</span></summary><ul class="mb-fest mb-innen">'+andere.map(f=>zeile(f)).join('')+'</ul></details></section>';
  t+=karte('Ergänzen','<form class="mb-eigen" data-eigen>'+wahl('neu.art','Festsetzung',K.ARTEN,'gh')+'<label class="mb-feld"><span>Wert</span><input class="pb-input" name="wert" required placeholder="0,4 · 416,50 · Satteldach"></label>'+(bf.length?wahl('neu.gilt','gilt für',[['alle','alle'],...bf.flatMap(b=>[[b.id,b.name],...zonenIn(b).map(q=>[q.id,b.name+', niedrige Zone'])])],'alle'):'')+'<button class="btn">Eintragen</button></form><div class="mb-ablage klein" data-ablage tabindex="0" role="button"><b>Weitere Unterlagen lesen lassen</b></div>'+(weg?'<p class="meta">'+plural(weg,'Eine Zeile ist','Zeilen sind')+' entfernt. '+knopf('Zurückholen','data-wieder','btn btn-quiet mb-klein')+'</p>':''));
  t+=karte('Abstandsflächen','<p class="meta">'+abstandsSatz(G).map(esc).join(' ')+'</p><p class="mb-quellen">'+esc(K.recht(G).quelle)+'</p>');
  return t;
}
/* Was die Bauordnung zum Entwurf sagt, für das Haus mit der höchsten Klasse; der Rest steht in «Vorschriften», Prüfen. Die Zahlen des Landes liest das Office
   beim ersten Mal; bis zur Antwort bleibt stehen, was vorher galt. Ohne Wortlaut des Landes keine Karte. */
const AM_HAUS=['sonderbau','verfahren','leiter','aufzug','barriere','spiel','tragwerk','brandschutz'];let amHaus={};
function karteHaus(x,G,F){
  const m=P.masse({st,titel:studie.titel,regeln:G,p:x.p,gk:P.gebaeudeklasse(haeuser(),G,F)}),BLATT=window.TBA_VORSCHRIFTEN_BLATT;if(!m||!BLATT?.amHaus)return '';const k=JSON.stringify(m);
  // Kommt die Antwort, wechselt nur diese Karte; alles andere bleibt stehen, auch wo jemand gerade tippt.
  if(amHaus.k!==k){const hier=amHaus={k,m,r:amHaus.r};void BLATT.amHaus(m).catch(e=>{console.warn('Bauordnung',e.message);return null}).then(r=>{if(amHaus!==hier)return;amHaus.r=r;const e=$('[data-amhaus]'),html=amHausHtml();if(e){e.innerHTML=mitWortlaut(html);e.hidden=!html}})}
  const html=amHausHtml();return '<div data-amhaus'+(html?'':' hidden')+'>'+html+'</div>';
}
function amHausHtml(){
  const {m,r}=amHaus;if(!r)return '';const l=AM_HAUS.map(id=>r.ergebnisse.find(e=>e.id===id)).filter(e=>e&&!(e.id==='sonderbau'&&e.stand==='nein')),h=m.haeuser[r.haus],bald=(r.dann?.anders||[]).filter(e=>AM_HAUS.includes(e.id));if(!l.length)return '';
  return karte('Bauordnung am Entwurf',(m.haeuser.length>1?'<p class="meta">'+esc(s(h?.name)||'Haus '+(r.haus+1))+', das Haus mit der höchsten Gebäudeklasse.</p>':'')+'<ul class="mb-amhaus">'+l.map(e=>'<li class="'+e.stand+'"><span>'+esc(e.name)+'</span><div><b>'+esc(e.wert)+'</b>'+(e.stand==='offen'?'<i>offen</i>':'')+(e.satz?'<p>'+esc(e.satz)+'</p>':'')+'<small>'+e.stellen.map(([ort])=>esc(ort)).join(' · ')+'</small></div></li>').join('')+'</ul>'+(bald.length?'<p class="meta"><b>Ab '+r.dann.ab.split('-').reverse().join('.')+' anders:</b> '+bald.map(e=>esc(e.name)+': '+esc(e.wert)).join('; ')+'.</p>':''),'<a class="mb-link" target="_top" href="./vorschriften.html?projekt='+PROJEKT+'&pruefen='+esc(r.adresse)+'">Alles prüfen</a>');
}
// Jede Fundstelle einer Tafel («Art. 6 BayBO», auch im Zitat aus dem Bebauungsplan) führt zum amtlichen Wortlaut (vorschriften-verweis.js, vorschriften-blatt.js).
const mitWortlaut=html=>window.TBA_VORSCHRIFTEN_VERWEIS?.verlinke(html,{land:st.ort?.land||'andere',wo:'./vorschriften.html'+(PROJEKT?'?projekt='+PROJEKT:'')})??html;
const KLASSE_NACH={BY:' Art. 2 Abs. 3 BayBO.',BW:' § 2 Abs. 4 LBO.'};
// Wie dieses Land rechnet, in Sätzen; dazu, was im Einzelfall anders sein kann.
function abstandsSatz(G){
  const L=K.recht(G),satz=[L.satz];if(L.muster)satz.push('Das Bundesland ist nicht gewählt, gerechnet wird nach dem Muster. Unter «Grundlagen» lässt es sich eintragen.');
  if(L.paragraf34&&st.festsetzungen.some(f=>f.von==='umgebung'&&f.stand!=='verworfen'))satz.push(L.paragraf34==='keine'?'Fügt sich das Haus nach § 34 BauGB ein, verlangt das Land keine Abstandsflächen. Gerechnet ist trotzdem mit ihnen.':'Wo § 34 BauGB gilt, können nach der umgebenden Bebauung auch kleinere Abstände zulässig sein.');
  if(G.land==='BY'&&!st.ort?.bestandBleibt&&(amt?.gebaeude||[]).some(h=>istBestand(h)))satz.push('Ein Ersatzbau in den Abmessungen des Bestands behält ab 01.01.2027 dessen Abstandsflächen (Art. 6 Abs. 8 BayBO); das ist nicht eingerechnet.');
  if(G.land==='NW'&&['MK','MU'].includes(G.nutzung))satz.push('Zu Straßen, Grün- und Wasserflächen genügen in Kerngebieten und urbanen Gebieten 0,2 H; das ist nicht eingerechnet.');
  if(G.land==='MV'&&['GE','GI'].includes(G.nutzung))satz.push('Für Gewerbe- und Industriegebiete nennt das Gesetz daneben 0,2 H. Was vorgeht, mit der Bauaufsicht klären.');
  return satz;
}
const masse=(x,G,F)=>{const u=K.ausnutzung(aktive().haeuser,F,G);return u.length?'<span class="meta">GRZ '+num(Math.max(...u.map(q=>q.grz)))+(G.grz?' von '+num(G.grz):'')+' · GFZ '+num(Math.max(...u.map(q=>q.gfz)))+(G.gfz?' von '+num(G.gfz):'')+'</span>':''};

// ---------- Kosten ----------
function tafelKosten(){
  const x=zahlen();if(!x)return karte('Kosten','<p class="meta">Sobald ein Haus steht, rechnen die Kosten mit.</p>');const a=x.a,k=x.kosten,q=C.LETZTES.replace(/^(\d+)-Q(\d)$/,'$2. Quartal $1');let t='';
  const wahlen='<div class="mb-reihe">'+wahl('a.standard','Ausführung',Object.entries(C.STANDARD).map(([w,n])=>[w,n[0]]),a.standard)+feld('a.kennwert','Eigener Kennwert',num(a.kennwert,0),{einheit:'€/m² BGF',platz:'KG 300 und 400, netto'})+'</div><div class="mb-reihe">'+feld('a.boden','Grundstück',num(a.boden,0),{einheit:'€/m²',platz:'Bodenrichtwert'})+feld('a.stellplaetze','Plätze in der Tiefgarage',a.stellplaetze||'',{platz:'0',hilfe:x?.stell?'Nötig sind '+x.stell.zahl+'.':''})+feld('a.tg','je Platz, netto',num(a.tg,0),{einheit:'€'})+'</div><div class="mb-reihe">'+[['200','Vorbereiten'],['500','Außenanlagen'],['600','Ausstattung'],['700','Nebenkosten']].map(([kg,n])=>feld('an.'+kg,n,a.anteil[kg]>=0&&a.anteil[kg]!==''&&a.anteil[kg]!==undefined?num(a.anteil[kg]*100,1):'',{einheit:'%',platz:k?num((k.zeilen.find(z=>z.kg===kg)?.anteil||0)*100,1):''})).join('')+feld('a.unvorhergesehen','Unvorhergesehenes',num(a.unvorhergesehen,0),{einheit:'%'})+'</div>';
  if(!k)return karte('Kosten','<p class="meta">'+(eigene===null?'Die Kennwerte des Büros werden geholt …':'Es gibt noch keine eigene Kostenberechnung mit BGF. Bitte einen Kennwert eintragen.')+'</p>'+wahlen);
  const max=Math.max(...k.zeilen.map(z=>z.bis)),bar=z=>'<i class="mb-bar"><b style="left:'+(z.von/max*100).toFixed(1)+'%;width:'+Math.max(1,(z.bis-z.von)/max*100).toFixed(1)+'%"></b><u style="left:'+(z.mitte/max*100).toFixed(1)+'%"></u></i>',ust=1.19;
  t+=karte('Kostenrahmen nach DIN 276','<ul class="mb-kg">'+k.zeilen.map(z=>{const r='<span class="nr">'+esc(z.kg)+'</span><span>'+esc(z.name)+(z.quelle==='Annahme'?' <small>Annahme</small>':'')+'</span>'+bar(z)+'<b>'+de(C.sagen(z.mitte*ust))+' €</b>';return z.kinder?.length?'<li><details data-auf="kg'+z.kg+'"><summary>'+r+'</summary><ul>'+z.kinder.map(c=>'<li><span class="nr">'+c.kg+'</span><span>'+esc(c.name)+'</span><b>'+de(C.sagen(c.mitte*ust))+' €</b></li>').join('')+'</ul></details></li>':'<li><div>'+r+'</div></li>'}).join('')+'</ul><dl class="mb-zahlen"><div><dt>Gesamt, brutto</dt><dd>'+de(C.sagen(k.brutto.mitte))+' €</dd></div><div><dt>Gesamt je m² BGF</dt><dd>'+de(Math.round(k.jeBgf/10)*10)+' €</dd></div><div><dt>Bauwerk je m² BGF, netto</dt><dd>'+de(Math.round(k.bauwerkJeBgf/10)*10)+' €</dd></div><div><dt>Gesamt je m² Nutzfläche</dt><dd>'+de(Math.round(k.brutto.mitte/x.flaechen.nuf/10)*10)+' €</dd></div>'+(k.grundstueck?'<div><dt>Grundstück</dt><dd>'+de(C.sagen(k.grundstueck))+' €</dd></div><div><dt>Mit Grundstück</dt><dd>'+de(C.sagen(k.brutto.mitte+k.grundstueck))+' €</dd></div>':'')+'</dl><p class="meta">'+(a.kennwert?'Mit dem eigenen Kennwert.':'Aus unseren Häusern: '+eigene.map(e=>esc(e.name)+' '+de(Math.round(e.wert/10)*10)+' €/m²'+(e.archiviert?' (abgelegt)':'')).join(', ')+'; KG 300 und 400 je m² BGF, netto.')+' Preisstand '+q+', Baupreisindex Destatis.</p>','<span class="meta">brutto</span>');
  t+='<section class="mb-karte"><details data-auf="annahmen"><summary><h2>Annahmen ändern</h2></summary><div class="mb-innen">'+wahlen+'</div></details></section>';
  const kg=n=>k.zeilen.find(z=>z.kg===n)?.mitte||0,ank=C.anrechenbar(kg('300'),kg('400')),h=C.honorar(ank,{zone:Number(a.zone),satz:Number(a.satz),lph:a.lph});
  if(h)t+=karte('Honorar Gebäude, HOAI 2021','<p class="mb-gross">'+de(Math.round(h.summe/100)*100)+' € <small>netto</small></p><div class="mb-reihe">'+wahl('a.zone','Honorarzone',[[1,'I'],[2,'II'],[3,'III, durchschnittlich'],[4,'IV, überdurchschnittlich'],[5,'V, sehr hoch']],a.zone)+wahl('a.satz','Satz',[[0,'Basissatz'],[.25,'Viertelsatz'],[.5,'Mittelsatz'],[1,'oberer Satz']],a.satz)+'</div><div class="mb-lph">'+h.teile.map(q=>'<button type="button" data-lph="'+q.lph+'" aria-pressed="'+q.an+'" title="'+esc(q.name)+'"><b>'+q.lph+'</b><span>'+q.prozent+' %</span></button>').join('')+'</div><p class="meta">Anrechenbare Kosten '+de(Math.round(ank/1000)*1000)+' €, § 33 und § 35 HOAI. Nur Grundleistungen, ohne Nebenkosten und Umsatzsteuer; das Honorar ist seit 2021 frei vereinbar.</p>');
  const f=x.flaechen,teil=[['Nutzfläche',f.nuf],['Verkehr',f.vf],['Technik',f.tf],['Konstruktion',f.kgf]];t+=karte('Flächen nach DIN 277','<div class="mb-stapel">'+teil.map(([n,w],i)=>'<i class="t'+i+'" style="flex:'+w.toFixed(1)+'" title="'+n+'"></i>').join('')+'</div><dl class="mb-zahlen">'+teil.map(([n,w],i)=>'<div><dt><i class="mb-punkt t'+i+'"></i>'+n+'</dt><dd>'+BL.ca(w)+' m² <small>'+Math.round(w/f.bgf*100)+' %</small></dd></div>').join('')+'</dl><p class="meta">Aus den Maßen gerechnet: 42 cm Außenwand, je Geschoss eine Treppe. Rauminhalt '+BL.ca(x.k.bri)+' m³.</p>','<span class="meta">'+BL.ca(f.bgf)+' m² BGF</span>');
  return t;
}
// ---------- Zeit ----------
function tafelZeit(){
  const x=zahlen();if(!x?.zeit)return karte('Zeit','<p class="meta">Sobald ein Haus steht, rechnet die Zeit mit.</p>');const zt=x.zeit,tag=t=>new Date(t+'T12:00:00Z').toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'}),nach=p=>zt.teile.find(t=>t.phase===p),meil=[['Bauantrag',nach('LPH4')?.ab?(d=>new Date(Date.parse(d)+4*6048e5).toISOString().slice(0,10))(nach('LPH4').ab):''],['Baubeginn',nach('LPH8')?.ab],['Übergabe',zt.teile.at(-1).bis]].filter(m=>m[1]);
  return karte('Bis zur Übergabe','<p class="mb-gross">'+de(Math.round(zt.wochen/4.345))+' Monate <small>bis '+monat(zt.teile.at(-1).bis)+'</small></p><div class="mb-gantt">'+zt.teile.map(t=>'<div><span>'+esc(t.name)+'</span><i><b style="margin-left:'+(t.von/zt.wochen*100).toFixed(2)+'%;width:'+Math.max(1.2,t.wochen/zt.wochen*100).toFixed(2)+'%"></b></i><small>'+t.wochen+' Wochen, ab '+tag(t.ab)+(t.annahme?', angenommen':'')+'</small></div>').join('')+'</div><dl class="mb-zahlen">'+meil.map(([n,d])=>'<div><dt>'+n+'</dt><dd>'+tag(d)+'</dd></div>').join('')+'</dl><div class="mb-reihe">'+feld('a.start','Beginn der Planung',x.a.start||zt.teile[0].ab,{art:'date'})+'</div><p class="meta">Planung nach den Muster-Terminplänen des Büros. Bauantrag mit 4 Wochen, Behörde mit 12'+(x.schlecht.some(q=>q.befreiung)?', Befreiung mit 4 weiteren':'')+' angenommen. Die Bauzeit folgt der Fläche.</p>');
}
// ---------- Umgebung ----------
function tafelUmgebung(){
  const u=st.umgebung;if(!u?.punkte?.length)return karte('Umgebung','<p class="meta">Hochwasser, Starkregen, Boden, Lärm, Schutzgebiete und Nachbarschaft für dieses Grundstück.</p>'+(st.ort?knopf('Abfragen','data-umgebung','btn btn-primary'):''));const N={achtung:'beachten',info:'gut zu wissen',ruhig:'unauffällig',fehlt:'nicht abgefragt'},v=aktive(),so=v?sonnenTafel(v):'';
  return karte('Umgebung','<ul class="mb-umg">'+u.punkte.map(p=>'<li class="'+p.stand+'"><header><h3>'+esc(p.titel)+'</h3><i>'+N[p.stand]+'</i></header><p>'+esc(p.satz)+'</p>'+(p.werte?.length?'<dl>'+p.werte.map(w=>'<div><dt>'+esc(w[0])+'</dt><dd>'+esc(w[1])+'</dd></div>').join('')+'</dl>':'')+'<footer><small>'+esc(p.quelle)+'</small>'+(p.karte?knopf(ueber&&ueber.key===p.key?'Aus dem Modell nehmen':'Im Modell zeigen','data-karte="'+p.key+'"','btn btn-quiet mb-klein'):'')+'</footer></li>').join('')+'</ul><div class="mb-reihe">'+knopf('Neu abfragen','data-umgebung','btn btn-quiet')+'</div>')+so;
}
function sonnenTafel(v){
  const {feld:F}=rechne(),G=regelnVoll(),k=K.kennzahlen(v.haeuser,F,G);return karte('Sonne auf den Fassaden','<table class="mb-kw"><thead><tr><th></th><th>Seite</th><th>21. März</th></tr></thead><tbody>'+k.haeuser.map((h,i)=>(h.seiten||[]).map((q,j)=>'<tr><td>'+(j?'':esc(v.haeuser[i].name||'Haus '+(i+1)))+'</td><td>'+K.richtungsName(q.richtung)+'</td><td>'+de(q.stunden,1)+' h</td></tr>').join('')).join('')+'</tbody></table><p class="meta">Stunden Sonne vor dem Erdgeschoss, mit den Schatten der Nachbarhäuser. DIN EN 17037 nennt 1,5 Stunden als Mindestmaß für einen Wohnraum.</p>');
}
// ---------- Projekt: was die Studie für die LPH 1 und 2 schon trägt, und was daraus ins Projekt geht ----------
let imProjekt=null;const PLANNER=['./app/planner-terminplan-sync.js?v=office2','./app/planner-bibliothek.js?v=office4','./app/planner-bibliothek-dialog.js?v=office8'],LISTEN=['./projektdokumente-kern.js?v=office18','./projektdokumente-vorlagen.js?v=office4'];
const lade=async l=>{for(const src of l)if(!document.querySelector('script[src="'+src+'"]'))await new Promise((ok,nein)=>{const x=document.createElement('script');x.src=src;x.onload=ok;x.onerror=()=>{x.remove();nein(Error('Eine Datei des Office ließ sich nicht laden.'))};document.head.append(x)})};
const auswertung=()=>{const x=zahlen(),{feld:F}=rechne();return P.auswerten({st,titel:studie?.titel,feld:F,regeln:regelnVoll(),haeuser:haeuser(),k:x?.k||null,p:x?.p||[],we:x?.we||0,kosten:x?.kosten||null,zeit:x?.zeit||null,angaben,text:window.TBA_PROJEKTANGABEN?.text,groesste:st.ergebnis?.groesste||0,nachbarn:st.flaechen.filter(f=>f.art==='nachbar').length,zweifel:K.zweifel(st),fehlt:K.fehlendeUnterlagen(st)})};
async function holeImProjekt(){
  const [d,k]=await Promise.all([sb.from('office_projektdokumente').select('id,art').eq('project_id',PROJEKT).in('art',['klaerungsliste','fachplanerbedarf']),sb.from('isabella_tasks').select('id,client_key,checklist,completed_at,updated_at').eq('project_id',PROJEKT).like('client_key','lph2-bibliothek:%').limit(80)]),docs=muss(d)||[];
  return {docs,karten:muss(k)||[],zeilen:docs.length?muss(await sb.from('office_projektdokument_zeilen').select('id,dokument_id,daten,server_revision').in('dokument_id',docs.map(x=>x.id)).limit(1000))||[]:[]};
}
const inListe=(i,art)=>{const d=i.docs?.find(x=>x.art===art);return d?i.zeilen.filter(z=>z.dokument_id===d.id):[]},zurListe=(art,name)=>'<a class="mb-link" target="_top" href="./projektdokumente.html?projekt='+PROJEKT+'&liste='+art+'">'+name+'</a>';
const belegtOffen=(i,a)=>{const voll=new Set(a.belege.filter(b=>b.voll).map(b=>b.code));return (i.karten||[]).filter(t=>!t.completed_at).flatMap(t=>(t.checklist||[]).filter(c=>voll.has(c.id)&&!c.done&&!c.nicht_gemacht))};
function tafelProjekt(){
  if(!imProjekt){const i=imProjekt={laedt:true};void holeImProjekt().catch(e=>{console.warn('Projekt',e.message);return {fehler:true}}).then(x=>{if(imProjekt===i){imProjekt=x;if(reiter==='projekt')zeige()}})}
  const a=auswertung(),i=imProjekt,geht=!i.laedt&&!i.fehler,warten=i.laedt?'<p class="meta">Das Office sieht nach, was im Projekt schon steht …</p>':'<p class="meta">Listen und Planner des Projekts sind gerade nicht zu erreichen.</p>';let t='';
  t+=karte('Was gewünscht ist und was geht',a.ziele.length?'<ul class="mb-ziele">'+a.ziele.map(z=>'<li class="'+z.stand+'">'+esc(z.satz)+'</li>').join('')+'</ul>':'<p class="meta">Stehen Fläche, Wohnungen oder Kostenvorgabe in den Angaben zum Projekt, vergleicht das Office sie hier mit dem Entwurf.</p>','<a class="mb-link" target="_top" href="./projektbeginn.html?projekt='+PROJEKT+'">Angaben</a>');
  const kl=P.klaerungsZeilen(a.fragen,{heute:heute()},inListe(i,'klaerungsliste').map(z=>z.daten));
  t+=karte('Für das Gespräch mit der Gemeinde',a.fragen.length?'<ol class="mb-fragen">'+a.fragen.map(f=>'<li>'+esc(f.frage)+(f.fundstelle?' <small>'+esc(f.fundstelle)+'</small>':'')+'</li>').join('')+'</ol>'+(!geht?warten:kl.length?'<div class="mb-reihe">'+knopf('In die Klärungsliste','data-in="klaerung"')+'</div>':'<p class="meta">Steht im Projekt in der '+zurListe('klaerungsliste','Klärungsliste')+'.</p>'):'<p class="meta">Aus dem Baurecht ist keine Frage offen.</p>',a.fragen.length?'<span class="meta">'+plural(a.fragen.length,'eine Frage','Fragen')+'</span>':'');
  const fz=inListe(i,'fachplanerbedarf'),fn=fz.length?fz.filter(z=>P.bedarfZeile(z.daten,a.fachplaner)).length:1;
  if(a.fachplaner.length)t+=karte('Fachplaner','<ul class="mb-fach">'+a.fachplaner.map(f=>'<li><b>'+esc(f.name)+'</b><span>'+esc(f.grund)+'</span>'+(f.noetig==='ja'?'':'<i>zu prüfen</i>')+'</li>').join('')+'</ul>'+(!geht?warten:fn?'<div class="mb-reihe">'+knopf('In die Liste Fachplanerbedarf','data-in="fachplaner"')+'</div>':'<p class="meta">Steht im Projekt in der Liste '+zurListe('fachplanerbedarf','Fachplanerbedarf')+'.</p>'));
  const n=q=>a.leistungen.filter(l=>l.stand===q).length,voll=a.belege.filter(b=>b.voll).length,offen=geht?belegtOffen(i,a).length:0;
  t+=karte('Leistungsphasen 1 und 2',[['1','LPH 1, Grundlagenermittlung'],['2','LPH 2, Vorplanung']].map(([p,name])=>'<h3 class="mb-zwischen">'+name+'</h3><ul class="mb-lp">'+a.leistungen.filter(l=>l.key[0]===p).map(l=>'<li class="'+l.stand+'"><i>'+l.stand+'</i><span><b>'+esc(l.titel)+'</b>'+esc(l.satz)+'</span></li>').join('')+'</ul>').join('')+(!geht?warten:!i.karten.length?'<p>Im Planner gibt es für die LPH 1 und 2 noch keine Karten. Die Studie belegt '+plural(voll,'einen Prüfpunkt','Prüfpunkte')+'.</p><div class="mb-reihe">'+knopf('Karten anlegen, Belegtes abgehakt','data-in="planner"')+'</div>':offen?'<p>Im Planner '+(offen===1?'ist ein Prüfpunkt':'sind '+offen+' Prüfpunkte')+' belegt und noch offen.</p><div class="mb-reihe">'+knopf('Im Planner abhaken','data-in="planner"')+'</div>':'<p class="meta">Was die Studie belegt, ist im Planner abgehakt.</p>'),'<span class="meta">'+[[n('da'),'da'],[n('vorbereitet'),'vorbereitet'],[n('offen'),'offen']].filter(x=>x[0]).map(x=>x[0]+' '+x[1]).join(', ')+'</span>');
  return t;
}
async function dokument(art){const da=imProjekt.docs.find(x=>x.art===art);if(da)return da;const r=muss(await sb.from('office_projektdokumente').insert({project_id:PROJEKT,art,owner_id:ich,meta:{}}).select('id,art').single());imProjekt.docs.push(r);return r}
const INS={
  async klaerung(a){
    const neu=P.klaerungsZeilen(a.fragen,{heute:heute(),titel:'Machbarkeit «'+studie.titel+'»'},inListe(imProjekt,'klaerungsliste').map(z=>z.daten)),d=await dokument('klaerungsliste');
    if(neu.length)muss(await sb.from('office_projektdokument_zeilen').insert(neu.map(daten=>({dokument_id:d.id,daten}))));return plural(neu.length,'Eine Frage steht','Fragen stehen')+' in der Klärungsliste.';
  },
  async fachplaner(a){
    const da=inListe(imProjekt,'fachplanerbedarf');let n=0;
    if(!da.length){await lade(LISTEN);const V=window.TBA_PD_VORLAGEN,D=window.TBA_PROJEKTDOKUMENTE,l=D.mitAngaben('fachplanerbedarf',D.vorlageFuer('fachplanerbedarf',V),angaben.fachplaner?.stand==='offen'?null:angaben.fachplaner?.wert).map(z=>P.bedarfZeile(z,a.fachplaner)||{...z}),d=await dokument('fachplanerbedarf');muss(await sb.from('office_projektdokument_zeilen').insert(l.map(daten=>({dokument_id:d.id,daten}))));n=l.filter(z=>z.erforderlich).length}
    // Nur, was noch leer ist; hat jemand die Zeile inzwischen geändert, bleibt seine.
    else for(const z of da){const neu=P.bedarfZeile(z.daten,a.fachplaner);if(!neu)continue;const r=await sb.from('office_projektdokument_zeilen').update({daten:neu}).eq('id',z.id).eq('server_revision',z.server_revision).select('id');if(muss(r)?.length)n++}
    return plural(n,'Eine Disziplin steht','Disziplinen stehen')+' mit Begründung in der Liste Fachplanerbedarf.';
  },
  async planner(a){
    const tag=heute().split('-').reverse().join('.'),bel=new Map(a.belege.map(b=>[b.code,{done:b.voll,text:'Machbarkeit, '+tag+': '+b.satz}]));
    if(!imProjekt.karten.length){
      await lade(PLANNER);const PB=window.TBA_PLANNER_BIBLIOTHEK,BI=window.TBAPlannerBibliothek,x=await PB.daten({id:PROJEKT}),bib=await PB.bibliothek('LPH2'),plan=x.plaene.find(p=>p.phase==='LPH2')||null,erg=BI.pruefen({bib,muster:x.muster.find(m=>m.phase==='LPH2')?.state||null,plan,vorhanden:x.karten,heute:heute()}),wahl=new Map(erg.karten.filter(k=>k.bedingt).map(k=>[k.code,{weg:true}]));
      const r=await PB.schreiben({projekt:{id:PROJEKT},phase:'LPH2',bib,plan,ergebnis:erg,wahl,buckets:x.buckets,verbinden:false,leitung:x.leitung,belege:bel});return plural(r.zahl,'Eine Karte','Karten')+' der LPH 1 und 2 im Planner, '+plural(a.belege.filter(b=>b.voll).length,'ein Prüfpunkt','Prüfpunkte')+' abgehakt'+(plan?', mit Terminen aus dem Terminplan':'')+'.';
    }
    let n=0;for(const t of imProjekt.karten){if(t.completed_at)continue;let neu=0;const l=(t.checklist||[]).map(c=>{const b=bel.get(c.id);if(!b||c.done||c.nicht_gemacht)return c;if(b.done)neu++;return {...c,done:b.done,beleg:b.text}});if(!neu)continue;const r=await sb.from('isabella_tasks').update({checklist:l,updated_at:new Date().toISOString()}).eq('id',t.id).eq('updated_at',t.updated_at).select('id');if(muss(r)?.length)n+=neu}
    return plural(n,'Ein Prüfpunkt','Prüfpunkte')+' im Planner abgehakt.';
  }
};
async function insProjekt(was,taste){
  if(!INS[was]||!imProjekt||imProjekt.laedt)return;if(taste)taste.disabled=true;
  try{imProjekt=await holeImProjekt();melde(await INS[was](auswertung()))}catch(e){console.error('Ins Projekt',e);melde('Nicht übernommen: '+e.message,{schlecht:true,bleibt:true})}finally{imProjekt=null;zeige()}
}
// ---------- Grundlagen ----------
function tafelGrund(){
  const f=st.flaechen.find(x=>x.id===auswahl),g=st.grundlage,zaehl=a=>st.flaechen.filter(x=>x.art===a).length,o=st.ort;let t='';
  if(o){const fl=st.flaechen.filter(x=>x.art==='grundstueck');t+=karte('Grundstück','<ul class="mb-liste2">'+(fl.map(x=>'<li><b>'+esc(x.name?'Flurstück '+x.name:'Flurstück')+'</b><span>'+de(K.flaeche(x.p))+' m²'+(x.buch&&Math.abs(x.buch-K.flaeche(x.p))>2?', im Buch '+de(x.buch):'')+'</span>'+knopf('Entfernen','data-flst="'+esc(x.flst||x.id)+'"','btn btn-quiet mb-klein')+'</li>').join('')||'<li><span>Noch keins. Im Modell das Flurstück anklicken.</span></li>')+'</ul><p class="meta">Weitere Flurstücke im Modell anklicken.</p>'+(zaehl('grundstueck')>1?haken('g.zusammen','Die Flurstücke gelten zusammen (Baulast oder Vereinigung)',g.zusammen):'')+haken('o.bestand','Bestand auf dem Grundstück bleibt stehen',o.bestandBleibt),'<span class="meta">'+esc(o.gemarkung?'Gemarkung '+o.gemarkung:o.ort)+'</span>')}
  t+=karte('Unterlagen','<ul class="mb-liste2">'+((st.unterlagen||[]).map(u=>{const n=st.festsetzungen.filter(q=>q.quelle?.datei===u.id&&q.stand!=='verworfen').length,plan=st.bild?.file_id===u.id;const offen=u.offen&&u.gelesen!==false,geht=laeuft(),zahl=n?plural(n,'eine Festsetzung','Festsetzungen'):'';return '<li><b>'+esc(u.name)+'</b><span>'+(offen?geht?'wird gelesen …':[zahl,u.offen==='teil'&&n?'nur zum Teil gelesen':'noch nicht gelesen'].filter(Boolean).join(', '):u.gelesen===false?(K.unterlageArt(u.name)==='entwurf'?'Planung, nicht verbindlich':'Überblick, nicht verbindlich'):[plan?'Planzeichnung Seite '+st.bild.seite:'',n?plural(n,'eine Festsetzung','Festsetzungen'):''].filter(Boolean).join(', ')||'keine Festsetzungen')+'</span>'+(u.fremd?'<span class="mb-fremd">Die Zeichnung passt nicht auf dieses Kataster. Ist der Plan von hier?</span>':'')+((u.gelesen===false||offen&&!geht)&&dateien.some(f=>f.id===u.id)?knopf(!offen?'Trotzdem lesen':u.offen==='teil'?'Noch einmal lesen':'Lesen','data-lies="'+u.id+'"','btn btn-quiet mb-klein'):'')+'</li>'}).join('')||'<li><span>Keine Unterlage gelesen.</span></li>')+'</ul>'+(st.einpassung?'<p class="meta">Der Plan liegt auf dem Kataster: '+st.einpassung.treffer+' von '+st.einpassung.von+' Nachbarhäusern passen, im Mittel auf '+de(Math.max(1,Math.round(st.einpassung.rest*100)))+' cm. Maßstab 1:'+de(st.einpassung.massstab)+'.</p>':st.bild?'<p class="meta">Der Plan liegt noch nicht auf dem Kataster. Im Plan zeichnen, was gilt.</p>':'')+'<div class="mb-ablage klein" data-ablage tabindex="0" role="button"><b>Unterlagen hierher ziehen oder auswählen</b></div>'+(passend().some(f=>!(st.unterlagen||[]).some(u=>u.id===f.id))?'<details data-auf="desk"><summary>Vom Desktop des Projekts</summary><div class="mb-dateien">'+passend().filter(f=>!(st.unterlagen||[]).some(u=>u.id===f.id)).slice(0,40).map(f=>'<label class="mb-haken"><input type="checkbox" data-nimm="'+f.id+'"> '+esc(f.name)+'</label>').join('')+'</div>'+knopf('Lesen lassen','data-lies-wahl')+'</details>':''));
  t+=karte('Zeichnen und korrigieren',(f?tafelFlaeche(f):'')+'<div class="mb-arten">'+Object.entries(B.FLAECHE).map(([a,n])=>'<button type="button" class="pill" data-neu-art="'+a+'" aria-pressed="'+(a===wunsch)+'">+ '+n+'</button>').join('')+'</div><ul class="mb-liste">'+st.flaechen.filter(x=>x.von!=='amtlich'||x.art==='grundstueck').map(x=>'<li><button type="button" data-waehle="'+x.id+'"'+(x.id===auswahl?' aria-current="true"':'')+'><i class="mb-farbe '+x.art+'"></i><b>'+esc(x.name||(x.art==='zone'?nameVon(x.id).replace(/^, n/,'N'):'')||B.FLAECHE[x.art])+'</b><span>'+(x.art==='hoehe'?esc(x.z)+' m':de(K.flaeche(x.p))+' m²')+(x.art==='baufenster'&&x.aus?' · bleibt frei':'')+'</span></button></li>').join('')+'</ul><div class="mb-reihe">'+knopf('DXF einlesen …','data-hoch="dxf"')+'</div>');
  t+=karte('Lage und Recht','<div class="mb-reihe">'+wahl('g.land','Bundesland',[...Object.entries(O.LAENDER).sort((a,b)=>a[1].localeCompare(b[1],'de')),['andere','nicht gewählt']],g.land)+feld('g.bezug','Bezugshöhe des B-Plans',num(g.bezug),{einheit:'m ü. NN',hilfe:'Nur bei Höhen «über Straße» oder «über Gelände».'})+'</div>'+(o?'':'<div class="mb-reihe">'+feld('g.nord','Norden im Plan',num(g.nord,1),{einheit:'°',platz:'0'})+feld('g.gelaende','Gelände',num(g.gelaende),{einheit:'m ü. NN'})+'</div>')+(g.land==='BY'?haken('g.gross','Gemeinde über 250.000 Einwohner, die Umgebung hat kleinere Häuser (1 H statt 0,4 H)',g.gross):''));
  if(o)t+='<p class="mb-quellen">'+[o.land==='BW'?O.QUELLE.BW():o.land==='BY'?O.QUELLE.BY():s(o.quelle),O.QUELLE.lod2(),o.osm?O.QUELLE.osm():''].filter(Boolean).map(esc).join('<br>')+'<br>Abgerufen am '+new Date(o.geholt+'T12:00:00').toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'})+'. Ersetzt keinen amtlichen Lageplan.</p>';
  return t;
}
// Ein Rechteck, wie es gezeichnet ist: die erste Ecke bleibt stehen, wenn jemand Maße einträgt.
function kanten(p){if(p.length!==4)return null;const [a,b,c,d]=p,l=Math.hypot(b[0]-a[0],b[1]-a[1]),t=Math.hypot(d[0]-a[0],d[1]-a[1]);if(!l||!t||Math.hypot(b[0]+d[0]-a[0]-c[0],b[1]+d[1]-a[1]-c[1])>.03||Math.abs(((b[0]-a[0])*(d[0]-a[0])+(b[1]-a[1])*(d[1]-a[1]))/(l*t))>.01)return null;return {l,b:t,dreh:Math.atan2(b[1]-a[1],b[0]-a[0])/Math.PI*180,links:(b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0])>0}}
const ausKanten=(a,{l,b,dreh,links})=>{const w=dreh/180*Math.PI,u=[Math.cos(w)*l,Math.sin(w)*l],v=[-Math.sin(w)*b*(links?1:-1),Math.cos(w)*b*(links?1:-1)];return [a,[a[0]+u[0],a[1]+u[1]],[a[0]+u[0]+v[0],a[1]+u[1]+v[1]],[a[0]+v[0],a[1]+v[1]]]};
function tafelFlaeche(f){
  const r=kanten(f.p);return '<div class="mb-gewaehlt"><div class="mb-reihe">'+wahl('f.art','Was ist das?',Object.entries(B.FLAECHE).filter(([a])=>(a==='hoehe')===(f.art==='hoehe')),f.art)+(f.art==='hoehe'?feld('f.z','Höhe',f.z,{einheit:'m ü. NN'}):feld('f.name',f.art==='grundstueck'?'Flurstück':'Name',f.name,{mode:'text'}))+'</div>'+
    (f.art==='baufenster'?'<div class="mb-reihe">'+feld('f.haus','Name des Hauses darauf',f.haus,{mode:'text',platz:'Haus 1'})+'</div>'+haken('f.bebaut','in dieser Studie bebauen',!f.aus):'')+(f.art==='zone'?'<div class="mb-reihe">'+feld('f.gh','Höchste Gebäudehöhe in der Zone',f.gh,{einheit:'m ü. NN'})+'</div>':'')+(f.art==='nachbar'?'<div class="mb-reihe">'+feld('f.h','Oberkante',f.h,{einheit:'m ü. NN'})+'</div>':'')+
    (r?'<div class="mb-reihe">'+feld('f.l','Länge',num(r.l),{einheit:'m'})+feld('f.b','Breite',num(r.b),{einheit:'m'})+feld('f.dreh','Drehung',num(r.dreh,1),{einheit:'°'})+'</div>':'')+'<div class="mb-reihe">'+(f.p.length>2?'<span class="meta">'+de(K.flaeche(f.p),1)+' m²</span>':'')+knopf('Löschen','data-loesche="'+f.id+'"','btn btn-quiet btn-danger')+'</div></div>';
}
function neueFlaeche(f,{bleibt=false}={}){merke();const n=st.flaechen.filter(x=>x.art===f.art).length+1,neu={id:neueId('f'),von:'gezeichnet',name:f.art==='baufenster'?'BF '+n:'',...f};if(f.art==='baufenster'){neu.haus='Haus '+n;neu.hand=true}st.flaechen.push(neu);auswahl=neu.id;geaendert({neu:false});if(!bleibt)zeichnen.werkzeug('auswahl');zeige()}
function loesche(id){if(!st.flaechen.some(f=>f.id===id))return;merke();st.flaechen=st.flaechen.filter(f=>f.id!==id);for(const f of st.festsetzungen)if(f.gilt===id)f.gilt='alle';if(auswahl===id)auswahl='';geaendert();zeigeModell()}
function teilen(a,b){
  const m=[(a[0]+b[0])/2,(a[1]+b[1])/2],l=st.flaechen.filter(f=>f.p.length>2&&K.teile(f.p,a,b)),f=l.find(x=>x.id===auswahl)||l.find(x=>x.art==='grundstueck'&&K.innen(m,x.p))||l.find(x=>K.innen(m,x.p));if(!f)return melde('Die Linie trifft keine Fläche. Bitte zwei Punkte außen neben der Fläche setzen.',{schlecht:true});
  merke();const [x,y]=K.teile(f.p,a,b),n={...f,id:neueId('f'),von:'gezeichnet',name:'',p:y};Object.assign(f,{p:x,von:'gezeichnet'});st.flaechen.splice(st.flaechen.indexOf(f)+1,0,n);auswahl=n.id;geaendert();melde('Geteilt: '+de(K.flaeche(x))+' und '+de(K.flaeche(y))+' m².');
}
function liesDxf(text,name){
  const d=B.dxfLesen(text);if(!d.zuege.length&&!d.punkte.length)return melde('In dieser DXF stehen keine geschlossenen Linienzüge'+(d.fehler?' ('+d.fehler+')':'')+'.',{schlecht:true});
  merke();const alle=[...d.zuege.flatMap(q=>q.p),...d.punkte.map(q=>q.p)],x0=Math.min(...alle.map(p=>p[0])),y0=Math.min(...alle.map(p=>p[1])),x1=Math.max(...alle.map(p=>p[0])),mm=x1-x0>5000?.001:1,leer=!st.flaechen.length&&!st.ort,v=leer?[Math.abs(x0)>1000||Math.abs(y0)>1000?Math.floor(x0*mm):0,Math.abs(x0)>1000||Math.abs(y0)>1000?Math.floor(y0*mm):0]:st.versatz;
  if(leer)st.versatz=v;const lage=p=>[rund3(p[0]*mm-v[0]),rund3(p[1]*mm-v[1])],ohne=new Set();let n=0;
  for(const q of d.zuege.slice(0,300)){const a=B.ebeneAls(q.ebene);if(a==='hoehe')continue;if(!a)ohne.add(q.ebene);const m=st.flaechen.filter(x=>x.art===(a||'nachbar')).length+1;st.flaechen.push({id:neueId('f'),art:a||'nachbar',name:a==='baufenster'?'BF '+m:'',haus:a==='baufenster'?'Haus '+m:'',von:'dxf',ebene:q.ebene,p:q.p.map(lage)});n++}
  for(const q of d.punkte.slice(0,80)){st.flaechen.push({id:neueId('f'),art:'hoehe',name:'',von:'dxf',ebene:q.ebene,z:num(q.z*(mm<1&&q.z>5000?mm:1)),p:[lage(q.p)]});n++}
  sicht='plan';geaendert({neu:false});zeichnen?.einpassen();zeige();melde(n+' Flächen aus «'+name+'» eingelesen.'+(ohne.size?' Nicht erkannt, als Nachbarhaus eingetragen: '+[...ohne].slice(0,4).join(', ')+'.':''),{bleibt:ohne.size>0});
}

// ---------- Sonne ----------
function zeigeSonne(){
  const e=$('[data-sonne-leiste]');e.hidden=!(sonne.an&&sicht==='modell');if(e.hidden)return;const o=K.sonne(sonne.tag,sonne.stunde,st.grundlage.breite),uhr=Math.floor(sonne.stunde)+':'+String(Math.round(sonne.stunde%1*60)).padStart(2,'0');
  if(!e.innerHTML)e.innerHTML='<select class="pb-input" data-stag aria-label="Tag"><option value="80">21. März</option><option value="172">21. Juni</option><option value="266">23. September</option><option value="355">21. Dezember</option></select><input type="range" min="5" max="21" step="0.25" data-sstunde aria-label="Uhrzeit"><output></output>';
  e.querySelector('[data-stag]').value=String(sonne.tag);e.querySelector('[data-sstunde]').value=String(sonne.stunde);e.querySelector('output').textContent=uhr+' Uhr Sonnenzeit, '+(o.hoehe>0?'Sonne '+Math.round(o.hoehe)+'° hoch aus '+K.richtungsName(o.richtung):'die Sonne ist unter dem Horizont');
}

// ---------- Bericht, Ausgaben ----------
function auswahlBlatt(){
  const eigen=st.varianten.map(x=>({key:x.id,name:x.name,x})),vor=(st.ergebnis?.vorschlaege||[]).map((x,i)=>({key:'v'+i,name:'Vorschlag '+(i+1),x})),l=[...eigen,...vor],w=(st.blatt.zeigen||[]).filter(k=>l.some(q=>q.key===k));return {alle:l,zeigen:w.length?w:eigen.length>1?eigen.map(q=>q.key).slice(0,6):l.map(q=>q.key).slice(0,6)};
}
function blattDaten(){
  const {feld:F}=rechne(),G=regelnVoll(),{alle,zeigen}=auswahlBlatt(),jetzt=aktiv?aktiv.art==='variante'?aktiv.id:'v'+aktiv.i:'',keys=[...new Set([...(jetzt&&alle.some(q=>q.key===jetzt)?[jetzt]:[]),...zeigen])].slice(0,6),vs=keys.map(k=>alle.find(q=>q.key===k)).filter(Boolean).map(q=>({key:q.key,name:q.name,haeuser:q.x.haeuser,k:K.kennzahlen(q.x.haeuser,F,G)})).sort((a,b)=>b.k.bgf-a.k.bgf),emp=vs.findIndex(v=>v.key===(st.blatt.empfehlung||jetzt)),i=emp>=0?emp:vs.length?0:-1,an=kriterien().length?kriterien():K.KRITERIEN.slice(0,3),gr=Math.max(st.ergebnis?.groesste||0,...vs.map(v=>v.k.bgf)),b=st.blatt,e=vs[i],x=e?zahlen({haeuser:e.haeuser}):null;
  return {projekt:{nummer:projekt.number,name:projekt.name},datum:new Date().toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'}),titel:studie.titel,state:st,feld:F,regeln:G,varianten:vs,empfehlung:i,text:s(b.text).trim()||BL.begruendung(vs,i,an,i>=0&&gr?vs[i].k.bgf/gr:0),leitsatz:b.leitsatz===false?'':leitsatz,an,groesste:gr,geprueft:st.ergebnis?.geprueft||0,zulaessig:st.ergebnis?.zulaessig||0,zahlen:x,zeit:b.zeit!==false?x?.zeit||null:null,gk:e?P.gebaeudeklasse(e.haeuser,G,F):null,mitKosten:b.mitKosten!==false,umgebung:b.umgebung!==false?st.umgebung?.punkte||[]:[],ort:st.ort,bild:modellBild,karte:lageKarte(),kataster:katasterZeilen(),planKarte:planKarte(),gebaeude:nachbarDaecher(),quellen:st.ort?[st.ort.land==='BW'?O.QUELLE.BW():st.ort.land==='BY'?O.QUELLE.BY():s(st.ort.quelle),O.QUELLE.lod2()].filter(Boolean):[]};
}
let modellBild='';
// Die Lage im Ort: ein Ausschnitt von 800 auf 700 Metern aus der grauen Grundkarte, das Grundstück darin markiert.
const lageKarte=()=>{if(!st.ort)return null;const [x,y]=st.ort.punkt,[X,Y]=welt(st.ort.punkt);return {x:x-400,y:y-350,b:800,h:700,url:O.karte('karte',[X-400,Y-350,X+400,Y+350],1600,1400)}};
async function bericht(){
  if(!aktive())return melde('Erst eine Variante wählen.',{schlecht:true});modellBild='';if(modell&&sicht==='modell')try{const a=auswahl;auswahl='';zeigeVorhaben();modellBild=modell.bild(1500,1000);auswahl=a;zeigeVorhaben()}catch(e){console.warn('Bild',e.message)}
  const d=document.createElement('div');d.className='mb-bericht';d.innerHTML='<header><h2>Bericht</h2><div class="pb-actions">'+knopf('Schließen','data-b-zu','btn')+knopf('Drucken oder als PDF','data-b-druck','btn btn-primary')+'</div></header><div class="mb-bspalten"><div class="mb-blaetter"></div><aside></aside></div>';root.querySelector('.mb-wrap').append(d);document.documentElement.classList.add('mb-offen');zeigeBericht();
}
function zeigeBericht(){
  const d=$('.mb-bericht');if(!d)return;const o=blattDaten(),b=st.blatt,{alle,zeigen}=auswahlBlatt(),e=o.varianten[o.empfehlung];d.querySelector('.mb-blaetter').innerHTML=BL.blaetter(o);
  d.querySelector('.mb-bspalten>aside').innerHTML='<section class="mb-karte"><h2>Im Bericht</h2><ul class="mb-wahl">'+alle.slice(0,12).map(q=>'<li><label class="mb-haken"><input type="checkbox" data-zeige="'+q.key+'"'+(zeigen.includes(q.key)?' checked':'')+'> '+esc(q.name)+'</label>'+(o.varianten.some(v=>v.key===q.key)?'<label class="mb-haken"><input type="radio" name="emp" data-emp="'+q.key+'"'+(e?.key===q.key?' checked':'')+'> empfohlen</label>':'')+'</li>').join('')+'</ul>'+haken('b.mitKosten','Kosten',b.mitKosten!==false)+haken('b.zeit','Zeit',b.zeit!==false)+haken('b.umgebung','Umgebung',b.umgebung!==false)+(leitsatz?haken('b.leitsatz','Leitidee',b.leitsatz!==false):'')+'<label class="mb-feld"><span>Empfehlung in eigenen Worten</span><textarea class="pb-input" data-k="b.text" rows="6" placeholder="'+esc(BL.begruendung(o.varianten,o.empfehlung,o.an,e&&o.groesste?e.k.bgf/o.groesste:0))+'">'+esc(b.text)+'</textarea></label>'+(e?knopf('Fläche in die Angaben zum Projekt','data-angaben'):'')+'</section>';passe();
}
function passe(){const e=$('.mb-blaetter');if(e)e.style.setProperty('--mbb',String(Math.min(1.1,Math.max(.2,e.clientWidth/1587))))}
addEventListener('resize',passe);
function laden(text,name,typ){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:typ}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
const dateiName=e=>[projekt.number,'Machbarkeit',new Date().toISOString().slice(2,10).replace(/-/g,'')].filter(Boolean).join('_').replace(/[^\w.-]+/g,'-')+'.'+e;
async function inAngaben(){
  const d=blattDaten(),e=d.varianten[d.empfehlung];if(!e)return;const alt=angaben.aufgabe?.wert||{},we=e.k.haeuser.reduce((a,h)=>a+h.wohnungen,0),wert={...alt,bgf:Math.round(e.k.bgf/5)*5,einheiten:we};
  const zeilen=[{project_id:PROJEKT,schluessel:'aufgabe',wert,stand:'angenommen',quelle:'person',fundstelle:'Machbarkeit «'+studie.titel+'»'}];if(!angaben.baurecht&&st.festsetzungen.some(f=>f.von==='ki'&&f.stand!=='verworfen'))zeilen.push({project_id:PROJEKT,schluessel:'baurecht',wert:{art:'bplan',name:s(st.festsetzungen.find(f=>f.quelle?.name)?.quelle?.name).replace(/\.pdf$/i,'').slice(0,120)},stand:'belegt',quelle:'person',fundstelle:'Machbarkeit «'+studie.titel+'»'});
  const r=await sb.from('office_projekt_angaben').upsert(zeilen,{onConflict:'project_id,schluessel'}).select('schluessel,wert,stand');if(r.error)return melde('Nicht übernommen: '+r.error.message,{schlecht:true});for(const x of r.data||[])angaben[x.schluessel]=x;melde('In den Angaben zum Projekt: '+de(wert.bgf)+' m² BGF, '+plural(we,'eine Wohnung','Wohnungen')+', als angenommen.');
}

// ---------- Eingaben ----------
function setze(k,w,el){
  const [a,b,c]=k.split('.'),n=z(w);
  if(a==='g'){if(['nord','gelaende','bezug','blick'].includes(b))st.grundlage[b]=n===null?(b==='nord'||b==='gelaende'?0:null):b==='blick'?((n%360)+360)%360:n;else if(b==='land'){st.grundlage.land=w;if(!st.ort)st.grundlage.breite={BW:48.3,BY:48.4}[w]||51}else st.grundlage[b]=!!el.checked;geaendert();return void zeigeModell()}
  if(a==='o'){if(b==='bestand')st.ort.bestandBleibt=el.checked;geaendert();return void zeigeModell()}
  if(a==='a'){const o=annahmen();if(['standard','start'].includes(b))o[b]=w;else o[b]=n;st.annahmen=o;return geaendert()}
  if(a==='an'){const o=annahmen();o.anteil={...o.anteil,[b]:n===null?undefined:n/100};st.annahmen=o;return geaendert()}
  if(a==='f'){const f=st.flaechen.find(x=>x.id===auswahl);if(!f)return;merke();if(['l','b','dreh'].includes(b)&&n!==null){const r=kanten(f.p);if(r)f.p=ausKanten(f.p[0],{...r,[b]:b==='dreh'?n:Math.max(.5,n)})}else if(b==='bebaut'){f.aus=!el.checked;f.hand=true}else if(b==='art'){f.art=w;if(w==='baufenster'&&!f.name){const m=st.flaechen.filter(x=>x.art==='baufenster').length;f.name='BF '+m;f.haus=f.haus||'Haus '+m}}else if(['name','haus'].includes(b))f[b]=w.trim().slice(0,60);else if(['z','gh','h'].includes(b))f[b]=n===null?'':num(n);if(f.von!=='amtlich')f.von='gezeichnet';geaendert();return void zeigeModell()}
  if(a==='v'){const v=st.vorgaben;if(['gg','anbau','gauben','balkone','quer'].includes(b))v[b]=el.checked;else if(b==='first')v.first=w||null;else v[b]=b==='schritt'?Number(w)||1:n===null?(b==='eg'?null:v[b]):n;return geaendert()}
  if(a==='bef'){st.vorgaben.befreiung[b]=Math.max(0,n||0);return geaendert()}
  if(a==='h')return hausWert(Number(b),c,w);
  if(a==='b'){const o=st.blatt;if(b==='text')o.text=w.slice(0,1500);else o[b]=el.checked;geaendert({neu:false});return zeigeBericht()}
}
const eingabe=document.createElement('input');eingabe.type='file';eingabe.hidden=true;document.body.append(eingabe);
async function nimmDateien(l){
  teamNein=false;
  l=[...l].filter(d=>/\.(pdf|png|jpe?g|webp|tiff?)$/i.test(d.name)||/pdf|image/.test(d.type));if(!l.length)return melde('Bitte PDF oder Bilder.',{schlecht:true});
  // Ein TIFF kommt als PDF in den Desktop: So lässt es sich dort auch ansehen.
  for(const [i,d] of l.entries())if(/\.tiff?$/i.test(d.name)||/tiff/.test(d.type)){melde('«'+d.name+'» wird umgewandelt …',{bleibt:true});try{l[i]=new File([await UL.ausTiff(d)],d.name.replace(/\.tiff?$/i,'')+'.pdf',{type:'application/pdf',lastModified:d.lastModified});melde('')}catch(e){melde('«'+d.name+'»: '+e.message,{schlecht:true,bleibt:true});l[i]=null}}l=l.filter(Boolean);if(!l.length)return;
  if(!$('.mb-rechts')){neuDateien.push(...l.filter(d=>!neuDateien.some(x=>x.name===d.name&&x.size===d.size)));return zeigeNeu()}
  try{melde(plural(l.length,'Eine Unterlage wird abgelegt …','Unterlagen werden abgelegt …'),{bleibt:true});const r=[];for(const d of l)r.push(await hochladen(d));melde('');await nachlesen(r)}catch(e){melde('Nicht abgelegt: '+e.message,{schlecht:true,bleibt:true})}
}
// Unterlagen später nachgereicht: lesen, und danach neu suchen.
async function nachlesen(l){
  if(!l.length)return;if(lauf&&!lauf.fertig)return melde('Das Office arbeitet noch. Die Unterlage liegt beim Projekt und lässt sich danach lesen.',{bleibt:true});lauf={z:new Map(LAUF.filter(x=>['plan','regeln','entwurf','umgebung'].includes(x[0])).map(([k,x])=>[k,{t:x,s:'wartet',info:''}])),halt:false,fertig:false};const d=lauf,halt=()=>d.halt||lauf!==d;merke();
  try{const gerechnet=st.flaechen.filter(f=>f.art==='baufenster'&&f.von==='gerechnet').map(f=>f.id);await unterlagen(l,halt);if(halt())return;if(st.flaechen.some(f=>f.art==='baufenster'&&f.von==='erkannt')){st.flaechen=st.flaechen.filter(f=>!gerechnet.includes(f.id));st.festsetzungen=st.festsetzungen.filter(f=>f.von!=='umgebung')}geaendert();stufe('entwurf','laeuft');await suche({leise:true});await umgebung({neu:false});d.fertig=true;zeigeLauf();setTimeout(()=>{if(lauf===d){lauf=null;zeige()}},2600)}catch(e){console.error(e);melde('Unterbrochen: '+e.message,{schlecht:true,bleibt:true})}finally{if(lauf===d&&!d.fertig){lauf=null;zeigeLauf()}geaendert();zeigeModell()}
}
eingabe.onchange=async()=>{const l=[...eingabe.files],zweck=eingabe.dataset.zweck;eingabe.value='';if(!l.length)return;if(zweck==='dxf')return liesDxf(await l[0].text(),l[0].name);await nimmDateien(l)};
for(const [ev,an] of [['dragover',1],['dragleave',0],['drop',0]])root.addEventListener(ev,e=>{const a=e.target.closest?.('[data-ablage]')||(ev!=='dragleave'?$('[data-ablage]'):null);if(!e.dataTransfer?.types?.includes?.('Files'))return;e.preventDefault();a?.classList.toggle('darueber',!!an);if(ev==='drop')void nimmDateien(e.dataTransfer.files)});
const waehleDateien=()=>{eingabe.dataset.zweck='unterlagen';eingabe.multiple=true;eingabe.accept='.pdf,.png,.jpg,.jpeg,.webp,.tif,.tiff';eingabe.click()};
root.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('[data-ablage]')){e.preventDefault();waehleDateien()}if(e.key==='Escape'&&$('.mb-bericht'))schliesseBericht()});
root.addEventListener('input',e=>{if(e.target.dataset.sstunde!==undefined){sonne.stunde=Number(e.target.value);modell?.sonne(sonne.tag,sonne.stunde);zeigeSonne()}});
root.addEventListener('change',e=>{
  if(e.target.matches('[data-tafel] input:not([type=checkbox])'))e.target.defaultValue=e.target.value;
  const t=e.target;if(t.closest('[data-plan]'))return;
  if(t.dataset.stag!==undefined){sonne.tag=Number(t.value);modell?.sonne(sonne.tag,sonne.stunde);return zeigeSonne()}
  if(t.dataset.titel!==undefined){const w=t.value.trim();if(w){studie.titel=w;const x=studien.find(q=>q.id===studie.id);if(x)x.titel=w;dirty=true;void speichern()}return}
  if(t.dataset.studie!==undefined)return void oeffne(t.value);
  const f=t.closest('[data-f]'),r=f&&st.festsetzungen.find(x=>x.id===f.dataset.f);if(r&&t.dataset.fwert!==undefined){r.wert=t.value.trim();r.zahl=['th','gh','grz','gfz','vollgeschosse','wohnungen'].includes(r.art)?z(t.value):null;r.stand='bestaetigt';r.andere='';r.kurz='';geaendert();return void zeigeModell()}if(r&&t.dataset.fgilt!==undefined){r.gilt=t.value;r.giltText='';geaendert();return void zeigeModell()}
  if(t.dataset.vname!==undefined){const v=aktive();if(v&&t.value.trim()){v.name=t.value.trim();geaendert()}return}if(t.dataset.achse!==undefined){achseY=t.value;return zeige()}
  if(t.dataset.zeige!==undefined){const w=new Set(auswahlBlatt().zeigen);t.checked?w.add(t.dataset.zeige):w.delete(t.dataset.zeige);st.blatt.zeigen=[...w].slice(0,6);geaendert({neu:false});return zeigeBericht()}if(t.dataset.emp!==undefined){st.blatt.empfehlung=t.dataset.emp;geaendert({neu:false});return zeigeBericht()}
  if(t.dataset.k&&!t.dataset.k.startsWith('neu.'))setze(t.dataset.k,t.value,t);
});
root.addEventListener('submit',e=>{
  if(e.target.matches('[data-los]')){e.preventDefault();return void los(e.target.adresse.value)}
  const f=e.target.closest('[data-eigen]');if(!f)return;e.preventDefault();const art=f.querySelector('[data-k="neu.art"]').value,w=f.wert.value.trim(),g=f.querySelector('[data-k="neu.gilt"]')?.value||'alle';if(!w)return;st.festsetzungen.push({id:neueId('r'),art,wert:w,zahl:['th','gh','grz','gfz','vollgeschosse','wohnungen'].includes(art)?z(w):null,gilt:g,quelle:{name:'eigene Angabe'},stand:'bestaetigt',von:'person'});geaendert();void zeigeModell();
});
function schliesseBericht(){$('.mb-bericht')?.remove();document.documentElement.classList.remove('mb-offen');zeige()}
root.addEventListener('click',async e=>{
  if(e.target.closest('[data-ablage]')&&!e.target.closest('button'))return waehleDateien();const nr=e.target.closest('.mb-nr');if(nr){aktiv={art:'vorschlag',i:Number(nr.dataset.vorschlag)};auswahl='';zeige();return zeigeVorhaben()}
  const b=e.target.closest('button');if(!b||b.closest('[data-plan]'))return;const d=b.dataset;
  if(d.ort!==undefined){const l=$('[data-treffer]')._l;return ablauf(l[Number(d.ort)])}if(d.neuWeg!==undefined){neuDateien.splice(Number(d.neuWeg),1);return zeigeNeu()}if(d.andere!==undefined)return oeffne(studien.find(x=>x.id!==studie?.id)?.id);if(d.halt!==undefined){if(lauf){lauf.halt=true;lauf=null;if(sucheLaeuft)sucheLaeuft.halt=true;zeigeLauf();zeige()}return}
  if(d.reiter){if(d.reiter==='projekt'&&!imProjekt?.laedt)imProjekt=null;reiter=d.reiter;zeige();if(matchMedia('(max-width:900px)').matches)$('.mb-reiter').scrollIntoView({block:'start'});return}
  if(d.sicht){sicht=d.sicht;zeige();if(sicht==='modell')void zeigeModell();else if(sicht==='plan')zeichnen.einpassen();return}
  if(d.zurueck!==undefined)return zurueck();
  if(d.schalte){if(d.schalte==='luft'){luft=!luft;if(luft&&!amt?.luftbild){melde('Das Luftbild wird geholt …',{bleibt:true});try{amt.luftbild=await bildVon(O.karte('luft_'+st.ort.land,kasten(),2048,2048));melde('')}catch{luft=false;melde('Das Luftbild ist gerade nicht erreichbar.',{schlecht:true})}}}else if(d.schalte==='bplan'){ueber=ueber==='plan'?'':'plan';if(ueber&&!plan)await ladeBild()}else if(d.schalte==='raum')st.raum=st.raum===false;else if(d.schalte==='abst')st.zeigAbstand=st.zeigAbstand===false;else if(d.schalte==='sonne'){sonne.an=!sonne.an;modell?.sonne(sonne.tag,sonne.stunde)}zeige();return void zeigeModell()}
  if(d.karte){const p=st.umgebung?.punkte.find(x=>x.key===d.karte);if(ueber&&ueber.key===d.karte)ueber='';else try{ueber={key:d.karte,bild:await bildVon(U.kartenBild(p.karte,kasten(),1400))}}catch{return melde('Diese Karte ist gerade nicht erreichbar.',{schlecht:true})}zeige();return void zeigeModell()}
  if(d.in!==undefined)return void insProjekt(d.in,b);
  if(d.umgebung!==undefined){melde('Die Dienste werden gefragt …',{bleibt:true});await umgebung();geaendert();return melde('')}
  if(d.flst)return wechsleFlst(d.flst);if(d.nurdiese!==undefined){st.ort.nurDiese=true;return geaendert()}if(d.dazu){for(const id of d.dazu==='alle'?weitere().map(x=>x.f.id):[d.dazu])await wechsleFlst(id,false);return void suche()}// «Lesen» macht mit allem weiter, was noch offen ist; «Trotzdem lesen» und «Noch einmal lesen» meinen die eine Unterlage.
  if(d.liesAlt!==undefined)return nachlesen(alteLesung().map(u=>dateien.find(f=>f.id===u.id)));
  if(d.lies){const u=(st.unterlagen||[]).find(x=>x.id===d.lies),l=u?.offen===true?new Set(st.unterlagen.filter(x=>x.offen===true).map(x=>x.id)):new Set([d.lies]);return nachlesen(dateien.filter(f=>l.has(f.id)))}if(d.liesWahl!==undefined)return nachlesen([...root.querySelectorAll('[data-nimm]:checked')].map(x=>dateien.find(f=>f.id===x.dataset.nimm)).filter(Boolean));
  if(d.werkzeug){sicht='plan';zeige();return zeichnen.werkzeug(d.werkzeug)}if(d.neuArt){sicht='plan';wunsch=d.neuArt==='hoehe'?'':d.neuArt;zeige();return zeichnen.werkzeug(d.neuArt==='hoehe'?'hoehe':['baufenster','zone','nachbar'].includes(d.neuArt)?'rechteck':'vieleck',{art:d.neuArt})}
  if(d.waehle){wunsch='';auswahl=auswahl===d.waehle?'':d.waehle;sicht='plan';zeichnen.werkzeug('auswahl');return zeige()}if(d.loesche)return loesche(d.loesche);if(d.hoch==='dxf'){eingabe.dataset.zweck='dxf';eingabe.multiple=false;eingabe.accept='.dxf';return eingabe.click()}
  const f=b.closest('[data-f]'),r=f&&st.festsetzungen.find(x=>x.id===f.dataset.f);if(r&&d.stelle!==undefined)return stelle(r);if(r&&d.stimmt!==undefined){if(r.gilt==='?')return melde('Bitte zuerst zuordnen, für welches Baufenster das gilt.',{schlecht:true});r.stand='bestaetigt';return geaendert()}if(r&&d.giltNicht!==undefined){if(r.von==='person')st.festsetzungen=st.festsetzungen.filter(x=>x!==r);else r.stand='verworfen';geaendert();return void zeigeModell()}if(d.wieder!==undefined){for(const x of st.festsetzungen)if(x.stand==='verworfen')x.stand='gelesen';return geaendert()}
  if(d.wichtig){st.wichtig[d.wichtig]=Number(d.n);return geaendert()}if(d.suche!==undefined)return suche();
  if(d.vorschlag!==undefined){aktiv={art:'vorschlag',i:Number(d.vorschlag)};auswahl='';zeige();return zeigeVorhaben()}if(d.variante){aktiv={art:'variante',id:d.variante};auswahl='';zeige();return zeigeVorhaben()}
  if(d.hw){const [i,k]=d.hw.split('.');return hausWert(Number(i),k,d.w)}if(d.best!==undefined)return setzeBest(Number(d.best));
  if(d.planNimm){const [i,j]=d.planNimm.split('.').map(Number),p=st.planfund?.plaene[i],x=p?.dokumente[j];if(x)return nimmPlan(x,p.name);return}if(d.netzNimm!==undefined){const x=st.planfund?.netz?.gefunden[Number(d.netzNimm)];if(x)return nimmPlan(x,x.titel);return}
  if(d.planNetz!==undefined){b.disabled=true;melde('Das Office sucht auf den Seiten der Gemeinde …',{bleibt:true});return sucheImNetz(st.planfund?.plaene.find(p=>p.stand==='inkraft')||null).then(async l=>{melde('');if(l.length){const d0=st.planfund.netz.gefunden.find(x=>x.abgelegt);if(d0)return nachlesen(l)}zeige();void speichern()})}
  const dran=['querV','querWeg','gaubenV','gaubenWeg','balkonV','balkonWeg'].find(k=>d[k]!==undefined);if(dran){const v=zurVariante(),h=v?.haeuser[Number(d[dran])],G=regelnVoll(),{feld:F}=rechne();if(!h)return;if(dran==='querWeg')h.quer=[];else if(dran==='querV'){const l=querNeu(v,h);if(l.length)Object.assign(h,K.raeumeQuer({...h,quer:l}));else melde('Hier bringt kein Querhaus mehr Fläche, ohne Baufenster, Abstandsflächen oder das Maß der Nutzung zu überschreiten.',{bleibt:true})}else if(dran==='gaubenWeg')h.gauben=[];else if(dran==='balkonWeg')h.balkone=[];else if(dran==='gaubenV'){const o={halt:haltMit(h,G)};h.gauben=K.gaubenVorschlag(h,G,o);if(!h.gauben.length)melde(K.gaubenGrund({...h,gauben:[]},G,o),{bleibt:true})}else{h.balkone=K.balkonVorschlag(h,G,F,F.baufenster.find(b=>b.id===h.bf));if(!h.balkone.length)melde(G.balkone?.erlaubt===false?'Balkone sind hier nicht zulässig.':'Hier passt kein Balkon, ohne die Abstandsflächen oder die Baugrenze zu überschreiten.',{bleibt:true})}geaendert();return zeigeModell()}
  if(d.doppelt!==undefined){const v=aktive();if(!v)return;merke();const n={...JSON.parse(JSON.stringify(v)),id:neueId('v'),name:(v.name+' B').slice(0,60)};st.varianten.push(n);aktiv={art:'variante',id:n.id};return geaendert()}if(d.vweg!==undefined){merke();st.varianten=st.varianten.filter(x=>x.id!==aktiv.id);aktiv=st.ergebnis?.vorschlaege?.length?{art:'vorschlag',i:empfohlen()}:null;geaendert();return zeigeVorhaben()}
  if(d.hochWie!==undefined){const v=zurVariante(),h=v?.haeuser[Number(d.hochWie)],{feld:F,regeln:G}=rechne(),bf=F.baufenster.find(q=>q.id===h?.bf);if(!h||!bf)return;nachGelaende(h);const t=K.hoechsteTraufe(h,bf,F,G);if(t===null)melde('An dieser Stelle passt das Haus nicht: die Abstandsfläche reicht über die Grenze.',{schlecht:true});else{h.traufe=Math.floor(t*100)/100;richteBalkone(h,bf)}geaendert();return zeigeVorhaben()}
  if(d.lph){const o=annahmen(),n=Number(d.lph);o.lph=o.lph.includes(n)?o.lph.filter(x=>x!==n):[...o.lph,n].sort();st.annahmen=o;return geaendert()}
  if(d.bericht!==undefined)return bericht();if(d.bZu!==undefined)return schliesseBericht();if(d.bDruck!==undefined){await speichern();document.documentElement.classList.add('mb-druckt');window.print();document.documentElement.classList.remove('mb-druckt');return}
  if(d.dxf!==undefined||d.ifc!==undefined){const v=aktive();if(!v)return melde('Erst eine Variante wählen.',{schlecht:true});const o={flaechen:st.flaechen,haeuser:v.haeuser,feld:rechne().feld,regeln:regelnVoll(),versatz:st.versatz};return d.dxf!==undefined?laden(B.dxf(o),dateiName('dxf'),'application/dxf'):laden(B.ifc({...o,name:projekt.name,nummer:projekt.number}),dateiName('ifc'),'application/x-step')}
  // Häuser von Hand auf dem Lageplan: Das Skizzenbuch nimmt die Studie als Unterlage; was dort gut ist, kommt als Variante zurück.
  if(d.skizzieren!==undefined){if(!st.flaechen.some(f=>['grundstueck','baufenster'].includes(f.art)))return melde('Dazu braucht die Studie ein Grundstück oder ein Baufenster.',{schlecht:true});if(!await speichern()&&dirty)return;if(IM_REITER)window.parent.postMessage({tbaOfficeTool:'oeffnen',kind:'skizzen',lageplan:studie.id},location.origin);else location.href='./skizzenbuch.html?'+new URLSearchParams({projekt:PROJEKT,lageplan:studie.id});return}
  if(d.angaben!==undefined)return inAngaben();if(d.neuLaden!==undefined){dirty=false;return oeffne(studie.id)}
  if(d.studieNeu!==undefined){await speichern();studie=null;st=K.LEER();amt=null;modell?.schliesse();modell=null;return beginn()}
});
/* Kommt die Seite wieder in den Blick und die Studie ist inzwischen weiter (eine Variante aus dem Skizzenbuch, eine Kollegin), holt sie den neuen
   Stand, solange hier nichts offen ist, und zeigt, was dazugekommen ist. */
let warZu=false;async function frischHolen(){
  if(!studie||dirty||speichert||laeuft())return;const {data}=await sb.from('office_machbarkeiten').select('server_revision').eq('id',studie.id).maybeSingle();if(!data||!studie||dirty||speichert||data.server_revision===studie.server_revision)return;
  const da=new Set(st.varianten.map(v=>v.id));await oeffne(studie.id);const neu=st.varianten.filter(v=>!da.has(v.id)).at(-1);if(neu){aktiv={art:'variante',id:neu.id};zeige();zeigeVorhaben();melde('Neu aus dem Skizzenbuch: '+neu.name)}
}
new ResizeObserver(()=>{const da=root.offsetWidth>0;if(da&&warZu)void frischHolen().catch(e=>console.warn('Neuer Stand',e.message));warZu=!da}).observe(root);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')void frischHolen().catch(()=>{})});
// arbeitet/zuEnde: Verlässt jemand das Projekt, während das Office sucht und liest, bringt der Rahmen es verborgen zu Ende (app/work.js).
window.TBA_OFFICE_TOOL=Object.freeze({kind:'machbarkeit',revision:()=>studie?.server_revision||0,pending:()=>dirty||!!speichert,flush:()=>speichern(),arbeitet:()=>laeuft(),zuEnde:async()=>{while(laeuft())await new Promise(ok=>setTimeout(ok,500));await speichern()}});
addEventListener('beforeunload',e=>{if(laeuft()){e.preventDefault();e.returnValue=''}});
void start();
})();
