// Eine Anfrage an OpenAI, bei der nur der Auftrag gemerkt wird (28.12.2026): Was das Office einmal liest, zahlt keinen Aufschlag für das Merken.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { auftragUndInhalt } from '../supabase/functions/_office/ki-anfrage.mjs';
import { rufeModell } from '../supabase/functions/_office/haus-modell.mjs';
import { verbrauchsZeile } from '../supabase/functions/_office/ki-verbrauch.mjs';
const lies = f => readFileSync(new URL('../supabase/functions/' + f, import.meta.url), 'utf8');

test('Der Auftrag steht vorn und ist das Einzige, was sich OpenAI merkt', () => {
  const a = auftragUndInhalt('Lies den Plan.', [{ type: 'input_text', text: 'Seite 1' }]);
  assert.deepEqual(a.prompt_cache_options, { mode: 'explicit', ttl: '30m' });
  assert.deepEqual(a.input.map(x => x.role), ['developer', 'user']);
  assert.deepEqual(a.input[0].content, [{ type: 'input_text', text: 'Lies den Plan.', prompt_cache_breakpoint: { mode: 'explicit' } }]);
  assert.deepEqual(a.input[1].content, [{ type: 'input_text', text: 'Seite 1' }]);
});
test('Das Baurecht schickt Auftrag und Haus so, und die Antwort wird gelesen wie bisher', async () => {
  let body = null; const zeilen = [];
  const antwort = { model: 'gpt-6.1-terra', output: [{ content: [{ type: 'output_text', text: '{"ok":true}' }] }], usage: { input_tokens: 21000, input_tokens_details: { cached_tokens: 2700, cache_write_tokens: 0 }, output_tokens: 900, total_tokens: 21900 } };
  const r = await rufeModell({ aufgabe: 'regeln', anweisung: 'AUFTRAG', eingabe: 'HAUS', schema: { type: 'object' } }, { schluessel: 'k', modell: 'gpt-6.1-terra', verbrauch: async p => zeilen.push(verbrauchsZeile({ funktion: 'baurecht', payload: p, details: { aufgabe: 'regeln' } })), hole: async (u, o) => { body = JSON.parse(o.body); return { ok: true, json: async () => antwort }; } });
  assert.deepEqual(r, { ok: true }); assert.equal(body.instructions, undefined); assert.equal(body.store, false); assert.equal(body.input[0].content[0].text, 'AUFTRAG'); assert.equal(body.input[1].content[0].text, 'HAUS'); assert.equal(body.prompt_cache_options.mode, 'explicit');
  assert.deepEqual(zeilen[0].details, { aufgabe: 'regeln', gemerkt: 0 }, 'auch dass nichts gemerkt wurde, steht im Verbrauch');
  assert.equal(verbrauchsZeile({ funktion: 'kosten', payload: { usage: { input_tokens: 5000, input_tokens_details: { cache_write_tokens: 4200 }, output_tokens: 1 } } }).details.gemerkt, 4200);
  assert.deepEqual(verbrauchsZeile({ funktion: 'kosten', payload: { usage: { input_tokens: 5000, output_tokens: 1 } } }).details, {});
});
test('Alle, die etwas einmal lesen, fragen so', () => {
  for (const f of ['_office/haus-modell.mjs', ...['datei-lesen', 'machbarkeit-ai', 'wissen-pflege', 'projekt-check', 'abgleich', 'besprechung-ai', 'skizzen-ai'].map(n => 'office-' + n + '/index.ts')]) {
    const t = lies(f), bis = t.indexOf('auftragUndInhalt(', t.indexOf('api.openai.com/v1/responses'));
    assert.ok(bis > 0, f); assert.doesNotMatch(t.slice(t.indexOf('api.openai.com/v1/responses'), bis + 200), /[\s,{]instructions:/, f);
  }
});
