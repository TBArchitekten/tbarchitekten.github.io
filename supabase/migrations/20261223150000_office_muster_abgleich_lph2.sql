-- TBA Office · Musterabgleich auch für die Karten der LPH 1 und 2 (23.12.2026, Claude).
--
-- Seit 22.12.2026 vergleicht der nächtliche Musterabgleich auch die Bibliothek LPH 1 und 2. Diese Funktion kannte ihre Herkunft noch nicht und ließ die
-- Vorschläge dazu ohne ein Wort fallen. Dazu nennt die Nachricht jetzt auch diese Bibliothek und die Karten je Vergabe (VE05.S2 …) richtig. Sonst steht
-- alles wie in 20261221030000. Keine Daten ändern sich.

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
  v_bib text;
  v_bibs integer;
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
         and t.metadata->>'source' in ('lph2-aufgabenbibliothek', 'lph3-aufgabenbibliothek', 'lph5-aufgabenbibliothek', 'lph67-aufgabenbibliothek')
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
    -- Welche Bibliotheken (am Code der Karte: L1 und L2, L3, L5, L6 und L7; VE05.S2 ist eine Karte je Vergabe).
    select string_agg(x.bib, ', ' order by x.bib), count(*) into v_bib, v_bibs
      from (select distinct case left(a.task_code, 2) when 'L1' then 'LPH 1 und 2' when 'L2' then 'LPH 1 und 2' when 'L3' then 'LPH 3' when 'L5' then 'LPH 5' when 'L6' then 'LPH 6 und 7'
                                 when 'L7' then 'LPH 6 und 7' when 'VE' then 'LPH 6 und 7' else 'des Büros' end as bib
              from public.office_muster_abgleich a where a.id = any(v_ids)) x;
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
    v_text := case when coalesce(v_bibs, 0) > 1 then 'Die Aufgabenbibliotheken ' || v_bib || ' haben neue Fassungen. In '
                   else 'Die Aufgabenbibliothek ' || coalesce(v_bib, 'des Büros') || ' hat neue Fassungen. In ' end || v_ort || ' steht bei '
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
