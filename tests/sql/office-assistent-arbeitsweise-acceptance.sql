-- Abnahme · Arbeitsweise des Assistenten auf dem Server, mit Verlauf und Rückgängig, und die Wunschliste
-- (Migration office_assistent_arbeitsweise). Erfundene Personen; alles in einer Transaktion, die zurückgerollt wird.
-- A und B sind Mitglieder, C ist Administration. Geprüft wird:
--  · A setzt Regeln von Hand: bereinigt (Leerraum, Doppeltes, Leeres), andere Einstellungen bleiben, ein Verlaufseintrag;
--  · ein veralteter Stand ändert nichts; zu lange oder zu viele Regeln werden abgelehnt;
--  · die einmalige Übernahme aus dem Browser greift nur, solange der Server noch keine Regeln hat;
--  · Rückgängig stellt den vorigen Stand her, noch einmal stellt es wieder her;
--  · B sieht weder A's Regeln noch A's Verlauf und kann sie nicht ändern;
--  · Wünsche: A notiert und sieht den eigenen, B nicht, C sieht ihn und beantwortet ihn, A kann Status und Antwort nicht setzen.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('f9300000-0000-4000-8000-00000000000a','authenticated','authenticated','arbeitsweise-a@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9300000-0000-4000-8000-00000000000b','authenticated','authenticated','arbeitsweise-b@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9300000-0000-4000-8000-00000000000c','authenticated','authenticated','arbeitsweise-c@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('f9300000-0000-4000-8000-00000000000a','arbeitsweise-a@example.invalid','Arbeitsweise A','member',true,false),
 ('f9300000-0000-4000-8000-00000000000b','arbeitsweise-b@example.invalid','Arbeitsweise B','member',true,false),
 ('f9300000-0000-4000-8000-00000000000c','arbeitsweise-c@example.invalid','Arbeitsweise C','admin',true,false);
-- A hatte schon den Schalter für «darf mir schreiben» und einen Namen gesetzt.
insert into public.isabella_preferences(user_id,preference_key,value,status,confidence,evidence) values
 ('f9300000-0000-4000-8000-00000000000a','assistant','{"curiosityEnabled":false}','confirmed',1,'[]');

do $test$
declare
  r text := ''; t text; n integer; j jsonb;
  a constant uuid := 'f9300000-0000-4000-8000-00000000000a';
  erwartet constant text :=
       'setzen=ok|["Morgens zuerst die Termine, dann die Fristen.", "Kurz antworten."]|false|1; '
    || 'veraltet=40001; zu_lang=22001; zu_viele=22023; quelle=22023; '
    || 'uebernahme=unveraendert|2; '
    || 'ki=ok|3|ki; rueckgaengig=ok|2|rueckgaengig; wieder=ok|3; '
    || 'B_regeln=0; B_verlauf=0; B_aendert=0; B_setzt_eigene=ok|1; '
    || 'leer_uebernahme=ok|["Alte Regel aus dem Browser"]|uebernahme; '
    || 'wunsch_A=1; wunsch_B=0; wunsch_C=1; antwort_C=geplant|Kommt im Dezember.; antwort_A=verweigert; wunsch_status_A=verweigert; ';
  sub constant text := '{"sub":"%s","role":"authenticated"}';
begin
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  j := public.office_assistent_regeln_setzen('["  Morgens zuerst die Termine,   dann die Fristen. ", "Kurz antworten.", "kurz antworten.", ""]', 'hand', '[]');
  select j->>'status'||'|'||(j->'regeln')::text||'|'||(value->>'curiosityEnabled')||'|'||(select count(*) from public.office_assistent_regeln_verlauf)
    into t from public.isabella_preferences where preference_key='assistant';
  r := r || 'setzen=' || t || '; ';
  begin perform public.office_assistent_regeln_setzen('["Etwas anderes"]', 'hand', '[]'); r := r || 'veraltet=geaendert; ';
  exception when others then r := r || 'veraltet=' || sqlstate || '; '; end;
  begin perform public.office_assistent_regeln_setzen(jsonb_build_array(repeat('x', 301)), 'hand', null); r := r || 'zu_lang=ok; ';
  exception when others then r := r || 'zu_lang=' || sqlstate || '; '; end;
  begin perform public.office_assistent_regeln_setzen((select jsonb_agg('Regel ' || g) from generate_series(1, 21) g), 'hand', null); r := r || 'zu_viele=ok; ';
  exception when others then r := r || 'zu_viele=' || sqlstate || '; '; end;
  begin perform public.office_assistent_regeln_setzen('[]', 'rueckgaengig', null); r := r || 'quelle=ok; ';
  exception when others then r := r || 'quelle=' || sqlstate || '; '; end;
  j := public.office_assistent_regeln_setzen('["Alte Regel aus dem Browser"]', 'uebernahme', null);
  r := r || 'uebernahme=' || (j->>'status') || '|' || jsonb_array_length(j->'regeln') || '; ';
  j := public.office_assistent_regeln_setzen(
    '["Morgens zuerst die Termine, dann die Fristen.", "Kurz antworten.", "Fristen immer mit Wochentag."]', 'ki',
    '["Morgens zuerst die Termine, dann die Fristen.", "Kurz antworten."]');
  select quelle into t from public.office_assistent_regeln_verlauf order by id desc limit 1;
  r := r || 'ki=' || (j->>'status') || '|' || jsonb_array_length(j->'regeln') || '|' || t || '; ';
  j := public.office_assistent_regeln_rueckgaengig();
  select quelle into t from public.office_assistent_regeln_verlauf order by id desc limit 1;
  r := r || 'rueckgaengig=' || (j->>'status') || '|' || jsonb_array_length(j->'regeln') || '|' || t || '; ';
  j := public.office_assistent_regeln_rueckgaengig();
  r := r || 'wieder=' || (j->>'status') || '|' || jsonb_array_length(j->'regeln') || '; ';
  execute 'reset role';

  -- B: sieht und ändert nichts von A, setzt die eigenen.
  perform set_config('request.jwt.claims', format(sub, 'f9300000-0000-4000-8000-00000000000b'), true);
  execute 'set local role authenticated';
  select count(*) into n from public.isabella_preferences where user_id=a;
  r := r || 'B_regeln=' || n || '; ';
  select count(*) into n from public.office_assistent_regeln_verlauf where user_id=a;
  r := r || 'B_verlauf=' || n || '; ';
  update public.isabella_preferences set value='{}' where user_id=a;
  get diagnostics n = row_count;
  r := r || 'B_aendert=' || n || '; ';
  j := public.office_assistent_regeln_setzen('["Duze mich."]', 'hand', '[]');
  r := r || 'B_setzt_eigene=' || (j->>'status') || '|' || jsonb_array_length(j->'regeln') || '; ';
  execute 'reset role';

  -- Übernahme, wenn auf dem Server noch keine Regeln stehen (C hat noch keine Zeile).
  perform set_config('request.jwt.claims', format(sub, 'f9300000-0000-4000-8000-00000000000c'), true);
  execute 'set local role authenticated';
  j := public.office_assistent_regeln_setzen('["Alte Regel aus dem Browser"]', 'uebernahme', null);
  select quelle into t from public.office_assistent_regeln_verlauf order by id desc limit 1;
  r := r || 'leer_uebernahme=' || (j->>'status') || '|' || (j->'regeln')::text || '|' || t || '; ';
  execute 'reset role';

  -- Wünsche
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  insert into public.office_assistent_wuensche(wunsch,warum) values ('Der Planner soll Feiertage anzeigen.','Damit Fristen nicht auf einen Feiertag fallen.');
  select count(*) into n from public.office_assistent_wuensche;
  r := r || 'wunsch_A=' || n || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', format(sub, 'f9300000-0000-4000-8000-00000000000b'), true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_assistent_wuensche;
  r := r || 'wunsch_B=' || n || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', format(sub, 'f9300000-0000-4000-8000-00000000000c'), true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_assistent_wuensche;
  r := r || 'wunsch_C=' || n || '; ';
  update public.office_assistent_wuensche set status='geplant', antwort='Kommt im Dezember.';
  select status||'|'||antwort into t from public.office_assistent_wuensche;
  r := r || 'antwort_C=' || t || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  update public.office_assistent_wuensche set antwort='Selbst beantwortet';
  get diagnostics n = row_count;
  r := r || 'antwort_A=' || case when n = 0 then 'verweigert' else 'erlaubt' end || '; ';
  begin
    insert into public.office_assistent_wuensche(wunsch,status) values ('Schon erledigt?','erledigt');
    r := r || 'wunsch_status_A=erlaubt; ';
  exception when insufficient_privilege then r := r || 'wunsch_status_A=verweigert; '; end;
  execute 'reset role';

  if r <> erwartet then
    raise exception E'office_assistent_arbeitsweise acceptance failed\n got: %\nwant: %', r, erwartet;
  end if;
  raise notice 'office_assistent_arbeitsweise acceptance ok: %', r;
end
$test$;

rollback;
