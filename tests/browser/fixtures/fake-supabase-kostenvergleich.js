// Synthetischer Supabase-Ersatz für den Kostenvergleich in Chromium (30.11.2026). Kein Netz, keine echten Daten.
// Updates wie PostgREST mit dem Revisions-Trigger: Filter auf server_revision, danach +1. Die Daten überleben
// Seitenwechsel im selben Tab (sessionStorage). Ein Test kann vor dem Laden window.__kvRolle setzen ('team' oder 'fremd')
// und mit window.__kvVergleich einen Kostenvergleich vorgeben.
(function(){
  const UID='11111111-1111-4111-8111-111111111111',PID='22222222-2222-4222-8222-222222222222',KID='55555555-5555-4555-8555-555555555555';
  const KEY='tba_kostenvergleich_fake_db_v1';
  const session={access_token:'fake',token_type:'bearer',expires_at:Math.floor(Date.now()/1000)+3600,expires_in:3600,
    user:{id:UID,email:'test@fixture.invalid',aud:'authenticated',role:'authenticated'}};
  const jetzt=()=>new Date().toISOString();
  const katalog=[{kg:'300',titel:'Gruppe 300'},{kg:'330',titel:'Gruppe 330'},{kg:'331',titel:'Gruppe 331'},{kg:'335',titel:'Gruppe 335'},
    {kg:'390',titel:'Gruppe 390'},{kg:'391',titel:'Gruppe 391'},{kg:'392',titel:'Gruppe 392'}];
  const kobe={schema:'tba.office.kostenberechnung.v1',ustProzent:'19',kostenstand:'2026-Q4',indizes:[],katalog,gruppen:{},elemente:[],
    regionalfaktor:{wert:''},zuschlag:{wert:''},
    positionen:[
      {id:'k1',kg:'331',titel:'Wand Holz',modus:'menge',menge:'100',einheit:'m²',mengenquelle:{art:'manuell'},kennwert:{art:'annahme',wert:'500'}},
      {id:'k2',kg:'335',titel:'Putz außen',modus:'betrag',betrag:'20000',kennwert:{art:'annahme'}},
      {id:'k3',kg:'391',titel:'Einrichten',modus:'betrag',betrag:'38250',kennwert:{art:'annahme'}},
      {id:'k4',kg:'392',titel:'Gerüst',modus:'betrag',betrag:'21000',kennwert:{art:'annahme'}}]};
  const rolle=window.__kvRolle||'team';
  const start=()=>({
    office_members:[{user_id:UID,email:'test@fixture.invalid',display_name:'Test Person',role:rolle==='fremd'?'member':'projektleiter',is_active:true,must_change_password:false}],
    office_projects:[{id:PID,number:'T-01',name:'Testhaus',status:'aktiv',projektleiter_id:rolle==='fremd'?null:UID}],
    office_project_members:[],
    office_kosten_instances:[{id:KID,project_id:PID,phase:'LPH5',project_number:'T-01',project_name:'Testhaus',owner_id:UID,state:kobe,server_revision:1,is_archived:false,updated_at:jetzt()}],
    office_kosten_versions:[],office_kostenvergleich_versions:[],office_kostenvergleich_dialogue_messages:[],office_project_abschnitte:[],
    office_kostenvergleiche:window.__kvVergleich?[{id:'66666666-6666-4666-8666-666666666666',project_id:PID,owner_id:'99999999-9999-4999-8999-999999999999',
      server_revision:1,is_archived:false,created_at:jetzt(),updated_at:jetzt(),titel:window.__kvVergleich.titel||'Vorgabe',state:window.__kvVergleich}]:[]
  });
  let db=null;try{db=JSON.parse(sessionStorage.getItem(KEY)||'null')}catch{}
  if(!db)db=start();
  const sichern=()=>{try{sessionStorage.setItem(KEY,JSON.stringify(db))}catch{}};
  sichern();
  const kopie=x=>JSON.parse(JSON.stringify(x));
  window.__fake={get db(){return db},sichern,anfragen:[],rpcs:[],PID,KID,UID,ki:null};
  // Die KI-Speicherung wie in der Datenbank: dieselbe Revisionsprüfung wie das Speichern im Werkzeug.
  async function rpc(name,args){
    window.__fake.rpcs.push({name,args:kopie(args||{})});
    if(name!=='office_kostenvergleich_ki_speichern')return {data:null,error:null};
    if(rolle==='fremd')return {data:[],error:null};
    const r=db.office_kostenvergleiche.find(x=>x.id===args.p_vergleich&&Number(x.server_revision)===Number(args.p_revision));
    if(!r)return {data:[],error:null};
    r.state=kopie(args.p_state);r.titel=String(args.p_state?.titel||r.titel).slice(0,160);r.server_revision=Number(r.server_revision)+1;r.updated_at=jetzt();
    sichern();return {data:[{id:r.id,server_revision:r.server_revision,updated_at:r.updated_at}],error:null};
  }
  // Assistent: bereit, und ein fester Vorschlag (ein neuer Bieter, eine neue Teilleistung, zwei Beträge, Vergabe).
  async function invoke(name,{body}={}){
    window.__fake.anfragen.push({name,body:kopie(body||{})});
    if(window.__fake.ki)return window.__fake.ki(name,body);
    if(name!=='office-kostenvergleich-ai')return {data:null,error:{message:'unbekannte Funktion'}};
    if(body?.action==='status')return {data:{ready:true,version:'office-kostenvergleich-ai-v1',model:'test-modell',can_edit:true},error:null};
    const zeile=(db.office_kostenvergleiche[0]?.state?.zeilen||[])[0]?.id||'Z1';
    return {data:{version:'office-kostenvergleich-ai-v1',authority:'none',model:'test-modell',base_revision:body.expected_revision,can_edit:true,quellen:[],
      result:{text:'Aus dem Angebot: Bieter C mit zwei Beträgen.',links:[],fragen:['Ist die Statik enthalten?'],hinweise:[],
        vorschlag:{bieter:[{ref:'B1',name:'Bieter C',angebot:'2026-09-25',art:'angebot',brutto:true,nachlass:'',skonto:'',notiz:''}],
          zeilen:[{ref:'Z1',titel:'Dach',gruppe:'vergleichbar',kgs:[],notiz:''}],
          werte:[{zeile,bieter:'B1',betrag:'60000',umfang:'ohne Statik',status:''},{zeile:'Z1',bieter:'B1',betrag:'150000',umfang:'',status:''}],
          aenderungen:[],vergabe:null}}},error:null};
  }
  function builder(table){
    const filter=[];let op='select',daten=null,einzeln=false,zurueck=false,sort=null,grenze=null;
    const q={
      select(){if(op!=='select')zurueck=true;return q},
      eq(c,v){filter.push(r=>String(r[c])===String(v));return q},
      in(c,v){filter.push(r=>v.map(String).includes(String(r[c])));return q},
      order(c,o){sort=[c,o?.ascending!==false];return q},
      limit(n){grenze=n;return q},
      insert(p){op='insert';daten=p;return q},
      update(p){op='update';daten=p;return q},
      delete(){op='delete';return q},
      single(){einzeln=true;return q},maybeSingle(){einzeln=true;return q},
      then(ok,bad){return Promise.resolve(lauf()).then(ok,bad)}
    };
    function lauf(){
      const zeilen=db[table]||(db[table]=[]);
      // RLS im Kleinen: wer nicht im Team ist (und nicht leitet), ändert keinen Kostenvergleich und legt keinen an.
      const fremd=rolle==='fremd'&&['office_kostenvergleiche','office_kosten_instances'].includes(table);
      if(op==='insert'){
        if(fremd)return {data:null,error:{code:'42501',message:'new row violates row-level security policy'}};
        const neu=(Array.isArray(daten)?daten:[daten]).map(p=>({id:crypto.randomUUID(),created_at:jetzt(),updated_at:jetzt(),
          ...(['office_kostenvergleiche'].includes(table)?{server_revision:1,is_archived:false}:{}),...kopie(p)}));
        zeilen.push(...neu);sichern();
        return {data:einzeln?kopie(neu[0]):kopie(neu),error:null};
      }
      let treffer=zeilen.filter(r=>filter.every(f=>f(r)));
      if(op==='update'){
        if(fremd)treffer=[];
        for(const r of treffer){Object.assign(r,kopie(daten));if('server_revision' in r)r.server_revision=Number(r.server_revision)+1;r.updated_at=jetzt()}
        sichern();return {data:zurueck?kopie(treffer):null,error:null};
      }
      if(op==='delete'){db[table]=zeilen.filter(r=>!treffer.includes(r));sichern();return {data:null,error:null}}
      if(sort)treffer=[...treffer].sort((a,b)=>(String(a[sort[0]])<String(b[sort[0]])?-1:String(a[sort[0]])>String(b[sort[0]])?1:0)*(sort[1]?1:-1));
      if(grenze)treffer=treffer.slice(0,grenze);
      return {data:einzeln?(treffer[0]?kopie(treffer[0]):null):kopie(treffer),error:null};
    }
    return q;
  }
  const client={
    auth:{getSession:async()=>({data:{session},error:null}),getUser:async()=>({data:{user:session.user},error:null}),
      onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),signOut:async()=>({error:null})},
    from:t=>builder(t),rpc,functions:{invoke}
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
