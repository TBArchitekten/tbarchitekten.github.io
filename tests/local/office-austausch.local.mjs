// Austausch im erfundenen Office (22.12.2026): ausgeben, eintragen und festhalten mit echten Sitzungen gegen das echte Schema, mit
// denselben Kernen, aus denen die Seite ihren Aufruf baut. Läuft nur im CI nach office-projektbeginn.local.mjs (Projekt 9912, LPH 3:
// A leitet, C ist im Team, B nicht). Eine Funktion der Datenbank ist erst geprüft, wenn sie gelaufen ist: Die Browsertests spielen
// sie nur nach.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { umgebung, sitzung } from './rest-client.mjs';
const require = createRequire(import.meta.url), env = umgebung();
const A = 'a1000000-0000-4000-8000-0000000000a1', B = 'b1000000-0000-4000-8000-0000000000b1', C = 'c1000000-0000-4000-8000-0000000000c1';
const Aus = require('../../ausgabe-kern.js'), Ein = require('../../eingang-kern.js'), Be = require('../../besprechung-kern.js'), K = require('../../projektdokumente-kern.js');
const sbA = sitzung(env, A), sbB = sitzung(env, B), sbC = sitzung(env, C);
const muss = r => { assert.equal(r.error, null, JSON.stringify(r.error)); return r.data; };
const lies = async (t, f = {}, sb = sbA) => { let q = sb.from(t).select('*'); for (const [k, v] of Object.entries(f)) q = q.eq(k, v); return muss(await q.limit(1000)); };
let zahl = 0;
const pruefe = async (name, f) => { try { await f(); zahl++; console.log('ok · ' + name); } catch (e) { console.error('FEHLER · ' + name + '\n' + String(e?.stack || e).slice(0, 1800)); process.exitCode = 1; } };

const projekt = (await lies('office_projects', { number: '9912' }))[0], f = { project_id: projekt.id };
const plan = async () => (await lies('office_terminplan_instances', f))[0], vorgang = async id => (await plan()).state.tasks.find(t => t.id === id);
const liste = async (art, neu) => { const d = (await lies('office_projektdokumente', { ...f, art }))[0]; return d?.id || neu && muss(await sbA.from('office_projektdokumente').insert({ project_id: projekt.id, art, owner_id: A, meta: {} }).select('id'))[0].id; };
const zeilen = async art => { const d = await liste(art); return d ? lies('office_projektdokument_zeilen', { dokument_id: d }) : []; };
const datei = async (sb, wer, name) => muss(await sb.from('minds_work_files').insert({ user_id: wer, project_id: projekt.id, name, size_bytes: 10, storage_path: wer + '/' + projekt.id + '/' + crypto.randomUUID() + '/' + name }).select('id'))[0].id;
const karte = async code => (await lies('isabella_tasks', f)).find(t => t.metadata?.office_planner?.task_code === code);
// Der Terminplan ist festgelegt; der Vorgang, zu dem etwas gehört, ist einer des Musters.
const muster = async (text, wer = '') => { const t = (await plan()).state.tasks.find(q => text.test(q.name) && (!wer || q.owner === wer) && q.status !== 'Abgeschlossen'); assert.ok(t, 'kein Vorgang für ' + text); return { plan: (await plan()).id, vorgang: t.id }; };

