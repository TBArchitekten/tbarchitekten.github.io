// Projekt-Check im erfundenen Office (22.12.2026): derselbe Lauf wie in office-projekt-check, mit dem Dienst gegen das echte
// Schema, das Modell als Funktion. Läuft nur im CI nach office-projektbeginn.local.mjs (Projekte 9911 LPH 1 und 2, 9913 LPH 5).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { umgebung, sitzung } from './rest-client.mjs';
import { MERKER, checkLauf, hash, musterVorgaenge } from '../../supabase/functions/_office/projekt-check.mjs';
const require = createRequire(import.meta.url), env = umgebung(), sb = sitzung(env, 'dienst'), A = 'a1000000-0000-4000-8000-0000000000a1', C1 = 'c1000000-0000-4000-8000-0000000000c1', B1 = 'b1000000-0000-4000-8000-0000000000b1';
const C = require('../../projekt-check-kern.js'), An = require('../../projektangaben-kern.js'), planung = require('../../terminplan-planning.js'), R = require('../../kosten-rechnen.js'), E = require('../../kosten-entscheidungen.js');
const muss = r => { assert.equal(r.error, null, JSON.stringify(r.error)); return r.data; };
const alle = async (t, f = {}) => { let q = sb.from(t).select('*'); for (const [k, v] of Object.entries(f)) q = q.eq(k, v); return muss(await q.limit(2000)); };
let zahl = 0;const pruefe = async (name, f) => { try { await f(); zahl++; console.log('ok · ' + name); } catch (e) { console.error('FEHLER · ' + name + '\n' + String(e?.stack || e).slice(0, 1800)); process.exitCode = 1; } };
const projekt = (await alle('office_projects', { number: '9911' }))[0], anderes = (await alle('office_projects', { number: '9913' }))[0];
const datei = muss(await sb.from('minds_work_files').insert({ user_id: A, project_id: projekt.id, name: 'Vertrag 9911.pdf', size_bytes: 10, storage_path: A + '/' + crypto.randomUUID() + '.pdf' }).select('id'))[0];
const text = 'Die Baukosten sollen 1,2 Mio. € brutto nicht überschreiten. Für den Stromanschluss nennt der Netzbetreiber derzeit neun Monate Wartezeit.';
muss(await sb.from('minds_work_source_segments').insert({ user_id: A, project_id: projekt.id, file_id: datei.id, source_version: 'a'.repeat(64), segment_no: 0, segment_kind: 'page_text', locator: { page: 2 }, content: text, extractor: 'test' }).select('id'));
muss(await sb.from('minds_work_source_text_receipts').insert({ user_id: A, project_id: projekt.id, file_id: datei.id, source_version: 'a'.repeat(64), extractor: 'test', coverage: 'complete_text', segment_count: 1, content_chars: text.length, locator_class: 'pdf_page' }).select('id'));
// Ein Vorgang der LPH 5, der noch vor dem anderen Projekt liegt.
const plan = (await alle('office_terminplan_instances', { project_id: anderes.id }))[0], v = musterVorgaenge([{ phase: 'LPH5', state: plan.state }]).at(-1);
const rufe = async a => a.aufgabe === 'dauern' ? { funde: a.eingabe.includes('9911') ? [{ vorgang: 'LPH5:' + v.id, stelle: 1, zitat: 'nennt der Netzbetreiber derzeit neun Monate Wartezeit', nennt: 'versorger', dauer_text: 'neun Monate', arbeitstage: 189, satz: 'Der Netzbetreiber nennt neun Monate.' }] : [] }
  : { antworten: (a.eingabe.match(/^\d+\. .*$/gm) || []).filter(z => /Kostenvorgabe/.test(z)).map(z => ({ frage: Number(z.split('.')[0]), beantwortet: true, antwort: '1,2 Mio. € brutto', stelle: 1, zitat: 'Die Baukosten sollen 1,2 Mio. € brutto nicht überschreiten', werte: { betrag: 1200000, basis: 'brutto', fachplaner: [], beauftragt: [] } })) };
const lauf = (o = {}) => checkLauf({ sb, C, A: An, planung, rufe, heute: '2027-02-05' }, o);

