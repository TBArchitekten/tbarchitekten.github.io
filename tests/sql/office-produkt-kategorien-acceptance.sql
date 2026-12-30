-- Abnahme · Kategorien der Produktbibliothek an einer Stelle (Migrationen 20261230083000_office_produkte_heizkoerper.sql,
-- 20261230113000_office_produkte_kamine.sql und 20261230140000_office_produkte_schalter_spiegel.sql).
-- Eine erfundene Person; alles läuft in einer Transaktion, die am Ende zurückgerollt wird.
-- Geprüft wird: Ein Mitglied legt Heizkörper, einen Kamin und eine Firma dafür an, der Dienst (Dateien aus einem Import) ebenso; eine Kategorie,
-- die es nicht gibt, wird überall abgewiesen; ein Vorschlag für die Muster kennt die neue Kategorie; jede bisherige gilt weiter.
begin;
insert into auth.users(id,aud,role,email,instance_id) values
 ('f9800000-0000-4000-8000-00000000000a','authenticated','authenticated','kat-a@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('f9800000-0000-4000-8000-00000000000a','kat-a@example.invalid','Kategorie A','member',true,false);

do $test$
declare
  r text := ''; k text; v jsonb;
  ua constant text := '{"sub":"f9800000-0000-4000-8000-00000000000a","role":"authenticated"}';
  erwartet constant text := 'heizkoerper=ok; kamine=ok; firma=ok; unbekannt=verweigert; firma_unbekannt=verweigert; dienst=ok; vorschlag=ok; vorschlag_unbekannt=verweigert; alle=13; ';
begin
  perform set_config('request.jwt.claims', ua, true);
  execute 'set local role authenticated';
  insert into public.office_produkte(kategorie,name) values ('heizkoerper','Testheizkörper'); r := r || 'heizkoerper=ok; ';
  insert into public.office_produkte(kategorie,name) values ('kamine','Testkamin'); r := r || 'kamine=ok; ';
  insert into public.office_hersteller(firma,kategorien) values ('Testfirma Wärme','{heizkoerper,kamine}'); r := r || 'firma=ok; ';
  begin insert into public.office_produkte(kategorie,name) values ('moebel','Testmöbel'); r := r || 'unbekannt=ERLAUBT(FEHLER); ';
  exception when check_violation then r := r || 'unbekannt=verweigert; '; end;
  begin insert into public.office_hersteller(firma,kategorien) values ('Testfirma Möbel','{heizkoerper,moebel}'); r := r || 'firma_unbekannt=ERLAUBT(FEHLER); ';
  exception when check_violation then r := r || 'firma_unbekannt=verweigert; '; end;
  execute 'reset role';

  -- Der Dienst hat keinen Zugang zum Schema private; die Prüfregel muss trotzdem laufen.
  perform set_config('request.jwt.claims', '{}', true);
  execute 'set local role service_role';
  insert into public.office_produkte(kategorie,name,created_by) values ('heizkoerper','Testheizkörper 2','f9800000-0000-4000-8000-00000000000a'); r := r || 'dienst=ok; ';
  execute 'reset role';

  perform set_config('request.jwt.claims', ua, true);
  v := private.office_muster_vorschlag_pruefen('{"art":"produkt_neu","felder":{"name":"Testheizkörper 3","kategorie":"heizkoerper","hersteller":"Testfirma Wärme"},"begruendung":"Für die Abnahme.","quellen":[{"titel":"Seite des Herstellers","url":"https://example.invalid/heizkoerper"}]}'::jsonb);
  r := r || case when v ? 'fehler' then 'vorschlag=' || (v->>'fehler') || '; ' else 'vorschlag=ok; ' end;
  v := private.office_muster_vorschlag_pruefen('{"art":"produkt_neu","felder":{"name":"Testmöbel","kategorie":"moebel","hersteller":"Testfirma Wärme"},"begruendung":"Für die Abnahme.","quellen":[{"titel":"Seite des Herstellers","url":"https://example.invalid/kamin"}]}'::jsonb);
  r := r || case when v ? 'fehler' then 'vorschlag_unbekannt=verweigert; ' else 'vorschlag_unbekannt=ERLAUBT(FEHLER); ' end;

  foreach k in array array['bodenbelag','wandbelag','decke','fassade','fenster_tueren','sanitaer','spiegel','heizkoerper','kamine','licht','schalter','beschlaege','sonstiges'] loop
    insert into public.office_produkte(kategorie,name,created_by) values (k,'Test '||k,'f9800000-0000-4000-8000-00000000000a');
  end loop;
  r := r || 'alle=' || cardinality(private.office_produkt_kategorien()) || '; ';

  if r <> erwartet then raise exception 'Kategorien weichen ab: % (erwartet: %)', r, erwartet; end if;
  raise notice 'Kategorien: %', r;
end
$test$;
rollback;
