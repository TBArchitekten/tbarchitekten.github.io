-- Zwei Wünsche von Gari vom 06.12.2026, beide nur hinzugefügt (nichts geändert oder gelöscht).
--
-- 1. Persönlicher Arbeitstag je Aufgabe (Kalender → «Aufgaben»): an welchen Tagen ich an einer Aufgabe arbeite. Das
--    ist meine Planung, nicht die des Projekts: Beginn und Fälligkeit (aus dem Terminplan) bleiben, wie sie sind, und
--    eine Aufgabe mit mehreren Personen kann jede an einem anderen Tag bearbeiten. Nur die Person selbst sieht und
--    ändert ihre Tage. Eine Aufgabe kann mehrere Tage haben; wird sie gelöscht, gehen ihre Tage mit.
-- 2. Kontaktzeiten: wann und wie oft der Assistent von sich aus schreibt («Wann»: Tage, von–bis; «Wie oft»: selten,
--    normal, öfter). Sie stehen wie die Arbeitsweise in isabella_preferences ('assistant', value.kontaktzeiten), geprüft
--    wie im Motor (isabella-presence.mjs). Die Funktion läuft mit den Rechten der Person (security invoker, RLS bleibt).

create table public.office_aufgaben_arbeitstage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  task_client_key text not null references public.isabella_tasks(client_key) on delete cascade,
  tag date not null,
  created_at timestamptz not null default now(),
  unique (user_id, task_client_key, tag)
);
create index office_aufgaben_arbeitstage_person_tag on public.office_aufgaben_arbeitstage (user_id, tag);
create index office_aufgaben_arbeitstage_aufgabe on public.office_aufgaben_arbeitstage (task_client_key);
comment on table public.office_aufgaben_arbeitstage is
  'Persönlicher Arbeitstag je Aufgabe (Kalender → Aufgaben): nur die Person selbst sieht und ändert ihn; die Daten des Projekts bleiben.';
alter table public.office_aufgaben_arbeitstage enable row level security;
create policy office_aufgaben_arbeitstage_lesen on public.office_aufgaben_arbeitstage
  for select to authenticated using ((select private.office_is_member()) and user_id = (select auth.uid()));
-- Nur für eine Aufgabe, die die Person sehen kann (die Regeln von isabella_tasks gelten in der Unterabfrage).
create policy office_aufgaben_arbeitstage_eintragen on public.office_aufgaben_arbeitstage
  for insert to authenticated with check ((select private.office_is_member()) and user_id = (select auth.uid())
    and exists (select 1 from public.isabella_tasks t where t.client_key = task_client_key and t.archived_at is null));
create policy office_aufgaben_arbeitstage_entfernen on public.office_aufgaben_arbeitstage
  for delete to authenticated using ((select private.office_is_member()) and user_id = (select auth.uid()));
revoke all on public.office_aufgaben_arbeitstage from anon;
revoke update, truncate on public.office_aufgaben_arbeitstage from authenticated;
grant select, insert, delete on public.office_aufgaben_arbeitstage to authenticated;

