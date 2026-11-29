-- Arbeitsweise des Assistenten (Gari, 28./29.11.2026): Was die Person ihrem Assistenten über seine Arbeitsweise
-- bestätigt hat («ab jetzt …»), liegt auf dem Server statt nur im Browser, damit Chat, Morgennachricht, Live,
-- Routinen und jedes Gerät dasselbe wissen. Die Regeln stehen wie im Motor in isabella_preferences
-- ('assistant', value.behaviorRules). Geändert wird über office_assistent_regeln_setzen: geprüft, mit Verlauf und
-- Rückgängig. Dazu eine Wunschliste für das, was neuen Code braucht: die Person sieht ihre Wünsche, die
-- Administration alle. Beide Funktionen laufen mit den Rechten der Person (security invoker, RLS bleibt).

create table public.office_assistent_regeln_verlauf (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  vorher jsonb not null check (jsonb_typeof(vorher) = 'array'),
  nachher jsonb not null check (jsonb_typeof(nachher) = 'array'),
  quelle text not null check (quelle in ('hand', 'ki', 'rueckgaengig', 'uebernahme')),
  created_at timestamptz not null default now()
);
create index office_assistent_regeln_verlauf_person on public.office_assistent_regeln_verlauf (user_id, id desc);
comment on table public.office_assistent_regeln_verlauf is
  'Verlauf der Arbeitsweise, die eine Person ihrem Assistenten bestätigt hat; nur die Person selbst sieht ihn.';
alter table public.office_assistent_regeln_verlauf enable row level security;
create policy office_assistent_regeln_verlauf_lesen on public.office_assistent_regeln_verlauf
  for select to authenticated using ((select private.office_is_member()) and user_id = (select auth.uid()));
create policy office_assistent_regeln_verlauf_schreiben on public.office_assistent_regeln_verlauf
  for insert to authenticated with check ((select private.office_is_member()) and user_id = (select auth.uid()));
revoke all on public.office_assistent_regeln_verlauf from anon;
revoke update, delete, truncate on public.office_assistent_regeln_verlauf from authenticated;
grant select, insert on public.office_assistent_regeln_verlauf to authenticated;