await pruefe('Ausgeben: das Team bereitet vor, die Projektleitung gibt aus; alle Register in einem Zug, danach fest', async () => {
  const nummerVon = z => K.plannummer(z, K.planschluessel({}, projekt.number)), pl = await zeilen('planliste'), eg = pl.find(z => /Erdgeschoss/.test(z.daten.titel)), pdf = await datei(sbC, C, 'EG_VA01.pdf'), dwg = await datei(sbC, C, 'EG_VA01.dwg'), bericht = await datei(sbC, C, 'Bericht.pdf');
  const plaene = [{ id: 'p1', datei_id: pdf, name: 'EG_VA01.pdf', nummer: nummerVon(eg.daten), titel: eg.daten.titel, index: 'VA01', datum: '2027-02-03', massstab: '1:100', format: 'A1', zeile: eg.id, austausch: [{ datei_id: dwg, name: 'EG_VA01.dwg' }] },
    { id: 'p2', name: 'Akustik.pdf', titel: 'Akustik im Saal', index: 'VA01', datum: '2027-02-03' }], unterlagen = [{ id: 'u1', datei_id: bericht, name: 'Bericht.pdf', titel: 'Bericht' }];
  const empfaenger = [{ name: 'Familie Muster', rolle: 'auftraggeber' }, { name: 'Tragwerk', rolle: 'fachplaner', disziplin: 'TWP' }], termin = await muster(/Arbeitsstand 01.*(übergeben|vorlegen|ausgeben|versenden)|Planpaket.*01/i), kr = await karte('L3.A2.AUS'), geplant = (await zeilen('ausgaben')).find(z => /Arbeitsstand 01/.test(z.daten.anlass)), wieviele = (await zeilen('ausgaben')).length; assert.ok(kr && geplant, 'der Projektbeginn hat Karte und Zeile angelegt');
  const a = muss(await sbC.from('office_ausgaben').insert({ project_id: projekt.id, titel: 'Arbeitsstand 01', zeile_id: geplant.id, status: 'entwurf', datum: '2027-02-03', inhalt: { plaene, unterlagen }, empfaenger }).select('id'))[0];
  const punkte = Aus.belege(kr, { titel: 'Arbeitsstand 01', datum: '2027-02-03', plaene, unterlagen, fehlt: [], empfaenger, kreis: empfaenger, text: '', fristen: {}, pages: {}, zeilen: pl }); assert.ok(punkte.length > 1);
  const p = Aus.register({ titel: 'Arbeitsstand 01', datum: '2027-02-03', plaene, unterlagen, empfaenger, versandweg: 'E-Mail', phaseText: 'Entwurfsplanung', pages: { bauherr: true }, termin, punkte }, { nummerVon, zeilen: pl });
  const nein = await sbC.rpc('office_ausgabe_ausgeben', { p_ausgabe: a.id, p }); assert.equal(nein.error?.code, '42501'); assert.match(nein.error.message, /Projektleitung/);
  const n = muss(await sbA.rpc('office_ausgabe_ausgeben', { p_ausgabe: a.id, p }));
  const da = (await lies('office_ausgaben', { id: a.id }))[0]; assert.equal(da.status, 'ausgegeben'); assert.equal(da.ausgegeben_von, A); assert.equal(da.nachweis.termin, 'abgeschlossen'); assert.equal(da.nachweis.planliste_geaendert, 1); assert.equal(da.nachweis.planliste_neu, 1); assert.ok(n);
  const nach = await zeilen('planliste'), z = nach.find(q => q.id === eg.id).daten; assert.deepEqual([z.index, z.indexdatum, z['a' + geplant.nr]], ['VA01', '2027-02-03', 'VA01']); assert.equal(nach.length, pl.length + 1); assert.ok(nach.some(q => q.daten.titel === 'Akustik im Saal' && q.daten.index === 'VA01'));
  const reihe = await zeilen('ausgaben'); assert.equal(reihe.length, wieviele, 'die geplante Zeile, keine zweite'); assert.deepEqual([reihe.find(q => q.id === geplant.id).daten].map(d => [d.datum, d.empfaenger, d.versandweg]), [['2027-02-03', 'Familie Muster, Tragwerk', 'E-Mail']]); assert.equal((await vorgang(termin.vorgang)).status, 'Abgeschlossen');
  const c = (await karte('L3.A2.AUS')).checklist; for (const q of punkte) assert.equal(c.find(x => x.id === q.id).beleg, q.beleg);
  // Was hinausgegangen ist, bleibt: die Ausgabe, ihre Dateien und auch die Austauschdatei neben dem Plan.
  assert.ok((await sbA.from('office_ausgaben').update({ titel: 'Anders' }).eq('id', a.id).select('id')).error); assert.match((await sbA.rpc('office_ausgabe_ausgeben', { p_ausgabe: a.id, p })).error.message, /schon ausgegeben/);
  for (const d of [pdf, dwg, bericht]) { await sbC.from('minds_work_files').delete().eq('id', d).select('id'); assert.equal((await lies('minds_work_files', { id: d })).length, 1, 'eine ausgegebene Datei lässt sich nicht löschen'); }
  assert.equal((await lies('office_ausgaben', f, sbB)).length, 0); assert.ok((await sbB.rpc('office_ausgabe_ausgeben', { p_ausgabe: a.id, p })).error);
});

