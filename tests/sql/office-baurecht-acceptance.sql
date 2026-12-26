-- Abnahme · Baurecht eines Hauses (Migration 20261226200000_office_baurecht.sql). Erfundene Personen und Projekte; alles wird zurückgerollt. A ist im
-- Projektteam, B Mitglied ohne Team, C Admin. Geprüft wird:
--  · Ergebnis: A legt ein Paket an und überschreibt es (wie die Funktion mit seiner Sitzung), der Ersteller bleibt; B sieht und schreibt nichts; C sieht es;
--  · zwei Häuser eines Projekts stehen nebeneinander, dasselbe Paket eines Hauses nur einmal;
--  · Sperre: Wer ein Paket gerade liest, hält es; ein zweiter bekommt es erst, wenn die Sperre alt ist;
--  · Entscheid: A hakt ab, öffnet wieder; niemand löscht; ein unbekannter Stand geht nicht;
--  · im Hintergrund schreibt der Dienst; ohne Anmeldung geht nichts; für ein abgeschlossenes Projekt entsteht nichts Neues.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('fb440000-0000-4000-8000-00000000000a','authenticated','authenticated','fb44a@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('fb440000-0000-4000-8000-00000000000b','authenticated','authenticated','fb44b@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('fb440000-0000-4000-8000-00000000000c','authenticated','authenticated','fb44c@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('fb440000-0000-4000-8000-00000000000a','fb44a@example.invalid','Recht A','member',true,false),
 ('fb440000-0000-4000-8000-00000000000b','fb44b@example.invalid','Recht B','member',true,false),
 ('fb440000-0000-4000-8000-00000000000c','fb44c@example.invalid','Recht C','admin',true,false);
insert into public.office_projects(id,number,name,status) values ('fb440000-0000-4000-8000-0000000000e1','9944','Testhaus Recht','aktiv'),('fb440000-0000-4000-8000-0000000000e2','9945','Testhaus Archiv','archiviert');
insert into public.office_project_members(project_id,user_id,added_by) values
 ('fb440000-0000-4000-8000-0000000000e1','fb440000-0000-4000-8000-00000000000a','fb440000-0000-4000-8000-00000000000a'),
 ('fb440000-0000-4000-8000-0000000000e2','fb440000-0000-4000-8000-00000000000a','fb440000-0000-4000-8000-00000000000a');

do $test$
declare
  p constant uuid := 'fb440000-0000-4000-8000-0000000000e1'; alt constant uuid := 'fb440000-0000-4000-8000-0000000000e2';
  a constant text := 'fb440000-0000-4000-8000-00000000000a'; b constant text := 'fb440000-0000-4000-8000-00000000000b'; c constant text := 'fb440000-0000-4000-8000-00000000000c';
  sub constant text := '{"sub":"%s","role":"authenticated"}'; n integer; z public.office_baurecht; e public.office_baurecht_entscheide;
begin
  -- A, im Team
  perform set_config('request.jwt.claims', format(sub, a), true); execute 'set local role authenticated';
  insert into public.office_baurecht(project_id, paket, spur, laeuft_seit) values (p, 'rettung', '', now());
  insert into public.office_baurecht(project_id, haus, paket) values (p, 'Haus B', 'rettung'), (p, '', 'technik-2');
  begin insert into public.office_baurecht(project_id, paket) values (p, 'rettung'); raise exception 'dasselbe Paket zweimal'; exception when unique_violation then null; end;
  begin insert into public.office_baurecht(project_id, paket) values (p, 'Rettung!'); raise exception 'fremder Name'; exception when check_violation then null; end;
  begin insert into public.office_baurecht(project_id, paket, ergebnis) values (p, 'dach', '[]'); raise exception 'Ergebnis ist kein Objekt'; exception when check_violation then null; end;
  begin insert into public.office_baurecht(project_id, paket) values (alt, 'rettung'); raise exception 'archiviertes Projekt'; exception when insufficient_privilege then null; end;
  -- Die Sperre: jung hält sie, alt nicht
  update public.office_baurecht set laeuft_seit = now() where project_id = p and haus = '' and paket = 'rettung' and (laeuft_seit is null or laeuft_seit < now() - interval '4 minutes'); get diagnostics n = row_count; if n <> 0 then raise exception 'Sperre übergangen'; end if;
  update public.office_baurecht set laeuft_seit = now() - interval '5 minutes' where project_id = p and haus = '' and paket = 'rettung';
  update public.office_baurecht set laeuft_seit = now() where project_id = p and haus = '' and paket = 'rettung' and (laeuft_seit is null or laeuft_seit < now() - interval '4 minutes'); get diagnostics n = row_count; if n <> 1 then raise exception 'alte Sperre hält noch'; end if;
  -- Ablegen, wie es die Funktion tut
  insert into public.office_baurecht(project_id, haus, paket, spur, ergebnis, version, geprueft_am) values (p, '', 'rettung', 'a1.b2', '{"v":1,"punkte":[]}', 'baurecht-1', now())
    on conflict (project_id, haus, paket) do update set spur = excluded.spur, ergebnis = excluded.ergebnis, version = excluded.version, geprueft_am = excluded.geprueft_am, laeuft_seit = null, created_by = b::uuid;
  select * into z from public.office_baurecht where project_id = p and haus = '' and paket = 'rettung';
  if z.spur <> 'a1.b2' or z.ergebnis->>'v' <> '1' or z.laeuft_seit is not null or z.created_by <> a::uuid or z.updated_by <> a::uuid then raise exception 'abgelegt %', z; end if;
  -- Entscheide
  insert into public.office_baurecht_entscheide(project_id, regel, stand, bei) values (p, 'treppe/by-baybo:32/6', 'erledigt', 'offen');
  update public.office_baurecht_entscheide set stand = 'offen', created_by = b::uuid where project_id = p and regel = 'treppe/by-baybo:32/6';
  select * into e from public.office_baurecht_entscheide where project_id = p; if e.stand <> 'offen' or e.created_by <> a::uuid then raise exception 'Entscheid %', e; end if;
  begin insert into public.office_baurecht_entscheide(project_id, regel, stand) values (p, 'dach/by-baybo:30/1', 'vielleicht'); raise exception 'unbekannter Stand'; exception when check_violation then null; end;
  begin delete from public.office_baurecht_entscheide where project_id = p; raise exception 'gelöscht'; exception when insufficient_privilege then null; end;
  begin delete from public.office_baurecht where project_id = p; raise exception 'Ergebnis gelöscht'; exception when insufficient_privilege then null; end;

  -- B, Mitglied, nicht im Team
  perform set_config('request.jwt.claims', format(sub, b), true);
  select count(*) into n from public.office_baurecht; if n <> 0 then raise exception 'B sieht %', n; end if;
  select count(*) into n from public.office_baurecht_entscheide; if n <> 0 then raise exception 'B sieht Entscheide %', n; end if;
  update public.office_baurecht set spur = 'x' where project_id = p; get diagnostics n = row_count; if n <> 0 then raise exception 'B ändert'; end if;
  begin insert into public.office_baurecht(project_id, paket) values (p, 'planung'); raise exception 'B legt an'; exception when insufficient_privilege then null; end;
  begin insert into public.office_baurecht_entscheide(project_id, regel, stand) values (p, 'dach/by-baybo:30/1', 'nicht'); raise exception 'B entscheidet'; exception when insufficient_privilege then null; end;
  -- C, Admin
  perform set_config('request.jwt.claims', format(sub, c), true);
  select count(*) into n from public.office_baurecht where project_id = p; if n <> 3 then raise exception 'C sieht %', n; end if;

  -- Der Dienst, im Hintergrund
  perform set_config('request.jwt.claims', '{}', true); execute 'set local role service_role';
  insert into public.office_baurecht(project_id, haus, paket, spur, geprueft_am) values (p, '', 'vorab', 'c3', now()) on conflict (project_id, haus, paket) do update set spur = excluded.spur;
  update public.office_baurecht set spur = 'd4' where project_id = p and paket = 'vorab'; select updated_by is null into strict e.stand from public.office_baurecht where project_id = p and paket = 'vorab'; if e.stand <> 'true' then raise exception 'der Dienst ist keine Person'; end if;
  -- ohne Anmeldung
  execute 'set local role anon';
  begin perform 1 from public.office_baurecht; raise exception 'ohne Anmeldung'; exception when insufficient_privilege then null; end;
  execute 'reset role';
end $test$;
rollback;
