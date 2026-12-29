// Der Assistent liest die Werkzeuge eines Projekts (20.12.2026, Lücke 2 der Systemkarte). Geprüft mit einer erfundenen
// Datenbank im Speicher (was die Person sehen darf, entscheidet im Office die RLS; hier liegt nur, was sie sieht) und den
// echten Rechenkernen von Kostenberechnung und Kostenvergleich. Erfundene Projekte, Bieter und Beträge; nichts ruft
// Produktion auf.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import * as W from '../supabase/functions/_office/werkzeug-lesen.mjs';
import { fassungVon } from '../supabase/functions/_office/entscheidung-fassung.mjs';
import {toContext as kostenKontext} from '../supabase/functions/office-kosten-ai/core.mjs';
import {toContext as vergleichKontext} from '../supabase/functions/office-kostenvergleich-ai/core.mjs';

const require = createRequire(import.meta.url);
const R = require('../supabase/functions/office-kosten-ai/kosten-rechnen.js'), KS = require('../kosten-stand.js');
const K = require('../supabase/functions/office-kostenvergleich-ai/kostenvergleich-kern.js');
const L = require('../supabase/functions/office-werkzeug-lesen/lv-kern.js');
const PS = require('../supabase/functions/office-werkzeug-lesen/preisspiegel-kern.js');
const AF = require('../supabase/functions/office-werkzeug-lesen/anforderungen-kern.js');
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const P = '11111111-1111-4111-8111-111111111111';

function fakeSb(db) {
  const anfragen = [];
  const from = table => {
    const f = []; let einzeln = false, grenze = null, ord = null, bereich = null;
    const q = {
      select() { return q; }, eq(k, v) { f.push(r => String(r[k]) === String(v)); return q; }, neq(k, v) { f.push(r => String(r[k]) !== String(v)); return q; },
      in(k, v) { f.push(r => v.map(String).includes(String(r[k]))); return q; }, is(k, v) { f.push(r => (r[k] ?? null) === v); return q; }, order(k, o = {}) { ord = [k, o.ascending !== false]; return q; },
      limit(n) { grenze = n; return q; }, range(a, b) { bereich = [a, b]; return q; }, maybeSingle() { einzeln = true; return q; },
      then(ok, bad) {
        anfragen.push(table);
        let t = (db[table] || []).filter(r => f.every(x => x(r)));
        if (ord) t = [...t].sort((a, b) => (String(a[ord[0]]) < String(b[ord[0]]) ? -1 : 1) * (ord[1] ? 1 : -1));
        if (bereich) t = t.slice(bereich[0], bereich[1] + 1); if (grenze != null) t = t.slice(0, grenze);
        return Promise.resolve({ data: einzeln ? (t[0] ?? null) : t, error: null }).then(ok, bad);
      }
    };
    return q;
  };
  return { from, anfragen };
}
const PROJEKTE = [{ id: P, number: 'T-01', name: 'Testhaus', status: 'aktiv' }, { id: '22222222-2222-4222-8222-222222222222', number: 'T-02', name: 'Testhaus Nord', status: 'aktiv' },
  { id: '33333333-3333-4333-8333-333333333333', number: 'T-03', name: 'Villa Nord', status: 'aktiv' }, { id: '44444444-4444-4444-8444-444444444444', number: 'T-04', name: 'Altbau', status: 'archiviert' }];
const deps = { P: PS, R, K, L, AF, kostenKontext, vergleichKontext };

test('Werkzeug und Projekt wie im Motor: unbekannt oder unklar wird nie geraten, nur aktive Projekte', async () => {
  const sb = fakeSb({ office_projects: PROJEKTE });
  assert.equal((await W.werkzeugLesen(sb, { werkzeug: 'gehalt', project: 'T-01' }, deps)).status, 'werkzeug_unbekannt');
  assert.equal((await W.werkzeugLesen(sb, { werkzeug: 'vergabe', project: '' }, deps)).status, 'project_required');
  const zwei = await W.werkzeugLesen(sb, { werkzeug: 'vergabe', project: 'Nord' }, deps);
  assert.equal(zwei.status, 'project_ambiguous');
  assert.deepEqual(zwei.kandidaten.slice(0, 2), ['T-02 · Testhaus Nord', 'T-03 · Villa Nord'], 'Kandidaten zum Nachfragen');
  const teil = await W.werkzeugLesen(sb, { werkzeug: 'vergabe', project: 'Test' }, deps);
  assert.equal(teil.status, 'project_not_found', 'ein Wortteil wird nie gewählt, nur angeboten');
  assert.deepEqual(teil.kandidaten.slice(0, 2), ['T-01 · Testhaus', 'T-02 · Testhaus Nord']);
  assert.equal((await W.werkzeugLesen(sb, { werkzeug: 'vergabe', project: 'Testhaus' }, deps)).projekt, 'T-01 · Testhaus', 'der genaue Name gewinnt');
  assert.equal((await W.werkzeugLesen(sb, { werkzeug: 'vergabe', project: 't-01' }, deps)).status, 'keine_vergabe', 'die Nummer reicht');
  assert.equal((await W.werkzeugLesen(sb, { werkzeug: 'vergabe', project: 'Altbau' }, deps)).status, 'project_not_found', 'archivierte nicht');
});

