-- Der Zeitplan des Chats im Hintergrund entfällt (29.12.2026, mit Window). Seit dem 11.11.2026 fragt keine App mehr nach dem
-- Weg «durable», trotzdem sah isabella-chat-runner jede Minute in minds_chat_jobs nach. Nur der Zeitplan geht; die Tabelle
-- (leer), ihre Regeln und der Schlüssel des Läufers bleiben.
do $$
begin
  if exists (select 1 from cron.job where jobname = 'office_romy_chat_runner_v1') then
    perform cron.unschedule('office_romy_chat_runner_v1');
  end if;
end $$;
