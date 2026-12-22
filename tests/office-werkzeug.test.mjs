// Werkzeuge mit Seitenleiste (01.12.2026, Gari: «cuando entro a los tools (a la que sea) desaparece la barra lateral,
// estaría bien que siempre esté»). Die Werkzeugseiten öffnen in der App im Rahmen «tba-werkzeug» (office-werkzeug.js);
// am Namen erkennen sie, dass sie kein Reiter von Work sind. Die App und die Anmeldung laden nie in diesem Rahmen.
// Das Verhalten im Browser prüft tests/browser/office-werkzeug.chromium.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const WACHE="<script>if(window.self!==window.top&&window.name==='tba-werkzeug'){window.stop();try{window.parent.TBA_OFFICE_WERKZEUG.verlassen(location.href)}catch(e){window.top.location.href=location.href}}</script>";

// Das Modul in einer kleinen Welt: nur ziel() und die Liste der Seiten, ohne Browser.
function modul(href='https://tbarchitekten.github.io/app/'){
  const window={addEventListener(){}},document={addEventListener(){},getElementById:()=>null,body:{classList:{contains:()=>false},dataset:{}}};
  runInNewContext(read('app/office-werkzeug.js'),{window,document,location:new URL(href),history:{},URL,URLSearchParams,setTimeout,clearTimeout,Promise});
  return window.TBA_OFFICE_WERKZEUG;
}

test('Nur eigene Werkzeugseiten öffnen im Rahmen, mit Abfrage und Sprungmarke',()=>{
  const {ziel}=modul();
  for(const [href,erwartet] of [
    ['../terminplan.html?id=abc','terminplan.html?id=abc'],
    ['../produktbibliothek.html','produktbibliothek.html'],
    ['/kostenberechnung.html#kostenarchiv','kostenberechnung.html#kostenarchiv'],
    ['https://tbarchitekten.github.io/projektdokumente.html?werkzeug=mustermappe','projektdokumente.html?werkzeug=mustermappe'],
    ['../planner-lph3-hilfe.html#L3.A1.01','planner-lph3-hilfe.html#L3.A1.01'],
    ['../planner-lph5-hilfe.html#L5.A2.PRF-03','planner-lph5-hilfe.html#L5.A2.PRF-03'],
  ])assert.equal(ziel(href),erwartet,href);
  for(const href of ['../index.html','../','./','../app/','../muster-planner.html','../muster-planner-lph67.html','../muster-planner-lph5.html','../muster-planner-lph2.html','../oauth-consent.html','../shared/x.html',
    'https://example.org/terminplan.html','//example.org/terminplan.html','///example.org/terminplan.html','javascript:alert(1)',
    'data:text/html,x','../vorlagen/terminplan.html','../TERMINPLAN.html'])
    assert.equal(ziel(href),null,href);
});

test('Jede Werkzeugseite im Wurzelverzeichnis steht in der Liste; Anmeldung, App-Umleitung und OAuth nicht',()=>{
  const js=read('app/office-werkzeug.js');
  const liste=new Set([...js.match(/const SEITEN=new Set\(\[([^\]]+)\]\)/)[1].matchAll(/'([^']+)'/g)].map(m=>m[1]));
  const seiten=readdirSync(new URL('../',import.meta.url)).filter(f=>f.endsWith('.html'));
  const keine=new Set(['index.html','muster-planner.html','muster-planner-lph67.html','muster-planner-lph5.html','muster-planner-lph2.html','oauth-consent.html']);
  assert.deepEqual([...liste].sort(),seiten.filter(f=>!keine.has(f)).sort());
});

