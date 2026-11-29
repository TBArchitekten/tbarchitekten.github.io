-- Mitteilungen auch im Browser (Web Push) und Zeiten je Person · 30.11.2026, Claude, auf Wunsch von Gari
-- («Sí, empieza por los avisos para todos y el chat, con Bernried como piloto», 29.11.2026, 23:35).
-- Bisher kamen Mitteilungen nur über die Window-App auf ein iPhone (office_push_geraete, APNs); die Kolleginnen und
-- Kollegen bekamen keine. Jetzt bekommt jede Person sie auch im Browser: am PC (Edge, Chrome, Firefox) und auf dem
-- iPhone, wenn das Office auf dem Home-Bildschirm liegt. Der Text reist nach dem Web-Push-Standard verschlüsselt
-- (RFC 8291): der Push-Dienst des Browsers (Microsoft, Google, Mozilla, Apple) trägt ihn, lesen kann er ihn nicht.
--   Browser  office_push_browser: je Browser die Adresse beim Push-Dienst und seine zwei Schlüssel. Nur Adressen der
--            Push-Dienste der Browser. Die Person sieht, welche ihrer Browser angemeldet sind, nie Adresse oder
--            Schlüssel; geschrieben wird nur über die Funktionen, gelesen nur vom Versand (office-push).
--   Zeiten   office_push_zeiten: wann eine Person Mitteilungen von Kolleginnen und Kollegen bekommt (Anfragen, bald
--            der Team-Chat). Vorgabe: werktags 7:30 bis 19:00, wie die Ruhezeiten des Assistenten. Was außerhalb
--            kommt, wartet bis zum Beginn der nächsten Zeit («Work Can Wait» bei Basecamp). Der Assistent hat seine
--            eigenen Ruhezeiten; der Test kommt immer sofort.
--   Ziel     private.office_push_hat_ziel: ein angemeldetes iPhone oder ein angemeldeter Browser. Test, Assistent und
--            Anfragen fragen danach statt nur nach dem iPhone.
-- Nichts Bestehendes wird gelöscht. Neu geschrieben werden drei Funktionen (Test, Assistent, Anfragen), jede wie bisher
-- bis auf die Frage nach dem Ziel, beim Test der Text und bei den Anfragen die Zeiten.
begin;

-- Nur die Push-Dienste der Browser: Microsoft (Edge), Google (Chrome), Mozilla (Firefox), Apple (Safari, iPhone).
create or replace function private.office_push_endpunkt_erlaubt(p_endpoint text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select length(coalesce(p_endpoint, '')) between 30 and 1000
     and coalesce(p_endpoint, '') ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)/[^[:space:]]*$'
$$;

