-- Abnahme · Gewerke des Büros (Migration office_gewerke). Erfundene Personen; alles wird zurückgerollt.
-- L leitet Projekte (projektleiter), M ist Mitglied. Geprüft wird:
--  · vorbelegt: 34 Gewerke in der Reihenfolge des Bauablaufs, Alias SO → SS, HS → SP, Vorlauf Fenster 10 Wochen;
--  · M liest alle, legt nichts an und ändert nichts; L legt ein Gewerk an (wer und wann setzt die Datenbank),
--    ändert Name und Vorlauf, das Kürzel bleibt; ein ungültiges Kürzel lehnt die Datenbank ab;
--  · niemand löscht (ausblenden statt löschen); anon hat keinen Zugang.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('f9910000-0000-4000-8000-00000000000a','authenticated','authenticated','gw-l@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9910000-0000-4000-8000-00000000000b','authenticated','authenticated','gw-m@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('f9910000-0000-4000-8000-00000000000a','gw-l@example.invalid','Gewerke L','projektleiter',true,false),
 ('f9910000-0000-4000-8000-00000000000b','gw-m@example.invalid','Gewerke M','member',true,false);

do $test$
declare
  r text := ''; t text; n integer;
  l constant uuid := 'f9910000-0000-4000-8000-00000000000a';
  m constant uuid := 'f9910000-0000-4000-8000-00000000000b';
  sub constant text := '{"sub":"%s","role":"authenticated"}';
  erwartet constant text := 'vorbelegt=34|AR,ER,BM|SS|SP|10; mitglied_liest=34; mitglied_neu=42501; mitglied_aendert=0; leitung_neu=ja|ja; leitung_aendert=Testgewerk neu|3|XY; ungueltig=23514; loeschen=42501; anon=42501; ';
begin
  select count(*)::text || '|'
       || (select string_agg(g.code, ',' order by g.reihenfolge) from (select code, reihenfolge from public.office_gewerke order by reihenfolge limit 3) g) || '|'
       || (select g.code from public.office_gewerke g where 'SO' = any(g.aliase)) || '|'
       || (select g.code from public.office_gewerke g where 'HS' = any(g.aliase)) || '|'
       || (select g.vorlauf_wochen::text from public.office_gewerke g where g.code = 'FE')
    into t from public.office_gewerke;
  r := r || 'vorbelegt=' || t || '; ';
  perform set_config('role', 'authenticated', true);
  -- Ein Mitglied liest, pflegt aber nicht.
  perform set_config('request.jwt.claims', format(sub, m), true);
  select count(*) into n from public.office_gewerke;
  r := r || 'mitglied_liest=' || n || '; ';
  begin
    insert into public.office_gewerke (code, name, block) values ('ZZ', 'Mitglied', 'ausbau');
    r := r || 'mitglied_neu=ok; ';
  exception when others then r := r || 'mitglied_neu=' || sqlstate || '; ';
  end;
  update public.office_gewerke set name = 'geändert' where code = 'BM';
  get diagnostics n = row_count;
  r := r || 'mitglied_aendert=' || n || '; ';
  -- Die Projektleitung pflegt den Katalog.
  perform set_config('request.jwt.claims', format(sub, l), true);
  insert into public.office_gewerke (code, name, block, vorlauf_wochen) values ('XY', 'Testgewerk', 'ausbau', 2);
  select case when g.updated_by = l then 'ja' else 'nein' end || '|' || case when g.updated_at is not null then 'ja' else 'nein' end
    into t from public.office_gewerke g where g.code = 'XY';
  r := r || 'leitung_neu=' || t || '; ';
  update public.office_gewerke set name = 'Testgewerk neu', vorlauf_wochen = 3, code = 'YY' where code = 'XY';
  select g.name || '|' || g.vorlauf_wochen::text || '|' || g.code into t from public.office_gewerke g where g.name = 'Testgewerk neu';
  r := r || 'leitung_aendert=' || t || '; ';
  begin
    insert into public.office_gewerke (code, name, block) values ('zu lang!!', 'Ungültig', 'ausbau');
    r := r || 'ungueltig=ok; ';
  exception when others then r := r || 'ungueltig=' || sqlstate || '; ';
  end;
  begin
    delete from public.office_gewerke where code = 'XY';
    r := r || 'loeschen=ok; ';
  exception when others then r := r || 'loeschen=' || sqlstate || '; ';
  end;
  perform set_config('role', 'anon', true);
  begin
    perform count(*) from public.office_gewerke;
    r := r || 'anon=ok; ';
  exception when others then r := r || 'anon=' || sqlstate || '; ';
  end;
  perform set_config('role', 'postgres', true);
  if r <> erwartet then raise exception E'Gewerke:\n  erwartet %\n  bekommen %', erwartet, r; end if;
  raise notice 'office_gewerke: %', r;
end
$test$;
rollback;