test('Terminplan: alle Vorgänge mit PSP, Verantwortlichen und Vorgängern; Suche, Zeitfenster, nur offene, Grenze', async () => {
  const tasks = [
    { id: 'm00', group: 'g00', type: 'milestone', name: 'M00 · Start', start: '2027-01-04', end: '2027-01-04', status: 'Abgeschlossen', progress: 100, dependencies: [] },
    { id: 't010', group: 'g01', type: 'task', name: 'Ausführungspläne 1:50', owner: 'ARC', durationAT: 20, start: '2027-01-15', end: '2027-02-11', status: 'In Arbeit', progress: 40,
      critical: true, dependencies: [{ pred: 'm00', rel: 'EA', lagDays: 1 }] },
    { id: 't020', group: 'g02', type: 'task', name: 'TWP Schalplanung', owner: 'TWP', durationAT: 15, start: '2027-02-19', end: '2027-03-11', status: 'Nicht begonnen', progress: 0,
      dependencies: [{ pred: 't010', rel: 'EA', lagDays: 0 }] }];
  const db = { office_projects: PROJEKTE, office_terminplan_instances: [{ id: 'i1', project_id: P, phase: 'LPH5', is_archived: false, updated_at: '2026-12-16T18:30:00Z',
    state: { project: { name: 'Testhaus LPH 5', start: '2027-01-04', end: '2027-06-14', standDate: '2026-12-16', standLabel: 'Vorabzug 01' },
      groups: [{ id: 'g00', wbs: '00', name: 'Organisation' }, { id: 'g01', wbs: '01', name: 'Architektur' }, { id: 'g02', wbs: '02', name: 'Fachplanung' }], tasks } }] };
  const sb = fakeSb(db);
  const r = await W.werkzeugLesen(sb, { werkzeug: 'terminplan', project: 'T-01' }, deps);
  const plan = r.plaene[0];
  assert.equal(plan.vorgaenge_gesamt, 3);
  assert.deepEqual(plan.vorgaenge[1], { id: 't010', psp: '01', gruppe: 'Architektur', name: 'Ausführungspläne 1:50', art: 'Vorgang', start: '2027-01-15', ende: '2027-02-11',
    dauer_at: 20, status: 'In Arbeit', fortschritt: 40, verantwortlich: 'ARC', kritisch: true, vorgaenger: ['m00 EA +1 AT'] });
  assert.equal(plan.vorgaenge[0].art, 'Meilenstein');
  assert.deepEqual(plan.stand, { datum: '2026-12-16', name: 'Vorabzug 01' });
  const offen = await W.werkzeugLesen(sb, { werkzeug: 'terminplan', project: 'T-01', nur_offen: true }, deps);
  assert.deepEqual(offen.plaene[0].vorgaenge.map(v => v.id), ['t010', 't020']);
  const fenster = await W.werkzeugLesen(sb, { werkzeug: 'terminplan', project: 'T-01', von: '2027-02-15', bis: '2027-03-31' }, deps);
  assert.deepEqual(fenster.plaene[0].vorgaenge.map(v => v.id), ['t020']);
  const suche = await W.werkzeugLesen(sb, { werkzeug: 'terminplan', project: 'T-01', suche: 'twp' }, deps);
  assert.deepEqual(suche.plaene[0].vorgaenge.map(v => v.id), ['t020'], 'auch über die Verantwortlichen');
  assert.equal((await W.werkzeugLesen(sb, { werkzeug: 'terminplan', project: 'T-01', phase: 'LPH 3' }, deps)).status, 'phase_nicht_gefunden');
  assert.equal((await W.werkzeugLesen(sb, { werkzeug: 'terminplan', project: 'T-01', phase: '5' }, deps)).plaene.length, 1);
  const viele = W.terminplanVorgaenge({ phase: 'LPH5', state: { tasks: Array.from({ length: 30 }, (_, i) => ({ id: 't' + i, name: 'V' + i })) } }, { grenze: 20 });
  assert.equal(viele.vorgaenge.length, 20);
  assert.match(viele.hinweis, /enger suchen/);
  // Karten des Planners mit einer anderen Frist (29.12.2026): dieselbe Rechnung wie der Hinweis an der Karte; ohne Unterschied steht nichts da.
  const S = require('../supabase/functions/_office/planner-terminplan-sync.js'), karte = (id, due, executes, mehr = {}) => ({ id, project_id: P, title: 'Karte ' + id, start_date: null, due_date: due, archived_at: null, completed_at: null, office_planner: { terminplan: { instance_id: 'i1', executes: [executes], ...mehr } } });
  const mit = l => W.werkzeugLesen(fakeSb({ ...db, isabella_tasks: l }), { werkzeug: 'terminplan', project: 'T-01' }, { ...deps, S });
  const k = (await mit([karte('a', '2027-02-20', 't010'), karte('b', '2027-03-11', 't020'), karte('c', '2027-01-01', 't020', { eigen: { start_date: '2027-02-19', due_date: '2027-03-11' } }), { ...karte('d', '2027-01-01', 't020'), completed_at: '2027-01-01' }])).karten_mit_anderer_frist;
  assert.equal(k.anzahl, 1); assert.deepEqual(k.karten, ['Karte a: Karte 2027-02-20, Terminplan 2027-02-11 («Ausführungspläne 1:50»)']); assert.equal(k.bewusst_anders.length, 1); assert.match(k.hinweis, /So lassen/);
  assert.equal('karten_mit_anderer_frist' in await mit([karte('b', '2027-03-11', 't020')]), false); assert.equal('karten_mit_anderer_frist' in r, false);
  // Vergabeterminplan im Entwurf (20.12.2026): der Assistent sieht, dass seine Termine noch keine Fristen sind.
  const entwurf = W.terminplanVorgaenge({ phase: 'LPH6', state: { project: { name: 'Vergabeterminplan', planArt: 'vergabeterminplan', entwurf: true, standLabel: 'Entwurf' },
    tasks: [{ id: 'm1', name: 'Auftrag', type: 'milestone', start: '2027-05-03', end: '2027-05-03' }] } });
  assert.equal(entwurf.art, 'Vergabeterminplan');
  assert.equal(entwurf.entwurf, true);
  assert.match(entwurf.hinweis, /noch keine Fristen/);
  const frei = W.terminplanVorgaenge({ phase: 'LPH6', state: { project: { planArt: 'vergabeterminplan', entwurf: false, standLabel: 'Freigegeben' }, tasks: [] } });
  assert.equal(frei.entwurf, undefined);
  assert.equal(frei.hinweis, undefined);
});

const kbStand = (extra = {}) => ({ schema: R.SCHEMA, ustProzent: '19', kostenstand: '2026-Q4', indizes: [], regionalfaktor: { wert: '' }, zuschlag: { wert: '' },
  katalog: [{ kg: '300', titel: 'Bauwerk – Baukonstruktionen' }, { kg: '330', titel: 'Außenwände' }, { kg: '331', titel: 'Tragende Außenwände' }, { kg: '335', titel: 'Außenwandbekleidungen außen' },
    { kg: '400', titel: 'Bauwerk – Technische Anlagen' }, { kg: '410', titel: 'Abwasser, Wasser, Gas' }],
  positionen: [{ id: 'p1', kg: '331', titel: 'Wand KS 17,5', modus: 'menge', menge: '100', einheit: 'm²', mengenquelle: { art: 'manuell' }, kennwert: { art: 'angebot', wert: '90', fundstelle: 'Angebot A' } },
    { id: 'p2', kg: '335', titel: 'WDVS', modus: 'menge', menge: '120', einheit: 'm²', mengenquelle: { art: 'manuell' }, kennwert: { art: 'kennwert', wert: '' } }],
  elemente: [], gruppen: {}, ...extra });

test('Kostenberechnung: Summe, Kostengruppen bis zur 2. Ebene, was fehlt; Positionen nur für eine Kostengruppe', async () => {
  const sb = fakeSb({ office_projects: PROJEKTE, office_kosten_instances: [{ id: 'k1', project_id: P, phase: 'LPH3', is_archived: false, updated_at: '2026-12-01T10:00:00Z', state: kbStand() }] });
  const r = await W.werkzeugLesen(sb, { werkzeug: 'kostenberechnung', project: 'T-01' }, deps);
  const k = r.kostenberechnungen[0];
  assert.equal(k.kostenstand, '2026-Q4');
  assert.equal(k.summe.netto, '9000.00', 'Wand 100 m² × 90 €');
  assert.equal(k.summe.vollstaendig, false, 'der fehlende Kennwert macht die Summe vorläufig');
  assert.ok(k.was_fehlt.length >= 1);
  assert.deepEqual(k.kostengruppen.map(x => x.kg), ['300', '330', '400', '410']);
  assert.equal(k.positionen, undefined);
  assert.match(k.hinweis, /kg/);
  const nur = (await W.werkzeugLesen(sb, { werkzeug: 'kostenberechnung', project: 'T-01', kg: '330' }, deps)).kostenberechnungen[0];
  assert.deepEqual(nur.positionen.map(p => p.id), ['p1', 'p2']);
  assert.deepEqual(nur.kostengruppen.map(x => x.kg), ['330', '331', '335']);
});

