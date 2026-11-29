-- Nachrichten im Office: ein Chat je Projekt und Direktnachrichten · 30.11.2026, Claude, auf Wunsch von Gari
-- («Sí, empieza por los avisos para todos y el chat, con Bernried como piloto. El chat que funcione como Slack o Teams,
-- como tú prefieras», 29.11.2026, 23:35). Wie Slack: Kanäle je Projekt, Direktnachrichten, Antworten im Faden,
-- @Erwähnungen. Ohne «gesehen» und ohne «online»: das Office beobachtet niemanden.
--   Chats       office_chats: art «projekt» (genau einer je Projekt; lesen und schreiben das Projektteam) oder
--               «direkt» (zwei bis acht Personen; nur sie). Ein Projekt-Chat entsteht, wenn die Projektleitung oder die
--               Administration ihn einrichtet: so beginnt der Versuch mit einem Projekt (Bernried).
--   Teilnehmer  office_chat_teilnehmer: wer in einer Direktnachricht ist. Direktnachrichten nur zwischen Personen, die
--               in einem Projekt mit Chat sind (solange der Versuch läuft).
--   Nachrichten office_chat_nachrichten: Text, Antwort auf eine Nachricht (Faden), erwähnte Personen, Dateien aus dem
--               Desktop des Projekts. Bearbeiten und löschen nur die eigenen; gelöscht bleibt eine leere Zeile.
--   Lesestand   office_chat_lesestand: bis wann die Person gelesen hat und welche Mitteilungen sie will (alle, nur
--               Erwähnungen, keine). Nur sie selbst sieht ihn.
-- Geschrieben wird nur über die Funktionen. Mitteilungen gehen über die Warteschlange von office-push, zu den Zeiten der
-- Person (office_push_zeiten), mit 30 Sekunden Aufschub: wer den Chat offen hat, liest sie schon und bekommt keine.
-- Mehrere Nachrichten desselben Chats werden eine Mitteilung. Neue Nachrichten kommen über Supabase Realtime in die
-- offenen Seiten (nur, was die Person lesen darf). Nichts Bestehendes wird verändert oder gelöscht.
begin;

create table public.office_chats (
  id uuid primary key default gen_random_uuid(),
  art text not null check (art in ('projekt', 'direkt')),
  project_id uuid unique references public.office_projects(id) on delete cascade,
  direkt_schluessel text unique,
  titel text check (titel is null or length(btrim(titel)) between 1 and 80),
  erstellt_von uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  letzte_nachricht_am timestamptz,
  check ((art = 'projekt' and project_id is not null and direkt_schluessel is null)
      or (art = 'direkt' and project_id is null and direkt_schluessel is not null))
);
comment on table public.office_chats is
  'Chats des Office: einer je Projekt (das Projektteam) und Direktnachrichten (nur die Teilnehmenden).';

