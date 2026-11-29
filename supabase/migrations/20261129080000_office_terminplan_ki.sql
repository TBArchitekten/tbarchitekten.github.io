-- Samantha im Terminplan, erster Teil (Gari, 28.11.2026: «si sin decir nada entro al Terminplan y le pido a la IA de
-- ahí que haga algún cambio, esta IA también se lo debería comentar a Samantha»). Was die KI des Terminplans nach der
-- Freigabe ändert, speichert der Terminplan über office_terminplan_ki_speichern: dieselbe Prüfung der Revision wie beim
-- normalen Speichern, mit den Rechten der Person (security invoker, RLS bleibt), und für die Dauer dieses Speicherns
-- weiß der Auslöser der Projekt-Ereignisse, dass es die KI war und worum die Person sie gebeten hat. So steht im
-- Ereignis «KI, von dir bestätigt … (Anfrage: …)», und der Assistent im Chat kennt es.

create or replace function private.office_ereignis_terminplan()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_alt jsonb;
  v_neu jsonb;
  d jsonb := '{}'::jsonb;
  n integer := 0;
  total integer := 0;
  r record;
  o jsonb;
  -- Gesetzt nur von office_terminplan_ki_speichern: die Änderung kommt von der KI des Terminplans, nach Freigabe.
  v_ki boolean := coalesce(current_setting('office.quelle', true), '') = 'ki';
  v_anfrage text := left(btrim(coalesce(current_setting('office.anfrage', true), '')), 300);
begin
  begin
    if new.project_id is null or new.state is not distinct from old.state then return new; end if;
    select coalesce(jsonb_object_agg(x ->> 'id', x), '{}'::jsonb) into v_alt
      from jsonb_array_elements(case when jsonb_typeof(old.state -> 'tasks') = 'array' then old.state -> 'tasks' else '[]'::jsonb end) x
     where x ? 'id';
    select coalesce(jsonb_object_agg(x ->> 'id', x), '{}'::jsonb) into v_neu
      from jsonb_array_elements(case when jsonb_typeof(new.state -> 'tasks') = 'array' then new.state -> 'tasks' else '[]'::jsonb end) x
     where x ? 'id';
    for r in select k, v from jsonb_each(v_neu) as t(k, v) loop
      o := v_alt -> r.k;
      if o is null or (o ->> 'start', o ->> 'end', o ->> 'name', o ->> 'status')
                      is distinct from (r.v ->> 'start', r.v ->> 'end', r.v ->> 'name', r.v ->> 'status') then
        total := total + 1;
        if n < 40 then
          d := d || jsonb_build_object(r.k, jsonb_build_object('name', r.v ->> 'name',
                 'alt', case when o is null then null else jsonb_build_object('start', o ->> 'start', 'end', o ->> 'end', 'name', o ->> 'name', 'status', o ->> 'status') end,
                 'neu', jsonb_build_object('start', r.v ->> 'start', 'end', r.v ->> 'end', 'name', r.v ->> 'name', 'status', r.v ->> 'status')));
          n := n + 1;
        end if;
      end if;
    end loop;
    for r in select k, v from jsonb_each(v_alt) as t(k, v) where not (v_neu ? k) loop
      total := total + 1;
      if n < 40 then
        d := d || jsonb_build_object(r.k, jsonb_build_object('name', r.v ->> 'name',
               'alt', jsonb_build_object('start', r.v ->> 'start', 'end', r.v ->> 'end', 'name', r.v ->> 'name', 'status', r.v ->> 'status'),
               'neu', null));
        n := n + 1;
      end if;
    end loop;
    if total = 0 then return new; end if;
    if total > n then d := d || jsonb_build_object('_weitere', total - n); end if;
    if v_ki and v_anfrage <> '' then d := d || jsonb_build_object('_anfrage', v_anfrage); end if;
    perform private.office_ereignis(new.project_id, 'terminplan', 'geaendert', 'Terminplan', d,
      case when v_ki then 'ki' else 'person' end, new.id::text);
  exception when others then
    raise warning 'office_ereignis_terminplan: %', sqlerrm;
  end;
  return new;
end
$$;

create or replace function public.office_terminplan_ki_speichern(p_plan uuid, p_state jsonb, p_revision bigint, p_anfrage text default null)
returns table (id uuid, server_revision bigint)
language plpgsql
security invoker
set search_path = ''
as $$
#variable_conflict use_column
begin
  if (select auth.uid()) is null or not (select private.office_is_member()) then
    raise exception 'terminplan_nicht_angemeldet' using errcode = '42501';
  end if;
  if p_state is null or jsonb_typeof(p_state) <> 'object' then
    raise exception 'terminplan_ungueltig' using errcode = '22023';
  end if;
  perform set_config('office.quelle', 'ki', true);
  perform set_config('office.anfrage', left(btrim(regexp_replace(coalesce(p_anfrage, ''), '\s+', ' ', 'g')), 300), true);
  return query
    update public.office_terminplan_instances t set state = p_state, updated_at = now()
     where t.id = p_plan and t.server_revision = p_revision
     returning t.id, t.server_revision;
  perform set_config('office.quelle', '', true);
  perform set_config('office.anfrage', '', true);
end
$$;
revoke all on function public.office_terminplan_ki_speichern(uuid, jsonb, bigint, text) from public, anon;
grant execute on function public.office_terminplan_ki_speichern(uuid, jsonb, bigint, text) to authenticated;
