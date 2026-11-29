-- Abnahme · Anfragen zwischen Mitgliedern über ihre Assistenten (Migration office_anfragen). Erfundene Personen und ein
-- erfundenes Projekt; alles wird zurückgerollt. A und B sind im Team des Projekts, C ist Mitglied ohne Team, D ist nicht
-- mehr aktiv. B hat ein iPhone angemeldet, A auch. Geprüft wird:
--  · A fragt B zum Projekt: gespeichert als A, offen; Mitteilung an B «Anfrage von …» mit dem Titel;
--  · nicht an sich selbst, nicht an D, mit Projekt nicht an C, nicht im Namen von B, nicht schon beantwortet;
--  · lesen nur A und B, C sieht nichts;
--  · B: gelesen (Uhr der Datenbank), beantworten nur mit Text, dann erledigt; Mitteilung an A je Antwort;
--  · A kann die Antwort nicht ändern und eine beantwortete Anfrage nicht zurückziehen; Text und Empfänger ändern sich nie;
--  · eine zweite Anfrage zieht A zurück; danach kann B sie nicht mehr beantworten; C ändert nichts.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('f9600000-0000-4000-8000-00000000000a','authenticated','authenticated','an-a@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9600000-0000-4000-8000-00000000000b','authenticated','authenticated','an-b@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9600000-0000-4000-8000-00000000000c','authenticated','authenticated','an-c@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9600000-0000-4000-8000-00000000000d','authenticated','authenticated','an-d@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('f9600000-0000-4000-8000-00000000000a','an-a@example.invalid','Anfrage A','member',true,false),
 ('f9600000-0000-4000-8000-00000000000b','an-b@example.invalid','Anfrage B','member',true,false),
 ('f9600000-0000-4000-8000-00000000000c','an-c@example.invalid','Anfrage C','member',true,false),
 ('f9600000-0000-4000-8000-00000000000d','an-d@example.invalid','Anfrage D','member',false,false);
insert into public.office_projects(id,number,name,status) values ('f9600000-0000-4000-8000-0000000000e1','9904','Testhaus Anfragen','aktiv');
insert into public.office_project_members(project_id,user_id,added_by) values
 ('f9600000-0000-4000-8000-0000000000e1','f9600000-0000-4000-8000-00000000000a','f9600000-0000-4000-8000-00000000000a'),
 ('f9600000-0000-4000-8000-0000000000e1','f9600000-0000-4000-8000-00000000000b','f9600000-0000-4000-8000-00000000000a');
insert into public.office_push_geraete(user_id,geraet_id,apns_token,umgebung,bundle_id,schluessel) values
 ('f9600000-0000-4000-8000-00000000000a','iphone-an-a',repeat('a1',32),'production','com.example.window',encode(decode(repeat('11',32),'hex'),'base64')),
 ('f9600000-0000-4000-8000-00000000000b','iphone-an-b',repeat('b1',32),'production','com.example.window',encode(decode(repeat('22',32),'hex'),'base64'));

do $test$
declare
  r text := ''; t text; n integer; id1 uuid; id2 uuid;
  a constant uuid := 'f9600000-0000-4000-8000-00000000000a';
  b constant uuid := 'f9600000-0000-4000-8000-00000000000b';
  c constant uuid := 'f9600000-0000-4000-8000-00000000000c';
  d constant uuid := 'f9600000-0000-4000-8000-00000000000d';
  p constant uuid := 'f9600000-0000-4000-8000-0000000000e1';
  sub constant text := '{"sub":"%s","role":"authenticated"}';
  erwartet constant text :=
       'neu=f9600000-0000-4000-8000-00000000000a|offen|ki|Fensterliste prüfen; mitteilung_b=hinweis|Anfrage von Anfrage A|Fensterliste prüfen; '
    || 'selbst=nein; inaktiv=nein; ohne_team=nein; als_b=nein; schon_beantwortet=nein; '
    || 'a_sieht=1; b_sieht=1; c_sieht=0; '
    || 'gelesen=ja; ohne_text=nein; beantwortet=beantwortet|Liste ist geprüft.|ja; mitteilung_a=Anfrage B antwortet|Fensterliste prüfen: Liste ist geprüft.; '
    || 'a_antwort=nein; a_zurueck=nein; text_aendern=nein; erledigt=erledigt; mitteilungen_a=2; '
    || 'zurueck=zurueckgezogen; b_nach_zurueck=nein; c_aendert=0; ';
begin
  -- A fragt B (über den Assistenten, nach Bestätigung).
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  insert into public.office_anfragen(an,project_id,titel,text,bis,quelle) values
    (b, p, 'Fensterliste prüfen', 'Kannst du bis Freitag die Fensterliste gegen den Grundriss prüfen?', '2026-12-04', 'ki') returning id into id1;
  select von::text||'|'||status||'|'||quelle||'|'||titel into t from public.office_anfragen where id = id1;
  r := r || 'neu=' || coalesce(t,'-') || '; ';
  execute 'reset role';
  select art||'|'||titel||'|'||text into t from public.office_push_nachrichten where user_id = b and quelle_id = id1;
  r := r || 'mitteilung_b=' || coalesce(t,'-') || '; ';
  execute 'set local role authenticated';
  -- Nicht an sich selbst, nicht an ein inaktives Mitglied, mit Projekt nicht an jemanden außerhalb des Teams.
  begin insert into public.office_anfragen(an,titel,text) values (a,'Selbst','an mich selbst'); r := r || 'selbst=ja; ';
  exception when others then r := r || 'selbst=nein; '; end;
  begin insert into public.office_anfragen(an,titel,text) values (d,'Inaktiv','an D'); r := r || 'inaktiv=ja; ';
  exception when others then r := r || 'inaktiv=nein; '; end;
  begin insert into public.office_anfragen(an,project_id,titel,text) values (c,p,'Ohne Team','an C zum Projekt'); r := r || 'ohne_team=ja; ';
  exception when others then r := r || 'ohne_team=nein; '; end;
  -- Nicht im Namen einer anderen Person, nicht schon beantwortet (die Spalten darf niemand schreiben).
  begin insert into public.office_anfragen(von,an,titel,text) values (b,c,'Als B','im Namen von B'); r := r || 'als_b=ja; ';
  exception when others then r := r || 'als_b=nein; '; end;
  begin insert into public.office_anfragen(an,titel,text,status,antwort) values (b,'Schon','beantwortet','beantwortet','ja'); r := r || 'schon_beantwortet=ja; ';
  exception when others then r := r || 'schon_beantwortet=nein; '; end;
  -- Lesen nur die beiden.
  select count(*) into n from public.office_anfragen where id = id1; r := r || 'a_sieht=' || n || '; ';
  perform set_config('request.jwt.claims', format(sub, b), true);
  select count(*) into n from public.office_anfragen where id = id1; r := r || 'b_sieht=' || n || '; ';
  perform set_config('request.jwt.claims', format(sub, c), true);
  select count(*) into n from public.office_anfragen where id = id1; r := r || 'c_sieht=' || n || '; ';
  -- B liest (die Uhr der Datenbank gilt, nicht ein mitgeschicktes Datum) und antwortet.
  perform set_config('request.jwt.claims', format(sub, b), true);
  update public.office_anfragen set gelesen_am = '2001-01-01T00:00:00Z' where id = id1;
  select case when gelesen_am > now() - interval '1 minute' then 'ja' else 'nein' end into t from public.office_anfragen where id = id1;
  r := r || 'gelesen=' || t || '; ';
  begin update public.office_anfragen set status = 'beantwortet' where id = id1; r := r || 'ohne_text=ja; ';
  exception when others then r := r || 'ohne_text=nein; '; end;
  update public.office_anfragen set status = 'beantwortet', antwort = 'Liste ist geprüft.' where id = id1;
  select status||'|'||antwort||'|'||case when beantwortet_am is not null then 'ja' else 'nein' end into t from public.office_anfragen where id = id1;
  r := r || 'beantwortet=' || t || '; ';
  execute 'reset role';
  select titel||'|'||text into t from public.office_push_nachrichten where user_id = a and quelle_id = id1 and dedupe like '%:beantwortet';
  r := r || 'mitteilung_a=' || coalesce(t,'-') || '; ';
  execute 'set local role authenticated';
  -- A kann die Antwort nicht ändern, nicht mehr zurückziehen; Text ändert niemand.
  perform set_config('request.jwt.claims', format(sub, a), true);
  begin update public.office_anfragen set antwort = 'anders' where id = id1; r := r || 'a_antwort=ja; ';
  exception when others then r := r || 'a_antwort=nein; '; end;
  begin update public.office_anfragen set status = 'zurueckgezogen' where id = id1; r := r || 'a_zurueck=ja; ';
  exception when others then r := r || 'a_zurueck=nein; '; end;
  perform set_config('request.jwt.claims', format(sub, b), true);
  begin
    execute 'reset role';
    perform set_config('request.jwt.claims', format(sub, b), true);
    update public.office_anfragen set text = 'anderer Text' where id = id1; r := r || 'text_aendern=ja; ';
  exception when others then r := r || 'text_aendern=nein; '; end;
  execute 'set local role authenticated';
  update public.office_anfragen set status = 'erledigt' where id = id1;
  select status into t from public.office_anfragen where id = id1; r := r || 'erledigt=' || t || '; ';
  execute 'reset role';
  select count(*) into n from public.office_push_nachrichten where user_id = a and quelle_id = id1; r := r || 'mitteilungen_a=' || n || '; ';
  execute 'set local role authenticated';
  -- Eine zweite Anfrage ohne Projekt zieht A zurück; danach antwortet B nicht mehr; C ändert nichts.
  perform set_config('request.jwt.claims', format(sub, a), true);
  insert into public.office_anfragen(an,titel,text,quelle) values (b,'Termin Bemusterung','Hast du Zeit für die Bemusterung am Dienstag?','hand') returning id into id2;
  update public.office_anfragen set status = 'zurueckgezogen' where id = id2;
  select status into t from public.office_anfragen where id = id2; r := r || 'zurueck=' || t || '; ';
  perform set_config('request.jwt.claims', format(sub, b), true);
  begin update public.office_anfragen set status = 'beantwortet', antwort = 'ja' where id = id2; r := r || 'b_nach_zurueck=ja; ';
  exception when others then r := r || 'b_nach_zurueck=nein; '; end;
  perform set_config('request.jwt.claims', format(sub, c), true);
  update public.office_anfragen set status = 'abgelehnt' where id in (id1, id2);
  get diagnostics n = row_count; r := r || 'c_aendert=' || n || '; ';
  execute 'reset role';
  if r <> erwartet then raise exception E'Anfragen:\n  erwartet %\n  bekommen %', erwartet, r; end if;
  raise notice 'office_anfragen: %', r;
end
$test$;
rollback;
