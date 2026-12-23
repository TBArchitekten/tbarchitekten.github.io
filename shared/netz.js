/* TBA Office · Wenn das Netz kurz weg ist (23.12.2026, Claude; Durchsicht vom 22.12.2026).
   Reißt die Verbindung mitten in einer Anfrage, weiß der Browser nur «Failed to fetch», nicht, ob sie noch angekommen ist.
   Wer dann abbricht, lässt Halbes stehen; wer aufräumt, löscht manchmal, was schon gespeichert ist; wer neu schickt, schreibt
   doppelt. Darum schickt das Office eine Anfrage nach einem Abriss noch einmal, aber nur, wenn dabei nichts doppelt entstehen kann:
     - Lesen;
     - Ändern und Löschen; trägt eine Änderung eine Fassungsprüfung («nur, wenn updated_at noch … ist»), wird vorher nachgesehen, ob sie schon da ist;
     - Hochladen unter einem eigenen Pfad: Gibt es die Datei beim zweiten Mal schon, war das erste angekommen;
     - neue Zeilen mit eigener Kennung: Die vergibt kennungen() schon hier. Gibt es sie beim zweiten Mal schon, ist es dieselbe Zeile.
   Lässt sich auch danach nicht sagen, ob die Zeile einer Datei angekommen ist, bleibt die Datei liegen, auch wenn die Seite gleich
   aufräumen will: Ein Eintrag ohne Datei wäre schlimmer als eine Datei ohne Eintrag.
   Handlungen (RPC) und die KI schickt es nie von selbst noch einmal. Für Handlungen, die es genau einmal geben darf, gibt es akt().
   Ohne Abriss ändert sich nichts: eine Anfrage, eine Antwort. */
