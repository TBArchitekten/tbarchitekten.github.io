-- Abnahme: Jede Datei wird gelesen (Migration office_datei_lesen, 23.12.2026). Ein Browser aus dem Projektteam nimmt eine Datei, legt ihren
-- Text ab, und der Server zieht nur noch die Aussagen; wer nicht im Team ist, sieht und kann nichts. Der Text der Datei tritt an die Stelle
-- dessen, was ein Modell gelesen hat, nie umgekehrt. Kommt kein Browser, liest der Server nach zehn Minuten selbst, jede Größe, die er kann.
-- Alles in einer Transaktion, die zurückgerollt wird.
begin;
do $test$
declare
  a constant uuid := 'fa230000-0000-4000-8000-00000000000a';
  b constant uuid := 'fa230000-0000-4000-8000-00000000000b';
  p constant uuid := 'fa230000-0000-4000-8000-0000000000e1';
  f1 constant uuid := 'fa230000-0000-4000-8000-0000000000f1';
  f2 constant uuid := 'fa230000-0000-4000-8000-0000000000f2';
  f3 constant uuid := 'fa230000-0000-4000-8000-0000000000f3';
  f4 constant uuid := 'fa230000-0000-4000-8000-0000000000f4';
  f5 constant uuid := 'fa230000-0000-4000-8000-0000000000f5';
  f6 constant uuid := 'fa230000-0000-4000-8000-0000000000f6';
  f7 constant uuid := 'fa230000-0000-4000-8000-0000000000f7';
  f8 constant uuid := 'fa230000-0000-4000-8000-0000000000f8';
  sha constant text := repeat('a', 64);
  text1 constant jsonb := jsonb_build_object('fassung', sha, 'leser', 'browser-datei-1', 'umfang', 'complete_text', 'seitenangabe', 'pdf_page', 'angaben', '{"seiten":2}'::jsonb,
    'segmente', '[{"segment_no":0,"segment_kind":"page_text","locator":{"page":1,"verified":true},"content":"Grundriss Erdgeschoss"},{"segment_no":1,"segment_kind":"page_text","locator":{"page":2,"verified":true},"content":"Schnitt durch das Treppenhaus"}]'::jsonb);
  v jsonb; n integer; t text; ok boolean;
