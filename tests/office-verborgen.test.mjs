// Was «hidden» trägt, darf nicht zu sehen sein. Setzt eine Klasse display (flex, grid …), gilt das Attribut nicht mehr: So stand am
// 24.12.2026 das Feld «GAEB-Datei» immer in «Vergabe anlegen», und «Teilen» auf Geräten, die nicht teilen können.
// Eine Seite hat darum entweder die Regel [hidden]{display:none!important} für alles (die App: .office-app [hidden]) oder je Klasse eine eigene.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const W=path.resolve(import.meta.dirname,'..'),lies=f=>fs.readFileSync(path.join(W,f),'utf8');
const seiten=['.','app','app/live','pages'].flatMap(d=>fs.readdirSync(path.join(W,d)).filter(f=>f.endsWith('.html')).map(f=>path.posix.join(d,f)));

export function sichtbarTrotzHidden(stil,quellen){
  const regeln=[...stil.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{([^{}]*)\}/g)],zeigt=new Map(),eigene=new Set();
  for(const [,kopf,rumpf] of regeln){
    const d=/(?:^|;)\s*display:\s*([a-z-]+)\s*(!important)?/.exec(rumpf);if(!d)continue;
    for(const sel of kopf.split(/,(?![^(]*\))/).map(s=>s.trim())){
      if(d[1]==='none'){if(d[2]&&/^(?:\.office-app )?\*?\[hidden\]$/.test(sel))return [];for(const m of sel.matchAll(/([.#][\w-]+)\[hidden\]/g))eigene.add(m[1]);continue}
      if(/\[hidden\]|:not\(\[hidden\]\)/.test(sel))continue;
      for(const m of sel.split(/[\s>+~]+/).pop().matchAll(/[.#][\w-]+/g))zeigt.set(m[0],sel);
    }
  }
  const funde=new Set();
  for(const q of quellen)for(const [marke] of q.matchAll(/<[a-z]+\b[^<>]*>/g)){
    const ohne=marke.replace(/"[^"]*"|'[^']*'/g,'""');if(!/\shidden(?=[\s>=/]|$)/.test(ohne))continue;
    const namen=[...(/\sclass="([^"]*)"/.exec(marke)?.[1]||'').split(/\s+/).filter(k=>/^[\w-]+$/.test(k)).map(k=>'.'+k)],id=/\sid="([\w-]+)"/.exec(marke)?.[1];if(id)namen.push('#'+id);
    if(namen.some(n=>eigene.has(n)))continue;for(const n of namen)if(zeigt.has(n))funde.add(n+' («'+zeigt.get(n)+'»)');
  }
  return [...funde];
}

test('Verborgenes bleibt auf jeder Seite verborgen',()=>{
  const l=[];
  for(const s of seiten){
    const t=lies(s),dir=path.posix.dirname(s),da=(re,t)=>[...t.matchAll(re)].map(m=>path.posix.join(dir,m[1])).filter(f=>fs.existsSync(path.join(W,f)));
    const stil=da(/<link[^>]*href="([^"?]+\.css)/g,t).map(lies).join('\n')+[...t.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n');
    const f=sichtbarTrotzHidden(stil,[t,...da(/<script[^>]*src="([^"?]+\.js)/g,t).map(lies)]);if(f.length)l.push(s+': '+f.join(', '));
  }
  assert.ok(seiten.length>30);assert.deepEqual(l,[]);
});

test('Die Prüfung meldet eine Klasse, die das Attribut aufhebt, und kennt beide Regeln',()=>{
  const feld='<label class="feld" hidden>GAEB</label>';
  assert.deepEqual(sichtbarTrotzHidden('.feld{display:grid;gap:4px}',[feld]),['.feld («.feld»)']);
  assert.deepEqual(sichtbarTrotzHidden('.feld{display:grid}[hidden]{display:none!important}',[feld]),[]);
  assert.deepEqual(sichtbarTrotzHidden('.feld{display:grid}.feld[hidden]{display:none}',[feld]),[]);
  assert.deepEqual(sichtbarTrotzHidden('.feld{display:grid}',['<label class="feld hidden">','<label class="feld" data-was="hidden">']),[]);
});
