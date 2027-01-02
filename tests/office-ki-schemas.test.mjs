import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import path from 'node:path';

// Ein Schema, das die strenge Ausgabe des Modells nicht annimmt, fällt erst beim ersten echten Aufruf auf (400) – hier fällt es vorher auf.
const F=path.resolve('supabase/functions');
const istSchema=x=>x&&typeof x==='object'&&x.type==='object'&&x.properties;
function pruefe(x,pfad,tiefe,z){
  assert.ok(x&&typeof x==='object',pfad+': kein Schema');z.tiefe=Math.max(z.tiefe,tiefe);
  for(const k of ['allOf','oneOf','not','if','then','else','patternProperties','dependentRequired','uniqueItems'])assert.ok(!(k in x),pfad+': '+k+' kennt die strenge Ausgabe nicht');
  assert.ok(x.type||x.anyOf||x.enum||x.$ref,pfad+': ohne type');
  const t=[x.type].flat();
  if(t.includes('object')){
    assert.equal(x.additionalProperties,false,pfad+': additionalProperties');
    const p=Object.keys(x.properties||{});assert.deepEqual([...(x.required||[])].sort(),[...p].sort(),pfad+': jedes Feld ist verlangt');z.felder+=p.length;
    for(const q of p){z.zeichen+=q.length;pruefe(x.properties[q],pfad+'.'+q,tiefe+1,z)}
  }
  if(t.includes('array')){assert.ok(x.items,pfad+': items');pruefe(x.items,pfad+'[]',tiefe+1,z)}
  if(x.enum){assert.ok(x.enum.length,pfad+': leere Auswahl');assert.equal(new Set(x.enum).size,x.enum.length,pfad+': doppelte Auswahl');z.auswahl+=x.enum.length;z.zeichen+=x.enum.join('').length}
  for(const y of x.anyOf||[])pruefe(y,pfad+'|',tiefe,z);
}
function sammle(m){
  const l=[];
  for(const [k,v] of Object.entries(m)){
    if(istSchema(v))l.push([k,v]);
    else if(Array.isArray(v))v.forEach((q,i)=>{if(istSchema(q?.parameters))l.push([k+'['+(q.name||i)+']',q.parameters])});
    else if(v&&typeof v==='object')for(const [q,w] of Object.entries(v)){if(istSchema(w))l.push([k+'.'+q,w]);else if(istSchema(w?.schema))l.push([k+'.'+q,w.schema])}
    else if(typeof v==='function'&&/^schema/.test(k))for(const a of m.LISTEN?Object.keys(m.LISTEN):[]){const s=v(a);assert.ok(istSchema(s),k+'('+a+')');l.push([k+'('+a+')',s])}
  }
  return l;
}
// Jede Funktion des Office, die eine strenge Ausgabe verlangt, und wo ihr Schema steht
const WO={'office-abgleich':['_office/fristen-wissen.mjs'],'office-amtsdaten':['office-amtsdaten/core.mjs'],'office-baurecht-ai':['_office/haus-lesen.mjs'],'office-besprechung-ai':['office-besprechung-ai/core.mjs'],'office-datei-lesen':['office-datei-lesen/core.mjs'],'office-dokumente-ai':['office-dokumente-ai/core.mjs'],'office-kosten-ai':['office-kosten-ai/core.mjs'],'office-kostenvergleich-ai':['office-kostenvergleich-ai/core.mjs'],'office-machbarkeit-ai':['office-machbarkeit-ai/core.mjs'],'office-notizbuch-ai':['office-notizbuch-ai/fassung.mjs','office-notizbuch-ai/lektuere.mjs'],'office-skizzen-ai':['office-skizzen-ai/core.mjs'],'office-produkt-ai':['office-produkt-ai/core.mjs'],'office-projekt-check':['_office/projekt-check.mjs'],'office-rechnung-ai':['office-rechnung-ai/core.mjs'],'office-terminplan-ai':['office-terminplan-ai/core.mjs','office-terminplan-ai/rebuild-core.mjs','office-terminplan-ai/planer-core.mjs'],'office-wissen-pflege':['_office/wissen-pflege.mjs']};

test('Jede Funktion mit strenger Ausgabe ist hier genannt',()=>{
  const da=readdirSync(F).filter(n=>n.startsWith('office-')&&existsSync(path.join(F,n,'index.ts'))&&readdirSync(path.join(F,n)).some(f=>/\.(ts|mjs)$/.test(f)&&/json_schema|haus-modell\.mjs/.test(readFileSync(path.join(F,n,f),'utf8')))).sort();
  assert.deepEqual(da,Object.keys(WO).sort());
});
for(const [name,dateien] of Object.entries(WO))test('Das Modell nimmt jedes Schema von '+name+' an',async()=>{
  for(const d of dateien){
    const l=sammle(await import(pathToFileURL(path.join(F,d)).href));assert.ok(l.length,d+': kein Schema gefunden');
    for(const [k,s] of l){const z={felder:0,auswahl:0,zeichen:0,tiefe:0};pruefe(s,k,1,z);assert.ok(z.felder<=5000&&z.auswahl<=1000&&z.zeichen<=120000&&z.tiefe<=10,k+': '+JSON.stringify(z))}
  }
});
