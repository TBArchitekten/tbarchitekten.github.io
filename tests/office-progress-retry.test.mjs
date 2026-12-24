// Office (01.12.2026): Der erste echte Thread-Turn hat zweieinhalb Minuten ohne Lebenszeichen gedacht; ein Versuch davor
// endete, weil der Anbieter den Stream abbrach. Jetzt bleibt die Verbindung offen, die Seite nennt, was der Assistent
// gerade tut, und eine abgebrochene Runde läuft einmal neu, solange noch nichts von ihrem Text angekommen ist.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');

test('Seite: neue Fassungen der Chat-Dateien, deutsche Texte für jede Phase',()=>{
  const html=read('app/index.html');
  assert.ok(html.includes('<script src="./final-round.js?v=romy5"></script>'));
  assert.ok(html.includes('<script src="./ai.js?v=romy10"></script>'));
  const ai=read('app/ai.js');
  for(const text of ['{Wer} liest in den Projektunterlagen …','{Wer} denkt gründlicher nach. Das kann ein bis zwei Minuten dauern …',
    '{Wer} recherchiert …','{Wer} arbeitet …','{Wer} versucht es noch einmal …'])assert.ok(ai.includes(text),text);
  // Thread und Hauptchat zeigen das Etikett schon an (onProgress → label).
  assert.match(read('app/work.js'),/onProgress:event=>\{if\(event\?\.phase==='reading'\)threadGelesen\(thread\.id\);if\(event\?\.label\)setThreadProgress\(thread\.id,'thinking',String\(event\.label\),event\.done\)\}/);
  // Hauptchat (08.12.2026): «Gelesen» bei «reading», der Schritt mit seinem «done» für die Liste der erledigten Schritte.
  assert.match(read('app/app.js'),/onProgress:event=>\{if\(event\?\.phase==='reading'\)zeigeGelesen\(userTurn\?\.id\);if\(event\?\.label\)\{orb\('thinking',event\.label\);setChatActivity\(event\.label,event\)\}\}/);
});

test('Motor: Verbindung bleibt offen, eine Wiederholung pro Turn, Code des Anbieters im Lauf',()=>{
  const stream=read('supabase/functions/_shared/final-round.mjs');
  assert.match(stream,/write\(': ping\\n\\n'\)/);
  assert.match(stream,/send\('progress',\{phase:String\(phase\)\.slice\(0,40\)\}\)/);
  const chat=read('supabase/functions/isabella-chat/index.ts');
  assert.match(chat,/const PROVIDER_RETRY_STATUS=new Set\(\[500,502,503,504\]\);/);
  assert.match(chat,/if\(!emit\|\|providerRetried\|\|streamError\?\.emitted!==false\)throw streamError;/);
  assert.match(chat,/provider_retries:providerRetries,/);
});
