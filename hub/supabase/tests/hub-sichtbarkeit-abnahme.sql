-- Abnahme von 20261208130000_hub_sichtbarkeit.sql (Pages). Läuft nach der Migration in derselben Transaktion, die
-- danach zurückgerollt wird: begin; <Migration>; <diese Datei>; rollback;
-- Prüft mit den Zugängen von Bernried (Bauherrschaft und Fachplanung lesen, Büro bearbeitet), dass die Datenbank nur
-- Veröffentlichtes in eingeschalteten Bereichen liefert, das Büro weiter alles sieht und ein entfernter Zugang nichts.
create or replace function pg_temp.als(p_uid uuid, p_sql text) returns bigint language plpgsql as $f$
declare n bigint;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p_uid::text, true);
  execute 'set local role authenticated';
  execute 'select count(*) from (' || p_sql || ') x' into n;
  execute 'set local role postgres';
  return n;
end $f$;

do $t$
declare
  v_pid uuid; v_viewer uuid; v_editor uuid; v_fach uuid;
  r text := ''; n bigint;
  v_doc uuid; v_pfad text; v_waise text;
  alle bigint; plaene bigint; terminplan bigint; gesamt bigint;
  q_docs text; q_dateien text;
  datei text := 'select 1 from storage.objects where bucket_id = ''project-hub'' and name = %L';
