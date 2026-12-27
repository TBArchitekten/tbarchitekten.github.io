-- TBA Office · Gesetzblätter der Länder (27.12.2026, Claude). In zwölf Ländern hat das Office die Gesetze aus dem Gesetzblatt oder einer amtlichen Ausgabe
-- zusammengesetzt; ändert sich dort eines, sagt es nur das Gesetzblatt. Die Funktion office-vorschriften liest es in den Ländern, die es Maschinen erlauben, jede
-- Nacht weiter, wo sie aufgehört hat, und hält fest, welche Nummer eines unserer Gesetze ändert. Der Text des Blattes wird nicht abgelegt.
-- Lesen darf jedes Mitglied, schreiben nur der Dienst. Nur Neues.
begin;

create table public.office_landesblatt (
  land text not null check (land ~ '^[A-Z]{2}$'),
  jahr smallint not null check (jahr between 2023 and 2100),
  nr integer not null check (nr between 1 and 9999),
  -- Leer, wo ein Blatt mehrere Gesetze enthält oder sein Titel sich nicht lesen lässt
  titel text not null default '' check (char_length(titel) <= 1200),
  -- Tag der Verkündung
  am date not null,
  -- Welche unserer Vorschriften sie ändert (office_vorschriften.id)
  betrifft text[] not null default '{}',
  url text not null check (url ~ '^https://' and char_length(url) <= 600),
  gelesen_am timestamptz not null default now(),
  -- Nur bei der jeweils letzten Nummer eines Landes: Bis dahin kam nach ihr nichts.
  geprueft_am timestamptz,
  primary key (land, jahr, nr)
);
create index office_landesblatt_betrifft_idx on public.office_landesblatt (am desc) where betrifft <> '{}';

alter table public.office_landesblatt enable row level security;
revoke all on public.office_landesblatt from public, anon, authenticated, service_role;
grant select on public.office_landesblatt to authenticated;
grant select, insert, update on public.office_landesblatt to service_role;
create policy office_landesblatt_lesen on public.office_landesblatt for select to authenticated using ((select private.office_is_member()));
comment on table public.office_landesblatt is 'Gesetz- und Verordnungsblätter der Länder, Nummer für Nummer mitgelesen: welche Nummer eine unserer Vorschriften ändert.';

commit;
