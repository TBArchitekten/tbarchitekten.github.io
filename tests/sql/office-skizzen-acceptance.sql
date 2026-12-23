-- Abnahme: Skizzenbuch (23.12.2026; Migration 20261223180000_office_skizzen.sql). Eine Skizze sieht das Projektteam oder, als eigene, nur die
-- Person selbst; Schritte kommen nur dazu, derselbe nie doppelt. Eine Transaktion, die zurückgerollt wird.
begin;
do $test$
declare
  a constant uuid := 'fb260000-0000-4000-8000-00000000000a'; b constant uuid := 'fb260000-0000-4000-8000-00000000000b';
  c constant uuid := 'fb260000-0000-4000-8000-00000000000c'; x constant uuid := 'fb260000-0000-4000-8000-00000000000d';
  p constant uuid := 'fb260000-0000-4000-8000-0000000000e1'; alt constant uuid := 'fb260000-0000-4000-8000-0000000000e2';
  k uuid; e uuid; n integer; t0 timestamptz; t1 timestamptz;
begin
  insert into auth.users(id, aud, role, email, instance_id) select u, 'authenticated', 'authenticated', 'fb26' || right(u::text, 1) || '@example.invalid', '00000000-0000-0000-0000-000000000000' from unnest(array[a, b, c, x]) u;
  -- a leitet das Projekt, b ist im Team, c ist Admin ohne Team, x gehört nicht zum Büro
  insert into public.office_members(user_id, email, display_name, role, is_active, must_change_password)
    select u, 'fb26' || right(u::text, 1) || '@example.invalid', 'Person ' || right(u::text, 1), case when u = c then 'admin' else 'member' end, true, false from unnest(array[a, b, c]) u;
  insert into public.office_projects (id, number, name, status, projektleiter_id) values (p, '9926', 'Modellhaus', 'aktiv', a), (alt, '9927', 'Altes Haus', 'archiviert', a);
  delete from public.office_project_members where project_id in (p, alt);
  insert into public.office_project_members (project_id, user_id, added_by) values (p, b, a);

  -- Im Projekt: die Leitung legt an, das Team zeichnet mit
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  insert into public.office_skizzen (project_id, titel) values (p, 'Treppe') returning id, updated_at into k, t0;
  begin insert into public.office_skizzen (project_id, titel) values (alt, 'Zu spät'); raise exception 'Skizze in einem archivierten Projekt'; exception when insufficient_privilege then null; end;
  begin insert into public.office_skizzen (project_id, eigen) values (p, a); raise exception 'Projekt und eigen zugleich'; exception when check_violation then null; end;
  begin insert into public.office_skizzen (titel) values ('Niemandes'); raise exception 'gehört niemandem'; exception when check_violation or insufficient_privilege then null; end;
  begin insert into public.office_skizzen (eigen) values (b); raise exception 'im Namen einer anderen Person'; exception when insufficient_privilege then null; end;
  begin insert into public.office_skizzen (project_id, vorschau) values (p, 'https://example.invalid/x.png'); raise exception 'fremde Adresse als Vorschau'; exception when check_violation then null; end;
  insert into public.office_skizze_schritte (skizze_id, kennung, was) values (k, 'aaaaaaaa1', '[["+",{"i":"s1","a":"s"}]]');
  begin insert into public.office_skizze_schritte (skizze_id, kennung, was) values (k, 'aaaaaaaa1', '[]'); raise exception 'derselbe Schritt zweimal'; exception when unique_violation then null; end;
  insert into public.office_skizze_schritte (skizze_id, kennung, was) values (k, 'aaaaaaaa1', '[]') on conflict (skizze_id, kennung) do nothing;get diagnostics n = row_count;if n <> 0 then raise exception 'doppelt'; end if;
  begin insert into public.office_skizze_schritte (skizze_id, kennung, was) values (k, 'aaaaaaaa2', '{"a":1}'); raise exception 'kein Schritt'; exception when check_violation then null; end;
  begin insert into public.office_skizze_schritte (skizze_id, kennung, was, person) values (k, 'aaaaaaaa3', '[]', b); raise exception 'im Namen einer anderen Person'; exception when insufficient_privilege then null; end;
  begin update public.office_skizze_schritte set was = '[]' where skizze_id = k; raise exception 'Schritt geändert'; exception when insufficient_privilege then null; end;
  begin delete from public.office_skizze_schritte where skizze_id = k; raise exception 'Schritt gelöscht'; exception when insufficient_privilege then null; end;
  -- eigene Skizze
  insert into public.office_skizzen (eigen, titel) values (a, 'Nur für mich') returning id into e;
  insert into public.office_skizze_schritte (skizze_id, kennung, was) values (e, 'bbbbbbbb1', '[]');
  execute 'reset role';

  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_skizzen where id in (k, e);if n <> 1 then raise exception 'b sieht % Skizzen', n; end if;
  select count(*) into n from public.office_skizze_schritte where skizze_id in (k, e);if n <> 1 then raise exception 'b sieht % Schritte', n; end if;
  insert into public.office_skizze_schritte (skizze_id, kennung, was) values (k, 'cccccccc1', '[["-","s1"]]');
  begin insert into public.office_skizze_schritte (skizze_id, kennung, was) values (e, 'cccccccc2', '[]'); raise exception 'zeichnet in eine fremde Skizze'; exception when insufficient_privilege then null; end;
  update public.office_skizzen set titel = 'Treppe, Variante 2' where id = k;get diagnostics n = row_count;if n <> 1 then raise exception 'b benennt nicht um'; end if;
  update public.office_skizzen set archiviert = true where id = k;
  delete from public.office_skizzen where id = k;get diagnostics n = row_count;if n <> 0 then raise exception 'b löscht die Skizze von a'; end if;
  update public.office_skizzen set archiviert = false where id = k;
  execute 'reset role';

  -- Admin: Projektskizzen ja, eigene einer anderen Person nein
  perform set_config('request.jwt.claims', json_build_object('sub', c, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_skizzen where id = k;if n <> 1 then raise exception 'Admin sieht die Projektskizze nicht'; end if;
  select count(*) into n from public.office_skizzen where id = e;if n <> 0 then raise exception 'Admin sieht eine eigene Skizze'; end if;
  execute 'reset role';

  -- Wer nicht zum Büro gehört, sieht nichts
  perform set_config('request.jwt.claims', json_build_object('sub', x, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_skizzen;if n <> 0 then raise exception 'Fremde sehen % Skizzen', n; end if;
  select count(*) into n from public.office_skizze_schritte;if n <> 0 then raise exception 'Fremde sehen % Schritte', n; end if;
  begin insert into public.office_skizzen (eigen) values (x); raise exception 'Fremde legen an'; exception when insufficient_privilege then null; end;
  execute 'reset role';

  -- Eine eigene in ein Projekt legen: danach sieht sie das Team; zurück geht es nicht. Endgültig löschen erst aus dem Papierkorb.
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  update public.office_skizzen set project_id = p, eigen = null where id = e;get diagnostics n = row_count;if n <> 1 then raise exception 'nicht ins Projekt gelegt'; end if;
  begin update public.office_skizzen set project_id = null, eigen = a where id = e; raise exception 'aus dem Projekt genommen'; exception when check_violation then null; end;
  delete from public.office_skizzen where id = e;get diagnostics n = row_count;if n <> 0 then raise exception 'gelöscht, ohne im Papierkorb zu liegen'; end if;
  update public.office_skizzen set archiviert = true where id = e;
  delete from public.office_skizzen where id = e;get diagnostics n = row_count;if n <> 1 then raise exception 'nicht endgültig gelöscht'; end if;
  select count(*) into n from public.office_skizze_schritte where skizze_id = e;if n <> 0 then raise exception 'Schritte bleiben zurück'; end if;
  execute 'reset role';
  if not exists (select 1 from public.office_skizzen where id = k and updated_by = a or updated_by = b) then raise exception 'wer zuletzt zeichnete, fehlt'; end if;
  raise notice 'Skizzenbuch: geprüft';
end
$test$;
rollback;
