-- TBA Office · Projektbeginn, «Braucht Sie», Erkenntnisse für die Muster, Leitidee, Machbarkeit (22.12.2026, Claude;
-- Antwort von Edgar Martínez vom 22.12.2026, 11:22). Sieben neue Tabellen, sonst nichts: keine vorhandene Tabelle, Zeile
-- oder Policy ändert sich.
--
-- office_projekt_angaben        die Antworten vom Projektbeginn (Auftraggeber, Ort, Aufgabe, Kostenvorgabe …), je Projekt
--                               und Schlüssel eine; jederzeit änderbar, frühere Werte bleiben in `verlauf`.
-- office_projekt_fragen         Fragen, Hinweise und Termine eines Projekts für «Braucht Sie»; sie lassen sich beantworten,
--                               aufschieben oder als nicht nötig ablegen, und das Office beantwortet sie aus Unterlagen.
-- office_muster_erkenntnisse    was Projekte über die Muster lehren; ein Muster ändert sich nie von selbst, Admins entscheiden.
-- office_leitideen, office_leitidee_eintraege, office_leitidee_pruefungen
--                               die Leitidee eines Projekts, das Notizbuch dazu und die Antworten auf «Ist sie noch da?».
-- office_machbarkeiten          Machbarkeitsstudien (Grundstück, Festsetzungen mit Fundstelle, Varianten), mit Revision.
--
-- Lesen und schreiben: Projektteam, Projektleitung und Admins (private.office_projektdokument_zugang, wie bei den Listen).
-- Die Erkenntnisse lesen alle Mitglieder; entscheiden nur Admins.

create or replace function private.office_projekt_zugang(p_project uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select p_project is not null and (select private.office_is_member())
     and ((select private.office_leads_project(p_project)) or (select private.office_in_project_team(p_project)))
$$;
revoke all on function private.office_projekt_zugang(uuid) from public, anon;
grant execute on function private.office_projekt_zugang(uuid) to authenticated, service_role;

-- Wer und wann; Projekt und Ersteller bleiben, wie sie sind.
create or replace function private.office_zeile_beruehrt() returns trigger
language plpgsql set search_path to '' as $$
begin
  if new.created_by is distinct from old.created_by or new.created_at is distinct from old.created_at then
    new.created_by := old.created_by; new.created_at := old.created_at;
  end if;
  new.updated_at := now();
  new.updated_by := (select auth.uid());
  return new;
end $$;
revoke all on function private.office_zeile_beruehrt() from public, anon, authenticated;

-- ---------- Angaben ----------
create table public.office_projekt_angaben (
  project_id uuid not null references public.office_projects(id) on delete cascade,
  schluessel text not null check (schluessel ~ '^[a-z][a-z0-9_]{1,40}$'),
  wert jsonb not null check (octet_length(wert::text) <= 12000),
  stand text not null default 'angegeben' check (stand in ('offen','angenommen','angegeben','belegt')),
  quelle text not null default 'person' check (quelle in ('person','abgeleitet','dokument','wissen','muster')),
  fundstelle text check (fundstelle is null or char_length(fundstelle) <= 400),
  verlauf jsonb not null default '[]'::jsonb check (jsonb_typeof(verlauf) = 'array'),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (project_id, schluessel)
);
-- Der alte Wert wandert in den Verlauf (die letzten 20).
create or replace function private.office_projekt_angaben_verlauf() returns trigger
language plpgsql set search_path to '' as $$
begin
  if new.wert is distinct from old.wert or new.stand is distinct from old.stand then
    new.verlauf := (select coalesce(jsonb_agg(x order by i), '[]'::jsonb) from (
      select x, i from jsonb_array_elements(old.verlauf || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
        'wert', old.wert, 'stand', old.stand, 'quelle', old.quelle, 'fundstelle', old.fundstelle, 'wer', old.updated_by, 'am', old.updated_at))))
        with ordinality as t(x, i) order by i desc limit 20) letzte);
  else new.verlauf := old.verlauf;
  end if;
  return new;
end $$;
revoke all on function private.office_projekt_angaben_verlauf() from public, anon, authenticated;
create trigger office_projekt_angaben_1_verlauf before update on public.office_projekt_angaben
  for each row execute function private.office_projekt_angaben_verlauf();
create trigger office_projekt_angaben_2_beruehrt before update on public.office_projekt_angaben
  for each row execute function private.office_zeile_beruehrt();

