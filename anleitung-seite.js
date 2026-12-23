/* TBA Office · Das Handbuch: alle Anleitungen in einem Buch (23.12.2026; Gari: «hacer con todos los Anleitungen un “Buch“ de Office en donde está
   todo adentro»). Ohne ?id= der Inhalt mit Suche, mit ?id= eine Anleitung mit «Weiter» zur nächsten, mit ?druck alles hintereinander zum Drucken
   oder Sichern als PDF. Das Buch gibt es nur einmal: Es sind dieselben Texte, die der Assistent liest, immer in der heutigen Fassung.
   Kein Zugang nötig: Hier steht nichts aus einem Projekt. */
(()=>{
'use strict';
const K=window.TBA_ANLEITUNG,esc=K.esc,$=s=>document.querySelector(s),seite=$('#aSeite'),q=new URLSearchParams(location.search),id=q.get('id')||'';
const hole=async p=>{const r=await fetch('./'+p,{cache:'no-cache'});if(!r.ok)throw new Error(String(r.status));return r.text()};
const fuss='<footer class="a-fuss">TBA Office · Internes Arbeitsmittel. Der Assistent im Office kennt das ganze Handbuch: Man kann ihn auch einfach fragen.</footer>';
const gross=x=>/\.html$/.test(x.pfad),heute=()=>new Date().toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric'});

/* Eine Anleitung als Text. vor: Vorsatz für Sprungmarken (im Druck stehen alle in einem Dokument; «A1» gibt es in jeder Leistungsphase). */
async function text(x,liste,vor=''){
  if(!gross(x)){
    const r=K.lies(await hole(x.pfad),liste),d=document.createElement('div');
    d.innerHTML='<div class="a-text">'+r.vorspann+r.abschnitte.map(a=>'<section id="'+a.id+'">'+(a.titel?'<h2>'+K.zeile(a.titel,liste)+'</h2>':'')+a.html+'</section>').join('')+
      (r.technik.length?'<details class="a-technik"><summary>Technik: für die, die das Office bauen</summary>'+r.technik.map(a=>'<section>'+(a.titel&&a.titel!=='Technik'?'<h3>'+K.zeile(a.titel,liste)+'</h3>':'')+a.html+'</section>').join('')+'</details>':'')+'</div>';
    return {el:verweise(d,x,liste,vor),abschnitte:r.abschnitte.filter(a=>a.titel).map(a=>({id:a.id,titel:K.zeile(a.titel).replace(/<[^>]+>/g,'')}))};
  }
  // Die großen Anleitungen bringen Seite und Bilder mit; hier zählt ihr Inhalt.
  const doc=new DOMParser().parseFromString(await hole(x.pfad),'text/html'),haupt=doc.querySelector('main'),d=document.createElement('div');
  for(const s of doc.querySelectorAll('head style'))if(![...document.head.querySelectorAll('style[data-anleitung]')].some(y=>y.textContent===s.textContent)){const y=document.createElement('style');y.dataset.anleitung='';y.textContent=s.textContent;document.head.append(y)}
  haupt.querySelectorAll('script,.a-fuss').forEach(y=>y.remove());d.append(...[...haupt.childNodes].map(n=>document.importNode(n,true)));
  return {el:verweise(d,x,liste,vor),abschnitte:[]};
}
// Verweise zwischen den Anleitungen bleiben im Buch; im Druck springen sie im selben Dokument.
function verweise(d,x,liste,vor){
  const nach=new Map(liste.map(y=>[y.pfad,y]));
  if(vor){d.querySelectorAll('[id]').forEach(e=>{e.id=vor+'--'+e.id});d.querySelectorAll('label[for]').forEach(e=>{e.htmlFor=vor+'--'+e.htmlFor})}
  d.querySelectorAll('a[href]').forEach(a=>{
    const [p,m]=a.getAttribute('href').split('#'),andere=/^\.\/anleitung\.html\?id=([\w-]+)$/.exec(p)?.[1]||nach.get(p.replace(/^\.\//,''))?.id;
    if(!p){if(vor&&m)a.setAttribute('href','#'+vor+'--'+m);return}
    if(andere)a.setAttribute('href',vor?'#'+andere+(m?'--'+m:''):'./anleitung.html?id='+andere+(m?'#'+m:''));
  });
  return d;
}
const springe=()=>{if(location.hash)document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView({behavior:'instant'})};

// ---------- Inhalt und Suche ----------
const eintrag=x=>'<li><a href="'+esc(K.adresse(x))+'"><span class="a-nr">'+x.nr+'</span><span><strong>'+esc(K.name(x))+'</strong><small>'+esc(x.kurz||'')+'</small></span></a></li>';
let buch=null;
// Alle Texte, in Abschnitten; geladen beim ersten Suchen.
const alleTexte=liste=>buch=buch||Promise.all(K.kapitel(liste).flatMap(g=>g.eintraege).map(async x=>{
  const {el}=await text(x,liste).catch(()=>({el:document.createElement('div')}));el.querySelectorAll('.a-technik').forEach(y=>y.remove());
  return [...el.querySelectorAll('section[id],article[id]')].map(s=>{const c=s.cloneNode(true);c.querySelectorAll('section[id],article[id],.kicker,.pl-kopf').forEach(y=>y.remove());const h=c.querySelector('h2,h3'),titel=h?.textContent.trim()||'';h?.remove();
    c.querySelectorAll('p,li,td,th,dt,dd,h3,h4,tr').forEach(y=>y.append(' '));return {id:x.id,name:K.name(x),nr:x.nr,anker:s.id,titel,text:c.textContent}}).filter(a=>a.titel);
})).then(l=>l.flat()).catch(e=>{buch=null;throw e});
function inhalt(liste){
  document.title='Handbuch | TBA Office';
  seite.innerHTML='<div class="a-hero"><p class="kicker">TBA Office</p><h1>Das Handbuch.</h1><p class="lead">Alle Anleitungen in einem Buch: nachschlagen, der Reihe nach lesen oder drucken. Es zeigt immer die heutige Fassung und steht in jedem Projekt im Desktop, im Ordner «Anleitungen».</p>'+
    '<div class="a-werkzeug"><label class="a-suche"><span class="a-vh">Im Handbuch suchen</span><input type="search" id="aSuche" placeholder="Suchen, zum Beispiel «Planliste» oder «Rechnung»" autocomplete="off"></label><a class="a-knopf" href="./anleitung.html?druck">Drucken oder als PDF sichern</a></div></div>'+
    '<div id="aListe" aria-live="polite"></div><div id="aStellen" aria-live="polite"></div>'+fuss;
  let lauf=0;const feld=$('#aSuche'),male=async()=>{
    const wort=feld.value.trim(),g=K.kapitel(liste,K.suche(liste,wort)),nr=++lauf,ziel=$('#aStellen');
    $('#aListe').innerHTML=g.map(x=>'<section class="a-kapitel" id="'+esc(x.key)+'"><h2><span class="a-nr">'+x.nr+'</span>'+esc(x.titel)+'</h2><ul>'+x.eintraege.map(eintrag).join('')+'</ul></section>').join('');
    if(wort.length<3){ziel.innerHTML=g.length?'':'<p class="meta">Dazu gibt es keine Anleitung.</p>';return}
    if(!buch)ziel.innerHTML='<p class="meta">Der Text wird durchsucht …</p>';
    const st=K.stellen(await alleTexte(liste).catch(()=>[]),wort);if(nr!==lauf)return;
    ziel.innerHTML=st.length?'<section class="a-kapitel a-stellen"><h2>Im Text</h2><ul>'+st.map(a=>'<li><a href="./anleitung.html?id='+esc(a.id)+'#'+esc(encodeURIComponent(a.anker))+'"><span class="a-nr">'+a.nr+'</span><span><strong>'+esc(a.titel)+'</strong><small>'+esc(a.name)+': '+esc(a.auszug)+'</small></span></a></li>').join('')+'</ul></section>':'<p class="meta">Im Text steht dazu nichts. Der Assistent im Office hilft weiter.</p>';
  };
  feld.value=q.get('suche')||'';void male();feld.addEventListener('input',()=>void male());springe();
}

// ---------- Lesen ----------
async function lesen(liste){
  const n=K.nachbarn(liste,id),x=n.hier,{el,abschnitte}=await text(x,liste),kapitel='Kapitel '+n.hier.kapitel.nr+' · '+n.hier.kapitel.titel;
  document.title=x.nr+' '+K.name(x)+' · Handbuch | TBA Office';$('#aZurueck').textContent='‹ Inhalt';$('#aZurueck').href='./anleitung.html';
  seite.innerHTML=gross(x)?'':'<div class="a-hero"><p class="kicker">'+esc(kapitel)+'</p><h1 class="a-titel">'+esc(K.name(x))+'</h1>'+(x.kurz?'<p class="lead">'+esc(x.kurz)+'</p>':'')+
    (abschnitte.length>2?'<nav class="a-sprung" aria-label="Abschnitte" style="margin-top:26px">'+abschnitte.map(a=>'<a href="#'+a.id+'">'+a.titel+'</a>').join('')+'</nav>':'')+'</div>';
  if(gross(x)){const k=el.querySelector('.a-hero .kicker');if(k)k.textContent=kapitel}
  seite.append(...el.childNodes);
  const w=(y,wort,rel)=>y?'<a rel="'+rel+'" href="'+esc(K.adresse(y))+'"><small>'+wort+'</small><strong>'+y.nr+' '+esc(K.name(y))+'</strong></a>':'<span></span>';
  seite.insertAdjacentHTML('beforeend','<nav class="a-weiter" aria-label="Blättern">'+w(n.davor,'‹ Zurück','prev')+w(n.danach,'Weiter ›','next')+'</nav>'+fuss);springe();
}

// ---------- Drucken ----------
// Wie viele Seiten A4 es ungefähr werden: an der gedruckten Fassung gemessen (23.12.2026: 477 Seiten), je Kapitel auf etwa ein Siebtel genau.
const seiten=t=>t.textContent.replace(/\s+/g,' ').length*.000223+t.querySelectorAll('p,li,tr,h2,h3,h4').length*.0396+t.querySelectorAll('figure').length*.52+.6;
const rund=n=>n<10?Math.max(1,Math.round(n)):n<100?Math.round(n/5)*5:Math.round(n/10)*10;
async function druck(liste){
  const l=K.kapitel(liste);document.title='Handbuch · TBA Office';document.body.classList.add('a-druck');$('#aZurueck').textContent='‹ Inhalt';$('#aZurueck').href='./anleitung.html';
  seite.innerHTML='<section class="a-druckwahl"><h1>Handbuch drucken</h1><p>Welche Kapitel? Im Druckfenster lässt sich statt eines Druckers auch «Als PDF sichern» wählen.</p><fieldset><legend class="a-vh">Kapitel</legend>'+
    l.map(g=>'<label><input type="checkbox" checked value="'+g.key+'"><span>'+g.nr+' '+esc(g.titel)+' <em></em><small>'+g.eintraege.map(x=>esc(K.name(x))).join(' · ')+'</small></span></label>').join('')+'</fieldset><p><button type="button" class="a-knopf" id="aDrucken" disabled>Wird zusammengestellt …</button></p></section>'+
    '<section class="a-umschlag"><p class="kicker">TBA Office</p><h1>Das Handbuch.</h1><p class="lead">Alle Anleitungen des Office. Fassung vom '+heute()+'.</p><div id="aInhalt"></div></section><div id="aBuch"></div>';
  $('#aInhalt').innerHTML=l.map(g=>'<div data-kapitel="'+g.key+'"><h2>'+g.nr+' '+esc(g.titel)+'</h2><ul>'+g.eintraege.map(x=>'<li><a href="#'+x.id+'"><span class="a-nr">'+x.nr+'</span> '+esc(K.name(x))+'</a></li>').join('')+'</ul></div>').join('');
  const teile=await Promise.all(l.flatMap(g=>g.eintraege.map(async x=>{const {el}=await text(x,liste,x.id);el.querySelectorAll('.a-technik,.a-sprung,.a-menu').forEach(y=>y.remove());return {g,x,el}})));
  for(const {g,x,el} of teile){
    const t=document.createElement('article');t.className='a-teil';t.id=x.id;t.dataset.kapitel=g.key;
    const hero=el.querySelector('.a-hero');if(hero)hero.remove();
    t.innerHTML='<p class="kicker">Kapitel '+g.nr+' · '+esc(g.titel)+'</p><h1>'+x.nr+' '+esc(K.name(x))+'</h1><p class="lead">'+esc(x.kurz||'')+'</p>';t.append(...el.childNodes);t.querySelectorAll('details').forEach(d=>{d.open=true});$('#aBuch').append(t);
  }
  const umfang=new Map(l.map(g=>[g.key,[...document.querySelectorAll('.a-teil[data-kapitel="'+g.key+'"]')].reduce((n,t)=>n+seiten(t),0)]));
  const wahl=()=>{
    const an=new Set([...document.querySelectorAll('.a-druckwahl input:checked')].map(i=>i.value)),n=rund(1+[...an].reduce((x,k)=>x+umfang.get(k),0));
    document.querySelectorAll('[data-kapitel]').forEach(t=>{t.hidden=!an.has(t.dataset.kapitel)});$('#aDrucken').disabled=!an.size;$('#aDrucken').textContent=an.size?'Drucken oder als PDF sichern · etwa '+n+(n===1?' Seite':' Seiten'):'Bitte ein Kapitel wählen';
  };
  document.querySelectorAll('.a-druckwahl input').forEach(i=>{const n=rund(umfang.get(i.value));i.nextElementSibling.querySelector('em').textContent='etwa '+n+(n===1?' Seite':' Seiten');i.addEventListener('change',wahl)});wahl();$('#aDrucken').onclick=()=>window.print();
}
(async()=>{
  try{
    const liste=JSON.parse(await hole('anleitungen.json')).anleitungen||[];
    if(q.has('druck'))await druck(liste);else if(id&&K.nachbarn(liste,id))await lesen(liste);else inhalt(liste);
  }catch{seite.innerHTML='<p class="meta" style="padding:52px 0" role="alert">Das Handbuch lässt sich gerade nicht laden. Bitte die Seite neu laden.</p>'}
})();
})();
