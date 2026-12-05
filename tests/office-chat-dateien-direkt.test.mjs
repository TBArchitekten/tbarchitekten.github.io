// Nachrichten (01.12.2026, Gari): «porque sale el chatbox diferente al del chat que tengo con samantha? … tiene que ser el
// mismo estilo y el mismo diseño. y estaría bien que en el chat también pueda enviar documentos, como con samantha».
// Das Eingabefeld hat die Gestalt des Assistenten («+» links, Senden rechts, dieselben Tokens), und Dateien gehen in jedem
// Chat: im Projekt-Chat in den Desktop wie bisher, in Direktnachrichten in den privaten Speicher «office-chat-dateien»
// (lesen nur die Teilnehmenden, hochladen nur in den eigenen Ordner, senden nur eigene Dateien, die dort liegen).
// Die Rechte prüft tests/sql/office-chat-dateien-acceptance.sql, das Verhalten tests/browser/office-nachrichten.chromium.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const MIG='supabase/migrations/20261201173238_office_chat_dateien_direkt.sql';

test('Migration: privater Speicher, eine Lese- und eine Hochlade-Regel, nichts überschreiben oder löschen',()=>{
  const sql=read(MIG);
  assert.match(sql,/insert into storage\.buckets \(id, name, public, file_size_limit\)\nvalues \('office-chat-dateien', 'office-chat-dateien', false, 52428800\)\non conflict \(id\) do nothing;/);
  assert.match(sql,/create function private\.office_chat_datei_darf\(p_name text, p_schreiben boolean default false\) returns boolean\nlanguage sql stable security definer set search_path = '' as/);
  // Pfad <chat>/<person>/<datei>, genau drei Teile; nur Direktchats, an denen man teilnimmt; schreiben nur in den eigenen Ordner.
  assert.ok(sql.includes("'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[^/]+$'"));
  assert.match(sql,/where c\.art = 'direkt' and c\.id::text = split_part\(p_name, '\/', 1\)\)/);
  assert.match(sql,/and \(not p_schreiben or split_part\(p_name, '\/', 2\) = \(select auth\.uid\(\)\)::text\)/);
  assert.doesNotMatch(sql,/::uuid\)/,'keine Umwandlung, die an einem fremden Pfad scheitert');
  assert.match(sql,/revoke all on function private\.office_chat_datei_darf\(text, boolean\) from public, anon;/);
  assert.match(sql,/create policy office_chat_dateien_lesen on storage\.objects for select to authenticated\n  using \(bucket_id = 'office-chat-dateien' and private\.office_chat_datei_darf\(name\)\);/);
  assert.match(sql,/create policy office_chat_dateien_hochladen on storage\.objects for insert to authenticated\n  with check \(bucket_id = 'office-chat-dateien' and private\.office_chat_datei_darf\(name, true\)\);/);
  assert.equal((sql.match(/create policy/g)||[]).length,2);
  assert.doesNotMatch(sql,/create policy[^;]*for (update|delete|all)\b/i);
  assert.doesNotMatch(sql,/\b(drop|truncate|delete from|alter table)\b/i,'nichts Bestehendes wird entfernt');
});

test('Senden: im Projekt-Chat wie bisher, in Direktnachrichten nur eigene Dateien aus dem Speicher dieses Chats',()=>{
  const sql=read(MIG),alt=read('supabase/migrations/20261129232648_office_nachrichten.sql');
  const koerper=s=>{const i=s.indexOf('function public.office_chat_senden(');const j=s.indexOf('$$',i);return s.slice(j+2,s.indexOf('$$',j+2))};
  const neu=koerper(sql),vorher=koerper(alt);
  assert.doesNotMatch(neu,/Dateien gibt es nur im Chat eines Projekts/);
  assert.match(neu,/if split_part\(v_pfad, '\/', 1\) <> p_chat::text or split_part\(v_pfad, '\/', 2\) <> v_uid::text\n\s+or split_part\(v_pfad, '\/', 3\) = '' or split_part\(v_pfad, '\/', 4\) <> ''\n\s+or not exists \(select 1 from storage\.objects o where o\.bucket_id = 'office-chat-dateien' and o\.name = v_pfad\) then/);
  assert.match(neu,/v_name := left\(nullif\(btrim\(regexp_replace\(coalesce\(v_datei->>'name', ''\), '\[\[:cntrl:\]\]', '', 'g'\)\), ''\), 200\);/);
  assert.match(neu,/jsonb_build_object\('pfad', v_pfad, 'name', coalesce\(v_name, split_part\(v_pfad, '\/', 3\)\)\)/);
  // Alles andere bleibt, wie es war: Zugang, Antworten, Erwähnungen, Lesestand, Mitteilungen.
  const ohneDateien=s=>s.replace(/-- Dateien[\s\S]*?end loop;\n/,'').replace(/\n  v_pfad text;/,'');
  assert.equal(ohneDateien(neu),ohneDateien(vorher));
  assert.match(sql,/revoke all on function public\.office_chat_senden\(uuid, text, uuid, uuid\[\], jsonb\) from public, anon;\ngrant execute on function public\.office_chat_senden\(uuid, text, uuid, uuid\[\], jsonb\) to authenticated;/);
});

