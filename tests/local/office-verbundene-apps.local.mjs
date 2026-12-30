// Verbundene Apps im erfundenen Office (30.12.2026): die echte Datenbank-Schnittstelle, der echte Dateidienst und der echte Anmeldedienst.
// Eine Person, ein Besucher und der Dienst arbeiten wie immer; eine App bekommt nichts, außer ihr Konnektor fragt; der Konnektor des Office
// in Claude arbeitet mit den Rechten der Person. Der Konnektor für die Muster läuft hier mit seinem eigenen Code. Läuft nur im CI, nach
// tests/sql/office-verbundene-apps-fixtures.sql (Person A aus office-werkzeug-lesen-fixtures.sql).
import assert from 'node:assert/strict';
import { umgebung, sitzung, token } from './rest-client.mjs';
import { ausweis, ausweisKopf, werFragt } from '../../supabase/functions/_office/konnektor.mjs';
import { createMusterTools } from '../../supabase/functions/office-muster-mcp/office-muster.mjs';
const env = umgebung(), A = 'a1000000-0000-4000-8000-0000000000a1';
const NETZ = { client_id: 'aa000000-0000-4000-8000-0000000000c1', session_id: 'aa000000-0000-4000-8000-0000000000d1' };
const CLAUDE = { client_id: 'aa000000-0000-4000-8000-0000000000c2', session_id: 'aa000000-0000-4000-8000-0000000000d2' };
const person = sitzung(env, A), dienst = sitzung(env, 'dienst'), muss = r => { assert.equal(r.error, null, JSON.stringify(r.error)); return r.data; };
let zahl = 0;
const pruefe = async (name, f) => { try { await f(); zahl++; console.log('ok · ' + name); } catch (e) { console.error('FEHLER · ' + name + '\n' + String(e?.stack || e).slice(0, 1800)); process.exitCode = 1; } };

const produkt = crypto.randomUUID(), dokument = crypto.randomUUID(), pfad = [A, produkt, crypto.randomUUID() + '.pdf'].join('/');
const lesen = sb => sb.from('office_produkte').select('id,name').eq('id', produkt);
const verweigert = r => { assert.equal(r.data, null); assert.equal(r.error?.code, 'PT403', JSON.stringify(r.error)); };

await pruefe('Eine Person, ein Besucher und der Dienst arbeiten wie immer', async () => {
  muss(await person.from('office_produkte').insert({ id: produkt, kategorie: 'sonstiges', name: 'Prüfstein aus Lehm' }).select('id'));
  muss(await person.storage.from('office-produkte').upload(pfad, new Blob(['%PDF-1.4 Prüfstein'], { type: 'application/pdf' }), { contentType: 'application/pdf' }));
  muss(await person.from('office_produkt_dokumente').insert({ id: dokument, produkt_id: produkt, art: 'datenblatt', name: 'Prüfstein.pdf', storage_path: pfad, mime_type: 'application/pdf', size_bytes: 18 }).select('id'));
  assert.equal(muss(await lesen(person)).length, 1); assert.ok(muss(await person.storage.from('office-produkte').download(pfad)).size > 10);
  assert.equal((await person.rpc('office_vor_anfrage')).error, null); assert.equal((await dienst.rpc('office_vor_anfrage')).error, null);
  const r = await fetch(env.url + '/rest/v1/rpc/office_vor_anfrage', { method: 'POST', headers: { apikey: env.apikey, 'Content-Type': 'application/json' }, body: '{}' }); assert.ok(r.ok, 'Besucher: ' + r.status + ' ' + (await r.text()).slice(0, 200));
});

await pruefe('Eine verbundene App bekommt ohne ihren Konnektor nichts: weder lesen noch schreiben, weder Funktionen noch Dateien', async () => {
  for (const [wie, koepfe] of [['ohne Ausweis', {}], ['mit falschem Ausweis', ausweisKopf('0'.repeat(64))]]) {
    const sb = sitzung(env, A, { app: NETZ, koepfe }), antwort = await lesen(sb); verweigert(antwort); assert.equal(antwort.status, 403, wie);
    verweigert(await sb.from('office_members').select('user_id')); verweigert(await sb.rpc('office_vor_anfrage'));
    verweigert(await sb.from('office_produkte').insert({ kategorie: 'sonstiges', name: 'Nicht von hier' }).select('id'));
    assert.ok((await sb.storage.from('office-produkte').download(pfad)).error, wie);
    assert.ok((await sb.storage.from('office-produkte').upload([A, produkt, crypto.randomUUID() + '.pdf'].join('/'), new Blob(['%PDF-1.4'], { type: 'application/pdf' }), { contentType: 'application/pdf' })).error, wie);
  }
  verweigert(await lesen(sitzung(env, A, { app: { ...NETZ, client_id: crypto.randomUUID() } })));
});

await pruefe('Der Konnektor für die Muster arbeitet: Übersicht, Suche, Produkt und Datenblatt', async () => {
  const schein = await ausweis(dienst); assert.equal(schein.length, 64);
  const sb = sitzung(env, A, { app: NETZ, koepfe: ausweisKopf(schein) }), t = createMusterTools({ sb, extractText: async b => ({ text: new TextDecoder().decode(b) }) });
  assert.ok(await t.overview());
  assert.equal((await t.searchProducts({ query: 'Prüfstein' })).produkte[0]?.name, 'Prüfstein aus Lehm');
  assert.match((await t.readDocument({ dokument_id: dokument })).text, /Prüfstein/);
  assert.ok(await t.readProduct({ produkt_id: produkt }));
});

await pruefe('Der Konnektor des Office in Claude arbeitet mit den Rechten der Person', async () => {
  const sb = sitzung(env, A, { app: CLAUDE }); assert.equal(muss(await lesen(sb)).length, 1);
  assert.ok(muss(await sb.from('office_members').select('user_id')).length > 1); assert.ok(muss(await sb.storage.from('office-produkte').download(pfad)).size > 10);
});

await pruefe('Der Anmeldedienst sagt, für wen die App fragt', async () => {
  let dazu = ''; const holen = async (u, o) => { const r = await fetch(u, o); if (!r.ok) dazu += ' · ' + new URL(u).pathname + ' ' + r.status + ' ' + (await r.clone().text()).slice(0, 200); return r; };
  const sb = { auth: { getUser: async t => { const r = await holen(env.url + '/auth/v1/user', { headers: { apikey: env.apikey, Authorization: 'Bearer ' + t } }); return { data: { user: r.ok ? await r.json() : null } }; } } };
  for (const [wer, app] of [['Person', {}], ['App', NETZ], ['Claude', CLAUDE]]) { dazu = ''; const r = await werFragt(sb, token(env, A, app), { url: env.url, key: env.apikey, holen }); assert.equal(r?.id, A, wer + dazu); }
});

// Was dieser Test angelegt hat, nimmt er wieder mit: Die Tests danach zählen ihre eigenen Zeilen.
await person.storage.from('office-produkte').remove([pfad]); await person.from('office_produkte').update({ archiviert: true }).eq('id', produkt).select('id');
console.log(zahl + ' geprüft');
