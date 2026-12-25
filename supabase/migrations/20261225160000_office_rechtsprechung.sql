-- TBA Office · Urteile zu einem Artikel (25.12.2026, Claude, auf Wunsch von Edgar Martínez). Was die amtlichen Datenbanken auf eine Suche geantwortet
-- haben, bleibt einige Tage liegen, damit dieselbe Frage sie nur einmal erreicht. Ohne Person und Projekt; nach neunzig Tagen räumt die Funktion
-- office-rechtsprechung es weg. Lesen und schreiben kann nur der Dienst. Nur Neues.
begin;

create table public.office_rechtsprechung (
  schluessel text primary key check (char_length(schluessel) between 3 and 300),
  antwort jsonb not null check (jsonb_typeof(antwort) = 'object' and octet_length(antwort::text) <= 200000),
  am timestamptz not null default now()
);
create index office_rechtsprechung_am_idx on public.office_rechtsprechung (am);
alter table public.office_rechtsprechung enable row level security;
revoke all on public.office_rechtsprechung from public, anon, authenticated;
grant select, insert, update, delete on public.office_rechtsprechung to service_role;
comment on table public.office_rechtsprechung is 'Zwischenablage der Funktion office-rechtsprechung: Antworten amtlicher Datenbanken auf eine Suche nach Urteilen, höchstens neunzig Tage. Keine Person, kein Projekt.';

commit;
