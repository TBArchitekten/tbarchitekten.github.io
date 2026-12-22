-- TBA Office · Reiter «Machbarkeit» (22.12.2026, Claude, Auftrag Edgar Martínez). Ein weiterer Abschnitt, den ein Projekt über «+»
-- aufnehmen kann; die Studien selbst liegen in office_machbarkeiten (20261222140000). Nur die Liste der erlaubten Abschnitte wird
-- länger: keine Zeile ändert sich.
alter table public.office_project_abschnitte drop constraint office_project_abschnitte_abschnitt_check;
alter table public.office_project_abschnitte add constraint office_project_abschnitte_abschnitt_check
  check (abschnitt = any (array['terminplan','kosten','mustermappe','produkte','hersteller','kostenvergleich','vergabe','machbarkeit']::text[]));
