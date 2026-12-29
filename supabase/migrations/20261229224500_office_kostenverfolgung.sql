-- TBA Office · Kostenverfolgung (29.12.2026, Claude; Gari, 29.12.2026, zum Entwurf: «Sí, hazlo»).
--
-- office_auftraege    eine Vergabeeinheit des Projekts: welche Gewerke und Positionen der Kostenberechnung zu ihr gehören und, sobald er erteilt
--                     ist, der Auftrag: Firma, Summe netto, Tag, Zahlungsbedingungen des Vertrags
-- office_nachtraege   was die Firma darüber hinaus verlangt oder das Büro erwartet, mit Grund und Stand
-- office_rechnungen   Abschläge und Schlussrechnung: was die Firma bis heute abrechnet, was geprüft und was bezahlt ist
--
-- Lesen und schreiben darf das Projektteam mit der Projektleitung. Geprüft wird von einer Person: Wer und wann, schreibt die Datenbank, und danach
-- ändert niemand mehr die Beträge, außer die Prüfung wird ausdrücklich zurückgenommen. Beträge netto in Cent; was zu zahlen und was einbehalten ist,
-- brutto. Ereignisse stehen im Verlauf des Projekts im Bereich «kosten».
-- Nur neue Tabellen, Funktionen und Trigger; nichts Bestehendes wird geändert oder gelöscht.

create table public.office_auftraege (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.office_projects(id) on delete restrict,
  vergabe_id uuid references public.office_vergaben(id) on delete set null,
  kostenvergleich_id uuid references public.office_kostenvergleiche(id) on delete set null,
  nr text not null default '' check (char_length(nr) <= 20),
  titel text not null check (char_length(btrim(titel)) between 1 and 160),
  -- Kürzel wie in office_gewerke; leer: wie die Vergabe es sagt. Dazu oder weg: einzelne Positionen der Kostenberechnung, gegen diese Regel.
  gewerke text[] not null default '{}' check (cardinality(gewerke) <= 24 and array_to_string(gewerke, ' ') ~ '^[A-ZÄÖÜ0-9 -]*$'),
  positionen_dazu text[] not null default '{}' check (cardinality(positionen_dazu) <= 600 and octet_length(array_to_string(positionen_dazu, ' ')) <= 60000),
  positionen_weg text[] not null default '{}' check (cardinality(positionen_weg) <= 600 and octet_length(array_to_string(positionen_weg, ' ')) <= 60000),
  firma text not null default '' check (char_length(firma) <= 160),
  auftrag_cent bigint check (auftrag_cent between 0 and 100000000000),
  auftrag_am date,
  -- {einbehalt, einbehalt_bis, einbehalt_schluss, skonto, skonto_tage, ust, frist_abschlag, frist_schluss}
  bedingungen jsonb not null default '{}'::jsonb check (jsonb_typeof(bedingungen) = 'object' and octet_length(bedingungen::text) <= 4000),
  notiz text not null default '' check (char_length(notiz) <= 4000),
  is_archived boolean not null default false,
  server_revision bigint not null default 1 check (server_revision > 0),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (id, project_id),
  check (auftrag_cent is null or auftrag_am is not null)
);
create index office_auftraege_projekt on public.office_auftraege (project_id);
create unique index office_auftraege_vergabe on public.office_auftraege (vergabe_id) where vergabe_id is not null and not is_archived;
create unique index office_auftraege_kostenvergleich on public.office_auftraege (kostenvergleich_id) where kostenvergleich_id is not null and not is_archived;
create index office_auftraege_vergabe_fk on public.office_auftraege (vergabe_id);
create index office_auftraege_kostenvergleich_fk on public.office_auftraege (kostenvergleich_id);
create index office_auftraege_created_by on public.office_auftraege (created_by);
create index office_auftraege_updated_by on public.office_auftraege (updated_by);
comment on table public.office_auftraege is
  'Kostenverfolgung (LPH 6 bis 8): eine Vergabeeinheit des Projekts mit ihrem Budget aus der Kostenberechnung und dem erteilten Auftrag.';

