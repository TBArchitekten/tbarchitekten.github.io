-- Abnahme: Einstellungen einer Person auf allen Geräten, und wann eine Skizze als geändert gilt (24.12.2026; Migration
-- 20261224150000_office_einstellungen.sql). Eine Transaktion, die zurückgerollt wird.
begin;
do $test$
declare
  a constant uuid := 'fb270000-0000-4000-8000-00000000000a'; b constant uuid := 'fb270000-0000-4000-8000-00000000000b';
  c constant uuid := 'fb270000-0000-4000-8000-00000000000c'; x constant uuid := 'fb270000-0000-4000-8000-00000000000d';
  p constant uuid := 'fb270000-0000-4000-8000-0000000000e1'; frueher constant timestamptz := '2026-01-05 10:00:00+00';
  k uuid; n integer; t0 timestamptz; t1 timestamptz; wer uuid;
begin
  insert into auth.users(id, aud, role, email, instance_id) select u, 'authenticated', 'authenticated', 'fb27' || right(u::text, 1) || '@example.invalid', '00000000-0000-0000-0000-000000000000' from unnest(array[a, b, c, x]) u;
  -- c ist Admin, x gehört nicht zum Büro
  insert into public.office_members(user_id, email, display_name, role, is_active, must_change_password)
    select u, 'fb27' || right(u::text, 1) || '@example.invalid', 'Person ' || right(u::text, 1), case when u = c then 'admin' else 'member' end, true, false from unnest(array[a, b, c]) u;
  insert into public.office_projects (id, number, name, status, projektleiter_id) values (p, '9928', 'Modellhaus', 'aktiv', a);
  delete from public.office_project_members where project_id = p;
  insert into public.office_project_members (project_id, user_id, added_by) values (p, b, a);

  -- Jede Person hat ihre eigene Zeile; derselbe Schlüssel wird ersetzt, und die Datenbank sagt, wann.
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  insert into public.office_einstellungen (user_id, schluessel, wert) values (a, 'skizzen_stifte', '{"reihe":["fein"]}') returning updated_at into t0;
  insert into public.office_einstellungen (user_id, schluessel, wert, updated_at) values (a, 'skizzen_stifte', '{"reihe":["fein","blei"]}', frueher)
    on conflict (user_id, schluessel) do update set wert = excluded.wert, updated_at = excluded.updated_at returning updated_at into t1;
  if t1 <= t0 then raise exception 'der Stand läuft nicht vorwärts: % nach %', t1, t0; end if;
  select count(*) into n from public.office_einstellungen where wert -> 'reihe' ->> 1 = 'blei';if n <> 1 then raise exception 'nicht ersetzt'; end if;
  begin insert into public.office_einstellungen (user_id, schluessel, wert) values (b, 'skizzen_stifte', '{}'); raise exception 'im Namen einer anderen Person'; exception when insufficient_privilege then null; end;
  begin insert into public.office_einstellungen (user_id, schluessel, wert) values (a, 'Skizzen Stifte', '{}'); raise exception 'Schlüssel ohne Form'; exception when check_violation then null; end;
  begin insert into public.office_einstellungen (user_id, schluessel, wert) values (a, 'liste', '[]'); raise exception 'kein Objekt'; exception when check_violation then null; end;
  begin insert into public.office_einstellungen (user_id, schluessel, wert) values (a, 'gross', jsonb_build_object('t', repeat('x', 21000))); raise exception 'zu groß'; exception when check_violation then null; end;
  execute 'reset role';

  -- Niemand sonst sieht oder ändert sie, auch kein Admin; wer nicht zum Büro gehört, legt nichts an.
  foreach wer in array array[b, c, x] loop
    perform set_config('request.jwt.claims', json_build_object('sub', wer, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    select count(*) into n from public.office_einstellungen;if n <> 0 then raise exception '% sieht % fremde Zeilen', wer, n; end if;
    update public.office_einstellungen set wert = '{}' where user_id = a;get diagnostics n = row_count;if n <> 0 then raise exception '% ändert eine fremde Zeile', wer; end if;
    delete from public.office_einstellungen where user_id = a;get diagnostics n = row_count;if n <> 0 then raise exception '% löscht eine fremde Zeile', wer; end if;
    execute 'reset role';
  end loop;
  perform set_config('request.jwt.claims', json_build_object('sub', x, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin insert into public.office_einstellungen (user_id, schluessel, wert) values (x, 'skizzen_stifte', '{}'); raise exception 'Fremde legen an'; exception when insufficient_privilege then null; end;
  execute 'reset role';

  -- Eine Skizze von a, gezeichnet «früher»: Bild und Suchtext auffrischen ändert weder Datum noch Person, Zeichnen und Benennen schon.
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  insert into public.office_skizzen (project_id, titel) values (p, 'Treppe') returning id into k;
  execute 'reset role';
  alter table public.office_skizzen disable trigger office_skizzen_2_beruehrt;
  update public.office_skizzen set updated_at = frueher, updated_by = a where id = k;
  alter table public.office_skizzen enable trigger office_skizzen_2_beruehrt;
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  update public.office_skizzen set lesetext = 'Attika prüfen', merkmale = '{"stellen":[["b0",1,2,3,4,"abc"]]}' where id = k;
  select updated_at, updated_by into t0, wer from public.office_skizzen where id = k;
  if t0 <> frueher or wer <> a then raise exception 'das Auffrischen gilt als Änderung: % von %', t0, wer; end if;
  insert into public.office_skizze_schritte (skizze_id, kennung, was) values (k, 'dddddddd1', '[]');
  select updated_at, updated_by into t0, wer from public.office_skizzen where id = k;
  if t0 = frueher or wer <> b then raise exception 'Zeichnen holt die Skizze nicht nach vorn'; end if;
  execute 'reset role';
  alter table public.office_skizzen disable trigger office_skizzen_2_beruehrt;
  update public.office_skizzen set updated_at = frueher, updated_by = a where id = k;
  alter table public.office_skizzen enable trigger office_skizzen_2_beruehrt;
  execute 'set local role authenticated';
  update public.office_skizzen set titel = 'Treppe, Variante 2' where id = k;
  select updated_at, updated_by into t0, wer from public.office_skizzen where id = k;
  if t0 = frueher or wer <> b then raise exception 'Benennen gilt nicht als Änderung'; end if;
  update public.office_skizzen set created_by = b where id = k;
  select created_by into wer from public.office_skizzen where id = k;if wer <> a then raise exception 'wer sie angelegt hat, lässt sich ändern'; end if;
  execute 'reset role';
  raise notice 'Einstellungen: geprüft';
end
$test$;
rollback;