test('Kostenberechnung: wie die Kostenermittlung heißt, was abgegeben wurde und was sich seitdem geändert hat (23.12.2026)', async () => {
  assert.deepEqual(W.KOSTENERMITTLUNG, Object.fromEntries(KS.STUFEN.map(x => [x.key, x.name])), 'dieselben Namen wie im Werkzeug');
  const alt = kbStand();alt.positionen = [alt.positionen[0]];const heute = kbStand({ stufe: 'fortschreibung' });heute.positionen[0].menge = '130';
  const v = (id, label, created_at, mehr = {}) => ({ id, instance_id: 'k1', label, created_at, abgegeben_am: null, abgegeben_an: null, ...mehr });
  const sb = fakeSb({ office_projects: PROJEKTE, office_kosten_instances: [{ id: 'k1', project_id: P, phase: 'LPH3', is_archived: false, updated_at: '2026-12-01T10:00:00Z', state: heute }],
    office_kosten_versions: [v('v3', 'Vor dem Umbau', '2026-11-30T10:00:00Z'), v('v2', 'Kostenbesprechung 2', '2026-11-20T10:00:00Z', { abgegeben_am: '2026-11-21', abgegeben_an: 'Bauherrschaft', state: alt }), v('v1', 'Kostenbesprechung 1', '2026-10-01T10:00:00Z', { abgegeben_am: '2026-10-02', abgegeben_an: 'Bank' })] });
  const k = (await W.werkzeugLesen(sb, { werkzeug: 'kostenberechnung', project: 'T-01' }, deps)).kostenberechnungen[0];
  assert.equal(k.art, 'Kostenfortschreibung');
  assert.deepEqual(k.abgegeben, [{ stand: 'Kostenbesprechung 2', am: '2026-11-21', an: 'Bauherrschaft', summe_netto: 9000, seitdem_netto: 2700 }, { stand: 'Kostenbesprechung 1', am: '2026-10-02', an: 'Bank' }]);
  assert.deepEqual(k.festgehalten, ['Vor dem Umbau (2026-11-30)']);
});

test('Kostenvergleich: bei einem Vergleich Bieter, Summen und Rang wie im Werkzeug; bei mehreren erst die Wahl', async () => {
  const st = K.leer({ titel: 'Holzbau', heute: '2026-09-25' });
  st.bieter = [{ id: 'b1', name: 'Bieter A', angebot: '2026-08-28', art: 'angebot', brutto: false }, { id: 'b2', name: 'Bieter B', angebot: '2026-08-07', art: 'angebot', brutto: false }];
  st.zeilen = [{ id: 'z1', titel: 'Außenwände', gruppe: 'vergleichbar', werte: { b1: { betrag: '200000' }, b2: { betrag: '176230.4' } } }];
  const db = { office_projects: PROJEKTE, office_kostenvergleiche: [{ id: 'v1', project_id: P, titel: 'Holzbau', is_archived: false, updated_at: '2026-12-01', state: st },
    { id: 'v2', project_id: P, titel: 'Fenster', is_archived: false, updated_at: '2026-11-01', state: K.leer({ titel: 'Fenster' }) }] };
  const sb = fakeSb(db);
  const alle = await W.werkzeugLesen(sb, { werkzeug: 'kostenvergleich', project: 'T-01' }, deps);
  assert.deepEqual(alle.vergleiche.map(v => v.titel), ['Holzbau', 'Fenster']);
  assert.match(alle.hinweis, /einen wählen/);
  const r = await W.werkzeugLesen(sb, { werkzeug: 'kostenvergleich', project: 'T-01', suche: 'holzbau' }, deps);
  const v = r.inhalt[0];
  assert.deepEqual(v.bieter.map(b => b.name), ['Bieter A', 'Bieter B']);
  assert.equal(v.summen.bieter.b2.rang, 1, 'der günstigere vorn');
  assert.equal(v.summen.bieter.b1.vergleichbar_netto, '200000.00');
});

test('Kostenvergleich mit der Kostenberechnung, die er sich gemerkt hat, sonst der zuletzt geänderten (wie sein Assistent)', async () => {
  const KB_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', KB_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const kb = ep => kbStand({ positionen: [{ id: 'p1', kg: '331', titel: 'Wand', modus: 'menge', menge: '100', einheit: 'm²', mengenquelle: { art: 'manuell' }, kennwert: { art: 'angebot', wert: ep } }] });
  const st = K.leer({ titel: 'Rohbau', heute: '2026-09-25' });
  st.bieter = [{ id: 'b1', name: 'Bieter A', angebot: '2026-08-28', art: 'angebot', brutto: false }];
  st.zeilen = [{ id: 'z1', titel: 'Wände', gruppe: 'vergleichbar', kobe: { kgs: ['331'] }, werte: { b1: { betrag: '8000' } } }];
  const db = k => ({ office_projects: PROJEKTE,
    office_kosten_instances: [{ id: KB_A, project_id: P, phase: 'LPH3', is_archived: false, updated_at: '2026-12-10', state: kb('90') },
      { id: KB_B, project_id: P, phase: 'LPH5', is_archived: false, updated_at: '2026-12-01', state: kb('50') }],
    office_kostenvergleiche: [{ id: 'v1', project_id: P, titel: 'Rohbau', is_archived: false, updated_at: '2026-12-01', state: { ...st, kostenberechnung: k } }] });
  const zeile = async k => (await W.werkzeugLesen(fakeSb(db(k)), { werkzeug: 'kostenvergleich', project: 'T-01' }, deps)).inhalt[0].zeilen[0].kostenberechnung;
  assert.equal((await zeile(KB_B)).netto, '5000.00', 'die gemerkte');
  assert.equal((await zeile('')).netto, '9000.00', 'sonst die zuletzt geänderte');
});

