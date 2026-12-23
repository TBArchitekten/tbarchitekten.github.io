-- TBA Office · Jede Datei wird gelesen, ganz und mit ihren Seiten (23.12.2026, Claude; Edgar Martínez, 23.12., 07:39: «podías cambiarlo
-- para que siempre funcione y pueda leer todo»).
--
-- Bisher las nur der Server, eine Datei alle fünf Minuten, mit einem Modell und einer begrenzten Länge; PDFs über 20 MB und Bilder über
-- 8 MB stellte die Warteschlange zurück, obwohl der Leser sie seit dem 05.12.2026 kann. Jetzt nimmt zuerst der Browser eines
-- Teammitglieds den Text aus der Datei selbst (app/datei-lesen.js): vollständig, mit den echten Seiten, ohne Kosten; nur Scans, Pläne
-- und Fotos sieht dazu das Modell. Ist nach zehn Minuten kein Browser dazugekommen, liest der Server wie bisher, und zwar jede Größe,
-- die er kann. So hat jede Datei zwei Wege.

-- ---------- Wer gerade liest, und was nicht ging ----------
create table public.office_datei_lesungen (
  file_id uuid primary key references public.minds_work_files(id) on delete cascade,
  project_id uuid not null references public.office_projects(id) on delete cascade,
  versuche smallint not null default 0 check (versuche between 0 and 99),
  gesperrt_bis timestamptz,
  fehler text check (fehler is null or char_length(fehler) <= 200),
  updated_at timestamptz not null default now()
);
comment on table public.office_datei_lesungen is
  'Dateien, deren Text der Browser eines Teammitglieds liest: wer gerade dran ist (gesperrt_bis), wie oft, und warum es nicht ging. Geschrieben nur über office_datei_lesen_*.';
alter table public.office_datei_lesungen enable row level security;
revoke all on public.office_datei_lesungen from anon, authenticated;
grant select on public.office_datei_lesungen to authenticated;
create policy office_datei_lesungen_lesen on public.office_datei_lesungen
  for select to authenticated using ((select private.office_project_team_has_access(project_id)));

-- Was der Browser lesen kann. Tabellen (xlsx) liest der Server Zelle für Zelle, IFC-Modelle liest der Browser schon beim Hochladen.
create or replace function private.office_datei_im_browser(p_name text) returns boolean
language sql immutable set search_path = '' as $$
  select lower(coalesce(p_name, '')) ~ '\.(pdf|png|jpg|jpeg|webp|gif|docx|pptx|txt|md|eml|msg)$'
$$;
revoke all on function private.office_datei_im_browser(text) from public, anon, authenticated;

-- ---------- Was zu lesen ist, in den eigenen Projekten ----------
-- vorher: null = noch nie gelesen; 'teil' = ein Modell hat sie gelesen, aber nicht bis zum Ende; 'ganz' = ein Modell hat sie gelesen, doch der
-- Text der Datei selbst fehlt (auf Plänen sind das die Maße und Raumflächen, die ein Modell im verkleinerten Bild nicht lesen kann).
create or replace function public.office_dateien_zu_lesen(p_limit integer default 1)
returns table (id uuid, project_id uuid, name text, mime_type text, size_bytes bigint, storage_path text, vorher text)
language sql stable security definer set search_path = '' as $$
  select f.id, f.project_id, f.name, f.mime_type, f.size_bytes::bigint, f.storage_path,
         case when r.id is null then null when r.metadata ->> 'partial' = 'true' then 'teil' else 'ganz' end
    from public.minds_work_files f
    left join public.office_datei_lesungen l on l.file_id = f.id
    left join lateral (select t.id, t.extractor, t.metadata from public.minds_work_source_text_receipts t where t.file_id = f.id order by t.created_at desc limit 1) r on true
   where f.project_id in (select m.project_id from public.office_project_members m where m.user_id = (select auth.uid()))
     and private.office_project_team_has_access(f.project_id)
     and private.office_datei_im_browser(f.name)
     and f.created_at < now() - interval '10 seconds'
     and coalesce(l.versuche, 0) < 3 and (l.gesperrt_bis is null or l.gesperrt_bis <= now())
     and (r.id is null or r.extractor like 'openai-lesefassung%' and lower(f.name) like '%.pdf')
     and not exists (select 1 from public.minds_work_ingest_queue q where q.file_id = f.id and q.status in ('processing', 'docling_pending'))
   order by (r.id is not null), f.created_at desc
   limit greatest(1, least(coalesce(p_limit, 1), 20))
$$;
revoke all on function public.office_dateien_zu_lesen(integer) from public, anon;
grant execute on function public.office_dateien_zu_lesen(integer) to authenticated;
comment on function public.office_dateien_zu_lesen(integer) is
  'Dateien der eigenen Projekte, die ein Browser lesen kann: zuerst die ungelesenen, dann PDFs, die bisher nur ein Modell gelesen hat; die neuesten zuerst.';

