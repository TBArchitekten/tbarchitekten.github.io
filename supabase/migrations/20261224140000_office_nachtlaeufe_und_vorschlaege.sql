-- 24.12.2026 · Nachtläufe sichtbar, Vorschläge der Projektakte für die Projektleitung, Konten bleiben
--
-- 1. office_systemstatus() zeigt zwei Bereiche mehr: die nächtliche Pflege der Projektakten («akte») und die Wissenspflege
--    («wissen»), mit dem Grund, wenn etwas nicht gelungen ist. Der übrige Text der Funktion ist unverändert.
-- 2. office_akte_vorschlag_entscheiden(): Fristen, Aufgaben und Widersprüche, die die KI vorschlägt, entscheidet die
--    Projektleitung (oder Administration). Bisher galt nur das Konto, unter dem der Vorschlag technisch gespeichert ist.
-- 3. private.office_konto_bleibt(): Ein Konto des Büros wird deaktiviert, nicht gelöscht. An auth.users hängen Aufgaben,
--    Dateien und Projektwissen mit «on delete cascade»; ohne diesen Schutz nähme ein gelöschtes Konto sie mit.
-- Nur Ergänzungen: keine Tabelle, Spalte oder Regel fällt weg, keine Zeile ändert sich.

-- ---------- 1. Systemstatus ----------
create or replace function public.office_systemstatus()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v jsonb := '[]'::jsonb;
  t timestamptz;
  n bigint;
  m bigint;
  k bigint;
  x jsonb;
  med numeric;
