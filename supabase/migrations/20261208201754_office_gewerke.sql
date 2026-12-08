-- TBA Office · Gewerke des Büros (08.12.2026, Claude; Gari, 08.12.2026: «arregla/resuelve … La KB está ordenada por KG,
-- no por Gewerk, y la columna GW … está vacía … una KG no siempre es un Gewerk … La agrupación la propone el asistente
-- y tú la corriges … definida una vez, sirve para la KB, la Vergabe y el Bauzeitenplan»).
-- Ein Gewerk ist die Vergabeeinheit (Kürzel GW wie im Büro-Excel), nicht die Kostengruppe. Der Katalog gilt für das
-- ganze Büro: Kostenberechnung (Spalte GW, Sicht «nach Gewerken»), Kostenvergleich und Bauzeitenplan lesen ihn.
-- Vorbelegt mit dem Vorschlag aus der Hoja «Leistungsbereiche» (STLB-Bau) der Büro-Kostenberechnung und den Kürzeln
-- der alten Kostenberechnungen; vorlauf_wochen = Werkplanung, Fertigung und Lieferung nach dem Zuschlag (Annahmen,
-- zu kalibrieren), witterung = im Winter gefährdet. Lesen: alle Mitglieder; pflegen: Projektleitung und Admin;
-- gelöscht wird nichts (aktiv = false). Der gleiche Stand steht als STANDARD in gewerke.js (ein Test hält beide gleich).

create table public.office_gewerke (
  code text primary key check (code ~ '^[A-ZÄÖÜ0-9]{1,8}$'),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  stlb text[] not null default '{}' check (cardinality(stlb) <= 20),
  block text not null check (block in ('rohbau', 'huelle', 'technik', 'ausbau', 'aussen', 'abschluss')),
  reihenfolge integer not null default 1000 check (reihenfolge between 0 and 100000),
  vorlauf_wochen integer not null default 0 check (vorlauf_wochen between 0 and 52),
  witterung boolean not null default false,
  aliase text[] not null default '{}' check (cardinality(aliase) <= 10),
  aktiv boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users(id) on delete set null
);
create index office_gewerke_updated_by_idx on public.office_gewerke(updated_by);
comment on table public.office_gewerke is
  'Gewerke (Vergabeeinheiten, Kürzel GW) des Büros für Kostenberechnung, Kostenvergleich und Bauzeitenplan.';

-- Wer zuletzt geändert hat und wann, setzt die Datenbank; das Kürzel bleibt, wie es ist.
create function private.office_gewerke_stand() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  new.updated_at := now();
  new.updated_by := (select auth.uid());
  if tg_op = 'UPDATE' then
    new.created_at := old.created_at;
    new.code := old.code;
  end if;
  return new;
end;
$$;
revoke all on function private.office_gewerke_stand() from public, anon, authenticated;
create trigger office_gewerke_stand before insert or update on public.office_gewerke
  for each row execute function private.office_gewerke_stand();

alter table public.office_gewerke enable row level security;
create policy office_gewerke_lesen on public.office_gewerke
  for select to authenticated using ((select private.office_is_member()));
create policy office_gewerke_anlegen on public.office_gewerke
  for insert to authenticated with check ((select private.office_can_lead()));
create policy office_gewerke_aendern on public.office_gewerke
  for update to authenticated using ((select private.office_can_lead())) with check ((select private.office_can_lead()));
revoke all on public.office_gewerke from public, anon, authenticated;
grant select, insert, update on public.office_gewerke to authenticated;

