-- TBA Office · Fragen in Pages, in beide Richtungen (23.12.2026, Claude; Edgar Martínez, 23.12., 07:19: «Concuerdo con lo que tú propones
-- así que hazlo así»).
--
-- «Frage an das Büro»: Die Bauherrschaft stellt in Pages eine kurze Frage. Sie kommt als offene Klärung in die Klärungsliste und in «Braucht
-- Sie» der Projektleitung; die Antwort sieht die Bauherrschaft, wenn das Büro sie in Pages zeigt. «Fragen an Sie»: Eine Klärung, die an der
-- Bauherrschaft hängt, stellt das Büro ihr in Pages; ihre Antwort steht danach bei der Klärung. «Gelöst» setzt immer das Büro. Der Bereich ist
-- je Seite ausdrücklich einzuschalten (office_pages_seiten.bereiche: fragen).
--
-- Eine Tabelle; geschrieben wird nur über die Funktionen hier: die der Bauherrschaft ruft allein pages-tuer (Service-Rolle), die des Büros die
-- Projektleitung. Lesen dürfen Projektteam und Projektleitung.

create table public.office_pages_fragen (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.office_projects(id) on delete cascade,
  an text not null check (an in ('buero', 'bauherr')),
  frage text not null check (char_length(btrim(frage)) between 3 and 2000),
  von text not null check (char_length(btrim(von)) between 1 and 200),
  von_id uuid references auth.users(id) on delete set null,
  am timestamptz not null default now(),
  bis date,
  zeile_id uuid references public.office_projektdokument_zeilen(id) on delete set null,
  antwort text check (antwort is null or char_length(btrim(antwort)) between 1 and 4000),
  antwort_von text check (antwort_von is null or char_length(btrim(antwort_von)) between 1 and 200),
  antwort_von_id uuid references auth.users(id) on delete set null,
  antwort_am timestamptz,
  zurueck_am timestamptz,
  check ((antwort is null) = (antwort_am is null) and (antwort is null) = (antwort_von is null))
);
create index office_pages_fragen_projekt_idx on public.office_pages_fragen(project_id, am desc);
create index office_pages_fragen_zeile_idx on public.office_pages_fragen(zeile_id) where zeile_id is not null;
create index office_pages_fragen_von_idx on public.office_pages_fragen(von_id) where von_id is not null;
create index office_pages_fragen_antwort_von_idx on public.office_pages_fragen(antwort_von_id) where antwort_von_id is not null;
comment on table public.office_pages_fragen is
  'Fragen in Pages: der Bauherrschaft an das Büro (an = buero) und des Büros an die Bauherrschaft (an = bauherr), je mit ihrer Klärung und ihrer Antwort. Geschrieben nur über office_pages_*.';
alter table public.office_pages_fragen enable row level security;
revoke all on public.office_pages_fragen from public, anon, authenticated;
grant select on public.office_pages_fragen to authenticated;
create policy office_pages_fragen_lesen on public.office_pages_fragen for select to authenticated
  using ((select private.office_project_team_has_access(project_id)) or (select private.office_leads_project(project_id)));