test('Seiten im Rahmen «tba-werkzeug» zeigen sich wie allein; als Reiter von Work bleiben sie Reiter',()=>{
  const marke="<script>if(window.self!==window.top&&window.name!=='tba-werkzeug')document.documentElement.classList.add('im-reiter')</script>";
  for(const p of ['terminplan.html','kostenberechnung.html','kostenvergleich.html','controlling.html','produktbibliothek.html','herstellerkatalog.html','projektdokumente.html','lv.html'])
    assert.ok(read(p).includes(marke),p);
  for(const p of ['controlling.js','kostenberechnung.js','kostenvergleich.js','produktbibliothek.js','herstellerkatalog.js','projektdokumente.js','lv.js'])
    assert.match(read(p),/const IM_REITER=window\.self!==window\.top&&window\.name!=='tba-werkzeug';/,p);
  assert.match(read('terminplan.html'),/const IN_WORK=window\.self!==window\.top&&window\.name!=='tba-werkzeug';/);
  // Keine Seite fragt mehr nur «im Rahmen?»: sonst hielte sie sich im Werkzeugrahmen für einen Reiter.
  for(const f of readdirSync(new URL('../',import.meta.url)).filter(f=>/\.(html|js)$/.test(f))){
    const s=read(f);
    assert.doesNotMatch(s,/window\.self!==window\.top(?!&&window\.name)/,f);
  }
});

test('App und Anmeldung laden nie im Werkzeugrahmen: die Wache steht vor allem anderen',()=>{
  const app=read('app/index.html'),start=read('index.html');
  assert.ok(app.includes(WACHE));
  assert.ok(app.indexOf(WACHE)<app.indexOf('<link'),'vor jedem Stil und jedem Skript');
  assert.equal(app.indexOf('<script'),app.indexOf(WACHE),'das erste Skript der App');
  assert.ok(start.includes(WACHE));
  assert.equal(start.indexOf('<script'),start.indexOf(WACHE),'das erste Skript der Anmeldung');
});

test('Einbindung: Bereich «werkzeug» mit Rahmen, Seitenleiste markiert «Tools», Modul nach den Projekten',()=>{
  const shell=read('app/shell.js'),app=read('app/app.js'),index=read('app/index.html');
  assert.match(shell,/<section id="werkzeugScreen" class="screen office-werkzeug-screen" data-screen="werkzeug" aria-label="Werkzeug">\s*<iframe id="officeWerkzeugRahmen" class="office-werkzeug-rahmen" name="tba-werkzeug" title="Werkzeug" allow="fullscreen"><\/iframe>\s*<\/section>/);
  assert.match(app,/werkzeug:'tools'\}/);
  assert.match(app,/const WINDOW_SECTIONS=\[[^\]]*'plans','werkzeug',/);
  assert.match(app,/\['projects','plans','werkzeug'\]\.includes\(name\)&&x\.dataset\.nav==='tools'/);
  assert.match(app,/if\(name==='werkzeug'\)whenLoaded\(\(\)=>\{if\(state\.screen==='werkzeug'\)window\.TBA_OFFICE_WERKZEUG\?\.zeigen\?\.\(\)\}\);/);
  assert.ok(index.indexOf('./office-projects.js?v=office82')<index.indexOf('./office-werkzeug.js?v=11'));
  for(const v of ['./shell.js?v=office91','./app.js?v=office91','./office.css?v=office56'])assert.ok(index.includes(v),v);
});

