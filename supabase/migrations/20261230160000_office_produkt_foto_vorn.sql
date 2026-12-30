-- TBA Office · Produktbibliothek: Welches Foto auf der Karte steht (30.12.2026, Claude).
--
-- Bisher zeigte die Bibliothek das neueste Foto eines Produkts, die Mustermappe, das Modell und Pages das älteste. Ab jetzt gilt überall
-- dieselbe Reihenfolge: das zuletzt nach vorn geholte Foto, sonst das neueste. Nach vorn holt es jedes Mitglied des Büros; mehr als diese
-- Reihenfolge ändert die Funktion nicht. Was vorher mehrere Fotos hatte, behält vorn das, was die Projekte bisher zeigen.
begin;

alter table public.office_produkt_dokumente add column if not exists vorn_seit timestamptz;
comment on column public.office_produkt_dokumente.vorn_seit is
  'Foto der Karte: Das zuletzt nach vorn geholte Foto eines Produkts steht vorn, ohne Wahl das neueste. Gesetzt von office_produkt_foto_vorn.';

create or replace function public.office_produkt_foto_vorn(p_dokument uuid)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare v_seit timestamptz;
begin
  if not coalesce((select private.office_is_member()), false) then
    raise exception 'Nur für das Büro.' using errcode = '42501';
  end if;
  update public.office_produkt_dokumente set vorn_seit = clock_timestamp()
   where id = p_dokument and art = 'bild' returning vorn_seit into v_seit;
  if v_seit is null then
    raise exception 'Dieses Foto gibt es nicht mehr.' using errcode = 'P0002';
  end if;
  return v_seit;
end;
$$;
revoke all on function public.office_produkt_foto_vorn(uuid) from public, anon;
grant execute on function public.office_produkt_foto_vorn(uuid) to authenticated;

update public.office_produkt_dokumente d set vorn_seit = d.created_at
  from (select distinct on (x.produkt_id) x.id, count(*) over (partition by x.produkt_id) as zahl
          from public.office_produkt_dokumente x join public.office_produkte p on p.id = x.produkt_id
         where x.art = 'bild' and p.created_at < timestamptz '2026-12-30 00:00:00+01'
         order by x.produkt_id, x.created_at, x.id) erstes
 where d.id = erstes.id and erstes.zahl > 1 and d.vorn_seit is null;

commit;
