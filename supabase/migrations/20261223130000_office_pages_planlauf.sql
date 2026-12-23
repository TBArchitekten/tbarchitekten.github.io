-- TBA Office · Planlauf der Fachplanung in Pages (23.12.2026, Claude; Edgar Martínez, 17.12.2026: «Planlauf … en Pages: sí, pero solo a partir de
-- la LPH 3»; 23.12.: «Empieza con todo lo que puedas hacer tú»).
--
-- Die Fachplanung schickt ihre Pläne über Pages statt mit einer E-Mail und sagt dort, ob unser Planstand mit ihrer Planung übereinstimmt. Was sie schickt,
-- wartet im Austausch, bis jemand aus dem Projektteam es ansieht; erst dann kommt es in den Desktop und in die Register, wie bei einer E-Mail.
-- Der Bereich ist je Seite ausdrücklich einzuschalten (office_pages_seiten.bereiche: planlauf).
--
-- Eine Tabelle; geschrieben wird nur über die Funktionen hier: die der Fachplanung ruft allein pages-tuer (Service-Rolle), die des Büros das
-- Projektteam. Die Dateien liegen bis zum Übernehmen unter pages-eingang/<Projekt>/<Beitrag>/; dorthin führt nur eine signierte Adresse der Tür.

create table public.office_pages_beitraege (
  id uuid primary key,
  project_id uuid not null references public.office_projects(id) on delete cascade,
  disziplin text not null check (disziplin ~ '^[A-Z]{2,4}$'),
  art text not null check (art in ('arbeitsstand', 'endstand', 'zwischenstand', 'rueckmeldung')),
  ergebnis text not null default '' check (ergebnis in ('', 'stimmt', 'vorbehalt')),
  stand_id uuid references public.office_pages_staende(id) on delete set null,
  nachricht text not null default '' check (char_length(nachricht) <= 4000),
  von text not null check (char_length(btrim(von)) between 1 and 200),
  mail text not null default '' check (char_length(mail) <= 320),
  -- [{name, groesse, pfad}]; pfad fehlt, sobald die Datei im Desktop liegt oder verworfen ist
  dateien jsonb not null default '[]'::jsonb check (jsonb_typeof(dateien) = 'array' and octet_length(dateien::text) <= 60000),
  status text not null default 'laedt' check (status in ('laedt', 'da', 'uebernommen', 'verworfen')),
  am timestamptz not null default now(),
  eingang_id uuid references public.office_eingaenge(id) on delete set null,
  erledigt_von uuid references auth.users(id) on delete set null,
  erledigt_am timestamptz,
  check ((art = 'rueckmeldung') = (ergebnis <> '')),
  check ((status in ('uebernommen', 'verworfen')) = (erledigt_am is not null))
);
create index office_pages_beitraege_projekt_idx on public.office_pages_beitraege(project_id, am desc);
create index office_pages_beitraege_stand_idx on public.office_pages_beitraege(stand_id) where stand_id is not null;
create index office_pages_beitraege_eingang_idx on public.office_pages_beitraege(eingang_id) where eingang_id is not null;
create index office_pages_beitraege_erledigt_idx on public.office_pages_beitraege(erledigt_von) where erledigt_von is not null;
comment on table public.office_pages_beitraege is
  'Was die Fachplanung über Pages schickt: Beiträge mit Dateien und Rückmeldungen zu einem Planstand. Wartet, bis das Projektteam es im Austausch übernimmt. Geschrieben nur über office_pages_beitrag_*.';
alter table public.office_pages_beitraege enable row level security;
revoke all on public.office_pages_beitraege from public, anon, authenticated;
grant select on public.office_pages_beitraege to authenticated;
create policy office_pages_beitraege_lesen on public.office_pages_beitraege for select to authenticated
  using (status <> 'laedt' and ((select private.office_project_team_has_access(project_id)) or (select private.office_leads_project(project_id))));

