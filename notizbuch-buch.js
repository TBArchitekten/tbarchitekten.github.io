/* TBA Office · Notizbuch, das Buch (02.01.2027, Claude; Gari: «my mind mezclado con Moleskine … y con IA que organice»): jeder Tag eine Seite, mit allem, was an ihm
   dazukam, und daneben die Themen, die sich von selbst füllen. Hinein kommt etwas auf einem Weg: schreiben, sprechen, fotografieren, zeichnen, einfügen, ablegen.
   Jedes Ding hat seine Seite, mit dem, was die Person dazu schreibt, was Sofia darauf sieht und was ihm im Buch ähnlich ist. Daten: notizbuch-dinge.js. N kommt von
   notizbuch.js. window.TBA_NOTIZBUCH_BUCH. */
(()=>{
'use strict';
const K=window.TBA_NOTIZBUCH_KERN,{el,mehr}=window.TBA_NOTIZBUCH_LESEN,{esc}=K,s=v=>v===undefined||v===null?'':String(v),istBild=f=>/^image\//.test(f.type)||/\.(hei[cf]|jpe?g|png|webp|gif|avif)$/i.test(s(f.name));
const WAS={foto:'Foto',seite:'Seite aus Papier',skizze:'Skizze',plan:'Plan',bildschirm:'Bildschirmfoto',bild:'Bild'},uhr=t=>new Date(t).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Berlin'}),datum=t=>new Date(t).toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Berlin'});
// Ein Gedanke, wie er dasteht; eine Adresse darin führt dorthin.
const mitLinks=t=>esc(t).replace(/https?:\/\/[^\s<>]+/g,u=>{const k=/^(.*?)((?:&quot;|&#39;|[).,;:!?»])*)$/.exec(u);return '<a href="'+k[1]+'" target="_blank" rel="noopener noreferrer">'+k[1].replace(/^https?:\/\/(?:www\.)?/,'').slice(0,60)+'</a>'+k[2]});

function neu(N){
  const {V,D,I}=N;let suche='',art='alles',tage=30,wache=null,folge=[];
  const ARTEN={alles:['Alles',()=>true],bilder:['Bilder',d=>d.art==='bild'],skizzen:['Skizzen',d=>d.art==='skizze'],gedanken:['Gedanken',d=>d.art==='gedanke'],marken:['Markiert',d=>d.art==='marke'],links:['Links',d=>d.art==='link']};
  const adresse=d=>N.adresse(d.art==='marke'&&d.t?{text:d.m.text_id,marke:d.id}:{ansicht:'buch',ding:d.id}),auf=(d,mehr={})=>{if(host?.isConnected)folge=(thema?D.themenListe().find(t=>t.id===thema)?.dinge||[]:gefiltert().l.filter(x=>x.art!=='marke')).map(x=>x.id);N.geh(d.art==='marke'&&d.t&&!mehr.seite?{text:d.m.text_id,marke:d.id}:{ansicht:'buch',ding:d.id})};

  // ---------- Bilder kommen, wenn man hinsieht ----------
  const gezeigt=new WeakMap();
  // Nur was sich geändert hat, wird neu gezeichnet: Sonst flackern die Bilder, sobald auf einem anderen Gerät ein Wort dazukommt.
  function zeig(e,h){if(gezeigt.get(e)===h)return;gezeigt.set(e,h);e.innerHTML=h;beobachte(e)}
  function beobachte(host,gross=false){
    wache?.disconnect();const warten=new Set();let uhr=0;
    const hole=async()=>{const l=[...warten];warten.clear();const dinge=l.map(e=>D.ding(e.dataset.bild)).filter(Boolean);try{await D.bereite(dinge,gross)}catch(e){console.warn('Bilder',e?.message)}for(const e of l)setze(e)};
    const setze=e=>{const d=D.ding(e.dataset.bild),q=d&&D.quelle(d,gross),i=e.querySelector('img');if(!q||!i)return e.classList.add('ohne');i.onload=()=>{if(d.art==='skizze'&&i.naturalHeight)e.style.setProperty('--r',(i.naturalWidth/i.naturalHeight).toFixed(3));i.classList.add('da')};if(i.src!==q)i.src=q;if(i.complete&&i.naturalWidth)i.onload();i.onerror=()=>{if(!i.dataset.neu&&d.art==='bild'){i.dataset.neu='1';D.vergiss(d);warten.add(e);void hole()}}};
    wache=new IntersectionObserver(z=>{for(const x of z)if(x.isIntersecting){wache.unobserve(x.target);if(x.target.dataset.aelter!==undefined){tage+=30;zeichne();return}warten.add(x.target)}clearTimeout(uhr);uhr=setTimeout(hole,20)},{rootMargin:'700px 0px'});
    for(const e of host.querySelectorAll('[data-bild],[data-aelter]')){const d=e.dataset.bild&&D.ding(e.dataset.bild);const da=d&&D.quelle(d,gross);if(da)setze(e);if(!da||gross)wache.observe(e)}
  }
  const form=d=>{const b=d.e?.daten?.b,h=d.e?.daten?.h;return b&&h?Math.max(.35,Math.min(3.4,b/h)):1.333};
  const bild=d=>'<a class="nb-bild'+(d.art==='skizze'?' skizze':'')+'" href="'+esc(adresse(d))+'" data-ding="'+d.id+'" data-bild="'+d.id+'"'+(d.art==='skizze'?' data-stand="'+esc(d.z.updated_at)+'"':'')+' style="--r:'+form(d).toFixed(3)+(d.e?.daten?.farbe?';--f:'+esc(d.e.daten.farbe):'')+'"><img alt="'+esc(D.titel(d))+'" decoding="async"></a>';
  const bilderreihe=l=>{if(l.length===1)return '<div class="nb-reihe eins">'+bild(l[0])+'</div>';const breite=host?.clientWidth||900;return '<div class="nb-reihe">'+K.zeilen(l.map(d=>({d,r:form(d)})),breite,breite<560?160:250,breite<560?5:7).map(z=>'<div'+(z.b?' style="max-width:'+z.b+'px"':'')+'>'+z.l.map(x=>bild(x.d)).join('')+'</div>').join('')+'</div>'};

  // ---------- Hinein damit ----------
  /* Was man gerade vor sich hat, nimmt es auf: Auf der Seite eines Themas gehört Neues gleich dazu. */
  const zuThema=async(d,tid)=>{if(!tid||!d)return;try{await V.flush();await D.setze(tid,d,false);N.male()}catch(e){console.warn('Thema',e?.message)}};
  async function dateien(l,{thema=null,url='',worte=''}={}){
    const bilder=[...l].filter(istBild);if(!bilder.length)return N.melde(l.length?'Ins Buch kommen Bilder. Texte und PDF gehören zu «Lesen».':'');if(bilder.length>40)N.melde('Es gehen 40 Bilder auf einmal; der Rest kommt danach.');
    N.insBuch();await Promise.all([0,1].map(async k=>{for(let i=k;i<Math.min(40,bilder.length);i+=2){const id=await D.bildDazu(bilder[i],{url,worte:i?'':worte});if(id)await zuThema(D.ding(id),thema)}}));
  }
  function notiere(t,thema=null){const w=s(t).trim();if(!w)return null;const l=K.linkAus(w),e=l?D.linkDazu(l.url,l.worte):V.eintrag({id:V.neueId(),art:'text',inhalt:w});D.baldOrdnen();void zuThema(D.ding(e.id),thema);return e}
  // Eingefügt oder abgelegt: ein Bild, ein Link oder Worte
  function nimm(dt,thema=null){
    const f=[...dt?.files||[]],uri=s(dt?.getData?.('text/uri-list')).split(/\r?\n/).find(x=>/^https?:/i.test(x))||'',text=s(dt?.getData?.('text/plain')).trim();
    if(f.some(istBild)){void dateien(f,{thema,url:uri});return true}if(f.length){void dateien(f);return true}const w=uri||text;if(!w)return false;notiere(uri&&text&&!text.includes(uri)&&text.length<300?text+' '+uri:w,thema);N.insBuch();N.male();return true;
  }
  let zeichnet=false;
  async function skizziere(z=null,thema=null){
    if(zeichnet)return;zeichnet=true;
    try{
      N.melde('Das Skizzenbuch wird geöffnet …');const {tisch,speicher}=await window.TBA_SKIZZEN_LADEN(),frisch=!z,skizze=z?await speicher.eine(N.sb,z):await speicher.anlegen(N.sb,{ich:N.ich});N.melde('');if(!skizze)return N.melde('Diese Skizze gibt es nicht mehr.');
      await new Promise(fertig=>{void tisch.oeffne({ort:document.body,sb:N.sb,ich:N.ich,name:N.name,skizze,zurueck:async({leer,geaendert,stand})=>{
        fertig();try{
          if(leer&&frisch){await speicher.aendere(N.sb,skizze.id,{archiviert:true});await speicher.loesche(N.sb,skizze.id);return}
          await stand;await D.holeSkizzen();if(frisch){N.insBuch();await zuThema(D.ding(skizze.id),thema)}N.male();if(geaendert||frisch)void D.sieh(skizze.id,{neu:true});
        }catch(e){console.warn('Skizze',e?.message);N.male()}
      }}).catch(e=>{console.warn('Skizze',e);fertig();N.melde('Das Skizzenbuch lässt sich gerade nicht öffnen.')})});
    }catch(e){console.warn('Skizze',e);N.melde(/Netz|fetch/i.test(s(e?.message))?'Zum Zeichnen braucht es hier eine Verbindung.':'Das Skizzenbuch lässt sich gerade nicht öffnen.')}finally{zeichnet=false}
  }
  // Ein angefangener Satz bleibt auf dem Gerät, auch wenn man den Reiter wechselt oder die Seite zugeht.
  const ENTWURF='tba-notizbuch-entwurf:'+N.ich,entwurf=w=>{try{if(w===undefined)return localStorage.getItem(ENTWURF)||'';if(w.trim())localStorage.setItem(ENTWURF,w);else localStorage.removeItem(ENTWURF)}catch{}return ''};
  function einwurf(thema=null){
    const f=el('<form class="nb-gedanke" data-gedanke><textarea rows="1" maxlength="40000" placeholder="Ein Gedanke, ein Link" aria-label="Ins Buch schreiben"></textarea><span class="nb-wege"><button type="button" class="ns-mikro" data-foto aria-label="Bild hinzufügen" title="Foto, Seite aus Papier, Bildschirmfoto">'+I.bild+'</button><button type="button" class="ns-mikro" data-skizze aria-label="Skizze zeichnen" title="Skizze zeichnen">'+I.stift+'</button><button type="button" class="ns-mikro" data-sprich aria-label="Sprechen" title="Sprechen">'+I.mikro+'</button></span><button type="submit" class="btn btn-primary" hidden>Notieren</button><input type="file" accept="image/*'+(matchMedia('(pointer:coarse)').matches?'':',.heic,.heif')+'" multiple hidden></form>');
    const t=f.querySelector('textarea'),ok=f.querySelector('[type=submit]'),wege=f.querySelector('.nb-wege'),mik=f.querySelector('[data-sprich]'),datei=f.querySelector('[type=file]'),hoehe=()=>{t.style.height='auto';t.style.height=Math.min(400,t.scrollHeight+2)+'px';const w=!!t.value.trim();ok.hidden=!w;wege.hidden=w&&!mik.classList.contains('an')};
    mik.hidden=!(navigator.mediaDevices?.getUserMedia&&window.MediaRecorder);t.oninput=()=>{hoehe();if(!thema)entwurf(t.value)};if(!thema&&entwurf()){t.value=entwurf();requestAnimationFrame(hoehe)}t.onkeydown=e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();f.requestSubmit()}};
    f.onsubmit=e=>{e.preventDefault();if(!notiere(t.value,thema))return;t.value='';t.oninput();N.insBuch();N.male()};f.querySelector('[data-foto]').onclick=()=>datei.click();datei.onchange=()=>{const l=[...datei.files];datei.value='';void dateien(l,{thema})};f.querySelector('[data-skizze]').onclick=()=>void skizziere(null,thema);
    mik.onclick=()=>void N.sprich(mik,w=>{t.value=[t.value.trim(),w].filter(Boolean).join(' ');t.oninput();t.focus()});return f;
  }

  // ---------- Ein Ding als Karte ----------
  const zitat=(m,n=600)=>'<q>'+esc(m.zitat.length>n?m.zitat.slice(0,n-10)+' …':m.zitat)+'</q>'+(s(m.kommentar).trim()?'<span>'+esc(m.kommentar.trim())+'</span>':''),woher=t=>t?[t.ki?'Lektüre':t.autor,t.titel].filter(Boolean).join(', '):'Ein Text aus dem Archiv';
  function karte(d,{seite=false,nehmen=false}={}){
    const weg=nehmen?'<button type="button" class="nb-raus" data-raus="'+d.id+'" aria-label="Aus dem Thema nehmen: '+esc(D.titel(d))+'" title="Aus dem Thema nehmen">'+I.zu+'</button>':'',ziel='href="'+esc(seite?N.adresse({ansicht:'buch',ding:d.id}):adresse(d))+'" data-ding="'+d.id+'"'+(seite?' data-seite':'');
    if(d.art==='bild'||d.art==='skizze')return '<figure class="nb-karte-bild">'+bild(d)+(d.worte?'<figcaption>'+esc(d.worte.length>160?d.worte.slice(0,150)+' …':d.worte)+'</figcaption>':'')+weg+'</figure>';
    if(d.art==='marke')return '<article class="nb-zettel zitat"><a '+ziel+'>'+zitat(d.m,320)+'<small>'+esc(woher(d.t))+'</small></a>'+weg+'</article>';
    if(d.art==='link')return '<article class="nb-zettel link"><a '+ziel+'>'+(d.worte?'<p>'+esc(d.worte)+'</p>':'')+'<small>'+I.link+esc(D.titel(d))+'</small></a>'+weg+'</article>';
    return '<article class="nb-zettel"><a '+ziel+'><p>'+esc(d.worte.length>420?d.worte.slice(0,410)+' …':d.worte)+'</p></a>'+weg+'</article>';
  }
  // Wie hoch eine Karte ungefähr wird, in Breiten ihrer Säule: Daraus entsteht die Verteilung.
  const hoeheVon=b=>d=>{const zeilen=(t,z)=>Math.ceil(Math.min(t.length,420)/Math.max(12,b/z))*1.5;if(d.art==='bild'||d.art==='skizze')return 1/form(d)+(d.worte?(zeilen(d.worte.slice(0,160),7.4)*14.5+10)/b:0);const t=d.art==='marke'?d.m.zitat.slice(0,320)+d.worte:d.worte;return (zeilen(t,7.8)*16+46)/b};
  const mosaik=(l,host,o={})=>{const breite=host.clientWidth||900,n=breite<560?2:breite<860?3:4;return '<div class="nb-mosaik">'+K.saeulen(l,n,hoeheVon(breite/n)).map(x=>'<div>'+x.map(d=>karte(d,o)).join('')+'</div>').join('')+'</div>'};

  // ---------- Die Tage ----------
  let host=null,thema=null;
  const wartende=()=>[...D.wartend].map(([id,w])=>'<figure class="nb-karte-bild wartet"><span class="nb-bild"><img src="'+esc(w.url)+'" alt="'+esc(w.name)+'" class="da"></span><figcaption role="status">'+(w.fehler?esc(w.fehler)+' <button type="button" class="btn-link" data-nochmal="'+id+'">Noch einmal</button> · <button type="button" class="btn-link" data-verwerfen="'+id+'">Verwerfen</button>':'<span class="ns-punkte" aria-hidden="true"><i></i><i></i><i></i></span>Wird gesichert …')+'</figcaption></figure>').join('');
  function tag({tag,dinge}){
    // Was aus demselben Text kommt, steht unter seinem Titel beisammen, in der Reihenfolge des Textes; Bilder ohne Worte stehen nebeneinander.
    const reihe=[],je=new Map(),ort=m=>m.stellen[0].a*1e6+m.stellen[0].v;
    for(const d of dinge){
      if(d.art==='marke'){if(!je.has(d.m.text_id)){const g={art:'aus',t:d.t,l:[]};je.set(d.m.text_id,g);reihe.push(g)}je.get(d.m.text_id).l.push(d.m);continue}
      if((d.art==='bild'||d.art==='skizze')&&!d.worte){const z=reihe.at(-1);if(z?.art==='bilder')z.l.push(d);else reihe.push({art:'bilder',l:[d]});continue}reihe.push(d);
    }
    const block=x=>x.art==='aus'?'<article class="nb-aus"><h3>'+esc(woher(x.t))+'</h3>'+x.l.sort((a,b)=>ort(a)-ort(b)).map(m=>'<a href="'+esc(N.adresse({text:m.text_id,marke:m.id}))+'" data-ding="'+m.id+'">'+zitat(m)+'</a>').join('')+'</article>'
      :x.art==='bilder'?bilderreihe(x.l):x.art==='bild'||x.art==='skizze'?'<figure class="nb-figur">'+bild(x)+'<figcaption>'+mitLinks(x.worte)+'</figcaption></figure>'
      :x.art==='link'?'<article class="nb-eintrag link" data-ding="'+x.id+'" tabindex="0">'+(x.worte?'<p>'+esc(x.worte)+'</p>':'')+'<a class="nb-weblink" href="'+esc(s(x.e.daten?.url))+'" target="_blank" rel="noopener noreferrer">'+I.link+'<span>'+esc(D.titel(x))+'</span></a></article>':'<article class="nb-eintrag" data-ding="'+x.id+'" tabindex="0"><p>'+mitLinks(x.worte)+'</p></article>';
    return '<section class="nb-tag"><h2>'+esc(K.tagName(tag))+'</h2>'+reihe.map(block).join('')+'</section>';
  }
  const gefiltert=()=>{const l=D.liste();return {alles:l,l:l.filter(ARTEN[art][1]).filter(d=>!suche.trim()||K.findet(D.suchtext(d),suche))}};
  function werkzeug(w,alles,mitArten){
    const gibt=Object.entries(ARTEN).filter(([k,[,f]])=>k==='alles'||alles.some(f));if(!gibt.some(([k])=>k===art))art='alles';
    if(alles.length>7||suche){if(!w.querySelector('[data-suche]')){w.innerHTML='<input class="pb-input" type="search" data-suche placeholder="Im Buch suchen" aria-label="Im Buch suchen"><div data-arten></div>';w.querySelector('input').value=suche}}else if(!w.firstChild)w.innerHTML='<div data-arten></div>';
    w.querySelector('[data-arten]').innerHTML=mitArten&&gibt.length>2?'<div class="nb-chips" role="group" aria-label="Auswahl">'+gibt.map(([k,[n]])=>'<button type="button" data-art="'+k+'" aria-pressed="'+(k===art)+'">'+n+'</button>').join('')+'</div>':'';
  }
  function geruest(h,art_,tid=null){
    if(h.dataset.buch===art_+(tid||''))return false;h.dataset.buch=art_+(tid||'');h.replaceChildren(...(art_==='thema'?[el('<div data-kopf></div>')]:[]),einwurf(tid),...(art_==='thema'?[]:[el('<div class="nb-werkzeug" data-werkzeug></div>')]),el('<div data-seiten></div>'));h.onclick=klick;h.onkeydown=e=>{if(e.key==='Enter'&&e.target.matches('.nb-eintrag')){e.preventDefault();const d=D.ding(e.target.dataset.ding);if(d)auf(d)}};h.oninput=e=>{if(e.target.matches('[data-suche]')){suche=e.target.value;tage=30;zeichne()}};return true;
  }
  function buch(h){host=h;thema=null;geruest(h,'buch');zeichne()}
  function zeichne(){
    if(!host?.isConnected)return;const seiten=host.querySelector('[data-seiten]');if(!seiten)return;if(host.dataset.buch==='themen')return zeichneThemen();if(host.dataset.buch?.startsWith('thema'))return zeichneThema();
    const {alles,l}=gefiltert();werkzeug(host.querySelector('[data-werkzeug]'),alles,true);const w=wartende();
    if(suche.trim()){const th=D.themenListe().filter(t=>K.findet(t.name+' '+t.satz,suche));return zeig(seiten,(th.length?'<p class="nb-fundthemen">'+th.slice(0,8).map(t=>'<button type="button" class="nb-themenwort" data-thema="'+t.id+'">'+esc(t.name)+'<small>'+t.dinge.length+'</small></button>').join('')+'</p>':'')+(l.length?mosaik(l.slice(0,120),seiten):'<p class="nb-leer">Nichts gefunden. Die Suche kennt auch, was auf Bildern zu sehen ist und was auf Seiten aus Papier steht.</p>'))}
    const p=K.nachTagen(l),html=(w?'<section class="nb-tag"><div class="nb-wartend">'+w+'</div></section>':'')+p.slice(0,tage).map(tag).join('')+(p.length>tage?'<p class="meta" data-aelter>Ältere Tage werden geholt …</p>':'');
    zeig(seiten,html||'<div class="nb-leer"><p>'+(alles.length?'Davon ist noch nichts im Buch.':'Noch leer. Legen Sie etwas hinein: ein Foto, eine Seite aus Ihrem Heft, einen Gedanken, eine Skizze, einen Link.')+'</p>'+(alles.length?'':'<p>Was Sie beim Lesen markieren, steht von selbst hier. Was zusammengehört, legt Sofia zu Themen zusammen.</p>')+'</div>');
  }

  // ---------- Die Themen ----------
  const decke=t=>{const b=t.dinge.filter(d=>d.art==='bild'||d.art==='skizze').slice(0,3);if(b.length)return '<span class="nb-decke n'+b.length+'">'+b.map(d=>'<span data-bild="'+d.id+'" style="'+(d.e?.daten?.farbe?'--f:'+esc(d.e.daten.farbe):'')+'"'+(d.art==='skizze'?' class="skizze"':'')+'><img alt=""></span>').join('')+'</span>';const x=t.dinge[0];return '<span class="nb-decke worte"><span>'+esc(x?(x.m?.zitat||x.worte||D.titel(x)).slice(0,150):'')+'</span></span>'};
  function themen(h){host=h;thema=null;geruest(h,'themen');zeichne()}
  const lage=()=>D.ordnet?'<p class="nb-hinweis" role="status"><span class="ns-punkte" aria-hidden="true"><i></i><i></i><i></i></span>Sofia ordnet das Buch …</p>':'';
  function zeichneThemen(){
    const {alles}=gefiltert(),w=host.querySelector('[data-werkzeug]'),seiten=host.querySelector('[data-seiten]'),th=D.themenListe().filter(t=>!suche.trim()||K.findet([t.name,t.satz,...t.dinge.map(D.suchtext)].join(' '),suche));werkzeug(w,alles,false);
    const drin=new Set(D.themenListe().flatMap(t=>t.dinge.map(d=>d.id))),ohne=alles.filter(d=>!drin.has(d.id));
    zeig(seiten,lage()+(th.length?'<div class="nb-themen">'+th.map(t=>'<a class="nb-thema" href="'+esc(N.adresse({ansicht:'themen',thema:t.id}))+'" data-thema="'+t.id+'">'+decke(t)+'<strong>'+esc(t.name)+'</strong>'+(t.satz?'<span>'+esc(t.satz)+'</span>':'')+'<small>'+mehr(t.dinge.length,'Ding','Dinge')+'</small></a>').join('')+(suche.trim()?'':'<button type="button" class="nb-thema neu" data-thema-neu><span class="nb-decke">'+I.plus+'</span><strong>Neues Thema</strong></button>')+'</div>'
      :'<div class="nb-leer"><p>'+(suche.trim()?'Nichts gefunden.':alles.length<3?'Noch keine Themen. Ab drei Dingen im Buch legt Sofia zusammen, was zusammengehört: ein Foto, einen markierten Satz, einen Gedanken.':'Noch kein Thema. Sofia fasst zusammen, was zusammengehört, sobald sich etwas wiederholt.')+'</p>'+(suche.trim()||alles.length<3?'':'<p class="nb-stellen">'+(D.ordnet?'':'<button type="button" class="btn" data-ordnen>Jetzt ordnen</button>')+'<button type="button" class="btn" data-thema-neu>Neues Thema</button></p>')+'</div>')+
      (ohne.length&&th.length&&!suche.trim()?'<section class="nb-ohne"><h2 class="nb-h2">Noch ohne Thema</h2>'+mosaik(ohne.slice(0,24),seiten)+'</section>':''));
  }
  const fehlt='<div class="pb-banner info">Dieses Thema gibt es nicht mehr. <button type="button" class="btn-link" data-zu-themen>Zu den Themen</button></div>';let nimmt=false,sucht='';
  function eines(h,tid){host=h;if(thema!==tid)nimmt=false;thema=tid;geruest(h,'thema',tid);zeichne()}
  function zeichneThema(){
    const t=D.themenListe().find(x=>x.id===thema)||(D.themen.has(thema)?{...D.themen.get(thema),dinge:[]}:null),kopf=host.querySelector('[data-kopf]'),seiten=host.querySelector('[data-seiten]'),form=host.querySelector('[data-gedanke]');form.hidden=!t;if(!t){kopf.innerHTML='';kopf.dataset.h='';return zeig(seiten,fehlt)}
    const h='<div class="nb-oben"><button type="button" class="nb-zurueck" data-zu-themen>‹ Themen</button><span><button type="button" class="nb-zeichen" data-themen-mehr aria-expanded="false" aria-label="Mehr" title="Mehr">'+I.punkte+'</button></span></div><header class="nb-titel thema"><h1>'+esc(t.name)+'</h1>'+(t.satz?'<p class="nb-wer">'+esc(t.satz)+'</p>':'')+'<div class="nb-stellen"><button type="button" class="btn" data-mit-sofia>Mit Sofia darüber sprechen</button>'+(nimmt?'<button type="button" class="btn btn-primary" data-genug>Fertig</button>':'')+'</div></header>';
    if(kopf.dataset.h!==h){kopf.dataset.h=h;kopf.innerHTML=h}form.querySelector('textarea').placeholder='Zu diesem Thema';
    zeig(seiten,(sucht===t.id?'<p class="nb-hinweis" role="status"><span class="ns-punkte" aria-hidden="true"><i></i><i></i><i></i></span>Sofia sucht im Buch, was dazu passt …</p>':'')+(D.wartend.size?'<div class="nb-wartend">'+wartende()+'</div>':'')+(t.dinge.length?mosaik(t.dinge.slice(0,300),seiten,{seite:true,nehmen:nimmt}):sucht===t.id?'':'<p class="nb-leer">Noch leer. Was Sie hier hinzufügen, gehört zu diesem Thema.</p>')+(sucht===t.id||nimmt?'':'<p class="nb-weiteres"><button type="button" class="btn-link" data-weitere>Im Buch suchen, was noch dazu passt</button></p>'));
  }
  async function suchtDazu(tid){
    if(sucht)return;sucht=tid;zeichne();try{const x=await D.ordne(tid);if(x?.laeuft||x===null)N.melde('Sofia ordnet gerade. Bitte gleich noch einmal.');else if(thema===tid)N.melde(x.dazu?mehr(x.dazu,'Ding ist','Dinge sind')+' dazugekommen.':'Im Buch passt gerade nichts weiter dazu.')}catch(e){N.melde(e?.grund==='ai_quota_exhausted'?'Das Guthaben der KI ist aufgebraucht.':'Das ging gerade nicht. Bitte noch einmal.')}finally{sucht='';zeichne()}
  }
  function themaDialog(t=null,ding=null){
    const q=N.dialog('<h2>'+(t?'Thema umbenennen':'Neues Thema')+'</h2><label class="nb-feld"><span>Name</span><input class="pb-input" name="name" maxlength="80" autocomplete="off" value="'+esc(t?.name)+'" placeholder="Breite Schwellen"></label><label class="nb-feld"><span>Worum es geht. Nur, wenn Sie wollen</span><input class="pb-input" name="satz" maxlength="400" autocomplete="off" value="'+esc(t?.satz)+'"></label>'+(t||ding?'':'<p class="meta">Sofia sucht dann in Ihrem Buch, was dazu passt.</p>')+'<p class="nb-fehler" role="alert" data-fehler hidden></p><div class="nb-knoepfe"><button type="button" class="btn" data-nein>Abbrechen</button><button type="submit" class="btn btn-primary">'+(t?'Speichern':'Anlegen')+'</button></div>'),f=q.querySelector('form'),sag=m=>{const e=q.querySelector('[data-fehler]');e.textContent=m;e.hidden=!m};f.elements.name.focus();
    f.onsubmit=async e=>{
      e.preventDefault();const name=f.elements.name.value.trim(),satz=f.elements.satz.value.trim();if(!name)return sag('Wie soll es heißen?');const da=[...D.themen.values()].find(x=>!x.aufgeloest&&x.id!==t?.id&&x.name.toLocaleLowerCase('de')===name.toLocaleLowerCase('de'));if(da&&!ding)return sag('Ein Thema mit diesem Namen gibt es schon.');const ok=f.querySelector('[type=submit]');ok.disabled=true;
      try{if(t){await D.themaAendern(t.id,{name,satz});q.close();return N.male()}const x=da||await D.themaNeu(name,satz);if(ding){await V.flush();await D.setze(x.id,ding,false)}q.close();if(ding)return N.male();N.geh({ansicht:'themen',thema:x.id});if(D.liste().length)void suchtDazu(x.id)}catch(x){console.warn('Thema',x?.message);ok.disabled=false;sag('Das ließ sich nicht speichern. Bitte noch einmal.')}
    };
  }
  function zusammen(t){
    const l=D.themenListe().filter(x=>x.id!==t.id),q=N.dialog('<h2>«'+esc(t.name)+'» zusammenlegen mit</h2><div class="nb-wahlliste">'+l.map(x=>'<button type="button" data-mit="'+x.id+'"><strong>'+esc(x.name)+'</strong><small>'+mehr(x.dinge.length,'Ding','Dinge')+'</small></button>').join('')+'</div><div class="nb-knoepfe"><button type="button" class="btn" data-nein>Abbrechen</button></div>');
    q.addEventListener('click',async e=>{const m=e.target.closest('[data-mit]')?.dataset.mit;if(!m)return;q.close();try{await D.themenZusammen(t.id,m);N.geh({ansicht:'themen',thema:m,ersetzen:true});N.melde('Aus beiden ist eines geworden.')}catch(x){console.warn('Thema',x?.message);N.melde('Das ging nicht. Bitte noch einmal.')}});
  }
  async function themenMenue(k,t){
    N.aufklappen(k,'<button type="button" role="menuitem" data-m="name">Umbenennen</button>'+(t.dinge.length?'<button type="button" role="menuitem" data-m="raus">Dinge herausnehmen</button>':'')+(D.themenListe().length>1?'<button type="button" role="menuitem" data-m="zusammen">Mit einem anderen zusammenlegen</button>':'')+'<button type="button" role="menuitem" class="rot" data-m="weg">Thema auflösen</button>',async m=>{
      if(m==='name')themaDialog(t);if(m==='raus'){nimmt=true;zeichne()}if(m==='zusammen')zusammen(t);
      if(m==='weg'&&await N.F.ja('«'+t.name+'» auflösen?',{text:'Was darin liegt, bleibt im Buch.'+(t.von==='ki'?' Sofia legt dieses Thema nicht wieder an.':''),knopf:'Auflösen'})){try{await D.themaWeg(t.id);N.geh({ansicht:'themen',ersetzen:true})}catch(x){console.warn('Thema',x?.message);N.melde('Das ging nicht. Bitte noch einmal.')}}
    });
  }

  // ---------- Die Seite eines Dings ----------
  const themenVon=d=>'<div class="nb-seine-themen" data-seine>'+D.themenVon(d.id).map(t=>'<span class="nb-themenwort"><button type="button" data-thema="'+t.id+'">'+esc(t.name)+'</button><button type="button" data-ohne="'+t.id+'" aria-label="Aus «'+esc(t.name)+'» nehmen">×</button></span>').join('')+'<button type="button" class="nb-themenwort neu" data-zuordnen aria-expanded="false">'+I.plus+'Thema</button></div>';
  function verwandte(d){const l=D.liste(),je=l.map(x=>({id:x.id,worte:[D.suchtext(x)].join(' '),themen:D.themenVon(x.id).map(t=>t.id)})),nach=new Map(l.map(x=>[x.id,x]));return K.aehnlich(d.id,je,8).map(id=>nach.get(id))}
  let dSeite=null;
  function ding(h,id){
    const d=D.ding(id);host=null;dSeite={h,id,d,uhr:0};if(!d){h.innerHTML='<div class="nb-oben"><button type="button" class="nb-zurueck" data-zum-buch>‹ Buch</button></div><div class="pb-banner info">Das liegt nicht mehr im Buch.</div>';h.onclick=klick;return}
    const bildlich=d.art==='bild'||d.art==='skizze',was=d.art==='marke'?'Markiert':d.art==='gedanke'?'Gedanke':d.art==='link'?'Link':d.art==='skizze'?'Skizze':WAS[d.g?.was]||'Bild',url=s(d.e?.daten?.url);
    h.innerHTML='<div class="nb-oben"><button type="button" class="nb-zurueck" data-zurueck>‹ Zurück</button><span><button type="button" class="nb-zeichen" data-ding-mehr aria-expanded="false" aria-label="Mehr" title="Mehr">'+I.punkte+'</button></span></div>'+
      '<article class="nb-dingseite'+(bildlich?' mit-bild':'')+'">'+(bildlich?'<div class="nb-gross"><button type="button" class="nb-bild'+(d.art==='skizze'?' skizze':'')+'" data-gross data-bild="'+d.id+'" aria-label="'+(d.art==='skizze'?'Weiterzeichnen':'Groß ansehen')+'" style="--r:'+(d.e?.daten?.b?(d.e.daten.b/d.e.daten.h).toFixed(3):'1.333')+(d.e?.daten?.farbe?';--f:'+esc(d.e.daten.farbe):'')+'"><img alt="'+esc(D.titel(d))+'"></button></div>':'')+
      '<div class="nb-dazu-text"><p class="nb-wer">'+esc(was+' · '+datum(d.am)+', '+uhr(d.am))+'</p>'+(d.art==='marke'?'<blockquote class="nb-zitat">'+esc(d.m.zitat)+'<small>'+esc(woher(d.t))+'</small></blockquote>':'')+(d.art==='link'?'<a class="nb-weblink gross" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+I.link+'<span>'+esc(D.titel(d))+'</span></a>':'')+
        (d.art==='skizze'?'<h1 class="nb-dingtitel">'+esc(D.titel(d))+'</h1>':'<textarea class="nb-eigen" rows="1" maxlength="'+(d.art==='marke'?12000:40000)+'" aria-label="'+(d.art==='gedanke'?'Gedanke':'Was Ihnen daran wichtig ist')+'" placeholder="'+(d.art==='gedanke'?'':'Was ist Ihnen daran wichtig?')+'"></textarea>')+themenVon(d)+
        '<div class="nb-stellen"><button type="button" class="btn" data-mit-sofia>Sofia fragen</button>'+(d.art==='skizze'?'<button type="button" class="btn" data-weiterzeichnen>Weiterzeichnen</button>':'')+(d.art==='marke'&&d.t?'<button type="button" class="btn" data-im-text>Im Text lesen</button>':'')+'</div><div data-gesehen></div></div></article><section class="nb-verwandt" data-verwandt hidden><h2 class="nb-h2">Ähnliches in Ihrem Buch</h2><div data-mosaik></div></section>';
    const t=h.querySelector('.nb-eigen');if(t){t.value=d.worte;const hoehe=()=>{t.style.height='auto';t.style.height=t.scrollHeight+2+'px'};hoehe();t.oninput=()=>{hoehe();clearTimeout(dSeite.uhr);dSeite.uhr=setTimeout(sichere,900)};t.onblur=sichere;document.fonts?.ready?.then(()=>{if(t.isConnected)hoehe()})}
    h.onclick=klick;gesehen();beobachte(h,true);const l=verwandte(d);if(l.length){const v=h.querySelector('[data-verwandt]'),m=v.querySelector('[data-mosaik]');v.hidden=false;m.innerHTML=mosaik(l,m,{seite:true});nachladen(v)}if(bildlich&&!d.g)void D.sieh(d.id);
  }
  // Ähnliches ist klein zu sehen; das große Bild der Seite hat seine eigene Wache.
  function nachladen(v){const l=[...v.querySelectorAll('[data-bild]')],dinge=l.map(e=>D.ding(e.dataset.bild)).filter(Boolean);void D.bereite(dinge).catch(()=>{}).then(()=>{for(const e of l){const d=D.ding(e.dataset.bild),q=d&&D.quelle(d),i=e.querySelector('img');if(q&&i){i.onload=()=>i.classList.add('da');i.src=q}}})}
  function gesehen(){
    const e=dSeite?.h.querySelector('[data-gesehen]'),d=e&&D.ding(dSeite.id);if(!d)return;const g=d.g,text=d.art==='skizze'?s(d.z.lesetext)||s(g?.lesetext):s(g?.lesetext),b=d.art==='bild'||d.art==='skizze';
    const neu=(b&&!g&&D.sieht(d.id)?'<p class="nb-hinweis" role="status"><span class="ns-punkte" aria-hidden="true"><i></i><i></i><i></i></span>Sofia sieht es sich an …</p>':'')+(text?'<section class="nb-steht"><h2>'+(g?.was==='seite'||d.art==='skizze'?'Was darauf steht':'Text im Bild')+'</h2><p>'+esc(text)+'</p></section>':'')+(g?.beschreibung?'<section class="nb-steht leise"><h2>Was Sofia sieht</h2><p>'+(d.art==='bild'&&g.titel?'<strong>'+esc(g.titel)+'.</strong> ':'')+esc(g.beschreibung)+'</p></section>':'')+(s(d.e?.daten?.url)&&d.art==='bild'?'<p class="meta">Quelle: <a href="'+esc(d.e.daten.url)+'" target="_blank" rel="noopener noreferrer">'+esc(D.host(d.e.daten.url))+'</a></p>':'');if(e.dataset.h!==neu){e.dataset.h=neu;e.innerHTML=neu}
  }
  function sichere(){
    if(!dSeite?.d)return;clearTimeout(dSeite.uhr);const t=dSeite.h.querySelector('.nb-eigen'),d=D.ding(dSeite.id);if(!t||!d)return;const w=t.value.trim();if(w===d.worte)return;
    if(d.art==='marke')V.marke({...d.m,kommentar:w});else if(d.art!=='gedanke'||w)V.eintrag({...d.e,inhalt:w});
  }
  // Von einem anderen Gerät oder von Sofia kam etwas dazu: Was man gerade schreibt, bleibt.
  function dingFrisch(){
    if(!dSeite?.h.isConnected)return;const d=D.ding(dSeite.id);if(!d||d.art==='skizze'&&dSeite.d?.z.updated_at!==d.z.updated_at)return ding(dSeite.h,dSeite.id);dSeite.d=d;gesehen();const a=dSeite.h.querySelector('[data-seine]');if(a&&!dSeite.h.querySelector('.nb-menue')){const neu=themenVon(d);if(a.outerHTML!==neu)a.outerHTML=neu}
    const t=dSeite.h.querySelector('.nb-eigen');if(t&&document.activeElement!==t&&t.value.trim()!==d.worte){t.value=d.worte;t.oninput?.();clearTimeout(dSeite.uhr)}
  }
  // Blättern wie in einem Heft: mit den Pfeiltasten oder mit dem Finger auf dem Bild. Zurück geht es trotzdem dorthin, wo man hineinging.
  function blaettere(n){const d=dSeite?.h.isConnected&&dSeite.d;if(!d)return;const l=folge.includes(d.id)?folge:D.liste().filter(x=>x.art!=='marke').map(x=>x.id);for(let i=l.indexOf(d.id)+n;i>=0&&i<l.length;i+=n)if(D.ding(l[i]))return N.geh({ansicht:'buch',ding:l[i],ersetzen:true})}
  addEventListener('keydown',e=>{if(!/^Arrow(Left|Right)$/.test(e.key)||e.metaKey||e.ctrlKey||e.altKey||!dSeite?.h.isConnected||document.querySelector('dialog[open],.sz-tisch')||e.target.closest?.('input,textarea,select,.assistant-panel'))return;e.preventDefault();blaettere(e.key==='ArrowLeft'?-1:1)});
  let wisch=null;addEventListener('touchstart',e=>{const g=e.target.closest?.('[data-gross]');wisch=g&&e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null},{passive:true});
  addEventListener('touchend',e=>{if(!wisch||e.touches.length)return;const dx=e.changedTouches[0].clientX-wisch.x,dy=e.changedTouches[0].clientY-wisch.y;wisch=null;if(Math.abs(dx)>56&&Math.abs(dy)<Math.abs(dx)*.6)blaettere(dx>0?-1:1)},{passive:true});
  function gross(d){const q=N.dialog('<img alt="'+esc(D.titel(d))+'" src="'+esc(D.quelle(d,true))+'"><button type="button" class="nb-zeichen" data-nein aria-label="Schließen">'+I.zu+'</button>');q.classList.add('nb-ganzgross');q.querySelector('img').onclick=()=>q.close()}
  function zuordnen(k,d){
    const drin=new Set(D.themenVon(d.id).map(t=>t.id)),l=D.themenListe().filter(t=>!drin.has(t.id));if(!l.length)return themaDialog(null,d);
    N.aufklappen(k,l.slice(0,40).map(t=>'<button type="button" role="menuitem" data-m="'+t.id+'">'+esc(t.name)+'</button>').join('')+'<button type="button" role="menuitem" class="neu" data-m="neu">Neues Thema …</button>',async m=>{if(m==='neu')return themaDialog(null,d);try{await V.flush();await D.setze(m,d,false);dingFrisch()}catch(e){console.warn('Thema',e?.message);N.melde('Das ging nicht. Bitte noch einmal.')}});
  }
  function weg(d){const h=dSeite;dSeite=null;clearTimeout(h?.uhr);D.weg(d);N.zurueck({ansicht:'buch'},()=>N.melde(d.art==='skizze'?'Liegt im Archiv des Skizzenbuchs.':'Entfernt.',()=>{D.dochNicht(d.id);N.male()}))}

  // ---------- Antippen ----------
  function klick(e){
    const neuesFenster=e.metaKey||e.ctrlKey||e.shiftKey,a=e.target.closest('a[href]');if(a?.target==='_blank')return;const b=e.target.closest('button'),x=b?.dataset||{};
    if(x.raus){e.preventDefault();const d=D.ding(x.raus),t=thema;void D.setze(t,d,true).then(()=>{zeichne();N.melde('Nicht mehr in diesem Thema.',()=>void D.setze(t,d,false).then(zeichne))},()=>N.melde('Das ging nicht. Bitte noch einmal.'));return}
    if(x.art){art=x.art;tage=30;return zeichne()}if(x.nochmal)return D.bildNochmal(x.nochmal);if(x.verwerfen)return D.bildVerwerfen(x.verwerfen);if('ordnen' in x)return void D.ordne().then(r=>{if(r&&!r.neu&&!r.dazu)N.melde('Noch wiederholt sich nichts. Mit mehr im Buch geht es besser.')});
    if('themaNeu' in x)return themaDialog();if('zuThemen' in x)return N.geh({ansicht:'themen'});if('zumBuch' in x)return N.geh({ansicht:'buch'});if('zurueck' in x)return N.zurueck({ansicht:'buch'});if('genug' in x){nimmt=false;return zeichne()}if('weitere' in x)return void suchtDazu(thema);
    if('themenMehr' in x){const t=D.themenListe().find(y=>y.id===thema)||{...D.themen.get(thema),dinge:[]};return void themenMenue(b,t)}
    const d=dSeite?.h.isConnected?D.ding(dSeite.id):null;
    if('mitSofia' in x){sichere();return N.sofia.zeige(true)}if('zuordnen' in x)return zuordnen(b,d);if(x.ohne){const t=x.ohne;return void D.setze(t,d,true).then(()=>{dingFrisch();N.melde('Nicht mehr in diesem Thema.',()=>void D.setze(t,d,false).then(dingFrisch))},()=>N.melde('Das ging nicht. Bitte noch einmal.'))}
    if('weiterzeichnen' in x||'gross' in x&&d?.art==='skizze')return void skizziere(d.id);if('gross' in x)return gross(d);if('imText' in x)return N.geh({text:d.m.text_id,marke:d.id});
    if('dingMehr' in x)return N.aufklappen(b,(d.art==='bild'&&d.g?'<button type="button" role="menuitem" data-m="sehen">Noch einmal ansehen lassen</button>':'')+'<button type="button" role="menuitem" class="rot" data-m="weg">'+(d.art==='skizze'?'Ins Archiv legen':'Entfernen')+'</button>',m=>{if(m==='weg')weg(d);if(m==='sehen')void D.sieh(d.id,{neu:true}).then(gesehen)});
    const th=e.target.closest('[data-thema]')?.dataset.thema;if(th){if(neuesFenster&&a)return;e.preventDefault();return N.geh({ansicht:'themen',thema:th})}
    const k=e.target.closest('[data-ding]');if(k&&k!==dSeite?.h&&(!b||b.contains(k)||k===b)){if(neuesFenster&&a||getSelection()?.toString())return;const z=D.ding(k.dataset.ding);if(!z)return;e.preventDefault();auf(z,{seite:'seite' in k.dataset})}
  }
  let breite=innerWidth,uhrB=0;addEventListener('resize',()=>{if(innerWidth===breite)return;breite=innerWidth;clearTimeout(uhrB);uhrB=setTimeout(()=>zeichne(),150)});
  return {buch,themen,eines,ding,nimm,notiere,dateien,skizziere,sichere,frisch(){if(dSeite?.h.isConnected)dingFrisch();else zeichne()},get jetzt(){const d=dSeite?.h.isConnected?D.ding(dSeite.id):null;if(d)return {ding:d.id,titel:d.art==='marke'?'dieser Stelle':D.titel(d),art:d.art,bild:D.quelle(d)};const t=host?.isConnected&&thema?D.themen.get(thema):null;return t?{thema_id:t.id,titel:t.name}:null},verlasse(){sichere();wache?.disconnect();dSeite=null;host=null;thema=null;nimmt=false}};
}
window.TBA_NOTIZBUCH_BUCH=Object.freeze({neu,istBild});
})();
