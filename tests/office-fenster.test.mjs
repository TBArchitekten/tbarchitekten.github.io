// Fragen stellt das Office in eigenen Fenstern (shared/fenster.js), nicht in den Kästen des Browsers: Die nennen die Adresse der Seite, sehen auf
// jedem Gerät anders aus, und in der App fürs iPhone kam lange gar keine Frage, und nichts geschah.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const lies=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const dateien=['','app/','app/live/','pages/','shared/'].flatMap(o=>readdirSync(new URL('../'+o,import.meta.url)).filter(f=>/\.(js|html)$/.test(f)).map(f=>o+f));
// Wer noch fragen darf wie der Browser, und warum.
const AUSNAHMEN={'app/office-personal.js':'kommt aus Window (sync), dort wird es geändert','pages/portal.js':'die frühere Projektseite; ihre Inhalte ziehen nach Pages um','shared/supabase-client.js':'nur, wenn eine Seite das Fenster nicht lädt'};
const ohneText=t=>t.replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:'"`\\])\/\/.*$/gm,'$1');

test('Kein Skript des Office fragt mit den Kästen des Browsers',()=>{
  const gefunden=dateien.filter(f=>/(^|[^.\w$])(?:(?:window|root|globalThis)\??\.)?(?:confirm|alert|prompt)\s*(?:\?\.)?\s*\(/m.test(ohneText(lies(f))));
  assert.deepEqual(gefunden.sort(),Object.keys(AUSNAHMEN).sort(),'dafür gibt es TBA_FENSTER.ja, .eingabe, .hinweis und .waehle');
});

test('Jede Seite, deren Skripte fragen, lädt das Fenster samt Stil, bevor eines von ihnen läuft',()=>{
  const braucht=new Set(dateien.filter(f=>f.endsWith('.js')&&!['shared/fenster.js','shared/supabase-client.js'].includes(f)&&/TBA_FENSTER/.test(lies(f))));let seiten=0;
  for(const f of dateien.filter(f=>f.endsWith('.html'))){
    const h=lies(f),ordner=f.includes('/')?f.slice(0,f.lastIndexOf('/')+1):'',ganz=s=>new URL(s.split('?')[0],'https://x.example/'+ordner).pathname.slice(1);
    const l=[...h.matchAll(/<script[^>]* src="(\.[^"]*|[\w-]+\.js[^"]*)"/g)].map(m=>ganz(m[1])),erster=l.findIndex(s=>braucht.has(s));
    if(erster<0&&!/TBA_FENSTER/.test(h))continue;
    if(f==='pages/alt.html')continue;
    seiten++;const i=l.indexOf('shared/fenster.js');assert.ok(i>=0&&(erster<0||i<erster),f+': shared/fenster.js fehlt oder kommt zu spät');assert.match(h,/<link rel="stylesheet" href="(\.\.?\/)+shared\/fenster\.css\?v=\d+">/,f+': shared/fenster.css fehlt');
  }
  assert.ok(seiten>=6,'geprüft: '+seiten);
});

test('Das Fenster kommt mit den Farben des Office aus und antwortet immer: ja oder nein, Text oder nichts',()=>{
  const css=lies('shared/fenster.css'),js=lies('shared/fenster.js');
  assert.doesNotMatch(css,/#[0-9a-f]{3,8}\b/i,'Farben nur aus minds-design-tokens.css');assert.match(css,/@media\(max-width:480px\)/);assert.match(css,/\.tf-knopf\{[^}]*min-height:44px/,'mit dem Finger zu treffen');
  assert.match(js,/root\.TBA_FENSTER=Object\.freeze\(\{ja,eingabe,hinweis,waehle\}\);/);assert.match(js,/d\.addEventListener\('close',/,'auch Esc ist eine Antwort');
});
