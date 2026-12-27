// Prüft jeden Satz aus vorschriften-themen.js gegen den amtlichen Wortlaut: Steht sein Anker noch in dem Absatz, auf den er sich beruft?
// Holt die Texte wie die Funktion office-vorschriften (Bayern, Bund) oder liest sie aus dem Repo (LBO, Richtlinien, VOB, DSGVO). Von Hand, nach jeder Änderung an den Sätzen
// und wenn ein Gesetz sich geändert hat; geht ins Netz, deshalb nicht in den Tests.
//   node scripts/vorschriften/anker.mjs [Tag, für den geprüft wird, z. B. 2027-01-01]
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {VORSCHRIFTEN,bundAdressen} from '../../supabase/functions/office-vorschriften/quellen.mjs';
import {ausAblage,ausBeiden,ausByrecht,ausGii,ausMarkdown,ausZip,auswahl} from '../../supabase/functions/office-vorschriften/lesen.mjs';
const K=createRequire(import.meta.url)('../../vorschriften-kern.js'),TAG=process.argv[2]||new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'});
const hole=async u=>{const r=await fetch(u);if(!r.ok)throw Error(r.status+' '+u);return new Uint8Array(await r.arrayBuffer())},text=b=>new TextDecoder().decode(b);
async function lies(v){
  if(v.art==='byrecht')return auswahl(ausByrecht(text(await ausZip(await hole('https://www.gesetze-bayern.de/Content/Zip/'+v.quelle),n=>/^bayportalnorm\/.*\.xml$/i.test(n)))),v.teil);
  if(v.art==='bund'){const a=bundAdressen(v);return ausBeiden(ausGii(text(await hole(a.xml)),{teil:v.teil||''}),auswahl(ausMarkdown(text(await hole(a.md))),v.teil),v.abzug)}
  if(v.art==='ablage')return ausAblage(JSON.parse(readFileSync(new URL('../../vorschriften-texte/'+v.quelle,import.meta.url))));
  return {giltAb:v.giltAb,teile:JSON.parse(readFileSync(new URL('../../supabase/functions/office-vorschriften/'+v.quelle,import.meta.url)))};
}
const teile=new Map(),kopf=new Map();
// Sätze gibt es für Bayern, Baden-Württemberg und den Bund; die übrigen Länder braucht es hier nicht.
for(const v of VORSCHRIFTEN){if(!['BUND','BY','BW'].includes(v.land))continue;const g=await lies(v);kopf.set(v.id,{gilt_ab:g.giltAb||'0001-01-01',fassungen:[]});for(const t of g.teile)teile.set(v.id+' '+t.schluessel,t)}
const zahl={};let schlecht=0;
for(const t of K.THEMEN)for(const l of ['BUND','BY','BW'])for(const z of K.zeilen(t,l)){
  const p=K.pruefe(z,teile,TAG,kopf.get(z.v));zahl[p]=(zahl[p]||0)+1;
  if(p==='weg'||p==='fehlt'){schlecht++;const da=K.text(K.absatz(teile.get(z.v+' '+z.s),z.a)).replace(/\s+/g,' ');console.log(p.toUpperCase(),t.id,z.v,z.s+(z.a?'/'+z.a:''),'·',z.satz,'· es fehlt:',z.anker.filter(a=>!da.includes(a)).join(' || '))}
}
console.log(TAG,JSON.stringify(zahl));process.exitCode=schlecht?1:0;
