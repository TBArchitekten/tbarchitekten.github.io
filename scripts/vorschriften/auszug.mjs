// Der Wortlaut für die Prüfläufe (tests/browser/fixtures/vorschriften-zahlen.json): Von den Vorschriften, die in der Ablage liegen (vorschriften-texte/), jeder Absatz,
// auf dem eine Zahl ruht (vorschriften-werte.js, FEST in vorschriften-pruefen.js). Nach einer neuen Zeile oder einem besser gelesenen Text einmal laufen lassen:
//   node scripts/vorschriften/auszug.mjs
// Die übrigen Vorschriften (Bayern, Bund, Nordrhein-Westfalen, Brandenburg, Sachsen, LBO) bleiben, wie sie dort stehen.
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {VORSCHRIFTEN} from '../../supabase/functions/office-vorschriften/quellen.mjs';
const P=createRequire(import.meta.url)('../../vorschriften-pruefen.js'),wo=p=>new URL('../../'+p,import.meta.url),ZIEL=wo('tests/browser/fixtures/vorschriften-zahlen.json');
const alt=JSON.parse(readFileSync(ZIEL,'utf8')),je=new Map(alt.map(v=>[v.id,v])),zahl=s=>[/^\d/.test(s)?parseInt(s):999,s],kleiner=(a,b)=>{const [x,y]=[zahl(a),zahl(b)];return x[0]-y[0]||(x[1]<y[1]?-1:1)};
// Vorschrift → Paragraf → seine Absätze; '' heißt der ganze Paragraf
const braucht=new Map();for(const z of P.alleZellen()){if(!braucht.has(z.v))braucht.set(z.v,new Map());const s=braucht.get(z.v);s.set(z.s,(s.get(z.s)||new Set()).add(z.a||''))}
// Listen, in denen das Office nachsieht (die Erdbebengebiete von Baden-Württemberg): ganz
for(const [v,l] of P.gebraucht())for(const x of l)if(braucht.has(v)&&!braucht.get(v).has(x))braucht.get(v).set(x,new Set(['']));
for(const v of VORSCHRIFTEN){
  if(v.art!=='ablage'||!braucht.has(v.id)||!existsSync(wo('vorschriften-texte/'+v.quelle)))continue;
  const g=JSON.parse(readFileSync(wo('vorschriften-texte/'+v.quelle),'utf8')),teile=[...braucht.get(v.id)].sort((a,b)=>kleiner(a[0],b[0])).map(([s,a])=>{const t=g.teile.find(t=>t.schluessel===s);if(!t)throw new Error(v.id+' § '+s+' gibt es nicht');return {schluessel:s,nr:t.nr,titel:t.titel,gliederung:t.gliederung||[],inhalt:a.has('')?t.inhalt:t.inhalt.filter(x=>a.has(x[1]))}});
  const da=je.get(v.id);if(da){const vorher=JSON.stringify(da.teile);da.teile=teile;if(JSON.stringify(teile)!==vorher)console.log(v.id,'neu',teile.length)}
  else{const {id,land,kuerzel,titel,einheit,gruppe,url}=v;je.set(id,{id,land,kuerzel,titel,einheit,gruppe,url,muster:'',sortierung:v.sortierung,stand:g.stand,gilt_ab:g.giltAb||null,teile});console.log(id,'dazu',teile.length)}
}
const d=x=>JSON.stringify(x);writeFileSync(ZIEL,'[\n'+[...je.values()].map(({teile,...v})=>d(v).slice(0,-1)+',"teile":[\n'+teile.map(d).join(',\n')+']}').join(',\n')+'\n]\n');
