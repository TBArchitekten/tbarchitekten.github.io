-- Abnahme · Pages: Fragen in beide Richtungen (Migration 20261223100000_office_pages_fragen.sql), 23.12.2026.
-- Erfundene Personen und Projekte; alles läuft in einer Transaktion, die am Ende zurückgerollt wird. A = Projektleitung von P, B = Team von
-- P, C = ohne Bezug zu P. Was die Bauherrschaft tut, läuft mit der Rolle, mit der pages-tuer schreibt (service_role), nicht als Eigentümer.
begin;
do $test$
declare
  a constant uuid := 'fa240000-0000-4000-8000-00000000000a';
  b constant uuid := 'fa240000-0000-4000-8000-00000000000b';
  c constant uuid := 'fa240000-0000-4000-8000-00000000000c';
  p constant uuid := 'fa240000-0000-4000-8000-0000000000e1';
  q constant uuid := 'fa240000-0000-4000-8000-0000000000e2';
  k1 constant uuid := 'fa240000-0000-4000-8000-0000000000f1';
  k2 constant uuid := 'fa240000-0000-4000-8000-0000000000f2';
  v jsonb; t text; n integer; z uuid; f uuid; i integer;
begin
  insert into auth.users(id, aud, role, email, instance_id) select x, 'authenticated', 'authenticated', x || '@example.invalid', '00000000-0000-0000-0000-000000000000' from unnest(array[a, b, c]) x;
  insert into public.office_members(user_id, email, display_name, role, is_active, must_change_password) values
    (a, a || '@example.invalid', 'Anna Leitung', 'projektleiter', true, false), (b, b || '@example.invalid', 'Ben Team', 'member', true, false), (c, c || '@example.invalid', 'Cem Fremd', 'member', true, false);
  insert into public.office_projects (id, number, name, status, projektleiter_id) values (p, '9924', 'Fragehaus', 'aktiv', a), (q, '9925', 'Anderes Haus', 'aktiv', a);
  insert into public.office_project_members (project_id, user_id, added_by) values (p, b, a) on conflict do nothing;
  insert into public.office_pages_seiten (project_id, titel) values (p, 'Fragehaus');

  -- Ausgeschaltet nimmt Pages keine Frage an; nur der Dienst darf im Namen der Bauherrschaft schreiben.
  execute 'set local role service_role';
  begin perform public.office_pages_bauherr_fragt(p, k1, 'Wann beginnt der Rohbau?', 'Frau Muster'); raise exception 'Bereich war aus'; exception when insufficient_privilege then null; end;
  execute 'reset role';
  update public.office_pages_seiten set bereiche = bereiche || '{"fragen":true}'::jsonb where project_id = p;
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin perform public.office_pages_bauherr_fragt(p, k1, 'Wann beginnt der Rohbau?', 'Frau Muster'); raise exception 'für alle offen'; exception when insufficient_privilege then null; end;
  begin insert into public.office_pages_fragen (project_id, an, frage, von) values (p, 'buero', 'Direkt', 'x'); raise exception 'Tabelle beschreibbar'; exception when insufficient_privilege then null; end;
  execute 'reset role';
  perform set_config('request.jwt.claims', '{}', true);

  -- Die Bauherrschaft fragt: eine offene Klärung, eine Karte in «Braucht Sie», und nach einem Abriss nichts doppelt.
  execute 'set local role service_role';
  v := public.office_pages_bauherr_fragt(p, k1, E'  Wann beginnt der Rohbau?\x07 ', 'Frau Muster'); if v ->> 'ok' <> 'true' then raise exception 'Frage: %', v; end if;
  v := public.office_pages_bauherr_fragt(p, k1, 'Wann beginnt der Rohbau?', 'Frau Muster'); if v ->> 'schon' <> 'true' then raise exception 'doppelt: %', v; end if;
  begin perform public.office_pages_bauherr_fragt(p, k2, ' ', 'Frau Muster'); raise exception 'leer angenommen'; exception when invalid_parameter_value then null; end;
  begin perform public.office_pages_bauherr_fragt(q, k2, 'Andere Seite?', 'Frau Muster'); raise exception 'ohne Seite angenommen'; exception when insufficient_privilege then null; end;
  execute 'reset role';
  select f0.zeile_id, f0.frage || '/' || f0.von || '/' || f0.an into z, t from public.office_pages_fragen f0 where f0.id = k1; if t <> 'Wann beginnt der Rohbau?/Frau Muster/buero' then raise exception 'gespeichert: %', t; end if;
  select x.daten ->> 'status' || '/' || (x.daten ->> 'verantwortlich') || '/' || (x.daten ->> 'sachverhalt') || '/' || (x.daten ->> 'runde') || '/' || (x.daten ->> 'disziplinen') || '/' || (x.created_by = a)::text into t from public.office_projektdokument_zeilen x where x.id = z;
  if t is distinct from 'offen/ARCH/Wann beginnt der Rohbau?/01/["AG"]/true' then raise exception 'Klärung: %', t; end if;
  if (select count(*) from public.office_projektdokument_zeilen x join public.office_projektdokumente d on d.id = x.dokument_id where d.project_id = p) <> 1 then raise exception 'Klärung doppelt'; end if;
  select x.titel || '/' || x.status || '/' || x.gewicht || '/' || (x.bezug -> 'antworten' -> 0 ->> 0) into t from public.office_projekt_fragen x where x.project_id = p and x.schluessel = 'bauherr:' || k1; if t is distinct from 'Frage der Bauherrschaft/offen/88/pages' then raise exception 'Braucht Sie: %', t; end if;
  -- Lesen: Team und Leitung, sonst niemand.
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
  if (select count(*) from public.office_pages_fragen) <> 1 then raise exception 'Team liest nicht'; end if;
  begin perform public.office_pages_frage_beantworten(k1, 'Im April.', true); raise exception 'Team antwortet der Bauherrschaft'; exception when insufficient_privilege then null; end;
  execute 'reset role'; perform set_config('request.jwt.claims', json_build_object('sub', c, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
  if (select count(*) from public.office_pages_fragen) <> 0 then raise exception 'Fremde lesen'; end if;
  begin perform public.office_pages_frage_stellen(p, '[{"frage":"Fremd?"}]'); raise exception 'Fremde fragen'; exception when insufficient_privilege then null; end;
  execute 'reset role'; execute 'set local role anon';
  begin perform 1 from public.office_pages_fragen; raise exception 'anon liest'; exception when insufficient_privilege then null; end;
  execute 'reset role';

  -- Die Projektleitung antwortet; damit ist die Klärung gelöst und die Karte beantwortet.
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
  perform public.office_pages_frage_beantworten(k1, 'Am 01.04.2027.', true);
  execute 'reset role';
  select f0.antwort || '/' || f0.antwort_von into t from public.office_pages_fragen f0 where f0.id = k1; if t <> 'Am 01.04.2027./Anna Leitung' then raise exception 'Antwort: %', t; end if;
  select x.daten ->> 'status' || '/' || (x.daten ->> 'loesung') || '/' || ((x.daten ->> 'erledigt_am') ~ '^\d{4}-\d\d-\d\d$')::text into t from public.office_projektdokument_zeilen x where x.id = z; if t <> 'gelöst/Am 01.04.2027./true' then raise exception 'Klärung danach: %', t; end if;
  if (select x.status from public.office_projekt_fragen x where x.schluessel = 'bauherr:' || k1) <> 'beantwortet' then raise exception 'Karte noch offen'; end if;

  -- Das Büro fragt: eine Klärung, die an der Bauherrschaft hängt, und eine neue; keine zweimal.
  execute 'set local role authenticated';
  insert into public.office_projektdokument_zeilen (dokument_id, daten, created_by) select d.id, '{"sachverhalt":"Bauherr zögert beim Kamin","verantwortlich":"AG","status":"offen"}', a from public.office_projektdokumente d where d.project_id = p and d.art = 'klaerungsliste' returning id into z;
  n := public.office_pages_frage_stellen(p, jsonb_build_array(jsonb_build_object('zeile', z, 'frage', 'Soll der Kamin bleiben?', 'bis', '2027-01-15'), jsonb_build_object('frage', 'Wer verwaltet den Schlüssel?'))); if n <> 2 then raise exception 'gestellt: %', n; end if;
  n := public.office_pages_frage_stellen(p, jsonb_build_array(jsonb_build_object('zeile', z, 'frage', 'Noch einmal?'))); if n <> 0 then raise exception 'zweimal gestellt'; end if;
  begin perform public.office_pages_frage_stellen(p, jsonb_build_array(jsonb_build_object('zeile', gen_random_uuid(), 'frage', 'Fremde Klärung?'))); raise exception 'fremde Klärung'; exception when no_data_found then null; end;
  begin perform public.office_pages_frage_stellen(q, '[{"frage":"Ohne Seite?"}]'); raise exception 'ohne Seite'; exception when invalid_parameter_value then null; end;
  execute 'reset role';
  select f0.id into f from public.office_pages_fragen f0 where f0.zeile_id = z; if (select f0.frage || '/' || f0.bis || '/' || f0.von from public.office_pages_fragen f0 where f0.id = f) <> 'Soll der Kamin bleiben?/2027-01-15/Anna Leitung' then raise exception 'Frage des Büros'; end if;
  if (select count(*) from public.office_projektdokument_zeilen x join public.office_projektdokumente d on d.id = x.dokument_id where d.project_id = p and x.daten ->> 'verantwortlich' = 'AG') <> 2 then raise exception 'neue Klärung fehlt'; end if;

  -- Die Bauherrschaft antwortet einmal; die Klärung bleibt offen, bis das Büro sie löst.
  perform set_config('request.jwt.claims', '{}', true); execute 'set local role service_role';
  begin perform public.office_pages_bauherr_antwortet(q, f, 'Ja.', 'Frau Muster'); raise exception 'falsches Projekt'; exception when insufficient_privilege then null; end;
  begin perform public.office_pages_bauherr_antwortet(p, k1, 'Ja.', 'Frau Muster'); raise exception 'eigene Frage beantwortet'; exception when no_data_found then null; end;
  v := public.office_pages_bauherr_antwortet(p, f, 'Ja, er bleibt.', 'Frau Muster'); if v ->> 'ok' <> 'true' then raise exception 'Antwort: %', v; end if;
  v := public.office_pages_bauherr_antwortet(p, f, 'Ja, er bleibt.', 'Frau Muster'); if v ->> 'schon' <> 'true' then raise exception 'nach einem Abriss: %', v; end if;
  begin perform public.office_pages_bauherr_antwortet(p, f, 'Doch nicht.', 'Frau Muster'); raise exception 'überschrieben'; exception when object_not_in_prerequisite_state then null; end;
  execute 'reset role';
  if (select x.daten ->> 'status' from public.office_projektdokument_zeilen x where x.id = z) <> 'offen' then raise exception 'die Bauherrschaft löst nichts'; end if;
  select x.titel || '/' || (x.bezug ->> 'zeile' = z::text)::text into t from public.office_projekt_fragen x where x.schluessel = 'bauherr:' || f; if t <> 'Antwort der Bauherrschaft/true' then raise exception 'Karte Antwort: %', t; end if;
  if (select count(*) from public.office_projekt_ereignisse e where e.project_id = p and e.details -> 'bauherr_antwort' ->> 'neu' = 'Ja, er bleibt.') <> 1 then raise exception 'Ereignis fehlt'; end if;

  -- Zurücknehmen geht, solange niemand geantwortet hat; danach nimmt Pages keine Antwort mehr an.
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
  begin perform public.office_pages_frage_zurueck(f); raise exception 'Beantwortetes zurückgenommen'; exception when invalid_parameter_value then null; end;
  select f0.id into f from public.office_pages_fragen f0 where f0.frage = 'Wer verwaltet den Schlüssel?'; perform public.office_pages_frage_zurueck(f);
  execute 'reset role'; perform set_config('request.jwt.claims', '{}', true); execute 'set local role service_role';
  begin perform public.office_pages_bauherr_antwortet(p, f, 'Ich.', 'Frau Muster'); raise exception 'Zurückgenommenes beantwortet'; exception when no_data_found then null; end;
  -- Höchstens zwanzig Fragen am Tag: So füllt auch ein Fehler die Liste nicht.
  for i in 1..19 loop perform public.office_pages_bauherr_fragt(p, gen_random_uuid(), 'Frage Nummer ' || i, 'Frau Muster'); end loop;
  begin perform public.office_pages_bauherr_fragt(p, gen_random_uuid(), 'Frage Nummer 20', 'Frau Muster'); raise exception 'ohne Grenze'; exception when program_limit_exceeded then null; end;
  execute 'reset role';
  raise notice 'Fragen in Pages, Abnahme bestanden';
end $test$;
rollback;
