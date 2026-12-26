-- TBA Office · Das Baurecht eines Hauses, durchgegangen (26.12.2026, Claude; Edgar Martínez vom 26.12.2026, 19:57: «cuando entro a Baurecht, este ya pasó por
-- el trabajo de Office que nos dice lo que sabe que es relevante para ese proyecto o lo que le falta saber»). Zwei neue Tabellen, sonst nichts: keine
-- vorhandene Tabelle, Zeile oder Policy ändert sich.
--
-- office_baurecht               je Projekt, Haus und Paket (Rettungswege, Verfahren …) das letzte Ergebnis: jede Regel einmal eingeordnet, mit Beleg. spur sagt,
--                               womit es entstanden ist (Haus, Regeln und Gesetz, Unterlagen); stimmt sie nicht mehr, liest das Office das Paket neu.
-- office_baurecht_entscheide    was das Team dazu sagt: erledigt, trifft nicht zu, wieder offen. Es hängt an der Regel, nicht am Ergebnis, und überlebt deshalb
--                               jedes neue Lesen. bei: wie der Punkt stand, als jemand entschied; widerspricht er später, ist er wieder offen.
--
-- Lesen und schreiben: Projektteam, Projektleitung und Admins (private.office_projekt_zugang, wie bei den Angaben zum Projekt); im Hintergrund der Dienst.

create table public.office_baurecht (
  project_id uuid not null references public.office_projects(id) on delete cascade,
  haus text not null default '' check (char_length(haus) <= 80),
  paket text not null check (paket ~ '^[a-z]{3,20}(-[2-9])?$'),
  spur text not null default '' check (char_length(spur) <= 80),
  ergebnis jsonb not null default '{}'::jsonb check (jsonb_typeof(ergebnis) = 'object' and octet_length(ergebnis::text) <= 130000),
  version text not null default '' check (char_length(version) <= 40),
  fehler text check (fehler is null or char_length(fehler) <= 200),
  versuche smallint not null default 0 check (versuche between 0 and 999),
  geprueft_am timestamptz,
  laeuft_seit timestamptz,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (project_id, haus, paket)
);
create trigger office_baurecht_beruehrt before update on public.office_baurecht
  for each row execute function private.office_zeile_beruehrt();

create table public.office_baurecht_entscheide (
  project_id uuid not null references public.office_projects(id) on delete cascade,
  haus text not null default '' check (char_length(haus) <= 80),
  regel text not null check (char_length(regel) between 5 and 160),
  stand text not null check (stand in ('erledigt','nicht','offen')),
  bei text not null default '' check (bei in ('','eingehalten','widerspricht','offen','beachten','fraglich')),
  notiz text check (notiz is null or char_length(notiz) <= 600),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (project_id, haus, regel)
);
create trigger office_baurecht_entscheide_beruehrt before update on public.office_baurecht_entscheide
  for each row execute function private.office_zeile_beruehrt();

alter table public.office_baurecht enable row level security;
alter table public.office_baurecht_entscheide enable row level security;
revoke all on public.office_baurecht, public.office_baurecht_entscheide from public, anon, authenticated;
grant select, insert, update on public.office_baurecht, public.office_baurecht_entscheide to authenticated;
grant select, insert, update, delete on public.office_baurecht, public.office_baurecht_entscheide to service_role;

create policy office_baurecht_lesen on public.office_baurecht for select to authenticated
  using ((select private.office_projekt_zugang(project_id)));
create policy office_baurecht_anlegen on public.office_baurecht for insert to authenticated
  with check (created_by = (select auth.uid()) and (select private.office_projekt_zugang(project_id))
    and exists (select 1 from public.office_projects p where p.id = project_id and p.status = 'aktiv'));
create policy office_baurecht_aendern on public.office_baurecht for update to authenticated
  using ((select private.office_projekt_zugang(project_id))) with check ((select private.office_projekt_zugang(project_id)));
create policy office_baurecht_entscheide_lesen on public.office_baurecht_entscheide for select to authenticated
  using ((select private.office_projekt_zugang(project_id)));
create policy office_baurecht_entscheide_anlegen on public.office_baurecht_entscheide for insert to authenticated
  with check (created_by = (select auth.uid()) and (select private.office_projekt_zugang(project_id))
    and exists (select 1 from public.office_projects p where p.id = project_id and p.status = 'aktiv'));
create policy office_baurecht_entscheide_aendern on public.office_baurecht_entscheide for update to authenticated
  using ((select private.office_projekt_zugang(project_id))) with check ((select private.office_projekt_zugang(project_id)));

comment on table public.office_baurecht is 'Baurecht eines Hauses: je Paket das letzte Ergebnis, mit der Spur, aus der es entstanden ist.';
comment on table public.office_baurecht_entscheide is 'Was das Team zu einer Regel des Baurechts entschieden hat; hängt an der Regel und überlebt jedes neue Lesen.';
