/* Nachbau des Servers für das Notizbuch (02.01.2027): Die Tabellen liegen hier in Node, nicht im Browser. So stehen mehrere Geräte und Personen vor
   demselben Stand, jedes mit eigenem Speicher, und was eines schreibt, kommt beim anderen nur an, wenn es wirklich gesichert und gemeldet wurde.
   Wer was sieht, ist wie in der Datenbank geregelt (20270102130000_office_notizbuch_lesen.sql, 20270102140000_office_notizbuch_sprachen.sql; geprüft in
   tests/sql/office-notizbuch-acceptance.sql). */
import {createHash} from 'node:crypto';const md5=t=>createHash('md5').update(t).digest('hex');
const T='office_notizbuch_',PERSON=new Set(['marken','stand','eintraege','gespraeche','nachrichten'].map(x=>T+x)),kopie=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
export function neuerServer({texte=[],fassungen=[],mitglieder}){
  const DB={office_members:mitglieder,[T+'texte']:texte.map(t=>({eigen:null,autor:'',jahr:'',art:'original',kurz:'',warum:'',quelle:'',quelle_url:null,archiviert:false,created_by:mitglieder[0].user_id,created_at:'2027-01-02T08:00:00Z',updated_at:'2027-01-02T08:00:00Z',sprache:'de',ki:false,entsteht:null,...t,woerter:t.inhalt.split(/\s+/).length,inhalt_md5:md5(t.inhalt)})),office_einstellungen:[]};
  DB[T+'fassungen']=fassungen.map(f=>({kurz:'',warum:'',ki:true,created_by:null,...f,zu:md5(texte.find(t=>t.id===f.text_id).inhalt)}));
  for(const t of PERSON)DB[t]=[];let uhr=Date.parse('2027-01-02T09:00:00Z'),nr=0;const jetzt=()=>new Date(uhr+=1000).toISOString(),geraete=new Set(),anfragen=[];
  const darf=(t,z,ich)=>t==='office_members'||(t==='office_einstellungen'?z.user_id===ich:t===T+'fassungen'?DB[T+'texte'].some(x=>x.id===z.text_id&&darf(T+'texte',x,ich)):t===T+'texte'?z.eigen===null||z.eigen===ich:z.person===ich||t===T+'marken'&&z.geteilt&&DB[T+'texte'].some(x=>x.id===z.text_id&&x.eigen===null));
  const melde=(table,eventType,neu,alt,person)=>{for(const g of geraete)if(!g.ab&&(eventType==='DELETE'||darf(table,neu,g.ich)))void g.page.evaluate(e=>window.__gemeldet?.(e),{table,eventType,new:kopie(neu)||{},old:alt||{}}).catch(()=>{})};
  function bediene(a,ich){
    const {t,op}=a,l=DB[t];if(!l)return {data:null,error:{code:'PGRST205',message:'Could not find the table '+t}};anfragen.push({t,op,ich});
    const sieht=l.filter(z=>darf(t,z,ich)),wie=(z,c,v)=>String(z[c]??'').toLowerCase().includes(v.replace(/^%|%$/g,'').toLowerCase()),passt=z=>a.f.every(([k,c,v])=>k==='eq'?z[c]===v:k==='neq'?z[c]!==v:k==='in'?v.includes(z[c]):k==='ilike'?wie(z,c,v):k==='is'?(z[c]??null)===v:k==='or'?c.split(',').some(x=>{const q=/^(\w+)\.ilike\.(.*)$/.exec(x);return wie(z,q[1],q[2])}):true),einmal=t===T+'stand'?['person','text_id']:t===T+'fassungen'?['text_id','sprache']:t==='office_einstellungen'?['user_id','schluessel']:t===T+'nachrichten'?['gespraech_id','kennung','wer']:['id'];let aus;
    if(op==='insert'||op==='upsert'){
      aus=[];for(const w of [].concat(a.wert)){
        const z={...(PERSON.has(t)?{person:ich}:{}),...(t===T+'texte'?{id:globalThis.crypto.randomUUID(),created_by:ich,eigen:null}:{}),...w},da=l.find(x=>einmal.every(k=>x[k]===z[k]));if(PERSON.has(t)&&z.person!==ich||z.user_id&&z.user_id!==ich||z.text_id&&!DB[T+'texte'].some(x=>x.id===z.text_id&&darf(T+'texte',x,ich)))return {data:null,error:{code:'42501',message:'new row violates row-level security policy'}};
        if(da){if(op==='insert'||da.person&&da.person!==ich)return {data:null,error:{code:op==='insert'?'23505':'42501',message:'duplicate key'}};if(!a.opt?.ignoreDuplicates){Object.assign(da,z,{created_at:da.created_at,updated_at:jetzt()});melde(t,'UPDATE',da,{},ich)}aus.push(da);continue}
        const n={created_at:jetzt(),...z,updated_at:jetzt()};if(t===T+'nachrichten')n.nr=++nr;if(t===T+'texte')Object.assign(n,{woerter:n.inhalt.split(/\s+/).length,inhalt_md5:md5(n.inhalt),archiviert:false,sprache:n.sprache||'de',ki:!!n.ki,entsteht:n.entsteht||null,...(n.art?{}:{art:'eigen'})});if(t===T+'fassungen')Object.assign(n,{kurz:'',warum:'',ki:true,...n,zu:DB[T+'texte'].find(x=>x.id===n.text_id).inhalt_md5});l.push(n);aus.push(n);melde(t,'INSERT',n,{},ich);
      }
    }else if(op==='update'){const meins=z=>{const x=t===T+'fassungen'?DB[T+'texte'].find(y=>y.id===z.text_id):z;return x.created_by===ich||x.eigen===ich||z.created_by===ich};aus=sieht.filter(passt).filter(z=>![T+'texte',T+'fassungen'].includes(t)||meins(z));
      for(const z of aus)Object.assign(z,a.wert,{updated_at:jetzt()},!a.wert.inhalt?{}:t===T+'texte'?{woerter:a.wert.inhalt.split(/\s+/).length,inhalt_md5:md5(a.wert.inhalt)}:t===T+'fassungen'?{zu:DB[T+'texte'].find(x=>x.id===z.text_id).inhalt_md5}:{})}
    else if(op==='delete'){aus=sieht.filter(passt).filter(z=>!z.person||z.person===ich);for(const z of aus){l.splice(l.indexOf(z),1);melde(t,'DELETE',null,{id:z.id},ich);if(t===T+'texte')for(const k of ['marken','stand','fassungen'])DB[T+k]=DB[T+k].filter(x=>x.text_id!==z.id)}}
    else{aus=sieht.filter(passt);for(const [c,ab] of [...a.ordnung].reverse())aus=[...aus].sort((p,q)=>(p[c]<q[c]?-1:p[c]>q[c]?1:0)*(ab?1:-1));if(a.von!==null)aus=aus.slice(a.von,a.bis+1)}
    const spalten=a.spalten&&a.spalten!=='*'?a.spalten.split(',').map(x=>x.trim()):null,nur=z=>spalten?Object.fromEntries(spalten.map(k=>[k,z[k]])):z;aus=kopie(aus.map(nur));
    return {data:a.eine?aus[0]||null:op==='select'||a.spalten?aus:null,error:a.eine==='genau'&&aus.length!==1?{code:'PGRST116',message:'not one row'}:null};
  }
  return {DB,anfragen,geraete,jetzt,bediene,melde,
    // Ein Gerät: eigener Browser, eigene Person. g.ab=true: Es hat kein Netz.
    async geraet(browser,{ich,wie={},root,adresse='notizbuch.html',vorher=null}){
      const ctx=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1,timezoneId:'Europe/Berlin',locale:'de-DE',...wie}),page=await ctx.newPage(),g={page,ctx,ich,ab:false,fehler:[]};geraete.add(g);page.on('pageerror',e=>g.fehler.push(e.message));
      await page.exposeFunction('__server',a=>g.ab?{riss:true}:bediene(a,ich));await page.addInitScript(u=>{window.__uid=u},ich);if(vorher)await vorher(page,g);await page.goto(root+adresse);g.zu=async()=>{geraete.delete(g);await ctx.close()};return g;
    }};
}
// Dasselbe ohne Browser: So fragen die Werkzeuge der Assistenten, mit der Sitzung einer Person.
export const sitzung=(server,ich)=>({from:t=>{
  const a={t,op:'select',f:[],ordnung:[],von:null,bis:null,eine:null,spalten:null},b={};for(const op of ['insert','update','upsert'])b[op]=(wert,opt)=>{a.op=op;a.wert=wert;a.opt=opt;return b};
  b.select=s=>{a.spalten=s||'*';return b};for(const k of ['eq','neq','in','ilike','is'])b[k]=(c,v)=>{a.f.push([k,c,v]);return b};b.or=x=>{a.f.push(['or',x]);return b};b.order=(c,o)=>{a.ordnung.push([c,o?.ascending!==false]);return b};
  b.limit=n=>{a.von=0;a.bis=n-1;return b};b.range=(v,e)=>{a.von=v;a.bis=e;return b};b.single=()=>{a.eine='genau';return b};b.maybeSingle=()=>{a.eine='eine';return b};b.then=(ja,nein)=>Promise.resolve().then(()=>server.bediene(a,ich)).then(ja,nein);return b}});
