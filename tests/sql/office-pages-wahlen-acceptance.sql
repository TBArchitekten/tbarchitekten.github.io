-- Abnahme · Pages: Wahl der Bauherrschaft (Migration 20261221080000_office_pages_wahlen.sql), 21.12.2026.
-- Erfundene Personen und Projekte; alles läuft in einer Transaktion, die am Ende zurückgerollt wird.
-- A = Projektleitung von P und Q, B = Team von P, C = Mitglied ohne Bezug zu P. Die Tür (pages-tuer) schreibt mit der
-- Service-Rolle; hier steht dafür die Rolle postgres. Geprüft: nur Zeilen der Entscheidungsliste desselben Projekts,
-- lesen Team und Projektleitung, schreiben kein Konto, ein Ereignis je Wahl (zwei Wahlen kurz hintereinander werden eines,
-- mit der neuesten), und die Entscheidungsliste selbst bleibt unverändert.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('a0000000-0000-4000-8000-0000000033a1','authenticated','authenticated','wa-a@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('b0000000-0000-4000-8000-0000000033b1','authenticated','authenticated','wa-b@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('c0000000-0000-4000-8000-0000000033c1','authenticated','authenticated','wa-c@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('a0000000-0000-4000-8000-0000000033a1','wa-a@example.invalid','WA Leitung','projektleiter',true,false),
 ('b0000000-0000-4000-8000-0000000033b1','wa-b@example.invalid','WA Team','member',true,false),
 ('c0000000-0000-4000-8000-0000000033c1','wa-c@example.invalid','WA Fremd','member',true,false);
insert into public.office_projects(id,number,name,status,projektleiter_id,created_by) values
 ('e0000000-0000-4000-8000-0000000033f1','WA-1','Wahltest P','aktiv','a0000000-0000-4000-8000-0000000033a1','a0000000-0000-4000-8000-0000000033a1'),
 ('e0000000-0000-4000-8000-0000000033f2','WA-2','Wahltest Q','aktiv','a0000000-0000-4000-8000-0000000033a1','a0000000-0000-4000-8000-0000000033a1');
insert into public.office_project_members(project_id,user_id,added_by) values
 ('e0000000-0000-4000-8000-0000000033f1','b0000000-0000-4000-8000-0000000033b1','a0000000-0000-4000-8000-0000000033a1');
insert into public.office_projektdokumente(id,project_id,art,owner_id) values
 ('d0000000-0000-4000-8000-0000000033d1','e0000000-0000-4000-8000-0000000033f1','entscheidungsliste','a0000000-0000-4000-8000-0000000033a1'),
 ('d0000000-0000-4000-8000-0000000033d2','e0000000-0000-4000-8000-0000000033f1','klaerungsliste','a0000000-0000-4000-8000-0000000033a1'),
 ('d0000000-0000-4000-8000-0000000033d3','e0000000-0000-4000-8000-0000000033f2','entscheidungsliste','a0000000-0000-4000-8000-0000000033a1');
insert into public.office_projektdokument_zeilen(id,dokument_id,created_by,daten) values
 ('70000000-0000-4000-8000-0000000033e1','d0000000-0000-4000-8000-0000000033d1','a0000000-0000-4000-8000-0000000033a1',
  '{"thema":"Bodenbelag","status":"vorgelegt","optionen":[{"id":"A","text":"Parkett"},{"id":"B","text":"Terrazzo"}]}'),
 ('70000000-0000-4000-8000-0000000033e2','d0000000-0000-4000-8000-0000000033d2','a0000000-0000-4000-8000-0000000033a1','{"sachverhalt":"Klärung","status":"offen"}'),
 ('70000000-0000-4000-8000-0000000033e3','d0000000-0000-4000-8000-0000000033d3','a0000000-0000-4000-8000-0000000033a1',
  '{"thema":"Fenster","status":"vorgelegt","optionen":[{"id":"A","text":"Holz"}]}');
do $test$
declare
  r text := ''; n int; t text; v text; r_ueber text;
  erwartet constant text := 'wahl1=ok; ereignisse=1; neu=A; wahl2=ok; ereignisse=1; alt=-; neu=B; ueber=Pages; klaerung=verweigert; '
    || 'fremdes_projekt=verweigert; leer=verweigert; fassung_falsch=verweigert; daten_falsch=verweigert; liste_unveraendert=ja; '
    || 'B_sieht=2; B_insert=verweigert; B_update=verweigert; B_delete=verweigert; A_sieht=2; C_sieht=0; anon=verweigert; ';
  p constant uuid := 'e0000000-0000-4000-8000-0000000033f1';
  z1 constant uuid := '70000000-0000-4000-8000-0000000033e1';
  z2 constant uuid := '70000000-0000-4000-8000-0000000033e2';
  z3 constant uuid := '70000000-0000-4000-8000-0000000033e3';
begin
  -- Die Tür meldet die Wahl A, kurz darauf B: ein Ereignis «Entscheidungsliste Nr 1», zuletzt mit B.
  insert into public.office_pages_wahlen(project_id,zeile_id,variante,variante_text,wer) values (p,z1,'A','Parkett','Frau Test');
  r := r || 'wahl1=ok; ';
  select count(*) into n from public.office_projekt_ereignisse where project_id = p and bereich = 'liste' and ref_id = z1::text and details ? 'bauherr_wahl';
  r := r || 'ereignisse=' || n || '; ';
  select e.details -> 'bauherr_wahl' ->> 'neu' into v from public.office_projekt_ereignisse e
   where e.project_id = p and e.ref_id = z1::text and e.details ? 'bauherr_wahl' order by e.id desc limit 1;
  r := r || 'neu=' || coalesce(v, '-') || '; ';
  -- Seit dem Befund von Dot (21.12.2026) mit der Fassung der Variante und ihren Angaben beim Wählen.
  insert into public.office_pages_wahlen(project_id,zeile_id,variante,variante_text,wer,fassung,variante_daten)
    values (p,z1,'B','Terrazzo','Frau Test','0123456789abcdef','{"text":"Terrazzo","kennwert":"320 €/m²"}');
  r := r || 'wahl2=ok; ';
  select count(*) into n from public.office_projekt_ereignisse where project_id = p and bereich = 'liste' and ref_id = z1::text and details ? 'bauherr_wahl';
  r := r || 'ereignisse=' || n || '; ';
  select e.details -> 'bauherr_wahl' ->> 'alt', e.details -> 'bauherr_wahl' ->> 'neu', e.details ->> 'ueber' into t, v, r_ueber
    from public.office_projekt_ereignisse e where e.project_id = p and e.ref_id = z1::text and e.details ? 'bauherr_wahl' order by e.id desc limit 1;
  r := r || 'alt=' || coalesce(t, '-') || '; neu=' || coalesce(v, '-') || '; ueber=' || coalesce(r_ueber, '-') || '; ';
  -- Nur Zeilen einer Entscheidungsliste desselben Projekts; eine Variante ist nie leer.
  begin
    insert into public.office_pages_wahlen(project_id,zeile_id,variante,wer) values (p,z2,'A','Frau Test');
    r := r || 'klaerung=ERLAUBT(FEHLER); ';
  exception when others then r := r || 'klaerung=verweigert; ';
  end;
  begin
    insert into public.office_pages_wahlen(project_id,zeile_id,variante,wer) values (p,z3,'A','Frau Test');
    r := r || 'fremdes_projekt=ERLAUBT(FEHLER); ';
  exception when others then r := r || 'fremdes_projekt=verweigert; ';
  end;
  begin
    insert into public.office_pages_wahlen(project_id,zeile_id,variante,wer) values (p,z1,'  ','Frau Test');
    r := r || 'leer=ERLAUBT(FEHLER); ';
  exception when others then r := r || 'leer=verweigert; ';
  end;
  -- Die Fassung ist immer ein Fingerabdruck aus 16 Hex-Zeichen, die Angaben sind ein Objekt.
  begin
    insert into public.office_pages_wahlen(project_id,zeile_id,variante,wer,fassung) values (p,z1,'A','Frau Test','ABC');
    r := r || 'fassung_falsch=ERLAUBT(FEHLER); ';
  exception when others then r := r || 'fassung_falsch=verweigert; ';
  end;
  begin
    insert into public.office_pages_wahlen(project_id,zeile_id,variante,wer,variante_daten) values (p,z1,'A','Frau Test','["Parkett"]');
    r := r || 'daten_falsch=ERLAUBT(FEHLER); ';
  exception when others then r := r || 'daten_falsch=verweigert; ';
  end;
  -- Die Entscheidungsliste bleibt, wie sie war: keine neue Revision, Status «vorgelegt», keine Wahl in ihren Daten.
  select case when z.server_revision = 1 and z.daten ->> 'status' = 'vorgelegt' and not (z.daten ? 'bauherr_wahl') then 'ja' else 'nein' end
    into t from public.office_projektdokument_zeilen z where z.id = z1;
  r := r || 'liste_unveraendert=' || t || '; ';

  -- B (Team von P) liest, schreibt aber nicht.
  perform set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-0000000033b1","role":"authenticated"}', true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_pages_wahlen where project_id = p; r := r || 'B_sieht=' || n || '; ';
  begin
    insert into public.office_pages_wahlen(project_id,zeile_id,variante,wer) values (p,z1,'A','Team');
    r := r || 'B_insert=ERLAUBT(FEHLER); ';
  exception when others then r := r || 'B_insert=verweigert; ';
  end;
  begin
    update public.office_pages_wahlen set variante = 'A' where project_id = p;
    r := r || 'B_update=ERLAUBT(FEHLER); ';
  exception when others then r := r || 'B_update=verweigert; ';
  end;
  begin
    delete from public.office_pages_wahlen where project_id = p;
    r := r || 'B_delete=ERLAUBT(FEHLER); ';
  exception when others then r := r || 'B_delete=verweigert; ';
  end;
  execute 'reset role';

  -- A (Projektleitung) liest; C (ohne Bezug) sieht nichts; anon hat keinen Zugriff.
  perform set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-0000000033a1","role":"authenticated"}', true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_pages_wahlen where project_id = p; r := r || 'A_sieht=' || n || '; ';
  execute 'reset role';
  perform set_config('request.jwt.claims', '{"sub":"c0000000-0000-4000-8000-0000000033c1","role":"authenticated"}', true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_pages_wahlen where project_id = p; r := r || 'C_sieht=' || n || '; ';
  execute 'reset role';
  execute 'set local role anon';
  begin
    select count(*) into n from public.office_pages_wahlen; r := r || 'anon=ERLAUBT(FEHLER); ';
  exception when others then r := r || 'anon=verweigert; ';
  end;
  execute 'reset role';
  if r <> erwartet then
    raise exception 'Wahlen in Pages weichen ab. Erwartet: % Erhalten: %', erwartet, r;
  end if;
  raise notice 'Wahlen in Pages: %', r;
end $test$;
rollback;
-- Nichts davon darf bleiben.
do $test$ begin
  if exists(select 1 from public.office_projects where id in ('e0000000-0000-4000-8000-0000000033f1','e0000000-0000-4000-8000-0000000033f2'))
     or exists(select 1 from public.office_pages_wahlen where project_id in ('e0000000-0000-4000-8000-0000000033f1','e0000000-0000-4000-8000-0000000033f2')) then
    raise exception 'Testdaten der Wahlen in Pages sind nach dem Zurückrollen geblieben';
  end if;
end $test$;
