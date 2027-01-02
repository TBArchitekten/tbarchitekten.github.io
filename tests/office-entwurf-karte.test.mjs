// Entwurfskarte (01.12.2026, Gari: «la tarjeta de correo es una excelente propuesta, me encanta como lo hace Claude»):
// eine Nachricht, die die Person selbst verschickt, als Karte über der Erklärung – im Chat mit dem Assistenten und in
// den Threads. Der Motor (Kopie aus Window) liefert metadata.message_draft; Texte schreibt das tiefere Modell.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const window={};
runInNewContext(read('app/entwurf-karte.js'),{window,document:{addEventListener(){}},navigator:{},setTimeout,encodeURIComponent});
const {html,mailto}=window.TBA_ENTWURF;
const entwurf={version:1,art:'email',an:'kontakt@beispiel.de',varianten:[
  {titel:'Nachmittag vorschlagen',betreff:'AW: BV Beispielhaus – Musterstrahler',text:'Guten Tag Herr Beispiel,\n\nkönnten Sie am Nachmittag kommen?\n\nMit freundlichen Grüßen\nErika Beispiel'},
  {titel:'Anderen Tag vorschlagen',betreff:'AW: BV Beispielhaus – Musterstrahler',text:'Guten Tag'}]};

test('die Karte: Reiter je Fassung, Betreff, Text, Kopieren und In Mail öffnen',()=>{
  const k=html(entwurf);
  assert.match(k,/^<section class="entwurf-karte" data-entwurf aria-label="Entwurf">/);
  assert.equal(k.match(/data-entwurf-reiter="/g).length,2);
  assert.match(k,/<button type="button" role="tab" aria-selected="true" data-entwurf-reiter="0" class="is-aktiv">Nachmittag vorschlagen<\/button>/);
  assert.match(k,/<div class="entwurf-fassung" role="tabpanel" data-entwurf-fassung="1" hidden>/);
  assert.match(k,/<div class="entwurf-betreff"><span>Betreff:<\/span><strong>AW: BV Beispielhaus – Musterstrahler<\/strong><\/div>/);
  assert.match(k,/<div class="entwurf-text">Guten Tag Herr Beispiel,\n\nkönnten Sie am Nachmittag kommen\?/);
  assert.match(k,/data-entwurf-kopieren="0">Kopieren<\/button><a href="mailto:kontakt@beispiel\.de\?subject=AW%3A%20BV%20Beispielhaus%20%E2%80%93%20Musterstrahler&amp;body=Guten%20Tag/);
  assert.doesNotMatch(k,/\n<|>\n/,'keine Zeilenumbrüche zwischen Elementen (die Nachricht hat pre-wrap)');
});

test('fremder Text bleibt Text; ohne E-Mail kein «In Mail öffnen»; eine Adresse nur, wenn sie eine ist',()=>{
  const k=html({art:'email',an:'x" onmouseover="alert(1)',varianten:[{titel:'<b>T</b>',betreff:'<img src=x onerror=alert(1)>',text:'<script>alert(1)</script> & "zitat"'}]});
  assert.doesNotMatch(k,/<script>|<img|<b>T/);
  assert.match(k,/&lt;script&gt;alert\(1\)&lt;\/script&gt; &amp; &quot;zitat&quot;/);
  assert.match(k,/href="mailto:\?subject=/,'keine Adresse aus einem unsauberen Wert');
  assert.doesNotMatch(html({art:'chat',varianten:[{titel:'Teams',text:'Hallo'}]}),/In Mail öffnen/);
  assert.equal(html({varianten:[{titel:'leer',text:'  '}]}),'');
  assert.equal(html(null),'');
  assert.equal(mailto({an:'a@b.de'},{text:'Zeile 1\nZeile 2 + 3'}),'mailto:a@b.de?body=Zeile%201%0AZeile%202%20%2B%203');
});

test('Chat und Threads zeigen die Karte über der Erklärung; die Seite lädt sie vor app.js',()=>{
  const app=read('app/app.js');
  assert.match(app,/const entwurf=m\.role==='assistant'&&!event\?\(window\.TBA_ENTWURF\?\.html\?\.\(m\.metadata\?\.message_draft,\{am:m\.at\}\)\|\|''\):'';/);
  assert.match(app,/\}\)\.join\(''\)\}<\/div>`:''\}\$\{entwurf\}\$\{displayText\?`<span class="message-text">/);
  assert.equal(app.match(/\.\.\.\(result\?\.message_draft\?\{message_draft:result\.message_draft\}:\{\}\)/g).length,2,'auch die gleich gezeigte Antwort');
  const work=read('app/work.js');
  assert.match(work,/const entwurf=role==='assistant'\?\(window\.TBA_ENTWURF\?\.html\?\.\(m\.metadata\?\.message_draft,\{am:m\.created_at\}\)\|\|''\):'';/);
  assert.match(work,/\$\{author\}\$\{anhaenge\}\$\{entwurf\}\$\{copy\?/);
  const html_=read('app/index.html');
  assert.ok(html_.includes('<link rel="stylesheet" href="./entwurf-karte.css?v=2">'));
  assert.ok(html_.indexOf('<script src="./termin-erkennen.js?v=1"></script>')<html_.indexOf('<script src="./entwurf-karte.js?v=2"></script>'));
  assert.ok(html_.indexOf('<script src="./entwurf-karte.js?v=2"></script>')<html_.indexOf('./app.js?v=office104'));
  assert.doesNotMatch(read('app/entwurf-karte.css'),/#[0-9a-f]{3,8}\b|rgba?\(/i,'nur Farben aus den Tokens');
});

test('Motor (Kopie aus Window): Entwürfe auf dem tieferen Modell, Karte in Antwort und gespeicherter Zeile',()=>{
  const chat=read('supabase/functions/isabella-chat/index.ts');
  assert.match(chat,/deeperModel=\{model:deepModel\(modelEnv\(\)\),tier:"deep",reason:"writing"\};\n      model=deeperModel\.model;reasoningEffort="medium";/);
  assert.match(chat,/exposure_scope:exposureScope,\n    message_draft:messageDraft\n  \};/);
  assert.match(read('supabase/functions/_shared/office-tools.mjs'),/name: "entwurf_zeigen",/);
  assert.ok(read('app/ai.js').includes("writing:['✍️ {Wer} schreibt den Entwurf …','Entwurf geschrieben']"));
});