test('Werkzeugkarten und der neue Terminplan öffnen über das Modul; ohne Modul wie bisher',()=>{
  const p=read('app/office-projects.js');
  // Ausnahme (07.12.2026): der Muster-Planner ist Teil der App (Work). Seine Karte lädt die App über muster-planner.html
  // neu, weil die Tab-Leiste der iPhone-App einen reinen #-Wechsel abfängt.
  const MUSTER="document.getElementById('officeToolsMusterPlanner')?.addEventListener('click',()=>{window.location.href='../muster-planner.html'});";
  // Ebenso der Muster-Planner LPH 6 und 7 (19.12.2026) über muster-planner-lph67.html und LPH 5 (20.12.2026) über muster-planner-lph5.html.
  const MUSTER67="document.getElementById('officeToolsMusterPlannerVergabe')?.addEventListener('click',()=>{window.location.href='../muster-planner-lph67.html'});";
  const MUSTER5="document.getElementById('officeToolsMusterPlannerLPH5')?.addEventListener('click',()=>{window.location.href='../muster-planner-lph5.html'});";
  // Und LPH 1 und 2 (22.12.2026) über muster-planner-lph2.html.
  const MUSTER2="document.getElementById('officeToolsMusterPlannerLPH2')?.addEventListener('click',()=>{window.location.href='../muster-planner-lph2.html'});";
  assert.ok(p.includes(MUSTER));assert.ok(p.includes(MUSTER67));assert.ok(p.includes(MUSTER5));assert.ok(p.includes(MUSTER2));
  assert.doesNotMatch(p.replace(MUSTER,'').replace(MUSTER67,'').replace(MUSTER5,'').replace(MUSTER2,''),/window\.location\.(href=|assign\()'\.\.\//,'kein Sprung mehr aus der App');
  assert.match(p,/function werkzeugOeffnen\(href\)\{\n  const werkzeug=window\.TBA_OFFICE_WERKZEUG;\n  if\(werkzeug\)void werkzeug\.oeffnen\(href\);else window\.location\.href=href;\n\}/);
  for(const [id,seite] of [['officeToolsStart','projektdokumente.html'],['officeToolsKosten','kostenberechnung.html'],['officeToolsKostenvergleich','kostenvergleich.html'],
    ['officeToolsControlling','controlling.html'],['officeToolsProdukte','produktbibliothek.html'],['officeToolsHersteller','herstellerkatalog.html'],
    ['officeToolsMappe','projektdokumente.html?werkzeug=mustermappe'],['officeToolsLV','lv.html']])
    assert.ok(p.includes(`getElementById('${id}')?.addEventListener('click',()=>werkzeugOeffnen('../${seite}'));`),id);
  assert.match(p,/window\.ISABELLA_APP\?\.closeModal\?\.\(\);werkzeugOeffnen\('\.\.\/terminplan\.html\?id='\+encodeURIComponent\(data\.id\)\);/);
});

test('Modul: speichert vor dem Wechsel, ersetzt statt neu, fremde Links in einem neuen Tab, Work-Reiter bleiben bei Work',()=>{
  const js=read('app/office-werkzeug.js');
  assert.match(js,/const api=rahmen\?\.contentWindow\?\.TBA_OFFICE_TOOL;if\(api\?\.pending\?\.\(\)\)await Promise\.race\(\[api\.flush\(\),new Promise\(r=>setTimeout\(r,6000\)\)\]\)/);
  assert.match(js,/rahmen\.contentWindow\.location\.replace\(WURZEL\+z\)/);
  assert.match(js,/if\(u\.origin!==location\.origin\)\{ev\.preventDefault\(\);window\.open\(u\.href,'_blank','noopener'\);return\}/);
  assert.match(js,/a\.hasAttribute\('data-work-open-tool'\)/);
  // In der iPhone-App (eigene Tableiste) wie bisher als Seite.
  assert.match(js,/const ohneRahmen=\(\)=>document\.body\.classList\.contains\('window-app-shell'\);/);
  // Nur Farben aus den Tokens.
  const css=read('app/office.css').split('/* Werkzeuge mit Seitenleiste (01.12.2026)')[1].split('\n.office-app .office-projects-scroll')[0];
  assert.match(css,/\.office-app \.office-werkzeug-rahmen\{display:block;flex:1;min-height:0;width:100%;border:0;background:var\(--m-surface\)\}/);
  assert.match(css,/\.office-app \.office-werkzeug-rahmen\.laedt\{visibility:hidden\}/);
  assert.doesNotMatch(css,/#[0-9a-f]{3,8}\b|rgba?\(/i);
});

test('Untere Leiste am Handy: mit «Nachrichten» sechs Symbole in einer Zeile',()=>{
  const css=read('app/office.css');
  assert.ok(css.includes('.office-app #mainNav{grid-template-columns:repeat(5,minmax(0,1fr))}'));
  assert.ok(css.includes('.office-app #mainNav:has(.main-nav-item[data-nav="nachrichten"]:not([hidden])){grid-template-columns:repeat(6,minmax(0,1fr))}'));
});
