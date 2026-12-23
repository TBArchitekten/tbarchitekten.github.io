-- TBA Office · Kostenberechnung: Ein abgegebener Stand ist ein Nachweis (23.12.2026, Claude; Gari: «Empieza con todo lo que puedas hacer
-- tú»; Issue #131). Festgehaltene Stände gab es schon; niemand sah ihnen an, welcher an die Bauherrschaft ging, und beim Löschen einer
-- Kostenberechnung wären sie mit weg gewesen.
--  · Ein Stand trägt jetzt, wann und an wen er abgegeben wurde, wer das eingetragen hat und wie es in dem Moment um ihn stand (wie viele
--    Kostengruppen geklärt, wie viel Annahme, wie viele Preise allein von der KI). Zahlen und Mengen des Stands ändert das nicht.
--  · Eingetragen wird nur über office_kosten_stand_abgeben. Ein Eintrag lässt sich berichtigen und zurücknehmen: von dem, der ihn gemacht
--    hat, und von der Projektleitung; im Verlauf des Projekts steht beides.
--  · Sieht die Bauherrschaft einen Stand in Pages, gilt er damit als abgegeben; niemand trägt es ein zweites Mal ein.
--  · Eine Kostenberechnung mit einem abgegebenen Stand lässt sich nicht löschen, nur archivieren.
-- Nur neue Spalten, Funktionen und Trigger; ein Recht wird enger (Anlegen nur noch mit den Spalten, die das Office schreibt).

alter table public.office_kosten_versions
  add column abgegeben_am date,
  add column abgegeben_an text check (abgegeben_an is null or char_length(btrim(abgegeben_an)) between 1 and 200),
  add column abgegeben_von uuid references auth.users(id) on delete set null,
  add column abgabe_eingetragen timestamptz,
  add column abgabe_pruefung jsonb check (abgabe_pruefung is null or (jsonb_typeof(abgabe_pruefung) = 'object' and octet_length(abgabe_pruefung::text) <= 4000)),
  add constraint office_kosten_versions_abgabe_ganz check ((abgegeben_am is null) = (abgegeben_an is null));
create index office_kosten_versions_abgegeben_von_idx on public.office_kosten_versions(abgegeben_von);
comment on column public.office_kosten_versions.abgegeben_am is 'Tag, an dem dieser Stand abgegeben wurde; geschrieben nur über office_kosten_stand_abgeben.';

revoke insert on public.office_kosten_versions from authenticated;
grant insert (instance_id, label, state, server_revision, created_by) on public.office_kosten_versions to authenticated;

create or replace function public.office_kosten_stand_abgeben(p_stand uuid, p_an text, p_am date default null, p_pruefung jsonb default null, p_zurueck boolean default false)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v public.office_kosten_versions%rowtype; i public.office_kosten_instances%rowtype; v_uid uuid := (select auth.uid());
  v_heute date := (now() at time zone 'Europe/Berlin')::date; v_am date := coalesce(p_am, (now() at time zone 'Europe/Berlin')::date); v_an text := btrim(coalesce(p_an, ''));
begin
  select * into v from public.office_kosten_versions where id = p_stand for update;
  if v.id is not null then select * into i from public.office_kosten_instances where id = v.instance_id; end if;
  if i.id is null or i.is_archived or not (select private.office_can_read_kosten(i.owner_id, i.project_id)) then
    raise exception 'Diesen Stand gibt es nicht, oder Sie sind nicht im Projektteam.' using errcode = '42501';
  end if;
  if v.abgegeben_am is not null and v.abgegeben_von is distinct from v_uid and not (select private.office_leads_project(i.project_id)) then
    raise exception 'Dieser Stand ist schon als abgegeben eingetragen. Berichtigen kann es die Projektleitung.' using errcode = '42501';
  end if;
  if coalesce(p_zurueck, false) then
    if v.abgegeben_am is null then return jsonb_build_object('id', v.id, 'abgegeben_am', null); end if;
    if exists (select 1 from public.office_pages_kosten k where k.kosten_version_id = v.id and k.veroeffentlicht and k.fuer_bauherr) then
      raise exception 'Dieser Stand steht in Pages bei der Bauherrschaft. Erst dort von der Seite nehmen.' using errcode = '22023';
    end if;
    update public.office_kosten_versions set abgegeben_am = null, abgegeben_an = null, abgegeben_von = null, abgabe_eingetragen = null, abgabe_pruefung = null where id = v.id;
    perform private.office_ereignis(i.project_id, 'kosten', 'erledigt', 'Abgabe zurückgenommen: ' || left(v.label, 140) || ', war eingetragen an ' || left(v.abgegeben_an, 100),
      jsonb_build_object('an', v.abgegeben_an, 'am', v.abgegeben_am, 'zurueck', true), 'person', v.id::text);
    return jsonb_build_object('id', v.id, 'abgegeben_am', null);
  end if;
  if char_length(v_an) not between 1 and 200 then raise exception 'Bitte eintragen, an wen der Stand ging.' using errcode = '22023'; end if;
  if v_am > v_heute or v_am < date '2000-01-01' then raise exception 'Der Tag der Abgabe kann nicht in der Zukunft liegen.' using errcode = '22023'; end if;
  if p_pruefung is not null and (jsonb_typeof(p_pruefung) <> 'object' or octet_length(p_pruefung::text) > 4000) then raise exception 'Unvollständige Angaben.' using errcode = '22023'; end if;
  update public.office_kosten_versions set abgegeben_am = v_am, abgegeben_an = v_an, abgegeben_von = v_uid, abgabe_eingetragen = now(),
    abgabe_pruefung = coalesce(p_pruefung, abgabe_pruefung) where id = v.id;
  perform private.office_ereignis(i.project_id, 'kosten', 'erledigt', 'Kosten abgegeben: ' || left(v.label, 140) || ', an ' || left(v_an, 100),
    jsonb_build_object('an', v_an, 'am', v_am, 'berichtigt', v.abgegeben_am is not null), 'person', v.id::text);
  return jsonb_build_object('id', v.id, 'abgegeben_am', v_am, 'abgegeben_an', v_an);
end $$;
revoke all on function public.office_kosten_stand_abgeben(uuid, text, date, jsonb, boolean) from public, anon;
grant execute on function public.office_kosten_stand_abgeben(uuid, text, date, jsonb, boolean) to authenticated;
comment on function public.office_kosten_stand_abgeben(uuid, text, date, jsonb, boolean) is
  'Trägt an einem festgehaltenen Stand der Kostenberechnung ein, wann und an wen er abgegeben wurde; der Stand selbst bleibt, wie er ist.';

create or replace function private.office_kosten_abgabe_schuetzen() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.office_kosten_versions v where v.instance_id = old.id and v.abgegeben_am is not null) then
    raise exception 'Zu dieser Kostenberechnung gibt es einen abgegebenen Stand. Sie lässt sich archivieren, nicht löschen.' using errcode = '23001';
  end if;
  return old;
