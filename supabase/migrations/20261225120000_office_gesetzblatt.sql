-- TBA Office · Bundesgesetzblatt (25.12.2026, Claude). Ein Bundesgesetz kündigt seine Änderung nur dort an. Die Funktion office-vorschriften
-- liest jede Nacht weiter, wo sie aufgehört hat, und hält fest, welche Nummer eines der Gesetze ändert, nach denen das Büro plant. Bei einer
-- Änderung, die der Bundesrat schon gebilligt hat, kennt das Office damit am Tag nach der Verkündung auch den Tag, ab dem sie gilt.
-- Titel, Datum und Nummer sind amtlich (§ 5 Abs. 1 UrhG). Lesen darf jedes Mitglied, schreiben nur der Dienst. Nur Neues.
begin;

create table public.office_gesetzblatt (
  jahr smallint not null check (jahr between 2023 and 2100),
  nr integer not null check (nr between 1 and 9999),
  titel text not null check (char_length(titel) between 2 and 1200),
  -- Tag der Verkündung
  am date not null,
  ausgefertigt_am date,
  -- Die Gesetze, die sie ändert, mit ihrer Nummer im Fundstellennachweis des Bundes, und welche davon unsere sind (office_vorschriften.id)
  fna text[] not null default '{}',
  betrifft text[] not null default '{}',
  url text not null check (url ~ '^https://www\.recht\.bund\.de/bgbl/1/[0-9]{4}/[0-9]+/'),
  gelesen_am timestamptz not null default now(),
  -- Nur bei der jeweils letzten Nummer: Bis dahin kam nach ihr nichts.
  geprueft_am timestamptz,
  primary key (jahr, nr)
);
create index office_gesetzblatt_betrifft_idx on public.office_gesetzblatt (am desc) where betrifft <> '{}';

alter table public.office_gesetzblatt enable row level security;
revoke all on public.office_gesetzblatt from public, anon, authenticated;
grant select on public.office_gesetzblatt to authenticated;
grant select, insert, update on public.office_gesetzblatt to service_role;
create policy office_gesetzblatt_lesen on public.office_gesetzblatt for select to authenticated using ((select private.office_is_member()));
comment on table public.office_gesetzblatt is 'Bundesgesetzblatt Teil I, Nummer für Nummer mitgelesen: welche Nummer eine unserer Vorschriften ändert.';

-- Hier beginnt das Lesen: die letzte Nummer vor Weihnachten 2026.
insert into public.office_gesetzblatt (jahr, nr, titel, am, ausgefertigt_am, fna, url) values
  (2026, 426, 'Gesetz für einen planbaren, kosteneffizienten, netzverträglichen und marktorientierten Ausbau der erneuerbaren Energien im Stromsektor', '2026-12-23', '2026-12-21',
   array['754-27', '752-6', '752-6-20', '752-10', '754-27-4', '754-27-10', '754-29', '754-32'], 'https://www.recht.bund.de/bgbl/1/2026/426/VO.html');

-- Beim Bund steht in angekuendigt jetzt, was verkündet ist: [{titel, vom, am, fundstelle, url, da}]; da: der Wortlaut hier enthält es schon.
-- ohne_halt: Sätze aus vorschriften-themen.js, deren Stelle im geltenden Wortlaut nicht mehr steht: [{thema, stelle, satz}]. Leer ist gut.
alter table public.office_vorschriften add column ohne_halt jsonb not null default '[]'::jsonb check (jsonb_typeof(ohne_halt) = 'array');

commit;
