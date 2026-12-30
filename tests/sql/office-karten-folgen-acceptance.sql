-- Abnahme · Verknüpfte Karten folgen dem Terminplan (Migration office_karten_folgen_dem_terminplan).
-- Erfundene Personen und ein erfundenes Projekt; alles in einer Transaktion, die am Ende zurückgerollt wird.
-- A ist im Team und verschiebt den Terminplan mit den eigenen Rechten. Geprüft wird:
--  · Eine Karte mit der Frist des Plans folgt: Beginn, Frist und Nummer; auch mit mehreren Vorgängen und an einem Meilenstein.
--  · Eine von Hand geänderte Frist bleibt, ebenso «So lassen», eine erledigte und eine archivierte Karte und die eines anderen Projekts.
--  · Ein von Hand gesetzter Beginn bleibt und liegt nie nach der Frist.
--  · Fehlt ein Vorgang, bleibt die Karte. Zurückgenommen im Plan heißt zurück an der Karte, und «gefolgt» fällt weg.
--  · Der Verlauf bekommt ein Ereignis für alle Karten, mit dem ersten «alt» und dem letzten «neu».
--  · Reihenfolge allein ändert nur die Nummer. Ein archivierter Plan bewegt nichts. Der Rest der Karte bleibt, wie er war.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('fa300000-0000-4000-8000-00000000000a','authenticated','authenticated','folgen-a@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('fa300000-0000-4000-8000-00000000000a','folgen-a@example.invalid','Folgen A','member',true,false);
insert into public.office_projects(id,number,name,status) values
 ('fa300000-0000-4000-8000-0000000000e1','9921','Testhaus Folgen','aktiv'),('fa300000-0000-4000-8000-0000000000e2','9922','Testhaus Nachbar','aktiv');
insert into public.office_project_members(project_id,user_id,added_by) values
 ('fa300000-0000-4000-8000-0000000000e1','fa300000-0000-4000-8000-00000000000a','fa300000-0000-4000-8000-00000000000a');
insert into public.office_terminplan_instances(id,project_id,template_version,project_number,project_name,phase,owner_id,state) values
 ('fa300000-0000-4000-8000-0000000000d1','fa300000-0000-4000-8000-0000000000e1','1','9921','Testhaus Folgen','LPH3','fa300000-0000-4000-8000-00000000000a',
  '{"project":{"name":"Testhaus Folgen"},"groups":[{"id":"g1","wbs":"01","name":"Entwurf"},{"id":"g2","wbs":"02","name":"Abgaben"}],"tasks":[
    {"id":"t1","group":"g1","name":"Grundrisse","start":"2099-03-02","end":"2099-03-13"},
    {"id":"t2","group":"g1","name":"Schnitte","start":"2099-03-09","end":"2099-03-20"},
    {"id":"t3","group":"g1","name":"Ansichten","start":"2099-03-16","end":"2099-03-27"},
    {"id":"m1","group":"g2","name":"Abgabe","type":"milestone","start":"2099-04-03","end":"2099-04-03"}]}');

-- Eine Karte mit ihrer Verknüpfung
create function pg_temp.karte(p_nr int, p_titel text, p_start date, p_frist date, p_psp text, p_link jsonb, p_projekt uuid default 'fa300000-0000-4000-8000-0000000000e1') returns void language sql as $$
  insert into public.isabella_tasks(id,user_id,title,project_id,start_date,due_date,metadata)
  values (('fa300000-0000-4000-8000-0000000001'||lpad(p_nr::text,2,'0'))::uuid,'fa300000-0000-4000-8000-00000000000a',p_titel,p_projekt,p_start,p_frist,
    jsonb_build_object('source','lph3-aufgabenbibliothek','office_planner',jsonb_build_object('task_code','L3.TST.'||p_nr,'terminplan_psp',p_psp,'terminplan',jsonb_build_object('instance_id','fa300000-0000-4000-8000-0000000000d1')||p_link)));
$$;
create function pg_temp.sagt(p_nr int) returns text language sql as $$
  select coalesce(to_char(start_date,'MM-DD'),'-')||'/'||coalesce(to_char(due_date,'MM-DD'),'-')||'/'||(metadata->'office_planner'->>'terminplan_psp')||
         coalesce('<'||coalesce(metadata->'office_planner'->'terminplan'->'gefolgt'->>'start_date','-')||'/'||(metadata->'office_planner'->'terminplan'->'gefolgt'->>'due_date'),'')
    from public.isabella_tasks where id=('fa300000-0000-4000-8000-0000000001'||lpad(p_nr::text,2,'0'))::uuid
