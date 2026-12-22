-- TBA Office · Eingänge: was von anderen kommt (22.12.2026, Claude; Edgar Martínez, 22.12.2026, zu «Entregar, recibir, reunirse»:
-- «como por ejemplo en Planfred (pero 10 veces mejor) y ligado como tú propones a todo el sistema de Office»).
--
-- office_eingaenge                 eine E-Mail oder ein Paket eines Fachplaners, des Auftraggebers, einer Behörde: Pläne, Unterlagen,
--                                  was fehlt, die Antwort; vom Entwurf bis «eingegangen»
-- office_eingang_eintragen(id, …)  trägt einen Eingang in einem Zug in die Register ein: Liste «Eingang», Terminplan, beantwortete
--                                  Fragen, Prüfpunkte, eine Aufgabe zum Prüfen. Entweder alles oder nichts.
--
-- Empfangen bindet das Büro an nichts: Eintragen darf das ganze Projektteam. Die Funktion läuft mit den Rechten der Person; sie kann
-- nichts, was die Person nicht auch von Hand könnte. Ein eingetragener Eingang bleibt, wie er ist, auch seine Dateien; ist er falsch
-- (falsches Projekt, falsche E-Mail), nimmt ihn die Projektleitung heraus, danach lassen sich seine Dateien löschen.
-- Bestehende Tabellen behalten ihre Spalten; private.office_ereignis, private.office_ereignis_desktop und
-- private.office_objekt_ausgegeben bekommen je eine Bedingung mehr (unten).

create table public.office_eingaenge (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.office_projects(id) on delete cascade,
  titel text not null check (char_length(btrim(titel)) between 1 and 200),
  datum date not null default current_date,
  status text not null default 'entwurf' check (status in ('entwurf','eingegangen')),
  -- TWP, HLS, ELT …, AG (Auftraggeber), BEH (Behörde), FIR (Firma); leer, solange es niemand weiß
  disziplin text not null default '' check (disziplin ~ '^[A-Z]{0,4}$'),
  stand text not null default '' check (stand in ('','arbeitsstand','endstand','zwischenstand')),
  -- {name,email,buero,rolle}
  von jsonb not null default '{}'::jsonb check (jsonb_typeof(von) = 'object' and octet_length(von::text) <= 4000),
  -- plaene [{datei_id,name,nummer,titel,index,datum,massstab,geschoss,planart,grundlage,lage3,vergleich,vorschau_pfad,eigen}],
  -- unterlagen [{datei_id,name,titel}], mail {betreff,datum,zeit,text}, fehlt [text], alles boolean
  inhalt jsonb not null default '{}'::jsonb check (jsonb_typeof(inhalt) = 'object' and octet_length(inhalt::text) <= 600000),
  antwort jsonb not null default '{}'::jsonb check (jsonb_typeof(antwort) = 'object' and octet_length(antwort::text) <= 60000),
  optionen jsonb not null default '{}'::jsonb check (jsonb_typeof(optionen) = 'object' and octet_length(optionen::text) <= 24000),
  -- Was beim Eintragen geschrieben wurde.
  nachweis jsonb not null default '{}'::jsonb check (jsonb_typeof(nachweis) = 'object' and octet_length(nachweis::text) <= 60000),
  eingetragen_am timestamptz,
  eingetragen_von uuid references auth.users(id) on delete set null,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  check ((status = 'eingegangen') = (eingetragen_am is not null))
);
create index office_eingaenge_projekt on public.office_eingaenge (project_id, datum desc, created_at desc);
create index office_eingaenge_wer on public.office_eingaenge (eingetragen_von);
create index office_eingaenge_created_by on public.office_eingaenge (created_by);
create index office_eingaenge_updated_by on public.office_eingaenge (updated_by);
comment on table public.office_eingaenge is
  'Eingänge eines Projekts: Beiträge der Fachplaner, Unterlagen des Auftraggebers und von Behörden, mit Plänen, Index und Antwort. Nach dem Eintragen unveränderlich.';

