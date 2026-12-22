-- TBA Office · Vorgelegtes erreicht jemanden (23.12.2026, Claude; Edgar Martínez, 22.12.2026: «Has ejercicios ficticios e intenta detectar
-- errores que haya que reparar»).
--
-- private.office_projekt_frage_mitteilen: Hat ein Projekt noch keine Projektleitung (ein Mitglied hat es begonnen), bekam niemand die
-- Mitteilung, dass eine Ausgabe oder ein Gespräch vorliegt. Jetzt bekommt sie die Büroleitung. Ein vorgelegtes Gespräch zählt dabei
-- ausdrücklich wie eine vorgelegte Ausgabe. Sonst ist die Funktion dieselbe wie in 20261222200000.

create or replace function private.office_projekt_frage_mitteilen() returns trigger
language plpgsql security definer set search_path to '' as $function$
declare
  v_an uuid; v_leitung uuid; v_ort text; v_wann timestamptz; v_alt public.office_push_nachrichten; v_anzahl integer; v_text text;
begin
  -- Nur, was das Office selbst findet und was nicht warten kann, und was jemand der Projektleitung vorlegt; der Projektbeginn
  -- (von einer Person) meldet nichts.
  if new.status <> 'offen' or new.quelle not in ('system', 'ki') and new.schluessel not like 'ausgabe:%' and new.schluessel not like 'besprechung:%' or new.gewicht < 85 or new.schluessel like 'stand:%'
     or new.schluessel like 'dauer:%' then return new; end if;   -- eine Dauer meldet office_abgleich_hinweise dem ganzen Team
  begin
    select p.projektleiter_id, btrim(coalesce(p.number, '') || ' ' || coalesce(p.name, '')) into v_leitung, v_ort
      from public.office_projects p where p.id = new.project_id and p.status = 'aktiv';
    if not found then return new; end if;
    v_text := btrim(regexp_replace(new.titel || '. ' || new.text, '\s+', ' ', 'g'));
    -- Hat das Projekt keine Projektleitung, liegt es bei der Büroleitung.
    for v_an in select v_leitung where v_leitung is not null
        union all select m.user_id from public.office_members m where v_leitung is null and m.is_active and m.role = 'admin' loop
      continue when v_an is not distinct from new.created_by or not private.office_push_hat_ziel(v_an);
      v_wann := private.office_push_zeitpunkt(v_an, now());
      select * into v_alt from public.office_push_nachrichten n
       where n.user_id = v_an and n.status = 'wartet' and n.dedupe like 'frage:' || new.project_id::text || ':%'
       order by n.created_at desc limit 1 for update skip locked;
      if found then
        v_anzahl := coalesce((v_alt.ergebnis->>'anzahl')::integer, 1) + 1;
        update public.office_push_nachrichten n set text = left(v_anzahl || ' Hinweise. Zuletzt: ' || v_text, 600), ergebnis = jsonb_build_object('anzahl', v_anzahl) where n.id = v_alt.id;
      else
        insert into public.office_push_nachrichten (user_id, art, titel, text, ziel, quelle_id, dedupe, naechster_versuch, gueltig_bis, ergebnis)
        values (v_an, 'hinweis', left('Braucht Sie · ' || coalesce(nullif(v_ort, ''), 'Projekt'), 80), left(v_text, 600), 'work', new.project_id,
                'frage:' || new.project_id::text || ':' || new.id::text || case when v_leitung is null then ':' || v_an::text else '' end, v_wann, v_wann + interval '24 hours', jsonb_build_object('anzahl', 1))
        on conflict (dedupe) do nothing;
      end if;
    end loop;
  exception when others then raise warning 'office_projekt_frage_mitteilen: %', sqlerrm;
  end;
  return new;
end $function$;