// Was im Browser an die Stelle von supabase-js tritt: Es schickt jede Anfrage an den Server oben.
export const KLIENT=`(()=>{
  const ich=window.__uid,session={access_token:'fake',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:ich,email:'person@fixture.invalid'}},hoerer=[];
  window.__gemeldet=e=>{for(const h of hoerer)if(h.table===e.table&&h.event===e.eventType&&(!h.filter||h.filter==='person=eq.'+e.new.person))h.cb(e)};
  const from=t=>{
    const a={t,op:'select',f:[],ordnung:[],von:null,bis:null,eine:null,spalten:null},b={};
    for(const op of ['insert','update','upsert'])b[op]=(wert,opt)=>{a.op=op;a.wert=wert;a.opt=opt;return b};b.delete=()=>{a.op='delete';return b};b.select=s=>{a.spalten=s||'*';return b};
    for(const k of ['eq','neq','in'])b[k]=(c,v)=>{a.f.push([k,c,v]);return b};b.order=(c,o)=>{a.ordnung.push([c,o?.ascending!==false]);return b};b.limit=n=>{a.von=0;a.bis=n-1;return b};b.range=(v,e)=>{a.von=v;a.bis=e;return b};
    b.single=()=>{a.eine='genau';return b};b.maybeSingle=()=>{a.eine='eine';return b};b.then=(ja,nein)=>window.__server(JSON.parse(JSON.stringify(a))).then(r=>r.riss?{data:null,error:{message:'TypeError: Failed to fetch'}}:r).then(ja,nein);return b};
  window.supabase={createClient:()=>({from,auth:{getSession:async()=>({data:{session},error:null}),getUser:async()=>({data:{user:session.user},error:null}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},rpc:async()=>({data:null,error:null}),
    channel:()=>{const c={on(art,o,cb){hoerer.push({...o,cb});return c},subscribe(cb){setTimeout(()=>cb?.('SUBSCRIBED'),0);return c}};return c},removeChannel:async()=>{}})};
})();`;