create or replace function private.office_eingang_vorher() returns trigger
language plpgsql set search_path to '' as $$
declare v_verweise constant text[] := array['eingetragen_von', 'created_by', 'updated_by', 'updated_at'];
begin
  if tg_op = 'INSERT' then
    if new.status = 'eingegangen' then raise exception 'Ein Eingang beginnt als Entwurf.' using errcode = '22023'; end if;
    return new;
  end if;
  if old.status = 'eingegangen' then
    -- Gibt es die Person nicht mehr, wird nur der Verweis leer; alles andere bleibt.
    if (to_jsonb(new) - v_verweise) = (to_jsonb(old) - v_verweise) and coalesce(new.eingetragen_von, old.eingetragen_von) is not distinct from old.eingetragen_von then return new; end if;
    raise exception 'Dieser Eingang ist eingetragen und bleibt, wie er ist. Was dazukommt, ist ein neuer Eingang.' using errcode = '22023';
  end if;
  if new.project_id is distinct from old.project_id then raise exception 'Ein Eingang wechselt das Projekt nicht.' using errcode = '22023'; end if;
  -- «eingegangen» setzt nur office_eingang_eintragen (sie nennt den Eingang für diese Transaktion).
  if new.status = 'eingegangen' and coalesce(current_setting('office.ausgeben', true), '') <> new.id::text then
    raise exception 'Eintragen geht nur über «Eintragen».' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function private.office_eingang_vorher() from public, anon, authenticated;
create trigger office_eingaenge_1_vorher before insert or update on public.office_eingaenge
  for each row execute function private.office_eingang_vorher();
create trigger office_eingaenge_2_beruehrt before update on public.office_eingaenge
  for each row execute function private.office_zeile_beruehrt();

alter table public.office_eingaenge enable row level security;
create policy office_eingaenge_lesen on public.office_eingaenge for select to authenticated
  using ((select private.office_projekt_zugang(project_id)));
create policy office_eingaenge_anlegen on public.office_eingaenge for insert to authenticated
  with check (created_by = (select auth.uid()) and (select private.office_projekt_zugang(project_id))
    and exists (select 1 from public.office_projects p where p.id = project_id and p.status = 'aktiv'));
create policy office_eingaenge_aendern on public.office_eingaenge for update to authenticated
  using ((select private.office_projekt_zugang(project_id))) with check ((select private.office_projekt_zugang(project_id)));
create policy office_eingaenge_herausnehmen on public.office_eingaenge for delete to authenticated
  using ((status <> 'eingegangen' and (select private.office_projekt_zugang(project_id))) or (select private.office_leads_project(project_id)));
revoke all on public.office_eingaenge from anon;
revoke truncate, references, trigger on public.office_eingaenge from authenticated;
grant select, insert, update, delete on public.office_eingaenge to authenticated;

-- ---------- Ein Ereignis je Eingang ----------
-- private.office_ereignis bleibt, wie sie war (20261222200000), mit einer Bedingung mehr: auch die Gruppe «eingang:…» schreibt.
create or replace function private.office_ereignis(p_project uuid, p_bereich text, p_art text, p_titel text,
  p_details jsonb, p_quelle text, p_ref text, p_gruppe text default null, p_name text default null)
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
  v_name text := left(btrim(coalesce(nullif(btrim(p_name), ''), p_titel)), 160);
