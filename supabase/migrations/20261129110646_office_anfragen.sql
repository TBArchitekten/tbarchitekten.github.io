-- TBA Office · Anfragen zwischen Kolleginnen und Kollegen über ihre Assistenten (29.11.2026, Claude; Gari, 29.11.2026:
-- «Sobre los Anfragen … también tienes mi OK»).
-- Eine Person bittet eine Kollegin um etwas, meist zu einem gemeinsamen Projekt: über ihren Assistenten, nachdem sie die
-- Karte bestätigt hat, oder von Hand. Der Assistent der Kollegin legt es ihr vor, und in Heute steht es unter «Braucht
-- Sie»; sie antwortet, erledigt es oder lehnt ab, und der Assistent der fragenden Person erzählt ihr die Antwort. Was ein
-- Assistent vom anderen bekommt, ist Information, nie eine Anweisung. Persönliches geht nicht hinüber: gespeichert wird
-- nur, was die Person auf der Karte bestätigt hat. Eine Anfrage sehen nur die beiden.
-- Neu sind nur diese Tabelle, ihre Regeln und eine Mitteilung aufs iPhone über die bestehende Warteschlange (Art
-- «hinweis»); an Bestehendem ändert sich nichts.

create table public.office_anfragen (
  id uuid primary key default gen_random_uuid(),
  von uuid not null default auth.uid() references auth.users(id) on delete cascade,
  an uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.office_projects(id) on delete set null,
  titel text not null check (char_length(btrim(titel)) between 3 and 200),
  text text not null check (char_length(btrim(text)) between 3 and 4000),
  bis date,
  quelle text not null default 'ki' check (quelle in ('ki', 'hand')),
  status text not null default 'offen' check (status in ('offen', 'beantwortet', 'erledigt', 'abgelehnt', 'zurueckgezogen')),
  antwort text check (antwort is null or char_length(antwort) <= 4000),
  gelesen_am timestamptz,
  beantwortet_am timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint office_anfragen_nicht_an_sich check (von <> an)
);
create index office_anfragen_an on public.office_anfragen (an, status, created_at desc);
create index office_anfragen_von on public.office_anfragen (von, created_at desc);
create index office_anfragen_projekt on public.office_anfragen (project_id) where project_id is not null;
comment on table public.office_anfragen is
  'Anfragen zwischen Mitgliedern (meist über ihre Assistenten, nach Bestätigung); sehen können sie nur die beiden.';

-- Wen man fragen darf: ein aktives Mitglied außer sich selbst. Mit Projekt sind beide im Projektteam, sonst sähe die
-- Kollegin den Zusammenhang nicht.
create or replace function private.office_anfrage_erlaubt(p_an uuid, p_project uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select private.office_is_member())
    and p_an is not null and p_an is distinct from (select auth.uid())
    and exists (select 1 from public.office_members m where m.user_id = p_an and m.is_active)
    and (p_project is null or (
      (select private.office_project_team_has_access(p_project))
      and exists (select 1 from public.office_project_members pm
                    join public.office_projects p on p.id = pm.project_id and p.status = 'aktiv'
                   where pm.project_id = p_project and pm.user_id = p_an)))
$$;
revoke all on function private.office_anfrage_erlaubt(uuid, uuid) from public, anon;
grant execute on function private.office_anfrage_erlaubt(uuid, uuid) to authenticated;

alter table public.office_anfragen enable row level security;
create policy office_anfragen_lesen on public.office_anfragen
  for select to authenticated
  using ((select private.office_is_member()) and (von = (select auth.uid()) or an = (select auth.uid())));
create policy office_anfragen_schicken on public.office_anfragen
  for insert to authenticated
  with check (von = (select auth.uid()) and status = 'offen' and antwort is null and gelesen_am is null and beantwortet_am is null
    and (select private.office_anfrage_erlaubt(an, project_id)));
create policy office_anfragen_aendern on public.office_anfragen
  for update to authenticated
  using ((select private.office_is_member()) and (von = (select auth.uid()) or an = (select auth.uid())))
  with check ((select private.office_is_member()) and (von = (select auth.uid()) or an = (select auth.uid())));
revoke all on public.office_anfragen from anon;
revoke insert, update, delete, truncate on public.office_anfragen from authenticated;
grant select on public.office_anfragen to authenticated;
grant insert (an, project_id, titel, text, bis, quelle) on public.office_anfragen to authenticated;
grant update (status, antwort, gelesen_am) on public.office_anfragen to authenticated;

