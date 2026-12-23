-- TBA Office · Kostenberechnung: Jede eingelesene Auswertung aus Archicad bleibt, wie sie war (23.12.2026, Claude; Gari: «Empieza con todo
-- lo que puedas hacer tú»; Issue #129). Bisher blieben nur die Summen je Bauteiltyp; aus welchen Bauteilen eine Menge kam, war nicht mehr
-- zu sagen, und zwei Stände des Modells ließen sich nur in der Summe vergleichen.
--  · Je Import eine Zeile: Datei mit Prüfsumme, Stand des Modells (wenn genannt), Kopfzeile und jede Zeile der Auswertung.
--  · Unveränderlich: lesen und anlegen darf, wer die Kostenberechnung lesen darf (Projektteam); ändern und löschen niemand. Mit der
--    Kostenberechnung geht auch das; eine mit einem abgegebenen Stand lässt sich nicht löschen.
-- Nur eine neue Tabelle.

create table public.office_kosten_importe (
  id uuid primary key default gen_random_uuid(),
  instance_id uuid not null references public.office_kosten_instances(id) on delete cascade,
  datei text not null check (char_length(btrim(datei)) between 1 and 240),
  datei_hash text not null check (datei_hash ~ '^[0-9a-f]{64}$'),
  modellstand text check (modellstand is null or char_length(btrim(modellstand)) between 1 and 160),
  kopf jsonb not null default '[]'::jsonb check (jsonb_typeof(kopf) = 'array' and octet_length(kopf::text) <= 16000),
  zeilen jsonb not null check (jsonb_typeof(zeilen) = 'array' and octet_length(zeilen::text) <= 15000000),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
comment on table public.office_kosten_importe is 'Eingelesene Auswertungen aus Archicad, Zeile für Zeile und unveränderlich; die Kostenberechnung nennt sie in state.importe[].id.';
create index office_kosten_importe_instanz_idx on public.office_kosten_importe(instance_id, created_at desc);
create index office_kosten_importe_created_by_idx on public.office_kosten_importe(created_by);

alter table public.office_kosten_importe enable row level security;
create policy office_kosten_importe_lesen on public.office_kosten_importe for select to authenticated
  using (exists (select 1 from public.office_kosten_instances i where i.id = instance_id and (select private.office_can_read_kosten(i.owner_id, i.project_id))));
create policy office_kosten_importe_anlegen on public.office_kosten_importe for insert to authenticated
  with check (created_by = (select auth.uid()) and exists (select 1 from public.office_kosten_instances i where i.id = instance_id and not i.is_archived and (select private.office_can_read_kosten(i.owner_id, i.project_id))));
revoke all on public.office_kosten_importe from public, anon, authenticated;
grant select on public.office_kosten_importe to authenticated;
grant insert (instance_id, datei, datei_hash, modellstand, kopf, zeilen) on public.office_kosten_importe to authenticated;