test('Abnahme der Rechte läuft in der Prüfung, mit erfundenen Personen, zurückgerollt',()=>{
  const wf=read('.github/workflows/verify.yml'),t=read('tests/sql/office-chat-dateien-acceptance.sql');
  assert.ok(wf.includes("- 'tests/sql/office-chat-dateien-*.sql'"));
  assert.ok(wf.includes('< tests/sql/office-chat-dateien-acceptance.sql'));
  assert.match(t,/^begin;/m);assert.match(t,/^rollback;\s*$/m);
  assert.match(t,/A_fremder_ordner=verweigert; A_projekt_chat=verweigert; A_tiefer=verweigert; '\n\s+\|\| 'A_kein_chat=verweigert; C_hochladen=verweigert; B_sieht=1; C_sieht=0; A_sendet=Plan EG\.pdf\|ja; ohne_datei=nein; '\n\s+\|\| 'B_fremde_datei=nein; projekt_pfad=nein; anon_sieht=0; '/);
  assert.doesNotMatch(t,/@(?!example\.invalid)[a-z0-9-]+\.[a-z]/i,'nur erfundene Adressen');
});

test('App: hochladen in den eigenen Ordner des Chats, gesendet wird der Pfad, geöffnet über einen kurzen Link',()=>{
  const nn=read('app/office-nachrichten.js');
  assert.match(nn,/const pfad=`\$\{chatId\}\/\$\{uid\}\/\$\{Date\.now\(\)\}-\$\{Math\.random\(\)\.toString\(36\)\.slice\(2,8\)\}-\$\{K\.sicherDateiname\(f\.name\)\}`;/);
  assert.match(nn,/sb\(\)\.storage\.from\('office-chat-dateien'\)\.upload\(pfad,f,\{contentType:f\.type\|\|'application\/octet-stream',upsert:false\}\)/);
  assert.match(nn,/const hoch=c\.art==='projekt'\?await hochladen\(c\.project_id,liste\):await hochladenDirekt\(c\.id,liste\);/);
  assert.match(nn,/\$\{f\.pfad\?`data-nn-datei-pfad="\$\{esc\(f\.pfad\)\}"`:`data-nn-datei-oeffnen="\$\{esc\(f\.id\)\}"`\}/);
  assert.match(nn,/sb\(\)\.storage\.from\('office-chat-dateien'\)\.createSignedUrl\(pfad,900\)/);
  assert.match(nn,/if\(!dateien\.length\|\|!chatVon\(aktiv\)\)return;/);
  assert.doesNotMatch(nn,/In Direktnachrichten lassen sich noch keine/);
});

test('Eingabefeld wie beim Assistenten: «+» links, Senden rechts, dieselben Zeichen und Tokens',()=>{
  const nn=read('app/office-nachrichten.js'),shell=read('app/shell.js'),css=read('app/office-nachrichten.css'),tokens=read('shared/minds-design-tokens.css');
  const plus='<path d="M12 5v14M5 12h14"/>',pfeil='<path d="M12 19V5m-6 6 6-6 6 6"/>';
  assert.ok(shell.includes(plus)&&shell.includes(pfeil),'die Zeichen des Assistenten');
  assert.match(nn,/<div class="nn-eingabe-feld">\n\s+<button type="button" class="nn-anhang" data-nn-anhang title="Datei anhängen, auch mit Strg\+V" aria-label="Datei anhängen">[^\n]*M12 5v14M5 12h14[^\n]*<\/button>\n\s+<input type="file" multiple data-nn-datei hidden>\n\s+<textarea [^\n]*<\/textarea>\n\s+<button type="submit" class="nn-senden" aria-label="Senden" title="Nachricht senden">[^\n]*M12 19V5m-6 6 6-6 6 6[^\n]*<\/button>\n\s+<\/div>/);
  for(const t of ['--m-composer-border:#dce2ea;','--m-composer-button:#f1f4f8;','--m-composer-button-hover:#e6eef9;','--m-composer-icon:#4b5461;',
    '--m-composer-text:#212329;','--m-composer-placeholder:#656870;','--m-composer-shadow:0 1px 6px rgba(32,42,57,.03);',
    '--m-composer-focus-border:rgba(0,98,204,.5);','--m-composer-focus-ring:rgba(0,98,204,.085);'])
    assert.ok(tokens.includes(t),t);
  // Nur Farben aus den Tokens im Eingabefeld der Nachrichten.
  const eingabe=css.split('/* Eingabe */')[1].split('.nn-vorschlaege{')[0];
  assert.doesNotMatch(eingabe,/#[0-9a-f]{3,8}\b|rgba?\(/i);
  // Seit 05.12.2026 kompakt wie die Eingabe des Assistenten (app/chat-eingabe.css): eine Zeile, Akzent aus dem Avatar.
  assert.match(eingabe,/\.nn-eingabe-feld\{display:flex;align-items:flex-end;gap:2px;min-height:48px;padding:4px 5px;border:1px solid var\(--m-composer-border\);border-radius:24px;/);
  assert.match(eingabe,/\.nn-anhang,\.nn-senden\{display:inline-grid;place-items:center;flex:0 0 38px;width:38px;height:38px;/);
  assert.match(eingabe,/\.nn-senden\{background:var\(--m-akzent\);color:var\(--m-auf-akzent\)\}/);
  assert.match(read('app/chat-eingabe.css'),/#assistantScreen \.composer:not\(\.hat-inhalt\) \.send\{display:none!important\}/);
  for(const f of ['app/index.html','app/live/index.html','index.html','terminplan.html','produktbibliothek.html'])
    assert.ok(read(f).includes('minds-design-tokens.css?v=5'),f);
});
