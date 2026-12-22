-- TBA Office · Gespräche: Besprechung oder Anruf (22.12.2026, Claude; Edgar Martínez, 22.12.2026, zu «Entregar, recibir, reunirse»:
-- «ligado como tú propones a todo el sistema de Office»).
--
-- office_besprechungen                  ein Gespräch: wer, wann, die Punkte mit ihren Ergebnissen, was neu ist, das Protokoll
-- office_besprechung_festhalten(id, …)  trägt es in einem Zug ein: Entscheidungsliste, Klärungsliste, Fragenliste, Aufgaben, Terminplan,
--                                       Prüfpunkte. Entweder alles oder nichts.
--
-- Vorbereiten und festhalten darf das Projektteam; ist etwas entschieden, hält es die Projektleitung fest. Die Funktion läuft mit den
-- Rechten der Person. Was festgehalten ist, bleibt, wie es ist; ist es falsch, nimmt es die Projektleitung heraus.
-- Die Mitschrift selbst (diktiert, roh) steht nur im Entwurf und verschwindet beim Festhalten; es bleibt das Protokoll.
-- Bestehende Tabellen behalten ihre Spalten; private.office_ereignis bekommt eine Bedingung mehr (unten).

create table public.office_besprechungen (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.office_projects(id) on delete cascade,
  titel text not null check (char_length(btrim(titel)) between 1 and 200),
  datum date not null default current_date,
  zeit time,
  ort text not null default '' check (char_length(ort) <= 300),
  status text not null default 'geplant' check (status in ('geplant','festgehalten')),
  -- Vorgang im Terminplan {plan,vorgang}, wenn das Gespräch dort steht
  vorgang jsonb check (vorgang is null or jsonb_typeof(vorgang) = 'object' and octet_length(vorgang::text) <= 400),
  -- [{name,rolle,disziplin,person}]
  mit jsonb not null default '[]'::jsonb check (jsonb_typeof(mit) = 'array' and octet_length(mit::text) <= 20000),
  -- [{id,art,titel,text,bis,optionen,erg:{status,text,option,wer,bis,beleg}}]
  punkte jsonb not null default '[]'::jsonb check (jsonb_typeof(punkte) = 'array' and octet_length(punkte::text) <= 300000),
  -- [{id,art,titel,text,wer,disziplin,bis,beleg}]
  neu jsonb not null default '[]'::jsonb check (jsonb_typeof(neu) = 'array' and octet_length(neu::text) <= 200000),
  notizen text not null default '' check (char_length(notizen) <= 80000),
  -- {einladung,nachricht,einwaende,zusammenfassung,…}
  optionen jsonb not null default '{}'::jsonb check (jsonb_typeof(optionen) = 'object' and octet_length(optionen::text) <= 80000),
  nachweis jsonb not null default '{}'::jsonb check (jsonb_typeof(nachweis) = 'object' and octet_length(nachweis::text) <= 60000),
  festgehalten_am timestamptz,
  festgehalten_von uuid references auth.users(id) on delete set null,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  check ((status = 'festgehalten') = (festgehalten_am is not null))
);
create index office_besprechungen_projekt on public.office_besprechungen (project_id, datum desc, created_at desc);
create index office_besprechungen_wer on public.office_besprechungen (festgehalten_von);
create index office_besprechungen_created_by on public.office_besprechungen (created_by);
create index office_besprechungen_updated_by on public.office_besprechungen (updated_by);
-- Zwei Personen bereiten dasselbe Gespräch des Terminplans nicht zweimal vor.
create unique index office_besprechungen_ein_entwurf on public.office_besprechungen (project_id, (vorgang ->> 'plan'), (vorgang ->> 'vorgang'))
  where vorgang is not null and status <> 'festgehalten';
comment on table public.office_besprechungen is
  'Gespräche eines Projekts (Besprechungen, Anrufe): Runde, Punkte mit Ergebnis, was neu ist. Nach dem Festhalten unveränderlich.';