create table public.office_push_browser (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique check (private.office_push_endpunkt_erlaubt(endpoint)),
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{80,100}$'),
  auth_key text not null check (auth_key ~ '^[A-Za-z0-9_-]{16,32}$'),
  geraet text check (geraet is null or length(geraet) <= 60),
  aktiv boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index office_push_browser_user_idx on public.office_push_browser (user_id) where aktiv;
comment on table public.office_push_browser is
  'Je Browser die Adresse beim Push-Dienst und seine zwei Schlüssel (Web Push). Adresse und Schlüssel liest nur der Versand.';

create table public.office_push_zeiten (
  user_id uuid primary key references auth.users(id) on delete cascade,
  immer boolean not null default false,
  von time not null default '07:30',
  bis time not null default '19:00',
  tage smallint[] not null default '{1,2,3,4,5}',
  updated_at timestamptz not null default now(),
  check (von < bis),
  check (cardinality(tage) between 1 and 7 and tage <@ '{1,2,3,4,5,6,7}'::smallint[])
);
comment on table public.office_push_zeiten is
  'Wann eine Person Mitteilungen von Kolleginnen und Kollegen bekommt (Tage 1 = Montag … 7 = Sonntag, Europe/Berlin).';

-- Rechte: lesen nur die eigenen Zeilen, beim Browser ohne Adresse und Schlüssel; schreiben nur über die Funktionen.
alter table public.office_push_browser enable row level security;
alter table public.office_push_zeiten enable row level security;
revoke all on public.office_push_browser, public.office_push_zeiten from public, anon, authenticated;
grant select (id, user_id, geraet, aktiv, created_at, last_seen_at) on public.office_push_browser to authenticated;
grant select (user_id, immer, von, bis, tage, updated_at) on public.office_push_zeiten to authenticated;
create policy office_push_browser_eigene on public.office_push_browser for select to authenticated
  using (user_id = (select auth.uid()) and (select private.office_is_member()));
create policy office_push_zeiten_eigene on public.office_push_zeiten for select to authenticated
  using (user_id = (select auth.uid()) and (select private.office_is_member()));

-- Der Browser meldet sich an (beim Einschalten und bei jedem Start, wenn er schon eingeschaltet ist). Eine Adresse
-- gehört immer nur einer Person: meldet sich im selben Browser jemand anderes an, wandert sie mit. Höchstens zehn
-- Browser je Person; die am längsten nicht gesehenen werden abgemeldet.
create or replace function public.office_push_browser_anmelden(
  p_endpoint text, p_p256dh text, p_auth text, p_geraet text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_id uuid;
  v_p256dh text := regexp_replace(btrim(coalesce(p_p256dh, '')), '=+$', '');
  v_auth text := regexp_replace(btrim(coalesce(p_auth, '')), '=+$', '');
  v_geraet text := nullif(left(btrim(regexp_replace(coalesce(p_geraet, ''), '\s+', ' ', 'g')), 60), '');
begin
  if v_uid is null then raise exception 'Nicht angemeldet.' using errcode = '28000'; end if;
  if not private.office_is_member() then raise exception 'Kein aktiver Office-Zugang.' using errcode = '42501'; end if;
  if not private.office_push_endpunkt_erlaubt(p_endpoint) then
    raise exception 'Diese Adresse gehört zu keinem bekannten Push-Dienst.' using errcode = '22023';
  end if;
  if v_p256dh !~ '^[A-Za-z0-9_-]{80,100}$' or v_auth !~ '^[A-Za-z0-9_-]{16,32}$' then
    raise exception 'Die Schlüssel des Browsers sind ungültig.' using errcode = '22023';
  end if;
  insert into public.office_push_browser (user_id, endpoint, p256dh, auth_key, geraet)
  values (v_uid, p_endpoint, v_p256dh, v_auth, v_geraet)
  on conflict (endpoint) do update
    set user_id = excluded.user_id, p256dh = excluded.p256dh, auth_key = excluded.auth_key,
        geraet = coalesce(excluded.geraet, public.office_push_browser.geraet),
        aktiv = true, updated_at = now(), last_seen_at = now()
  returning id into v_id;
  update public.office_push_browser b set aktiv = false, updated_at = now()
   where b.id in (select x.id from public.office_push_browser x
                   where x.user_id = v_uid and x.aktiv
                   order by x.last_seen_at desc, x.created_at desc offset 10);
  return v_id;
end
$$;

-- Beim Ausschalten meldet der Browser sich selbst ab (nur die eigene Adresse der Person).
create or replace function public.office_push_browser_abmelden(p_endpoint text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_n integer;
begin
  if v_uid is null then raise exception 'Nicht angemeldet.' using errcode = '28000'; end if;
  update public.office_push_browser set aktiv = false, updated_at = now()
   where endpoint = p_endpoint and user_id = v_uid and aktiv;
  get diagnostics v_n = row_count;
  return v_n;
end
$$;

-- Die eigenen Zeiten setzen: immer, oder an bestimmten Tagen von … bis.
create or replace function public.office_push_zeiten_setzen(
  p_immer boolean, p_von time default '07:30', p_bis time default '19:00', p_tage smallint[] default '{1,2,3,4,5}')
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_tage smallint[];
begin
  if v_uid is null then raise exception 'Nicht angemeldet.' using errcode = '28000'; end if;
  if not private.office_is_member() then raise exception 'Kein aktiver Office-Zugang.' using errcode = '42501'; end if;
  if p_von is null or p_bis is null or p_von >= p_bis then
    raise exception 'Der Beginn muss vor dem Ende liegen.' using errcode = '22023';
  end if;
  select array_agg(distinct t order by t) into v_tage from unnest(coalesce(p_tage, '{}'::smallint[])) t where t between 1 and 7;
  if v_tage is null then raise exception 'Mindestens ein Tag.' using errcode = '22023'; end if;
  insert into public.office_push_zeiten (user_id, immer, von, bis, tage, updated_at)
  values (v_uid, coalesce(p_immer, false), p_von, p_bis, v_tage, now())
  on conflict (user_id) do update
    set immer = excluded.immer, von = excluded.von, bis = excluded.bis, tage = excluded.tage, updated_at = now();
  return jsonb_build_object('immer', coalesce(p_immer, false), 'von', to_char(p_von, 'HH24:MI'),
                            'bis', to_char(p_bis, 'HH24:MI'), 'tage', to_jsonb(v_tage));
end
$$;

-- Der nächste Zeitpunkt ab p_ab, zu dem die Person Mitteilungen von Kolleginnen und Kollegen bekommt (Europe/Berlin).
create or replace function private.office_push_zeitpunkt(p_user uuid, p_ab timestamptz default now())
returns timestamptz
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_immer boolean;
  v_von time;
  v_bis time;
  v_tage smallint[];
  v_lokal timestamp;
  v_tag date;
  i integer;
begin
  if p_ab is null then p_ab := now(); end if;
  select z.immer, z.von, z.bis, z.tage into v_immer, v_von, v_bis, v_tage
    from public.office_push_zeiten z where z.user_id = p_user;
  v_immer := coalesce(v_immer, false);
  v_von := coalesce(v_von, time '07:30');
  v_bis := coalesce(v_bis, time '19:00');
  v_tage := coalesce(v_tage, '{1,2,3,4,5}'::smallint[]);
  if v_immer then return p_ab; end if;
  v_lokal := p_ab at time zone 'Europe/Berlin';
  for i in 0..7 loop
    v_tag := v_lokal::date + i;
    continue when not (extract(isodow from v_tag)::smallint = any (v_tage));
    if i = 0 and v_lokal::time >= v_von and v_lokal::time < v_bis then return p_ab; end if;
    if i > 0 or v_lokal::time < v_von then return (v_tag + v_von) at time zone 'Europe/Berlin'; end if;
  end loop;
  return p_ab;
end
$$;

-- Hat die Person ein Ziel für Mitteilungen: ein angemeldetes iPhone oder einen angemeldeten Browser?
create or replace function private.office_push_hat_ziel(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.office_push_geraete g where g.user_id = p_user and g.aktiv)
      or exists (select 1 from public.office_push_browser b where b.user_id = p_user and b.aktiv)
$$;

-- Testmitteilung: wie bisher, jetzt für jedes angemeldete Gerät (iPhone oder Browser), immer sofort.
create or replace function public.office_push_test()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_n integer;
begin
  if v_uid is null then raise exception 'Nicht angemeldet.' using errcode = '28000'; end if;
  if not private.office_is_member() then raise exception 'Kein aktiver Office-Zugang.' using errcode = '42501'; end if;
  if not private.office_push_hat_ziel(v_uid) then
    return 'kein_geraet';
  end if;
  insert into public.office_push_nachrichten (user_id, art, titel, text, dedupe, gueltig_bis)
  values (v_uid, 'test', private.office_assistent_name(v_uid),
          'Testmitteilung: Die Mitteilungen kommen auf deinen angemeldeten Geräten an.',
          'test:' || v_uid::text || ':' || to_char(now() at time zone 'UTC', 'YYYYMMDDHH24MI'), now() + interval '30 minutes')
  on conflict (dedupe) do nothing;
  get diagnostics v_n = row_count;
  return case when v_n = 1 then 'wartet' else 'schon_unterwegs' end;
end
$$;

-- Der Assistent schreibt von sich aus in den Chat: wie bisher, jetzt auch für Browser.
create or replace function public.office_push_nach_romy()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_art text;
  v_text text;
begin
  begin
    if new.role <> 'assistant' or new.user_id is null then return new; end if;
    if new.metadata->>'source' = 'isabella_presence' then
      -- Beim Öffnen der App ist die Person schon da.
      if coalesce(new.metadata->>'moment', '') = 'app_abierta' then return new; end if;
      v_art := 'romy';
    elsif new.metadata->>'source' = 'attention_runtime'
          and coalesce(new.metadata->>'attention_route', 'interrupt') = 'interrupt' then
      v_art := 'hinweis';
    else
      return new;
    end if;
    if not private.office_push_hat_ziel(new.user_id) then
      return new;
    end if;
    v_text := btrim(regexp_replace(coalesce(new.content, ''), '\s+', ' ', 'g'));
    if v_text = '' then return new; end if;
    if length(v_text) > 600 then v_text := left(v_text, 599) || '…'; end if;
    insert into public.office_push_nachrichten (user_id, art, titel, text, quelle_id, dedupe, gueltig_bis)
    values (new.user_id, v_art, private.office_assistent_name(new.user_id), v_text, new.id, 'nachricht:' || new.id::text,
            now() + case when v_art = 'hinweis' then interval '3 hours' else interval '12 hours' end)
    on conflict (dedupe) do nothing;
  exception when others then
    -- Eine Mitteilung darf die Nachricht des Assistenten nie aufhalten.
    raise warning 'office_push_nach_romy: %', sqlerrm;
  end;
  return new;
end
$$;

-- Anfragen: wie bisher, jetzt auch für Browser und erst zu den Zeiten der Person, an die sie geht.
create or replace function private.office_anfrage_mitteilung()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_an uuid;
  v_wer text;
  v_titel text;
  v_text text;
  v_dedupe text;
  v_wann timestamptz;
begin
  begin
    if tg_op = 'INSERT' then
      v_an := new.an;
      select nullif(btrim(m.display_name), '') into v_wer from public.office_members m where m.user_id = new.von;
      v_titel := 'Anfrage von ' || coalesce(v_wer, 'jemandem im Büro');
      v_text := new.titel;
      v_dedupe := 'anfrage:' || new.id::text;
    elsif new.status is distinct from old.status and new.status in ('beantwortet', 'erledigt', 'abgelehnt') then
      v_an := new.von;
      select nullif(btrim(m.display_name), '') into v_wer from public.office_members m where m.user_id = new.an;
      v_titel := coalesce(v_wer, 'Jemand im Büro') || case new.status when 'abgelehnt' then ' lehnt ab' when 'erledigt' then ': erledigt' else ' antwortet' end;
      v_text := new.titel || coalesce(': ' || nullif(btrim(new.antwort), ''), '');
      v_dedupe := 'anfrage:' || new.id::text || ':' || new.status;
    else
      return new;
    end if;
    if not private.office_push_hat_ziel(v_an) then
      return new;
    end if;
    v_titel := left(v_titel, 80);
    v_text := btrim(regexp_replace(v_text, '\s+', ' ', 'g'));
    if length(v_text) > 600 then v_text := left(v_text, 599) || '…'; end if;
    v_wann := private.office_push_zeitpunkt(v_an, now());
    insert into public.office_push_nachrichten (user_id, art, titel, text, quelle_id, dedupe, naechster_versuch, gueltig_bis)
    values (v_an, 'hinweis', v_titel, v_text, new.id, v_dedupe, v_wann, v_wann + interval '12 hours')
    on conflict (dedupe) do nothing;
  exception when others then
    raise warning 'office_anfrage_mitteilung: %', sqlerrm;
  end;
  return new;
end
$$;

revoke all on function private.office_push_endpunkt_erlaubt(text) from public, anon, authenticated;
revoke all on function private.office_push_zeitpunkt(uuid, timestamptz) from public, anon, authenticated;
revoke all on function private.office_push_hat_ziel(uuid) from public, anon, authenticated;
revoke all on function private.office_anfrage_mitteilung() from public, anon, authenticated;
revoke all on function public.office_push_nach_romy() from public, anon, authenticated;
revoke all on function public.office_push_browser_anmelden(text, text, text, text) from public, anon;
revoke all on function public.office_push_browser_abmelden(text) from public, anon;
revoke all on function public.office_push_zeiten_setzen(boolean, time, time, smallint[]) from public, anon;
revoke all on function public.office_push_test() from public, anon;
grant execute on function public.office_push_browser_anmelden(text, text, text, text) to authenticated;
grant execute on function public.office_push_browser_abmelden(text) to authenticated;
grant execute on function public.office_push_zeiten_setzen(boolean, time, time, smallint[]) to authenticated;
grant execute on function public.office_push_test() to authenticated;

commit;
