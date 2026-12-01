// TBA Office · Nachrichten (30.11.2026, Claude, auf Wunsch von Gari: «Sí, empieza por los avisos para todos y el chat, con
// Bernried como piloto. El chat que funcione como Slack o Teams, como tú prefieras»). Wie Slack: links die Chats (je
// Projekt einer für das Team, dazu Direktnachrichten), rechts das Gespräch, Antworten im Faden daneben, @Erwähnungen,
// Dateien landen im Desktop des Projekts (Ordner «Aus dem Chat»). Ohne «gesehen» und ohne «online». Jede Nachricht lässt
// sich dem eigenen Assistenten geben («An Samantha»): er macht daraus eine Aufgabe, eine Entscheidung oder einen Beitrag
// zum Wissen, wie immer als Vorschlag. Neue Nachrichten kommen über Realtime; ohne Realtime fragt die Seite alle vier
// Sekunden nach, solange sie offen ist. Gelesen wird, was offen und sichtbar ist; wartende Mitteilungen fallen dann weg.
// Geschrieben wird nur über die Funktionen der Datenbank (office_chat_*), gelesen mit den Rechten der Person.
(()=>{
  'use strict';
  const K=window.TBA_OFFICE_NACHRICHTEN_KERN;
  if(!K)return;
  const sb=()=>window.MINDS_SUPABASE;
  const esc=K.esc;
  const KI=t=>{try{if(typeof window.MINDS_ASSISTANT_TEXT==='function')return String(window.MINDS_ASSISTANT_TEXT(t))}catch{}
    return String(t).replace(/\{(name|Wer|wer|wem|wen)\}/g,(_,k)=>({name:'KI-Assistent',Wer:'Der KI-Assistent',wer:'der KI-Assistent',wem:'dem KI-Assistenten',wen:'den KI-Assistenten'})[k])};
  const SPALTEN='id,chat_id,user_id,text,antwort_auf,erwaehnt,dateien,antworten,letzte_antwort_am,created_at,bearbeitet_am,geloescht_am';
  const SEITE=50;
  const MAX_DATEI=50*1024*1024;
  const MITTEILUNGEN_TEXT={alle:'Alle Nachrichten',erwaehnungen:'Nur @Erwähnungen',aus:'Keine Mitteilungen'};

  let ich=null,moeglich=null,chats=[],aktiv=null,fadenWurzel=null,gelesenBeimOeffnen=null;
  const verlauf=new Map(),mehr=new Map(),faeden=new Map();
  const gewaehlt={haupt:new Set(),faden:new Set()};
  // Anhänge warten bis zum Senden (01.12.2026): Büroklammer oder Strg+V, mit Vorschau. Erst «Senden» lädt sie in den
  // Desktop des Projekts und schickt sie zusammen mit dem Text.
  const wartend={haupt:[],faden:[]},vorschauUrls=new Map();
  let laedtAnhaenge=false;
  let realtime=null,realtimeOk=false,takt=null,lesenTakt=null,gebaut=false,gestartet=false;

  const offenUndSichtbar=()=>document.body.dataset.section==='nachrichten'&&document.visibilityState==='visible';
  const chatVon=id=>chats.find(c=>c.id===id)||null;
  const mitglieder=id=>(chatVon(id)?.mitglieder||[]).map(m=>({user_id:m.user_id,name:m.name||'Ohne Namen'}));
  const namen=()=>{const o={};for(const c of chats)for(const m of c.mitglieder||[])o[m.user_id]=m.name||'Ohne Namen';return o};
  const nameVon=uid=>uid===ich?'Du':(namen()[uid]||'Ehemaliges Mitglied');
  const host=()=>document.getElementById('officeNachrichten');
  const $=(sel,root=host())=>root?.querySelector(sel)||null;

  function meldung(text){
    const el=$('[data-nn-meldung]');
    if(!el)return;
    el.textContent=text||'';
    el.hidden=!text;
    if(text)setTimeout(()=>{if(el.textContent===text){el.textContent='';el.hidden=true}},6000);
  }

  // ── Daten ──────────────────────────────────────────────────────────────────────────────────────────────────────
  async function ladeUebersicht(){
    const {data,error}=await sb().rpc('office_chat_uebersicht');
    if(error)return false;
    chats=Array.isArray(data)?data:[];
    navAktualisieren();
    if(gebaut)listeZeichnen();
    return true;
  }
  async function ladeMoeglich(){
    const {data,error}=await sb().rpc('office_chat_moeglich');
    moeglich=error?null:(data||null);
  }
  async function ladeNeueste(id){
    const {data,error}=await sb().from('office_chat_nachrichten').select(SPALTEN).eq('chat_id',id).is('antwort_auf',null)
      .order('created_at',{ascending:false}).limit(SEITE);
    if(error)return;
    const neu=(data||[]).slice().reverse();
    if(!verlauf.has(id))mehr.set(id,(data||[]).length>=SEITE);
    verlauf.set(id,K.zusammen(verlauf.get(id),neu));
  }
  async function ladeAeltere(id){
    const alt=verlauf.get(id)||[];
    if(!alt.length)return;
    const {data,error}=await sb().from('office_chat_nachrichten').select(SPALTEN).eq('chat_id',id).is('antwort_auf',null)
      .lt('created_at',alt[0].created_at).order('created_at',{ascending:false}).limit(SEITE);
    if(error)return;
    mehr.set(id,(data||[]).length>=SEITE);
    verlauf.set(id,K.zusammen(alt,(data||[]).slice().reverse()));
  }
  async function ladeFaden(wurzel){
    const {data,error}=await sb().from('office_chat_nachrichten').select(SPALTEN).eq('antwort_auf',wurzel).order('created_at',{ascending:true});
    if(!error)faeden.set(wurzel,K.zusammen(faeden.get(wurzel),data||[]));
  }
  async function ladeEine(id){
    const {data}=await sb().from('office_chat_nachrichten').select(SPALTEN).eq('id',id).limit(1);
    return Array.isArray(data)?data[0]||null:data||null;
  }

  // Eine neue oder geänderte Nachricht (Realtime, Senden oder Nachfragen).
  async function eingang(n){
    if(!n?.id||!n.chat_id)return;
    if(n.antwort_auf){
      faeden.set(n.antwort_auf,K.zusammen(faeden.get(n.antwort_auf),[n]));
      if(verlauf.has(n.chat_id)){
        const wurzel=await ladeEine(n.antwort_auf);
        if(wurzel)verlauf.set(n.chat_id,K.zusammen(verlauf.get(n.chat_id),[wurzel]));
      }
    }else if(verlauf.has(n.chat_id)){
      verlauf.set(n.chat_id,K.zusammen(verlauf.get(n.chat_id),[n]));
    }
    if(n.chat_id===aktiv&&offenUndSichtbar()){
      verlaufZeichnen();
      if(fadenWurzel&&(n.antwort_auf===fadenWurzel||n.id===fadenWurzel))fadenZeichnen();
      if(n.user_id!==ich)gelesenBald(true);
    }
    uebersichtBald();
  }
  let uebersichtTakt=null;
  function uebersichtBald(){clearTimeout(uebersichtTakt);uebersichtTakt=setTimeout(()=>void ladeUebersicht(),700)}

  function gelesenBald(immer=false){
    clearTimeout(lesenTakt);
    lesenTakt=setTimeout(async()=>{
      if(!aktiv||!offenUndSichtbar())return;
      const c=chatVon(aktiv);
      if(c&&!c.ungelesen&&!immer)return;
      const {error}=await sb().rpc('office_chat_gelesen',{p_chat:aktiv});
      if(!error&&c){c.ungelesen=0;c.erwaehnt=0;navAktualisieren();listeZeichnen()}
    },1200);
  }

  // ── Realtime und Nachfragen ───────────────────────────────────────────────────────────────────────────────────
  function realtimeStarten(){
    if(realtime||typeof sb()?.channel!=='function')return;
    try{
      realtime=sb().channel('office-nachrichten')
        .on('postgres_changes',{event:'*',schema:'public',table:'office_chat_nachrichten'},p=>{void eingang(p?.new)})
        .subscribe(status=>{realtimeOk=status==='SUBSCRIBED';planen()});
    }catch{realtime=null;realtimeOk=false}
  }
  function planen(){
    clearTimeout(takt);
    const offen=offenUndSichtbar();
    const ms=offen?(realtimeOk?30000:4000):(document.visibilityState==='visible'?60000:300000);
    takt=setTimeout(async()=>{
      try{
        await ladeUebersicht();
        if(offenUndSichtbar()&&aktiv&&chatVon(aktiv)?.ungelesen)gelesenBald();
        if(offenUndSichtbar()&&aktiv){
          const vorher=JSON.stringify(verlauf.get(aktiv)||[]);
          await ladeNeueste(aktiv);
          if(fadenWurzel)await ladeFaden(fadenWurzel);
          if(JSON.stringify(verlauf.get(aktiv)||[])!==vorher){verlaufZeichnen();gelesenBald()}
          if(fadenWurzel)fadenZeichnen();
        }
      }catch{}finally{planen()}
    },ms);
  }

  // ── Navigation (Seitenleiste, untere Leiste, Menü) ─────────────────────────────────────────────────────────────
  function navAktualisieren(){
    const darf=chats.length>0||!!moeglich?.nutzer||!!(moeglich?.projekte||[]).length;
    document.querySelectorAll('[data-nav="nachrichten"],[data-office-nachrichten]').forEach(el=>{el.hidden=!darf});
    const summe=chats.filter(c=>c.mitteilungen!=='aus').reduce((s,c)=>s+(Number(c.ungelesen)||0),0);
    document.querySelectorAll('[data-nachrichten-badge]').forEach(b=>{
      b.textContent=summe>99?'99+':String(summe);
      b.classList.toggle('hidden',!summe);
    });
  }

  // ── Aufbau ──────────────────────────────────────────────────────────────────────────────────────────────────────
  function eingabeHtml(wo){
    return `<form class="nn-eingabe" data-nn-eingabe="${wo}">
      <div class="nn-vorschlaege" data-nn-vorschlaege hidden role="listbox" aria-label="Personen erwähnen"></div>
      <div class="nn-anhaenge" data-nn-anhaenge hidden></div>
      <div class="nn-eingabe-feld">
        <button type="button" class="nn-anhang" data-nn-anhang title="Datei anhängen, auch mit Strg+V" aria-label="Datei anhängen"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14"/></svg></button>
        <input type="file" multiple data-nn-datei hidden>
        <textarea rows="1" maxlength="8000" data-nn-text aria-label="${wo==='faden'?'Antwort schreiben':'Nachricht schreiben'}" placeholder="${wo==='faden'?'Antworten …':'Nachricht …'}"></textarea>
        <button type="submit" class="nn-senden" aria-label="Senden" title="Nachricht senden"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 19V5m-6 6 6-6 6 6"/></svg></button>
      </div>
    </form>`;
  }
  function aufbauen(){
    const h=host();
    if(!h||gebaut)return;
    h.innerHTML=`<div class="nn" data-ansicht="liste">
      <aside class="nn-liste" aria-label="Chats">
        <div class="nn-liste-kopf"><h1>Nachrichten</h1><button type="button" class="nn-neu" data-nn-neu aria-label="Neue Nachricht" title="Neue Nachricht">+</button></div>
        <div class="nn-hinweis" data-nn-hinweis hidden><span>Mitteilungen einschalten, damit neue Nachrichten ankommen.</span><button type="button" data-nn-mitteilungen-an>Einschalten</button></div>
        <nav class="nn-chats" data-nn-chats></nav>
      </aside>
      <section class="nn-gespraech" aria-label="Gespräch">
        <header class="nn-kopf">
          <button type="button" class="nn-zurueck" data-nn-zurueck aria-label="Zurück zur Liste">‹</button>
          <div class="nn-kopf-text"><h2 data-nn-titel></h2><p data-nn-untertitel></p></div>
          <label class="nn-glocke" title="Mitteilungen aus diesem Chat"><span class="nn-unsichtbar">Mitteilungen</span><select data-nn-mitteilungen></select></label>
        </header>
        <p class="nn-meldung" data-nn-meldung role="status" hidden></p>
        <div class="nn-verlauf" data-nn-verlauf role="log" aria-live="polite"></div>
        ${eingabeHtml('haupt')}
      </section>
      <aside class="nn-faden" data-nn-faden hidden aria-label="Faden">
        <header class="nn-kopf"><button type="button" class="nn-zurueck nn-faden-zu" data-nn-faden-zu aria-label="Faden schließen">‹</button><div class="nn-kopf-text"><h2>Faden</h2><p data-nn-faden-untertitel></p></div></header>
        <div class="nn-verlauf nn-faden-verlauf" data-nn-faden-verlauf role="log" aria-live="polite"></div>
        ${eingabeHtml('faden')}
      </aside>
    </div>`;
    gebaut=true;
    binden();
  }

  function ansicht(name){const n=$('.nn');if(n)n.dataset.ansicht=name}

  // ── Liste ───────────────────────────────────────────────────────────────────────────────────────────────────────
  function listeZeichnen(){
    const nav=$('[data-nn-chats]');
    if(!nav)return;
    const n=namen();
    const zeile=c=>{
      const ungelesen=Number(c.ungelesen)||0;
      return `<button type="button" class="nn-chat${c.id===aktiv?' is-aktiv':''}${ungelesen?' is-ungelesen':''}" data-nn-chat="${esc(c.id)}">
        <span class="nn-chat-zeichen" aria-hidden="true">${c.art==='projekt'?'#':esc(K.initialen(c.titel))}</span>
        <span class="nn-chat-text"><strong>${esc(c.titel||'Chat')}</strong><small>${esc(K.vorschau(c.letzte,ich,n))}</small></span>
        ${c.erwaehnt?'<span class="nn-chat-at" aria-label="Erwähnt">@</span>':''}
        ${ungelesen?`<span class="nn-chat-zahl${c.mitteilungen==='aus'?' is-leise':''}" aria-label="${ungelesen} ungelesen">${ungelesen>99?'99+':ungelesen}</span>`:''}
      </button>`;
    };
    const projekte=chats.filter(c=>c.art==='projekt'),direkt=chats.filter(c=>c.art==='direkt');
    nav.innerHTML=`<h3 class="nn-gruppe-kopf">Projekte</h3>${projekte.length?projekte.map(zeile).join('')
        :'<p class="nn-leer">Noch kein Projekt-Chat. Die Projektleitung richtet ihn mit «+» ein.</p>'}
      <h3 class="nn-gruppe-kopf">Direkt</h3>${direkt.length?direkt.map(zeile).join(''):'<p class="nn-leer">Noch keine Direktnachricht.</p>'}`;
  }

  // ── Gespräch ────────────────────────────────────────────────────────────────────────────────────────────────────
  function dateienHtml(n){
    const d=Array.isArray(n.dateien)?n.dateien:[];
    if(!d.length)return '';
    return `<div class="nn-dateien">${d.map(f=>`<button type="button" class="nn-datei" ${f.pfad?`data-nn-datei-pfad="${esc(f.pfad)}"`:`data-nn-datei-oeffnen="${esc(f.id)}"`}><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg><span>${esc(f.name||'Datei')}</span></button>`).join('')}</div>`;
  }
  function nachrichtHtml(n,{imFaden=false}={}){
    const eigene=n.user_id===ich&&!n.geloescht_am;
    const text=n.geloescht_am?'<em class="nn-geloescht">Nachricht gelöscht</em>':K.textHtml(n.text,mitglieder(n.chat_id),ich);
    const antworten=!imFaden&&!n.antwort_auf&&Number(n.antworten)>0
      ?`<button type="button" class="nn-antworten" data-nn-faden-oeffnen="${esc(n.id)}">${Number(n.antworten)===1?'1 Antwort':esc(n.antworten)+' Antworten'}${n.letzte_antwort_am?' · '+esc(K.uhrzeit(n.letzte_antwort_am)):''}</button>`:'';
    const aktionen=n.geloescht_am?'':`<div class="nn-aktionen" role="group" aria-label="Aktionen">
      ${imFaden?'':`<button type="button" data-nn-antworten="${esc(n.id)}" title="Im Faden antworten">Antworten</button>`}
      <button type="button" data-nn-assistent="${esc(n.id)}" title="${esc(KI('Dem Assistenten geben: Aufgabe, Entscheidung oder Wissen'))}">${esc(KI('An {wen}'))}</button>
      ${eigene?`<button type="button" data-nn-bearbeiten="${esc(n.id)}">Bearbeiten</button><button type="button" data-nn-loeschen="${esc(n.id)}">Löschen</button>`:''}
    </div>`;
    return `<div class="nn-nachricht${n._wartet?' is-wartet':''}" data-nn-id="${esc(n.id)}">
      <div class="nn-text">${text}${n.bearbeitet_am&&!n.geloescht_am?' <span class="nn-bearbeitet">(bearbeitet)</span>':''}</div>
      ${dateienHtml(n)}${antworten}${aktionen}
    </div>`;
  }
  function gruppenHtml(liste,{imFaden=false,neuAb=null}={}){
    let neuGesetzt=false;
    return K.gruppieren(liste).map(g=>{
      if(g.typ==='tag')return `<div class="nn-tag" role="separator"><span>${esc(g.label)}</span></div>`;
      const name=nameVon(g.user_id);
      let davor='';
      if(neuAb&&!neuGesetzt&&g.user_id!==ich&&new Date(g.start)>new Date(neuAb)){neuGesetzt=true;davor='<div class="nn-neu-linie" role="separator"><span>Neu</span></div>'}
      return `${davor}<div class="nn-gruppe${g.user_id===ich?' is-ich':''}">
        <div class="nn-avatar" aria-hidden="true">${esc(K.initialen(g.user_id===ich?(namen()[ich]||'Ich'):name))}</div>
        <div class="nn-gruppe-inhalt">
          <div class="nn-gruppe-kopf"><strong>${esc(name)}</strong><time datetime="${esc(g.start)}">${esc(K.uhrzeit(g.start))}</time></div>
          ${g.nachrichten.map(n=>nachrichtHtml(n,{imFaden})).join('')}
        </div>
      </div>`;
    }).join('');
  }
  function verlaufZeichnen({nachUnten=false}={}){
    const box=$('[data-nn-verlauf]');
    if(!box)return;
    if(!aktiv){box.innerHTML='<p class="nn-leer nn-leer-gross">Einen Chat auswählen.</p>';return}
    const unten=nachUnten||box.scrollHeight-box.scrollTop-box.clientHeight<80;
    const liste=verlauf.get(aktiv);
    if(!liste){box.innerHTML='<p class="nn-leer">Lade …</p>';return}
    box.innerHTML=(mehr.get(aktiv)?'<div class="nn-aelter"><button type="button" data-nn-aelter>Ältere Nachrichten</button></div>':'')
      +(liste.length?gruppenHtml(liste,{neuAb:gelesenBeimOeffnen}):'<p class="nn-leer nn-leer-gross">Noch keine Nachricht.</p>');
    if(unten)box.scrollTop=box.scrollHeight;
  }
  function kopfZeichnen(){
    const c=chatVon(aktiv);
    $('[data-nn-titel]').textContent=c?.titel||'';
    $('[data-nn-untertitel]').textContent=c?(c.mitglieder||[]).map(m=>m.user_id===ich?'du':m.name).join(', '):'';
    const sel=$('[data-nn-mitteilungen]');
    const arten=c?.art==='direkt'?['alle','aus']:['alle','erwaehnungen','aus'];
    sel.innerHTML=arten.map(a=>`<option value="${a}"${(c?.mitteilungen||'alle')===a?' selected':''}>${esc(MITTEILUNGEN_TEXT[a])}</option>`).join('');
    sel.disabled=!c;
    // Dateien in jedem Chat (01.12.2026): im Projekt-Chat in den Desktop, in Direktnachrichten in den Speicher des Chats.
    document.querySelectorAll('[data-nn-anhang]').forEach(l=>{l.hidden=!c;
      l.title=c?.art==='projekt'?'Datei anhängen, auch mit Strg+V (landet im Desktop des Projekts)':'Datei anhängen, auch mit Strg+V'});
    const haupt=$('[data-nn-eingabe="haupt"] [data-nn-text]');
    if(haupt)haupt.placeholder=c?.titel?'Nachricht an '+c.titel+' …':'Nachricht …';
  }
  async function oeffnen(id){
    aufbauen();
    const c=chatVon(id);
    if(!c)return;
    if(aktiv!==id){fadenSchliessen();gewaehlt.haupt.clear();anhaengeLeeren('haupt')}
    aktiv=id;
    gelesenBeimOeffnen=c.ungelesen?c.gelesen_bis||'1970-01-01T00:00:00Z':null;
    ansicht('gespraech');
    listeZeichnen();kopfZeichnen();verlaufZeichnen();
    if(!verlauf.has(id))await ladeNeueste(id);
    else void ladeNeueste(id).then(()=>verlaufZeichnen());
    verlaufZeichnen({nachUnten:true});
    gelesenBald();
    if(window.matchMedia?.('(min-width: 950px)')?.matches)$('[data-nn-eingabe="haupt"] [data-nn-text]')?.focus();
  }

  // ── Faden ───────────────────────────────────────────────────────────────────────────────────────────────────────
  async function fadenOeffnen(wurzel){
    if(fadenWurzel!==wurzel)anhaengeLeeren('faden');
    fadenWurzel=wurzel;gewaehlt.faden.clear();
    const f=$('[data-nn-faden]');if(f)f.hidden=false;
    ansicht('faden');
    fadenZeichnen();
    await ladeFaden(wurzel);
    fadenZeichnen({nachUnten:true});
    $('[data-nn-eingabe="faden"] [data-nn-text]')?.focus();
  }
  function fadenSchliessen(){
    fadenWurzel=null;anhaengeLeeren('faden');
    const f=$('[data-nn-faden]');if(f)f.hidden=true;
    if($('.nn')?.dataset.ansicht==='faden')ansicht('gespraech');
  }
  function fadenZeichnen({nachUnten=false}={}){
    const box=$('[data-nn-faden-verlauf]');
    if(!box||!fadenWurzel)return;
    const wurzel=(verlauf.get(aktiv)||[]).find(n=>n.id===fadenWurzel);
    const antworten=faeden.get(fadenWurzel)||[];
    const unten=nachUnten||box.scrollHeight-box.scrollTop-box.clientHeight<80;
    $('[data-nn-faden-untertitel]').textContent=chatVon(aktiv)?.titel||'';
    box.innerHTML=(wurzel?gruppenHtml([wurzel],{imFaden:true}):'')
      +`<div class="nn-faden-trenner" role="separator"><span>${antworten.length===1?'1 Antwort':antworten.length+' Antworten'}</span></div>`
      +gruppenHtml(antworten,{imFaden:true});
    if(unten)box.scrollTop=box.scrollHeight;
  }

  // ── Schreiben ───────────────────────────────────────────────────────────────────────────────────────────────────
  async function chatOrdner(projectId){
    const {data}=await sb().from('minds_work_folders').select('id').eq('project_id',projectId).is('parent_id',null).eq('name','Aus dem Chat').limit(1);
    const da=Array.isArray(data)?data[0]:data;
    if(da?.id)return da.id;
    const {data:neu,error}=await sb().from('minds_work_folders').insert({project_id:projectId,parent_id:null,name:'Aus dem Chat'}).select('id').single();
    if(error||!neu?.id)throw new Error('Der Ordner «Aus dem Chat» im Desktop konnte nicht angelegt werden.');
    return neu.id;
  }
  const dateiArt=f=>{const n=String(f?.name||'').toLowerCase(),m=String(f?.type||'');if(m.startsWith('image/'))return 'image';if(/\.(pdf|doc|docx|xls|xlsx|ppt|pptx|txt|rtf)$/i.test(n))return 'document';return 'file'};
  async function hochladen(projectId,dateien){
    const {data:{session}}=await sb().auth.getSession();
    const uid=session?.user?.id;
    if(!uid)throw new Error('Nicht angemeldet.');
    const zuGross=dateien.find(f=>f.size>MAX_DATEI);
    if(zuGross)throw new Error(`«${zuGross.name}» ist größer als 50 MB.`);
    const ordner=await chatOrdner(projectId);
    const aus=[];
    for(const f of dateien.slice(0,10)){
      const pfad=`${uid}/${projectId}/${ordner}/${Date.now()}-${Math.random().toString(36).slice(2,8)}-${K.sicherDateiname(f.name)}`;
      const {error:ue}=await sb().storage.from('minds-work').upload(pfad,f,{contentType:f.type||'application/octet-stream',upsert:false});
      if(ue)throw new Error(`«${f.name}» konnte nicht hochgeladen werden.`);
      const {data,error}=await sb().from('minds_work_files').insert({project_id:projectId,folder_id:ordner,name:f.name,
        mime_type:f.type||'application/octet-stream',size_bytes:f.size,storage_path:pfad,source_kind:dateiArt(f),
        metadata:{last_modified:f.lastModified||null,aus_dem_chat:true}}).select('id,name').single();
      if(error||!data?.id){try{await sb().storage.from('minds-work').remove([pfad])}catch{}throw new Error(`«${f.name}» konnte nicht gespeichert werden.`)}
      aus.push({id:data.id,name:data.name});
    }
    return aus;
  }
  function anhaengeZeichnen(wo){
    const box=$(`[data-nn-eingabe="${wo}"] [data-nn-anhaenge]`);
    if(!box)return;
    const liste=wartend[wo];
    box.hidden=!liste.length;
    box.innerHTML=liste.map((f,i)=>{
      const name=esc(f.name||'Datei'),weg=`<button type="button" data-nn-anhang-weg="${i}" data-nn-wo="${wo}" aria-label="${name} entfernen">×</button>`;
      if(window.TBA_ZWISCHENABLAGE?.istBild?.(f)){
        let u=vorschauUrls.get(f);if(!u){u=URL.createObjectURL(f);vorschauUrls.set(f,u)}
        return `<div class="nn-anhang-wartet is-bild" title="${name}"><img src="${esc(u)}" alt="${name}">${weg}</div>`;
      }
      return `<div class="nn-anhang-wartet"><span>${name}</span>${weg}</div>`;
    }).join('');
  }
  function anhaengeLeeren(wo){
    for(const f of wartend[wo]){const u=vorschauUrls.get(f);if(u)URL.revokeObjectURL(u);vorschauUrls.delete(f)}
    wartend[wo]=[];anhaengeZeichnen(wo);
  }
  function anhaengeDazu(wo,dateien){
    if(!dateien.length||!chatVon(aktiv))return;
    const alle=[...wartend[wo],...dateien];
    if(alle.length>10)meldung('Höchstens zehn Dateien auf einmal.');
    wartend[wo]=alle.slice(0,10);anhaengeZeichnen(wo);
  }
  async function absenden(wo){
    if(!wartend[wo].length)return senden(wo);
    const c=chatVon(aktiv);
    if(!c){anhaengeLeeren(wo);return senden(wo)}
    if(laedtAnhaenge)return;
    laedtAnhaenge=true;
    const liste=[...wartend[wo]];
    meldung(`Lade ${liste.length===1?'die Datei':liste.length+' Dateien'} ${c.art==='projekt'?'in den Desktop':'hoch'} …`);
    try{const hoch=c.art==='projekt'?await hochladen(c.project_id,liste):await hochladenDirekt(c.id,liste);anhaengeLeeren(wo);meldung('');await senden(wo,{dateien:hoch})}
    catch(err){meldung(err?.message||'Das Hochladen hat nicht geklappt.')}
    finally{laedtAnhaenge=false}
  }
  // Direktnachricht (01.12.2026): Dateien in den eigenen Ordner dieses Chats im Speicher «office-chat-dateien»; lesen
  // können sie nur die Teilnehmenden (RLS). Gesendet wird der Pfad; der Server prüft, dass die Datei dort liegt.
  async function hochladenDirekt(chatId,dateien){
    const {data:{session}}=await sb().auth.getSession();
    const uid=session?.user?.id;
    if(!uid)throw new Error('Nicht angemeldet.');
    const zuGross=dateien.find(f=>f.size>MAX_DATEI);
    if(zuGross)throw new Error(`«${zuGross.name}» ist größer als 50 MB.`);
    const aus=[];
    for(const f of dateien.slice(0,10)){
      const pfad=`${chatId}/${uid}/${Date.now()}-${Math.random().toString(36).slice(2,8)}-${K.sicherDateiname(f.name)}`;
      const {error}=await sb().storage.from('office-chat-dateien').upload(pfad,f,{contentType:f.type||'application/octet-stream',upsert:false});
      if(error)throw new Error(`«${f.name}» konnte nicht hochgeladen werden.`);
      aus.push({pfad,name:String(f.name||'Datei').slice(0,200)});
    }
    return aus;
  }
  async function senden(wo,{dateien=[]}={}){
    const form=$(`[data-nn-eingabe="${wo}"]`);
    const feld=form?.querySelector('[data-nn-text]');
    if(!form||!feld||!aktiv)return;
    const text=feld.value.trim();
    if(!text&&!dateien.length)return;
    if(text.length>8000){meldung('Eine Nachricht hat höchstens 8000 Zeichen.');return}
    const erwaehnt=K.erwaehnungenAus(text,mitglieder(aktiv)).filter(uid=>uid!==ich);
    const antwortAuf=wo==='faden'?fadenWurzel:null;
    const chat=aktiv;
    // Sofort zeigen, solange der Server antwortet.
    const vorlaeufig={id:'neu-'+Date.now(),chat_id:chat,user_id:ich,text,antwort_auf:antwortAuf,erwaehnt,dateien,antworten:0,
      created_at:new Date().toISOString(),_wartet:true};
    feld.value='';feld.style.height='';gewaehlt[wo].clear();
    if(antwortAuf){faeden.set(antwortAuf,K.zusammen(faeden.get(antwortAuf),[vorlaeufig]));fadenZeichnen({nachUnten:true})}
    else{verlauf.set(chat,K.zusammen(verlauf.get(chat),[vorlaeufig]));verlaufZeichnen({nachUnten:true})}
    const {data,error}=await sb().rpc('office_chat_senden',{p_chat:chat,p_text:text,p_antwort_auf:antwortAuf,p_erwaehnt:erwaehnt,p_dateien:dateien});
    const weg=liste=>(liste||[]).filter(n=>n.id!==vorlaeufig.id);
    if(antwortAuf)faeden.set(antwortAuf,weg(faeden.get(antwortAuf)));else verlauf.set(chat,weg(verlauf.get(chat)));
    if(error||!data){
      if(!feld.value)feld.value=text;
      meldung('Die Nachricht wurde nicht gesendet. Bitte noch einmal.');
      antwortAuf?fadenZeichnen():verlaufZeichnen();
      return;
    }
    const n=Array.isArray(data)?data[0]:data;
    await eingang(n);
    antwortAuf?fadenZeichnen({nachUnten:true}):verlaufZeichnen({nachUnten:true});
  }

  // Erwähnen: «@» und die ersten Buchstaben zeigen die Personen des Chats.
  function vorschlaegeZeigen(form){
    const feld=form.querySelector('[data-nn-text]'),box=form.querySelector('[data-nn-vorschlaege]');
    const im=K.erwaehnungImGange(feld.value,feld.selectionStart||0);
    const liste=im?K.vorschlaege(mitglieder(aktiv),im.suche,ich):[];
    if(!liste.length){box.hidden=true;box.innerHTML='';return}
    box.innerHTML=liste.map((m,i)=>`<button type="button" role="option" class="nn-vorschlag${i===0?' is-aktiv':''}" data-nn-person="${esc(m.user_id)}" data-name="${esc(m.name)}"><span class="nn-avatar klein" aria-hidden="true">${esc(K.initialen(m.name))}</span>${esc(m.name)}</button>`).join('');
    box.hidden=false;
  }
  function vorschlagNehmen(form,knopf){
    const feld=form.querySelector('[data-nn-text]'),box=form.querySelector('[data-nn-vorschlaege]');
    const im=K.erwaehnungImGange(feld.value,feld.selectionStart||0);
    if(!im||!knopf)return;
    const name=knopf.dataset.name;
    feld.value=feld.value.slice(0,im.start)+'@'+name+' '+feld.value.slice(feld.selectionStart||0);
    const pos=im.start+name.length+2;
    feld.setSelectionRange(pos,pos);
    gewaehlt[form.dataset.nnEingabe]?.add(knopf.dataset.nnPerson);
    box.hidden=true;box.innerHTML='';
    feld.focus();
  }

  async function bearbeiten(id){
    const n=[...(verlauf.get(aktiv)||[]),...(faeden.get(fadenWurzel)||[])].find(x=>x.id===id);
    const el=host().querySelector(`[data-nn-id="${CSS.escape(id)}"] .nn-text`);
    if(!n||!el)return;
    el.innerHTML=`<textarea class="nn-bearbeiten-feld" rows="3" maxlength="8000">${esc(n.text)}</textarea><div class="nn-bearbeiten-knoepfe"><button type="button" class="primary" data-nn-sichern>Sichern</button><button type="button" data-nn-abbrechen>Abbrechen</button></div>`;
    const feld=el.querySelector('textarea');feld.focus();
    el.querySelector('[data-nn-abbrechen]').onclick=()=>{n.antwort_auf?fadenZeichnen():verlaufZeichnen()};
    el.querySelector('[data-nn-sichern]').onclick=async()=>{
      const {data,error}=await sb().rpc('office_chat_bearbeiten',{p_id:id,p_text:feld.value});
      if(error||!data){meldung('Die Änderung wurde nicht gespeichert.');return}
      await eingang(Array.isArray(data)?data[0]:data);
      n.antwort_auf?fadenZeichnen():verlaufZeichnen();
    };
  }
  async function loeschen(id){
    if(!window.confirm('Diese Nachricht löschen? Antworten darauf bleiben stehen.'))return;
    const {data,error}=await sb().rpc('office_chat_loeschen',{p_id:id});
    if(error||!data){meldung('Die Nachricht wurde nicht gelöscht.');return}
    await eingang(Array.isArray(data)?data[0]:data);
    verlaufZeichnen();fadenZeichnen();
  }
  // Dem eigenen Assistenten geben: er sieht die Nachricht und macht daraus, was die Person sagt (immer als Vorschlag).
  function anAssistenten(id){
    const n=[...(verlauf.get(aktiv)||[]),...(faeden.get(fadenWurzel)||[])].find(x=>x.id===id);
    if(!n)return;
    const c=chatVon(n.chat_id);
    const zitat=`Aus dem Chat «${c?.titel||'Nachrichten'}», ${nameVon(n.user_id)}, ${K.tagLabel(n.created_at)} ${K.uhrzeit(n.created_at)}:\n„${n.text}“\n\n`;
    window.ISABELLA_APP?.show?.('assistant');
    setTimeout(()=>{
      const feld=document.getElementById('chatInput');
      if(!feld)return;
      feld.value=zitat.slice(0,2000);
      feld.dispatchEvent(new Event('input',{bubbles:true}));
      feld.focus();
      try{feld.setSelectionRange(feld.value.length,feld.value.length)}catch{}
    },80);
  }
  async function dateiOeffnenPfad(pfad){
    const fenster=window.open('about:blank','_blank');
    const {data:u,error}=await sb().storage.from('office-chat-dateien').createSignedUrl(pfad,900);
    if(error||!u?.signedUrl){fenster?.close?.();meldung('Die Datei konnte nicht geöffnet werden.');return}
    if(fenster){fenster.opener=null;fenster.location.href=u.signedUrl}else window.location.assign(u.signedUrl);
  }
  async function dateiOeffnen(id){
    const fenster=window.open('about:blank','_blank');
    const {data}=await sb().from('minds_work_files').select('storage_path').eq('id',id).limit(1);
    const pfad=(Array.isArray(data)?data[0]:data)?.storage_path;
    const {data:u,error}=pfad?await sb().storage.from('minds-work').createSignedUrl(pfad,900):{data:null,error:true};
    if(error||!u?.signedUrl){fenster?.close?.();meldung(pfad?'Die Datei konnte nicht geöffnet werden.':'Die Datei ist nicht mehr im Desktop.');return}
    if(fenster){fenster.opener=null;fenster.location.href=u.signedUrl}else window.location.assign(u.signedUrl);
  }

  // Neue Direktnachricht oder Chat für ein Projekt.
  async function neu(){
    await ladeMoeglich();
    const app=window.ISABELLA_APP;
    if(!app?.openModal)return;
    const personen=moeglich?.personen||[],projekte=moeglich?.projekte||[];
    app.openModal('Neue Nachricht',`<div class="nn-neu-fenster">
      <section><h3>Direktnachricht</h3>${personen.length
        ?`<div class="nn-personen">${personen.map(p=>`<label><input type="checkbox" value="${esc(p.user_id)}" data-nn-wahl> <span class="nn-avatar klein" aria-hidden="true">${esc(K.initialen(p.name))}</span>${esc(p.name)}</label>`).join('')}</div>
          <button type="button" class="primary" data-nn-direkt-oeffnen>Öffnen</button>`
        :'<p class="small">Direktnachrichten gibt es mit Personen, die schon im Chat eines Projekts sind.</p>'}</section>
      ${projekte.length?`<section><h3>Chat für ein Projekt einrichten</h3><p class="small">Das ganze Projektteam liest und schreibt darin.</p>
        <div class="nn-projekte">${projekte.map(p=>`<button type="button" data-nn-projekt-einrichten="${esc(p.id)}">${esc([p.nummer,p.name].filter(Boolean).join(' '))}</button>`).join('')}</div></section>`:''}
      <p class="nn-meldung" data-nn-neu-meldung role="status"></p></div>`);
    const fenster=document.querySelector('.nn-neu-fenster');
    const zeige=t=>{const el=fenster?.querySelector('[data-nn-neu-meldung]');if(el)el.textContent=t};
    fenster?.querySelector('[data-nn-direkt-oeffnen]')?.addEventListener('click',async()=>{
      const mit=[...fenster.querySelectorAll('[data-nn-wahl]:checked')].map(x=>x.value);
      if(!mit.length){zeige('Mindestens eine Person wählen.');return}
      const {data,error}=await sb().rpc('office_chat_direkt',{p_mit:mit});
      if(error||!data){zeige('Die Direktnachricht konnte nicht geöffnet werden.');return}
      app.closeModal?.();
      await ladeUebersicht();
      await oeffnen(String(data));
    });
    fenster?.querySelectorAll('[data-nn-projekt-einrichten]').forEach(k=>k.addEventListener('click',async()=>{
      k.disabled=true;
      const {data,error}=await sb().rpc('office_chat_projekt_einrichten',{p_project:k.dataset.nnProjektEinrichten});
      if(error||!data){zeige('Der Chat konnte nicht eingerichtet werden.');k.disabled=false;return}
      app.closeModal?.();
      await ladeMoeglich();
      await ladeUebersicht();
      realtimeStarten();
      await oeffnen(String(data));
    }));
  }

  async function hinweisMitteilungen(){
    const el=$('[data-nn-hinweis]');
    if(!el)return;
    try{
      const s=await window.TBA_OFFICE_MITTEILUNGEN?.status?.();
      el.hidden=!(s&&(s.zustand==='aus'||s.zustand==='ios_home'));
    }catch{el.hidden=true}
  }

  // ── Ereignisse ──────────────────────────────────────────────────────────────────────────────────────────────────
  function binden(){
    const h=host();
    h.addEventListener('click',e=>{
      const t=e.target.closest('button,[data-nn-chat]');
      if(!t)return;
      if(t.dataset.nnChat){void oeffnen(t.dataset.nnChat);return}
      if(t.hasAttribute('data-nn-neu')){void neu();return}
      if(t.hasAttribute('data-nn-zurueck')&&!t.hasAttribute('data-nn-faden-zu')){aktiv=null;fadenSchliessen();ansicht('liste');listeZeichnen();return}
      if(t.hasAttribute('data-nn-faden-zu')){fadenSchliessen();return}
      if(t.dataset.nnFadenOeffnen){void fadenOeffnen(t.dataset.nnFadenOeffnen);return}
      if(t.dataset.nnAntworten){void fadenOeffnen(t.dataset.nnAntworten);return}
      if(t.dataset.nnAssistent){anAssistenten(t.dataset.nnAssistent);return}
      if(t.dataset.nnBearbeiten){void bearbeiten(t.dataset.nnBearbeiten);return}
      if(t.dataset.nnLoeschen){void loeschen(t.dataset.nnLoeschen);return}
      if(t.dataset.nnDateiOeffnen){void dateiOeffnen(t.dataset.nnDateiOeffnen);return}
      if(t.dataset.nnDateiPfad){void dateiOeffnenPfad(t.dataset.nnDateiPfad);return}
      if(t.hasAttribute('data-nn-anhang')){t.closest('form')?.querySelector('[data-nn-datei]')?.click();return}
      if(t.hasAttribute('data-nn-aelter')){void ladeAeltere(aktiv).then(()=>{const box=$('[data-nn-verlauf]');const hoehe=box.scrollHeight;verlaufZeichnen();box.scrollTop=box.scrollHeight-hoehe});return}
      if(t.hasAttribute('data-nn-mitteilungen-an')){void window.TBA_OFFICE_MITTEILUNGEN?.zeigen?.();return}
      if(t.dataset.nnPerson){vorschlagNehmen(t.closest('form'),t);return}
      if(t.dataset.nnAnhangWeg!==undefined){
        const wo=t.dataset.nnWo==='faden'?'faden':'haupt',[f]=wartend[wo].splice(Number(t.dataset.nnAnhangWeg),1);
        const u=f&&vorschauUrls.get(f);if(u)URL.revokeObjectURL(u);if(f)vorschauUrls.delete(f);
        anhaengeZeichnen(wo);return;
      }
    });
    h.addEventListener('paste',e=>{
      if(!e.target.matches?.('[data-nn-text]'))return;
      const bilder=window.TBA_ZWISCHENABLAGE?.bilder?.(e)||[];
      if(!bilder.length)return;
      e.preventDefault();
      anhaengeDazu(e.target.closest('form')?.dataset.nnEingabe==='faden'?'faden':'haupt',bilder);
    });
    // Auf dem Touchscreen zeigt ein Tippen auf die Nachricht ihre Aktionen.
    h.addEventListener('click',e=>{
      if(e.target.closest('button,a,textarea,input,select'))return;
      const n=e.target.closest('.nn-nachricht');
      h.querySelectorAll('.nn-nachricht.is-gewaehlt').forEach(x=>{if(x!==n)x.classList.remove('is-gewaehlt')});
      n?.classList.toggle('is-gewaehlt');
    });
    h.addEventListener('change',async e=>{
      if(e.target.matches('[data-nn-mitteilungen]')&&aktiv){
        const art=e.target.value;
        const {error}=await sb().rpc('office_chat_mitteilungen',{p_chat:aktiv,p_art:art});
        if(error){meldung('Das hat nicht geklappt.');kopfZeichnen();return}
        const c=chatVon(aktiv);if(c)c.mitteilungen=art;
        navAktualisieren();
        meldung(art==='aus'?'Aus diesem Chat kommen keine Mitteilungen mehr.':art==='erwaehnungen'?'Mitteilungen nur, wenn dich jemand erwähnt.':'Mitteilungen zu allen Nachrichten.');
      }
      if(e.target.matches('[data-nn-datei]')){
        const dateien=[...(e.target.files||[])];
        e.target.value='';
        anhaengeDazu(e.target.closest('form')?.dataset.nnEingabe==='faden'?'faden':'haupt',dateien);
      }
    });
    h.addEventListener('submit',e=>{
      const form=e.target.closest('[data-nn-eingabe]');
      if(!form)return;
      e.preventDefault();
      void absenden(form.dataset.nnEingabe);
    });
    h.addEventListener('input',e=>{
      if(!e.target.matches('[data-nn-text]'))return;
      const f=e.target;f.style.height='auto';f.style.height=Math.min(f.scrollHeight,180)+'px';
      vorschlaegeZeigen(f.closest('form'));
    });
    h.addEventListener('keydown',e=>{
      if(!e.target.matches('[data-nn-text]'))return;
      const form=e.target.closest('form'),box=form.querySelector('[data-nn-vorschlaege]');
      if(!box.hidden){
        const optionen=[...box.querySelectorAll('[data-nn-person]')];
        const i=optionen.findIndex(o=>o.classList.contains('is-aktiv'));
        if(e.key==='ArrowDown'||e.key==='ArrowUp'){
          e.preventDefault();
          const j=(i+(e.key==='ArrowDown'?1:-1)+optionen.length)%optionen.length;
          optionen.forEach((o,k)=>o.classList.toggle('is-aktiv',k===j));
          return;
        }
        if(e.key==='Enter'||e.key==='Tab'){e.preventDefault();vorschlagNehmen(form,optionen[Math.max(0,i)]);return}
        if(e.key==='Escape'){box.hidden=true;return}
      }
      const tippen=window.matchMedia?.('(pointer: coarse)')?.matches;
      if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!tippen){e.preventDefault();void absenden(form.dataset.nnEingabe)}
    });
  }

  // ── Öffentlich ──────────────────────────────────────────────────────────────────────────────────────────────────
  async function zeigen(){
    aufbauen();
    if(!gestartet)await starten();
    listeZeichnen();
    void hinweisMitteilungen();
    const ziel=new URLSearchParams(String(location.hash||'').replace(/^#/,'')).get('chat');
    if(ziel&&chatVon(ziel))await oeffnen(ziel);
    else if(aktiv){kopfZeichnen();verlaufZeichnen();gelesenBald()}
    else if(window.matchMedia?.('(min-width: 950px)')?.matches&&chats[0])await oeffnen(chats[0].id);
    else{ansicht('liste');verlaufZeichnen()}
    planen();
  }
  async function starten(){
    gestartet=true;
    try{
      const {data}=await sb().auth.getSession();
      ich=data?.session?.user?.id||null;
    }catch{ich=null}
    await Promise.all([ladeMoeglich(),ladeUebersicht()]);
    if(chats.length)realtimeStarten();
    planen();
  }
  window.addEventListener('office:member',()=>{if(!gestartet)void starten()},{once:true});
  if(window.TBA_OFFICE_MEMBER)setTimeout(()=>{if(!gestartet)void starten()},0);
  window.addEventListener('hashchange',()=>{
    if(document.body.dataset.section!=='nachrichten')return;
    const ziel=new URLSearchParams(String(location.hash||'').replace(/^#/,'')).get('chat');
    if(ziel&&ziel!==aktiv&&chatVon(ziel))void oeffnen(ziel);
  });
  document.addEventListener('visibilitychange',()=>{if(gestartet){planen();if(offenUndSichtbar()&&aktiv)gelesenBald()}});
  // «Mehr → Nachrichten» (in der Window-App gibt es keine untere Leiste der Seite).
  document.querySelectorAll('[data-office-nachrichten]').forEach(link=>link.addEventListener('click',e=>{
    e.preventDefault();
    document.getElementById('closeDrawer')?.click();
    window.ISABELLA_APP?.show?.('nachrichten');
    history.replaceState(null,'','#section=nachrichten');
  }));

  window.TBA_OFFICE_NACHRICHTEN={zeigen,oeffnen,starten,_stand:()=>({ich,aktiv,fadenWurzel,chats:chats.length,realtimeOk})};
})();
