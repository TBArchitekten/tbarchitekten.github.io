-- Abnahme · Notizbuch, «Lesen» (Migrationen 20270102130000_office_notizbuch_lesen.sql und 20270102140000_office_notizbuch_sprachen.sql).
-- Erfundene Personen; alles läuft in einer Transaktion, die am Ende zurückgerollt wird. A = Mitglied, B = Kollegin, C = Admin, D = kein Office-Mitglied, S = der Dienst.
-- Geprüft wird: Einen Text des Büros lesen alle, ändern die Person, die ihn anlegte, und ein Admin; ein eigener bleibt eigen. Markierungen, Stand, Buch und Gespräche
-- sieht nur die Person selbst, auch kein Admin und nicht der Dienst; zeigen kann sie nur selbst, und nur in einem Text des Büros.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('a9000000-0000-4000-8000-00000000000a','authenticated','authenticated','nb-a@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('b9000000-0000-4000-8000-00000000000b','authenticated','authenticated','nb-b@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('c9000000-0000-4000-8000-00000000000c','authenticated','authenticated','nb-c@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('d9000000-0000-4000-8000-00000000000d','authenticated','authenticated','nb-d@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('a9000000-0000-4000-8000-00000000000a','nb-a@example.invalid','NB Mitglied','member',true,false),
 ('b9000000-0000-4000-8000-00000000000b','nb-b@example.invalid','NB Kollegin','member',true,false),
 ('c9000000-0000-4000-8000-00000000000c','nb-c@example.invalid','NB Admin','admin',true,false);

do $test$
declare
  r text := ''; n int; v text; g constant uuid := 'f9000000-0000-4000-8000-0000000000f9';
  a constant uuid := 'a9000000-0000-4000-8000-00000000000a'; b constant uuid := 'b9000000-0000-4000-8000-00000000000b'; c constant uuid := 'c9000000-0000-4000-8000-00000000000c'; d constant uuid := 'd9000000-0000-4000-8000-00000000000d';
  buero constant uuid := 'e9000000-0000-4000-8000-000000000001'; mein constant uuid := 'e9000000-0000-4000-8000-000000000002';
  m1 constant uuid := '19000000-0000-4000-8000-000000000001'; m2 constant uuid := '19000000-0000-4000-8000-000000000002'; m3 constant uuid := '19000000-0000-4000-8000-000000000003';
  erwartet constant text := 'A_anlegen=2; woerter=7; A_fuer_andere=verweigert; A_marken=2; A_falsch=verweigert; A_stand=1; A_gedanke=1; A_gespraech=2; A_doppelt=1; A_sagt_um=verweigert; '
    || 'B_texte=1; B_marken=1; B_kommentar=geteilt; B_eigener_Text=0; B_stand=0; B_buch=0; B_gespraeche=0; B_nachrichten=0; B_aendert_text=0; B_loescht_text=0; B_marke_fremd=0; B_unterschieben=verweigert; B_als_A=verweigert; B_mitreden=verweigert; '
    || 'C_marken=1; C_stand=0; C_buch=0; C_gespraeche=0; C_text=1; D_texte=0; D_anlegen=verweigert; S_texte=ja; S_marken=verweigert; S_buch=verweigert; S_nachrichten=verweigert; Anon=verweigert; '
    || 'A_gibt_frei=1; A_zurueck=verweigert; A_person_bleibt=ja; B_sieht_jetzt=2; A_loescht_buero=0; App=verweigert; ';
begin
  perform set_config('request.jwt.claims', json_build_object('sub',a,'role','authenticated')::text, true);
  execute 'set local role authenticated';
  insert into public.office_notizbuch_texte(id,titel,autor,art,inhalt,created_by) values (buero,'Vom Fenster','Anna Ort','original',E'Ein Fenster ist\n\nkein Loch im Haus.',a);
  insert into public.office_notizbuch_texte(id,eigen,titel,inhalt,created_by) values (mein,a,'Mein Aufsatz','Nur für mich.',a);
  select count(*) into n from public.office_notizbuch_texte where id in (buero,mein); r := r || 'A_anlegen=' || n || '; ';
  r := r || 'woerter=' || (select woerter from public.office_notizbuch_texte where id = buero) || '; ';
  begin insert into public.office_notizbuch_texte(eigen,titel,inhalt,created_by) values (b,'Fremd','x',a); r := r || 'A_fuer_andere=ERLAUBT(FEHLER); '; exception when insufficient_privilege then r := r || 'A_fuer_andere=verweigert; '; end;
  insert into public.office_notizbuch_marken(id,text_id,stellen,zitat,kommentar) values (m1,buero,'[{"a":0,"v":0,"b":11}]','Ein Fenster','nur für mich'), (m3,mein,'[{"a":0,"v":0,"b":3}]','Nur','');
  get diagnostics n = row_count; r := r || 'A_marken=' || n || '; ';
  begin insert into public.office_notizbuch_marken(id,text_id,stellen,zitat) values (gen_random_uuid(),buero,'{"a":0}','x'); r := r || 'A_falsch=ERLAUBT(FEHLER); '; exception when check_violation then r := r || 'A_falsch=verweigert; '; end;
  insert into public.office_notizbuch_marken(id,text_id,stellen,zitat,kommentar,geteilt) values (m2,buero,'[{"a":1,"v":0,"b":9}]','kein Loch','geteilt',true);
  update public.office_notizbuch_marken set geteilt = true where id = m3; -- in einem eigenen Text zeigt «geteilt» nichts
  insert into public.office_notizbuch_stand(text_id,absatz,anteil) values (buero,1,.5); get diagnostics n = row_count; r := r || 'A_stand=' || n || '; ';
  insert into public.office_notizbuch_eintraege(id,art,inhalt) values (gen_random_uuid(),'text','Die Tür als Raum.'); get diagnostics n = row_count; r := r || 'A_gedanke=' || n || '; ';
  insert into public.office_notizbuch_gespraeche(id,text_id,titel) values (g,buero,'Zum Fenster');
  insert into public.office_notizbuch_nachrichten(gespraech_id,kennung,wer,inhalt) values (g,m1,'ich','Was meint sie?'), (g,m1,'sofia','Den Ort.');
  get diagnostics n = row_count; r := r || 'A_gespraech=' || n || '; ';
  insert into public.office_notizbuch_nachrichten(gespraech_id,kennung,wer,inhalt) values (g,m1,'ich','Was meint sie?') on conflict (gespraech_id,kennung,wer) do nothing;
  r := r || 'A_doppelt=' || (select count(*) from public.office_notizbuch_nachrichten where gespraech_id = g and wer = 'ich') || '; ';
  begin update public.office_notizbuch_nachrichten set inhalt = 'anders' where gespraech_id = g; r := r || 'A_sagt_um=ERLAUBT(FEHLER); '; exception when insufficient_privilege then r := r || 'A_sagt_um=verweigert; '; end;
  execute 'reset role';

  perform set_config('request.jwt.claims', json_build_object('sub',b,'role','authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_notizbuch_texte where id in (buero,mein); r := r || 'B_texte=' || n || '; ';
  select count(*), max(kommentar) into n, v from public.office_notizbuch_marken where text_id in (buero,mein); r := r || 'B_marken=' || n || '; B_kommentar=' || coalesce(v,'') || '; ';
  select count(*) into n from public.office_notizbuch_marken where text_id = mein; r := r || 'B_eigener_Text=' || n || '; ';
  select count(*) into n from public.office_notizbuch_stand where person = a; r := r || 'B_stand=' || n || '; ';
  select count(*) into n from public.office_notizbuch_eintraege where person = a; r := r || 'B_buch=' || n || '; ';
  select count(*) into n from public.office_notizbuch_gespraeche where person = a; r := r || 'B_gespraeche=' || n || '; ';
  select count(*) into n from public.office_notizbuch_nachrichten where person = a; r := r || 'B_nachrichten=' || n || '; ';
  update public.office_notizbuch_texte set titel = 'anders' where id = buero; get diagnostics n = row_count; r := r || 'B_aendert_text=' || n || '; ';
  delete from public.office_notizbuch_texte where id = buero; get diagnostics n = row_count; r := r || 'B_loescht_text=' || n || '; ';
  update public.office_notizbuch_marken set kommentar = 'x' where id = m2; get diagnostics n = row_count; r := r || 'B_marke_fremd=' || n || '; ';
  begin insert into public.office_notizbuch_marken(id,text_id,stellen,zitat) values (gen_random_uuid(),mein,'[{"a":0,"v":0,"b":3}]','Nur'); r := r || 'B_unterschieben=ERLAUBT(FEHLER); '; exception when insufficient_privilege then r := r || 'B_unterschieben=verweigert; '; end;
  begin insert into public.office_notizbuch_eintraege(id,person,art,inhalt) values (gen_random_uuid(),a,'text','untergeschoben'); r := r || 'B_als_A=ERLAUBT(FEHLER); '; exception when insufficient_privilege then r := r || 'B_als_A=verweigert; '; end;
  begin insert into public.office_notizbuch_nachrichten(gespraech_id,kennung,wer,inhalt) values (g,m2,'ich','ich auch'); r := r || 'B_mitreden=ERLAUBT(FEHLER); '; exception when insufficient_privilege then r := r || 'B_mitreden=verweigert; '; end;
  execute 'reset role';

  perform set_config('request.jwt.claims', json_build_object('sub',c,'role','authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_notizbuch_marken where person = a; r := r || 'C_marken=' || n || '; ';
  select count(*) into n from public.office_notizbuch_stand where person = a; r := r || 'C_stand=' || n || '; ';
  select count(*) into n from public.office_notizbuch_eintraege where person = a; r := r || 'C_buch=' || n || '; ';
  select count(*) into n from public.office_notizbuch_gespraeche where person = a; r := r || 'C_gespraeche=' || n || '; ';
  update public.office_notizbuch_texte set kurz = 'Über das Fenster' where id = buero; get diagnostics n = row_count; r := r || 'C_text=' || n || '; ';
  execute 'reset role';

  perform set_config('request.jwt.claims', json_build_object('sub',d,'role','authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_notizbuch_texte; r := r || 'D_texte=' || n || '; ';
  begin insert into public.office_notizbuch_texte(titel,inhalt,created_by) values ('D','x',d); r := r || 'D_anlegen=ERLAUBT(FEHLER); '; exception when insufficient_privilege then r := r || 'D_anlegen=verweigert; '; end;
  execute 'reset role';

  perform set_config('request.jwt.claims', '{}', true);
  execute 'set local role service_role';
  r := r || 'S_texte=' || case when (select count(*) from public.office_notizbuch_texte where id = buero) = 1 then 'ja' else 'nein' end || '; ';
  begin perform count(*) from public.office_notizbuch_marken; r := r || 'S_marken=ERLAUBT(FEHLER); '; exception when insufficient_privilege then r := r || 'S_marken=verweigert; '; end;
  begin perform count(*) from public.office_notizbuch_eintraege; r := r || 'S_buch=ERLAUBT(FEHLER); '; exception when insufficient_privilege then r := r || 'S_buch=verweigert; '; end;
  begin perform count(*) from public.office_notizbuch_nachrichten; r := r || 'S_nachrichten=ERLAUBT(FEHLER); '; exception when insufficient_privilege then r := r || 'S_nachrichten=verweigert; '; end;
  execute 'reset role';
  execute 'set local role anon';
  begin perform count(*) from public.office_notizbuch_texte; r := r || 'Anon=ERLAUBT(FEHLER); '; exception when insufficient_privilege then r := r || 'Anon=verweigert; '; end;
  execute 'reset role';

  perform set_config('request.jwt.claims', json_build_object('sub',a,'role','authenticated')::text, true);
  execute 'set local role authenticated';
  update public.office_notizbuch_texte set eigen = null where id = mein; get diagnostics n = row_count; r := r || 'A_gibt_frei=' || n || '; ';
  begin update public.office_notizbuch_texte set eigen = a where id = mein; r := r || 'A_zurueck=ERLAUBT(FEHLER); '; exception when check_violation then r := r || 'A_zurueck=verweigert; '; end;
  update public.office_notizbuch_marken set kommentar = 'neu', created_at = now() - interval '9 years' where id = m1;
  r := r || 'A_person_bleibt=' || case when (select created_at > now() - interval '1 day' and person = a from public.office_notizbuch_marken where id = m1) then 'ja' else 'nein' end || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub',b,'role','authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_notizbuch_marken where person = a; r := r || 'B_sieht_jetzt=' || n || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub',a,'role','authenticated')::text, true);
  execute 'set local role authenticated';
  delete from public.office_notizbuch_texte where id = buero; get diagnostics n = row_count; r := r || 'A_loescht_buero=' || n || '; ';
  execute 'reset role';
  -- Eine verbundene App mit eigenem Token liest die Markierungen nicht an ihrem Konnektor vorbei.
  perform set_config('request.jwt.claims', json_build_object('sub',a,'role','authenticated','client_id','fremde-app')::text, true);
  execute 'set local role authenticated';
  r := r || 'App=' || case when (select count(*) from public.office_notizbuch_marken) = 0 and (select count(*) from public.office_notizbuch_eintraege) = 0 then 'verweigert' else 'ERLAUBT(FEHLER)' end || '; ';
  execute 'reset role';

  if r <> erwartet then raise exception E'Notizbuch weicht ab:\n%\nerwartet:\n%', r, erwartet; end if;
  raise notice 'Notizbuch: %', r;
end $test$;
-- Fassungen in anderen Sprachen: Wer den Text liest, liest sie; ändern nur, wer sie anlegte, wem der Text gehört, und im Büro ein Admin.
do $test$
declare
  r text := ''; n int;
  a constant uuid := 'a9000000-0000-4000-8000-00000000000a'; b constant uuid := 'b9000000-0000-4000-8000-00000000000b'; c constant uuid := 'c9000000-0000-4000-8000-00000000000c'; d constant uuid := 'd9000000-0000-4000-8000-00000000000d';
  buero constant uuid := 'e9000000-0000-4000-8000-000000000011'; mein constant uuid := 'e9000000-0000-4000-8000-000000000012'; wird constant uuid := 'e9000000-0000-4000-8000-000000000013';
  erwartet constant text := 'A_fassungen=2; A_eigene_Sprache=verweigert; A_Sprache_falsch=verweigert; A_zu=ja; A_marke=1; A_marke_falsch=verweigert; A_entsteht=1; '
    || 'B_liest=1; B_eigener_Text=0; B_uebersetzt=1; B_fuer_andere=verweigert; B_heimlich=verweigert; B_zu_entstehendem=verweigert; B_aendert=0; B_entfernt=0; '
    || 'A_aendert_von_B=1; A_bleibt_von_B=ja; C_aendert=1; C_eigener_Text=0; D_liest=0; S=verweigert; Anon=verweigert; A_veraltet=ja; A_wieder_neu=ja; weg=0; ';
begin
  perform set_config('request.jwt.claims', json_build_object('sub',a,'role','authenticated')::text, true);
  execute 'set local role authenticated';
  insert into public.office_notizbuch_texte(id,titel,art,inhalt,created_by) values (buero,'Vom Fenster','original',E'Ein Fenster.\n\nNoch eines.',a);
  insert into public.office_notizbuch_texte(id,eigen,titel,inhalt,created_by) values (mein,a,'Mein Aufsatz','Nur für mich.',a);
  insert into public.office_notizbuch_fassungen(text_id,sprache,titel,inhalt,created_by) values (buero,'es','De la ventana',E'Una ventana.\n\nOtra más.',a), (mein,'es','Mi ensayo','Solo para mí.',a);
  get diagnostics n = row_count; r := r || 'A_fassungen=' || n || '; ';
  begin insert into public.office_notizbuch_fassungen(text_id,sprache,titel,inhalt,created_by) values (buero,'de','Vom Fenster','x',a); r := r || 'A_eigene_Sprache=ERLAUBT(FEHLER); '; exception when check_violation then r := r || 'A_eigene_Sprache=verweigert; '; end;
  begin insert into public.office_notizbuch_fassungen(text_id,sprache,titel,inhalt,created_by) values (buero,'Spanisch','x','x',a); r := r || 'A_Sprache_falsch=ERLAUBT(FEHLER); '; exception when check_violation then r := r || 'A_Sprache_falsch=verweigert; '; end;
  r := r || 'A_zu=' || case when (select f.zu = t.inhalt_md5 and f.zu <> '' from public.office_notizbuch_fassungen f join public.office_notizbuch_texte t on t.id = f.text_id where f.text_id = buero and f.sprache = 'es') then 'ja' else 'nein' end || '; ';
  insert into public.office_notizbuch_marken(id,text_id,stellen,zitat,sprache) values (gen_random_uuid(),buero,'[{"a":1,"v":0,"b":4}]','Otra','es'); get diagnostics n = row_count; r := r || 'A_marke=' || n || '; ';
  begin insert into public.office_notizbuch_marken(id,text_id,stellen,zitat,sprache) values (gen_random_uuid(),buero,'[{"a":1,"v":0,"b":4}]','Otra','ES'); r := r || 'A_marke_falsch=ERLAUBT(FEHLER); '; exception when check_violation then r := r || 'A_marke_falsch=verweigert; '; end;
  insert into public.office_notizbuch_texte(id,titel,art,inhalt,ki,entsteht,created_by) values (wird,'Über Türen','einfuehrung','Wunsch: Türen',true,'{"seit":"2027-01-02T10:00:00Z"}',a); get diagnostics n = row_count; r := r || 'A_entsteht=' || n || '; ';
  execute 'reset role';

  perform set_config('request.jwt.claims', json_build_object('sub',b,'role','authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_notizbuch_fassungen where text_id in (buero,mein); r := r || 'B_liest=' || n || '; ';
  select count(*) into n from public.office_notizbuch_fassungen where text_id = mein; r := r || 'B_eigener_Text=' || n || '; ';
  insert into public.office_notizbuch_fassungen(text_id,sprache,titel,inhalt,created_by) values (buero,'en','On the Window',E'A window.\n\nAnother.',b); get diagnostics n = row_count; r := r || 'B_uebersetzt=' || n || '; ';
  begin insert into public.office_notizbuch_fassungen(text_id,sprache,titel,inhalt,created_by) values (buero,'it','Della finestra','x',a); r := r || 'B_fuer_andere=ERLAUBT(FEHLER); '; exception when insufficient_privilege then r := r || 'B_fuer_andere=verweigert; '; end;
  begin insert into public.office_notizbuch_fassungen(text_id,sprache,titel,inhalt,created_by) values (mein,'en','x','x',b); r := r || 'B_heimlich=ERLAUBT(FEHLER); '; exception when insufficient_privilege then r := r || 'B_heimlich=verweigert; '; end;
  begin insert into public.office_notizbuch_fassungen(text_id,sprache,titel,inhalt,created_by) values (wird,'en','x','x',b); r := r || 'B_zu_entstehendem=ERLAUBT(FEHLER); '; exception when insufficient_privilege then r := r || 'B_zu_entstehendem=verweigert; '; end;
  update public.office_notizbuch_fassungen set titel = 'anders' where text_id = buero and sprache = 'es'; get diagnostics n = row_count; r := r || 'B_aendert=' || n || '; ';
  delete from public.office_notizbuch_fassungen where text_id = buero and sprache = 'es'; get diagnostics n = row_count; r := r || 'B_entfernt=' || n || '; ';
  execute 'reset role';

  perform set_config('request.jwt.claims', json_build_object('sub',a,'role','authenticated')::text, true);
  execute 'set local role authenticated';
  update public.office_notizbuch_fassungen set titel = 'Of the Window' where text_id = buero and sprache = 'en'; get diagnostics n = row_count; r := r || 'A_aendert_von_B=' || n || '; ';
  r := r || 'A_bleibt_von_B=' || case when (select created_by = b from public.office_notizbuch_fassungen where text_id = buero and sprache = 'en') then 'ja' else 'nein' end || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub',c,'role','authenticated')::text, true);
  execute 'set local role authenticated';
  update public.office_notizbuch_fassungen set kurz = 'Sobre la ventana' where text_id = buero and sprache = 'es'; get diagnostics n = row_count; r := r || 'C_aendert=' || n || '; ';
  select count(*) into n from public.office_notizbuch_fassungen where text_id = mein; r := r || 'C_eigener_Text=' || n || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub',d,'role','authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_notizbuch_fassungen; r := r || 'D_liest=' || n || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', '{}', true);
  execute 'set local role service_role';
  begin perform count(*) from public.office_notizbuch_fassungen; r := r || 'S=ERLAUBT(FEHLER); '; exception when insufficient_privilege then r := r || 'S=verweigert; '; end;
  execute 'reset role';
  execute 'set local role anon';
  begin perform count(*) from public.office_notizbuch_fassungen; r := r || 'Anon=ERLAUBT(FEHLER); '; exception when insufficient_privilege then r := r || 'Anon=verweigert; '; end;
  execute 'reset role';

  -- Ändert sich der Text, gehört die Fassung zum alten Stand, bis jemand sie neu schreibt.
  perform set_config('request.jwt.claims', json_build_object('sub',a,'role','authenticated')::text, true);
  execute 'set local role authenticated';
  update public.office_notizbuch_texte set inhalt = E'Ein Fenster.\n\nUnd noch eines.' where id = buero;
  update public.office_notizbuch_fassungen set kurz = 'nur die Zeile darüber' where text_id = buero and sprache = 'es';
  r := r || 'A_veraltet=' || case when (select f.zu <> t.inhalt_md5 from public.office_notizbuch_fassungen f join public.office_notizbuch_texte t on t.id = f.text_id where f.text_id = buero and f.sprache = 'es') then 'ja' else 'nein' end || '; ';
  update public.office_notizbuch_fassungen set inhalt = E'Una ventana.\n\nY otra más.' where text_id = buero and sprache = 'es';
  r := r || 'A_wieder_neu=' || case when (select f.zu = t.inhalt_md5 from public.office_notizbuch_fassungen f join public.office_notizbuch_texte t on t.id = f.text_id where f.text_id = buero and f.sprache = 'es') then 'ja' else 'nein' end || '; ';
  delete from public.office_notizbuch_texte where id = mein;
  execute 'reset role';
  select count(*) into n from public.office_notizbuch_fassungen where text_id = mein; r := r || 'weg=' || n || '; ';

  if r <> erwartet then raise exception E'Fassungen weichen ab:\n%\nerwartet:\n%', r, erwartet; end if;
  raise notice 'Fassungen: %', r;
end $test$;
rollback;
