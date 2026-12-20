-- Abnahme · Vergaben (Migration office_vergaben, 19.12.2026). Erfundene Personen und ein erfundenes Projekt; alles wird
-- zurückgerollt. A ist im Projektteam, B ist Mitglied des Office, aber nicht im Team. Geprüft wird:
--  · anlegen nur Team (A), nicht B; lesen das ganze Office (B sieht sie); fortschreiben nur A, B ändert nichts;
--  · jede Änderung erhöht die Revision; Projekt und Ersteller bleiben unveränderlich;
--  · Ereignisse im Bereich «kosten»: neu; geändert nur, wenn Positionen, Angebote oder Vorschlag sich ändern, nicht bei
--    einem anderen Text;
--  · Stände: A hält fest, B nicht, B liest sie;
--  · löschen: B nicht, A (angelegt) ja.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('f9700000-0000-4000-8000-00000000000a','authenticated','authenticated','vg-a@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9700000-0000-4000-8000-00000000000b','authenticated','authenticated','vg-b@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('f9700000-0000-4000-8000-00000000000a','vg-a@example.invalid','Vergabe A','member',true,false),
 ('f9700000-0000-4000-8000-00000000000b','vg-b@example.invalid','Vergabe B','member',true,false);
insert into public.office_projects(id,number,name,status) values ('f9700000-0000-4000-8000-0000000000e1','9905','Testhaus Vergabe','aktiv');
insert into public.office_project_members(project_id,user_id,added_by) values
 ('f9700000-0000-4000-8000-0000000000e1','f9700000-0000-4000-8000-00000000000a','f9700000-0000-4000-8000-00000000000a');

do $test$
declare
  r text := ''; t text; n integer; rev bigint;
  p constant uuid := 'f9700000-0000-4000-8000-0000000000e1';
  vg constant uuid := 'f9700000-0000-4000-8000-0000000000d1';
  a constant text := 'f9700000-0000-4000-8000-00000000000a';
  b constant text := 'f9700000-0000-4000-8000-00000000000b';
  sub constant text := '{"sub":"%s","role":"authenticated"}';
  stand constant jsonb := '{"schema":"tba.office.vergabe.v1","lv":{"titel":"Fenster","ve":"05","bereiche":[{"id":"b1","oz":"01","titel":"Fenster",'
    || '"positionen":[{"id":"p1","oz":"0010","kurztext":"Fenster","menge":"2","einheit":"St","ep":"100"}],"bereiche":[]}]},"angebote":[],"vergabe":{}}';
  erwartet constant text :=
       'anlegen_A=1; reiter_A=1; anlegen_B=nein; lesen_B=1; aendern_B=0; aendern_A=1|2; projekt_fest=ja; neu=person|Vergabe VE 05 Fenster; '
    || 'text_ereignisse=0; angebote=Vergabe VE 05 Fenster: Angebote|0|1; positionen=1|2; vorschlag=-|Bieter Eins; '
    || 'stand_A=1; stand_B=nein; staende_B=1; loeschen_B=0; loeschen_A=1; ';
begin
  -- A legt an (Team).
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  insert into public.office_vergaben(id,project_id,titel,ve,owner_id,state) values (vg,p,'VE 05 Fenster','05',a::uuid,stand);
  select count(*) into n from public.office_vergaben where id = vg;
  r := r || 'anlegen_A=' || n || '; ';
  -- Den Reiter «Vergabe» in Work nimmt A auf (Abschnitt seit 20.12.2026 erlaubt).
  insert into public.office_project_abschnitte(project_id,abschnitt,created_by) values (p,'vergabe',a::uuid);
  select count(*) into n from public.office_project_abschnitte where project_id = p and abschnitt = 'vergabe';
  r := r || 'reiter_A=' || n || '; ';
  execute 'reset role';
  -- B ist nicht im Team: anlegen nicht, lesen ja, ändern nicht.
  perform set_config('request.jwt.claims', format(sub, b), true);
  execute 'set local role authenticated';
  begin
    insert into public.office_vergaben(project_id,titel,owner_id,state) values (p,'Fremd',b::uuid,'{}');
    r := r || 'anlegen_B=ja; ';
  exception when insufficient_privilege then r := r || 'anlegen_B=nein; ';
  end;
  select count(*) into n from public.office_vergaben where id = vg;
  r := r || 'lesen_B=' || n || '; ';
  with u as (update public.office_vergaben set titel = 'Übernommen' where id = vg returning 1) select count(*) into n from u;
  r := r || 'aendern_B=' || n || '; ';
  execute 'reset role';
  -- A schreibt fort: ein anderer Kurztext; die Revision steigt; Projekt bleibt; kein Ereignis «geändert» für einen Text.
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  with u as (update public.office_vergaben set state = jsonb_set(state, '{lv,bereiche,0,positionen,0,kurztext}', '"Fenster, zweiflügelig"')
              where id = vg and server_revision = 1 returning server_revision) select count(*), max(server_revision) into n, rev from u;
  r := r || 'aendern_A=' || n || '|' || rev || '; ';
  begin
    update public.office_vergaben set project_id = gen_random_uuid() where id = vg;
    r := r || 'projekt_fest=nein; ';
  exception when others then r := r || 'projekt_fest=ja; ';
  end;
  select quelle||'|'||titel into t from public.office_projekt_ereignisse where project_id=p and bereich='vergabe' and art='neu';
  r := r || 'neu=' || coalesce(t,'-') || '; ';
  select count(*) into n from public.office_projekt_ereignisse where project_id=p and bereich='vergabe' and art='geaendert';
  r := r || 'text_ereignisse=' || n || '; ';
  -- Ein Angebot dazu: Ereignis mit Zahl der Angebote 0 → 1.
  update public.office_vergaben set state = jsonb_set(state, '{angebote}', '[{"datei":"A.x84","gaeb":{"phase":"X84"}}]') where id = vg;
  select (details->'angebote'->>'name')||'|'||(details->'angebote'->'alt'->>'menge')||'|'||(details->'angebote'->'neu'->>'menge') into t
    from public.office_projekt_ereignisse where project_id=p and bereich='vergabe' and art='geaendert' order by id desc limit 1;
  r := r || 'angebote=' || coalesce(t,'-') || '; ';
  -- Eine Position mehr (im selben Ereignis, binnen zehn Minuten zusammengefasst) und der Vorschlag.
  update public.office_vergaben set state = jsonb_set(state, '{lv,bereiche,0,positionen}',
    (state #> '{lv,bereiche,0,positionen}') || '[{"id":"p2","oz":"0020","kurztext":"Tür","menge":"1","einheit":"St","ep":"50"}]'::jsonb) where id = vg;
  update public.office_vergaben set state = jsonb_set(state, '{vergabe}', '{"vorschlagDatei":"A.x84","vorschlagName":"Bieter Eins"}') where id = vg;
  select (details->'positionen'->'alt'->>'menge')||'|'||(details->'positionen'->'neu'->>'menge') into t
    from public.office_projekt_ereignisse where project_id=p and bereich='vergabe' and art='geaendert' order by id desc limit 1;
  r := r || 'positionen=' || coalesce(t,'-') || '; ';
  select coalesce(details->'vorschlag'->'alt'->>'status','-')||'|'||(details->'vorschlag'->'neu'->>'status') into t
    from public.office_projekt_ereignisse where project_id=p and bereich='vergabe' and art='geaendert' order by id desc limit 1;
  r := r || 'vorschlag=' || coalesce(t,'-') || '; ';
  -- Stände: A hält fest.
  select server_revision into rev from public.office_vergaben where id = vg;
  insert into public.office_vergabe_versions(vergabe_id,label,state,server_revision,created_by) values (vg,'Vor dem Vorschlag',stand,rev,a::uuid);
  select count(*) into n from public.office_vergabe_versions where vergabe_id = vg;
  r := r || 'stand_A=' || n || '; ';
  execute 'reset role';
  -- B hält keinen Stand fest, liest aber die Stände.
  perform set_config('request.jwt.claims', format(sub, b), true);
  execute 'set local role authenticated';
  begin
    insert into public.office_vergabe_versions(vergabe_id,label,state,server_revision,created_by) values (vg,'Fremd',stand,1,b::uuid);
    r := r || 'stand_B=ja; ';
  exception when insufficient_privilege then r := r || 'stand_B=nein; ';
  end;
  select count(*) into n from public.office_vergabe_versions where vergabe_id = vg;
  r := r || 'staende_B=' || n || '; ';
  -- Löschen: B nicht.
  with d as (delete from public.office_vergaben where id = vg returning 1) select count(*) into n from d;
  r := r || 'loeschen_B=' || n || '; ';
  execute 'reset role';
  -- A (hat sie angelegt) ja.
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  with d as (delete from public.office_vergaben where id = vg returning 1) select count(*) into n from d;
  r := r || 'loeschen_A=' || n || '; ';
  execute 'reset role';
  if r <> erwartet then
    raise exception E'office_vergaben acceptance failed\n got: %\nwant: %', r, erwartet;
  end if;
  raise notice 'office_vergaben acceptance ok: %', r;
end
$test$;

rollback;
