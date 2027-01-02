/* TBA Office · Vorschriften (25.12.2026, Claude, auf Wunsch von Edgar Martínez). Man fragt nach der Treppe, nicht nach dem Artikel: Die Seite beginnt
   mit den Themen eines Hauses, je Thema die Sätze, die beim Entwerfen zählen, jeder mit seiner Fundstelle. Ein Klick zeigt den amtlichen Wortlaut
   der Stelle, ein zweiter den ganzen Artikel. Dazu Suche, Inhaltsverzeichnis, Vergleich der Länder und was eine neue Fassung geändert hat.
   Sätze: vorschriften-themen.js; Lesen und Prüfen: vorschriften-kern.js; Wortlaut: office_vorschriften und office_vorschrift_teile (Migration
   20261225070000), jede Nacht verglichen. Ein Satz erscheint nur, solange sein Anker im geltenden Text steht. Nur lesen.
     ?projekt=<id>  Land und Gebäudeklasse des Projekts     ?themen=rettungsweg,treppe     ?stelle=by-baybo:36:2     ?gesetz=by-baybo
     ?frage=…       &karte=<Aufgabe>  der Weg zurück zur Karte                              ?aenderung=by-baybo:2027-01-01
     ?urteile=neu | by-baybo:6 | Dachterrasse  was die Gerichte dazu gesagt haben (Funktion office-rechtsprechung, amtliche Datenbanken)
   Richtlinien und Technische Baubestimmungen: ?stelle=bund-mlar:4-1:4.1.2, ?stelle=by-baytb:anlage-a-4-2-3bay; darüber steht, was sie im Land gelten.
     ?pruefen=1 | hoehe:9.8,wohnungen:8     am eigenen Haus prüfen, &zu=aufzug springt dorthin; ?laender=zahlen  dieselben Regeln in allen Ländern (vorschriften-haus.js)
     ?gesetze=alle  alle im Wortlaut     ?laender=bauordnung  eine Sache in allen Ländern     ?stelle=by-baybo:32&gegen=NW  daneben der Paragraf eines anderen Landes */
