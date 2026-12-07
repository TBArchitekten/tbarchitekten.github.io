-- TBA Office · Assistent in den Listen (07.12.2026, Claude; Gari, 07.12.2026: «Sí, hazlo», ein Assistent statt «KI fragen»).
--
-- office_projektdokument_dialogue_messages   Gespräch mit dem Assistenten einer Liste des Projekts, je Person und Liste.
--                                            Nur die Person selbst liest und schreibt ihr Gespräch, und nur zu einer
--                                            Liste, die sie sehen darf (Projektteam, Projektleitung, Admins); auch
--                                            Admins lesen nicht das Gespräch anderer.
--
-- Was der Assistent vorschlägt, steht wie bisher in office_projektdokument_vorschlaege (blau in der Liste, für das Team);
-- erst «Übernehmen» ändert eine Zeile. Neue Tabelle; nichts Bestehendes wird geändert oder gelöscht.

create table public.office_projektdokument_dialogue_messages (
  id uuid primary key default gen_random_uuid(),
  dokument_id uuid not null references public.office_projektdokumente(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  body text not null check (char_length(body) between 1 and 4000),
  event_kind text not null default 'answer' check (event_kind in ('question','answer','proposal','receipt','warning')),
  event_data jsonb not null default '{}'::jsonb check (jsonb_typeof(event_data) = 'object' and pg_column_size(event_data) <= 16000),
  created_at timestamptz not null default now()
);
create index office_projektdokument_dialogue_lookup_idx
  on public.office_projektdokument_dialogue_messages(dokument_id, user_id, created_at desc);
create index office_projektdokument_dialogue_user_idx on public.office_projektdokument_dialogue_messages(user_id);
comment on table public.office_projektdokument_dialogue_messages is
  'Gespräch einer Person mit dem Assistenten einer Liste des Projekts (Listen, Projektstart); nur sie selbst sieht es.';

alter table public.office_projektdokument_dialogue_messages enable row level security;
revoke all on public.office_projektdokument_dialogue_messages from public, anon, authenticated;
grant select, insert on public.office_projektdokument_dialogue_messages to authenticated;

-- Das Gespräch gehört der Person: nur die eigenen Zeilen, zu einer Liste, die sie sehen darf.
create policy office_projektdokument_dialogue_self_read on public.office_projektdokument_dialogue_messages
  for select to authenticated
  using (user_id = (select auth.uid()) and private.office_projektdokument_zugang_id(dokument_id));
create policy office_projektdokument_dialogue_self_insert on public.office_projektdokument_dialogue_messages
  for insert to authenticated
  with check (user_id = (select auth.uid()) and private.office_projektdokument_zugang_id(dokument_id));