-- Eine neue Zeile in der Klärungsliste des Projekts; fehlt die Liste, entsteht sie. Kommt die Frage aus Pages, ist niemand aus dem Büro
-- angemeldet: Die Zeile gehört dann der Projektleitung, und der Verlauf nennt niemanden.
create function private.office_pages_klaerung(p_projekt uuid, p_daten jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_wer uuid; v_dok uuid; v_runde text; v_id uuid;
begin
  select coalesce((select auth.uid()), p.projektleiter_id, (select m.user_id from public.office_members m where m.is_active and m.role = 'admin' order by m.user_id limit 1))
    into v_wer from public.office_projects p where p.id = p_projekt;
  insert into public.office_projektdokumente (project_id, art, owner_id, meta) values (p_projekt, 'klaerungsliste', v_wer, '{"runde":"01"}'::jsonb) on conflict (project_id, art) do nothing;
  select d.id, coalesce(nullif(d.meta ->> 'runde', ''), '01') into v_dok, v_runde from public.office_projektdokumente d where d.project_id = p_projekt and d.art = 'klaerungsliste';
  insert into public.office_projektdokument_zeilen (dokument_id, daten, created_by)
  values (v_dok, jsonb_build_object('runde', v_runde, 'erfasst_am', to_char(now() at time zone 'Europe/Berlin', 'YYYY-MM-DD'), 'disziplinen', '[]'::jsonb, 'ort', '', 'plan', '', 'sachverhalt', '',
    'loesung', '', 'verantwortlich', '', 'frist', '', 'status', 'offen', 'ag', 'nein', 'folgen', '', 'erledigt_am', '', 'protokoll', '') || p_daten, v_wer) returning id into v_id;
  return v_id;
end $$;
revoke all on function private.office_pages_klaerung(uuid, jsonb) from public, anon, authenticated;

-- Unter «Braucht Sie»; die Mitteilung an die Projektleitung (oder, ohne sie, an die Büroleitung) schickt der Auslöser der Tabelle.
create function private.office_pages_braucht_sie(p_frage public.office_pages_fragen, p_titel text, p_text text, p_warum text, p_bezug jsonb) returns void
language sql security definer set search_path = '' as $$
  insert into public.office_projekt_fragen as f (project_id, schluessel, art, titel, text, warum, gewicht, bezug, quelle, created_by)
  values (p_frage.project_id, 'bauherr:' || p_frage.id::text, 'frage', p_titel, left(p_text, 1600), left(p_warum, 800), 88, p_bezug, 'system', null)
  on conflict (project_id, schluessel) do update set titel = excluded.titel, text = excluded.text, warum = excluded.warum, bezug = excluded.bezug,
    status = 'offen', antwort = null, antwort_quelle = null, beantwortet_am = null, spaeter_bis = null, updated_at = now()
$$;
revoke all on function private.office_pages_braucht_sie(public.office_pages_fragen, text, text, text, jsonb) from public, anon, authenticated;

create function private.office_pages_text(p_text text) returns text
language sql immutable set search_path = '' as $$
  select btrim(regexp_replace(regexp_replace(coalesce(p_text, ''), '[\x01-\x08\x0b\x0c\x0e-\x1f\x7f]', '', 'g'), '\n{3,}', E'\n\n', 'g'))
$$;
revoke all on function private.office_pages_text(text) from public, anon, authenticated;

-- ---------- Die Bauherrschaft (nur über pages-tuer) ----------
-- p_kennung vergibt die Seite: Kommt dieselbe Frage nach einem Abriss noch einmal, entsteht sie nicht doppelt.
create function public.office_pages_bauherr_fragt(p_projekt uuid, p_kennung uuid, p_frage text, p_wer text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_frage text := private.office_pages_text(p_frage); v_wer text := left(coalesce(nullif(btrim(p_wer), ''), 'Bauherrschaft'), 200); f public.office_pages_fragen;
begin
  if p_kennung is null or char_length(v_frage) not between 3 and 2000 then raise exception 'frage_laenge' using errcode = '22023'; end if;
  if not exists (select 1 from public.office_pages_seiten s join public.office_projects p on p.id = s.project_id and p.status = 'aktiv' where s.project_id = p_projekt and s.bereiche -> 'fragen' = 'true'::jsonb) then
    raise exception 'bereich_aus' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('office_pages_fragen:' || p_projekt::text, 0));
  if exists (select 1 from public.office_pages_fragen q where q.id = p_kennung) then return jsonb_build_object('ok', true, 'schon', true); end if;
  if (select count(*) from public.office_pages_fragen q where q.project_id = p_projekt and q.an = 'buero' and q.am > now() - interval '1 day') >= 20 then raise exception 'zu_viele' using errcode = '54000'; end if;
  insert into public.office_pages_fragen (id, project_id, an, frage, von, zeile_id)
  values (p_kennung, p_projekt, 'buero', v_frage, v_wer, private.office_pages_klaerung(p_projekt, jsonb_build_object('sachverhalt', v_frage, 'verantwortlich', 'ARCH', 'disziplinen', '["AG"]'::jsonb,
    'fundstelle', 'Frage der Bauherrschaft in Pages, ' || to_char(now() at time zone 'Europe/Berlin', 'DD.MM.YYYY')))) returning * into f;
  perform private.office_pages_braucht_sie(f, 'Frage der Bauherrschaft', v_frage, 'Gestellt in Pages von ' || v_wer || '. Die Antwort sieht die Bauherrschaft dort.',
    jsonb_build_object('pages', 'fragen', 'frage', f.id, 'antworten', '[["pages","Antworten"]]'::jsonb));
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.office_pages_bauherr_fragt(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.office_pages_bauherr_fragt(uuid, uuid, text, text) to service_role;

create function public.office_pages_bauherr_antwortet(p_projekt uuid, p_frage uuid, p_antwort text, p_wer text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_antwort text := private.office_pages_text(p_antwort); v_wer text := left(coalesce(nullif(btrim(p_wer), ''), 'Bauherrschaft'), 200); f public.office_pages_fragen; v_nr integer;
begin
  if char_length(v_antwort) not between 1 and 4000 then raise exception 'antwort_laenge' using errcode = '22023'; end if;
  if not exists (select 1 from public.office_pages_seiten s join public.office_projects p on p.id = s.project_id and p.status = 'aktiv' where s.project_id = p_projekt and s.bereiche -> 'fragen' = 'true'::jsonb) then
    raise exception 'bereich_aus' using errcode = '42501';
  end if;
  select * into f from public.office_pages_fragen q where q.id = p_frage and q.project_id = p_projekt and q.an = 'bauherr' and q.zurueck_am is null for update;
  if f.id is null then raise exception 'frage_fehlt' using errcode = 'P0002'; end if;
  if f.antwort is not null then
    if f.antwort = v_antwort then return jsonb_build_object('ok', true, 'schon', true); end if;
    raise exception 'schon_beantwortet' using errcode = '55000';
  end if;
  update public.office_pages_fragen set antwort = v_antwort, antwort_von = v_wer, antwort_am = now() where id = f.id returning * into f;
  select z.nr into v_nr from public.office_projektdokument_zeilen z where z.id = f.zeile_id;
  perform private.office_pages_braucht_sie(f, 'Antwort der Bauherrschaft', '«' || left(f.frage, 600) || '» ' || v_antwort, 'Geantwortet in Pages von ' || v_wer || '. «Gelöst» setzt das Büro.',
    jsonb_build_object('pages', 'fragen', 'frage', f.id, 'liste', 'klaerungsliste', 'zeile', f.zeile_id, 'antworten', case when f.zeile_id is null then '[["gelesen","Gelesen"]]'::jsonb else '[["oeffnen","In der Klärungsliste öffnen"],["gelesen","Gelesen"]]'::jsonb end));
  perform private.office_ereignis(f.project_id, 'liste', 'geaendert', 'Klärungsliste' || coalesce(' Nr ' || v_nr, ''),
    jsonb_build_object('zeile', left(f.frage, 160), 'bauherr_antwort', jsonb_build_object('alt', null, 'neu', left(v_antwort, 600)), 'ueber', 'Pages'), 'person', f.zeile_id::text);
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.office_pages_bauherr_antwortet(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.office_pages_bauherr_antwortet(uuid, uuid, text, text) to service_role;

-- ---------- Das Büro (Projektleitung) ----------
/* p: [{zeile: Klärung | null, frage: so, wie die Bauherrschaft sie liest, bis: Tag | null}] → wie viele gestellt sind. Ohne Klärung entsteht eine
   («verantwortlich: AG»). Eine Klärung, zu der schon eine Frage offen ist, wird nicht noch einmal gestellt. */
create function public.office_pages_frage_stellen(p_projekt uuid, p jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare x jsonb; v_frage text; v_bis date; v_zeile uuid; v_wer text; v_n integer := 0;
begin
  if not (select private.office_leads_project(p_projekt)) then raise exception 'Fragen an die Bauherrschaft stellt die Projektleitung.' using errcode = '42501'; end if;
  if not exists (select 1 from public.office_pages_seiten s where s.project_id = p_projekt) then raise exception 'Dieses Projekt hat noch keine Seite in Pages.' using errcode = '22023'; end if;
  if jsonb_typeof(p) is distinct from 'array' or jsonb_array_length(p) not between 1 and 60 then raise exception 'Keine Frage.' using errcode = '22023'; end if;
  select left(m.display_name, 200) into v_wer from public.office_members m where m.user_id = (select auth.uid());
  for x in select value from jsonb_array_elements(p) loop
    v_frage := private.office_pages_text(x ->> 'frage'); v_bis := nullif(x ->> 'bis', '')::date; v_zeile := nullif(x ->> 'zeile', '')::uuid;
    if char_length(v_frage) not between 3 and 2000 then raise exception 'Die Frage fehlt oder ist zu lang.' using errcode = '22023'; end if;
    if v_zeile is null then
      v_zeile := private.office_pages_klaerung(p_projekt, jsonb_build_object('sachverhalt', v_frage, 'verantwortlich', 'AG', 'frist', coalesce(v_bis::text, '')));
    elsif not exists (select 1 from public.office_projektdokument_zeilen z join public.office_projektdokumente d on d.id = z.dokument_id where z.id = v_zeile and d.project_id = p_projekt and d.art = 'klaerungsliste' for update of z) then
      raise exception 'Diese Klärung gibt es nicht mehr.' using errcode = 'P0002';
    end if;
    continue when exists (select 1 from public.office_pages_fragen q where q.zeile_id = v_zeile and q.an = 'bauherr' and q.antwort is null and q.zurueck_am is null);
    insert into public.office_pages_fragen (project_id, an, frage, von, von_id, bis, zeile_id) values (p_projekt, 'bauherr', v_frage, coalesce(nullif(btrim(v_wer), ''), 'Büro'), (select auth.uid()), v_bis, v_zeile);
    v_n := v_n + 1;
  end loop;
  return v_n;
end $$;
revoke all on function public.office_pages_frage_stellen(uuid, jsonb) from public, anon;
grant execute on function public.office_pages_frage_stellen(uuid, jsonb) to authenticated;

-- Die Antwort auf eine Frage der Bauherrschaft: Sie sieht sie sofort in Pages. p_geloest: Die Klärung ist damit erledigt.
create function public.office_pages_frage_beantworten(p_frage uuid, p_antwort text, p_geloest boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare f public.office_pages_fragen; v_antwort text := private.office_pages_text(p_antwort); v_wer text; v_heute text := to_char(now() at time zone 'Europe/Berlin', 'YYYY-MM-DD');
begin
  select * into f from public.office_pages_fragen q where q.id = p_frage for update;
  if f.id is null or not (select private.office_leads_project(f.project_id)) then raise exception 'Der Bauherrschaft antwortet die Projektleitung.' using errcode = '42501'; end if;
  if f.an <> 'buero' then raise exception 'Diese Frage geht an die Bauherrschaft.' using errcode = '22023'; end if;
  if char_length(v_antwort) not between 1 and 4000 then raise exception 'Die Antwort fehlt oder ist zu lang.' using errcode = '22023'; end if;
  select left(m.display_name, 200) into v_wer from public.office_members m where m.user_id = (select auth.uid());
  update public.office_pages_fragen set antwort = v_antwort, antwort_von = coalesce(nullif(btrim(v_wer), ''), 'Büro'), antwort_von_id = (select auth.uid()), antwort_am = now() where id = f.id;
  if coalesce(p_geloest, false) and f.zeile_id is not null then
    update public.office_projektdokument_zeilen z set daten = z.daten || jsonb_build_object('status', 'gelöst', 'erledigt_am', coalesce(nullif(z.daten ->> 'erledigt_am', ''), v_heute),
      'loesung', coalesce(nullif(btrim(z.daten ->> 'loesung'), ''), v_antwort)) where z.id = f.zeile_id and coalesce(z.daten ->> 'status', '') not in ('gelöst', 'entfällt');
  end if;
  update public.office_projekt_fragen q set status = 'beantwortet', antwort = v_antwort, antwort_quelle = 'person', beantwortet_von = (select auth.uid()), beantwortet_am = now()
   where q.project_id = f.project_id and q.schluessel = 'bauherr:' || f.id::text and q.status in ('offen', 'spaeter');
end $$;
revoke all on function public.office_pages_frage_beantworten(uuid, text, boolean) from public, anon;
grant execute on function public.office_pages_frage_beantworten(uuid, text, boolean) to authenticated;

-- Eine Frage an die Bauherrschaft zurücknehmen, solange sie nicht beantwortet ist. Die Klärung bleibt.
create function public.office_pages_frage_zurueck(p_frage uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare f public.office_pages_fragen;
begin
  select * into f from public.office_pages_fragen q where q.id = p_frage for update;
  if f.id is null or not (select private.office_leads_project(f.project_id)) then raise exception 'Fragen an die Bauherrschaft nimmt die Projektleitung zurück.' using errcode = '42501'; end if;
  if f.an <> 'bauherr' or f.antwort is not null then raise exception 'Diese Frage ist schon beantwortet.' using errcode = '22023'; end if;
  update public.office_pages_fragen set zurueck_am = now() where id = f.id and zurueck_am is null;
end $$;
revoke all on function public.office_pages_frage_zurueck(uuid) from public, anon;
grant execute on function public.office_pages_frage_zurueck(uuid) to authenticated;
