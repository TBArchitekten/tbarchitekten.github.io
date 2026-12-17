-- TBA Office · Pages: Kosten und Links (17.12.2026, Claude; Gari, 17.12.2026, 13:17: «cambié de decisión, sí ponemos los
-- costos. Pero también, por ejemplo, si estoy trabajando en una Kostenberechnung en Office, quiero que se actualice en
-- Pages solo hasta que se apruebe»). Pages zeigt nie den Arbeitsstand: ein Kostenstand kommt erst auf die Seite, wenn er
-- freigegeben ist, als eingefrorene Fassung (Summen je Kostengruppe zum Zeitpunkt der Freigabe, dazu das PDF und, wenn er
-- aus dem Office stammt, der festgehaltene Stand in office_kosten_versions). Spätere Arbeit in der Kostenberechnung ändert
-- ihn nicht. Der Bereich «Kosten» ist je Projekt ausdrücklich einzuschalten; für die Fachplanung ist er aus.
-- Dazu Links der Seite (z. B. der 360°-Rundgang aus D5, Gari 17.12.2026: D5 gehört zu den Bildern).

alter table public.office_pages_seiten
  add column links jsonb not null default '[]'::jsonb check (jsonb_typeof(links) = 'array');
alter table public.office_pages_seiten alter column bereiche set default
  '{"plaene":true,"modell":false,"termine":true,"verlauf":true,"dokumente":true,"bilder":true,"kontakt":true,"kosten":false}'::jsonb;

create table public.office_pages_kosten (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.office_projects(id) on delete cascade,
  titel text not null check (char_length(btrim(titel)) between 1 and 200),
  stufe text not null check (stufe in ('kostenrahmen', 'kostenschaetzung', 'kostenberechnung', 'kostenanschlag', 'kostenfeststellung')),
  datum date,
  kosten_version_id uuid references public.office_kosten_versions(id) on delete set null,
  summen jsonb not null default '[]'::jsonb check (jsonb_typeof(summen) = 'array' and jsonb_array_length(summen) <= 40),
  gesamt_netto numeric(14, 2),
  gesamt_brutto numeric(14, 2),
  datei_id uuid references public.minds_work_files(id) on delete restrict,
  vorschau_pfad text check (vorschau_pfad is null or char_length(vorschau_pfad) <= 500),
  notiz text check (notiz is null or char_length(notiz) <= 2000),
  fuer_bauherr boolean not null default true,
  fuer_fachplanung boolean not null default false,
  veroeffentlicht boolean not null default false,
  freigegeben_am timestamptz,
  freigegeben_von uuid references auth.users(id) on delete set null,
  sortierung integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users(id) on delete set null
);
create index office_pages_kosten_projekt_idx on public.office_pages_kosten(project_id, datum desc);
create index office_pages_kosten_version_idx on public.office_pages_kosten(kosten_version_id);
create index office_pages_kosten_datei_idx on public.office_pages_kosten(datei_id);
create index office_pages_kosten_freigegeben_von_idx on public.office_pages_kosten(freigegeben_von);
create trigger office_pages_kosten_stand before insert or update on public.office_pages_kosten
  for each row execute function private.office_pages_stand();

alter table public.office_pages_kosten enable row level security;
create policy office_pages_kosten_lesen on public.office_pages_kosten for select to authenticated
  using ((select private.office_project_team_has_access(project_id)) or (select private.office_leads_project(project_id)));
create policy office_pages_kosten_anlegen on public.office_pages_kosten for insert to authenticated
  with check ((select private.office_leads_project(project_id)));
create policy office_pages_kosten_aendern on public.office_pages_kosten for update to authenticated
  using ((select private.office_leads_project(project_id))) with check ((select private.office_leads_project(project_id)));
create policy office_pages_kosten_loeschen on public.office_pages_kosten for delete to authenticated
  using ((select private.office_leads_project(project_id)));
revoke all on public.office_pages_kosten from public, anon, authenticated;
grant select, insert, update, delete on public.office_pages_kosten to authenticated;

-- Abrufe eines Kostenstands kommen als objekt_art 'medium' mit der Kennung des Kostenstands in den Zugangsnachweis.
