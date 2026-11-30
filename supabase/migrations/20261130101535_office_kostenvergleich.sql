-- TBA Office · Kostenvergleich (30.11.2026, Claude; Auftrag Gari: die Tabelle «Kostenvergleich» des Büros als Werkzeug,
-- live, bearbeitbar und mit Assistent; Entwurf am 30.11.2026 freigegeben).
--
-- office_kostenvergleiche                    je Projekt beliebig viele (etwa Holzbau, Fenster), Stand als JSON wie die
--                                            Kostenberechnung, bedingtes Speichern über server_revision.
-- office_kostenvergleich_versions            festgehaltene Stände.
-- office_kostenvergleich_dialogue_messages   Gespräch mit dem Assistenten, je Person; nur sie selbst sieht es.
-- office_kostenvergleich_ai_consume_request  prüft vor einer Anfrage an den Assistenten Anmeldung, Mitgliedschaft und
--                                            Sichtbarkeit; speichert nichts (den Verbrauch zählt office_ki_verbrauch).
-- office_kostenvergleich_ki_speichern        speichert einen übernommenen Vorschlag des Assistenten wie das Werkzeug
--                                            (Revision, RLS); das Projekt-Ereignis nennt dann den Assistenten.
--
-- Rechte wie bei der Kostenberechnung (im Entwurf vom 30.11.2026 so freigegeben): lesen das ganze Office; anlegen,
-- fortschreiben und Stände festhalten, wer ihn angelegt hat, die Projektleitung (auch Admins) und das Projektteam;
-- löschen, wer ihn angelegt hat, die Projektleitung und Admins.
--
-- Projekt-Ereignisse: Samantha erfährt, was sich ändert, im Bereich «kosten» (Beträge und Stand je Zeile und Bieter).
-- Abschnitte in Work: «kostenvergleich» kommt in die Regel der Abschnitte. Dafür wird die Regel ersetzt (OK von Gari am
-- 30.11.2026 für genau diese Änderung); kein Datensatz ändert sich.

