// Ruft irgendwo ein Skript etwas, das es nicht gibt? Zwei Fehler dieser Art hat bis zum 24.12.2026 keine Prüfung gemeldet: Der Planner
// öffnete sich nicht mehr, sobald eine Aufgabe ein Bild trug, und die Werkzeuge einer Karte führten aus «Heute» nirgendwohin.
// Beide standen offen im Code: zwei Namen, die niemand erklärt, und eine Funktion, die ISABELLA_APP nicht anbietet.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {glieder, nurSkripte, quellen, uebersetzer, unbekannt, ungenutzt} from '../scripts/namen-pruefen.mjs';

const ts=uebersetzer(),ohne=ts?false:'typescript ist hier nicht da (GitHub installiert es vor diesem Test)';
const js=(p,text)=>({p,text,server:p.startsWith('supabase')}),namen=l=>l.map(f=>f.datei+':'+f.zeile+' '+f.name);

test('GitHub hat den Übersetzer, sonst prüfte hier niemand',()=>{
  assert.ok(ts||!process.env.NAMEN_PFLICHT,'typescript fehlt im Workflow terminplan-audit.yml');
});

test('Kein Skript ruft einen Namen, den es nicht gibt',{skip:ohne},()=>{
  const liste=quellen();assert.ok(liste.length>380,'geprüft werden die Seiten und der Server: '+liste.length);
  assert.ok(liste.some(q=>q.p==='app/work.js')&&liste.some(q=>q.p.endsWith('.html'))&&liste.some(q=>q.server&&q.p.endsWith('.ts')));
  assert.deepEqual(namen(unbekannt(ts,liste)),[]);
});

test('Kein Skript ruft an einem unserer Module etwas, das es nicht anbietet',{skip:ohne},()=>{
  const r=glieder(ts,quellen());assert.deepEqual(namen(r.funde),[]);
  // Von fast allen Modulen weiß die Prüfung genau, was sie anbieten. Sinkt die Zahl, prüft sie weniger, als sie soll.
  assert.ok(r.genau/r.module>.85,r.genau+' von '+r.module);
});

// #117: Was nur Window hat, lag bis zum 24.12.2026 verborgen in der App und reiste mit jedem Aufruf mit. Bleibt etwas übrig, sagt es dieser Test.
// Ausgenommen ist, was wörtlich aus Window kommt (app/ai.js und app/live/, docs/sync-window-app-manifest.json).
test('Kein Skript der Seiten trägt Funktionen mit, die niemand ruft',{skip:ohne},()=>{
  const fremd=new Set(JSON.parse(readFileSync(new URL('../docs/sync-window-app-manifest.json',import.meta.url),'utf8')).files.map(f=>f.target));
  assert.ok(fremd.has('app/ai.js'));assert.deepEqual(namen(ungenutzt(ts,quellen().filter(q=>!fremd.has(q.p)))),[]);
  const t=js('a.js',"function an(){return hilfe()}function hilfe(){return 1}function kreisA(){kreisB()}function kreisB(){kreisA()}const wert=3,alt=[1,2],los=starte();function starte(){return wert}\nan();");
  assert.deepEqual(namen(ungenutzt(ts,[t])),['a.js:1 kreisA','a.js:1 kreisB','a.js:1 alt']);
});

test('Die Prüfung meldet beides, auch hinter «?.» und über Kurznamen, und schweigt, wo es stimmt',{skip:ohne},()=>{
  const modul=js('modul.js',`(function(root,bau){const api=bau();root.TBA_PROBE=api;api.spaeter=1})(globalThis,function(){const an=()=>1;return Object.freeze({an,aus(){return 2}})});`);
  assert.deepEqual(namen(unbekannt(ts,[js('a.js','function f(){return gibtEsNicht(1)}\nf()'),js('b.js',"if(typeof vielleicht==='function')vielleicht();document.title=location.href"),js('supabase/functions/x/index.ts','const n:number=1;Deno.serve(()=>new Response(String(n+fehlt)))')])),['a.js:1 gibtEsNicht','supabase/functions/x/index.ts:1 fehlt']);
  assert.deepEqual(namen(glieder(ts,[modul,js('a.js','window.TBA_PROBE.an();window.TBA_PROBE?.weg?.()'),js('b.js','const P=window.TBA_PROBE;P.aus();P.spaeter;\nP.fort()'),js('c.js','const p=()=>window.TBA_PROBE;p()?.an();p()?.nie?.()'),js('d.js','const P=window.TBA_PROBE;function g(P){return P.irgendwas}')]).funde),['a.js:1 TBA_PROBE.weg','b.js:2 TBA_PROBE.fort','c.js:1 TBA_PROBE.nie']);
  assert.deepEqual(unbekannt(ts,[js('kaputt.js','const a=(1;')]).map(f=>f.name.slice(0,8)),['Satzbau:']);
});

test('Aus einer Seite kommen nur ihre Skripte, in ihren Zeilen',()=>{
  const t=nurSkripte('x.html','<p>Text</p>\n<script src="a.js"></script>\n<script>\nlos()\n</script><script type="application/json">{"a":1}</script>');
  assert.equal(t.split('\n')[3],'los()');assert.equal(t.replace(/\s/g,''),'los()');
});
