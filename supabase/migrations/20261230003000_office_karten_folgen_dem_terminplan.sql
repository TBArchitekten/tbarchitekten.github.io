-- Die Karten des Planners folgen dem Terminplan von selbst (30.12.2026, Claude; Gari: ja auf «que las tarjetas que nadie cambió a mano sigan solas al
-- Terminplan; el aviso quedaría para las que alguien cambió a propósito»).
-- Trug eine verknüpfte, offene Karte die Frist, die der Terminplan bis eben nannte, bekommt sie die neue. Trug sie eine andere, hat jemand das so gewollt: Sie
-- bleibt, und der Planner sagt es («Plan: …», app/planner-frist.js). Wer die Änderung im Terminplan zurücknimmt, nimmt auch die Karten wieder mit.
-- Hier in der Datenbank, damit es für jeden Weg gilt, auf dem sich ein Terminplan ändert: Seite, KI, Übernahme aus einem anderen Werkzeug.
begin;

-- Die Vorgänge eines Terminplans mit ihren Tagen und ihrer Nummer; gezählt wird wie in app/planner-terminplan-sync.js (pspMap).
create or replace function private.office_plan_vorgaenge(p_state jsonb)
returns table(id text, beginn text, ende text, psp text)
language sql immutable set search_path = ''
as $$
  with g as (
    select x ->> 'id' as id, coalesce(x ->> 'wbs', '') as wbs
      from jsonb_array_elements(case when jsonb_typeof(p_state -> 'groups') = 'array' then p_state -> 'groups' else '[]'::jsonb end) x
  ), t as (
    select x ->> 'id' as id, x ->> 'start' as beginn, x ->> 'end' as ende, x ->> 'group' as gruppe,
           row_number() over (partition by x ->> 'group' order by o) as n
      from jsonb_array_elements(case when jsonb_typeof(p_state -> 'tasks') = 'array' then p_state -> 'tasks' else '[]'::jsonb end) with ordinality as e(x, o)
  )
  select t.id, t.beginn, t.ende, (select g.wbs || '.' || case when t.n < 10 then '0' || t.n else t.n::text end from g where g.id = t.gruppe limit 1)
    from t where t.id is not null
$$;
revoke all on function private.office_plan_vorgaenge(jsonb) from public, anon, authenticated, service_role;
comment on function private.office_plan_vorgaenge(jsonb) is
  'Vorgänge eines Terminplans mit Beginn, Ende und Nummer (30.12.2026); dieselbe Zählung wie app/planner-terminplan-sync.js.';

-- Was ein Terminplan für die Verknüpfung einer Karte sagt (target): frühester Beginn und spätestes Ende ihrer Vorgänge; ohne eigenen Vorgang der Tag ihres
-- Ankers als Frist. «ganz» ist falsch, wenn ein Vorgang der Karte nicht (mehr) im Plan steht: Dann sagt er nichts über sie.
create or replace function private.office_plan_tage(p_vorgaenge jsonb, p_link jsonb)
returns table(beginn date, frist date, psp text, ganz boolean)
language sql immutable set search_path = ''
as $$
  with ids as (
    select v.id, v.o, true as eigen
      from jsonb_array_elements_text(case when jsonb_typeof(p_link -> 'executes') = 'array' then p_link -> 'executes' else '[]'::jsonb end) with ordinality as v(id, o)
    union all
    select p_link -> 'anchor' ->> 'id', 1000000, false where nullif(p_link -> 'anchor' ->> 'id', '') is not null
  ), z as (
    select ids.*, p_vorgaenge -> ids.id as v,
           (p_vorgaenge -> ids.id ->> 'beginn') ~ '^\d{4}-\d{2}-\d{2}$' and (p_vorgaenge -> ids.id ->> 'ende') ~ '^\d{4}-\d{2}-\d{2}$' as tage
      from ids
  ), w as (
    select min(v ->> 'beginn') filter (where eigen and tage) as beginn, max(v ->> 'ende') filter (where eigen and tage) as ende,
           max(case when p_link -> 'anchor' ->> 'field' = 'start' then v ->> 'beginn' else v ->> 'ende' end) filter (where not eigen and tage) as anker,
           coalesce(bool_and(v is not null), false) as ganz
      from z
  )
  select w.beginn::date, coalesce(w.ende, w.anker)::date,
         coalesce((select string_agg(n.psp, ', ' order by n.o) from (select v ->> 'psp' as psp, min(o) as o from z where v ->> 'psp' is not null group by 1) n), ''), w.ganz
    from w
$$;
revoke all on function private.office_plan_tage(jsonb, jsonb) from public, anon, authenticated, service_role;
comment on function private.office_plan_tage(jsonb, jsonb) is
  'Beginn, Frist und Nummern, die ein Terminplan für die Verknüpfung einer Karte nennt (30.12.2026); dieselbe Regel wie target in app/planner-terminplan-sync.js.';

create or replace function private.office_karten_folgen()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_alt jsonb;
  v_neu jsonb;
  v_details jsonb;
  v_heute date := (now() at time zone 'Europe/Berlin')::date;
  v_vorher text := coalesce(current_setting('office.ausgeben', true), '');
