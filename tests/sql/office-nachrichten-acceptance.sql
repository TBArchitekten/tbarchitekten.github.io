-- Abnahme · Nachrichten im Office (Migration office_nachrichten). Erfundene Personen und Projekte; alles wird
-- zurückgerollt. A leitet Projekt P, B ist im Team, C ist Mitglied ohne Team, D ist im Team, aber nicht mehr aktiv.
-- B hat einen Browser angemeldet und bekommt Mitteilungen immer. Geprüft wird:
--  · einen Projekt-Chat richtet nur die Projektleitung aus dem Team ein, ein zweites Mal ist es derselbe;
--  · lesen nur das Team; Direktnachrichten nur zwischen Personen in einem Projekt mit Chat, dieselbe Runde derselbe Chat;
--  · senden: Erwähnungen nur aus dem Chat und nie man selbst; Antworten hängen am Anfang des Fadens; Dateien nur aus dem
--    Desktop des Projekts und nicht in Direktnachrichten; leere und zu lange Nachrichten nicht;
--  · Mitteilungen: 30 Sekunden später, mehrere werden eine, gelesen fallen sie weg, «aus» und «nur Erwähnungen» gelten,
--    eine inaktive Person bekommt keine;
--  · ändern und löschen nur die eigene Nachricht, gelöscht bleibt die Zeile; niemand schreibt die Tabellen direkt;
--  · die Übersicht zeigt Titel, Ungelesenes und Erwähnungen; anon ruft nichts.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('f9800000-0000-4000-8000-00000000000a','authenticated','authenticated','ch-a@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9800000-0000-4000-8000-00000000000b','authenticated','authenticated','ch-b@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9800000-0000-4000-8000-00000000000c','authenticated','authenticated','ch-c@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9800000-0000-4000-8000-00000000000d','authenticated','authenticated','ch-d@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('f9800000-0000-4000-8000-00000000000a','ch-a@example.invalid','Chat A','member',true,false),
 ('f9800000-0000-4000-8000-00000000000b','ch-b@example.invalid','Chat B','member',true,false),
 ('f9800000-0000-4000-8000-00000000000c','ch-c@example.invalid','Chat C','member',true,false),
 ('f9800000-0000-4000-8000-00000000000d','ch-d@example.invalid','Chat D','member',false,false);
insert into public.office_projects(id,number,name,status,projektleiter_id) values
 ('f9800000-0000-4000-8000-0000000000e1','9905','Testhaus Chat','aktiv','f9800000-0000-4000-8000-00000000000a'),
 ('f9800000-0000-4000-8000-0000000000e2','9906','Anderes Haus','aktiv','f9800000-0000-4000-8000-00000000000a');
insert into public.office_project_members(project_id,user_id,added_by) values
 ('f9800000-0000-4000-8000-0000000000e1','f9800000-0000-4000-8000-00000000000a','f9800000-0000-4000-8000-00000000000a'),
 ('f9800000-0000-4000-8000-0000000000e1','f9800000-0000-4000-8000-00000000000b','f9800000-0000-4000-8000-00000000000a'),
 ('f9800000-0000-4000-8000-0000000000e1','f9800000-0000-4000-8000-00000000000d','f9800000-0000-4000-8000-00000000000a'),
 ('f9800000-0000-4000-8000-0000000000e2','f9800000-0000-4000-8000-00000000000a','f9800000-0000-4000-8000-00000000000a');
insert into public.minds_work_files(id,user_id,project_id,name,mime_type,size_bytes,storage_path) values
 ('f9800000-0000-4000-8000-0000000000f1','f9800000-0000-4000-8000-00000000000a','f9800000-0000-4000-8000-0000000000e1','Grundriss EG.pdf','application/pdf',1000,'f9800000-0000-4000-8000-00000000000a/f9800000-0000-4000-8000-0000000000e1/grundriss-eg.pdf'),
 ('f9800000-0000-4000-8000-0000000000f2','f9800000-0000-4000-8000-00000000000a','f9800000-0000-4000-8000-0000000000e2','Fremd.pdf','application/pdf',1000,'f9800000-0000-4000-8000-00000000000a/f9800000-0000-4000-8000-0000000000e2/fremd.pdf');
insert into public.office_push_browser(user_id,endpoint,p256dh,auth_key,geraet) values
 ('f9800000-0000-4000-8000-00000000000b','https://fcm.googleapis.com/fcm/send/chat-b-test-endpoint-0001', 'B' || repeat('Ab1-', 21) || 'Xy', 'Qx7-' || repeat('k', 18), 'Chrome · Windows'),
 ('f9800000-0000-4000-8000-00000000000d','https://fcm.googleapis.com/fcm/send/chat-d-test-endpoint-0001', 'B' || repeat('Ab1-', 21) || 'Xy', 'Qx7-' || repeat('k', 18), 'Chrome · Windows');
insert into public.office_push_zeiten(user_id, immer) values ('f9800000-0000-4000-8000-00000000000b', true);

do $test$
declare
  r text := ''; t text; n integer; chat uuid; chat2 uuid; dm uuid; dm2 uuid; m1 uuid; m2 uuid; m3 uuid; m4 uuid; row public.office_chat_nachrichten;
  a constant uuid := 'f9800000-0000-4000-8000-00000000000a';
  b constant uuid := 'f9800000-0000-4000-8000-00000000000b';
  c constant uuid := 'f9800000-0000-4000-8000-00000000000c';
  d constant uuid := 'f9800000-0000-4000-8000-00000000000d';
  p constant uuid := 'f9800000-0000-4000-8000-0000000000e1';
  f1 constant uuid := 'f9800000-0000-4000-8000-0000000000f1';
  f2 constant uuid := 'f9800000-0000-4000-8000-0000000000f2';
  sub constant text := '{"sub":"%s","role":"authenticated"}';
  erwartet constant text :=
       'b_einrichten=nein; c_einrichten=nein; a_einrichten=ja; nochmal=gleich; a_sieht=1; b_sieht=1; c_sieht=0; '
    || 'c_direkt=nein; a_direkt=ja; b_direkt=gleich; mit_c=nein; allein=nein; dm_b_sieht=1; dm_c_sieht=0; '
    || 'erwaehnt={f9800000-0000-4000-8000-00000000000b}; '
    || 'mitteilung_b=Chat A · 9905 Testhaus Chat|Erwähnt dich: Hallo @Chat B, schau mal|chat|00:00:30; mitteilung_d=0; '
    || 'zusammen=1|9905 Testhaus Chat|2 neue Nachrichten. Zuletzt Chat A: Und noch etwas; gelesen=abgelaufen|gelesen; '
    || 'faden=ja|ja|2; c_senden=nein; c_liest=0; leer=nein; zu_lang=nein; '
    || 'b_aendert_a=nein; a_aendert=Hallo zusammen|ja; a_loescht=|ja|[]; antworten_bleiben=2; '
    || 'datei=[{"id": "f9800000-0000-4000-8000-0000000000f1", "name": "Grundriss EG.pdf"}]; fremde_datei=nein; datei_dm=nein; '
    || 'aus=0; erwaehnungen_ohne=0; erwaehnungen_mit=1; b_direkt_schreiben=nein; b_direkt_aendern=0; '
    || 'uebersicht_b=9905 Testhaus Chat|projekt|5|1|Chat A, Chat B|Chat A; uebersicht_a_dm=Chat B|direkt; '
    || 'moeglich_a=true|1|1; anon=nein; ';
begin
  -- Einrichten: nur die Projektleitung aus dem Team.
  perform set_config('request.jwt.claims', format(sub, b), true);
  execute 'set local role authenticated';
  begin perform public.office_chat_projekt_einrichten(p); r := r || 'b_einrichten=ja; ';
  exception when others then r := r || 'b_einrichten=nein; '; end;
  perform set_config('request.jwt.claims', format(sub, c), true);
  begin perform public.office_chat_projekt_einrichten(p); r := r || 'c_einrichten=ja; ';
  exception when others then r := r || 'c_einrichten=nein; '; end;
  perform set_config('request.jwt.claims', format(sub, a), true);
  chat := public.office_chat_projekt_einrichten(p);
  r := r || 'a_einrichten=' || case when chat is not null then 'ja' else 'nein' end || '; ';
  chat2 := public.office_chat_projekt_einrichten(p);
  r := r || 'nochmal=' || case when chat2 = chat then 'gleich' else 'anders' end || '; ';
  -- Lesen nur das Team.
  select count(*) into n from public.office_chats where id = chat; r := r || 'a_sieht=' || n || '; ';
  perform set_config('request.jwt.claims', format(sub, b), true);
  select count(*) into n from public.office_chats where id = chat; r := r || 'b_sieht=' || n || '; ';
  perform set_config('request.jwt.claims', format(sub, c), true);
  select count(*) into n from public.office_chats where id = chat; r := r || 'c_sieht=' || n || '; ';
  -- Direktnachrichten nur zwischen Personen in einem Projekt mit Chat.
  begin perform public.office_chat_direkt(array[a]); r := r || 'c_direkt=ja; ';
  exception when others then r := r || 'c_direkt=nein; '; end;
  perform set_config('request.jwt.claims', format(sub, a), true);
  dm := public.office_chat_direkt(array[b]);
  r := r || 'a_direkt=' || case when dm is not null then 'ja' else 'nein' end || '; ';
  perform set_config('request.jwt.claims', format(sub, b), true);
  dm2 := public.office_chat_direkt(array[a, b]);
  r := r || 'b_direkt=' || case when dm2 = dm then 'gleich' else 'anders' end || '; ';
  perform set_config('request.jwt.claims', format(sub, a), true);
  begin perform public.office_chat_direkt(array[c]); r := r || 'mit_c=ja; ';
  exception when others then r := r || 'mit_c=nein; '; end;
  begin perform public.office_chat_direkt('{}'::uuid[]); r := r || 'allein=ja; ';
  exception when others then r := r || 'allein=nein; '; end;
  perform set_config('request.jwt.claims', format(sub, b), true);
  select count(*) into n from public.office_chats where id = dm; r := r || 'dm_b_sieht=' || n || '; ';
  perform set_config('request.jwt.claims', format(sub, c), true);
  select count(*) into n from public.office_chats where id = dm; r := r || 'dm_c_sieht=' || n || '; ';

  -- A schreibt im Projekt und erwähnt B (C ist nicht im Chat, A sich selbst nicht).
  perform set_config('request.jwt.claims', format(sub, a), true);
  row := public.office_chat_senden(chat, '  Hallo @Chat B, schau mal  ', null, array[b, c, a]);
  m1 := row.id;
  r := r || 'erwaehnt=' || row.erwaehnt::text || '; ';
  execute 'reset role';
  select titel || '|' || text || '|' || ziel || '|' || (naechster_versuch - now())::text into t
    from public.office_push_nachrichten where user_id = b and dedupe like 'chat:' || chat || ':%';
  r := r || 'mitteilung_b=' || coalesce(t, '-') || '; ';
  select count(*) into n from public.office_push_nachrichten where user_id = d; r := r || 'mitteilung_d=' || n || '; ';
  -- Eine zweite Nachricht: dieselbe Mitteilung, mit Anzahl.
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  row := public.office_chat_senden(chat, 'Und noch etwas');
  m2 := row.id;
  execute 'reset role';
  select count(*)::text || '|' || max(titel) || '|' || max(text) into t
    from public.office_push_nachrichten where user_id = b and status = 'wartet' and dedupe like 'chat:' || chat || ':%';
  r := r || 'zusammen=' || t || '; ';
  -- B liest: die wartende Mitteilung fällt weg.
  perform set_config('request.jwt.claims', format(sub, b), true);
  execute 'set local role authenticated';
  perform public.office_chat_gelesen(chat);
  execute 'reset role';
  select status || '|' || (ergebnis->>'grund') into t from public.office_push_nachrichten where user_id = b and dedupe like 'chat:' || chat || ':%' limit 1;
  r := r || 'gelesen=' || coalesce(t, '-') || '; ';
  -- Fäden: eine Antwort auf eine Antwort hängt am Anfang.
  execute 'set local role authenticated';
  row := public.office_chat_senden(chat, 'Mach ich', m1);
  m3 := row.id;
  row := public.office_chat_senden(chat, 'Erledigt', m3);
  m4 := row.id;
  select case when (select antwort_auf from public.office_chat_nachrichten where id = m3) = m1 then 'ja' else 'nein' end
      || '|' || case when (select antwort_auf from public.office_chat_nachrichten where id = m4) = m1 then 'ja' else 'nein' end
      || '|' || (select antworten from public.office_chat_nachrichten where id = m1) into t;
  r := r || 'faden=' || t || '; ';
  -- C kann weder schreiben noch lesen; leer und zu lang geht nicht.
  perform set_config('request.jwt.claims', format(sub, c), true);
  begin perform public.office_chat_senden(chat, 'Hallo?'); r := r || 'c_senden=ja; ';
  exception when others then r := r || 'c_senden=nein; '; end;
  select count(*) into n from public.office_chat_nachrichten where chat_id = chat; r := r || 'c_liest=' || n || '; ';
  perform set_config('request.jwt.claims', format(sub, b), true);
  begin perform public.office_chat_senden(chat, '   '); r := r || 'leer=ja; ';
  exception when others then r := r || 'leer=nein; '; end;
  begin perform public.office_chat_senden(chat, repeat('x', 8001)); r := r || 'zu_lang=ja; ';
  exception when others then r := r || 'zu_lang=nein; '; end;
  -- Ändern und löschen nur die eigene; gelöscht bleibt die Zeile, die Antworten bleiben.
  begin perform public.office_chat_bearbeiten(m1, 'Von B geändert'); r := r || 'b_aendert_a=ja; ';
  exception when others then r := r || 'b_aendert_a=nein; '; end;
  perform set_config('request.jwt.claims', format(sub, a), true);
  row := public.office_chat_bearbeiten(m1, 'Hallo zusammen');
  r := r || 'a_aendert=' || row.text || '|' || case when row.bearbeitet_am is not null then 'ja' else 'nein' end || '; ';
  row := public.office_chat_loeschen(m1);
  r := r || 'a_loescht=' || row.text || '|' || case when row.geloescht_am is not null then 'ja' else 'nein' end || '|' || row.dateien::text || '; ';
  select count(*) into n from public.office_chat_nachrichten where antwort_auf = m1; r := r || 'antworten_bleiben=' || n || '; ';
  -- Dateien nur aus dem Desktop des Projekts, nicht in Direktnachrichten.
  row := public.office_chat_senden(chat, '', null, '{}', jsonb_build_array(jsonb_build_object('id', f1, 'name', 'egal')));
  r := r || 'datei=' || row.dateien::text || '; ';
  begin perform public.office_chat_senden(chat, 'fremd', null, '{}', jsonb_build_array(jsonb_build_object('id', f2))); r := r || 'fremde_datei=ja; ';
  exception when others then r := r || 'fremde_datei=nein; '; end;
  begin perform public.office_chat_senden(dm, 'datei', null, '{}', jsonb_build_array(jsonb_build_object('id', f1))); r := r || 'datei_dm=ja; ';
  exception when others then r := r || 'datei_dm=nein; '; end;
  -- Wie B es will: aus, nur Erwähnungen.
  perform set_config('request.jwt.claims', format(sub, b), true);
  perform public.office_chat_mitteilungen(chat, 'aus');
  perform public.office_chat_gelesen(chat);
  perform set_config('request.jwt.claims', format(sub, a), true);
  perform public.office_chat_senden(chat, 'Niemand hört zu');
  execute 'reset role';
  select count(*) into n from public.office_push_nachrichten where user_id = b and status = 'wartet'; r := r || 'aus=' || n || '; ';
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', format(sub, b), true);
  perform public.office_chat_mitteilungen(chat, 'erwaehnungen');
  perform set_config('request.jwt.claims', format(sub, a), true);
  perform public.office_chat_senden(chat, 'Ohne Erwähnung');
  execute 'reset role';
  select count(*) into n from public.office_push_nachrichten where user_id = b and status = 'wartet'; r := r || 'erwaehnungen_ohne=' || n || '; ';
  execute 'set local role authenticated';
  perform public.office_chat_senden(chat, '@Chat B bitte', null, array[b]);
  execute 'reset role';
  select count(*) into n from public.office_push_nachrichten where user_id = b and status = 'wartet'; r := r || 'erwaehnungen_mit=' || n || '; ';
  -- Direkt schreibt niemand.
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', format(sub, b), true);
  begin insert into public.office_chat_nachrichten(chat_id,user_id,text) values (chat, b, 'direkt'); r := r || 'b_direkt_schreiben=ja; ';
  exception when insufficient_privilege then r := r || 'b_direkt_schreiben=nein; '; end;
  begin update public.office_chat_nachrichten set text = 'x' where chat_id = chat; get diagnostics n = row_count; r := r || 'b_direkt_aendern=' || n || '; ';
  exception when insufficient_privilege then r := r || 'b_direkt_aendern=0; '; end;
  -- Übersicht: B sieht den Projekt-Chat mit Titel, Ungelesenem, Erwähnungen und wer dabei ist (D ist nicht mehr aktiv).
  -- In einem Test gilt eine Uhrzeit für alles; B hat deshalb «vor einer Minute» zuletzt gelesen.
  execute 'reset role';
  update public.office_chat_lesestand set gelesen_bis = now() - interval '1 minute' where user_id = b and chat_id = chat;
  execute 'set local role authenticated';
  select u.titel || '|' || u.art || '|' || u.ungelesen || '|' || u.erwaehnt || '|' || (select string_agg(x->>'name', ', ' order by x->>'name') from jsonb_array_elements(u.mitglieder) x)
      || '|' || (select m.display_name from public.office_members m where m.user_id = (u.letzte->>'user_id')::uuid)
    into t from public.office_chat_uebersicht() u where u.id = chat;
  r := r || 'uebersicht_b=' || coalesce(t, '-') || '; ';
  perform set_config('request.jwt.claims', format(sub, a), true);
  select u.titel || '|' || u.art into t from public.office_chat_uebersicht() u where u.id = dm;
  r := r || 'uebersicht_a_dm=' || coalesce(t, '-') || '; ';
  select (public.office_chat_moeglich()->>'nutzer') || '|' || jsonb_array_length(public.office_chat_moeglich()->'personen')
      || '|' || jsonb_array_length(public.office_chat_moeglich()->'projekte') into t;
  r := r || 'moeglich_a=' || t || '; ';
  execute 'reset role';
  execute 'set local role anon';
  begin perform public.office_chat_uebersicht(); r := r || 'anon=ja; ';
  exception when insufficient_privilege then r := r || 'anon=nein; '; end;
  execute 'reset role';

  if r <> erwartet then
    raise exception E'office_nachrichten\n erwartet: %\n bekommen: %', erwartet, r;
  end if;
  raise notice 'office_nachrichten acceptance ok: %', r;
end
$test$;
rollback;
