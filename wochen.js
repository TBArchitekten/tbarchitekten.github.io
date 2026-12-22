/* TBA Office · Das Büro nach Wochen (22.12.2026, Claude; Edgar Martínez): alle aktiven Projekte über die Wochen, aus ihren
   Terminplänen gezählt. Oben die Tafel, darunter die gewählte Woche, was als Nächstes kommt und welche Entscheidungen welcher
   Auftraggeber zuerst treffen muss. Zählt Vorgänge, nie Stunden oder Personen, und warnt nicht, wenn zwei Projekte zugleich
   laufen. Rechnen: wochen-kern.js, Tafel: wochen-bild.js. Liest nur. */
(()=>{
'use strict';
const W=window.TBA_WOCHEN,B=window.TBA_WOCHEN_BILD,C=window.TBA_PROJEKT_CHECK,sb=window.MINDS_SUPABASE,root=document.getElementById('wo'),inApp=!!window.WINDOW_NATIVE?.available;
const regel={check:C,planung:window.TBATerminplanPlanning};
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),$=q=>root.querySelector(q);
const heute=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const MERK='tba-office-wochen-v1';let projekte=[],plaene=[],meine=new Set(),sicht={n:26,nur:'alle'},gewaehlt=0,liste=[],zeilen=[],frei=[];
try{const m=JSON.parse(localStorage.getItem(MERK)||'{}');if([13,26,52].includes(m.n))sicht.n=m.n;if(m.nur==='meine')sicht.nur='meine'}catch{}
const TAG=['So','Mo','Di','Mi','Do','Fr','Sa'],mitTag=i=>TAG[new Date(i+'T12:00:00Z').getUTCDay()]+' '+W.tag(i);
function fehler(t){root.innerHTML='<div class="pb-wrap"><a class="pb-back" href="./app/#section=tools">‹ Werkzeuge</a><div class="pb-banner warn">'+esc(t)+'</div></div>'}

async function start(){
  if(!sb)return fehler('Office-Verbindung nicht verfügbar.');
  const {data,error}=await sb.auth.getSession(),session=data?.session;
  if(error||!session){if(inApp){void window.WINDOW_NATIVE.call('session.signIn');return fehler('Bitte in der App anmelden.')}location.href='./';return}
  try{
    const ich=session.user.id,[mi,pr,tm,pl]=await Promise.all([
      sb.from('office_members').select('user_id,is_active').eq('user_id',ich).maybeSingle(),
      sb.from('office_projects').select('id,number,name,status,projektleiter_id').eq('status','aktiv').order('number').limit(200),
      sb.from('office_project_members').select('project_id').eq('user_id',ich).limit(500),
      sb.from('office_terminplan_instances').select('id,project_id,phase,state,updated_at').eq('is_archived',false).limit(400)
    ]);
    if(!mi.data?.is_active)return fehler('Kein Zugriff auf TBA Office.');
    if(pr.error||pl.error)throw pr.error||pl.error;
    projekte=pr.data||[];plaene=pl.data||[];meine=new Set([...(tm.data||[]).map(x=>x.project_id),...projekte.filter(p=>p.projektleiter_id===ich).map(p=>p.id)]);
    if(sicht.nur==='meine'&&!projekte.some(p=>meine.has(p.id)))sicht.nur='alle';
    rechne();zeige();
  }catch(e){console.error('Wochen',e);fehler(e?.message||'Die Terminpläne sind nicht erreichbar.')}
}
function rechne(){
  liste=W.wochen(heute(),sicht.n);gewaehlt=Math.min(gewaehlt,liste.length-1);
  const p=projekte.filter(x=>sicht.nur==='alle'||meine.has(x.id)),mit=plaene.filter(x=>p.some(y=>y.id===x.project_id));
  zeilen=p.map(x=>W.zeile(x,plaene.filter(y=>y.project_id===x.id),liste,regel));frei=W.freieWochen(mit,liste);
}
const link=e=>'./terminplan.html?id='+encodeURIComponent(e.plan);
function zeige(){
  const bald=W.summe(zeilen,liste).slice(0,4),n=k=>bald.reduce((a,x)=>a+x[k],0),chip=(an,attr,text)=>'<button type="button" class="wo-chip" aria-pressed="'+an+'" '+attr+'>'+text+'</button>';
  root.innerHTML='<div class="pb-wrap wo"><a class="pb-back" href="./app/#section=tools">‹ Werkzeuge</a>'+
    '<div class="pb-head"><div class="pb-head-text"><p class="kicker">Werkzeuge · Projekte</p><h1>Das Büro nach Wochen</h1><p class="pb-intro">In den nächsten vier Wochen: '+esc([B.zahl(n('abgaben'),'Abgabe','Abgaben'),B.zahl(n('entscheidungen'),'Entscheidung der Auftraggeber','Entscheidungen der Auftraggeber')].join(' und '))+'. Gezählt aus den Terminplänen: Vorgänge, keine Stunden.</p></div>'+
    '<div class="wo-wahl"><span role="group" aria-label="Zeitraum">'+[[13,'Quartal'],[26,'Halbjahr'],[52,'Jahr']].map(([k,t])=>chip(sicht.n===k,'data-n="'+k+'"',t)).join('')+'</span>'+(meine.size&&meine.size<projekte.length?'<span role="group" aria-label="Projekte">'+chip(sicht.nur==='alle','data-nur="alle"','Alle Projekte')+chip(sicht.nur==='meine','data-nur="meine"','Meine')+'</span>':'')+'</div></div>'+
    (zeilen.length?'<div class="card wo-karte"><div class="wo-rahmen" tabindex="0" role="region" aria-label="Projekte nach Wochen">'+B.tabelle({zeilen,liste,frei,gewaehlt})+'</div>'+B.legende()+'</div>'+
      '<div class="wo-unten"><section class="card wo-block" data-woche-detail aria-live="polite"></section><div class="wo-seite"><section class="card wo-block" data-naechstes></section><section class="card wo-block" data-entscheidungen></section></div></div>'
      :'<div class="pb-banner info">Noch kein aktives Projekt.</div>')+'</div>';
  if(!zeilen.length)return;woche();naechstes();entscheiden();
}
// Die gewählte Woche: je Projekt, was fällig ist, was das Büro tut und worauf es wartet.
function woche(){
  const w=liste[gewaehlt],e=$('[data-woche-detail]');
  root.querySelectorAll('.gewaehlt').forEach(x=>x.classList.remove('gewaehlt'));root.querySelectorAll('.wo-tafel tr').forEach(r=>{if(!r.classList.contains('monate'))r.children[r.classList.contains('kw')?gewaehlt:gewaehlt+1]?.classList.add('gewaehlt')});
  const da=zeilen.map(z=>[z,z.wochen[gewaehlt]]).filter(([,x])=>x.laufend.length||x.ereignisse.length);
  const reihe=(titel,l)=>{const a=l.slice(0,6);return l.length?'<div class="wo-gruppe"><h4>'+titel+'</h4><ul>'+a.map(x=>'<li><b>'+esc(x.name)+'</b><span>'+(x.buero?'':esc(x.wer)+' · ')+'bis '+W.kurzTag(x.bis)+'</span></li>').join('')+(l.length>6?'<li class="meta">und '+(l.length-6)+' weitere</li>':'')+'</ul></div>':''};
  e.innerHTML='<div class="wo-kopf"><h2>KW '+w.kw+' <span>'+W.kurzTag(w.von)+' bis '+W.tag(w.freitag)+'</span></h2><span><button type="button" class="wo-pfeil" data-schritt="-1" aria-label="Vorige Woche"'+(gewaehlt?'':' disabled')+'>‹</button><button type="button" class="wo-pfeil" data-schritt="1" aria-label="Nächste Woche"'+(gewaehlt<liste.length-1?'':' disabled')+'>›</button></span></div>'+
    (frei[gewaehlt]?'<p class="meta">In dieser Woche hat das Büro geschlossen.</p>':'')+
    (da.length?da.map(([z,x])=>'<div class="wo-projekt"><h3>'+esc(z.name)+' <span>'+esc(z.nummer)+'</span><span class="wo-plaene">'+z.phasen.filter(p=>p.von<=w.bis&&p.bis>=w.von).map(p=>'<a href="'+link(p)+'">Terminplan '+esc(p.name)+'</a>').join('')+'</span></h3>'+(x.ereignisse.length?'<ul class="wo-ereignisse">'+x.ereignisse.map(y=>'<li>'+B.raute(y.art)+'<span><a href="'+link(y)+'">'+esc(y.name)+'</a><small>'+esc([mitTag(y.am),y.art==='abgabe'?'Abgabe':y.art==='entscheidung'?'Entscheidung des Auftraggebers':'Meilenstein',y.entwurf?'Entwurf':'',y.art==='entscheidung'?W.wartet(y):''].filter(Boolean).join(' · '))+'</small></span></li>').join('')+'</ul>':'')+
      '<div class="wo-zwei">'+reihe('Im Büro',x.laufend.filter(y=>y.buero&&!y.entwurf))+reihe('Bei anderen',x.laufend.filter(y=>!y.buero&&!y.entwurf))+'</div>'+(x.laufend.some(y=>y.entwurf)?'<p class="meta">Dazu '+B.zahl(x.laufend.filter(y=>y.entwurf).length,'Vorgang','Vorgänge')+' aus dem Entwurf des Bauzeitenplans.</p>':'')+'</div>').join(''):'<p class="meta">In dieser Woche steht in keinem Terminplan etwas.</p>');
}
function naechstes(){
  const l=W.alle(zeilen).filter(e=>e.art!=='stand'&&e.am>=heute()).slice(0,8);
  $('[data-naechstes]').innerHTML='<h2>Als Nächstes</h2>'+(l.length?'<ul class="wo-ereignisse">'+l.map(e=>'<li>'+B.raute(e.art)+'<span><a href="'+link(e)+'">'+esc(e.name)+'</a><small>'+esc(mitTag(e.am)+' · '+e.projektName+(e.entwurf?' · Entwurf':''))+'</small></span></li>').join('')+'</ul>':'<p class="meta">In diesem Zeitraum steht nichts an.</p>');
}
function entscheiden(){
  const l=W.entscheidungen(zeilen,Math.min(26,liste.length));
  $('[data-entscheidungen]').innerHTML='<h2>Entscheidungen der Auftraggeber</h2><p class="meta">Zuerst, was nicht warten kann, ohne das Ende zu verschieben.</p>'+(l.length?l.map(p=>'<div class="wo-projekt" data-ag="'+esc(p.id)+'"><h3>'+esc(p.name)+'</h3><ul class="wo-liste">'+p.liste.slice(0,5).map(e=>'<li><a href="'+link(e)+'">'+esc(e.name)+'</a><span>bis '+W.tag(e.am)+(W.wartet(e)?' · '+W.wartet(e):'')+'</span></li>').join('')+(p.liste.length>5?'<li class="meta">und '+(p.liste.length-5)+' weitere</li>':'')+'</ul><button type="button" class="wo-text" data-kopieren>Als Text kopieren</button></div>').join(''):'<p class="meta">Keine in diesem Zeitraum.</p>');
}
root.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.woche!==undefined){gewaehlt=Number(d.woche);woche();if(innerWidth<900)$('[data-woche-detail]').scrollIntoView({block:'nearest',behavior:'smooth'});return}
  if(d.schritt){gewaehlt=Math.max(0,Math.min(liste.length-1,gewaehlt+Number(d.schritt)));woche();$('[data-schritt="'+d.schritt+'"]')?.focus();return}
  if(d.n||d.nur){if(d.n)sicht.n=Number(d.n);if(d.nur)sicht.nur=d.nur;try{localStorage.setItem(MERK,JSON.stringify(sicht))}catch{}rechne();zeige();return}
  if(d.kopieren!==undefined){const p=W.entscheidungen(zeilen,Math.min(26,liste.length)).find(x=>x.id===b.closest('[data-ag]').dataset.ag);if(!p)return;try{await navigator.clipboard.writeText(W.alsText(p));b.textContent='Kopiert'}catch{b.textContent='Kopieren ging nicht'}setTimeout(()=>{if(b.isConnected)b.textContent='Als Text kopieren'},2200)}
});
void start();
})();
