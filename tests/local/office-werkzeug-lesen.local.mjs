// Der Assistent liest die Werkzeuge eines Projekts, im erfundenen Office (20.12.2026, Lücke 2 der Systemkarte).
// Läuft nur im CI gegen die lokale Supabase (supabase start, frisch migriert, Daten aus
// tests/sql/office-werkzeug-lesen-fixtures.sql): dasselbe Modul wie die Funktion office-werkzeug-lesen, mit echten
// Sitzungen über die REST-Schnittstelle, also mit dem echten Schema und den echten RLS-Regeln. Nie Produktion: die
// Adresse muss lokal sein. Schlüssel und Token werden nie ausgegeben.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHmac } from 'node:crypto';
import { createRequire } from 'node:module';
import * as W from '../../supabase/functions/_office/werkzeug-lesen.mjs';
import { toContext as kostenKontext } from '../../supabase/functions/office-kosten-ai/core.mjs';
import { toContext as vergleichKontext } from '../../supabase/functions/office-kostenvergleich-ai/core.mjs';

const require = createRequire(import.meta.url);
const deps = { R: require('../../supabase/functions/office-kosten-ai/kosten-rechnen.js'), K: require('../../supabase/functions/office-kostenvergleich-ai/kostenvergleich-kern.js'),
  L: require('../../supabase/functions/office-werkzeug-lesen/lv-kern.js'), P: require('../../supabase/functions/office-werkzeug-lesen/preisspiegel-kern.js'), AF: require('../../supabase/functions/office-werkzeug-lesen/anforderungen-kern.js'),
  V: require('../../modell-verbund.js'), B: require('../../modell-belaege.js'), G: require('../../gewerke.js'), M: require('../../modell-ablauf.js'), S: require('../../app/planner-terminplan-sync.js'),
  D: require('../../supabase/functions/office-werkzeug-lesen/vergabe-dokumente.js'), E: require('../../supabase/functions/office-projekt-check/kosten-entscheidungen.js'), KV: require('../../supabase/functions/_office/kostenverfolgung-kern.js'), kostenKontext, vergleichKontext };

