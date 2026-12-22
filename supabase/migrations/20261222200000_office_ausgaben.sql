-- TBA Office · Ausgaben: etwas verlässt das Büro (22.12.2026, Claude; Edgar Martínez, 22.12.2026, zu «Entregar, recibir,
-- reunirse»: «como por ejemplo en Planfred (pero 10 veces mejor) y ligado como tú propones a todo el sistema de Office»).
--
-- office_ausgaben                 ein Paket aus Plänen und Unterlagen, vom Entwurf bis «ausgegeben»; danach unveränderlich
-- office_ausgabe_ausgeben(id, …)  schreibt eine Ausgabe in einem Zug in alle Register: Liste «Ausgaben», Planliste, Pages,
--                                 Terminplan, Prüfpunkte der Karte. Entweder alles oder nichts.
--
-- Vorbereiten darf das Projektteam, ausgeben die Projektleitung (oder ein Admin). Die Funktion läuft mit den Rechten der Person,
-- die ausgibt: Sie kann nichts, was die Person nicht auch von Hand könnte. Was ausgegeben ist, ändert niemand mehr; was dazukommt,
-- ist eine Nachlieferung (nachtrag_zu). Ihre Dateien bleiben im Desktop: Löschen geht nicht mehr, umbenennen und verschieben schon.
-- Bestehende Tabellen behalten ihre Spalten; drei Funktionen bekommen je eine Zeile mehr (unten): private.office_ereignis,
-- private.office_ereignis_desktop und private.office_projekt_frage_mitteilen.

create table public.office_ausgaben (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.office_projects(id) on delete cascade,
  -- Die Zeile der Liste «Ausgaben», aus der sie kommt (oder die beim Ausgeben entsteht).
  zeile_id uuid references public.office_projektdokument_zeilen(id) on delete set null,
  nachtrag_zu uuid references public.office_ausgaben(id) on delete set null,
  titel text not null check (char_length(btrim(titel)) between 1 and 200),
  datum date,
  status text not null default 'entwurf' check (status in ('entwurf','vorgelegt','ausgegeben')),
  -- plaene [{datei_id,name,nummer,titel,index,massstab,format,datum,gruppe,zeile,aenderung,vorschau_pfad,austausch,kopf,eigen}],
  -- unterlagen [{datei_id,name,titel}], fehlt [{zeile,titel}]
  inhalt jsonb not null default '{}'::jsonb check (jsonb_typeof(inhalt) = 'object' and octet_length(inhalt::text) <= 600000),
  empfaenger jsonb not null default '[]'::jsonb check (jsonb_typeof(empfaenger) = 'array' and octet_length(empfaenger::text) <= 40000),
  nachricht jsonb not null default '{}'::jsonb check (jsonb_typeof(nachricht) = 'object' and octet_length(nachricht::text) <= 60000),
  optionen jsonb not null default '{}'::jsonb check (jsonb_typeof(optionen) = 'object' and octet_length(optionen::text) <= 12000),
  -- Was beim Ausgeben geschrieben wurde.
  nachweis jsonb not null default '{}'::jsonb check (jsonb_typeof(nachweis) = 'object' and octet_length(nachweis::text) <= 60000),
  ausgegeben_am timestamptz,
  ausgegeben_von uuid references auth.users(id) on delete set null,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  check ((status = 'ausgegeben') = (ausgegeben_am is not null) and (status <> 'ausgegeben' or datum is not null))
);
create index office_ausgaben_projekt on public.office_ausgaben (project_id, datum desc nulls first, created_at desc);
create index office_ausgaben_zeile on public.office_ausgaben (zeile_id);
create index office_ausgaben_nachtrag on public.office_ausgaben (nachtrag_zu);
create index office_ausgaben_wer on public.office_ausgaben (ausgegeben_von);
create index office_ausgaben_created_by on public.office_ausgaben (created_by);
create index office_ausgaben_updated_by on public.office_ausgaben (updated_by);
-- Zwei Personen bereiten dieselbe Ausgabe nicht zweimal vor.
create unique index office_ausgaben_ein_entwurf on public.office_ausgaben (zeile_id)
  where zeile_id is not null and nachtrag_zu is null and status <> 'ausgegeben';
