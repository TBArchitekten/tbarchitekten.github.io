// Was das Office von sich aus liest, hat je Monat ein Budget (28.12.2026): Preise je Modell, der Erste in Berlin, die Grenze je Monat und Tag, und dieselben Zahlen auf der Seite «Kosten».
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { BUDGET, PREISE, budget, dollar, monatsBeginn } from '../supabase/functions/_office/ki-budget.mjs';
const M = createRequire(import.meta.url)('../office-uebersicht.js').modell, nah = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' ≠ ' + b);
const Z = (created_at, ein, aus = 0, mehr = {}) => ({ funktion: 'baurecht', modell: 'gpt-6.1-terra', input_tokens: ein, cached_input_tokens: 0, output_tokens: aus, gemerkt: 0, created_at, ...mehr });
const sb = zeilen => ({ from: () => { let l = [...zeilen]; const q = { select: () => q, eq: (k, v) => { l = l.filter(x => x[k] === v); return q; }, gte: (k, v) => { l = l.filter(x => x[k] >= v); return q; }, order: () => q, range: (a, b) => Promise.resolve({ data: l.slice(a, b + 1), error: null }) }; return q; } });

test('Was ein Aufruf kostet: nach Modell, mit wiederholtem Text und langen Anfragen; ein unbekanntes Modell zählt wie das teuerste', () => {
  nah(dollar(Z('', 200000, 50000)), .2 + .25); nah(dollar(Z('', 200000, 0, { cached_input_tokens: 100000 })), .1 + .005);
  nah(dollar(Z('', 300000, 100000)), .6 + .75); nah(dollar(Z('', 200000, 0, { modell: 'gpt-6-luna-2026-10-01' })), .02);
  nah(dollar(Z('', 100000, 10000, { modell: 'gpt-9' })), 1 + .5); assert.equal(dollar({}), 0);
  // Was sich OpenAI merkt, kostet ein Viertel mehr; steht es nicht dabei, war es alles Neue ab 1024 Tokens.
  nah(dollar(Z('', 200000, 0, { gemerkt: 80000 })), .2 + .02); nah(dollar(Z('', 200000, 0, { gemerkt: null, cached_input_tokens: 100000 })), .125 + .005); nah(dollar(Z('', 1000, 0, { gemerkt: null })), .001); nah(dollar(Z('', 200000, 0, { gemerkt: 9e9 })), .25);
});
test('Der Monat beginnt am Ersten um 0 Uhr in Berlin, im Winter wie im Sommer', () => {
  assert.equal(monatsBeginn('2026-12-28T04:30:00Z').toISOString(), '2026-11-30T23:00:00.000Z');
  assert.equal(monatsBeginn('2026-12-31T23:10:00Z').toISOString(), '2026-12-31T23:00:00.000Z', 'in Berlin ist schon Januar');
  assert.equal(monatsBeginn('2027-07-01T12:00:00Z').toISOString(), '2027-06-30T22:00:00.000Z');
});
test('Im Hintergrund ist Schluss, wenn das Geld für den Monat oder den Tag ausgegeben ist; am Ersten geht es weiter', async () => {
  const db = sb([Z('2026-11-29T10:00:00Z', 9e6), Z('2026-12-02T10:00:00Z', 2e5, 500000), Z('2026-12-27T20:00:00Z', 1e5, 20000), Z('2026-12-28T01:00:00Z', 2e5, 0, { funktion: 'wissen_pflege' })]);
  const a = await budget(db, 'baurecht', '2026-12-28T04:30:00Z'); nah(a.monat, 2.9); nah(a.tag, .2); assert.equal(a.frei, true, 'der November zählt nicht, andere Arbeiten auch nicht');
  assert.equal((await budget(sb([Z('2026-12-02T10:00:00Z', 2e5, 580000)]), 'baurecht', '2026-12-28T04:30:00Z')).frei, false, '3,10 $ im Monat');
  assert.equal((await budget(sb([Z('2026-12-28T01:00:00Z', 1e5, 80000)]), 'baurecht', '2026-12-28T04:30:00Z')).frei, false, '0,50 $ am Tag');
  assert.equal((await budget(sb([Z('2026-12-02T10:00:00Z', 2e5, 580000)]), 'baurecht', '2027-01-01T04:30:00Z')).frei, true);
  assert.equal((await budget(sb([Z('2026-12-31T22:30:00Z', 1e5, 80000)]), 'baurecht', '2027-01-01T04:30:00Z')).frei, false, 'der Tag zählt über den Monat hinweg');
  // Mehr als tausend Aufrufe liest es in Scheiben, und was sich nicht lesen lässt, gibt nichts frei.
  nah((await budget(sb(Array.from({ length: 1500 }, () => Z('2026-12-05T10:00:00Z', 1000))), 'wissen_pflege', '2026-12-28T04:30:00Z')).monat, 0);
  nah((await budget(sb(Array.from({ length: 1500 }, () => Z('2026-12-05T10:00:00Z', 1000))), 'baurecht', '2026-12-28T04:30:00Z')).monat, 1.5);
  await assert.rejects(budget({ from: () => { const q = { select: () => q, eq: () => q, gte: () => q, order: () => q, range: () => Promise.resolve({ data: null, error: { code: 'x' } }) }; return q; } }, 'baurecht'), /ki_budget/);
});
test('Die Seite «Kosten» rechnet mit denselben Preisen und zeigt dasselbe Budget', () => {
  for (const [id, [input, cached, output]] of Object.entries(PREISE)) assert.deepEqual(M.PREISE.find(p => p.id === id), { id, input, cached, output }, id);
  for (const p of M.PREISE) if (p.output) assert.ok(PREISE[p.id], p.id);
  assert.deepEqual(M.BUDGET, Object.fromEntries(Object.entries(BUDGET).map(([f, b]) => [f, b.monat])));
  const zeile = (funktion, input, output, tag = '2026-12-20') => ({ tag, quelle: 'office', funktion, modell: 'gpt-6.1-terra', aufrufe: 1, input, cached: 0, output, gemerkt: 0, total: input + output });
  const s = M.zusammenfassen({ heute: '2026-12-28', stand: '2026-12-28T05:00:00Z', monat_beginn: '2026-12-01', zeilen: [zeile('baurecht', 1e6, 1812000), zeile('wissen_pflege', 1e6, 70000), zeile('baurecht', 5e6, 0, '2026-11-30'), zeile('projekt_check', 1e5, 30000), zeile('kosten', 1e6, 0)] });
  assert.equal(M.budgetText(s).replace(/\s/g, ' '), 'Von sich aus liest das Office im Monat für höchstens 7,00 $: Baurecht 3,00 $, Projektwissen 3,00 $, Projekt-Check 1,00 $. Im Dezember bisher: Baurecht 10,06 $ (aufgebraucht, weiter am 1. Januar), Projektwissen 1,35 $, Projekt-Check 0,25 $. Was Sie öffnen, fragen oder hochladen, läuft immer.');
});
