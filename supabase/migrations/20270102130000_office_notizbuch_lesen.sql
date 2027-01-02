-- TBA Office · Notizbuch, «Lesen» (02.01.2027, Claude, auf Wunsch von Gari: lesen, markieren, kommentieren und mit einer eigenen Assistentin darüber sprechen)
--
-- Die Texte gehören dem Büro: Jede und jeder liest sie, wer einen Text anlegt, pflegt ihn. Ein Text kann auch nur der Person gehören, die ihn mitbringt (eigen).
-- Alles Übrige gehört der Person: Markierungen und Kommentare, wie weit sie ist, ihre Gedanken und ihre Gespräche mit Sofia. Das liest niemand sonst, auch kein
-- Admin und auch nicht der Dienst; er bekommt auf diese Tabellen keine Rechte. Zeigen kann jede Person eine Markierung selbst (geteilt), und nur in einem Text des Büros.
-- Gespeichert wird sofort in der Datenbank, nicht im Browser: Was am Telefon markiert ist, steht gleich darauf am Rechner (Realtime).
-- Nur Neues, keine bestehende Zeile wird berührt.
begin;

-- ---------- Die Texte ----------
create table public.office_notizbuch_texte (
  id uuid primary key default gen_random_uuid(),
  eigen uuid references auth.users(id) on delete cascade,
  titel text not null check (char_length(btrim(titel)) between 1 and 300),
  autor text not null default '' check (char_length(autor) <= 200),
  jahr text not null default '' check (char_length(jahr) <= 40),
  art text not null default 'eigen' check (art in ('original', 'einfuehrung', 'eigen')),
  kurz text not null default '' check (char_length(kurz) <= 600),
  warum text not null default '' check (char_length(warum) <= 1000),
  inhalt text not null check (char_length(inhalt) between 1 and 3000000),
  woerter integer generated always as (coalesce(array_length(regexp_split_to_array(btrim(inhalt), '\s+'), 1), 0)) stored,
  quelle text not null default '' check (char_length(quelle) <= 1000),
  quelle_url text check (quelle_url is null or (quelle_url ~ '^https?://[^\s]+$' and char_length(quelle_url) <= 2000)),
  archiviert boolean not null default false,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
create index office_notizbuch_texte_idx on public.office_notizbuch_texte (archiviert, created_at desc);

-- Ein eigener Text lässt sich dem Büro geben; zurück führt kein Weg, denn andere haben darin schon gelesen und markiert.
create function private.office_notizbuch_text_ort() returns trigger
language plpgsql set search_path to '' as $$
begin
  if new.eigen is distinct from old.eigen and new.eigen is not null then
    raise exception 'text_bleibt_im_buero' using errcode = '23514';
  end if;
  return new;
end $$;
revoke all on function private.office_notizbuch_text_ort() from public, anon, authenticated;
create trigger office_notizbuch_texte_1_ort before update on public.office_notizbuch_texte
  for each row execute function private.office_notizbuch_text_ort();
create trigger office_notizbuch_texte_2_beruehrt before update on public.office_notizbuch_texte
  for each row execute function private.office_zeile_beruehrt();

-- ---------- Was der Person gehört ----------
create table public.office_notizbuch_marken (
  id uuid primary key,
  person uuid not null default auth.uid() references auth.users(id) on delete cascade,
  text_id uuid not null references public.office_notizbuch_texte(id) on delete cascade,
  stellen jsonb not null check (case when jsonb_typeof(stellen) = 'array' then jsonb_array_length(stellen) between 1 and 80 and octet_length(stellen::text) <= 8000 else false end),
  zitat text not null check (char_length(zitat) between 1 and 20000),
  kommentar text not null default '' check (char_length(kommentar) <= 12000),
  geteilt boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index office_notizbuch_marken_person_idx on public.office_notizbuch_marken (person, created_at desc);
create index office_notizbuch_marken_text_idx on public.office_notizbuch_marken (text_id) where geteilt;

create table public.office_notizbuch_stand (
  person uuid not null default auth.uid() references auth.users(id) on delete cascade,
  text_id uuid not null references public.office_notizbuch_texte(id) on delete cascade,
  absatz integer not null default 0 check (absatz between 0 and 1000000),
  anteil real not null default 0 check (anteil between 0 and 1),
  spaeter boolean not null default false,
  gelesen_am timestamptz,
  zuletzt_am timestamptz,
  updated_at timestamptz not null default now(),
  primary key (person, text_id)
);

-- Das Buch: was die Person hineinlegt. Ihre Markierungen stehen dort von selbst, nach ihrem Tag; hier liegt nur, was von anderswo kommt.
create table public.office_notizbuch_eintraege (
  id uuid primary key,
  person uuid not null default auth.uid() references auth.users(id) on delete cascade,
  art text not null check (art in ('text', 'bild', 'skizze', 'link', 'sprache')),
  inhalt text not null default '' check (char_length(inhalt) <= 40000),
  daten jsonb not null default '{}'::jsonb check (jsonb_typeof(daten) = 'object' and octet_length(daten::text) <= 20000),
  am timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint office_notizbuch_eintraege_nicht_leer check (art <> 'text' or char_length(btrim(inhalt)) > 0)
);
create index office_notizbuch_eintraege_idx on public.office_notizbuch_eintraege (person, am desc);

create table public.office_notizbuch_gespraeche (
  id uuid primary key,
  person uuid not null default auth.uid() references auth.users(id) on delete cascade,
  text_id uuid references public.office_notizbuch_texte(id) on delete set null,
  titel text not null default '' check (char_length(titel) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index office_notizbuch_gespraeche_idx on public.office_notizbuch_gespraeche (person, updated_at desc);

-- kennung vergibt das Gerät: Reißt die Verbindung ab, kommt dieselbe Frage nicht zweimal an.
create table public.office_notizbuch_nachrichten (
  nr bigint generated always as identity primary key,
  gespraech_id uuid not null references public.office_notizbuch_gespraeche(id) on delete cascade,
  person uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kennung uuid not null,
  wer text not null check (wer in ('ich', 'sofia')),
  inhalt text not null check (char_length(inhalt) between 1 and 60000),
  dazu jsonb check (dazu is null or (jsonb_typeof(dazu) = 'object' and octet_length(dazu::text) <= 30000)), -- die Stelle, um die es geht, oder die Quellen einer Antwort
  created_at timestamptz not null default now(),
  constraint office_notizbuch_nachrichten_einmal unique (gespraech_id, kennung, wer)
);
create index office_notizbuch_nachrichten_idx on public.office_notizbuch_nachrichten (gespraech_id, nr);

create function private.office_notizbuch_beruehrt() returns trigger
language plpgsql set search_path to '' as $$
begin
  new.person := old.person; new.created_at := old.created_at; new.updated_at := now();
  return new;
end $$;
revoke all on function private.office_notizbuch_beruehrt() from public, anon, authenticated;
create trigger office_notizbuch_marken_beruehrt before update on public.office_notizbuch_marken for each row execute function private.office_notizbuch_beruehrt();
create trigger office_notizbuch_eintraege_beruehrt before update on public.office_notizbuch_eintraege for each row execute function private.office_notizbuch_beruehrt();
create trigger office_notizbuch_gespraeche_beruehrt before update on public.office_notizbuch_gespraeche for each row execute function private.office_notizbuch_beruehrt();

-- Wer weiterspricht, holt das Gespräch nach vorn.
create function private.office_notizbuch_gesprochen() returns trigger
language plpgsql set search_path to '' as $$
begin
  update public.office_notizbuch_gespraeche set updated_at = now() where id = new.gespraech_id;
  return null;
end $$;
revoke all on function private.office_notizbuch_gesprochen() from public, anon, authenticated;
create trigger office_notizbuch_nachrichten_gesprochen after insert on public.office_notizbuch_nachrichten for each row execute function private.office_notizbuch_gesprochen();

-- ---------- Wer was sieht ----------
alter table public.office_notizbuch_texte enable row level security;
revoke all on public.office_notizbuch_texte from public, anon, authenticated, service_role;
grant select, delete on public.office_notizbuch_texte to authenticated;
grant insert (id, eigen, titel, autor, jahr, art, kurz, warum, inhalt, quelle, quelle_url, created_by) on public.office_notizbuch_texte to authenticated;
grant update (eigen, titel, autor, jahr, art, kurz, warum, inhalt, quelle, quelle_url, archiviert) on public.office_notizbuch_texte to authenticated;
grant select on public.office_notizbuch_texte to service_role;
create policy office_notizbuch_texte_lesen on public.office_notizbuch_texte for select to authenticated
  using ((select private.office_is_member()) and (eigen is null or eigen = (select auth.uid())));
create policy office_notizbuch_texte_anlegen on public.office_notizbuch_texte for insert to authenticated
  with check ((select private.office_is_member()) and created_by = (select auth.uid()) and (eigen is null or eigen = (select auth.uid())));
create policy office_notizbuch_texte_aendern on public.office_notizbuch_texte for update to authenticated
  using ((select private.office_is_member()) and (eigen = (select auth.uid()) or (eigen is null and (created_by = (select auth.uid()) or (select private.office_is_admin())))))
  with check ((select private.office_is_member()) and (eigen = (select auth.uid()) or (eigen is null and (created_by = (select auth.uid()) or (select private.office_is_admin())))));
-- Ganz entfernen lässt sich nur ein eigener Text; einer des Büros kommt ins Archiv, sonst verschwänden die Markierungen der anderen mit.
create policy office_notizbuch_texte_entfernen on public.office_notizbuch_texte for delete to authenticated
  using ((select private.office_is_member()) and eigen = (select auth.uid()));

do $rechte$
declare t text;
begin
  foreach t in array array['office_notizbuch_marken', 'office_notizbuch_stand', 'office_notizbuch_eintraege', 'office_notizbuch_gespraeche', 'office_notizbuch_nachrichten'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated, service_role', t);
  end loop;
end $rechte$;

grant select, insert, update, delete on public.office_notizbuch_marken to authenticated;
create policy office_notizbuch_marken_lesen on public.office_notizbuch_marken for select to authenticated
  using ((select private.office_is_member()) and (person = (select auth.uid())
    or (geteilt and exists (select 1 from public.office_notizbuch_texte t where t.id = text_id and t.eigen is null))));
create policy office_notizbuch_marken_anlegen on public.office_notizbuch_marken for insert to authenticated
  with check ((select private.office_is_member()) and person = (select auth.uid()) and exists (select 1 from public.office_notizbuch_texte t where t.id = text_id));
create policy office_notizbuch_marken_aendern on public.office_notizbuch_marken for update to authenticated
  using ((select private.office_is_member()) and person = (select auth.uid()))
  with check (person = (select auth.uid()) and exists (select 1 from public.office_notizbuch_texte t where t.id = text_id));
create policy office_notizbuch_marken_entfernen on public.office_notizbuch_marken for delete to authenticated
  using ((select private.office_is_member()) and person = (select auth.uid()));

grant select, insert, update, delete on public.office_notizbuch_stand to authenticated;
create policy office_notizbuch_stand_eigen on public.office_notizbuch_stand for all to authenticated
  using ((select private.office_is_member()) and person = (select auth.uid()))
  with check ((select private.office_is_member()) and person = (select auth.uid()) and exists (select 1 from public.office_notizbuch_texte t where t.id = text_id));

grant select, insert, update, delete on public.office_notizbuch_eintraege to authenticated;
create policy office_notizbuch_eintraege_eigen on public.office_notizbuch_eintraege for all to authenticated
  using ((select private.office_is_member()) and person = (select auth.uid())) with check ((select private.office_is_member()) and person = (select auth.uid()));

grant select, insert, update, delete on public.office_notizbuch_gespraeche to authenticated;
create policy office_notizbuch_gespraeche_eigen on public.office_notizbuch_gespraeche for all to authenticated
  using ((select private.office_is_member()) and person = (select auth.uid())) with check ((select private.office_is_member()) and person = (select auth.uid()));

-- Gesagtes wird nicht geändert; es geht mit dem Gespräch.
grant select, insert on public.office_notizbuch_nachrichten to authenticated;
create policy office_notizbuch_nachrichten_lesen on public.office_notizbuch_nachrichten for select to authenticated
  using ((select private.office_is_member()) and person = (select auth.uid()));
create policy office_notizbuch_nachrichten_anlegen on public.office_notizbuch_nachrichten for insert to authenticated
  with check ((select private.office_is_member()) and person = (select auth.uid())
    and exists (select 1 from public.office_notizbuch_gespraeche g where g.id = gespraech_id and g.person = (select auth.uid())));

-- ---------- Auf jedem Gerät gleich ----------
create policy office_app_nur_konnektor on public.office_notizbuch_marken as restrictive for select to authenticated
  using ((select private.office_app_erlaubt()));
create policy office_app_nur_konnektor on public.office_notizbuch_eintraege as restrictive for select to authenticated
  using ((select private.office_app_erlaubt()));
do $realtime$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.office_notizbuch_marken;
    alter publication supabase_realtime add table public.office_notizbuch_eintraege;
  end if;
end $realtime$;

comment on table public.office_notizbuch_texte is 'Notizbuch · Lesen: Texte des Büros (eigen ist leer) oder einer Person. inhalt ist einfacher Text mit Überschriften, Zitaten und Kursivem (notizbuch-kern.js).';
comment on table public.office_notizbuch_marken is 'Notizbuch · Markierungen und Kommentare einer Person in einem Text; geteilt: Sie zeigt sie dem Büro. Sonst liest sie niemand.';
comment on table public.office_notizbuch_stand is 'Notizbuch · Wie weit eine Person in einem Text ist. Nur für sie, nie eine Auswertung.';
comment on table public.office_notizbuch_eintraege is 'Notizbuch · Was eine Person in ihr Buch legt (Gedanken; später Bilder, Skizzen, Links). Nur für sie.';
comment on table public.office_notizbuch_gespraeche is 'Notizbuch · Gespräche einer Person mit Sofia. Nur für sie.';
comment on table public.office_notizbuch_nachrichten is 'Notizbuch · Was darin gesagt wurde. Nur für sie.';

commit;
