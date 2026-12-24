/* TBA Office · Skizzenbuch, sagen statt zeichnen (23.12.2026, Claude; Edgar Martínez: «le podamos decir lo que dibuje también, escribiendo o con
   voz»): eine Zeile über der Leiste der Bauteile, zum Tippen oder Sprechen. Der Satz geht mit einer kurzen Beschreibung des Blatts an
   office-skizzen-ai; zurück kommen feste Anweisungen, gezeichnet wird hier (skizzen-worte.js), als ein Schritt, der sich zurücknehmen lässt.
   Gesprochenes wird nur geschrieben, nicht aufbewahrt. window.TBA_SKIZZE_SAGEN. */
(()=>{
'use strict';
const K=window.TBA_SKIZZE_KERN,R=window.TBA_SKIZZE_RAUM,W=window.TBA_SKIZZE_WORTE,G=window.TBA_SKIZZE_GRUNDRISS,T=window.TBA_SKIZZE_TREPPEN,B=window.TBA_SKIZZE_BAUTEILE,A=window.TBA_AUFBAUTEN_KERN,s=v=>v===undefined||v===null?'':String(v);
// Womit man anfangen kann, je nachdem, was auf dem Blatt steht: [auf dem Knopf, der Satz, wann]; was schon da ist, wird nicht vorgeschlagen
const BEISPIELE={leer:[['Haus 12 × 8 m','Ein Haus, 12 mal 8 Meter']],Grundriss:[['Räume und Türen','Teile das Haus in Wohnen mit Küche, zwei Zimmer, Bad und Flur, mit Türen und Fenstern',g=>g.raeume<2],['Zwei Fenster nach Süden','Zwei Fenster nach Süden'],['Treppe','Eine Treppe dort, wo Platz ist',g=>g.raeume>1&&!g.treppe],['Satteldach','Ein Satteldach mit 40 Grad',g=>!g.dach],['Maßketten','Maßketten außen und innen',g=>!g.masse]],Lageplan:[['Haus 18 × 12 m','Ein Haus, 18 mal 12 Meter, so hoch wie zulässig'],['Noch eines daneben','Noch ein gleiches Haus daneben'],['Satteldach','Alle Häuser mit Satteldach'],['Grundriss','Zeichne den Grundriss dazu']],Baukörper:[['Noch eines daneben','Noch ein gleiches Haus daneben'],['Ein Geschoss mehr','Ein Geschoss mehr'],['Grundriss','Zeichne den Grundriss dazu']]};
const FEHLER={ai_quota_exhausted:'Das Guthaben der KI ist aufgebraucht. Zeichnen geht wie immer.',ai_not_configured:'Die KI ist noch nicht eingerichtet. Zeichnen geht wie immer.',no_access:'Diese Skizze ist noch nicht gesichert. Bitte gleich noch einmal.',ai_timeout_or_network:'Das hat zu lange gedauert. Bitte noch einmal.'};

/* o: {h, el, esc, I, sb, skizze, d(), tu(ops), blatt(), wahl(), waehle(i), umfeld(), massstab(n), mitte() (Papier), richtung(), womit(), typen(),
   baukoerper({neu,anders,weg}) → Schritte, grundriss(i), modus(m) (was in der Leiste steht), aussenwaende(), geschossBlatt(n,dinge), zeige(kasten), melde(text,{rueck,ms}), zurueck(), an()} */
function neu(o){
  const {el,esc,I}=o,feld=el('<form class="sz-sagen" hidden><p class="sz-sagen-antwort" role="status"></p><div class="sz-sagen-vor"></div><div class="sz-sagen-zeile"><button type="button" class="sz-sagen-zu" data-zu aria-label="Schließen">'+I.plus+'</button><button type="button" data-sprich aria-label="Sprechen" title="Sprechen">'+I.mikro+'</button><input class="pb-input" data-worte maxlength="1000" autocomplete="off" enterkeyhint="send" aria-label="Was soll entstehen?" placeholder="Was soll entstehen?"><button type="submit" data-los aria-label="Zeichnen lassen" title="Zeichnen lassen" disabled>'+I.senden+'</button></div></form>');o.h.append(feld);
  const zeile=feld.querySelector('[data-worte]'),mik=feld.querySelector('[data-sprich]'),los=feld.querySelector('[data-los]'),vor=feld.querySelector('.sz-sagen-vor'),wort=feld.querySelector('.sz-sagen-antwort'),kann=!!(navigator.mediaDevices?.getUserMedia&&window.MediaRecorder);let auf=false,laeuft=false,aufnahme=null,tot=false,uhr=0,vorher=[],fuer='',antwort=null,antwortUhr=0;
  mik.hidden=!kann;
  // Was für ein Blatt das ist: Davon hängt ab, wovon die Rede sein kann.
  const art=()=>{const d=o.d(),b=o.blatt();return R.hatWaende(d,b)?'Grundriss':K.reihe(d,b).some(x=>x.a==='u'&&x.art==='lage')?'Lageplan':R.bauten(d,b).length?'Baukörper':'leer'},voll=()=>R.hatWaende(o.d(),o.blatt())||R.bauten(o.d(),o.blatt()).length>0;
  const beispiele=()=>{const a=art();if(a==='Lageplan')return BEISPIELE.Lageplan.slice(...(voll()?[1]:[0,1]));if(a!=='Grundriss')return BEISPIELE[a];const g=B.gerechnet(o.d(),o.blatt()),da={raeume:g.raeume.raeume.length,treppe:g.treppen.length,dach:[...o.d().dinge.values()].some(x=>x.a==='e'&&x.e==='dach'),masse:!!g.blatt?.mk};return BEISPIELE.Grundriss.filter(x=>!x[2]||x[2](da))},stand=()=>{los.disabled=laeuft||!zeile.value.trim();zeile.disabled=laeuft;feld.classList.toggle('laeuft',laeuft);feld.classList.toggle('hoert',!!aufnahme);mik.setAttribute('aria-pressed',!!aufnahme);mik.setAttribute('aria-label',aufnahme?'Fertig gesprochen':'Sprechen');zeile.placeholder=aufnahme?'Ich höre zu … Noch einmal tippen, wenn Sie fertig sind.':laeuft?'Wird gezeichnet …':voll()?'Was soll sich ändern?':'Was soll entstehen?';wort.innerHTML=antwort?'<span>'+esc(antwort.text)+'</span>'+(antwort.rueck?' <button type="button" data-rueck>Rückgängig</button>':''):'';vor.innerHTML=!laeuft&&!aufnahme&&!antwort&&!zeile.value?beispiele().map(([t])=>'<button type="button" data-b="'+esc(t)+'">'+esc(t)+'</button>').join(''):'';o.h.style.setProperty('--sagt',feld.offsetHeight+'px')};
  // Die Antwort steht über der Zeile, bis man weitermacht; ist die Zeile zu, kommt sie als gewöhnliche Meldung.
  const still=()=>{if(!antwort)return;antwort=null;clearTimeout(antwortUhr);if(!feld.hidden){stand();o.gewechselt?.(auf)}},antworte=(text,rueck=false)=>{if(!auf||!o.an())return o.melde(text,rueck?{rueck:o.zurueck,ms:9000}:{ms:6000});antwort={text,rueck};clearTimeout(antwortUhr);antwortUhr=setTimeout(still,rueck?16000:10000);stand();o.gewechselt?.(auf)};
  const zeig=()=>{const da=auf&&o.an();feld.hidden=!da;o.h.classList.toggle('sagt',da);if(da)stand()};
  function oeffne(ja=!auf){auf=ja;if(!ja&&aufnahme)aufnahme.stop();if(ja)o.melde('');else antwort=null;zeig();o.gewechselt?.(auf);if(ja&&matchMedia('(pointer:fine)').matches)zeile.focus()}

  // ---------- Sprechen ----------
  async function sprich(){
    if(aufnahme){aufnahme.stop();return}if(laeuft)return;still();let strom;try{strom=await navigator.mediaDevices.getUserMedia({audio:true})}catch{return antworte('Das Mikrofon ist nicht freigegeben. Tippen geht auch.')}
    if(tot||!auf){strom.getTracks().forEach(t=>t.stop());return}
    const typ=['audio/webm;codecs=opus','audio/mp4','audio/webm'].find(t=>MediaRecorder.isTypeSupported(t))||'',r=new MediaRecorder(strom,typ?{mimeType:typ,audioBitsPerSecond:32000}:{}),l=[];r.ondataavailable=e=>{if(e.data.size)l.push(e.data)};aufnahme=r;stand();clearTimeout(uhr);uhr=setTimeout(()=>{if(r.state==='recording')r.stop()},60000);
    await new Promise(ok=>{r.onstop=ok;r.start(500)});clearTimeout(uhr);strom.getTracks().forEach(t=>t.stop());aufnahme=null;const blob=new Blob(l,{type:r.mimeType||'audio/webm'});if(tot||!auf)return;if(blob.size<800){stand();return antworte('Es war nichts zu hören.')}
    laeuft=true;stand();zeile.placeholder='Wird geschrieben …';
    try{const t=await schreibe(blob);laeuft=false;if(!t)throw Error('Es war nichts zu hören.');zeile.value=t.slice(0,1000);stand();await sende()}catch(e){laeuft=false;antworte(e?.message||'Das Gesprochene kam nicht an. Bitte noch einmal.')}
  }
  async function schreibe(blob){const c=window.MINDS_SUPABASE_CONFIG||{},{data:{session}}=await o.sb.auth.getSession(),f=new FormData();f.append('file',blob,'satz.'+(/mp4/.test(blob.type)?'m4a':'webm'));const a=await fetch(c.url+'/functions/v1/isabella-transcribe',{method:'POST',headers:{apikey:c.publishableKey,Authorization:'Bearer '+session?.access_token},body:f}).catch(()=>null);if(!a?.ok)throw Error('Das Gesprochene kam nicht an. Bitte noch einmal.');return s((await a.json().catch(()=>({}))).text).trim()}

  // ---------- Fragen und zeichnen ----------
  async function sende(){
    const worte=zeile.value.trim();if(!worte||laeuft)return;laeuft=true;antwort=null;stand();const blatt=o.blatt();if(fuer!==blatt){fuer=blatt;vorher=[]}
    try{
      const was=art(),g=grundriss(),lage=lageplan(),t=k=>A.alle(k,o.typen()).map(A.titel),{stand:st,karte}=W.beschreibe(g,{wahl:o.wahl(),geschoss:g.name,aussen:t('aussenwand'),innen:t('innenwand'),decken:t('decke'),dicke:o.womit().dicke,lage,blatt:was,vorher});
      const {data,error}=await o.sb.functions.invoke('office-skizzen-ai',{body:{action:'bauen',skizze_id:o.skizze.id,worte,stand:st}});
      if(error){let c='';try{c=(await error.context?.json())?.error||''}catch{}throw Error(FEHLER[c]||'Das kam nicht an. Bitte noch einmal.')}
      if(tot)return;if(o.blatt()!==blatt)throw Error('Das Blatt hat gewechselt. Bitte noch einmal auf dem richtigen Blatt.');
      // Gezeichnet wird auf dem Stand von jetzt: Was inzwischen dazukam, bleibt.
      const r=data?.result||{},l=r.anweisungen||[],e=zeichne(grundriss(),l,{karte,blatt:was}),dies={auftrag:worte.slice(0,300),antwort:s(r.antwort).slice(0,300)};zeile.value='';vorher=o.blatt()===blatt?[...vorher,dies].slice(-3):[dies];fuer=o.blatt();laeuft=false;antworte([e.getan||!l.length&&!r.verworfen?s(r.antwort):'',...e.nicht,r.verworfen?'Ein Teil davon ließ sich so nicht zeichnen.':''].filter(Boolean).join(' ')||'Daraus wurde nichts. Bitte anders sagen.',e.schritte>0);if(e.bild)o.zeige(e.bild);
    }catch(e){console.warn('Sagen',e);laeuft=false;if(!tot)antworte(e?.message||'Das ging nicht. Bitte noch einmal.')}
    if(!tot&&!feld.hidden&&matchMedia('(pointer:fine)').matches)zeile.focus();
  }
  // Der Grundriss auf dem Blatt, an dem gezeichnet wird; auf einem leeren Blatt ein leerer
  // Das Dach liegt auf dem obersten Geschoss, gleich an welchem man gerade zeichnet; die Treppe von unten zeigt, wo die nächste steht.
  function grundriss(){const d=o.d(),b=o.blatt(),l=R.grund(d)?R.gebaut(d,b):[],n=l.findIndex(g=>g.b.id===b),oben=l.at(-1),unten=l[n-1];if(n>=0)return {...l[n],mk:K.blattVon(d,b)?.mk||0,daecher:oben.daecher,dachauf:oben.b.id,...(oben!==l[n]?{dachueber:G.raeume(oben.waende).aussen.map(u=>[...u.p].reverse())}:{}),...(unten&&unten.n===l[n].n-1?{unten:unten.treppen,untenHoehe:unten.hoehe}:{})};return {waende:[],oeffnungen:[],decken:[],namen:[],treppen:[],daecher:[],name:R.geschossName(R.geschossVon(K.blattVon(d,b))),hoehe:K.blattVon(d,b)?.gh||R.GH,decke:.3}}
  /* Der Lageplan dieses Blatts: Baufenster und Grundstücke aus der Studie, wie sie jetzt ist (sonst aus der Zeichnung), dazu die Baukörper */
  function lageplan(){
    const d=o.d(),b=o.blatt(),x=R.grund(d);if(!x)return {felder:[],koerper:[],nord:0};const hier=K.reihe(d,b).some(q=>q.a==='u'&&q.art==='lage'),u=o.umfeld(),ARTEN={baufenster:'Baufenster',grundstueck:'Grundstück'},zahl={};
    const roh=!hier?[]:u?(u.r.st?.flaechen||[]).filter(f=>ARTEN[f.art]&&!f.aus&&f.p?.length>2).map(f=>[f.art,s(f.name),f.p]):(x.f||[]).filter(f=>ARTEN[f[0]]&&!f[2]).map(f=>[f[0],s(f[1]),f[3].flatMap((c,i)=>i%2?[]:[[x.geo[0]+c/100,x.geo[1]-f[3][i+1]/100]])]);
    const felder=roh.slice(0,40).map(([a,n,p])=>{zahl[a]=(zahl[a]||0)+1;return {art:ARTEN[a],name:n.trim()||ARTEN[a]+' '+zahl[a],p}});
    return {felder,nord:Number(u?u.r.st?.grundlage?.nord:x.geo[4])||0,koerper:R.bauten(d,b).map(e=>({i:e.i,name:s(e.t),...R.mass(x,e),g:e.g||1,dach:e.um?'flach':e.dach||'flach',n:e.n||0,gr:e.gr||''}))};
  }
  function zeichne(g,anweisungen,{karte,lage=lageplan(),blatt=art()}={}){
    if(!anweisungen.length)return {getan:0,nicht:[],schritte:0};if(!R.grund(o.d()))o.massstab(anweisungen.some(q=>q.tun==='koerper')?200:100);const x=R.grund(o.d()),b=o.blatt(),w=o.womit(),finde=(name,art)=>{const n=s(name).trim().toLocaleLowerCase('de'),je={aussen:'aussenwand',innen:'innenwand',decke:'decke'}[art],l=(je?[je]:['aussenwand','innenwand']).flatMap(a=>A.alle(a,o.typen())),t=l.find(q=>A.titel(q).toLocaleLowerCase('de')===n)||l.find(q=>s(q.kuerzel).toLocaleLowerCase('de').replace(' ','')===n.replace(' ','')&&n)||l.find(q=>n.length>2&&A.titel(q).toLocaleLowerCase('de').includes(n));return t?{id:t.id,dicke:A.dicke(t)}:null};
    const r=W.fuehreAus(g,anweisungen,{...w,karte,kennung:()=>K.kennung(),finde,lage,blatt,mitte:R.zuPlan(x,o.mitte()),richtung:o.richtung()}),u=W.unterschied(g,r.m),je=new Map(r.m.waende.map(q=>[q.i,q])),typ=t=>t?{typ:t}:{},ops=[];
    for(const i of u.weg)ops.push(['-',i]);
    for(const q of u.neu.waende)ops.push(['+',{i:q.i,a:'e',e:'wand',b,...R.wandDing(x,q),...typ(q.typ)}]);for(const q of u.anders.waende)ops.push(['~',q.i,{...R.wandDing(x,q),typ:q.typ||null}]);
    for(const q of u.neu.decken)ops.push(['+',{i:q.i,a:'e',e:'decke',b,...R.deckeDing(x,q.p,q.d),...typ(q.typ)}]);for(const q of u.anders.decken)ops.push(['~',q.i,{s:K.rund(q.d*R.mmJeMeter(x),3),typ:q.typ||null}]);
    for(const q of u.neu.oeffnungen)ops.push(['+',{i:q.i,a:'e',e:'oeffnung',art:q.art,an:q.an,b,...R.oeffDing(x,je.get(q.an),q.m,q.w),bh:q.bh,hh:q.hh,...(q.art==='tuer'?{au:q.au||1}:{})}]);for(const q of u.anders.oeffnungen)ops.push(['~',q.i,{...R.oeffDing(x,je.get(q.an),q.m,q.w),bh:q.bh,hh:q.hh}]);
    const ort=q=>{const p=R.zuPapier(x,q.ort);return {x:K.rund(p[0],2),y:K.rund(p[1],2),t:q.t}};for(const q of u.neu.namen)ops.push(['+',{i:q.i,a:'e',e:'raum',b,...ort(q),w:0,v:0}]);for(const q of u.anders.namen)ops.push(['~',q.i,ort(q)]);
    const voll=q=>Object.fromEntries(Object.entries(q).filter(([,v])=>v!==null&&v!==undefined)),treppe=q=>({...R.treppeDing(x,{m:q.m,w:q.w,t:T.rechne(q.e,g.hoehe||R.GH)}),...R.treppeAls(q.e)}),dach=e=>({df:e.form,dn:e.form==='flach'?null:e.n,ue:e.ue,dr:e.first??null});
    for(const q of u.neu.treppen)ops.push(['+',{i:q.i,a:'e',e:'treppe',b,...voll(treppe(q))}]);for(const q of u.anders.treppen)ops.push(['~',q.i,treppe(q)]);
    for(const q of u.neu.daecher)ops.push(['+',{i:q.i,a:'e',e:'dach',b:g.dachauf||b,...R.deckeDing(x,q.p),...voll(dach(q.e))}]);for(const q of u.anders.daecher)ops.push(['~',q.i,dach(q.e)]);if('mk' in u)ops.push(['b',{id:b,mk:u.mk||null}]);
    ops.push(...o.baukoerper(r.koerper));
    // Was als Erstes auf einem freien Blatt entsteht, kommt ganz ins Bild; ein neuer Baukörper ist gewählt und lässt sich gleich ziehen.
    const erst=u.neu.waende.length?!g.waende.length:r.koerper.neu.length>0&&blatt==='leer';if(ops.length)o.tu(ops);const dran=r.koerper.neu.length?'haus':u.neu.daecher.length||u.anders.daecher.length?'dach':u.neu.waende.length?'wand':u.neu.treppen.length?'treppe':'';if(dran)o.modus(dran);let bild=null;if(erst){bild=K.leer();for(const q of ops)if(q[0]==='+')bild=K.vereint(bild,K.ausmass(q[1]))}
    if(r.koerper.neu.length)o.waehle(r.koerper.neu.at(-1).i);else if(dran==='treppe')o.waehle(u.neu.treppen.at(-1).i);let schritte=ops.length;if(r.grundriss&&o.grundriss(r.grundriss))schritte++;
    if(r.geschoss){o.geschossBlatt(r.geschoss.n,r.geschoss.mit?o.aussenwaende():[]);schritte++}return {...r,schritte,bild};
  }

  feld.querySelector('[data-zu]').onclick=()=>oeffne(false);feld.addEventListener('submit',e=>{e.preventDefault();void sende()});zeile.addEventListener('input',()=>{antwort=null;stand()});wort.onclick=e=>{if(!e.target.closest('[data-rueck]'))return;still();o.zurueck()};
  const draussen=e=>{if(!feld.contains(e.target))still()};o.h.addEventListener('pointerdown',draussen,true);mik.onclick=()=>void sprich();vor.onclick=e=>{const b=e.target.closest('[data-b]');if(!b)return;zeile.value=beispiele().find(x=>x[0]===b.dataset.b)[1];stand();void sende()};
  zeile.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')oeffne(false)});
  return {oeffne,zeig,stand:()=>{if(!feld.hidden)stand()},get auf(){return auf},zerstoere(){tot=true;clearTimeout(uhr);clearTimeout(antwortUhr);o.h.removeEventListener('pointerdown',draussen,true);if(aufnahme?.state==='recording')aufnahme.stop();feld.remove()}};
}
window.TBA_SKIZZE_SAGEN=Object.freeze({neu,BEISPIELE});
})();
