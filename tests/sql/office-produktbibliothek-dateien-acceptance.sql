-- Abnahme · Dateien der Produktbibliothek (Migration 20261130050000_office_produkte_dateien_pfad.sql).
-- Erfundene Personen; alles läuft in einer Transaktion, die am Ende zurückgerollt wird.
-- B = Mitglied, T = anderes Mitglied, D = kein Office-Mitglied.
-- Geprüft wird: B lädt unter dem eigenen Pfad zu einem Eintrag hoch, den es gibt (wie produktbibliothek.js); nicht zu
-- einem Eintrag, den es nicht gibt; nicht unter dem Pfad von T; D gar nicht.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('b6000000-0000-4000-8000-00000000000b','authenticated','authenticated','pd-b@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('c6000000-0000-4000-8000-00000000000c','authenticated','authenticated','pd-t@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('d6000000-0000-4000-8000-00000000000d','authenticated','authenticated','pd-d@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('b6000000-0000-4000-8000-00000000000b','pd-b@example.invalid','PD Mitglied','member',true,false),
 ('c6000000-0000-4000-8000-00000000000c','pd-t@example.invalid','PD Andere','member',true,false);

do $test$
declare
  r text := ''; x uuid;
  erwartet constant text := 'B_hochladen=ok; unbekannter_eintrag=verweigert; fremder_pfad=verweigert; D_hochladen=verweigert; ';
  ub constant text := '{"sub":"b6000000-0000-4000-8000-00000000000b","role":"authenticated"}';
  ud constant text := '{"sub":"d6000000-0000-4000-8000-00000000000d","role":"authenticated"}';
  b constant text := 'b6000000-0000-4000-8000-00000000000b';
  t constant text := 'c6000000-0000-4000-8000-00000000000c';
  d constant text := 'd6000000-0000-4000-8000-00000000000d';
begin
  perform set_config('request.jwt.claims', ub, true);
  execute 'set local role authenticated';
  insert into public.office_produkte(typ,kategorie,name,hersteller,familie)
  values ('produkt','bodenbelag','Musterdiele Eiche 15 mm','Hersteller Muster','Parkett, vollflächig geklebt')
  returning id into x;
  -- Wie speichereDokument in produktbibliothek.js: <Person>/<Produkt>/<Datei>.
  insert into storage.objects(bucket_id,name,owner) values ('office-produkte', b || '/' || x::text || '/0f000000-0000-4000-8000-000000000001.pdf', b::uuid);
  r := r || 'B_hochladen=ok; ';
  begin
    insert into storage.objects(bucket_id,name,owner) values ('office-produkte', b || '/0e000000-0000-4000-8000-000000000009/a.pdf', b::uuid);
    r := r || 'unbekannter_eintrag=ERLAUBT(FEHLER); ';
  exception when others then r := r || 'unbekannter_eintrag=verweigert; '; end;
  begin
    insert into storage.objects(bucket_id,name,owner) values ('office-produkte', t || '/' || x::text || '/a.pdf', b::uuid);
    r := r || 'fremder_pfad=ERLAUBT(FEHLER); ';
  exception when others then r := r || 'fremder_pfad=verweigert; '; end;
  execute 'reset role';
  perform set_config('request.jwt.claims', ud, true);
  execute 'set local role authenticated';
  begin
    insert into storage.objects(bucket_id,name,owner) values ('office-produkte', d || '/' || x::text || '/a.pdf', d::uuid);
    r := r || 'D_hochladen=ERLAUBT(FEHLER); ';
  exception when others then r := r || 'D_hochladen=verweigert; '; end;
  execute 'reset role';

  if r <> erwartet then raise exception 'Dateien der Produktbibliothek weichen ab: % (erwartet: %)', r, erwartet; end if;
  raise notice 'Dateien der Produktbibliothek: %', r;
end
$test$;
rollback;
