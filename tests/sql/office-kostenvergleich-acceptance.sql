-- Abnahme · Kostenvergleich (Migration office_kostenvergleich). Erfundene Personen und ein erfundenes Projekt; alles
-- wird zurückgerollt. A ist im Projektteam, B ist Mitglied des Office, aber nicht im Team. Geprüft wird:
--  · anlegen nur Team (A), nicht B; lesen das ganze Office (B sieht ihn); fortschreiben nur A, B ändert nichts;
--  · jede Änderung erhöht die Revision; Projekt und Ersteller bleiben unveränderlich;
--  · Ereignisse im Bereich «kosten»: neu, und je Zeile und Bieter der Betrag alt → neu, der Stand auf Deutsch;
--  · ein übernommener Vorschlag des Assistenten: nur auf die erwartete Revision, nicht für B, und das Ereignis nennt
--    den Assistenten mit der Anfrage;
--  · Stände: A hält fest, B nicht, B liest sie; das Gespräch sieht jede Person nur selbst;
--  · die Prüfung vor dem Assistenten sagt ja für A und B, nein ohne Anmeldung; der Abschnitt «kostenvergleich» in Work;
--  · löschen: B nicht, A (angelegt) ja.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('f9600000-0000-4000-8000-00000000000a','authenticated','authenticated','kv-a@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9600000-0000-4000-8000-00000000000b','authenticated','authenticated','kv-b@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('f9600000-0000-4000-8000-00000000000a','kv-a@example.invalid','Vergleich A','member',true,false),
 ('f9600000-0000-4000-8000-00000000000b','kv-b@example.invalid','Vergleich B','member',true,false);
insert into public.office_projects(id,number,name,status) values ('f9600000-0000-4000-8000-0000000000e1','9904','Testhaus Vergleich','aktiv');
insert into public.office_project_members(project_id,user_id,added_by) values
 ('f9600000-0000-4000-8000-0000000000e1','f9600000-0000-4000-8000-00000000000a','f9600000-0000-4000-8000-00000000000a');

do $test$
declare
  r text := ''; t text; n integer; m integer; rev bigint;
  p constant uuid := 'f9600000-0000-4000-8000-0000000000e1';
  kv constant uuid := 'f9600000-0000-4000-8000-0000000000d1';
  a constant text := 'f9600000-0000-4000-8000-00000000000a';
  b constant text := 'f9600000-0000-4000-8000-00000000000b';
  sub constant text := '{"sub":"%s","role":"authenticated"}';
  stand constant jsonb := '{"schema":"tba.office.kostenvergleich.v1","titel":"Holzbau","bieter":[{"id":"b1","name":"Bieter Eins"},{"id":"b2","name":"Bieter Zwei"}],'
    || '"zeilen":[{"id":"z1","titel":"Außenwände","gruppe":"vergleichbar","werte":{"b1":{"betrag":"1000"},"b2":{"betrag":"1200"}}}]}';
  erwartet constant text :=
       'anlegen_A=1; anlegen_B=nein; lesen_B=1; aendern_B=0; aendern_A=1|2; projekt_fest=ja; '
    || 'neu=person|Kostenvergleich Holzbau; geaendert=Holzbau: Außenwände · Bieter Eins|1000|900; '
    || 'stand=Holzbau: Außenwände · Bieter Zwei|1200|-|nicht angeboten; ki_alt=0; ki_A=1|4; '
    || 'ki_ereignis=ki|Holzbau: Außenwände · Bieter Eins|900|850|Werte das Angebot aus.; stand_A=1; gespraech_A=1; '
    || 'stand_B=nein; ki_B=0; staende_B=1; gespraech_B=1|0; pruefung=true|true|false; abschnitt=1; loeschen_B=0; loeschen_A=1; ';
begin
  -- A legt an (Team).
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  insert into public.office_kostenvergleiche(id,project_id,titel,owner_id,state) values (kv,p,'Holzbau',a::uuid,stand);
  select count(*) into n from public.office_kostenvergleiche where id = kv;
  r := r || 'anlegen_A=' || n || '; ';
  execute 'reset role';
  -- B ist nicht im Team: anlegen nicht, lesen ja, ändern nicht.
  perform set_config('request.jwt.claims', format(sub, b), true);
  execute 'set local role authenticated';
  begin
    insert into public.office_kostenvergleiche(project_id,titel,owner_id,state) values (p,'Fremd',b::uuid,'{}');
    r := r || 'anlegen_B=ja; ';
  exception when insufficient_privilege then r := r || 'anlegen_B=nein; ';
  end;
  select count(*) into n from public.office_kostenvergleiche where id = kv;
  r := r || 'lesen_B=' || n || '; ';
  with u as (update public.office_kostenvergleiche set titel = 'Übernommen' where id = kv returning 1) select count(*) into n from u;
  r := r || 'aendern_B=' || n || '; ';
  execute 'reset role';
  -- A schreibt fort: Betrag von Bieter Eins 1000 → 900; die Revision steigt; Projekt bleibt.
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  with u as (update public.office_kostenvergleiche set state = jsonb_set(state, '{zeilen,0,werte,b1,betrag}', '"900"')
              where id = kv and server_revision = 1 returning server_revision) select count(*), max(server_revision) into n, rev from u;
  r := r || 'aendern_A=' || n || '|' || rev || '; ';
  begin
    update public.office_kostenvergleiche set project_id = gen_random_uuid() where id = kv;
    r := r || 'projekt_fest=nein; ';
  exception when others then r := r || 'projekt_fest=ja; ';
  end;
  select quelle||'|'||titel into t from public.office_projekt_ereignisse where project_id=p and bereich='kosten' and art='neu';
  r := r || 'neu=' || coalesce(t,'-') || '; ';
  select (details->'z1:b1'->>'name')||'|'||(details->'z1:b1'->'alt'->>'betrag')||'|'||(details->'z1:b1'->'neu'->>'betrag') into t
    from public.office_projekt_ereignisse where project_id=p and bereich='kosten' and art='geaendert' order by id desc limit 1;
  r := r || 'geaendert=' || coalesce(t,'-') || '; ';
  -- Bieter Zwei: nicht angeboten, ohne Betrag.
  update public.office_kostenvergleiche set state = jsonb_set(state, '{zeilen,0,werte,b2}', '{"betrag":"","status":"nicht_angeboten"}') where id = kv;
  select (details->'z1:b2'->>'name')||'|'||(details->'z1:b2'->'alt'->>'betrag')||'|'||coalesce(details->'z1:b2'->'neu'->>'betrag','-')||'|'||(details->'z1:b2'->'neu'->>'status') into t
    from public.office_projekt_ereignisse where project_id=p and bereich='kosten' and art='geaendert' order by id desc limit 1;
  r := r || 'stand=' || coalesce(t,'-') || '; ';
  -- Ein übernommener Vorschlag des Assistenten: auf eine alte Revision nichts, auf die aktuelle (3) ja, und das Ereignis
  -- nennt den Assistenten mit der Anfrage.
  select count(*) into n from public.office_kostenvergleich_ki_speichern(kv,
    (select jsonb_set(state, '{zeilen,0,werte,b1,betrag}', '"850"') from public.office_kostenvergleiche where id = kv), 2, 'Alt');
  r := r || 'ki_alt=' || n || '; ';
  select count(*), max(x.server_revision) into n, rev from public.office_kostenvergleich_ki_speichern(kv,
    (select jsonb_set(state, '{zeilen,0,werte,b1,betrag}', '"850"') from public.office_kostenvergleiche where id = kv), 3, E'Werte das\n Angebot aus.') x;
  r := r || 'ki_A=' || n || '|' || rev || '; ';
  select quelle||'|'||(details->'z1:b1'->>'name')||'|'||(details->'z1:b1'->'alt'->>'betrag')||'|'||(details->'z1:b1'->'neu'->>'betrag')||'|'||(details->>'_anfrage') into t
    from public.office_projekt_ereignisse where project_id=p and bereich='kosten' and art='geaendert' order by id desc limit 1;
  r := r || 'ki_ereignis=' || coalesce(t,'-') || '; ';
  -- Stand festhalten und das eigene Gespräch.
  insert into public.office_kostenvergleich_versions(vergleich_id,label,state,server_revision,created_by)
    values (kv,'Stand vor Bietergespräch',stand,3,a::uuid);
  select count(*) into n from public.office_kostenvergleich_versions where vergleich_id = kv;
  r := r || 'stand_A=' || n || '; ';
  insert into public.office_kostenvergleich_dialogue_messages(vergleich_id,user_id,role,body,event_kind)
    values (kv,a::uuid,'user','Welche Teilleistungen fehlen bei Bieter Zwei?','question');
  select count(*) into n from public.office_kostenvergleich_dialogue_messages where vergleich_id = kv;
  r := r || 'gespraech_A=' || n || '; ';
  t := public.office_kostenvergleich_ai_consume_request(kv)::text;
  execute 'reset role';
  -- B: keinen Stand festhalten, aber lesen; ein eigenes Gespräch, das von A sieht B nicht.
  perform set_config('request.jwt.claims', format(sub, b), true);
  execute 'set local role authenticated';
  begin
    insert into public.office_kostenvergleich_versions(vergleich_id,label,state,server_revision,created_by)
      values (kv,'Fremd',stand,3,b::uuid);
    r := r || 'stand_B=ja; ';
  exception when insufficient_privilege then r := r || 'stand_B=nein; ';
  end;
  select count(*) into n from public.office_kostenvergleich_ki_speichern(kv, '{"titel":"Fremd"}'::jsonb, 4, 'Fremd');
  r := r || 'ki_B=' || n || '; ';
  select count(*) into n from public.office_kostenvergleich_versions where vergleich_id = kv;
  r := r || 'staende_B=' || n || '; ';
  insert into public.office_kostenvergleich_dialogue_messages(vergleich_id,user_id,role,body,event_kind)
    values (kv,b::uuid,'user','Eigene Frage','question');
  select count(*), count(*) filter (where user_id = a::uuid) into n, m from public.office_kostenvergleich_dialogue_messages where vergleich_id = kv;
  r := r || 'gespraech_B=' || n || '|' || m || '; ';
  t := t || '|' || public.office_kostenvergleich_ai_consume_request(kv)::text;
  execute 'reset role';
  -- Ohne Anmeldung: nein.
  perform set_config('request.jwt.claims', '', true);
  execute 'set local role authenticated';
  t := t || '|' || public.office_kostenvergleich_ai_consume_request(kv)::text;
  execute 'reset role';
  r := r || 'pruefung=' || t || '; ';
  -- Abschnitt «kostenvergleich» in Work (A im Team).
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  insert into public.office_project_abschnitte(project_id,abschnitt,created_by) values (p,'kostenvergleich',a::uuid);
  select count(*) into n from public.office_project_abschnitte where project_id = p and abschnitt = 'kostenvergleich';
  r := r || 'abschnitt=' || n || '; ';
  execute 'reset role';
  -- Löschen: B nicht, A (hat ihn angelegt) ja.
  perform set_config('request.jwt.claims', format(sub, b), true);
  execute 'set local role authenticated';
  with d as (delete from public.office_kostenvergleiche where id = kv returning 1) select count(*) into n from d;
  r := r || 'loeschen_B=' || n || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  with d as (delete from public.office_kostenvergleiche where id = kv returning 1) select count(*) into n from d;
  r := r || 'loeschen_A=' || n || '; ';
  execute 'reset role';
  if r <> erwartet then
    raise exception E'office_kostenvergleich acceptance failed\n got: %\nwant: %', r, erwartet;
  end if;
  raise notice 'office_kostenvergleich acceptance ok: %', r;
end
$test$;

rollback;
