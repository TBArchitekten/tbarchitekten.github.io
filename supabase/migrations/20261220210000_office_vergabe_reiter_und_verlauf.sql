-- TBA Office · Reiter «Vergabe» in Work und ein eigener Bereich «Vergabe» im Verlauf des Projekts (20.12.2026, Gari: «hazlo
-- como propones»). Zwei CHECK-Bedingungen werden durch dieselben mit «vergabe» ersetzt (OK von Gari für genau diesen Schritt);
-- die Vergaben schreiben ihre Ereignisse künftig im Bereich «vergabe» statt «kosten». Bestehende Zeilen bleiben, wie sie sind:
-- ältere Ereignisse einer Vergabe stehen weiter unter «kosten» und laufen nach 180 Tagen aus.
alter table public.office_project_abschnitte drop constraint office_project_abschnitte_abschnitt_check;
alter table public.office_project_abschnitte add constraint office_project_abschnitte_abschnitt_check
  check (abschnitt = any (array['terminplan','kosten','mustermappe','produkte','hersteller','kostenvergleich','vergabe']::text[]));

-- Was schon Vergaben hat, bekommt den Reiter gleich (wie in 20261125094015_office_project_abschnitte.sql).
insert into public.office_project_abschnitte (project_id, abschnitt, created_by)
select p.id, 'vergabe', null from public.office_projects p
 where exists (select 1 from public.office_vergaben v where v.project_id = p.id and not v.is_archived)
on conflict do nothing;

alter table public.office_projekt_ereignisse drop constraint office_projekt_ereignisse_bereich_check;
alter table public.office_projekt_ereignisse add constraint office_projekt_ereignisse_bereich_check
  check (bereich = any (array['planner','terminplan','liste','desktop','kosten','produkte','vergabe']::text[]));

-- Wie in 20261219103000_office_vergaben.sql, nur mit dem Bereich «vergabe».
create or replace function private.office_ereignis_vergabe()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  d jsonb := '{}'::jsonb;
  v_titel text := left(btrim('Vergabe ' || coalesce(new.titel, '')), 300);
  n_pos_alt integer; n_pos_neu integer; n_ang_alt integer; n_ang_neu integer;
  v_alt text; v_neu text;
begin
  begin
    if tg_op = 'INSERT' then
      perform private.office_ereignis(new.project_id, 'vergabe', 'neu', v_titel, '{}'::jsonb, 'person', new.id::text);
      return new;
    end if;
    if new.state is not distinct from old.state then return new; end if;
    -- Positionen in Titeln bis zur dritten Ebene (das LV des Office hat zwei).
    n_pos_alt := private.office_vergabe_positionen(old.state);
    n_pos_neu := private.office_vergabe_positionen(new.state);
    n_ang_alt := case when jsonb_typeof(old.state -> 'angebote') = 'array' then jsonb_array_length(old.state -> 'angebote') else 0 end;
    n_ang_neu := case when jsonb_typeof(new.state -> 'angebote') = 'array' then jsonb_array_length(new.state -> 'angebote') else 0 end;
    v_alt := nullif(btrim(coalesce(old.state #>> '{vergabe,vorschlagName}', '')), '');
    v_neu := nullif(btrim(coalesce(new.state #>> '{vergabe,vorschlagName}', '')), '');
    if n_pos_alt is distinct from n_pos_neu then
      d := d || jsonb_build_object('positionen', jsonb_build_object('name', left(v_titel || ': Positionen', 160),
                 'alt', jsonb_build_object('menge', n_pos_alt), 'neu', jsonb_build_object('menge', n_pos_neu)));
    end if;
    if n_ang_alt is distinct from n_ang_neu then
      d := d || jsonb_build_object('angebote', jsonb_build_object('name', left(v_titel || ': Angebote', 160),
                 'alt', jsonb_build_object('menge', n_ang_alt), 'neu', jsonb_build_object('menge', n_ang_neu)));
    end if;
    if v_alt is distinct from v_neu then
      d := d || jsonb_build_object('vorschlag', jsonb_build_object('name', left(v_titel || ': Vorschlag', 160),
                 'alt', case when v_alt is null then null else jsonb_build_object('status', left(v_alt, 160)) end,
                 'neu', case when v_neu is null then null else jsonb_build_object('status', left(v_neu, 160)) end));
    end if;
    if d = '{}'::jsonb then return new; end if;
    perform private.office_ereignis(new.project_id, 'vergabe', 'geaendert', v_titel, d, 'person', new.id::text);
  exception when others then
    raise warning 'office_ereignis_vergabe: %', sqlerrm;
  end;
  return new;
end;
$$;
revoke all on function private.office_ereignis_vergabe() from public, anon, authenticated;
