// Das eigene Notizbuch im Konnektor und für den eigenen Assistenten (02.01.2027): die echte Datenbank-Schnittstelle mit ihren Rechten, die Werkzeuge mit ihrem
// eigenen Code, die Anmeldung wie beim Konnektor des Office in Claude. Texte und Personen sind erfunden. Läuft nur im CI, nach
// tests/sql/office-verbundene-apps-fixtures.sql (Personen A und B aus office-werkzeug-lesen-fixtures.sql, zwei erfundene Apps).
import assert from 'node:assert/strict';
import { umgebung, sitzung } from './rest-client.mjs';
import { createOfficeNotizbuchTools } from '../../supabase/functions/office-mcp/office-notizbuch.mjs';
import { notizbuchLesen } from '../../supabase/functions/_office/notizbuch-werkzeug.mjs';
const env = umgebung(), A = 'a1000000-0000-4000-8000-0000000000a1', B = 'b1000000-0000-4000-8000-0000000000b1';
const CLAUDE = { client_id: 'aa000000-0000-4000-8000-0000000000c2', session_id: 'aa000000-0000-4000-8000-0000000000d2' };
const sb = sitzung(env, A, { app: CLAUDE }), eigen = sitzung(env, A), kollegin = sitzung(env, B), t = createOfficeNotizbuchTools({ sb, userId: A }), tB = createOfficeNotizbuchTools({ sb: kollegin, userId: B });
const muss = r => { assert.equal(r.error, null, JSON.stringify(r.error)); return r.data; }, marke = crypto.randomUUID().slice(0, 6), wort = 'Schwelle' + marke; let zahl = 0, buero, mein;
const pruefe = async (name, f) => { try { await f(); zahl++; console.log('ok · ' + name); } catch (e) { console.error('FEHLER · ' + name + '\n' + String(e?.stack || e).slice(0, 1800)); process.exitCode = 1; } };

await pruefe('Ein Text für das Büro und einer nur für die Person; derselbe kommt nicht zweimal', async () => {
  buero = await t.addText({ titel: 'Über Türen ' + marke, autor: 'Ada Beispiel', jahr: '1911', fuer: 'buero', quelle: 'Hefte, 1911', text: '## Hinein\n\nEine ' + wort + ' ist kein Hindernis.\n\nDie Tür *spricht*, die Wand schweigt.' });
  mein = await t.addText({ titel: 'Ein Aufsatz ' + marke, text: 'Geschützt, mit ' + wort + '.' }); assert.deepEqual([buero.stand, buero.fuer, buero.absaetze, mein.fuer], ['neu', 'für das Büro', 3, 'nur für die Person']);
  assert.equal((await t.addText({ titel: 'über türen ' + marke, autor: 'Ada Beispiel', text: 'x', fuer: 'buero', quelle: 'y' })).stand, 'schon da');
  const [z] = muss(await eigen.from('office_notizbuch_texte').select('created_by,eigen,woerter').eq('id', buero.id)); assert.deepEqual([z.created_by, z.eigen, z.woerter > 8], [A, null, true]);
  assert.equal(muss(await kollegin.from('office_notizbuch_texte').select('id').eq('id', mein.id)).length, 0, 'eine Kollegin sieht ihn nicht');
});

await pruefe('Ein Gedanke, einmal; dazu eine Markierung, ein Gespräch und der Lesestand aus der Seite', async () => {
  assert.equal((await t.addThought({ gedanke: 'Ein Haus beginnt an der ' + wort + '.' })).stand, 'notiert'); assert.equal((await t.addThought({ gedanke: 'Ein Haus beginnt an der ' + wort + '.' })).stand, 'steht schon da');
  const id = crypto.randomUUID(), g = crypto.randomUUID();
  muss(await eigen.from('office_notizbuch_marken').insert({ id, text_id: buero.id, stellen: [{ a: 2, v: 0, b: 15 }], zitat: 'Die Tür spricht', kommentar: 'Eingang ' + marke }).select('id'));
  muss(await eigen.from('office_notizbuch_gespraeche').insert({ id: g, text_id: buero.id, titel: 'Was heißt das?' }).select('id')); muss(await eigen.from('office_notizbuch_nachrichten').insert({ gespraech_id: g, kennung: crypto.randomUUID(), wer: 'sofia', inhalt: 'Die ' + wort + ' hält kurz auf.' }).select('nr'));
  muss(await eigen.from('office_notizbuch_stand').upsert({ text_id: buero.id, absatz: 1, anteil: 0.5 }, { onConflict: 'person,text_id' }).select('text_id'));
});

