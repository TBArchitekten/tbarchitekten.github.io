/* TBA Office · Eine Fundstelle öffnet ihren Paragrafen (25.12.2026, Claude). Wo das Office «Art. 6 Abs. 5 BayBO» schreibt (Machbarkeit, Assistent, Wissen),
   macht vorschriften-verweis.js daraus einen Link. Ein Klick zeigt den geltenden Wortlaut als Blatt über der Seite, mit Fassung und amtlichem Link;
   schließen, und man ist, wo man war. Nennt die Fundstelle einen Absatz, steht nur der da; «Ganzer Artikel» zeigt den Rest. Verweise im Text blättern im Blatt
   weiter. Kern, Themen und Stil kommen erst mit dem ersten Klick; ebenso die Verbindung zum Office auf Seiten, die sonst keine brauchen (Handbuch).
     TBA_VORSCHRIFTEN_BLATT.oeffne('by-baybo:6:5a')      jeder Link mit data-vorschrift="by-baybo:6:5a" tut es von selbst
     TBA_VORSCHRIFTEN_BLATT.verlinke(element)            macht die Fundstellen in seinem Text zu solchen Links; <script … data-verlinke="main"> tut es beim Laden.
                                                         Ein Link auf die amtliche Seite behält seine Adresse und öffnet mit einem Klick dasselbe Blatt.
     <script … data-verlinke-immer=".as-msg.ki">         dasselbe für jedes passende Stück, das eine Seite später zeichnet (Antworten der Assistenten)
     await TBA_VORSCHRIFTEN_BLATT.zahlenVon(land)        die geltenden Zahlen eines Landes für Seiten, die selbst rechnen (Modell); land: Kürzel oder laender => Kürzel
     await TBA_VORSCHRIFTEN_BLATT.amHaus(masse)          was die Bauordnung zum Entwurf einer Machbarkeit sagt (masse: machbarkeit-projekt.js); null: Das Office hat die
                                                         Bauordnung dieses Landes nicht im Wortlaut */
