-- Samantha erfährt auch, was sich in der Kostenberechnung und bei den Produkten eines Projekts ändert (Gari, 29.11.2026:
-- «Paso 3, lo que falta: Kosten, Produkte …»). Wie beim Terminplan: Auslöser schreiben das Ereignis, und eine geprüfte
-- Änderung der KI der Kostenberechnung kommt über office_kosten_ki_speichern und steht als KI mit der Anfrage da.
-- Die Regel der Bereiche bekommt «kosten» und «produkte» dazu; kein Datensatz ändert sich (Garis OK vom 29.11.2026).

alter table public.office_projekt_ereignisse drop constraint office_projekt_ereignisse_bereich_check;
alter table public.office_projekt_ereignisse add constraint office_projekt_ereignisse_bereich_check
  check (bereich in ('planner', 'terminplan', 'liste', 'desktop', 'kosten', 'produkte'));

-- Was an einer Position der Kostenberechnung zählt: Kostengruppe, Bezeichnung, Menge und Einheit, Einheitspreis,
-- Betrag (bei Pauschalen) und Stand («entfällt»). Leere Angaben fallen weg.
create or replace function private.office_kosten_zeile(p jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_strip_nulls(jsonb_build_object('kg', p ->> 'kg', 'titel', nullif(btrim(p ->> 'titel'), ''),
    'menge', p ->> 'menge', 'einheit', p ->> 'einheit', 'ep', p -> 'kennwert' ->> 'wert',
    'betrag', case when p ->> 'modus' = 'betrag' then p ->> 'betrag' end, 'status', p ->> 'status'))
$$;
create or replace function private.office_kosten_name(p jsonb)
returns text
language sql
immutable
set search_path = ''
as $$
  select left(btrim('KG ' || coalesce(p ->> 'kg', '') || ' ' || coalesce(btrim(p ->> 'titel'), '')), 160)
$$;
revoke all on function private.office_kosten_zeile(jsonb) from public, anon, authenticated;
revoke all on function private.office_kosten_name(jsonb) from public, anon, authenticated;

-- Kostenberechnung: neu angelegt; welche Positionen neu, geändert oder weg sind (höchstens 40 genannt), welche
-- Kostengruppen entfallen oder wieder offen sind, ein neuer Kostenstand.
create or replace function private.office_ereignis_kosten()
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
  -- Gesetzt nur von office_kosten_ki_speichern: die Änderung kommt von der KI der Kostenberechnung, nach Freigabe.
  v_ki boolean := coalesce(current_setting('office.quelle', true), '') = 'ki';
  v_anfrage text := left(btrim(coalesce(current_setting('office.anfrage', true), '')), 300);
  v_titel text := btrim('Kostenberechnung ' || coalesce(new.phase, ''));
begin
  begin
    if new.project_id is null then return new; end if;
    if tg_op = 'INSERT' then
      perform private.office_ereignis(new.project_id, 'kosten', 'neu', v_titel, '{}'::jsonb, 'person', new.id::text);
      return new;
    end if;
    if new.state is not distinct from old.state then return new; end if;
    select coalesce(jsonb_object_agg(x ->> 'id', x), '{}'::jsonb) into v_alt
      from jsonb_array_elements(case when jsonb_typeof(old.state -> 'positionen') = 'array' then old.state -> 'positionen' else '[]'::jsonb end) x
     where x ? 'id';
    select coalesce(jsonb_object_agg(x ->> 'id', x), '{}'::jsonb) into v_neu
      from jsonb_array_elements(case when jsonb_typeof(new.state -> 'positionen') = 'array' then new.state -> 'positionen' else '[]'::jsonb end) x
     where x ? 'id';
    for r in select k, v from jsonb_each(v_neu) as t(k, v) loop
      o := v_alt -> r.k;
      if o is null or private.office_kosten_zeile(o) is distinct from private.office_kosten_zeile(r.v) then
        total := total + 1;
        if n < 40 then
          d := d || jsonb_build_object(r.k, jsonb_build_object('name', private.office_kosten_name(r.v),
                 'alt', case when o is null then null else private.office_kosten_zeile(o) end,
                 'neu', private.office_kosten_zeile(r.v)));
          n := n + 1;
        end if;
      end if;
    end loop;
    for r in select k, v from jsonb_each(v_alt) as t(k, v) where not (v_neu ? k) loop
      total := total + 1;
      if n < 40 then
        d := d || jsonb_build_object(r.k, jsonb_build_object('name', private.office_kosten_name(r.v),
               'alt', private.office_kosten_zeile(r.v), 'neu', null));
        n := n + 1;
      end if;
    end loop;
    for r in select g.k from (
        select jsonb_object_keys(case when jsonb_typeof(new.state -> 'gruppen') = 'object' then new.state -> 'gruppen' else '{}'::jsonb end) k
        union
        select jsonb_object_keys(case when jsonb_typeof(old.state -> 'gruppen') = 'object' then old.state -> 'gruppen' else '{}'::jsonb end) k) g loop
      if (old.state -> 'gruppen' -> r.k ->> 'status') is distinct from (new.state -> 'gruppen' -> r.k ->> 'status') then
        total := total + 1;
        if n < 40 then
          d := d || jsonb_build_object('kg:' || r.k, jsonb_build_object('name', 'KG ' || r.k,
                 'alt', jsonb_build_object('status', coalesce(old.state -> 'gruppen' -> r.k ->> 'status', 'offen')),
                 'neu', jsonb_build_object('status', coalesce(new.state -> 'gruppen' -> r.k ->> 'status', 'offen'))));
          n := n + 1;
        end if;
      end if;
    end loop;
    if (old.state ->> 'kostenstand') is distinct from (new.state ->> 'kostenstand') then
      d := d || jsonb_build_object('_kostenstand', jsonb_build_object('alt', old.state ->> 'kostenstand', 'neu', new.state ->> 'kostenstand'));
    end if;
    if d = '{}'::jsonb then return new; end if;
    if total > n then d := d || jsonb_build_object('_weitere', total - n); end if;
    if v_ki and v_anfrage <> '' then d := d || jsonb_build_object('_anfrage', v_anfrage); end if;
    perform private.office_ereignis(new.project_id, 'kosten', 'geaendert', v_titel, d,
      case when v_ki then 'ki' else 'person' end, new.id::text);
  exception when others then
    raise warning 'office_ereignis_kosten: %', sqlerrm;
  end;
  return new;
end
$$;
revoke all on function private.office_ereignis_kosten() from public, anon, authenticated;
create trigger office_ereignis_kosten after insert or update on public.office_kosten_instances
  for each row execute function private.office_ereignis_kosten();

-- Wie office_terminplan_ki_speichern: dieselbe Revisionsprüfung und dieselben Rechte wie das Speichern im Werkzeug
-- (Aufrufer-Rechte, RLS), nur dass das Projekt-Ereignis die KI und die Anfrage der Person nennt.
create or replace function public.office_kosten_ki_speichern(p_instance uuid, p_state jsonb, p_revision bigint, p_anfrage text default null)
returns table (id uuid, server_revision bigint, updated_at timestamptz)
language plpgsql
security invoker
set search_path = ''
as $$
#variable_conflict use_column
begin
  if (select auth.uid()) is null or not (select private.office_is_member()) then
    raise exception 'kosten_nicht_angemeldet' using errcode = '42501';
  end if;
  if p_state is null or jsonb_typeof(p_state) <> 'object' then
    raise exception 'kosten_ungueltig' using errcode = '22023';
  end if;
  perform set_config('office.quelle', 'ki', true);
  perform set_config('office.anfrage', left(btrim(regexp_replace(coalesce(p_anfrage, ''), '\s+', ' ', 'g')), 300), true);
  return query
    update public.office_kosten_instances k set state = p_state
     where k.id = p_instance and k.server_revision = p_revision
     returning k.id, k.server_revision, k.updated_at;
  perform set_config('office.quelle', '', true);
  perform set_config('office.anfrage', '', true);
end
$$;
revoke all on function public.office_kosten_ki_speichern(uuid, jsonb, bigint, text) from public, anon;
grant execute on function public.office_kosten_ki_speichern(uuid, jsonb, bigint, text) to authenticated;

-- Produkte eines Projekts: vorgesehen, Stand geändert (vorgeschlagen → bemustert → freigegeben …), Code, Räume,
-- Menge oder Notiz geändert, wieder entfernt. Benannt nach dem Produkt und seinem Hersteller.
create or replace function private.office_ereignis_produkte()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  d jsonb := '{}'::jsonb;
  v_name text;
  v_produkt uuid;
begin
  begin
    if tg_op = 'DELETE' then v_produkt := old.produkt_id; else v_produkt := new.produkt_id; end if;
    select left(btrim(p.name || coalesce(' · ' || nullif(btrim(p.hersteller), ''), '')), 200) into v_name
      from public.office_produkte p where p.id = v_produkt;
    v_name := coalesce(nullif(v_name, ''), 'Produkt');
    if tg_op = 'DELETE' then
      perform private.office_ereignis(old.projekt_id, 'produkte', 'geloescht', v_name,
        jsonb_strip_nulls(jsonb_build_object('code', old.code)), 'person', old.id::text, 'produkte', v_name);
      return old;
    end if;
    if tg_op = 'INSERT' then
      d := jsonb_strip_nulls(jsonb_build_object('code', new.code, 'status', new.status, 'raeume', new.raeume));
      perform private.office_ereignis(new.projekt_id, 'produkte', 'neu', v_name, d, 'person', new.id::text, 'produkte', v_name);
      return new;
    end if;
    if new.status is distinct from old.status then
      d := d || jsonb_build_object('status', jsonb_build_object('alt', old.status, 'neu', new.status)); end if;
    if new.code is distinct from old.code then
      d := d || jsonb_build_object('code', jsonb_build_object('alt', old.code, 'neu', new.code)); end if;
    if new.raeume is distinct from old.raeume then
      d := d || jsonb_build_object('raeume', jsonb_build_object('alt', old.raeume, 'neu', new.raeume)); end if;
    if new.menge is distinct from old.menge or new.einheit is distinct from old.einheit then
      d := d || jsonb_build_object('menge', jsonb_build_object(
             'alt', nullif(btrim(coalesce(old.menge::text, '') || ' ' || coalesce(old.einheit, '')), ''),
             'neu', nullif(btrim(coalesce(new.menge::text, '') || ' ' || coalesce(new.einheit, '')), ''))); end if;
    if new.notiz is distinct from old.notiz then
      d := d || jsonb_build_object('notiz', jsonb_build_object('alt', old.notiz, 'neu', new.notiz)); end if;
    if d <> '{}'::jsonb then
      perform private.office_ereignis(new.projekt_id, 'produkte', 'geaendert', v_name, d, 'person', new.id::text);
    end if;
  exception when others then
    raise warning 'office_ereignis_produkte: %', sqlerrm;
  end;
  return coalesce(new, old);
end
$$;
revoke all on function private.office_ereignis_produkte() from public, anon, authenticated;
create trigger office_ereignis_produkte after insert or update or delete on public.office_produkt_verwendungen
  for each row execute function private.office_ereignis_produkte();
