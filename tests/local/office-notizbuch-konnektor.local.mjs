// Das eigene Notizbuch im Konnektor und für den eigenen Assistenten (02.01.2027): die echte Datenbank-Schnittstelle mit ihren Rechten, die Werkzeuge mit ihrem
// eigenen Code, die Anmeldung wie beim Konnektor des Office in Claude. Texte und Personen sind erfunden. Läuft nur im CI, nach
// tests/sql/office-verbundene-apps-fixtures.sql (Personen A und B aus office-werkzeug-lesen-fixtures.sql, zwei erfundene Apps).
import assert from 'node:assert/strict';
import { umgebung, sitzung } from './rest-client.mjs';
import { createOfficeNotizbuchTools } from '../../supabase/functions/office-mcp/office-notizbuch.mjs';
import { notizbuchLesen } from '../../supabase/functions/_office/notizbuch-werkzeug.mjs';
import { uebersetze } from '../../supabase/functions/office-notizbuch-ai/fassung.mjs';
import { pruefeWunsch, schreibeLektuere } from '../../supabase/functions/office-notizbuch-ai/lektuere.mjs';
import { sieh } from '../../supabase/functions/office-notizbuch-ai/sehen.mjs';
import { ordne } from '../../supabase/functions/office-notizbuch-ai/ordnen.mjs';
import { pruefe as pruefeFrage } from '../../supabase/functions/office-notizbuch-ai/core.mjs';
import { frage } from '../../supabase/functions/office-notizbuch-ai/gespraech.mjs';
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

