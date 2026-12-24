-- Was eine Person an einem Werkzeug eingestellt hat, auf jedem ihrer Geräte gleich (24.12.2026): zuerst ihr Satz Stifte im Skizzenbuch.
-- Bisher lag er nur im Browser: Am iPad stand der rote Fineliner, am Rechner nicht. Je Person und Werkzeug eine Zeile, die nur sie sieht.
-- Dazu: Eine Skizze gilt nur noch als geändert, wenn jemand zeichnet oder sie benennt, anheftet, ablegt, nicht mehr, wenn das Office ihr Bild
-- oder ihren Suchtext auffrischt. Nur Neues, keine Zeile wird berührt.
begin;

create table public.office_einstellungen (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  schluessel text not null check (schluessel ~ '^[a-z][a-z0-9_]{2,40}$'),
  wert jsonb not null check (jsonb_typeof(wert) = 'object' and octet_length(wert::text) <= 20000),
  updated_at timestamptz not null default now(),
  primary key (user_id, schluessel)
);

-- Wann es zuletzt geändert wurde, sagt die Datenbank: Die Uhren der Geräte gehen verschieden.
create or replace function private.office_einstellung_beruehrt() returns trigger
language plpgsql set search_path to '' as $$
begin
  if tg_op = 'UPDATE' then
    new.user_id := old.user_id; new.schluessel := old.schluessel;
  end if;
  new.updated_at := clock_timestamp();
  return new;
end $$;
revoke all on function private.office_einstellung_beruehrt() from public, anon, authenticated;
create trigger office_einstellungen_beruehrt before insert or update on public.office_einstellungen
  for each row execute function private.office_einstellung_beruehrt();

alter table public.office_einstellungen enable row level security;
revoke all on public.office_einstellungen from public, anon, authenticated;
grant select, insert, update, delete on public.office_einstellungen to authenticated;
grant select, insert, update, delete on public.office_einstellungen to service_role;
create policy office_einstellungen_eigene on public.office_einstellungen for all to authenticated
  using ((select private.office_is_member()) and user_id = (select auth.uid()))
  with check ((select private.office_is_member()) and user_id = (select auth.uid()));

comment on table public.office_einstellungen is 'Einstellungen einer Person an einem Werkzeug, auf allen Geräten gleich (z. B. skizzen_stifte). Sieht nur sie selbst.';

-- Wer zeichnet, holt die Skizze nach vorn (office_skizze_gezeichnet setzt updated_at). Vorschau, Merkmale und Suchtext schreibt das Office danach
-- von selbst, auch beim bloßen Ansehen: Das ändert weder Datum noch Person.
create or replace function private.office_skizze_beruehrt() returns trigger
language plpgsql set search_path to '' as $$
begin
  new.created_by := old.created_by; new.created_at := old.created_at;
  if new.updated_at is distinct from old.updated_at or new.titel is distinct from old.titel or new.angeheftet is distinct from old.angeheftet
     or new.archiviert is distinct from old.archiviert or new.project_id is distinct from old.project_id or new.eigen is distinct from old.eigen then
    new.updated_at := now();
    new.updated_by := (select auth.uid());
  else
    new.updated_by := old.updated_by;
  end if;
  return new;
end $$;
revoke all on function private.office_skizze_beruehrt() from public, anon, authenticated;
create or replace trigger office_skizzen_2_beruehrt before update on public.office_skizzen
  for each row execute function private.office_skizze_beruehrt();

commit;
