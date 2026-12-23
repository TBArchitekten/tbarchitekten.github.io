// Projektbeginn im erfundenen Office (22.12.2026): «Projekt einrichten» mit echten Sitzungen gegen das echte Schema, für LPH 1
// und 2, LPH 3 und LPH 5. Läuft nur im CI nach tests/local/office-werkzeug-lesen.local.mjs (dieselben erfundenen Personen:
// A Projektleitung, B Mitglied ohne Bezug, C Mitglied). Geprüft wird, dass alles entsteht, was die Vorschau verspricht, dass ein
// zweiter Lauf nichts doppelt anlegt und dass niemand außerhalb des Teams die Angaben liest.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { umgebung, sitzung } from './rest-client.mjs';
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
await pruefe('Vergebene Projektnummer: klar gesagt, nichts entsteht', async () => {
  const r = await E.einrichten({ sb: sbA, ich: A, projekt: { nummer: '9911', name: 'Noch einmal' }, leitung: A, team: [A], angaben: {}, vorlagen, bib: null, heute: '2027-01-20' }, m);
  assert.match(r.abbruch, /bereits vergeben/); assert.equal(r.schritte.length, 1);
});
console.log(zahl + ' geprüft');
