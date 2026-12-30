// Vorabzüge für die Muster (05.12.2026, Gari: «Construye la bandeja así»): ein Assistent außerhalb des Office (zuerst Dot)
// schlägt über den Muster-Connector Änderungen an Produktbibliothek und Herstellerkatalog vor; erst die Person übernimmt
// sie im Chat. Diese Tests lesen die Migration und den Chat; das Verhalten in der Datenbank prüft
// tests/sql/office-muster-vorschlaege-acceptance.sql, den Chat im Browser tests/browser/office-muster-vorschlaege.chromium.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const SQL = read('supabase/migrations/20261205170000_office_muster_vorschlaege.sql');
const code = SQL.replace(/--[^\n]*/g, '');

test('Tabelle: lesen nur die eigenen, niemand schreibt direkt; nichts Destruktives', () => {
  assert.match(SQL, /create policy office_muster_vorschlaege_lesen on public\.office_muster_vorschlaege\n  for select to authenticated using \(user_id = \(select auth\.uid\(\)\)\);/);
  assert.match(SQL, /revoke all on public\.office_muster_vorschlaege from anon, authenticated;\ngrant select on public\.office_muster_vorschlaege to authenticated;/);
  assert.equal((SQL.match(/create policy/g) || []).length, 1, 'nur Lesen');
  assert.ok(!/\b(drop\s+(table|schema|policy|column|database|view|materialized|trigger|index|function|type|extension)|truncate\b|delete\s+from)/i.test(code));
  for (const f of ['office_muster_vorschlaege_einreichen(jsonb, text)', 'office_muster_vorschlaege_uebernehmen(uuid[])', 'office_muster_vorschlaege_ablehnen(uuid[])']) {
    assert.ok(SQL.includes(`revoke all on function public.${f} from public, anon;\ngrant execute on function public.${f} to authenticated;`), f);
  }
  for (const f of ['office_mv_text(jsonb)', 'office_mv_seite(jsonb)', 'office_muster_vorschlag_pruefen(jsonb)', 'office_muster_vorschlag_nachricht_abschliessen(uuid[])'])
    assert.ok(SQL.includes(`revoke all on function private.${f} from public, anon, authenticated;`), f);
  assert.equal((SQL.match(/security definer\nset search_path = ''/g) || []).length, 5, 'jede Funktion mit festem Suchpfad');
});

test('Was vorgeschlagen werden darf: Bibliothek und Katalog, nie Status, Prüfung, Kontakte oder Notizen', () => {
  assert.match(SQL, /if k not in \('typ', 'kategorie', 'name', 'hersteller', 'hersteller_id', 'serie', 'familie', 'beschreibung', 'farbe', 'quelle_url'\) then/);
  assert.match(SQL, /if kk not in \('firma', 'typ', 'produkte', 'kategorien', 'website'\) then/);
  const pruefen = SQL.slice(SQL.indexOf('create or replace function private.office_muster_vorschlag_pruefen'), SQL.indexOf('create or replace function public.office_muster_vorschlaege_einreichen'));
  assert.doesNotMatch(pruefen.replace(/--[^\n]*/g, '').replace(/'[^']*'/g, m => /Kontakte|Status|Telefon/.test(m) ? "''" : m),
    /'(telefon|email|adresse|ansprechpartner|notiz|status|geprueft_von|created_by|bestand)'/, 'diese Felder kennt die Prüfung nicht');
  assert.match(SQL, /if v_begr is null then return jsonb_build_object\('fehler', 'Begründung fehlt\.'\);/);
  assert.match(SQL, /'Mindestens eine Quelle: url \(https\), dokument_id mit seite oder titel\.'/);
  assert.match(SQL, /'\^https:\/\/\[\^\[:space:\]\]\+\$'/, 'nur https');
  // Neue Produkte als Entwurf; übernommen wird nur, was sich seither nicht geändert hat.
  assert.match(SQL, /coalesce\(v_f->'fehlend', '\[\]'::jsonb\), v_f->>'farbe', v_f->>'quelle_url', 'entwurf', v_uid\)/);
  assert.equal((SQL.match(/elsif exists \(select 1 from jsonb_object_keys\(r\.vorher\) k where \(v_jetzt->k\) is distinct from \(r\.vorher->k\)\) then\n        v_grund := 'ueberholt';/g) || []).length, 2);
  assert.match(SQL, /if r\.user_id <> v_uid then raise exception 'kein_zugriff' using errcode = '42501'; end if;/);
  assert.match(SQL, /m\.user_id = v_uid and m\.is_active and not m\.must_change_password/);
});

test('Nachricht im Chat: fester Text ohne Freitext des Assistenten, kanonisch, Herkunft «system», eine Mitteilung am Tag', () => {
  const t = SQL.slice(SQL.indexOf("v_text := 'Ein Vorabzug für '"), SQL.indexOf('-- Kanonisch (Fassung 1, global)'));
  assert.doesNotMatch(t, /v_absender|begruendung|titel/, 'kein Freitext im Text der Nachricht');
  assert.match(SQL, /1, 'global', null, 'global', 'system'\)/);
  assert.match(SQL, /'review_proposals', jsonb_build_array\(jsonb_build_object\('kind', 'muster_vorschlag', 'action', 'update',/);
  assert.match(SQL, /'mvorschlag:' \|\| v_uid::text \|\| ':' \|\| to_char\(now\(\) at time zone 'Europe\/Berlin', 'YYYY-MM-DD'\)/);
  assert.match(SQL, /regexp_replace\(coalesce\(p_absender, ''\), '\[\^\[:alnum:\] \.-\]', '', 'g'\)/, 'Absender nur als Name');
});

test('Chat: Vorabzug mit vorher und nachher, Auswahl, Übernehmen und Ablehnen nur über die Datenbank', () => {
  const app = read('app/app.js');
  assert.match(app, /if\(p\.kind==='muster_vorschlag'\)\{const n=musterVorschlagAuswahl\(p\)\.length;return \['Vorabzug übernehmen'/);
  assert.match(app, /if\(p\.kind==='muster_vorschlag'\)return musterVorschlagDetails\(p\);/);
  assert.match(app, /if\(p\.kind==='muster_vorschlag'\)return applyMusterVorschlagProposal\(p\);/);
  assert.equal((app.match(/\|\|p\.kind==='muster_vorschlag'\|\|\(p\.kind==='task'/g) || []).length, 2, 'bestätigt erst nach der Antwort der Datenbank');
  const f = app.slice(app.indexOf('// Vorabzüge (05.12.2026'), app.indexOf('function setAssistantRules'));
  assert.match(f, /await sb\.rpc\('office_muster_vorschlaege_uebernehmen',\{p_ids:nehmen\}\)/);
  assert.match(f, /sb\.rpc\('office_muster_vorschlaege_ablehnen',\{p_ids:lassen\}\)/);
  assert.doesNotMatch(f, /from\('(office_muster_vorschlaege|office_produkte|office_hersteller|office_produkt_preise)'\)/, 'nie direkt in eine Tabelle');
  assert.match(f, /target="_blank" rel="noopener noreferrer"/);
  assert.match(f, /const url=\/\^https:\\\/\\\/\[\^\\s\]\+\$\/\.test/, 'nur https-Links');
  assert.match(read('app/index.html'), /app\.js\?v=office103/);
});
