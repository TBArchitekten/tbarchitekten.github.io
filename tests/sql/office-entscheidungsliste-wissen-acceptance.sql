-- Abnahme · Entscheidungen der Entscheidungsliste im Projektwissen (Migration office_entscheidungsliste_ins_wissen).
-- Erfundene Personen und ein erfundenes Projekt; alles wird zurückgerollt. L leitet das Projekt, B ist im Team, C ist
-- Mitglied ohne Team. Geprüft wird:
--  · eine vorbereitete Entscheidung steht nicht im Projektwissen; auf «entschieden» steht sie dort als beschlossen, mit
--    Herkunft «Entscheidungsliste E-01», der Zeile, dem Text der Entscheidung und dem Datum; im Verlauf «beschlossen»;
--  · ändert sich die Entscheidung in der Liste, ändert sich derselbe Eintrag; ein Speichern ohne Änderung schreibt nichts;
--  · B sieht ihn, C nicht;
--  · im Projektwissen ersetzt ihn keine andere Entscheidung, weder direkt noch beim Bestätigen;
--  · zurück auf «vertagt»: unter «ersetzt», mit dem Status der Liste; wieder «entschieden»: derselbe Eintrag gilt wieder;
--  · eine Zeile einer anderen Liste schreibt nichts; eine gelöschte Zeile: unter «ersetzt», mit Vermerk;
--  · zwei Entscheidungen derselben Liste: zwei Einträge (E-02 mit Optionen und Bestätigung in Textform).
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('f9700000-0000-4000-8000-00000000000a','authenticated','authenticated','el-l@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9700000-0000-4000-8000-00000000000b','authenticated','authenticated','el-b@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9700000-0000-4000-8000-00000000000c','authenticated','authenticated','el-c@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('f9700000-0000-4000-8000-00000000000a','el-l@example.invalid','Liste L','member',true,false),
 ('f9700000-0000-4000-8000-00000000000b','el-b@example.invalid','Liste B','member',true,false),
 ('f9700000-0000-4000-8000-00000000000c','el-c@example.invalid','Liste C','member',true,false);
insert into public.office_projects(id,number,name,status) values ('f9700000-0000-4000-8000-0000000000e1','9905','Testhaus Entscheidungen','aktiv');
update public.office_projects set projektleiter_id = 'f9700000-0000-4000-8000-00000000000a' where id = 'f9700000-0000-4000-8000-0000000000e1';
insert into public.office_project_members(project_id,user_id,added_by) values
 ('f9700000-0000-4000-8000-0000000000e1','f9700000-0000-4000-8000-00000000000a','f9700000-0000-4000-8000-00000000000a'),
 ('f9700000-0000-4000-8000-0000000000e1','f9700000-0000-4000-8000-00000000000b','f9700000-0000-4000-8000-00000000000a');
insert into public.office_projektdokumente(id,project_id,art,owner_id) values
 ('f9700000-0000-4000-8000-0000000000d1','f9700000-0000-4000-8000-0000000000e1','entscheidungsliste','f9700000-0000-4000-8000-00000000000a'),
 ('f9700000-0000-4000-8000-0000000000d2','f9700000-0000-4000-8000-0000000000e1','klaerungsliste','f9700000-0000-4000-8000-00000000000a');

do $test$
declare
  r text := ''; t text; n integer; z1 uuid; z2 uuid; k1 uuid; m1 uuid; m2 uuid; v uuid;
  l constant uuid := 'f9700000-0000-4000-8000-00000000000a';
  b constant uuid := 'f9700000-0000-4000-8000-00000000000b';
  c constant uuid := 'f9700000-0000-4000-8000-00000000000c';
  p constant uuid := 'f9700000-0000-4000-8000-0000000000e1';
  sub constant text := '{"sub":"%s","role":"authenticated"}';
  erwartet constant text :=
       'vorbereitet=0; entschieden=confirmed|Bodenbelag Flure|Entscheidungsliste E-01|E-01|ja|ja|2026-12-03; verlauf=entscheidung_beschlossen; '
    || 'geaendert=gleich|Eiche geölt, Dielen 18 cm.|1; ohne_aenderung=1; b_sieht=1; c_sieht=0; '
    || 'ersetzen=nein; bestaetigen=confirmed|confirmed; '
    || 'vertagt=superseded|vertagt; wieder=gleich|confirmed|0; klaerung=0; '
    || 'zweite=2|Optionen: A: Feinsteinzeug; B: Naturstein|ja; geloescht=superseded|true; ';
begin
  -- E-01 vorbereitet: nichts im Projektwissen.
  insert into public.office_projektdokument_zeilen(dokument_id,nr,daten,created_by) values
    ('f9700000-0000-4000-8000-0000000000d1',1,'{"thema":"Bodenbelag Flure","frage":"Welcher Belag in den Fluren?","status":"vorbereitet"}',l)
    returning id into z1;
  select count(*) into n from public.minds_work_memory where memory_type = 'decision' and metadata->>'zeile_id' = z1::text;
  r := r || 'vorbereitet=' || n || '; ';
  -- Entschieden: beschlossen, mit Herkunft, Zeile, Text und Datum.
  update public.office_projektdokument_zeilen set daten = daten || '{"status":"entschieden","entschieden_am":"2026-12-03",
    "entscheider":"Bauherrschaft","entscheidung":"Eiche geölt, Dielen 15 cm."}' where id = z1;
  select id, status || '|' || title || '|' || (metadata->>'quelle') || '|' || (metadata->>'nr') || '|'
       || case when body like 'Eiche geölt, Dielen 15 cm.%' and body like '%Entschieden am 03.12.2026 von Bauherrschaft.%' then 'ja' else 'nein' end || '|'
       || case when metadata->>'dokument_id' = 'f9700000-0000-4000-8000-0000000000d1' then 'ja' else 'nein' end || '|'
       || to_char(occurred_at at time zone 'UTC', 'YYYY-MM-DD')
    into m1, t from public.minds_work_memory where memory_type = 'decision' and metadata->>'zeile_id' = z1::text;
  r := r || 'entschieden=' || t || '; ';
  select string_agg(art, ',') into t from public.office_wissen_protokoll where ref_id = m1;
  r := r || 'verlauf=' || t || '; ';
  -- Geändert in der Liste: derselbe Eintrag; ohne Änderung: nichts Neues.
  update public.office_projektdokument_zeilen set daten = daten || '{"entscheidung":"Eiche geölt, Dielen 18 cm."}' where id = z1;
  select case when id = m1 then 'gleich' else 'anders' end || '|' || split_part(body, E'\n', 1) into t
    from public.minds_work_memory where memory_type = 'decision' and metadata->>'zeile_id' = z1::text;
  select count(*) into n from public.minds_work_memory where memory_type = 'decision' and project_id = p;
  r := r || 'geaendert=' || t || '|' || n || '; ';
  update public.office_projektdokument_zeilen set daten = daten where id = z1;
  select count(*) into n from public.office_wissen_protokoll where ref_id = m1;
  r := r || 'ohne_aenderung=' || n || '; ';
  -- Lesen: das Projektteam, sonst niemand.
  perform set_config('request.jwt.claims', format(sub, b), true);
  execute 'set local role authenticated';
  select count(*) into n from public.minds_work_memory where id = m1; r := r || 'b_sieht=' || n || '; ';
  perform set_config('request.jwt.claims', format(sub, c), true);
  select count(*) into n from public.minds_work_memory where id = m1; r := r || 'c_sieht=' || n || '; ';
  -- Im Projektwissen ersetzt sie niemand: weder direkt noch beim Bestätigen einer vorgeschlagenen.
  perform set_config('request.jwt.claims', format(sub, l), true);
  begin
    perform public.office_wissen_entscheidung(p, 'Bodenbelag Flure neu', 'Nussbaum', null, 'Chat', null, null, true, m1);
    r := r || 'ersetzen=ja; ';
  exception when others then r := r || 'ersetzen=nein; '; end;
  select entscheidung_id into v from public.office_wissen_entscheidung(p, 'Flurbelag laut Gespräch', 'Nussbaum', null, 'Chat', null, null, false, null);
  execute 'reset role';
  update public.minds_work_memory set metadata = metadata || jsonb_build_object('ersetzt', m1) where id = v;
  execute 'set local role authenticated';
  perform public.office_wissen_entscheidung_pruefen(v, true);
  execute 'reset role';
  select (select status from public.minds_work_memory where id = v) || '|' || (select status from public.minds_work_memory where id = m1) into t;
  r := r || 'bestaetigen=' || t || '; ';
  -- Zurück auf vertagt: unter «ersetzt», mit Status; wieder entschieden: derselbe Eintrag gilt wieder.
  update public.office_projektdokument_zeilen set daten = daten || '{"status":"vertagt"}' where id = z1;
  select status || '|' || (metadata->>'listenstatus') into t from public.minds_work_memory where id = m1;
  r := r || 'vertagt=' || t || '; ';
  update public.office_projektdokument_zeilen set daten = daten || '{"status":"entschieden"}' where id = z1;
  select case when id = m1 then 'gleich' else 'anders' end || '|' || status || '|' || (case when metadata ? 'listenstatus' then 1 else 0 end)
    into t from public.minds_work_memory where memory_type = 'decision' and metadata->>'zeile_id' = z1::text;
  r := r || 'wieder=' || t || '; ';
  -- Eine andere Liste schreibt nichts.
  insert into public.office_projektdokument_zeilen(dokument_id,nr,daten,created_by) values
    ('f9700000-0000-4000-8000-0000000000d2',1,'{"sachverhalt":"Treppe zu steil","status":"entschieden"}',l) returning id into k1;
  select count(*) into n from public.minds_work_memory where metadata->>'zeile_id' = k1::text;
  r := r || 'klaerung=' || n || '; ';
  -- Eine zweite Entscheidung mit Optionen und Bestätigung in Textform; dann wird die erste Zeile gelöscht.
  insert into public.office_projektdokument_zeilen(dokument_id,nr,daten,created_by) values
    ('f9700000-0000-4000-8000-0000000000d1',2,'{"thema":"Fliesen Bad OG","optionen":[{"id":"A","text":"Feinsteinzeug"},{"id":"B","text":"Naturstein"}],
      "status":"entschieden","entschieden_am":"2026-12-04","entscheider":"Bauherrschaft","entscheidung":"Feinsteinzeug, grau.","bestaetigt_am":"2026-12-05"}',l)
    returning id into z2;
  select id into m2 from public.minds_work_memory where memory_type = 'decision' and metadata->>'zeile_id' = z2::text;
  select count(*) into n from public.minds_work_memory where memory_type = 'decision' and metadata ? 'zeile_id' and project_id = p;
  select n || '|' || substring(body from 'Optionen: [^\n]*') || '|' || case when body like '%In Textform bestätigt am 05.12.2026.%' then 'ja' else 'nein' end
    into t from public.minds_work_memory where id = m2;
  r := r || 'zweite=' || t || '; ';
  delete from public.office_projektdokument_zeilen where id = z1;
  select status || '|' || (metadata->>'zeile_geloescht') into t from public.minds_work_memory where id = m1;
  r := r || 'geloescht=' || t || '; ';
  if r <> erwartet then raise exception E'Entscheidungsliste im Projektwissen:\n  erwartet %\n  bekommen %', erwartet, r; end if;
  raise notice 'office_entscheidungsliste_ins_wissen: %', r;
end
$test$;
rollback;
