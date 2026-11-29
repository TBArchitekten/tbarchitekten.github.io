// TBA Office · Mitteilungen auf diesem Gerät und Zeiten (30.11.2026, Claude, auf Wunsch von Gari: «Sí, empieza por los
// avisos para todos y el chat»). Bisher kamen Mitteilungen nur über die Window-App auf Garis iPhone. Jetzt kann jede
// Person sie im Browser einschalten: am PC (Edge, Chrome, Firefox) und auf dem iPhone, wenn das Office auf dem
// Home-Bildschirm liegt. «Mehr → Mitteilungen» zeigt, ob dieses Gerät sie bekommt, schaltet sie ein oder aus, schickt
// einen Test und legt die eigenen Zeiten fest (Mitteilungen von Kolleginnen und Kollegen nur dann; was außerhalb kommt,
// wartet bis zum Beginn). In der Window-App kommen sie über das iPhone; dort gibt es hier nur Test und Zeiten.
// Der Browser meldet sich mit office_push_browser_anmelden an; den öffentlichen Schlüssel gibt office-push.
(()=>{
  'use strict';
  const sb=()=>window.MINDS_SUPABASE;
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const MERKER='tba_office_push_web';
  const TAGE=[[1,'Mo'],[2,'Di'],[3,'Mi'],[4,'Do'],[5,'Fr'],[6,'Sa'],[7,'So']];
  const VORGABE={immer:false,von:'07:30',bis:'19:00',tage:[1,2,3,4,5]};

  const nativ=()=>!!window.WINDOW_NATIVE?.available;
  function umgebung(){
    const unterstuetzt='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
    const standalone=!!window.matchMedia?.('(display-mode: standalone)')?.matches||navigator.standalone===true;
    const ios=/iPad|iPhone|iPod/i.test(navigator.userAgent)||(/Macintosh/i.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
    return {unterstuetzt,standalone,ios};
  }
  // «Edge · Windows»: damit die Person in der Liste erkennt, welcher Browser angemeldet ist.
  function geraetName(ua){
    const s=String(ua||'');
    const browser=/Edg\//.test(s)?'Edge':/OPR\//.test(s)?'Opera':/Firefox\//.test(s)?'Firefox':/Chrome\//.test(s)?'Chrome':/Safari\//.test(s)?'Safari':'Browser';
    const system=/iPhone|iPad|iPod/.test(s)?'iPhone':/Android/.test(s)?'Android':/Windows/.test(s)?'Windows':/Mac OS X|Macintosh/.test(s)?'Mac':/Linux/.test(s)?'Linux':'';
    return [browser,system].filter(Boolean).join(' · ');
  }
  function bytes(b64){
    const s=String(b64||'').replace(/-/g,'+').replace(/_/g,'/');
    const roh=atob(s+'='.repeat((4-s.length%4)%4));
    return Uint8Array.from(roh,c=>c.charCodeAt(0));
  }
  function gleicherSchluessel(abo,schluessel){
    try{
      const a=new Uint8Array(abo.options?.applicationServerKey||[]),b=bytes(schluessel);
      return a.length===b.length&&a.every((x,i)=>x===b[i]);
    }catch{return false}
  }
  async function registrierung(){
    return (await navigator.serviceWorker.getRegistration('./'))||navigator.serviceWorker.register('./sw.js',{scope:'./'});
  }
  async function schluessel(){
    const {data,error}=await sb().functions.invoke('office-push',{body:{aktion:'web_schluessel'}});
    if(error||!data?.public_key)throw new Error('Der Schlüssel für Mitteilungen ist gerade nicht erreichbar. Bitte später noch einmal.');
    return String(data.public_key);
  }
  async function anmelden(abo){
    const j=abo.toJSON();
    const {error}=await sb().rpc('office_push_browser_anmelden',{p_endpoint:j.endpoint,p_p256dh:j.keys?.p256dh,
      p_auth:j.keys?.auth,p_geraet:geraetName(navigator.userAgent)});
    if(error)throw new Error('Dieses Gerät konnte nicht angemeldet werden.');
  }

  async function status(){
    if(nativ())return {zustand:'nativ'};
    const u=umgebung();
    if(!u.unterstuetzt)return {zustand:u.ios&&!u.standalone?'ios_home':'nicht_moeglich'};
    if(u.ios&&!u.standalone)return {zustand:'ios_home'};
    if(Notification.permission==='denied')return {zustand:'blockiert'};
    try{
      const reg=await navigator.serviceWorker.getRegistration('./');
      const abo=await reg?.pushManager?.getSubscription?.();
      if(abo&&Notification.permission==='granted')return {zustand:'an'};
    }catch{}
    return {zustand:'aus'};
  }

  async function aktivieren(){
    if(nativ())throw new Error('In der Window-App kommen die Mitteilungen über das iPhone.');
    const u=umgebung();
    if(u.ios&&!u.standalone)throw new Error('Auf dem iPhone zuerst das Office zum Home-Bildschirm hinzufügen und von dort öffnen.');
    if(!u.unterstuetzt)throw new Error('Dieser Browser kann keine Mitteilungen anzeigen.');
    const erlaubnis=await Notification.requestPermission();
    if(erlaubnis!=='granted')throw new Error(erlaubnis==='denied'
      ?'Mitteilungen sind für diese Seite blockiert. In den Einstellungen des Browsers erlauben (Symbol links neben der Adresse).'
      :'Ohne Erlaubnis des Browsers kommen keine Mitteilungen.');
    const reg=await registrierung();
    await navigator.serviceWorker.ready;
    const key=await schluessel();
    let abo=await reg.pushManager.getSubscription();
    if(abo&&!gleicherSchluessel(abo,key)){try{await abo.unsubscribe()}catch{}abo=null}
    if(!abo)abo=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes(key)});
    await anmelden(abo);
    try{localStorage.setItem(MERKER,'1')}catch{}
  }

  async function ausschalten(){
    try{localStorage.removeItem(MERKER)}catch{}
    const reg=await navigator.serviceWorker?.getRegistration?.('./');
    const abo=await reg?.pushManager?.getSubscription?.();
    if(!abo)return;
    try{await sb().rpc('office_push_browser_abmelden',{p_endpoint:abo.endpoint})}catch{}
    await abo.unsubscribe();
  }

  // Bei jedem Start: ein eingeschalteter Browser meldet sich wieder an (die Adresse kann sich ändern; «zuletzt gesehen»).
  async function auffrischen(){
    if(nativ())return;
    try{
      const u=umgebung();
      if(!u.unterstuetzt||Notification.permission!=='granted')return;
      const reg=await navigator.serviceWorker.getRegistration('./');
      const abo=await reg?.pushManager?.getSubscription?.();
      if(abo)await anmelden(abo);
    }catch{/* nur ein Auffrischen: beim nächsten Start wieder */}
  }

  // Ein Klick auf eine Mitteilung bei offener Seite (sw.js): an die Stelle wechseln, ohne neu zu laden.
  try{
    navigator.serviceWorker?.addEventListener?.('message',e=>{
      if(e.data?.typ!=='office-ziel')return;
      const hash=String(e.data.hash||'');
      if(/^#section=[a-z]+(&[a-z]+=[A-Za-z0-9-]+)*$/.test(hash)&&location.hash!==hash)location.hash=hash;
    });
  }catch{}

  const STATUS_TEXT={
    nativ:'In der Window-App kommen die Mitteilungen über das iPhone.',
    nicht_moeglich:'Dieser Browser kann keine Mitteilungen anzeigen.',
    ios_home:'Auf dem iPhone kommen Mitteilungen, wenn das Office auf dem Home-Bildschirm liegt: in Safari «Teilen» → «Zum Home-Bildschirm», das Office von dort öffnen und hier einschalten.',
    blockiert:'Mitteilungen sind für diese Seite blockiert. Erlauben lassen sie sich in den Einstellungen des Browsers (Symbol links neben der Adresse).',
    aus:'Auf diesem Gerät sind Mitteilungen aus.',
    an:'Auf diesem Gerät sind Mitteilungen an.'
  };
  const TEST_TEXT={wartet:'Die Testmitteilung kommt in etwa einer Minute.',schon_unterwegs:'Eine Testmitteilung ist schon unterwegs.',
    kein_geraet:'Noch ist kein Gerät angemeldet: zuerst Mitteilungen einschalten.'};

  async function zeitenLaden(){
    try{
      const {data}=await sb().from('office_push_zeiten').select('immer,von,bis,tage').limit(1);
      const z=Array.isArray(data)?data[0]:data;
      if(!z)return {...VORGABE};
      return {immer:!!z.immer,von:String(z.von||VORGABE.von).slice(0,5),bis:String(z.bis||VORGABE.bis).slice(0,5),
        tage:Array.isArray(z.tage)&&z.tage.length?z.tage.map(Number):VORGABE.tage};
    }catch{return {...VORGABE}}
  }
  async function geraeteLaden(){
    const liste=[];
    try{
      const {data}=await sb().from('office_push_browser').select('id,geraet,aktiv,last_seen_at').order('last_seen_at',{ascending:false});
      for(const b of (data||[]))if(b.aktiv)liste.push({name:b.geraet||'Browser',seit:b.last_seen_at});
    }catch{}
    try{
      const {data}=await sb().from('office_push_geraete').select('id,aktiv,last_seen_at').order('last_seen_at',{ascending:false});
      for(const g of (data||[]))if(g.aktiv)liste.push({name:'iPhone (Window-App)',seit:g.last_seen_at});
    }catch{}
    return liste;
  }
  const datum=iso=>{try{return new Date(iso).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'})}catch{return ''}};

  async function zeigen(){
    const app=window.ISABELLA_APP;
    if(!app?.openModal)return;
    app.openModal('Mitteilungen','<div class="mitteilungen" data-mitteilungen><p class="small">Lade …</p></div>');
    const host=document.querySelector('[data-mitteilungen]');
    if(!host)return;
    const [s,z,geraete]=await Promise.all([status(),zeitenLaden(),geraeteLaden()]);
    const knopf=s.zustand==='aus'?'<button type="button" class="primary" data-mi-an>Mitteilungen einschalten</button>'
      :s.zustand==='an'?'<button type="button" data-mi-aus>Auf diesem Gerät ausschalten</button>':'';
    host.innerHTML=`
      <section class="mitteilungen-teil">
        <h3>Auf diesem Gerät</h3>
        <p class="mitteilungen-status" data-zustand="${esc(s.zustand)}">${esc(STATUS_TEXT[s.zustand]||'')}</p>
        <div class="mitteilungen-knoepfe">${knopf}<button type="button" data-mi-test>Testmitteilung senden</button></div>
        <p class="mitteilungen-meldung" data-mi-meldung aria-live="polite"></p>
      </section>
      <section class="mitteilungen-teil">
        <h3>Zeiten</h3>
        <p class="small">Mitteilungen von Kolleginnen und Kollegen (Anfragen und Nachrichten) kommen nur in diesen Zeiten; was außerhalb kommt, wartet bis zum Beginn. Der Assistent hat seine eigenen Ruhezeiten; der Test kommt immer.</p>
        <div class="mitteilungen-wahl" role="radiogroup" aria-label="Zeiten">
          <label><input type="radio" name="mi-zeit" value="zeiten"${z.immer?'':' checked'}> Nur zu meinen Zeiten</label>
          <label><input type="radio" name="mi-zeit" value="immer"${z.immer?' checked':''}> Immer</label>
        </div>
        <div class="mitteilungen-zeiten" data-mi-zeiten${z.immer?' hidden':''}>
          <label>Von <input type="time" name="mi-von" value="${esc(z.von)}" step="900"></label>
          <label>bis <input type="time" name="mi-bis" value="${esc(z.bis)}" step="900"></label>
          <div class="mitteilungen-tage" aria-label="Tage">${TAGE.map(([n,k])=>`<label class="mitteilungen-tag"><input type="checkbox" name="mi-tag" value="${n}"${z.tage.includes(n)?' checked':''}><span>${k}</span></label>`).join('')}</div>
        </div>
        <div class="mitteilungen-knoepfe"><button type="button" class="primary" data-mi-zeiten-speichern>Zeiten speichern</button></div>
        <p class="mitteilungen-meldung" data-mi-zeiten-meldung aria-live="polite"></p>
      </section>
      <section class="mitteilungen-teil">
        <h3>Angemeldete Geräte</h3>
        ${geraete.length?`<ul class="mitteilungen-geraete">${geraete.map(g=>`<li><span>${esc(g.name)}</span><small>zuletzt ${esc(datum(g.seit))}</small></li>`).join('')}</ul>`
          :'<p class="small">Noch keins.</p>'}
      </section>`;
    const meldung=host.querySelector('[data-mi-meldung]');
    const neu=()=>void zeigen();
    host.querySelector('[data-mi-an]')?.addEventListener('click',async e=>{
      const k=e.currentTarget;k.disabled=true;meldung.textContent='';
      try{await aktivieren();meldung.textContent='Eingeschaltet. Zum Prüfen eine Testmitteilung senden.';setTimeout(neu,900)}
      catch(err){meldung.textContent=err?.message||'Das hat nicht geklappt.';k.disabled=false}
    });
    host.querySelector('[data-mi-aus]')?.addEventListener('click',async e=>{
      const k=e.currentTarget;k.disabled=true;
      try{await ausschalten();neu()}catch{meldung.textContent='Das hat nicht geklappt.';k.disabled=false}
    });
    host.querySelector('[data-mi-test]')?.addEventListener('click',async e=>{
      const k=e.currentTarget;k.disabled=true;meldung.textContent='';
      try{
        const {data,error}=await sb().rpc('office_push_test');
        meldung.textContent=error?'Die Testmitteilung konnte nicht verschickt werden.':(TEST_TEXT[data]||'Die Testmitteilung ist unterwegs.');
      }catch{meldung.textContent='Die Testmitteilung konnte nicht verschickt werden.'}
      finally{setTimeout(()=>{k.disabled=false},1500)}
    });
    host.querySelectorAll('input[name="mi-zeit"]').forEach(r=>r.addEventListener('change',()=>{
      host.querySelector('[data-mi-zeiten]').hidden=host.querySelector('input[name="mi-zeit"]:checked')?.value==='immer';
    }));
    host.querySelector('[data-mi-zeiten-speichern]')?.addEventListener('click',async e=>{
      const zm=host.querySelector('[data-mi-zeiten-meldung]');
      const immer=host.querySelector('input[name="mi-zeit"]:checked')?.value==='immer';
      const von=host.querySelector('input[name="mi-von"]').value||VORGABE.von,bis=host.querySelector('input[name="mi-bis"]').value||VORGABE.bis;
      const tage=[...host.querySelectorAll('input[name="mi-tag"]:checked')].map(x=>Number(x.value));
      if(!immer&&!(von<bis)){zm.textContent='Der Beginn muss vor dem Ende liegen.';return}
      if(!immer&&!tage.length){zm.textContent='Mindestens ein Tag.';return}
      const k=e.currentTarget;k.disabled=true;zm.textContent='';
      try{
        const {error}=await sb().rpc('office_push_zeiten_setzen',{p_immer:immer,p_von:von,p_bis:bis,p_tage:tage.length?tage:VORGABE.tage});
        zm.textContent=error?'Die Zeiten konnten nicht gespeichert werden.':'Gespeichert.';
      }catch{zm.textContent='Die Zeiten konnten nicht gespeichert werden.'}
      finally{k.disabled=false}
    });
  }

  // «Mehr → Mitteilungen».
  document.querySelectorAll('[data-office-mitteilungen]').forEach(link=>link.addEventListener('click',e=>{
    e.preventDefault();
    document.getElementById('closeDrawer')?.click();
    void zeigen();
  }));
  window.addEventListener('office:member',()=>void auffrischen(),{once:true});
  if(window.TBA_OFFICE_MEMBER)setTimeout(()=>void auffrischen(),0);

  window.TBA_OFFICE_MITTEILUNGEN={zeigen,aktivieren,ausschalten,status,auffrischen,geraetName,umgebung};
})();
