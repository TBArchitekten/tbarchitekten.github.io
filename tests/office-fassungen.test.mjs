// Jede Datei wird überall in derselben Fassung (?v=) geladen (23.12.2026). Seiten und Skripte, die andere nachladen (Planner, Vergabe,
// Machbarkeit, Dateien lesen), nennen die Fassung selbst: Wird eine Datei geändert und eine Stelle vergessen, lädt eine Seite für
// eine Weile den alten Stand aus dem Zwischenspeicher. Verglichen wird nach der Datei auf der Platte, nicht nach dem Namen.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const wurzel=fileURLToPath(new URL('../',import.meta.url)),OHNE=new Set(['node_modules','.git','tests','docs','supabase','scripts']);
// app/live/ kommt aus Window und nennt seine eigenen Fassungen (docs/sync-window-app-manifest.json).
const FREMD=/^app\/live\//;
function* dateien(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){if(e.name.startsWith('.')||OHNE.has(e.name))continue;const p=path.join(d,e.name);if(e.isDirectory())yield* dateien(p);else if(/\.(html|js|mjs|css)$/.test(e.name))yield p}}

test('Eine Datei, eine Fassung: jede Stelle, die sie lädt, nennt dieselbe',()=>{
  const je=new Map();let stellen=0;
  for(const p of dateien(wurzel)){
    const von=path.relative(wurzel,p);if(FREMD.test(von))continue;
    for(const m of fs.readFileSync(p,'utf8').matchAll(/["'(`]((?:\.{1,2}\/|\/)?[\w./-]+\.(?:js|mjs|css|json))\?v=([\w.-]+)/g)){
      // Skripte, die nachladen, meinen die Adresse der Seite: im selben Ordner wie das Skript. Pfade ab «/» gelten ab der Wurzel.
      const ziel=m[1].startsWith('/')?path.join(wurzel,m[1]):path.resolve(path.dirname(p),m[1]);
      if(!fs.existsSync(ziel))continue;
      const k=path.relative(wurzel,ziel);stellen++;
      if(!je.has(k))je.set(k,new Map());const f=je.get(k);f.set(m[2],[...(f.get(m[2])||[]),von]);
    }
  }
  assert.ok(stellen>300,'gefunden: '+stellen);
  const verschieden=[...je].filter(([,f])=>f.size>1).map(([k,f])=>k+': '+[...f].map(([v,wo])=>v+' in '+[...new Set(wo)].join(', ')).join(' · '));
  assert.deepEqual(verschieden,[]);
});
