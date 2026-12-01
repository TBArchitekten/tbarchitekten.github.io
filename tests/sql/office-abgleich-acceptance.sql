-- Abnahme · Abgleich Fristen ↔ Projektwissen (Migration office_abgleich_fristen_wissen). Erfundene Personen und ein
-- erfundenes Projekt; alles wird zurückgerollt. A und C sind im Team (A mit iPhone, C ohne Gerät), B nicht. Geprüft wird:
--  · das Team liest die Hinweise, B nicht; niemand im Team schreibt direkt;
--  · «Passt so» darf A, B nicht; danach bleibt der Hinweis als «passt» stehen;
--  · ein neuer Hinweis wird eine Mitteilung an A (mit Gerät), nicht an C (ohne Gerät) und nicht an B; ein zweiter
--    Hinweis desselben Projekts ergänzt die wartende Mitteilung, statt eine zweite zu schicken.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('f9500000-0000-4000-8000-00000000000a','authenticated','authenticated','abgl-a@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9500000-0000-4000-8000-00000000000b','authenticated','authenticated','abgl-b@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9500000-0000-4000-8000-00000000000c','authenticated','authenticated','abgl-c@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('f9500000-0000-4000-8000-00000000000a','abgl-a@example.invalid','Abgleich A','member',true,false),
 ('f9500000-0000-4000-8000-00000000000b','abgl-b@example.invalid','Abgleich B','member',true,false),
 ('f9500000-0000-4000-8000-00000000000c','abgl-c@example.invalid','Abgleich C','member',true,false);
insert into public.office_projects(id,number,name,status) values ('f9500000-0000-4000-8000-0000000000e1','9903','Testhaus Abgleich','aktiv');
insert into public.office_project_members(project_id,user_id,added_by) values
 ('f9500000-0000-4000-8000-0000000000e1','f9500000-0000-4000-8000-00000000000a','f9500000-0000-4000-8000-00000000000a'),
 ('f9500000-0000-4000-8000-0000000000e1','f9500000-0000-4000-8000-00000000000c','f9500000-0000-4000-8000-00000000000a');
insert into public.office_push_geraete(user_id,geraet_id,apns_token,umgebung,bundle_id,schluessel)
values ('f9500000-0000-4000-8000-00000000000a','geraet-abgleich-a',repeat('ab',32),'production','com.example.office','k');

do $test$
declare
  r text := ''; t text; n integer;
  p constant uuid := 'f9500000-0000-4000-8000-0000000000e1';
  a constant text := 'f9500000-0000-4000-8000-00000000000a';
  sub constant text := '{"sub":"%s","role":"authenticated"}';
  h1 uuid; h2 uuid;
  erwartet constant text :=
       'mitteilung=1|1|wissen|Frist prüfen · 9903 Testhaus Abgleich; A_liest=1; B_liest=0; A_schreibt=nein; B_passt=nein; '
    || 'zweiter=1|2; C=0; B=0; A_passt=passt|passt|passt; ';
begin
  -- Wie office-abgleich (Dienst): zwei Hinweise.
  insert into public.office_abgleich_hinweise(project_id,vorgang_id,frist_name,frist_datum,seite_titel,absatz,zitat,befund,schluessel)
  values (p,'m00a','M00A · Fachplaner beauftragt','2026-12-04','Fachplanerbeauftragung','Vorgestellt wird am 07.12.2026.',
          'Vorgestellt wird am 07.12.2026.','Frist 04.12.: laut Wissen wird erst am 07.12. vorgestellt.',repeat('a',40))
  returning id into h1;
  select count(*)||'|'||coalesce(max((ergebnis->>'anzahl')::int),0)||'|'||max(ziel)||'|'||max(titel) into t
    from public.office_push_nachrichten where user_id = a::uuid and dedupe like 'abgleich:' || p::text || ':%';
  r := r || 'mitteilung=' || coalesce(t, '-') || '; ';
  insert into public.office_abgleich_hinweise(project_id,vorgang_id,frist_name,frist_datum,seite_titel,absatz,zitat,befund,schluessel)
  values (p,'bem','Bemusterungsunterlagen übergeben','2026-12-07','Bemusterung','Die Unterlagen folgen am 10.12.',
          'Die Unterlagen folgen am 10.12.','Frist 07.12.: laut Wissen folgen die Unterlagen erst am 10.12.',repeat('b',40))
  returning id into h2;

  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_abgleich_hinweise where id = h1;
  r := r || 'A_liest=' || n || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', format(sub, 'f9500000-0000-4000-8000-00000000000b'), true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_abgleich_hinweise where id = h1;
  r := r || 'B_liest=' || n || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  begin
    update public.office_abgleich_hinweise set status = 'erledigt' where id = h1;
    r := r || 'A_schreibt=ja; ';
  exception when insufficient_privilege then r := r || 'A_schreibt=nein; ';
  end;
  execute 'reset role';
  perform set_config('request.jwt.claims', format(sub, 'f9500000-0000-4000-8000-00000000000b'), true);
  execute 'set local role authenticated';
  begin
    perform public.office_abgleich_hinweis_passt(h1);
    r := r || 'B_passt=ja; ';
  exception when insufficient_privilege then r := r || 'B_passt=nein; ';
  end;
  execute 'reset role';

  -- Der zweite Hinweis ergänzt die wartende Mitteilung (dieselbe Zeile, anzahl 2).
  select count(*)||'|'||coalesce(max((ergebnis->>'anzahl')::int),0) into t
    from public.office_push_nachrichten where user_id = a::uuid and dedupe like 'abgleich:' || p::text || ':%';
  r := r || 'zweiter=' || t || '; ';
  select count(*) into n from public.office_push_nachrichten where user_id = 'f9500000-0000-4000-8000-00000000000c'::uuid;
  r := r || 'C=' || n || '; ';
  select count(*) into n from public.office_push_nachrichten where user_id = 'f9500000-0000-4000-8000-00000000000b'::uuid;
  r := r || 'B=' || n || '; ';

  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  select public.office_abgleich_hinweis_passt(h1) into t;
  r := r || 'A_passt=' || t || '|';
  select status || '|' || erledigt_grund into t from public.office_abgleich_hinweise where id = h1;
  r := r || t || '; ';
  execute 'reset role';
  if r <> erwartet then
    raise exception E'office_abgleich acceptance failed\n got: %\nwant: %', r, erwartet;
  end if;
  raise notice 'office_abgleich acceptance ok: %', r;
end
$test$;
rollback;
