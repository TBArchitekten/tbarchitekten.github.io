-- Abnahme · Assistent in den Listen (Migration 20261207100000_office_listen_assistent.sql), 07.12.2026.
-- Erfundene Personen und Projekte; alles läuft in einer Transaktion, die am Ende zurückgerollt wird.
-- Geprüft: wer die Liste sehen darf, schreibt und liest das eigene Gespräch; niemand liest das Gespräch anderer, auch
-- kein Admin; wer nicht im Projekt ist, schreibt nichts; niemand schreibt im Namen anderer; unbekannte Arten scheitern;
-- ohne Anmeldung gibt es keinen Zugriff.
-- A = Projektleitung von P, B = Team von P, C = Mitglied ohne Bezug zu P, D = Admin.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('a0000000-0000-4000-8000-0000000000a8','authenticated','authenticated','la-a@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('b0000000-0000-4000-8000-0000000000b8','authenticated','authenticated','la-b@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('c0000000-0000-4000-8000-0000000000c8','authenticated','authenticated','la-c@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('d0000000-0000-4000-8000-0000000000d8','authenticated','authenticated','la-d@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('a0000000-0000-4000-8000-0000000000a8','la-a@example.invalid','LA Leitung','projektleiter',true,false),
 ('b0000000-0000-4000-8000-0000000000b8','la-b@example.invalid','LA Team','member',true,false),
 ('c0000000-0000-4000-8000-0000000000c8','la-c@example.invalid','LA Fremd','member',true,false),
 ('d0000000-0000-4000-8000-0000000000d8','la-d@example.invalid','LA Admin','admin',true,false);
insert into public.office_projects(id,number,name,status,projektleiter_id,created_by) values
 ('e0000000-0000-4000-8000-0000000000f8','LA-1','Listenassistent P','aktiv','a0000000-0000-4000-8000-0000000000a8','a0000000-0000-4000-8000-0000000000a8');
insert into public.office_project_members(project_id,user_id,added_by) values
 ('e0000000-0000-4000-8000-0000000000f8','b0000000-0000-4000-8000-0000000000b8','a0000000-0000-4000-8000-0000000000a8');

do $test$
declare
  r text := ''; n int;
  erwartet constant text := 'A_schreibt=ok; B_schreibt=ok; A_liest=1; B_liest=1; B_liest_A=0; C_schreibt=verweigert; C_liest=0; '
    || 'D_liest=0; D_schreibt=ok; B_fuer_A=verweigert; B_art=verweigert; B_leer=verweigert; anon=verweigert; ';
  kla constant uuid := 'e1000000-0000-4000-8000-0000000000f8';
  a_id constant uuid := 'a0000000-0000-4000-8000-0000000000a8';
begin
  -- A, die Projektleitung: schreibt und liest das eigene Gespräch.
  perform set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-0000000000a8","role":"authenticated"}', true);
  execute 'set local role authenticated';
  insert into public.office_projektdokumente(id,project_id,art,owner_id) values (kla,'e0000000-0000-4000-8000-0000000000f8','klaerungsliste',a_id);
  insert into public.office_projektdokument_dialogue_messages(dokument_id,role,body,event_kind) values (kla,'user','Welche Klärungen sind überfällig?','question');
  r := r || 'A_schreibt=ok; ';
  execute 'reset role';
  -- B, das Team: schreibt, liest nur das eigene.
  perform set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-0000000000b8","role":"authenticated"}', true);
  execute 'set local role authenticated';
  insert into public.office_projektdokument_dialogue_messages(dokument_id,role,body,event_kind,event_data)
    values (kla,'assistant','Zwei Klärungen sind überfällig.','answer','{"hinweise":[]}');
  r := r || 'B_schreibt=ok; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-0000000000a8","role":"authenticated"}', true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_projektdokument_dialogue_messages;
  r := r || 'A_liest=' || n || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-0000000000b8","role":"authenticated"}', true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_projektdokument_dialogue_messages;
  r := r || 'B_liest=' || n || '; ';
  select count(*) into n from public.office_projektdokument_dialogue_messages where user_id = a_id;
  r := r || 'B_liest_A=' || n || '; ';
  execute 'reset role';
  -- C ist nicht im Projekt: weder schreiben noch lesen.
  perform set_config('request.jwt.claims', '{"sub":"c0000000-0000-4000-8000-0000000000c8","role":"authenticated"}', true);
  execute 'set local role authenticated';
  begin
    insert into public.office_projektdokument_dialogue_messages(dokument_id,role,body) values (kla,'user','Hallo');
    r := r || 'C_schreibt=ERLAUBT(FEHLER); ';
  exception when others then r := r || 'C_schreibt=verweigert; ';
  end;
  select count(*) into n from public.office_projektdokument_dialogue_messages;
  r := r || 'C_liest=' || n || '; ';
  execute 'reset role';
  -- D, Admin: sieht die Liste, aber nicht das Gespräch anderer; das eigene geht.
  perform set_config('request.jwt.claims', '{"sub":"d0000000-0000-4000-8000-0000000000d8","role":"authenticated"}', true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_projektdokument_dialogue_messages;
  r := r || 'D_liest=' || n || '; ';
  insert into public.office_projektdokument_dialogue_messages(dokument_id,role,body) values (kla,'user','Kurzer Überblick bitte.');
  r := r || 'D_schreibt=ok; ';
  execute 'reset role';
  -- B schreibt nicht im Namen von A; keine unbekannte Art; keine leere Nachricht.
  perform set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-0000000000b8","role":"authenticated"}', true);
  execute 'set local role authenticated';
  begin
    insert into public.office_projektdokument_dialogue_messages(dokument_id,user_id,role,body) values (kla,a_id,'user','Im Namen von A');
    r := r || 'B_fuer_A=ERLAUBT(FEHLER); ';
  exception when others then r := r || 'B_fuer_A=verweigert; ';
  end;
  begin
    insert into public.office_projektdokument_dialogue_messages(dokument_id,role,body,event_kind) values (kla,'user','Text','befehl');
    r := r || 'B_art=ERLAUBT(FEHLER); ';
  exception when others then r := r || 'B_art=verweigert; ';
  end;
  begin
    insert into public.office_projektdokument_dialogue_messages(dokument_id,role,body) values (kla,'user','');
    r := r || 'B_leer=ERLAUBT(FEHLER); ';
  exception when others then r := r || 'B_leer=verweigert; ';
  end;
  execute 'reset role';
  -- Ohne Anmeldung: kein Zugriff.
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';
  begin
    select count(*) into n from public.office_projektdokument_dialogue_messages;
    r := r || 'anon=ERLAUBT(FEHLER); ';
  exception when others then r := r || 'anon=verweigert; ';
  end;
  execute 'reset role';
  if r <> erwartet then
    raise exception 'Assistent in den Listen weicht ab. Erwartet: % Erhalten: %', erwartet, r;
  end if;
  raise notice 'Assistent in den Listen: %', r;
end $test$;
rollback;

do $test$
begin
  if exists(select 1 from public.office_projects where id = 'e0000000-0000-4000-8000-0000000000f8') then
    raise exception 'Testdaten des Listen-Assistenten sind nach dem Zurückrollen geblieben';
  end if;
end $test$;
