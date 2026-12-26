// Mitteilungen im Browser und Zeiten je Person (30.11.2026). Gari, 29.11. (23:35): «Sí, empieza por los avisos para todos
// y el chat, con Bernried como piloto». Geprüft werden die reinen Entscheidungen des Versands (welche Adressen, was der
// Browser zeigt, wohin ein Klick führt), der Service Worker, das Manifest, die Seite «Mehr → Mitteilungen», die Funktion
// office-push und die Migration. Rechte und Zeiten prüft tests/sql/office-mitteilungen-acceptance.sql in CI.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as core from '../supabase/functions/office-push/core.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const sql = read('supabase/migrations/20261129232514_office_mitteilungen_browser.sql');
const fn = read('supabase/functions/office-push/index.ts');
const sw = read('app/sw.js');
const modul = read('app/office-mitteilungen.js');
const ohneKommentar = s => s.replace(/--.*$/gm, '');

test('nur Adressen der Push-Dienste der Browser', () => {
  for (const ok of [
    'https://fcm.googleapis.com/fcm/send/abcDEF123-_xyz:APA91bExample',
    'https://updates.push.services.mozilla.com/wpush/v2/gAAAAABexample',
    'https://web.push.apple.com/QH3ExampleTokenForSafariAndIphone',
    'https://wns2-par02p.notify.windows.com/w/?token=BQYAAABexample'
  ]) assert.equal(core.endpunktErlaubt(ok), true, ok);
  for (const nein of [
    'http://fcm.googleapis.com/fcm/send/abcDEF123-_xyz:APA91bExample',
    'https://fcm.googleapis.com.example.invalid/fcm/send/abcdefghijk',
    'https://user@fcm.googleapis.com/fcm/send/abcdefghijklmnopq',
    'https://example.invalid/push/abcdefghijklmnopqrstuvwxyz',
    'https://notify.windows.com.example.invalid/w/?token=abcdefghij',
    'https://fcm.googleapis.com/fcm/send/abc def ghi jkl mno pqr',
    'https://fcm.googleapis.com/x',
    '', null
  ]) assert.equal(core.endpunktErlaubt(nein), false, String(nein));
  // Dieselbe Regel steht in der Datenbank.
  assert.ok(sql.includes(String.raw`(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)`));
  assert.ok(core.WEB_PUSH_DIENSTE.source.includes(String.raw`(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)`));
});

test('was der Browser zeigt und wohin ein Klick führt', () => {
  const chat = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  assert.deepEqual(core.webInhalt({id: 'n1', ziel: 'chat', quelle_id: chat, titel: 'Anna · 2701 Haus am Hang', text: 'Kannst du kurz schauen?'}),
    {title: 'Anna · 2701 Haus am Hang', body: 'Kannst du kurz schauen?', url: './#section=nachrichten&chat=' + chat, tag: 'chat-' + chat});
  assert.equal(core.webZiel({ziel: 'romy', dedupe: 'anfrage:123'}), './#section=feed');
  assert.equal(core.webZiel({ziel: 'romy', dedupe: 'nachricht:1'}), './#section=assistant');
  assert.equal(core.webZiel({ziel: 'chat', quelle_id: 'keine-uuid'}), './#section=assistant', 'nur eine echte Kennung führt in den Chat');
  const lang = core.webInhalt({id: 'n2', titel: 'x'.repeat(200), text: 'y'.repeat(900)});
  assert.equal(lang.title.length, 80);
  assert.equal(lang.body.length, 600);
  assert.equal(lang.tag, 'office-n2');
});

test('Haltezeit beim Push-Dienst und was eine Antwort bedeutet', () => {
  const jetzt = Date.UTC(2026, 10, 30, 8, 0, 0);
  assert.equal(core.webTtl(new Date(jetzt + 2 * 3600e3).toISOString(), jetzt), 7200);
  assert.equal(core.webTtl(new Date(jetzt + 10e3).toISOString(), jetzt), 60, 'mindestens eine Minute');
  assert.equal(core.webTtl(new Date(jetzt + 9 * 86400e3).toISOString(), jetzt), 172800, 'höchstens zwei Tage');
  assert.equal(core.webTtl('kein Datum', jetzt), 3600);
  assert.equal(core.webEinordnen(404), 'geraet_weg');
  assert.equal(core.webEinordnen(410), 'geraet_weg');
  for (const s of [0, 408, 429, 500, 503]) assert.equal(core.webEinordnen(s), 'spaeter', String(s));
  for (const s of [400, 401, 403, 413]) assert.equal(core.webEinordnen(s), 'fehler', String(s));
  const paar = {publicKey: 'B' + 'a'.repeat(86), privateKey: 'k'.repeat(43)};
  assert.deepEqual(core.vapidAusSpeicher(JSON.stringify(paar)), paar);
  assert.equal(core.vapidAusSpeicher(JSON.stringify({publicKey: paar.publicKey})), null);
  assert.equal(core.vapidAusSpeicher('kaputt'), null);
});

