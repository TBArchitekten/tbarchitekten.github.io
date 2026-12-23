-- TBA Office · Das Kick-off mit den Fachplanern schreibt sein Protokoll mit (23.12.2026, Claude; Edgar Martínez, 23.12., 07:13: «Empieza con
-- todo lo que puedas hacer tú»).
--
-- office_besprechung_festhalten bleibt, wie sie war (20261223101000), mit zwei Ergänzungen: Der Schritt, der den Projektstartvermerk füllt,
-- kann dasselbe mit «Kick-off Fachplanung» (vermerk.art = 'kickoff'), und Lieferumfang und zugesagte Tage gehen im selben Zug in die Liste
-- «Eingang». Keine Tabelle, keine Rechte ändern sich.

/* p: {datum, entscheidungen:[{zeile|neu,daten}], klaerungen:[…], fragen:[…], aufgaben:[{titel,notiz,bis,wer}], erledigt:[Aufgabe],
       termin:{plan,vorgang}|null, punkte:[{karte,id,done,beleg}], protokoll: Datei im Desktop|null,
       vermerk: {art, anlegen:[daten]} | {art, zeilen:[{zeile,alt:{feld:wert},daten:{feld:wert}}],neu:[daten]} | null; art: 'kickoff', sonst der
       Projektstartvermerk; eingang:[{zeile|neu,daten}]} */
create or replace function public.office_besprechung_festhalten(p_besprechung uuid, p jsonb) returns jsonb
language plpgsql security invoker set search_path to '' as $$
declare
  b public.office_besprechungen%rowtype;
  v_uid uuid := (select auth.uid());
  v_datum date; v_dok uuid; v_termin text := ''; v_wer uuid; v_id uuid; v_n integer; v_erledigt integer := 0; v_punkte integer := 0; v_aufgaben integer := 0; v_ids uuid[] := '{}';
  v_zahl jsonb := '{}'::jsonb; v_alt integer; v_neu integer; v_entschieden integer; v_vermerk jsonb; v_art text; v_name text;
  x jsonb; r record;
