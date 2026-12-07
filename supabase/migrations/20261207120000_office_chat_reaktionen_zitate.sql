-- TBA Office · Nachrichten wie ein Chat (07.12.2026, Claude; Gari, 07.12.2026: «que funcione más como un chat … que cada
-- mensaje salga de un color distinto, que pueda picarle y poner emojis, picarle y responder o copiar»).
--
-- office_chat_nachrichten.reaktionen   Reaktion mit einem Emoji, je Person höchstens eine: {"<user_id>": "👍"}. Wer den
--                                      Chat lesen darf, sieht sie (dieselbe Regel wie für die Nachricht, auch in Realtime).
--                                      Geschrieben nur über office_chat_reagieren; eine Reaktion ist keine Bearbeitung.
-- office_chat_nachrichten.zitat_von    Antwort mit Zitat: die Nachricht im selben Chat, auf die sich diese bezieht. Sie steht
--                                      im Gespräch (nicht im Faden). Gesetzt nur über office_chat_senden_zitat; der Trigger
--                                      prüft, dass das Zitat aus demselben Chat kommt.
--
-- Neue Spalten, eine neue Funktion zum Reagieren und eine zum Senden mit Zitat (sie ruft office_chat_senden auf, die
-- unverändert bleibt, mit ihren Mitteilungen). Nichts Bestehendes wird geändert oder gelöscht.

alter table public.office_chat_nachrichten
  add column reaktionen jsonb not null default '{}'::jsonb
    check (jsonb_typeof(reaktionen) = 'object' and pg_column_size(reaktionen) <= 8000),
  add column zitat_von uuid references public.office_chat_nachrichten(id) on delete set null;
create index office_chat_nachrichten_zitat_idx on public.office_chat_nachrichten (zitat_von) where zitat_von is not null;

-- Das Zitat kommt aus demselben Chat. Gesetzt wird es über die Einstellung office.chat_zitat, die nur
-- office_chat_senden_zitat für ihre eigene Nachricht setzt (und gleich wieder leert).
create function private.office_chat_zitat_setzen()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_zitat text := nullif(current_setting('office.chat_zitat', true), '');
begin
  if v_zitat is not null then
    new.zitat_von := v_zitat::uuid;
    perform set_config('office.chat_zitat', '', true);
  end if;
  if new.zitat_von is not null and not exists (
       select 1 from public.office_chat_nachrichten z where z.id = new.zitat_von and z.chat_id = new.chat_id) then
    raise exception 'Die zitierte Nachricht ist nicht in diesem Chat.' using errcode = '22023';
  end if;
  return new;
end
$$;
revoke all on function private.office_chat_zitat_setzen() from public, anon, authenticated;
create trigger office_chat_nachrichten_zitat before insert on public.office_chat_nachrichten
  for each row execute function private.office_chat_zitat_setzen();

-- Reagieren: dasselbe Emoji noch einmal nimmt die Reaktion zurück, ein anderes ersetzt sie, leer nimmt sie zurück.
create function public.office_chat_reagieren(p_nachricht uuid, p_emoji text default null)
returns public.office_chat_nachrichten
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_n public.office_chat_nachrichten;
  v_emoji text := nullif(btrim(coalesce(p_emoji, '')), '');
begin
  if v_uid is null then raise exception 'Nicht angemeldet.' using errcode = '28000'; end if;
  select * into v_n from public.office_chat_nachrichten where id = p_nachricht for update;
  if v_n.id is null or not private.office_chat_darf(v_n.chat_id) then
    raise exception 'Kein Zugang zu dieser Nachricht.' using errcode = '42501';
  end if;
  if v_n.geloescht_am is not null then
    raise exception 'Auf eine gelöschte Nachricht gibt es keine Reaktion.' using errcode = '22023';
  end if;
  -- Ein Emoji: kurz, ohne Buchstaben, Ziffern, Leerzeichen und Zeichen für HTML.
  if v_emoji is not null and (char_length(v_emoji) > 16 or v_emoji ~ '[[:space:][:cntrl:]A-Za-z0-9<>&"''`]') then
    raise exception 'Nur ein Emoji.' using errcode = '22023';
  end if;
  update public.office_chat_nachrichten
     set reaktionen = case when v_emoji is null or reaktionen ->> v_uid::text = v_emoji then reaktionen - v_uid::text
                           else reaktionen || jsonb_build_object(v_uid::text, v_emoji) end
   where id = p_nachricht
  returning * into v_n;
  return v_n;
end
$$;

-- Senden mit Zitat: wie office_chat_senden (Rechte, Erwähnungen, Dateien, Faden, Mitteilungen), dazu das Zitat.
create function public.office_chat_senden_zitat(
  p_chat uuid, p_text text, p_zitat uuid, p_antwort_auf uuid default null, p_erwaehnt uuid[] default '{}',
  p_dateien jsonb default '[]'::jsonb)
returns public.office_chat_nachrichten
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_n public.office_chat_nachrichten;
begin
  if (select auth.uid()) is null then raise exception 'Nicht angemeldet.' using errcode = '28000'; end if;
  if not private.office_chat_darf(p_chat) then raise exception 'Kein Zugang zu diesem Chat.' using errcode = '42501'; end if;
  if p_zitat is null or not exists (
       select 1 from public.office_chat_nachrichten z where z.id = p_zitat and z.chat_id = p_chat) then
    raise exception 'Die zitierte Nachricht ist nicht in diesem Chat.' using errcode = '22023';
  end if;
  perform set_config('office.chat_zitat', p_zitat::text, true);
  v_n := public.office_chat_senden(p_chat, p_text, p_antwort_auf, p_erwaehnt, p_dateien);
  perform set_config('office.chat_zitat', '', true);
  return v_n;
end
$$;

revoke all on function public.office_chat_reagieren(uuid, text) from public, anon;
revoke all on function public.office_chat_senden_zitat(uuid, text, uuid, uuid, uuid[], jsonb) from public, anon;
grant execute on function public.office_chat_reagieren(uuid, text) to authenticated;
grant execute on function public.office_chat_senden_zitat(uuid, text, uuid, uuid, uuid[], jsonb) to authenticated;