await pruefe('Regeln, Antworten und Dauern mit dem echten Schema', async () => {
  const r = await lauf();assert.deepEqual(r.fehler, []);
  const f = await alle('office_projekt_fragen', { project_id: projekt.id });assert.ok(f.some(x => x.schluessel.startsWith('voraus:') && x.geprueft_am));
  const e = await alle('office_muster_erkenntnisse');assert.equal(e.length, 1);assert.equal(e[0].status, 'offen');assert.equal(e[0].project_id, projekt.id);
  const h = (await alle('office_projekt_fragen', { project_id: anderes.id })).find(x => x.schluessel.startsWith('dauer:'));assert.ok(h);assert.match(h.text, /In 9911/);
  const l = (await alle('office_projekt_fragen', { project_id: projekt.id })).find(x => x.schluessel.startsWith('lang:LPH5:'));assert.ok(l, 'das Projekt, in dem es steht, fragt auch');assert.match(l.text, /steht dafür noch nichts/);
  const c = await alle('office_abgleich_hinweise', { project_id: anderes.id });assert.equal(c.length, 1);assert.equal(c[0].schluessel, await hash(h.schluessel));
});
await pruefe('Eine Angabe ohne Basis wird aus dem Vertrag ergänzt; die der Person bleibt', async () => {
  // Der Projektbeginn hat 1,2 Mio. ohne netto oder brutto eingetragen; gefragt ist angabe:kostenvorgabe:basis.
  const a = (await alle('office_projekt_angaben', { project_id: projekt.id, schluessel: 'kostenvorgabe' }))[0];assert.equal(a.wert.betrag, 1200000);
  assert.equal(a.wert.basis, 'brutto');assert.equal(a.stand, 'belegt');assert.match(a.fundstelle, /Vertrag 9911\.pdf, Seite 2/);assert.equal(a.verlauf.length, 1);
});
await pruefe('Ein zweiter Lauf schreibt nichts doppelt; eilig nur mit neuem Text', async () => {
  const n = async () => [(await alle('office_projekt_fragen')).length, (await alle('office_muster_erkenntnisse')).length, (await alle('office_abgleich_hinweise')).length], vor = await n();
  assert.deepEqual((await lauf()).fehler, []);assert.deepEqual(await n(), vor);assert.equal((await lauf({ eilig: true })).projekte.some(p => p.projekt === '9911'), false);
});
await pruefe('Wer nicht im Team ist, liest die Fragen nicht; das Team beantwortet; nur der Dienst kennt das Geheimnis', async () => {
  const f = (await alle('office_projekt_fragen', { project_id: projekt.id, status: 'offen' }))[0];
  assert.equal(muss(await sitzung(env, B1).from('office_projekt_fragen').select('id').eq('project_id', projekt.id)).length, 0);
  assert.equal(muss(await sitzung(env, C1).from('office_projekt_fragen').update({ status: 'beantwortet', antwort: 'ja', antwort_quelle: 'person' }).eq('id', f.id).select('id')).length, 1);
  const s = await sitzung(env, A).from('isabella_runtime_secrets').select('value').eq('key', 'office_projekt_check');assert.ok(s.error || !s.data.length);
});
await pruefe('Vorgelegtes erreicht die Projektleitung; ohne sie die Büroleitung, und das Office fragt, wer leitet', async () => {
  // A und B haben einen angemeldeten Browser; C legt vor.
  for (const u of [A, B1]) muss(await sitzung(env, u).rpc('office_push_browser_anmelden', { p_endpoint: 'https://fcm.googleapis.com/fcm/send/probe-' + u, p_p256dh: 'p'.repeat(87), p_auth: 'a'.repeat(22), p_geraet: 'Probe' }));
  const bekam = async titel => (await alle('office_push_nachrichten')).filter(n => n.text.includes(titel)).map(n => n.user_id).sort(), vorlegen = async (schluessel, titel) => muss(await sitzung(env, C1).from('office_projekt_fragen').insert({ project_id: projekt.id, schluessel, art: 'frage', titel, text: '', gewicht: 88, status: 'offen', quelle: 'person', bezug: {} }).select('id'));
  await vorlegen('besprechung:' + crypto.randomUUID(), 'Gespräch Probe eins ist aufgeschrieben');assert.deepEqual(await bekam('Probe eins'), [A], 'auch ein Gespräch, nicht nur eine Ausgabe');
  await vorlegen('voraus:probe', 'Frage Probe zwei');assert.deepEqual(await bekam('Probe zwei'), [], 'was niemand vorlegt, meldet nichts');
  const rolle = (await alle('office_members', { user_id: B1 }))[0].role;muss(await sb.from('office_members').update({ role: 'admin' }).eq('user_id', B1).select('user_id'));muss(await sb.from('office_projects').update({ projektleiter_id: null }).eq('id', projekt.id).select('id'));
  await vorlegen('ausgabe:' + crypto.randomUUID(), 'Ausgabe Probe drei ist vorbereitet');assert.deepEqual(await bekam('Probe drei'), [B1]);
  const leitet = async () => (await alle('office_projekt_fragen', { project_id: projekt.id, schluessel: 'beginn:leitung' }))[0]?.status;
  await lauf({ projekt: projekt.id });assert.equal(await leitet(), 'offen');assert.deepEqual(await bekam('Wer leitet das Projekt'), [B1]);
  muss(await sb.from('office_projects').update({ projektleiter_id: A }).eq('id', projekt.id).select('id'));await lauf({ projekt: projekt.id });assert.equal(await leitet(), 'erledigt');
  muss(await sb.from('office_members').update({ role: rolle }).eq('user_id', B1).select('user_id'));
});
await pruefe('Kosten seit der Abgabe: ein Mitglied hält fest und trägt ein, an wen; steigen sie, fragt das Office, sinken sie wieder, ist es erledigt', async () => {
  const st = b => ({ schema: R.SCHEMA, ustProzent: '19', kostenstand: '2026-Q4', indizes: [], regionalfaktor: { wert: '' }, zuschlag: { wert: '' }, katalog: [{ kg: '300', titel: 'Bauwerk' }, { kg: '331', titel: 'Wände' }], elemente: [], gruppen: {}, positionen: [{ id: 'p1', kg: '331', titel: 'x', modus: 'betrag', betrag: String(b), kennwert: { art: 'angebot', fundstelle: 'A' } }] });
  const c1 = sitzung(env, C1), kb = muss(await sb.from('office_kosten_instances').insert({ project_id: projekt.id, project_number: '9911', project_name: 'Kosten Probe', phase: 'LPH3', template_version: '1.0', owner_id: C1, state: st(500000) }).select('id'))[0];
  const v = muss(await c1.from('office_kosten_versions').insert({ instance_id: kb.id, label: 'Kostenbesprechung', state: st(500000), server_revision: 1, created_by: C1 }).select('id'))[0];
  assert.equal(muss(await c1.rpc('office_kosten_stand_abgeben', { p_stand: v.id, p_an: 'Bauherrschaft', p_am: null, p_pruefung: { annahmen_prozent: 0 } })).abgegeben_an, 'Bauherrschaft');
  const mitR = () => checkLauf({ sb, C, A: An, planung, R, rufe, heute: '2027-02-05' }, { projekt: projekt.id }), frage = async () => (await alle('office_projekt_fragen', { project_id: projekt.id })).filter(x => x.schluessel.startsWith('kosten:abgabe:' + v.id));
  assert.deepEqual((await mitR()).fehler, []);assert.equal((await frage()).length, 0, 'gleich geblieben: keine Frage');
  muss(await sb.from('office_kosten_instances').update({ state: st(560000) }).eq('id', kb.id).select('id'));await mitR();
  const f = await frage();assert.equal(f.length, 1);assert.equal(f[0].status, 'offen');assert.equal(f[0].titel, 'Seit der Abgabe sind die Kosten um 12 % gestiegen');assert.equal(f[0].bezug.seit, v.id);
  muss(await sb.from('office_kosten_instances').update({ state: st(505000) }).eq('id', kb.id).select('id'));await mitR();assert.equal((await frage())[0].status, 'erledigt');
  assert.ok((await c1.from('office_kosten_versions').update({ abgegeben_an: 'jemand' }).eq('id', v.id).select('id')).error, 'nur über die Funktion');
});
await pruefe('Entschieden, aber nicht eingerechnet: Der Lauf nennt es in einer Karte; rechnet es jemand ein, schließt der nächste Lauf sie', async () => {
  const c1 = sitzung(env, C1), kb = (await alle('office_kosten_instances', { project_id: projekt.id })).sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0], daten = { thema: 'Fassade', frage: 'Welche Bekleidung?', status: 'entschieden', entschieden_am: '2027-02-01', entscheider: 'Bauherrschaft', entscheidung: 'B: Faserzement', empfehlung: 'A', optionen: [{ id: 'A', text: 'Putz', betrag: '57.600 €' }, { id: 'B', text: 'Faserzement', kennwert: '185,00 €/m²', menge: '480 m²' }] };
  const liste = (await alle('office_projektdokumente', { project_id: projekt.id, art: 'entscheidungsliste' }))[0] || muss(await sb.from('office_projektdokumente').insert({ project_id: projekt.id, art: 'entscheidungsliste', owner_id: A, meta: {} }).select('id'))[0], z = muss(await sb.from('office_projektdokument_zeilen').insert({ dokument_id: liste.id, daten, created_by: A }).select('id,nr'))[0];
  const lauf = () => checkLauf({ sb, C, A: An, planung, R, E, rufe, heute: '2027-02-05' }, { projekt: projekt.id }), frage = async () => (await alle('office_projekt_fragen', { project_id: projekt.id })).filter(x => x.schluessel.startsWith('kosten:entscheidung:' + kb.id));
  assert.deepEqual((await lauf()).fehler, []);const f = await frage();assert.equal(f.length, 1);assert.equal(f[0].status, 'offen');assert.match(f[0].titel, /^E-\d\d «Fassade» ist entschieden, aber noch nicht eingerechnet$/);assert.equal(f[0].text, '88.800 € netto laut Entscheidungsliste.');assert.equal(f[0].bezug.kosten, kb.id);
  // Eingerechnet wird im Werkzeug, von einem Mitglied, auf den gelesenen Stand
  const fall = E.faelle({ zeilen: [{ id: z.id, nr: z.nr, daten }], stand: kb.state, id: kb.id, R })[0], p = E.alsPosition(fall, { id: 'p:neu', kg: '331', R }), state = { ...kb.state, positionen: [...kb.state.positionen, p], entscheidungen: { [z.id]: { wie: 'uebernommen', spur: fall.spur, position: p.id, am: '2027-02-05', von: 'Probe' } } };
  assert.equal(muss(await c1.from('office_kosten_instances').update({ state }).eq('id', kb.id).select('id')).length, 1);assert.deepEqual((await lauf()).fehler, []);assert.equal((await frage())[0].status, 'erledigt');
});
await pruefe('Antwortet OpenAI nicht: Merker mit Grund, eine Mitteilung je Admin und Tag, danach alles nachgeholt', async () => {
  const neu = 'Die Lieferzeit der Fenster beträgt derzeit 14 Wochen.', quelle = { user_id: A, project_id: projekt.id, file_id: datei.id, source_version: 'b'.repeat(64), extractor: 'test' };
  muss(await sb.from('minds_work_source_segments').insert({ ...quelle, segment_no: 0, segment_kind: 'page_text', locator: { page: 1 }, content: neu }).select('id'));
  muss(await sb.from('minds_work_source_text_receipts').insert({ ...quelle, coverage: 'complete_text', segment_count: 1, content_chars: neu.length, locator_class: 'pdf_page' }).select('id'));
  const um = (h, r) => checkLauf({ sb, C, A: An, planung, rufe: r, heute: '2027-02-05', jetzt: new Date(Date.now() + h * 3600000).toISOString() }, { eilig: true, projekt: projekt.id }), aus = async () => { throw new Error('modell_429 insufficient_quota'); };
  // Der erfundene Bestand hat keine Admins; für diesen Fall ist eine Person es.
  const rolle = (await alle('office_members', { user_id: B1 }))[0].role;muss(await sb.from('office_members').update({ role: 'admin' }).eq('user_id', B1).select('user_id'));
  assert.equal((await um(0, aus)).fehler[0]?.fehler, 'modell_429 insufficient_quota');await um(2, aus);
  const admins = await alle('office_members', { role: 'admin', is_active: true }), m = (await alle('office_push_nachrichten')).filter(x => x.dedupe.startsWith('ki-ausfall:'));
  assert.ok(admins.length);assert.equal(m.length, admins.length);assert.equal(m[0].ziel, 'today');
  const merker = async () => (await alle('office_projekt_fragen', { project_id: projekt.id, schluessel: MERKER }))[0];assert.equal((await merker()).bezug.grund, 'modell_429 insufficient_quota');
  const texte = [];assert.deepEqual((await um(4, async a => { texte.push(a.eingabe); return { funde: [], antworten: [] }; })).fehler, []);assert.ok(texte.some(t => t.includes('14 Wochen')));assert.equal((await merker()).bezug.gescheitert, undefined);
  muss(await sb.from('office_members').update({ role: rolle }).eq('user_id', B1).select('user_id'));
});
console.log(zahl + ' geprüft');
