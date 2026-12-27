-- TBA Office · Gesetzblätter der Länder: vorgemerkte Hefte (27.12.2026, Claude). Schleswig-Holstein verlangt drei Minuten zwischen zwei Anfragen: Ein Lauf liest dort
-- nur die Liste der neuesten Verkündungen, die folgenden je ein Heft. Und ein Heft, das sich nicht gleich holen lässt, bleibt vorgemerkt, statt als gelesen zu gelten.
-- Nur eine neue Spalte; keine vorhandene Zeile und keine Policy ändert sich.
begin;

alter table public.office_landesblatt add column offen boolean not null default false;
comment on column public.office_landesblatt.offen is 'Steht auf der Liste des Landes, der Text ist noch nicht gelesen. Bis dahin sagt die Seite nicht, das Blatt sei bis dorthin gelesen.';

commit;
