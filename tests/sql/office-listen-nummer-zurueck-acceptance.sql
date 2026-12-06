-- Abnahme · Rückgängig in den Listen (Migration 20261207010000_office_listen_nummer_zurueck.sql), 07.12.2026.
-- Erfundene Personen und Projekte; alles läuft in einer Transaktion, die am Ende zurückgerollt wird.
-- Geprüft: eine gelöschte Zeile kommt mit ihrer Kennung und ihrer Nummer zurück; eine erfundene Nummer, eine besetzte und
-- eine, die nur ein anderes Dokument hatte, bekommen die nächste; der Verlauf behält das Löschen; wer nicht im Projekt
-- ist, kann nichts zurückholen.
-- A = Projektleitung von P, B = Team von P, C = Mitglied ohne Bezug zu P.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('a0000000-0000-4000-8000-0000000000a7','authenticated','authenticated','rz-a@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('b0000000-0000-4000-8000-0000000000b7','authenticated','authenticated','rz-b@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('c0000000-0000-4000-8000-0000000000c7','authenticated','authenticated','rz-c@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('a0000000-0000-4000-8000-0000000000a7','rz-a@example.invalid','RZ Leitung','projektleiter',true,false),
 ('b0000000-0000-4000-8000-0000000000b7','rz-b@example.invalid','RZ Team','member',true,false),
 ('c0000000-0000-4000-8000-0000000000c7','rz-c@example.invalid','RZ Fremd','member',true,false);
insert into public.office_projects(id,number,name,status,projektleiter_id,created_by) values
 ('e0000000-0000-4000-8000-0000000000f7','RZ-1','Rückgängigtest P','aktiv','a0000000-0000-4000-8000-0000000000a7','a0000000-0000-4000-8000-0000000000a7');
insert into public.office_project_members(project_id,user_id,added_by) values
 ('e0000000-0000-4000-8000-0000000000f7','b0000000-0000-4000-8000-0000000000b7','a0000000-0000-4000-8000-0000000000a7');
do $test$
declare
  r text := ''; n int; nrs text; kla uuid; fra uuid; z2 uuid; z4 uuid; d2 jsonb; zid uuid;
  erwartet constant text := 'B_nr=1,2,3; B_erfunden=4; B_zurueck=2; B_id=gleich; B_daten=gleich; B_neu_nach_loeschen=4; '
    || 'B_besetzt=5; B_anderes_dokument=1; B_geloescht=2; C_zurueck=verweigert; ';
  p_projekt constant uuid := 'e0000000-0000-4000-8000-0000000000f7';
  b_id constant uuid := 'b0000000-0000-4000-8000-0000000000b7';
begin
  perform set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-0000000000b7","role":"authenticated"}', true);
  execute 'set local role authenticated';
  insert into public.office_projektdokumente(project_id,art,owner_id) values (p_projekt,'klaerungsliste',b_id) returning id into kla;
  insert into public.office_projektdokument_zeilen(dokument_id,daten)
    select kla, x from jsonb_array_elements('[{"sachverhalt":"S1","status":"offen"},{"sachverhalt":"S2","status":"offen","ort":"Achse C"},{"sachverhalt":"S3","status":"offen"}]'::jsonb) x;
  select string_agg(nr::text, ',' order by nr) into nrs from public.office_projektdokument_zeilen where dokument_id = kla;
  r := r || 'B_nr=' || nrs || '; ';
  -- Eine Nummer, die das Dokument nie hatte, vergibt der Server selbst.
  insert into public.office_projektdokument_zeilen(dokument_id,nr,daten) values (kla,7,'{"sachverhalt":"S4","status":"offen"}') returning id, nr into z4, n;
  r := r || 'B_erfunden=' || n || '; ';
  -- Zeile 2 löschen und mit Kennung, Nummer und Inhalt zurückholen (Rückgängig).
  select id, daten into z2, d2 from public.office_projektdokument_zeilen where dokument_id = kla and nr = 2;
  delete from public.office_projektdokument_zeilen where id = z2;
  insert into public.office_projektdokument_zeilen(id,dokument_id,nr,daten) values (z2,kla,2,d2) returning id, nr into zid, n;
  r := r || 'B_zurueck=' || n || '; B_id=' || case when zid = z2 then 'gleich' else 'anders' end || '; ';
  select case when daten = d2 then 'gleich' else 'anders' end into nrs from public.office_projektdokument_zeilen where id = z2;
  r := r || 'B_daten=' || nrs || '; ';
  -- Zeile 4 löschen; eine neue Zeile bekommt die nächste Nummer (4); das Zurückholen findet die 4 besetzt und bekommt 5.
  delete from public.office_projektdokument_zeilen where id = z4;
  insert into public.office_projektdokument_zeilen(dokument_id,daten) values (kla,'{"sachverhalt":"S5","status":"offen"}') returning nr into n;
  r := r || 'B_neu_nach_loeschen=' || n || '; ';
  insert into public.office_projektdokument_zeilen(id,dokument_id,nr,daten) values (z4,kla,4,'{"sachverhalt":"S4","status":"offen"}') returning nr into n;
  r := r || 'B_besetzt=' || n || '; ';
  -- Die 2 wurde in der Klärungsliste gelöscht, nicht in der Fragenliste: dort die nächste.
  insert into public.office_projektdokumente(project_id,art,owner_id) values (p_projekt,'fragenliste',b_id) returning id into fra;
  insert into public.office_projektdokument_zeilen(dokument_id,nr,daten) values (fra,2,'{"frage":"F1","status":"offen"}') returning nr into n;
  r := r || 'B_anderes_dokument=' || n || '; ';
  select count(*) into n from public.office_projektdokument_aenderungen where dokument_id = kla and vorgang = 'geloescht';
  r := r || 'B_geloescht=' || n || '; ';
  -- Für C bleibt die Zeile gelöscht.
  delete from public.office_projektdokument_zeilen where id = z2;
  execute 'reset role';

  perform set_config('request.jwt.claims', '{"sub":"c0000000-0000-4000-8000-0000000000c7","role":"authenticated"}', true);
  execute 'set local role authenticated';
  begin
    insert into public.office_projektdokument_zeilen(id,dokument_id,nr,daten) values (z2,kla,2,d2);
    r := r || 'C_zurueck=ERLAUBT(FEHLER); ';
  exception when others then r := r || 'C_zurueck=verweigert; ';
  end;
  execute 'reset role';
  if r <> erwartet then
    raise exception 'Rückgängig in den Listen weicht ab. Erwartet: % Erhalten: %', erwartet, r;
  end if;
  raise notice 'Rückgängig in den Listen: %', r;
end $test$;
rollback;

do $test$
begin
  if exists(select 1 from public.office_projects where id = 'e0000000-0000-4000-8000-0000000000f7') then
    raise exception 'Testdaten des Rückgängig-Tests sind nach dem Zurückrollen geblieben';
  end if;
end $test$;
