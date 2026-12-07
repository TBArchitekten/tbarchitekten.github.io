-- TBA Office · Entscheidungen der Bauherrschaft aus dem Projektwissen in die Entscheidungsliste (07.12.2026, Claude;
-- Gari, 07.12.2026: «Sí, hazlo así» zu: «que el cuidado nocturno del Wissen busque decisiones pendientes del cliente
-- que aún no estén en la lista y las deje ahí como propuesta (Fundstelle «Projektwissen · Seite …») y en «Braucht Sie»
-- de la Projektleitung. Que las «Entscheidungen vorgeschlagen» del Wissen que son del Bauherr vayan a la lista en vez de
-- confirmarse en el Wissen (decidir en un solo sitio, como acordamos el 29.11)»).
-- Neu ist eine Funktion: sie legt einen Vorschlag für eine neue Zeile der Entscheidungsliste an, wie es die KI in der
-- Liste tut (blau, mit Fundstelle, erst «Übernehmen» macht eine Zeile daraus; nie eine Entscheidung). Herkunft ist
-- immer «Projektwissen», Status «vorbereitet». Steht dieselbe Frage schon in der Liste oder als offener Vorschlag, legt
-- sie nichts an und nennt die Zeile. Eine vorgeschlagene Entscheidung des Projektwissens, die der Bauherrschaft
-- zusteht, wandert mit: sie tritt im Wissen zurück (ersetzt, mit dem Vorschlag in der Liste), statt dort bestätigt zu
-- werden. Dazu der Abschnitt «Entscheidungen» der Regeln. Nichts wird gelöscht, an keinem Recht etwas geändert.

create or replace function public.office_entscheidung_vorschlagen(p_project uuid, p_daten jsonb, p_fundstelle text,
  p_begruendung text default null, p_quelle text default null, p_wissen uuid default null)
returns table (vorschlag_id uuid, dokument_id uuid, schon_da text)
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_daten jsonb;
  v_thema text;
  v_frage text;
  v_dok uuid;
  v_treffer text;
  v_alt public.minds_work_memory%rowtype;
  v_neu uuid;
  -- Vergleich ohne Groß/klein und doppelte Leerzeichen.
  v_frage_n text;