await pruefe('Nachschlagen findet alles davon, auch klein geschrieben, und führt an die Stelle', async () => {
  const r = await t.search({ query: wort.toLowerCase() }); assert.deepEqual([r.gedanken.length, r.gespraeche.length, r.im_wortlaut.length], [1, 1, 2], JSON.stringify(r).slice(0, 900));
  const s = r.im_wortlaut.find(x => x.link.includes(buero.id)); assert.deepEqual([s.absatz, new URL(s.link).searchParams.get('absatz')], [2, '1']);
  const m = (await t.search({ query: 'eingang ' + marke })).markiert; assert.deepEqual(m.map(x => [x.zitat, x.absatz]), [['Die Tür spricht', 3]]);
  const alles = await t.search({}); assert.ok(alles.texte.some(x => x.id === buero.id && /50 %/.test(x.stand))); assert.ok(alles.gedanken_gesamt >= 1);
  assert.match((await t.search({ query: 'Zeppelin' + marke + ' ' + wort })).hinweis, /eines davon/);
});

await pruefe('Ein Text mit Nummern und den eigenen Markierungen; der eigene Assistent liest dasselbe', async () => {
  const r = await t.readText({ text: buero.id }); assert.deepEqual(r.absaetze.split('\n').slice(1), ['[2] Eine ' + wort + ' ist kein Hindernis.', '[3] Die Tür spricht, die Wand schweigt.']); assert.deepEqual(r.markiert_von_der_person.map(x => x.absatz), [3]);
  const a = await notizbuchLesen(eigen, A, { werkzeug: 'notizbuch', text: 'Ada Beispiel Türen ' + marke, ab_absatz: 3 }); assert.deepEqual([a.status, a.absaetze], ['ok', '[3] Die Tür spricht, die Wand schweigt.']);
});

await pruefe('Ein Text in zwei Sprachen: gesucht in beiden, gelesen in der gewählten; eine fehlende Sprache kommt dazu', async () => {
  const palabra = 'umbral' + marke, es = { sprache: 'es', titel: 'El hueco ' + marke, text: '## Hacia dentro\n\nUn ' + palabra + ' detiene.\n\nLa pared calla.' }, text = '## Hinein\n\nEine Schwelle hält auf.\n\nDie Wand schweigt.';
  const r = await t.addText({ titel: 'Die Öffnung ' + marke, autor: 'Ada Beispiel', text, art: 'einfuehrung', von_ki: true, fuer: 'buero', quelle: 'Hefte', fassungen: [es] }); assert.deepEqual([r.stand, r.sprachen], ['neu', ['de', 'es']]);
  const f = (await t.search({ query: palabra })).im_wortlaut; assert.deepEqual(f.map(x => [x.absatz, x.stelle]), [[2, 'Un ' + palabra + ' detiene.']]);
  assert.equal((await t.readText({ text: r.id })).titel, 'Die Öffnung ' + marke); assert.equal((await t.readText({ text: r.id, sprache: 'es' })).absaetze.split('\n')[1], '[2] Un ' + palabra + ' detiene.');
  muss(await eigen.from('office_einstellungen').upsert({ user_id: A, schluessel: 'notizbuch', wert: { sprache: 'es' } }, { onConflict: 'user_id,schluessel' }).select('schluessel'));
  const g = await notizbuchLesen(eigen, A, { text: 'Die Öffnung ' + marke }); assert.deepEqual([g.titel, g.sprache, g.von_der_ki_geschrieben], ['El hueco ' + marke, 'es', true]); assert.equal((await tB.readText({ text: r.id })).sprache, 'de', 'die Wahl gilt nur für die Person');
  assert.deepEqual((await tB.addText({ titel: 'Die Öffnung ' + marke, text, fuer: 'buero', quelle: 'Hefte', fassungen: [es, { ...es, sprache: 'en', titel: 'The Opening ' + marke }] })).sprachen_neu, ['en'], 'eine Kollegin ergänzt, was fehlt');
  const geheim = await t.addText({ titel: 'Geheim ' + marke, text, fassungen: [es] }); assert.equal(muss(await kollegin.from('office_notizbuch_fassungen').select('titel').eq('text_id', geheim.id)).length, 0);
});

await pruefe('Eine Kollegin findet den Text des Büros, sonst nichts', async () => {
  const r = await tB.search({ query: wort }); assert.deepEqual([r.markiert.length, r.gedanken.length, r.gespraeche.length, r.im_wortlaut.map(x => x.link.includes(buero.id))], [0, 0, 0, [true]]);
  const l = await tB.readText({ text: buero.id }); assert.deepEqual([l.status, l.markiert_von_der_person], ['ok', []]); assert.equal((await tB.readText({ text: mein.id })).status, 'text_nicht_gefunden');
});

console.log(zahl + ' Prüfungen');
