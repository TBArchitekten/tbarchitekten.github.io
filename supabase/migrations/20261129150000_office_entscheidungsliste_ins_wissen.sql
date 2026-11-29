-- TBA Office · Entscheidungen der Entscheidungsliste im Projektwissen (29.11.2026, Claude; Gari, 29.11.2026: «que se
-- siga decidiendo en la Entscheidungsliste. Lo que allí esté «entschieden» aparecería en el Wissen como decidido, con
-- enlace a la fila y sin que tengas que confirmarlo otra vez»).
-- Entschieden wird in der Entscheidungsliste. Steht eine Zeile dort auf «entschieden», steht sie im Projektwissen unter
-- «Entscheidungen» als beschlossen (minds_work_memory, memory_type 'decision', status 'confirmed'), mit Herkunft
-- «Entscheidungsliste E-03» und der Zeile (metadata.zeile_id), ohne zweite Bestätigung. Sie folgt der Liste: ändert sich
-- die Zeile, ändert sich der Eintrag; geht die Zeile zurück (vorgelegt, vertagt, entfällt) oder wird sie gelöscht, steht
-- der Eintrag unter «ersetzt» mit dem Grund; wird sie wieder entschieden, gilt er wieder. Ändern lässt sie sich nur in
-- der Liste: im Projektwissen kann keine andere Entscheidung sie ersetzen.
-- Neu sind eine Funktion, ein Auslöser, ein Index und je eine Prüfung in office_wissen_entscheidung und
-- office_wissen_entscheidung_pruefen (sonst unverändert). Es wird nichts gelöscht und an keinem Recht etwas geändert.

-- Eine Entscheidung je Zeile.
create unique index office_wissen_entscheidung_zeile on public.minds_work_memory ((metadata->>'zeile_id'))
  where memory_type = 'decision' and metadata ? 'zeile_id';

