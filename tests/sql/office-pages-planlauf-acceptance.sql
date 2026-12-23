-- Abnahme · Pages: Planlauf der Fachplanung (Migration 20261223130000_office_pages_planlauf.sql), 23.12.2026.
-- Erfundene Personen und Projekte; alles läuft in einer Transaktion, die am Ende zurückgerollt wird. A = Projektleitung von P, B = Team von
-- P, C = ohne Bezug zu P. Was die Fachplanung tut, läuft mit der Rolle, mit der pages-tuer schreibt (service_role), nicht als Eigentümer.
begin;
do $test$
declare
  a constant uuid := 'fb240000-0000-4000-8000-00000000000a';
  b constant uuid := 'fb240000-0000-4000-8000-00000000000b';
  c constant uuid := 'fb240000-0000-4000-8000-00000000000c';
  p constant uuid := 'fb240000-0000-4000-8000-0000000000e1';
  q constant uuid := 'fb240000-0000-4000-8000-0000000000e2';
  k constant uuid := 'fb240000-0000-4000-8000-0000000000f1';
  r constant uuid := 'fb240000-0000-4000-8000-0000000000f2';
  w constant uuid := 'fb240000-0000-4000-8000-0000000000f3';
  y constant uuid := 'fb240000-0000-4000-8000-0000000000f4';
  s constant uuid := 'fb240000-0000-4000-8000-0000000000d1';
  d constant jsonb := '{"disziplin":"TWP","art":"arbeitsstand","nachricht":"Bitte prüfen.","von":"Tina Trag","mail":"tina@example.invalid","dateien":[{"name":"Deckenplan.pdf","groesse":10,"pfad":"pages-eingang/x/1-Deckenplan.pdf"}]}';
  t text; e uuid; z uuid; n integer;
