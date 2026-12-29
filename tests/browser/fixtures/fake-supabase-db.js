// Nachbau von Supabase im Speicher (22.12.2026) für Seiten, die viel schreiben: Filter, Sortierung, eindeutige Schlüssel,
// Zeitstempel. window.__db0 gibt die Tabellen vor (page.addInitScript); window.__db sind sie danach. Kein Netz, keine Produktion.
(function(){
  const UID=window.__uid||'11111111-1111-4111-8111-111111111111';
  const session={access_token:'fake',token_type:'bearer',expires_at:Math.floor(Date.now()/1000)+3600,expires_in:3600,user:{id:UID,email:'person@fixture.invalid'}};
  const DB=window.__db=JSON.parse(JSON.stringify(window.__db0||{}));window.__files=[];window.__rpc=[];window.__fehlt=new Set(window.__fehlt0||[]);
  const EINDEUTIG={office_einstellungen:[['user_id','schluessel']],office_aufbauten:[['project_id','kuerzel']],office_modell_grundrisse:[['datei_id','nr']],office_projects:[['number']],office_project_members:[['project_id','user_id']],office_projekt_angaben:[['project_id','schluessel']],office_baurecht:[['project_id','haus','paket']],office_baurecht_entscheide:[['project_id','haus','regel']],office_projekt_fragen:[['project_id','schluessel']],
    office_leitideen:[['project_id']],office_project_abschnitte:[['project_id','abschnitt']],isabella_tasks:[['client_key']],minds_work_folders:[['project_id','parent_id','name']],office_projektdokumente:[['project_id','art']],office_muster_erkenntnisse:[['schluessel']],office_abgleich_hinweise:[['schluessel']],office_push_nachrichten:[['dedupe']],office_skizze_schritte:[['skizze_id','kennung']]};
  let n=0,t=Date.parse('2026-12-22T10:00:00Z');const uuid=()=>'00000000-0000-4000-8000-'+String(++n).padStart(12,'0'),jetzt=()=>new Date(t+=1000).toISOString();
  const kopie=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
  const eq=(a,b)=>a===b||(a??null)===(b??null)||String(a)===String(b)&&a!==null&&a!==undefined;
  function from(table){
    const st={op:'select',f:[],single:null,head:false,limit:null,order:[]},b={};
    const wert=(r,c)=>String(c).includes('->')?String(c).split(/->>?/).reduce((x,k)=>x?.[k],r):r[c];
    // Wie «@>» in Postgres: Die Spalte enthält das Gesuchte, auch verschachtelt (23.12.2026).
    const enthaelt=(a,b)=>Array.isArray(b)?Array.isArray(a)&&b.every(x=>a.some(y=>enthaelt(y,x))):b&&typeof b==='object'?!!a&&typeof a==='object'&&!Array.isArray(a)&&Object.entries(b).every(([k,v])=>k in a&&enthaelt(a[k],v)):a===b;
    const passt=r=>st.f.every(([k,c,v])=>k==='eq'?eq(wert(r,c),v):k==='neq'?!eq(wert(r,c),v):k==='in'?(v||[]).some(x=>eq(x,wert(r,c))):k==='is'?(wert(r,c)??null)===v:k==='gte'?String(wert(r,c)??'')>=String(v):k==='gt'?(typeof v==='number'?Number(wert(r,c))>v:String(wert(r,c)??'')>String(v)):
      k==='lte'?wert(r,c)!=null&&String(wert(r,c))<=String(v):k==='lt'?wert(r,c)!=null&&String(wert(r,c))<String(v):k==='like'?new RegExp('^'+String(v).split('%').map(t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('.*')+'$').test(String(wert(r,c)??'')):k==='notis'?(wert(r,c)??null)!==v:k==='contains'?enthaelt(wert(r,c),v):k==='or'?v.some(([sp,w])=>String(wert(r,sp)??'').toLowerCase().includes(w)):true);
    function run(){
      if(window.__fehlt.has(table))return {data:null,error:{code:'PGRST205',message:'Could not find the table public.'+table}};
      const rows=DB[table]||(DB[table]=[]);
      if(st.op==='insert'||st.op==='upsert'){
        const neu=[].concat(st.value).map(v=>{const z=jetzt();return {id:uuid(),created_by:UID,created_at:z,updated_at:z,...(table==='office_terminplan_instances'?{server_revision:1,is_archived:false}:{}),...(table==='office_machbarkeiten'?{server_revision:1,archiviert:false}:{}),...(table==='office_auftraege'?{server_revision:1,vergabe_id:null,kostenvergleich_id:null,nr:'',gewerke:[],positionen_dazu:[],positionen_weg:[],firma:'',auftrag_cent:null,auftrag_am:null,bedingungen:{},notiz:'',is_archived:false}:{}),...(table==='office_nachtraege'?{server_revision:1,text:'',grund:'sonstiges',angebot_cent:null,cent:null,stand:'offen',eingegangen_am:null,entschieden_am:null}:{}),...(table==='office_rechnungen'?{server_revision:1,art:'abschlag',nummer:'',datum:null,zeitraum:'',geprueft_cent:null,einbehalt_cent:0,skonto_cent:0,zahlbar_cent:null,stand:'offen',geprueft_am:null,geprueft_von:null,bezahlt_am:null,bezahlt_cent:null,datei_id:null,vermerk_id:null,lesung:null,pruefung:null}:{}),...(table==='office_aufbauten'?{server_revision:1,archiviert:false,stand:'annahme',notiz:''}:{}),...(table==='office_projects'?{status:'aktiv'}:{}),
          ...(table==='office_projekt_fragen'?{status:'offen',belege:[],text:'',warum:'',bezug:{},gewicht:50,faellig:null}:{}),...(table==='office_projekt_angaben'?{stand:'angegeben',verlauf:[]}:{}),...(table==='office_muster_erkenntnisse'?{status:'offen'}:{}),...(table==='isabella_tasks'?{completed_at:null,archived_at:null}:{}),...(table==='office_skizzen'?{titel:'',merkmale:{},lesetext:'',vorschau:null,angeheftet:false,archiviert:false}:{}),...(table==='office_skizze_schritte'?{nr:window.__nr=(window.__nr||rows.reduce((m,x)=>Math.max(m,x.nr||0),0))+1}:{}),...kopie(v)}});
        // Die Nummer einer Zeile vergibt die Datenbank, je Dokument weitergezählt (23.12.2026).
        if(table==='office_projektdokument_zeilen')for(const r of neu)r.nr=r.nr||rows.concat(neu).filter(x=>x!==r&&x.dokument_id===r.dokument_id).reduce((m,x)=>Math.max(m,Number(x.nr)||0),0)+1;
        for(const u of EINDEUTIG[table]||[])for(const r of neu){const da=rows.find(x=>u.every(c=>(x[c]??null)===(r[c]??null))&&!u.every(c=>(r[c]??null)===null));
          if(da){if(st.op==='upsert'){if(!st.opt?.ignoreDuplicates)Object.assign(da,r,{id:da.id});r.__da=da;continue}return {data:null,error:{code:'23505',message:'duplicate key value violates unique constraint'}}}}
        const dazu=neu.filter(r=>!r.__da);rows.push(...dazu);
        // Wie PostgREST: Was schon da war, kommt bei «ignoreDuplicates» nicht zurück (23.12.2026).
        const out=st.opt?.ignoreDuplicates?dazu:neu.map(r=>r.__da||r);
        if(table==='office_projects')for(const p of dazu)(DB.isabella_projects=DB.isabella_projects||[]).push({id:p.id,client_key:p.id,name:p.name,number:p.number,archived:false});
        return {data:kopie(st.single?out[0]:out),error:null};
      }
      if(st.op==='update'){const x=rows.filter(passt);
        // Wie der eindeutige Index: Ein Name, den es im selben Ordner schon gibt, geht nicht (23.12.2026).
        for(const u of EINDEUTIG[table]||[])if(u.some(c=>c in st.value))for(const r of x){const n={...r,...st.value};if(rows.some(q=>q!==r&&u.every(c=>(q[c]??null)===(n[c]??null))))return {data:null,error:{code:'23505',message:'duplicate key value violates unique constraint'}}}
        for(const r of x){
          if(table==='office_projekt_angaben'&&JSON.stringify(r.wert)!==JSON.stringify(st.value.wert??r.wert))r.verlauf=[...(r.verlauf||[]),{wert:kopie(r.wert),stand:r.stand,am:r.updated_at}].slice(-20);
          // Wie der Trigger office_rechnung_vorher: Wer geprüft hat und wann, schreibt die Datenbank; danach bleiben die Beträge (29.12.2026).
          if(table==='office_rechnungen'){const v=st.value,neu=v.stand??r.stand;if(['geprueft','bezahlt'].includes(r.stand)&&neu!=='offen'&&['gefordert_cent','geprueft_cent','lesung','pruefung'].some(k=>k in v))return {data:null,error:{code:'22023',message:'Diese Rechnung ist geprüft. Zum Ändern erst die Prüfung zurücknehmen.'}};
            if(neu!==r.stand){if(neu==='geprueft'&&r.stand==='offen')Object.assign(r,{geprueft_am:jetzt(),geprueft_von:UID});if(neu==='geprueft'&&r.stand==='bezahlt')Object.assign(r,{bezahlt_am:null,bezahlt_cent:null});if(neu==='offen')Object.assign(r,{geprueft_am:null,geprueft_von:null,zahlbar_cent:null})}}
          Object.assign(r,kopie(st.value),{updated_at:jetzt()});if('server_revision' in r)r.server_revision++}
        return {data:st.single?kopie(x[0]||null):kopie(x),error:null}}
      if(st.op==='delete'){const weg=rows.filter(passt);DB[table]=rows.filter(r=>!passt(r));return {data:kopie(weg),error:null}}
      let x=rows.filter(passt);
      for(const [c,o] of [...st.order].reverse())x=[...x].sort((p,q)=>String(wert(p,c)??'').localeCompare(String(wert(q,c)??''),'de',{numeric:true})*(o?.ascending===false?-1:1));
      const zahl=x.length;if(st.limit!==null)x=x.slice(0,st.limit);
      if(st.head)return {data:null,error:null,count:zahl};
      if(st.single==='genau'&&x.length!==1)return {data:null,error:{code:'PGRST116',message:'not one row'}};
      return {data:kopie(st.single?x[0]||null:x),error:null,count:zahl};
    }
    for(const k of ['insert','update','upsert'])b[k]=(v,opt)=>{st.op=k;st.value=v;st.opt=opt;return b};b.delete=()=>{st.op='delete';return b};
    for(const k of ['eq','neq','in','is','gt','gte','lt','lte','like','contains'])b[k]=(c,v)=>{st.f.push([k,c,v]);return b};
    b.not=(c,o,v)=>{if(o==='is')st.f.push(['notis',c,v]);return b};
    b.select=(c,o)=>{if(o?.head)st.head=true;return b};b.order=(c,o)=>{st.order.push([c,o]);return b};b.limit=v=>{st.limit=v;return b};b.range=(a,e)=>{st.limit=e+1;return b};
    // or: nur «spalte.ilike.%wort%», wie es der Projekt-Check braucht; andere Ausdrücke bleiben ohne Wirkung
    b.or=t=>{const l=String(t).split(',').map(x=>/^(\w+)\.ilike\.%(.*)%$/.exec(x)).filter(Boolean).map(m=>[m[1],m[2].toLowerCase()]);if(l.length)st.f.push(['or',null,l]);return b};
    for(const k of ['ilike','match','filter','textSearch','overlaps','abortSignal'])b[k]=()=>b;
    b.single=()=>{st.single='genau';return b};b.maybeSingle=()=>{st.single='einer';return b};// window.__traege={tabelle:ms}: Die Antwort kommt später, wie über ein langsames Netz.
    // window.__spaet={tabelle:[ms,…]}: je Abfrage einmal; die Antwort ist die von jetzt und kommt erst später an, nach neueren.
    b.then=(ja,nein)=>(st.op==='select'&&window.__spaet?.[table]?.length?(r=>new Promise(ok=>setTimeout(()=>ok(r),window.__spaet[table].shift())))(run()):window.__traege?.[table]?new Promise(ok=>setTimeout(ok,window.__traege[table])).then(run):Promise.resolve(run())).then(ja,nein);return b;
  }
  const client={auth:{getSession:async()=>({data:{session},error:null}),getUser:async()=>({data:{user:session.user},error:null}),onAuthStateChange:cb=>{setTimeout(()=>cb('INITIAL_SESSION',session),0);return {data:{subscription:{unsubscribe(){}}}}},signOut:async()=>({error:null}),refreshSession:async()=>({data:{session},error:null})},
    from,rpc:async(name,args)=>{window.__rpc.push([name,kopie(args)]);const f=window.__fakeRpc?.[name];return typeof f==='function'?await f(args):{data:null,error:null}},
    // Wie die Regel des Speichers: auf dem Desktop nur <Person>/<Projekt>/<Ordner>/<Datei> (22.12.2026: ein falscher Pfad fiel hier nicht auf).
    storage:{from:eimer=>({upload:async(pfad,file)=>{if(window.__langsam)await new Promise(ok=>setTimeout(ok,window.__langsam));if(window.__ohneNetz&&window.__ohneNetz.test(file?.name||pfad))return {data:null,error:{message:'Keine Verbindung, bitte noch einmal versuchen'}};if(eimer==='minds-work'){const t=String(pfad).split('/');if(t.length<4||t[0]!==UID||!['office','personal'].includes(t[1])&&!(DB.office_projects||[]).some(p=>p.id===t[1]))return {data:null,error:{message:'new row violates row-level security policy'}}}window.__files.push({pfad,name:file?.name||''});(window.__blobs=window.__blobs||{})[pfad]=file;return {data:{path:pfad},error:null}},createSignedUrl:async p=>({data:{signedUrl:'data:text/plain,'+encodeURIComponent(p)},error:null}),createSignedUrls:async l=>({data:l.map(path=>({path,signedUrl:window.__bilder?.[path]||(window.__blobs?.[path]?URL.createObjectURL(window.__blobs[path]):'data:text/plain,x')})),error:null}),remove:async l=>{const weg=[].concat(l||[]).filter(p=>window.__blobs&&p in window.__blobs);for(const p of weg)delete window.__blobs[p];return {data:weg.map(name=>({name})),error:null}},download:async p=>window.__blobs?.[p]?{data:window.__blobs[p],error:null}:window.__bilder?.[p]?{data:await (await fetch(window.__bilder[p])).blob(),error:null}:({data:null,error:null})})},
    functions:{invoke:async(name,o)=>{window.__rpc.push(['fn:'+name,kopie(o?.body)]);const f=window.__fakeFn?.[name];return typeof f==='function'?await f(o?.body):{data:null,error:null}}},// Realtime: window.__live(kanal,art,daten) spielt eine Nachricht ein (23.12.2026)
    channel:name=>{const c={name,l:[],zu:false,on(art,o,cb){c.l.push([art,o,cb]);return c},subscribe(cb){setTimeout(()=>{if(!c.zu)cb?.('SUBSCRIBED')},0);return c},track:async()=>'ok',presenceState:()=>window.__dabei?.[name]||{}};(window.__kanaele=window.__kanaele||[]).push(c);window.__live=(k,art,daten)=>{for(const q of window.__kanaele)if(q.name===k&&!q.zu)for(const [a,,cb] of q.l)if(a===art)cb(daten)};return c},removeChannel(c){if(c)c.zu=true}};
  // Nur die verlangten Spalten, wie PostgREST (23.12.2026): Vorher kamen ganze Zeilen zurück, und eine Spalte, die die Abfrage vergaß,
  // fiel in keinem Test auf. In allen Nachbauten gleich (tests/office-nachbau-spalten.test.mjs).
  const nurSpalten=(daten,liste)=>{
    if(!liste||daten===null||daten===undefined)return daten;
    const teile=[];let tiefe=0,x='';for(const c of String(liste)){if(c==='(')tiefe++;if(c===')')tiefe--;if(c===','&&!tiefe){teile.push(x.trim());x=''}else x+=c}teile.push(x.trim());
    const eine=r=>{if(!r||typeof r!=='object')return r;const o={};
      for(const t of teile.filter(Boolean)){
        if(t==='*'){Object.assign(o,r);continue}
        const m=/^(?:([\w$]+):)?([^(]+)(\([\s\S]*\))?$/.exec(t);if(!m)continue;
        const pfad=m[2].trim().replace(/::\w+$/,'').replace(/!\w+$/,'').split(/->>?/),name=m[1]||pfad[pfad.length-1],wert=m[3]?r[name]:pfad.reduce((w,k)=>w?.[k],r);
        if(wert!==undefined)o[name]=wert;else if(name in r)o[name]=r[name];
      }return o};
    return Array.isArray(daten)?daten.map(eine):eine(daten);
  };
  const mitSpalten=c=>({...c,from:(...a)=>{const q=c.from(...a),select=q.select,then=q.then;let liste=null;
    q.select=(s,o)=>{if(typeof s==='string')liste=s;select.call(q,s,o);return q};
    q.then=(ok,nein)=>then.call(q,r=>r?.data?{...r,data:nurSpalten(r.data,liste)}:r).then(ok,nein);return q}});
  window.supabase={createClient:()=>mitSpalten(client)};
})();
