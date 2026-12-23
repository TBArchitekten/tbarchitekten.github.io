-- Abnahme: Eine eingelesene Auswertung bleibt, wie sie war (Migration office_kosten_importe, 23.12.2026). Das Projektteam legt an und liest;
-- Fremde weder noch; ändern und löschen kann niemand; im Archiv kommt nichts mehr dazu. Eine Transaktion, die zurückgerollt wird.
begin;
do $test$
declare
  a constant uuid := 'fb240000-0000-4000-8000-00000000000a'; b constant uuid := 'fb240000-0000-4000-8000-00000000000b'; f constant uuid := 'fb240000-0000-4000-8000-00000000000c';
  p constant uuid := 'fb240000-0000-4000-8000-0000000000e1'; k constant uuid := 'fb240000-0000-4000-8000-0000000000c1';
  h constant text := repeat('ab', 32); i uuid; n integer; wer uuid;
begin
  insert into auth.users(id, aud, role, email, instance_id) select x, 'authenticated', 'authenticated', 'fb24' || right(x::text, 1) || '@example.invalid', '00000000-0000-0000-0000-000000000000' from unnest(array[a, b, f]) x;
  insert into public.office_members(user_id, email, display_name, role, is_active, must_change_password)
    select x, 'fb24' || right(x::text, 1) || '@example.invalid', 'Person ' || right(x::text, 1), case when x = a then 'projektleiter' else 'member' end, true, false from unnest(array[a, b, f]) x;
  insert into public.office_projects (id, number, name, status, projektleiter_id) values (p, '9926', 'Modellhaus', 'aktiv', a);
  delete from public.office_project_members where project_id = p;
  insert into public.office_project_members (project_id, user_id, added_by) values (p, a, a), (p, b, a);
  insert into public.office_kosten_instances (id, project_id, project_number, project_name, phase, template_version, owner_id, state) values (k, p, '9926', 'Modellhaus', 'LPH3', '1.0', a, '{"schema":"tba.office.kostenberechnung.v1"}');

  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  insert into public.office_kosten_importe (instance_id, datei, datei_hash, modellstand, kopf, zeilen) values (k, 'Mengen.xlsx', h, 'Vorabzug 02', '["KG"]', '[["331","AW-01","{A1}"]]') returning id, created_by into i, wer;
  if wer <> b then raise exception 'angelegt von %', wer; end if;
  begin insert into public.office_kosten_importe (instance_id, datei, datei_hash, zeilen) values (k, 'x', 'kurz', '[]'); raise exception 'falsche Prüfsumme'; exception when check_violation then null; end;
  begin insert into public.office_kosten_importe (instance_id, datei, datei_hash, zeilen) values (k, 'x', h, '{}'); raise exception 'keine Liste'; exception when check_violation then null; end;
  begin insert into public.office_kosten_importe (instance_id, datei, datei_hash, zeilen, created_by) values (k, 'x', h, '[]', a); raise exception 'im Namen einer anderen Person'; exception when insufficient_privilege then null; end;
  begin update public.office_kosten_importe set modellstand = 'anders' where id = i; raise exception 'geändert'; exception when insufficient_privilege then null; end;
  begin delete from public.office_kosten_importe where id = i; raise exception 'gelöscht'; exception when insufficient_privilege then null; end;
  execute 'reset role';

  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_kosten_importe where instance_id = k and zeilen -> 0 ->> 2 = '{A1}';if n <> 1 then raise exception 'das Team liest nicht: %', n; end if;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', f, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_kosten_importe;if n <> 0 then raise exception 'Fremde lesen: %', n; end if;
  begin insert into public.office_kosten_importe (instance_id, datei, datei_hash, zeilen) values (k, 'x', h, '[]'); raise exception 'Fremde legen an'; exception when insufficient_privilege then null; end;
  execute 'reset role';
  if has_table_privilege('anon', 'public.office_kosten_importe', 'select') then raise exception 'anon liest'; end if;

  update public.office_kosten_instances set is_archived = true where id = k;
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin insert into public.office_kosten_importe (instance_id, datei, datei_hash, zeilen) values (k, 'x', h, '[]'); raise exception 'im Archiv angelegt'; exception when insufficient_privilege then null; end;
  execute 'reset role';
  raise notice 'Importe aufbewahren: geprüft';
end
$test$;
rollback;
