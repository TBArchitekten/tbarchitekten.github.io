-- Abnahme · Nachtläufe im Systemstatus, Vorschläge der Projektakte, Konten bleiben (Migration
-- office_nachtlaeufe_und_vorschlaege). Erfundene Personen und Projekte; alles wird zurückgerollt.
-- A leitet das Projekt P, B ist im Team und das Konto, unter dem die Vorschläge gespeichert sind, C ist Administratorin,
-- D gehört nicht zum Team. Q ist aktiv, R archiviert. Geprüft wird:
--  · entscheiden darf die Projektleitung (oder Administration), nicht das technische Konto, nicht Fremde, nicht anon;
--  · eine vorgeschlagene Aufgabe wird genau einmal zur Karte, mit Datum und Quelle; ein zweites Mal ändert nichts;
--  · Entscheidungen gehen weiter nur über die Funktion des Wissens; Ungültiges wird abgewiesen;
--  · der Systemstatus zählt gescheiterte Nächte aktiver Projekte und nennt den Grund als Wort, nie ein Projekt oder eine Meldung;
--  · ein Konto des Büros lässt sich nicht löschen, außer genau dieses eine wird vorher freigegeben.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('f9b10000-0000-4000-8000-00000000000a','authenticated','authenticated','nacht-a@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9b10000-0000-4000-8000-00000000000b','authenticated','authenticated','nacht-b@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9b10000-0000-4000-8000-00000000000c','authenticated','authenticated','nacht-c@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9b10000-0000-4000-8000-00000000000d','authenticated','authenticated','nacht-d@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('f9b10000-0000-4000-8000-00000000000a','nacht-a@example.invalid','Nacht A','member',true,false),
 ('f9b10000-0000-4000-8000-00000000000b','nacht-b@example.invalid','Nacht B','member',true,false),
 ('f9b10000-0000-4000-8000-00000000000c','nacht-c@example.invalid','Nacht C','admin',true,false),
 ('f9b10000-0000-4000-8000-00000000000d','nacht-d@example.invalid','Nacht D','member',true,false);
insert into public.office_projects(id,number,name,status,projektleiter_id) values
 ('f9b10000-0000-4000-8000-0000000000e1','9921','Testhaus Nacht','aktiv','f9b10000-0000-4000-8000-00000000000a'),
 ('f9b10000-0000-4000-8000-0000000000e2','9922','Testhaus Geheimname','aktiv',null),
 ('f9b10000-0000-4000-8000-0000000000e3','9923','Testhaus archiviert','archiviert','f9b10000-0000-4000-8000-00000000000a');
insert into public.office_project_members(project_id,user_id,added_by) values
 ('f9b10000-0000-4000-8000-0000000000e1','f9b10000-0000-4000-8000-00000000000a','f9b10000-0000-4000-8000-00000000000a'),
 ('f9b10000-0000-4000-8000-0000000000e1','f9b10000-0000-4000-8000-00000000000b','f9b10000-0000-4000-8000-00000000000a'),
 ('f9b10000-0000-4000-8000-0000000000e3','f9b10000-0000-4000-8000-00000000000a','f9b10000-0000-4000-8000-00000000000a');
insert into public.minds_work_memory(id,user_id,project_id,memory_type,title,body,status,occurred_at,metadata) values
 ('f9b10000-0000-4000-8000-0000000000a1','f9b10000-0000-4000-8000-00000000000b','f9b10000-0000-4000-8000-0000000000e1','deadline','Abnahme','','proposed','2027-01-20','{"author_kind":"system","source_quote":"Abnahme am 20.01.2027"}'),
 ('f9b10000-0000-4000-8000-0000000000a2','f9b10000-0000-4000-8000-00000000000b','f9b10000-0000-4000-8000-0000000000e1','commitment','Unterlagen nachreichen','','proposed',null,'{"author_kind":"system","kind":"aufgabe","faellig":"2027-01-12","quelle":"Vertrag.pdf"}'),
 ('f9b10000-0000-4000-8000-0000000000a3','f9b10000-0000-4000-8000-00000000000b','f9b10000-0000-4000-8000-0000000000e1','open_question','Zwei Höhen','','proposed',null,'{"kind":"widerspruch"}'),
 ('f9b10000-0000-4000-8000-0000000000a4','f9b10000-0000-4000-8000-00000000000b','f9b10000-0000-4000-8000-0000000000e1','decision','Dach begrünt','','proposed',null,'{}'),
 ('f9b10000-0000-4000-8000-0000000000a5','f9b10000-0000-4000-8000-00000000000b','f9b10000-0000-4000-8000-0000000000e1','commitment','Angebot einholen','','proposed',null,'{"author_kind":"system","kind":"aufgabe","faellig":"bald"}'),
 ('f9b10000-0000-4000-8000-0000000000a6','f9b10000-0000-4000-8000-00000000000a','f9b10000-0000-4000-8000-0000000000e3','commitment','Zu spät','','proposed',null,'{"kind":"aufgabe"}');

do $test$
declare
  r text := ''; j jsonb; k jsonb; n integer; t text;
  sub constant text := '{"sub":"f9b10000-0000-4000-8000-00000000000%s","role":"authenticated"}';
  v constant text := 'f9b10000-0000-4000-8000-0000000000a';
  wer text;
  erwartet constant text :=
       'B=42501; D=42501; anon=42501; frist=confirmed|true|A; nochmal=confirmed|false; aufgabe=confirmed|true; aufgabe_nochmal=confirmed|false; '
    || 'karte=1|A|2027-01-12|Quelle: Vertrag.pdf|not_started|ja; ohne_datum=1|null|; widerspruch=rejected|true; entscheidung=42501|proposed; '
    || 'frist_als_aufgabe=22023; ungueltig=22023; archiviert=42501; admin=confirmed|true; '
    || 'akte=warnung|2|1|["model_credit"]; wissen=warnung|3|1|4|["model_credit"]; ohne_namen=ja; alle=fehler; '
    || 'konto=23503|1; frei=0; ';
begin
  -- Das technische Konto, Fremde und anon entscheiden nichts.
  foreach wer in array array['b','d'] loop
    perform set_config('request.jwt.claims', format(sub, wer), true);
    execute 'set local role authenticated';
    begin j := public.office_akte_vorschlag_entscheiden((v || '1')::uuid, 'confirmed'); t := 'erlaubt'; exception when others then t := sqlstate; end;
    execute 'reset role';
    r := r || upper(wer) || '=' || t || '; ';
  end loop;
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';
  begin j := public.office_akte_vorschlag_entscheiden((v || '1')::uuid, 'confirmed'); t := 'erlaubt'; exception when others then t := sqlstate; end;
  execute 'reset role';
  r := r || 'anon=' || t || '; ';

  -- Die Projektleitung entscheidet; was entschieden ist, bleibt.
  perform set_config('request.jwt.claims', format(sub, 'a'), true);
  execute 'set local role authenticated';
  j := public.office_akte_vorschlag_entscheiden((v || '1')::uuid, 'confirmed');
  execute 'reset role';
  select case when m.metadata->>'entschieden_von' = 'f9b10000-0000-4000-8000-00000000000a' and m.confirmed_at is not null and m.status = 'confirmed' then 'A' else 'offen' end
    into t from public.minds_work_memory m where m.id = (v || '1')::uuid;
  r := r || 'frist=' || (j->>'status') || '|' || (j->>'offen') || '|' || t || '; ';
  execute 'set local role authenticated';
  j := public.office_akte_vorschlag_entscheiden((v || '1')::uuid, 'rejected');
  r := r || 'nochmal=' || (j->>'status') || '|' || (j->>'offen') || '; ';
  j := public.office_akte_vorschlag_entscheiden((v || '2')::uuid, 'aufgabe');
  r := r || 'aufgabe=' || (j->>'status') || '|' || (j->>'offen') || '; ';
  k := public.office_akte_vorschlag_entscheiden((v || '2')::uuid, 'aufgabe');
  r := r || 'aufgabe_nochmal=' || (k->>'status') || '|' || (k->>'offen') || '; ';
  execute 'reset role';
  select count(*) into n from public.isabella_tasks x where x.metadata->>'memory_id' = v || '2';
  select n || '|' || case when x.user_id = 'f9b10000-0000-4000-8000-00000000000a' then 'A' else 'andere' end || '|' || x.due_date || '|' || x.notes || '|' || x.work_status || '|'
         || case when x.id::text = j->>'aufgabe' and x.id::text = (select m.metadata->>'task_id' from public.minds_work_memory m where m.id = (v || '2')::uuid) then 'ja' else 'nein' end
    into t from public.isabella_tasks x where x.metadata->>'memory_id' = v || '2';
  r := r || 'karte=' || t || '; ';
  -- Ein Datum, das keines ist, hält die Karte nicht auf.
  execute 'set local role authenticated';
  j := public.office_akte_vorschlag_entscheiden((v || '5')::uuid, 'aufgabe');
  execute 'reset role';
  select count(*) || '|' || coalesce(max(x.due_date)::text, 'null') || '|' || max(x.notes) into t from public.isabella_tasks x where x.metadata->>'memory_id' = v || '5';
  r := r || 'ohne_datum=' || t || '; ';
  execute 'set local role authenticated';
  j := public.office_akte_vorschlag_entscheiden((v || '3')::uuid, 'rejected');
  r := r || 'widerspruch=' || (j->>'status') || '|' || (j->>'offen') || '; ';
  begin j := public.office_akte_vorschlag_entscheiden((v || '4')::uuid, 'confirmed'); t := 'erlaubt'; exception when others then t := sqlstate; end;
  execute 'reset role';
  r := r || 'entscheidung=' || t || '|' || (select m.status from public.minds_work_memory m where m.id = (v || '4')::uuid) || '; ';
  update public.minds_work_memory set status = 'proposed' where id = (v || '1')::uuid;
  execute 'set local role authenticated';
  begin j := public.office_akte_vorschlag_entscheiden((v || '1')::uuid, 'aufgabe'); t := 'erlaubt'; exception when others then t := sqlstate; end;
  r := r || 'frist_als_aufgabe=' || t || '; ';
  begin j := public.office_akte_vorschlag_entscheiden((v || '1')::uuid, 'proposed'); t := 'erlaubt'; exception when others then t := sqlstate; end;
  r := r || 'ungueltig=' || t || '; ';
  begin j := public.office_akte_vorschlag_entscheiden((v || '6')::uuid, 'aufgabe'); t := 'erlaubt'; exception when others then t := sqlstate; end;
  r := r || 'archiviert=' || t || '; ';
  execute 'reset role';
  -- Eine Administratorin im Team entscheidet auch, ohne die Leitung zu haben.
  insert into public.office_project_members(project_id,user_id,added_by) values ('f9b10000-0000-4000-8000-0000000000e1','f9b10000-0000-4000-8000-00000000000c','f9b10000-0000-4000-8000-00000000000a');
  perform set_config('request.jwt.claims', format(sub, 'c'), true);
  execute 'set local role authenticated';
  j := public.office_akte_vorschlag_entscheiden((v || '1')::uuid, 'confirmed');
  execute 'reset role';
  r := r || 'admin=' || (j->>'status') || '|' || (j->>'offen') || '; ';

  -- Systemstatus: P gelungen, Q gescheitert; das archivierte Projekt und eine alte Nacht zählen nicht.
  delete from public.office_romy_akte_maintenance_state;
  insert into public.office_romy_akte_maintenance_state(project_id,last_run_at,last_status,metadata,updated_at) values
   ('f9b10000-0000-4000-8000-0000000000e1', now() - interval '5 hours', 'ok', '{"proposal_count":1}', now()),
   ('f9b10000-0000-4000-8000-0000000000e2', now() - interval '29 hours', 'error', '{"error":{"code":"model_credit","at":"x"}}', now()),
   ('f9b10000-0000-4000-8000-0000000000e3', null, 'error', '{"error":{"code":"timeout"}}', now());
  delete from public.office_wissen_pflege_laeufe;
  insert into public.office_wissen_pflege_laeufe(modus,status,begonnen_am,beendet_am,zahlen,fehler) values
   ('nacht','fertig', now() - interval '6 hours', now() - interval '6 hours', '{"dateien":3}', null),
   ('nacht','fertig', now() - interval '5 hours', now() - interval '5 hours', '{"fehler":4,"grund_model_credit":4,"grund_Böses Wort":1}', null),
   ('nacht','fehler', now() - interval '4 hours', now() - interval '4 hours', '{}', 'Geheimname.pdf ist kaputt');
  execute 'set local role authenticated';
  j := public.office_systemstatus();
  execute 'reset role';
  select p into k from jsonb_array_elements(j->'pruefungen') p where p->>'bereich' = 'akte';
  r := r || 'akte=' || (k->>'status') || '|' || (k->>'projekte') || '|' || (k->>'gescheitert') || '|' || (k->'gruende')::text || '; ';
  select p into k from jsonb_array_elements(j->'pruefungen') p where p->>'bereich' = 'wissen';
  r := r || 'wissen=' || (k->>'status') || '|' || (k->>'laeufe') || '|' || (k->>'gescheitert') || '|' || (k->>'schritte_fehler') || '|' || (k->'gruende')::text || '; ';
  r := r || 'ohne_namen=' || case when j::text ~* 'geheimname|f9b10000|böses' then 'nein' else 'ja' end || '; ';
  update public.office_romy_akte_maintenance_state set last_status = 'error';
  execute 'set local role authenticated';
  j := public.office_systemstatus();
  execute 'reset role';
  select p->>'status' into t from jsonb_array_elements(j->'pruefungen') p where p->>'bereich' = 'akte';
  r := r || 'alle=' || t || '; ';

  -- Ein Konto bleibt, bis genau dieses freigegeben ist.
  perform set_config('office.konto_loeschen', 'f9b10000-0000-4000-8000-00000000000a', true);
  begin delete from auth.users where id = 'f9b10000-0000-4000-8000-00000000000d'; t := 'geloescht'; exception when others then t := sqlstate; end;
  select count(*) into n from public.office_members where user_id = 'f9b10000-0000-4000-8000-00000000000d';
  r := r || 'konto=' || t || '|' || n || '; ';
  perform set_config('office.konto_loeschen', 'f9b10000-0000-4000-8000-00000000000d', true);
  delete from auth.users where id = 'f9b10000-0000-4000-8000-00000000000d';
  select count(*) into n from public.office_members where user_id = 'f9b10000-0000-4000-8000-00000000000d';
  r := r || 'frei=' || n || '; ';

  if r <> erwartet then
    raise exception 'office_nachtlaeufe_vorschlaege: erwartet [%] bekommen [%]', erwartet, r;
  end if;
  raise notice 'office_nachtlaeufe_vorschlaege acceptance ok';
end
$test$;
rollback;
