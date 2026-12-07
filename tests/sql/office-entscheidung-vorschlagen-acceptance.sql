-- Abnahme · Entscheidungen der Bauherrschaft aus dem Projektwissen in die Entscheidungsliste
-- (Migration office_entscheidung_vorschlagen). Erfundene Personen und ein erfundenes Projekt; alles wird zurückgerollt.
-- L leitet das Projekt, B ist im Team, C ist Mitglied ohne Team. Geprüft wird:
--  · ein Vorschlag von B: die Liste entsteht leer, der Vorschlag ist offen, «neu», Herkunft «Projektwissen», Status
--    «vorbereitet»; Entscheidung, Datum, Entscheider, fremde Felder und ein falsches Datum fallen weg; die Quelle ist
--    «Projektwissen», wenn keine genannt ist;
--  · dieselbe Frage noch einmal (anders geschrieben): nichts Neues, «offener Vorschlag»; als Zeile übernommen: «E-01»;
--  · eine vorgeschlagene Entscheidung des Wissens wandert mit: dort «ersetzt», mit dem Vorschlag, im Verlauf vermerkt;
--    eine beschlossene oder schon gewanderte wandert nicht;
--  · ohne Fundstelle, ohne Thema und Frage: abgelehnt; im archivierten Projekt hat auch das Team keinen Zugang mehr;
--    C und anon: kein Zugang, C sieht nichts;
--  · die Regeln sagen, dass die Bauherrschaft an einem Ort entscheidet.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('f9800000-0000-4000-8000-00000000000a','authenticated','authenticated','ev-l@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9800000-0000-4000-8000-00000000000b','authenticated','authenticated','ev-b@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9800000-0000-4000-8000-00000000000c','authenticated','authenticated','ev-c@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('f9800000-0000-4000-8000-00000000000a','ev-l@example.invalid','Vorschlag L','member',true,false),
 ('f9800000-0000-4000-8000-00000000000b','ev-b@example.invalid','Vorschlag B','member',true,false),
 ('f9800000-0000-4000-8000-00000000000c','ev-c@example.invalid','Vorschlag C','member',true,false);
insert into public.office_projects(id,number,name,status) values
 ('f9800000-0000-4000-8000-0000000000e1','9906','Testhaus Vorschläge','aktiv'),
 ('f9800000-0000-4000-8000-0000000000e2','9907','Testhaus Archiv','aktiv');
update public.office_projects set projektleiter_id = 'f9800000-0000-4000-8000-00000000000a'
 where id in ('f9800000-0000-4000-8000-0000000000e1','f9800000-0000-4000-8000-0000000000e2');
insert into public.office_project_members(project_id,user_id,added_by) values
 ('f9800000-0000-4000-8000-0000000000e1','f9800000-0000-4000-8000-00000000000a','f9800000-0000-4000-8000-00000000000a'),
 ('f9800000-0000-4000-8000-0000000000e1','f9800000-0000-4000-8000-00000000000b','f9800000-0000-4000-8000-00000000000a'),
 ('f9800000-0000-4000-8000-0000000000e2','f9800000-0000-4000-8000-00000000000b','f9800000-0000-4000-8000-00000000000a');
update public.office_projects set status = 'archiviert' where id = 'f9800000-0000-4000-8000-0000000000e2';

do $test$
declare
  r text := ''; t text; n integer; v jsonb; x record; w uuid; w2 uuid; d uuid;
  l constant uuid := 'f9800000-0000-4000-8000-00000000000a';
  b constant uuid := 'f9800000-0000-4000-8000-00000000000b';
  c constant uuid := 'f9800000-0000-4000-8000-00000000000c';
  p constant uuid := 'f9800000-0000-4000-8000-0000000000e1';
  pa constant uuid := 'f9800000-0000-4000-8000-0000000000e2';
  sub constant text := '{"sub":"%s","role":"authenticated"}';
  erwartet constant text :=
       'liste=0; neu=ja|1; daten=offen|neu|Projektwissen|vorbereitet|nein|nein|nein|nein|nein|2027-01-31|A; quelle=Projektwissen|Projektwissen · Seite „Bäder“; '
    || 'doppelt=offener Vorschlag|ja; zeile=E-01|ja; '
    || 'wandert=superseded|ja|entscheidung_ersetzt; nochmal=22023; beschlossen=22023; '
    || 'ohne_fundstelle=22023; leer=22023; archiv=42501; c=42501; c_sieht=0; anon=42501; '
    || 'regeln=ja|ja; ';
begin
  perform set_config('request.jwt.claims', format(sub, b), true);
  perform set_config('role', 'authenticated', true);
  select count(*) into n from public.office_projektdokumente where project_id = p;
  r := r || 'liste=' || n || '; ';
  -- B schlägt vor: die Liste entsteht, nur die Felder eines Vorschlags.
  select * into x from public.office_entscheidung_vorschlagen(p,
    '{"thema":"Bodenbelag Bad","frage":"Welcher  Belag im Bad?","optionen":[{"id":"A","text":"Feinsteinzeug"},{"id":"B","text":"Terrazzo"}],
      "empfehlung":"A","bis":"2027-01-31","status":"entschieden","entscheidung":"Terrazzo","entschieden_am":"2026-12-01","entscheider":"Bauherrschaft",
      "herkunft":"Hand","fremd":"x"}'::jsonb, 'Projektwissen · Seite „Bäder“', 'Laut Protokoll ist B gewählt.');
  select count(*) into n from public.office_projektdokumente where project_id = p and art = 'entscheidungsliste';
  r := r || 'neu=' || case when x.vorschlag_id is not null then 'ja' else 'nein' end || '|' || n || '; ';
  d := x.dokument_id;
  select daten, status || '|' || art into v, t from public.office_projektdokument_vorschlaege where id = x.vorschlag_id;
  r := r || 'daten=' || t || '|' || (v->>'herkunft') || '|' || (v->>'status') || '|'
    || case when v ? 'entscheidung' then 'ja' else 'nein' end || '|' || case when v ? 'entschieden_am' then 'ja' else 'nein' end || '|'
    || case when v ? 'entscheider' then 'ja' else 'nein' end || '|' || case when v ? 'fremd' then 'ja' else 'nein' end || '|'
    || case when v->>'herkunft' = 'Hand' then 'ja' else 'nein' end || '|' || (v->>'bis') || '|' || (v->>'empfehlung') || '; ';
  select quelle || '|' || fundstelle into t from public.office_projektdokument_vorschlaege where id = x.vorschlag_id;
  r := r || 'quelle=' || t || '; ';
  -- Dieselbe Frage, anders geschrieben: nichts Neues.
  select * into x from public.office_entscheidung_vorschlagen(p, '{"frage":"welcher belag im  bad?"}'::jsonb, 'x');
  r := r || 'doppelt=' || coalesce(x.schon_da, '-') || '|' || case when x.vorschlag_id is null then 'ja' else 'nein' end || '; ';
  -- Als Zeile übernommen: die Nummer der Zeile.
  insert into public.office_projektdokument_zeilen(dokument_id,nr,daten,created_by) values
    (d,1,'{"thema":"Fenster","frage":"Fenster in Holz oder Holz-Alu?","status":"vorbereitet"}',b);
  select * into x from public.office_entscheidung_vorschlagen(p, '{"frage":"Fenster in Holz oder Holz-Alu?"}'::jsonb, 'x');
  r := r || 'zeile=' || coalesce(x.schon_da, '-') || '|' || case when x.vorschlag_id is null then 'ja' else 'nein' end || '; ';
  -- Eine vorgeschlagene Entscheidung des Wissens wandert mit.
  select entscheidung_id into w from public.office_wissen_entscheidung(p, 'Dachdeckung Ziegel', 'Laut Bauherrschaft.', null, null, null, null, false, null);
  select * into x from public.office_entscheidung_vorschlagen(p, '{"thema":"Dachdeckung"}'::jsonb, 'Projektwissen · Seite „Dach“', null, null, w);
  select m.status || '|' || case when m.metadata->>'in_entscheidungsliste' = x.vorschlag_id::text then 'ja' else 'nein' end || '|'
       || (select string_agg(art, ',') from public.office_wissen_protokoll where ref_id = w and art = 'entscheidung_ersetzt')
    into t from public.minds_work_memory m where m.id = w;
  r := r || 'wandert=' || t || '; ';
  begin
    perform public.office_entscheidung_vorschlagen(p, '{"thema":"Dachdeckung 2"}'::jsonb, 'x', null, null, w);
    r := r || 'nochmal=ok; ';
  exception when others then r := r || 'nochmal=' || sqlstate || '; ';
  end;
  -- Eine beschlossene Entscheidung (die Projektleitung beschließt) wandert nicht.
  perform set_config('request.jwt.claims', format(sub, l), true);
  select entscheidung_id into w2 from public.office_wissen_entscheidung(p, 'Raster 62,5 cm', null, null, null, null, null, true, null);
  perform set_config('request.jwt.claims', format(sub, b), true);
  begin
    perform public.office_entscheidung_vorschlagen(p, '{"thema":"Raster"}'::jsonb, 'x', null, null, w2);
    r := r || 'beschlossen=ok; ';
  exception when others then r := r || 'beschlossen=' || sqlstate || '; ';
  end;
  begin
    perform public.office_entscheidung_vorschlagen(p, '{"thema":"Treppe"}'::jsonb, '   ');
    r := r || 'ohne_fundstelle=ok; ';
  exception when others then r := r || 'ohne_fundstelle=' || sqlstate || '; ';
  end;
  begin
    perform public.office_entscheidung_vorschlagen(p, '{"anlass":"nur ein Anlass"}'::jsonb, 'x');
    r := r || 'leer=ok; ';
  exception when others then r := r || 'leer=' || sqlstate || '; ';
  end;
  begin
    perform public.office_entscheidung_vorschlagen(pa, '{"thema":"Treppe"}'::jsonb, 'x');
    r := r || 'archiv=ok; ';
  exception when others then r := r || 'archiv=' || sqlstate || '; ';
  end;
  -- C ist nicht im Team: kein Zugang, sieht nichts.
  perform set_config('request.jwt.claims', format(sub, c), true);
  begin
    perform public.office_entscheidung_vorschlagen(p, '{"thema":"Treppe"}'::jsonb, 'x');
    r := r || 'c=ok; ';
  exception when others then r := r || 'c=' || sqlstate || '; ';
  end;
  select count(*) into n from public.office_projektdokument_vorschlaege where dokument_id = d;
  r := r || 'c_sieht=' || n || '; ';
  perform set_config('role', 'anon', true);
  begin
    perform public.office_entscheidung_vorschlagen(p, '{"thema":"Treppe"}'::jsonb, 'x');
    r := r || 'anon=ok; ';
  exception when others then r := r || 'anon=' || sqlstate || '; ';
  end;
  perform set_config('role', 'postgres', true);
  select case when position('an einem Ort entschieden: in der Entscheidungsliste' in text) > 0 then 'ja' else 'nein' end || '|'
       || case when position('die Bauherrschaft, was ihr zusteht; die Projektleitung' in text) = 0 then 'ja' else 'nein' end
    into t from public.office_wissen_regeln where id = 1;
  r := r || 'regeln=' || t || '; ';
  if r <> erwartet then raise exception E'Entscheidung vorschlagen:\n  erwartet %\n  bekommen %', erwartet, r; end if;
  raise notice 'office_entscheidung_vorschlagen: %', r;
end
$test$;
rollback;
