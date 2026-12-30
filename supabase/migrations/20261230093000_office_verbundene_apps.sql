-- TBA Office · Verbundene Apps arbeiten über ihren Konnektor (30.12.2026, Claude; Vorschlag von Gari am 30.12.2026 freigegeben).
--
-- Eine App, die jemand mit dem Office verbindet (ein Assistent über einen MCP-Konnektor), meldet sich für die Person an und bekommt einen
-- eigenen Token; er nennt die App als client_id. Der Konnektor legt fest, was sie liest und vorschlägt. Damit das auch die Datenbank weiß,
-- nimmt sie Anfragen einer solchen App nur an, wenn der Konnektor sie stellt. Er weist sich mit einem Kopf aus, dessen Wert hier entsteht
-- und nur zwischen Funktion und Datenbank läuft. Der Konnektor des Office in Claude (docs/OFFICE-CONNECTOR.md) arbeitet wie bisher.
-- Für Personen auf den Seiten und in der App ändert sich nichts: Ihre Anmeldung nennt keine App.
-- Rückweg ohne Migration: alter role authenticator reset pgrst.db_pre_request; notify pgrst, 'reload config';
begin;

insert into public.isabella_runtime_secrets(key, value)
values ('office_muster_konnektor', encode(extensions.gen_random_bytes(32), 'hex'))
on conflict (key) do nothing;

create or replace function private.office_app_erlaubt()
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_app text := nullif(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'client_id', '');
  v_ausweis text;
begin
  if v_app is null then return true; end if;
  -- Der Konnektor des Office in Claude: Der Code der Anmeldung geht nur an die Adresse, die die App hinterlegt hat.
  if exists (
    select 1 from auth.oauth_clients c
    where c.id::text = v_app and c.deleted_at is null and btrim(c.redirect_uris) <> ''
      and not exists (select 1 from regexp_split_to_table(btrim(c.redirect_uris), '[[:space:],]+') u where u !~ '^https://claude\.(ai|com)/')
  ) then return true; end if;
  v_ausweis := nullif(current_setting('request.headers', true), '')::jsonb ->> 'x-office-konnektor';
  return coalesce(length(v_ausweis) >= 40 and exists (
    select 1 from public.isabella_runtime_secrets s where s.key = 'office_muster_konnektor' and s.value = v_ausweis), false);
end $$;
comment on function private.office_app_erlaubt() is
  'Ob diese Anfrage von einer Person kommt oder von einer verbundenen App über ihren Konnektor.';
revoke all on function private.office_app_erlaubt() from public, anon;
grant execute on function private.office_app_erlaubt() to authenticated;

-- Vor jeder Anfrage an die Datenbank-Schnittstelle, für Tabellen und Funktionen gleich. Eine Person, ein Besucher ohne Anmeldung und der
-- Dienst sind nach der ersten Zeile durch; nur wer eine App nennt, wird gefragt.
create or replace function public.office_vor_anfrage()
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
  if nullif(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'client_id', '') is null then return; end if;
  if private.office_app_erlaubt() then return; end if;
  raise sqlstate 'PT403' using message = 'app_nur_ueber_ihren_konnektor', detail = 'Eine verbundene App arbeitet nur über ihren Konnektor.';
end $$;
comment on function public.office_vor_anfrage() is
  'Läuft vor jeder Anfrage von PostgREST (pgrst.db_pre_request). Kurz halten: Sie läuft bei allem.';
revoke all on function public.office_vor_anfrage() from public;
grant execute on function public.office_vor_anfrage() to anon, authenticated, service_role;

-- Dateien und laufende Änderungen gehen an PostgREST vorbei; dort sagt es eine Regel, die zu den bestehenden dazukommt.
create policy office_app_nur_konnektor on storage.objects as restrictive for all to authenticated
  using ((select private.office_app_erlaubt())) with check ((select private.office_app_erlaubt()));
create policy office_app_nur_konnektor on public.office_chat_nachrichten as restrictive for select to authenticated
  using ((select private.office_app_erlaubt()));
create policy office_app_nur_konnektor on public.office_skizze_schritte as restrictive for select to authenticated
  using ((select private.office_app_erlaubt()));

alter role authenticator set pgrst.db_pre_request = 'public.office_vor_anfrage';
notify pgrst, 'reload config';

commit;
