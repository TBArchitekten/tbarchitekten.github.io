// Projektbeginn im erfundenen Office (22.12.2026): «Projekt einrichten» mit echten Sitzungen gegen das echte Schema, für LPH 1
// und 2, LPH 3 und LPH 5. Läuft nur im CI nach tests/local/office-werkzeug-lesen.local.mjs (dieselben erfundenen Personen:
// A Projektleitung, B Mitglied ohne Bezug, C Mitglied). Geprüft wird, dass alles entsteht, was die Vorschau verspricht, dass ein
// zweiter Lauf nichts doppelt anlegt und dass niemand außerhalb des Teams die Angaben liest.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { umgebung, sitzung } from './rest-client.mjs';
import { ownTasks, ownTaskIds } from '../../supabase/functions/_shared/own-tasks.mjs';
const require = createRequire(import.meta.url), env = umgebung(), wurzel = new URL('../../', import.meta.url);
const A = 'a1000000-0000-4000-8000-0000000000a1', B = 'b1000000-0000-4000-8000-0000000000b1', C = 'c1000000-0000-4000-8000-0000000000c1';
const core = require('../../office-core.js'), An = require('../../projektangaben-kern.js'), E = require('../../projektbeginn-einrichten.js'), K = require('../../projektdokumente-kern.js'), V = require('../../projektdokumente-vorlagen.js');
const Bib = require('../../app/planner-bibliothek.js'), Sync = require('../../app/planner-terminplan-sync.js'), Netz = require('../../shared/netz.js');
// Der Dialog des Planners schreibt die Karten; hier läuft er ohne Seite.
function planner(sb) {
  const window = { TBAPlannerBibliothek: Bib, TBAPlannerTerminplanSync: Sync, TBA_NETZ: Netz, MINDS_SUPABASE: sb };
  const c = vm.createContext({ window, document: { currentScript: { src: 'http://localhost/app/x.js' }, querySelector: () => null, querySelectorAll: () => [] }, location: { href: 'http://localhost/app/' }, URL, Date, console, setTimeout, clearTimeout });
  vm.runInContext(fs.readFileSync(new URL('app/planner-bibliothek-dialog.js', wurzel), 'utf8'), c);
  return window.TBA_PLANNER_BIBLIOTHEK;
}
const sbA = sitzung(env, A), m = { core, A: An, K, B: Bib, V, P: planner(sbA) };
const lies = async (sb, t, f = {}) => { let q = sb.from(t).select('*'); for (const [k, v] of Object.entries(f)) q = q.eq(k, v); const r = await q.limit(1000); assert.equal(r.error, null, JSON.stringify(r.error)); return r.data; };
const vorlagen = await lies(sbA, 'office_terminplan_templates', { is_active: true });
let zahl = 0;
const pruefe = async (name, f) => { try { await f(); zahl++; console.log('ok · ' + name); } catch (e) { console.error('FEHLER · ' + name + '\n' + String(e?.message || e).slice(0, 1800)); process.exitCode = 1; } };

/* Eine brüchige Leitung (23.12.2026): Jede vierte Schreibanfrage reißt ab, abwechselnd bevor und nachdem sie angekommen ist. Mit
   shared/netz.js steht danach dasselbe da wie ohne Abriss, und niemand muss etwas noch einmal drücken. */
let schreibt = 0, abgerissen = 0;
const bruechig = async (u, o = {}) => { if (/POST|PATCH|DELETE/.test(o.method || '') && ++schreibt % 4 === 0) { if (++abgerissen % 2 === 0) await fetch(u, o); throw new TypeError('fetch failed'); } return fetch(u, o); };
const sbN = Netz.kennungen(sitzung(env, A, { hole: Netz.mach(bruechig, { warte: async () => {} }) })), mN = { ...m, P: planner(sbN) }, sauber = {};