test('der Service Worker zeigt nur Mitteilungen und speichert nichts zwischen', () => {
  assert.match(sw, /self\.addEventListener\('push'/);
  assert.match(sw, /self\.addEventListener\('notificationclick'/);
  assert.doesNotMatch(sw, /addEventListener\('fetch'|caches\.|importScripts/, 'kein fetch-Handler, kein Cache');
  assert.match(sw, /if \(ziel\.origin !== basis\.origin \|\| !ziel\.pathname\.startsWith\(basis\.pathname\)\) ziel = basis;/);
  assert.match(sw, /offen\.postMessage\(\{typ: 'office-ziel', hash: ziel\.hash\}\)/);
});

test('das Office lässt sich als App auf den Home-Bildschirm legen', () => {
  const m = JSON.parse(read('app/office.webmanifest'));
  assert.equal(m.name, 'TBA Office');
  assert.equal(m.start_url, '/app/');
  assert.equal(m.id, '/app/');
  assert.equal(m.scope, '/', 'die Anmeldung auf der Startseite bleibt in der App');
  assert.equal(m.display, 'standalone');
  const index = read('app/index.html');
  for (const v of ['<link rel="manifest" href="./office.webmanifest?v=2">', '<link rel="apple-touch-icon" href="./apple-touch-icon.png?v=2">',
    '<link rel="icon" href="./icon-32.png?v=3" sizes="32x32" type="image/png">',
    './office-mitteilungen.css?v=1', './office-mitteilungen.js?v=2', './shell.js?v=office100'])
    assert.ok(index.includes(v), v);
  assert.ok(index.indexOf('./office-mitteilungen.js') > index.indexOf('./shell.js'), 'das Menü steht schon, wenn das Modul es bindet');
  assert.match(read('app/shell.js'), /<a class="drawer-link" href="#mitteilungen" data-office-mitteilungen>Mitteilungen<\/a>/);
});

test('«Mehr → Mitteilungen»: einschalten, abmelden, Test, Zeiten', () => {
  for (const v of ["rpc('office_push_browser_anmelden'", "rpc('office_push_browser_abmelden'", "rpc('office_push_test')",
    "rpc('office_push_zeiten_setzen'", "functions.invoke('office-push',{body:{aktion:'web_schluessel'}})",
    "register('./sw.js',{scope:'./'})", 'userVisibleOnly:true'])
    assert.ok(modul.includes(v), v);
  // In der Window-App (iPhone) kommen Mitteilungen über APNs: hier wird nichts angemeldet.
  assert.match(modul, /if\(nativ\(\)\)throw new Error\('In der Window-App kommen die Mitteilungen über das iPhone\.'\)/);
  assert.match(modul, /async function auffrischen\(\)\{\n\s*if\(nativ\(\)\)return;/);
  // Ein anderer Schlüssel des Office: neu anmelden statt still zu scheitern.
  assert.match(modul, /if\(abo&&!gleicherSchluessel\(abo,key\)\)\{try\{await abo\.unsubscribe\(\)\}catch\{\}abo=null\}/);
  // Nur Ziele der Form #section=…; nie Text aus der Mitteilung ungeprüft in die Adresse.
  assert.match(modul, /\/\^#section=\[a-z\]\+\(&\[a-z\]\+=\[A-Za-z0-9-\]\+\)\*\$\/\.test\(hash\)/);
  // Kein Zustand im Klick, der nach einem await fehlt (currentTarget ist dann null).
  assert.doesNotMatch(modul, /await[^;]*;[^}]*e\.currentTarget/);
});

test('der Name des Browsers in der Liste der Geräte', () => {
  const ctx = {window: {}, document: {querySelectorAll: () => [], getElementById: () => null},
    navigator: {userAgent: ''}, localStorage: {getItem() {}, setItem() {}, removeItem() {}}, location: {hash: ''}};
  ctx.window.addEventListener = () => {};
  vm.runInNewContext(modul.replace(/window\.addEventListener\(/g, 'window.addEventListener('), ctx);
  const name = ctx.window.TBA_OFFICE_MITTEILUNGEN.geraetName;
  assert.equal(name('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0 Safari/537.36 Edg/142.0'), 'Edge · Windows');
  assert.equal(name('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0 Safari/537.36'), 'Chrome · Windows');
  assert.equal(name('Mozilla/5.0 (Windows NT 10.0; rv:145.0) Gecko/20100101 Firefox/145.0'), 'Firefox · Windows');
  assert.equal(name('Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1'), 'Safari · iPhone');
});

test('office-push: der Browser fragt mit seiner Anmeldung, der Versand mit dem Geheimnis', () => {
  const zweig = fn.indexOf('if(body?.aktion==="web_schluessel")');
  const geheimnis = fn.indexOf('geheimnisPasst(String(body?.secret');
  assert.ok(zweig > 0 && geheimnis > zweig);
  assert.match(fn, /const \{data:benutzer,error\}=await sb\.auth\.getUser\(token\);/);
  assert.match(fn, /if\(!mitglied\?\.is_active\)return antwort\(403,\{error:"not_a_member"\},CORS\);/);
  assert.match(fn, /const ORIGIN="https:\/\/tbarchitekten\.github\.io";/);
  assert.match(fn, /if\(origin&&origin!==ORIGIN\)return antwort\(403,\{error:"origin_forbidden"\},CORS\);/);
  // Das Schlüsselpaar entsteht in der Funktion und liegt in der Datenbank, nie im Repository.
  assert.match(fn, /upsert\(\{key:VAPID_SCHLUESSEL,[\s\S]*?\{onConflict:"key",ignoreDuplicates:true\}\)/);
  assert.doesNotMatch(fn, /privateKey:"[A-Za-z0-9_-]{20,}"/);
  // Nur erlaubte Adressen werden angefragt; eine fremde wird abgemeldet.
  assert.ok(fn.indexOf('if(!endpunktErlaubt(b.endpoint)){') < fn.indexOf('await sendPushNotification('));
  assert.match(fn, /\{ttl:webTtl\(n\.gueltig_bis\),urgency:"normal",timeoutMs:15000\}/);
  assert.match(fn, /if\(!angenommen\)\n\s*await sb\.from\("office_push_browser"\)\.update\(\{aktiv:false/);
  assert.doesNotMatch(fn, /console\.(log|info|debug)/);
  for (const m of fn.matchAll(/console\.error\(([^)]*)\)/g))
    assert.doesNotMatch(m[1].replace(/"[^"]*"/g, ''), /\b(jwt|p8|keyId|schluessel|apns_token|versiegelt|body|endpoint|p256dh|auth_key|privateKey)\b|\.text\b/,
      'nichts Geheimes oder Persönliches ins Protokoll');
});

test('Migration: eigene Zeilen lesen ohne Adresse und Schlüssel, schreiben nur über die Funktionen, nichts gelöscht', () => {
  const s = ohneKommentar(sql);
  assert.doesNotMatch(s, /\b(drop|truncate|delete\s+from|alter\s+table\s+[^;]*\bdrop\b)/i, 'nichts wird gelöscht');
  for (const t of ['office_push_browser', 'office_push_zeiten'])
    assert.match(s, new RegExp(`alter table public\\.${t} enable row level security`));
  assert.match(s, /revoke all on public\.office_push_browser, public\.office_push_zeiten from public, anon, authenticated;/);
  const spalten = s.match(/grant select \(([^)]*)\) on public\.office_push_browser to authenticated/)[1];
  assert.doesNotMatch(spalten, /endpoint|p256dh|auth_key/);
  // Jede Funktion mit festem Suchpfad; die drei bestehenden fragen nach dem Ziel statt nur nach dem iPhone.
  for (const m of s.matchAll(/create or replace function ([a-z_.]+)\([^)]*\)[\s\S]*?\nas \$\$/g))
    assert.match(m[0], /set search_path = ''/, m[1]);
  assert.equal((s.match(/private\.office_push_hat_ziel\(/g) || []).length, 5, 'Definition, drei Aufrufe und das Entziehen der Rechte');
  assert.doesNotMatch(s, /from public\.office_push_geraete g where g\.user_id = (v_uid|new\.user_id|v_an) and g\.aktiv\) then/);
  assert.match(s, /v_wann := private\.office_push_zeitpunkt\(v_an, now\(\)\);/);
  assert.match(s, /'Testmitteilung: Die Mitteilungen kommen auf deinen angemeldeten Geräten an\.'/);
  for (const f of ['office_push_browser_anmelden(text, text, text, text)', 'office_push_browser_abmelden(text)',
    'office_push_zeiten_setzen(boolean, time, time, smallint[])', 'office_push_test()']) {
    assert.ok(s.includes(`revoke all on function public.${f} from public, anon;`), f);
    assert.ok(s.includes(`grant execute on function public.${f} to authenticated;`), f);
  }
  for (const f of ['office_push_endpunkt_erlaubt(text)', 'office_push_zeitpunkt(uuid, timestamptz)', 'office_push_hat_ziel(uuid)'])
    assert.ok(s.includes(`revoke all on function private.${f} from public, anon, authenticated;`), f);
  const ci = read('.github/workflows/verify.yml');
  assert.ok(ci.includes('< tests/sql/office-mitteilungen-acceptance.sql'));
  assert.ok(ci.includes("- 'tests/sql/office-mitteilungen-*.sql'"));
});