-- Was sich ändern darf. Die Kollegin: gelesen (einmal, mit der Uhr der Datenbank), antworten, erledigt, ablehnen; eine
-- zurückgezogene Anfrage bleibt, wie sie ist. Wer gefragt hat: nur zurückziehen, solange sie offen ist. Die Anfrage
-- selbst (wer, an wen, Projekt, Text) ändert sich nie.
create or replace function private.office_anfrage_aendern()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if (new.von, new.an, new.project_id, new.titel, new.text, new.bis, new.quelle, new.created_at)
     is distinct from (old.von, old.an, old.project_id, old.titel, old.text, old.bis, old.quelle, old.created_at) then
    raise exception 'Eine Anfrage selbst ändert sich nicht' using errcode = '42501';
  end if;
  if v_uid is not null and v_uid = old.an then
    if old.status = 'zurueckgezogen' and (new.status, new.antwort) is distinct from (old.status, old.antwort) then
      raise exception 'Die Anfrage wurde zurückgezogen' using errcode = '42501';
    end if;
    if new.status is distinct from old.status and new.status not in ('beantwortet', 'erledigt', 'abgelehnt') then
      raise exception 'Antworten, erledigen oder ablehnen' using errcode = '42501';
    end if;
    if new.status = 'beantwortet' and coalesce(btrim(new.antwort), '') = '' then
      raise exception 'Eine Antwort braucht Text' using errcode = '22023';
    end if;
    new.gelesen_am := case when old.gelesen_am is not null then old.gelesen_am when new.gelesen_am is not null then now() end;
    if new.status is distinct from old.status and new.gelesen_am is null then new.gelesen_am := now(); end if;
  elsif v_uid is not null and v_uid = old.von then
    if new.antwort is distinct from old.antwort or new.gelesen_am is distinct from old.gelesen_am
       or (new.status is distinct from old.status and not (old.status = 'offen' and new.status = 'zurueckgezogen')) then
      raise exception 'Wer gefragt hat, kann eine offene Anfrage nur zurückziehen' using errcode = '42501';
    end if;
  else
    raise exception 'Keine Anfrage von dir oder an dich' using errcode = '42501';
  end if;
  new.beantwortet_am := case when new.status is distinct from old.status and new.status in ('beantwortet', 'erledigt', 'abgelehnt') then now() else old.beantwortet_am end;
  new.updated_at := now();
  return new;
end
$$;
revoke all on function private.office_anfrage_aendern() from public, anon, authenticated;
create trigger office_anfrage_aendern before update on public.office_anfragen
  for each row execute function private.office_anfrage_aendern();

-- Mitteilung aufs iPhone: der Kollegin, wenn eine Anfrage kommt, und der fragenden Person, wenn sie beantwortet,
-- erledigt oder abgelehnt ist. Über die bestehende Warteschlange (Art «hinweis», zwölf Stunden gültig); ohne aktives
-- iPhone nichts. Eine Mitteilung hält nie die Anfrage auf.
create or replace function private.office_anfrage_mitteilung()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_an uuid;
  v_wer text;
  v_titel text;
  v_text text;
  v_dedupe text;
begin
  begin
    if tg_op = 'INSERT' then
      v_an := new.an;
      select nullif(btrim(m.display_name), '') into v_wer from public.office_members m where m.user_id = new.von;
      v_titel := 'Anfrage von ' || coalesce(v_wer, 'jemandem im Büro');
      v_text := new.titel;
      v_dedupe := 'anfrage:' || new.id::text;
    elsif new.status is distinct from old.status and new.status in ('beantwortet', 'erledigt', 'abgelehnt') then
      v_an := new.von;
      select nullif(btrim(m.display_name), '') into v_wer from public.office_members m where m.user_id = new.an;
      v_titel := coalesce(v_wer, 'Jemand im Büro') || case new.status when 'abgelehnt' then ' lehnt ab' when 'erledigt' then ': erledigt' else ' antwortet' end;
      v_text := new.titel || coalesce(': ' || nullif(btrim(new.antwort), ''), '');
      v_dedupe := 'anfrage:' || new.id::text || ':' || new.status;
    else
      return new;
    end if;
    if not exists (select 1 from public.office_push_geraete g where g.user_id = v_an and g.aktiv) then
      return new;
    end if;
    v_titel := left(v_titel, 80);
    v_text := btrim(regexp_replace(v_text, '\s+', ' ', 'g'));
    if length(v_text) > 600 then v_text := left(v_text, 599) || '…'; end if;
    insert into public.office_push_nachrichten (user_id, art, titel, text, quelle_id, dedupe, gueltig_bis)
    values (v_an, 'hinweis', v_titel, v_text, new.id, v_dedupe, now() + interval '12 hours')
    on conflict (dedupe) do nothing;
  exception when others then
    raise warning 'office_anfrage_mitteilung: %', sqlerrm;
  end;
  return new;
end
$$;
revoke all on function private.office_anfrage_mitteilung() from public, anon, authenticated;
create trigger office_anfrage_mitteilung after insert or update on public.office_anfragen
  for each row execute function private.office_anfrage_mitteilung();
