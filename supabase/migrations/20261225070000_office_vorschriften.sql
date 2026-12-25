-- TBA Office · Vorschriften (Edgar Martínez, 25.12.2026, 01:15: «tendrías que investigar todo tu sola, encontrarlo, y hacer el nuevo Tool»).
-- Der amtliche Wortlaut der Gesetze und Verordnungen, mit denen das Büro plant: Bund, Bayern und die LBO von Baden-Württemberg.
-- Die Funktion office-vorschriften holt sie nachts, vergleicht jeden Paragrafen und legt eine neue Fassung an, wenn sich der Text
-- geändert hat; die alte bleibt stehen. Lesen darf jedes Mitglied; schreiben kann nur der Dienst, über eine Funktion.
-- Gesetze und Verordnungen sind gemeinfrei (§ 5 Abs. 1 UrhG); Normen (DIN) und VOB/C sind es nicht und stehen hier nie. Nur Neues.
begin;

create table public.office_vorschriften (
  id text primary key check (id ~ '^(bund|bw|by|be|bb|hb|hh|he|mv|ni|nw|rp|sl|sn|st|sh|th)-[a-z0-9]{2,24}$'),
  land text not null check (land in ('BUND','BW','BY','BE','BB','HB','HH','HE','MV','NI','NW','RP','SL','SN','ST','SH','TH')),
  kuerzel text not null check (char_length(kuerzel) between 2 and 24),
  titel text not null check (char_length(titel) between 2 and 240),
  einheit text not null check (einheit in ('§','Art.')),
  gruppe text not null check (gruppe ~ '^[a-z]{3,24}$'),
  -- Die amtliche Seite; im Muster steht {nr} für die Nummer des Artikels.
  url text not null check (url ~ '^https://'),
  muster text not null default '' check (muster = '' or muster ~ '^https://[^ ]+\{nr\}'),
  -- Seit wann diese Fassung gilt (soweit die Quelle es sagt) und der amtliche Änderungsvermerk.
  gilt_ab date,
  stand text not null default '' check (char_length(stand) <= 600),
  -- Beschlossen, aber noch nicht in Kraft: [{titel, vom, fundstelle}]
  angekuendigt jsonb not null default '[]'::jsonb check (jsonb_typeof(angekuendigt) = 'array'),
  -- Was sich je neuer Fassung geändert hat, die neueste zuerst: [{ab, genau, am, stand, geaendert:[{s,nr,titel}], neu:[…], entfallen:[…]}];
  -- genau: das Datum steht in der Quelle, sonst ist es der Tag, an dem das Office den neuen Text gelesen hat
  fassungen jsonb not null default '[]'::jsonb check (jsonb_typeof(fassungen) = 'array'),
  teile_anzahl integer not null default 0,
  lesung integer not null default 0,
  geprueft_am timestamptz,
  geholt_am timestamptz,
  versucht_am timestamptz,
  fehler text check (char_length(fehler) <= 300),
  sortierung integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.office_vorschrift_teile (
  id bigint generated always as identity primary key,
  vorschrift_id text not null references public.office_vorschriften(id) on delete cascade,
  -- '31' für Art. 31, '16a' für § 16a, 'anlage-10' für die Anlage 10
  schluessel text not null check (schluessel ~ '^[a-z0-9][a-z0-9-]{0,40}$'),
  nr text not null check (char_length(nr) between 1 and 80),
  titel text not null default '' check (char_length(titel) <= 1200),
  gliederung jsonb not null default '[]'::jsonb check (jsonb_typeof(gliederung) = 'array'),
  -- Absätze, Aufzählungen und Tabellen als Knoten (supabase/functions/office-vorschriften/lesen.mjs)
  inhalt jsonb not null check (jsonb_typeof(inhalt) = 'array' and octet_length(inhalt::text) <= 900000),
  volltext text not null default '',
  pruefsumme text not null,
  reihenfolge integer not null,
  -- gilt_ab leer: galt schon, als das Office die Vorschrift zum ersten Mal las. gilt_bis leer: gilt heute.
  gilt_ab date,
  gilt_bis date,
  created_at timestamptz not null default now(),
  such tsvector generated always as (
    setweight(to_tsvector('pg_catalog.german'::regconfig, left(titel, 1200)), 'A') || setweight(to_tsvector('pg_catalog.german'::regconfig, left(volltext, 600000)), 'C')
  ) stored
);
create unique index office_vorschrift_teile_heute_idx on public.office_vorschrift_teile (vorschrift_id, schluessel) where gilt_bis is null;
create index office_vorschrift_teile_folge_idx on public.office_vorschrift_teile (vorschrift_id, reihenfolge);
create index office_vorschrift_teile_such_idx on public.office_vorschrift_teile using gin (such) where gilt_bis is null;

alter table public.office_vorschriften enable row level security;
alter table public.office_vorschrift_teile enable row level security;
revoke all on public.office_vorschriften, public.office_vorschrift_teile from public, anon, authenticated;
grant select on public.office_vorschriften, public.office_vorschrift_teile to authenticated;
grant select, insert, update on public.office_vorschriften to service_role;
grant select on public.office_vorschrift_teile to service_role;
create policy office_vorschriften_lesen on public.office_vorschriften for select to authenticated using ((select private.office_is_member()));
create policy office_vorschrift_teile_lesen on public.office_vorschrift_teile for select to authenticated using ((select private.office_is_member()));

-- Eine gelesene Vorschrift ablegen: {id, gilt_ab, stand, angekuendigt, lesung, teile:[{schluessel, nr, titel, gliederung, inhalt, volltext}]}.
-- Gleicher Text bleibt, wie er ist; geänderter bekommt eine neue Zeile, die alte endet am Tag davor. Alles in einer Transaktion.
create function public.office_vorschrift_speichern(p jsonb) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare
  v public.office_vorschriften; v_id text := p->>'id'; v_heute date := (now() at time zone 'Europe/Berlin')::date; v_ab date;
  v_alt integer; v_zahl integer; v_erst boolean; v_lesung integer := coalesce((p->>'lesung')::integer, 1); v_nur_lesung boolean; v_genau boolean;
  t record; a public.office_vorschrift_teile; v_summe text; v_geaendert jsonb := '[]'; v_neu jsonb := '[]'; v_weg jsonb := '[]'; v_gleich integer := 0; v_eintrag jsonb;
begin
  if jsonb_typeof(p->'teile') is distinct from 'array' or jsonb_array_length(p->'teile') = 0 then raise exception 'vorschrift_ohne_teile' using errcode = '23514'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('office_vorschrift:' || v_id, 0));
  select * into v from public.office_vorschriften where id = v_id for update;
  if not found then raise exception 'vorschrift_unbekannt' using errcode = '23503'; end if;
  select count(*) into v_alt from public.office_vorschrift_teile where vorschrift_id = v_id and gilt_bis is null;
  v_zahl := jsonb_array_length(p->'teile'); v_erst := v_alt = 0;
  -- Verschwindet auf einmal ein Fünftel eines Gesetzes, ist meist die Quelle gestört und nicht das Gesetz geändert: nichts schreiben.
  if v_alt >= 10 and v_zahl < v_alt * 0.8 and coalesce((p->>'trotzdem')::boolean, false) is not true then
    raise exception 'vorschrift_unvollstaendig: % statt %', v_zahl, v_alt using errcode = '23514';
  end if;
  -- Liest das Office besser als beim letzten Mal, wird ersetzt, was dasteht; eine neue Fassung ist das nicht.
  v_nur_lesung := not v_erst and v.lesung <> v_lesung;
  v_ab := nullif(p->>'gilt_ab', '')::date;
  -- Eine Fassung, die erst später gilt, ist noch nicht die geltende.
  if v_ab > v_heute then raise exception 'vorschrift_gilt_noch_nicht' using errcode = '23514'; end if;
  -- Ohne neues Datum der Quelle (der Bund nennt keines) zählt der Tag, an dem das Office den neuen Text gelesen hat.
  v_genau := v_ab is not null and (v.gilt_ab is null or v_ab > v.gilt_ab);
  if not v_genau then v_ab := v_heute; end if;

  for t in select x->>'schluessel' as schluessel, x->>'nr' as nr, coalesce(x->>'titel', '') as titel, coalesce(x->'gliederung', '[]'::jsonb) as gliederung,
                  x->'inhalt' as inhalt, coalesce(x->>'volltext', '') as volltext, i::integer as folge
             from jsonb_array_elements(p->'teile') with ordinality as e(x, i) order by i loop
    v_summe := pg_catalog.md5(btrim(regexp_replace(t.nr || ' ' || t.titel || ' ' || t.volltext, '\s+', ' ', 'g')));
    select * into a from public.office_vorschrift_teile z where z.vorschrift_id = v_id and z.schluessel = t.schluessel and z.gilt_bis is null;
    v_eintrag := jsonb_build_object('s', t.schluessel, 'nr', t.nr, 'titel', left(t.titel, 200));
    if not found then
      insert into public.office_vorschrift_teile (vorschrift_id, schluessel, nr, titel, gliederung, inhalt, volltext, pruefsumme, reihenfolge, gilt_ab)
      values (v_id, t.schluessel, t.nr, t.titel, t.gliederung, t.inhalt, t.volltext, v_summe, t.folge, case when v_erst or v_nur_lesung then null else v_ab end);
      if not v_erst and not v_nur_lesung then v_neu := v_neu || v_eintrag; end if;
    elsif a.pruefsumme = v_summe or v_nur_lesung then
      if a.reihenfolge <> t.folge or a.gliederung <> t.gliederung or a.inhalt <> t.inhalt or a.titel <> t.titel or a.nr <> t.nr or a.volltext <> t.volltext then
        update public.office_vorschrift_teile z set reihenfolge = t.folge, gliederung = t.gliederung, inhalt = t.inhalt, titel = t.titel, nr = t.nr, volltext = t.volltext, pruefsumme = v_summe where z.id = a.id;
      end if;
      v_gleich := v_gleich + 1;
    else
      update public.office_vorschrift_teile z set gilt_bis = greatest(v_ab - 1, coalesce(z.gilt_ab, v_ab - 1)) where z.id = a.id;
      insert into public.office_vorschrift_teile (vorschrift_id, schluessel, nr, titel, gliederung, inhalt, volltext, pruefsumme, reihenfolge, gilt_ab)
      values (v_id, t.schluessel, t.nr, t.titel, t.gliederung, t.inhalt, t.volltext, v_summe, t.folge, v_ab);
      v_geaendert := v_geaendert || v_eintrag;
    end if;
  end loop;
  for a in select * from public.office_vorschrift_teile z where z.vorschrift_id = v_id and z.gilt_bis is null
             and not exists (select 1 from jsonb_array_elements(p->'teile') e(x) where x->>'schluessel' = z.schluessel) order by z.reihenfolge loop
    update public.office_vorschrift_teile z set gilt_bis = greatest(v_ab - 1, coalesce(z.gilt_ab, v_ab - 1)) where z.id = a.id;
    if not v_nur_lesung then v_weg := v_weg || jsonb_build_object('s', a.schluessel, 'nr', a.nr, 'titel', left(a.titel, 200)); end if;
  end loop;

  update public.office_vorschriften o set
    gilt_ab = nullif(p->>'gilt_ab', '')::date,
    stand = left(coalesce(p->>'stand', ''), 600), angekuendigt = coalesce(p->'angekuendigt', '[]'::jsonb), teile_anzahl = v_zahl, lesung = v_lesung,
    fassungen = case when jsonb_array_length(v_geaendert || v_neu || v_weg) = 0 then o.fassungen else (select jsonb_agg(x order by i) from (select x, i from jsonb_array_elements(
      jsonb_build_array(jsonb_build_object('ab', v_ab, 'genau', v_genau, 'am', v_heute, 'stand', left(coalesce(p->>'stand', ''), 600), 'geaendert', v_geaendert, 'neu', v_neu, 'entfallen', v_weg)) || o.fassungen) with ordinality e(x, i) where i <= 40) letzte) end,
    geholt_am = case when v_erst or jsonb_array_length(v_geaendert || v_neu || v_weg) > 0 then now() else o.geholt_am end,
    geprueft_am = now(), versucht_am = now(), fehler = null, updated_at = now()
  where o.id = v_id;
  return jsonb_build_object('id', v_id, 'erst', v_erst, 'teile', v_zahl, 'gleich', v_gleich, 'geaendert', v_geaendert, 'neu', v_neu, 'entfallen', v_weg);