create or replace function private.office_besprechung_vorher() returns trigger
language plpgsql set search_path to '' as $$
declare v_verweise constant text[] := array['festgehalten_von', 'created_by', 'updated_by', 'updated_at'];
begin
  if tg_op = 'INSERT' then
    if new.status = 'festgehalten' then raise exception 'Ein Gespräch beginnt als Entwurf.' using errcode = '22023'; end if;
    return new;
  end if;
  if old.status = 'festgehalten' then
    -- Gibt es die Person nicht mehr, wird nur der Verweis leer; alles andere bleibt.
    if (to_jsonb(new) - v_verweise) = (to_jsonb(old) - v_verweise) and coalesce(new.festgehalten_von, old.festgehalten_von) is not distinct from old.festgehalten_von then return new; end if;
    raise exception 'Dieses Gespräch ist festgehalten und bleibt, wie es ist.' using errcode = '22023';
  end if;
  if new.project_id is distinct from old.project_id then raise exception 'Ein Gespräch wechselt das Projekt nicht.' using errcode = '22023'; end if;
  -- «festgehalten» setzt nur office_besprechung_festhalten (sie nennt das Gespräch für diese Transaktion).
  if new.status = 'festgehalten' and coalesce(current_setting('office.ausgeben', true), '') <> new.id::text then
    raise exception 'Festhalten geht nur über «Festhalten».' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function private.office_besprechung_vorher() from public, anon, authenticated;
create trigger office_besprechungen_1_vorher before insert or update on public.office_besprechungen
  for each row execute function private.office_besprechung_vorher();
create trigger office_besprechungen_2_beruehrt before update on public.office_besprechungen
  for each row execute function private.office_zeile_beruehrt();

alter table public.office_besprechungen enable row level security;
create policy office_besprechungen_lesen on public.office_besprechungen for select to authenticated
  using ((select private.office_projekt_zugang(project_id)));
create policy office_besprechungen_anlegen on public.office_besprechungen for insert to authenticated
  with check (created_by = (select auth.uid()) and (select private.office_projekt_zugang(project_id))
    and exists (select 1 from public.office_projects p where p.id = project_id and p.status = 'aktiv'));
create policy office_besprechungen_aendern on public.office_besprechungen for update to authenticated
  using ((select private.office_projekt_zugang(project_id))) with check ((select private.office_projekt_zugang(project_id)));
create policy office_besprechungen_herausnehmen on public.office_besprechungen for delete to authenticated
  using ((status <> 'festgehalten' and (select private.office_projekt_zugang(project_id))) or (select private.office_leads_project(project_id)));
revoke all on public.office_besprechungen from anon;
revoke truncate, references, trigger on public.office_besprechungen from authenticated;
grant select, insert, update, delete on public.office_besprechungen to authenticated;
-- Der nächtliche Projekt-Check liest, welche Gespräche noch niemand festgehalten hat.
grant select on public.office_besprechungen to service_role;

-- ---------- Ein Ereignis je Gespräch ----------
-- private.office_ereignis bleibt, wie sie war (20261222230000), mit einer Bedingung mehr: auch die Gruppe «besprechung:…» schreibt.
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
  -- Eine Ausgabe, ein Eingang und ein Gespräch schreiben in viele Register zugleich; der Assistent merkt sich eine Sache, nicht jede Zelle (22.12.2026).
  if coalesce(current_setting('office.ausgeben', true), '') <> '' and coalesce(p_gruppe, '') not like 'ausgabe:%' and coalesce(p_gruppe, '') not like 'eingang:%' and coalesce(p_gruppe, '') not like 'besprechung:%' then return; end if;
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
create or replace function private.office_besprechung_ereignis() returns trigger
language plpgsql security definer set search_path to '' as $$
declare v_mit text; v_en integer; v_au integer;
begin
  select string_agg(btrim(e ->> 'name'), ', ') into v_mit from jsonb_array_elements(new.mit) e where coalesce(btrim(e ->> 'name'), '') <> '' and e ->> 'rolle' <> 'team';
  v_en := coalesce((new.nachweis ->> 'entschieden')::integer, 0); v_au := coalesce((new.nachweis ->> 'aufgaben')::integer, 0);
  perform private.office_ereignis(new.project_id, 'liste', 'neu',
    'Festgehalten: ' || btrim(new.titel) || case when v_en = 1 then ', 1 Entscheidung' when v_en > 1 then ', ' || v_en || ' Entscheidungen' else '' end || case when v_au = 1 then ', 1 Aufgabe' when v_au > 1 then ', ' || v_au || ' Aufgaben' else '' end,
    jsonb_strip_nulls(jsonb_build_object('datum', new.datum, 'mit', left(v_mit, 300), 'ergebnis', left(new.optionen ->> 'zusammenfassung', 600))), 'person', new.id::text, 'besprechung:' || new.id::text);
  return null;
end $$;
revoke all on function private.office_besprechung_ereignis() from public, anon, authenticated;
create trigger office_besprechungen_3_ereignis after update on public.office_besprechungen
  for each row when (new.status = 'festgehalten' and old.status <> 'festgehalten') execute function private.office_besprechung_ereignis();

