-- Abnahme: Ein abgegebener Stand der Kostenberechnung ist ein Nachweis (Migration office_kosten_abgabe, 23.12.2026). Wer im Projektteam ist,
-- hält Stände fest wie bisher und trägt ein, wann und an wen einer ging; Fremde nicht; niemand schreibt die Abgabe an der Funktion vorbei;
-- berichtigen und zurücknehmen kann, wer es eingetragen hat, und die Projektleitung; was die Bauherrschaft in Pages sieht, ist abgegeben;
-- gelöscht wird eine Kostenberechnung danach nicht mehr.
-- Alles in einer Transaktion, die zurückgerollt wird.
begin;
do $test$
declare
  l constant uuid := 'fb230000-0000-4000-8000-00000000000a';
  a constant uuid := 'fb230000-0000-4000-8000-00000000000b';
  b constant uuid := 'fb230000-0000-4000-8000-00000000000c';
  f constant uuid := 'fb230000-0000-4000-8000-00000000000d';
  p constant uuid := 'fb230000-0000-4000-8000-0000000000e1';
  k constant uuid := 'fb230000-0000-4000-8000-0000000000c1';
  k2 constant uuid := 'fb230000-0000-4000-8000-0000000000c2';
  q constant uuid := 'fb230000-0000-4000-8000-0000000000e2';
  k3 constant uuid := 'fb230000-0000-4000-8000-0000000000c3';
  v1 uuid; v2 uuid; v3 uuid; v4 uuid; pk uuid; v jsonb; n integer; t text; d date; heute constant date := (now() at time zone 'Europe/Berlin')::date;
