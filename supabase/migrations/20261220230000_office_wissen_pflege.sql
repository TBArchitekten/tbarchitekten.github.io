-- TBA Office · Wissenspflege des Office (20.12.2026, Claude; Edgar: «Las páginas del Wissen solo las escribe Claude con
-- tu cuenta. En un proyecto sin ti en el equipo, los Beiträge se quedan sin integrar … esto también te pido lo
-- resuelvas»; «si alguien más sube documentos o usa los Threads deberían de alimentar el Wissen también»).
-- Bisher hielten drei geplante Aufgaben von Claude mit Edgars Konto das Projektwissen aktuell (Desktop ins Wissen, Listen
-- ins Wissen, Projektwissen pflegen); sie erreichten nur Projekte, in deren Team er ist. Jetzt pflegt das Office selbst das
-- Wissen jedes aktiven Projekts, jede Nacht (Funktion office-wissen-pflege, aufgerufen von pg_cron mit eigenem Geheimnis):
--   1. neue oder geänderte Dokumente im Desktop (mit Lesefassung) werden ein Beitrag «Desktop: <Name>»;
--   2. was sich in den Listen geändert hat, wird ein Beitrag «<Liste>: Stand vom <Datum>»;
--   3. offene Beiträge werden in die Seiten eingearbeitet; Entscheidungen der Bauherrschaft gehen als Vorschlag in die
--      Entscheidungsliste, Entscheidungen der Projektleitung zur eigenen Planung als Vorschlag ins Wissen;
--   4. in der Nacht auf Samstag eine Durchsicht aller Seiten (offene Entscheidungen, vergangene Termine, Widersprüche,
--      doppelte Seiten).
-- Geschrieben wird nur über die Funktionen unten, und nur vom Dienst (service_role): keine Person, kein Konto. Seiten und
-- Beiträge der Pflege tragen «Wissenspflege» statt einer Person. Wo eine Spalte eine Person verlangt (eine neue Seite, ein
-- Vorschlag in der Entscheidungsliste), steht die Projektleitung, sonst ein Mitglied des Projektteams; die Herkunft
-- «Wissenspflege des Office» steht dabei. Nichts wird gelöscht; jede frühere Fassung einer Seite bleibt im Verlauf.
-- Neu: drei Tabellen (Quellen, Läufe, Pläne) mit RLS und Funktionen nur für den Dienst. An bestehenden Tabellen,
-- Funktionen und Rechten ändert sich nichts.

-- ---------- Was schon gelesen ist: je Dokument und Fassung, je Liste bis zu welcher Änderung, je Woche die Durchsicht ----------
create table public.office_wissen_pflege_quellen (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.office_projects(id) on delete cascade,
  art text not null check (art in ('datei', 'liste', 'woche')),
  ref_id uuid not null,
  fassung text not null check (char_length(fassung) between 1 and 200),
  ergebnis text not null check (ergebnis in ('geteilt', 'bereits_geteilt', 'ohne_wissen', 'uebersprungen', 'fehler', 'erledigt')),
  beitrag_id uuid references public.office_wissen_beitraege(id) on delete set null,
  hinweis text check (hinweis is null or char_length(hinweis) <= 300),
  created_at timestamptz not null default now(),
  unique (art, ref_id, fassung)
);
create index office_wissen_pflege_quellen_projekt on public.office_wissen_pflege_quellen (project_id, art, created_at desc);
alter table public.office_wissen_pflege_quellen enable row level security;
create policy office_wissen_pflege_quellen_lesen on public.office_wissen_pflege_quellen
  for select to authenticated using ((select private.office_project_team_has_access(project_id)));
revoke all on table public.office_wissen_pflege_quellen from anon, authenticated;
grant select on table public.office_wissen_pflege_quellen to authenticated;
grant all on table public.office_wissen_pflege_quellen to service_role;
comment on table public.office_wissen_pflege_quellen is
  'Wissenspflege des Office: welche Fassung eines Dokuments, bis zu welcher Änderung eine Liste und welche Wochendurchsicht schon verarbeitet ist. Schreibt nur der Dienst; liest das Projektteam.';