-- ---------- Eine Datei zum Lesen nehmen: für eine Viertelstunde gehört sie diesem Browser ----------
-- → der wievielte Versuch es ist; 0, wenn gerade jemand anderes sie liest.
create or replace function public.office_datei_lesen_beginnen(p_file uuid, p_nochmal boolean default false) returns integer
language plpgsql security definer set search_path = '' as $$
declare v_projekt uuid; v_n integer := 0;
begin
  select f.project_id into v_projekt from public.minds_work_files f where f.id = p_file;
  if v_projekt is null or not (select private.office_project_team_has_access(v_projekt)) then
    raise exception 'Diese Datei gibt es nicht, oder Sie sind nicht im Projektteam.' using errcode = '42501';
  end if;
  insert into public.office_datei_lesungen as l (file_id, project_id, versuche, gesperrt_bis) values (p_file, v_projekt, 1, now() + interval '15 minutes')
  on conflict (file_id) do update set versuche = case when p_nochmal then 1 else l.versuche + 1 end, project_id = excluded.project_id,
    gesperrt_bis = excluded.gesperrt_bis, fehler = null, updated_at = now()
   where l.gesperrt_bis is null or l.gesperrt_bis <= now()
  returning l.versuche into v_n;
  return coalesce(v_n, 0);
end $$;
revoke all on function public.office_datei_lesen_beginnen(uuid, boolean) from public, anon;
grant execute on function public.office_datei_lesen_beginnen(uuid, boolean) to authenticated;

