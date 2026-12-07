-- TBA Office · Kosten (07.12.2026, Claude; Gari, 07.12.2026, zu «Página «Kosten» en vez de «KI-Nutzung» … con los
-- costos del mes: Supabase, OpenAI y Apple Developer (99 $/año, renovación el 26.10.2027)»: «también constrúyelo …
-- la verdad no sé qué más entra, quiero suponer que solo eso. Si notas algo más me dices»).
-- Die feste Seite der Kosten: was das Büro für das Office regelmäßig zahlt, je Posten mit Betrag, Rhythmus (Monat oder
-- Jahr) und der nächsten Zahlung. OpenAI ist kein fester Posten: die Seite liest oder schätzt den Monat selbst
-- (office_ki_nutzung, office-ki-kosten). Nur Administratoren lesen und schreiben; nichts wird gelöscht, ein Posten, der
-- wegfällt, wird ausgeschaltet (aktiv = false). Beträge in US-Dollar, wie Supabase, OpenAI und Apple sie nennen.
-- Vorbelegt mit dem, was heute gilt: Supabase-Organisation im Plan Pro (25 $ im Monat, darin 10 $ Rechenguthaben), zwei
-- laufende Projekte mit je einer Micro-Instanz (TBA Office, Projekt-Hub: 20 $, abzüglich der 10 $ aus dem Plan) und das
-- Apple Developer Program (99 $ im Jahr, Verlängerung am 26.10.2027).

create table public.office_kosten_posten (
  id uuid primary key default gen_random_uuid(),
  anbieter text not null check (char_length(btrim(anbieter)) between 1 and 80),
  bezeichnung text not null default '' check (char_length(bezeichnung) <= 200),
  betrag_usd numeric(12,2) not null check (betrag_usd >= 0 and betrag_usd <= 1000000),
  rhythmus text not null check (rhythmus in ('monat', 'jahr')),
  naechste_zahlung date,
  notiz text not null default '' check (char_length(notiz) <= 500),
  reihenfolge integer not null default 100 check (reihenfolge between 0 and 10000),
  aktiv boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users(id) on delete set null
);
create index office_kosten_posten_updated_by_idx on public.office_kosten_posten(updated_by);
comment on table public.office_kosten_posten is
  'Feste Kosten des Office (Supabase, Apple Developer …) je Posten; nur Administratoren. OpenAI rechnet die Seite selbst.';

-- Wer zuletzt geändert hat und wann, setzt die Datenbank.
create function private.office_kosten_posten_stand() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  new.updated_at := now();
  new.updated_by := (select auth.uid());
  if tg_op = 'UPDATE' then
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;
revoke all on function private.office_kosten_posten_stand() from public, anon, authenticated;
create trigger office_kosten_posten_stand before insert or update on public.office_kosten_posten
  for each row execute function private.office_kosten_posten_stand();

alter table public.office_kosten_posten enable row level security;
create policy office_kosten_posten_lesen on public.office_kosten_posten
  for select to authenticated using ((select private.office_is_admin()));
create policy office_kosten_posten_anlegen on public.office_kosten_posten
  for insert to authenticated with check ((select private.office_is_admin()));
create policy office_kosten_posten_aendern on public.office_kosten_posten
  for update to authenticated using ((select private.office_is_admin())) with check ((select private.office_is_admin()));
revoke all on public.office_kosten_posten from public, anon, authenticated;
grant select, insert, update on public.office_kosten_posten to authenticated;

insert into public.office_kosten_posten (anbieter, bezeichnung, betrag_usd, rhythmus, naechste_zahlung, notiz, reihenfolge) values
  ('Supabase', 'Plan Pro der Organisation (Datenbank, Funktionen, Dateien, Anmeldung)', 25, 'monat', null,
   'Enthält 10 $ Rechenguthaben im Monat. Was über die Kontingente des Plans hinausgeht, kommt dazu.', 10),
  ('Supabase', 'Rechenleistung: TBA Office und Projekt-Hub, je eine Micro-Instanz (2 × 10 $, abzüglich 10 $ aus dem Plan)', 10, 'monat', null,
   'Ein pausiertes Projekt kostet nichts.', 20),
  ('Apple', 'Apple Developer Program (Window-App auf dem iPhone, Mitteilungen aufs iPhone)', 99, 'jahr', '2027-10-26',
   'Verlängerung jährlich.', 30);
