-- TBA Office · Projekt-Check: Geheimnis, Zeitplan und Mitteilung (22.12.2026, Claude; Edgar Martínez: «un aviso por el chat
-- que le diga a la persona encargada»). Legt keine Tabelle an und ändert keine Zeile eines Projekts.
--  · Das Geheimnis der Läufe entsteht in der Datenbank (nie im Repository oder im Chat).
--  · pg_cron: nachts um 04:10 UTC über alle Projekte; tagsüber (05 bis 18 Uhr UTC) alle zehn Minuten «eilig», das heißt nur
--    für Projekte, deren Unterlagen seit der letzten Prüfung neuen Text haben.
--  · Ein neuer Hinweis mit großem Gewicht geht als Mitteilung an die Projektleitung, zu ihren Zeiten; mehrere eines Projekts
--    werden eine Mitteilung. Die Mitteilung öffnet Work, dort steht er unter «Braucht Sie».

insert into public.isabella_runtime_secrets (key, value)
values ('office_projekt_check', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
on conflict (key) do nothing;

create or replace function private.office_projekt_frage_mitteilen() returns trigger
language plpgsql security definer set search_path to '' as $$
declare
  v_an uuid; v_ort text; v_wann timestamptz; v_alt public.office_push_nachrichten; v_anzahl integer; v_text text;
begin
  -- Nur, was das Office selbst findet und was nicht warten kann; der Projektbeginn (von einer Person) meldet nichts.
  if new.status <> 'offen' or new.quelle not in ('system', 'ki') or new.gewicht < 85 or new.schluessel like 'stand:%'
     or new.schluessel like 'dauer:%' then return new; end if;   -- eine Dauer meldet office_abgleich_hinweise dem ganzen Team
  begin
    select p.projektleiter_id, btrim(coalesce(p.number, '') || ' ' || coalesce(p.name, '')) into v_an, v_ort
      from public.office_projects p where p.id = new.project_id and p.status = 'aktiv';
    if v_an is null or not private.office_push_hat_ziel(v_an) then return new; end if;
    v_text := btrim(regexp_replace(new.titel || '. ' || new.text, '\s+', ' ', 'g'));
    v_wann := private.office_push_zeitpunkt(v_an, now());
    select * into v_alt from public.office_push_nachrichten n
     where n.user_id = v_an and n.status = 'wartet' and n.dedupe like 'frage:' || new.project_id::text || ':%'
     order by n.created_at desc limit 1 for update skip locked;
    if found then
      v_anzahl := coalesce((v_alt.ergebnis->>'anzahl')::integer, 1) + 1;
      update public.office_push_nachrichten n set text = left(v_anzahl || ' Hinweise. Zuletzt: ' || v_text, 600), ergebnis = jsonb_build_object('anzahl', v_anzahl) where n.id = v_alt.id;
    else
      insert into public.office_push_nachrichten (user_id, art, titel, text, ziel, quelle_id, dedupe, naechster_versuch, gueltig_bis, ergebnis)
      values (v_an, 'hinweis', left('Braucht Sie · ' || coalesce(nullif(v_ort, ''), 'Projekt'), 80), left(v_text, 600), 'work', new.project_id,
              'frage:' || new.project_id::text || ':' || new.id::text, v_wann, v_wann + interval '24 hours', jsonb_build_object('anzahl', 1))
      on conflict (dedupe) do nothing;
    end if;
  exception when others then raise warning 'office_projekt_frage_mitteilen: %', sqlerrm;
  end;
  return new;
end $$;
revoke all on function private.office_projekt_frage_mitteilen() from public, anon, authenticated;
create trigger office_projekt_fragen_mitteilen after insert on public.office_projekt_fragen
  for each row execute function private.office_projekt_frage_mitteilen();

do $zeitplan$
declare v_ruf constant text := $job$select net.http_post(
          url:='https://ynzsbemisjvfgbqcqliq.supabase.co/functions/v1/office-projekt-check',
          headers:='{"Content-Type":"application/json"}'::jsonb,
          body:=jsonb_build_object('secret',s.value,'eilig',%s),
          timeout_milliseconds:=10000)
        from public.isabella_runtime_secrets s
        where s.key='office_projekt_check' and length(s.value)>0$job$;
begin
  if to_regclass('cron.job') is null
     or to_regprocedure('cron.schedule(text,text,text)') is null
     or to_regprocedure('net.http_post(text,jsonb,jsonb,jsonb,integer)') is null then
    return;
  end if;
  if not exists (select 1 from cron.job where jobname = 'office_projekt_check_nacht_v1') then
    perform cron.schedule('office_projekt_check_nacht_v1', '10 4 * * *', format(v_ruf, 'false'));
  end if;
  if not exists (select 1 from cron.job where jobname = 'office_projekt_check_eilig_v1') then
    perform cron.schedule('office_projekt_check_eilig_v1', '*/10 5-18 * * *', format(v_ruf, 'true'));
  end if;
end
$zeitplan$;
