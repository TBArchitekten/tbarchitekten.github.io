/* TBA Office · Notizbuch, das Sichern (02.01.2027, Claude; Gari: «si subrayaba algo en el cel no lo veía en la compu y al revés»). Alles steht sofort in der
   Datenbank, unter der Person, nie nur im Browser: Was am Telefon markiert ist, erscheint gleich darauf am Rechner. Ohne Netz bleibt es auf dem Gerät liegen und
   geht hinaus, sobald es geht; was noch wartet, liegt über dem, was vom Server kommt. Tabellen: office_notizbuch_*. window.TBA_NOTIZBUCH_SPEICHER. */
(()=>{
'use strict';
const T='office_notizbuch_',s=v=>v===undefined||v===null?'':String(v),KOPF='id,eigen,titel,autor,jahr,art,kurz,warum,woerter,quelle,quelle_url,archiviert,created_by,created_at,updated_at,sprache,ki,entsteht,inhalt_md5';
const FASSUNG='text_id,sprache,titel,kurz,warum,ki,zu,created_by',MARKE='id,person,text_id,sprache,stellen,zitat,kommentar,geteilt,created_at,updated_at',EINTRAG='id,art,inhalt,daten,am,updated_at',STAND='text_id,absatz,anteil,spaeter,gelesen_am,zuletzt_am';
const neueId=()=>window.TBA_NETZ?.neueId?.()||crypto.randomUUID(),muss=r=>{if(r?.error)throw Object.assign(Error(r.error.message||s(r.error)),{code:r.error.code,riss:window.TBA_NETZ?.riss?.(r)});return r?.data};
// Abgelehnt statt abgerissen: Ein zweiter Versuch ändert daran nichts.
const ENDGUELTIG=/^(42501|23502|23503|23505|23514|22P02|PGRST\d+)$/;

function neu({sb,ich,melde=()=>{}}){
  const texte=new Map(),marken=new Map(),andere=new Map(),stand=new Map(),eintraege=new Map(),inhalte=new Map(),fassungen=new Map(),gezeigt=new Map(),SPRACHEN=window.TBA_NOTIZBUCH_KERN.SPRACHEN,LADE='tba-notizbuch-offen:'+ich;
  let einstellung={},offen=new Map(),laeuft=null,wieder=0,warte=1500,kanal=null,verbunden=false,zu=false,zustand='';
  const sag=(art,text='')=>{if(zustand===art+text)return;zustand=art+text;melde('zustand',{art,text})};
  const OFFLINE='Keine Verbindung. Ihre Markierungen liegen sicher auf diesem Gerät.';

  // ---------- Was noch hinaus muss ----------
  try{offen=new Map((JSON.parse(localStorage.getItem(LADE)||'[]')||[]).filter(x=>Array.isArray(x)&&x[1]?.t))}catch{}
  const merke=()=>{try{if(offen.size)localStorage.setItem(LADE,JSON.stringify([...offen]));else localStorage.removeItem(LADE)}catch{}};
  const LAGER={marken,eintraege,stand};
  function lege(t,id,zeile){offen.set(t+':'+id,{t,id,zeile,n:(offen.get(t+':'+id)?.n||0)+1});merke();if(zustand!=='offline')sag('sichert');void sende()}
  // Was wartet, gilt schon: Es liegt über jedem Stand, der vom Server kommt.
  function drauf(t){for(const x of offen.values())if(x.t===t){if(x.zeile)LAGER[t].set(x.id,{...LAGER[t].get(x.id),...x.zeile});else LAGER[t].delete(x.id)}}
  function sende(){
    if(laeuft||zu)return laeuft;clearTimeout(wieder);
    return laeuft=(async()=>{
      while(offen.size){
        const [k,x]=offen.entries().next().value,q=sb.from(T+x.t);
        const r=x.zeile?await q.upsert({...x.zeile,person:ich},{onConflict:x.t==='stand'?'person,text_id':'id'}):await q.delete().eq('id',x.id);
        if(r.error){
          if(ENDGUELTIG.test(s(r.error.code))){console.warn('Notizbuch sichern',r.error.code,r.error.message);if(offen.get(k)===x){offen.delete(k);merke()}melde('abgelehnt',{t:x.t,id:x.id});continue}
          sag('offline',OFFLINE);wieder=setTimeout(()=>void sende(),warte=Math.min(warte*1.7,30000));return;
        }
        warte=1500;if(offen.get(k)===x){offen.delete(k);merke()}
      }
      sag('gesichert');
    })().catch(e=>{console.warn('Notizbuch sichern',e);sag('offline',OFFLINE);wieder=setTimeout(()=>void sende(),warte=Math.min(warte*1.7,30000))}).finally(()=>{laeuft=null});
  }

  // ---------- Holen ----------
  const alle=f=>window.TBA_NETZ?.alle?window.TBA_NETZ.alle(f):f();
  const fuelle=(lager,zeilen,k,nur=()=>true)=>{const da=new Set(zeilen.map(k));for(const [id,z] of lager)if(nur(z)&&!da.has(id))lager.delete(id);for(const z of zeilen)lager.set(k(z),z)};
  const inFassungen=l=>{for(const z of l){if(!fassungen.has(z.text_id))fassungen.set(z.text_id,new Map());fassungen.get(z.text_id).set(z.sprache,z)}};
  async function lade(){
    const [t,m,e,st,f,ein,g]=await Promise.all([alle(()=>sb.from('office_notizbuch_texte').select(KOPF).eq('archiviert',false).order('created_at',{ascending:false}).order('id')),
      alle(()=>sb.from('office_notizbuch_marken').select(MARKE).eq('person',ich).order('created_at',{ascending:false}).order('id')),
      alle(()=>sb.from('office_notizbuch_eintraege').select(EINTRAG).eq('person',ich).order('am',{ascending:false}).order('id')),sb.from('office_notizbuch_stand').select(STAND).eq('person',ich),
      alle(()=>sb.from('office_notizbuch_fassungen').select(FASSUNG).order('text_id').order('sprache')),sb.from('office_einstellungen').select('wert').eq('user_id',ich).eq('schluessel','notizbuch').maybeSingle(),
      alle(()=>sb.from('office_notizbuch_marken').select('id,text_id,person').eq('geteilt',true).neq('person',ich).order('id'))]);
    fuelle(texte,muss(t),z=>z.id);fuelle(marken,muss(m),z=>z.id);fuelle(eintraege,muss(e),z=>z.id);fuelle(stand,muss(st),z=>z.text_id);fassungen.clear();inFassungen(muss(f));einstellung=ein.data?.wert||{};
    gezeigt.clear();for(const z of g.data||[]){if(!gezeigt.has(z.text_id))gezeigt.set(z.text_id,new Map());const je=gezeigt.get(z.text_id);je.set(z.person,(je.get(z.person)||0)+1)}
    for(const t of Object.keys(LAGER))drauf(t);if(offen.size)void sende();else sag('gesichert');siehNach();
  }

  // ---------- In welcher Sprache ----------
  /* Einmal gewählt, gilt es für alle Texte und auf allen Geräten (office_einstellungen). Gibt es einen Text darin nicht, steht er in seiner eigenen. */
  const sprache=()=>SPRACHEN[einstellung.sprache]?einstellung.sprache:SPRACHEN[s(navigator.language).slice(0,2)]?navigator.language.slice(0,2):'de';
  function setzeSprache(k){if(!SPRACHEN[k]||einstellung.sprache===k)return;einstellung={...einstellung,sprache:k};void sb.from('office_einstellungen').upsert({user_id:ich,schluessel:'notizbuch',wert:einstellung},{onConflict:'user_id,schluessel'}).then(r=>{if(r.error)console.warn('Sprache merken',r.error.message)})}
  const zeigt=(t,k=sprache())=>t.sprache!==k&&fassungen.get(t.id)?.has(k)?k:t.sprache;
  // Titel, Zeile und Empfehlung, wie sie in dieser Sprache heißen; original ist die eigene Sprache des Textes.
  function kopf(t,k){if(!t)return t;const jetzt=zeigt(t,k),f=jetzt===t.sprache?null:fassungen.get(t.id).get(jetzt);return {...t,original:t.sprache,sprache:jetzt,...(f?{titel:f.titel,kurz:f.kurz,warum:f.warum,uebersetzt:f.ki,veraltet:!!f.zu&&f.zu!==t.inhalt_md5}:{})}}
  // Die drei zuerst, in fester Reihe, dann die eigene Sprache des Textes, wenn sie eine andere ist.
  const sprachenVon=t=>[...Object.keys(SPRACHEN).filter(k=>k===t.sprache||fassungen.get(t.id)?.has(k)),...(SPRACHEN[t.sprache]?[]:[t.sprache])];
  // Auch ein Text aus dem Archiv lässt sich über seine Markierungen noch öffnen.
  async function inhalt(id,wunsch){
    const [q,f]=await Promise.all([sb.from('office_notizbuch_texte').select(KOPF+',inhalt').eq('id',id).maybeSingle(),sb.from('office_notizbuch_fassungen').select(FASSUNG).eq('text_id',id)]),z=muss(q);if(!z)return null;const {inhalt:eigener,...rest}=z;if(!z.archiviert)texte.set(id,rest);
    fassungen.delete(id);inFassungen(muss(f));let k=zeigt(rest,wunsch),roh=eigener;if(k!==rest.sprache){const v=muss(await sb.from('office_notizbuch_fassungen').select('inhalt').eq('text_id',id).eq('sprache',k).maybeSingle());if(v)roh=v.inhalt;else k=rest.sprache}
    const B=window.TBA_NOTIZBUCH_KERN.absaetze,bloecke=B(roh),d={...kopf(rest,k),inhalt:roh,bloecke,gleichviel:k===rest.sprache||B(eigener).length===bloecke.length};inhalte.set(id,d);return d;
  }
  async function geteilte(id){const l=muss(await sb.from('office_notizbuch_marken').select(MARKE).eq('text_id',id).eq('geteilt',true).neq('person',ich).order('created_at').limit(500));fuelle(andere,l,z=>z.id,z=>z.text_id===id);return l}
  // Nach einer Pause: was sich in diesem Text getan hat, oder im ganzen Buch
  let holt=null;
  function hole(text=null){return holt||(holt=(async()=>{
    const q=()=>{let f=sb.from('office_notizbuch_marken').select(MARKE).eq('person',ich);if(text)f=f.eq('text_id',text);return f.order('created_at',{ascending:false}).order('id')};
    const [m,e]=await Promise.all([alle(q),text?{data:null}:alle(()=>sb.from('office_notizbuch_eintraege').select(EINTRAG).eq('person',ich).order('am',{ascending:false}).order('id'))]);
    fuelle(marken,muss(m),z=>z.id,z=>!text||z.text_id===text);if(e.data)fuelle(eintraege,muss(e),z=>z.id);drauf('marken');drauf('eintraege');melde('neu',{text});
  })().catch(e=>console.warn('Notizbuch holen',e?.message)).finally(()=>{holt=null}))}

  // ---------- Die KI des Notizbuchs (office-notizbuch-ai) ----------
  // Was Minuten dauert, schreibt zuletzt noch in die Datenbank: Dafür muss die Anmeldung so lange halten.
  async function rufe(was){
    const c=window.MINDS_SUPABASE_CONFIG||{};let {data:{session}}=await sb.auth.getSession();if(was.action!=='frage'&&session?.expires_at*1000-Date.now()<9e5)session=(await sb.auth.refreshSession().catch(()=>null))?.data?.session||session;
    return fetch(c.url+'/functions/v1/office-notizbuch-ai',{method:'POST',headers:{apikey:c.publishableKey,Authorization:'Bearer '+session?.access_token,'Content-Type':'application/json'},body:JSON.stringify(was)});
  }
  async function lies(r,jedes){const l=r.body.getReader(),schrift=new TextDecoder();let rest='';while(true){const {done,value}=await l.read();if(done)return;const z=(rest+schrift.decode(value,{stream:true})).split('\n\n');rest=z.pop();for(const x of z){let e;try{e=JSON.parse(x.replace(/^data: ?/,''))}catch{continue}jedes(e)}}}
  const grund=async r=>{try{return s((await r.json()).error)}catch{return ''}};
  /* Ein Text in einer anderen Sprache: wirft {grund}, wenn es nicht geht. Reißt die Verbindung, arbeitet der Server weiter; dann steht die Fassung bald in der Datenbank. */
  async function uebersetze(id,k,fortschritt=()=>{}){
    let ende=false,panne='';
    try{const r=await rufe({action:'fassung',text_id:id,sprache:k});if(!r.ok)throw {grund:await grund(r)||'ki'};if(!/event-stream/.test(r.headers.get('content-type')||''))return;await lies(r,e=>{if(e.von)fortschritt(e.fertig,e.von);if(e.ende)ende=true;if(e.fehler)panne=e.fehler})}catch(e){if(e?.grund)throw e;console.warn('Übersetzen',e?.message)}
    if(panne)throw {grund:panne};
    for(let i=0;!ende&&i<40;i++){await new Promise(ok=>setTimeout(ok,4000));const {data}=await sb.from('office_notizbuch_fassungen').select('zu').eq('text_id',id).eq('sprache',k).maybeSingle();ende=!!data&&data.zu===texte.get(id)?.inhalt_md5}
    if(!ende)throw {grund:'zeit'};
  }
  // Eine Lektüre schreiben lassen: Die Zeile steht sofort in der Liste, fertig wird sie von allein.
  async function lektuere({id=neueId(),thema,interesse='',sprache:k}){const r=await rufe({action:'lektuere',text_id:id,thema,interesse,sprache:k}).catch(()=>null);if(!r?.ok)throw {grund:r?await grund(r)||'ki':'netz'};for(const z of muss(await sb.from('office_notizbuch_texte').select(KOPF).in('id',[id])))texte.set(z.id,z);siehNach();return id}
  const schreibtNoch=t=>!!t?.entsteht&&!t.entsteht.fehler&&Date.now()-Date.parse(t.entsteht.seit)<9*60000;let sieht=0;
  function siehNach(){
    clearTimeout(sieht);const ids=[...texte.values()].filter(schreibtNoch).map(t=>t.id);if(!ids.length||zu)return;
    sieht=setTimeout(async()=>{
      if(document.visibilityState==='visible')try{const l=muss(await sb.from('office_notizbuch_texte').select(KOPF).in('id',ids));let anders=false;for(const id of ids){const z=l.find(x=>x.id===id),a=texte.get(id);if(JSON.stringify(z?.entsteht)===JSON.stringify(a?.entsteht))continue;anders=true;if(!z){texte.delete(id);continue}texte.set(id,z);if(!z.entsteht)melde('lektuere',{id,titel:z.titel})}if(anders||ids.some(id=>!schreibtNoch(texte.get(id))))melde('neu',{})}catch(e){console.warn('Lektüre',e?.message)}
      siehNach();
    },5000);
  }

  // ---------- Auf jedem Gerät gleich ----------
  let offenerText=null;const wartet=(t,id)=>offen.has(t+':'+id);
  function verbinde(){
    if(!sb.channel||kanal)return;
    const nimm=(t,lager,spalten)=>p=>{const id=p.new?.id||p.old?.id;if(!id||wartet(t,id))return;if(p.eventType==='DELETE'){if(!lager.delete(id)&&!(t==='marken'&&andere.delete(id)))return}
      else{if(p.new.person!==ich)return;const z=Object.fromEntries(spalten.split(',').map(k=>[k,p.new[k]])),a=lager.get(id);if(a&&s(a.updated_at)>=s(z.updated_at))return;lager.set(id,z)}melde('neu',{von:'anderem Gerät'})};
    const m=nimm('marken',marken,MARKE),e=nimm('eintraege',eintraege,EINTRAG);kanal=sb.channel('notizbuch-'+ich);
    for(const [t,f] of [['marken',m],['eintraege',e]])for(const event of ['INSERT','UPDATE','DELETE'])kanal.on('postgres_changes',{event,schema:'public',table:T+t,...(event==='DELETE'?{}:{filter:'person=eq.'+ich})},f);
    kanal.subscribe(st=>{const neuDa=st==='SUBSCRIBED'&&!verbunden;verbunden=st==='SUBSCRIBED';if(neuDa)void hole(offenerText)});
  }
  const wach=()=>{if(document.visibilityState==='visible'){void sende();void hole(offenerText)}},online=()=>{warte=1500;void sende()};
  document.addEventListener('visibilitychange',wach);addEventListener('online',online);const takt=setInterval(()=>{if(document.visibilityState==='visible'&&!verbunden)void hole(offenerText)},25000);

  return {texte,marken,andere,stand,eintraege,inhalte,fassungen,gezeigt,kopf,sprachenVon,setzeSprache,get sprache(){return sprache()},rufe,lies,uebersetze,lektuere,schreibtNoch,lade,inhalt,geteilte,hole,verbinde,neueId,
    get offen(){return offen.size},set offenerText(id){offenerText=id},
    vonText:id=>[...marken.values()].filter(m=>m.text_id===id),
    marke(z){const a=marken.get(z.id),m={id:z.id,text_id:z.text_id,sprache:z.sprache||null,stellen:z.stellen,zitat:z.zitat,kommentar:s(z.kommentar),geteilt:!!z.geteilt,created_at:a?.created_at||z.created_at||new Date().toISOString()};marken.set(z.id,{...m,person:ich,updated_at:new Date().toISOString()});lege('marken',z.id,m);return marken.get(z.id)},
    markeWeg(id){const a=marken.get(id);marken.delete(id);lege('marken',id,null);return a},
    eintrag(z){const a=eintraege.get(z.id),e={id:z.id,art:z.art||'text',inhalt:s(z.inhalt),daten:z.daten||{},am:a?.am||z.am||new Date().toISOString()};eintraege.set(z.id,{...e,updated_at:new Date().toISOString()});lege('eintraege',z.id,e);return e},
    eintragWeg(id){const a=eintraege.get(id);eintraege.delete(id);lege('eintraege',id,null);return a},
    merkeStand(id,x){const z={absatz:0,anteil:0,spaeter:false,gelesen_am:null,zuletzt_am:null,...stand.get(id),...x,text_id:id};stand.set(id,z);lege('stand',id,z);return z},
    async textAnlegen(z){const d=muss(await sb.from('office_notizbuch_texte').insert({id:neueId(),...z,created_by:ich}).select(KOPF).single());texte.set(d.id,d);return d},
    async textAendern(id,z){const d=muss(await sb.from('office_notizbuch_texte').update(z).eq('id',id).select(KOPF).maybeSingle());if(!d)throw Error('Diesen Text kann nur ändern, wer ihn angelegt hat.');if(d.archiviert)texte.delete(id);else texte.set(id,d);inhalte.delete(id);return d},
    async fassungAendern(id,k,z){const d=muss(await sb.from('office_notizbuch_fassungen').update(z).eq('text_id',id).eq('sprache',k).select(FASSUNG).maybeSingle());if(!d)throw Error('Diese Fassung kann nur ändern, wer den Text angelegt hat.');inFassungen([d]);inhalte.delete(id);return d},
    async textWeg(id){muss(await sb.from('office_notizbuch_texte').delete().eq('id',id));texte.delete(id);inhalte.delete(id);for(const [k,m] of marken)if(m.text_id===id)marken.delete(k)},
    // Gespräche: neu geholt, wenn jemand sie ansieht
    gespraeche:async()=>muss(await sb.from('office_notizbuch_gespraeche').select('id,text_id,ding,thema_id,titel,created_at,updated_at').eq('person',ich).order('updated_at',{ascending:false}).limit(200)),
    nachrichten:async id=>muss(await sb.from('office_notizbuch_nachrichten').select('nr,kennung,wer,inhalt,dazu,created_at').eq('gespraech_id',id).order('nr',{ascending:true}).limit(1000)),
    gespraechWeg:async id=>{muss(await sb.from('office_notizbuch_gespraeche').delete().eq('id',id))},
    async flush(){await Promise.race([sende()||Promise.resolve(),new Promise(ok=>setTimeout(ok,4000))])},
    schliesse(){zu=true;clearInterval(takt);clearTimeout(wieder);clearTimeout(sieht);document.removeEventListener('visibilitychange',wach);removeEventListener('online',online);if(kanal){try{void sb.removeChannel(kanal)}catch{}kanal=null}}};
}
window.TBA_NOTIZBUCH_SPEICHER=Object.freeze({neu,neueId});
})();
