-- TBA Office · Dateien auch in Direktnachrichten (01.12.2026, Claude, Auftrag Gari: «estaría bien que en el chat también
-- pueda enviar documentos, como con samantha»).
-- Im Projekt-Chat landen Dateien weiter im Desktop des Projekts. In einer Direktnachricht liegen sie in einem eigenen
-- privaten Speicher, den nur die Teilnehmenden dieses Chats lesen. Pfad: <chat_id>/<user_id>/<datei>; hochladen nur in
-- den eigenen Ordner eines Direktchats, an dem man teilnimmt. Keine Update- und keine Delete-Policy: nichts wird
-- überschrieben. office_chat_senden nimmt in einer Direktnachricht nur Dateien aus dem eigenen Ordner dieses Chats,
-- die dort wirklich liegen; sonst ist die Funktion unverändert. Nichts Bestehendes wird entfernt.

insert into storage.buckets (id, name, public, file_size_limit)
values ('office-chat-dateien', 'office-chat-dateien', false, 52428800)
on conflict (id) do nothing;

-- Zugang zu einer Datei über den Direktchat im ersten Teil des Pfads; ein ungültiger Pfad gilt nie (Vergleich als Text,
-- keine Umwandlung, die an einem fremden Pfad scheitern könnte).
-- p_schreiben: nur im eigenen Ordner (zweiter Teil = die angemeldete Person), genau drei Teile.
create function private.office_chat_datei_darf(p_name text, p_schreiben boolean default false) returns boolean
language sql stable security definer set search_path = '' as $$
  select case
    when coalesce(p_name, '') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[^/]+$'
      then (select private.office_is_member())
       and exists (select 1 from public.office_chats c
                     join public.office_chat_teilnehmer t on t.chat_id = c.id and t.user_id = (select auth.uid())
                    where c.art = 'direkt' and c.id::text = split_part(p_name, '/', 1))
       and (not p_schreiben or split_part(p_name, '/', 2) = (select auth.uid())::text)
    else false
  end
$$;
revoke all on function private.office_chat_datei_darf(text, boolean) from public, anon;
grant execute on function private.office_chat_datei_darf(text, boolean) to authenticated;

create policy office_chat_dateien_lesen on storage.objects for select to authenticated
  using (bucket_id = 'office-chat-dateien' and private.office_chat_datei_darf(name));
create policy office_chat_dateien_hochladen on storage.objects for insert to authenticated
  with check (bucket_id = 'office-chat-dateien' and private.office_chat_datei_darf(name, true));

create or replace function public.office_chat_senden(
  p_chat uuid, p_text text, p_antwort_auf uuid default null, p_erwaehnt uuid[] default '{}', p_dateien jsonb default '[]'::jsonb)
returns public.office_chat_nachrichten
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_chat public.office_chats;
  v_text text := btrim(coalesce(p_text, ''));
  v_wurzel uuid;
  v_erwaehnt uuid[];
  v_dateien jsonb := '[]'::jsonb;
  v_datei jsonb;
  v_name text;
  v_pfad text;
  v_n public.office_chat_nachrichten;
  v_wer text;
  v_ort text;
  v_titel text;
  v_vorschau text;
  v_an uuid;
  v_will text;
  v_alt public.office_push_nachrichten;
  v_anzahl integer;
  v_wann timestamptz;
