-- TBA Office · Abgleich Fristen ↔ Projektwissen (01.12.2026, Claude, auf Wunsch von Gari: «que Samantha me dijera algo
-- como oye tienes este Frist pero en el Wissen tienes esto»; «no lo haría para que solo lo vea el Projektleitung sino
-- todos los del proyecto, a veces un Mitarbeiter puede estar a cargo de un Abgabe que va con el Frist»).
-- Die Funktion office-abgleich legt hier an Werktagen morgens Hinweise an: eine Frist aus dem Terminplan und der Absatz
-- des Projektwissens, der ihr widerspricht, mit wörtlichem Zitat. Lesen darf das ganze Projektteam, schreiben nur der
-- Dienst. «Passt so» kann jede Person im Team setzen (office_abgleich_hinweis_passt); der Hinweis bleibt dann als
-- Gedächtnis stehen, damit er nicht wiederkommt. Jeder neue Hinweis geht als Mitteilung an alle im Projektteam, die
-- Mitteilungen bekommen, zu ihren Zeiten; mehrere eines Projekts werden eine Mitteilung. Nichts hier ändert einen
-- Terminplan, eine Seite oder eine Aufgabe.

begin;

create table public.office_abgleich_hinweise (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.office_projects(id) on delete cascade,
  instance_id uuid references public.office_terminplan_instances(id) on delete cascade,
  vorgang_id text not null check (char_length(vorgang_id) between 1 and 80),
  frist_name text not null check (char_length(frist_name) between 1 and 300),
  frist_datum date not null,
  seite_id uuid references public.minds_work_memory(id) on delete set null,
  seite_titel text not null check (char_length(seite_titel) between 1 and 200),
  absatz text not null check (char_length(absatz) between 1 and 1500),
  zitat text not null check (char_length(zitat) between 1 and 400),
  befund text not null check (char_length(befund) between 1 and 400),
  -- Derselbe Absatz zur selben Frist an ihrem Datum ist derselbe Hinweis (_office/fristen-wissen.mjs, schluessel).
  schluessel text not null unique check (schluessel ~ '^[0-9a-f]{40}$'),
  status text not null default 'offen' check (status in ('offen', 'passt', 'erledigt')),
  erledigt_grund text check (erledigt_grund in ('passt', 'frist_entfernt', 'frist_verschoben', 'frist_vorbei', 'wissen_geaendert')),
  erledigt_am timestamptz,
  erledigt_von uuid references auth.users(id) on delete set null,
  geprueft_am timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index office_abgleich_hinweise_projekt on public.office_abgleich_hinweise (project_id, status, frist_datum);
create index office_abgleich_hinweise_seite on public.office_abgleich_hinweise (seite_id);
create index office_abgleich_hinweise_plan on public.office_abgleich_hinweise (instance_id);
create index office_abgleich_hinweise_von on public.office_abgleich_hinweise (erledigt_von);
comment on table public.office_abgleich_hinweise is
  'Fristen aus dem Terminplan, denen das Projektwissen widerspricht (mit wörtlichem Zitat). Schreibt nur office-abgleich; liest das Projektteam.';

alter table public.office_abgleich_hinweise enable row level security;
create policy office_abgleich_hinweise_lesen on public.office_abgleich_hinweise
  for select to authenticated using ((select private.office_project_team_has_access(project_id)));
-- Alles entziehen, dann nur Lesen geben: so schreibt kein Mitglied direkt (auch kein Leeren der Tabelle).
revoke all on public.office_abgleich_hinweise from anon, authenticated;
grant select on public.office_abgleich_hinweise to authenticated;

-- «Passt so»: jede Person im Projektteam. Gibt den Stand danach zurück.
create or replace function public.office_abgleich_hinweis_passt(p_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_projekt uuid;
  v_status text;
begin
  if v_uid is null then raise exception 'nicht_angemeldet' using errcode = '42501'; end if;
  select h.project_id into v_projekt from public.office_abgleich_hinweise h where h.id = p_id;
  if v_projekt is null or not private.office_project_team_has_access(v_projekt) then
    raise exception 'kein_zugriff' using errcode = '42501';
  end if;
  update public.office_abgleich_hinweise h
     set status = 'passt', erledigt_grund = 'passt', erledigt_am = now(), erledigt_von = v_uid
   where h.id = p_id and h.status = 'offen';
  select h.status into v_status from public.office_abgleich_hinweise h where h.id = p_id;
  return v_status;
end
$$;
revoke all on function public.office_abgleich_hinweis_passt(uuid) from public, anon;
grant execute on function public.office_abgleich_hinweis_passt(uuid) to authenticated;

-- Mitteilung an alle im Projektteam, die Mitteilungen bekommen, zu ihren Zeiten. Wartet schon eine zu diesem Projekt,
-- wird sie ergänzt statt eine zweite zu schicken. Eine Mitteilung hält nie den Hinweis auf.
create or replace function private.office_abgleich_mitteilen()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ort text;
  v_text text;
  v_an uuid;
  v_wann timestamptz;
  v_alt public.office_push_nachrichten;
  v_anzahl integer;
begin
  begin
    select btrim(coalesce(p.number, '') || ' ' || coalesce(p.name, '')) into v_ort from public.office_projects p where p.id = new.project_id;
    v_text := btrim(regexp_replace('Frist ' || to_char(new.frist_datum, 'DD.MM.') || ' «' || new.frist_name || '» – im Projektwissen («'
              || new.seite_titel || '»): ' || new.befund, '\s+', ' ', 'g'));
    for v_an in select m.user_id from public.office_project_members m where m.project_id = new.project_id loop
      continue when not private.office_push_hat_ziel(v_an);
      v_wann := private.office_push_zeitpunkt(v_an, now());
      select * into v_alt from public.office_push_nachrichten n
       where n.user_id = v_an and n.status = 'wartet' and n.dedupe like 'abgleich:' || new.project_id::text || ':' || v_an::text || ':%'
       order by n.created_at desc limit 1
       for update skip locked;
      if found then
        v_anzahl := coalesce((v_alt.ergebnis->>'anzahl')::integer, 1) + 1;
        update public.office_push_nachrichten n
           set text = left(v_anzahl || ' Fristen passen nicht zum Projektwissen. Zuletzt: ' || v_text, 600),
               ergebnis = jsonb_build_object('anzahl', v_anzahl)
         where n.id = v_alt.id;
      else
        insert into public.office_push_nachrichten (user_id, art, titel, text, ziel, quelle_id, dedupe, naechster_versuch, gueltig_bis, ergebnis)
        values (v_an, 'hinweis', left('Frist prüfen · ' || coalesce(nullif(v_ort, ''), 'Projekt'), 80), left(v_text, 600), 'wissen',
                new.project_id, 'abgleich:' || new.project_id::text || ':' || v_an::text || ':' || new.id::text,
                v_wann, v_wann + interval '24 hours', jsonb_build_object('anzahl', 1))
        on conflict (dedupe) do nothing;
      end if;
    end loop;
  exception when others then
    raise warning 'office_abgleich_mitteilen: %', sqlerrm;
  end;
  return new;
end
$$;
revoke all on function private.office_abgleich_mitteilen() from public, anon, authenticated;
create trigger office_abgleich_mitteilen after insert on public.office_abgleich_hinweise
  for each row execute function private.office_abgleich_mitteilen();

-- Das Geheimnis des Abgleichs, in der Datenbank erzeugt (nie im Repository oder im Chat).
insert into public.isabella_runtime_secrets (key, value)
values ('office_abgleich', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
on conflict (key) do nothing;

-- An Werktagen um 05:47 UTC (06:47 in Augsburg, im Sommer 07:47). Wie die anderen Läufe nur dort, wo pg_cron und pg_net
-- bestehen (Office-Supabase), und nie doppelt.
do $zeitplan$
begin
  if to_regclass('cron.job') is null
     or to_regprocedure('cron.schedule(text,text,text)') is null
     or to_regprocedure('net.http_post(text,jsonb,jsonb,jsonb,integer)') is null then
    return;
  end if;
  if not exists (select 1 from cron.job where jobname = 'office_abgleich_v1') then
    perform cron.schedule('office_abgleich_v1', '47 5 * * 1-5', $job$select net.http_post(
          url:='https://ynzsbemisjvfgbqcqliq.supabase.co/functions/v1/office-abgleich',
          headers:='{"Content-Type":"application/json"}'::jsonb,
          body:=jsonb_build_object('secret',s.value),
          timeout_milliseconds:=150000)
        from public.isabella_runtime_secrets s
        where s.key='office_abgleich' and length(s.value)>0$job$);
  end if;
end
$zeitplan$;

commit;
