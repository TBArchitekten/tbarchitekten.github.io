-- Pages (früher «Projekt-Hub») · die Datenbank liefert nur, was die Bauherrschaft sehen soll (08.12.2026, Claude;
-- Gari, 08.12.2026, 12:41, zu «Lo que apagas hoy solo se oculta en la página … Para cerrarlo tengo que sustituir una
-- regla de acceso que ya existe en el Hub, y eso necesita tu OK»: «Tienes mi OK»).
-- Gilt für das Supabase-Projekt von Pages (mmrteayudgywutghpdev), nicht für das Office.
-- Bisher lasen alle Mitglieder eines Projekts alles dieses Projekts; die Seite blendete aus, was nicht veröffentlicht
-- oder ausgeschaltet war. Jetzt entscheidet die Datenbank. Bearbeiter (role editor: das Büro) sehen weiter alles; alle
-- anderen (Bauherrschaft, Fachplanung) nur Veröffentlichtes in den eingeschalteten Bereichen:
--   Pläne            documents der Kategorie plaene, document_stands                     → bereiche.plaene
--   Dokumente        übrige documents                                                     → bereiche.dokumente
--   Termine          hub_termine, das Terminplan-Dokument, terminplan_states/_versions    → bereiche.termine
--   Projektverlauf   timeline_events mit ihren Dokumenten und Dateien                     → bereiche.verlauf
-- Bilder nur veröffentlicht. Eine Datei im Speicher nur, wenn ein sichtbarer Eintrag auf sie zeigt (Dokument,
-- Vorschaubild, Bild, Datei des Verlaufs, Titelbild des Projekts); Dateien ohne Eintrag sieht nur das Büro.
-- Ersetzt werden nur die Leseregeln (Policies «members read …»); keine Tabelle, Spalte oder Zeile wird entfernt, die
-- Regeln zum Schreiben bleiben.

-- Darf die angemeldete Person einen Bereich des Projekts sehen? Bearbeiter immer; sonst nur, wenn der Bereich nicht
-- ausgeschaltet ist (fehlt er in bereiche, gilt er als eingeschaltet, wie auf der Seite).
create or replace function private.hub_bereich_sichtbar(p_project_id uuid, p_bereich text)
returns boolean language sql stable security definer set search_path to '' as $$
  select exists (
    select 1 from public.project_members m join public.projects p on p.id = m.project_id
     where m.project_id = p_project_id and m.user_id = auth.uid() and m.entfernt_am is null
       and (m.role = 'editor' or coalesce(p.bereiche -> p_bereich, 'true'::jsonb) <> 'false'::jsonb));
$$;

-- Zu welchem Bereich ein Dokument gehört.
create or replace function private.hub_dokument_bereich(p_category text)
returns text language sql immutable set search_path to '' as $$
  select case p_category when 'plaene' then 'plaene' when 'terminplan' then 'termine' else 'dokumente' end;
$$;

-- Darf die angemeldete Person ein Dokument sehen? Bearbeiter alles; sonst nur Veröffentlichtes im sichtbaren Bereich.
create or replace function private.hub_dokument_sichtbar(p_project_id uuid, p_category text, p_published boolean)
returns boolean language sql stable security definer set search_path to '' as $$
  select private.is_project_editor(p_project_id)
      or (coalesce(p_published, false)
          and private.hub_bereich_sichtbar(p_project_id, private.hub_dokument_bereich(p_category)));
$$;

-- Darf die angemeldete Person eine Datei im Speicher project-hub lesen? Der erste Ordner ist der Kurzname des Projekts.
create or replace function private.hub_datei_sichtbar(p_name text)
returns boolean language sql stable security definer set search_path to '' as $$
  with p as (select pr.id, pr.landing_path from public.projects pr where pr.slug = (storage.foldername(p_name))[1])
  select exists (select 1 from p where private.is_project_editor(p.id))
      or exists (select 1 from p where p.landing_path = p_name and private.is_project_member(p.id))
      or exists (select 1 from public.documents d join p on p.id = d.project_id
                  where (d.file_path = p_name or d.thumbnail_path = p_name)
                    and private.hub_dokument_sichtbar(d.project_id, d.category, d.is_published))
      or exists (select 1 from public.images i join p on p.id = i.project_id
                  where i.file_path = p_name and i.is_published and private.is_project_member(p.id))
      or exists (select 1 from public.timeline_files f join p on p.id = f.project_id
                  where f.storage_path = p_name and private.hub_bereich_sichtbar(p.id, 'verlauf'));
$$;

revoke all on function private.hub_bereich_sichtbar(uuid, text) from public, anon;
revoke all on function private.hub_dokument_bereich(text) from public, anon;
revoke all on function private.hub_dokument_sichtbar(uuid, text, boolean) from public, anon;
revoke all on function private.hub_datei_sichtbar(text) from public, anon;
grant execute on function private.hub_bereich_sichtbar(uuid, text) to authenticated;
grant execute on function private.hub_dokument_bereich(text) to authenticated;
grant execute on function private.hub_dokument_sichtbar(uuid, text, boolean) to authenticated;
grant execute on function private.hub_datei_sichtbar(text) to authenticated;

drop policy if exists "members read documents" on public.documents;
create policy "members read visible documents" on public.documents for select to authenticated
  using (private.hub_dokument_sichtbar(project_id, category, is_published));

drop policy if exists "members read document stands" on public.document_stands;
create policy "members read visible document stands" on public.document_stands for select to authenticated
  using (private.hub_bereich_sichtbar(project_id, 'plaene'));

drop policy if exists "members read hub termine" on public.hub_termine;
create policy "members read visible hub termine" on public.hub_termine for select to authenticated
  using (private.hub_bereich_sichtbar(project_id, 'termine'));

drop policy if exists "members read terminplan" on public.terminplan_states;
create policy "members read visible terminplan" on public.terminplan_states for select to authenticated
  using (private.hub_bereich_sichtbar(project_id, 'termine'));

drop policy if exists "members read terminplan versions" on public.terminplan_versions;
create policy "members read visible terminplan versions" on public.terminplan_versions for select to authenticated
  using (private.hub_bereich_sichtbar(project_id, 'termine'));

drop policy if exists "members read timeline events" on public.timeline_events;
create policy "members read visible timeline events" on public.timeline_events for select to authenticated
  using (private.hub_bereich_sichtbar(project_id, 'verlauf'));

drop policy if exists "members read timeline document links" on public.timeline_event_documents;
create policy "members read visible timeline document links" on public.timeline_event_documents for select to authenticated
  using (exists (select 1 from public.timeline_events e
                  where e.id = timeline_event_documents.event_id and private.hub_bereich_sichtbar(e.project_id, 'verlauf'))
     and exists (select 1 from public.documents d where d.id = timeline_event_documents.document_id));

drop policy if exists "members read timeline files" on public.timeline_files;
create policy "members read visible timeline files" on public.timeline_files for select to authenticated
  using (private.hub_bereich_sichtbar(project_id, 'verlauf'));

drop policy if exists "members read images" on public.images;
create policy "members read published images" on public.images for select to authenticated
  using (private.is_project_editor(project_id) or (is_published and private.is_project_member(project_id)));

drop policy if exists "project members read hub files" on storage.objects;
create policy "project members read visible hub files" on storage.objects for select to authenticated
  using (bucket_id = 'project-hub' and private.hub_datei_sichtbar(name));