begin
  if not (select private.office_is_admin()) then
    raise exception 'Nur für Administratoren.' using errcode = '42501';
  end if;

  -- Romys Heartbeat läuft alle 15 Minuten; ohne erfolgreichen Lauf seit 45 Minuten ist er ausgefallen.
  begin
    select max(r.started_at) filter (where r.status = 'success'),
           count(*) filter (where r.status = 'success' and r.started_at > now() - interval '24 hours'),
           count(*) filter (where r.status not in ('success', 'skipped') and r.started_at > now() - interval '24 hours')
      into t, n, m
      from public.minds_agent_runs r
     where r.feature = 'heartbeat' and r.started_at > now() - interval '48 hours';
    v := v || jsonb_build_array(jsonb_build_object('bereich', 'heartbeat',
      'status', case when t is null or t < now() - interval '45 minutes' then 'fehler'
                     when m > 3 or n < 80 then 'warnung' else 'ok' end,
      'zuletzt_ok', t, 'ok_24h', n, 'fehler_24h', m));
  exception when others then
    v := v || jsonb_build_array(jsonb_build_object('bereich', 'heartbeat', 'status', 'unbekannt'));
  end;

  -- Romys nächtliche Pflege: einmal pro Nacht (nur wenn sie im Office schon gelaufen ist).
  begin
    select max(r.started_at) filter (where r.status = 'success'), count(*)
      into t, n
      from public.minds_agent_runs r
     where r.feature = 'isabella_dream' and r.started_at > now() - interval '30 days';
    if n > 0 then
      v := v || jsonb_build_array(jsonb_build_object('bereich', 'pflege',
        'status', case when t is null or t < now() - interval '30 hours' then 'warnung' else 'ok' end,
        'zuletzt_ok', t));
    end if;
  exception when others then
    v := v || jsonb_build_array(jsonb_build_object('bereich', 'pflege', 'status', 'unbekannt'));
  end;

  -- Nächtliche Pflege der Projektakten (Vorschläge aus neuen Unterlagen). GitHub startet den Lauf manchmal Stunden später,
  -- darum erst nach 40 Stunden. Der Grund steht als festes Wort in metadata.error.code; hier stehen Zahlen, kein Projekt.
  begin
    select count(*), count(*) filter (where s.last_status = 'error'), max(s.last_run_at),
           coalesce(jsonb_agg(distinct s.metadata->'error'->>'code') filter (where s.last_status = 'error'
             and s.metadata->'error'->>'code' ~ '^[a-z0-9_]{3,60}$'), '[]'::jsonb)
      into n, m, t, x
      from public.office_romy_akte_maintenance_state s
      join public.office_projects p on p.id = s.project_id and p.status = 'aktiv'
     where s.updated_at > now() - interval '14 days';
    if n > 0 then
      v := v || jsonb_build_array(jsonb_build_object('bereich', 'akte',
        'status', case when m > 0 and m = n then 'fehler'
                       when m > 0 or t is null or t < now() - interval '40 hours' then 'warnung' else 'ok' end,
        'zuletzt_ok', t, 'projekte', n, 'gescheitert', m, 'gruende', x));
    end if;
  exception when others then
    v := v || jsonb_build_array(jsonb_build_object('bereich', 'akte', 'status', 'unbekannt'));
  end;

  -- Wissenspflege des Projektwissens (nachts alle zehn Minuten): Läufe und Schritte, die nicht gelungen sind, mit dem Grund.
  begin
    with nacht as (
      select l.status, l.beendet_am, l.zahlen from public.office_wissen_pflege_laeufe l where l.begonnen_am > now() - interval '30 hours'
    )
    select count(*), count(*) filter (where nacht.status = 'fehler'), max(nacht.beendet_am) filter (where nacht.status <> 'fehler'),
           coalesce(sum(case when nacht.zahlen->>'fehler' ~ '^[0-9]{1,6}$' then (nacht.zahlen->>'fehler')::int else 0 end), 0),
           coalesce((select jsonb_agg(g.grund order by g.grund) from (
             select distinct substr(z.key, 7) as grund from nacht n2, jsonb_each(n2.zahlen) z where z.key ~ '^grund_[a-z0-9_]{3,40}$') g), '[]'::jsonb)
      into n, m, t, k, x
      from nacht;
    if n > 0 then
      v := v || jsonb_build_array(jsonb_build_object('bereich', 'wissen',
        'status', case when m = n then 'fehler' when m > 0 or k > 3 then 'warnung' else 'ok' end,
        'zuletzt_ok', t, 'laeufe', n, 'gescheitert', m, 'schritte_fehler', k, 'gruende', x));
    elsif exists (select 1 from public.office_wissen_pflege_laeufe l where l.begonnen_am > now() - interval '30 days') then
      v := v || jsonb_build_array(jsonb_build_object('bereich', 'wissen', 'status', 'warnung', 'laeufe', 0));
    end if;
  exception when others then
    v := v || jsonb_build_array(jsonb_build_object('bereich', 'wissen', 'status', 'unbekannt'));
  end;

  -- Zeitpläne der Datenbank (aktive Cron-Jobs): Fehler in 24 Stunden; minütliche Jobs, die eine Stunde nicht liefen;
  -- tägliche, die 26 Stunden nicht liefen.
  begin
    with laeufe as (
      select d.jobid, max(d.start_time) as zuletzt,
             (array_agg(d.status order by d.start_time desc))[1] as letzter,
             count(*) filter (where d.status <> 'succeeded' and d.start_time > now() - interval '24 hours') as fehler
        from cron.job_run_details d
       where d.start_time > now() - interval '7 days'
       group by d.jobid
    ), jobs as (
      select j.jobname, j.schedule, l.zuletzt, l.letzter, coalesce(l.fehler, 0) as fehler,
             case when coalesce(l.fehler, 0) > 0 then 'fehler'
                  when l.zuletzt is null then 'ausstehend'
                  when j.schedule ~ '^(\*|\*/[0-9]+) \* \* \* \*$' and l.zuletzt < now() - interval '1 hour' then 'warnung'
                  when l.zuletzt < now() - interval '26 hours' then 'warnung'
                  else 'ok' end as status
        from cron.job j
        left join laeufe l on l.jobid = j.jobid
       where j.active
    )
    select coalesce(jsonb_agg(jsonb_build_object('name', jobname, 'zeitplan', schedule, 'zuletzt', zuletzt,
             'letzter_status', letzter, 'fehler_24h', fehler, 'status', status) order by jobname), '[]'::jsonb)
      into x
      from jobs;
    v := v || jsonb_build_array(jsonb_build_object('bereich', 'zeitplaene',
      'status', case when x @> '[{"status":"fehler"}]' then 'fehler'
                     when x @> '[{"status":"warnung"}]' then 'warnung' else 'ok' end,
      'jobs', x));
  exception when others then
    v := v || jsonb_build_array(jsonb_build_object('bereich', 'zeitplaene', 'status', 'unbekannt'));
  end;

  -- Aufrufe der Datenbank an die Funktionen (pg_net): mehr als fünf fehlgeschlagene in sechs Stunden.
  begin
    select count(*) filter (where r.status_code >= 500 or r.error_msg is not null or r.timed_out), count(*)
      into n, m
      from net._http_response r
     where r.created > now() - interval '6 hours';
    v := v || jsonb_build_array(jsonb_build_object('bereich', 'netz',
      'status', case when n > 5 then 'warnung' else 'ok' end, 'fehlgeschlagen_6h', n, 'gesamt_6h', m));
  exception when others then
    v := v || jsonb_build_array(jsonb_build_object('bereich', 'netz', 'status', 'unbekannt'));
  end;

  -- Mitteilungen aufs iPhone: wartet etwas länger als zehn Minuten oder schlug etwas fehl?
  begin
    select count(*) filter (where p.status = 'gesendet' and p.gesendet_am > now() - interval '24 hours'),
           count(*) filter (where p.status in ('wartet', 'wird_gesendet') and p.created_at < now() - interval '10 minutes'
                              and p.gueltig_bis > now()),
           count(*) filter (where p.status = 'fehlgeschlagen' and p.created_at > now() - interval '24 hours')
      into n, m, k
      from public.office_push_nachrichten p
     where p.created_at > now() - interval '7 days';
    v := v || jsonb_build_array(jsonb_build_object('bereich', 'push',
      'status', case when m > 0 or k > 0 then 'warnung' else 'ok' end,
      'gesendet_24h', n, 'wartet', m, 'fehlgeschlagen_24h', k,
      'geraete', (select count(*) from public.office_push_geraete g where g.aktiv)));
  exception when others then
    v := v || jsonb_build_array(jsonb_build_object('bereich', 'push', 'status', 'unbekannt'));
  end;

  -- Fehler aus dem Browser (24 Stunden): ein Problem, wenn ein Fehler zwei oder mehr Personen trifft oder 20-mal auftritt.
  -- Ausgegeben werden nur Meldung, Seite, Ort und Zahlen, nie wer.
  begin
    with je as (
      select f.fingerabdruck, max(f.nachricht) as nachricht, max(f.seite) as seite, max(f.ort) as ort,
             sum(f.anzahl)::bigint as anzahl, count(distinct f.user_id) as personen
        from public.office_client_fehler f
       where f.letztes_mal > now() - interval '24 hours'
       group by f.fingerabdruck
    )
    select coalesce(sum(je.anzahl), 0), count(*),
           coalesce((select jsonb_agg(jsonb_build_object('nachricht', o.nachricht, 'seite', o.seite, 'ort', o.ort,
                       'anzahl', o.anzahl, 'personen', o.personen) order by o.anzahl desc)
                       from (select * from je order by anzahl desc limit 5) o), '[]'::jsonb),
           count(*) filter (where je.personen >= 2 or je.anzahl >= 20)
      into n, m, x, k
      from je;
    v := v || jsonb_build_array(jsonb_build_object('bereich', 'browserfehler',
      'status', case when k > 0 then 'warnung' else 'ok' end, 'meldungen_24h', n, 'verschiedene_24h', m, 'haeufigste', x));
  exception when others then
    v := v || jsonb_build_array(jsonb_build_object('bereich', 'browserfehler', 'status', 'unbekannt'));
  end;

  -- KI-Verbrauch der letzten 24 Stunden gegen den Median der Tage davor (Office-Funktionen und Romys Motor).
  begin
    with alle as (
      select k2.created_at, k2.total_tokens from public.office_ki_verbrauch k2 where k2.created_at > now() - interval '31 days'
      union all
      select u.created_at, u.total_tokens from public.minds_ai_usage u where u.created_at > now() - interval '31 days'
    ), tage as (
      select (a.created_at at time zone 'Europe/Berlin')::date as tag, sum(a.total_tokens) as tokens
        from alle a
       where (a.created_at at time zone 'Europe/Berlin')::date < (now() at time zone 'Europe/Berlin')::date
       group by 1
    )
    select (select coalesce(sum(a.total_tokens), 0) from alle a where a.created_at > now() - interval '24 hours'),
           (select percentile_cont(0.5) within group (order by tokens) from tage)
      into n, med;
    v := v || jsonb_build_array(jsonb_build_object('bereich', 'ki',
      'status', case when n > 500000 and n > 3 * coalesce(med, 0) then 'warnung' else 'ok' end,
      'tokens_24h', n, 'median_tag', round(coalesce(med, 0))));
  exception when others then
    v := v || jsonb_build_array(jsonb_build_object('bereich', 'ki', 'status', 'unbekannt'));
  end;

  return jsonb_build_object('stand', now(), 'pruefungen', v);
