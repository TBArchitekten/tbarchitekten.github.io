-- Abnahme RLS · Dateien in Direktnachrichten (Migration office_chat_dateien_direkt), 01.12.2026.
-- Erfundene Personen und Projekte; alles läuft in einer Transaktion, die am Ende zurückgerollt wird.
-- A leitet Projekt P, B und C sind im Team; A und B haben eine Direktnachricht, C nimmt nicht teil.
-- Geprüft: der Speicher ist privat; hochladen nur in den eigenen Ordner eines Direktchats, an dem man teilnimmt (nicht
-- in fremde Ordner, nicht in den Projekt-Chat, nicht tiefer verschachtelt); lesen nur die Teilnehmenden; senden nimmt
-- in der Direktnachricht nur eigene Dateien, die wirklich im Speicher liegen; im Projekt-Chat weiter nur Desktop-Dateien.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('fa100000-0000-4000-8000-00000000000a','authenticated','authenticated','cd-a@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('fa100000-0000-4000-8000-00000000000b','authenticated','authenticated','cd-b@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('fa100000-0000-4000-8000-00000000000c','authenticated','authenticated','cd-c@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('fa100000-0000-4000-8000-00000000000a','cd-a@example.invalid','Datei A','member',true,false),
 ('fa100000-0000-4000-8000-00000000000b','cd-b@example.invalid','Datei B','member',true,false),
 ('fa100000-0000-4000-8000-00000000000c','cd-c@example.invalid','Datei C','member',true,false);
insert into public.office_projects(id,number,name,status,projektleiter_id) values
 ('fa100000-0000-4000-8000-0000000000e1','9911','Dateihaus','aktiv','fa100000-0000-4000-8000-00000000000a');
insert into public.office_project_members(project_id,user_id,added_by) values
 ('fa100000-0000-4000-8000-0000000000e1','fa100000-0000-4000-8000-00000000000a','fa100000-0000-4000-8000-00000000000a'),
 ('fa100000-0000-4000-8000-0000000000e1','fa100000-0000-4000-8000-00000000000b','fa100000-0000-4000-8000-00000000000a'),
 ('fa100000-0000-4000-8000-0000000000e1','fa100000-0000-4000-8000-00000000000c','fa100000-0000-4000-8000-00000000000a');

do $test$
declare
  r text := ''; n integer; chat uuid; dm uuid; row public.office_chat_nachrichten;
  a constant text := 'fa100000-0000-4000-8000-00000000000a';
  b constant text := 'fa100000-0000-4000-8000-00000000000b';
  c constant text := 'fa100000-0000-4000-8000-00000000000c';
  p constant uuid := 'fa100000-0000-4000-8000-0000000000e1';
  sub constant text := '{"sub":"%s","role":"authenticated"}';
  erwartet constant text := 'bucket=privat; A_hochladen=ok; A_fremder_ordner=verweigert; A_projekt_chat=verweigert; A_tiefer=verweigert; '
    || 'A_kein_chat=verweigert; C_hochladen=verweigert; B_sieht=1; C_sieht=0; A_sendet=Plan EG.pdf|ja; ohne_datei=nein; '
    || 'B_fremde_datei=nein; projekt_pfad=nein; anon_sieht=0; ';
begin
  select case when public then 'oeffentlich' else 'privat' end into r from storage.buckets where id = 'office-chat-dateien';
  r := 'bucket=' || coalesce(r, 'fehlt') || '; ';
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', format(sub, a), true);
  chat := public.office_chat_projekt_einrichten(p);
  dm := public.office_chat_direkt(array[b::uuid]);
  -- A in den eigenen Ordner der Direktnachricht: ja.
  insert into storage.objects(bucket_id,name) values ('office-chat-dateien', dm || '/' || a || '/plan-eg.pdf');
  r := r || 'A_hochladen=ok; ';
  begin insert into storage.objects(bucket_id,name) values ('office-chat-dateien', dm || '/' || b || '/von-a.pdf'); r := r || 'A_fremder_ordner=ERLAUBT(FEHLER); ';
  exception when others then r := r || 'A_fremder_ordner=verweigert; '; end;
  begin insert into storage.objects(bucket_id,name) values ('office-chat-dateien', chat || '/' || a || '/x.pdf'); r := r || 'A_projekt_chat=ERLAUBT(FEHLER); ';
  exception when others then r := r || 'A_projekt_chat=verweigert; '; end;
  begin insert into storage.objects(bucket_id,name) values ('office-chat-dateien', dm || '/' || a || '/tiefer/x.pdf'); r := r || 'A_tiefer=ERLAUBT(FEHLER); ';
  exception when others then r := r || 'A_tiefer=verweigert; '; end;
  begin insert into storage.objects(bucket_id,name) values ('office-chat-dateien', gen_random_uuid() || '/' || a || '/x.pdf'); r := r || 'A_kein_chat=ERLAUBT(FEHLER); ';
  exception when others then r := r || 'A_kein_chat=verweigert; '; end;
  -- C nimmt an der Direktnachricht nicht teil.
  perform set_config('request.jwt.claims', format(sub, c), true);
  begin insert into storage.objects(bucket_id,name) values ('office-chat-dateien', dm || '/' || c || '/x.pdf'); r := r || 'C_hochladen=ERLAUBT(FEHLER); ';
  exception when others then r := r || 'C_hochladen=verweigert; '; end;
  -- Lesen: B ja, C nein.
  perform set_config('request.jwt.claims', format(sub, b), true);
  select count(*) into n from storage.objects where bucket_id = 'office-chat-dateien'; r := r || 'B_sieht=' || n || '; ';
  perform set_config('request.jwt.claims', format(sub, c), true);
  select count(*) into n from storage.objects where bucket_id = 'office-chat-dateien'; r := r || 'C_sieht=' || n || '; ';
  -- Senden: A mit der eigenen Datei und einem eigenen Namen.
  perform set_config('request.jwt.claims', format(sub, a), true);
  row := public.office_chat_senden(dm, 'Der Plan', null, '{}', jsonb_build_array(jsonb_build_object('pfad', dm || '/' || a || '/plan-eg.pdf', 'name', 'Plan EG.pdf')));
  r := r || 'A_sendet=' || (row.dateien->0->>'name') || '|' || case when row.dateien->0->>'pfad' = dm || '/' || a || '/plan-eg.pdf' then 'ja' else 'nein' end || '; ';
  begin perform public.office_chat_senden(dm, 'fehlt', null, '{}', jsonb_build_array(jsonb_build_object('pfad', dm || '/' || a || '/gibt-es-nicht.pdf'))); r := r || 'ohne_datei=ja; ';
  exception when others then r := r || 'ohne_datei=nein; '; end;
  perform set_config('request.jwt.claims', format(sub, b), true);
  begin perform public.office_chat_senden(dm, 'fremd', null, '{}', jsonb_build_array(jsonb_build_object('pfad', dm || '/' || a || '/plan-eg.pdf'))); r := r || 'B_fremde_datei=ja; ';
  exception when others then r := r || 'B_fremde_datei=nein; '; end;
  perform set_config('request.jwt.claims', format(sub, a), true);
  begin perform public.office_chat_senden(chat, 'pfad', null, '{}', jsonb_build_array(jsonb_build_object('pfad', dm || '/' || a || '/plan-eg.pdf'))); r := r || 'projekt_pfad=ja; ';
  exception when others then r := r || 'projekt_pfad=nein; '; end;
  -- Ohne Anmeldung: nichts.
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);
  execute 'set local role anon';
  begin
    select count(*) into n from storage.objects where bucket_id = 'office-chat-dateien';
  exception when insufficient_privilege then n := 0;
  end;
  r := r || 'anon_sieht=' || n || '; ';
  execute 'reset role';

  if r <> erwartet then
    raise exception E'office_chat_dateien\n erwartet: %\n bekommen: %', erwartet, r;
  end if;
  raise notice 'office_chat_dateien acceptance ok: %', r;
end
$test$;
rollback;
