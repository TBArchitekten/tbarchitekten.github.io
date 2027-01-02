/* Nachbau des Servers für das Notizbuch (02.01.2027): Die Tabellen liegen hier in Node, nicht im Browser. So stehen mehrere Geräte und Personen vor
   demselben Stand, jedes mit eigenem Speicher, und was eines schreibt, kommt beim anderen nur an, wenn es wirklich gesichert und gemeldet wurde.
   Wer was sieht, ist wie in der Datenbank geregelt (20270102130000_office_notizbuch_lesen.sql, 20270102140000_office_notizbuch_sprachen.sql,
   20270102160000_office_notizbuch_buch.sql; geprüft in tests/sql/office-notizbuch-acceptance.sql und office-notizbuch-buch-acceptance.sql). Bilder liegen in lager. */
import {createHash} from 'node:crypto';const md5=t=>createHash('md5').update(t).digest('hex');
const T='office_notizbuch_',PERSON=new Set(['marken','stand','eintraege','gespraeche','nachrichten','gesehen','themen','zuordnung','ordnung'].map(x=>T+x)),kopie=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
const EINMAL={[T+'stand']:['person','text_id'],[T+'fassungen']:['text_id','sprache'],office_einstellungen:['user_id','schluessel'],[T+'nachrichten']:['gespraech_id','kennung','wer'],[T+'gesehen']:['ding'],[T+'zuordnung']:['thema_id','ding'],[T+'ordnung']:['person'],office_skizze_schritte:['skizze_id','kennung']};
// uhr: ein fester Beginn, von dem aus jede Änderung eine Sekunde später liegt; ohne ihn gilt die wirkliche Zeit, wie im Browser.
export function neuerServer({texte=[],fassungen=[],skizzen=[],mitglieder,uhr:beginn=null}){
  const DB={office_members:mitglieder,[T+'texte']:texte.map(t=>({eigen:null,autor:'',jahr:'',art:'original',kurz:'',warum:'',quelle:'',quelle_url:null,archiviert:false,created_by:mitglieder[0].user_id,created_at:'2027-01-02T08:00:00Z',updated_at:'2027-01-02T08:00:00Z',sprache:'de',ki:false,entsteht:null,...t,woerter:t.inhalt.split(/\s+/).length,inhalt_md5:md5(t.inhalt)})),office_einstellungen:[],office_skizzen:skizzen.map(z=>({titel:'',lesetext:'',vorschau:null,archiviert:false,created_at:'2027-01-02T08:30:00Z',updated_at:'2027-01-02T08:30:00Z',...z})),office_skizze_schritte:[]},lager=new Map();
  DB[T+'fassungen']=fassungen.map(f=>({kurz:'',warum:'',ki:true,created_by:null,...f,zu:md5(texte.find(t=>t.id===f.text_id).inhalt)}));
  for(const t of PERSON)DB[t]=[];let uhr=beginn?Date.parse(beginn):0,nr=0;const jetzt=()=>new Date(uhr=beginn?uhr+1000:Math.max(uhr+1,Date.now())).toISOString(),geraete=new Set(),anfragen=[];
  const darf=(t,z,ich)=>t==='office_members'||(t==='office_skizzen'?z.eigen===ich:t==='office_skizze_schritte'?DB.office_skizzen.some(x=>x.id===z.skizze_id&&x.eigen===ich):t==='office_einstellungen'?z.user_id===ich:t===T+'fassungen'?DB[T+'texte'].some(x=>x.id===z.text_id&&darf(T+'texte',x,ich)):t===T+'texte'?z.eigen===null||z.eigen===ich:z.person===ich||t===T+'marken'&&z.geteilt&&DB[T+'texte'].some(x=>x.id===z.text_id&&x.eigen===null));
  const melde=(table,eventType,neu,alt,person)=>{for(const g of geraete)if(!g.ab&&(eventType==='DELETE'||darf(table,neu,g.ich)))void g.page.evaluate(e=>window.__gemeldet?.(e),{table,eventType,new:kopie(neu)||{},old:alt||{}}).catch(()=>{})};
  function bediene(a,ich){
    const {t,op}=a,l=DB[t];if(!l)return {data:null,error:{code:'PGRST205',message:'Could not find the table '+t}};anfragen.push({t,op,ich});
    const sieht=l.filter(z=>darf(t,z,ich)),wie=(z,c,v)=>String(z[c]??'').toLowerCase().includes(v.replace(/^%|%$/g,'').toLowerCase()),passt=z=>a.f.every(([k,c,v])=>k==='eq'?z[c]===v:k==='neq'?z[c]!==v:k==='in'?v.includes(z[c]):k==='ilike'?wie(z,c,v):k==='is'?(z[c]??null)===v:k==='gt'?z[c]>v:k==='or'?c.split(',').some(x=>{const [,k,wie_,v]=/^(\w+)\.(ilike|is|lt)\.(.*)$/.exec(x);return wie_==='ilike'?wie(z,k,v):wie_==='is'?z[k]==null:z[k]!=null&&z[k]<v}):true),einmal=EINMAL[t]||['id'];let aus;
    if(op==='insert'||op==='upsert'){
      const felder=x=>Object.keys(x).sort().join();if(Array.isArray(a.wert)&&a.wert.some(x=>felder(x)!==felder(a.wert[0])))return {data:null,error:{code:'PGRST102',message:'All object keys must match'}};
      aus=[];for(const w of [].concat(a.wert)){
        const z={...(PERSON.has(t)?{person:ich}:{}),...(t===T+'themen'?{id:globalThis.crypto.randomUUID(),satz:'',von:'ich',fest:false,aufgeloest:false}:t===T+'zuordnung'?{von:'ich',raus:false}:t==='office_skizzen'?{titel:'',lesetext:'',merkmale:{},vorschau:null,archiviert:false,angeheftet:false}:{}),...(t===T+'texte'?{id:globalThis.crypto.randomUUID(),created_by:ich,eigen:null}:{}),...w},da=l.find(x=>einmal.every(k=>x[k]===z[k]));if(PERSON.has(t)&&z.person!==ich||z.user_id&&z.user_id!==ich||z.text_id&&!DB[T+'texte'].some(x=>x.id===z.text_id&&darf(T+'texte',x,ich))||z.thema_id&&!DB[T+'themen'].some(x=>x.id===z.thema_id&&x.person===ich)||[['eintrag_id',T+'eintraege','person'],['marke_id',T+'marken','person'],['skizze_id','office_skizzen','eigen']].some(([k,tab,wem])=>z[k]&&!DB[tab].some(x=>x.id===z[k]&&x[wem]===ich)))return {data:null,error:{code:'42501',message:'new row violates row-level security policy'}};
        if(da){if(op==='insert'||da.person&&da.person!==ich)return {data:null,error:{code:op==='insert'?'23505':'42501',message:'duplicate key'}};if(!a.opt?.ignoreDuplicates){Object.assign(da,z,{created_at:da.created_at,updated_at:jetzt()});melde(t,'UPDATE',da,{},ich)}aus.push(da);continue}
        const n={created_at:jetzt(),...z,updated_at:jetzt()};if(t===T+'nachrichten'||t==='office_skizze_schritte')n.nr=++nr;if(t===T+'texte')Object.assign(n,{woerter:n.inhalt.split(/\s+/).length,inhalt_md5:md5(n.inhalt),archiviert:false,sprache:n.sprache||'de',ki:!!n.ki,entsteht:n.entsteht||null,...(n.art?{}:{art:'eigen'})});if(t===T+'fassungen')Object.assign(n,{kurz:'',warum:'',ki:true,...n,zu:DB[T+'texte'].find(x=>x.id===n.text_id).inhalt_md5});l.push(n);aus.push(n);melde(t,'INSERT',n,{},ich);
      }
    }else if(op==='update'){const meins=z=>{const x=t===T+'fassungen'?DB[T+'texte'].find(y=>y.id===z.text_id):z;return x.created_by===ich||x.eigen===ich||z.created_by===ich};aus=sieht.filter(passt).filter(z=>![T+'texte',T+'fassungen'].includes(t)||meins(z));
      for(const z of aus)Object.assign(z,a.wert,{updated_at:jetzt()},!a.wert.inhalt?{}:t===T+'texte'?{woerter:a.wert.inhalt.split(/\s+/).length,inhalt_md5:md5(a.wert.inhalt)}:t===T+'fassungen'?{zu:DB[T+'texte'].find(x=>x.id===z.text_id).inhalt_md5}:{})}
    else if(op==='delete'){aus=sieht.filter(passt).filter(z=>!z.person||z.person===ich);for(const z of aus){l.splice(l.indexOf(z),1);melde(t,'DELETE',null,{id:z.id},ich);if(t===T+'texte')for(const k of ['marken','stand','fassungen'])DB[T+k]=DB[T+k].filter(x=>x.text_id!==z.id);if([T+'eintraege',T+'marken',T+'themen','office_skizzen'].includes(t))for(const k of ['gesehen','zuordnung'])DB[T+k]=DB[T+k].filter(x=>x.ding!==z.id&&x.thema_id!==z.id)}}
    else{aus=sieht.filter(passt);for(const [c,ab] of [...a.ordnung].reverse())aus=[...aus].sort((p,q)=>(p[c]<q[c]?-1:p[c]>q[c]?1:0)*(ab?1:-1));if(a.von!==null)aus=aus.slice(a.von,a.bis+1)}
    const spalten=a.spalten&&a.spalten!=='*'?a.spalten.split(',').map(x=>x.trim()):null,nur=z=>spalten?Object.fromEntries(spalten.map(k=>[k,z[k]])):z;aus=kopie(aus.map(nur));
    return {data:a.eine?aus[0]||null:op==='select'||a.spalten?aus:null,error:a.eine==='genau'&&aus.length!==1?{code:'PGRST116',message:'not one row'}:null};
  }
  // Der Speicher: Im eigenen Bereich liest und schreibt nur die Person.
  const lege=(a,ich)=>{const mein=p=>p.startsWith(ich+'/personal/');if(a.tu==='hinauf'){if(!mein(a.pfad))return {error:{message:'new row violates row-level security policy'}};if(lager.has(a.pfad))return {error:{message:'The resource already exists'}};lager.set(a.pfad,a.inhalt);return {data:{path:a.pfad},error:null}}
    if(a.tu==='weg'){for(const p of a.pfade)if(mein(p))lager.delete(p);return {data:[],error:null}}return {data:a.pfade.map(p=>mein(p)&&lager.has(p)?{path:p,signedUrl:lager.get(p)}:{path:p,signedUrl:null,error:'not found'}),error:null}};
  return {DB,lager,anfragen,geraete,jetzt,bediene,melde,
    // Ein Gerät: eigener Browser, eigene Person. g.ab=true: Es hat kein Netz.
    async geraet(browser,{ich,wie={},root,adresse='notizbuch.html',vorher=null}){
      const ctx=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1,timezoneId:'Europe/Berlin',locale:'de-DE',...wie}),page=await ctx.newPage(),g={page,ctx,ich,ab:false,fehler:[]};geraete.add(g);page.on('pageerror',e=>g.fehler.push(e.message));
      await page.exposeFunction('__server',a=>g.ab?{riss:true}:bediene(a,ich));await page.exposeFunction('__lager',a=>g.ab?{data:null,error:{message:'Failed to fetch'}}:lege(a,ich));await page.addInitScript(u=>{window.__uid=u},ich);if(vorher)await vorher(page,g);await page.goto(root+adresse);g.zu=async()=>{geraete.delete(g);await ctx.close()};return g;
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
    for(const k of ['eq','neq','in','gt'])b[k]=(c,v)=>{a.f.push([k,c,v]);return b};b.order=(c,o)=>{a.ordnung.push([c,o?.ascending!==false]);return b};b.limit=n=>{a.von=0;a.bis=n-1;return b};b.range=(v,e)=>{a.von=v;a.bis=e;return b};
    b.single=()=>{a.eine='genau';return b};b.maybeSingle=()=>{a.eine='eine';return b};b.then=(ja,nein)=>window.__server(JSON.parse(JSON.stringify(a))).then(r=>r.riss?{data:null,error:{message:'TypeError: Failed to fetch'}}:r).then(ja,nein);return b};
  window.supabase={createClient:()=>({from,auth:{getSession:async()=>({data:{session},error:null}),getUser:async()=>({data:{user:session.user},error:null}),refreshSession:async()=>({data:{session},error:null}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},rpc:async()=>({data:null,error:null}),
    storage:{from:()=>({upload:async(pfad,b)=>window.__lager({tu:'hinauf',pfad,inhalt:await new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(b)})}),createSignedUrls:async pfade=>window.__lager({tu:'adressen',pfade}),remove:async pfade=>window.__lager({tu:'weg',pfade})})},
    channel:()=>{const c={on(art,o,cb){hoerer.push({...o,cb});return c},subscribe(cb){setTimeout(()=>cb?.('SUBSCRIBED'),0);return c},track(){},presenceState:()=>({})};return c},removeChannel:async()=>{}})};
})();`;
