// Welche Anlagen der Bundesgesetze gibt die zweite Sammlung (Markdown) anders wieder als das amtliche XML? Druckt die Tabelle ABZUG für quellen.mjs.
// Nur Gesetze, für die beide denselben Stand nennen; bei den anderen ist der Unterschied neues Recht. Von Hand; geht ins Netz, deshalb nicht in den Tests.
//   node scripts/vorschriften/bund-abzug.mjs
import {VORSCHRIFTEN,bundAdressen} from '../../supabase/functions/office-vorschriften/quellen.mjs';
import {ausGii,ausMarkdown,auswahl,gleicheWorte,kennzeichen} from '../../supabase/functions/office-vorschriften/lesen.mjs';
const hole=async u=>{const r=await fetch(u);if(!r.ok)throw Error(r.status+' '+u);return r.text()};
for(const v of VORSCHRIFTEN.filter(v=>v.art==='bund')){
  const a=bundAdressen(v),x=ausGii(await hole(a.xml),{teil:v.teil||''}),m=auswahl(ausMarkdown(await hole(a.md)),v.teil),da=new Map(x.teile.map(t=>[t.schluessel,t]));
  if(x.stand!==m.stand){console.log('// '+v.quelle+': verschiedener Stand ('+x.bau+' und '+m.bau+')');continue}
  const anders=m.teile.filter(t=>!da.has(t.schluessel)||!gleicheWorte(da.get(t.schluessel),t));
  if(anders.length)console.log(v.quelle+':{'+anders.map(t=>"'"+t.schluessel+"':'"+kennzeichen(t)+"'").join(',')+'},'+(anders.every(t=>v.abzug[t.schluessel]===kennzeichen(t))?'':' // steht so noch nicht in quellen.mjs'));
}
