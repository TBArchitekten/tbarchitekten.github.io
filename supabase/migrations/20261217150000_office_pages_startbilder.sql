-- TBA Office · Pages: Startbilder (17.12.2026, Claude). Gari, 17.12.2026, 14:59: «da la opción de escoger cuál de las
-- imágenes va en el landing page … o si lo encuentras mejor que las imágenes vayan rotando si es que hay varias».
-- Die Seite zeigt beim Start nur diese Bilder aus «Bilder» (office_pages_medien, Art «bild»), in der gewählten
-- Reihenfolge; mehrere wechseln sich ab. Bauherrschaft und Fachplanung sehen davon nur, was für sie veröffentlicht ist
-- (die Tür filtert). Nur ergänzt: keine bestehende Spalte, Regel oder Zeile ändert sich.
alter table public.office_pages_seiten
  add column if not exists startbilder uuid[] not null default '{}'::uuid[];
alter table public.office_pages_seiten
  add constraint office_pages_seiten_startbilder_anzahl check (cardinality(startbilder) <= 12);
comment on column public.office_pages_seiten.startbilder is
  'Startbilder der Seite (Kennungen aus office_pages_medien, Art bild), in dieser Reihenfolge; mehrere wechseln sich ab.';
