/* TBA Office · Notizbuch, Sofia (02.01.2027, Claude; Gari: «que tenga su propio asistente con el que puedo hablar al respecto»): das Gespräch zum Text, zu einem Bild,
   einem Thema oder zum ganzen Buch, im gemeinsamen Fenster der Assistenten (assistant-window.js). Sie kennt, was man vor sich hat, und das Buch; ihre Verweise führen an
   die Stelle oder zum Ding. Bittet man sie, ordnet sie auch: Was sie getan hat, steht unter ihrer Antwort.
   Gespräche liegen unter der Person (office_notizbuch_gespraeche); die Antwort schreibt der Server hinein, auch wenn hier inzwischen das Fenster zu ist. Gesprochenes
   wird nur geschrieben, nicht aufbewahrt. N kommt von notizbuch.js. */
(()=>{
'use strict';
const K=window.TBA_NOTIZBUCH_KERN,{esc}=K,{el}=window.TBA_NOTIZBUCH_LESEN,s=v=>v===undefined||v===null?'':String(v);
const FEHLER={ai_quota_exhausted:'Das Guthaben der KI ist aufgebraucht. Lesen und markieren geht wie immer.',ai_not_configured:'Sofia ist im Office noch nicht eingerichtet.',no_access:'Das gibt es nicht mehr, oder es gehört jemand anderem.',message_too_long:'Das ist zu lang für eine Frage. Bitte kürzer.',ai_timeout_or_network:'Das hat zu lange gedauert. Bitte noch einmal.',ai_request_not_allowed:'Dafür ist keine Anfrage möglich.'};
// Womit man anfangen kann, in der Sprache, in der jemand gerade liest: Sofia antwortet in der Sprache der Frage.
const WOMIT={de:{text:['Worum geht es hier eigentlich?','Was spricht dagegen?','Was hieße das für einen Grundriss?'],stelle:['Was ist hier gemeint?','Was spricht dagegen?','Gilt das heute noch?'],frei:['Was beschäftigt mich gerade?','Was verbindet, was ich gesammelt habe?','Welcher Text widerspricht mir?'],bild:['Was trägt diesen Raum?','Woher kommt hier das Licht?','Was in meinem Buch gehört dazu?'],skizze:['Was fällt dir daran auf?','Was fehlt hier noch?','Was in meinem Buch gehört dazu?'],ding:['Was spricht dagegen?','Was in meinem Buch gehört dazu?'],thema:['Was haben diese Dinge gemeinsam?','Wo widersprechen sie sich?','Was gehört noch dazu?'],kurz:'Fass mir den Text kurz zusammen, und sag, welche Absätze ich selbst lesen sollte.'},
  es:{text:['¿De qué trata esto en realidad?','¿Qué se puede objetar?','¿Qué significaría para una planta?'],stelle:['¿Qué quiere decir aquí?','¿Qué se puede objetar?','¿Sigue valiendo hoy?'],frei:['¿Qué me ocupa últimamente?','¿Qué une lo que he reunido?','¿Qué texto me contradice?'],bild:['¿Qué sostiene este espacio?','¿De dónde viene aquí la luz?','¿Qué más de mi libreta va con esto?'],skizze:['¿Qué te llama la atención?','¿Qué falta aquí?','¿Qué más de mi libreta va con esto?'],ding:['¿Qué se puede objetar?','¿Qué más de mi libreta va con esto?'],thema:['¿Qué tienen en común estas cosas?','¿Dónde se contradicen?','¿Qué más pertenece aquí?'],kurz:'Resúmeme el texto en pocas líneas y dime qué párrafos conviene leer enteros.'},
  en:{text:['What is this really about?','What speaks against it?','What would it mean for a floor plan?'],stelle:['What is meant here?','What speaks against it?','Does it still hold today?'],frei:['What is on my mind lately?','What connects the things I collected?','Which text contradicts me?'],bild:['What holds this space together?','Where does the light come from?','What else in my notebook belongs to this?'],skizze:['What strikes you about it?','What is still missing here?','What else in my notebook belongs to this?'],ding:['What speaks against it?','What else in my notebook belongs to this?'],thema:['What do these things share?','Where do they contradict each other?','What else belongs here?'],kurz:'Sum up the text briefly and tell me which paragraphs to read myself.'}};

function neu(N){
  const {V,I}=N;let offen=false,g=null,stelle=null,laeuft=null,l=[],aufnahme=null,uhr=0,geladen='\u0000',bild=0,holt=0;
  const aside=el('<aside id="nbSofia" class="assistant-panel ns" aria-label="Sofia"><div class="assistant-head"><button type="button" class="assistant-toggle" aria-expanded="false" aria-controls="nsBody">▸ Sofia</button>'+
    '<button type="button" class="assistant-window-action" data-ns="neu" aria-label="Neues Gespräch" title="Neues Gespräch">'+I.plus+'</button><button type="button" class="assistant-window-action" data-weit aria-label="Fenster vergrößern" title="Fenster vergrößern">⤢</button><button type="button" class="assistant-window-action" data-ns="zu" aria-label="Schließen" title="Schließen">×</button></div>'+
    '<div class="assistant-body" id="nsBody" hidden><p class="ns-wozu" data-wozu></p><div class="ns-strom" data-strom role="log" aria-live="polite"></div>'+
    '<form class="ns-form"><div class="ns-stelle" data-stelle hidden></div><div class="ns-zeile"><textarea rows="1" maxlength="4000" aria-label="Nachricht an Sofia" placeholder="Nachricht an Sofia"></textarea><button type="button" class="ns-mikro" data-ns="sprich" aria-label="Sprechen" title="Sprechen">'+I.mikro+'</button><button type="submit" class="ns-los" aria-label="Senden" title="Senden">'+I.pfeil+'</button></div></form></div></aside>');
  document.body.append(aside);const q=x=>aside.querySelector(x),strom=q('[data-strom]'),feld=q('textarea'),form=q('form'),schmal=()=>matchMedia('(max-width:600px)').matches;
  q('[data-ns="sprich"]').hidden=!(navigator.mediaDevices?.getUserMedia&&window.MediaRecorder);
  const fenster=window.TBA_ASSISTANT_WINDOW.mount(aside,{key:'notizbuch',titel:'Sofia',toggle:q('.assistant-toggle'),wide:q('[data-weit]'),body:q('#nsBody'),onToggle:()=>zeige(!offen)});
  const text=()=>N.jetzt(),im=()=>N.im(),schluessel=x=>x?.text_id?'t:'+x.text_id:x?.ding?'d:'+x.ding:x?.thema_id?'h:'+x.thema_id:'',hier=()=>{const t=text(),x=im();return schluessel(t?{text_id:t.id}:x)},worum=()=>{const t=text(),x=im();return t?{text_id:t.id}:x?.ding?{ding:x.ding}:x?.thema_id?{thema_id:x.thema_id}:{}},womit=()=>WOMIT[text()?.sprache||V.sprache]||WOMIT[V.sprache]||WOMIT.de,hoehe=()=>{feld.style.height='';if(feld.value)feld.style.height=Math.min(170,Math.max(44,feld.scrollHeight+2))+'px'};
  function zeige(ja){offen=ja;fenster.zeige(ja);document.documentElement.classList.toggle('sofia-offen',ja);if(ja){void hole();male();if(!grob())setTimeout(()=>feld.focus(),0)}else if(aufnahme)aufnahme.stop()}
  const grob=()=>matchMedia('(pointer:coarse)').matches;

  // ---------- Welches Gespräch ----------
  // Zu einem Text geht das letzte weiter; «Neues Gespräch» beginnt ein anderes.
  let ladend=null;const von=x=>({id:x.id,text_id:x.text_id||null,ding:x.ding||null,thema_id:x.thema_id||null});
  function hole(){const t=hier();if(laeuft||geladen===t)return ladend;geladen=t;g=null;l=[];male();return ladend=letztes(t,++holt)}
  async function letztes(t,nr){
    try{const da=(await V.gespraeche()).find(x=>schluessel(x)===t);if(nr!==holt)return;if(da){const m=await V.nachrichten(da.id);if(nr!==holt)return;g=von(da);l=m}}catch(e){console.warn('Gespräch',e?.message);if(nr===holt)geladen='\u0000'}
    male();ganzNachUnten();
  }
  async function oeffne(id){
    if(laeuft)return;const nr=++holt;try{const da=(await V.gespraeche()).find(x=>x.id===id),m=da?await V.nachrichten(id):[];if(nr!==holt||!da)return;g=von(da);l=m;stelle=null;geladen=hier();if(!offen)zeige(true);male();ganzNachUnten()}catch(e){console.warn('Gespräch',e?.message);N.melde('Das Gespräch ist gerade nicht erreichbar.')}
  }
  function neues(){if(laeuft)return;holt++;g=null;l=[];geladen=hier();stelle=null;male();feld.focus()}

  // ---------- Zeigen ----------
  const nachricht=m=>m.wer==='ich'?'<div class="ns-ich">'+(m.dazu?.zitat?'<blockquote>'+esc(s(m.dazu.zitat).slice(0,260))+(s(m.dazu.zitat).length>260?' …':'')+'</blockquote>':'')+esc(m.inhalt)+'</div>'
    :'<div class="ns-sie'+(m.fehler?' fehler':'')+'">'+(m.fehler?'<p>'+esc(m.fehler)+(m.nochmal?' <button type="button" class="btn-link" data-ns="nochmal">Noch einmal</button>':'')+'</p>':antwort(m.inhalt))+getan(m.dazu?.getan)+
      (m.dazu?.quellen?.length?'<p class="ns-quellen">'+m.dazu.quellen.map(x=>'<a href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">'+esc(x.titel)+'</a>').join('')+'</p>':'')+(m.dazu?.unvollstaendig?'<p class="meta">Hier bricht die Antwort ab.</p>':'')+'</div>';
  // Verweise führen nur, wo der Text, um den es geht, auch offen ist.
  const dingAn=k=>{const d=N.D?.ding(k);return d?{titel:N.D.titel(d),...(d.art==='bild'||d.art==='skizze'?{bild:N.D.quelle(d)}:{})}:null},antwort=t=>K.antwortHtml(t,anzahl(),dingAn);
  // Was sie im Buch getan hat, zum Antippen
  const getan=l=>!l?.length?'':'<p class="ns-getan">'+l.map(x=>x.art==='thema'?'<button type="button" data-zu-thema="'+esc(x.id)+'">'+I.haken+'<span>'+(x.neu?'Neues Thema':'Thema')+' «'+esc(x.name)+'»<small>'+x.dinge+' '+(x.dinge===1?'Ding':'Dinge')+'</small></span></button>':'<button type="button" data-ding="'+esc(x.id)+'">'+I.haken+'<span>In Ihrem Buch notiert</span></button>').join('')+'</p>';
  // Die Bilder, von denen sie spricht, holt das Buch nach; dann stehen sie klein im Satz.
  const geholt=new Set();function holeBilder(){if(!N.D)return;const d=[...new Set(l.filter(m=>m.wer==='sofia').flatMap(m=>K.dingbezuege(m.inhalt)))].map(k=>N.D.ding(k)).filter(d=>d&&(d.art==='bild'||d.art==='skizze')&&!geholt.has(d.id)&&!N.D.quelle(d));if(!d.length)return;for(const x of d)geholt.add(x.id);void N.D.bereite(d).then(()=>{if(offen)male()}).catch(()=>{})}
  const anzahl=()=>{const t=text();return t&&(!g||s(g.text_id)===t.id||!schluessel(g))?t.anzahl:V.inhalte.get(s(g?.text_id))?.bloecke.length||(g?.text_id?1e5:0)};
  // Worum es geht, steht oben, mit dem Bild.
  function kopf(){
    const t=text(),x=im(),fremd=g&&schluessel(g)!==hier(),gt=fremd?g.text_id?V.kopf(V.texte.get(g.text_id))||V.inhalte.get(g.text_id):g.ding?(d=>d&&{titel:N.D.titel(d)})(N.D.ding(g.ding)):g.thema_id?(h=>h&&{titel:h.name})(N.D.themen.get(g.thema_id)):null:t||x,klein=fremd?'':s(x?.bild),w=q('[data-wozu]');
    w.innerHTML=(klein?'<img src="'+esc(klein)+'" alt="">':'')+'<span>'+esc(gt?gt.titel==='dieser Stelle'?'Zu dieser Stelle':'Zu «'+s(gt.titel).replace(/^«|»$/g,'')+'»':'Zu Ihrem Notizbuch')+'</span>';
  }
  function male(){
    if(!offen)return;const t=text(),x=im();kopf();
    strom.innerHTML=l.map(nachricht).join('')+(laeuft&&!laeuft.antwort?'<div class="ns-sie denkt" role="status"><span class="ns-punkte" aria-hidden="true"><i></i><i></i><i></i></span><span>'+(laeuft.sucht?'Sofia sieht im Netz nach …':'Sofia liest …')+'</span></div>':'')+(laeuft?.antwort?'<div class="ns-sie" data-laeuft>'+antwort(laeuft.antwort)+'</div>':'')+
      (l.length||laeuft?'':'<div class="ns-leer"><p>'+(t?'Frag, was du willst: was gemeint ist, was dagegen spricht, was daraus für ein Haus folgt. Sofia kennt den Text, deine Markierungen und deine Kommentare.':x?.ding?x.bild||x.art==='bild'?'Sofia sieht dasselbe Bild wie du und kennt, was sonst in deinem Buch liegt.':'Sofia kennt das hier und was sonst in deinem Buch liegt.':x?'Sofia kennt, was in diesem Thema liegt, und dein ganzes Buch.':'Sofia kennt dein Buch: Bilder, Skizzen, Gedanken und was du markiert hast. Sie ordnet auch: «Leg alles über Treppen zusammen.»')+'</p>'+womit()[stelle?'stelle':t?'text':x?.ding?x.art==='bild'||x.art==='skizze'?x.art:'ding':x?'thema':'frei'].map(x=>'<button type="button" data-womit="'+esc(x)+'">'+esc(x)+'</button>').join('')+'</div>');
    const st=q('[data-stelle]');st.hidden=!stelle;st.innerHTML=stelle?'<span>'+esc(s(stelle.zitat).slice(0,180))+(s(stelle.zitat).length>180?' …':'')+'</span><button type="button" data-ns="ohne" aria-label="Ohne diese Stelle">×</button>':'';
    q('.ns-los').disabled=!!laeuft;const mik=q('[data-ns="sprich"]');mik.classList.toggle('an',!!aufnahme);mik.setAttribute('aria-label',aufnahme?'Fertig':'Sprechen');mik.innerHTML=aufnahme?I.halt:I.mikro;holeBilder();
  }
  const unten=()=>strom.scrollHeight-strom.scrollTop-strom.clientHeight<90,ganzNachUnten=()=>{strom.scrollTop=strom.scrollHeight};
  // Während sie schreibt, ändert sich nur ihre letzte Antwort.
  function weiter(){if(bild)return;bild=requestAnimationFrame(()=>{bild=0;const e=strom.querySelector('[data-laeuft]'),u=unten();if(!e||!laeuft)male();else e.innerHTML=antwort(laeuft.antwort);if(u)ganzNachUnten()})}

  // ---------- Fragen ----------
  async function sende(roh,{kennung=V.neueId(),wiederholt=null}={}){
    const frage=s(roh).trim();if(!frage||laeuft)return;const t=text(),d=wiederholt?wiederholt.dazu:stelle&&t?{stellen:stelle.stellen,zitat:stelle.zitat}:null;holt++;if(!g)g=von({id:V.neueId(),...worum()});geladen=hier();
    l=l.filter(m=>!m.fehler);if(!wiederholt){l.push({wer:'ich',inhalt:frage,dazu:d,kennung});feld.value='';hoehe();stelle=null}
    const unser=g,lauf=laeuft={antwort:'',sucht:false,kennung};male();ganzNachUnten();let ende=null,fehler='';
    try{
      const r=await V.rufe({action:'frage',gespraech_id:unser.id,kennung,text_id:unser.text_id,ding:unser.ding,thema_id:unser.thema_id,sprache:t&&t.id===unser.text_id?t.sprache:null,absatz:t&&t.id===unser.text_id?t.absatz():0,stelle:d,frage});
      if(!r.ok||!r.body){let k='';try{k=(await r.json()).error||''}catch{}throw Object.assign(Error(k),{klar:FEHLER[k]||'Das kam nicht an. Bitte noch einmal.'})}
      await V.lies(r,e=>{if(e.t){lauf.antwort+=e.t;weiter()}if(e.sucht&&!lauf.antwort){lauf.sucht=true;male()}if(e.getan)(lauf.getan??=[]).push(e.getan);if(e.ende)ende=e.ende;if(e.fehler)fehler=FEHLER[e.fehler]||'Sofia ist gerade nicht erreichbar. Bitte noch einmal.'});
      if(!ende&&!fehler)throw Error('abgerissen');
    }catch(e){if(e.klar)fehler=e.klar;else{console.warn('Sofia',e?.message);if(!await nachsehen(unser,kennung,lauf))fehler='Die Verbindung war weg.'}}
    if(laeuft===lauf)laeuft=null;if(lauf.getan?.length||lauf.fertig?.some(m=>m.kennung===kennung&&m.dazu?.getan))N.geordnet();if(g!==unser)return male();
    if(lauf.fertig)l=lauf.fertig;else{if(lauf.antwort)l.push({wer:'sofia',inhalt:lauf.antwort,kennung,dazu:{...(ende?.quellen?.length?{quellen:ende.quellen}:{}),...(lauf.getan?.length?{getan:lauf.getan}:{}),...(ende?.ganz===false||!ende?{unvollstaendig:true}:{})}});if(fehler&&!lauf.antwort)l.push({wer:'sofia',fehler,nochmal:{frage,kennung,dazu:d}})}
    const u=unten();male();if(u)ganzNachUnten();N.gesprochen?.();
  }
  // Das Telefon war weg, der Server hat weitergeschrieben: Steht die Antwort schon im Gespräch, kommt sie von dort.
  async function nachsehen(unser,kennung,lauf){
    for(const p of [1500,4000,9000,15000]){await new Promise(ok=>setTimeout(ok,p));if(g!==unser)return true;try{const m=await V.nachrichten(unser.id);if(m.some(x=>x.wer==='sofia'&&x.kennung===kennung)){lauf.fertig=m;return true}}catch{}}
    return false;
  }

  // ---------- Sprechen ----------
  async function sprich(){
    if(aufnahme){aufnahme.stop();return}let ton;try{ton=await navigator.mediaDevices.getUserMedia({audio:true})}catch{return N.melde('Das Mikrofon ist nicht freigegeben. Tippen geht auch.')}
    const typ=['audio/webm;codecs=opus','audio/mp4','audio/webm'].find(t=>MediaRecorder.isTypeSupported(t))||'',r=new MediaRecorder(ton,typ?{mimeType:typ,audioBitsPerSecond:32000}:{}),teile=[];r.ondataavailable=e=>{if(e.data.size)teile.push(e.data)};aufnahme=r;male();clearTimeout(uhr);uhr=setTimeout(()=>{if(r.state==='recording')r.stop()},180000);
    await new Promise(ok=>{r.onstop=ok;r.start(500)});clearTimeout(uhr);ton.getTracks().forEach(t=>t.stop());aufnahme=null;male();const blob=new Blob(teile,{type:r.mimeType||'audio/webm'});if(blob.size<800)return N.melde('Es war nichts zu hören.');
    feld.placeholder='Wird geschrieben …';
    try{const t=await N.schreibe(blob);if(!t)throw Error('Es war nichts zu hören.');feld.value=[feld.value.trim(),t].filter(Boolean).join(' ').slice(0,4000);hoehe();if(!grob())feld.focus()}catch(e){N.melde(e?.message||'Das Gesprochene kam nicht an. Bitte noch einmal.')}finally{feld.placeholder='Nachricht an Sofia'}
  }

  form.addEventListener('submit',e=>{e.preventDefault();void sende(feld.value)});feld.addEventListener('input',hoehe);
  feld.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!grob()){e.preventDefault();void sende(feld.value)}});
  aside.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.isComposing){e.stopPropagation();zeige(false)}});
  aside.addEventListener('click',e=>{
    const b=e.target.closest('.nb-bezug');if(b){if(schmal())zeige(false);return N.stelle(g?.text_id||text()?.id,+b.dataset.absatz)}
    const d=e.target.closest('[data-ding]'),h=e.target.closest('[data-zu-thema]');if(d){const x=N.D.ding(d.dataset.ding);if(!x)return;if(schmal())zeige(false);return N.geh(x.art==='marke'&&x.t?{text:x.m.text_id,marke:x.id}:{ansicht:'buch',ding:x.id})}if(h){if(!N.D.themen.has(h.dataset.zuThema))return N.melde('Dieses Thema gibt es nicht mehr.');if(schmal())zeige(false);return N.geh({ansicht:'themen',thema:h.dataset.zuThema})}
    const w=e.target.closest('[data-womit]');if(w)return void sende(w.dataset.womit);const t=e.target.closest('[data-ns]')?.dataset.ns;if(!t)return;
    if(t==='zu')zeige(false);if(t==='neu')neues();if(t==='ohne'){stelle=null;male();feld.focus()}if(t==='sprich')void sprich();if(t==='nochmal'){const m=l.find(x=>x.nochmal)?.nochmal;if(m)void sende(m.frage,{kennung:m.kennung,wiederholt:m})}
  });
  return {zeige,oeffne,neues,get offen(){return offen},
    frage(x){stelle=x;if(!offen)zeige(true);else{void hole();male()}hoehe();setTimeout(()=>feld.focus(),grob()?60:0)},
    async zusammenfassen(){const f=womit().kurz;stelle=null;if(!offen)zeige(true);await hole();if(text())void sende(f)},
    // Ein anderer Text ist offen: Dann geht es um ihn.
    gewechselt(){stelle=null;if(g&&schluessel(g)===hier()){geladen=hier();return male()}if(laeuft)return;geladen='\u0000';if(offen)void hole()},
    // Ein Bild hat jetzt einen Namen, ein Thema heißt anders: Oben steht es gleich richtig.
    frisch(){if(offen){kopf();holeBilder()}},
    weg(id){if(g?.id!==id)return;holt++;g=null;l=[];male()}};
}
window.TBA_NOTIZBUCH_SOFIA=Object.freeze({neu});
})();