begin
  select id into v_pid from public.projects where slug = 'bernried';
  select user_id into v_viewer from public.project_members where project_id = v_pid and audience = 'bauherren' and role = 'viewer' and entfernt_am is null limit 1;
  select user_id into v_fach from public.project_members where project_id = v_pid and audience = 'fachplaner' and role = 'viewer' and entfernt_am is null limit 1;
  select user_id into v_editor from public.project_members where project_id = v_pid and role = 'editor' and entfernt_am is null limit 1;
  if v_pid is null or v_viewer is null or v_fach is null or v_editor is null then raise exception 'Bernried oder Zugänge fehlen'; end if;
  select count(*) filter (where is_published), count(*) filter (where is_published and category = 'plaene'),
         count(*) filter (where is_published and category = 'terminplan'), count(*)
    into alle, plaene, terminplan, gesamt from public.documents where project_id = v_pid;
  q_docs := format('select id from public.documents where project_id = %L', v_pid);
  q_dateien := 'select name from storage.objects where bucket_id = ''project-hub'' and name like ''bernried/%''';

  -- 1. Alles eingeschaltet: die Bauherrschaft sieht alles Veröffentlichte, das Büro alles.
  update public.projects set bereiche = '{"plaene": true, "dokumente": true, "termine": true, "verlauf": true}'::jsonb where id = v_pid;
  n := pg_temp.als(v_viewer, q_docs); r := r || 'bauherr_dokumente=' || n || '/' || alle || '; ';
  if n <> alle then raise exception '1: Bauherrschaft sieht % von % Dokumenten', n, alle; end if;
  n := pg_temp.als(v_editor, q_docs); if n <> gesamt then raise exception '1: Büro sieht % von %', n, gesamt; end if;
  r := r || 'bauherr_dateien=' || pg_temp.als(v_viewer, q_dateien) || '; buero_dateien=' || pg_temp.als(v_editor, q_dateien) || '; ';

  -- 2. Pläne aus: keine Pläne, keine Planstände, keine Plandatei; das Büro unverändert.
  update public.projects set bereiche = bereiche || '{"plaene": false}'::jsonb where id = v_pid;
  n := pg_temp.als(v_viewer, q_docs); if n <> alle - plaene then raise exception '2: % Dokumente bei Pläne aus', n; end if;
  n := pg_temp.als(v_viewer, format('select 1 from public.document_stands where project_id = %L', v_pid)); if n <> 0 then raise exception '2: Planstände sichtbar'; end if;
  select file_path into v_pfad from public.documents where project_id = v_pid and category = 'plaene' and file_path is not null limit 1;
  n := pg_temp.als(v_viewer, format(datei, v_pfad)); if n <> 0 then raise exception '2: Plandatei lesbar'; end if;
  n := pg_temp.als(v_editor, format(datei, v_pfad)); if n <> 1 then raise exception '2: Büro liest die Plandatei nicht'; end if;
  n := pg_temp.als(v_editor, q_docs); if n <> gesamt then raise exception '2: Büro sieht weniger'; end if;
  update public.projects set bereiche = bereiche || '{"plaene": true}'::jsonb where id = v_pid;

  -- 3. Termine aus: keine Termine, kein Terminplan (Dokument und Stände).
  update public.projects set bereiche = bereiche || '{"termine": false}'::jsonb where id = v_pid;
  n := pg_temp.als(v_viewer, q_docs); if n <> alle - terminplan then raise exception '3: % Dokumente bei Termine aus', n; end if;
  n := pg_temp.als(v_viewer, format('select 1 from public.hub_termine where project_id = %L', v_pid)); if n <> 0 then raise exception '3: Termine sichtbar'; end if;
  n := pg_temp.als(v_viewer, format('select 1 from public.terminplan_states where project_id = %L', v_pid)); if n <> 0 then raise exception '3: Terminplan sichtbar'; end if;
  n := pg_temp.als(v_viewer, format('select 1 from public.terminplan_versions where project_id = %L', v_pid)); if n <> 0 then raise exception '3: Terminplanstände sichtbar'; end if;
  update public.projects set bereiche = bereiche || '{"termine": true}'::jsonb where id = v_pid;

  -- 4. Projektverlauf aus.
  update public.projects set bereiche = bereiche || '{"verlauf": false}'::jsonb where id = v_pid;
  n := pg_temp.als(v_viewer, format('select 1 from public.timeline_events where project_id = %L', v_pid)); if n <> 0 then raise exception '4: Verlauf sichtbar'; end if;
  n := pg_temp.als(v_viewer, 'select 1 from public.timeline_event_documents'); if n <> 0 then raise exception '4: Verknüpfungen des Verlaufs sichtbar'; end if;
  n := pg_temp.als(v_editor, format('select 1 from public.timeline_events where project_id = %L', v_pid)); r := r || 'buero_verlauf=' || n || '; ';
  update public.projects set bereiche = bereiche || '{"verlauf": true}'::jsonb where id = v_pid;

  -- 5. Dokumente aus: nur Pläne und Terminplan bleiben.
  update public.projects set bereiche = bereiche || '{"dokumente": false}'::jsonb where id = v_pid;
  n := pg_temp.als(v_viewer, q_docs); if n <> plaene + terminplan then raise exception '5: % Dokumente bei Dokumente aus', n; end if;
  update public.projects set bereiche = bereiche || '{"dokumente": true}'::jsonb where id = v_pid;

  -- 6. Ein Dokument nicht veröffentlicht: weder Bauherrschaft noch Fachplanung, auch nicht die Datei; das Büro ja.
  select id, file_path into v_doc, v_pfad from public.documents where project_id = v_pid and category = 'dokumente' and file_path is not null limit 1;
  update public.documents set is_published = false where id = v_doc;
  n := pg_temp.als(v_viewer, format('select 1 from public.documents where id = %L', v_doc)); if n <> 0 then raise exception '6: unveröffentlicht sichtbar'; end if;
  n := pg_temp.als(v_fach, format('select 1 from public.documents where id = %L', v_doc)); if n <> 0 then raise exception '6: Fachplanung sieht Unveröffentlichtes'; end if;
  n := pg_temp.als(v_viewer, format(datei, v_pfad)); if n <> 0 then raise exception '6: Datei lesbar'; end if;
  n := pg_temp.als(v_editor, format('select 1 from public.documents where id = %L', v_doc)); if n <> 1 then raise exception '6: Büro sieht es nicht'; end if;
  update public.documents set is_published = true where id = v_doc;

  -- 7. Eine Datei ohne Eintrag liest nur das Büro.
  select o.name into v_waise from storage.objects o
   where o.bucket_id = 'project-hub' and o.name like 'bernried/%'
     and not exists (select 1 from public.documents d where d.file_path = o.name or d.thumbnail_path = o.name)
     and not exists (select 1 from public.images i where i.file_path = o.name)
     and not exists (select 1 from public.projects p where p.landing_path = o.name)
     and not exists (select 1 from public.timeline_files f where f.storage_path = o.name)
   limit 1;
  if v_waise is not null then
    n := pg_temp.als(v_viewer, format(datei, v_waise)); if n <> 0 then raise exception '7: Datei ohne Eintrag lesbar'; end if;
    n := pg_temp.als(v_editor, format(datei, v_waise)); if n <> 1 then raise exception '7: Büro liest sie nicht'; end if;
    r := r || 'datei_ohne_eintrag=nur_buero; ';
  end if;

  -- 8. Titelbild und veröffentlichte Bilder bleiben lesbar.
  n := pg_temp.als(v_viewer, format('select 1 from storage.objects o join public.projects p on p.landing_path = o.name where p.id = %L', v_pid));
  if n <> 1 then raise exception '8: Titelbild nicht lesbar'; end if;
  n := pg_temp.als(v_viewer, format('select 1 from public.images where project_id = %L', v_pid)); r := r || 'bauherr_bilder=' || n || '; ';

  -- 9. Entfernter Zugang: nichts mehr.
  update public.project_members set entfernt_am = now() where project_id = v_pid and user_id = v_viewer;
  n := pg_temp.als(v_viewer, q_docs) + pg_temp.als(v_viewer, q_dateien) + pg_temp.als(v_viewer, format('select 1 from public.hub_termine where project_id = %L', v_pid));
  if n <> 0 then raise exception '9: entfernter Zugang sieht %', n; end if;
  update public.project_members set entfernt_am = null where project_id = v_pid and user_id = v_viewer;

  perform set_config('abnahme.ergebnis', r || 'ok', true);
end $t$;
select current_setting('abnahme.ergebnis', true) as ergebnis;