begin
  begin
    if new.is_archived or new.project_id is null or new.state is not distinct from old.state then return new; end if;
    if not exists (select 1 from public.isabella_tasks t where t.project_id = new.project_id and t.archived_at is null and t.completed_at is null
                    and t.metadata -> 'office_planner' -> 'terminplan' ->> 'instance_id' = new.id::text) then return new; end if;
    select jsonb_object_agg(v.id, jsonb_build_object('beginn', v.beginn, 'ende', v.ende, 'psp', v.psp)) into v_alt from private.office_plan_vorgaenge(old.state) v;
    select jsonb_object_agg(v.id, jsonb_build_object('beginn', v.beginn, 'ende', v.ende, 'psp', v.psp)) into v_neu from private.office_plan_vorgaenge(new.state) v;
    -- Reihenfolge, Texte oder Fortschritt allein bewegen keine Karte.
    if v_alt is null or v_neu is null or v_alt = v_neu then return new; end if;

    -- Viele Karten, eine Sache: Der Verlauf des Projekts bekommt unten ein Ereignis statt eines je Karte (private.office_ereignis schweigt solange).
    perform set_config('office.ausgeben', 'folgen', true);
    with karte as (
      select t.id, t.title, t.start_date, t.due_date, t.metadata, t.metadata -> 'office_planner' as o, t.metadata -> 'office_planner' -> 'terminplan' as l,
             coalesce(t.metadata -> 'office_planner' ->> 'terminplan_psp', '') as psp
        from public.isabella_tasks t
       where t.project_id = new.project_id and t.archived_at is null and t.completed_at is null
         and t.metadata -> 'office_planner' -> 'terminplan' ->> 'instance_id' = new.id::text
         for update
    ), soll as (
      -- Es zählt die Frist: Trug die Karte die des Plans, folgt sie ganz. Ein Beginn, den jemand anders gesetzt hat, bleibt.
      select k.*, a.frist is not null and n.frist is not null and k.due_date = a.frist and not (k.l ? 'eigen') as folgt,
             n.frist as frist_neu, case when n.beginn is not null and k.start_date is not distinct from a.beginn then n.beginn else k.start_date end as beginn_neu,
             case when n.psp <> '' and k.psp = a.psp then n.psp else k.psp end as psp_neu
        from karte k cross join lateral private.office_plan_tage(v_alt, k.l) a cross join lateral private.office_plan_tage(v_neu, k.l) n
       where a.ganz and n.ganz
    ), wert as (
      select s.*, case when s.folgt then s.frist_neu else s.due_date end as frist,
             case when not s.folgt then s.start_date when s.beginn_neu > s.frist_neu then s.frist_neu else s.beginn_neu end as beginn,
             -- Was an einem Tag mehrmals verschoben wird, liest sich als ein Schritt: von der Frist, mit der der Tag begann.
             case when ((s.l -> 'gefolgt' ->> 'um')::timestamptz at time zone 'Europe/Berlin')::date = v_heute then s.l -> 'gefolgt' end as gleicher_tag
        from soll s
    ), geschrieben as (
      update public.isabella_tasks t
         set start_date = w.beginn, due_date = w.frist, updated_at = now(),
             metadata = jsonb_set(w.metadata, '{office_planner}', w.o || jsonb_build_object('terminplan_psp', w.psp_neu, 'terminplan',
               case when w.frist = w.due_date and w.beginn is not distinct from w.start_date then w.l
                    when (w.gleicher_tag ->> 'due_date')::date = w.frist and (w.gleicher_tag ->> 'start_date')::date is not distinct from w.beginn then w.l - 'gefolgt'
                    else w.l || jsonb_build_object('gefolgt', jsonb_build_object('um', now(), 'fassung', new.server_revision,
                      'start_date', case when w.gleicher_tag is null then to_jsonb(w.start_date) else w.gleicher_tag -> 'start_date' end,
                      'due_date', case when w.gleicher_tag is null then to_jsonb(w.due_date) else w.gleicher_tag -> 'due_date' end)) end))
        from wert w
       where t.id = w.id and (w.frist is distinct from w.due_date or w.beginn is distinct from w.start_date or w.psp_neu <> w.psp)
      returning w.title, w.due_date as frist_alt, w.frist, w.start_date as beginn_alt, w.beginn
    )
    select jsonb_object_agg(e.name, e.wert) into v_details from (
      select left(g.title, 80) || case when g.frist = g.frist_alt then ' (Beginn)' else '' end as name,
             case when g.frist = g.frist_alt then jsonb_build_object('alt', g.beginn_alt, 'neu', g.beginn) else jsonb_build_object('alt', g.frist_alt, 'neu', g.frist) end as wert
        from geschrieben g where g.frist is distinct from g.frist_alt or g.beginn is distinct from g.beginn_alt
       order by g.frist, g.title limit 40) e;
    perform set_config('office.ausgeben', v_vorher, true);
    if v_details is not null then
      perform private.office_ereignis(new.project_id, 'planner', 'geaendert', 'Karten nach dem Terminplan ' || regexp_replace(new.phase, '^LPH(\d)', 'LPH \1'), v_details,
        case when coalesce(current_setting('office.quelle', true), '') = 'ki' then 'ki' else 'person' end, new.id::text);
    end if;
  exception when others then
    -- Der Terminplan wird in jedem Fall gespeichert; bleibt eine Karte zurück, zeigt der Planner ihren Unterschied.
    raise warning 'office_karten_folgen: %', sqlerrm;
  end;
  return new;
end
$$;
revoke all on function private.office_karten_folgen() from public, anon, authenticated, service_role;
comment on function private.office_karten_folgen() is
  'Verknüpfte Karten des Planners übernehmen den neuen Termin des Terminplans, wenn sie seinen bisherigen trugen (30.12.2026). gefolgt = {um, fassung, start_date, due_date}: wann und von welchen Tagen.';

create or replace trigger office_karten_folgen after update of state on public.office_terminplan_instances
  for each row execute function private.office_karten_folgen();

commit;
