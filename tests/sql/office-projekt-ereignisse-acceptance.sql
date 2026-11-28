-- Abnahme · Was sich in einem Projekt ändert, als Ereignisse für den Assistenten (Migration office_projekt_ereignisse).
-- Erfundene Personen und ein erfundenes Projekt; alles in einer Transaktion, die am Ende zurückgerollt wird.
-- A ist im Team des Projekts, B nicht. Geprüft wird: Planner (neu, zwei Änderungen in 10 Minuten = ein Ereignis mit
-- dem ersten «alt» und dem letzten «neu», die Reihenfolge allein ist kein Ereignis, erledigt), Terminplan (verschoben,
-- neu, entfallen), Liste (Änderung der KI), Desktop (Datei des Assistenten); A liest alles, B nichts, niemand schreibt selbst.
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
  erwartet constant text :=
       'planner_neu=Fliesenmuster anfragen|Bemusterung|2026-12-05|person|A; '
    || 'planner_geaendert=1|"2026-12-05"|"2026-12-12"|"Bemusterung"|"Ausführung"; '
    || 'nur_reihenfolge=1; planner_erledigt=1; '
    || 'terminplan=3|"10.12."|"Neu"|null|1; '
    || 'liste=Klärungsliste Nr 3|ki|"offen"|"gelöst"; '
    || 'desktop=Protokoll.md|ki|Protokolle; '
    || 'A_liest=6; B_liest=0; schreiben=verweigert; ';
begin
  -- A arbeitet im Projekt (auth.uid() = A); geschrieben wird hier als Eigentümer, die Leserechte prüft der Schluss.
  perform set_config('request.jwt.claims', '{"sub":"f9200000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

  -- Planner
  insert into public.isabella_tasks(id,user_id,title,project_id,work_bucket_id,due_date,work_sort_order)
  values (task,a,'Fliesenmuster anfragen',p,'f9200000-0000-4000-8000-0000000000b1','2026-12-05',10);
  select titel||'|'||(details->>'spalte')||'|'||(details->>'faellig')||'|'||quelle||'|'||case when wer=a then 'A' else '?' end into t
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
  update public.isabella_tasks set completed_at=now(), work_status='completed' where id=task;
  select count(*) into n from public.office_projekt_ereignisse where project_id=p and bereich='planner' and art='erledigt';
  r := r || 'planner_erledigt=' || n || '; ';

  -- Terminplan: «Bemusterung» verschoben, «Neu» dazu, «Alt» entfallen.
  insert into public.office_terminplan_instances(id,project_id,template_version,project_number,project_name,phase,owner_id,state)
  values (plan,p,'t1','9901','Testhaus Ereignis','LPH 3',a,
    '{"tasks":[{"id":"v1","name":"Bemusterung","start":"07.12.","end":"07.12."},{"id":"v2","name":"Alt","start":"01.12.","end":"02.12."},{"id":"v3","name":"Bleibt","start":"03.12.","end":"04.12."}]}');
  update public.office_terminplan_instances set state=
    '{"tasks":[{"id":"v1","name":"Bemusterung","start":"10.12.","end":"11.12."},{"id":"v3","name":"Bleibt","start":"03.12.","end":"04.12."},{"id":"v4","name":"Neu","start":"15.12.","end":"16.12."}]}'
  where id=plan;
  select (select count(*) from jsonb_object_keys(details))::text||'|'||(details->'v1'->'neu'->'start')::text||'|'||(details->'v4'->'name')::text||'|'||coalesce((details->'v2'->'neu')::text,'null')||'|'||
         (select count(*) from public.office_projekt_ereignisse where project_id=p and bereich='terminplan')::text into t
    from public.office_projekt_ereignisse where project_id=p and bereich='terminplan';
  r := r || 'terminplan=' || coalesce(t,'-') || '; ';

  -- Liste: die KI hat in der Klärungsliste den Status geändert.
  insert into public.office_projektdokumente(id,project_id,art,owner_id) values (doc,p,'klaerungsliste',a);
  insert into public.office_projektdokument_aenderungen(dokument_id,nr,vorgang,feld,alt,neu,quelle,user_id)
  values (doc,3,'geaendert','status','"offen"','"gelöst"','romy',a);
  select titel||'|'||quelle||'|'||(details->'status'->'alt')::text||'|'||(details->'status'->'neu')::text into t
    from public.office_projekt_ereignisse where project_id=p and bereich='liste';
  r := r || 'liste=' || coalesce(t,'-') || '; ';

  -- Desktop: eine Datei, die der Assistent nach der Bestätigung gespeichert hat.
  insert into public.minds_work_folders(id,user_id,project_id,name) values ('f9200000-0000-4000-8000-0000000000a1',a,p,'Protokolle');
  insert into public.minds_work_files(user_id,project_id,folder_id,name,mime_type,size_bytes,storage_path,source_kind,metadata)
  values (a,p,'f9200000-0000-4000-8000-0000000000a1','Protokoll.md','text/markdown',12,
          'f9200000-0000-4000-8000-00000000000a/f9200000-0000-4000-8000-0000000000e1/f9200000-0000-4000-8000-0000000000a1/1-x-Protokoll.md','document','{"source":"assistant"}');
  select titel||'|'||quelle||'|'||(details->>'ordner') into t from public.office_projekt_ereignisse where project_id=p and bereich='desktop';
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

rollback;