for (const [phase, nummer, datei, karten, plaene, netzWeg] of [['LPH2', '9911', 'lph2-v0.1', 30, 14], ['LPH3', '9912', 'lph3-v0.3', 45, 18], ['LPH5', '9913', 'lph5-v0.1', 40, 21], ['LPH3', '9914', 'lph3-v0.3', 45, 18, true]]) {
  await pruefe('Projekt einrichten · ' + phase + (netzWeg ? ' über eine brüchige Leitung' : ''), async () => {
    const bib = JSON.parse(fs.readFileSync(new URL('app/data/muster-planner-' + datei + '.json', wurzel), 'utf8'));
    const angaben = { auftraggeber: { wert: { art: 'privat', name: 'Familie Muster' }, stand: 'angegeben' }, phase: { wert: { beginn: phase }, stand: 'angegeben' }, termine: { wert: { start: '2027-02-01', ...(phase === 'LPH2' ? { zugesagt: '2027-04-02' } : {}) }, stand: 'angegeben' },
      kostenvorgabe: { wert: { betrag: 1200000 }, stand: 'angenommen' }, leitidee: { wert: { satz: 'Ein Hof in der Mitte.' }, stand: 'angegeben' } };
    const lauf = projekt => E.einrichten({ sb: netzWeg ? sbN : sbA, ich: A, projekt, leitung: A, team: [A, C], angaben, vorlagen, bib, dateien: projekt.id ? [] : [{ file: new File(['Vertrag'], 'Vertrag.pdf', { type: 'application/pdf' }), ordner: 'auftrag' }], heute: '2027-01-20' }, netzWeg ? mN : m);
    const r = await lauf({ nummer, name: 'Testhaus ' + phase });
    assert.deepEqual(r.schritte.filter(s => s.stand === 'fehler').map(s => s.titel + ': ' + s.text), []);
    const f = { project_id: r.projekt.id }, zaehle = async () => ({ karten: (await lies(sbA, 'isabella_tasks', f)).length, buckets: (await lies(sbA, 'minds_work_buckets', f)).length, ordner: (await lies(sbA, 'minds_work_folders', f)).length, angaben: (await lies(sbA, 'office_projekt_angaben', f)).length,
      fragen: (await lies(sbA, 'office_projekt_fragen', f)).length, plaene: (await lies(sbA, 'office_terminplan_instances', f)).length, dateien: (await lies(sbA, 'minds_work_files', f)).length, team: (await lies(sbA, 'office_project_members', f)).length, listen: (await lies(sbA, 'office_projektdokumente', f)).length, reiter: (await lies(sbA, 'office_project_abschnitte', f)).length, zustaendig: (await lies(sbA, 'minds_work_task_assignees', f)).length });
    const eins = await zaehle(); if (netzWeg) { assert.ok(abgerissen > 5, 'abgerissen: ' + abgerissen); assert.deepEqual(eins, sauber[phase], 'dasselbe wie ohne Abriss'); } else sauber[phase] = eins;
    assert.equal(eins.karten, karten); assert.equal(eins.ordner, 9); assert.equal(eins.plaene, 1); assert.equal(eins.dateien, 1); assert.ok(eins.team >= 2);
    const listen = await lies(sbA, 'office_projektdokumente', f), liste = listen.find(d => d.art === 'planliste');
    assert.equal((await lies(sbA, 'office_projektdokument_zeilen', { dokument_id: liste.id })).length, plaene);
    const [datei1] = await lies(sbA, 'minds_work_files', f), ordner = (await lies(sbA, 'minds_work_folders', f)).find(o => o.id === datei1.folder_id);
    assert.equal(ordner.name, '01 Auftrag und Vertrag');
    if (phase === 'LPH2') assert.equal((await lies(sbA, 'office_terminplan_instances', f))[0].state.tasks.find(t => t.id === 'm06').start, '2027-04-02');
    // Die Karten der Projektleitung sind ihr zugewiesen.
    assert.ok((await lies(sbA, 'minds_work_task_assignees', f)).length > 3);
    const zwei = await lauf({ id: r.projekt.id, nummer, name: 'Testhaus ' + phase });
    assert.deepEqual(zwei.schritte.filter(s => s.stand === 'fehler').map(s => s.titel + ': ' + s.text), []);
    assert.deepEqual(await zaehle(), eins, 'der zweite Lauf legt nichts doppelt an');
    // C ist im Team und liest die Angaben, B nicht.
    assert.equal((await lies(sitzung(env, C), 'office_projekt_angaben', f)).length, eins.angaben); assert.equal((await lies(sitzung(env, B), 'office_projekt_angaben', f)).length, 0);
    assert.equal((await lies(sitzung(env, B), 'office_projekt_fragen', f)).length, 0);
  });
}
/* Die Karten folgen dem Terminplan (30.12.2026): Die Datenbank bewegt sie (private.office_karten_folgen), der Planner rechnet mit
   app/planner-terminplan-sync.js. Beide müssen dasselbe sagen, für echte Karten und echte Pläne, auch wenn sich alles zugleich verschiebt. */