-- Setzt die Kontaktzeiten der angemeldeten Person. p_kontaktzeiten enthält nur, was sich ändert (tage, von, bis,
-- wie_oft); der Rest kommt aus den bisherigen Kontaktzeiten oder dem Standard (Mo–Fr, 07:30–19:00, normal). Das
-- Ganze wird geprüft: Tage 1 (Montag) bis 7, mindestens einer; 05:00 bis 22:00, mindestens eine Stunde; selten,
-- normal oder öfter. null stellt den Standard wieder her (der Schlüssel fällt weg).
create or replace function public.office_assistent_kontaktzeiten_setzen(p_kontaktzeiten jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_standard constant jsonb := '{"tage":[1,2,3,4,5],"von":"07:30","bis":"19:00","wie_oft":"normal"}'::jsonb;
  v_value jsonb;
  v_hat boolean;
  v_alt jsonb;
  v_neu jsonb;
  v_tage jsonb := '[]'::jsonb;
  v_von text;
  v_bis text;
  v_minuten_von int;
  v_minuten_bis int;
  x jsonb;
begin
  if v_uid is null or not (select private.office_is_member()) then
    raise exception 'kontaktzeiten_nicht_angemeldet' using errcode = '42501';
  end if;
  select p.value into v_value from public.isabella_preferences p
   where p.user_id = v_uid and p.preference_key = 'assistant' for update;
  v_hat := found;
  if p_kontaktzeiten is null or jsonb_typeof(p_kontaktzeiten) = 'null' then
    if v_hat and v_value ? 'kontaktzeiten' then
      update public.isabella_preferences set value = value - 'kontaktzeiten', updated_at = now()
       where user_id = v_uid and preference_key = 'assistant';
    end if;
    return jsonb_build_object('status', 'standard', 'kontaktzeiten', v_standard);
  end if;
  if jsonb_typeof(p_kontaktzeiten) <> 'object' then
    raise exception 'kontaktzeiten_ungueltig' using errcode = '22023';
  end if;
  v_alt := case when v_hat and jsonb_typeof(v_value -> 'kontaktzeiten') = 'object' then v_value -> 'kontaktzeiten' else v_standard end;
  v_neu := v_standard || v_alt || (p_kontaktzeiten - array(select k from jsonb_object_keys(p_kontaktzeiten) k
    where k not in ('tage', 'von', 'bis', 'wie_oft')));
  if jsonb_typeof(v_neu -> 'tage') <> 'array' then raise exception 'kontaktzeiten_ungueltig' using errcode = '22023'; end if;
  for x in select value from jsonb_array_elements(v_neu -> 'tage') loop
    if jsonb_typeof(x) <> 'number' or (x #>> '{}') !~ '^[1-7]$' then
      raise exception 'kontaktzeiten_ungueltig' using errcode = '22023';
    end if;
  end loop;
  select coalesce(jsonb_agg(d order by d), '[]'::jsonb) into v_tage
    from (select distinct (value #>> '{}')::int as d from jsonb_array_elements(v_neu -> 'tage')) t;
  if jsonb_array_length(v_tage) = 0 then raise exception 'kontaktzeiten_ohne_tag' using errcode = '22023'; end if;
  v_von := v_neu ->> 'von';
  v_bis := v_neu ->> 'bis';
  if v_von !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' or v_bis !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
    raise exception 'kontaktzeiten_ungueltig' using errcode = '22023';
  end if;
  v_minuten_von := split_part(v_von, ':', 1)::int * 60 + split_part(v_von, ':', 2)::int;
  v_minuten_bis := split_part(v_bis, ':', 1)::int * 60 + split_part(v_bis, ':', 2)::int;
  if v_minuten_von < 300 or v_minuten_bis > 1320 or v_minuten_bis - v_minuten_von < 60 then
    raise exception 'kontaktzeiten_zeiten' using errcode = '22023';
  end if;
  if coalesce(v_neu ->> 'wie_oft', '') not in ('selten', 'normal', 'oefter') then
    raise exception 'kontaktzeiten_ungueltig' using errcode = '22023';
  end if;
  v_neu := jsonb_build_object('tage', v_tage, 'von', v_von, 'bis', v_bis, 'wie_oft', v_neu ->> 'wie_oft');
  insert into public.isabella_preferences (user_id, preference_key, value, status, confidence, evidence, updated_at)
  values (v_uid, 'assistant', jsonb_build_object('kontaktzeiten', v_neu), 'confirmed', 1,
          jsonb_build_array(jsonb_build_object('source', 'explicit_user_setting', 'kind', 'kontaktzeiten')), now())
  on conflict (user_id, preference_key) do update
    set value = coalesce(public.isabella_preferences.value, '{}'::jsonb) || jsonb_build_object('kontaktzeiten', v_neu),
        updated_at = now();
  return jsonb_build_object('status', 'ok', 'kontaktzeiten', v_neu);
end
$$;
revoke all on function public.office_assistent_kontaktzeiten_setzen(jsonb) from public, anon;
grant execute on function public.office_assistent_kontaktzeiten_setzen(jsonb) to authenticated;
