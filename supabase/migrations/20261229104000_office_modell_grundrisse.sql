-- Grundrisse aus dem Modell (Gari, 29.12.2026: das IFC auch mit Produktbibliothek und Mustermappe verbinden). Je abgelegtem Stand und Geschoss die Zeichnung, die die
-- Seite «Modell» aus den Körpern rechnet (modell-plan.js): Wände, Fenster, Türen, Stufen und Räume. Damit zeigt die Mustermappe den Belagsplan, ohne die IFC-Datei zu
-- laden. Geht die Datei, gehen ihre Grundrisse mit. Lesen und schreiben: Projektteam, Projektleitung und Admins. Nur Neues, keine Zeile wird berührt.
begin;

create table public.office_modell_grundrisse (
  datei_id uuid not null references public.minds_work_files(id) on delete cascade,
  nr smallint not null check (nr between 0 and 80),
  project_id uuid not null references public.office_projects(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  hoehe numeric(9,3) not null,
  -- Wann Archicad die Datei geschrieben hat
  stand date,
  -- Welche Fassung von modell-plan.js gezeichnet hat; eine neue zeichnet den jüngsten Stand noch einmal
  version text not null check (char_length(btrim(version)) between 1 and 40),
  -- {mass, dreh, r: Räume, w: Wände, f: Fenster, t: Türen, s: Stufen}, siehe modell-plan.js
  daten jsonb not null check (jsonb_typeof(daten) = 'object' and jsonb_typeof(daten->'r') is not distinct from 'array' and jsonb_typeof(daten->'w') is not distinct from 'array'
    and octet_length(daten::text) <= 1000000),
  created_at timestamptz not null default now(),
  primary key (datei_id, nr)
);
create index office_modell_grundrisse_projekt_idx on public.office_modell_grundrisse (project_id, created_at desc);

alter table public.office_modell_grundrisse enable row level security;
revoke all on public.office_modell_grundrisse from public, anon, authenticated, service_role;
grant select, insert, update on public.office_modell_grundrisse to authenticated;
grant select on public.office_modell_grundrisse to service_role;
create policy office_modell_grundrisse_lesen on public.office_modell_grundrisse for select to authenticated
  using ((select private.office_projekt_zugang(project_id)));
-- Eine Zeichnung gehört zu einer Datei desselben Projekts.
create policy office_modell_grundrisse_anlegen on public.office_modell_grundrisse for insert to authenticated
  with check ((select private.office_projekt_zugang(project_id))
    and exists (select 1 from public.minds_work_files f where f.id = datei_id and f.project_id = office_modell_grundrisse.project_id));
create policy office_modell_grundrisse_aendern on public.office_modell_grundrisse for update to authenticated
  using ((select private.office_projekt_zugang(project_id)))
  with check ((select private.office_projekt_zugang(project_id))
    and exists (select 1 from public.minds_work_files f where f.id = datei_id and f.project_id = office_modell_grundrisse.project_id));

commit;
