-- Rückgängig in den Listen (Gari, 07.12.2026: in einer Liste fehlten Rückgängig und das Löschen von Zeilen).
-- Wird eine gelöschte Zeile zurückgeholt, kommt sie mit ihrer alten Nummer wieder: eine angegebene Nummer bleibt nur, wenn
-- sie in diesem Dokument schon vergeben war, ihre Zeile gelöscht wurde (Verlauf «geloescht») und sie frei ist. Eine
-- erfundene oder besetzte Nummer und eine ohne Angabe bekommen wie bisher die nächste. Sonst ändert sich nichts an der
-- Funktion (Nummer, Dokument und Ersteller bleiben beim Ändern unveränderlich; Entscheidungen trägt die KI nie ein).
create or replace function private.office_projektdokument_zeile_vorher() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_art text;
  v_alt jsonb := '{}'::jsonb;
begin
  if tg_op = 'INSERT' then
    select d.art into v_art from public.office_projektdokumente d where d.id = new.dokument_id for update;
    if new.nr is null
       or not exists(select 1 from public.office_projektdokument_aenderungen a
                      where a.dokument_id = new.dokument_id and a.nr = new.nr and a.vorgang = 'geloescht')
       or exists(select 1 from public.office_projektdokument_zeilen z where z.dokument_id = new.dokument_id and z.nr = new.nr) then
      select coalesce(max(z.nr), 0) + 1 into new.nr from public.office_projektdokument_zeilen z where z.dokument_id = new.dokument_id;
    end if;
    new.updated_by := null;
  else
    if new.dokument_id is distinct from old.dokument_id or new.nr is distinct from old.nr
       or new.created_by is distinct from old.created_by then
      raise exception 'Dokument, Nummer und Ersteller einer Zeile sind unveränderlich';
    end if;
    select d.art into v_art from public.office_projektdokumente d where d.id = new.dokument_id;
    v_alt := old.daten;
    -- Ein Vorschlag zählt nur für die Änderung, die ihn übernimmt.
    if new.vorschlag_id is not distinct from old.vorschlag_id then
      new.vorschlag_id := null;
    end if;
    new.updated_by := (select auth.uid());
  end if;
  new.quelle := case when new.vorschlag_id is null then 'hand' else 'romy' end;
  if new.vorschlag_id is not null and not exists(
       select 1 from public.office_projektdokument_vorschlaege v
       where v.id = new.vorschlag_id and v.dokument_id = new.dokument_id
         and (v.zeile_id is null or v.zeile_id = new.id)) then
    raise exception 'Der Vorschlag gehört nicht zu dieser Zeile';
  end if;
  if v_art = 'entscheidungsliste' then
    if coalesce(new.daten->>'status', '') = 'entschieden'
       and (coalesce(btrim(new.daten->>'entschieden_am'), '') = '' or coalesce(btrim(new.daten->>'entscheider'), '') = ''
            or coalesce(btrim(new.daten->>'entscheidung'), '') = '') then
      raise exception 'Eine Entscheidung braucht Datum, Entscheider und Entscheidung';
    end if;
    if new.quelle = 'romy' and (
         (coalesce(new.daten->>'status', '') = 'entschieden' and coalesce(v_alt->>'status', '') <> 'entschieden')
         or exists(select 1 from unnest(array['entschieden_am','entscheidung','entscheider','bestaetigt_am']) k
                   where (new.daten -> k) is distinct from (v_alt -> k))) then
      raise exception 'Romy trägt keine Entscheidung ein';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.office_projektdokument_zeile_vorher() from public, anon, authenticated;
