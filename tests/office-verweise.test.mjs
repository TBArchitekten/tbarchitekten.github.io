// Verweise zwischen den Seiten des Office (22.12.2026): Was in einer Adresse steht, liest die Zielseite auch. Anlass: Zwei Verweise auf
// eine Liste trugen «art=» statt «liste=» und öffneten nur die Übersicht. Reiner Text, kein Netz.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),lies=f=>fs.readFileSync(path.join(root,f),'utf8'),da=f=>fs.existsSync(path.join(root,f)),in_=(d,re)=>fs.readdirSync(path.join(root,d)).filter(f=>re.test(f)).map(f=>path.posix.join(d,f));
// Welche Angaben einer Adresse liest eine Seite? Alles, was sie selbst oder ihre Skripte abfragen.
const GELESEN=new Map();
function liest(seite){
  if(!GELESEN.has(seite)){const html=lies(seite),ordner=path.posix.dirname(seite),dateien=[seite,...[...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m=>m[1].split('?')[0]).filter(x=>!/^https?:/.test(x)).map(x=>path.posix.normalize(path.posix.join(ordner,x)))];
    GELESEN.set(seite,new Set(dateien.filter(da).flatMap(f=>[...lies(f).matchAll(/\.(?:get|has)\((['"])([a-z_]+)\1\)/g)].map(m=>m[2]))))}
  return GELESEN.get(seite);
}
const VERWEIS=/((?:pages\/|app\/)?[a-z0-9-]*(?:\.html|\/))\?([^\s'"`<>]*(?:'\s*\+[^'"`]{0,60}\+\s*'[^'"`<>\s]*){0,4})/g;
function verweise(text){return [...text.matchAll(VERWEIS)].map(m=>({ziel:m[1].endsWith('pages/')?'pages/index.html':m[1].endsWith('app/')?'app/index.html':m[1],angaben:[...m[2].replaceAll('&amp;','&').matchAll(/(?:^|[?&])([a-z_]+)=/g)].map(x=>x[1]).filter(x=>x!=='v'),stelle:m[0].slice(0,120)})).filter(v=>!v.ziel.endsWith('/')&&da(v.ziel))}

test('Verweise: Die Zielseite kennt jede Angabe der Adresse',()=>{
  const quellen=[...in_('.',/\.(js|html)$/),...in_('app',/\.(js|html)$/),...in_('pages',/\.(js|html)$/),...in_('supabase/functions/_office',/\.mjs$/)],falsch=[];let n=0;
  for(const f of quellen)for(const v of verweise(lies(f)))for(const a of v.angaben){n++;if(!liest(v.ziel).has(a))falsch.push(f+': '+v.stelle+' · «'+a+'» liest '+v.ziel+' nicht')}
  assert.deepEqual(falsch,[]);assert.ok(n>60,'der Leser findet die Verweise noch: '+n);
});
test('Verweise: Ein falscher fällt auf',()=>{
  const [v]=verweise("href:'./projektdokumente.html?projekt='+p.id+'&art=planliste'");assert.deepEqual([v.ziel,v.angaben],['projektdokumente.html',['projekt','art']]);assert.equal(liest(v.ziel).has('projekt'),true);assert.equal(liest(v.ziel).has('art'),false);
});
