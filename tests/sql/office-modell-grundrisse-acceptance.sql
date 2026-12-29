-- Abnahme: Grundrisse aus dem Modell (29.12.2026; Migration 20261229104000_office_modell_grundrisse.sql). Das Projektteam legt sie zu einer Datei seines Projekts ab und
-- schreibt sie neu, Fremde sehen nichts, und mit der Datei gehen sie. Eine Transaktion, die zurückgerollt wird.
begin;
do $test$
declare
  a constant uuid := 'fb290000-0000-4000-8000-00000000000a'; b constant uuid := 'fb290000-0000-4000-8000-00000000000b';
  c constant uuid := 'fb290000-0000-4000-8000-00000000000c'; d constant uuid := 'fb290000-0000-4000-8000-00000000000d';
  p constant uuid := 'fb290000-0000-4000-8000-0000000000e1'; q constant uuid := 'fb290000-0000-4000-8000-0000000000e2';
  plan constant jsonb := '{"mass":[10000,8000],"dreh":0,"r":[{"k":"abc","nr":"0.01","n":"Wohnen","q":33.12,"h":2.63,"l":1,"p":[[0,0,4600,0,4600,7200,0,7200]]}],"w":[],"f":[],"t":[],"s":[]}';
  f uuid; g uuid; n integer; t text;
begin
  insert into auth.users(id, aud, role, email, instance_id) select u, 'authenticated', 'authenticated', 'fb29' || right(u::text, 1) || '@example.invalid', '00000000-0000-0000-0000-000000000000' from unnest(array[a, b, c, d]) u;
  -- a leitet beide Projekte, b ist im Team des ersten, c ist Mitglied ohne Team, d gehört nicht zum Büro
  insert into public.office_members(user_id, email, display_name, role, is_active, must_change_password)
    select u, 'fb29' || right(u::text, 1) || '@example.invalid', 'Person ' || right(u::text, 1), 'member', true, false from unnest(array[a, b, c]) u;
  insert into public.office_projects (id, number, name, status, projektleiter_id) values (p, '9931', 'Modellhaus', 'aktiv', a), (q, '9932', 'Nachbarhaus', 'aktiv', a);
  delete from public.office_project_members where project_id in (p, q);
  insert into public.office_project_members (project_id, user_id, added_by) values (p, b, a);
  insert into public.minds_work_files (user_id, project_id, name, mime_type, size_bytes, storage_path, source_kind) values (b, p, 'Haus.ifczip', 'application/zip', 1000, b || '/' || p || '/root/1-haus.ifczip', 'file') returning id into f;
  insert into public.minds_work_files (user_id, project_id, name, mime_type, size_bytes, storage_path, source_kind) values (a, q, 'Nachbar.ifczip', 'application/zip', 1000, a || '/' || q || '/root/1-nachbar.ifczip', 'file') returning id into g;

  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  insert into public.office_modell_grundrisse (datei_id, nr, project_id, name, hoehe, stand, version, daten) values (f, 0, p, 'Erdgeschoss', 0, '2026-12-20', 'plan-1', plan), (f, 1, p, '1. Obergeschoss', 3, '2026-12-20', 'plan-1', plan);
  -- Neu gemessen: dieselbe Zeile, wie die Seite sie schreibt
  insert into public.office_modell_grundrisse (datei_id, nr, project_id, name, hoehe, stand, version, daten) values (f, 0, p, 'Erdgeschoss', 0.02, '2026-12-20', 'plan-2', plan)
    on conflict (datei_id, nr) do update set project_id = excluded.project_id, name = excluded.name, hoehe = excluded.hoehe, stand = excluded.stand, version = excluded.version, daten = excluded.daten;
  select count(*), max(version) into n, t from public.office_modell_grundrisse where project_id = p;if n <> 2 or t <> 'plan-2' then raise exception 'Zeilen %, Fassung %', n, t; end if;
  begin insert into public.office_modell_grundrisse (datei_id, nr, project_id, name, hoehe, version, daten) values (g, 0, p, 'Fremde Datei', 0, 'plan-1', plan); raise exception 'Datei eines anderen Projekts'; exception when insufficient_privilege then null; end;
  begin insert into public.office_modell_grundrisse (datei_id, nr, project_id, name, hoehe, version, daten) values (g, 0, q, 'Fremdes Projekt', 0, 'plan-1', plan); raise exception 'in einem fremden Projekt'; exception when insufficient_privilege then null; end;
  begin update public.office_modell_grundrisse set datei_id = g where datei_id = f and nr = 0; raise exception 'an eine fremde Datei gehängt'; exception when insufficient_privilege then null; end;
  begin insert into public.office_modell_grundrisse (datei_id, nr, project_id, name, hoehe, version, daten) values (f, 2, p, 'Ohne Räume', 6, 'plan-1', '{"mass":[1,1]}'); raise exception 'ohne Räume und Wände'; exception when check_violation then null; end;
  begin insert into public.office_modell_grundrisse (datei_id, nr, project_id, name, hoehe, version, daten) values (f, 2, p, 'Zu groß', 6, 'plan-1', plan || jsonb_build_object('x', repeat('a', 1000001))); raise exception 'zu groß'; exception when check_violation then null; end;
  begin delete from public.office_modell_grundrisse where datei_id = f; raise exception 'von Hand gelöscht'; exception when insufficient_privilege then null; end;
  execute 'reset role';

  -- Wer nicht im Team ist, sieht nichts und schreibt nichts; außerhalb des Büros erst recht nicht.
  for i in 1..2 loop
    perform set_config('request.jwt.claims', json_build_object('sub', case i when 1 then c else d end, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    select count(*) into n from public.office_modell_grundrisse;if n <> 0 then raise exception 'Fremde sehen % Grundrisse', n; end if;
    begin insert into public.office_modell_grundrisse (datei_id, nr, project_id, name, hoehe, version, daten) values (f, 3, p, 'Fremd', 9, 'plan-1', plan); raise exception 'Fremde legen an'; exception when insufficient_privilege then null; end;
    execute 'reset role';
  end loop;
  perform set_config('request.jwt.claims', '{}', true);
  execute 'set local role anon';
  begin select count(*) into n from public.office_modell_grundrisse; raise exception 'ohne Anmeldung gelesen'; exception when insufficient_privilege then null; end;
  execute 'reset role';
  execute 'set local role service_role';
  select count(*) into n from public.office_modell_grundrisse where project_id = p;if n <> 2 then raise exception 'der Dienst liest %', n; end if;
  begin delete from public.office_modell_grundrisse where datei_id = f; raise exception 'der Dienst löscht'; exception when insufficient_privilege then null; end;
  execute 'reset role';

  -- Mit der Datei gehen ihre Zeichnungen.
  delete from public.minds_work_files where id = f;
  select count(*) into n from public.office_modell_grundrisse where project_id = p;if n <> 0 then raise exception 'übrig: %', n; end if;
end $test$;
rollback;
select 'Grundrisse aus dem Modell: in Ordnung' as ergebnis;
