// TBA Office connector · Mein Notizbuch (02.01.2027, Claude): nachschlagen und lesen wie der eigene Assistent (_office/notizbuch-werkzeug.mjs), dazu zweierlei hineinlegen:
//   add_notebook_thought  einen Gedanken, in den Worten der Person, oder einen Link in ihr Buch;
//   add_notebook_text     einen Text zum Lesen, nur für sie oder für das Büro, auf Wunsch in mehreren Sprachen mit gleich gezählten Absätzen.
// Geschrieben wird mit den Rechten der Person; geändert oder gelöscht wird hier nichts. Zweimal dasselbe ergibt nichts doppelt.
import '../_office/notizbuch-kern.js';
import {alle} from '../_office/alle.mjs';
import {nachschlagen,textLesen,weg} from '../_office/notizbuch-werkzeug.mjs';
import {ToolError,must} from './office-tools.mjs';

const K=globalThis.TBA_NOTIZBUCH_KERN;
export const TEXTARTEN=Object.freeze(['original','einfuehrung','eigen']);
const GRENZEN=Object.freeze({titel:300,autor:200,jahr:40,kurz:600,warum:1000,quelle:1000,quelle_url:2000});
const rein=v=>String(v??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').replace(/\r\n?/g,'\n').trim();
const gleich=(a,b)=>rein(a).toLocaleLowerCase('de').replace(/[^\p{L}\p{N}]+/gu,' ').trim()===rein(b).toLocaleLowerCase('de').replace(/[^\p{L}\p{N}]+/gu,' ').trim();

/** Prüft einen Text, bevor etwas geschrieben wird, und sagt alles auf einmal, was nicht passt. */
export function pruefeText(a){
  const fehler=[],z={};for(const [k,max] of Object.entries(GRENZEN)){const v=rein(a?.[k]);if(v.length>max)fehler.push(k+' hat '+v.length+' Zeichen, möglich sind '+max);z[k]=v}
  const inhalt=rein(a?.text),art=rein(a?.art)||'original',fuer=rein(a?.fuer)||'mich';
  if(!z.titel)fehler.push('titel fehlt');if(!inhalt)fehler.push('text fehlt');if(inhalt.length>3e6)fehler.push('text ist zu lang; in Teilen hinzufügen');
  if(!TEXTARTEN.includes(art))fehler.push('art ist original, einfuehrung oder eigen');if(!['mich','buero'].includes(fuer))fehler.push('fuer ist mich oder buero');
  if(z.quelle_url&&!/^https?:\/\/\S+$/.test(z.quelle_url))fehler.push('quelle_url muss mit https:// beginnen');
  const sprache=rein(a?.sprache)||K.spracheVon(inhalt),absaetze=K.absaetze(inhalt).length,fassungen=[];if(!/^[a-z]{2}$/.test(sprache))fehler.push('sprache sind zwei Buchstaben, zum Beispiel de, es oder en');
  // Absatz 14 ist in jeder Sprache derselbe: Daran hängen Markierungen und Verweise.
  for(const [i,f] of (Array.isArray(a?.fassungen)?a.fassungen:[]).entries()){
    const k=rein(f?.sprache),x={sprache:k,titel:rein(f?.titel),kurz:rein(f?.kurz),warum:rein(f?.warum),inhalt:rein(f?.text)},n=K.absaetze(x.inhalt).length,wo='fassungen['+i+'] '+(k||'ohne sprache')+': ';
    if(!/^[a-z]{2}$/.test(k))fehler.push(wo+'sprache sind zwei Buchstaben');else if(k===sprache||fassungen.some(y=>y.sprache===k))fehler.push(wo+'Diese Sprache gibt es schon');
    if(!x.titel||x.titel.length>300)fehler.push(wo+'titel fehlt oder ist zu lang');if(x.kurz.length>600||x.warum.length>1000)fehler.push(wo+'kurz oder warum ist zu lang');if(n!==absaetze)fehler.push(wo+n+' Absätze statt '+absaetze+'; jeder Absatz und jede Überschrift braucht seine Entsprechung');
    fassungen.push(x);
  }
  if(fuer==='buero'&&art!=='eigen'&&!z.quelle)fehler.push('quelle fehlt: Ein Text für das Büro nennt, woher er kommt');
  if(fehler.length)throw new ToolError('Noch nichts geschrieben. Bitte ändern:\n- '+fehler.join('\n- '));
  return {...z,quelle_url:z.quelle_url||null,inhalt,art,fuer,sprache,ki:a?.von_ki===true,fassungen};
}

/** @param {{sb:any,userId:string,uuid?:()=>string}} o */
export function createOfficeNotizbuchTools({sb,userId,uuid=()=>crypto.randomUUID()}){
  if(!sb||!userId)throw new TypeError('office_notizbuch_context_required');
  async function addText(a){
    const {fuer,fassungen,...t}=pruefeText(a),da=must(await alle(()=>sb.from('office_notizbuch_texte').select('id,titel,autor,sprache,archiviert').order('created_at',{ascending:false}).order('id')),'Texte').find(x=>!x.archiviert&&gleich(x.titel,t.titel)&&(gleich(x.autor,t.autor)||!x.autor||!t.autor));
    const dazu=async(id,l)=>{for(const {inhalt,...f} of l)must(await sb.from('office_notizbuch_fassungen').insert({text_id:id,...f,inhalt,created_by:userId}).select('sprache'),'Fassung '+f.sprache);return l.map(f=>f.sprache)};
    if(da){
      // Den Text gibt es: Was an Sprachen fehlt, kommt dazu, wenn es Absatz für Absatz zu ihm passt.
      const hat=new Set([da.sprache,...must(await sb.from('office_notizbuch_fassungen').select('sprache').eq('text_id',da.id),'Fassungen').map(x=>x.sprache)]),fehlt=fassungen.filter(f=>!hat.has(f.sprache));
      if(fehlt.length){const n=K.absaetze(must(await sb.from('office_notizbuch_texte').select('inhalt').eq('id',da.id).single(),'Text').inhalt).length,m=K.absaetze(t.inhalt).length;if(n!==m)throw new ToolError('Noch nichts geschrieben. Der Text im Notizbuch hat '+n+' Absätze, dieser hier '+m+'. Bitte read_notebook_text lesen und die Fassungen danach richten.')}
      const neu=await dazu(da.id,fehlt);return {stand:'schon da',id:da.id,titel:da.titel,...(neu.length?{sprachen_neu:neu}:{}),link:weg({text:da.id}),hinweis:'Dieser Text liegt schon im Notizbuch. Geändert wird er auf der Seite, unter «⋯».'};
    }
    const neu=must(await sb.from('office_notizbuch_texte').insert({...t,...(fuer==='mich'?{eigen:userId}:{})}).select('id,woerter').single(),'Text');
    await dazu(neu.id,fassungen);
    return {stand:'neu',id:neu.id,titel:t.titel,sprachen:[t.sprache,...fassungen.map(f=>f.sprache)],fuer:fuer==='mich'?'nur für die Person':'für das Büro',absaetze:K.absaetze(t.inhalt).length,lesezeit_min:K.minuten(neu.woerter||K.woerter(t.inhalt)),link:weg({text:neu.id})};
  }
  async function addThought(a){
    const inhalt=rein(a?.gedanke);if(!inhalt)throw new ToolError('Der Gedanke fehlt.');if(inhalt.length>40000)throw new ToolError('Der Gedanke ist zu lang: höchstens 40.000 Zeichen. Für einen ganzen Text gibt es add_notebook_text.');
    // Ein Link mit ein paar Worten dazu liegt im Buch als Link, wie auf der Seite.
    const l=K.linkAus(inhalt),z=l?{art:'link',inhalt:l.worte,daten:{url:l.url.slice(0,2000)}}:{art:'text',inhalt};
    const letzte=must(await sb.from('office_notizbuch_eintraege').select('id,inhalt,daten,am').eq('person',userId).eq('art',z.art).order('am',{ascending:false}).limit(5),'Gedanken'),da=letzte.find(e=>l?e.daten?.url===z.daten.url:e.inhalt.trim()===inhalt);
    if(da)return {stand:'steht schon da',id:da.id,link:weg({ansicht:'buch',ding:da.id})};
    const e=must(await sb.from('office_notizbuch_eintraege').insert({id:uuid(),...z}).select('id,am').single(),'Gedanke');
    return {stand:'notiert',id:e.id,link:weg({ansicht:'buch',ding:e.id})};
  }
  return {search:a=>nachschlagen(sb,userId,{suche:a?.query,anzahl:a?.limit}),readText:a=>textLesen(sb,userId,{text:a?.text,ab_absatz:a?.from_paragraph,zeichen:a?.max_chars,sprache:a?.sprache}),addText,addThought};
}
