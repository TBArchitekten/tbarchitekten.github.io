-- TBA Office · Der Server liest wieder mit (23.12.2026, Claude): Reparatur zu 20261223081500.
--
-- minds_reconcile_work_ingest läuft mit den Rechten des Dienstes, und der sieht das Schema private nicht. Die neue Fassung fragte dort nach
-- der Endung einer Datei und brach deshalb seit 08:41 bei jedem Lauf ab; der Browser las weiter. Die Endungen stehen jetzt in der Funktion
-- selbst. Sonst ist sie dieselbe; keine Tabelle und keine Rechte ändern sich.
create or replace function public.minds_reconcile_work_ingest(p_limit integer default 1, p_docling_ready boolean default false)
returns jsonb
language plpgsql
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_limit integer:=greatest(1,least(coalesce(p_limit,1),2));
  v_resumed integer:=0;
  v_found integer:=0;
  v_waiting integer:=0;
begin
  with ready as (
    select q.id,q.file_id from public.minds_work_ingest_queue q
    join public.minds_work_files f on f.id=q.file_id
    where q.status='waiting_parser'
      and q.last_error in ('docling_required_large_source','needs_private_docling_image')
      and f.size_bytes<=50331648
      and (p_docling_ready or lower(f.name) ~ '[.]pdf$' or f.size_bytes<=20971520)
      and (p_docling_ready or lower(f.name) !~ '[.]pdf$' or q.updated_at<now()-interval '3 days')
    order by q.updated_at,q.id
    for update of q skip locked limit v_limit
  ), resumed as (
    update public.minds_work_ingest_queue q
    set status='queued',attempts=0,last_error=null,locked_at=null,
      completed_at=null,next_attempt_at=now(),updated_at=now()
    from ready where q.id=ready.id returning q.file_id
  ), updated as (
    update public.minds_work_files f set index_status='queued',updated_at=now()
    from resumed where f.id=resumed.file_id returning f.id
  )
  select count(*)::integer into v_resumed from resumed;

  -- Never requeue a completed source merely because it is historic.
  -- Only originals without any receipt are discovered; this is bounded.
  with candidates as (
    select f.id,f.project_id,f.user_id,f.name,f.size_bytes
    from public.minds_work_files f
    where f.index_status='stored' and f.project_id is not null
      and not exists(select 1 from public.minds_work_ingest_queue q where q.file_id=f.id)
      and (f.created_at<now()-interval '10 minutes' or lower(f.name) !~ '[.](pdf|png|jpg|jpeg|webp|gif|docx|pptx|txt|md|eml|msg)$')
    order by f.created_at,f.id
    for update of f skip locked
    limit v_limit
  ), classified as (
    select c.*,
      case
        when lower(c.name) !~ '[.](pdf|doc|docx|xls|xlsx|ppt|pptx|txt|md|csv|rtf|eml|png|jpg|jpeg|ifc)$'
          then 'needs_format_reader'
        when c.size_bytes>50331648 then 'needs_larger_worker'
        when c.size_bytes>20971520 and lower(c.name) !~ '[.]pdf$' then 'docling_required_large_source'
        else null
      end as deferred_reason
    from candidates c
  ), inserted as (
    insert into public.minds_work_ingest_queue(
      file_id,project_id,user_id,status,is_backfill,last_error
    )
    select id,project_id,user_id,
      case when deferred_reason is null then 'queued' else 'waiting_parser' end,
      true,deferred_reason from classified
    on conflict(file_id) do nothing
    returning file_id,status
  ), updated as (
    update public.minds_work_files f
    set index_status=i.status,updated_at=now()
    from inserted i where f.id=i.file_id returning f.id
  )
  select count(*)::integer,
     count(*) filter(where status='waiting_parser')::integer
  into v_found,v_waiting from inserted;

  return jsonb_build_object('discovered',v_found,'waiting_parser',v_waiting,'resumed',v_resumed);
end $function$;
revoke all on function public.minds_reconcile_work_ingest(integer, boolean) from public, anon, authenticated;
grant execute on function public.minds_reconcile_work_ingest(integer, boolean) to service_role;