begin
  if v_uid is null then raise exception 'Nicht angemeldet.' using errcode = '28000'; end if;
  if not private.office_chat_darf(p_chat) then raise exception 'Kein Zugang zu diesem Chat.' using errcode = '42501'; end if;
  select * into v_chat from public.office_chats where id = p_chat;
  if length(v_text) > 8000 then raise exception 'Eine Nachricht hat höchstens 8000 Zeichen.' using errcode = '22023'; end if;
  -- Antworten hängen immer am Anfang des Fadens.
  if p_antwort_auf is not null then
    select coalesce(n.antwort_auf, n.id) into v_wurzel from public.office_chat_nachrichten n
     where n.id = p_antwort_auf and n.chat_id = p_chat;
    if v_wurzel is null then raise exception 'Die Nachricht, auf die geantwortet wird, ist nicht in diesem Chat.' using errcode = '22023'; end if;
  end if;
  -- Erwähnt werden nur Personen aus dem Chat, nie man selbst.
  select coalesce(array_agg(distinct x), '{}') into v_erwaehnt
    from unnest(coalesce(p_erwaehnt, '{}'::uuid[])) x
   where x <> v_uid and x in (select private.office_chat_mitglieder(p_chat));
  -- Dateien: im Projekt-Chat aus dem Desktop dieses Projekts; in einer Direktnachricht nur aus dem eigenen Ordner dieses
  -- Chats im Speicher office-chat-dateien (01.12.2026), und nur, wenn die Datei dort wirklich liegt.
  if jsonb_typeof(coalesce(p_dateien, '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(p_dateien, '[]'::jsonb)) > 10 then
    raise exception 'Höchstens zehn Dateien.' using errcode = '22023';
  end if;
  for v_datei in select * from jsonb_array_elements(coalesce(p_dateien, '[]'::jsonb)) loop
    v_name := null;
    if v_chat.art = 'projekt' then
      select f.name into v_name from public.minds_work_files f
       where f.id::text = v_datei->>'id' and f.project_id = v_chat.project_id;
      if v_name is null then raise exception 'Die Datei liegt nicht im Desktop dieses Projekts.' using errcode = '22023'; end if;
      v_dateien := v_dateien || jsonb_build_array(jsonb_build_object('id', v_datei->>'id', 'name', v_name));
    else
      v_pfad := coalesce(v_datei->>'pfad', '');
      if split_part(v_pfad, '/', 1) <> p_chat::text or split_part(v_pfad, '/', 2) <> v_uid::text
         or split_part(v_pfad, '/', 3) = '' or split_part(v_pfad, '/', 4) <> ''
         or not exists (select 1 from storage.objects o where o.bucket_id = 'office-chat-dateien' and o.name = v_pfad) then
        raise exception 'Die Datei liegt nicht im Speicher dieses Chats.' using errcode = '22023';
      end if;
      v_name := left(nullif(btrim(regexp_replace(coalesce(v_datei->>'name', ''), '[[:cntrl:]]', '', 'g')), ''), 200);
      v_dateien := v_dateien || jsonb_build_array(jsonb_build_object('pfad', v_pfad, 'name', coalesce(v_name, split_part(v_pfad, '/', 3))));
    end if;
  end loop;
  if v_text = '' and jsonb_array_length(v_dateien) = 0 then raise exception 'Die Nachricht ist leer.' using errcode = '22023'; end if;

  insert into public.office_chat_nachrichten (chat_id, user_id, text, antwort_auf, erwaehnt, dateien)
  values (p_chat, v_uid, v_text, v_wurzel, v_erwaehnt, v_dateien)
  returning * into v_n;
  update public.office_chats set letzte_nachricht_am = v_n.created_at where id = p_chat;
  if v_wurzel is not null then
    update public.office_chat_nachrichten set antworten = antworten + 1, letzte_antwort_am = v_n.created_at where id = v_wurzel;
  end if;
  insert into public.office_chat_lesestand (chat_id, user_id, gelesen_bis) values (p_chat, v_uid, v_n.created_at)
  on conflict (chat_id, user_id) do update set gelesen_bis = greatest(public.office_chat_lesestand.gelesen_bis, excluded.gelesen_bis),
    updated_at = now();

  -- Mitteilungen: an alle im Chat außer mir, wie es jede Person will, nur mit Gerät, zu ihren Zeiten, 30 Sekunden
  -- später (wer den Chat offen hat, liest sie vorher). Eine Mitteilung hält nie die Nachricht auf.
  begin
    select nullif(btrim(m.display_name), '') into v_wer from public.office_members m where m.user_id = v_uid;
    v_wer := coalesce(v_wer, 'Jemand im Büro');
    if v_chat.art = 'projekt' then
      select btrim(coalesce(p.number, '') || ' ' || coalesce(p.name, '')) into v_ort from public.office_projects p where p.id = v_chat.project_id;
    end if;
    v_vorschau := btrim(regexp_replace(case when v_text <> '' then v_text
                                            else 'Datei: ' || (v_dateien->0->>'name') end, '\s+', ' ', 'g'));
    for v_an in select private.office_chat_mitglieder(p_chat) loop
      continue when v_an = v_uid;
      select l.mitteilungen into v_will from public.office_chat_lesestand l where l.chat_id = p_chat and l.user_id = v_an;
      v_will := coalesce(v_will, 'alle');
      continue when v_will = 'aus';
      continue when v_will = 'erwaehnungen' and v_chat.art = 'projekt' and not (v_an = any (v_erwaehnt));
      continue when not private.office_push_hat_ziel(v_an);
      v_titel := left(case when v_chat.art = 'projekt' then v_wer || ' · ' || coalesce(nullif(v_ort, ''), 'Projekt') else v_wer end, 80);
      v_wann := private.office_push_zeitpunkt(v_an, now() + interval '30 seconds');
      select * into v_alt from public.office_push_nachrichten
       where user_id = v_an and status = 'wartet' and dedupe like 'chat:' || p_chat::text || ':' || v_an::text || ':%'
       order by created_at desc limit 1
       for update skip locked;
      if found then
        v_anzahl := coalesce((v_alt.ergebnis->>'anzahl')::integer, 1) + 1;
        update public.office_push_nachrichten
           set titel = left(case when v_chat.art = 'projekt' then coalesce(nullif(v_ort, ''), 'Projekt') else v_wer end, 80),
               text = left(v_anzahl || ' neue Nachrichten. Zuletzt ' || v_wer || ': ' || v_vorschau, 600),
               ergebnis = jsonb_build_object('anzahl', v_anzahl),
               naechster_versuch = greatest(naechster_versuch, v_wann),
               gueltig_bis = greatest(gueltig_bis, v_wann + interval '12 hours')
         where id = v_alt.id;
      else
        insert into public.office_push_nachrichten (user_id, art, titel, text, ziel, quelle_id, dedupe, naechster_versuch, gueltig_bis, ergebnis)
        values (v_an, 'hinweis', v_titel,
                left(case when v_an = any (v_erwaehnt) then 'Erwähnt dich: ' else '' end || v_vorschau, 600),
                'chat', p_chat, 'chat:' || p_chat::text || ':' || v_an::text || ':' || v_n.id::text,
                v_wann, v_wann + interval '12 hours', jsonb_build_object('anzahl', 1))
        on conflict (dedupe) do nothing;
      end if;
    end loop;
  exception when others then
    raise warning 'office_chat_senden Mitteilung: %', sqlerrm;
  end;
  return v_n;
end
$$;

revoke all on function public.office_chat_senden(uuid, text, uuid, uuid[], jsonb) from public, anon;
grant execute on function public.office_chat_senden(uuid, text, uuid, uuid[], jsonb) to authenticated;
