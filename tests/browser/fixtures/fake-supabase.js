// Synthetic Supabase stand-in for booting the whole Office app in Chromium. No network, no real data.
(function(){
  const UID='11111111-1111-4111-8111-111111111111';
  const session={access_token:'fake',token_type:'bearer',expires_at:Math.floor(Date.now()/1000)+3600,expires_in:3600,user:{id:UID,email:'gari@fixture.invalid',aud:'authenticated',role:'authenticated'}};
  const rows={
    office_members:[{user_id:UID,email:'gari@fixture.invalid',display_name:'Gari Beispiel',role:'admin',is_active:true,must_change_password:false}],
    isabella_projects:[{id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',client_key:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',name:'Beispielhaus',number:'101',archived:false}],
    office_projects:[{id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',number:'101',name:'Beispielhaus',status:'aktiv',projektleiter_id:null}],
    isabella_categories:[{id:'c1',client_key:'arbeit',name:'Arbeit',color:'#6D7278'}],
    isabella_tasks:[{id:'t1',user_id:UID,title:'Test',due_date:'2026-11-04',completed_at:null,archived_at:null,project_id:null,updated_at:new Date().toISOString(),created_at:new Date().toISOString()}],
  };
  // A test may add synthetic tables before the page loads (page.addInitScript), e.g. the guide of 25.11.2026.
  Object.assign(rows,window.__fakeRows||{});
  window.__calls=[];window.__writes=[];window.__rpcArgs=[];window.__fakeDb=rows;
  // Tabellen, die ein Test lebendig haben will (window.__fakeLive), merken sich Einfügen und Löschen nach id; alle
  // anderen antworten wie bisher immer mit allen Zeilen. RPCs kann ein Test über window.__fakeRpc beantworten.
  const live=new Set(window.__fakeLive||[]);let nextId=0;
  // Tabellen in window.__fakeGenau antworten nur mit den Zeilen, nach denen mit eq gefragt ist; window.__fakeWarte(tabelle,eqs) sagt, wie
  // viele Millisekunden eine Antwort braucht (auch 'storage'); window.__fakeFehler(tabelle,op,ids) gibt den Fehler der Datenbank.
  const genau=new Set(window.__fakeGenau||[]),pause=(t,eqs)=>{const ms=window.__fakeWarte?.(t,eqs)||0;return ms?new Promise(r=>setTimeout(r,ms)):null};
  function builder(table){
    let single=false,head=false,op=null,val=null;
    const q={},ids=[],eqs=[];
    const pass=()=>q;
    ['select','eq','neq','in','is','lt','lte','gt','gte','order','limit','range','match','not','or','filter','contains','ilike','like','textSearch','overlaps'].forEach(k=>q[k]=(...a)=>{if(k==='select'&&a[1]&&a[1].head)head=true;return q});
    ['insert','update','upsert','delete'].forEach(k=>q[k]=v=>{window.__writes.push({table,op:k,value:v===undefined?null:JSON.parse(JSON.stringify(v))});op=k;val=v;return q});
    q.in=(col,list)=>{if(col==='id')ids.push(...(list||[]));return q};
    q.eq=(col,v)=>{if(col==='id')ids.push(v);eqs.push([col,v]);return q};
    q.single=()=>{single=true;return q};q.maybeSingle=()=>{single=true;return q};
    q.then=(ok,bad)=>{window.__calls.push(table);
      const nein=op&&window.__fakeFehler?.(table,op,ids);if(nein)return Promise.resolve({data:null,error:nein}).then(ok,bad);
      if(live.has(table)&&op==='insert'){const neu=(Array.isArray(val)?val:[val]).map(v=>({id:'fake-'+(++nextId),...JSON.parse(JSON.stringify(v))}));
        (rows[table]=rows[table]||[]).push(...neu);return Promise.resolve({data:single?neu[0]:neu,error:null}).then(ok,bad)}
      if(live.has(table)&&op==='delete'){rows[table]=(rows[table]||[]).filter(x=>!ids.includes(x.id));return Promise.resolve({data:null,error:null}).then(ok,bad)}
      const r=(rows[table]||[]).filter(x=>!genau.has(table)||eqs.every(([c,w])=>x[c]===w));const v=head?{count:r.length,data:null,error:null}:{data:single?(r[0]||null):r,error:null,count:r.length};return Promise.resolve(pause(table,eqs)).then(()=>v).then(ok,bad)};
    return q;
  }
  const client={
    auth:{getSession:async()=>({data:{session},error:null}),getUser:async()=>({data:{user:session.user},error:null}),
      onAuthStateChange:(cb)=>{setTimeout(()=>cb('INITIAL_SESSION',session),0);return {data:{subscription:{unsubscribe(){}}}}},
      signOut:async()=>({error:null}),refreshSession:async()=>({data:{session},error:null})},
    from:(t)=>builder(t),
    rpc:async(name,args)=>{window.__calls.push('rpc:'+name);window.__rpcArgs.push({name,args:args===undefined?null:JSON.parse(JSON.stringify(args))});
      const f=window.__fakeRpc&&window.__fakeRpc[name];return typeof f==='function'?await f(args):{data:null,error:null}},
    storage:{from:()=>({upload:async()=>{await pause('storage',[]);return {error:null}},createSignedUrl:async()=>({data:{signedUrl:'about:blank'},error:null}),remove:async p=>{(window.__entfernt=window.__entfernt||[]).push(...p);return {data:[],error:null}},download:async p=>({data:window.__fakeDatei?.(p)||null,error:null})})},
    functions:{invoke:async()=>({data:null,error:null})},
    channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){}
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
