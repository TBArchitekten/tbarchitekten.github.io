-- TBA Office · Pages im Office (17.12.2026, Claude; Gari, 17.12.2026: «hazlo como tú propones» zum Konzept «eine Tür»
-- und «Adelante con pages»). Die Inhalte von Pages liegen einmal im Office: Dateien sind Dateien des Desktops
-- (minds_work_files, Speicher minds-work); diese Tabellen sagen, was davon auf der Seite steht und für wen.
-- Bauherrschaft und Fachplanung haben keine Konten im Office: sie lesen nur Veröffentlichtes über die Funktion pages-tuer.
-- Vorschaubilder (vorschau_pfad) liegen im selben Speicher neben den Dateien, ohne eigene Zeile im Desktop.
-- Lesen: Projektteam und Projektleitung; ändern: Projektleitung und Admin. Kosten gehören nicht hierher (Gari, 17.12.2026).

-- Stand und Bearbeiter setzt die Datenbank (gilt für alle Tabellen unten).
create function private.office_pages_stand() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  new.updated_at := now();
  new.updated_by := coalesce((select auth.uid()), new.updated_by);
  if tg_op = 'UPDATE' then
    new.created_at := old.created_at;
    new.project_id := old.project_id;
  end if;
  return new;
end;
$$;
revoke all on function private.office_pages_stand() from public, anon, authenticated;