create table public.office_nachtraege (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  auftrag_id uuid not null,
  nr integer not null check (nr between 1 and 999),
  titel text not null check (char_length(btrim(titel)) between 1 and 200),
  text text not null default '' check (char_length(text) <= 4000),
  grund text not null default 'sonstiges' check (grund in ('bauherrschaft','planung','baugrund','menge','behoerde','firma','sonstiges')),
  -- Was die Firma verlangt, und was zählt (geprüft oder erwartet; leer: wie verlangt). Eine Minderleistung ist negativ.
  angebot_cent bigint check (angebot_cent between -100000000000 and 100000000000),
  cent bigint check (cent between -100000000000 and 100000000000),
  stand text not null default 'offen' check (stand in ('erwartet','offen','beauftragt','abgelehnt')),
  eingegangen_am date,
  entschieden_am date,
  entschieden_von uuid references auth.users(id) on delete set null,
  datei_id uuid references public.minds_work_files(id) on delete set null,
  -- die Zeile der Entscheidungsliste, wenn die Bauherrschaft darüber entscheidet
  zeile_id uuid references public.office_projektdokument_zeilen(id) on delete set null,
  server_revision bigint not null default 1 check (server_revision > 0),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  foreign key (auftrag_id, project_id) references public.office_auftraege (id, project_id) on delete restrict,
  unique (auftrag_id, nr),
  check (stand in ('erwartet','offen') or entschieden_am is not null),
  check (stand <> 'beauftragt' or coalesce(cent, angebot_cent) is not null)
);
create index office_nachtraege_projekt on public.office_nachtraege (project_id);
create index office_nachtraege_auftrag on public.office_nachtraege (auftrag_id, project_id);
create index office_nachtraege_datei on public.office_nachtraege (datei_id);
create index office_nachtraege_zeile on public.office_nachtraege (zeile_id);
create index office_nachtraege_entschieden_von on public.office_nachtraege (entschieden_von);
create index office_nachtraege_created_by on public.office_nachtraege (created_by);
create index office_nachtraege_updated_by on public.office_nachtraege (updated_by);
comment on table public.office_nachtraege is
  'Nachträge zu einem Auftrag: Grund, verlangter und geprüfter Betrag, Stand. Offene zählen in der Prognose, abgelehnte nie.';