test('Vergabe: je Vergabeeinheit LV mit Kostenkontrolle wie im Werkzeug, Angebote mit Rang, Termine, Vorschlag, Zeile der Entscheidungsliste', async () => {
  const state = { schema: 'tba.office.vergabe.v1',
    lv: { titel: 'Fenster', ve: '05', stand: '2026-12-01', ustProzent: '19', kostenvorgaben: { '334': '1500' },
      bereiche: [{ id: 'b1', oz: '01', titel: 'Fenster', positionen: [{ id: 'p1', oz: '0010', kurztext: 'Fenster 1', menge: '2', einheit: 'St', ep: '1000', art: 'normal', kg: '334' },
        { id: 'p2', oz: '0020', kurztext: 'Fenster 2', menge: '3', einheit: 'St', art: 'normal', kg: '334' },
        { id: 'p3', oz: '0030', kurztext: 'Sonnenschutz', menge: '1', einheit: 'St', ep: '500', art: 'bedarf', kg: '338' }], bereiche: [] }] },
    angebote: [
      { datei: 'A.x84', warnungen: ['Position 0020 ohne Preis'], gaeb: { datum: '2026-12-05', bieter: { name: 'Muster-Fensterbau', ort: 'Augsburg' }, summe: '98000',
        summen: { netto: '98000', nachNachlass: '95060', nachlassProzent: '3' } } },
      { datei: 'B.x84', warnungen: [], gaeb: { datum: '2026-12-06', bieter: { name: 'Beispiel-Fenster' }, summe: '91000', summen: { netto: '91000' } } }],
    vergabe: { termine: { versand: '2026-12-01', angebotsfrist: '2026-12-15', fragenBis: '', uhrzeit: '12:00' }, angaben: { verfahren: 'Freihändige Vergabe' },
      vorschlagName: 'Beispiel-Fenster', begruendung: 'Wirtschaftlichstes Angebot.', entscheidung: { zeile: '55555555-5555-4555-8555-555555555555', nr: 3 } } };
  const sb = fakeSb({ office_projects: PROJEKTE, office_vergaben: [{ id: 'g1', project_id: P, titel: 'Fenster', ve: '05', is_archived: false, updated_at: '2026-12-06', state },
    { id: 'g2', project_id: P, titel: 'Rohbau', ve: '02', is_archived: false, updated_at: '2026-12-06', state: { lv: { bereiche: [] }, angebote: [], vergabe: null } }] });
  const r = await W.werkzeugLesen(sb, { werkzeug: 'vergabe', project: 'T-01', ve: 'VE 5' }, deps);
  assert.equal(r.vergaben.length, 1);
  assert.deepEqual(r.vergaben[0], { ve: '05', titel: 'Fenster', geaendert_am: '2026-12-06', aufgestellt_von: 'Büro',
    lv: { stand: '2026-12-01', positionen: 3, ohne_preis: 1, summe_netto: '2000.00', bedarfspositionen_netto: '500.00',
      kostenkontrolle: [{ kg: '334', lv_netto: '2000.00', vorgabe_netto: '1500.00', abweichung_netto: '500.00', abweichung_prozent: 33.33 }] },
    angebote: [{ bieter: 'Muster-Fensterbau', ort: 'Augsburg', datum: '2026-12-05', summe: '98000', netto: '98000', nachlass_prozent: '3', nach_nachlass: '95060', rang: 2,
      hinweise: ['Position 0020 ohne Preis'] },
      { bieter: 'Beispiel-Fenster', datum: '2026-12-06', summe: '91000', netto: '91000', rang: 1 }],
    rangfolge: 'nach Angebotssumme (nach Nachlass, sonst netto), aus den Angebotsdateien',
    termine: { versand: '2026-12-01', angebotsfrist: '2026-12-15' }, verfahren: 'Freihändige Vergabe',
    vorschlag: { bieter: 'Beispiel-Fenster', begruendung: 'Wirtschaftlichstes Angebot.' }, entscheidungsliste: 'E-03' });
  const leer = await W.werkzeugLesen(sb, { werkzeug: 'vergabe', project: 'T-01', suche: 'rohbau' }, deps);
  assert.deepEqual(leer.vergaben[0], { ve: '02', titel: 'Rohbau', geaendert_am: '2026-12-06', aufgestellt_von: 'Büro', lv: { positionen: 0 } }, 'eine leere Vergabe bricht nichts');
  const keine = await W.werkzeugLesen(sb, { werkzeug: 'vergabe', project: 'T-01', ve: '16' }, deps);
  assert.equal(keine.status, 'nicht_gefunden');
  assert.deepEqual(keine.vergaben, ['VE 02 · Rohbau', 'VE 05 · Fenster']);
});

// Seit 23.12.2026 nennt die Assistentin dieselbe Reihenfolge wie der Preisspiegel. Vorher zählte die Summe der Datei: Ein Angebot, dem Preise
// fehlen, stand damit vorn, weil es billiger aussah.
test('Vergabe: Rang wie im Preisspiegel; unvollständig hat keinen; was eine Wahlposition kostet und wer dann vorn liegt', async () => {
  const pos = (id, oz, kurztext, menge, ep, dazu = {}) => ({ id, oz, kurztext, langtext: '', menge, einheit: 'St', ep, art: 'normal', kg: '334', ...dazu });
  const lv = { titel: 'Fenster', ve: '05', kostenvorgaben: {}, bereiche: [{ id: 'b1', oz: '01', titel: 'Fenster', bereiche: [], positionen: [pos('p1', '0010', 'Fenster in Eiche', '4', '2000', { wahl: { g: 1, n: 0 } }), pos('p2', '0020', 'Fenster in Accoya', '4', '2150', { wahl: { g: 1, n: 1 } }), pos('p3', '0030', 'Innenbank', '10', '50')] }] };
  const angebot = (name, e, summe, summen = {}) => ({ datei: name + '.x84', warnungen: [], gaeb: { phase: 'X84', datum: '2026-12-05', bieter: { name, ort: 'Musterstadt' }, summe, summen, lv: { bereiche: [{ oz: '01', titel: '', bereiche: [], positionen: ['0010', '0020', '0030'].flatMap((oz, i) => e[i] === null ? [] : [{ oz, menge: ['4', '4', '10'][i], ep: e[i] }]) }] } } });
  const state = { schema: 'tba.office.vergabe.v1', lv, vergabe: null, angebote: [angebot('Alfa', ['1900', '2300', '50'], '8100'), angebot('Beta', ['1950', '2050', '50'], '8300', { nachlassProzent: '1' }), angebot('Billig', ['1700', '1800', null], '6800')] };
  const lies = async st => (await W.werkzeugLesen(fakeSb({ office_projects: PROJEKTE, office_vergaben: [{ id: 'g1', project_id: P, titel: 'Fenster', ve: '05', is_archived: false, updated_at: '2026-12-06', state: st }] }), { werkzeug: 'vergabe', project: 'T-01', ve: '5' }, deps)).vergaben[0];
  const v = await lies(state);
  assert.deepEqual(v.angebote.map(a => [a.bieter, a.geprueft_netto, a.wertungssumme_netto ?? null, a.rang ?? null, a.unvollstaendig ?? null]), [['Alfa', '8100.00', null, 1, null], ['Beta', '8300.00', '8217.00', 2, null], ['Billig', '6800.00', null, null, '1 fehlen']]);
  assert.match(v.rangfolge, /^wie im Preisspiegel: .*nur vollständige Angebote$/); assert.equal(v.lv.summe_netto, '8500.00');
  assert.deepEqual(v.grund_und_wahlpositionen, [{ gewaehlt: '01.0010 Fenster in Eiche', andere: [{ position: '01.0020 Fenster in Accoya', art: 'Wahlposition', mehr_oder_weniger_netto: { Alfa: '+1600.00', Beta: '+400.00', Billig: '+400.00' }, damit_am_guenstigsten: 'Beta' }] }]);
  // Gewählt: dieselben Zahlen wie im Preisspiegel, die Summe der Datei bleibt daneben stehen.
  const w = await lies({ ...state, lv: { ...lv, wahl: { 1: 1 } } }), ps = PS.preisspiegel({ ...lv, wahl: { 1: 1 } }, state.angebote.map(a => a.gaeb));
  assert.deepEqual(w.angebote.map(a => [a.rang ?? null, a.geprueft_netto, a.summe_laut_angebot]), ps.bieter.map((b, j) => [PS.wertung(ps).rang.get(j) ?? null, L.text(b.geprueftCent), ['8100', '8300', '6800'][j]])); assert.equal(w.angebote[1].rang, 1); assert.equal(w.grund_und_wahlpositionen[0].gewaehlt, '01.0020 Fenster in Accoya');
  // Noch ohne Angebote: welche Ausführungen das LV kennt.
  assert.deepEqual((await lies({ ...state, angebote: [] })).grund_und_wahlpositionen, [{ gewaehlt: '01.0010 Fenster in Eiche', andere: ['01.0020 Fenster in Accoya'] }]);
});

