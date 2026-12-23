// Office · Rand des Geräts (23.12.2026): In der iPhone-App reicht eine Seite bis unter Uhr und Batterie. Jede Seite, die allein im Fenster stehen
// kann, lädt shared/geraeterand.css und sagt, dass sie allein steht; sonst liegt ihr «Zurück» unter der Uhr und lässt sich nicht antippen.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
// Seiten, die gleich weiterleiten, und die Anmeldung mit eigenem Rand.
const OHNE=new Set(['index.html']);
const seiten=readdirSync(new URL('../',import.meta.url)).filter(f=>f.endsWith('.html')&&!OHNE.has(f)&&!/http-equiv="refresh"/.test(read(f)));

test('Jede Seite hält Uhr, Batterie und Home-Strich frei, wenn sie allein im Fenster steht',()=>{
  assert.ok(seiten.length>=24,seiten.join(' '));
  for(const f of seiten){
    const kopf=read(f).split('</head>')[0];
    assert.match(kopf,/<meta name="viewport" content="[^"]*viewport-fit=cover"/,f+': ohne viewport-fit=cover kennt die Seite den Rand nicht');
    assert.match(kopf,/<link rel="stylesheet" href="\.\/shared\/geraeterand\.css\?v=1"><script>if\(window\.self===window\.top\)document\.documentElement\.classList\.add\('ganz'\)<\/script>/,f);
    assert.ok(kopf.lastIndexOf('rel="stylesheet"')===kopf.indexOf('rel="stylesheet" href="./shared/geraeterand.css'),f+': nach den Stilen der Seite');
  }
});

test('Der Rand gilt nur für die ganze Seite, nie im Rahmen, und im Druck nicht',()=>{
  const css=read('shared/geraeterand.css').replace(/\/\*[\s\S]*?\*\//g,'');
  for(const m of css.matchAll(/([^{}]+)\{/g)){const s=m[1].trim();if(!s.startsWith('@'))assert.match(s,/^html\.ganz\b/,s)}
  for(const seite of ['top','bottom','left','right'])assert.ok(css.includes('env(safe-area-inset-'+seite+',0px)'),seite);
  assert.match(css,/@media print\{html\.ganz body\{padding:0\}/);
});
