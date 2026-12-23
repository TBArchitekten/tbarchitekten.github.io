-- Abnahme: Ordner für alle Projekte (23.12.2026; app/desktop-buero.js). Ein Ordner ohne Projekt und seine Dateien gehören dem ganzen Büro:
-- Jedes Mitglied sieht, füllt und benennt ihn, auch wer in keinem Projektteam ist. Was einem Projekt gehört, bleibt beim Team, und beides
-- lässt sich nicht vermischen. Keine Migration nötig, die Regeln stehen seit 04.11.2026. Eine Transaktion, die zurückgerollt wird.
begin;
do $test$
declare
  a constant uuid := 'fb250000-0000-4000-8000-00000000000a'; b constant uuid := 'fb250000-0000-4000-8000-00000000000b'; x constant uuid := 'fb250000-0000-4000-8000-00000000000c';
  p constant uuid := 'fb250000-0000-4000-8000-0000000000e1'; o uuid; po uuid; d uuid; n integer;
begin
  insert into auth.users(id, aud, role, email, instance_id) select u, 'authenticated', 'authenticated', 'fb25' || right(u::text, 1) || '@example.invalid', '00000000-0000-0000-0000-000000000000' from unnest(array[a, b, x]) u;
  insert into public.office_members(user_id, email, display_name, role, is_active, must_change_password)
    select u, 'fb25' || right(u::text, 1) || '@example.invalid', 'Person ' || right(u::text, 1), 'member', true, false from unnest(array[a, b]) u;
  insert into public.office_projects (id, number, name, status, projektleiter_id) values (p, '9925', 'Modellhaus', 'aktiv', a);
  delete from public.office_project_members where project_id = p;
  insert into public.office_project_members (project_id, user_id, added_by) values (p, a, a);

  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  insert into public.minds_work_folders (project_id, parent_id, name) values (null, null, 'Anleitungen') returning id into o;
  insert into public.minds_work_folders (project_id, parent_id, name) values (p, null, 'Pläne') returning id into po;
  insert into public.minds_work_files (project_id, folder_id, name, mime_type, size_bytes, storage_path) values (null, o, 'Archicad im Büro.pdf', 'application/pdf', 12, a::text || '/office/' || o::text || '/archicad-im-buero.pdf') returning id into d;
  begin insert into public.minds_work_folders (project_id, parent_id, name) values (null, null, 'Anleitungen'); raise exception 'zweimal derselbe Ordner'; exception when unique_violation then null; end;
  begin insert into public.minds_work_folders (project_id, parent_id, name) values (p, o, 'Gemischt'); raise exception 'Ordner eines Projekts unter einem für alle'; exception when check_violation then null; end;
  begin update public.minds_work_folders set parent_id = o where id = po; raise exception 'verschoben'; exception when check_violation then null; end;
  begin insert into public.minds_work_files (project_id, folder_id, name, mime_type, size_bytes, storage_path) values (p, o, 'x.pdf', 'application/pdf', 1, a::text || '/' || p::text || '/x/x.pdf'); raise exception 'Datei eines Projekts in einem Ordner für alle'; exception when check_violation then null; end;
  execute 'reset role';

  -- Wer in keinem Projektteam ist, sieht den Ordner für alle, füllt und benennt ihn; den des Projekts sieht er nicht.
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.minds_work_folders where id in (o, po);if n <> 1 then raise exception 'sieht % Ordner', n; end if;
  select count(*) into n from public.minds_work_files where id = d;if n <> 1 then raise exception 'sieht die Datei nicht'; end if;
  insert into public.minds_work_folders (project_id, parent_id, name) values (null, o, 'Archicad');
  update public.minds_work_folders set name = 'Bürovorlagen' where id = o;get diagnostics n = row_count;if n <> 1 then raise exception 'nicht umbenannt'; end if;
  begin delete from public.minds_work_folders where id = o; raise exception 'gelöscht, obwohl etwas darin liegt'; exception when foreign_key_violation or restrict_violation then null; end;
  execute 'reset role';

  -- Wer nicht zum Büro gehört, sieht nichts.
  perform set_config('request.jwt.claims', json_build_object('sub', x, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.minds_work_folders;if n <> 0 then raise exception 'Fremde sehen % Ordner', n; end if;
  begin insert into public.minds_work_folders (project_id, parent_id, name) values (null, null, 'Fremd'); raise exception 'Fremde legen an'; exception when insufficient_privilege then null; end;
  execute 'reset role';
  raise notice 'Ordner für alle Projekte: geprüft';
end
$test$;
rollback;
