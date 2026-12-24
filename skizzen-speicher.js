/* TBA Office · Skizzenbuch, das Sichern (23.12.2026, Claude). Jeder Schritt liegt zuerst auf dem Gerät und geht dann ins Office: Ohne Netz
   zeichnet man weiter, und nichts geht verloren. Was andere in derselben Skizze zeichnen, kommt von selbst dazu.
   Tabellen: office_skizzen (eine Zeile je Skizze), office_skizze_schritte (nur anfügen; kennung vergibt das Gerät). window.TBA_SKIZZE_SPEICHER. */
(()=>{
'use strict';
const K=window.TBA_SKIZZE_KERN,D=()=>window.TBA_AUSTAUSCH_DATEIEN,BUCKET='minds-work',FELDER='id,project_id,eigen,titel,merkmale,lesetext,angeheftet,archiviert,created_by,created_at,updated_by,updated_at';
const s=v=>v===undefined||v===null?'':String(v),muss=r=>{if(r?.error)throw Object.assign(Error(r.error.message||s(r.error)),{code:r.error.code});return r?.data};

// ---------- Auf dem Gerät ----------
let db=null;const ersatz={offen:new Map(),dateien:new Map()}; // ohne IndexedDB (privates Fenster): im Speicher der Seite
const oeffneDb=()=>db||(db=new Promise((ok,nein)=>{const r=indexedDB.open('tba-skizzen',1);r.onupgradeneeded=()=>{for(const n of ['offen','dateien'])r.result.createObjectStore(n,{keyPath:'id'})};r.onsuccess=()=>ok(r.result);r.onerror=()=>nein(r.error)}).catch(e=>{console.warn('Gerätespeicher',e);return null}));
async function amGeraet(lade,schreibt,fn,sonst){
  const d=await oeffneDb();if(!d)return sonst(ersatz[lade]);
  try{return await new Promise((ok,nein)=>{const t=d.transaction(lade,schreibt?'readwrite':'readonly'),q=fn(t.objectStore(lade));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>nein(t.error)})}catch(e){console.warn('Gerätespeicher',e);return sonst(ersatz[lade])}
}
const lege=(lade,z)=>amGeraet(lade,true,q=>q.put(z),m=>{m.set(z.id,z)}),nimmWeg=(lade,id)=>amGeraet(lade,true,q=>q.delete(id),m=>{m.delete(id)}),alles=lade=>amGeraet(lade,false,q=>q.getAll(),m=>[...m.values()]);

// ---------- Übersicht ----------
async function liste(sb,{projekt=null,ich,archiv=false,hoechstens=600}){let q=sb.from('office_skizzen').select(FELDER).eq('archiviert',archiv);q=projekt?q.eq('project_id',projekt):q.eq('eigen',ich);return muss(await q.order('angeheftet',{ascending:false}).order('updated_at',{ascending:false}).limit(hoechstens))||[]}
async function vorschauen(sb,ids){const m=new Map();for(let i=0;i<ids.length;i+=12)for(const z of muss(await sb.from('office_skizzen').select('id,vorschau').in('id',ids.slice(i,i+12)))||[])m.set(z.id,z.vorschau||'');return m}
async function anlegen(sb,{projekt=null,ich,titel='',merkmale={},stapel=[]}){
  // Die Kennung kommt von hier: Reißt das Netz beim Anlegen, schickt es shared/netz.js noch einmal, und es entsteht trotzdem nur eine Skizze.
  const z=muss(await sb.from('office_skizzen').insert({id:window.TBA_NETZ?.neueId?.()||crypto.randomUUID(),project_id:projekt,eigen:projekt?null:ich,titel,merkmale,created_by:ich}).select(FELDER).single());
  if(stapel.length)muss(await sb.from('office_skizze_schritte').upsert(stapel.map(was=>({skizze_id:z.id,kennung:K.kennung(16),was,person:ich})),{onConflict:'skizze_id,kennung',ignoreDuplicates:true}));return z;
}
const eine=async(sb,id)=>muss(await sb.from('office_skizzen').select(FELDER).eq('id',id).maybeSingle());
const aendere=async(sb,id,x)=>muss(await sb.from('office_skizzen').update(x).eq('id',id).select(FELDER).maybeSingle());
const loesche=async(sb,id)=>muss(await sb.from('office_skizzen').delete().eq('id',id));
async function schritte(sb,id,{ab=0}={}){const l=[];for(let bis=ab;;){const r=muss(await sb.from('office_skizze_schritte').select('nr,kennung,was,person,created_at').eq('skizze_id',id).gt('nr',bis).order('nr',{ascending:true}).limit(1000))||[];l.push(...r);if(r.length<1000)return l;bis=r.at(-1).nr}}
const holDatei=async(sb,x)=>{if(x.datei)return (await D().laden(sb,x.datei)).blob;const {data,error}=await sb.storage.from(BUCKET).download(x.pfad);if(error||!data)throw Error('Die Unterlage lässt sich nicht laden.');return data};
/* Eine neue Unterlage: im Projekt als Datei im Ordner «Skizzen» des Desktops, sonst im eigenen Bereich, den nur die Person selbst liest. */
async function ablegen(sb,{projekt,ich,skizze,blob,name}){
  if(projekt){const ordnerId=await D().ordner(sb,projekt,['Skizzen']),d=await D().ablegen({sb,ich,projekt,ordnerId,blob,name,meta:{skizzen:skizze}});return {datei:d.id}}
  const pfad=ich+'/personal/skizzen/'+skizze+'/'+Date.now().toString(36)+'-'+K.kennung(6)+'-'+D().sicher(name);muss(await sb.storage.from(BUCKET).upload(pfad,blob,{contentType:blob.type||'application/octet-stream',upsert:false}));return {pfad};
}
/* Eine Kopie, auch aus dem eigenen Buch in ein Projekt: Eigene Unterlagen werden dabei Dateien des Projekts, damit das Team sie sieht. */
async function kopiere(sb,{von,projekt=null,ich,titel}){
  const d=K.ausSchritten(await schritte(sb,von.id)),neu=new Map(),z=await anlegen(sb,{projekt,ich,titel,merkmale:von.merkmale||{}});
  try{
  for(const x of d.dinge.values()){if(x.a!=='u'||!(x.pfad||x.datei)||(x.datei&&projekt&&projekt===von.project_id))continue;const k=x.datei||x.pfad;if(!neu.has(k))neu.set(k,await ablegen(sb,{projekt,ich,skizze:z.id,blob:await holDatei(sb,x),name:x.name||'Unterlage'}))}
  const wandle=x=>{if(x.a!=='u'||!neu.has(x.datei||x.pfad))return x;const {datei,pfad,...rest}=x;return {...rest,...neu.get(datei||pfad)}};
  for(const was of K.alsSchritte(d,{wandle}))muss(await sb.from('office_skizze_schritte').upsert({skizze_id:z.id,kennung:K.kennung(16),was,person:ich},{onConflict:'skizze_id,kennung',ignoreDuplicates:true}));
  }catch(e){try{await aendere(sb,z.id,{archiviert:true});await loesche(sb,z.id)}catch{}throw e} // Eine halbe Kopie bleibt nicht liegen
  const v=(await vorschauen(sb,[von.id]).catch(()=>new Map())).get(von.id),dazu={...(v?{vorschau:v}:{}),...(von.lesetext?{lesetext:von.lesetext}:{})};return Object.keys(dazu).length?await aendere(sb,z.id,dazu).catch(()=>z)||z:z;
}

// ---------- Was eine Person eingestellt hat, auf jedem Gerät gleich (office_einstellungen) ----------
const einstellung=async(sb,ich,schluessel)=>muss(await sb.from('office_einstellungen').select('wert,updated_at').eq('user_id',ich).eq('schluessel',schluessel).maybeSingle());
const merkeEinstellung=async(sb,ich,schluessel,wert)=>muss(await sb.from('office_einstellungen').upsert({user_id:ich,schluessel,wert},{onConflict:'user_id,schluessel'}).select('updated_at').single());

// ---------- Eine offene Skizze ----------
/* melde('zustand',{art:'gesichert'|'sichert'|'offline'|'gesperrt',text}) · ('fremd',zeilen) · ('dabei',[{name}]) · ('datei',{lokal,ding,...}) */
function sitzung({sb,ich,name='',skizze,melde=()=>{}}){
  const d=K.dokument(),offen=new Map(),eigene=new Set(),kennt=new Set(),dateien=new Map();let puffer=[],gross=0,uhr=0,laeuft=null,kanal=null,zu=false,zustand='',warte=1500,wieder=0,verbunden=false,personen=new Map();
  const sag=(art,text='')=>{if(zustand===art+text)return;zustand=art+text;melde('zustand',{art,text})};
  async function lade(){
    for(const z of await schritte(sb,skizze.id)){kennt.add(z.nr);eigene.add(z.kennung);K.ausSchritten([z],d)}
    // Was von einem früheren Mal noch auf dem Gerät liegt
    const rest=(await alles('offen')||[]).filter(z=>z.skizze===skizze.id&&z.ich===ich).sort((a,b)=>a.zeit-b.zeit);
    for(const z of rest){if(eigene.has(z.kennung)){void nimmWeg('offen',z.id);continue}for(const o of z.was)try{K.schritt(d,o)}catch{}offen.set(z.kennung,z);eigene.add(z.kennung)}
    for(const f of (await alles('dateien')||[]).filter(f=>f.skizze===skizze.id&&f.ich===ich))dateien.set(f.id,f);
    if(offen.size)void sende();else sag('gesichert');return d;
  }
  function dazu(ops){
    if(!ops.length)return;puffer.push(...ops);gross+=JSON.stringify(ops).length;if(zustand!=='offline')sag('sichert');clearTimeout(uhr);if(gross>200000)stapel();else uhr=setTimeout(stapel,900);
  }
  function stapel(){
    clearTimeout(uhr);if(!puffer.length)return;const kennung=K.kennung(16),z={id:skizze.id+'/'+kennung,kennung,skizze:skizze.id,ich,was:puffer,zeit:Date.now()+offen.size/1000};puffer=[];gross=0;offen.set(kennung,z);eigene.add(kennung);void lege('offen',z);void sende();
  }
  function sende(){
    if(laeuft||zu)return laeuft;clearTimeout(wieder);
    return laeuft=(async()=>{
      while(offen.size){
        const l=[];let g=0;for(const z of offen.values()){const n=JSON.stringify(z.was).length;if(l.length&&(g+n>900000||l.length>=25))break;l.push(z);g+=n}
        const r=await sb.from('office_skizze_schritte').upsert(l.map(z=>({skizze_id:skizze.id,kennung:z.kennung,was:z.was,person:ich})),{onConflict:'skizze_id,kennung',ignoreDuplicates:true}).select('nr,kennung');
        if(r.error){
          if(['42501','23503','23514'].includes(s(r.error.code))){sag('gesperrt','Diese Skizze lässt sich nicht mehr sichern. Bitte als Bild herunterladen.');return}
          sag('offline','Keine Verbindung. Ihre Striche liegen sicher auf diesem Gerät.');wieder=setTimeout(()=>void sende(),warte=Math.min(warte*1.7,30000));return;
        }
        const nr=new Map((r.data||[]).map(z=>[z.kennung,z.nr])),fehlt=l.filter(z=>!nr.has(z.kennung)).map(z=>z.kennung);
        if(fehlt.length)for(const z of (await sb.from('office_skizze_schritte').select('nr,kennung').eq('skizze_id',skizze.id).in('kennung',fehlt)).data||[])nr.set(z.kennung,z.nr);
        for(const z of l){const n=nr.get(z.kennung);if(n){if(K.bestaetigt(d,z.was,n))melde('fremd',[]);kennt.add(n)}offen.delete(z.kennung);void nimmWeg('offen',z.id)}
        warte=1500;
      }
      if(!puffer.length&&!dateien.size)sag('gesichert');
    })().catch(e=>{console.warn('Sichern',e);sag('offline','Keine Verbindung. Ihre Striche liegen sicher auf diesem Gerät.');wieder=setTimeout(()=>void sende(),warte=Math.min(warte*1.7,30000))}).finally(()=>{laeuft=null});
  }
  function nimm(zeilen){const l=zeilen.filter(z=>z&&!kennt.has(z.nr)&&!eigene.has(z.kennung)&&Array.isArray(z.was));for(const z of zeilen)if(z)kennt.add(z.nr);if(l.length){d.bis=Math.max(d.bis,...l.map(z=>z.nr));melde('fremd',l)}}
  // Nummern werden vergeben, bevor eine Zeile sichtbar ist: Deshalb schaut es ein Stück zurück.
  let holt=null;const hole=()=>holt||(holt=(async()=>{nimm(await schritte(sb,skizze.id,{ab:Math.max(0,d.bis-60)}))})().catch(()=>{}).finally(()=>{holt=null}));
  function verbinde(){
    if(!sb.channel||kanal)return;
    kanal=sb.channel('skizze-'+skizze.id,{config:{presence:{key:ich}}})
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'office_skizze_schritte',filter:'skizze_id=eq.'+skizze.id},p=>{if(Array.isArray(p.new?.was))nimm([p.new]);else void hole()})
      .on('presence',{event:'sync'},()=>{const st=kanal.presenceState?.()||{};personen=new Map(Object.entries(st).filter(([k])=>k!==ich).map(([k,l])=>[k,l[0]?.name||'']));melde('dabei',[...personen.values()])})
      .subscribe(st=>{verbunden=st==='SUBSCRIBED';if(verbunden){void kanal.track?.({name});void hole()}});
  }
  const wach=()=>{if(document.visibilityState==='hidden'){stapel();melde('geht')}else{void sende();void hole()}},online=()=>{warte=1500;void sende();for(const f of dateien.values())void uebertrage(f)},weg=()=>stapel();
  document.addEventListener('visibilitychange',wach);addEventListener('online',online);addEventListener('pagehide',weg);const takt=setInterval(()=>{if(document.visibilityState==='visible'&&!verbunden)void hole()},25000);

  // ---------- Neue Unterlagen ----------
  async function uebertrage(f){
    if(f.laeuft||zu)return;f.laeuft=true;
    try{const {laeuft:_,...z}=f;const o=await ablegen(sb,{projekt:skizze.project_id,ich,skizze:skizze.id,blob:z.blob,name:z.name});dateien.delete(f.id);void nimmWeg('dateien',f.id);melde('datei',{lokal:f.id,ding:f.ding,...o});if(!puffer.length&&!offen.size)sag('gesichert')}
    catch(e){console.warn('Unterlage sichern',e);f.laeuft=false;if(!zu)setTimeout(()=>void uebertrage(f),15000);sag('offline','Eine Unterlage ist noch nicht übertragen. Sie liegt sicher auf diesem Gerät.')}
  }
  return {dok:d,lade,dazu,stapel,verbinde,hole,
    get offen(){return offen.size+(puffer.length?1:0)+dateien.size},dateien:()=>[...dateien.values()],
    datei({lokal,blob,name:n,ding}){const f={id:lokal,skizze:skizze.id,ich,blob,name:n,ding};dateien.set(lokal,f);sag('sichert');void lege('dateien',f);void uebertrage(f)},
    uebertrageAlle(){for(const f of dateien.values())void uebertrage(f)},
    async ende(){stapel();await Promise.race([sende()||Promise.resolve(),new Promise(ok=>setTimeout(ok,5000))])},
    schliesse(){stapel();clearInterval(takt);clearTimeout(wieder);document.removeEventListener('visibilitychange',wach);removeEventListener('online',online);removeEventListener('pagehide',weg);if(kanal){try{void sb.removeChannel(kanal)}catch{}kanal=null}
      // Was noch unterwegs ist, geht zu Ende; danach ist die Sitzung zu.
      Promise.resolve(laeuft||sende()).finally(()=>{zu=true})}};
}
// Skizzen, von denen auf diesem Gerät noch etwas liegt (nach einem Abbruch ohne Netz)
async function liegengeblieben(ich){return [...new Set([...(await alles('offen')||[]),...(await alles('dateien')||[])].filter(z=>z.ich===ich).map(z=>z.skizze))]}
window.TBA_SKIZZE_SPEICHER=Object.freeze({liste,vorschauen,anlegen,eine,aendere,loesche,schritte,holDatei,ablegen,kopiere,einstellung,merkeEinstellung,sitzung,liegengeblieben});
})();