create table public.office_rechnungen (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  auftrag_id uuid not null,
  art text not null default 'abschlag' check (art in ('abschlag','schluss')),
  nr integer not null check (nr between 1 and 999),
  nummer text not null default '' check (char_length(nummer) <= 60),
  datum date,
  eingegangen_am date not null default current_date,
  zeitraum text not null default '' check (char_length(zeitraum) <= 80),
  -- Leistung bis heute, netto: wie die Firma sie abrechnet und wie das Büro sie geprüft hat
  gefordert_cent bigint not null check (gefordert_cent between -100000000000 and 100000000000),
  geprueft_cent bigint check (geprueft_cent between -100000000000 and 100000000000),
  -- brutto: was als Sicherheit einbehalten wird, was mit Skonto abgeht, was zu zahlen ist
  einbehalt_cent bigint not null default 0 check (einbehalt_cent between -100000000000 and 100000000000),
  skonto_cent bigint not null default 0 check (skonto_cent between 0 and 100000000000),
  zahlbar_cent bigint check (zahlbar_cent between -100000000000 and 100000000000),
  stand text not null default 'offen' check (stand in ('offen','geprueft','bezahlt','zurueck')),
  geprueft_am timestamptz,
  geprueft_von uuid references auth.users(id) on delete set null,
  bezahlt_am date,
  bezahlt_cent bigint check (bezahlt_cent between -100000000000 and 100000000000),
  datei_id uuid references public.minds_work_files(id) on delete set null,
  vermerk_id uuid references public.minds_work_files(id) on delete set null,
  -- was auf der Rechnung steht, und was das Büro daran geändert und dazu geschrieben hat
  lesung jsonb check (lesung is null or jsonb_typeof(lesung) = 'object' and octet_length(lesung::text) <= 400000),
  pruefung jsonb check (pruefung is null or jsonb_typeof(pruefung) = 'object' and octet_length(pruefung::text) <= 60000),
  notiz text not null default '' check (char_length(notiz) <= 4000),
  server_revision bigint not null default 1 check (server_revision > 0),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  foreign key (auftrag_id, project_id) references public.office_auftraege (id, project_id) on delete restrict,
  check (stand not in ('geprueft','bezahlt') or geprueft_cent is not null and zahlbar_cent is not null and geprueft_am is not null),
  check ((stand = 'bezahlt') = (bezahlt_am is not null and bezahlt_cent is not null))
);
create index office_rechnungen_projekt on public.office_rechnungen (project_id);
create index office_rechnungen_auftrag on public.office_rechnungen (auftrag_id, project_id);
-- Eine zurückgegebene Rechnung macht ihre Nummer wieder frei.
create unique index office_rechnungen_einmal on public.office_rechnungen (auftrag_id, art, nr) where stand <> 'zurueck';
create index office_rechnungen_geprueft_von on public.office_rechnungen (geprueft_von);
create index office_rechnungen_datei on public.office_rechnungen (datei_id);
create index office_rechnungen_vermerk on public.office_rechnungen (vermerk_id);
create index office_rechnungen_created_by on public.office_rechnungen (created_by);
create index office_rechnungen_updated_by on public.office_rechnungen (updated_by);
comment on table public.office_rechnungen is
  'Rechnungen zu einem Auftrag: jede nennt die Leistung bis heute. Geprüft von einer Person; danach bleiben die Beträge.';

-- ---------- Was vor dem Schreiben gilt ----------
create function private.office_auftrag_vorher() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.project_id is distinct from old.project_id then raise exception 'Eine Vergabeeinheit wechselt das Projekt nicht.' using errcode = '22023'; end if;
  if new.vergabe_id is not null and not exists (select 1 from public.office_vergaben v where v.id = new.vergabe_id and v.project_id = new.project_id) then
    raise exception 'Diese Vergabe gehört zu einem anderen Projekt.' using errcode = '22023'; end if;
  if new.kostenvergleich_id is not null and not exists (select 1 from public.office_kostenvergleiche k where k.id = new.kostenvergleich_id and k.project_id = new.project_id) then
    raise exception 'Dieser Kostenvergleich gehört zu einem anderen Projekt.' using errcode = '22023'; end if;
  return new;
end $$;
revoke all on function private.office_auftrag_vorher() from public, anon, authenticated;

create function private.office_nachtrag_vorher() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and (new.project_id is distinct from old.project_id or new.auftrag_id is distinct from old.auftrag_id) then raise exception 'Ein Nachtrag wechselt den Auftrag nicht.' using errcode = '22023'; end if;
  -- Wer entschieden hat, schreibt die Datenbank.
  if new.stand in ('erwartet','offen') then new.entschieden_von := null; new.entschieden_am := null;
  elsif tg_op = 'INSERT' or new.stand is distinct from old.stand then new.entschieden_von := (select auth.uid());
  elsif new.entschieden_von is distinct from old.entschieden_von and exists (select 1 from auth.users u where u.id = old.entschieden_von) then new.entschieden_von := old.entschieden_von;
  end if;
  return new;
end $$;
revoke all on function private.office_nachtrag_vorher() from public, anon, authenticated;

