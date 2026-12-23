-- Skizzenbuch (Edgar Martínez, 23.12.2026: «una verdadera herramienta de Skizzen … cada Skizze se guarda dentro»; skizzenbuch.html).
-- Eine Skizze gehört einem Projekt (dann sieht sie das Projektteam) oder nur der Person, die sie gezeichnet hat. Gespeichert wird jeder Schritt,
-- nie ein fertiges Bild: So bleibt jeder Strich änderbar, zwei Personen können zugleich zeichnen, und ohne Netz geht nichts verloren
-- (kennung: vom Gerät vergeben, derselbe Schritt kommt nie doppelt an). Nur Neues, keine Zeile wird berührt.
begin;

create table public.office_skizzen (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.office_projects(id) on delete cascade,
  eigen uuid references auth.users(id) on delete cascade,
  titel text not null default '' check (char_length(titel) <= 200),
  merkmale jsonb not null default '{}'::jsonb check (jsonb_typeof(merkmale) = 'object' and octet_length(merkmale::text) <= 12000),
  vorschau text check (vorschau is null or (octet_length(vorschau) <= 160000 and vorschau ~ '^data:image/(webp|jpeg|png);base64,')),
  lesetext text not null default '' check (char_length(lesetext) <= 40000),
  angeheftet boolean not null default false,
  archiviert boolean not null default false,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  constraint office_skizzen_gehoert check ((project_id is null) <> (eigen is null))
);
create index office_skizzen_projekt_idx on public.office_skizzen (project_id, archiviert, updated_at desc) where project_id is not null;
create index office_skizzen_eigen_idx on public.office_skizzen (eigen, archiviert, updated_at desc) where eigen is not null;

create table public.office_skizze_schritte (
  nr bigint generated always as identity primary key,
  skizze_id uuid not null references public.office_skizzen(id) on delete cascade,
  kennung text not null check (kennung ~ '^[a-z0-9]{8,40}$'),
  was jsonb not null check (jsonb_typeof(was) = 'array' and octet_length(was::text) <= 1500000),
  person uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint office_skizze_schritte_einmal unique (skizze_id, kennung)
);
create index office_skizze_schritte_idx on public.office_skizze_schritte (skizze_id, nr);

-- Wer eine Skizze sieht: das Projektteam (mit Projektleitung und Büroleitung) oder bei eigenen nur die Person selbst, auch kein Admin.
create or replace function private.office_skizze_zugang(p_project uuid, p_eigen uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select case when p_project is not null then private.office_projekt_zugang(p_project)
    else p_eigen is not null and p_eigen = (select auth.uid()) and (select private.office_is_member()) end
$$;
revoke all on function private.office_skizze_zugang(uuid, uuid) from public, anon;
grant execute on function private.office_skizze_zugang(uuid, uuid) to authenticated, service_role;

-- Eine eigene Skizze lässt sich in ein Projekt legen; aus einem Projekt heraus führt kein Weg zurück.
create or replace function private.office_skizzen_ort() returns trigger
language plpgsql set search_path to '' as $$
begin
  if new.project_id is distinct from old.project_id or new.eigen is distinct from old.eigen then
    if not (old.project_id is null and new.project_id is not null and new.eigen is null) then
      raise exception 'skizze_bleibt_im_projekt' using errcode = '23514';
    end if;
  end if;
  return new;
end $$;
revoke all on function private.office_skizzen_ort() from public, anon, authenticated;
create trigger office_skizzen_1_ort before update on public.office_skizzen
  for each row execute function private.office_skizzen_ort();
create trigger office_skizzen_2_beruehrt before update on public.office_skizzen
  for each row execute function private.office_zeile_beruehrt();

-- Wer zeichnet, holt die Skizze in der Übersicht nach vorn.
create or replace function private.office_skizze_gezeichnet() returns trigger
language plpgsql set search_path to '' as $$
begin
  update public.office_skizzen set updated_at = now() where id = new.skizze_id;
  return null;
end $$;
revoke all on function private.office_skizze_gezeichnet() from public, anon, authenticated;
create trigger office_skizze_schritte_gezeichnet after insert on public.office_skizze_schritte
  for each row execute function private.office_skizze_gezeichnet();

alter table public.office_skizzen enable row level security;
revoke all on public.office_skizzen from public, anon, authenticated;
grant select, insert, update, delete on public.office_skizzen to authenticated;
grant select, insert, update, delete on public.office_skizzen to service_role;
create policy office_skizzen_lesen on public.office_skizzen for select to authenticated
  using ((select private.office_skizze_zugang(project_id, eigen)));
create policy office_skizzen_anlegen on public.office_skizzen for insert to authenticated
  with check (created_by = (select auth.uid()) and (select private.office_skizze_zugang(project_id, eigen))
    and (project_id is null or exists (select 1 from public.office_projects p where p.id = project_id and p.status = 'aktiv')));
create policy office_skizzen_aendern on public.office_skizzen for update to authenticated
  using ((select private.office_skizze_zugang(project_id, eigen))) with check ((select private.office_skizze_zugang(project_id, eigen)));
-- Endgültig löschen kann nur, wer sie angelegt hat, und erst, wenn sie im Papierkorb liegt.
create policy office_skizzen_entfernen on public.office_skizzen for delete to authenticated
  using (archiviert and created_by = (select auth.uid()) and (select private.office_skizze_zugang(project_id, eigen)));

-- Schritte kommen nur dazu; geändert oder gelöscht wird keiner.
alter table public.office_skizze_schritte enable row level security;
revoke all on public.office_skizze_schritte from public, anon, authenticated;
grant select, insert on public.office_skizze_schritte to authenticated;
grant select, insert, delete on public.office_skizze_schritte to service_role;
create policy office_skizze_schritte_lesen on public.office_skizze_schritte for select to authenticated
  using (exists (select 1 from public.office_skizzen k where k.id = skizze_id));
create policy office_skizze_schritte_anlegen on public.office_skizze_schritte for insert to authenticated
  with check (person = (select auth.uid()) and exists (select 1 from public.office_skizzen k where k.id = skizze_id));

-- Zu zweit zeichnen: Neue Schritte kommen über Realtime in die offene Skizze (nur, was die Regel zum Lesen erlaubt).
do $realtime$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime'
                      and schemaname = 'public' and tablename = 'office_skizze_schritte') then
    alter publication supabase_realtime add table public.office_skizze_schritte;
  end if;
end
$realtime$;

comment on table public.office_skizzen is 'Skizzenbuch: eine Seite je Zeile, eines Projekts oder nur einer Person (eigen).';
comment on table public.office_skizze_schritte is 'Skizzenbuch: jeder Schritt einer Skizze in seiner Reihenfolge (nr); kennung vom Gerät, damit nichts doppelt ankommt.';

commit;