(()=>{
'use strict';
const WURZEL=new URL('./',document.currentScript?.src||location.href),adresse=n=>new URL(n,WURZEL).href;
// Reihenfolge und Fassungen wie in vorschriften.html (Test)
const SKRIPTE=['vorschriften-themen.js?v=15','vorschriften-verweis.js?v=12','vorschriften-kern.js?v=20','vorschriften-laender.js?v=11'],STIL='vorschriften.css?v=15';
const s=v=>v===null||v===undefined?'':String(v),esc=t=>s(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),heute=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'});
// Die Verbindung zum Office, wie in jeder Seite, die eine hat; ohne Anmeldung liest niemand den Wortlaut (RLS).
const VERBINDUNG=['https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.0/dist/umd/supabase.min.js','office-config.js?v=1','shared/netz.js?v=1','shared/supabase-client.js?v=office7'];
// Dazu, was nur zum Rechnen am Haus nötig ist, in der Fassung von vorschriften.html (Test)
const ZAHLEN=['vorschriften-werte.js?v=7','vorschriften-pruefen.js?v=12'];
let bereit=null,koepfe=null,blatt=null,lauf=0,zahlen=null;const weg=[],teile=new Map();
const skript=n=>document.querySelector('script[src*="'+n.split('?')[0]+'"]')?null:new Promise((ok,nein)=>{const e=document.createElement('script');e.src=adresse(n);e.async=false;e.onload=()=>ok();e.onerror=()=>{e.remove();nein(Error(n))};document.head.append(e)});
const muss=r=>{if(r?.error)throw Error(r.error.message||s(r.error));return r?.data};
// Der Stil kommt erst mit dem Blatt: Wer nur rechnen lässt (amHaus), soll seine Seite nicht neu gezeichnet bekommen.
const stil=()=>{if(document.querySelector('link[href*="vorschriften.css"]'))return;const l=document.createElement('link');l.rel='stylesheet';l.href=adresse(STIL);document.head.append(l)};
function laden(){
  if(!bereit)bereit=(async()=>{
    if(!window.MINDS_SUPABASE)for(const n of VERBINDUNG)await skript(n);
    const sb=window.MINDS_SUPABASE;if(!sb)throw Error('Office-Verbindung');
    const [r]=await Promise.all([sb.from('office_vorschriften').select('id,land,kuerzel,titel,einheit,url,muster,gilt_ab,stand,angekuendigt,fassungen,teile_anzahl,geprueft_am,sortierung,gruppe,fehler').order('sortierung'),...SKRIPTE.map(skript)]);
    koepfe=new Map((muss(r)||[]).filter(v=>v.teile_anzahl).map(v=>[v.id,window.TBA_VORSCHRIFTEN.kopf(v)]));if(!koepfe.size)bereit=null;
  })().catch(e=>{bereit=null;throw e});
  return bereit;
}
async function rechnet(land){
  await laden();await(zahlen||=Promise.all(ZAHLEN.map(skript)).catch(e=>{zahlen=null;throw e}));
  const K=window.TBA_VORSCHRIFTEN,P=window.TBA_VORSCHRIFTEN_PRUEFEN,l=s(typeof land==='function'?land(window.TBA_VORSCHRIFTEN_LAENDER):land);if(!koepfe.has(K.BAUORDNUNG[l])||!P.LAENDER.includes(l))return null;
  await Promise.all([...P.gebraucht([l])].map(async([v,x])=>{
    const offen=[...x].filter(y=>!teile.has(v+' '+y));if(!offen.length||!koepfe.has(v))return;
    const r=muss(await window.MINDS_SUPABASE.from('office_vorschrift_teile').select('vorschrift_id,schluessel,nr,inhalt,gilt_ab').eq('vorschrift_id',v).is('gilt_bis',null).in('schluessel',offen))||[];for(const y of offen)teile.set(v+' '+y,r.find(t=>t.schluessel===y)||null)}));
  return {K,P,land:l,ort:z=>[K.kurz(koepfe.get(z.v),teile.get(z.v+' '+z.s),z.a)+' '+koepfe.get(z.v).kuerzel,[z.v,z.s,z.a].filter(Boolean).join(':')]};
}
/* → {P, land, buch, w(id) → {zahlen, satz, stelle: [Text, Stelle]} oder null, wo das Land dazu nichts sagt} oder null, wenn das Office das Land nicht im Wortlaut hat */
async function zahlenVon(land){
  const r=await rechnet(land);if(!r)return null;const buch=r.P.buch({land:r.land,tag:heute(),heute:heute(),teile,koepfe});
  return {P:r.P,land:r.land,buch,w:id=>{const c=buch(id);return c?.zahlen&&teile.get(c.z.v+' '+c.z.s)?{zahlen:c.zahlen,satz:c.z.satz,stelle:r.ort(c.z)}:null}};
}
/* Für das Haus mit der höchsten Klasse. Gibt {haus, adresse, klasse, ergebnisse, dann} wie vorschriften-pruefen.js; jede Zeile trägt dazu ihre Fundstellen als
   [Text, Stelle]; dann: was sich am nächsten Tag ändert, oder null. adresse: der Teil hinter «pruefen=», mit dem das Werkzeug dieselben Maße zeigt. */
async function amHaus(masse){
  const x=await rechnet(masse?.land);if(!x)return null;const {P,land,ort}=x;
  const i=P.strengstes(masse),angaben=P.ausStudie(masse,i),r=P.pruefen(angaben,{land,tag:heute(),heute:heute(),teile,koepfe}),dann=P.bald(angaben,{land,tag:heute(),heute:heute(),teile,koepfe},r);
  return {...r,dann,haus:i,adresse:P.alsText(angaben),ergebnisse:r.ergebnisse.map(x=>({...x,stellen:[...new Map(x.z.filter(z=>teile.get(z.v+' '+z.s)).map(z=>[[z.v,z.s,z.a].join(),ort(z)])).values()]}))};
}
function fenster(){
  if(blatt)return blatt;
  const d=document.createElement('dialog');d.className='vs-blatt';d.setAttribute('aria-labelledby','vsBlattTitel');
  d.innerHTML='<div class="vs-blatt-leiste"><button type="button" class="vs-link" data-blatt-zurueck hidden>‹ Zurück</button><button type="button" class="vs-blatt-zu" data-blatt-zu aria-label="Schließen">×</button></div><div class="vs-blatt-innen" data-blatt-innen></div>';
  let daneben=false;const aussen=e=>{if(e.target!==d)return false;const r=d.getBoundingClientRect();return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom};
  d.addEventListener('pointerdown',e=>{daneben=aussen(e)});
  d.addEventListener('click',e=>{
    if(daneben&&aussen(e)||e.target.closest('[data-blatt-zu]'))return d.close();
    // Verweise im Text sind Links; mit Strg oder der mittleren Taste öffnen sie «Vorschriften» in einem neuen Fenster.
    if(e.target.closest('a.vs-verweis')){if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault()}
    if(e.target.closest('[data-blatt-zurueck]')){weg.pop();return void zeige()}
    if(e.target.closest('[data-blatt-ganz]')){weg[weg.length-1].ganz=true;return void zeige()}
    // Der Name einer Richtlinie in einer Tabelle: ihr erster Abschnitt, von dort blättert man weiter.
    const g=e.target.closest('[data-gesetz]');if(g){weg.push({stelle:g.dataset.gesetz.split(':')[0]+':',href:''});return void zeige()}
    const v=e.target.closest('[data-stelle]');if(v){weg.push({stelle:v.dataset.stelle.trim().split(' ').join(':'),href:''});return void zeige()}
    const k=e.target.closest('[data-kopiere]');if(k)void navigator.clipboard?.writeText(k.dataset.kopiere).then(()=>{k.textContent='Kopiert'},()=>{});
    if(e.target.closest('[data-blatt-nochmal]'))void zeige();
    if(e.target.closest('a[data-blatt-seite]'))setTimeout(()=>d.close(),0);
  });
  // Was hier getippt wird, gehört nicht den Tastenkürzeln der Seite darunter.
  for(const art of ['keydown','keyup','keypress'])d.addEventListener(art,e=>e.stopPropagation());
  d.addEventListener('close',()=>{lauf++;weg.length=0;blatt=null;setTimeout(()=>d.remove(),0)});
  document.body.append(d);blatt=d;d.showModal();return d;
}
// Was eine Richtlinie oder ein Muster gilt: für das Land, das man in «Vorschriften» gewählt hat, sonst Bayern
function gilt(v){
  const L=window.TBA_VORSCHRIFTEN_LAENDER;let land='BY';try{const m=JSON.parse(localStorage.getItem('tba-office-vorschriften-v1')||'{}');if(L.NAMEN[m?.land])land=m.land}catch{}
  const r=L.rolleHtml(L.rolle(v.id,land,koepfe),koepfe);return (r?'<p class="vs-gilt">'+r+'</p>':'')+(s(v.fehler).startsWith('neue_ausgabe')?'<p class="vs-wechsel"><b>Auf der amtlichen Seite steht eine neue Ausgabe.</b> Der Text hier ist noch die bisherige.</p>':'');
}
async function zeige(){
  stil();const d=fenster(),innen=d.querySelector('[data-blatt-innen]'),meins=++lauf,hier=weg[weg.length-1];let [v,x,a='']=s(hier?.stelle).split(':');
  d.querySelector('[data-blatt-zurueck]').hidden=weg.length<2;
  const warte=setTimeout(()=>{if(meins===lauf)innen.innerHTML='<h2 id="vsBlattTitel" class="sr">Vorschrift</h2><p class="meta">Wird geladen …</p>'},innen.firstChild?400:0);
  try{
    await laden();const K=window.TBA_VORSCHRIFTEN,kopf=koepfe.get(v);
    const lies=k=>window.MINDS_SUPABASE.from('office_vorschrift_teile').select('schluessel,nr,titel,inhalt,gilt_ab,gilt_bis').eq('vorschrift_id',v).eq('schluessel',k).is('gilt_bis',null).maybeSingle().then(muss);
    let t=kopf&&x?await lies(x):null;
    // Eine Nummer ohne eigenen Abschnitt («Nr. 8.1») führt zu dem, in dem sie steht; ohne Nummer beginnt es vorn.
    if(kopf&&!t){const l=(muss(await window.MINDS_SUPABASE.from('office_vorschrift_teile').select('schluessel').eq('vorschrift_id',v).is('gilt_bis',null).order('reihenfolge').limit(1000))||[]).map(y=>y.schluessel),y=x?K.finde(l,x,a):l.length?{s:l[0],a:''}:null;if(y){({s:x,a}=y);hier.stelle=[v,x,a].filter(Boolean).join(':');t=await lies(x)}}
    if(meins!==lauf)return;clearTimeout(warte);
    const seite=new URL(weg.find(y=>/vorschriften\.html/.test(y.href))?.href||adresse('vorschriften.html'),location.href);for(const k of ['themen','frage','gesetz'])seite.searchParams.delete(k);seite.searchParams.set('stelle',[v,x,a].filter(Boolean).join(':'));
    // Niemand ist angemeldet: Dann kommt nichts zurück, auch kein Fehler.
    if(!koepfe.size){const amtlich=/^https:\/\/www\.gesetze-/.test(s(hier.href))?hier.href:'';innen.innerHTML='<h2 id="vsBlattTitel">Den Wortlaut zeigt das Office nach der Anmeldung.</h2><p class="vs-fusszeile"><a class="vs-link" href="'+esc(adresse('app/'))+'">Zum Office</a>'+(amtlich?'<a href="'+esc(amtlich)+'" target="_blank" rel="noopener">Amtliche Seite ↗</a>':'')+'</p>';return}
    const nur=t&&a&&!hier.ganz?K.absatz(t,a):[],teil=nur.length&&(K.phaseVon(a)||nur.length<t.inhalt.length)?nur:t?.inhalt||[];
    const auf='<a class="vs-link" data-blatt-seite href="'+esc(seite.href.replace(/%3A/g,':'))+'">In «Vorschriften» öffnen</a>';
    innen.innerHTML=!t?'<h2 id="vsBlattTitel">'+esc(kopf?kopf.einheit+' '+x+' '+kopf.kuerzel:'Vorschrift')+'</h2><p class="meta">Diese Stelle hat das Office nicht im Wortlaut.'+(kopf?' <a href="'+esc(K.amtlich(kopf,{schluessel:x}))+'" target="_blank" rel="noopener">Amtliche Seite ↗</a>':'')+'</p>'
      :'<p class="vs-pfad">'+esc(kopf.titel.replace(/ \(.*\)$/,''))+(kopf.land==='BW'?' für Baden-Württemberg':'')+'</p><h2 id="vsBlattTitel"><span>'+esc(t.nr)+'</span> '+esc(K.titelVon(t)[0])+'</h2>'+(K.titelVon(t)[1]?'<p class="vs-zusatz">'+esc(K.titelVon(t)[1])+'</p>':'')+'<p class="vs-fusszeile oben"><span>'+esc(K.fassungLang(kopf))+'</span></p>'+
        K.wechselHtml(kopf,heute(),x)+gilt(kopf)+
        '<div class="vs-text">'+(K.html(teil,{eigen:v,hier:x,marken:K.gemeint(t,a),bilder:adresse('vorschriften-bilder/'),wo:adresse('vorschriften.html'),liste:[...koepfe.values()]})||'<p class="meta">Ohne Text.</p>')+'</div>'+(teil!==t.inhalt?'<p class="vs-mehr"><button type="button" class="vs-link" data-blatt-ganz>'+(/^Anlage/.test(t.nr)?'Ganze Anlage':/^Anhang/.test(t.nr)?'Ganzer Anhang':'Ganzer '+K.stueckName(kopf))+'</button></p>':'')+
        '<p class="vs-fusszeile">'+auf+'<a href="'+esc(K.amtlich(kopf,t))+'" target="_blank" rel="noopener">Amtliche Seite ↗</a><button type="button" class="vs-link" data-kopiere="'+esc(K.fundstelle(kopf,t,a))+'">Fundstelle kopieren</button></p>';
    const p=K.phaseVon(a),m=a&&teil===t?.inhalt&&innen.querySelector(p?'.vs-text [data-abs="'+p.nr+'lph'+p.n+'"]':'.vs-text>.vs-abs[data-abs="'+CSS.escape(a)+'"]');innen.scrollTop=0;if(m){m.classList.add('ist-gemeint');if(m.offsetTop>innen.clientHeight*.55)innen.scrollTop=m.offsetTop-90}
    const h=innen.querySelector('h2');h.tabIndex=-1;h.focus({preventScroll:true});
  }catch(e){if(meins!==lauf)return;clearTimeout(warte);console.error('Vorschriften',e);innen.innerHTML='<h2 id="vsBlattTitel">Der Wortlaut ist gerade nicht erreichbar.</h2><p><button type="button" class="vs-link" data-blatt-nochmal>Noch einmal</button></p>'}
}
/* stelle: 'by-baybo:6' oder 'by-baybo:6:5a'; href: der Link, aus dem es kam (Projekt und Karte bleiben, wenn man von hier in das Werkzeug geht) */
function oeffne(stelle,href=''){if(!/^[a-z]+-[a-z]+:[0-9a-z-]+(:[0-9a-z.]+)?$/.test(s(stelle)))return false;weg.length=0;weg.push({stelle:s(stelle),href});void zeige();return true}
// Vor den übrigen Klicks der Seite: Sonst öffnete die App das Werkzeug statt des Blatts. Mit Strg, Umschalt oder der mittleren Taste bleibt es ein Link.
document.addEventListener('click',e=>{const l=e.target.closest?.('a[data-vorschrift]');if(!l||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;if(!oeffne(l.dataset.vorschrift,l.href))return;e.preventDefault();e.stopImmediatePropagation()},true);
/* Fundstellen im Text eines Elements zu Links machen, ohne es neu zu bauen: Knöpfe, Felder und Links darin bleiben, wie sie sind. */
function verlinke(wurzel,{land=''}={}){
  const V=window.TBA_VORSCHRIFTEN_VERWEIS;if(!V||!wurzel)return 0;const geher=document.createTreeWalker(wurzel,NodeFilter.SHOW_TEXT,{acceptNode:n=>/§|Art\.|Artikel|Anlage|Nr\.|Abschnitt/.test(n.data)&&!n.parentElement?.closest('a,button,code,pre,textarea,select,script,style,label,[contenteditable]')?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT}),l=[];
  while(geher.nextNode())l.push(geher.currentNode);let zahl=0;
  for(const a of wurzel.querySelectorAll('a[href*="gesetze-"]:not([data-vorschrift])')){const x=V.ausAdresse(a.href);if(x){a.dataset.vorschrift=x;zahl++}}
  for(const n of l){const h=V.verlinke(esc(n.data),{land,wo:adresse('vorschriften.html')});if(!h.includes('data-vorschrift'))continue;const x=document.createElement('template');x.innerHTML=h;zahl+=x.content.querySelectorAll('a').length;n.replaceWith(x.content)}
  return zahl;
}
function beobachte(auswahl){
  let dran=new Set(),uhr=0;const los=()=>{uhr=0;const l=[...dran],e=new Set();dran=new Set();for(const n of l){if(!n.isConnected)continue;const um=n.closest(auswahl);if(um)e.add(um);else for(const x of n.querySelectorAll(auswahl))e.add(x)}for(const x of e)verlinke(x)};
  new MutationObserver(m=>{for(const x of m)for(const n of x.addedNodes){const e=n.nodeType===1?n:n.parentElement;if(e)dran.add(e)}if(dran.size&&!uhr)uhr=requestAnimationFrame(los)}).observe(document.body,{childList:true,subtree:true});
  for(const x of document.querySelectorAll(auswahl))verlinke(x);
}
const selbst=document.currentScript?.dataset||{};if(selbst.verlinke)verlinke(document.querySelector(selbst.verlinke));if(selbst.verlinkeImmer)beobachte(selbst.verlinkeImmer);
window.TBA_VORSCHRIFTEN_BLATT=Object.freeze({oeffne,verlinke,amHaus,zahlenVon,SKRIPTE,ZAHLEN,STIL});
})();