// Die KI ist nachgebaut; was sie schreibt, geht mit den Rechten der Person durch die echte Datenbank.
const antwort = (wert, output = []) => new Response(JSON.stringify({ status: 'completed', usage: { input_tokens: 9, output_tokens: 9 }, output: [...output, { type: 'message', content: [{ type: 'output_text', text: JSON.stringify(wert) }] }] }));
await pruefe('Übersetzen: Die Fassung liegt unter der Person, die sie holte, und alle im Büro lesen sie; ändert sich der Text, wird sie erneuert', async () => {
  const ki = async (u, o) => { const b = JSON.parse(o.body), t = b.input[1].content[0].text; return b.text.format.name.includes('kopf') ? antwort({ titel: 'On Doors ' + marke, kurz: '', warum: '' }) : antwort({ absaetze: [...t.matchAll(/\n\n\[(\d+)(?:, Überschrift)?\] ([^\n]*)/g)].map(m => ({ nr: +m[1], text: 'EN ' + m[2] })) }); }, l = [];
  const lauf = async (s, wer) => { const a = await uebersetze({ sb: s, ich: wer, f: { text: buero.id, sprache: 'en' }, secret: 'x', hole: ki, verbrauch: async () => {}, melde: x => l.push(x) }); await a.arbeit; return a; };
  await lauf(kollegin, B); assert.deepEqual(l.at(-1), { ende: true }, JSON.stringify(l)); const z = muss(await eigen.from('office_notizbuch_fassungen').select('titel,inhalt,created_by,zu').eq('text_id', buero.id).eq('sprache', 'en').single()); assert.deepEqual([z.titel, z.created_by, z.inhalt.split('\n\n').length], ['On Doors ' + marke, B, 3]);
  assert.deepEqual(await lauf(eigen, A), { schon: true }); muss(await eigen.from('office_notizbuch_texte').update({ inhalt: '## Hinein\n\nEine ' + wort + ' ist ein Ort.\n\nDie Tür *spricht*, die Wand schweigt.' }).eq('id', buero.id).select('id'));
  await lauf(eigen, A); assert.deepEqual(l.at(-1), { ende: true }); const neu = muss(await eigen.from('office_notizbuch_fassungen').select('inhalt,created_by,zu').eq('text_id', buero.id).eq('sprache', 'en').single()); assert.match(neu.inhalt, /ist ein Ort/); assert.equal(neu.created_by, B); assert.notEqual(neu.zu, z.zu);
});
await pruefe('Eine Lektüre auf Wunsch: erst eine Zeile, dann der Text; nur die Person sieht sie, bis sie sie dem Büro gibt', async () => {
  const satz = 'Eine Tür ist der Ort, an dem eine Wand zugibt, dass es weitergeht, und das merkt man mit den Füßen zuerst. ', f = pruefeWunsch({ text_id: crypto.randomUUID(), thema: 'Dora Muster ' + marke, sprache: 'de' });
  const ki = async (u, o) => { const b = JSON.parse(o.body); return b.tools ? antwort({ geht_nicht: '', ueber: 'Dora Muster', jahre: '1930', luecken: '', quellen: [1, 2].map(nr => ({ nr, wer: 'Dora Muster', titel: 'Heft ' + nr, jahr: '1930', art: 'eigener_text', ort: 'Archiv', url: 'https://archiv.example/' + nr })), befunde: Array.from({ length: 8 }, (_, i) => ({ quelle: 1 + i % 2, aussage: 'Befund ' + i, wort: '' })) }, [1, 2].map(n => ({ type: 'web_search_call', action: { type: 'open_page', url: 'https://archiv.example/' + n } })))
    : antwort({ titel: 'Der Fuß ' + marke, kurz: 'Über Stufen.', quellen: [1, 2], text: ['Eins', 'Zwei', 'Drei', 'Vier', 'Fünf'].map(h => '## ' + h + '\n\n' + satz.repeat(7)).join('\n\n') }); };
  const a = await schreibeLektuere({ sb: eigen, ich: A, f, secret: 'x', hole: ki, verbrauch: async () => {} }); assert.ok(a.arbeit, JSON.stringify(a)); assert.ok(!(await t.search({})).texte.some(x => x.id === f.id), 'was noch entsteht, ist kein Text'); assert.equal(await a.arbeit, true);
  const z = muss(await eigen.from('office_notizbuch_texte').select('titel,autor,eigen,ki,entsteht,created_by,inhalt').eq('id', f.id).single()); assert.deepEqual([z.titel, z.autor, z.eigen, z.ki, z.entsteht, z.created_by], ['Der Fuß ' + marke, 'Dora Muster', A, true, null, A]); assert.match(z.inhalt, /## Quellen\n\n- Dora Muster, \*Heft 1\* \(1930\): \[Archiv\]/);
  assert.equal(muss(await kollegin.from('office_notizbuch_texte').select('id').eq('id', f.id)).length, 0); muss(await eigen.from('office_notizbuch_texte').update({ eigen: null, warum: 'Für die Treppe.' }).eq('id', f.id).select('id')); assert.equal(muss(await kollegin.from('office_notizbuch_texte').select('warum').eq('id', f.id).single()).warum, 'Für die Treppe.');
  assert.deepEqual((await schreibeLektuere({ sb: kollegin, ich: B, f, secret: 'x', hole: ki, verbrauch: async () => {} })).fehler, { status: 403, error: 'no_access' });
});

await pruefe('Das Buch: ein Link, eine eigene Skizze, was darauf zu sehen ist, und Themen, die nur die Person sieht', async () => {
  const wort2 = 'Laibung' + marke, skizze = crypto.randomUUID(), JPG = 'data:image/jpeg;base64,' + Buffer.from([255, 216, 255, 224]).toString('base64');
  const l = await t.addThought({ gedanke: 'Bänke in Fenstern https://bilder.example/' + marke }); assert.equal(l.stand, 'notiert'); assert.deepEqual(muss(await eigen.from('office_notizbuch_eintraege').select('art,inhalt,daten').eq('id', l.id).single()), { art: 'link', inhalt: 'Bänke in Fenstern', daten: { url: 'https://bilder.example/' + marke } });
  assert.equal((await t.addThought({ gedanke: 'https://bilder.example/' + marke })).stand, 'steht schon da'); const g = await t.addThought({ gedanke: 'Die ' + wort2 + ' ist ein Platz.' });
  muss(await eigen.from('office_skizzen').insert({ id: skizze, eigen: A, titel: 'Hof ' + marke, vorschau: JPG }).select('id')); const ki = wert => async () => antwort(wert), dazu = { sb: eigen, ich: A, sprache: 'de', secret: 'x', verbrauch: async () => {} };
  const s = await sieh({ ...dazu, d: { art: 'skizze', id: skizze }, hole: ki({ was: 'skizze', titel: 'Hof', beschreibung: 'Ein Hof mit tiefer ' + wort2 + '.', lesetext: '', worte: [{ de: 'Hof', es: 'patio' + marke, en: 'courtyard' }] }) }); assert.ok(s.gesehen, JSON.stringify(s)); assert.deepEqual((await sieh({ ...dazu, sb: kollegin, ich: B, d: { art: 'skizze', id: skizze }, hole: ki({}) })).fehler, { status: 403, error: 'no_access' });
  const b = (await t.search({ query: 'patio' + marke })).bilder; assert.deepEqual(b.map(x => [x.bild, x.art]), [['Hof ' + marke, 'Skizze']]); assert.ok(b[0].link.endsWith('?ansicht=buch&ding=' + skizze));
  // Geordnet wird mit den Rechten der Person; ein zweites Mal ohne Neues fragt niemanden mehr.
  let rufe = 0; const o = { ...dazu, hole: async (u, x) => { rufe++; const text = JSON.parse(x.body).input[1].content[0].text, n = w => +new RegExp('\\[(\\d+)\\][^\\n]*' + w).exec(text)[1]; return antwort({ zuordnung: [], neue: [{ name: 'Tiefe ' + marke, satz: 'Wo man sitzt.', dinge: [n('Hof ' + marke), n('Die ' + wort2), n('Bänke in Fenstern')] }], saetze: [] }); } };
  assert.deepEqual(await ordne(o), { neu: 1, dazu: 3 }); assert.deepEqual(await ordne(o), { neu: 0, dazu: 0 }); assert.equal(rufe, 1); const th = (await t.search({ query: 'Tiefe ' + marke })).themen[0]; assert.deepEqual([th.dinge, th.darin.length], [3, 3]);
  // Sofia nimmt auf Bitte etwas heraus und benennt um; das Gespräch hängt am Ding.
  const T = muss(await eigen.from('office_notizbuch_themen').select('id').eq('name', 'Tiefe ' + marke).single()).id, sse = e => new Response(e.map(x => 'data: ' + JSON.stringify(x) + '\n\n').join('')), fertig = output => ({ type: 'response.completed', response: { status: 'completed', usage: {}, output } }); let runde = 0;
  const f = pruefeFrage({ gespraech_id: crypto.randomUUID(), kennung: crypto.randomUUID(), ding: skizze, frage: 'Nimm den Link heraus und nenn es Sitzen.' }), a = await frage({ ...dazu, f, hole: async () => ++runde === 1 ? sse([fertig([{ type: 'function_call', call_id: 'c', name: 'thema', arguments: JSON.stringify({ name: 'Tiefe ' + marke, neuer_name: 'Sitzen ' + marke, satz: null, dazu: [], raus: [l.id.slice(0, 8)] }) }])]) : sse([{ type: 'response.output_text.delta', delta: 'Erledigt.' }, fertig([])]) }); assert.ok(a.arbeit, JSON.stringify(a)); await new Response(a.strom).text(); await a.arbeit;
  assert.deepEqual(muss(await eigen.from('office_notizbuch_themen').select('name,fest').eq('id', T).single()), { name: 'Sitzen ' + marke, fest: true }); assert.deepEqual(muss(await eigen.from('office_notizbuch_zuordnung').select('ding').eq('thema_id', T).eq('raus', true)), [{ ding: l.id }]); assert.equal(muss(await eigen.from('office_notizbuch_gespraeche').select('ding').eq('id', f.gespraech).single()).ding, skizze); assert.deepEqual(muss(await eigen.from('office_notizbuch_nachrichten').select('wer,dazu').eq('gespraech_id', f.gespraech).order('nr')).map(x => [x.wer, x.dazu.ding || x.dazu.getan[0].name]), [['ich', skizze], ['sofia', 'Sitzen ' + marke]]);
  for (const tab of ['gesehen', 'themen', 'zuordnung', 'ordnung']) assert.equal(muss(await kollegin.from('office_notizbuch_' + tab).select('person').eq('person', A)).length, 0, tab); assert.equal(JSON.stringify(await tB.search({ query: marke })).includes('Sitzen'), false); assert.ok(g.id);
});

console.log(zahl + ' Prüfungen');
