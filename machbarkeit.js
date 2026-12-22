/* TBA Office · Machbarkeit (22.12.2026, Claude; Edgar Martínez: «lo que ya hablamos de bauplaner.studio pero obvio con el estilo y
   diseño que ya tenemos en Office … diez veces mejor»). Vier Schritte: Grundstück zeichnen, Festsetzungen lesen lassen und Zeile für
   Zeile bestätigen, Varianten nach dem suchen, was zählt, und die Blätter für den Bauherrn. Links die Zeichnung, rechts der Schritt.
   Rechnen: machbarkeit-kern.js, Zeichnen: machbarkeit-bild.js und machbarkeit-zeichnen.js, Unterlagen: machbarkeit-unterlage.js mit
   machbarkeit-erkennen.js, Blätter: machbarkeit-blatt.js.
   Gespeichert wird in office_machbarkeiten (RLS: Projektteam), mit Revision. */
(()=>{
'use strict';
const K=window.TBA_MACHBARKEIT,B=window.TBA_MB_BILD,BL=window.TBA_MB_BLATT,A=window.TBA_PROJEKTANGABEN,sb=window.MINDS_SUPABASE,root=document.getElementById('mb');
const params=new URLSearchParams(location.search),UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,PROJEKT=UUID.test(params.get('projekt')||'')?params.get('projekt'):null,IM_REITER=window.self!==window.top&&window.name!=='tba-werkzeug',inApp=!!window.WINDOW_NATIVE?.available;
const s=v=>v===null||v===undefined?'':String(v),esc=B.esc,$=q=>root.querySelector(q),de=(n,k=0)=>Number(n).toLocaleString('de-DE',{minimumFractionDigits:k,maximumFractionDigits:k}),z=K.zahlVon,BUCKET='minds-work',UL=window.TBA_MB_UNTERLAGE;
const neueId=v=>v+Math.random().toString(36).slice(2,9),heute=()=>new Date().toISOString().slice(0,10),knopf=(t,a,k='btn')=>'<button type="button" class="'+k+'" '+a+'>'+t+'</button>';
const SCHRITTE=[['grund','Grundstück'],['regeln','Festsetzungen'],['varianten','Varianten'],['blatt','Blatt']],STUFEN=['egal','etwas','wichtig','sehr wichtig'];
const safeName=n=>s(n||'datei').normalize('NFKD').replace(/[^a-zA-Z0-9._-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,120)||'datei',muss=r=>{if(r?.error)throw Error(r.error.message||s(r.error));return r?.data};
let ich='',projekt=null,leitsatz='',angaben={},dateien=[],studien=[],studie=null,st=K.LEER(),schritt='grund',auswahl='',aktiv=null,verlauf=[],zeichnen=null,R=null,dirty=false,uhr=0,speichert=null,sucheLaeuft=null,liest=null,erkennt=false,wunsch='',muster=[],eigeneKosten=null;

function fehler(t){root.innerHTML='<div class="pb-wrap">'+zurueckLink()+'<div class="pb-banner warn">'+esc(t)+'</div></div>'}
const zurueckLink=()=>IM_REITER?'':'<a class="pb-back" href="'+(PROJEKT?'./app/#section=work&project='+PROJEKT:'./app/#section=tools')+'">‹ '+(PROJEKT?'Zum Projekt':'Werkzeuge')+'</a>';
let meldeUhr=0;function melde(t,{schlecht=false,bleibt=false}={}){const e=$('[data-melde]');if(!e)return;clearTimeout(meldeUhr);e.classList.toggle('schlecht',schlecht);e.textContent=t;if(t&&!bleibt)meldeUhr=setTimeout(()=>{if(e.isConnected)e.textContent=''},schlecht?12000:3200)}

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
    if(!(mi.data.role==='admin'||projekt.projektleiter_id===ich||te.data?.length))return fehler('Die Machbarkeit sieht das Projektteam. Die Projektleitung nimmt Sie ins Team auf.');
    if(mb.error)return fehler('Die Machbarkeit ist gerade nicht erreichbar. Bitte noch einmal öffnen.');
    studien=mb.data||[];dateien=da.data||[];angaben=Object.fromEntries((an.data||[]).map(a=>[a.schluessel,a]));leitsatz=s(li.data?.satz).trim();muster=mu.data||[];
    const w=params.get('studie');if(studien.length)await oeffne(studien.find(x=>x.id===w)?.id||studien[0].id);else beginn();
  }catch(e){console.error('Machbarkeit',e);fehler(e?.message||'Die Machbarkeit ist nicht erreichbar.')}
}
async function waehleProjekt(ich0){
  const p=muss(await sb.from('office_projects').select('id,number,name,status,projektleiter_id').eq('status','aktiv').order('number').limit(200))||[],t=new Set((muss(await sb.from('office_project_members').select('project_id').eq('user_id',ich).limit(200))||[]).map(x=>x.project_id)),l=p.filter(x=>ich0.role==='admin'||x.projektleiter_id===ich||t.has(x.id));
  root.innerHTML='<div class="pb-wrap">'+zurueckLink()+'<header class="pb-head"><div class="pb-head-text"><p class="kicker">Werkzeuge · Entwurf</p><h1>Machbarkeit</h1><p class="pb-intro">Was passt auf dieses Grundstück? Die Studie gehört zu einem Projekt.</p></div></header><ul class="mb-projekte">'+(l.map(x=>'<li><a href="?projekt='+x.id+'"><b>'+esc(x.name)+'</b><span>'+esc(x.number)+'</span></a></li>').join('')||'<li><span>Noch kein Projekt.</span></li>')+'</ul></div>';
}
function beginn(){
  root.innerHTML='<div class="pb-wrap">'+zurueckLink()+'<section class="mb-karte mb-beginn"><h1>Was passt auf dieses Grundstück?</h1><ol><li><b>Grundstück.</b> Lageplan unterlegen, Grenzen und Baufenster nachzeichnen, oder als DXF einlesen.</li><li><b>Festsetzungen.</b> Das Office liest Bebauungsplan und Satzung und nennt jede Stelle; gerechnet wird, was Sie bestätigen.</li><li><b>Varianten.</b> Es sucht unter Tausenden die besten für das, was hier zählt: Fläche, Blick, Licht, Sonne, Garten.</li><li><b>Blatt.</b> A3 zum Mitnehmen, dazu DXF und IFC für Archicad.</li></ol><form data-neu><label>Titel<input class="pb-input" name="titel" maxlength="120" required value="Machbarkeit '+esc(projekt.name)+'"></label>'+knopf('Beginnen','data-los','btn btn-primary').replace('type="button"','')+'</form><p class="mb-melde" data-melde role="status"></p></section></div>';
  $('[data-neu]').onsubmit=async e=>{e.preventDefault();const t=e.target.titel.value.trim();if(t)await anlegen(t)};
}
async function anlegen(titel){
  const l=K.LEER(),o=angaben.ort?.wert;if(o?.land)l.grundlage.land=['BW','BY'].includes(o.land)?o.land:'andere';if(l.grundlage.land==='BW')l.grundlage.breite=48.3;
  try{const r=muss(await sb.from('office_machbarkeiten').insert({project_id:PROJEKT,titel,state:l}).select('id,titel,updated_at').single());studien=[r,...studien];void sb.from('office_project_abschnitte').upsert({project_id:PROJEKT,abschnitt:'machbarkeit',created_by:ich},{onConflict:'project_id,abschnitt',ignoreDuplicates:true}).then(x=>{if(x.error)console.warn('Reiter',x.error.message)});await oeffne(r.id)}catch(e){melde('Nicht angelegt: '+e.message,{schlecht:true})}
}
async function oeffne(id){
  await speichern();const r=muss(await sb.from('office_machbarkeiten').select('id,titel,state,server_revision').eq('id',id).maybeSingle());if(!r)return fehler('Diese Studie gibt es nicht mehr.');
  studie=r;st=K.normal(r.state);verlauf=[];auswahl='';aktiv=null;R=null;schritt=st.flaechen.length?st.varianten.length||st.ergebnis?'varianten':st.festsetzungen.length?'regeln':'grund':'grund';if(st.ergebnis?.vorschlaege?.length)aktiv={art:'vorschlag',i:0};rahmen();void ladeBild();
}
const rechne=()=>R||(R=K.feldAus(st));
function geaendert({neu=true}={}){R=null;dirty=true;clearTimeout(uhr);uhr=setTimeout(()=>void speichern(),900);if(neu)zeige()}
async function speichern(){
  clearTimeout(uhr);if(speichert)await speichert;if(!dirty||!studie)return true;dirty=false;const id=studie.id;
  speichert=(async()=>{try{const r=await sb.from('office_machbarkeiten').update({state:st,titel:studie.titel}).eq('id',id).eq('server_revision',studie.server_revision).select('server_revision');if(r.error)throw Error(r.error.message);
    if(!r.data?.length){const e=$('[data-melde]');if(e){e.classList.add('schlecht');e.innerHTML='Jemand hat diese Studie inzwischen geändert. '+knopf('Neuen Stand laden','data-neu-laden','btn btn-quiet')}return false}
    studie.server_revision=r.data[0].server_revision;const e=$('[data-stand]');if(e)e.textContent='Gespeichert';return true}catch(e){dirty=true;melde('Nicht gespeichert: '+e.message,{schlecht:true});return false}})();const g=await speichert;speichert=null;return g;
}
addEventListener('pagehide',()=>void speichern());document.addEventListener('visibilitychange',()=>{if(document.hidden)void speichern()});
const merke=()=>{verlauf.push(JSON.stringify({flaechen:st.flaechen,grundlage:st.grundlage,bild:st.bild,varianten:st.varianten}));if(verlauf.length>60)verlauf.shift()};
function zurueck(){const v=verlauf.pop();if(!v)return;Object.assign(st,JSON.parse(v));auswahl='';if(aktiv?.art==='variante'&&!st.varianten.some(x=>x.id===aktiv.id))aktiv=null;geaendert()}

// ---------- Rahmen ----------
function rahmen(){
  root.innerHTML='<div class="pb-wrap mb-wrap">'+zurueckLink()+'<header class="mb-kopf"><div><p class="kicker">Machbarkeit</p><h1 class="mb-titel"><input data-titel aria-label="Titel der Studie" maxlength="120" value="'+esc(studie.titel)+'"></h1></div><div class="pb-actions"><span class="meta" data-stand></span>'+(studien.length>1?'<select class="pb-input" data-studie aria-label="Studie">'+studien.map(x=>'<option value="'+x.id+'"'+(x.id===studie.id?' selected':'')+'>'+esc(x.titel)+'</option>').join('')+'</select>':'')+knopf('Neue Studie','data-studie-neu')+knopf('Archivieren','data-archiv','btn btn-quiet')+'</div></header>'+
    '<nav class="mb-schritte" aria-label="Schritte"></nav><p class="mb-melde" data-melde role="status"></p><div class="mb-spalten"><div class="mb-links"><section class="mb-karte mb-zeichnung"></section><div class="mb-vleiste" hidden></div><div class="mb-blaetter" hidden></div></div><div class="mb-rechts"></div></div></div>';
  zeichnen=window.TBA_MB_ZEICHNEN.einrichten($('.mb-zeichnung'),{
    stand:()=>st,feld:()=>rechne().feld,regeln:()=>rechne().regeln,haeuser,abstand:()=>schritt!=='grund'&&schritt!=='regeln',auswahl:()=>auswahl,zeichnen:()=>schritt==='grund',kannZurueck:()=>verlauf.length>0,zurueck,
    // Was gezeichnet wird: die Art, die rechts gewählt ist, sonst die der gewählten Fläche.
    beginne:w=>{const a=st.flaechen.find(f=>f.id===auswahl)?.art;zeichnen.werkzeug(w,{art:w==='hoehe'?'hoehe':wunsch||(a&&a!=='hoehe'?a:st.flaechen.some(f=>f.art==='grundstueck')?'baufenster':'grundstueck')})},
    neu:(f,o)=>neueFlaeche(f,o),ecke:(id,i,p,vor)=>{const f=st.flaechen.find(x=>x.id===id);if(!f)return;if(vor)merke();f.p[i]=[p[0],p[1]];if(f.von==='erkannt')f.von='gezeichnet';R=null},antippen,teilen,losgelassen:()=>geaendert(),loesche:id=>loesche(id),
    massstab:(k,a)=>{merke();if(st.bild){st.bild.n=0;st.bild.m*=k;st.bild.x=a[0]+(st.bild.x-a[0])*k;st.bild.y=a[1]+(st.bild.y-a[1])*k;st.bild.geeicht=true}for(const f of st.flaechen)if(['gezeichnet','erkannt'].includes(f.von))f.p=f.p.map(q=>[a[0]+(q[0]-a[0])*k,a[1]+(q[1]-a[1])*k]);geaendert({neu:false});zeichnen.einpassen();zeige();if(st.bild&&!st.flaechen.length)void erkennePlan('Maßstab gesetzt. ');else melde('Maßstab gesetzt.')},
    norden:w=>{merke();st.grundlage.nord=w;geaendert();melde('Norden gesetzt.')},blick:a=>{st.grundlage.blick=a;if(!st.wichtig.blick)st.wichtig.blick=2;geaendert();melde('Blick nach '+K.richtungsName(a)+' gesetzt.')},
    waehle:x=>{wunsch='';auswahl=x?.flaeche||x?.haus||'';if(schritt==='grund'||x?.haus)zeige();else zeichnen.zeige()},hausZiehen:()=>schritt==='varianten'&&!!aktiv,
    hausNach:(id,d,vor)=>{const v=zurVariante(vor);const h=v?.haeuser.find(q=>q.id===id);if(!h)return;h.x+=d[0];h.y+=d[1];nachGelaende(h);R=null;zeichnen.zeigePlan();zeigePruefung()}
  });
  zeige();
}
const haeuser=()=>schritt==='grund'||schritt==='regeln'?[]:aktive()?.haeuser||[];
function aktive(){if(!aktiv)return null;return aktiv.art==='vorschlag'?st.ergebnis?.vorschlaege?.[aktiv.i]||null:st.varianten.find(v=>v.id===aktiv.id)||null}
function zeige(){
  const {feld,offen}=rechne(),n={grund:st.flaechen.length&&K.bereit(feld)?'✓':'',regeln:offen.length?offen.length+' offen':st.festsetzungen.some(f=>f.stand==='bestaetigt')?'✓':'',varianten:st.varianten.length?st.varianten.length:'',blatt:''};
  $('.mb-schritte').innerHTML=SCHRITTE.map(([k,t],i)=>'<button type="button" data-schritt="'+k+'"'+(schritt===k?' aria-current="step"':'')+'><b>'+(i+1)+'</b> '+t+(n[k]?'<small>'+n[k]+'</small>':'')+'</button>').join('');
  const blatt=schritt==='blatt';$('.mb-zeichnung').hidden=blatt;$('.mb-blaetter').hidden=!blatt;
  const e=$('.mb-rechts'),alt=document.activeElement?.closest?.('.mb-rechts')&&document.activeElement.dataset?.k,auf=[...e.querySelectorAll('details[data-auf][open]')].map(d=>d.dataset.auf);
  e.innerHTML=schritt==='grund'?tafelGrund():schritt==='regeln'?tafelRegeln():schritt==='varianten'?tafelVarianten():tafelBlatt();for(const d of auf)e.querySelector('details[data-auf="'+d+'"]')?.setAttribute('open','');if(alt)e.querySelector('[data-k="'+alt+'"]')?.focus();
  leiste();if(blatt)zeigeBlaetter();else zeichnen.zeige();
}
const feld=(k,name,wert,{platz='',einheit='',art='text',hilfe='',mode='decimal'}={})=>'<label class="mb-feld"><span>'+name+'</span><span class="mb-ein"><input class="pb-input" data-k="'+k+'" type="'+art+'" inputmode="'+(art==='text'?mode:'')+'" value="'+esc(wert??'')+'" placeholder="'+esc(platz)+'">'+(einheit?'<i>'+einheit+'</i>':'')+'</span>'+(hilfe?'<small>'+hilfe+'</small>':'')+'</label>';
const wahl=(k,name,liste,wert)=>'<label class="mb-feld"><span>'+name+'</span><select class="pb-input" data-k="'+k+'">'+liste.map(([w,t])=>'<option value="'+esc(w)+'"'+(s(w)===s(wert)?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>';
const haken=(k,text,an)=>'<label class="mb-haken"><input type="checkbox" data-k="'+k+'"'+(an?' checked':'')+'> '+text+'</label>';
const num=(n,k=2)=>n===null||n===undefined||n===''?'':de(n,k).replace(/\./g,'');

// ---------- 1 · Grundstück ----------
const lesbar=f=>/pdf|image\/(png|jpe?g|webp)/i.test(f.mime_type||'')||/\.(pdf|png|jpe?g|webp)$/i.test(f.name),nachName=(l,r)=>[...l].sort((a,b)=>Number(r.test(b.name))-Number(r.test(a.name))||a.name.localeCompare(b.name));
function tafelGrund(){
  const b=st.bild,f=st.flaechen.find(x=>x.id===auswahl),g=st.grundlage,l=nachName(dateien.filter(lesbar),/lageplan|b-?plan|bebauungsplan|kataster|flurst|schwarzplan/i),zaehl=a=>st.flaechen.filter(x=>x.art===a).length;
  let t='<section class="mb-karte"><h2>Unterlage</h2>';
  if(b)t+='<p class="mb-datei"><b>'+esc(b.name)+'</b>'+(b.geeicht?'':'<span class="chip chip-att">Maßstab fehlt</span>')+'</p><div class="mb-reihe">'+(b.seiten>1?wahl('bild.seite','Seite',Array.from({length:b.seiten},(_,i)=>[i+1,i+1]),b.seite):'')+haken('bild.an','zeigen',b.an!==false)+'</div>'+(b.blatt?'<div class="mb-reihe">'+feld('bild.n','Maßstab laut Plan',b.n?'1:'+b.n:'',{platz:'1:500',mode:'text'})+'</div>':'')+'<div class="mb-reihe">'+(b.geeicht?knopf(erkennt?'Wird erkannt …':'Plan erkennen','data-erkenne'+(erkennt?' disabled':''),'btn'+(st.flaechen.some(x=>x.art==='baufenster')?'':' btn-primary')):'')+knopf(b.blatt?'Maßstab messen':'Maßstab setzen','data-werkzeug="massstab"','btn'+(b.geeicht||b.blatt?'':' btn-primary'))+knopf('Entfernen','data-bild-weg','btn btn-quiet')+'</div>'+(b.geeicht?'<p class="meta">Erkannt werden farbige Baugrenzen, Zonen, das Baugebiet und graue Häuser. Flurstücke und die Straße kommen mit «Antippen» oder «Teilen» dazu.</p>':'<p class="meta">'+(b.blatt?'Die Zahl steht auf dem Plan. Ohne Angabe: zwei Punkte messen, deren Entfernung bekannt ist.':'Zwei Punkte im Plan anklicken, deren Entfernung bekannt ist, am besten weit auseinander.')+'</p>');
  else t+='<p class="meta">Lageplan oder Bebauungsplan als Hintergrund zum Nachzeichnen.</p><div class="mb-reihe">'+(l.length?'<label class="mb-feld"><span>Vom Desktop des Projekts</span><select class="pb-input" data-bild-wahl><option value="">wählen …</option>'+l.slice(0,200).map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('')+'</select></label>':'')+'</div><div class="mb-reihe">'+knopf('Dateien hochladen …','data-hoch="bild"')+knopf('DXF einlesen …','data-hoch="dxf"')+'</div>';
  t+='</section><section class="mb-karte"><h2>Flächen</h2>'+(f?tafelFlaeche(f):'')+'<div class="mb-arten">'+Object.entries(B.FLAECHE).map(([a,n])=>'<button type="button" class="pill" data-neu-art="'+a+'" aria-pressed="'+(a===wunsch)+'">+ '+n+'</button>').join('')+'</div>';
  if(zaehl('grundstueck')&&!zaehl('baufenster'))t+='<p class="mb-tipp">Kein Bebauungsplan mit Baugrenzen? '+knopf('Baufenster aus dem Grundstück, 3 m Abstand','data-einruecken','btn')+'</p>';
  const zeile=x=>'<li><button type="button" data-waehle="'+x.id+'"'+(x.id===auswahl?' aria-current="true"':'')+'><i class="mb-farbe '+x.art+'"></i><b>'+esc(x.name||B.FLAECHE[x.art])+'</b><span>'+(x.art==='hoehe'?esc(x.z)+' m':de(K.flaeche(x.p))+' m²')+(x.art==='zone'&&x.gh?' · GH '+esc(x.gh):x.art==='baufenster'&&x.aus?' · bleibt frei':x.art==='nachbar'&&x.h?' · bis '+esc(x.h):'')+'</span></button></li>',viele=['nachbar','gruen','strasse','weg','hoehe'].filter(a=>zaehl(a)>4);
  t+=st.flaechen.length?'<ul class="mb-liste">'+st.flaechen.filter(x=>!viele.includes(x.art)).map(zeile).join('')+'</ul>'+viele.map(a=>'<details data-auf="l-'+a+'"'+(f?.art===a?' open':'')+'><summary>'+zaehl(a)+' × '+B.FLAECHE[a]+'</summary><ul class="mb-liste">'+st.flaechen.filter(x=>x.art===a).map(zeile).join('')+'</ul></details>').join(''):'';
  t+='</section><section class="mb-karte"><h2>Lage und Recht</h2><div class="mb-reihe">'+wahl('g.land','Bundesland',[['BY','Bayern'],['BW','Baden-Württemberg'],['andere','anderes']],g.land)+feld('g.nord','Norden im Plan',num(g.nord,1),{einheit:'°',platz:'0'})+'</div><div class="mb-reihe">'+knopf('Nordpfeil nachziehen','data-werkzeug="norden"')+'</div>'+(g.land==='BY'?haken('g.gross','Gemeinde über 250.000 Einwohner, die Umgebung hat kleinere Häuser (1 H statt 0,4 H)',g.gross):'')+(zaehl('grundstueck')>1?haken('g.zusammen','Die Grundstücke sind durch Baulast zusammengefasst',g.zusammen):'')+
    '<div class="mb-reihe">'+feld('g.gelaende','Gelände',num(g.gelaende),{einheit:'m ü. NN',platz:'407,33',hilfe:st.flaechen.some(x=>x.art==='hoehe')?'Es zählen die Höhenpunkte im Plan.':'Bei Gefälle: Höhenpunkte in den Plan setzen.'})+feld('g.bezug','Bezugshöhe des B-Plans',num(g.bezug),{einheit:'m ü. NN',hilfe:'Nur wenn Höhen «über Straße» festgesetzt sind.'})+'</div></section>'+knopf('Weiter zu den Festsetzungen','data-schritt="regeln"','btn btn-primary mb-weiter');
  return t;
}
// Ein Rechteck, wie es gezeichnet ist: die erste Ecke bleibt stehen, wenn jemand Maße einträgt.
function kanten(p){if(p.length!==4)return null;const [a,b,c,d]=p,l=Math.hypot(b[0]-a[0],b[1]-a[1]),t=Math.hypot(d[0]-a[0],d[1]-a[1]);if(!l||!t||Math.hypot(b[0]+d[0]-a[0]-c[0],b[1]+d[1]-a[1]-c[1])>.03||Math.abs(((b[0]-a[0])*(d[0]-a[0])+(b[1]-a[1])*(d[1]-a[1]))/(l*t))>.01)return null;return {l,b:t,dreh:Math.atan2(b[1]-a[1],b[0]-a[0])/Math.PI*180,links:(b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0])>0}}
const ausKanten=(a,{l,b,dreh,links})=>{const w=dreh/180*Math.PI,u=[Math.cos(w)*l,Math.sin(w)*l],v=[-Math.sin(w)*b*(links?1:-1),Math.cos(w)*b*(links?1:-1)];return [a,[a[0]+u[0],a[1]+u[1]],[a[0]+u[0]+v[0],a[1]+u[1]+v[1]],[a[0]+v[0],a[1]+v[1]]]};
function tafelFlaeche(f){
  const r=kanten(f.p),recht=!!r;
  return '<div class="mb-gewaehlt"><div class="mb-reihe">'+wahl('f.art','Was ist das?',Object.entries(B.FLAECHE).filter(([a])=>(a==='hoehe')===(f.art==='hoehe')),f.art)+(f.art==='hoehe'?feld('f.z','Höhe',f.z,{einheit:'m ü. NN'}):feld('f.name',f.art==='grundstueck'?'Flurstück':'Name',f.name,{mode:'text'}))+'</div>'+
    (f.art==='baufenster'?'<div class="mb-reihe">'+feld('f.haus','Name des Hauses darauf',f.haus,{mode:'text',platz:'Haus 1'})+'</div>'+haken('f.bebaut','in dieser Studie bebauen',!f.aus):'')+(f.art==='zone'?'<div class="mb-reihe">'+feld('f.gh','Höchste Gebäudehöhe in der Zone',f.gh,{einheit:'m ü. NN'})+'</div>':'')+(f.art==='nachbar'?'<div class="mb-reihe">'+feld('f.h','Oberkante',f.h,{einheit:'m ü. NN',hilfe:'First oder Traufe; ohne Angabe acht Meter über Gelände.'})+'</div>':'')+
    (recht?'<div class="mb-reihe">'+feld('f.l','Länge',num(r.l),{einheit:'m'})+feld('f.b','Breite',num(r.b),{einheit:'m'})+feld('f.dreh','Drehung',num(r.dreh,1),{einheit:'°'})+'</div>':'')+'<div class="mb-reihe">'+(f.p.length>2?'<span class="meta">'+de(K.flaeche(f.p),1)+' m²</span>':'')+knopf('Löschen','data-loesche="'+f.id+'"','btn btn-quiet btn-danger')+'</div></div>';
}
function neueFlaeche(f,{bleibt=false}={}){
  merke();const n=st.flaechen.filter(x=>x.art===f.art).length+1,neu={id:neueId('f'),von:'gezeichnet',name:f.art==='baufenster'?'BF '+n:'',...f};if(f.art==='baufenster')neu.haus='Haus '+n;st.flaechen.push(neu);auswahl=neu.id;geaendert({neu:false});if(!bleibt)zeichnen.werkzeug('auswahl');zeige();
}
function loesche(id){if(!st.flaechen.some(f=>f.id===id))return;merke();st.flaechen=st.flaechen.filter(f=>f.id!==id);for(const f of st.festsetzungen)if(f.gilt===id)f.gilt='alle';if(auswahl===id)auswahl='';geaendert()}
const herunter=async f=>{const {data,error}=await sb.storage.from(BUCKET).download(f.storage_path);if(error||!data)throw Error('Die Datei «'+f.name+'» lässt sich nicht laden.');return data},istPdf=f=>/pdf/i.test(f.mime_type||'')||/\.pdf$/i.test(f.name);
// Die Unterlage hinter der Zeichnung: offen, solange sie gebraucht wird. zeilen: die Bildpunkte fürs Erkennen, einmal gemalt.
let blatt=null;
function schliesseBlatt(){blatt?.doc?.schliesse();blatt=null}
async function ladeBild(){
  const b=st.bild;if(!b){schliesseBlatt();zeichnen?.setzeBild(null);return}const f=dateien.find(x=>x.id===b.file_id);if(!f)return melde('Die Unterlage liegt nicht mehr auf dem Desktop des Projekts.',{schlecht:true});
  try{
    if(blatt?.id!==f.id){schliesseBlatt();blatt={id:f.id,doc:await UL.oeffne(await herunter(f),istPdf(f))}}const doc=blatt.doc;b.seiten=doc.seiten;b.seite=Math.min(b.seite||1,doc.seiten);blatt.zeilen=null;
    const c=await doc.bild(b.seite,3400),g=await doc.blatt(b.seite);b.blatt=g?g[0]:0;const r={href:UL.jpeg(c,9e6)||c.toDataURL('image/jpeg',.8),breite:c.width,hoehe:c.height};
    // Das Bild kommt je nach Auflösung verschieden groß an; gemerkt sind Meter je Bildpunkt bei der gespeicherten Breite.
    if(b.px&&b.px!==r.breite)b.m*=b.px/r.breite;b.px=r.breite;b.py=r.hoehe;zeichnen.setzeBild(r)
  }catch(e){console.error(e);melde(e.message||'Die Unterlage lässt sich nicht zeigen.',{schlecht:true})}
}
async function setzeUnterlage(f){
  merke();st.bild={file_id:f.id,name:f.name,seite:1,seiten:1,m:.05,px:0,x:0,y:0,an:true,geeicht:false};melde('Die Unterlage wird geöffnet …',{bleibt:true});
  try{schliesseBlatt();blatt={id:f.id,doc:await UL.oeffne(await herunter(f),istPdf(f))};
    if(blatt.doc.seiten>1){const k=await UL.planSeite(blatt.doc,{fortschritt:(i,n)=>melde('Die Planzeichnung wird gesucht: Seite '+i+' von '+n+' …',{bleibt:true})});if(k)st.bild.seite=k}
  }catch(e){console.error(e);st.bild=null;zeichnen.setzeBild(null);zeige();return melde(e.message||'Die Unterlage lässt sich nicht öffnen.',{schlecht:true})}
  await ladeBild();if(!st.bild)return;st.bild.m=100/(st.bild.px||2000);const n=st.bild.blatt?UL.massstabAus(await blatt.doc.text(st.bild.seite).catch(()=>'')):0,mehr=st.bild.seiten>1?'Seite '+st.bild.seite+' von '+st.bild.seiten+'. ':'';
  if(n)return blattMassstab(n,mehr+'Maßstab 1:'+n+' laut Blatt. ');geaendert();zeichnen.einpassen();melde(mehr+(st.bild.blatt?'Jetzt den Maßstab eintragen, wie er auf dem Plan steht.':'Jetzt den Maßstab setzen: zwei Punkte mit bekannter Entfernung.'),{bleibt:true});if(!st.bild.blatt)zeichnen.werkzeug('massstab');
}
// Der Maßstab des Blatts gilt für die Papiergröße der Seite; ein Scan ist oft ein halbes Prozent kleiner, das gleicht das Erkennen aus.
async function blattMassstab(n,vor=''){
  const b=st.bild;if(!b?.blatt||!(n>=20&&n<=50000))return;merke();const m=.0254/72*b.blatt/b.px*n;if(st.flaechen.length&&b.geeicht){const k=m/b.m;for(const f of st.flaechen)if(['gezeichnet','erkannt'].includes(f.von))f.p=f.p.map(q=>[b.x+(q[0]-b.x)*k,b.y+(q[1]-b.y)*k])}
  b.m=m;b.n=n;b.geeicht=true;geaendert({neu:false});zeichnen.einpassen();zeige();if(!st.flaechen.length)await erkennePlan(vor);else melde(vor+'Maßstab 1:'+n+' gesetzt.');
}
// ---------- Plan erkennen ----------
async function zeilen(){const b=st.bild;if(!blatt||blatt.id!==b?.file_id)await ladeBild();if(!blatt?.zeilen){const c=await blatt.doc.bild(b.seite,2480);blatt.zeilen={bild:UL.punkte(c),k:b.px/c.width}}const q=blatt.zeilen,m=b.m*q.k;return {...q,m,mm:b.blatt?q.bild.width/(b.blatt/72*25.4):.5/m}}
const runde3=n=>Math.round(n*1000)/1000;
async function erkennePlan(vor=''){
  const b=st.bild;if(!b?.geeicht||erkennt)return;erkennt=true;melde(vor+'Der Plan wird erkannt …',{bleibt:true});zeige();
  try{
    const q=await zeilen(),r=await UL.rechne('erkenne',{bild:q.bild,opt:{m:q.m,mm:q.mm}});if(st.bild!==b)return;merke();
    const alt=st.flaechen.filter(f=>f.von!=='erkannt'),leer=!alt.length;if(leer&&r.faktor!==1){b.m*=r.faktor}const M=q.m*r.faktor,lage=p=>p.map(([x,y])=>[runde3(b.x+x*M),runde3(b.y-y*M)]),neu=(art,p,o={})=>({id:neueId('f'),art,name:'',von:'erkannt',p:lage(p),...o});
    const bf=r.baufenster.map((f,i)=>neu('baufenster',f.p,{name:'BF '+(i+1),haus:'Haus '+(i+1)})),zo=r.baufenster.flatMap(f=>f.zonen.map(z=>neu('zone',z.p))),mitten=bf.map(f=>K.mitte(f.p)),nah=p=>{const c=K.mitte(p);return !mitten.length||mitten.some(m=>Math.hypot(m[0]-c[0],m[1]-c[1])<70)};
    const l=alt.some(f=>f.art==='baufenster')?[]:[...bf,...zo];if(r.gebiet&&!alt.some(f=>f.art==='grundstueck'))l.push(neu('grundstueck',r.gebiet,{name:'Baugebiet'}));if(!alt.some(f=>f.art==='strasse'))l.push(...r.strassen.map(p=>neu('strasse',p)));if(!alt.some(f=>f.art==='gruen'))l.push(...r.gruen.map(p=>neu('gruen',p)));if(!alt.some(f=>f.art==='nachbar'))l.push(...r.nachbarn.map(p=>neu('nachbar',p)).filter(f=>nah(f.p)));
    st.flaechen=[...alt,...l];auswahl='';geaendert({neu:false});zeichnen.einpassen();const n=a=>l.filter(f=>f.art===a).length,w=[n('baufenster')&&n('baufenster')+' Baufenster',n('zone')&&(n('zone')===1?'eine Zone mit eigener Höhe':n('zone')+' Zonen mit eigener Höhe'),n('grundstueck')&&'das Baugebiet',n('nachbar')&&(n('nachbar')===1?'ein Nachbarhaus':n('nachbar')+' Nachbarhäuser')].filter(Boolean);
    melde(w.length?vor+'Erkannt: '+(w.length>1?w.slice(0,-1).join(', ')+' und '+w.at(-1):w[0])+(leer&&Math.abs(r.faktor-1)>.0009?'; der Scan war '+de(Math.abs(1-1/r.faktor)*100,1)+' % zu '+(r.faktor>1?'klein':'groß')+' und ist ausgeglichen':'')+'. Bitte im Plan ansehen.':vor+'In diesem Plan hat das Office keine farbigen Baugrenzen gefunden. Bitte zeichnen oder mit «Antippen» arbeiten.',{bleibt:true,schlecht:!w.length});
  }catch(e){console.error('Erkennen',e);melde('Der Plan ließ sich nicht erkennen. Bitte zeichnen.',{schlecht:true})}finally{erkennt=false;zeige()}
}
async function antippen(p,art){
  const b=st.bild;if(!b)return;const q=await zeilen(),f=await UL.rechne('fuelle',{bild:q.bild,x:(p[0]-b.x)/q.m,y:(b.y-p[1])/q.m,opt:{mm:q.mm,weit:75/q.m}}).catch(()=>null);if(!f)return melde('Hier umschließen die Linien keine Fläche. Bitte zeichnen.',{schlecht:true});
  neueFlaeche({art,p:f.map(([x,y])=>[runde3(b.x+x*q.m),runde3(b.y-y*q.m)])},{bleibt:true});melde(B.FLAECHE[art]+': '+de(K.flaeche(st.flaechen.at(-1).p))+' m².');
}
function teilen(a,b){
  const m=[(a[0]+b[0])/2,(a[1]+b[1])/2],l=st.flaechen.filter(f=>f.p.length>2&&K.teile(f.p,a,b)),f=l.find(x=>x.id===auswahl)||l.find(x=>x.art==='grundstueck'&&K.innen(m,x.p))||l.find(x=>K.innen(m,x.p));if(!f)return melde('Die Linie trifft keine Fläche. Bitte zwei Punkte außen neben der Fläche setzen.',{schlecht:true});
  merke();const [x,y]=K.teile(f.p,a,b),n={...f,id:neueId('f'),von:'gezeichnet',name:'',p:y};Object.assign(f,{p:x,von:'gezeichnet',name:f.name==='Baugebiet'?'':f.name});st.flaechen.splice(st.flaechen.indexOf(f)+1,0,n);auswahl=n.id;geaendert();melde('Geteilt: '+de(K.flaeche(x))+' und '+de(K.flaeche(y))+' m².');
}
async function hochladen(d){
  // Der Speicher nimmt nur <Person>/<Projekt>/<Ordner>/<Datei>, wie beim Hochladen auf dem Desktop des Projekts.
  const o=muss(await sb.from('minds_work_folders').select('id,name').eq('project_id',PROJEKT).limit(200))||[],ordner=o.find(x=>/grundst|baurecht/i.test(x.name))?.id||null;
  const pfad=ich+'/'+PROJEKT+'/'+(ordner||'root')+'/'+Date.now()+'-'+Math.random().toString(36).slice(2,8)+'-'+safeName(d.name),u=await sb.storage.from(BUCKET).upload(pfad,d,{contentType:d.type||'application/octet-stream',upsert:false});if(u.error)throw Error(u.error.message);
  const r=await sb.from('minds_work_files').insert({project_id:PROJEKT,folder_id:ordner,name:d.name,mime_type:d.type||'application/octet-stream',size_bytes:d.size,storage_path:pfad,source_kind:/^image\//.test(d.type||'')?'image':/\.(pdf|docx?|xlsx?|txt)$/i.test(d.name)?'document':'file',metadata:{last_modified:d.lastModified||null}}).select('id,name,mime_type,size_bytes,storage_path,created_at').single();if(r.error){await sb.storage.from(BUCKET).remove([pfad]);throw Error(r.error.message)}dateien=[r.data,...dateien];return r.data;
}
function liesDxf(text,name){
  const d=B.dxfLesen(text);if(!d.zuege.length&&!d.punkte.length)return melde('In dieser DXF stehen keine geschlossenen Linienzüge'+(d.fehler?' ('+d.fehler+')':'')+'.',{schlecht:true});
  merke();const alle=[...d.zuege.flatMap(q=>q.p),...d.punkte.map(q=>q.p)],x0=Math.min(...alle.map(p=>p[0])),y0=Math.min(...alle.map(p=>p[1])),x1=Math.max(...alle.map(p=>p[0])),mm=x1-x0>5000?.001:1,leer=!st.flaechen.length,v=leer?[Math.abs(x0)>1000||Math.abs(y0)>1000?Math.floor(x0*mm):0,Math.abs(x0)>1000||Math.abs(y0)>1000?Math.floor(y0*mm):0]:st.versatz;
  if(leer)st.versatz=v;const lage=p=>[Math.round((p[0]*mm-v[0])*1000)/1000,Math.round((p[1]*mm-v[1])*1000)/1000],ohne=new Set();let n=0;
  for(const q of d.zuege.slice(0,300)){const a=B.ebeneAls(q.ebene);if(a==='hoehe')continue;if(!a)ohne.add(q.ebene);const m=st.flaechen.filter(x=>x.art===(a||'nachbar')).length+1;st.flaechen.push({id:neueId('f'),art:a||'nachbar',name:a==='baufenster'?'BF '+m:'',haus:a==='baufenster'?'Haus '+m:'',von:'dxf',ebene:q.ebene,p:q.p.map(lage)});n++}
  for(const q of d.punkte.slice(0,80)){st.flaechen.push({id:neueId('f'),art:'hoehe',name:'',von:'dxf',ebene:q.ebene,z:num(q.z*(mm<1&&q.z>5000?mm:1)),p:[lage(q.p)]});n++}
  geaendert({neu:false});zeichnen.einpassen();zeige();melde(n+' Flächen aus «'+name+'» eingelesen.'+(ohne.size?' Nicht erkannt, als Nachbarhaus eingetragen: '+[...ohne].slice(0,4).join(', ')+'.':''),{bleibt:ohne.size>0});
}

// ---------- 2 · Festsetzungen ----------
const zonenIn=b=>st.flaechen.filter(q=>q.art==='zone'&&K.gemeinsam(q.p,b.p)>1),nameVon=id=>{const f=st.flaechen.find(f=>f.id===id);return f?.art==='zone'?(st.flaechen.find(b=>b.art==='baufenster'&&K.gemeinsam(f.p,b.p)>1)?.name||'')+' · Zone':f?.name||''};
function tafelRegeln(){
  const bf=st.flaechen.filter(f=>f.art==='baufenster'),l=nachName(dateien.filter(f=>istPdf(f)||/image\//.test(f.mime_type||'')),/bebauungsplan|b-?plan|festsetz|satzung|bauvorschrift|öbv|oebv|begründung/i),vor=/bebauungsplan|b-?plan|festsetz|satzung|bauvorschrift|öbv|oebv/i,rechnet=st.festsetzungen.filter(f=>K.RECHNET.includes(f.art)&&f.stand!=='verworfen'),rest=st.festsetzungen.filter(f=>!K.RECHNET.includes(f.art)&&f.stand!=='verworfen'),weg=st.festsetzungen.filter(f=>f.stand==='verworfen').length;
  const ordne=x=>[...x].sort((a,b)=>K.ARTEN.findIndex(q=>q[0]===a.art)-K.ARTEN.findIndex(q=>q[0]===b.art)||s(nameVon(a.gilt)).localeCompare(nameVon(b.gilt)));
  let t='<section class="mb-karte"><h2>Unterlagen lesen lassen</h2>'+(liest?'<p class="mb-lauf"><progress max="1" value="'+liest.anteil+'"></progress><span>'+esc(liest.text)+'</span></p>'+knopf('Abbrechen','data-lesen-halt','btn btn-quiet'):'<p class="meta">Das Office liest Bebauungsplan, Textteil und örtliche Bauvorschriften und nennt zu jeder Zeile Ziffer, Seite und Zitat. Gerechnet wird nur, was bestätigt ist.</p>'+(l.length?'<details data-auf="dateien"'+(l.some(f=>vor.test(f.name))?' open':'')+'><summary>Vom Desktop des Projekts</summary><div class="mb-dateien">'+l.slice(0,60).map(f=>'<label class="mb-haken"><input type="checkbox" data-lies="'+f.id+'"'+(vor.test(f.name)&&!st.festsetzungen.some(x=>x.quelle?.datei===f.id)?' checked':'')+'> '+esc(f.name)+'</label>').join('')+'</div></details>':'')+'<div class="mb-reihe">'+knopf('Lesen lassen','data-lesen','btn btn-primary')+knopf('Datei hochladen …','data-hoch="lesen"')+'</div>')+'</section>';
  const zeile=f=>{const o=f.stand==='offen',q=f.quelle||{};return '<li class="'+f.stand+'" data-f="'+f.id+'"><div class="mb-fz"><b>'+esc(K.ART.get(f.art))+'</b><input class="pb-input" data-fwert value="'+esc(f.wert)+'" aria-label="'+esc(K.ART.get(f.art))+'">'+(bf.length&&['th','gh','wohnungen'].includes(f.art)?'<select class="pb-input" data-fgilt aria-label="gilt für">'+(f.gilt==='?'?'<option value="?" selected>bitte zuordnen</option>':'')+'<option value="alle">alle Baufenster</option>'+bf.flatMap(b=>[[b.id,b.name],...(f.art==='gh'?zonenIn(b).map((q,i,a)=>[q.id,b.name+' · Zone'+(a.length>1?' '+(i+1):'')]):[])]).map(([w,t])=>'<option value="'+w+'"'+(w===f.gilt?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select>':'')+'</div>'+(q.name||q.zitat?'<p class="mb-quelle">'+esc([q.name,q.seite?'Seite '+q.seite:'',q.ziffer?'Ziffer '+q.ziffer:'',f.giltText?'gilt für '+f.giltText:''].filter(Boolean).join(' · '))+(q.zitat?'<q>'+esc(q.zitat)+'</q>':'')+(q.bild?'<em>aus dem Bild gelesen, bitte im Plan ansehen</em>':'')+(q.datei?knopf('Stelle ansehen','data-stelle','btn btn-quiet mb-klein'):'')+'</p>':'')+'<div class="mb-reihe">'+(o?knopf('Stimmt','data-stimmt','btn btn-primary'):'<span class="chip chip-ok">bestätigt</span>')+knopf(o?'Gilt nicht':'Entfernen','data-gilt-nicht','btn btn-quiet')+'</div></li>'};
  t+='<section class="mb-karte"><h2>Damit wird gerechnet</h2>'+(rechnet.length?'<ul class="mb-fest">'+ordne(rechnet).map(zeile).join('')+'</ul>':'<p class="meta">Noch nichts. Lassen Sie eine Unterlage lesen, oder tragen Sie die Werte selbst ein.</p>')+'<form class="mb-eigen" data-eigen>'+wahl('neu.art','Eigene Zeile',K.ARTEN,'gh')+'<label class="mb-feld"><span>Wert</span><input class="pb-input" name="wert" required placeholder="0,4 · 416,50 · Satteldach · 30 bis 50°"></label>'+(bf.length?wahl('neu.gilt','gilt für',[['alle','alle'],...bf.flatMap(b=>[[b.id,b.name],...zonenIn(b).map(q=>[q.id,b.name+' · Zone'])])],'alle'):'')+'<button class="btn">Eintragen</button></form></section>';
  if(rest.length)t+='<section class="mb-karte"><details data-auf="rest"><summary><h2>Außerdem festgesetzt</h2> <span class="meta">'+rest.length+'</span></summary><ul class="mb-fest">'+ordne(rest).map(zeile).join('')+'</ul></details></section>';
  if(weg)t+='<p class="meta">'+weg+(weg===1?' Zeile ist':' Zeilen sind')+' als «gilt nicht» abgelegt. '+knopf('Wieder zeigen','data-wieder','btn btn-quiet')+'</p>';
  return t+knopf('Weiter zu den Varianten','data-schritt="varianten"','btn btn-primary mb-weiter');
}
/* Text je Seite, wo die PDF welchen hat; gescannte Seiten als Bild. Sind es viele, ordnet das Office sie zuerst nach ihren Köpfen und liest nur
   Planzeichnung, Zeichenerklärung, Festsetzungen und Bauvorschriften. Zur Planzeichnung kommt je Baufenster ein Ausschnitt: So steht jeder
   Wert beim richtigen Haus. Erst der Plan, damit die Nummern der Baufenster stimmen, dann der Text, drei Pakete zugleich. */
const FEHLER={ai_quota_exhausted:'Bei OpenAI ist das Guthaben aufgebraucht.',ai_timeout_or_network:'Das Lesen hat zu lange gedauert. Bitte mit weniger Unterlagen noch einmal.'};
async function frage(body){const {data,error}=await sb.functions.invoke('office-machbarkeit-ai',{body:{machbarkeit_id:studie.id,...body}});if(error){let c='';try{c=(await error.context?.json())?.error||''}catch{/* ohne Grund */}throw Error(FEHLER[c]||'Das Office konnte die Unterlage gerade nicht lesen'+(c?' ('+c+')':'')+'.')}return data?.result||{}}
async function lese(liste){
  if(liest||!liste.length)return;const lauf=liest={anteil:0,text:'Unterlagen werden geöffnet …',halt:false};zeige();const zeigLauf=(t,a)=>{lauf.text=t;lauf.anteil=a;const p=$('.mb-lauf');if(p&&liest===lauf){p.querySelector('progress').value=a;p.querySelector('span').textContent=t}},halt=()=>lauf.halt;
  let neu=0,schon=0,ohne=0;const ungelesen=[],docs=[];
  try{
    await speichern();const plan=[],text=[];
    for(const [i,f] of liste.entries()){
      zeigLauf(f.name+' wird geöffnet …',i/liste.length*.25);const doc=await UL.oeffne(await herunter(f),istPdf(f));docs.push(doc);const scans=[],n=Math.min(150,doc.seiten);
      for(let k=1;k<=n;k++){if(lauf.halt)return;const t=await doc.text(k);if(t.length>=220)text.push({f,seite:k,text:t.slice(0,9000)});else scans.push(k)}
      let wahl=scans.map(k=>({k,art:'festsetzungen'}));
      if(doc.pdf&&scans.length){
        const hier=st.bild?.file_id===f.id?st.bild.seite:scans.length>1||n>1?await UL.planSeite(doc,{halt}):1;
        if(scans.length>8){const bo=await UL.boegen(doc,scans,{halt,fortschritt:(a,b)=>zeigLauf(f.name+': '+a+' von '+b+' Seiten angesehen',(i+a/b)/liste.length*.25)});if(lauf.halt)return;zeigLauf(f.name+': welche der '+scans.length+' Seiten zählen?',(i+.9)/liste.length*.25);
          const arten=new Map();for(let a=0;a<bo.length;a+=6)for(const x of (await frage({action:'seiten',boegen:bo.slice(a,a+6)})).seiten||[])arten.set(x.nr,x.art);
          const zaehlt=scans.filter(k=>['planzeichnung','legende','festsetzungen','bauvorschriften'].includes(arten.get(k))||k===hier);if(zaehlt.length){ungelesen.push(scans.length-zaehlt.length);wahl=zaehlt.map(k=>({k,art:arten.get(k)||'planzeichnung'}))}}
        wahl=wahl.map(x=>x.k===hier&&x.art!=='bauvorschriften'?{...x,art:'planzeichnung'}:x);
      }else if(scans.length)wahl=[{k:1,art:'planzeichnung'}];
      for(const {k,art} of wahl)(art==='planzeichnung'?plan:text).push({f,doc,seite:k,art});
    }
    if(lauf.halt)return;
    // Pakete: der Plan mit seinen Ausschnitten zuerst, dann Text (bis 60.000 Zeichen) und gescannte Seiten (vier Bilder) getrennt.
    const bf=()=>st.flaechen.filter(f=>f.art==='baufenster'),kopf=x=>({name:x.f.name,seite:x.seite}),bild=async(x,lang)=>UL.jpeg(await x.doc.bild(x.seite,lang));
    const erste=[];for(const x of plan){const l=[{x,hole:async()=>({...kopf(x),bild:await bild(x,2480)})}],b=st.bild;if(b?.geeicht&&b.file_id===x.f.id&&b.seite===x.seite)for(const w of bf().slice(0,21)){const xs=w.p.map(q=>(q[0]-b.x)/b.m/b.px),ys=w.p.map(q=>(b.y-q[1])/b.m/(b.py||b.px)),rx=2.5/b.m/b.px,ry=2.5/b.m/(b.py||b.px),r={x:Math.max(0,Math.min(...xs)-rx),y:Math.max(0,Math.min(...ys)-ry)};r.b=Math.min(1,Math.max(...xs)+rx)-r.x;r.h=Math.min(1,Math.max(...ys)+ry)-r.y;if(r.b>.005&&r.h>.005)l.push({x,hole:async()=>({...kopf(x),fenster:w.name,bild:UL.jpeg(await x.doc.ausschnitt(x.seite,r,1000),1400000)})})}while(l.length)erste.push(l.splice(0,8))}
    const dann=[];let pk=[],zeichen=0;for(const x of text.filter(x=>x.text)){if(pk.length&&(zeichen+x.text.length>60000||pk.length>=20)){dann.push(pk);pk=[];zeichen=0}pk.push({x,hole:async()=>({...kopf(x),text:x.text})});zeichen+=x.text.length}if(pk.length)dann.push(pk);const sc=text.filter(x=>!x.text).map(x=>({x,hole:async()=>({...kopf(x),bild:await bild(x,x.art==='legende'?1600:1900)})}));while(sc.length)dann.push(sc.splice(0,4));
    const alle=erste.length+dann.length;let fertig=0;const titel=p=>p[0].x.f.name+', '+(p.some(q=>plan.includes(q.x))?'Planzeichnung':'Seite '+p[0].x.seite+(p.length>1?' bis '+p.at(-1).x.seite:''));
    const lies=async p=>{
      if(lauf.halt)return;zeigLauf('Gelesen wird '+titel(p)+' …',.25+.75*fertig/alle);const seiten=[];for(const q of p){const o=await q.hole();if(o.text||o.bild)seiten.push(o)}if(!seiten.length||lauf.halt)return;
      const r=await frage({action:'festsetzungen',fenster:bf().map(b=>b.name),seiten});if(lauf.halt)return;ohne+=r.ohne_beleg||0;nummeriere(r.fenster);
      for(const x of r.festsetzungen||[]){
        const b=bf().find(q=>q.name.toLowerCase()===s(x.gilt).toLowerCase()),zo=x.zone&&b?st.flaechen.filter(q=>q.art==='zone'&&K.gemeinsam(q.p,b.p)>1):[],gilt=x.zone?zo.length===1?zo[0].id:'?':b?b.id:x.gilt==='alle'||!['th','gh','wohnungen'].includes(x.art)?'alle':'?';
        if(st.festsetzungen.some(y=>y.art===x.art&&y.gilt===gilt&&(x.zahl!==null&&y.zahl===x.zahl||s(y.wert).toLowerCase()===s(x.wert).toLowerCase()))){schon++;continue}
        st.festsetzungen.push({id:neueId('r'),art:x.art,wert:x.wert,zahl:x.zahl,einheit:x.einheit,gilt,giltText:gilt==='?'||!b&&x.gilt!=='alle'?x.gilt+(x.zone?', nur ein Teil':''):'',quelle:{datei:p.find(q=>q.x.f.name===x.quelle)?.x.f.id||'',name:x.quelle,seite:x.seite,ziffer:x.ziffer,zitat:x.zitat,bild:x.bild},stand:'offen',von:'ki'});neu++}
      R=null;dirty=true;fertig++;zeigLauf(lauf.text,.25+.75*fertig/alle);
    };
    for(const p of erste)await lies(p);const offen=[...dann];await Promise.all([0,1,2].map(async()=>{while(offen.length&&!lauf.halt)await lies(offen.shift())}));if(lauf.halt)return;
    liest=null;geaendert();const u=ungelesen.reduce((a,b)=>a+b,0);
    melde((neu?neu+(neu===1?' Festsetzung':' Festsetzungen')+' gefunden. Bitte Zeile für Zeile bestätigen.':schon?'Nichts Neues: alles stand schon in der Liste.':'In diesen Unterlagen steht keine Festsetzung, die das Office sicher lesen kann.')+(neu&&ohne?' '+ohne+' ohne wörtlichen Beleg hat das Office weggelassen.':'')+(u?' '+u+(u===1?' Seite':' Seiten')+' ohne Festsetzungen (Begründung, Gutachten) hat es übersprungen.':''),{bleibt:true});
  }catch(e){console.error('Lesen',e);liest=null;if(neu)geaendert();zeige();melde((neu?neu+' Festsetzungen sind gelesen, dann brach es ab: ':'')+e.message,{schlecht:true})}finally{for(const d of docs)d.schliesse();if(liest===lauf){liest=null;zeige()}}
}
// Die Baufenster heißen, wie sie im Plan nummeriert sind; das Haus darauf zieht mit, solange es seinen vorgegebenen Namen hat.
function nummeriere(l){
  const w=(l||[]).map(x=>({f:st.flaechen.find(q=>q.art==='baufenster'&&q.name.toLowerCase()===s(x.name).toLowerCase()),n:s(x.nummer).trim()})).filter(x=>x.f&&/^[A-Z\d]{1,3}$/i.test(x.n));if(!w.length||new Set(w.map(x=>x.n)).size!==w.length||st.flaechen.some(q=>q.art==='baufenster'&&!w.some(x=>x.f===q)&&w.some(x=>'bf '+x.n.toLowerCase()===q.name.toLowerCase())))return;
  for(const {f,n} of w){const alt=f.name.replace(/^BF /,'');if(f.haus==='Haus '+alt)f.haus='Haus '+n;f.name='BF '+n}
}

// Die Seite, auf der es steht, in einem neuen Tab; das Fenster geht vor dem Laden auf, sonst hält es der Browser für Werbung.
async function stelle(r){
  const f=dateien.find(x=>x.id===r.quelle?.datei);if(!f)return melde('Die Unterlage liegt nicht mehr auf dem Desktop des Projekts.',{schlecht:true});const w=window.open('','_blank');
  const {data,error}=await sb.storage.from(BUCKET).createSignedUrl(f.storage_path,600);if(error||!data?.signedUrl){w?.close();return melde('Die Unterlage lässt sich nicht öffnen.',{schlecht:true})}const u=data.signedUrl+(istPdf(f)?'#page='+(r.quelle.seite||1):'');if(w)w.location=u;else location.assign(u);
}

// ---------- 3 · Varianten ----------
function tafelVarianten(){
  const {feld:F,regeln:G}=rechne(),v=st.vorgaben,fehlt=K.fehlt(st,rechne()),e=st.ergebnis,vb=F.baufenster,an=K.KRITERIEN.filter(k=>k.key!=='verbauung'||vb.length>1),aus=aktive();
  let t='';if(!K.bereit(F))return '<section class="mb-karte"><h2>Noch nicht so weit</h2><ul class="mb-fehlt">'+fehlt.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>'+knopf('Zum Grundstück','data-schritt="grund"','btn btn-primary')+'</section>';
  const zaehlt='<div class="mb-kriterien">'+an.map(k=>'<div class="mb-kr"><div><b>'+k.name+'</b><small>'+k.satz+'</small></div><div class="mb-stufen" role="group" aria-label="'+k.name+'">'+STUFEN.map((x,i)=>'<button type="button" data-wichtig="'+k.key+'" data-n="'+i+'" aria-pressed="'+((st.wichtig[k.key]||0)===i)+'">'+x+'</button>').join('')+'</div></div>').join('')+'</div>'+
    (st.wichtig.blick?'<div class="mb-reihe">'+feld('g.blick','Blick nach',G.blick===null?'':Math.round(G.blick),{einheit:'°',platz:'180 = Süden',hilfe:G.blick===null?'Noch offen: im Plan zeigen oder eintragen.':K.richtungsName(G.blick)})+knopf('Im Plan zeigen','data-werkzeug="blick"','btn'+(G.blick===null?' btn-primary':''))+'</div>':'');
  const haus='<div class="mb-reihe">'+feld('v.eg','EG-Boden',num(v.eg),{einheit:'m ü. NN',platz:num(K.vorgabenAus({...st,vorgaben:{...v,eg:null}},F,G).je[vb[0].id].eg)+' (15 cm über Gelände)'})+feld('v.hoehe','Geschosshöhe',num(v.hoehe),{einheit:'m'})+feld('v.tief','Haustiefe höchstens',num(v.tief,1),{einheit:'m'})+feld('v.wohnung','Wohnung im Mittel',num(v.wohnung,0),{einheit:'m²'})+'</div>'+haken('v.gg','Geschoss unter dem EG, zum Hang offen',v.gg)+(G.anbau?haken('v.anbau','Mit Vorbauten, höchstens '+de(G.anbau.tiefe,1)+' m tief und '+Math.round(G.anbau.anteil*100)+' % der Wand',v.anbau):'')+
    '<div class="mb-reihe">'+wahl('v.first','Firstrichtung',[['','beide'],['l','lange Seite des Baufensters'],['b','kurze Seite des Baufensters']],v.first||'')+wahl('v.schritt','Schrittweite',[['1','1,0 m'],['0.5','0,5 m, dauert länger']],v.schritt)+'</div>'+(vb.some(b=>b.zonen.length)?'<div class="mb-reihe">'+vb.filter(b=>b.zonen.length).map(b=>feld('bef.'+b.id,'Über der Zone in '+esc(b.name),num(v.befreiung?.[b.id]??0,0),{einheit:'m²',hilfe:'0: keine Befreiung.'})).join('')+'</div>':'');
  const los=(fehlt.length?'<ul class="mb-fehlt">'+fehlt.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'')+(sucheLaeuft?'<p class="mb-lauf"><progress max="1" value="0"></progress><span>Varianten werden geprüft …</span></p>'+knopf('Abbrechen','data-suche-halt','btn btn-quiet'):knopf(e?'Neu suchen':'Varianten suchen','data-suche','btn'+(!e||veraltet(e)?' btn-primary':'')));
  // Vor der ersten Suche steht offen, was sie braucht; danach zuerst das gewählte Haus, die Einstellungen sind zugeklappt.
  if(!e)t+='<section class="mb-karte"><h2>Was zählt hier?</h2>'+zaehlt+'</section><section class="mb-karte"><h2>Das Haus</h2>'+haus+los+'</section>';
  if(aus)t+='<section class="mb-karte" data-pruefung>'+tafelHaus(aus)+'</section>';
  if(st.varianten.length)t+='<section class="mb-karte"><h2>Behalten</h2><ul class="mb-liste">'+st.varianten.map(x=>'<li><button type="button" data-variante="'+x.id+'"'+(aktiv?.id===x.id?' aria-current="true"':'')+'><b>'+esc(x.name)+'</b><span>'+BL.ca(kz(x).bgf)+' m²</span></button></li>').join('')+'</ul></section>';
  if(e)t+='<section class="mb-karte"><h2>Suche</h2><p class="meta">'+de(e.geprueft)+' geprüft, '+de(e.zulaessig)+' zulässig.'+(veraltet(e)?' <b>Seitdem hat sich etwas geändert.</b>':'')+'</p>'+diagramm(e)+'<details data-auf="zaehlt"><summary>Was zählt: '+esc(an.filter(k=>st.wichtig[k.key]).map(k=>k.name+' '+STUFEN[st.wichtig[k.key]]).join(', ')||'nichts gewählt')+'</summary><div class="mb-innen">'+zaehlt+'</div></details><details data-auf="haus"><summary>Das Haus: '+esc([num(v.hoehe)+' m Geschosshöhe','höchstens '+num(v.tief,1)+' m tief',v.gg&&'mit Gartengeschoss',v.anbau&&'mit Vorbauten'].filter(Boolean).join(', '))+'</summary><div class="mb-innen">'+haus+'</div></details>'+los+'</section>';
  return t+(st.varianten.length||e?knopf('Weiter zum Blatt','data-schritt="blatt"','btn btn-primary mb-weiter'):'');
}
const kz=x=>K.kennzahlen(x.haeuser,rechne().feld,rechne().regeln),kriterien=()=>K.KRITERIEN.filter(k=>(st.ergebnis?.kriterien||[]).includes(k.key));
let achseY='';
const restKriterien=()=>kriterien().filter(k=>k.key!=='bgf');
function diagramm(e){
  const rest=restKriterien(),y=rest.find(k=>k.key===achseY)||rest[0];if(!y||!e.punkte?.length)return '';
  return '<div class="mb-diagramm"><div class="mb-reihe"><b>Was Fläche kostet</b>'+(rest.length>1?'<select class="pb-input" data-achse aria-label="Gegen die Fläche">'+rest.map(k=>'<option value="'+k.key+'"'+(k===y?' selected':'')+'>'+k.name+'</option>').join('')+'</select>':'<span class="meta">'+y.name+'</span>')+'</div>'+B.punktbild({alle:e.punkte.map(p=>({k:p})),vorschlaege:e.vorschlaege,kriterium:y})+'<p class="meta">Jeder Punkt eine Variante; weiter oben ist besser ('+esc(y.einheit)+'). Auf der Linie geht nicht mehr von beidem.</p></div>';
}
function leiste(){
  const e=st.ergebnis,el=$('.mb-vleiste'),an=schritt==='varianten'&&e&&!sucheLaeuft&&K.bereit(rechne().feld);el.hidden=!an;$('.mb-links').classList.toggle('mit-leiste',!!an);if(!an){el.innerHTML='';return}
  if(!e.vorschlaege.length){el.innerHTML='<section class="mb-karte"><h2>Keine Variante passt</h2><p class="meta">Meist liegt es an der Abstandsfläche zur Grenze, an einer niedrigen Zone oder an der Haustiefe.</p></section>';return}
  const krit=kriterien(),rest=restKriterien(),R0=rechne(),bild={flaechen:st.flaechen,feld:R0.feld,regeln:R0.regeln},r=B.ansichtsRahmen(e.vorschlaege.map(x=>({...bild,haeuser:x.haeuser,umgebung:false})));
  el.innerHTML='<div class="mb-vkopf"><h2>'+e.vorschlaege.length+(e.vorschlaege.length===1?' Vorschlag':' Vorschläge')+'</h2><p class="meta">'+(rest.length?'Je die beste mit mindestens 100, 95, 90, 85 und 80 % der größten Fläche.':'Die mit der größten Fläche.')+'</p></div><div class="mb-vorschlaege">'+e.vorschlaege.map((x,i)=>{const d=i?K.schritt(e.vorschlaege[i-1],x,krit):null,w=aktiv?.art==='vorschlag'&&aktiv.i===i;return '<article'+(w?' class="wahl"':'')+'><button type="button" class="mb-vk" data-vorschlag="'+i+'" aria-pressed="'+w+'"><span class="mb-vn">'+(i+1)+'</span><span><b>'+BL.ca(x.k.bgf)+' m²</b><small>'+Math.round(x.anteil*100)+' % der größten Fläche</small></span>'+B.ansicht({...bild,haeuser:x.haeuser,umgebung:false,rahmen:r,namen:false})+'</button><dl>'+rest.slice(0,3).map(k=>'<div><dt>'+k.name+'</dt><dd>'+BL.WERT[k.key](x.k)+'</dd></div>').join('')+'</dl>'+(d?'<p class="mb-schritt">'+de(d.flaeche)+' m² gegenüber '+i+(d.teile.length?': '+d.teile.map(q=>'<span class="'+(q.gut?'gut':'weniger')+'">'+esc(q.text)+'</span>').join(', '):'')+'</p>':'')+knopf('Behalten','data-behalte="'+i+'"')+'</article>'}).join('')+'</div>';
}
const abdruck=()=>JSON.stringify([st.flaechen.map(f=>[f.art,f.p,f.gh,f.h,f.z]),st.festsetzungen.filter(f=>f.stand==='bestaetigt'&&K.RECHNET.includes(f.art)).map(f=>[f.art,f.wert,f.zahl,f.gilt]),st.grundlage,st.vorgaben,st.wichtig]).split('').reduce((h,c)=>(h*31+c.charCodeAt(0))|0,7),veraltet=e=>e.abdruck!==undefined&&e.abdruck!==abdruck();
async function suche(){
  const {feld:F,regeln:G}=rechne();if(sucheLaeuft||!K.bereit(F))return;const lauf=sucheLaeuft={halt:false},v=K.vorgabenAus(st,F,G);zeige();
  try{
    const g=K.sucheSchritte(F,{...G,wohnung:Number(st.vorgaben.wohnung)||95},v,{wichtig:st.wichtig});let x,seit=performance.now();
    do{x=g.next();if(performance.now()-seit>28){const p=$('.mb-lauf progress');if(p&&x.value?.anteil)p.value=x.value.anteil;await new Promise(r=>setTimeout(r));seit=performance.now();if(lauf.halt)return}}while(!x.done);
    const e=x.value,kurz=k=>Object.fromEntries(['bgf','blick','verbauung','sonnig','frei','av'].map(q=>[q,k[q]===null||k[q]===undefined?null:Math.round(k[q]*1000)/1000])),n=e.alle.length,punkte=(n>700?e.alle.filter((_,i)=>i%Math.ceil(n/700)===0):e.alle).map(q=>kurz(q.k));
    for(const q of e.linie.slice(0,120))punkte.push(kurz(q.k));
    st.ergebnis={am:new Date().toISOString(),geprueft:e.geprueft,zulaessig:e.zulaessig,kriterien:e.kriterien||[],groesste:Math.max(0,...e.alle.map(q=>q.k.bgf)),punkte,vorschlaege:e.vorschlaege.map(q=>({haeuser:q.haeuser.map(h=>K.laengs({...h,traufe:Math.floor(h.traufe*100)/100})),k:kurz(q.k),anteil:q.anteil})),abdruck:0};st.ergebnis.abdruck=abdruck();
    aktiv=e.vorschlaege.length?{art:'vorschlag',i:0}:null;auswahl='';
  }catch(e){console.error('Suche',e);melde('Die Suche ist abgebrochen: '+e.message,{schlecht:true})}finally{sucheLaeuft=null;geaendert();zeichnen.modus('ansicht')}
}
function behalte(i){const x=st.ergebnis?.vorschlaege?.[i];if(!x)return null;merke();const v={id:neueId('v'),name:'Variante '+(st.varianten.length+1),nr:i+1,haeuser:JSON.parse(JSON.stringify(x.haeuser))};st.varianten.push(v);aktiv={art:'variante',id:v.id};return v}
// Wer an einem Vorschlag etwas ändert, arbeitet an einer eigenen Variante weiter; der Vorschlag bleibt, wie er war.
function zurVariante(vor=true){if(!aktiv)return null;if(aktiv.art==='vorschlag')return behalte(aktiv.i);if(vor)merke();return aktive()}
const nachGelaende=h=>{h.gelaende=K.gelaendeAn(rechne().feld.gelaende,h.x,h.y)};
function tafelHaus(v){
  const eigen=aktiv.art==='variante',G=rechne().regeln;
  return '<header class="mb-hk">'+(eigen?'<input class="pb-input" data-vname aria-label="Name der Variante" maxlength="60" value="'+esc(v.name)+'">':'<h2>Vorschlag '+(aktiv.i+1)+'</h2>')+(eigen?knopf('Verdoppeln','data-doppelt','btn btn-quiet')+knopf('Löschen','data-vweg','btn btn-quiet btn-danger'):'')+'</header>'+(eigen?'':'<p class="meta">Wer hier etwas ändert, behält den Vorschlag als eigene Variante.</p>')+'<div data-zahlen>'+tafelZahlen(v)+'</div>'+
    v.haeuser.map((h,i)=>'<details class="mb-haus-t" data-auf="h'+i+'"'+(v.haeuser.length===1?' open':'')+'><summary><b>'+esc(h.name||'Haus '+(i+1))+'</b> <span class="meta">'+de(h.l,2)+' × '+de(h.b,2)+' m</span></summary><div class="mb-reihe">'+feld('h.'+i+'.l','Länge',num(h.l),{einheit:'m'})+feld('h.'+i+'.b','Breite',num(h.b),{einheit:'m'})+'</div><div class="mb-reihe">'+wahl('h.'+i+'.form','Dach',Object.entries(K.DACH),h.dach.form)+(h.dach.form==='flach'?'':feld('h.'+i+'.neigung','Neigung',num(h.dach.neigung,1),{einheit:'°'})+wahl('h.'+i+'.first','First',[['l','entlang der Länge'],['b','entlang der Breite']],h.dach.first))+'</div><div class="mb-reihe">'+feld('h.'+i+'.traufe','Traufe',num(h.traufe),{einheit:'m ü. NN'})+knopf('So hoch wie möglich','data-hoch-wie="'+i+'"')+'</div><div class="mb-reihe">'+feld('h.'+i+'.dreh','Drehung',num(h.dreh,1),{einheit:'°'})+feld('h.'+i+'.eg','EG-Boden',num(h.eg),{einheit:'m ü. NN'})+feld('h.'+i+'.wohnungen','Wohnungen',h.wohnungen||'',{platz:s(K.wohnungen(h,{...G,wohnung:Number(st.vorgaben.wohnung)||95},rechne().feld.baufenster.find(b=>b.id===h.bf)))})+'</div></details>').join('');
}
function tafelZahlen(v){
  const {feld:F,regeln:G0}=rechne(),G={...G0,wohnung:Number(st.vorgaben.wohnung)||95},k=K.kennzahlen(v.haeuser,F,G),p=K.pruefe(v.haeuser,F,G),schlecht=p.filter(x=>!x.gut),gut=p.filter(x=>x.gut);
  return '<dl class="mb-zahlen"><div><dt>BGF</dt><dd>'+BL.ca(k.bgf)+' m²</dd></div><div><dt>Grundfläche</dt><dd>'+de(k.grund)+' m²</dd></div><div><dt>BRI</dt><dd>'+BL.ca(k.bri)+' m³</dd></div><div><dt>Wohnungen</dt><dd>'+k.wohnungen+'</dd></div><div><dt>Beste Seite, 21. März</dt><dd>'+de(k.sonne,1)+' h Sonne</dd></div>'+(v.haeuser.length>1?'<div><dt>Verbauung</dt><dd>'+Math.round(k.verbauung)+'°</dd></div>':'')+(G.blick!==null?'<div><dt>Fenster zum Blick</dt><dd>'+de(k.blick)+' m</dd></div>':'')+'</dl><ul class="mb-pruef">'+schlecht.map(x=>'<li class="'+(x.befreiung?'bef':'nein')+'">'+esc((x.wer?x.wer+': ':'')+x.text)+(x.befreiung?' <em>Befreiung nötig</em>':'')+'</li>').join('')+(gut.length?'<li class="ja"><details data-auf="gut"><summary>'+(schlecht.length?gut.length+' weitere Regeln sind eingehalten':'Alle '+gut.length+' Regeln sind eingehalten')+'</summary><ul>'+gut.map(x=>'<li>'+esc((x.wer?x.wer+': ':'')+x.text)+'</li>').join('')+'</ul></details></li>':'')+'</ul>';
}
function zeigePruefung(){const v=aktive(),e=$('[data-zahlen]');if(v&&e)e.innerHTML=tafelZahlen(v)}
function hausWert(i,k,w){
  const v=zurVariante();const h=v?.haeuser[i];if(!h)return;const n=z(w);
  if(['l','b'].includes(k)&&n>=3&&n<=200)h[k]=n;else if(k==='neigung'&&n>=0&&n<=80){const o=K.first(h);h.dach.neigung=n;h.traufe=o-K.steigung(h)}else if(k==='form'&&K.DACH[w]){h.dach.form=w;if(w!=='flach'&&!(h.dach.neigung>0))h.dach.neigung=30}else if(k==='first'){h.dach.first=w==='b'?'b':'l'}else if(['traufe','eg','dreh'].includes(k)&&n!==null)h[k]=n;else if(k==='wohnungen')h.wohnungen=n>0?Math.round(n):undefined;
  nachGelaende(h);geaendert();
}

// ---------- 4 · Blatt ----------
// Ein Vorschlag, der unverändert behalten wurde, steht nur einmal da: als die behaltene Variante.
const hausbild=hs=>JSON.stringify(hs.map(h=>[h.bf,...[h.x,h.y,h.l,h.b,h.dreh,h.traufe,h.dach?.neigung].map(n=>Math.round((n||0)*100)),h.dach?.form,h.dach?.first,h.gg,h.anbau]));
function auswahlBlatt(){
  const eigen=new Map(st.varianten.map(v=>[hausbild(v.haeuser),v.id])),vor=(st.ergebnis?.vorschlaege||[]).map((x,i)=>({key:'v'+i,name:'Vorschlag '+(i+1),x,fuer:eigen.get(hausbild(x.haeuser))||'v'+i})),l=[...vor.filter(q=>q.fuer===q.key),...st.varianten.map(x=>({key:x.id,name:x.name,x}))];
  const w=[...new Set(st.blatt.zeigen.map(k=>vor.find(q=>q.key===k)?.fuer||k))].filter(k=>l.some(q=>q.key===k));
  return {alle:l,zeigen:w.length?w:st.varianten.length>1?st.varianten.map(v=>v.id).slice(0,6):vor.map(q=>q.fuer)};
}
function blattDaten(){
  const {feld:F,regeln:G0}=rechne(),G={...G0,wohnung:Number(st.vorgaben.wohnung)||95},{alle,zeigen}=auswahlBlatt(),vs=zeigen.map(k=>alle.find(q=>q.key===k)).filter(Boolean).map(q=>({key:q.key,name:q.name,haeuser:q.x.haeuser,k:K.kennzahlen(q.x.haeuser,F,G)})).sort((a,b)=>b.k.bgf-a.k.bgf),emp=vs.findIndex(v=>v.key===st.blatt.empfehlung),eigene=vs.findIndex(v=>!/^v\d+$/.test(v.key)),i=emp>=0?emp:eigene>=0?eigene:vs.length?0:-1,an=kriterien().length?kriterien():K.KRITERIEN.slice(0,3),gr=Math.max(st.ergebnis?.groesste||0,...vs.map(v=>v.k.bgf));
  const b=st.blatt,ko=b.kosten&&b.kosten.von>0&&b.kosten.bis>0?b.kosten:null,start=/^\d{4}-/.test(s(angaben.termine?.wert?.start))?angaben.termine.wert.start:heute();
  return {projekt:{nummer:projekt.number,name:projekt.name},datum:new Date().toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'}),titel:studie.titel,state:st,feld:F,regeln:G,varianten:vs,empfehlung:i,text:s(b.text).trim()||BL.begruendung(vs,i,an,i>=0&&gr?vs[i].k.bgf/gr:0),leitsatz:b.leitsatz===false?'':leitsatz,an,groesste:gr,geprueft:st.ergebnis?.geprueft||0,zulaessig:st.ergebnis?.zulaessig||0,kosten:ko,zeit:b.zeit!==false&&muster.length?BL.zeit(muster,start):null};
}
function tafelBlatt(){
  const {alle,zeigen}=auswahlBlatt(),d=blattDaten(),b=st.blatt,e=d.varianten[d.empfehlung];
  if(!alle.length)return '<section class="mb-karte"><h2>Noch keine Variante</h2><p class="meta">Das Blatt zeigt, was unter «Varianten» entstanden ist.</p>'+knopf('Zu den Varianten','data-schritt="varianten"','btn btn-primary')+'</section>';
  return '<section class="mb-karte"><h2>Auf dem Blatt</h2><ul class="mb-wahl">'+alle.map(q=>'<li><label class="mb-haken"><input type="checkbox" data-zeige="'+q.key+'"'+(zeigen.includes(q.key)?' checked':'')+'> '+esc(q.name)+(zeigen.includes(q.key)?' <small>Nr. '+(d.varianten.findIndex(v=>v.key===q.key)+1)+'</small>':'')+'</label>'+(zeigen.includes(q.key)?'<label class="mb-haken"><input type="radio" name="emp" data-emp="'+q.key+'"'+(e?.key===q.key?' checked':'')+'> empfohlen</label>':'')+'</li>').join('')+'</ul></section>'+
    '<section class="mb-karte"><h2>Empfehlung</h2><label class="mb-feld"><span>In eigenen Worten; leer steht der Satz aus den Zahlen da</span><textarea class="pb-input" data-k="b.text" rows="5" placeholder="'+esc(BL.begruendung(d.varianten,d.empfehlung,d.an,e&&d.groesste?e.k.bgf/d.groesste:0))+'">'+esc(b.text)+'</textarea></label>'+(leitsatz?haken('b.leitsatz','Leitidee zeigen: «'+esc(leitsatz.slice(0,90))+'»',b.leitsatz!==false):'')+'</section>'+
    '<section class="mb-karte"><h2>Zeit und Kosten</h2>'+haken('b.zeit','Zeit aus den Terminplänen des Büros zeigen',b.zeit!==false)+'<div class="mb-reihe">'+feld('b.von','Bauwerk von',num(b.kosten?.von,0),{einheit:'€/m² BGF'})+feld('b.bis','bis',num(b.kosten?.bis,0),{einheit:'€/m² BGF'})+'</div>'+(eigeneKosten===null?knopf('Kennwerte eigener Projekte holen','data-kosten'):eigeneKosten.length?'<table class="mb-kw"><tbody>'+eigeneKosten.map(x=>'<tr><td>'+esc(x.nummer+' '+x.name)+'</td><td>'+de(x.bgf)+' m²</td><td>'+de(Math.round(x.wert/10)*10)+' €/m²</td></tr>').join('')+'</tbody></table><p class="meta">KG 300 und 400, netto, im Stand der jeweiligen Kostenberechnung.</p>':'<p class="meta">Keine Kostenberechnung mit BGF gefunden.</p>')+'</section>'+
    '<section class="mb-karte"><h2>Mitnehmen</h2><div class="mb-reihe">'+knopf('Drucken oder als PDF','data-druck','btn btn-primary')+knopf('DXF','data-dxf')+knopf('IFC für Archicad','data-ifc')+'</div>'+(e?'<div class="mb-reihe">'+knopf('Fläche in die Angaben zum Projekt übernehmen','data-angaben')+'</div>':'')+'</section>';
}
function zeigeBlaetter(){const e=$('.mb-blaetter');e.innerHTML=BL.blaetter(blattDaten());passe()}
function passe(){const e=$('.mb-blaetter');if(!e||e.hidden)return;e.style.setProperty('--mbb',String(Math.min(1.2,e.clientWidth/1587)))}
addEventListener('resize',passe);
function laden(text,name,typ){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:typ}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
const dateiName=e=>[projekt.number,'Machbarkeit',new Date().toISOString().slice(2,10).replace(/-/g,'')].filter(Boolean).join('_').replace(/[^\w.-]+/g,'-')+'.'+e;
async function holeKosten(){
  try{await new Promise((ok,nein)=>{if(window.TBA_KOSTEN_RECHNEN)return ok();const x=document.createElement('script');x.src='./kosten-rechnen.js?v=office6';x.onload=ok;x.onerror=()=>nein(Error('Die Kostenrechnung lässt sich nicht laden.'));document.head.append(x)});
    const r=muss(await sb.from('office_kosten_instances').select('project_number,project_name,is_archived,state').order('is_archived').limit(60))||[];eigeneKosten=BL.kennwerte(r.map(x=>({nummer:x.project_number,name:x.project_name,archiviert:x.is_archived,state:x.state})),window.TBA_KOSTEN_RECHNEN);
    if(eigeneKosten.length&&!st.blatt.kosten){const w=eigeneKosten.map(x=>x.wert);st.blatt.kosten={von:Math.round(Math.min(...w)/50)*50,bis:Math.round(Math.max(...w)/50)*50,basis:'netto',quelle:eigeneKosten.length===1?'nach einem eigenen Projekt':'nach '+eigeneKosten.length+' eigenen Projekten'};geaendert()}else zeige()}catch(e){melde(e.message,{schlecht:true})}
}
async function inAngaben(){
  const d=blattDaten(),e=d.varianten[d.empfehlung];if(!e)return;const alt=angaben.aufgabe?.wert||{},we=e.k.haeuser.reduce((a,h)=>a+h.wohnungen,0),wert={...alt,bgf:Math.round(e.k.bgf/5)*5,einheiten:we};
  const zeilen=[{project_id:PROJEKT,schluessel:'aufgabe',wert,stand:'angenommen',quelle:'person',fundstelle:'Machbarkeit «'+studie.titel+'», Nr. '+(d.empfehlung+1)}];if(!angaben.baurecht&&st.festsetzungen.some(f=>f.von==='ki'&&f.stand==='bestaetigt'))zeilen.push({project_id:PROJEKT,schluessel:'baurecht',wert:{art:'bplan',name:s(st.festsetzungen.find(f=>f.quelle?.name)?.quelle?.name).replace(/\.pdf$/i,'').slice(0,120)},stand:'belegt',quelle:'person',fundstelle:'Machbarkeit «'+studie.titel+'»'});
  const r=await sb.from('office_projekt_angaben').upsert(zeilen,{onConflict:'project_id,schluessel'}).select('schluessel,wert,stand');if(r.error)return melde('Nicht übernommen: '+r.error.message,{schlecht:true});for(const x of r.data||[])angaben[x.schluessel]=x;melde('In den Angaben zum Projekt: '+de(wert.bgf)+' m² BGF, '+we+(we===1?' Wohnung':' Wohnungen')+', als angenommen.');
}

// ---------- Eingaben ----------
function setze(k,w,el){
  const [a,b,c]=k.split('.'),n=z(w);
  if(a==='g'){if(['nord','gelaende','bezug','blick'].includes(b))st.grundlage[b]=n===null?(b==='nord'||b==='gelaende'?0:null):b==='blick'?((n%360)+360)%360:n;else if(b==='land'){st.grundlage.land=w;st.grundlage.breite={BW:48.3,BY:48.4}[w]||51}else st.grundlage[b]=!!el.checked;return geaendert()}
  if(a==='bild'){if(b==='an'){st.bild.an=el.checked;return geaendert()}if(b==='n'){const x=z(s(w).replace(/^\s*1\s*[:/]\s*/,''));return x>=20?void blattMassstab(x):melde('Den Maßstab als Zahl eintragen, etwa 500 für 1:500.',{schlecht:true})}st.bild.seite=Number(w)||1;dirty=true;return void ladeBild().then(()=>geaendert())}
  if(a==='f'){const f=st.flaechen.find(x=>x.id===auswahl);if(!f)return;merke();if(f.von==='erkannt')f.von='gezeichnet';if(['l','b','dreh'].includes(b)&&n!==null){const r=kanten(f.p);if(r)f.p=ausKanten(f.p[0],{...r,[b]:b==='dreh'?n:Math.max(.5,n)})}else if(b==='bebaut')f.aus=!el.checked;else if(b==='art'){f.art=w;if(w==='baufenster'&&!f.name){const m=st.flaechen.filter(x=>x.art==='baufenster').length;f.name='BF '+m;f.haus=f.haus||'Haus '+m}}else if(['name','haus'].includes(b))f[b]=w.trim().slice(0,60);else if(['z','gh','h'].includes(b))f[b]=n===null?'':num(n);return geaendert()}
  if(a==='v'){const v=st.vorgaben;if(b==='gg'||b==='anbau')v[b]=el.checked;else if(b==='first')v.first=w||null;else v[b]=b==='schritt'?Number(w)||1:n===null?(b==='eg'?null:v[b]):n;return geaendert()}
  if(a==='bef'){st.vorgaben.befreiung[b]=Math.max(0,n||0);return geaendert()}
  if(a==='h')return hausWert(Number(b),c,w);
  if(a==='b'){const o=st.blatt;if(b==='text')o.text=w.slice(0,1500);else if(b==='zeit'||b==='leitsatz')o[b]=el.checked;else{o.kosten={basis:'netto',quelle:'',von:0,bis:0,...(o.kosten||{}),[b]:n||0};if(!eigeneKosten)o.kosten.quelle=''}return geaendert()}
}
const eingabe=document.createElement('input');eingabe.type='file';eingabe.hidden=true;
eingabe.onchange=async()=>{const l=[...eingabe.files],zweck=eingabe.dataset.zweck;eingabe.value='';if(!l.length)return;try{if(zweck==='dxf')return liesDxf(await l[0].text(),l[0].name);melde(l.length===1?'«'+l[0].name+'» wird hochgeladen …':l.length+' Dateien werden hochgeladen …',{bleibt:true});const r=[];for(const d of l)r.push(await hochladen(d));melde('');if(zweck==='bild'){const plan=nachName(r,/lageplan|b-?plan|bebauungsplan|kataster|flurst/i)[0];await setzeUnterlage(plan);if(r.length>1)melde(r.length+' Unterlagen liegen auf dem Desktop des Projekts. Hinterlegt ist «'+plan.name+'»; die anderen liest das Office unter «Festsetzungen».',{bleibt:true})}else await lese(r)}catch(e){melde('Nicht hochgeladen: '+e.message,{schlecht:true})}};
document.body.append(eingabe);
root.addEventListener('change',async e=>{
  const t=e.target;if(t.closest('.mb-zeichnung'))return;
  if(t.dataset.titel!==undefined){const w=t.value.trim();if(w){studie.titel=w;const x=studien.find(q=>q.id===studie.id);if(x)x.titel=w;dirty=true;void speichern()}return}
  if(t.dataset.studie!==undefined)return oeffne(t.value);if(t.dataset.bildWahl!==undefined){const f=dateien.find(x=>x.id===t.value);if(f)await setzeUnterlage(f);return}
  const f=t.closest('[data-f]'),r=f&&st.festsetzungen.find(x=>x.id===f.dataset.f);if(r&&t.dataset.fwert!==undefined){r.wert=t.value.trim();r.zahl=['th','gh','grz','gfz','vollgeschosse','wohnungen'].includes(r.art)?z(t.value):null;return geaendert()}if(r&&t.dataset.fgilt!==undefined){r.gilt=t.value;r.giltText='';return geaendert()}
  if(t.dataset.vname!==undefined){const v=aktive();if(v&&t.value.trim()){v.name=t.value.trim();geaendert()}return}if(t.dataset.achse!==undefined){achseY=t.value;return zeige()}
  if(t.dataset.zeige!==undefined){const w=new Set(auswahlBlatt().zeigen);t.checked?w.add(t.dataset.zeige):w.delete(t.dataset.zeige);st.blatt.zeigen=[...w].slice(0,6);return geaendert()}if(t.dataset.emp!==undefined){st.blatt.empfehlung=t.dataset.emp;return geaendert()}
  if(t.dataset.k&&!t.dataset.k.startsWith('neu.'))setze(t.dataset.k,t.value,t);
});
root.addEventListener('submit',e=>{const f=e.target.closest('[data-eigen]');if(!f)return;e.preventDefault();const art=f.querySelector('[data-k="neu.art"]').value,w=f.wert.value.trim(),g=f.querySelector('[data-k="neu.gilt"]')?.value||'alle';if(!w)return;st.festsetzungen.push({id:neueId('r'),art,wert:w,zahl:['th','gh','grz','gfz','vollgeschosse','wohnungen'].includes(art)?z(w):null,gilt:g,quelle:{name:'eigene Angabe'},stand:'bestaetigt',von:'person'});geaendert()});
root.addEventListener('click',async e=>{
  const nr=e.target.closest('.mb-nr');if(nr){aktiv={art:'vorschlag',i:Number(nr.dataset.vorschlag)};auswahl='';return zeige()}
  const b=e.target.closest('button');if(!b||b.closest('.mb-zeichnung'))return;const d=b.dataset;
  if(d.schritt){schritt=d.schritt;auswahl='';if(schritt==='grund'||schritt==='regeln')zeichnen.modus('plan');else if(schritt==='varianten'&&!aktiv&&st.varianten.length)aktiv={art:'variante',id:st.varianten[0].id};zeige();if(matchMedia('(max-width:900px)').matches)root.scrollIntoView({block:'start'});return}
  if(d.werkzeug)return zeichnen.werkzeug(d.werkzeug);if(d.neuArt){wunsch=d.neuArt==='hoehe'?'':d.neuArt;for(const x of root.querySelectorAll('[data-neu-art]'))x.setAttribute('aria-pressed',String(x===b));return zeichnen.werkzeug(d.neuArt==='hoehe'?'hoehe':['baufenster','zone','nachbar'].includes(d.neuArt)?'rechteck':'vieleck',{art:d.neuArt})}
  if(d.waehle){wunsch='';auswahl=auswahl===d.waehle?'':d.waehle;zeichnen.werkzeug('auswahl');return zeige()}if(d.loesche)return loesche(d.loesche);
  if(d.bildWeg!==undefined){merke();st.bild=null;zeichnen.setzeBild(null);return geaendert()}if(d.hoch){eingabe.dataset.zweck=d.hoch;eingabe.multiple=d.hoch==='lesen';eingabe.accept=d.hoch==='dxf'?'.dxf':'.pdf,.png,.jpg,.jpeg,.webp';return eingabe.click()}
  if(d.erkenne!==undefined)return void erkennePlan();
  if(d.einruecken!==undefined){merke();let n=0;for(const g of st.flaechen.filter(x=>x.art==='grundstueck')){const p=K.einruecken(g.p,3);if(p){n++;st.flaechen.push({id:neueId('f'),art:'baufenster',name:'BF '+n,haus:'Haus '+n,von:'gerechnet',p})}}geaendert();return melde(n?'Baufenster mit 3 m Abstand zur Grenze angelegt; die Abstandsflächen prüft das Office danach genau.':'Das Grundstück hat eine einspringende Ecke. Bitte das Baufenster zeichnen.',{schlecht:!n})}
  if(d.lesen!==undefined)return lese([...root.querySelectorAll('[data-lies]:checked')].map(x=>dateien.find(f=>f.id===x.dataset.lies)).filter(Boolean));if(d.lesenHalt!==undefined){if(liest)liest.halt=true;return}
  const f=b.closest('[data-f]'),r=f&&st.festsetzungen.find(x=>x.id===f.dataset.f);if(r&&d.stelle!==undefined)return stelle(r);if(r&&d.stimmt!==undefined){if(r.gilt==='?')return melde('Bitte zuerst zuordnen, für welches Baufenster das gilt.',{schlecht:true});r.stand='bestaetigt';return geaendert()}if(r&&d.giltNicht!==undefined){if(r.von==='ki')r.stand='verworfen';else st.festsetzungen=st.festsetzungen.filter(x=>x!==r);return geaendert()}if(d.wieder!==undefined){for(const x of st.festsetzungen)if(x.stand==='verworfen')x.stand='offen';return geaendert()}
  if(d.wichtig){st.wichtig[d.wichtig]=Number(d.n);return geaendert()}if(d.suche!==undefined)return suche();if(d.sucheHalt!==undefined){if(sucheLaeuft)sucheLaeuft.halt=true;return}
  if(d.vorschlag!==undefined){aktiv={art:'vorschlag',i:Number(d.vorschlag)};auswahl='';return zeige()}if(d.behalte!==undefined){behalte(Number(d.behalte));geaendert();return melde('Behalten. Rechts lässt sie sich ändern.')}if(d.variante){aktiv={art:'variante',id:d.variante};auswahl='';return zeige()}
  if(d.doppelt!==undefined){const v=aktive();if(!v)return;merke();const n={...JSON.parse(JSON.stringify(v)),id:neueId('v'),name:(v.name+' B').slice(0,60)};st.varianten.push(n);aktiv={art:'variante',id:n.id};return geaendert()}if(d.vweg!==undefined){merke();st.varianten=st.varianten.filter(x=>x.id!==aktiv.id);aktiv=st.ergebnis?.vorschlaege?.length?{art:'vorschlag',i:0}:null;return geaendert()}
  if(d.hochWie!==undefined){const v=zurVariante(),h=v?.haeuser[Number(d.hochWie)],{feld:F,regeln:G}=rechne(),bf=F.baufenster.find(q=>q.id===h?.bf);if(!h||!bf)return;nachGelaende(h);const t=K.hoechsteTraufe(h,bf,F,G);if(t===null)melde('An dieser Stelle passt das Haus nicht: die Abstandsfläche reicht über die Grenze.',{schlecht:true});else h.traufe=Math.floor(t*100)/100;return geaendert()}
  if(d.kosten!==undefined)return holeKosten();if(d.druck!==undefined){await speichern();document.documentElement.classList.add('mb-druckt');window.print();document.documentElement.classList.remove('mb-druckt');return}
  if(d.dxf!==undefined||d.ifc!==undefined){const x=blattDaten(),v=x.varianten[x.empfehlung];if(!v)return melde('Erst eine Variante wählen.',{schlecht:true});const o={flaechen:st.flaechen,haeuser:v.haeuser,feld:x.feld,regeln:x.regeln,versatz:st.versatz};return d.dxf!==undefined?laden(B.dxf(o),dateiName('dxf'),'application/dxf'):laden(B.ifc({...o,name:projekt.name,nummer:projekt.number}),dateiName('ifc'),'application/x-step')}
  if(d.angaben!==undefined)return inAngaben();if(d.neuLaden!==undefined){dirty=false;return oeffne(studie.id)}
  if(d.studieNeu!==undefined){await speichern();return anlegen('Machbarkeit '+projekt.name+' '+(studien.length+1))}
  if(d.archiv!==undefined){if(b.dataset.sicher!=='1'){b.dataset.sicher='1';b.textContent='Wirklich archivieren?';setTimeout(()=>{if(b.isConnected){b.dataset.sicher='';b.textContent='Archivieren'}},4000);return}const x=await sb.from('office_machbarkeiten').update({archiviert:true}).eq('id',studie.id).select('id');if(x.error)return melde('Nicht archiviert: '+x.error.message,{schlecht:true});studien=studien.filter(q=>q.id!==studie.id);studie=null;return studien.length?oeffne(studien[0].id):beginn()}
});
window.TBA_OFFICE_TOOL=Object.freeze({kind:'machbarkeit',revision:()=>studie?.server_revision||0,pending:()=>dirty||!!speichert,flush:()=>speichern()});
void start();
})();