test('Produkte, Hersteller, Mustermappe und Pages: was im Projekt verwendet, angefragt, bemustert und veröffentlicht ist', async () => {
  const db = { office_projects: PROJEKTE,
    office_produkt_verwendungen: [{ id: 'u1', produkt_id: 'x1', projekt_id: P, code: 'BO-01', status: 'geplant', raeume: 'Flure', menge: '120', einheit: 'm²' },
      { id: 'u2', produkt_id: 'x2', projekt_id: P, code: 'BO-02', status: 'verworfen' }],
    office_produkte: [{ id: 'x1', name: 'Eiche Landhausdiele', hersteller: 'Muster-Parkett', kategorie: 'Bodenbelag' }, { id: 'x2', name: 'Fliese', hersteller: 'Muster' }],
    office_produkt_preise: [{ produkt_id: 'x1', projekt_id: P, art: 'angebot', betrag: '89', einheit: 'm²', stand: '2026-11-20', kg: '352' },
      { produkt_id: 'x1', projekt_id: null, art: 'richtpreis', betrag: '75', einheit: 'm²', stand: '2026-12-01' }],
    office_hersteller_kontakte: [{ hersteller_id: 'h1', projekt_id: P, art: 'Muster angefragt', datum: '2026-11-18', notiz: 'Muster bis KW 48' }],
    office_hersteller: [{ id: 'h1', firma: 'Muster-Parkett GmbH', typ: 'Hersteller', website: 'https://example.invalid' }],
    // Wie im Office (20.12.2026 berichtigt): die Mappe ist eine Entscheidungsvorlage, ihre Positionen sind Zeilen der Entscheidungsliste.
    office_projektdokumente: [{ id: 'd1', project_id: P, art: 'entscheidungsvorlagen' }, { id: 'd2', project_id: P, art: 'entscheidungsliste' }],
    office_projektdokument_zeilen: [
      { id: 'e1', dokument_id: 'd2', nr: 4, daten: { thema: 'Boden Flure', status: 'entschieden', entscheidung: 'A: Eiche', entschieden_am: '2026-12-02', muster: { code: 'BO-01', anforderungen: 'R10 · Aufbau ≤ 15 mm' },
        kobe_uebernahme: { am: '2026-12-20', variante: 'A', kennwert: '89 €/m²' },
        optionen: [{ id: 'A', text: 'Eiche', kennwert: '89 €/m²', muster_produkt: { name: 'Eiche Landhausdiele', merkmale: [{ feld: 'Rutschhemmung', wert: 'R9' }, { feld: 'Stärke', wert: '14 mm' }] } },
          { id: 'B', text: 'Linoleum', muster_merkmale: [{ feld: 'Rutschhemmung', wert: 'R10' }, { feld: 'Stärke', wert: '2,5 mm' }] }] } },
      { id: 'e2', dokument_id: 'd2', nr: 5, daten: { thema: 'Boden Bäder', status: 'offen', frage: 'Welche Fliese?', optionen: [{ id: 'A', text: 'Feinsteinzeug' }] } },
      { id: 'm1', dokument_id: 'd1', nr: 3, daten: { form: 'mustermappe', titel: 'Mustermappe Bodenbeläge', themenpaket: 'Bodenbeläge', status: 'vorgelegt', punkte: ['e1', 'e2'] } }],
    office_pages_seiten: [{ project_id: P, titel: 'Haus Test', bereiche: { kosten: false, modell: false }, terminplan_id: 'i1', updated_at: '2026-12-17' }],
    office_pages_staende: [{ project_id: P, titel: 'Vorentwurf', art: 'praesentation', datum: '2026-09-22', fuer_bauherr: true, fuer_fachplanung: false, veroeffentlicht: true }],
    office_pages_kosten: [], office_pages_verlauf: [], office_pages_medien: [{ project_id: P, veroeffentlicht: true }, { project_id: P, veroeffentlicht: false }], office_pages_plaene: [{ project_id: P, id: 'pl1' }],
    // Wahl der Bauherrschaft in Pages (21.12.2026): die neueste je Entscheidung; sie ist nur eine Rückmeldung.
    // Seit dem Befund von Dot (21.12.2026) mit der Fassung der gewählten Variante: unverändert, also «für die aktuelle Fassung».
    office_pages_fragen: [{ project_id: P, an: 'buero', frage: 'Wann beginnt der Rohbau?', von: 'Frau Muster', am: '2026-12-23T08:00:00Z' }, { project_id: P, an: 'bauherr', frage: 'Soll der Kamin bleiben?', von: 'Anna', am: '2026-12-22T08:00:00Z', bis: '2027-01-15', antwort: 'Ja.', antwort_von: 'Frau Muster', antwort_am: '2026-12-22T09:00:00Z' }, { project_id: P, an: 'bauherr', frage: 'Zurückgenommen', am: '2026-12-01T08:00:00Z', zurueck_am: '2026-12-02T08:00:00Z' }],
    office_pages_beitraege: [{ project_id: P, disziplin: 'TWP', art: 'arbeitsstand', ergebnis: '', nachricht: 'Bitte die Stütze ansehen.', von: 'Tina Trag', mail: 'tina@example.org', dateien: [{ name: 'Decke.pdf' }, { name: 'Decke.dwg' }], status: 'da', am: '2026-12-23T08:00:00Z' }, { project_id: P, disziplin: 'HLS', art: 'rueckmeldung', ergebnis: 'stimmt', nachricht: '', von: 'Hans Heiz', dateien: [], status: 'uebernommen', am: '2026-12-22T08:00:00Z' }],
    office_pages_wahlen: [{ project_id: P, zeile_id: 'e2', variante: 'A', am: '2026-12-21T08:00:00Z', wer: 'Frau Muster', fassung: fassungVon({ id: 'A', text: 'Feinsteinzeug' }) },
      { project_id: P, zeile_id: 'e2', variante: 'B', am: '2026-12-20T08:00:00Z', wer: 'Frau Muster' }] };
  const sb = fakeSb(db);
  const pr = await W.werkzeugLesen(sb, { werkzeug: 'produkte', project: 'T-01' }, deps);
  assert.deepEqual(pr.produkte, [{ code: 'BO-01', produkt: 'Eiche Landhausdiele', hersteller: 'Muster-Parkett', kategorie: 'Bodenbelag', status: 'geplant', raeume: 'Flure', menge: '120', einheit: 'm²',
    preise: [{ art: 'angebot', betrag: '89', einheit: 'm²', stand: '2026-11-20', kg: '352', fuer: 'dieses Projekt' }, { art: 'richtpreis', betrag: '75', einheit: 'm²', stand: '2026-12-01', fuer: 'allgemein' }] }],
    'verworfene nicht; Preise dieses Projekts zuerst');
  const he = await W.werkzeugLesen(sb, { werkzeug: 'hersteller', project: 'T-01' }, deps);
  assert.equal(he.hersteller[0].firma, 'Muster-Parkett GmbH');
  assert.deepEqual(he.hersteller[0].kontakte, [{ art: 'Muster angefragt', datum: '2026-11-18', notiz: 'Muster bis KW 48' }]);
  const mm = await W.werkzeugLesen(sb, { werkzeug: 'mustermappe', project: 'T-01' }, deps);
  assert.equal(mm.mappen[0].titel, 'Mustermappe Bodenbeläge');
  assert.equal(mm.mappen[0].offen, 1);
  assert.deepEqual(mm.mappen[0].punkte.map(p => [p.nr, p.status, p.entscheidung || '']), [['E-04', 'entschieden', 'A: Eiche'], ['E-05', 'offen', '']], 'Nummer wie in der Entscheidungsliste');
  assert.deepEqual(mm.mappen[0].punkte[0].varianten, [
    { id: 'A', name: 'Eiche Landhausdiele', kennwert: '89 €/m²', kennwerte: ['Rutschhemmung: R9', 'Stärke: 14 mm'], anforderungen: '1 von 2 erfüllt; nicht: R10' },
    { id: 'B', name: 'Linoleum', kennwerte: ['Rutschhemmung: R10', 'Stärke: 2,5 mm'], anforderungen: '2 von 2 erfüllt' }], 'Kennwerte der Mappe, sonst der Bibliothek');
  assert.equal(mm.mappen[0].punkte[0].anforderungen, 'R10 · Aufbau ≤ 15 mm');
  assert.deepEqual(mm.mappen[0].punkte[0].in_kostenberechnung, { am: '2026-12-20', variante: 'A', kennwert: '89 €/m²' });
  const pg = await W.werkzeugLesen(sb, { werkzeug: 'pages', project: 'T-01' }, deps);
  assert.equal(pg.seite.bereiche.kosten, false, 'Kosten nur, wenn eingeschaltet');
  assert.equal(pg.seite.bereiche.plaene, true);
  assert.equal(pg.seite.terminplan_verbunden, true);
  assert.deepEqual(pg.planstaende, [{ titel: 'Vorentwurf', art: 'praesentation', datum: '2026-09-22', sichtbar_fuer: 'Bauherrschaft' }]);
  assert.deepEqual(pg.medien, { gesamt: 2, veroeffentlicht: 1 });
  assert.equal(pg.seite.bereiche.entscheidungen, false, 'Entscheidungen nur, wenn eingeschaltet');
  assert.deepEqual(pg.wahlen_der_bauherrschaft, [{ entscheidung: 'E-05', thema: 'Boden Bäder', gewaehlt: 'A', am: '2026-12-21', status_in_der_liste: 'offen', fuer_aktuelle_fassung: true }]);
  assert.equal(pg.seite.bereiche.fragen, false, 'Fragen nur, wenn eingeschaltet');
  assert.deepEqual(pg.fragen, [{ von: 'Bauherrschaft', frage: 'Wann beginnt der Rohbau?', am: '2026-12-23' }, { von: 'Büro', frage: 'Soll der Kamin bleiben?', am: '2026-12-22', bis: '2027-01-15', antwort: 'Ja.', beantwortet_am: '2026-12-22' }]);
  assert.equal(pg.seite.bereiche.planlauf, false, 'Planlauf nur, wenn eingeschaltet');
  assert.deepEqual(pg.von_der_fachplanung, [{ disziplin: 'TWP', was: 'Arbeitsstand 01', am: '2026-12-23', dateien: 2, nachricht: 'Bitte die Stütze ansehen.', stand: 'wartet im Austausch' }, { disziplin: 'HLS', was: 'Planstand stimmt überein', am: '2026-12-22', stand: 'im Austausch übernommen' }]);
  assert.doesNotMatch(JSON.stringify(pg), /Frau Muster|Tina Trag|example\.org/, 'ohne Namen der Bauherrschaft und der Fachplanung');
});