begin
  select * into b from public.office_besprechungen where id = p_besprechung for update;
  if b.id is null then raise exception 'Dieses Gespräch ist nicht da.' using errcode = 'P0002'; end if;
  if b.status = 'festgehalten' then raise exception 'Dieses Gespräch ist schon festgehalten.' using errcode = '22023'; end if;
  v_datum := nullif(p ->> 'datum', '')::date;
  if v_datum is null then raise exception 'Das Datum des Gesprächs fehlt.' using errcode = '22023'; end if;
  select count(*) into v_entschieden from jsonb_array_elements(coalesce(p -> 'entscheidungen', '[]'::jsonb)) e where e -> 'daten' ->> 'status' = 'entschieden';
  if v_entschieden > 0 and not (select private.office_leads_project(b.project_id)) then
    raise exception 'Entscheidungen hält die Projektleitung fest.' using errcode = '42501';
  end if;
  perform set_config('office.ausgeben', b.id::text, true);

  -- 1 bis 3 · Listen: vorhandene Zeilen fortschreiben, neue anlegen
  for r in select * from (values ('entscheidungsliste', 'entscheidungen'), ('klaerungsliste', 'klaerungen'), ('fragenliste', 'fragen'), ('eingang', 'eingang')) as l(art, feld) loop
    continue when jsonb_array_length(coalesce(p -> r.feld, '[]'::jsonb)) = 0;
    select d.id into v_dok from public.office_projektdokumente d where d.project_id = b.project_id and d.art = r.art;
    if v_dok is null then
      insert into public.office_projektdokumente (project_id, art, owner_id, meta) values (b.project_id, r.art, v_uid, '{}'::jsonb) returning id into v_dok;
    end if;
    v_alt := 0; v_neu := 0;
    for x in select value from jsonb_array_elements(p -> r.feld) with ordinality as t(value, o) order by o loop
      if coalesce(x ->> 'zeile', '') <> '' then
        update public.office_projektdokument_zeilen z set daten = z.daten || (x -> 'daten') where z.id = (x ->> 'zeile')::uuid and z.dokument_id = v_dok;
        get diagnostics v_n = row_count;
        if v_n = 0 then raise exception 'Eine Zeile der Listen gibt es nicht mehr. Bitte die Seite neu laden.' using errcode = '40001'; end if;
        v_alt := v_alt + 1;
      else
        insert into public.office_projektdokument_zeilen (dokument_id, daten, created_by) values (v_dok, x -> 'daten', v_uid);
        v_neu := v_neu + 1;
      end if;
    end loop;
    v_zahl := v_zahl || jsonb_build_object(r.feld, jsonb_build_object('alt', v_alt, 'neu', v_neu));
  end loop;

  -- 4 · Aufgaben im Planner, für jemanden aus dem Team oder noch für niemanden; erledigte abschließen
  for x in select value from jsonb_array_elements(coalesce(p -> 'aufgaben', '[]'::jsonb)) with ordinality as t(value, o) order by o loop
    continue when coalesce(btrim(x ->> 'titel'), '') = '';
    v_wer := null;
    select m.user_id into v_wer from public.office_project_members m where m.project_id = b.project_id and m.user_id = nullif(x ->> 'wer', '')::uuid;
    insert into public.isabella_tasks (user_id, project_id, title, notes, due_date, work_status, assignee_person_id, metadata)
    values (v_uid, b.project_id, left(btrim(x ->> 'titel'), 200), coalesce(left(x ->> 'notiz', 3990), ''), nullif(x ->> 'bis', '')::date, 'not_started', v_wer,
      jsonb_build_object('source', 'besprechung', 'besprechung_id', b.id)) returning id into v_id;
    if v_wer is not null then
      insert into public.minds_work_task_assignees (task_id, person_id, project_id, user_id) values (v_id, v_wer, b.project_id, v_uid) on conflict do nothing;
    end if;
    v_aufgaben := v_aufgaben + 1; v_ids := v_ids || v_id;
  end loop;
  update public.isabella_tasks t set completed_at = now(), work_status = 'completed', updated_at = now()
   where t.project_id = b.project_id and t.completed_at is null and t.metadata ->> 'source' = 'besprechung'
     and t.id::text in (select value from jsonb_array_elements_text(coalesce(p -> 'erledigt', '[]'::jsonb)));
  get diagnostics v_erledigt = row_count;

  -- 5 · Terminplan: dieses Gespräch hat stattgefunden; geplante Termine ändern sich nicht
  if jsonb_typeof(p -> 'termin') = 'object' then
    update public.office_terminplan_instances t
       set state = jsonb_set(t.state, '{tasks}', (select jsonb_agg(case when k.v ->> 'id' = p -> 'termin' ->> 'vorgang'
             then k.v || jsonb_build_object('status', 'Abgeschlossen', 'progress', 100, 'actualEnd', to_char(v_datum, 'YYYY-MM-DD')) else k.v end order by k.o)
             from jsonb_array_elements(t.state -> 'tasks') with ordinality as k(v, o))), updated_at = now()
     where t.id = (p -> 'termin' ->> 'plan')::uuid and t.project_id = b.project_id
       and exists (select 1 from jsonb_array_elements(t.state -> 'tasks') q where q ->> 'id' = p -> 'termin' ->> 'vorgang' and coalesce(q ->> 'status', '') <> 'Abgeschlossen');
    get diagnostics v_n = row_count;
    v_termin := case when v_n > 0 then 'abgeschlossen' else 'unverändert' end;
  end if;

  -- 6 · Prüfpunkte der Karten, mit dem Satz, der sie belegt
  for r in select (q ->> 'karte')::uuid as karte, jsonb_object_agg(q ->> 'id', q) as punkte
             from jsonb_array_elements(coalesce(p -> 'punkte', '[]'::jsonb)) q group by 1 loop
    update public.isabella_tasks t
       set checklist = (select jsonb_agg(case when r.punkte ? (c.v ->> 'id') then c.v || jsonb_build_object(
             'done', coalesce((c.v ->> 'done')::boolean, false) or coalesce((r.punkte -> (c.v ->> 'id') ->> 'done')::boolean, false),
             'beleg', left(r.punkte -> (c.v ->> 'id') ->> 'beleg', 400)) else c.v end order by c.o)
             from jsonb_array_elements(t.checklist) with ordinality as c(v, o)), updated_at = now()
     where t.id = r.karte and t.project_id = b.project_id and jsonb_typeof(t.checklist) = 'array' and jsonb_array_length(t.checklist) > 0;
    get diagnostics v_n = row_count;
    if v_n > 0 then v_punkte := v_punkte + (select count(*) from jsonb_object_keys(r.punkte)); end if;
  end loop;

  -- 7 · Der Projektstartvermerk (nach dem Projektauftakt) oder das Protokoll des Kick-offs (mit den Fachplanern).
  --     Geschrieben wird nur, wo noch steht, was die Seite gezeigt hat: Was jemand
  --     inzwischen eingetragen hat, geht nicht verloren; die Seite rechnet dann noch einmal (40001).
  if jsonb_typeof(p -> 'vermerk') = 'object' then
    v_art := case when p -> 'vermerk' ->> 'art' = 'kickoff' then 'kickoff' else 'projektstartvermerk' end;
    v_name := case v_art when 'kickoff' then 'Kick-off Fachplanung' else 'Projektstartvermerk' end;
    select d.id into v_dok from public.office_projektdokumente d where d.project_id = b.project_id and d.art = v_art;
    v_alt := 0; v_neu := 0;
    if jsonb_typeof(p -> 'vermerk' -> 'anlegen') = 'array' then
      if exists (select 1 from public.office_projektdokument_zeilen z where z.dokument_id = v_dok) then raise exception '«%» hat inzwischen jemand angelegt.', v_name using errcode = '40001'; end if;
      if v_dok is null then insert into public.office_projektdokumente (project_id, art, owner_id, meta) values (b.project_id, v_art, v_uid, '{}'::jsonb) returning id into v_dok; end if;
      for x in select value from jsonb_array_elements(p -> 'vermerk' -> 'anlegen') with ordinality as t(value, o) order by o loop
        insert into public.office_projektdokument_zeilen (dokument_id, daten, created_by) values (v_dok, x, v_uid);
      end loop;
      v_vermerk := jsonb_build_object('angelegt', true);
    else
      if v_dok is null then raise exception '«%» gibt es nicht mehr.', v_name using errcode = '40001'; end if;
      for x in select value from jsonb_array_elements(coalesce(p -> 'vermerk' -> 'zeilen', '[]'::jsonb)) with ordinality as t(value, o) order by o loop
        update public.office_projektdokument_zeilen z set daten = z.daten || (x -> 'daten') where z.id = (x ->> 'zeile')::uuid and z.dokument_id = v_dok
           and not exists (select 1 from jsonb_each_text(x -> 'alt') a where coalesce(z.daten ->> a.key, '') is distinct from a.value);
        get diagnostics v_n = row_count;
        if v_n = 0 then raise exception 'In «%» hat inzwischen jemand etwas eingetragen.', v_name using errcode = '40001'; end if;
        v_alt := v_alt + 1;
      end loop;
      for x in select value from jsonb_array_elements(coalesce(p -> 'vermerk' -> 'neu', '[]'::jsonb)) with ordinality as t(value, o) order by o loop
        insert into public.office_projektdokument_zeilen (dokument_id, daten, created_by) values (v_dok, x, v_uid);
        v_neu := v_neu + 1;
      end loop;
      v_vermerk := case when v_alt + v_neu > 0 then jsonb_build_object('alt', v_alt, 'neu', v_neu) end;
    end if;
    if v_vermerk is not null and v_art = 'kickoff' then v_vermerk := v_vermerk || jsonb_build_object('art', v_art); end if;
  end if;

  -- 8 · Das Gespräch steht fest; die rohe Mitschrift braucht niemand mehr
  update public.office_besprechungen set status = 'festgehalten', datum = v_datum, notizen = '', festgehalten_am = now(), festgehalten_von = v_uid,
    nachweis = jsonb_strip_nulls(v_zahl || jsonb_build_object('entschieden', nullif(v_entschieden, 0), 'aufgaben', nullif(v_aufgaben, 0), 'aufgaben_ids', to_jsonb(v_ids), 'erledigt', nullif(v_erledigt, 0),
      'termin', nullif(v_termin, ''), 'punkte', nullif(v_punkte, 0), 'protokoll', nullif(p ->> 'protokoll', ''), 'vermerk', v_vermerk))
   where id = b.id;
  return (select n.nachweis from public.office_besprechungen n where n.id = b.id);
end $$;
revoke all on function public.office_besprechung_festhalten(uuid, jsonb) from public, anon;
grant execute on function public.office_besprechung_festhalten(uuid, jsonb) to authenticated;