begin
  insert into auth.users(id, aud, role, email, instance_id) select x, 'authenticated', 'authenticated', 'fb23' || right(x::text, 1) || '@example.invalid', '00000000-0000-0000-0000-000000000000' from unnest(array[l, a, b, f]) x;
  insert into public.office_members(user_id, email, display_name, role, is_active, must_change_password)
    select x, 'fb23' || right(x::text, 1) || '@example.invalid', 'Person ' || right(x::text, 1), case when x = l then 'projektleiter' else 'member' end, true, false from unnest(array[l, a, b, f]) x;
  insert into public.office_projects (id, number, name, status, projektleiter_id) values (p, '9924', 'Kostenhaus', 'aktiv', l);
  delete from public.office_project_members where project_id = p;
  insert into public.office_project_members (project_id, user_id, added_by) values (p, l, l), (p, a, l), (p, b, l);
  insert into public.office_kosten_instances (id, project_id, project_number, project_name, phase, template_version, owner_id, state)
    values (k, p, '9924', 'Kostenhaus', 'LPH3', '1.0', a, '{"schema":"tba.office.kostenberechnung.v1"}'), (k2, p, '9924', 'Kostenhaus', 'LPH3', '1.0', a, '{"schema":"tba.office.kostenberechnung.v1"}');

  -- Festhalten wie bisher; die Abgabe lässt sich dabei nicht gleich mitschreiben.
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  insert into public.office_kosten_versions (instance_id, label, state, server_revision, created_by) values (k, 'Kostenbesprechung', '{"x":1}', 1, a) returning id into v1;
  insert into public.office_kosten_versions (instance_id, label, state, server_revision, created_by) values (k, 'Zweiter Stand', '{"x":2}', 1, a) returning id into v2;
  begin insert into public.office_kosten_versions (instance_id, label, state, server_revision, created_by, abgegeben_am, abgegeben_an) values (k, 'Vorbei', '{}', 1, a, heute, 'Bauherr'); raise exception 'Abgabe beim Anlegen'; exception when insufficient_privilege then null; end;
  begin update public.office_kosten_versions set abgegeben_an = 'x' where id = v1; raise exception 'Abgabe von Hand'; exception when insufficient_privilege then null; end;

  -- Eintragen: ohne Tag gilt heute; an wen, ist nötig; in der Zukunft geht nichts.
  begin perform public.office_kosten_stand_abgeben(v1, '  '); raise exception 'ohne Empfänger'; exception when invalid_parameter_value then null; end;
  begin perform public.office_kosten_stand_abgeben(v1, 'Bauherr', heute + 1); raise exception 'in der Zukunft'; exception when invalid_parameter_value then null; end;
  begin perform public.office_kosten_stand_abgeben(v1, 'Bauherr', null, '[]'); raise exception 'falsche Angaben'; exception when invalid_parameter_value then null; end;
  v := public.office_kosten_stand_abgeben(v1, ' Familie Muster ', null, '{"annahmen_prozent":38,"ki_preise":3}');
  if v ->> 'abgegeben_an' <> 'Familie Muster' or (v ->> 'abgegeben_am')::date <> heute then raise exception 'Antwort: %', v; end if;
  select abgegeben_an, abgegeben_am, (abgabe_pruefung ->> 'ki_preise')::integer into t, d, n from public.office_kosten_versions where id = v1;
  if t <> 'Familie Muster' or d <> heute or n <> 3 then raise exception 'gespeichert: % % %', t, d, n; end if;
  if (select state ->> 'x' from public.office_kosten_versions where id = v1) <> '1' then raise exception 'Der Stand hat sich geändert'; end if;
  -- Berichtigen, wer es eingetragen hat; die Prüfung von damals bleibt.
  perform public.office_kosten_stand_abgeben(v1, 'Familie Muster', heute - 2);
  select abgegeben_am, (abgabe_pruefung ->> 'ki_preise')::integer into d, n from public.office_kosten_versions where id = v1;
  if d <> heute - 2 or n <> 3 then raise exception 'berichtigt: % %', d, n; end if;
  execute 'reset role';

  -- Eine andere Person im Team berichtigt nicht, trägt aber einen anderen Stand ein; die Projektleitung berichtigt.
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin perform public.office_kosten_stand_abgeben(v1, 'Jemand'); raise exception 'Fremde Abgabe geändert'; exception when insufficient_privilege then null; end;
  perform public.office_kosten_stand_abgeben(v2, 'Bank');
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', l, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.office_kosten_stand_abgeben(v1, 'Bauherrschaft Muster', heute - 1);
  execute 'reset role';
  if (select abgegeben_an from public.office_kosten_versions where id = v1) <> 'Bauherrschaft Muster' then raise exception 'Projektleitung berichtigt nicht'; end if;

  -- Wer nicht im Projektteam ist, trägt nichts ein; ohne Anmeldung geht nichts.
  perform set_config('request.jwt.claims', json_build_object('sub', f, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin perform public.office_kosten_stand_abgeben(v2, 'Fremd'); raise exception 'Fremde tragen ein'; exception when insufficient_privilege then null; end;
  begin perform public.office_kosten_stand_abgeben(gen_random_uuid(), 'Fremd'); raise exception 'unbekannter Stand'; exception when insufficient_privilege then null; end;
  execute 'reset role';
  if has_function_privilege('anon', 'public.office_kosten_stand_abgeben(uuid, text, date, jsonb, boolean)', 'execute') then raise exception 'anon darf ausführen'; end if;

  -- Der Verlauf nennt die Abgabe; der Assistent liest sie dort.
  select count(*) into n from public.office_projekt_ereignisse where project_id = p and bereich = 'kosten' and titel like 'Kosten abgegeben: %';
  if n <> 4 then raise exception 'Verlauf: %', n; end if;

  -- Pages: Erst wenn die Bauherrschaft den Stand sieht, ist er abgegeben; ein fremder Stand bleibt unberührt.
  insert into public.office_projects (id, number, name, status, projektleiter_id) values (q, '9925', 'Anderes Haus', 'aktiv', l);
  insert into public.office_kosten_instances (id, project_id, project_number, project_name, phase, template_version, owner_id, state) values (k3, q, '9925', 'Anderes Haus', 'LPH3', '1.0', l, '{"schema":"tba.office.kostenberechnung.v1"}');
  insert into public.office_kosten_versions (instance_id, label, state, server_revision, created_by) values (k3, 'Fremder Stand', '{}', 1, l) returning id into v4;
  perform set_config('request.jwt.claims', json_build_object('sub', l, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  insert into public.office_kosten_versions (instance_id, label, state, server_revision, created_by) values (k, 'Für Pages', '{"x":3}', 1, l) returning id into v3;
  insert into public.office_pages_kosten (project_id, titel, stufe, kosten_version_id, fuer_bauherr, veroeffentlicht) values (p, 'Kosten', 'kostenberechnung', v3, true, false) returning id into pk;
  if (select abgegeben_am from public.office_kosten_versions where id = v3) is not null then raise exception 'Unveröffentlichtes gilt als abgegeben'; end if;
  update public.office_pages_kosten set veroeffentlicht = true where id = pk;
  select abgegeben_am, abgegeben_an into d, t from public.office_kosten_versions where id = v3;
  if d is distinct from heute or t <> 'Bauherrschaft, über Pages' then raise exception 'Pages: % %', d, t; end if;
  insert into public.office_pages_kosten (project_id, titel, stufe, kosten_version_id, fuer_bauherr, veroeffentlicht) values (p, 'Schon abgegeben', 'kostenberechnung', v1, true, true), (p, 'Fremd', 'kostenberechnung', v4, true, true);
  if (select abgegeben_an from public.office_kosten_versions where id = v1) <> 'Bauherrschaft Muster' then raise exception 'Pages überschreibt einen Eintrag'; end if;
  -- Zurücknehmen: nicht, solange die Bauherrschaft ihn sieht; danach ja, und der Verlauf nennt es.
  begin perform public.office_kosten_stand_abgeben(v3, null, p_zurueck => true); raise exception 'zurückgenommen, obwohl sichtbar'; exception when invalid_parameter_value then null; end;
  update public.office_pages_kosten set veroeffentlicht = false where id = pk;
  if (select abgegeben_am from public.office_kosten_versions where id = v3) is null then raise exception 'Von der Seite genommen ist nicht zurückgenommen'; end if;
  v := public.office_kosten_stand_abgeben(v3, null, p_zurueck => true);
  if v ->> 'abgegeben_am' is not null or (select num_nonnulls(abgegeben_am, abgegeben_an, abgegeben_von, abgabe_eingetragen, abgabe_pruefung) from public.office_kosten_versions where id = v3) <> 0 then raise exception 'Zurücknehmen: %', v; end if;
  perform public.office_kosten_stand_abgeben(v3, null, p_zurueck => true);
  execute 'reset role';
  if (select abgegeben_am from public.office_kosten_versions where id = v4) is not null then raise exception 'Stand eines anderen Projekts eingetragen'; end if;
  select count(*) into n from public.office_projekt_ereignisse where project_id = p and bereich = 'kosten' and (titel like 'Kosten abgegeben: Für Pages, an Bauherrschaft, über Pages' or titel like 'Abgabe zurückgenommen: Für Pages, %');
  if n <> 2 then raise exception 'Verlauf Pages: %', n; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin perform public.office_kosten_stand_abgeben(v1, null, p_zurueck => true); raise exception 'Fremden Eintrag zurückgenommen'; exception when insufficient_privilege then null; end;
  execute 'reset role';

  -- Löschen: mit abgegebenem Stand nicht, ohne wie bisher.
  perform set_config('request.jwt.claims', json_build_object('sub', l, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin delete from public.office_kosten_instances where id = k; raise exception 'gelöscht trotz Abgabe'; exception when restrict_violation then null; end;
  delete from public.office_kosten_instances where id = k2;
  execute 'reset role';
  if exists (select 1 from public.office_kosten_instances where id = k2) or not exists (select 1 from public.office_kosten_instances where id = k) then raise exception 'Löschen'; end if;
  -- Archiviert: nichts mehr einzutragen.
  update public.office_kosten_instances set is_archived = true where id = k;
  perform set_config('request.jwt.claims', json_build_object('sub', l, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin perform public.office_kosten_stand_abgeben(v2, 'Spät'); raise exception 'im Archiv eingetragen'; exception when insufficient_privilege then null; end;
  execute 'reset role';
  raise notice 'Kosten abgeben: geprüft';
end
$test$;
rollback;
