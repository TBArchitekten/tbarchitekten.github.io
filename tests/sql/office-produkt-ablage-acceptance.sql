-- Abnahme · Dateien zu Produkten aus einem Chat eintragen (Migration 20261230120000_office_produkt_ablage.sql).
-- Erfundene Personen; alles läuft in einer Transaktion, die am Ende zurückgerollt wird.
-- B = Mitglied, T = anderes Mitglied, D = kein Office-Mitglied.
-- Geprüft wird: Eingetragen wird, was angekommen ist; was fehlt oder keine erlaubte Datei ist, wird genannt; das erste Foto steht vorn; der
-- Preis zeigt auf sein Dokument; nach zwei Tagen ist eine offene Zeile weg; niemand sieht oder füllt die Zeilen einer anderen Person.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('b7000000-0000-4000-8000-00000000000b','authenticated','authenticated','pa-b@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('c7000000-0000-4000-8000-00000000000c','authenticated','authenticated','pa-t@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('d7000000-0000-4000-8000-00000000000d','authenticated','authenticated','pa-d@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('b7000000-0000-4000-8000-00000000000b','pa-b@example.invalid','PA Mitglied','member',true,false),
 ('c7000000-0000-4000-8000-00000000000c','pa-t@example.invalid','PA Andere','member',true,false);

do $test$
declare
  r text := ''; x uuid; e jsonb; n int;
  erwartet constant text := 'erste=2 fehlt=["Seite.pdf", "Foto 2.jpg"]; vorn=Foto 1.jpg; preis=ja; gelesen=ja; offen=2; noch_einmal=1 fehlt=["Seite.pdf"]; vorn=Foto 1.jpg; '
    || 'T_sieht=0; T_eintragen=0; T_fremder_pfad=verweigert; T_fuer_B=verweigert; D_anlegen=verweigert; D_eintragen=0; alt_weg=ja; ';
  ub constant text := '{"sub":"b7000000-0000-4000-8000-00000000000b","role":"authenticated"}';
  ut constant text := '{"sub":"c7000000-0000-4000-8000-00000000000c","role":"authenticated"}';
  ud constant text := '{"sub":"d7000000-0000-4000-8000-00000000000d","role":"authenticated"}';
  b constant uuid := 'b7000000-0000-4000-8000-00000000000b';
  t constant uuid := 'c7000000-0000-4000-8000-00000000000c';
  d constant uuid := 'd7000000-0000-4000-8000-00000000000d';
  c constant text := '0f700000-0000-4000-8000-00000000000';
begin
  perform set_config('request.jwt.claims', ub, true);
  execute 'set local role authenticated';
  insert into public.office_produkte(typ,kategorie,name,hersteller) values ('produkt','kamine','Musterofen','Wärmewerk') returning id into x;
  insert into public.office_produkt_preise(produkt_id,art,betrag,einheit,quelle) values (x,'listenpreis_material',1240,'St','Datenblatt.pdf');
  insert into public.office_produkt_ablage(dokument_id,produkt_id,art,name,storage_path,seiten,gelesen,reihe) values
    ((c||'1')::uuid,x,'datenblatt','Datenblatt.pdf',b||'/'||x||'/'||c||'1.pdf',3,true,0),
    ((c||'2')::uuid,x,'bild','Foto 1.jpg',b||'/'||x||'/'||c||'2.jpg',null,false,1),
    ((c||'3')::uuid,x,'sonstiges','Seite.pdf',b||'/'||x||'/'||c||'3.pdf',null,false,2),
    ((c||'4')::uuid,x,'bild','Foto 2.jpg',b||'/'||x||'/'||c||'4.jpg',null,false,3);
  insert into storage.objects(bucket_id,name,owner,metadata) values
    ('office-produkte',b||'/'||x||'/'||c||'1.pdf',b,'{"size":1200,"mimetype":"application/pdf"}'),
    ('office-produkte',b||'/'||x||'/'||c||'2.jpg',b,'{"size":900,"mimetype":"image/jpeg"}'),
    ('office-produkte',b||'/'||x||'/'||c||'3.pdf',b,'{"size":700,"mimetype":"text/html"}');
  e := public.office_produkt_dateien_eintragen();
  r := r || 'erste=' || (e->>'gespeichert') || ' fehlt=' || (e->'fehlt')::text || '; ';
  r := r || 'vorn=' || (select name from public.office_produkt_dokumente where produkt_id=x and art='bild' order by created_at desc limit 1) || '; ';
  r := r || 'preis=' || (select case when p.dokument_id=(c||'1')::uuid then 'ja' else 'nein' end from public.office_produkt_preise p where p.produkt_id=x) || '; ';
  r := r || 'gelesen=' || (select case when gelesen_am is not null and seiten=3 and size_bytes=1200 then 'ja' else 'nein' end from public.office_produkt_dokumente where id=(c||'1')::uuid) || '; ';
  select count(*) into n from public.office_produkt_ablage; r := r || 'offen=' || n || '; ';
  insert into storage.objects(bucket_id,name,owner,metadata) values ('office-produkte',b||'/'||x||'/'||c||'4.jpg',b,'{"size":800,"mimetype":"image/jpeg"}');
  e := public.office_produkt_dateien_eintragen();
  r := r || 'noch_einmal=' || (e->>'gespeichert') || ' fehlt=' || (e->'fehlt')::text || '; ';
  r := r || 'vorn=' || (select name from public.office_produkt_dokumente where produkt_id=x and art='bild' order by created_at desc limit 1) || '; ';
  execute 'reset role';

  perform set_config('request.jwt.claims', ut, true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_produkt_ablage; r := r || 'T_sieht=' || n || '; ';
  e := public.office_produkt_dateien_eintragen(); r := r || 'T_eintragen=' || (e->>'gespeichert') || '; ';
  begin
    insert into public.office_produkt_ablage(dokument_id,produkt_id,art,name,storage_path) values ((c||'5')::uuid,x,'bild','a.jpg',b||'/'||x||'/'||c||'5.jpg');
    r := r || 'T_fremder_pfad=ERLAUBT(FEHLER); ';
  exception when others then r := r || 'T_fremder_pfad=verweigert; '; end;
  begin
    insert into public.office_produkt_ablage(dokument_id,produkt_id,art,name,storage_path,created_by) values ((c||'6')::uuid,x,'bild','a.jpg',b||'/'||x||'/'||c||'6.jpg',b);
    r := r || 'T_fuer_B=ERLAUBT(FEHLER); ';
  exception when others then r := r || 'T_fuer_B=verweigert; '; end;
  execute 'reset role';

  perform set_config('request.jwt.claims', ud, true);
  execute 'set local role authenticated';
  begin
    insert into public.office_produkt_ablage(dokument_id,produkt_id,art,name,storage_path) values ((c||'7')::uuid,x,'bild','a.jpg',d||'/'||x||'/'||c||'7.jpg');
    r := r || 'D_anlegen=ERLAUBT(FEHLER); ';
  exception when others then r := r || 'D_anlegen=verweigert; '; end;
  e := public.office_produkt_dateien_eintragen(); r := r || 'D_eintragen=' || (e->>'gespeichert') || '; ';
  execute 'reset role';

  update public.office_produkt_ablage set created_at = now() - interval '3 days' where dokument_id = (c||'3')::uuid;
  perform set_config('request.jwt.claims', ub, true);
  execute 'set local role authenticated';
  e := public.office_produkt_dateien_eintragen(); r := r || 'alt_weg=' || case when e->'fehlt' = '[]' then 'ja' else 'nein' end || '; ';
  execute 'reset role';

  if r <> erwartet then raise exception E'Dateien aus einem Chat weichen ab:\n%\nerwartet:\n%', r, erwartet; end if;
  raise notice 'Dateien aus einem Chat: %', r;
end
$test$;
rollback;