$$;
-- Vorgänge verschieben, wie die Seite speichert: der ganze Stand in einem Zug
create function pg_temp.schiebe(p_ids text[], p_tage int) returns void language sql as $$
  update public.office_terminplan_instances i set state=jsonb_set(i.state,'{tasks}',(select jsonb_agg(case when x->>'id'=any(p_ids) then
      x||jsonb_build_object('start',to_char((x->>'start')::date+p_tage,'YYYY-MM-DD'),'end',to_char((x->>'end')::date+p_tage,'YYYY-MM-DD')) else x end order by o)
    from jsonb_array_elements(i.state->'tasks') with ordinality as e(x,o))) where i.id='fa300000-0000-4000-8000-0000000000d1'
$$;

select pg_temp.karte(1,'Grundrisse zeichnen','2099-03-02','2099-03-13','01.01','{"executes":["t1"]}');
select pg_temp.karte(2,'Schnitte und Ansichten','2099-03-09','2099-03-27','01.02, 01.03','{"executes":["t2","t3"]}');
select pg_temp.karte(3,'Unterlagen der Abgabe',null,'2099-04-03','02.01','{"executes":[],"anchor":{"id":"m1","field":"end"}}');
select pg_temp.karte(4,'Von Hand früher','2099-03-02','2099-03-06','01.01','{"executes":["t1"]}');
select pg_temp.karte(5,'So gelassen','2099-03-02','2099-03-06','01.01','{"executes":["t1"],"eigen":{"start_date":"2099-03-02","due_date":"2099-03-13"}}');
select pg_temp.karte(6,'Erledigt','2099-03-02','2099-03-13','01.01','{"executes":["t1"]}');
select pg_temp.karte(7,'Archiviert','2099-03-02','2099-03-13','01.01','{"executes":["t1"]}');
select pg_temp.karte(8,'Eigener Beginn','2099-02-23','2099-03-13','01.01','{"executes":["t1"]}');
select pg_temp.karte(9,'Vorgang fehlt','2099-03-02','2099-03-13','01.01','{"executes":["t1","t9"]}');
select pg_temp.karte(10,'Nachbarprojekt','2099-03-02','2099-03-13','01.01','{"executes":["t1"]}','fa300000-0000-4000-8000-0000000000e2');
select pg_temp.karte(11,'Abgabe mit eigenem Beginn','2099-03-30','2099-04-03','02.01','{"anchor":{"id":"m1","field":"start"}}');
update public.isabella_tasks set completed_at=now(),work_status='completed' where title='Erledigt';
update public.isabella_tasks set archived_at=now() where title='Archiviert';
update public.isabella_tasks set checklist='[{"id":"a","text":"Prüfen","done":true}]',notes='Bleibt' where title='Grundrisse zeichnen';
delete from public.office_projekt_ereignisse where project_id in ('fa300000-0000-4000-8000-0000000000e1','fa300000-0000-4000-8000-0000000000e2');

do $test$
declare
  r text := ''; t text; n integer; w jsonb;
  p constant uuid := 'fa300000-0000-4000-8000-0000000000e1';
  plan constant uuid := 'fa300000-0000-4000-8000-0000000000d1';
  vorher timestamptz;
  erwartet constant text :=
       'folgt=03-16/03-27/01.01<2099-03-02/2099-03-13; zwei=03-09/03-27/01.02, 01.03; anker=-/04-03/02.01; '
    || 'von_hand=03-02/03-06/01.01; so_lassen=03-02/03-06/01.01; erledigt=03-02/03-13/01.01; archiviert=03-02/03-13/01.01; eigener_beginn=02-23/03-27/01.01<2099-02-23/2099-03-13; '
    || 'fehlt=03-02/03-13/01.01; nachbar=03-02/03-13/01.01; '
    || 'karte_bleibt=L3.TST.1|lph3-aufgabenbibliothek|Bleibt|1; fassung=ja; '
    || 'ereignis=1|Karten nach dem Terminplan LPH 3|person|A|2|"2099-03-13"|"2099-03-27"; '
    || 'weiter=03-18/03-29/01.01<2099-03-02/2099-03-13; ereignis_weiter=1|"2099-03-13"|"2099-03-29"; '
    || 'zurueck=03-02/03-13/01.01; '
    || 'spaetestes=03-09/04-06/01.02, 01.03<2099-03-09/2099-03-27; frueh=03-23/03-23/02.01<2099-03-30/2099-04-03; anker_folgt=-/03-23/02.01<-/2099-04-03; '
    || 'reihenfolge=03-02/03-13/01.02|03-02/03-06/01.02; '
    || 'unberuehrt=ja; archivierter_plan=03-02/03-13/01.02; ';
