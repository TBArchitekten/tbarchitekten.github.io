/* TBA Office · Notizbuch, «Lesen» (02.01.2027, Claude; Gari: «que sea como otras herramientas de lectura … subrayar y agregar comentarios»): die Liste der Texte
   und der Leser. Auswählen, markieren, kommentieren, Sofia fragen; am Rechner stehen die Kommentare am Rand, am Telefon unter dem Absatz. Gesichert wird sofort
   (notizbuch-speicher.js), gerechnet in notizbuch-kern.js. N kommt von notizbuch.js: {V, K, I, ich, namen, melde, geh, sofia, darfAendern, textDialog, lektuereDialog, uebersetze}. */
(()=>{
'use strict';
const K=window.TBA_NOTIZBUCH_KERN,{esc}=K,s=v=>v===undefined||v===null?'':String(v),el=h=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstElementChild};
const ART={original:'Originaltext',einfuehrung:'Einführung'},mehr=(n,eins,viele)=>n+' '+(n===1?eins:viele),grob=()=>matchMedia('(pointer:coarse)').matches;
// Eine Lektüre der KI handelt von jemandem; geschrieben hat sie die KI, und das steht dabei.
const wer=t=>[t.ki&&t.autor?'Über '+t.autor:t.autor,t.ki?'':t.jahr].map(s).filter(Boolean).join(', '),unter=(t,wunsch='')=>[wer(t),t.ki?'Lektüre der KI':ART[t.art],t.eigen?'nur für Sie':'',wunsch&&wunsch!==t.sprache?'auf '+K.imSatz(t.sprache):'',mehr(K.minuten(t.woerter),'Minute','Minuten').replace(' ','\u00a0')].filter(Boolean).join(' · ');
// Gewählt werden kann immer zwischen den dreien; was es noch nicht gibt, steht blasser da und lässt sich übersetzen.
const sprachwahl=(da,an,fehlt=[])=>'<div class="nb-sprachen" role="group" aria-label="Sprache der Texte">'+da.map(k=>'<button type="button" data-sprache="'+k+'" aria-pressed="'+(k===an)+'" lang="'+k+'"'+(fehlt.includes(k)?' class="fehlt" title="Noch nicht übersetzt"':'')+'>'+esc(K.sprachname(k))+'</button>').join('')+'</div>';
// Woran eine Lektüre oder eine Übersetzung scheitern kann
const PANNE={zu_wenig:'Dazu ließ sich zu wenig lesen: kaum eigene Texte oder Gespräche im Netz. Mit einem genaueren Wunsch geht es vielleicht, zum Beispiel mit dem Titel eines Buchs.',guthaben:'Das Guthaben der KI ist aufgebraucht.',ai_quota_exhausted:'Das Guthaben der KI ist aufgebraucht.',ai_not_configured:'Die KI ist im Office noch nicht eingerichtet.',text_too_long:'Für eine Übersetzung ist dieser Text zu lang; es gehen bis zu 12.000 Wörter.',zeit:'Das hat zu lange gedauert.',netz:'Keine Verbindung.'},panne=(k,sonst='Das hat nicht geklappt.')=>PANNE[k]||sonst;

// Ein kleines Menü an einem Knopf; tun(wahl, knopf, menü) === false lässt es offen.
function aufklappen(knopf,h,tun){document.querySelector('.nb-menue')?.remove();const m=el('<div class="nb-menue" role="menu">'+h+'</div>');knopf.setAttribute('aria-expanded','true');knopf.parentElement.append(m);const zu=()=>{m.remove();knopf.setAttribute('aria-expanded','false');removeEventListener('pointerdown',raus,true);removeEventListener('keydown',taste,true)},raus=e=>{if(!m.contains(e.target)&&!knopf.contains(e.target))zu()},taste=e=>{if(e.key==='Escape'){e.stopPropagation();zu();knopf.focus()}};addEventListener('pointerdown',raus,true);addEventListener('keydown',taste,true);m.onclick=e=>{const b=e.target.closest('[data-m]');if(b&&tun(b.dataset.m,b,m)!==false)zu()};return zu}

// ---------- Die Liste ----------
let filter='alle',suche='';
function zeile(N,roh){
  const t=N.V.kopf(roh),von=t.eigen||!t.created_by?'':t.created_by===N.ich?'Ihnen':s(N.namen.get(t.created_by)),zeigen=[...N.V.gezeigt.get(t.id)||[]].map(([p,n])=>[s(N.namen.get(p)),n]).filter(x=>x[0]);
  const st=N.V.stand.get(t.id)||{},m=N.V.vonText(t.id),offen=st.zuletzt_am&&!st.gelesen_am&&st.anteil>.01;
  const fuss=[offen?'<span class="nb-balken" aria-hidden="true"><i style="width:'+Math.round(st.anteil*100)+'%"></i></span>'+Math.round(st.anteil*100)+' % gelesen':st.gelesen_am?'Gelesen':'',m.length?mehr(m.length,'Markierung','Markierungen'):'',zeigen.length===1?esc(zeigen[0][0])+' zeigt '+mehr(zeigen[0][1],'Stelle','Stellen'):zeigen.length?esc(zeigen.slice(0,-1).map(x=>x[0]).join(', ')+' und '+zeigen.at(-1)[0])+' zeigen Stellen':''].filter(Boolean);
  return '<article class="nb-text"><a href="'+esc(N.adresse({text:t.id}))+'" data-text="'+t.id+'"><h3>'+esc(t.titel)+'</h3><p class="nb-wer">'+esc(unter(t,N.V.sprache))+'</p>'+(s(t.kurz)?'<p class="nb-kurz">'+esc(t.kurz)+'</p>':'')+(von?'<p class="nb-vor">'+(s(t.warum)?esc(von==='Ihnen'?'Sie schlagen vor':von+' schlägt vor')+': '+esc(t.warum):'Von '+esc(von)+' vorgeschlagen')+'</p>':'')+
    (fuss.length?'<p class="nb-fuss">'+fuss.join('<span aria-hidden="true"> · </span>')+'</p>':'')+'</a><button type="button" class="nb-zeichen" data-spaeter="'+t.id+'" aria-pressed="'+!!st.spaeter+'" aria-label="Für später: '+esc(t.titel)+'" title="Für später">'+N.I.spaeter+'</button></article>';
}
// Eine Lektüre, die noch geschrieben wird, oder eine, die nicht zustande kam
function werdend(N,t){
  const e=t.entsteht,laeuft=N.V.schreibtNoch(t);
  return '<article class="nb-text nb-wird"><div><h3>'+esc(e.thema||t.titel)+'</h3>'+(laeuft?'<p class="nb-wer" role="status"><span class="ns-punkte" aria-hidden="true"><i></i><i></i><i></i></span>'+(e.schritt==='schreibt'?'Die Lektüre wird geschrieben …':'Die KI sucht und liest die Quellen …')+'</p>'
    :'<p class="nb-wer">'+esc(e.warum||panne(e.fehler||'zeit'))+'</p><p class="nb-tun"><button type="button" class="btn" data-nochmal="'+t.id+'">Noch einmal</button><button type="button" class="btn-link" data-weg="'+t.id+'">Entfernen</button></p>')+'</div></article>';
}
function bibliothek(N,host){
  const entsteht=[...N.V.texte.values()].filter(t=>t.entsteht),alle=[...N.V.texte.values()].filter(t=>!t.entsteht),st=t=>N.V.stand.get(t.id)||{},FILTER={alle:['Alle',()=>true],spaeter:['Für später',t=>st(t).spaeter],gelesen:['Gelesen',t=>st(t).gelesen_am],eigen:['Nur für mich',t=>t.eigen]};
  const gibt=Object.entries(FILTER).filter(([k,[,f]])=>k==='alle'||alle.some(f));if(!gibt.some(([k])=>k===filter))filter='alle';
  const weiter=alle.filter(t=>st(t).zuletzt_am&&!st(t).gelesen_am&&st(t).anteil>.01).sort((a,b)=>s(st(b).zuletzt_am).localeCompare(s(st(a).zuletzt_am))).slice(0,2);
  const l=alle.filter(FILTER[filter][1]).filter(t=>!suche.trim()||K.findet([t,...(N.V.fassungen.get(t.id)?.values()||[])].map(x=>[x.titel,x.autor,x.jahr,x.kurz,x.warum].map(s).join(' ')).join(' '),suche));
  host.innerHTML='<div class="nb-werkzeug">'+(alle.length>7?'<input class="pb-input" type="search" data-suche placeholder="Titel, Autor, Thema" aria-label="Texte durchsuchen" value="'+esc(suche)+'">':'')+
      (gibt.length>1?'<div class="nb-chips" role="group" aria-label="Auswahl">'+gibt.map(([k,[n,f]])=>'<button type="button" data-filter="'+k+'" aria-pressed="'+(k===filter)+'">'+n+(k==='alle'?'':' · '+alle.filter(f).length)+'</button>').join('')+'</div>':'')+
      (alle.length?sprachwahl(Object.keys(K.SPRACHEN),N.V.sprache):'')+'<span class="nb-dazu"><button type="button" class="btn" data-lektuere>Neue Lektüre</button><button type="button" class="btn" data-neuer-text>'+N.I.plus+'Text hinzufügen</button></span></div>'+
    (entsteht.length?'<section aria-label="Entsteht gerade"><div class="nb-liste">'+entsteht.map(t=>werdend(N,t)).join('')+'</div></section>':'')+
    (weiter.length&&filter==='alle'&&!suche.trim()?'<section aria-label="Weiterlesen"><h2 class="nb-h2">Weiterlesen</h2><div class="nb-liste">'+weiter.map(t=>zeile(N,t)).join('')+'</div></section>':'')+
    '<section aria-label="Texte">'+(weiter.length&&filter==='alle'&&!suche.trim()?'<h2 class="nb-h2">Alle Texte</h2>':'')+'<div class="nb-liste">'+(l.map(t=>zeile(N,t)).join('')||'<p class="nb-leer">'+(alle.length?'Nichts gefunden.':'Noch kein Text. Fügen Sie einen hinzu, oder lassen Sie eine Lektüre schreiben.')+'</p>')+'</div></section>';
  host.onclick=e=>{
    const a=e.target.closest('[data-text]');if(a){if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();return N.geh({text:a.dataset.text})}
    const b=e.target.closest('button');if(!b)return;if(b.dataset.filter){filter=b.dataset.filter;bibliothek(N,host)}if('neuerText' in b.dataset)N.textDialog();if('lektuere' in b.dataset)N.lektuereDialog();if(b.dataset.nochmal)void N.lektuereNochmal(b.dataset.nochmal);if(b.dataset.weg)void N.V.textWeg(b.dataset.weg).then(()=>bibliothek(N,host),()=>N.melde('Das ging nicht. Bitte noch einmal.'));if(b.dataset.sprache){N.V.setzeSprache(b.dataset.sprache);bibliothek(N,host)}
    if(b.dataset.spaeter){const an=!st({id:b.dataset.spaeter}).spaeter;N.V.merkeStand(b.dataset.spaeter,{spaeter:an});b.setAttribute('aria-pressed',an);if(filter==='spaeter')bibliothek(N,host)}
  };
  host.oninput=e=>{if(!e.target.matches('[data-suche]'))return;suche=e.target.value;const c=e.target.selectionStart;bibliothek(N,host);const q=host.querySelector('[data-suche]');q?.focus();q?.setSelectionRange(c,c)};
}

// ---------- Der Leser ----------
const GROESSEN=[15,16,17,18,19.5,21,23,26],SCHRIFT='tba-notizbuch-schrift',ANTIQUA='tba-notizbuch-antiqua',antiqua=()=>{try{return localStorage.getItem(ANTIQUA)==='1'}catch{return false}},liesGroesse=()=>{try{const n=+localStorage.getItem(SCHRIFT);return n>=0&&n<GROESSEN.length&&localStorage.getItem(SCHRIFT)!==null?n:3}catch{return 3}};
async function leser(N,host,id,{marke='',absatz=null,sprache=''}={}){
  const {V,I}=N;let tot=false,d=null,wahl=null,griff=null,zieht=false,karte=null,uhr=0,standUhr=0,zuletzt=-1,fremdeZeigen=true;
  host.innerHTML='<p class="meta nb-laedt">Der Text wird geholt …</p>';
  try{d=await V.inhalt(id,sprache||s(marke&&V.marken.get(marke)?.sprache)||undefined)}catch(e){console.warn('Text',e);if(!tot)host.innerHTML='<div class="pb-banner warn">Der Text ist gerade nicht erreichbar. <button type="button" class="btn-link" data-nochmal>Noch einmal</button></div>';host.onclick=x=>{if(x.target.closest('[data-nochmal]'))N.geh({text:id,ersetzen:true})};return {schliesse(){tot=true}}}
  if(tot)return {schliesse(){}};
  if(!d||d.entsteht){host.innerHTML='<div class="pb-banner info">'+(d?'Diese Lektüre ist noch nicht fertig. Sie steht in der Liste, sobald sie da ist.':'Diesen Text gibt es nicht mehr, oder er gehört jemand anderem.')+' <button type="button" class="btn-link" data-zurueck>Zur Liste</button></div>';host.onclick=x=>{if(x.target.closest('[data-zurueck]'))N.geh({ansicht:'lesen'})};return {schliesse(){}}}
  V.offenerText=id;const bl=d.bloecke,st=()=>V.stand.get(id)||{},name=p=>s(N.namen.get(p))||'Jemand';
  const H={h2:'h2',h3:'h3',p:'p',zitat:'blockquote',punkt:'p'},da=V.sprachenVon({...d,sprache:d.original}),sprachen=[...new Set([...Object.keys(K.SPRACHEN),...da])],f=V.fassungen.get(id)?.get(d.sprache),erneuern=d.veraltet&&(N.darfAendern(d)||f?.created_by===N.ich);
  host.innerHTML='<div class="nb-oben"><button type="button" class="nb-zurueck" data-zurueck>‹ Lesen</button><span><button type="button" class="nb-zeichen" data-aa aria-expanded="false" aria-label="Schrift" title="Schrift">Aa</button>'+
      '<button type="button" class="nb-zeichen" data-spaeter aria-pressed="'+!!st().spaeter+'" aria-label="Für später" title="Für später">'+I.spaeter+'</button>'+(N.darfAendern(d)?'<button type="button" class="nb-zeichen" data-mehr aria-expanded="false" aria-label="Mehr" title="Mehr">'+I.punkte+'</button>':'')+'</span></div>'+
    '<article class="nb-seite"><header class="nb-titel"><h1>'+esc(d.titel)+'</h1><p class="nb-wer">'+esc(unter(d))+'</p>'+(s(d.warum)?'<p class="nb-warum">'+esc(d.warum)+(d.created_by&&N.namen.get(d.created_by)?' <span>'+esc(name(d.created_by))+'</span>':'')+'</p>':'')+'<div class="nb-stellen">'+sprachwahl(sprachen,d.sprache,sprachen.filter(k=>!da.includes(k)))+'<button type="button" class="btn" data-kurz>Zusammenfassen</button></div>'+
      (d.uebersetzt&&(!d.ki||d.veraltet)?'<p class="nb-hinweis">Von der KI übersetzt'+(d.veraltet?', nach einem älteren Stand des Textes':'')+'. '+(erneuern?'<button type="button" class="btn-link" data-uebersetze="'+d.sprache+'">Neu übersetzen</button> · ':'')+'<button type="button" class="btn-link" data-sprache="'+d.original+'">Zum Original</button></p>':'')+'<p class="nb-hinweis" data-angebot role="status" hidden></p>'+'<p class="nb-weiter" data-weiter hidden></p></header>'+
      '<div class="nb-inhalt" data-inhalt lang="'+esc(d.sprache)+'">'+bl.map(b=>b.art==='trenner'?'<div class="nb-absatz" data-nr="'+b.nr+'"><hr></div>':'<div class="nb-absatz" data-nr="'+b.nr+'"><'+H[b.art]+' data-a="'+b.nr+'"'+(b.marke?' class="nb-punkt" data-marke="'+esc(b.marke)+'"':'')+'></'+H[b.art]+'><div class="nb-rand" hidden></div></div>').join('')+'</div>'+
      '<footer class="nb-ende"><button type="button" class="btn" data-gelesen aria-pressed="'+!!st().gelesen_am+'"></button>'+(d.ki?'<p class="meta">Diese Lektüre hat die KI des Office geschrieben, nach den Quellen am Ende. Auch sie kann sich irren: Im Zweifel gilt, was dort steht.</p>':'')+(s(d.quelle)||d.quelle_url?'<p class="meta">Quelle: '+esc(d.quelle)+(d.quelle_url?(s(d.quelle)?' · ':'')+'<a href="'+esc(d.quelle_url)+'" target="_blank" rel="noopener noreferrer">'+esc(hostName(d.quelle_url))+'</a>':'')+'</p>':'')+'</footer></article>';
  const q=x=>host.querySelector(x),inhalt=q('[data-inhalt]'),absaetze=[...inhalt.children];
  const leiste=el('<div class="nb-wahl" role="toolbar" aria-label="Ausgewählte Stelle" hidden><button type="button" data-tu="marke">Markieren</button><button type="button" data-tu="kommentar">Kommentieren</button><button type="button" data-tu="sofia">Sofia fragen</button></div>');document.body.append(leiste);

  // ---------- Markierungen zeichnen ----------
  const sitzt=new Map(),sonstwo=new Map(); // id → Stellen, wie sie jetzt im Text liegen; aus einer anderen Sprache nur der Absatz, denn dort stehen andere Worte
  const sprich=m=>s(m.sprache)||d.original,gezeigte=()=>fremdeZeigen?[...V.andere.values()].filter(m=>m.text_id===id):[];
  function verankere(){
    sitzt.clear();sonstwo.clear();for(const m of [...V.vonText(id),...[...V.andere.values()].filter(x=>x.text_id===id)]){
      if(sprich(m)===d.sprache){const l=K.verankert(m,bl);if(l)sitzt.set(m.id,l);continue}
      const l=d.gleichviel?[...new Set(m.stellen.map(x=>x.a))].filter(a=>bl[a]&&bl[a].art!=='trenner'):[];if(l.length)sonstwo.set(m.id,l);
    }
  }
  const inAnderer=()=>[...V.vonText(id),...gezeigte()].filter(m=>sonstwo.has(m.id)).map(m=>({id:m.id,absaetze:sonstwo.get(m.id),mit:!!s(m.kommentar).trim(),eigen:m.person===N.ich,gewaehlt:karte?.id===m.id,m}));
  const eigen=()=>V.vonText(id).filter(m=>sitzt.has(m.id)).map(m=>({...m,stellen:sitzt.get(m.id)})),fremd=()=>gezeigte().filter(m=>sitzt.has(m.id)).map(m=>({...m,stellen:sitzt.get(m.id)}));
  const gezeichnet=new Map();
  function zeichne(){
    verankere();const l=[...eigen().map(m=>({id:m.id,stellen:m.stellen,mit:!!s(m.kommentar).trim(),gewaehlt:karte?.id===m.id,m})),...fremd().map(m=>({id:m.id,stellen:m.stellen,mit:!!s(m.kommentar).trim(),eigen:false,gewaehlt:karte?.id===m.id,m}))],je=new Map(),strich=new Map(),lege=(k,a,x)=>{if(!k.has(a))k.set(a,[]);k.get(a).push(x)},sonst=inAnderer();
    for(const x of l)for(const a of new Set(x.stellen.map(y=>y.a)))lege(je,a,x);for(const x of sonst)for(const a of x.absaetze)lege(strich,a,x);
    // Ein Kommentar steht beim Absatz, in dem seine Stelle aufhört.
    const rand=new Map();for(const x of l)if(x.mit)lege(rand,x.stellen.at(-1).a,x);for(const x of sonst)if(x.mit)lege(rand,x.absaetze.at(-1),{...x,stellen:[{b:Infinity}]});
    for(const b of bl){
      if(b.art==='trenner')continue;const h=K.html(b,je.get(b.nr)||[]),r=(rand.get(b.nr)||[]).sort((x,y)=>x.stellen.at(-1).b-y.stellen.at(-1).b).map(x=>'<button type="button" class="nb-notiz'+(x.eigen===false?' andere':'')+(x.gewaehlt?' gewaehlt':'')+'" data-karte="'+x.id+'">'+(x.eigen===false?'<small>'+esc(name(x.m.person))+'</small>':x.m.geteilt?'<small>Im Büro gezeigt</small>':'')+esc(s(x.m.kommentar).trim())+'</button>').join(''),da=strich.get(b.nr)||[],q=da.length?'<button type="button" class="nb-strich'+(da.some(x=>x.eigen)?'':' andere')+(da.some(x=>x.gewaehlt)?' gewaehlt':'')+'" data-marken="'+da.map(x=>x.id).join(' ')+'" aria-label="'+esc('Auf '+K.imSatz(sprich(da[0].m))+' markiert')+'"></button>':'',neu=h+'\u0000'+r+'\u0000'+q;
      if(gezeichnet.get(b.nr)===neu)continue;gezeichnet.set(b.nr,neu);const e=absaetze[b.nr],n=e.querySelector('.nb-rand');e.firstElementChild.innerHTML=h;n.innerHTML=r;n.hidden=!r;e.querySelector('.nb-strich')?.remove();if(q)e.insertAdjacentHTML('beforeend',q);
    }
    ordneRand();
  }
  // Am Rand steht jeder Kommentar auf der Höhe seiner Stelle; stehen zwei zu dicht, rückt der untere nach.
  const zeichen=id=>[...inhalt.querySelectorAll('mark,.nb-strich')].filter(x=>s(x.dataset.marken).split(' ').includes(id));
  function ordneRand(){
    const l=[...inhalt.querySelectorAll('.nb-notiz')];if(!l.length)return;if(getComputedStyle(l[0]).position!=='absolute'){for(const n of l)n.style.top='';return}
    let bis=-1e9;for(const [n,oben,y,h] of l.map(n=>{const a=n.closest('.nb-absatz').getBoundingClientRect().top,m=zeichen(n.dataset.karte).find(x=>n.closest('.nb-absatz').contains(x));return [n,a,m?m.getClientRects()[0].top:a,n.offsetHeight]}).sort((p,q)=>p[2]-q[2])){const z=Math.max(y,bis+10);n.style.top=Math.round(z-oben)+'px';bis=z+h}
  }

  // ---------- Auswählen ----------
  function ausgewaehlt(){
    const w=getSelection();if(!w||!w.rangeCount||w.isCollapsed)return null;const r=w.getRangeAt(0);if(!r.intersectsNode(inhalt))return null;const l=[];
    for(const p of inhalt.querySelectorAll('[data-a]')){
      if(!r.intersectsNode(p))continue;const t=document.createRange();t.selectNodeContents(p);if(p.contains(r.startContainer))t.setStart(r.startContainer,r.startOffset);if(p.contains(r.endContainer))t.setEnd(r.endContainer,r.endOffset);if(t.collapsed)continue;
      const vor=document.createRange();vor.selectNodeContents(p);vor.setEnd(t.startContainer,t.startOffset);const v=vor.toString().length,n=t.toString().length;if(n)l.push({a:+p.dataset.a,v,b:v+n});
    }
    const z=K.zurecht(l,bl);return z.length?{stellen:z,r:r.getBoundingClientRect()}:null;
  }
  function zeigeLeiste(){
    if(tot||griff)return;const w=zieht?null:ausgewaehlt();if(!w){if(!leiste.hidden&&!zieht){leiste.hidden=true;wahl=null}return}
    wahl=w.stellen;leiste.hidden=false;if(grob()||innerWidth<700){leiste.style.cssText='';return}
    const b=leiste.offsetWidth,h=leiste.offsetHeight,oben=w.r.top-h-10;leiste.style.left=Math.max(10,Math.min(innerWidth-b-10,w.r.left+w.r.width/2-b/2))+'px';leiste.style.top=Math.max(64,Math.min(innerHeight-h-10,oben<64?w.r.bottom+10:oben))+'px';
  }
  const ausDerRuhe=()=>{clearTimeout(uhr);uhr=setTimeout(zeigeLeiste,grob()?180:30)},runter=e=>{if(!leiste.contains(e.target)&&e.pointerType!=='touch'){zieht=true;leiste.hidden=true}},hoch=()=>{zieht=false;ausDerRuhe()};
  const weg=()=>{getSelection()?.removeAllRanges();leiste.hidden=true;wahl=null};
  function markiere(stellen){
    const v=K.verschmelze(stellen,eigen()),alt=v.id?V.marken.get(v.id):null,z={id:v.id||V.neueId(),text_id:id,sprache:d.sprache===d.original?null:d.sprache,stellen:v.stellen,zitat:K.zitat(v.stellen,bl).slice(0,20000),kommentar:v.kommentar,geteilt:v.geteilt,created_at:alt?.created_at};
    for(const x of v.weg)V.markeWeg(x);V.marke(z);zeichne();return z.id;
  }
  /* Der Knopf darf die Auswahl nicht nehmen, bevor er weiß, was ausgewählt war: Ein Telefon hebt sie beim Antippen auf, manches schickt danach auch keinen Klick.
     Deshalb gilt, was beim Aufsetzen des Fingers ausgewählt war, und bleibt der Klick aus, zählt das Loslassen. */
  const tuEs=(t,l)=>{clearTimeout(griff?.uhr);griff=null;if(!t||!l){ausDerRuhe();return}weg();if(t==='sofia')return N.sofia.frage({stellen:l,zitat:K.zitat(l,bl)});const m=markiere(l);if(t==='kommentar')oeffneKarte(m,{schreiben:true})},knopf=e=>e.target.closest('[data-tu]')?.dataset.tu;
  leiste.addEventListener('pointerdown',e=>{e.preventDefault();clearTimeout(griff?.uhr);griff={t:knopf(e),l:wahl||ausgewaehlt()?.stellen,uhr:setTimeout(()=>{griff=null;ausDerRuhe()},1500)}});
  leiste.addEventListener('pointerup',e=>{if(!griff||e.pointerType!=='touch')return;const {t,l,uhr}=griff;clearTimeout(uhr);griff.uhr=setTimeout(()=>tuEs(t,l),350)});
  leiste.addEventListener('click',e=>tuEs(knopf(e),griff?.l||wahl||ausgewaehlt()?.stellen));

  // ---------- Die Karte zu einer Markierung ----------
  function schliesseKarte(){if(!karte)return;const k=karte;karte=null;clearTimeout(k.uhr);k.sichere?.();k.el.remove();zeichne()}
  function oeffneKarte(mid,{schreiben=false}={}){
    if(karte?.id===mid)return;schliesseKarte();const m=V.marken.get(mid)||V.andere.get(mid);if(!m)return;const mein=m.person===N.ich;
    const e=el('<div class="nb-karte" role="dialog" aria-label="Markierung"><div class="nb-karte-kopf"><strong>'+(mein?'Kommentar':esc(name(m.person)))+'</strong><button type="button" class="nb-zeichen" data-zu aria-label="Schließen">'+I.zu+'</button></div>'+
      (sonstwo.has(mid)?'<blockquote class="nb-zitat" lang="'+esc(sprich(m))+'"><small>Auf '+esc(K.imSatz(sprich(m)))+' markiert</small>'+esc(m.zitat.length>420?m.zitat.slice(0,410)+' …':m.zitat)+'</blockquote>':'')+(mein?'<textarea rows="2" maxlength="12000" placeholder="Was fällt Ihnen dazu ein?" aria-label="Kommentar"></textarea>':'<p>'+esc(s(m.kommentar).trim()||'Hat diese Stelle markiert.')+'</p>')+
      '<div class="nb-karte-tun"><button type="button" data-k="sofia">Sofia fragen</button>'+(mein&&!d.eigen?'<button type="button" data-k="teilen" aria-pressed="'+!!m.geteilt+'"></button>':'')+(mein?'<button type="button" data-k="weg">Entfernen</button>':'')+'</div></div>');
    const t=e.querySelector('textarea'),teilen=e.querySelector('[data-k="teilen"]'),wort=()=>{if(teilen)teilen.textContent=V.marken.get(mid)?.geteilt?'Im Büro gezeigt':'Im Büro zeigen'};wort();
    const sichere=()=>{const j=V.marken.get(mid);if(t&&j&&t.value.trim()!==s(j.kommentar).trim())V.marke({...j,kommentar:t.value.trim()})},hoehe=()=>{if(t){t.style.height='auto';t.style.height=Math.min(260,t.scrollHeight+2)+'px'}};
    karte={id:mid,el:e,uhr:0,sichere,text:t};if(t){t.value=s(m.kommentar);t.oninput=()=>{hoehe();clearTimeout(karte?.uhr);if(karte)karte.uhr=setTimeout(()=>{sichere();zeichne()},900)};t.onkeydown=x=>{if(x.key==='Enter'&&(x.metaKey||x.ctrlKey)){x.preventDefault();schliesseKarte()}}}
    zeichne();const stelle=zeichen(mid).at(-1),ort=stelle?.closest('.nb-absatz');
    if(grob()||innerWidth<700||!ort){e.classList.add('unten');document.body.append(e);hoehe()}
    // Am Rechner neben der Stelle, und ganz zu sehen: über dem Rand des Fensters und über Sofias Knopf
    else{const a=ort.getBoundingClientRect().top,k=[...stelle.getClientRects()];ort.append(e);e.style.top=Math.round(getComputedStyle(e).left!=='0px'?k[0].top-a-12:k.at(-1).bottom-a+8)+'px';hoehe();const hier=e.getBoundingClientRect(),so=N.sofia?.offen?null:document.getElementById('nbSofia')?.getBoundingClientRect(),u=hier.bottom-(so&&so.width&&so.left<hier.right&&so.right>hier.left?so.top-10:innerHeight-14);if(u>0)scrollBy({top:u,behavior:'instant'})}
    if(schreiben||mein&&!s(m.kommentar).trim()&&!grob())t?.focus({preventScroll:true});
    e.onclick=async x=>{
      const k=x.target.closest('[data-zu]')?'zu':x.target.closest('[data-k]')?.dataset.k;if(!k)return;if(k==='zu')return schliesseKarte();const j=V.marken.get(mid)||V.andere.get(mid);if(!j)return schliesseKarte();
      if(k==='sofia'){schliesseKarte();return N.sofia.frage({stellen:sitzt.get(mid)||j.stellen,zitat:j.zitat})}
      if(k==='teilen'){sichere();const jetzt=V.marke({...V.marken.get(mid),geteilt:!j.geteilt}).geteilt;teilen.setAttribute('aria-pressed',jetzt);wort();N.melde(jetzt?'Das Büro sieht diese Stelle jetzt, mit Ihrem Namen.':'Nur noch für Sie.')}
      if(k==='weg'){const alt=V.markeWeg(mid);karte=null;e.remove();zeichne();N.melde('Markierung entfernt.',()=>{V.marke(alt);zeichne()})}
    };
  }
  const draussen=e=>{if(karte&&!karte.el.contains(e.target)&&!e.target.closest?.('mark,.nb-strich,[data-karte],.nb-wahl'))schliesseKarte()};

  // ---------- Wo man ist ----------
  function oberster(){let a=0,b=absaetze.length-1;while(a<b){const m=(a+b)>>1;if(absaetze[m].getBoundingClientRect().bottom>96)b=m;else a=m+1}return a}
  function merkeStelle(sofort=false){
    if(tot)return;const n=oberster();if(n===zuletzt)return;const am=document.documentElement,ganz=innerHeight+scrollY>=am.scrollHeight-120;zuletzt=n;const x=()=>V.merkeStand(id,{absatz:n,anteil:ganz?1:Math.round(K.anteil(bl,n)*1000)/1000,zuletzt_am:new Date().toISOString()});
    clearTimeout(standUhr);if(sofort)x();else standUhr=setTimeout(x,2500);
  }
  // Am Telefon gehört der Bildschirm beim Weiterlesen dem Text: Leiste und Sofia kommen wieder, sobald man zurückblättert.
  let roll=0,y0=scrollY;const still=document.documentElement.classList,gerollt=()=>{const y=scrollY;if(Math.abs(y-y0)>8){still.toggle('nb-still',y>y0&&y>160&&innerHeight+y<document.documentElement.scrollHeight-160);y0=y}if(!leiste.hidden&&!grob())zeigeLeiste();if(roll)return;roll=setTimeout(()=>{roll=0;merkeStelle()},400)},geht=()=>{if(document.visibilityState==='hidden'){karte?.sichere?.();zuletzt=-1;merkeStelle(true)}};
  function springe(nr,{blitz=true,sanft=false}={}){const e=absaetze[Math.max(0,Math.min(absaetze.length-1,nr))];if(!e)return;const y=e.getBoundingClientRect().top+scrollY-Math.min(140,innerHeight*.22);scrollTo({top:Math.max(0,y),behavior:sanft&&!matchMedia('(prefers-reduced-motion:reduce)').matches?'smooth':'instant'});if(blitz){e.classList.remove('blitz');void e.offsetWidth;e.classList.add('blitz')}}

  // ---------- In eine andere Sprache ----------
  const angebot=q('[data-angebot]');
  function biete(k){angebot.hidden=!k;if(k)angebot.innerHTML='Auf '+esc(K.imSatz(k))+' gibt es diesen Text noch nicht. <button type="button" class="btn-link" data-uebersetze="'+k+'">Übersetzen lassen</button>'+(d.eigen?'':' <span>Alle im Büro können die Übersetzung lesen.</span>')}
  async function uebersetze(k){
    const sag=(a=0,b=0)=>{if(!tot){angebot.hidden=false;angebot.innerHTML='<span class="ns-punkte" aria-hidden="true"><i></i><i></i><i></i></span>Wird ins '+({de:'Deutsche',es:'Spanische',en:'Englische'})[k]+' übersetzt'+(b>1?', '+a+' von '+b+' Teilen':'')+' …'}};sag();
    try{await V.uebersetze(id,k,sag);V.setzeSprache(k);if(!tot)N.geh({text:id,sprache:k,absatz:oberster()||null,ersetzen:true});else N.melde('«'+d.titel+'» gibt es jetzt auch auf '+K.imSatz(k)+'.')}
    catch(e){console.warn('Übersetzen',e?.grund||e?.message);if(!tot){angebot.hidden=false;angebot.innerHTML=esc(panne(e?.grund))+(e?.grund==='text_too_long'?'':' <button type="button" class="btn-link" data-uebersetze="'+k+'">Noch einmal</button>')}}
  }
  // Wer sonst Spanisch liest, erfährt hier, dass es diesen Text noch nicht auf Spanisch gibt.
  if(!sprache&&!marke&&V.sprache!==d.sprache&&!da.includes(V.sprache))biete(V.sprache);

  // ---------- Schrift, mehr ----------
  function schrift(n){host.style.setProperty('--nb-schrift',GROESSEN[n]+'px');host.classList.toggle('antiqua',antiqua())}schrift(liesGroesse());
  const gelesen=()=>{const b=q('[data-gelesen]'),an=!!st().gelesen_am;b.setAttribute('aria-pressed',an);b.innerHTML=an?N.I.haken+'Gelesen':'Als gelesen ablegen'};gelesen();
  host.onclick=e=>{
    const k=e.target.closest('[data-karte]');if(k)return oeffneKarte(k.dataset.karte);const m=e.target.closest('mark,.nb-strich');if(m&&!e.target.closest('a')&&getSelection()?.isCollapsed!==false){const l=m.dataset.marken.split(' ');return oeffneKarte(l.find(x=>x!==karte?.id)||l[0])}
    const b=e.target.closest('button');if(!b)return;const x=b.dataset;if('zurueck' in x)return N.geh({ansicht:'lesen'});
    // In der anderen Sprache geht es beim selben Absatz weiter.
    if(x.sprache){if(x.sprache===d.sprache)return biete('');if(!da.includes(x.sprache))return biete(x.sprache);V.setzeSprache(x.sprache);return N.geh({text:id,sprache:x.sprache,absatz:oberster()||null,ersetzen:true})}if(x.uebersetze)return void uebersetze(x.uebersetze);if('kurz' in x)return N.sofia.zusammenfassen();
    if('spaeter' in x){const an=!st().spaeter;V.merkeStand(id,{spaeter:an});b.setAttribute('aria-pressed',an);N.melde(an?'Liegt unter «Für später».':'Nicht mehr unter «Für später».')}
    if('gelesen' in x){const an=!st().gelesen_am;V.merkeStand(id,{gelesen_am:an?new Date().toISOString():null,...(an?{spaeter:false}:{})});gelesen();q('[data-spaeter]').setAttribute('aria-pressed',!!st().spaeter)}
    if('vonVorn' in x){scrollTo({top:0});q('[data-weiter]').hidden=true}
    if('aa' in x){if(b.getAttribute('aria-expanded')==='true')return;const da=[...V.andere.values()].some(y=>y.text_id===id);aufklappen(b,'<div class="nb-groessen"><button type="button" data-m="-" aria-label="Kleiner">A</button><button type="button" data-m="+" aria-label="Größer">A</button></div><div class="nb-groessen art"><button type="button" data-m="grotesk" aria-pressed="'+!antiqua()+'">Grotesk</button><button type="button" class="antiqua" data-m="antiqua" aria-pressed="'+antiqua()+'">Antiqua</button></div>'+(da?'<button type="button" role="menuitemcheckbox" data-m="fremd" aria-checked="'+fremdeZeigen+'">Was andere zeigen</button>':''),(t,k)=>{if(t==='fremd'){fremdeZeigen=!fremdeZeigen;zeichne();return}const hier=oberster();if(t==='grotesk'||t==='antiqua'){try{localStorage.setItem(ANTIQUA,t==='antiqua'?'1':'0')}catch{}for(const x of k.parentElement.children)x.setAttribute('aria-pressed',x===k);schrift(liesGroesse());if(hier)springe(hier,{blitz:false});ordneRand();return false}const n=Math.max(0,Math.min(GROESSEN.length-1,liesGroesse()+(t==='+'?1:-1)));try{localStorage.setItem(SCHRIFT,n)}catch{}schrift(n);if(hier)springe(hier,{blitz:false});ordneRand();return false})}
    if('mehr' in x){if(b.getAttribute('aria-expanded')==='true')return;aufklappen(b,'<button type="button" role="menuitem" data-m="aendern">Text bearbeiten</button>'+(d.eigen?'<button type="button" role="menuitem" data-m="geben">Dem Büro geben</button><button type="button" role="menuitem" class="rot" data-m="loeschen">Löschen</button>':'<button type="button" role="menuitem" data-m="archiv">Ins Archiv</button>'),t=>{void N.textTun(t,d)})}
  };
  async function andere(){if(d.eigen)return;try{await V.geteilte(id);if(!tot)zeichne()}catch(e){console.warn('Gezeigte Stellen',e?.message)}}

  document.addEventListener('selectionchange',ausDerRuhe);document.addEventListener('pointerdown',runter,true);document.addEventListener('pointerup',hoch,true);document.addEventListener('pointercancel',hoch,true);document.addEventListener('pointerdown',draussen);
  document.addEventListener('visibilitychange',geht);addEventListener('pagehide',geht);addEventListener('scroll',gerollt,{passive:true});const breit=()=>{ordneRand();if(!leiste.hidden)zeigeLeiste()};addEventListener('resize',breit);
  zeichne();void andere();
  const ziel=marke&&(sitzt.get(marke)?.[0].a??sonstwo.get(marke)?.[0]);
  if(ziel!==undefined&&ziel!==false&&ziel!==''&&marke&&(sitzt.has(marke)||sonstwo.has(marke)))springe(ziel);else if(Number.isInteger(absatz)&&absatz>=0)springe(absatz);
  else{const z=st();if(z.absatz>2&&!z.gelesen_am&&z.absatz<bl.length){springe(z.absatz,{blitz:false});const w=q('[data-weiter]');w.hidden=false;w.innerHTML='Weiter, wo Sie aufgehört haben. <button type="button" class="btn-link" data-von-vorn>Von vorn</button>'}else scrollTo({top:0})}
  // Wer einen Text öffnet und gleich wieder geht, hat ihn noch nicht angefangen.
  setTimeout(()=>{if(!tot&&!zieht)zuletzt=oberster()},700);document.fonts?.ready.then(()=>{if(!tot)ordneRand()});
  return {id,text:d,anzahl:bl.length,springe:n=>springe(n,{sanft:true}),absatz:oberster,zeichne:()=>{if(!tot&&!zieht&&leiste.hidden&&!(karte?.text&&document.activeElement===karte.text))zeichne()},
    schliesse(){if(tot)return;still.remove('nb-still');schliesseKarte();clearTimeout(standUhr);if(zuletzt>=0){const n=oberster();if(n!==zuletzt||st().zuletzt_am&&n){zuletzt=-1;merkeStelle(true)}}tot=true;V.offenerText=null;clearTimeout(uhr);clearTimeout(roll);leiste.remove();document.querySelector('.nb-menue')?.remove();host.onclick=null;
      document.removeEventListener('selectionchange',ausDerRuhe);document.removeEventListener('pointerdown',runter,true);document.removeEventListener('pointerup',hoch,true);document.removeEventListener('pointercancel',hoch,true);document.removeEventListener('pointerdown',draussen);document.removeEventListener('visibilitychange',geht);removeEventListener('pagehide',geht);removeEventListener('scroll',gerollt);removeEventListener('resize',breit)}};
}
const hostName=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch{return u}};
window.TBA_NOTIZBUCH_LESEN=Object.freeze({bibliothek,leser,el,mehr,panne,aufklappen});
})();
