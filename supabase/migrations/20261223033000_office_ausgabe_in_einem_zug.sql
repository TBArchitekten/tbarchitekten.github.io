-- TBA Office · Ausgeben wirklich in einem Zug (23.12.2026, Claude; Durchsicht vom 22.12.2026).
--
-- Bisher schrieb die Seite den fertig gerechneten Inhalt zuerst in den Entwurf und rief danach office_ausgabe_ausgeben. Riss die
-- Verbindung genau dazwischen für länger ab, lag beim nächsten Öffnen ein Entwurf ohne gelesene Planköpfe da, und die Ausgabe
-- daraus bekam falsche Namen und neue Zeilen in der Planliste. Jetzt kommt der Inhalt mit dem Aufruf und steht erst dann in der
-- Zeile, wenn auch alles andere geschrieben ist. Eine Seite, die noch alt im Speicher liegt, arbeitet weiter wie bisher.
-- Dazu: Ist eine Datei der Ausgabe inzwischen aus dem Desktop gelöscht, geht sie nicht hinaus, sondern die Funktion sagt es.
-- Sonst ist die Funktion dieselbe wie in 20261222235500; keine Daten ändern sich.

/* p: {datum, ausgabe:{…Felder der Liste «Ausgaben»}, planliste:[{zeile|neu, daten}], pages:{…}|null, termin:{plan,vorgang}|null,
       punkte:[{karte,id,done,beleg}], fest:{titel,inhalt,empfaenger,nachricht,optionen}}; planliste und pages.plaene in der
   Reihenfolge der Pläne in fest.inhalt. Ohne fest gilt, was in der Zeile steht. */
create or replace function public.office_ausgabe_ausgeben(p_ausgabe uuid, p jsonb) returns jsonb
language plpgsql security invoker set search_path to '' as $$
declare
  a public.office_ausgaben%rowtype;
  v_uid uuid := (select auth.uid());
  v_datum date;
  v_dok uuid; v_zeile uuid; v_nr integer; v_id uuid; v_patch jsonb;
  v_zeilen uuid[] := '{}'; v_inhalt jsonb; v_neu integer := 0; v_alt integer := 0; v_punkte integer := 0; v_n integer;
  v_stand uuid; v_plan uuid; v_sort integer; v_pages text := 'nicht gewünscht'; v_termin text := '';
  x jsonb; i integer; r record;
