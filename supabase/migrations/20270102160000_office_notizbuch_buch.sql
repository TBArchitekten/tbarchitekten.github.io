-- TBA Office · Notizbuch, das Buch: Bilder, Seiten aus Papier, Skizzen, Links und Gedanken, die sich nach Themen ordnen (02.01.2027, Claude, auf Wunsch von Gari:
-- «una libreta que une todo eso y un asistente que lo organiza y con el que puedo hablar»)
--
-- In office_notizbuch_eintraege liegt schon, was jemand hineinlegt; ein Bild steht dort mit seinem Ort im eigenen Bereich des Speichers (minds-work,
-- <Person>/personal/notizbuch/…, den liest nur sie). Markierungen und eigene Skizzen stehen von selbst im Buch. Neu ist, was die KI dazu beiträgt:
-- was auf einem Bild zu sehen und zu lesen ist (gesehen), und welche Dinge zusammengehören (themen, zuordnung). Was die Person selbst sagt, gilt mehr:
-- Ein Name, den sie gab, bleibt, und was sie aus einem Thema nahm, kommt nicht wieder hinein.
-- Alles gehört der Person allein, auch kein Admin liest es, und der Dienst bekommt keine Rechte. Nur Neues: vier Tabellen und zwei leere Spalten.
begin;

create table public.office_notizbuch_gesehen (
  ding uuid primary key,
  person uuid not null default auth.uid() references auth.users(id) on delete cascade,
  eintrag_id uuid references public.office_notizbuch_eintraege(id) on delete cascade,
  skizze_id uuid references public.office_skizzen(id) on delete cascade,
  was text not null default 'bild' check (was in ('foto', 'seite', 'skizze', 'plan', 'bildschirm', 'bild')),
  titel text not null default '' check (char_length(titel) <= 200),
  beschreibung text not null default '' check (char_length(beschreibung) <= 1500),
  lesetext text not null default '' check (char_length(lesetext) <= 12000),
  worte text not null default '' check (char_length(worte) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint office_notizbuch_gesehen_eines check (num_nonnulls(eintrag_id, skizze_id) = 1 and ding = coalesce(eintrag_id, skizze_id))
);
create index office_notizbuch_gesehen_idx on public.office_notizbuch_gesehen (person);

create table public.office_notizbuch_themen (
  id uuid primary key default gen_random_uuid(),
  person uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  satz text not null default '' check (char_length(satz) <= 400),
  von text not null default 'ich' check (von in ('ich', 'ki')),
  fest boolean not null default false, -- Die Person hat Namen oder Satz selbst gesetzt; die KI ändert ihn nicht mehr
  aufgeloest boolean not null default false, -- Von der KI angelegt und von der Person aufgelöst: Sie legt es nicht wieder an
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index office_notizbuch_themen_idx on public.office_notizbuch_themen (person, updated_at desc);

create table public.office_notizbuch_zuordnung (
  thema_id uuid not null references public.office_notizbuch_themen(id) on delete cascade,
  ding uuid not null,
  person uuid not null default auth.uid() references auth.users(id) on delete cascade,
  eintrag_id uuid references public.office_notizbuch_eintraege(id) on delete cascade,
  marke_id uuid references public.office_notizbuch_marken(id) on delete cascade,
  skizze_id uuid references public.office_skizzen(id) on delete cascade,
  von text not null default 'ich' check (von in ('ich', 'ki')),
  raus boolean not null default false, -- Die Person hat es herausgenommen: Es bleibt draußen
  created_at timestamptz not null default now(),
  primary key (thema_id, ding),
  constraint office_notizbuch_zuordnung_eines check (num_nonnulls(eintrag_id, marke_id, skizze_id) = 1 and ding = coalesce(eintrag_id, marke_id, skizze_id))
);
create index office_notizbuch_zuordnung_idx on public.office_notizbuch_zuordnung (person);

-- Bis wohin geordnet ist, und ob gerade ein Gerät ordnen lässt: Zwei zugleich ergäben jedes Thema doppelt.
create table public.office_notizbuch_ordnung (
  person uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  bis timestamptz not null default '2000-01-01',
  seit timestamptz,
  updated_at timestamptz not null default now()
);

-- Ein Gespräch kann auch um ein Ding im Buch gehen oder um ein Thema; wird das Ding entfernt, bleibt das Gespräch.
alter table public.office_notizbuch_gespraeche add column ding uuid;
alter table public.office_notizbuch_gespraeche add column thema_id uuid references public.office_notizbuch_themen(id) on delete set null;

create trigger office_notizbuch_gesehen_beruehrt before update on public.office_notizbuch_gesehen for each row execute function private.office_notizbuch_beruehrt();
create trigger office_notizbuch_themen_beruehrt before update on public.office_notizbuch_themen for each row execute function private.office_notizbuch_beruehrt();

do $rechte$
declare t text;
begin
  foreach t in array array['office_notizbuch_gesehen', 'office_notizbuch_themen', 'office_notizbuch_zuordnung', 'office_notizbuch_ordnung'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated, service_role', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $rechte$;

-- Die Abfragen auf Einträge, Markierungen und Skizzen laufen mit den Rechten der Person: Zu etwas, das sie nicht sieht, lässt sich nichts ablegen.
create policy office_notizbuch_gesehen_eigen on public.office_notizbuch_gesehen for all to authenticated
  using ((select private.office_is_member()) and person = (select auth.uid()))
  with check ((select private.office_is_member()) and person = (select auth.uid())
    and (eintrag_id is null or exists (select 1 from public.office_notizbuch_eintraege e where e.id = eintrag_id))
    and (skizze_id is null or exists (select 1 from public.office_skizzen s where s.id = skizze_id)));
create policy office_notizbuch_themen_eigen on public.office_notizbuch_themen for all to authenticated
  using ((select private.office_is_member()) and person = (select auth.uid()))
  with check ((select private.office_is_member()) and person = (select auth.uid()));
create policy office_notizbuch_zuordnung_eigen on public.office_notizbuch_zuordnung for all to authenticated
  using ((select private.office_is_member()) and person = (select auth.uid()))
  with check ((select private.office_is_member()) and person = (select auth.uid())
    and exists (select 1 from public.office_notizbuch_themen t where t.id = thema_id)
    and (eintrag_id is null or exists (select 1 from public.office_notizbuch_eintraege e where e.id = eintrag_id))
    and (marke_id is null or exists (select 1 from public.office_notizbuch_marken m where m.id = marke_id and m.person = (select auth.uid())))
    and (skizze_id is null or exists (select 1 from public.office_skizzen s where s.id = skizze_id)));
create policy office_notizbuch_ordnung_eigen on public.office_notizbuch_ordnung for all to authenticated
  using ((select private.office_is_member()) and person = (select auth.uid()))
  with check ((select private.office_is_member()) and person = (select auth.uid()));

comment on table public.office_notizbuch_gesehen is 'Notizbuch · Was die KI auf einem Bild oder einer Skizze gesehen und gelesen hat, zum Wiederfinden und Ordnen. Nur für die Person.';
comment on table public.office_notizbuch_themen is 'Notizbuch · Themen im Buch einer Person; von: wer es angelegt hat. Nur für sie.';
comment on table public.office_notizbuch_zuordnung is 'Notizbuch · Was zu einem Thema gehört: Einträge, Markierungen, Skizzen. raus: von der Person herausgenommen. Nur für sie.';
comment on table public.office_notizbuch_ordnung is 'Notizbuch · Bis wohin das Buch einer Person geordnet ist. Nur für sie.';

commit;
