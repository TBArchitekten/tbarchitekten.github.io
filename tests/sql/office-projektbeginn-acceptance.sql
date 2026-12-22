-- Abnahme · Projektbeginn, Fragen, Erkenntnisse, Leitidee, Machbarkeit (Migration 20261222140000). Erfundene Personen und
-- ein erfundenes Projekt; alles wird zurückgerollt. A ist im Projektteam, B Mitglied ohne Team, C Admin. Geprüft wird:
--  · Angaben: A legt an und ändert, der alte Wert steht im Verlauf, Ersteller bleibt; B liest und schreibt nichts;
--  · Fragen: je Schlüssel eine; A beantwortet; B sieht sie nicht;
--  · Leitidee: Verlauf; Einträge nur vom Ersteller entfernbar; Prüfungen lassen sich nicht ändern;
--  · Machbarkeit: Revision steigt, Projekt bleibt fest;
--  · Erkenntnisse: A legt an, B liest sie, nur C (Admin) entscheidet.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('f9800000-0000-4000-8000-00000000000a','authenticated','authenticated','pb-a@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9800000-0000-4000-8000-00000000000b','authenticated','authenticated','pb-b@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9800000-0000-4000-8000-00000000000c','authenticated','authenticated','pb-c@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('f9800000-0000-4000-8000-00000000000a','pb-a@example.invalid','Beginn A','member',true,false),
 ('f9800000-0000-4000-8000-00000000000b','pb-b@example.invalid','Beginn B','member',true,false),
 ('f9800000-0000-4000-8000-00000000000c','pb-c@example.invalid','Beginn C','admin',true,false);
insert into public.office_projects(id,number,name,status) values ('f9800000-0000-4000-8000-0000000000e1','9907','Testhaus Beginn','aktiv');
insert into public.office_project_members(project_id,user_id,added_by) values
 ('f9800000-0000-4000-8000-0000000000e1','f9800000-0000-4000-8000-00000000000a','f9800000-0000-4000-8000-00000000000a');

do $test$
declare
  r text := ''; t text; n integer;
  p constant uuid := 'f9800000-0000-4000-8000-0000000000e1';
  m constant uuid := 'f9800000-0000-4000-8000-0000000000d1';
  a constant text := 'f9800000-0000-4000-8000-00000000000a';
  b constant text := 'f9800000-0000-4000-8000-00000000000b';
  c constant text := 'f9800000-0000-4000-8000-00000000000c';
  sub constant text := '{"sub":"%s","role":"authenticated"}';
  erwartet constant text :=
       'angabe_A=1; verlauf=1|{"betrag": 100}|A; ersteller_fest=A; frage_A=1; frage_doppelt=nein; antwort_A=beantwortet; '
    || 'leitidee_A=1|1; eintrag_A=1; pruefung_aendern=nein; mach_A=2; mach_projekt=fest; erkenntnis_A=1; entscheiden_A=0; '
    || 'B_angaben=0; B_fragen=0; B_leitidee=0; B_mach=0; B_schreiben=nein; B_erkenntnis=1; '
    || 'C_entscheiden=1; eintrag_weg_A=1; anon=nein; ';
begin
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  insert into public.office_projekt_angaben(project_id,schluessel,wert) values (p,'kostenvorgabe','{"betrag":100}');
  select count(*) into n from public.office_projekt_angaben where project_id=p; r := r || 'angabe_A=' || n || '; ';
  update public.office_projekt_angaben set wert='{"betrag":200}', created_by=b::uuid where project_id=p and schluessel='kostenvorgabe';
  select jsonb_array_length(verlauf)||'|'||(verlauf->0->'wert')::text||'|'||case when updated_by=a::uuid then 'A' else '?' end into t from public.office_projekt_angaben where project_id=p;
  r := r || 'verlauf=' || t || '; ';
  select case when created_by=a::uuid then 'A' else '?' end into t from public.office_projekt_angaben where project_id=p; r := r || 'ersteller_fest=' || t || '; ';
  insert into public.office_projekt_fragen(project_id,schluessel,art,titel) values (p,'angabe:baurecht','frage','Gibt es einen Bebauungsplan?');
  select count(*) into n from public.office_projekt_fragen where project_id=p; r := r || 'frage_A=' || n || '; ';
  begin
    insert into public.office_projekt_fragen(project_id,schluessel,art,titel) values (p,'angabe:baurecht','frage','Noch einmal');
    r := r || 'frage_doppelt=ja; ';
  exception when unique_violation then r := r || 'frage_doppelt=nein; ';
  end;
  update public.office_projekt_fragen set status='beantwortet',antwort='ja',antwort_quelle='person' where project_id=p;
  select status into t from public.office_projekt_fragen where project_id=p; r := r || 'antwort_A=' || t || '; ';
  insert into public.office_leitideen(project_id,satz) values (p,'Ein Haus um einen Hof.');
  update public.office_leitideen set satz='Ein Haus um zwei Höfe.' where project_id=p;
  select count(*)||'|'||max(jsonb_array_length(verlauf)) into t from public.office_leitideen where project_id=p; r := r || 'leitidee_A=' || t || '; ';
  insert into public.office_leitidee_eintraege(id,project_id,art,titel) values (m,p,'notiz','Hof');
  select count(*) into n from public.office_leitidee_eintraege where project_id=p; r := r || 'eintrag_A=' || n || '; ';
  insert into public.office_leitidee_pruefungen(project_id,anlass,antworten) values (p,'Zwischenpräsentation','[]');
  begin
    update public.office_leitidee_pruefungen set anlass='anders' where project_id=p;
    r := r || 'pruefung_aendern=ja; ';
  exception when insufficient_privilege then r := r || 'pruefung_aendern=nein; ';
  end;
  insert into public.office_machbarkeiten(id,project_id,titel) values (m,p,'Studie');
  update public.office_machbarkeiten set titel='Studie 1' where id=m and server_revision=1;
  select server_revision into n from public.office_machbarkeiten where id=m; r := r || 'mach_A=' || n || '; ';
  begin
    update public.office_machbarkeiten set project_id=gen_random_uuid() where id=m;
    r := r || 'mach_projekt=offen; ';
  exception when others then r := r || 'mach_projekt=fest; ';
  end;
  insert into public.office_muster_erkenntnisse(schluessel,muster,phase,titel,befund,project_id) values ('test:1','terminplan','LPH8','Netzanschluss Strom','Der Versorger nennt neun Monate.',p);
  select count(*) into n from public.office_muster_erkenntnisse where schluessel='test:1'; r := r || 'erkenntnis_A=' || n || '; ';
  with u as (update public.office_muster_erkenntnisse set status='uebernommen' where schluessel='test:1' returning 1) select count(*) into n from u;
  r := r || 'entscheiden_A=' || n || '; ';
  execute 'reset role';
  -- B: Mitglied, nicht im Team.
  perform set_config('request.jwt.claims', format(sub, b), true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_projekt_angaben where project_id=p; r := r || 'B_angaben=' || n || '; ';
  select count(*) into n from public.office_projekt_fragen where project_id=p; r := r || 'B_fragen=' || n || '; ';
  select count(*) into n from public.office_leitideen where project_id=p; r := r || 'B_leitidee=' || n || '; ';
  select count(*) into n from public.office_machbarkeiten where project_id=p; r := r || 'B_mach=' || n || '; ';
  begin
    insert into public.office_projekt_angaben(project_id,schluessel,wert) values (p,'ort','{}');
    r := r || 'B_schreiben=ja; ';
  exception when insufficient_privilege then r := r || 'B_schreiben=nein; ';
  end;
  select count(*) into n from public.office_muster_erkenntnisse where schluessel='test:1'; r := r || 'B_erkenntnis=' || n || '; ';
  execute 'reset role';
  -- C: Admin entscheidet über die Erkenntnis.
  perform set_config('request.jwt.claims', format(sub, c), true);
  execute 'set local role authenticated';
  with u as (update public.office_muster_erkenntnisse set status='uebernommen',entschieden_von=c::uuid,entschieden_am=now() where schluessel='test:1' returning 1) select count(*) into n from u;
  r := r || 'C_entscheiden=' || n || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  with w as (delete from public.office_leitidee_eintraege where id=m returning 1) select count(*) into n from w;
  r := r || 'eintrag_weg_A=' || n || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';
  begin
    select count(*) into n from public.office_projekt_angaben;
    r := r || 'anon=ja; ';
  exception when insufficient_privilege then r := r || 'anon=nein; ';
  end;
  execute 'reset role';
  if r <> erwartet then raise exception E'Projektbeginn, Abnahme:\n erwartet %\n bekommen %', erwartet, r; end if;
  raise notice 'Projektbeginn, Abnahme bestanden';
end $test$;
rollback;