create table public.office_kostenvergleiche (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.office_projects(id) on delete restrict,
  titel text not null check (char_length(btrim(titel)) between 1 and 160),
  owner_id uuid not null references auth.users(id) on delete restrict,
  state jsonb not null check (jsonb_typeof(state) = 'object' and pg_column_size(state) <= 1500000),
  is_archived boolean not null default false,
  server_revision bigint not null default 1 check (server_revision > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index office_kostenvergleiche_project_idx on public.office_kostenvergleiche(project_id);
create index office_kostenvergleiche_owner_idx on public.office_kostenvergleiche(owner_id);
comment on table public.office_kostenvergleiche is
  'Kostenvergleich eines Projekts (Preisspiegel nach Teilleistungen): Bieter, Beträge mit Umfang, Verknüpfung zur Kostenberechnung.';

create table public.office_kostenvergleich_versions (
  id uuid primary key default gen_random_uuid(),
  vergleich_id uuid not null references public.office_kostenvergleiche(id) on delete cascade,
  label text not null check (char_length(label) between 1 and 160),
  state jsonb not null check (jsonb_typeof(state) = 'object' and pg_column_size(state) <= 1500000),
  server_revision bigint not null check (server_revision > 0),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index office_kostenvergleich_versions_vergleich_idx on public.office_kostenvergleich_versions(vergleich_id);
create index office_kostenvergleich_versions_created_by_idx on public.office_kostenvergleich_versions(created_by);

create table public.office_kostenvergleich_dialogue_messages (
  id uuid primary key default gen_random_uuid(),
  vergleich_id uuid not null references public.office_kostenvergleiche(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  body text not null check (char_length(body) between 1 and 4000),
  event_kind text not null default 'answer' check (event_kind in ('question','answer','proposal','receipt','warning')),
  event_data jsonb not null default '{}'::jsonb check (jsonb_typeof(event_data) = 'object' and pg_column_size(event_data) <= 16000),
  created_at timestamptz not null default now()
);
create index office_kostenvergleich_dialogue_lookup_idx on public.office_kostenvergleich_dialogue_messages(vergleich_id, user_id, created_at desc);
create index office_kostenvergleich_dialogue_user_idx on public.office_kostenvergleich_dialogue_messages(user_id);

-- Projekt und Ersteller ändern sich nach dem Anlegen nicht; jede Änderung erhöht die Revision.
create function public.office_kostenvergleich_identity_guard() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new.project_id is distinct from old.project_id or new.owner_id is distinct from old.owner_id then
    raise exception 'Projekt und Ersteller eines Kostenvergleichs sind unveränderlich';
  end if;
  return new;
end;
$$;
revoke all on function public.office_kostenvergleich_identity_guard() from public, anon, authenticated;
create trigger office_kostenvergleiche_identity before update on public.office_kostenvergleiche
  for each row execute function public.office_kostenvergleich_identity_guard();
create trigger office_kostenvergleiche_revision before update on public.office_kostenvergleiche
  for each row execute function public.office_terminplan_advance_revision();
create trigger office_kostenvergleiche_touch before update on public.office_kostenvergleiche
  for each row execute function public.office_touch_updated_at();

alter table public.office_kostenvergleiche enable row level security;
alter table public.office_kostenvergleich_versions enable row level security;
alter table public.office_kostenvergleich_dialogue_messages enable row level security;
revoke all on public.office_kostenvergleiche, public.office_kostenvergleich_versions, public.office_kostenvergleich_dialogue_messages
  from public, anon, authenticated;
grant select, insert, update, delete on public.office_kostenvergleiche to authenticated;
grant select, insert on public.office_kostenvergleich_versions to authenticated;
grant select, insert on public.office_kostenvergleich_dialogue_messages to authenticated;

create policy office_kostenvergleiche_select on public.office_kostenvergleiche
  for select to authenticated using ((select private.office_is_member()));
create policy office_kostenvergleiche_insert on public.office_kostenvergleiche
  for insert to authenticated
  with check (owner_id = (select auth.uid())
              and (select private.office_is_member())
              and ((select private.office_leads_project(project_id)) or (select private.office_in_project_team(project_id))));
-- office_can_read_kosten ist das Recht, eine Kostenberechnung fortzuschreiben (Ersteller, Projektleitung, Admins, Team).
create policy office_kostenvergleiche_update on public.office_kostenvergleiche
  for update to authenticated
  using ((select private.office_can_read_kosten(owner_id, project_id)))
  with check ((select private.office_can_read_kosten(owner_id, project_id)));
create policy office_kostenvergleiche_delete on public.office_kostenvergleiche
  for delete to authenticated using ((select private.office_can_edit_plan(owner_id, project_id)));

create policy office_kostenvergleich_versions_select on public.office_kostenvergleich_versions
  for select to authenticated
  using ((select private.office_is_member())
         and exists(select 1 from public.office_kostenvergleiche v where v.id = vergleich_id));
create policy office_kostenvergleich_versions_insert on public.office_kostenvergleich_versions
  for insert to authenticated
  with check (created_by = (select auth.uid())
              and exists(select 1 from public.office_kostenvergleiche v
                         where v.id = vergleich_id and (select private.office_can_read_kosten(v.owner_id, v.project_id))));

-- Das Gespräch gehört der Person: nur die eigenen Zeilen, zu einem Kostenvergleich, den sie sehen darf.
create policy office_kostenvergleich_dialogue_self_read on public.office_kostenvergleich_dialogue_messages
  for select to authenticated
  using (user_id = (select auth.uid()) and (select private.office_is_member())
         and exists(select 1 from public.office_kostenvergleiche v where v.id = vergleich_id));
create policy office_kostenvergleich_dialogue_self_insert on public.office_kostenvergleich_dialogue_messages
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.office_is_member())
              and exists(select 1 from public.office_kostenvergleiche v where v.id = vergleich_id));

create function public.office_kostenvergleich_ai_consume_request(p_vergleich_id uuid) returns boolean
language plpgsql security invoker set search_path = '' as $$
begin
  if (select auth.uid()) is null then return false; end if;
  if not (select private.office_is_member()) then return false; end if;
  return exists(select 1 from public.office_kostenvergleiche v where v.id = p_vergleich_id);
end;
$$;
revoke all on function public.office_kostenvergleich_ai_consume_request(uuid) from public, anon;
grant execute on function public.office_kostenvergleich_ai_consume_request(uuid) to authenticated;
comment on function public.office_kostenvergleich_ai_consume_request(uuid) is
  'Prüft vor einer Anfrage an den KI-Assistenten des Kostenvergleichs Anmeldung, Office-Mitgliedschaft und Sichtbarkeit. Speichert nichts; den Verbrauch zählt office_ki_verbrauch (ohne Person).';

-- Projekt-Ereignisse (Bereich «kosten»): neu angelegt; je Zeile und Bieter ein geänderter Betrag oder Stand (höchstens
-- 40 genannt), benannt nach Vergleich, Zeile und Bieter. Leere Angaben fallen weg; der Stand steht auf Deutsch da.
create or replace function private.office_kostenvergleich_wert(w jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select case when w is null or jsonb_typeof(w) <> 'object' then null else jsonb_strip_nulls(jsonb_build_object(
    'betrag', nullif(btrim(w ->> 'betrag'), ''),
    'status', case w ->> 'status' when 'teilweise' then 'teilweise' when 'nachfragen' then 'nachfragen'
                when 'nicht_angeboten' then 'nicht angeboten' when 'nicht_vergleichbar' then 'nicht vergleichbar' end)) end
$$;
revoke all on function private.office_kostenvergleich_wert(jsonb) from public, anon, authenticated;

create or replace function private.office_ereignis_kostenvergleich()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  d jsonb := '{}'::jsonb;
  n integer := 0;
  total integer := 0;
  r record;
  v_bieter jsonb;
  v_titel text := left(btrim('Kostenvergleich ' || coalesce(new.titel, '')), 300);
  -- Gesetzt nur von office_kostenvergleich_ki_speichern: die Änderung kommt vom Assistenten, nach Freigabe der Person.
  v_ki boolean := coalesce(current_setting('office.quelle', true), '') = 'ki';
  v_anfrage text := left(btrim(coalesce(current_setting('office.anfrage', true), '')), 300);
begin
  begin
    if tg_op = 'INSERT' then
      perform private.office_ereignis(new.project_id, 'kosten', 'neu', v_titel, '{}'::jsonb, 'person', new.id::text);
      return new;
    end if;
    if new.state is not distinct from old.state then return new; end if;
    select coalesce(jsonb_object_agg(b ->> 'id', coalesce(nullif(btrim(b ->> 'name'), ''), 'Bieter')), '{}'::jsonb) into v_bieter
      from jsonb_array_elements(case when jsonb_typeof(new.state -> 'bieter') = 'array' then new.state -> 'bieter' else '[]'::jsonb end) b
     where b ? 'id';
    for r in
      with alt as (
        select z ->> 'id' zid, z ->> 'titel' titel, coalesce(z -> 'werte', '{}'::jsonb) werte
          from jsonb_array_elements(case when jsonb_typeof(old.state -> 'zeilen') = 'array' then old.state -> 'zeilen' else '[]'::jsonb end) z),
      neu as (
        select z ->> 'id' zid, z ->> 'titel' titel, coalesce(z -> 'werte', '{}'::jsonb) werte
          from jsonb_array_elements(case when jsonb_typeof(new.state -> 'zeilen') = 'array' then new.state -> 'zeilen' else '[]'::jsonb end) z),
      paare as (
        select coalesce(n.zid, a.zid) zid, coalesce(n.titel, a.titel) titel, k.bid,
               private.office_kostenvergleich_wert(a.werte -> k.bid) alt_w,
               private.office_kostenvergleich_wert(n.werte -> k.bid) neu_w
          from neu n full join alt a on a.zid = n.zid
          cross join lateral (select jsonb_object_keys(case when jsonb_typeof(coalesce(n.werte, '{}'::jsonb) || coalesce(a.werte, '{}'::jsonb)) = 'object'
                                                            then coalesce(n.werte, '{}'::jsonb) || coalesce(a.werte, '{}'::jsonb) else '{}'::jsonb end) bid) k)
      select * from paare
       where coalesce(alt_w, '{}'::jsonb) is distinct from coalesce(neu_w, '{}'::jsonb)
    loop
      total := total + 1;
      if n < 40 then
        d := d || jsonb_build_object(r.zid || ':' || r.bid, jsonb_build_object(
          'name', left(btrim(coalesce(new.titel, 'Kostenvergleich') || ': ' || coalesce(nullif(btrim(r.titel), ''), 'Zeile')
                  || ' · ' || coalesce(v_bieter ->> r.bid, 'Bieter')), 160),
          'alt', r.alt_w, 'neu', r.neu_w));
        n := n + 1;
      end if;
    end loop;
    if d = '{}'::jsonb then return new; end if;
    if total > n then d := d || jsonb_build_object('_weitere', total - n); end if;
    if v_ki and v_anfrage <> '' then d := d || jsonb_build_object('_anfrage', v_anfrage); end if;
    perform private.office_ereignis(new.project_id, 'kosten', 'geaendert', v_titel, d,
      case when v_ki then 'ki' else 'person' end, new.id::text);
  exception when others then
    raise warning 'office_ereignis_kostenvergleich: %', sqlerrm;
  end;
  return new;
end
$$;
revoke all on function private.office_ereignis_kostenvergleich() from public, anon, authenticated;
create trigger office_ereignis_kostenvergleich after insert or update on public.office_kostenvergleiche
  for each row execute function private.office_ereignis_kostenvergleich();

-- Wie office_kosten_ki_speichern: dieselbe Revisionsprüfung und dieselben Rechte wie das Speichern im Werkzeug
-- (Aufrufer-Rechte, RLS), nur dass das Projekt-Ereignis den Assistenten und die Anfrage der Person nennt.
create or replace function public.office_kostenvergleich_ki_speichern(p_vergleich uuid, p_state jsonb, p_revision bigint, p_anfrage text default null)
returns table (id uuid, server_revision bigint, updated_at timestamptz)
language plpgsql
security invoker
set search_path = ''
as $$
#variable_conflict use_column
begin
  if (select auth.uid()) is null or not (select private.office_is_member()) then
    raise exception 'kostenvergleich_nicht_angemeldet' using errcode = '42501';
  end if;
  if p_state is null or jsonb_typeof(p_state) <> 'object' then
    raise exception 'kostenvergleich_ungueltig' using errcode = '22023';
  end if;
  perform set_config('office.quelle', 'ki', true);
  perform set_config('office.anfrage', left(btrim(regexp_replace(coalesce(p_anfrage, ''), '\s+', ' ', 'g')), 300), true);
  return query
    update public.office_kostenvergleiche k
       set state = p_state, titel = coalesce(nullif(left(btrim(p_state ->> 'titel'), 160), ''), k.titel)
     where k.id = p_vergleich and k.server_revision = p_revision
     returning k.id, k.server_revision, k.updated_at;
  perform set_config('office.quelle', '', true);
  perform set_config('office.anfrage', '', true);
end
$$;
revoke all on function public.office_kostenvergleich_ki_speichern(uuid, jsonb, bigint, text) from public, anon;
grant execute on function public.office_kostenvergleich_ki_speichern(uuid, jsonb, bigint, text) to authenticated;

-- Abschnitte in Work: «kostenvergleich» dazu (OK von Gari am 30.11.2026). Die Regel wird ersetzt, die Zeilen bleiben.
alter table public.office_project_abschnitte drop constraint office_project_abschnitte_abschnitt_check;
alter table public.office_project_abschnitte add constraint office_project_abschnitte_abschnitt_check
  check (abschnitt in ('terminplan','kosten','mustermappe','produkte','hersteller','kostenvergleich'));