-- ---------- Der Text ist da ----------
-- p: {fassung (SHA-256 der Datei), leser, umfang, seitenangabe, segmente, angaben}. Gespeichert unter dem Namen dessen, der die Datei
-- hochgeladen hat, einmal je Fassung. Hat bisher nur ein Modell gelesen, tritt der Text der Datei an diese Stelle, ebenso eine ganze
-- Lesung an die Stelle einer abgeschnittenen; sonst bleibt, was da ist. Danach zieht der Server aus dem Text die Aussagen.
create or replace function public.office_datei_lesen_ablegen(p_file uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare f public.minds_work_files%rowtype; alt public.minds_work_source_text_receipts%rowtype; v_n integer; v_zeichen bigint; v_eigen boolean;
  v_angaben jsonb := case when jsonb_typeof(p -> 'angaben') = 'object' then p -> 'angaben' else '{}'::jsonb end; v_text jsonb;
begin
  select * into f from public.minds_work_files where id = p_file for update;
  if f.id is null or f.project_id is null or not (select private.office_project_team_has_access(f.project_id)) then
    raise exception 'Diese Datei gibt es nicht, oder Sie sind nicht im Projektteam.' using errcode = '42501';
  end if;
  if coalesce(p ->> 'leser', '') !~ '^browser-[a-z0-9-]{3,60}$' then raise exception 'Unbekannter Leser.' using errcode = '22023'; end if;
  if coalesce(p ->> 'fassung', '') !~ '^[0-9a-f]{64}$' or coalesce(p ->> 'umfang', '') not in ('complete_text', 'partial_text')
     or coalesce(p ->> 'seitenangabe', '') not in ('pdf_page', 'unverified_page') or jsonb_typeof(p -> 'segmente') is distinct from 'array'
     or octet_length(v_angaben::text) > 4000 then raise exception 'Unvollständige Angaben zur Lesung.' using errcode = '22023'; end if;
  select count(*), coalesce(sum(char_length(s ->> 'content')), 0) into v_n, v_zeichen from jsonb_array_elements(p -> 'segmente') s;
  if v_n not between 1 and 250 or exists (select 1 from jsonb_array_elements(p -> 'segmente') s
       where coalesce(char_length(s ->> 'content'), 0) not between 1 and 6500 or coalesce(s ->> 'segment_kind', '') not in ('page_text', 'unpaged_text')
          or jsonb_typeof(s -> 'locator') is distinct from 'object' or octet_length((s -> 'locator')::text) > 500) then
    raise exception 'Unvollständige Abschnitte.' using errcode = '22023';
  end if;

  select * into alt from public.minds_work_source_text_receipts where file_id = f.id and source_version = p ->> 'fassung' for update;
  if alt.id is not null then
    v_eigen := coalesce((substring(v_angaben ->> 'vom_modell' from '^\d{1,6}$'))::integer, 0) < coalesce((substring(v_angaben ->> 'seiten' from '^\d{1,6}$'))::integer, 0);
    if alt.extractor not like 'openai-lesefassung%' or not (v_eigen or alt.metadata ->> 'partial' = 'true') then
      update public.office_datei_lesungen set versuche = 99, gesperrt_bis = null, fehler = null, updated_at = now() where file_id = f.id;
      return jsonb_build_object('status', 'already_materialized');
    end if;
    delete from public.minds_work_source_segments where file_id = f.id and source_version = alt.source_version;
    delete from public.minds_work_source_text_receipts where id = alt.id;
  end if;
  insert into public.minds_work_source_text_receipts (user_id, project_id, file_id, source_version, extractor, coverage, segment_count, content_chars, locator_class, metadata)
  values (f.user_id, f.project_id, f.id, p ->> 'fassung', p ->> 'leser', p ->> 'umfang', v_n, v_zeichen, p ->> 'seitenangabe', v_angaben);
  insert into public.minds_work_source_segments (user_id, project_id, file_id, source_version, segment_no, segment_kind, locator, content, extractor)
  select f.user_id, f.project_id, f.id, p ->> 'fassung', s.nr - 1, s.x ->> 'segment_kind', s.x -> 'locator', s.x ->> 'content', p ->> 'leser'
    from jsonb_array_elements(p -> 'segmente') with ordinality s(x, nr);
  delete from public.office_datei_lesungen where file_id = f.id;

  v_text := jsonb_build_object('status', 'materialized', 'coverage', p ->> 'umfang', 'segments', v_n, 'locator_class', p ->> 'seitenangabe', 'reused', false);
  update public.minds_work_files set index_status = 'indexed', updated_at = now(),
    metadata = coalesce(metadata, '{}'::jsonb) || jsonb_build_object('knowledge_intake', coalesce(metadata -> 'knowledge_intake', '{}'::jsonb)
      || jsonb_build_object('status', 'completed', 'parser', 'browser-text', 'coverage', p ->> 'umfang', 'reason', null, 'source_version', p ->> 'fassung', 'structured_text', v_text))
   where id = f.id;
  insert into public.minds_work_ingest_queue as q (file_id, project_id, user_id, status, source_version) values (f.id, f.project_id, f.user_id, 'queued', p ->> 'fassung')
  on conflict (file_id) do update set status = 'queued', attempts = 0, last_error = null, locked_at = null, completed_at = null,
    source_version = excluded.source_version, docling_task_id = null, docling_started_at = null, next_attempt_at = now(), updated_at = now()
   where q.status <> 'processing';
  return jsonb_build_object('status', 'completed', 'segments', v_n, 'chars', v_zeichen, 'ersetzt', alt.id is not null);
end $$;
revoke all on function public.office_datei_lesen_ablegen(uuid, jsonb) from public, anon;
grant execute on function public.office_datei_lesen_ablegen(uuid, jsonb) to authenticated;
comment on function public.office_datei_lesen_ablegen(uuid, jsonb) is
  'Speichert den Text, den ein Browser aus einer Datei gelesen hat, für das Projektteam; ersetzt nur, was ein Modell gelesen hat.';

-- ---------- Es ging nicht ----------
-- endgueltig: Es hat keinen Sinn, es noch einmal zu versuchen (Kennwort, beschädigt). Sonst frühestens nach p_pause Minuten.
create or replace function public.office_datei_lesen_gescheitert(p_file uuid, p_grund text, p_endgueltig boolean default false, p_pause integer default 60) returns void
language plpgsql security definer set search_path = '' as $$
declare v_projekt uuid;
begin
  select l.project_id into v_projekt from public.office_datei_lesungen l where l.file_id = p_file;
  if v_projekt is null or not (select private.office_project_team_has_access(v_projekt)) then return; end if;
  update public.office_datei_lesungen set fehler = left(coalesce(nullif(btrim(p_grund), ''), 'unbekannt'), 200), updated_at = now(),
    versuche = case when p_endgueltig then 99 else versuche end, gesperrt_bis = now() + make_interval(mins => greatest(0, least(coalesce(p_pause, 60), 1440)))
   where file_id = p_file;
end $$;
revoke all on function public.office_datei_lesen_gescheitert(uuid, text, boolean, integer) from public, anon;
grant execute on function public.office_datei_lesen_gescheitert(uuid, text, boolean, integer) to authenticated;

-- ---------- Der Server: jede Größe, die er kann, und zehn Minuten Vorsprung für den Browser ----------
-- Wie bisher (20261108212500), mit drei Änderungen: PDFs bis 48 MB und Bilder bis 20 MB sind kein Fall für später mehr; was ein Browser
-- lesen kann, wartet zehn Minuten; was der Server zurückgestellt hatte und jetzt kann, kommt wieder dran, eines je Lauf: Bilder sofort,
-- große PDFs nach drei Tagen (ein Browser liest sie vollständig und für einen Bruchteil der Kosten).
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
      and (f.created_at<now()-interval '10 minutes' or not private.office_datei_im_browser(f.name))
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