create function private.office_rechnung_vorher() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.stand <> 'offen' then raise exception 'Eine Rechnung beginnt als «zu prüfen».' using errcode = '22023'; end if;
    new.geprueft_am := null; new.geprueft_von := null; new.zahlbar_cent := null; return new;
  end if;
  if new.project_id is distinct from old.project_id or new.auftrag_id is distinct from old.auftrag_id then raise exception 'Eine Rechnung wechselt den Auftrag nicht.' using errcode = '22023'; end if;
  if new.stand is distinct from old.stand then
    if old.stand = 'offen' and new.stand = 'geprueft' then
      if new.geprueft_cent is null or new.zahlbar_cent is null then raise exception 'Zur Prüfung gehören der geprüfte Betrag und was zu zahlen ist.' using errcode = '22023'; end if;
      new.geprueft_am := now(); new.geprueft_von := (select auth.uid());
    elsif old.stand = 'geprueft' and new.stand = 'bezahlt' then
      if new.bezahlt_am is null or new.bezahlt_cent is null then raise exception 'Zur Zahlung gehören Tag und Betrag.' using errcode = '22023'; end if;
    elsif old.stand = 'bezahlt' and new.stand = 'geprueft' then new.bezahlt_am := null; new.bezahlt_cent := null;
    elsif old.stand in ('geprueft','zurueck') and new.stand = 'offen' then new.geprueft_am := null; new.geprueft_von := null; new.zahlbar_cent := null;
    elsif old.stand = 'offen' and new.stand = 'zurueck' then null;
    else raise exception 'Von «%» geht es nicht nach «%».', old.stand, new.stand using errcode = '22023';
    end if;
  else
    new.geprueft_am := old.geprueft_am;
    if new.geprueft_von is distinct from old.geprueft_von and exists (select 1 from auth.users u where u.id = old.geprueft_von) then new.geprueft_von := old.geprueft_von; end if;
  end if;
  if old.stand in ('geprueft','bezahlt') and new.stand in ('geprueft','bezahlt')
     and (new.art, new.nr, new.eingegangen_am, new.gefordert_cent, new.geprueft_cent, new.einbehalt_cent, new.skonto_cent, new.zahlbar_cent, new.lesung, new.pruefung)
         is distinct from (old.art, old.nr, old.eingegangen_am, old.gefordert_cent, old.geprueft_cent, old.einbehalt_cent, old.skonto_cent, old.zahlbar_cent, old.lesung, old.pruefung) then
    raise exception 'Diese Rechnung ist geprüft. Zum Ändern erst die Prüfung zurücknehmen.' using errcode = '22023'; end if;
  return new;
end $$;
revoke all on function private.office_rechnung_vorher() from public, anon, authenticated;

create trigger office_auftraege_1_vorher before insert or update on public.office_auftraege for each row execute function private.office_auftrag_vorher();
create trigger office_nachtraege_1_vorher before insert or update on public.office_nachtraege for each row execute function private.office_nachtrag_vorher();
create trigger office_rechnungen_1_vorher before insert or update on public.office_rechnungen for each row execute function private.office_rechnung_vorher();
create trigger office_auftraege_2_revision before update on public.office_auftraege for each row execute function public.office_terminplan_advance_revision();
create trigger office_nachtraege_2_revision before update on public.office_nachtraege for each row execute function public.office_terminplan_advance_revision();
create trigger office_rechnungen_2_revision before update on public.office_rechnungen for each row execute function public.office_terminplan_advance_revision();
create trigger office_auftraege_3_beruehrt before update on public.office_auftraege for each row execute function private.office_zeile_beruehrt();
create trigger office_nachtraege_3_beruehrt before update on public.office_nachtraege for each row execute function private.office_zeile_beruehrt();
create trigger office_rechnungen_3_beruehrt before update on public.office_rechnungen for each row execute function private.office_zeile_beruehrt();

-- ---------- Wer was darf ----------
alter table public.office_auftraege enable row level security;
alter table public.office_nachtraege enable row level security;
alter table public.office_rechnungen enable row level security;
revoke all on public.office_auftraege, public.office_nachtraege, public.office_rechnungen from public, anon, authenticated;
grant select, insert, update, delete on public.office_auftraege, public.office_nachtraege, public.office_rechnungen to authenticated;

