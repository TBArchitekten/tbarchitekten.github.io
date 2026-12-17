// Attrappe von Supabase für die neue Seite Pages (17.12.2026). Kein Netz, keine echten Daten. Zwei Clients: das Office
// (Sitzung aus window.__officeSitzung) und Pages (Sitzung aus window.__pagesSitzung). Schreibvorgänge landen in
// window.__schreiben, Anmeldungen in window.__anmeldungMit.
(function(){
  // Schreibvorgänge überleben ein Neuladen derselben Seite (sessionStorage gilt je Reiter).
  try{window.__schreiben=JSON.parse(sessionStorage.getItem('__schreiben')||'[]')}catch{window.__schreiben=[]}
  window.__anmeldungMit=[];
  function client(art){
    let session=art==='office'?window.__officeSitzung||null:window.__pagesSitzung||null;
    const q=(tabelle)=>{const b={};let aktion='select',werte=null;
      for(const k of ['select','eq','is','in','order','limit','maybeSingle','single'])b[k]=()=>b;
      b.update=v=>{aktion='update';werte=v;return b};b.insert=v=>{aktion='insert';werte=v;return b};b.delete=()=>{aktion='delete';return b};
      b.then=(ok,bad)=>{if(aktion!=='select'){window.__schreiben.push({tabelle,aktion,werte});try{sessionStorage.setItem('__schreiben',JSON.stringify(window.__schreiben))}catch{}}
        return Promise.resolve({data:aktion==='select'?null:{id:'neu-'+window.__schreiben.length},error:null}).then(ok,bad)};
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
      storage:{from:()=>({upload:async()=>({data:{},error:null}),remove:async()=>({data:{},error:null})})}
    };
  }
  // wie supabase-js: jeder createClient ist ein eigener Client; die Sitzung kommt aus dem «Speicher» (window.__officeSitzung)
  window.supabase={createClient:url=>client(url.includes('mmrteayudgywutghpdev')?'pages':'office')};
})();
