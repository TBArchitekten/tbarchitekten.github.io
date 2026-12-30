-- TBA Office · Produktbibliothek: Kategorie «Heizkörper» (30.12.2026, Claude; OK von Gari am 30.12.2026 für genau diese Änderung).
--
-- Bibliothek, Herstellerkatalog und die Prüfung der Vorschläge führten dieselbe Liste an drei Stellen. Jetzt steht sie einmal, in
-- private.office_produkt_kategorien(). Eine weitere Kategorie ist damit nur noch ein neuer Eintrag in dieser Funktion.
-- Ersetzt werden zwei Prüfregeln: die alte Regel wird entfernt und im selben Schritt erweitert neu angelegt. Keine Zeile wird
-- geändert oder gelöscht; die neue Liste enthält alle bisherigen Werte, also bleiben alle Einträge gültig.
begin;

create or replace function private.office_produkt_kategorien()
returns text[]
language sql
immutable
parallel safe
set search_path = ''
as $$
  select array['bodenbelag','wandbelag','decke','fassade','fenster_tueren','sanitaer','heizkoerper','licht','beschlaege','sonstiges']::text[]
$$;
comment on function private.office_produkt_kategorien() is
  'Kategorien der Produktbibliothek und des Herstellerkatalogs. Nur ergänzen, nie einen Wert entfernen: Die Prüfregeln der Tabellen lesen sie.';
-- Eine Prüfregel läuft mit den Rechten dessen, der schreibt.
revoke all on function private.office_produkt_kategorien() from public, anon;
grant execute on function private.office_produkt_kategorien() to authenticated, service_role;

alter table public.office_produkte
  drop constraint office_produkte_kategorie_check,
  add constraint office_produkte_kategorie_check check (kategorie = any (private.office_produkt_kategorien()));

alter table public.office_hersteller
  drop constraint office_hersteller_kategorien_check,
  add constraint office_hersteller_kategorien_check check (kategorien <@ private.office_produkt_kategorien());

-- Die Prüfung der Vorschläge bleibt Zeichen für Zeichen, wie sie ist; nur ihre Liste kommt jetzt aus der Funktion.
do $$
declare
  v_alt constant text := 'array[''bodenbelag'',''wandbelag'',''decke'',''fassade'',''fenster_tueren'',''sanitaer'',''licht'',''beschlaege'',''sonstiges'']';
  v_def text := pg_get_functiondef('private.office_muster_vorschlag_pruefen(jsonb)'::regprocedure);
begin
  if position(v_alt in v_def) = 0 then raise exception 'office_muster_vorschlag_pruefen: Liste der Kategorien nicht gefunden'; end if;
  execute replace(v_def, v_alt, 'private.office_produkt_kategorien()');
end $$;

commit;