for (const nummer of ['9911', '9912', '9913']) await pruefe('Der Terminplan verschiebt sich · ' + nummer + ': wer seine Frist trug, folgt; wer eine eigene hat, bleibt', async () => {
  const [p] = await lies(sbA, 'office_projects', { number: nummer }), f = { project_id: p.id }, [plan] = await lies(sbA, 'office_terminplan_instances', f), klon = x => JSON.parse(JSON.stringify(x));
  const karten = async () => (await lies(sbA, 'isabella_tasks', f)).filter(k => Sync.linkOf(k)?.instance_id === plan.id).sort((a, b) => a.id < b.id ? -1 : 1), psp = k => k.metadata.office_planner.terminplan_psp || '';
  const schreibe = async (t, id, v) => { const r = await sbA.from(t).update(v).eq('id', id).select('id'); assert.equal(r.error, null, JSON.stringify(r.error)); assert.equal(r.data.length, 1); };
  let z = 7; const wuerfel = n => (z = (z * 48271) % 2147483647) % n, plus = (tag, n) => new Date(Date.parse(tag + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  const anfang = await karten(); assert.ok(anfang.length > 20, 'verknüpfte Karten: ' + anfang.length); assert.deepEqual(Sync.plan(anfang, plan).changes, [], 'so, wie sie angelegt sind, stimmen sie');
  const hand = anfang.filter((k, i) => !k.completed_at && k.due_date && i % 7 === 3).map(k => k.id); assert.ok(hand.length > 2);
  // Weit genug weg, dass der verschobene Terminplan die eigene Frist nicht zufällig trifft
  for (const k of anfang.filter(k => hand.includes(k.id))) await schreibe('isabella_tasks', k.id, { due_date: plus(k.due_date, 400) });
  const vor = await karten(), neu = klon(plan.state), frei = new Set(anfang.flatMap(k => Sync.linkOf(k).executes || []));
  for (const t of neu.tasks) { const n = wuerfel(40) - 12, laenge = t.type === 'milestone' ? 0 : wuerfel(6); t.start = plus(t.start, n); t.end = plus(t.end, n + laenge); }
  neu.tasks.splice(neu.tasks.findIndex(t => frei.has(t.id)), 1); neu.tasks.push(...neu.tasks.splice(2, 1));   // ein Vorgang entfällt, einer rückt ans Ende seiner Gruppe
  await schreibe('office_terminplan_instances', plan.id, { state: neu });
  const nach = await karten(), pA = Sync.pspMap(plan.state), pN = Sync.pspMap(neu); let gefolgt = 0;
  for (const [i, k] of vor.entries()) {
    const l = Sync.linkOf(k), a = Sync.target(l, plan.state, pA), n = Sync.target(l, neu, pN), ganz = !a.missing.length && !n.missing.length && !k.completed_at, folgt = ganz && !!a.due_date && !!n.due_date && k.due_date === a.due_date;
    let start = folgt && n.start_date && (k.start_date || null) === (a.start_date || null) ? n.start_date : k.start_date || null; const frist = folgt ? n.due_date : k.due_date || null; if (folgt && start && start > frist) start = frist;
    assert.deepEqual([nach[i].start_date || null, nach[i].due_date || null, psp(nach[i])], [start, frist, ganz && n.terminplan_psp && psp(k) === a.terminplan_psp ? n.terminplan_psp : psp(k)], k.title); if (frist !== k.due_date) gefolgt++;
  }
  assert.ok(gefolgt > 10, 'gefolgt: ' + gefolgt); const s = Sync.plan(nach, { id: plan.id, state: neu }); assert.ok(s.missing.length > 0);
  assert.deepEqual(s.changes.filter(c => c.frist).map(c => c.id).sort(), hand.filter(id => !s.missing.some(m => m.id === id)).sort(), 'einen Unterschied zeigt der Planner nur noch bei denen, die jemand geändert hat');
  const e = (await lies(sbA, 'office_projekt_ereignisse', { ...f, bereich: 'planner', art: 'geaendert' })).filter(x => x.ref_id === plan.id); assert.equal(e.length, 1, 'ein Ereignis für alle'); assert.match(e[0].titel, /^Karten nach dem Terminplan LPH \d$/);
  // Zurück im Plan heißt zurück an den Karten.
  await schreibe('office_terminplan_instances', plan.id, { state: plan.state }); for (const k of anfang.filter(k => hand.includes(k.id))) await schreibe('isabella_tasks', k.id, { due_date: k.due_date });
  const ende = await karten(), bild = k => [k.id, k.start_date, k.due_date, k.metadata]; assert.deepEqual(ende.map(bild), anfang.map(bild));
});
await pruefe('Vergebene Projektnummer: klar gesagt, nichts entsteht', async () => {
  const r = await E.einrichten({ sb: sbA, ich: A, projekt: { nummer: '9911', name: 'Noch einmal' }, leitung: A, team: [A], angaben: {}, vorlagen, bib: null, heute: '2027-01-20' }, m);
  assert.match(r.abbruch, /bereits vergeben/); assert.equal(r.schritte.length, 1);
});
// Wovon die Assistentin mit wem spricht (23.12.2026): die Regel von «Heute», gefragt an der echten REST-Schnittstelle, mit eigener Sitzung
// (Gespräch) und mit dem Dienst (Hinweise im Hintergrund). Die Beziehung steht mit Namen da, denn zwischen Karte und Person gibt es zwei.
await pruefe('Eigene Aufgaben: die zugewiesenen und die selbst angelegten ohne Zuständige, für jede Person', async () => {
  const [p] = await lies(sbA, 'office_projects', { number: '9912' }), karten = await lies(sbA, 'isabella_tasks', { project_id: p.id }), sbC = sitzung(env, C);
  const frei = karten.filter(k => k.user_id === A), meine = async (sb, wer) => { const r = await ownTasks(sb, wer, { multi_user: true }, 'id,user_id,title,due_date,project_id', q => q.is('completed_at', null).is('archived_at', null).order('due_date', { ascending: true, nullsFirst: false }), 500); assert.equal(r.error, null, JSON.stringify(r.error)); return r.data; };
  const zugewiesen = async () => { const je = new Map(); for (const z of await lies(sbA, 'minds_work_task_assignees')) je.set(z.task_id, [...(je.get(z.task_id) || []), z.person_id]); return je; };
  const vorher = await zugewiesen(), offen = frei.find(k => !vorher.has(k.id)); assert.ok(offen, 'eine Karte ohne Zuständige');
  const g = await sbA.from('minds_work_task_assignees').insert({ task_id: offen.id, person_id: C, project_id: p.id }); assert.equal(g.error, null, JSON.stringify(g.error));
  const je = await zugewiesen(), soll = wer => k => je.has(k.id) ? je.get(k.id).includes(wer) : k.user_id === wer, alle = (await lies(sbA, 'isabella_tasks')).filter(k => !k.completed_at && !k.archived_at), ids = l => l.map(k => k.id).sort();
  const vonA = await meine(sbA, A), vonC = await meine(sbC, C);
  assert.deepEqual(ids(vonA), ids(alle.filter(soll(A)))); assert.ok(!ids(vonA).includes(offen.id), 'wer sie anlegt und weitergibt, bekommt sie nicht mehr'); assert.ok(ids(vonC).includes(offen.id), 'wer zuständig ist, bekommt sie');
  assert.ok(vonC.every(k => je.get(k.id)?.includes(C) || (!je.has(k.id) && k.user_id === C))); assert.equal((await meine(sitzung(env, B), B)).filter(k => k.project_id === p.id).length, 0);
  assert.equal('team' in vonA[0], false); assert.deepEqual(vonA.map(k => k.due_date || '9999'), vonA.map(k => k.due_date || '9999').sort(), 'die nächsten zuerst');
  assert.deepEqual([...(await ownTaskIds(sbC, C, karten.slice(0, 60)))].sort(), ids(karten.slice(0, 60).filter(soll(C))));
  const dienst = sitzung(env, 'dienst'); assert.deepEqual(ids(await meine(dienst, C)), ids(vonC)); assert.deepEqual(ids(await meine(dienst, A)), ids(vonA));
});
console.log(zahl + ' geprüft');
