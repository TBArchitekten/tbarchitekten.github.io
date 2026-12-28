#!/usr/bin/env node
/* Merkt sich zu jedem Text der Ablage, wie er zuletzt dastand: node scripts/vorschriften/lesungen.mjs → tests/vorschriften-lesungen.json
   Ändert sich ein Text, muss dabei stehen, warum: Neues Recht bekommt einen neuen Tag (giltAb) oder Stand, eine bessere Lesung eine höhere Nummer (lesung). Sonst legt das Office
   einen berichtigten Druckfehler als Änderung des Gesetzes ab. Fehlt beides, schreibt das Programm nichts. */
import crypto from 'node:crypto';
import fs from 'node:fs';
const wo=n=>new URL('../../'+n,import.meta.url);
export const DATEI='tests/vorschriften-lesungen.json';
export const eintrag=d=>({ab:d.giltAb||'',stand:d.stand||'',lesung:Number(d.lesung)||0,summe:crypto.createHash('md5').update(JSON.stringify(d.teile),'utf8').digest('hex').slice(0,12)});
export const jetzt=()=>Object.fromEntries(fs.readdirSync(wo('vorschriften-texte')).filter(f=>f.endsWith('.json')).sort().map(f=>[f.slice(0,-5),eintrag(JSON.parse(fs.readFileSync(wo('vorschriften-texte/'+f),'utf8')))]));
/* Texte, die anders sind als beim letzten Mal, ohne dass dabei steht, warum */
export const ohneGrund=(alt,neu)=>Object.entries(neu).filter(([id,n])=>{const a=alt[id];return a&&a.summe!==n.summe&&a.ab===n.ab&&a.stand===n.stand&&n.lesung<=a.lesung}).map(([id])=>id);
if(process.argv[1]&&import.meta.url===new URL('file://'+fs.realpathSync(process.argv[1])).href){
  const alt=fs.existsSync(wo(DATEI))?JSON.parse(fs.readFileSync(wo(DATEI),'utf8')):{},neu=jetzt(),l=ohneGrund(alt,neu);
  if(l.length){console.error('Anders als beim letzten Mal, ohne neuen Tag, neuen Stand oder höhere lesung: '+l.join(', '));process.exit(1)}
  fs.writeFileSync(wo(DATEI),'{\n'+Object.entries(neu).map(([id,x])=>JSON.stringify(id)+':'+JSON.stringify(x)).join(',\n')+'\n}\n');console.log(Object.keys(neu).length+' Texte, geändert: '+(Object.keys(neu).filter(id=>JSON.stringify(alt[id])!==JSON.stringify(neu[id])).join(', ')||'keiner'));
}
