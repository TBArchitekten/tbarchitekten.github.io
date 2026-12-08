// Attrappe von Supabase für die Seite des Projekt-Hub (08.12.2026). Kein Netz, keine echten Daten. Ein Konto mit dem
// Startpasswort «start-passwort» muss sein eigenes Passwort festlegen; danach sieht es die Zeilen aus window.__hubRows.
(function(){
  const rows=window.__hubRows||{};
  window.__hubCalls=[];
  let session=null;
  const user={id:'u1',email:'ana@example.org',user_metadata:{name:'Ana Beispiel',must_change_password:!window.__hubPasswort}};
  function builder(table){
    const filter=[];let single=false;
    const q={};
    for(const k of ['select','order','limit','range','not','or','filter'])q[k]=()=>q;
    q.eq=(c,v)=>{filter.push(r=>r[c]===v);return q};
    q.is=(c,v)=>{filter.push(r=>(r[c]??null)===v);return q};
    q.in=(c,v)=>{filter.push(r=>v.includes(r[c]));return q};
    q.maybeSingle=()=>{single=true;return q};q.single=q.maybeSingle;
    q.then=(ok,bad)=>{window.__hubCalls.push(table);
      if(!session)return Promise.resolve({data:null,error:{message:'not signed in'}}).then(ok,bad);
      const r=(rows[table]||[]).filter(x=>filter.every(f=>f(x)));
      return Promise.resolve({data:single?(r[0]||null):r,error:null}).then(ok,bad)};
    return q;
  }
  const client={
    auth:{
      getSession:async()=>({data:{session},error:null}),
      getUser:async()=>({data:{user:session?session.user:null},error:null}),
      signInWithPassword:async({email,password})=>{
        if(email!==user.email||(password!==(window.__hubPasswort||'start-passwort')))return {data:{session:null},error:{message:'Invalid login credentials'}};
        session={access_token:'fake',user:JSON.parse(JSON.stringify(user))};return {data:{session},error:null}},
      updateUser:async({password,data})=>{
        window.__hubNeuesPasswort=password;user.user_metadata={...user.user_metadata,...data};window.__hubPasswort=password;
        session={...session,user:JSON.parse(JSON.stringify(user))};return {data:{user:session.user},error:null}},
      signOut:async()=>{session=null;return {error:null}}
    },
    from:t=>builder(t),
    storage:{from:()=>({createSignedUrl:async(pfad,sek)=>{window.__hubCalls.push('sign:'+pfad+':'+sek);return {data:{signedUrl:'https://files.example.org/'+encodeURIComponent(pfad)},error:null}}})}
  };
  window.supabase={createClient:()=>client};
})();
