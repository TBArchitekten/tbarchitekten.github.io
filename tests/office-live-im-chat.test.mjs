// Sprache im Chat (29.11.2026; Gari: «integra la voz al chat … así no funciona tampoco en Claude o en GPT»). Wie bei
// ChatGPT und Claude startet die Schallwelle das Gespräch sofort, das Eingabefeld wird zur Sprachleiste, und was gesagt
// wird, steht unter dem Gespräch, während es gesagt wird. Kein Blatt, kein Rahmen, kein Player. voice-chat.js ist die
// gepinnte Datei aus Window (docs/sync-window-app-manifest.json); hier geprüft: der Chat ohne Blatt, die geladenen
// Module, die Farben aus den Tokens, und dass das Office die geprüfte Antwort auf eine gesprochene Frage behält.
// Die Live-Seite bleibt für einen Test für sich (unten).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('der Chat hat kein Blatt mehr: die Schallwelle neben dem Mikrofon startet das Gespräch im Chat',()=>{
  const shell=read('app/shell.js'),app=read('app/app.js');
  assert.doesNotMatch(shell,/id="liveSheet"|id="liveFrame"|id="liveSheetClose"|class="live-frame"/);
  // Wie bei Claude (Gari, 28.11.2026): das Mikrofon diktiert, die Schallwelle daneben spricht; kein Link im Diktat.
  assert.match(shell,/id="micButton" class="mic" aria-label="Diktieren"[^>]*>[\s\S]*?<\/button>\s*<button id="liveButton" class="mic mic-live" type="button" aria-label="Live sprechen"/);
  assert.doesNotMatch(shell,/id="focusLiveLink"|id="liveStart"/);
  assert.match(app,/const liveButton=\$\('#liveButton'\);if\(liveButton\)liveButton\.onclick=\(\)=>\{window\.ISABELLA_VOICE_OUTPUT\?\.stop\(\);if\(!window\.ISABELLA_VOICE_CHAT\?\.start\(\)\)location\.href='\.\/live\/'\};/);
  assert.doesNotMatch(app,/openLiveSheet|closeLiveSheet|liveChatNeuLaden|ISABELLA_LIVE_DIAGNOSTIC|'isabella-live'/);
});

test('die Module laden vor der App; die Sprachleiste hat ihre Farben aus den Tokens',()=>{
  const index=read('app/index.html'),css=read('app/voice-output.css');
  const at=x=>index.indexOf(x);
  for(const file of ['./live/canonical.js?v=romy8','./live/transcript.js?v=romy7','./live/voice-chat.js?v=romy1'])
    assert.ok(at(file)>at('./turn-integrity.js')&&at(file)<at('./app.js?v=office103'),file);
  for(const v of ['./voice-output.css?v=office5','./shell.js?v=office101','./app.js?v=office103'])assert.ok(index.includes(v),v);
  assert.doesNotMatch(css,/\.live-sheet|\.live-frame/);
  const leiste=css.slice(css.indexOf('/* Sprache im Chat'));
  assert.ok(leiste.length>500);
  assert.doesNotMatch(leiste,/#[0-9a-f]{3,8}\b|rgba?\(/i,'keine eigenen Farben');
  assert.match(leiste,/\.composer-wrap\.voice-on>\.composer,/);
  assert.match(leiste,/\.voice-bar\{position:relative;display:flex;[^}]*background:var\(--m-paper\)/);
});

test('voice-chat.js: Office behält nie die Worte der Sprach-KI, geprüfte Antworten kommen aus dem Chat',()=>{
  const voice=read('app/live/voice-chat.js'),chat=read('supabase/functions/isabella-chat/index.ts');
  assert.match(voice,/if\(OFFICE&&turn\.author==="isabella"\)return;/);
  assert.match(voice,/voice_delegation:true,voice_conversation_id:conversationId/);
  assert.match(voice,/window\.TBA_OFFICE_ENGINE_CHAT;\n\s*if\(chat\?\.reconcile&&await chat\.reconcile\(\)===false\)/);
  // Die Office-Liste hat keine persönliche Originalstimme; Prüfen vorher ist aus, wie bei Claude und ChatGPT.
  assert.match(voice,/\?\[\["nuri","Nuri"\],\["brise","Brise"\],\["juni","Juni"\],\["flitz","Flitz"\],\["marin","Marin"\],\["cedar","Cedar"\],\["sage","Sage"\]\]/);
  assert.match(voice,/review:saved\.review===true/);
  // Die geprüfte Antwort auf eine gesprochene Frage bleibt im Gespräch (nur Office, nur «answered», ohne Vorschläge).
  assert.match(chat,/if\(voiceDelegation&&assistantProfile\.multi_user&&browserTurn&&!toolProposals\.length&&outcomeReceipt\.outcome==="answered"\)/);
});

test('Live-Seite für sich: weiter erreichbar, nur Gesagtes der Person wird gespeichert',()=>{
  const page=read('app/live/index.html'),live=read('app/live/live.js');
  assert.match(page,/\.\/live\.js\?v=romy9/);assert.match(page,/\.\/live\.css\?v=romy7/);
  assert.match(live,/if\(OFFICE_LIVE&&turn\.author==='isabella'\)return;/);
});

// Wie bei Claude (Gari, 28.11.2026): keine feste Dauer mehr; nach 2 Minuten ohne Gespräch endet Live von selbst,
// weil jede Sekunde bezahlt wird. Die Seite tutet (Gari, 28.11.2026: «Quiero que tutee, es más natural»).
test('Live ohne feste Dauer: endet nach 2 Minuten Stille; die Seite spricht «du» und nennt den Assistenten beim Namen',()=>{
  const page=read('app/live/index.html'),live=read('app/live/live.js');
  assert.doesNotMatch(live,/MAX_DURATION_MS|90000/);
  assert.match(live,/IDLE_MS=120000/);
  assert.match(live,/Nach 2 Minuten ohne Gespräch beendet\./);
  assert.match(page,/Das Gespräch läuft, bis du «Beenden» wählst, und endet nach 2 Minuten ohne Gespräch von selbst\./);
  assert.doesNotMatch(page,/90 Sekunden/);
  const sichtbar=page.replace(/<script[\s\S]*?<\/script>/g,'');
  assert.doesNotMatch(sichtbar,/\b(Sie|Ihre|Ihren|Ihrem|Ihrer|Ihnen)\b/,'Live spricht «du»');
  assert.match(sichtbar,/<span>Du<\/span>/);
  assert.doesNotMatch(sichtbar,/\bRomys?\b/);
  assert.match(page,/<h1 id="live-title" data-assistant-name>KI-Assistent<\/h1>/);
  assert.match(page,/<script src="\.\.\/assistant-i18n\.js\?v=office3"><\/script>/,'der Name auch auf der eigenen Seite');
  assert.doesNotMatch(live,/Bitte sprich\b/);
});