end $$;
revoke all on function public.office_vorschrift_speichern(jsonb) from public, anon, authenticated;
grant execute on function public.office_vorschrift_speichern(jsonb) to service_role;

-- Suchen im Wortlaut. Jedes Wort zählt mit seinem Stamm und als Anfang eines längeren («Treppe» findet «Treppenräume»); mit | getrennte
-- Wörter sind gleichwertig («notausgang|rettungsweg»); Zahlen gelten genau («1,25»). Es liest mit den Rechten der angemeldeten Person.
create function public.office_vorschriften_suchen(p_frage text, p_laender text[] default null, p_vorschriften text[] default null, p_limit integer default 40)
returns table (vorschrift_id text, kuerzel text, land text, schluessel text, nr text, titel text, auszug text, im_titel boolean, rang real)
language plpgsql stable security invoker set search_path to '' as $$
declare v_frage pg_catalog.tsquery; v_text text; v_wort text; v_teil text; v_glied text; v_oder text; v_stamm text[];
begin
  foreach v_wort in array regexp_split_to_array(lower(left(coalesce(p_frage, ''), 200)), '\s+') loop
    v_oder := null;
    foreach v_teil in array string_to_array(v_wort, '|') loop
      v_glied := null;
      if v_teil ~ '^[0-9]+([.,][0-9]+)*$' then
        v_glied := '(' || array_to_string(array(select quote_literal(z) from regexp_split_to_table(v_teil, ',') z), ' <-> ') || ')';
      else
        for v_text in select w from regexp_split_to_table(v_teil, '[^[:alnum:]]+') w where char_length(w) > 1 loop
          v_stamm := pg_catalog.ts_lexize('pg_catalog.german_stem', v_text);
          if v_stamm is not null and array_length(v_stamm, 1) > 0 then
            v_glied := concat_ws(' & ', v_glied, quote_literal(v_stamm[1]) || case when char_length(v_stamm[1]) >= 3 then ':*' else '' end);
          end if;
        end loop;
      end if;
      if v_glied is not null then v_oder := concat_ws(' | ', v_oder, '(' || v_glied || ')'); end if;
    end loop;
    if v_oder is not null then v_frage := case when v_frage is null then ('(' || v_oder || ')')::pg_catalog.tsquery else v_frage && ('(' || v_oder || ')')::pg_catalog.tsquery end; end if;
  end loop;
  if v_frage is null then return; end if;
  return query
    with t as (
      select z.*, o.kuerzel as k, o.land as l, o.sortierung as s, pg_catalog.ts_rank_cd('{0.05,0.1,0.25,1}'::real[], z.such, v_frage, 1) as r,
             pg_catalog.ts_filter(z.such, '{a}') @@ v_frage as im_t
        from public.office_vorschrift_teile z join public.office_vorschriften o on o.id = z.vorschrift_id
       where z.gilt_bis is null and z.such @@ v_frage
         and (p_laender is null or o.land = any (p_laender)) and (p_vorschriften is null or o.id = any (p_vorschriften))
       order by im_t desc, r desc, o.sortierung, z.reihenfolge limit least(greatest(coalesce(p_limit, 40), 1), 100))
    select t.vorschrift_id, t.k, t.l, t.schluessel, t.nr, t.titel,
           pg_catalog.ts_headline('pg_catalog.german'::regconfig, t.volltext, v_frage, 'StartSel=⟪, StopSel=⟫, MaxFragments=2, MaxWords=26, MinWords=10, FragmentDelimiter=" … "'),
           t.im_t, t.r
      from t order by t.im_t desc, t.r desc, t.s, t.reihenfolge;
