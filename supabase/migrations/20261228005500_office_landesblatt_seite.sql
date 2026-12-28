-- TBA Office · Gesetzblätter der Länder: dicke Hefte in mehreren Läufen lesen (28.12.2026, Claude). Ein Lauf der Funktion hat zwei Sekunden Rechenzeit. Ein Heft mit
-- hundert Seiten braucht mehr; bisher brach der Lauf dann ab. Jetzt hält die Zeile fest, bis zu welcher Seite gelesen ist, und der nächste Lauf liest dort weiter.
-- Nur eine neue Spalte; keine vorhandene Zeile und keine Policy ändert sich.
begin;

alter table public.office_landesblatt add column seite integer not null default 0 check (seite >= 0);
comment on column public.office_landesblatt.seite is 'Bis zu dieser Seite ist ein Heft gelesen, das noch offen ist. 0: noch gar nicht, oder ganz (offen = false).';

commit;
