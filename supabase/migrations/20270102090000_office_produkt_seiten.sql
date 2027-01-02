-- TBA Office · Produktbibliothek: Führt der Link zum Hersteller noch zum Produkt? (02.01.2027, Claude, auf Wunsch von Gari: einmal im Monat, von selbst)
--
-- Von den Links der Bibliothek führten beim Durchsehen einige nicht mehr zum Produkt, und keine Fehlermeldung sagte es: Manche Häuser schicken still
-- auf ihre Startseite. office-produkt-seiten sieht jede Nacht ein paar Seiten an, jede etwa einmal im Monat, und merkt sich hier nur das Ergebnis,
-- nie den Inhalt der Seite. Erst wenn ein Link an zwei Tagen nicht mehr zum Produkt führt, sagt es die Bibliothek; «Der Link stimmt» beendet das.
--
-- Dazu office_produkt_dateien_ohne_eintrag(): Dateien im Bucket der Produktbibliothek, deren Eintrag jemand entfernt hat. Die Funktion räumt sie ab.
begin;

create table public.office_produkt_seiten (
  produkt_id uuid primary key references public.office_produkte(id) on delete cascade,
  url text not null check (char_length(url) between 8 and 2000),
  stand text not null check (stand in ('da', 'weg', 'offen')),
  grund text not null default '' check (char_length(grund) <= 80),
  genannt boolean not null default false,
  weg_male integer not null default 0 check (weg_male between 0 and 100000),
  weg_seit timestamptz,
  stimmt_am timestamptz,
  geprueft_am timestamptz not null default now(),
  constraint office_produkt_seiten_weg check ((stand = 'weg') = (weg_male > 0) and (stand = 'weg') = (weg_seit is not null))
);
comment on table public.office_produkt_seiten is
  'Je Produkt die letzte Prüfung seines Links zum Hersteller: da, weg (führt nicht mehr zum Produkt) oder offen (nicht zu sagen). Nie der Inhalt der Seite.';
comment on column public.office_produkt_seiten.genannt is 'Die Seite hat das Produkt schon einmal genannt; fehlt es dann, ist das ein Zeichen.';
comment on column public.office_produkt_seiten.weg_male is 'Wie oft hintereinander der Link nicht zum Produkt führte; ab zwei zeigt es die Bibliothek.';
comment on column public.office_produkt_seiten.stimmt_am is 'Jemand hat nachgesehen: Der Link stimmt. Gilt, bis sich der Link ändert.';

alter table public.office_produkt_seiten enable row level security;
revoke all on public.office_produkt_seiten from public, anon, authenticated, service_role;
grant select on public.office_produkt_seiten to authenticated;
grant update (stimmt_am) on public.office_produkt_seiten to authenticated;
grant select, insert, update on public.office_produkt_seiten to service_role;
create policy office_produkt_seiten_lesen on public.office_produkt_seiten
  for select to authenticated using ((select private.office_is_member()));
create policy office_produkt_seiten_stimmt on public.office_produkt_seiten
  for update to authenticated using ((select private.office_is_member())) with check ((select private.office_is_member()));

-- Was älter als zwei Tage ist, zu keinem Dokument gehört, auf kein Eintragen wartet und in keiner Mustermappe und keinem ihrer Stände steht.
create function public.office_produkt_dateien_ohne_eintrag(p_anzahl integer default 40)
returns setof text
language sql
stable
security definer
set search_path = ''
as $$
  select o.name
    from storage.objects o
   where o.bucket_id = 'office-produkte' and o.created_at < now() - interval '2 days'
     and not exists (select 1 from public.office_produkt_dokumente d where d.storage_path = o.name)
     and not exists (select 1 from public.office_produkt_ablage a where a.storage_path = o.name)
     and not exists (select 1 from public.office_projektdokumente x where strpos(x::text, o.name) > 0)
     and not exists (select 1 from public.office_projektdokument_zeilen x where strpos(x::text, o.name) > 0)
     and not exists (select 1 from public.office_projektdokument_staende x where strpos(x::text, o.name) > 0)
   order by o.created_at, o.name
   limit least(greatest(coalesce(p_anzahl, 40), 0), 100)
$$;
comment on function public.office_produkt_dateien_ohne_eintrag(integer) is
  'Dateien der Produktbibliothek ohne Eintrag, älter als zwei Tage und in keiner Mustermappe; nur für office-produkt-seiten.';
revoke all on function public.office_produkt_dateien_ohne_eintrag(integer) from public, anon, authenticated;
grant execute on function public.office_produkt_dateien_ohne_eintrag(integer) to service_role;

-- Der Lauf der Nacht: eigenes Geheimnis (entsteht hier, nie im Repository oder im Chat) und pg_cron.
insert into public.isabella_runtime_secrets (key, value)
values ('office_produkt_seiten', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
on conflict (key) do nothing;

do $zeitplan$
begin
  if to_regclass('cron.job') is null or to_regprocedure('cron.schedule(text,text,text)') is null
     or to_regprocedure('net.http_post(text,jsonb,jsonb,jsonb,integer)') is null then return; end if;
  perform cron.unschedule(j.jobid) from cron.job j where j.jobname = 'office_produkt_seiten_v1';
  perform cron.schedule('office_produkt_seiten_v1', '37 1 * * *', $job$select net.http_post(
          url:='https://ynzsbemisjvfgbqcqliq.supabase.co/functions/v1/office-produkt-seiten',
          headers:='{"Content-Type":"application/json"}'::jsonb,
          body:=jsonb_build_object('secret',s.value),
          timeout_milliseconds:=10000)
        from public.isabella_runtime_secrets s
        where s.key='office_produkt_seiten' and length(s.value)>0$job$);
end $zeitplan$;

commit;