comment on table public.office_ausgaben is
  'Ausgaben eines Projekts: Pläne mit Index und Unterlagen, Empfänger, Nachricht. Nach dem Ausgeben unveränderlich.';

create or replace function private.office_ausgabe_vorher() returns trigger
language plpgsql set search_path to '' as $$
declare v_verweise constant text[] := array['zeile_id', 'nachtrag_zu', 'ausgegeben_von', 'created_by', 'updated_by', 'updated_at'];
begin
  if tg_op = 'INSERT' then
    if new.status = 'ausgegeben' then raise exception 'Eine Ausgabe beginnt als Entwurf.' using errcode = '22023'; end if;
  else
    if old.status = 'ausgegeben' then
      -- Gibt es die Zeile der Liste oder die Person nicht mehr, wird nur der Verweis leer; alles andere bleibt.
      if (to_jsonb(new) - v_verweise) = (to_jsonb(old) - v_verweise) and coalesce(new.zeile_id, old.zeile_id) is not distinct from old.zeile_id
         and coalesce(new.nachtrag_zu, old.nachtrag_zu) is not distinct from old.nachtrag_zu
         and coalesce(new.ausgegeben_von, old.ausgegeben_von) is not distinct from old.ausgegeben_von then return new; end if;
      raise exception 'Was ausgegeben ist, bleibt, wie es ist. Was dazukommt, ist eine Nachlieferung.' using errcode = '22023';
    end if;
    if new.project_id is distinct from old.project_id then raise exception 'Eine Ausgabe wechselt das Projekt nicht.' using errcode = '22023'; end if;
    -- «ausgegeben» setzt nur office_ausgabe_ausgeben (sie nennt die Ausgabe für diese Transaktion).
    if new.status = 'ausgegeben' and coalesce(current_setting('office.ausgeben', true), '') <> new.id::text then
      raise exception 'Ausgeben geht nur über «Ausgeben».' using errcode = '42501';
    end if;
  end if;
  if new.zeile_id is not null and not exists (
      select 1 from public.office_projektdokument_zeilen z join public.office_projektdokumente d on d.id = z.dokument_id
       where z.id = new.zeile_id and d.project_id = new.project_id and d.art = 'ausgaben') then
    raise exception 'Diese Zeile gehört nicht zur Liste «Ausgaben» des Projekts.' using errcode = '23514';
  end if;
  return new;
end $$;
revoke all on function private.office_ausgabe_vorher() from public, anon, authenticated;
create trigger office_ausgaben_1_vorher before insert or update on public.office_ausgaben
  for each row execute function private.office_ausgabe_vorher();
create trigger office_ausgaben_2_beruehrt before update on public.office_ausgaben
  for each row execute function private.office_zeile_beruehrt();

alter table public.office_ausgaben enable row level security;
create policy office_ausgaben_lesen on public.office_ausgaben for select to authenticated
  using ((select private.office_projekt_zugang(project_id)));
create policy office_ausgaben_anlegen on public.office_ausgaben for insert to authenticated
  with check (created_by = (select auth.uid()) and (select private.office_projekt_zugang(project_id))
    and exists (select 1 from public.office_projects p where p.id = project_id and p.status = 'aktiv'));
create policy office_ausgaben_aendern on public.office_ausgaben for update to authenticated
  using ((select private.office_projekt_zugang(project_id))) with check ((select private.office_projekt_zugang(project_id)));
create policy office_ausgaben_verwerfen on public.office_ausgaben for delete to authenticated
  using (status <> 'ausgegeben' and (select private.office_projekt_zugang(project_id)));
revoke all on public.office_ausgaben from anon;
revoke truncate, references, trigger on public.office_ausgaben from authenticated;
grant select, insert, update, delete on public.office_ausgaben to authenticated;