begin
  if p_project is null or coalesce(btrim(p_titel), '') = '' then return; end if;
  -- Eine Ausgabe und ein Eingang schreiben in viele Register zugleich; der Assistent merkt sich eine Sache, nicht jede Zelle (22.12.2026).
  if coalesce(current_setting('office.ausgeben', true), '') <> '' and coalesce(p_gruppe, '') not like 'ausgabe:%' and coalesce(p_gruppe, '') not like 'eingang:%' then return; end if;
  if p_art = 'geaendert' and p_ref is not null then
    select e.id into v_id from public.office_projekt_ereignisse e
     where e.project_id = p_project and e.bereich = p_bereich and e.ref_id = p_ref and e.art = 'geaendert'
       and e.wer is not distinct from v_uid and e.quelle = v_quelle and e.updated_at > now() - interval '10 minutes'
       and (select count(*) from jsonb_object_keys(e.details)) < 60
     order by e.id desc limit 1;
    if v_id is not null then
      update public.office_projekt_ereignisse e
         set details = e.details || (select coalesce(jsonb_object_agg(t.k,
               case when jsonb_typeof(t.v) = 'object' and jsonb_typeof(e.details -> t.k) = 'object' and (e.details -> t.k) ? 'alt'
                    then t.v || jsonb_build_object('alt', e.details -> t.k -> 'alt')
                    else t.v end), '{}'::jsonb)
             from jsonb_each(v_details) as t(k, v)),
             titel = left(btrim(p_titel), 300),
             updated_at = now()
       where e.id = v_id;
      return;
    end if;
  elsif p_art in ('neu', 'erledigt', 'geloescht') and p_gruppe is not null then
    select e.id into v_id from public.office_projekt_ereignisse e
     where e.project_id = p_project and e.bereich = p_bereich and e.art = p_art and e.gruppe = p_gruppe
       and e.wer is not distinct from v_uid and e.quelle = v_quelle and e.updated_at > now() - interval '10 minutes'
     order by e.id desc limit 1;
    if v_id is not null then
      update public.office_projekt_ereignisse e
         set anzahl = e.anzahl + 1,
             details = jsonb_set(e.details, '{weitere}',
               case when jsonb_array_length(coalesce(e.details -> 'weitere', '[]'::jsonb)) >= 20
                    then coalesce(e.details -> 'weitere', '[]'::jsonb)
                    else coalesce(e.details -> 'weitere', '[]'::jsonb) || jsonb_build_array(v_name) end),
             updated_at = now()
       where e.id = v_id;
      return;
    end if;
  end if;
  insert into public.office_projekt_ereignisse (project_id, bereich, art, titel, details, quelle, wer, ref_id, gruppe)
  values (p_project, p_bereich, p_art, left(btrim(p_titel), 300), v_details, v_quelle, v_uid, p_ref, p_gruppe);
exception when others then
  raise warning 'office_ereignis: %', sqlerrm;
end
$$;
create or replace function private.office_eingang_ereignis() returns trigger
language plpgsql security definer set search_path to '' as $$
declare v_n integer; v_von text; v_fehlt text;
begin
  v_n := jsonb_array_length(coalesce(new.inhalt -> 'plaene', '[]'::jsonb));
  v_von := nullif(btrim(coalesce(new.von ->> 'buero', new.von ->> 'name', '')), '');
  select string_agg(value, ', ') into v_fehlt from jsonb_array_elements_text(coalesce(new.inhalt -> 'fehlt', '[]'::jsonb));
  perform private.office_ereignis(new.project_id, 'liste', 'neu',
    'Eingegangen: ' || btrim(new.titel) || case when v_von is not null then ' von ' || left(v_von, 100) else '' end || case when v_n = 1 then ', 1 Plan' when v_n > 1 then ', ' || v_n || ' Pläne' else '' end,
    jsonb_strip_nulls(jsonb_build_object('datum', new.datum, 'von', v_von, 'plaene', nullif(v_n, 0), 'fehlt', left(v_fehlt, 300))), 'person', new.id::text, 'eingang:' || new.id::text);
  return null;
end $$;
revoke all on function private.office_eingang_ereignis() from public, anon, authenticated;
create trigger office_eingaenge_3_ereignis after update on public.office_eingaenge
  for each row when (new.status = 'eingegangen' and old.status <> 'eingegangen') execute function private.office_eingang_ereignis();

