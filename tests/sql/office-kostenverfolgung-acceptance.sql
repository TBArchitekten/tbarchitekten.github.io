-- Abnahme · Kostenverfolgung (Migration office_kostenverfolgung, 29.12.2026). Erfundene Personen, Projekte und Beträge; alles wird zurückgerollt.
-- A ist im Projektteam, B ist Mitglied des Office, aber nicht im Team, C leitet das Projekt. Geprüft wird:
--  · Lesen und Schreiben nur Team und Leitung; B sieht nichts und legt nichts an
--  · Ein Auftrag braucht seinen Tag, eine Vergabe aus einem anderen Projekt geht nicht, je Vergabe nur einer
--  · Ein Nachtrag trägt Tag und Namen der Entscheidung, den Namen schreibt die Datenbank
--  · Eine Rechnung beginnt als «zu prüfen»; Prüfen verlangt die Beträge und trägt Namen und Zeit; danach bleiben die Beträge, bis die Prüfung
--    zurückgenommen ist; bezahlt nur mit Tag und Betrag
--  · Entfernen: das Team, was noch nichts bindet; Geprüftes nur die Leitung; ein Auftrag mit Rechnungen bleibt
--  · Der Verlauf nennt Betrag und Stand
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('f9710000-0000-4000-8000-00000000000a','authenticated','authenticated','kv-a@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9710000-0000-4000-8000-00000000000b','authenticated','authenticated','kv-b@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9710000-0000-4000-8000-00000000000c','authenticated','authenticated','kv-c@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('f9710000-0000-4000-8000-00000000000a','kv-a@example.invalid','Kosten A','member',true,false),
 ('f9710000-0000-4000-8000-00000000000b','kv-b@example.invalid','Kosten B','member',true,false),
 ('f9710000-0000-4000-8000-00000000000c','kv-c@example.invalid','Kosten C','member',true,false);
insert into public.office_projects(id,number,name,status,projektleiter_id) values
 ('f9710000-0000-4000-8000-0000000000e1','9907','Testhaus Kosten','aktiv','f9710000-0000-4000-8000-00000000000c'),
 ('f9710000-0000-4000-8000-0000000000e2','9908','Testhaus Andere','aktiv',null);
insert into public.office_project_members(project_id,user_id,added_by) values
 ('f9710000-0000-4000-8000-0000000000e1','f9710000-0000-4000-8000-00000000000a','f9710000-0000-4000-8000-00000000000c'),
 ('f9710000-0000-4000-8000-0000000000e2','f9710000-0000-4000-8000-00000000000b','f9710000-0000-4000-8000-00000000000b');
insert into public.office_vergaben(id,project_id,titel,ve,owner_id,state) values
 ('f9710000-0000-4000-8000-0000000000d1','f9710000-0000-4000-8000-0000000000e1','Rohbau','01','f9710000-0000-4000-8000-00000000000a','{}'),
 ('f9710000-0000-4000-8000-0000000000d2','f9710000-0000-4000-8000-0000000000e2','Rohbau','01','f9710000-0000-4000-8000-00000000000b','{}');

do $test$
declare
  r text := ''; t text; n integer; k bigint; v_a uuid; v_r uuid; x record;
  p constant uuid := 'f9710000-0000-4000-8000-0000000000e1';
  vg constant uuid := 'f9710000-0000-4000-8000-0000000000d1';
  fremd constant uuid := 'f9710000-0000-4000-8000-0000000000d2';
  a constant uuid := 'f9710000-0000-4000-8000-00000000000a';
  b constant uuid := 'f9710000-0000-4000-8000-00000000000b';
  c constant uuid := 'f9710000-0000-4000-8000-00000000000c';
  sub constant text := '{"sub":"%s","role":"authenticated"}';
  erwartet constant text :=
       'ohne_tag=nein; fremde_vergabe=nein; auftrag=41930000; zweiter=nein; lesen_B=0; anlegen_B=nein; aendern_B=0; '
    || 'nachtrag_ohne_tag=nein; nachtrag=A|2027-04-14; zurueck_offen=leer; '
    || 'beginnt=nein; ohne_betrag=nein; geprueft=A|ja; aendern_danach=nein; doppelt=nein; ohne_zahlung=nein; bezahlt=10000000; zahlung_weg=leer; pruefung_weg=leer; frei=1; '
    || 'loeschen_A=0; auftrag_loeschen=nein; loeschen_C=1; leer_weg=1; '
    || 'verlauf=Auftrag Rohbau|419300.00|erteilt; verlauf_nt=beauftragt; verlauf_re=1. Abschlag Rohbau; stumm=0; ';
begin
  perform set_config('request.jwt.claims', format(sub, a), true); execute 'set local role authenticated';
  begin insert into public.office_auftraege(project_id,titel,auftrag_cent) values (p,'Rohbau',1); r := r || 'ohne_tag=ja; '; exception when check_violation then r := r || 'ohne_tag=nein; '; end;
  begin insert into public.office_auftraege(project_id,titel,vergabe_id) values (p,'Rohbau',fremd); r := r || 'fremde_vergabe=ja; '; exception when others then r := r || 'fremde_vergabe=nein; '; end;
  insert into public.office_auftraege(project_id,nr,titel,vergabe_id,gewerke,firma,auftrag_cent,auftrag_am,bedingungen) values (p,'01','Rohbau',vg,'{BM}','Baufirma Muster',41930000,'2027-02-05','{"einbehalt":5}') returning id, auftrag_cent into v_a, k;
  r := r || 'auftrag=' || k || '; ';
  begin insert into public.office_auftraege(project_id,titel,vergabe_id) values (p,'Noch einer',vg); r := r || 'zweiter=ja; '; exception when unique_violation then r := r || 'zweiter=nein; '; end;
  execute 'reset role';

  -- B ist nicht im Team.
  perform set_config('request.jwt.claims', format(sub, b), true); execute 'set local role authenticated';
  select count(*) into n from public.office_auftraege where project_id = p; r := r || 'lesen_B=' || n || '; ';
  begin insert into public.office_auftraege(project_id,titel) values (p,'Fremd'); r := r || 'anlegen_B=ja; '; exception when insufficient_privilege then r := r || 'anlegen_B=nein; '; end;
  with u as (update public.office_auftraege set titel = 'Übernommen' where id = v_a returning 1) select count(*) into n from u; r := r || 'aendern_B=' || n || '; ';
  execute 'reset role';

  -- Nachtrag: Tag und Name der Entscheidung
  perform set_config('request.jwt.claims', format(sub, a), true); execute 'set local role authenticated';
  insert into public.office_nachtraege(project_id,auftrag_id,nr,titel,grund,angebot_cent) values (p,v_a,1,'Fels in der Baugrube','baugrund',1240000);
  begin update public.office_nachtraege set stand = 'beauftragt' where auftrag_id = v_a and nr = 1; r := r || 'nachtrag_ohne_tag=ja; '; exception when check_violation then r := r || 'nachtrag_ohne_tag=nein; '; end;
  update public.office_nachtraege set stand = 'beauftragt', entschieden_am = '2027-04-14', entschieden_von = b where auftrag_id = v_a and nr = 1 returning entschieden_von, entschieden_am into x;
  r := r || 'nachtrag=' || case x.entschieden_von when a then 'A' when b then 'B' else '?' end || '|' || x.entschieden_am || '; ';
  update public.office_nachtraege set stand = 'offen' where auftrag_id = v_a and nr = 1 returning entschieden_von, entschieden_am into x; r := r || 'zurueck_offen=' || case when x.entschieden_von is null and x.entschieden_am is null then 'leer' else 'voll' end || '; ';
  update public.office_nachtraege set stand = 'beauftragt', entschieden_am = '2027-04-14' where auftrag_id = v_a and nr = 1;

  -- Rechnung
  begin insert into public.office_rechnungen(project_id,auftrag_id,nr,gefordert_cent,geprueft_cent,zahlbar_cent,stand) values (p,v_a,1,11800000,11800000,1,'geprueft'); r := r || 'beginnt=ja; '; exception when others then r := r || 'beginnt=nein; '; end;
  insert into public.office_rechnungen(project_id,auftrag_id,nr,gefordert_cent,eingegangen_am) values (p,v_a,1,11800000,'2027-03-01') returning id into v_r;
  begin update public.office_rechnungen set stand = 'geprueft' where id = v_r; r := r || 'ohne_betrag=ja; '; exception when others then r := r || 'ohne_betrag=nein; '; end;
  update public.office_rechnungen set stand = 'geprueft', geprueft_cent = 11800000, einbehalt_cent = 702100, zahlbar_cent = 13339900, geprueft_von = b where id = v_r returning geprueft_von, geprueft_am into x;
  r := r || 'geprueft=' || case x.geprueft_von when a then 'A' when b then 'B' else '?' end || '|' || case when x.geprueft_am is not null then 'ja' else 'nein' end || '; ';
  begin update public.office_rechnungen set geprueft_cent = 1 where id = v_r; r := r || 'aendern_danach=ja; '; exception when others then r := r || 'aendern_danach=nein; '; end;
  begin insert into public.office_rechnungen(project_id,auftrag_id,nr,gefordert_cent) values (p,v_a,1,1); r := r || 'doppelt=ja; '; exception when unique_violation then r := r || 'doppelt=nein; '; end;
  begin update public.office_rechnungen set stand = 'bezahlt' where id = v_r; r := r || 'ohne_zahlung=ja; '; exception when others then r := r || 'ohne_zahlung=nein; '; end;
  update public.office_rechnungen set stand = 'bezahlt', bezahlt_am = '2027-03-22', bezahlt_cent = 10000000 where id = v_r returning bezahlt_cent into k; r := r || 'bezahlt=' || k || '; ';
  update public.office_rechnungen set stand = 'geprueft' where id = v_r returning bezahlt_cent, bezahlt_am into x; r := r || 'zahlung_weg=' || case when x.bezahlt_cent is null and x.bezahlt_am is null then 'leer' else 'voll' end || '; ';
  update public.office_rechnungen set stand = 'offen' where id = v_r returning geprueft_am, geprueft_von, zahlbar_cent into x; r := r || 'pruefung_weg=' || case when x.geprueft_am is null and x.geprueft_von is null and x.zahlbar_cent is null then 'leer' else 'voll' end || '; ';
  -- Zurückgegeben: Die Nummer ist wieder frei.
  update public.office_rechnungen set stand = 'zurueck' where id = v_r;
  with u as (insert into public.office_rechnungen(project_id,auftrag_id,nr,gefordert_cent) values (p,v_a,1,11700000) returning id) select id into v_r from u; r := r || 'frei=1; ';
  update public.office_rechnungen set stand = 'geprueft', geprueft_cent = 11700000, zahlbar_cent = 13000000 where id = v_r;
  with u as (delete from public.office_rechnungen where id = v_r returning 1) select count(*) into n from u; r := r || 'loeschen_A=' || n || '; ';
  execute 'reset role';

  perform set_config('request.jwt.claims', format(sub, c), true); execute 'set local role authenticated';
  begin delete from public.office_auftraege where id = v_a; r := r || 'auftrag_loeschen=ja; '; exception when foreign_key_violation or restrict_violation then r := r || 'auftrag_loeschen=nein; '; end;
  with u as (delete from public.office_rechnungen where id = v_r returning 1) select count(*) into n from u; r := r || 'loeschen_C=' || n || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', format(sub, a), true); execute 'set local role authenticated';
  insert into public.office_auftraege(project_id,titel,gewerke) values (p,'Estrich und Bodenbeläge','{ES,BO}');
  with u as (delete from public.office_auftraege where project_id = p and titel like 'Estrich%' returning 1) select count(*) into n from u; r := r || 'leer_weg=' || n || '; ';
  execute 'reset role';

  select titel || '|' || (details #>> '{betrag,neu,betrag}') || '|' || (details #>> '{stand,neu,status}') into t from public.office_projekt_ereignisse where project_id = p and bereich = 'kosten' and titel like 'Auftrag%' and art = 'neu'; r := r || 'verlauf=' || t || '; ';
  select details #>> '{stand,neu,status}' into t from public.office_projekt_ereignisse where project_id = p and titel like 'Nachtrag N1 Fels%' and art = 'geaendert' order by id desc limit 1; r := r || 'verlauf_nt=' || coalesce(t,'-') || '; ';
  select titel into t from public.office_projekt_ereignisse where project_id = p and titel like '1. Abschlag%' and art = 'neu' order by id limit 1; r := r || 'verlauf_re=' || coalesce(t,'-') || '; ';
  -- Eine Einheit ohne Auftrag ist kein Ereignis.
  select count(*) into n from public.office_projekt_ereignisse where project_id = p and titel like '%Estrich%'; r := r || 'stumm=' || n || '; ';
  if r <> erwartet then raise exception 'Kostenverfolgung: % / erwartet: %', r, erwartet; end if;
  raise notice 'Kostenverfolgung in Ordnung';
end $test$;
rollback;
