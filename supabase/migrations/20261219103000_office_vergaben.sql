-- Vergaben je Projekt (HOAI LPH 6 und 7), 19.12.2026, Claude; Gari: «haz todos los pendientes que faltan del LPH6-7».
-- Je Vergabeeinheit ein Stand (state, Schema tba.office.vergabe.v1) mit dem Leistungsverzeichnis, den Angeboten der
-- Bieter (gelesen aus GAEB X84) und den Angaben der Vergabe (Termine, Vorschlag, Begründung). Aufbau und Regeln wie der
-- Kostenvergleich (office_kostenvergleiche): lesen darf jedes Mitglied des Office, anlegen das Projektteam und die
-- Projektleitung, fortschreiben Ersteller, Projektleitung und Projektteam, löschen nach office_can_edit_plan.
-- Frühere Stände in office_vergabe_versions. Ereignisse im Verlauf des Projekts im Bereich «kosten».
-- Nur neue Tabellen, Funktionen und Trigger; nichts Bestehendes wird geändert oder gelöscht.

create table public.office_vergaben (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.office_projects(id) on delete restrict,
  titel text not null check (char_length(btrim(titel)) between 1 and 160),
  ve text not null default '' check (char_length(ve) <= 20),
  owner_id uuid not null references auth.users(id) on delete restrict,
  state jsonb not null check (jsonb_typeof(state) = 'object' and pg_column_size(state) <= 5000000),
  is_archived boolean not null default false,
  server_revision bigint not null default 1 check (server_revision > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index office_vergaben_project_idx on public.office_vergaben(project_id);
create index office_vergaben_owner_idx on public.office_vergaben(owner_id);
comment on table public.office_vergaben is
  'Vergabe einer Vergabeeinheit im Projekt (LPH 6 und 7): Leistungsverzeichnis, Angebote der Bieter, Preisspiegel-Grundlage und Angaben der Vergabe.';

create table public.office_vergabe_versions (
  id uuid primary key default gen_random_uuid(),
  vergabe_id uuid not null references public.office_vergaben(id) on delete cascade,
  label text not null check (char_length(label) between 1 and 160),
  state jsonb not null check (jsonb_typeof(state) = 'object' and pg_column_size(state) <= 5000000),
  server_revision bigint not null check (server_revision > 0),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index office_vergabe_versions_vergabe_idx on public.office_vergabe_versions(vergabe_id);
create index office_vergabe_versions_created_by_idx on public.office_vergabe_versions(created_by);

-- Projekt und Ersteller ändern sich nach dem Anlegen nicht.
create function public.office_vergabe_identity_guard() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new.project_id is distinct from old.project_id or new.owner_id is distinct from old.owner_id then
    raise exception 'Projekt und Ersteller einer Vergabe sind unveränderlich';
  end if;
  return new;
end;
$$;
revoke all on function public.office_vergabe_identity_guard() from public, anon, authenticated;
create trigger office_vergaben_identity before update on public.office_vergaben
  for each row execute function public.office_vergabe_identity_guard();
create trigger office_vergaben_revision before update on public.office_vergaben
  for each row execute function public.office_terminplan_advance_revision();
create trigger office_vergaben_touch before update on public.office_vergaben
  for each row execute function public.office_touch_updated_at();

alter table public.office_vergaben enable row level security;
alter table public.office_vergabe_versions enable row level security;
revoke all on public.office_vergaben, public.office_vergabe_versions from public, anon, authenticated;
grant select, insert, update, delete on public.office_vergaben to authenticated;
grant select, insert on public.office_vergabe_versions to authenticated;

create policy office_vergaben_select on public.office_vergaben
  for select to authenticated using ((select private.office_is_member()));
create policy office_vergaben_insert on public.office_vergaben
  for insert to authenticated
  with check (owner_id = (select auth.uid())
              and (select private.office_is_member())
              and ((select private.office_leads_project(project_id)) or (select private.office_in_project_team(project_id))));
create policy office_vergaben_update on public.office_vergaben
  for update to authenticated
  using ((select private.office_can_read_kosten(owner_id, project_id)))
  with check ((select private.office_can_read_kosten(owner_id, project_id)));
create policy office_vergaben_delete on public.office_vergaben
  for delete to authenticated using ((select private.office_can_edit_plan(owner_id, project_id)));

create policy office_vergabe_versions_select on public.office_vergabe_versions
  for select to authenticated
  using ((select private.office_is_member())
         and exists(select 1 from public.office_vergaben v where v.id = vergabe_id));
create policy office_vergabe_versions_insert on public.office_vergabe_versions
  for insert to authenticated
  with check (created_by = (select auth.uid())
              and exists(select 1 from public.office_vergaben v
                         where v.id = vergabe_id and (select private.office_can_read_kosten(v.owner_id, v.project_id))));

create or replace function private.office_vergabe_positionen(s jsonb)
returns integer
language sql
immutable
set search_path = ''
as $$
  select coalesce(jsonb_array_length(jsonb_path_query_array(s, 'lax $.lv.bereiche[*].positionen[*]')), 0)
       + coalesce(jsonb_array_length(jsonb_path_query_array(s, 'lax $.lv.bereiche[*].bereiche[*].positionen[*]')), 0)
       + coalesce(jsonb_array_length(jsonb_path_query_array(s, 'lax $.lv.bereiche[*].bereiche[*].bereiche[*].positionen[*]')), 0)
$$;
revoke all on function private.office_vergabe_positionen(jsonb) from public, anon, authenticated;

-- Verlauf des Projekts: angelegt; geändert nur, wenn sich Zahl der Positionen, Zahl der Angebote oder der Vorschlag
-- ändern (nicht bei jedem Speichern eines Textes). Die Werte in der Form der Kostenberechnung (menge, status), damit der
-- Verlauf sie lesbar zeigt: «Vergabe …: Angebote»: Menge 0 → 4; «Vergabe …: Vorschlag» neu (Stand Bieter).
-- Fehler hier halten das Speichern nie auf.
create or replace function private.office_ereignis_vergabe()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  d jsonb := '{}'::jsonb;
  v_titel text := left(btrim('Vergabe ' || coalesce(new.titel, '')), 300);
  n_pos_alt integer; n_pos_neu integer; n_ang_alt integer; n_ang_neu integer;
  v_alt text; v_neu text;
begin
  begin
    if tg_op = 'INSERT' then
      perform private.office_ereignis(new.project_id, 'kosten', 'neu', v_titel, '{}'::jsonb, 'person', new.id::text);
      return new;
    end if;
    if new.state is not distinct from old.state then return new; end if;
    -- Positionen in Titeln bis zur dritten Ebene (das LV des Office hat zwei).
    n_pos_alt := private.office_vergabe_positionen(old.state);
    n_pos_neu := private.office_vergabe_positionen(new.state);
    n_ang_alt := case when jsonb_typeof(old.state -> 'angebote') = 'array' then jsonb_array_length(old.state -> 'angebote') else 0 end;
    n_ang_neu := case when jsonb_typeof(new.state -> 'angebote') = 'array' then jsonb_array_length(new.state -> 'angebote') else 0 end;
    v_alt := nullif(btrim(coalesce(old.state #>> '{vergabe,vorschlagName}', '')), '');
    v_neu := nullif(btrim(coalesce(new.state #>> '{vergabe,vorschlagName}', '')), '');
    if n_pos_alt is distinct from n_pos_neu then
      d := d || jsonb_build_object('positionen', jsonb_build_object('name', left(v_titel || ': Positionen', 160),
                 'alt', jsonb_build_object('menge', n_pos_alt), 'neu', jsonb_build_object('menge', n_pos_neu)));
    end if;
    if n_ang_alt is distinct from n_ang_neu then
      d := d || jsonb_build_object('angebote', jsonb_build_object('name', left(v_titel || ': Angebote', 160),
                 'alt', jsonb_build_object('menge', n_ang_alt), 'neu', jsonb_build_object('menge', n_ang_neu)));
    end if;
    if v_alt is distinct from v_neu then
      d := d || jsonb_build_object('vorschlag', jsonb_build_object('name', left(v_titel || ': Vorschlag', 160),
                 'alt', case when v_alt is null then null else jsonb_build_object('status', left(v_alt, 160)) end,
                 'neu', case when v_neu is null then null else jsonb_build_object('status', left(v_neu, 160)) end));
    end if;
    if d = '{}'::jsonb then return new; end if;
    perform private.office_ereignis(new.project_id, 'kosten', 'geaendert', v_titel, d, 'person', new.id::text);
  exception when others then
    raise warning 'office_ereignis_vergabe: %', sqlerrm;
  end;
  return new;
end;
$$;
revoke all on function private.office_ereignis_vergabe() from public, anon, authenticated;
create trigger office_ereignis_vergabe after insert or update on public.office_vergaben
  for each row execute function private.office_ereignis_vergabe();
