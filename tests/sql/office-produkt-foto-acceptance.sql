-- Abnahme · Welches Foto auf der Karte steht (Migration 20261230160000_office_produkt_foto_vorn.sql).
-- Zwei erfundene Personen im Büro und eine ohne Zugang; alles läuft in einer Transaktion, die am Ende zurückgerollt wird.
-- Geprüft wird: Ohne Wahl steht das neueste Foto vorn; eine Kollegin holt ein fremdes nach vorn, das zuletzt geholte gilt; an der Datei selbst
-- ändert sie damit nichts; ein Datenblatt, ein Foto, das es nicht gibt, jemand ohne Zugang und jemand ohne Anmeldung werden abgewiesen.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('f9900000-0000-4000-8000-00000000000a','authenticated','authenticated','foto-a@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9900000-0000-4000-8000-00000000000b','authenticated','authenticated','foto-b@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9900000-0000-4000-8000-00000000000c','authenticated','authenticated','foto-c@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('f9900000-0000-4000-8000-00000000000a','foto-a@example.invalid','Foto A','member',true,false),
 ('f9900000-0000-4000-8000-00000000000b','foto-b@example.invalid','Foto B','member',true,false);
insert into public.office_produkte(id,kategorie,name,created_by) values
 ('f9900000-0000-4000-8000-000000000010','sanitaer','Testmischer','f9900000-0000-4000-8000-00000000000a');
insert into public.office_produkt_dokumente(id,produkt_id,art,name,storage_path,mime_type,size_bytes,created_by,created_at)
select ('f9900000-0000-4000-8000-00000000002'||n)::uuid,'f9900000-0000-4000-8000-000000000010',a,name,
  'f9900000-0000-4000-8000-00000000000a/f9900000-0000-4000-8000-000000000010/'||name,m,900,'f9900000-0000-4000-8000-00000000000a',timestamptz '2026-12-01 08:00+01'+n*interval '1 minute'
from (values (1,'bild','eins.jpg','image/jpeg'),(2,'bild','zwei.jpg','image/jpeg'),(3,'bild','drei.jpg','image/jpeg'),(4,'datenblatt','blatt.pdf','application/pdf')) x(n,a,name,m);

do $test$
declare
  r text := ''; n int;
  ub constant text := '{"sub":"f9900000-0000-4000-8000-00000000000b","role":"authenticated"}';
  uc constant text := '{"sub":"f9900000-0000-4000-8000-00000000000c","role":"authenticated"}';
  erwartet constant text := 'ohne_wahl=drei.jpg; gewaehlt=eins.jpg; zuletzt=zwei.jpg; name=0; datenblatt=abgewiesen; weg=abgewiesen; fremd=abgewiesen; anon=abgewiesen; ';
begin
  perform set_config('request.jwt.claims', ub, true); execute 'set local role authenticated';
  r := r || 'ohne_wahl=' || (select name from public.office_produkt_dokumente where produkt_id='f9900000-0000-4000-8000-000000000010' and art='bild' order by vorn_seit desc nulls last, created_at desc limit 1) || '; ';
  perform public.office_produkt_foto_vorn('f9900000-0000-4000-8000-000000000021');
  r := r || 'gewaehlt=' || (select name from public.office_produkt_dokumente where produkt_id='f9900000-0000-4000-8000-000000000010' and art='bild' order by vorn_seit desc nulls last, created_at desc limit 1) || '; ';
  perform public.office_produkt_foto_vorn('f9900000-0000-4000-8000-000000000022');
  r := r || 'zuletzt=' || (select name from public.office_produkt_dokumente where produkt_id='f9900000-0000-4000-8000-000000000010' and art='bild' order by vorn_seit desc nulls last, created_at desc limit 1) || '; ';
  -- Mehr als die Reihenfolge darf die Kollegin an einem fremden Foto nicht ändern.
  update public.office_produkt_dokumente set name='anders.jpg' where id='f9900000-0000-4000-8000-000000000021'; get diagnostics n = row_count; r := r || 'name=' || n || '; ';
  begin perform public.office_produkt_foto_vorn('f9900000-0000-4000-8000-000000000024'); r := r || 'datenblatt=ERLAUBT(FEHLER); ';
  exception when no_data_found then r := r || 'datenblatt=abgewiesen; '; end;
  begin perform public.office_produkt_foto_vorn('f9900000-0000-4000-8000-0000000000ff'); r := r || 'weg=ERLAUBT(FEHLER); ';
  exception when no_data_found then r := r || 'weg=abgewiesen; '; end;
  execute 'reset role';

  perform set_config('request.jwt.claims', uc, true); execute 'set local role authenticated';
  begin perform public.office_produkt_foto_vorn('f9900000-0000-4000-8000-000000000023'); r := r || 'fremd=ERLAUBT(FEHLER); ';
  exception when insufficient_privilege then r := r || 'fremd=abgewiesen; '; end;
  execute 'reset role';

  perform set_config('request.jwt.claims', '{}', true); execute 'set local role anon';
  begin perform public.office_produkt_foto_vorn('f9900000-0000-4000-8000-000000000023'); r := r || 'anon=ERLAUBT(FEHLER); ';
  exception when insufficient_privilege then r := r || 'anon=abgewiesen; '; end;
  execute 'reset role';

  if r <> erwartet then raise exception 'Foto der Karte weicht ab: % (erwartet: %)', r, erwartet; end if;
  raise notice 'Foto der Karte: %', r;
end
$test$;
rollback;