end $$;
revoke all on function public.office_vorschriften_suchen(text, text[], text[], integer) from public, anon;
grant execute on function public.office_vorschriften_suchen(text, text[], text[], integer) to authenticated, service_role;

comment on table public.office_vorschriften is 'Vorschriften im amtlichen Wortlaut (Bund, Bayern, LBO Baden-Württemberg): Fassung, Änderungsvermerk und Zeitpunkt des letzten Abgleichs.';
comment on table public.office_vorschrift_teile is 'Paragrafen, Artikel und Anlagen; gilt_bis leer ist die geltende Fassung, frühere bleiben stehen.';

-- Der Lauf der Nacht: eigenes Geheimnis (entsteht hier, nie im Repository oder im Chat) und pg_cron. Jeder Aufruf nimmt sich die vier
-- Vorschriften vor, deren Abgleich am längsten zurückliegt; nach acht Aufrufen sind alle durch, die übrigen tun nichts.
insert into public.isabella_runtime_secrets (key, value)
values ('office_vorschriften', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
on conflict (key) do nothing;

do $zeitplan$
begin
  if to_regclass('cron.job') is null or to_regprocedure('cron.schedule(text,text,text)') is null
     or to_regprocedure('net.http_post(text,jsonb,jsonb,jsonb,integer)') is null then return; end if;
  perform cron.unschedule(j.jobid) from cron.job j where j.jobname = 'office_vorschriften_nacht_v1';
  perform cron.schedule('office_vorschriften_nacht_v1', '*/10 4,5 * * *', $job$select net.http_post(
          url:='https://ynzsbemisjvfgbqcqliq.supabase.co/functions/v1/office-vorschriften',
          headers:='{"Content-Type":"application/json"}'::jsonb,
          body:=jsonb_build_object('secret',s.value),
          timeout_milliseconds:=10000)
        from public.isabella_runtime_secrets s
        where s.key='office_vorschriften' and length(s.value)>0$job$);
end $zeitplan$;

commit;