await pruefe('Ausgeben scheitert: es steht nirgends etwas, und der Entwurf bleibt', async () => {
  const pl = await zeilen('planliste'), vor = [pl.length, (await zeilen('ausgaben')).length], a = muss(await sbA.from('office_ausgaben').insert({ project_id: projekt.id, titel: 'Vorabzug 02', status: 'entwurf', inhalt: { plaene: [], unterlagen: [] }, empfaenger: [] }).select('id'))[0];
  const r = await sbA.rpc('office_ausgabe_ausgeben', { p_ausgabe: a.id, p: { datum: '2027-03-03', ausgabe: { datum: '2027-03-03', anlass: 'Vorabzug 02' }, planliste: [{ zeile: crypto.randomUUID(), daten: { index: 'VA02' } }], termin: null, punkte: [], pages: null } });
  assert.match(r.error.message, /neu laden/); assert.deepEqual([(await zeilen('planliste')).length, (await zeilen('ausgaben')).length], vor); assert.equal((await lies('office_ausgaben', { id: a.id }))[0].status, 'entwurf'); muss(await sbA.from('office_ausgaben').delete().eq('id', a.id).select('id'));
});

await pruefe('Eintragen: das Team trägt ein, was kam: Liste, Terminplan, Frage, Prüfpunkt, Aufgabe', async () => {
  const fl = await liste('fragenliste', true), frage = muss(await sbA.from('office_projektdokument_zeilen').insert({ dokument_id: fl, daten: { disziplin: 'TWP', frage: 'Welche Spannweite geht ohne Stütze?', status: 'offen' }, created_by: A }).select('id'))[0].id, d = await datei(sbC, C, 'TWP_EG_a.pdf'), termin = await muster(/Arbeitsstand 01/i, 'TWP');
  const e = muss(await sbC.from('office_eingaenge').insert({ project_id: projekt.id, titel: 'Tragwerk · Arbeitsstand 01', datum: '2027-02-10', disziplin: 'TWP', stand: 'arbeitsstand', von: { name: 'Jana Muster', buero: 'Ingenieure Muster' }, inhalt: { plaene: [{ id: 'e1', datei_id: d, name: 'TWP_EG_a.pdf', titel: 'Positionsplan EG', index: 'a' }], unterlagen: [], fehlt: [] } }).select('id'))[0];
  const p = Ein.register({ disziplin: 'TWP', stand: 'arbeitsstand', datum: '2027-02-10', von: { buero: 'Ingenieure Muster' }, plaene: [{ titel: 'Positionsplan EG', index: 'a' }], unterlagen: [], fehlt: [], alles: true, zeile: null, vorgang: { plan: { id: termin.plan }, vorgang: { id: termin.vorgang, status: 'Offen' } }, beantwortet: [{ id: frage, antwort: 'Bis 7,5 m.' }], aufgabe: { titel: 'Tragwerk prüfen', notiz: '', bis: '2027-02-15', wer: C }, punkte: [] });
  assert.ok((await sbB.rpc('office_eingang_eintragen', { p_eingang: e.id, p })).error, 'wer nicht im Team ist, trägt nichts ein'); muss(await sbC.rpc('office_eingang_eintragen', { p_eingang: e.id, p }));
  const da = (await lies('office_eingaenge', { id: e.id }))[0]; assert.equal(da.status, 'eingegangen'); assert.equal(da.eingetragen_von, C); const z = (await zeilen('eingang')).find(q => q.daten.disziplin === 'TWP').daten; assert.deepEqual([z.eingang01, z.index01, z.buero, z.vollstaendig], ['2027-02-10', 'a', 'Ingenieure Muster', 'ja']);
  const q = (await zeilen('fragenliste')).find(x => x.id === frage).daten; assert.deepEqual([q.status, q.antwort], ['beantwortet', 'Bis 7,5 m.']); assert.equal((await vorgang(termin.vorgang)).status, 'Abgeschlossen'); const t = (await lies('isabella_tasks', f)).filter(x => x.title === 'Tragwerk prüfen'); assert.equal(t.length, 1); assert.equal(String(t[0].due_date).slice(0, 10), '2027-02-15');
  assert.match((await sbC.rpc('office_eingang_eintragen', { p_eingang: e.id, p })).error.message, /schon/); assert.equal((await lies('office_eingaenge', f, sbB)).length, 0);
});