(function(root){
'use strict';
const PAUSEN=[400,1200,3000],s=v=>v===null||v===undefined?'':String(v);
const neueId=()=>root.crypto?.randomUUID?root.crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g,()=>Math.floor(Math.random()*16).toString(16));
// Eine Pause; ist das Gerät offline, endet sie, sobald es wieder Netz hat.
const pause=ms=>new Promise(ok=>{const ende=()=>{clearTimeout(uhr);root.removeEventListener?.('online',ende);ok()},uhr=setTimeout(ende,ms);if(root.navigator?.onLine===false)root.addEventListener?.('online',ende)});

const kopf=(init,k)=>{const h=init?.headers;if(!h)return '';if(typeof h.get==='function')return s(h.get(k));for(const n of Object.keys(h))if(n.toLowerCase()===k.toLowerCase())return s(h[n]);return ''};
const koerper=init=>{try{return typeof init?.body==='string'?JSON.parse(init.body):null}catch{return null}};
const zeilen=init=>{const k=koerper(init);return !k?[]:Array.isArray(k)?k:[k]};
const KEIN_FILTER=/^(select|columns|order|limit|offset|on_conflict)$/,FASSUNG=/^(updated_at|server_revision|revision|version)$/;
/* Darf diese Anfrage nach einem Abriss noch einmal hinaus? '' nein; 'ja'; 'datei', 'zeilen', 'fassung': ja, aber mit Nachsehen. */
function art(url,init){
  const u=new URL(url,root.location?.href||'http://localhost'),m=s(init?.method||'GET').toUpperCase(),p=u.pathname;
  if(m==='GET'||m==='HEAD')return 'ja';
  if(p.includes('/storage/v1/object/')){
    if(/\/object\/(sign|list|info)\//.test(p))return m==='POST'?'ja':'';
    if(/\/object\/(move|copy|upload)(\/|$)/.test(p))return '';
    return m==='POST'?(kopf(init,'x-upsert')==='true'?'ja':'datei'):m==='PUT'||m==='DELETE'?'ja':'';
  }
  if(!p.includes('/rest/v1/')||p.includes('/rest/v1/rpc/'))return '';
  const vorzug=kopf(init,'Prefer');
  if(m==='POST'){if(/resolution=(merge|ignore)-duplicates/.test(vorzug))return 'ja';const z=zeilen(init);return z.length&&z.every(x=>x&&typeof x.id==='string'&&x.id)?'zeilen':''}
  if(m==='PATCH'){const k=koerper(init),f=[...u.searchParams.keys()].filter(q=>!KEIN_FILTER.test(q));return !k||!f.length?'':f.some(q=>q in k||FASSUNG.test(q))?'fassung':'ja'}
  // Wer wissen will, was er gelöscht hat, bekäme beim zweiten Mal «nichts».
  return m==='DELETE'&&!/return=representation/.test(vorzug)?'ja':'';
}
const abgerissen=(e,init)=>!!e&&e.name!=='AbortError'&&!init?.signal?.aborted&&(e instanceof TypeError||/fetch|network|load failed|connection/i.test(s(e.message)));
// In den Meldungen der Seiten steht der Grund in Worten, nicht «Failed to fetch».
function klar(e,url){const rest=s(url).includes('/rest/v1/'),f=new TypeError(rest?'bitte noch einmal versuchen':'Keine Verbindung, bitte noch einmal versuchen');f.name=rest?'Keine Verbindung':'TypeError';f.cause=e;return f}
const antwort=(wert,status)=>new Response(wert===null?null:JSON.stringify(wert),{status,headers:{'Content-Type':'application/json'}});
const lies=(init,dazu={})=>{const h={};for(const k of ['apikey','Authorization','Accept-Profile','X-Client-Info'])if(kopf(init,k))h[k]=kopf(init,k);if(kopf(init,'Content-Profile'))h['Accept-Profile']=kopf(init,'Content-Profile');return {method:'GET',headers:{...h,Accept:'application/json',...dazu}}};
// Die eigenen Zeilen sind schon da: die Antwort, die verloren ging. null, wenn eine fehlt (dann war es eine fremde Kollision).
async function schonDa(echt,url,init){
  const ids=zeilen(init).map(z=>z.id),u=new URL(url,root.location?.href||'http://localhost'),wahl=u.searchParams.get('select'),da=[];
  for(let i=0;i<ids.length;i+=80){const q=new URL(u.origin+u.pathname);q.searchParams.set('id','in.('+ids.slice(i,i+80).join(',')+')');q.searchParams.set('select',wahl?wahl+(/(^|,)(id|\*)(,|$)/.test(wahl)?'':',id'):'id');const r=await echt(q.toString(),lies(init));if(!r.ok)return null;da.push(...await r.json())}
  if(da.length!==ids.length)return null;if(!/return=representation/.test(kopf(init,'Prefer')))return antwort(null,201);
  const je=new Map(da.map(z=>[z.id,z])),l=ids.every(id=>je.has(id))?ids.map(id=>je.get(id)):da;return antwort(/pgrst\.object/.test(kopf(init,'Accept'))?l[0]:l,201);
}
/* Eine Änderung mit Fassungsprüfung: true, wenn die Zeile noch die alte ist (also noch einmal); eine Antwort, wenn schon steht, was
   geschrieben werden sollte (sie war angekommen); sonst null: Jemand anderes war schneller, oder es lässt sich nicht sagen. */
const geordnet=v=>Array.isArray(v)?v.map(geordnet):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,geordnet(v[k])])):v;
const ZEIT=/^\d{4}-\d\d-\d\dT\d\d:\d\d/,gleich=(a,b)=>typeof a==='string'&&typeof b==='string'&&ZEIT.test(a)&&ZEIT.test(b)?Date.parse(a)===Date.parse(b):JSON.stringify(geordnet(a??null))===JSON.stringify(geordnet(b??null));
async function nachgesehen(echt,url,init){
  const k=koerper(init),frage=async weg=>{const u=new URL(url,root.location?.href||'http://localhost');for(const q of [...u.searchParams.keys()])if(/^(select|columns|order)$/.test(q)||weg(q))u.searchParams.delete(q);if(![...u.searchParams.keys()].some(q=>/(^|_)id$/.test(q)))return [];u.searchParams.set('limit','2');const r=await echt(u.toString(),lies(init));return r.ok?await r.json():[]};
  if((await frage(()=>false)).length)return true;
  const l=await frage(q=>q in k||FASSUNG.test(q));if(l.length!==1||!Object.keys(k).every(q=>q==='updated_at'||gleich(k[q],l[0][q])))return null;
  return /return=representation/.test(kopf(init,'Prefer'))?antwort(/pgrst\.object/.test(kopf(init,'Accept'))?l[0]:l,200):antwort(null,204);
}
const gibtEs=async r=>{if(r.ok||![400,409].includes(r.status))return false;try{return /duplicate|already exists/i.test(await r.clone().text())}catch{return false}};

