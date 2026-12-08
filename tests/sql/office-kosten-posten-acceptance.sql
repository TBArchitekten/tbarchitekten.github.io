-- Abnahme · Kosten: feste Posten des Office (Migration office_kosten_posten). Erfundene Personen; alles wird
-- zurückgerollt. A ist Administrator, M ist Mitglied. Geprüft wird:
--  · vorbelegt: Supabase Plan Pro (25 $) und Rechenleistung (10 $) im Monat, Apple Developer 98,99 € im Jahr mit der
--    Verlängerung am 26.10.2027 (seit office_kosten_waehrung: Währung je Posten);
--  · A liest alle, legt einen Posten an (wer und wann setzt die Datenbank), ändert ihn und blendet ihn aus;
--  · M sieht nichts, legt nichts an und ändert nichts; niemand löscht; anon hat keinen Zugang.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('f9900000-0000-4000-8000-00000000000a','authenticated','authenticated','ko-a@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9900000-0000-4000-8000-00000000000b','authenticated','authenticated','ko-m@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('f9900000-0000-4000-8000-00000000000a','ko-a@example.invalid','Kosten A','admin',true,false),
 ('f9900000-0000-4000-8000-00000000000b','ko-m@example.invalid','Kosten M','member',true,false);

do $test$
declare
  r text := ''; t text; n integer; v uuid;
  a constant uuid := 'f9900000-0000-4000-8000-00000000000a';
  m constant uuid := 'f9900000-0000-4000-8000-00000000000b';
  sub constant text := '{"sub":"%s","role":"authenticated"}';
  erwartet constant text := 'vorbelegt=3|35.00|98.99 EUR|2027-10-26|USD; admin_liest=3; admin_neu=ja|ja; admin_aendert=12.00|nein; mitglied_liest=0; mitglied_neu=42501; mitglied_aendert=0; loeschen=42501; anon=42501; ';
begin
  select count(*)::text || '|'
       || (select sum(p.betrag)::text from public.office_kosten_posten p where p.rhythmus = 'monat') || '|'
       || (select p.betrag::text || ' ' || p.waehrung from public.office_kosten_posten p where p.anbieter = 'Apple') || '|'
       || (select p.naechste_zahlung::text from public.office_kosten_posten p where p.anbieter = 'Apple') || '|'
       || (select string_agg(distinct p.waehrung, ',') from public.office_kosten_posten p where p.anbieter = 'Supabase')
    into t from public.office_kosten_posten;
  r := r || 'vorbelegt=' || t || '; ';
  perform set_config('request.jwt.claims', format(sub, a), true);
  perform set_config('role', 'authenticated', true);
  select count(*) into n from public.office_kosten_posten;
  r := r || 'admin_liest=' || n || '; ';
  insert into public.office_kosten_posten (anbieter, bezeichnung, betrag, waehrung, rhythmus) values ('Test', 'Domain', 10, 'EUR', 'jahr') returning id into v;
  select case when p.updated_by = a then 'ja' else 'nein' end || '|' || case when p.updated_at is not null then 'ja' else 'nein' end
    into t from public.office_kosten_posten p where p.id = v;
  r := r || 'admin_neu=' || t || '; ';
  update public.office_kosten_posten set betrag = 12, aktiv = false where id = v;
  select p.betrag::text || '|' || case when p.aktiv then 'ja' else 'nein' end into t from public.office_kosten_posten p where p.id = v;
  r := r || 'admin_aendert=' || t || '; ';
  -- Ein Mitglied ohne Administration.
  perform set_config('request.jwt.claims', format(sub, m), true);
  select count(*) into n from public.office_kosten_posten;
  r := r || 'mitglied_liest=' || n || '; ';
  begin
    insert into public.office_kosten_posten (anbieter, betrag, rhythmus) values ('X', 1, 'monat');
    r := r || 'mitglied_neu=ok; ';
  exception when others then r := r || 'mitglied_neu=' || sqlstate || '; ';
  end;
  update public.office_kosten_posten set betrag = 0 where anbieter = 'Supabase';
  get diagnostics n = row_count;
  r := r || 'mitglied_aendert=' || n || '; ';
  -- Gelöscht wird nichts, auch nicht von der Administration (ausblenden statt löschen).
  perform set_config('request.jwt.claims', format(sub, a), true);
  begin
    delete from public.office_kosten_posten where id = v;
    r := r || 'loeschen=ok; ';
  exception when others then r := r || 'loeschen=' || sqlstate || '; ';
  end;
  perform set_config('role', 'anon', true);
  begin
    perform count(*) from public.office_kosten_posten;
    r := r || 'anon=ok; ';
  exception when others then r := r || 'anon=' || sqlstate || '; ';
  end;
  perform set_config('role', 'postgres', true);
  if r <> erwartet then raise exception E'Kosten · feste Posten:\n  erwartet %\n  bekommen %', erwartet, r; end if;
  raise notice 'office_kosten_posten: %', r;
end
$test$;
rollback;