-- ---------- Festhalten ----------
/* p: {datum, entscheidungen:[{zeile|neu,daten}], klaerungen:[…], fragen:[…], aufgaben:[{titel,notiz,bis,wer}], erledigt:[Aufgabe],
       termin:{plan,vorgang}|null, punkte:[{karte,id,done,beleg}], protokoll: Datei im Desktop|null} */
create or replace function public.office_besprechung_festhalten(p_besprechung uuid, p jsonb) returns jsonb
language plpgsql security invoker set search_path to '' as $$
declare
  b public.office_besprechungen%rowtype;
  v_uid uuid := (select auth.uid());
  v_datum date; v_dok uuid; v_termin text := ''; v_wer uuid; v_id uuid; v_n integer; v_erledigt integer := 0; v_punkte integer := 0; v_aufgaben integer := 0; v_ids uuid[] := '{}';
  v_zahl jsonb := '{}'::jsonb; v_alt integer; v_neu integer; v_entschieden integer;
  x jsonb; r record;
begin
  select * into b from public.office_besprechungen where id = p_besprechung for update;
  if b.id is null then raise exception 'Dieses Gespräch ist nicht da.' using errcode = 'P0002'; end if;
  if b.status = 'festgehalten' then raise exception 'Dieses Gespräch ist schon festgehalten.' using errcode = '22023'; end if;
  v_datum := nullif(p ->> 'datum', '')::date;
  if v_datum is null then raise exception 'Das Datum des Gesprächs fehlt.' using errcode = '22023'; end if;
  select count(*) into v_entschieden from jsonb_array_elements(coalesce(p -> 'entscheidungen', '[]'::jsonb)) e where e -> 'daten' ->> 'status' = 'entschieden';
  if v_entschieden > 0 and not (select private.office_leads_project(b.project_id)) then
    raise exception 'Entscheidungen hält die Projektleitung fest.' using errcode = '42501';
  end if;
  perform set_config('office.ausgeben', b.id::text, true);

  -- 1 bis 3 · Listen: vorhandene Zeilen fortschreiben, neue anlegen
  for r in select * from (values ('entscheidungsliste', 'entscheidungen'), ('klaerungsliste', 'klaerungen'), ('fragenliste', 'fragen')) as l(art, feld) loop
    continue when jsonb_array_length(coalesce(p -> r.feld, '[]'::jsonb)) = 0;
    select d.id into v_dok from public.office_projektdokumente d where d.project_id = b.project_id and d.art = r.art;
    if v_dok is null then
      insert into public.office_projektdokumente (project_id, art, owner_id, meta) values (b.project_id, r.art, v_uid, '{}'::jsonb) returning id into v_dok;
    end if;
    v_alt := 0; v_neu := 0;
    for x in select value from jsonb_array_elements(p -> r.feld) with ordinality as t(value, o) order by o loop
      if coalesce(x ->> 'zeile', '') <> '' then
        update public.office_projektdokument_zeilen z set daten = z.daten || (x -> 'daten') where z.id = (x ->> 'zeile')::uuid and z.dokument_id = v_dok;
        get diagnostics v_n = row_count;
        if v_n = 0 then raise exception 'Eine Zeile der Listen gibt es nicht mehr. Bitte die Seite neu laden.' using errcode = '40001'; end if;
        v_alt := v_alt + 1;
      else
        insert into public.office_projektdokument_zeilen (dokument_id, daten, created_by) values (v_dok, x -> 'daten', v_uid);
        v_neu := v_neu + 1;
      end if;
    end loop;
    v_zahl := v_zahl || jsonb_build_object(r.feld, jsonb_build_object('alt', v_alt, 'neu', v_neu));
  end loop;

  -- 4 · Aufgaben im Planner, für jemanden aus dem Team oder noch für niemanden; erledigte abschließen
  for x in select value from jsonb_array_elements(coalesce(p -> 'aufgaben', '[]'::jsonb)) with ordinality as t(value, o) order by o loop
    continue when coalesce(btrim(x ->> 'titel'), '') = '';
    v_wer := null;
    select m.user_id into v_wer from public.office_project_members m where m.project_id = b.project_id and m.user_id = nullif(x ->> 'wer', '')::uuid;
    insert into public.isabella_tasks (user_id, project_id, title, notes, due_date, work_status, assignee_person_id, metadata)
    values (v_uid, b.project_id, left(btrim(x ->> 'titel'), 200), coalesce(left(x ->> 'notiz', 3990), ''), nullif(x ->> 'bis', '')::date, 'not_started', v_wer,
      jsonb_build_object('source', 'besprechung', 'besprechung_id', b.id)) returning id into v_id;
    if v_wer is not null then
      insert into public.minds_work_task_assignees (task_id, person_id, project_id, user_id) values (v_id, v_wer, b.project_id, v_uid) on conflict do nothing;
    end if;
    v_aufgaben := v_aufgaben + 1; v_ids := v_ids || v_id;
  end loop;
  update public.isabella_tasks t set completed_at = now(), work_status = 'completed', updated_at = now()
   where t.project_id = b.project_id and t.completed_at is null and t.metadata ->> 'source' = 'besprechung'
     and t.id::text in (select value from jsonb_array_elements_text(coalesce(p -> 'erledigt', '[]'::jsonb)));
  get diagnostics v_erledigt = row_count;

  -- 5 · Terminplan: dieses Gespräch hat stattgefunden; geplante Termine ändern sich nicht
  if jsonb_typeof(p -> 'termin') = 'object' then
    update public.office_terminplan_instances t
       set state = jsonb_set(t.state, '{tasks}', (select jsonb_agg(case when k.v ->> 'id' = p -> 'termin' ->> 'vorgang'
             then k.v || jsonb_build_object('status', 'Abgeschlossen', 'progress', 100, 'actualEnd', to_char(v_datum, 'YYYY-MM-DD')) else k.v end order by k.o)
             from jsonb_array_elements(t.state -> 'tasks') with ordinality as k(v, o))), updated_at = now()
     where t.id = (p -> 'termin' ->> 'plan')::uuid and t.project_id = b.project_id
       and exists (select 1 from jsonb_array_elements(t.state -> 'tasks') q where q ->> 'id' = p -> 'termin' ->> 'vorgang' and coalesce(q ->> 'status', '') <> 'Abgeschlossen');
    get diagnostics v_n = row_count;
    v_termin := case when v_n > 0 then 'abgeschlossen' else 'unverändert' end;
  end if;

  -- 6 · Prüfpunkte der Karten, mit dem Satz, der sie belegt
  for r in select (q ->> 'karte')::uuid as karte, jsonb_object_agg(q ->> 'id', q) as punkte
             from jsonb_array_elements(coalesce(p -> 'punkte', '[]'::jsonb)) q group by 1 loop
    update public.isabella_tasks t
       set checklist = (select jsonb_agg(case when r.punkte ? (c.v ->> 'id') then c.v || jsonb_build_object(
             'done', coalesce((c.v ->> 'done')::boolean, false) or coalesce((r.punkte -> (c.v ->> 'id') ->> 'done')::boolean, false),
             'beleg', left(r.punkte -> (c.v ->> 'id') ->> 'beleg', 400)) else c.v end order by c.o)
             from jsonb_array_elements(t.checklist) with ordinality as c(v, o)), updated_at = now()
     where t.id = r.karte and t.project_id = b.project_id and jsonb_typeof(t.checklist) = 'array' and jsonb_array_length(t.checklist) > 0;
    get diagnostics v_n = row_count;
    if v_n > 0 then v_punkte := v_punkte + (select count(*) from jsonb_object_keys(r.punkte)); end if;
  end loop;

  -- 7 · Das Gespräch steht fest; die rohe Mitschrift braucht niemand mehr
  update public.office_besprechungen set status = 'festgehalten', datum = v_datum, notizen = '', festgehalten_am = now(), festgehalten_von = v_uid,
    nachweis = jsonb_strip_nulls(v_zahl || jsonb_build_object('entschieden', nullif(v_entschieden, 0), 'aufgaben', nullif(v_aufgaben, 0), 'aufgaben_ids', to_jsonb(v_ids), 'erledigt', nullif(v_erledigt, 0),
      'termin', nullif(v_termin, ''), 'punkte', nullif(v_punkte, 0), 'protokoll', nullif(p ->> 'protokoll', '')))
   where id = b.id;
  return (select n.nachweis from public.office_besprechungen n where n.id = b.id);
end $$;
revoke all on function public.office_besprechung_festhalten(uuid, jsonb) from public, anon;
grant execute on function public.office_besprechung_festhalten(uuid, jsonb) to authenticated;
comment on function public.office_besprechung_festhalten(uuid, jsonb) is
  'Hält ein Gespräch fest: schreibt Entscheidungen, Klärungen, Fragen, Aufgaben, Terminplan und Prüfpunkte in einem Zug. Für das Projektteam; Entscheidungen nur die Projektleitung.';