create policy office_auftraege_lesen on public.office_auftraege for select to authenticated using ((select private.office_projekt_zugang(project_id)));
create policy office_nachtraege_lesen on public.office_nachtraege for select to authenticated using ((select private.office_projekt_zugang(project_id)));
create policy office_rechnungen_lesen on public.office_rechnungen for select to authenticated using ((select private.office_projekt_zugang(project_id)));
create policy office_auftraege_anlegen on public.office_auftraege for insert to authenticated
  with check (created_by = (select auth.uid()) and (select private.office_projekt_zugang(project_id)) and exists (select 1 from public.office_projects p where p.id = project_id and p.status = 'aktiv'));
create policy office_nachtraege_anlegen on public.office_nachtraege for insert to authenticated
  with check (created_by = (select auth.uid()) and (select private.office_projekt_zugang(project_id)) and exists (select 1 from public.office_projects p where p.id = project_id and p.status = 'aktiv'));
create policy office_rechnungen_anlegen on public.office_rechnungen for insert to authenticated
  with check (created_by = (select auth.uid()) and (select private.office_projekt_zugang(project_id)) and exists (select 1 from public.office_projects p where p.id = project_id and p.status = 'aktiv'));
create policy office_auftraege_aendern on public.office_auftraege for update to authenticated
  using ((select private.office_projekt_zugang(project_id))) with check ((select private.office_projekt_zugang(project_id)));
create policy office_nachtraege_aendern on public.office_nachtraege for update to authenticated
  using ((select private.office_projekt_zugang(project_id))) with check ((select private.office_projekt_zugang(project_id)));
create policy office_rechnungen_aendern on public.office_rechnungen for update to authenticated
  using ((select private.office_projekt_zugang(project_id))) with check ((select private.office_projekt_zugang(project_id)));
-- Weg darf, was noch nichts bindet; alles andere nimmt nur die Projektleitung heraus. Ein Auftrag mit Nachträgen oder Rechnungen bleibt.
create policy office_auftraege_entfernen on public.office_auftraege for delete to authenticated
  using ((auftrag_cent is null and (select private.office_projekt_zugang(project_id))) or (select private.office_leads_project(project_id)));
create policy office_nachtraege_entfernen on public.office_nachtraege for delete to authenticated
  using ((stand in ('erwartet','offen') and (select private.office_projekt_zugang(project_id))) or (select private.office_leads_project(project_id)));
create policy office_rechnungen_entfernen on public.office_rechnungen for delete to authenticated
  using ((stand in ('offen','zurueck') and (select private.office_projekt_zugang(project_id))) or (stand = 'geprueft' and (select private.office_leads_project(project_id))));

-- ---------- Im Verlauf des Projekts ----------
-- Ein Eintrag je Auftrag, Nachtrag und Rechnung, und wenn sich Betrag oder Stand ändern. Fehler hier halten das Speichern nie auf.
create function private.office_ereignis_kostenverfolgung() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  d jsonb := '{}'::jsonb;
  a jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) else '{}'::jsonb end;
  n jsonb := to_jsonb(new);
  v_einheit text;
  v_titel text;
  v_feld text;
  v_alt text; v_neu text; s_alt text; s_neu text;