const env = Object.fromEntries(execFileSync('supabase', ['status', '-o', 'env'], { encoding: 'utf8' }).split(/\r?\n/)
  .map(l => /^([A-Z0-9_]+)=("?)(.*)\2$/.exec(l.trim())).filter(Boolean).map(m => [m[1], m[3]]));
const url = env.API_URL || '';
const apikey = env.ANON_KEY || env.PUBLISHABLE_KEY || '';
const secret = env.JWT_SECRET || 'super-secret-jwt-token-with-at-least-32-characters-long';
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(url) || !apikey) {
  console.error('Lokale Supabase nicht gefunden (Schlüssel: ' + Object.keys(env).join(', ') + ').');
  process.exit(1);
}

const b64 = x => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');
function token(sub) {
  const jetzt = Math.floor(Date.now() / 1000);
  const kopf = b64({ alg: 'HS256', typ: 'JWT' }), inhalt = b64({ sub, role: 'authenticated', aud: 'authenticated', iat: jetzt, exp: jetzt + 3600 });
  return kopf + '.' + inhalt + '.' + createHmac('sha256', secret).update(kopf + '.' + inhalt).digest('base64url');
}
// So viel von supabase-js, wie das Modul braucht: from().select().eq().neq().is().in().order().limit().range().maybeSingle().
const anfragen = [];
function sitzung(sub) {
  const auth = 'Bearer ' + token(sub);
  return { from(table) {
    const p = []; let sel = '*', einzeln = false;
    const q = {
      select(c) { sel = c; return q; }, eq(k, v) { p.push([k, 'eq.' + v]); return q; }, neq(k, v) { p.push([k, 'neq.' + v]); return q; }, is(k, v) { p.push([k, 'is.' + v]); return q; },
      in(k, vs) { p.push([k, 'in.(' + vs.map(x => '"' + String(x).replace(/["\\]/g, '\\$&') + '"').join(',') + ')']); return q; },
      order(k, o = {}) { p.push(['order', k + (o.ascending === false ? '.desc' : '.asc')]); return q; },
      limit(n) { p.push(['limit', String(n)]); return q; }, range(von, bis) { p.push(['offset', String(von)], ['limit', String(bis - von + 1)]); return q; },
      maybeSingle() { einzeln = true; return q; },
      then(ok, bad) { return lauf().then(ok, bad); }
    };
    async function lauf() {
      anfragen.push(table);
      const u = new URL(url + '/rest/v1/' + table);
      u.searchParams.set('select', sel);
      for (const [k, v] of p) u.searchParams.append(k, v);
      const r = await fetch(u, { headers: { apikey, Authorization: auth, Accept: 'application/json' } });
      const body = await r.json().catch(() => null);
      if (!r.ok) return { data: null, error: { message: table + ': ' + String(body?.message || r.status).slice(0, 200) } };
      return { data: einzeln ? (body?.[0] ?? null) : body, error: null };
    }
    return q;
  } };
}
const A = 'a1000000-0000-4000-8000-0000000000a1', B = 'b1000000-0000-4000-8000-0000000000b1', C = 'c1000000-0000-4000-8000-0000000000c1', D = 'd1000000-0000-4000-8000-0000000000d1';
const lies = (wer, werkzeug, extra = {}) => W.werkzeugLesen(sitzung(wer), { werkzeug, project: 'WL-1', ...extra }, { ...deps, ich: wer });
let gezaehlt = 0;
const pruefe = async (name, f) => { try { await f(); gezaehlt++; console.log('ok · ' + name); } catch (e) { console.error('FEHLER · ' + name + '\n' + String(e?.message || e).slice(0, 1500)); process.exitCode = 1; } };

await pruefe('Projektleitung: Terminplan mit allen Vorgängen, gefiltert nach offenen', async () => {
  const r = await lies(A, 'terminplan');
  assert.equal(r.status, 'ok', JSON.stringify(r));
  assert.equal(r.projekt, 'WL-1 · Werkzeughaus');
  assert.equal(r.plaene[0].vorgaenge_gesamt, 3);
  assert.equal(r.plaene[0].offen, 2);
  assert.deepEqual(r.plaene[0].vorgaenge[1].vorgaenger, ['m00 EA +1 AT']);
  assert.deepEqual(r.karten_mit_anderer_frist.karten, ['Grundrisse zeichnen: Karte 2027-02-26, Terminplan 2027-02-11 («Ausführungspläne 1:50»)']);
  const offen = await lies(A, 'terminplan', { nur_offen: true, phase: 'LPH 5' });
  assert.deepEqual(offen.plaene[0].vorgaenge.map(v => v.id), ['t010', 't020']);
  assert.equal((await W.werkzeugLesen(sitzung(A), { werkzeug: 'terminplan', project: 'Werkzeughaus' }, deps)).projekt, 'WL-1 · Werkzeughaus', 'der genaue Name');
});
await pruefe('Projektleitung: Kostenberechnung rechnet wie das Werkzeug, Positionen nur mit kg', async () => {
  const r = await lies(A, 'kostenberechnung');
  assert.equal(r.status, 'ok', JSON.stringify(r));
  assert.equal(r.kostenberechnungen[0].summe.netto, '9000.00');
  assert.equal(r.kostenberechnungen[0].summe.vollstaendig, false);
  const kg = await lies(A, 'kostenberechnung', { kg: '330' });
  assert.deepEqual(kg.kostenberechnungen[0].positionen.map(p => p.id), ['p1', 'p2']);
});
await pruefe('Projektleitung: Was jedes Bauteil des Modells kostet und was daran entschieden ist', async () => {
  const b = (await lies(A, 'kostenberechnung')).modell_bauteile;
  assert.deepEqual([b?.modell, b?.stand, b?.summe_netto, b?.davon_angebot], ['Werkzeughaus.ifczip', '2026-12-20', '9000.00', '9000.00'], JSON.stringify(b));
  assert.equal(b.bauteile.length, 2);
  assert.match(b.bauteile[1], /BO-01.*steht nicht in der Kostenberechnung; E-01 Boden Flure: entschieden \(Variante A\); Produkt: /);
  // «noch offen» sagt die Antwort nur, wenn sie die Vergaben des Projekts gelesen hat (JSON-Pfade in office_vergaben und office_kostenvergleiche).
  assert.match(b.bauteile[0], /; Gewerk Rohbau \(Beton- und Maurerarbeiten\), noch offen$/);
});
await pruefe('Projektleitung: Kostenvergleich, Vergabe, Produkte, Hersteller', async () => {
  const kv = await lies(A, 'kostenvergleich');
  assert.equal(kv.inhalt[0].summen.bieter.b2.rang, 1, JSON.stringify(kv).slice(0, 800));
  const vg = await lies(A, 'vergabe', { ve: '5' });
  assert.equal(vg.vergaben[0].lv.summe_netto, '2000.00', JSON.stringify(vg).slice(0, 800));
  assert.deepEqual(vg.vergaben[0].lv.kostenkontrolle[0], { kg: '334', lv_netto: '2000.00', vorgabe_netto: '1500.00', abweichung_netto: '500.00', abweichung_prozent: 33.33 });
  assert.deepEqual([vg.vergaben[0].angebote[0].rang, vg.vergaben[0].angebote[0].geprueft_netto], [1, '2100.00'], 'wie im Preisspiegel');
  assert.deepEqual(vg.vergaben[0].termine, { versand: '2026-12-01', angebotsfrist: '2026-12-15' });
  const pr = await lies(A, 'produkte');
  assert.equal(pr.produkte_gesamt, 1, 'verworfene nicht');
  assert.equal(pr.produkte[0].code, 'BO-01');
  assert.deepEqual(pr.produkte[0].preise, [{ art: 'angebot_eingebaut', betrag: '89', einheit: 'm²', stand: '2026-11-20', kg: '352', fuer: 'dieses Projekt' }]);
  const he = await lies(A, 'hersteller');
  assert.equal(he.hersteller[0].firma, 'Muster-Parkett GmbH');
  assert.deepEqual(he.hersteller[0].kontakte, [{ art: 'muster', datum: '2026-11-18', notiz: 'Muster bis KW 48' }]);
});
await pruefe('Kostenverfolgung: das Team liest Prognose, Auftrag, Nachträge und Rechnungen; wer nicht dazugehört, erfährt nur das', async () => {
  const klar = x => JSON.parse(JSON.stringify(x).replace(/[\u00a0\u202f]/g, ' ')), r = klar(await lies(C, 'kostenverfolgung'));
  assert.deepEqual([r.status, r.budget_ist, r.budget_netto, r.prognose_netto, r.unterschied_netto, r.abgerechnet_netto], ['ok', 'die Kostenberechnung, wie sie heute steht', '9000.00', '11400.00', '2400.00', '800.00'], JSON.stringify(r).slice(0, 1200));
  assert.deepEqual(r.warum, ['Entscheidungen der Bauherrschaft: +300 € (Insektenschutz)', 'Im Budget nicht vorgesehen: +2.100 € (Fenster)']);
  assert.deepEqual(r.zu_tun, ['Zahlung offen: 1. Abschlag, 05 Fenster, 932,96 € brutto' + (new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' }) <= '2027-01-21' ? ', mit Skonto bis 21.01.2027' : '') + (new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' }) > '2027-02-01' ? ', war fällig am ' : ', fällig am ') + '01.02.2027', 'Nachtrag entscheiden: N1 Insektenschutz, 05 Fenster, 300 € netto']);
  const e = klar(await lies(A, 'kostenverfolgung', { ve: '5' })).vergabeeinheiten;
  assert.equal(e.length, 1); assert.deepEqual([e[0].firma, e[0].auftrag_netto, e[0].auftrag_am, e[0].lv_netto], ['Muster-Fensterbau', '2100.00', '2026-12-18', '2000.00'], JSON.stringify(e));
  assert.match(e[0].rechnungen[0], /^1\. Abschlag \(Nr\. R-7\), eingegangen am 11\.01\.2027: bis dahin geleistet 800 € netto, davon neu 800 €; geprüft, zu zahlen 932,96 € brutto, Skonto bis 21\.01\.2027, fällig am 01\.02\.2027$/);
  const fremd = await lies(B, 'kostenverfolgung'); assert.equal(fremd.status, 'nur_projektteam'); assert.ok(!/netto/.test(JSON.stringify(fremd)), 'keine Zahl, die ohne die Aufträge falsch wäre');
});
await pruefe('Team: Mustermappe, Pages und Controlling (ohne Kalkulationssatz, Gehälter, Stunden)', async () => {
  const mm = await lies(C, 'mustermappe');
  assert.equal(mm.mappen?.[0]?.titel, 'Mustermappe Bodenbeläge', JSON.stringify(mm));
  assert.equal(mm.mappen[0].offen, 1);
  assert.deepEqual(mm.mappen[0].punkte.map(p => p.nr), ['E-01', 'E-02'], 'Positionen aus der Entscheidungsliste');
  assert.equal(mm.mappen[0].punkte[0].varianten[0].anforderungen, '2 von 2 erfüllt');
  // Mit dem Modell des Projekts: welcher Belag in welchem Raum liegt, gegen die Fläche der Liste.
  assert.deepEqual([mm.belaege_am_modell?.strategien?.[0]?.belaege, mm.belaege_am_modell?.strategien?.[0]?.ohne_belag], [['E-01 BO-01 Eiche: 24,4 m² (in der Liste 20 m²); 0.01 Flur 24,4 m²'], '0.02 Werkraum 56,0 m²'], JSON.stringify(mm.belaege_am_modell));
  const pg = await lies(C, 'pages');
  assert.equal(pg.seite?.terminplan_verbunden, true, JSON.stringify(pg));
  assert.equal(pg.seite.bereiche.kosten, false);
  assert.equal(pg.seite.bereiche.fragen, false);
  assert.deepEqual(pg.fragen?.map(f => [f.von, f.frage, f.antwort || '']), [['Bauherrschaft', 'Wann beginnt der Rohbau?', '']], 'Fragen mit den Rechten der Person, ohne Namen; Zurückgenommenes nicht');
  assert.doesNotMatch(JSON.stringify(pg), /Frau Muster/);
  assert.deepEqual(pg.planstaende, [{ titel: 'Vorentwurf', art: 'praesentation', datum: '2026-09-22', sichtbar_fuer: 'Bauherrschaft' }]);
  anfragen.length = 0;
  const co = await lies(C, 'controlling');
  assert.deepEqual(co.pakete?.[0]?.leistungsstand, { stichtag: '2026-11-30', prozent: '45' }, JSON.stringify(co));
  assert.equal(co.pakete[0].zahlungen[0].netto, '30000');
  assert.doesNotMatch(JSON.stringify(co), /kalkulationssatz|"87"/);
  assert.ok(!anfragen.some(t => /saetze|stunden|einstellungen/.test(t)));
});
await pruefe('Mitglied ohne Team: liest, was im Office alle lesen; Pages, Mustermappe und Controlling nicht', async () => {
  const plan = await lies(B, 'terminplan'); assert.equal(plan.status, 'ok'); assert.equal(plan.karten_mit_anderer_frist.anzahl, 1, 'Planner und Terminplan sehen alle Mitglieder des Office');
  assert.equal((await lies(B, 'vergabe')).status, 'ok');
  assert.equal((await lies(B, 'pages')).status, 'keine_pages');
  assert.equal((await lies(B, 'mustermappe')).status, 'keine_mustermappe');
  assert.equal((await lies(B, 'controlling')).status, 'kein_controlling');
});
await pruefe('Kein Office-Mitglied: nicht einmal das Projekt', async () => {
  const r = await lies(D, 'terminplan');
  assert.equal(r.status, 'project_not_found');
  assert.deepEqual(r.kandidaten, []);
});
console.log(gezaehlt + ' von 8 Prüfungen bestanden.');
if (gezaehlt !== 8) process.exitCode = 1;
