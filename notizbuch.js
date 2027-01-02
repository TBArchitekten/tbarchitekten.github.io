/* TBA Office · Notizbuch, die Seite (02.01.2027, Claude, auf Wunsch von Gari): «Lesen» mit den Texten des Büros und den eigenen, «Buch» mit allem, was die Person
   festgehalten hat, nach Tagen, «Themen», wie es zusammengehört, und «Gespräche» mit Sofia. Der Leser ist notizbuch-lesen.js, das Buch notizbuch-buch.js mit seinen
   Dingen in notizbuch-dinge.js, Sofia notizbuch-sofia.js, gesichert wird in notizbuch-speicher.js.
   Aufruf: notizbuch.html[?ansicht=buch|themen|gespraeche], ?ansicht=buch&ding=…, ?ansicht=themen&thema=…, ?text=…[&marke=…|&absatz=…|&gespraech=…][&sprache=es]. */
(()=>{
'use strict';
const K=window.TBA_NOTIZBUCH_KERN,L=window.TBA_NOTIZBUCH_LESEN,{el,mehr}=L,{esc}=K,sb=window.MINDS_SUPABASE,F=window.TBA_FENSTER,s=v=>v===undefined||v===null?'':String(v);
const root=document.getElementById('nb'),UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,inApp=!!window.WINDOW_NATIVE?.available,IM_REITER=window.self!==window.top&&window.name!=='tba-werkzeug';
const svg=p=>'<svg class="nb-i" viewBox="0 0 24 24" aria-hidden="true">'+p+'</svg>';
const I={spaeter:svg('<path d="M7 4h10v16l-5-4-5 4z"/>'),plus:svg('<path d="M12 5v14M5 12h14"/>'),zu:svg('<path d="M6 6l12 12M18 6L6 18"/>'),haken:svg('<path d="M5 12.500l4.500 4.500L19 7"/>'),punkte:svg('<circle cx="5" cy="12" r="1.500" class="voll"/><circle cx="12" cy="12" r="1.500" class="voll"/><circle cx="19" cy="12" r="1.500" class="voll"/>'),
  mikro:svg('<rect x="9" y="3.500" width="6" height="10.500" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v2.500"/>'),halt:svg('<rect x="7" y="7" width="10" height="10" rx="2" class="voll"/>'),pfeil:svg('<path d="M12 19V5.500M6 11.500l6-6 6 6"/>'),weg:svg('<path d="M4 6.500h16M9.500 6V4h5v2M6.500 6.500l1 14h9l1-14"/>'),
  bild:svg('<rect x="3.500" y="5" width="17" height="14" rx="2.500"/><circle cx="9" cy="10" r="1.600"/><path d="M4 17l5-4.500 3.500 3 3.500-3.500 4.500 4"/>'),stift:svg('<path d="M4.500 19.500l1-4.200L16.200 4.600a1.700 1.700 0 0 1 2.400 0l.8.8a1.700 1.700 0 0 1 0 2.400L8.700 18.500zM14 6.800l3.200 3.200"/>'),link:svg('<path d="M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1"/>')};
let V=null,D=null,B=null,ich='',name='',admin=false,namen=new Map(),leser=null,sofia=null,lage={ansicht:'lesen'},oeffnet=0;const rollen={};
const $=q=>root.querySelector(q);

// ---------- Hinweise ----------
let meldeUhr=0;
function melde(t,rueck=null,wort='Rückgängig'){
  clearTimeout(meldeUhr);document.querySelector('.nb-melde')?.remove();if(!t)return;const e=el('<div class="nb-melde" role="status"><span>'+esc(t)+'</span>'+(rueck?'<button type="button">'+wort+'</button>':'')+'</div>');
  e.querySelector('button')?.addEventListener('click',()=>{e.remove();rueck()});document.body.append(e);meldeUhr=setTimeout(()=>e.remove(),rueck?8000:4200);
}
const fehler=t=>{root.innerHTML='<div class="pb-wrap">'+(IM_REITER?'':'<a class="pb-back" href="./app/#section=tools">‹ Werkzeuge</a>')+'<div class="pb-banner warn">'+esc(t)+'</div></div>'};
const uhr=t=>new Date(t).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Berlin'});

// ---------- Wohin ----------
function adresse(z={}){const p=new URLSearchParams();if(z.ansicht&&z.ansicht!=='lesen')p.set('ansicht',z.ansicht);for(const k of ['ding','thema','text','marke','absatz','gespraech','sprache'])if(z[k]!==undefined&&z[k]!==null&&z[k]!=='')p.set(k,z[k]);const q=p.toString();return location.pathname+(q?'?'+q:'')}
// Ohne Wunsch in der Adresse geht das Notizbuch bei dem Reiter auf, den man auf diesem Gerät zuletzt hatte.
const REITER='tba-notizbuch-reiter',zuletzt=()=>{try{const k=localStorage.getItem(REITER);return ['buch','themen'].includes(k)?k:'lesen'}catch{return 'lesen'}};
function ausAdresse(){
  const p=new URLSearchParams(location.search),id=x=>UUID.test(x||'')?x:null,n=parseInt(p.get('absatz'),10);
  return {ansicht:['buch','themen','gespraeche'].includes(p.get('ansicht'))?p.get('ansicht'):'lesen',ding:id(p.get('ding')),thema:id(p.get('thema')),text:id(p.get('text')),marke:id(p.get('marke')),absatz:n>=0?n:null,gespraech:id(p.get('gespraech')),sprache:/^[a-z]{2}$/.test(p.get('sprache')||'')?p.get('sprache'):''};
}
// Wo man auf jeder Seite war: Wer aus einem Ding oder Text zurückkommt, steht wieder dort.
const ort=z=>z.text?'text':z.ding?'ding:'+z.ding:z.thema?'thema:'+z.thema:z.ansicht,seite=z=>!!(z.text||z.ding||z.thema);
function geh({ersetzen=false,...z}){rollen[ort(lage)]=scrollY;const ziel={ansicht:'lesen',...z},nr=history.state?.nb||0;history[ersetzen?'replaceState':'pushState']({nb:ersetzen?nr:nr+1},'',adresse(ziel));void zeige(ziel)}
// Ein Schritt zurück, wenn es hier einen gab; sonst dorthin, wo die Seite hingehört. dann: was dort gesagt wird.
let danach=null;function zurueck(sonst,dann=null){danach=dann;if(history.state?.nb)history.back();else geh({...sonst,ersetzen:true})}
async function zeige(z,wieder=false){
  const nr=++oeffnet,zurueck=wieder||seite(lage)&&!seite(z);leser?.schliesse();leser=null;B.verlasse();lage=z;document.documentElement.classList.toggle('nb-liest',seite(z));document.documentElement.classList.remove('nb-still');document.querySelector('.nb-melde')?.remove();document.title='TBA Office · Notizbuch';
  if(z.text){
    root.innerHTML='<div class="pb-wrap nb-wrap" data-leser></div>';const l=await L.leser(N,$('[data-leser]'),z.text,{marke:z.marke,absatz:z.absatz,sprache:z.sprache});
    if(nr!==oeffnet)return l.schliesse();leser=l;if(l.text)document.title=l.text.titel+' · Notizbuch';sofia?.gewechselt();if(z.gespraech)void sofia?.oeffne(z.gespraech);return;
  }
  if(seite(z)){root.innerHTML='<div class="pb-wrap nb-wrap" data-inhalt></div>';if(z.ding)B.ding($('[data-inhalt]'),z.ding);else B.eines($('[data-inhalt]'),z.thema);const t=B.jetzt?.titel;if(t)document.title=t+' · Notizbuch'}
  else{rahmen();male();if(z.ansicht==='themen')D.gleichOrdnen()}
  sofia?.gewechselt();if(z.gespraech)void sofia?.oeffne(z.gespraech);scrollTo(0,zurueck?rollen[ort(z)]||0:0);const f=danach;danach=null;f?.();
}
function rahmen(){
  const reiter=[['lesen','Lesen'],['buch','Buch'],['themen','Themen'],['gespraeche','Gespräche']];
  root.innerHTML='<div class="pb-wrap nb-wrap">'+(IM_REITER?'':'<a class="pb-back" href="./app/#section=tools">‹ Werkzeuge</a>')+
    '<header class="nb-kopf'+(V.eintraege.size+V.marken.size>2?' kennt':'')+'"><div><h1>Mein Notizbuch</h1><p class="pb-intro">Was Sie markieren, sammeln und mit Sofia besprechen, sehen nur Sie.</p></div>'+
    '<nav class="nb-reiter" role="tablist" aria-label="Notizbuch">'+reiter.map(([k,n])=>'<button type="button" role="tab" data-ansicht="'+k+'" aria-selected="'+(k===lage.ansicht)+'">'+n+'</button>').join('')+'</nav></header><div data-inhalt></div></div>';
  $('.nb-reiter').onclick=e=>{const k=e.target.closest('[data-ansicht]')?.dataset.ansicht;if(k&&k!==lage.ansicht){try{localStorage.setItem(REITER,k)}catch{}geh({ansicht:k})}};
}
function male(){const h=$('[data-inhalt]');if(!h||lage.text)return;if(seite(lage))B.frisch();else if(lage.ansicht==='buch')B.buch(h);else if(lage.ansicht==='themen')B.themen(h);else if(lage.ansicht==='gespraeche')void gespraeche(h);else L.bibliothek(N,h)}
// Was neu ins Buch kommt, soll man auch sehen: Aus «Themen» geht es dafür ins Buch; auf der Seite eines Themas steht es gleich dort.
const insBuch=()=>{if(!lage.text&&!lage.thema&&lage.ansicht!=='buch'||lage.ding)geh({ansicht:'buch'});else if(!lage.thema)scrollTo({top:0})};

// ---------- Gespräche ----------
async function gespraeche(host){
  if(!host.firstChild)host.innerHTML='<p class="meta">Die Gespräche werden geholt …</p>';let l;try{l=await V.gespraeche()}catch(e){console.warn('Gespräche',e?.message);host.innerHTML='<div class="pb-banner warn">Die Gespräche sind gerade nicht erreichbar.</div>';return}
  if(lage.text||lage.ansicht!=='gespraeche'||$('[data-inhalt]')!==host)return;const zu=g=>{const d=g.ding&&D.ding(g.ding),th=g.thema_id&&D.themen.get(g.thema_id);return V.kopf(V.texte.get(g.text_id))?.titel||(g.text_id?'Ein Text aus dem Archiv':g.ding?d?D.titel(d):'Nicht mehr im Buch':th?'Thema «'+th.name+'»':'Ihr Notizbuch')},ziel=g=>({...(g.text_id&&V.texte.has(g.text_id)?{text:g.text_id}:g.ding&&D.ding(g.ding)?{ansicht:'buch',ding:g.ding}:g.thema_id&&D.themen.has(g.thema_id)?{ansicht:'themen',thema:g.thema_id}:{ansicht:'gespraeche'}),gespraech:g.id});
  host.innerHTML='<div class="nb-werkzeug"><button type="button" class="btn nb-dazu" data-sofia>'+I.plus+'Mit Sofia sprechen</button></div>'+(l.length?K.nachTagen(l.map(g=>({am:g.updated_at,g}))).map(({tag,dinge})=>'<section class="nb-tag"><h2>'+esc(K.tagName(tag))+'</h2><div class="nb-liste">'+dinge.map(({g})=>'<article class="nb-text"><a href="'+esc(adresse(ziel(g)))+'" data-g="'+g.id+'"><h3>'+esc(g.titel||'Gespräch')+'</h3><p class="nb-wer">'+esc(zu(g)+' · '+uhr(g.updated_at))+'</p></a><button type="button" class="nb-zeichen" data-g-weg="'+g.id+'" aria-label="Gespräch löschen: '+esc(g.titel)+'" title="Löschen">'+I.weg+'</button></article>').join('')+'</div></section>').join('')
    :'<p class="nb-leer">Noch kein Gespräch. Tippen Sie beim Lesen oder bei einem Bild auf «Sofia fragen», oder beginnen Sie hier.</p>');
  host.onclick=async e=>{
    if(e.target.closest('[data-sofia]')){sofia.zeige(true);return sofia.neues()}
    const a=e.target.closest('[data-g]');if(a){if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();const g=l.find(x=>x.id===a.dataset.g),z=ziel(g);if(seite(z))return geh(z);return void sofia.oeffne(g.id)}
    const w=e.target.closest('[data-g-weg]')?.dataset.gWeg;if(w&&await F.ja('Dieses Gespräch löschen?',{text:'Es lässt sich nicht zurückholen. Markierungen und Kommentare bleiben.',knopf:'Löschen',gefahr:true})){try{await V.gespraechWeg(w);sofia.weg(w);male()}catch{melde('Das ging nicht. Bitte noch einmal.')}}
  };
}

// ---------- Ein Text kommt dazu oder ändert sich ----------
function dialog(innen){const q=el('<dialog class="pb-dialog nb-dialog"><form method="dialog" novalidate>'+innen+'</form></dialog>');document.body.append(q);q.addEventListener('close',()=>setTimeout(()=>q.remove(),0));q.addEventListener('click',e=>{if(e.target.closest('[data-nein]'))q.close()});q.addEventListener('keydown',e=>e.stopPropagation());q.showModal();return q}
const PDFJS_ORDNER='https://cdn.jsdelivr.net/npm/pdfjs-dist@6.2.108/',BAU=PDFJS_ORDNER+'legacy/build/',PDF_DAZU={wasmUrl:PDFJS_ORDNER+'wasm/',cMapUrl:PDFJS_ORDNER+'cmaps/',cMapPacked:true,standardFontDataUrl:PDFJS_ORDNER+'standard_fonts/',iccUrl:PDFJS_ORDNER+'iccs/'};let pdf=null;
const pdfLib=()=>{if(!pdf){pdf=import(BAU+'pdf.min.mjs').then(m=>{m.GlobalWorkerOptions.workerSrc=BAU+'pdf.worker.min.mjs';return m});pdf.catch(()=>{pdf=null})}return pdf};
async function ausDatei(f){
  const n=f.name.toLowerCase(),b=new Uint8Array(await f.arrayBuffer());if(b.length>60*1048576)throw Error('Die Datei ist größer als 60 MB.');
  if(b[0]===0x25&&b[1]===0x50){
    const d=await (await pdfLib()).getDocument({data:b,...PDF_DAZU}).promise,seiten=[];
    for(let i=1;i<=Math.min(d.numPages,900);i++){
      const s1=await d.getPage(i),v=s1.getViewport({scale:1}),{items}=await s1.getTextContent(),zeilen=[];
      for(const t of items){if(!t.str)continue;const [x,y]=v.convertToViewportPoint(t.transform[4],t.transform[5]),h=Math.hypot(t.transform[2],t.transform[3])||t.height||10,a=zeilen.at(-1);if(a&&Math.abs(a.y-y)<h*.45&&x>=a.x-2){a.t+=(x-(a.x+a.b)>h*.18&&!/\s$/.test(a.t)&&!/^\s/.test(t.str)?' ':'')+t.str;a.b=Math.max(a.b,x+t.width-a.x);a.h=Math.max(a.h,h)}else if(t.str.trim())zeilen.push({t:t.str,x,y,b:t.width,h})}
      seiten.push({breite:v.width,hoehe:v.height,zeilen});s1.cleanup();
    }
    const t=K.ausPdf(seiten);if(t.replace(/\s/g,'').length<40)throw Error('In diesem PDF steht kein Text, nur Bilder. Eine PDF mit Texterkennung geht, oder der Text selbst.');return t;
  }
  if(b[0]===0x50&&b[1]===0x4b){const x=(await window.TBA_POST.zip(b)).find(z=>z.name==='word/document.xml');if(!x)throw Error('Diese Datei lässt sich nicht lesen. PDF, Word und reiner Text gehen.');return K.ausWord(new TextDecoder().decode(x.bytes))}
  if(/\.(txt|md|text)$/.test(n)||/^text\//.test(f.type)){try{return new TextDecoder('utf-8',{fatal:true}).decode(b)}catch{return new TextDecoder('windows-1252').decode(b)}}
  throw Error('Diese Datei lässt sich nicht lesen. PDF, Word und reiner Text gehen.');
}
/* Bearbeitet wird, was man gerade liest: der Text selbst oder seine Fassung in einer anderen Sprache. Autor, Jahr und Herkunft gehören dem Text. */
async function textDialog(alt=null){
  let inhalt='';const fassung=!!alt&&alt.sprache!==alt.original;if(alt){inhalt=(await V.inhalt(alt.id,alt.sprache))?.inhalt||''}
  const feld=(k,n,dazu='')=>'<label class="nb-feld"><span>'+n+'</span><input class="pb-input" name="'+k+'" value="'+esc(alt?.[k]||'')+'" autocomplete="off" '+dazu+'></label>',art=alt?.art||'original';
  const warum='<div data-warum'+(alt&&!alt.eigen?'':' hidden')+'>'+feld('warum','Warum lesen? Ein Satz genügt','maxlength="1000"')+'</div>',sprachen=[...Object.keys(K.SPRACHEN),'it','fr','pt'],sprache=alt?.original||'';
  const q=dialog('<h2>'+(fassung?'Text bearbeiten · '+esc(K.sprachname(alt.sprache)):alt?'Text bearbeiten':'Text hinzufügen')+'</h2>'+(alt?'':'<div class="nb-datei" data-ablage><button type="button" class="btn" data-datei>Datei wählen</button><span>PDF, Word oder Text. Oder unten einfügen.</span><input type="file" hidden accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"></div>')+
    '<label class="nb-feld"><span>Text</span><textarea class="pb-input nb-lang" name="inhalt" rows="7" spellcheck="false"></textarea><small data-zahl></small></label>'+feld('titel','Titel','maxlength="300"')+(fassung?warum:'<div class="nb-paar">'+feld('autor','Autorin, Autor','maxlength="200"')+feld('jahr','Jahr','maxlength="40"')+'</div>'+
    '<details class="nb-dazu-mehr"'+(alt&&(alt.quelle||alt.quelle_url)?' open':'')+'><summary>Sprache und Herkunft</summary><div><div class="nb-paar"><label class="nb-feld"><span>Was es ist</span><select class="pb-input" name="art">'+[['original','Originaltext'],['einfuehrung','Einführung'],['eigen','Eigener Text']].map(([k,n])=>'<option value="'+k+'"'+(k===art?' selected':'')+'>'+n+'</option>').join('')+'</select></label>'+
      '<label class="nb-feld"><span>Sprache</span><select class="pb-input" name="sprache">'+(alt?'':'<option value="">Erkennen</option>')+[...new Set([...sprachen,sprache])].filter(Boolean).map(k=>'<option value="'+k+'"'+(k===sprache?' selected':'')+'>'+esc(K.sprachname(k))+'</option>').join('')+'</select></label></div><div class="nb-paar">'+feld('quelle','Quelle','maxlength="1000"')+feld('quelle_url','Link','type="url" maxlength="2000"')+'</div></div></details>'+(alt?warum:''))+
    (alt?'':'<fieldset class="nb-wem"><legend>Für wen</legend><label><input type="radio" name="wem" value="ich" checked> <span>Nur für mich</span></label><label><input type="radio" name="wem" value="buero"> <span>Für das Büro</span></label><small>Geschützte Texte ohne Erlaubnis gehören zu «Nur für mich».</small></fieldset>'+warum)+
    '<p class="nb-fehler" role="alert" data-fehler hidden></p><div class="nb-knoepfe"><button type="button" class="btn" data-nein>Abbrechen</button><button type="submit" class="btn btn-primary">'+(alt?'Speichern':'Hinzufügen')+'</button></div>');
  const f=q.querySelector('form'),t=f.elements.inhalt,sag=m=>{const e=q.querySelector('[data-fehler]');e.textContent=m||'';e.hidden=!m},zahl=()=>{const n=K.woerter(t.value);q.querySelector('[data-zahl]').textContent=n?n.toLocaleString('de-DE')+' Wörter, etwa '+mehr(K.minuten(n),'Minute','Minuten'):''};
  t.value=inhalt;zahl();t.oninput=()=>{zahl();sag('')};const vorher=K.absaetze(inhalt).length;
  // Wer einen Text vorschlägt, sagt am besten, warum.
  if(!alt)f.addEventListener('change',e=>{if(e.target.name==='wem')q.querySelector('[data-warum]').hidden=f.elements.wem.value!=='buero'});
  async function nimm(d){
    if(!d)return;sag('');const w=q.querySelector('[data-ablage] span');w.textContent='«'+d.name+'» wird gelesen …';
    try{t.value=await ausDatei(d);if(!q.open)return;const kopf=K.absaetze(t.value)[0],h=kopf?.art==='h2'&&kopf.text.length<160;
      // Die erste Überschrift ist der Titel; im Text stünde sie ein zweites Mal.
      if(!f.elements.titel.value){f.elements.titel.value=(h?kopf.text:d.name.replace(/\.[a-z]+$/i,'').replace(/[_-]+/g,' ')).slice(0,300);if(h)t.value=t.value.replace(/^\s*#{1,6} [^\n]*\n*/,'')}w.textContent='«'+d.name+'» ist da. Bitte kurz durchsehen.';zahl()}catch(e){console.warn('Datei',e?.message);w.textContent='PDF, Word oder Text. Oder unten einfügen.';sag(/[.]$/.test(e?.message||'')&&e.message.length<160?e.message:'Diese Datei lässt sich nicht lesen.')}
  }
  const ab=q.querySelector('[data-ablage]');if(ab){const i=ab.querySelector('input');ab.querySelector('[data-datei]').onclick=()=>i.click();i.onchange=()=>void nimm(i.files[0]);q.addEventListener('dragover',e=>e.preventDefault());q.addEventListener('drop',e=>{e.preventDefault();void nimm(e.dataTransfer?.files?.[0])})}
  f.onsubmit=async e=>{
    e.preventDefault();const z=Object.fromEntries(['titel','autor','jahr','art','warum','quelle'].filter(k=>f.elements[k]).map(k=>[k,f.elements[k].value.trim()])),link=f.elements.quelle_url?.value.trim()||'',text=t.value.replace(/\r\n?/g,'\n').trim();
    if(!text)return sag('Hier fehlt noch der Text.');if(!z.titel)return sag('Bitte einen Titel angeben.');if(link&&!/^https?:\/\/\S+$/.test(link)){f.querySelector('details').open=true;return sag('Der Link beginnt mit https://.')}if(text.length>3e6)return sag('Der Text ist zu lang. Bitte in Teilen hinzufügen.');
    // Absatz 14 ist in jeder Sprache derselbe: Sonst säßen Markierungen aus den anderen daneben.
    const jetzt=K.absaetze(text).length;if(fassung&&jetzt!==vorher)return sag('Bitte die Absätze so lassen: Es sind jetzt '+jetzt+', in den anderen Sprachen '+vorher+'.');
    const ok=f.querySelector('[type=submit]');ok.disabled=true;
    try{if(fassung){await V.fassungAendern(alt.id,alt.sprache,{titel:z.titel,warum:z.warum,inhalt:text});q.close();return geh({text:alt.id,sprache:alt.sprache,ersetzen:true})}
      const d={...z,sprache:f.elements.sprache.value||K.spracheVon(text),inhalt:text,quelle_url:link||null};if(alt){await V.textAendern(alt.id,d);q.close();geh({text:alt.id,ersetzen:true})}else{const neu=await V.textAnlegen({...d,eigen:f.elements.wem.value==='ich'?ich:null});q.close();geh({text:neu.id})}}
    catch(x){console.warn('Text',x?.message);ok.disabled=false;sag('Das ließ sich nicht speichern. Bitte noch einmal.')}
  };
  if(!alt)setTimeout(()=>q.querySelector('[data-datei]').focus(),0);
}
// Ein Vorschlag an das Büro: mit dem Satz, warum
function geben(d){
  const q=dialog('<h2>Dem Büro geben</h2><p class="meta">Alle im Büro können «'+esc(d.titel)+'» dann lesen. Zurücknehmen lässt sich das nicht; Ihre Markierungen und Kommentare bleiben bei Ihnen.</p><label class="nb-feld"><span>Warum lesen? Ein Satz genügt</span><input class="pb-input" name="warum" maxlength="1000" autocomplete="off" value="'+esc(d.warum)+'"></label><div class="nb-knoepfe"><button type="button" class="btn" data-nein>Abbrechen</button><button type="submit" class="btn btn-primary">Dem Büro geben</button></div>'),f=q.querySelector('form');
  f.onsubmit=async e=>{e.preventDefault();f.querySelector('[type=submit]').disabled=true;try{await V.textAendern(d.id,{eigen:null,warum:f.elements.warum.value.trim()});q.close();geh({text:d.id,ersetzen:true});melde('Der Text steht jetzt für das Büro in «Lesen».')}catch(x){console.warn('Text',x?.message);q.close();melde('Das ging nicht. Bitte noch einmal.')}};
}
async function textTun(t,d){
  if(t==='aendern')return textDialog(d);
  try{
    if(t==='geben')return geben(d);
    if(t==='loeschen'&&await F.ja('«'+d.titel+'» löschen?',{text:'Ihre Markierungen und Kommentare darin gehen mit.',knopf:'Löschen',gefahr:true})){await V.textWeg(d.id);geh({ansicht:'lesen',ersetzen:true});melde('Gelöscht.')}
    if(t==='archiv'&&await F.ja('«'+d.titel+'» ins Archiv legen?',{text:'Der Text steht dann nicht mehr in «Lesen». Was jemand darin markiert hat, bleibt in seinem Buch.',knopf:'Ins Archiv'})){await V.textAendern(d.id,{archiviert:true});geh({ansicht:'lesen',ersetzen:true});melde('Liegt im Archiv.',async()=>{try{await V.textAendern(d.id,{archiviert:false});male()}catch{melde('Das ging nicht. Bitte noch einmal.')}})}
  }catch(e){console.warn('Text',e?.message);melde('Das ging nicht. Bitte noch einmal.')}
}

// ---------- Eine Lektüre schreiben lassen ----------
function lektuereDialog(){
  const q=dialog('<h2>Neue Lektüre</h2><p class="meta">Die KI liest, was jemand selbst geschrieben und gesagt hat, und schreibt daraus eine Lektüre von etwa fünf Minuten, mit ihren Quellen.</p>'+
    '<label class="nb-feld"><span>Worüber</span><input class="pb-input" name="thema" maxlength="300" autocomplete="off" placeholder="Eine Person, ein Text, ein Bau, ein Gedanke"></label><p class="nb-hinweis" data-schon hidden></p>'+
    '<label class="nb-feld"><span>Was interessiert Sie daran? Nur, wenn Sie wollen</span><textarea class="pb-input nb-lang" name="interesse" rows="2" maxlength="1000"></textarea></label>'+
    '<label class="nb-feld"><span>Sprache</span><select class="pb-input" name="sprache">'+Object.entries(K.SPRACHEN).map(([k,n])=>'<option value="'+k+'"'+(k===V.sprache?' selected':'')+'>'+n+'</option>').join('')+'</select></label>'+
    '<p class="meta">Das dauert ungefähr vier Minuten, und Sie können so lange etwas anderes tun. Die Lektüre sehen zuerst nur Sie; danach können Sie sie dem Büro geben.</p>'+
    '<p class="nb-fehler" role="alert" data-fehler hidden></p><div class="nb-knoepfe"><button type="button" class="btn" data-nein>Abbrechen</button><button type="submit" class="btn btn-primary">Schreiben lassen</button></div>'),f=q.querySelector('form'),sag=m=>{const e=q.querySelector('[data-fehler]');e.textContent=m;e.hidden=!m};
  // Gibt es dazu schon etwas, steht es da, bevor jemand eine zweite schreiben lässt.
  f.elements.thema.oninput=e=>{sag('');const w=(e.target.value.match(/[\p{L}]{4,}/gu)||[]).map(x=>x.toLocaleLowerCase('de')),da=w.length?[...V.texte.values()].filter(t=>!t.entsteht&&w.some(x=>(s(t.autor)+' '+t.titel).toLocaleLowerCase('de').split(/[^\p{L}]+/u).includes(x))).slice(0,2):[],h=q.querySelector('[data-schon]');h.hidden=!da.length;h.innerHTML=da.length?'Schon da: '+da.map(t=>'<a href="'+esc(adresse({text:t.id}))+'" data-da="'+t.id+'">'+esc(V.kopf(t).titel)+'</a>').join(', '):''};
  q.addEventListener('click',e=>{const a=e.target.closest('[data-da]');if(a&&!e.metaKey&&!e.ctrlKey){e.preventDefault();q.close();geh({text:a.dataset.da})}});
  f.onsubmit=async e=>{e.preventDefault();const thema=f.elements.thema.value.trim();if(thema.length<3)return sag('Worüber soll sie gehen?');const ok=f.querySelector('[type=submit]');ok.disabled=true;
    try{await V.lektuere({thema,interesse:f.elements.interesse.value.trim(),sprache:f.elements.sprache.value});q.close();if(lage.text||lage.ansicht!=='lesen')geh({ansicht:'lesen'});else male();scrollTo({top:0})}catch(x){console.warn('Lektüre',x?.grund||x?.message);ok.disabled=false;sag(L.panne(x?.grund,'Das ging gerade nicht. Bitte noch einmal.'))}};
  f.elements.thema.focus();
}
async function lektuereNochmal(id){const e=V.texte.get(id)?.entsteht;if(!e)return;try{await V.lektuere({id,thema:e.thema,interesse:s(e.interesse),sprache:V.texte.get(id).sprache});male()}catch(x){melde(L.panne(x?.grund,'Das ging gerade nicht. Bitte noch einmal.'))}}

// ---------- Sprechen ----------
async function schreibe(blob){
  const c=window.MINDS_SUPABASE_CONFIG||{},{data:{session}}=await sb.auth.getSession(),f=new FormData();f.append('file',blob,'satz.'+(/mp4/.test(blob.type)?'m4a':'webm'));
  const a=await fetch(c.url+'/functions/v1/isabella-transcribe',{method:'POST',headers:{apikey:c.publishableKey,Authorization:'Bearer '+session?.access_token},body:f}).catch(()=>null);if(!a?.ok)throw Error('Das Gesprochene kam nicht an. Bitte noch einmal.');return s((await a.json().catch(()=>({}))).text).trim();
}
let hoert=null;
async function sprich(knopf,fertig){
  if(hoert){hoert.stop();return}let ton;try{ton=await navigator.mediaDevices.getUserMedia({audio:true})}catch{return melde('Das Mikrofon ist nicht freigegeben. Tippen geht auch.')}
  const typ=['audio/webm;codecs=opus','audio/mp4','audio/webm'].find(t=>MediaRecorder.isTypeSupported(t))||'',r=new MediaRecorder(ton,typ?{mimeType:typ,audioBitsPerSecond:32000}:{}),teile=[];r.ondataavailable=e=>{if(e.data.size)teile.push(e.data)};
  const zeig=an=>{hoert=an?r:null;knopf.classList.toggle('an',an);knopf.setAttribute('aria-label',an?'Fertig':'Sprechen');knopf.innerHTML=an?I.halt:I.mikro},ende=setTimeout(()=>{if(r.state==='recording')r.stop()},300000);zeig(true);
  await new Promise(ok=>{r.onstop=ok;r.start(500)});clearTimeout(ende);ton.getTracks().forEach(t=>t.stop());zeig(false);const blob=new Blob(teile,{type:r.mimeType||'audio/webm'});if(blob.size<800)return melde('Es war nichts zu hören.');
  knopf.disabled=true;try{const t=await schreibe(blob);if(t)fertig(t);else melde('Es war nichts zu hören.')}catch(e){melde(e.message)}finally{knopf.disabled=false}
}

// Die Tastatur des Telefons verdeckt, was unten klebt: Ihre Höhe rückt es nach oben.
const sicht=window.visualViewport;if(sicht){const t=()=>document.documentElement.style.setProperty('--nb-tastatur',Math.max(0,Math.round(innerHeight-sicht.height-sicht.offsetTop))+'px');sicht.addEventListener('resize',t);sicht.addEventListener('scroll',t)}

const N={I,F,sb,melde,geh,zurueck,adresse,dialog,aufklappen:L.aufklappen,insBuch,male:()=>male(),textDialog:()=>void textDialog(),textTun,lektuereDialog,lektuereNochmal,schreibe,sprich,get V(){return V},get D(){return D},get B(){return B},get ich(){return ich},get name(){return name},get namen(){return namen},get sofia(){return sofia},
  darfAendern:t=>t.created_by===ich||t.eigen===ich||admin,
  jetzt:()=>leser?.text?{id:leser.id,titel:leser.text.titel,sprache:leser.text.sprache,anzahl:leser.anzahl,absatz:leser.absatz}:null,im:()=>lage.text?null:B?.jetzt||null,
  stelle(text,nr){if(!text)return;if(leser?.id===text)leser.springe(nr);else geh({text,absatz:nr})},
  gesprochen(){if(!seite(lage)&&lage.ansicht==='gespraeche')male()},
  // Sofia hat im Buch etwas getan: neu holen und zeigen
  geordnet(){void Promise.all([V.hole(),D.lade()]).then(()=>{if(!leser)male();sofia?.frisch()}).catch(()=>{})}};
addEventListener('popstate',()=>{if(B){rollen[ort(lage)]=scrollY;void zeige(ausAdresse(),true)}});
if('scrollRestoration' in history)history.scrollRestoration='manual';
const wartet=()=>!!V?.offen||[...D?.wartend.values()||[]].some(w=>!w.fehler);addEventListener('beforeunload',e=>{if(wartet()&&D.wartend.size){e.preventDefault();e.returnValue=''}});
window.TBA_OFFICE_TOOL=Object.freeze({kind:'notizbuch',revision:()=>0,pending:wartet,flush:async()=>{B?.sichere();await V?.flush()}});

// ---------- Einfügen und ablegen ----------
// Im Buch und bei den Themen kommt ein kopiertes Bild, ein Link oder ein Satz von überall auf der Seite hinein.
const imBuch=()=>B&&!lage.text&&!lage.ding&&['buch','themen'].includes(lage.ansicht)&&!document.querySelector('dialog[open],.sz-tisch');
addEventListener('paste',e=>{if(!imBuch())return;const feld=e.target.closest?.('input,textarea,[contenteditable]'),bild=[...e.clipboardData?.files||[]].some(window.TBA_NOTIZBUCH_BUCH.istBild);if(feld&&(!feld.closest('[data-gedanke]')||!bild))return;if(B.nimm(e.clipboardData,lage.thema||null))e.preventDefault()});
// Ein Bild, das man auf der Seite selbst anfasst, liegt schon im Buch.
let eigenes=false;addEventListener('dragstart',()=>{eigenes=true});addEventListener('dragend',()=>{eigenes=false});
let ueber=0;const ablage=an=>{document.querySelector('.nb-ablage')?.remove();if(an)document.body.append(el('<div class="nb-ablage" aria-hidden="true"><span>Ins Buch legen</span></div>'))};
addEventListener('dragenter',e=>{if(eigenes||!imBuch()||!/Files|uri-list|plain/.test([...e.dataTransfer?.types||[]].join()))return;if(!ueber++)ablage(true)});addEventListener('dragleave',()=>{if(ueber&&!--ueber)ablage(false)});addEventListener('dragover',e=>{if(!eigenes&&imBuch())e.preventDefault()});
addEventListener('drop',e=>{ueber=0;ablage(false);if(eigenes||!imBuch())return;e.preventDefault();B.nimm(e.dataTransfer,lage.thema||null)});

/* Kam etwas von einem anderen Gerät, kommt gleich darauf auch, was Sofia darin sah und wohin sie es legte. Hat sie es sich nach einer Minute nicht angesehen, kam es
   aus dem Teilen-Blatt des Telefons: Dann bittet diese Seite sie darum. */
let frischUhr=0,nachUhr=0;const baldFrisch=()=>{clearTimeout(frischUhr);clearTimeout(nachUhr);frischUhr=setTimeout(()=>void D?.lade().then(male).catch(()=>{}),9000);nachUhr=setTimeout(()=>void D?.lade().then(()=>D.holeNach()).then(()=>D.baldOrdnen(4000)).catch(()=>{}),60000)};document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&D?.da){clearTimeout(frischUhr);frischUhr=setTimeout(()=>void D.lade().then(()=>{if(!leser)male()}).catch(()=>{}),1200)}else if(document.visibilityState==='hidden')B?.sichere()});

async function start(){
  if(!sb)return fehler('Office-Verbindung nicht verfügbar.');
  const {data,error}=await sb.auth.getSession(),session=data?.session;if(error||!session){if(inApp){void window.WINDOW_NATIVE.call('session.signIn');return fehler('Bitte in der App anmelden.')}if(IM_REITER)return fehler('Bitte in TBA Office neu anmelden.');location.href='./';return}ich=session.user.id;
  try{
    const mi=await sb.from('office_members').select('user_id,display_name,role,is_active'),selbst=(mi.data||[]).find(m=>m.user_id===ich);if(mi.error)throw mi.error;if(!selbst?.is_active)return fehler('Kein Zugriff auf TBA Office.');
    admin=selbst.role==='admin';name=s(selbst.display_name);namen=new Map((mi.data||[]).map(m=>[m.user_id,s(m.display_name).split(/\s+/)[0]]));
    V=window.TBA_NOTIZBUCH_SPEICHER.neu({sb,ich,melde:(art,x)=>{
      if(art==='zustand'){const e=document.querySelector('.nb-netz');if(x.art!=='offline')e?.remove();else if(!e)document.body.append(el('<div class="nb-netz" role="status">'+esc(x.text)+'</div>'))}
      if(art==='abgelehnt'){melde('Das ließ sich nicht sichern. Diesen Text gibt es vielleicht nicht mehr.');void V.hole()}
      if(art==='lektuere')melde('«'+x.titel+'» ist da.',()=>geh({text:x.id}),'Lesen');
      if(art==='neu'){if(leser)leser.zeichne();else if(lage.ansicht!=='gespraeche'&&!document.querySelector('dialog[open]'))male();if(x?.von)baldFrisch()}
    }});
    D=window.TBA_NOTIZBUCH_DINGE.neu({sb,ich,V,melde:(art,x)=>{
      if(art==='abgelehnt')melde('Das ging nicht. Bitte noch einmal.');if(art==='geordnet'&&x?.neu&&!x.thema&&!leser)melde(x.neu===1?'Sofia hat ein neues Thema gefunden.':'Sofia hat '+x.neu+' neue Themen gefunden.',lage.ansicht==='themen'?null:()=>geh({ansicht:'themen'}),'Ansehen');
      if(!leser&&lage.ansicht!=='gespraeche'&&!document.querySelector('dialog[open]')&&$('[data-inhalt]'))male();sofia?.frisch?.();
    }});
    B=window.TBA_NOTIZBUCH_BUCH.neu(N);
    await Promise.all([V.lade(),D.lade().catch(e=>console.warn('Themen',e?.message))]);V.verbinde();sofia=window.TBA_NOTIZBUCH_SOFIA.neu(N);if(!location.search&&zuletzt()!=='lesen')history.replaceState(history.state,'',adresse({ansicht:zuletzt()}));await zeige(ausAdresse());
    // Was beim letzten Mal liegen blieb, sieht sich Sofia jetzt an; danach ordnet sie, wenn etwas dazukam.
    setTimeout(()=>void D.holeNach().catch(()=>{}).then(()=>D.baldOrdnen(4000)),1500);
  }catch(e){console.error('Notizbuch',e);fehler('Das Notizbuch ist gerade nicht erreichbar. Bitte noch einmal laden.')}
}
void start();
})();