-- ---------- Ein Ereignis je Ausgabe ----------
-- private.office_ereignis bleibt, wie sie war (20261128231728), mit einer Zeile mehr: Während eine Ausgabe in die Register
-- schreibt, entstehen keine einzelnen Ereignisse für Planliste, Terminplan und Planner; dafür eines für die Ausgabe selbst.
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
  -- Eine Ausgabe schreibt in viele Register zugleich; der Assistent merkt sich eine Sache, nicht jede Zelle (22.12.2026).
  if coalesce(current_setting('office.ausgeben', true), '') <> '' and coalesce(p_gruppe, '') not like 'ausgabe:%' then return; end if;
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
create or replace function private.office_ausgabe_ereignis() returns trigger
language plpgsql security definer set search_path to '' as $$
declare v_an text; v_n integer;
begin
  select string_agg(btrim(e ->> 'name'), ', ') into v_an from jsonb_array_elements(new.empfaenger) e where coalesce(btrim(e ->> 'name'), '') <> '';
  v_n := jsonb_array_length(coalesce(new.inhalt -> 'plaene', '[]'::jsonb));
  perform private.office_ereignis(new.project_id, 'liste', 'neu',
    'Ausgegeben: ' || btrim(new.titel) || case when v_an is not null then ' an ' || left(v_an, 120) else '' end || case when v_n = 1 then ', 1 Plan' when v_n > 1 then ', ' || v_n || ' Pläne' else '' end,
    jsonb_strip_nulls(jsonb_build_object('datum', new.datum, 'an', v_an, 'plaene', nullif(v_n, 0))), 'person', new.id::text, 'ausgabe:' || new.id::text);
  return null;
end $$;
revoke all on function private.office_ausgabe_ereignis() from public, anon, authenticated;
create trigger office_ausgaben_3_ereignis after update on public.office_ausgaben
  for each row when (new.status = 'ausgegeben' and old.status <> 'ausgegeben') execute function private.office_ausgabe_ereignis();

-- ---------- Dateien einer Ausgabe ----------
-- private.office_ereignis_desktop bleibt, wie sie war, mit einer Zeile mehr: Solange eine Ausgabe vorbereitet wird, sind ihre
-- Dateien noch keine Neuigkeit (abgelegt, ersetzt, herausgenommen); die Neuigkeit ist die Ausgabe.
create or replace function private.office_ereignis_desktop() returns trigger
language plpgsql security definer set search_path to '' as $function$
declare
  d jsonb := '{}'::jsonb;
  v_ausgabe text := case when tg_op = 'DELETE' then old.metadata ->> 'ausgabe' else new.metadata ->> 'ausgabe' end;
begin
  begin
    if v_ausgabe is not null and not exists (select 1 from public.office_ausgaben a where a.id::text = v_ausgabe and a.status = 'ausgegeben') then return coalesce(new, old); end if;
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

-- Was ausgegeben ist, lässt sich nicht mehr löschen, weder die Zeile noch die Datei. Wird das ganze Projekt gelöscht, geht es mit.
create or replace function private.office_datei_ausgegeben() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if exists (select 1 from public.office_projects p where p.id = old.project_id) then
    raise exception 'Diese Datei ist ausgegeben und bleibt im Desktop.' using errcode = '23514';
  end if;
  return old;
end $$;
revoke all on function private.office_datei_ausgegeben() from public, anon, authenticated;
create trigger office_datei_ausgegeben before delete on public.minds_work_files
  for each row when (old.metadata ? 'ausgegeben') execute function private.office_datei_ausgegeben();
create or replace function private.office_objekt_ausgegeben(p_name text) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.minds_work_files f where f.storage_path = p_name and f.metadata ? 'ausgegeben');
$$;
revoke all on function private.office_objekt_ausgegeben(text) from public, anon;
grant execute on function private.office_objekt_ausgegeben(text) to authenticated;
create policy office_ausgegeben_bleibt on storage.objects as restrictive for delete to authenticated
  using (bucket_id <> 'minds-work' or not private.office_objekt_ausgegeben(name));

