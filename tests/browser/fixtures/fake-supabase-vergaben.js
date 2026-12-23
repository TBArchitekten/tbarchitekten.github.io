// Synthetischer Supabase-Ersatz für die Vergaben im Projekt (lv.html) in Chromium (19.12.2026). Kein Netz, keine echten
// Daten. Updates wie PostgREST mit dem Revisions-Trigger: Filter auf server_revision, danach +1. Die Daten überleben
// Seitenwechsel im selben Tab (sessionStorage). Vor dem Laden kann ein Test setzen:
//  - window.__vgRolle: 'leitung' (leitet das Projekt, Vorgabe) oder 'fremd' (Mitglied, nicht im Projektteam);
//  - window.__vgVergabe: eine Vergabe (state), angelegt von jemand anderem; window.__vgWeitere: weitere (Liste von states);
//  - window.__vgTerminplan: der Stand eines Vergabeterminplans (Terminplan LPH 6) des Projekts;
//  - window.__vgKosten: der Stand einer Kostenberechnung (LPH 3) des Projekts (20.12.2026, Kostenvorgaben aus der KB).
(function(){
  const UID='11111111-1111-4111-8111-111111111111',PID='22222222-2222-4222-8222-222222222222',ANDERE='99999999-9999-4999-8999-999999999999';
  const KEY='tba_vergaben_fake_db_v1';
  const session={access_token:'fake',token_type:'bearer',expires_at:Math.floor(Date.now()/1000)+3600,expires_in:3600,
    user:{id:UID,email:'test@fixture.invalid',aud:'authenticated',role:'authenticated'}};
  const jetzt=()=>new Date().toISOString();
  const rolle=window.__vgRolle||'leitung';
  const start=()=>({
    office_members:[{user_id:UID,email:'test@fixture.invalid',display_name:'Test Person',role:rolle==='fremd'?'member':'projektleiter',is_active:true}],
    office_projects:[{id:PID,number:'T-01',name:'Testhaus',status:'aktiv',projektleiter_id:rolle==='fremd'?ANDERE:UID}],
    office_project_members:[],
    office_vergaben:window.__vgVergabe?[{id:'77777777-7777-4777-8777-777777777777',project_id:PID,titel:window.__vgVergabe.lv?.titel||'Vorgabe',
      ve:window.__vgVergabe.lv?.ve||'',owner_id:ANDERE,state:window.__vgVergabe,server_revision:1,is_archived:false,created_at:jetzt(),updated_at:jetzt()}]
      .concat((window.__vgWeitere||[]).map((st,i)=>({id:'77777777-7777-4777-8777-77777777770'+(i+1),project_id:PID,titel:st.lv?.titel||'Weitere',ve:st.lv?.ve||'',
        owner_id:ANDERE,state:st,server_revision:1,is_archived:false,created_at:jetzt(),updated_at:jetzt()}))):[],
    office_vergabe_versions:[],
    office_kosten_instances:window.__vgKosten?[{id:'66666666-6666-4666-8666-666666666666',project_id:PID,phase:'LPH3',state:window.__vgKosten,
      is_archived:false,updated_at:'2026-12-01T10:00:00Z'}]:[],
    office_terminplan_instances:window.__vgTerminplan?[{id:'88888888-8888-4888-8888-888888888888',project_id:PID,phase:'LPH6',state:window.__vgTerminplan,
      is_archived:false,updated_at:jetzt()}]:[]
  });
  let db=null;try{db=JSON.parse(sessionStorage.getItem(KEY)||'null')}catch{}
  if(!db)db=start();
  const sichern=()=>{try{sessionStorage.setItem(KEY,JSON.stringify(db))}catch{}};
  sichern();
  const kopie=x=>JSON.parse(JSON.stringify(x));
  // Jede Abfrage: Tabelle und Art (select, insert, update, delete), damit ein Test sieht, was die Seite liest und schreibt.
  const anfragen=(()=>{try{return JSON.parse(sessionStorage.getItem(KEY+'_anfragen')||'[]')}catch{return []}})();
  const merke=(t,op)=>{anfragen.push(t+':'+op);try{sessionStorage.setItem(KEY+'_anfragen',JSON.stringify(anfragen))}catch{}};
  window.__fake={get db(){return db},sichern,anfragen,PID,UID,ANDERE};
  // RLS im Kleinen: wer das Projekt nicht leitet, nicht im Team ist und die Vergabe nicht angelegt hat, schreibt nicht.
  const darf=(table,zeile)=>{
    if(rolle!=='fremd')return true;
    if(table==='office_vergaben')return zeile?.owner_id===UID;
    if(table==='office_vergabe_versions')return false;
    return true;
  };
  function builder(table){
    const filter=[];let op='select',daten=null,einzeln=false,zurueck=false,sort=[],grenze=null,ab=0;
    const q={
      select(){if(op!=='select')zurueck=true;return q},
      eq(c,v){filter.push(r=>String(r[c])===String(v));return q},
      in(c,v){filter.push(r=>v.map(String).includes(String(r[c])));return q},
      is(c,v){filter.push(r=>(r[c]??null)===v);return q},
      order(c,o){sort.push([c,o?.ascending!==false]);return q},
      limit(n){grenze=n;return q},range(a,b){ab=a;grenze=b-a+1;return q},
      insert(p){op='insert';daten=p;return q},
      update(p){op='update';daten=p;return q},
      delete(){op='delete';return q},
      single(){einzeln=true;return q},maybeSingle(){einzeln=true;return q},
      then(ok,bad){return Promise.resolve(lauf()).then(ok,bad)}
    };
    function lauf(){
      merke(table,op);
      const zeilen=db[table]||(db[table]=[]);
      if(op==='insert'){
        // Vorgaben der Tabellen wie in der Datenbank; die Nummer einer Zeile der Liste vergibt dort ein Trigger.
        const vorgabe={office_vergaben:{server_revision:1,is_archived:false},office_kostenvergleiche:{server_revision:1,is_archived:false},
          office_projektdokumente:{server_revision:1,meta:{}},office_projektdokument_zeilen:{server_revision:1,created_by:UID},
          office_projektdokument_vorschlaege:{status:'offen',created_by:UID,zeile_id:null,fundstelle:'',begruendung:'',quelle:''}}[table]||{};
        const neu=(Array.isArray(daten)?daten:[daten]).map(p=>({id:crypto.randomUUID(),created_at:jetzt(),updated_at:jetzt(),...vorgabe,...kopie(p)}));
        if(table==='office_projektdokument_zeilen')for(const r of neu)if(!r.nr)
          r.nr=Math.max(0,...zeilen.filter(z=>z.dokument_id===r.dokument_id).map(z=>Number(z.nr)||0))+1;
        if(table==='office_projektdokumente'&&neu.some(r=>zeilen.some(z=>z.project_id===r.project_id&&z.art===r.art)))
          return {data:null,error:{code:'23505',message:'duplicate key value violates unique constraint'}};
        if(neu.some(r=>!darf(table,r)))return {data:null,error:{code:'42501',message:'new row violates row-level security policy'}};
        zeilen.push(...neu);sichern();
        return {data:einzeln?kopie(neu[0]):kopie(neu),error:null};
      }
      let treffer=zeilen.filter(r=>filter.every(f=>f(r)));
      if(op==='update'){
        treffer=treffer.filter(r=>darf(table,r));
        for(const r of treffer){Object.assign(r,kopie(daten));if('server_revision' in r)r.server_revision=Number(r.server_revision)+1;r.updated_at=jetzt()}
        sichern();return {data:zurueck?kopie(treffer):null,error:null};
      }
      if(op==='delete'){db[table]=zeilen.filter(r=>!treffer.includes(r));sichern();return {data:null,error:null}}
      if(sort.length)treffer=[...treffer].sort((a,b)=>{for(const [c,auf] of sort){const x=a[c],y=b[c],d=(typeof x==='number'&&typeof y==='number'?x-y:String(x)<String(y)?-1:String(x)>String(y)?1:0)*(auf?1:-1);if(d)return d}return 0});
      treffer=treffer.slice(ab,ab+Math.min(grenze||1000,1000));
      return {data:einzeln?(treffer[0]?kopie(treffer[0]):null):kopie(treffer),error:null};
    }
    return q;
  }
  const client={
    auth:{getSession:async()=>({data:{session},error:null}),getUser:async()=>({data:{user:session.user},error:null}),
      onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),signOut:async()=>({error:null})},
    from:t=>builder(t),rpc:async()=>({data:null,error:null}),functions:{invoke:async()=>({data:null,error:{message:'keine Funktionen im Test'}})}
  };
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
