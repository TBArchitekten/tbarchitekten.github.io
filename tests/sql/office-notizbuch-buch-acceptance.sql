-- Abnahme · Notizbuch, das Buch (Migration 20270102160000_office_notizbuch_buch.sql).
-- Erfundene Personen; alles läuft in einer Transaktion, die am Ende zurückgerollt wird. A = Mitglied, B = Kollegin, C = Admin, S = der Dienst.
-- Geprüft wird: Was die KI gesehen hat, Themen und Zuordnungen sieht und ändert nur die Person; nichts lässt sich an fremde Dinge hängen; verschwindet ein Ding,
-- verschwindet, was daran hing; ein Bild im eigenen Bereich des Speichers liest sonst niemand.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('a8000000-0000-4000-8000-00000000000a','authenticated','authenticated','nbb-a@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('b8000000-0000-4000-8000-00000000000b','authenticated','authenticated','nbb-b@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('c8000000-0000-4000-8000-00000000000c','authenticated','authenticated','nbb-c@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('a8000000-0000-4000-8000-00000000000a','nbb-a@example.invalid','NBB Mitglied','member',true,false),
 ('b8000000-0000-4000-8000-00000000000b','nbb-b@example.invalid','NBB Kollegin','member',true,false),
 ('c8000000-0000-4000-8000-00000000000c','nbb-c@example.invalid','NBB Admin','admin',true,false);

do $test$
declare
  r text := ''; n int;
  a constant uuid := 'a8000000-0000-4000-8000-00000000000a'; b constant uuid := 'b8000000-0000-4000-8000-00000000000b'; c constant uuid := 'c8000000-0000-4000-8000-00000000000c';
  bild constant uuid := 'e8000000-0000-4000-8000-000000000001'; skizze constant uuid := 'e8000000-0000-4000-8000-000000000002'; txt constant uuid := 'e8000000-0000-4000-8000-000000000003'; marke constant uuid := 'e8000000-0000-4000-8000-000000000004';
  thema constant uuid := 'f8000000-0000-4000-8000-000000000001'; fremd constant uuid := 'f8000000-0000-4000-8000-000000000002'; gedanke constant uuid := 'e8000000-0000-4000-8000-000000000005'; gespraech constant uuid := 'e8000000-0000-4000-8000-000000000006';
  erwartet constant text := 'A_bild=1; A_gesehen=2; A_zwei_zugleich=verweigert; A_falsches_Ding=verweigert; A_thema=1; A_zuordnung=3; A_ordnung=1; A_gespraech=1; '
    || 'B_gesehen=0; B_themen=0; B_zuordnung=0; B_ordnung=0; B_gespraeche=0; B_an_fremdes_Bild=verweigert; B_in_fremdes_Thema=verweigert; B_fremdes_Ding=verweigert; B_als_A=verweigert; B_aendert=0; '
    || 'C_gesehen=0; C_themen=0; S=verweigert; Anon=verweigert; A_raus=1; A_bild_weg=ja; A_thema_weg=ja; A_gespraech_bleibt=ja; ';
begin
  perform set_config('request.jwt.claims', json_build_object('sub',a,'role','authenticated')::text, true);
  execute 'set local role authenticated';
  insert into public.office_notizbuch_eintraege(id,art,inhalt,daten) values (bild,'bild','','{"pfad":"x/personal/notizbuch/1.jpg"}'); get diagnostics n = row_count; r := r || 'A_bild=' || n || '; ';
  insert into public.office_skizzen(id,eigen,titel,created_by) values (skizze,a,'Eingang',a);
  insert into public.office_notizbuch_texte(id,titel,inhalt,created_by) values (txt,'Vom Fenster','Ein Fenster.',a);
  insert into public.office_notizbuch_marken(id,text_id,stellen,zitat) values (marke,txt,'[{"a":0,"v":0,"b":3}]','Ein');
  insert into public.office_notizbuch_gesehen(ding,eintrag_id,was,titel,beschreibung) values (bild,bild,'foto','Tiefe Laibung','Ein Fenster in einer dicken Wand.');
  insert into public.office_notizbuch_gesehen(ding,skizze_id,was,titel) values (skizze,skizze,'skizze','Grundriss mit Hof');
  select count(*) into n from public.office_notizbuch_gesehen; r := r || 'A_gesehen=' || n || '; ';
  begin insert into public.office_notizbuch_gesehen(ding,eintrag_id,skizze_id) values (bild,bild,skizze); r := r || 'A_zwei_zugleich=ERLAUBT(FEHLER); '; exception when check_violation then r := r || 'A_zwei_zugleich=verweigert; '; end;
  begin insert into public.office_notizbuch_gesehen(ding,eintrag_id) values (gen_random_uuid(),bild); r := r || 'A_falsches_Ding=ERLAUBT(FEHLER); '; exception when check_violation then r := r || 'A_falsches_Ding=verweigert; '; end;
  insert into public.office_notizbuch_themen(id,name,satz,von) values (thema,'Tiefe Wände','Wo eine Wand mehr ist als ihre Dicke.','ki'); get diagnostics n = row_count; r := r || 'A_thema=' || n || '; ';
  insert into public.office_notizbuch_zuordnung(thema_id,ding,eintrag_id,von) values (thema,bild,bild,'ki'); insert into public.office_notizbuch_zuordnung(thema_id,ding,skizze_id) values (thema,skizze,skizze); insert into public.office_notizbuch_zuordnung(thema_id,ding,marke_id) values (thema,marke,marke);
  select count(*) into n from public.office_notizbuch_zuordnung; r := r || 'A_zuordnung=' || n || '; ';
  insert into public.office_notizbuch_ordnung(bis) values (now()); get diagnostics n = row_count; r := r || 'A_ordnung=' || n || '; ';
  insert into public.office_notizbuch_gespraeche(id,titel,ding,thema_id) values (gespraech,'Zum Fenster',bild,thema); get diagnostics n = row_count; r := r || 'A_gespraech=' || n || '; ';
  execute 'reset role';

  perform set_config('request.jwt.claims', json_build_object('sub',b,'role','authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_notizbuch_gesehen; r := r || 'B_gesehen=' || n || '; ';
  select count(*) into n from public.office_notizbuch_themen; r := r || 'B_themen=' || n || '; ';
  select count(*) into n from public.office_notizbuch_zuordnung; r := r || 'B_zuordnung=' || n || '; ';
  select count(*) into n from public.office_notizbuch_ordnung; r := r || 'B_ordnung=' || n || '; ';
  select count(*) into n from public.office_notizbuch_gespraeche; r := r || 'B_gespraeche=' || n || '; ';
  insert into public.office_notizbuch_themen(id,name) values (fremd,'Treppen'); insert into public.office_notizbuch_eintraege(id,art,inhalt) values (gedanke,'text','Eine Stufe.');
  begin delete from public.office_notizbuch_gesehen where ding = bild; insert into public.office_notizbuch_gesehen(ding,eintrag_id) values (bild,bild); r := r || 'B_an_fremdes_Bild=ERLAUBT(FEHLER); '; exception when insufficient_privilege or unique_violation then r := r || 'B_an_fremdes_Bild=verweigert; '; end;
  begin insert into public.office_notizbuch_zuordnung(thema_id,ding,eintrag_id) values (thema,gedanke,gedanke); r := r || 'B_in_fremdes_Thema=ERLAUBT(FEHLER); '; exception when insufficient_privilege then r := r || 'B_in_fremdes_Thema=verweigert; '; end;
  begin insert into public.office_notizbuch_zuordnung(thema_id,ding,skizze_id) values (fremd,skizze,skizze); r := r || 'B_fremdes_Ding=ERLAUBT(FEHLER); '; exception when insufficient_privilege then r := r || 'B_fremdes_Ding=verweigert; '; end;
  begin insert into public.office_notizbuch_themen(person,name) values (a,'untergeschoben'); r := r || 'B_als_A=ERLAUBT(FEHLER); '; exception when insufficient_privilege then r := r || 'B_als_A=verweigert; '; end;
  update public.office_notizbuch_themen set name = 'anders' where id = thema; get diagnostics n = row_count; r := r || 'B_aendert=' || n || '; ';
  execute 'reset role';

  perform set_config('request.jwt.claims', json_build_object('sub',c,'role','authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_notizbuch_gesehen; r := r || 'C_gesehen=' || n || '; ';
  select count(*) into n from public.office_notizbuch_themen; r := r || 'C_themen=' || n || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', '{}', true);
  execute 'set local role service_role';
  begin perform count(*) from public.office_notizbuch_gesehen; r := r || 'S=ERLAUBT(FEHLER); '; exception when insufficient_privilege then r := r || 'S=verweigert; '; end;
  execute 'reset role';
  execute 'set local role anon';
  begin perform count(*) from public.office_notizbuch_themen; r := r || 'Anon=ERLAUBT(FEHLER); '; exception when insufficient_privilege then r := r || 'Anon=verweigert; '; end;
  execute 'reset role';

  perform set_config('request.jwt.claims', json_build_object('sub',a,'role','authenticated')::text, true);
  execute 'set local role authenticated';
  update public.office_notizbuch_zuordnung set raus = true, von = 'ich' where thema_id = thema and ding = marke; get diagnostics n = row_count; r := r || 'A_raus=' || n || '; ';
  delete from public.office_notizbuch_eintraege where id = bild;
  r := r || 'A_bild_weg=' || case when not exists (select 1 from public.office_notizbuch_gesehen where ding = bild) and not exists (select 1 from public.office_notizbuch_zuordnung where ding = bild) then 'ja' else 'nein' end || '; ';
  delete from public.office_notizbuch_themen where id = thema;
  r := r || 'A_thema_weg=' || case when not exists (select 1 from public.office_notizbuch_zuordnung) and exists (select 1 from public.office_notizbuch_marken where id = marke) then 'ja' else 'nein' end || '; ';
  r := r || 'A_gespraech_bleibt=' || case when exists (select 1 from public.office_notizbuch_gespraeche where id = gespraech and ding = bild and thema_id is null) then 'ja' else 'nein' end || '; ';
  execute 'reset role';

  if r <> erwartet then raise exception E'Das Buch weicht ab:\n%\nerwartet:\n%', r, erwartet; end if;
  raise notice 'Buch: %', r;
end $test$;
rollback;
