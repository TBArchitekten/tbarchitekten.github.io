-- TBA Office · Aufbewahrung der Projekt-Ereignisse: 180 Tage (Garis OK vom 29.11.2026).
-- Gelöscht wird, was zuletzt vor mehr als 180 Tagen geändert wurde; die eigentlichen Aufgaben, Pläne, Listen und
-- Dateien bleiben unberührt, es geht nur um die kurzen Hinweise für den Assistenten. Täglich 03:29 UTC per Cron, nur
-- dort, wo pg_cron besteht (Office-Supabase), und nie doppelt.

create or replace function private.office_projekt_ereignisse_aufraeumen()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_n integer;
begin
  delete from public.office_projekt_ereignisse where updated_at < now() - interval '180 days';
  get diagnostics v_n = row_count;
  return v_n;
end
$$;

revoke all on function private.office_projekt_ereignisse_aufraeumen() from public, anon, authenticated, service_role;

do $zeitplan$
begin
  if to_regclass('cron.job') is null or to_regprocedure('cron.schedule(text,text,text)') is null then
    return;
  end if;
  if not exists (select 1 from cron.job where jobname = 'office_projekt_ereignisse_aufraeumen_v1') then
    perform cron.schedule('office_projekt_ereignisse_aufraeumen_v1', '29 3 * * *',
      'select private.office_projekt_ereignisse_aufraeumen()');
  end if;
end
$zeitplan$;
