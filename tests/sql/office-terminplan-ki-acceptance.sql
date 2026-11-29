-- Abnahme · Was die KI des Terminplans nach Freigabe ändert, steht als KI im Projekt-Ereignis, mit der Anfrage
-- (Migration office_terminplan_ki). Erfundene Personen und ein erfundenes Projekt; alles wird zurückgerollt.
-- A ist im Team und Eigentümer des Plans, B nicht. Geprüft wird:
--  · von Hand gespeichert: Person, ohne Anfrage;
--  · über office_terminplan_ki_speichern: neue Revision zurück, Ereignis «ki» mit der Anfrage (bereinigt, gekürzt);
--  · falsche Revision: nichts geändert; B (nicht im Team): nichts geändert;
--  · danach gilt wieder «Person»: die Markierung gilt nur für dieses eine Speichern (die Handänderung fällt mit der
--    ersten Handänderung zusammen, nie mit der Änderung der KI).
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('f9400000-0000-4000-8000-00000000000a','authenticated','authenticated','tpki-a@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9400000-0000-4000-8000-00000000000b','authenticated','authenticated','tpki-b@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('f9400000-0000-4000-8000-00000000000a','tpki-a@example.invalid','Terminplan A','member',true,false),
 ('f9400000-0000-4000-8000-00000000000b','tpki-b@example.invalid','Terminplan B','member',true,false);
insert into public.office_projects(id,number,name,status) values ('f9400000-0000-4000-8000-0000000000e1','9902','Testhaus Terminplan','aktiv');
insert into public.office_project_members(project_id,user_id,added_by) values
 ('f9400000-0000-4000-8000-0000000000e1','f9400000-0000-4000-8000-00000000000a','f9400000-0000-4000-8000-00000000000a');
insert into public.office_terminplan_instances(id,project_id,template_version,project_number,project_name,phase,owner_id,state)
values ('f9400000-0000-4000-8000-0000000000d1','f9400000-0000-4000-8000-0000000000e1','t1','9902','Testhaus Terminplan','LPH3',
  'f9400000-0000-4000-8000-00000000000a','{"tasks":[{"id":"v1","name":"Rohbau","start":"01.12.","end":"05.12."},{"id":"v2","name":"Dach","start":"08.12.","end":"12.12."}]}');

do $test$
declare
  r text := ''; t text; n integer; rev bigint;
  p constant uuid := 'f9400000-0000-4000-8000-0000000000e1';
  plan constant uuid := 'f9400000-0000-4000-8000-0000000000d1';
  sub constant text := '{"sub":"%s","role":"authenticated"}';
  erwartet constant text :=
       'hand=person|-; ki=1|ki|Schieb den Rohbau eine Woche nach hinten.|"08.12."; '
    || 'falsche_revision=0; B=0; danach=1|1|09.12.|-; ';
begin
  perform set_config('request.jwt.claims', format(sub, 'f9400000-0000-4000-8000-00000000000a'), true);
  execute 'set local role authenticated';
  update public.office_terminplan_instances set state = jsonb_set(state, '{tasks,1,end}', '"15.12."') where id = plan;
  select quelle||'|'||coalesce(details->>'_anfrage','-') into t from public.office_projekt_ereignisse where project_id=p order by id desc limit 1;
  r := r || 'hand=' || coalesce(t,'-') || '; ';
  select server_revision into rev from public.office_terminplan_instances where id = plan;
  select count(*) into n from public.office_terminplan_ki_speichern(plan,
    '{"tasks":[{"id":"v1","name":"Rohbau","start":"08.12.","end":"12.12."},{"id":"v2","name":"Dach","start":"08.12.","end":"15.12."}]}',
    rev, E'  Schieb den Rohbau\n  eine Woche nach hinten.  ') x where x.server_revision = rev + 1;
  select quelle||'|'||(details->>'_anfrage')||'|'||(details->'v1'->'neu'->'start')::text into t
    from public.office_projekt_ereignisse where project_id=p and quelle='ki' order by id desc limit 1;
  r := r || 'ki=' || n || '|' || coalesce(t,'-') || '; ';
  select count(*) into n from public.office_terminplan_ki_speichern(plan, '{"tasks":[]}', rev, 'Alles löschen');
  r := r || 'falsche_revision=' || n || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', format(sub, 'f9400000-0000-4000-8000-00000000000b'), true);
  execute 'set local role authenticated';
  select server_revision into rev from public.office_terminplan_instances where id = plan;
  select count(*) into n from public.office_terminplan_ki_speichern(plan, '{"tasks":[]}', rev, 'Fremd');
  r := r || 'B=' || n || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', format(sub, 'f9400000-0000-4000-8000-00000000000a'), true);
  execute 'set local role authenticated';
  update public.office_terminplan_instances set state = jsonb_set(state, '{tasks,1,start}', '"09.12."') where id = plan;
  -- Von Hand, dieselbe Person: fällt mit der ersten Handänderung zusammen, nicht mit der der KI.
  select count(*) filter (where quelle='ki')||'|'||count(*) filter (where quelle='person')||'|'||
         coalesce(max(details->'v2'->'neu'->>'start') filter (where quelle='person'),'-')||'|'||
         coalesce(max(details->>'_anfrage') filter (where quelle='person'),'-') into t
    from public.office_projekt_ereignisse where project_id=p;
  r := r || 'danach=' || coalesce(t,'-') || '; ';
  execute 'reset role';
  if r <> erwartet then
    raise exception E'office_terminplan_ki acceptance failed\n got: %\nwant: %', r, erwartet;
  end if;
  raise notice 'office_terminplan_ki acceptance ok: %', r;
end
$test$;

rollback;
