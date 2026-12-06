// Nachrichten im Office (30.11.2026). Gari, 29.11. (23:35): «Sí, empieza por los avisos para todos y el chat, con Bernried
// como piloto. El chat que funcione como Slack o Teams, como tú prefieras». Geprüft werden der reine Kern (Tage, Gruppen,
// Erwähnungen, Text mit Links, immer maskiert), die Seite, ihre Einbindung und die Migration. Rechte, Fäden und
// Mitteilungen prüft tests/sql/office-nachrichten-acceptance.sql in CI; die Seite tests/browser/office-nachrichten.chromium.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const K = require('../app/office-nachrichten-kern.js');
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const sql = read('supabase/migrations/20261129232648_office_nachrichten.sql');
const seite = read('app/office-nachrichten.js');
const ohneKommentar = s => s.replace(/--.*$/gm, '');

const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', C = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const leute = [{user_id: A, name: 'Edgar Martínez'}, {user_id: B, name: 'Antonia'}, {user_id: C, name: 'Anna Maria Huber'}];

test('Tage und Uhrzeiten in Berlin', () => {
  const jetzt = new Date('2026-11-30T10:00:00Z');
  assert.equal(K.tagLabel('2026-11-30T06:00:00Z', jetzt), 'Heute');
  assert.equal(K.tagLabel('2026-11-29T23:30:00Z', jetzt), 'Heute', '00:30 in Berlin ist schon der 30.');
  assert.equal(K.tagLabel('2026-11-29T22:30:00Z', jetzt), 'Gestern', '23:30 in Berlin ist noch der 29.');
  assert.equal(K.tagLabel('2026-11-29T12:00:00Z', jetzt), 'Gestern');
  assert.equal(K.tagLabel('2026-11-26T12:00:00Z', jetzt), 'Donnerstag, 26. November');
  assert.equal(K.tagLabel('2025-12-31T12:00:00Z', jetzt), 'Mittwoch, 31. Dezember 2025');
  assert.equal(K.uhrzeit('2026-11-30T13:03:00Z'), '14:03');
  assert.equal(K.uhrzeit('kein Datum'), '');
});

test('Nachrichten derselben Person innerhalb von fünf Minuten sind eine Gruppe; dazwischen die Tage', () => {
  const n = (id, user, t) => ({id, user_id: user, created_at: t});
  const g = K.gruppieren([n(1, A, '2026-11-29T10:00:00Z'), n(2, A, '2026-11-29T10:04:00Z'), n(3, A, '2026-11-29T10:10:00Z'),
    n(4, B, '2026-11-29T10:11:00Z'), n(5, B, '2026-11-30T08:00:00Z')], new Date('2026-11-30T10:00:00Z'));
  assert.deepEqual(g.map(x => x.typ === 'tag' ? x.label : x.nachrichten.map(m => m.id).join(',')),
    ['Gestern', '1,2', '3', '4', 'Heute', '5']);
});

test('Erwähnungen: voller Name oder eindeutiger Vorname, an einer Wortgrenze', () => {
  assert.deepEqual(K.erwaehnungenAus('@Antonia kannst du schauen?', leute), [B]);
  assert.deepEqual(K.erwaehnungenAus('Danke @Edgar, und (@Anna Maria Huber).', leute).sort(), [A, C].sort());
  assert.deepEqual(K.erwaehnungenAus('Frag @Anna.', leute), [C], 'der Vorname reicht, wenn er eindeutig ist');
  assert.deepEqual(K.erwaehnungenAus('mail an info@Antonia.de', leute), [], 'keine Mail-Adresse');
  assert.deepEqual(K.erwaehnungenAus('@Antonias Liste', leute), [], 'nicht mitten im Wort');
  const zwei = [...leute, {user_id: 'd', name: 'Antonia Weber'}];
  assert.deepEqual(K.erwaehnungenAus('@Antonia hallo', zwei), [B], 'bei zwei Antonias gilt nur der volle Name');
  assert.deepEqual(K.erwaehnungImGange('Hallo @Ant', 10), {start: 6, suche: 'Ant'});
  assert.equal(K.erwaehnungImGange('mail@Ant', 8), null);
  assert.deepEqual(K.vorschlaege(leute, 'an', A).map(m => m.name), ['Antonia', 'Anna Maria Huber']);
  assert.deepEqual(K.vorschlaege(leute, 'ed', A).map(m => m.name), [], 'man selbst steht nie in der Liste');
});

