-- TBA Office · Der Zeitplan des alten Läufers der Missionen wird entfernt (Gari, 08.12.2026: «Te doy el ok»).
-- Seit dem 07.11.2026 pausiert; seine Funktion office-romy-mission-runner ist seit dem 08.12.2026 aus Supabase entfernt.
-- Nur dieser eine Eintrag; die übrigen Zeitpläne, die Tabellen der Missionen und ihre Daten bleiben unverändert.
select cron.unschedule(jobid) from cron.job where jobname='office-romy-mission-runner';
