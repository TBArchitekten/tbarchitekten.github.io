/* TBA Office · Notizbuch, die Dinge im Buch (02.01.2027, Claude; Gari: «juntar todo en un tipo de libreta»): markierte Stellen, Gedanken, Bilder, Seiten aus Papier,
   Links und eigene Skizzen als eine Reihe. Markierungen und Skizzen stehen von selbst darin; Bilder liegen verkleinert im eigenen Bereich des Speichers
   (<Person>/personal/notizbuch/…). Was darauf zu sehen ist und welche Themen zusammengehören, sagt die KI (office-notizbuch-ai: bild, ordnen); was die Person selbst
   ändert, gilt mehr. window.TBA_NOTIZBUCH_DINGE. */
(()=>{
'use strict';
const K=window.TBA_NOTIZBUCH_KERN,BUCKET='minds-work',s=v=>v===undefined||v===null?'':String(v),muss=r=>{if(r?.error)throw Object.assign(Error(r.error.message||s(r.error)),{code:r.error.code});return r?.data},kurzId=id=>s(id).slice(0,8);
const GROSS=2000,KLEIN=640;

// ---------- Ein Bild wird klein genug ----------
async function verkleinert(file){
  const vor=await Promise.resolve(window.MINDS_DATEI_VORBEREITUNG?.vorbereiten?.(file)).catch(()=>null),f=vor?.file||file;let b;
  try{b=await createImageBitmap(f,{imageOrientation:'from-image'})}catch{throw Error(/hei[cf]/i.test(f.type+f.name)?'Dieses Bildformat (HEIC) öffnet nur ein iPhone, iPad oder Mac. Bitte dort hinzufügen oder als JPEG sichern.':'«'+file.name+'» ist kein Bild, das sich lesen lässt.')}
  const male=(seite,guete)=>new Promise((ok,nein)=>{const k=Math.min(1,seite/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(b.width*k));c.height=Math.max(1,Math.round(b.height*k));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(b,0,0,c.width,c.height);c.toBlob(o=>o?ok({blob:o,b:c.width,h:c.height}):nein(Error('Das Bild ließ sich nicht verkleinern.')),'image/jpeg',guete)});
  const gross=await male(GROSS,.86),klein=await male(KLEIN,.8);
  // Die mittlere Farbe steht da, bis das Bild geladen ist.
  const c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1,1);x.drawImage(b,0,0,1,1);const [r,g,bl]=x.getImageData(0,0,1,1).data;b.close?.();return {gross,klein,farbe:'#'+[r,g,bl].map(n=>n.toString(16).padStart(2,'0')).join('')};
}

function neu({sb,ich,V,melde=()=>{}}){
  const gesehen=new Map(),themen=new Map(),zu=new Map(),skizzen=new Map(),urls=new Map(),laedt=new Map();let bis='',uhr=0,ordnet=false,da=false;
  const T=n=>sb.from('office_notizbuch_'+n),alle=f=>window.TBA_NETZ?.alle?window.TBA_NETZ.alle(f):f(),schluessel=(t,d)=>t+':'+d;

  // ---------- Holen ----------
  async function lade(){
    const [g,t,z,o,sk]=await Promise.all([alle(()=>T('gesehen').select('ding,was,titel,beschreibung,lesetext,worte').eq('person',ich).order('ding')),alle(()=>T('themen').select('id,name,satz,von,fest,created_at,updated_at').eq('person',ich).order('created_at').order('id')),
      alle(()=>T('zuordnung').select('thema_id,ding,raus,created_at').eq('person',ich).order('thema_id').order('ding')),T('ordnung').select('bis').eq('person',ich).maybeSingle(),alle(()=>sb.from('office_skizzen').select('id,titel,lesetext,created_at,updated_at').eq('eigen',ich).eq('archiviert',false).order('created_at',{ascending:false}).order('id'))]);
    gesehen.clear();for(const x of muss(g))gesehen.set(x.ding,x);themen.clear();for(const x of muss(t))themen.set(x.id,x);zu.clear();for(const x of muss(z))zu.set(schluessel(x.thema_id,x.ding),x);bis=s(o.data?.bis);const alt=new Map(skizzen);skizzen.clear();for(const x of sk.data||[])skizzen.set(x.id,{...x,vorschau:alt.get(x.id)?.updated_at===x.updated_at?alt.get(x.id).vorschau:undefined});da=true;
  }
  // ---------- Alles in einer Reihe, das Neueste zuerst ----------
  // → {id, art: marke|gedanke|bild|link|skizze, am, worte (der Person), g (was die KI sah), m|e|z (die Zeile dahinter), t (der Text einer Stelle)}
  function liste(){
    const text=id=>V.texte.has(id)?V.kopf(V.texte.get(id)):V.inhalte.get(id);
    return [...[...V.marken.values()].map(m=>({id:m.id,art:'marke',am:m.created_at,worte:s(m.kommentar).trim(),m,t:text(m.text_id)})),
      ...[...V.eintraege.values()].map(e=>({id:e.id,art:e.art==='bild'||e.art==='skizze'?'bild':e.art==='link'?'link':'gedanke',am:e.am,worte:s(e.inhalt).trim(),e,g:gesehen.get(e.id)})),
      ...[...skizzen.values()].map(z=>({id:z.id,art:'skizze',am:z.created_at,worte:'',z,g:gesehen.get(z.id)}))].sort((a,b)=>s(b.am).localeCompare(s(a.am)));
  }
  const ding=id=>liste().find(d=>d.id===id||kurzId(d.id)===id)||null;
  const titel=d=>d.art==='skizze'?s(d.z.titel)||s(d.g?.titel)||'Skizze':d.art==='bild'?s(d.g?.titel)||'Bild':d.art==='link'?s(d.e.daten?.titel)||host(d.e.daten?.url):d.art==='marke'?(d.t?d.t.titel:'Ein Text aus dem Archiv'):'Gedanke';
  const host=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch{return s(u)}};
  const suchtext=d=>[d.worte,d.g?.titel,d.g?.beschreibung,d.g?.lesetext,d.g?.worte,d.m?.zitat,d.t?.titel,d.t?.autor,d.z?.titel,d.z?.lesetext,d.e?.daten?.url,d.e?.daten?.titel,d.e?.daten?.quelle,...themenVon(d.id).map(t=>t.name)].map(s).join(' ');

  // ---------- Themen ----------
  const inThema=id=>new Set([...zu.values()].filter(z=>z.thema_id===id&&!z.raus).map(z=>z.ding)),themenVon=id=>[...zu.values()].filter(z=>z.ding===id&&!z.raus).map(z=>themen.get(z.thema_id)).filter(Boolean);
  // Zuletzt Dazugekommenes zuerst; leere, die die Person anlegte, bleiben stehen.
  function themenListe(){const l=liste(),am=new Map(l.map(d=>[d.id,d.am]));return [...themen.values()].map(t=>{const x=inThema(t.id),dinge=l.filter(d=>x.has(d.id));return {...t,dinge,am:dinge.reduce((m,d)=>s(am.get(d.id))>m?am.get(d.id):m,dinge.length?'':t.created_at)}}).filter(t=>t.dinge.length||t.von==='ich').sort((a,b)=>s(b.am).localeCompare(s(a.am)))}
  const spalte=d=>d.art==='marke'?{marke_id:d.id}:d.art==='skizze'?{skizze_id:d.id}:{eintrag_id:d.id};
  async function setze(tid,d,raus){const z={thema_id:tid,ding:d.id,...spalte(d),von:'ich',raus,person:ich};muss(await T('zuordnung').upsert(z,{onConflict:'thema_id,ding'}).select('ding'));zu.set(schluessel(tid,d.id),{thema_id:tid,ding:d.id,raus,created_at:new Date().toISOString()})}
  async function themaNeu(name){const t=muss(await T('themen').insert({name:s(name).trim().slice(0,80),von:'ich',fest:true}).select('id,name,satz,von,fest,created_at,updated_at').single());themen.set(t.id,t);return t}
  async function themaAendern(id,x){const t=muss(await T('themen').update({...x,fest:true}).eq('id',id).select('id,name,satz,von,fest,created_at,updated_at').maybeSingle());if(t)themen.set(id,t);return t}
  async function themaWeg(id){muss(await T('themen').delete().eq('id',id));themen.delete(id);for(const [k,z] of zu)if(z.thema_id===id)zu.delete(k)}

  // ---------- Bilder ----------
  // Adressen gelten eine Stunde; gefragt wird für alle sichtbaren auf einmal.
  async function adressen(pfade){
    const fehlt=[...new Set(pfade.filter(p=>p&&!(urls.get(p)?.bis>Date.now())))];for(let i=0;i<fehlt.length;i+=90){const teil=fehlt.slice(i,i+90),{data}=await sb.storage.from(BUCKET).createSignedUrls(teil,3600);teil.forEach((p,n)=>{if(data?.[n]?.signedUrl)urls.set(p,{url:data[n].signedUrl,bis:Date.now()+50*60000})})}
  }
  async function vorschauen(ids){const fehlt=ids.filter(id=>skizzen.has(id)&&skizzen.get(id).vorschau===undefined);for(let i=0;i<fehlt.length;i+=12)for(const z of muss(await sb.from('office_skizzen').select('id,vorschau').in('id',fehlt.slice(i,i+12))))skizzen.get(z.id).vorschau=s(z.vorschau)}
  const quelle=(d,gross=false)=>d.art==='skizze'?s(d.z.vorschau):d.art==='bild'?laedt.get(d.id)||urls.get(gross?d.e.daten.pfad:d.e.daten.klein||d.e.daten.pfad)?.url||'':'';
  async function bereite(dinge,gross=false){await Promise.all([adressen(dinge.filter(d=>d.art==='bild').map(d=>gross?d.e.daten.pfad:d.e.daten.klein||d.e.daten.pfad)),vorschauen(dinge.filter(d=>d.art==='skizze').map(d=>d.id))])}
  const wartend=new Map(); // was gerade hinaufgeht: id → {url, name, fehler?, file}
  async function bildDazu(file,{worte='',url=''}={},id=V.neueId()){
    wartend.set(id,{url:wartend.get(id)?.url||URL.createObjectURL(file),name:file.name,file,worte,woher:url});melde('neu');
    try{
      const q=await verkleinert(file),basis=ich+'/personal/notizbuch/'+id,hinauf=async(p,b)=>{const r=await sb.storage.from(BUCKET).upload(p,b,{contentType:'image/jpeg',upsert:false});if(r.error&&!/exists|duplicate/i.test(s(r.error.message)))throw r.error};
      await hinauf(basis+'.jpg',q.gross.blob);await hinauf(basis+'-klein.jpg',q.klein.blob);const w=wartend.get(id);laedt.set(id,w.url);wartend.delete(id);
      V.eintrag({id,art:'bild',inhalt:worte,daten:{pfad:basis+'.jpg',klein:basis+'-klein.jpg',b:q.gross.b,h:q.gross.h,farbe:q.farbe,name:s(file.name).slice(0,200),...(url?{url}:{})}});melde('neu');void sieh(id);return id;
    }catch(e){console.warn('Bild',e?.message);const w=wartend.get(id);if(w)w.fehler=/[.]$/.test(s(e?.message))&&s(e.message).length<180?e.message:'Das Bild kam nicht an.';melde('neu');return null}
  }
  const bildNochmal=id=>{const w=wartend.get(id);if(w){delete w.fehler;void bildDazu(w.file,{worte:w.worte,url:w.woher},id)}},bildVerwerfen=id=>{wartend.delete(id);melde('neu')};
  // Die Dateien gehen erst, wenn «Rückgängig» vorbei ist.
  const aufraeumen=d=>{const p=[d.e?.daten?.pfad,d.e?.daten?.klein].filter(Boolean);if(p.length)setTimeout(()=>{if(!V.eintraege.has(d.id))void sb.storage.from(BUCKET).remove(p)},9000)};

  // ---------- Was die KI sieht ----------
  const sieht=new Set(),nein=new Set();
  async function sieh(id){
    if(sieht.has(id)||nein.has(id))return;const d=ding(id);if(!d||d.g)return;sieht.add(id);await V.flush();
    try{const r=await V.rufe({action:'bild',ding:id,art:d.art==='skizze'?'skizze':'bild',sprache:V.sprache}),x=r.ok?await r.json():null;if(x?.gesehen){gesehen.set(id,x.gesehen);melde('neu')}else nein.add(id)}catch(e){console.warn('Bild ansehen',e?.message)}finally{sieht.delete(id);baldOrdnen()}
  }
  // Bilder, bei denen die Seite vorher zuging, und neue Skizzen: ein paar auf einmal, nach und nach.
  async function holeNach(){for(const d of liste().filter(d=>(d.art==='bild'||d.art==='skizze')&&!d.g&&!nein.has(d.id)).slice(0,12)){if(d.art==='skizze'){await vorschauen([d.id]).catch(()=>{});if(!skizzen.get(d.id)?.vorschau)continue}await sieh(d.id)}}

  // ---------- Ordnen ----------
  const offen=()=>da&&liste().filter(d=>s(d.art==='skizze'?d.z.updated_at:d.am)>bis).length;
  function baldOrdnen(ms=25000){clearTimeout(uhr);if(sieht.size||!offen()||liste().length<3)return;uhr=setTimeout(()=>void ordne(),ms)}
  async function ordne(thema=null){
    if(ordnet)return null;ordnet=true;clearTimeout(uhr);melde('ordnet');
    try{await V.flush();const r=await V.rufe({action:'ordnen',thema_id:thema,sprache:V.sprache}),x=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error(x.error||'ki'),{grund:x.error||'ki'});if(!x.laeuft)await lade();return x}
    catch(e){console.warn('Ordnen',e?.message);if(thema)throw e;return null}finally{ordnet=false;melde('neu')}
  }
  return {gesehen,themen,skizzen,wartend,lade,liste,ding,titel,host,suchtext,themenListe,themenVon,inThema,setze,themaNeu,themaAendern,themaWeg,bereite,quelle,bildDazu,bildNochmal,bildVerwerfen,aufraeumen,sieh,holeNach,ordne,baldOrdnen,get ordnet(){return ordnet},get da(){return da},get offen(){return offen()},
    linkDazu(url,worte=''){const e=V.eintrag({id:V.neueId(),art:'link',inhalt:worte,daten:{url}});baldOrdnen();return e},schliesse(){clearTimeout(uhr)}};
}
window.TBA_NOTIZBUCH_DINGE=Object.freeze({neu,verkleinert,kurzId});
})();
