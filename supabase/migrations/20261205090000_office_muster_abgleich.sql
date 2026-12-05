-- TBA Office · Musterabgleich (05.12.2026, Claude, auf Wunsch von Gari: «habrá que ver si hay una forma de que con
-- nueva info esto se actualice solo … ¿no sería esto algo que podría/debería de encargarse Samantha?»; «Sí construye este
-- aviso de puntos desactualizados»).
-- Bekommt ein Prüfpunkt in der Aufgabenbibliothek LPH 3 eine neue Fassung, steht in den Karten laufender Projekte noch die
-- alte. Die Funktion office-muster-abgleich findet diese Stellen jede Nacht ohne KI (gleicher Code, derselbe Punkt, anderer
-- Text) und übergibt sie office_muster_abgleich_schreiben. Die Datenbank legt sie hier ab, schließt, was nicht mehr stimmt,
-- und schreibt der Projektleitung eine Nachricht des Assistenten in ihren Chat, mit einem Vorschlag (vorher und nachher)
-- und einer Mitteilung aufs Telefon. Übernehmen oder ablehnen kann nur die Projektleitung (oder die Administration):
-- office_muster_uebernehmen ersetzt den Text nur, wo noch genau der alte steht, und lässt Häkchen, Reihenfolge und eigene
-- Punkte, wie sie sind. Lesen darf das Projektteam; niemand schreibt direkt. Nichts hier ändert eine Karte ohne diese
-- Bestätigung.

begin;

create table public.office_muster_abgleich (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.office_projects(id) on delete cascade,
  task_id uuid not null references public.isabella_tasks(id) on delete cascade,
  task_code text not null check (char_length(task_code) between 1 and 40),
  task_titel text not null check (char_length(task_titel) between 1 and 300),
  punkt_id text not null check (char_length(punkt_id) between 1 and 60),
  alt text not null check (char_length(alt) between 1 and 2000),
  neu text not null check (char_length(neu) between 1 and 2000),
  -- Ob der Punkt beim Finden abgehakt war (nur zur Anzeige; das Übernehmen lässt das Häkchen, wie es dann ist).
  abgehakt boolean not null default false,
  bibliothek text not null check (char_length(bibliothek) between 1 and 80),
  -- Derselbe neue Text für denselben Punkt derselben Karte ist derselbe Befund (_office/muster-abgleich.mjs, schluessel):
  -- abgelehnt oder übernommen kommt er nicht wieder, erst eine weitere neue Fassung.
  schluessel text not null unique check (schluessel ~ '^[0-9a-f]{40}$'),
  status text not null default 'offen' check (status in ('offen', 'uebernommen', 'abgelehnt', 'erledigt')),
  erledigt_grund text check (erledigt_grund in ('uebernommen', 'abgelehnt', 'nicht_mehr_aktuell', 'karte_geaendert')),
  erledigt_am timestamptz,
  erledigt_von uuid references auth.users(id) on delete set null,
  nachricht_id uuid references public.conversation_messages(id) on delete set null,
  created_at timestamptz not null default now()
);
create index office_muster_abgleich_projekt on public.office_muster_abgleich (project_id, status);
create index office_muster_abgleich_karte on public.office_muster_abgleich (task_id, status);
create index office_muster_abgleich_von on public.office_muster_abgleich (erledigt_von);
create index office_muster_abgleich_nachricht on public.office_muster_abgleich (nachricht_id);
comment on table public.office_muster_abgleich is
  'Prüfpunkte laufender Projektkarten, die in der Aufgabenbibliothek eine neue Fassung haben. Schreibt nur office-muster-abgleich; liest das Projektteam; entscheidet die Projektleitung.';

alter table public.office_muster_abgleich enable row level security;
create policy office_muster_abgleich_lesen on public.office_muster_abgleich
  for select to authenticated using ((select private.office_project_team_has_access(project_id)));
-- Alles entziehen, dann nur Lesen geben: so schreibt kein Mitglied direkt.
revoke all on public.office_muster_abgleich from anon, authenticated;
grant select on public.office_muster_abgleich to authenticated;

-- Wer entscheidet: die Projektleitung des Projekts, sonst die Administration.
create or replace function private.office_muster_darf(p_project uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.office_is_admin(), false)
      or exists (select 1 from public.office_projects p where p.id = p_project and p.projektleiter_id = (select auth.uid()));