-- Die Seite eines Projekts.
create table public.office_pages_seiten (
  project_id uuid primary key references public.office_projects(id) on delete cascade,
  titel text not null check (char_length(btrim(titel)) between 1 and 160),
  ort text check (ort is null or char_length(ort) <= 160),
  phase text check (phase is null or char_length(phase) <= 80),
  titelbild_datei_id uuid references public.minds_work_files(id) on delete set null,
  hub_slug text unique check (hub_slug is null or hub_slug ~ '^[a-z0-9][a-z0-9-]{1,60}$'),
  bereiche jsonb not null default '{"plaene":true,"modell":false,"termine":true,"verlauf":true,"dokumente":true,"bilder":true,"kontakt":true}'::jsonb
    check (jsonb_typeof(bereiche) = 'object'),
  kontakt jsonb not null default '{}'::jsonb check (jsonb_typeof(kontakt) = 'object'),
  terminplan_id uuid references public.office_terminplan_instances(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users(id) on delete set null
);
comment on table public.office_pages_seiten is 'Pages: die Seite eines Projekts (Titel, Titelbild, Bereiche, Kontakt, gezeigter Terminplan).';

-- Planstände (= Ausgaben): Präsentation, Vorabzug (VA01 …) oder Freigabe (Index a, b …).
create table public.office_pages_staende (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.office_projects(id) on delete cascade,
  titel text not null check (char_length(btrim(titel)) between 1 and 160),
  art text not null default 'praesentation' check (art in ('praesentation', 'vorabzug', 'freigabe')),
  datum date,
  phase text check (phase is null or char_length(phase) <= 80),
  notiz text check (notiz is null or char_length(notiz) <= 2000),
  fuer_bauherr boolean not null default true,
  fuer_fachplanung boolean not null default true,
  veroeffentlicht boolean not null default false,
  sortierung integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users(id) on delete set null
);
create index office_pages_staende_projekt_idx on public.office_pages_staende(project_id, datum desc);

-- Ein Plan mit seiner Identität; seine Fassungen stehen in office_pages_plan_indizes.
create table public.office_pages_plaene (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.office_projects(id) on delete cascade,
  nummer text check (nummer is null or char_length(nummer) <= 60),
  titel text not null check (char_length(btrim(titel)) between 1 and 160),
  gruppe text not null default 'sonstige'
    check (gruppe in ('lage', 'grundrisse', 'ansichten', 'schnitte', 'details', 'nachweise', 'konzept', 'sonstige')),
  massstab text check (massstab is null or char_length(massstab) <= 20),
  sortierung integer not null default 0,
  planliste_zeile_id uuid references public.office_projektdokument_zeilen(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users(id) on delete set null
);
create index office_pages_plaene_projekt_idx on public.office_pages_plaene(project_id, sortierung);
create index office_pages_plaene_zeile_idx on public.office_pages_plaene(planliste_zeile_id);

-- Eine Fassung eines Plans in einem Planstand (Index leer bei Präsentationen, VA01 bei Vorabzügen, a/b bei Freigaben).
create table public.office_pages_plan_indizes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.office_projects(id) on delete cascade,
  plan_id uuid not null references public.office_pages_plaene(id) on delete cascade,
  stand_id uuid not null references public.office_pages_staende(id) on delete cascade,
  index_bez text not null default '' check (char_length(index_bez) <= 12),
  datei_id uuid not null references public.minds_work_files(id) on delete restrict,
  vorschau_pfad text check (vorschau_pfad is null or char_length(vorschau_pfad) <= 500),
  aenderung text check (aenderung is null or char_length(aenderung) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users(id) on delete set null,
  unique (plan_id, stand_id)
);
create index office_pages_plan_indizes_projekt_idx on public.office_pages_plan_indizes(project_id);
create index office_pages_plan_indizes_stand_idx on public.office_pages_plan_indizes(stand_id);
create index office_pages_plan_indizes_datei_idx on public.office_pages_plan_indizes(datei_id);

-- Bilder, Filme, Dokumente und Modelle (IFC) der Seite.
create table public.office_pages_medien (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.office_projects(id) on delete cascade,
  art text not null check (art in ('bild', 'video', 'dokument', 'modell')),
  album text check (album is null or char_length(album) <= 80),
  titel text not null check (char_length(btrim(titel)) between 1 and 200),
  beschreibung text check (beschreibung is null or char_length(beschreibung) <= 2000),
  datei_id uuid not null references public.minds_work_files(id) on delete restrict,
  vorschau_pfad text check (vorschau_pfad is null or char_length(vorschau_pfad) <= 500),
  datum date,
  stand_id uuid references public.office_pages_staende(id) on delete set null,
  fuer_bauherr boolean not null default true,
  fuer_fachplanung boolean not null default true,
  veroeffentlicht boolean not null default false,
  sortierung integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users(id) on delete set null
);
create index office_pages_medien_projekt_idx on public.office_pages_medien(project_id, art, sortierung);
create index office_pages_medien_datei_idx on public.office_pages_medien(datei_id);
create index office_pages_medien_stand_idx on public.office_pages_medien(stand_id);

-- Einträge des Verlaufs.
create table public.office_pages_verlauf (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.office_projects(id) on delete cascade,
  datum date not null,
  art text not null default 'sonstiges'
    check (art in ('planstand', 'termin', 'entscheidung', 'besuch', 'meilenstein', 'sonstiges')),
  titel text not null check (char_length(btrim(titel)) between 1 and 200),
  text text check (text is null or char_length(text) <= 4000),
  stand_id uuid references public.office_pages_staende(id) on delete set null,
  medien uuid[] not null default '{}' check (cardinality(medien) <= 50),
  fuer_bauherr boolean not null default true,
  fuer_fachplanung boolean not null default true,
  veroeffentlicht boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users(id) on delete set null
);
create index office_pages_verlauf_projekt_idx on public.office_pages_verlauf(project_id, datum desc);
create index office_pages_verlauf_stand_idx on public.office_pages_verlauf(stand_id);

-- Zugangsnachweis: wer hat was geöffnet oder geladen. Schreibt nur die Funktion pages-tuer.
create table public.office_pages_zugriffe (
  id bigint generated always as identity primary key,
  project_id uuid not null references public.office_projects(id) on delete cascade,
  konto text not null check (konto in ('pages', 'office')),
  wer text not null check (char_length(wer) between 1 and 200),
  objekt_art text not null check (objekt_art in ('seite', 'plan', 'medium')),
  objekt_id uuid,
  aktion text not null check (aktion in ('besuch', 'oeffnen', 'laden')),
  am timestamptz not null default now()
);
create index office_pages_zugriffe_projekt_idx on public.office_pages_zugriffe(project_id, am desc);

-- Projekt, Planstand und Plan einer Fassung müssen zusammenpassen.
create function private.office_pages_index_pruefen() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  select p.project_id into new.project_id from public.office_pages_plaene p where p.id = new.plan_id;
  if not exists (select 1 from public.office_pages_staende s where s.id = new.stand_id and s.project_id = new.project_id) then
    raise exception 'office_pages_stand_anderes_projekt' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function private.office_pages_index_pruefen() from public, anon, authenticated;

create trigger office_pages_seiten_stand before insert or update on public.office_pages_seiten
  for each row execute function private.office_pages_stand();
create trigger office_pages_staende_stand before insert or update on public.office_pages_staende
  for each row execute function private.office_pages_stand();
create trigger office_pages_plaene_stand before insert or update on public.office_pages_plaene
  for each row execute function private.office_pages_stand();
create trigger office_pages_plan_indizes_pruefen before insert or update on public.office_pages_plan_indizes
  for each row execute function private.office_pages_index_pruefen();
create trigger office_pages_plan_indizes_stand before insert or update on public.office_pages_plan_indizes
  for each row execute function private.office_pages_stand();
create trigger office_pages_medien_stand before insert or update on public.office_pages_medien
  for each row execute function private.office_pages_stand();
create trigger office_pages_verlauf_stand before insert or update on public.office_pages_verlauf
  for each row execute function private.office_pages_stand();

-- Rechte: lesen das Projektteam und die Projektleitung, ändern die Projektleitung und Admins.
do $rls$
declare t text;
begin
  foreach t in array array['office_pages_seiten', 'office_pages_staende', 'office_pages_plaene',
                           'office_pages_plan_indizes', 'office_pages_medien', 'office_pages_verlauf'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format($p$create policy %I on public.%I for select to authenticated
      using ((select private.office_project_team_has_access(project_id)) or (select private.office_leads_project(project_id)))$p$,
      t || '_lesen', t);
    execute format($p$create policy %I on public.%I for insert to authenticated
      with check ((select private.office_leads_project(project_id)))$p$, t || '_anlegen', t);
    execute format($p$create policy %I on public.%I for update to authenticated
      using ((select private.office_leads_project(project_id))) with check ((select private.office_leads_project(project_id)))$p$,
      t || '_aendern', t);
    execute format($p$create policy %I on public.%I for delete to authenticated
      using ((select private.office_leads_project(project_id)))$p$, t || '_loeschen', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end
$rls$;

alter table public.office_pages_zugriffe enable row level security;
create policy office_pages_zugriffe_lesen on public.office_pages_zugriffe
  for select to authenticated using ((select private.office_leads_project(project_id)));
revoke all on public.office_pages_zugriffe from public, anon, authenticated;
grant select on public.office_pages_zugriffe to authenticated;

-- Einmalige Schlüssel zum Einspielen von Dateien (pages-import): nur der Hash liegt hier, mit Ablauf und Projekten.
-- Keine Richtlinie: nur die Funktion (Service-Rolle) liest die Tabelle.
create table public.office_pages_import_schluessel (
  schluessel_hash text primary key check (schluessel_hash ~ '^[0-9a-f]{64}$'),
  besitzer uuid not null references auth.users(id) on delete cascade,
  projekte uuid[] not null check (cardinality(projekte) between 1 and 10),
  gueltig_bis timestamptz not null,
  angelegt_am timestamptz not null default now()
);
alter table public.office_pages_import_schluessel enable row level security;
revoke all on public.office_pages_import_schluessel from public, anon, authenticated;
