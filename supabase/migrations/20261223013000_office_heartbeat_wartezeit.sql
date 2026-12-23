-- TBA Office · Der Heartbeat wartet lange genug (23.12.2026, Claude; Durchsicht vom 22.12.2026).
--
-- Als einziger Zeitplan nannte office_romy_heartbeat_15m_v1 keine Wartezeit; dann gilt die von pg_net, fünf Sekunden. Der Heartbeat braucht
-- je nach Zahl der Personen drei bis sechs. Er lief immer bis zum Ende, aber jeder dritte Aufruf stand danach als abgebrochen in den
-- Protokollen und verdeckte dort echte Fehler. Jetzt dreißig Sekunden wie bei den anderen; Zeitplan, Adresse und Geheimnis bleiben.
do $heartbeat$
begin
  if to_regclass('cron.job') is not null
     and to_regprocedure('net.http_post(text,jsonb,jsonb,jsonb,integer)') is not null then
    -- Geändert wird genau dieser Zeitplan, nichts anderes an ihm und kein zweiter.
    perform cron.alter_job(job_id:=j.jobid, command:=
      $dispatch$
      select net.http_post(
        url:=u.value,
        headers:='{"Content-Type":"application/json"}'::jsonb,
        body:=jsonb_build_object('secret',s.value),
        timeout_milliseconds:=30000
      )
      from public.isabella_runtime_secrets u
      join public.isabella_runtime_secrets s on s.key='heartbeat_runner'
      where u.key='heartbeat_url' and length(u.value)>0 and length(s.value)>0;
      $dispatch$)
    from cron.job j where j.jobname='office_romy_heartbeat_15m_v1';
  end if;
end
$heartbeat$;