test('Controlling: nur mit Zugang (RLS), Honorar, Leistungsstand und Zahlungen; nie Sätze, Gehälter oder Stunden', async () => {
  const db = { office_projects: PROJEKTE,
    office_controlling_pakete: [{ id: 'c1', project_id: P, bezeichnung: 'LPH 1–4', leistung: 'Grundleistungen', honorar_netto: '120000', status: 'beauftragt' }],
    office_controlling_staende: [{ paket_id: 'c1', stichtag: '2026-11-30', leistungsstand: '45' }, { paket_id: 'c1', stichtag: '2026-10-31', leistungsstand: '30' }],
    office_controlling_zahlungen: [{ paket_id: 'c1', datum: '2026-11-15', bezeichnung: 'AR 2', netto: '30000', status: 'bezahlt' }],
    office_controlling_saetze: [{ person_id: 'x', monatsgehalt: '9999', kalkulationssatz: '88' }], office_controlling_stunden: [{ person_name: 'X', stunden: 10 }] };
  const sb = fakeSb(db);
  const r = await W.werkzeugLesen(sb, { werkzeug: 'controlling', project: 'T-01' }, deps);
  assert.deepEqual(r.pakete[0].leistungsstand, { stichtag: '2026-11-30', prozent: '45' });
  assert.equal(r.pakete[0].zahlungen.length, 1);
  assert.ok(!sb.anfragen.some(t => /saetze|stunden|einstellungen/.test(t)), 'Sätze, Gehälter und Stunden werden nie gelesen');
  assert.doesNotMatch(JSON.stringify(r), /9999|monatsgehalt|kalkulationssatz/);
  const ohne = await W.werkzeugLesen(fakeSb({ office_projects: PROJEKTE }), { werkzeug: 'controlling', project: 'T-01' }, deps);
  assert.equal(ohne.status, 'kein_controlling');
  assert.match(ohne.guidance, /Never guess fees/);
});