create table public.office_chat_teilnehmer (
  chat_id uuid not null references public.office_chats(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (chat_id, user_id)
);
create index office_chat_teilnehmer_user_idx on public.office_chat_teilnehmer (user_id);

create table public.office_chat_nachrichten (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.office_chats(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  text text not null,
  antwort_auf uuid references public.office_chat_nachrichten(id) on delete set null,
  erwaehnt uuid[] not null default '{}',
  dateien jsonb not null default '[]'::jsonb check (jsonb_typeof(dateien) = 'array' and jsonb_array_length(dateien) <= 10),
  antworten integer not null default 0,
  letzte_antwort_am timestamptz,
  created_at timestamptz not null default now(),
  bearbeitet_am timestamptz,
  geloescht_am timestamptz,
  check ((geloescht_am is null and length(text) <= 8000 and (length(btrim(text)) > 0 or jsonb_array_length(dateien) > 0))
      or (geloescht_am is not null and text = '' and dateien = '[]'::jsonb))
);
create index office_chat_nachrichten_chat_idx on public.office_chat_nachrichten (chat_id, created_at desc);
create index office_chat_nachrichten_faden_idx on public.office_chat_nachrichten (antwort_auf, created_at) where antwort_auf is not null;
comment on table public.office_chat_nachrichten is
  'Nachrichten der Chats. Geschrieben über office_chat_senden, office_chat_bearbeiten und office_chat_loeschen.';

create table public.office_chat_lesestand (
  chat_id uuid not null references public.office_chats(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  gelesen_bis timestamptz not null default now(),
  mitteilungen text not null default 'alle' check (mitteilungen in ('alle', 'erwaehnungen', 'aus')),
  updated_at timestamptz not null default now(),
  primary key (chat_id, user_id)
);

-- Darf die angemeldete Person diesen Chat lesen und darin schreiben?
create or replace function private.office_chat_darf(p_chat uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.office_chats c
     where c.id = p_chat
       and (select private.office_is_member())
       and ((c.art = 'projekt' and private.office_project_team_has_access(c.project_id))
         or (c.art = 'direkt' and exists (select 1 from public.office_chat_teilnehmer t
                                           where t.chat_id = c.id and t.user_id = (select auth.uid())))))
$$;

-- Wer gehört zu einem Chat: beim Projekt das Team (aktive Mitglieder, aktives Projekt), sonst die Teilnehmenden.
create or replace function private.office_chat_mitglieder(p_chat uuid)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select pm.user_id
    from public.office_chats c
    join public.office_projects p on p.id = c.project_id and p.status = 'aktiv'
    join public.office_project_members pm on pm.project_id = c.project_id
    join public.office_members m on m.user_id = pm.user_id and m.is_active
   where c.id = p_chat and c.art = 'projekt'
  union
  select t.user_id
    from public.office_chats c
    join public.office_chat_teilnehmer t on t.chat_id = c.id
    join public.office_members m on m.user_id = t.user_id and m.is_active
   where c.id = p_chat and c.art = 'direkt'
$$;

-- Ist eine Person im Team eines Projekts, das einen Chat hat? (Solange der Versuch läuft, nur dann Direktnachrichten.)
create or replace function private.office_chat_nutzer(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.office_chats c
                   join public.office_projects p on p.id = c.project_id and p.status = 'aktiv'
                   join public.office_project_members pm on pm.project_id = c.project_id and pm.user_id = p_user
                   join public.office_members m on m.user_id = p_user and m.is_active
                  where c.art = 'projekt')
$$;

-- Rechte: lesen, wer zum Chat gehört (auch über Realtime); den Lesestand nur die Person selbst; schreiben nur über
-- die Funktionen.
alter table public.office_chats enable row level security;
alter table public.office_chat_teilnehmer enable row level security;
alter table public.office_chat_nachrichten enable row level security;
alter table public.office_chat_lesestand enable row level security;
revoke all on public.office_chats, public.office_chat_teilnehmer, public.office_chat_nachrichten, public.office_chat_lesestand
  from public, anon, authenticated;
grant select on public.office_chats, public.office_chat_teilnehmer, public.office_chat_nachrichten, public.office_chat_lesestand
  to authenticated;
create policy office_chats_lesen on public.office_chats for select to authenticated
  using ((select private.office_chat_darf(id)));
create policy office_chat_teilnehmer_lesen on public.office_chat_teilnehmer for select to authenticated
  using ((select private.office_chat_darf(chat_id)));
create policy office_chat_nachrichten_lesen on public.office_chat_nachrichten for select to authenticated
  using ((select private.office_chat_darf(chat_id)));
create policy office_chat_lesestand_eigener on public.office_chat_lesestand for select to authenticated
  using (user_id = (select auth.uid()) and (select private.office_is_member()));

-- Einen Chat für ein Projekt einrichten: die Projektleitung oder die Administration, aus dem Team. Gibt es ihn schon,
-- kommt seine Kennung zurück.
create or replace function public.office_chat_projekt_einrichten(p_project uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_id uuid;
begin
  if v_uid is null then raise exception 'Nicht angemeldet.' using errcode = '28000'; end if;
  if not private.office_project_team_has_access(p_project) then
    raise exception 'Nur das Team eines aktiven Projekts.' using errcode = '42501';
  end if;
  if not private.office_leads_project(p_project) then
    raise exception 'Einen Chat richtet die Projektleitung ein.' using errcode = '42501';
  end if;
  insert into public.office_chats (art, project_id, erstellt_von) values ('projekt', p_project, v_uid)
  on conflict (project_id) do nothing
  returning id into v_id;
  if v_id is null then select c.id into v_id from public.office_chats c where c.project_id = p_project; end if;
  return v_id;
end
$$;

-- Eine Direktnachricht mit einer oder mehreren Personen öffnen (bis zu acht mit mir); dieselbe Runde ist derselbe Chat.
create or replace function public.office_chat_direkt(p_mit uuid[])
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_alle uuid[];
  v_schluessel text;
  v_id uuid;
begin
  if v_uid is null then raise exception 'Nicht angemeldet.' using errcode = '28000'; end if;
  if not private.office_is_member() then raise exception 'Kein aktiver Office-Zugang.' using errcode = '42501'; end if;
  select array_agg(distinct x order by x) into v_alle from unnest(coalesce(p_mit, '{}'::uuid[]) || v_uid) x where x is not null;
  if cardinality(v_alle) < 2 or cardinality(v_alle) > 8 then
    raise exception 'Eine Direktnachricht hat zwei bis acht Personen.' using errcode = '22023';
  end if;
  if exists (select 1 from unnest(v_alle) x
              where not exists (select 1 from public.office_members m where m.user_id = x and m.is_active)
                 or not private.office_chat_nutzer(x)) then
    raise exception 'Direktnachrichten gibt es nur mit Personen, die schon im Chat eines Projekts sind.' using errcode = '42501';
  end if;
  v_schluessel := array_to_string(v_alle, ',');
  insert into public.office_chats (art, direkt_schluessel, erstellt_von) values ('direkt', v_schluessel, v_uid)
  on conflict (direkt_schluessel) do nothing
  returning id into v_id;
  if v_id is null then
    select c.id into v_id from public.office_chats c where c.direkt_schluessel = v_schluessel;
  else
    insert into public.office_chat_teilnehmer (chat_id, user_id) select v_id, x from unnest(v_alle) x;
  end if;
  return v_id;
end
$$;

-- Eine Nachricht senden: Text (bis 8000 Zeichen), Antwort auf eine Nachricht desselben Chats (immer an den Anfang des
-- Fadens), erwähnte Personen (nur aus dem Chat), Dateien aus dem Desktop des Projekts. Danach die Mitteilungen.
create or replace function public.office_chat_senden(
  p_chat uuid, p_text text, p_antwort_auf uuid default null, p_erwaehnt uuid[] default '{}', p_dateien jsonb default '[]'::jsonb)
returns public.office_chat_nachrichten
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_chat public.office_chats;
  v_text text := btrim(coalesce(p_text, ''));
  v_wurzel uuid;
  v_erwaehnt uuid[];
  v_dateien jsonb := '[]'::jsonb;
  v_datei jsonb;
  v_name text;
  v_n public.office_chat_nachrichten;
  v_wer text;
  v_ort text;
  v_titel text;
  v_vorschau text;
  v_an uuid;
  v_will text;
  v_alt public.office_push_nachrichten;
  v_anzahl integer;
  v_wann timestamptz;
begin
  if v_uid is null then raise exception 'Nicht angemeldet.' using errcode = '28000'; end if;
  if not private.office_chat_darf(p_chat) then raise exception 'Kein Zugang zu diesem Chat.' using errcode = '42501'; end if;
  select * into v_chat from public.office_chats where id = p_chat;
  if length(v_text) > 8000 then raise exception 'Eine Nachricht hat höchstens 8000 Zeichen.' using errcode = '22023'; end if;
  -- Antworten hängen immer am Anfang des Fadens.
  if p_antwort_auf is not null then
    select coalesce(n.antwort_auf, n.id) into v_wurzel from public.office_chat_nachrichten n
     where n.id = p_antwort_auf and n.chat_id = p_chat;
    if v_wurzel is null then raise exception 'Die Nachricht, auf die geantwortet wird, ist nicht in diesem Chat.' using errcode = '22023'; end if;
  end if;
  -- Erwähnt werden nur Personen aus dem Chat, nie man selbst.
  select coalesce(array_agg(distinct x), '{}') into v_erwaehnt
    from unnest(coalesce(p_erwaehnt, '{}'::uuid[])) x
   where x <> v_uid and x in (select private.office_chat_mitglieder(p_chat));
  -- Dateien nur im Projekt-Chat und nur aus dem Desktop dieses Projekts.
  if jsonb_typeof(coalesce(p_dateien, '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(p_dateien, '[]'::jsonb)) > 10 then
    raise exception 'Höchstens zehn Dateien.' using errcode = '22023';
  end if;
  for v_datei in select * from jsonb_array_elements(coalesce(p_dateien, '[]'::jsonb)) loop
    if v_chat.art <> 'projekt' then raise exception 'Dateien gibt es nur im Chat eines Projekts.' using errcode = '22023'; end if;
    select f.name into v_name from public.minds_work_files f
     where f.id::text = v_datei->>'id' and f.project_id = v_chat.project_id;
    if v_name is null then raise exception 'Die Datei liegt nicht im Desktop dieses Projekts.' using errcode = '22023'; end if;
    v_dateien := v_dateien || jsonb_build_array(jsonb_build_object('id', v_datei->>'id', 'name', v_name));
  end loop;
  if v_text = '' and jsonb_array_length(v_dateien) = 0 then raise exception 'Die Nachricht ist leer.' using errcode = '22023'; end if;

  insert into public.office_chat_nachrichten (chat_id, user_id, text, antwort_auf, erwaehnt, dateien)
  values (p_chat, v_uid, v_text, v_wurzel, v_erwaehnt, v_dateien)
  returning * into v_n;
  update public.office_chats set letzte_nachricht_am = v_n.created_at where id = p_chat;
  if v_wurzel is not null then
    update public.office_chat_nachrichten set antworten = antworten + 1, letzte_antwort_am = v_n.created_at where id = v_wurzel;
  end if;
  insert into public.office_chat_lesestand (chat_id, user_id, gelesen_bis) values (p_chat, v_uid, v_n.created_at)
  on conflict (chat_id, user_id) do update set gelesen_bis = greatest(public.office_chat_lesestand.gelesen_bis, excluded.gelesen_bis),
    updated_at = now();

  -- Mitteilungen: an alle im Chat außer mir, wie es jede Person will, nur mit Gerät, zu ihren Zeiten, 30 Sekunden
  -- später (wer den Chat offen hat, liest sie vorher). Eine Mitteilung hält nie die Nachricht auf.
  begin
    select nullif(btrim(m.display_name), '') into v_wer from public.office_members m where m.user_id = v_uid;
    v_wer := coalesce(v_wer, 'Jemand im Büro');
    if v_chat.art = 'projekt' then
      select btrim(coalesce(p.number, '') || ' ' || coalesce(p.name, '')) into v_ort from public.office_projects p where p.id = v_chat.project_id;
    end if;
    v_vorschau := btrim(regexp_replace(case when v_text <> '' then v_text
                                            else 'Datei: ' || (v_dateien->0->>'name') end, '\s+', ' ', 'g'));
    for v_an in select private.office_chat_mitglieder(p_chat) loop
      continue when v_an = v_uid;
      select l.mitteilungen into v_will from public.office_chat_lesestand l where l.chat_id = p_chat and l.user_id = v_an;
      v_will := coalesce(v_will, 'alle');
      continue when v_will = 'aus';
      continue when v_will = 'erwaehnungen' and v_chat.art = 'projekt' and not (v_an = any (v_erwaehnt));
      continue when not private.office_push_hat_ziel(v_an);
      v_titel := left(case when v_chat.art = 'projekt' then v_wer || ' · ' || coalesce(nullif(v_ort, ''), 'Projekt') else v_wer end, 80);
      v_wann := private.office_push_zeitpunkt(v_an, now() + interval '30 seconds');
      select * into v_alt from public.office_push_nachrichten
       where user_id = v_an and status = 'wartet' and dedupe like 'chat:' || p_chat::text || ':' || v_an::text || ':%'
       order by created_at desc limit 1
       for update skip locked;
      if found then
        v_anzahl := coalesce((v_alt.ergebnis->>'anzahl')::integer, 1) + 1;
        update public.office_push_nachrichten
           set titel = left(case when v_chat.art = 'projekt' then coalesce(nullif(v_ort, ''), 'Projekt') else v_wer end, 80),
               text = left(v_anzahl || ' neue Nachrichten. Zuletzt ' || v_wer || ': ' || v_vorschau, 600),
               ergebnis = jsonb_build_object('anzahl', v_anzahl),
               naechster_versuch = greatest(naechster_versuch, v_wann),
               gueltig_bis = greatest(gueltig_bis, v_wann + interval '12 hours')
         where id = v_alt.id;
      else
        insert into public.office_push_nachrichten (user_id, art, titel, text, ziel, quelle_id, dedupe, naechster_versuch, gueltig_bis, ergebnis)
        values (v_an, 'hinweis', v_titel,
                left(case when v_an = any (v_erwaehnt) then 'Erwähnt dich: ' else '' end || v_vorschau, 600),
                'chat', p_chat, 'chat:' || p_chat::text || ':' || v_an::text || ':' || v_n.id::text,
                v_wann, v_wann + interval '12 hours', jsonb_build_object('anzahl', 1))
        on conflict (dedupe) do nothing;
      end if;
    end loop;
  exception when others then
    raise warning 'office_chat_senden Mitteilung: %', sqlerrm;
  end;
  return v_n;
end
$$;

-- Die eigene Nachricht ändern (nicht, wenn sie gelöscht ist).
create or replace function public.office_chat_bearbeiten(p_id uuid, p_text text)
returns public.office_chat_nachrichten
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_text text := btrim(coalesce(p_text, ''));
  v_n public.office_chat_nachrichten;
begin
  if v_uid is null then raise exception 'Nicht angemeldet.' using errcode = '28000'; end if;
  select * into v_n from public.office_chat_nachrichten where id = p_id;
  if v_n.id is null or not private.office_chat_darf(v_n.chat_id) then raise exception 'Keine solche Nachricht.' using errcode = '42501'; end if;
  if v_n.user_id is distinct from v_uid then raise exception 'Nur die eigene Nachricht.' using errcode = '42501'; end if;
  if v_n.geloescht_am is not null then raise exception 'Die Nachricht ist gelöscht.' using errcode = '22023'; end if;
  if length(v_text) > 8000 or (v_text = '' and jsonb_array_length(v_n.dateien) = 0) then
    raise exception 'Eine Nachricht hat 1 bis 8000 Zeichen.' using errcode = '22023';
  end if;
  update public.office_chat_nachrichten set text = v_text, bearbeitet_am = now() where id = p_id returning * into v_n;
  return v_n;
end
$$;

-- Die eigene Nachricht löschen: Text, Dateien und Erwähnungen gehen, die Zeile bleibt («Gelöscht»), damit Fäden stehen.
create or replace function public.office_chat_loeschen(p_id uuid)
returns public.office_chat_nachrichten
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_n public.office_chat_nachrichten;
begin
  if v_uid is null then raise exception 'Nicht angemeldet.' using errcode = '28000'; end if;
  select * into v_n from public.office_chat_nachrichten where id = p_id;
  if v_n.id is null or not private.office_chat_darf(v_n.chat_id) then raise exception 'Keine solche Nachricht.' using errcode = '42501'; end if;
  if v_n.user_id is distinct from v_uid then raise exception 'Nur die eigene Nachricht.' using errcode = '42501'; end if;
  update public.office_chat_nachrichten set text = '', dateien = '[]'::jsonb, erwaehnt = '{}', geloescht_am = coalesce(geloescht_am, now())
   where id = p_id returning * into v_n;
  return v_n;
end
$$;

-- Gelesen bis jetzt: wartende Mitteilungen dieses Chats für mich fallen weg.
create or replace function public.office_chat_gelesen(p_chat uuid)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_jetzt timestamptz := now();
begin
  if v_uid is null then raise exception 'Nicht angemeldet.' using errcode = '28000'; end if;
  if not private.office_chat_darf(p_chat) then raise exception 'Kein Zugang zu diesem Chat.' using errcode = '42501'; end if;
  insert into public.office_chat_lesestand (chat_id, user_id, gelesen_bis) values (p_chat, v_uid, v_jetzt)
  on conflict (chat_id, user_id) do update set gelesen_bis = greatest(public.office_chat_lesestand.gelesen_bis, excluded.gelesen_bis),
    updated_at = now();
  update public.office_push_nachrichten set status = 'abgelaufen', ergebnis = jsonb_build_object('grund', 'gelesen')
   where user_id = v_uid and status = 'wartet' and dedupe like 'chat:' || p_chat::text || ':' || v_uid::text || ':%';
  return v_jetzt;
end
$$;

-- Welche Mitteilungen eine Person aus einem Chat will: alle, nur Erwähnungen (Projekt-Chats) oder keine.
create or replace function public.office_chat_mitteilungen(p_chat uuid, p_art text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then raise exception 'Nicht angemeldet.' using errcode = '28000'; end if;
  if not private.office_chat_darf(p_chat) then raise exception 'Kein Zugang zu diesem Chat.' using errcode = '42501'; end if;
  if p_art not in ('alle', 'erwaehnungen', 'aus') then raise exception 'alle, erwaehnungen oder aus.' using errcode = '22023'; end if;
  insert into public.office_chat_lesestand (chat_id, user_id, gelesen_bis, mitteilungen) values (p_chat, v_uid, now(), p_art)
  on conflict (chat_id, user_id) do update set mitteilungen = excluded.mitteilungen, updated_at = now();
  return p_art;
end
$$;

-- Die Liste der Chats für die Seitenleiste: Titel, wer dabei ist, die letzte Nachricht, Ungelesenes und Erwähnungen.
create or replace function public.office_chat_uebersicht()
returns table (
  id uuid, art text, project_id uuid, titel text, mitglieder jsonb, letzte_nachricht_am timestamptz,
  letzte jsonb, ungelesen integer, erwaehnt integer, mitteilungen text, gelesen_bis timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  with meine as (
    select c.* from public.office_chats c where (select private.office_chat_darf(c.id))
  )
  select c.id, c.art, c.project_id,
         coalesce(case when c.art = 'projekt' then btrim(coalesce(p.number, '') || ' ' || coalesce(p.name, '')) end,
                  c.titel,
                  (select string_agg(coalesce(nullif(btrim(m.display_name), ''), 'Ohne Namen'), ', ' order by m.display_name)
                     from private.office_chat_mitglieder(c.id) x(uid) join public.office_members m on m.user_id = x.uid
                    where x.uid <> (select auth.uid()))),
         (select coalesce(jsonb_agg(jsonb_build_object('user_id', m.user_id, 'name', m.display_name) order by m.display_name), '[]'::jsonb)
            from private.office_chat_mitglieder(c.id) x(uid) join public.office_members m on m.user_id = x.uid),
         c.letzte_nachricht_am,
         (select jsonb_build_object('user_id', n.user_id, 'text', left(n.text, 140), 'geloescht', n.geloescht_am is not null,
                                    'dateien', jsonb_array_length(n.dateien), 'am', n.created_at)
            from public.office_chat_nachrichten n where n.chat_id = c.id order by n.created_at desc limit 1),
         (select count(*)::integer from public.office_chat_nachrichten n
           where n.chat_id = c.id and n.user_id is distinct from (select auth.uid()) and n.geloescht_am is null
             and n.created_at > coalesce(l.gelesen_bis, '-infinity'::timestamptz)),
         (select count(*)::integer from public.office_chat_nachrichten n
           where n.chat_id = c.id and n.user_id is distinct from (select auth.uid()) and n.geloescht_am is null
             and n.created_at > coalesce(l.gelesen_bis, '-infinity'::timestamptz) and (select auth.uid()) = any (n.erwaehnt)),
         coalesce(l.mitteilungen, 'alle'),
         l.gelesen_bis
    from meine c
    left join public.office_projects p on p.id = c.project_id
    left join public.office_chat_lesestand l on l.chat_id = c.id and l.user_id = (select auth.uid())
   order by c.art desc, coalesce(c.letzte_nachricht_am, c.created_at) desc
$$;

-- Was eine Person anfangen kann: Direktnachrichten mit wem, und für welche Projekte sie einen Chat einrichten könnte.
create or replace function public.office_chat_moeglich()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'nutzer', (select private.office_chat_nutzer((select auth.uid()))),
    'personen', (select coalesce(jsonb_agg(jsonb_build_object('user_id', m.user_id, 'name', m.display_name) order by m.display_name), '[]'::jsonb)
                   from public.office_members m
                  where m.is_active and m.user_id <> (select auth.uid()) and private.office_chat_nutzer(m.user_id)
                    and (select private.office_chat_nutzer((select auth.uid())))),
    'projekte', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'nummer', p.number, 'name', p.name) order by p.number), '[]'::jsonb)
                   from public.office_projects p
                  where p.status = 'aktiv' and private.office_project_team_has_access(p.id) and private.office_leads_project(p.id)
                    and not exists (select 1 from public.office_chats c where c.project_id = p.id)))
  where (select private.office_is_member())
$$;

revoke all on function private.office_chat_darf(uuid) from public, anon;
revoke all on function private.office_chat_mitglieder(uuid) from public, anon, authenticated;
revoke all on function private.office_chat_nutzer(uuid) from public, anon, authenticated;
-- Die Regeln zum Lesen (auch die von Realtime) rufen office_chat_darf mit der Rolle der Person.
grant execute on function private.office_chat_darf(uuid) to authenticated;
revoke all on function public.office_chat_projekt_einrichten(uuid) from public, anon;
revoke all on function public.office_chat_direkt(uuid[]) from public, anon;
revoke all on function public.office_chat_senden(uuid, text, uuid, uuid[], jsonb) from public, anon;
revoke all on function public.office_chat_bearbeiten(uuid, text) from public, anon;
revoke all on function public.office_chat_loeschen(uuid) from public, anon;
revoke all on function public.office_chat_gelesen(uuid) from public, anon;
revoke all on function public.office_chat_mitteilungen(uuid, text) from public, anon;
revoke all on function public.office_chat_uebersicht() from public, anon;
revoke all on function public.office_chat_moeglich() from public, anon;
grant execute on function public.office_chat_projekt_einrichten(uuid) to authenticated;
grant execute on function public.office_chat_direkt(uuid[]) to authenticated;
grant execute on function public.office_chat_senden(uuid, text, uuid, uuid[], jsonb) to authenticated;
grant execute on function public.office_chat_bearbeiten(uuid, text) to authenticated;
grant execute on function public.office_chat_loeschen(uuid) to authenticated;
grant execute on function public.office_chat_gelesen(uuid) to authenticated;
grant execute on function public.office_chat_mitteilungen(uuid, text) to authenticated;
grant execute on function public.office_chat_uebersicht() to authenticated;
grant execute on function public.office_chat_moeglich() to authenticated;

-- Neue und geänderte Nachrichten kommen über Realtime in die offenen Seiten (nur, was die Regel zum Lesen erlaubt).
do $realtime$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime'
                      and schemaname = 'public' and tablename = 'office_chat_nachrichten') then
    alter publication supabase_realtime add table public.office_chat_nachrichten;
  end if;
end
$realtime$;

commit;