-- ---------- Der Projektleitung vorlegen ----------
-- private.office_projekt_frage_mitteilen bleibt, wie sie war, mit einer Ausnahme mehr: Legt jemand aus dem Team eine Ausgabe vor,
-- bekommt die Projektleitung eine Mitteilung, zu ihren Zeiten. Wer selbst leitet, bekommt keine.
create or replace function private.office_projekt_frage_mitteilen() returns trigger
language plpgsql security definer set search_path to '' as $function$
declare
  v_an uuid; v_ort text; v_wann timestamptz; v_alt public.office_push_nachrichten; v_anzahl integer; v_text text;
begin
  -- Nur, was das Office selbst findet und was nicht warten kann; der Projektbeginn (von einer Person) meldet nichts.
  if new.status <> 'offen' or new.quelle not in ('system', 'ki') and new.schluessel not like 'ausgabe:%' or new.gewicht < 85 or new.schluessel like 'stand:%'
     or new.schluessel like 'dauer:%' then return new; end if;   -- eine Dauer meldet office_abgleich_hinweise dem ganzen Team
  begin
    select p.projektleiter_id, btrim(coalesce(p.number, '') || ' ' || coalesce(p.name, '')) into v_an, v_ort
      from public.office_projects p where p.id = new.project_id and p.status = 'aktiv';
    if v_an is null or v_an is not distinct from new.created_by or not private.office_push_hat_ziel(v_an) then return new; end if;
    v_text := btrim(regexp_replace(new.titel || '. ' || new.text, '\s+', ' ', 'g'));
    v_wann := private.office_push_zeitpunkt(v_an, now());
    select * into v_alt from public.office_push_nachrichten n
     where n.user_id = v_an and n.status = 'wartet' and n.dedupe like 'frage:' || new.project_id::text || ':%'
     order by n.created_at desc limit 1 for update skip locked;
    if found then
      v_anzahl := coalesce((v_alt.ergebnis->>'anzahl')::integer, 1) + 1;
      update public.office_push_nachrichten n set text = left(v_anzahl || ' Hinweise. Zuletzt: ' || v_text, 600), ergebnis = jsonb_build_object('anzahl', v_anzahl) where n.id = v_alt.id;
    else
      insert into public.office_push_nachrichten (user_id, art, titel, text, ziel, quelle_id, dedupe, naechster_versuch, gueltig_bis, ergebnis)
      values (v_an, 'hinweis', left('Braucht Sie · ' || coalesce(nullif(v_ort, ''), 'Projekt'), 80), left(v_text, 600), 'work', new.project_id,
              'frage:' || new.project_id::text || ':' || new.id::text, v_wann, v_wann + interval '24 hours', jsonb_build_object('anzahl', 1))
      on conflict (dedupe) do nothing;
    end if;
  exception when others then raise warning 'office_projekt_frage_mitteilen: %', sqlerrm;
  end;
  return new;
end $function$;

-- ---------- Ausgeben ----------
/* p: {datum, ausgabe:{…Felder der Liste «Ausgaben»}, planliste:[{zeile|neu, daten}], pages:{…}|null, termin:{plan,vorgang}|null,
       punkte:[{karte,id,done,beleg}]}; planliste und pages.plaene in der Reihenfolge der Pläne des Pakets. */
create or replace function public.office_ausgabe_ausgeben(p_ausgabe uuid, p jsonb) returns jsonb
language plpgsql security invoker set search_path to '' as $$
declare
  a public.office_ausgaben%rowtype;
  v_uid uuid := (select auth.uid());
  v_datum date;
  v_dok uuid; v_zeile uuid; v_nr integer; v_id uuid; v_patch jsonb;
  v_zeilen uuid[] := '{}'; v_inhalt jsonb; v_neu integer := 0; v_alt integer := 0; v_punkte integer := 0; v_n integer;
  v_stand uuid; v_plan uuid; v_sort integer; v_pages text := 'nicht gewünscht'; v_termin text := '';
  x jsonb; i integer; r record;
