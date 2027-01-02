-- TBA Office · Notizbuch, «Lesen»: ein Text in mehreren Sprachen, und Texte, die die KI des Office schreibt (02.01.2027, Claude, auf Wunsch von Gari)
--
-- Ein Text hat seine eigene Sprache. Daneben liegen Fassungen in anderen, Absatz für Absatz gleich gezählt: Absatz 14 ist in jeder Sprache derselbe, und eine
-- Markierung aus der spanischen Fassung findet in der deutschen ihren Absatz. Wer einen Text liest, liest auch seine Fassungen; mehr Rechte gibt es dafür nicht.
-- ki steht bei allem, was die KI geschrieben hat: eine Lektüre oder eine Übersetzung. Die Seite sagt es dazu.
-- entsteht: Die KI liest sich gerade ein und schreibt; bis dahin steht in inhalt der Wunsch der Person.
-- Nur Neues. Bestehende Texte sind deutsch und bleiben, wie sie sind.
begin;

alter table public.office_notizbuch_texte
  add column sprache text not null default 'de' check (sprache ~ '^[a-z]{2}$'),
  add column ki boolean not null default false,
  add column entsteht jsonb check (entsteht is null or (jsonb_typeof(entsteht) = 'object' and octet_length(entsteht::text) <= 6000)),
  add column inhalt_md5 text generated always as (md5(inhalt)) stored;
grant insert (sprache, ki, entsteht) on public.office_notizbuch_texte to authenticated;
grant update (sprache, entsteht) on public.office_notizbuch_texte to authenticated;

-- In welcher Sprache jemand markiert hat; leer heißt: in der des Textes.
alter table public.office_notizbuch_marken add column sprache text check (sprache is null or sprache ~ '^[a-z]{2}$');

create table public.office_notizbuch_fassungen (
  text_id uuid not null references public.office_notizbuch_texte(id) on delete cascade,
  sprache text not null check (sprache ~ '^[a-z]{2}$'),
  titel text not null check (char_length(btrim(titel)) between 1 and 300),
  kurz text not null default '' check (char_length(kurz) <= 600),
  warum text not null default '' check (char_length(warum) <= 1000),
  inhalt text not null check (char_length(inhalt) between 1 and 3000000),
  ki boolean not null default true,
  zu text not null default '', -- zu welchem Stand des Textes sie gehört (inhalt_md5); setzt die Datenbank
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (text_id, sprache)
);

create function private.office_notizbuch_fassung_zu() returns trigger
language plpgsql set search_path to '' as $$
declare t record;
begin
  -- Mit den Rechten der Person: Einen Text, den sie nicht liest, gibt es hier nicht, und die Regel unten lehnt ab.
  select sprache, inhalt_md5 into t from public.office_notizbuch_texte where id = new.text_id;
  if t.sprache = new.sprache then raise exception 'fassung_ist_die_eigene_sprache' using errcode = '23514'; end if;
  if tg_op = 'UPDATE' then
    new.text_id := old.text_id; new.sprache := old.sprache; new.created_by := old.created_by; new.created_at := old.created_at;
    if new.inhalt is not distinct from old.inhalt then new.zu := old.zu; else new.zu := coalesce(t.inhalt_md5, ''); end if;
  else
    new.zu := coalesce(t.inhalt_md5, '');
  end if;
  new.updated_at := now();
  return new;
end $$;
revoke all on function private.office_notizbuch_fassung_zu() from public, anon, authenticated;
create trigger office_notizbuch_fassungen_zu before insert or update on public.office_notizbuch_fassungen
  for each row execute function private.office_notizbuch_fassung_zu();

alter table public.office_notizbuch_fassungen enable row level security;
revoke all on public.office_notizbuch_fassungen from public, anon, authenticated, service_role;
grant select, delete on public.office_notizbuch_fassungen to authenticated;
grant insert (text_id, sprache, titel, kurz, warum, inhalt, ki, created_by) on public.office_notizbuch_fassungen to authenticated;
grant update (titel, kurz, warum, inhalt) on public.office_notizbuch_fassungen to authenticated;
-- Die Abfrage auf office_notizbuch_texte läuft mit den Rechten der Person: Was sie dort nicht liest, liest sie auch hier nicht.
create policy office_notizbuch_fassungen_lesen on public.office_notizbuch_fassungen for select to authenticated
  using ((select private.office_is_member()) and exists (select 1 from public.office_notizbuch_texte t where t.id = text_id));
create policy office_notizbuch_fassungen_anlegen on public.office_notizbuch_fassungen for insert to authenticated
  with check ((select private.office_is_member()) and created_by = (select auth.uid())
    and exists (select 1 from public.office_notizbuch_texte t where t.id = text_id and t.entsteht is null));
-- Ändern und entfernen: wer sie angelegt hat, wem der Text gehört oder wer ihn angelegt hat, und im Büro ein Admin.
create policy office_notizbuch_fassungen_aendern on public.office_notizbuch_fassungen for update to authenticated
  using ((select private.office_is_member()) and exists (select 1 from public.office_notizbuch_texte t where t.id = text_id
    and ((select auth.uid()) in (t.eigen, t.created_by, office_notizbuch_fassungen.created_by) or (t.eigen is null and (select private.office_is_admin())))))
  with check ((select private.office_is_member()) and exists (select 1 from public.office_notizbuch_texte t where t.id = text_id));
create policy office_notizbuch_fassungen_entfernen on public.office_notizbuch_fassungen for delete to authenticated
  using ((select private.office_is_member()) and exists (select 1 from public.office_notizbuch_texte t where t.id = text_id
    and ((select auth.uid()) in (t.eigen, t.created_by, office_notizbuch_fassungen.created_by) or (t.eigen is null and (select private.office_is_admin())))));

comment on table public.office_notizbuch_fassungen is 'Notizbuch · Lesen: derselbe Text in einer anderen Sprache, Absatz für Absatz gleich gezählt. Liest, wer den Text liest. ki: von der KI übersetzt oder geschrieben.';
comment on column public.office_notizbuch_texte.entsteht is 'Die KI schreibt diesen Text gerade: {seit, thema, interesse, sprache, fehler?}. Leer, sobald er da ist.';

commit;