await pruefe('Festhalten: entschieden ist erst, was die Projektleitung festhält; die Mitschrift verschwindet', async () => {
  const el = await liste('entscheidungsliste', true), neu = async daten => muss(await sbA.from('office_projektdokument_zeilen').insert({ dokument_id: el, daten, created_by: A }).select('id'))[0].id, fassade = await neu({ thema: 'Fassade', frage: 'Welches Material?', status: 'vorgelegt', bis: 'M05', optionen: [{ id: 'A', text: 'Lärche' }, { id: 'B', text: 'Putz' }] }), heizung = await neu({ thema: 'Heizung', frage: 'Sole oder Luft?', status: 'vorgelegt', optionen: [{ id: 'A', text: 'Sole' }, { id: 'B', text: 'Luft' }] });
  const termin = await muster(/Entscheidungsbesprechung|Besprechung.*Auftraggeber/i), mit = [{ name: 'Familie Muster', rolle: 'auftraggeber' }], punkte = [{ id: 'e:' + fassade, art: 'entscheidung', titel: 'Fassade', optionen: [{ id: 'A', text: 'Lärche' }, { id: 'B', text: 'Putz' }], erg: { status: 'entschieden', option: 'A', text: '' } }, { id: 'e:' + heizung, art: 'entscheidung', titel: 'Heizung', optionen: [{ id: 'A', text: 'Sole' }], erg: { status: 'vertagt', text: 'Erst beraten lassen.', bis: '2027-03-10' } }], dazu = [{ id: 'n1', art: 'klaerung', titel: 'Größe des Technikraums', text: '', disziplin: 'HLS' }, { id: 'n2', art: 'entscheidung', titel: 'Außentreppe', text: 'Stahl oder Beton?' }, { id: 'n3', art: 'aufgabe', titel: 'Angebot Lärche einholen', text: '', wer: 'Cem', bis: '2027-03-05' }];
  const b = muss(await sbC.from('office_besprechungen').insert({ project_id: projekt.id, titel: 'Entscheidungsbesprechung', datum: '2027-02-24', mit, vorgang: termin, punkte, neu: dazu, notizen: 'la fachada en alerce', optionen: {} }).select('id'))[0], p = { ...Be.register({ titel: 'Entscheidungsbesprechung', datum: '2027-02-24', mit, vorgang: termin, punkte, neu: dazu }, { team: [{ id: C, name: 'Cem' }], zeilen: new Map(), karten: [] }), protokoll: null };
  const nein = await sbC.rpc('office_besprechung_festhalten', { p_besprechung: b.id, p }); assert.equal(nein.error?.code, '42501'); assert.equal((await zeilen('entscheidungsliste')).find(z => z.id === fassade).daten.status, 'vorgelegt', 'abgewiesen heißt: nichts geschrieben');
  muss(await sbA.rpc('office_besprechung_festhalten', { p_besprechung: b.id, p })); const da = (await lies('office_besprechungen', { id: b.id }))[0]; assert.equal(da.status, 'festgehalten'); assert.equal(da.notizen, '');
  const e = await zeilen('entscheidungsliste'); assert.deepEqual([fassade, heizung].map(id => { const d = e.find(z => z.id === id).daten; return [d.status, d.entscheidung || d.bis, d.entscheider || '']; }), [['entschieden', 'A: Lärche', 'Familie Muster'], ['vertagt', '2027-03-10', '']]); assert.ok(e.some(z => z.daten.thema === 'Außentreppe' && z.daten.status === 'vorbereitet'));
  assert.ok((await zeilen('klaerungsliste')).some(z => /Technikraum/.test(z.daten.sachverhalt))); assert.equal((await lies('isabella_tasks', f)).filter(t => t.title === 'Angebot Lärche einholen').length, 1); assert.equal((await vorgang(termin.vorgang)).status, 'Abgeschlossen'); assert.equal((await lies('office_besprechungen', f, sbB)).length, 0);
});
console.log(zahl + ' geprüft');