-- ---------- Fragen und Hinweise ----------
create table public.office_projekt_fragen (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.office_projects(id) on delete cascade,
  schluessel text not null check (char_length(schluessel) between 3 and 160),
  art text not null check (art in ('frage','hinweis','termin','abweichung')),
  titel text not null check (char_length(btrim(titel)) between 1 and 240),
  text text not null default '' check (char_length(text) <= 1600),
  warum text not null default '' check (char_length(warum) <= 800),
  gewicht smallint not null default 50 check (gewicht between 0 and 100),
  bezug jsonb not null default '{}'::jsonb check (jsonb_typeof(bezug) = 'object' and octet_length(bezug::text) <= 12000),
  faellig date,
  status text not null default 'offen' check (status in ('offen','beantwortet','nicht_noetig','spaeter','erledigt')),
  antwort text check (antwort is null or char_length(antwort) <= 4000),
  antwort_quelle text check (antwort_quelle is null or antwort_quelle in ('person','dokument','wissen','system')),
  belege jsonb not null default '[]'::jsonb check (jsonb_typeof(belege) = 'array' and octet_length(belege::text) <= 12000),
  spaeter_bis date,
  geprueft_am timestamptz,
  quelle text not null default 'system' check (quelle in ('system','ki','person')),
  beantwortet_von uuid references auth.users(id) on delete set null,
  beantwortet_am timestamptz,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (project_id, schluessel)
);
create index office_projekt_fragen_offen_idx on public.office_projekt_fragen (project_id, status, gewicht desc);
create trigger office_projekt_fragen_beruehrt before update on public.office_projekt_fragen
  for each row execute function private.office_zeile_beruehrt();

-- ---------- Erkenntnisse für die Muster ----------
create table public.office_muster_erkenntnisse (
  id uuid primary key default gen_random_uuid(),
  schluessel text not null unique check (char_length(schluessel) between 3 and 200),
  muster text not null check (muster in ('terminplan','planner','kosten','listen','projektbeginn','sonstiges')),
  phase text check (phase is null or phase ~ '^LPH[1-9]$'),
  bezug text check (bezug is null or char_length(bezug) <= 120),
  titel text not null check (char_length(btrim(titel)) between 3 and 240),
  befund text not null check (char_length(btrim(befund)) between 3 and 2400),
  vorschlag text check (vorschlag is null or char_length(vorschlag) <= 1600),
  project_id uuid references public.office_projects(id) on delete set null,
  quelle text not null default 'person' check (quelle in ('ki','system','person')),
  fundstelle text check (fundstelle is null or char_length(fundstelle) <= 400),
  status text not null default 'offen' check (status in ('offen','spaeter','uebernommen','verworfen')),
  notiz text check (notiz is null or char_length(notiz) <= 1600),
  entschieden_von uuid references auth.users(id) on delete set null,
  entschieden_am timestamptz,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
create index office_muster_erkenntnisse_muster_idx on public.office_muster_erkenntnisse (muster, phase, status);
create trigger office_muster_erkenntnisse_beruehrt before update on public.office_muster_erkenntnisse
  for each row execute function private.office_zeile_beruehrt();

-- ---------- Leitidee ----------
create table public.office_leitideen (
  project_id uuid primary key references public.office_projects(id) on delete cascade,
  satz text not null default '' check (char_length(satz) <= 600),
  saetze jsonb not null default '[]'::jsonb check (jsonb_typeof(saetze) = 'array' and jsonb_array_length(saetze) <= 7 and octet_length(saetze::text) <= 8000),
  verlauf jsonb not null default '[]'::jsonb check (jsonb_typeof(verlauf) = 'array'),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
create or replace function private.office_leitideen_verlauf() returns trigger
language plpgsql set search_path to '' as $$
begin
  if new.satz is distinct from old.satz or new.saetze is distinct from old.saetze then
    new.verlauf := (select coalesce(jsonb_agg(x order by i), '[]'::jsonb) from (
      select x, i from jsonb_array_elements(old.verlauf || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
        'satz', old.satz, 'saetze', old.saetze, 'wer', old.updated_by, 'am', old.updated_at)))) with ordinality as t(x, i) order by i desc limit 20) letzte);
  else new.verlauf := old.verlauf;
  end if;
  return new;
end $$;
revoke all on function private.office_leitideen_verlauf() from public, anon, authenticated;
create trigger office_leitideen_1_verlauf before update on public.office_leitideen
  for each row execute function private.office_leitideen_verlauf();
create trigger office_leitideen_2_beruehrt before update on public.office_leitideen
  for each row execute function private.office_zeile_beruehrt();

