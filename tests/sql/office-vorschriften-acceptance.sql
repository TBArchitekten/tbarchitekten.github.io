-- Abnahme: Vorschriften im Wortlaut (25.12.2026; Migrationen 20261225070000_office_vorschriften.sql, 20261225120000_office_gesetzblatt.sql, 20261225160000_office_rechtsprechung.sql 20261227060000_office_landesblatt.sql, 20261227221000_office_landesblatt_offen.sql und 20261228005500_office_landesblatt_seite.sql). Nur der Dienst legt ab; gleicher Text bleibt,
-- geänderter bekommt eine neue Fassung, die alte bleibt lesbar; Mitglieder lesen und suchen. Erfundenes Gesetz, eine Transaktion, zurückgerollt.
begin;
do $test$
declare
  a constant uuid := 'fb280000-0000-4000-8000-00000000000a'; d constant uuid := 'fb280000-0000-4000-8000-00000000000d';
  g jsonb; r jsonb; n integer; m integer; t record; v public.office_vorschriften; heute date := (now() at time zone 'Europe/Berlin')::date;
begin
  insert into auth.users(id, aud, role, email, instance_id) select u, 'authenticated', 'authenticated', 'fb28' || right(u::text, 1) || '@example.invalid', '00000000-0000-0000-0000-000000000000' from unnest(array[a, d]) u;
  -- a ist Mitglied, d gehört nicht zum Büro
  insert into public.office_members(user_id, email, display_name, role, is_active, must_change_password) values (a, 'fb28a@example.invalid', 'Person A', 'member', true, false);

  -- Der Dienst legt den Kopf an und speichert zum ersten Mal: zwölf Artikel, ohne Datum («galt schon»).
  perform set_config('request.jwt.claims', '{}', true);
  execute 'set local role service_role';
  insert into public.office_vorschriften (id, land, kuerzel, titel, einheit, gruppe, url, muster) values
    ('by-musterbo', 'BY', 'MusterBO', 'Musterordnung', 'Art.', 'bauordnung', 'https://example.invalid/MusterBO', 'https://example.invalid/MusterBO-{nr}'),
    ('bw-muster', 'BW', 'MusterLBO', 'Musterordnung', '§', 'bauordnung', 'https://example.invalid/LBO', '');
  g := jsonb_build_object('id', 'by-musterbo', 'gilt_ab', '2026-05-01', 'stand', 'zuletzt geändert am 23. April 2026', 'lesung', 1, 'teile',
    (select jsonb_agg(jsonb_build_object('schluessel', i::text, 'nr', 'Art. ' || i, 'titel', case i when 3 then 'Treppenräume' when 4 then 'Rettungswege' else 'Vorschrift ' || i end,
      'gliederung', jsonb_build_array('Erster Teil'), 'inhalt', jsonb_build_array(jsonb_build_array('a', '1', jsonb_build_array(jsonb_build_array('p', 'Satz ' || i)))),
      'volltext', case i when 3 then '(1) Jede notwendige Treppe liegt in einem Treppenraum.' when 4 then '(1) Zwei Rettungswege, je mindestens 1,25 m breit.' when 5 then '(1) Die Treppe misst 10 m.' else '(1) Satz ' || i end)) from generate_series(1, 12) i));
  r := public.office_vorschrift_speichern(g);
  if not (r->>'erst')::boolean or (r->>'teile')::int <> 12 or jsonb_array_length(r->'geaendert') <> 0 or jsonb_array_length(r->'neu') <> 0 then raise exception 'erster Lauf %', r; end if;
  select count(*) into n from public.office_vorschrift_teile where vorschrift_id = 'by-musterbo' and gilt_bis is null and gilt_ab is null;if n <> 12 then raise exception '% Artikel', n; end if;
  -- Noch einmal dasselbe: nichts ändert sich, auch nicht der Zeitpunkt der letzten Fassung.
  r := public.office_vorschrift_speichern(g || jsonb_build_object('angekuendigt', jsonb_build_array(jsonb_build_object('titel', 'Mustergesetz', 'vom', '2026-12-08'))));
  if (r->>'gleich')::int <> 12 then raise exception 'zweiter Lauf %', r; end if;
  select * into v from public.office_vorschriften where id = 'by-musterbo';
  if v.fassungen <> '[]'::jsonb or v.gilt_ab <> '2026-05-01' or v.angekuendigt->0->>'titel' <> 'Mustergesetz' or v.geprueft_am is null or v.fehler is not null then raise exception 'Kopf %', v; end if;
  -- Eine Quelle, die auf einmal nur noch die Hälfte zeigt, ist gestört: nichts wird geschrieben.
  begin perform public.office_vorschrift_speichern(jsonb_set(g, '{teile}', (select jsonb_agg(x) from jsonb_array_elements(g->'teile') with ordinality e(x, i) where i < 7)));
    raise exception 'halbes Gesetz gespeichert'; exception when check_violation then if sqlerrm not like 'vorschrift_unvollstaendig%' then raise; end if; end;
  -- Was erst später gilt, ist noch nicht die geltende Fassung.
  begin perform public.office_vorschrift_speichern(g || jsonb_build_object('gilt_ab', (heute + 7)::text)); raise exception 'künftige Fassung gilt schon'; exception when check_violation then if sqlerrm <> 'vorschrift_gilt_noch_nicht' then raise; end if; end;
  begin perform public.office_vorschrift_speichern(jsonb_set(g, '{id}', '"by-fremd"')); raise exception 'unbekannte Vorschrift'; exception when foreign_key_violation then null; end;
  begin perform public.office_vorschrift_speichern(jsonb_set(g, '{teile}', '[]')); raise exception 'ohne Artikel'; exception when check_violation then null; end;

  -- Neue Fassung mit Datum: Art. 4 geändert, Art. 4a neu, Art. 12 entfallen; die alte Fassung bleibt mit ihrem letzten Tag.
  g := jsonb_set(g, '{teile}', (select jsonb_agg(case when x->>'schluessel' = '4' then x || '{"volltext":"(1) Zwei Rettungswege, je mindestens 1 m breit."}' else x end order by i) from jsonb_array_elements(g->'teile') with ordinality e(x, i) where x->>'schluessel' <> '12')
    || '[{"schluessel":"4a","nr":"Art. 4a","titel":"Bestand","gliederung":[],"inhalt":[["a","",[["p","Im Bestand genügt ein Weg."]]]],"volltext":"Im Bestand genügt ein Weg."}]'::jsonb) || '{"gilt_ab":"2026-10-01","stand":"geändert am 20. September 2026"}';
  r := public.office_vorschrift_speichern(g);
  if r->'geaendert'->0->>'nr' <> 'Art. 4' or jsonb_array_length(r->'geaendert') <> 1 or r->'neu'->0->>'s' <> '4a' or r->'entfallen'->0->>'nr' <> 'Art. 12' then raise exception 'neue Fassung %', r; end if;
  select count(*), max(gilt_bis - date '2026-09-30') into n, m from public.office_vorschrift_teile where vorschrift_id = 'by-musterbo' and gilt_bis is not null;if n <> 2 or m <> 0 then raise exception 'alte Fassungen % %', n, m; end if;
  select * into v from public.office_vorschriften where id = 'by-musterbo';
  if jsonb_array_length(v.fassungen) <> 1 or v.fassungen->0->>'ab' <> '2026-10-01' or (v.fassungen->0->>'genau')::boolean is not true or v.teile_anzahl <> 12 then raise exception 'Fassungen %', v.fassungen; end if;
  -- Ohne neues Datum zählt der Tag, an dem das Office den Text gelesen hat.
  r := public.office_vorschrift_speichern(jsonb_set(g, '{teile,0,volltext}', '"(1) Satz eins, berichtigt."'));
  select * into v from public.office_vorschriften where id = 'by-musterbo';
  if v.fassungen->0->>'ab' <> heute::text or (v.fassungen->0->>'genau')::boolean or jsonb_array_length(v.fassungen) <> 2 then raise exception 'Berichtigung %', v.fassungen->0; end if;
  -- Besser gelesen ist keine neue Fassung.
  r := public.office_vorschrift_speichern(jsonb_set(g, '{teile,1,volltext}', '"(1) Satz 2, sauber gelesen."') || '{"lesung":2}');
  select count(*) into n from public.office_vorschrift_teile where vorschrift_id = 'by-musterbo' and schluessel = '2';if n <> 1 or jsonb_array_length(r->'geaendert') <> 0 then raise exception 'Lesung als Fassung: % %', n, r; end if;
  -- Bundesgesetzblatt: Der Dienst liest weiter und merkt sich, wen eine Nummer betrifft; Sätze ohne Halt stehen beim Gesetz.
  select max(jahr * 10000 + nr) into n from public.office_gesetzblatt;if n < 20260426 then raise exception 'das Lesen beginnt bei %', n; end if;
  insert into public.office_gesetzblatt (jahr, nr, titel, am, fna, betrifft, url) values (2099, 7, 'Gesetz zur Änderung des Mustergesetzes', '2099-01-14', array['999-1'], array['by-musterbo'], 'https://www.recht.bund.de/bgbl/1/2099/7/VO.html');
  update public.office_gesetzblatt set geprueft_am = now() where jahr = 2099 and nr = 7;
  -- Gesetzblätter der Länder: dieselbe Nummer gibt es in jedem Land einmal; ein Blatt ohne lesbaren Titel zählt auch; noch einmal gelesen, bleibt es eine Zeile.
  insert into public.office_landesblatt (land, jahr, nr, titel, am, betrifft, url) values ('BW', 2099, 7, 'Gesetz zur Änderung der Musterordnung', '2099-01-14', array['bw-muster'], 'https://example.invalid/GBl2099007.pdf'), ('HE', 2099, 7, '', '2099-01-15', '{}', 'https://example.invalid/00007.pdf');
  insert into public.office_landesblatt (land, jahr, nr, titel, am, url) values ('HE', 2099, 7, 'Gelesen', '2099-01-15', 'https://example.invalid/00007.pdf') on conflict (land, jahr, nr) do update set titel = excluded.titel;
  update public.office_landesblatt set geprueft_am = now() where land = 'HE' and jahr = 2099 and nr = 7;
  select count(*) into n from public.office_landesblatt where betrifft <> '{}' and jahr = 2099;select count(*) into m from public.office_landesblatt where jahr = 2099;if n <> 1 or m <> 2 then raise exception 'Landesblätter % %', n, m; end if;
  -- Vorgemerkt, bis der Text gelesen ist (20261227221000_office_landesblatt_offen.sql)
  insert into public.office_landesblatt (land, jahr, nr, titel, am, url, offen) values ('SH', 2099, 7, 'Vorgemerkt', '2099-01-15', 'https://example.invalid/2099-7.pdf', true);update public.office_landesblatt set offen = false where land = 'SH' and jahr = 2099;
  if (select offen from public.office_landesblatt where land = 'BW' and jahr = 2099 and nr = 7) or (select offen from public.office_landesblatt where land = 'SH' and jahr = 2099) then raise exception 'offen'; end if;
  -- Ein dickes Heft: bis zu welcher Seite es gelesen ist (20261228005500_office_landesblatt_seite.sql)
  update public.office_landesblatt set offen = true, seite = 64 where land = 'SH' and jahr = 2099;if (select seite from public.office_landesblatt where land = 'SH' and jahr = 2099) <> 64 or (select seite from public.office_landesblatt where land = 'BW' and jahr = 2099 and nr = 7) <> 0 then raise exception 'seite'; end if;
  begin update public.office_landesblatt set seite = -1 where land = 'SH' and jahr = 2099;raise exception 'seite_negativ';exception when check_violation then null;end;
  begin insert into public.office_landesblatt (land, jahr, nr, am, url) values ('Bayern', 2099, 8, '2099-01-15', 'https://example.invalid/'); raise exception 'Land ohne Kürzel'; exception when check_violation then null; end;
  begin insert into public.office_landesblatt (land, jahr, nr, am, url) values ('NI', 2099, 8, '2099-01-15', 'http://example.invalid/'); raise exception 'ungesicherte Adresse'; exception when check_violation then null; end;
  begin delete from public.office_landesblatt where jahr = 2099; raise exception 'der Dienst löscht ein Blatt'; exception when insufficient_privilege then null; end;
  -- Antworten der Gerichtsdatenbanken: legt nur der Dienst ab, und er räumt sie wieder weg.
  insert into public.office_rechtsprechung (schluessel, antwort) values ('test|by-baybo:6||', '{"quellen":[]}');
  update public.office_rechtsprechung set am = now() - interval '91 days' where schluessel = 'test|by-baybo:6||';
  delete from public.office_rechtsprechung where am < now() - interval '90 days';select count(*) into n from public.office_rechtsprechung;if n <> 0 then raise exception 'nicht weggeräumt: %', n; end if;
  begin insert into public.office_rechtsprechung (schluessel, antwort) values ('test|liste', '[]'); raise exception 'Antwort ohne Form'; exception when check_violation then null; end;
  begin insert into public.office_gesetzblatt (jahr, nr, titel, am, url) values (2099, 8, 'Woanders', '2099-01-15', 'https://example.invalid/bgbl/1/2099/8/'); raise exception 'fremde Adresse'; exception when check_violation then null; end;
  begin insert into public.office_gesetzblatt (jahr, nr, titel, am, url) values (2099, 7, 'Doppelt', '2099-01-15', 'https://www.recht.bund.de/bgbl/1/2099/7/VO.html'); raise exception 'Nummer doppelt'; exception when unique_violation then null; end;
  update public.office_vorschriften set ohne_halt = '[{"thema":"treppe","stelle":"3/1","satz":"Ein Satz."}]' where id = 'by-musterbo';
  perform public.office_vorschrift_speichern('{"id":"bw-muster","teile":[{"schluessel":"1","nr":"§ 1","titel":"Rettungswege","inhalt":[["a","",[["p","Zwei Wege."]]]],"volltext":"Zwei Wege."}]}');
  execute 'reset role';

  -- Ein Mitglied liest und sucht; schreiben kann es nicht.
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_vorschriften where id in ('by-musterbo', 'bw-muster');if n <> 2 then raise exception 'Mitglied sieht % Vorschriften', n; end if;
  select count(*) into n from public.office_vorschriften_suchen('treppe', array['BY'], array['by-musterbo']);if n <> 2 then raise exception 'Treppe: %', n; end if;
  select * into t from public.office_vorschriften_suchen('Treppen', null, array['by-musterbo']) limit 1;
  if t.nr <> 'Art. 3' or not t.im_titel or t.kuerzel <> 'MusterBO' or t.auszug not like '%⟪%' then raise exception 'erster Treffer %', t; end if;
  select count(*) into n from public.office_vorschriften_suchen('notausgang|rettungsweg', array['BY','BW'], array['by-musterbo','bw-muster']);if n <> 2 then raise exception 'gleichwertige Wörter: %', n; end if;
  select count(*) into n from public.office_vorschriften_suchen('rettungsweg breit 1', array['BY'], array['by-musterbo']);if n <> 1 then raise exception 'geltende Fassung: %', n; end if;
  select count(*) into n from public.office_vorschriften_suchen('1,25', null, array['by-musterbo']);if n <> 0 then raise exception 'findet eine alte Fassung: %', n; end if;
  select count(*) into n from public.office_vorschriften_suchen('  ''" | & ! der die', null, null);if n <> 0 then raise exception 'leere Frage: %', n; end if;
  begin insert into public.office_vorschriften (id, land, kuerzel, titel, einheit, gruppe, url) values ('by-eigen', 'BY', 'EigenBO', 'Eigene', '§', 'bauordnung', 'https://example.invalid/'); raise exception 'Mitglied legt an'; exception when insufficient_privilege then null; end;
  begin update public.office_vorschrift_teile set volltext = 'x' where vorschrift_id = 'by-musterbo'; raise exception 'Mitglied ändert'; exception when insufficient_privilege then null; end;
  begin perform public.office_vorschrift_speichern(g); raise exception 'Mitglied speichert'; exception when insufficient_privilege then null; end;
  select count(*) into n from public.office_gesetzblatt where jahr = 2099;if n <> 1 then raise exception 'Mitglied sieht % Nummern', n; end if;
  begin insert into public.office_gesetzblatt (jahr, nr, titel, am, url) values (2099, 9, 'Eigene', '2099-01-15', 'https://www.recht.bund.de/bgbl/1/2099/9/VO.html'); raise exception 'Mitglied schreibt das Gesetzblatt'; exception when insufficient_privilege then null; end;
  begin update public.office_gesetzblatt set titel = 'x x' where jahr = 2099; raise exception 'Mitglied ändert das Gesetzblatt'; exception when insufficient_privilege then null; end;
  select count(*) into n from public.office_landesblatt where jahr = 2099;if n <> 3 then raise exception 'Mitglied sieht % Landesblätter', n; end if;
  begin insert into public.office_landesblatt (land, jahr, nr, am, url) values ('RP', 2099, 9, '2099-01-15', 'https://example.invalid/'); raise exception 'Mitglied schreibt ein Landesblatt'; exception when insufficient_privilege then null; end;
  begin update public.office_landesblatt set betrifft = '{}' where jahr = 2099; raise exception 'Mitglied ändert ein Landesblatt'; exception when insufficient_privilege then null; end;
  begin perform 1 from public.office_rechtsprechung; raise exception 'Mitglied liest, wonach andere gesucht haben'; exception when insufficient_privilege then null; end;
  execute 'reset role';

  -- Wer nicht zum Büro gehört, sieht und findet nichts.
  perform set_config('request.jwt.claims', json_build_object('sub', d, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.office_vorschriften;if n <> 0 then raise exception 'Fremde sehen % Vorschriften', n; end if;
  select count(*) into n from public.office_vorschriften_suchen('rettungsweg');if n <> 0 then raise exception 'Fremde finden %', n; end if;
  select count(*) into n from public.office_gesetzblatt;if n <> 0 then raise exception 'Fremde lesen % Nummern', n; end if;
  select count(*) into n from public.office_landesblatt;if n <> 0 then raise exception 'Fremde lesen % Landesblätter', n; end if;
  execute 'reset role';
  perform set_config('request.jwt.claims', '{}', true);
  execute 'set local role anon';
  begin perform 1 from public.office_vorschriften; raise exception 'ohne Anmeldung lesbar'; exception when insufficient_privilege then null; end;
  begin perform 1 from public.office_gesetzblatt; raise exception 'Gesetzblatt ohne Anmeldung lesbar'; exception when insufficient_privilege then null; end;
  begin perform 1 from public.office_landesblatt; raise exception 'Landesblatt ohne Anmeldung lesbar'; exception when insufficient_privilege then null; end;
  begin perform public.office_vorschriften_suchen('rettungsweg'); raise exception 'ohne Anmeldung durchsuchbar'; exception when insufficient_privilege then null; end;
  execute 'reset role';
  raise notice 'Vorschriften: Fassungen, Suche, Gesetzblätter und Rechte in Ordnung';
end $test$;
rollback;
