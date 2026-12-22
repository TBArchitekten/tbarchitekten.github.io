-- TBA Office · Pages: Entscheidungen für die Bauherrschaft (21.12.2026, Claude; Gari, 21.12.2026, 06:04: «Concuerdo con
-- tu propuesta, puedes hacerlo así»). Die Bauherrschaft sieht in Pages nur die Entscheidungen der Entscheidungsliste mit
-- Status «vorgelegt», mit Frage, Varianten und ihren Belegen, Empfehlung und Frist; der Bereich «Entscheidungen» ist je
-- Seite ausdrücklich einzuschalten. Sie kann melden, welche Variante sie wählt («Bauherr wählt B am …»). Die Wahl ist eine
-- Rückmeldung: Sie ändert die Entscheidungsliste nicht; «entschieden» trägt immer die Projektleitung ein.
-- Hier steht jede gemeldete Wahl (die neueste gilt), mit dem Text der Variante zum Zeitpunkt der Wahl. Schreibt nur die
-- Funktion pages-tuer (Service-Rolle); lesen das Projektteam und die Projektleitung. Jede Wahl erscheint als Ereignis des
-- Projekts (Bereich «liste»), damit Assistent und Team davon erfahren.

create table public.office_pages_wahlen (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.office_projects(id) on delete cascade,
  zeile_id uuid not null references public.office_projektdokument_zeilen(id) on delete cascade,
  variante text not null check (char_length(btrim(variante)) between 1 and 20),
  variante_text text check (variante_text is null or char_length(variante_text) <= 500),
  wer text not null check (char_length(btrim(wer)) between 1 and 200),
  am timestamptz not null default now()
);
create index office_pages_wahlen_zeile_idx on public.office_pages_wahlen(zeile_id, am desc);
create index office_pages_wahlen_projekt_idx on public.office_pages_wahlen(project_id, am desc);
comment on table public.office_pages_wahlen is
  'Wahl der Bauherrschaft in Pages zu einer vorgelegten Entscheidung («Bauherr wählt B am …»). Nur Rückmeldung; schreibt nur pages-tuer.';

-- Nur Zeilen einer Entscheidungsliste desselben Projekts.
create function private.office_pages_wahl_pruefen() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if not exists (select 1 from public.office_projektdokument_zeilen z
                   join public.office_projektdokumente d on d.id = z.dokument_id
                  where z.id = new.zeile_id and d.project_id = new.project_id and d.art = 'entscheidungsliste') then
    raise exception 'office_pages_wahl_falsche_zeile' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function private.office_pages_wahl_pruefen() from public, anon, authenticated;
create trigger office_pages_wahlen_pruefen before insert or update on public.office_pages_wahlen
  for each row execute function private.office_pages_wahl_pruefen();

-- Ereignis des Projekts: «Entscheidungsliste Nr 3», Wahl der Bauherrschaft vorher → nachher. Ein Fehler hier hält die
-- Wahl nie auf.
create function private.office_ereignis_pages_wahl() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_nr integer;
  v_thema text;
  v_alt text;
begin
  begin
    select z.nr, left(btrim(coalesce(nullif(btrim(z.daten ->> 'thema'), ''), z.daten ->> 'frage')), 160)
      into v_nr, v_thema
      from public.office_projektdokument_zeilen z where z.id = new.zeile_id;
    select w.variante into v_alt from public.office_pages_wahlen w
     where w.zeile_id = new.zeile_id and w.id <> new.id order by w.am desc limit 1;
    perform private.office_ereignis(new.project_id, 'liste', 'geaendert',
      'Entscheidungsliste' || case when v_nr is not null then ' Nr ' || v_nr else '' end,
      jsonb_strip_nulls(jsonb_build_object('zeile', nullif(v_thema, '')))
        || jsonb_build_object('bauherr_wahl', jsonb_build_object('alt', v_alt, 'neu', new.variante), 'ueber', 'Pages'),
      'person', new.zeile_id::text);
  exception when others then
    raise warning 'office_ereignis_pages_wahl: %', sqlerrm;
  end;
  return null;
end;
$$;
revoke all on function private.office_ereignis_pages_wahl() from public, anon, authenticated;
create trigger office_pages_wahlen_ereignis after insert on public.office_pages_wahlen
  for each row execute function private.office_ereignis_pages_wahl();

alter table public.office_pages_wahlen enable row level security;
create policy office_pages_wahlen_lesen on public.office_pages_wahlen for select to authenticated
  using ((select private.office_project_team_has_access(project_id)) or (select private.office_leads_project(project_id)));
revoke all on public.office_pages_wahlen from public, anon, authenticated;
grant select on public.office_pages_wahlen to authenticated;
