-- Abnahme · Nachrichten wie ein Chat: Reaktionen und Antworten mit Zitat (Migration office_chat_reaktionen_zitate),
-- 07.12.2026. Erfundene Personen und Projekte; alles wird zurückgerollt. A leitet Projekt P, B ist im Team, C ist
-- Mitglied ohne Team. Geprüft wird:
--  · reagieren: je Person ein Emoji; dasselbe noch einmal oder leer nimmt es zurück, ein anderes ersetzt es; auch Emojis
--    aus mehreren Zeichen; keine Buchstaben; nicht auf gelöschte Nachrichten; wer nicht im Chat ist, reagiert nicht;
--    eine Reaktion ist keine Bearbeitung; niemand schreibt die Spalte direkt;
--  · antworten mit Zitat: das Zitat steht an der neuen Nachricht, die nächste Nachricht ohne Zitat hat keins; ein Zitat
--    aus einem anderen Chat nicht; wer nicht im Chat ist, sendet nicht; im Faden mit Zitat geht es auch;
--  · anon ruft nichts.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('f9810000-0000-4000-8000-00000000000a','authenticated','authenticated','rz-a@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9810000-0000-4000-8000-00000000000b','authenticated','authenticated','rz-b@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9810000-0000-4000-8000-00000000000c','authenticated','authenticated','rz-c@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('f9810000-0000-4000-8000-00000000000a','rz-a@example.invalid','Reaktion A','member',true,false),
 ('f9810000-0000-4000-8000-00000000000b','rz-b@example.invalid','Reaktion B','member',true,false),
 ('f9810000-0000-4000-8000-00000000000c','rz-c@example.invalid','Reaktion C','member',true,false);
insert into public.office_projects(id,number,name,status,projektleiter_id) values
 ('f9810000-0000-4000-8000-0000000000e1','9907','Testhaus Reaktion','aktiv','f9810000-0000-4000-8000-00000000000a');
insert into public.office_project_members(project_id,user_id,added_by) values
 ('f9810000-0000-4000-8000-0000000000e1','f9810000-0000-4000-8000-00000000000a','f9810000-0000-4000-8000-00000000000a'),
 ('f9810000-0000-4000-8000-0000000000e1','f9810000-0000-4000-8000-00000000000b','f9810000-0000-4000-8000-00000000000a');

do $test$
declare
  r text := ''; t text; chat uuid; dm uuid; m1 uuid; m2 uuid; m3 uuid; dm1 uuid; row public.office_chat_nachrichten;
  a constant uuid := 'f9810000-0000-4000-8000-00000000000a';
  b constant uuid := 'f9810000-0000-4000-8000-00000000000b';
  c constant uuid := 'f9810000-0000-4000-8000-00000000000c';
  p constant uuid := 'f9810000-0000-4000-8000-0000000000e1';
  sub constant text := '{"sub":"%s","role":"authenticated"}';
  erwartet constant text :=
       'b_reagiert=👍; zwei=2; b_zurueck=1; ersetzt=❤️‍🔥; leer=1; buchstaben=nein; c_reagiert=nein; nicht_bearbeitet=ja; '
    || 'b_direkt=nein; geloescht=nein; zitat=ja; danach_ohne=ja; fremd=nein; c_zitat=nein; faden_zitat=ja|ja; anon=nein; ';
begin
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  chat := public.office_chat_projekt_einrichten(p);
  m1 := (public.office_chat_senden(chat, 'Die Fenster sind angefragt.')).id;
  perform set_config('request.jwt.claims', format(sub, b), true);
  m2 := (public.office_chat_senden(chat, 'Danke, die Angebote kommen Freitag.')).id;

  -- Reagieren.
  row := public.office_chat_reagieren(m1, '👍');
  r := r || 'b_reagiert=' || coalesce(row.reaktionen ->> b::text, '-') || '; ';
  perform set_config('request.jwt.claims', format(sub, a), true);
  row := public.office_chat_reagieren(m1, '👍');
  r := r || 'zwei=' || (select count(*) from jsonb_object_keys(row.reaktionen)) || '; ';
  perform set_config('request.jwt.claims', format(sub, b), true);
  row := public.office_chat_reagieren(m1, '👍');
  r := r || 'b_zurueck=' || (select count(*) from jsonb_object_keys(row.reaktionen)) || '; ';
  perform public.office_chat_reagieren(m1, '😂');
  row := public.office_chat_reagieren(m1, '❤️‍🔥');
  r := r || 'ersetzt=' || coalesce(row.reaktionen ->> b::text, '-') || '; ';
  row := public.office_chat_reagieren(m1, null);
  r := r || 'leer=' || (select count(*) from jsonb_object_keys(row.reaktionen)) || '; ';
  begin perform public.office_chat_reagieren(m1, 'ok'); r := r || 'buchstaben=ja; ';
  exception when others then r := r || 'buchstaben=nein; '; end;
  perform set_config('request.jwt.claims', format(sub, c), true);
  begin perform public.office_chat_reagieren(m1, '👍'); r := r || 'c_reagiert=ja; ';
  exception when others then r := r || 'c_reagiert=nein; '; end;
  perform set_config('request.jwt.claims', format(sub, a), true);
  select * into row from public.office_chat_nachrichten where id = m1;
  r := r || 'nicht_bearbeitet=' || case when row.bearbeitet_am is null then 'ja' else 'nein' end || '; ';
  perform set_config('request.jwt.claims', format(sub, b), true);
  begin
    update public.office_chat_nachrichten set reaktionen = '{}'::jsonb where id = m1;
    r := r || 'b_direkt=' || case when found then 'ja' else 'nein' end || '; ';
  exception when others then r := r || 'b_direkt=nein; '; end;
  perform set_config('request.jwt.claims', format(sub, a), true);
  m3 := (public.office_chat_senden(chat, 'Gleich wieder weg.')).id;
  perform public.office_chat_loeschen(m3);
  perform set_config('request.jwt.claims', format(sub, b), true);
  begin perform public.office_chat_reagieren(m3, '👍'); r := r || 'geloescht=ja; ';
  exception when others then r := r || 'geloescht=nein; '; end;

  -- Antworten mit Zitat.
  row := public.office_chat_senden_zitat(chat, 'Passt, ich schaue sie an.', m1);
  r := r || 'zitat=' || case when row.zitat_von = m1 and row.antwort_auf is null then 'ja' else 'nein' end || '; ';
  row := public.office_chat_senden(chat, 'Und noch etwas.');
  r := r || 'danach_ohne=' || case when row.zitat_von is null then 'ja' else 'nein' end || '; ';
  dm := public.office_chat_direkt(array[a]);
  dm1 := (public.office_chat_senden(dm, 'Unter uns.')).id;
  begin perform public.office_chat_senden_zitat(chat, 'Zitat von woanders', dm1); r := r || 'fremd=ja; ';
  exception when others then r := r || 'fremd=nein; '; end;
  perform set_config('request.jwt.claims', format(sub, c), true);
  begin perform public.office_chat_senden_zitat(chat, 'Darf ich?', m1); r := r || 'c_zitat=ja; ';
  exception when others then r := r || 'c_zitat=nein; '; end;
  perform set_config('request.jwt.claims', format(sub, b), true);
  row := public.office_chat_senden_zitat(chat, 'Im Faden, mit Zitat.', m2, m1);
  r := r || 'faden_zitat=' || case when row.zitat_von = m2 then 'ja' else 'nein' end
       || '|' || case when row.antwort_auf = m1 then 'ja' else 'nein' end || '; ';
  execute 'reset role';

  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';
  begin perform public.office_chat_reagieren(m1, '👍'); r := r || 'anon=ja; ';
  exception when others then r := r || 'anon=nein; '; end;
  execute 'reset role';

  if r <> erwartet then
    raise exception 'Reaktionen und Zitate weichen ab. Erwartet: % Erhalten: %', erwartet, r;
  end if;
  raise notice 'Reaktionen und Zitate: %', r;
end $test$;
rollback;

do $test$
begin
  if exists(select 1 from public.office_projects where id = 'f9810000-0000-4000-8000-0000000000e1') then
    raise exception 'Testdaten der Reaktionen sind nach dem Zurückrollen geblieben';
  end if;
end $test$;
