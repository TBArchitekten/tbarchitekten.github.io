-- TBA Office · Produktbibliothek: Kategorie «Kamine und Öfen» (30.12.2026, Claude; OK von Gari am 30.12.2026).
--
-- Die Liste steht seit 20261230083000 einmal, in private.office_produkt_kategorien(); beide Prüfregeln und die Prüfung der Vorschläge lesen
-- sie dort. Eine Kategorie mehr ist deshalb nur diese Funktion mit einem Eintrag mehr. Alle bisherigen Werte bleiben, keine Zeile ändert sich.
begin;

create or replace function private.office_produkt_kategorien()
returns text[]
language sql
immutable
parallel safe
set search_path = ''
as $$
  select array['bodenbelag','wandbelag','decke','fassade','fenster_tueren','sanitaer','heizkoerper','kamine','licht','beschlaege','sonstiges']::text[]
$$;

commit;