-- ---------- Läufe: wann, wie viel, mit welchem Ergebnis (ohne Texte) ----------
create table public.office_wissen_pflege_laeufe (
  id uuid primary key default gen_random_uuid(),
  modus text not null check (modus in ('nacht', 'einzeln')),
  status text not null default 'laeuft' check (status in ('laeuft', 'fertig', 'teilweise', 'fehler')),
  begonnen_am timestamptz not null default now(),
  beendet_am timestamptz,
  zahlen jsonb not null default '{}'::jsonb check (jsonb_typeof(zahlen) = 'object' and octet_length(zahlen::text) <= 8000),
  fehler text check (fehler is null or char_length(fehler) <= 300)
);
create index office_wissen_pflege_laeufe_zeit on public.office_wissen_pflege_laeufe (begonnen_am desc);
alter table public.office_wissen_pflege_laeufe enable row level security;
create policy office_wissen_pflege_laeufe_lesen on public.office_wissen_pflege_laeufe
  for select to authenticated using ((select private.office_is_admin()));
revoke all on table public.office_wissen_pflege_laeufe from anon, authenticated;
grant select on table public.office_wissen_pflege_laeufe to authenticated;
grant all on table public.office_wissen_pflege_laeufe to service_role;
comment on table public.office_wissen_pflege_laeufe is
  'Wissenspflege des Office: die Läufe mit Zahlen, ohne Inhalte. Lesen Administratoren (Systemstatus).';

-- ---------- Pläne: was ein Lauf in die Seiten einarbeiten will, über mehrere Aufrufe hinweg ----------
create table public.office_wissen_pflege_plaene (
  project_id uuid primary key references public.office_projects(id) on delete cascade,
  art text not null check (art in ('beitraege', 'woche')),
  aufgaben jsonb not null default '[]'::jsonb check (jsonb_typeof(aufgaben) = 'array' and octet_length(aufgaben::text) <= 60000),
  beitraege uuid[] not null default '{}',
  erstellt_am timestamptz not null default now(),
  erledigt_am timestamptz
);
alter table public.office_wissen_pflege_plaene enable row level security;
create policy office_wissen_pflege_plaene_lesen on public.office_wissen_pflege_plaene
  for select to authenticated using ((select private.office_is_admin()));
revoke all on table public.office_wissen_pflege_plaene from anon, authenticated;
grant select on table public.office_wissen_pflege_plaene to authenticated;
grant all on table public.office_wissen_pflege_plaene to service_role;
comment on table public.office_wissen_pflege_plaene is
  'Wissenspflege des Office: der laufende Plan je Projekt (welche Seiten aus welchen Beiträgen). Schreibt nur der Dienst.';

-- Ausgangsstand der Listen: was Claude bis zu seinem letzten Lauf («Listen ins Wissen», 18.12.2026, 21:41 UTC) geteilt
-- hat, kommt nicht noch einmal. Ein zweiter Lauf der Migration ändert nichts.
insert into public.office_wissen_pflege_quellen (project_id, art, ref_id, fassung, ergebnis, hinweis)
select d.project_id, 'liste', d.id,
       coalesce((select max(a.id) from public.office_projektdokument_aenderungen a
                  where a.dokument_id = d.id and a.created_at <= timestamptz '2026-12-18 21:41:48+00'), 0)::text,
       'erledigt', 'Ausgangsstand der Wissenspflege (bis zum letzten Lauf von «Listen ins Wissen»)'
  from public.office_projektdokumente d
 where d.art in ('klaerungsliste', 'fragenliste', 'fachplanerbedarf', 'schnittstellen', 'eingang', 'projektstartvermerk', 'kickoff')
on conflict (art, ref_id, fassung) do nothing;

-- ---------- Wer in einer Spalte steht, die eine Person verlangt: Projektleitung, sonst ein Mitglied des Teams ----------
create or replace function private.office_wissen_pflege_person(p_project uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select p.projektleiter_id from public.office_projects p
       join public.office_members m on m.user_id = p.projektleiter_id and m.is_active
      where p.id = p_project),
    (select pm.user_id from public.office_project_members pm
       join public.office_members m on m.user_id = pm.user_id and m.is_active
      where pm.project_id = p_project order by pm.created_at limit 1))
$$;
revoke all on function private.office_wissen_pflege_person(uuid) from public, anon, authenticated;

