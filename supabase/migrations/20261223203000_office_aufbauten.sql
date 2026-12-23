-- Aufbauten je Projekt (Edgar Martínez, 23.12.2026, 19:50: «podemos … a un decke que le agreguemos un bodenaufbau o a una pared … agregar un
-- material del Produktbibliothek … esto lo haría más real todo, como sistema»; skizzenbuch.html). Ein Aufbau ist ein Typ («AW 1») mit seinen
-- Schichten, jede mit Dicke und auf Wunsch einem Produkt. Wer ihn ändert, ändert ihn für das ganze Projekt; frühere Fassungen bleiben in `verlauf`.
-- Es sind unsere Annahmen und Aufbauvorgaben; den Bauteilkatalog mit bemessenen Aufbauten erstellt die Bauphysik (stand 'bauphysik').
-- Lesen und schreiben: Projektteam, Projektleitung und Admins, wie bei den Skizzen. Nur Neues, keine Zeile wird berührt.
begin;

create table public.office_aufbauten (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.office_projects(id) on delete cascade,
  art text not null check (art in ('aussenwand','innenwand','decke','dach')),
  kuerzel text not null check (kuerzel ~ '^[A-ZÄÖÜ]{1,4} ?[0-9]{1,3}[a-z]?$'),
  name text not null check (char_length(btrim(name)) between 1 and 160),
  -- Von außen nach innen, bei Decken und Dächern von oben nach unten: [{n Name, d Dicke in mm, produkt Kennung, pn sein Name}]
  schichten jsonb not null check (jsonb_typeof(schichten) = 'array' and jsonb_array_length(schichten) between 1 and 30 and octet_length(schichten::text) <= 16000),
  stand text not null default 'annahme' check (stand in ('annahme','vorgabe','bauphysik')),
  notiz text not null default '' check (char_length(notiz) <= 2000),
  verlauf jsonb not null default '[]'::jsonb check (jsonb_typeof(verlauf) = 'array'),
  archiviert boolean not null default false,
  server_revision bigint not null default 1,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
-- «AW 1» gibt es je Projekt einmal; Archivierte geben ihr Kürzel frei.
create unique index office_aufbauten_kuerzel_idx on public.office_aufbauten (project_id, upper(replace(kuerzel, ' ', ''))) where not archiviert;

-- Jede Schicht hat einen Namen und eine Dicke; ein Produkt nur mit seiner Kennung.
create or replace function private.office_aufbauten_pruefen() returns trigger
language plpgsql set search_path to '' as $$
declare s jsonb;
begin
  for s in select value from jsonb_array_elements(new.schichten) loop
    if jsonb_typeof(s) <> 'object' or char_length(btrim(coalesce(s->>'n', ''))) not between 1 and 160 or jsonb_typeof(s->'d') is distinct from 'number'
       or (s->>'d')::numeric not between 0 and 3000 or char_length(coalesce(s->>'pn', '')) > 200
       or (coalesce(s->>'produkt', '') <> '' and s->>'produkt' !~* '^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$') then
      raise exception 'schicht_ungueltig' using errcode = '23514';
    end if;
  end loop;
  if tg_op = 'UPDATE' then
    if new.project_id is distinct from old.project_id then raise exception 'aufbau_bleibt_im_projekt' using errcode = '23514'; end if;
    new.server_revision := old.server_revision + 1;
    -- Die Fassung davor wandert in den Verlauf (die letzten 20).
    if new.schichten is distinct from old.schichten or new.name is distinct from old.name or new.stand is distinct from old.stand then
      new.verlauf := (select coalesce(jsonb_agg(x order by i), '[]'::jsonb) from (select x, i from jsonb_array_elements(old.verlauf || jsonb_build_array(
        jsonb_build_object('name', old.name, 'schichten', old.schichten, 'stand', old.stand, 'wer', old.updated_by, 'am', old.updated_at)))
        with ordinality as t(x, i) order by i desc limit 20) letzte);
    else new.verlauf := old.verlauf;
    end if;
  else new.verlauf := '[]'::jsonb; new.server_revision := 1;
  end if;
  return new;
end $$;
revoke all on function private.office_aufbauten_pruefen() from public, anon, authenticated;
create trigger office_aufbauten_1_pruefen before insert or update on public.office_aufbauten
  for each row execute function private.office_aufbauten_pruefen();
create trigger office_aufbauten_2_beruehrt before update on public.office_aufbauten
  for each row execute function private.office_zeile_beruehrt();

alter table public.office_aufbauten enable row level security;
revoke all on public.office_aufbauten from public, anon, authenticated;
grant select, insert, update on public.office_aufbauten to authenticated;
grant select, insert, update, delete on public.office_aufbauten to service_role;
create policy office_aufbauten_lesen on public.office_aufbauten for select to authenticated
  using ((select private.office_projekt_zugang(project_id)));
create policy office_aufbauten_anlegen on public.office_aufbauten for insert to authenticated
  with check (created_by = (select auth.uid()) and (select private.office_projekt_zugang(project_id))
    and exists (select 1 from public.office_projects p where p.id = project_id and p.status = 'aktiv'));
create policy office_aufbauten_aendern on public.office_aufbauten for update to authenticated
  using ((select private.office_projekt_zugang(project_id))) with check ((select private.office_projekt_zugang(project_id)));

comment on table public.office_aufbauten is 'Aufbauten eines Projekts (AW 1, DE 2 …) mit Schichten und Produkten: Annahmen und Aufbauvorgaben; gezeichnet wird damit im Skizzenbuch.';

commit;