begin
  select * into a from public.office_ausgaben where id = p_ausgabe for update;
  if a.id is null then raise exception 'Diese Ausgabe ist nicht da.' using errcode = 'P0002'; end if;
  if not (select private.office_leads_project(a.project_id)) then
    raise exception 'Ausgeben darf die Projektleitung.' using errcode = '42501';
  end if;
  if a.status = 'ausgegeben' then raise exception 'Diese Ausgabe ist schon ausgegeben.' using errcode = '22023'; end if;
  v_datum := nullif(p ->> 'datum', '')::date;
  if v_datum is null then raise exception 'Das Datum der Ausgabe fehlt.' using errcode = '22023'; end if;
  -- 0 · Was die Ausgabe enthält
  if jsonb_typeof(p -> 'fest') = 'object' then
    update public.office_ausgaben g set
        titel = coalesce(nullif(btrim(p -> 'fest' ->> 'titel'), ''), g.titel), datum = v_datum,
        inhalt = coalesce(p -> 'fest' -> 'inhalt', g.inhalt), empfaenger = coalesce(p -> 'fest' -> 'empfaenger', g.empfaenger),
        nachricht = coalesce(p -> 'fest' -> 'nachricht', g.nachricht), optionen = coalesce(p -> 'fest' -> 'optionen', g.optionen)
      where g.id = a.id returning g.* into a;
    if a.id is null then raise exception 'Diese Ausgabe ist nicht da.' using errcode = 'P0002'; end if;
  end if;
  -- Was hinausgeht, muss es geben: Eine Datei, die inzwischen aus dem Desktop gelöscht ist, stünde sonst für immer als ausgegeben da.
  if (select private.office_project_team_has_access(a.project_id)) and exists (
    select 1 from (
      select e ->> 'datei_id' as id from jsonb_array_elements(coalesce(a.inhalt -> 'plaene', '[]'::jsonb) || coalesce(a.inhalt -> 'unterlagen', '[]'::jsonb)) e
      union select d ->> 'datei_id' from jsonb_array_elements(coalesce(a.inhalt -> 'plaene', '[]'::jsonb)) e, jsonb_array_elements(coalesce(e -> 'austausch', '[]'::jsonb)) d) q
     where coalesce(q.id, '') <> '' and not exists (select 1 from public.minds_work_files f where f.project_id = a.project_id and f.id::text = q.id)) then
    raise exception 'Eine Datei dieser Ausgabe liegt nicht mehr im Desktop. Bitte die Seite neu laden.' using errcode = '23503';
  end if;
  perform set_config('office.ausgeben', a.id::text, true);

  -- 1 · Liste «Ausgaben»: ihre Zeile oder eine neue
  select d.id into v_dok from public.office_projektdokumente d where d.project_id = a.project_id and d.art = 'ausgaben';
  if v_dok is null then
    insert into public.office_projektdokumente (project_id, art, owner_id, meta) values (a.project_id, 'ausgaben', v_uid, '{}'::jsonb) returning id into v_dok;
  end if;
  if a.zeile_id is not null and a.nachtrag_zu is null then
    update public.office_projektdokument_zeilen z set daten = z.daten || ((p -> 'ausgabe') - 'anlass')
     where z.id = a.zeile_id and z.dokument_id = v_dok returning z.id, z.nr into v_zeile, v_nr;
  end if;
  if v_zeile is null then
    insert into public.office_projektdokument_zeilen (dokument_id, daten, created_by) values (v_dok, p -> 'ausgabe', v_uid) returning id, nr into v_zeile, v_nr;
  end if;

  -- 2 · Planliste: Index, Datum, Änderung und die Spalte dieser Ausgabe
  if jsonb_array_length(coalesce(p -> 'planliste', '[]'::jsonb)) > 0 then
    select d.id into v_dok from public.office_projektdokumente d where d.project_id = a.project_id and d.art = 'planliste';
    if v_dok is null then
      insert into public.office_projektdokumente (project_id, art, owner_id, meta) values (a.project_id, 'planliste', v_uid, '{}'::jsonb) returning id into v_dok;
    end if;
    for x in select value from jsonb_array_elements(p -> 'planliste') with ordinality as t(value, o) order by o loop
      v_id := null;
      v_patch := (x -> 'daten') || case when v_nr between 1 and 10 and coalesce(x -> 'daten' ->> 'index', '') <> ''
        then jsonb_build_object('a' || v_nr, x -> 'daten' ->> 'index') else '{}'::jsonb end;
      if coalesce(x ->> 'zeile', '') <> '' then
        update public.office_projektdokument_zeilen z set daten = z.daten || v_patch
         where z.id = (x ->> 'zeile')::uuid and z.dokument_id = v_dok returning z.id into v_id;
        if v_id is null then raise exception 'Eine Zeile der Planliste gibt es nicht mehr. Bitte die Seite neu laden.' using errcode = '40001'; end if;
        v_alt := v_alt + 1;
      else
        insert into public.office_projektdokument_zeilen (dokument_id, daten, created_by) values (v_dok, v_patch, v_uid) returning id into v_id;
        v_neu := v_neu + 1;
      end if;
      v_zeilen := v_zeilen || v_id;
    end loop;
  end if;

  -- 3 · Pages: ein Planstand mit diesen Fassungen, für die gewählten Leser
  if jsonb_typeof(p -> 'pages') = 'object' then
    if not exists (select 1 from public.office_pages_seiten s where s.project_id = a.project_id) then v_pages := 'keine Seite';
    else
      x := p -> 'pages';
      insert into public.office_pages_staende (project_id, titel, art, datum, phase, fuer_bauherr, fuer_fachplanung, veroeffentlicht)
      values (a.project_id, left(x ->> 'titel', 160), x ->> 'art', v_datum, nullif(left(x ->> 'phase', 80), ''),
        coalesce((x ->> 'fuer_bauherr')::boolean, false), coalesce((x ->> 'fuer_fachplanung')::boolean, false), true) returning id into v_stand;
      select coalesce(max(l.sortierung), 0) into v_sort from public.office_pages_plaene l where l.project_id = a.project_id;
      i := 0;
      for x in select value from jsonb_array_elements(p -> 'pages' -> 'plaene') with ordinality as t(value, o) order by o loop
        i := i + 1; v_plan := null;
        continue when coalesce(x ->> 'datei_id', '') = '';
        select l.id into v_plan from public.office_pages_plaene l
         where l.project_id = a.project_id
           and not exists (select 1 from public.office_pages_plan_indizes n where n.plan_id = l.id and n.stand_id = v_stand)
           and (l.planliste_zeile_id = v_zeilen[i] or lower(btrim(l.titel)) = lower(btrim(x ->> 'titel')))
         order by (l.planliste_zeile_id is not distinct from v_zeilen[i]) desc, l.sortierung limit 1;
        if v_plan is null then
          v_sort := v_sort + 10;
          insert into public.office_pages_plaene (project_id, nummer, titel, gruppe, massstab, planliste_zeile_id, sortierung)
          values (a.project_id, nullif(left(x ->> 'nummer', 60), ''), left(x ->> 'titel', 160), x ->> 'gruppe', nullif(left(x ->> 'massstab', 20), ''), v_zeilen[i], v_sort)
          returning id into v_plan;
        else
          update public.office_pages_plaene l set planliste_zeile_id = coalesce(l.planliste_zeile_id, v_zeilen[i]), nummer = coalesce(l.nummer, nullif(left(x ->> 'nummer', 60), ''))
           where l.id = v_plan and (l.planliste_zeile_id is null or l.nummer is null);
        end if;
        insert into public.office_pages_plan_indizes (project_id, plan_id, stand_id, index_bez, datei_id, vorschau_pfad, aenderung)
        values (a.project_id, v_plan, v_stand, left(coalesce(x ->> 'index', ''), 12), (x ->> 'datei_id')::uuid, nullif(x ->> 'vorschau_pfad', ''), nullif(left(x ->> 'aenderung', 2000), ''));
      end loop;
      insert into public.office_pages_verlauf (project_id, datum, art, titel, stand_id, fuer_bauherr, fuer_fachplanung, veroeffentlicht)
      select a.project_id, v_datum, 'planstand', left(s.titel, 200), s.id, s.fuer_bauherr, s.fuer_fachplanung, true from public.office_pages_staende s where s.id = v_stand;
      v_pages := 'gezeigt';
    end if;
  end if;

  -- 4 · Terminplan: der Vorgang dieser Ausgabe ist geschehen; geplante Termine ändern sich nicht
  if jsonb_typeof(p -> 'termin') = 'object' then
    update public.office_terminplan_instances t
       set state = jsonb_set(t.state, '{tasks}', (select jsonb_agg(case when k.v ->> 'id' = p -> 'termin' ->> 'vorgang'
             then k.v || jsonb_build_object('status', 'Abgeschlossen', 'progress', 100, 'actualEnd', to_char(v_datum, 'YYYY-MM-DD')) else k.v end order by k.o)
             from jsonb_array_elements(t.state -> 'tasks') with ordinality as k(v, o))), updated_at = now()
     where t.id = (p -> 'termin' ->> 'plan')::uuid and t.project_id = a.project_id
       and exists (select 1 from jsonb_array_elements(t.state -> 'tasks') q where q ->> 'id' = p -> 'termin' ->> 'vorgang' and coalesce(q ->> 'status', '') <> 'Abgeschlossen');
    get diagnostics v_n = row_count;
    v_termin := case when v_n > 0 then 'abgeschlossen' else 'unverändert' end;
  end if;

  -- 5 · Prüfpunkte der Karte, mit dem Satz, der sie belegt; die Karte selbst bleibt beim Team
  for r in select (e ->> 'karte')::uuid as karte, jsonb_object_agg(e ->> 'id', e) as punkte
             from jsonb_array_elements(coalesce(p -> 'punkte', '[]'::jsonb)) e group by 1 loop
    update public.isabella_tasks t
       set checklist = (select jsonb_agg(case when r.punkte ? (c.v ->> 'id') then c.v || jsonb_build_object(
             'done', coalesce((c.v ->> 'done')::boolean, false) or coalesce((r.punkte -> (c.v ->> 'id') ->> 'done')::boolean, false),
             'beleg', left(r.punkte -> (c.v ->> 'id') ->> 'beleg', 400)) else c.v end order by c.o)
             from jsonb_array_elements(t.checklist) with ordinality as c(v, o)), updated_at = now()
     where t.id = r.karte and t.project_id = a.project_id and jsonb_typeof(t.checklist) = 'array' and jsonb_array_length(t.checklist) > 0;
    get diagnostics v_n = row_count;
    if v_n > 0 then v_punkte := v_punkte + (select count(*) from jsonb_object_keys(r.punkte)); end if;
  end loop;

  -- 6 · Die Frage «ist vorbereitet» ist beantwortet, die Ausgabe steht fest
  update public.office_projekt_fragen f set status = 'beantwortet', antwort = 'Ausgegeben am ' || to_char(v_datum, 'DD.MM.YYYY') || '.', antwort_quelle = 'person', beantwortet_von = v_uid, beantwortet_am = now()
   where f.project_id = a.project_id and f.schluessel = 'ausgabe:' || a.id;
  -- Ihre Dateien bleiben ab jetzt im Desktop.
  update public.minds_work_files f set metadata = coalesce(f.metadata, '{}'::jsonb) || jsonb_build_object('ausgegeben', a.id)
   where f.project_id = a.project_id and f.id::text in (
     select e ->> 'datei_id' from jsonb_array_elements(coalesce(a.inhalt -> 'plaene', '[]'::jsonb) || coalesce(a.inhalt -> 'unterlagen', '[]'::jsonb)) e
     union select d ->> 'datei_id' from jsonb_array_elements(coalesce(a.inhalt -> 'plaene', '[]'::jsonb)) e, jsonb_array_elements(coalesce(e -> 'austausch', '[]'::jsonb)) d);
  v_inhalt := a.inhalt;
  for i in 1 .. coalesce(array_length(v_zeilen, 1), 0) loop
    if jsonb_typeof(v_inhalt #> array['plaene', (i - 1)::text]) = 'object' then
      v_inhalt := jsonb_set(v_inhalt, array['plaene', (i - 1)::text, 'zeile'], to_jsonb(v_zeilen[i]::text));
    end if;
  end loop;
  update public.office_ausgaben set status = 'ausgegeben', datum = v_datum, zeile_id = v_zeile, inhalt = v_inhalt, ausgegeben_am = now(), ausgegeben_von = v_uid,
    nachweis = jsonb_strip_nulls(jsonb_build_object('liste_nr', v_nr, 'planliste_geaendert', v_alt, 'planliste_neu', v_neu, 'pages', v_pages, 'stand', v_stand, 'termin', nullif(v_termin, ''), 'punkte', v_punkte))
   where id = a.id;
  return (select n.nachweis from public.office_ausgaben n where n.id = a.id);
end $$;
