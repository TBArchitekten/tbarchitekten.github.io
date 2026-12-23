-- Abnahme: Aufbauten je Projekt (23.12.2026; Migration 20261223203000_office_aufbauten.sql). Das Projektteam legt an und ändert, jede Schicht hat
-- Namen und Dicke, ein Kürzel gibt es je Projekt einmal, frühere Fassungen bleiben. Eine Transaktion, die zurückgerollt wird.
begin;
do $test$
declare
  a constant uuid := 'fb270000-0000-4000-8000-00000000000a'; b constant uuid := 'fb270000-0000-4000-8000-00000000000b';
  c constant uuid := 'fb270000-0000-4000-8000-00000000000c'; d constant uuid := 'fb270000-0000-4000-8000-00000000000d';
  p constant uuid := 'fb270000-0000-4000-8000-0000000000e1'; alt constant uuid := 'fb270000-0000-4000-8000-0000000000e2';
  s constant jsonb := '[{"n":"Außenputz","d":20},{"n":"Hochlochziegel","d":425},{"n":"Innenputz","d":15}]';
  k uuid; k2 uuid; n integer; r public.office_aufbauten;
begin
  insert into auth.users(id, aud, role, email, instance_id) select u, 'authenticated', 'authenticated', 'fb27' || right(u::text, 1) || '@example.invalid', '00000000-0000-0000-0000-000000000000' from unnest(array[a, b, c, d]) u;
  -- a leitet das Projekt, b ist im Team, c ist Mitglied ohne Team, d gehört nicht zum Büro
  insert into public.office_members(user_id, email, display_name, role, is_active, must_change_password)
    select u, 'fb27' || right(u::text, 1) || '@example.invalid', 'Person ' || right(u::text, 1), 'member', true, false from unnest(array[a, b, c]) u;
  insert into public.office_projects (id, number, name, status, projektleiter_id) values (p, '9928', 'Modellhaus', 'aktiv', a), (alt, '9929', 'Altes Haus', 'archiviert', a);
  delete from public.office_project_members where project_id in (p, alt);
  insert into public.office_project_members (project_id, user_id, added_by) values (p, b, a);

  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  insert into public.office_aufbauten (project_id, art, kuerzel, name, schichten) values (p, 'aussenwand', 'AW 1', 'Ziegel, einschalig', s) returning id into k;
  begin insert into public.office_aufbauten (project_id, art, kuerzel, name, schichten) values (p, 'aussenwand', 'AW1', 'Noch einer', s); raise exception 'Kürzel zweimal'; exception when unique_violation then null; end;
  begin insert into public.office_aufbauten (project_id, art, kuerzel, name, schichten) values (p, 'aussenwand', 'Wand', 'Ohne Nummer', s); raise exception 'Kürzel ohne Nummer'; exception when check_violation then null; end;
  begin insert into public.office_aufbauten (project_id, art, kuerzel, name, schichten) values (p, 'aussenwand', 'AW 2', 'Leer', '[]'); raise exception 'ohne Schicht'; exception when check_violation then null; end;
  begin insert into public.office_aufbauten (project_id, art, kuerzel, name, schichten) values (p, 'aussenwand', 'AW 2', 'Ohne Dicke', '[{"n":"Putz"}]'); raise exception 'Schicht ohne Dicke'; exception when check_violation then null; end;
  begin insert into public.office_aufbauten (project_id, art, kuerzel, name, schichten) values (p, 'aussenwand', 'AW 2', 'Ohne Namen', '[{"n":" ","d":10}]'); raise exception 'Schicht ohne Namen'; exception when check_violation then null; end;
  begin insert into public.office_aufbauten (project_id, art, kuerzel, name, schichten) values (p, 'aussenwand', 'AW 2', 'Falsches Produkt', '[{"n":"Putz","d":10,"produkt":"x"}]'); raise exception 'Produkt ohne Kennung'; exception when check_violation then null; end;
  begin insert into public.office_aufbauten (project_id, art, kuerzel, name, schichten) values (alt, 'aussenwand', 'AW 1', 'Zu spät', s); raise exception 'in einem archivierten Projekt'; exception when insufficient_privilege then null; end;
  begin insert into public.office_aufbauten (project_id, art, kuerzel, name, schichten, created_by) values (p, 'aussenwand', 'AW 2', 'Fremd', s, a); raise exception 'im Namen einer anderen Person'; exception when insufficient_privilege then null; end;
  begin delete from public.office_aufbauten where id = k; raise exception 'gelöscht'; exception when insufficient_privilege then null; end;
  execute 'reset role';

  -- Die Leitung ändert eine Schicht: Revision, Verlauf und Person stimmen; der Verlauf lässt sich nicht von Hand schreiben.
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  update public.office_aufbauten set schichten = jsonb_set(s, '{1}', '{"n":"Hochlochziegel","d":365,"produkt":"fb270000-0000-4000-8000-0000000000f1","pn":"Ziegel T8"}'), verlauf = '[{"falsch":1}]' where id = k and server_revision = 1;
  get diagnostics n = row_count;if n <> 1 then raise exception 'nicht geändert'; end if;
  select * into r from public.office_aufbauten where id = k;
  if r.server_revision <> 2 or r.updated_by <> a or r.created_by <> b then raise exception 'Revision oder Person: % % %', r.server_revision, r.updated_by, r.created_by; end if;
  if jsonb_array_length(r.verlauf) <> 1 or (r.verlauf->0->'schichten'->1->>'d')::int <> 425 then raise exception 'Verlauf %', r.verlauf; end if;
  update public.office_aufbauten set notiz = 'Rückfrage an die Bauphysik' where id = k and server_revision = 1;get diagnostics n = row_count;if n <> 0 then raise exception 'alte Revision überschreibt'; end if;
  update public.office_aufbauten set notiz = 'Rückfrage an die Bauphysik' where id = k and server_revision = 2;
  select jsonb_array_length(verlauf) into n from public.office_aufbauten where id = k;if n <> 1 then raise exception 'eine Notiz ist keine neue Fassung'; end if;
  for i in 1..25 loop update public.office_aufbauten set name = 'Fassung ' || i where id = k; end loop;
  select jsonb_array_length(verlauf) into n from public.office_aufbauten where id = k;if n <> 20 then raise exception 'Verlauf wächst auf %', n; end if;
  begin update public.office_aufbauten set project_id = alt where id = k; raise exception 'in ein anderes Projekt'; exception when check_violation or insufficient_privilege then null; end;
  -- Archiviert gibt es sein Kürzel frei.
  update public.office_aufbauten set archiviert = true where id = k;
  insert into public.office_aufbauten (project_id, art, kuerzel, name, schichten) values (p, 'aussenwand', 'AW 1', 'Holzrahmen', s) returning id into k2;
  begin update public.office_aufbauten set archiviert = false where id = k; raise exception 'zweimal AW 1'; exception when unique_violation then null; end;
  execute 'reset role';

  -- Wer nicht im Team ist, sieht nichts und ändert nichts; außerhalb des Büros erst recht nicht.
  for i in 1..2 loop
    perform set_config('request.jwt.claims', json_build_object('sub', case i when 1 then c else d end, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    select count(*) into n from public.office_aufbauten where project_id = p;if n <> 0 then raise exception 'Fremde sehen % Aufbauten', n; end if;
    update public.office_aufbauten set name = 'x' where id = k2;get diagnostics n = row_count;if n <> 0 then raise exception 'Fremde ändern'; end if;
    begin insert into public.office_aufbauten (project_id, art, kuerzel, name, schichten) values (p, 'decke', 'DE 1', 'Fremd', s); raise exception 'Fremde legen an'; exception when insufficient_privilege then null; end;
    execute 'reset role';
  end loop;
  perform set_config('request.jwt.claims', '{}', true);
  execute 'set local role anon';
  begin select count(*) into n from public.office_aufbauten; raise exception 'anon liest'; exception when insufficient_privilege then null; end;
  execute 'reset role';
  raise notice 'office-aufbauten: ok';
end $test$;
rollback;
