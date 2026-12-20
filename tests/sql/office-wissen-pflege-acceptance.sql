-- Abnahme · Wissenspflege des Office (Migration office_wissen_pflege). Erfundene Personen, Projekte, Dateien und Listen;
-- alles wird zurückgerollt. A leitet das Projekt P, B ist im Team, C nicht; Q hat weder Leitung noch Team; R ist archiviert.
-- Geprüft wird:
--  · keine Person (auch nicht die Projektleitung) ruft eine der Funktionen auf; nur der Dienst;
--  · ein Lauf beginnt nur, wenn keiner läuft; ein hängender gilt nach 15 Minuten als beendet;
--  · ein Beitrag der Pflege hat keine Person; im archivierten Projekt entsteht nichts;
--  · eine neue Seite trägt die Projektleitung (die Spalte verlangt eine Person) und «pflege»; ihre Beiträge sind
--    eingearbeitet; eine bestehende Seite nur mit dem gelesenen Stand; die frühere Fassung bleibt im Verlauf, auch die
--    einer Person;
--  · ohne Leitung und Team keine neue Seite und kein Vorschlag;
--  · Vorschlag in der Entscheidungsliste (Liste entsteht, Herkunft «Wissenspflege des Office»), nie doppelt;
--  · Entscheidung der Projektleitung nur vorgeschlagen, nie doppelt;
--  · offene Dokumente: mit Lesefassung, älter als 20 Minuten; verarbeitet, schon geteilt oder zweimal gescheitert nicht mehr;
--  · offene Listen: nur Änderungen nach dem letzten Stand und älter als 30 Minuten;
--  · lesen: das Team die Quellen seines Projekts, sonst niemand; Läufe und Pläne nur Administratoren.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('f9800000-0000-4000-8000-00000000000a','authenticated','authenticated','pflege-a@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9800000-0000-4000-8000-00000000000b','authenticated','authenticated','pflege-b@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9800000-0000-4000-8000-00000000000c','authenticated','authenticated','pflege-c@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('f9800000-0000-4000-8000-00000000000a','pflege-a@example.invalid','Pflege A','member',true,false),
 ('f9800000-0000-4000-8000-00000000000b','pflege-b@example.invalid','Pflege B','member',true,false),
 ('f9800000-0000-4000-8000-00000000000c','pflege-c@example.invalid','Pflege C','member',true,false);
insert into public.office_projects(id,number,name,status,projektleiter_id) values
 ('f9800000-0000-4000-8000-0000000000e1','9910','Testhaus Pflege','aktiv','f9800000-0000-4000-8000-00000000000a'),
 ('f9800000-0000-4000-8000-0000000000e2','9911','Testhaus ohne Team','aktiv',null),
 ('f9800000-0000-4000-8000-0000000000e3','9912','Testhaus archiviert','archiviert','f9800000-0000-4000-8000-00000000000a');
insert into public.office_project_members(project_id,user_id,added_by) values
 ('f9800000-0000-4000-8000-0000000000e1','f9800000-0000-4000-8000-00000000000a','f9800000-0000-4000-8000-00000000000a'),
 ('f9800000-0000-4000-8000-0000000000e1','f9800000-0000-4000-8000-00000000000b','f9800000-0000-4000-8000-00000000000a');

do $test$
declare
  r text := ''; t text; n integer; j jsonb; ok boolean;
  p constant uuid := 'f9800000-0000-4000-8000-0000000000e1';
  q constant uuid := 'f9800000-0000-4000-8000-0000000000e2';
  ar constant uuid := 'f9800000-0000-4000-8000-0000000000e3';
  a constant text := 'f9800000-0000-4000-8000-00000000000a';
  b constant text := 'f9800000-0000-4000-8000-00000000000b';
  c constant text := 'f9800000-0000-4000-8000-00000000000c';
  sub constant text := '{"sub":"%s","role":"authenticated"}';
  l1 uuid; l2 uuid; b1 uuid; b2 uuid; s1 uuid; st timestamptz; st2 timestamptz; v1 uuid; e1 uuid; e2 uuid;
  f1 constant uuid := 'f9800000-0000-4000-8000-0000000000f1';
  f2 constant uuid := 'f9800000-0000-4000-8000-0000000000f2';
  d1 constant uuid := 'f9800000-0000-4000-8000-0000000000d1';
  h1 constant text := repeat('a', 64);
  h2 constant text := repeat('b', 64);
  erwartet constant text :=
       'A_darf_nicht=6; lauf=ja|besetzt|fertig|haengend_beendet; beitrag=leer|notiz|1; archiviert=nein; '
    || 'seite_neu=A|true|t|1|null; ohne_basis=40001; falsche_basis=40001; fortgeschrieben=1|true; person=A; nach_person=A; '
    || 'ohne_team=22023|22023; vorschlag=ja|Wissenspflege des Office|A|vorbereitet; doppelt=offener Vorschlag; '
    || 'entscheidung=proposed|A|true|gleich; erledigt=1|0; quelle_einmal=1; '
    || 'dateien=2|neu|geteilt; nach_quelle=1; fehlversuche=0; listen=1|1|0; nach_stand=0; '
    || 'B_liest=1; C_liest=0; B_laeufe=0; B_plaene=0; ';
begin
  -- Keine Person ruft die Funktionen auf, auch nicht die Projektleitung.
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  n := 0;
  begin perform public.office_wissen_pflege_beginnen('nacht'); exception when insufficient_privilege then n := n + 1; end;
  begin perform public.office_wissen_pflege_beitrag(p, 'x', 'y', 'z'); exception when insufficient_privilege then n := n + 1; end;
  begin perform * from public.office_wissen_pflege_seite(p, 'x', repeat('y', 80)); exception when insufficient_privilege then n := n + 1; end;
  begin perform * from public.office_wissen_pflege_vorschlagen(p, '{"thema":"x"}', 'f'); exception when insufficient_privilege then n := n + 1; end;
  begin perform * from public.office_wissen_pflege_offene_dateien(p, 5); exception when insufficient_privilege then n := n + 1; end;
  begin perform public.office_wissen_pflege_quelle(p, 'datei', p, 'x', 'geteilt'); exception when insufficient_privilege then n := n + 1; end;
  r := r || 'A_darf_nicht=' || n || '; ';
  execute 'reset role';

  -- Läufe (als Dienst).
  l1 := public.office_wissen_pflege_beginnen('nacht');
  l2 := public.office_wissen_pflege_beginnen('nacht');
  perform public.office_wissen_pflege_beenden(l1, 'fertig', '{"seiten":1}'::jsonb, null);
  select status into t from public.office_wissen_pflege_laeufe where id = l1;
  r := r || 'lauf=' || case when l1 is not null then 'ja' else 'nein' end || '|' || case when l2 is null then 'besetzt' else 'doppelt' end || '|' || t;
  l2 := public.office_wissen_pflege_beginnen('nacht');
  update public.office_wissen_pflege_laeufe set begonnen_am = now() - interval '20 minutes' where id = l2;
  l1 := public.office_wissen_pflege_beginnen('nacht');
  select status into t from public.office_wissen_pflege_laeufe where id = l2;
  r := r || '|' || case when l1 is not null and t = 'teilweise' then 'haengend_beendet' else 'haengt' end || '; ';
  perform public.office_wissen_pflege_beenden(l1, 'fertig', '{}'::jsonb, null);

  -- Ein Beitrag ohne Person; im archivierten Projekt nichts.
  b1 := public.office_wissen_pflege_beitrag(p, 'Desktop: Protokoll.pdf', 'Stand des Inhalts: 03.12.2026' || chr(10) || 'Fenster Holz-Alu.', 'Desktop: Protokoll.pdf (Wissenspflege)');
  select coalesce(user_id::text, 'leer') || '|' || art || '|' || (select count(*) from public.office_wissen_protokoll pr where pr.ref_id = b1 and pr.user_id is null and pr.art = 'beitrag')
    into t from public.office_wissen_beitraege where id = b1;
  r := r || 'beitrag=' || t || '; ';
  begin perform public.office_wissen_pflege_beitrag(ar, 'x', 'y', 'z'); r := r || 'archiviert=ja; ';
  exception when sqlstate '22023' then r := r || 'archiviert=nein; '; end;

  -- Neue Seite: Projektleitung als Person, «pflege», Beitrag eingearbeitet, Protokoll ohne Person.
  select x.seite_id, x.seite_stand into s1, st from public.office_wissen_pflege_seite(p, 'Fenster', 'Die Fenster werden in Holz-Alu ausgeführt (Desktop: Protokoll.pdf).',
    'Fenster in Holz-Alu.', array[b1], null, 'Wissenspflege: Protokoll eingearbeitet') x;
  select case when m.user_id = a::uuid then 'A' else 'anders' end || '|' || (m.metadata->>'pflege') || '|'
         || case when (select eingearbeitet_am is not null and eingearbeitet_in = array['Fenster'] from public.office_wissen_beitraege where id = b1) then 't' else 'f' end || '|'
         || (select count(*) from public.office_wissen_protokoll pr where pr.ref_id = s1 and pr.art = 'seite_neu' and pr.user_id is null) || '|'
         || coalesce(m.metadata->>'aktualisiert_von', 'null')
    into t from public.minds_work_memory m where m.id = s1;
  r := r || 'seite_neu=' || t || '; ';

  -- Bestehende Seite nur mit dem gelesenen Stand.
  begin perform * from public.office_wissen_pflege_seite(p, 'Fenster', repeat('Neu. ', 20)); r := r || 'ohne_basis=geschrieben; ';
  exception when sqlstate '40001' then r := r || 'ohne_basis=40001; '; end;
  begin perform * from public.office_wissen_pflege_seite(p, 'Fenster', repeat('Neu. ', 20), null, '{}', st - interval '1 second'); r := r || 'falsche_basis=geschrieben; ';
  exception when sqlstate '40001' then r := r || 'falsche_basis=40001; '; end;
  select x.seite_stand into st2 from public.office_wissen_pflege_seite(p, 'Fenster', 'Fenster Holz-Alu, U-Wert 0,9 W/(m²K).', null, '{}', st, 'Wissenspflege: U-Wert') x;
  select count(*) || '|' || bool_and(v.von is null) into t from public.office_wissen_versionen v where v.seite_id = s1;
  r := r || 'fortgeschrieben=' || t || '; ';
  -- Eine Person schreibt (wie Claude über den Connector), dann die Pflege: die Fassung der Person bleibt mit ihr im Verlauf.
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  select x.seite_stand into st from public.office_wissen_seite_schreiben(p, 'Fenster', 'Fenster Holz-Alu, U-Wert 0,9 W/(m²K), von Hand ergänzt.', null, '{}', st2, 'von Hand') x;
  execute 'reset role';
  select case when metadata->>'aktualisiert_von' = a then 'A' else coalesce(metadata->>'aktualisiert_von', 'null') end into t from public.minds_work_memory where id = s1;
  r := r || 'person=' || t || '; ';
  perform * from public.office_wissen_pflege_seite(p, 'Fenster', 'Fenster Holz-Alu, U-Wert 0,9 W/(m²K), von Hand ergänzt; Farbe offen.', null, '{}', st, 'Wissenspflege: Farbe');
  select case when v.von = a::uuid then 'A' else coalesce(v.von::text, 'null') end into t from public.office_wissen_versionen v where v.seite_id = s1 order by v.ersetzt_am desc, v.stand desc limit 1;
  r := r || 'nach_person=' || t || '; ';

  -- Ohne Leitung und Team: keine Seite, kein Vorschlag.
  t := '';
  begin perform * from public.office_wissen_pflege_seite(q, 'Fenster', repeat('Neu. ', 20)); t := t || 'geschrieben';
  exception when sqlstate '22023' then t := t || '22023'; end;
  begin perform * from public.office_wissen_pflege_vorschlagen(q, '{"thema":"Farbe","frage":"Welche Farbe?"}', 'Projektwissen · Seite „Fenster“'); t := t || '|geschrieben';
  exception when sqlstate '22023' then t := t || '|22023'; end;
  r := r || 'ohne_team=' || t || '; ';

  -- Vorschlag in der Entscheidungsliste, nie doppelt.
  select x.vorschlag_id into v1 from public.office_wissen_pflege_vorschlagen(p, '{"thema":"Fensterfarbe","frage":"Welche Farbe sollen die Fenster außen haben?","optionen":["Anthrazit","Weiß"],"datum":"nein"}',
    'Projektwissen · Seite „Fenster“', 'Laut Protokoll offen.') x;
  select case when v1 is not null then 'ja' else 'nein' end || '|' || v.quelle || '|' || case when v.created_by = a::uuid then 'A' else 'anders' end || '|' || (v.daten->>'status')
    into t from public.office_projektdokument_vorschlaege v where v.id = v1;
  r := r || 'vorschlag=' || t || '; ';
  select x.schon_da into t from public.office_wissen_pflege_vorschlagen(p, '{"thema":"Farbe","frage":"Welche Farbe sollen die Fenster außen haben?"}', 'Projektwissen · Seite „Fenster“') x;
  r := r || 'doppelt=' || coalesce(t, '-') || '; ';

  -- Entscheidung der Projektleitung nur vorgeschlagen, nie doppelt.
  e1 := public.office_wissen_pflege_entscheidung(p, 'Ausführungspläne im Maßstab 1:50', 'Für alle Geschosse.', date '2026-12-01', 'Wissenspflege des Office', b1, 'Fenster');
  e2 := public.office_wissen_pflege_entscheidung(p, 'ausführungspläne im maßstab 1:50');
  select m.status || '|' || case when m.user_id = a::uuid then 'A' else 'anders' end || '|' || (m.metadata->>'pflege') || '|' || case when e1 = e2 then 'gleich' else 'doppelt' end
    into t from public.minds_work_memory m where m.id = e1;
  r := r || 'entscheidung=' || t || '; ';

  -- Erledigt nur offene Beiträge des Projekts.
  b2 := public.office_wissen_pflege_beitrag(p, 'Notiz', 'Nur Verbotenes.', null);
  r := r || 'erledigt=' || public.office_wissen_pflege_erledigt(p, array[b2, b1], 'ohne Inhalt') || '|' || public.office_wissen_pflege_erledigt(q, array[b2], null) || '; ';

  -- Quellen: je Art, Ziel und Fassung einmal.
  perform public.office_wissen_pflege_quelle(p, 'woche', p, '2026-W52', 'erledigt');
  perform public.office_wissen_pflege_quelle(p, 'woche', p, '2026-W52', 'erledigt');
  select count(*) into n from public.office_wissen_pflege_quellen where art = 'woche' and ref_id = p;
  r := r || 'quelle_einmal=' || n || '; ';

  -- Offene Dokumente.
  insert into public.minds_work_files(id, user_id, project_id, name, mime_type, size_bytes, storage_path, source_kind, index_status, metadata)
  values (f1, b::uuid, p, 'Protokoll.pdf', 'application/pdf', 1000, 'pflege-test/' || f1::text || '.pdf', 'upload', 'indexed', '{}'),
         (f2, b::uuid, p, 'Neu.pdf', 'application/pdf', 1000, 'pflege-test/' || f2::text || '.pdf', 'upload', 'indexed', '{}');
  insert into public.minds_work_source_segments(user_id, project_id, file_id, source_version, segment_no, segment_kind, locator, content, extractor, created_at)
  values (b::uuid, p, f1, h1, 0, 'page_text', '{"page":1}', 'Protokoll vom 03.12.2026', 'pdf-text', now() - interval '2 hours'),
         (b::uuid, p, f2, h2, 0, 'page_text', '{"page":1}', 'Neues Dokument', 'pdf-text', now() - interval '1 hour');
  -- Der Beitrag b1 «Desktop: Protokoll.pdf» entstand vor der Lesefassung von f1: er zählt nicht als geteilt.
  update public.office_wissen_beitraege set created_at = now() - interval '3 hours' where id = b1;
  select count(*) || '|' || max(case when name = 'Neu.pdf' then 'neu' end) || '|' || coalesce(max(case when geteilt_beitrag is not null then 'geteilt' end), 'keins')
    into t from public.office_wissen_pflege_offene_dateien(p, 10);
  -- Danach teilt jemand f1 (Beitrag nach der Lesefassung): er gilt als geteilt.
  update public.office_wissen_beitraege set created_at = now() where id = b1;
  select t || '|' || coalesce(max(case when file_id = f1 and geteilt_beitrag = b1 then 'geteilt' end), 'keins') into t from public.office_wissen_pflege_offene_dateien(p, 10);
  r := r || 'dateien=' || split_part(t, '|', 1) || '|' || split_part(t, '|', 2) || '|' || split_part(t, '|', 4) || '; ';
  perform public.office_wissen_pflege_quelle(p, 'datei', f1, h1, 'bereits_geteilt', b1, null);
  select count(*) into n from public.office_wissen_pflege_offene_dateien(p, 10);
  r := r || 'nach_quelle=' || n || '; ';
  perform public.office_wissen_pflege_quelle(p, 'datei', f2, h2 || '#f1', 'fehler', null, 'modell_500');
  perform public.office_wissen_pflege_quelle(p, 'datei', f2, h2 || '#f2', 'fehler', null, 'modell_500');
  select count(*) into n from public.office_wissen_pflege_offene_dateien(p, 10);
  r := r || 'fehlversuche=' || n || '; ';

  -- Offene Listen.
  insert into public.office_projektdokumente(id, project_id, art, owner_id, meta) values (d1, p, 'fachplanerbedarf', a::uuid, '{}');
  insert into public.office_projektdokument_aenderungen(dokument_id, nr, vorgang, feld, quelle, created_at) values
    (d1, 4, 'geaendert', 'beauftragt', 'hand', now() - interval '2 hours');
  select count(*) || '|' || max(aenderungen) || '|' || max(seit_id) into t from public.office_wissen_pflege_offene_listen(p);
  r := r || 'listen=' || t || '; ';
  select max(id) into n from public.office_projektdokument_aenderungen where dokument_id = d1;
  perform public.office_wissen_pflege_quelle(p, 'liste', d1, n::text, 'geteilt', null, null);
  insert into public.office_projektdokument_aenderungen(dokument_id, nr, vorgang, feld, quelle, created_at) values (d1, 5, 'geaendert', 'status', 'hand', now());
  select count(*) into n from public.office_wissen_pflege_offene_listen(p);
  r := r || 'nach_stand=' || n || '; ';

  -- Lesen.
  perform set_config('request.jwt.claims', format(sub, b), true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_wissen_pflege_quellen where project_id = p and art = 'woche';
  r := r || 'B_liest=' || n || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', format(sub, c), true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_wissen_pflege_quellen where project_id = p;
  r := r || 'C_liest=' || n || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', format(sub, b), true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_wissen_pflege_laeufe;
  r := r || 'B_laeufe=' || n || '; ';
  select count(*) into n from public.office_wissen_pflege_plaene;
  r := r || 'B_plaene=' || n || '; ';
  execute 'reset role';

  if r <> erwartet then
    raise exception E'office_wissen_pflege acceptance failed\n got: %\nwant: %', r, erwartet;
  end if;
  raise notice 'office_wissen_pflege acceptance ok: %', r;
end
$test$;

rollback;