begin
  select * into a from public.office_ausgaben where id = p_ausgabe for update;
  if a.id is null then raise exception 'Diese Ausgabe ist nicht da.' using errcode = 'P0002'; end if;
  if not (select private.office_leads_project(a.project_id)) then
    raise exception 'Ausgeben darf die Projektleitung.' using errcode = '42501';
  end if;
  if a.status = 'ausgegeben' then raise exception 'Diese Ausgabe ist schon ausgegeben.' using errcode = '22023'; end if;
  v_datum := nullif(p ->> 'datum', '')::date;
  if v_datum is null then raise exception 'Das Datum der Ausgabe fehlt.' using errcode = '22023'; end if;
  perform set_config('office.ausgeben', a.id::text, true);

  -- 1 · Liste «Ausgaben»: ihre Zeile oder eine neue
  select d.id into v_dok from public.office_projektdokumente d where d.project_id = a.project_id and d.art = 'ausgaben';
  if v_dok is null then
    insert into public.office_projektdokumente (project_id, art, owner_id, meta) values (a.project_id, 'ausgaben', v_uid, '{}'::jsonb) returning id into v_dok;
  end if;
  if a.zeile_id is not null and a.nachtrag_zu is null then
    update public.office_projektdokument_zeilen z set daten = z.daten || ((p -> 'ausgabe') - 'anlass')
     where z.id = a.zeile_id and z.dokument_id = v_dok returning z.id, z.nr into v_zeile, v_nr;
  end if;
  if v_zeile is null then
    insert into public.office_projektdokument_zeilen (dokument_id, daten, created_by) values (v_dok, p -> 'ausgabe', v_uid) returning id, nr into v_zeile, v_nr;
  end if;

  -- 2 · Planliste: Index, Datum, Änderung und die Spalte dieser Ausgabe
  if jsonb_array_length(coalesce(p -> 'planliste', '[]'::jsonb)) > 0 then
    select d.id into v_dok from public.office_projektdokumente d where d.project_id = a.project_id and d.art = 'planliste';
    if v_dok is null then
      insert into public.office_projektdokumente (project_id, art, owner_id, meta) values (a.project_id, 'planliste', v_uid, '{}'::jsonb) returning id into v_dok;
    end if;
    for x in select value from jsonb_array_elements(p -> 'planliste') with ordinality as t(value, o) order by o loop
      v_id := null;
      v_patch := (x -> 'daten') || case when v_nr between 1 and 10 and coalesce(x -> 'daten' ->> 'index', '') <> ''
        then jsonb_build_object('a' || v_nr, x -> 'daten' ->> 'index') else '{}'::jsonb end;
      if coalesce(x ->> 'zeile', '') <> '' then
        update public.office_projektdokument_zeilen z set daten = z.daten || v_patch
         where z.id = (x ->> 'zeile')::uuid and z.dokument_id = v_dok returning z.id into v_id;
        if v_id is null then raise exception 'Eine Zeile der Planliste gibt es nicht mehr. Bitte die Seite neu laden.' using errcode = '40001'; end if;
        v_alt := v_alt + 1;
      else
        insert into public.office_projektdokument_zeilen (dokument_id, daten, created_by) values (v_dok, v_patch, v_uid) returning id into v_id;
        v_neu := v_neu + 1;
      end if;
      v_zeilen := v_zeilen || v_id;
    end loop;
  end if;

  -- 3 · Pages: ein Planstand mit diesen Fassungen, für die gewählten Leser
  if jsonb_typeof(p -> 'pages') = 'object' then
    if not exists (select 1 from public.office_pages_seiten s where s.project_id = a.project_id) then v_pages := 'keine Seite';
    else
      x := p -> 'pages';
      insert into public.office_pages_staende (project_id, titel, art, datum, phase, fuer_bauherr, fuer_fachplanung, veroeffentlicht)
      values (a.project_id, left(x ->> 'titel', 160), x ->> 'art', v_datum, nullif(left(x ->> 'phase', 80), ''),
        coalesce((x ->> 'fuer_bauherr')::boolean, false), coalesce((x ->> 'fuer_fachplanung')::boolean, false), true) returning id into v_stand;
      select coalesce(max(l.sortierung), 0) into v_sort from public.office_pages_plaene l where l.project_id = a.project_id;
      i := 0;
      for x in select value from jsonb_array_elements(p -> 'pages' -> 'plaene') with ordinality as t(value, o) order by o loop
        i := i + 1; v_plan := null;
        continue when coalesce(x ->> 'datei_id', '') = '';
        select l.id into v_plan from public.office_pages_plaene l
         where l.project_id = a.project_id
           and not exists (select 1 from public.office_pages_plan_indizes n where n.plan_id = l.id and n.stand_id = v_stand)
           and (l.planliste_zeile_id = v_zeilen[i] or lower(btrim(l.titel)) = lower(btrim(x ->> 'titel')))
         order by (l.planliste_zeile_id is not distinct from v_zeilen[i]) desc, l.sortierung limit 1;
        if v_plan is null then
          v_sort := v_sort + 10;
          insert into public.office_pages_plaene (project_id, nummer, titel, gruppe, massstab, planliste_zeile_id, sortierung)
          values (a.project_id, nullif(left(x ->> 'nummer', 60), ''), left(x ->> 'titel', 160), x ->> 'gruppe', nullif(left(x ->> 'massstab', 20), ''), v_zeilen[i], v_sort)
          returning id into v_plan;
        else
          update public.office_pages_plaene l set planliste_zeile_id = coalesce(l.planliste_zeile_id, v_zeilen[i]), nummer = coalesce(l.nummer, nullif(left(x ->> 'nummer', 60), ''))
           where l.id = v_plan and (l.planliste_zeile_id is null or l.nummer is null);
        end if;
        insert into public.office_pages_plan_indizes (project_id, plan_id, stand_id, index_bez, datei_id, vorschau_pfad, aenderung)
        values (a.project_id, v_plan, v_stand, left(coalesce(x ->> 'index', ''), 12), (x ->> 'datei_id')::uuid, nullif(x ->> 'vorschau_pfad', ''), nullif(left(x ->> 'aenderung', 2000), ''));
      end loop;
      insert into public.office_pages_verlauf (project_id, datum, art, titel, stand_id, fuer_bauherr, fuer_fachplanung, veroeffentlicht)
      select a.project_id, v_datum, 'planstand', left(s.titel, 200), s.id, s.fuer_bauherr, s.fuer_fachplanung, true from public.office_pages_staende s where s.id = v_stand;
      v_pages := 'gezeigt';
    end if;
  end if;

  -- 4 · Terminplan: der Vorgang dieser Ausgabe ist geschehen; geplante Termine ändern sich nicht
  if jsonb_typeof(p -> 'termin') = 'object' then
    update public.office_terminplan_instances t
       set state = jsonb_set(t.state, '{tasks}', (select jsonb_agg(case when k.v ->> 'id' = p -> 'termin' ->> 'vorgang'
             then k.v || jsonb_build_object('status', 'Abgeschlossen', 'progress', 100, 'actualEnd', to_char(v_datum, 'YYYY-MM-DD')) else k.v end order by k.o)
             from jsonb_array_elements(t.state -> 'tasks') with ordinality as k(v, o))), updated_at = now()
     where t.id = (p -> 'termin' ->> 'plan')::uuid and t.project_id = a.project_id
       and exists (select 1 from jsonb_array_elements(t.state -> 'tasks') q where q ->> 'id' = p -> 'termin' ->> 'vorgang' and coalesce(q ->> 'status', '') <> 'Abgeschlossen');
    get diagnostics v_n = row_count;
    v_termin := case when v_n > 0 then 'abgeschlossen' else 'unverändert' end;
  end if;

  -- 5 · Prüfpunkte der Karte, mit dem Satz, der sie belegt; die Karte selbst bleibt beim Team
  for r in select (e ->> 'karte')::uuid as karte, jsonb_object_agg(e ->> 'id', e) as punkte
             from jsonb_array_elements(coalesce(p -> 'punkte', '[]'::jsonb)) e group by 1 loop
    update public.isabella_tasks t
       set checklist = (select jsonb_agg(case when r.punkte ? (c.v ->> 'id') then c.v || jsonb_build_object(
             'done', coalesce((c.v ->> 'done')::boolean, false) or coalesce((r.punkte -> (c.v ->> 'id') ->> 'done')::boolean, false),
             'beleg', left(r.punkte -> (c.v ->> 'id') ->> 'beleg', 400)) else c.v end order by c.o)
             from jsonb_array_elements(t.checklist) with ordinality as c(v, o)), updated_at = now()
     where t.id = r.karte and t.project_id = a.project_id and jsonb_typeof(t.checklist) = 'array' and jsonb_array_length(t.checklist) > 0;
    get diagnostics v_n = row_count;
    if v_n > 0 then v_punkte := v_punkte + (select count(*) from jsonb_object_keys(r.punkte)); end if;
  end loop;

  -- 6 · Die Frage «ist vorbereitet» ist beantwortet, die Ausgabe steht fest
  update public.office_projekt_fragen f set status = 'beantwortet', antwort = 'Ausgegeben am ' || to_char(v_datum, 'DD.MM.YYYY') || '.', antwort_quelle = 'person', beantwortet_von = v_uid, beantwortet_am = now()
   where f.project_id = a.project_id and f.schluessel = 'ausgabe:' || a.id;
  -- Ihre Dateien bleiben ab jetzt im Desktop.
  update public.minds_work_files f set metadata = coalesce(f.metadata, '{}'::jsonb) || jsonb_build_object('ausgegeben', a.id)
   where f.project_id = a.project_id and f.id::text in (
     select e ->> 'datei_id' from jsonb_array_elements(coalesce(a.inhalt -> 'plaene', '[]'::jsonb) || coalesce(a.inhalt -> 'unterlagen', '[]'::jsonb)) e
     union select x ->> 'datei_id' from jsonb_array_elements(coalesce(a.inhalt -> 'plaene', '[]'::jsonb)) e, jsonb_array_elements(coalesce(e -> 'austausch', '[]'::jsonb)) x);
  v_inhalt := a.inhalt;
  for i in 1 .. coalesce(array_length(v_zeilen, 1), 0) loop
    if jsonb_typeof(v_inhalt #> array['plaene', (i - 1)::text]) = 'object' then
      v_inhalt := jsonb_set(v_inhalt, array['plaene', (i - 1)::text, 'zeile'], to_jsonb(v_zeilen[i]::text));
    end if;
  end loop;
  update public.office_ausgaben set status = 'ausgegeben', datum = v_datum, zeile_id = v_zeile, inhalt = v_inhalt, ausgegeben_am = now(), ausgegeben_von = v_uid,
    nachweis = jsonb_strip_nulls(jsonb_build_object('liste_nr', v_nr, 'planliste_geaendert', v_alt, 'planliste_neu', v_neu, 'pages', v_pages, 'stand', v_stand, 'termin', nullif(v_termin, ''), 'punkte', v_punkte))
   where id = a.id;
  return (select n.nachweis from public.office_ausgaben n where n.id = a.id);
end $$;
revoke all on function public.office_ausgabe_ausgeben(uuid, jsonb) from public, anon;
grant execute on function public.office_ausgabe_ausgeben(uuid, jsonb) to authenticated;
comment on function public.office_ausgabe_ausgeben(uuid, jsonb) is
  'Gibt eine vorbereitete Ausgabe aus: schreibt Ausgaben, Planliste, Pages, Terminplan und Prüfpunkte in einem Zug. Nur Projektleitung.';
