-- Abnahme · Führt der Link zum Hersteller noch zum Produkt? (Migration 20270102090000_office_produkt_seiten.sql).
-- Erfundene Personen; alles läuft in einer Transaktion, die am Ende zurückgerollt wird. B = Mitglied, D = kein Office-Mitglied, S = der Dienst.
-- Geprüft wird: Der Dienst schreibt; Mitglieder lesen und sagen «Der Link stimmt», sonst nichts; wer nicht dazugehört, sieht nichts; ohne Eintrag
-- ist nur eine Datei, die älter als zwei Tage ist, zu keinem Dokument gehört, auf kein Eintragen wartet und in keiner Mustermappe und keinem Stand steht.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('b8000000-0000-4000-8000-00000000000b','authenticated','authenticated','ps-b@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('d8000000-0000-4000-8000-00000000000d','authenticated','authenticated','ps-d@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('b8000000-0000-4000-8000-00000000000b','ps-b@example.invalid','PS Mitglied','member',true,false);
insert into public.office_projects(id,number,name,status,created_by) values ('e8000000-0000-4000-8000-0000000000e8','2799','Haus PS','aktiv','b8000000-0000-4000-8000-00000000000b');
insert into public.office_produkte(id,typ,kategorie,name,hersteller,quelle_url,created_by) values
 ('f8000000-0000-4000-8000-000000000001','produkt','sanitaer','Kiesel PS','Rohrwerk','https://www.rohrwerk.example/kiesel','b8000000-0000-4000-8000-00000000000b'),
 ('f8000000-0000-4000-8000-000000000002','produkt','sanitaer','Welle PS','Rohrwerk','https://www.rohrwerk.example/welle','b8000000-0000-4000-8000-00000000000b');

do $test$
declare
  r text := ''; n int; b constant uuid := 'b8000000-0000-4000-8000-00000000000b'; eins constant uuid := 'f8000000-0000-4000-8000-000000000001'; zwei constant uuid := 'f8000000-0000-4000-8000-000000000002';
  pfad constant text := b || '/' || eins || '/'; dok uuid;
  erwartet constant text := 'S_schreibt=2; S_noch_einmal=2; S_loeschen=verweigert; S_falsch=verweigert; B_sieht=2; B_stimmt=1; B_stand=verweigert; B_anlegen=verweigert; B_loeschen=verweigert; B_dateien=verweigert; '
    || 'D_sieht=0; D_stimmt=0; A_sieht=verweigert; ohne_eintrag=alt.jpg; hoechstens=0; mit_produkt_weg=1; ';
begin
  execute 'set local role service_role';
  insert into public.office_produkt_seiten(produkt_id,url,stand,grund,weg_male,weg_seit) values (eins,'https://www.rohrwerk.example/kiesel','weg','startseite',1,now()),(zwei,'https://www.rohrwerk.example/welle','da','',0,null);
  get diagnostics n = row_count; r := r || 'S_schreibt=' || n || '; ';
  insert into public.office_produkt_seiten(produkt_id,url,stand,weg_male,weg_seit) values (eins,'https://www.rohrwerk.example/kiesel','weg',2,now())
    on conflict (produkt_id) do update set weg_male = excluded.weg_male, geprueft_am = now();
  r := r || 'S_noch_einmal=' || (select weg_male from public.office_produkt_seiten where produkt_id = eins) || '; ';
  begin delete from public.office_produkt_seiten where produkt_id = zwei; r := r || 'S_loeschen=ERLAUBT(FEHLER); '; exception when insufficient_privilege then r := r || 'S_loeschen=verweigert; '; end;
  begin update public.office_produkt_seiten set weg_male = 0 where produkt_id = eins; r := r || 'S_falsch=ERLAUBT(FEHLER); '; exception when check_violation then r := r || 'S_falsch=verweigert; '; end;
  execute 'reset role';

  perform set_config('request.jwt.claims', '{"sub":"' || b || '","role":"authenticated"}', true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_produkt_seiten where produkt_id in (eins, zwei); r := r || 'B_sieht=' || n || '; ';
  update public.office_produkt_seiten set stimmt_am = now() where produkt_id = eins; get diagnostics n = row_count; r := r || 'B_stimmt=' || n || '; ';
  begin update public.office_produkt_seiten set stand = 'da', weg_male = 0, weg_seit = null where produkt_id = eins; r := r || 'B_stand=ERLAUBT(FEHLER); '; exception when insufficient_privilege then r := r || 'B_stand=verweigert; '; end;
  begin insert into public.office_produkt_seiten(produkt_id,url,stand) values (eins,'https://x.example/1','da'); r := r || 'B_anlegen=ERLAUBT(FEHLER); '; exception when insufficient_privilege then r := r || 'B_anlegen=verweigert; '; end;
  begin delete from public.office_produkt_seiten where produkt_id = eins; r := r || 'B_loeschen=ERLAUBT(FEHLER); '; exception when insufficient_privilege then r := r || 'B_loeschen=verweigert; '; end;
  begin perform public.office_produkt_dateien_ohne_eintrag(); r := r || 'B_dateien=ERLAUBT(FEHLER); '; exception when insufficient_privilege then r := r || 'B_dateien=verweigert; '; end;
  execute 'reset role';

  perform set_config('request.jwt.claims', '{"sub":"d8000000-0000-4000-8000-00000000000d","role":"authenticated"}', true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_produkt_seiten; r := r || 'D_sieht=' || n || '; ';
  update public.office_produkt_seiten set stimmt_am = now() where produkt_id = eins; get diagnostics n = row_count; r := r || 'D_stimmt=' || n || '; ';
  execute 'reset role';
  execute 'set local role anon';
  begin perform count(*) from public.office_produkt_seiten; r := r || 'A_sieht=ERLAUBT(FEHLER); '; exception when insufficient_privilege then r := r || 'A_sieht=verweigert; '; end;
  execute 'reset role';

  insert into storage.objects(bucket_id,name,owner,created_at) values
    ('office-produkte', pfad || 'alt.jpg', b, now() - interval '3 days'), ('office-produkte', pfad || 'neu.jpg', b, now() - interval '1 day'),
    ('office-produkte', pfad || 'eingetragen.jpg', b, now() - interval '9 days'), ('office-produkte', pfad || 'wartet-auf-eintragen-0f800000-0000-4000-8000-000000000003.jpg', b, now() - interval '9 days'),
    ('office-produkte', pfad || 'mappe.jpg', b, now() - interval '9 days'), ('office-produkte', pfad || 'stand.jpg', b, now() - interval '9 days');
  insert into public.office_produkt_dokumente(produkt_id,art,name,storage_path,mime_type,size_bytes,created_by) values (eins,'bild','Foto.jpg',pfad || 'eingetragen.jpg','image/jpeg',900,b);
  insert into public.office_produkt_ablage(dokument_id,produkt_id,art,name,storage_path,created_by) values ('0f800000-0000-4000-8000-000000000003',eins,'bild','Wartet.jpg',pfad || 'wartet-auf-eintragen-0f800000-0000-4000-8000-000000000003.jpg',b);
  insert into public.office_projektdokumente(project_id,art,owner_id) values ('e8000000-0000-4000-8000-0000000000e8','entscheidungsliste',b) returning id into dok;
  insert into public.office_projektdokument_zeilen(dokument_id,nr,daten,created_by) values (dok,1,jsonb_build_object('fotos',jsonb_build_array(jsonb_build_object('pfad',pfad || 'mappe.jpg'))),b);
  insert into public.office_projektdokument_staende(dokument_id,bezeichnung,inhalt,created_by) values (dok,'Stand 1',jsonb_build_object('bild',pfad || 'stand.jpg'),b);
  perform set_config('request.jwt.claims', '{}', true);
  execute 'set local role service_role';
  r := r || 'ohne_eintrag=' || coalesce((select string_agg(replace(x, pfad, ''), ',' order by x) from public.office_produkt_dateien_ohne_eintrag(100) x where x like pfad || '%'), '') || '; ';
  r := r || 'hoechstens=' || (select count(*) from public.office_produkt_dateien_ohne_eintrag(0)) || '; ';
  execute 'reset role';

  delete from public.office_produkt_ablage where produkt_id = eins; delete from public.office_produkt_dokumente where produkt_id = eins; delete from public.office_produkte where id = eins;
  select count(*) into n from public.office_produkt_seiten where produkt_id in (eins, zwei); r := r || 'mit_produkt_weg=' || n || '; ';
  if r <> erwartet then raise exception E'Links der Produktbibliothek weichen ab:\n%\nerwartet:\n%', r, erwartet; end if;
  raise notice 'Links der Produktbibliothek: %', r;
end
$test$;
rollback;
