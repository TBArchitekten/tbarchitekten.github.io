// Wartezeit sichtbar (Gari, 08.12.2026: «que en el tiempo de espera uno va viendo lo que la IA hace … para todos los
// asistentes … con emojis … gelesen»). Regeln ohne Browser; den Ablauf prüft tests/browser/office-warten-sichtbar.chromium.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const lade=(fenster={})=>{
  const window={localStorage:{getItem:()=>null},setInterval:()=>0,clearInterval(){},...fenster};
  window.parent=window;
  vm.runInNewContext(read('assistant-warten.js'),{window});
  return window.TBA_ASSISTANT_WARTEN;
};

test('Werkzeug-Assistenten: Stufen nach der Zeit, Name aus «Mein Assistent», sonst «der KI-Assistent»',()=>{
  const w=lade();
  const stufen=[[0,'📅 {Wer} analysiert den Terminplan …'],[25,'🧠 {Wer} denkt gründlicher nach …'],[60,'⏳ Das dauert etwas länger, {wer} arbeitet noch …']];
  assert.equal(w.textBei(0,stufen,''),'📅 Der KI-Assistent analysiert den Terminplan …');
  assert.equal(w.textBei(24.9,stufen,''),'📅 Der KI-Assistent analysiert den Terminplan …');
  assert.equal(w.textBei(25,stufen,'Agnes'),'🧠 Agnes denkt gründlicher nach …');
  assert.equal(w.textBei(90,stufen,'Agnes'),'⏳ Das dauert etwas länger, Agnes arbeitet noch …');
  assert.equal(w.textBei(90,stufen,''),'⏳ Das dauert etwas länger, der KI-Assistent arbeitet noch …');
  // Ohne laufende Anfrage kein Text und keine Bindung.
  assert.equal(w.text(),'');
  assert.equal(w.binden({textContent:'',isConnected:true}),false);
  w.beginnen('📊 {Wer} geht die Kostenberechnung durch …');
  assert.equal(w.text(),'📊 Der KI-Assistent geht die Kostenberechnung durch …');
  w.ende();
  assert.equal(w.text(),'');
  // Der Name kommt wie im Terminplan aus MINDS_ASSISTANT_NAME.
  const mitName=lade({MINDS_ASSISTANT_NAME:()=>'Agnes'});
  mitName.beginnen();
  assert.equal(mitName.text(),'💭 Agnes denkt nach …');
});

test('Werkzeug-Assistenten: jede Seite lädt die Stufen nach dem Fenster und vor dem Assistenten',()=>{
  for(const [seite,assistent] of [['kostenberechnung.html','kosten-assistent.js?v=office6'],['kostenvergleich.html','kostenvergleich-assistent.js?v=office3'],
    ['projektdokumente.html','listen-assistent.js?v=office2'],['terminplan.html',null]]){
    const html=read(seite),fenster=html.indexOf('assistant-window.js?v=1'),warten=html.indexOf('<script src="./assistant-warten.js?v=1"></script>');
    assert.ok(fenster>0&&warten>fenster,seite);
    if(assistent)assert.ok(html.indexOf(assistent)>warten,seite);
    assert.match(html,/assistant-surface\.css\?v=office40/,seite);
  }
  for(const datei of ['kosten-assistent.js','kostenvergleich-assistent.js','listen-assistent.js']){
    const js=read(datei);
    assert.match(js,/const warten=root\?\.TBA_ASSISTANT_WARTEN\|\|null;/,datei);
    assert.match(js,/schreibt=true;[\s\S]{0,60}warten\?\.beginnen\((namen\.length|datei)\?'📄 \{Wer\} liest/,datei);
    assert.match(js,/finally\{schreibt=false;warten\?\.ende\(\);/,datei);
    assert.match(js,/warten\?\.binden\(\$\('#(as|la)Stream \.assistent-warten'\)\)/,datei);
    assert.match(js,/role="status"><span class="(as|la)-punkte" aria-hidden="true">/,datei);
  }
  const tp=read('terminplan.html');
  assert.match(tp,/dialogueWriting=true;\n    window\.TBA_ASSISTANT_WARTEN\?\.beginnen\(files\.length\?'📄 \{Wer\} liest die Unterlagen …':'📅 \{Wer\} analysiert den Terminplan …'\);/);
  assert.match(tp,/indicator\.textContent=window\.TBA_ASSISTANT_WARTEN\?\.text\(\)\|\|'Analysiere den Terminplan …';/);
  assert.equal((tp.match(/window\.TBA_ASSISTANT_WARTEN\?\.ende\(\)/g)||[]).length,2,'Antwort und Freigabe');
});

test('Chat und Thread: erledigte Schritte höchstens vier; «Gelesen» nur beim Assistenten, nie zwischen Personen',()=>{
  const app=read('app/app.js'),work=read('app/work.js');
  assert.match(app,/chatSchritte=\[\.\.\.chatSchritte,chatSchrittJetzt\.done\]\.slice\(-4\)/);
  assert.match(app,/function zeigeGelesen\(id\)/);
  assert.match(work,/schritte=\[\.\.\.schritte,j\.done\]\.slice\(-4\)/);
  assert.match(work,/function threadGelesen\(id\)/);
  assert.match(read('app/index.html'),/<script src="\.\/work\.js\?v=office105"><\/script>/);
  // Zwischen Kolleginnen und Kollegen zeigt das Office nie, wer was gelesen hat.
  for(const f of ['app/office-nachrichten.js','app/office-nachrichten-kern.js'])
    assert.doesNotMatch(read(f),/['"`]Gelesen['"`]/,f);
  // Die neuen Regeln nehmen nur Farben des Systems.
  const css=read('app/office-assistant.css'),neu=css.slice(css.indexOf('/* Wartezeit sichtbar (08.12.2026'));
  assert.ok(neu.length>100);
  assert.doesNotMatch(neu,/#[0-9a-f]{3,6}\b|rgb\(/i);
  assert.match(neu,/\.app \.chat-gelesen\.is-weg\{opacity:0\}/);
});
