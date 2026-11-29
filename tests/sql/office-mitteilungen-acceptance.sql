-- Abnahme · Mitteilungen im Browser und Zeiten je Person (Migration office_mitteilungen_browser). Erfundene Personen;
-- alles wird zurückgerollt. A, B und C sind Mitglieder, C hat kein Gerät. Geprüft wird:
--  · A meldet einen Browser an (nur Adressen der Push-Dienste, gültige Schlüssel); A sieht ihn ohne Adresse und
--    Schlüssel, B sieht ihn nicht; meldet sich B im selben Browser an, wandert er zu B;
--  · der Test geht an jedes angemeldete Gerät (auch nur ein Browser), ohne Gerät «kein_geraet»; nach dem Abmelden ebenso;
--  · Zeiten: nur über die Funktion, Beginn vor Ende, mindestens ein Tag; der nächste Zeitpunkt in Europe/Berlin;
--  · eine Anfrage außerhalb der Zeiten wartet bis zu deren Beginn; die eigene Nachricht des Assistenten erreicht auch
--    einen Browser;
--  · niemand schreibt die Tabellen direkt, anon ruft keine Funktion.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('f9700000-0000-4000-8000-00000000000a','authenticated','authenticated','mi-a@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9700000-0000-4000-8000-00000000000b','authenticated','authenticated','mi-b@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('f9700000-0000-4000-8000-00000000000c','authenticated','authenticated','mi-c@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('f9700000-0000-4000-8000-00000000000a','mi-a@example.invalid','Mitteilung A','member',true,false),
 ('f9700000-0000-4000-8000-00000000000b','mi-b@example.invalid','Mitteilung B','member',true,false),
 ('f9700000-0000-4000-8000-00000000000c','mi-c@example.invalid','Mitteilung C','member',true,false);
insert into public.conversations(id,user_id,app_scope) values
 ('f9700000-0000-4000-8000-0000000000b1','f9700000-0000-4000-8000-00000000000b','isabella');

do $test$
declare
  r text := ''; t text; n integer; id1 uuid; anfrage uuid;
  a constant uuid := 'f9700000-0000-4000-8000-00000000000a';
  b constant uuid := 'f9700000-0000-4000-8000-00000000000b';
  c constant uuid := 'f9700000-0000-4000-8000-00000000000c';
  sub constant text := '{"sub":"%s","role":"authenticated"}';
  ep1 constant text := 'https://fcm.googleapis.com/fcm/send/abcDEF123-_xyz:APA91bFakeTokenForTestsOnly0123456789';
  ep2 constant text := 'https://wns2-par02p.notify.windows.com/w/?token=BQYAAABfakeTokenForTests';
  p256 constant text := 'B' || repeat('Ab1-', 21) || 'Xy';
  auth16 constant text := 'Qx7-' || repeat('k', 18);
  heute smallint := extract(isodow from (now() at time zone 'Europe/Berlin'))::smallint;
  erwartet constant text :=
       'anmelden=ja; a_sieht=1|Edge · Windows; a_endpoint=verboten; a_schluessel=verboten; fremd=nein; schluessel_kaputt=nein; '
    || 'b_sieht=0; wandert=0|1; zweiter=ja; a_test=wartet; a_test_nochmal=schon_unterwegs; c_test=kein_geraet; '
    || 'abmelden=1; a_aktiv=0; a_direkt=nein; '
    || 'zeiten={"bis": "17:00", "von": "08:00", "tage": [1, 2, 3, 4, 5], "immer": false}; zeiten_falsch=nein; ohne_tag=nein; zeiten_direkt=nein; '
    || 'di_10=Tue 2026-12-01 10:00; di_18=Wed 2026-12-02 08:00; sa_10=Mon 2026-12-07 08:00; mo_6=Mon 2026-12-07 08:00; '
    || 'b_fr_1930=Mon 2026-12-07 07:30; b_so_12=Mon 2026-12-07 07:30; b_mi_8=Wed 2026-12-02 08:00; '
    || 'anfrage_wartet=ja; anfrage_gueltig=12:00:00; romy_browser=1; anon=nein; ';
begin
  -- A meldet einen Browser an und sieht ihn ohne Adresse und Schlüssel.
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  id1 := public.office_push_browser_anmelden(ep1, p256 || '=', auth16 || '==', '  Edge  ·   Windows ');
  r := r || 'anmelden=' || case when id1 is not null then 'ja' else 'nein' end || '; ';
  select count(*)::text || '|' || max(geraet) into t from public.office_push_browser;
  r := r || 'a_sieht=' || t || '; ';
  begin perform endpoint from public.office_push_browser; r := r || 'a_endpoint=sichtbar; ';
  exception when insufficient_privilege then r := r || 'a_endpoint=verboten; '; end;
  begin perform p256dh, auth_key from public.office_push_browser; r := r || 'a_schluessel=sichtbar; ';
  exception when insufficient_privilege then r := r || 'a_schluessel=verboten; '; end;
  -- Nur Push-Dienste der Browser, nur gültige Schlüssel.
  begin perform public.office_push_browser_anmelden('https://example.invalid/push/abcdefghijklmnopqrstuvwxyz', p256, auth16);
    r := r || 'fremd=ja; ';
  exception when others then r := r || 'fremd=nein; '; end;
  begin perform public.office_push_browser_anmelden(ep2, 'kurz', auth16); r := r || 'schluessel_kaputt=ja; ';
  exception when others then r := r || 'schluessel_kaputt=nein; '; end;
  -- B sieht nichts von A; meldet sich B im selben Browser an, wandert er zu B.
  perform set_config('request.jwt.claims', format(sub, b), true);
  select count(*) into n from public.office_push_browser; r := r || 'b_sieht=' || n || '; ';
  perform public.office_push_browser_anmelden(ep1, p256, auth16, 'Chrome · Windows');
  perform set_config('request.jwt.claims', format(sub, a), true);
  select count(*) into n from public.office_push_browser;
  r := r || 'wandert=' || n || '|';
  perform set_config('request.jwt.claims', format(sub, b), true);
  select count(*) into n from public.office_push_browser; r := r || n || '; ';
  -- A meldet einen anderen Browser an; der Test geht an jedes angemeldete Gerät, ohne Gerät gibt es keinen.
  perform set_config('request.jwt.claims', format(sub, a), true);
  r := r || 'zweiter=' || case when public.office_push_browser_anmelden(ep2, p256, auth16, 'Edge · Windows') is not null then 'ja' else 'nein' end || '; ';
  r := r || 'a_test=' || public.office_push_test() || '; ';
  r := r || 'a_test_nochmal=' || public.office_push_test() || '; ';
  perform set_config('request.jwt.claims', format(sub, c), true);
  r := r || 'c_test=' || public.office_push_test() || '; ';
  -- Abmelden: nur die eigene Adresse; danach ist der Browser aus. Direkt schreibt niemand.
  perform set_config('request.jwt.claims', format(sub, a), true);
  r := r || 'abmelden=' || public.office_push_browser_abmelden(ep2) || '; ';
  select count(*) into n from public.office_push_browser where aktiv; r := r || 'a_aktiv=' || n || '; ';
  begin insert into public.office_push_browser(user_id,endpoint,p256dh,auth_key) values (a, ep2 || 'x', p256, auth16); r := r || 'a_direkt=ja; ';
  exception when insufficient_privilege then r := r || 'a_direkt=nein; '; end;
  -- Zeiten: nur über die Funktion.
  r := r || 'zeiten=' || public.office_push_zeiten_setzen(false, '08:00', '17:00', '{5,1,2,3,4,1}')::text || '; ';
  begin perform public.office_push_zeiten_setzen(false, '18:00', '08:00', '{1}'); r := r || 'zeiten_falsch=ja; ';
  exception when others then r := r || 'zeiten_falsch=nein; '; end;
  begin perform public.office_push_zeiten_setzen(false, '08:00', '17:00', '{9}'); r := r || 'ohne_tag=ja; ';
  exception when others then r := r || 'ohne_tag=nein; '; end;
  begin update public.office_push_zeiten set immer = true where user_id = a; r := r || 'zeiten_direkt=ja; ';
  exception when insufficient_privilege then r := r || 'zeiten_direkt=nein; '; end;
  execute 'reset role';

  -- Der nächste Zeitpunkt (Europe/Berlin): A werktags 8–17, B ohne Eintrag (Vorgabe werktags 7:30–19:00).
  select to_char(private.office_push_zeitpunkt(a, timestamptz '2026-12-01 10:00 Europe/Berlin') at time zone 'Europe/Berlin', 'Dy YYYY-MM-DD HH24:MI') into t; r := r || 'di_10=' || t || '; ';
  select to_char(private.office_push_zeitpunkt(a, timestamptz '2026-12-01 18:00 Europe/Berlin') at time zone 'Europe/Berlin', 'Dy YYYY-MM-DD HH24:MI') into t; r := r || 'di_18=' || t || '; ';
  select to_char(private.office_push_zeitpunkt(a, timestamptz '2026-12-05 10:00 Europe/Berlin') at time zone 'Europe/Berlin', 'Dy YYYY-MM-DD HH24:MI') into t; r := r || 'sa_10=' || t || '; ';
  select to_char(private.office_push_zeitpunkt(a, timestamptz '2026-12-07 06:00 Europe/Berlin') at time zone 'Europe/Berlin', 'Dy YYYY-MM-DD HH24:MI') into t; r := r || 'mo_6=' || t || '; ';
  select to_char(private.office_push_zeitpunkt(b, timestamptz '2026-12-04 19:30 Europe/Berlin') at time zone 'Europe/Berlin', 'Dy YYYY-MM-DD HH24:MI') into t; r := r || 'b_fr_1930=' || t || '; ';
  select to_char(private.office_push_zeitpunkt(b, timestamptz '2026-12-06 12:00 Europe/Berlin') at time zone 'Europe/Berlin', 'Dy YYYY-MM-DD HH24:MI') into t; r := r || 'b_so_12=' || t || '; ';
  select to_char(private.office_push_zeitpunkt(b, timestamptz '2026-12-02 08:00 Europe/Berlin') at time zone 'Europe/Berlin', 'Dy YYYY-MM-DD HH24:MI') into t; r := r || 'b_mi_8=' || t || '; ';

  -- B bekommt Mitteilungen nur an einem Tag, der nicht heute ist: eine Anfrage an B wartet bis zum Beginn.
  insert into public.office_push_zeiten(user_id, immer, von, bis, tage) values (b, false, '07:30', '19:00', array[(heute % 7) + 1]::smallint[]);
  perform set_config('request.jwt.claims', format(sub, a), true);
  execute 'set local role authenticated';
  insert into public.office_anfragen(an,titel,text) values (b, 'Fensterliste prüfen', 'Kannst du die Fensterliste prüfen?') returning id into anfrage;
  execute 'reset role';
  select case when naechster_versuch > now() then 'ja' else 'nein' end
    into t from public.office_push_nachrichten where user_id = b and quelle_id = anfrage limit 1;
  r := r || 'anfrage_wartet=' || coalesce(t, '-') || '; ';
  select (gueltig_bis - naechster_versuch)::text into t from public.office_push_nachrichten where user_id = b and quelle_id = anfrage limit 1;
  r := r || 'anfrage_gueltig=' || coalesce(t, '-') || '; ';
  -- Die eigene Nachricht des Assistenten erreicht auch eine Person, die nur einen Browser hat (B).
  insert into public.conversation_messages(user_id, conversation_id, role, content, client_key, metadata)
  values (b, 'f9700000-0000-4000-8000-0000000000b1', 'assistant', 'Guten Morgen! Heute steht die Abgabe an.', 'mi-b1',
          '{"source":"isabella_presence","moment":"manana"}');
  select count(*) into n from public.office_push_nachrichten where user_id = b and art = 'romy';
  r := r || 'romy_browser=' || n || '; ';
  -- anon ruft keine Funktion.
  execute 'set local role anon';
  begin perform public.office_push_browser_anmelden(ep1, p256, auth16); r := r || 'anon=ja; ';
  exception when insufficient_privilege then r := r || 'anon=nein; '; end;
  execute 'reset role';

  if r <> erwartet then
    raise exception E'office_mitteilungen_browser\n erwartet: %\n bekommen: %', erwartet, r;
  end if;
  raise notice 'office_mitteilungen_browser acceptance ok: %', r;
end
$test$;
rollback;