-- ---------- Dateien eines Eingangs ----------
-- private.office_ereignis_desktop bleibt, wie sie war, mit einer Zeile mehr: Solange ein Eingang nicht eingetragen ist, sind seine
-- Dateien noch keine Neuigkeit; die Neuigkeit ist der Eingang.
create or replace function private.office_ereignis_desktop() returns trigger
language plpgsql security definer set search_path to '' as $function$
declare
  d jsonb := '{}'::jsonb;
  v_ausgabe text := case when tg_op = 'DELETE' then old.metadata ->> 'ausgabe' else new.metadata ->> 'ausgabe' end;
  v_eingang text := case when tg_op = 'DELETE' then old.metadata ->> 'eingang' else new.metadata ->> 'eingang' end;
begin
  begin
    if v_ausgabe is not null and not exists (select 1 from public.office_ausgaben a where a.id::text = v_ausgabe and a.status = 'ausgegeben') then return coalesce(new, old); end if;
    if v_eingang is not null and not exists (select 1 from public.office_eingaenge e where e.id::text = v_eingang and e.status = 'eingegangen') then return coalesce(new, old); end if;
    if tg_op = 'DELETE' then
      if old.project_id is not null then
        perform private.office_ereignis(old.project_id, 'desktop', 'geloescht', old.name,
          jsonb_strip_nulls(jsonb_build_object('ordner', (select f.name from public.minds_work_folders f where f.id = old.folder_id))),
          'person', old.id::text, 'desktop:' || coalesce(old.folder_id::text, 'oben'), old.name);
      end if;
      return old;
    end if;
    if new.project_id is null then return new; end if;
    if tg_op = 'INSERT' then
      perform private.office_ereignis(new.project_id, 'desktop', 'neu', new.name,
        jsonb_strip_nulls(jsonb_build_object('ordner', (select f.name from public.minds_work_folders f where f.id = new.folder_id))),
        case when new.metadata ->> 'source' = 'assistant' then 'ki' else 'person' end, new.id::text,
        'desktop:' || coalesce(new.folder_id::text, 'oben'), new.name);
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
$function$;

-- Was eingegangen ist, bleibt im Desktop, solange es den Eingang gibt. Wird das ganze Projekt gelöscht, geht es mit.
create or replace function private.office_datei_eingegangen() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if exists (select 1 from public.office_eingaenge e where e.id::text = old.metadata ->> 'eingegangen')
     and exists (select 1 from public.office_projects p where p.id = old.project_id) then
    raise exception 'Diese Datei gehört zu einem Eingang und bleibt im Desktop.' using errcode = '23514';
  end if;
  return old;
end $$;
revoke all on function private.office_datei_eingegangen() from public, anon, authenticated;
create trigger office_datei_eingegangen before delete on public.minds_work_files
  for each row when (old.metadata ? 'eingegangen') execute function private.office_datei_eingegangen();
-- Die Regel office_ausgegeben_bleibt für die Datei selbst fragt diese Funktion; sie kennt jetzt auch Eingänge.
create or replace function private.office_objekt_ausgegeben(p_name text) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.minds_work_files f where f.storage_path = p_name and (f.metadata ? 'ausgegeben'
    or f.metadata ? 'eingegangen' and exists (select 1 from public.office_eingaenge e where e.id::text = f.metadata ->> 'eingegangen')));
$$;

-- ---------- Eintragen ----------
/* p: {datum, liste:{zeile|neu, daten}|null, termin:{plan,vorgang}|null, fragen:[{zeile,daten}], punkte:[{karte,id,done,beleg}],
       aufgabe:{titel,notiz,bis,wer}|null}. */
create or replace function public.office_eingang_eintragen(p_eingang uuid, p jsonb) returns jsonb
language plpgsql security invoker set search_path to '' as $$
declare
  e public.office_eingaenge%rowtype;
  v_uid uuid := (select auth.uid());
  v_datum date; v_dok uuid; v_zeile uuid; v_nr integer; v_liste text := ''; v_termin text := ''; v_aufgabe uuid; v_wer uuid;
  v_n integer; v_fragen integer := 0; v_punkte integer := 0;
  x jsonb; r record;
