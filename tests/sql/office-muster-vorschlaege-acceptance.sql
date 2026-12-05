-- Abnahme · Vorabzüge für die Muster (Migration office_muster_vorschlaege). Erfundene Personen, Firmen und Produkte; alles
-- wird zurückgerollt. A arbeitet mit einem Assistenten über den Muster-Connector (mit iPhone), B ist eine andere Person,
-- C hat noch das Startpasswort.
-- Geprüft wird:
--  · A reicht neun Vorschläge ein: fünf gültige (Produkt ändern mit Merkmalen und erledigter Angabe, Listenpreis, neues
--    Produkt mit Preis, neue Firma, Firma ändern) kommen als ein Vorabzug in A's Chat (fester Text, kanonisch, Herkunft
--    «system») mit einer Mitteilung; vier ungültige (Status ändern, Telefon, ohne Quelle, doppelte Firma) kommen mit Grund
--    zurück; derselbe Vorschlag ein zweites Mal wartet schon;
--  · A liest die eigenen, B nicht; niemand schreibt direkt; B darf nicht übernehmen; C darf nicht einreichen;
--  · von Hand inzwischen geändert: «überholt», nichts überschrieben; frisch eingereicht: Felder und Merkmale übernommen,
--    die erledigte Angabe gestrichen, die übrigen Merkmale bleiben;
--  · Listenpreis, neues Produkt (Entwurf, mit Preis und Firmenname) und neue Firma werden angelegt; ablehnen ändert nichts;
--    sind alle entschieden, heißt die Nachricht «übernommen»; archivieren nimmt ein Produkt aus der Bibliothek.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('f9700000-0000-4000-8000-00000000000a','authenticated','authenticated','vorabzug-a@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9700000-0000-4000-8000-00000000000b','authenticated','authenticated','vorabzug-b@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9700000-0000-4000-8000-00000000000c','authenticated','authenticated','vorabzug-c@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('f9700000-0000-4000-8000-00000000000a','vorabzug-a@example.invalid','Vorabzug A','member',true,false),
 ('f9700000-0000-4000-8000-00000000000b','vorabzug-b@example.invalid','Vorabzug B','member',true,false),
 ('f9700000-0000-4000-8000-00000000000c','vorabzug-c@example.invalid','Vorabzug C','member',true,true);
insert into public.office_push_geraete(user_id,geraet_id,apns_token,umgebung,bundle_id,schluessel)
values ('f9700000-0000-4000-8000-00000000000a','geraet-vorabzug-a',repeat('ef',32),'production','com.example.office','k');
insert into public.office_hersteller(id,firma,typ,produkte,kategorien,website,telefon,created_by) values
 ('f9700000-0000-4000-8000-0000000000f1','Testfirma Muster GmbH','hersteller','Parkett','{bodenbelag}','https://example.invalid/alt','0821 000','f9700000-0000-4000-8000-00000000000b');
insert into public.office_produkte(id,typ,kategorie,name,hersteller,hersteller_id,beschreibung,merkmale,fehlend,status,created_by) values
 ('f9700000-0000-4000-8000-0000000000e1','produkt','bodenbelag','Testparkett Eiche','Testfirma Muster GmbH','f9700000-0000-4000-8000-0000000000f1',
  'Alte Beschreibung','[{"feld":"Stärke","wert":"14 mm","seite":2},{"feld":"Oberfläche","wert":"geölt"}]','["Brandverhalten","Rutschhemmung"]',
  'geprueft','f9700000-0000-4000-8000-00000000000b');
insert into public.office_produkt_dokumente(id,produkt_id,art,name,storage_path,mime_type,size_bytes,created_by) values
 ('f9700000-0000-4000-8000-0000000000d1','f9700000-0000-4000-8000-0000000000e1','datenblatt','Datenblatt Testparkett.pdf',
  'f9700000-0000-4000-8000-00000000000b/f9700000-0000-4000-8000-0000000000e1/datenblatt-test.pdf','application/pdf',1000,'f9700000-0000-4000-8000-00000000000b');
insert into public.office_produkt_preise(produkt_id,art,betrag,einheit,stand,quelle,created_by) values
 ('f9700000-0000-4000-8000-0000000000e1','listenpreis_material',80,'m²','2025-01-01','Preisliste 2025','f9700000-0000-4000-8000-00000000000b');

do $$
declare
  a constant text := 'f9700000-0000-4000-8000-00000000000a';
  b constant text := 'f9700000-0000-4000-8000-00000000000b';
  c constant text := 'f9700000-0000-4000-8000-00000000000c';
  h1 constant text := 'f9700000-0000-4000-8000-0000000000f1';
  p1 constant text := 'f9700000-0000-4000-8000-0000000000e1';
  d1 constant text := 'f9700000-0000-4000-8000-0000000000d1';
  sub constant text := '{"sub":"%s","role":"authenticated"}';
  quelle constant jsonb := '[{"url":"https://example.invalid/datenblatt.pdf","seite":3}]';
  preis constant jsonb := '{"betrag":89.5,"einheit":"m²","stand":"2026-11-01","quelle":"Preisliste 2026, S. 4"}';
  batch jsonb;
  j jsonb;
  t text;
  n integer;
  r text := '';
  ids uuid[];
  m1 uuid;
  frisch uuid;
  weg uuid;
  erwartet constant text :=
       'einreichen=5|4|true; gruende=6:Feld nicht erlaubt: status|7:Feld nicht erlaubt: telefo|8:Mindestens eine Quelle: ur|9:Diese Firma gibt es schon ; '
    || 'nachricht=5|1|global|system|muster_vorschlag|fest; text=Ein Vorabzug für die Produktbibliothek und den Herstellerkatalog ist da: 5 Änderungen; '
    || 'mitteilung=1; noch_einmal=Derselbe Vorschlag wartet schon auf eine Entscheidung.|false; '
    || 'A_liest=5; B_liest=0; A_schreibt=nein; B_uebernimmt=nein; C_reicht_ein=nein; '
    || 'ueberholt={"ueberholt": 1, "ergebnisse": [], "ziel_fehlt": 0, "uebernommen": 0, "gibt_es_schon": 0}|Von Hand geändert; '
    || 'frisch=1|Serie Test|Stärke=15 mm,Oberfläche=geölt,Brandverhalten=Cfl-s1|["Rutschhemmung"]|geprueft; '
    || 'drei=3|preise=2|neu=entwurf|Testfirma Muster GmbH|1|firma=bodenbelag,wandbelag|Fliesen; abgelehnt=1|https://example.invalid/alt; '
    || 'nachricht_zu=applied_verified; archiviert=true; status=abgelehnt:1,erledigt:1,uebernommen:5; ';
begin
  batch := jsonb_build_array(
    jsonb_build_object('art','produkt_aendern','produkt_id',p1,'felder',jsonb_build_object('beschreibung','Neue Beschreibung'),
      'merkmale',jsonb_build_array(jsonb_build_object('feld','Brandverhalten','wert','Cfl-s1','seite',3,'dokument_id',d1)),
      'fehlend_erledigt',jsonb_build_array('Brandverhalten'),'begruendung','Datenblatt 2026 nennt das Brandverhalten.','quellen',quelle),
    jsonb_build_object('art','listenpreis','produkt_id',p1,'preis',preis,'begruendung','Neue Preisliste.','quellen',quelle),
    jsonb_build_object('art','produkt_neu','felder',jsonb_build_object('name','Testdiele Lärche','kategorie','bodenbelag','hersteller_id',h1),
      'merkmale',jsonb_build_array(jsonb_build_object('feld','Format','wert','2200 × 180 mm')),'preis',preis,
      'begruendung','Neu im Sortiment.','quellen',quelle),
    jsonb_build_object('art','hersteller_neu','felder',jsonb_build_object('firma','Neue Testfirma AG','typ','hersteller','angebot','Fliesen',
      'kategorien',jsonb_build_array('wandbelag','bodenbelag'),'website','https://example.invalid'),'begruendung','Fliesen in Bayern.','quellen',quelle),
    jsonb_build_object('art','hersteller_aendern','hersteller_id',h1,'felder',jsonb_build_object('website','https://example.invalid/neu','angebot','Parkett und Dielen'),
      'begruendung','Neue Website.','quellen',quelle),
    jsonb_build_object('art','produkt_aendern','produkt_id',p1,'felder',jsonb_build_object('status','geprueft'),'begruendung','x','quellen',quelle),
    jsonb_build_object('art','hersteller_aendern','hersteller_id',h1,'felder',jsonb_build_object('telefon','123'),'begruendung','x','quellen',quelle),
    jsonb_build_object('art','produkt_neu','felder',jsonb_build_object('name','Ohne Quelle','kategorie','decke'),'begruendung','x'),
    jsonb_build_object('art','hersteller_neu','felder',jsonb_build_object('firma','testfirma muster gmbh'),'begruendung','x','quellen',quelle));

  -- A reicht ein (wie der Muster-Connector mit A's Anmeldung).
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  select public.office_muster_vorschlaege_einreichen(batch, 'Dot') into j;
  execute 'reset role';
  r := r || 'einreichen=' || jsonb_array_length(j->'eingereicht') || '|' || jsonb_array_length(j->'nicht_eingereicht') || '|' || (j->>'im_chat') || '; ';
  select string_agg((x->>'nr') || ':' || left(x->>'grund', 26), '|' order by (x->>'nr')::int) into t from jsonb_array_elements(j->'nicht_eingereicht') x;
  r := r || 'gruende=' || coalesce(t, '-') || '; ';
  select array_agg((x->>'id')::uuid order by (x->>'nr')::int) into ids from jsonb_array_elements(j->'eingereicht') x;
  select m.id, jsonb_array_length(m.metadata->'review_proposals'->0->'ids') || '|' || m.exposure_scope_version || '|' || m.exposure_scope_kind
         || '|' || m.provenance_class || '|' || (m.metadata->'review_proposals'->0->>'kind')
         || '|' || case when m.content like '%Dot%' or m.content like '%Begründung%Datenblatt 2026%' then 'Freitext' else 'fest' end
    into m1, t from public.conversation_messages m join public.conversations cv on cv.id = m.conversation_id
   where m.user_id = a::uuid and cv.app_scope = 'isabella' and m.metadata->>'source' = 'muster_vorschlag';
  r := r || 'nachricht=' || coalesce(t, '-') || '; ';
  select substring(content from 'Ein Vorabzug für [^:]+: \d+ Änderungen') into t from public.conversation_messages where id = m1;
  r := r || 'text=' || coalesce(t, '-') || '; ';
  select count(*) into n from public.office_push_nachrichten where dedupe like 'mvorschlag:' || a || ':%';
  r := r || 'mitteilung=' || n || '; ';
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  select public.office_muster_vorschlaege_einreichen(jsonb_build_array(batch->1), 'Dot') into j;
  execute 'reset role';
  r := r || 'noch_einmal=' || (j->'nicht_eingereicht'->0->>'grund') || '|' || (j->>'im_chat') || '; ';

  -- Lesen und Schreiben.
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_muster_vorschlaege;
  r := r || 'A_liest=' || n || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', format(sub, b), true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_muster_vorschlaege;
  r := r || 'B_liest=' || n || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  begin
    update public.office_muster_vorschlaege set status = 'uebernommen' where id = ids[1];
    r := r || 'A_schreibt=ja; ';
  exception when insufficient_privilege then r := r || 'A_schreibt=nein; ';
  end;
  execute 'reset role';
  perform set_config('request.jwt.claims', format(sub, b), true);
  execute 'set local role authenticated';
  begin
    perform public.office_muster_vorschlaege_uebernehmen(array[ids[2]]);
    r := r || 'B_uebernimmt=ja; ';
  exception when insufficient_privilege then r := r || 'B_uebernimmt=nein; ';
  end;
  execute 'reset role';
  perform set_config('request.jwt.claims', format(sub, c), true);
  execute 'set local role authenticated';
  begin
    perform public.office_muster_vorschlaege_einreichen(jsonb_build_array(batch->1), 'Dot');
    r := r || 'C_reicht_ein=ja; ';
  exception when insufficient_privilege then r := r || 'C_reicht_ein=nein; ';
  end;
  execute 'reset role';

  -- Inzwischen von Hand geändert: überholt, nichts überschrieben.
  update public.office_produkte set beschreibung = 'Von Hand geändert' where id = p1::uuid;
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  select public.office_muster_vorschlaege_uebernehmen(array[ids[1]]) into j;
  execute 'reset role';
  select beschreibung into t from public.office_produkte where id = p1::uuid;
  r := r || 'ueberholt=' || j::text || '|' || t || '; ';

  -- Frisch eingereicht und übernommen: Serie, Merkmale (eines ersetzt, eines ergänzt, das dritte bleibt), Angabe gestrichen.
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  select public.office_muster_vorschlaege_einreichen(jsonb_build_array(jsonb_build_object('art','produkt_aendern','produkt_id',p1,
    'felder',jsonb_build_object('serie','Serie Test'),
    'merkmale',jsonb_build_array(jsonb_build_object('feld','stärke','wert','15 mm','seite',2),jsonb_build_object('feld','Brandverhalten','wert','Cfl-s1','seite',3,'dokument_id',d1)),
    'fehlend_erledigt',jsonb_build_array('brandverhalten'),'begruendung','Datenblatt 2026.','quellen',jsonb_build_array(jsonb_build_object('dokument_id',d1,'seite',3)))), 'Dot') into j;
  frisch := (j->'eingereicht'->0->>'id')::uuid;
  select public.office_muster_vorschlaege_uebernehmen(array[frisch]) into j;
  execute 'reset role';
  select (j->>'uebernommen') || '|' || coalesce(serie, '-') || '|'
         || (select string_agg((e->>'feld') || '=' || (e->>'wert'), ',' order by o) from jsonb_array_elements(merkmale) with ordinality x(e, o))
         || '|' || fehlend::text || '|' || status
    into t from public.office_produkte where id = p1::uuid;
  r := r || 'frisch=' || t || '; ';

  -- Listenpreis, neues Produkt, neue Firma; die Änderung der Firma abgelehnt.
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  select public.office_muster_vorschlaege_uebernehmen(array[ids[2], ids[3], ids[4]]) into j;
  perform public.office_muster_vorschlaege_ablehnen(array[ids[5]]);
  execute 'reset role';
  select (j->>'uebernommen') || '|preise=' || (select count(*) from public.office_produkt_preise where produkt_id = p1::uuid and art = 'listenpreis_material')
         || '|neu=' || x.status || '|' || x.hersteller || '|' || (select count(*) from public.office_produkt_preise where produkt_id = x.id)
         || '|firma=' || (select array_to_string(array(select unnest(h.kategorien) order by 1), ',') || '|' || h.produkte from public.office_hersteller h where h.firma = 'Neue Testfirma AG')
    into t from public.office_produkte x where x.name = 'Testdiele Lärche' and x.hersteller_id = h1::uuid;
  r := r || 'drei=' || coalesce(t, '-') || '; ';
  select (select count(*) from public.office_muster_vorschlaege where id = ids[5] and status = 'abgelehnt') || '|' || website
    into t from public.office_hersteller where id = h1::uuid;
  r := r || 'abgelehnt=' || t || '; ';
  select metadata->>'review_state' into t from public.conversation_messages where id = m1;
  r := r || 'nachricht_zu=' || coalesce(t, 'offen') || '; ';

  -- Auslaufendes Produkt archivieren.
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  select public.office_muster_vorschlaege_einreichen(jsonb_build_array(jsonb_build_object('art','produkt_aendern','produkt_id',p1,'archivieren',true,
    'begruendung','Laut Hersteller ausgelaufen.','quellen',quelle)), 'Dot') into j;
  weg := (j->'eingereicht'->0->>'id')::uuid;
  perform public.office_muster_vorschlaege_uebernehmen(array[weg]);
  select string_agg(s.status || ':' || s.anzahl, ',' order by s.status) into t from (select v.status, count(*) as anzahl from public.office_muster_vorschlaege v group by v.status) s;
  execute 'reset role';
  r := r || 'archiviert=' || (select archiviert from public.office_produkte where id = p1::uuid) || '; ';
  r := r || 'status=' || t || '; ';

  if r is distinct from erwartet then
    raise exception E'Abnahme Vorabzüge fehlgeschlagen.\nerwartet: %\nergebnis: %', erwartet, r;
  end if;
  raise notice 'Abnahme Vorabzüge: %', r;
end
$$;
rollback;