end $$;
revoke all on function private.office_kosten_abgabe_schuetzen() from public, anon, authenticated;
create trigger office_kosten_instances_abgabe before delete on public.office_kosten_instances
  for each row execute function private.office_kosten_abgabe_schuetzen();

-- Was die Bauherrschaft in Pages sieht, ist abgegeben. Nur Stände desselben Projekts; ein Eintrag, den es schon gibt, bleibt.
create or replace function private.office_pages_kosten_abgegeben() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_label text; v_an constant text := 'Bauherrschaft, über Pages'; v_am date := (now() at time zone 'Europe/Berlin')::date;
begin
  if new.veroeffentlicht and new.fuer_bauherr and new.kosten_version_id is not null then
    update public.office_kosten_versions v set abgegeben_am = v_am, abgegeben_an = v_an, abgegeben_von = (select auth.uid()), abgabe_eingetragen = now()
      where v.id = new.kosten_version_id and v.abgegeben_am is null
        and exists (select 1 from public.office_kosten_instances i where i.id = v.instance_id and i.project_id = new.project_id) returning v.label into v_label;
    if v_label is not null then
      perform private.office_ereignis(new.project_id, 'kosten', 'erledigt', 'Kosten abgegeben: ' || left(v_label, 140) || ', an ' || v_an,
        jsonb_build_object('an', v_an, 'am', v_am, 'berichtigt', false), 'person', new.kosten_version_id::text);
    end if;
  end if;
  return null;
end $$;
revoke all on function private.office_pages_kosten_abgegeben() from public, anon, authenticated;
create trigger office_pages_kosten_abgegeben after insert or update of veroeffentlicht, fuer_bauherr, kosten_version_id on public.office_pages_kosten
  for each row execute function private.office_pages_kosten_abgegeben();
