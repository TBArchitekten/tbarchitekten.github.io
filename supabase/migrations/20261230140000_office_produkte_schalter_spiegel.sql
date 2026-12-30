-- TBA Office · Produktbibliothek: Kategorien «Schalter und Steckdosen» und «Spiegel» (30.12.2026, Claude; OK von Gari am 30.12.2026).
--
-- Die Liste steht seit 20261230083000 einmal, in private.office_produkt_kategorien(); beide Prüfregeln und die Prüfung der Vorschläge lesen
-- sie dort. Alle bisherigen Werte bleiben, keine Zeile ändert sich.
begin;

create or replace function private.office_produkt_kategorien()
returns text[]
language sql
immutable
parallel safe
set search_path = ''
as $$
  select array['bodenbelag','wandbelag','decke','fassade','fenster_tueren','sanitaer','spiegel','heizkoerper','kamine','licht','schalter','beschlaege','sonstiges']::text[]
$$;

commit;