create table public.office_leitidee_eintraege (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.office_projects(id) on delete cascade,
  art text not null check (art in ('notiz','bild','skizze','referenz','theorie','modell')),
  titel text not null default '' check (char_length(titel) <= 240),
  text text not null default '' check (char_length(text) <= 8000),
  quelle text check (quelle is null or char_length(quelle) <= 400),
  url text check (url is null or (char_length(url) <= 1000 and url ~* '^https?://')),
  file_id uuid references public.minds_work_files(id) on delete set null,
  satz_ids text[] not null default '{}',
  sort_order integer not null default 0,
  archiviert boolean not null default false,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
create index office_leitidee_eintraege_projekt_idx on public.office_leitidee_eintraege (project_id, archiviert, sort_order);
create index office_leitidee_eintraege_datei_idx on public.office_leitidee_eintraege (file_id) where file_id is not null;
create trigger office_leitidee_eintraege_beruehrt before update on public.office_leitidee_eintraege
  for each row execute function private.office_zeile_beruehrt();

create table public.office_leitidee_pruefungen (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.office_projects(id) on delete cascade,
  anlass text not null check (char_length(btrim(anlass)) between 1 and 240),
  bezug jsonb not null default '{}'::jsonb check (jsonb_typeof(bezug) = 'object' and octet_length(bezug::text) <= 4000),
  antworten jsonb not null check (jsonb_typeof(antworten) = 'array' and octet_length(antworten::text) <= 12000),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index office_leitidee_pruefungen_projekt_idx on public.office_leitidee_pruefungen (project_id, created_at desc);

-- ---------- Machbarkeit ----------
create table public.office_machbarkeiten (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.office_projects(id) on delete cascade,
  titel text not null check (char_length(btrim(titel)) between 1 and 200),
  state jsonb not null default '{}'::jsonb check (jsonb_typeof(state) = 'object' and octet_length(state::text) <= 3000000),
  server_revision bigint not null default 1 check (server_revision > 0),
  archiviert boolean not null default false,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
create index office_machbarkeiten_projekt_idx on public.office_machbarkeiten (project_id, archiviert, updated_at desc);
create or replace function private.office_machbarkeiten_revision() returns trigger
language plpgsql set search_path to '' as $$
begin
  if new.project_id is distinct from old.project_id then raise exception 'machbarkeit_projekt_fest' using errcode = '23514'; end if;
  new.server_revision := old.server_revision + 1;
  return new;
end $$;
revoke all on function private.office_machbarkeiten_revision() from public, anon, authenticated;
create trigger office_machbarkeiten_1_revision before update on public.office_machbarkeiten
  for each row execute function private.office_machbarkeiten_revision();
create trigger office_machbarkeiten_2_beruehrt before update on public.office_machbarkeiten
  for each row execute function private.office_zeile_beruehrt();

-- ---------- Rechte ----------
do $rechte$
declare t text;
begin
  foreach t in array array['office_projekt_angaben','office_projekt_fragen','office_leitideen','office_leitidee_eintraege','office_leitidee_pruefungen','office_machbarkeiten'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update on public.%I to authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
    execute format('create policy %I on public.%I for select to authenticated using ((select private.office_projekt_zugang(project_id)))', t||'_lesen', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (created_by = (select auth.uid()) and (select private.office_projekt_zugang(project_id)) and exists (select 1 from public.office_projects p where p.id = project_id and p.status = ''aktiv''))', t||'_anlegen', t);
    execute format('create policy %I on public.%I for update to authenticated using ((select private.office_projekt_zugang(project_id))) with check ((select private.office_projekt_zugang(project_id)))', t||'_aendern', t);
  end loop;
end $rechte$;
-- Antworten auf «Ist sie noch da?» bleiben, wie sie gegeben wurden.
revoke update on public.office_leitidee_pruefungen from authenticated;
-- Was jemand selbst angelegt hat, darf er wieder entfernen («Rückgängig» gleich nach dem Anlegen).
grant delete on public.office_leitidee_eintraege, public.office_machbarkeiten to authenticated;
create policy office_leitidee_eintraege_entfernen on public.office_leitidee_eintraege for delete to authenticated
  using (created_by = (select auth.uid()) and (select private.office_projekt_zugang(project_id)));
create policy office_machbarkeiten_entfernen on public.office_machbarkeiten for delete to authenticated
  using (created_by = (select auth.uid()) and (select private.office_projekt_zugang(project_id)));

alter table public.office_muster_erkenntnisse enable row level security;
revoke all on public.office_muster_erkenntnisse from public, anon, authenticated;
grant select, insert, update on public.office_muster_erkenntnisse to authenticated;
grant select, insert, update, delete on public.office_muster_erkenntnisse to service_role;
create policy office_muster_erkenntnisse_lesen on public.office_muster_erkenntnisse for select to authenticated
  using ((select private.office_is_member()));
create policy office_muster_erkenntnisse_anlegen on public.office_muster_erkenntnisse for insert to authenticated
  with check (created_by = (select auth.uid()) and (select private.office_is_member()) and status = 'offen'
    and (project_id is null or (select private.office_projekt_zugang(project_id))));
create policy office_muster_erkenntnisse_entscheiden on public.office_muster_erkenntnisse for update to authenticated
  using ((select private.office_is_admin())) with check ((select private.office_is_admin()));
