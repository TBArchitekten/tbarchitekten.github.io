-- TBA Office · Rechte an Tabellen aufgeräumt, und der Verlauf der Projekte bleibt, ohne Namen (23.12.2026, Claude;
-- Edgar Martínez, 23.12., 07:19: «Concuerdo con lo que tú propones así que hazlo así»).
--
-- 1 · Tabellen aus der ersten Zeit: nur die Rechte, die das Office braucht, wie bei allen neueren.
revoke all on table public.office_project_files, public.office_project_folders, public.office_project_members,
  public.office_task_assignees, public.office_terminplan_sources from anon;
revoke truncate, trigger, references on table public.office_anfragen, public.office_assistent_regeln_verlauf,
  public.office_assistent_wuensche, public.office_aufgaben_arbeitstage, public.office_project_files, public.office_project_folders,
  public.office_project_members, public.office_projekt_ereignisse, public.office_task_assignees, public.office_terminplan_sources
  from authenticated;

-- 2 · Verlauf der Projekte (office_projekt_ereignisse). Bisher war nach 180 Tagen alles weg. Ein Projekt dauert Jahre: Was sich wann
--     geändert hat, ist auch nach zwei Jahren eine Auskunft, die sonst niemand mehr geben kann. Wer es geändert hat, braucht nach einem
--     halben Jahr niemand. Also bleibt die Sache, und die Person geht: das Konto (wer) und die Felder, in denen Namen stehen.
create or replace function private.office_projekt_ereignisse_aufraeumen()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_n integer;
  v_personen constant text[] := array['zustaendig', 'verantwortlich', 'wer', 'person', 'vertretung', 'ansprechpartner', 'teilnehmende',
    'einladende', 'eingeladen', 'beantwortet_von', 'entscheider', 'verfasser', 'protokoll', 'verteiler', 'empfaenger', 'bearbeiter'];
begin
  -- «name» ist in einer Liste eine Person (Teilnehmende des Kick-offs), im Desktop der Name einer Datei.
  update public.office_projekt_ereignisse e
     set wer = null, details = case when e.bereich = 'liste' then (e.details - v_personen) - 'name' else e.details - v_personen end
   where e.updated_at < now() - interval '180 days'
     and (e.wer is not null or e.details ?| v_personen or (e.bereich = 'liste' and e.details ? 'name'));
  get diagnostics v_n = row_count;
  return v_n;
end
$$;
revoke all on function private.office_projekt_ereignisse_aufraeumen() from public, anon, authenticated, service_role;
comment on table public.office_projekt_ereignisse is
  'Was sich in einem Projekt geändert hat, damit der Assistent davon weiß. Nur Auslöser schreiben. Bleibt erhalten; nach 180 Tagen ohne die Person.';
