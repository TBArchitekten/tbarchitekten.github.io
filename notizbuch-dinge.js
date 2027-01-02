/* TBA Office · Notizbuch, die Dinge im Buch (02.01.2027, Claude; Gari: «juntar todo en un tipo de libreta»): markierte Stellen, Gedanken, Bilder, Seiten aus Papier,
   Links und eigene Skizzen als eine Reihe. Markierungen und Skizzen stehen von selbst darin; Bilder liegen verkleinert im eigenen Bereich des Speichers
   (<Person>/personal/notizbuch/…). Was darauf zu sehen ist und welche Themen zusammengehören, sagt die KI (office-notizbuch-ai: bild, ordnen); was die Person selbst
   ändert, gilt mehr. window.TBA_NOTIZBUCH_DINGE. */
(()=>{
'use strict';
const K=window.TBA_NOTIZBUCH_KERN,BUCKET='minds-work',s=v=>v===undefined||v===null?'':String(v),muss=r=>{if(r?.error)throw Object.assign(Error(r.error.message||s(r.error)),{code:r.error.code});return r?.data};
const GROSS=2000,KLEIN=640,THEMA='id,name,satz,von,fest,aufgeloest,created_at,updated_at',GESEHEN='ding,was,titel,beschreibung,lesetext,worte,updated_at',SKIZZE='id,titel,lesetext,created_at,updated_at';

// ---------- Ein Bild wird klein genug ----------
async function verkleinert(file){
  const vor=await Promise.resolve(window.MINDS_DATEI_VORBEREITUNG?.vorbereiten?.(file)).catch(()=>null),f=vor?.file||file;let b;
  try{b=await createImageBitmap(f,{imageOrientation:'from-image'})}catch{throw Error(/hei[cf]/i.test(f.type+f.name)?'Dieses Format (HEIC) öffnet hier nur ein iPhone, iPad oder Mac.':'Dieses Bild lässt sich nicht lesen.')}
  const male=(seite,guete)=>new Promise((ok,nein)=>{const k=Math.min(1,seite/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(b.width*k));c.height=Math.max(1,Math.round(b.height*k));const x=c.getContext('2d');x.fillStyle='white';x.fillRect(0,0,c.width,c.height);x.drawImage(b,0,0,c.width,c.height);c.toBlob(o=>o?ok({blob:o,b:c.width,h:c.height}):nein(Error('Das Bild ließ sich nicht verkleinern.')),'image/jpeg',guete)});
  const gross=await male(GROSS,.86),klein=await male(KLEIN,.8);
  // Die mittlere Farbe steht da, bis das Bild geladen ist.
  const c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('2d');x.fillStyle='white';x.fillRect(0,0,1,1);x.drawImage(b,0,0,1,1);const [r,g,bl]=x.getImageData(0,0,1,1).data;b.close?.();return {gross,klein,farbe:'#'+[r,g,bl].map(n=>n.toString(16).padStart(2,'0')).join('')};
}

function neu({sb,ich,V,melde:sag=()=>{}}){
  // Gesichert wird auch dann, wenn beim Zeichnen etwas schiefgeht.
  const melde=(art,x)=>{try{sag(art,x)}catch(e){console.error('Notizbuch zeigen',e)}};
  const gesehen=new Map(),themen=new Map(),zu=new Map(),skizzen=new Map(),urls=new Map(),hier=new Map(),versteckt=new Map(),ABLAGE='tba-notizbuch-weg:'+ich;let bis='',uhr=0,ordnet=false,da=false; // zu: Ding → Thema → herausgenommen?
  const T=n=>sb.from('office_notizbuch_'+n),alle=f=>window.TBA_NETZ?.alle?window.TBA_NETZ.alle(f):f(),lege=(t,d,raus)=>{if(!zu.has(d))zu.set(d,new Map());zu.get(d).set(t,raus)},holeZeilen=async f=>muss(await alle(f));

  // ---------- Holen ----------
  const skizzenZeilen=()=>alle(()=>sb.from('office_skizzen').select(SKIZZE).eq('eigen',ich).eq('archiviert',false).order('created_at',{ascending:false}).order('id'));
  function nimmSkizzen(l){const alt=new Map(skizzen);skizzen.clear();for(const x of l)skizzen.set(x.id,{...x,vorschau:alt.get(x.id)?.updated_at===x.updated_at?alt.get(x.id).vorschau:undefined})}
  async function lade(){
    const [g,t,z,o,sk]=await Promise.all([holeZeilen(()=>T('gesehen').select(GESEHEN).eq('person',ich).order('ding')),holeZeilen(()=>T('themen').select(THEMA).eq('person',ich).order('created_at').order('id')),
      holeZeilen(()=>T('zuordnung').select('thema_id,ding,raus').eq('person',ich).order('thema_id').order('ding')),T('ordnung').select('bis').eq('person',ich).maybeSingle(),skizzenZeilen()]);
    gesehen.clear();for(const x of g)gesehen.set(x.ding,x);themen.clear();for(const x of t)themen.set(x.id,x);zu.clear();for(const x of z)lege(x.thema_id,x.ding,x.raus);bis=s(o.data?.bis);if(!sk.error)nimmSkizzen(sk.data||[]);da=true;raeumeAuf();
  }
  const holeSkizzen=async()=>{const r=await skizzenZeilen();if(!r.error)nimmSkizzen(r.data||[])};

  // ---------- Alles in einer Reihe, das Neueste zuerst ----------
  // → {id, art: marke|gedanke|bild|link|skizze, am, worte (der Person), g (was Sofia sah), m|e|z (die Zeile dahinter), t (der Text einer Stelle)}
  const textVon=id=>V.texte.has(id)?V.kopf(V.texte.get(id)):V.inhalte.get(id),ausMarke=m=>({id:m.id,art:'marke',am:m.created_at,worte:s(m.kommentar).trim(),m,t:textVon(m.text_id)}),ausEintrag=e=>({id:e.id,art:e.art==='bild'||e.art==='skizze'?'bild':e.art==='link'?'link':'gedanke',am:e.am,worte:s(e.inhalt).trim(),e,g:gesehen.get(e.id)}),ausSkizze=z=>({id:z.id,art:'skizze',am:z.created_at,worte:'',z,g:gesehen.get(z.id)});
  const liste=()=>[...[...V.marken.values()].map(ausMarke),...[...V.eintraege.values()].map(ausEintrag),...[...skizzen.values()].map(ausSkizze)].filter(d=>!versteckt.has(d.id)).sort((a,b)=>s(b.am).localeCompare(s(a.am)));
  // Mit ganzer Kennung oder mit den acht Zeichen, mit denen Sofia darauf zeigt
  function ding(id){if(id?.length===8)id=[...V.eintraege.keys(),...V.marken.keys(),...skizzen.keys()].find(k=>k.startsWith(id));if(!id||versteckt.has(id))return null;return V.eintraege.has(id)?ausEintrag(V.eintraege.get(id)):V.marken.has(id)?ausMarke(V.marken.get(id)):skizzen.has(id)?ausSkizze(skizzen.get(id)):null}
  const host=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch{return s(u)}},kurz=(t,n=60)=>{const k=s(t).replace(/\s+/g,' ').trim();return k.length>n?k.slice(0,n-1).trimEnd()+'…':k};
  const titel=d=>d.art==='skizze'?s(d.z.titel).trim()||s(d.g?.titel)||'Skizze':d.art==='bild'?s(d.g?.titel)||kurz(d.worte,40)||'Bild':d.art==='link'?s(d.e.daten?.titel)||host(d.e.daten?.url):d.art==='marke'?'«'+kurz(d.m.zitat,46)+'»':kurz(d.worte,46);
  const suchtext=d=>[d.worte,d.g?.titel,d.g?.beschreibung,d.g?.lesetext,d.g?.worte,d.m?.zitat,d.t?.titel,d.t?.autor,d.z?.titel,d.z?.lesetext,d.e?.daten?.url,d.e?.daten?.titel,...themenVon(d.id).map(t=>t.name)].map(s).join(' ');

  // ---------- Themen ----------
  const inThema=id=>new Set([...zu].filter(([,m])=>m.get(id)===false).map(([d])=>d)),themenVon=id=>[...zu.get(id)||[]].filter(([,raus])=>!raus).map(([t])=>themen.get(t)).filter(t=>t&&!t.aufgeloest);
  // Wo zuletzt etwas dazukam, steht oben; ein leeres bleibt nur stehen, wenn die Person es angelegt hat.
  function themenListe(){const l=liste();return [...themen.values()].filter(t=>!t.aufgeloest).map(t=>{const x=inThema(t.id),dinge=l.filter(d=>x.has(d.id));return {...t,dinge,am:dinge[0]?.am||t.created_at}}).filter(t=>t.dinge.length||t.von==='ich').sort((a,b)=>s(b.am).localeCompare(s(a.am)))}
  const spalte=d=>({eintrag_id:null,marke_id:null,skizze_id:null,[d.art==='marke'?'marke_id':d.art==='skizze'?'skizze_id':'eintrag_id']:d.id}); // alle drei in jeder Zeile: sonst nimmt die Datenbank mehrere auf einmal nicht an
  async function setze(tid,d,raus){const z={thema_id:tid,ding:d.id,person:ich,...spalte(d),von:'ich',raus};muss(await T('zuordnung').upsert(z,{onConflict:'thema_id,ding'}).select('ding'));lege(tid,d.id,raus)}
  async function themaNeu(name,satz=''){const t=muss(await T('themen').insert({person:ich,name:s(name).trim().slice(0,80),satz:s(satz).trim().slice(0,400),von:'ich',fest:true}).select(THEMA).single());themen.set(t.id,t);return t}
  async function themaAendern(id,x){const t=muss(await T('themen').update({...x,fest:true}).eq('id',id).select(THEMA).maybeSingle());if(t)themen.set(id,t);return t}
  // Ein eigenes Thema geht ganz. Eines von der KI bleibt als aufgelöst stehen: Sonst legte sie es beim nächsten Mal wieder an.
  async function themaWeg(id){
    const t=themen.get(id);if(t?.von==='ki'){muss(await T('themen').update({aufgeloest:true}).eq('id',id).select('id'));muss(await T('zuordnung').delete().eq('thema_id',id));themen.set(id,{...t,aufgeloest:true})}else{muss(await T('themen').delete().eq('id',id));themen.delete(id)}
    for(const m of zu.values())m.delete(id);
  }
  async function themenZusammen(von,nach){const l=liste(),x=inThema(von),zeilen=l.filter(d=>x.has(d.id)).map(d=>({thema_id:nach,ding:d.id,person:ich,...spalte(d),von:'ich',raus:false}));if(zeilen.length){muss(await T('zuordnung').upsert(zeilen,{onConflict:'thema_id,ding'}).select('ding'));for(const z of zeilen)lege(nach,z.ding,false)}await themaWeg(von)}

  // ---------- Bilder ----------
  // Adressen gelten eine Stunde; gefragt wird für alle sichtbaren auf einmal.
  const pfad=(d,gross)=>gross?d.e.daten?.pfad:d.e.daten?.klein||d.e.daten?.pfad;
  async function adressen(pfade){
    const fehlt=[...new Set(pfade.filter(p=>p&&!(urls.get(p)?.bis>Date.now())))];for(let i=0;i<fehlt.length;i+=90){const teil=fehlt.slice(i,i+90),{data}=await sb.storage.from(BUCKET).createSignedUrls(teil,3600);teil.forEach((p,n)=>{if(data?.[n]?.signedUrl)urls.set(p,{url:data[n].signedUrl,bis:Date.now()+50*60000})})}
  }
  async function vorschauen(ids){const fehlt=ids.filter(id=>skizzen.has(id)&&skizzen.get(id).vorschau===undefined);for(let i=0;i<fehlt.length;i+=12)for(const z of muss(await sb.from('office_skizzen').select('id,vorschau').in('id',fehlt.slice(i,i+12)))){const a=skizzen.get(z.id);if(a)a.vorschau=s(z.vorschau)}}
  const quelle=(d,gross=false)=>d.art==='skizze'?s(skizzen.get(d.id)?.vorschau):d.art==='bild'?hier.get(d.id)||urls.get(pfad(d,gross))?.url||urls.get(pfad(d,!gross))?.url||'':'';
  async function bereite(dinge,gross=false){await Promise.all([adressen(dinge.filter(d=>d.art==='bild'&&!hier.has(d.id)).map(d=>pfad(d,gross))),vorschauen(dinge.filter(d=>d.art==='skizze').map(d=>d.id))])}
  const wartend=new Map(); // was gerade hinaufgeht: id → {url, name, file, worte, woher, fehler?}
  async function bildDazu(file,{worte='',url=''}={},id=V.neueId()){
    wartend.set(id,{url:wartend.get(id)?.url||URL.createObjectURL(file),name:file.name,file,worte,woher:url});melde('neu');
    try{
      const q=await verkleinert(file),basis=ich+'/personal/notizbuch/'+id,hinauf=async(p,b)=>{const r=await sb.storage.from(BUCKET).upload(p,b,{contentType:'image/jpeg',upsert:false});if(r.error&&!/exists|duplicate/i.test(s(r.error.message)))throw Object.assign(Error('hinauf'),{grund:r.error.message})};
      await Promise.all([hinauf(basis+'.jpg',q.gross.blob),hinauf(basis+'-klein.jpg',q.klein.blob)]);const w=wartend.get(id);if(!w)return null;hier.set(id,URL.createObjectURL(q.gross.blob));URL.revokeObjectURL(w.url);wartend.delete(id);
      V.eintrag({id,art:'bild',inhalt:worte,daten:{pfad:basis+'.jpg',klein:basis+'-klein.jpg',b:q.gross.b,h:q.gross.h,farbe:q.farbe,name:s(file.name).slice(0,200),...(url?{url:url.slice(0,2000)}:{})}});melde('neu');void sieh(id);return id;
    }catch(e){console.warn('Bild',e?.grund||e?.message);const w=wartend.get(id);if(w)w.fehler=e?.message==='hinauf'?'Das Bild kam nicht an.':s(e?.message)||'Das Bild kam nicht an.';melde('neu');return null}
  }
  const bildNochmal=id=>{const w=wartend.get(id);if(w){delete w.fehler;void bildDazu(w.file,{worte:w.worte,url:w.woher},id)}},bildVerwerfen=id=>{const w=wartend.get(id);if(w)URL.revokeObjectURL(w.url);wartend.delete(id);melde('neu')};
  const vergiss=d=>{for(const g of [true,false])urls.delete(pfad(d,g))};

  // ---------- Weg, und doch nicht ----------
  /* Acht Sekunden lang ist etwas nur aus dem Blick: Themen und Beschreibung hängen daran und wären sonst mit verloren. Geht die Seite vorher zu, ist es weg. */
  function wegMit(d){
    if(!versteckt.has(d.id))return;clearTimeout(versteckt.get(d.id).uhr);versteckt.delete(d.id);if(d.art==='marke'){V.markeWeg(d.id);return}if(d.art==='skizze')return;V.eintragWeg(d.id);
    const p=[d.e?.daten?.pfad,d.e?.daten?.klein].filter(x=>s(x).startsWith(ich+'/personal/notizbuch/'));if(p.length){try{localStorage.setItem(ABLAGE,JSON.stringify([...new Set([...JSON.parse(localStorage.getItem(ABLAGE)||'[]'),...p])]))}catch{}raeumeAuf()}
  }
  function raeumeAuf(){let l=[];try{l=JSON.parse(localStorage.getItem(ABLAGE)||'[]')}catch{}if(!l.length||V.offen)return void(l.length&&setTimeout(raeumeAuf,4000));void sb.storage.from(BUCKET).remove(l).then(r=>{if(!r.error)try{const rest=JSON.parse(localStorage.getItem(ABLAGE)||'[]').filter(p=>!l.includes(p));if(rest.length)localStorage.setItem(ABLAGE,JSON.stringify(rest));else localStorage.removeItem(ABLAGE)}catch{}}).catch(()=>{})}
  function weg(d){versteckt.set(d.id,{d,uhr:setTimeout(()=>wegMit(d),8000)});if(d.art==='skizze')void sb.from('office_skizzen').update({archiviert:true}).eq('id',d.id).select('id').then(r=>{if(r.error){versteckt.delete(d.id);melde('abgelehnt')}else if(versteckt.has(d.id))skizzen.delete(d.id)});melde('neu')}
  function dochNicht(id){const x=versteckt.get(id);if(!x)return;clearTimeout(x.uhr);versteckt.delete(id);if(x.d.art==='skizze'){skizzen.set(id,x.d.z);void sb.from('office_skizzen').update({archiviert:false}).eq('id',id).select('id').then(()=>{})}}
  const jetztWeg=()=>{for(const {d} of [...versteckt.values()])wegMit(d)};addEventListener('pagehide',jetztWeg);

  // ---------- Was Sofia sieht ----------
  const sieht=new Set(),nein=new Set(),schlange=[];
  function sieh(id,{neu=false}={}){
    if(sieht.has(id)||!neu&&nein.has(id))return Promise.resolve();const d=ding(id);if(!d||d.g&&!neu)return Promise.resolve();sieht.add(id);nein.delete(id);melde('sieht',{id});
    return new Promise(ok=>{schlange.push(async()=>{
      try{await V.flush();const r=await V.rufe({action:'bild',ding:id,art:d.art==='skizze'?'skizze':'bild',sprache:V.sprache}),x=r.ok?await r.json():null;if(x?.gesehen)gesehen.set(id,{...x.gesehen,updated_at:new Date().toISOString()});else nein.add(id)}catch(e){console.warn('Bild ansehen',e?.message);nein.add(id)}
      sieht.delete(id);melde('gesehen',{id});ok();if(!sieht.size)baldOrdnen();
    });weiter()});
  }
  let laufen=0;function weiter(){while(laufen<3&&schlange.length){laufen++;void schlange.shift()().finally(()=>{laufen--;weiter()})}}
  /* Bilder, bei denen die Seite vorher zuging oder die vom Telefon kamen, und Skizzen, an denen danach weitergezeichnet wurde: zwölf, dann die nächsten; kam von zwölfen
     keines zurück, ist die KI gerade nicht da. Was eben erst kam, sieht sich das Gerät an, von dem es kam: Diese Seite fragt erst eine Minute später, wenn es dann noch
     niemand getan hat. Sonst fragten zwei offene Geräte für dasselbe Bild. */
  let nachUhr=0;const jung=d=>Date.now()-Date.parse(d.e?.updated_at||d.z?.updated_at||d.am)<45000;
  async function holeNach(runde=0){
    const alt=d=>d.art==='skizze'&&d.g&&Date.parse(d.z.updated_at)-Date.parse(d.g.updated_at)>600000,offen=liste().filter(d=>(d.art==='bild'||d.art==='skizze')&&(!d.g||alt(d))&&!nein.has(d.id)&&!sieht.has(d.id)),l=offen.filter(d=>!jung(d)).slice(0,12);
    if(offen.some(jung)){clearTimeout(nachUhr);nachUhr=setTimeout(()=>void lade().then(()=>holeNach()).then(()=>baldOrdnen(4000)).catch(()=>{}),60000)}
    await vorschauen(l.filter(d=>d.art==='skizze').map(d=>d.id)).catch(()=>{});for(const d of l)if(d.art==='skizze'&&!s(skizzen.get(d.id)?.vorschau))nein.add(d.id);
    await Promise.all(l.filter(d=>!nein.has(d.id)).map(d=>sieh(d.id,{neu:!!d.g})));if(l.length===12&&runde<7&&l.some(d=>!nein.has(d.id)))await holeNach(runde+1);
  }

  // ---------- Ordnen ----------
  // Ein Bild ist noch einmal neu, sobald es angesehen ist.
  const offen=()=>da?liste().filter(d=>s(d.art==='skizze'?d.z.updated_at:d.am)>bis||s(d.g?.updated_at)>bis).length:0;
  function baldOrdnen(ms=20000){clearTimeout(uhr);uhr=0;if(!da||sieht.size||!offen()||liste().length<3)return;uhr=setTimeout(()=>{uhr=0;void ordne()},ms)}
  // Wer nach den Themen sieht, soll nicht warten.
  const gleichOrdnen=()=>{if(da&&!ordnet&&!sieht.size&&offen()&&liste().length>=3)void ordne();else if(!uhr)baldOrdnen(1500)};
  async function ordne(thema=null){
    if(ordnet)return null;ordnet=true;clearTimeout(uhr);uhr=0;melde('ordnet');let x=null;
    try{await V.flush();const r=await V.rufe({action:'ordnen',thema_id:thema,sprache:V.sprache});x=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error(x.error||'ki'),{grund:x.error||'ki'});if(!x.laeuft)await lade();return x}
    catch(e){console.warn('Ordnen',e?.grund||e?.message);x=null;if(thema)throw e;return null}finally{ordnet=false;melde('geordnet',{...x,thema})}
  }
  return {themen,skizzen,wartend,lade,holeSkizzen,liste,ding,titel,host,suchtext,themenListe,themenVon,setze,themaNeu,themaAendern,themaWeg,themenZusammen,bereite,quelle,vergiss,bildDazu,bildNochmal,bildVerwerfen,weg,dochNicht,sieh,sieht:id=>sieht.has(id),holeNach,ordne,baldOrdnen,gleichOrdnen,get ordnet(){return ordnet},get da(){return da},
    linkDazu:(url,worte='')=>V.eintrag({id:V.neueId(),art:'link',inhalt:worte,daten:{url}}),schliesse(){clearTimeout(uhr);clearTimeout(nachUhr);removeEventListener('pagehide',jetztWeg)}};
}
window.TBA_NOTIZBUCH_DINGE=Object.freeze({neu,verkleinert});
})();