begin
  begin
    if tg_table_name = 'office_auftraege' then
      -- Eine Einheit ohne Auftrag ist eine Zuordnung, kein Ereignis.
      if n ->> 'auftrag_cent' is null and a ->> 'auftrag_cent' is null then return new; end if;
      v_titel := 'Auftrag ' || (n ->> 'titel'); v_feld := 'auftrag_cent';
      s_alt := case when a ->> 'auftrag_cent' is not null then 'erteilt' end; s_neu := case when n ->> 'auftrag_cent' is not null then 'erteilt' else 'zurückgenommen' end;
    else
      select t.titel into v_einheit from public.office_auftraege t where t.id = (n ->> 'auftrag_id')::uuid;
      if tg_table_name = 'office_nachtraege' then
        v_titel := 'Nachtrag N' || (n ->> 'nr') || ' ' || (n ->> 'titel') || ' (' || coalesce(v_einheit, '') || ')'; v_feld := 'betrag';
        a := a || jsonb_build_object('betrag', coalesce(a -> 'cent', 'null'::jsonb)); if jsonb_typeof(a -> 'betrag') = 'null' then a := a || jsonb_build_object('betrag', a -> 'angebot_cent'); end if;
        n := n || jsonb_build_object('betrag', coalesce(n -> 'cent', 'null'::jsonb)); if jsonb_typeof(n -> 'betrag') = 'null' then n := n || jsonb_build_object('betrag', n -> 'angebot_cent'); end if;
        s_alt := case a ->> 'stand' when 'offen' then 'zu entscheiden' else a ->> 'stand' end; s_neu := case n ->> 'stand' when 'offen' then 'zu entscheiden' else n ->> 'stand' end;
      else
        v_titel := case when n ->> 'art' = 'schluss' then 'Schlussrechnung ' else (n ->> 'nr') || '. Abschlag ' end || coalesce(v_einheit, ''); v_feld := 'betrag';
        a := a || jsonb_build_object('betrag', coalesce(nullif(a -> 'geprueft_cent', 'null'::jsonb), a -> 'gefordert_cent')); n := n || jsonb_build_object('betrag', coalesce(nullif(n -> 'geprueft_cent', 'null'::jsonb), n -> 'gefordert_cent'));
        s_alt := case a ->> 'stand' when 'offen' then 'zu prüfen' when 'geprueft' then 'geprüft' when 'zurueck' then 'zurückgegeben' else a ->> 'stand' end;
        s_neu := case n ->> 'stand' when 'offen' then 'zu prüfen' when 'geprueft' then 'geprüft' when 'zurueck' then 'zurückgegeben' else n ->> 'stand' end;
      end if;
    end if;
    v_titel := left(btrim(v_titel), 300);
    v_alt := case when a ->> v_feld is not null then to_char((a ->> v_feld)::numeric / 100, 'FM999999999990.00') end; v_neu := case when n ->> v_feld is not null then to_char((n ->> v_feld)::numeric / 100, 'FM999999999990.00') end;
    if v_alt is distinct from v_neu then d := d || jsonb_build_object('betrag', jsonb_build_object('name', left(v_titel || ': Betrag netto', 160),
      'alt', case when v_alt is null then null else jsonb_build_object('betrag', v_alt) end, 'neu', case when v_neu is null then null else jsonb_build_object('betrag', v_neu) end)); end if;
    if s_alt is distinct from s_neu then d := d || jsonb_build_object('stand', jsonb_build_object('name', left(v_titel, 160),
      'alt', case when s_alt is null then null else jsonb_build_object('status', s_alt) end, 'neu', jsonb_build_object('status', s_neu))); end if;
    if d = '{}'::jsonb then return new; end if;
    perform private.office_ereignis(new.project_id, 'kosten', case when tg_op = 'INSERT' then 'neu' else 'geaendert' end, v_titel, d, 'person', new.id::text);
  exception when others then
    raise warning 'office_ereignis_kostenverfolgung: %', sqlerrm;
  end;
  return new;
end $$;
revoke all on function private.office_ereignis_kostenverfolgung() from public, anon, authenticated;
create trigger office_ereignis_auftrag after insert or update on public.office_auftraege for each row execute function private.office_ereignis_kostenverfolgung();
create trigger office_ereignis_nachtrag after insert or update on public.office_nachtraege for each row execute function private.office_ereignis_kostenverfolgung();
create trigger office_ereignis_rechnung after insert or update on public.office_rechnungen for each row execute function private.office_ereignis_kostenverfolgung();