function mach(echt,{pausen=PAUSEN,warte=pause}={}){
  const ungewiss=new Set();
  return async(eingabe,init)=>{
    if(ungewiss.size&&/^delete$/i.test(s(init?.method))&&s(eingabe).includes('/storage/v1/object/')){
      const l=koerper(init)?.prefixes;if(Array.isArray(l)&&l.some(p=>ungewiss.has(p))){const rest=l.filter(p=>!ungewiss.delete(p));if(!rest.length)return antwort([],200);init={...init,body:JSON.stringify({prefixes:rest})}}
    }
    try{return await echt(eingabe,init)}
    catch(e){
      if(typeof eingabe!=='string'&&!(eingabe instanceof URL)||!abgerissen(e,init))throw e;
      const url=s(eingabe);let a='';try{a=art(url,init)}catch{}
      for(const p of a?pausen:[]){
        await warte(p);if(init?.signal?.aborted)throw e;
        try{
          if(a==='fassung'){const n=await nachgesehen(echt,url,init);if(n===null)break;if(n!==true)return n}
          const r=await echt(eingabe,init);
          if(a==='datei'&&await gibtEs(r)){const pfad=decodeURIComponent(new URL(url,root.location?.href||'http://localhost').pathname.split('/storage/v1/object/')[1]||'');return antwort({Key:pfad,Id:''},200)}
          if(a==='zeilen'&&r.status===409)return await schonDa(echt,url,init)||r;
          return r;
        }catch(f){if(!abgerissen(f,init))throw f;e=f}
      }
      if(a==='zeilen')for(const z of zeilen(init))if(z.storage_path)ungewiss.add(z.storage_path);
      throw klar(e,url);
    }
  };
}

// Tabellen, deren Zeilen eine eigene Kennung haben (id uuid, gen_random_uuid): Sie kommt ab jetzt aus der Seite.
const MIT_KENNUNG=['isabella_tasks','minds_work_buckets','minds_work_files','minds_work_folders','office_ausgaben','office_besprechungen','office_eingaenge','office_kosten_instances','office_kostenvergleiche',
  'office_leitidee_eintraege','office_leitidee_pruefungen','office_machbarkeiten','office_pages_medien','office_pages_plaene','office_pages_plan_indizes','office_pages_staende','office_projects','office_projekt_fragen',
  'office_projektdokument_zeilen','office_projektdokumente','office_terminplan_instances','office_vergaben'];
const mitId=z=>z&&typeof z==='object'&&!z.id?{...z,id:neueId()}:z;
function kennungen(client){
  if(typeof client?.from!=='function')return client;const von=client.from.bind(client),mit=new Set(MIT_KENNUNG);
  client.from=tabelle=>{const q=von(tabelle);if(mit.has(tabelle)&&typeof q?.insert==='function'){const ein=q.insert.bind(q);q.insert=(w,o)=>ein(Array.isArray(w)?w.map(mitId):mitId(w),o)}return q};
  return client;
}

// Der Abriss, wie ihn supabase-js weitergibt: ein Fehler ohne Antwort (Status 0) oder mit dem Grund von oben.
const riss=r=>{const e=r?.error===undefined?r:r.error;return !!e&&(r?.status===0||/Keine Verbindung|failed to fetch|load failed|networkerror/i.test(s(e.name)+' '+s(e.message)))};
/* Eine Handlung, die es genau einmal geben darf (ausgeben, eintragen, festhalten). rufe() → {data,error,status}; fertig() → ob sie schon
   geschehen ist (true, false). Nach einem Abriss wird erst nachgesehen, dann noch einmal gerufen. */
async function akt(rufe,fertig,{pausen=[600,1800],warte=pause}={}){
  const schon=async()=>{try{return await fertig()===true}catch{return false}};let r=await rufe();
  for(const p of pausen){if(!riss(r))break;await warte(p);if(await schon())return {data:null,error:null,nachgesehen:true};r=await rufe()}
  return r?.error&&await schon()?{data:null,error:null,nachgesehen:true}:r;
}
/* Die Datenbank gibt höchstens 1.000 Zeilen auf einmal und sagt nicht, dass etwas fehlt. alle(frage) holt sie in Scheiben; frage() baut die
   Abfrage jedes Mal neu, mit einer festen Reihenfolge. */
async function alle(frage,{je=1000,hoechstens=20000}={}){
  const data=[];for(let i=0;i<hoechstens;i+=je){const r=await frage().range(i,i+je-1);if(r.error)return r;data.push(...(r.data||[]));if((r.data||[]).length<je)break}return {data,error:null};
}
/* Ein Mac schreibt Umlaute in Dateinamen manchmal in zwei Zeichen («u» und «¨»). Das sieht gleich aus und ist es nicht: Zuordnen, Suchen und
   gleichnamige Ordner gingen daran vorbei. Im Office heißt eine Datei überall gleich (NFC). */
try{const P=root.File?.prototype,d=P&&Object.getOwnPropertyDescriptor(P,'name');if(d?.get)Object.defineProperty(P,'name',{...d,get(){return d.get.call(this).normalize('NFC')}})}catch{}
const api={mach,art,kennungen,MIT_KENNUNG,akt,riss,neueId,pause,alle};
if(root.fetch)api.fetch=mach((...x)=>root.fetch(...x));
root.TBA_NETZ=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