begin
  perform set_config('request.jwt.claims', '{"sub":"fa300000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
  set local role authenticated;

  -- Zwei Wochen später
  perform pg_temp.schiebe('{t1}',14);
  r := r || 'folgt=' || pg_temp.sagt(1) || '; zwei=' || pg_temp.sagt(2) || '; anker=' || pg_temp.sagt(3) || '; von_hand=' || pg_temp.sagt(4) || '; so_lassen=' || pg_temp.sagt(5)
         || '; erledigt=' || pg_temp.sagt(6) || '; archiviert=' || pg_temp.sagt(7) || '; eigener_beginn=' || pg_temp.sagt(8) || '; fehlt=' || pg_temp.sagt(9) || '; nachbar=' || pg_temp.sagt(10) || '; ';
  select metadata->'office_planner'->>'task_code'||'|'||(metadata->>'source')||'|'||notes||'|'||jsonb_array_length(checklist) into t from public.isabella_tasks where title='Grundrisse zeichnen';
  r := r || 'karte_bleibt=' || t || '; ';
  -- Welcher Stand des Plans es war: Danach zählt der Terminplan nach dem Speichern die Karten
  select case when count(*)=2 and bool_and(k.metadata->'office_planner'->'terminplan'->'gefolgt'->>'fassung'=i.server_revision::text) then 'ja' else 'nein' end into t
    from public.isabella_tasks k, public.office_terminplan_instances i where i.id=plan and k.metadata->'office_planner'->'terminplan' ? 'gefolgt';
  r := r || 'fassung=' || t || '; ';
  -- Der Verlauf: eines für den Plan, eines für alle Karten zusammen
  select count(*) over ()||'|'||titel||'|'||quelle||'|'||case when wer='fa300000-0000-4000-8000-00000000000a' then 'A' else '?' end||'|'||(select count(*) from jsonb_object_keys(details))||'|'||
         (details->'Grundrisse zeichnen'->'alt')::text||'|'||(details->'Grundrisse zeichnen'->'neu')::text into t
    from public.office_projekt_ereignisse where project_id=p and bereich='planner';
  r := r || 'ereignis=' || coalesce(t,'-') || '; ';

  -- Am selben Tag noch einmal: ein Schritt, gerechnet von der Frist am Morgen
  perform pg_temp.schiebe('{t1}',2);
  select count(*) over ()||'|'||(details->'Grundrisse zeichnen'->'alt')::text||'|'||(details->'Grundrisse zeichnen'->'neu')::text into t from public.office_projekt_ereignisse where project_id=p and bereich='planner';
  r := r || 'weiter=' || pg_temp.sagt(1) || '; ereignis_weiter=' || coalesce(t,'-') || '; ';
  perform pg_temp.schiebe('{t1}',-16);
  r := r || 'zurueck=' || pg_temp.sagt(1) || '; ';

  -- Mehrere Vorgänge: der späteste zählt; ein Meilenstein nimmt seine Karten mit, ein eigener Beginn liegt nie danach
  perform pg_temp.schiebe('{t3}',10);
  perform pg_temp.schiebe('{m1}',-11);
  r := r || 'spaetestes=' || pg_temp.sagt(2) || '; frueh=' || pg_temp.sagt(11) || '; anker_folgt=' || pg_temp.sagt(3) || '; ';

  -- Nur eine andere Reihenfolge: die Nummer zieht nach, auch an der von Hand geänderten Karte
  update public.office_terminplan_instances i set state=jsonb_set(i.state,'{tasks}',(select jsonb_agg(x order by case x->>'id' when 't2' then 0 when 't1' then 1 when 't3' then 2 else 3 end) from jsonb_array_elements(i.state->'tasks') x)) where i.id=plan;
  r := r || 'reihenfolge=' || pg_temp.sagt(1) || '|' || pg_temp.sagt(4) || '; ';

  -- Ein Text im Plan ändert keine Karte
  select max(updated_at) into vorher from public.isabella_tasks where project_id=p;
  update public.isabella_tasks set updated_at='2001-01-01' where project_id=p;
  update public.office_terminplan_instances set state=jsonb_set(state,'{project,name}','"Anders"') where id=plan;
  select count(*) into n from public.isabella_tasks where project_id=p and updated_at<>'2001-01-01';
  r := r || 'unberuehrt=' || case when n=0 then 'ja' else 'nein '||n end || '; ';

  reset role;
  update public.office_terminplan_instances set is_archived=true where id=plan;
  perform pg_temp.schiebe('{t1}',30);
  r := r || 'archivierter_plan=' || pg_temp.sagt(1) || '; ';

  if r is distinct from erwartet then raise exception E'office_karten_folgen acceptance failed\n got: %\nwant: %', r, erwartet; end if;

  -- Niemand ruft die Hilfen von außen auf.
  select string_agg(f||' '||x, ', ') into t from unnest(array['private.office_plan_vorgaenge(jsonb)','private.office_plan_tage(jsonb,jsonb)','private.office_karten_folgen()']) f, unnest(array['anon','authenticated','service_role']) x
   where has_function_privilege(x,f,'execute');
  if t is not null then raise exception 'zu viele Rechte: %', t; end if;
  raise notice 'office_karten_folgen: in Ordnung';
end
$test$;
rollback;