begin
  insert into auth.users(id, aud, role, email, instance_id) select x, 'authenticated', 'authenticated', x || '@example.invalid', '00000000-0000-0000-0000-000000000000' from unnest(array[a, b, c]) x;
  insert into public.office_members(user_id, email, display_name, role, is_active, must_change_password) values
    (a, a || '@example.invalid', 'Anna Leitung', 'projektleiter', true, false), (b, b || '@example.invalid', 'Ben Team', 'member', true, false), (c, c || '@example.invalid', 'Cem Fremd', 'member', true, false);
  insert into public.office_projects (id, number, name, status, projektleiter_id) values (p, '9926', 'Planlaufhaus', 'aktiv', a), (q, '9927', 'Anderes Haus', 'aktiv', a);
  insert into public.office_project_members (project_id, user_id, added_by) values (p, b, a) on conflict do nothing;
  insert into public.office_pages_seiten (project_id, titel) values (p, 'Planlaufhaus');
  insert into public.office_pages_staende (id, project_id, titel, art, datum) values (s, p, 'Vorabzug 01', 'vorabzug', '2027-01-12');

  -- Ausgeschaltet nimmt Pages nichts an; und nur der Dienst schreibt im Namen der Fachplanung.
  execute 'set local role service_role';
  begin perform public.office_pages_beitrag_beginnt(p, k, d); raise exception 'Bereich war aus'; exception when insufficient_privilege then null; end;
  execute 'reset role';
  update public.office_pages_seiten set bereiche = bereiche || '{"planlauf":true}'::jsonb where project_id = p;
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
  begin perform public.office_pages_beitrag_beginnt(p, k, d); raise exception 'für alle offen'; exception when insufficient_privilege then null; end;
  begin perform public.office_pages_beitrag_da(p, k, '[]', 'x'); raise exception 'da für alle offen'; exception when insufficient_privilege then null; end;
  begin perform public.office_pages_beitrag_geleert(k); raise exception 'geleert für alle offen'; exception when insufficient_privilege then null; end;
  begin insert into public.office_pages_beitraege (id, project_id, disziplin, art, von) values (k, p, 'TWP', 'endstand', 'x'); raise exception 'Tabelle beschreibbar'; exception when insufficient_privilege then null; end;
  execute 'reset role'; perform set_config('request.jwt.claims', '{}', true);

  -- Ankündigen, noch einmal nach einem Abriss, dann ist alles oben. Bis dahin sieht das Büro nichts.
  execute 'set local role service_role';
  t := public.office_pages_beitrag_beginnt(p, k, d); if t <> 'laedt' then raise exception 'beginnt: %', t; end if;
  t := public.office_pages_beitrag_beginnt(p, k, d || '{"nachricht":"Bitte bis Freitag prüfen."}'); if t <> 'laedt' then raise exception 'noch einmal: %', t; end if;
  begin perform public.office_pages_beitrag_beginnt(p, k, d || '{"mail":"andere@example.invalid"}'); raise exception 'fremder Beitrag fortgesetzt'; exception when invalid_parameter_value then null; end;
  begin perform public.office_pages_beitrag_beginnt(p, w, d || '{"disziplin":"twp"}'); raise exception 'Kürzel falsch'; exception when check_violation then null; end;
  begin perform public.office_pages_beitrag_beginnt(p, w, d || '{"art":"rueckmeldung"}'); raise exception 'Rückmeldung ohne Ergebnis'; exception when check_violation then null; end;
  begin perform public.office_pages_beitrag_beginnt(q, w, d); raise exception 'ohne Seite angenommen'; exception when insufficient_privilege then null; end;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
  if (select count(*) from public.office_pages_beitraege) <> 0 then raise exception 'halb Geladenes ist sichtbar'; end if;
  begin perform public.office_pages_beitrag_verwerfen(k); raise exception 'halb Geladenes verworfen'; exception when insufficient_privilege then null; end;
  execute 'reset role'; execute 'set local role service_role';
  begin perform public.office_pages_beitrag_da(p, k, '[]', 'x'); raise exception 'ohne Dateien da'; exception when invalid_parameter_value then null; end;
  t := public.office_pages_beitrag_da(p, k, d -> 'dateien', 'Tragwerk: Arbeitsstand 01'); if t <> 'da' then raise exception 'da: %', t; end if;
  t := public.office_pages_beitrag_da(p, k, d -> 'dateien', 'Tragwerk: Arbeitsstand 01'); if t <> 'da' then raise exception 'zweimal da: %', t; end if;
  t := public.office_pages_beitrag_beginnt(p, k, d); if t <> 'da' then raise exception 'nach dem Ankommen noch offen: %', t; end if;
  execute 'reset role';
  select x.titel || '/' || x.status || '/' || x.text || '/' || (x.bezug -> 'antworten' -> 0 ->> 0) into t from public.office_projekt_fragen x where x.project_id = p and x.schluessel = 'planlauf:' || k;
  if t is distinct from 'Tragwerk: Arbeitsstand 01/offen/1 Datei von Tina Trag. Bitte bis Freitag prüfen./austausch' then raise exception 'Braucht Sie: %', t; end if;

  -- Lesen: Team und Leitung, sonst niemand.
  perform set_config('request.jwt.claims', json_build_object('sub', c, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
  if (select count(*) from public.office_pages_beitraege) <> 0 then raise exception 'Fremde lesen'; end if;
  begin perform public.office_pages_beitrag_verwerfen(k); raise exception 'Fremde verwerfen'; exception when insufficient_privilege then null; end;
  execute 'reset role'; execute 'set local role anon';
  begin perform 1 from public.office_pages_beitraege; raise exception 'anon liest'; exception when insufficient_privilege then null; end;
  execute 'reset role';

  -- Das Team übernimmt den Beitrag in einen Eingang, genau einmal; danach ist die Karte weg, und nur die Tür leert die Pfade.
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
  if (select count(*) from public.office_pages_beitraege) <> 1 then raise exception 'Team liest nicht'; end if;
  begin perform public.office_pages_beitrag_uebernehmen(k); raise exception 'ohne Eingang übernommen'; exception when invalid_parameter_value then null; end;
  insert into public.office_eingaenge (project_id, titel) values (p, 'Eingang') returning id into e;
  perform public.office_pages_beitrag_uebernehmen(k, e);
  begin perform public.office_pages_beitrag_uebernehmen(k, e); raise exception 'zweimal übernommen'; exception when serialization_failure then null; end;
  execute 'reset role'; execute 'set local role service_role'; perform public.office_pages_beitrag_geleert(k); execute 'reset role';
  select x.status || '/' || (x.eingang_id = e)::text || '/' || (x.erledigt_von = b)::text || '/' || (x.dateien -> 0 ->> 'name') || '/' || (x.dateien -> 0 ? 'pfad')::text into t from public.office_pages_beitraege x where x.id = k;
  if t is distinct from 'uebernommen/true/true/Deckenplan.pdf/false' then raise exception 'übernommen: %', t; end if;
  if (select x.status from public.office_projekt_fragen x where x.schluessel = 'planlauf:' || k) <> 'erledigt' then raise exception 'Karte bleibt'; end if;

  -- Ist der Eingang eingetragen, bleibt der Beitrag übernommen; vorher lässt er sich mit ihm verwerfen.
  execute 'set local role authenticated'; perform public.office_eingang_eintragen(e, '{"datum":"2027-01-12"}'); execute 'reset role';
  execute 'set local role service_role';
  perform public.office_pages_beitrag_beginnt(p, y, d || '{"art":"endstand"}'); perform public.office_pages_beitrag_da(p, y, d -> 'dateien', 'Tragwerk: Endstand');
  execute 'reset role'; execute 'set local role authenticated';
  begin perform public.office_pages_beitrag_verwerfen(k); raise exception 'Eingetragenes verworfen'; exception when serialization_failure then null; end;
  insert into public.office_eingaenge (project_id, titel) values (p, 'Eingang') returning id into e;
  perform public.office_pages_beitrag_uebernehmen(y, e); perform public.office_pages_beitrag_verwerfen(y);
  begin perform public.office_pages_beitrag_verwerfen(y); raise exception 'zweimal verworfen'; exception when serialization_failure then null; end;
  execute 'reset role';
  if (select x.status from public.office_pages_beitraege x where x.id = y) <> 'verworfen' then raise exception 'nicht verworfen'; end if;

  -- Rückmeldung zum Planstand: Sie steht danach in der Liste «Eingang», in der vorhandenen Zeile oder einer neuen.
  execute 'set local role service_role';
  begin perform public.office_pages_beitrag_beginnt(p, w, jsonb_build_object('disziplin','HLS','art','rueckmeldung','ergebnis','stimmt','stand', q,'von','Hans Heiz','mail','h@example.invalid','dateien','[]'::jsonb)); raise exception 'fremder Stand'; exception when invalid_parameter_value then null; end;
  perform public.office_pages_beitrag_beginnt(p, r, jsonb_build_object('disziplin','TWP','art','rueckmeldung','ergebnis','vorbehalt','stand', s,'nachricht','Stütze Achse 3 fehlt.','von','Tina Trag','mail','tina@example.invalid','dateien','[]'::jsonb));
  perform public.office_pages_beitrag_da(p, r, '[]', 'Tragwerk: Vorbehalt zu Vorabzug 01');
  execute 'reset role'; perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
  perform public.office_pages_beitrag_uebernehmen(r);
  execute 'reset role';
  select z0.id, z0.daten ->> 'disziplin' || '/' || (z0.daten ->> 'rueckmeldung') || '/' || (z0.daten ->> 'vorbehalt') into z, t from public.office_projektdokument_zeilen z0 join public.office_projektdokumente d0 on d0.id = z0.dokument_id and d0.art = 'eingang' where d0.project_id = p;
  if t is distinct from 'TWP/Vorbehalt/Stütze Achse 3 fehlt.' then raise exception 'Liste: %', t; end if;
  execute 'set local role service_role';
  perform public.office_pages_beitrag_beginnt(p, w, jsonb_build_object('disziplin','TWP','art','rueckmeldung','ergebnis','stimmt','stand', s,'von','Tina Trag','mail','tina@example.invalid','dateien','[]'::jsonb));
  perform public.office_pages_beitrag_da(p, w, '[]', 'Tragwerk: Vorabzug 01 stimmt überein');
  execute 'reset role'; execute 'set local role authenticated';
  begin perform public.office_pages_beitrag_uebernehmen(w, null, q); raise exception 'fremde Zeile'; exception when serialization_failure then null; end;
  perform public.office_pages_beitrag_uebernehmen(w, null, z);
  execute 'reset role';
  select count(*), max(z0.daten ->> 'rueckmeldung') || '/' || max(z0.daten ->> 'vorbehalt') into n, t from public.office_projektdokument_zeilen z0 join public.office_projektdokumente d0 on d0.id = z0.dokument_id and d0.art = 'eingang' where d0.project_id = p;
  if n <> 1 or t <> 'stimmt überein/' then raise exception 'fortgeschrieben: % %', n, t; end if;
  perform set_config('request.jwt.claims', '{}', true);
end $test$;
rollback;