test('Text wird immer erst maskiert; Links nur http und https; Erwähnungen markiert', () => {
  const h = K.textHtml('<img src=x onerror=alert(1)> @Antonia siehe https://example.com/plan?a=1&b=2. javascript:alert(1)\nzweite Zeile', leute, B);
  assert.ok(h.startsWith('&lt;img src=x onerror=alert(1)&gt;'));
  assert.ok(h.includes('<span class="nn-erwaehnung nn-ich">@Antonia</span>'));
  assert.ok(h.includes('<a href="https://example.com/plan?a=1&amp;b=2" target="_blank" rel="noopener noreferrer">https://example.com/plan?a=1&amp;b=2</a>.'));
  assert.ok(!h.includes('<a href="javascript'));
  assert.ok(h.includes('<br>zweite Zeile'));
  assert.equal(K.textHtml('"\'', []), '&quot;&#39;');
});

test('Liste: Vorschau, Initialen, Größen, Zusammenführen', () => {
  const namen = {[A]: 'Edgar Martínez', [B]: 'Antonia'};
  assert.equal(K.vorschau({user_id: B, text: 'Hallo  zusammen'}, A, namen), 'Antonia: Hallo zusammen');
  assert.equal(K.vorschau({user_id: A, text: 'x'}, A, namen), 'Du: x');
  assert.equal(K.vorschau({user_id: B, text: '', geloescht: true}, A, namen), 'Antonia: Nachricht gelöscht');
  assert.equal(K.vorschau({user_id: B, text: '', dateien: 1}, A, namen), 'Antonia: Datei');
  assert.equal(K.vorschau(null, A, namen), 'Noch keine Nachricht');
  assert.equal(K.initialen('Edgar Martínez'), 'EM');
  assert.equal(K.initialen('Antonia'), 'A');
  assert.equal(K.groesse(2.3 * 1048576), '2,3 MB');
  const z = K.zusammen([{id: 1, created_at: '2026-11-30T10:00:00Z', text: 'a'}], [{id: 1, text: 'b'}, {id: 2, created_at: '2026-11-30T09:00:00Z'}]);
  assert.deepEqual(z.map(x => [x.id, x.text]), [[2, undefined], [1, 'b']]);
  assert.equal(K.sicherDateiname('Grundriss EG (v2).pdf'), 'Grundriss-EG-v2-.pdf');
});

test('die Seite schreibt nur über die Funktionen der Datenbank und zeigt Nachrichten nur maskiert', () => {
  for (const f of ['office_chat_uebersicht', 'office_chat_moeglich', 'office_chat_senden', 'office_chat_gelesen',
    'office_chat_bearbeiten', 'office_chat_loeschen', 'office_chat_mitteilungen', 'office_chat_direkt', 'office_chat_projekt_einrichten'])
    assert.ok(seite.includes(`rpc('${f}'`), f);
  assert.doesNotMatch(seite, /from\('office_chat_[a-z]+'\)\.(insert|update|upsert|delete)/, 'keine direkten Schreibzugriffe');
  assert.match(seite, /K\.textHtml\(n\.text,mitglieder\(n\.chat_id\),ich\)/);
  // Roh nur an einer Stelle: im Zitat, das als Text ins Eingabefeld des Assistenten geht, nie ins HTML.
  assert.equal([...seite.matchAll(/\$\{n\.text\}/g)].length, 1);
  assert.match(seite, /const zitat=`[^`]*\$\{n\.text\}[^`]*`;[\s\S]{0,240}feld\.value=zitat\.slice\(0,2000\);/);
  assert.match(seite, /<textarea class="nn-bearbeiten-feld" rows="3" maxlength="8000">\$\{esc\(n\.text\)\}<\/textarea>/);
  // Realtime, und ohne Realtime alle vier Sekunden, solange die Seite offen ist.
  assert.match(seite, /\.on\('postgres_changes',\{event:'\*',schema:'public',table:'office_chat_nachrichten'\}/);
  assert.match(seite, /const ms=offen\?\(realtimeOk\?30000:4000\):\(document\.visibilityState==='visible'\?60000:300000\);/);
  // Dateien landen im Desktop des Projekts, Ordner «Aus dem Chat», höchstens 50 MB.
  assert.match(seite, /eq\('name','Aus dem Chat'\)/);
  assert.match(seite, /const MAX_DATEI=50\*1024\*1024;/);
  // Dem eigenen Assistenten geben.
  assert.match(seite, /window\.ISABELLA_APP\?\.show\?\.\('assistant'\)/);
  assert.match(seite, /KI\('An \{wen\}'\)/);
});

test('Einbindung: Seite, Leiste, Menü, Abschnitt der App', () => {
  const index = read('app/index.html'), shell = read('app/shell.js'), app = read('app/app.js');
  for (const v of ['./office-nachrichten.css?v=4', './office-nachrichten-kern.js?v=1', './office-nachrichten.js?v=3', './shell.js?v=office77', './app.js?v=office84'])
    assert.ok(index.includes(v), v);
  assert.ok(index.indexOf('office-nachrichten-kern.js') < index.indexOf('office-nachrichten.js?'), 'erst der Kern');
  assert.match(shell, /<section id="nachrichtenScreen" class="screen nachrichten-screen" data-screen="nachrichten" aria-label="Nachrichten">/);
  assert.equal((shell.match(/data-nav="nachrichten"[^>]*hidden/g) || []).length, 2, 'Seitenleiste und untere Leiste, erst sichtbar mit Chat');
  assert.match(shell, /<a class="drawer-link" href="#section=nachrichten" data-office-nachrichten hidden>Nachrichten<\/a>/);
  assert.match(app, /'mitglieder','nachrichten'\];/);
  assert.match(app, /if\(name==='nachrichten'\)whenLoaded\(\(\)=>\{if\(state\.screen==='nachrichten'\)void window\.TBA_OFFICE_NACHRICHTEN\?\.zeigen\?\.\(\)\}\);/);
});

