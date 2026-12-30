-- TBA Office · Produktbibliothek: Dateien aus einem Chat eintragen, ohne sie noch einmal aufzuzählen (30.12.2026, Claude).
--
-- Nimmt ein Assistent Produkte auf (add_products in office-mcp), nennt das Office je Datei eine Adresse zum Hochladen. Danach musste der
-- Assistent jede Datei mit ihren Kennungen zurückmelden, bei vier Paketen 176 Stück. Jetzt merkt sich das Office, was es erwartet
-- (office_produkt_ablage), und office_produkt_dateien_eintragen() trägt ein, was in der Ablage angekommen ist. Eine Zeile verschwindet mit
-- dem Eintragen, sonst nach zwei Tagen beim nächsten Mal. Jede Person sieht und füllt nur ihre eigenen Zeilen.
begin;

create table public.office_produkt_ablage (
  dokument_id uuid primary key,
  produkt_id uuid not null references public.office_produkte(id) on delete cascade,
  art text not null check (char_length(art) between 1 and 40),
  name text not null check (char_length(btrim(name)) between 1 and 200),
  storage_path text not null unique check (char_length(storage_path) between 75 and 400),
  seiten integer check (seiten is null or seiten between 1 and 2000),
  gelesen boolean not null default false,
  reihe integer not null default 0 check (reihe between 0 and 1000),
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  unique (created_by, produkt_id, name)
);
comment on table public.office_produkt_ablage is
  'Dateien, die ein Assistent zu Produkten hochlädt und die noch nicht eingetragen sind; jede Person sieht nur ihre eigenen.';

alter table public.office_produkt_ablage enable row level security;
revoke all on public.office_produkt_ablage from public, anon, authenticated;
grant select, insert, delete on public.office_produkt_ablage to authenticated;
create policy office_produkt_ablage_eigene on public.office_produkt_ablage
  for all to authenticated
  using ((select private.office_is_member()) and created_by = (select auth.uid()))
  with check ((select private.office_is_member()) and created_by = (select auth.uid())
              and split_part(storage_path, '/', 1) = (select auth.uid())::text
              and split_part(storage_path, '/', 2) = produkt_id::text);

-- Trägt ein, was angekommen ist, mit den Rechten der Person, die es hochgeladen hat. Ein Preis zeigt danach auf sein Dokument.
create function public.office_produkt_dateien_eintragen()
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_ich uuid := (select auth.uid());
  v_neu uuid[];
begin
  with da as (
    select a.*, o.metadata ->> 'mimetype' as mime, (o.metadata ->> 'size')::bigint as bytes
    from public.office_produkt_ablage a
    join storage.objects o on o.bucket_id = 'office-produkte' and o.name = a.storage_path
    where a.created_by = v_ich
  ), neu as (
    -- Das jüngste Foto steht in der Bibliothek vorn: Es soll das erste aus dem Paket sein, gleich wann welches ankommt.
    insert into public.office_produkt_dokumente(id, produkt_id, art, name, storage_path, mime_type, size_bytes, seiten, gelesen_am, created_at)
    select dokument_id, produkt_id, art, name, storage_path, mime, bytes, seiten, case when gelesen then now() end,
           created_at - reihe * interval '1 millisecond'
    from da where bytes > 0 and mime in ('application/pdf', 'image/jpeg', 'image/png', 'image/webp')
    returning id
  )
  select coalesce(array_agg(id), '{}') into v_neu from neu;

  update public.office_produkt_preise p set dokument_id = d.id
  from public.office_produkt_dokumente d
  where d.id = any(v_neu) and d.art <> 'bild' and p.produkt_id = d.produkt_id and p.quelle = d.name
    and p.dokument_id is null and p.created_by = v_ich;

  delete from public.office_produkt_ablage
  where created_by = v_ich and (dokument_id = any(v_neu) or created_at < now() - interval '2 days');

  return jsonb_build_object(
    'gespeichert', cardinality(v_neu),
    'produkte', (select coalesce(jsonb_agg(distinct d.produkt_id), '[]') from public.office_produkt_dokumente d where d.id = any(v_neu)),
    'fehlt', (select coalesce(jsonb_agg(a.name order by a.produkt_id, a.reihe), '[]') from public.office_produkt_ablage a where a.created_by = v_ich));
end $$;
comment on function public.office_produkt_dateien_eintragen() is
  'Trägt die Dateien ein, die zu Produkten aus einem Chat angekommen sind; nennt, was noch fehlt.';
revoke all on function public.office_produkt_dateien_eintragen() from public, anon;
grant execute on function public.office_produkt_dateien_eintragen() to authenticated;

commit;
