-- Abnahme · Musterabgleich (Migration office_muster_abgleich). Erfundene Personen, Projekte und Karten; alles wird
-- zurückgerollt. A leitet das Projekt (mit iPhone), B ist im Team, C nicht, D übernimmt später die Leitung (ohne Gerät).
-- Geprüft wird:
--  · der Lauf legt Befunde ab und schreibt A eine Nachricht (kanonisch, mit Vorschlag) und eine Mitteilung; ein zweiter
--    Lauf mit denselben Befunden legt nichts doppelt an und schreibt nichts mehr;
--  · das Team liest, C nicht; niemand schreibt direkt; B (nicht Projektleitung) darf weder übernehmen noch ablehnen;
--  · A übernimmt: nur der Text ändert sich, Häkchen, Reihenfolge und eigene Punkte bleiben; steht in der Karte inzwischen
--    ein anderer Text, bleibt er; nach allen Entscheidungen zeigt die Nachricht «übernommen»;
--  · was nicht mehr stimmt, schließt der Lauf, und die Nachricht heißt «überholt»;
--  · bei einem Wechsel der Projektleitung liegt der offene Vorschlag bei D (in D's Gespräch), die Nachricht an A verliert
--    ihren Knopf; D ohne Gerät bekommt keine Mitteilung;
--  · mehr als 30 Punkte: die Nachricht trägt 30, der Rest kommt im nächsten Lauf.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('f9600000-0000-4000-8000-00000000000a','authenticated','authenticated','muster-a@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9600000-0000-4000-8000-00000000000b','authenticated','authenticated','muster-b@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9600000-0000-4000-8000-00000000000c','authenticated','authenticated','muster-c@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9600000-0000-4000-8000-00000000000d','authenticated','authenticated','muster-d@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('f9600000-0000-4000-8000-00000000000a','muster-a@example.invalid','Muster A','member',true,false),
 ('f9600000-0000-4000-8000-00000000000b','muster-b@example.invalid','Muster B','member',true,false),
 ('f9600000-0000-4000-8000-00000000000c','muster-c@example.invalid','Muster C','member',true,false),
 ('f9600000-0000-4000-8000-00000000000d','muster-d@example.invalid','Muster D','member',true,false);
insert into public.office_projects(id,number,name,status,projektleiter_id) values
 ('f9600000-0000-4000-8000-0000000000e1','9904','Testhaus Muster','aktiv','f9600000-0000-4000-8000-00000000000a'),
 ('f9600000-0000-4000-8000-0000000000e2','9905','Testhaus Viele','aktiv','f9600000-0000-4000-8000-00000000000a');
insert into public.office_project_members(project_id,user_id,added_by) values
 ('f9600000-0000-4000-8000-0000000000e1','f9600000-0000-4000-8000-00000000000a','f9600000-0000-4000-8000-00000000000a'),
 ('f9600000-0000-4000-8000-0000000000e1','f9600000-0000-4000-8000-00000000000b','f9600000-0000-4000-8000-00000000000a'),
 ('f9600000-0000-4000-8000-0000000000e1','f9600000-0000-4000-8000-00000000000d','f9600000-0000-4000-8000-00000000000a'),
 ('f9600000-0000-4000-8000-0000000000e2','f9600000-0000-4000-8000-00000000000a','f9600000-0000-4000-8000-00000000000a');
insert into public.office_push_geraete(user_id,geraet_id,apns_token,umgebung,bundle_id,schluessel)
values ('f9600000-0000-4000-8000-00000000000a','geraet-muster-a',repeat('cd',32),'production','com.example.office','k');
-- D hat schon ein Gespräch mit dem Assistenten; dorthin gehört die Nachricht nach dem Wechsel.
insert into public.conversations(id,user_id,app_scope,origin_kind,title,mode,metadata)
values ('f9600000-0000-4000-8000-0000000000c4','f9600000-0000-4000-8000-00000000000d','isabella','global','Assistent','memory','{"app":"romy"}');
-- Karte 1: zwei Punkte aus der Bibliothek (einer abgehakt) und ein eigener; Karte 2: zwei Punkte; Karte 3 (anderes
-- Projekt): 31 Punkte.
insert into public.isabella_tasks(id,user_id,project_id,title,checklist,metadata) values
 ('f9600000-0000-4000-8000-0000000000a1','f9600000-0000-4000-8000-00000000000a','f9600000-0000-4000-8000-0000000000e1','Grundlagen prüfen',
  '[{"id":"L3.TST.1-01","text":"Alte Fassung eins","done":true},{"id":"eigen1","text":"Eigener Punkt","done":false},{"id":"L3.TST.1-02","text":"Alte Fassung zwei","done":false}]',
  '{"source":"lph3-aufgabenbibliothek","office_planner":{"task_code":"L3.TST.1"}}'),
 ('f9600000-0000-4000-8000-0000000000a2','f9600000-0000-4000-8000-00000000000a','f9600000-0000-4000-8000-0000000000e1','Abstimmung',
  '[{"id":"L3.TST.2-01","text":"Alte Fassung drei","done":false},{"id":"L3.TST.2-02","text":"Alte Fassung vier","done":false}]',
  '{"source":"lph3-aufgabenbibliothek","office_planner":{"task_code":"L3.TST.2"}}');
insert into public.isabella_tasks(id,user_id,project_id,title,checklist,metadata)
select 'f9600000-0000-4000-8000-0000000000a3','f9600000-0000-4000-8000-00000000000a','f9600000-0000-4000-8000-0000000000e2','Viele Punkte',
       jsonb_agg(jsonb_build_object('id','L3.VIE.1-'||lpad(i::text,2,'0'),'text','Alt '||i,'done',false) order by i),
       '{"source":"lph3-aufgabenbibliothek","office_planner":{"task_code":"L3.VIE.1"}}'
  from generate_series(1,31) i;

do $test$
declare
  r text := ''; t text; n integer; j jsonb;
  p constant uuid := 'f9600000-0000-4000-8000-0000000000e1';
  a constant text := 'f9600000-0000-4000-8000-00000000000a';
  b constant text := 'f9600000-0000-4000-8000-00000000000b';
  c constant text := 'f9600000-0000-4000-8000-00000000000c';
  d constant text := 'f9600000-0000-4000-8000-00000000000d';
  k1 constant uuid := 'f9600000-0000-4000-8000-0000000000a1';
  k2 constant uuid := 'f9600000-0000-4000-8000-0000000000a2';
  sub constant text := '{"sub":"%s","role":"authenticated"}';
  befunde jsonb := jsonb_build_array(
    jsonb_build_object('task_id',k1,'punkt_id','L3.TST.1-01','alt','Alte Fassung eins','neu','Neue Fassung eins','abgehakt',true,'schluessel',repeat('1',40)),
    jsonb_build_object('task_id',k1,'punkt_id','L3.TST.1-02','alt','Alte Fassung zwei','neu','Neue Fassung zwei','abgehakt',false,'schluessel',repeat('2',40)),
    jsonb_build_object('task_id',k2,'punkt_id','L3.TST.2-01','alt','Alte Fassung drei','neu','Neue Fassung drei','abgehakt',false,'schluessel',repeat('3',40)));
  i1 uuid; i2 uuid; i3 uuid; m1 uuid; m2 uuid; m3 uuid;
  erwartet constant text :=
       'lauf1={"neu": 3, "geschlossen": 0, "nachrichten": 1}; nachricht=3|1|project|system|muster_abgleich; '
    || 'text=bei 3 Prüfpunkten in 2 Karten; mitteilung=1|hinweis|romy; lauf2={"neu": 0, "geschlossen": 0, "nachrichten": 0}; '
    || 'B_liest=3; C_liest=0; B_schreibt=nein; B_uebernimmt=nein; B_lehnt_ab=nein; '
    || 'A_uebernimmt={"uebernommen": 1, "nicht_mehr_aktuell": 0}; karte=Neue Fassung eins|true|Eigener Punkt|Alte Fassung zwei|L3.TST.1-01,eigen1,L3.TST.1-02; '
    || 'geaendert={"uebernommen": 0, "nicht_mehr_aktuell": 1}|Von Hand geändert; offen_vor_ablehnen=-; abgelehnt=1|applied_verified; '
    || 'neu_und_weg=1|superseded; wechsel=superseded|D:1|f9600000-0000-4000-8000-0000000000c4|D_push=0; '
    || 'viele=30|Ein weiterer folgt|1; herkunft=2|true; ';
begin
  -- Lauf 1 wie office-muster-abgleich (Dienst).
  select public.office_muster_abgleich_schreiben(befunde, array[k1,k2], '0.3.9-draft · 2026-12-05') into j;
  r := r || 'lauf1=' || j::text || '; ';
  select id into i1 from public.office_muster_abgleich where schluessel = repeat('1',40);
  select id into i2 from public.office_muster_abgleich where schluessel = repeat('2',40);
  select id into i3 from public.office_muster_abgleich where schluessel = repeat('3',40);
  select m.id, jsonb_array_length(m.metadata->'review_proposals'->0->'ids') || '|' || m.exposure_scope_version || '|' || m.exposure_scope_kind
         || '|' || m.provenance_class || '|' || (m.metadata->'review_proposals'->0->>'kind')
    into m1, t from public.conversation_messages m join public.conversations cv on cv.id = m.conversation_id
   where m.user_id = a::uuid and cv.app_scope = 'isabella' and m.metadata->>'source' = 'muster_abgleich' and m.metadata->>'project_id' = p::text;
  r := r || 'nachricht=' || coalesce(t, '-') || '; ';
  select substring(content from 'bei \d+ Prüfpunkten in \d+ Karten') into t from public.conversation_messages where id = m1;
  r := r || 'text=' || coalesce(t, '-') || '; ';
  select count(*) || '|' || max(art) || '|' || max(ziel) into t from public.office_push_nachrichten where dedupe = 'muster:' || m1::text;
  r := r || 'mitteilung=' || t || '; ';
  -- Lauf 2 mit denselben Befunden (der Lauf 1 der Karten 3 wird hier nicht betrachtet).
  select public.office_muster_abgleich_schreiben(befunde, array[k1,k2], '0.3.9-draft · 2026-12-05') into j;
  r := r || 'lauf2=' || j::text || '; ';

  -- Lesen und Schreiben.
  perform set_config('request.jwt.claims', format(sub, b), true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_muster_abgleich where project_id = p;
  r := r || 'B_liest=' || n || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', format(sub, c), true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_muster_abgleich where project_id = p;
  r := r || 'C_liest=' || n || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', format(sub, b), true);
  execute 'set local role authenticated';
  begin
    update public.office_muster_abgleich set status = 'uebernommen' where id = i1;
    r := r || 'B_schreibt=ja; ';
  exception when insufficient_privilege then r := r || 'B_schreibt=nein; ';
  end;
  begin
    perform public.office_muster_uebernehmen(array[i1]);
    r := r || 'B_uebernimmt=ja; ';
  exception when insufficient_privilege then r := r || 'B_uebernimmt=nein; ';
  end;
  begin
    perform public.office_muster_ablehnen(array[i3]);
    r := r || 'B_lehnt_ab=ja; ';
  exception when insufficient_privilege then r := r || 'B_lehnt_ab=nein; ';
  end;
  execute 'reset role';

  -- A übernimmt Punkt 1: nur der Text, Häkchen und Reihenfolge bleiben, der eigene Punkt auch.
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  select public.office_muster_uebernehmen(array[i1]) into j;
  r := r || 'A_uebernimmt=' || j::text || '; ';
  execute 'reset role';
  select (checklist->0->>'text') || '|' || (checklist->0->>'done') || '|' || (checklist->1->>'text') || '|' || (checklist->2->>'text') || '|'
         || (select string_agg(e->>'id', ',' order by o) from jsonb_array_elements(checklist) with ordinality x(e, o))
    into t from public.isabella_tasks where id = k1;
  r := r || 'karte=' || t || '; ';
  -- Punkt 2 ist inzwischen von Hand geändert: er bleibt, der Vorschlag ist erledigt.
  update public.isabella_tasks set checklist = jsonb_set(checklist, '{2,text}', '"Von Hand geändert"') where id = k1;
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  select public.office_muster_uebernehmen(array[i2]) into j;
  r := r || 'geaendert=' || j::text || '|';
  execute 'reset role';
  select checklist->2->>'text' into t from public.isabella_tasks where id = k1;
  r := r || t || '; ';
  select coalesce(metadata->>'review_state', '-') into t from public.conversation_messages where id = m1;
  r := r || 'offen_vor_ablehnen=' || t || '; ';
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  select public.office_muster_ablehnen(array[i3]) into n;
  execute 'reset role';
  select metadata->>'review_state' into t from public.conversation_messages where id = m1;
  r := r || 'abgelehnt=' || n || '|' || t || '; ';

  -- Ein neuer Befund an Karte 2, im nächsten Lauf nicht mehr da: geschlossen, die Nachricht heißt «überholt».
  select public.office_muster_abgleich_schreiben(jsonb_build_array(jsonb_build_object('task_id',k2,'punkt_id','L3.TST.2-02',
           'alt','Alte Fassung vier','neu','Neue Fassung vier','abgehakt',false,'schluessel',repeat('4',40))), array[k2], 'x') into j;
  select nachricht_id into m2 from public.office_muster_abgleich where schluessel = repeat('4',40);
  select public.office_muster_abgleich_schreiben('[]'::jsonb, array[k2], 'x') into j;
  select (j->>'geschlossen') || '|' || (select metadata->>'review_state' from public.conversation_messages where id = m2) into t;
  r := r || 'neu_und_weg=' || t || '; ';

  -- Wechsel der Projektleitung: ein offener Befund wandert von A zu D.
  select public.office_muster_abgleich_schreiben(jsonb_build_array(jsonb_build_object('task_id',k2,'punkt_id','L3.TST.2-02',
           'alt','Alte Fassung vier','neu','Noch eine Fassung vier','abgehakt',false,'schluessel',repeat('5',40))), array[k2], 'x') into j;
  select nachricht_id into m3 from public.office_muster_abgleich where schluessel = repeat('5',40);
  update public.office_projects set projektleiter_id = d::uuid where id = p;
  select public.office_muster_abgleich_schreiben(jsonb_build_array(jsonb_build_object('task_id',k2,'punkt_id','L3.TST.2-02',
           'alt','Alte Fassung vier','neu','Noch eine Fassung vier','abgehakt',false,'schluessel',repeat('5',40))), array[k2], 'x') into j;
  select (select metadata->>'review_state' from public.conversation_messages where id = m3) || '|D:'
         || (select count(*) from public.conversation_messages m join public.office_muster_abgleich x on x.nachricht_id = m.id
              where x.schluessel = repeat('5',40) and m.user_id = d::uuid) || '|'
         || (select m.conversation_id::text from public.conversation_messages m join public.office_muster_abgleich x on x.nachricht_id = m.id
              where x.schluessel = repeat('5',40)) || '|D_push='
         || (select count(*) from public.office_push_nachrichten where user_id = d::uuid)
    into t;
  r := r || 'wechsel=' || t || '; ';

  -- Viele Punkte: die Nachricht trägt 30; der nächste Lauf legt den letzten vor.
  select jsonb_agg(jsonb_build_object('task_id','f9600000-0000-4000-8000-0000000000a3','punkt_id','L3.VIE.1-'||lpad(i::text,2,'0'),
           'alt','Alt '||i,'neu','Neu '||i,'abgehakt',false,'schluessel',lpad(to_hex(1000+i),40,'a'))) into j
    from generate_series(1,31) i;
  perform public.office_muster_abgleich_schreiben(j, array['f9600000-0000-4000-8000-0000000000a3'::uuid], 'x');
  select jsonb_array_length(m.metadata->'review_proposals'->0->'ids') || '|' || substring(m.content from 'Ein weiterer folgt')
    into t from public.conversation_messages m where m.metadata->>'project_id' = 'f9600000-0000-4000-8000-0000000000e2';
  perform public.office_muster_abgleich_schreiben(j, array['f9600000-0000-4000-8000-0000000000a3'::uuid], 'x');
  select t || '|' || count(*) into t from public.conversation_messages m
   where m.metadata->>'project_id' = 'f9600000-0000-4000-8000-0000000000e2' and jsonb_array_length(m.metadata->'review_proposals'->0->'ids') = 1;
  r := r || 'viele=' || t || '; ';

  -- Karten der LPH 1 und 2 und Karten je Vergabe (23.12.2026): Beide werden angenommen, und die Nachricht nennt beide Bibliotheken.
  insert into public.isabella_tasks(id,user_id,project_id,title,checklist,metadata) values
   ('f9600000-0000-4000-8000-0000000000a5','f9600000-0000-4000-8000-00000000000a','f9600000-0000-4000-8000-0000000000e2','Bedarf klären','[{"id":"L1.BED.1-01","text":"Alt","done":false}]','{"source":"lph2-aufgabenbibliothek","office_planner":{"task_code":"L1.BED.1"}}'),
   ('f9600000-0000-4000-8000-0000000000a6','f9600000-0000-4000-8000-00000000000a','f9600000-0000-4000-8000-0000000000e2','Leistungsverzeichnis · Fenster','[{"id":"L6.MEN.1-01","text":"Alt","done":false}]','{"source":"lph67-aufgabenbibliothek","office_planner":{"task_code":"VE05.S2"}}');
  update public.office_muster_abgleich set status = 'erledigt', erledigt_grund = 'nicht_mehr_aktuell', erledigt_am = now() where project_id = 'f9600000-0000-4000-8000-0000000000e2' and status = 'offen';
  select public.office_muster_abgleich_schreiben(jsonb_build_array(
    jsonb_build_object('task_id','f9600000-0000-4000-8000-0000000000a5','punkt_id','L1.BED.1-01','alt','Alt','neu','Neu eins','abgehakt',false,'schluessel',repeat('6',40)),
    jsonb_build_object('task_id','f9600000-0000-4000-8000-0000000000a6','punkt_id','L6.MEN.1-01','alt','Alt','neu','Neu zwei','abgehakt',false,'schluessel',repeat('7',40))), array['f9600000-0000-4000-8000-0000000000a5','f9600000-0000-4000-8000-0000000000a6']::uuid[], 'x') into j;
  select (j->>'neu') || '|' || (m.content like 'Die Aufgabenbibliotheken LPH 1 und 2, LPH 6 und 7 haben neue Fassungen.%')::text into t
    from public.conversation_messages m join public.office_muster_abgleich x on x.nachricht_id = m.id where x.schluessel = repeat('6',40);
  r := r || 'herkunft=' || coalesce(t, 'nichts') || '; ';

  if r <> erwartet then
    raise exception E'office_muster_abgleich acceptance failed\n got: %\nwant: %', r, erwartet;
  end if;
  raise notice 'office_muster_abgleich acceptance ok: %', r;
end
$test$;
rollback;
