// Attrappe von Supabase für die neue Seite Pages (17.12.2026). Kein Netz, keine echten Daten. Zwei Clients: das Office
// (Sitzung aus window.__officeSitzung) und Pages (Sitzung aus window.__pagesSitzung). Schreibvorgänge landen in
// window.__schreiben, Anmeldungen in window.__anmeldungMit.
(function(){
  // Schreibvorgänge überleben ein Neuladen derselben Seite (sessionStorage gilt je Reiter).
  try{window.__schreiben=JSON.parse(sessionStorage.getItem('__schreiben')||'[]')}catch{window.__schreiben=[]}
  window.__anmeldungMit=[];
  function client(art){
    let session=art==='office'?window.__officeSitzung||null:window.__pagesSitzung||null;
    // Lesen (seit 21.12.2026): aus window.__daten[tabelle], gefiltert mit eq/is/in; ohne __daten wie bisher nichts.
    const q=(tabelle)=>{const b={};let aktion='select',werte=null,einzeln=false;const filter=[];
      for(const k of ['select','order','limit'])b[k]=()=>b;
      b.eq=(c,v)=>{filter.push(r=>String(r?.[c])===String(v));return b};
      b.is=(c,v)=>{filter.push(r=>(r?.[c]??null)===v);return b};
      b.in=(c,v)=>{const s=new Set((v||[]).map(String));filter.push(r=>s.has(String(r?.[c])));return b};
      b.maybeSingle=()=>{einzeln=true;return b};b.single=b.maybeSingle;
      b.update=v=>{aktion='update';werte=v;return b};b.insert=v=>{aktion='insert';werte=v;return b};b.delete=()=>{aktion='delete';return b};
      b.then=(ok,bad)=>{if(aktion!=='select'){window.__schreiben.push({tabelle,aktion,werte});try{sessionStorage.setItem('__schreiben',JSON.stringify(window.__schreiben))}catch{}
          return Promise.resolve({data:{id:'neu-'+window.__schreiben.length},error:null}).then(ok,bad)}
        const quelle=window.__daten?.[tabelle];
        const zeilen=Array.isArray(quelle)?quelle.filter(r=>filter.every(f=>f(r))):null;
        return Promise.resolve({data:zeilen===null?null:einzeln?(zeilen[0]||null):zeilen,error:null}).then(ok,bad)};
      return b};
    return {
      auth:{
        getSession:async()=>({data:{session},error:null}),
        signInWithPassword:async({email})=>{window.__anmeldungMit.push(art+':'+email);
          session={access_token:art+'-token',user:{id:'u-'+art,email,user_metadata:{}}};
          if(art==='office')window.__officeSitzung=session;else window.__pagesSitzung=session;return {data:{session},error:null}},
        updateUser:async()=>({data:{},error:null}),
        signOut:async()=>{session=null;return {error:null}}
      },
      from:q,
      // Handlungen des Büros (Fragen, 23.12.2026): merken; ein Test kann window.__rpc antworten lassen.
      rpc:async(name,werte)=>{window.__schreiben.push({tabelle:'rpc:'+name,aktion:'rpc',werte});return window.__rpc?window.__rpc(name,werte):{data:null,error:null}},
      storage:{from:()=>({upload:async()=>({data:{},error:null}),remove:async()=>({data:{},error:null})})}
    };
  }
  // wie supabase-js: jeder createClient ist ein eigener Client; die Sitzung kommt aus dem «Speicher» (window.__officeSitzung)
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
  window.supabase={createClient:url=>mitSpalten(client(url.includes('mmrteayudgywutghpdev')?'pages':'office'))};
})();