end
$$;

revoke all on function public.office_systemstatus() from public, anon;
grant execute on function public.office_systemstatus() to authenticated;

-- ---------- 2. Vorschläge der Projektakte entscheiden ----------
-- p_status: 'confirmed' (gilt), 'rejected' (verwerfen), 'resolved' (Widerspruch geklärt), 'aufgabe' (als Aufgabe im Planner
-- anlegen; Vorschlag und Karte entstehen in einem Schritt, also nie zweimal). Zurück kommt der Stand danach; war der
-- Vorschlag schon entschieden, bleibt er, wie er ist.
create or replace function public.office_akte_vorschlag_entscheiden(p_id uuid, p_status text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_row public.minds_work_memory%rowtype;
  v_status text;
  v_aufgabe uuid;
  v_bis date;
begin
  if p_status is null or p_status not in ('confirmed', 'rejected', 'resolved', 'aufgabe') then
    raise exception 'Ungültige Entscheidung.' using errcode = '22023';
  end if;
  select * into v_row from public.minds_work_memory m
   where m.id = p_id and m.memory_type in ('deadline', 'commitment', 'open_question') for update;
  if v_row.id is null or not (select private.office_project_team_has_access(v_row.project_id)) then
    raise exception 'Diesen Vorschlag gibt es nicht oder er ist für dieses Konto nicht sichtbar.' using errcode = '42501';
  end if;
  if not (select private.office_leads_project(v_row.project_id)) then
    raise exception 'Entscheiden kann nur die Projektleitung.' using errcode = '42501';
  end if;
  if v_row.status <> 'proposed' then
    return jsonb_build_object('status', v_row.status, 'offen', false);
  end if;
  if p_status = 'aufgabe' then
    if v_row.memory_type <> 'commitment' then
      raise exception 'Nur eine vorgeschlagene Aufgabe wird zur Karte.' using errcode = '22023';
    end if;
    if not exists (select 1 from public.office_projects p where p.id = v_row.project_id and p.status = 'aktiv') then
      raise exception 'Das Projekt ist archiviert.' using errcode = '22023';
    end if;
    begin
      v_bis := coalesce(nullif(v_row.metadata->>'faellig', '')::date, (v_row.occurred_at at time zone 'Europe/Berlin')::date);
    exception when others then v_bis := null;
    end;
    insert into public.isabella_tasks (user_id, project_id, title, notes, due_date, work_status, metadata)
    values (v_uid, v_row.project_id, v_row.title,
            case when coalesce(v_row.metadata->>'quelle', '') <> '' then 'Quelle: ' || (v_row.metadata->>'quelle') else '' end,
            v_bis, 'not_started', jsonb_build_object('source', 'akte_pflege', 'memory_id', v_row.id))
    returning id into v_aufgabe;
  end if;
  v_status := case when p_status = 'aufgabe' then 'confirmed' else p_status end;
  update public.minds_work_memory m
     set status = v_status,
         confirmed_at = case when v_status = 'confirmed' then now() else m.confirmed_at end,
         updated_at = now(),
         metadata = m.metadata || jsonb_build_object('entschieden_von', v_uid, 'entschieden_am', now())
                    || case when v_aufgabe is null then '{}'::jsonb else jsonb_build_object('task_id', v_aufgabe) end
   where m.id = v_row.id;
  return jsonb_build_object('status', v_status, 'offen', true, 'aufgabe', v_aufgabe);
end $$;
revoke all on function public.office_akte_vorschlag_entscheiden(uuid, text) from public, anon;
grant execute on function public.office_akte_vorschlag_entscheiden(uuid, text) to authenticated;
comment on function public.office_akte_vorschlag_entscheiden(uuid, text) is
  'Fristen, Aufgaben und Widersprüche, die die KI für die Projektakte vorschlägt: entscheidet die Projektleitung oder Administration.';

-- ---------- 3. Konten bleiben ----------
-- Wer das Büro verlässt, wird deaktiviert (Mitglieder). Soll ein Konto wirklich weg, etwa auf Wunsch der Person, werden zuerst
-- ihre Aufgaben, Dateien und Beiträge übertragen; danach erlaubt in derselben Transaktion
--   select set_config('office.konto_loeschen', '<user_id>', true);
-- genau dieses eine Löschen.
create or replace function private.office_konto_bleibt() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(current_setting('office.konto_loeschen', true), '') = old.user_id::text then
    return old;
  end if;
  raise exception 'Konten werden im Office deaktiviert, nicht gelöscht: An diesem Konto hängen Aufgaben, Dateien und Projektwissen.'
    using errcode = '23503', hint = 'Office → Mitglieder → deaktivieren.';
end $$;
revoke all on function private.office_konto_bleibt() from public, anon, authenticated;
create trigger office_members_konto_bleibt before delete on public.office_members
  for each row execute function private.office_konto_bleibt();