-- Höchstens 20 Regeln, je höchstens 300 Zeichen; Leerraum zusammengefasst, Leeres und Doppeltes (ohne Rücksicht auf
-- Groß- und Kleinschreibung) fallen weg, die Reihenfolge bleibt.
create or replace function private.office_assistent_regeln_pruefen(p_regeln jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_aus jsonb := '[]'::jsonb;
  v_gesehen text[] := '{}';
  v_text text;
  x jsonb;
begin
  if p_regeln is null or jsonb_typeof(p_regeln) <> 'array' then
    raise exception 'arbeitsweise_ungueltig' using errcode = '22023';
  end if;
  for x in select value from jsonb_array_elements(p_regeln) loop
    if jsonb_typeof(x) <> 'string' then raise exception 'arbeitsweise_ungueltig' using errcode = '22023'; end if;
    v_text := btrim(regexp_replace(x #>> '{}', '\s+', ' ', 'g'));
    if v_text = '' or lower(v_text) = any(v_gesehen) then continue; end if;
    if char_length(v_text) > 300 then raise exception 'arbeitsweise_zu_lang' using errcode = '22001'; end if;
    v_gesehen := v_gesehen || lower(v_text);
    v_aus := v_aus || jsonb_build_array(v_text);
  end loop;
  if jsonb_array_length(v_aus) > 20 then raise exception 'arbeitsweise_zu_viele' using errcode = '22023'; end if;
  return v_aus;
end
$$;
revoke all on function private.office_assistent_regeln_pruefen(jsonb) from public, anon;
grant execute on function private.office_assistent_regeln_pruefen(jsonb) to authenticated;

-- Setzt die Regeln der angemeldeten Person. p_basis ist der Stand, den der Browser gesehen hat: weicht der Server
-- davon ab (ein anderes Gerät war schneller), wird nichts geändert. «uebernahme» holt einmalig herein, was ein
-- Browser noch lokal hatte, und greift nur, solange auf dem Server noch keine Regeln stehen.
create or replace function public.office_assistent_regeln_setzen(p_regeln jsonb, p_quelle text default 'hand', p_basis jsonb default null)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_value jsonb;
  v_hat boolean := false;
  v_alt jsonb := '[]'::jsonb;
  v_neu jsonb;
  v_id bigint;
begin
  if v_uid is null or not (select private.office_is_member()) then
    raise exception 'arbeitsweise_nicht_angemeldet' using errcode = '42501';
  end if;
  if coalesce(p_quelle, '') not in ('hand', 'ki', 'uebernahme') then
    raise exception 'arbeitsweise_quelle' using errcode = '22023';
  end if;
  v_neu := private.office_assistent_regeln_pruefen(p_regeln);
  select p.value into v_value from public.isabella_preferences p
   where p.user_id = v_uid and p.preference_key = 'assistant' for update;
  if found and jsonb_typeof(v_value -> 'behaviorRules') = 'array' then
    v_hat := true;
    v_alt := v_value -> 'behaviorRules';
  end if;
  if p_quelle = 'uebernahme' then
    if v_hat then return jsonb_build_object('status', 'unveraendert', 'regeln', v_alt); end if;
  elsif p_basis is not null and private.office_assistent_regeln_pruefen(p_basis) is distinct from v_alt then
    raise exception 'arbeitsweise_veraltet' using errcode = '40001';
  end if;
  if v_hat and v_neu = v_alt then
    return jsonb_build_object('status', 'unveraendert', 'regeln', v_alt);
  end if;
  insert into public.isabella_preferences (user_id, preference_key, value, status, confidence, evidence, updated_at)
  values (v_uid, 'assistant', jsonb_build_object('behaviorRules', v_neu), 'confirmed', 1,
          jsonb_build_array(jsonb_build_object('source', 'explicit_user_setting', 'kind', 'arbeitsweise')), now())
  on conflict (user_id, preference_key) do update
    set value = coalesce(public.isabella_preferences.value, '{}'::jsonb) || jsonb_build_object('behaviorRules', v_neu),
        updated_at = now();
  if v_alt <> v_neu then
    insert into public.office_assistent_regeln_verlauf (user_id, vorher, nachher, quelle)
    values (v_uid, v_alt, v_neu, p_quelle) returning id into v_id;
  end if;
  return jsonb_build_object('status', 'ok', 'regeln', v_neu, 'verlauf', v_id);
end
$$;
revoke all on function public.office_assistent_regeln_setzen(jsonb, text, jsonb) from public, anon;
grant execute on function public.office_assistent_regeln_setzen(jsonb, text, jsonb) to authenticated;

-- Nimmt die letzte Änderung zurück (noch einmal: stellt sie wieder her). Nur, wenn seitdem nichts anderes geändert wurde.
create or replace function public.office_assistent_regeln_rueckgaengig()
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_letzte public.office_assistent_regeln_verlauf%rowtype;
  v_jetzt jsonb;
begin
  if v_uid is null or not (select private.office_is_member()) then
    raise exception 'arbeitsweise_nicht_angemeldet' using errcode = '42501';
  end if;
  select * into v_letzte from public.office_assistent_regeln_verlauf v where v.user_id = v_uid order by v.id desc limit 1;
  if not found then return jsonb_build_object('status', 'nichts'); end if;
  select coalesce(p.value -> 'behaviorRules', '[]'::jsonb) into v_jetzt from public.isabella_preferences p
   where p.user_id = v_uid and p.preference_key = 'assistant' for update;
  if v_jetzt is distinct from v_letzte.nachher then
    raise exception 'arbeitsweise_veraltet' using errcode = '40001';
  end if;
  update public.isabella_preferences p set value = p.value || jsonb_build_object('behaviorRules', v_letzte.vorher), updated_at = now()
   where p.user_id = v_uid and p.preference_key = 'assistant';
  insert into public.office_assistent_regeln_verlauf (user_id, vorher, nachher, quelle)
  values (v_uid, v_letzte.nachher, v_letzte.vorher, 'rueckgaengig');
  return jsonb_build_object('status', 'ok', 'regeln', v_letzte.vorher);
end
$$;
revoke all on function public.office_assistent_regeln_rueckgaengig() from public, anon;
grant execute on function public.office_assistent_regeln_rueckgaengig() to authenticated;

-- Wünsche, die neuen Code brauchen («das kann ich noch nicht»): die Person notiert sie (meist über ihren Assistenten,
-- nach Bestätigung), sieht ihre eigenen; die Administration sieht alle und gibt Status und Antwort.
create table public.office_assistent_wuensche (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  wunsch text not null check (char_length(btrim(wunsch)) between 3 and 1000),
  warum text check (warum is null or char_length(warum) <= 1000),
  quelle text not null default 'ki' check (quelle in ('ki', 'hand')),
  status text not null default 'offen' check (status in ('offen', 'geplant', 'erledigt', 'verworfen')),
  antwort text check (antwort is null or char_length(antwort) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index office_assistent_wuensche_person on public.office_assistent_wuensche (user_id, created_at desc);
create index office_assistent_wuensche_status on public.office_assistent_wuensche (status, created_at desc);
comment on table public.office_assistent_wuensche is
  'Wünsche an das Office, die neuen Code brauchen; die Person sieht ihre eigenen, die Administration alle.';
alter table public.office_assistent_wuensche enable row level security;
create policy office_assistent_wuensche_lesen on public.office_assistent_wuensche
  for select to authenticated
  using ((select private.office_is_member()) and (user_id = (select auth.uid()) or (select private.office_is_admin())));
create policy office_assistent_wuensche_notieren on public.office_assistent_wuensche
  for insert to authenticated
  with check ((select private.office_is_member()) and user_id = (select auth.uid()) and status = 'offen' and antwort is null);
create policy office_assistent_wuensche_beantworten on public.office_assistent_wuensche
  for update to authenticated using ((select private.office_is_admin())) with check ((select private.office_is_admin()));
revoke all on public.office_assistent_wuensche from anon;
revoke update, delete, truncate on public.office_assistent_wuensche from authenticated;
grant select, insert on public.office_assistent_wuensche to authenticated;
grant update (status, antwort) on public.office_assistent_wuensche to authenticated;
create trigger office_assistent_wuensche_touch before update on public.office_assistent_wuensche
  for each row execute function public.office_touch_updated_at();
