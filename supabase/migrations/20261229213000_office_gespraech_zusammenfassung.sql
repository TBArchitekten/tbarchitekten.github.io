-- Die Zusammenfassung des älteren Gesprächs mit dem Assistenten lässt sich speichern (29.12.2026, Nachprüfung).
-- Ist ein Gespräch lang geworden, fasst der Assistent den älteren Teil zusammen und legt ihn mit dieser Funktion ab.
-- Sie kam aus Window, wo jede Person ihre Tabellen selbst beschreibt. Im Office lesen die Mitglieder
-- minds_memory_flushes und isabella_memories nur (20261108203000), darum scheiterte das Ablegen jedes Mal, und die
-- Zusammenfassung wurde bei der nächsten Nachricht von neuem gemacht. Jetzt schreibt die Funktion selbst: nach denselben
-- Prüfungen wie bisher, nur für ein angemeldetes Mitglied und nur für dessen eigenes Gespräch. An den Tabellen ändert
-- sich nichts, direkt beschreiben kann sie weiterhin niemand.
begin;

create or replace function public.minds_save_memory_checkpoint(p_agent text, p_conversation_id uuid, p_message_ids uuid[], p_summary text, p_open_loops jsonb default '[]'::jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  u uuid := auth.uid(); prior public.minds_memory_flushes; saved public.minds_memory_flushes; expected uuid[]; last_at timestamptz; last_id uuid;
begin
  if u is null then raise exception 'Authentication required'; end if;
  if not private.office_is_member() then raise exception 'Office membership required' using errcode = '42501'; end if;
  if p_agent <> 'isabella' or coalesce(cardinality(p_message_ids), 0) not between 1 and 100 or length(trim(coalesce(p_summary, ''))) = 0
     or jsonb_typeof(coalesce(p_open_loops, '[]'::jsonb)) <> 'array' then raise exception 'Invalid checkpoint'; end if;
  if not exists (select 1 from public.conversations c where c.id = p_conversation_id and c.user_id = u and c.app_scope = p_agent) then raise exception 'Conversation not accessible'; end if;
  perform pg_advisory_xact_lock(hashtextextended(u::text || p_agent || p_conversation_id::text, 0));
  last_id := p_message_ids[cardinality(p_message_ids)];
  select * into saved from public.minds_memory_flushes f where f.user_id = u and f.agent = p_agent and f.conversation_id = p_conversation_id and f.checkpoint_message_id = last_id;
  if found then
    if saved.source_message_ids <> p_message_ids then raise exception 'Checkpoint coverage conflict'; end if;
    return to_jsonb(saved);
  end if;
  select * into prior from public.minds_memory_flushes f where f.user_id = u and f.agent = p_agent and f.conversation_id = p_conversation_id and f.status = 'active'
    order by f.checkpoint_message_at desc, f.checkpoint_message_id desc limit 1;
  -- Lückenlos: genau die nächsten Nachrichten nach der vorigen Zusammenfassung.
  select array_agg(q.id order by q.created_at, q.id) into expected from (
    select m.id, m.created_at from public.conversation_messages m where m.user_id = u and m.conversation_id = p_conversation_id
      and (prior.id is null or (m.created_at, m.id) > (prior.checkpoint_message_at, coalesce(prior.checkpoint_message_id, '00000000-0000-0000-0000-000000000000'::uuid)))
    order by m.created_at, m.id limit cardinality(p_message_ids)
  ) q;
  if expected is distinct from p_message_ids then raise exception 'Checkpoint must cover the next contiguous messages'; end if;
  select m.created_at into last_at from public.conversation_messages m where m.id = last_id and m.user_id = u;
  insert into public.minds_memory_flushes(user_id, agent, conversation_id, checkpoint_message_at, checkpoint_message_id, source_message_ids, summary, open_loops, provenance)
  values (u, p_agent, p_conversation_id, last_at, last_id, p_message_ids, p_summary, coalesce(p_open_loops, '[]'::jsonb),
    jsonb_build_object('type', 'derived_checkpoint', 'source', 'conversation', 'accepted_fact', false, 'message_count', cardinality(p_message_ids))) returning * into saved;
  insert into public.isabella_memories(user_id, kind, subject, content, status, confidence, source, metadata, client_key)
  values (u, 'episodic', 'conversation checkpoint', p_summary, 'active', 0.65, 'compaction_flush',
    jsonb_build_object('derived', true, 'accepted_fact', false, 'conversation_id', p_conversation_id, 'checkpoint_message_at', last_at, 'checkpoint_message_id', last_id, 'flush_id', saved.id),
    'flush:' || p_conversation_id || ':' || last_id)
  on conflict (user_id, client_key) do update set content = excluded.content, metadata = excluded.metadata, updated_at = now();
  return to_jsonb(saved);
end $function$;

revoke all on function public.minds_save_memory_checkpoint(text, uuid, uuid[], text, jsonb) from public, anon;
grant execute on function public.minds_save_memory_checkpoint(text, uuid, uuid[], text, jsonb) to authenticated, service_role;

-- «Systemstatus» zeigt einen Bereich mehr («gespraeche»): So bleibt ein solcher Fehler nicht wieder wochenlang unbemerkt. Der
-- übrige Text der Funktion ist unverändert.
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

  -- Die Gespräche der letzten sieben Tage: Antworten, die scheiterten, und Zusammenfassungen des älteren Teils, die sich nicht
  -- ablegen ließen. Zahlen, keine Person und kein Inhalt.
  begin
    select count(*) filter (where r.feature = 'isabella_chat'),
           count(*) filter (where r.feature = 'isabella_chat' and r.status = 'error'),
           count(*) filter (where r.feature = 'memory_checkpoint' and r.status = 'error'),
           max(r.started_at) filter (where r.feature = 'isabella_chat' and r.status = 'success')
      into k, n, m, t
      from public.minds_agent_runs r
     where r.feature in ('isabella_chat', 'memory_checkpoint') and r.started_at > now() - interval '7 days';
    if k + m > 0 then
      v := v || jsonb_build_array(jsonb_build_object('bereich', 'gespraeche',
        'status', case when n * 2 > k then 'fehler' when n + m > 0 then 'warnung' else 'ok' end,
        'zuletzt_ok', t, 'antworten', k, 'gescheitert', n, 'zusammenfassungen', m));
    end if;
  exception when others then
    v := v || jsonb_build_array(jsonb_build_object('bereich', 'gespraeche', 'status', 'unbekannt'));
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

commit;