begin
  select * into e from public.office_eingaenge where id = p_eingang for update;
  if e.id is null then raise exception 'Dieser Eingang ist nicht da.' using errcode = 'P0002'; end if;
  if e.status = 'eingegangen' then raise exception 'Dieser Eingang ist schon eingetragen.' using errcode = '22023'; end if;
  v_datum := nullif(p ->> 'datum', '')::date;
  if v_datum is null then raise exception 'Das Datum des Eingangs fehlt.' using errcode = '22023'; end if;
  perform set_config('office.ausgeben', e.id::text, true);

  -- 1 · Liste «Eingang»: die Zeile dieser Disziplin oder eine neue
  if jsonb_typeof(p -> 'liste') = 'object' then
    select d.id into v_dok from public.office_projektdokumente d where d.project_id = e.project_id and d.art = 'eingang';
    if v_dok is null then
      insert into public.office_projektdokumente (project_id, art, owner_id, meta) values (e.project_id, 'eingang', v_uid, '{}'::jsonb) returning id into v_dok;
    end if;
    if coalesce(p -> 'liste' ->> 'zeile', '') <> '' then
      update public.office_projektdokument_zeilen z set daten = z.daten || (p -> 'liste' -> 'daten')
       where z.id = (p -> 'liste' ->> 'zeile')::uuid and z.dokument_id = v_dok returning z.id, z.nr into v_zeile, v_nr;
      if v_zeile is null then raise exception 'Diese Zeile der Liste «Eingang» gibt es nicht mehr. Bitte die Seite neu laden.' using errcode = '40001'; end if;
      v_liste := 'fortgeschrieben';
    else
      if exists (select 1 from public.office_projektdokument_zeilen z where z.dokument_id = v_dok and z.daten ->> 'disziplin' = p -> 'liste' -> 'daten' ->> 'disziplin') then
        raise exception 'In der Liste «Eingang» steht diese Disziplin inzwischen. Bitte die Seite neu laden.' using errcode = '40001';
      end if;
      insert into public.office_projektdokument_zeilen (dokument_id, daten, created_by) values (v_dok, p -> 'liste' -> 'daten', v_uid) returning id, nr into v_zeile, v_nr;
      v_liste := 'neu';
    end if;
  end if;

  -- 2 · Terminplan: der Vorgang dieses Beitrags ist geschehen; geplante Termine ändern sich nicht
  if jsonb_typeof(p -> 'termin') = 'object' then
    update public.office_terminplan_instances t
       set state = jsonb_set(t.state, '{tasks}', (select jsonb_agg(case when k.v ->> 'id' = p -> 'termin' ->> 'vorgang'
             then k.v || jsonb_build_object('status', 'Abgeschlossen', 'progress', 100, 'actualEnd', to_char(v_datum, 'YYYY-MM-DD')) else k.v end order by k.o)
             from jsonb_array_elements(t.state -> 'tasks') with ordinality as k(v, o))), updated_at = now()
     where t.id = (p -> 'termin' ->> 'plan')::uuid and t.project_id = e.project_id
       and exists (select 1 from jsonb_array_elements(t.state -> 'tasks') q where q ->> 'id' = p -> 'termin' ->> 'vorgang' and coalesce(q ->> 'status', '') <> 'Abgeschlossen');
    get diagnostics v_n = row_count;
    v_termin := case when v_n > 0 then 'abgeschlossen' else 'unverändert' end;
  end if;

  -- 3 · Fragenliste: was dieser Eingang beantwortet
  for x in select value from jsonb_array_elements(coalesce(p -> 'fragen', '[]'::jsonb)) loop
    update public.office_projektdokument_zeilen z set daten = z.daten || (x -> 'daten')
     where z.id = (x ->> 'zeile')::uuid and exists (select 1 from public.office_projektdokumente d where d.id = z.dokument_id and d.project_id = e.project_id and d.art = 'fragenliste');
    get diagnostics v_n = row_count; v_fragen := v_fragen + v_n;
  end loop;

  -- 4 · Prüfpunkte der Karten, mit dem Satz, der sie belegt; die Karte selbst bleibt beim Team
  for r in select (q ->> 'karte')::uuid as karte, jsonb_object_agg(q ->> 'id', q) as punkte
             from jsonb_array_elements(coalesce(p -> 'punkte', '[]'::jsonb)) q group by 1 loop
    update public.isabella_tasks t
       set checklist = (select jsonb_agg(case when r.punkte ? (c.v ->> 'id') then c.v || jsonb_build_object(
             'done', coalesce((c.v ->> 'done')::boolean, false) or coalesce((r.punkte -> (c.v ->> 'id') ->> 'done')::boolean, false),
             'beleg', left(r.punkte -> (c.v ->> 'id') ->> 'beleg', 400)) else c.v end order by c.o)
             from jsonb_array_elements(t.checklist) with ordinality as c(v, o)), updated_at = now()
     where t.id = r.karte and t.project_id = e.project_id and jsonb_typeof(t.checklist) = 'array' and jsonb_array_length(t.checklist) > 0;
    get diagnostics v_n = row_count;
    if v_n > 0 then v_punkte := v_punkte + (select count(*) from jsonb_object_keys(r.punkte)); end if;
  end loop;

  -- 5 · Eine Aufgabe zum Prüfen, wenn jemand sie will
  if jsonb_typeof(p -> 'aufgabe') = 'object' and coalesce(btrim(p -> 'aufgabe' ->> 'titel'), '') <> '' then
    select m.user_id into v_wer from public.office_project_members m where m.project_id = e.project_id and m.user_id = nullif(p -> 'aufgabe' ->> 'wer', '')::uuid;
    insert into public.isabella_tasks (user_id, project_id, title, notes, due_date, work_status, assignee_person_id, metadata)
    values (v_uid, e.project_id, left(btrim(p -> 'aufgabe' ->> 'titel'), 200), left(p -> 'aufgabe' ->> 'notiz', 3990), nullif(p -> 'aufgabe' ->> 'bis', '')::date, 'not_started', v_wer,
      jsonb_build_object('source', 'eingang', 'eingang_id', e.id)) returning id into v_aufgabe;
    if v_wer is not null then
      insert into public.minds_work_task_assignees (task_id, person_id, project_id, user_id) values (v_aufgabe, v_wer, e.project_id, v_uid) on conflict do nothing;
    end if;
  end if;

  -- 6 · Seine Dateien bleiben ab jetzt im Desktop, und der Eingang steht fest
  update public.minds_work_files f set metadata = coalesce(f.metadata, '{}'::jsonb) || jsonb_build_object('eingegangen', e.id)
   where f.project_id = e.project_id and f.metadata ->> 'eingang' = e.id::text;
  update public.office_eingaenge set status = 'eingegangen', datum = v_datum, eingetragen_am = now(), eingetragen_von = v_uid,
    nachweis = jsonb_strip_nulls(jsonb_build_object('liste', nullif(v_liste, ''), 'liste_nr', v_nr, 'termin', nullif(v_termin, ''), 'fragen', nullif(v_fragen, 0), 'punkte', nullif(v_punkte, 0), 'aufgabe', v_aufgabe))
   where id = e.id;
  return (select n.nachweis from public.office_eingaenge n where n.id = e.id);
end $$;
revoke all on function public.office_eingang_eintragen(uuid, jsonb) from public, anon;
grant execute on function public.office_eingang_eintragen(uuid, jsonb) to authenticated;
comment on function public.office_eingang_eintragen(uuid, jsonb) is
  'Trägt einen Eingang ein: schreibt Liste «Eingang», Terminplan, Fragen, Prüfpunkte und eine Aufgabe in einem Zug. Für das Projektteam.';