insert into public.office_gewerke (code, name, stlb, block, reihenfolge, vorlauf_wochen, witterung, aliase) values
  ('AR', 'Abbruch und Rückbau', array['084','087']::text[], 'rohbau', 10, 0, false, '{}'::text[]),
  ('ER', 'Erdarbeiten', array['002','008','009','010']::text[], 'rohbau', 20, 0, true, '{}'::text[]),
  ('BM', 'Rohbau (Beton- und Maurerarbeiten)', array['000','001','012','013']::text[], 'rohbau', 30, 0, true, array['RB']::text[]),
  ('AB', 'Abdichtung', array['018']::text[], 'rohbau', 40, 0, true, '{}'::text[]),
  ('SB', 'Stahlbau', array['017']::text[], 'rohbau', 50, 6, false, '{}'::text[]),
  ('ZI', 'Holzbau (Zimmerer)', array['016']::text[], 'rohbau', 60, 8, true, '{}'::text[]),
  ('DA', 'Dachdeckung', array['020']::text[], 'huelle', 70, 0, true, '{}'::text[]),
  ('DAB', 'Dachabdichtung', array['021']::text[], 'huelle', 80, 0, true, '{}'::text[]),
  ('SP', 'Spengler (Klempner)', array['022']::text[], 'huelle', 90, 0, true, array['HS']::text[]),
  ('FE', 'Fenster und Außentüren', array['026']::text[], 'huelle', 100, 10, false, '{}'::text[]),
  ('SS', 'Sonnenschutz', array['030']::text[], 'huelle', 110, 6, false, array['SO']::text[]),
  ('FA', 'Fassadenbekleidung', array['038']::text[], 'huelle', 120, 8, true, '{}'::text[]),
  ('PU', 'Putz und Stuck, Wärmedämmsysteme', array['023']::text[], 'huelle', 130, 0, true, array['WD']::text[]),
  ('HA', 'Hausanschlüsse (Versorger)', '{}'::text[], 'technik', 140, 12, false, '{}'::text[]),
  ('HLS', 'Heizung, Lüftung, Sanitär', array['040','041','042','044','045','046','047','075','078']::text[], 'technik', 150, 0, false, array['HZG','SAN']::text[]),
  ('ELT', 'Elektro', array['050','053','054','055','057','058','059','061','062','063','064','070']::text[], 'technik', 160, 0, false, '{}'::text[]),
  ('AZ', 'Aufzug', array['069']::text[], 'technik', 170, 14, false, '{}'::text[]),
  ('MM', 'Medientechnik', array['060']::text[], 'technik', 180, 4, false, '{}'::text[]),
  ('TB', 'Trockenbau', array['039']::text[], 'ausbau', 190, 0, false, '{}'::text[]),
  ('ES', 'Estrich', array['025']::text[], 'ausbau', 200, 0, false, '{}'::text[]),
  ('FL', 'Fliesen und Platten', array['024']::text[], 'ausbau', 210, 0, false, '{}'::text[]),
  ('NS', 'Naturstein', array['014']::text[], 'ausbau', 220, 8, false, '{}'::text[]),
  ('BO', 'Parkett und Bodenbeläge', array['028','036']::text[], 'ausbau', 230, 4, false, '{}'::text[]),
  ('MA', 'Maler und Lackierer', array['034','037']::text[], 'ausbau', 240, 0, false, '{}'::text[]),
  ('IT', 'Innentüren', array['027']::text[], 'ausbau', 250, 8, false, '{}'::text[]),
  ('BT', 'Schreiner (Einbaumöbel, Küche)', array['027']::text[], 'ausbau', 260, 8, false, array['TI']::text[]),
  ('SL', 'Schlosser (Metallbau)', array['031']::text[], 'ausbau', 270, 6, false, '{}'::text[]),
  ('GL', 'Glas (Ganzglas, Glaswände)', array['032']::text[], 'ausbau', 280, 4, false, '{}'::text[]),
  ('KA', 'Kamin und Ofen', '{}'::text[], 'ausbau', 290, 8, false, '{}'::text[]),
  ('WE', 'Sauna und Wellness', '{}'::text[], 'ausbau', 300, 8, false, '{}'::text[]),
  ('SA', 'Schließanlage', array['029']::text[], 'abschluss', 310, 4, false, '{}'::text[]),
  ('RE', 'Baureinigung', array['033']::text[], 'abschluss', 320, 0, false, '{}'::text[]),
  ('AU', 'Ausstattung (Vorhänge, lose Möbel)', '{}'::text[], 'abschluss', 330, 8, false, '{}'::text[]),
  ('AA', 'Außenanlagen (Garten- und Landschaftsbau)', array['003','004','080']::text[], 'aussen', 340, 0, true, '{}'::text[]);