$$;
revoke all on function private.office_muster_darf(uuid) from public, anon, authenticated;

-- Ist über alle Punkte einer Nachricht entschieden, zeigt die Nachricht das auch nach dem Neuladen und auf jedem Gerät
-- (review_state; der Chat des Office wird aus der Datenbank aufgebaut): übernommen, wenn etwas übernommen wurde; verworfen,
-- wenn abgelehnt; sonst überholt (die Karten haben sich inzwischen selbst geändert).
create or replace function private.office_muster_nachricht_abschliessen(p_nachrichten uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_ueber integer;
  v_ab integer;
begin
  for v_id in select distinct x from unnest(coalesce(p_nachrichten, '{}'::uuid[])) as x where x is not null loop
    continue when exists (select 1 from public.office_muster_abgleich a where a.nachricht_id = v_id and a.status = 'offen');
    select count(*) filter (where a.status = 'uebernommen'), count(*) filter (where a.status = 'abgelehnt') into v_ueber, v_ab
      from public.office_muster_abgleich a where a.nachricht_id = v_id;
    update public.conversation_messages m
       set metadata = m.metadata || jsonb_build_object('review_state',
             case when v_ueber > 0 then 'applied_verified' when v_ab > 0 then 'rejected' else 'superseded' end)
     where m.id = v_id and m.role = 'assistant' and m.metadata->>'source' = 'muster_abgleich' and not (m.metadata ? 'review_state');
  end loop;
end
$$;
revoke all on function private.office_muster_nachricht_abschliessen(uuid[]) from public, anon, authenticated;

-- Übernehmen: nur die Projektleitung (oder die Administration). Ersetzt den Text nur, wo in der offenen Karte desselben
-- Projekts noch genau der alte steht; Häkchen, Reihenfolge und eigene Punkte bleiben. Steht dort inzwischen etwas anderes,
-- bleibt es, und der Vorschlag ist erledigt («karte_geaendert»).
create or replace function public.office_muster_uebernehmen(p_ids uuid[])
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  r record;
  v_ok integer := 0;
  v_weg integer := 0;
  v_nachrichten uuid[] := '{}';
begin
  if v_uid is null then raise exception 'nicht_angemeldet' using errcode = '42501'; end if;
  if coalesce(cardinality(p_ids), 0) = 0 or cardinality(p_ids) > 200 then raise exception 'ungueltig' using errcode = '22023'; end if;
  for r in select a.* from public.office_muster_abgleich a
            where a.id = any(p_ids) and a.status = 'offen' order by a.task_id, a.punkt_id for update of a loop
    if not private.office_muster_darf(r.project_id) then raise exception 'kein_zugriff' using errcode = '42501'; end if;
    update public.isabella_tasks t
       set checklist = (select jsonb_agg(case when x.e->>'id' = r.punkt_id and x.e->>'text' = r.alt
                                              then jsonb_set(x.e, '{text}', to_jsonb(r.neu)) else x.e end order by x.o)
                          from jsonb_array_elements(t.checklist) with ordinality as x(e, o)),
           updated_at = now()
     where t.id = r.task_id and t.project_id = r.project_id and t.completed_at is null and t.archived_at is null
       and jsonb_typeof(t.checklist) = 'array'
       and exists (select 1 from jsonb_array_elements(t.checklist) e where e->>'id' = r.punkt_id and e->>'text' = r.alt);
    if found then
      update public.office_muster_abgleich set status = 'uebernommen', erledigt_grund = 'uebernommen', erledigt_am = now(), erledigt_von = v_uid where id = r.id;
      v_ok := v_ok + 1;
    else
      update public.office_muster_abgleich set status = 'erledigt', erledigt_grund = 'karte_geaendert', erledigt_am = now(), erledigt_von = v_uid where id = r.id;
      v_weg := v_weg + 1;
    end if;
    v_nachrichten := array_append(v_nachrichten, r.nachricht_id);
  end loop;
  perform private.office_muster_nachricht_abschliessen(v_nachrichten);
  return jsonb_build_object('uebernommen', v_ok, 'nicht_mehr_aktuell', v_weg);
end
$$;
revoke all on function public.office_muster_uebernehmen(uuid[]) from public, anon;
grant execute on function public.office_muster_uebernehmen(uuid[]) to authenticated;

-- Ablehnen: der alte Text bleibt; derselbe Vorschlag kommt nicht wieder (erst eine weitere neue Fassung der Bibliothek).
create or replace function public.office_muster_ablehnen(p_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  r record;
  v_n integer := 0;
  v_nachrichten uuid[] := '{}';
begin
  if v_uid is null then raise exception 'nicht_angemeldet' using errcode = '42501'; end if;
  if coalesce(cardinality(p_ids), 0) = 0 or cardinality(p_ids) > 200 then raise exception 'ungueltig' using errcode = '22023'; end if;
  for r in select a.* from public.office_muster_abgleich a where a.id = any(p_ids) and a.status = 'offen' for update of a loop
    if not private.office_muster_darf(r.project_id) then raise exception 'kein_zugriff' using errcode = '42501'; end if;
    update public.office_muster_abgleich set status = 'abgelehnt', erledigt_grund = 'abgelehnt', erledigt_am = now(), erledigt_von = v_uid where id = r.id;
    v_n := v_n + 1;
    v_nachrichten := array_append(v_nachrichten, r.nachricht_id);
  end loop;
  perform private.office_muster_nachricht_abschliessen(v_nachrichten);
  return v_n;
end
$$;
revoke all on function public.office_muster_ablehnen(uuid[]) from public, anon;
grant execute on function public.office_muster_ablehnen(uuid[]) to authenticated;

-- Der nächtliche Lauf (nur der Dienst): neue Befunde ablegen, Überholtes schließen, offene Punkte bei einem Wechsel der
-- Projektleitung der neuen vorlegen, und je Projekt mit noch nicht vorgelegten Punkten eine Nachricht an die Projektleitung
-- in ihren Chat (höchstens 30 Punkte; die übrigen folgen in der nächsten Nacht) und eine Mitteilung zu ihren Zeiten.
create or replace function public.office_muster_abgleich_schreiben(p_befunde jsonb, p_karten uuid[], p_bibliothek text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_jetzt timestamptz := now();
  v_neu integer := 0;
  v_zu integer := 0;
  v_nachrichten integer := 0;
  r record;
  v_ids uuid[];
  v_punkte jsonb;
  v_n integer;
  v_k integer;
  v_rest integer;
  v_conv uuid;
  v_mid uuid;
  v_ort text;
  v_text text;
  v_name text;
  v_wann timestamptz;
begin
  if jsonb_typeof(coalesce(p_befunde, '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(p_befunde, '[]'::jsonb)) > 5000 then
    raise exception 'ungueltig' using errcode = '22023';
  end if;

  -- 1. Neue Befunde (nur offene Karten aktiver Projekte, die aus der Bibliothek kommen).
  insert into public.office_muster_abgleich (project_id, task_id, task_code, task_titel, punkt_id, alt, neu, abgehakt, bibliothek, schluessel)
  select t.project_id, t.id, left(coalesce(nullif(t.metadata->'office_planner'->>'task_code', ''), '?'), 40),
         left(coalesce(nullif(btrim(t.title), ''), 'Karte'), 300), b.punkt_id, b.alt, b.neu, coalesce(b.abgehakt, false),
         left(coalesce(nullif(btrim(p_bibliothek), ''), 'unbekannt'), 80), b.schluessel
    from jsonb_to_recordset(coalesce(p_befunde, '[]'::jsonb)) as b(task_id uuid, punkt_id text, alt text, neu text, abgehakt boolean, schluessel text)
    join public.isabella_tasks t on t.id = b.task_id and t.completed_at is null and t.archived_at is null
         and t.metadata->>'source' = 'lph3-aufgabenbibliothek'
    join public.office_projects p on p.id = t.project_id and p.status = 'aktiv'
   where char_length(b.punkt_id) between 1 and 60 and char_length(b.alt) between 1 and 2000
     and char_length(b.neu) between 1 and 2000 and b.schluessel ~ '^[0-9a-f]{40}$'
  on conflict (schluessel) do nothing;
  get diagnostics v_neu = row_count;

  -- 2. Was nicht mehr stimmt: geprüfte Karten ohne diesen Befund (Text inzwischen von Hand geändert, oder die Bibliothek hat
  --    eine weitere Fassung), oder Karten, die erledigt, archiviert oder in keinem aktiven Projekt mehr sind (gelöschte
  --    Karten nehmen ihre Befunde selbst mit).
  update public.office_muster_abgleich a
     set status = 'erledigt', erledigt_grund = 'nicht_mehr_aktuell', erledigt_am = v_jetzt
   where a.status = 'offen'
     and not exists (select 1 from jsonb_to_recordset(coalesce(p_befunde, '[]'::jsonb)) as b(schluessel text) where b.schluessel = a.schluessel)
     and (a.task_id = any(coalesce(p_karten, '{}'::uuid[]))
          or not exists (select 1 from public.isabella_tasks t join public.office_projects p on p.id = t.project_id and p.status = 'aktiv'
                          where t.id = a.task_id and t.completed_at is null and t.archived_at is null));
  get diagnostics v_zu = row_count;
  perform private.office_muster_nachricht_abschliessen(array(
    select distinct a.nachricht_id from public.office_muster_abgleich a
     where a.erledigt_am = v_jetzt and a.erledigt_grund = 'nicht_mehr_aktuell' and a.nachricht_id is not null));

  -- 3. Wechselt die Projektleitung, liegt der offene Vorschlag bei der neuen: Punkte, deren Nachricht jemand anderem gehört,
  --    werden neu vorgelegt; die alte Nachricht verliert ihren Knopf.
  with weg as (
    update public.office_muster_abgleich a set nachricht_id = null
      from public.conversation_messages m, public.office_projects p
     where a.status = 'offen' and m.id = a.nachricht_id and p.id = a.project_id and p.projektleiter_id is distinct from m.user_id
    returning m.id as mid
  )
  update public.conversation_messages m set metadata = m.metadata || '{"review_state":"superseded"}'::jsonb
   where m.id in (select mid from weg) and not (m.metadata ? 'review_state');

  -- 4. Je Projekt mit (aktiver) Projektleitung und noch nicht vorgelegten Punkten: eine Nachricht.
  for r in select a.project_id, p.projektleiter_id as leitung, btrim(coalesce(p.number, '') || ' ' || coalesce(p.name, '')) as ort,
                  count(*) as offen
             from public.office_muster_abgleich a join public.office_projects p on p.id = a.project_id and p.status = 'aktiv'
            where a.status = 'offen' and a.nachricht_id is null and p.projektleiter_id is not null
              and exists (select 1 from public.office_members om where om.user_id = p.projektleiter_id and om.is_active)
            group by a.project_id, p.projektleiter_id, p.number, p.name loop
    select array_agg(x.id order by x.task_titel, x.punkt_id),
           jsonb_agg(jsonb_build_object('id', x.id, 'karte', x.task_titel, 'punkt_id', x.punkt_id, 'alt', x.alt, 'neu', x.neu,
                                        'abgehakt', x.abgehakt) order by x.task_titel, x.punkt_id),
           count(*), count(distinct x.task_id)
      into v_ids, v_punkte, v_n, v_k
      from (select a.* from public.office_muster_abgleich a where a.project_id = r.project_id and a.status = 'offen'
               and a.nachricht_id is null order by a.task_titel, a.punkt_id limit 30) x;
    v_rest := r.offen - v_n;
    v_ort := coalesce(nullif(r.ort, ''), 'einem Projekt');
    v_name := coalesce(nullif(private.office_assistent_name(r.leitung), ''), 'KI-Assistent');
    select c.id into v_conv from public.conversations c
     where c.user_id = r.leitung and c.app_scope = 'isabella' order by c.updated_at desc limit 1;
    if v_conv is null then
      insert into public.conversations (user_id, app_scope, origin_kind, origin_anchor, title, mode, metadata)
      values (r.leitung, 'isabella', 'global', jsonb_build_object('type', 'assistant', 'id', 'isabella', 'label', v_name),
              v_name, 'memory', '{"app":"romy"}'::jsonb)
      returning id into v_conv;
    end if;
    v_text := 'Die Aufgabenbibliothek LPH 3 hat neue Fassungen. In ' || v_ort || ' steht bei '
           || case when v_n = 1 then 'einem Prüfpunkt' else v_n || ' Prüfpunkten' end || ' in '
           || case when v_k = 1 then 'einer Karte' else v_k || ' Karten' end
           || ' noch der alte Text. Unter «Vorschlag prüfen» siehst du vorher und nachher. Geändert wird erst, wenn du bestätigst; die Häkchen bleiben.'
           || case when v_rest = 1 then ' Ein weiterer folgt in der nächsten Nacht.'
                   when v_rest > 1 then ' Die übrigen ' || v_rest || ' folgen in der nächsten Nacht.' else '' end;
    -- Kanonisch (Fassung 1, im Bereich des Projekts), damit der Assistent die Nachricht im Verlauf sieht, wenn die
    -- Projektleitung dazu fragt; Herkunft «system»: geschrieben hat sie der Abgleich, nicht das Modell.
    insert into public.conversation_messages (user_id, conversation_id, role, content, provisional, metadata, client_key,
      exposure_scope_version, exposure_scope_kind, exposure_scope_ref, exposure_scope_key, provenance_class)
    values (r.leitung, v_conv, 'assistant', v_text, false,
            jsonb_build_object('source', 'muster_abgleich', 'project_id', r.project_id,
              'review_proposals', jsonb_build_array(jsonb_build_object('kind', 'muster_abgleich', 'action', 'update',
                'request_id', gen_random_uuid(), 'project_id', r.project_id, 'project', v_ort,
                'ids', to_jsonb(v_ids), 'punkte', v_punkte))),
            'muster-abgleich:' || r.project_id::text || ':' || gen_random_uuid()::text,
            1, 'project', r.project_id::text, 'project:' || r.project_id::text, 'system')
    returning id into v_mid;
    update public.conversations set updated_at = v_jetzt where id = v_conv;
    update public.office_muster_abgleich set nachricht_id = v_mid where id = any(v_ids);
    v_nachrichten := v_nachrichten + 1;
    -- Mitteilung zu ihren Zeiten (nur mit Gerät); eine Mitteilung hält nie den Vorschlag auf.
    begin
      if private.office_push_hat_ziel(r.leitung) then
        v_wann := private.office_push_zeitpunkt(r.leitung, v_jetzt);
        insert into public.office_push_nachrichten (user_id, art, titel, text, quelle_id, dedupe, naechster_versuch, gueltig_bis)
        values (r.leitung, 'hinweis', left(v_name, 80),
                left('Neue Fassungen aus der Aufgabenbibliothek für ' || v_ort || ': '
                     || case when v_n = 1 then 'ein Prüfpunkt' else v_n || ' Prüfpunkte' end
                     || ' zum Übernehmen. Vorher und nachher stehen im Chat.', 600),
                v_mid, 'muster:' || v_mid::text, v_wann, v_wann + interval '24 hours')
        on conflict (dedupe) do nothing;
      end if;
    exception when others then
      raise warning 'office_muster_abgleich_schreiben: %', sqlerrm;
    end;
  end loop;
  return jsonb_build_object('neu', v_neu, 'geschlossen', v_zu, 'nachrichten', v_nachrichten);
end
$$;
revoke all on function public.office_muster_abgleich_schreiben(jsonb, uuid[], text) from public, anon, authenticated;
grant execute on function public.office_muster_abgleich_schreiben(jsonb, uuid[], text) to service_role;

-- Das Geheimnis des Laufs, in der Datenbank erzeugt (nie im Repository oder im Chat).
insert into public.isabella_runtime_secrets (key, value)
values ('office_muster_abgleich', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
on conflict (key) do nothing;

-- Jede Nacht um 02:23 UTC (03:23 in Augsburg im Winter). Wie die anderen Läufe nur dort, wo pg_cron und pg_net bestehen
-- (Office-Supabase), und nie doppelt.
do $zeitplan$
begin
  if to_regclass('cron.job') is null
     or to_regprocedure('cron.schedule(text,text,text)') is null
     or to_regprocedure('net.http_post(text,jsonb,jsonb,jsonb,integer)') is null then
    return;
  end if;
  if not exists (select 1 from cron.job where jobname = 'office_muster_abgleich_v1') then
    perform cron.schedule('office_muster_abgleich_v1', '23 2 * * *', $job$select net.http_post(
          url:='https://ynzsbemisjvfgbqcqliq.supabase.co/functions/v1/office-muster-abgleich',
          headers:='{"Content-Type":"application/json"}'::jsonb,
          body:=jsonb_build_object('secret',s.value),
          timeout_milliseconds:=60000)
        from public.isabella_runtime_secrets s
        where s.key='office_muster_abgleich' and length(s.value)>0$job$);
  end if;
end
$zeitplan$;

commit;