begin
  if not (select private.office_project_team_has_access(p_project)) then
    raise exception 'Kein Zugang zu diesem Projekt.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.office_projects p where p.id = p_project and p.status = 'aktiv') then
    raise exception 'Im archivierten Projekt entstehen keine neuen Vorschläge.' using errcode = '22023';
  end if;
  if p_daten is null or jsonb_typeof(p_daten) <> 'object' then
    raise exception 'Die Angaben zur Entscheidung fehlen.' using errcode = '22023';
  end if;
  -- Nur die Felder, die ein Vorschlag haben darf; nie Datum, Inhalt, Entscheider oder Bestätigung einer Entscheidung.
  select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) into v_daten
    from jsonb_each(p_daten) e
   where e.key in ('thema', 'frage', 'anlass', 'gesichert', 'angenommen', 'optionen', 'empfehlung', 'begruendung',
                   'festliegt', 'wenn_spaeter', 'kostenbezug', 'bis')
     and (e.key <> 'optionen' or jsonb_typeof(e.value) = 'array')
     and (e.key = 'optionen' or jsonb_typeof(e.value) = 'string')
     and (e.key <> 'bis' or e.value #>> '{}' ~ '^\d{4}-\d{2}-\d{2}$');
  v_daten := v_daten || jsonb_build_object('herkunft', 'Projektwissen', 'status', 'vorbereitet');
  v_thema := btrim(coalesce(v_daten->>'thema', ''));
  v_frage := btrim(regexp_replace(coalesce(v_daten->>'frage', ''), '\s+', ' ', 'g'));
  v_frage_n := lower(v_frage);
  if v_thema = '' and v_frage = '' then
    raise exception 'Thema oder Frage an den Auftraggeber angeben.' using errcode = '22023';
  end if;
  if length(btrim(coalesce(p_fundstelle, ''))) = 0 then
    raise exception 'Die Fundstelle fehlt, zum Beispiel «Projektwissen · Seite „Bäder“».' using errcode = '22023';
  end if;

  -- Die Entscheidungsliste des Projekts; fehlt sie, entsteht sie leer (wie «Leer anlegen» in der Liste).
  select d.id into v_dok from public.office_projektdokumente d where d.project_id = p_project and d.art = 'entscheidungsliste';
  if v_dok is null then
    insert into public.office_projektdokumente (project_id, art, owner_id, meta)
    values (p_project, 'entscheidungsliste', v_uid, '{}'::jsonb)
    on conflict (project_id, art) do nothing
    returning id into v_dok;
    if v_dok is null then
      select d.id into v_dok from public.office_projektdokumente d where d.project_id = p_project and d.art = 'entscheidungsliste';
    end if;
  end if;

  -- Steht es schon da? Dieselbe Frage (ohne Frage: dasselbe Thema) als Zeile oder als offener Vorschlag.
  select 'E-' || case when z.nr < 10 then '0' else '' end || z.nr::text into v_treffer
    from public.office_projektdokument_zeilen z
   where z.dokument_id = v_dok
     and case when v_frage_n <> '' then lower(btrim(regexp_replace(coalesce(z.daten->>'frage', ''), '\s+', ' ', 'g'))) = v_frage_n
              else lower(btrim(coalesce(z.daten->>'thema', ''))) = lower(v_thema) end
   order by z.nr limit 1;
  if v_treffer is null then
    select 'offener Vorschlag' into v_treffer
      from public.office_projektdokument_vorschlaege v
     where v.dokument_id = v_dok and v.status = 'offen' and v.art = 'neu'
       and case when v_frage_n <> '' then lower(btrim(regexp_replace(coalesce(v.daten->>'frage', ''), '\s+', ' ', 'g'))) = v_frage_n
                else lower(btrim(coalesce(v.daten->>'thema', ''))) = lower(v_thema) end
     limit 1;
  end if;
  if v_treffer is not null then
    return query select null::uuid, v_dok, v_treffer;
    return;
  end if;

  -- Eine vorgeschlagene Entscheidung des Projektwissens, die hierher wandert.
  if p_wissen is not null then
    select * into v_alt from public.minds_work_memory m
     where m.id = p_wissen and m.project_id = p_project and m.memory_type = 'decision'
     for update;
    if v_alt.id is null then
      raise exception 'Diese Entscheidung gibt es in diesem Projekt nicht.' using errcode = '22023';
    end if;
    if v_alt.status <> 'proposed' or v_alt.metadata ? 'zeile_id' then
      raise exception 'Nur eine vorgeschlagene Entscheidung des Projektwissens wandert in die Entscheidungsliste.' using errcode = '22023';
    end if;
  end if;

  insert into public.office_projektdokument_vorschlaege (dokument_id, zeile_id, art, daten, fundstelle, begruendung, quelle, created_by)
  values (v_dok, null, 'neu', v_daten, left(btrim(p_fundstelle), 400), left(btrim(coalesce(p_begruendung, '')), 2000),
    left(coalesce(nullif(btrim(p_quelle), ''), 'Projektwissen'), 300), v_uid)
  returning id into v_neu;

  if v_alt.id is not null then
    update public.minds_work_memory m set status = 'superseded',
      metadata = m.metadata || jsonb_build_object('in_entscheidungsliste', v_neu), updated_at = now()
     where m.id = v_alt.id;
    insert into public.office_wissen_protokoll (project_id, user_id, art, titel, ref_id)
    values (p_project, v_uid, 'entscheidung_ersetzt', left(v_alt.title || ' (in die Entscheidungsliste übertragen)', 300), v_alt.id);
  end if;
  return query select v_neu, v_dok, null::text;
end $$;

revoke all on function public.office_entscheidung_vorschlagen(uuid, jsonb, text, text, text, uuid) from public, anon;
grant execute on function public.office_entscheidung_vorschlagen(uuid, jsonb, text, text, text, uuid) to authenticated;

-- Die Regeln (gehen bei jedem Teilen an Claude und an die nächtliche Pflege): entschieden wird an einem Ort.
-- Ein zweiter Lauf ändert nichts.
update public.office_wissen_regeln
   set text = replace(replace(text,
       E'Festhalten: was, wann, wer entschieden hat, Herkunft.\n',
       E'Festhalten: was, wann, wer entschieden hat, Herkunft.\n'
       || E'- Was die Bauherrschaft entscheidet, wird an einem Ort entschieden: in der Entscheidungsliste. Die KI schlägt es dort vor (Thema, Frage an den Auftraggeber, Optionen, Fundstelle wie «Projektwissen · Seite „Bäder“») und hält es nicht im Projektwissen als Entscheidung fest, auch wenn eine Quelle sagt, es sei schon entschieden: das trägt die Projektleitung in der Liste ein. Was dort «entschieden» ist, steht von selbst unter «Entscheidungen»; auf Seiten so zitieren: (Entscheidungsliste E-03).\n'
       || E'- Im Projektwissen als Entscheidung festgehalten wird, was die Projektleitung für die eigene Planung entscheidet.\n'),
       E'- «beschlossen» nur, wenn ausdrücklich entschieden hat, wer es zu entscheiden hat: die Bauherrschaft, was ihr zusteht; die Projektleitung, was die eigene Planung betrifft. Eine Empfehlung an die Bauherrschaft bleibt «vorgeschlagen», bis sie zustimmt; alles andere ist «vorgeschlagen».\n',
       E'- «beschlossen» nur, wenn die Projektleitung es ausdrücklich entschieden hat; alles andere ist «vorgeschlagen».\n'),
       updated_at = now()
 where id = 1 and position('an einem Ort entschieden' in text) = 0;