test('Migration: Team liest, nur Funktionen schreiben, Mitteilungen zu den Zeiten, nichts gelöscht', () => {
  const s = ohneKommentar(sql);
  assert.doesNotMatch(s, /\b(drop|truncate|delete\s+from|alter\s+table\s+[^;]*\bdrop\b)/i, 'nichts wird gelöscht');
  for (const t of ['office_chats', 'office_chat_teilnehmer', 'office_chat_nachrichten', 'office_chat_lesestand'])
    assert.match(s, new RegExp(`alter table public\\.${t} enable row level security`));
  assert.match(s, /revoke all on public\.office_chats, public\.office_chat_teilnehmer, public\.office_chat_nachrichten, public\.office_chat_lesestand\n\s+from public, anon, authenticated;/);
  assert.match(s, /grant select on public\.office_chats, public\.office_chat_teilnehmer, public\.office_chat_nachrichten, public\.office_chat_lesestand\n\s+to authenticated;/);
  assert.doesNotMatch(s, /grant (insert|update|delete|all)[^;]*office_chat/i);
  for (const m of s.matchAll(/create or replace function ([a-z_.]+)\([^)]*\)[\s\S]*?\nas \$\$/g)) {
    assert.match(m[0], /security definer/, m[1]);
    assert.match(m[0], /set search_path = ''/, m[1]);
  }
  // Ein Projekt-Chat entsteht durch die Projektleitung aus dem Team; Direktnachrichten nur im Versuch.
  assert.match(s, /if not private\.office_leads_project\(p_project\) then/);
  assert.match(s, /or not private\.office_chat_nutzer\(x\)\) then/);
  // Mitteilungen: Ziel, Zeiten, 30 Sekunden Aufschub, zusammengefasst, gelesen fällt weg.
  assert.match(s, /continue when not private\.office_push_hat_ziel\(v_an\);/);
  assert.match(s, /v_wann := private\.office_push_zeitpunkt\(v_an, now\(\) \+ interval '30 seconds'\);/);
  assert.match(s, /'chat:' \|\| p_chat::text \|\| ':' \|\| v_an::text \|\| ':' \|\| v_n\.id::text/);
  assert.match(s, /update public\.office_push_nachrichten set status = 'abgelaufen', ergebnis = jsonb_build_object\('grund', 'gelesen'\)/);
  // Realtime nur, wo es die Veröffentlichung gibt, und nie doppelt.
  assert.match(s, /if exists \(select 1 from pg_publication where pubname = 'supabase_realtime'\)\n\s+and not exists/);
  assert.match(s, /grant execute on function private\.office_chat_darf\(uuid\) to authenticated;/);
  const ci = read('.github/workflows/verify.yml');
  assert.ok(ci.includes('< tests/sql/office-nachrichten-acceptance.sql'));
});
