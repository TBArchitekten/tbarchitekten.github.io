-- Abnahme · Samantha erfährt, was sich in der Kostenberechnung und bei den Produkten eines Projekts ändert (Migration
-- office_kosten_produkte_ereignisse). Erfundene Personen, ein erfundenes Projekt und Produkt; alles wird zurückgerollt.
-- A ist im Team, B nicht. Geprüft wird:
--  · Kostenberechnung angelegt: Ereignis «neu»; von Hand geändert: Person, mit der Position (KG, Bezeichnung, alt → neu);
--  · über office_kosten_ki_speichern: neue Revision zurück, Ereignis «ki» mit der Anfrage, neue und geänderte Positionen,
--    eine entfallene Kostengruppe und der neue Kostenstand; falsche Revision und B: nichts geändert;
--  · danach gilt wieder «Person» (fällt mit der ersten Handänderung zusammen, nie mit der Änderung der KI);
--  · Produkt im Projekt vorgesehen, Stand und Räume geändert, entfernt: drei Ereignisse mit Produkt und Hersteller.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('f9500000-0000-4000-8000-00000000000a','authenticated','authenticated','kp-a@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9500000-0000-4000-8000-00000000000b','authenticated','authenticated','kp-b@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('f9500000-0000-4000-8000-00000000000a','kp-a@example.invalid','Kosten A','member',true,false),
 ('f9500000-0000-4000-8000-00000000000b','kp-b@example.invalid','Kosten B','member',true,false);
insert into public.office_projects(id,number,name,status) values ('f9500000-0000-4000-8000-0000000000e1','9903','Testhaus Kosten','aktiv');
insert into public.office_project_members(project_id,user_id,added_by) values
 ('f9500000-0000-4000-8000-0000000000e1','f9500000-0000-4000-8000-00000000000a','f9500000-0000-4000-8000-00000000000a');
insert into public.office_produkte(id,kategorie,name,hersteller,created_by) values
 ('f9500000-0000-4000-8000-0000000000c1','bodenbelag','Parkett Eiche','Bauwerk','f9500000-0000-4000-8000-00000000000a');

do $test$
declare
  r text := ''; t text; n integer; rev bigint;
  p constant uuid := 'f9500000-0000-4000-8000-0000000000e1';
  kb constant uuid := 'f9500000-0000-4000-8000-0000000000d1';
  v uuid;
  sub constant text := '{"sub":"%s","role":"authenticated"}';
  stand constant jsonb := '{"kostenstand":"2026-Q3","gruppen":{},"positionen":['
    || '{"id":"p1","kg":"335","titel":"Außenwand","modus":"menge","menge":"100","einheit":"m²","kennwert":{"art":"bki","wert":"450"}},'
    || '{"id":"p2","kg":"352","titel":"Parkett","modus":"menge","menge":"80","einheit":"m²","kennwert":{"art":"angebot","wert":"95"}}]}';
  erwartet constant text :=
       'neu=person|Kostenberechnung LPH3; hand=person|KG 335 Außenwand|100|120|-; '
    || 'ki=1|ki|Preis aus dem Angebot übernehmen und Innenwände entfallen lassen.|95|110|KG 362 Dach|"offen"|"entfaellt"|2026-Q4; '
    || 'falsche_revision=0; B=0; danach=1|1|1|130; '
    || 'produkt=neu|Parkett Eiche · Bauwerk|PA-01|vorgeschlagen; geaendert=vorgeschlagen|freigegeben|Wohnen; weg=geloescht; '
    || 'bereiche=kosten:3,produkte:3; ';
begin
  perform set_config('request.jwt.claims', format(sub, 'f9500000-0000-4000-8000-00000000000a'), true);
  execute 'set local role authenticated';
  insert into public.office_kosten_instances(id,project_id,template_version,project_number,project_name,phase,owner_id,state)
    values (kb, p, 'k1', '9903', 'Testhaus Kosten', 'LPH3', 'f9500000-0000-4000-8000-00000000000a', stand);
  select quelle||'|'||titel into t from public.office_projekt_ereignisse where project_id=p and bereich='kosten' and art='neu';
  r := r || 'neu=' || coalesce(t,'-') || '; ';
  -- Von Hand: Menge der Außenwand 100 → 120.
  update public.office_kosten_instances set state = jsonb_set(state, '{positionen,0,menge}', '"120"') where id = kb;
  select quelle||'|'||(details->'p1'->>'name')||'|'||(details->'p1'->'alt'->>'menge')||'|'||(details->'p1'->'neu'->>'menge')||'|'||coalesce(details->>'_anfrage','-')
    into t from public.office_projekt_ereignisse where project_id=p and bereich='kosten' and art='geaendert' order by id desc limit 1;
  r := r || 'hand=' || coalesce(t,'-') || '; ';
  -- Die KI nach Freigabe: Einheitspreis Parkett 95 → 110, neue Position Dach, KG 342 entfällt, neuer Kostenstand.
  select server_revision into rev from public.office_kosten_instances where id = kb;
  select count(*) into n from public.office_kosten_ki_speichern(kb,
    jsonb_set(jsonb_set(jsonb_set(jsonb_set((select state from public.office_kosten_instances where id = kb),
      '{positionen,1,kennwert,wert}', '"110"'),
      '{positionen,2}', '{"id":"p3","kg":"362","titel":"Dach","modus":"betrag","betrag":"18000","kennwert":{"art":"ki"}}'),
      '{gruppen,342}', '{"status":"entfaellt","notiz":""}'),
      '{kostenstand}', '"2026-Q4"'),
    rev, E'  Preis aus dem Angebot übernehmen\n und Innenwände entfallen lassen.  ') x where x.server_revision = rev + 1;
  select quelle||'|'||(details->>'_anfrage')||'|'||(details->'p2'->'alt'->>'ep')||'|'||(details->'p2'->'neu'->>'ep')||'|'||
         (details->'p3'->>'name')||'|'||(details->'kg:342'->'alt'->'status')::text||'|'||(details->'kg:342'->'neu'->'status')::text||'|'||
         (details->'_kostenstand'->>'neu')
    into t from public.office_projekt_ereignisse where project_id=p and bereich='kosten' and quelle='ki' order by id desc limit 1;
  r := r || 'ki=' || n || '|' || coalesce(t,'-') || '; ';
  select count(*) into n from public.office_kosten_ki_speichern(kb, '{"positionen":[]}', rev, 'Alles löschen');
  r := r || 'falsche_revision=' || n || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', format(sub, 'f9500000-0000-4000-8000-00000000000b'), true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_kosten_ki_speichern(kb, '{"positionen":[]}', rev + 1, 'Fremd');
  r := r || 'B=' || n || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', format(sub, 'f9500000-0000-4000-8000-00000000000a'), true);
  execute 'set local role authenticated';
  update public.office_kosten_instances set state = jsonb_set(state, '{positionen,0,menge}', '"130"') where id = kb;
  select count(*) filter (where quelle='ki')||'|'||count(*) filter (where quelle='person' and art='geaendert')||'|'||
         count(*) filter (where art='neu')||'|'||coalesce(max(details->'p1'->'neu'->>'menge') filter (where quelle='person' and art='geaendert'),'-') into t
    from public.office_projekt_ereignisse where project_id=p and bereich='kosten';
  r := r || 'danach=' || coalesce(t,'-') || '; ';
  -- Produkte im Projekt.
  insert into public.office_produkt_verwendungen(produkt_id,projekt_id,code,status) values ('f9500000-0000-4000-8000-0000000000c1', p, 'PA-01', 'vorgeschlagen')
    returning id into v;
  select art||'|'||titel||'|'||(details->>'code')||'|'||(details->>'status') into t
    from public.office_projekt_ereignisse where project_id=p and bereich='produkte' order by id desc limit 1;
  r := r || 'produkt=' || coalesce(t,'-') || '; ';
  update public.office_produkt_verwendungen set status = 'freigegeben', raeume = 'Wohnen' where id = v;
  select (details->'status'->>'alt')||'|'||(details->'status'->>'neu')||'|'||(details->'raeume'->>'neu') into t
    from public.office_projekt_ereignisse where project_id=p and bereich='produkte' and art='geaendert' order by id desc limit 1;
  r := r || 'geaendert=' || coalesce(t,'-') || '; ';
  delete from public.office_produkt_verwendungen where id = v;
  select art into t from public.office_projekt_ereignisse where project_id=p and bereich='produkte' order by id desc limit 1;
  r := r || 'weg=' || coalesce(t,'-') || '; ';
  execute 'reset role';
  select string_agg(b||':'||c, ',' order by b) into t
    from (select bereich b, count(*) c from public.office_projekt_ereignisse where project_id=p group by bereich) x;
  r := r || 'bereiche=' || coalesce(t,'-') || '; ';
  if r <> erwartet then
    raise exception E'office_kosten_produkte_ereignisse acceptance failed\n got: %\nwant: %', r, erwartet;
  end if;
  raise notice 'office_kosten_produkte_ereignisse acceptance ok: %', r;
end
$test$;

rollback;