(()=>{
'use strict';
const K=window.TBA_VORSCHRIFTEN,L=window.TBA_VORSCHRIFTEN_LAENDER,P=window.TBA_VORSCHRIFTEN_PRUEFEN,sb=window.MINDS_SUPABASE,root=document.getElementById('vs'),inApp=!!window.WINDOW_NATIVE?.available,IM_REITER=window.self!==window.top&&window.name!=='tba-werkzeug';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,s=v=>v===null||v===undefined?'':String(v),esc=t=>s(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=q=>root.querySelector(q),heute=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'}),wahr=(n,e,m)=>n+' '+(n===1?e:m);
const NAMEN=L?.NAMEN||{};
const TEIL='vorschrift_id,schluessel,nr,titel,gliederung,inhalt,gilt_ab,gilt_bis',MERK='tba-office-vorschriften-v1',anfang=new URLSearchParams(location.search),KARTE=UUID.test(anfang.get('karte')||'')?anfang.get('karte'):'';
const st={projekt:null,projekte:[],land:'BY',landFest:false,gk:0,gkAus:'',kopf:new Map(),teile:new Map(),verzeichnis:new Map(),auf:new Set(),alleGk:false,fokus:false,urteile:new Map()};
const merk=()=>{try{return JSON.parse(localStorage.getItem(MERK)||'{}')||{}}catch{return {}}},merke=x=>{try{localStorage.setItem(MERK,JSON.stringify({...merk(),...x}))}catch{}};
const muss=r=>{if(r?.error)throw Error(r.error.message||s(r.error));return r?.data};
const zurueck=()=>st.projekt?KARTE?['./app/#section=work&project='+st.projekt.id+'&task='+KARTE,'Zur Karte']:['./app/#section=work&project='+st.projekt.id,'Zum Projekt']:['./app/#section=tools','Werkzeuge'];
function fehler(text){root.innerHTML='<div class="pb-wrap">'+(IM_REITER?'':'<a class="pb-back" href="'+zurueck()[0]+'">‹ '+zurueck()[1]+'</a>')+'<div class="pb-banner warn">'+esc(text)+'</div></div>'}
let meldeUhr=0;function melde(t){const e=$('[data-melde]');if(!e)return;clearTimeout(meldeUhr);e.textContent=t;meldeUhr=setTimeout(()=>{if(e.isConnected)e.textContent=''},2600)}

// ---------- Adresse und Sicht ----------
function sicht(){const p=new URLSearchParams(location.search),[art,wert]=Object.entries({stelle:p.get('stelle'),gesetz:p.get('gesetz'),aenderung:p.get('aenderung'),frage:p.get('frage'),themen:p.get('themen'),laender:p.get('laender'),gesetze:p.get('gesetze'),urteile:p.get('urteile'),pruefen:p.get('pruefen')}).find(x=>x[1])||[];return art?{art,wert,marken:p.get('marken')||'',vergleich:p.get('vergleich')==='1',gegen:NAMEN[p.get('gegen')]?p.get('gegen'):'',zu:p.get('zu')||''}:{art:'start',wert:''}}
function adresse(x={}){const p=new URLSearchParams();if(st.projekt)p.set('projekt',st.projekt.id);if(KARTE)p.set('karte',KARTE);for(const [k,v] of Object.entries(x))if(v)p.set(k,v);return '?'+p.toString().replace(/%2C/g,',').replace(/%3A/g,':')}
function geh(x,{ersetzen=false}={}){const a=adresse(x);if(a!==location.search)history[ersetzen?'replaceState':'pushState'](null,'',location.pathname+a);void zeige({nach:!ersetzen})}

async function start(){
  if(!sb||!K||!L)return fehler('Office-Verbindung nicht verfügbar.');
  const {data,error}=await sb.auth.getSession(),session=data?.session;
  if(error||!session){if(inApp){void window.WINDOW_NATIVE.call('session.signIn');return fehler('Bitte in der App anmelden.')}if(IM_REITER)return fehler('Bitte in TBA Office neu anmelden.');location.href='./';return}
  try{
    const [mi,ko,pr]=await Promise.all([sb.from('office_members').select('user_id,is_active').eq('user_id',session.user.id).maybeSingle(),
      sb.from('office_vorschriften').select('id,land,kuerzel,titel,einheit,gruppe,url,muster,gilt_ab,stand,angekuendigt,fassungen,teile_anzahl,geprueft_am,sortierung,fehler').order('sortierung'),
      sb.from('office_projects').select('id,number,name,status').order('number').limit(300)]);
    if(!mi.data?.is_active)return fehler('Kein Zugriff auf TBA Office.');
    for(const v of muss(ko)||[])if(v.teile_anzahl)st.kopf.set(v.id,K.kopf(v));st.projekte=muss(pr)||[];
    const m=merk(),p=UUID.test(anfang.get('projekt')||'')?anfang.get('projekt'):[...anfang.keys()].length?'':s(m.projekt);
    if(NAMEN[m.land])st.land=m.land;if(anfang.get('land')&&NAMEN[anfang.get('land')])st.land=anfang.get('land');
    if(p)await nimmProjekt(p);
    rahmen();await zeige();
    window.addEventListener('popstate',()=>void zeige({nach:true}));
  }catch(e){console.error('Vorschriften',e);fehler('Die Vorschriften sind gerade nicht erreichbar. Bitte noch einmal öffnen.')}
}
/* Land und Gebäudeklasse eines Projekts: aus den Angaben, dem Projektstartvermerk und der Machbarkeit. Was dort nicht steht, wählt man hier; das merkt sich
   nur dieses Gerät. */
async function nimmProjekt(id){
  st.projekt=st.projekte.find(p=>p.id===id)||null;st.landFest=false;st.gk=0;st.gkAus='';st.gkProjekt=0;if(!st.projekt)return haus?.nimm(null);
  const pid=st.projekt.id,leise=async q=>{try{const r=await q;return r.error?null:r.data}catch{return null}},m=merk();
  const [an,dok,mb,tp]=await Promise.all([leise(sb.from('office_projekt_angaben').select('schluessel,wert,fundstelle').eq('project_id',pid).in('schluessel',['ort','haus','haus_gelesen','haus_modell','aufgabe','baurecht','phase'])),leise(sb.from('office_projektdokumente').select('id').eq('project_id',pid).eq('art','projektstartvermerk').limit(5)),
    leise(sb.from('office_machbarkeiten').select('id,titel,ort:state->ort,belege:state->belege,masse:state->masse').eq('project_id',pid).eq('archiviert',false).order('updated_at',{ascending:false}).limit(1)),
    leise(sb.from('office_terminplan_instances').select('phase,updated_at,entwurf:state->project->entwurf').eq('project_id',pid).eq('is_archived',false).order('updated_at',{ascending:false}).limit(20))]);
  const angabe=k=>(an||[]).find(x=>x.schluessel===k)||null,ort=angabe('ort')?.wert,gelesen=angabe('haus_gelesen')?.wert||null;nimmLand(ort,gelesen,mb?.[0]?.ort,m.je?.[pid]?.land);
  if(dok?.length){const z=await leise(sb.from('office_projektdokument_zeilen').select('daten').in('dokument_id',dok.map(d=>d.id)).eq('daten->>code','P-GKL').limit(3));st.gk=(z||[]).map(x=>K.klasseAus(x.daten?.festlegung)).find(Boolean)||0;if(st.gk){st.gkAus='Projektstartvermerk';st.gkProjekt=st.gk}}
  // Die Phase, in der das Projekt steht: die des zuletzt geänderten Terminplans (ein Entwurf zählt nicht), sonst die, mit der es begonnen hat.
  const phase=phaseAus(s((tp||[]).find(p=>p.entwurf!==true&&phaseAus(p.phase))?.phase||gelesen?.phase?.lph||angabe('phase')?.wert?.beginn));
  haus?.nimm(pid,angabe('haus'),mb?.[0]||null,{gelesen,modell:angabe('haus_modell')?.wert||null,ort,aufgabe:angabe('aufgabe')?.wert,baurecht:angabe('baurecht')?.wert,phase});if(!st.gk&&haus?.klasse()){st.gk=haus.klasse();st.gkAus='Haus'}
  if(!st.gk){st.gk=(Array.isArray(mb?.[0]?.belege)?mb[0].belege:[]).map(b=>K.klasseAus(b?.satz)).find(Boolean)||0;if(st.gk)st.gkAus='Machbarkeit'}
  if(m.je?.[pid]?.gk&&!st.gk)st.gk=m.je[pid].gk;
}

/* Das Land: was jemand eingetragen hat, sonst aus der Postleitzahl, sonst was die Unterlagen oder die Machbarkeit sagen. Steht es nirgends, fragt die Seite,
   statt eines anzunehmen; ein auf diesem Gerät gewähltes hilft nur beim Nachlesen. */
function nimmLand(ort,gelesen,studie,gemerkt){
  const land=[ort?.land,L.landAus(ort?.adresse),L.landAus(gelesen?.ort?.adresse),gelesen?.ort?.land,studie?.land].map(s).find(x=>NAMEN[x]);
  if(land){st.land=land;st.landFest=true}else if(NAMEN[gemerkt])st.land=gemerkt;
}
/* LPH 1 steht bei LPH 2, 6 und 7 bei der Vergabe: die Phasen, für die es Themen gibt */
const phaseAus=p=>{const n=Number(/[1-9]/.exec(s(p))?.[0])||0,da=K.PHASEN.map(([k])=>k);return n?da.find(k=>k==='LPH'+n)||(n===1?da[0]:da.filter(k=>Number(k.slice(3))<=n).at(-1)||''):''};

// ---------- Rahmen ----------
function rahmen(){
  const z=zurueck();
  root.innerHTML='<div class="pb-wrap vs'+(st.fokus?' ist-fokus':'')+'" style="--vs-schrift:'+GROESSEN[groesse()]+'">'+(IM_REITER?'':'<a class="pb-back" href="'+z[0]+'">‹ '+z[1]+'</a>')+
    '<header class="vs-kopf"><div class="vs-titel"><p class="kicker">'+esc(st.projekt?st.projekt.number+' '+st.projekt.name:'Werkzeuge · Entwurf')+'</p><h1>'+(IM_REITER&&st.projekt?'Baurecht':'Vorschriften')+'</h1></div>'+
    '<form class="vs-suche" role="search" data-suche><label class="sr" for="vsFrage">Suchen</label><input id="vsFrage" type="search" class="pb-input" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="Treppe, Geländer, § 34 BauGB"></form></header>'+
    '<div class="vs-leiste"><nav class="vs-wege" aria-label="Ansicht" data-wege></nav><div class="vs-lage" data-lage></div></div><div class="vs-platz"><nav class="vs-verz" aria-label="Themen" data-verz></nav><section class="vs-inhalt" data-inhalt></section></div><p class="vs-melde" data-melde role="status"></p></div>';
  lage();
}
// Steht die Bauordnung des Landes hier im Wortlaut?
const imWortlaut=land=>st.kopf.has(K.BAUORDNUNG[land]);
function lage(){
  const da=Object.keys(NAMEN).filter(imWortlaut),l=[...da,...(da.includes(st.land)?[]:[st.land])].map(k=>[k,NAMEN[k]]),akt=st.projekte.filter(p=>p.status==='aktiv'||p.id===st.projekt?.id);
  // Im Reiter «Baurecht» steht das Projekt fest: Dort gibt es nichts zu wählen.
  if(IM_REITER&&st.projekt&&st.landFest){$('[data-lage]').innerHTML='';return}
  $('[data-lage]').innerHTML=(IM_REITER&&st.projekt?'':'<label><span>Projekt</span><select data-projekt><option value="">ohne</option>'+akt.map(p=>'<option value="'+p.id+'"'+(p.id===st.projekt?.id?' selected':'')+'>'+esc(p.number+' '+p.name)+'</option>').join('')+'</select></label>')+
    '<label><span>Land</span><select data-land>'+l.map(([k,n])=>'<option value="'+k+'"'+(k===st.land?' selected':'')+'>'+esc(n)+'</option>').join('')+(l.length===da.length&&l.length<Object.keys(NAMEN).length?'<option value="mehr">anderes Land …</option>':'')+'</select></label>'+
    '<label><span class="lang">Gebäudeklasse</span><span class="kurz" aria-hidden="true">GK</span><select data-gk aria-label="Gebäudeklasse"><option value="0">alle</option>'+[1,2,3,4,5].map(n=>'<option value="'+n+'"'+(n===st.gk?' selected':'')+'>'+n+'</option>').join('')+'</select></label>';
}
const merkeProjekt=()=>{const pid=st.projekt?.id;merke({projekt:pid||'',...(pid?{je:{...merk().je,[pid]:{...merk().je?.[pid],land:st.land,gk:st.gk}}}:{land:st.land})})};

// ---------- Laden ----------
/* gebraucht: Map Vorschrift → Schlüssel. Was schon da ist, bleibt; was die Datenbank nicht hat, steht als null da. */
async function hole(gebraucht){
  await Promise.all([...gebraucht].map(async([v,l])=>{
    const fehlt=[...l].filter(x=>!st.teile.has(v+' '+x));if(!fehlt.length||!st.kopf.has(v))return;
    const r=muss(await sb.from('office_vorschrift_teile').select(TEIL).eq('vorschrift_id',v).is('gilt_bis',null).in('schluessel',fehlt))||[];for(const x of fehlt)st.teile.set(v+' '+x,r.find(t=>t.schluessel===x)||null);
  }));
}
const teil=async(v,x)=>{await hole(new Map([[v,new Set([x])]]));return st.teile.get(v+' '+x)||null};
async function verzeichnis(v){
  if(!st.verzeichnis.has(v)){const q=(async()=>muss(await sb.from('office_vorschrift_teile').select('schluessel,nr,titel,gliederung,reihenfolge').eq('vorschrift_id',v).is('gilt_bis',null).order('reihenfolge').limit(1000))||[])();st.verzeichnis.set(v,q);q.catch(()=>st.verzeichnis.delete(v))}
  return st.verzeichnis.get(v);
}

// ---------- Zeigen ----------
let lauf=0;
async function zeige({nach=false}={}){
  const x=sicht(),meins=++lauf,ort=$('[data-inhalt]');if(!ort)return;
  $('.vs').dataset.sicht=x.art;if(st.fokus&&x.art!=='stelle')fokus(false);if(x.art!=='frage'&&document.activeElement!==$('#vsFrage'))$('#vsFrage').value='';else if(x.art==='frage'&&$('#vsFrage').value!==x.wert&&document.activeElement!==$('#vsFrage'))$('#vsFrage').value=x.wert;
  verz(x);wege(x);if(nach&&x.art!=='frage')window.scrollTo(0,0);
  const warte=setTimeout(()=>{if(meins===lauf&&!ort.firstElementChild)ort.innerHTML='<p class="meta">Wird geladen …</p>'},250);
  try{
    const html=await({start:startseite,themen:themen,stelle:stelle,gesetz:gesetz,frage:suche,aenderung:aenderung,laender:laenderseite,gesetze:gesetzeseite,urteile:urteilsseite,pruefen:x=>haus?haus.seite(x):''}[x.art])(x);
    if(meins!==lauf)return;ort.innerHTML=html;
    if(x.art==='pruefen')haus?.springe(x.zu);
    if(x.art==='stelle')zurStelle(x);if(x.art==='urteile')void ladeUrteile(ort.querySelector('[data-urteile]'));if(x.art==='laender')ort.querySelector('.vs-arten [aria-current]')?.scrollIntoView({inline:'center',block:'nearest'});
    if(nach&&x.art!=='frage'){const h=ort.querySelector('h2');if(h){h.tabIndex=-1;h.focus({preventScroll:true})}}
  }catch(e){if(meins!==lauf)return;console.error('Vorschriften',e);ort.innerHTML='<div class="pb-banner warn">Der Wortlaut ist gerade nicht erreichbar. <button type="button" class="vs-link" data-nochmal>Noch einmal</button></div>'}
  finally{clearTimeout(warte)}
}
// Drei Wege hinein: nach Themen, nach Gesetzen, nach Ländern
function wege(x){
  const hier={start:'t',themen:'t',gesetze:'g',gesetz:'g',stelle:'g',aenderung:'g',laender:'l',urteile:'u',pruefen:'p'}[x.art]||'';
  $('[data-wege]').innerHTML=[...(haus&&st.projekt?[['p','Haus','data-pruefen']]:[]),['t','Themen','data-start'],...(haus&&!st.projekt?[['p','Prüfen','data-pruefen']]:[]),['g','Gesetze','data-gesetze'],['l','Länder','data-laender="'+(haus?'zahlen':'bauordnung')+'"'],['u','Urteile','data-urteile-zu="neu"']].map(([k,n,a])=>'<button type="button" '+a+(k===hier?' aria-current="'+(['start','gesetze','laender','urteile','pruefen'].includes(x.art)?'page':'true')+'"':'')+'>'+n+'</button>').join('');
}
/* Beim Lesen steht links das Buch: das Gesetz (und mit einem Griff ein anderes), ein Feld für Nummer oder Wort, darunter alle Artikel. */
async function buch(x,nav){
  const {v,x:s0}=zerlege(x.wert),kopf=st.kopf.get(v);if(!kopf)return;const l=await verzeichnis(v);if(sicht().art!=='stelle'||zerlege(sicht().wert).v!==v)return;
  if(nav.dataset.buch!==v){
    const da=[...st.kopf.values()].filter(k=>k.land===kopf.land||k.land==='BUND'||k.land===st.land);let pfad=[];nav.dataset.buch=v;nav.setAttribute('aria-label','Inhalt der Vorschrift');
    nav.innerHTML='<div class="vs-buch"><select data-buch aria-label="Gesetz wechseln">'+K.FACH.map(([g,n])=>{const q=da.filter(k=>k.gruppe===g);return q.length?'<optgroup label="'+esc(n)+'">'+q.map(k=>'<option value="'+esc(k.id)+'"'+(k.id===v?' selected':'')+'>'+esc(k.kuerzel+(k.land!=='BUND'&&k.land!==kopf.land?' ('+NAMEN[k.land]+')':''))+'</option>').join('')+'</optgroup>':''}).join('')+'</select><input type="search" data-filter placeholder="Nummer oder Wort" aria-label="Im Inhalt suchen" autocomplete="off"></div>'+
      '<div data-gefiltert>'+l.map(t=>{const g=(t.gliederung||[]).filter(Boolean),neu=g.findIndex((y,i)=>y!==pfad[i]),h=neu<0?'':'<h3>'+esc(K.abschnitt(g[g.length-1]))+'</h3>';pfad=g;return h+zeileVon(v,t)}).join('')+'</div>';
  }
  for(const b of nav.querySelectorAll('[aria-current]'))b.removeAttribute('aria-current');const b=[...nav.querySelectorAll('[data-stelle]')].find(b=>b.dataset.stelle===v+' '+s0);if(b){b.setAttribute('aria-current','true');const o=b.offsetTop;if(o<nav.scrollTop+60||o>nav.scrollTop+nav.clientHeight-60)nav.scrollTop=o-nav.clientHeight/3}
}
// Was nicht passt, verschwindet; eine Überschrift, unter der nichts mehr steht, auch.
function filtere(feld){
  const q=K.falte(feld.value).trim(),ort=(feld.closest('.vs-verz')||feld.closest('.vs-artikel'))?.querySelector('[data-gefiltert]');if(!ort)return;let kopf=[],n=0;
  for(const e of ort.children){if(/^H\d$/.test(e.tagName)){kopf=kopf.filter(h=>h.className<e.className);kopf.push(e);e.hidden=!!q;continue}const passt=!q||K.falte(e.textContent).includes(q);e.hidden=!passt;if(passt){n++;for(const h of kopf)h.hidden=false}}
  let leer=ort.querySelector('.vs-leer');if(!n&&!leer){leer=document.createElement('p');leer.className='vs-leer meta';leer.textContent='Nichts mit diesem Wort in einer Überschrift.';ort.append(leer)}if(leer)leer.hidden=n>0;
}
/* Die Nummer in einem Verzeichnis: ohne «Nr.», das dort jede Zeile trüge; lange («Anlage A 2.2.1.8/1Bay») stehen über dem Titel. */
const zeileVon=(v,t)=>{const nr=s(t.nr).replace(/^Nr\. /,'');return '<button type="button" data-stelle="'+esc(v+' '+t.schluessel)+'"'+(nr.length>9?' class="lang"':/^(?:An|Vor|[A-Z] .{6})/.test(nr)?' class="mittel"':'')+'><small>'+esc(nr).replace(/([A-D]) (?=\d)/g,'$1\u00a0')+'</small><span>'+K.zeichen(K.titelVon(t)[0]||(/\d/.test(nr)?'(ohne Titel)':''))+'</span></button>'};
// Hat das Thema für dieses Land etwas zu sagen?
// Ein Land ohne eigene Sätze: die Paragrafen seiner Vorschriften und die Richtlinien, auf denen die bayerischen Sätze beruhen
const FELD={BY:'by',BW:'bw'},ohneSaetze=land=>!FELD[land];
const betrifft=t=>!!(t.bund||t[FELD[st.land]]||t.verweis?.[st.land]||ohneSaetze(st.land)&&t.by&&(imWortlaut(st.land)||K.mitRichtlinie(t)));
function verz(x){
  const nav=$('[data-verz]');if(x.art==='stelle')return void buch(x,nav).catch(()=>{});nav.dataset.buch='';nav.setAttribute('aria-label','Themen');
  const offen=new Set(x.art==='themen'?x.wert.split(','):[]);
  nav.innerHTML='<button type="button" class="vs-alle" data-start>Alle Themen</button>'+K.GRUPPEN.map(([g,n])=>'<h3>'+esc(n)+'</h3><ul>'+K.THEMEN.filter(t=>t.gruppe===g&&(betrifft(t)||offen.has(t.id))).map(t=>'<li><button type="button" data-thema="'+t.id+'"'+(offen.has(t.id)?' aria-current="true"':'')+'>'+esc(t.name)+'</button></li>').join('')+'</ul>').join('');
  const n=nav,da=n.querySelector('[aria-current]');if(da&&(da.offsetTop<n.scrollTop||da.offsetTop>n.scrollTop+n.clientHeight-60))n.scrollTop=da.offsetTop-n.clientHeight/3;
}
/* Beschlossene Änderungen: vor dem Tag als Ankündigung, danach nur, solange hier noch der alte Wortlaut steht. themenIds: nur, wenn sie eines davon betreffen. */
const quelleVon=w=>{const q=K.quelle(w,st.kopf.get(w.v));return esc(q.titel)+', <a href="'+esc(q.url)+'" target="_blank" rel="noopener">'+esc(q.fundstelle)+'</a>'};
// Ab wann sie gilt; ohne Tag, solange ihn niemand kennt
const abWann=w=>K.abWann(w,st.kopf.get(w.v));
const imWechsel=()=>K.WECHSEL.filter(w=>K.laender(st.land).some(l=>w.v.startsWith(l.toLowerCase()+'-'))&&(st.kopf.size?K.wechsel(st.kopf.get(w.v),heute()).includes(w):heute()<w.ab));
const undListe=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' und '+l[l.length-1];
function wechsel(themenIds=null){
  const je=new Map();for(const w of imWechsel().filter(w=>!themenIds||w.themen.some(t=>themenIds.includes(t))))je.set(w.id||w.ab,[...(je.get(w.id||w.ab)||[]),w]);
  const zeile=([id,l])=>{
    const w=l[0],[vorn,mitte,ende]=K.ansage(w,heute(),undListe(l.map(w=>esc(w.name))),st.kopf.get(w.v)),antrag=l.filter(w=>w.antrag),kurz=w=>esc(K.kuerzel(w.v));
    // Auf der ersten Seite nur, was kommt; über einem Thema auch, für welche Vorhaben es gilt
    const wofuer=!themenIds?[]:[antrag.length?l.length>1?'Bei '+undListe(antrag.map(kurz))+' zählt der Tag des Bauantrags.':esc(w.tag):'',...l.filter(w=>w.tag&&!w.antrag).map(w=>esc(w.tag))].filter(Boolean);
    return '<p><b>'+vorn+'</b>'+(l.length>1?mitte.replace(' gilt ',' gelten '):mitte)+(abWann(w)===K.OFFEN?'.':ende)+wofuer.map(x=>' '+x).join('')+' <button type="button" class="vs-link" data-aenderung="'+esc((l.length>1?'alle':w.v)+':'+id)+'">Alle Änderungen</button></p>'};
  // Was ein Land auf seiner Seite selbst mit Tag ankündigt
  const dort=themenIds?[]:[...st.kopf.values()].filter(v=>v.land===st.land).flatMap(v=>{const l=K.kommend(v),da=l.filter(x=>x.ab<=heute());return [...da.slice(-1),...l.slice(da.length,da.length+1)].map(x=>[x.ab,v])}).map(([ab,v])=>'<p><b>'+K.tagWort(ab,heute())+'</b> '+(heute()<ab?'ändert sich: ':'gilt in neuer Fassung: ')+esc(v.kuerzel)+'.'+K.nochAlt(ab,heute())+' <button type="button" class="vs-link" data-gesetz="'+esc(v.id)+'">Welche Paragrafen</button></p>');
  return je.size||dort.length?'<div class="vs-wechsel">'+[...je].map(zeile).join('')+dort.join('')+'</div>':'';
}
function startseite(){
  const hier=K.laender(st.land),koepfe=[...st.kopf.values()].filter(v=>hier.includes(v.land)),neu=koepfe.flatMap(v=>(v.fassungen||[]).map(f=>({v,f}))).filter(x=>s(x.f.am)>new Date(Date.now()-3e10).toISOString().slice(0,10)).sort((a,b)=>s(b.f.am).localeCompare(s(a.f.am))).slice(0,6);
  return wechsel()+(imWortlaut(st.land)||!koepfe.length?'':'<p class="vs-nur-bund">'+anderesLand()+'</p>')+'<div class="vs-gruppen">'+K.GRUPPEN.map(([g,n])=>{const l=K.THEMEN.filter(t=>t.gruppe===g&&betrifft(t));return l.length?'<section><h2>'+esc(n)+'</h2><ul>'+l.map(t=>'<li><button type="button" data-thema="'+t.id+'">'+esc(t.name)+'</button></li>').join('')+'</ul></section>':''}).join('')+'</div>'+
    (neu.length?'<section class="vs-neu"><h2>Zuletzt geändert</h2><ul>'+neu.map(({v,f})=>'<li><button type="button" class="vs-link" data-aenderung="'+esc(v.id+':'+f.ab)+'">'+esc(v.kuerzel)+'</button> <span>'+(f.genau?'ab ':'gelesen am ')+K.datum(f.ab)+' · '+wahr((f.geaendert||[]).length+(f.neu||[]).length+(f.entfallen||[]).length,K.stueckName(v),K.stueckName(v,true))+'</span></li>').join('')+'</ul></section>':'')+
    (koepfe.length?'':'<p class="meta">Der Wortlaut ist noch nicht da.</p>');
}
function gesetzeseite(){
  const hier=K.laender(st.land),alle=[...st.kopf.values()].filter(v=>hier.includes(v.land)),koepfe=alle.filter(v=>v.gruppe!=='muster');
  return '<h2 class="sr">Gesetze</h2><section class="vs-gesetze">'+(koepfe.length?'<div class="vs-fach">'+K.FACH.map(([g,n])=>{const l=koepfe.filter(v=>v.gruppe===g).sort((a,b)=>(a.land==='BUND')-(b.land==='BUND')||a.sortierung-b.sortierung);return l.length?'<div><h3>'+esc(n)+'</h3><ul>'+l.map(gesetzZeile).join('')+'</ul></div>':''}).join('')+'</div>':'<p class="meta">Der Wortlaut ist noch nicht da.</p>')+'<p class="meta">'+esc(verglichen(koepfe))+(imWortlaut(st.land)?'':' '+anderesLand())+'</p></section>'+nurDort()+dieMuster(alle.filter(v=>v.gruppe==='muster'));
}
/* Muster gelten in keinem Land. Zuerst, was hier fehlt: Dort zeigt das Muster, was die Verordnung des Landes ungefähr verlangt. */
function dieMuster(l){
  if(!l.length)return '';const f=muster(),fehlt=l.filter(v=>f.has(v.id)),uebrig=l.filter(v=>!f.has(v.id));
  return '<details class="vs-muster"'+(fehlt.length?' open':'')+'><summary>'+esc(K.FACH.find(([g])=>g==='muster')[1])+'</summary><p class="meta">Ein Muster gilt erst, wenn ein Land es übernimmt.'+(fehlt.length&&uebrig.length?' Zuerst die, deren Gegenstück aus '+esc(NAMEN[st.land])+' hier nicht im Wortlaut steht.':'')+'</p><ul>'+[...fehlt,...uebrig].map(gesetzZeile).join('')+'</ul></details>';
}
// Welche Muster in diesem Land eine Vorschrift vertreten, die hier nicht im Wortlaut steht; und was die Suche deshalb durchsucht
const muster=()=>L.musterFuer(st.land,st.kopf),suchbar=(q='')=>{const m=muster(),nennt=/\bmuster|\bm(?:bo|vv|hhr|wr|garvo|feuv)\b/i.test(q);return [...st.kopf.values()].filter(v=>nennt?K.laender(st.land).includes(v.land):K.hierher(v,st.land,m)).map(v=>v.id)};
// Was das Office für dieses Land nicht im Wortlaut hat, mit dem Weg zur amtlichen Seite
function nurDort(){
  const da=new Set(),l=L.ARTEN.map(([a])=>L.eintrag(st.land,a,st.kopf)).filter(e=>e&&!e.v&&e.kuerzel&&!da.has(e.kuerzel)&&da.add(e.kuerzel));
  return l.length?'<section class="vs-nur-dort"><h3>'+esc(NAMEN[st.land])+', auf der amtlichen Seite</h3><ul>'+l.map(e=>'<li><a href="'+esc(e.url)+'" target="_blank" rel="noopener"><b>'+esc(e.kuerzel)+'</b><span>'+esc(e.titel)+' ↗</span></a></li>').join('')+'</ul></section>':'';
}
const ohneZusatz=v=>v.titel.replace(/ \(.*\)$/,''),gesetzZeile=v=>'<li><button type="button" data-gesetz="'+esc(v.id)+'"><b>'+esc(v.kuerzel).replace('Feuerwehrf','Feuerwehr&shy;f')+'</b><span>'+esc(ohneZusatz(v))+'</span></button></li>';
const portal=(land=st.land)=>'<a href="'+esc(L.PORTAL[land][1])+'" target="_blank" rel="noopener">'+esc(L.PORTAL[land][0])+' ↗</a>';
const anderesLand=()=>'Für '+esc(L.wen(st.land))+' hat das Office nur das Bundesrecht und die Richtlinien: '+portal()+' lässt sich nicht automatisch lesen.';
function verglichen(l){
  const z=l.filter(v=>v.id!=='bw-lbo'&&!K.ABLAGE.has(v.id)&&v.geprueft_am).map(v=>v.geprueft_am).sort()[0];
  return 'Amtliche Texte'+(z?', zuletzt am '+new Date(z).toLocaleDateString('de-DE',{timeZone:'Europe/Berlin',day:'2-digit',month:'2-digit',year:'numeric'})+' mit der Quelle verglichen':'')+'; Richtlinien, VOB und Datenschutz einmal in der Woche.'+(l.some(K.blattgesetz)?' Das Gesetzblatt des Landes liest das Office jede Nacht; ist etwas verkündet und hier noch nicht eingearbeitet, steht es am Gesetz.':l.some(K.vonHand)?' Neue Änderungen am Landesrecht trägt das Office hier nicht von selbst nach; die Fassung steht über jedem Gesetz.':'')+' Verbindlich ist die Verkündung.';
}

// ---------- Themen ----------
async function themen(x){
  const l=K.namen(x.wert);if(!l.length)return '<h2>Dieses Thema gibt es nicht.</h2>';
  const beide=l.some(t=>t.by&&t.bw),vergl=x.vergleich&&beide,laender=vergl?['BY','BW','BUND']:K.laender(st.land);
  let ohne=false,dort=new Map();try{await hole(K.gebraucht(l,laender));if(!vergl)await haus?.laden();if(ohneSaetze(st.land)&&!vergl){if(P){const g=new Map();for(const z of l.flatMap(t=>P.saetze(t.id,st.land)))(g.get(z.v)||g.set(z.v,new Set()).get(z.v)).add(z.s);await hole(g)}for(const t of l)dort.set(t.id,await paragrafenZu(t,st.land))}}catch(e){console.warn('Wortlaut',e);ohne=true}
  return '<div class="vs-ober"><button type="button" class="vs-link vs-zurueck" data-start>‹ Alle Themen</button>'+(beide&&FELD[st.land]?'<button type="button" class="vs-link" data-vergleich aria-pressed="'+vergl+'">'+(vergl?'Nur '+esc(NAMEN[st.land]):'Mit '+esc(st.land==='BY'?NAMEN.BW:NAMEN.BY)+' vergleichen')+'</button>':'')+'</div>'+
    wechsel(l.map(t=>t.id))+(ohne?'<div class="pb-banner warn">Der Wortlaut ist gerade nicht erreichbar. Die Sätze sind deshalb nicht mit dem geltenden Text verglichen.</div>':'')+l.map(t=>einThema(t,vergl,ohne,dort.get(t.id))).join('');
}
/* Ein Land ohne eigene Sätze: die Paragrafen seines Rechts zur selben Sache, gefunden über die Artikel, auf denen die bayerischen Sätze beruhen. */
async function paragrafenZu(t,land){
  const da=new Set(),r=[];
  for(const z of K.zeilen(t,'BY')){const q=z.v+' '+z.s;if(da.has(q))continue;da.add(q);const e=K.richtlinie(z.v)?L.eigeneStelle(z.v,z.s,land,st.kopf):null,x=e?{v:e.v,t:(await verzeichnis(e.v)).find(y=>y.schluessel===e.s)}:await gegenstueck(z.v,z.s,land);if(x?.t&&!r.some(y=>y.v===x.v&&y.t.schluessel===x.t.schluessel))r.push(x)}
  return r.sort((a,b)=>st.kopf.get(a.v).sortierung-st.kopf.get(b.v).sortierung||a.t.reihenfolge-b.t.reihenfolge);
}
/* Der Paragraf eines anderen Landes zur selben Sache: {v, t} oder null */
async function gegenstueck(v,x,land){
  const von=v.split('-')[0].toUpperCase(),g=L.geschwister(v,st.kopf),ziel=g.laender.find(y=>y.land===land);if(!ziel)return null;
  const [hier,dort]=await Promise.all([verzeichnis(v),verzeichnis(ziel.v)]),paar=g.art==='bauordnung'?L.paar(von,x,land):undefined;
  const t=paar!==undefined?dort.find(y=>y.schluessel===paar):K.verwandt(hier.find(y=>y.schluessel===x)?.titel,dort,ziel.teil);return t?{v:ziel.v,t}:null;
}
function einThema(t,vergl,ohne,dort=null){
  const land=FELD[st.land],folge=Object.keys(t).filter(k=>k==='bund'||(vergl?k==='by'||k==='bw':k===land)),wer={by:'BY',bw:'BW',bund:'BUND'};
  const teile=folge.map(k=>[k,saetze(t,wer[k],ohne)]).filter(x=>x[1]),nebeneinander=vergl&&t.by&&t.bw,spalten=teile.filter(x=>x[0]!=='bund'),bund=teile.find(x=>x[0]==='bund');
  const block=([k,h],titel)=>(titel?'<h3>'+esc(k==='bund'?'Bund':NAMEN[wer[k]])+'</h3>':'')+h,vw=[...(t.verweis?.[vergl?'BW':st.land]||[]),...(t.verweis?.alle||[])],p=L.PORTAL[vergl?'BW':st.land];
  const hier=!vergl&&ohneSaetze(st.land)&&P?saetze(t,st.land,ohne,P.saetze(t.id,st.land)):'';
  const versteckt=!st.gk||st.alleGk?0:folge.flatMap(k=>K.zeilen(t,wer[k])).filter(z=>!K.gkPasst(z,st.gk)).length;
  const amHaus=!vergl&&!ohne&&haus?haus.zumThema(t.id):'';
  return '<article class="vs-thema" data-thema-id="'+t.id+'"><h2>'+esc(t.name)+'</h2>'+amHaus+
    (nebeneinander?(bund&&folge[0]==='bund'?block(bund,true):'')+'<div class="vs-spalten">'+spalten.map(x=>'<div>'+block(x,true)+'</div>').join('')+'</div>'+(bund&&folge[0]!=='bund'?block(bund,true):''):teile.map(x=>block(x,false)).join(''))+
    (hier?'<h3>'+esc(NAMEN[st.land])+'</h3>'+hier:'')+(dort?.length?'<h3>'+(hier?'Die Paragrafen im Ganzen':esc(NAMEN[st.land]))+'</h3><ul class="vs-saetze vs-dort">'+dort.map(({v,t})=>'<li><button type="button" data-stelle="'+esc(v+' '+t.schluessel)+'"><span>'+esc(t.titel)+'</span><em>'+esc(t.nr+' '+st.kopf.get(v).kuerzel)+'</em></button></li>').join('')+'</ul>':'')+
    (teile.length||vw.length||dort?.length||hier?'':'<p class="meta">Dazu hat das Office für '+esc(NAMEN[st.land])+' keinen Text. '+portal()+'</p>')+
    (versteckt?'<p class="vs-mehr"><button type="button" class="vs-link" data-alle-gk>'+wahr(versteckt,'Satz','Sätze')+' für andere Gebäudeklassen</button></p>':'')+
    (haus?.kann()&&!amHaus&&haus.THEMEN.has(t.id)&&!vergl?'<p class="vs-mehr"><button type="button" class="vs-link" data-pruefen-zu="'+t.id+'">'+(st.projekt?'Zum Haus':'Am Haus prüfen')+'</button></p>':'')+
    (t.normen||vw.length?'<p class="vs-dazu">'+[t.normen?'Dazu gehört: '+t.normen.map(esc).join(', ')+'. Der Text dieser Regeln ist nicht frei.':'',vw.length?'Nicht im Office: '+vw.map(esc).join(', ')+(t.verweis?.alle?'.':', <a href="'+esc(p[1])+'" target="_blank" rel="noopener">'+esc(p[0])+' ↗</a>'):''].filter(Boolean).join('<br>')+'</p>':'')+'</article>';
}
const lageVon=z=>K.pruefe(z,st.teile,heute(),st.kopf.get(z.v)||'');
function saetze(t,land,ohne,liste=K.zeilen(t,land)){
  const l=liste.map((z,i)=>({z,id:t.id+'|'+land+'|'+i,lage:ohne?'fehlt':lageVon(z)})).filter(x=>x.lage!=='vorbei'&&(st.alleGk||K.gkPasst(x.z,st.gk))),weg=new Set();if(!l.length)return '';
  return '<ul class="vs-saetze">'+l.map(({z,id,lage})=>{
    const v=st.kopf.get(z.v),x=st.teile.get(z.v+' '+z.s),ort=(x?K.kurz(v,x,z.a):(z.v.startsWith('by-baybo')||v?.einheit==='Art.'?'Art. ':v?.einheit==='Nr.'?'Nr. ':'§ ')+(/\./.test(z.a)?z.a:z.s+(z.a?' Abs. '+z.a:'')))+' '+K.beim(v);
    if(lage==='weg'){const k=z.v+' '+z.s+' '+z.a;if(weg.has(k))return '';weg.add(k);return '<li class="ist-neu"><button type="button" data-stelle="'+esc(k)+'"><span>'+esc(ort)+' hat sich geändert. Bitte dort nachlesen.</span><em>Wortlaut</em></button></li>'}
    const auf=st.auf.has(id),{ab,bis}=K.wann(z,v),chip=ab&&lage!=='gilt'?'<i class="chip chip-att">'+(ab===K.OFFEN?'beschlossen':(lage==='neu'?'seit ':'ab ')+K.datum(ab))+'</i> ':bis?'<i class="chip chip-mute">'+(bis===K.OFFEN?'gilt noch':'bis '+K.datum(new Date(Date.parse(bis+'T12:00:00Z')-864e5).toISOString()))+'</i> ':'';
    return '<li'+(auf?' class="ist-auf"':'')+'><button type="button" data-satz="'+esc(id)+'" aria-expanded="'+auf+'"><span>'+chip+K.betone(z.satz)+'</span><em>'+esc(ort)+'</em></button>'+(auf?wortlaut(z,lage):'')+'</li>'}).join('')+'</ul>';
}
function wortlaut(z,lage){
  const v=st.kopf.get(z.v),x=st.teile.get(z.v+' '+z.s);
  if(lage==='ab'||lage==='neu'){const w=K.WECHSEL.find(w=>w.v===z.v&&w.ab===z.ab),{ab}=K.wann(z,v),offen=ab===K.OFFEN,an=w?null:(v?.angekuendigt||[]).find(x=>x.ab===z.ab&&x.fundstelle);return '<div class="vs-wortlaut"><p class="meta">'+(offen?'Beschlossen, noch nicht verkündet':'Beschlossen und verkündet')+(w?' ('+quelleVon(w)+')':an?' ('+esc(an.fundstelle)+(an.vom?' vom '+K.datum(an.vom):'')+')':'')+
    (offen?'. Es gilt ab dem Tag nach der Verkündung; dann steht der neue Wortlaut hier.':', gilt '+(lage==='neu'?'seit '+K.datum(ab)+'. Der neue Wortlaut folgt, sobald ihn die amtliche Seite zeigt.':'ab '+K.datum(ab)+'. Dann steht der neue Wortlaut hier.'))+(w?.tag?' '+esc(w.tag):'')+'</p></div>'}
  if(!x)return '<div class="vs-wortlaut"><p class="meta">Den Wortlaut hat das Office gerade nicht.'+(v?' <a href="'+esc(K.amtlich(v,{schluessel:z.s}))+'" target="_blank" rel="noopener">Amtliche Seite ↗</a>':'')+'</p></div>';
  return '<div class="vs-wortlaut"><div class="vs-text">'+K.html(K.ausschnitt(K.absatz(x,z.a),z.anker),{eigen:z.v,hier:z.s,liste:[...st.kopf.values()],marken:z.anker})+'</div><p class="vs-fusszeile"><button type="button" class="vs-link" data-stelle="'+esc([z.v,z.s,z.a].join(' '))+'">'+(x.nr.startsWith('A')&&!x.nr.startsWith('Art')?(x.nr.startsWith('Anlage')?'Ganze ':'Ganzer ')+esc(x.nr.split(' ')[0]):'Ganzer '+K.stueckName(v))+'</button>'+kopierknopf(v,x,z.a)+'<span>'+esc(K.fassung(v,x))+'</span></p></div>';
}
const kopierknopf=(v,x,a)=>'<button type="button" class="vs-link" data-kopiere="'+esc(K.fundstelle(v,x,a))+'">Fundstelle kopieren</button>';

// ---------- Artikel ----------
const zerlege=w=>{const [v,x,a='']=s(w).split(':');return {v,x,a}};
// Was eine Richtlinie oder ein Muster im gewählten Land gilt, und ob auf der amtlichen Seite schon eine neue Ausgabe steht
const gilt=v=>{const r=L.rolleHtml(L.rolle(v.id,st.land,st.kopf),st.kopf);return (r?'<p class="vs-gilt">'+r+'</p>':'')+(s(v.fehler).startsWith('neue_ausgabe')?'<p class="vs-wechsel"><b>Auf der amtlichen Seite steht eine neue Ausgabe.</b> Der Text hier ist noch die bisherige.</p>':'')};
async function stelle({wert,gegen}){
  let {v,x,a}=zerlege(wert);const kopf=st.kopf.get(v);if(!kopf)return '<h2>Diese Vorschrift hat das Office nicht.</h2><p class="meta"><button type="button" class="vs-link" data-start>Alle Themen</button></p>';
  let [t,l]=await Promise.all([teil(v,x),verzeichnis(v)]);
  // «Nr. 8.1» in Abschnitt 8, «Nr. 5» beginnt mit 5.1: Eine Nummer ohne eigenen Abschnitt führt zu dem, in dem sie steht.
  if(!t){const y=K.finde(l.map(y=>y.schluessel),x,a);if(y){({s:x,a}=y);t=await teil(v,x);if(t&&sicht().wert===wert){const p={stelle:[v,x,a].filter(Boolean).join(':')};history.replaceState(null,'',location.pathname+adresse(p))}}}
  const alt=t?await sb.from('office_vorschrift_teile').select('gilt_ab,gilt_bis').eq('vorschrift_id',v).eq('schluessel',x).not('gilt_bis','is',null).order('gilt_bis',{ascending:false}).limit(5):{data:[]};
  if(!t)return '<div class="vs-ober"><button type="button" class="vs-link vs-zurueck" data-gesetz="'+esc(v)+'">‹ '+esc(kopf.kuerzel)+'</button></div><h2>'+esc((kopf.einheit)+' '+x+' '+kopf.kuerzel)+'</h2><p class="meta">Diese Stelle hat das Office nicht im Wortlaut. <a href="'+esc(K.amtlich(kopf,{schluessel:x}))+'" target="_blank" rel="noopener">Amtliche Seite ↗</a></p>';
  const i=l.findIndex(y=>y.schluessel===x),vor=l[i-1],nach=l[i+1],hier=K.THEMEN.filter(y=>['BY','BW','BUND'].some(L=>K.zeilen(y,L).some(z=>z.v===v&&z.s===x))),frueher=(alt.data||[])[0],pfad=(t.gliederung||[]).map(g=>esc(K.abschnitt(g))).join(' › ');
  const blatt=await gelesenBis(kopf),andere=L.geschwister(v,st.kopf).laender,neben=gegen&&andere.some(y=>y.land===gegen)?await nebenan(t,v,x,gegen):'';
  const nachbar=(y,r)=>y?'<button type="button" data-stelle="'+esc(v+' '+y.schluessel)+'" class="'+r+'"><small>'+(r==='vor'?'‹ ':'')+esc(y.nr)+(r==='nach'?' ›':'')+'</small><span>'+K.zeichen(K.titelVon(y)[0])+'</span></button>':'<span></span>',[name,bezug]=K.titelVon(t);
  return '<div class="vs-ober"><button type="button" class="vs-link vs-zurueck" data-gesetz="'+esc(v)+'">‹ '+esc(kopf.kuerzel)+'</button>'+(andere.length?'<label class="vs-gegen">'+(gegen?'<span>Vergleich mit</span> ':'')+'<select data-gegen="'+esc(v+':'+x)+'" aria-label="Mit einem anderen Land vergleichen"><option value="">'+(gegen?'Nicht vergleichen':'Vergleichen')+'</option>'+andere.map(y=>'<option value="'+y.land+'"'+(y.land===gegen?' selected':'')+'>'+esc(NAMEN[y.land])+'</option>').join('')+'</select></label>':'')+lesen()+'</div><article class="vs-artikel'+(neben?' vs-zwei':'')+'"><p class="vs-pfad">'+esc(ohneZusatz(kopf))+(pfad?' › '+pfad:'')+'</p><h2><span>'+esc(t.nr)+'</span> '+K.zeichen(name)+'</h2>'+(bezug?'<p class="vs-zusatz">'+K.html([['p',bezug]],{eigen:v,hier:x,liste:[...st.kopf.values()]}).slice(3,-4)+'</p>':'')+
    '<p class="vs-fusszeile oben"><span>'+esc(K.fassungLang(kopf)+blatt)+'</span><a href="'+esc(K.amtlich(kopf,t))+'" target="_blank" rel="noopener">Amtliche Seite ↗</a>'+kopierknopf(kopf,t,'')+(frueher?'<button type="button" class="vs-link" data-aenderung="'+esc(v+':'+tagDanach(frueher.gilt_bis)+':'+x)+'">Was sich am '+K.datum(tagDanach(frueher.gilt_bis))+' geändert hat</button>':'')+'</p>'+
    K.wechselHtml(kopf,heute(),x)+(kopf.land==='BUND'?'':verkuendet(kopf,K.stueckName(kopf)))+gilt(kopf)+
    (neben||phasenwahl(t,v,a)+'<div class="vs-text">'+(K.html(t.inhalt,{eigen:v,hier:x,liste:[...st.kopf.values()],marken:K.gemeint(t,a)})||'<p class="meta">Ohne Text.</p>')+'</div>')+
    (hier.length?'<p class="vs-dazu">In den Themen: '+hier.map(y=>'<button type="button" class="vs-link" data-thema="'+y.id+'">'+esc(y.name)+'</button>').join(', ')+'</p>':'')+
    (/^(BY|BUND)$/.test(kopf.land)&&kopf.gruppe!=='muster'&&kopf.einheit!=='Nr.'&&/^\d+[a-z]*$/.test(x)?'<div class="vs-urteile-zu"><button type="button" class="vs-link" data-urteile-hier="'+esc(v+':'+x)+'">Urteile zu '+esc(t.nr+' '+kopf.kuerzel)+'</button></div>':'')+
    '<nav class="vs-weiter" aria-label="Davor und danach">'+nachbar(vor,'vor')+nachbar(nach,'nach')+'</nav></article>';
}
/* Schriftgröße und «Nur Text»: beides nur auf diesem Gerät */
const GROESSEN=[.9,1,1.12,1.26,1.42],groesse=()=>{const n=Number(merk().schrift);return Number.isInteger(n)&&n>=0&&n<GROESSEN.length?n:1};
const lesen=()=>'<span class="vs-lesen"><button type="button" data-schrift="-1" aria-label="Schrift kleiner"'+(groesse()?'':' disabled')+'>A</button><button type="button" data-schrift="1" aria-label="Schrift größer"'+(groesse()<GROESSEN.length-1?'':' disabled')+'>A</button><button type="button" class="vs-link" data-fokus aria-pressed="'+st.fokus+'">'+(st.fokus?'Alles zeigen':'Nur Text')+'</button></span>';
function fokus(an){st.fokus=an;const w=$('.vs'),b=$('[data-fokus]');w.classList.toggle('ist-fokus',an);if(b){b.setAttribute('aria-pressed',String(an));b.textContent=an?'Alles zeigen':'Nur Text'}}
/* Zwei Länder nebeneinander: links der eigene Paragraf, rechts der des anderen; markiert ist, was nur dort steht. */
async function nebenan(t,v,x,land){
  const g=await gegenstueck(v,x,land),kopf=st.kopf.get(v),spalte=(l,k,y,a)=>'<section lang="de"><h3>'+esc(NAMEN[l])+'</h3><p class="vs-neben-kopf"><button type="button" class="vs-link" data-stelle="'+esc(k.id+' '+y.schluessel)+'">'+esc(y.nr+' '+k.kuerzel)+'</button> <span>'+esc(y.titel)+'</span></p><div class="vs-text vs-gegenueber">'+K.html(y.inhalt,{anders:{i:0,l:a}})+'</div></section>';
  if(!g){const z=L.geschwister(v,st.kopf).laender.find(y=>y.land===land);return '<p class="vs-wechsel">'+esc(NAMEN[land])+' hat dazu keinen Paragrafen mit derselben Überschrift. <button type="button" class="vs-link" data-gesetz="'+esc(z.v)+'">'+esc(st.kopf.get(z.v).kuerzel)+' öffnen</button></p><div class="vs-text">'+K.html(t.inhalt,{eigen:v,liste:[...st.kopf.values()]})+'</div>'}
  const y=await teil(g.v,g.t.schluessel),u=K.gegenueber(t.inhalt,y.inhalt),k=st.kopf.get(g.v);
  return '<p class="vs-dazu vs-neben-gleich">'+(u.gleich===null?'Die Texte sind zu lang, um sie Wort für Wort zu vergleichen.':u.gleich>.995?'Beide Texte sind gleich.':'Der Wortlaut ist zu '+Math.round(u.gleich*100)+' % gleich. Markiert ist, was nur auf einer Seite steht.')+'</p><div class="vs-neben">'+spalte(kopf.land,kopf,t,u.anders[0])+spalte(land,k,y,u.anders[1])+'</div>';
}

// ---------- Alle Länder ----------
const laenderwahl=hier=>'<nav class="vs-arten" aria-label="Sachen">'+[...(haus?[['zahlen','Zahlen']]:[]),...L.ARTEN].map(([a,n])=>'<button type="button" data-laender="'+a+'"'+(a===hier?' aria-current="true"':'')+'>'+esc(n)+'</button>').join('')+'</nav>';
/* Eine Sache in allen sechzehn Ländern: wo das Office den Wortlaut hat, öffnet er sich hier; sonst führt der Name zur amtlichen Stelle. */
async function laenderseite({wert}){
  if(wert==='zahlen'&&haus)return '<article class="vs-alle-laender"><h2>Die Zahlen der Länder</h2>'+laenderwahl('zahlen')+await haus.zahlen()+'</article>';
  const art=L.ARTEN.find(([a])=>a===wert)||L.ARTEN[0],zeile=land=>{
    const e=L.eintrag(land,art[0],st.kopf),v=e?.v&&st.kopf.get(e.v),wahl=land===st.land?' class="ist-hier"':'';
    if(v)return '<li'+wahl+'><button type="button" data-gesetz="'+esc(v.id)+(e.teil?':'+esc(e.teil):'')+'"><span class="land">'+esc(NAMEN[land])+'</span><b>'+esc(v.kuerzel)+'</b><span>'+esc(v.id==='bund-bgb'?'Kein eigenes Gesetz; es gilt das BGB (§§ 903 bis 924)':v.land==='BUND'?'Das Land wendet das Muster an':(e.teil?e.teil+': ':'')+ohneZusatz(v))+'</span><small>'+esc(v.gilt_ab?'Fassung ab '+K.datum(v.gilt_ab):'')+'</small></button></li>';
    return '<li'+wahl+'>'+(e?.kuerzel?'<a href="'+esc(e.url)+'" target="_blank" rel="noopener"><span class="land">'+esc(NAMEN[land])+'</span><b>'+esc(e.kuerzel)+'</b><span>'+esc(e.titel)+'</span><small>'+esc(e.portal?L.PORTAL[land][0]:'amtliche Seite')+' ↗</small></a>':'<a href="'+esc(L.PORTAL[land][1])+'" target="_blank" rel="noopener"><span class="land">'+esc(NAMEN[land])+'</span><b></b><span>'+(e?'Der Wortlaut ist gerade nicht hier':'keine eigene Vorschrift bekannt')+'</span><small>'+esc(L.PORTAL[land][0])+' ↗</small></a>')+'</li>'};
  const da=Object.keys(NAMEN).map(l=>st.kopf.get(L.eintrag(l,art[0],st.kopf)?.v)).filter(Boolean),mit=da.length;
  return '<article class="vs-alle-laender"><h2>'+esc(art[1])+' der Länder</h2>'+laenderwahl(art[0])+'<ul class="vs-laender">'+Object.keys(NAMEN).map(zeile).join('')+'</ul><p class="vs-dazu">'+(mit?wahr(mit,'Land','Länder')+' im Wortlaut hier, '+(da.some(K.vonHand)?'von der amtlichen Quelle oder aus dem Gesetzblatt; woher und in welcher Fassung, steht über dem Gesetz. ':'regelmäßig mit der amtlichen Quelle verglichen. '):'')+(mit<Object.keys(NAMEN).length?'In den übrigen führt der Name zur amtlichen Seite.':'')+'</p></article>';
}

// ---------- Urteile ----------
/* Was die Gerichte zu einem Artikel oder zu Worten gesagt haben, aus den amtlichen Datenbanken. Gefragt wird erst, wenn jemand es will. */
const HAEUFIG=[['by-baybo:6','Abstandsflächen'],['bund-baugb:34','Einfügen in die Umgebung'],['bund-baugb:31','Befreiung'],['by-baybo:63','Abweichungen'],['bund-baunvo:15','Rücksichtnahme'],['bund-baugb:35','Außenbereich'],['by-baybo:47','Stellplätze'],['by-baybo:12','Brandschutz'],['bund-bgb:912','Überbau'],['bund-bgb:650a','Bauvertrag'],['bund-bgb:650p','Architektenvertrag'],['bund-hoai:7','Honorar']],URTEIL_ZU=/^([a-z]{2,4}-[a-z0-9]+):(\d+[a-z]*)$/;
const normVon=w=>{const m=URTEIL_ZU.exec(s(w)),v=m&&st.kopf.get(m[1]);return v&&/^(BY|BUND)$/.test(v.land)?{v,s:m[2],name:v.einheit+' '+m[2]+' '+v.kuerzel}:null};
function urteilsseite({wert}){
  const n=normVon(wert),neu=!n&&(wert==='neu'||wert.trim().length<3);
  return '<article class="vs-artikel vs-urteilsseite"><h2>'+(n?'Urteile zu '+esc(n.name):neu?'Neue Urteile':'Urteile zu «'+esc(wert)+'»')+'</h2>'+
    '<nav class="vs-arten" aria-label="Oft gefragt">'+HAEUFIG.filter(([w])=>normVon(w)&&(st.land==='BY'||w===wert||normVon(w).v.land==='BUND')).map(([w,name])=>'<button type="button" data-urteile-zu="'+w+'"'+(w===wert?' aria-current="true"':'')+'>'+esc(name)+'</button>').join('')+'</nav>'+
    urteilskasten(n?{norm:wert}:neu?{neu:true}:{worte:wert})+
    '<p class="vs-dazu">Bayern: BAYERN.RECHT. Bund: Rechtsinformationen des Bundes. Eine Entscheidung gilt für ihren Fall; manche ist noch nicht rechtskräftig.'+(st.land==='BY'?'':' Die Gerichte in '+esc(NAMEN[st.land])+' stehen hier nicht: '+portal()+'.')+'</p></article>';
}
const urteilskasten=q=>'<div class="vs-urteile" data-urteile="'+esc(JSON.stringify(q))+'"><p class="meta" role="status">Die Datenbanken der Gerichte werden gefragt …</p></div>';
async function ladeUrteile(ort){
  if(!ort)return;const q=JSON.parse(ort.dataset.urteile),schluessel=JSON.stringify(q);
  try{
    if(!st.urteile.has(schluessel)){const p=sb.functions.invoke('office-rechtsprechung',{body:q}).then(({data,error})=>{if(error||!data?.quellen)throw Error('urteile');return data});st.urteile.set(schluessel,p);p.catch(()=>st.urteile.delete(schluessel))}
    const d=await st.urteile.get(schluessel);if(!ort.isConnected)return;if(d.quellen.some(x=>x.fehler))st.urteile.delete(schluessel);ort.innerHTML=urteilsliste(d,q);
  }catch(e){if(!ort.isConnected)return;console.warn('Urteile',e);ort.innerHTML='<p class="meta">Die Datenbanken der Gerichte sind gerade nicht erreichbar. <button type="button" class="vs-link" data-urteile-nochmal>Noch einmal</button></p>'}
}
function urteilsliste(d,q){
  const l=st.land==='BY'?d.quellen:[...d.quellen].sort((a,b)=>(a.quelle==='bayern')-(b.quelle==='bayern')),mit=l.filter(x=>x.treffer.length||x.fehler);if(!mit.length)return '<p class="meta">Dazu steht in den beiden Datenbanken keine Entscheidung.</p>';
  return mit.map(x=>'<section><h3>'+esc(x.name)+'</h3>'+(x.fehler?'<p class="meta">Gerade nicht erreichbar.</p>':
    '<p class="meta">'+(x.ganz?'Zu diesem Paragrafen nichts; zur ganzen Verordnung: ':'')+(x.anzahl>x.treffer.length?x.treffer.length+' von ':'')+wahr(x.anzahl,'Entscheidung','Entscheidungen')+(x.seit?' seit '+K.datum(x.seit).slice(3):'')+'</p><ul class="vs-treffer">'+x.treffer.map(t=>'<li><a href="'+esc(t.url)+'" target="_blank" rel="noopener"><b>'+esc(t.titel)+'</b><span>'+esc([x.name==='Bayerische Gerichte'?t.gericht:'',t.art+' vom '+K.datum(t.datum),t.az].filter(Boolean).join(' · '))+' ↗</span>'+(q.worte&&t.auszug?'<small>'+esc(t.auszug)+'</small>':'')+'</a>'+(t.leitsatz?'<button type="button" class="vs-link" data-leitsatz aria-expanded="false">Leitsatz</button><p class="vs-leitsatz" hidden>'+esc(t.leitsatz)+'</p>':'')+'</li>').join('')+'</ul>'+
    (x.weitere>0&&!q.alle?'<p class="vs-mehr"><button type="button" class="vs-link" data-urteile-alle>Auch die Verwaltungsgerichte ('+x.weitere+')</button></p>':''))+'</section>').join('');
}
// Eine Anlage der HOAI mit ihren neun Leistungsphasen: jede ein Sprung
function phasenwahl(t,v,a){
  const l=K.phasen(t),hier=K.phaseVon(a);if(l.length<2)return '';
  return '<nav class="vs-arten" aria-label="Leistungsphasen">'+l.map(p=>'<button type="button" data-stelle="'+esc([v,t.schluessel,p.a].join(' '))+'"'+(hier&&hier.nr+'lph'+hier.n===p.a?' aria-current="true"':'')+' title="'+esc(p.name)+'">LPH '+p.n+'</button>').join('')+'</nav>';
}
const tagDanach=i=>new Date(Date.parse(s(i)+'T12:00:00Z')+864e5).toISOString().slice(0,10);
function zurStelle({wert}){const {a}=zerlege(wert),p=K.phaseVon(a),e=a&&$('.vs-artikel [data-abs="'+(p?p.nr+'lph'+p.n:a)+'"]');if(!e)return;e.classList.add('ist-gemeint');requestAnimationFrame(()=>(p&&$('.vs-artikel mark')||e).scrollIntoView({block:p&&!p.l?'start':'center'}))}

// ---------- Ein Gesetz ----------
async function gesetz({wert}){
  const [id,nurTeil='']=wert.split(':'),v=st.kopf.get(id);if(!v)return '<h2>Diese Vorschrift hat das Office nicht.</h2>';const [alleTeile,blatt]=await Promise.all([verzeichnis(v.id),gelesenBis(v)]),l=nurTeil?alleTeile.filter(t=>(t.gliederung||[]).some(g=>g.startsWith(nurTeil+' '))):alleTeile;let pfad=[];
  return '<div class="vs-ober"><button type="button" class="vs-link vs-zurueck" data-gesetze>‹ Gesetze</button></div><article class="vs-artikel"><h2>'+esc(ohneZusatz(v))+'</h2>'+(!nurTeil&&ohneZusatz(v)!==v.titel?'<p class="vs-zusatz">'+esc(v.titel.slice(ohneZusatz(v).length+2,-1))+'</p>':'')+'<p class="vs-fusszeile oben"><span>'+esc(K.fassungLang(v)+blatt)+'</span><a href="'+esc(v.url)+'" target="_blank" rel="noopener">Amtliche Seite ↗</a></p>'+
    angekuendigt(v)+gilt(v)+
    ((v.fassungen||[]).length?'<p class="vs-dazu">Geändert: '+v.fassungen.slice(0,6).map(f=>'<button type="button" class="vs-link" data-aenderung="'+esc(v.id+':'+f.ab)+'">'+(f.genau?'ab ':'gelesen am ')+K.datum(f.ab)+'</button>').join(', ')+'</p>':'')+
    (nurTeil?'<p class="vs-dazu"><button type="button" class="vs-link" data-gesetz="'+esc(id)+'">Alle Teile der '+esc(v.kuerzel)+'</button></p>':'')+
    (l.length>15?'<input type="search" class="pb-input vs-filter" data-filter placeholder="Nummer oder Wort" aria-label="Im Inhalt suchen" autocomplete="off">':'')+
    '<div class="vs-liste-art" data-gefiltert>'+l.map(t=>{const g=(t.gliederung||[]).filter(Boolean),neu=g.findIndex((x,i)=>x!==pfad[i]),kopf=neu<0?'':g.slice(neu).map((x,i)=>'<h3 class="e'+Math.min(neu+i,2)+'">'+esc(K.abschnitt(x))+'</h3>').join('');pfad=g;return kopf+zeileVon(v.id,t)}).join('')+'</div></article>';
}

/* Was für ein Gesetz angekündigt ist: mit Tag, ab dem es gilt; in Bayern, was im Änderungsverlauf steht und noch nicht in Kraft ist; und was im Gesetzblatt verkündet, im
   Wortlaut hier aber noch nicht enthalten ist. Ab wann das gilt und welchen Paragrafen es betrifft, sagt das Gesetz selbst. */
const eins=x=>esc(x.titel)+(x.vom?' vom '+K.datum(x.vom):'')+(x.fundstelle?' ('+(x.url?'<a href="'+esc(x.url)+'" target="_blank" rel="noopener">'+esc(x.fundstelle)+'</a>':esc(x.fundstelle))+')':'');
function verkuendet(v,stueck=''){
  const l=(v.angekuendigt||[]).filter(x=>!x.da&&!x.ab&&x.am);if(!l.length)return '';
  return '<p class="vs-wechsel"><b>Verkündet am '+K.datum(l[0].am)+':</b> '+l.map((x,i)=>(i&&x.am!==l[i-1].am?'am '+K.datum(x.am)+' ':'')+eins(x)).join('; ')+'. Der Wortlaut hier enthält es noch nicht'+(stueck?'; ob es diesen '+stueck+(stueck==='Paragraf'?'en':'')+' betrifft, steht dort':'')+'.</p>';
}
/* Bis wohin das Gesetzblatt eines Landes gelesen ist: Bis dahin hat sich am Gesetz nichts geändert, was nicht hier steht. In Rheinland-Pfalz sind es nur die Titel. */
const blaetter=new Map();
async function gelesenBis(v){
  if(!K.blattgesetz(v))return '';if(!blaetter.has(v.land))blaetter.set(v.land,sb.from('office_landesblatt').select('land,jahr,nr,am,offen').eq('land',v.land).order('am',{ascending:false}).limit(40).then(({data})=>K.blattStand(v.land,data),()=>null));
  const x=await blaetter.get(v.land);return x?(v.land==='RP'?'; Titel im Gesetzblatt':v.land==='SL'?'; Amtsblatt':'; Gesetzblatt')+' gelesen bis '+K.datum(x.am)+(x.nr?' (Nr. '+x.nr+')':''):'';
}
function angekuendigt(v){
  const da=(v.angekuendigt||[]).filter(x=>!x.da),l=da.filter(x=>x.ab),b=da.filter(x=>!x.ab&&!x.am);
  return (l.length?'<div class="vs-wechsel">'+l.map(x=>'<p><b>'+K.tagWort(x.ab,heute())+'</b> gelten in neuer Fassung: '+esc(x.was||x.titel)+' ('+esc(x.fundstelle)+(x.vom?' vom '+K.datum(x.vom):'')+').'+K.nochAlt(x.ab,heute())+'</p>').join('')+'</div>':'')+verkuendet(v)+(b.length?'<p class="vs-wechsel">Beschlossen, aber noch nicht in Kraft: '+b.map(eins).join('; ')+'.</p>':'');
}

// ---------- Was sich geändert hat ----------
// Die Fassung, mit der eine angekündigte Änderung hier angekommen ist
const angekommen=(w,kopf)=>{if(!w)return null;const ab=w.ab===K.OFFEN?K.ankunft(w,kopf):'';return (kopf?.fassungen||[]).filter(y=>w.ab===K.OFFEN?y.ab===ab:y.ab>=w.ab).sort((a,b)=>a.ab.localeCompare(b.ab))[0]||null};
// «am 01.01.2027 ändert», «am … geändert hat»; ohne Tag nur «ändert»
const wannAendert=ab=>ab===K.OFFEN?'ändert':'am '+K.datum(ab)+(heute()<ab?' ändert':' geändert hat');
async function aenderung({wert}){
  const {v,x:tag,a:nur}=zerlege(wert);if(v==='alle')return alleVom(tag);
  const kopf=st.kopf.get(v),w=K.WECHSEL.find(y=>y.v===v&&(y.id===tag||y.ab===tag)),f=(kopf?.fassungen||[]).find(y=>y.ab===tag)||angekommen(w,kopf),ab=f?.ab;
  if(w&&kopf&&!f)return '<div class="vs-ober"><button type="button" class="vs-link vs-zurueck" data-gesetz="'+esc(v)+'">‹ '+esc(kopf.kuerzel)+'</button></div><article class="vs-artikel"><h2>'+esc(kopf.kuerzel)+': was sich '+wannAendert(abWann(w))+'</h2>'+await vorschau(w,kopf)+'</article>';
  if(!kopf||!f)return '<h2>Zu diesem Tag kennt das Office keine Änderung.</h2>';
  const l=[...(f.geaendert||[]).map(y=>({...y,was:'geändert'})),...(f.neu||[]).map(y=>({...y,was:'neu'})),...(f.entfallen||[]).map(y=>({...y,was:'entfallen'}))].filter(y=>!nur||y.s===nur);
  const einer=async y=>{const [alt,neu]=await Promise.all([y.was==='neu'?null:sb.from('office_vorschrift_teile').select('nr,titel,inhalt').eq('vorschrift_id',v).eq('schluessel',y.s).lt('gilt_bis',ab).order('gilt_bis',{ascending:false}).limit(1),y.was==='entfallen'?null:sb.from('office_vorschrift_teile').select('nr,titel,inhalt').eq('vorschrift_id',v).eq('schluessel',y.s).eq('gilt_ab',ab).limit(1)].map(async q=>q?(muss(await q)||[])[0]:null));
    const ganz=t=>t?(alt&&neu&&alt.titel!==neu.titel?t.titel+'\n':'')+K.text(t.inhalt):'';return {...y,h:vergleiche(ganz(alt),ganz(neu))}};
  const alle=[];for(let i=0;i<l.length;i+=6)alle.push(...await Promise.all(l.slice(i,i+6).map(einer)));
  return '<div class="vs-ober"><button type="button" class="vs-link vs-zurueck" data-gesetz="'+esc(v)+'">‹ '+esc(kopf.kuerzel)+'</button></div><article class="vs-artikel"><h2>'+esc(kopf.kuerzel)+': '+(f.genau?'was sich am '+K.datum(ab)+' geändert hat':'Änderungen, gelesen am '+K.datum(ab))+'</h2><p class="vs-fusszeile oben"><span>'+esc(f.stand)+'</span></p>'+
    alle.map(y=>'<section class="vs-anders"><h3><button type="button" class="vs-link" data-stelle="'+esc(v+' '+y.s)+'"'+(y.was==='entfallen'?' disabled':'')+'>'+esc(y.nr)+'</button> '+esc(y.titel)+(y.was==='geändert'?'':' <i class="chip chip-mute">'+y.was+'</i>')+'</h3><p>'+y.h+'</p></section>').join('')+(nur?'<p class="vs-dazu"><button type="button" class="vs-link" data-aenderung="'+esc(v+':'+ab)+'">Alle Änderungen dieses Tages</button></p>':'')+'</article>';
}
/* Was ein Gesetz an diesem Tag ändert, in den Sätzen des Office: was wegfällt und was dazukommt, je Thema, und welche Artikel es betrifft. */
async function vorschau(w,kopf,{quelle=true,schluss=true}={}){
  const anderswo=new Set(),da=new Set((await verzeichnis(w.v)).map(t=>t.schluessel)),nr=k=>k.startsWith('anlage-')?'Anlage '+k.slice(7):k,neu=angekommen(w,kopf);
  const satz=z=>'<li>'+(z.bis?'<del>'+K.betone(z.satz)+'</del>':'<ins>'+K.betone(z.satz)+'</ins>')+' <span>'+esc(kopf.einheit+' '+z.s+(z.a?' Abs. '+z.a:''))+'</span></li>';
  return (quelle||neu?'<p class="vs-fusszeile oben">'+(quelle?'<span>'+quelleVon(w)+'</span>':'')+(neu?'<button type="button" class="vs-link" data-aenderung="'+esc(w.v+':'+neu.ab)+'">Wortlaut, alt und neu</button>':'')+'</p>':'')+(w.tag?'<p class="vs-wechsel">'+esc(w.tag)+'</p>':'')+
    w.themen.map(id=>{const t=K.THEMA.get(id),l=K.zeilen(t,kopf.land).filter(z=>z.v===w.v&&(z.ab===w.ab||z.bis===w.ab)&&!anderswo.has(z.s+'/'+z.a+z.bis));for(const z of l)anderswo.add(z.s+'/'+z.a+z.bis);return l.length?'<section class="vs-anders"><h3><button type="button" class="vs-link" data-thema="'+id+'">'+esc(t.name)+'</button></h3><ul class="vs-vorschau">'+l.map(satz).join('')+'</ul></section>':''}).join('')+
    betroffen(w.artikel.map(k=>da.has(k)?'<button type="button" class="vs-link" data-stelle="'+esc(w.v+' '+k)+'">'+esc(nr(k))+'</button>':esc(nr(k))),kopf.einheit==='Art.'?'Artikel':'Paragrafen')+
    (neu||!schluss?'':'<p class="vs-dazu">'+wannWortlaut(w)+'</p>');
}
const wannWortlaut=w=>abWann(w)===K.OFFEN?'Den neuen Wortlaut zeigt das Office, sobald er gilt, den bisherigen daneben.':heute()<abWann(w)?'Den neuen Wortlaut zeigt das Office ab diesem Tag, den bisherigen daneben.':'Der neue Wortlaut folgt, sobald ihn die amtliche Seite zeigt.';
// Welche Artikel ein Gesetz ändert: wenige gleich, viele zugeklappt
const betroffen=(l,art)=>l.length>30?'<details class="vs-betroffen"><summary>Alle '+l.length+' geänderten '+art+'</summary><p class="vs-dazu">'+l.join(', ')+'</p></details>':'<p class="vs-dazu">Geänderte '+art+': '+l.join(', ')+'.</p>';
// Alles, was an einem Tag oder mit einem Gesetz wechselt, eine Vorschrift nach der anderen (aus «Braucht Sie» und von der ersten Seite)
async function alleVom(tag){
  const l=K.WECHSEL.filter(w=>(w.id||w.ab)===tag&&st.kopf.has(w.v)&&K.laender(st.land).includes(st.kopf.get(w.v).land)),andere=[...st.kopf.values()].filter(v=>K.laender(st.land).includes(v.land)&&!l.some(w=>w.v===v.id)&&(v.fassungen||[]).some(f=>f.ab===tag));
  if(!l.length&&!andere.length)return '<h2>Zu diesem Tag kennt das Office keine Änderung.</h2>';
  // Ein Gesetz, das mehrere ändert, steht einmal oben; ebenso der Satz, wann der neue Wortlaut kommt
  const w=l[0],ab=w?abWann(w):tag,offen=ab===K.OFFEN,da=l.filter(w=>angekommen(w,st.kopf.get(w.v))),eins=l.length>1&&l.every(y=>y.url===w.url),teile=await Promise.all(l.map(w=>vorschau(w,st.kopf.get(w.v),{quelle:!eins,schluss:false}))),fehlt=l.find(w=>!da.includes(w));
  return '<div class="vs-ober"><button type="button" class="vs-link vs-zurueck" data-start>‹ Alle Themen</button></div><article class="vs-artikel"><h2>'+(w?.anlass?esc(w.anlass)+': was sich ':'Was sich ')+(w?.anlass&&da.length?'geändert hat':wannAendert(ab))+'</h2>'+(eins?'<p class="vs-fusszeile oben"><span>'+quelleVon(w)+'</span></p>':'')+
    (offen?'<p class="vs-wechsel"><b>Beschlossen, noch nicht verkündet.</b> Es gilt ab dem Tag nach der Verkündung.</p>':'')+
    l.map((w,i)=>'<section class="vs-tag"><h2>'+esc(st.kopf.get(w.v).kuerzel)+'</h2>'+teile[i]+'</section>').join('')+(fehlt?'<p class="vs-dazu vs-schluss">'+wannWortlaut(fehlt)+'</p>':'')+
    (andere.length?'<p class="vs-dazu">Dazu geändert: '+andere.map(v=>'<button type="button" class="vs-link" data-aenderung="'+esc(v.id+':'+tag)+'">'+esc(v.kuerzel)+'</button>').join(', ')+'.</p>':'')+'</article>';
}
// Lange gleiche Stellen kürzen: Man will sehen, was anders ist, und woran es hängt.
function vergleiche(alt,neu){
  const l=K.unterschied(alt,neu),br=t=>esc(t).replace(/\n/g,'<br>');
  return l.map(([z,t],i)=>{if(z==='-')return '<del>'+br(t)+'</del> ';if(z==='+')return '<ins>'+br(t)+'</ins> ';const w=t.match(/\S+\s*/g)||[];if(w.length<60)return br(t)+' ';const vorn=i>0?w.slice(0,18).join(''):'',hinten=i<l.length-1?w.slice(-22).join(''):'';return br(vorn)+' <span class="vs-luecke">…</span> '+br(hinten)+' '}).join('');
}

// ---------- Suche ----------
// Die bevorstehenden Änderungen als Treffer: der Tag oder das Vorhaben, dahinter je Gesetz das Wichtigste
function wasKommt(l){
  if(!l.length)return '';const tag=ab=>ab===K.OFFEN?'beschlossen':(heute()<ab?'ab ':'seit ')+K.datum(ab);
  return '<section class="vs-fund"><h3>Was sich ändert</h3><ul class="vs-treffer">'+l.map(e=>{const name=e.gesetze[0].w.anlass;
    return '<li><button type="button" data-aenderung="'+esc('alle:'+e.id)+'"><b>'+(name?esc(name)+' <i class="chip chip-att">'+tag(e.ab)+'</i>':tag(e.ab).replace(/^./,c=>c.toUpperCase()))+'</b><span>'+e.gesetze.map(g=>esc(g.v.kuerzel+': '+g.w.worum)).join('. ')+'.</span></button></li>'}).join('')+'</ul></section>';
}
async function suche({wert}){
  // Fragt jemand, was sich ändert, steht das zuerst da: zu dem Thema, das er nennt, sonst alles.
  // «4 Geschosse, 8 Wohnungen, oberster Fußboden 9,60 m» beschreibt ein Haus: Was dafür gilt, rechnet «Prüfen». Gesucht wird, was außer den Maßen dasteht.
  const q=wert.trim(),masse=haus?.kann()?P.ausWorten(q):null,sache=masse&&Object.keys(masse.werte).length&&K.hatSache(masse.rest)?masse.rest:q;
  const nurHaus=!!masse&&(masse.allgemein&&P.genug(masse.werte)||P.meintHaus(q)),hier=K.laender(st.land),liste=[...st.kopf.values()],wandel=nurHaus?null:K.wandel(q),l=(nurHaus?P.eigeneThemen(masse?.werte).map(id=>K.THEMA.get(id)):K.themen(wandel?.rest||sache)).filter(betrifft).slice(0,6),bald=wandel&&(!wandel.rest||l.length)?K.wasSichAendert(liste.filter(v=>wandel.v.length?wandel.v.includes(v.id):hier.includes(v.land)),heute(),wandel.rest?l.slice(0,3):[]):[],nurDas=bald.length&&!wandel.rest,d=nurHaus?null:K.direkt(q,liste.filter(v=>hier.includes(v.land)||q.toLowerCase().includes(v.kuerzel.toLowerCase())),st.land);
  const [fund,treffer]=await Promise.all([d?sb.from('office_vorschrift_teile').select('vorschrift_id,schluessel,nr,titel').is('gilt_bis',null).in('vorschrift_id',d.v).in('schluessel',[d.s,...(/^anlage$|^anhang$/.test(d.s)?[d.s+'-1']:[])]).limit(40).then(muss):[],q.length<2||d||nurHaus?[]:sb.rpc('office_vorschriften_suchen',{p_frage:K.suchfrage(sache),p_laender:hier,p_vorschriften:suchbar(q),p_limit:60}).then(muss)]);
  if(d&&!fund.length&&d.v.length===1&&st.kopf.has(d.v[0])){const verz=await verzeichnis(d.v[0]),y=K.finde(verz.map(t=>t.schluessel),d.s,d.a),t=y&&verz.find(t=>t.schluessel===y.s);if(t){fund.push({vorschrift_id:d.v[0],...t});d.a=y.a}}
  // Eine Leistungsphase: dieselbe auch in den übrigen Leistungsbildern
  const phase=K.phaseVon(d?.a),bilder=phase&&fund.length?'<section class="vs-fund"><h3>LPH '+phase.n+' der Fachplanung</h3><ul class="vs-treffer">'+K.LEISTUNGSBILDER.filter(([n])=>'anlage-'+n!==d.s).map(([n,abschnitt,name])=>{const a=abschnitt+'lph'+phase.n;return '<li><button type="button" data-stelle="'+esc([d.v[0],'anlage-'+n,a].join(' '))+'"><b>'+esc(name)+'</b><span>'+esc(K.kurz(null,{nr:'Anlage '+n},a)+' HOAI')+'</span></button></li>'}).join('')+'</ul></section>':'';
  const folge=new Map((d?.v||[]).map((v,i)=>[v,i])),st0=(fund||[]).sort((a,b)=>folge.get(a.vorschrift_id)-folge.get(b.vorschrift_id)).slice(0,8),je=new Map();for(const t of treffer||[]){if(!je.has(t.vorschrift_id))je.set(t.vorschrift_id,[]);je.get(t.vorschrift_id).push(t)}
  const zeile=(t,a='')=>'<li><button type="button" data-stelle="'+esc([t.vorschrift_id,t.schluessel,a].join(' '))+'"><b>'+esc(K.phaseVon(a)?K.kurz(null,t,a):t.nr)+' '+esc(K.beim(st.kopf.get(t.vorschrift_id)))+'</b><span>'+K.zeichen(K.titelVon(t)[0])+'</span>'+(t.auszug?'<small>'+K.auszug(t.auszug)+'</small>':'')+'</button></li>';
  // Ein Land oder ein Gesetz beim Namen, auch das des Landes, das hier nur als Link steht, und dieselbe Sache in den übrigen; und wer nach Urteilen fragt, meint sie
  const landQ=L.landZu(q),namensQ=d||wandel?[]:K.gesetzeZu(q,liste),gesetzQ=namensQ.filter(v=>v.gruppe==='muster'?/muster/i.test(q)||K.falte(v.kuerzel)===K.falte(q)||muster().has(v.id):hier.includes(v.land)||K.falte(v.kuerzel)===K.falte(q)).slice(0,5),artQ=namensQ.map(v=>L.geschwister(v.id,st.kopf).art).find(Boolean),dortQ=artQ&&!gesetzQ.some(v=>v.land===st.land)?L.eintrag(st.land,artQ,st.kopf):null,u=K.urteilsfrage(q,liste.filter(v=>/^(BY|BUND)$/.test(v.land)),st.land),
    uZeile=(w,name)=>'<section class="vs-fund"><h3>Urteile</h3><ul class="vs-treffer"><li><button type="button" data-urteile-zu="'+esc(w)+'"><b>'+esc(name)+'</b><span>In den Datenbanken der bayerischen Gerichte und des Bundes suchen</span></button></li></ul></section>',
    urteile=u?uZeile(u.norm||u.worte||'neu',u.norm?'Urteile zu '+(normVon(u.norm)?.name||q):u.worte?'Urteile zu «'+u.worte+'»':'Neue Urteile'):'',
    namen=(landQ?'<section class="vs-fund"><h3>Land</h3><ul class="vs-treffer"><li><button type="button" data-zum-land="'+landQ+'"><b>'+esc(NAMEN[landQ])+'</b><span>'+(imWortlaut(landQ)?'Themen und Gesetze dieses Landes':'Die Gesetze dieses Landes, mit dem Weg zur amtlichen Seite')+'</span></button></li></ul></section>':'')+
      (gesetzQ.length||artQ?'<section class="vs-fund"><h3>Gesetze</h3><ul class="vs-treffer">'+(dortQ?.kuerzel?'<li><a href="'+esc(dortQ.url)+'" target="_blank" rel="noopener"><b>'+esc(dortQ.kuerzel)+'</b><span>'+esc(dortQ.titel)+' ↗</span></a></li>':'')+
        gesetzQ.map(v=>'<li><button type="button" data-gesetz="'+esc(v.id)+'"><b>'+esc(v.kuerzel)+'</b><span>'+esc(ohneZusatz(v))+'</span></button></li>').join('')+(artQ?'<li><button type="button" data-laender="'+artQ+'"><b>'+esc(L.ARTEN.find(y=>y[0]===artQ)[1])+' der Länder</b><span>Dieselbe Sache in allen sechzehn Ländern</span></button></li>':'')+'</ul></section>':'');
  const pruefe=masse&&(P.genug(masse.werte)||/^prüfen$/i.test(q)||nurHaus||wandel?.haus)?'<section class="vs-fund"><h3>Prüfen</h3><ul class="vs-treffer"><li><button type="button" data-pruefen="'+esc(P.alsText(masse.werte))+'"><b>'+(P.genug(masse.werte)?'Dieses Haus prüfen':st.projekt?'Was an unserem Haus gilt':'Am Haus prüfen')+'</b><span>'+esc(P.genug(masse.werte)?P.inWorten(masse.werte):'Gebäudeklasse, Verfahren, Rettungswege, Aufzug und Fristen'+(st.projekt?'':' für ein Haus'))+'</span>'+(P.genug(masse.werte)&&masse.hinweise.length?'<small>'+esc(masse.hinweise.join(' '))+'</small>':'')+'</button></li></ul></section>':'';
  if(u||landQ)return '<h2 class="sr">Suche nach '+esc(q)+'</h2>'+urteile+namen;
  if(!l.length&&!st0.length&&!je.size&&!bald.length&&!namen&&!pruefe)return '<h2 class="sr">Suche</h2><p class="meta">Zu «'+esc(q)+'» steht hier nichts. Ein anderes Wort hilft oft, etwa «Umwehrung» statt «Reling».</p>'+(q.length>3?uZeile(q,'Urteile zu «'+q+'»'):'');
  return '<h2 class="sr">Suche nach '+esc(q)+'</h2>'+pruefe+wasKommt(bald)+namen+(nurDas?'':(st0.length?'<ul class="vs-treffer erste">'+st0.map(t=>zeile(t,d.a)).join('')+'</ul>':'')+bilder+
    (l.length?'<section class="vs-fund"><h3>Themen</h3><ul class="vs-treffer">'+l.map(t=>'<li><button type="button" data-thema="'+t.id+'"><b>'+esc(t.name)+'</b><span>'+esc(ersterSatz(t))+'</span></button></li>').join('')+'</ul></section>':'')+
    [...je].sort((a,b)=>vorn(b[1])-vorn(a[1])||(st.kopf.get(a[0])?.sortierung||0)-(st.kopf.get(b[0])?.sortierung||0)).map(([v,t])=>'<section class="vs-fund"><h3>'+esc(st.kopf.get(v)?.kuerzel||v)+'</h3><ul class="vs-treffer">'+t.slice(0,4).map(y=>zeile(y)).join('')+'</ul>'+(t.length>4?'<details><summary>'+wahr(t.length-4,'weitere Stelle','weitere Stellen')+'</summary><ul class="vs-treffer">'+t.slice(4).map(y=>zeile(y)).join('')+'</ul></details>':'')+'</section>').join('')+
    (sache.length>3&&!d&&!nurHaus?uZeile(sache,'Urteile zu «'+sache+'»'):''));
}
// Zuerst die Gesetze, in denen das Wort im Titel eines Artikels steht, sonst in ihrer festen Reihenfolge
const vorn=l=>l.some(t=>t.im_titel)?1:0;
const ersterSatz=t=>s((t[FELD[st.land]]||t.bund||[])[0]?.[1]);

// ---------- Bedienen ----------
let tippUhr=0;
root.addEventListener('input',e=>{if(haus?.eingabe(e))return;if(e.target.dataset.filter!==undefined)return filtere(e.target);if(e.target.id!=='vsFrage')return;clearTimeout(tippUhr);const q=e.target.value.trim();tippUhr=setTimeout(()=>{if(q)geh({frage:q},{ersetzen:sicht().art==='frage'});else if(sicht().art==='frage')geh({},{ersetzen:true})},260)});
root.addEventListener('submit',e=>{if(e.target.matches('[data-angaben]'))return e.preventDefault();if(e.target.matches('[data-vp-form]')){e.preventDefault();return void haus?.absenden(e.target)}if(!e.target.matches('[data-suche]'))return;e.preventDefault();clearTimeout(tippUhr);const q=$('#vsFrage').value.trim();if(!q)return;const erst=$('.vs-treffer.erste button');if(sicht().art==='frage'&&sicht().wert===q&&erst&&K.direkt(q,[...st.kopf.values()],st.land)){erst.click();return}geh({frage:q},{ersetzen:sicht().art==='frage'});$('#vsFrage').blur()});
root.addEventListener('change',async e=>{
  const t=e.target;if(haus&&await haus.geaendert(e))return;if(t.dataset.projekt!==undefined){await nimmProjekt(t.value);merkeProjekt();const x=sicht();rahmen();geh(x.art==='start'?{}:{[x.art]:x.art==='pruefen'?'1':x.wert},{ersetzen:true});return}
  if(t.dataset.land!==undefined){if(t.value==='mehr'){const w=await window.TBA_FENSTER.waehle('Welches Land?',Object.entries(NAMEN).filter(([k])=>!imWortlaut(k)).map(([id,name])=>({id,name})),{knopf:'Übernehmen'});if(w)st.land=w.id}else st.land=t.value;st.alleGk=false;merkeProjekt();lage();void zeige()}
  if(t.dataset.buch!==undefined)return geh({gesetz:t.value});
  if(t.dataset.gegen!==undefined)return geh({stelle:t.dataset.gegen,gegen:t.value},{ersetzen:true});
  if(t.dataset.gk!==undefined){st.gk=Number(t.value);st.alleGk=false;merkeProjekt();void zeige()}
});
root.addEventListener('click',e=>{
  // Verweise im Text sind Links: Mit Strg oder der mittleren Taste öffnen sie ein neues Fenster.
  const b=e.target.closest('button,a.vs-verweis');if(!b||b.tagName==='A'&&(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey))return;if(b.tagName==='A')e.preventDefault();const d=b.dataset,x=sicht();
  if(d.vp||d.br||d.beleg||d.leeren!==undefined||d.drucken!==undefined||d.insProjekt!==undefined||d.hausTag!==undefined||d.feldHin)return void haus.klick(b);
  if(d.pruefen!==undefined)return geh({pruefen:d.pruefen||haus.text()||'1'});if(d.pruefenZu)return geh({pruefen:haus.text()||'1',zu:d.pruefenZu});
  if(d.sprung)return void document.getElementById('z-'+d.sprung)?.scrollIntoView({block:'start'});
  if(d.thema)return geh({themen:d.thema});
  if(d.stelle)return geh({stelle:d.stelle.trim().split(' ').join(':')});
  if(d.laender)return geh({laender:d.laender},{ersetzen:x.art==='laender'});if(d.gesetze!==undefined)return geh({gesetze:'alle'});
  if(d.urteileZu)return geh({urteile:d.urteileZu},{ersetzen:x.art==='urteile'&&d.urteileZu!=='neu'});
  if(d.urteileHier){const k=b.closest('.vs-urteile-zu');k.innerHTML='<h3>Urteile zu '+esc(normVon(d.urteileHier)?.name)+'</h3>'+urteilskasten({norm:d.urteileHier});return void ladeUrteile(k.querySelector('[data-urteile]'))}
  if(d.urteileAlle!==undefined||d.urteileNochmal!==undefined){const k=b.closest('[data-urteile]'),q=JSON.parse(k.dataset.urteile);k.outerHTML=urteilskasten(d.urteileAlle!==undefined?{...q,alle:true}:q);return void ladeUrteile([...root.querySelectorAll('[data-urteile]')].at(-1))}
  if(d.leitsatz!==undefined){const p=b.nextElementSibling;p.hidden=!p.hidden;return b.setAttribute('aria-expanded',String(!p.hidden))}
  if(d.zumLand){st.land=d.zumLand;st.alleGk=false;merkeProjekt();lage();return geh({gesetze:'alle'})}
  if(d.schrift){const n=Math.min(GROESSEN.length-1,Math.max(0,groesse()+Number(d.schrift)));merke({schrift:n});$('.vs').style.setProperty('--vs-schrift',GROESSEN[n]);const [k,g]=root.querySelectorAll('[data-schrift]');k.disabled=!n;g.disabled=n===GROESSEN.length-1;return}
  if(d.fokus!==undefined)return fokus(!st.fokus);
  if(d.gesetz)return geh({gesetz:d.gesetz});if(d.aenderung)return geh({aenderung:d.aenderung});if(d.start!==undefined)return geh({});
  if(d.vergleich!==undefined)return geh({themen:x.wert,vergleich:x.vergleich?'':'1'},{ersetzen:true});
  if(d.alleGk!==undefined){st.alleGk=true;return void zeige()}
  if(d.nochmal!==undefined)return void zeige();
  if(d.satz){const an=st.auf.has(d.satz);an?st.auf.delete(d.satz):st.auf.add(d.satz);return umschalten(b,!an)}
  if(d.kopiere)return void kopiere(d.kopiere);
});
// Lesen mit der Tastatur: ← und → blättern, Escape beendet «Nur Text».
document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||document.querySelector('dialog[open]')||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName||''))return;
  if(e.key==='Escape'&&st.fokus)return fokus(false);if(sicht().art!=='stelle'||e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
  const b=$('.vs-weiter .'+(e.key==='ArrowLeft'?'vor':'nach'));if(b?.dataset.stelle){e.preventDefault();b.click()}
});
// Nur diese eine Zeile neu: Der Rest der Seite bleibt, wo er ist.
function umschalten(b,an){
  const li=b.closest('li'),[id,land,i]=b.dataset.satz.split('|'),z=(land!=='BUND'&&ohneSaetze(land)?P.saetze(id,land):K.zeilen(id,land))[Number(i)];b.setAttribute('aria-expanded',String(an));li.classList.toggle('ist-auf',an);li.querySelector('.vs-wortlaut')?.remove();
  if(an)li.insertAdjacentHTML('beforeend',wortlaut(z,lageVon(z)));
}
async function kopiere(t){
  try{await navigator.clipboard.writeText(t);melde('Kopiert: '+t)}catch{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();let gut=false;try{gut=document.execCommand('copy')}catch{}a.remove();melde(gut?'Kopiert: '+t:t)}
}
// ---------- Prüfen und Zahlen ----------
const haus=P&&window.TBA_VORSCHRIFTEN_HAUS?window.TBA_VORSCHRIFTEN_HAUS({st,sb,K,L,P,root,esc,s,hole,heute,merk,merke,NAMEN,wahr,melde,adresse,geh,betrifft,wortlaut:z=>wortlaut(z,lageVon(z)),klasse:k=>{if(k&&k!==st.gk&&!st.gkProjekt){st.gk=k;st.gkAus='Haus';merkeProjekt()}lage()}}):null;
void start();
})();