begin
  insert into auth.users(id, aud, role, email, instance_id) values (a, 'authenticated', 'authenticated', 'fa23a@example.invalid', '00000000-0000-0000-0000-000000000000'),
    (b, 'authenticated', 'authenticated', 'fa23b@example.invalid', '00000000-0000-0000-0000-000000000000');
  insert into public.office_members(user_id, email, display_name, role, is_active, must_change_password) values
    (a, 'fa23a@example.invalid', 'Person A', 'member', true, false), (b, 'fa23b@example.invalid', 'Person B', 'member', true, false);
  insert into public.office_projects (id, number, name, status) values (p, '9923', 'Lesehaus', 'aktiv');
  insert into public.office_project_members (project_id, user_id, added_by) values (p, a, a) on conflict do nothing;
  delete from public.office_project_members where project_id = p and user_id = b;
  insert into public.minds_work_files (id, user_id, project_id, name, mime_type, size_bytes, storage_path, source_kind, created_at) values
    (f1, a, p, 'Entwurf.pdf', 'application/pdf', 30000000, a || '/x/root/entwurf-fa23.pdf', 'document', now() - interval '1 minute'),
    (f2, a, p, 'Film.mp4', 'video/mp4', 1000, a || '/x/root/film-fa23.mp4', 'document', now() - interval '1 minute'),
    (f3, a, p, 'Foto.jpg', 'image/jpeg', 25000000, a || '/x/root/foto-fa23.jpg', 'image', now() - interval '1 minute');

  -- Im Team: was ein Browser lesen kann. Der Film ist nicht dabei.
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select string_agg(name, ',' order by name) into t from public.office_dateien_zu_lesen(20) where project_id = p;
  if t is distinct from 'Entwurf.pdf,Foto.jpg' then raise exception 'zu lesen: %', t; end if;
  -- Wer sie nimmt, hat sie; der Zweite bekommt sie nicht, und sie steht nicht mehr in der Liste.
  if public.office_datei_lesen_beginnen(f1) <> 1 then raise exception 'nehmen ging nicht'; end if;
  if public.office_datei_lesen_beginnen(f1) <> 0 then raise exception 'zweimal genommen'; end if;
  if exists (select 1 from public.office_dateien_zu_lesen(20) where id = f1) then raise exception 'genommen und noch in der Liste'; end if;
  execute 'reset role';

  -- Nicht im Team: nichts zu sehen, nichts zu nehmen, nichts abzulegen.
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_dateien_zu_lesen(20) where project_id = p;
  if n <> 0 then raise exception 'Fremde sehen %', n; end if;
  begin perform public.office_datei_lesen_beginnen(f3); raise exception 'Fremde nehmen'; exception when insufficient_privilege then null; end;
  begin perform public.office_datei_lesen_ablegen(f1, text1); raise exception 'Fremde legen ab'; exception when insufficient_privilege then null; end;
  select count(*) into n from public.office_datei_lesungen; if n <> 0 then raise exception 'Fremde lesen den Stand'; end if;
  perform public.office_datei_lesen_gescheitert(f1, 'x', true);
  execute 'reset role';
  select versuche into n from public.office_datei_lesungen where file_id = f1; if n <> 1 then raise exception 'Fremde ändern den Stand'; end if;

  -- Es geht nicht: nach einer Pause wieder, höchstens dreimal; mit Kennwort nie wieder, bis jemand es verlangt.
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.office_datei_lesen_beginnen(f3);
  perform public.office_datei_lesen_gescheitert(f3, 'Mit Kennwort geschützt', true, 0);
  if exists (select 1 from public.office_dateien_zu_lesen(20) where id = f3) then raise exception 'endgültig und doch wieder'; end if;
  if public.office_datei_lesen_beginnen(f3, true) <> 1 then raise exception 'auf Verlangen nicht'; end if;
  perform public.office_datei_lesen_gescheitert(f3, 'Netz', false, 0);
  if public.office_datei_lesen_beginnen(f3) <> 2 then raise exception 'zweiter Versuch'; end if;
  perform public.office_datei_lesen_gescheitert(f3, 'Netz', false, 0);

  -- Der Text kommt an: Beleg, Segmente, lesbar, und der Server ist für die Aussagen dran.
  v := public.office_datei_lesen_ablegen(f1, text1);
  if v ->> 'status' <> 'completed' then raise exception 'ablegen: %', v; end if;
  v := public.office_datei_lesen_ablegen(f1, jsonb_set(text1, '{segmente,0,content}', '"anders"'));
  if v ->> 'status' <> 'already_materialized' then raise exception 'zweimal: %', v; end if;
  select count(*) into n from public.minds_search_work_source_segments(p, 'Treppenhaus', 5); if n <> 1 then raise exception 'Suche findet %', n; end if;
  begin perform public.office_datei_lesen_ablegen(f1, text1 || '{"leser":"openai-lesefassung"}'); raise exception 'fremder Leser'; exception when invalid_parameter_value then null; end;
  begin perform public.office_datei_lesen_ablegen(f1, jsonb_set(text1, '{segmente,0,segment_kind}', '"sheet_rows"')); raise exception 'falsche Abschnitte'; exception when invalid_parameter_value then null; end;
  begin perform public.office_datei_lesen_ablegen(f1, text1 || '{"segmente":[]}'); raise exception 'leer abgelegt'; exception when invalid_parameter_value then null; end;
  begin insert into public.office_datei_lesungen (file_id, project_id) values (f1, p); raise exception 'direkt geschrieben'; exception when insufficient_privilege then null; end;
  begin perform public.minds_reconcile_work_ingest(1, false); raise exception 'Server-Funktion offen'; exception when insufficient_privilege then null; end;
  execute 'reset role';
  select index_status = 'indexed' and metadata #>> '{knowledge_intake,structured_text,status}' = 'materialized' and metadata #>> '{knowledge_intake,source_version}' = sha into ok from public.minds_work_files where id = f1;
  if not ok then raise exception 'Datei nicht lesbar'; end if;
  select status || '|' || attempts || '|' || (source_version = sha) into t from public.minds_work_ingest_queue where file_id = f1; if t <> 'queued|0|true' then raise exception 'Warteschlange: %', t; end if;
  if (select content from public.minds_work_source_segments where file_id = f1 and segment_no = 0) <> 'Grundriss Erdgeschoss' then raise exception 'überschrieben'; end if;
  if exists (select 1 from public.office_datei_lesungen where file_id = f1) then raise exception 'Stand bleibt liegen'; end if;

  -- Was bisher nur ein Modell gelesen hat, ist auch dran, nach den ungelesenen. Text aus der Datei selbst ersetzt es (f6), eine ganze Lesung
  -- eines Scans die abgeschnittene (f7); war die Lesung des Scans ganz (f8), bleibt sie, und niemand fragt wieder.
  delete from public.minds_work_files where id = f3;
  insert into public.minds_work_files (id, user_id, project_id, name, mime_type, size_bytes, storage_path, source_kind, index_status, created_at)
  select x.id, a, p, x.n, 'application/pdf', 1000, a || '/x/root/' || x.id, 'document', 'indexed', now() - interval '3 days' - x.nr * interval '1 hour'
    from (values (f6, 'Grundriss.pdf', 1), (f7, 'Satzung.pdf', 2), (f8, 'Vertrag.pdf', 3)) x(id, n, nr);
  insert into public.minds_work_files (id, user_id, project_id, name, mime_type, size_bytes, storage_path, source_kind, created_at) values
    (f3, a, p, 'Brief.docx', 'application/msword', 1000, a || '/x/root/brief-fa23', 'document', now() - interval '9 days');
  perform public.minds_commit_work_source_segments(a, p, x, repeat('b', 64), 'openai-lesefassung:modell', 'partial_text', 'unverified_page', jsonb_build_object('partial', x = f7, 'pages', 2),
    '[{"segment_no":0,"segment_kind":"page_text","locator":{"page":1,"verified":false},"content":"Seite eins, vom Modell"},{"segment_no":1,"segment_kind":"page_text","locator":{"page":2,"verified":false},"content":"Seite zwei, vom Modell"}]'::jsonb)
    from unnest(array[f6, f7, f8]) x;
  execute 'set local role authenticated';
  select string_agg(name || '=' || coalesce(vorher, 'neu'), ',') into t from public.office_dateien_zu_lesen(20) where project_id = p;
  if t is distinct from 'Brief.docx=neu,Grundriss.pdf=ganz,Satzung.pdf=teil,Vertrag.pdf=ganz' then raise exception 'Reihenfolge: %', t; end if;
  perform public.office_datei_lesen_beginnen(x) from unnest(array[f6, f7, f8]) x;
  v := public.office_datei_lesen_ablegen(f6, text1 || jsonb_build_object('fassung', repeat('b', 64), 'angaben', '{"seiten":2,"vom_modell":1}'::jsonb));
  if v ->> 'status' <> 'completed' or v ->> 'ersetzt' <> 'true' then raise exception 'Text der Datei ersetzt nicht: %', v; end if;
  v := public.office_datei_lesen_ablegen(f7, text1 || jsonb_build_object('fassung', repeat('b', 64), 'umfang', 'partial_text', 'angaben', '{"seiten":2,"vom_modell":2}'::jsonb));
  if v ->> 'ersetzt' is distinct from 'true' then raise exception 'ganze Lesung ersetzt nicht: %', v; end if;
  v := public.office_datei_lesen_ablegen(f8, text1 || jsonb_build_object('fassung', repeat('b', 64), 'umfang', 'partial_text', 'angaben', '{"seiten":2,"vom_modell":2}'::jsonb));
  if v ->> 'status' <> 'already_materialized' then raise exception 'Scan zweimal: %', v; end if;
  select string_agg(name, ',') into t from public.office_dateien_zu_lesen(20) where project_id = p;
  if t is distinct from 'Brief.docx' then raise exception 'danach noch offen: %', t; end if;
  execute 'reset role';
  select string_agg(f.name || ':' || s.content, ' / ' order by f.name, s.segment_no) into t from public.minds_work_source_segments s join public.minds_work_files f on f.id = s.file_id where s.file_id in (f6, f7, f8) and s.segment_no = 0;
  if t <> 'Grundriss.pdf:Grundriss Erdgeschoss / Satzung.pdf:Grundriss Erdgeschoss / Vertrag.pdf:Seite eins, vom Modell' then raise exception 'Bestand: %', t; end if;
  if (select count(*) from public.minds_work_source_text_receipts where file_id in (f6, f7, f8)) <> 3 or (select count(*) from public.minds_work_source_segments where file_id in (f6, f7, f8)) <> 6 then raise exception 'doppelte Belege'; end if;

  -- Mit den Rechten, mit denen der Dienst läuft. Was nur er aufrufen darf und nicht mit eigenen Rechten läuft, fragt nichts im Schema private:
  -- Das sieht er nicht (am 23.12.2026 brach deshalb jeder Lauf ab, und die Abnahme lief als Eigentümer).
  select string_agg(q.proname, ', ') into t from pg_proc q join pg_namespace s on s.oid = q.pronamespace
   where s.nspname = 'public' and q.prokind = 'f' and not q.prosecdef and q.prosrc ~* '\mprivate\.' and has_function_privilege('service_role', q.oid, 'execute') and not has_function_privilege('authenticated', q.oid, 'execute');
  if t is not null then raise exception 'Der Dienst sieht das Schema private nicht: %', t; end if;
  -- Der Server: ein frisches PDF lässt er zehn Minuten dem Browser, dann nimmt er es, auch mit 30 MB; ein Film wartet auf nichts.
  delete from public.minds_work_files where project_id = p and id <> f1;
  update public.minds_work_files set index_status = 'indexed' where project_id <> p and index_status = 'stored';
  insert into public.minds_work_files (id, user_id, project_id, name, mime_type, size_bytes, storage_path, source_kind, created_at) values
    (f4, a, p, 'Studie.pdf', 'application/pdf', 45000000, a || '/x/root/studie-fa23.pdf', 'document', now() - interval '5 minutes');
  execute 'set local role service_role'; perform public.minds_reconcile_work_ingest(2, false); execute 'reset role';
  if exists (select 1 from public.minds_work_ingest_queue where file_id = f4) then raise exception 'zu früh genommen'; end if;
  delete from public.minds_work_files where id = f4;
  insert into public.minds_work_files (id, user_id, project_id, name, mime_type, size_bytes, storage_path, source_kind, created_at) values
    (f4, a, p, 'Studie.pdf', 'application/pdf', 45000000, a || '/x/root/studie-fa23b.pdf', 'document', now() - interval '11 minutes'),
    (f5, a, p, 'Bild.png', 'image/png', 25000000, a || '/x/root/bild-fa23.png', 'image', now() - interval '12 minutes');
  execute 'set local role service_role'; perform public.minds_reconcile_work_ingest(2, false); execute 'reset role';
  select string_agg(f.name || '=' || q.status || '/' || coalesce(q.last_error, '-'), ', ' order by f.name) into t from public.minds_work_ingest_queue q join public.minds_work_files f on f.id = q.file_id where q.file_id in (f4, f5);
  if t <> 'Bild.png=waiting_parser/docling_required_large_source, Studie.pdf=queued/-' then raise exception 'Einordnung: %', t; end if;
  -- Was früher zurückgestellt war, kommt wieder dran: ein PDF nach drei Tagen, ein Bild sofort; das zu große Bild bleibt für einen Browser.
  update public.minds_work_ingest_queue set status = 'waiting_parser', last_error = 'docling_required_large_source', updated_at = now() where file_id = f4;
  execute 'set local role service_role'; v := public.minds_reconcile_work_ingest(2, false); execute 'reset role'; if (v ->> 'resumed')::int <> 0 then raise exception 'sofort wieder: %', v; end if;
  insert into public.minds_work_files (id, user_id, project_id, name, mime_type, size_bytes, storage_path, source_kind, index_status, created_at) values
    (f2, a, p, 'Ansicht.jpg', 'image/jpeg', 11000000, a || '/x/root/ansicht-fa23.jpg', 'image', 'waiting_parser', now() - interval '5 days');
  insert into public.minds_work_ingest_queue (file_id, project_id, user_id, status, last_error, updated_at) values (f2, p, a, 'waiting_parser', 'needs_private_docling_image', now());
  execute 'set local role service_role'; v := public.minds_reconcile_work_ingest(2, false); execute 'reset role'; if (v ->> 'resumed')::int <> 1 or (select status from public.minds_work_ingest_queue where file_id = f2) <> 'queued' then raise exception 'Bild nicht wieder dran: %', v; end if;
  update public.minds_work_ingest_queue set updated_at = now() - interval '73 hours' where file_id in (f4, f5);
  execute 'set local role service_role'; perform public.minds_reconcile_work_ingest(2, false); execute 'reset role';
  select string_agg(q.status, ',' order by f.name) into t from public.minds_work_ingest_queue q join public.minds_work_files f on f.id = q.file_id where q.file_id in (f4, f5);
  if t <> 'waiting_parser,queued' then raise exception 'wieder dran: %', t; end if;
  raise notice 'Dateien lesen, Abnahme bestanden';
end
$test$;
rollback;
