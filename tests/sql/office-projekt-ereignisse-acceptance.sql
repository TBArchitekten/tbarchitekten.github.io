-- Abnahme · Was sich in einem Projekt ändert, als Ereignisse für den Assistenten (Migration office_projekt_ereignisse).
-- Erfundene Personen und ein erfundenes Projekt; alles in einer Transaktion, die am Ende zurückgerollt wird.
-- A ist im Team des Projekts, B nicht. Geprüft wird:
--  · Planner: neu; zwei Änderungen in 10 Minuten = ein Ereignis mit dem ersten «alt» und dem letzten «neu»; die
--    Reihenfolge allein ist kein Ereignis; zurückgestellt heißt «alt» = «neu»; erledigt; viele neue oder gelöschte
--    Aufgaben auf einmal = ein Ereignis mit der Anzahl; eine Aufgabe des Assistenten zählt als KI.
--  · Terminplan: verschoben, neu, entfallen.
--  · Listen (über die echten Zeilen und ihren Verlauf): zwei neue Zeilen = ein Ereignis; in zwei Schritten getippt =
--    ein Ereignis mit dem ersten «alt»; eine Änderung der KI; zurückgenommen = «alt» = «neu».
--  · Desktop: zwei Dateien des Assistenten im selben Ordner = ein Ereignis.
--  · A liest alles, B nichts, niemand schreibt selbst.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('f9200000-0000-4000-8000-00000000000a','authenticated','authenticated','ereignis-a@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9200000-0000-4000-8000-00000000000b','authenticated','authenticated','ereignis-b@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('f9200000-0000-4000-8000-00000000000a','ereignis-a@example.invalid','Ereignis A','member',true,false),
 ('f9200000-0000-4000-8000-00000000000b','ereignis-b@example.invalid','Ereignis B','member',true,false);
insert into public.office_projects(id,number,name,status) values ('f9200000-0000-4000-8000-0000000000e1','9901','Testhaus Ereignis','aktiv');
insert into public.office_project_members(project_id,user_id,added_by) values
 ('f9200000-0000-4000-8000-0000000000e1','f9200000-0000-4000-8000-00000000000a','f9200000-0000-4000-8000-00000000000a');
insert into public.minds_work_buckets(id,user_id,project_id,name) values
 ('f9200000-0000-4000-8000-0000000000b1','f9200000-0000-4000-8000-00000000000a','f9200000-0000-4000-8000-0000000000e1','Bemusterung'),
 ('f9200000-0000-4000-8000-0000000000b2','f9200000-0000-4000-8000-00000000000a','f9200000-0000-4000-8000-0000000000e1','Ausführung');

do $test$
declare
  r text := ''; t text; n integer;
  p constant uuid := 'f9200000-0000-4000-8000-0000000000e1';
  a constant uuid := 'f9200000-0000-4000-8000-00000000000a';
  task constant uuid := 'f9200000-0000-4000-8000-0000000000c1';
  plan constant uuid := 'f9200000-0000-4000-8000-0000000000d1';
  doc constant uuid := 'f9200000-0000-4000-8000-0000000000f1';
  z1 constant uuid := 'f9200000-0000-4000-8000-0000000000f2';
  z2 constant uuid := 'f9200000-0000-4000-8000-0000000000f3';
  erwartet constant text :=
       'planner_neu=Fliesenmuster anfragen|Bemusterung|2026-12-05|person|A|1; '
    || 'planner_geaendert=1|"2026-12-05"|"2026-12-12"|"Bemusterung"|"Ausführung"; '
    || 'nur_reihenfolge=1; zurueck="2026-12-05"|"2026-12-05"; planner_erledigt=1; '
    || 'planner_viele=1|3|["Statik anfragen", "Brandschutz klären"]; planner_ki=Bemusterung Bäder|ki|1; '
    || 'planner_geloescht=1|2|Statik anfragen; '
    || 'terminplan=3|"10.12."|"Neu"|null|1; '
    || 'liste_neu=Klärungsliste Nr 1|2|Brandschutz Treppenhaus|["Fenster Süd"]|person; '
    || 'liste_geaendert=1|Brandschutz Treppenhaus|"offen"|"gelöst"; '
    || 'liste_ki=Klärungsliste Nr 2|ki|Fenster Süd|null|"Dreifachverglasung"; '
    || 'liste_zurueck=2|null|null; '
    || 'desktop=Protokoll.md|ki|Protokolle|2|["Protokoll 2.md"]; '
    || 'A_liest=11; B_liest=0; schreiben=verweigert; ';
begin
  -- A arbeitet im Projekt (auth.uid() = A); geschrieben wird hier als Eigentümer, die Leserechte prüft der Schluss.
  perform set_config('request.jwt.claims', '{"sub":"f9200000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

  -- Planner
  insert into public.isabella_tasks(id,user_id,title,project_id,work_bucket_id,due_date,work_sort_order)
  values (task,a,'Fliesenmuster anfragen',p,'f9200000-0000-4000-8000-0000000000b1','2026-12-05',10);
  select titel||'|'||(details->>'spalte')||'|'||(details->>'faellig')||'|'||quelle||'|'||case when wer=a then 'A' else '?' end||'|'||anzahl into t
    from public.office_projekt_ereignisse where project_id=p and bereich='planner' and art='neu';
  r := r || 'planner_neu=' || coalesce(t,'-') || '; ';
  update public.isabella_tasks set due_date='2026-12-08' where id=task;
  update public.isabella_tasks set due_date='2026-12-12', work_bucket_id='f9200000-0000-4000-8000-0000000000b2' where id=task;
  select count(*) into n from public.office_projekt_ereignisse where project_id=p and bereich='planner' and art='geaendert';
  select n::text||'|'||(details->'faellig'->'alt')::text||'|'||(details->'faellig'->'neu')::text||'|'||(details->'spalte'->'alt')::text||'|'||(details->'spalte'->'neu')::text into t
    from public.office_projekt_ereignisse where project_id=p and bereich='planner' and art='geaendert' order by id desc limit 1;
  r := r || 'planner_geaendert=' || coalesce(t,'-') || '; ';
  update public.isabella_tasks set work_sort_order=50, sort_order=50 where id=task;
  select count(*) into n from public.office_projekt_ereignisse where project_id=p and bereich='planner' and art='geaendert';
  r := r || 'nur_reihenfolge=' || n || '; ';
  update public.isabella_tasks set due_date='2026-12-05' where id=task;
  select (details->'faellig'->'alt')::text||'|'||(details->'faellig'->'neu')::text into t
    from public.office_projekt_ereignisse where project_id=p and bereich='planner' and art='geaendert';
  r := r || 'zurueck=' || coalesce(t,'-') || '; ';
  update public.isabella_tasks set completed_at=now(), work_status='completed' where id=task;
  select count(*) into n from public.office_projekt_ereignisse where project_id=p and bereich='planner' and art='erledigt';
  r := r || 'planner_erledigt=' || n || '; ';
  insert into public.isabella_tasks(id,user_id,title,project_id) values
    ('f9200000-0000-4000-8000-0000000000c2',a,'Statik anfragen',p),('f9200000-0000-4000-8000-0000000000c3',a,'Brandschutz klären',p);
  select count(*)::text||'|'||max(anzahl)::text||'|'||max((details->'weitere')::text) into t
    from public.office_projekt_ereignisse where project_id=p and bereich='planner' and art='neu' and quelle='person';
  r := r || 'planner_viele=' || coalesce(t,'-') || '; ';
  insert into public.isabella_tasks(user_id,title,project_id,metadata) values (a,'Bemusterung Bäder',p,'{"source":"assistant"}');
  select titel||'|'||quelle||'|'||anzahl into t
    from public.office_projekt_ereignisse where project_id=p and bereich='planner' and art='neu' and quelle='ki';
  r := r || 'planner_ki=' || coalesce(t,'-') || '; ';
  delete from public.isabella_tasks where id in ('f9200000-0000-4000-8000-0000000000c2','f9200000-0000-4000-8000-0000000000c3');
  select count(*)::text||'|'||max(anzahl)::text||'|'||min(titel) into t
    from public.office_projekt_ereignisse where project_id=p and bereich='planner' and art='geloescht';
  r := r || 'planner_geloescht=' || coalesce(t,'-') || '; ';

  -- Terminplan: «Bemusterung» verschoben, «Neu» dazu, «Alt» entfallen.
  insert into public.office_terminplan_instances(id,project_id,template_version,project_number,project_name,phase,owner_id,state)
  values (plan,p,'t1','9901','Testhaus Ereignis','LPH3',a,
    '{"tasks":[{"id":"v1","name":"Bemusterung","start":"07.12.","end":"07.12."},{"id":"v2","name":"Alt","start":"01.12.","end":"02.12."},{"id":"v3","name":"Bleibt","start":"03.12.","end":"04.12."}]}');
  update public.office_terminplan_instances set state=
    '{"tasks":[{"id":"v1","name":"Bemusterung","start":"10.12.","end":"11.12."},{"id":"v3","name":"Bleibt","start":"03.12.","end":"04.12."},{"id":"v4","name":"Neu","start":"15.12.","end":"16.12."}]}'
  where id=plan;
  select (select count(*) from jsonb_object_keys(details))::text||'|'||(details->'v1'->'neu'->'start')::text||'|'||(details->'v4'->'name')::text||'|'||coalesce((details->'v2'->'neu')::text,'null')||'|'||
         (select count(*) from public.office_projekt_ereignisse where project_id=p and bereich='terminplan')::text into t
    from public.office_projekt_ereignisse where project_id=p and bereich='terminplan';
  r := r || 'terminplan=' || coalesce(t,'-') || '; ';

  -- Liste, über die echten Zeilen: zwei neue Zeilen, eine in zwei Schritten getippte Änderung, eine Änderung der KI
  -- (Verlaufseintrag «romy») und eine zurückgenommene Änderung.
  insert into public.office_projektdokumente(id,project_id,art,owner_id) values (doc,p,'klaerungsliste',a);
  insert into public.office_projektdokument_zeilen(id,dokument_id,daten) values
    (z1,doc,'{"sachverhalt":"Brandschutz Treppenhaus","status":"offen"}'),(z2,doc,'{"sachverhalt":"Fenster Süd","status":"offen"}');
  select titel||'|'||anzahl||'|'||(details->>'zeile')||'|'||(details->'weitere')::text||'|'||quelle into t
    from public.office_projekt_ereignisse where project_id=p and bereich='liste' and art='neu';
  r := r || 'liste_neu=' || coalesce(t,'-') || '; ';
  update public.office_projektdokument_zeilen set daten = daten || '{"status":"in Klärung"}' where id=z1;
  update public.office_projektdokument_zeilen set daten = daten || '{"status":"gelöst"}' where id=z1;
  select count(*)::text||'|'||max(details->>'zeile')||'|'||max((details->'status'->'alt')::text)||'|'||max((details->'status'->'neu')::text) into t
    from public.office_projekt_ereignisse where project_id=p and bereich='liste' and art='geaendert' and ref_id=z1::text;
  r := r || 'liste_geaendert=' || coalesce(t,'-') || '; ';
  insert into public.office_projektdokument_aenderungen(dokument_id,zeile_id,nr,vorgang,feld,alt,neu,quelle,user_id)
  values (doc,z2,2,'geaendert','loesung',null,'"Dreifachverglasung"','romy',a);
  select titel||'|'||quelle||'|'||(details->>'zeile')||'|'||(details->'loesung'->'alt')::text||'|'||(details->'loesung'->'neu')::text into t
    from public.office_projekt_ereignisse where project_id=p and bereich='liste' and art='geaendert' and ref_id=z2::text and quelle='ki';
  r := r || 'liste_ki=' || coalesce(t,'-') || '; ';
  update public.office_projektdokument_zeilen set daten = daten || '{"ort":"Achse 3"}' where id=z2;
  update public.office_projektdokument_zeilen set daten = daten || '{"ort":""}' where id=z2;
  select (select count(*) from public.office_projekt_ereignisse where project_id=p and bereich='liste' and art='geaendert' and ref_id=z2::text)::text
         ||'|'||(details->'ort'->'alt')::text||'|'||(details->'ort'->'neu')::text into t
    from public.office_projekt_ereignisse where project_id=p and bereich='liste' and art='geaendert' and ref_id=z2::text and quelle='person';
  r := r || 'liste_zurueck=' || coalesce(t,'-') || '; ';

  -- Desktop: zwei Dateien, die der Assistent nach der Bestätigung im selben Ordner gespeichert hat.
  insert into public.minds_work_folders(id,user_id,project_id,name) values ('f9200000-0000-4000-8000-0000000000a1',a,p,'Protokolle');
  insert into public.minds_work_files(user_id,project_id,folder_id,name,mime_type,size_bytes,storage_path,source_kind,metadata) values
    (a,p,'f9200000-0000-4000-8000-0000000000a1','Protokoll.md','text/markdown',12,
     'f9200000-0000-4000-8000-00000000000a/f9200000-0000-4000-8000-0000000000e1/f9200000-0000-4000-8000-0000000000a1/1-x-Protokoll.md','document','{"source":"assistant"}'),
    (a,p,'f9200000-0000-4000-8000-0000000000a1','Protokoll 2.md','text/markdown',14,
     'f9200000-0000-4000-8000-00000000000a/f9200000-0000-4000-8000-0000000000e1/f9200000-0000-4000-8000-0000000000a1/2-x-Protokoll-2.md','document','{"source":"assistant"}');
  select titel||'|'||quelle||'|'||(details->>'ordner')||'|'||anzahl||'|'||(details->'weitere')::text into t
    from public.office_projekt_ereignisse where project_id=p and bereich='desktop';
  r := r || 'desktop=' || coalesce(t,'-') || '; ';

  -- Lesen: A (im Team) alles, B (nicht im Team) nichts; selbst schreiben darf niemand.
  execute 'set local role authenticated';
  select count(*) into n from public.office_projekt_ereignisse where project_id=p;
  r := r || 'A_liest=' || n || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', '{"sub":"f9200000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_projekt_ereignisse where project_id=p;
  r := r || 'B_liest=' || n || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', '{"sub":"f9200000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
  execute 'set local role authenticated';
  begin
    insert into public.office_projekt_ereignisse(project_id,bereich,art,titel) values (p,'planner','neu','erfunden');
    r := r || 'schreiben=erlaubt; ';
  exception when insufficient_privilege then r := r || 'schreiben=verweigert; '; end;
  execute 'reset role';

  if r <> erwartet then
    raise exception E'office_projekt_ereignisse acceptance failed\n got: %\nwant: %', r, erwartet;
  end if;
  raise notice 'office_projekt_ereignisse acceptance ok: %', r;
end
$test$;

-- Aufbewahrung (Migration office_rechte_und_aufbewahrung, 23.12.2026): Nach 180 Tagen bleibt, was sich geändert hat, und die Person
-- geht; 179 Tage bleiben, wie sie sind; ein zweiter Lauf hat nichts mehr zu tun. Die App kann das Aufräumen nicht aufrufen; der
-- Zeitplan steht, wo pg_cron besteht.
do $aufbewahrung$
declare
  r text := ''; n integer;
  p constant uuid := 'f9200000-0000-4000-8000-0000000000e1';
  erwartet constant text := 'ohne_person=2; Uralt=-|{"faellig": {"alt": null, "neu": "2026-01-01"}}; Liste=-|{"frage": {"alt": "a", "neu": "b"}}; Fast alt=da|{"zustaendig": {"alt": null, "neu": "A"}}; zweiter_lauf=0; app=verweigert; cron=1; anon=0; ';
  x record;
begin
  insert into public.office_projekt_ereignisse(project_id,bereich,art,titel,details,wer,created_at,updated_at) values
    (p,'planner','geaendert','Uralt','{"faellig":{"alt":null,"neu":"2026-01-01"},"zustaendig":{"alt":"A","neu":"B"}}','f9200000-0000-4000-8000-00000000000a',now() - interval '181 days',now() - interval '181 days'),
    (p,'liste','geaendert','Liste','{"frage":{"alt":"a","neu":"b"},"name":{"alt":"A","neu":"B"}}',null,now() - interval '181 days',now() - interval '181 days'),
    (p,'planner','geaendert','Fast alt','{"zustaendig":{"alt":null,"neu":"A"}}','f9200000-0000-4000-8000-00000000000a',now() - interval '179 days',now() - interval '179 days');
  r := r || 'ohne_person=' || private.office_projekt_ereignisse_aufraeumen() || '; ';
  for x in select titel, case when wer is null then '-' else 'da' end as wer, details::text as d from public.office_projekt_ereignisse
            where project_id=p and titel in ('Uralt','Liste','Fast alt') order by array_position(array['Uralt','Liste','Fast alt'], titel) loop
    r := r || x.titel || '=' || x.wer || '|' || x.d || '; ';
  end loop;
  r := r || 'zweiter_lauf=' || private.office_projekt_ereignisse_aufraeumen() || '; ';
  perform set_config('request.jwt.claims', '{"sub":"f9200000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
  execute 'set local role authenticated';
  begin perform private.office_projekt_ereignisse_aufraeumen(); r := r || 'app=erlaubt; ';
  exception when insufficient_privilege then r := r || 'app=verweigert; '; end;
  execute 'reset role';
  if to_regclass('cron.job') is null then n := 1;
  else select count(*) into n from cron.job where jobname = 'office_projekt_ereignisse_aufraeumen_v1'; end if;
  r := r || 'cron=' || n || '; ';
  -- Wer nicht angemeldet ist, hat auf keiner Tabelle des Office ein Recht.
  select count(*) into n from information_schema.role_table_grants where table_schema = 'public' and grantee = 'anon' and table_name like 'office\_%';
  r := r || 'anon=' || n || '; ';
  if r <> erwartet then
    raise exception E'office_projekt_ereignisse retention failed\n got: %\nwant: %', r, erwartet;
  end if;
  raise notice 'office_projekt_ereignisse retention ok: %', r;
end
$aufbewahrung$;

rollback;