create or replace function private.office_entscheidung_spiegeln(p_zeile public.office_projektdokument_zeilen, p_projekt uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  d jsonb := coalesce(p_zeile.daten, '{}'::jsonb);
  v_nr text := 'E-' || case when p_zeile.nr < 10 then '0' else '' end || p_zeile.nr::text;
  v_quelle text := 'Entscheidungsliste ' || v_nr;
  v_alt public.minds_work_memory%rowtype;
  v_titel text;
  v_text text;
  v_optionen text;
  v_datum date;
  v_bestaetigt date;
  v_am timestamptz;
  v_status text := coalesce(nullif(btrim(d->>'status'), ''), 'vorbereitet');
  datum_lang text;
begin
  select * into v_alt from public.minds_work_memory m
   where m.memory_type = 'decision' and m.metadata ? 'zeile_id' and m.metadata->>'zeile_id' = p_zeile.id::text
   for update;

  if v_status <> 'entschieden' then
    -- Nicht (mehr) entschieden: ein bestehender Eintrag tritt zurück, mit dem Grund; nichts Neues.
    if v_alt.id is not null and v_alt.status = 'confirmed' then
      update public.minds_work_memory m set status = 'superseded',
        metadata = m.metadata || jsonb_build_object('listenstatus', v_status), updated_at = now()
       where m.id = v_alt.id;
      insert into public.office_wissen_protokoll (project_id, user_id, art, titel, ref_id)
      values (p_projekt, coalesce(p_zeile.updated_by, p_zeile.created_by), 'entscheidung_ersetzt',
        left(v_alt.title || ' (in der Entscheidungsliste wieder «' || v_status || '»)', 300), v_alt.id);
    end if;
    return;
  end if;

  v_titel := left(coalesce(nullif(btrim(d->>'thema'), ''), nullif(btrim(regexp_replace(d->>'frage', '\s+', ' ', 'g')), ''),
    'Entscheidung ' || v_nr), 300);
  -- Ein Datum, das keins ist, hält nichts auf: es fehlt dann nur im Text.
  begin
    v_datum := nullif(d->>'entschieden_am', '')::date;
  exception when others then
    v_datum := null;
  end;
  begin
    v_bestaetigt := nullif(d->>'bestaetigt_am', '')::date;
  exception when others then
    v_bestaetigt := null;
  end;
  select string_agg(btrim(coalesce(o->>'id', '')) || ': ' || btrim(o->>'text'), '; ')
    into v_optionen
    from jsonb_array_elements(case when jsonb_typeof(d->'optionen') = 'array' then d->'optionen' else '[]'::jsonb end) o
   where length(btrim(coalesce(o->>'text', ''))) > 0;
  datum_lang := case when v_datum is null then null else to_char(v_datum, 'DD.MM.YYYY') end;
  v_am := case when v_datum is not null then (v_datum::timestamp + interval '12 hours') at time zone 'UTC' end;
  v_text := concat_ws(E'\n\n',
    nullif(btrim(d->>'entscheidung'), ''),
    concat_ws(E'\n',
      case when nullif(btrim(d->>'frage'), '') is not null then 'Frage: ' || btrim(d->>'frage') end,
      case when v_optionen is not null then 'Optionen: ' || v_optionen end,
      case when nullif(btrim(d->>'empfehlung'), '') is not null then 'Empfehlung des Büros: ' || btrim(d->>'empfehlung')
        || coalesce(', ' || nullif(btrim(d->>'begruendung'), ''), '') end,
      case when nullif(btrim(d->>'festliegt'), '') is not null then 'Was danach festliegt: ' || btrim(d->>'festliegt') end),
    concat_ws(' ',
      'Entschieden' || coalesce(' am ' || datum_lang, '') || coalesce(' von ' || nullif(btrim(d->>'entscheider'), ''), '') || '.',
      case when nullif(btrim(d->>'bestaetigt_am'), '') is not null then 'In Textform bestätigt am ' ||
        coalesce(to_char(v_bestaetigt, 'DD.MM.YYYY'), btrim(d->>'bestaetigt_am')) || '.' end));

  if v_alt.id is null then
    insert into public.minds_work_memory (user_id, project_id, memory_type, title, body, status, occurred_at, confirmed_at, metadata, provenance)
    values (coalesce(p_zeile.updated_by, p_zeile.created_by), p_projekt, 'decision', v_titel, left(v_text, 20000), 'confirmed',
      coalesce(v_am, now()), now(),
      jsonb_strip_nulls(jsonb_build_object('kind', 'entscheidung', 'aus_liste', true, 'quelle', v_quelle, 'nr', v_nr,
        'liste', 'entscheidungsliste', 'dokument_id', p_zeile.dokument_id, 'zeile_id', p_zeile.id,
        'entscheider', nullif(btrim(d->>'entscheider'), ''))),
      jsonb_build_array(jsonb_build_object('kind', 'entscheidungsliste', 'at', now())))
    returning * into v_alt;
    insert into public.office_wissen_protokoll (project_id, user_id, art, titel, ref_id)
    values (p_projekt, coalesce(p_zeile.updated_by, p_zeile.created_by), 'entscheidung_beschlossen', v_titel, v_alt.id);
    return;
  end if;

  if v_alt.status = 'confirmed' and v_alt.title = v_titel and v_alt.body = left(v_text, 20000)
     and v_alt.metadata->>'quelle' = v_quelle and v_alt.occurred_at is not distinct from coalesce(v_am, v_alt.occurred_at) then
    return;  -- nichts geändert, was der Eintrag zeigt
  end if;
  update public.minds_work_memory m set
    title = v_titel, body = left(v_text, 20000), status = 'confirmed',
    occurred_at = coalesce(v_am, m.occurred_at),
    confirmed_at = coalesce(m.confirmed_at, now()),
    metadata = (m.metadata - 'listenstatus' - 'zeile_geloescht') || jsonb_strip_nulls(jsonb_build_object('quelle', v_quelle, 'nr', v_nr,
      'entscheider', nullif(btrim(d->>'entscheider'), ''))),
    updated_at = now()
   where m.id = v_alt.id;
  if v_alt.status <> 'confirmed' then
    insert into public.office_wissen_protokoll (project_id, user_id, art, titel, ref_id)
    values (p_projekt, coalesce(p_zeile.updated_by, p_zeile.created_by), 'entscheidung_beschlossen', v_titel, v_alt.id);
  end if;
end
$$;
revoke all on function private.office_entscheidung_spiegeln(public.office_projektdokument_zeilen, uuid) from public, anon, authenticated;

create or replace function private.office_entscheidungsliste_ins_wissen()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_projekt uuid;
  v_alt public.minds_work_memory%rowtype;
begin
  if tg_op = 'DELETE' then
    -- Auch wenn das ganze Dokument geht: der Eintrag bleibt, unter «ersetzt», mit dem Grund.
    begin
    select * into v_alt from public.minds_work_memory m
     where m.memory_type = 'decision' and m.metadata ? 'zeile_id' and m.metadata->>'zeile_id' = old.id::text
     for update;
    if v_alt.id is not null and v_alt.status = 'confirmed' then
      update public.minds_work_memory m set status = 'superseded',
        metadata = m.metadata || jsonb_build_object('zeile_geloescht', true), updated_at = now()
       where m.id = v_alt.id;
      insert into public.office_wissen_protokoll (project_id, user_id, art, titel, ref_id)
      values (v_alt.project_id, coalesce((select auth.uid()), old.updated_by, old.created_by), 'entscheidung_ersetzt',
        left(v_alt.title || ' (Zeile in der Entscheidungsliste gelöscht)', 300), v_alt.id);
    end if;
    exception when others then
      raise warning 'office_entscheidungsliste_ins_wissen: %', sqlerrm;
    end;
    return null;
  end if;
  select d.project_id into v_projekt from public.office_projektdokumente d
   where d.id = new.dokument_id and d.art = 'entscheidungsliste';
  if v_projekt is null then
    return null;
  end if;
  if tg_op = 'UPDATE' and new.daten is not distinct from old.daten and new.nr = old.nr then
    return null;
  end if;
  -- Das Projektwissen hält nie das Speichern der Liste auf.
  begin
    perform private.office_entscheidung_spiegeln(new, v_projekt);
  exception when others then
    raise warning 'office_entscheidungsliste_ins_wissen: %', sqlerrm;
  end;
  return null;
end
$$;
revoke all on function private.office_entscheidungsliste_ins_wissen() from public, anon, authenticated;
create trigger office_entscheidungsliste_ins_wissen after insert or update or delete on public.office_projektdokument_zeilen
  for each row execute function private.office_entscheidungsliste_ins_wissen();

-- Was schon entschieden ist, steht gleich im Projektwissen.
do $$
begin
  perform private.office_entscheidung_spiegeln(z, d.project_id)
     from public.office_projektdokument_zeilen z
     join public.office_projektdokumente d on d.id = z.dokument_id and d.art = 'entscheidungsliste'
    where z.daten->>'status' = 'entschieden';
end
$$;

-- Eine Entscheidung festhalten, wie bisher; neu: eine Entscheidung aus der Entscheidungsliste ersetzt hier niemand.
create or replace function public.office_wissen_entscheidung(p_project uuid, p_titel text, p_details text default null,
  p_datum date default null, p_quelle text default null, p_beitrag uuid default null, p_seite text default null,
  p_beschlossen boolean default false, p_ersetzt uuid default null)
returns table (entscheidung_id uuid, entscheidung_status text)
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_titel text := btrim(coalesce(p_titel, ''));
  v_status text;
  v_beitrag uuid;
  v_dup public.minds_work_memory%rowtype;
  v_ersetzt public.minds_work_memory%rowtype;
  v_neu public.minds_work_memory%rowtype;
begin
  if not (select private.office_project_team_has_access(p_project)) then
    raise exception 'Kein Zugang zu diesem Projekt.' using errcode = '42501';
  end if;
  if length(v_titel) not between 1 and 300 then
    raise exception 'Die Entscheidung braucht einen Titel (höchstens 300 Zeichen).' using errcode = '22023';
  end if;
  select * into v_dup from public.minds_work_memory m
   where m.project_id = p_project and m.memory_type = 'decision' and m.status in ('proposed', 'confirmed')
     and lower(btrim(m.title)) = lower(v_titel)
   limit 1;
  if v_dup.id is not null then
    return query select v_dup.id, v_dup.status;
    return;
  end if;
  if p_beitrag is not null then
    select b.id into v_beitrag from public.office_wissen_beitraege b where b.id = p_beitrag and b.project_id = p_project;
  end if;
  if p_ersetzt is not null then
    select * into v_ersetzt from public.minds_work_memory m
     where m.id = p_ersetzt and m.project_id = p_project and m.memory_type = 'decision'
     for update;
    if v_ersetzt.id is null then
      raise exception 'Die zu ersetzende Entscheidung gibt es in diesem Projekt nicht.' using errcode = '22023';
    end if;
    if v_ersetzt.metadata ? 'zeile_id' then
      raise exception 'Diese Entscheidung steht in der % und wird nur dort geändert.', coalesce(v_ersetzt.metadata->>'quelle', 'Entscheidungsliste')
        using errcode = '22023';
    end if;
  end if;
  v_status := case when coalesce(p_beschlossen, false) and (select private.office_leads_project(p_project))
                   then 'confirmed' else 'proposed' end;
  insert into public.minds_work_memory (user_id, project_id, memory_type, title, body, status, occurred_at, confirmed_at, metadata, provenance)
  values (v_uid, p_project, 'decision', v_titel, coalesce(p_details, ''), v_status,
    case when p_datum is not null then (p_datum::timestamp + interval '12 hours') at time zone 'UTC' end,
    case when v_status = 'confirmed' then now() end,
    jsonb_strip_nulls(jsonb_build_object('kind', 'entscheidung', 'quelle', nullif(btrim(p_quelle), ''), 'beitrag_id', v_beitrag,
      'seite', nullif(btrim(p_seite), ''), 'ersetzt', v_ersetzt.id, 'vorgeschlagen_von', v_uid,
      'entschieden_von', case when v_status = 'confirmed' then v_uid end)),
    jsonb_build_array(jsonb_build_object('kind', 'projektwissen', 'at', now())))
  returning * into v_neu;
  if v_status = 'confirmed' and v_ersetzt.id is not null and v_ersetzt.status in ('proposed', 'confirmed') then
    update public.minds_work_memory m set status = 'superseded',
      metadata = m.metadata || jsonb_build_object('ersetzt_durch', v_neu.id), updated_at = now()
     where m.id = v_ersetzt.id;
    insert into public.office_wissen_protokoll (project_id, user_id, art, titel, ref_id)
    values (p_project, v_uid, 'entscheidung_ersetzt', v_ersetzt.title, v_ersetzt.id);
  end if;
  insert into public.office_wissen_protokoll (project_id, user_id, art, titel, ref_id)
  values (p_project, v_uid, case when v_status = 'confirmed' then 'entscheidung_beschlossen' else 'entscheidung_vorgeschlagen' end,
    v_neu.title, v_neu.id);
  return query select v_neu.id, v_neu.status;
end $$;

-- Bestätigen oder verwerfen, wie bisher; neu: eine Entscheidung aus der Entscheidungsliste bleibt dabei unberührt.
create or replace function public.office_wissen_entscheidung_pruefen(p_id uuid, p_beschliessen boolean)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_row public.minds_work_memory%rowtype;
begin
  select * into v_row from public.minds_work_memory m where m.id = p_id and m.memory_type = 'decision' for update;
  if v_row.id is null or not (select private.office_project_team_has_access(v_row.project_id)) then
    raise exception 'Diese Entscheidung gibt es nicht oder sie ist für dieses Konto nicht sichtbar.' using errcode = '42501';
  end if;
  if not (select private.office_leads_project(v_row.project_id)) then
    raise exception 'Bestätigen oder verwerfen kann nur die Projektleitung.' using errcode = '42501';
  end if;
  if v_row.status <> 'proposed' then
    return v_row.status;
  end if;
  if coalesce(p_beschliessen, false) then
    update public.minds_work_memory m set status = 'confirmed', confirmed_at = now(),
      metadata = m.metadata || jsonb_build_object('entschieden_von', v_uid), updated_at = now()
     where m.id = v_row.id;
    if v_row.metadata ? 'ersetzt' then
      with alt as (
        update public.minds_work_memory m set status = 'superseded',
          metadata = m.metadata || jsonb_build_object('ersetzt_durch', v_row.id), updated_at = now()
         where m.id = nullif(v_row.metadata->>'ersetzt', '')::uuid and m.project_id = v_row.project_id
           and m.memory_type = 'decision' and m.status in ('proposed', 'confirmed') and not (m.metadata ? 'zeile_id')
        returning m.id, m.title)
      insert into public.office_wissen_protokoll (project_id, user_id, art, titel, ref_id)
      select v_row.project_id, v_uid, 'entscheidung_ersetzt', alt.title, alt.id from alt;
    end if;
    insert into public.office_wissen_protokoll (project_id, user_id, art, titel, ref_id)
    values (v_row.project_id, v_uid, 'entscheidung_beschlossen', v_row.title, v_row.id);
    return 'confirmed';
  end if;
  update public.minds_work_memory m set status = 'rejected',
    metadata = m.metadata || jsonb_build_object('verworfen_von', v_uid), updated_at = now()
   where m.id = v_row.id;
  insert into public.office_wissen_protokoll (project_id, user_id, art, titel, ref_id)
  values (v_row.project_id, v_uid, 'entscheidung_verworfen', v_row.title, v_row.id);
  return 'rejected';
end $$;

revoke all on function public.office_wissen_entscheidung(uuid, text, text, date, text, uuid, text, boolean, uuid) from public, anon;
revoke all on function public.office_wissen_entscheidung_pruefen(uuid, boolean) from public, anon;
grant execute on function public.office_wissen_entscheidung(uuid, text, text, date, text, uuid, text, boolean, uuid) to authenticated;
grant execute on function public.office_wissen_entscheidung_pruefen(uuid, boolean) to authenticated;
