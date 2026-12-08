-- Projekt-Hub · ein Hub für alle Projekte, verwaltet aus dem TBA Office (08.12.2026, Claude; Gari, 07.12.2026:
-- «Tienes mi OK hazlo como propones» zum Vorschlag, den «Bernried Project Hub» zum gemeinsamen Hub zu machen, mit
-- Bernried als erstem Projekt). Gilt für das Supabase-Projekt des Hub (mmrteayudgywutghpdev), nicht für das Office.
-- Hier liegt nur, was die Bauherrschaft sehen soll; die Datenbank des Office bleibt getrennt. Verwaltet wird der Hub
-- aus dem Office über die Funktion hub-office (Projektleitung oder Admin des Office, geprüft gegen das Office).
-- Nur ergänzt: keine Tabelle, keine Spalte und keine Policy wird entfernt; die bisherigen Zugänge der Gruppen bleiben.
-- Neu:
--  · projects: office_project_id (das Projekt im Office), bereiche (was veröffentlicht ist), status;
--  · project_members: email und name (aus dem Office eingetragen), angelegt_von, entfernt_am (Zugang entfernt, die
--    Zeile bleibt als Nachweis);
--  · hub_termine: Meilensteine aus dem Terminplan des Office, im Office «für den Bauherrn» ausgewählt;
--  · die Prüfungen der Mitgliedschaft lassen entfernte Zugänge nicht mehr durch;
--  · Bernried: mit dem Projekt 2401 des Office verbunden.

alter table public.projects add column if not exists office_project_id uuid;
create unique index if not exists projects_office_project_id_key on public.projects(office_project_id) where office_project_id is not null;
alter table public.projects add column if not exists bereiche jsonb not null
  default '{"plaene": true, "dokumente": true, "termine": true, "verlauf": true}'::jsonb;
alter table public.projects add column if not exists status text not null default 'aktiv';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'projects_status_check') then
    alter table public.projects add constraint projects_status_check check (status in ('aktiv', 'archiviert'));
  end if;
end $$;

alter table public.project_members add column if not exists email text;
alter table public.project_members add column if not exists name text;
alter table public.project_members add column if not exists angelegt_von text;
alter table public.project_members add column if not exists entfernt_am timestamptz;

create table if not exists public.hub_termine (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  office_vorgang_id text not null check (char_length(office_vorgang_id) between 1 and 120),
  titel text not null check (char_length(btrim(titel)) between 1 and 200),
  datum date not null,
  hinweis text not null default '' check (char_length(hinweis) <= 500),
  sort_order integer not null default 0,
  updated_at timestamptz not null default now(),
  unique (project_id, office_vorgang_id)
);
alter table public.hub_termine enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'hub_termine' and policyname = 'members read hub termine') then
    create policy "members read hub termine" on public.hub_termine for select to authenticated using (private.is_project_member(project_id));
  end if;
end $$;
-- Geschrieben wird nur über hub-office (Service-Rolle).
revoke all on public.hub_termine from public, anon, authenticated;
grant select on public.hub_termine to authenticated;

-- Ein entfernter Zugang zählt nicht mehr.
create or replace function private.is_project_member(p_project_id uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.project_members m
                  where m.project_id = p_project_id and m.user_id = auth.uid() and m.entfernt_am is null);
$$;
create or replace function private.is_project_member_slug(p_slug text) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.projects p join public.project_members m on m.project_id = p.id
                  where p.slug = p_slug and m.user_id = auth.uid() and m.entfernt_am is null);
$$;
create or replace function private.is_project_editor(p_project_id uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.project_members m
                  where m.project_id = p_project_id and m.user_id = auth.uid() and m.role = 'editor' and m.entfernt_am is null);
$$;
create or replace function private.is_project_editor_slug(p_slug text) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.projects p join public.project_members m on m.project_id = p.id
                  where p.slug = p_slug and m.user_id = auth.uid() and m.role = 'editor' and m.entfernt_am is null);
$$;

-- Bernried ist das erste Projekt des gemeinsamen Hub (Projekt 2401 im Office).
update public.projects set office_project_id = 'b2e0adb4-c8ee-4ab6-9225-373582775664'
 where slug = 'bernried' and office_project_id is null;