-- Nur aktive Projekte werden gepflegt.
create or replace function private.office_wissen_pflege_aktiv(p_project uuid)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.office_projects p where p.id = p_project and p.status = 'aktiv') then
    raise exception 'Nur aktive Projekte werden gepflegt.' using errcode = '22023';
  end if;
end $$;
revoke all on function private.office_wissen_pflege_aktiv(uuid) from public, anon, authenticated;

-- ---------- Ein Lauf beginnt nur, wenn keiner läuft (ein hängender gilt nach 15 Minuten als beendet) ----------
create or replace function public.office_wissen_pflege_beginnen(p_modus text default 'nacht')
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext('office_wissen_pflege'));
  update public.office_wissen_pflege_laeufe set status = 'teilweise', beendet_am = now(), fehler = 'nicht beendet (Zeit abgelaufen)'
   where status = 'laeuft' and begonnen_am < now() - interval '15 minutes';
  if exists (select 1 from public.office_wissen_pflege_laeufe where status = 'laeuft') then
    return null;
  end if;
  insert into public.office_wissen_pflege_laeufe (modus) values (case when p_modus = 'einzeln' then 'einzeln' else 'nacht' end)
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.office_wissen_pflege_beenden(p_lauf uuid, p_status text, p_zahlen jsonb default '{}'::jsonb,
  p_fehler text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.office_wissen_pflege_laeufe
     set status = case when p_status in ('fertig', 'teilweise', 'fehler') then p_status else 'fehler' end,
         beendet_am = now(),
         zahlen = case when jsonb_typeof(p_zahlen) = 'object' and octet_length(p_zahlen::text) <= 8000 then p_zahlen else '{}'::jsonb end,
         fehler = left(nullif(btrim(coalesce(p_fehler, '')), ''), 300)
   where id = p_lauf and status = 'laeuft';
end $$;

-- ---------- Was zu lesen ist ----------
-- Dokumente mit Lesefassung, deren Fassung noch nicht verarbeitet ist (älteste zuerst). Hat Claude dieselbe Datei schon
-- geteilt («Desktop: <Name>» nach der Lesefassung), ist sie es auch. Zwei Fehlversuche je Fassung: übersprungen.
create or replace function public.office_wissen_pflege_offene_dateien(p_project uuid, p_limit integer default 12)
returns table (file_id uuid, name text, mime_type text, ordner text, fassung text, gelesen_am timestamptz, geteilt_beitrag uuid)
language sql stable security definer set search_path = '' as $$
  with f as (
    select w.id, w.name, w.mime_type, w.folder_id,
           (select s.source_version from public.minds_work_source_segments s where s.file_id = w.id order by s.created_at desc, s.segment_no limit 1) as fassung,
           (select max(s.created_at) from public.minds_work_source_segments s where s.file_id = w.id) as gelesen_am
      from public.minds_work_files w
     where w.project_id = p_project and w.index_status = 'indexed'
  )
  select f.id, f.name, f.mime_type, (select o.name from public.minds_work_folders o where o.id = f.folder_id), f.fassung, f.gelesen_am,
         (select b.id from public.office_wissen_beitraege b
           where b.project_id = p_project and b.titel = left('Desktop: ' || f.name, 200) and b.created_at >= f.gelesen_am
           order by b.created_at desc limit 1)
    from f
   where f.fassung is not null and f.gelesen_am < now() - interval '20 minutes'
     and not exists (select 1 from public.office_wissen_pflege_quellen q where q.art = 'datei' and q.ref_id = f.id and q.fassung = f.fassung)
     and (select count(*) from public.office_wissen_pflege_quellen q
           where q.art = 'datei' and q.ref_id = f.id and q.fassung like f.fassung || '#f%') < 2
   order by f.gelesen_am, f.name
   limit greatest(1, least(coalesce(p_limit, 12), 50))
$$;

-- Listen mit Änderungen seit dem letzten Stand (nur, was älter als 30 Minuten ist: niemand arbeitet gerade daran).
create or replace function public.office_wissen_pflege_offene_listen(p_project uuid)
returns table (dokument_id uuid, art text, seit_id bigint, bis_id bigint, aenderungen integer)
language sql stable security definer set search_path = '' as $$
  with d as (
    select d.id, d.art,
           coalesce((select max(q.fassung::bigint) from public.office_wissen_pflege_quellen q
                      where q.art = 'liste' and q.ref_id = d.id and q.fassung ~ '^\d{1,18}$'), 0) as seit
      from public.office_projektdokumente d
     where d.project_id = p_project
       and d.art in ('klaerungsliste', 'fragenliste', 'fachplanerbedarf', 'schnittstellen', 'eingang', 'projektstartvermerk', 'kickoff')
  )
  select d.id, d.art, d.seit, max(a.id), count(*)::integer
    from d join public.office_projektdokument_aenderungen a on a.dokument_id = d.id and a.id > d.seit
   where a.created_at < now() - interval '30 minutes'
   group by d.id, d.art, d.seit
   order by min(a.created_at)
$$;

-- ---------- Festhalten, was verarbeitet ist ----------
create or replace function public.office_wissen_pflege_quelle(p_project uuid, p_art text, p_ref uuid, p_fassung text, p_ergebnis text,
  p_beitrag uuid default null, p_hinweis text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.office_wissen_pflege_quellen (project_id, art, ref_id, fassung, ergebnis, beitrag_id, hinweis)
  values (p_project, p_art, p_ref, left(p_fassung, 200), p_ergebnis,
    (select b.id from public.office_wissen_beitraege b where b.id = p_beitrag and b.project_id = p_project),
    left(nullif(btrim(coalesce(p_hinweis, '')), ''), 300))
  on conflict (art, ref_id, fassung) do nothing;
end $$;

-- ---------- Ein Beitrag der Wissenspflege (ganz und unverändert, mit Herkunft; ohne Person) ----------
create or replace function public.office_wissen_pflege_beitrag(p_project uuid, p_titel text, p_inhalt text, p_quelle text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  perform private.office_wissen_pflege_aktiv(p_project);
  if length(btrim(coalesce(p_titel, ''))) not between 1 and 200 then
    raise exception 'Der Beitrag braucht einen Titel (höchstens 200 Zeichen).' using errcode = '22023';
  end if;
  if length(btrim(coalesce(p_inhalt, ''))) = 0 or length(p_inhalt) > 200000 then
    raise exception 'Der Beitrag ist leer oder zu lang.' using errcode = '22023';
  end if;
  insert into public.office_wissen_beitraege (project_id, user_id, art, titel, inhalt, quelle, seite)
  values (p_project, null, 'notiz', btrim(p_titel), p_inhalt, left(nullif(btrim(coalesce(p_quelle, '')), ''), 500), null)
  returning id into v_id;
  insert into public.office_wissen_protokoll (project_id, user_id, art, titel, ref_id)
  values (p_project, null, 'beitrag', btrim(p_titel), v_id);
  return v_id;
end $$;

-- ---------- Eine Seite schreiben (wie office_wissen_seite_schreiben, aber als Wissenspflege) ----------
-- Mit p_basis wird nichts überschrieben, was inzwischen jemand geschrieben hat. Die bisherige Fassung bleibt im Verlauf.
create or replace function public.office_wissen_pflege_seite(p_project uuid, p_titel text, p_inhalt text,
  p_kurz text default null, p_quellen uuid[] default '{}', p_basis timestamptz default null, p_grund text default null,
  p_zusammenfuehren text[] default '{}')
returns table (seite_id uuid, seite_titel text, seite_stand timestamptz, ist_neu boolean)
language plpgsql security definer set search_path = '' as $$
declare
  v_titel text := btrim(coalesce(p_titel, ''));
  v_ziel text;
  v_quellen uuid[];
  v_person uuid;
  v_alt public.minds_work_memory%rowtype;
  v_neu public.minds_work_memory%rowtype;
  v_ist_neu boolean := false;
begin
  perform private.office_wissen_pflege_aktiv(p_project);
  if length(v_titel) not between 1 and 200 then
    raise exception 'Der Titel fehlt oder ist zu lang.' using errcode = '22023';
  end if;
  if length(btrim(coalesce(p_inhalt, ''))) = 0 or length(p_inhalt) > 100000 then
    raise exception 'Der Inhalt fehlt oder ist zu lang (höchstens 100.000 Zeichen).' using errcode = '22023';
  end if;
  select coalesce(array_agg(b.id), '{}') into v_quellen
    from public.office_wissen_beitraege b where b.project_id = p_project and b.id = any(coalesce(p_quellen, '{}'));

  select * into v_alt from public.minds_work_memory m
   where m.project_id = p_project and m.memory_type = 'document_state' and m.metadata->>'kind' = 'wissensseite'
     and m.status = 'confirmed' and lower(btrim(m.title)) = lower(v_titel)
   for update;
  if v_alt.id is null then
    select m.metadata->>'zusammengefuehrt_in' into v_ziel from public.minds_work_memory m
     where m.project_id = p_project and m.memory_type = 'document_state' and m.metadata->>'kind' = 'wissensseite'
       and m.status = 'superseded' and lower(btrim(m.title)) = lower(v_titel) and m.metadata ? 'zusammengefuehrt_in'
     order by m.updated_at desc limit 1;
    if v_ziel is not null then
      select * into v_alt from public.minds_work_memory m
       where m.project_id = p_project and m.memory_type = 'document_state' and m.metadata->>'kind' = 'wissensseite'
         and m.status = 'confirmed' and lower(btrim(m.title)) = lower(v_ziel)
       for update;
    end if;
  end if;

  if v_alt.id is not null then
    if p_basis is null or v_alt.updated_at <> p_basis then
      raise exception 'Die Seite «%» wurde inzwischen geändert (Stand %).', v_alt.title, v_alt.updated_at using errcode = '40001';
    end if;
    insert into public.office_wissen_versionen (project_id, seite_id, titel, inhalt, kurz, von, grund, stand)
    values (p_project, v_alt.id, v_alt.title, v_alt.body, v_alt.metadata->>'kurz',
      case when coalesce(v_alt.metadata->>'aktualisiert_von', '') ~ '^[0-9a-f-]{36}$' then (v_alt.metadata->>'aktualisiert_von')::uuid end,
      v_alt.metadata->>'grund', v_alt.updated_at);
    update public.minds_work_memory m set
      body = p_inhalt,
      metadata = (m.metadata - 'aktualisiert_von') || jsonb_build_object(
        'kurz', coalesce(nullif(btrim(p_kurz), ''), m.metadata->>'kurz'),
        'quellen', (select coalesce(jsonb_agg(distinct q.q), '[]'::jsonb) from (
            select jsonb_array_elements_text(coalesce(m.metadata->'quellen', '[]'::jsonb)) as q
            union select unnest(v_quellen)::text) q),
        'pflege', true,
        'grund', nullif(btrim(p_grund), '')),
      updated_at = clock_timestamp()
     where m.id = v_alt.id
     returning * into v_neu;
  else
    v_person := private.office_wissen_pflege_person(p_project);
    if v_person is null then
      raise exception 'Das Projekt hat weder Projektleitung noch Team.' using errcode = '22023';
    end if;
    insert into public.minds_work_memory (user_id, project_id, memory_type, title, body, status, confirmed_at, updated_at, metadata, provenance)
    values (v_person, p_project, 'document_state', v_titel, p_inhalt, 'confirmed', now(), clock_timestamp(),
      jsonb_build_object('kind', 'wissensseite', 'kurz', nullif(btrim(p_kurz), ''), 'quellen', to_jsonb(v_quellen::text[]),
        'pflege', true, 'grund', nullif(btrim(p_grund), '')),
      jsonb_build_array(jsonb_build_object('kind', 'projektwissen', 'at', now(), 'von', 'wissenspflege')))
    returning * into v_neu;
    v_ist_neu := true;
  end if;

  update public.office_wissen_beitraege b
     set eingearbeitet_am = coalesce(b.eingearbeitet_am, now()),
         eingearbeitet_in = array(select distinct x from unnest(b.eingearbeitet_in || array[v_neu.title]) x)
   where b.project_id = p_project and b.id = any(v_quellen);

  with z as (
    update public.minds_work_memory m
       set status = 'superseded', metadata = m.metadata || jsonb_build_object('zusammengefuehrt_in', v_neu.title), updated_at = now()
     where m.project_id = p_project and m.memory_type = 'document_state' and m.metadata->>'kind' = 'wissensseite'
       and m.status = 'confirmed' and m.id <> v_neu.id
       and lower(btrim(m.title)) in (select lower(btrim(x)) from unnest(coalesce(p_zusammenfuehren, '{}')) x)
    returning m.id, m.title, m.metadata->'quellen' as quellen)
  , q as (
    update public.minds_work_memory t
       set metadata = t.metadata || jsonb_build_object('quellen', (select coalesce(jsonb_agg(distinct s.q), '[]'::jsonb) from (
             select jsonb_array_elements_text(coalesce(t.metadata->'quellen', '[]'::jsonb)) as q
             union select jsonb_array_elements_text(coalesce(z.quellen, '[]'::jsonb)) from z) s))
     where t.id = v_neu.id and exists (select 1 from z)
    returning t.id)
  insert into public.office_wissen_protokoll (project_id, user_id, art, titel, ref_id)
  select p_project, null, 'seite_zusammengefuehrt', z.title || ' → ' || v_neu.title, z.id from z;

  insert into public.office_wissen_protokoll (project_id, user_id, art, titel, ref_id)
  values (p_project, null, case when v_ist_neu then 'seite_neu' else 'seite_geaendert' end, v_neu.title, v_neu.id);
  return query select v_neu.id, v_neu.title, v_neu.updated_at, v_ist_neu;
end $$;

-- ---------- Beiträge ohne Einzuarbeitendes (verbotener Inhalt, nur Wiederholung ohne Seite) als erledigt ----------
create or replace function public.office_wissen_pflege_erledigt(p_project uuid, p_beitraege uuid[], p_hinweis text default null)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_n integer;
begin
  update public.office_wissen_beitraege b
     set eingearbeitet_am = now()
   where b.project_id = p_project and b.id = any(coalesce(p_beitraege, '{}')) and b.eingearbeitet_am is null;
  get diagnostics v_n = row_count;
  return v_n;
end $$;

-- ---------- Entscheidung der Bauherrschaft: als Vorschlag in die Entscheidungsliste ----------
-- Wie office_entscheidung_vorschlagen (blau, mit Fundstelle; erst «Übernehmen» macht eine Zeile daraus). Steht dieselbe
-- Frage schon in der Liste oder als offener Vorschlag, entsteht nichts. Vorgeschlagen im Namen der Projektleitung (die
-- Spalte verlangt eine Person), Herkunft «Wissenspflege des Office».
create or replace function public.office_wissen_pflege_vorschlagen(p_project uuid, p_daten jsonb, p_fundstelle text,
  p_begruendung text default null)
returns table (vorschlag_id uuid, schon_da text)
language plpgsql security definer set search_path = '' as $$
declare
  v_person uuid;
  v_daten jsonb;
  v_thema text;
  v_frage text;
  v_frage_n text;
  v_dok uuid;
  v_treffer text;
  v_neu uuid;
begin
  perform private.office_wissen_pflege_aktiv(p_project);
  if p_daten is null or jsonb_typeof(p_daten) <> 'object' then
    raise exception 'Die Angaben zur Entscheidung fehlen.' using errcode = '22023';
  end if;
  v_person := private.office_wissen_pflege_person(p_project);
  if v_person is null then
    raise exception 'Das Projekt hat weder Projektleitung noch Team.' using errcode = '22023';
  end if;
  select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) into v_daten
    from jsonb_each(p_daten) e
   where e.key in ('thema', 'frage', 'anlass', 'gesichert', 'angenommen', 'optionen', 'empfehlung', 'begruendung',
                   'festliegt', 'wenn_spaeter', 'kostenbezug', 'bis')
     and (e.key <> 'optionen' or jsonb_typeof(e.value) = 'array')
     and (e.key = 'optionen' or jsonb_typeof(e.value) = 'string')
     and (e.key <> 'bis' or e.value #>> '{}' ~ '^\d{4}-\d{2}-\d{2}$');
  v_daten := v_daten || jsonb_build_object('herkunft', 'Projektwissen', 'status', 'vorbereitet');
  v_thema := btrim(coalesce(v_daten->>'thema', ''));
  v_frage := btrim(regexp_replace(coalesce(v_daten->>'frage', ''), '\s+', ' ', 'g'));
  v_frage_n := lower(v_frage);
  if v_thema = '' and v_frage = '' then
    raise exception 'Thema oder Frage an den Auftraggeber angeben.' using errcode = '22023';
  end if;
  if length(btrim(coalesce(p_fundstelle, ''))) = 0 then
    raise exception 'Die Fundstelle fehlt.' using errcode = '22023';
  end if;
  select d.id into v_dok from public.office_projektdokumente d where d.project_id = p_project and d.art = 'entscheidungsliste';
  if v_dok is null then
    insert into public.office_projektdokumente (project_id, art, owner_id, meta)
    values (p_project, 'entscheidungsliste', v_person, '{}'::jsonb)
    on conflict (project_id, art) do nothing
    returning id into v_dok;
    if v_dok is null then
      select d.id into v_dok from public.office_projektdokumente d where d.project_id = p_project and d.art = 'entscheidungsliste';
    end if;
  end if;
  select 'E-' || case when z.nr < 10 then '0' else '' end || z.nr::text into v_treffer
    from public.office_projektdokument_zeilen z
   where z.dokument_id = v_dok
     and case when v_frage_n <> '' then lower(btrim(regexp_replace(coalesce(z.daten->>'frage', ''), '\s+', ' ', 'g'))) = v_frage_n
              else lower(btrim(coalesce(z.daten->>'thema', ''))) = lower(v_thema) end
   order by z.nr limit 1;
  if v_treffer is null then
    select 'offener Vorschlag' into v_treffer
      from public.office_projektdokument_vorschlaege v
     where v.dokument_id = v_dok and v.status = 'offen' and v.art = 'neu'
       and case when v_frage_n <> '' then lower(btrim(regexp_replace(coalesce(v.daten->>'frage', ''), '\s+', ' ', 'g'))) = v_frage_n
                else lower(btrim(coalesce(v.daten->>'thema', ''))) = lower(v_thema) end
     limit 1;
  end if;
  if v_treffer is not null then
    return query select null::uuid, v_treffer;
    return;
  end if;
  insert into public.office_projektdokument_vorschlaege (dokument_id, zeile_id, art, daten, fundstelle, begruendung, quelle, created_by)
  values (v_dok, null, 'neu', v_daten, left(btrim(p_fundstelle), 400), left(btrim(coalesce(p_begruendung, '')), 2000),
    'Wissenspflege des Office', v_person)
  returning id into v_neu;
  return query select v_neu, null::text;
end $$;

-- ---------- Entscheidung der Projektleitung zur eigenen Planung: nur vorgeschlagen (sie bestätigt in Work → Wissen) ----------
create or replace function public.office_wissen_pflege_entscheidung(p_project uuid, p_titel text, p_details text default null,
  p_datum date default null, p_quelle text default null, p_beitrag uuid default null, p_seite text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_titel text := btrim(coalesce(p_titel, ''));
  v_person uuid;
  v_dup uuid;
  v_neu uuid;
begin
  perform private.office_wissen_pflege_aktiv(p_project);
  if length(v_titel) not between 1 and 300 then
    raise exception 'Die Entscheidung braucht einen Titel (höchstens 300 Zeichen).' using errcode = '22023';
  end if;
  select m.id into v_dup from public.minds_work_memory m
   where m.project_id = p_project and m.memory_type = 'decision' and m.status in ('proposed', 'confirmed')
     and lower(btrim(m.title)) = lower(v_titel) limit 1;
  if v_dup is not null then return v_dup; end if;
  v_person := private.office_wissen_pflege_person(p_project);
  if v_person is null then
    raise exception 'Das Projekt hat weder Projektleitung noch Team.' using errcode = '22023';
  end if;
  insert into public.minds_work_memory (user_id, project_id, memory_type, title, body, status, occurred_at, metadata, provenance)
  values (v_person, p_project, 'decision', v_titel, coalesce(p_details, ''), 'proposed',
    case when p_datum is not null then (p_datum::timestamp + interval '12 hours') at time zone 'UTC' end,
    jsonb_strip_nulls(jsonb_build_object('kind', 'entscheidung', 'quelle', nullif(btrim(p_quelle), ''),
      'beitrag_id', (select b.id from public.office_wissen_beitraege b where b.id = p_beitrag and b.project_id = p_project),
      'seite', nullif(btrim(p_seite), ''), 'pflege', true)),
    jsonb_build_array(jsonb_build_object('kind', 'projektwissen', 'at', now(), 'von', 'wissenspflege')))
  returning id into v_neu;
  insert into public.office_wissen_protokoll (project_id, user_id, art, titel, ref_id)
  values (p_project, null, 'entscheidung_vorgeschlagen', v_titel, v_neu);
  return v_neu;
end $$;

-- Nur der Dienst ruft die Funktionen auf.
revoke all on function public.office_wissen_pflege_beginnen(text) from public, anon, authenticated;
revoke all on function public.office_wissen_pflege_beenden(uuid, text, jsonb, text) from public, anon, authenticated;
revoke all on function public.office_wissen_pflege_offene_dateien(uuid, integer) from public, anon, authenticated;
revoke all on function public.office_wissen_pflege_offene_listen(uuid) from public, anon, authenticated;
revoke all on function public.office_wissen_pflege_quelle(uuid, text, uuid, text, text, uuid, text) from public, anon, authenticated;
revoke all on function public.office_wissen_pflege_beitrag(uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.office_wissen_pflege_seite(uuid, text, text, text, uuid[], timestamptz, text, text[]) from public, anon, authenticated;
revoke all on function public.office_wissen_pflege_erledigt(uuid, uuid[], text) from public, anon, authenticated;
revoke all on function public.office_wissen_pflege_vorschlagen(uuid, jsonb, text, text) from public, anon, authenticated;
revoke all on function public.office_wissen_pflege_entscheidung(uuid, text, text, date, text, uuid, text) from public, anon, authenticated;
grant execute on function public.office_wissen_pflege_beginnen(text) to service_role;
grant execute on function public.office_wissen_pflege_beenden(uuid, text, jsonb, text) to service_role;
grant execute on function public.office_wissen_pflege_offene_dateien(uuid, integer) to service_role;
grant execute on function public.office_wissen_pflege_offene_listen(uuid) to service_role;
grant execute on function public.office_wissen_pflege_quelle(uuid, text, uuid, text, text, uuid, text) to service_role;
grant execute on function public.office_wissen_pflege_beitrag(uuid, text, text, text) to service_role;
grant execute on function public.office_wissen_pflege_seite(uuid, text, text, text, uuid[], timestamptz, text, text[]) to service_role;
grant execute on function public.office_wissen_pflege_erledigt(uuid, uuid[], text) to service_role;
grant execute on function public.office_wissen_pflege_vorschlagen(uuid, jsonb, text, text) to service_role;
grant execute on function public.office_wissen_pflege_entscheidung(uuid, text, text, date, text, uuid, text) to service_role;

-- Das Geheimnis der Läufe, in der Datenbank erzeugt (nie im Repository oder im Chat).
insert into public.isabella_runtime_secrets (key, value)
values ('office_wissen_pflege', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
on conflict (key) do nothing;

-- Jede Nacht alle 10 Minuten von 22:00 bis 04:50 UTC (23:00 bis 05:50 in Augsburg im Winter): jeder Aufruf arbeitet höchstens
-- knapp fünf Minuten und macht beim nächsten weiter. Nur wo pg_cron und pg_net bestehen, und nie doppelt.
do $zeitplan$
begin
  if to_regclass('cron.job') is null
     or to_regprocedure('cron.schedule(text,text,text)') is null
     or to_regprocedure('net.http_post(text,jsonb,jsonb,jsonb,integer)') is null then
    return;
  end if;
  if not exists (select 1 from cron.job where jobname = 'office_wissen_pflege_v1') then
    perform cron.schedule('office_wissen_pflege_v1', '*/10 22,23,0,1,2,3,4 * * *', $job$select net.http_post(
          url:='https://ynzsbemisjvfgbqcqliq.supabase.co/functions/v1/office-wissen-pflege',
          headers:='{"Content-Type":"application/json"}'::jsonb,
          body:=jsonb_build_object('secret',s.value),
          timeout_milliseconds:=10000)
        from public.isabella_runtime_secrets s
        where s.key='office_wissen_pflege' and length(s.value)>0$job$);
  end if;
end
$zeitplan$;
