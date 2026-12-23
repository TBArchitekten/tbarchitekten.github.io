/* TBA Office · Skizzenbuch (23.12.2026, Claude; Edgar Martínez: «un Skizzenbuch digital … una verdadera herramienta de Skizzen»). Jedes Projekt
   hat sein Skizzenbuch, das sein Team sieht; dazu hat jede Person ihr eigenes, das nur sie sieht. Hier: die Übersicht und der Weg in eine Skizze.
   Die offene Skizze ist skizzen-tisch.js. Aufruf: ?projekt=…[&skizze=…] oder mit &datei=… gleich auf einer Datei des Desktops zeichnen. */
(()=>{
'use strict';
const V=window.TBA_SKIZZE_SPEICHER,TI=window.TBA_SKIZZE_TISCH,{I,el,esc}=TI,U=window.TBA_SKIZZE_UNTERLAGE,sb=window.MINDS_SUPABASE;
const root=document.getElementById('sb'),params=new URLSearchParams(location.search),UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,uuid=k=>UUID.test(params.get(k)||'')?params.get(k):null;
const PROJEKT=uuid('projekt'),IM_REITER=window.self!==window.top&&window.name!=='tba-werkzeug',inApp=!!window.WINDOW_NATIVE?.available,s=v=>v===undefined||v===null?'':String(v),grob=matchMedia('(pointer:coarse)').matches;
let ich='',name='',projekt=null,projekte=[],namen=new Map(),buch=PROJEKT&&params.get('eigen')!=='1'?'projekt':'eigen',archiv=false,liste=[],suche='',aufgabe=null,nurAufgabe=false,tisch=null,bilder=new Map(),laden=0;
const $=q=>root.querySelector(q);
const zurueckZiel=()=>PROJEKT?'./app/#section=work&project='+PROJEKT:'./app/#section=tools';
function fehler(t){root.innerHTML='<div class="pb-wrap">'+(IM_REITER?'':'<a class="pb-back" href="'+zurueckZiel()+'">‹ '+(PROJEKT?'Zum Projekt':'Werkzeuge')+'</a>')+'<div class="pb-banner warn">'+esc(t)+'</div></div>'}
function wann(t){const d=new Date(t),h=new Date(),tage=Math.round((new Date(h.getFullYear(),h.getMonth(),h.getDate())-new Date(d.getFullYear(),d.getMonth(),d.getDate()))/864e5),uhr=d.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'});return tage===0?'Heute, '+uhr:tage===1?'Gestern, '+uhr:d.toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:d.getFullYear()===h.getFullYear()?undefined:'numeric'})}
let meldeUhr=0;function melde(t,rueck=null){const e=$('[data-melde]');if(!e)return;clearTimeout(meldeUhr);e.textContent=t;if(rueck){const b=el('<button type="button">Rückgängig</button>');b.onclick=()=>{e.textContent='';void rueck()};e.append(' ',b)}if(t)meldeUhr=setTimeout(()=>{e.textContent=''},rueck?8000:4000)}

// ---------- Übersicht ----------
function rahmen(){
  root.innerHTML=`<div class="pb-wrap">${IM_REITER?'':`<a class="pb-back" href="${zurueckZiel()}">‹ ${PROJEKT?'Zum Projekt':'Werkzeuge'}</a>`}
    <header class="sb-kopf"><div><p class="kicker">Skizzenbuch</p><h1>${esc(buch==='eigen'?'Meine Skizzen':projekt?.name||'Skizzenbuch')}</h1><p class="pb-intro">${buch==='eigen'?'Diese Skizzen sehen nur Sie.':'Diese Skizzen sieht das Projektteam.'}</p></div>
      <div class="pb-actions">${PROJEKT?`<div class="sb-schalter" role="tablist" aria-label="Skizzenbuch"><button type="button" role="tab" data-buch="projekt" aria-selected="${buch==='projekt'}">Projekt</button><button type="button" role="tab" data-buch="eigen" aria-selected="${buch==='eigen'}">Nur für mich</button></div>`:projekte.length?`<label class="sb-projekt"><span class="sr">Skizzenbuch eines Projekts öffnen</span><select class="pb-input" data-projekt><option value="">Skizzenbuch eines Projekts …</option>${projekte.map(p=>`<option value="${p.id}">${esc([p.number,p.name].filter(Boolean).join(' · '))}</option>`).join('')}</select></label>`:''}</div></header>
    ${aufgabe&&buch==='projekt'&&!archiv?`<p class="sb-aufgabe"><span>Für die Aufgabe <b>${esc(aufgabe.title)}</b>. Was Sie hier neu zeichnen, steht auch in ihrer Karte.</span><button type="button" class="btn btn-quiet" data-nuraufgabe aria-pressed="${nurAufgabe}">${nurAufgabe?'Alle Skizzen':'Nur ihre Skizzen'}</button></p>`:''}
    <p class="sb-melde" data-melde role="status"></p>
    ${archiv?'':`<section class="sb-neu" aria-label="Neue Skizze"><button type="button" class="sb-start haupt" data-start="blatt">${I.stift}<span><strong>Leeres Blatt</strong><small>Notieren und skizzieren</small></span></button>${buch==='projekt'?`<button type="button" class="sb-start" data-start="plan">${I.massstab}<span><strong>Auf einem Plan</strong><small>Letzter Index, im Maßstab</small></span></button>`:''}<label class="sb-start">${I.bild}<span><strong>${grob?'Auf einem Foto':'Auf einem Bild oder PDF'}</strong><small>${grob?'Aufnehmen oder auswählen':'Auswählen oder hierher ziehen'}</small></span><input type="file" accept="image/*,.heic,.heif,application/pdf,.pdf" multiple hidden data-datei></label></section>`}
    <div class="sb-leiste">${archiv?'<h2>Papierkorb</h2>':''}<input class="pb-input" type="search" placeholder="Suchen: Name, Text, Plannummer" aria-label="Skizzen durchsuchen" data-suche value="${esc(suche)}" hidden><button type="button" class="btn btn-quiet" data-archiv>${archiv?'‹ Zurück zu den Skizzen':'Papierkorb'}</button></div>
    <div class="sb-raster" data-raster><p class="meta">Skizzen werden geholt …</p></div></div>`;
}
const treffer=()=>{const q=suche.toLowerCase().trim().split(/\s+/).filter(Boolean);return liste.filter(z=>!nurAufgabe||archiv||z.merkmale?.aufgabe===aufgabe?.id).filter(z=>{const t=[z.titel,z.lesetext,...(z.merkmale?.plaene||[])].join(' ').toLowerCase();return q.every(w=>t.includes(w))})};
function karte(z){
  const m=z.merkmale||{},wer=z.created_by&&z.created_by!==ich?namen.get(z.created_by):'',b=bilder.get(z.id);
  return `<article class="sb-karte${z.angeheftet?' oben':''}" data-id="${z.id}"><a href="${esc(adresse(z.id))}" data-oeffne="${z.id}"><span class="sb-bild">${b?`<img alt="" src="${esc(b)}">`:b===''?`<i>${I.stift}</i>`:''}</span><span class="sb-text"><strong class="${s(z.titel).trim()?'':'leer'}">${esc(s(z.titel).trim()||'Ohne Titel')}</strong><small>${esc(wann(z.updated_at))}${wer?' · '+esc(wer):''}${m.massstab?' · 1:'+window.TBA_SKIZZE_KERN.massstabText(m.massstab):''}${m.blaetter>1?' · '+m.blaetter+' Blätter':''}</small></span></a>${z.angeheftet?'<span class="sb-nadel" title="Angeheftet"></span>':''}<button type="button" class="sb-mehr" data-mehr="${z.id}" aria-label="Mehr zu ${esc(s(z.titel).trim()||'dieser Skizze')}" aria-expanded="false">${I.mehr}</button></article>`;
}
function zeigeListe(){
  const r=$('[data-raster]');if(!r)return;const l=treffer(),e=$('[data-suche]');e.hidden=liste.length<7&&!suche;
  r.innerHTML=l.length?l.map(karte).join(''):`<p class="sb-leer">${suche?'Nichts gefunden.':archiv?'Der Papierkorb ist leer.':buch==='eigen'?'Noch leer. Ein Blatt nehmen und loszeichnen: Es wird von selbst gesichert.':'Noch keine Skizze in diesem Projekt. Die erste kann ein leeres Blatt sein, ein Foto von der Baustelle oder der letzte Grundriss.'}</p>`;
  beob?.disconnect();for(const k of r.querySelectorAll('.sb-karte'))if(!bilder.has(k.dataset.id))beob?.observe(k);
}
// Die Bilder kommen erst, wenn eine Karte in Sicht ist.
const wartet=new Set();let bilderUhr=0;
const beob=window.IntersectionObserver?new IntersectionObserver(l=>{for(const e of l)if(e.isIntersecting){beob.unobserve(e.target);wartet.add(e.target.dataset.id)}if(wartet.size){clearTimeout(bilderUhr);bilderUhr=setTimeout(holeBilder,40)}},{rootMargin:'300px'}):null;
async function holeBilder(){const ids=[...wartet];wartet.clear();try{const m=await V.vorschauen(sb,ids);for(const i of ids){bilder.set(i,m.get(i)||'');const b=root.querySelector('[data-id="'+i+'"] .sb-bild');if(b)b.innerHTML=bilder.get(i)?'<img alt="" src="'+esc(bilder.get(i))+'">':'<i>'+I.stift+'</i>'}}catch(e){console.warn('Vorschau',e)}}
async function holeListe(){const nr=++laden;try{const l=await V.liste(sb,{projekt:buch==='projekt'?PROJEKT:null,ich,archiv});if(nr!==laden)return;for(const z of l){const a=liste.find(q=>q.id===z.id);if(a&&a.updated_at!==z.updated_at)bilder.delete(z.id)}liste=l;zeigeListe()}catch(e){console.warn('Skizzen',e);if(nr===laden&&$('[data-raster]'))$('[data-raster]').innerHTML='<div class="pb-banner warn">Die Skizzen sind gerade nicht erreichbar. <button type="button" class="btn-quiet" data-nochmal>Noch einmal</button></div>'}}
function uebersicht(){rahmen();void holeListe()}

// ---------- In eine Skizze und zurück ----------
const adresse=(id=null)=>{const p=new URLSearchParams();if(PROJEKT)p.set('projekt',PROJEKT);if(buch==='eigen'&&PROJEKT)p.set('eigen','1');if(id)p.set('skizze',id);const q=p.toString();return location.pathname+(q?'?'+q:'')};
async function oeffneTisch(skizze,{neu=null,frisch=false,schieben=true,marke=''}={}){
  if(tisch)return;tisch={warten:true};if(schieben)history.pushState({skizze:skizze.id},'',adresse(skizze.id));
  const t=await TI.oeffne({ort:document.body,sb,ich,name,skizze,projekt:skizze.project_id?projekt||projekte.find(p=>p.id===skizze.project_id)||{id:skizze.project_id}:null,neu,marke,zurueck:({leer,stand})=>{
    tisch=null;if(new URLSearchParams(location.search).get('skizze'))history.replaceState(null,'',adresse());
    // Ein Blatt, auf dem nichts steht, bleibt nicht liegen.
    if(leer&&frisch){void V.aendere(sb,skizze.id,{archiviert:true}).then(()=>V.loesche(sb,skizze.id)).catch(()=>{}).then(holeListe);return}
    if(!$('[data-raster]'))uebersicht();const z=liste.find(q=>q.id===skizze.id);if(!z)liste.unshift(skizze);else Object.assign(z,skizze,{updated_at:new Date().toISOString()});bilder.delete(skizze.id);if(skizze.vorschau)bilder.set(skizze.id,skizze.vorschau);zeigeListe();
    void Promise.resolve(stand).then(()=>{if(skizze.vorschau)bilder.set(skizze.id,skizze.vorschau);void holeListe()});
  }});
  if(tisch?.warten)tisch=t;
}
async function neueSkizze({titel='',neu=null}={}){
  if(tisch)return;const eigen=buch==='eigen';if(!eigen&&projekt.status!=='aktiv')return melde('Das Projekt ist abgeschlossen; neue Skizzen gehen nur in «Nur für mich».');
  try{const z=await V.anlegen(sb,{projekt:eigen?null:PROJEKT,ich,titel:titel||(aufgabe&&!eigen?s(aufgabe.title).slice(0,120):''),merkmale:aufgabe&&!eigen?{aufgabe:aufgabe.id}:{}});await oeffneTisch(z,{neu,frisch:true})}catch(e){console.warn('Neue Skizze',e);tisch=null;melde('Die Skizze ließ sich nicht anlegen. '+(/fetch|Verbindung/i.test(e?.message||'')?'Bitte mit Netz noch einmal.':'Bitte noch einmal.'))}
}
// Aus der Planliste: der letzte Index dieses Plans, der im Office liegt
async function aufPlan(nummer){
  const glatt=t=>s(t).toLowerCase().replace(/[\s_-]+/g,''),{plaene}=await window.TBA_SKIZZE_AUSWAHL.lade(sb,PROJEKT),p=plaene.find(p=>glatt(p.nummer)===glatt(nummer));
  if(!p)return melde('Von '+nummer+' liegt noch kein PDF im Office. Sobald er im Austausch, in Pages oder im Desktop liegt, geht es von hier.');
  await neueSkizze({neu:t=>t.unterlage({datei_id:p.datei_id,plan:p})});
}
const mitDateien=l=>{const f=[...l].filter(x=>U.istBild(x)||U.istPdf(x));if(!f.length)return melde('Zeichnen geht auf Bildern und PDF.');void neueSkizze({neu:t=>t.mehrere(f)})};
async function auf(id,{schieben=true,marke=''}={}){
  const z=liste.find(q=>q.id===id)||await V.eine(sb,id).catch(()=>null);if(!z)return melde('Diese Skizze gibt es nicht mehr, oder sie gehört zu einem Projekt, das Sie nicht sehen.');if(z.archiviert)return melde('Diese Skizze liegt im Papierkorb. Dort lässt sie sich zurückholen.');await oeffneTisch({...z},{schieben,marke});
}

// ---------- Was sich mit einer Skizze tun lässt ----------
function menue(knopf,z){
  document.querySelector('.sb-menue')?.remove();const m=el(`<div class="sb-menue" role="menu">${archiv?`<button type="button" data-tu="zurueck">Zurückholen</button>${z.created_by===ich?'<button type="button" class="rot" data-tu="loeschen">Endgültig löschen</button>':''}`:`<button type="button" data-tu="name">Umbenennen</button><button type="button" data-tu="nadel">${z.angeheftet?'Nicht mehr anheften':'Oben anheften'}</button><button type="button" data-tu="kopie">Duplizieren</button>${!z.project_id&&(PROJEKT||projekte.length)?`<button type="button" data-tu="projekt">In ein Projekt kopieren …</button>`:''}${z.project_id?'<button type="button" data-tu="eigen">Kopie nur für mich</button>':''}<button type="button" class="rot" data-tu="weg">In den Papierkorb</button>`}</div>`);
  knopf.setAttribute('aria-expanded','true');knopf.parentElement.append(m);const zu=()=>{m.remove();knopf.setAttribute('aria-expanded','false');removeEventListener('pointerdown',aussen,true);removeEventListener('keydown',esc_,true)},aussen=e=>{if(!m.contains(e.target)&&e.target!==knopf)zu()},esc_=e=>{if(e.key==='Escape')zu()};setTimeout(()=>{addEventListener('pointerdown',aussen,true);addEventListener('keydown',esc_,true)});m.querySelector('button').focus();
  m.onclick=async e=>{const t=e.target.closest('[data-tu]')?.dataset.tu;if(!t)return;zu();try{await tuEs(t,z)}catch(x){console.warn('Skizze',x);melde('Das ging nicht. Bitte noch einmal.')}};
}
async function tuEs(t,z){
  const neuerStand=async x=>{Object.assign(z,await V.aendere(sb,z.id,x)||{})};
  if(t==='name'){const n=await frage('Skizze benennen',s(z.titel));if(n){await neuerStand({titel:n.slice(0,200)});zeigeListe()}}
  if(t==='nadel'){await neuerStand({angeheftet:!z.angeheftet});await holeListe()}
  if(t==='weg'){await neuerStand({archiviert:true});liste=liste.filter(q=>q!==z);zeigeListe();melde('Liegt im Papierkorb.',async()=>{await V.aendere(sb,z.id,{archiviert:false});await holeListe()})}
  if(t==='zurueck'){await neuerStand({archiviert:false});liste=liste.filter(q=>q!==z);zeigeListe();melde('Zurück im Skizzenbuch.')}
  if(t==='loeschen'){if(!await bestaetige('«'+(s(z.titel).trim()||'Ohne Titel')+'» endgültig löschen?','Die Skizze lässt sich danach nicht zurückholen. Dateien im Desktop bleiben.','Endgültig löschen'))return;await V.loesche(sb,z.id);liste=liste.filter(q=>q!==z);zeigeListe();melde('Gelöscht.')}
  if(t==='kopie'||t==='eigen'||t==='projekt'){
    let ziel=t==='eigen'?null:z.project_id;if(t==='projekt'){ziel=PROJEKT||await waehleProjekt();if(!ziel)return}
    melde('Die Kopie wird gemacht …');await V.kopiere(sb,{von:z,projekt:ziel,ich,titel:(s(z.titel).trim()||'Ohne Titel')+(t==='kopie'?' (Kopie)':'')});if(t==='kopie')await holeListe();melde(t==='eigen'?'Liegt jetzt auch in «Nur für mich».':t==='projekt'?'Liegt jetzt auch im Skizzenbuch des Projekts.':'Dupliziert.');
  }
}
function dialog(html){const q=el('<dialog class="sz-dialog"></dialog>');q.innerHTML=html;document.body.append(q);q.addEventListener('close',()=>setTimeout(()=>q.remove(),0));q.addEventListener('click',e=>{if(e.target.closest('[data-nein]')||e.target===q)q.close()});q.showModal();return q}
function frage(titel,wert){const q=dialog(`<form method="dialog"><h2>${esc(titel)}</h2><input class="pb-input" value="${esc(wert)}" maxlength="200" autocomplete="off"><div class="sz-knopfreihe"><button type="button" class="btn" data-nein>Abbrechen</button><button type="submit" class="btn btn-primary">Speichern</button></div></form>`),i=q.querySelector('input');i.focus();i.select();return new Promise(ok=>{let w='';q.querySelector('form').onsubmit=()=>{w=i.value.trim()};q.addEventListener('close',()=>ok(w))})}
function bestaetige(titel,text,knopf){const q=dialog(`<h2>${esc(titel)}</h2><p>${esc(text)}</p><div class="sz-knopfreihe"><button type="button" class="btn" data-nein>Abbrechen</button><button type="button" class="btn btn-danger" data-ja>${esc(knopf)}</button></div>`);return new Promise(ok=>{let ja=false;q.querySelector('[data-ja]').onclick=()=>{ja=true;q.close()};q.addEventListener('close',()=>ok(ja))})}
function waehleProjekt(){const q=dialog(`<h2>In welches Projekt?</h2><p>Das Projektteam sieht dann die Kopie. Ihre eigene Skizze bleibt, wie sie ist.</p><div class="sb-projektwahl">${projekte.map(p=>`<button type="button" data-p="${p.id}">${esc([p.number,p.name].filter(Boolean).join(' · '))}</button>`).join('')}</div><div class="sz-knopfreihe"><button type="button" class="btn" data-nein>Abbrechen</button></div>`);return new Promise(ok=>{let w=null;q.addEventListener('click',e=>{const p=e.target.closest('[data-p]');if(p){w=p.dataset.p;q.close()}});q.addEventListener('close',()=>ok(w))})}

root.addEventListener('click',e=>{
  const o=e.target.closest('[data-oeffne]');if(o){if(e.metaKey||e.ctrlKey)return;e.preventDefault();if(archiv)return melde('Zum Zeichnen erst zurückholen.');void auf(o.dataset.oeffne);return}
  const t=e.target.closest('button');if(!t)return;const x=t.dataset;
  if(x.mehr)return menue(t,liste.find(z=>z.id===x.mehr));if(x.start==='blatt')void neueSkizze();if(x.start==='plan')void neueSkizze({neu:q=>q.unterlageHolen()});
  if(x.buch&&x.buch!==buch){buch=x.buch;archiv=false;suche='';liste=[];history.replaceState(null,'',adresse());uebersicht()}if('nuraufgabe' in x){nurAufgabe=!nurAufgabe;uebersicht();return}if('archiv' in x){archiv=!archiv;suche='';liste=[];uebersicht()}if('nochmal' in x)void holeListe();
});
root.addEventListener('input',e=>{if(e.target.matches('[data-suche]')){suche=e.target.value;zeigeListe()}});
root.addEventListener('change',e=>{if(e.target.matches('[data-datei]')&&e.target.files.length){mitDateien(e.target.files);e.target.value=''}if(e.target.matches('[data-projekt]')&&e.target.value)location.href=location.pathname+'?projekt='+e.target.value});
document.addEventListener('dragover',e=>{if(!tisch&&[...e.dataTransfer?.types||[]].includes('Files'))e.preventDefault()});document.addEventListener('drop',e=>{if(!tisch&&e.dataTransfer?.files?.length){e.preventDefault();mitDateien(e.dataTransfer.files)}});
document.addEventListener('paste',e=>{if(tisch||e.target.closest?.('input,textarea,dialog'))return;const f=[...e.clipboardData?.files||[]];if(f.length){e.preventDefault();mitDateien(f)}});
addEventListener('popstate',()=>{const id=new URLSearchParams(location.search).get('skizze');if(!id&&tisch?.schliesse)void tisch.schliesse();else if(id&&!tisch&&UUID.test(id))void auf(id,{schieben:false})});
window.TBA_OFFICE_TOOL=Object.freeze({kind:'skizzenbuch',revision:()=>0,pending:()=>!!tisch?.offen,flush:async()=>{await tisch?.flush?.()}});

async function start(){
  if(!sb)return fehler('Office-Verbindung nicht verfügbar.');
  const {data,error}=await sb.auth.getSession(),session=data?.session;if(error||!session){if(inApp){void window.WINDOW_NATIVE.call('session.signIn');return fehler('Bitte in der App anmelden.')}if(IM_REITER)return fehler('Bitte in TBA Office neu anmelden.');location.href='./';return}ich=session.user.id;
  try{
    const [mi,pr,al]=await Promise.all([sb.from('office_members').select('user_id,display_name,role,is_active'),PROJEKT?sb.from('office_projects').select('id,number,name,status,projektleiter_id').eq('id',PROJEKT).maybeSingle():Promise.resolve({data:null}),PROJEKT?Promise.resolve({data:[]}):sb.from('office_projects').select('id,number,name,status').eq('status','aktiv').order('number',{ascending:true})]);
    const selbst=(mi.data||[]).find(m=>m.user_id===ich);if(!selbst?.is_active)return fehler('Kein Zugriff auf TBA Office.');name=s(selbst.display_name);namen=new Map((mi.data||[]).map(m=>[m.user_id,s(m.display_name).split(/\s+/)[0]]));projekt=pr.data;projekte=al.data||[];
    if(PROJEKT){if(!projekt)return fehler('Dieses Projekt gibt es nicht, oder es fehlt der Zugriff.');if(selbst.role!=='admin'&&projekt.projektleiter_id!==ich){const te=await sb.from('office_project_members').select('user_id').eq('project_id',PROJEKT).eq('user_id',ich).limit(1);if(!te.error&&!te.data?.length)return fehler('Das Skizzenbuch eines Projekts sieht sein Team. Die Projektleitung nimmt Sie ins Team auf; Ihre eigenen Skizzen finden Sie unter Werkzeuge.')}}
    // Aus der Karte einer Aufgabe: Was hier entsteht, gehört zu ihr; ihre Skizzen stehen dann in der Karte.
    if(PROJEKT&&uuid('aufgabe')){const {data:t}=await sb.from('isabella_tasks').select('id,title').eq('id',uuid('aufgabe')).eq('project_id',PROJEKT).maybeSingle();aufgabe=t||null}
    uebersicht();const id=uuid('skizze'),datei=uuid('datei'),marke=/^[a-z0-9]{4,40}$/i.test(params.get('marke')||'')?params.get('marke'):'';
    if(id)await auf(id,{schieben:false,marke});
    else if(datei&&PROJEKT){history.replaceState(null,'',adresse());await neueSkizze({neu:t=>t.unterlage({datei_id:datei,plan:null})})}
    else if(params.get('plan')&&PROJEKT){history.replaceState(null,'',adresse());await aufPlan(params.get('plan'))}
    else if(params.get('neu')==='1'){history.replaceState(null,'',adresse());await neueSkizze()}
  }catch(e){console.error('Skizzenbuch',e);fehler(e?.message||'Das Skizzenbuch ist nicht erreichbar.')}
}
void start();
})();