-- ---------- Die Fachplanung (nur über pages-tuer) ----------
-- Beginnt einen Beitrag. p_id vergibt die Seite: Reißt die Verbindung beim Hochladen ab, geht es mit demselben weiter.
create function public.office_pages_beitrag_beginnt(p_projekt uuid, p_id uuid, p jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare b public.office_pages_beitraege;
begin
  if p_id is null then raise exception 'eingabe' using errcode = '22023'; end if;
  if not exists (select 1 from public.office_pages_seiten s join public.office_projects q on q.id = s.project_id and q.status = 'aktiv' where s.project_id = p_projekt and s.bereiche -> 'planlauf' = 'true'::jsonb) then
    raise exception 'bereich_aus' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('office_pages_beitraege:' || p_projekt::text, 0));
  select * into b from public.office_pages_beitraege x where x.id = p_id;
  if b.id is not null then
    if b.project_id <> p_projekt or b.mail <> coalesce(p ->> 'mail', '') then raise exception 'eingabe' using errcode = '22023'; end if;
    if b.status <> 'laedt' then return b.status; end if;
    update public.office_pages_beitraege set disziplin = p ->> 'disziplin', art = p ->> 'art', ergebnis = coalesce(p ->> 'ergebnis', ''), stand_id = nullif(p ->> 'stand', '')::uuid,
      nachricht = private.office_pages_text(p ->> 'nachricht'), dateien = p -> 'dateien' where id = p_id;
    return 'laedt';
  end if;
  if (select count(*) from public.office_pages_beitraege x where x.project_id = p_projekt and x.am > now() - interval '1 day') >= 40 then raise exception 'zu_viele' using errcode = '54000'; end if;
  if nullif(p ->> 'stand', '') is not null and not exists (select 1 from public.office_pages_staende s where s.id = (p ->> 'stand')::uuid and s.project_id = p_projekt) then raise exception 'eingabe' using errcode = '22023'; end if;
  insert into public.office_pages_beitraege (id, project_id, disziplin, art, ergebnis, stand_id, nachricht, von, mail, dateien)
  values (p_id, p_projekt, p ->> 'disziplin', p ->> 'art', coalesce(p ->> 'ergebnis', ''), nullif(p ->> 'stand', '')::uuid, private.office_pages_text(p ->> 'nachricht'),
    left(btrim(p ->> 'von'), 200), left(coalesce(p ->> 'mail', ''), 320), p -> 'dateien');
  return 'laedt';
