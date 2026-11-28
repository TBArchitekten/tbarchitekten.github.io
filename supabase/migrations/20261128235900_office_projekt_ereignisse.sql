-- Was sich in einem Projekt ändert, als kurze Ereignisse: Planner, Terminplan, Listen und Desktop. Der Assistent liest
-- sie, damit er weiß, was passiert ist, egal wer oder was es geändert hat (Gari, 28.11.2026: «la asistente del chat
-- también sepa de los cambios que hacen las IAs herramientas … Samantha … como manager de todo»).
-- Nur Auslöser schreiben (security definer); lesen darf, wer im Team des Projekts ist. Ein Fehler hier hält die
-- eigentliche Änderung nie auf. Mehrere Änderungen derselben Sache durch dieselbe Person innerhalb von 10 Minuten
-- werden ein Ereignis (vorher bleibt das erste «alt», nachher das letzte «neu»). Nach 180 Tagen fallen sie weg.

create table public.office_projekt_ereignisse (
  id bigint generated always as identity primary key,
  project_id uuid not null references public.office_projects(id) on delete cascade,
  bereich text not null check (bereich in ('planner', 'terminplan', 'liste', 'desktop')),
  art text not null check (art in ('neu', 'geaendert', 'erledigt', 'geloescht')),
  titel text not null check (char_length(titel) between 1 and 300),
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object'),
  quelle text not null default 'person' check (quelle in ('person', 'ki', 'system')),
  wer uuid references auth.users(id) on delete set null,
  ref_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index office_projekt_ereignisse_projekt_zeit on public.office_projekt_ereignisse (project_id, updated_at desc);
create index office_projekt_ereignisse_ref on public.office_projekt_ereignisse (project_id, bereich, ref_id, updated_at desc);
comment on table public.office_projekt_ereignisse is
  'Was sich in einem Projekt geändert hat (Planner, Terminplan, Listen, Desktop), damit der Assistent davon weiß. Nur Auslöser schreiben.';

alter table public.office_projekt_ereignisse enable row level security;
create policy office_projekt_ereignisse_lesen on public.office_projekt_ereignisse
  for select to authenticated using ((select private.office_project_team_has_access(project_id)));
revoke all on public.office_projekt_ereignisse from anon;
revoke insert, update, delete, truncate on public.office_projekt_ereignisse from authenticated;
grant select on public.office_projekt_ereignisse to authenticated;

-- Schreibt ein Ereignis oder führt es mit dem letzten derselben Sache zusammen.
create or replace function private.office_ereignis(p_project uuid, p_bereich text, p_art text, p_titel text,
  p_details jsonb, p_quelle text, p_ref text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_quelle text := case when coalesce(p_quelle, 'person') = 'ki' then 'ki'
                        when v_uid is null then 'system' else 'person' end;
  v_id bigint;
  v_details jsonb := coalesce(p_details, '{}'::jsonb);
begin
  if p_project is null or coalesce(btrim(p_titel), '') = '' then return; end if;
  if p_art = 'geaendert' and p_ref is not null then
    select e.id into v_id from public.office_projekt_ereignisse e
     where e.project_id = p_project and e.bereich = p_bereich and e.ref_id = p_ref and e.art = 'geaendert'
       and e.wer is not distinct from v_uid and e.updated_at > now() - interval '10 minutes'
     order by e.id desc limit 1;
    if v_id is not null then
      update public.office_projekt_ereignisse e
         set details = e.details || (select coalesce(jsonb_object_agg(t.k,
               case when jsonb_typeof(t.v) = 'object'
                    then t.v || jsonb_build_object('alt', coalesce(e.details -> t.k -> 'alt', t.v -> 'alt'))
                    else t.v end), '{}'::jsonb)
             from jsonb_each(v_details) as t(k, v)),
             titel = left(btrim(p_titel), 300),
             quelle = case when v_quelle = 'ki' then 'ki' else e.quelle end,
             updated_at = now()
       where e.id = v_id;
      return;
    end if;
  end if;
  insert into public.office_projekt_ereignisse (project_id, bereich, art, titel, details, quelle, wer, ref_id)
  values (p_project, p_bereich, p_art, left(btrim(p_titel), 300), v_details, v_quelle, v_uid, p_ref);
  -- Ab und zu aufräumen, ohne eigenen Zeitplan.
  if random() < 0.02 then
    delete from public.office_projekt_ereignisse where created_at < now() - interval '180 days';
  end if;
exception when others then
  raise warning 'office_ereignis: %', sqlerrm;
end
$$;
revoke all on function private.office_ereignis(uuid, text, text, text, jsonb, text, text) from public, anon, authenticated;

-- Planner: neue, geänderte, erledigte und gelöschte Aufgaben eines Projekts. Die Reihenfolge in der Spalte ist kein Ereignis.
create or replace function private.office_ereignis_planner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  d jsonb := '{}'::jsonb;
  v_ki text;
begin
  begin
    if tg_op = 'DELETE' then
      if old.project_id is not null then
        perform private.office_ereignis(old.project_id, 'planner', 'geloescht', old.title, '{}'::jsonb, 'person', old.id::text);
      end if;
      return old;
    end if;
    if new.project_id is null then return new; end if;
    v_ki := case when new.metadata ->> 'source' = 'assistant' then 'ki' else 'person' end;
    if tg_op = 'INSERT' then
      d := jsonb_strip_nulls(jsonb_build_object('faellig', new.due_date, 'start', new.start_date, 'zustaendig', new.assignee,
             'spalte', (select b.name from public.minds_work_buckets b where b.id = new.work_bucket_id)));
      perform private.office_ereignis(new.project_id, 'planner', 'neu', new.title, d, v_ki, new.id::text);
      return new;
    end if;
    if new.project_id is distinct from old.project_id then
      perform private.office_ereignis(new.project_id, 'planner', 'neu', new.title, '{}'::jsonb, 'person', new.id::text);
      return new;
    end if;
    if new.completed_at is not null and old.completed_at is null then
      perform private.office_ereignis(new.project_id, 'planner', 'erledigt', new.title, '{}'::jsonb, 'person', new.id::text);
      return new;
    end if;
    if new.title is distinct from old.title then
      d := d || jsonb_build_object('titel', jsonb_build_object('alt', old.title, 'neu', new.title)); end if;
    if new.due_date is distinct from old.due_date then
      d := d || jsonb_build_object('faellig', jsonb_build_object('alt', old.due_date, 'neu', new.due_date)); end if;
    if new.start_date is distinct from old.start_date then
      d := d || jsonb_build_object('start', jsonb_build_object('alt', old.start_date, 'neu', new.start_date)); end if;
    if new.work_status is distinct from old.work_status and new.completed_at is null then
      d := d || jsonb_build_object('status', jsonb_build_object('alt', old.work_status, 'neu', new.work_status)); end if;
    if new.assignee is distinct from old.assignee or new.assignee_person_id is distinct from old.assignee_person_id then
      d := d || jsonb_build_object('zustaendig', jsonb_build_object('alt', old.assignee, 'neu', new.assignee)); end if;
    if new.work_bucket_id is distinct from old.work_bucket_id then
      d := d || jsonb_build_object('spalte', jsonb_build_object(
             'alt', (select b.name from public.minds_work_buckets b where b.id = old.work_bucket_id),
             'neu', (select b.name from public.minds_work_buckets b where b.id = new.work_bucket_id))); end if;
    if new.completed_at is null and old.completed_at is not null then
      d := d || jsonb_build_object('wieder_offen', jsonb_build_object('alt', true, 'neu', false)); end if;
    if new.archived_at is not null and old.archived_at is null then
      d := d || jsonb_build_object('archiviert', jsonb_build_object('alt', false, 'neu', true)); end if;
    if d <> '{}'::jsonb then
      perform private.office_ereignis(new.project_id, 'planner', 'geaendert', new.title, d, 'person', new.id::text);
    end if;
  exception when others then
    raise warning 'office_ereignis_planner: %', sqlerrm;
  end;
  return coalesce(new, old);
end
$$;
create trigger office_ereignis_planner after insert or update or delete on public.isabella_tasks
  for each row execute function private.office_ereignis_planner();

-- Terminplan: welche Vorgänge neu sind, sich verschoben oder geändert haben oder entfallen sind (höchstens 40 genannt).
create or replace function private.office_ereignis_terminplan()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_alt jsonb;
  v_neu jsonb;
  d jsonb := '{}'::jsonb;
  n integer := 0;
  total integer := 0;
  r record;
  o jsonb;
begin
  begin
    if new.project_id is null or new.state is not distinct from old.state then return new; end if;
    select coalesce(jsonb_object_agg(x ->> 'id', x), '{}'::jsonb) into v_alt
      from jsonb_array_elements(case when jsonb_typeof(old.state -> 'tasks') = 'array' then old.state -> 'tasks' else '[]'::jsonb end) x
     where x ? 'id';
    select coalesce(jsonb_object_agg(x ->> 'id', x), '{}'::jsonb) into v_neu
      from jsonb_array_elements(case when jsonb_typeof(new.state -> 'tasks') = 'array' then new.state -> 'tasks' else '[]'::jsonb end) x
     where x ? 'id';
    for r in select k, v from jsonb_each(v_neu) as t(k, v) loop
      o := v_alt -> r.k;
      if o is null or (o ->> 'start', o ->> 'end', o ->> 'name', o ->> 'status')
                      is distinct from (r.v ->> 'start', r.v ->> 'end', r.v ->> 'name', r.v ->> 'status') then
        total := total + 1;
        if n < 40 then
          d := d || jsonb_build_object(r.k, jsonb_build_object('name', r.v ->> 'name',
                 'alt', case when o is null then null else jsonb_build_object('start', o ->> 'start', 'end', o ->> 'end', 'name', o ->> 'name', 'status', o ->> 'status') end,
                 'neu', jsonb_build_object('start', r.v ->> 'start', 'end', r.v ->> 'end', 'name', r.v ->> 'name', 'status', r.v ->> 'status')));
          n := n + 1;
        end if;
      end if;
    end loop;
    for r in select k, v from jsonb_each(v_alt) as t(k, v) where not (v_neu ? k) loop
      total := total + 1;
      if n < 40 then
        d := d || jsonb_build_object(r.k, jsonb_build_object('name', r.v ->> 'name',
               'alt', jsonb_build_object('start', r.v ->> 'start', 'end', r.v ->> 'end', 'name', r.v ->> 'name', 'status', r.v ->> 'status'),
               'neu', null));
        n := n + 1;
      end if;
    end loop;
    if total = 0 then return new; end if;
    if total > n then d := d || jsonb_build_object('_weitere', total - n); end if;
    perform private.office_ereignis(new.project_id, 'terminplan', 'geaendert', 'Terminplan', d, 'person', new.id::text);
  exception when others then
    raise warning 'office_ereignis_terminplan: %', sqlerrm;
  end;
  return new;
end
$$;
create trigger office_ereignis_terminplan after update of state on public.office_terminplan_instances
  for each row execute function private.office_ereignis_terminplan();

-- Listen: jede Zeile, die angelegt, geändert oder gelöscht wird, aus dem Verlauf der Liste.
create or replace function private.office_ereignis_liste()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_project uuid;
  v_art text;
  v_name text;
begin
  begin
    select d.project_id, d.art into v_project, v_art from public.office_projektdokumente d where d.id = new.dokument_id;
    if v_project is null then return new; end if;
    v_name := case v_art
      when 'klaerungsliste' then 'Klärungsliste' when 'entscheidungsliste' then 'Entscheidungsliste'
      when 'entscheidungsvorlagen' then 'Entscheidungsvorlagen' when 'fachplanerbedarf' then 'Fachplanerbedarf'
      when 'schnittstellen' then 'Schnittstellen' when 'fragenliste' then 'Fragenliste' when 'eingang' then 'Eingang'
      when 'planliste' then 'Planliste' when 'dokumente' then 'Dokumente' when 'ausgaben' then 'Ausgaben'
      when 'verteiler' then 'Verteiler' when 'austausch' then 'Austauschformate' when 'ablage' then 'Ablagestruktur'
      else initcap(replace(coalesce(v_art, 'Liste'), '_', ' ')) end;
    perform private.office_ereignis(v_project, 'liste',
      case new.vorgang when 'angelegt' then 'neu' when 'geloescht' then 'geloescht' else 'geaendert' end,
      v_name || case when new.nr is not null then ' Nr ' || new.nr else '' end,
      case when new.feld is not null then jsonb_build_object(new.feld, jsonb_build_object('alt', new.alt, 'neu', new.neu)) else '{}'::jsonb end,
      case when new.quelle = 'romy' then 'ki' else 'person' end,
      coalesce(new.zeile_id::text, new.dokument_id::text));
  exception when others then
    raise warning 'office_ereignis_liste: %', sqlerrm;
  end;
  return new;
end
$$;
create trigger office_ereignis_liste after insert on public.office_projektdokument_aenderungen
  for each row execute function private.office_ereignis_liste();

-- Desktop: Dateien, die dazukommen, umbenannt oder verschoben werden oder wegfallen.
create or replace function private.office_ereignis_desktop()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  d jsonb := '{}'::jsonb;
begin
  begin
    if tg_op = 'DELETE' then
      if old.project_id is not null then
        perform private.office_ereignis(old.project_id, 'desktop', 'geloescht', old.name, '{}'::jsonb, 'person', old.id::text);
      end if;
      return old;
    end if;
    if new.project_id is null then return new; end if;
    if tg_op = 'INSERT' then
      perform private.office_ereignis(new.project_id, 'desktop', 'neu', new.name,
        jsonb_strip_nulls(jsonb_build_object('ordner', (select f.name from public.minds_work_folders f where f.id = new.folder_id))),
        case when new.metadata ->> 'source' = 'assistant' then 'ki' else 'person' end, new.id::text);
      return new;
    end if;
    if new.name is distinct from old.name then
      d := d || jsonb_build_object('name', jsonb_build_object('alt', old.name, 'neu', new.name)); end if;
    if new.folder_id is distinct from old.folder_id then
      d := d || jsonb_build_object('ordner', jsonb_build_object(
             'alt', (select f.name from public.minds_work_folders f where f.id = old.folder_id),
             'neu', (select f.name from public.minds_work_folders f where f.id = new.folder_id))); end if;
    if d <> '{}'::jsonb then
      perform private.office_ereignis(new.project_id, 'desktop', 'geaendert', new.name, d, 'person', new.id::text);
    end if;
  exception when others then
    raise warning 'office_ereignis_desktop: %', sqlerrm;
  end;
  return coalesce(new, old);
end
$$;
create trigger office_ereignis_desktop after insert or update or delete on public.minds_work_files
  for each row execute function private.office_ereignis_desktop();