test('Antwort begrenzt: die längste Liste wird gekürzt und das gesagt; Funktion mit der Sitzung der Person, nur lesen, Mitglied verlangt', () => {
  const gross = { status: 'ok', werkzeug: 'terminplan', projekt: 'T-01', plaene: [{ phase: 'LPH5', vorgaenge: Array.from({ length: 400 }, (_, i) => ({ id: 't' + i, name: 'Vorgang ' + i })) }] };
  const g = W.begrenzen(gross, 6000);
  assert.ok(JSON.stringify(g).length <= 6000 + 200);
  assert.equal(g.gekuerzt, true);
  assert.match(g.hinweis_kuerzung, /enger suchen/);
  assert.ok(g.plaene[0].vorgaenge.length < 400 && g.plaene[0].vorgaenge.length > 20, 'gültiges JSON mit weniger Vorgängen');
  assert.equal(gross.plaene[0].vorgaenge.length, 400, 'das Original bleibt');
  assert.deepEqual(W.begrenzen({ status: 'ok', a: [1] }, 6000), { status: 'ok', a: [1] });
  assert.equal(read('supabase/functions/office-werkzeug-lesen/lv-kern.js'), read('lv-kern.js'), 'die Kopie des LV-Kerns weicht ab');
  assert.equal(read('supabase/functions/office-werkzeug-lesen/preisspiegel-kern.js'), read('preisspiegel-kern.js'), 'die Kopie des Preisspiegels weicht ab');
  const f = read('supabase/functions/office-werkzeug-lesen/index.ts');
  assert.match(read('supabase/config.toml'), /\[functions\.office-werkzeug-lesen\]\nverify_jwt = true\nentrypoint = "\.\/functions\/office-werkzeug-lesen\/index\.ts"/);
  assert.match(f, /global: \{headers: \{Authorization: authHeader\}\}/, 'die Sitzung der Person');
  assert.doesNotMatch(f, /SERVICE_ROLE/, 'nie der Dienstschlüssel');
  assert.match(f, /from\("office_members"\)\.select\("is_active"\)/);
  const m = read('supabase/functions/_office/werkzeug-lesen.mjs');
  assert.doesNotMatch(m, /\.(insert|update|upsert|delete|rpc)\(/, 'nur lesen');
  assert.doesNotMatch(m, /office_controlling_(saetze|stunden|einstellungen)/);
});

test('Kostenberechnung und Modell zusammen: je Bauteiltyp Betrag, Herkunft des Preises, Entscheidung mit Varianten und Produkt, aus dem Steckbrief des Modells', async () => {
  const V = require('../modell-verbund.js'), IFC = require('../ifc-lesen.js'), MK = require('../modell-kern.js'), { haus } = await import('./fixtures/ifc-haus.mjs'), F = await import('./fixtures/modell-verbund.mjs');
  const h = haus({}), modell = IFC.modell(IFC.lies(new TextEncoder().encode(h.ifc))), c = MK.umfeld(modell, h.netze), mengen = MK.auswertung(c), wert = MK.steckbrief({ id: 'm1', name: 'Haus am Hang.ifczip', heute: '2026-12-28', ergebnis: { modell, haus: MK.haus(c), mengen, befunde: [] } });
  const db = { office_projects: PROJEKTE, office_projekt_angaben: [{ project_id: P, schluessel: 'haus_modell', wert }], office_kosten_instances: [{ ...F.kostenberechnung(mengen), project_id: P, is_archived: false }], office_aufbauten: F.AUFBAUTEN.map(x => ({ ...x, project_id: P })), office_projektdokumente: [{ id: 'd1', project_id: P, art: 'entscheidungsliste' }],
    office_projektdokument_zeilen: F.ENTSCHEIDUNGEN.map(z => ({ ...z, dokument_id: 'd1' })), office_produkt_verwendungen: F.VERWENDUNGEN.map(v => ({ ...v, projekt_id: P })), office_produkte: F.PRODUKTE };
  const lies = (extra = {}, d = db, mehr = {}) => W.werkzeugLesen(fakeSb(d), { werkzeug: 'kostenberechnung', project: 'T-01', ...extra }, { ...deps, V, ...mehr }), b = (await lies()).modell_bauteile;
  assert.deepEqual([b.modell, b.stand, b.summe_netto, b.davon_angebot, b.davon_annahme], ['Haus am Hang.ifczip', '2026-12-20', '133924.69', '38714.85', '18922.84']);assert.deepEqual(b.ohne_preis, ['KG 342 TW-01, 1 Bauteil, 12,2 m²', 'KG 363 DB-01, 1 Bauteil, 80,0 m²']);assert.equal(b.andere_menge_als_im_modell, undefined, 'die Rundung im Steckbrief ist kein Unterschied');
  const aw = b.bauteile.find(x => x.startsWith('KG 331 ')).replace(/\s/gu, ' ');assert.match(aw, /^KG 331 AW-01 Ziegel, einschalig: 8 Bauteile, 165,2 m²; 45\.266 € netto, überwiegend Kennwert; E-04 Fassade: beim Bauherrn, bis 2027-01-22, A Kalkputz \(wie gerechnet\), B Lärchenschalung \+20\.155 €, C Klinker \+29\.076 €; Produkt: /u);
  assert.match(b.bauteile.find(x => x.includes('Fenster')).replace(/\s/gu, ' '), /E-02 Fenster: entschieden \(Variante B\); Produkt: Fensterbau Muster Holz-Aluminium-Fenster \(freigegeben\)$/u);
  // Mit Kostengruppe oder Suchwort nur diese; ohne Treffer alle, damit nichts wie «gibt es nicht» aussieht.
  assert.deepEqual((await lies({ kg: '340' })).modell_bauteile.bauteile.map(x => x.slice(0, 6)), ['KG 341', 'KG 342', 'KG 344']);assert.equal((await lies({ suche: 'Fassade' })).modell_bauteile.bauteile.length, 1);assert.equal((await lies({ suche: 'Zwiebelturm' })).modell_bauteile.bauteile.length, 12);
  // Ohne Modell im Projekt bleibt die Antwort, wie sie war; lesen darf niemand mehr als vorher.
  assert.equal((await lies({}, { ...db, office_projekt_angaben: [] })).modell_bauteile, undefined);assert.equal((await lies({}, db, { V: undefined })).modell_bauteile, undefined);assert.equal((await lies()).kostenberechnungen.length, 1);
  assert.equal(read('modell-verbund.js'), read('supabase/functions/_office/modell-verbund.js'), 'die Funktion rechnet mit demselben Kern wie die Seite');
  // Hat das Projekt Vergaben oder einen Bauzeitenplan, steht dabei, wer es baut, wie weit das vergeben ist und wann es an der Reihe ist; Bieter nennt die Antwort nicht.
  const G = require('../gewerke.js'), M = require('../modell-ablauf.js'), bau = { ...db, office_terminplan_instances: [{ project_id: P, phase: 'LPH8', is_archived: false, updated_at: '2026-12-20', state: F.BAUPLAN }], office_vergaben: [], office_kostenvergleiche: [{ project_id: P, is_archived: false, titel: 'Innentüren', bieter: [{ name: 'Geheim Eins' }, { name: 'Geheim Zwei' }] }], office_gewerke: [] };
  const g = (await lies({}, bau, { G, M })).modell_bauteile, satz = kg => g.bauteile.find(x => x.startsWith('KG ' + kg)).replace(/\s/gu, ' ');
  assert.match(satz('331'), /; Gewerk Rohbau \(Beton- und Maurerarbeiten\), beauftragt am 05\.02\.2027; Einbau nach dem Bauzeitenplan 2027-03-22 bis 2027-05-14$/u); assert.match(satz('342'), /; Gewerk Trockenbau, noch offen; Einbau nach dem Bauzeitenplan 2027-06-07 bis 2027-06-18$/u); assert.match(satz('344'), /; Gewerk Innentüren, 2 Angebote da; Einbau/u);
  assert.match(g.hinweis, /«Bauablauf»/); assert.doesNotMatch(JSON.stringify(g), /Geheim/); assert.equal((await lies({ suche: 'Trockenbau' }, bau, { G, M })).modell_bauteile.bauteile.length, 1);
  assert.doesNotMatch(JSON.stringify((await lies({}, { ...bau, office_terminplan_instances: [], office_kostenvergleiche: [] }, { G, M })).modell_bauteile), /Gewerk|Bauablauf/u, 'ohne Plan und Vergabe bleibt die Antwort, wie sie war');
  const index = read('supabase/functions/office-werkzeug-lesen/index.ts'), wo = x => index.indexOf(x);assert.ok(wo('kosten-rechnen.js') < wo('modell-verbund.js') && wo('kosten-entscheidungen.js') < wo('modell-verbund.js'), 'der Kern findet, womit er rechnet');
});

test('Mustermappe und Modell zusammen: je Strategie welcher Belag in welchem Raum liegt, seine Fläche gegen die Liste und was er kostet', async () => {
  const B = require('../modell-belaege.js'), IFC = require('../ifc-lesen.js'), MK = require('../modell-kern.js'), { haus } = await import('./fixtures/ifc-haus.mjs'), F = await import('./fixtures/modell-verbund.mjs');
  const h = haus({}), modell = IFC.modell(IFC.lies(new TextEncoder().encode(h.ifc)));modell.raeume.find(r => r.name === 'Kind').kategorie = 'Schlafräume';const c = MK.umfeld(modell, h.netze), wert = MK.steckbrief({ id: 'm1', name: 'Haus am Hang.ifczip', heute: '2026-12-28', ergebnis: { modell, haus: MK.haus(c), mengen: MK.auswertung(c), befunde: [] } });
  assert.deepEqual(wert.raumarten, ['Wohnung 1', 'Schlafräume · Wohnung 1'], 'jede Raumart steht einmal');assert.deepEqual(wert.raeume.map(r => r.c), [0, 0, 1, 0, 0]);
  const mappe = { id: 'm9', dokument_id: 'v1', nr: 1, daten: { form: 'mustermappe', titel: 'Mustermappe Bodenbeläge', themenpaket: 'Bodenbeläge', punkte: ['b1', 'b2', 'b3', 'b4'] } };
  const db = { office_projects: PROJEKTE, office_projekt_angaben: [{ project_id: P, schluessel: 'haus_modell', wert }], office_projektdokumente: [{ id: 'v1', project_id: P, art: 'entscheidungsvorlagen' }, { id: 'l1', project_id: P, art: 'entscheidungsliste' }], office_projektdokument_zeilen: [mappe, ...F.BELAEGE.map(z => ({ ...z, dokument_id: 'l1' }))], office_produkte: [...F.PRODUKTE, ...F.BODENPRODUKTE] };
  const lies = async (d = db, mehr = {}) => (await W.werkzeugLesen(fakeSb(d), { werkzeug: 'mustermappe', project: 'T-01' }, { ...deps, B, ...mehr })), eins = x => JSON.parse(JSON.stringify(x).replace(/\u00a0/gu, ' ')), b = eins((await lies()).belaege_am_modell);
  assert.deepEqual([b.modell, b.stand], ['Haus am Hang.ifczip', '2026-12-20']);assert.deepEqual(b.strategien.map(x => [x.strategie, x.flaeche, x.kosten, x.ohne_belag || '']), [['A', '129,5 m²', '14.600 bis 19.100 € netto', ''], ['B', '97,6 m²', '13.300 bis 18.000 € netto', '1.02 Kind 31,9 m²']]);
  assert.deepEqual(b.strategien[0].belaege, ['E-21 B1 Diele Eiche: 98,1 m², 11.800 bis 14.700 € netto; 0.01 Wohnen 33,1 m², 1.01 Schlafen 33,1 m², 1.02 Kind 31,9 m²', 'E-23 B2 Feinsteinzeug: 31,4 m² (in der Liste 28 m²), 2.800 bis 4.400 € netto; 0.03 Flur 16,3 m², 0.02 Küche 15,1 m²']);
  // Eine Raumart meint ihre Räume; was jemand am Modell gewählt hat, gilt auch hier.
  const art = { ...db, office_projektdokument_zeilen: [mappe, ...F.BELAEGE.map(z => ({ ...z, dokument_id: 'l1', daten: z.nr === 24 ? { ...z.daten, muster: { ...z.daten.muster, zonen: 'Schlafräume 32 m²', flaeche: '32 m²' } } : z.nr === 22 ? { ...z.daten, muster: { ...z.daten.muster, raeume: { B: { mit: ['abc|1.01 Schlafen'] } } } } : z.daten }))] }, q = eins((await lies(art)).belaege_am_modell).strategien[1].belaege;
  assert.match(q[0], /^E-22 B1 Terrazzo: 97,6 m² \(in der Liste 64 m²\).*1\.01 Schlafen/u);assert.match(q[1], /^E-24 B3 Teppich: 31,9 m², .*; 1\.02 Kind 31,9 m²$/u);
  assert.equal((await lies({ ...db, office_projekt_angaben: [] })).belaege_am_modell, undefined);assert.equal((await lies(db, { B: undefined })).belaege_am_modell, undefined);assert.equal((await lies()).mappen.length, 1);
  assert.equal(read('modell-belaege.js'), read('supabase/functions/_office/modell-belaege.js'), 'die Funktion ordnet zu wie die Seite');
});