end $$;
revoke all on function public.office_pages_beitrag_beginnt(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.office_pages_beitrag_beginnt(uuid, uuid, jsonb) to service_role;

-- Alles ist oben: Der Beitrag wartet im Austausch, die Projektleitung erfährt es unter «Braucht Sie». p_titel nennt ihn in Worten.
create function public.office_pages_beitrag_da(p_projekt uuid, p_id uuid, p_dateien jsonb, p_titel text) returns text
language plpgsql security definer set search_path = '' as $$
declare b public.office_pages_beitraege; v_n integer := jsonb_array_length(p_dateien);
begin
  select * into b from public.office_pages_beitraege x where x.id = p_id and x.project_id = p_projekt for update;
  if b.id is null then raise exception 'eingabe' using errcode = '22023'; end if;
  if b.status <> 'laedt' then return b.status; end if;
  if v_n = 0 and b.art <> 'rueckmeldung' then raise exception 'eingabe' using errcode = '22023'; end if;
  update public.office_pages_beitraege set status = 'da', am = now(), dateien = p_dateien where id = p_id;
  insert into public.office_projekt_fragen (project_id, schluessel, art, titel, text, warum, gewicht, bezug, quelle, created_by)
  values (p_projekt, 'planlauf:' || p_id::text, 'hinweis', left(p_titel, 160),
    left(concat_ws(' ', case when v_n > 0 then v_n || case when v_n = 1 then ' Datei' else ' Dateien' end || ' von ' || b.von || '.' else 'Von ' || b.von || '.' end, nullif(b.nachricht, '')), 1600),
    'Über Pages gekommen. Im Austausch ansehen und übernehmen; erst dann liegt es im Desktop und steht in den Listen.', 86,
    jsonb_build_object('planlauf', p_id, 'antworten', '[["austausch","Zum Austausch"]]'::jsonb), 'system', null)
  on conflict (project_id, schluessel) do nothing;
  return 'da';
end $$;
revoke all on function public.office_pages_beitrag_da(uuid, uuid, jsonb, text) from public, anon, authenticated;
grant execute on function public.office_pages_beitrag_da(uuid, uuid, jsonb, text) to service_role;

-- Die Dateien sind im Desktop oder verworfen: Ihre Pfade stehen nicht mehr da. Nur die Tür, nachdem sie sie gelöscht hat.
create function public.office_pages_beitrag_geleert(p_id uuid) returns void
language sql security definer set search_path = '' as $$
  update public.office_pages_beitraege b set dateien = (select coalesce(jsonb_agg(x.v - 'pfad' order by x.o), '[]'::jsonb) from jsonb_array_elements(b.dateien) with ordinality as x(v, o))
   where b.id = p_id and b.status in ('uebernommen', 'verworfen')
$$;
revoke all on function public.office_pages_beitrag_geleert(uuid) from public, anon, authenticated;
grant execute on function public.office_pages_beitrag_geleert(uuid) to service_role;

-- ---------- Das Büro (Projektteam) ----------
/* Übernehmen: ein Beitrag in einen Eingang (p_eingang); eine Rückmeldung in die Zeile ihrer Disziplin in der Liste «Eingang» (p_zeile, sonst
   eine neue), mit p_vorbehalt als Text. Eine Rückmeldung mit Dateien bekommt beides. */
create function public.office_pages_beitrag_uebernehmen(p_beitrag uuid, p_eingang uuid default null, p_zeile uuid default null, p_vorbehalt text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare b public.office_pages_beitraege; v_dok uuid; v_daten jsonb; v_n integer; v_wer uuid := (select auth.uid());
begin
  select * into b from public.office_pages_beitraege x where x.id = p_beitrag for update;
  if b.id is null or b.status = 'laedt' or not ((select private.office_project_team_has_access(b.project_id)) or (select private.office_leads_project(b.project_id))) then
    raise exception 'Diesen Beitrag gibt es nicht.' using errcode = '42501';
  end if;
  if b.status <> 'da' then raise exception 'Diesen Beitrag hat inzwischen jemand übernommen.' using errcode = '40001'; end if;
  if p_eingang is not null and not exists (select 1 from public.office_eingaenge e where e.id = p_eingang and e.project_id = b.project_id) then raise exception 'Diesen Eingang gibt es nicht.' using errcode = '22023'; end if;
  if b.art <> 'rueckmeldung' and p_eingang is null then raise exception 'Der Eingang fehlt.' using errcode = '22023'; end if;
  if b.art = 'rueckmeldung' then
    v_daten := jsonb_build_object('rueckmeldung', case b.ergebnis when 'stimmt' then 'stimmt überein' else 'Vorbehalt' end, 'vorbehalt', case b.ergebnis when 'vorbehalt' then left(coalesce(p_vorbehalt, b.nachricht), 4000) else '' end);
    insert into public.office_projektdokumente (project_id, art, owner_id, meta) values (b.project_id, 'eingang', v_wer, '{}'::jsonb) on conflict (project_id, art) do nothing;
    select d.id into v_dok from public.office_projektdokumente d where d.project_id = b.project_id and d.art = 'eingang';
    if p_zeile is null then insert into public.office_projektdokument_zeilen (dokument_id, daten, created_by) values (v_dok, jsonb_build_object('disziplin', b.disziplin) || v_daten, v_wer);
    else
      update public.office_projektdokument_zeilen z set daten = z.daten || v_daten where z.id = p_zeile and z.dokument_id = v_dok;
      get diagnostics v_n = row_count;
      if v_n = 0 then raise exception 'Diese Zeile der Liste «Eingang» gibt es nicht mehr. Bitte die Seite neu laden.' using errcode = '40001'; end if;
    end if;
  end if;
  update public.office_pages_beitraege set status = 'uebernommen', eingang_id = p_eingang, erledigt_von = v_wer, erledigt_am = now() where id = b.id;
  update public.office_projekt_fragen q set status = 'erledigt', antwort_quelle = 'system' where q.project_id = b.project_id and q.schluessel = 'planlauf:' || b.id::text and q.status in ('offen', 'spaeter');
end $$;
revoke all on function public.office_pages_beitrag_uebernehmen(uuid, uuid, uuid, text) from public, anon;
grant execute on function public.office_pages_beitrag_uebernehmen(uuid, uuid, uuid, text) to authenticated;

-- Nicht übernehmen: was noch wartet, oder ein Beitrag, dessen Eingang noch nicht eingetragen ist und verworfen wird.
create function public.office_pages_beitrag_verwerfen(p_beitrag uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare b public.office_pages_beitraege;
begin
  select * into b from public.office_pages_beitraege x where x.id = p_beitrag for update;
  if b.id is null or b.status = 'laedt' or not ((select private.office_project_team_has_access(b.project_id)) or (select private.office_leads_project(b.project_id))) then
    raise exception 'Diesen Beitrag gibt es nicht.' using errcode = '42501';
  end if;
  if b.status <> 'da' and (b.status <> 'uebernommen' or b.art = 'rueckmeldung' or exists (select 1 from public.office_eingaenge e where e.id = b.eingang_id and e.status = 'eingegangen')) then
    raise exception 'Diesen Beitrag hat inzwischen jemand übernommen.' using errcode = '40001';
  end if;
  update public.office_pages_beitraege set status = 'verworfen', erledigt_von = (select auth.uid()), erledigt_am = now() where id = b.id;
  update public.office_projekt_fragen q set status = 'erledigt', antwort_quelle = 'system' where q.project_id = b.project_id and q.schluessel = 'planlauf:' || b.id::text and q.status in ('offen', 'spaeter');
end $$;
revoke all on function public.office_pages_beitrag_verwerfen(uuid) from public, anon;
grant execute on function public.office_pages_beitrag_verwerfen(uuid) to authenticated;
